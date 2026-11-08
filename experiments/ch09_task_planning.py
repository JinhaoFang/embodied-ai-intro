"""第 9 章最小实验：从目标到子任务。沿第 7 章的能力框架，以独立符号模型比较固定脚本、符号规划、监控与重规划。

用途：为 docs/chapters/ch09.md 提供数字；figures/ch09.py 调用本脚本的函数，绘制图 9.2（搜索展开数随玩具个数的增长）与图 9.3（拿掉任务层的一项能力后的成功率）。
重要边界：这是纯 Python 的符号玩具模型，不是 RoboTwin，也不是真实机器人的任务规划器。动作是否成功由概率和几何事实决定，不模拟运动与感知；
          智能体直接观察物体、盒盖与自身状态；通路阻挡在执行失败后获知；不模拟图像与连续运动。
依赖：仅 Python 3 标准库；随机数由种子决定。
运行：python3 -I experiments/ch09_task_planning.py                         （搜索开销、示例计划、5 种智能体 × 4 种初始情形，每格 300 局）
      python3 -I experiments/ch09_task_planning.py --episodes 300 --csv experiments/data/ch09_task_planning.csv   （同时写 ch09_task_planning_search.csv）
      python3 -I experiments/ch09_task_planning.py --plan hand                （打印“手里已有玩具”情形的计划）
      python3 -I experiments/ch09_task_planning.py --saycan                   （语言模型打分乘可行性的手算例子，分数为假设值）
      python3 -I experiments/ch09_task_planning.py --blind [--reveal]         （第 9 章必做：三个只标了 A、B、C 的智能体）
输出：终端打印；--csv 写每个（智能体，情形）的汇总。

领域（单手机器人收玩具）：
- 位置：home、p0…p(N−1)（各玩具原来所在处）、box（盒子旁）。每个玩具的位置是某个位置名、inbox（在盒里）或 hand（在手里）。盒盖 closed 或 open。
- 动作与前提：goto(L)：去位置 L（若 L 已知被挡则不可选）；pick(i)：机器人在玩具 i 所在位置、手空；put(i)：在 box、手里拿着 i、盖已开，玩具进盒；
  open：在 box、手空、盖关着；drop：手里有东西就放在当前位置；clear(L)：在 home、手空、L 已知被挡，把障碍挪开（代价 3，其余动作代价 1）。
  “开盖要手空”是关键前提：拿着玩具到盒子前，要先放下才能开盖。
- 真实执行：pick 有 15% 概率滑脱（没抓住）；去被挡的位置失败，机器人留在原地；其余动作按前提成功。每局最多 60 个动作。
- 目标：所有玩具都在盒里。成功以真实状态判，不看“动作走完”。

规划：A* 搜索，代价为动作代价之和，启发式 h = 每个不在盒里的玩具的最少剩余动作数之和（手里的 1，地上的 2），不会高估，所以结果最优；h = 0 时为一致代价搜索；无阻挡开局不使用 clear、动作等代价，此时等价于广度优先搜索。

智能体（固定脚本为整体参照；其余三个简化组分别与“全部具备”隔离比较监控、失败信息、清障动作）：
- 全部具备：从当前观察到的状态规划，每执行一步比较结果与预期，不符就重新规划；去被挡处失败后记住“该处被挡”，规划里可以用 clear。
- 固定脚本：按标准初始状态（盖关着、手空、没有被挡）写死的 14 个动作，逐个执行，不看结果。
- 规划但不监控：从初始状态规划一次，整条计划逐个执行，不看结果、不重规划（不知道哪里被挡）。
- 监控但不用失败原因：像全部具备那样重规划，但去被挡处失败后不记住被挡，所以会反复规划同一步。
- 没有 clear 动作：像全部具备那样重规划，但不能挪障碍；规划无解时放弃。

情形：标准；手里已有玩具（开局机器人手里拿着一个玩具，盖关着）；有玩具被挡（一个还在地上的玩具所在位置被挡）；两者都有。
"""

import argparse
import heapq
import random
import sys
from pathlib import Path

N_TOYS = 3
ACTION_CAP = 60
SLIP = 0.15
CLEAR_COST = 3
EPISODES = 300
SEARCH_NS = [1, 2, 3, 4, 5]

AGENTS = ["全部具备", "固定脚本", "规划但不监控", "监控但不用失败原因", "没有 clear 动作"]
SCENARIOS = ["标准", "手里已有玩具", "有玩具被挡", "两者都有"]
OUTCOMES = {"success": "成功", "timeout": "超时", "gave_up": "放弃（规划无解）", "script_done": "步骤走完却没成功"}


def initial_state(n, held=None):
    toys = tuple("hand" if i == held else f"p{i}" for i in range(n))
    return ("home", held, toys, "closed", frozenset())


def goal(state, targets=None):
    return all(t == "inbox" for i, t in enumerate(state[2]) if targets is None or i in targets)


def actions(state, n, allow_clear=True):
    robot, hold, toys, lid, blocked = state
    out = []
    for L in ["home"] + [f"p{i}" for i in range(n)] + ["box"]:
        if L != robot and L not in blocked:
            out.append((("goto", L), 1))
    if hold is None:
        for i, t in enumerate(toys):
            if t == robot and t not in ("inbox", "hand"):
                out.append((("pick", i), 1))
        if robot == "box" and lid == "closed":
            out.append((("open",), 1))
        if allow_clear and robot == "home":
            for L in sorted(blocked):
                out.append((("clear", L), CLEAR_COST))
    else:
        if robot == "box" and lid == "open":
            out.append((("put", hold), 1))
        out.append((("drop",), 1))
    return out


def apply(state, action):
    robot, hold, toys, lid, blocked = state
    kind = action[0]
    toys = list(toys)
    if kind == "goto":
        robot = action[1]
    elif kind == "pick":
        hold, toys[action[1]] = action[1], "hand"
    elif kind == "put":
        toys[action[1]], hold = "inbox", None
    elif kind == "open":
        lid = "open"
    elif kind == "drop":
        toys[hold], hold = robot, None
    elif kind == "clear":
        blocked = blocked - {action[1]}
    return (robot, hold, tuple(toys), lid, blocked)


def heuristic(state, targets=None):
    h = 0
    for i, t in enumerate(state[2]):
        if targets is not None and i not in targets:
            continue
        h += 0 if t == "inbox" else 1 if t == "hand" else 2
    return h


def plan(state, n, use_h=True, allow_clear=True, targets=None):
    start = state
    openq = [((heuristic(start, targets) if use_h else 0), 0, 0, start)]
    best = {start: 0}
    parent = {}
    counter = 0
    expanded = 0
    while openq:
        _, cost, _, cur = heapq.heappop(openq)
        if cost > best.get(cur, 1e18):
            continue
        if goal(cur, targets):
            seq = []
            while cur in parent:
                cur, act = parent[cur]
                seq.append(act)
            seq.reverse()
            return seq, expanded
        expanded += 1
        for act, c in actions(cur, n, allow_clear):
            nxt = apply(cur, act)
            nc = cost + c
            if nc < best.get(nxt, 1e18):
                best[nxt] = nc
                parent[nxt] = (cur, act)
                counter += 1
                heapq.heappush(openq, (nc + (heuristic(nxt, targets) if use_h else 0), nc, counter, nxt))
    return None, expanded


def standard_script(n):
    out = [("goto", "box"), ("open",)]
    for i in range(n):
        out += [("goto", f"p{i}"), ("pick", i), ("goto", "box"), ("put", i)]
    return out


class World:
    def __init__(self, n, scenario, rng):
        held = rng.randrange(n) if scenario in ("手里已有玩具", "两者都有") else None
        self.state = list(initial_state(n, held)[:4])
        floor = [i for i in range(n) if i != held]
        self.blocked = {f"p{rng.choice(floor)}"} if scenario in ("有玩具被挡", "两者都有") else set()
        self.rng = rng
        self.n = n

    def observe(self, known_blocked):
        return (self.state[0], self.state[1], tuple(self.state[2]), self.state[3], frozenset(known_blocked))

    def step(self, action):
        robot, hold, toys, lid = self.state
        toys = list(toys)
        kind = action[0]
        ok = False
        if kind == "goto":
            if action[1] not in self.blocked:
                robot, ok = action[1], True
        elif kind == "pick":
            i = action[1]
            if hold is None and toys[i] == robot and robot not in ("inbox", "hand"):
                if self.rng.random() > SLIP:
                    hold, toys[i], ok = i, "hand", True
        elif kind == "put":
            if robot == "box" and hold == action[1] and lid == "open":
                toys[hold], hold, ok = "inbox", None, True
        elif kind == "open":
            if robot == "box" and hold is None and lid == "closed":
                lid, ok = "open", True
        elif kind == "drop":
            if hold is not None:
                toys[hold], hold, ok = robot, None, True
        elif kind == "clear":
            if robot == "home" and hold is None and action[1] in self.blocked:
                self.blocked.discard(action[1])
                ok = True
        self.state = [robot, hold, tuple(toys), lid]
        return ok

    def done(self):
        return all(t == "inbox" for t in self.state[2])


def inbox(w):
    return sum(1 for t in w.state[2] if t == "inbox")


def run_episode(agent, scenario, seed, n=N_TOYS):
    rng = random.Random(seed)
    w = World(n, scenario, rng)
    known = set()
    used = 0
    nodes = 0
    replans = 0
    if agent == "固定脚本":
        for act in standard_script(n):
            w.step(act)
            used += 1
        return dict(outcome="success" if w.done() else "script_done", actions=used, nodes=0, replans=0, inbox=inbox(w))
    if agent == "规划但不监控":
        seq, nodes = plan(w.observe(known), n)
        for act in seq or []:
            w.step(act)
            used += 1
        return dict(outcome="success" if w.done() else "script_done", actions=used, nodes=nodes, replans=0, inbox=inbox(w))
    allow_clear = agent != "没有 clear 动作"
    seq = None
    expected = None
    while used < ACTION_CAP:
        if w.done():
            return dict(outcome="success", actions=used, nodes=nodes, replans=max(replans - 1, 0), inbox=inbox(w))
        obs = w.observe(known)
        if seq is None or obs != expected:
            seq, n_exp = plan(obs, n, allow_clear=allow_clear)
            nodes += n_exp
            replans += 1
            if seq is None:
                return dict(outcome="gave_up", actions=used, nodes=nodes, replans=max(replans - 1, 0), inbox=inbox(w))
        act = seq.pop(0)
        before = obs
        ok = w.step(act)
        used += 1
        if act[0] == "goto" and not ok and agent != "监控但不用失败原因":
            known.add(act[1])
        expected = apply(before, act) if ok else None
        if act[0] == "goto" and not ok and agent != "监控但不用失败原因":
            expected = None
            seq = None
        elif ok:
            expected = (expected[0], expected[1], expected[2], expected[3], frozenset(known))
        else:
            seq = None
    return dict(outcome="success" if w.done() else "timeout", actions=used, nodes=nodes, replans=max(replans - 1, 0), inbox=inbox(w))


def run_cell(args):
    agent, scenario, episodes = args
    return [run_episode(agent, scenario, 1000 + sd) for sd in range(episodes)]


def summarize(results):
    n = len(results)
    counts = {k: 0 for k in OUTCOMES}
    for r in results:
        counts[r["outcome"]] += 1
    ok = [r["actions"] for r in results if r["outcome"] == "success"]
    return dict(n=n, counts=counts, success=counts["success"] / n, mean_actions=sum(ok) / len(ok) if ok else float("nan"),
                mean_nodes=sum(r["nodes"] for r in results) / n, all_actions=sum(r["actions"] for r in results) / n,
                replans=sum(r["replans"] for r in results) / n, inbox=sum(r["inbox"] for r in results) / n)


def run_matrix(episodes=EPISODES):
    return {(a, s): summarize(run_cell((a, s, episodes))) for a in AGENTS for s in SCENARIOS}


def search_cost():
    rows = []
    for n in SEARCH_NS:
        s = initial_state(n)
        seq_b, nb = plan(s, n, use_h=False)
        seq_a, na = plan(s, n, use_h=True)
        state, nh, length = s, 0, 0
        for i in range(n):
            seq, e = plan(state, n, targets={i})
            nh += e
            length += len(seq)
            for act in seq:
                state = apply(state, act)
        rows.append((n, len(seq_a), nb, na, nh, length))
    return rows


def pad(text, w):
    return text + " " * max(0, w - sum(2 if ord(ch) > 127 else 1 for ch in text))


def failure_text(counts):
    return "、".join(f"{OUTCOMES[k]} {v}" for k, v in counts.items() if k != "success" and v) or "无失败"


def print_matrix(matrix, episodes):
    print(f"每格 {episodes} 局；格内为：成功 % / 成功局的平均动作数")
    print(pad("智能体", 22) + "".join(pad(s, 20) for s in SCENARIOS))
    for a in AGENTS:
        row = pad(a, 22)
        for s in SCENARIOS:
            m = matrix[(a, s)]
            row += pad(f"{m['success'] * 100:.0f} / {m['mean_actions']:.1f}" if m["counts"]["success"] else f"{m['success'] * 100:.0f} / —", 20)
        print(row)
    print()
    for a in AGENTS:
        for s in SCENARIOS:
            m = matrix[(a, s)]
            print(f"  {a} · {s}：成功 {m['counts']['success']}/{m['n']}；{failure_text(m['counts'])}；平均展开 {m['mean_nodes']:.0f} 个节点")


def write_csv(matrix, path):
    cols = ["agent", "scenario", "episodes", "success", "timeout", "gave_up", "script_done", "mean_actions_on_success", "mean_nodes", "mean_actions_all", "mean_replans", "mean_toys_in_box"]
    lines = [",".join(cols)]
    for (a, s), m in matrix.items():
        c = m["counts"]
        lines.append(",".join(str(x) for x in [a, s, m["n"], c["success"], c["timeout"], c["gave_up"], c["script_done"],
                                               f"{m['mean_actions']:.2f}", f"{m['mean_nodes']:.1f}", f"{m['all_actions']:.2f}", f"{m['replans']:.2f}", f"{m['inbox']:.2f}"]))
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_search_csv(rows, path):
    lines = ["n_toys,plan_length,bfs_expanded,astar_expanded,hierarchical_expanded"]
    for n, length, nb, na, nh, _ in rows:
        lines.append(f"{n},{length},{nb},{na},{nh}")
    Path(path).write_text("\n".join(lines) + "\n", encoding="utf-8")


def print_plan(which):
    n = N_TOYS
    held = 1 if which == "hand" else None
    s = initial_state(n, held)
    seq, nodes = plan(s, n)
    print(f"{'手里拿着玩具 1，盖关着' if held is not None else '标准初始状态'}：计划 {len(seq)} 个动作，展开 {nodes} 个节点")
    for i, a in enumerate(seq, 1):
        print(f"  {i:2d}. {a[0]}" + (f"({a[1]})" if len(a) > 1 else ""))


SAYCAN_LM = {("put", 0): 0.45, ("open",): 0.25, ("drop",): 0.05, ("goto", "p1"): 0.10, ("goto", "p2"): 0.10, ("goto", "home"): 0.05}


def saycan_demo():
    state = ("box", 0, ("hand", "p1", "p2"), "closed", frozenset())
    allowed = {a for a, _ in actions(state, 3)}
    print("状态：机器人在盒子旁，手里拿着玩具 0，盖关着，玩具 1、2 在原处")
    print("“语言模型分数”是为演示假设的数，不是任何真实模型的输出；“可行性”按前提计算：能做记 1，不能做记 0")
    print(pad("候选动作", 16) + pad("语言模型分数", 14) + pad("可行性", 10) + "乘积")
    best = None
    for act, lm in SAYCAN_LM.items():
        aff = 1.0 if act in allowed else 0.0
        score = lm * aff
        name = act[0] + (f"({act[1]})" if len(act) > 1 else "")
        print(pad(name, 16) + pad(f"{lm:.2f}", 14) + pad(f"{aff:.0f}", 10) + f"{score:.2f}")
        if best is None or score > best[0]:
            best = (score, name)
    print(f"得分最高：{best[1]}（{best[0]:.2f}）；规划搜索给出的最优下一步是 drop（先放下才能开盖）")


BLIND = [("A", "监控但不用失败原因"), ("B", "没有 clear 动作"), ("C", "规划但不监控")]


def blind(reveal, episodes):
    print(f"三个智能体 A、B、C，每格 {episodes} 局；每个与“全部具备”只差一项能力。表中：成功率，每局平均用掉的动作数，平均重规划次数，结束时平均有几个玩具在盒里（共 {N_TOYS} 个）")
    for label, agent in BLIND:
        print(f"\n智能体 {label}" + (f"（{agent}）" if reveal else ""))
        for s in SCENARIOS:
            m = summarize(run_cell((agent, s, episodes)))
            print(f"  {pad(s, 14)}成功 {m['success'] * 100:.0f}%　动作 {m['all_actions']:.1f}　重规划 {m['replans']:.1f}　盒内 {m['inbox']:.2f}")


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--episodes", type=int, default=EPISODES)
    ap.add_argument("--csv")
    ap.add_argument("--plan", choices=["standard", "hand"])
    ap.add_argument("--blind", action="store_true")
    ap.add_argument("--saycan", action="store_true")
    ap.add_argument("--reveal", action="store_true")
    args = ap.parse_args()
    if args.plan:
        print_plan(args.plan)
    elif args.saycan:
        saycan_demo()
    elif args.blind:
        blind(args.reveal, 100)
    else:
        print("搜索开销：玩具个数 N、最短计划长度、广度优先展开数、A* 展开数、分层（逐个玩具规划）的展开数合计与计划长度")
        for n, length, nb, na, nh, lh in search_cost():
            print(f"  N = {n}：计划 {length} 个动作；广度优先 {nb}；A* {na}；分层 {nh}（计划 {lh} 个动作）")
        print()
        print_plan("standard")
        print_plan("hand")
        print()
        matrix = run_matrix(args.episodes)
        print_matrix(matrix, args.episodes)
        if args.csv:
            write_csv(matrix, args.csv)
            write_search_csv(search_cost(), str(args.csv).replace(".csv", "_search.csv"))


if __name__ == "__main__":
    main()
