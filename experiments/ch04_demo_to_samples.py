"""第 4 章最小实验：把示范数据切成训练样本，并看“只看关节状态的策略”缺了什么。

用途：为 docs/chapters/ch04.md 第 1、2、7 节提供数字。
数据：experiments/data/ch04_place_empty_cup_15950-15959.csv，取自 Hugging Face 数据集 lerobot/robotwin_unified
      （revision 1287871839fae2296bc27b88a5457c3e1eba8e1f，data/chunk-000/file-004.parquet），
      “把空杯放到杯垫上”任务的第 15950–15959 局，只保留 episode_index、frame_index、timestamp、
      observation.state（14 维）和 action（14 维），不含相机画面。数值按 float32 的 9 位有效数字写出，可无损还原。
      LeRobot 文档称该数据集为 Apache 2.0 许可；数据集页面本身没有 README。
重要边界：第 4 部分的“最近邻抄答案策略”是最简单的行为克隆（看到一个状态，就照抄训练数据里最像的那一帧的动作），
          只用来演示数据切分方式对验证误差的影响，不是任何真实策略，也没有在仿真器里闭环运行。
依赖：仅 Python 3 标准库（csv、argparse、random、math、pathlib）；随机切分固定 seed，结果确定。
运行：python3 -I experiments/ch04_demo_to_samples.py              （全部四部分）
      python3 -I experiments/ch04_demo_to_samples.py --part start  （只看第 2 部分）
      --part samples | start | chunk | split；--chunk 4 改动作块长度；--seed 0 改随机切分的种子；
      --holdout 15957,15959 自选按局切时留作验证的局（默认 15958,15959）。
输出：只在终端打印，不写文件。

四个部分：
- samples：每局有几帧、能得到几个（状态，动作）样本；逐局核对“第 t 帧的动作 = 第 t+1 帧的状态”。
- start：前几帧里，10 局的状态、动作各有几种不同取值（第一次出现“状态相同、动作不同”的那一帧）；
  每局实际动的是哪只手臂（腰关节转动幅度大于 0.05 弧度、夹爪合拢到 0.5 以下即算用过）。
- chunk：以每一帧为起点取 K 个连续动作（动作块）。越过本局末尾时用本局最后一个动作补齐并记为“补齐”，
  不借用下一局的数据；这与 LeRobot 的 delta_timestamps 做法一致（越界取首/末行，另给 _is_pad 标记）。
- split：两种切分。按帧随机切：10 局所有帧打乱后取 20% 做验证；按局切：默认第 15958、15959 两局整局做验证，
  可用 --holdout 换成任意几局，并打印留出局各用哪只手，用来提出近邻、手别构成和任务难度等候选解释。
  验证误差 = 验证帧上“抄来的动作”与真实动作之差的绝对值，对 14 维和所有验证帧取平均（关节单位为弧度，夹爪为 0–1）。
"""

import argparse
import csv
import math
import random
from collections import OrderedDict
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data" / "ch04_place_empty_cup_15950-15959.csv"
VAL_EPISODES = (15958, 15959)
ARMS = ("left", "right")
ARM_CN = {"left": "左", "right": "右"}


def load(path):
    episodes = OrderedDict()
    with open(path, newline="") as f:
        reader = csv.DictReader(f)
        state_keys = [k for k in reader.fieldnames if k.startswith("state.")]
        action_keys = [k for k in reader.fieldnames if k.startswith("action.")]
        for row in reader:
            ep = int(row["episode_index"])
            episodes.setdefault(ep, []).append(
                (
                    int(row["frame_index"]),
                    [float(row[k]) for k in state_keys],
                    [float(row[k]) for k in action_keys],
                )
            )
    for ep, frames in episodes.items():
        frames.sort(key=lambda x: x[0])
        assert [f[0] for f in frames] == list(range(len(frames))), ep
    names = [k[len("state."):] for k in state_keys]
    return episodes, names


def part_samples(episodes, names):
    print("== 1. 一局示范能切出几个训练样本 ==")
    print(f"每个样本 = (状态 {len(names)} 维, 动作 {len(names)} 维)")
    total = 0
    for ep, frames in episodes.items():
        pairs = len(frames) - 1
        equal = sum(frames[t][2] == frames[t + 1][1] for t in range(pairs))
        total += len(frames)
        print(f"第 {ep} 局：{len(frames)} 帧 → {len(frames)} 个样本；动作[t] = 状态[t+1] 成立 {equal}/{pairs} 次")
    print(f"10 局合计 {total} 个样本。最后一帧的动作没有“下一帧状态”可核对，所以每局只核对 帧数−1 次。")
    print()


def used_arms(frames, names):
    start = frames[0][1]
    used = []
    for arm in ARMS:
        waist = names.index(f"{arm}_waist")
        grip = names.index(f"{arm}_gripper")
        turned = max(abs(f[1][waist] - start[waist]) for f in frames)
        closed = min(f[1][grip] for f in frames)
        if turned > 0.05 and closed < 0.5:
            used.append(arm)
    return used


def part_start(episodes, names):
    print("== 2. 起点相同，手却不同 ==")
    starts = {tuple(frames[0][1]) for frames in episodes.values()}
    print(f"第 0 帧的状态：{[round(v, 3) for v in next(iter(starts))]}")
    for t in range(4):
        states = {tuple(frames[t][1]) for frames in episodes.values()}
        actions = {tuple(frames[t][2]) for frames in episodes.values()}
        print(f"第 {t} 帧：10 局的状态有 {len(states)} 种取值，动作有 {len(actions)} 种取值")
    t = 1
    for ep, frames in episodes.items():
        moved = [names[i] for i, (a, b) in enumerate(zip(frames[t][2], frames[t][1])) if a != b]
        print(f"第 {ep} 局第 {t} 帧的动作改变了：{', '.join(moved)}")
    count = {}
    for ep, frames in episodes.items():
        arms = used_arms(frames, names)
        label = "+".join(ARM_CN[a] for a in arms) or "无"
        count[label] = count.get(label, 0) + 1
        print(f"第 {ep} 局：用了{label}臂")
    print("统计：" + "，".join(f"{k}臂 {v} 局" for k, v in count.items()))
    print("同一个输入状态（第 1 帧），对应不同的动作。只看关节状态，无法判断这一局该用哪只手。")
    print()


def chunk_at(frames, t, k):
    window, pad = [], []
    for j in range(t, t + k):
        inside = j < len(frames)
        window.append(frames[min(j, len(frames) - 1)][2])
        pad.append(not inside)
    return window, pad


def part_chunk(episodes, k):
    print(f"== 3. 动作块：每个样本预测接下来 {k} 个动作 ==")
    total = padded = 0
    for frames in episodes.values():
        for t in range(len(frames)):
            _, pad = chunk_at(frames, t, k)
            total += 1
            padded += any(pad)
    ep, frames = next(iter(episodes.items()))
    last = len(frames) - 1
    _, pad = chunk_at(frames, last, k)
    print(f"样本总数 {total}（仍是每帧一个），其中需要补齐的 {padded} 个（每局最后 {k - 1} 帧）")
    print(f"例：第 {ep} 局第 {last} 帧的动作块补齐标记 = {pad}")
    print("补齐用的是本局最后一个动作，不会借用下一局的数据。")
    print()


def nearest_copy_error(train, val):
    err = 0.0
    for state, action in val:
        best = min(train, key=lambda s: sum((a - b) ** 2 for a, b in zip(s[0], state)))
        err += sum(abs(a - b) for a, b in zip(best[1], action)) / len(action)
    return err / len(val)


def part_split(episodes, names, seed, holdout):
    print("== 4. 训练集 / 验证集怎么切：最近邻抄答案策略的验证误差 ==")
    rows = [(ep, f[1], f[2]) for ep, frames in episodes.items() for f in frames]
    rng = random.Random(seed)
    order = list(range(len(rows)))
    rng.shuffle(order)
    n_val = math.ceil(0.2 * len(rows))
    val_ids = set(order[:n_val])
    frame_train = [(r[1], r[2]) for i, r in enumerate(rows) if i not in val_ids]
    frame_val = [(r[1], r[2]) for i, r in enumerate(rows) if i in val_ids]
    ep_train = [(r[1], r[2]) for r in rows if r[0] not in holdout]
    ep_val = [(r[1], r[2]) for r in rows if r[0] in holdout]
    a = nearest_copy_error(frame_train, frame_val)
    b = nearest_copy_error(ep_train, ep_val)
    print(f"按帧随机切（seed={seed}）：训练 {len(frame_train)} 帧，验证 {len(frame_val)} 帧，平均误差 {a:.4f}")
    hands = "，".join(f"{ep} 用{'+'.join(ARM_CN[a] for a in used_arms(episodes[ep], names))}手" for ep in holdout)
    rest = {}
    for ep, frames in episodes.items():
        if ep not in holdout:
            label = "+".join(ARM_CN[a] for a in used_arms(frames, names))
            rest[label] = rest.get(label, 0) + 1
    print(f"按局切（验证局 {hands}；训练局中" + "，".join(f"{k}手 {v} 局" for k, v in rest.items()) + "）：")
    print(f"  训练 {len(ep_train)} 帧，验证 {len(ep_val)} 帧，平均误差 {b:.4f}")
    print(f"后者约为前者的 {b / a:.1f} 倍。按帧切时，同一局的近邻帧可以进入训练集。切分也改变了训练与验证内容，无法单独量化近邻的影响。")
    print()


def main():
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--data", type=Path, default=DATA)
    p.add_argument("--part", choices=["samples", "start", "chunk", "split"])
    p.add_argument("--chunk", type=int, default=4)
    p.add_argument("--seed", type=int, default=0)
    p.add_argument("--holdout", default=",".join(map(str, VAL_EPISODES)))
    args = p.parse_args()
    episodes, names = load(args.data)
    if args.part in (None, "samples"):
        part_samples(episodes, names)
    if args.part in (None, "start"):
        part_start(episodes, names)
    if args.part in (None, "chunk"):
        part_chunk(episodes, args.chunk)
    if args.part in (None, "split"):
        holdout = tuple(int(x) for x in args.holdout.split(","))
        unknown = [ep for ep in holdout if ep not in episodes]
        if unknown or len(holdout) >= len(episodes):
            p.error(f"--holdout 只能从 {min(episodes)}–{max(episodes)} 里选，且至少留一局训练")
        part_split(episodes, names, args.seed, holdout)


if __name__ == "__main__":
    main()
