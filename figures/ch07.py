"""
第 7 章的图：图 7.2 玩具世界与一次运行；图 7.3 拿掉一项能力后的成功率；图 7.4 估计器在杯子被挪走后的误差。
三张都是数据图：调用 experiments/ch07_capability_bench.py 的同一批函数，数字与正文、experiments/data/ch07_capability_ablation.csv 一致。
图 7.2 的世界取种子 WORLD_SEED，同一个种子分别跑“全部具备”和“路径直线不绕障”；图 7.3 读 experiments/data/ch07_capability_ablation.csv（由脚本 --episodes 200 --csv 生成，每格 200 局）；图 7.4 平均 200 个种子。
这是玩具世界里的计算结果，不是任何真实机器人的测量，参数与边界见实验脚本文件头。
"""

import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
from figstyle import Figure, INK, INK_2, INK_3, PANEL, RULE, ROLES, SERIES, WHITE, tint  # noqa: E402
import ch07_capability_bench as bench  # noqa: E402

WORLD_SEED = 2
EPISODES = 200
BLUE, VERMILION, GREEN, ORANGE = SERIES[0], SERIES[1], SERIES[2], SERIES[3]
NEUTRAL = ROLES["neutral"][1]


def world_run():
    W, H = 920, 640
    seed = WORLD_SEED
    full_trace, straight_trace = [], []
    full = bench.run_episode(seed, "静态", {}, full_trace)
    straight = bench.run_episode(seed, "静态", dict(motion="straight"), straight_trace)
    chairs, cup = full["chairs"], full["cup0"]
    assert full["outcome"] == "success" and straight["outcome"] == "collision"

    f = Figure("fig-7-2-toy-world", W, H,
               title="椅子挡在路上：全部具备的机器人绕过去，只走直线的撞上椅子",
               subtitle=f"玩具世界俯视，10 m × 6 m；同一个随机种子（{seed}）分别运行；虚线圈是指令给出的杯子先验范围",
               evidence=f"计算 · 玩具世界 · 种子 {seed}",
               alt=("二维俯视图。机器人从左下角出发，杯垫在左上，杯子在右上的厨房区域，三把椅子散放在中间。"
                    "全部具备的机器人沿绕开椅子的曲线走到杯子旁、抓起后绕行运到杯垫；只走直线的机器人在去杯子的路上撞上椅子，路线在撞点终止。"
                    "最靠近杯子的一把椅子在它背后留下一片看不见杯子的区域。"))
    s, ox, oy = 76.0, 80.0, 104.0

    def P(x, y):
        return ox + x * s, oy + (bench.FLOOR_H - y) * s

    f.back.append(f'<rect x="{ox}" y="{oy}" width="{bench.FLOOR_W * s}" height="{bench.FLOOR_H * s}" rx="6" fill="{PANEL}" stroke="{RULE}" stroke-width="1.5"/>')

    cx, cy = P(*cup)
    c2 = chairs[2]
    u = bench.unit(cup, c2)
    ang = math.atan2(u[1], u[0])
    half = math.asin(bench.CHAIR_R / bench.dist(cup, c2))
    far = 5.0
    wedge = [P(cup[0] + math.cos(ang - half) * bench.dist(cup, c2), cup[1] + math.sin(ang - half) * bench.dist(cup, c2)),
             P(cup[0] + math.cos(ang - half) * far, cup[1] + math.sin(ang - half) * far),
             P(cup[0] + math.cos(ang + half) * far, cup[1] + math.sin(ang + half) * far),
             P(cup[0] + math.cos(ang + half) * bench.dist(cup, c2), cup[1] + math.sin(ang + half) * bench.dist(cup, c2))]
    f.back.append('<path d="M' + " L".join(f"{x:.1f},{y:.1f}" for x, y in wedge) + f' Z" fill="{tint(NEUTRAL, 0.86)}"/>')

    pr = bench.PRIOR_SIGMA * s
    px, py = P(*bench.CUP_PRIOR)
    f.back.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{pr:.1f}" fill="none" stroke="{INK_3}" stroke-width="1.5" stroke-dasharray="6 4"/>')

    for c in chairs:
        x, y = P(*c)
        f.body.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{bench.CHAIR_R * s:.1f}" fill="{tint(NEUTRAL)}" stroke="{NEUTRAL}" stroke-width="2"/>')
    x0, y0 = P(*chairs[2])
    f.text(x0, y0 + 5, "椅子", 13, INK_2, "middle")

    f.polyline([P(*r[1]) for r in straight_trace], VERMILION, 3, "9 6")
    ex, ey = P(*straight_trace[-1][1])
    f.cross(ex, ey, 9, VERMILION)

    approach = [r for r in full_trace if r[5] in ("approach", "grasp")]
    carry = [r for r in full_trace if r[5] in ("carry", "done")]
    f.polyline([P(*r[1]) for r in approach], BLUE, 3.4)
    f.polyline([P(*carry[0][1])] + [P(*r[1]) for r in carry], GREEN, 3.4)

    sx, sy = P(*bench.START)
    f.dot(sx, sy, 8, INK)
    f.text(sx - 2, sy + 28, "出发点", 13, INK, "middle")
    gx, gy = P(*bench.COASTER)
    f.body.append(f'<rect x="{gx - 16:.1f}" y="{gy - 16:.1f}" width="32" height="32" rx="4" fill="{WHITE}" stroke="{INK}" stroke-width="2.5"/>')
    f.text(gx, gy - 24, "杯垫", 13, INK, "middle")
    f.dot(cx, cy, 8, ORANGE)
    f.text(cx + 16, cy - 12, "杯子", 13, INK)
    f.text(px, py - pr - 8, "先验：厨房桌上", 13, INK_2, "middle")

    ky = H - 34
    f.series_key(24, ky, BLUE, "全部具备：接近杯子", width=4)
    f.series_key(214, ky, GREEN, "抓起后运往杯垫", width=4)
    f.series_key(380, ky, VERMILION, "只走直线：撞上椅子", width=4, dash="9 6")
    f.back.append(f'<rect x="570" y="{ky - 14}" width="26" height="16" rx="3" fill="{tint(NEUTRAL, 0.86)}"/>')
    f.text(604, ky + 1, "从这里看不到杯子", 13, INK_2)
    return f


def load_matrix():
    lines = (ROOT / "experiments" / "data" / "ch07_capability_ablation.csv").read_text(encoding="utf-8").strip().split("\n")
    head = lines[0].split(",")
    matrix = {}
    for line in lines[1:]:
        row = dict(zip(head, line.split(",")))
        n = int(row["episodes"])
        counts = {"success": int(row["success"]), "collision": int(row["collision"]), "timeout": int(row["timeout"]),
                  "carried_nothing": int(row["carried_nothing"]), "misplaced": int(row["misplaced"])}
        matrix[(row["config"], row["scenario"])] = dict(n=n, counts=counts, success=counts["success"] / n,
                                                        claimed=int(row["claimed_done"]) / n, attempts=float(row["mean_grasp_attempts"]))
    assert all(m["n"] == EPISODES for m in matrix.values())
    return matrix


ROW_LABELS = {
    "全部具备": "全部具备",
    "估计只看当前一帧": "估计：只看当前一眼",
    "估计不遗忘旧信息": "估计：从不忘旧印象",
    "任务层不检查不重试": "任务：不检查、不重试",
    "路径直线不绕障": "运动规划：走直线",
    "路径只规划一次": "运动规划：段内不重搜",
    "控制没有位置反馈": "控制：不看自己在哪",
}
TRACK_LABELS = {"只看当前一帧": "只看当前一眼", "q = 0": "从不遗忘", "q = 1e-4": "慢慢遗忘", "q = 1e-3": "较快遗忘"}


def matrix_figure():
    matrix = load_matrix()
    names = list(ROW_LABELS)
    W = 920
    row_h, top = 50, 148
    H = top + row_h * len(names) + 56
    f = Figure("fig-7-3-ablation-matrix", W, H,
               title="拿掉一项能力：有的在静态场景就崩，有的要换个场景才露出来",
               subtitle=f"成功率，每格 {EPISODES} 局；条的长度是真正把杯子放到杯垫上的比例，小字是主要失败方式或代价",
               evidence=f"计算 · 玩具世界 · 每格 {EPISODES} 局",
               alt=("全部具备与六种降级在三种场景下的成功率。全部具备完成绝大多数任务，走直线几乎都撞椅子。"
                    "段内不重搜在椅子被挪时大幅退化，从不忘旧印象在杯子被挪时大量超时。"
                    "任务层不检查时，步骤走完率远高于真实成功率；只看当前一眼需要更多抓取；不看自己在哪只有约两成成功。"))
    label_x, col_x0, col_w = 24, 292, 204
    bar_w = 130
    heads = [("静态", "没有变化"), ("椅子被挪", "第 6 s，挪到正前方"), ("杯子被挪", "第 13 s，尝试挪 1.2 m")]
    for j, (a, b) in enumerate(heads):
        x = col_x0 + j * col_w
        f.text(x, top - 38, a, 15, INK, bold=True)
        f.text(x, top - 18, b, 12, INK_2)
    f.back.append(f'<path d="M{label_x},{top - 8} L{W - 24},{top - 8}" stroke="{RULE}" stroke-width="1"/>')
    for i, name in enumerate(names):
        y = top + i * row_h
        if i == 1:
            f.back.append(f'<path d="M{label_x},{y - 4} L{W - 24},{y - 4}" stroke="{RULE}" stroke-width="1"/>')
        f.text(label_x, y + 24, ROW_LABELS[name], 14, INK)
        for j, sc in enumerate(bench.SCENARIOS):
            m = matrix[(name, sc)]
            x = col_x0 + j * col_w
            frac = m["success"]
            color = BLUE if frac >= 0.9 else VERMILION
            f.body.append(f'<rect x="{x}" y="{y + 8}" width="{bar_w}" height="16" rx="3" fill="{PANEL}" stroke="{RULE}" stroke-width="1"/>')
            if frac > 0:
                f.body.append(f'<rect x="{x}" y="{y + 8}" width="{max(bar_w * frac, 2):.1f}" height="16" rx="3" fill="{color}"/>')
            f.text(x + bar_w + 8, y + 21, f"{frac * 100:.0f}%", 13, INK)
            counts = m["counts"]
            tag = ""
            if m["claimed"] - frac >= 0.1:
                tag = f"步骤走完 {m['claimed'] * 100:.0f}%"
            elif m["attempts"] >= 2 and frac >= 0.9:
                tag = f"平均抓取 {m['attempts']:.1f} 次"
            elif frac < 0.9:
                top_fail = max(((k, v) for k, v in counts.items() if k != "success"), key=lambda kv: kv[1])
                tag = f"{bench.OUTCOME_NAMES[top_fail[0]]} {top_fail[1]}/{m['n']}" + (f"，平均抓取 {m['attempts']:.1f} 次" if m["attempts"] >= 5 else "")
            if tag:
                f.text(x, y + 42, tag, 12, INK_2)
    f.body.append(f'<rect x="24" y="{H - 34}" width="26" height="14" rx="3" fill="{BLUE}"/>')
    f.text(58, H - 22, "成功率 ≥ 90%", 13, INK_2)
    f.body.append(f'<rect x="178" y="{H - 34}" width="26" height="14" rx="3" fill="{VERMILION}"/>')
    f.text(212, H - 22, "成功率 < 90%", 13, INK_2)
    return f


def estimator_figure():
    tracks = bench.estimator_tracks(EPISODES)
    W, H = 920, 560
    f = Figure("fig-7-4-estimators", W, H,
               title="杯子静止时多记几次更准，挪动后旧读数反而拖慢了更新",
               subtitle=f"机器人在离杯子 {bench.TRACK_DIST} m 处不动，第 5 s 杯子被挪走 {bench.CUP_JUMP} m；纵轴是估计位置与真实位置的距离，{EPISODES} 个种子的平均",
               evidence=f"计算 · 玩具世界 · {EPISODES} 个种子平均",
               alt=("估计误差随时间变化的折线图。第 5 秒前：只看当前一眼约 0.25 米且不随时间变小；三条累积估计都降到 0.04 到 0.07 米，遗忘越快越高。"
                    "第 5 秒杯子被挪走后，三种累积估计的误差都跳到约 1 米。从不遗忘的估计只缓慢下降，到第 9.9 秒仍约 0.6 米；慢慢遗忘的约 3 秒降到 0.3 米；"
                    "较快遗忘的 3 秒内回到 0.08 米以内；只看当前一眼始终约 0.27 米。"))
    left, top, pw, ph = 96, 130, 700, 300
    steps = bench.TRACK_STEPS
    P = f.axes(left, top, pw, ph, (0, steps / 10), (0, 1.3), [0, 2, 4, 5, 6, 8, 10], [0, 0.25, 0.5, 0.75, 1.0],
               xfmt=lambda v: f"{v:g}", yfmt=lambda v: f"{v:g}", xlabel="时间（秒）", ylabel="估计误差（米）")
    jx, _ = P(bench.TRACK_JUMP_STEP / 10, 0)
    f.back.append(f'<path d="M{jx:.1f},{top} L{jx:.1f},{top + ph}" stroke="{INK_3}" stroke-width="1.5" stroke-dasharray="6 4"/>')
    f.text(jx + 8, top + 16, "杯子被挪走", 13, INK_2)
    colors = {"只看当前一帧": ORANGE, "q = 0": VERMILION, "q = 1e-4": BLUE, "q = 1e-3": GREEN}
    for name, series in tracks.items():
        f.polyline([P(k / 10, v) for k, v in enumerate(series)], colors[name], 3)
    for x, (name, c) in zip([96, 250, 370, 490], colors.items()):
        f.series_key(x, H - 30, c, TRACK_LABELS[name], width=4)
    f.text(24, 100, "遗忘：每过一刻都承认杯子可能动了一点；越不遗忘，越相信过去的观察", 13, INK_2)
    return f


def build(out_dir):
    return [world_run().save(out_dir), matrix_figure().save(out_dir), estimator_figure().save(out_dir)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
