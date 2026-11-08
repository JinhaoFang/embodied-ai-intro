"""
第 8 章的图：图 8.2 针孔相机的几何；图 8.3 位置误差随距离的变化；图 8.4 先验与一次测量的加权合成；图 8.5 平均消除噪声、消除不了偏差；图 8.6 台架上的标定偏差。
图 8.2 的数字由 experiments/ch08_pixels_to_state.py 的投影函数现算（RoboTwin Large_D435：垂直视场 37°，640 × 480，H = 0.6 m 是本章设定）；
图 8.4 是正态分布的解析计算；图 8.3、8.5 调用同一脚本的蒙特卡洛函数；图 8.6 读 experiments/data/ch08_bias_calibration.csv（脚本 --bench --episodes 200 --csv 生成）。
这是玩具模型里的计算结果，不是真实相机的测量，参数与边界见实验脚本文件头。
"""

import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
from figstyle import Figure, INK, INK_2, INK_3, PANEL, RULE, ROLES, SERIES, WHITE, tint  # noqa: E402
import ch08_pixels_to_state as c8  # noqa: E402

BLUE, VERMILION, GREEN, ORANGE = SERIES[0], SERIES[1], SERIES[2], SERIES[3]
NEUTRAL = ROLES["neutral"][1]


def geometry():
    W, H = 920, 560
    f = Figure("fig-8-2-pinhole-geometry", W, H,
               title="像素只给一条射线：落到已知高度的地面，才得到位置",
               subtitle=f"侧视；相机高 H = {c8.CAM_H} m、水平朝前；焦距 f = {c8.F:.0f} px（RoboTwin Large_D435：垂直视场 {c8.FOVY_DEG:.0f}°，{c8.IMG_W} × {c8.IMG_H}）",
               evidence="计算 · 针孔模型",
               alt=("侧视图。相机在地面上方 0.6 米，光轴水平。三条射线从相机落到地面：5 米处的点在画面里比光轴低 86 像素，3 米处低 143.5 像素，"
                    "1.79 米处低 240 像素，正好是画面下边缘。比 1.79 米更近的地面落在画面下方，是看不见的盲区。图下给出投影与反投影公式和一个手算例子。"))
    s = 150.0
    ox, ground = 70.0, 270.0
    cam = (ox, ground - c8.CAM_H * s)

    def P(X, h=0.0):
        return ox + X * s, ground - h * s

    gx0, gx1 = P(0)[0], P(5.2)[0]
    blind = c8.blind_distance()
    f.back.append(f'<rect x="{gx0:.1f}" y="{ground:.1f}" width="{P(blind)[0] - gx0:.1f}" height="14" fill="{tint(ROLES["fail"][1], 0.86)}"/>')
    f.polyline([(gx0, ground), (gx1, ground)], INK_2, 2.5, layer="back")
    f.text(gx1 + 6, ground + 5, "地面", 13, INK_2)
    f.polyline([cam, (P(5.2)[0], cam[1])], INK_3, 1.5, "7 5")
    f.text(P(5.2)[0] + 6, cam[1] + 5, "光轴", 13, INK_2)
    f.dot(cam[0], cam[1], 8, INK)
    f.text(cam[0] - 6, cam[1] - 14, "相机", 13, INK, "end")
    f.polyline([cam, (cam[0], ground)], INK_3, 1.5, "3 3")
    f.text(cam[0] - 10, (cam[1] + ground) / 2 + 5, f"H = {c8.CAM_H} m", 13, INK_2, "end")
    rays = [(5.0, BLUE, "X = 5 m", f"比光轴低 {c8.F * c8.CAM_H / 5.0:.0f} px"),
            (3.0, GREEN, "X = 3 m", f"比光轴低 {c8.F * c8.CAM_H / 3.0:.1f} px"),
            (blind, VERMILION, f"X = {blind:.2f} m", f"比光轴低 {c8.F * c8.CAM_H / blind:.0f} px：画面下边缘")]
    for X, color, label, sub in rays:
        gp = P(X)
        f.polyline([cam, gp], color, 3)
        f.dot(gp[0], gp[1], 6, color)
        f.text(gp[0], ground + 34, label, 13, INK, "middle")
        f.text(gp[0], ground + 52, sub, 12, INK_2, "middle")
    f.text(P(blind / 2)[0], ground - 14, "盲区", 13, INK_2, "middle")
    f.text(P(blind / 2)[0], ground - 30, "看不见", 12, INK_2, "middle")

    X0, Y0 = 3.0, 0.30
    u, v = c8.project(X0, Y0)
    bx, by = c8.backproject(u, v)
    ty = 400
    f.text(24, ty, "投影（地面点 → 像素）：u = cx − f·Y / X，　v = cy + f·H / X", 14, INK)
    f.text(24, ty + 28, "反投影（像素 + 已知高度 → 地面点）：X = f·H / (v − cy)，　Y = −(u − cx)·X / f", 14, INK)
    f.text(24, ty + 62, f"例：X = {X0:g} m、Y = {Y0:g} m → 像素 (u, v) = ({u:.1f}, {v:.1f}) → 反投影回 ({bx:.3f}, {by:.3f}) m", 14, INK)
    f.text(24, ty + 90, f"盲区边界：v − cy 最大为画面半高 {c8.IMG_H // 2} px，所以 X 小于 f·H / {c8.IMG_H // 2} = {blind:.2f} m 的地面点落在画面外", 13, INK_2)
    return f


def error_figure():
    rows = c8.error_vs_distance()
    W, H = 920, 520
    f = Figure("fig-8-3-error-vs-distance", W, H,
               title="深度方向的误差随距离平方增长，横向只线性增长",
               subtitle=f"像素噪声 {c8.SIGMA_P:g} px、相机高 {c8.CAM_H} m；线是一阶误差传播的公式，空心点是各 {c8.MC_SAMPLES} 次模拟的标准差",
               evidence="计算 · 针孔模型 · 蒙特卡洛核对",
               alt=("折线图，横轴是距离 1 到 5 米，纵轴是位置误差的标准差，单位厘米。深度方向的曲线按距离平方增长，5 米处约 23 厘米；横向是一条直线，5 米处约 2.8 厘米。"
                    "模拟得到的空心点落在两条线上。两者之比等于距离除以相机高度。"))
    left, top, pw, ph = 96, 120, 700, 300
    P = f.axes(left, top, pw, ph, (0, 5.5), (0, 30), [1, 2, 3, 4, 5], [0, 5, 10, 15, 20, 25, 30],
               xfmt=lambda v: f"{v:g}", yfmt=lambda v: f"{v:g}", xlabel="到杯子的距离 X（米）", ylabel="位置误差的标准差（厘米）")
    ds = [i * 0.05 for i in range(1, 111)]
    f.polyline([P(d, c8.depth_sigma(d) * 100) for d in ds], BLUE, 3)
    f.polyline([P(d, c8.lateral_sigma(d) * 100) for d in ds], GREEN, 3)
    for d, sxf, syf, sxm, sym, _ in rows:
        f.dot(*P(d, sxm * 100), 6, BLUE, hollow=True)
        f.dot(*P(d, sym * 100), 6, GREEN, hollow=True)
    px, py = P(4.4, c8.depth_sigma(4.4) * 100)
    f.text(px - 10, py - 14, "深度（沿视线）：X²·σ / (f·H)", 13, INK, "end")
    px, py = P(4.4, c8.lateral_sigma(4.4) * 100)
    f.text(px, py - 12, "横向：X·σ / f", 13, INK, "end")
    f.text(24, H - 30, f"两者之比 = X / H：X = 3 m、H = {c8.CAM_H} m 时是 5 倍，所以位置的不确定度沿视线拉长，成一个椭圆", 13, INK_2)
    return f


FUSE_PRIOR = (8.0, 0.7)
FUSE_MEAS = (8.5, 0.4)


def fuse(a, b):
    (m1, s1), (m2, s2) = a, b
    k = s1 ** 2 / (s1 ** 2 + s2 ** 2)
    return m1 + k * (m2 - m1), math.sqrt((1 - k) * s1 ** 2), k


def fusion_figure():
    m, sd, k = fuse(FUSE_PRIOR, FUSE_MEAS)
    W, H = 920, 520
    f = Figure("fig-8-4-fusion", W, H,
               title="两条信息按各自的可信度加权：合成后的位置比任何一条都确定",
               subtitle=f"先验 {FUSE_PRIOR[0]:.1f} ± {FUSE_PRIOR[1]:g} m，测量 {FUSE_MEAS[0]:.1f} ± {FUSE_MEAS[1]:g} m；曲线越窄越高，表示越确定",
               evidence="计算 · 正态分布解析式",
               alt=(f"三条钟形曲线。灰色的先验以 8.0 米为中心，很宽；蓝色的测量以 8.5 米为中心，较窄；"
                    f"绿色的合成结果以约 {m:.2f} 米为中心，最窄最高，标准差约 {sd:.2f} 米。合成结果更靠近较准的测量。"))
    left, top, pw, ph = 96, 120, 700, 290
    P = f.axes(left, top, pw, ph, (6.5, 10.0), (0, 1.3), [7, 7.5, 8, 8.5, 9, 9.5], [0, 0.5, 1.0],
               xfmt=lambda v: f"{v:g}", yfmt=lambda v: f"{v:g}", xlabel="杯子的 x 坐标（米）", ylabel="概率密度")
    xs = [6.5 + i * 0.01 for i in range(351)]
    def pdf(x, mu, s):
        return math.exp(-0.5 * ((x - mu) / s) ** 2) / (s * math.sqrt(2 * math.pi))
    for (mu, s_), color in [(FUSE_PRIOR, NEUTRAL), (FUSE_MEAS, BLUE), ((m, sd), GREEN)]:
        f.polyline([P(x, pdf(x, mu, s_)) for x in xs], color, 3)
        px, py = P(mu, pdf(mu, mu, s_))
        f.polyline([(px, py), P(mu, 0)], color, 1.4, "5 4")
    f.series_key(96, H - 52, NEUTRAL, "先验：指令说“在厨房桌上”", width=4)
    f.series_key(380, H - 52, BLUE, "4 m 外的一次测量", width=4)
    f.series_key(600, H - 52, GREEN, f"合成：{m:.2f} ± {sd:.2f} m", width=4)
    f.text(24, H - 22, f"测量的权重 K = 0.7² / (0.7² + 0.4²) ≈ {k:.2f}：谁更准，结果就更靠近谁", 13, INK_2)
    return f


def averaging_figure():
    curves = c8.averaging_curves()
    W, H = 920, 520
    f = Figure("fig-8-5-noise-vs-bias", W, H,
               title="平均能消除噪声，消除不了偏差",
               subtitle=f"在 {c8.AVG_DISTANCE:g} m 处反复测同一个杯子，对 N 次测量取平均；纵轴是平均位置与真实位置的距离，{c8.AVG_SEEDS} 个种子的平均",
               evidence="计算 · 针孔模型 · 蒙特卡洛",
               alt=("折线图，横轴是测量次数 N（对数刻度，1 到 400），纵轴是平均位置的误差，单位厘米。没有偏差时误差从约 3.5 厘米随 N 下降到约 0.2 厘米；"
                    "有 3 厘米偏差时在约 3 厘米处走平；有 9 厘米偏差时在约 9 厘米处走平。一条虚线标出夹爪容差 6 厘米，9 厘米偏差的曲线始终在它上面。"))
    left, top, pw, ph = 96, 120, 700, 280
    hi = math.log10(c8.AVG_COUNTS[-1])
    P = f.axes(left, top, pw, ph, (0, hi), (0, 10), [0, 1, 2, hi], [0, 2, 4, 6, 8, 10],
               xfmt=lambda v: f"{10 ** v:.0f}", yfmt=lambda v: f"{v:g}", xlabel="平均的测量次数 N（对数刻度）", ylabel="平均位置的误差（厘米）")
    tol = bench_tol()
    f.polyline([P(0, tol * 100), P(hi, tol * 100)], INK_3, 1.8, "8 5")
    f.text(P(hi, tol * 100)[0] - 4, P(hi, tol * 100)[1] - 8, f"夹爪容差 {tol * 100:g} cm", 13, INK_2, "end")
    colors = {0.0: BLUE, 0.03: ORANGE, 0.09: VERMILION}
    labels = {0.0: "没有偏差：按 1/√N 下降", 0.03: "偏差 3 cm：停在 3 cm", 0.09: "偏差 9 cm：停在 9 cm"}
    for b, series in curves.items():
        f.polyline([P(math.log10(n), e * 100) for n, e in zip(c8.AVG_COUNTS, series)], colors[b], 3)
    for k, (b, color) in enumerate(colors.items()):
        f.series_key(96 + k * 250, H - 52, color, labels[b], width=4)
    return f


def bench_tol():
    return c8.bench.GRIP_TOL


def load_bench():
    lines = (ROOT / "experiments" / "data" / "ch08_bias_calibration.csv").read_text(encoding="utf-8").strip().split("\n")
    head = lines[0].split(",")
    return [dict(zip(head, ln.split(","))) for ln in lines[1:]]


def bench_figure():
    rows = load_bench()
    W, H = 920, 470
    f = Figure("fig-8-6-bench-bias", W, H,
               title="估计很确定却总是错：偏差超过夹爪容差后，一局都过不去",
               subtitle="台架静态场景，每种设置 200 局；估计的标准差是估计器自己报告的，误差是出手时估计与真实位置的距离",
               evidence="计算 · 第 7 章台架 · 每格 200 局",
               alt=("五种设置的成功率和出手时的估计状态。小偏差组成功率接近，但 6 厘米偏差增加了抓取次数。"
                    "9 厘米偏差没有成功，估计器仍报告约 0.2 厘米标准差，实际误差约 9 厘米。"
                    "在线补偿后成功 196/200，平均抓取 2.1 次。"))
    top, row_h = 130, 52
    cols = [(300, "成功", 150), (500, "平均抓取", 90), (620, "估计报告的标准差", 130), (790, "实际误差", 90)]
    for x, name, _ in cols:
        f.text(x, top - 26, name, 14, INK, bold=True)
    f.back.append(f'<path d="M24,{top - 12} L{W - 24},{top - 12}" stroke="{RULE}" stroke-width="1"/>')
    for i, r in enumerate(rows):
        y = top + i * row_h
        n, ok = int(r["episodes"]), int(r["success"])
        f.text(24, y + 24, r["config"], 14, INK)
        frac = ok / n
        color = BLUE if frac >= 0.9 else VERMILION
        f.body.append(f'<rect x="300" y="{y + 8}" width="120" height="16" rx="3" fill="{PANEL}" stroke="{RULE}" stroke-width="1"/>')
        if frac > 0:
            f.body.append(f'<rect x="300" y="{y + 8}" width="{max(120 * frac, 2):.1f}" height="16" rx="3" fill="{color}"/>')
        f.text(428, y + 21, f"{ok}/{n}", 13, INK)
        f.text(500, y + 21, f"{float(r['mean_grasp_attempts']):.1f} 次", 13, INK)
        f.text(620, y + 21, f"{float(r['mean_std_at_grasp_m']) * 100:.1f} cm", 13, INK)
        err = float(r["mean_error_at_grasp_m"]) * 100
        f.text(790, y + 21, f"{err:.1f} cm", 13, VERMILION if err > bench_tol() * 100 else INK, bold=err > bench_tol() * 100)
        if r["config"].endswith("在线标定"):
            f.text(300, y + 42, "用近距参照估计并补偿位置偏差", 12, INK_2)
    f.text(24, H - 30, f"夹爪容差是 {bench_tol() * 100:g} cm；红色表示实际误差超过容差", 13, INK_2)
    return f


def build(out_dir):
    return [geometry().save(out_dir), error_figure().save(out_dir), fusion_figure().save(out_dir), averaging_figure().save(out_dir), bench_figure().save(out_dir)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
