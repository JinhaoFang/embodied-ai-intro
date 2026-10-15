# 教学图示与源文件登记

**先有清晰的学习目标，再决定是否画图。** 只有图能让读者更快、更准确地理解知识时才画；不需要图时，直接用文字或小表。优先知识地图、架构图及可编辑 SVG，闭环数据流图按需使用，Mermaid 不是默认选项。

统一要求：**好看、简洁、实用、不增加认知负担**。不使用装饰性渐变、炫酷背景或多余图标；分类、组成、真实执行流程、反馈箭头必须准确区分，必要时拆成多张图。

生成式图片只有在**提前获得学习者明确同意**后才可调用；授权前不得生成。登记时写明授权情况；生成图只作辅助示意，不可冒充仿真运行、实验数据或技术证据。编辑源文件和渲染文件都应保留，引用第三方素材时注意许可。

| 图 | 读者看完应理解什么 | 类型 | 编辑源文件 / 脚本 | 证据等级与示意状态 | 使用位置 | 生图授权 / 检查备注 |
|---|---|---|---|---|---|---|
| 图 1 三把尺子 | 闭环环节、任务分支、工具生态是三把不同的尺子，同一样东西在每把尺子上都有位置 | 知识地图（分类，无箭头） | [`fig-01-three-views.svg`](fig-01-three-views.svg)（手写 SVG，直接编辑） | 教学归纳，非实测；平台归类依据 resources R6–R10 | `docs/knowledge-map.md` §3；`docs/chapters/week-01.md` §2 | 非生成式。v2（2026-10-14）修正“三列彼此独立”的矛盾说法，并合并重叠的工具格；Agent 以 960×520 渲染检查；学习者未审阅 |
| 图 2 闭环与一次 step 的内部 | 策略在环境外；一次 step 内部由控制器、物理推进、感知和成功判定组成；成功规则在设计时写定；评测脚本统计成功率 | 闭环数据流图 + 系统边界 | [`fig-02-closed-loop.svg`](fig-02-closed-loop.svg)（手写 SVG，直接编辑） | 以 RoboTwin `place_empty_cup` 为例的教学抽象；依据 R4、R8（官方代码）；非实测 | `docs/chapters/week-01.md` §3 | 非生成式。v2（2026-10-14）加入 step 边界和评测出口；Agent 以 960×690 渲染检查；学习者未审阅 |
| 图 3 第 15950 局关键帧 | 把示范时间线和真实画面对上（第 0、60、90、130、155、178 帧） | 数据截图拼图 | [`fig-03-episode15950-keyframes.png`](fig-03-episode15950-keyframes.png)：用 ffmpeg 从 `lerobot/robotwin_unified` 的 `videos/observation.images.cam_high/chunk-000/file-112.mp4` 按时间戳（起点 844.567 秒，+帧号/30）截取，缩放到 320 宽后 3×2 拼接 | **真实数据截图**，非示意 | `docs/chapters/week-01.md` §3.7、§5 | 非生成式。许可：LeRobot 文档称数据集为 Apache 2.0，但数据集页面无许可证说明；**公开发布前请学习者确认** |
| 图 4 一个动作的完整旅程 | 从策略输出到关节转动要经过规划、时间参数化、每个物理小步内的控制与物理推进；每步分别属于运动学、轨迹生成、控制、动力学与接触 | 系统架构 + 执行顺序（纵向流程，右列为学科归属） | [`fig-04-action-pipeline.svg`](fig-04-action-pipeline.svg)（手写 SVG，直接编辑） | 依据 RoboTwin 官方代码 commit ea8b211（`take_action`、`robot.py`、`planner.py`），非实测 | `docs/chapters/week-02.md` 第 1 节 | 非生成式。v1（2026-10-14）；Agent 以 900×712 用 Chromium 渲染检查；学习者未审阅 |
| 图 5 两连杆的两个逆解 | 同一个手的位置可以有两组关节角；可到达区域是圆环 | 几何示意（坐标按真实计算绘制） | 脚本 [`experiments/w02_minimal_principles.py`](../../experiments/w02_minimal_principles.py) 生成 `fig-05-two-link-ik.svg`；改图请改脚本后重跑 | **Agent 运行脚本计算**，公式出自 *Modern Robotics* 第 4、6 章 | `docs/chapters/week-02.md` 4.2 节 | 非生成式。v1（2026-10-14）；Agent 以 820×540 渲染检查；学习者未审阅 |
| 图 6 PD 控制的四种表现 | 只有 P 会来回晃；PD 临界阻尼平稳到达；有重力时留下稳态误差；加重力补偿后消除 | 数值仿真曲线 | 同上脚本生成 `fig-06-pd-response.svg` | **Agent 运行的数值仿真**（单关节简化模型，参数取自 *Modern Robotics* 11.4 节，非 aloha-agilex 实参） | `docs/chapters/week-02.md` 5.2 节 | 非生成式。v1（2026-10-14）；Agent 以 900×500 渲染检查；学习者未审阅 |
| 图 7 PD、PID 与重力补偿 | 有重力时 PD 留下稳态误差；PID 靠积分最终到位但冲过头、更慢；重力补偿（前馈）又快又稳 | 数值仿真曲线 | 同上脚本生成 `fig-07-pid-vs-pd.svg` | **Agent 运行的数值仿真**（同一单关节简化模型，Ki = 2） | `docs/chapters/week-02.md` 10.5 节 | 非生成式。v1（2026-10-14）；Agent 以 900×500 渲染检查；学习者未审阅 |
| 图 8 四个平台各在哪一层 | 物理引擎、仿真器、学习框架、任务集 / 基准、策略接口是五个不同的层；Isaac Sim 与 SAPIEN 同层、做同一类事（对具体项目通常二选一），Isaac Lab 建在 Isaac Sim 上，RoboTwin 与 RoboDojo 是基准，XPolicyLab 在两个基准之上；两套栈各自独立 | 系统架构 / 依赖分层（上下位置表示“建在……之上”，无箭头线表示接口连接，不是运行时序） | [`fig-08-platform-layers.svg`](fig-08-platform-layers.svg)（手写 SVG，直接编辑） | 教学归纳，非实测；依据 resources R6–R9、R13、R16、R17、R21（官方文档、README、源码，2026-10-14 核验）；RoboDojo 与 RoboTwin 之间的借用关系、RoboTwin 的 IsaacLab-Arena 分支未读，图中不画 | `docs/chapters/week-03.md` 4.2 节 | 非生成式。v1（2026-10-14）；Agent 以 940×780 用 Chromium 渲染检查，并据 RoboTwin 仓库核对修正“主分支用 SAPIEN”的措辞；据独立审查修改：版本措辞只写“严格配对，见第 7 节”，XPolicyLab 的真机评测不专指 RoboTwin，图例改为“建在……上的这一套”；版本号变化快，改图前先回官方页面确认；学习者未审阅 |
| 图 9 步长太大时小球穿过薄板 | 仿真器只在每一步的整点看世界；步长 1/60 秒时，上一步在板上方、下一步已在板下方，中间没有一步落在检测窗口内；步长 1/1000 秒时点足够密，能发现碰撞 | 数值仿真示意（点的位置按真实计算绘制） | 脚本 [`experiments/w03_sim_loop_minimal.py`](../../experiments/w03_sim_loop_minimal.py) 的 `--tunnel --out docs/assets` 生成 `fig-09-tunneling.svg`；改图请改脚本后重跑 | **Agent 运行的纯 Python 玩具模型**，不是 PhysX、SAPIEN 或 Isaac Sim；场景仿照 Isaac Sim 文档 Z=80 的例子，数值是脚本自己设定的 | `docs/chapters/week-03.md` 2.4 节 | 非生成式。v1（2026-10-14）；Agent 以 900×520 渲染检查；薄板按比例绘制；学习者未审阅 |
