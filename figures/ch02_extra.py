"""
第 2 章补充图：图 2.3 门、硬币、杯子的自由度；图 2.4 六个转动关节的结构示意；图 2.5 世界坐标系到基座坐标系的手算例；
图 2.9 夹住杯子时的受力；图 2.10 控制器到关节的驱动链路。
依据：自由度的例子与开链机械臂见 Modern Robotics 第 2、4 章；坐标换算的数字是正文 3.2 节的手算（底座在 (0, −0.65) 并绕竖直轴转 90°，
杯子在世界坐标系 (0.2, 0)，结果 (0.65, −0.2)）；受力图是库仑摩擦的一阶模型，见 Modern Robotics 第 12 章；驱动链路见 Modern Robotics 8.9 节。
图 2.4 的关节转轴类型按关节名称推断，没有对照 aloha-agilex 的结构文件，图上已写明。
数据图 2.7（时间表对比）由 experiments/ch02_minimal_principles.py 生成。
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
from figstyle import Figure, INK, INK_2, INK_3, PANEL, RULE, ROLES, SERIES, WHITE, tint  # noqa: E402

BLUE, VERMILION, GREEN, ORANGE = SERIES[0], SERIES[1], SERIES[2], SERIES[3]


def arc_points(cx, cy, rx, ry, a0, a1, rot=0.0, n=40):
    pts = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n)
        x, y = rx * math.cos(a), ry * math.sin(a)
        pts.append((cx + x * math.cos(rot) - y * math.sin(rot), cy + x * math.sin(rot) + y * math.cos(rot)))
    return pts


def arc_arrow(f, cx, cy, rx, ry, a0, a1, color=INK_2, rot=0.0, width=2.0):
    pts = arc_points(cx, cy, rx, ry, a0, a1, rot)
    f.polyline(pts, color, width, layer="front")
    f._head(pts[-3], pts[-1], color)


def line(f, a, b, color=INK, width=2.0, dash=None, layer="body"):
    f.polyline([a, b], color, width, dash, layer=layer)


def arrow(f, a, b, color=INK, width=2.4):
    d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
    end = (b[0] - (b[0] - a[0]) / d * 2, b[1] - (b[1] - a[1]) / d * 2)
    f.polyline([a, end], color, width, layer="body")
    f._head(a, b, color)


def degrees_of_freedom():
    W, H = 920, 400
    f = Figure("fig-2-3-degrees-of-freedom", W, H,
               title="门有 1 个自由度，桌上的硬币有 3 个，空中的杯子有 6 个",
               subtitle="自由度：把物体摆在哪里、朝哪个方向，最少需要几个数",
               evidence="归纳 · Modern Robotics 第 2 章的例子",
               alt=("三个并排的示意。门绕合页转，只需要转过的角度 θ 一个数。平放在桌上的硬币需要位置 x、y 和朝向 θ 三个数。"
                    "空中的杯子需要位置 x、y、z 三个数和朝向三个数，共六个。"))
    pw, gap, top, ph = 280, 16, 92, 252
    xs = [24 + i * (pw + gap) for i in range(3)]
    for x in xs:
        f.container(x, top, pw, ph, kind="system")
    f.text(xs[0] + pw / 2, top + 28, "门：1 个数", 16, anchor="middle", bold=True)
    f.text(xs[1] + pw / 2, top + 28, "桌上的硬币：3 个数", 16, anchor="middle", bold=True)
    f.text(xs[2] + pw / 2, top + 28, "空中的杯子：6 个数", 16, anchor="middle", bold=True)

    hx, hy = xs[0] + 62, top + 190
    line(f, (hx - 40, hy), (hx + 190, hy), INK_3, 1.5)
    line(f, (hx, hy), (hx + 120, hy), INK_3, 2, "5 4")
    ang = math.radians(42)
    tip = (hx + 120 * math.cos(ang), hy - 120 * math.sin(ang))
    line(f, (hx, hy), tip, INK, 7)
    f.dot(hx, hy, 6, WHITE)
    f.dot(hx, hy, 6, INK, hollow=True)
    arc_arrow(f, hx, hy, 66, 66, 0, -42, BLUE)
    f.text(hx + 78, hy - 22, "θ", 16, BLUE, bold=True)
    f.text(xs[0] + pw / 2, top + 232, "合页固定，只有转过的角度 θ", 13, INK_2, anchor="middle", avail=pw - 20)

    tx0, ty0, tw, th = xs[1] + 26, top + 54, 228, 150
    f.body.append(f'<rect x="{tx0}" y="{ty0}" width="{tw}" height="{th}" rx="6" fill="{WHITE}" stroke="{INK_3}" stroke-width="1.5"/>')
    ox, oy = tx0 + 24, ty0 + th - 22
    arrow(f, (ox, oy), (ox + 76, oy), INK_2, 1.8)
    arrow(f, (ox, oy), (ox, oy - 76), INK_2, 1.8)
    f.text(ox + 82, oy + 5, "x", 13, INK_2)
    f.text(ox - 4, oy - 82, "y", 13, INK_2, anchor="end")
    cx, cy = ox + 120, oy - 70
    line(f, (cx, oy), (cx, cy), INK_3, 1.2, "4 4")
    line(f, (ox, cy), (cx, cy), INK_3, 1.2, "4 4")
    f.body.append(f'<circle cx="{cx}" cy="{cy}" r="26" fill="{tint(ORANGE)}" stroke="{ORANGE}" stroke-width="2.4"/>')
    th_ang = math.radians(35)
    line(f, (cx, cy), (cx + 26 * math.cos(th_ang), cy - 26 * math.sin(th_ang)), INK, 3, layer="front")
    line(f, (cx, cy), (cx + 40, cy), INK_3, 1.2, "3 3", layer="front")
    arc_arrow(f, cx, cy, 34, 34, 0, -35, BLUE, width=1.8)
    f.text(cx + 46, cy - 14, "θ", 15, BLUE, bold=True)
    f.text(xs[1] + pw / 2, top + 232, "位置 x、y，加上朝向 θ", 13, INK_2, anchor="middle", avail=pw - 20)

    ox, oy = xs[2] + 46, top + 176
    xdir, ydir, zdir = (0.82, 0.46), (0.92, -0.34), (0, -1)
    scale = 66

    def at(a, b, c):
        return (ox + scale * (a * xdir[0] + b * ydir[0] + c * zdir[0]), oy + scale * (a * xdir[1] + b * ydir[1] + c * zdir[1]))

    for vec, name in [((1.35, 0, 0), "x"), ((0, 1.2, 0), "y"), ((0, 0, 1.6), "z")]:
        end = at(*vec)
        arrow(f, (ox, oy), end, INK_2, 1.8)
        f.text(end[0] + (6 if name != "z" else 0), end[1] + (5 if name != "z" else -8), name, 13, INK_2, anchor="start" if name != "z" else "middle")
    p0, p1, p2, p3 = (0, 0, 0), (0.9, 0, 0), (0.9, 0.6, 0), (0.9, 0.6, 1.0)
    line(f, at(*p0), at(*p1), INK_3, 1.2, "4 4")
    line(f, at(*p1), at(*p2), INK_3, 1.2, "4 4")
    line(f, at(*p2), at(*p3), INK_3, 1.2, "4 4")
    cx, cy = at(*p3)
    f.body.append(f'<path d="M{cx - 16},{cy - 20} L{cx - 13},{cy + 14} Q{cx},{cy + 22} {cx + 13},{cy + 14} L{cx + 16},{cy - 20} Z" '
                  f'fill="{tint(ORANGE)}" stroke="{ORANGE}" stroke-width="2.4" stroke-linejoin="round"/>')
    f.body.append(f'<ellipse cx="{cx}" cy="{cy - 20}" rx="16" ry="5" fill="{WHITE}" stroke="{ORANGE}" stroke-width="2"/>')
    f.body.append(f'<path d="M{cx + 16},{cy - 14} Q{cx + 34},{cy - 12} {cx + 28},{cy + 4} Q{cx + 24},{cy + 10} {cx + 14},{cy + 6}" fill="none" stroke="{ORANGE}" stroke-width="2.4"/>')
    arc_arrow(f, cx, cy - 2, 36, 12, 200, 20, BLUE, width=1.8)
    arc_arrow(f, cx, cy - 2, 12, 34, 110, 290, BLUE, width=1.8, rot=0.0)
    f.text(cx + 44, cy - 34, "朝向 3 个数", 13, BLUE, bold=True)
    f.text(xs[2] + pw / 2, top + 232, "位置 x、y、z，加上朝向 3 个数", 13, INK_2, anchor="middle", avail=pw - 20)
    return f


def arm_joints():
    W, H = 920, 520
    f = Figure("fig-2-4-six-joint-arm", W, H,
               title="六个转动关节串成一条链：前三个送手到位，后三个调手的朝向",
               subtitle="侧视结构示意；每个关节只绕一根轴转，贡献 1 个自由度",
               evidence="归纳 · 按关节名称推断，未对照 URDF",
               alt=("机械臂侧视示意，从底座到手依次是六个转动关节：1 腰绕竖直轴转，2 肩和 3 肘在竖直平面里抬起弯曲，"
                    "4 前臂滚转绕小臂自身轴线转，5 腕部俯仰上下点，6 腕部旋转绕手的轴线转，末端是夹爪。"))
    base = (250, 396)
    f.body.append(f'<rect x="{base[0] - 70}" y="{base[1]}" width="140" height="18" rx="4" fill="{INK_2}"/>')
    j1, j2, j3, j4, j5, j6, tip = (250, 390), (250, 322), (404, 200), (508, 176), (604, 170), (670, 182), (742, 196)
    color = ROLES["env"][1]
    for a, b, wd in [(j1, j2, 16), (j2, j3, 14), (j3, j5, 12), (j5, j6, 11)]:
        line(f, a, b, tint(color), wd)
        line(f, a, b, color, 2.2, layer="front")
    line(f, j6, tip, INK, 4)
    line(f, (tip[0], tip[1] - 16), (tip[0] + 30, tip[1] - 22), INK, 4)
    line(f, (tip[0], tip[1] + 16), (tip[0] + 30, tip[1] + 22), INK, 4)
    arc_arrow(f, j1[0], j1[1] - 14, 46, 11, 200, -20, BLUE)
    arc_arrow(f, j2[0], j2[1], 26, 26, 210, -30, BLUE)
    arc_arrow(f, j3[0], j3[1], 26, 26, 220, -20, BLUE)
    ang45 = math.atan2(j5[1] - j3[1], j5[0] - j3[0])
    arc_arrow(f, j4[0], j4[1], 9, 24, 90, 300, BLUE, rot=ang45)
    arc_arrow(f, j5[0], j5[1], 24, 24, 220, -20, BLUE)
    ang6 = math.atan2(tip[1] - j6[1], tip[0] - j6[0])
    arc_arrow(f, j6[0] + 4, j6[1] + 1, 9, 22, 90, 300, BLUE, rot=ang6)
    for j in (j1, j2, j3, j4, j5, j6):
        f.dot(j[0], j[1], 8, WHITE)
        f.dot(j[0], j[1], 8, INK, hollow=True)
    labels = [(1, j1, "waist（腰）：绕竖直轴转", (92, 22), "start"), (2, j2, "shoulder（肩）：大臂抬起放下", (46, 22), "start"),
              (3, j3, "elbow（肘）：小臂弯曲", (-44, -22), "end"), (4, j4, "forearm_roll（前臂滚转）", (-10, 54), "middle"),
              (5, j5, "wrist_angle（腕部俯仰）", (0, -40), "middle"), (6, j6, "wrist_rotate（腕部旋转）", (30, 56), "middle")]
    for n, (jx, jy), text, (dx, dy), anchor in labels:
        f.text(jx + dx, jy + dy, f"{n}  {text}", 13, INK, anchor=anchor, halo=True)
    f.text(tip[0] + 36, tip[1] + 5, "夹爪（另算 1 个数）", 13, INK_2)
    f.text(24, H - 44, "蓝色弧线表示这个关节怎样转：腰绕竖直轴，肩、肘、腕部俯仰绕垂直于纸面的轴，前臂滚转和腕部旋转绕连杆自己的轴线", 13, INK_2, avail=872)
    return f


def coordinate_example():
    W, H = 920, 500
    f = Figure("fig-2-5-world-to-base", W, H,
               title="同一个杯子，在世界坐标系是 (0.2, 0)，在基座坐标系是 (0.65, −0.2)",
               subtitle="俯视图，单位米；底座在世界坐标系的 (0, −0.65)，并绕竖直轴转了 90°",
               evidence="计算 · 正文 3.2 节的手算",
               alt=("俯视图。世界坐标系原点在中间，x 轴向右、y 轴向上。机器人底座在世界坐标系 (0, −0.65)，自己的 x 轴指向世界的 y 方向，"
                    "y 轴指向世界的 −x 方向。杯子在世界坐标系 (0.2, 0)。从底座看，杯子在自己 x 方向 0.65 m、y 方向 −0.2 m 处，"
                    "也就是前方 0.65 m、偏右 0.2 m。"))
    s = 290
    ox, oy = 330, 190

    def P(x, y):
        return ox + x * s, oy - y * s

    O, B, C = P(0, 0), P(0, -0.65), P(0.2, 0)
    f.back.append(f'<rect x="64" y="88" width="540" height="372" rx="10" fill="{PANEL}" stroke="{RULE}" stroke-width="1.5"/>')
    arrow(f, O, (O[0] + 146, O[1]), INK_2, 1.8)
    arrow(f, O, (O[0], O[1] - 80), INK_2, 1.8)
    f.text(O[0] + 152, O[1] + 5, "x 世界", 13, INK_2)
    f.text(O[0] - 8, O[1] - 88, "y 世界", 13, INK_2, anchor="end")
    f.dot(O[0], O[1], 6, WHITE)
    f.dot(O[0], O[1], 6, INK, hollow=True)
    f.text(O[0] - 12, O[1] + 24, "世界坐标系原点", 13, INK_2, anchor="end")
    base = ROLES["env"][1]
    f.body.append(f'<rect x="{B[0] - 34:.1f}" y="{B[1] - 10:.1f}" width="68" height="26" rx="5" fill="{tint(base)}" stroke="{base}" stroke-width="2.2"/>')
    f.text(B[0], B[1] + 8, "机器人底座", 13, INK, anchor="middle", bold=True)
    arrow(f, (B[0], B[1] - 10), (B[0], B[1] - 76), base, 2.4)
    arrow(f, (B[0] - 34, B[1] + 3), (B[0] - 100, B[1] + 3), base, 2.4)
    f.text(B[0] + 8, B[1] - 66, "x 基座（前方）", 13, INK, halo=True)
    f.text(B[0] - 104, B[1] - 8, "y 基座（左手边）", 13, INK, anchor="end", halo=True)
    line(f, B, O, INK_3, 1.8, "6 4")
    line(f, O, C, INK_3, 1.8, "6 4")
    f.text(B[0] + 10, (B[1] + O[1]) / 2 - 14, "沿 x 基座走 0.65", 13, INK_2, halo=True)
    f.text(O[0] + 6, O[1] + 44, "沿 −y 基座走 0.2", 13, INK_2, halo=True)
    f.body.append(f'<circle cx="{C[0]:.1f}" cy="{C[1]:.1f}" r="13" fill="{tint(ORANGE)}" stroke="{ORANGE}" stroke-width="2.4"/>')
    f.text(C[0], C[1] - 24, "杯子", 14, INK, anchor="middle", bold=True)
    f.text(630, 120, "世界坐标系里", 15, INK, bold=True)
    f.text(630, 144, "杯子 − 底座 = (0.2, 0.65)", 13, INK_2)
    f.text(630, 190, "先减", 15, INK, bold=True)
    f.text(630, 214, "(0.2, 0) − (0, −0.65)", 13, INK_2)
    f.text(630, 236, "= (0.2, 0.65)", 13, INK_2)
    f.text(630, 282, "再转", 15, INK, bold=True)
    f.text(630, 306, "底座转了 +90°，转回来是 −90°", 13, INK_2)
    f.text(630, 328, "(a, b) → (b, −a)", 13, INK_2)
    f.text(630, 374, "基座坐标系里", 15, INK, bold=True)
    f.text(630, 398, "杯子 = (0.65, −0.2)", 13, INK)
    f.text(630, 420, "前方 0.65 m，偏右 0.2 m", 13, INK_2)
    return f


def contact_forces():
    W, H = 920, 450
    f = Figure("fig-2-9-grip-forces", W, H,
               title="夹住杯子靠指尖压力产生摩擦，摩擦力托得住重力，杯子才会跟着手上去",
               subtitle="正视图，夹爪从两侧夹住杯子；只画杯子受到的力",
               evidence="归纳 · 库仑摩擦的一阶模型",
               alt=("夹爪两个指尖从左右两侧压住杯壁，杯子受到向内的压力 N；压力带来向上的摩擦力 f；杯子自身的重力 mg 向下。"
                    "杯子能被提起来的条件是两侧摩擦力之和不小于重力，而每侧摩擦力不超过 μN。"))
    cx, top, cw, ch = 460, 108, 190, 176
    f.body.append(f'<path d="M{cx - cw / 2 - 8},{top} L{cx - cw / 2 + 8},{top + ch} L{cx + cw / 2 - 8},{top + ch} L{cx + cw / 2 + 8},{top} Z" '
                  f'fill="{tint(ORANGE)}" stroke="{ORANGE}" stroke-width="2.6" stroke-linejoin="round"/>')
    f.body.append(f'<ellipse cx="{cx}" cy="{top}" rx="{cw / 2 + 8}" ry="10" fill="{WHITE}" stroke="{ORANGE}" stroke-width="2.2"/>')
    pad = ROLES["env"][1]
    ytop = top + 42
    for sgn in (-1, 1):
        wall = cx + sgn * (cw / 2 - 2)
        x0 = wall - 40 if sgn < 0 else wall
        f.body.append(f'<rect x="{x0 - 4 if sgn < 0 else x0 + 4}" y="{ytop}" width="40" height="96" rx="6" fill="{tint(pad)}" '
                      f'stroke="{pad}" stroke-width="2.2"/>')
        f.text(x0 + (16 if sgn < 0 else 24), ytop + 118, "指尖", 13, INK_2, anchor="middle")
    ymid = ytop + 48
    for sgn in (-1, 1):
        wall = cx + sgn * (cw / 2 - 2)
        arrow(f, (wall, ymid), (wall - sgn * 54, ymid), BLUE, 3)
        f.text(wall - sgn * 28, ymid - 10, "N", 15, BLUE, anchor="middle", bold=True)
        fx = cx + sgn * (cw / 2 - 26)
        arrow(f, (fx, ymid + 50), (fx, ymid - 42), GREEN, 3)
        f.text(fx + sgn * 14, ymid - 30, "f", 15, GREEN, anchor="middle", bold=True)
    arrow(f, (cx, ymid - 20), (cx, ymid + 66), VERMILION, 3)
    f.text(cx + 12, ymid + 62, "mg", 15, VERMILION, bold=True)
    f.text(24, 336, "N：指尖压在杯壁上的力，向内　　f：摩擦力，向上　　mg：杯子的重力，向下", 14, INK, avail=872)
    f.text(24, 368, "能提起来：两侧摩擦力之和托得住重力，2f ≥ mg；每侧 f 最大是 μN（μ 是摩擦系数）", 14, INK, bold=True, avail=872)
    f.text(24, 396, "压力 N 从哪来：夹爪的目标是“合拢到 0”，杯子挡着，目标与实际之间一直有差距，PD 驱动就一直在出力（第 5 节）", 13, INK_2, avail=872)
    f.text(24, 418, "摩擦系数和软硬都是仿真里的近似值，所以一夹一放的结果对这些设置很敏感（第 7.3 节）", 13, INK_2, avail=872)
    return f

def drive_chain():
    W, H = 920, 380
    f = Figure("fig-2-10-drive-chain", W, H,
               title="控制器输出的力矩要经过驱动器、电机和减速器，才变成关节的转动",
               subtitle="编码器把实际角度送回控制器，构成关节自己的闭环，比“观测 → 策略 → 动作”那一圈快得多",
               evidence="归纳 · Modern Robotics 8.9 节，未核对实际电机",
               alt=("从左到右：控制器算出力矩指令，再换算为电流指令；驱动器调整电压使电流达到要求；电机输出力矩；减速器放大力矩、降低转速；"
                    "关节转动。编码器测出实际角度和速度，送回控制器。控制器的目标来自轨迹生成。"))
    bw, gap, y, bh = 140, 43, 148, 66
    xs = [24 + i * (bw + gap) for i in range(5)]
    items = [("控制器", None, "policy"), ("驱动器", "放大器", "env"), ("电机", None, "env"), ("减速器", None, "env"), ("关节", "转动", "env")]
    for x, (label, sub, role) in zip(xs, items):
        f.box(x, y, bw, bh, label, sub=sub, role=role)
    labels = ["把力矩指令\n换算为电流指令", "调电压\n让电流达标", "输出力矩\n小而转得快", "力矩放大\n转速降低"]
    for i, text in enumerate(labels):
        a, b = (xs[i] + bw, y + bh / 2), (xs[i + 1], y + bh / 2)
        f.arrow([a, b])
        f.text((a[0] + b[0]) / 2, y - 22, text, 13, INK_2, anchor="middle", halo=True)
    ex, ey, ew, eh = xs[4], 280, bw, 54
    f.box(ex, ey, ew, eh, "编码器", sub="测量", role="env")
    f.arrow([(xs[4] + bw / 2, y + bh), (xs[4] + bw / 2, ey)])
    f.text(xs[4] + bw / 2 + 10, (y + bh + ey) / 2 + 5, "转到哪了", 13, INK_2, halo=True)
    f.arrow([(ex, ey + eh / 2), (xs[0] + bw / 2, ey + eh / 2), (xs[0] + bw / 2, y + bh)])
    f.text((xs[0] + bw / 2 + ex) / 2, ey + eh / 2 - 10, "实际角度、速度（每秒约上千次）", 13, INK_2, anchor="middle", halo=True)
    f.arrow([(xs[0] + bw / 2, 92), (xs[0] + bw / 2, y)])
    f.text(xs[0] + bw / 2 + 12, 106, "目标角、目标速度（来自轨迹生成）", 13, INK_2, halo=True)
    f.legend([("role", "policy", "做决定的控制器"), ("role", "env", "环境与物理")], y=H - 22)
    return f


def build(out_dir):
    return [degrees_of_freedom().save(out_dir), arm_joints().save(out_dir), coordinate_example().save(out_dir),
            contact_forces().save(out_dir), drive_chain().save(out_dir)]


if __name__ == "__main__":
    for p in build(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "docs" / "assets"):
        print(p)
