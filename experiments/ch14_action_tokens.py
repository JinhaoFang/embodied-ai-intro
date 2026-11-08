"""第 14 章最小实验：动作离散成多少档才够。把每步的手部位移命令量化成 N 档（像 RT-2、OpenVLA 那样把动作变成词元），看能不能把手停进容差。

用途：为 docs/chapters/ch14.md 提供数字；figures/ch14.py 调用本脚本的函数，绘制图 14.3（成功率随档数的变化）。
重要边界：这是纯 Python 的一维玩具模型，不是任何 VLA，也不是真实机械臂。它只隔离“量化分辨率”这一个因素：
          命令本身是读真值、带反馈的理想命令，误差只来自量化和执行噪声。数字说明分辨率与容差的关系，不说明任何模型的成功率。
依赖：仅 Python 3 标准库；随机数由种子决定，结果可复现。
运行：python3 -I experiments/ch14_action_tokens.py                        （两种容差 × 7 种档数，每格 200 局）
      python3 -I experiments/ch14_action_tokens.py --csv experiments/data/ch14_action_tokens.csv

模型（单位：毫米）：
- 手从 0 出发，目标在 30 到 80 之间随机；每步可以移动 −20 到 +20（动作范围），共 40 步。
- 理想命令：每步想移动 clip(目标 − 当前位置, −20, 20)，读真值、有反馈。
- 量化：把 [−20, 20] 等宽分成 N 档，命令取最近一档的中心值（与 OpenVLA 一样每个维度独立、等宽分档；它的范围取训练数据的第 1 到第 99 百分位）。
  N 为偶数时没有“正好为 0”的一档，最小的一步是半个档宽。
- 执行：实际位移 = 量化后的命令 + 标准差 0.1 的高斯噪声。
- 成功：第 40 步结束时离目标不超过容差。容差取 1 mm 与 0.25 mm 两种。档宽 w = 40 / N，手能停住的最小误差约 w / 2，所以需要 N ≥ 20 / 容差。
"""

import argparse
import random

A = 20.0
T = 40
EXEC_SIGMA = 0.1
BINS = [4, 8, 16, 32, 64, 128, 256]
TOLS = [1.0, 0.25]
EPISODES = 200


def quantize(v, n):
    w = 2 * A / n
    k = min(n - 1, max(0, int((v + A) / w)))
    return -A + (k + 0.5) * w


def episode(n, tol, seed):
    rng = random.Random(seed)
    target = rng.uniform(30, 80)
    x = 0.0
    for _ in range(T):
        cmd = max(-A, min(A, target - x))
        x += quantize(cmd, n) + rng.gauss(0, EXEC_SIGMA)
    return abs(target - x) <= tol, abs(target - x)


def sweep(episodes=EPISODES):
    rows = []
    for tol in TOLS:
        for n in BINS:
            res = [episode(n, tol, s) for s in range(1, episodes + 1)]
            ok = sum(r[0] for r in res)
            err = sorted(r[1] for r in res)[len(res) // 2]
            rows.append((tol, n, 2 * A / n, ok, episodes, err))
    return rows


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--episodes", type=int, default=EPISODES)
    ap.add_argument("--csv")
    args = ap.parse_args()
    rows = sweep(args.episodes)
    for tol, n, w, ok, total, err in rows:
        print(f"容差 {tol:g} mm　{n:4d} 档（档宽 {w:.3f} mm）：成功 {ok}/{total}，最终误差中位数 {err:.3f} mm")
    if args.csv:
        with open(args.csv, "w", encoding="utf-8") as fh:
            fh.write("tolerance_mm,bins,bin_width_mm,success,episodes,median_final_error_mm\n")
            for tol, n, w, ok, total, err in rows:
                fh.write(f"{tol},{n},{w:.4f},{ok},{total},{err:.4f}\n")


if __name__ == "__main__":
    main()
