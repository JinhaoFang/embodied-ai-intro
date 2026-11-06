"""
第 4 章补充图：图 4.2 两种验证集切法；图 4.5 误差累积与 DAgger；图 4.6 同一输入两种标签取平均；
图 4.7 ACT 的动作块与时间集成；图 4.8 扩散策略的去噪与两种做法。
数据图（4.2、4.6）直接读 experiments/data/ch04_place_empty_cup_15950-15959.csv，误差调用 experiments/ch04_demo_to_samples.py
里的同一个函数，所以数字与正文第 2.4 节一致；4.5、4.7、4.8 是机制示意，不含实测数字，块长 k = 6、权重指数 m = 0.5 为示意取值。
依据：Ross 等 2010/2011（误差累积、DAgger）；Zhao 等 2023 ACT 的 IV-A 节（动作块、时间集成权重 exp(−m·i)，最早的动作权重最大）；
Chi 等 2023 扩散策略的第 2 节与 4.1 节（从高斯噪声去噪、多种做法、预测 T_p 步再重新规划）。核验记录见 docs/resources.md R28、R29。
"""

import math
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
from figstyle import (Figure, INK, INK_2, INK_3, PANEL, RULE, ROLES, SERIES, WHITE, tint)  # noqa: E402
import ch04_demo_to_samples as d4  # noqa: E402

BLUE, VERMILION, GREEN, ORANGE = SERIES[0], SERIES[1], SERIES[2], SERIES[3]


def rect(f, x, y, w, h, fill, stroke=None, sw=1.2, rx=3, layer="body", dash=None):
    s = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
    d = f' stroke-dasharray="{dash}"' if dash else ""
    getattr(f, layer).append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}"{s}{d}/>')


def split_frames():
    episodes, names = d4.load(d4.DATA)
    rows = [(ep, f[1], f[2]) for ep, frames in episodes.items() for f in frames]
    rng = random.Random(0)
    order = list(range(len(rows)))
    rng.shuffle(order)
    val_ids = set(order[:math.ceil(0.2 * len(rows))])
    holdout = d4.VAL_EPISODES
    err_frame = d4.nearest_copy_error([(r[1], r[2]) for i, r in enumerate(rows) if i not in val_ids],
                                      [(r[1], r[2]) for i, r in enumerate(rows) if i in val_ids])
    err_episode = d4.nearest_copy_error([(r[1], r[2]) for r in rows if r[0] not in holdout],
                                        [(r[1], r[2]) for r in rows if r[0] in holdout])
    W, H = 920, 500
    f = Figure("fig-4-2-split-frames-vs-episodes", W, H,
               title="两种留出方式：随机留出 20% 的帧，或整整两局",
               subtitle=f"10 局示范共 {len(rows)} 帧；每一行是一局，格子是帧；用同一个“抄最近邻”的笨策略算验证误差",
               evidence="计算 · ch04 脚本，离线，种子 0",
               alt=("两个并排的面板，每个面板有 10 行，每行代表一局示范、由许多帧组成。左面板随机挑出约 20% 的帧作验证，"
                    "散布在每一局里；右面板把第 15958、15959 两局整局作验证。左面板验证误差 "
                    f"{err_frame:.4f}，右面板 {err_episode:.4f}。"))
    scale = 1.72
    panels = [(70, "① 按帧随机切", "每局里随机挑出一些帧做验证"),
              (518, "② 按局切", f"整局留出：第 {holdout[0]}、{holdout[1]} 局")]
    ep_ids = list(episodes)
    position = {}
    for i, (ep, _, _) in enumerate(rows):
        position[i] = ep
    index_of = {}
    cursor = 0
    for ep, frames in episodes.items():
        index_of[ep] = (cursor, len(frames))
        cursor += len(frames)
    top, rh, gap = 142, 20, 5
    for px, head, sub in panels:
        f.text(px - 46, 112, head, 16, bold=True)
        f.text(px - 46, 130, sub, 13, INK_2)
        for r, ep in enumerate(ep_ids):
            y = top + r * (rh + gap)
            start, n = index_of[ep]
            f.text(px - 8, y + 15, str(ep), 12, INK_2, anchor="end")
            rect(f, px, y, n * scale, rh, RULE, rx=2)
            if px == panels[0][0]:
                run = None
                for k in range(n + 1):
                    inside = k < n and (start + k) in val_ids
                    if inside and run is None:
                        run = k
                    if not inside and run is not None:
                        rect(f, px + run * scale, y, (k - run) * scale, rh, BLUE, rx=0, layer="front")
                        run = None
            elif ep in holdout:
                rect(f, px, y, n * scale, rh, BLUE, rx=2, layer="front")
    yb = top + 10 * (rh + gap) + 34
    f.text(24, yb, f"验证误差 {err_frame:.4f}", 20, bold=True)
    f.text(472, yb, f"验证误差 {err_episode:.4f}", 20, bold=True)
    f.text(24, yb + 22, f"训练 {len(rows) - len(val_ids)} 帧，验证 {len(val_ids)} 帧", 13, INK_2)
    f.text(472, yb + 22, "训练 1407 帧，验证 334 帧", 13, INK_2)
    ly = H - 24
    rect(f, 24, ly - 11, 26, 14, RULE, rx=3, layer="front")
    f.text(56, ly + 1, "训练", 13, INK_2)
    rect(f, 104, ly - 11, 26, 14, BLUE, rx=3, layer="front")
    f.text(136, ly + 1, "验证", 13, INK_2)
    return f


def drift_and_dagger():
    W, H = 920, 490
    f = Figure("fig-4-5-drift-and-dagger", W, H,
               title="训练时只见过专家走过的状态，走偏之后就没有数据可学",
               subtitle="示意图：状态简化成平面上的一点；紫色带是训练数据覆盖的范围",
               evidence="归纳 · 依据 Ross 等 2010、2011，示意非实测",
               alt=("两个面板。左面板只用专家数据训练：专家轨迹穿过紫色的数据覆盖带，策略起初贴着专家，"
                    "一次小偏差后逐渐走出覆盖带，进入没有训练样本的区域，朱红色表示。右面板用 DAgger："
                    "让策略自己走，请专家给走偏后的状态标注纠正方向，紫色覆盖带延伸到策略走过的地方。"))
    half = 28

    def expert(u, x0):
        return x0 + 36 + 360 * u, 292 - 112 * u + 16 * math.sin(2 * math.pi * u)

    def learner(u, x0):
        ex, ey = expert(u, x0)
        dev = 0.0 if u < 0.1 else 128 * (u - 0.1) ** 2 / 0.81
        return ex, ey + dev, dev

    for x0, head, dagger in [(24, "① 只用专家数据训练", False), (472, "② DAgger：补上走偏后的状态", True)]:
        f.text(x0 + 8, 108, head, 16, bold=True)
        us = [i / 60 for i in range(61)]
        band = " ".join(f"{expert(u, x0)[0]:.1f},{expert(u, x0)[1]:.1f}" for u in us)
        f.back.append(f'<polyline points="{band}" fill="none" stroke="{tint(ROLES["data"][1])}" stroke-width="{2 * half}" '
                      f'stroke-linecap="round" stroke-linejoin="round"/>')
        if dagger:
            us2 = [0.42 + i * 0.58 / 40 for i in range(41)]
            band2 = " ".join(f"{learner(u, x0)[0]:.1f},{learner(u, x0)[1]:.1f}" for u in us2)
            f.back.append(f'<polyline points="{band2}" fill="none" stroke="{tint(ROLES["data"][1])}" stroke-width="{2 * half - 6}" '
                          f'stroke-linecap="round" stroke-linejoin="round"/>')
        f.polyline([expert(u, x0) for u in us], INK_3, 1.8, dash="6 5")
        inside, outside = [], []
        for u in us:
            x, y, dev = learner(u, x0)
            (inside if dev <= half - 2 else outside).append((x, y))
        f.polyline(inside, ROLES["policy"][1], 3)
        if dagger:
            f.polyline(inside[-1:] + outside, ROLES["policy"][1], 3)
            for u in (0.62, 0.74, 0.86, 0.98):
                x, y, _ = learner(u, x0)
                f.dot(x, y, 4.5, ROLES["data"][1])
            for u in (0.7, 0.86, 0.99):
                x, y, _ = learner(u, x0)
                ex, ey = expert(u, x0)
                f.arrow([(x, y - 8), (x, y - 40)], kind="rule")
        else:
            joint = outside[0] if outside else learner(0.55, x0)[:2]
            f.polyline([inside[-1]] + outside, ROLES["fail"][1], 3)
            end = outside[-1]
            f.cross(end[0] + 10, end[1], 6)
            f.marker(*(learner(0.14, x0)[0], learner(0.14, x0)[1] + 26), 1)
            f.marker(joint[0], joint[1] + 26, 2)
            f.marker(end[0] - 24, end[1] + 28, 3)
        f.text(expert(0.0, x0)[0], expert(0.0, x0)[1] + 52, "专家轨迹（虚线）", 13, INK_2)
    f.text(24, 392, "① 第一步只偏了一点点", 13, INK_2)
    f.text(24, 412, "② 偏差让策略离开专家走过的范围", 13, INK_2)
    f.text(24, 432, "③ 这里没有训练样本，更容易再出错，越偏越远", 13, INK_2)
    f.text(472, 392, "紫点：专家在策略走到的状态上补的标注，", 13, INK_2)
    f.text(472, 412, "箭头指向该往哪走", 13, INK_2)
    f.text(472, 432, "代价：专家要能随时给任意状态标注", 13, INK_2)
    f.legend([("role", "data", "训练数据覆盖的状态"), ("role", "policy", "学出来的策略走过的路"),
              ("role", "fail", "覆盖之外")], y=H - 22)
    return f


def average_trap():
    episodes, names = d4.load(d4.DATA)
    li, ri = names.index("left_gripper"), names.index("right_gripper")
    pts = {}
    for ep, frames in episodes.items():
        arm = d4.used_arms(frames, names)[0]
        a = frames[1][2]
        pts.setdefault(arm, []).append((a[li], a[ri]))
    right = pts["right"][0]
    left = pts["left"][0]
    n_r, n_l = len(pts["right"]), len(pts["left"])
    allp = pts["right"] + pts["left"]
    mean = (sum(p[0] for p in allp) / len(allp), sum(p[1] for p in allp) / len(allp))
    W, H = 920, 470
    f = Figure("fig-4-6-average-trap", W, H,
               title="同一个输入对应两种动作标签，取平均的输出哪一种都不是",
               subtitle="10 局的第 1 帧：机器人状态完全相同；每个点是这一帧的夹爪动作（坐标轴只放大到 0.955–1.01）",
               evidence="计算 · 第 15950–15959 局，数据集 lerobot/robotwin_unified",
               alt=(f"散点图，横轴左夹爪动作、纵轴右夹爪动作。{n_r} 局右手局落在（{right[0]:.2f}，{right[1]:.2f}），"
                    f"{n_l} 局左手局落在（{left[0]:.2f}，{left[1]:.2f}），均方误差训练得到的平均输出落在"
                    f"（{mean[0]:.3f}，{mean[1]:.3f}），在两类标签之间，两者都不是。"))
    P = f.axes(110, 104, 380, 270, (0.955, 1.01), (0.955, 1.01), [0.96, 0.97, 0.98, 0.99, 1.0], [0.96, 0.97, 0.98, 0.99, 1.0],
               xfmt=lambda v: f"{v:.2f}", yfmt=lambda v: f"{v:.2f}",
               xlabel="左夹爪的动作值（1 = 全开）", ylabel="右夹爪的动作值（1 = 全开）")
    pr, pl, pm = P(*right), P(*left), P(*mean)
    f.polyline([pl, pr], INK_3, 1.4, dash="5 4")
    f.dot(pr[0], pr[1], 12, BLUE)
    f.dot(pl[0], pl[1], 10, ORANGE)
    f.dot(pm[0], pm[1], 9, INK, hollow=True)
    f.text(pr[0], pr[1] + 5, str(n_r), 13, WHITE, anchor="middle", bold=True)
    f.text(pl[0], pl[1] + 5, str(n_l), 13, INK, anchor="middle", bold=True)
    f.note(560, 140, f"左手局 {n_l} 个：左夹爪先合拢一点点", to=(pl[0] + 10, pl[1]), avail=330)
    f.note(560, 236, f"取平均的输出（{mean[0]:.3f}，{mean[1]:.3f}）：", to=(pm[0] + 9, pm[1]), avail=330)
    f.text(560, 258, "两只夹爪都合拢一点点，哪个标签都不是", 13, INK_2, avail=330)
    f.note(560, 340, f"右手局 {n_r} 个：右夹爪先合拢一点点", to=(pr[0] + 12, pr[1]), avail=330)
    return f


def act_chunking():
    W, H = 920, 600
    f = Figure("fig-4-7-act-chunking", W, H,
               title="ACT 每一步都预测一整块动作，同一时刻的多个预测加权平均",
               subtitle="示意：块长 k = 6；论文真机取 k = 90。第一排每 k 步取一块，第二排每步取一块并做时间集成",
               evidence="归纳 · 依据 ACT 论文 IV-A 节，数值为示意",
               alt=("两排时间轴。第一排每 6 步预测一块动作，三个块首尾相接，块与块交接处执行的动作会跳变。"
                    "第二排每一步都预测一个新块，块之间错开一步重叠；在第 8 步这个时刻有四个块各给出一个动作，"
                    "最早预测的块权重最大，权重按指数递减，加权平均后执行，动作平滑。"))
    x0, st = 150, 36

    def X(t):
        return x0 + st * t

    f.text(24, 104, "① 每 k 步才预测一块：块与块交接的地方，动作会突然跳变", 15, bold=True)
    labels = ["第 1 块", "第 2 块", "第 3 块"]
    for i in range(3):
        rect(f, X(6 * i) + 2, 120, 6 * st - 4, 24, tint(ROLES["policy"][1]), ROLES["policy"][1], 1.5, 5)
        f.text(X(6 * i) + 3 * st, 137, labels[i], 13, INK, anchor="middle")
    curve_top, curve_h = 160, 62
    ends = [(0.15, 0.45), (0.66, 0.84), (0.52, 0.78)]
    for i, (a, b) in enumerate(ends):
        pts = []
        for k in range(0, 61):
            u = k / 60
            v = a + (b - a) * (3 * u * u - 2 * u ** 3)
            pts.append((X(6 * i) + 6 * st * u, curve_top + curve_h * (1 - v)))
        f.polyline(pts, BLUE, 2.8)
    for i in (1, 2):
        xb = X(6 * i)
        f.polyline([(xb, curve_top + 4), (xb, curve_top + curve_h - 2)], ROLES["fail"][1], 2.2, dash="4 3")
        f.text(xb, curve_top - 4, "跳变", 13, ROLES["fail"][1], anchor="middle", bold=True)
    f.text(24, curve_top + 34, "执行的动作", 13, INK_2)

    f.text(24, 256, "② 每一步都预测一块：同一个时刻有多个预测，加权平均后再执行", 15, bold=True)
    weights = [math.exp(-0.5 * i) for i in range(4)]
    y_bar, bh, bg = 308, 22, 5
    for j in range(4):
        s = 3 + j
        y = y_bar + j * (bh + bg)
        rect(f, X(s) + 1, y, 6 * st - 2, bh, tint(ROLES["policy"][1]), ROLES["policy"][1], 1.3, 4)
        f.text(x0 - 10, y + 16, f"第 {s} 步预测的块", 13, INK_2, anchor="end")
    col = 8
    for j in range(4):
        y = y_bar + j * (bh + bg)
        rect(f, X(col) + 1, y, st - 2, bh, tint(ROLES["truth"][1]), ROLES["truth"][1], 1.5, 4, layer="front")
        f.text(X(col) + st / 2, y + 16, f"{weights[j]:.2f}", 13, INK, anchor="middle", bold=True)
    f.text(X(col) + st / 2, y_bar - 10, "第 8 步", 13, INK, anchor="middle", bold=True)
    yb = y_bar + 4 * (bh + bg) + 26
    f.text(24, yb, "第 8 步这一刻有 4 个块各给出一个动作，权重 wᵢ = exp(−m·i)：i = 0 是最早预测的块，权重最大（图中 m = 0.5）", 13, INK_2,
           avail=872)
    cy_top, ch_h = yb + 26, 44
    pts = []
    for k in range(0, 109):
        t = 18 * k / 108
        u = t / 18
        v = 0.15 + 0.7 * (3 * u * u - 2 * u ** 3)
        pts.append((X(t), cy_top + ch_h * (1 - v)))
    f.polyline(pts, BLUE, 2.8)
    f.text(24, cy_top + 28, "执行的动作", 13, INK_2)
    f.text(X(18) + 12, cy_top + 28, "平滑", 13, INK_2)
    ty = cy_top + ch_h + 30
    for t in range(0, 19, 3):
        f.text(X(t), ty, str(t), 12, INK_2, anchor="middle")
    f.text(X(0) - 10, ty, "时间步", 12, INK_2, anchor="end")
    return f


def diffusion_modes():
    W, H = 920, 520
    f = Figure("fig-4-8-diffusion-denoise-modes", W, H,
               title="扩散策略从随机动作出发反复去噪，每次落在某一种做法上，不会取平均",
               subtitle="左：同一串动作在去噪过程中的三个阶段；右：以绕过障碍为例，两种示范都对时取平均与去噪生成的区别",
               evidence="归纳 · 依据扩散策略论文第 2、4.1 节，示意非实测",
               alt=("左面板：三个小图依次表示一串动作，从完全随机，经过若干步去噪，到平滑、像示范的动作序列。"
                    "右面板：从起点到终点绕过中间的障碍，示范里左绕和右绕两种都有；对两种做法取平均得到直直撞向障碍的路线，"
                    "朱红虚线；扩散策略每次生成落在左绕或右绕其中一条。"))
    f.text(24, 108, "① 从随机动作出发，每一步都参考当前观测去噪", 15, bold=True)
    rng = random.Random(7)
    n = 16
    final = [0.08 + 0.84 * (3 * (i / (n - 1)) ** 2 - 2 * (i / (n - 1)) ** 3) for i in range(n)]
    noisy = [rng.random() for _ in range(n)]
    mid = [0.55 * a + 0.45 * b for a, b in zip(noisy, final)]
    mid = [m + rng.uniform(-0.04, 0.04) for m in mid]
    series = [noisy, mid, final]
    names = ["纯随机", "去噪若干步", "去噪完成"]
    pw, ph, gap = 128, 120, 26
    for k in range(3):
        px = 24 + k * (pw + gap)
        rect(f, px, 134, pw, ph, WHITE, RULE, 1.4, 6)
        pts = [(px + 10 + i * (pw - 20) / (n - 1), 134 + 10 + (ph - 20) * (1 - v)) for i, v in enumerate(series[k])]
        f.polyline(pts, BLUE if k == 2 else INK_2, 2.4 if k == 2 else 1.8)
        f.text(px + pw / 2, 134 + ph + 20, names[k], 13, INK, anchor="middle", bold=(k == 2))
        if k < 2:
            f.arrow([(px + pw + 2, 134 + ph / 2), (px + pw + gap - 2, 134 + ph / 2)])
    f.text(24, 316, "每个小图是接下来一串动作的取值，横向是预测的先后", 13, INK_2, avail=430)
    f.text(24, 340, "训练时：给示范里真实的动作序列加噪，让网络猜出加了什么噪声", 13, INK_2, avail=430)
    f.text(24, 362, "使用时：去噪 K 次后执行前几步，再看新画面重新生成", 13, INK_2, avail=430)
    f.text(24, 384, "论文真机用 10 步去噪，在一块 RTX 3080 上约 0.1 秒", 13, INK_2, avail=430)

    f.text(484, 108, "② 两种做法都对时，取平均与去噪生成不同", 15, bold=True)
    bx, by, bw, bh = 650, 238, 76, 76
    rect(f, bx, by, bw, bh, PANEL, INK_3, 1.5, 6)
    f.text(bx + bw / 2, by + bh / 2 + 22, "障碍", 14, INK_2, anchor="middle", halo=True)
    sx, sy, gx, gy = 688, 408, 688, 140
    left = f"M{sx},{sy} C 560,{sy - 40} 560,{gy + 40} {gx},{gy}"
    right = f"M{sx},{sy} C 816,{sy - 40} 816,{gy + 40} {gx},{gy}"
    for path in (left, right):
        f.body.append(f'<path d="{path}" fill="none" stroke="{BLUE}" stroke-width="3" stroke-linecap="round"/>')
    f.arrow([(sx, sy), (gx, by + bh + 2)], kind="fail", head=False, width=2.4)
    f.body.append(f'<path d="M{sx},{sy} L{gx},{gy}" fill="none" stroke="{ROLES["fail"][1]}" stroke-width="2.4" stroke-dasharray="6 5"/>')
    f.cross(bx + bw / 2, by + bh / 2 - 12, 7)
    f.dot(sx, sy, 7, INK)
    f.dot(gx, gy, 7, INK, hollow=True)
    f.text(sx + 14, sy + 5, "起点", 13, INK_2, halo=True)
    f.text(gx + 14, gy + 5, "终点", 13, INK_2, halo=True)
    f.text(560, 258, "示范：左绕", 13, BLUE, anchor="end", bold=True)
    f.text(816, 258, "示范：右绕", 13, BLUE, bold=True)
    f.text(bx + bw / 2, by + bh + 28, "取平均：直直撞向障碍", 13, ROLES["fail"][1], anchor="middle", bold=True, halo=True)
    f.text(484, 438, "扩散策略每次从不同的随机起点去噪，会落在左绕或右绕其中一条", 13, INK_2, avail=412)
    f.text(484, 460, "论文用推 T 形积木做这个对比：两种绕法都学会，每局只坚持一种", 13, INK_2, avail=412)
    return f


def build(out_dir):
    return [split_frames().save(out_dir), drift_and_dagger().save(out_dir), average_trap().save(out_dir),
            act_chunking().save(out_dir), diffusion_modes().save(out_dir)]


if __name__ == "__main__":
    for p in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(p)
