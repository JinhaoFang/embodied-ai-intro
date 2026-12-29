"""第 8 章最小实验：从相机像素到可用状态。针孔相机模型、像素噪声怎样变成位置误差、噪声与偏差的区别，以及在第 7 章台架上换掉测量这一块。

用途：为 docs/chapters/ch08.md 提供数字；figures/ch08.py 调用本脚本的函数，绘制图 8.5（误差随距离的变化）、图 8.8（平均减小独立噪声、消除不了偏差）、图 8.9（台架上的偏差与标定）；图 8.6（加权合成）在 figures/ch08.py 里解析计算。
重要边界：这是纯 Python 的玩具模型，不是 RoboTwin 的渲染，也不是任何真实相机。相机参数取自 RoboTwin 的相机配置（视场角、分辨率），其余（相机高度、像素噪声、
          偏差大小）是本章为了让现象清楚而设定的；台架用真实方向对准杯子、忽略画幅裁切，仅在 0.05 至 5 m 且无遮挡时测量。几何练习另行检查视野。
依赖：仅 Python 3 标准库；复用 experiments/ch07_capability_bench.py 的世界、规划与控制，不改动它的默认行为；随机数由种子决定。
运行：python3 -I experiments/ch08_pixels_to_state.py                      （手算例子、误差随距离的蒙特卡洛核对、噪声与偏差随测量次数的变化）
      python3 -I experiments/ch08_pixels_to_state.py --bench --jobs 8      （台架：偏差 0 至 0.09 m，含容差附近的 6.1 与 6.5 cm，以及 0.09 m 加在线标定；每种 200 局）
      python3 -I experiments/ch08_pixels_to_state.py --bench --jobs 8 --csv experiments/data/ch08_bias_calibration.csv
      python3 -I experiments/ch08_pixels_to_state.py --logs [--reveal]     （可选练习材料：三份只标了 A、B、C 的残差记录，章节正文不再使用）
输出：终端打印；--csv 写台架汇总。

相机与测量模型（地面上的杯子，相机在地面上方 H 处水平朝前，只在水平面内看）：
- 内参：垂直视场角 fovy = 37°，图像高 480 px（RoboTwin 的 Large_D435：640 × 480，fovy 37°），焦距 f = (480 / 2) / tan(fovy / 2) ≈ 717.3 px；主点 (cx, cy) = (320, 240)。
- 投影：地面点在相机系里深度 X（前）、横向 Y（左）：u = cx − f·Y / X，v = cy + f·H / X。
- 反投影：已知地面高度 H 时，X = f·H / (v − cy)，Y = −(u − cx)·X / f。像素只给一条射线，落到已知高度的平面才得到位置。
- 误差传播（一阶）：深度误差 ≈ X²·σ_p / (f·H)，横向误差 ≈ X·σ_p / f；两者之比等于 X / H。σ_p 是像素噪声，取 4 px，H 取 0.6 m。
- 标定偏差：相机位置的标定误差是一个每局固定的二维向量 e，所有测量都整体平移 e。

台架（第 7 章的世界）里换掉的部分：
- 测量：杯子的位置由像素反投影得到，协方差由上面的误差传播给出，沿视线方向拉长（椭圆）。
- 估计器：二维卡尔曼估计，用完整的 2 × 2 协方差，q = 1e-4 m²/步；出手前的“估计足够确定”用协方差最大特征值的平方根不超过 0.1 m 判断。
- 在线标定：每次抓取后，手腕上的近距传感器测得“夹爪与杯子之间的实际偏差”（每个坐标噪声 0.01 m），把它折算成相机位置偏差的估计，取各次的平均并从之后的估计中扣除。
- 其余能力保持第 7 章“全部具备”；场景用“静态”。
"""

import argparse
import math
import random
import sys
from multiprocessing import Pool
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ch07_capability_bench as bench  # noqa: E402

FOVY_DEG = 37.0
IMG_W, IMG_H = 640, 480
F = (IMG_H / 2) / math.tan(math.radians(FOVY_DEG) / 2)
CX, CY = IMG_W / 2, IMG_H / 2
CAM_H = 0.6
SIGMA_P = 4.0
WRIST_SIGMA = 0.01
Q_TRACK = bench.Q_TRACK
BIASES = [0.0, 0.03, 0.055, 0.06, 0.061, 0.065, 0.07, 0.09]
CALIB_BIAS = 0.09
BENCH_EPISODES = 200
MC_DISTANCES = [2.0, 3.0, 4.0, 5.0]
MC_SAMPLES = 4000
AVG_COUNTS = [1, 2, 5, 10, 20, 50, 100, 200, 400]
AVG_DISTANCE = 2.0
AVG_BIASES = [0.0, 0.03, 0.09]
AVG_SEEDS = 300


def project(X, Y, H=CAM_H):
    return CX - F * Y / X, CY + F * H / X


def backproject(u, v, H=CAM_H):
    X = F * H / (v - CY)
    return X, -(u - CX) * X / F


def depth_sigma(X, sigma_p=SIGMA_P, H=CAM_H):
    return X * X * sigma_p / (F * H)


def lateral_sigma(X, sigma_p=SIGMA_P):
    return X * sigma_p / F


def blind_distance(H=CAM_H):
    return F * H / (IMG_H / 2)


def sense_pixel(robot, cup, chairs, rng, bias):
    d = bench.dist(robot, cup)
    if d < 0.05 or d > bench.SENSE_RANGE or any(bench.segment_hits_disc(robot, cup, c, bench.CHAIR_R) for c in chairs):
        return None, None
    ux, uy = bench.unit(robot, cup)
    wx, wy = -uy, ux
    u, v = project(d, 0.0)
    u += rng.gauss(0, SIGMA_P)
    v += rng.gauss(0, SIGMA_P)
    X, Y = backproject(u, v)
    z = (robot[0] + X * ux + Y * wx + bias[0], robot[1] + X * uy + Y * wy + bias[1])
    return z, (X, ux, uy)


def meas_cov(info):
    X, ux, uy = info
    sx, sy = depth_sigma(X) ** 2, lateral_sigma(X) ** 2
    wx, wy = -uy, ux
    return [[sx * ux * ux + sy * wx * wx, sx * ux * uy + sy * wx * wy],
            [sx * ux * uy + sy * wx * wy, sx * uy * uy + sy * wy * wy]]


def inv2(m):
    det = m[0][0] * m[1][1] - m[0][1] * m[1][0]
    return [[m[1][1] / det, -m[0][1] / det], [-m[1][0] / det, m[0][0] / det]]


def mul2(a, b):
    return [[a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
            [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]]]


def max_std(P):
    tr, det = P[0][0] + P[1][1], P[0][0] * P[1][1] - P[0][1] * P[1][0]
    return math.sqrt(tr / 2 + math.sqrt(max(tr * tr / 4 - det, 0.0)))


class PixelKalman:
    def __init__(self, rng, calibrate=False):
        self.x = list(bench.CUP_PRIOR)
        self.P = [[bench.PRIOR_SIGMA ** 2, 0.0], [0.0, bench.PRIOR_SIGMA ** 2]]
        self.calibrate = calibrate
        self.rng = rng
        self.totals = []
        self.b = (0.0, 0.0)

    def update(self, z, info, truth):
        self.P = [[self.P[0][0] + Q_TRACK, self.P[0][1]], [self.P[1][0], self.P[1][1] + Q_TRACK]]
        if z is not None:
            R = meas_cov(info)
            S = [[self.P[0][0] + R[0][0], self.P[0][1] + R[0][1]], [self.P[1][0] + R[1][0], self.P[1][1] + R[1][1]]]
            K = mul2(self.P, inv2(S))
            dx, dy = z[0] - self.x[0], z[1] - self.x[1]
            self.x = [self.x[0] + K[0][0] * dx + K[0][1] * dy, self.x[1] + K[1][0] * dx + K[1][1] * dy]
            KP = mul2(K, self.P)
            self.P = [[self.P[0][0] - KP[0][0], self.P[0][1] - KP[0][1]], [self.P[1][0] - KP[1][0], self.P[1][1] - KP[1][1]]]
        return (self.x[0] - self.b[0], self.x[1] - self.b[1]), max_std(self.P)

    def on_grasp(self, out, cup):
        if not self.calibrate:
            return
        rx = out[0] - cup[0] + self.rng.gauss(0, WRIST_SIGMA)
        ry = out[1] - cup[1] + self.rng.gauss(0, WRIST_SIGMA)
        self.totals.append((self.b[0] + rx, self.b[1] + ry))
        n = len(self.totals)
        self.b = (sum(t[0] for t in self.totals) / n, sum(t[1] for t in self.totals) / n)


def make_hooks(seed, bias_mag, calibrate):
    brng = random.Random(seed * 17 + 3)
    angle = brng.uniform(0, 2 * math.pi)
    bias = (bias_mag * math.cos(angle), bias_mag * math.sin(angle))
    return dict(sense=lambda r, c, ch, rng: sense_pixel(r, c, ch, rng, bias),
                estimator=lambda rng: PixelKalman(rng, calibrate))


def bench_cell(args):
    bias_mag, calibrate, seeds = args
    out = []
    for sd in seeds:
        trace = []
        res = bench.run_episode(sd, "静态", {}, trace, hooks=make_hooks(sd, bias_mag, calibrate))
        stds, errs = [], []
        for i in range(1, len(trace)):
            if trace[i][5] == "grasp" and trace[i - 1][5] != "grasp":
                stds.append(trace[i][4])
                errs.append(bench.dist(trace[i][3], trace[i][2]))
        res["grasp_std"] = stds
        res["grasp_err"] = errs
        out.append(res)
    return out


BENCH_CONFIGS = [(f"偏差 {bias:g} m" if bias else "无标定偏差", bias, False) for bias in BIASES]
BENCH_CONFIGS.append((f"偏差 {CALIB_BIAS:g} m + 在线标定", CALIB_BIAS, True))


def summarize(results):
    n = len(results)
    counts = {}
    for r in results:
        counts[r["outcome"]] = counts.get(r["outcome"], 0) + 1
    stds = [s for r in results for s in r["grasp_std"]]
    errs = [e for r in results for e in r["grasp_err"]]
    return dict(n=n, success=counts.get("success", 0), timeout=counts.get("timeout", 0), collision=counts.get("collision", 0),
                attempts=sum(r["attempts"] for r in results) / n,
                grasp_std=sum(stds) / len(stds) if stds else float("nan"), grasp_err=sum(errs) / len(errs) if errs else float("nan"))


def run_bench(episodes=BENCH_EPISODES, jobs=1):
    seeds = list(range(1, episodes + 1))
    tasks = [(b, c, seeds) for _, b, c in BENCH_CONFIGS]
    if jobs > 1:
        with Pool(jobs) as pool:
            out = pool.map(bench_cell, tasks)
    else:
        out = [bench_cell(t) for t in tasks]
    return {name: summarize(r) for (name, _, _), r in zip(BENCH_CONFIGS, out)}


def print_bench(table):
    print(bench.pad("配置", 26) + "".join(bench.pad(h, 14) for h in ["成功", "超时", "平均抓取", "出手时标准差", "出手时误差"]))
    for name, _, _ in BENCH_CONFIGS:
        m = table[name]
        print(bench.pad(name, 26) + "".join(bench.pad(x, 14) for x in [
            f"{m['success']}/{m['n']}", f"{m['timeout']}", f"{m['attempts']:.2f}", f"{m['grasp_std'] * 100:.1f} cm", f"{m['grasp_err'] * 100:.1f} cm"]))


def write_csv(table, path):
    cols = ["config", "episodes", "success", "timeout", "collision", "mean_grasp_attempts", "mean_std_at_grasp_m", "mean_error_at_grasp_m"]
    lines = [",".join(cols)]
    for name, _, _ in BENCH_CONFIGS:
        m = table[name]
        lines.append(",".join(str(x) for x in [name, m["n"], m["success"], m["timeout"], m["collision"], f"{m['attempts']:.3f}",
                                               f"{m['grasp_std']:.4f}", f"{m['grasp_err']:.4f}"]))
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text("\n".join(lines) + "\n", encoding="utf-8")


def error_vs_distance(samples=MC_SAMPLES):
    rng = random.Random(8)
    rows = []
    for d in MC_DISTANCES:
        ex, ey = [], []
        for _ in range(samples):
            u, v = project(d, 0.0)
            X, Y = backproject(u + rng.gauss(0, SIGMA_P), v + rng.gauss(0, SIGMA_P))
            ex.append(X - d)
            ey.append(Y)
        sd = lambda a: math.sqrt(sum(x * x for x in a) / len(a) - (sum(a) / len(a)) ** 2)
        rows.append((d, depth_sigma(d), lateral_sigma(d), sd(ex), sd(ey), sum(ex) / len(ex)))
    return rows


def averaging_curves(seeds=AVG_SEEDS):
    out = {b: [] for b in AVG_BIASES}
    for b in AVG_BIASES:
        for n in AVG_COUNTS:
            tot = 0.0
            for sd in range(1, seeds + 1):
                rng = random.Random(sd * 1000 + n)
                sx = sy = 0.0
                for _ in range(n):
                    u, v = project(AVG_DISTANCE, 0.0)
                    X, Y = backproject(u + rng.gauss(0, SIGMA_P), v + rng.gauss(0, SIGMA_P))
                    sx += X
                    sy += Y
                tot += math.hypot(sx / n - AVG_DISTANCE + b, sy / n)
            out[b].append(tot / seeds)
    return out


LOG_SYSTEMS = [("A", (0.060, -0.040), 0.015), ("B", (0.0, 0.0), 0.040), ("C", (-0.030, 0.020), 0.040)]
LOG_ATTEMPTS = 10


def make_logs():
    rng = random.Random(2024)
    logs = {}
    for name, bias, sigma in LOG_SYSTEMS:
        logs[name] = [(bias[0] + rng.gauss(0, sigma), bias[1] + rng.gauss(0, sigma)) for _ in range(LOG_ATTEMPTS)]
    return logs


def print_logs(reveal):
    logs = make_logs()
    print(f"每个系统记录了 {LOG_ATTEMPTS} 次抓取后，估计位置减去杯子真实位置的偏差（单位 cm，x 与 y 两个坐标）")
    for name, rows in logs.items():
        print(f"\n系统 {name}")
        for i, (x, y) in enumerate(rows, 1):
            print(f"  第 {i:2d} 次  ({x * 100:6.1f}, {y * 100:6.1f})")
    if reveal:
        print("\n答案")
        for (name, bias, sigma), rows in zip(LOG_SYSTEMS, logs.values()):
            n = len(rows)
            mx, my = sum(r[0] for r in rows) / n, sum(r[1] for r in rows) / n
            sx = math.sqrt(sum((r[0] - mx) ** 2 for r in rows) / (n - 1))
            sy = math.sqrt(sum((r[1] - my) ** 2 for r in rows) / (n - 1))
            print(f"系统 {name}：设定偏差 ({bias[0] * 100:.1f}, {bias[1] * 100:.1f}) cm，单次噪声 {sigma * 100:.1f} cm；"
                  f"记录的平均 ({mx * 100:.1f}, {my * 100:.1f}) cm，标准差 ({sx * 100:.1f}, {sy * 100:.1f}) cm，"
                  f"平均的标准误差 ({sx / math.sqrt(n) * 100:.1f}, {sy / math.sqrt(n) * 100:.1f}) cm")


def print_basics():
    print(f"焦距 f = {F:.1f} px（fovy {FOVY_DEG}°，图像高 {IMG_H} px），相机高度 H = {CAM_H} m，像素噪声 {SIGMA_P} px")
    X, Y = 3.0, 0.30
    u, v = project(X, Y)
    bx, by = backproject(u, v)
    print(f"手算例子：地面点 X = {X} m，Y = {Y} m → 像素 (u, v) = ({u:.1f}, {v:.1f}) → 反投影回 ({bx:.3f}, {by:.3f}) m；v − cy = {v - CY:.1f} px")
    print(f"1 px 的深度误差 X²/(f·H) = {X * X / (F * CAM_H) * 100:.2f} cm，1 px 的横向误差 X/f = {X / F * 100:.2f} cm，之比 = {(X * X / (F * CAM_H)) / (X / F):.1f} = X/H")
    print(f"盲区：v 不超过图像下边（v − cy < {IMG_H / 2:.0f}）才看得见，所以近于 f·H/(h/2) = {blind_distance():.2f} m 的地面点看不见")
    print("\n误差随距离（蒙特卡洛 4000 次对公式）：")
    print(bench.pad("距离 m", 10) + "".join(bench.pad(h, 16) for h in ["深度σ 公式 cm", "深度σ 模拟 cm", "横向σ 公式 cm", "横向σ 模拟 cm", "深度平均偏差 cm"]))
    for d, sxf, syf, sxm, sym, mean in error_vs_distance():
        print(bench.pad(f"{d:.1f}", 10) + "".join(bench.pad(f"{x * 100:.2f}", 16) for x in [sxf, sxm, syf, sym, mean]))
    print(f"\n平均 N 次测量后的位置误差（距离 {AVG_DISTANCE} m，{AVG_SEEDS} 个种子平均，cm）：")
    curves = averaging_curves()
    print(bench.pad("N", 8) + "".join(bench.pad(f"偏差 {b * 100:.0f} cm", 14) for b in AVG_BIASES))
    for i, n in enumerate(AVG_COUNTS):
        print(bench.pad(str(n), 8) + "".join(bench.pad(f"{curves[b][i] * 100:.2f}", 14) for b in AVG_BIASES))


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--bench", action="store_true")
    ap.add_argument("--jobs", type=int, default=1)
    ap.add_argument("--episodes", type=int, default=BENCH_EPISODES)
    ap.add_argument("--csv")
    ap.add_argument("--logs", action="store_true")
    ap.add_argument("--reveal", action="store_true")
    args = ap.parse_args()
    if args.logs:
        print_logs(args.reveal)
    elif args.bench:
        table = run_bench(args.episodes, args.jobs)
        print_bench(table)
        if args.csv:
            write_csv(table, args.csv)
    else:
        print_basics()


if __name__ == "__main__":
    main()
