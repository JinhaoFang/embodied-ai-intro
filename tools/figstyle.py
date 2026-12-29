"""
全书配图的共享样式与绘图原语：颜色、字体、字号、线宽、箭头只在这里定义一次，图源文件不写死任何颜色值。
规范见 docs/agents/figures.md；图源在 figures/，数据图由 experiments/chNN_*.py 调用本模块绘制。

角色色（结构图里“这东西属于谁”，Okabe–Ito 色板，对色觉障碍友好）
  policy  策略与决策者：学出来的策略、专家脚本、做决定的控制器        蓝 #0072B2
  env     环境与物理：仿真器、物理引擎、关节驱动、传感器、场景        青绿 #009E73
  truth   真值与判分：读仿真真值的一方、成功判定、基准与评测          橙 #E69F00
  data    数据与训练：示范、训练集、损失、参数                        紫红 #CC79A7
  fail    失败与错误：超时、拒绝、漏检                                朱红 #D55E00
  neutral 任务、接口与说明：无填充、细边框                            灰 #8C959F
数据图不用角色色，系列按 SERIES 顺序取色；结果编码固定为 OUTCOME（形状 + 颜色双编码）。

状态：built 已学（实线、浅底）；focus 本章（加粗描边 + “本章”角标，不另占颜色）；later 后续章节（点线、灰字）。
线型：实线箭头 = 运行时的数据或指令，旁边写数据名；虚线箭头 = 事先写定的规则或一次性交接；
      虚线容器 = 反复执行的循环体；实线浅灰容器 = 一个程序或系统的边界；点线框 = 后续章节才出现。

用法：
  from figstyle import Figure
  f = Figure("fig-1-3-closed-loop", 920, 600, title="结论句", subtitle="读法", evidence="L0 · 教学抽象", alt="替代文字")
  f.box(x, y, w, h, "策略", sub="观测 → 动作", role="policy")
  f.arrow([(x1, y1), (x2, y2)], label="动作")
  f.save("docs/assets")
保存时检查：文字不得超出所在框、字号不小于 MIN_FONT、角色色不超过 4 种、注释不超过 3 条；违反时抛出 FigureError。
文字宽度优先用系统 Pango（与 librsvg 渲染一致）测量，没有 Pango 时按字符估算并留出余量。
"""

from __future__ import annotations

import ctypes
import html
import math
from pathlib import Path

ROLES = {
    "policy": ("策略与决策者", "#0072B2"),
    "env": ("环境与物理", "#009E73"),
    "truth": ("真值与判分", "#E69F00"),
    "data": ("数据与训练", "#CC79A7"),
    "fail": ("失败与错误", "#D55E00"),
    "neutral": ("任务、接口与说明", "#8C959F"),
}
SERIES = ["#0072B2", "#D55E00", "#009E73", "#E69F00", "#CC79A7", "#56B4E9"]
OUTCOME = {
    "success": ("circle", "#0072B2", "成功"),
    "fail": ("cross", "#D55E00", "失败"),
    "fail_other": ("cross", "#E69F00", "其他失败"),
}

INK = "#1F2328"
INK_2 = "#57606A"
INK_3 = "#8C959F"
LINE = "#57606A"
RULE = "#D0D7DE"
PANEL = "#F6F8FA"
WHITE = "#FFFFFF"

FONT = "'Noto Sans CJK SC','Source Han Sans SC','PingFang SC','Microsoft YaHei',sans-serif"
MONO = "'JetBrains Mono','DejaVu Sans Mono',Consolas,Menlo,monospace"
MEASURE_FONT = "Noto Sans CJK SC"
MEASURE_MONO = "DejaVu Sans Mono"

SIZE_TITLE = 19
SIZE_SUBTITLE = 14
SIZE_LABEL = 15
SIZE_SUB = 13
SIZE_NOTE = 13
SIZE_TAG = 12
MIN_FONT = 12
STROKE = 1.5
STROKE_FOCUS = 3
RADIUS = 8
PAD = 12
MAX_ROLES = 4
MAX_NOTES = 3

# 站点的主色：世界用灰，机器人在意的东西用杯黄，它以为的样子用散点黄。新画的图优先只用这几种。
CUP, CUP_SHADE, BELIEF = "#F0BE00", "#CC9C00", "#C69500"
WORLD = ["#E1DFD6", "#CBC8BD", "#A6A296", "#6E6B61", "#383630"]

ALLOWED_COLORS = {CUP, CUP_SHADE, BELIEF, *WORLD} | {c.upper() for _, c in ROLES.values()} | {c.upper() for c in SERIES} | {
    INK, INK_2, INK_3, LINE, RULE, PANEL, WHITE}


# 章首导航沿用站点纸色、正文墨色与朱红书眉。角色色只落在小标记上。
BOOK_PAPER = "#FAF8F3"
BOOK_INK = "#171612"
BOOK_TEXT = "#4A4740"
BOOK_RULE = "#BAB4A5"
BOOK_TINT = "#F2EFE7"
BOOK_ACCENT = "#B0391A"
BOOK_SERIF = "'Noto Serif CJK SC','Source Han Serif SC','Songti SC',STSong,serif"
BOOK_DARK = {
    BOOK_PAPER: "#1C1C19", BOOK_TINT: "#252520", BOOK_INK: "#ECE8DD",
    BOOK_TEXT: "#C6C1B5", BOOK_RULE: "#868176", BOOK_ACCENT: "#FF8B65",
}
ALLOWED_COLORS.update(BOOK_DARK)
ALLOWED_COLORS.update(BOOK_DARK.values())


def book_theme():
    """外链 SVG 跟随宿主页面的 color-scheme；独立渲染仍可用浅色属性。"""
    return '<style>@media (prefers-color-scheme: dark) {' + ''.join(
        f'[{prop}="{light}"] {{{prop}:{dark}}}'
        for light, dark in BOOK_DARK.items() for prop in ("fill", "stroke")
    ) + '}</style>'


class FigureError(Exception):
    pass


def tint(color, amount=0.86):
    r, g, b = (int(color[i:i + 2], 16) for i in (1, 3, 5))
    mix = lambda c: round(c + (255 - c) * amount)
    return f"#{mix(r):02X}{mix(g):02X}{mix(b):02X}"


def shade(color, amount=0.25):
    r, g, b = (int(color[i:i + 2], 16) for i in (1, 3, 5))
    mix = lambda c: round(c * (1 - amount))
    return f"#{mix(r):02X}{mix(g):02X}{mix(b):02X}"


for _c in [c for _, c in ROLES.values()] + [INK]:
    ALLOWED_COLORS |= {tint(_c).upper(), tint(_c, 0.93).upper(), shade(_c).upper()}


class _Measurer:
    def __init__(self):
        self.layout = None
        try:
            pc = ctypes.CDLL("libpangocairo-1.0.so.0")
            p = ctypes.CDLL("libpango-1.0.so.0")
            cairo = ctypes.CDLL("libcairo.so.2")
        except OSError:
            return
        cairo.cairo_image_surface_create.restype = ctypes.c_void_p
        cairo.cairo_create.restype = ctypes.c_void_p
        cairo.cairo_create.argtypes = [ctypes.c_void_p]
        pc.pango_cairo_create_layout.restype = ctypes.c_void_p
        pc.pango_cairo_create_layout.argtypes = [ctypes.c_void_p]
        p.pango_font_description_from_string.restype = ctypes.c_void_p
        p.pango_font_description_from_string.argtypes = [ctypes.c_char_p]
        p.pango_font_description_set_absolute_size.argtypes = [ctypes.c_void_p, ctypes.c_double]
        p.pango_layout_set_font_description.argtypes = [ctypes.c_void_p, ctypes.c_void_p]
        p.pango_layout_set_text.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_int]
        p.pango_layout_get_pixel_size.argtypes = [ctypes.c_void_p, ctypes.POINTER(ctypes.c_int), ctypes.POINTER(ctypes.c_int)]
        self.p = p
        self.cr = cairo.cairo_create(cairo.cairo_image_surface_create(0, 8, 8))
        self.layout = pc.pango_cairo_create_layout(self.cr)
        self.cache = {}

    def width(self, text, size, bold=False, mono=False):
        if self.layout is None:
            per = [0.6 if mono else (1.0 if ord(ch) > 0x2E80 else 0.56) for ch in text]
            return sum(per) * size * (1.06 if bold else 1.0) * 1.05
        key = (text, size, bold, mono)
        if key not in self.cache:
            family = MEASURE_MONO if mono else MEASURE_FONT
            fd = self.p.pango_font_description_from_string(f"{family}{' Bold' if bold else ''}".encode())
            self.p.pango_font_description_set_absolute_size(fd, size * 1024)
            self.p.pango_layout_set_font_description(self.layout, fd)
            data = text.encode()
            self.p.pango_layout_set_text(self.layout, data, len(data))
            w, h = ctypes.c_int(), ctypes.c_int()
            self.p.pango_layout_get_pixel_size(self.layout, ctypes.byref(w), ctypes.byref(h))
            self.cache[key] = w.value * (1.08 if mono else 1.02)
        return self.cache[key]


MEASURE = _Measurer()


def text_width(text, size, bold=False, mono=False):
    return max((MEASURE.width(line, size, bold, mono) for line in str(text).split("\n")), default=0)


def esc(text):
    return html.escape(str(text), quote=True)


class Figure:
    def __init__(self, name, width, height, title=None, subtitle=None, evidence=None, alt=""):
        self.name, self.w, self.h = name, width, height
        self.title, self.subtitle, self.evidence, self.alt = title, subtitle, evidence, alt
        self.back, self.body, self.front = [], [], []
        self.paper = WHITE
        self.accessible_title = None
        self.roles, self.notes, self.problems = set(), 0, []
        self.top = 24
        if title:
            self._fit_line(title, SIZE_TITLE, True, width - 48, "标题")
            self.top = 74 if subtitle else 52
        if subtitle:
            self._fit_line(subtitle, SIZE_SUBTITLE, False, width - 48, "副标题")

    def _fit_line(self, text, size, bold, avail, what, mono=False):
        if size < MIN_FONT:
            self.problems.append(f"{what}字号 {size} 小于 {MIN_FONT}：{text}")
        need = text_width(text, size, bold, mono)
        if need > avail + 0.5:
            self.problems.append(f"{what}超出可用宽度（需要 {need:.0f}，只有 {avail:.0f}）：{text}")

    def _role(self, role):
        if role not in ROLES:
            raise FigureError(f"未知角色 {role}")
        if role != "neutral":
            self.roles.add(role)
        return ROLES[role][1]

    def text(self, x, y, text, size=SIZE_NOTE, color=INK, anchor="start", bold=False, mono=False,
             avail=None, layer="front", halo=False, italic=False, serif=False):
        if size < MIN_FONT:
            self.problems.append(f"文字字号 {size} 小于 {MIN_FONT}：{text}")
        if avail is not None:
            self._fit_line(str(text).replace("\n", " ") if "\n" not in str(text) else max(str(text).split("\n"), key=len),
                           size, bold, avail, "文字", mono)
        family = MONO if mono else BOOK_SERIF if serif else FONT
        attrs = f'font-family="{family}" font-size="{size}" fill="{color}" text-anchor="{anchor}"'
        if bold:
            attrs += ' font-weight="700"'
        if italic:
            attrs += ' font-style="italic"'
        if halo:
            attrs += f' stroke="{WHITE}" stroke-width="4" stroke-linejoin="round" paint-order="stroke"'
        lines = str(text).split("\n")
        out = getattr(self, layer)
        for i, line in enumerate(lines):
            out.append(f'<text x="{x:.1f}" y="{y + i * size * 1.35:.1f}" {attrs}>{esc(line)}</text>')

    def rich(self, x, y, parts, size=SIZE_SUB, anchor="start", layer="front"):
        spans = []
        for content, kind in parts:
            mono = kind == "mono"
            fam = MONO if mono else FONT
            color = INK if kind in ("mono", "ink") else INK_2
            spans.append(f'<tspan font-family="{fam}" fill="{color}">{esc(content)}</tspan>')
        getattr(self, layer).append(
            f'<text x="{x:.1f}" y="{y:.1f}" font-family="{FONT}" font-size="{size}" text-anchor="{anchor}">{"".join(spans)}</text>')

    def box(self, x, y, w, h, label, sub=None, role="neutral", state="built", mono=False, sub_mono=False,
            align="center", badge=None, label_size=SIZE_LABEL, sub_size=SIZE_SUB, bold=True, fill=None):
        color = self._role(role) if state != "later" else ROLES["neutral"][1]
        if state == "later":
            stroke, sw, dash, bg, ink, ink2 = INK_3, STROKE, ' stroke-dasharray="2 4"', WHITE, INK_3, INK_3
        else:
            stroke = color
            sw = STROKE_FOCUS if state == "focus" else STROKE
            dash = ""
            bg = fill or (WHITE if role == "neutral" else tint(color))
            ink, ink2 = INK, INK_2
        self.body.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{RADIUS}" '
                         f'fill="{bg}" stroke="{stroke}" stroke-width="{sw}"{dash}/>')
        label_lines = str(label).split("\n")
        sub_lines = str(sub).split("\n") if sub else []
        lh, sh = label_size * 1.3, sub_size * 1.35
        block = len(label_lines) * lh + len(sub_lines) * sh
        cy = y + (h - block) / 2 + label_size * 0.92
        tx = x + w / 2 if align == "center" else x + PAD
        anchor = "middle" if align == "center" else "start"
        avail = w - 2 * PAD
        for i, line in enumerate(label_lines):
            self._fit_line(line, label_size, bold, avail, f"框“{label_lines[0]}”的标签", mono)
            self.text(tx, cy + i * lh, line, label_size, ink, anchor, bold=bold, mono=mono, layer="body")
        sy = cy + len(label_lines) * lh - lh + sh + 1
        for i, line in enumerate(sub_lines):
            self._fit_line(line, sub_size, False, avail, f"框“{label_lines[0]}”的副标签", sub_mono)
            self.text(tx, sy + i * sh, line, sub_size, ink2, anchor, mono=sub_mono, layer="body")
        if badge or state == "focus":
            self.badge(x + w - 10, y - 5, badge or "本章", color)
        return (x, y, w, h)

    def badge(self, right, cy, text, color):
        bw = text_width(text, SIZE_TAG, True) + 16
        self.front.append(f'<rect x="{right - bw:.1f}" y="{cy - 11:.1f}" width="{bw:.1f}" height="22" rx="11" '
                          f'fill="{tint(color)}" stroke="{color}" stroke-width="{STROKE}"/>')
        self.text(right - bw / 2, cy + 4.5, text, SIZE_TAG, INK, "middle", bold=True)

    def marker(self, cx, cy, n, color=INK):
        self.front.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="11" fill="{WHITE}" stroke="{color}" stroke-width="{STROKE}"/>')
        self.text(cx, cy + 4.5, str(n), SIZE_TAG, color, "middle", bold=True)

    def container(self, x, y, w, h, label=None, kind="system", sub=None, label_role=None):
        if kind == "system":
            self.back.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{RADIUS + 2}" '
                             f'fill="{PANEL}" stroke="{RULE}" stroke-width="{STROKE}"/>')
        elif kind == "loop":
            self.back.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{RADIUS + 2}" '
                             f'fill="none" stroke="{INK_3}" stroke-width="{STROKE}" stroke-dasharray="7 5"/>')
        elif kind == "later":
            self.back.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{RADIUS + 2}" '
                             f'fill="none" stroke="{INK_3}" stroke-width="{STROKE}" stroke-dasharray="2 4"/>')
        elif kind in ROLES:
            c = self._role(kind)
            self.back.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{RADIUS + 2}" '
                             f'fill="{tint(c, 0.93)}" stroke="{c}" stroke-width="{STROKE}"/>')
        elif kind == "focus":
            self.back.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{RADIUS + 2}" '
                             f'fill="{PANEL}" stroke="{INK}" stroke-width="{STROKE_FOCUS}"/>')
        else:
            raise FigureError(f"未知容器类型 {kind}")
        if label:
            self._fit_line(label, SIZE_SUB + 1, True, w - 2 * PAD, "容器标题")
            self.text(x + PAD + 2, y + 24, label, SIZE_SUB + 1, INK, bold=True, layer="back")
        if sub:
            self._fit_line(sub, SIZE_SUB, False, w - 2 * PAD, "容器说明")
            self.text(x + PAD + 2, y + 24 + (20 if label else 0), sub, SIZE_SUB, INK_2, layer="back")

    def arrow(self, points, label=None, kind="data", label_at=None, anchor="middle", head=True, label_color=None,
              both=False, width=None):
        color = {"data": LINE, "rule": LINE, "later": INK_3, "fail": ROLES["fail"][1], "truth": ROLES["truth"][1],
                 "focus": INK}[kind]
        if kind == "fail":
            self.roles.add("fail")
        if kind == "truth":
            self.roles.add("truth")
        dash = {"rule": ' stroke-dasharray="6 4"', "later": ' stroke-dasharray="2 4"'}.get(kind, "")
        sw = width or (2.2 if kind == "focus" else STROKE)
        pts = list(points)
        if head:
            (x1, y1), (x2, y2) = pts[-2], pts[-1]
            d = math.hypot(x2 - x1, y2 - y1) or 1
            pts[-1] = (x2 - (x2 - x1) / d * 2, y2 - (y2 - y1) / d * 2)
        path = " ".join(f"{'M' if i == 0 else 'L'}{x:.1f},{y:.1f}" for i, (x, y) in enumerate(pts))
        self.body.append(f'<path d="{path}" fill="none" stroke="{color}" stroke-width="{sw}"{dash} '
                         f'stroke-linejoin="round"/>')
        if head:
            self._head(points[-2], points[-1], color)
        if both:
            self._head(points[1], points[0], color)
        if label:
            if label_at is None:
                (ax, ay), (bx, by) = points[0], points[1]
                label_at = ((ax + bx) / 2, (ay + by) / 2 - 9)
            self.text(label_at[0], label_at[1], label, SIZE_SUB, label_color or (color if kind == "fail" else INK_2),
                      anchor, halo=True)

    def _head(self, a, b, color):
        (x1, y1), (x2, y2) = a, b
        ang = math.atan2(y2 - y1, x2 - x1)
        L, W = 9, 4.5
        p1 = (x2 - L * math.cos(ang) + W * math.sin(ang), y2 - L * math.sin(ang) - W * math.cos(ang))
        p2 = (x2 - L * math.cos(ang) - W * math.sin(ang), y2 - L * math.sin(ang) + W * math.cos(ang))
        self.front.append(f'<path d="M{x2:.1f},{y2:.1f} L{p1[0]:.1f},{p1[1]:.1f} L{p2[0]:.1f},{p2[1]:.1f} Z" fill="{color}"/>')

    def cross(self, cx, cy, r=7, color=None):
        color = color or ROLES["fail"][1]
        self.front.append(f'<path d="M{cx - r},{cy - r} L{cx + r},{cy + r} M{cx - r},{cy + r} L{cx + r},{cy - r}" '
                          f'stroke="{color}" stroke-width="2.6" stroke-linecap="round"/>')

    def note(self, x, y, text, to=None, anchor="start", avail=None):
        self.notes += 1
        if to is not None:
            self.body.append(f'<path d="M{to[0]:.1f},{to[1]:.1f} L{x:.1f},{y - 5:.1f}" stroke="{INK_3}" stroke-width="1"/>')
            self.front.append(f'<circle cx="{to[0]:.1f}" cy="{to[1]:.1f}" r="2.5" fill="{INK_3}"/>')
        self.text(x, y, text, SIZE_NOTE, INK_2, anchor, avail=avail)

    def strip(self, x, y, w, title, steps, role="neutral", h=104):
        self.container(x, y, w, h, kind="system")
        self.text(x + PAD + 4, y + 26, title, SIZE_SUB + 1, INK, bold=True)
        n = len(steps)
        gap = 8
        cw = (w - 2 * (PAD + 4) - gap * (n - 1)) / n
        color = ROLES[role][1]
        for i, s in enumerate(steps):
            num, s = s if isinstance(s, tuple) else (i + 1, s)
            cx = x + PAD + 4 + i * (cw + gap)
            self.body.append(f'<rect x="{cx:.1f}" y="{y + 40:.1f}" width="{cw:.1f}" height="{h - 52:.1f}" rx="{RADIUS}" '
                             f'fill="{WHITE}" stroke="{RULE}" stroke-width="{STROKE}"/>')
            self.marker(cx + 20, y + 40 + (h - 52) / 2, num, color if role != "neutral" else INK)
            self._fit_line(s, SIZE_SUB, False, cw - 44, "步骤")
            self.text(cx + 38, y + 40 + (h - 52) / 2 + 4.5, s, SIZE_SUB, INK)

    def legend(self, items, y=None, x=24):
        y = y if y is not None else self.h - 26
        for kind, arg, label in items:
            if kind == "role":
                c = ROLES[arg][1]
                self.front.append(f'<rect x="{x}" y="{y - 11}" width="26" height="16" rx="4" fill="{tint(c) if arg != "neutral" else WHITE}" stroke="{c}" stroke-width="{STROKE}"/>')
                x += 34
            elif kind == "state":
                style = {"built": f'fill="{WHITE}" stroke="{INK_3}" stroke-width="{STROKE}"',
                         "focus": f'fill="{WHITE}" stroke="{INK_2}" stroke-width="{STROKE_FOCUS}"',
                         "later": f'fill="{WHITE}" stroke="{INK_3}" stroke-width="{STROKE}" stroke-dasharray="2 4"'}[arg]
                self.front.append(f'<rect x="{x}" y="{y - 11}" width="26" height="16" rx="4" {style}/>')
                x += 34
            elif kind == "line":
                color = {"data": LINE, "rule": LINE, "fail": ROLES["fail"][1], "later": INK_3, "truth": ROLES["truth"][1]}[arg]
                dash = {"rule": ' stroke-dasharray="6 4"', "later": ' stroke-dasharray="2 4"'}.get(arg, "")
                self.front.append(f'<path d="M{x},{y - 3} L{x + 26},{y - 3}" stroke="{color}" stroke-width="{STROKE}"{dash}/>')
                self._head((x, y - 3), (x + 28, y - 3), color)
                x += 36
            elif kind == "container":
                style = {"loop": f'fill="none" stroke="{INK_3}" stroke-width="{STROKE}" stroke-dasharray="7 5"',
                         "system": f'fill="{PANEL}" stroke="{RULE}" stroke-width="{STROKE}"'}[arg]
                self.front.append(f'<rect x="{x}" y="{y - 11}" width="26" height="16" rx="4" {style}/>')
                x += 34
            elif kind == "outcome":
                shape, color, _ = OUTCOME[arg]
                if shape == "circle":
                    self.front.append(f'<circle cx="{x + 8}" cy="{y - 4}" r="6" fill="{color}"/>')
                else:
                    self.cross(x + 8, y - 4, 6, color)
                x += 22
            self.text(x, y + 1, label, SIZE_SUB, INK_2)
            x += text_width(label, SIZE_SUB) + 26
        if x > self.w - (text_width(self.evidence, SIZE_TAG) + 40 if self.evidence else 16):
            self.problems.append(f"图例过长，和证据标签重叠或超出画布（图例右端 {x:.0f}）")

    def axes(self, left, top, pw, ph, xr, yr, xticks, yticks, xfmt=str, yfmt=str, xlabel=None, ylabel=None):
        (x0, x1), (y0, y1) = xr, yr

        def P(x, y):
            return left + (x - x0) / (x1 - x0) * pw, top + (1 - (y - y0) / (y1 - y0)) * ph

        for v in yticks:
            _, yy = P(x0, v)
            self.back.append(f'<path d="M{left:.1f},{yy:.1f} L{left + pw:.1f},{yy:.1f}" stroke="{RULE}" stroke-width="1"/>')
            self.text(left - 8, yy + 4, yfmt(v), SIZE_TAG, INK_2, "end", layer="back")
        for v in xticks:
            xx, _ = P(v, y0)
            self.text(xx, top + ph + 20, xfmt(v), SIZE_TAG, INK_2, "middle", layer="back")
        self.back.append(f'<path d="M{left:.1f},{top:.1f} L{left:.1f},{top + ph:.1f} L{left + pw:.1f},{top + ph:.1f}" '
                         f'fill="none" stroke="{INK_3}" stroke-width="1"/>')
        if xlabel:
            self.text(left + pw / 2, top + ph + 42, xlabel, SIZE_SUB, INK_2, "middle")
        if ylabel:
            self.front.append(f'<text x="{left - 44:.1f}" y="{top + ph / 2:.1f}" font-family="{FONT}" font-size="{SIZE_SUB}" '
                              f'fill="{INK_2}" text-anchor="middle" transform="rotate(-90 {left - 44:.1f} {top + ph / 2:.1f})">'
                              f'{esc(ylabel)}</text>')
        return P

    def polyline(self, pts, color, width=2.4, dash=None, layer="body"):
        da = f' stroke-dasharray="{dash}"' if dash else ""
        path = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
        getattr(self, layer).append(f'<polyline points="{path}" fill="none" stroke="{color}" stroke-width="{width}" '
                                    f'stroke-linecap="round" stroke-linejoin="round"{da}/>')

    def dot(self, x, y, r, color, hollow=False):
        if hollow:
            self.front.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{WHITE}" stroke="{color}" stroke-width="2.5"/>')
        else:
            self.front.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{color}"/>')

    def outcome(self, x, y, kind, r=5.5):
        shape, color, _ = OUTCOME[kind]
        if shape == "circle":
            self.dot(x, y, r, color)
        else:
            self.cross(x, y, r, color)

    def series_key(self, x, y, color, label, sub=None, width=2.4, dash=None):
        self.polyline([(x, y - 4), (x + 32, y - 4)], color, width, dash, layer="front")
        self.text(x + 42, y + 1, label, SIZE_SUB, INK)
        if sub:
            self.text(x + 42, y + 20, sub, SIZE_TAG, INK_2)

    def svg(self):
        parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w}" '
                 f'height="{self.h}" role="img" aria-labelledby="t d">',
                 f'<!-- 由 figures/ 或 experiments/ 中的源文件生成，改图请改源文件后运行 python3 figures/build.py；样式见 tools/figstyle.py -->',
                 f'<title id="t">{esc(self.accessible_title or self.title or self.alt)}</title>',
                 f'<desc id="d">{esc(self.alt)}</desc>',
                 f'<rect width="{self.w}" height="{self.h}" fill="{self.paper}"/>']
        if self.title:
            parts.append(f'<text x="24" y="38" font-family="{FONT}" font-size="{SIZE_TITLE}" font-weight="700" fill="{INK}">{esc(self.title)}</text>')
        if self.subtitle:
            parts.append(f'<text x="24" y="62" font-family="{FONT}" font-size="{SIZE_SUBTITLE}" fill="{INK_2}">{esc(self.subtitle)}</text>')
        parts += self.back + self.body + self.front
        if self.evidence:
            parts.append(f'<text x="{self.w - 20}" y="{self.h - 25}" font-family="{FONT}" font-size="{SIZE_TAG}" '
                         f'fill="{INK_2}" text-anchor="end">{esc(self.evidence)}</text>')
        parts.append("</svg>")
        return "\n".join(parts) + "\n"

    def validate(self):
        problems = list(self.problems)
        if len(self.roles) > MAX_ROLES:
            problems.append(f"用了 {len(self.roles)} 种角色色（{', '.join(sorted(self.roles))}），上限 {MAX_ROLES}")
        if self.notes > MAX_NOTES:
            problems.append(f"注释 {self.notes} 条，上限 {MAX_NOTES}")
        if not self.alt:
            problems.append("缺少替代文字 alt")
        return problems

    def save(self, out_dir):
        problems = self.validate()
        if problems:
            raise FigureError(f"{self.name}：\n  " + "\n  ".join(problems))
        path = Path(out_dir) / f"{self.name}.svg"
        path.write_text(self.svg(), encoding="utf-8")
        return path
