"""第 12 章 · 整局成功和偏离后恢复（只用 Python 标准库）。

python3 -IB experiments/ch12_recovery.py                # 读随书记录
python3 -IB experiments/ch12_recovery.py --check        # 从头计算，核对记录
python3 -IB experiments/ch12_recovery.py --out new-run  # 另存三张表，不覆盖已有结果

沿用 ch12_imitation 的位置、专家、最近邻、噪声和判分。原来的 20 局示范固定。
新数据来自专家或初始策略各跑 20 局，执行噪声相同；每局在 x>=8 的位置序列
等距抽四个时刻（含头尾），由同一个脚本专家给出方向，一次合并。第三个对照把
学生位置中超过终点中心 (x>10) 的标签替换成对应专家局相同顺序的样本。
没有接管，没有逐局更新。等量只指新增的训练样本数，不代表采集成本相等。

ch12_recovery.csv 一行一个评测种子。base 是初始策略，expert 和 learner 按新增
位置的来源命名，replace 是上述替换对照。1 成功、0 超时、2 碰撞、−1 未测。
restart_step 为基线超时局首次越过终点圈右缘 (x>10.4) 时已走的步数；restart_*
从那里换用各策略，保留原执行误差序列和 80 步总上限。只跟这批失败比较。
ch12_labels.csv 是训练标签，step 从 0 起，x/y 为行动前的位置，ux/uy 为方向。
ch12_noise.csv 只列网页用例，step=0 是起点，后面是每步加到位移上的误差（米）。
"""
import argparse
import csv
import json
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import ch12_imitation as sim  # noqa: E402

DATA = HERE / "data"
AGENTS = ("base", "expert", "learner", "replace")
CODES = {"success": 1, "collision": 2, "timeout": 0}
SEEDS = range(1, 401)
TRAIN = range(50_000, 50_020)
N_PER_EPISODE = 4
BRANCH_SEED = 2003


def label_row(agent, seed, step, p, a, side):
    return dict(agent=agent, seed=seed, step=step, x=p[0], y=p[1], ux=a[0], uy=a[1], side=side)


def train():
    demos = sim.collect_demos()
    base = sim.NearestPolicy(demos)
    rows = []
    for seed, t in enumerate(demos, 10_000):
        y = next(a[1] for p, a in t if p[0] >= sim.BRANCH_X)
        rows.extend(label_row("base", seed, j, p, a, 1 if y > 0 else -1)
                    for j, (p, a) in enumerate(t))
    extra = {"expert": [], "learner": []}
    for seed in TRAIN:
        for agent, driver in (("expert", sim.expert_policy), ("learner", base)):
            _, visited = sim.rollout(driver, seed)
            segment = [(i, p) for i, p in enumerate(visited) if p[0] >= 8]
            if len(segment) < N_PER_EPISODE:
                raise ValueError(f"种子 {seed} 的末段不足 {N_PER_EPISODE} 步")
            for j in range(N_PER_EPISODE):
                t, p = segment[round((len(segment) - 1) * j / (N_PER_EPISODE - 1))]
                # 末段早已过分岔，专家的上绕或下绕选择已不影响动作。
                a = sim.expert_action(p, 1)
                assert a == sim.expert_action(p, -1)
                extra[agent].append((p, a))
                rows.append(label_row(agent, seed, t, p, a, 0))
    extra["replace"] = [e if q[0][0] > sim.GOAL[0] else q
                        for e, q in zip(extra["expert"], extra["learner"], strict=True)]
    policies = {"base": base, **{k: sim.NearestPolicy(demos + [samples]) for k, samples in extra.items()}}
    return policies, rows


def play(seed, policy, switch=None, sigma=sim.EXEC_SIGMA):
    """每个策略一步只发一个动作。switch 为 (原策略, 已走步数)，用原策略走到交接处。"""
    t = 0

    def choose(pos, side, chunk):
        nonlocal t
        actor = switch[0] if switch and t < switch[1] else policy
        t += 1
        return actor(pos, side, chunk)

    trace = []
    result, visited = sim.rollout(choose, seed, trace=trace, sigma=sigma)
    return CODES[result], [visited[0], *trace]


def episode(seed, policies):
    first, path = play(seed, policies["base"])
    row = dict(seed=seed, base=first)
    row.update({name: play(seed, policies[name])[0] for name in AGENTS[1:]})
    step = -1
    if first == CODES["timeout"]:
        step = next(i for i, p in enumerate(path[:-1]) if p[0] > sim.GOAL[0] + sim.GOAL_TOL)
    row["restart_step"] = step
    for name in AGENTS:
        code = -1
        if step >= 0:
            code, restarted = play(seed, policies[name], switch=(policies["base"], step))
            assert restarted[:step + 1] == path[:step + 1]
            if name == "base":
                assert restarted == path
        row[f"restart_{name}"] = code
    return row


def noise_rows(seed):
    # 与 sim.rollout 完全相同的随机数顺序，保留整局预算，即使某策略提前结束。
    rng = random.Random(seed)
    yield dict(seed=seed, step=0, dx=0.0, dy=rng.uniform(-0.3, 0.3))
    rng.random()  # 专家选边
    sigma = 0 if seed == BRANCH_SEED else sim.EXEC_SIGMA
    for i in range(1, sim.T_MAX + 1):
        yield dict(seed=seed, step=i, dx=rng.gauss(0, sigma), dy=rng.gauss(0, sigma))


def branch_trials():
    """分岔前完全相同，取种子 2003 的无噪声平均策略，过分岔线才切换。"""
    demos = sim.collect_demos()
    mean = sim.KernelPolicy(demos)
    _, trace = play(BRANCH_SEED, mean, sigma=0)
    step = next(i for i, p in enumerate(trace) if p[0] >= sim.BRANCH_X)
    cases = {"all": mean, "nearest": sim.NearestPolicy(demos)}
    for name, side in (("up", 1), ("down", -1)):
        selected = [t for t in demos if next(a[1] for p, a in t if p[0] >= sim.BRANCH_X) * side > 0]
        cases[name] = sim.KernelPolicy(selected)
    results = {}
    for name, actor in cases.items():
        code, path = play(BRANCH_SEED, actor, switch=(mean, step), sigma=0)
        assert path[:step + 1] == trace[:step + 1]
        results[name] = dict(step=step, code=code, path=path, direction=actor(path[step], None)[0])
    return results


def compute():
    policies, labels = train()
    rows = [episode(s, policies) for s in SEEDS]
    examples = [next(q["seed"] for q in rows if q["base"] == c) for c in (1, 0, 2)]
    examples.extend([5, 159, BRANCH_SEED])
    noise = [q for seed in dict.fromkeys(examples) for q in noise_rows(seed)]
    return {"ch12_recovery": rows, "ch12_labels": labels, "ch12_noise": noise}


def report(rows):
    for low, high in ((1, 200), (201, 400)):
        group = [r for r in rows if low <= int(r["seed"]) <= high]
        partial = [r for r in group if int(r["restart_step"]) >= 0]
        print(f"种子 {low}–{high}，整局 {len(group)}，原策略超时后回到圈右侧续跑 {len(partial)}")
        for k in AGENTS:
            counts = [sum(int(r[k]) == v for r in group) for v in (1, 2, 0)]
            restored = sum(int(r["restart_" + k]) == 1 for r in partial)
            print(f"{k:8s}  成功 {counts[0]}  碰撞 {counts[1]}  超时 {counts[2]}  续跑成功 {restored}")


def read_csv(name):
    with (DATA / f"{name}.csv").open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def verify(name, rows):
    saved = read_csv(name)
    for i, (actual, expected) in enumerate(zip(rows, saved, strict=True), 2):
        if actual.keys() != expected.keys():
            raise ValueError(f"{name} 表头变动")
        for k, value in actual.items():
            ok = (math.isclose(value, float(expected[k]), rel_tol=1e-11, abs_tol=1e-12)
                  if isinstance(value, float) else str(value) == expected[k])
            if not ok:
                raise ValueError(f"{name} 第 {i} 行 {k} 复算 {value}，原记录 {expected[k]}")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    mode = p.add_mutually_exclusive_group()
    mode.add_argument("--out", type=Path)
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--branch", action="store_true", help="输出分岔处四种策略的参考轨迹")
    args = p.parse_args()
    if args.branch:
        print(json.dumps(branch_trials()))
        return
    if not args.check and args.out is None:
        report(read_csv("ch12_recovery"))
        return
    tables = compute()
    report(tables["ch12_recovery"])
    if args.check:
        for name, rows in tables.items():
            verify(name, rows)
            print(f"核对通过 {name}，共 {len(rows)} 行")
    else:
        args.out.mkdir(parents=True, exist_ok=True)
        for name, rows in tables.items():
            with (args.out / f"{name}.csv").open("x", newline="", encoding="utf-8") as f:
                writer = csv.DictWriter(f, fieldnames=rows[0].keys(), lineterminator="\n")
                writer.writeheader()
                writer.writerows(rows)


if __name__ == "__main__":
    main()
