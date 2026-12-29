"""第 13 章最小实验：从交互学。网格世界里，机器人要走到杯子所在的格子并拿起杯子；用表格式 Q 学习比较三种奖励。

用途：为 docs/chapters/ch13.md 提供数字。图 13.1、13.5 的路线与汇总来自同一批训练、评测。
重要边界：这是纯 Python 的表格式玩具模型，不是 Isaac Lab、PPO 或任何深度强化学习，也不是真实机器人。数字说明奖励怎样塑造行为，
          不说明任何真实任务需要的训练量。
依赖：仅 Python 3 标准库；随机数由种子决定，结果可复现。
运行：python3 -I experiments/ch13_rewards.py                           （三种奖励 × 5 个训练预算，每格 50 个种子）
      python3 -I experiments/ch13_rewards.py --csv experiments/data/ch13_rewards.csv --routes experiments/data/ch13_routes.csv
      python3 -I experiments/ch13_rewards.py --chain                   （三状态链的贝尔曼方程手算核对）
      python3 -I experiments/ch13_rewards.py --blind [--reveal]        （可选：另一批种子的对照）
输出：--csv 写每个（奖励，训练局数）的汇总；--routes 写逐种子记录。first_pick=0 表示训练中没有拿起。
      actions 按 U 上 D 下 L 左 R 右 P 尝试拿起记录评测动作，撞墙、失败的动作也保留。

世界：
- 9 × 7 的格子。机器人从 (0, 0) 出发，杯子在 (8, 6)。中间有一道墙：x = 4 的格子在 y = 0…4 处不能进入，只能从上方 y = 5、6 绕过。
- 动作：上、下、左、右、拿起。撞墙或出界原地不动；在杯子格子上“拿起”算成功，局终止；一局最多 60 步。
- 奖励（成功都给 +10）：
  稀疏：只有成功给 +10，其余为 0。
  靠近给分：此外每个未成功的步骤结束时只要机器人在杯子格子或紧挨着它的格子里，就给 +1。
  势函数塑形：此外每一步给 γ·Φ(新状态) − Φ(旧状态)，Φ = 14 −（到杯子的曼哈顿距离），14 是格子里的最大距离；成功终止时 Φ 记为 0。
  第 60 步仅为采样截断，未拿起就继续用后继价值估计。
- 学习：表格式 Q 学习，Q 初值 0，学习率 0.5，折扣 γ = 0.95，ε-贪心（ε = 0.1，同值随机选）。
- 评测：训练若干局后，用贪心策略（不探索）跑一局，看是否在 60 步内拿起杯子，以及有多少步待在杯子旁边。每格 50 个种子。
"""

import argparse
import csv
import random

W, H = 9, 7
START = (0, 0)
CUP = (8, 6)
WALL = {(4, y) for y in range(5)}
ACTIONS = [(0, 1), (0, -1), (-1, 0), (1, 0), None]
T_MAX = 60
GAMMA = 0.95
ALPHA = 0.5
EPS = 0.1
SUCCESS_R = 10.0
PHI_MAX = (W - 1) + (H - 1)
BUDGETS = [50, 100, 200, 400, 800]
SEEDS = 50
REWARDS = ["稀疏", "靠近给分", "势函数塑形"]


def step(s, a):
    if a is None:
        return s, s == CUP
    nx, ny = s[0] + a[0], s[1] + a[1]
    if not (0 <= nx < W and 0 <= ny < H) or (nx, ny) in WALL:
        return s, False
    return (nx, ny), False


def near(s):
    return abs(s[0] - CUP[0]) + abs(s[1] - CUP[1]) <= 1


def phi(s):
    return PHI_MAX - (abs(s[0] - CUP[0]) + abs(s[1] - CUP[1]))


def reward(kind, s, s2, done):
    r = SUCCESS_R if done else 0.0
    if kind == "靠近给分" and not done and near(s2):
        r += 1.0
    if kind == "势函数塑形":
        r += (0.0 if done else GAMMA * phi(s2)) - phi(s)
    return r


def greedy(q, s, rng):
    vals = q.get(s, [0.0] * len(ACTIONS))
    best = max(vals)
    return rng.choice([i for i, v in enumerate(vals) if v == best])


def train(kind, episodes, seed, *, successes=None):
    rng = random.Random(seed)
    q = {}
    for _episode in range(1, episodes + 1):
        s = START
        for _ in range(T_MAX):
            i = rng.randrange(len(ACTIONS)) if rng.random() < EPS else greedy(q, s, rng)
            s2, done = step(s, ACTIONS[i])
            r = reward(kind, s, s2, done)
            row = q.setdefault(s, [0.0] * len(ACTIONS))
            target = r if done else r + GAMMA * max(q.get(s2, [0.0] * len(ACTIONS)))
            row[i] += ALPHA * (target - row[i])
            s = s2
            if done:
                if successes is not None:
                    successes.append(_episode)
                break
    return q


def evaluate(q, seed, *, actions=None):
    rng = random.Random(seed + 99_991)
    s = START
    hover = 0
    for t in range(T_MAX):
        i = greedy(q, s, rng)
        if actions is not None:
            actions.append("UDLRP"[i])
        s2, done = step(s, ACTIONS[i])
        if done:
            return True, hover, t + 1
        if near(s2):
            hover += 1
        s = s2
    return False, hover, T_MAX


def run(kind, episodes, seeds=SEEDS, base=1, *, routes=None):
    ok = hov = ever = 0
    lengths = []
    for sd in range(base, base + seeds):
        successes = []
        q = train(kind, episodes, sd, successes=successes)
        ever += bool(successes)
        actions = [] if routes is not None else None
        success, hover, t = evaluate(q, sd, actions=actions)
        if routes is not None:
            routes.append((kind, episodes, sd, successes[0] if successes else 0,
                           int(success), hover, t, "".join(actions)))
        ok += success
        hov += hover
        if success:
            lengths.append(t)
    return dict(success=ok, ever=ever, seeds=seeds, hover=hov / seeds, steps=(sum(lengths) / len(lengths)) if lengths else float("nan"))


def chain():
    v2 = SUCCESS_R
    v1 = 0 + GAMMA * v2
    v0 = 0 + GAMMA * v1
    print(f"三状态链 s0 → s1 → s2（在 s2 拿起得 +{SUCCESS_R:g}），γ = {GAMMA}：V(s2) = {v2:g}，V(s1) = {v1:.2f}，V(s0) = {v0:.4f}")
    print(f"靠近给分时一直待在杯子旁边、永不拿起的回报 = 1 / (1 − γ) = {1 / (1 - GAMMA):.1f}；立刻拿起 = {SUCCESS_R:g}")


def blind(reveal, budget=None):
    systems = [("A", "势函数塑形", 400), ("B", "靠近给分", 400), ("C", "稀疏", 100)]
    print(f"三个训练结果，每个 {SEEDS} 个种子；贪心策略评测一局")
    for label, kind, eps in systems:
        eps = budget if budget is not None else eps
        m = run(kind, eps, base=501)
        print(f"策略 {label}" + (f"（{kind}，训练 {eps} 局，训练曾成功 {m['ever']}/{SEEDS} 组）" if reveal else "") +
              f"：成功 {m['success']}/{m['seeds']}，平均待在杯子旁 {m['hover']:.2f} 步，成功局平均 {m['steps']:.1f} 步")


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--csv")
    ap.add_argument("--routes", help="导出逐种子的首次训练成功局与评测动作串")
    ap.add_argument("--chain", action="store_true")
    ap.add_argument("--budget", type=int, choices=BUDGETS, help="盲题统一每组训练局数")
    ap.add_argument("--blind", action="store_true")
    ap.add_argument("--reveal", action="store_true")
    args = ap.parse_args()
    if args.budget and not args.blind:
        ap.error("--budget 仅用于 --blind")
    if args.chain:
        chain()
        return
    if args.blind:
        blind(args.reveal, args.budget)
        return
    rows = []
    routes = [] if args.routes else None
    for kind in REWARDS:
        for eps in BUDGETS:
            m = run(kind, eps, routes=routes)
            rows.append((kind, eps, m))
            print(f"{kind:8s}训练 {eps:4d} 局：训练曾成功 {m['ever']}/{m['seeds']}，评测成功 {m['success']}/{m['seeds']}，平均待在杯子旁 {m['hover']:.2f} 步，成功局平均 {m['steps']:.1f} 步")
    if args.routes:
        with open(args.routes, "w", encoding="utf-8", newline="") as fh:
            writer = csv.writer(fh, lineterminator="\n")
            writer.writerow(("reward", "episodes", "seed", "first_pick", "success", "hover_steps", "steps", "actions"))
            writer.writerows(routes)
    if args.csv:
        with open(args.csv, "w", encoding="utf-8") as fh:
            fh.write("reward,episodes,seeds,success,mean_hover_steps,mean_success_steps\n")
            for kind, eps, m in rows:
                fh.write(f"{kind},{eps},{m['seeds']},{m['success']},{m['hover']:.2f},{m['steps']:.2f}\n")


if __name__ == "__main__":
    main()
