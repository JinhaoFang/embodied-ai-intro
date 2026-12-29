"""新版 02–06。四幅教学对照，数值和前提在各章正文中给出。"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.resolve()))
from pilot_ground import G1, G2, G3, G4, G5, circle, motor, path
from figstyle import BELIEF, CUP, CUP_SHADE, Figure, INK, INK_2, WHITE


def line(d, color=G4, width=1.5, dash=""):
    return path(d, "none", color, width, f' stroke-dasharray="{dash}"' if dash else "")


def rect(x, y, width, height, color, r=0):
    return (f'<rect x="{x}" y="{y}" width="{width}" height="{height}" '
            f'rx="{r}" fill="{color}"/>')


def cup():
    """侧视杯，底部中心为原点，口径 40，杯底宽 30。"""
    return "".join([
        path("M-20 -42L-15 -2Q-15 0 -12 0H12Q15 0 15 -2L20 -42Z", CUP),
        path("M10 -41L8 0H12Q15 0 15 -2L20 -42Z", CUP_SHADE, extra=' opacity=".62"'),
        f'<ellipse cx="0" cy="-42" rx="20" ry="3.5" fill="{CUP_SHADE}"/>',
        f'<ellipse cx="0" cy="-41.5" rx="16.5" ry="2" fill="{CUP}"/>',
    ])


def cart():
    """图 2.1。车心正下方为原点，前后缘各 20 cm。网页直接复用车身。"""
    return "".join([
        '<g class="pan-cart" data-reach="55" data-nose="20">',
        rect(-4, -58, 8, 43, G4, 1),
        rect(-3, -56, 2, 40, G2),
        rect(-8, -24, 16, 7, G5, 2),
        rect(-20, -18, 40, 14, G5, 3),
        rect(-20, -18, 40, 9, G2, 3),
        path("M-19 -11H19V-9H-19Z", G3),
        rect(-16, -16, 10, 3, G4, 1),
        line("M-14 -14.5H-10", G1, .7),
        rect(13, -16, 5, 4, G5, 1),
        motor(-13, -5.5, 5.5), motor(13, -5.5, 5.5),
        line("M0 -58H55", G4, 2.4),
        line("M0 -58H34", G3, 4),
        line("M0 -58H17", G5, 6),
        line("M0 -59H17", G4, 1.2),
        motor(0, -58, 5),
        circle(55, -58, 2.3, G5), circle(55, -58, 1, WHITE),
        "</g>",
    ])


def reach(out):
    f = Figure("fig-2-1-table-reach", 820, 360,
               title="小车停在哪里，决定了手能伸到桌上的什么地方",
               subtitle="侧面看，横杆末端的圆点是手能伸到的最远位置。手臂从车身中央向前伸 55 厘米。",
               alt="侧面看小车和餐桌，车身中央离桌边四十厘米时还差十厘米才够到杯心，往前开十厘米就刚好够到。",
               evidence="计算 · 车心、桌边和杯心在同一条线上")
    for edge, distance in [(246, 40), (646, 30)]:
        depth, k, floor = 25, 2.8, 282
        end = 55 - distance
        f.body += [
            f'<g transform="translate({edge} {floor}) scale({k})">',
            line("M-74 0H51", G3, .8),
            rect(0, -34, 51, 34, G1),
            rect(0, -34, 51, 4, G3),
            line("M0 -34V0", G4, .8),
            f'<g transform="translate({-distance} 0)">', cart(), "</g>",
            line(f"M{-distance} -65V-68H{depth}V-65M0 -70V-36", G3, .6),
            line(f"M{depth} -65V-50", G4, .7, "1 1.4"),
            f'<g transform="translate({depth} -34) scale(.32)">', cup(), "</g>",
        ]
        if end < depth:
            f.body.append(line(f"M{end} -54H{depth}M{end} -56V-52M{depth} -56V-52", G5, .8))
        f.body.append("</g>")
        f.text(edge-distance*k/2, 82, f"{distance} 厘米", 13, INK_2, "middle")
        f.text(edge+depth*k/2, 82, f"{depth} 厘米", 13, INK_2, "middle")
        f.text(edge+depth*k, 229, "杯心", 13, INK_2, "middle")
        f.text(edge-42, 308, "还差 10 厘米" if end < depth else "刚好够到", 15, INK, "middle", True)
    f.save(out)


def detour_objects():
    """俯视高罐和带把手的黄杯。四个备选点在 (±72, ±36)。"""
    return "".join([
        '<g class="pan-can" data-x="72" data-y="36" data-start="110" data-radius="35">',
        circle(0, 0, 35, G5), circle(0, 0, 33, G2), circle(0, 0, 29, G1),
        circle(0, 0, 27, G2),
        line("M-5 -4Q0 -18 5 -4L3 4Q0 9 -3 4Z", G4, 2),
        circle(0, 1, 2, G4), line("M-6 10Q0 7 6 10Q10 17 0 18Q-10 17 -6 10Z", G4, 2),
        '<g transform="translate(0 -132)">',
        line("M15 -8C35 -9 35 9 15 8", CUP_SHADE, 5),
        circle(0, 0, 20, CUP), circle(0, 0, 16, CUP_SHADE), circle(0, 2, 14, CUP),
        line("M-13 0Q-11 -10 -3 -12", WHITE, 1.6),
        "</g></g>",
    ])


def switch_sides(out):
    f = Figure("fig-4-1-switch-sides", 820, 426,
               title="两个位置各自都能去，连起来却可能穿过高罐",
               subtitle="从下方出发，两次都只选一侧的示范点。细虚线是两位示范者的路线，粗线是选出的计划。",
               alt="从起点绕向黄杯，两个时刻都选左边可以绕过高罐，先选左边再选右边，连接两点的直线会穿过罐子。",
               evidence="计算 · 对称折线，未执行碰撞动作")
    for cx, second in [(207, -1), (613, 1)]:
        cy = 235
        f.body.append(f'<g transform="translate({cx} {cy})">')
        for side in [-1, 1]:
            x = 72*side
            f.body.append(line(f"M0 110L{x} 36V-36L0 -110", G3, 1.8, "4 5"))
        f.body.append(detour_objects())
        if second < 0:
            f.body.append(line("M0 110L-72 36V-36L0 -110", G5, 3))
        else:
            r = 35 / math.hypot(72, 36)
            u, v = -72*r, 36*r
            f.body += [
                line(f"M0 110L-72 36L{u} {v}", G5, 3),
                line(f"M{u} {v}L72 -36L0 -110", G5, 2.4, "3 5"),
                circle(u, v, 9, WHITE),
                line(f"M{u-4} {v-4}l8 8M{u-4} {v+4}l8 -8", G5, 2.6),
            ]
        for y, sign in [(36, -1), (-36, second)]:
            for side in [-1, 1]:
                f.body += [circle(side*72, y, 8, G5 if sign == side else G3),
                           circle(side*72, y, 5, G5 if sign == side else WHITE)]
            f.text(cx+96, cy+y+5, "第一处" if y > 0 else "第二处", 13, INK_2)
        f.body += [circle(0, 110, 4.2, G5), "</g>"]
        f.text(cx+19, cy+115, "起点", 13, INK_2)
        f.text(cx, 379, "先左后左，能通过" if second < 0 else "先左后右，撞上高罐", 15, INK, "middle", True)
    f.save(out)


def after(out):
    f = Figure("fig-5-1-cup-after", 796, 330,
               title="预想中已经离桌的杯子，执行后可能还在原处",
               subtitle="同一条抬手指令。点状的杯子来自预测，实心的杯子来自执行后的场景。",
               alt="左边用散点表示预计提起来的黄杯，右边同一时刻的相机却看见杯子留在桌上。",
               evidence="归纳 · 抬手的教学示意，未运行模型")
    for x, predict in [(200, True), (596, False)]:
        f.body += [
            f'<g transform="translate({x} 155)">',
            rect(-155, 86, 310, 9, G1),
            line("M-155 86H155", G3, 1.5),
            rect(-7, -74, 14, 28, G2),
            rect(-30, -53, 60, 15, G5, 3),
            line("M-19 -39L-22 -27V1M19 -39L22 -27V1", G5, 8),
        ]
        if predict:
            for y in range(-25, 17, 5):
                w = 15 + (16-y)*5/42
                for u in range(-20, 21, 5):
                    if abs(u) <= w:
                        f.body.append(circle(u, y, 1.6, BELIEF))
        else:
            f.body += ['<g transform="translate(0 86)">', cup(), '</g>']
        f.body.append("</g>")
        f.text(x, 278, "预想的画面" if predict else "执行后看到的画面", 15, INK, "middle", True)
    f.save(out)


def progress(out):
    f = Figure("fig-6-1-progress", 840, 343,
               title="同样是四次合计十二分，完整做成的次数可以从零到三",
               subtitle="每一行是一次尝试，每完成一步点亮一格。四步都完成，才把红薯装好并关上炸篮。",
               alt="两份假想记录都拿到十二分。每次各得三分时没有一次做完，三次得满分、一次零分时有三次做完。",
               evidence="计算 · 教学分配，非论文实测")
    for start, scores in [(110, (3, 3, 3, 3)), (520, (4, 4, 4, 0))]:
        for j, name in enumerate(("拉开", "拿起", "放入", "关好")):
            f.text(start+62*j+23, 100, name, 13, INK_2, "middle")
        for i, n in enumerate(scores):
            y = 115+37*i
            f.text(start-16, y+17, f"第 {i+1} 次", 13, INK_2, "end")
            for j in range(4):
                x = start+62*j
                f.body.append(rect(x, y, 46, 23, CUP if j < n else G1, 4))
                if j < n:
                    f.body.append(line(f"M{x+17} {y+11}l4 4l8 -8", INK, 2))
            f.text(start+253, y+17, f"{n} 分", 13, INK, "start", True)
        f.text(start+110, 286, f"平均进度 75%，做完 {scores.count(4)} 次", 15, INK, "middle", True)
    f.save(out)


def build(out):
    reach(out)
    switch_sides(out)
    after(out)
    progress(out)
