"""新版第一章。视点对照和同一栋楼里的三种本领。绘图单位为示意，未标定相机。"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.resolve()))
import pilot_ground as dog
from pilot_ground import path, circle, motor, G1, G2, G3, G4, G5
from figstyle import Figure, INK, INK_2, WHITE, CUP, CUP_SHADE, SERIES


def box(x, y, w, h, fill, r=0):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"/>'


def line(d, color=G3, w=1):
    return path(d, 'none', color, w)


def doors():
    """正面照片。墙面中心为原点，灯是两台电梯之间的一颗小圆点。"""
    parts = [box(-340, 0, 680, 191, G1), box(-340, 184, 680, 7, G3)]
    for x in range(-320, 321, 40):
        parts.append(line(f'M{x} 0V184', WHITE if x else G2, .7))
    parts += [box(-340, 0, 680, 10, G2), box(-340, 3, 680, 3, G3)]
    for x in (-100, 100):
        parts += [f'<g transform="translate({x},0)">', box(-68, 33, 136, 158, G4),
                  box(-64, 36, 128, 155, G3), box(-60, 40, 120, 151, G5),
                  box(-57, 43, 114, 147, G2), box(1, 43, 56, 147, G3),
                  path('M-57 108L57 66V83L-57 125ZM-57 130L57 88V93L-57 135Z',
                       WHITE, extra=' opacity=".21"'), line('M0 42V190', G5, 2),
                  line('M-55 43V189M55 43V189', WHITE, .6), box(-14, 18, 28, 10, G5, 1),
                  line('M-8 24L-5 21L-2 24M2 21L5 24L8 21', G2, 1.5),
                  box(-63, 189, 126, 3, G4), '</g>']
    parts += [box(-12, 96, 24, 33, G4, 3), circle(0, 112, 9.6, G5),
              circle(0, 112, 7.6, G3), '<g class="call-light">', circle(0, 112, 7.6, CUP),
              line("M-4 113L0 109L4 113", INK, 1.9), '</g>']
    return ''.join(parts)


def column():
    parts = [box(-54, -2, 108, 234, G3), box(-53, 0, 15, 234, G2), box(40, 0, 14, 234, G4)]
    parts += [line(f'M{x} 0V230', G2, .7) for x in range(-32, 40, 6)]
    parts += [box(-54, 194, 108, 2, G4), box(-54, 196, 108, 34, G5)]
    return ''.join(parts)


def photo(dx):
    # 柱面在相机到墙的一半处，故其像移为后墙的两倍。
    floor = ''.join(line(f'M0 136L{x} 252', G2) for x in range(-520, 521, 65))
    return (f'<svg viewBox="-200 0 400 224" width="400" height="224" overflow="hidden">'
            + box(-200, 0, 400, 224, WHITE) + floor + line('M-200 205H200M-200 216H200', G2)
            + f'<g class="elevator-wall" transform="translate({-dx},0)">{doors()}</g>'
            + f'<g class="elevator-post" transform="translate({-dx*2},0)">{column()}</g></svg>')


def lobby(out):
    f = Figure("fig-1-1-lobby", 860, 372, title="同一个按钮，换个位置才看得见",
               subtitle="小车沿着墙面横移，近处的柱子在照片里移得更远。",
               evidence="归纳 · 简化视角，非相机实拍",
               alt="同一座电梯厅，正对柱子时看不到上行键，向旁边移动后可以看见亮着的灯。")
    for x, dx, label in [(20, 0, "正对柱子"), (440, -94, "向左挪动后")]:
        f.body.append(f'<g transform="translate({x} 78)">{photo(dx)}</g>')
        f.text(x + 200, 326, label, 15, INK, "middle", True)
    f.save(out)


def rover(arm=False):
    parts = [box(-45, -33, 90, 24, G5, 7), box(-46, -30, 92, 10, G2, 3),
             box(-42, -19, 84, 5, G4, 1), box(-29, -42, 56, 11, G4, 3),
             line('M-23 -40V-92', G5, 6), box(-35, -102, 28, 14, G4, 3),
             circle(-12, -95, 5, G5), circle(-11, -96, 2, WHITE)]
    for x in [-28, 28]:
        parts += [motor(x, -12, 12), circle(x, -12, 4, G1)]
    if arm:
        parts += [line("M12 -42L-2 -98L65 -123", G5, 14), line("M12 -42L-2 -98L65 -123", G2, 9),
                  motor(12, -42, 10), motor(-2, -98, 10), motor(65, -123, 8),
                  line("M70 -123H84L90 -128H100M84 -123L90 -118H100", G5, 3)]
    return ''.join(parts)


def hall(out):
    f = Figure("fig-1-2-hall", 860, 319, title="同一栋楼，身体要解决的困难不同",
               subtitle="到达门前、触动按钮、跨上台阶，需要的本领可以出现在同一台机器人身上。",
               evidence="归纳 · 三项楼内任务示意",
               alt="在同一座建筑中，小车要绕开柱子，机械臂要伸到按钮前，四足机器人经过台阶时还得找到支撑。")
    for x, name, desc, key in [(145, "到达门前", "找到一条走得通的路", "drive"),
                                (430, "按动按钮", "让手够到并压下去", "press"),
                                (715, "跨上台阶", "落脚时能支撑住身体", "climb")]:
        parts = [f'<g class="hall-{key}" transform="translate({x} 233)">',
                 line('M-123 0H123', G3, 1.4)]
        if key == "climb":
            parts += ['<g class="hall-dog" transform="translate(-108 -125.4) scale(.6)">',
                      dog.body(), '<g class="hall-lift">', dog.leg(dog.HIP, (289, 151)), '</g>',
                      '<g class="hall-flat" display="none">', dog.leg(dog.HIP, (254, 201)), '</g></g>',
                      path("M44 0V-30H89V-60H127V0Z", G1),
                      line("M44 0V-30H89V-60H127",G4,2), box(44,-31,46,5,CUP)]
        else:
            parts += [box(86,-157,24,157,G1),line("M86 -157V0",G4,2),
                      '<g class="hall-panel">',box(81,-136,7,26,G4,1),box(77,-130,6,14,CUP,1),'</g>',
                      f'<g class="hall-car" transform="translate(-23 0)">{rover(key=="press")}</g>']
            if key=="drive":
                parts += [line("M-120 -2H-70", G3, 1),box(-65,-2,88,4,CUP,1)]
        parts.append('</g>')
        f.body.extend(parts)
        f.text(x, 258, name, 15, INK, "middle", True)
        f.text(x, 279, desc, 13, INK_2, "middle")
    f.save(out)


def detour(out):
    """等时、同起点、相同输入的两份示范。轨迹为镜像的二次贝塞尔曲线。"""
    f = Figure("fig-1-5-detour", 848, 372, title="两条示范都绕开了罐子，它们的中线却撞上了",
               subtitle="从正上方看桌面。两次都从下方出发，夹爪只能在同一高度平移。虚线是计划，圆点是同一时刻的位置。",
               evidence="计算 · 对称路线示意，未运行学习模型",
               alt="俯视桌面，左右两条对称的示范都绕过高罐。将同一时刻的两个位置取平均，中间的路线会碰到罐子。")
    travel, swing, radius = 96, 72, 33
    # 局部坐标中心是罐子。杯子和罐子均为俯视图，终点是杯旁的目标点。
    disk = [f'<g class="detour-table" data-travel="{travel}" data-swing="{swing}" data-radius="{radius}">',
            circle(0, 0, radius, G4), circle(0, 0, radius-2, G2), circle(0, 0, radius-6, G1),
            circle(0, 0, radius-8, G2),
            line('M-5 -4Q0 -18 5 -4L3 4Q0 9 -3 4Z', G4, 2), circle(0, 1, 2, G4),
            line("M-6 10Q0 7 6 10Q10 17 0 18Q-10 17 -6 10Z", G4, 2),
            f'<g transform="translate(0 {-travel-21})">',
            line('M15 -8C35 -9 35 9 15 8', CUP_SHADE, 5),
            circle(0, 0, 20, CUP), circle(0, 0, 16, CUP_SHADE),
            circle(0, 2, 14, CUP), line('M-13 0Q-11 -10 -3 -12', WHITE, 1.6),
            '</g>', '</g>']
    for side, x in enumerate([222, 626]):
        f.body.append(f'<g transform="translate({x} 227)">')
        for sign in [-1, 1]:
            f.body.append(path(f"M0 {travel}Q{sign * swing*2} 0 0 {-travel}", "none",
                               G2 if side else G4, 1.8, ' stroke-dasharray="4 5"'))
        f.body.extend(disk)
        f.body.append(line(f'M{-swing} 0H{swing}', G4, 1.2))
        for sign in [-1, 1]:
            f.body.append(circle(sign*swing, 0, 5, G3 if side else G5))
        f.body.append(circle(0, travel, 4, G5))
        if side:
            f.body += [path(f"M0 {travel}V{-travel}", "none", G5, 2.5, ' stroke-dasharray="4 5"'),
                       circle(0, 0, 9, WHITE), line('M-5 -5L5 5M-5 5L5 -5', G5, 2.5)]
        f.body.append('</g>')
        f.text(x+22, 329, '起点', 13, INK_2)
        f.text(x+55, 115, '黄杯', 13, INK_2)
        f.text(x+103, 232, '中点在罐内' if side else '两个位置', 14, INK, bold=True)
        f.text(x-167, 114, '取平均' if side else '两份示范', 16, INK, bold=True)
    f.save(out)


def pi_action(out):
    """图文信息和机器人状态分路进入 π0。只画信息依赖和推理时的动作更新。"""
    alt = "π0 的视觉语言主干处理画面和指令，动作专家结合图文信息、关节角和候选动作，逐轮修正一段动作。"
    f = Figure("fig-1-6-pi-action", 836, 386, alt=alt,
               title="π0 用画面和指令辨认目标，还要知道手从哪里出发",
               subtitle="以拿黄杯为例。箭头表示信息的去向，回线是模型内部的计算。",
               evidence="归纳 · π0 论文图 3 及第 IV 部分，路径为教学示意")
    def cups(x, y):
        for dx, color in [(-32, CUP), (32, SERIES[0])]:
            f.body.extend([f'<g transform="translate({x+dx} {y})">',
                           line("M10 -6C24 -8 24 8 10 6", color, 3),
                           circle(0, 0, 14, color), circle(0, 0, 11, WHITE),
                           circle(0, 0, 9, color), '</g>'])
    cups(112, 114)
    f.text(112, 159, '画面与“拿黄杯”', 15, INK, 'middle', True)
    f.box(268, 86, 242, 82, '视觉语言主干（VLM）', '把指令和画面联系起来', 'policy')
    f.box(268, 226, 242, 78, '动作专家', '估计这段动作该怎样改', 'policy')
    f.arrow([(204, 127), (268, 127)])
    f.arrow([(389, 168), (389, 226)], '图文信息', label_at=(433, 201))
    f.text(112, 235, '关节角', 15, INK, 'middle', True)
    f.text(112, 257, '手从两杯之间出发', 13, INK_2, 'middle')
    f.arrow([(204, 242), (268, 242)])
    f.text(112, 291, '起初随机的一串数', 14, INK, 'middle')
    f.arrow([(204, 286), (268, 286)])
    f.arrow([(449, 304), (449, 339), (328, 339), (328, 304)])
    f.text(389, 364, '改过的候选动作与生成进度', 13, INK_2, 'middle')
    f.arrow([(510, 264), (643, 264)], '多轮修正后')
    f.text(724, 105, '输出一段动作', 15, INK, 'middle', True)
    cups(724, 160)
    f.arrow([(724, 248), (724, 226), (692, 194), (692, 181)], kind="focus")
    f.body += [line("M710 242V254L718 260M738 242V254L730 260M707 264H741", G5, 2.5),
               box(715, 264, 18, 11, G5, 1)]
    f.text(724, 307, "手向左前方伸", 14, INK, 'middle')
    f.save(out)


def build(out):
    lobby(out)
    hall(out)
    detour(out)
    pi_action(out)
