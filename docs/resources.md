# 资料索引

> 手册正文不再使用行内标注，所有依据集中在这里。“核验”是指 Agent 在核验日期打开了原始页面或代码，确认引用的说法确实出现在其中。它**不代表**该说法被独立实验证实，也不代表学习者已复核。
> 平台版本变化很快：引用版本号前先回到官方页面确认。详细的调研过程记录在本地私有目录 `.learning/research/`，不随公开手册发布。

## 骨架与原理

| 编号 | 资料 | 本手册用它支持什么 | 核验 |
|---|---|---|---|
| R1 | Liu et al., *Aligning Cyber Space with Physical World: A Comprehensive Survey on Embodied AI*, [arXiv:2407.06886](https://arxiv.org/abs/2407.06886)（v8，2025-08-25） | 领域骨架：具身感知、具身交互、具身智能体、虚实迁移四个研究目标；第 II 节列出 6 类机器人形态（固定基座、轮式、履带、四足、人形、仿生）及其擅长场景 | 2026-10-13 核验摘要页；2026-10-14 核验第 II 节 |
| R2 | Lynch & Park, *Modern Robotics: Mechanics, Planning, and Control*, Cambridge University Press, 2017；[官方免费预印本与视频](https://hades.mech.northwestern.edu/index.php/Modern_Robotics) | 第 2 周：自由度与位形（2.1 节、定义 2.1）、任务空间与工作空间（2.5 节）、坐标系与四元数（第 3 章）、正运动学（第 4 章开头、例 4.3 关于 6 自由度）、逆运动学的多解与无解（第 6 章开头）、动力学定义（第 8 章）、控制系统组成与 PD 控制及重力下的稳态误差（11.1 节、11.4.1 节）、运动与力不能在同一方向独立控制（第 1 章）、接触三要素（第 12 章开头）；读者疑问补充：直流电机力矩 = 力矩常数 × 电流、力矩指令即电流指令、驱动器调电压、减速器放大力矩（8.9 节），轨迹 = 路径 + 时间安排、时间最优时间安排（第 9 章开头、9.4 节），PID 与 I 项稳定上限、“很多机器人控制器 Ki = 0”、前馈控制（11.4.1 节） | 2026-10-13 核验书目信息；2026-10-14 逐段核对上述章节。所读 PDF 为官网链接的 2017 年 5 月预印本；官网说明 2019 年 12 月的更新版只做了少量更正和补充，引用页码时以章节号为准 |
| R3 | Capuano et al., *Robot Learning: A Tutorial*, [arXiv:2510.12403](https://arxiv.org/abs/2510.12403) | 第 4 周的行为克隆、强化学习、VLA 入门候选教材 | 仅核对书目信息 |
| R4 | Gymnasium 文档：[Env API](https://gymnasium.farama.org/api/env/) | `reset()` 和 `step()` 的返回值；terminated（按任务规则终止）与 truncated（规则之外的截断，常为超时）；Gymnasium 本身不定义“成功” | 2026-10-13 核验 |
| R5 | Kim et al., *OpenVLA*, [arXiv:2406.09246](https://arxiv.org/abs/2406.09246) | VLA 的代表：7B 参数、约 97 万条真实机器人示范 | 2026-10-13 核验摘要页 |
| R12 | Open X-Embodiment Collaboration, *Open X-Embodiment: Robotic Learning Datasets and RT-X Models*, [arXiv:2310.08864](https://arxiv.org/abs/2310.08864)（v9，2025-05-14） | 跨身体：21 家机构、22 种机器人的数据；RT-X 模型借助其他平台的经验提升多种机器人的能力（正迁移） | 2026-10-14 核验摘要页 |

## 平台与基准

| 编号 | 资料 | 本手册用它支持什么 | 版本与核验 |
|---|---|---|---|
| R6 | Isaac Sim [官方文档](https://docs.isaacsim.omniverse.nvidia.com/latest/index.html) | 可导入 URDF / MJCF / USD；PhysX 或 Newton 物理；RTX 传感器；合成数据；Python 脚本（Core API）；硬件要求、物理基础、Hello World 与 URDF 导入器的具体页面见 R16 | 最新版本 6.2.0（GitHub 发布于 2026-10-14，文档版本选择器中为推荐版本）；此前 6.1.0（2026-09-10）；2026-10-13 核验，2026-10-14 更新 |
| R7 | Isaac Lab [官方文档](https://isaac-sim.github.io/IsaacLab/main/index.html)、[Releases](https://github.com/isaac-sim/IsaacLab/releases) | 官方定位：构建在 Isaac Sim 上的统一、模块化机器人学习框架；`decimation` 的定义（每个策略周期内的物理步数），环境步长 = decimation × 物理步长 | 最新正式标签为 v3.0.0-EA（抢先体验版，对应 Isaac Sim 6.1）；第 3 周补充：README 的版本对应表（`develop`、`release/3.0.0` 对应 Isaac Sim 6.2；`v3.0.0-beta2` 对应 6.0；`main`、v2.3.X 对应 4.5 / 5.0 / 5.1），Python 3.12 徽标，30 多个现成环境、可配 RSL RL / SKRL / RL Games / Stable Baselines，“不依赖 Kit 的 Newton 工作流不需要 Isaac Sim”；源码与工作流页面见 R17；2026-10-13 核验，2026-10-14 复核 |
| R8 | RoboTwin 2.0：论文 [arXiv:2506.18088](https://arxiv.org/abs/2506.18088)；[官方代码](https://github.com/RoboTwin-Platform/RoboTwin)（MIT 许可） | 50 个双臂任务、5 种本体、5 类域随机化。代码层面：依赖 `sapien==3.0.0b1`；`place_empty_cup` 的场景随机化、专家脚本读取真值、成功判定规则；本任务步数上限 500；物理步长默认 1/250 秒；一个动作内部拆成多个物理小步并逐步检查成功；评测脚本的成功率计算和“专家做不成的开局被跳过”。第 2 周补充：`take_action` 的两种动作格式、TOPP 时间参数化、规划失败时手臂不动；`robot.py` 的驱动刚度 1000 / 阻尼 200、`compute_passive_force` 重力补偿、观测读 `get_drive_target()` 而非 `get_qpos()`；`planner.py` 世界坐标系到基座坐标系的换算与 cuRobo 规划。第 3 周补充：`robot.py` 用 SAPIEN 的 URDF 加载器直接加载机器人；`take_action` 每个物理小步后调用 `_update_render()`，`get_obs` 里才更新相机图片；`scripts/requirements.txt` 无 Isaac 相关依赖，README 列出 IsaacLab-Arena 等分支（未读） | 代码基于 main 分支 commit ea8b211；2026-10-14 核验，当天复核 main 仍是该 commit（2026-09-24） |
| R9 | RoboDojo：[arXiv:2607.04434](https://arxiv.org/abs/2607.04434)、[官方代码](https://github.com/RoboDojo-Benchmark/RoboDojo)、[官网安装文档](https://robodojo-benchmark.com/doc/usage/install-and-download/) | 仿真加真机的统一评测：42 个仿真任务（基于 Isaac Sim）+ 18 个真机任务、3 种机器人本体、五个能力维度；当前版本只提供评测（eval-only）；策略经 XPolicyLab 接入；官方榜单走云端评测并带防作弊验证；安装文档：基于 Isaac Sim 5.1 和 Isaac Lab，建议 Ubuntu 22.04，显存 16 GB 以上、内存 32 GB 以上，驱动 570 或 580，CUDA 12.8，Docker 预留 300 GB；README 致谢列出 IsaacLab-Arena、RoboTwin 2.0、MagicSim 等依托项目 | README 徽标为 Python 3.11 / Isaac Sim 5.1 / Isaac Lab 2.3；2026-10-13 核验，2026-10-14 复核（仓库最近更新 2026-10-12） |
| R10 | Hugging Face LeRobot：[RoboTwin 文档](https://huggingface.co/docs/lerobot/robotwin)；数据集 [`lerobot/robotwin_unified`](https://huggingface.co/datasets/lerobot/robotwin_unified) | 本体 aloha-agilex 共 14 个自由度，三路相机；数据集元数据：27,500 局、标注 30 帧/秒，`observation.state` 和 `action` 均为 14 维；第 15950 局为“把空杯放到杯垫上”，179 帧 ；环境封装 [`src/lerobot/envs/robotwin.py`](https://github.com/huggingface/lerobot/blob/main/src/lerobot/envs/robotwin.py)（main 分支 commit ae2b57f）用 `joint_action` 作为策略看到的关节状态 | 文档是第三方封装，非 RoboTwin 官方；文档称数据集为 Apache 2.0 许可、超过 10 万条轨迹，但数据集元数据显示 27,500 局，原因未查明；2026-10-14 核验 |
| R11 | LeRobot 数据集可视化工具：[Space](https://huggingface.co/spaces/lerobot/visualize_dataset)、[源码](https://github.com/huggingface/lerobot-dataset-visualizer) | 第 1 周微实践：同步播放视频和关节曲线 | 链接返回正常（2026-10-14）；实际界面未目视检查 |
| R13 | SAPIEN 文档：[Hello World](https://sapien-sim.github.io/docs/user_guide/getting_started/hello_world.html)、[Drive Robot with PID Controller](https://sapien-sim.github.io/docs/user_guide/robotics/pid.html)；[GitHub](https://github.com/haosulab/SAPIEN) | 默认用 PhysX 5 模拟刚体；关节驱动公式：力 = 刚度 ×（目标位置 − 位置）+ 阻尼 ×（目标速度 − 速度）；不补偿被动力也不关重力时有稳态误差 | 文档为 sapien 3.0；RoboTwin 依赖 3.0.0b1（2024-05-22 发布）；2026-10-14 核验 |
| R14 | SciPy 文档：[`Rotation.as_quat`](https://docs.scipy.org/doc/scipy/reference/generated/scipy.spatial.transform.Rotation.as_quat.html) | 默认四元数顺序为 (x, y, z, w)，`scalar_first=True` 时实部在前 | 2026-10-14 核验 |
| R15 | mplib 源码：[`mplib/planner.py`](https://github.com/haosulab/MPlib/blob/main/mplib/planner.py) 的 `TOPP` | “Time-Optimal Path Parameterization”：用 toppra 在关节速度和加速度上限约束下求最快时间表 | 读的是 main 分支，RoboTwin 实际依赖的 mplib 版本未核对；2026-10-14 核验 |
| R16 | Isaac Sim 官方文档页：[Requirements](https://docs.isaacsim.omniverse.nvidia.com/latest/installation/requirements.html)、[Physics Simulation Fundamentals](https://docs.isaacsim.omniverse.nvidia.com/latest/physics/simulation_fundamentals.html)、[Hello World](https://docs.isaacsim.omniverse.nvidia.com/latest/core_api_tutorials/tutorial_core_hello_world.html)、[URDF Importer](https://docs.isaacsim.omniverse.nvidia.com/latest/importer_exporter/ext_isaacsim_asset_importer_urdf.html)；[GitHub 发布页](https://github.com/isaac-sim/IsaacSim/releases) | 第 3 周：硬件要求表（最低 RTX 4080、32 GB 内存、16 GB 显存、驱动 595 系列；Ubuntu 22.04 支持已弃用；无 RT Core 显卡不支持；官方表格未列 WSL2；需联网取资产）；时间线（无物理场景时默认每秒 60 步；120 对 60 与 100 对 30 两个例子）；刚体、碰撞体、凸包与凸分解、Z=80 的穿透例子与连续碰撞检测、物理里的角度用度；Hello World 用 Core API 创建会下落的方块；URDF 导入器的选项、命名替换、`effort` 转最大力、驱动刚度与阻尼需自行设置；6.2.0 发布日期 | 读取最新版文档（版本选择器推荐 6.2.0）；2026-10-14 核验，用 curl 读取页面原文，而非摘要 |
| R17 | Isaac Lab 源码与文档：[`manager_based_rl_env.py`](https://github.com/isaac-sim/IsaacLab/blob/06f2d42/source/isaaclab/isaaclab/envs/manager_based_rl_env.py#L177-L284)（`step`）、[`manager_based_env_cfg.py`](https://github.com/isaac-sim/IsaacLab/blob/06f2d42/source/isaaclab/isaaclab/envs/manager_based_env_cfg.py)（`decimation`）、[任务工作流](https://isaac-sim.github.io/IsaacLab/main/source/overview/core-concepts/task_workflows.html)、[README](https://github.com/isaac-sim/IsaacLab) | 第 3 周：一次 `step` 的结构（处理动作 → decimation 个物理小步 → 终止与奖励 → 重置已结束的子环境 → 重置后算观测）；向量化环境；`terminated` 与 `time_outs` 分开返回；`render_enabled` 为假时跳过相机渲染；manager 式与 direct 式的官方定义；版本对应表；含专有许可组件的提示 | `develop` 分支 commit 06f2d42（2026-10-14）；行号在该 commit 上核对；2026-10-14 核验 |
| R18 | ROS 的 URDF 规范：[model](https://wiki.ros.org/urdf/XML/model)、[joint](https://wiki.ros.org/urdf/XML/joint) | 第 3 周：根元素 `<robot>`；规范覆盖运动学动力学、外观、碰撞；只能表示树结构、连杆为刚体；关节类型；角度为弧度；`limit` 的 `lower`、`upper`、`effort`、`velocity` | 2026-10-14 核验 |
| R19 | OpenUSD：[Introduction to USD](https://openusd.org/release/intro.html) | 第 3 周：USD 用于交换和组装 3D 场景；分层与非破坏性覆盖；schema（几何、材质、物理等） | 文档版本 26.08；2026-10-14 核验 |
| R20 | PhysX 5 文档：[Simulation](https://nvidia-omniverse.github.io/PhysX/physx/5.5.1/docs/Simulation.html) | 第 3 周：`simulate(dt)` 把场景里所有物体向前推进这段时间，推进期间不允许读写场景；固定步长与子步（模拟频率高于应用更新率时用子步） | 读的是 5.5.1 版页面；2026-10-14 核验 |
| R21 | XPolicyLab：[README](https://github.com/XPolicyLab/XPolicyLab)、论文 [arXiv:2608.09892](https://arxiv.org/abs/2608.09892)（v3，2026-08-25） | 第 3 周：策略与评测环境之间的统一接口，把 N×M 套接线降为 N+M；统一观测、动作、轨迹格式和最小适配器接口；策略以服务运行，经 websocket 与环境客户端通信；README 称截至 2026 年 10 月接入 63 个策略（论文摘要写 42 个，是更早的数字；摘要说同一套适配器服务 RoboTwin 与 RoboDojo 仿真评测，也用于标准化真机评测） | README 读到“Supported Benchmarks”一节，论文只读摘要；2026-10-14 核验 |
| R22 | MuJoCo 官方文档：[Overview](https://mujoco.readthedocs.io/en/stable/overview.html)、[Computation](https://mujoco.readthedocs.io/en/stable/computation/index.html)、[XML Reference](https://mujoco.readthedocs.io/en/stable/XMLreference.html)、[Python 绑定](https://mujoco.readthedocs.io/en/stable/python.html)、[GitHub](https://github.com/google-deepmind/mujoco)（Apache-2.0）；[MuJoCo Warp](https://mujoco.readthedocs.io/en/stable/mjwarp/index.html)、[Newton](https://github.com/newton-physics/newton)、[Playground](https://github.com/google-deepmind/mujoco_playground) | 第 3 周 2.4、3.5、4.3 节：自我定位“general purpose physics engine”；MJCF 角度默认度、URDF 恒弧度；默认步长 0.002 秒；软接触；碰撞只针对凸形状；文档里的 CCD 指凸体碰撞检测；Python 数组是内存视图 | 3.16.0（2026-10-14 发布）；2026-10-15 读原文，未运行 |
| R23 | Blender 官方：[下载页](https://www.blender.org/download/)、[物理总览](https://docs.blender.org/manual/en/latest/physics/introduction.html)、[刚体](https://docs.blender.org/manual/en/latest/physics/rigid_body/introduction.html)、[命令行参数](https://docs.blender.org/manual/en/latest/advanced/command_line/arguments.html)、[作为 Python 模块](https://docs.blender.org/api/current/info_advanced_blender_as_bpy.html)、[PyPI bpy](https://pypi.org/project/bpy/)、[Blender Lab MCP](https://www.blender.org/lab/mcp-server/)；第三方：[BlenderProc](https://github.com/DLR-RM/BlenderProc) | 第 3 周 4.6 节与第 8 节：5.2.2 LTS；物理为动画和特效服务；`blender -b -P`；`bpy` 只支持 Python 3.13；官方 MCP 要求 Blender 5.1 以上，页面警告会无防护地执行 LLM 生成的代码；BlenderProc 是 DLR-RM 的项目；官方没有 URDF / MJCF 导出（依据站内索引检索，不是逐页阅读） | 5.2.2 LTS（2026-09-15）；2026-10-15 读原文，未运行；第三方未读代码 |
| R24 | Isaac Sim 的 agent 入口：[Agent Skills](https://docs.isaacsim.omniverse.nvidia.com/latest/development_tools/agent_skills.html)、[Isaac Sim MCP Server](https://docs.isaacsim.omniverse.nvidia.com/latest/development_tools/isaac_sim_mcp.html)、[Python Server](https://docs.isaacsim.omniverse.nvidia.com/latest/development_tools/python_server.html)、[Standalone Python](https://docs.isaacsim.omniverse.nvidia.com/latest/python_scripting/manual_standalone_python.html)；`v6.2.0` 标签的 [skills/SKILLS.md](https://github.com/isaac-sim/IsaacSim/blob/v6.2.0/skills/SKILLS.md) | 第 3 周第 8 节：官方 skills（44 个技能目录）；MCP 只做文档检索；Python Server 默认 127.0.0.1:8226、`require_auth` 默认关；安全边界在进程外的沙箱 | Isaac Sim 6.2.0 标签；文档页脚 2026-10-14；2026-10-15 读原文，未运行 |
| R25 | 其他工具的命令行与 agent 说明：Isaac Lab [skills/README.md](https://github.com/isaac-sim/IsaacLab/blob/develop/skills/README.md)；RoboTwin [README](https://github.com/RoboTwin-Platform/RoboTwin/blob/ea8b211/README.md)（commit ea8b211）；LeRobot [AGENT_GUIDE.md](https://github.com/huggingface/lerobot/blob/main/AGENT_GUIDE.md) | 第 3 周第 8 节：Isaac Lab 17 个面向用户的 skills、`uv run isaaclab train`；RoboTwin 的 `scripts/eval_policy.sh` 与 `--dry-run`；LeRobot 的 21 个 `lerobot-*` 命令 | Isaac Lab `develop` 分支（2026-10-15）；未运行 |

## 本手册自己的数据观察（Agent 执行，非论文结论）

| 观察 | 方法 | 日期 |
|---|---|---|
| 第 15950 局中，每一帧的 `action` 都等于下一帧的 `observation.state`（最大差值 0）。原因：RoboTwin 记录的关节值是驱动目标（见 R8） | 读取数据集 parquet 文件逐帧比较 | 2026-10-14 |
| 第 15950 局的夹爪与关节时间线（第 1 周 3.7 节） | 同上，结合从头部相机视频截取的 6 个关键帧 | 2026-10-14 |
| 第 15950 局右臂各关节在第 30→70、90→140 帧的变化量（第 2 周第 8 节 B（答案在第 12 节）） | 同上，读取 `observation.state` 第 8–14 维 | 2026-10-14 |
| 两连杆正/逆运动学数值、单关节 PD 四种情形与 PID 对比（第 2 周第 4、5、10 节，图 5–7） | 运行 [`experiments/w02_minimal_principles.py`](../experiments/w02_minimal_principles.py)（仅 Python 标准库，无随机数） | 2026-10-14 |
| 在 Windows 11 上安装并首次启动 Isaac Sim 6.2.0 完整应用（官方 Windows 包，MD5 与下载页一致）：启动日志显示版本 6.2.0、“Isaac Sim Full App is loaded”、识别到显卡和驱动、0 条错误和 9 条无害警告；首次启动约 13.5 分钟（含着色器与扩展预热）；日志显示着色器缓存默认在 `%LOCALAPPDATA%\ov\cache\shaders`、上限 4000 MB，扩展数据在 `%LOCALAPPDATA%\ov\data`；官方兼容性检查器由学习者运行，**检查器面板上的逐项判定没有留下日志，Agent 未看到** | 学习者运行并确认；Agent 读取 Kit 启动日志核对 | 2026-10-15 |
| 落体步长对比、薄板穿透（逐步检测与扫掠检测）、三种时钟的物理步数、单位陷阱、教学 URDF 的解析与正运动学（第 3 周第 2、3、9 节，图 9）；玩具模型，不是任何物理引擎 | 运行 [`experiments/w03_sim_loop_minimal.py`](../experiments/w03_sim_loop_minimal.py) 与 [`two_link_arm.urdf`](../experiments/assets/two_link_arm.urdf)（仅 Python 标准库，无随机数）；URDF 的正运动学与第 2 周脚本在 (30°, 45°) 上结果一致 | 2026-10-14 |

## 尚未核验，正文不作为结论

| 说法 | 现状 | 计划 |
|---|---|---|
| 行为克隆的误差累积（compounding error） | 经典结论，原始论文未打开 | 第 4 周核对 |
| RoboDojo 的排行榜数字、真机本体，以及“真机部分只是补充检查”这一说法 | 只在检索摘要里出现，原文未找到 | 需要引用时打开论文正文 |
| 第 1 周第 4 节“各任务分支的观测、动作、成功条件”，以及 7.2 节“策略与控制的分界线会移动” | 概念性说法，未逐一对照平台 | 用到对应分支时核对 |
| 夹爪 vs 灵巧手、是否需要触觉等关于身体的争论 | 未找到合适的一手来源，正文未写 | 需要时专门调研 |
| 数据集 `observation.state` 来自 RoboTwin 的 `joint_action`（驱动目标） | 由 R8、R10 代码与第 15950 局观察推断，转换脚本未找到 | 找到 LeRobot 的 RoboTwin 数据转换脚本后核对 |
| aloha-agilex 各关节的物理含义、底座在世界坐标系中的位置 | 只有数据集里的关节名和代码默认值 | 读本体资产中的 URDF 与 config.yml |
| Isaac Sim 的许可证条款 | GitHub 仓库 README 徽标写 Apache-2.0，仓库许可证文件显示为多项许可（接口返回“NOASSERTION”）；Isaac Lab README 提示 Isaac Sim 含专有许可组件 | 需要公开引用或分发时读许可证文件 |
| Isaac Sim 是否支持在 WSL2 上运行 | 官方硬件要求表没有列出 WSL2；容器文档只写明“Docker Compose 网页查看器部署不支持 Windows 主机（含 WSL）”，那只针对这一种部署方式；整体是否支持没有读到明确声明（检索摘要提到 WSL2 的说法只出现在 ROS 2 安装页，未逐页核实） | 安装前查官方安装文档与论坛 |
| Newton 物理后端 | 只读了 Newton README 的定位和 MuJoCo Warp 文档里的相关说明；没读 Newton 文档站，也没核实 Isaac Sim 选 Newton 时底下具体用哪个求解器 | 需要时读 Newton 文档与 Isaac Sim 的物理后端页 |
| MuJoCo 的使用比例（“最常用”） | 没有一手统计，正文不写 | 需要时找综述或统计 |
| MuJoCo 对刚体是否有连续碰撞检测 | 读过的文档页里没找到说明 | 需要写穿透相关句子时再查 |
| 官方 skills 在 Windows + WSL 的 Claude Code 里能否被发现 | 没有试 | 学习者授权后实测 |
| ROS 官方有没有 MCP | 只查了 ros2、ros、ros-infrastructure、osrf 四个组织，没找到 | 需要引用 ROS 与 agent 的关系时 |
| RoboTwin 的 IsaacLab-Arena 分支，RoboDojo 引用的 IsaacLab-Arena 与 MagicSim | 只在 README 里看到名字，没有读 | 需要时再读 |
| 第 3 周 4.4 节“成功检查的频率不同会漏掉短暂成立的成功条件” | 由两段代码得出的推论，没有实验验证 | 第 5 周读评测代码或做实验时验证 |
| 第 3 周第 6 节选型表与“迁移成本” | 个人归纳，没有实际迁移过 | 第 5 周选定平台后复核 |
| XPolicyLab 论文正文 | 只读摘要和 README | 第 4 周对照标准数据格式时读相关章节 |
