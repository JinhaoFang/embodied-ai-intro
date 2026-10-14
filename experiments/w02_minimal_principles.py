"""第 2 周最小原理实验：两连杆平面机械臂的正/逆运动学 + 单关节 PD / PID 控制数值仿真。

用途：为 docs/chapters/week-02.md 第 4、5、10 节提供数字，并生成图 5、图 6、图 7。
依赖：仅 Python 3 标准库（math、csv、argparse、pathlib），无随机数，结果确定。
运行：python3 experiments/w02_minimal_principles.py --out docs/assets
      其他用法：--fk 90 -90（给关节角求手的位置）、--ik 0.25 0.3（给位置求关节角）、
      --kp 20（换比例增益重跑四种情形）、--ki 5（换积分增益重跑 PID 对比）
输出：终端打印正/逆运动学结果、四种 PD 情形的 3 秒末值、PID 对比在 1/3/5/10 秒的角度；在 --out 目录写
      fig-05-two-link-ik.svg、fig-06-pd-response.svg、fig-07-pid-vs-pd.svg，以及 w02-pd-response.csv（若给 --csv）。

模型来源：
- 两连杆正运动学 x = L1 cos θ1 + L2 cos(θ1+θ2)，y = L1 sin θ1 + L2 sin(θ1+θ2)；
  逆解（righty: θ1 = γ − α, θ2 = π − β；lefty: θ1 = γ + α, θ2 = β − π）
  见 Lynch & Park, Modern Robotics, 第 4 章开头与第 6 章开头。
- 单关节动力学 τ = M θ'' + m g r cos θ + b θ'，参数 M=0.5, m=1, r=0.1, b=0.1，
  PD 控制 τ = Kp(θd − θ) + Kd(θd' − θ')，见 Modern Robotics 11.4.1 节（式 11.21、11.23–11.27）。
- Kp=5；临界阻尼 Kd 由 ζ = (b+Kd) / (2√(Kp M)) = 1 求得。四种情形：
  A 只有 P（Kd=0），水平面 g=0；B PD 临界阻尼，水平面；C PD 临界阻尼，竖直面 g=9.81；
  D 情形 C 再加重力补偿（前馈力矩 m g r cos θ）。
- PID 对比（图 7）：竖直面、同样的 Kp 与临界阻尼 Kd，比较 C（PD）、E（PID，Ki=2，无重力补偿）、D（PD + 重力补偿），
  仿真 10 s。PID 式见 Modern Robotics 式 (11.23)；稳定条件 Ki < (b+Kd)Kp/M 见 11.4.1 节。
- 积分：半隐式欧拉，步长 1e-4 s；PD 四种情形仿真 3 s。
"""

import argparse
import csv
import math
from pathlib import Path

L1, L2 = 0.30, 0.25
THETA1_DEG, THETA2_DEG = 30.0, 45.0

M, MASS, R, B = 0.5, 1.0, 0.1, 0.1
KP = 5.0
KD_CRIT = 2.0 * math.sqrt(KP * M) - B
KI = 2.0
THETA_D = math.pi / 4
DT, T_END, T_END_PID = 1e-4, 3.0, 10.0


def fk(t1, t2):
    return (L1 * math.cos(t1) + L2 * math.cos(t1 + t2),
            L1 * math.sin(t1) + L2 * math.sin(t1 + t2))


def ik(x, y):
    d2 = x * x + y * y
    d = math.sqrt(d2)
    if d > L1 + L2 or d < abs(L1 - L2):
        return []
    beta = math.acos((L1 * L1 + L2 * L2 - d2) / (2 * L1 * L2))
    alpha = math.acos((d2 + L1 * L1 - L2 * L2) / (2 * L1 * d))
    gamma = math.atan2(y, x)
    return [("righty", gamma - alpha, math.pi - beta),
            ("lefty", gamma + alpha, beta - math.pi)]


def simulate(kd, g, gravity_comp, ki=0.0, t_end=T_END):
    theta, omega, t, integral = 0.0, 0.0, 0.0, 0.0
    samples = [(0.0, theta)]
    every = int(round(0.01 / DT))
    n = int(round(t_end / DT))
    for i in range(1, n + 1):
        integral += (THETA_D - theta) * DT
        tau = KP * (THETA_D - theta) + ki * integral + kd * (0.0 - omega)
        if gravity_comp:
            tau += MASS * g * R * math.cos(theta)
        acc = (tau - MASS * g * R * math.cos(theta) - B * omega) / M
        omega += acc * DT
        theta += omega * DT
        t = i * DT
        if i % every == 0:
            samples.append((t, theta))
    return samples


CASES = [
    ("A", "只有 P（Kd = 0），水平面", False, 0.0, False, "#94a3b8", "6 5"),
    ("B", "PD 临界阻尼，水平面", True, 0.0, False, "#2563eb", ""),
    ("C", "PD 临界阻尼，竖直面（有重力）", True, 9.81, False, "#b45309", ""),
    ("D", "PD + 重力补偿，竖直面（与 B 重合）", True, 9.81, True, "#15803d", "0.1 7"),
]

FONT = "'Noto Sans CJK SC','Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif"


def svg_two_link(path):
    w, h = 820, 540
    ox, oy, s = 380, 470, 600.0

    def P(x, y):
        return ox + x * s, oy - y * s

    t1, t2 = math.radians(THETA1_DEG), math.radians(THETA2_DEG)
    x, y = fk(t1, t2)
    sols = ik(x, y)
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="{FONT}">',
           '<title>两连杆平面机械臂：同一个手的位置有两组关节角（逆运动学的两个解）</title>',
           f'<rect width="{w}" height="{h}" fill="#ffffff"/>']
    bx, by = P(0, 0)
    ro, ri = (L1 + L2) * s, (L1 - L2) * s
    out.append(f'<path d="M{bx - ro},{by} A{ro},{ro} 0 0 1 {bx + ro},{by} L{bx + ri},{by} A{ri},{ri} 0 0 0 {bx - ri},{by} Z" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1"/>')
    out.append(f'<text x="{bx + ro - 6}" y="{by - 30}" text-anchor="end" font-size="13" fill="#64748b">灰色：可到达区域的上半部分</text>')
    out.append(f'<text x="{bx + ro - 6}" y="{by - 12}" text-anchor="end" font-size="13" fill="#64748b">内半径 L1−L2，外半径 L1+L2</text>')
    out.append(f'<line x1="{bx - ro - 10}" y1="{by}" x2="{bx + ro + 10}" y2="{by}" stroke="#94a3b8" stroke-width="1"/>')
    out.append(f'<text x="{bx + ro + 14}" y="{by + 5}" font-size="13" fill="#64748b">x</text>')
    out.append(f'<line x1="{bx}" y1="{by + 10}" x2="{bx}" y2="{by - ro - 10}" stroke="#94a3b8" stroke-width="1"/>')
    out.append(f'<text x="{bx - 4}" y="{by - ro - 16}" text-anchor="end" font-size="13" fill="#64748b">y</text>')
    styles = {"righty": ("#2563eb", "", "解 1（本例给定的关节角）"),
              "lefty": ("#b45309", "7 5", "解 2（另一种肘部朝向）")}
    for name, a1, a2 in sols:
        color, dash, _ = styles[name]
        ex, ey = P(L1 * math.cos(a1), L1 * math.sin(a1))
        tx, ty = P(*fk(a1, a2))
        da = f' stroke-dasharray="{dash}"' if dash else ""
        out.append(f'<polyline points="{bx},{by} {ex},{ey} {tx},{ty}" fill="none" stroke="{color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"{da}/>')
        out.append(f'<circle cx="{ex}" cy="{ey}" r="6" fill="#ffffff" stroke="{color}" stroke-width="2.5"/>')
    out.append(f'<rect x="{bx - 16}" y="{by}" width="32" height="14" fill="#475569"/>')
    out.append(f'<circle cx="{bx}" cy="{by}" r="7" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>')
    tx, ty = P(x, y)
    out.append(f'<circle cx="{tx}" cy="{ty}" r="7" fill="#0f172a"/>')
    out.append(f'<text x="{tx + 12}" y="{ty - 10}" font-size="14" fill="#0f172a">手（末端）({x:.3f}, {y:.3f}) m</text>')
    out.append(f'<text x="{bx + 24}" y="{by + 22}" font-size="13" fill="#0f172a">基座坐标系原点</text>')
    for name, a1, a2 in sols:
        color = styles[name][0]
        ex, ey = P(L1 * math.cos(a1), L1 * math.sin(a1))
        if name == "righty":
            out.append(f'<text x="{ex + 14}" y="{ey + 22}" font-size="13" fill="{color}">肘</text>')
        else:
            out.append(f'<text x="{ex - 12}" y="{ey - 10}" text-anchor="end" font-size="13" fill="{color}">肘</text>')
    ly = 36
    for name, a1, a2 in sols:
        color, dash, label = styles[name]
        da = f' stroke-dasharray="{dash}"' if dash else ""
        out.append(f'<line x1="30" y1="{ly - 5}" x2="70" y2="{ly - 5}" stroke="{color}" stroke-width="5"{da}/>')
        out.append(f'<text x="80" y="{ly}" font-size="14" fill="#0f172a">{label}：θ1 = {math.degrees(a1):.1f}°，θ2 = {math.degrees(a2):.1f}°</text>')
        ly += 28
    out.append(f'<text x="30" y="{ly + 4}" font-size="13" fill="#64748b">L1 = {L1} m，L2 = {L2} m；角度从 x 轴起逆时针为正，θ2 是第二节相对第一节转过的角</text>')
    out.append('</svg>')
    Path(path).write_text("\n".join(out) + "\n", encoding="utf-8")


PID_CASES = [
    ("C", "PD，无重力补偿", 0.0, False, "#b45309", ""),
    ("E", "PID（Ki = {ki:g}），无重力补偿", None, False, "#7c3aed", ""),
    ("D", "PD + 重力补偿", 0.0, True, "#15803d", "6 5"),
]


def svg_pid(path, results):
    w, h = 900, 500
    left, top, pw, ph = 80, 40, 470, 380
    ymin, ymax, tmax = 0.0, 60.0, T_END_PID

    def P(t, deg):
        return left + t / tmax * pw, top + (1 - (deg - ymin) / (ymax - ymin)) * ph

    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="{FONT}">',
           '<title>竖直面单关节：PD、PID、PD 加重力补偿三种做法的对比（数值仿真）</title>',
           f'<rect width="{w}" height="{h}" fill="#ffffff"/>']
    for deg in range(0, 61, 10):
        _, yy = P(0, deg)
        out.append(f'<line x1="{left}" y1="{yy}" x2="{left + pw}" y2="{yy}" stroke="#e2e8f0" stroke-width="1"/>')
        out.append(f'<text x="{left - 8}" y="{yy + 4}" text-anchor="end" font-size="12" fill="#64748b">{deg}°</text>')
    for t in range(0, 11, 2):
        xx, _ = P(t, 0)
        out.append(f'<text x="{xx}" y="{top + ph + 20}" text-anchor="middle" font-size="12" fill="#64748b">{t} s</text>')
    out.append(f'<line x1="{left}" y1="{top + ph}" x2="{left + pw}" y2="{top + ph}" stroke="#94a3b8"/>')
    out.append(f'<line x1="{left}" y1="{top}" x2="{left}" y2="{top + ph}" stroke="#94a3b8"/>')
    _, yt = P(0, 45)
    out.append(f'<line x1="{left}" y1="{yt}" x2="{left + pw}" y2="{yt}" stroke="#0f172a" stroke-width="1.2" stroke-dasharray="3 3"/>')
    out.append(f'<text x="{left + pw - 4}" y="{yt - 6}" text-anchor="end" font-size="12" fill="#0f172a">目标 45°</text>')
    out.append(f'<text x="{left + pw / 2}" y="{top + ph + 42}" text-anchor="middle" font-size="13" fill="#475569">时间</text>')
    out.append(f'<text x="22" y="{top + ph / 2}" text-anchor="middle" font-size="13" fill="#475569" transform="rotate(-90 22 {top + ph / 2})">关节角</text>')
    for code, label, _, _, color, dash in PID_CASES:
        pts = " ".join(f"{P(t, math.degrees(th))[0]:.1f},{P(t, math.degrees(th))[1]:.1f}" for t, th in results[code])
        da = f' stroke-dasharray="{dash}"' if dash else ""
        out.append(f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="2.4" stroke-linecap="round"{da}/>')
    ly = top + 10
    for code, label, _, _, color, dash in PID_CASES:
        da = f' stroke-dasharray="{dash}"' if dash else ""
        ser = results[code]
        peak = max(math.degrees(th) for _, th in ser)
        out.append(f'<line x1="{left + pw + 24}" y1="{ly}" x2="{left + pw + 56}" y2="{ly}" stroke="{color}" stroke-width="2.4"{da}/>')
        out.append(f'<text x="{left + pw + 64}" y="{ly + 5}" font-size="13" fill="#0f172a">{code}  {label.format(ki=KI)}</text>')
        out.append(f'<text x="{left + pw + 64}" y="{ly + 24}" font-size="12" fill="#64748b">最高 {peak:.1f}°，10 秒时 {math.degrees(ser[-1][1]):.1f}°</text>')
        ly += 62
    out.append(f'<text x="{left + pw + 24}" y="{ly + 10}" font-size="12" fill="#64748b">杆在竖直面里转，要对抗重力</text>')
    out.append(f'<text x="{left + pw + 24}" y="{ly + 30}" font-size="12" fill="#64748b">Kp = {KP}，Kd = {KD_CRIT:.2f}（临界阻尼）</text>')
    out.append(f'<text x="{left + pw + 24}" y="{ly + 50}" font-size="12" fill="#64748b">本模型 Ki 的稳定上限约 {(B + KD_CRIT) * KP / M:.1f}</text>')
    out.append('</svg>')
    Path(path).write_text("\n".join(out) + "\n", encoding="utf-8")


def run_pid():
    res = {}
    for code, _, ki, comp, _, _ in PID_CASES:
        res[code] = simulate(KD_CRIT, 9.81, comp, KI if ki is None else ki, T_END_PID)
    return res


def svg_pd(path, results):
    w, h = 900, 500
    left, top, pw, ph = 80, 40, 470, 380
    ymax = 100.0

    def P(t, deg):
        return left + t / T_END * pw, top + (1 - deg / ymax) * ph

    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="{FONT}">',
           '<title>单关节 PD 控制：四种情形下关节角随时间的变化（数值仿真）</title>',
           f'<rect width="{w}" height="{h}" fill="#ffffff"/>']
    for deg in range(0, 101, 20):
        _, yy = P(0, deg)
        out.append(f'<line x1="{left}" y1="{yy}" x2="{left + pw}" y2="{yy}" stroke="#e2e8f0" stroke-width="1"/>')
        out.append(f'<text x="{left - 8}" y="{yy + 4}" text-anchor="end" font-size="12" fill="#64748b">{deg}°</text>')
    for t in range(0, 4):
        xx, _ = P(t, 0)
        out.append(f'<text x="{xx}" y="{top + ph + 20}" text-anchor="middle" font-size="12" fill="#64748b">{t} s</text>')
    out.append(f'<line x1="{left}" y1="{top + ph}" x2="{left + pw}" y2="{top + ph}" stroke="#94a3b8"/>')
    out.append(f'<line x1="{left}" y1="{top}" x2="{left}" y2="{top + ph}" stroke="#94a3b8"/>')
    _, yt = P(0, 45)
    out.append(f'<line x1="{left}" y1="{yt}" x2="{left + pw}" y2="{yt}" stroke="#0f172a" stroke-width="1.2" stroke-dasharray="3 3"/>')
    out.append(f'<text x="{left + pw - 4}" y="{yt - 6}" text-anchor="end" font-size="12" fill="#0f172a">目标 45°</text>')
    out.append(f'<text x="{left + pw / 2}" y="{top + ph + 42}" text-anchor="middle" font-size="13" fill="#475569">时间</text>')
    out.append(f'<text x="22" y="{top + ph / 2}" text-anchor="middle" font-size="13" fill="#475569" transform="rotate(-90 22 {top + ph / 2})">关节角</text>')
    for code, label, _, _, _, color, dash in CASES:
        pts = " ".join(f"{P(t, math.degrees(th))[0]:.1f},{P(t, math.degrees(th))[1]:.1f}" for t, th in results[code])
        da = f' stroke-dasharray="{dash}"' if dash else ""
        sw = "4" if code == "D" else "2.4"
        out.append(f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round"{da}/>')
    xe, ye_c = P(1.8, math.degrees(results["C"][180][1]))
    _, ye_t = P(1.8, math.degrees(results["B"][180][1]))
    out.append(f'<line x1="{xe}" y1="{ye_t + 3}" x2="{xe}" y2="{ye_c - 3}" stroke="#b45309" stroke-width="1.4"/>')
    out.append(f'<text x="{xe + 6}" y="{(ye_t + ye_c) / 2 + 4}" font-size="12" fill="#b45309">稳态误差约 {45 - math.degrees(results["C"][-1][1]):.0f}°</text>')
    ly = top + 10
    for code, label, _, _, _, color, dash in CASES:
        da = f' stroke-dasharray="{dash}"' if dash else ""
        final = math.degrees(results[code][-1][1])
        sw = "4" if code == "D" else "2.4"
        out.append(f'<line x1="{left + pw + 24}" y1="{ly}" x2="{left + pw + 56}" y2="{ly}" stroke="{color}" stroke-width="{sw}" stroke-linecap="round"{da}/>')
        out.append(f'<text x="{left + pw + 64}" y="{ly + 5}" font-size="13" fill="#0f172a">{code}  {label}</text>')
        out.append(f'<text x="{left + pw + 64}" y="{ly + 24}" font-size="12" fill="#64748b">3 秒时 {final:.1f}°</text>')
        ly += 62
    out.append(f'<text x="{left + pw + 24}" y="{ly + 10}" font-size="12" fill="#64748b">Kp = {KP}，临界阻尼 Kd = {KD_CRIT:.2f}</text>')
    out.append(f'<text x="{left + pw + 24}" y="{ly + 30}" font-size="12" fill="#64748b">M = {M}，m = {MASS}，r = {R}，b = {B}</text>')
    out.append(f'<text x="{left + pw + 24}" y="{ly + 50}" font-size="12" fill="#64748b">起点 0°（手臂水平），静止</text>')
    out.append('</svg>')
    Path(path).write_text("\n".join(out) + "\n", encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=None)
    ap.add_argument("--csv", default=None)
    ap.add_argument("--kp", type=float, default=None)
    ap.add_argument("--ki", type=float, default=None)
    ap.add_argument("--fk", type=float, nargs=2, default=None)
    ap.add_argument("--ik", type=float, nargs=2, default=None)
    args = ap.parse_args()

    global KP, KD_CRIT, KI
    if args.ki is not None:
        KI = args.ki
    if args.kp is not None:
        KP = args.kp
        KD_CRIT = 2.0 * math.sqrt(KP * M) - B
    if args.fk:
        a, b = map(math.radians, args.fk)
        print("FK: x=%.4f m, y=%.4f m" % fk(a, b))
        return
    if args.ik:
        sols = ik(*args.ik)
        for name, a1, a2 in sols:
            print(f"IK {name}: theta1={math.degrees(a1):.2f} deg, theta2={math.degrees(a2):.2f} deg")
        if not sols:
            print("IK: no solution (outside workspace)")
        return

    t1, t2 = math.radians(THETA1_DEG), math.radians(THETA2_DEG)
    x, y = fk(t1, t2)
    print(f"FK: theta1={THETA1_DEG} deg, theta2={THETA2_DEG} deg -> x={x:.4f} m, y={y:.4f} m")
    for name, a1, a2 in ik(x, y):
        cx, cy = fk(a1, a2)
        print(f"IK {name}: theta1={math.degrees(a1):.2f} deg, theta2={math.degrees(a2):.2f} deg -> check x={cx:.4f}, y={cy:.4f}")
    print(f"IK (0.6, 0.0): {ik(0.6, 0.0)}")
    print(f"Kd_crit={KD_CRIT:.4f}")

    results = {}
    for code, label, crit, g, comp, _, _ in CASES:
        s = simulate(KD_CRIT if crit else 0.0, g, comp)
        results[code] = s
        ths = [th for _, th in s]
        print(f"case {code} ({label}): final={math.degrees(ths[-1]):.2f} deg, max={math.degrees(max(ths)):.2f} deg")

    pid = run_pid()
    for code, label, _, _, _, _ in PID_CASES:
        ser = pid[code]
        at = {T: math.degrees(ser[int(round(T / 0.01))][1]) for T in (1, 3, 5, 10)}
        peak = max(math.degrees(th) for _, th in ser)
        print(f"pid-compare {code} ({label.format(ki=KI)}): " + ", ".join(f"{T}s={v:.1f}" for T, v in at.items()) + f", max={peak:.1f} deg")
    print(f"Ki stability bound={(B + KD_CRIT) * KP / M:.2f}")

    if args.out:
        out = Path(args.out)
        svg_two_link(out / "fig-05-two-link-ik.svg")
        svg_pd(out / "fig-06-pd-response.svg", results)
        svg_pid(out / "fig-07-pid-vs-pd.svg", pid)
    if args.csv:
        with open(args.csv, "w", newline="") as f:
            wr = csv.writer(f)
            wr.writerow(["t"] + [c[0] for c in CASES])
            for i in range(len(results["A"])):
                wr.writerow([f"{results['A'][i][0]:.2f}"] + [f"{math.degrees(results[c[0]][i][1]):.3f}" for c in CASES])


if __name__ == "__main__":
    main()
