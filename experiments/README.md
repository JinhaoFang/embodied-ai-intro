# 实验代码与可复现配置（预留）

这里预留可执行代码、环境配置、运行脚本和精简样本。**目前没有已执行的仿真器实验**。

| 脚本 | 内容 | 状态 |
|---|---|---|
| [`w02_minimal_principles.py`](w02_minimal_principles.py) | 两连杆正/逆运动学；单关节 PD / PID 控制数值仿真；生成第 2 周图 5、图 6、图 7 | 仅依赖 Python 3 标准库、无随机数；Agent 于 2026-10-14 运行，学习者未复核 |
| [`w03_sim_loop_minimal.py`](w03_sim_loop_minimal.py) + [`assets/two_link_arm.urdf`](assets/two_link_arm.urdf) | 落体步长对比、薄板穿透（逐步检测 vs 扫掠检测）、三种时钟的物理步数、单位陷阱；解析教学 URDF 并做正运动学；生成第 3 周图 9 | 仅依赖 Python 3 标准库、无随机数；**纯 Python 玩具模型，不是任何物理引擎**；Agent 于 2026-10-14 运行，学习者未复核 |

- 经过核验、去隐私、面向读者的**实验报告**统一放在 [`docs/experiments/`](../docs/experiments/)。
- 日志、权重、隐私信息和大型输出不要默认提交 Git；记录版本、命令、seed 和产物索引。
- 尚未运行的示例只能标注为计划或未验证，不得写成完成复现。
