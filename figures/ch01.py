"""
第 1 章的结构图：图 1.2 三把尺子（知识地图）、图 1.3 闭环与一次 step 的内部（闭环数据流）。
图 1.3 的组件位置沿用章首路线图（figures/roadmap.py）：策略在左、控制器与物理居中、成功判定在右、观测在下。
依据：RoboTwin 2.0 官方代码 commit ea8b211（place_empty_cup、_base_task.py），见 docs/resources.md。
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
from figstyle import Figure  # noqa: E402


def three_views():
    W, H = 920, 560
    f = Figure("fig-1-2-three-views", W, H,
               title="同一样东西，在三把尺子上各有一个位置",
               subtitle="三列不是互斥的分组；加粗的三格是 RoboTwin 2.0 在每把尺子上的位置",
               evidence="归纳 · 平台归类依据官方文档",
               alt=("知识地图，三列。闭环环节：任务与成功条件、感知与观测、策略、控制与执行、物理环境与反馈。"
                    "任务分支：操作、导航、移动与运动控制、交互与问答。工具生态：仿真器、机器人学习框架、"
                    "任务集与示范数据与基准、仿真与真机统一评测、现成的策略模型。RoboTwin 2.0 在三列里分别落在"
                    "任务与成功条件、操作、任务集与示范数据与基准三格。"))
    cols = [
        ("闭环环节", "系统怎么运转", [
            ("任务与成功条件", "做什么、怎样算成功", "truth", True),
            ("感知与观测", "传感器给策略看什么", "env", False),
            ("策略", "观测 → 动作的决策", "policy", False),
            ("控制与执行", "动作 → 关节运动", "env", False),
            ("物理环境与反馈", "世界变化，产生新观测", "env", False)]),
        ("任务分支", "解决什么问题", [
            ("操作 Manipulation", "抓取、放置；本手册主线", "neutral", True),
            ("导航 Navigation", "在空间中到达目标", "neutral", False),
            ("移动与运动控制", "行走、平衡、全身控制", "neutral", False),
            ("交互与问答", "带语言的探索与问答", "neutral", False)]),
        ("工具生态", "用什么实现", [
            ("仿真器", "例：Isaac Sim", "neutral", False),
            ("机器人学习框架", "例：Isaac Lab", "neutral", False),
            ("任务集 + 示范 + 基准", "例：RoboTwin 2.0", "neutral", True),
            ("仿真 + 真机统一评测", "例：RoboDojo", "neutral", False),
            ("现成的策略模型", "例：OpenVLA", "neutral", False)]),
    ]
    cw, gap, x0, y0 = 276, 18, 24, 88
    for i, (name, desc, items) in enumerate(cols):
        x = x0 + i * (cw + gap)
        f.container(x, y0, cw, 430, kind="system")
        f.text(x + cw / 2, y0 + 30, name, 16, anchor="middle", bold=True)
        f.text(x + cw / 2, y0 + 52, desc, 13, "#57606A", anchor="middle")
        for j, (label, sub, role, hit) in enumerate(items):
            f.box(x + 16, y0 + 70 + j * 70, cw - 32, 56, label, sub=sub, role=role,
                  state="focus" if hit else "built", align="left", badge="RoboTwin 2.0" if hit else None,
                  fill="#FFFFFF" if role == "neutral" else None)
    f.legend([("role", "policy", "策略"), ("role", "env", "环境与物理"), ("role", "truth", "真值与判分"),
              ("state", "focus", "RoboTwin 2.0 所在格")], y=H - 22)
    return f


def closed_loop():
    W, H = 920, 548
    f = Figure("fig-1-3-closed-loop", W, H,
               title="策略在环境外；成功由环境按事先写好的规则判定",
               subtitle="以 RoboTwin「把空杯放到杯垫上」为例；灰底大框是一次 step(动作) 的内部",
               evidence="源码 · RoboTwin ea8b211",
               alt=("闭环数据流图。策略读观测和语言指令，输出 14 个目标关节角。环境内部：控制器把目标变成力矩，"
                    "物理与仿真器推进一小步，传感器拍照、读关节角，得到新的观测交回策略。成功判定读仿真真值，"
                    "按任务设计时写定的成功条件检查，告诉评测脚本是否成功、是否结束；评测脚本统计成功率。"))
    C0, C1, C2, C3, C4 = 24, 222, 400, 608, 786
    TOP, MID, BOT = 92, 222, 340
    f.container(C1 - 18, 168, C3 + 130 + 18 - (C1 - 18), 258, "环境：一次 step(动作) 的内部", kind="system")
    f.box(C0, MID, 150, 64, "策略", sub="观测 + 指令 → 动作", role="policy")
    f.box(C3 - 30, TOP, 160, 56, "任务与成功规则", sub="指令 + 成功条件", role="neutral")
    f.box(C1, MID, 130, 64, "控制器", sub="目标角 → 力矩", role="env")
    f.box(C2, MID, 160, 64, "物理 / 仿真器", sub="真实状态推进一小步", role="env")
    f.box(C3, MID, 130, 64, "成功判定", sub="读真值，按规则查", role="truth")
    f.box(C1, BOT, 130, 64, "传感器与观测", sub="相机图像 + 关节角", role="env")
    f.box(C4 - 8, MID, 118, 64, "评测：成功率", sub="评测脚本统计", role="truth")

    y = MID + 32
    f.arrow([(C0 + 150, y), (C1, y)], "动作")
    f.arrow([(C1 + 130, y), (C2, y)], "力矩")
    f.arrow([(C2 + 160, y), (C3, y)], "真值")
    f.arrow([(C3 + 130, y), (C4 - 8, y)], "成败")
    f.arrow([(C2 + 80, MID + 64), (C2 + 80, BOT + 32), (C1 + 130, BOT + 32)], "拍照、读关节角",
            label_at=(C2 + 80 - 12, BOT + 22), anchor="end")
    f.arrow([(C1, BOT + 32), (C0 + 75, BOT + 32), (C0 + 75, MID + 64)], "新观测",
            label_at=((C1 + C0 + 75) / 2 + 6, BOT + 23))
    f.arrow([(C3 + 65, TOP + 56), (C3 + 65, MID)], "成功条件（设计时写定）", kind="rule",
            label_at=(C3 + 65 + 8, TOP + 56 + 34), anchor="start")
    f.arrow([(C3 - 30, TOP + 28), (C0 + 75, TOP + 28), (C0 + 75, MID)], "语言指令", label_at=((C3 - 30 + C0 + 75) / 2, TOP + 19))
    f.note(C1 - 4, 458, "一个动作在环境内部被拆成很多个物理小步（RoboTwin 默认每步 1/250 秒），")
    f.note(C1 - 4, 478, "每走一小步，控制器、物理和成功判定都各做一次。")
    f.notes -= 1
    f.legend([("role", "policy", "策略"), ("role", "env", "环境与物理"), ("role", "truth", "真值与判分"),
              ("line", "data", "运行时的数据"), ("line", "rule", "事先写定的规则")], y=H - 22)
    return f


def build(out_dir):
    return [three_views().save(out_dir), closed_loop().save(out_dir)]


if __name__ == "__main__":
    for p in build(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "docs" / "assets"):
        print(p)
