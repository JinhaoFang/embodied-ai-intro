# 资料索引

> 手册正文不再使用行内标注，所有依据集中在这里。“核验”是指 Agent 在核验日期打开了原始页面或代码，确认引用的说法确实出现在其中。它**不代表**该说法被独立实验证实，也不代表学习者已复核。
> 平台版本变化很快：引用版本号前先回到官方页面确认。详细的调研过程记录在本地私有目录 `.learning/research/`，不随公开手册发布。

## 骨架与原理

| 编号 | 资料 | 本手册用它支持什么 | 核验 |
|---|---|---|---|
| R1 | Liu et al., *Aligning Cyber Space with Physical World: A Comprehensive Survey on Embodied AI*, [arXiv:2407.06886](https://arxiv.org/abs/2407.06886)（v8，2025-08-25） | 领域骨架：具身感知、具身交互、具身智能体、虚实迁移四个研究目标；第 II 节列出 6 类机器人形态（固定基座、轮式、履带、四足、人形、仿生）及其擅长场景 | 2026-10-13 核验摘要页；2026-10-14 核验第 II 节 |
| R2 | Lynch & Park, *Modern Robotics: Mechanics, Planning, and Control*, Cambridge University Press, 2017；[官方免费预印本与视频](https://hades.mech.northwestern.edu/index.php/Modern_Robotics) | 自由度、运动学、控制（第 2 周主教材） | 2026-10-13 核验书目信息与免费资源；内容待逐章核对 |
| R3 | Capuano et al., *Robot Learning: A Tutorial*, [arXiv:2510.12403](https://arxiv.org/abs/2510.12403) | 第 4 周的行为克隆、强化学习、VLA 入门候选教材 | 仅核对书目信息 |
| R4 | Gymnasium 文档：[Env API](https://gymnasium.farama.org/api/env/) | `reset()` 和 `step()` 的返回值；terminated（按任务规则终止）与 truncated（规则之外的截断，常为超时）；Gymnasium 本身不定义“成功” | 2026-10-13 核验 |
| R5 | Kim et al., *OpenVLA*, [arXiv:2406.09246](https://arxiv.org/abs/2406.09246) | VLA 的代表：7B 参数、约 97 万条真实机器人示范 | 2026-10-13 核验摘要页 |
| R12 | Open X-Embodiment Collaboration, *Open X-Embodiment: Robotic Learning Datasets and RT-X Models*, [arXiv:2310.08864](https://arxiv.org/abs/2310.08864)（v9，2025-05-14） | 跨身体：21 家机构、22 种机器人的数据；RT-X 模型借助其他平台的经验提升多种机器人的能力（正迁移） | 2026-10-14 核验摘要页 |

## 平台与基准

| 编号 | 资料 | 本手册用它支持什么 | 版本与核验 |
|---|---|---|---|
| R6 | Isaac Sim [官方文档](https://docs.isaacsim.omniverse.nvidia.com/latest/index.html) | 可导入 URDF / MJCF / USD；PhysX 或 Newton 物理；RTX 传感器；合成数据 | 6.1.0 下载页标注 2026 年 9 月发布；2026-10-13 核验 |
| R7 | Isaac Lab [官方文档](https://isaac-sim.github.io/IsaacLab/main/index.html)、[Releases](https://github.com/isaac-sim/IsaacLab/releases) | 官方定位：构建在 Isaac Sim 上的统一、模块化机器人学习框架；`decimation` 的定义（每个策略周期内的物理步数），环境步长 = decimation × 物理步长 | 最新为 v3.0.0-EA（抢先体验版，对应 Isaac Sim 6.1）；2026-10-13 核验 |
| R8 | RoboTwin 2.0：论文 [arXiv:2506.18088](https://arxiv.org/abs/2506.18088)；[官方代码](https://github.com/RoboTwin-Platform/RoboTwin)（MIT 许可） | 50 个双臂任务、5 种本体、5 类域随机化。代码层面：依赖 `sapien==3.0.0b1`；`place_empty_cup` 的场景随机化、专家脚本读取真值、成功判定规则；本任务步数上限 500；物理步长默认 1/250 秒；一个动作内部拆成多个物理小步并逐步检查成功；评测脚本的成功率计算和“专家做不成的开局被跳过” | 代码基于 main 分支 commit ea8b211；2026-10-14 核验 |
| R9 | RoboDojo：[arXiv:2607.04434](https://arxiv.org/abs/2607.04434)、[官方代码](https://github.com/RoboDojo-Benchmark/RoboDojo) | 仿真加真机的统一评测：42 个仿真任务（基于 Isaac Sim）+ 18 个真机任务；当前版本只提供评测；策略经 XPolicyLab 接入 | README 徽标为 Isaac Sim 5.1 / Isaac Lab 2.3；2026-10-13 核验 |
| R10 | Hugging Face LeRobot：[RoboTwin 文档](https://huggingface.co/docs/lerobot/robotwin)；数据集 [`lerobot/robotwin_unified`](https://huggingface.co/datasets/lerobot/robotwin_unified) | 本体 aloha-agilex 共 14 个自由度，三路相机；数据集元数据：27,500 局、标注 30 帧/秒，`observation.state` 和 `action` 均为 14 维；第 15950 局为“把空杯放到杯垫上”，179 帧 | 文档是第三方封装，非 RoboTwin 官方；文档称数据集为 Apache 2.0 许可、超过 10 万条轨迹，但数据集元数据显示 27,500 局，原因未查明；2026-10-14 核验 |
| R11 | LeRobot 数据集可视化工具：[Space](https://huggingface.co/spaces/lerobot/visualize_dataset)、[源码](https://github.com/huggingface/lerobot-dataset-visualizer) | 第 1 周微实践：同步播放视频和关节曲线 | 链接返回正常（2026-10-14）；实际界面未目视检查 |

## 本手册自己的数据观察（Agent 执行，非论文结论）

| 观察 | 方法 | 日期 |
|---|---|---|
| 第 15950 局中，每一帧的 `action` 都等于下一帧的 `observation.state`（最大差值 0） | 读取数据集 parquet 文件逐帧比较 | 2026-10-14 |
| 第 15950 局的夹爪与关节时间线（第 1 周 3.7 节） | 同上，结合从头部相机视频截取的 6 个关键帧 | 2026-10-14 |

## 尚未核验，正文不作为结论

| 说法 | 现状 | 计划 |
|---|---|---|
| 行为克隆的误差累积（compounding error） | 经典结论，原始论文未打开 | 第 4 周核对 |
| RoboDojo 的排行榜数字、真机本体，以及“真机部分只是补充检查”这一说法 | 只在检索摘要里出现，原文未找到 | 需要引用时打开论文正文 |
| 第 1 周第 4 节“各任务分支的观测、动作、成功条件”，以及 7.2 节“策略与控制的分界线会移动” | 概念性说法，未逐一对照平台 | 用到对应分支时核对 |
| 夹爪 vs 灵巧手、是否需要触觉等关于身体的争论 | 未找到合适的一手来源，正文未写 | 需要时专门调研 |
