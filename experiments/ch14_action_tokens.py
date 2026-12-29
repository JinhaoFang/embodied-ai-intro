"""第 14 章最小实验：动作离散成多少档才够。把每步的手部位移命令量化成 N 档（像 RT-2、OpenVLA 那样把动作变成词元），比较末步与连续数步达标。

用途：为 docs/chapters/ch14.md 提供数字。图 14.3 对照分档公式，图 14.6 对照同组样本的两种窗口与逐局误差。
重要边界：这是纯 Python 的一维玩具模型，不是任何 VLA，也不是真实机械臂。它只隔离“量化分辨率”这一个因素：
          命令本身是读真值、带反馈的理想命令，误差只来自量化和执行噪声。数字说明分辨率与容差的关系，不说明任何模型的成功率。
依赖：仅 Python 3 标准库；随机数由种子决定，结果可复现。
运行：python3 -I experiments/ch14_action_tokens.py                        （两种容差 × 7 种档数，每格 200 局）
      python3 -I experiments/ch14_action_tokens.py --csv experiments/data/ch14_action_tokens.csv
      python3 -I experiments/ch14_action_tokens.py --last-steps 5 --csv experiments/data/ch14_action_tokens_last5.csv --windows experiments/data/ch14_windows.csv

模型（单位：毫米）：
- 手从 0 出发，目标在 30 到 80 之间随机；每步可以移动 −20 到 +20（动作范围），共 40 步。
- 理想命令：每步想移动 clip(目标 − 当前位置, −20, 20)，读真值、有反馈。
- 量化：把 [−20, 20] 等宽分成 N 档，命令取最近一档的中心值（这里 N 是中心数）。
  N 为偶数时没有“正好为 0”的一档，最小的一步是半个档宽。
- 执行：实际位移 = 量化后的命令 + 标准差 0.1 的高斯噪声。
- 默认只判第 40 步误差是否在容差内。--last-steps 5 则判第 36 至 40 步是否全部达标。
  CSV 的 median_final_error_mm 始终是末步绝对误差上中位数，200 局取排序后第 101 项。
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


def errors(n, seed):
    rng = random.Random(seed)
    target = rng.uniform(30, 80)
    x = 0.0
    for _ in range(T):
        cmd = max(-A, min(A, target - x))
        x += quantize(cmd, n) + rng.gauss(0, EXEC_SIGMA)
        yield abs(target - x)


def episode(n, tol, seed, last_steps=1):
    if not 1 <= last_steps <= T:
        raise ValueError("判分窗口超出轨迹长度")
    trajectory = list(errors(n, seed))
    return max(trajectory[-last_steps:]) <= tol, trajectory[-1]


def sweep(episodes=EPISODES, last_steps=1):
    rows = []
    for tol in TOLS:
        for n in BINS:
            res = [episode(n, tol, s, last_steps) for s in range(1, episodes + 1)]
            ok = sum(r[0] for r in res)
            err = sorted(r[1] for r in res)[len(res) // 2]
            rows.append((tol, n, 2 * A / n, ok, episodes, err))
    return rows


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--episodes", type=int, default=EPISODES)
    ap.add_argument("--last-steps", type=int, default=1, choices=range(1, T + 1), metavar="N", help="最后 N 步须全部达标，默认 1")
    ap.add_argument("--csv")
    ap.add_argument("--windows", help="按档数和种子导出第 36–40 步的绝对误差（mm）")
    args = ap.parse_args()
    if args.episodes < 1:
        ap.error("局数必须为正")
    rows = sweep(args.episodes, args.last_steps)
    print(f"同一批种子 1–{args.episodes}，最后 {args.last_steps} 步全部达标才算成功")
    for tol, n, w, ok, total, err in rows:
        print(f"容差 {tol:g} mm　{n:4d} 档（档宽 {w:.3f} mm）：成功 {ok}/{total}，最终误差上中位数 {err:.3f} mm")
    if args.csv:
        with open(args.csv, "w", encoding="utf-8") as fh:
            fh.write("tolerance_mm,bins,bin_width_mm,success,episodes,median_final_error_mm\n")
            for tol, n, w, ok, total, err in rows:
                fh.write(f"{tol},{n},{w:.4f},{ok},{total},{err:.4f}\n")
    if args.windows:
        with open(args.windows, "w", encoding="utf-8") as fh:
            fh.write("bins,seed,e36,e37,e38,e39,e40\n")
            for n in BINS:
                for seed in range(1, args.episodes + 1):
                    tail = list(errors(n, seed))[-5:]
                    fh.write(f"{n},{seed}," + ",".join(f"{e:.9f}" for e in tail) + "\n")


if __name__ == "__main__":
    main()
