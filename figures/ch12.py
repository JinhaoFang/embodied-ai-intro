"""第 12 章图 12.3–12.7。单章重画用 python3 -IB figures/ch12.py [输出目录]。
图 12.1 与 12.8 是第三方录像截帧、论文图片拼图，来源和重排方法见配图登记表。
"""
import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "tools"), str(ROOT / "experiments")]
from figstyle import Figure, CUP, CUP_SHADE, WORLD, INK, INK_2, INK_3, WHITE, RULE  # noqa: E402
import ch12_imitation as sim  # noqa: E402
import ch12_recovery as rec  # noqa: E402
import ch12_pusht as push  # noqa: E402


def circle(f, pos, r, fill, stroke="none", width=1.5, layer="body"):
    x, y = pos
    getattr(f, layer).append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{fill}" '
                             f'stroke="{stroke}" stroke-width="{width}"/>')


def bar(f, x, y, w, h, color):
    f.body.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="2" fill="{color}"/>')


def projection(x0, y0, scale):
    return lambda p: (x0 + p[0] * scale, y0 - p[1] * scale)


def field(f, point, scale, demos):
    circle(f, point(sim.OBST), sim.OBST_R * scale, WORLD[0], WORLD[1])
    circle(f, point(sim.GOAL), sim.GOAL_TOL * scale, "none", WORLD[4], 1.8)
    f.text(*point((5, -.08)), "障碍", 13, INK_2, "middle")
    for t in demos:
        for p, _ in t:
            circle(f, point(p), 1.35, WORLD[2])


def neighbor():
    demos = sim.collect_demos()
    policy = sim.NearestPolicy(demos)
    code, path = rec.play(3, policy)
    t = next(j for j, p in enumerate(path) if p[0] > sim.GOAL[0] + sim.GOAL_TOL)
    pos = path[t]
    q, a, _, _ = policy.nearest(pos)[0]
    assert t == 50 and code == 0
    f = Figure("fig-12-3-neighbor", 900, 466,
               title="走过终点以后，最近的示范还在教它往右",
               subtitle="灰点是 20 局示范，实线是模仿者到第 50 步走过的路，虚线是它此后走的路。",
               alt="种子 3 的机器人从终点下方错过了小圈，越过右缘后最近的示范仍在圈左边，箭头指向右上。它继续往右，走满 80 步超时。",
               evidence="计算 · 点机器人 · 种子 3")
    scale = 43
    P = projection(79, 179, scale)
    field(f, P, scale, demos)
    f.polyline([P(p) for p in path[:t + 1]], WORLD[4], 2.8)
    f.polyline([P(p) for p in path[t:]], WORLD[3], 2.2, "5 5")
    for p in (path[0], path[t], path[-1]):
        circle(f, P(p), 6, CUP if p == pos else WHITE, INK, 1.8)
    for pt, label in [((0, .5), "起点"), ((10, .7), "终点圈"), ((16.4, .7), "80 步 · 超时")]:
        f.text(*P(pt), label, 14, INK, "middle", bold=True)
    f.text(*P((11.5, -1.6)), "第 50 步", 14, INK, "middle", bold=True)
    f.polyline([(24, 300), (876, 300)], RULE, 1)
    f.text(25, 335, "放大终点附近", 15, INK, bold=True)
    f.text(25, 366, "箭头只表示指令方向。", 13, INK_2)
    f.text(25, 390, "实际位移还受执行误差影响。", 13, INK_2)
    Z = projection(455 - 10 * 105, 364, 105)
    circle(f, Z(sim.GOAL), sim.GOAL_TOL * 105, "none", WORLD[3])
    f.text(*Z((10.06, .15)), "终点", 13, INK_2, "middle")
    f.polyline([Z(q), Z(pos)], WORLD[2], 1.3, "3 4")
    for p, fill in [(q, WORLD[2]), (pos, CUP)]:
        x, y = Z(p)
        f.arrow([(x, y), (x + a[0] * 42, y - a[1] * 42)], width=2.5, kind="focus")
        circle(f, (x, y), 6, fill, INK)
    f.text(396, 390, "最近的示范", 14, INK, "end")
    f.text(564, 432, "现在的位置", 14, INK, bold=True)
    f.text(618, 350, "借用的示范位置", 14, INK_2)
    f.text(618, 375, f"横坐标 {q[0]:.2f} m", 15, INK, bold=True)
    f.text(618, 403, f"模仿者已走到 {pos[0]:.2f} m", 14, INK_2)
    return f


def recovery():
    with (rec.DATA / "ch12_recovery.csv").open(encoding="utf-8") as fp:
        rows = [r for r in csv.DictReader(fp) if int(r["seed"]) <= 200]
    partial = [r for r in rows if int(r["restart_step"]) >= 0]
    f = Figure("fig-12-4-recovery", 900, 369,
               title="从起点一样能走到，走过头却未必回得来",
               subtitle="同一批 200 个开局。右栏只取原策略超时的 22 局，在越过终点圈的同一位置换上新策略。",
               alt="两种补标后，从起点出发分别成功 196 和 197 局。让它们从原策略超时的 22 局中途续跑，分别只救回 1 局和救回全部 22 局。",
               evidence="计算 · 点机器人 · 种子 1–200")
    for x, label in [(25, "新增的标注位置"), (212, "从起点走 · 成功局数"), (563, "越过终点圈再走 · 救回局数")]:
        f.text(x, 108, label, 15, INK, bold=True)
    f.polyline([(24, 120), (873, 120)], RULE, 1)
    for i, (key, label) in enumerate([("base", "原策略，未补标"), ("expert", "专家自己走的 80 个"),
                                      ("learner", "模仿者走的 80 个"), ("replace", "把其中 6 个换回去")]):
        y = 148 + i * 49
        f.text(25, y + 5, label, 14, INK, bold=(i == 2))
        w = sum(int(r[key]) == 1 for r in rows)
        z = sum(int(r["restart_" + key]) == 1 for r in partial)
        bar(f, 212, y - 6, 225, 12, WORLD[0])
        bar(f, 212, y - 6, 225 * w / len(rows), 12, WORLD[3])
        f.text(450, y + 5, f"{w}/{len(rows)}", 14, INK, mono=True)
        for j, r in enumerate(partial):
            active = int(r["restart_" + key]) == 1
            circle(f, (566 + 10.7 * j, y), 4.1, CUP if active else WHITE, CUP_SHADE if active else WORLD[1], 1)
        f.text(809, y + 5, f"{z:2}/{len(partial)}", 14, INK, mono=True, bold=(i == 2))
    f.text(25, 344, "右栏同一列代表同一局，实心为救回，空心为超时。", 13, INK_2)
    return f


def fork():
    trials = rec.branch_trials()
    f = Figure("fig-12-5-fork", 900, 407,
               title="上绕下绕都能到，混在一起学出的方向却指向障碍",
               subtitle="同一个分岔位置，始终按距离给动作加权。虚线只参考一种绕法，实线同时参考两种。",
               alt="从同一个分岔位置出发，只用上绕示范或只用下绕示范都能到。把所有动作按距离加权平均再取方向，轨迹几乎直行，撞上障碍。",
               evidence="计算 · 点机器人 · 种子 2003 · 执行误差为零")
    P = projection(40, 223, 55)
    field(f, P, 55, sim.collect_demos())
    p = trials["all"]
    b = p["step"]
    point = p["path"][b]
    for k, offset, label in [("up", .5, "只用上绕示范"), ("down", -.53, "只用下绕示范")]:
        path = trials[k]["path"]
        f.polyline([P(q) for q in path[b:]], WORLD[3], 2.5, "6 4")
        f.text(*P((5, (2 if offset > 0 else -2) + offset)), label, 13, INK, "middle")
    f.polyline([P(q) for q in p["path"]], INK, 3)
    circle(f, P(point), 5.5, CUP, INK)
    f.cross(*P(p["path"][-1]), 5, INK)
    f.text(*P((1.35, .42)), "到达分岔线", 13, INK, "middle")
    f.text(*P((10, .74)), "终点", 13, INK, "middle")
    f.text(753, 119, "分岔后的第一步", 15, INK, "middle", bold=True)
    for k, label, dy in [("up", "上绕", -10), ("all", "全部", 5), ("down", "下绕", 17)]:
        x, y = 673, 215
        u, v = trials[k]["direction"]
        f.arrow([(x, y), (x + u * 106, y - v * 106)], kind="focus" if k == "all" else "data",
                width=3 if k == "all" else 2)
        f.text(x + u * 106 + 12, y - v * 106 + dy, label, 14, INK, bold=k == "all")
    circle(f, (673, 215), 6, CUP, INK)
    f.text(753, 329, "两边都用，几乎直走", 13, INK_2, "middle")
    return f


def queue():
    f = Figure("fig-12-6-queue", 900, 355,
               title="每步都收到新画面，第 9 步才重新生成",
               subtitle="例子从一段的第 1 步开始编号。第 3 步前出现偏差，每步更新观测，只保留最近两帧。",
               alt="采样窗口从上一拍算起，共 16 格。从当前开始取 8 个目标，执行时每步都更新观测。第 9 步重新生成时只用第 8 和第 9 步前的画面。",
               evidence="源码 · LeRobot 0.7.1 · 推演")
    X = lambda i: 159 + 45 * i
    for y, label in [(103, "对应动作"), (154, "第一次生成"), (208, "执行的目标"), (262, "下次用的画面")]:
        f.text(24, y, label, 14, INK_2)
    for i in range(push.HORIZON):
        x = X(i)
        f.text(x, 103, "上拍" if i == 0 else str(i), 13, INK, "middle", bold=i in (1, 8, 9))
        bar(f, x - 19.5, 130, 39, 36, WORLD[0])
        f.text(x, 153, "跳过" if i == 0 else ("取用" if i <= 8 else "舍弃"), 12, INK, "middle")
        if 1 <= i <= 8:
            bar(f, x - 19.5, 184, 39, 35, CUP)
            f.text(x, 207, str(i), 14, INK, "middle", bold=True)
        if i in (8, 9):
            circle(f, (x, 257), 14, WORLD[4])
            f.text(x, 262, str(i), 13, WHITE, "middle", bold=True)
    f.polyline([(X(9) - 22, 173), (X(9) - 22, 227)], INK_3, 1.5, "3 3")
    f.text(X(9) - 12, 207, "队列空了，重新生成", 14, INK, bold=True)
    circle(f, (X(3), 257), 14, "none", WORLD[3])
    f.text(X(3), 262, "3", 13, INK, "middle")
    f.text(X(3) - 26, 262, "偏差出现", 13, INK_2, "end")
    f.text(X(3) + 27, 262, "这帧已被挤出", 13, INK_2)
    f.text(X(9) + 28, 262, "只剩这两帧", 13, INK, bold=True)
    f.text(24, 330, "16 格从上拍算起，可执行的最多 15 格，这里用 8 格。", 13, INK_2)
    return f


def prefix():
    rows = push.recorded()
    f = Figure("fig-12-7-prefix", 900, 399,
               title="由 2 步改成 4 步，平均最高奖励上升，成功局数却少了",
               subtitle="固定预训练权重、16 格采样窗口、DDIM 去噪 10 次。每组沿用同一批开局，组内统计每局曾达到的成绩。",
               alt="同样 100 个开局，连续执行 1、2、4、8、15 步后重新生成，分别成功 30、34、28、61、52 局。执行 4 步的平均最高奖励高于 2 步，成功局数却更少。",
               evidence="实测 · PushT-v0 · LeRobot 0.7.1 · 每组 100 局")
    for x, label in [(24, "连续执行"), (163, "成功局数 / 100 局"), (528, "平均最高奖励 / 满分 1")]:
        f.text(x, 105, label, 15, INK, bold=True)
    f.polyline([(24, 119), (871, 119)], RULE, 1)
    for i, row in enumerate(rows):
        y = 148 + i * 44
        f.text(100, y + 5, f"{row['exec_steps']} 步", 15, INK, "end", bold=True)
        for x, value, label in [(163, row["success"] / row["episodes"], str(row["success"])),
                                (528, row["mean_max_reward"], f"{row['mean_max_reward']:.3f}")]:
            bar(f, x, y - 8, 269, 16, WORLD[0])
            bar(f, x, y - 8, 269 * value, 16, CUP if x == 163 else WORLD[3])
            f.text(x + 280, y + 5, label, 14, INK, mono=True)
    f.text(24, 374, "数字是已记录的五组汇总，不能从中找回某一局。", 13, INK_2)
    return f


def build(out_dir):
    return [fn().save(out_dir) for fn in (neighbor, recovery, fork, queue, prefix)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
