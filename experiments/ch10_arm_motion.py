"""第 10、11 章最小实验：平面两连杆手臂的运动规划（第 10 章）、笛卡尔直线跟踪与接触力（第 11 章）。沿第 7 章的能力框架，独立展开第 2 章的两连杆模型。

用途：为 docs/chapters/ch10.md 与 ch11.md 提供数字；figures/ch10.py 绘制图 10.1、10.3–10.7（碰杯、姿态图、绕行、搜索树、百次找路与载物终点），figures/ch11.py 绘制图 11.4（雅可比与奇异位形）、图 11.6（接触力）。
重要边界：这是纯 Python 的二维玩具模型，不是 RoboTwin 的规划器（cuRobo、mplib），也不是真实机械臂；连杆是细胶囊，障碍是圆盘，关节速度限制、刚度、力的上限都是本章设定。
依赖：仅 Python 3 标准库；随机数由种子决定。
运行：python3 -I experiments/ch10_arm_motion.py                       （手算例子、规划成功率、笛卡尔直线跟踪、接触力，全部打印）
      python3 -I experiments/ch10_arm_motion.py --csv experiments/data/ch10_arm_motion.csv   （同时写汇总，图 10.6、11.4 和 11.6 读它）
      python3 -I experiments/ch10_arm_motion.py --plan 300 --seeds 100      （指定采样数的规划成功率）
      python3 -I experiments/ch10_arm_motion.py --plan 400 --seed 14        （固定种子，查看首次找到路径的采样次数和路径长度）
      python3 -I experiments/ch10_arm_motion.py --track 0.05                （指定阻尼 λ 的笛卡尔直线跟踪）
      python3 -I experiments/ch10_arm_motion.py --contact 200               （指定笛卡尔刚度 K（N/m）的接触力；0 表示用关节刚度 1000 N·m/rad）
输出：终端打印；--csv 写汇总。

模型：
- 手臂：基座在原点，L1 = 0.30 m、L2 = 0.25 m（第 2 章的两连杆）；θ1 是第一节与 x 轴的夹角，θ2 是第二节相对第一节转过的角，逆时针为正。
  末端 (x, y) = (L1 cos θ1 + L2 cos(θ1 + θ2), L1 sin θ1 + L2 sin(θ1 + θ2))。两节都按半径 0.02 m 的细胶囊算碰撞。
- 障碍：工作面内的一个圆盘（半径 0.06 m，圆心 (0.38, 0.16)）。起点 θ = (−30°, 50°)，终点 θ = (40°, 45°)，同一个肘部朝向；关节空间直线插值会撞上它。
- 规划：关节空间的 RRT（步长 0.5 rad，目标偏置 20%，θ 在 [−π, π] 内均匀采样）；边的安全性用中点间隙与连杆位移上界作递归保守检查，
  角差小于 1e-5 rad 仍无法证明安全则拒绝；返回路径再按不超过 0.001 rad 的间隔独立核对。对照是关节空间里的直线插值。
- 雅可比：J(θ) = [[−L1 sin θ1 − L2 sin(θ1+θ2), −L2 sin(θ1+θ2)], [L1 cos θ1 + L2 cos(θ1+θ2), L2 cos(θ1+θ2)]]，det J = L1 L2 sin θ2；θ2 = 0 是手臂伸直的奇异位形。
- 笛卡尔直线跟踪：末端从 (0.35, 0) 沿 +x 以 0.1 m/s 走到 (0.549, 0)（离全伸直的 0.55 m 只差 1 mm），关节速度上限 2 rad/s，步长 1 ms，
  控制律 q̇ = J⁺ (v_des + 5·(目标 − 实际))；J⁺ 是 J⁻¹（λ = 0）或阻尼最小二乘 Jᵀ(J Jᵀ + λ² I)⁻¹。记录末端最终误差和需要的最大关节速度。
- 接触：刚性无摩擦桌面，接触点可横向滑动；目标位置低于桌面 e（e 为均值 0、标准差 5 mm 的高斯，e > 0 时接触）。实际接触点留在桌面上，e 是目标误差。
  位姿取 θ = (−20°, 90°)。关节刚度 k = 1000 N·m/rad 时，柔度 C = JJᵀ/k，横向力为零，法向刚度为 1/C_yy；横向固定时才用 K_yy。
  也可以直接设笛卡尔法向刚度。力 = 法向刚度 × e；力上限 30 N 为本章设定；统计只算 e > 0。
"""

import argparse
import math
import random
import sys
from pathlib import Path

L1, L2 = 0.30, 0.25
LINK_R = 0.02
OBSTACLES = [(0.38, 0.16, 0.06)]
START = (math.radians(-30.0), math.radians(50.0))
GOAL = (math.radians(40.0), math.radians(45.0))
STEP = 0.5
EDGE_MIN_ANGLE = 1e-5
PATH_CHECK_STEP = 1e-3
GOAL_BIAS = 0.20
PLAN_SAMPLES = [25, 50, 100, 200, 400]
PLAN_SEEDS = 100
OMEGA_MAX = 2.0
V_DES = 0.10
TRACK_FROM, TRACK_TO = 0.35, 0.549
TRACK_DT = 1e-3
TRACK_GAIN = 5.0
LAMBDAS = [0.0, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2]
JOINT_STIFFNESS = 1000.0
CONTACT_POSE = (math.radians(-20.0), math.radians(90.0))
PRESS_SIGMA = 0.005
FORCE_LIMIT = 30.0
CONTACT_TRIALS = 20000
CONTACT_SETTINGS = [0.0, 2000.0, 200.0]


def fk(t1, t2):
    return (L1 * math.cos(t1) + L2 * math.cos(t1 + t2), L1 * math.sin(t1) + L2 * math.sin(t1 + t2))


def elbow(t1):
    return (L1 * math.cos(t1), L1 * math.sin(t1))


def seg_dist(p, q, c):
    dx, dy = q[0] - p[0], q[1] - p[1]
    L2_ = dx * dx + dy * dy
    t = 0.0 if L2_ < 1e-12 else max(0.0, min(1.0, ((c[0] - p[0]) * dx + (c[1] - p[1]) * dy) / L2_))
    return math.hypot(p[0] + t * dx - c[0], p[1] + t * dy - c[1])


def clearance(t1, t2):
    """两根胶囊连杆到所有圆盘的最小有符号间隙，单位米。"""
    base, el, tip = (0.0, 0.0), elbow(t1), fk(t1, t2)
    return min(min(seg_dist(base, el, (ox, oy)), seg_dist(el, tip, (ox, oy))) - r - LINK_R
               for ox, oy, r in OBSTACLES)


def collides(t1, t2):
    return clearance(t1, t2) <= 0.0


def carrying_gap(q):
    """图 10.7，手尖携带一只等大圆杯，只查这一姿态与桌上杯子的间隙。"""
    x, y, r = OBSTACLES[0]
    return min(clearance(*q), math.dist(fk(*q), (x, y)) - 2 * r)


def edge_free(a, b):
    """以位移上界证明整段安全；精度不足的擦边情况保守拒绝。"""
    if collides(*a) or collides(*b):
        return False
    pending = [(a, b)]
    while pending:
        left, right = pending.pop()
        mid = ((left[0] + right[0]) / 2, (left[1] + right[1]) / 2)
        gap = clearance(*mid)
        if gap <= 0.0:
            return False
        d1, d2 = right[0] - left[0], right[1] - left[1]
        # 从中点到段内任一点，第一节至多移动 L1*|d1|/2，
        # 第二节再加 L2*|d1+d2|/2；距离函数的变化不超过该上界。
        bound = (L1 * abs(d1) + L2 * abs(d1 + d2)) / 2
        if gap > bound + 1e-12:
            continue
        if max(abs(d1), abs(d2)) <= EDGE_MIN_ANGLE:
            return False
        pending.extend(((left, mid), (mid, right)))
    return True


def path_is_valid(path):
    """独立的加密抽查；连续安全性由 edge_free 的保守界保证。"""
    if not path or math.dist(path[0], START) > 1e-12 or math.dist(path[-1], GOAL) > 1e-12:
        return False
    for a, b in zip(path, path[1:]):
        n = max(1, math.ceil(math.dist(a, b) / PATH_CHECK_STEP))
        for i in range(n + 1):
            s = i / n
            if collides(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s):
                return False
    return True


def wrap(a):
    return (a + math.pi) % (2 * math.pi) - math.pi


def rrt(seed, samples, *, trace=None):
    """可选 trace 记录每次试探的目标、出发点、候选点及整段检查结果，供图 10.5 重放。"""
    rng = random.Random(seed)
    nodes = [START]
    parent = [-1]
    for k in range(samples):
        target = GOAL if rng.random() < GOAL_BIAS else (rng.uniform(-math.pi, math.pi), rng.uniform(-math.pi, math.pi))
        i = min(range(len(nodes)), key=lambda j: (nodes[j][0] - target[0]) ** 2 + (nodes[j][1] - target[1]) ** 2)
        a = nodes[i]
        d = math.hypot(target[0] - a[0], target[1] - a[1])
        s = min(1.0, STEP / d) if d > 1e-9 else 0.0
        new = (a[0] + (target[0] - a[0]) * s, a[1] + (target[1] - a[1]) * s)
        safe = edge_free(a, new)
        if trace is not None:
            trace.append((target, a, new, safe))
        if not safe:
            continue
        nodes.append(new)
        parent.append(i)
        if math.hypot(new[0] - GOAL[0], new[1] - GOAL[1]) < STEP and edge_free(new, GOAL):
            path = [GOAL]
            j = len(nodes) - 1
            while j >= 0:
                path.append(nodes[j])
                j = parent[j]
            path.reverse()
            if not path_is_valid(path):
                raise RuntimeError("RRT 返回路径未通过独立碰撞检查")
            return path, k + 1
    return None, samples


def path_length(path):
    return sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(path[:-1], path[1:]))


def planning_table(seeds=PLAN_SEEDS):
    rows = []
    for n in PLAN_SAMPLES:
        ok, lengths = 0, []
        for sd in range(seeds):
            path, _ = rrt(sd, n)
            if path:
                ok += 1
                lengths.append(path_length(path))
        rows.append((n, ok, seeds, sum(lengths) / len(lengths) if lengths else float("nan")))
    return rows


def straight_line_collides():
    n = 200
    return any(collides(START[0] + (GOAL[0] - START[0]) * i / n, START[1] + (GOAL[1] - START[1]) * i / n) for i in range(n + 1))


def cspace_map(res=120):
    grid = []
    for j in range(res):
        t2 = -math.pi + 2 * math.pi * (j + 0.5) / res
        grid.append([collides(-math.pi + 2 * math.pi * (i + 0.5) / res, t2) for i in range(res)])
    return grid


def median_rrt_path(samples=400, seeds=40):
    found = []
    for sd in range(seeds):
        path, _ = rrt(sd, samples)
        if path:
            found.append(path)
    found.sort(key=path_length)
    return found[len(found) // 2]


def jac(t1, t2):
    s1, c1, s12, c12 = math.sin(t1), math.cos(t1), math.sin(t1 + t2), math.cos(t1 + t2)
    return [[-L1 * s1 - L2 * s12, -L2 * s12], [L1 * c1 + L2 * c12, L2 * c12]]


def det2(m):
    return m[0][0] * m[1][1] - m[0][1] * m[1][0]


def inv2(m, lam=0.0):
    if lam:
        a = [[m[0][0] * m[0][0] + m[0][1] * m[0][1] + lam * lam, m[0][0] * m[1][0] + m[0][1] * m[1][1]],
             [m[0][0] * m[1][0] + m[0][1] * m[1][1], m[1][0] * m[1][0] + m[1][1] * m[1][1] + lam * lam]]
        d = det2(a)
        ainv = [[a[1][1] / d, -a[0][1] / d], [-a[1][0] / d, a[0][0] / d]]
        return [[m[0][0] * ainv[0][0] + m[1][0] * ainv[1][0], m[0][0] * ainv[0][1] + m[1][0] * ainv[1][1]],
                [m[0][1] * ainv[0][0] + m[1][1] * ainv[1][0], m[0][1] * ainv[0][1] + m[1][1] * ainv[1][1]]]
    d = det2(m)
    return [[m[1][1] / d, -m[0][1] / d], [-m[1][0] / d, m[0][0] / d]]


def ik_branch(x, y):
    d2 = x * x + y * y
    c2 = (d2 - L1 * L1 - L2 * L2) / (2 * L1 * L2)
    t2 = math.acos(max(-1.0, min(1.0, c2)))
    t1 = math.atan2(y, x) - math.atan2(L2 * math.sin(t2), L1 + L2 * math.cos(t2))
    return t1, t2


def box_goals(far=False):
    """图 10.7 的两个可达位置，各有一对关于肩到手尖连线对称的解。"""
    x, y = 0.38, 0.31 if far else 0.26
    a, b = ik_branch(x, y)
    return [(a, b), (2 * math.atan2(y, x) - a, -b)]


def track(lam):
    t1, t2 = ik_branch(TRACK_FROM, 0.0)
    px = TRACK_FROM
    steps = int(round((TRACK_TO - TRACK_FROM) / V_DES / TRACK_DT))
    max_demand = 0.0
    for k in range(steps):
        target = TRACK_FROM + V_DES * (k + 1) * TRACK_DT
        x, y = fk(t1, t2)
        J = jac(t1, t2)
        if abs(det2(J)) < 1e-9 and lam == 0.0:
            return float("inf"), float("inf")
        v = (V_DES + TRACK_GAIN * (target - x), TRACK_GAIN * (0.0 - y))
        Ji = inv2(J, lam)
        w = (Ji[0][0] * v[0] + Ji[0][1] * v[1], Ji[1][0] * v[0] + Ji[1][1] * v[1])
        max_demand = max(max_demand, abs(w[0]), abs(w[1]))
        w = (max(-OMEGA_MAX, min(OMEGA_MAX, w[0])), max(-OMEGA_MAX, min(OMEGA_MAX, w[1])))
        t1 += w[0] * TRACK_DT
        t2 += w[1] * TRACK_DT
    x, y = fk(t1, t2)
    return math.hypot(x - TRACK_TO, y), max_demand


def demand_vs_theta2():
    rows = []
    for deg in [90, 60, 45, 30, 20, 10, 5, 2]:
        t2 = math.radians(deg)
        r = math.hypot(L1 + L2 * math.cos(t2), L2 * math.sin(t2))
        t1 = -math.atan2(L2 * math.sin(t2), L1 + L2 * math.cos(t2))
        Ji = inv2(jac(t1, t2))
        w = max(abs(Ji[0][0]) * V_DES, abs(Ji[1][0]) * V_DES)
        rows.append((deg, r, abs(det2(jac(t1, t2))), w))
    return rows


def normal_stiffness(k_joint, pose=CONTACT_POSE, lateral_fixed=False):
    J = jac(*pose)
    A = [[J[0][0] * J[0][0] + J[0][1] * J[0][1], J[0][0] * J[1][0] + J[0][1] * J[1][1]],
         [J[0][0] * J[1][0] + J[0][1] * J[1][1], J[1][0] * J[1][0] + J[1][1] * J[1][1]]]
    if lateral_fixed:
        return k_joint * A[0][0] / det2(A)
    return k_joint / A[1][1]


def contact_stats(K_cart, trials=CONTACT_TRIALS):
    k_eff = normal_stiffness(JOINT_STIFFNESS) if K_cart == 0 else K_cart
    rng = random.Random(10)
    forces = sorted(k_eff * e for e in (rng.gauss(0, PRESS_SIGMA) for _ in range(trials)) if e > 0)
    over = sum(1 for f in forces if f > FORCE_LIMIT) / len(forces)
    return k_eff, forces[len(forces) // 2], forces[int(len(forces) * 0.95)], over


def pad(text, w):
    return text + " " * max(0, w - sum(2 if ord(ch) > 127 else 1 for ch in text))


def print_all(seeds):
    t1, t2 = math.radians(30), math.radians(45)
    J = jac(t1, t2)
    print(f"手算例子：θ = (30°, 45°)，末端 ({fk(t1, t2)[0]:.3f}, {fk(t1, t2)[1]:.3f}) m")
    print(f"  J = [[{J[0][0]:.3f}, {J[0][1]:.3f}], [{J[1][0]:.3f}, {J[1][1]:.3f}]]，det J = {det2(J):.4f}（L1·L2·sin θ2 = {L1 * L2 * math.sin(t2):.4f}）")
    Ji = inv2(J)
    w = (Ji[0][0] * V_DES, Ji[1][0] * V_DES)
    print(f"  末端要沿 +x 走 {V_DES} m/s：关节速度 (θ̇1, θ̇2) = ({w[0]:.3f}, {w[1]:.3f}) rad/s")
    print("\n接近奇异位形（末端沿 +x、0.1 m/s、手臂在 x 轴上）所需的关节速度：")
    print(pad("θ2", 8) + pad("末端距基座 m", 14) + pad("|det J|", 10) + "最大关节速度 rad/s")
    for deg, r, d, wmax in demand_vs_theta2():
        print(pad(f"{deg}°", 8) + pad(f"{r:.3f}", 14) + pad(f"{d:.4f}", 10) + f"{wmax:.2f}")
    print(f"\n关节空间直线插值是否碰撞：{straight_line_collides()}")
    print(f"\nRRT 成功率（每个采样数 {seeds} 个种子）：")
    for n, ok, tot, plen in planning_table(seeds):
        print(f"  采样 {n:4d}：{ok}/{tot}，成功路径平均关节空间长度 {plen:.2f} rad")
    print("\n笛卡尔直线跟踪（终点距全伸直 1 mm，关节速度上限 2 rad/s）：")
    print(pad("λ", 8) + pad("末端最终误差 mm", 18) + "需要的最大关节速度 rad/s")
    for lam in LAMBDAS:
        err, dem = track(lam)
        print(pad(f"{lam:g}" if lam else "0（J⁻¹）", 8) + pad(f"{err * 1000:.1f}", 18) + f"{dem:.1f}")
    print(f"\n接触（压入深度 e ~ N(0, {PRESS_SIGMA * 1000:.0f} mm)，只统计 e > 0 的次数；力上限 {FORCE_LIMIT:g} N，共 {CONTACT_TRIALS} 次）：")
    print(pad("设置", 28) + pad("等效刚度 N/m", 16) + pad("压到时力的中位数 N", 20) + pad("第 95 百分位 N", 16) + "超限比例（压到时）")
    for K in CONTACT_SETTINGS:
        k_eff, med, p95, over = contact_stats(K)
        name = f"关节刚度 {JOINT_STIFFNESS:g} N·m/rad" if K == 0 else f"笛卡尔刚度 {K:g} N/m"
        print(pad(name, 28) + pad(f"{k_eff:.0f}", 16) + pad(f"{med:.1f}", 20) + pad(f"{p95:.1f}", 16) + f"{over * 100:.1f}%")


def write_csv(path, seeds):
    lines = ["kind,setting,value1,value2,value3"]
    for n, ok, tot, plen in planning_table(seeds):
        lines.append(f"plan,{n},{ok},{tot},{plen:.3f}")
    for lam in LAMBDAS:
        err, dem = track(lam)
        lines.append(f"track,{lam:g},{err:.5f},{dem:.3f},")
    for deg, r, d, wmax in demand_vs_theta2():
        lines.append(f"demand,{deg},{r:.4f},{d:.5f},{wmax:.3f}")
    for K in CONTACT_SETTINGS:
        k_eff, med, p95, over = contact_stats(K)
        lines.append(f"contact,{K:g},{k_eff:.1f},{med:.2f},{over:.8f}")
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--csv")
    ap.add_argument("--plan", type=int)
    group = ap.add_mutually_exclusive_group()
    group.add_argument("--seeds", type=int, default=PLAN_SEEDS)
    group.add_argument("--seed", type=int, help="与 --plan 合用，检查一条路径")
    ap.add_argument("--track", type=float)
    ap.add_argument("--contact", type=float)
    args = ap.parse_args()
    if args.seed is not None:
        if args.plan is None or args.plan < 1:
            ap.error("--seed 需要指定正整数预算 --plan")
        path, count = rrt(args.seed, args.plan)
        result = f"第 {count} 次找到路径，长度 {path_length(path):.2f} rad" if path else f"{count} 次内未找到路径"
        print(f"种子 {args.seed}，{result}")
    elif args.plan:
        ok = sum(1 for sd in range(args.seeds) if rrt(sd, args.plan)[0])
        print(f"RRT，采样 {args.plan}：成功 {ok}/{args.seeds}")
    elif args.track is not None:
        err, dem = track(args.track)
        print(f"λ = {args.track:g}：末端最终误差 {err * 1000:.1f} mm，需要的最大关节速度 {dem:.1f} rad/s")
    elif args.contact is not None:
        k_eff, med, p95, over = contact_stats(args.contact)
        print(f"等效刚度 {k_eff:.0f} N/m：压到时力的中位数 {med:.1f} N，第 95 百分位 {p95:.1f} N，超过 {FORCE_LIMIT:g} N 的比例 {over * 100:.1f}%")
    else:
        print_all(args.seeds)
        if args.csv:
            write_csv(args.csv, args.seeds)


if __name__ == "__main__":
    main()
