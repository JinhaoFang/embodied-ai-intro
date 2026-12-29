"""第 10 章。图 10.1、10.3–10.7 直接用两连杆实验，图 10.6 另读公开汇总。"""

import math
import sys
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
from figstyle import Figure, CUP, CUP_SHADE, BELIEF, INK, INK_2, WORLD  # noqa: E402
import ch10_arm_motion as m  # noqa: E402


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

def panel(name, title, subtitle, alt):
    return Figure("fig-10-" + name, 920, 506, title=title, subtitle=subtitle,
                  evidence="计算 · 两连杆平面模型", alt=alt)


def desk(f, cx, path, pose=None):
    scale = 460
    def point(p):
        return cx + (p[0] - .25) * scale, 328 - p[1] * scale

    x, y, r = m.OBSTACLES[0]
    u, v = point((x, y))
    f.body.append(f'<circle cx="{u}" cy="{v}" r="{r*scale}" fill="{CUP}"/>'
                  f'<circle cx="{u}" cy="{v}" r="{r*scale*.77}" fill="none" stroke="{CUP_SHADE}" stroke-width="3"/>')
    trail = [point(m.fk(*q)) for q in interp_path(path, 80)]
    f.polyline(trail, WORLD[3], 2, "5 5" if len(path) == 2 else None)
    for i, name in [(0, "起点"), (-1, "终点")]:
        x, y = trail[i]
        f.dot(x, y, 5, INK, i == -1)
        f.text(x + 11, y + 5, name, 14)
    if pose:
        arm = [point((0, 0)), point(m.elbow(pose[0])), point(m.fk(*pose))]
        f.polyline(arm, WORLD[2], 2 * m.LINK_R * scale)
        f.polyline(arm, WORLD[0], 2 * m.LINK_R * scale - 4)
        for p in arm:
            f.dot(*p, 6, WORLD[4])


@lru_cache(None)
def band(carry=False):
    # 同一行的碰撞区间合并为一条横带。仅作定位，路径按连续几何检查。
    parts = []
    grid = m.cspace_map(360)
    for j, row in enumerate(grid):
        if carry:
            row = [m.carrying_gap((math.radians(i - 179.5), math.radians(j - 179.5))) <= 0
                   for i in range(360)]
        start = None
        for i, hit in enumerate(row + [False]):
            if hit and start is None:
                start = i
            if not hit and start is not None:
                parts.append(f"M{start} {359-j}H{i}v1H{start}Z")
                start = None
    return "".join(parts)


def chart(f, cx, labels=True, *, carry=False, goals=None):
    ticks = [-180, 0, 180]
    size = 254 if goals else 312
    left = cx - size/2
    xy = f.axes(left, 100, size, size, (-180, 180), (-180, 180), ticks, ticks,
                xlabel="肩角（度）", ylabel="肘角（度）")
    f.body.append(f'<path transform="translate({left:g} 100) scale({size/360})" d="{band(carry)}" fill="{CUP}"/>')

    def point(q):
        return xy(*map(math.degrees, q))

    if goals:
        for q, name in zip(goals, ["甲", "乙"]):
            x, y = point(q)
            f.dot(x, y, 3, INK)
            f.text(x + 12, y, name, 15, INK, bold=True, halo=True)
        return point
    for q, name, side in [(m.START, "起", -1), (m.GOAL, "终", 1)]:
        x, y = point(q)
        f.dot(x, y, 5, INK, side == 1)
        if labels:
            f.text(x + 16 * side, y + 5, name, 14, INK, "middle", True, halo=True)
    return point


def replay():
    f = panel("1-replay", "手尖绕开了杯子，前臂却碰到了它", "同一趟动作，虚线是手尖中心走过的路",
              "手尖中心画出的弧线绕开了杯子，补上同一时刻的手臂，前臂正好碰到杯沿。")
    path = [m.START, m.GOAL]
    qs = interp_path(path, 10000)
    hit = next(i for i, q in enumerate(qs) if m.collides(*q))
    x, y, r = m.OBSTACLES[0]
    gap = min(math.dist(m.fk(*q), (x, y)) for q in qs) - r
    desk(f, 210, path)
    desk(f, 660, path, qs[hit])
    f.text(210, 438, f"只看手尖中心，最近还隔着 {gap*100:.1f} 厘米", 16, INK, "middle")
    f.text(660, 438, f"补上手臂，约 {hit/100:.0f}% 处前臂碰杯", 16, INK, "middle")
    return f


def poses(detour=False):
    path = [m.START, m.GOAL]
    mid = interp_path(path, 2)[1]
    if detour:
        f = panel("4-detour", "先收手再伸出去，两笔就能绕开杯子", "虚线是原来的走法，实线在肩角 −30°、肘角 150° 处拐弯",
                  "起终点间的虚线穿过黄带，实线先竖直向上再折向终点。手臂先屈肘把手收近，再转肩伸出去。")
        mid = (m.START[0], math.radians(150))
        path.insert(1, mid)
        assert all(m.edge_free(a, b) for a, b in zip(path, path[1:]))
        note = "拐弯时，手已经收了回来"
    else:
        f = panel("3-poses", "桌上的一只杯子，挡住了一整片姿态", "横坐标记肩角，纵坐标记肘角。虚线连接开场的起点与终点",
                  "同一个姿态在桌面上是两节手臂，在角度图上是一个点。前臂穿过杯子时，点落在斜着的黄带里。")
        note = "走到一半，肩角 5°，肘角 47.5°"
    desk(f, 202, path, mid)
    f.text(202, 438, note, 16, INK, "middle")
    p = chart(f, 675)
    f.polyline([p(m.START), p(m.GOAL)], WORLD[3], 2, "5 4")
    if detour:
        f.polyline([p(q) for q in path], INK, 3)
    x, y = p(mid)
    f.dot(x, y, 6, INK)
    f.text(x + 12, y - 10, "拐弯" if detour else "中点", 14, INK, halo=True)
    return f


def tree(name="fig-10-5-tree"):
    f = panel("5-tree", "同一棵树继续长，才找到了路", "种子 0。散点是试探方向，细线是接上的树枝，粗线从终点沿原枝条倒推得到",
              "同一棵树试到第 100 次还没有接通，第 220 次接到终点，沿树枝倒推得到绕过黄带上端的路。")
    f.name = name
    trace = []
    path, count = m.rrt(0, 400, trace=trace)
    for cx, n in [(240, 100), (690, count)]:
        p = chart(f, cx)
        for target, a, b, safe in trace[:n]:
            if safe:
                f.polyline([p(a), p(b)], WORLD[2], 1.6)
            x, y = p(target)
            color = WORLD[4] if m.collides(*target) else BELIEF
            f.body.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2" fill="{color}"/>')
        if n == count:
            f.polyline([p(q) for q in path], INK, 3)
        f.text(cx, 86, f"第 {n} 次" + ("，接通" if n == count else "，还差一段"), 15, INK, "middle", True)
    return f


def routes():
    f = panel("6-routes", "先找到的路没变，后来又添了许多条", "种子 0–99，各取第一条路。起点为实心，终点为空心，平均长度只算已找到的路",
              "同一百个种子，最多试 50 次时只有 3 条路，400 次时有 100 条。先找到的路留在原处，新添的路有些绕得很远。")
    rows = read_rows()["plan"]
    paths = [m.rrt(seed, 400) for seed in range(100)]
    for cx, (budget, ok, total, mean) in zip([240, 690], [rows[1], rows[-1]]):
        p = chart(f, cx, False)
        lines = [line for line, n in paths if line and n <= int(budget)]
        assert len(lines) == int(ok)
        f.body.append(f'<g stroke-opacity="{.24 if len(lines) > 10 else .9}">')
        for line in lines:
            f.polyline([p(q) for q in line], WORLD[4], 1.7)
        f.body.append('</g>')
        f.text(cx, 86, f"最多 {budget} 次，{ok} 条路，平均 {float(mean):.2f} 弧度", 15, INK, "middle", True)
    return f


def goals():
    f = panel("7-goals", "换个肘姿能避开前臂的碰撞，却分不开两只杯子",
              "手尖都在桌上那只杯子后方 10 厘米。甲、乙是两种弯肘的办法",
              "两种肘弯法把手尖送到同一位置。空手时只有一个点在黄带外，拿着另一只杯子时两个点都在带内。")
    qs = m.box_goals()
    assert [m.collides(*q) for q in qs] == [True, False]
    assert all(m.carrying_gap(q) <= 0 for q in qs)

    def xy(p):
        return 28 + 465 * p[0], 336 - 465 * p[1]

    for q, name in zip(qs, ["甲", "乙"]):
        arm = [xy((0, 0)), xy(m.elbow(q[0])), xy(m.fk(*q))]
        f.polyline(arm, WORLD[3], 2 * m.LINK_R * 465)
        f.polyline(arm, WORLD[0], 2 * m.LINK_R * 465 - 4)
        f.dot(*arm[1], 5, INK)
        f.text(arm[1][0] - 22, arm[1][1] - 15, name, 15, INK, bold=True, halo=True)
    x, y, r = m.OBSTACLES[0]
    for i, center in enumerate([(x, y), m.fk(*qs[0])]):
        u, v = xy(center)
        fill = "none" if i else CUP
        f.body.append(f'<circle cx="{u}" cy="{v}" r="{465*r}" fill="{fill}" stroke="{CUP_SHADE}" stroke-width="2"/>')
    f.dot(u, v, 5, INK)
    f.text(135, 398, "实心是桌上的杯子", 14, INK, "middle")
    f.text(135, 422, "空心是手里的杯子", 14, INK, "middle")
    for cx, carry in [(436, False), (765, True)]:
        f.text(cx, 85, "拿杯，两个点都在带内" if carry else "空手，乙在带外", 15, INK, "middle", True)
        chart(f, cx, carry=carry, goals=qs)
    return f


def stops():
    f = Figure("fig-10-8-stops", 920, 404,
               title="四次都报 Fail，停的地方却不同",
               subtitle="每行是一次去盒边的请求。黄点标出问题出现的地方，虚线是没走到的部分",
               evidence="归纳 · RoboTwin ea8b211 与 cuRobo v0.7.7，执行偏差为假设",
               alt="沿七站对照五次去盒边的请求。四次 Fail 分别停在起点、反解、优化和排时间，另一次规划成功，手臂却没跟上。")
    stations = ["查起点", "反解终点", "出初稿", "优化", "排时间", "逐点下发", "手臂跟上"]
    cases = [(0, "Fail", "出发时就碰到了桌子"), (1, "Fail", "没解出可用的关节角"),
             (3, "Fail", "第一遍优化就没通过"), (4, "Fail", "所需时间步达到上限"),
             (6, "Success", "肘慢了半拍，擦到杯子")]
    xs = [142 + 91 * i for i in range(len(stations))]
    for x, label in zip([58, *xs, 801], ["外层结果", *stations, "里面发生了什么"]):
        f.text(x, 98, label, 15, INK, "middle", True)
    for row, (stop, status, reason) in enumerate(cases):
        y = 137 + 52 * row
        f.text(58, y + 5, status, 15, INK, "middle", True, mono=True)
        f.polyline([(xs[0] - 35, y), (xs[stop], y)], WORLD[3], 2.5)
        if stop < len(xs) - 1:
            f.polyline([(xs[stop], y), (xs[-1], y)], WORLD[2], 1.6, "4 6")
        for i, x in enumerate(xs):
            if i == stop:
                f.dot(x, y, 10, CUP)
            else:
                f.dot(x, y, 4, WORLD[3] if i < stop else WORLD[2], hollow=i > stop)
        f.text(724, y + 5, reason, 15, INK)
    return f


def build(out_dir):
    return [f.save(out_dir) for f in (replay(), poses(), poses(True), tree(), routes(), goals(), stops())]


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets")
