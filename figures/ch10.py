"""
第 10 章的图：图 10.2 工作空间与构型空间里的障碍和路径；图 10.3 采样规划的成功率。雅可比与接触力的图在 figures/ch11.py。
图 10.2 现算（调用 experiments/ch10_arm_motion.py 的碰撞检测、直线插值与 RRT；RRT 路径取种子 0–39 在 400 个采样下成功路径里长度居中的一条，连杆宽度按半径 0.02 m 画半透明带）；图 10.3 读 experiments/data/ch10_arm_motion.csv
（脚本 --csv 生成），数字与正文一致。这是二维玩具模型里的计算结果，不是 RoboTwin 的规划器或真实机械臂，边界见实验脚本文件头。
"""

import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
from figstyle import Figure, INK, INK_2, INK_3, PANEL, RULE, ROLES, SERIES, WHITE, tint  # noqa: E402
import ch10_arm_motion as m  # noqa: E402

BLUE, VERMILION, GREEN, ORANGE = SERIES[0], SERIES[1], SERIES[2], SERIES[3]
NEUTRAL = ROLES["neutral"][1]


def read_rows():
    lines = (ROOT / "experiments" / "data" / "ch10_arm_motion.csv").read_text(encoding="utf-8").strip().split("\n")
    rows = [ln.split(",") for ln in lines[1:]]
    out = {}
    for r in rows:
        out.setdefault(r[0], []).append(r[1:])
    return out


def interp_path(path, per_edge=20):
    pts = []
    for a, b in zip(path[:-1], path[1:]):
        for i in range(per_edge):
            s = i / per_edge
            pts.append((a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s))
    pts.append(path[-1])
    return pts


def first_collision(a, b, n=400):
    for i in range(n + 1):
        q = (a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)
        if m.collides(*q):
            return q
    return None


def mid_poses(path):
    total = m.path_length(path)
    out, acc, want = [], 0.0, [total / 3, 2 * total / 3]
    for a, b in zip(path[:-1], path[1:]):
        seg = math.hypot(b[0] - a[0], b[1] - a[1])
        while want and acc + seg >= want[0]:
            u = (want[0] - acc) / seg
            out.append((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u))
            want.pop(0)
        acc += seg
    return out


def space_figure():
    W, H = 920, 560
    f = Figure("fig-10-2-config-space", W, H,
               title="工作空间里的一个障碍，在构型空间里是一条宽带：直线插值闯进去，RRT 绕过去",
               subtitle="左：俯视工作空间，两连杆手臂 L1 = 0.30 m、L2 = 0.25 m；右：关节角 (θ1, θ2) 的构型空间，阴影是会撞上障碍的角度组合",
               evidence="计算 · 二维两连杆玩具模型",
               alt=("左图是工作空间：基座在左下，手臂从起点姿态转到终点姿态，一个圆盘障碍挡在中间。关节空间直线插值走到一半时前臂（连同连杆宽度）碰到障碍（红色姿态）；RRT 的路径绕开障碍，末端轨迹绕了一大圈。"
                    "右图是构型空间，横轴 θ1、纵轴 θ2，阴影是碰撞的角度组合，是一条斜着的宽带；起点与终点之间的直线（红色虚线）穿过这条带，RRT 的折线（蓝色）从带的上端绕过去。"))
    path = m.median_rrt_path()
    straight = [m.START, m.GOAL]
    hit = first_collision(m.START, m.GOAL)
    s = 420.0
    top = 104.0
    ox = 60.0

    def W2(x, y):
        return ox + (x + 0.10) * s, top + (0.62 - y) * s

    x0, y0 = W2(-0.10, 0.62)
    f.back.append(f'<rect x="{x0:.1f}" y="{y0:.1f}" width="{0.90 * s:.1f}" height="{0.92 * s:.1f}" rx="6" fill="{PANEL}" stroke="{RULE}" stroke-width="1.2"/>')
    cx, cy = W2(0, 0)
    f.back.append(f'<path d="M{W2(0, 0.55)[0]:.1f},{W2(0, 0.55)[1]:.1f} A{(m.L1 + m.L2) * s:.1f},{(m.L1 + m.L2) * s:.1f} 0 0 1 {W2(0.55 * math.cos(math.radians(-33)), 0.55 * math.sin(math.radians(-33)))[0]:.1f},{W2(0.55 * math.cos(math.radians(-33)), 0.55 * math.sin(math.radians(-33)))[1]:.1f}" fill="none" stroke="{INK_3}" stroke-width="1.2" stroke-dasharray="5 4"/>')
    f.text(W2(-0.085, -0.27)[0], W2(-0.085, -0.27)[1], "虚线：手臂够得到的边界（半径 0.55 m）", 12, INK_2)
    f.text(W2(-0.085, 0.585)[0], W2(-0.085, 0.585)[1], "浅色宽带：连杆实际占的宽度（半径 0.02 m）", 12, INK_2)
    f.text(W2(-0.085, -0.235)[0], W2(-0.085, -0.235)[1], "浅蓝细线：RRT 路径上的两个中间姿态", 12, INK_2)
    for obx, oby, r in m.OBSTACLES:
        x, y = W2(obx, oby)
        f.body.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r * s:.1f}" fill="{NEUTRAL}" fill-opacity="0.35" stroke="{NEUTRAL}" stroke-width="2"/>')
        f.text(x, y + 5, "障碍", 13, INK, "middle")

    def halo(pose, color):
        el, tip = m.elbow(pose[0]), m.fk(*pose)
        pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in (W2(0, 0), W2(*el), W2(*tip)))
        f.back.append(f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-opacity="0.22" stroke-width="{2 * m.LINK_R * s:.1f}" '
                      f'stroke-linecap="round" stroke-linejoin="round"/>')

    def arm(pose, color, width=5):
        el, tip = m.elbow(pose[0]), m.fk(*pose)
        f.polyline([W2(0, 0), W2(*el), W2(*tip)], color, width)
        f.dot(*W2(*el), 5, color)

    for pose, color in ((m.START, INK_2), (m.GOAL, BLUE), (hit, VERMILION)):
        halo(pose, color)
    for q in mid_poses(path):
        arm(q, SERIES[5], 3)
    arm(m.START, INK_2)
    arm(m.GOAL, BLUE)
    arm(hit, VERMILION, 4)
    f.dot(*W2(0, 0), 7, INK)
    sx, sy = W2(*m.fk(*m.START))
    gx, gy = W2(*m.fk(*m.GOAL))
    hx, hy = W2(*m.fk(*hit))
    f.text(sx - 4, sy - 10, "起点姿态", 13, INK, "end")
    f.text(gx + 10, gy - 6, "终点姿态", 13, BLUE)
    f.text(hx + 10, hy + 4, "直线插值撞在这里", 13, VERMILION)

    left, ptop, pw, ph = 560, 130, 320, 340
    P = f.axes(left, ptop, pw, ph, (-180, 180), (-180, 180), [-180, -90, 0, 90, 180], [-180, -90, 0, 90, 180],
               xfmt=lambda v: f"{v:g}°", yfmt=lambda v: f"{v:g}°", xlabel="θ1", ylabel="θ2")
    res = 120
    grid = m.cspace_map(res)
    cw = pw / res
    ch = ph / res
    for j, row in enumerate(grid):
        i = 0
        while i < res:
            if row[i]:
                k = i
                while k < res and row[k]:
                    k += 1
                f.back.append(f'<rect x="{left + i * cw:.1f}" y="{ptop + (res - 1 - j) * ch:.1f}" width="{(k - i) * cw:.1f}" height="{ch:.1f}" fill="{NEUTRAL}" fill-opacity="0.35" shape-rendering="crispEdges"/>')
                i = k
            else:
                i += 1
    f.text(*P(60, -150), "阴影：会撞上障碍的角度", 12, INK_2)
    f.polyline([P(math.degrees(q[0]), math.degrees(q[1])) for q in straight], VERMILION, 3, "8 5")
    f.polyline([P(math.degrees(q[0]), math.degrees(q[1])) for q in path], BLUE, 3)
    f.dot(*P(math.degrees(m.START[0]), math.degrees(m.START[1])), 6, INK)
    f.dot(*P(math.degrees(m.GOAL[0]), math.degrees(m.GOAL[1])), 6, BLUE)
    f.dot(*P(math.degrees(hit[0]), math.degrees(hit[1])), 6, VERMILION)
    f.series_key(24, H - 30, VERMILION, "关节空间直线插值（走到红点撞上）", width=4, dash="8 5")
    f.series_key(340, H - 30, BLUE, f"RRT 中位长度路径（400 采样，{m.path_length(path):.1f} rad；直线 {m.path_length(straight):.1f} rad）", width=4)
    return f


def plan_figure():
    rows = read_rows()["plan"]
    W, H = 920, 560
    f = Figure("fig-10-3-rrt-success", W, H,
               title="采样越多，找到路的把握越大；找到的路不是最短的",
               subtitle="关节空间 RRT，相同障碍与起终点，每个预算 100 个种子；横轴为实际采样数，返回路径经过独立碰撞核对",
               evidence="计算 · 二维两连杆玩具模型 · 每点 100 个种子",
               alt=("折线图，横轴是采样数 25、50、100、200、400，纵轴是成功率。采样 25 时 0%，50 时 3%，100 时 27%，200 时 74%，400 时 100%。"
                    "成功路径的平均关节空间长度随采样数增加，从 4.3 rad 增加到 6.2 rad，远大于直线的 1.2 rad。"))
    left, top, pw, ph = 96, 120, 700, 280
    P = f.axes(left, top, pw, ph, (0, 425), (0, 100), [25, 50, 100, 200, 400], [0, 25, 50, 75, 100],
               xfmt=lambda v: f"{v:g}", yfmt=lambda v: f"{v:g}%", xlabel="RRT 的采样数（线性刻度）", ylabel="成功率")
    pts = [P(int(r[0]), int(r[1]) / int(r[2]) * 100) for r in rows]
    f.polyline(pts, BLUE, 3)
    for i, ((x, y), r) in enumerate(zip(pts, rows)):
        f.dot(x, y, 6, BLUE)
        label = f"{int(r[1])}%"
        if i == 0:
            f.text(x - 10, y - 10, label, 13, INK, "end")
        elif i == 1:
            f.text(x - 10, y - 18, label, 13, INK, "end")
        else:
            f.text(x + 10, y + 22, label, 13, INK)
    lengths = "；".join(f"{r[0]} 采样：{float(r[3]):.1f}" for r in rows if float(r[3]) == float(r[3]))
    f.text(24, H - 68, "成功路径平均长度（rad）　" + lengths, 13, INK_2)
    f.text(24, H - 24, "RRT 找到可行路就停；还需平滑与时间参数化", 13, INK_2)
    return f


def build(out_dir):
    return [space_figure().save(out_dir), plan_figure().save(out_dir)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
