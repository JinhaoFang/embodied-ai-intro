# 图片登记表

每张图一行。规范见 [`docs/agents/figures.md`](../agents/figures.md)：先写清这张图回答什么问题，再画；文字或小表更清楚时不画。SVG 结构、几何与数据图由代码生成，样式来自 `tools/figstyle.py`；PNG 与 JPG 包括真实截图与生成式示意，来源与处理方法分别注明。`tools/check_figures.py` 会检查每个 `fig-*` 文件都在本表登记。

生成式图片须事先获得学习者明确授权（逐张或常设授权），服务配置保存在被忽略的私有配置中。图 8.10 展示手腕相机与标定板，其提示词、处理方法及非实测性质在下表登记。精确几何与数据图仍由代码生成。

## 新版全书

此表对应[新版读本](../roadmap.md)。原版的图号与来源保留在下方。两版使用各自的页面、短文件名和交互入口。

| 图 | 读者能判断什么 | 画法与依据 | 源文件与网页操作 |
|---|---|---|---|
| 图 1.1 [fig-1-1-lobby.svg](fig-1-1-lobby.svg) | 同一面板的亮灭在柱子后不可辨，换角度可以看清 | 归纳 · 两个平面，柱面离镜头的距离是后墙的一半，镜头朝向固定 | `figures/pilot.py` 的 lobby，`pilot-hall.js` 移动相机与切换实际灯光 |
| 图 1.2 [fig-1-2-hall.svg](fig-1-2-hall.svg) | 去哪里、怎样移动和改变物体是不同的问题 | 归纳 · 任务导览。小车、带臂小车和四足身体均为侧视示意，不能据图判断真实通过性 | `figures/pilot.py` 的 hall，`pilot-hall.js` 组合任务与身体，说明条件 |
| 图 1.3 [fig-1-3-ground.svg](fig-1-3-ground.svg) | 接触后的高度修正可以方向相反 | 归纳 · 据 [Miki 等的障碍实验](https://arxiv.org/html/2201.08117v1#S2.SSx5) 自绘。腿的运动、位移和播放时长仅作示意 | `figures/pilot_ground.py`，`pilot-ground.js` 复用机身和腿形，按住前脚或迈一步 |
| 图 1.4 [fig-1-4-demo.jpg](fig-1-4-demo.jpg) | 行为可见，发令者要查采集记录 | 实测 · DROID 公开遥操作示范，源片同原版图 8.1，取桌边相机二从零起的第 154、170、194、222 帧裁切拼合，加中文注记，见[许可](../../THIRD_PARTY.md) | `python3 -I figures/pilot_demo.py`，`pilot-demo.js` 比较两次合拢、换机位与核对手柄 |
| 图 1.5 [fig-1-5-detour.svg](fig-1-5-detour.svg) | 两条镜像示范都可行，等权的逐时刻平均路线会碰到高罐 | 计算 · 只给同一起始观测、一次输出整条路线的几何反例。把夹爪当作一个点。与论文中的推块任务区别开，不代表训练结果 | `figures/pilot.py` 的 detour、`pilot-detour.js`。拖动横线并切换取平均或跟随一侧，计划与实际运动分开 |
| 图 1.6 [fig-1-6-pi-action.svg](fig-1-6-pi-action.svg) | 改口或改变手的起点会影响该伸向哪里 | 归纳 · π0 初版图 3 及第四部分，给出同一模型中图文和动作的条件依赖。抓杯方向为教学示意 | `figures/pilot.py`，`pilot-pi.js` 切换目标杯与手的起点 |
| 图 2.1 [fig-2-1-table-reach.svg](fig-2-1-table-reach.svg) | 停车地点也决定够不够得到杯子 | 计算 · 水平伸长和桌边限制 | `figures/panorama.py`，`edition-02.js` 改变车身位置与杯子深度 |
| 图 4.1 [fig-4-1-switch-sides.svg](fig-4-1-switch-sides.svg) | 两次各自可行的计划拼接后可能碰撞 | 计算 · 两条线段与圆形障碍 | `figures/panorama.py`，`edition-04.js` 选两次绕行方向 |
| 图 5.1 [fig-5-1-cup-after.svg](fig-5-1-cup-after.svg) | 能预测杯子上升，还需要取得独立观测 | 归纳 · 假设的取杯结果与遮挡，不是模型输出 | `figures/panorama.py`，`edition-05.js` 拖开挡板，切换两次抓取结果 |
| 图 6.1 [fig-6-1-progress.svg](fig-6-1-progress.svg) | 平均进度相同仍能有不同完成次数 | 计算 · 四次尝试共十二步 | `figures/panorama.py`，`edition-06.js` 重排完成的步骤 |
| 图 7.1 [fig-7-1-frames.svg](fig-7-1-frames.svg) | 转动手腕只改变手上的读数 | 计算 · 平面坐标系与投影 | `figures/principles.py`，`edition-07.js` 转手腕与拖动圆片 |
| 图 8.1 [fig-8-1-corridor.svg](fig-8-1-corridor.svg) | 相同房门只靠一个视角很难定位 | 归纳 · 窗形是额外信息 | `figures/principles.py`，`edition-08.js` 转向并保留已见线索 |
| 图 9.1 [fig-9-1-elbows.svg](fig-9-1-elbows.svg) | 目标相同，肘姿会改变碰撞结果 | 计算 · 平面双杆和障碍距离，只查终点 | `figures/principles.py`，`edition-09.js` 拖动目标、换姿势和立柱位置 |
| 图 10.1 [fig-10-1-surface.svg](fig-10-1-surface.svg) | 位置不变时压力仍可改变 | 计算 · 静态弹性模型，刚桌与重力补偿 | `figures/principles.py`，`edition-10.js` 移动目标与切换刚度 |
| 图 11.1 [fig-11-1-sampling.svg](fig-11-1-sampling.svg) | 同一棵树可以在追加试探后接通 | 计算 · 共用原版图 10.5 的平面两连杆与第 0 号点串 | `figures/ch10.py` 的 tree，`ch10-stages.js` 增加次数或更换点串 |
| 图 12.1 [fig-12-1-fixture.svg](fig-12-1-fixture.svg) | 视觉形状和用于碰撞的形状可以不同 | 计算 · 平面轮廓与碰撞近似 | `figures/principles.py`，`edition-12.js` 拖动榫头，比较底座的表示 |
| 图 13.1 [fig-13-1-restart-pairs.svg](fig-13-1-restart-pairs.svg) | 预防偏离和失误后恢复可以分开测 | 计算 · ch12_recovery.csv，22 个原策略超时开局 | `figures/methods.py`，`edition-13.js` 选择重跑或中途接手 |
| 图 14.1 [fig-14-1-commit-window.svg](fig-14-1-commit-window.svg) | 动作已经排好时新观测何时能起作用 | 源码 · LeRobot 推块策略配置，扰动是假设 | `figures/methods.py`，`edition-14.js` 改变执行长度与受扰时刻 |
| 图 15.1 [fig-15-1-price-of-waiting.svg](fig-15-1-price-of-waiting.svg) | 等待一步的额外奖励可以抵消折扣 | 计算 · 网格任务一步对照 | `figures/methods.py`，`edition-15.js` 改变折扣与等待收益 |
| 图 16.1 [fig-16-1-action-streams.svg](fig-16-1-action-streams.svg) | 注意力允许复用和实际缓存要分开 | 归纳 · π0 附录 A-B 与 openpi 215abfb | `figures/methods.py`，`edition-16.js` 比较论文信息依赖和实现 |
| 图 17.1 [fig-17-1-observed-history.svg](fig-17-1-observed-history.svg) | 预测的未来与下一次观测可以不同 | 归纳 · DreamZero 初版算法 2，场景为教学示意 | `figures/methods.py`，`edition-17.js` 比较预测与回填的记录 |
| 图 18.1 [fig-18-1-sponge.svg](fig-18-1-sponge.svg) | 语言偏好不变时，当前的可行性可以改变选择 | 计算 · SayCan 算法 1，教学分数 | `figures/fieldwork.py`，`edition-18.js` 换海绵位置或改变观测 |
| 图 20.1 [fig-20-1-dispatch.svg](fig-20-1-dispatch.svg) | 接手成功率与人工工作量不能互相代替 | 计算 · 既有 B.csv 同一批 50 个开局，人工代价为假设 | `figures/fieldwork.py`，`edition-20.js` 改变失败代价，对比三种工作区 |

## 课程地图与章首路线图

| 图 | 结论（图内标题） | 源文件 | 使用位置 | 检查与许可 |
|---|---|---|---|---|
| 课程地图 [`fig-0-course-map.svg`](fig-0-course-map.svg) | 入门篇六章：先看全景，再展开原理、系统与证据 | `figures/roadmap.py` | `README.md` | 2026-12-24 重绘课程地图，待审阅 |
| 图 1.1 [`fig-1-1-roadmap.svg`](fig-1-1-roadmap.svg) | 动作改变世界，也改变下一次观测 | `figures/roadmap.py` | 第 1 章导读 | 2026-12-27 核对位置和图号，待审阅 |
| 图 2.1 [`fig-2-1-roadmap.svg`](fig-2-1-roadmap.svg) | 关节目标经过控制与接触，才变成运动 | `figures/roadmap.py` | 第 2 章导读 | 2026-12-27 核对位置和图号，待审阅 |
| 图 3.1 [`fig-3-1-roadmap.svg`](fig-3-1-roadmap.svg) | 物理引擎推进世界，学习框架组织训练 | `figures/roadmap.py` | 第 3 章导读 | 2026-12-27 核对位置和图号，待审阅 |
| 图 4.1 [`fig-4-1-roadmap.svg`](fig-4-1-roadmap.svg) | 示范提供样本，策略要靠闭环验证 | `figures/roadmap.py` | 第 4 章导读 | 2026-12-27 核对位置和图号，待审阅 |
| 图 5.1 [`fig-5-1-roadmap.svg`](fig-5-1-roadmap.svg) | 动作执行完，任务仍可能失败 | `figures/roadmap.py` | 第 5 章导读 | 2026-12-27 核对位置和图号，待审阅 |
| 图 6.1 [`fig-6-1-roadmap.svg`](fig-6-1-roadmap.svg) | 成功率只适用于测过的条件 | `figures/roadmap.py` | 第 6 章导读 | 2026-12-27 核对位置和图号，待审阅 |
| 图 7.1 [`fig-7-1-roadmap.svg`](fig-7-1-roadmap.svg) | 从指令到结果，六个问题决定在哪里排查 | `figures/roadmap.py` | 第 7 章导读 | 2026-12-27 核对位置和图号，待审阅 |
| 图 8.2 [`fig-8-2-roadmap.svg`](fig-8-2-roadmap.svg) | 每个读数都要问：看得见吗，准吗，新吗 | `figures/roadmap.py` | 第 8 章导读 | 2026-12-25 改节名与编号，版式同全书，待审阅 |
| 图 9.2 [`fig-9-2-roadmap.svg`](fig-9-2-roadmap.svg) | 计划遇到意外，要根据新状态重新决策 | `figures/roadmap.py` | 第 9 章导读 | 2026-12-25 改节名与编号，版式同全书，待审阅 |
| 图 10.2 [`fig-10-2-roadmap.svg`](fig-10-2-roadmap.svg) | 起点和终点都安全，途中仍可能碰撞 | `figures/roadmap.py` | 第 10 章导读 | 2026-12-25 更新七节步骤，待审阅 |
| 图 11.2 [`fig-11-2-roadmap.svg`](fig-11-2-roadmap.svg) | 同样的位置偏差，刚度越大，接触力越大 | `figures/roadmap.py` | 第 11 章导读 | 2026-12-27 核对位置和图号，待审阅 |
| 图 12.2 [`fig-12-2-roadmap.svg`](fig-12-2-roadmap.svg) | 偏离示范后，策略还要能回到正轨 | `figures/roadmap.py` | 第 12 章导读 | 2026-12-27 核对位置和图号，待审阅 |
| 图 13.2 [`fig-13-2-roadmap.svg`](fig-13-2-roadmap.svg) | 奖励更高，任务也可能完成得更差 | `figures/roadmap.py` | 第 13 章导读 | 2026-12-27 核对位置和图号，待审阅 |
| 图 14.2 [`fig-14-2-roadmap.svg`](fig-14-2-roadmap.svg) | 模型输出的动作要匹配机器人的接口 | `figures/roadmap.py` | 第 14 章导读 | 2026-12-27 核对位置和图号，待审阅 |
| 图 15.2 [`fig-15-2-roadmap.svg`](fig-15-2-roadmap.svg) | 换了任务和身体，最先暴露的弱点也会变 | `figures/roadmap.py` | 第 15 章导读 | 2026-12-27 核对位置和图号，待审阅 |

## 各章的图

同一静态图在章节、附录和网页开场复用时，只登记一次。图 5.5 只在附录 B。第三方素材的署名、许可和改动见[使用说明](../../THIRD_PARTY.md)。[Apache License 2.0 全文](media/LICENSE-Apache-2.0.txt)随站点提供。

| 图 | 结论（图内标题） | 图型 | 源文件 | 证据 | 使用位置 | 检查与许可 |
|---|---|---|---|---|---|---|
| 图 1.2 [`fig-1-2-three-views.svg`](fig-1-2-three-views.svg) | 同一样东西，在三把尺子上各有一个位置 | 知识地图（分类，无箭头） | `figures/ch01.py` | 归纳；平台归类依据 resources R6–R10 | 第 1 章第 2 节 | 原图 1 的 v3（2026-10-18）：第一列按角色着色，加粗标出 RoboTwin 2.0 在三列的位置；学习者未审阅 |
| 图 1.3 [`fig-1-3-closed-loop.svg`](fig-1-3-closed-loop.svg) | 策略在环境外；成功由环境按事先写好的规则判定 | 闭环数据流图 + 系统边界 | `figures/ch01.py` | 源码：RoboTwin ea8b211（R4、R8）；教学抽象 | 第 1 章 3.1 节 | 2026-12-24 标出 12 个目标角和 2 个夹爪目标值。约 800 px 渲染目检，待审阅 |
| 图 1.4 [`fig-1-4-success-geometry.svg`](fig-1-4-success-geometry.svg) | 成功是四条规则同时成立：水平靠近、高度一致、两只夹爪都张开 | 几何示意（三个并排面板，圆与带按 1 cm = 14 px） | `figures/ch01.py` | 源码 · RoboTwin ea8b211 的 `check_success` 与 `is_left_gripper_open`、`is_right_gripper_open`。水平距离 < 3.5 cm，绝对高度差 < 1.5 cm，两侧保存的请求值各 > 0.8。图中参考点为示例 | 第 1 章 3.6 节 | 2026-11-06；约 920 px 宽渲染目检，三个面板在画布内、示例标注不压圆；待审阅 |
| 图 1.5 [`fig-1-5-episode15950-keyframes.png`](fig-1-5-episode15950-keyframes.png) | 一局示范的六个时刻 | 截图拼图 | 用 ffmpeg 从 `lerobot/robotwin_unified` 的 `videos/observation.images.cam_high/chunk-000/file-112.mp4` 按时间戳（起点 844.567 秒，+帧号/30）截第 0、60、90、130、155、178 帧，缩放到 320 宽后 3×2 拼接 | 真实数据截图 | 第 1 章网页开场、3.7 节 | 2026-12-27 核对 LeRobot 文档的 Apache 2.0 声明。数据快照没有单列许可，见 R10 |
| 图 2.2 [`fig-2-2-action-pipeline.svg`](fig-2-2-action-pipeline.svg) | 从策略的 14 个数到关节转动，中间隔着四门学问 | 执行顺序图（右列为学科归属） | `figures/ch02.py` | 源码：RoboTwin ea8b211（`take_action`、`robot.py`、`planner.py`） | 第 2 章第 1 节 | 原图 4 的 v2（2026-10-18）：成功检查单列为“真值与判分”一格；学习者未审阅 |
| 图 2.3 [`fig-2-3-degrees-of-freedom.svg`](fig-2-3-degrees-of-freedom.svg) | 门有 1 个自由度，桌上的硬币有 3 个，空中的杯子有 6 个 | 物体与几何示意（三个并排的小场景） | `figures/ch02_extra.py` | 归纳 · Modern Robotics 第 2 章的例子 | 第 2 章 2.1 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 2.4 [`fig-2-4-six-joint-arm.svg`](fig-2-4-six-joint-arm.svg) | 六个转动关节串成一条链：前三个送手到位，后三个调手的朝向 | 物体与几何示意（侧视结构，蓝弧表示转动方式） | `figures/ch02_extra.py` | 归纳 · 转轴类型按关节名称推断，未对照 aloha-agilex 的 URDF，图上与正文都已写明 | 第 2 章 2.2 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 2.5 [`fig-2-5-world-to-base.svg`](fig-2-5-world-to-base.svg) | 同一个杯子，在世界坐标系是 (0.2, 0)，在基座坐标系是 (0.65, −0.2) | 物体与几何示意（俯视，两套坐标轴，按比例） | `figures/ch02_extra.py` | 计算 · 正文 3.2 节手算，先减 (0.2, 0.65)，再转 −90° | 第 2 章 3.2 节 | 2026-11-06 约 800 px 宽渲染目检，底座位置为教学设定，待审阅 |
| 图 2.6 [`fig-2-6-two-link-ik.svg`](fig-2-6-two-link-ik.svg) | 同一个手的位置，有两组关节角都能到达 | 几何示意（坐标按计算绘制） | `experiments/ch02_minimal_principles.py --out` | 计算；公式出自 *Modern Robotics* 第 4、6 章 | 第 2 章 4.2 节 | 原图 5 的 v2（现为图 2.6）（2026-10-18，换共享样式）；学习者未审阅 |
| 图 2.7 [`fig-2-7-trajectory-vs-step.svg`](fig-2-7-trajectory-vs-step.svg) | 目标一步到位，力矩一开始就冲到最大；排成时间表后，力矩小而平稳 | 数据图（两个面板：角度与力矩） | `experiments/ch02_minimal_principles.py --out` | 计算 · 单关节简化模型，Kp = 5，Kd 临界阻尼，时间表 1.5 s 三次平滑；力矩绝对值最大 3.93 与 0.95 N·m，超调 3.4° | 第 2 章 4.4 节 | 2026-11-06；约 800 px 宽渲染目检；超调如实标出；待审阅 |
| 图 2.8 [`fig-2-8-pd-response.svg`](fig-2-8-pd-response.svg) | 只有 PD 时，重力让关节永远差一点；加上重力补偿就到位 | 数据图（数值仿真曲线） | `experiments/ch02_minimal_principles.py --out` | 计算；单关节简化模型，参数取自 *Modern Robotics* 11.4 节，非 aloha-agilex 实参 | 第 2 章 5.2 节 | 原图 6 的 v2（现为图 2.8）；学习者未审阅 |
| 图 2.9 [`fig-2-9-grip-forces.svg`](fig-2-9-grip-forces.svg) | 夹住杯子靠指尖压力产生摩擦，摩擦力托得住重力，杯子才会跟着手上去 | 受力示意（正视图） | `figures/ch02_extra.py` | 归纳 · 库仑摩擦的一阶模型，Modern Robotics 第 12 章；无数值 | 第 2 章 7.2 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 2.10 [`fig-2-10-drive-chain.svg`](fig-2-10-drive-chain.svg) | 控制器输出的力矩要经过驱动器、电机和减速器，才变成关节的转动 | 执行顺序图（含关节自己的闭环） | `figures/ch02_extra.py` | 归纳 · Modern Robotics 8.9 节，未核对实际电机 | 第 2 章第 8 节 | 2026-12-24 力矩指令需换算成电流指令。约 800 px 渲染目检，待审阅 |
| 图 2.11 [`fig-2-11-pid-vs-pd.svg`](fig-2-11-pid-vs-pd.svg) | 有重力时：PD 差一点，PID 冲过头后到位，重力补偿又快又稳 | 数据图 | `experiments/ch02_minimal_principles.py --out` | 计算；同一模型，Ki = 2 | 第 2 章第 8 节 | 原图 7 的 v2（现为图 2.11）；学习者未审阅 |
| 图 3.2 [`fig-3-2-three-clocks.svg`](fig-3-2-three-clocks.svg) | 物理步、渲染帧、策略步各按自己的节奏走，不必对齐 | 时间展开对照图（三行共用时间轴） | `figures/ch03.py` | 计算 · 物理 100 步/秒、渲染 30 帧/秒时每帧含 3、3、4 循环个物理步（构建时断言，与 `ch03_sim_loop_minimal.py --clocks` 一致）；每 10 个物理步一次决策取自 Isaac Lab 文档的 decimation 例子 | 第 3 章 2.3 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 3.3 [`fig-3-3-tunneling.svg`](fig-3-3-tunneling.svg) | 步长太大时，两步之间小球已经整个穿过了薄板 | 数据图（点按计算绘制） | `experiments/ch03_sim_loop_minimal.py --tunnel --out` | 计算；纯 Python 玩具模型，不是 PhysX、SAPIEN 或 Isaac Sim；场景仿照 Isaac Sim 文档 Z=80 的例子 | 第 3 章 2.4 节 | 原图 9 的 v2（现为图 3.3）；薄板按比例绘制；学习者未审阅 |
| 图 3.4 [`fig-3-4-urdf-tree.svg`](fig-3-4-urdf-tree.svg) | URDF 把机器人写成一棵树：连杆是节点，关节是连接 | 结构图加物体示意（左：连杆关节树，右：关节取 (90°, −90°) 的俯视） | `figures/ch03.py` | 源码 · 教学用 `experiments/assets/two_link_arm.urdf`。杆长同第 2 章，肘角另受 ±2.6 rad 限位 | 第 3 章 3.1 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 3.5 [`fig-3-5-platform-layers.svg`](fig-3-5-platform-layers.svg) | 先分清工具的层次，再看具体组合 | 分层与架构图（依赖，不是时序） | `figures/ch03.py` | 原平台源码与文档，以及 R22、R48–R50 的 MuJoCo / Newton 官方资料 | 第 3 章 4.2 节 | 2026-11-06：补 Newton 的独立引擎位置，左列固定 RoboDojo 5.1 路径改为 PhysX，避免暗示旧版本支持 Newton；第三列说明上层任务与学习库。已重建、通过一致性检查，并按约 800 px 宽渲染目检；学习者未审阅新增内容 |
| 图 3.6 [`fig-3-6-mesh-convex-hull.svg`](fig-3-6-mesh-convex-hull.svg) | 一个凸包会把圆环的孔也包进去 | 物体与几何对照（新增用途：让网格与凸包可被直接识别） | `figures/ch03_shapes.py`，同一程序化圆环的表面和解析凸包 | 计算；原理参考 R16 圆环教程；凸包体积另用 SciPy 独立核对，非引擎实测 | 第 3 章 4.8 节，2.5 节引导查阅 | 2026-11-06；约 800 px 宽渲染目检，几何与文字符合；代码原创，待审阅 |
| 图 4.2 [`fig-4-2-split-frames-vs-episodes.svg`](fig-4-2-split-frames-vs-episodes.svg) | 两种留出方式：随机留出 20% 的帧，或整整两局 | 数据图（每局一行，格子是帧） | `figures/ch04_extra.py`，读 `experiments/data/ch04_place_empty_cup_15950-15959.csv`，误差调用 `experiments/ch04_demo_to_samples.py` 的同一个函数 | 计算：最近邻抄答案的笨策略，离线，种子 0；误差 0.0040、0.0370 与正文一致 | 第 4 章 2.4 节 | 2026-11-06 约 800 px 宽渲染目检，网页可换留出局，待审阅 |
| 图 4.3 [`fig-4-3-train-vs-inference.svg`](fig-4-3-train-vs-inference.svg) | 采集、训练、推理是三个分开的阶段，只靠文件交接 | 时间展开对照（三个面板各自成环，面板间是一次性交接） | `figures/ch04.py` | 源码：训练与推理依据 LeRobot（R30），采集依据 RoboTwin（R8） | 第 4 章 3.2 节 | 原图 10 的 v2（现为图 4.3）（2026-10-18）：交接箭头改为水平对齐；学习者 2026-10-16 确认过 v1.1 的内容 |
| 图 4.4 [`fig-4-4-how-actions-feed-back.svg`](fig-4-4-how-actions-feed-back.svg) | 没有记忆的策略，上一步的影响经过世界传回来 | 时间展开对照 | `figures/ch04.py` | 归纳；训练与推理循环依据 LeRobot（R30） | 第 4 章 3.3 节 | 原图 11 的 v2（现为图 4.4）（2026-10-18）：训练一行加“与预测无关”的 ✕ 虚线；学习者 2026-10-16 确认过 v1 的内容 |
| 图 4.5 [`fig-4-5-drift-and-dagger.svg`](fig-4-5-drift-and-dagger.svg) | 训练时只见过专家走过的状态，走偏之后就没有数据可学 | 机制示意（两个面板对照） | `figures/ch04_extra.py` | 归纳 · Ross 等 2010、2011；示意非实测 | 第 4 章 4.1 节 | 2026-11-06；约 800 px 宽渲染目检；待审阅 |
| 图 4.6 [`fig-4-6-average-trap.svg`](fig-4-6-average-trap.svg) | 同一个输入对应两种动作标签，取平均的输出哪一种都不是 | 数据图（散点，坐标轴放大并在副标题注明） | `figures/ch04_extra.py` 读 `experiments/data/ch04_place_empty_cup_15950-15959.csv` | 计算：第 15950–15959 局第 1 帧的夹爪动作值；第 1 帧 10 局状态相同、动作两种，已由 `--part start` 核对 | 第 4 章 5.1 节 | 2026-12-24 标注样本均值。约 800 px 渲染目检，待审阅 |
| 图 4.7 [`fig-4-7-act-chunking.svg`](fig-4-7-act-chunking.svg) | ACT 做时间集成时，对同一时刻的多个动作预测加权平均 | 机制示意（两排时间轴） | `figures/ch04_extra.py` | 归纳 · ACT 论文 IV-A 节（权重 exp(−m·i)，最早的权重最大）；块长 k = 6、m = 0.5 为示意取值，权重为手算 | 第 4 章 5.2 节 | 2026-12-24 第 8 步由 6 个块覆盖。约 800 px 渲染目检，待审阅 |
| 图 4.8 [`fig-4-8-diffusion-denoise-modes.svg`](fig-4-8-diffusion-denoise-modes.svg) | 扩散策略从随机动作出发反复去噪，可以生成不同的绕法 | 机制示意（去噪三阶段 + 绕障碍对比） | `figures/ch04_extra.py` | 归纳 · 扩散策略论文第 2、4.1 节；曲线为固定种子的示意数据，非实测 | 第 4 章 5.3 节 | 2026-12-24 去噪生成后仍需检验避障。约 800 px 渲染目检，待审阅 |
| 图 4.9 [`fig-4-9-openvla-architecture.png`](fig-4-9-openvla-architecture.png) | VLA 把相机画面和语言指令送进同一个语言模型，输出的动作词元再还原成机器人动作 | 第三方论文图（架构图） | Kim 等 *OpenVLA*（arXiv:2406.09246）图 2，取自 `https://arxiv.org/html/2406.09246v3/openvla_model.png`，原样使用 | 引用 · 论文整体声明 CC BY 4.0（2026-11-06 读 arXiv 摘要页）；图注已核对 | 第 4 章第 6 节 | 2026-11-06；图内文字为英文；署名与许可见图注与 `THIRD_PARTY.md`；待审阅 |
| 图 4.10 [`fig-4-10-frame0-ten-episodes.png`](fig-4-10-frame0-ten-episodes.png) | 10 局示范开局时，头部相机拍到的画面 | 截图拼图，按局核对开场位置和选手标签 | 用 ffmpeg 从 `lerobot/robotwin_unified`（revision 1287871）的 `videos/observation.images.cam_high/chunk-000/file-112.mp4` 按 `meta/episodes` 的 `from_timestamp` 各截第一帧，缩放到 320×240 后 5×2 拼接、左上角标局号 | 真实数据截图；Agent 逐张目检，杯子在右侧的 6 局用右手、左侧的 4 局用左手，与脚本 `--part start` 一致 | 第 4 章网页开场、第 7 节 | 截图许可同图 1.5，见 R10 |
| 图 5.2 [`fig-5-2-pick-place-keyframes.png`](fig-5-2-pick-place-keyframes.png) | 一局成功运行的六个时刻 | 仿真截图拼图（3×2） | 改写脚本 `experiments/ch05_pick_place_variants.py --headless --test --capture <目录>` 在阶段切换时用视口截图，ffmpeg 缩放到 420 宽、加标题条后拼接 | 仿真实测 · Isaac Sim 6.2.0，默认设置的截图运行与阶段日志相符 | 第 5 章第 1 节、附录 B 2.4 节 | 2026-12-27 核对截图运行记录和 6.2.0 许可问答，见 R32 |
| 图 5.3 [`fig-5-3-pick-place-call-chain.svg`](fig-5-3-pick-place-call-chain.svg) | 控制器说“完成”不等于成功：判分读真值，写在控制器外面 | 执行顺序图（开局、循环、判分三列；朱红是失败出口） | `figures/ch05.py` | 源码：Isaac Sim 6.2.0 `pick_place.py`、`controllers/pick_place.py`、`scenario.py`；阈值与时间来自源码和真实运行（`docs/experiments/ch05-pick-place-runs.md`） | 第 5 章 2.2 节、附录 B 2.1 节 | 2026-12-27 核对推进、同步、计算、下发及退出顺序，待审阅 |
| 图 5.4 [`fig-5-4-nudge-three-outcomes.png`](fig-5-4-nudge-three-outcomes.png) | 抓点不更新，方块挪开 2、4、8 cm 的结局不同 | 仿真截图拼图（1×3） | `experiments/ch05_pick_place_variants.py` 加 `--capture` 及 `--nudge 0 0.02`、`--nudge 0 0.04` 或 `--nudge 0 0.08` | 仿真实测 · Isaac Sim 6.2.0，三局依次取第 319 圈刚抬手、下降超时、第 257 圈开始合爪 | 第 5 章网页开场、4.2 节、附录 B 第 9 节 | 2026-12-27 核对三组带截图的运行。许可同图 5.2 |
| 图 5.5 [`fig-5-5-isaac-sim-window.png`](fig-5-5-isaac-sim-window.png) | Isaac Sim 窗口分六个区域 | 软件界面截图 + 编号标注 | 带窗口运行改写脚本（`--test --hold`）后截取该窗口，裁掉边缘，用 SVG 叠加编号圆点后经 `tools/render_svg.py` 渲染、ffmpeg 缩到 1152 宽；标注源文件未入库（内嵌整张截图，约 0.9 MB） | 真实软件截图（Isaac Sim 6.2.0；命令行版脚本判分结束、`--hold` 让窗口留着时截取） | 附录 B 1.2 节 | 2026-12-27 查 6.2.0 许可问答与附加条款。界面截图的再分发授权待确认 |
| 图 6.2 [`fig-6-2-where-changes-enter.svg`](fig-6-2-where-changes-enter.svg) | 不同变化从不同位置进入闭环，只改画面测不到这个脚本的弱点 | 闭环数据流图（沿用路线图位置，圈号对应五类变化） | 第 6 章导读 | 归纳 · 抓点由开局坐标指定，驱动仍有位置反馈。相机输入切换为教学对照 | 第 6 章第 3 节 | 2026-12-27 区分相机输入和其他观测，待审阅 |
| 图 6.3 [`fig-6-3-pilot-grid.svg`](fig-6-3-pilot-grid.svg) | 成功的区域不是“离得近就行” | 数据图（俯视散点，按真实坐标） | `experiments/ch06_position_sweep.py figure`，读 `experiments/data/ch06/pilot-grid.csv`；完整参数见 `figures/build.py` | 实测：Isaac Sim 6.2.0，49 局；0.855 m 圆弧依据 R47 | 第 6 章第 4 节、附录 C 2.3 节 | 原图 17 的 v2（现为图 6.3）（2026-10-18，换共享样式与结果编码）；学习者未审阅 |
| 图 6.4 [`fig-6-4-conditions-a-b.svg`](fig-6-4-conditions-a-b.svg) | 同一个专家、同一套规则，抽样范围一变，成功率就变 | 数据图（两个面板，虚线框为抽样范围） | `experiments/ch06_position_sweep.py figure` 读 `experiments/data/ch06/A.csv`、`B.csv` | 仿真实测 · Isaac Sim 6.2.0，两组各 50 局，圆弧依据 R47 | 第 6 章第 4 节、附录 C 3.1 节 | 原图 18 的 v2（现为图 6.4）；学习者未审阅 |
| 图 6.5 [`fig-6-5-simpler-visual-matching.png`](fig-6-5-simpler-visual-matching.png) | 同一个场景的四种画面：真实、原始仿真、叠上真实背景、再匹配纹理 | 第三方论文图（照片拼图，重新排版） | Li 等 *SIMPLER*（arXiv:2405.05941）图 4；从论文源码包 `figures/visual_matching.pdf` 取出 12 张嵌入位图，用 ffmpeg 缩放到 300×240、按 3×4 排列、加中文列标签，画面本身未改动 | 引用 · 论文整体声明 CC BY 4.0（2026-11-06 读 arXiv 摘要页）；图注已与论文图 4 核对 | 第 6 章 6.3 节 | 2026-11-06；已目检列标签与原图一致；署名与许可见图注与 `THIRD_PARTY.md`；待审阅 |
| 图 7.2 [`fig-7-2-toy-world.svg`](fig-7-2-toy-world.svg) | 椅子挡在路上：全部具备的机器人绕过去，只走直线的撞上椅子 | 俯视示意图（玩具世界里同一种子的两次运行轨迹） | `figures/ch07.py`，数据来自 `experiments/ch07_capability_bench.py`（种子 2） | 计算：玩具世界，不是真实机器人 | 第 7 章第 3 节 | 2026-11-06；约 920 px 宽渲染目检，轨迹、椅子、遮挡区与图例不重叠；待审阅 |
| 图 7.3 [`fig-7-3-ablation-matrix.svg`](fig-7-3-ablation-matrix.svg) | 拿掉一项能力：有的在静态场景就崩，有的要换个场景才露出来 | 数据图（全部具备与 6 种降级 × 3 种场景的成功率条，行名用白话） | `figures/ch07.py` 读 `experiments/data/ch07_capability_ablation.csv` | 计算 · 二维送杯，每格 200 局。移杯栏按尝试分组，实际移杯次数另见 `ch07_exposure.csv` | 第 7 章 3.2 节 | 2026-12-27 与原汇总复算对照，待审阅 |
| 图 7.4 [`fig-7-4-estimators.svg`](fig-7-4-estimators.svg) | 杯子静止时多记几次更准，挪动后旧读数反而拖慢了更新 | 数据图（四种估计器的误差随时间变化） | `figures/ch07.py`，数据来自 `experiments/ch07_capability_bench.py --estimators`，200 个种子平均 | 计算：玩具世界，机器人不动、杯子在第 5 s 被挪走 1.2 m | 第 7 章 3.4 节 | 2026-12-27 对照四条均值曲线，固定车实验与送杯分开，待审阅 |
| 图 8.1 [`fig-8-1-regrasp.jpg`](fig-8-1-regrasp.jpg) | 它抓了两次，才把杯子提起来 | 截图与拼图（五个时刻 × 两台相机） | `experiments/ch08_droid_clip.py`，第 130、154、170、194、222 步 | 真机记录，DROID 1.0.1 AUTOLab 一局，CC BY 4.0。裁成 4:3、缩小、加文字标签；裁切避开背景里的人 | 第 8 章开头 | 2026-12-25 目检，待审阅 |
| 图 8.3 [`fig-8-3-three-views.jpg`](fig-8-3-three-views.jpg) | 同一瞬间，一台被挡住，一台看得清楚，一台翻过去对着天花板 | 截图与拼图（三台相机同一步） | `experiments/ch08_droid_clip.py`，第 300 步 | 真机记录，DROID 1.0.1 AUTOLab 一局，CC BY 4.0。处理同图 8.1 | 第 8 章第 1 节 | 2026-12-25 目检，待审阅 |
| 图 8.4 [`fig-8-4-pinhole-geometry.svg`](fig-8-4-pinhole-geometry.svg) | 像素只给一条射线：落到已知高度的地面，才得到位置 | 侧视几何图（相机、三条射线、盲区、公式与手算例） | `figures/ch08.py`，数字由 `experiments/ch08_pixels_to_state.py` 的投影函数现算 | 计算：针孔模型；f 由 RoboTwin `Large_D435` 的视场角与分辨率推出，H = 0.6 m 是本章设定 | 第 8 章第 2 节 | 2026-12-25 样章重写时重编号，内容未变，待审阅 |
| 图 8.5 [`fig-8-5-error-vs-distance.svg`](fig-8-5-error-vs-distance.svg) | 深度方向的误差随距离平方增长，横向只线性增长 | 数据图（公式曲线加蒙特卡洛点） | `figures/ch08.py`，数据来自 `experiments/ch08_pixels_to_state.py` | 计算：针孔模型，像素噪声 4 px，每个距离 4000 次模拟 | 第 8 章第 2 节 | 2026-12-25 样章重写时重编号，内容未变，待审阅 |
| 图 8.6 [`fig-8-6-fusion.svg`](fig-8-6-fusion.svg) | 更准的那台多听一点，合起来比哪一台都准 | 数据图（两次测量与合成结果三条正态曲线） | `figures/ch08.py` 的 `fusion_figure` | 计算：正态分布解析式，50 ± 4 cm 与 55 ± 2 cm，误差为教学设定 | 第 8 章第 3 节 | 2026-12-25 换成桌面尺度并重绘，目检，待审阅 |
| 图 8.7 [`fig-8-7-occlusion.svg`](fig-8-7-occlusion.svg) | 看不见的时候，位置可以预测，把握要放松 | 数据图（误差带随时间） | `figures/ch08.py` 的 `occlusion_figure` | 计算：一维卡尔曼滤波，误差大小为教学设定；遮挡时段（第 249–296 步）取自画面里杯子颜色的像素计数，见 `experiments/data/ch08_cup_pixels.csv` | 第 8 章第 3 节 | 2026-12-25 新绘并目检，待审阅 |
| 图 8.8 [`fig-8-8-noise-vs-bias.svg`](fig-8-8-noise-vs-bias.svg) | 多测几次能磨掉噪声，磨不掉偏差 | 数据图（三条随测量次数变化的误差曲线） | `figures/ch08.py`，数据来自 `experiments/ch08_pixels_to_state.py`，300 个种子 | 计算：针孔模型，2 m 处，偏差 0、3 cm、9 cm | 第 8 章第 4 节 | 2026-12-25 重编号，改写标题与坐标说明，待审阅 |
| 图 8.9 [`fig-8-9-bench-bias.svg`](fig-8-9-bench-bias.svg) | 不管相机偏了多少，程序都说自己很准 | 数据图（六种设置下程序报告的误差、成功局数与抓取次数） | `figures/ch08.py`，读 `experiments/data/ch08_bias_calibration.csv`（脚本 `--bench --episodes 200 --csv`） | 计算：第 7 章台架静态场景，每种设置 200 局 | 第 8 章第 4 节 | 2026-12-25 重编号，由九行减为六行，待审阅 |
| 图 8.10 [`fig-8-10-calibration-scene.png`](fig-8-10-calibration-scene.png) | 标定板为相机与机械臂的坐标关系提供已知几何参照 | 生成式场景示意 | `figures/prompts/ch08-calibration-scene.txt`；生成后转 RGB、等比缩至 1400×933 PNG | 生成式示意，非实验实测；不用于相机标定或测量 | 第 8 章第 4 节 | 2026-12-25 样章重写时重编号，内容未变，待审阅 |
| 图 8.11 [`fig-8-11-image-age.svg`](fig-8-11-image-age.svg) | 控制开始时，画面已经旧了约 0.12 秒 | 数据图（时间线） | `figures/ch08.py` 的 `age_figure`，读 `experiments/data/ch08_droid_gripper.csv` | DROID 1.0.1 AUTOLab 一局，CC BY 4.0。画面时差取 472 步的中位数，另加两次夹爪反馈滞后的平均值作推算 | 第 8 章第 5 节 | 2026-12-26 重画并目检，待审阅 |
| 图 8.12 [`fig-8-12-gripper.svg`](fig-8-12-gripper.svg) | 两次都合到九成多，只有一次拿住了 | 数据图（指令与反馈两条曲线） | `figures/ch08.py` 的 `gripper_figure` 读 `experiments/data/ch08_droid_gripper.csv` | 真机记录，DROID 1.0.1 AUTOLab 一局，CC BY 4.0 | 第 8 章第 6 节 | 2026-12-25 新绘并目检，待审阅 |
| 图 9.1 [`fig-9-1-mime.svg`](fig-9-1-mime.svg) | 清单走完了，盒子里一个玩具也没有 | 场景示意（四格） | `figures/ch09.py` 的 `mime_figure`，成败由 `experiments/ch09_task_planning.py` 的世界逐步执行得到 | 示意 · 第 9 章玩具世界 | 第 9 章开头 | 2026-12-25 新绘并目检，待审阅 |
| 图 9.3 [`fig-9-3-preconditions.svg`](fig-9-3-preconditions.svg) | 手里拿着积木、盖子关着，能做的动作只剩几个 | 场景示意与计划清单 | `figures/ch09.py` 的 `precondition_figure`，可行动作与 13 步计划由同一脚本现算 | 计算 · 第 9 章玩具世界 | 第 9 章第 1 节 | 2026-12-25 新绘并目检，待审阅 |
| 图 9.4 [`fig-9-4-search-cost.svg`](fig-9-4-search-cost.svg) | 玩具越多，动手之前要想的局面涨得越快 | 数据图（三条搜索量折线，对数纵轴） | `figures/ch09.py`，读 `experiments/data/ch09_task_planning_search.csv`（脚本 `--csv` 生成） | 计算：符号玩具模型，N = 1–5 | 第 9 章第 2 节 | 2026-12-25 重编号，改写标题与坐标说明，待审阅 |
| 图 9.5 [`fig-9-5-agent-matrix.svg`](fig-9-5-agent-matrix.svg) | 拿掉任何一样本事，机器人都会坏，坏法各不相同 | 数据图（5 种智能体 × 4 种开局的成功率条） | `figures/ch09.py`，读 `experiments/data/ch09_task_planning.csv`（脚本 `--episodes 300 --csv`） | 计算：符号玩具模型，每格 300 局 | 第 9 章第 3 节 | 2026-12-25 重编号，改写标题，待审阅 |
| 图 9.6 [`fig-9-6-score.svg`](fig-9-6-score.svg) | 最想做的两步都做不成，真正该做的“放下”排在后面 | 数据图（六个动作的两项打分与乘积） | `figures/ch09.py` 的 `score_figure`，分数取 `experiments/ch09_task_planning.py` 的 `SAYCAN_LM` | 手算，语言模型分数为讲解假设 | 第 9 章第 4 节 | 2026-12-25 新绘并目检，待审阅 |
| 图 9.7 [`fig-9-7-drawer.svg`](fig-9-7-drawer.svg) | 拉动请求相同，抽屉的开口却可能不同 | 开口与门槛对照 | `figures/ch09.py` 的 `drawer_figure` | RoboTwin ea8b211 的四次请求。开口 7、16 cm 和门槛 12 cm 均为教学假设 | 第 9 章第 5 节 | 2026-12-26 新绘并目检，待审阅 |
| 图 10.1 [`fig-10-1-replay.svg`](fig-10-1-replay.svg) | 手尖绕开了杯子，前臂却碰到了它 | 几何对照 | `figures/ch10.py` 调用 `experiments/ch10_arm_motion.py` | 计算 · 两连杆平面模型，直线等分一万段，手尖中心到杯沿的最小距离与前臂首次碰撞 | 第 10 章开场 | 2026-12-25 约 800 px 渲染目检，待审阅 |
| 图 10.3 [`fig-10-3-poses.svg`](fig-10-3-poses.svg) | 桌上的一只杯子，挡住了一整片姿态 | 几何对照 | `figures/ch10.py` 调用 `experiments/ch10_arm_motion.py` | 计算 · 两连杆平面模型，直线中点与 1° 碰撞图 | 第 10 章第 1 节 | 2026-12-25 约 800 px 渲染目检，待审阅 |
| 图 10.4 [`fig-10-4-detour.svg`](fig-10-4-detour.svg) | 先收手再伸出去，两笔就能绕开杯子 | 几何对照 | `figures/ch10.py` 调用 `experiments/ch10_arm_motion.py` | 计算 · 两连杆平面模型，拐点 (−30°, 150°)，两段分别用 edge_free 检查 | 第 10 章第 2 节 | 2026-12-25 约 800 px 渲染目检，待审阅 |
| 图 10.5 [`fig-10-5-tree.svg`](fig-10-5-tree.svg) | 同一棵树继续长，才找到了路 | 搜索过程对照 | `figures/ch10.py` 调用 `experiments/ch10_arm_motion.py` | 计算 · 两连杆平面模型，种子 0 第 100、220 次的试探与接枝记录 | 第 10 章第 3 节 | 2026-12-25 约 800 px 渲染目检，待审阅 |
| 图 10.6 [`fig-10-6-routes.svg`](fig-10-6-routes.svg) | 先找到的路没变，后来又添了许多条 | 路径叠图 | `figures/ch10.py` 调用 `experiments/ch10_arm_motion.py` | 计算 · 两连杆平面模型，种子 0–99 首条路径，50、400 次预算的统计读 ch10_arm_motion.csv | 第 10 章第 4 节 | 2026-12-25 约 800 px 渲染目检，待审阅 |
| 图 10.7 [`fig-10-7-goals.svg`](fig-10-7-goals.svg) | 换个肘姿能避开前臂的碰撞，却分不开两只杯子 | 几何对照 | `figures/ch10.py` 调用 `experiments/ch10_arm_motion.py` | 计算 · 两连杆两解与等半径圆杯，网页另可挪目标 | 第 10 章第 5 节 | 2026-12-25 约 800 px 渲染目检，待审阅 |
| 图 10.8 [`fig-10-8-stops.svg`](fig-10-8-stops.svg) | 同一个 Fail 可能停在不同步骤，规划成功也可能擦杯 | 执行顺序对照 | `figures/ch10.py` | 归纳 · RoboTwin ea8b211 单左臂现场规划与 cuRobo v0.7.7，五次教学示例，未展开重试，跟踪滞后为假设 | 第 10 章第 7 节 | 2026-12-25 约 800 px 渲染目检，待审阅 |
| 图 11.1 [`fig-11-1-press.svg`](fig-11-1-press.svg) | 停在同一个高度，手上的力可以相差好几倍 | 静态受力对照 | `figures/ch11.py` 的 `press` 调用 `ch10_arm_motion.py` | 计算 · 两只压头目标都低于刚性桌面 5 mm，比较两种法向刚度 | 第 11 章开场 | 2026-12-27 制图者目检，待审阅 |
| 图 11.3 [`fig-11-3-lever.svg`](fig-11-3-lever.svg) | 向下压，握得越远越好拧。顺着杆推，力臂就消失了 | 几何对照 | `figures/ch11.py` 的 `lever` | 计算 · 55 cm 单杆，转 0.1 rad，分别施加 10 N 的力 | 第 11 章第 1 节 | 2026-12-27 制图者目检，待审阅 |
| 图 11.4 [`fig-11-4-jacobian.svg`](fig-11-4-jacobian.svg) | 手臂快伸直时，沿手臂向外走需要极高的关节速度 | 姿态与速度对照 | `figures/ch11.py` 读 `experiments/data/ch10_arm_motion.csv` 的 `demand` 行 | 计算 · 两连杆向外运动，手速 0.1 m/s，比较三种肘角 | 第 11 章第 2 节 | 2026-12-27 制图者目检，待审阅 |
| 图 11.5 [`fig-11-5-tracking.svg`](fig-11-5-tracking.svg) | 速度被截断的次数少了，终点误差未必也小了 | 数据图 | `figures/ch11.py` 读 `ch10_arm_motion.csv` 的 `track` 行 | 计算 · 关节分别限速 2 rad/s，七种阻尼参数，在 1.99 s 比较末端误差 | 第 11 章第 3 节 | 2026-12-27 制图者目检，待审阅 |
| 图 11.6 [`fig-11-6-contact-force.svg`](fig-11-6-contact-force.svg) | 中间那一次没有超限，仍有近四成的接触超过了 30 牛 | 分母与超限次数 | `figures/ch11.py` 读 `ch10_arm_motion.csv` 的 `contact` 行并按种子 10 重算接触次数 | 计算 · 相同的两万次高度误差，10,029 次压到桌面，横向可滑动 | 第 11 章第 5 节 | 2026-12-27 制图者目检，待审阅 |
| 图 11.7 [`fig-11-7-drive.svg`](fig-11-7-drive.svg) | 抄回驱动目标，两条曲线会重合，受阻仍看不出来 | 时序对照 | `figures/ch11.py` 的 `drive` | 源码 · RoboTwin ea8b211，`get_drive_target()` 和 `get_qpos()` 对应不同量。七个时刻及角度均为示意 | 第 11 章第 6 节 | 2026-12-27 制图者目检，待审阅 |
| 图 12.1 [`fig-12-1-pusht.png`](fig-12-1-pusht.png) | 圆盘换一侧接着推 T 形块 | 仿真回放拼图 | LeRobot [原片](media/ch12-pusht.mp4) 第 10、55、89 帧（从 0 起）。ffmpeg `crop=368:360:72:108,scale=300:-2:flags=lanczos,tile=3x1:padding=5:color=white` | 作者录像 · `diffusion_pusht` 046fc281b，Apache 2.0。与图 12.7 的五组成绩无逐局对应关系 | 第 12 章开场 | 2026-12-27 制图者目检，待审阅 |
| 图 12.3 [`fig-12-3-neighbor.svg`](fig-12-3-neighbor.svg) | 走过终点以后，最近的示范还在教它往右 | 轨迹与动作方向 | `figures/ch12.py` 调用 `experiments/ch12_imitation.py` 的点机器人模型 | 计算 · 种子 3，最近邻策略第 50 步的位置和示范方向 | 第 12 章第 1 节 | 2026-12-27 制图者目检，待审阅 |
| 图 12.4 [`fig-12-4-recovery.svg`](fig-12-4-recovery.svg) | 从起点一样能走到，走过头却未必回得来 | 整局与续跑对照 | `figures/ch12.py` 读 `experiments/data/ch12_recovery.csv` | 计算 · 固定 80 个补充标注，取种子 1–200，整局 200 个开局、续跑 22 个起点 | 第 12 章第 2 节 | 2026-12-27 制图者目检，待审阅 |
| 图 12.5 [`fig-12-5-fork.svg`](fig-12-5-fork.svg) | 上绕下绕都能到，混在一起学出的方向却指向障碍 | 俯视轨迹 | `figures/ch12.py` 调用 `experiments/ch12_recovery.py` | 计算 · 固定分岔位置与种子 2003，关闭执行噪声 | 第 12 章第 3 节 | 2026-12-27 制图者目检，待审阅 |
| 图 12.6 [`fig-12-6-queue.svg`](fig-12-6-queue.svg) | 每步都收到新画面，第 9 步才重新生成 | 时间展开 | `figures/ch12.py` 按 PushT 的采样窗口和动作队列绘制 | 源码 · LeRobot 0.7.1，历史 2 帧，窗口 16 格，执行 8 步。偏差出现时刻为假设 | 第 12 章第 4 节 | 2026-12-27 制图者目检，待审阅 |
| 图 12.7 [`fig-12-7-prefix.svg`](fig-12-7-prefix.svg) | 由 2 步改成 4 步，平均最高奖励上升，成功局数却少了 | 分组统计 | `figures/ch12.py` 读 `experiments/data/ch12_pusht.csv` | 仿真实测 · 2026-12-25，LeRobot 0.7.1 PushT-v0，五组各 100 局，无逐局记录 | 第 12 章第 5 节 | 2026-12-27 制图者目检，待审阅 |
| 图 12.8 [`fig-12-8-inputs.jpg`](fig-12-8-inputs.jpg) | 同一套硬件，策略用到的视角可以不同 | 论文拼图 | Luo 等 [HIL-SERL v1](https://arxiv.org/html/2410.21845v1#A1.SS1) 图 8–10，取自原稿 `figs/` 下的 `sup_motherboard_setup.png`、`sup_ram_cropped_image.png`、`sup_ssd_cropped_image.png`，分别缩到 466×312、434×230、434×150。图 8 居左，另两图在右侧上下拼接 | 论文图 · CC BY 4.0，附录表 2、3 列出两项任务的输入 | 第 12 章第 7 节 | 2026-12-27 制图者目检，待审阅 |
| 图 13.1 [`fig-13-1-replay.svg`](fig-13-1-replay.svg) | 同样是去拿杯子，给靠近多加一分，车却留在了杯边 | 网格路线回放 | `figures/ch13.py` 读 `experiments/data/ch13_routes.csv` | 计算 · 网格 Q 学习，种子 1，训练 800 局后各评测一局 | 第 13 章开场 | 2026-12-27 制图者目检，待审阅 |
| 图 13.3 [`fig-13-3-discount.svg`](fig-13-3-discount.svg) | 晚一步拿，能多得一笔分，也要少拿一部分未来的分 | 回报比较 | `figures/ch13.py` 的 `discount` | 计算 · 从杯子格比较立刻拿与等一步再拿，改变折扣因子 | 第 13 章第 2 节 | 2026-12-27 制图者目检，待审阅 |
| 图 13.4 [`fig-13-4-credit.svg`](fig-13-4-credit.svg) | 同一条路走三遍，起点才第一次学到拿杯子的好处 | 动作价值时间展开 | `figures/ch13.py` 的 `credit` | 计算 · 取三格正序样本，用网格模型的学习率与折扣更新三遍 | 第 13 章第 3 节 | 2026-12-27 制图者目检，待审阅 |
| 图 13.5 [`fig-13-5-trials.svg`](fig-13-5-trials.svg) | 训练时拿到过，评测时未必会拿 | 训练与评测对照 | `figures/ch13.py` 读 `ch13_routes.csv` 与 `ch13_rewards.csv` | 计算 · 三种奖励、五种训练预算，每格 50 个种子，分别统计训练曾拿起和评测拿起 | 第 13 章第 4 节 | 2026-12-27 制图者目检，待审阅 |
| 图 13.6 [`fig-13-6-lift.svg`](fig-13-6-lift.svg) | 先到位再滑落，重置时仍记作曾经成功 | 动作与成功标志 | `figures/ch13.py` 的 `lift` | 源码 · Isaac Lab ae37b02。目标与方块高度为教学设定，按规则算举起奖励与成功标志，未运行该任务 | 第 13 章第 7 节 | 2026-12-27 制图者目检，待审阅 |
| 图 14.1 [`fig-14-1-gripper.svg`](fig-14-1-gripper.svg) | 同样的夹爪输出，漏掉最后一次取反，合拢就成了张开 | 接口对照 | `figures/ch14.py` 的 `gripper` | 源码 · OpenVLA c8f03f4，LIBERO 夹爪变换，示例输入 0.2 | 第 14 章开场 | 2026-12-27 制图者目检，待审阅 |
| 图 14.3 [`fig-14-3-centers.svg`](fig-14-3-centers.svg) | 同样想停在原地，八档没有零，九档有 | 分档几何对照 | `figures/ch14.py` 的 `centers` | 计算 · 对称区间等宽分成八档或九档，比较零的落点 | 第 14 章第 3 节 | 2026-12-27 制图者目检，待审阅 |
| 图 14.4 [`fig-14-4-flow.svg`](fig-14-4-flow.svg) | 每颗点是一整段两步动作，逐渐分向两种走法 | 动作分布演变 | `figures/ch14.py` 的 `flow` | 计算 · 两种等概率示范的解析速度场，种子 14，200 个候选，欧拉更新 10 次，未加载模型 | 第 14 章第 4 节 | 2026-12-27 制图者目检，待审阅 |
| 图 14.5 [`fig-14-5-cadence.svg`](fig-14-5-cadence.svg) | 先用的步数少，离下一次查询反而可能更久 | 执行节拍对照 | `figures/ch14.py` 的 `cadence` | 计算 · π0 v1 附录 A-D，分别用 25 步 / 50 Hz 与 16 步 / 20 Hz 换算查询间隔 | 第 14 章第 5 节 | 2026-12-27 制图者目检，待审阅 |
| 图 14.6 [`fig-14-6-window.svg`](fig-14-6-window.svg) | 最后一步合格的 182 局里，有 35 局在此前四步中超差 | 判分窗口对照 | `figures/ch14.py` 读 `experiments/data/ch14_windows.csv` | 计算 · 128 档，容差 0.25 mm，种子 1–200；展示种子 70 的第 36–40 步 | 第 14 章第 6 节 | 2026-12-27 制图者目检，待审阅 |
| 图 15.1 [`fig-15-1-arrival.svg`](fig-15-1-arrival.svg) | 仪表先到了门口，车还差半米 | 车体与里程对照 | `figures/ch15.py` 的 `arrival` | 归纳 · 教学设定，命令 0.5 m/s 保持 6 s，用外部标尺核对车身位置 | 第 15 章开场 | 2026-12-27 制图者目检，待审阅 |
| 图 15.3 [`fig-15-3-evidence.svg`](fig-15-3-evidence.svg) | 知道身体做了什么，还要查接触的另一边 | 场景与观察对象对照 | `figures/ch15.py` 的 `evidence` | 归纳 · 抓取、送达和落脚的证据均为教学示意 | 第 15 章第 3 节 | 2026-12-27 制图者目检，待审阅 |
| 图 15.4 [`fig-15-4-delay.svg`](fig-15-4-delay.svg) | 纠偏用的读数越旧，能稳定使用的增益范围越小 | 响应曲线和增益网格 | `figures/ch15.py` 调用 `experiments/ch15_delay.py`，读 `experiments/data/ch15_delay.csv` | 计算 · 一维线性递推，稳定边界取解析式，网格候选保持到第 200 步 | 第 15 章第 4 节 | 2026-12-27 制图者目检，待审阅 |
| 图 15.5 [`fig-15-5-window.svg`](fig-15-5-window.svg) | 只查末步会漏掉之前的越界 | 逐步误差图 | `figures/ch15.py` 调用 `experiments/ch14_action_tokens.py` 的 `errors` | 计算 · 128 档，容差 0.25 mm，种子 2 的末五步，与图 14.6 展示不同轨迹 | 第 15 章第 7 节 | 2026-12-27 制图者目检，待审阅 |

## 网页场景（草稿）

网页在相应位置提供操作，也会在正文中单独加入对照。静态图保留给 GitHub、打印和关闭脚本的环境。下表脚本均在 `site/assets/`，共用 `stage.js`。`site/lib/labs.mjs` 按章装入[实验数据](../../experiments/README.md)。有实测数据的场景也可能包含教学设定，以下分别说明。

| 位置 | 可以怎样核对 | 脚本 |
|---|---|---|
| 各章导读，第 1–7 章的第一张图、第 8–15 章的第二张图 | 点选一个环节，查看信号传递和中断的影响。分工属教学抽象 | `loop.js` |
| [第 1 章](../chapters/ch01.md)开场、图 1.2–1.5 | 对照六帧与第 15950 局的数值。三个视角、重拍杯子、四项门槛可切换。杯子移动为示意，开合列取自示范 | `ch01-stages.js`、`ch01-model.js` |
| [第 2 章](../chapters/ch02.md)开场、图 2.3、2.5–2.9、2.11 | 拖动门、硬币、两连杆和坐标轴。单杆比较时间表、PD、PID 与重力补偿。另算夹持摩擦上限 | `ch02-stages.js`、`ch02-model.js` |
| [第 3 章](../chapters/ch03.md)开场、图 3.2–3.4、3.6 与 4.4 节 | 切换离散和扫掠检查、三种时钟、肘角限位、步内检查与重置、圆环的碰撞近似。均为几何或时间计算 | `ch03-stages.js`、`ch03-model.js` |
| [第 4 章](../chapters/ch04.md)开场、图 4.2、4.4、4.6–4.8、4.10 与第 7 节 | 对照十局记录、按局留出、固定样本数改变近邻间隔。反馈、重叠动作块与绕路平均属于教学对照 | `ch04-stages.js`、`ch04-model.js` |
| [第 5 章](../chapters/ch05.md)开场、图 5.2–5.4 与第 3、5 节 | 切换三组偏移、播放关键帧、单步看下发，按三关核对结局。截图与日志来自 Isaac Sim，插入滑动和队列延迟为假设 | `ch05-stages.js`、`ch05-model.js` |
| [第 6 章](../chapters/ch06.md)开场、图 6.2–6.5 与第 4、5 节 | 从六份记录回看抽样、镜像点、窗口内外和同位置重测。另算 Wilson 区间、改变观测通道、对比 SIMPLER 照片 | `ch06-stages.js`、`ch06-model.js` |
| [第 7 章](../chapters/ch07.md)开场、图 7.2–7.4 与第 2、3、5 节 | 回放种子 2，拆开抓前与抓后检查、执行与控制，比较成功、代价、实际移杯分母与记忆。Nav2 返回值按源码编排 | `ch07-stages.js`、`ch07-model.js` |
| 图 8.1 | 三台相机的录像与夹爪读数同步播放、拖动。DROID 真机记录，CC BY 4.0。首页用同源网点画 | [MP4](media/ch08-droid-pour.mp4) 与 [WebM](media/ch08-droid-pour.webm)，`footage-lab.js`、`home.js` |
| 图 8.3–8.12 | 十个场景：灰世界里只留下杯子、同一像素的远近、误差椭圆、点阵合成、挡住镜头、噪声与偏差、200 只杯子、叠标定板、在假设的传送带上分离固定偏差和位移、两次合拢。真机部分用 DROID 截帧、`ch08_cup_pixels.csv` 与 `ch08_droid_gripper.csv`，其余为针孔与一维滤波计算 | `ch08-stages.js` |
| 图 9.1、9.3–9.6 | 五个场景：照清单收玩具、亲手排步骤（包括放下后回起点）、想过的局面、拿掉一样本事、两项打分。图 9.5 单局固定手持和被挡玩具的身份，300 局汇总读公开 CSV | `ch09-stages.js`、`ch09-model.js`（`node site/test/ch09-model.mjs` 与 Python 结果对照） |
| 图 9.7 | 拖动把手改变假设的开口，区分请求、实际开口与放入前提。保留缺少测量时的未知状态 | `ch09-stages.js` |
| 图 10.1、10.3–10.7 | 碰杯回放、拖动手臂与姿态点、画路、撒点长树、百次首条路径叠图、两解与载杯切换。杯倒是碰撞提示，整段另用位移上界检查。单局与路径现场计算，百次统计读公开 CSV | `ch10-stages.js`、`ch10-model.js`（`node site/test/ch10-model.mjs` 与 Python 对照） |
| 图 10.8 | 对照五次去盒边的请求，切换外层结果和内部原因，沿七站定位失败。按源码编排的教学示意 | `ch10-stages.js`、`ch10-stages.css` |
| [第 11 章](../chapters/ch11.md)图 11.1、11.3–11.7 | 调作用力、肘角、限速与刚度，比较接触和全体分母。两连杆依几何和静态模型计算，受阻的指令与反馈为示意 | `ch11-stages.js`、`ch11-model.js`、`ch10-model.js` |
| [第 12 章](../chapters/ch12.md)图 12.1、12.3–12.8 | 拖动作者录像，给点机器人补动作，比较分岔、队列和五组 PushT 汇总。图 12.8 按论文附录切换两项任务的相机输入 | `ch12-stages.js`、`ch12-model.js`、[MP4](media/ch12-pusht.mp4) 与 [WebM](media/ch12-pusht.webm)（VP9、yuv420p、CRF 18、GOP 10） |
| [第 13 章](../chapters/ch13.md)图 13.1、13.3–13.6 | 切换种子、预算与奖励看真实网格评测记录，改折扣与更新顺序。另按源码用假设位置重算举方块的成功统计 | `ch13-stages.js`、`ch13-model.js` |
| [第 14 章](../chapters/ch14.md)图 14.1、14.3–14.6 | 核对开合符号、零与档中心、生成步与执行步、末五步是否都达标。流场为解析示例，一维分档按 CSV 重判 | `ch14-stages.js`、`ch14-model.js` |
| [第 15 章](../chapters/ch15.md)图 15.1、15.3–15.5 | 在假设的车、夹爪和腿之间换参照，调节周期、延迟和增益。图 15.5 网页默认用 64 档、0.25 mm 做独立验算，静态图用 128 档作单局示例 | `ch15-stages.js`、`ch15-model.js` |
