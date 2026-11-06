"""
第 3 章的结构图：图 3.3 工具的职责层次与示例组合（依赖分层，不是运行先后）。
依据：既有平台资料（2026-10-14/15）与 MuJoCo、Newton 官方文档（2026-11-06），见 docs/resources.md。
左列保留原 RoboDojo / Isaac Sim 5.1 组合，不把 Newton 的其他工作流画进这条固定依赖；Newton 的位置在图底说明。
数据图 3.2 由 experiments/ch03_sim_loop_minimal.py 生成。
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
from figstyle import Figure  # noqa: E402


def platform_layers():
    W, H = 920, 700
    f = Figure("fig-3-3-platform-layers", W, H,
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
    return [platform_layers().save(out_dir)]


if __name__ == "__main__":
    for p in build(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "docs" / "assets"):
        print(p)
