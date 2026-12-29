"""图 1.3　Miki 等（2022）两种接触的方向示意。坐标只用于绘图。

网页直接取这张图的机身、连杆和障碍物，沿两幅画之间的行程移动前脚。
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from figstyle import BELIEF, CUP, CUP_SHADE, Figure, INK, INK_2, WHITE, WORLD  # noqa: E402

G1, G2, G3, G4, G5 = WORLD
HIP = (216, 48)
THIGH, SHIN, R = 74, 102, 8
TOP, FLOOR = 155, 209
POSES = {"foam": ((271, 119), (271, 186)), "clear": ((175, 174), (222, 174))}


def path(d, fill, stroke="none", width=1, extra=""):
    return (f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" '
            f'stroke-linejoin="round" stroke-linecap="round"{extra}/>')


def circle(x, y, r, color):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{color}"/>'


def motor(x, y, r):
    return (circle(x, y, r, G5) + circle(x, y, r * .8, G4)
            + circle(x, y, r * .65, G5) + circle(x, y, r * .21, G3))


def leg(hip, foot, *, rear=False, active=False):
    """两段固定长度的连杆。膝关节弯向机身内侧。"""
    x, y = hip
    u, v = foot
    dx, dy = u - x, v - y
    dist = math.hypot(dx, dy)
    bend = math.acos((dist**2 + THIGH**2 - SHIN**2) / (2 * THIGH * dist))
    a = math.atan2(dy, dx) + (-bend if rear else bend)
    kx, ky = x + THIGH * math.cos(a), y + THIGH * math.sin(a)
    b = math.atan2(v - ky, u - kx)
    return "".join([
        f'<g class="ground-thigh" transform="translate({x} {y}) rotate({math.degrees(a):.3f})">',
        path("M0 -13L55 -9L74 -11V11L57 10L0 14Z", G5),
        path("M9 -9L57 -6L62 -2H9Z", G4),
        path("M20 4H53", "none", G4, 1.5),
        motor(0, 0, 14), "</g>",
        f'<g class="ground-shin" transform="translate({kx:.3f} {ky:.3f}) rotate({math.degrees(b):.3f})">',
        path("M6 -5H88L101 -4V4L86 5H6Z", G4),
        path("M10 -4H88V0H10Z", G2),
        path("M0 -12L22 -7V7L0 12Z", G5),
        path("M80 -6H97V6H80Z", G5),
        path("M83 -4V4M87 -4V4", "none", G4, 1.4),
        motor(0, 0, 12), "</g>",
        f'<g class="ground-toe" transform="translate({u} {v})">',
        circle(0, 0, R, CUP if active else G5),
        path("M-7 2Q1 6 7 -3A7.6 7.6 0 0 1 -7 2", CUP_SHADE if active else G4),
        "</g>",
    ])


def body():
    # 远侧两条腿略错开，露出四个落脚位置。
    return "".join([
        '<g class="ground-body"><g opacity=".62">',
        leg((68, 41), (87, 193), rear=True),
        leg((226, 41), (199, 193)), "</g>",
        path("M15 32L32 18H213L229 28L225 57L202 72H31L13 54Z", G4),
        path("M14 35L32 18H213L226 32H96L83 42H12Z", G2),
        path("M23 45L32 37H205L214 45V59L189 67H36Z", G3),
        path("M68 39H190V45H68Z", G5),
        path("M98 38L103 29H137L142 38Z", G5),
        path("M101 25V54M177 19V62", "none", G4, 2),
        path("M124 18V12H157V18M89 18V6M194 18L198 6H205L211 19", "none", G5, 3),
        path("M54 19V11H70V19Z", G4),
        path("M54 15H70", "none", G1, 2),
        path("M9 33H29V55H9Z", G5),
        path("M218 22H237L249 33L246 51L225 57Z", G5),
        path("M227 27H237L247 36L243 46L231 50Z", G3),
        circle(238, 38, 8, G5), circle(238, 38, 5, G4), circle(240, 36, 1.6, WHITE),
        path("M235 23L248 26L255 39L247 51H232", "none", G4, 3),
        leg((39, 48), (22, 201), rear=True), "</g>",
    ])


def terrain(foam, pressed):
    floor = path("M8 209H342", "none", G3, 1.4)
    if not foam:
        return floor + "".join([
            path("M230 209V155H324V209", "none", G4, 1.6),
            path("M234 207V160H320V207", "none", G3),
            path("M247 188L262 169M255 188L266 174M292 200L307 181", "none", G2, 2.5),
        ])
    # 侧面看泡沫。两条曲线的控制点一一对应，脚底与凹陷处相切。
    surface = ("M230 172C249 174 261 194 271 194C292 194 292 155 309 155H324"
               "V167H309C299 167 299 206 271 206C258 206 244 186 230 184Z" if pressed else
               "M230 155C249 155 261 155 271 155C292 155 292 155 309 155H324"
               "V167H309C299 167 299 167 271 167C258 167 244 167 230 167Z")
    pores = ("M234 179h0M241 183h0M250 186h0M258 196h0M266 198h0M275 203h0"
             "M283 197h0M289 195h0M294 184h0M294 177h0M300 170h0M306 160h0" if pressed else
             "M234 160h0M241 163h0M250 159h0M258 162h0M266 158h0M275 164h0"
             "M283 159h0M289 162h0M294 160h0M298 163h0M300 161h0M306 160h0")
    return (floor + path("M304 167H321V209H304Z", G2)
            + path("M304 167H310V209H304Z", G3)
            + path(surface, G1, G4, 1.15, ' class="ground-pad"')
            + path(pores + "M313 163h0M320 159h0", "none", G3, 2.5, ' class="ground-pores"'))


def panel(f, kind, baseline):
    foam = kind == "foam"
    start, end = POSES[kind]
    original = TOP if foam else FLOOR
    actual = end[1] + R if foam else end[1]
    labels = ("泡沫", "脚陷下去", "下调") if foam else ("透明块", "脚被挡住", "上调")
    f.body.extend([
        f'<g class="ground-{kind}" transform="translate(22 {baseline - FLOOR * .86}) scale(.86)"'
        f' data-links="{HIP[0]} {HIP[1]} {THIGH} {SHIN} {R}" data-estimate="{original}">',
        body(), '<g class="ground-step">', terrain(foam, False), leg(HIP, start, active=True),
        "</g></g>",
    ])
    f.text(27, baseline - 195, labels[0], 15, INK, bold=True)
    f.text(94, baseline - 195, "准备踩上去" if foam else "按平地迈步", 14, INK_2)
    f.text(380, baseline - 195, f"{labels[1]}，控制器{labels[2]}高度估计", 15, INK, bold=True)

    # 特写只保留前腿和障碍。两排使用相同的视窗和地面基准。
    scale = 1.75
    left = 380 - 151 * scale

    def y(h):
        return baseline + scale * (h - FLOOR)

    f.body.extend([
        f'<g transform="translate({left} {y(0)}) scale({scale})" clip-path="url(#crop)">',
        f'<g class="ground-{kind}-end">', terrain(foam, True), leg(HIP, end, active=True),
        "</g></g>",
    ])
    for x in range(230, 340, 5):
        f.dot(left + x * scale, y(original), 2.4, BELIEF)
    x = left + (end[0] if foam else end[0] + R) * scale
    f.polyline([(x, y(actual)), (706, y(actual))], G5, 1.6)
    f.dot(x, y(actual), 3, G5)
    f.text(716, y(original) + 5, "原先估计", 14, INK_2)
    f.text(716, y(actual) + 5, "脚底" if foam else "接触处", 14, INK, bold=True)


def build(out):
    f = Figure("fig-1-3-ground", 800, 567,
               title="脚一碰到障碍，地形高度的估计就变了",
               subtitle="左边是落脚前，右边放大接触处。黄点标出落脚前估计的地面高度。",
               alt="四足机器人踩下去，泡沫凹陷，脚落得比预想的低。换成透明块，原先看似平坦的路上却有一道台阶。",
               evidence="归纳 · Miki 等，2022")
    f.back.append('<defs><clipPath id="crop"><rect x="151" y="106" width="195" height="111"/></clipPath></defs>')
    panel(f, "foam", 289)
    panel(f, "clear", 511)
    f.save(out)
