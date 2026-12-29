"""
第 5 章的结构图：图 5.3 抓取放置一局的调用链（左列开局只做一次，中间是循环，右列是结束后的三道关）。
依据：Isaac Sim 6.2.0 安装包内 pick_place.py、controllers/pick_place.py、scenario.py 源码；阈值与时间来自源码和
docs/experiments/ch05-pick-place-runs.md 的真实运行。函数名照抄源码。
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
from figstyle import Figure, INK_2, ROLES  # noqa: E402


def call_chain():
    W, H = 920, 724
    f = Figure("fig-5-3-pick-place-call-chain", W, H,
               title="控制器说“完成”不等于成功：判分读真值，写在控制器外面",
               subtitle="左：开局只做一次；中：每圈仿真时间 +1/60 秒，转到控制器说完成或失败；右：结束后的三道关",
               evidence="源码 · Isaac Sim 6.2.0 pick_place.py",
               alt=("调用链图。开局：搭场景，设物理步长 1/60 秒并开始仿真，controller.reset() 把方块和目标坐标抄进控制器，"
                    "之后不再更新。每一圈四件事：simulation_app.update() 世界往前走一步，read_robot_state() 只读机器人自己，"
                    "controller.forward() 按 8 个阶段决定怎么动，apply_robot_state() 下发关节目标。"
                    "8 个阶段走完后进入判分：关 1 控制器完成，关 2 方块被举起过，关 3 方块在目标上连续 30 圈放稳，"
                    "三关全过才算成功。某阶段超时或任何一关不过，判为失败，并报出原因。"))
    top = 96
    lx, lw = 24, 196
    f.text(lx, top - 6, "① 开局（只做一次）", 15, bold=True)
    f.box(lx, top + 8, lw, 58, "搭场景", sub="Franka、红方块、绿目标", role="env")
    f.box(lx, top + 96, lw, 58, "设步长、开始仿真", sub="dt = 1/60 秒；play()", role="env")
    f.box(lx, top + 184, lw, 76, "controller.reset()", sub="抄下方块和目标坐标\n之后不再更新", role="truth", mono=True,
          label_size=14)
    f.arrow([(lx + lw / 2, top + 66), (lx + lw / 2, top + 96)])
    f.arrow([(lx + lw / 2, top + 154), (lx + lw / 2, top + 184)])

    mx, mw = 262, 344
    f.text(mx - 10, top - 6, "② 每一圈（循环）", 15, bold=True)
    f.container(mx - 14, top + 2, mw + 28, 470, kind="loop")
    my = [top + 20, top + 116, top + 212, top + 348]
    f.box(mx, my[0], mw, 72, "1 simulation_app.update()", sub="世界往前走一步：\n物理引擎按上一圈的关节目标推进", role="env", mono=True, label_size=14)
    f.box(mx, my[1], mw, 72, "2 read_robot_state()", sub="读机器人自己：关节角、速度、手的位姿\n不读方块", role="env", mono=True,
          label_size=14)
    f.box(mx, my[2], mw, 112, "3 controller.forward()",
          sub="按当前阶段算出手该去哪 → RMPflow 算关节目标\n到位且稳住 → 下一阶段；超时 → 失败\n8 个阶段：靠近 · 下降 · 合爪 · 抬起\n移过去 · 下降 · 张爪 · 撤离",
          role="policy", mono=True, label_size=14)
    f.box(mx, my[3], mw, 72, "4 apply_robot_state()", sub="下发关节目标位置和速度；\n关节驱动（PD）下一圈把它变成力矩", role="env",
          mono=True, label_size=14)
    for a, b in [(my[0] + 72, my[1]), (my[1] + 72, my[2]), (my[2] + 112, my[3])]:
        f.arrow([(mx + mw / 2, a), (mx + mw / 2, b)])
    f.arrow([(mx, my[3] + 36), (mx - 8, my[3] + 36), (mx - 8, my[0] + 36), (mx, my[0] + 36)])
    f.text(mx + 4, top + 460, "阶段未走完时，回到 1", 13, INK_2)
    f.arrow([(lx + lw, top + 222), (mx - 8 - 6, top + 222), (mx - 8 - 6, my[0] + 18), (mx, my[0] + 18)])

    rx, rw = 668, 228
    f.text(rx, top - 6, "③ 判分（结束后）", 15, bold=True)
    ry = [top + 8, top + 104, top + 200, top + 318]
    f.box(rx, ry[0], rw, 72, "关 1 控制器说“完成”", sub="只说明手按计划\n走完了 8 个阶段", role="policy", align="left", label_size=14)
    f.box(rx, ry[1], rw, 72, "关 2 方块被举起过", sub="方块中心最高位置\n比起点至少高 5 cm", role="truth", align="left", label_size=14)
    f.box(rx, ry[2], rw, 94, "关 3 方块放稳在目标上", sub="水平 ≤ 5 cm、高度差 ≤ 3 cm、\n几乎不动，连续 30 圈",
          role="truth", align="left", label_size=14)
    f.box(rx + 30, ry[3], rw - 60, 48, "三关全过 = 成功", role="truth", label_size=14)
    for a, b in [(ry[0] + 72, ry[1]), (ry[1] + 72, ry[2]), (ry[2] + 94, ry[3])]:
        f.arrow([(rx + rw / 2, a), (rx + rw / 2, b)])
    f.arrow([(mx + mw, my[3] + 36), (mx + mw + 26, my[3] + 36), (mx + mw + 26, ry[0] + 36), (rx, ry[0] + 36)])
    f.text((mx + mw + 26 + rx) / 2, ry[0] + 27, "DONE", 13, INK_2, anchor="middle", mono=True, halo=True)
    f.note(rx, ry[3] + 80, "关 2、关 3 读方块的真实位置和速度，")
    f.note(rx, ry[3] + 98, "由脚本作者写在控制器外面")
    f.notes -= 1

    fy = top + 506
    f.box(mx + 40, fy, mw - 80, 52, "失败：报出首先未满足的条件", role="fail", label_size=14)
    f.arrow([(mx + mw - 30, my[2] + 112), (mx + mw - 30, my[2] + 122), (mx + mw + 10, my[2] + 122), (mx + mw + 10, fy + 18),
             (mx + mw - 40, fy + 18)], kind="fail")
    f.text(mx + mw + 4, fy - 8, "某阶段超时", 13, ROLES["fail"][1], anchor="end", halo=True)
    bus = rx + rw + 12
    for y in (ry[0] + 52, ry[1] + 52, ry[2] + 70):
        f.arrow([(rx + rw, y), (bus, y)], kind="fail", head=False)
    f.arrow([(bus, ry[0] + 52), (bus, fy + 38), (mx + mw - 40, fy + 38)], kind="fail")
    f.text(bus - 6, fy + 30, "任何一关不过", 13, ROLES["fail"][1], anchor="end", halo=True)
    f.legend([("role", "policy", "策略（这里是控制器）"), ("role", "env", "环境与物理"), ("role", "truth", "真值与判分"),
              ("line", "fail", "失败出口")], y=H - 18)
    return f


def build(out_dir):
    return [call_chain().save(out_dir)]


if __name__ == "__main__":
    for p in build(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "docs" / "assets"):
        print(p)
