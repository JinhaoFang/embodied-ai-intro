"""
第 9 章的图：图 9.1 照着清单走完却没收进玩具的四格；图 9.3 前提与最短计划；图 9.4 搜索开销随玩具个数的增长；
图 9.5 拿掉任务层的一项能力后的成功率；图 9.6 语言模型打分乘可行性；图 9.7 抽屉请求与假设的开口。
数据来自 experiments/ch09_task_planning.py 生成的 experiments/data/ch09_task_planning_search.csv 与 ch09_task_planning.csv
（脚本 --episodes 300 --csv 生成，每格 300 局），图里的数字与正文一致。
这是符号玩具模型里的计算结果，不是真实机器人的测量，边界见实验脚本文件头。
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
import ch09_task_planning as task  # noqa: E402
from figstyle import CUP, CUP_SHADE, Figure, INK, INK_2, INK_3, PANEL, RULE, SERIES, WORLD  # noqa: E402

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
    f = Figure("fig-9-4-search-cost", W, H,
               title="玩具越多，动手之前要想的局面涨得越快",
               subtitle="纵轴是搜索时试过的局面数，对数刻度；三种做法找到的计划一样长",
               evidence="计算 · 符号玩具模型",
               alt=("折线图，横轴是玩具个数 1 到 5，纵轴是搜索展开的节点数（对数刻度）。广度优先从 23 增长到 574198；A* 从 14 增长到 71839；"
                    "逐个玩具分解规划的合计从 14 增长到 156。三种做法给出的计划长度相同，从 6 个动作增加到 22 个动作。"))
    left, top, pw, ph = 96, 120, 700, 280
    P = f.axes(left, top, pw, ph, (0.7, 5.3), (0, 6), [1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6],
               xfmt=lambda v: f"{v:g}", yfmt=lambda v: f"{10 ** v:,.0f}", xlabel="玩具个数 N", ylabel="试过的局面数")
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
    f = Figure("fig-9-5-agent-matrix", W, H,
               title="拿掉任何一样本事，机器人都会坏，坏法各不相同",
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


TOY_NAMES = ["球", "积木", "鸭子"]
G1, G2, G3, G4, G5 = WORLD


def label(act):
    kind = act[0]
    if kind == "goto":
        return {"box": "去盒边", "home": "回起点"}.get(act[1]) or f"去{TOY_NAMES[int(act[1][1])]}那边"
    return {"pick": lambda: f"拿起{TOY_NAMES[act[1]]}", "put": lambda: "放进盒子", "open": lambda: "开盖", "drop": lambda: "放下"}[kind]()


def toy(f, i, x, y):
    if i == 0:
        f.body.append(f'<circle cx="{x}" cy="{y - 11}" r="11" fill="{CUP}"/>')
    elif i == 1:
        f.body.append(f'<rect x="{x - 10}" y="{y - 20}" width="20" height="20" rx="2.5" fill="{CUP}"/>')
    else:
        f.body.append(f'<path transform="translate({x} {y})" d="M-15 -8Q-13 0 -3 0H5Q13 0 13 -8Q13 -11 9 -11Q13 -14 11 -19Q9 -24 3 -23Q-3 -22 -3 -15Q-3 -11 -8 -11Q-13 -11 -15 -14Z" fill="{CUP}"/>')
        f.body.append(f'<path transform="translate({x} {y})" d="M11 -19L18 -17L11 -15Z" fill="{CUP_SHADE}"/>')


def robot(f, x, y, claw=-50, hold=None, reach=34):
    f.body.append(f'<path d="M{x - 2} {y - 24}V{y - 92}L{x + reach} {y + min(-70, claw - 24)}V{y + claw - 14}" fill="none" stroke="{G3}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>')
    f.body.append(f'<rect x="{x - 22}" y="{y - 24}" width="40" height="18" rx="6" fill="{G5}"/>')
    for dx in (-13, 9):
        f.body.append(f'<circle cx="{x + dx}" cy="{y - 5}" r="5" fill="{G5}"/>')
    if hold is not None:
        toy(f, hold, x + reach, y + claw + 14)
    o = 11
    f.body.append(f'<path d="M{x + reach - o} {y + claw}v-12h{2 * o}v12" fill="none" stroke="{G5}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>')


def box(f, x, y, closed=True):
    f.body.append(f'<path d="M{x - 31} {y - 40}V{y}H{x + 31}V{y - 40}" fill="{G1}" stroke="{G5}" stroke-width="3" stroke-linejoin="round"/>')
    end = f"M{x + 31} {y - 40}H{x - 31}" if closed else f"M{x + 31} {y - 40}l23 -57"
    f.body.append(f'<path d="{end}" stroke="{G5}" stroke-width="6" stroke-linecap="round"/>')


def mime_figure():
    """手里拿着积木开局，照固定清单走：各格的状态由实验脚本推出。"""
    w = task.World(3, "标准", __import__("random").Random(0))
    w.state = ["home", 1, ("p0", "hand", "p2"), "closed"]
    ok = [w.step(a) for a in task.standard_script(3)]
    assert not any(t == "inbox" for t in w.state[2]) and not ok[1]
    W, H = 920, 470
    f = Figure("fig-9-1-mime", W, H, title="清单走完了，盒子里一个玩具也没有", subtitle="开始时手里已经拿着积木；清单第二步是开盖，而开盖要空出手",
               evidence="示意 · 第 9 章玩具世界",
               alt="四格连环画。第一格机器人拿着积木站在起点；第二格走到盒边，盖子没有打开；第三格去球那边，手里有积木，拿不起球；第四格清单走完，盒盖仍关着，三个玩具都不在盒子里。")
    cells = [("开始：手里拿着积木", 34, -56, 34), ("第 2 步：开盖，没打开", 298, -56, 50), ("第 4 步：拿球，没拿起来", 92, -30, 34), ("第 14 步：清单走完", 298, -56, 34)]
    for i, (cap, rx, claw, reach) in enumerate(cells):
        x0, y = 24 + (i % 2) * 452, 212 + (i // 2) * 190
        f.back.append(f'<path d="M{x0} {y}H{x0 + 420}" stroke="{G3}" stroke-width="1.5"/>')
        box(f, x0 + 376, y)
        toy(f, 0, x0 + 128, y)
        toy(f, 2, x0 + 206, y)
        robot(f, x0 + rx, y, claw=claw, hold=1, reach=reach)
        f.text(x0, y + 28, cap, 15, INK, bold=i in (1, 3))
    return f


def precondition_figure():
    s = task.initial_state(3, 1)
    s = task.apply(s, ("goto", "box"))
    can = {a for a, _ in task.actions(s, 3)}
    steps, _ = task.plan(task.initial_state(3, 1), 3)
    assert len(steps) == 13
    W, H = 920, 380
    f = Figure("fig-9-3-preconditions", W, H, title="手里拿着积木、盖子关着，能做的动作只剩几个", subtitle="实线是前提成立的动作，虚线是现在做不了的动作和原因",
               evidence="计算 · 第 9 章玩具世界",
               alt="机器人拿着积木站在盖着的盒子旁。去球那边、去鸭子那边、回起点和放下的前提成立；开盖要空出手，放进盒子要盖子开着，拿起球要先走到旁边。下方是最短的 13 步计划。")
    y = 218
    f.back.append(f'<path d="M24 {y}H330" stroke="{G3}" stroke-width="1.5"/>')
    toy(f, 0, 60, y)
    toy(f, 2, 110, y)
    robot(f, 190, y, hold=1)
    box(f, 288, y)
    items = [(("drop",), "放下", ""), (("goto", "p0"), "去球那边", ""), (("goto", "p2"), "去鸭子那边", ""), (("open",), "开盖", "要空出手"), (("put", 1), "放进盒子", "要盖子开着"), (("pick", 0), "拿起球", "要先走到旁边")]
    for i, (act, name, why) in enumerate(items):
        x, by, ok = 372 + (i % 3) * 176, 104 + (i // 3) * 66, act in can
        assert ok == (not why)
        dash = "" if ok else ' stroke-dasharray="5 5"'
        f.body.append(f'<rect x="{x}" y="{by}" width="162" height="52" rx="10" fill="none" stroke="{INK if ok else INK_3}" stroke-width="1.5"{dash}/>')
        f.text(x + 81, by + (31 if ok else 23), name, 15, INK if ok else INK_2, "middle", bold=ok)
        if why:
            f.text(x + 81, by + 42, why, 13, INK_2, "middle")
    f.text(24, 268, "最短的走法", 14, INK, bold=True)
    x, y = 24, 284
    for i, a in enumerate(steps):
        t = f"{i + 1} {label(a)}"
        w = 22 + sum(14 if ord(c) > 127 else 7.6 for c in t)
        if x + w > W - 24:
            x, y = 24, y + 34
        f.body.append(f'<rect x="{x:.0f}" y="{y}" width="{w:.0f}" height="26" rx="13" fill="{G1}"/>')
        f.text(x + w / 2, y + 18, t, 13, INK, "middle")
        x += w + 8
    return f


def score_figure():
    lm = task.SAYCAN_LM
    s = ("box", 0, ("hand", "p1", "p2"), "closed", frozenset())
    can = {a for a, _ in task.actions(s, 3)}
    names = {("put", 0): "放进盒子", ("open",): "开盖", ("goto", "p1"): "去积木那边", ("goto", "p2"): "去鸭子那边", ("drop",): "放下", ("goto", "home"): "回起点"}
    order = [("put", 0), ("open",), ("goto", "p1"), ("goto", "p2"), ("drop",), ("goto", "home")]
    W, H = 920, 350
    f = Figure("fig-9-6-score", W, H, title="最想做的两步都做不成，真正该做的“放下”排在后面", subtitle="手里拿着球，盖子关着，机器人站在盒边",
               evidence="手算 · 语言模型分数为假设",
               alt="六个候选动作。放进盒子 0.45、开盖 0.25 现在做不成，乘积为 0；去积木那边和去鸭子那边各 0.10，乘积最高；放下和回起点各 0.05。")
    for x, t in [(140, "语言模型：该不该做"), (500, "现在做得成吗"), (640, "乘起来")]:
        f.text(x, 98, t, 14, INK, bold=True, anchor="middle" if x == 500 else "start")
    for i, a in enumerate(order):
        y, p, ok = 124 + i * 34, lm[a], a in can
        f.text(124, y + 5, names[a], 14, INK, "end")
        f.body.append(f'<rect x="140" y="{y - 8}" width="{p * 520:.0f}" height="16" rx="3" fill="{G3}"/>')
        f.text(148 + p * 520, y + 5, f"{p:.2f}", 13, INK)
        f.body.append(f'<path transform="translate(500 {y})" d="{"M-6 0L-2 5L7 -5" if ok else "M-5 -5L5 5M5 -5L-5 5"}" fill="none" stroke="{INK if ok else INK_3}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')
        v = p if ok else 0
        if v:
            f.body.append(f'<rect x="640" y="{y - 8}" width="{v * 520:.0f}" height="16" rx="3" fill="{CUP}"/>')
        f.text(648 + v * 520, y + 5, f"{v:.2f}", 13, INK)
    return f


def drawer_figure():
    """侧视。四条相同的请求能否说明开口达标？门槛与开口为教学假设。"""
    f = Figure("fig-9-7-drawer", 920, 358,
               title="拉动请求相同，抽屉的开口却可能不同",
               subtitle="每次请求向外拉 4 cm，共四次。虚线是物体和手指需要的最小开口",
               evidence="脚本请求 · 开口与门槛为假设",
               alt="请求拉动共 16 厘米。假设开口需要 12 厘米，开到 7 厘米还差 5 厘米，开到 16 厘米有 4 厘米余量。")
    for left, gap in [(24, 7), (480, 16)]:
        edge = left + 162
        front = edge + gap * 14
        f.text(left, 108, f"假设开到 {gap} cm", 16, INK, bold=True)
        f.body.append(f'<path d="M{left} 132H{edge}V166H{left}V258H{edge}V276H{left}Z" fill="{G2}"/>')
        f.body.append(f'<path d="M{edge} 166H{front}V254H{edge}Z" fill="{CUP}" fill-opacity="0.32"/>')
        f.body.append(f'<path d="M{left+10} 250H{front}V174m0 24h13v28h-13" fill="none" stroke="{G5}" stroke-width="6"/>')
        x = edge + 12 * 14
        f.body.append(f'<path d="M{x} 138V270" stroke="{INK}" stroke-width="2" stroke-dasharray="4 4"/>')
        f.text(x, 127, "12 cm", 14, INK_2, "middle")
        f.text(left, 308, f"还差 {12-gap} cm" if gap < 12 else f"开口够大，还余 {gap-12} cm", 16, INK, bold=True)
    return f


def build(out_dir):
    return [fn().save(out_dir) for fn in (mime_figure, precondition_figure, search_figure, matrix_figure, score_figure, drawer_figure)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
