"""
第 4 章的结构图：图 4.3 采集、训练、推理三个阶段；图 4.4 上一步的动作怎样影响下一步的输入（三行时间展开对照）。
依据：训练与推理循环来自 LeRobot 官方代码（commit 8975047，lerobot_train.py、lerobot_eval.py），采集来自 RoboTwin 官方代码
（commit ea8b211，collect_data.py），见 docs/resources.md R8、R30。
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
from figstyle import Figure  # noqa: E402


def train_vs_inference():
    W, H = 920, 620
    f = Figure("fig-4-3-train-vs-inference", W, H,
               title="采集、训练、推理是三个分开的阶段，只靠文件交接",
               subtitle="训练循环里没有环境；推理循环里不更新参数；两个循环靠不同的东西反馈",
               evidence="源码 · LeRobot、RoboTwin",
               alt=("三个面板。采集：专家脚本读杯子和杯垫的真实位置，给仿真环境发动作，只留成功的局，存成一局局示范。"
                    "示范切成样本、划分后成为训练集。训练循环：从训练集取一批样本，策略网络预测动作，和标签比算损失，"
                    "反向传播更新参数，再取下一批，循环里没有环境。训练得到的参数文件交给推理。推理循环：仿真环境或真机执行动作，"
                    "产生新的观测，同一个策略网络给出下一个动作，参数不再更新；成功判定按规则检查，统计成功率。"))
    pw, gap, top, ph = 280, 20, 88, 452
    xs = [24, 24 + pw + gap, 24 + 2 * (pw + gap)]
    heads = [("① 采集示范", "专家在仿真里做题，做一次"), ("② 训练循环", "离线：只读数据，没有环境"),
             ("③ 推理循环", "闭环：参数不再更新")]
    for x, (h1, h2) in zip(xs, heads):
        f.container(x, top, pw, ph, kind="system")
        f.text(x + pw / 2, top + 28, h1, 16, anchor="middle", bold=True)
        f.text(x + pw / 2, top + 50, h2, 13, "#57606A", anchor="middle")
    bw, bh = pw - 48, 58
    x0 = xs[0] + 24
    f.box(x0, top + 74, bw, bh, "专家脚本", sub="读杯子、杯垫的真实位置", role="policy")
    f.box(x0, top + 214, bw, bh, "仿真环境", sub="执行动作、判定成功", role="env")
    f.box(x0, top + 354, bw, bh, "示范：一局局轨迹", sub="按时间存观测和动作", role="data")
    f.arrow([(x0 + 70, top + 74 + bh), (x0 + 70, top + 214)], "动作", label_at=(x0 + 62, top + 176), anchor="end")
    f.arrow([(x0 + bw - 70, top + 214), (x0 + bw - 70, top + 74 + bh)], "真值", label_at=(x0 + bw - 62, top + 176), anchor="start")
    f.arrow([(x0 + bw / 2, top + 214 + bh), (x0 + bw / 2, top + 354)], "只留成功的局", label_at=(x0 + bw / 2 + 8, top + 318), anchor="start")

    x1 = xs[1] + 24
    ys = [top + 354, top + 258, top + 166, top + 74]
    f.container(x1 - 10, top + 62, bw + 20, ph - 76, kind="loop")
    f.box(x1, ys[0], bw, bh, "从训练集取一批样本", sub="（观测，动作标签）", role="data")
    f.box(x1, ys[1], bw, bh, "策略网络", sub="由观测预测动作", role="policy")
    f.box(x1, ys[2], bw, bh, "损失", sub="预测的动作 vs 动作标签", role="data")
    f.box(x1, ys[3], bw, bh, "更新参数", sub="反向传播 + 优化器", role="data")
    for a, b in zip(ys, ys[1:]):
        f.arrow([(x1 + bw / 2, a), (x1 + bw / 2, b + bh)])
    f.arrow([(x1, ys[3] + bh / 2), (x1 - 4, ys[3] + bh / 2), (x1 - 4, ys[0] + bh / 2), (x1, ys[0] + bh / 2)])

    x2 = xs[2] + 24
    ys2 = [top + 74, top + 166, top + 258, top + 368]
    f.container(x2 - 10, top + 62, bw + 20, 266, kind="loop")
    f.box(x2, ys2[0], bw, bh, "仿真环境（或真机）", sub="执行动作，世界变了", role="env")
    f.box(x2, ys2[1], bw, bh, "新的观测", sub="相机图像 + 关节值", role="env")
    f.box(x2, ys2[2], bw, bh, "策略（同一个网络）", sub="由观测给出动作", role="policy")
    f.box(x2, ys2[3], bw, bh, "成功判定", sub="按规则检查 → 成功率", role="truth")
    f.arrow([(x2 + bw / 2, ys2[0] + bh), (x2 + bw / 2, ys2[1])])
    f.arrow([(x2 + bw / 2, ys2[1] + bh), (x2 + bw / 2, ys2[2])])
    f.arrow([(x2 + bw, ys2[2] + bh / 2), (x2 + bw + 4, ys2[2] + bh / 2), (x2 + bw + 4, ys2[0] + bh / 2), (x2 + bw, ys2[0] + bh / 2)])
    f.text(x2 + bw - 4, ys2[1] + bh + 20, "动作", 13, "#57606A", anchor="end", halo=True)
    f.arrow([(x2 + 30, ys2[0] + bh), (x2 + 30, ys2[3])])

    yh = top + 354 + bh / 2
    f.arrow([(x0 + bw, yh), (x1, yh)], kind="rule")
    f.text((x0 + bw + x1) / 2, yh - 30, "切样本\n再划分", 13, "#57606A", anchor="middle")
    yp = ys[1] + bh / 2
    f.arrow([(x1 + bw, yp), (x2, yp)], kind="rule")
    f.text((x1 + bw + x2) / 2, yp - 30, "参数\n文件", 13, "#57606A", anchor="middle")
    f.legend([("role", "policy", "策略"), ("role", "env", "环境与物理"), ("role", "truth", "真值与判分"),
              ("role", "data", "数据与训练"), ("line", "rule", "一次性交接")], y=H - 22)
    return f


def feedback_rows():
    W, H = 920, 560
    f = Figure("fig-4-4-how-actions-feed-back", W, H,
               title="没有记忆的策略，上一步的影响经过世界传回来",
               subtitle="三行都按时间从左到右展开；粗线标出上一步的输出怎样进入下一步的输入",
               evidence="归纳 · 依据 LeRobot 源码",
               alt=("三行时间展开。训练：第 t 帧观测从示范文件读，策略预测动作，和标签比算损失；下一条第 t+1 帧观测仍从文件读，"
                    "和预测无关。推理：第 t 帧观测进策略，动作交给环境执行，环境产生第 t+1 帧观测再进策略，"
                    "上一步的影响经过世界进入下一步。语言模型对照：前文进模型生成新词，新词直接拼回输入，不经过外部世界。"))
    bw, bh, gap = 112, 52, 22
    rows = [(92, "① 训练（离线）", "每条输入都从示范文件里读"), (250, "② 推理（闭环）", "下一帧观测由环境产生"),
            (408, "③ 对照：语言模型", "逐词生成")]
    for y, t1, t2 in rows:
        f.text(24, y + 4, t1, 15, bold=True)
        f.text(24, y + 24, t2, 13, "#57606A")
    xs = [24 + i * (bw + gap) for i in range(7)]

    def chain(y, items, links, focus=()):
        for i, (label, sub, role, state) in enumerate(items):
            if label:
                f.box(xs[i], y, bw, bh, label, sub=sub, role=role, state=state, label_size=14, sub_size=12)
        for i, kind in links:
            f.arrow([(xs[i] + bw, y + bh / 2), (xs[i + 1], y + bh / 2)], kind="focus" if i in focus else kind)

    y = 132
    chain(y, [("第 t 帧观测", "来自示范文件", "data", "built"), ("策略", None, "policy", "built"),
              ("预测的动作", None, "neutral", "built"), ("和标签比", "算损失、改参数", "data", "built")],
          [(0, "data"), (1, "data"), (2, "data")])
    f.box(xs[5], y, 896 - xs[5], bh, "下一条：第 t+1 帧", sub="仍从示范文件读", role="data", label_size=14, sub_size=12)
    f.arrow([(xs[3] + bw, y + bh / 2), (xs[5], y + bh / 2)], kind="rule")
    f.cross((xs[3] + bw + xs[5]) / 2, y + bh / 2, 6)
    f.text((xs[3] + bw + xs[5]) / 2, y + bh / 2 - 13, "与预测无关", 13, "#57606A", anchor="middle", halo=True)

    y = 290
    chain(y, [("第 t 帧观测", "相机 + 关节", "env", "built"), ("策略", None, "policy", "built"), ("动作", None, "neutral", "built"),
              ("环境执行", "手臂、杯子动了", "env", "built"), ("第 t+1 帧观测", "变化后的世界", "env", "built"),
              ("策略", None, "policy", "built")],
          [(0, "data"), (1, "data"), (2, "focus"), (3, "focus"), (4, "data")], focus=(2, 3))
    f.text(xs[6] + 30, y + bh / 2 + 5, "…", 16, "#57606A")
    f.note(xs[3] + bw / 2, y + bh + 34, "上一步的影响从这里进入下一步：策略不记事，世界替它记着", to=(xs[3] + bw / 2, y + bh), anchor="middle")

    y = 448
    chain(y, [("前文", None, "neutral", "built"), ("模型", None, "neutral", "built"), ("新词", None, "neutral", "built"),
              (None, None, None, None), ("前文 + 新词", "原样拼回输入", "neutral", "built"), ("模型", None, "neutral", "built")],
          [(0, "data"), (1, "data"), (4, "data")])
    f.arrow([(xs[2] + bw, y + bh / 2), (xs[4], y + bh / 2)], kind="focus")
    f.text((xs[2] + bw + xs[4]) / 2, y + bh / 2 - 9, "不经过外部世界", 13, "#57606A", anchor="middle", halo=True)
    f.text(xs[6] + 30, y + bh / 2 + 5, "…", 16, "#57606A")
    f.legend([("role", "policy", "策略"), ("role", "env", "环境与物理"), ("role", "data", "数据与训练"),
              ("line", "data", "数据流向")], y=H - 22)
    return f


def build(out_dir):
    return [train_vs_inference().save(out_dir), feedback_rows().save(out_dir)]


if __name__ == "__main__":
    for p in build(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "docs" / "assets"):
        print(p)
