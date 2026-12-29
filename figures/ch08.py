"""
第 8 章的图。计算类：图 8.4 针孔相机的几何；图 8.5 位置误差随距离的变化；图 8.6 两次测量的加权合成；图 8.7 被挡住时把握怎样变松；图 8.8 平均消除噪声、消除不了偏差；图 8.9 台架上的标定偏差。
真机记录类：图 8.11 画面到控制开始的间隔与夹爪反馈滞后的推算；图 8.12 夹爪的指令与反馈。两张都读 experiments/data/ch08_droid_gripper.csv（DROID 公开示范，由 experiments/ch08_droid_clip.py 取出）。
图 8.4 的数字由 experiments/ch08_pixels_to_state.py 的投影函数现算（RoboTwin Large_D435：垂直视场 37°，640 × 480，H = 0.6 m 是本章设定）；图 8.5、8.8 调用同一脚本的蒙特卡洛函数；图 8.9 读 experiments/data/ch08_bias_calibration.csv。
图 8.6、8.7 是解析计算，误差大小为教学设定；图 8.7 的遮挡时段取自真机录像。截帧图 8.1、8.3 由 experiments/ch08_droid_clip.py 生成。
"""

import csv
import math
from statistics import median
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
    f = Figure("fig-8-4-pinhole-geometry", W, H,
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
    f = Figure("fig-8-5-error-vs-distance", W, H,
               title="深度方向的误差随距离平方增长，横向只线性增长",
               subtitle=f"像素噪声 {c8.SIGMA_P:g} px、相机高 {c8.CAM_H} m；线是一阶误差传播的公式，空心点是各 {c8.MC_SAMPLES} 次模拟的标准差",
               evidence="计算 · 针孔模型 · 蒙特卡洛核对",
               alt=("折线图，横轴是距离 2 到 5 米，纵轴是位置误差的标准差，单位厘米。深度方向的曲线按距离平方增长，5 米处约 23 厘米；横向是一条直线，5 米处约 2.8 厘米。"
                    "模拟得到的空心点落在两条线上。两者之比等于距离除以相机高度。"))
    left, top, pw, ph = 96, 120, 700, 300
    P = f.axes(left, top, pw, ph, (1.8, 5.2), (0, 30), [2, 3, 4, 5], [0, 5, 10, 15, 20, 25, 30],
               xfmt=lambda v: f"{v:g}", yfmt=lambda v: f"{v:g}", xlabel="到杯子的距离 X（米）", ylabel="位置误差的标准差（厘米）")
    ds = [i * 0.05 for i in range(40, 101)]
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


FUSE_A = (50.0, 4.0)
FUSE_B = (55.0, 2.0)


def fuse(a, b):
    (m1, s1), (m2, s2) = a, b
    k = s1 ** 2 / (s1 ** 2 + s2 ** 2)
    return m1 + k * (m2 - m1), math.sqrt((1 - k) * s1 ** 2), k


def fusion_figure():
    m, sd, k = fuse(FUSE_A, FUSE_B)
    W, H = 920, 530
    f = Figure("fig-8-6-fusion", W, H,
               title="更准的那台多听一点，合起来比哪一台都准",
               subtitle=f"相机一 {FUSE_A[0]:g} ± {FUSE_A[1]:g} cm，相机二 {FUSE_B[0]:g} ± {FUSE_B[1]:g} cm；曲线越窄越高，表示把握越大",
               evidence="计算 · 正态分布解析式 · 误差为教学设定",
               alt=(f"三条钟形曲线。灰色的相机一以 50 厘米为中心，很宽；蓝色的相机二以 55 厘米为中心，较窄；"
                    f"绿色的合成结果以约 {m:.0f} 厘米为中心，最窄最高，误差约 {sd:.1f} 厘米，更靠近较准的相机二。"))
    left, top, pw, ph = 96, 112, 700, 280
    P = f.axes(left, top, pw, ph, (38, 66), (0, 0.24), [40, 45, 50, 55, 60, 65], [],
               xfmt=lambda v: f"{v:g}", yfmt=lambda v: "", xlabel="杯子沿桌边的位置（厘米）", ylabel="有多大可能在这里")
    xs = [38 + i * 0.1 for i in range(281)]

    def pdf(x, mu, s):
        return math.exp(-0.5 * ((x - mu) / s) ** 2) / (s * math.sqrt(2 * math.pi))
    for (mu, s_), color in [(FUSE_A, NEUTRAL), (FUSE_B, BLUE), ((m, sd), GREEN)]:
        f.polyline([P(x, pdf(x, mu, s_)) for x in xs], color, 3)
        f.polyline([P(mu, pdf(mu, mu, s_)), P(mu, 0)], color, 1.4, "5 4")
    f.series_key(96, H - 62, NEUTRAL, "相机一，离得远", width=4)
    f.series_key(330, H - 62, BLUE, "相机二，离得近", width=4)
    f.series_key(564, H - 62, GREEN, f"合成：{m:.0f} ± {sd:.1f} cm", width=4)
    return f


# 桌边相机一几乎看不见杯子的时段，按录像逐帧目检：第 246 步起，到第 364 步重新露出
OCCLUDED = (249, 296)  # 桌边相机一完全看不见杯子的时段，见 experiments/data/ch08_cup_pixels.csv
SIGMA_SEE, DRIFT = 1.0, 2.4  # 看得见时的误差 1 cm；看不见时方差每秒放宽 2.4 cm²，均为教学设定


def droid():
    with open(ROOT / "experiments" / "data" / "ch08_droid_gripper.csv", encoding="utf-8") as fh:
        return [{k: float(v) for k, v in r.items()} for r in csv.DictReader(fh)]


def occlusion_figure():
    rows = droid()
    t0, t1 = rows[OCCLUDED[0]]["time_s"], rows[OCCLUDED[1]]["time_s"]
    W, H = 920, 470
    grow = lambda t: math.sqrt(SIGMA_SEE ** 2 + DRIFT * (t - t0))  # noqa: E731
    peak = grow(t1)
    after = math.sqrt(1 / (1 / peak ** 2 + 1 / SIGMA_SEE ** 2))
    f = Figure("fig-8-7-occlusion", W, H,
               title="看不见的时候，位置可以预测，把握要放松",
               subtitle=f"遮挡时段取自录像里的桌边相机一（{t0:.1f}–{t1:.1f} 秒）；误差大小是教学设定",
               evidence="计算 · 一维卡尔曼滤波 · 参数为设定",
               alt=(f"误差带随时间变化。挡住前误差约 {SIGMA_SEE:g} 厘米，被挡住的 {t1 - t0:.1f} 秒里误差带逐渐张开到约 {peak:.0f} 厘米；"
                    f"杯子重新露出后，一次测量就把误差带收回到约 {after:.1f} 厘米。"))
    left, top, pw, ph = 96, 112, 760, 262
    P = f.axes(left, top, pw, ph, (14, 30), (-4, 4), [14, 18, 22, 26, 30], [-4, -2, 0, 2, 4],
               xfmt=lambda v: f"{v:g}", yfmt=lambda v: f"{v:g}".replace("-", "−"), xlabel="录像时间（秒）", ylabel="杯子可能偏离估计位置多少（厘米）")
    x0, x1 = P(t0, 0)[0], P(t1, 0)[0]
    f.back.append(f'<rect x="{x0:.1f}" y="{top}" width="{x1 - x0:.1f}" height="{ph}" fill="{PANEL}"/>')
    ts = [t0 + (t1 - t0) * i / 60 for i in range(61)]
    upper = [(14, SIGMA_SEE), (t0, SIGMA_SEE)] + [(t, grow(t)) for t in ts] + [(t1, after), (30, after)]
    pts = [P(t, s) for t, s in upper] + [P(t, -s) for t, s in reversed(upper)]
    f.back.append(f'<path d="M{" L".join(f"{x:.1f},{y:.1f}" for x, y in pts)} Z" fill="{GREEN}" fill-opacity="0.24"/>')
    for sign in (1, -1):
        f.polyline([P(t, sign * s) for t, s in upper], GREEN, 2.4)
    f.polyline([P(14, 0), P(30, 0)], INK_3, 1.4, "5 4")
    f.text((x0 + x1) / 2, top + 24, "杯子被胳膊挡住", 14, INK, "middle", bold=True)
    f.text(P(14.15, 0)[0], P(0, 1.35)[1] - 6, f"看得见：约 {SIGMA_SEE:g} cm", 13, INK_2)
    f.text(x1 - 12, P(0, -3.45)[1], f"最松时：约 {peak:.0f} cm", 13, INK_2, "end")
    f.text(x1 + 10, P(0, 1.35)[1] - 6, "一露面就收紧", 13, INK_2)
    return f


def averaging_figure():
    curves = c8.averaging_curves()
    W, H = 920, 520
    f = Figure("fig-8-8-noise-vs-bias", W, H,
               title="多测几次能磨掉噪声，磨不掉偏差",
               subtitle=f"在 {c8.AVG_DISTANCE:g} m 处反复测同一个杯子，取平均之后，离真实位置还差多远",
               evidence="计算 · 针孔模型 · 蒙特卡洛",
               alt=("折线图，横轴是测量次数 N（对数刻度，1 到 400），纵轴是平均位置的误差，单位厘米。没有偏差时误差从约 3.5 厘米随 N 下降到约 0.2 厘米；"
                    "有 3 厘米偏差时在约 3 厘米处走平；有 9 厘米偏差时在约 9 厘米处走平。一条虚线标出夹爪容差 6 厘米，9 厘米偏差的曲线始终在它上面。"))
    left, top, pw, ph = 96, 120, 700, 280
    hi = math.log10(c8.AVG_COUNTS[-1])
    P = f.axes(left, top, pw, ph, (0, hi), (0, 10), [0, 1, 2, hi], [0, 2, 4, 6, 8, 10],
               xfmt=lambda v: f"{10 ** v:.0f}", yfmt=lambda v: f"{v:g}", xlabel="取平均用了几次测量（对数刻度）", ylabel="离真实位置还差（厘米）")
    tol = bench_tol()
    f.polyline([P(0, tol * 100), P(hi, tol * 100)], INK_3, 1.8, "8 5")
    f.text(P(hi, tol * 100)[0] - 4, P(hi, tol * 100)[1] - 8, f"夹爪容差 {tol * 100:g} cm", 13, INK_2, "end")
    colors = {0.0: BLUE, 0.03: ORANGE, 0.09: VERMILION}
    labels = {0.0: "没有偏差：越测越准", 0.03: "偏差 3 cm：停在 3 cm", 0.09: "偏差 9 cm：停在 9 cm"}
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
    # 九种设置里只画六种：其余三种与相邻行几乎相同，完整结果在 CSV 与网页实验里
    shown = [("无标定偏差", "没有偏"), ("偏差 0.055 m", "5.5 cm"), ("偏差 0.061 m", "6.1 cm"), ("偏差 0.065 m", "6.5 cm"),
             ("偏差 0.09 m", "9 cm"), ("偏差 0.09 m + 在线标定", "9 cm，抓空一次就扣掉")]
    rows = {r["config"]: r for r in load_bench()}
    top, row_h = 142, 48
    W, H = 920, top + row_h * len(shown) + 56
    f = Figure("fig-8-9-bench-bias", W, H,
               title="不管相机偏了多少，程序都说自己很准",
               subtitle=f"玩具世界的静态场景，每种设置 200 局；夹爪最多能容忍 {bench_tol() * 100:g} cm 的误差",
               evidence="计算 · 第 7 章台架 · 每格 200 局",
               alt=("六种设置下程序报告的误差、成功局数和平均抓取次数。报告的误差一直在 0.2 厘米左右。"
                    "偏 5.5 厘米时成功 196/200；偏 6.1 厘米时成功 139/200，平均要抓 11.7 次；偏 6.5 厘米和 9 厘米时一局也没成功。"
                    "偏 9 厘米但用近距参照扣掉偏差后，成功 196/200，平均抓 2.1 次。"))
    for x, name in [(24, "相机偏了多少"), (270, "程序报告的误差"), (450, "成功"), (740, "平均每局抓几次")]:
        f.text(x, top - 26, name, 14, INK, bold=True)
    f.back.append(f'<path d="M24,{top - 12} L{W - 24},{top - 12}" stroke="{RULE}" stroke-width="1"/>')
    for i, (key, label) in enumerate(shown):
        r, y = rows[key], top + i * row_h
        n, ok = int(r["episodes"]), int(r["success"])
        f.text(24, y + 21, label, 14, INK)
        f.text(270, y + 21, f"约 {float(r['mean_std_at_grasp_m']) * 100 + 1e-9:.1f} cm", 14, INK)
        f.body.append(f'<rect x="450" y="{y + 8}" width="160" height="16" rx="3" fill="{PANEL}" stroke="{RULE}" stroke-width="1"/>')
        if ok:
            f.body.append(f'<rect x="450" y="{y + 8}" width="{160 * ok / n:.1f}" height="16" rx="3" fill="{BLUE}"/>')
        f.text(622, y + 21, f"{ok}/{n}", 14, INK if ok else VERMILION, bold=not ok)
        f.text(740, y + 21, f"{float(r['mean_grasp_attempts']):.1f} 次", 14, INK)
    return f


def closings(rows, key, level=0.05):
    """读数从低于 level 升到高于 level 的时刻，即开始合拢。"""
    return [rows[i + 1]["time_s"] for i in range(len(rows) - 1) if rows[i][key] < level <= rows[i + 1][key]]


def age_figure():
    rows = droid()
    got, control = median([r["image_received_ms"] for r in rows]), median([r["image_age_ms"] for r in rows])
    lags = [b - a for a, b in zip(closings(rows, "command"), closings(rows, "measured"))]
    finger = 1000 * sum(lags) / len(lags)
    W, H = 920, 300
    f = Figure("fig-8-11-image-age", W, H,
               title=f"控制开始时，画面已经旧了约 {control / 1000:.2f} 秒",
               subtitle="从估计拍摄时刻算起。前两项取全程中位数，最后一段借用两次合爪的平均反馈滞后",
               evidence="DROID 一局记录与推算",
               alt=(f"从估计拍摄时刻算起，{got:.0f} 毫秒收到画面，{control:.0f} 毫秒开始控制。"
                    f"再加上 {finger:.0f} 毫秒反馈滞后，推算为 {control + finger:.0f} 毫秒，未测闭合时刻。"))
    left, right, y = 60, 800, 170
    x = lambda ms: left + (right - left) * ms / 340  # noqa: E731
    stops = [(0, "估计拍摄", "0"), (got, "收到画面", f"{got:.0f}"), (control, "控制开始", f"{control:.0f}"),
             (control + finger, "反馈变化（推算）", f"约 {control + finger:.0f}")]
    spans = [(0, control, VERMILION, "此时画面有多旧"), (control, control + finger, NEUTRAL, f"反馈滞后约 {finger:.0f} 毫秒，手指还未合拢")]
    for a, b, color, label in spans:
        f.body.append(f'<rect x="{x(a):.1f}" y="{y - 9}" width="{x(b) - x(a):.1f}" height="18" fill="{color}" fill-opacity="0.45"/>')
        f.text((x(a) + x(b)) / 2, y - 26, label, 14, INK, "middle")
    for ms, label, num in stops:
        f.polyline([(x(ms), y - 16), (x(ms), y + 16)], INK, 2.4)
        f.text(x(ms), y + 40, label, 14, INK, "middle", bold=True)
        f.text(x(ms), y + 60, f"{num} ms", 13, INK_2, "middle")
    return f


def gripper_figure():
    rows = [r for r in droid() if 9 <= r["time_s"] <= 17]
    W, H = 920, 500
    first = max((r for r in rows if r["time_s"] < 12), key=lambda r: r["measured"])
    held = median([r["measured"] for r in rows if r["time_s"] > 14.5])
    lift = next(r["time_s"] for r in rows if r["time_s"] > 13.5 and r["hand_height_m"] > 0.20)
    f = Figure("fig-8-12-gripper", W, H,
               title="两次都合到九成多，只有一次拿住了",
               subtitle="夹爪合拢程度，0 是全开，1 是合到底；指令是要它合到哪，反馈是它实际合到哪",
               evidence="实测 · DROID 1.0.1 真机记录，一局",
               alt=(f"两条曲线。指令先合拢再松开，反馈晚约 0.2 秒跟上，第一次最高 {first['measured']:.2f}；"
                    f"随后指令再次合拢，反馈停在 {held:.2f}，手随后抬起。"))
    left, top, pw, ph = 96, 112, 760, 280
    P = f.axes(left, top, pw, ph, (9, 17), (0, 1.1), [9, 11, 13, 15, 17], [0, 0.5, 1.0],
               xfmt=lambda v: f"{v:g}", yfmt=lambda v: f"{v:g}", xlabel="录像时间（秒）", ylabel="合拢程度")
    x0 = P(lift, 0)[0]
    f.back.append(f'<rect x="{x0:.1f}" y="{top}" width="{left + pw - x0:.1f}" height="{ph}" fill="{PANEL}"/>')
    f.text(x0 + 10, top + ph - 14, "手抬起，杯子跟着离开桌面", 13, INK_2)
    f.polyline([P(r["time_s"], r["command"]) for r in rows], ORANGE, 2.6, "7 5")
    f.polyline([P(r["time_s"], r["measured"]) for r in rows], BLUE, 3.2)
    px, py = P(first["time_s"], first["measured"])
    f.dot(px, py, 6, BLUE)
    f.text(px + 12, py - 2, f"第一次：{first['measured']:.2f}，随后松开", 13, INK)
    px, py = P(14.9, held)
    f.dot(px, py, 6, BLUE)
    f.text(px, py + 26, f"第二次：{held:.2f}，提起", 13, INK, "middle")
    f.series_key(96, H - 34, ORANGE, "指令", width=3, dash="7 5")
    f.series_key(240, H - 34, BLUE, "反馈（实测）", width=4)
    return f


def build(out_dir):
    figs = (geometry, error_figure, fusion_figure, occlusion_figure, averaging_figure, bench_figure, age_figure, gripper_figure)
    return [fig().save(out_dir) for fig in figs]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
