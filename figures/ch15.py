"""
第 15 章的图：图 15.2 延迟怎样限制反馈（同一增益在不同延迟下的响应；最快修正时间随延迟的变化）。
左图现算（调用 experiments/ch15_delay.py 的 simulate，增益 0.5）；右图读 experiments/data/ch15_delay.csv（脚本 --csv 生成），数字与正文一致。
这是一维线性玩具模型，不是任何机器人的控制器，边界见实验脚本文件头。
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
from figstyle import Figure, INK, INK_2, INK_3, SERIES  # noqa: E402
import ch15_delay as m  # noqa: E402

GAIN = 0.5
SHOW = 40


def read_rows():
    lines = (ROOT / "experiments" / "data" / "ch15_delay.csv").read_text(encoding="utf-8").strip().split("\n")
    head = lines[0].split(",")
    return [dict(zip(head, ln.split(","))) for ln in lines[1:]]


def delay_figure():
    rows = read_rows()
    W, H = 920, 520
    f = Figure("fig-15-2-delay", W, H,
               title="测量晚到几步，同样的修正力度就会过冲、振荡甚至发散；延迟越长，最快也修得越慢",
               subtitle=f"一维反馈：每步修正 g × （d 步之前测到的偏差）；左：g = {GAIN}，初始偏差 1；右：每种延迟下选最合适的 g",
               evidence="计算 · 一维线性玩具模型",
               alt=(f"左图：增益 {GAIN} 时，无延迟的偏差平滑降到 0；延迟 1 步时略有过冲后收敛；延迟 2 步时来回振荡、慢慢收敛；延迟 4 步时振荡越来越大。"
                    "右图：延迟 0、1、2、4、8 步时，最快修正到偏差 5% 以内分别需要 1、4、6、11、20 步。"))
    left, top, pw, ph = 80, 120, 400, 300
    P = f.axes(left, top, pw, ph, (0, SHOW), (-1.6, 1.6), [0, 10, 20, 30, 40], [-1.5, -1, -0.5, 0, 0.5, 1, 1.5],
               xfmt=lambda v: f"{v:g}", yfmt=lambda v: f"{v:g}", xlabel="步数", ylabel="偏差")
    colors = {0: SERIES[0], 1: SERIES[2], 2: SERIES[3], 4: SERIES[1]}
    for d, color in colors.items():
        tr = m.simulate(GAIN, d)[: SHOW + 1]
        f.polyline([P(k, max(-1.6, min(1.6, v))) for k, v in enumerate(tr)], color, 2.6)
    for i, (d, color) in enumerate(colors.items()):
        f.series_key(80 + i * 105, H - 30, color, f"延迟 {d} 步", width=4)
    l2, w2 = 570, 300
    delays = [int(r["delay_steps"]) for r in rows]
    settle = [int(r["fastest_settle_steps"]) for r in rows]
    P2 = f.axes(l2, top, w2, ph, (-0.5, len(delays) - 0.5), (0, 25), list(range(len(delays))), [0, 5, 10, 15, 20, 25],
                xfmt=lambda v: f"{delays[int(v)]}" if 0 <= int(v) < len(delays) else "", yfmt=lambda v: f"{v:g}",
                xlabel="测量延迟 d（步）", ylabel="最快修正所需步数")
    for i, (d, s, r) in enumerate(zip(delays, settle, rows)):
        x0, y0 = P2(i - 0.3, 0)
        x1, y1 = P2(i + 0.3, s)
        f.body.append(f'<rect x="{x0:.1f}" y="{y1:.1f}" width="{x1 - x0:.1f}" height="{y0 - y1:.1f}" fill="{SERIES[0]}"/>')
        f.text((x0 + x1) / 2, y1 - 8, f"{s}", 12, INK, "middle")
        f.text((x0 + x1) / 2, y1 - 24, f"g≤{float(r['max_gain_analytic']):.2f}", 12, INK_2, "middle")
    f.text(570, top - 14, "柱上小字是不发散所允许的最大增益", 12, INK_2)
    return f


def build(out_dir):
    return [delay_figure().save(out_dir)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
