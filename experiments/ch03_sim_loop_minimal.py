"""第 3 章最小实验：仿真循环里的离散时间（落体、穿透、三种时钟）+ URDF 解析与正运动学核对。

用途：为 docs/chapters/ch03.md 第 2、3、7 节提供数字，并生成图 3.2。
重要边界：这是纯 Python 的玩具模型，不是 PhysX，不是 SAPIEN，也不是 Isaac Sim。它只演示“时间被切成一步一步”
          这件事本身带来的一般现象；任何具体引擎的行为以该引擎文档和实测为准。
依赖：仅 Python 3 标准库（math、argparse、pathlib、xml.etree.ElementTree），无随机数，结果确定。
运行：python3 -I experiments/ch03_sim_loop_minimal.py                    （全部演示，不写文件）
      python3 -I experiments/ch03_sim_loop_minimal.py --tunnel --out docs/assets   （同时生成 fig-3-2-tunneling.svg；
      画图用 tools/figstyle.py 的共享样式，python3 figures/build.py 会调用这一条重画）
      其他用法：--drop、--tunnel、--clocks、--units 单独运行一节；
      --urdf experiments/assets/two_link_arm.urdf --q shoulder=90 elbow=-90   （解析 URDF，关节值用度，给出末端位置）
输出：终端打印各节结果；--out 目录写 fig-3-2-tunneling.svg。

模型与来源：
- 落体：半隐式欧拉（先更新速度，再用新速度更新位置），重力 9.81 m/s²，从 1 m 高处自由下落，“触地”定义为某一步结束时高度 <= 0。
  解析解 t = sqrt(2h/g) = 0.4515 s、触地速度 sqrt(2gh) = 4.43 m/s，用来对照离散步长带来的偏差。
- 穿透：直径（高度）0.05 m 的小球从 80 m 高处自由下落，路上有一块 3 m 高、厚 0.01 m 的薄板。小球中心落在
  [3 - 0.005 - 0.025, 3 + 0.005 + 0.025] 内，即“小球与薄板有重叠”，才算被发现。逐步检测只看每一步结束时的位置；
  扫掠检测看这一步的起点到终点之间有没有扫过该区间（连续碰撞检测的最小化版本）。这个场景仿照 Isaac Sim 文档
  “Physics Simulation Fundamentals”里 Z=80 的快速下落例子，数值是本脚本自己设定的，不是文档中的数值。
  起点高度从 80.00 m 起每次加 0.01 m，共 65 个起点，用来说明“是否被发现取决于采样点恰好落在哪里”。
- 时钟：每一帧包含的物理步数 = floor(物理频率 × k / 帧率) − floor(物理频率 × (k−1) / 帧率)，用整数运算。
  120 步/秒对 60 帧/秒、100 步/秒对 30 帧/秒两个例子来自 Isaac Sim 文档同一页；
  decimation 的例子（仿真步长 0.01 s、策略步长 0.1 s、decimation = 10）来自 Isaac Lab `ManagerBasedEnvCfg.decimation` 的文档字符串。
- URDF：按 ROS 的 URDF 规范读取 <link>、<joint>（类型、父子、origin、axis、limit）。规范中角度为弧度、只能表示树结构。
  正运动学沿“根 → 目标连杆”的关节链，逐段乘 origin（xyz + rpy）和绕 axis 转 q 的旋转。
"""

import argparse
import math
import xml.etree.ElementTree as ET
from pathlib import Path

G = 9.81

BALL_H = 0.05
PLATE_Z, PLATE_T = 3.0, 0.01
FALL_FROM = 80.0
START_OFFSETS = [0.01 * k for k in range(65)]
TUNNEL_DTS = [(1, 60), (1, 250), (1, 1000)]
DROP_DTS = [(1, 60), (1, 250), (1, 1000), (1, 5000)]
DROP_H = 1.0

DOF_OF = {"revolute": 1, "continuous": 1, "prismatic": 1, "planar": 2, "floating": 6, "fixed": 0}


def drop(dt, h0=DROP_H):
    z, v, n = h0, 0.0, 0
    while True:
        v -= G * dt
        z += v * dt
        n += 1
        if z <= 0.0:
            return n, n * dt, -z, -v


def run_drop():
    t_ref = math.sqrt(2 * DROP_H / G)
    v_ref = math.sqrt(2 * G * DROP_H)
    print(f"[drop] 从 {DROP_H} m 自由下落；解析解 t = {t_ref:.4f} s，触地速度 = {v_ref:.3f} m/s")
    print("  步长        步数   触地时刻(s)   与解析解之差(s)   触地那一步的穿入深度(m)   触地速度(m/s)")
    for a, b in DROP_DTS:
        dt = a / b
        n, t, pen, v = drop(dt)
        print(f"  {a}/{b:<6}  {n:>5}   {t:.4f}        {t - t_ref:+.4f}           {pen:.4f}                    {v:.3f}")


def fall(dt, z0, swept):
    z, v, t = z0, 0.0, 0.0
    lo = PLATE_Z - PLATE_T / 2 - BALL_H / 2
    hi = PLATE_Z + PLATE_T / 2 + BALL_H / 2
    traj = [(t, z)]
    while z > 0.0:
        prev = z
        v -= G * dt
        z += v * dt
        t += dt
        traj.append((t, z))
        hit = (min(prev, z) <= hi and max(prev, z) >= lo) if swept else (lo <= z <= hi)
        if hit:
            return True, traj
    return False, traj


def run_tunnel():
    lo = PLATE_Z - PLATE_T / 2 - BALL_H / 2
    hi = PLATE_Z + PLATE_T / 2 + BALL_H / 2
    v_hit = math.sqrt(2 * G * (FALL_FROM - PLATE_Z))
    print(f"[tunnel] 小球高 {BALL_H} m，薄板厚 {PLATE_T} m，在 {PLATE_Z} m 高处；检测窗口宽 {hi - lo:.3f} m；"
          f"从 {FALL_FROM} m 落到板处速度约 {v_hit:.1f} m/s")
    print("  步长        单步位移(m)   逐步检测发现次数(65 个起点)   扫掠检测发现次数")
    for a, b in TUNNEL_DTS:
        dt = a / b
        d = sum(1 for o in START_OFFSETS if fall(dt, FALL_FROM + o, False)[0])
        s = sum(1 for o in START_OFFSETS if fall(dt, FALL_FROM + o, True)[0])
        print(f"  {a}/{b:<6}  {v_hit * dt:>9.3f}     {d:>3} / {len(START_OFFSETS)}                       {s:>3} / {len(START_OFFSETS)}")
    for a, b in TUNNEL_DTS[:2]:
        dt = a / b
        found, traj = fall(dt, FALL_FROM, False)
        above = [z for _, z in traj if z > hi]
        below = [z for _, z in traj if z < lo]
        if above and below:
            print(f"  例（起点 {FALL_FROM:.2f} m，步长 {a}/{b}）：最后一步在板上方 z = {above[-1]:.3f} m，"
                  f"下一步已在板下方 z = {below[0]:.3f} m，板在 {PLATE_Z} m：" +
                  ("中间没有任何一步落在检测窗口内" if not found else "这一次有一步落在了检测窗口内"))


def steps_per_frame(phys_hz, fps, frames):
    out, prev = [], 0
    for k in range(1, frames + 1):
        cur = (phys_hz * k) // fps
        out.append(cur - prev)
        prev = cur
    return out


def run_clocks():
    print("[clocks] 每一帧里有几个物理步（前 12 帧）")
    for phys, fps in [(120, 60), (100, 30), (250, 25), (250, 30)]:
        seq = steps_per_frame(phys, fps, 12)
        print(f"  物理 {phys} 步/秒，每秒 {fps} 帧：{seq}  （每帧平均 {phys / fps:.2f} 步）")
    sim_dt, pol_dt = 0.01, 0.1
    print(f"[clocks] decimation：仿真步长 {sim_dt} s，策略步长 {pol_dt} s → decimation = {round(pol_dt / sim_dt)}")
    print("  RoboTwin 默认物理步长 1/250 s：每秒 25 次策略决策 → 每次决策 10 个物理步；每秒 30 次 → 不是整数，见上面的 [8, 8, 9, …]")


def run_units():
    q = 2.18
    print(f"[units] 同一个数 {q}：当作弧度 = {math.degrees(q):.1f}°；误当作度 = {math.radians(q):.4f} rad（约 {q:.2f}°，几乎没动）")
    print(f"  一整圈 = 2π = {2 * math.pi:.4f} rad = 360°")


def mat_mul(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(4)) for j in range(4)] for i in range(4)]


def rot_rpy(roll, pitch, yaw):
    cr, sr, cp, sp, cy, sy = math.cos(roll), math.sin(roll), math.cos(pitch), math.sin(pitch), math.cos(yaw), math.sin(yaw)
    return [[cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr],
            [sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr],
            [-sp, cp * sr, cp * cr]]


def rot_axis(axis, angle):
    x, y, z = axis
    n = math.sqrt(x * x + y * y + z * z)
    x, y, z = x / n, y / n, z / n
    c, s = math.cos(angle), math.sin(angle)
    return [[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s],
            [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s],
            [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]]


def homogeneous(r, xyz):
    return [[r[0][0], r[0][1], r[0][2], xyz[0]],
            [r[1][0], r[1][1], r[1][2], xyz[1]],
            [r[2][0], r[2][1], r[2][2], xyz[2]],
            [0.0, 0.0, 0.0, 1.0]]


def floats(text, default):
    return tuple(float(x) for x in (text or default).split())


def load_urdf(path):
    root = ET.parse(path).getroot()
    links = [e.get("name") for e in root.findall("link")]
    joints = []
    for e in root.findall("joint"):
        origin, axis, limit = e.find("origin"), e.find("axis"), e.find("limit")
        joints.append({
            "name": e.get("name"),
            "type": e.get("type"),
            "parent": e.find("parent").get("link"),
            "child": e.find("child").get("link"),
            "xyz": floats(origin.get("xyz") if origin is not None else None, "0 0 0"),
            "rpy": floats(origin.get("rpy") if origin is not None else None, "0 0 0"),
            "axis": floats(axis.get("xyz") if axis is not None else None, "1 0 0"),
            "limit": (float(limit.get("lower", 0)), float(limit.get("upper", 0))) if limit is not None else None,
        })
    return root.get("name"), links, joints


def run_urdf(path, q_args):
    name, links, joints = load_urdf(path)
    children = [j["child"] for j in joints]
    roots = [l for l in links if l not in children]
    is_tree = len(set(children)) == len(children) and len(roots) == 1
    dof = sum(DOF_OF.get(j["type"], 0) for j in joints)
    print(f"[urdf] 机器人 {name}：{len(links)} 个连杆，{len(joints)} 个关节，自由度 {dof}；"
          f"树结构检查 {'通过' if is_tree else '不通过'}，根连杆 {roots}")
    for j in joints:
        lim = f"限位 [{j['limit'][0]:.4f}, {j['limit'][1]:.4f}] rad" if j["limit"] else "无限位"
        ax = f"轴 {j['axis']}" if DOF_OF.get(j["type"], 0) else "无转轴"
        print(f"  {j['name']:<12} {j['type']:<9} {j['parent']} → {j['child']}  {ax}  {lim}")
    q = {}
    for item in q_args:
        k, v = item.split("=")
        q[k] = math.radians(float(v))
    by_child = {j["child"]: j for j in joints}
    leaf = [l for l in links if l not in [j["parent"] for j in joints]][0]
    chain, cur = [], leaf
    while cur in by_child:
        chain.append(by_child[cur])
        cur = by_child[cur]["parent"]
    chain.reverse()
    t = homogeneous([[1, 0, 0], [0, 1, 0], [0, 0, 1]], (0.0, 0.0, 0.0))
    for j in chain:
        t = mat_mul(t, homogeneous(rot_rpy(*j["rpy"]), j["xyz"]))
        if DOF_OF.get(j["type"], 0) == 1:
            t = mat_mul(t, homogeneous(rot_axis(j["axis"], q.get(j["name"], 0.0)), (0.0, 0.0, 0.0)))
    shown = ", ".join(f"{k}={math.degrees(v):.1f}°" for k, v in q.items()) or "全部关节 0"
    print(f"  正运动学（{shown}）：连杆 {leaf} 的原点在基座坐标系 x = {t[0][3]:.4f} m, y = {t[1][3]:.4f} m, z = {t[2][3]:.4f} m")


def svg_tunneling(out):
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
    import figstyle as fs
    w, h = 880, 560
    left, right = 64, 816
    zmin, zmax = 2.4, 3.6

    def X(z):
        return left + (zmax - z) / (zmax - zmin) * (right - left)

    lo = PLATE_Z - PLATE_T / 2 - BALL_H / 2
    hi = PLATE_Z + PLATE_T / 2 + BALL_H / 2
    v = math.sqrt(2 * G * (FALL_FROM - PLATE_Z))
    f = fs.Figure("fig-3-2-tunneling", w, h, title="步长太大时，两步之间小球已经整个穿过了薄板",
                  subtitle="每个点是仿真器在一步结束时“看到”的小球高度；小球从左（高）向右（低）落下",
                  evidence="计算 · ch03 玩具模型，不是物理引擎",
                  alt=(f"两行散点。步长 1/60 秒时单步位移约 {v / 60:.2f} m，上一步在板上方、下一步已在板下方，没有一步落进检测窗口，"
                       f"碰撞没被发现；步长 1/1000 秒时单步位移约 {v / 1000:.2f} m，点足够密，第一次落进窗口的那一步发现了碰撞。"))
    rows = [(1, 60, 112, fs.ROLES["fail"][1]), (1, 1000, 322, fs.SERIES[0])]
    for a, b, top, color in rows:
        dt = a / b
        found, traj = fall(dt, FALL_FROM, False)
        zs = [z for _, z in traj if zmin <= z <= zmax]
        axis_y = top + 120
        f.text(left, top - 12, f"步长 {a}/{b} 秒：单步位移约 {v * dt:.2f} m，"
               f"{'这一次被发现' if found else '从板上方直接跳到板下方，没有发现'}", 15, fs.INK, bold=True)
        f.back.append(f'<rect x="{X(hi):.1f}" y="{top}" width="{X(lo) - X(hi):.1f}" height="110" fill="{fs.tint(fs.ROLES["truth"][1])}"/>')
        f.back.append(f'<rect x="{X(PLATE_Z + PLATE_T / 2):.1f}" y="{top}" width="{max(X(PLATE_Z - PLATE_T / 2) - X(PLATE_Z + PLATE_T / 2), 2):.1f}" '
                      f'height="110" fill="{fs.INK}"/>')
        f.back.append(f'<path d="M{left},{axis_y} L{right},{axis_y}" stroke="{fs.INK_3}" stroke-width="1"/>')
        for zz in [2.4, 2.6, 2.8, 3.0, 3.2, 3.4, 3.6]:
            f.back.append(f'<path d="M{X(zz):.1f},{axis_y} L{X(zz):.1f},{axis_y + 5}" stroke="{fs.INK_3}" stroke-width="1"/>')
            f.text(X(zz), axis_y + 20, f"{zz:.1f}", 12, fs.INK_2, "middle")
        for zz in zs:
            f.dot(X(zz), top + 55, 4.5, color)
        if found:
            zl = zs[-1]
            f.front.append(f'<circle cx="{X(zl):.1f}" cy="{top + 55}" r="9" fill="none" stroke="{color}" stroke-width="1.6"/>')
            f.text(X(zl) - 12, top + 90, f"这一步第一次发现与板重叠（z = {zl:.3f} m）", 13, fs.INK, "end")
        else:
            above = [z for z in zs if z > hi]
            below = [z for z in zs if z < lo]
            f.text(X(above[-1]), top + 90, f"上一步 z = {above[-1]:.3f} m", 13, fs.INK, "middle")
            f.text(X(below[0]), top + 90, f"下一步 z = {below[0]:.3f} m", 13, fs.INK, "middle")
        f.text(X(PLATE_Z) + 36, top + 18, f"浅橙：检测窗口，宽 {hi - lo:.2f} m", 12, fs.INK_2)
        f.text(X(PLATE_Z) + 36, top + 36, f"黑色：薄板，厚 {PLATE_T} m（按比例）", 12, fs.INK_2)
    f.text(left, 492, f"横轴：高度 z（米）。小球高 {BALL_H} m，板在 {PLATE_Z} m 高处，从 {FALL_FROM:.0f} m 落到板处速度约 {v:.0f} m/s。",
           13, fs.INK_2)
    return f.save(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=None)
    ap.add_argument("--drop", action="store_true")
    ap.add_argument("--tunnel", action="store_true")
    ap.add_argument("--clocks", action="store_true")
    ap.add_argument("--units", action="store_true")
    ap.add_argument("--urdf", default=None)
    ap.add_argument("--q", nargs="*", default=[])
    args = ap.parse_args()

    chosen = args.drop or args.tunnel or args.clocks or args.units or args.urdf
    if args.drop or not chosen:
        run_drop()
    if args.tunnel or not chosen:
        run_tunnel()
    if args.clocks or not chosen:
        run_clocks()
    if args.units or not chosen:
        run_units()
    if args.urdf or not chosen:
        path = args.urdf or str(Path(__file__).resolve().parent / "assets" / "two_link_arm.urdf")
        run_urdf(path, args.q or ["shoulder=90", "elbow=-90"])
    if args.out:
        print(f"wrote {svg_tunneling(Path(args.out))}")


if __name__ == "__main__":
    main()
