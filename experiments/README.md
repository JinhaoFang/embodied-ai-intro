# 实验代码与可复现配置（预留）

这里预留可执行代码、环境配置、运行脚本和精简样本。**目前没有已执行的仿真器实验**。

| 脚本 | 内容 | 状态 |
|---|---|---|
| [`w02_minimal_principles.py`](w02_minimal_principles.py) | 两连杆正/逆运动学；单关节 PD / PID 控制数值仿真；生成第 2 周图 5、图 6、图 7 | 仅依赖 Python 3 标准库、无随机数；Agent 于 2026-10-14 运行，学习者未复核 |
| [`w03_sim_loop_minimal.py`](w03_sim_loop_minimal.py) + [`assets/two_link_arm.urdf`](assets/two_link_arm.urdf) | 落体步长对比、薄板穿透（逐步检测 vs 扫掠检测）、三种时钟的物理步数、单位陷阱；解析教学 URDF 并做正运动学；生成第 3 周图 9 | 仅依赖 Python 3 标准库、无随机数；**纯 Python 玩具模型，不是任何物理引擎**；Agent 于 2026-10-14 运行，学习者未复核 |
| [`w04_demo_to_samples.py`](w04_demo_to_samples.py) + [`data/w04_place_empty_cup_15950-15959.csv`](data/w04_place_empty_cup_15950-15959.csv) | 把 10 局真实示范切成（状态，动作）样本；核对动作 = 下一帧状态；起点相同、手不同；动作块补齐；按帧切与按局切的验证误差对比；`--holdout` 自选留出局（第 8 节必做第 3 关） | 仅依赖 Python 3 标准库，随机切分固定种子；CSV 从 `lerobot/robotwin_unified`（revision 1287871）导出，只含关节与动作数值；**没有训练或运行任何真实策略**；Agent 于 2026-10-15 运行，2026-10-16 加 `--holdout` 并逐一运行 45 种两局留出；学习者未复核 |

- 经过核验、去隐私、面向读者的**实验报告**统一放在 [`docs/experiments/`](../docs/experiments/)。
- 日志、权重、隐私信息和大型输出不要默认提交 Git；记录版本、命令、seed 和产物索引。
- 尚未运行的示例只能标注为计划或未验证，不得写成完成复现。
