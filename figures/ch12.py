"""
第 12 章的图：图 12.2 两种模仿策略的轨迹（选一种与取平均）；图 12.3 两种补救的效果与代价（DAgger 轮数、动作块长度）。
图 12.2 现算（调用 experiments/ch12_imitation.py 的 rollout，种子 1–12）；图 12.3 读 experiments/data/ch12_imitation.csv（脚本 --csv 生成），数字与正文一致。
这是二维点机器人的玩具模型，最近邻与核加权平均代替神经网络，不是 ACT、扩散策略或真实机器人，边界见实验脚本文件头。
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
from figstyle import Figure, INK, INK_2, INK_3, PANEL, RULE, ROLES, SERIES  # noqa: E402
import ch12_imitation as m  # noqa: E402

BLUE, VERMILION, GREEN, ORANGE = SERIES[0], SERIES[1], SERIES[2], SERIES[3]
NEUTRAL = ROLES["neutral"][1]
COLORS = {"success": BLUE, "collision": VERMILION, "timeout": ORANGE}
SEEDS = range(1, 13)


def read_rows():
    lines = (ROOT / "experiments" / "data" / "ch12_imitation.csv").read_text(encoding="utf-8").strip().split("\n")
    head = lines[0].split(",")
    return [dict(zip(head, ln.split(","))) for ln in lines[1:]]


def world_panel(f, top, policy, label):
    left, pw, ph = 70, 820, 230
    x0, x1, y0, y1 = -0.5, 19.0, -3.0, 3.0
    sx, sy = pw / (x1 - x0), ph / (y1 - y0)

    def P(x, y):
        return left + (x - x0) * sx, top + (y1 - y) * sy
    f.back.append(f'<rect x="{left}" y="{top}" width="{pw}" height="{ph}" fill="{PANEL}" stroke="{RULE}" stroke-width="1"/>')
    f.text(left, top - 10, label, 14, INK, bold=True)
    ox, oy = P(*m.OBST)
    f.back.append(f'<circle cx="{ox:.1f}" cy="{oy:.1f}" r="{m.OBST_R * sx:.1f}" fill="{INK_3}" fill-opacity="0.35" stroke="{INK_3}"/>')
    gx, gy = P(*m.GOAL)
    f.back.append(f'<circle cx="{gx:.1f}" cy="{gy:.1f}" r="{m.GOAL_TOL * sx:.1f}" fill="none" stroke="{GREEN}" stroke-width="2"/>')
    f.text(gx, gy + m.GOAL_TOL * sx + 16, "终点", 12, INK_2, "middle")
    f.text(ox, oy + m.OBST_R * sx + 16, "障碍", 12, INK_2, "middle")
    bx, _ = P(m.BRANCH_X, 0)
    f.back.append(f'<path d="M{bx:.1f},{top} L{bx:.1f},{top + ph}" stroke="{INK_3}" stroke-dasharray="4 4" stroke-width="1"/>')
    f.text(bx + 4, top + 14, "专家在这里分岔", 12, INK_2)
    counts = {"success": 0, "collision": 0, "timeout": 0}
    for s in SEEDS:
        trace = []
        rng_start = m.random.Random(s)
        start = (0.0, rng_start.uniform(-0.3, 0.3))
        result, _ = m.rollout(policy, s, trace=trace)
        counts[result] += 1
        pts = [P(*start)] + [P(x, max(y0, min(y1, y))) for x, y in trace if x <= x1]
        f.polyline(pts, COLORS[result], 1.8)
        if trace and trace[-1][0] <= x1:
            f.outcome(*pts[-1], result if result == "success" else ("fail" if result == "collision" else "fail_other"))
    return counts


def trajectory_figure():
    demos = m.collect_demos()
    W, H = 920, 700
    f = Figure("fig-12-2-trajectories", W, H,
               title="取平均把两种绕法平均成直行，撞上障碍；照抄一条示范能绕过去，冲过头却不会回头",
               subtitle=f"各 {len(SEEDS)} 局（种子 1–{len(SEEDS)}）；蓝线成功，朱红线撞障碍，橙线超时；示范 {m.N_DEMOS} 局，部署时执行误差更大",
               evidence="计算 · 二维点机器人玩具模型",
               alt=("两幅俯视轨迹图。上图是照抄最近示范的策略：多数轨迹从障碍上方或下方绕过去到达终点，少数轨迹从终点旁边偏过去后一直往右走，最后超时。"
                    "下图是对示范取平均的策略：在专家分岔处轨迹几乎直行，许多条撞上障碍。"))
    c1 = world_panel(f, 130, m.NearestPolicy(demos, k=1), "选一种：照抄离当前位置最近的示范动作")
    c2 = world_panel(f, 420, m.KernelPolicy(demos), "取平均：把附近示范的动作按距离加权平均")
    f.text(24, H - 24, "示范在终点就结束，从来没有“冲过头”的状态；取平均在分岔处同时看到往上和往下的示范", 13, INK_2)
    return f


def remedies_figure():
    rows = read_rows()
    W, H = 920, 500
    f = Figure("fig-12-3-remedies", W, H,
               title="补上偏离状态的专家标注，成功率回到专家水平；动作块越长，越久不看位置，越容易偏",
               subtitle="每点 200 局；左：DAgger 每轮用当前策略跑 20 局并请专家标注；右：照抄策略一次连续执行 n 步",
               evidence="计算 · 二维点机器人玩具模型 · 每点 200 局",
               alt=("左图：DAgger 第 0 轮成功率 88%，第 1 轮升到 99%，之后保持 98% 到 99%，虚线是专家的 98%。"
                    "右图：动作块长 1 和 2 时 88%，4 时 83%，8 时 66%，16 时 51%。"))
    dag = [r for r in rows if r["experiment"] == "DAgger"]
    chunk = [r for r in rows if r["experiment"] == "动作块"]
    expert = next(r for r in rows if r["setting"] == "专家")
    exp_rate = int(expert["success"]) / int(expert["episodes"]) * 100
    left, top, pw, ph = 96, 130, 320, 260
    P = f.axes(left, top, pw, ph, (-0.4, len(dag) - 0.6), (0, 100), list(range(len(dag))), [0, 25, 50, 75, 100],
               xfmt=lambda v: f"{v:g}", yfmt=lambda v: f"{v:g}%", xlabel="DAgger 轮数", ylabel="成功率")
    f.polyline([P(-0.4, exp_rate), P(len(dag) - 0.6, exp_rate)], INK_3, 1.5, "6 4")
    f.text(P(len(dag) - 0.6, exp_rate)[0], P(0, exp_rate)[1] + 18, f"专家 {exp_rate:.0f}%", 12, INK_2, "end")
    pts = [P(i, int(r["success"]) / int(r["episodes"]) * 100) for i, r in enumerate(dag)]
    f.polyline(pts, BLUE, 3)
    for (x, y), r in zip(pts, dag):
        f.dot(x, y, 5, BLUE)
        f.text(x, y - 12, f"{int(r['success']) / int(r['episodes']) * 100:.0f}%", 12, INK, "middle")
    l2 = 540
    lens = [int(r["setting"].split()[-1]) for r in chunk]
    P2 = f.axes(l2, top, pw, ph, (-0.4, len(lens) - 0.6), (0, 100), list(range(len(lens))), [0, 25, 50, 75, 100],
                xfmt=lambda v: f"{lens[int(v)]}" if 0 <= int(v) < len(lens) else "", yfmt=lambda v: f"{v:g}%", xlabel="动作块长度 n（步）", ylabel="成功率")
    pts2 = [P2(i, int(r["success"]) / int(r["episodes"]) * 100) for i, r in enumerate(chunk)]
    f.polyline(pts2, ORANGE, 3)
    for (x, y), r in zip(pts2, chunk):
        f.dot(x, y, 5, ORANGE)
        f.text(x, y - 12, f"{int(r['success']) / int(r['episodes']) * 100:.0f}%", 12, INK, "middle")
    f.text(24, H - 24, "本玩具只建模了动作块的代价；它减少查询次数的好处来自 ACT 论文的论证，这里没有复现", 13, INK_2)
    return f


def build(out_dir):
    return [trajectory_figure().save(out_dir), remedies_figure().save(out_dir)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
