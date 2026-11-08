"""
第 9 章的图：图 9.2 搜索开销随玩具个数的增长；图 9.3 拿掉任务层的一项能力后的成功率。
数据来自 experiments/ch09_task_planning.py 生成的 experiments/data/ch09_task_planning_search.csv 与 ch09_task_planning.csv
（脚本 --episodes 300 --csv 生成，每格 300 局），图里的数字与正文一致。
这是符号玩具模型里的计算结果，不是真实机器人的测量，边界见实验脚本文件头。
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from figstyle import Figure, INK, INK_2, INK_3, PANEL, RULE, SERIES  # noqa: E402

BLUE, VERMILION, GREEN, ORANGE = SERIES[0], SERIES[1], SERIES[2], SERIES[3]
DATA = ROOT / "experiments" / "data"


def read_csv(name):
    lines = (DATA / name).read_text(encoding="utf-8").strip().split("\n")
    head = lines[0].split(",")
    return [dict(zip(head, ln.split(","))) for ln in lines[1:]]


def search_figure():
    import math
    rows = read_csv("ch09_task_planning_search.csv")
    W, H = 920, 520
    f = Figure("fig-9-2-search-cost", W, H,
               title="逐个玩具分解显著减少本例的搜索量，但不保证线性增长",
               subtitle="无阻挡开局，展开节点数的纵轴为对数刻度；三种做法在这组开局下得到同样长度的最优计划",
               evidence="计算 · 符号玩具模型",
               alt=("折线图，横轴是玩具个数 1 到 5，纵轴是搜索展开的节点数（对数刻度）。广度优先从 23 增长到 574198；A* 从 14 增长到 71839；"
                    "逐个玩具分解规划的合计从 14 增长到 156。三种做法给出的计划长度相同，从 6 个动作增加到 22 个动作。"))
    left, top, pw, ph = 96, 120, 700, 280
    P = f.axes(left, top, pw, ph, (0.7, 5.3), (0, 6), [1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6],
               xfmt=lambda v: f"{v:g}", yfmt=lambda v: f"{10 ** v:,.0f}", xlabel="玩具个数 N", ylabel="展开的节点数")
    series = [("bfs_expanded", VERMILION, "广度优先（h = 0）"), ("astar_expanded", BLUE, "A*（计数启发式）"), ("hierarchical_expanded", GREEN, "逐个玩具分解")]
    for key, color, _ in series:
        pts = [P(int(r["n_toys"]), math.log10(int(r[key]))) for r in rows]
        f.polyline(pts, color, 3)
        for (x, y), r in zip(pts, rows):
            f.dot(x, y, 5, color)
        x, y = pts[-1]
        f.text(x + 10, y + 4, f"{int(rows[-1][key]):,}", 13, INK)
    for k, (_, color, label) in enumerate(series):
        f.series_key(96 + k * 230, H - 52, color, label, width=4)
    f.text(24, H - 22, "最短计划长度：" + "、".join(f"N = {r['n_toys']} 时 {r['plan_length']} 个动作" for r in rows), 13, INK_2)
    return f


def matrix_figure():
    rows = read_csv("ch09_task_planning.csv")
    agents = []
    for r in rows:
        if r["agent"] not in agents:
            agents.append(r["agent"])
    scenarios = []
    for r in rows:
        if r["scenario"] not in scenarios:
            scenarios.append(r["scenario"])
    cell = {(r["agent"], r["scenario"]): r for r in rows}
    n = int(rows[0]["episodes"])
    W = 920
    top, row_h = 148, 52
    H = top + row_h * len(agents) + 56
    f = Figure("fig-9-3-agent-matrix", W, H,
               title="计划写死、不看结果、不记住失败原因，各有各的失败方式",
               subtitle=f"收 3 个玩具，成功率，每格 {n} 局；条的长度是所有玩具真正进了盒子的比例，小字是主要失败方式或代价",
               evidence=f"计算 · 符号玩具模型 · 每格 {n} 局",
               alt=("五种智能体在四种初始情形下的成功率。全部具备在四种情形都是 100%。固定脚本在标准情形只有 60%，其余情形为 0。"
                    "规划但不监控在标准和手里已有玩具时约 60%，有玩具被挡时为 0。监控但不用失败原因在玩具被挡时全部超时。"
                    "没有 clear 动作在玩具被挡时全部因规划无解而放弃。"))
    label_x, col_x0, col_w, bar_w = 24, 232, 168, 100
    for j, sc in enumerate(scenarios):
        f.text(col_x0 + j * col_w, top - 24, sc, 15, INK, bold=True)
    f.back.append(f'<path d="M{label_x},{top - 8} L{W - 24},{top - 8}" stroke="{RULE}" stroke-width="1"/>')
    names = {"timeout": "超时", "gave_up": "放弃", "script_done": "步骤走完却没成功"}
    for i, a in enumerate(agents):
        y = top + i * row_h
        if i == 1:
            f.back.append(f'<path d="M{label_x},{y - 4} L{W - 24},{y - 4}" stroke="{RULE}" stroke-width="1"/>')
        f.text(label_x, y + 24, a, 14, INK)
        for j, sc in enumerate(scenarios):
            r = cell[(a, sc)]
            x = col_x0 + j * col_w
            ok = int(r["success"])
            frac = ok / int(r["episodes"])
            color = BLUE if frac >= 0.9 else VERMILION
            f.body.append(f'<rect x="{x}" y="{y + 8}" width="{bar_w}" height="16" rx="3" fill="{PANEL}" stroke="{RULE}" stroke-width="1"/>')
            if frac > 0:
                f.body.append(f'<rect x="{x}" y="{y + 8}" width="{max(bar_w * frac, 2):.1f}" height="16" rx="3" fill="{color}"/>')
            f.text(x + bar_w + 8, y + 21, f"{frac * 100:.0f}%", 13, INK)
            if frac < 0.9:
                key = max(("timeout", "gave_up", "script_done"), key=lambda k: int(r[k]))
                f.text(x, y + 42, f"{names[key]} {int(r[key])}/{r['episodes']}", 12, INK_2)
            else:
                f.text(x, y + 42, f"平均 {float(r['mean_actions_on_success']):.1f} 个动作", 12, INK_2)
    f.body.append(f'<rect x="24" y="{H - 34}" width="26" height="14" rx="3" fill="{BLUE}"/>')
    f.text(58, H - 22, "成功率 ≥ 90%", 13, INK_2)
    f.body.append(f'<rect x="178" y="{H - 34}" width="26" height="14" rx="3" fill="{VERMILION}"/>')
    f.text(212, H - 22, "成功率 < 90%", 13, INK_2)
    return f


def build(out_dir):
    return [search_figure().save(out_dir), matrix_figure().save(out_dir)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
