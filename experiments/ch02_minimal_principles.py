"""第 2 章最小原理实验：两连杆平面机械臂的正/逆运动学 + 单关节 PD / PID 控制数值仿真。

用途：为 docs/chapters/ch02.md 第 4、5、10 节提供数字，并生成图 2.6、图 2.7、图 2.8、图 2.11。
依赖：仅 Python 3 标准库（math、csv、argparse、pathlib），无随机数，结果确定。
运行：python3 experiments/ch02_minimal_principles.py --out docs/assets
      其他用法：--fk 90 -90（给关节角求手的位置）、--ik 0.25 0.3（给位置求关节角）、
      --kp 20（换比例增益重跑四种情形）、--ki 5（换积分增益重跑 PID 对比）
输出：终端打印正/逆运动学结果、四种 PD 情形的 3 秒末值、PID 对比在 1/3/5/10 秒的角度；在 --out 目录写
      fig-2-6-two-link-ik.svg、fig-2-7-trajectory-vs-step.svg、fig-2-8-pd-response.svg、fig-2-11-pid-vs-pd.svg，以及 ch02-pd-response.csv（若给 --csv）。
      画图用 tools/figstyle.py 的共享样式（只在 --out 时导入）；python3 figures/build.py 会调用本脚本重画全部图。

模型来源：
- 两连杆正运动学 x = L1 cos θ1 + L2 cos(θ1+θ2)，y = L1 sin θ1 + L2 sin(θ1+θ2)；
  逆解（righty: θ1 = γ − α, θ2 = π − β；lefty: θ1 = γ + α, θ2 = β − π）
  见 Lynch & Park, Modern Robotics, 第 4 章开头与第 6 章开头。
- 单关节动力学 τ = M θ'' + m g r cos θ + b θ'，参数 M=0.5, m=1, r=0.1, b=0.1，
  PD 控制 τ = Kp(θd − θ) + Kd(θd' − θ')，见 Modern Robotics 11.4.1 节（式 11.21、11.23–11.27）。
- Kp=5；临界阻尼 Kd 由 ζ = (b+Kd) / (2√(Kp M)) = 1 求得。四种情形：
  A 只有 P（Kd=0），水平面 g=0；B PD 临界阻尼，水平面；C PD 临界阻尼，竖直面 g=9.81；
  D 情形 C 再加重力补偿（前馈力矩 m g r cos θ）。
- 时间表对比（图 2.7）：水平面 g = 0，同样的 Kp 与临界阻尼 Kd，目标一次跳到 45°，或在 1.5 s 内按三次平滑函数（3u²−2u³）升到 45°，
  控制律 τ = Kp(θd − θ) + Kd(θd' − θ')，比较关节角与力矩，仿真 3 s。
- PID 对比（图 2.11）：竖直面、同样的 Kp 与临界阻尼 Kd，比较 C（PD）、E（PID，Ki=2，无重力补偿）、D（PD + 重力补偿），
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
T_RAMP = 1.5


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
    ("A", "只有 P（Kd = 0），水平面", False, 0.0, False, 5, "6 5"),
    ("B", "PD 临界阻尼，水平面", True, 0.0, False, 0, ""),
    ("C", "PD 临界阻尼，竖直面（有重力）", True, 9.81, False, 1, ""),
    ("D", "PD + 重力补偿，竖直面（与 B 重合）", True, 9.81, True, 2, "0.1 7"),
]

def figstyle():
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
    import figstyle as fs
    return fs


EVIDENCE = "计算 · ch02 脚本（单关节简化模型）"


def svg_two_link(out):
    fs = figstyle()
    t1, t2 = math.radians(THETA1_DEG), math.radians(THETA2_DEG)
    x, y = fk(t1, t2)
    sols = ik(x, y)
    f = fs.Figure("fig-2-6-two-link-ik", 880, 560, title="同一个手的位置，有两组关节角都能到达",
                  subtitle=f"两连杆 L1 = {L1} m、L2 = {L2} m；灰色半圆环是手能到达的范围",
                  evidence="计算 · ch02 脚本",
                  alt=(f"两连杆平面机械臂的两个逆解。手在 ({x:.3f}, {y:.3f}) m。解 1：θ1 = {math.degrees(sols[0][1]):.1f}°，"
                       f"θ2 = {math.degrees(sols[0][2]):.1f}°；解 2：θ1 = {math.degrees(sols[1][1]):.1f}°，"
                       f"θ2 = {math.degrees(sols[1][2]):.1f}°，肘部朝向相反。可到达区域是内半径 L1−L2、外半径 L1+L2 的圆环。"))
    ox, oy, s = 440, 482, 540.0

    def P(px, py):
        return ox + px * s, oy - py * s

    bx, by = P(0, 0)
    ro, ri = (L1 + L2) * s, (L1 - L2) * s
    f.back.append(f'<path d="M{bx - ro},{by} A{ro},{ro} 0 0 1 {bx + ro},{by} L{bx + ri},{by} A{ri},{ri} 0 0 0 {bx - ri},{by} Z" '
                  f'fill="{fs.PANEL}" stroke="{fs.RULE}" stroke-width="1"/>')
    f.back.append(f'<path d="M{bx - ro - 10},{by} L{bx + ro + 10},{by} M{bx},{by + 10} L{bx},{by - ro - 10}" stroke="{fs.INK_3}" stroke-width="1"/>')
    f.text(bx + ro + 16, by + 5, "x", 13, fs.INK_2)
    f.text(bx - 6, by - ro - 14, "y", 13, fs.INK_2, "end")
    styles = {"righty": (fs.SERIES[0], None, "解 1（本例给定的关节角）"), "lefty": (fs.SERIES[3], "7 5", "解 2（另一种肘部朝向）")}
    for name, a1, a2 in sols:
        color, dash, _ = styles[name]
        ex, ey = P(L1 * math.cos(a1), L1 * math.sin(a1))
        hx, hy = P(*fk(a1, a2))
        f.polyline([(bx, by), (ex, ey), (hx, hy)], color, 5, dash)
        f.dot(ex, ey, 6, color, hollow=True)
        if name == "righty":
            f.text(ex + 14, ey + 22, "肘", 13, fs.INK)
        else:
            f.text(ex - 12, ey - 10, "肘", 13, fs.INK, "end")
    f.body.append(f'<rect x="{bx - 16}" y="{by}" width="32" height="14" fill="{fs.INK_2}"/>')
    f.dot(bx, by, 7, fs.INK, hollow=True)
    hx, hy = P(x, y)
    f.dot(hx, hy, 7, fs.INK)
    f.text(hx + 12, hy - 10, f"手（末端）({x:.3f}, {y:.3f}) m", 14, fs.INK)
    f.text(bx + 24, by + 24, "基座坐标系原点", 13, fs.INK)
    ly = 104
    for name, a1, a2 in sols:
        color, dash, label = styles[name]
        f.series_key(24, ly, color, f"{label}：θ1 = {math.degrees(a1):.1f}°，θ2 = {math.degrees(a2):.1f}°", width=5, dash=dash)
        ly += 28
    f.text(24, ly + 2, "角度从 x 轴起逆时针为正；θ2 是第二节相对第一节转过的角", 13, fs.INK_2)
    return f.save(out)


def svg_pd(out, results):
    fs = figstyle()
    f = fs.Figure("fig-2-8-pd-response", 880, 540, title="只有 PD 时，重力让关节永远差一点；加上重力补偿就到位",
                  subtitle="单关节从 0°（手臂水平）转到 45°，四种设置各仿真 3 秒",
                  evidence=EVIDENCE,
                  alt=("四条关节角随时间变化的曲线。A 只有 P 时来回摆动，3 秒时 "
                       f"{math.degrees(results['A'][-1][1]):.1f}°；B PD 临界阻尼平稳到 45°；C 竖直面有重力时停在 "
                       f"{math.degrees(results['C'][-1][1]):.1f}°，留下约 {45 - math.degrees(results['C'][-1][1]):.0f}° 的稳态误差；"
                       "D 加重力补偿后与 B 重合。"))
    P = f.axes(84, 96, 460, 360, (0, T_END), (0, 100), range(0, 4), range(0, 101, 20),
               lambda v: f"{v} s", lambda v: f"{v}°", "时间", "关节角")
    _, yt = P(0, 45)
    f.back.append(f'<path d="M84,{yt:.1f} L544,{yt:.1f}" stroke="{fs.INK}" stroke-width="1.2" stroke-dasharray="3 3"/>')
    f.text(540, yt - 6, "目标 45°", 12, fs.INK, "end")
    for code, label, _, _, _, ci, dash in CASES:
        f.polyline([P(tt, math.degrees(th)) for tt, th in results[code]], fs.SERIES[ci], 4 if code == "D" else 2.4, dash or None)
    xe, ye_c = P(1.8, math.degrees(results["C"][180][1]))
    _, ye_t = P(1.8, math.degrees(results["B"][180][1]))
    f.body.append(f'<path d="M{xe:.1f},{ye_t + 3:.1f} L{xe:.1f},{ye_c - 3:.1f}" stroke="{fs.SERIES[1]}" stroke-width="1.4"/>')
    f.text(xe + 6, (ye_t + ye_c) / 2 + 4, f"稳态误差约 {45 - math.degrees(results['C'][-1][1]):.0f}°", 12, fs.INK)
    ly = 112
    for code, label, _, _, _, ci, dash in CASES:
        final = math.degrees(results[code][-1][1])
        f.series_key(584, ly, fs.SERIES[ci], f"{code}  {label}", f"3 秒时 {final:.1f}°", 4 if code == "D" else 2.4, dash or None)
        ly += 56
    f.text(584, ly + 8, f"Kp = {KP:g}，临界阻尼 Kd = {KD_CRIT:.2f}", 12, fs.INK_2)
    f.text(584, ly + 28, f"M = {M}，m = {MASS}，r = {R}，b = {B}", 12, fs.INK_2)
    return f.save(out)


def simulate_target(ramp):
    theta, omega = 0.0, 0.0
    samples = [(0.0, theta, 0.0, 0.0)]
    every = int(round(0.01 / DT))
    n = int(round(T_END / DT))
    for i in range(1, n + 1):
        t = i * DT
        if ramp and t < T_RAMP:
            u = t / T_RAMP
            target = THETA_D * (3 * u * u - 2 * u ** 3)
            target_rate = THETA_D * (6 * u - 6 * u * u) / T_RAMP
        else:
            target = THETA_D
            target_rate = 0.0
        tau = KP * (target - theta) + KD_CRIT * (target_rate - omega)
        acc = (tau - B * omega) / M
        omega += acc * DT
        theta += omega * DT
        if i % every == 0:
            samples.append((t, theta, target, tau))
    first = (0.0, 0.0, THETA_D if not ramp else 0.0, KP * THETA_D if not ramp else 0.0)
    samples[0] = first
    return samples


def svg_trajectory(out, step, ramp):
    fs = figstyle()
    peak_step = max(abs(tau) for _, _, _, tau in step)
    peak_ramp = max(abs(tau) for _, _, _, tau in ramp)
    overshoot = max(math.degrees(th) for _, th, _, _ in ramp) - 45.0
    f = fs.Figure("fig-2-7-trajectory-vs-step", 920, 530,
                  title="目标一步到位，力矩一开始就冲到最大；排成时间表后，力矩小而平稳",
                  subtitle=f"单关节 0°→45°，水平面，同样的 Kp = {KP:g} 与临界阻尼 Kd；时间表是 {T_RAMP:g} 秒内平滑上升",
                  evidence=EVIDENCE,
                  alt=(f"左图：关节角随时间变化。目标一步跳到 45° 时关节从 0° 追上去；目标按时间表平滑上升时关节紧跟目标。"
                       f"右图：力矩随时间变化。目标一步到位时力矩在 0 秒就达到 {peak_step:.2f} N·m 的最大值；排成时间表后力矩绝对值最大只有 {peak_ramp:.2f} N·m，"
                       f"到位慢一些，末端略超调 {overshoot:.1f}°。"))
    colors = {"step": fs.SERIES[1], "ramp": fs.SERIES[0]}
    f.text(24, 104, "① 目标与关节角", 15, bold=True)
    P = f.axes(84, 124, 330, 250, (0, T_END), (0, 50), range(0, 4), range(0, 51, 10),
               lambda v: f"{v} s", lambda v: f"{v}°", "时间", "角度")
    f.polyline([P(tt, math.degrees(tg)) for tt, _, tg, _ in step], colors["step"], 1.4, "4 4")
    f.polyline([P(tt, math.degrees(tg)) for tt, _, tg, _ in ramp], colors["ramp"], 1.4, "4 4")
    f.polyline([P(tt, math.degrees(th)) for tt, th, _, _ in step], colors["step"], 3)
    f.polyline([P(tt, math.degrees(th)) for tt, th, _, _ in ramp], colors["ramp"], 3)
    f.text(84, 448, "虚线是目标，实线是关节实际的角度", 12, fs.INK_2)
    f.text(504, 104, "② 力矩", 15, bold=True)
    Q = f.axes(560, 124, 330, 250, (0, T_END), (-1.5, 4.5), range(0, 4), [-1, 0, 1, 2, 3, 4],
               lambda v: f"{v} s", lambda v: f"{v}", "时间", "力矩（N·m）")
    zx0, zy = Q(0, 0)
    zx1, _ = Q(T_END, 0)
    f.back.append(f'<path d="M{zx0:.1f},{zy:.1f} L{zx1:.1f},{zy:.1f}" stroke="{fs.INK_3}" stroke-width="1.2" stroke-dasharray="3 3"/>')
    f.polyline([Q(tt, tau) for tt, _, _, tau in step], colors["step"], 3)
    f.polyline([Q(tt, tau) for tt, _, _, tau in ramp], colors["ramp"], 3)
    sx, sy = Q(0, peak_step)
    f.dot(sx, sy, 5, colors["step"])
    f.text(sx + 12, sy + 4, f"绝对值最大 {peak_step:.2f}", 13, fs.INK)
    rt, rv = max(((tt, tau) for tt, _, _, tau in ramp), key=lambda x: abs(x[1]))
    rx, ry = Q(rt, rv)
    f.dot(rx, ry, 5, colors["ramp"])
    f.text(rx - 10, ry + 20, f"绝对值最大 {peak_ramp:.2f}", 13, fs.INK, "end")
    f.series_key(84, 478, colors["step"], "目标一步到位：误差一开始最大，P 项给出最大力矩")
    f.series_key(84, 502, colors["ramp"], f"排成 {T_RAMP:g} 秒的时间表：误差小、力矩小，到位慢一些，末端略超调 {overshoot:.1f}°")
    return f.save(out)


PID_CASES = [
    ("C", "PD，无重力补偿", 0.0, False, 1, ""),
    ("E", "PID（Ki = {ki:g}），无重力补偿", None, False, 4, ""),
    ("D", "PD + 重力补偿", 0.0, True, 2, "6 5"),
]


def svg_pid(out, results):
    fs = figstyle()
    f = fs.Figure("fig-2-11-pid-vs-pd", 880, 540, title="有重力时：PD 差一点，PID 冲过头后到位，重力补偿又快又稳",
                  subtitle="竖直面单关节，同样的 Kp 与临界阻尼 Kd，仿真 10 秒",
                  evidence=EVIDENCE,
                  alt=("三条关节角曲线。C 只有 PD 时停在约 36°；E 加积分项后最终到 45°，但先冲过头到约 49°，到位更慢；"
                       "D 加重力补偿后很快平稳到达 45°。"))
    P = f.axes(84, 96, 460, 360, (0, T_END_PID), (0, 60), range(0, 11, 2), range(0, 61, 10),
               lambda v: f"{v} s", lambda v: f"{v}°", "时间", "关节角")
    _, yt = P(0, 45)
    f.back.append(f'<path d="M84,{yt:.1f} L544,{yt:.1f}" stroke="{fs.INK}" stroke-width="1.2" stroke-dasharray="3 3"/>')
    f.text(540, yt - 6, "目标 45°", 12, fs.INK, "end")
    for code, label, _, _, ci, dash in PID_CASES:
        f.polyline([P(tt, math.degrees(th)) for tt, th in results[code]], fs.SERIES[ci], 2.4, dash or None)
    ly = 112
    for code, label, _, _, ci, dash in PID_CASES:
        ser = results[code]
        peak = max(math.degrees(th) for _, th in ser)
        f.series_key(584, ly, fs.SERIES[ci], f"{code}  {label.format(ki=KI)}",
                     f"最高 {peak:.1f}°，10 秒时 {math.degrees(ser[-1][1]):.1f}°", 2.4, dash or None)
        ly += 56
    f.text(584, ly + 8, f"Kp = {KP:g}，Kd = {KD_CRIT:.2f}（临界阻尼）", 12, fs.INK_2)
    f.text(584, ly + 28, f"本模型 Ki 的稳定上限约 {(B + KD_CRIT) * KP / M:.1f}", 12, fs.INK_2)
    return f.save(out)


def run_pid():
    res = {}
    for code, _, ki, comp, _, _ in PID_CASES:
        res[code] = simulate(KD_CRIT, 9.81, comp, KI if ki is None else ki, T_END_PID)
    return res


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

    tr_step, tr_ramp = simulate_target(False), simulate_target(True)
    print(f"trajectory: 一步到位 力矩绝对值最大={max(abs(x[3]) for x in tr_step):.3f} N·m；{T_RAMP:g} s 时间表 力矩绝对值最大={max(abs(x[3]) for x in tr_ramp):.3f} N·m；"
          f"3 s 末角度 {math.degrees(tr_step[-1][1]):.2f}° / {math.degrees(tr_ramp[-1][1]):.2f}°")
    pid = run_pid()
    for code, label, _, _, _, _ in PID_CASES:
        ser = pid[code]
        at = {T: math.degrees(ser[int(round(T / 0.01))][1]) for T in (1, 3, 5, 10)}
        peak = max(math.degrees(th) for _, th in ser)
        print(f"pid-compare {code} ({label.format(ki=KI)}): " + ", ".join(f"{T}s={v:.1f}" for T, v in at.items()) + f", max={peak:.1f} deg")
    print(f"Ki stability bound={(B + KD_CRIT) * KP / M:.2f}")

    if args.out:
        out = Path(args.out)
        for path in (svg_two_link(out), svg_trajectory(out, tr_step, tr_ramp), svg_pd(out, results), svg_pid(out, pid)):
            print(f"wrote {path}")
    if args.csv:
        with open(args.csv, "w", newline="") as f:
            wr = csv.writer(f)
            wr.writerow(["t"] + [c[0] for c in CASES])
            for i in range(len(results["A"])):
                wr.writerow([f"{results['A'][i][0]:.2f}"] + [f"{math.degrees(results[c[0]][i][1]):.3f}" for c in CASES])


if __name__ == "__main__":
    main()
