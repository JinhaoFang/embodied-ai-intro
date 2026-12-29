# 实验报告

[新版第 20 章](../chapters/pilot/ch20.md)用[位置记录](ch06-position-sweep.md)比较三种分工。运行[复算脚本](../../experiments/ch20_dispatch.py)只读现有记录，人工工作量按假设计价。下列实验沿用原版章号。

这里放经过核验、去隐私、面向读者的实验报告和运行记录。代码与配置在根目录 [`experiments/`](../../experiments/)。

| 记录 | 内容 | 状态 |
|---|---|---|
| [`ch05-pick-place-runs.md`](ch05-pick-place-runs.md) | Isaac Sim 6.2.0 Franka 抓取放置：默认运行两次（脚本记录相同）、七种改动的结果、四次视口截图与仿真器时钟核对 | Agent 于 2026-10-16 运行，学习者未复核 |
| [`ch06-position-sweep.md`](ch06-position-sweep.md) | Isaac Sim 6.2.0 Franka 抓取放置，只改方块初始位置：预注册设计、7×7 预实验 49 局、条件 A 与 B 各 50 局、5 局重复、超时 ×3 消融 33 局 | Agent 于 2026-10-16 运行，学习者未复核 |
| [第 12 章 PushT 分组记录](../../experiments/data/ch12_pusht.csv) · [判分与局限](../chapters/ch12.md#5-多算几次就推得更准吗) | 固定预训练扩散策略，改动执行前缀，五组各 100 局。只保留成功数与平均最高奖励，开头录像取自模型作者 | Agent 于 2026-12-25 仿真评测，2026-12-27 核对汇总，未重跑模型 |

需要复算最近邻、二维送杯、接触、补标恢复、网格强化学习、量化与延迟等教学实验，可查[脚本和数据清单](../../experiments/README.md)。第 8 章另有 [DROID 真机示范的读数](../../experiments/data/ch08_droid_gripper.csv)，由原数据集提供者采集。
