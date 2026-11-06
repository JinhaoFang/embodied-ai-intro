"""
第 3 章的结构图：图 3.2 物理步、渲染帧、策略步三种时钟；图 3.4 教学 URDF 的连杆与关节；图 3.5 工具的职责层次与示例组合（依赖分层，不是运行先后）。
依据：既有平台资料（2026-10-14/15）与 MuJoCo、Newton 官方文档（2026-11-06），见 docs/resources.md。
左列保留原 RoboDojo / Isaac Sim 5.1 组合，不把 Newton 的其他工作流画进这条固定依赖；Newton 的位置在图底说明。
数据图 3.3 由 experiments/ch03_sim_loop_minimal.py 生成；图 3.6 在 figures/ch03_shapes.py。
图 3.2 的数字：物理 100 步/秒、渲染 30 帧/秒时每帧的物理步数为 3、3、4 循环（Isaac Sim 文档的例子，与 experiments/ch03_sim_loop_minimal.py --clocks 一致），
每 10 个物理步一次策略决策来自 Isaac Lab 文档字符串的 decimation 例子；图 3.4 的结构来自 experiments/assets/two_link_arm.urdf（教学用，不是真实机器人）。
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import math  # noqa: E402
from figstyle import Figure, INK, INK_2, INK_3, PANEL, ROLES, RULE, WHITE, tint  # noqa: E402


def clocks():
    W, H = 920, 412
    f = Figure("fig-3-2-three-clocks", W, H,
               title="物理步、渲染帧、策略步各按自己的节奏走，不必对齐",
               subtitle="示意：物理 100 步/秒，渲染 30 帧/秒，每 10 个物理步做一次策略决策；横轴是 0.2 秒",
               evidence="计算 · ch03 脚本 --clocks；Isaac Sim、Isaac Lab 文档的例子",
               alt=("三行时间轴，横轴 0 到 0.2 秒。第一行物理步，每 0.01 秒一步，共 20 步。第二行渲染帧，每 1/30 秒一帧，"
                    "相邻两帧之间的物理步数依次是 3、3、4、3、3、4，不均匀。第三行策略步，每 10 个物理步即每 0.1 秒做一次决策。"))
    x0, x1, tmax = 170, 860, 0.2

    def X(t):
        return x0 + (x1 - x0) * t / tmax

    rows = [(150, "物理步", "100 步/秒", ROLES["env"][1]), (232, "渲染帧", "30 帧/秒", INK_3), (314, "策略步", "10 次/秒", ROLES["policy"][1])]
    for y, name, sub, color in rows:
        f.text(24, y + 2, name, 15, bold=True)
        f.text(24, y + 22, sub, 13, INK_2)
        f.polyline([(x0, y), (x1, y)], RULE, 2, layer="back")
    for k in range(0, 21):
        x = X(k * 0.01)
        f.polyline([(x, 138), (x, 162)], ROLES["env"][1], 2.2)
    for t_ms in (0, 100, 200):
        x = X(t_ms / 1000)
        f.polyline([(x, 106), (x, 330)], INK_3, 1.2, "4 4", layer="back")
    frames = [k / 30 for k in range(0, 7)]
    for t in frames:
        f.dot(X(t), 232, 7, INK_2)
    counts = []
    for a, b in zip(range(0, 6), range(1, 7)):
        n = int(math.floor(b * 100 / 30 + 1e-9)) - int(math.floor(a * 100 / 30 + 1e-9))
        counts.append(n)
        mid = (X(frames[a]) + X(frames[b])) / 2
        f.text(mid, 214, f"{n} 步", 13, INK, anchor="middle", bold=True)
    for t in (0.0, 0.1, 0.2):
        f.dot(X(t), 314, 8, ROLES["policy"][1])
    f.text(X(0.05), 296, "决策 → 动作", 13, INK_2, anchor="middle")
    f.text(X(0.15), 296, "决策 → 动作", 13, INK_2, anchor="middle")
    f.text(x0 + 10, 112, f"每帧含的物理步数：{'、'.join(str(n) for n in counts)}（不均匀）", 13, INK_2, halo=True)
    for t in (0, 0.05, 0.1, 0.15, 0.2):
        f.text(X(t), 352, f"{t:g}", 12, INK_2, anchor="middle")
    f.text(x0 - 8, 352, "秒", 12, INK_2, anchor="end")
    assert counts == [3, 3, 4, 3, 3, 4]
    return f


def urdf_tree():
    W, H = 920, 470
    f = Figure("fig-3-4-urdf-tree", W, H,
               title="URDF 把机器人写成一棵树：连杆是节点，关节是连接",
               subtitle="教学用的两节手臂 two_link_arm.urdf，关节取 (90°, −90°) 时手在 (0.25, 0.30) m",
               evidence="源码 · two_link_arm.urdf，教学用，不是真实机器人",
               alt=("左边是 URDF 的树：连杆 base 经转动关节 shoulder 连到 link1，link1 经转动关节 elbow 连到 link2，"
                    "link2 经固定关节 wrist_fixed 连到 hand，共 4 个连杆、3 个关节，自由度 2。右边是同一只手臂在平面内的样子："
                    "shoulder 取 90° 时 link1 沿 y 方向伸出 0.30 米，elbow 取 −90° 时 link2 沿 x 方向伸出 0.25 米，手在 (0.25, 0.30)。"))
    f.text(24, 108, "连杆（link）与关节（joint）", 15, bold=True)
    bw, bh = 150, 44
    xs, ys = 40, [136, 210, 284, 358]
    names = [("base", "底座"), ("link1", "第一节"), ("link2", "第二节"), ("hand", "手")]
    for (n, sub), y in zip(names, ys):
        f.box(xs, y, bw, bh, n, sub=sub, role="env", mono=True)
    joints = [("shoulder", "转动，绕 z 轴", "revolute"), ("elbow", "转动，绕 z 轴", "revolute"), ("wrist_fixed", "固定，不动", "fixed")]
    for i, (n, sub, kind) in enumerate(joints):
        ya, yb = ys[i] + bh, ys[i + 1]
        f.arrow([(xs + bw / 2, ya), (xs + bw / 2, yb)], head=True, kind="data")
        f.text(xs + bw / 2 + 14, (ya + yb) / 2 + 5, n, 13, INK, bold=True, mono=True)
    f.text(24, 442, "4 个连杆、3 个关节，自由度 2：固定关节不让任何东西动", 13, INK_2)

    ox, oy, s = 600, 360, 360.0

    def P(x, y):
        return ox + x * s, oy - y * s

    f.back.append(f'<rect x="372" y="96" width="524" height="304" rx="10" fill="{PANEL}" stroke="{RULE}" stroke-width="1.5"/>')
    f.text(396, 124, "俯视：关节取 (90°, −90°)", 15, bold=True)
    base, elbow, hand = P(0, 0), P(0, 0.30), P(0.25, 0.30)
    f.polyline([(base[0] - 60, base[1]), (base[0] + 150, base[1])], INK_3, 1.2, "4 4")
    f.polyline([(base[0], base[1] + 20), (base[0], base[1] - 150)], INK_3, 1.2, "4 4")
    f.polyline([base, elbow], ROLES["env"][1], 9)
    f.polyline([elbow, hand], ROLES["env"][1], 9)
    f.body.append(f'<rect x="{hand[0] - 2:.1f}" y="{hand[1] - 11:.1f}" width="22" height="22" rx="3" fill="{ROLES["env"][1]}"/>')
    f.dot(base[0], base[1], 9, WHITE)
    f.dot(base[0], base[1], 9, INK, hollow=True)
    f.dot(elbow[0], elbow[1], 9, WHITE)
    f.dot(elbow[0], elbow[1], 9, INK, hollow=True)
    f.text(base[0] + 16, base[1] + 26, "shoulder（基座处）", 13, INK, mono=False)
    f.text(elbow[0] - 14, elbow[1] - 14, "elbow", 13, INK, anchor="end")
    f.text(base[0] - 12, (base[1] + elbow[1]) / 2, "link1  0.30 m", 13, INK, anchor="end")
    f.text((elbow[0] + hand[0]) / 2, elbow[1] - 18, "link2  0.25 m", 13, INK, anchor="middle")
    f.text(hand[0] + 28, hand[1] + 5, "hand (0.25, 0.30)", 13, INK)
    f.text(base[0] + 156, base[1] + 5, "x", 13, INK_2)
    f.text(base[0] - 6, base[1] - 156, "y", 13, INK_2, anchor="end")
    return f


def platform_layers():
    W, H = 920, 700
    f = Figure("fig-3-5-platform-layers", W, H,
               title="先分清工具的层次，再看具体组合",
               subtitle="上下位置表示依赖，不是运行先后；三列是示例组合，Newton 的位置见图底",
               evidence="文档归纳 · 2026-10-14/15、11-06 核验",
               alt=("依赖分层图，六行：策略、策略接口、任务集与基准、学习框架、仿真器、物理引擎。"
                    "第一列是原 RoboDojo 路径：PhysX、Isaac Sim 5.1、Isaac Lab、RoboDojo。"
                    "第二列是 SAPIEN 路径：PhysX 5、SAPIEN、RoboTwin 2.0。"
                    "第三列 MuJoCo 一格跨仿真器和物理引擎两行，上方由任务与学习库组织。"
                    "图底说明 Newton 是可独立使用的物理引擎，基于 Warp，可经求解器使用 MuJoCo Warp。"
                    "XPolicyLab 在两个基准之上连接策略。"))
    rows = [("策略", "被训练、被评测的模型"), ("策略接口", "把策略接到基准上"), ("任务集 / 基准", "出题、判分"),
            ("学习框架", "并行环境、训练接口"), ("仿真器", "场景、传感器、渲染"), ("物理引擎", "算力、关节、碰撞")]
    y0, rh, gap = 88, 74, 14
    ry = [y0 + i * (rh + gap) for i in range(len(rows))]
    for (name, desc), y in zip(rows, ry):
        f.text(24, y + 32, name, 15, bold=True)
        f.text(24, y + 52, desc, 13, "#57606A")
    c1, c2, c3 = 178, 436, 694
    cw = 238
    f.text(c1 + cw / 2, y0 - 4, "Isaac 一套", 13, "#57606A", anchor="middle")
    f.text(c2 + cw / 2, y0 - 4, "SAPIEN 一套", 13, "#57606A", anchor="middle")
    f.text(c3 + 101, y0 - 4, "MuJoCo", 13, "#57606A", anchor="middle")
    f.box(c1, ry[0], c2 + cw - c1, rh, "策略模型：你训练或下载的，例如 OpenVLA", sub="不属于任何平台；平台只出题、仿真、评测", role="policy")
    f.box(c1, ry[1], c2 + cw - c1, rh, "XPolicyLab", sub="策略作为服务，环境作为客户端；同一套适配器服务两个基准", role="neutral")
    f.box(c1, ry[2], cw, rh, "RoboDojo", sub="只评测、不训练\n仿真固定在 Isaac Sim 5.1", role="truth")
    f.box(c2, ry[2], cw, rh, "RoboTwin 2.0", sub="50 个双臂任务\n示范生成、评测脚本", role="truth")
    f.box(c1, ry[3], cw, rh, "Isaac Lab", sub="并行环境、reset / step\n对接训练库", role="env")
    f.box(c2, ry[3], cw - 52, rh, "（这层没有独立产品）", sub="reset / step 写在\nRoboTwin 自己的代码里", role="neutral", bold=False)
    f.box(c1, ry[4], cw, rh, "Isaac Sim", sub="USD 场景、RTX 传感器\n导入 URDF / MJCF", role="env")
    f.box(c2, ry[4], cw, rh, "SAPIEN", sub="RoboTwin 用它\n直接读 URDF", role="env")
    f.box(c1, ry[5], cw, rh, "PhysX", sub="RoboDojo 所用的\nIsaac Sim 5.1 路径", role="env")
    f.box(c2, ry[5], cw, rh, "PhysX 5", sub="SAPIEN 默认用它\n模拟刚体", role="env")
    f.box(c3, ry[2], 202, rh, "任务与学习库", sub="Playground、robosuite 等\n在物理之上组织环境", role="neutral", bold=False)
    f.box(c3, ry[4], 202, ry[5] + rh - ry[4], "MuJoCo",
          sub="官方自称物理引擎\n却自带模型格式、查看器、\n传感器和渲染，\n所以一格跨两行", role="env")
    for cx in (c1 + cw / 2, c2 + cw / 2):
        for i in (5, 4):
            f.arrow([(cx, ry[i]), (cx, ry[i - 1] + rh)])
    f.arrow([(c1 + cw / 2, ry[3]), (c1 + cw / 2, ry[2] + rh)])
    f.arrow([(c2 + cw - 24, ry[4]), (c2 + cw - 24, ry[2] + rh)])
    f.arrow([(c3 + 101, ry[4]), (c3 + 101, ry[2] + rh)])
    for cx in (c1 + cw / 2, c2 + cw / 2):
        f.arrow([(cx, ry[2]), (cx, ry[1] + rh)], head=False)
    f.arrow([(c1 + (c2 + cw - c1) / 2, ry[1]), (c1 + (c2 + cw - c1) / 2, ry[0] + rh)], head=False)
    f.text(24, 634, "Newton：可独立使用的物理引擎，基于 Warp，可经求解器使用 MuJoCo Warp。", 13, "#57606A")
    f.legend([("role", "policy", "策略"), ("role", "env", "环境与物理"), ("role", "truth", "真值与判分"),
              ("line", "data", "建在……之上"), ("role", "neutral", "接口或说明")], y=H - 22)
    return f


def build(out_dir):
    return [clocks().save(out_dir), urdf_tree().save(out_dir), platform_layers().save(out_dir)]


if __name__ == "__main__":
    for p in build(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "docs" / "assets"):
        print(p)
