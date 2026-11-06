"""第 7 章的能力主干图：按任务需求归纳职责，分类连线不表示运行时序。"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
from figstyle import Figure  # noqa: E402


def capability_tree():
    f = Figure(
        "fig-7-3-capability-tree", 920, 560,
        title="同一个任务需要多种能力，学习方法是另一个观察视角",
        subtitle="上面按运行职责展开，下面看能力来源；连线表示拆分，不是执行顺序",
        evidence="归纳 · 具身综述与机器人学习教材",
        alt="任务是把杯子送到桌边，向下分为知道当前情况、决定下一步、让身体完成动作、核对任务结果，分别对应第8、9、10章及已有评测语言；下方单列从示范、交互和模型数据获得能力的第11到13章。",
    )
    f.box(278, 88, 364, 66, "把杯子送到桌边", sub="先给定目标、身体与可用信息", role="neutral")
    f.arrow([(460, 154), (460, 191)], head=False)
    f.arrow([(125, 191), (795, 191)], head=False)
    labels = [
        (24, "知道当前情况", "看物体、估计位置与运动\n第 8 章", "env"),
        (248, "决定下一步", "拆子目标、安排先后\n第 9 章", "policy"),
        (472, "让身体完成动作", "路径约束、接触与反馈\n第 10 章", "env"),
        (696, "核对任务结果", "目标是否达到并保持\n入门第 6 章／第 14 章", "truth"),
    ]
    for x, label, sub, role in labels:
        f.arrow([(x + 101, 191), (x + 101, 228)], head=False)
        f.box(x, 228, 202, 112, label, sub=sub, role=role)
    f.text(460, 380, "这些是要解决的问题；一个程序或网络可以承担其中多项作用", 13, anchor="middle")
    f.box(84, 415, 752, 92, "怎样获得和复用这些能力？",
          sub="从示范学：第 11 章　　从交互学：第 12 章　　模型与数据复用：第 13 章", role="data")
    return f


def build(out_dir):
    return [capability_tree().save(out_dir)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "docs" / "assets"):
        print(path)
