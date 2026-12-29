"""第 12 章最小实验：从示范到行为。二维点机器人绕过一个圆形障碍到达终点，用读真值的专家产生示范，再用最近邻“策略”模仿。

用途：保留原始最近邻、取平均、逐局补标和整块执行实验。第 12 章另由 ch12_recovery.py 调用同一规则做等量补标、续跑及分岔对照。
重要边界：这是纯 Python 的玩具模型，不是 ACT、扩散策略或任何神经网络，也不是真实机器人。最近邻“策略”只用来让分布偏移、多种做法取平均、
          动作块的取舍三个机制看得清楚；数字说明机制，不说明任何真实方法的成功率。
依赖：仅 Python 3 标准库；随机数由种子决定，结果可复现。
运行：python3 -I experiments/ch12_imitation.py                          （全部实验，每格 200 局）
      python3 -I experiments/ch12_imitation.py --episodes 200 --csv new-results.csv
      python3 -I experiments/ch12_imitation.py --blind [--reveal]         （选做盲测，三个只标了 A、B、C 的策略）
输出：终端打印；--csv 写每个（实验，设置）的汇总。

世界（单位：米；每步 0.25 m）：
- 起点 (0, y0)，y0 在 −0.3 到 0.3 之间随机；终点 (10, 0)；离终点 0.4 m 以内算到达，80 步内到达且没有碰到障碍才算成功。
- 障碍是圆心 (5, 0)、半径 1.0 的圆盘，点机器人进入圆盘即碰撞，局终止。
- 执行误差：每步实际位移 = 动作方向 × 0.25 + 每个坐标标准差 0.10 m 的高斯噪声；专家录示范时动作更稳，标准差 0.02 m。
- 专家（读真值、有反馈）：先朝 (2.5, 0) 直走；越过 x = 2.5 后按开局随机选定的一边（上下等概率）朝路点 (5, ±2.0) 走，越过 x = 5 后朝终点走；每步都从实际位置重新瞄准。
- 示范：专家跑 20 局，记录每一步的（位置，动作方向）。

策略（输入当前位置，输出动作方向）：
- 选一种（k = 1）：找示范里离当前位置最近的一个点，照抄它的动作。
- 取平均（平滑回归）：对所有示范点按距离加高斯权重（带宽 0.6 m）求和后归一化为单位方向。在分岔处，上方与下方两种绕法的动作可能相互抵消，结果近似直行。
- DAgger 教学变体：从“选一种”出发，每轮用当前策略跑 20 局，请专家为这些局访问到的每个位置标注动作（按当前位置在障碍上方或下方选绕法），每局结束就并入数据集。
- 动作块：每次查询策略后连续执行 n 步，块内的后续动作取最近示范点之后的 n−1 个示范动作（按示范的时间顺序生成一段动作），块内不再看位置。
  本玩具只复现动作块的代价一侧（块内不看位置，执行误差得不到修正）；ACT 的逐步重查、时间集成及网络预测误差未在这里建模。
"""

import argparse
import math
import random

STEP = 0.25
GOAL = (10.0, 0.0)
GOAL_TOL = 0.4
KERNEL_H = 0.6
OBST = (5.0, 0.0)
OBST_R = 1.0
WAY_Y = 2.0
BRANCH_X = 2.5
DEMO_SIGMA = 0.02
T_MAX = 80
EXEC_SIGMA = 0.10
N_DEMOS = 20
DAGGER_ROUNDS = 4
DAGGER_EPISODES = 20
CHUNKS = [1, 2, 4, 8, 16]


def unit(dx, dy):
    d = math.hypot(dx, dy) or 1.0
    return dx / d, dy / d


def expert_action(pos, side):
    if pos[0] < BRANCH_X:
        tx, ty = BRANCH_X, 0.0
    elif pos[0] < OBST[0]:
        tx, ty = OBST[0], side * WAY_Y
    else:
        tx, ty = GOAL
    return unit(tx - pos[0], ty - pos[1])


def collides(p):
    return math.hypot(p[0] - OBST[0], p[1] - OBST[1]) < OBST_R


def reached(p):
    return math.hypot(p[0] - GOAL[0], p[1] - GOAL[1]) <= GOAL_TOL


def rollout(policy, seed, chunk=1, trace=None, sigma=None):
    sigma = EXEC_SIGMA if sigma is None else sigma
    rng = random.Random(seed)
    pos = (0.0, rng.uniform(-0.3, 0.3))
    side = 1 if rng.random() < 0.5 else -1
    visited = []
    plan = []
    for t in range(T_MAX):
        if not plan:
            plan = policy(pos, side, chunk)
        a = plan.pop(0)
        visited.append(pos)
        pos = (pos[0] + a[0] * STEP + rng.gauss(0, sigma), pos[1] + a[1] * STEP + rng.gauss(0, sigma))
        if trace is not None:
            trace.append(pos)
        if collides(pos):
            return "collision", visited
        if reached(pos):
            return "success", visited
    return "timeout", visited


def expert_policy(pos, side, chunk=1):
    return [expert_action(pos, side)]


def collect_demos(n=N_DEMOS, base=10_000):
    demos = []
    for k in range(n):
        traj = []

        def record(pos, side, chunk=1):
            a = expert_action(pos, side)
            traj.append((pos, a))
            return [a]
        rollout(record, base + k, sigma=DEMO_SIGMA)
        demos.append(traj)
    return demos


class NearestPolicy:
    def __init__(self, demos, k=1):
        self.k = k
        self.points = [(p, a, i, j) for i, traj in enumerate(demos) for j, (p, a) in enumerate(traj)]
        self.demos = demos

    def add(self, pairs):
        idx = len(self.demos)
        self.demos.append(pairs)
        self.points.extend((p, a, idx, j) for j, (p, a) in enumerate(pairs))

    def nearest(self, pos):
        return sorted(self.points, key=lambda q: (q[0][0] - pos[0]) ** 2 + (q[0][1] - pos[1]) ** 2)[: self.k]

    def __call__(self, pos, side, chunk=1):
        near = self.nearest(pos)
        if self.k == 1:
            _, a, i, j = near[0]
            traj = self.demos[i]
            return [traj[min(j + m, len(traj) - 1)][1] for m in range(chunk)]
        sx = sum(q[1][0] for q in near)
        sy = sum(q[1][1] for q in near)
        return [unit(sx, sy)] * chunk


class KernelPolicy:
    def __init__(self, demos, h=KERNEL_H):
        self.h = h
        self.points = [(p, a) for traj in demos for p, a in traj]

    def __call__(self, pos, side, chunk=1):
        sx = sy = 0.0
        for p, a in self.points:
            w = math.exp(-((p[0] - pos[0]) ** 2 + (p[1] - pos[1]) ** 2) / (2 * self.h * self.h))
            sx += w * a[0]
            sy += w * a[1]
        return [unit(sx, sy)] * chunk


def summarize(results):
    n = len(results)
    c = {"success": 0, "collision": 0, "timeout": 0}
    for r in results:
        c[r] += 1
    return dict(n=n, **c, rate=c["success"] / n)


def evaluate(policy, seeds, chunk=1, sigma=None):
    return summarize([rollout(policy, s, chunk, sigma=sigma)[0] for s in seeds])


def dagger_curve(seeds, rounds=DAGGER_ROUNDS):
    policy = NearestPolicy(collect_demos(), k=1)
    out = [evaluate(policy, seeds)]
    for r in range(rounds):
        for e in range(DAGGER_EPISODES):
            _, visited = rollout(policy, 50_000 + r * 1000 + e)
            policy.add([(p, expert_action(p, 1 if p[1] >= 0 else -1)) for p in visited])
        out.append(evaluate(policy, seeds))
    return out


def chunk_curve(seeds):
    policy = NearestPolicy(collect_demos(), k=1)
    return [(n, evaluate(policy, seeds, chunk=n)) for n in CHUNKS]


def main_results(episodes):
    seeds = list(range(1, episodes + 1))
    demos = collect_demos()
    rows = [("基本", "专家", evaluate(expert_policy, seeds)),
            ("基本", "选一种（k=1）", evaluate(NearestPolicy(demos, k=1), seeds)),
            ("基本", "取平均（平滑回归）", evaluate(KernelPolicy(demos), seeds))]
    for r, m in enumerate(dagger_curve(seeds)):
        rows.append(("DAgger", f"第 {r} 轮", m))
    for n, m in chunk_curve(seeds):
        rows.append(("动作块", f"块长 {n}", m))
    return rows


def fmt(m):
    return f"成功 {m['success']}/{m['n']}（{m['rate'] * 100:.0f}%）　碰撞 {m['collision']}　超时 {m['timeout']}"


def trained_dagger():
    policy = NearestPolicy(collect_demos(), k=1)
    for r in range(DAGGER_ROUNDS):
        for e in range(DAGGER_EPISODES):
            _, visited = rollout(policy, 50_000 + r * 1000 + e)
            policy.add([(p, expert_action(p, 1 if p[1] >= 0 else -1)) for p in visited])
    return policy


def branch_probe(policy, seed=2003):
    outcome, visited = rollout(policy, seed, sigma=0)
    pos = next(p for p in visited if p[0] >= BRANCH_X)
    neighbors = [a for p, a in policy.points if p[0] >= BRANCH_X and math.dist(pos, p) <= policy.h]
    up = sum(a[1] > 0 for a in neighbors)
    direction = policy(pos, None)[0]
    print(f"种子 {seed} 无噪声，位置 ({pos[0]:.3f}, {pos[1]:.3f})，"
          f"分岔后 {policy.h} m 内示范动作向上 {up}、向下 {len(neighbors) - up}，"
          f"全体加权后方向 ({direction[0]:.4f}, {direction[1]:.4f})，结果 {outcome}")


def blind(reveal, episodes):
    seeds = list(range(2001, 2001 + episodes))
    demos = collect_demos()
    systems = [("A", "取平均（平滑回归）", KernelPolicy(demos)), ("B", "DAgger 4 轮", trained_dagger()), ("C", "选一种（k=1）", NearestPolicy(demos, k=1))]
    print(f"三个策略，每格 {episodes} 局")
    for label, name, pol in systems:
        print(f"策略 {label}" + (f"（{name}）" if reveal else ""))
        for sigma_name, sigma in (("执行误差减半", EXEC_SIGMA / 2), ("默认执行误差", EXEC_SIGMA)):
            print(f"  {sigma_name}：{fmt(evaluate(pol, seeds, sigma=sigma))}")
        if reveal:
            print(f"  执行误差为零：{fmt(evaluate(pol, seeds, sigma=0))}")
    if reveal:
        branch_probe(systems[0][2])


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--episodes", type=int, default=200)
    ap.add_argument("--csv")
    ap.add_argument("--blind", action="store_true")
    ap.add_argument("--reveal", action="store_true")
    args = ap.parse_args()
    if args.blind:
        blind(args.reveal, args.episodes)
        return
    rows = main_results(args.episodes)
    for exp, name, m in rows:
        print(f"{exp:8s}{name:14s}{fmt(m)}")
    if args.csv:
        with open(args.csv, "w", encoding="utf-8") as fh:
            fh.write("experiment,setting,episodes,success,collision,timeout\n")
            for exp, name, m in rows:
                fh.write(f"{exp},{name},{m['n']},{m['success']},{m['collision']},{m['timeout']}\n")


if __name__ == "__main__":
    main()
