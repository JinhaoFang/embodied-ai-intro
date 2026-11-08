"""
第 13 章的图：图 13.2 两种奖励学出的路线（势函数塑形与靠近给分）；图 13.3 三种奖励下的学习曲线。
图 13.2 现算（调用 experiments/ch13_rewards.py 的 train 与 greedy，种子 1，训练 800 局）；图 13.3 读 experiments/data/ch13_rewards.csv（脚本 --csv 生成），数字与正文一致。
这是表格式 Q 学习的网格玩具模型，不是深度强化学习或真实机器人，边界见实验脚本文件头。
"""

import math
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
from figstyle import Figure, INK, INK_2, INK_3, PANEL, RULE, ROLES, SERIES  # noqa: E402
import ch13_rewards as m  # noqa: E402

BLUE, VERMILION, GREEN, ORANGE = SERIES[0], SERIES[1], SERIES[2], SERIES[3]
CELL = 44
STEPS_SHOWN = 30


def greedy_path(kind, seed=1, episodes=800):
    q = m.train(kind, episodes, seed)
    rng = random.Random(seed + 99_991)
    s, path, picked = m.START, [m.START], False
    for _ in range(STEPS_SHOWN):
        s2, done = m.step(s, m.ACTIONS[m.greedy(q, s, rng)])
        if done:
            picked = True
            break
        path.append(s2)
        s = s2
    return path, picked


def grid_panel(f, left, top, kind, color, title):
    gw, gh = m.W * CELL, m.H * CELL
    f.text(left, top - 12, title, 14, INK, bold=True)

    def C(x, y):
        return left + (x + 0.5) * CELL, top + (m.H - 1 - y + 0.5) * CELL
    for x in range(m.W):
        for y in range(m.H):
            fill = INK_3 if (x, y) in m.WALL else PANEL
            op = ' fill-opacity="0.6"' if (x, y) in m.WALL else ""
            f.back.append(f'<rect x="{left + x * CELL}" y="{top + (m.H - 1 - y) * CELL}" width="{CELL}" height="{CELL}" fill="{fill}"{op} stroke="{RULE}" stroke-width="1"/>')
    for dx, dy in ((0, 0), (-1, 0), (0, -1)):
        cx, cy = m.CUP[0] + dx, m.CUP[1] + dy
        if (dx, dy) != (0, 0):
            f.back.append(f'<rect x="{left + cx * CELL + 2}" y="{top + (m.H - 1 - cy) * CELL + 2}" width="{CELL - 4}" height="{CELL - 4}" fill="{ORANGE}" fill-opacity="0.18"/>')
    path, picked = greedy_path(kind)
    seen = {}
    jit = []
    for p in path:
        k = seen.get(p, 0)
        seen[p] = k + 1
        x, y = C(*p)
        jit.append((x + ((k % 4) - 1.5) * 5, y + ((k // 4) % 3 - 1) * 5))
    f.polyline(jit, color, 2.2)
    f.dot(*C(*m.START), 6, INK)
    cx, cy = C(*m.CUP)
    f.back.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="12" fill="none" stroke="{GREEN}" stroke-width="3"/>')
    f.text(cx, cy + 4, "杯", 13, INK, "middle", bold=True)
    sx, sy = C(*m.START)
    f.text(sx, sy + 30, "起点", 12, INK_2, "middle")
    if picked:
        f.text(left, top + gh + 24, f"{len(path) - 1} 步走到杯子旁，第 {len(path)} 步拿起", 13, INK)
    else:
        near = sum(m.near(p) for p in path[1:])
        f.text(left, top + gh + 24, f"前 {STEPS_SHOWN} 步里有 {near} 步在杯子旁打转，从不拿起", 13, VERMILION)
    return path, picked


def path_figure():
    W, H = 920, 520
    f = Figure("fig-13-2-reward-paths", W, H,
               title="“靠近就给分”学出的是在杯子旁边打转；势函数塑形学出的是直接去拿",
               subtitle=f"9 × 7 网格，灰格是墙，浅橙格是“靠近”的范围；训练 800 局后的贪心路线（种子 1），只画前 {STEPS_SHOWN} 步",
               evidence="计算 · 表格式 Q 学习网格玩具",
               alt=("两幅网格图。左图是势函数塑形学出的路线：从左下角起点出发，向右走到墙边，沿墙向上绕过墙，再向右走到右上角的杯子，第 15 步拿起。"
                    "右图是靠近给分学出的路线：绕过墙后走到杯子旁边，然后在杯子和相邻格子之间来回走动，始终不拿起。"))
    grid_panel(f, 40, 120, "势函数塑形", BLUE, "势函数塑形")
    grid_panel(f, 500, 120, "靠近给分", VERMILION, "靠近给分")
    f.text(24, H - 22, f"靠近给分：每步在杯子旁得 +1，γ = {m.GAMMA} 时一直打转的回报约 {1 / (1 - m.GAMMA):.0f}，拿起杯子只得 {m.SUCCESS_R:g}", 13, INK_2)
    return f


def read_rows():
    lines = (ROOT / "experiments" / "data" / "ch13_rewards.csv").read_text(encoding="utf-8").strip().split("\n")
    head = lines[0].split(",")
    return [dict(zip(head, ln.split(","))) for ln in lines[1:]]


def curve_figure():
    rows = read_rows()
    W, H = 920, 500
    budgets = sorted({int(r["episodes"]) for r in rows})
    f = Figure("fig-13-3-learning-curves", W, H,
               title="稀疏奖励学得慢，靠近给分学偏了，势函数塑形既快又不改变目标",
               subtitle=f"纵轴是训练后贪心策略拿起杯子的比例，每点 {rows[0]['seeds']} 个种子；横轴为训练局数（对数刻度）",
               evidence=f"计算 · 表格式 Q 学习网格玩具 · 每点 {rows[0]['seeds']} 个种子",
               alt=("三条学习曲线。稀疏奖励从训练 50 局的 2% 慢慢升到 800 局的 90%；靠近给分在 200 局时 8%，之后降到 0%；"
                    "势函数塑形 50 局时 62%，100 局起 100%。"))
    left, top, pw, ph = 96, 120, 700, 290
    lo, hi = math.log10(budgets[0]), math.log10(budgets[-1])
    P = f.axes(left, top, pw, ph, (lo - 0.05, hi + 0.05), (0, 100), [math.log10(b) for b in budgets], [0, 25, 50, 75, 100],
               xfmt=lambda v: f"{10 ** v:.0f}", yfmt=lambda v: f"{v:g}%", xlabel="训练局数", ylabel="拿起杯子的比例")
    colors = {"稀疏": ORANGE, "靠近给分": VERMILION, "势函数塑形": BLUE}
    for kind, color in colors.items():
        pts = [P(math.log10(int(r["episodes"])), int(r["success"]) / int(r["seeds"]) * 100) for r in rows if r["reward"] == kind]
        f.polyline(pts, color, 3)
        for x, y in pts:
            f.dot(x, y, 5, color)
    for x, (kind, color) in zip([96, 300, 520], colors.items()):
        f.series_key(x, H - 30, color, kind, width=4)
    return f


def build(out_dir):
    return [path_figure().save(out_dir), curve_figure().save(out_dir)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
