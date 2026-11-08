"""
第 14 章的图：图 14.2 两种 VLA 怎样输出动作（离散动作词元与连续动作专家）；图 14.3 动作离散成多少档才够。
图 14.2 是按论文画的结构归纳（RT-2 arXiv:2307.15818 §3.2、OpenVLA arXiv:2406.09246v3 §3.2、π0 arXiv:2410.24164v1），框里只写论文里明确说的部件；
图 14.3 读 experiments/data/ch14_action_tokens.csv（脚本 --csv 生成），数字与正文一致，是一维玩具模型，不是任何 VLA 的实测。
"""

import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from figstyle import Figure, INK, INK_2, INK_3, SERIES  # noqa: E402

BLUE, VERMILION, GREEN, ORANGE = SERIES[0], SERIES[1], SERIES[2], SERIES[3]


def structure_figure():
    W, H = 920, 520
    f = Figure("fig-14-2-vla-structure", W, H,
               title="VLA 把相机画面和一句话接进预训练模型，输出动作；动作可以是词元，也可以是连续的一段",
               subtitle="上：RT-2、OpenVLA 把每个动作维度分成 256 档，当成词元逐个预测；下：π0 另加一个动作专家，用流匹配生成连续动作块",
               evidence="归纳 · 依据 RT-2、OpenVLA、π0 论文",
               alt=("结构图，两行。上行：相机画面和语言指令进入预训练的视觉语言模型，模型逐个输出动作词元，每个动作维度一个词元，"
                    "词元换回 256 档里对应的数值，交给机器人的控制器。下行：同样的输入进入以 PaliGemma 初始化的视觉语言模型，"
                    "旁边的动作专家读入机器人状态，用流匹配生成一段连续动作，交给控制器，最高 50 Hz。"))
    for row, y in ((0, 130), (1, 320)):
        f.box(24, y, 150, 110, "相机画面\n+ 一句话", sub=("“把杯子拿来”" if row == 0 else "+ 机器人状态"), role="neutral")
        f.box(230, y, 220, 110, "预训练视觉语言模型", sub=("在网页图文上预训练" if row == 0 else "以 PaliGemma 初始化"), role="policy")
        if row == 0:
            f.box(506, y, 190, 110, "动作词元", sub="每维一个，逐个预测\n每维 256 档", role="data")
        else:
            f.box(506, y, 190, 110, "动作专家", sub="流匹配生成\n连续的一段动作", role="data")
        f.box(752, y, 144, 110, "控制器", sub=("词元换回数值" if row == 0 else "最高 50 Hz"), role="env")
        f.arrow([(174, y + 55), (230, y + 55)], label="输入")
        f.arrow([(450, y + 55), (506, y + 55)])
        f.arrow([(696, y + 55), (752, y + 55)], label="动作")
    f.text(24, 118, "RT-2、OpenVLA：动作当文字", 15, INK, bold=True)
    f.text(24, 308, "π0：动作交给专门的连续输出", 15, INK, bold=True)
    f.text(24, H - 24, "两种做法都由下层控制器执行动作（第 11 章）；训练动作部分用的是机器人示范（第 12 章）", 13, INK_2)
    return f


def read_rows():
    lines = (ROOT / "experiments" / "data" / "ch14_action_tokens.csv").read_text(encoding="utf-8").strip().split("\n")
    head = lines[0].split(",")
    return [dict(zip(head, ln.split(","))) for ln in lines[1:]]


def bins_figure():
    rows = read_rows()
    W, H = 920, 500
    bins = sorted({int(r["bins"]) for r in rows})
    f = Figure("fig-14-3-bins", W, H,
               title="档宽要小于容差的两倍，手才停得进去：容差越小，需要的档数越多",
               subtitle=f"一维玩具：每步移动范围 ±20 mm 等宽分档，读真值、有反馈；每点 {rows[0]['episodes']} 局，纵轴是最终离目标不超过容差的比例",
               evidence=f"计算 · 一维量化玩具 · 每点 {rows[0]['episodes']} 局",
               alt=("两条曲线，横轴是档数 4 到 256（对数刻度）。容差 1 毫米时，16 档成功 78%，32 档起 100%；"
                    "容差 0.25 毫米时，64 档 75%，128 档 91%，256 档 98%。竖虚线标出按档宽算出的最少档数 20 和 80。"))
    left, top, pw, ph = 96, 120, 700, 290
    lo, hi = math.log2(bins[0]), math.log2(bins[-1])
    P = f.axes(left, top, pw, ph, (lo - 0.2, hi + 0.2), (0, 100), [math.log2(b) for b in bins], [0, 25, 50, 75, 100],
               xfmt=lambda v: f"{2 ** v:.0f}", yfmt=lambda v: f"{v:g}%", xlabel="每个动作维度的档数 N（对数刻度）", ylabel="停进容差的比例")
    colors = {1.0: BLUE, 0.25: ORANGE}
    for tol, color in colors.items():
        need = 20 / tol
        x, _ = P(math.log2(need), 0)
        f.polyline([(x, top), (x, top + ph)], color, 1.4, "5 4")
        f.text(x + 4, top + ph - 12 - (0 if tol == 1.0 else 20), f"N = 20 ÷ {tol:g} = {need:.0f}", 12, color, halo=True)
        pts = [P(math.log2(int(r["bins"])), int(r["success"]) / int(r["episodes"]) * 100) for r in rows if float(r["tolerance_mm"]) == tol]
        f.polyline(pts, color, 3)
        for px, py in pts:
            f.dot(px, py, 5, color)
    f.series_key(96, H - 30, BLUE, "容差 1 mm", width=4)
    f.series_key(260, H - 30, ORANGE, "容差 0.25 mm", width=4)
    return f


def build(out_dir):
    return [structure_figure().save(out_dir), bins_figure().save(out_dir)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
