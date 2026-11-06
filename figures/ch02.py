"""
第 2 章的结构图：图 2.2 一个动作的完整旅程（系统架构 + 执行顺序，右列是学科归属）。
依据：RoboTwin 2.0 官方代码 commit ea8b211 的 take_action（_base_task.py）、robot.py、planner.py，见 docs/resources.md。
数据图 2.6–2.8、2.11 由 experiments/ch02_minimal_principles.py 生成，补充概念图在 figures/ch02_extra.py。
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
from figstyle import Figure  # noqa: E402


def action_pipeline():
    W, H = 920, 720
    f = Figure("fig-2-2-action-pipeline", W, H,
               title="从策略的 14 个数到关节转动，中间隔着四门学问",
               subtitle="左列是 RoboTwin 里依次发生的事，右列是它属于哪门学问；虚线框每个物理小步重复一次",
               evidence="源码 · RoboTwin ea8b211",
               alt=("纵向流程图。策略给出动作（关节格式 14 个数或末端格式 16 个数）；仅末端格式需要换坐标系并求关节路径，"
                    "属于运动学与规划；接着把路径排成每 1/250 秒一个目标点，属于轨迹生成；然后在每个物理小步里重复："
                    "设关节驱动目标并加重力补偿、PD 驱动算力矩（控制），物理引擎推进一步并检查是否成功（动力学与接触）；"
                    "最后交回新观测。"))
    x, w = 24, 600
    tx, tw = 660, 236
    ys = [92, 176, 260]
    f.box(x, ys[0], w, 62, "策略给出一个动作", sub="关节格式 qpos 14 个数；末端格式 ee 16 个数", role="policy", align="left")
    f.box(x, ys[1], w, 62, "仅末端格式：换坐标系，求关节路径",
          sub="世界坐标系 → 基座坐标系；逆运动学 + 避开碰撞（plan_path）", role="env", align="left")
    f.box(x, ys[2], w, 62, "把路径排上时间表", sub="每 1/250 秒一个关节目标点，附目标速度（关节格式用 TOPP）", role="env", align="left")
    f.container(x - 10, 352, w + 20, 266, "每个物理小步（1/250 秒）重复，直到路径走完或任务成功", kind="loop")
    ly = [392, 470, 548]
    f.box(x + 10, ly[0], w - 20, 58, "设关节驱动目标，加上重力补偿",
          sub="set_drive_target；compute_passive_force → set_qf", role="env", align="left", sub_mono=True)
    f.box(x + 10, ly[1], w - 20, 58, "PD 驱动算力矩", sub="力矩 = 刚度 × 角度差 + 阻尼 × 速度差（默认 1000、200）", role="env", align="left")
    f.box(x + 10, ly[2], 380, 58, "物理引擎推进一步", sub="力矩、重力、接触力 → 新的关节角和物体位置", role="env", align="left")
    f.box(x + 410, ly[2], w - 430, 58, "检查是否成功", sub="check_success，读真值", role="truth", align="left")
    f.box(x, 640, w, 48, "交回新观测：相机图像 + 记录的关节值", role="env", align="left")
    for a, b in [(ys[0] + 62, ys[1]), (ys[1] + 62, ys[2]), (ys[2] + 62, ly[0]), (ly[0] + 58, ly[1]), (ly[1] + 58, ly[2])]:
        f.arrow([(x + 520, a), (x + 520, b)])
    f.arrow([(x + 200, ly[2] + 58), (x + 200, 640)])
    f.arrow([(x + 390, ly[2] + 29), (x + 410, ly[2] + 29)])
    tags = [(ys[1], 62, "运动学", "坐标变换 · 逆解 · 规划"), (ys[2], 62, "轨迹生成", "每一刻在哪、多快"),
            (ly[0], 136, "控制", "目标 → 力矩"), (ly[2], 58, "动力学与接触", "力 → 运动")]
    f.text(tx, 84, "属于哪门学问", 13, "#57606A")
    for y, h, name, sub in tags:
        f.box(tx, y, tw, h, name, sub=sub, role="neutral")
    f.legend([("role", "policy", "策略"), ("role", "env", "环境与物理"), ("role", "truth", "真值与判分"),
              ("container", "loop", "反复执行")], y=H - 6)
    return f


def build(out_dir):
    return [action_pipeline().save(out_dir)]


if __name__ == "__main__":
    for p in build(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "docs" / "assets"):
        print(p)
