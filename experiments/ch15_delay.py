"""第 15 章最小实验：延迟怎样限制反馈。离散时间的位置反馈，命令依据的是 d 步之前的测量，比较不同增益与延迟下能否稳定、多快稳定。

用途：为 docs/chapters/ch15.md 提供数字；figures/ch15.py 调用本脚本的函数，绘制图 15.2（同一增益在不同延迟下的响应）与图 15.3（最大稳定增益与最快修正时间）。
重要边界：这是纯 Python 的一维线性玩具模型，不是任何机器人的控制器；它只隔离“测量延迟”一个因素，说明延迟与增益的关系，不给出真实系统的参数。
依赖：仅 Python 3 标准库。
运行：python3 -I experiments/ch15_delay.py
      python3 -I experiments/ch15_delay.py --csv experiments/data/ch15_delay.csv

模型：
- 偏差 e 表示离目标还差多少，初值 1。每一步 e ← e − g × e(d 步之前)，g 是每步的修正比例（增益），d 是测量延迟（步）。
- 稳定：200 步后 |e| < 0.01 且没有发散。修正时间：|e| 此后一直小于 0.05 的第一步。
- 解析界：这个方程稳定的条件是 0 < g < 2 sin(π / (2(2d + 1)))；d = 0 时上限 2，d = 1 时上限 1。脚本同时用数值模拟核对。
"""

import argparse
import math

DELAYS = [0, 1, 2, 4, 8]
GAINS = [0.1, 0.2, 0.3, 0.5, 0.7, 1.0, 1.5]
STEPS = 200


def simulate(g, d, steps=STEPS):
    hist = [1.0] * (d + 1)
    traj = [1.0]
    for _ in range(steps):
        e = hist[-1] - g * hist[-1 - d]
        hist.append(e)
        traj.append(e)
        if abs(e) > 1e6:
            break
    return traj


def settle_step(traj, band=0.05):
    for k in range(len(traj)):
        if all(abs(v) < band for v in traj[k:]):
            return k
    return None


def bound(d):
    return 2 * math.sin(math.pi / (2 * (2 * d + 1)))


def numeric_bound(d, lo=0.0, hi=2.5, iters=40):
    for _ in range(iters):
        mid = (lo + hi) / 2
        tr = simulate(mid, d, 2000)
        if len(tr) > 2000 and max(abs(v) for v in tr[-200:]) < 1:
            lo = mid
        else:
            hi = mid
    return lo


def best_settle(d):
    best = None
    for k in range(1, 400):
        g = k / 200
        if g >= bound(d):
            break
        s = settle_step(simulate(g, d))
        if s is not None and (best is None or s < best[1]):
            best = (g, s)
    return best


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--csv")
    args = ap.parse_args()
    rows = []
    for d in DELAYS:
        g_star, s_star = best_settle(d)
        rows.append((d, bound(d), numeric_bound(d), g_star, s_star))
        print(f"延迟 {d} 步：最大稳定增益 解析 {bound(d):.3f} / 数值 {numeric_bound(d):.3f}；最快修正 增益 {g_star:.3f} 时 {s_star} 步")
    print()
    for g in GAINS:
        cells = []
        for d in DELAYS:
            tr = simulate(g, d)
            s = settle_step(tr)
            cells.append("发散" if len(tr) <= STEPS else ("不稳" if s is None else f"{s} 步"))
        print(f"增益 {g:<4g}" + "".join(f"  d={d}:{c:>6s}" for d, c in zip(DELAYS, cells)))
    if args.csv:
        with open(args.csv, "w", encoding="utf-8") as fh:
            fh.write("delay_steps,max_gain_analytic,max_gain_numeric,fastest_gain,fastest_settle_steps\n")
            for d, b, nb, g, s in rows:
                fh.write(f"{d},{b:.4f},{nb:.4f},{g:.3f},{s}\n")


if __name__ == "__main__":
    main()
