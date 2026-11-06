# 图片登记表

每张图一行。规范见 [`docs/agents/figures.md`](../agents/figures.md)：先写清这张图回答什么问题，再画；文字或小表更清楚时不画。SVG 结构、几何与数据图由代码生成，样式来自 `tools/figstyle.py`；PNG 包括真实截图与生成式示意，来源与处理方法分别注明。`tools/check_figures.py` 会检查每个 `fig-*` 文件都在本表登记。

生成式图片须事先获得学习者明确授权（逐张或常设授权），生图服务的地址与密钥只放在仓库根目录 `.env`（已忽略）。2026-11-06 学习者明确要求后续引入生图辅助理解、记忆和阅读兴趣；目前书中没有使用生成式图片：第 7 章初稿的生成式场景图在重写时换成了数据图，需要场景示意时仍可按上述规则生成。

## 课程地图与章首路线图

| 图 | 结论（图内标题） | 源文件 | 使用位置 | 检查与许可 |
|---|---|---|---|---|
| 课程地图 [`fig-0-course-map.svg`](fig-0-course-map.svg) | 入门篇六章：先看全景，再展开原理、系统与证据 | `figures/roadmap.py` | `README.md` | 2026-10-18 v1；Agent 用 librsvg 以 920 宽渲染目检；学习者未审阅 |
| 图 1.1 [`fig-1-1-roadmap.svg`](fig-1-1-roadmap.svg) | 第 1 章先把整个闭环走一遍，后面五章各打开其中一块 | 同上 | 第 1 章开头 | 同上。组件位置全书固定，改动前先读 `roadmap.py` 文件头 |
| 图 2.1 [`fig-2-1-roadmap.svg`](fig-2-1-roadmap.svg) | 第 2 章打开“动作 → 物理运动”这一段 | 同上 | 第 2 章开头 | 同上 |
| 图 3.1 [`fig-3-1-roadmap.svg`](fig-3-1-roadmap.svg) | 第 3 章看清“环境”由哪几层软件搭起来 | 同上 | 第 3 章开头 | 同上 |
| 图 4.1 [`fig-4-1-roadmap.svg`](fig-4-1-roadmap.svg) | 第 4 章回答策略从哪里来：示范 → 训练集 → 策略 | 同上 | 第 4 章开头 | 同上 |
| 图 5.1 [`fig-5-1-roadmap.svg`](fig-5-1-roadmap.svg) | 第 5 章把各部分接回系统：信息、动作和判分怎样协同 | 同上 | 第 5 章开头 | 同上 |
| 图 6.1 [`fig-6-1-roadmap.svg`](fig-6-1-roadmap.svg) | 第 6 章把表现放回条件：一次成功支持多大的能力结论 | 同上 | 第 6 章开头 | 同上 |
| 图 7.1 [`fig-7-1-roadmap.svg`](fig-7-1-roadmap.svg) | 第 7 章把任务展开为能力，再逐项拿掉看失败方式 | `figures/roadmap.py` | 第 7 章开头 | 2026-11-06；沿用原闭环位置，更新第二阶段章节归属，步骤改为本章五节；已渲染目检，待学习者审阅 |

## 各章的图

2026-11-06 通查：附录里的图 5.2–5.4、6.3–6.4 并入正文，各章图号按首次出现的顺序重排（Isaac Sim 窗口截图成为图 5.5，仅在附录 B 出现）；第 4、6 章补自绘图和两幅取自 CC BY 4.0 论文的图。图的来源与数据不变。课程地图和章首路线图按新的主干关系更新，组件位置保持固定。

| 图 | 结论（图内标题） | 图型 | 源文件 | 证据 | 使用位置 | 检查与许可 |
|---|---|---|---|---|---|---|
| 图 1.2 [`fig-1-2-three-views.svg`](fig-1-2-three-views.svg) | 同一样东西，在三把尺子上各有一个位置 | 知识地图（分类，无箭头） | `figures/ch01.py` | 归纳；平台归类依据 resources R6–R10 | 第 1 章第 2 节；`docs/knowledge-map.md` 第 3 节 | 原图 1 的 v3（2026-10-18）：第一列按角色着色，加粗标出 RoboTwin 2.0 在三列的位置；学习者未审阅 |
| 图 1.3 [`fig-1-3-closed-loop.svg`](fig-1-3-closed-loop.svg) | 策略在环境外；成功由环境按事先写好的规则判定 | 闭环数据流图 + 系统边界 | `figures/ch01.py` | 源码：RoboTwin ea8b211（R4、R8）；教学抽象 | 第 1 章第 3 节 | 原图 2 的 v3（2026-10-18）：改用课程地图的位置，策略在左；学习者未审阅 |
| 图 1.4 [`fig-1-4-success-geometry.svg`](fig-1-4-success-geometry.svg) | 成功是四条规则同时成立：水平靠近、高度一致、两只夹爪都张开 | 几何示意（三个并排面板，圆与带按 1 cm = 14 px） | `figures/ch01.py` | 源码：RoboTwin ea8b211 `place_empty_cup.py` 的 `check_success`（eps = 0.035 m，高度差 0.015 m，左右夹爪都张开）；示例点（2.2 cm / 4.8 cm、0.8 cm / 4 cm）是示意，不是某一局的数据 | 第 1 章 3.6 节 | 2026-11-06；约 920 px 宽渲染目检，三个面板在画布内、示例标注不压圆；待审阅 |
| 图 1.5 [`fig-1-5-episode15950-keyframes.png`](fig-1-5-episode15950-keyframes.png) | 一局示范的六个时刻 | 截图拼图 | 用 ffmpeg 从 `lerobot/robotwin_unified` 的 `videos/observation.images.cam_high/chunk-000/file-112.mp4` 按时间戳（起点 844.567 秒，+帧号/30）截第 0、60、90、130、155、178 帧，缩放到 320 宽后 3×2 拼接 | 真实数据截图 | 第 1 章 3.7 节 | 原图 3（现为图 1.5）。许可：LeRobot 文档称数据集为 Apache 2.0，但数据集页面无许可证说明；**公开发布前请学习者确认** |
| 图 2.2 [`fig-2-2-action-pipeline.svg`](fig-2-2-action-pipeline.svg) | 从策略的 14 个数到关节转动，中间隔着四门学问 | 执行顺序图（右列为学科归属） | `figures/ch02.py` | 源码：RoboTwin ea8b211（`take_action`、`robot.py`、`planner.py`） | 第 2 章第 1 节 | 原图 4 的 v2（2026-10-18）：成功检查单列为“真值与判分”一格；学习者未审阅 |
| 图 2.3 [`fig-2-3-degrees-of-freedom.svg`](fig-2-3-degrees-of-freedom.svg) | 门有 1 个自由度，桌上的硬币有 3 个，空中的杯子有 6 个 | 物体与几何示意（三个并排的小场景） | `figures/ch02_extra.py` | 归纳 · Modern Robotics 第 2 章的例子 | 第 2 章 2.1 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 2.4 [`fig-2-4-six-joint-arm.svg`](fig-2-4-six-joint-arm.svg) | 六个转动关节串成一条链：前三个送手到位，后三个调手的朝向 | 物体与几何示意（侧视结构，蓝弧表示转动方式） | `figures/ch02_extra.py` | 归纳 · 转轴类型按关节名称推断，未对照 aloha-agilex 的 URDF，图上与正文都已写明 | 第 2 章 2.2 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 2.5 [`fig-2-5-world-to-base.svg`](fig-2-5-world-to-base.svg) | 同一个杯子，在世界坐标系是 (0.2, 0)，在基座坐标系是 (0.65, −0.2) | 物体与几何示意（俯视，两套坐标轴，按比例） | `figures/ch02_extra.py` | 计算 · 正文 3.2 节手算：先减 (0.2, 0.65)，再转 −90° | 第 2 章 3.2 节 | 2026-11-06；约 800 px 宽渲染目检；底座位置是举例用的默认值；待审阅 |
| 图 2.6 [`fig-2-6-two-link-ik.svg`](fig-2-6-two-link-ik.svg) | 同一个手的位置，有两组关节角都能到达 | 几何示意（坐标按计算绘制） | `experiments/ch02_minimal_principles.py --out` | 计算；公式出自 *Modern Robotics* 第 4、6 章 | 第 2 章 4.2 节 | 原图 5 的 v2（现为图 2.6）（2026-10-18，换共享样式）；学习者未审阅 |
| 图 2.7 [`fig-2-7-trajectory-vs-step.svg`](fig-2-7-trajectory-vs-step.svg) | 目标一步到位，力矩一开始就冲到最大；排成时间表后，力矩小而平稳 | 数据图（两个面板：角度与力矩） | `experiments/ch02_minimal_principles.py --out` | 计算 · 单关节简化模型，Kp = 5，Kd 临界阻尼，时间表 1.5 s 三次平滑；力矩绝对值最大 3.93 与 0.95 N·m，超调 3.4° | 第 2 章 4.4 节 | 2026-11-06；约 800 px 宽渲染目检；超调如实标出；待审阅 |
| 图 2.8 [`fig-2-8-pd-response.svg`](fig-2-8-pd-response.svg) | 只有 PD 时，重力让关节永远差一点；加上重力补偿就到位 | 数据图（数值仿真曲线） | 同上 | 计算；单关节简化模型，参数取自 *Modern Robotics* 11.4 节，非 aloha-agilex 实参 | 第 2 章 5.2 节 | 原图 6 的 v2（现为图 2.8）；学习者未审阅 |
| 图 2.9 [`fig-2-9-grip-forces.svg`](fig-2-9-grip-forces.svg) | 夹住杯子靠指尖压力产生摩擦，摩擦力托得住重力，杯子才会跟着手上去 | 受力示意（正视图） | `figures/ch02_extra.py` | 归纳 · 库仑摩擦的一阶模型，Modern Robotics 第 12 章；无数值 | 第 2 章 7.2 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 2.10 [`fig-2-10-drive-chain.svg`](fig-2-10-drive-chain.svg) | 控制器输出的力矩要经过驱动器、电机和减速器，才变成关节的转动 | 执行顺序图（含关节自己的闭环） | `figures/ch02_extra.py` | 归纳 · Modern Robotics 8.9 节，未核对实际电机 | 第 2 章 10.4 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 2.11 [`fig-2-11-pid-vs-pd.svg`](fig-2-11-pid-vs-pd.svg) | 有重力时：PD 差一点，PID 冲过头后到位，重力补偿又快又稳 | 数据图 | 同上 | 计算；同一模型，Ki = 2 | 第 2 章 10.5 节 | 原图 7 的 v2（现为图 2.11）；学习者未审阅 |
| 图 3.2 [`fig-3-2-three-clocks.svg`](fig-3-2-three-clocks.svg) | 物理步、渲染帧、策略步各按自己的节奏走，不必对齐 | 时间展开对照图（三行共用时间轴） | `figures/ch03.py` | 计算 · 物理 100 步/秒、渲染 30 帧/秒时每帧含 3、3、4 循环个物理步（构建时断言，与 `ch03_sim_loop_minimal.py --clocks` 一致）；每 10 个物理步一次决策取自 Isaac Lab 文档的 decimation 例子 | 第 3 章 2.3 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 3.3 [`fig-3-3-tunneling.svg`](fig-3-3-tunneling.svg) | 步长太大时，两步之间小球已经整个穿过了薄板 | 数据图（点按计算绘制） | `experiments/ch03_sim_loop_minimal.py --tunnel --out` | 计算；纯 Python 玩具模型，不是 PhysX、SAPIEN 或 Isaac Sim；场景仿照 Isaac Sim 文档 Z=80 的例子 | 第 3 章 2.4 节 | 原图 9 的 v2（现为图 3.3）；薄板按比例绘制；学习者未审阅 |
| 图 3.4 [`fig-3-4-urdf-tree.svg`](fig-3-4-urdf-tree.svg) | URDF 把机器人写成一棵树：连杆是节点，关节是连接 | 结构图加物体示意（左：连杆关节树，右：关节取 (90°, −90°) 的俯视） | `figures/ch03.py` | 源码 · `experiments/assets/two_link_arm.urdf`（教学用，不是真实机器人）；手的位置与第 2 章、3.1 节脚本一致 | 第 3 章 3.1 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 3.5 [`fig-3-5-platform-layers.svg`](fig-3-5-platform-layers.svg) | 先分清工具的层次，再看具体组合 | 分层与架构图（依赖，不是时序） | `figures/ch03.py` | 原平台源码与文档，以及 R22、R48–R50 的 MuJoCo / Newton 官方资料 | 第 3 章 4.2 节 | 2026-11-06：补 Newton 的独立引擎位置，左列固定 RoboDojo 5.1 路径改为 PhysX，避免暗示旧版本支持 Newton；第三列说明上层任务与学习库。已重建、通过一致性检查，并按约 800 px 宽渲染目检；学习者未审阅新增内容 |
| 图 3.6 [`fig-3-6-mesh-convex-hull.svg`](fig-3-6-mesh-convex-hull.svg) | 一个凸包会把圆环的孔也包进去 | 物体与几何对照（新增用途：让网格与凸包可被直接识别） | `figures/ch03_shapes.py`，同一程序化圆环的表面和解析凸包 | 计算；原理参考 R16 圆环教程；凸包体积另用 SciPy 独立核对，非引擎实测 | 第 3 章 4.8 节，2.5 节引导查阅 | 2026-11-06；约 800 px 宽渲染目检，几何与文字符合；代码原创，待审阅 |
| 图 4.2 [`fig-4-2-split-frames-vs-episodes.svg`](fig-4-2-split-frames-vs-episodes.svg) | 两种留出方式：随机留出 20% 的帧，或整整两局 | 数据图（每局一行，格子是帧） | `figures/ch04_extra.py`，读 `experiments/data/ch04_place_empty_cup_15950-15959.csv`，误差调用 `experiments/ch04_demo_to_samples.py` 的同一个函数 | 计算：最近邻抄答案的笨策略，离线，种子 0；误差 0.0040、0.0370 与正文一致 | 第 4 章 2.4 节 | 2026-11-06；约 800 px 宽渲染目检；不标左右手，避免提前揭晓必做第 3 关；待审阅 |
| 图 4.3 [`fig-4-3-train-vs-inference.svg`](fig-4-3-train-vs-inference.svg) | 采集、训练、推理是三个分开的阶段，只靠文件交接 | 时间展开对照（三个面板各自成环，面板间是一次性交接） | `figures/ch04.py` | 源码：训练与推理依据 LeRobot（R30），采集依据 RoboTwin（R8） | 第 4 章 3.2 节 | 原图 10 的 v2（现为图 4.3）（2026-10-18）：交接箭头改为水平对齐；学习者 2026-10-16 确认过 v1.1 的内容 |
| 图 4.4 [`fig-4-4-how-actions-feed-back.svg`](fig-4-4-how-actions-feed-back.svg) | 没有记忆的策略，上一步的影响经过世界传回来 | 时间展开对照 | `figures/ch04.py` | 归纳；训练与推理循环依据 LeRobot（R30） | 第 4 章 3.3 节 | 原图 11 的 v2（现为图 4.4）（2026-10-18）：训练一行加“与预测无关”的 ✕ 虚线；学习者 2026-10-16 确认过 v1 的内容 |
| 图 4.5 [`fig-4-5-drift-and-dagger.svg`](fig-4-5-drift-and-dagger.svg) | 训练时只见过专家走过的状态，走偏之后就没有数据可学 | 机制示意（两个面板对照） | `figures/ch04_extra.py` | 归纳 · Ross 等 2010、2011；示意非实测 | 第 4 章 4.1 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 4.6 [`fig-4-6-average-trap.svg`](fig-4-6-average-trap.svg) | 同一个输入对应两种动作标签，取平均的输出哪一种都不是 | 数据图（散点，坐标轴放大并在副标题注明） | `figures/ch04_extra.py`，读同一份 CSV | 计算：第 15950–15959 局第 1 帧的夹爪动作值；第 1 帧 10 局状态相同、动作两种，已由 `--part start` 核对 | 第 4 章 5.1 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 4.7 [`fig-4-7-act-chunking.svg`](fig-4-7-act-chunking.svg) | ACT 每一步都预测一整块动作，同一时刻的多个预测加权平均 | 机制示意（两排时间轴） | `figures/ch04_extra.py` | 归纳 · ACT 论文 IV-A 节（权重 exp(−m·i)，最早的权重最大）；块长 k = 6、m = 0.5 为示意取值，权重为手算 | 第 4 章 5.2 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 4.8 [`fig-4-8-diffusion-denoise-modes.svg`](fig-4-8-diffusion-denoise-modes.svg) | 扩散策略从随机动作出发反复去噪，每次落在某一种做法上，不会取平均 | 机制示意（去噪三阶段 + 绕障碍对比） | `figures/ch04_extra.py` | 归纳 · 扩散策略论文第 2、4.1 节；曲线为固定种子的示意数据，非实测 | 第 4 章 5.3 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 4.9 [`fig-4-9-openvla-architecture.png`](fig-4-9-openvla-architecture.png) | VLA 把相机画面和语言指令送进同一个语言模型，输出的动作词元再还原成机器人动作 | 第三方论文图（架构图） | Kim 等 *OpenVLA*（arXiv:2406.09246）图 2，取自 `https://arxiv.org/html/2406.09246v3/openvla_model.png`，原样使用 | 引用 · 论文整体声明 CC BY 4.0（2026-11-06 读 arXiv 摘要页）；图注已核对 | 第 4 章第 6 节 | 2026-11-06；图内文字为英文；署名与许可见图注与 `THIRD_PARTY.md`；待审阅 |
| 图 4.10 [`fig-4-10-frame0-ten-episodes.png`](fig-4-10-frame0-ten-episodes.png) | 10 局示范开局时，头部相机拍到的画面 | 截图拼图（不标答案，供必做练习作答） | 用 ffmpeg 从 `lerobot/robotwin_unified`（revision 1287871）的 `videos/observation.images.cam_high/chunk-000/file-112.mp4` 按 `meta/episodes` 的 `from_timestamp` 各截第一帧，缩放到 320×240 后 5×2 拼接、左上角标局号 | 真实数据截图；Agent 逐张目检，杯子在右侧的 6 局用右手、左侧的 4 局用左手，与脚本 `--part start` 一致 | 第 4 章第 8 节 | 原图 12（现为图 4.10）。许可同图 1.5，**公开发布前请学习者确认** |
| 图 5.2 [`fig-5-2-pick-place-keyframes.png`](fig-5-2-pick-place-keyframes.png) | 一局成功运行的六个时刻 | 仿真截图拼图（3×2） | 改写脚本 `experiments/ch05_pick_place_variants.py --headless --test --capture <目录>` 在阶段切换时用视口截图，ffmpeg 缩放到 420 宽、加标题条后拼接 | 真实仿真截图（Isaac Sim 6.2.0）；截图运行的阶段时间线与不截图的运行逐行相同 | 第 5 章第 1 节、附录 B 2.4 节 | 原图 14（现为图 5.2，2026-11-06 并入正文）。画面来自 NVIDIA 官方 Franka 资产的渲染；**公开发布前请学习者确认资产渲染图的使用许可** |
| 图 5.3 [`fig-5-3-pick-place-call-chain.svg`](fig-5-3-pick-place-call-chain.svg) | 控制器说“完成”不等于成功：判分读真值，写在控制器外面 | 执行顺序图（开局、循环、判分三列；朱红是失败出口） | `figures/ch05.py` | 源码：Isaac Sim 6.2.0 `pick_place.py`、`controllers/pick_place.py`、`scenario.py`；阈值与时间来自源码和真实运行（`docs/experiments/ch05-pick-place-runs.md`） | 第 5 章 2.2 节、附录 B 2.1 节 | 原图 13 的 v2（2026-10-18）：三道关的失败改成汇总线，读真值的 reset 和关 2、关 3 用“真值与判分”色；学习者未审阅 |
| 图 5.4 [`fig-5-4-nudge-three-outcomes.png`](fig-5-4-nudge-three-outcomes.png) | 同一个开环的专家，方块被挪开 2、4、8 cm，结局完全不同 | 仿真截图拼图（1×3） | 同上脚本分别加 `--nudge 0 0.02`、`0.04`、`0.08` 与 `--capture`，取抬起开始、失败瞬间、合爪开始三张 | 真实仿真截图 | 第 5 章 4.2 节、附录 B 第 9 节 | 原图 15（现为图 5.4，2026-11-06 并入正文）。许可同图 5.4 |
| 图 5.5 [`fig-5-5-isaac-sim-window.png`](fig-5-5-isaac-sim-window.png) | Isaac Sim 窗口分六个区域 | 软件界面截图 + 编号标注 | 带窗口运行改写脚本（`--test --hold`）后截取该窗口，裁掉边缘，用 SVG 叠加编号圆点后经 `tools/render_svg.py` 渲染、ffmpeg 缩到 1152 宽；标注源文件未入库（内嵌整张截图，约 0.9 MB） | 真实软件截图（Isaac Sim 6.2.0；命令行版脚本判分结束、`--hold` 让窗口留着时截取） | 附录 B 1.2 节 | 原图 16（现为图 5.5）。**公开发布前请学习者确认软件界面截图的使用许可** |
| 图 6.2 [`fig-6-2-where-changes-enter.svg`](fig-6-2-where-changes-enter.svg) | 每一类变化从闭环的不同位置进入，读真值的脚本不走观测这条路 | 闭环数据流图（沿用路线图位置，圈号对应五类变化） | `figures/ch06.py`，位置来自 `figures/roadmap.py` | 归纳 · 教学分类，不是完整分类 | 第 6 章第 3 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 6.3 [`fig-6-3-pilot-grid.svg`](fig-6-3-pilot-grid.svg) | 成功的区域不是“离得近就行” | 数据图（俯视散点，按真实坐标） | `experiments/ch06_position_sweep.py figure`，读 `experiments/data/ch06/pilot-grid.csv`；完整参数见 `figures/build.py` | 实测：Isaac Sim 6.2.0，49 局；0.855 m 圆弧依据 R47 | 第 6 章第 4 节、附录 C 2.3 节 | 原图 17 的 v2（现为图 6.3）（2026-10-18，换共享样式与结果编码）；学习者未审阅 |
| 图 6.4 [`fig-6-4-conditions-a-b.svg`](fig-6-4-conditions-a-b.svg) | 同一个专家、同一套规则，抽样范围一变，成功率就变 | 数据图（两个面板，虚线框为抽样范围） | 同上，读 `A.csv`、`B.csv` | 实测：各 50 局 | 第 6 章第 4 节、附录 C 3.1 节 | 原图 18 的 v2（现为图 6.4）；学习者未审阅 |
| 图 6.5 [`fig-6-5-simpler-visual-matching.png`](fig-6-5-simpler-visual-matching.png) | 同一个场景的四种画面：真实、原始仿真、叠上真实背景、再匹配纹理 | 第三方论文图（照片拼图，重新排版） | Li 等 *SIMPLER*（arXiv:2405.05941）图 4；从论文源码包 `figures/visual_matching.pdf` 取出 12 张嵌入位图，用 ffmpeg 缩放到 300×240、按 3×4 排列、加中文列标签，画面本身未改动 | 引用 · 论文整体声明 CC BY 4.0（2026-11-06 读 arXiv 摘要页）；图注已与论文图 4 核对 | 第 6 章 6.3 节 | 2026-11-06；已目检列标签与原图一致；署名与许可见图注与 `THIRD_PARTY.md`；待审阅 |
| 图 7.2 [`fig-7-2-toy-world.svg`](fig-7-2-toy-world.svg) | 椅子挡在路上：全部具备的机器人绕过去，只走直线的撞上椅子 | 俯视示意图（玩具世界里同一种子的两次运行轨迹） | `figures/ch07.py`，数据来自 `experiments/ch07_capability_bench.py`（种子 2） | 计算：玩具世界，不是真实机器人 | 第 7 章第 2 节 | 2026-11-06；约 920 px 宽渲染目检，轨迹、椅子、遮挡区与图例不重叠；待审阅 |
| 图 7.3 [`fig-7-3-ablation-matrix.svg`](fig-7-3-ablation-matrix.svg) | 拿掉一项能力：有的在静态场景就崩，有的要换个场景才露出来 | 数据图（8 种配置 × 3 种场景的成功率条） | `figures/ch07.py`，数据来自 `experiments/ch07_capability_bench.py`，每格 200 局 | 计算：玩具世界；数字与 `experiments/data/ch07_capability_ablation.csv` 一致 | 第 7 章第 3 节 | 2026-11-06；约 920 px 宽渲染目检；待审阅 |
| 图 7.4 [`fig-7-4-estimators.svg`](fig-7-4-estimators.svg) | 记得越牢越准，也越难相信世界变了：估计的记忆长度要看世界多久变一次 | 数据图（四种估计器的误差随时间变化） | `figures/ch07.py`，数据来自 `experiments/ch07_capability_bench.py --estimators`，200 个种子平均 | 计算：玩具世界，机器人不动、杯子在第 5 s 被挪走 1.2 m | 第 7 章第 3 节 | 2026-11-06；约 920 px 宽渲染目检；待审阅 |

入门篇原有 SVG 在 2026-10-18 由 Agent 用系统 librsvg 按原尺寸渲染目检过，并通过 `tools/check_figures.py --rebuild`。之后新增和改动的图验证状态见各行。

2026-11-06：七张课程与章首路线图已由源文件重建，通过重建一致性检查，并由 Agent 用 librsvg 按约 800 px 宽渲染目检。结构和步骤文字与修订正文一致；学习者尚未审阅。其余图未改来源或数据。
