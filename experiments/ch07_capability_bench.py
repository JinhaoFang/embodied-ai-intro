"""第 7 章最小实验：能力台架。把“送杯子”压成一个二维玩具世界，让每一项能力都能单独关掉或降级，看缺了哪项、怎样失败。

用途：为 docs/chapters/ch07.md 提供数字；figures/ch07.py 调用本脚本的函数，绘制图 7.2（世界与一次运行）、图 7.3（拿掉一项能力后的成功率）、图 7.4（估计器在杯子被挪走后的误差）。
重要边界：这是纯 Python 的玩具模型，不是 RoboTwin，不是任何真实机器人，也不是物理引擎。参数是本章为了让现象看得清楚而设定的，
          结果说明“能力之间怎样依赖”，不说明任何真实系统的成功率大小。机器人自己的位置在有反馈时视为已知；第 8 章替换物体测量，不模拟机器人定位。
依赖：仅 Python 3 标准库（random、heapq、math、argparse、multiprocessing）；随机数由种子决定，结果可复现，与进程数无关。
运行：python3 -I experiments/ch07_capability_bench.py                     （8 种配置 × 3 种场景，每格 100 局；单核约 40 秒，加 --jobs 8 约 10 秒）
      python3 -I experiments/ch07_capability_bench.py --episodes 200 --jobs 8 --csv experiments/data/ch07_capability_ablation.csv
      python3 -I experiments/ch07_capability_bench.py --one 全部具备 静态 --seed 3      （逐秒打印一局）
      python3 -I experiments/ch07_capability_bench.py --run est=single control=open --scenario 椅子被挪    （自选组合，可用的写法见错误提示）
      python3 -I experiments/ch07_capability_bench.py --run control=open exec=perfect --episodes 200    （执行完全准确时，没有反馈的控制怎样）
      python3 -I experiments/ch07_capability_bench.py --estimators              （杯子被挪走后估计器的平均误差）
      python3 -I experiments/ch07_capability_bench.py --blind [--reveal]        （第 7 章选读：三个只标了 A、B、C 的系统，每个都与“全部具备”只差一项能力；种子与上表不同）
输出：终端打印；--csv 写每个（配置，场景）的汇总。

世界（单位：米、秒；步长 0.1 s，单局限时 45 s）：
- 地面 10 × 6。机器人从 (1, 1) 出发，圆盘半径 0.3，反馈控制的最大指令速度 0.6 m/s。杯子在厨房区域随机（x 7.4–8.6，y 4.2–5.4），杯垫固定在 (1.5, 5.0)。
- 指令只告诉机器人“杯子在厨房桌上”，对应先验 (8.0, 4.8)，标准差 0.7 m。三把椅子（半径 0.45）：一把大致在出发点与杯子之间，
  一把大致在杯子与杯垫之间，一把在杯子附近、偏向出发点一侧，会挡住从那边看杯子的视线。
- 感知：相机范围 5 m，视线被椅子挡住就看不见；测得的杯子位置带高斯噪声，每个坐标的标准差 0.08 + 0.08 × 距离（米）；椅子位置标准差 0.05。
- 抓取：计划停在离估计位置 0.2 m 处，实际停下时估计与车位都可能已有变化，随后用 1 s 尝试抓取。机械手伸向估计的位置：杯子要在手臂够得到的 0.45 m 以内，
  估计位置离真实位置不超过 0.06 m（夹爪的容差），成功时仍有 15% 概率滑脱（与感知无关）。抓住后杯子随机器人移动，到杯垫处松手；
  松手后杯子离杯垫不超过 0.3 m 才算真正成功。
- 机器人圆盘与椅子圆盘重叠（中心距小于 0.75 m）算碰撞，局终止。
- 场景：静态；椅子被挪（第 6 s，一把椅子被放到机器人正前方 1.6 m）；杯子被挪（第 13 s，未拿起时尝试挪 1.2 m，找不到符合边界与椅子距离约束的落点就保留原位）。
  第 13 s 时有些局已结束，有些局还没有新落点。记录是否实际移动见 ch07_web_traces.py。

能力与降级（每行只改一项，其余保持“全部具备”）：
- 估计器：真值（直接读环境）；只看当前一帧（看不见就退回先验）；卡尔曼估计且 q = 0（记得住、不遗忘）；卡尔曼估计且 q = 1e-4 m²/步（记得住，也会随新测量更新）。
  卡尔曼估计把先验与每次测量按方差加权：增益 K = P / (P + R)，R 是这次测量的方差、随距离增大；P 是估计的方差，每步加 q；更新后 P ← (1 − K) P。
- 任务层：有限状态机（接近 → 抓取 → 运送 → 松手；抓取前要求估计距离不超过 0.3 m、标准差不超过 0.1 m；抓取后检查是否抓住，没抓住就重新接近）；
  脚本（走完接近路线就抓，抓完直接运送，不检查、不重试）。
  另有拆开两项改动的对照。planner=no_gate 只取消出手前距离和标准差检查，planner=no_retry 只取消抓后据结果重试。
- 运动规划：A*（栅格 0.25 m，障碍膨胀到 0.9 m）；直线（不绕障）。重新规划：地图变化或目标移动超过 0.5 m 时重算；关掉后路径只在进入这一段时算一次，
  只把终点跟着估计移动。
- 执行模型：所有配置使用相同的速度比例误差 0.9–1.1、每局固定的朝向偏差（标准差 3°）和每步 0.01 m 的随机滑移。
  控制只切换位置反馈：有反馈时每步按实际位置修正；无反馈时回放规划速度，并按命令积分位置。相同种子的执行参数和逐步噪声相同。
- 执行（第 7 章“执行”一环的对照）：exec=perfect 把速度比例误差、朝向偏差与滑移全部置零，表示身体完全照命令运动；随机数照常抽取，其余条件不变。
- 结果检查不是降级项：每局同时记“全部步骤走完”和“杯子真的在杯垫上”，两者的差就是只看动作是否做完会误判多少。
"""

import argparse
import heapq
import math
import random
import sys
from multiprocessing import Pool
from pathlib import Path

DT = 0.1
T_MAX = 45.0
FLOOR_W, FLOOR_H = 10.0, 6.0
START = (1.0, 1.0)
COASTER = (1.5, 5.0)
CUP_PRIOR = (8.0, 4.8)
PRIOR_SIGMA = 0.7
ROBOT_R = 0.3
CHAIR_R = 0.45
COLLIDE_DIST = ROBOT_R + CHAIR_R
PLAN_CLEARANCE = COLLIDE_DIST + 0.15
SENSE_RANGE = 5.0
NOISE_BASE, NOISE_PER_M = 0.08, 0.08
CHAIR_SIGMA = 0.05
V_MAX = 0.6
KP = 1.5
WAYPOINT_TOL = 0.15
STAND_OFF = 0.20
ARM_REACH = 0.45
GRIP_TOL = 0.06
P_SLIP = 0.15
GRASP_STEPS = 10
STD_GATE = 0.1
PLACE_TOL = 0.30
GRID = 0.25
CHAIR_T = 6.0
CUP_T = 13.0
CUP_JUMP = 1.2
CHAIR_AHEAD = 1.6
Q_TRACK = 1e-4
MAP_UPDATE_DIST = 0.3
REPLAN_TARGET_DIST = 0.5
SCALE_RANGE = (0.9, 1.1)
HEADING_SIGMA = math.radians(3.0)
SLIP_SIGMA = 0.01

TRACK_DIST = 1.5
TRACK_STEPS = 100
TRACK_JUMP_STEP = 50

FULL = dict(est="kalman", planner="fsm", motion="astar", replan=True, control="closed", exec="noisy")
CHOICES = dict(est=["oracle", "single", "kalman0", "kalman"], planner=["fsm", "script", "no_gate", "no_retry"], motion=["astar", "straight"],
               replan=["True", "False"], control=["closed", "open"], exec=["noisy", "perfect"])
CONFIGS = [
    ("全部具备", {}),
    ("估计读真值", dict(est="oracle")),
    ("估计只看当前一帧", dict(est="single")),
    ("估计不遗忘旧信息", dict(est="kalman0")),
    ("任务层不检查不重试", dict(planner="script")),
    ("路径直线不绕障", dict(motion="straight")),
    ("路径只规划一次", dict(replan=False)),
    ("控制没有位置反馈", dict(control="open")),
]
SCENARIOS = ["静态", "椅子被挪", "杯子被挪"]
OUTCOME_NAMES = {
    "success": "成功",
    "collision": "撞上椅子",
    "timeout": "超时",
    "carried_nothing": "没抓住却走完步骤",
    "misplaced": "放偏了",
}


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def unit(a, b):
    d = dist(a, b)
    return ((b[0] - a[0]) / d, (b[1] - a[1]) / d) if d > 1e-9 else (0.0, 0.0)


def segment_hits_disc(p, q, c, r):
    dx, dy = q[0] - p[0], q[1] - p[1]
    L2 = dx * dx + dy * dy
    t = 0.0 if L2 < 1e-12 else max(0.0, min(1.0, ((c[0] - p[0]) * dx + (c[1] - p[1]) * dy) / L2))
    return math.hypot(p[0] + t * dx - c[0], p[1] + t * dy - c[1]) < r


def blocked_cells(chairs):
    nx, ny = int(FLOOR_W / GRID), int(FLOOR_H / GRID)
    blocked = set()
    for i in range(nx):
        for j in range(ny):
            c = ((i + 0.5) * GRID, (j + 0.5) * GRID)
            if c[0] < ROBOT_R or c[0] > FLOOR_W - ROBOT_R or c[1] < ROBOT_R or c[1] > FLOOR_H - ROBOT_R:
                blocked.add((i, j))
                continue
            if any(dist(c, ch) < PLAN_CLEARANCE for ch in chairs):
                blocked.add((i, j))
    return blocked


def cell_of(p):
    nx, ny = int(FLOOR_W / GRID), int(FLOOR_H / GRID)
    return (min(nx - 1, max(0, int(p[0] / GRID))), min(ny - 1, max(0, int(p[1] / GRID))))


def center_of(c):
    return ((c[0] + 0.5) * GRID, (c[1] + 0.5) * GRID)


def nearest_free(cell, blocked):
    nx, ny = int(FLOOR_W / GRID), int(FLOOR_H / GRID)
    if cell not in blocked:
        return cell
    seen = {cell}
    frontier = [cell]
    while frontier:
        nxt = []
        for c in frontier:
            for di in (-1, 0, 1):
                for dj in (-1, 0, 1):
                    n = (c[0] + di, c[1] + dj)
                    if n in seen or not (0 <= n[0] < nx and 0 <= n[1] < ny):
                        continue
                    if n not in blocked:
                        return n
                    seen.add(n)
                    nxt.append(n)
        frontier = nxt
    return cell


def astar(start, goal, chairs):
    nx, ny = int(FLOOR_W / GRID), int(FLOOR_H / GRID)
    blocked = blocked_cells(chairs)
    s = nearest_free(cell_of(start), blocked)
    g = nearest_free(cell_of(goal), blocked)
    openq = [(0.0, 0.0, s)]
    best = {s: 0.0}
    parent = {}
    while openq:
        _, cost, cur = heapq.heappop(openq)
        if cur == g:
            break
        if cost > best.get(cur, 1e18):
            continue
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                if di == 0 and dj == 0:
                    continue
                n = (cur[0] + di, cur[1] + dj)
                if not (0 <= n[0] < nx and 0 <= n[1] < ny) or n in blocked:
                    continue
                if di != 0 and dj != 0 and ((cur[0] + di, cur[1]) in blocked or (cur[0], cur[1] + dj) in blocked):
                    continue
                nc = cost + math.hypot(di, dj)
                if nc < best.get(n, 1e18):
                    best[n] = nc
                    parent[n] = cur
                    heapq.heappush(openq, (nc + math.hypot(n[0] - g[0], n[1] - g[1]), nc, n))
    if g not in parent and g != s:
        return None
    cells = [g]
    while cells[-1] != s:
        cells.append(parent[cells[-1]])
    cells.reverse()
    pts = [start] + [center_of(c) for c in cells[1:-1]] + [goal]
    out = [pts[0]]
    i = 0
    while i < len(pts) - 1:
        j = len(pts) - 1
        while j > i + 1 and any(segment_hits_disc(pts[i], pts[j], ch, PLAN_CLEARANCE) for ch in chairs):
            j -= 1
        out.append(pts[j])
        i = j
    return out


def sample_world(rng):
    while True:
        cup = (rng.uniform(7.4, 8.6), rng.uniform(4.2, 5.4))
        t0, t1 = rng.uniform(0.35, 0.65), rng.uniform(0.3, 0.7)
        o0, o1 = rng.uniform(-1.8, 1.8), rng.uniform(-1.8, 1.8)

        def along(a, b, t, off):
            ux, uy = unit(a, b)
            return (a[0] + (b[0] - a[0]) * t - uy * off, a[1] + (b[1] - a[1]) * t + ux * off)

        c0 = along(START, CUP_PRIOR, t0, o0)
        c1 = along(cup, COASTER, t1, o1)
        ang = math.atan2(START[1] - cup[1], START[0] - cup[0]) + math.radians(rng.uniform(-70, 70))
        r2 = rng.uniform(1.1, 1.6)
        c2 = (cup[0] + r2 * math.cos(ang), cup[1] + r2 * math.sin(ang))
        chairs = [c0, c1, c2]
        if any(not (1.2 <= c[0] <= 8.8 and 0.9 <= c[1] <= 5.1) for c in chairs):
            continue
        if any(dist(c, p) < 1.3 for c in chairs for p in (START, COASTER)) or any(dist(c, cup) < 1.1 for c in chairs):
            continue
        if any(dist(chairs[i], chairs[j]) < 1.0 for i in range(3) for j in range(i + 1, 3)):
            continue
        if astar(START, cup, chairs) is None or astar(cup, COASTER, chairs) is None:
            continue
        return dict(cup=cup, chairs=chairs)


class OracleEstimator:
    def __init__(self):
        self.x, self.std = CUP_PRIOR, 0.0

    def update(self, z, sigma, truth):
        self.x, self.std = truth, 0.0
        return self.x, self.std


class SingleFrameEstimator:
    def __init__(self):
        self.x, self.std = CUP_PRIOR, PRIOR_SIGMA

    def update(self, z, sigma, truth):
        if z is None:
            self.x, self.std = CUP_PRIOR, PRIOR_SIGMA
        else:
            self.x, self.std = z, sigma
        return self.x, self.std


class KalmanEstimator:
    def __init__(self, q):
        self.x = list(CUP_PRIOR)
        self.P = PRIOR_SIGMA ** 2
        self.q = q

    def update(self, z, sigma, truth):
        self.P += self.q
        if z is not None:
            R = sigma ** 2
            K = self.P / (self.P + R)
            self.x = [self.x[0] + K * (z[0] - self.x[0]), self.x[1] + K * (z[1] - self.x[1])]
            self.P = (1 - K) * self.P
        return (self.x[0], self.x[1]), math.sqrt(self.P)


def make_estimator(kind):
    if kind == "oracle":
        return OracleEstimator()
    if kind == "single":
        return SingleFrameEstimator()
    return KalmanEstimator(0.0 if kind == "kalman0" else Q_TRACK)


def sense_cup(robot, cup, chairs, rng):
    d = dist(robot, cup)
    if d > SENSE_RANGE or any(segment_hits_disc(robot, cup, c, CHAIR_R) for c in chairs):
        return None, None
    sigma = NOISE_BASE + NOISE_PER_M * d
    return (cup[0] + rng.gauss(0, sigma), cup[1] + rng.gauss(0, sigma)), sigma


def trim_end(path, length):
    if len(path) < 2:
        return list(path)
    pts = list(path)
    remaining = length
    while len(pts) >= 2 and remaining > 0:
        seg = dist(pts[-2], pts[-1])
        if seg > remaining:
            u = unit(pts[-1], pts[-2])
            pts[-1] = (pts[-1][0] + u[0] * remaining, pts[-1][1] + u[1] * remaining)
            return pts
        remaining -= seg
        pts.pop()
    return pts


def path_commands(path):
    cmds = []
    for a, b in zip(path[:-1], path[1:]):
        d = dist(a, b)
        u = unit(a, b)
        n = int(round(d / (V_MAX * DT)))
        step = d / max(n, 1) / DT
        cmds.extend([(u[0] * step, u[1] * step)] * n)
    return cmds


def jump_target(cup, angle, chairs):
    for k in range(40):
        a = angle + 0.7 * k
        c = (cup[0] + CUP_JUMP * math.cos(a), cup[1] + CUP_JUMP * math.sin(a))
        if 7.0 <= c[0] <= 8.6 and 3.8 <= c[1] <= 5.4 and all(dist(c, ch) >= 1.1 for ch in chairs):
            return c
    return cup


def run_episode(seed, scenario, overrides, trace=None, hooks=None):
    cfg = dict(FULL)
    cfg.update(overrides)
    # 不改变旧的八种配置。额外对照只影响抓前或抓后其中一处。
    check_before = cfg["planner"] not in ("script", "no_gate")
    retry_after = cfg["planner"] not in ("script", "no_retry")
    hooks = hooks or {}
    sense = hooks.get("sense", sense_cup)
    rng = random.Random(seed)
    world = sample_world(rng)
    scale = rng.uniform(*SCALE_RANGE)
    heading = rng.gauss(0, HEADING_SIGMA)
    if cfg["exec"] == "perfect":
        scale, heading = 1.0, 0.0
    jump_angle = rng.uniform(0, 2 * math.pi)
    sense_rng = random.Random(seed * 7919 + 13)
    act_rng = random.Random(seed * 104729 + 29)
    grasp_rng = random.Random(seed * 1299709 + 31)

    cup = world["cup"]
    chairs = list(world["chairs"])
    chair_map = list(chairs)
    robot = belief = START
    holding = carried = False
    est_model = hooks["estimator"](random.Random(seed * 31 + 7)) if "estimator" in hooks else make_estimator(cfg["est"])
    est, std = CUP_PRIOR, PRIOR_SIGMA
    mode = "approach"
    path = path_goal = cmd_queue = None
    path_index = 1
    grasp_timer = grasp_attempts = 0
    grasp_est = est
    map_changed = False
    outcome = None
    claimed = False
    t = 0.0

    for step in range(int(T_MAX / DT)):
        t = step * DT
        if scenario == "椅子被挪" and abs(t - CHAIR_T) < DT / 2:
            u = unit(robot, cup)
            chairs[0] = (min(8.8, max(1.2, robot[0] + CHAIR_AHEAD * u[0])), min(5.1, max(0.9, robot[1] + CHAIR_AHEAD * u[1])))
        if scenario == "杯子被挪" and abs(t - CUP_T) < DT / 2:
            before = cup
            if not holding:
                cup = jump_target(cup, jump_angle, chairs)
            if "on_move" in hooks:
                hooks["on_move"](holding, before, cup)

        z, sigma = sense(robot, cup, chairs, sense_rng)
        est, std = est_model.update(z, sigma, cup)
        for i, c in enumerate(chairs):
            if cfg["est"] == "oracle":
                if dist(chair_map[i], c) > 1e-9:
                    chair_map[i], map_changed = c, True
            elif dist(robot, c) <= SENSE_RANGE:
                zc = (c[0] + sense_rng.gauss(0, CHAIR_SIGMA), c[1] + sense_rng.gauss(0, CHAIR_SIGMA))
                if dist(chair_map[i], zc) > MAP_UPDATE_DIST:
                    chair_map[i], map_changed = zc, True

        v_cmd = (0.0, 0.0)
        if mode in ("approach", "carry"):
            goal = est if mode == "approach" else COASTER
            trim = STAND_OFF if mode == "approach" else 0.0
            need_plan = path is None
            if not need_plan and cfg["replan"] and (map_changed or dist(path_goal, goal) > REPLAN_TARGET_DIST):
                need_plan = True
            if need_plan:
                path = trim_end(plan_path(cfg, chair_map, belief, goal), trim)
                path_goal, path_index, map_changed = goal, 1, False
                cmd_queue = path_commands(path) if cfg["control"] == "open" else None
            elif cfg["control"] == "closed" and not cfg["replan"] and len(path) >= 2 and dist(path_goal, goal) > 0.05:
                path[-1] = trim_end([path[-2], goal], trim)[-1]
                path_goal = goal

            if cfg["control"] == "closed":
                while path_index < len(path) - 1 and dist(belief, path[path_index]) < WAYPOINT_TOL:
                    path_index += 1
                wp = path[min(path_index, len(path) - 1)]
                last = path_index >= len(path) - 1
                arrived = len(path) < 2 or (last and dist(belief, wp) < 0.05)
                if not arrived:
                    s_cmd = min(V_MAX, KP * dist(belief, wp)) if last else V_MAX
                    u = unit(belief, wp)
                    v_cmd = (u[0] * s_cmd, u[1] * s_cmd)
            else:
                arrived = not cmd_queue
                if cmd_queue:
                    v_cmd = cmd_queue.pop(0)
                    arrived = not cmd_queue

            if arrived and mode == "approach":
                if check_before and dist(belief, est) > STAND_OFF + 0.1:
                    path = None
                elif not check_before or std <= STD_GATE:
                    mode, grasp_timer, path, grasp_est = "grasp", GRASP_STEPS, None, est
                    grasp_attempts += 1
            elif arrived and mode == "carry":
                carried = holding
                holding = False
                claimed = True
                if trace is not None:
                    trace.append((t, robot, cup, est, std, "done"))
                break
        elif mode == "grasp":
            grasp_timer -= 1
            if grasp_timer == 0:
                holding = dist(robot, cup) <= ARM_REACH and dist(grasp_est, cup) <= GRIP_TOL and grasp_rng.random() > P_SLIP
                mode = "carry" if (not retry_after or holding) else "approach"
                path = None
                if hasattr(est_model, "on_grasp"):
                    est_model.on_grasp(grasp_est, cup)

        noise = (act_rng.gauss(0, SLIP_SIGMA / DT), act_rng.gauss(0, SLIP_SIGMA / DT))
        if cfg["exec"] == "perfect":
            noise = (0.0, 0.0)
        if v_cmd == (0.0, 0.0):
            actual = (0.0, 0.0)
        else:
            ca, sa = math.cos(heading), math.sin(heading)
            actual = (scale * (ca * v_cmd[0] - sa * v_cmd[1]) + noise[0], scale * (sa * v_cmd[0] + ca * v_cmd[1]) + noise[1])
        robot = (robot[0] + actual[0] * DT, robot[1] + actual[1] * DT)
        belief = robot if cfg["control"] == "closed" else (belief[0] + v_cmd[0] * DT, belief[1] + v_cmd[1] * DT)
        if holding:
            cup = robot
        if trace is not None:
            trace.append((t, robot, cup, est, std, mode))
        if any(dist(robot, c) < COLLIDE_DIST for c in chairs):
            outcome = "collision"
            break

    if outcome is None:
        if not claimed:
            outcome = "timeout"
        elif dist(cup, COASTER) <= PLACE_TOL:
            outcome = "success"
        else:
            outcome = "misplaced" if carried else "carried_nothing"
    return dict(outcome=outcome, claimed=claimed, time=t, attempts=grasp_attempts, chairs=chairs, cup0=world["cup"], cup=cup)


def plan_path(cfg, chair_map, start, goal):
    if cfg["motion"] == "straight":
        return [start, goal]
    p = astar(start, goal, chair_map)
    return p if p is not None else [start, goal]


def run_cell(args):
    overrides, scenario, seeds = args
    return [run_episode(sd, scenario, overrides) for sd in seeds]


def summarize(results):
    n = len(results)
    counts = {k: 0 for k in OUTCOME_NAMES}
    for r in results:
        counts[r["outcome"]] += 1
    times = sorted(r["time"] for r in results if r["outcome"] == "success")
    return dict(n=n, counts=counts, success=counts["success"] / n,
                claimed=sum(1 for r in results if r["claimed"]) / n,
                attempts=sum(r["attempts"] for r in results) / n,
                median_time=times[len(times) // 2] if times else float("nan"))


def run_many(tasks, jobs):
    if jobs > 1:
        with Pool(jobs) as pool:
            return pool.map(run_cell, tasks)
    return [run_cell(t) for t in tasks]


def run_matrix(episodes, jobs=1):
    seeds = list(range(1, episodes + 1))
    tasks = [(overrides, sc, seeds) for _, overrides in CONFIGS for sc in SCENARIOS]
    out = run_many(tasks, jobs)
    keys = [(name, sc) for name, _ in CONFIGS for sc in SCENARIOS]
    return {k: summarize(r) for k, r in zip(keys, out)}


def width(text):
    return sum(2 if ord(ch) > 127 else 1 for ch in text)


def pad(text, w):
    return text + " " * max(0, w - width(text))


def failure_text(counts):
    return "、".join(f"{OUTCOME_NAMES[k]} {v}" for k, v in counts.items() if k != "success" and v) or "无失败"


def print_matrix(matrix, episodes):
    print(f"每格 {episodes} 局；格内为：真正成功 % / 步骤走完 % / 平均抓取次数")
    print(pad("配置", 22) + "".join(pad(sc, 26) for sc in SCENARIOS))
    for name, _ in CONFIGS:
        row = pad(name, 22)
        for sc in SCENARIOS:
            m = matrix[(name, sc)]
            row += pad(f"{m['success'] * 100:.0f} / {m['claimed'] * 100:.0f} / {m['attempts']:.2f}", 26)
        print(row)
    print()
    for name, _ in CONFIGS:
        for sc in SCENARIOS:
            m = matrix[(name, sc)]
            print(f"  {name} · {sc}：成功 {m['counts']['success']}/{m['n']}；{failure_text(m['counts'])}；成功局用时中位数 {m['median_time']:.1f} s")


def write_csv(matrix, path):
    cols = ["config", "scenario", "episodes", "success", "collision", "timeout", "carried_nothing", "misplaced", "claimed_done",
            "mean_grasp_attempts", "median_success_time_s"]
    lines = [",".join(cols)]
    for (name, sc), m in matrix.items():
        c = m["counts"]
        lines.append(",".join(str(x) for x in [name, sc, m["n"], c["success"], c["collision"], c["timeout"], c["carried_nothing"],
                                               c["misplaced"], round(m["claimed"] * m["n"]), f"{m['attempts']:.3f}", f"{m['median_time']:.1f}"]))
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text("\n".join(lines) + "\n", encoding="utf-8")


def parse_overrides(pairs):
    out = {}
    for pair in pairs:
        key, _, val = pair.partition("=")
        if key not in FULL or val not in CHOICES[key]:
            raise SystemExit(f"可用写法：{', '.join(f'{k}={{{chr(124).join(v)}}}' for k, v in CHOICES.items())}")
        out[key] = {"True": True, "False": False}.get(val, val)
    return out


def estimator_tracks(n=200):
    kinds = [("只看当前一帧", lambda: SingleFrameEstimator()), ("q = 0", lambda: KalmanEstimator(0.0)),
             ("q = 1e-4", lambda: KalmanEstimator(Q_TRACK)), ("q = 1e-3", lambda: KalmanEstimator(10 * Q_TRACK))]
    errs = {name: [0.0] * TRACK_STEPS for name, _ in kinds}
    for sd in range(1, n + 1):
        rng = random.Random(sd)
        cup = (8.0, 4.8)
        robot = (cup[0] - TRACK_DIST, cup[1])
        a = rng.uniform(0, 2 * math.pi)
        moved = (cup[0] + CUP_JUMP * math.cos(a), cup[1] + CUP_JUMP * math.sin(a))
        models = {name: make() for name, make in kinds}
        for step in range(TRACK_STEPS):
            if step == TRACK_JUMP_STEP:
                cup = moved
            z, sigma = sense_cup(robot, cup, [], rng)
            for name, _ in kinds:
                x, _ = models[name].update(z, sigma, cup)
                errs[name][step] += dist(x, cup)
    return {name: [e / n for e in series] for name, series in errs.items()}


def print_tracks(tracks):
    marks = [TRACK_JUMP_STEP - 1, TRACK_JUMP_STEP, TRACK_JUMP_STEP + 10, TRACK_JUMP_STEP + 30, TRACK_STEPS - 1]
    print(f"机器人在离杯子 {TRACK_DIST} m 处不动；第 {TRACK_JUMP_STEP} 步杯子被挪 {CUP_JUMP} m；平均误差（m），200 个种子")
    print(pad("估计器", 24) + "".join(pad(f"第 {m} 步", 12) for m in marks))
    for name, series in tracks.items():
        print(pad(name, 24) + "".join(pad(f"{series[m]:.3f}", 12) for m in marks))


def blind(reveal, episodes, jobs):
    hidden = [dict(replan=False), dict(est="kalman0"), dict(planner="script")]
    labels = ["A", "B", "C"]
    seeds = list(range(1001, 1001 + episodes))
    tasks = [(ov, sc, seeds) for ov in hidden for sc in SCENARIOS]
    out = run_many(tasks, jobs)
    k = 0
    for label, ov in zip(labels, hidden):
        print(f"系统 {label}" + (f"（与“全部具备”相比只改了：{ov}）" if reveal else ""))
        for sc in SCENARIOS:
            m = summarize(out[k])
            k += 1
            print(f"  {pad(sc, 10)}成功 {m['success'] * 100:.0f}%　步骤走完 {m['claimed'] * 100:.0f}%　平均抓取 {m['attempts']:.2f} 次　失败：{failure_text(m['counts'])}")
        print()


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--episodes", type=int, default=100)
    ap.add_argument("--jobs", type=int, default=1)
    ap.add_argument("--csv")
    ap.add_argument("--one", nargs=2, metavar=("配置", "场景"))
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--run", nargs="*", metavar="能力=取值")
    ap.add_argument("--scenario", default="静态", choices=SCENARIOS)
    ap.add_argument("--estimators", action="store_true")
    ap.add_argument("--blind", action="store_true")
    ap.add_argument("--reveal", action="store_true")
    args = ap.parse_args()
    if args.one:
        tr = []
        res = run_episode(args.seed, args.one[1], dict(CONFIGS)[args.one[0]], tr)
        for row in tr[::10]:
            print(f"t={row[0]:5.1f}  机器人=({row[1][0]:.2f},{row[1][1]:.2f})  杯子=({row[2][0]:.2f},{row[2][1]:.2f})  "
                  f"估计=({row[3][0]:.2f},{row[3][1]:.2f}) ±{row[4]:.2f}  {row[5]}")
        print({k: v for k, v in res.items() if k in ("outcome", "claimed", "time", "attempts")})
    elif args.run is not None:
        ov = parse_overrides(args.run)
        m = summarize(run_many([(ov, args.scenario, list(range(1, args.episodes + 1)))], 1)[0])
        print(f"{ov or '全部具备'} · {args.scenario}：成功 {m['counts']['success']}/{m['n']}；{failure_text(m['counts'])}；"
              f"步骤走完 {m['claimed'] * 100:.0f}%；平均抓取 {m['attempts']:.2f} 次")
    elif args.estimators:
        print_tracks(estimator_tracks())
    elif args.blind:
        blind(args.reveal, args.episodes, args.jobs)
    else:
        matrix = run_matrix(args.episodes, args.jobs)
        print_matrix(matrix, args.episodes)
        if args.csv:
            write_csv(matrix, args.csv)


if __name__ == "__main__":
    main()
