"""
第 11 章的图：图 11.2 杠杆的两面（转角放大成位移，力变成力矩）；图 11.3 雅可比与奇异位形；图 11.4 接触力。
图 11.2 是单连杆的手算几何；图 11.3、11.4 读 experiments/data/ch10_arm_motion.csv（实验脚本与第 10 章共用，--csv 生成），数字与正文一致。
这是二维玩具模型里的计算结果，不是 RoboTwin 的控制器或真实机械臂，边界见实验脚本文件头。
"""

import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
sys.path.insert(0, str(ROOT / "figures"))
from figstyle import Figure, INK, INK_2, INK_3, PANEL, RULE, ROLES, SERIES  # noqa: E402
import ch10_arm_motion as m  # noqa: E402
from ch10 import read_rows  # noqa: E402

BLUE, VERMILION, GREEN, ORANGE = SERIES[0], SERIES[1], SERIES[2], SERIES[3]
LEVER_L = 0.55
LEVER_MID = 0.30
LEVER_DTH = 0.1
LEVER_F = 10.0


def lever_figure():
    W, H = 920, 470
    f = Figure("fig-11-2-lever", W, H,
               title="同一根杆的两面：关节转角放大成手的位移，手上的力变成关节的力矩",
               subtitle=f"单连杆，长 {LEVER_L:g} m；离关节越远，放大倍数越大，倍数都是到关节的距离",
               evidence="计算 · 单连杆手算",
               alt=(f"左图：一根 {LEVER_L:g} 米的杆绕关节转 {LEVER_DTH:g} 弧度，杆中间 {LEVER_MID:g} 米处的点移动约 {LEVER_MID * LEVER_DTH * 100:.0f} 厘米，杆端移动约 {LEVER_L * LEVER_DTH * 100:.1f} 厘米。"
                    f"右图：同一根水平的杆，杆端受 {LEVER_F:g} 牛向下的力，关节感到 {LEVER_F * LEVER_L:.1f} 牛·米的力矩；同样的力压在 {LEVER_MID:g} 米处，只有 {LEVER_F * LEVER_MID:.1f} 牛·米。"))
    s = 560.0
    for left, title, sub in ((24, "转角 → 位移：位移 = 距离 × 转角", f"关节转 {LEVER_DTH:g} rad（约 5.7°）"),
                             (474, "力 → 力矩：力矩 = 力 × 力臂", f"手上压 {LEVER_F:g} N 的力")):
        f.container(left, 100, 422, 320)
        f.text(left + 16, 128, title, 15, INK, bold=True)
        f.text(left + 16, 150, sub, 13, INK_2)
    px, py = 64, 330
    end0 = (px + s * LEVER_L, py)
    end1 = (px + s * LEVER_L * math.cos(LEVER_DTH), py - s * LEVER_L * math.sin(LEVER_DTH))
    f.polyline([(px, py), end0], INK_3, 6)
    f.polyline([(px, py), end1], BLUE, 6)
    for r, label, color, dx, dy, anchor in ((LEVER_MID, f"{LEVER_MID * LEVER_DTH * 100:.0f} cm", GREEN, -10, -16, "end"),
                                            (LEVER_L, f"{LEVER_L * LEVER_DTH * 100:.1f} cm", VERMILION, 10, -2, "start")):
        pts = [(px + s * r * math.cos(t * LEVER_DTH / 20), py - s * r * math.sin(t * LEVER_DTH / 20)) for t in range(21)]
        f.polyline(pts, color, 3)
        f.dot(*pts[-1], 5, color)
        f.text(pts[-1][0] + dx, pts[-1][1] + dy, label, 14, color, anchor, bold=True)
    f.dot(px, py, 8, INK)
    f.text(px, py + 30, "关节", 13, INK_2, "middle")
    f.text(px + s * LEVER_MID, py + 30, f"{LEVER_MID:g} m 处", 12, INK_2, "middle")
    f.text(end0[0], py + 30, f"{LEVER_L:g} m 处", 12, INK_2, "middle")
    f.text(244, 400, "灰：转之前　蓝：转之后", 12, INK_2, "middle")

    qx, qy = 514, 260
    qend = (qx + s * LEVER_L, qy)
    f.polyline([(qx, qy), qend], BLUE, 6)
    f.dot(qx, qy, 8, INK)
    f.text(qx, qy + 30, "关节", 13, INK_2, "middle")
    f.arrow([(qend[0], qy - 70), (qend[0], qy - 8)], kind="focus", label=f"{LEVER_F:g} N", label_at=(qend[0] - 10, qy - 60), anchor="end")
    mid = qx + s * LEVER_MID
    f.arrow([(mid, qy - 70), (mid, qy - 8)], kind="rule", label=f"{LEVER_F:g} N", label_at=(mid - 10, qy - 60), anchor="end")
    f.text(qend[0], qy + 30, f"力矩 {LEVER_F * LEVER_L:.1f} N·m", 14, VERMILION, "middle", bold=True)
    f.text(mid, qy + 30, f"{LEVER_F * LEVER_MID:.1f} N·m", 14, GREEN, "middle", bold=True)
    f.text(684, 360, "同样的力，离关节越远，关节越吃力", 13, INK_2, "middle")
    f.text(684, 384, "电机能出的力矩有上限，手伸得越远能举的越轻", 13, INK_2, "middle")
    return f


def jacobian_figure():
    rows = read_rows()
    W, H = 920, 520
    f = Figure("fig-11-3-jacobian", W, H,
               title="快伸直时，手只走 0.1 m/s 关节也要转得极快；阻尼让速度降下来，也带来偏差",
               subtitle="左：手臂在 x 轴上、末端沿 +x 以 0.1 m/s 运动所需的最大关节速度；右：走到离全伸直 1 mm 处，关节速度上限 2 rad/s，末端最终误差",
               evidence="计算 · 二维两连杆玩具模型",
               alt=("左图横轴是 θ2，从 90° 减到 2°，纵轴是所需的最大关节速度，对数刻度：90° 时 0.52 rad/s，20° 时 2.1，5° 时 8.4，2° 时 21。一条虚线标出关节速度上限 2 rad/s。"
                    "右图横轴是正阻尼 λ 的对数刻度，虚线是 λ=0 的参考；纵轴是末端最终误差，λ=0.02 时约3.4毫米，λ=0.2时约45.6毫米。"))
    demand = rows["demand"]
    left, top, pw, ph = 96, 140, 330, 270
    ys = [math.log10(float(r[3])) for r in demand]
    P = f.axes(left, top, pw, ph, (0, 100), (math.log10(0.3), math.log10(30)), [90, 60, 30, 10, 0], [math.log10(v) for v in (0.5, 1, 2, 5, 10, 20)],
               xfmt=lambda v: f"{v:g}°", yfmt=lambda v: f"{10 ** v:g}", xlabel="θ2（手臂越伸直，θ2 越小）", ylabel="所需最大关节速度 rad/s")
    pts = [P(float(r[0]), math.log10(float(r[3]))) for r in demand]
    f.polyline(pts, BLUE, 3)
    for x, y in pts:
        f.dot(x, y, 5, BLUE)
    lim = P(0, math.log10(m.OMEGA_MAX)), P(100, math.log10(m.OMEGA_MAX))
    f.polyline(list(lim), VERMILION, 2, "8 5")
    f.text(lim[1][0] - 4, lim[1][1] - 8, f"关节速度上限 {m.OMEGA_MAX:g} rad/s", 13, VERMILION, "end")

    zero_err = float(rows["track"][0][1]) * 1000
    track = [r for r in rows["track"] if float(r[0]) > 0]
    l2, t2, w2, h2 = 530, 140, 330, 270
    errs = [float(r[1]) * 1000 for r in track]
    lo_x, hi_x = math.log10(float(track[0][0])), math.log10(float(track[-1][0]))
    ticks = [math.log10(float(r[0])) for r in track]
    P2 = f.axes(l2, t2, w2, h2, (lo_x - 0.05, hi_x + 0.05), (0, 50), ticks, [0, 10, 20, 30, 40, 50],
                xfmt=lambda v: f"{10 ** v:g}", yfmt=lambda v: f"{v:g}", xlabel="正阻尼 λ（对数刻度）", ylabel="末端最终误差 mm")
    f.polyline([P2(lo_x - 0.05, zero_err), P2(hi_x + 0.05, zero_err)], VERMILION, 1.5, "6 4")
    zx, zy = P2(hi_x, zero_err)
    f.text(zx, zy - 8, f"λ = 0：{zero_err:.1f} mm", 12, VERMILION, "end")
    pts2 = [P2(math.log10(float(r[0])), e) for r, e in zip(track, errs)]
    f.polyline(pts2, GREEN, 3)
    lo = errs.index(min(errs))
    for i, ((x, y), e) in enumerate(zip(pts2, errs)):
        f.dot(x, y, 5, GREEN)
        if i < lo:
            f.text(x + 8, y - 8, f"{e:.1f}", 12, INK)
        elif i == lo:
            f.text(x, y - 12, f"{e:.1f}", 12, INK, "middle")
        else:
            f.text(x - 8, y - 8, f"{e:.1f}", 12, INK, "end")
    f.text(24, H - 24, "λ 太小，关节速度被限幅，末端跟不上；λ 太大，运动被压得太保守；最小值在中间", 13, INK_2)
    return f


def contact_figure():
    rows = read_rows()["contact"]
    W, H = 920, 400
    f = Figure("fig-11-4-contact-force", W, H,
               title="位置只差几毫米，关节刚度把它变成几十牛的力",
               subtitle=f"无摩擦桌面、横向自由；目标误差标准差 {m.PRESS_SIGMA * 1000:g} mm，只统计接触样本；力上限 {m.FORCE_LIMIT:g} N",
               evidence="计算 · 二维两连杆玩具模型 · 压到桌面的次数",
               alt=("横向自由接触时，关节刚度1000对应法向刚度约7027牛每米，中位力23.6牛，39.0%超过30牛。"
                    "直接设法向刚度2000时，中位力6.7牛、0.3%超限；设为200时中位力约0.7牛。"))
    top, row_h = 118, 62
    for x, name in ((330, "法向刚度"), (470, "压到时力的中位数"), (640, "超过 30 N 的比例")):
        f.text(x, top - 26, name, 14, INK, bold=True)
    f.back.append(f'<path d="M24,{top - 12} L{W - 24},{top - 12}" stroke="{RULE}" stroke-width="1"/>')
    for i, r in enumerate(rows):
        y = top + i * row_h
        K, k_eff, med, over = float(r[0]), float(r[1]), float(r[2]), float(r[3])
        name = f"关节刚度 {m.JOINT_STIFFNESS:g} N·m/rad" if K == 0 else f"笛卡尔刚度 {K:g} N/m"
        f.text(24, y + 26, name, 14, INK)
        f.text(330, y + 26, f"{k_eff:,.0f} N/m", 14, INK)
        f.text(470, y + 26, f"{med:.1f} N", 14, INK)
        color = VERMILION if over > 0.1 else BLUE
        f.body.append(f'<rect x="640" y="{y + 12}" width="140" height="16" rx="3" fill="{PANEL}" stroke="{RULE}" stroke-width="1"/>')
        if over > 0:
            f.body.append(f'<rect x="640" y="{y + 12}" width="{max(140 * over, 2):.1f}" height="16" rx="3" fill="{color}"/>')
        f.text(788, y + 26, f"{over * 100:.1f}%", 14, INK)
    f.text(24, H - 24, "无摩擦、横向可滑动；法向刚度取决于姿态和接触约束", 13, INK_2)
    return f


def build(out_dir):
    return [lever_figure().save(out_dir), jacobian_figure().save(out_dir), contact_figure().save(out_dir)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
