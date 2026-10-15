# 第 3 周：仿真工具链——四个平台各管哪一层

> 状态：Agent 草稿 v1.1（2026-10-15），学习者尚未阅读。来源和当前局限见章末。

## 本周中心问题与验收

- **中心问题**：Isaac Sim、Isaac Lab、RoboTwin、RoboDojo 总被放在一起说。它们是四个互相竞争的工具吗？每一个到底负责第 2 周图 4 里的哪一格？
- **验收**：能解释这四个平台的边界；能说出什么时候该看 Isaac Sim、什么时候该看 RoboTwin；不把 RoboDojo 误当成训练框架。
- **补充验收（概念，待学习者确认是否采用）**：能说出 agent 通过哪几条路使用仿真工具，以及运行前要留心什么。MuJoCo 和 Blender 是对照材料，不计入验收。
- **本周产物**：图 8（平台分层与依赖）、图 9（步长太大时穿过薄板）、平台对照表（第 5 节）、选型表（第 6 节）、版本与环境记录（第 7 节）、Agent 如何使用这些工具（第 8 节）、[术语表](../glossary.md)新增词条、一个可运行的小脚本 [`experiments/w03_sim_loop_minimal.py`](../../experiments/w03_sim_loop_minimal.py) 和一份教学用 URDF [`two_link_arm.urdf`](../../experiments/assets/two_link_arm.urdf)。

**前置**：第 2 周的图 4（一个动作的完整旅程）、第 5 节（PD 控制）、第 7 节（接触）；第 1 周 7.3、7.4 节（物理步长、控制频率、策略频率）。本章继续用杯子任务 `place_empty_cup`。

---

## 1. 先把问题摆出来

第 2 周的图 4 里有一个虚线框，框里最后一格写着“物理引擎推进一步”。第 2 周只回答了“这一步之前发生了什么”。这一周要问四个问题：

1. **谁来算这一步？**（物理引擎、仿真器）
2. **谁把它包装成 `reset()` 和 `step()`，并且能同时跑成百上千份？**（机器人学习框架）
3. **谁出题、谁判分、谁统计成功率？**（任务集与基准）
4. **谁负责把你的模型接上去？**（策略接口）

> **先想一想**：下面五个名字，哪些是“二选一”的关系，哪些其实不在同一层、可以叠起来用？Isaac Sim、Isaac Lab、SAPIEN、RoboTwin、RoboDojo。

答案先说在前面，后面几节逐个解释：

| 名字 | 一句话 | 在图 8 的哪一层 |
|---|---|---|
| Isaac Sim | NVIDIA 的机器人仿真器：场景、物理、传感器、渲染 | 仿真器 |
| Isaac Lab | 建在 Isaac Sim 上的机器人学习框架：把仿真包成可训练的并行环境 | 学习框架 |
| SAPIEN | 另一个仿真库，RoboTwin 用它 | 仿真器 |
| RoboTwin 2.0 | 双臂操作的任务集、示范数据生成器和评测脚本 | 任务集 / 基准 |
| RoboDojo | 仿真加真机的统一评测基准，只评测不训练 | 任务集 / 基准 |

所以：**Isaac Sim 和 SAPIEN 在同一层，做的是同一类事，对一个具体项目来说通常是二选一；Isaac Lab 在 Isaac Sim 上面一层；RoboTwin 和 RoboDojo 在更上面一层。** 它们不是四个互相取代的对手，而是叠在一起用的零件。（“二选一”不等于“随时可以换”：上层软件往往只适配其中一个，比如 RoboTwin 是为 SAPIEN 写的。）

本章后面还会遇到两个不在上表里的名字：**MuJoCo**（和 Isaac Sim、SAPIEN 同层的另一个仿真库，4.3 节）和 **Blender**（建模与渲染软件，**不是**仿真器，4.6 节）。

一个类比帮你记：做一个电子游戏，要有算物体怎么动的物理引擎、把场景和画面搭出来的游戏引擎、关卡和规则、排行榜和裁判。它们大致对应本周的物理引擎、仿真器、任务集和评测规则。**这个类比有三处不成立**：学习框架和策略接口在游戏里没有对应物；游戏里的“玩家”是人，这里的“玩家”是策略模型；游戏物理只要看上去像，机器人仿真则要尽量接近真实，而且接近的程度本身就是研究问题（虚实迁移）。

---

## 2. 仿真器每一步算什么

### 2.1 把时间切成一步一步

现实中时间是连续的，计算机只能一小段一小段地算。每次往前算多少秒，叫**物理步长**（常写作 dt）。RoboTwin 默认是 1/250 秒。Isaac Sim 的文档说，如果场景里没有设置物理场景，就用默认值：每秒 60 步。

> **先想一想**：一个球从 1 米高处自由落下，把步长从 1/60 秒换成 1/1000 秒。(1) 球落地的时刻会明显变化吗？(2) 最后一步结束时，球已经“钻进”地面多深？

用脚本算一下（Agent 运行；纯 Python 的玩具模型，不是任何物理引擎）：

```bash
python3 -I experiments/w03_sim_loop_minimal.py --drop
```

| 步长 | 步数 | 触地时刻（秒） | 与解析解 0.4515 之差 | 触地那一步钻进地面（米） |
|---|---|---|---|---|
| 1/60 | 27 | 0.4500 | −0.0015 | 0.030 |
| 1/250 | 113 | 0.4520 | +0.0005 | 0.011 |
| 1/1000 | 452 | 0.4520 | +0.0005 | 0.0043 |
| 1/5000 | 2258 | 0.4516 | +0.0001 | 0.0008 |

结论有两条：

- 落地时刻几乎不随步长变：这个例子里差别不到 2 毫秒（换一个高度，差别会不同，但一般在一个步长的量级以内）；
- 但“发现落地的那一步”里，球已经钻进地面的深度，大体上随步长变小而变小（具体数值还取决于落地发生在两个整点之间的哪个位置，所以不是严格的比例）。原因是引擎只在每一步的整点看世界：球在两个整点之间落地，引擎要等到下一个整点才知道。

这里的“钻进去多深”和 2.4 节的“整个穿过去”是同一个原因的两种程度：引擎只在整点看世界，整点之间发生的事，要到下一个整点才被发现。

### 2.2 一个物理步里发生什么

第 2 周图 4 虚线框里的“每个物理小步”，拆开看大致是三件事：

1. **把这一步的输入交给引擎**：重力（自动存在）、关节驱动目标（第 2 周第 5 节的 PD 目标）、外力。
2. **引擎往前算 dt**：找出哪些形状碰到了哪些形状，算接触力和关节约束，据此更新每个物体的速度和位置。PhysX（NVIDIA 的物理引擎，Isaac Sim 和 SAPIEN 都用到它）的文档对这一步的描述很朴素：`simulate(dt)` 把场景里所有物体向前推进这段时间；推进期间，不允许读写场景。
3. **读回结果**：新的关节角、物体位姿，交给观测和成功判定使用。

各引擎在第 2 步里用什么算法求解，差别很大，本手册不展开。你只需要记住：**物理引擎对外的接口，就是“给定 dt，往前算一步”。**

**物理引擎和仿真器的区别**：物理引擎只负责第 2 步的计算核心；仿真器是物理引擎加上场景管理、机器人导入、传感器、渲染和脚本接口。Isaac Sim 的官方首页说它可以用 PhysX 或 Newton（文档列出的另一个物理后端；本章只读了它 README 里的一句定位，见 4.3 节）做物理，自己负责场景、传感器和渲染。SAPIEN 的文档说它默认用 PhysX 5 模拟刚体。有些库两边都沾边：MuJoCo 的官方介绍自称“物理引擎”，却自带模型语言、查看器、传感器和渲染，见 4.3 节。

### 2.3 三种时钟：物理步、渲染帧、策略步

第 1 周 7.3 节讲过几种时间术语。放到平台上，一个仿真系统里同时有三个时钟：

- **物理步**：引擎每次往前算 dt 秒；
- **渲染帧**：画一次相机画面或界面；
- **策略步**：策略每做一次决策，中间隔多少物理步。

它们不必同步。Isaac Sim 的文档举了两个例子：物理每秒 120 步、渲染每秒 60 帧，每帧正好 2 个物理步；物理每秒 100 步、渲染每秒 30 帧，多数帧含 3 步，偶尔 4 步。脚本复现这两个例子，并多算了两组：

```bash
python3 -I experiments/w03_sim_loop_minimal.py --clocks
```

| 物理步/秒 | 帧/秒 | 前 12 帧里每帧的物理步数 |
|---|---|---|
| 120 | 60 | 2, 2, 2, 2, …（每帧都是 2） |
| 100 | 30 | 3, 3, 4, 3, 3, 4, …（平均 3.33） |
| 250 | 25 | 10, 10, 10, …（每帧都是 10） |
| 250 | 30 | 8, 8, 9, 8, 8, 9, …（平均 8.33） |

Isaac Lab 把“策略步里有多少物理步”设成一个固定整数，叫 **decimation**。它的文档字符串给的例子：仿真步长 0.01 秒、策略步长 0.1 秒，decimation = 10，也就是每 10 个物理步更新一次策略动作。RoboTwin 则不是固定整数：一个动作要展开成多少个物理小步，由第 2 周 4.4 节的时间参数化决定，规划失败时固定 50 步。

> **为什么要在意**：如果物理频率不是策略频率的整数倍（比如 250 对 30），每次决策对应的物理步数就不均匀。这类细节会影响“一次动作持续多少秒”，是复现别人结果时容易漏掉的地方。

### 2.4 步长太大：东西会穿过去

仿真器只在每一步的整点看世界。**东西太快、太薄，两个整点之间已经穿过去了，引擎就看不到碰撞。** 就像用每秒 2 帧的相机拍子弹。

Isaac Sim 的官方教程“Physics Simulation Fundamentals”里有个现成例子：先在 3 米高处放一块 2 × 2 米的薄平台（把一个方块在竖直方向缩到 0.01 倍），再把一个方块从 Z = 80 的高度落下，方块直接穿过了平台。教程给出的解释是：时间是离散的，一步里还在平台上方，下一步已经整个越过了平台。教程还说地面不会这样，因为地面平面带有一种“力场”，会把穿进去的物体推回地面；解决办法是打开**连续碰撞检测**（CCD）：不只看当前位置，而是把物体从上一步的位置“扫”到这一步的位置，看路上有没有撞到东西。官方教程说，这个选项要在物理场景和刚体两处都打开。

> **注意**：MuJoCo 的文档里也到处写着 CCD，但那里指的是凸体碰撞检测（convex collision detection），和上面的连续碰撞检测不是一回事。

下面用玩具模型复现这个现象，场景是自己设定的：直径 0.05 米的小球从 80 米落下，经过 3 米高、厚 0.01 米的薄板，落到板处速度约 38.9 米/秒。起点高度从 80.00 米起每次加 0.01 米，共 65 个起点，看每种步长下能不能发现碰撞：

```bash
python3 -I experiments/w03_sim_loop_minimal.py --tunnel
```

（本章所有命令都在仓库根目录运行。想重新生成图 9，要加 `--out` 并指向一个**已存在的临时目录**；指向 `docs/assets` 会覆盖仓库里已有的图。）

| 步长 | 单步位移 | 只看整点：发现碰撞的次数（65 次里） | 扫掠检测：发现次数 |
|---|---|---|---|
| 1/60 | 0.648 米 | 6 | 65 |
| 1/250 | 0.155 米 | 27 | 65 |
| 1/1000 | 0.039 米 | 65 | 65 |

![步长太大时小球穿过薄板](../assets/fig-09-tunneling.svg)

*图 9：每个点是仿真器在一步结束时“看到”的小球高度。上排：步长 1/60 秒，上一步在板上方 3.147 米，下一步已在板下方 2.498 米，中间没有一步落在检测窗口内；下排：步长 1/1000 秒，点足够密，第一次落进窗口的那一步发现了碰撞。*

读这张表的规律：**只看整点时，起点位置随机的话，发现碰撞的概率大约等于“检测窗口宽度 ÷ 单步位移”，最高是 100%**（窗口比单步位移还宽，一定能发现）。窗口宽 0.06 米（小球高 + 板厚），1/60 秒时单步位移 0.648 米，约 9%（实测 6/65）；1/250 秒时约 39%（实测 27/65，起点是等距排的，所以只是近似）；1/1000 秒时单步位移只有 0.039 米，小于窗口，必然发现。扫掠检测的结果不依赖步长。

这个规律只对这个玩具模型成立，真实引擎还有别的机制，具体行为以引擎文档为准。比如 Isaac Sim 的文档说，碰撞体有一个“接触偏移”（Contact Offset）：离碰撞体多远就开始产生接触约束，它太小会让接触被发现得太晚，出现抖动、漏接触甚至穿透，这就相当于真实引擎里的“检测窗口”之一。玩具模型想让你记住的是方向：**越快越薄，越需要小步长或连续碰撞检测；步长越小，每秒要算的步数越多，成本越高。**

> 对机器人的意义：夹爪手指高速闭合碰到薄壁物体，就是这类场景。但本章**没有**测过 RoboTwin 或 Isaac Sim 里是否发生过穿透，不能据此对它们下结论。

### 2.5 碰撞的形状不是你看到的形状

仿真器里一个物体有两套形状：**画出来的形状**（给渲染和相机看）和**碰撞体**（给物理引擎算接触）。Isaac Sim 的教程里有两个小实验：

- 把方块隐藏起来，碰撞照样发生；反过来，在刚体下面再放一个球形网格，如果没有给它加碰撞属性，它对物理毫无影响。
- 把一个圆环（甜甜圈）当碰撞体，默认的近似是**凸包**（把物体“包”成没有凹陷的形状），于是方块停在圆环中间的洞上，没有落进去。改成**凸分解**（用几块凸形拼出形状）后，洞才被保留下来；块数越多，计算越慢。

回到杯子：一个杯口朝上的杯子，如果碰撞体是凸包，杯口就被“盖住”了。本章没有核对 RoboTwin 里杯子的实际碰撞体，不能说它是不是这样；但这解释了为什么“把东西放进杯子里”一类任务，对碰撞体的要求比“把杯子放到杯垫上”高得多。

Isaac Sim 的 URDF 导入器有一个选项“Collision From Visuals”：URDF 里没有写碰撞形状时，直接用画出来的形状生成碰撞体，可选凸包、凸分解、包围球、包围盒。

### 2.6 渲染是另一件事

相机图像由**渲染**产生，物理推进本身不需要渲染。这两件事可以分开：

- Isaac Sim 文档说，物理模拟常常比实时更快，可以在不渲染的情况下加速运行；
- Isaac Lab 的 `step()` 文档字符串写得更直接：`render_enabled` 为假时，会跳过 Kit 应用循环，同时也就关掉了相机和 RTX 传感器的渲染（RTX 是 NVIDIA 显卡的光线追踪渲染技术，RTX 传感器就是用它渲染出来的传感器画面）。

也就是说，**只用关节角、物体位姿这类“状态型观测”的训练可以不渲染；策略要看相机图像，就必须渲染**，要多占时间和显存。官方硬件要求表里关于显存的脚注，说的就是复杂场景渲染（第 7 节）。这正好呼应第 1 周：策略看到的是**观测**，不是**状态**。

RoboTwin 的做法是：`take_action` 的每个物理小步后都调用一次 `_update_render()`（把物理里的位姿同步给渲染器、更新腕部相机的位姿），相机图片在取观测时才真正拍摄（`get_obs` 里的 `update_picture`）。

---

## 3. 机器人和场景怎么“写下来”：URDF 与 USD

仿真器不认识“机器人”这个词。你得给它一份说明书：有几节、怎么连、多重、长什么样、碰撞形状是什么。常见的有两种格式。

### 3.1 URDF：一台机器人的说明书

**URDF**（统一机器人描述格式）是 ROS（Robot Operating System，机器人领域常用的软件框架）里描述机器人的 XML 文件。根元素是 `<robot>`，最核心的是两种东西：**连杆**（`link`）和连接连杆的**关节**（`joint`）。规范覆盖三类信息：运动学和动力学描述、外观、碰撞模型。

本章附了一份教学用的 URDF：就是第 2 周 4.1 节那只两节手臂（L1 = 0.30 米，L2 = 0.25 米）。它是 Agent 手写的教学例子，不是任何真实机器人，质量和力矩上限都是占位值。关节部分长这样：

```xml
<joint name="shoulder" type="revolute">
  <parent link="base"/>
  <child link="link1"/>
  <origin xyz="0 0 0" rpy="0 0 0"/>
  <axis xyz="0 0 1"/>
  <limit lower="-3.1416" upper="3.1416" effort="20" velocity="2.0"/>
</joint>
<joint name="elbow" type="revolute">
  <parent link="link1"/>
  <child link="link2"/>
  <origin xyz="0.30 0 0" rpy="0 0 0"/>
  <axis xyz="0 0 1"/>
  <limit lower="-2.6" upper="2.6" effort="10" velocity="3.0"/>
</joint>
```

逐行读：`type="revolute"` 表示只能绕一根轴转、有角度范围的转动关节（第 2 周讲过）；`parent` 和 `child` 说明谁连着谁；`origin` 说明子连杆的坐标系相对父连杆在哪里（第 2 周讲的坐标系），`xyz` 是位置，`rpy` 是绕三个轴的旋转角（滚转、俯仰、偏航，单位弧度）；`axis` 是转动轴；`limit` 是转动范围、最大力矩和最大速度。第二个关节的 `origin` 里写着 0.30，正是第一节手臂的长度。

URDF 的局限，规范里写得很清楚：**只能表示树结构**（排除了并联机器人），**连杆被假定为刚体**（不支持柔性部件）。另外，**URDF 里的角度单位是弧度**。

可以用脚本把这份文件读出来，并且用它的数据算正运动学，核对第 2 周的结果：

```bash
python3 -I experiments/w03_sim_loop_minimal.py --urdf experiments/assets/two_link_arm.urdf --q shoulder=90 elbow=-90
```

Agent 运行结果：解析出 4 个连杆、3 个关节、自由度 2（固定关节不算自由度），树结构检查通过；关节取 (90°, −90°) 时手的位置是 (0.2500, 0.3000)；取 (30°, 45°) 时是 (0.3245, 0.3915)。这两组数与第 2 周脚本的结果一致。

**RoboTwin 直接读 URDF**：`envs/robot/robot.py` 里用 SAPIEN 的 URDF 加载器（`scene.create_urdf_loader()`）加载机器人文件。机器人资产不在 Git 仓库里，需要另外下载，所以 aloha-agilex 的 URDF 本章没有读。

### 3.2 USD：整个舞台的说明书

**USD**（通用场景描述）原本是 3D 动画和影视行业用来交换和组装场景的格式。它描述的不只是一台机器人，而是整个“舞台”：机器人、桌子、杯子、灯光、相机、材质，都可以放进去。官方介绍里有三个关键词：

- **场景树**：整个舞台组织成一棵树，树上的每个节点叫 **prim**，整棵树叫 **stage**；
- **分层与覆盖**：多个人、多个文件可以叠在一起，上层可以不改动原文件而“覆盖”下层的内容；
- **schema**：给节点附加一套标准属性。几何、材质有各自的 schema，物理也有（UsdPhysics，Isaac Sim 里还有 PhysX 的补充 schema）。

在 Isaac Sim 里，**一个节点默认没有物理**。要让一个方块受重力，得给它加“刚体”属性；要让它能碰到东西，还得再加“碰撞体”属性。Isaac Sim 官方的 Hello World 教程用 Python 做的就是这件事：创建方块，再依次加碰撞属性和刚体属性。

### 3.3 URDF 和 USD 对照

| | URDF | USD |
|---|---|---|
| 是什么 | ROS 里描述机器人的 XML 格式 | 描述整个 3D 场景的通用格式，来自动画影视行业 |
| 描述范围 | 一台机器人（根元素 `<robot>`） | 任意场景：机器人、环境、灯光、相机、材质 |
| 结构 | 只能是树；连杆是刚体 | 场景树，并且可以分层叠加、覆盖 |
| 物理信息 | 质量、惯量、关节限位、阻尼、摩擦等在规范里 | 通过 UsdPhysics 和 PhysX 的 schema 附加到节点上 |
| 角度单位 | 弧度 | Isaac Sim 教程提醒：物理里的关节限位用度 |
| 在 Isaac Sim 里 | 先“导入”，转换成 USD | 原生格式 |
| 在 RoboTwin 里 | 直接加载 | 本章没有读到用法 |

**一个单位陷阱**：第 2 周的右肩目标角是 2.18。当作弧度，它是 124.9°；如果一个字段按度来读，它就只有 2.18°，也就是 0.038 弧度，手臂几乎纹丝不动。脚本可以验证：

```bash
python3 -I experiments/w03_sim_loop_minimal.py --units
```

### 3.4 从 URDF 到 USD：导入器做了什么，没做什么

Isaac Sim 的 URDF 导入器（扩展 `isaacsim.asset.importer.urdf`，默认启用）把 URDF 转成 USD 文件，默认保存在 URDF 旁边。官方文档里列出的选项包括：

- 碰撞体：URDF 里没写时，是否用画出来的形状生成，用哪种近似；
- 是否允许机器人自己和自己碰撞（官方提醒：连杆的碰撞形状互相重叠时可能造成不稳定）；
- 机器人的根连杆是固定在世界里，还是可以自由移动（移动底盘用）；
- 是否合并网格以提高性能。

另外两件事值得知道：

- 名字里的特殊字符会被替换成下划线，官方建议直接在 URDF 里改好；
- URDF 里的 `effort` 上限会被转成 USD 驱动的最大力。

**导入之后通常还有活要自己干**：官方文档说，位置控制要设置驱动的刚度，速度控制要设置驱动的阻尼，并提供了增益调节扩展和教程。这正是第 2 周 PD 控制里的 Kp 和 Kd，在仿真里叫刚度和阻尼，RoboTwin 的默认值是 1000 和 200。所以“把 URDF 转成 USD”不等于“机器人能动得好”：碰撞体、基座是否固定、驱动增益、单位，都要检查。

### 3.5 MJCF：MuJoCo 的说明书

MuJoCo（4.3 节）读的是自己的格式 **MJCF**。写法和 URDF 不同：URDF 先列一堆连杆、再用关节连起来；MJCF 的子 body（相当于连杆）直接嵌套在父 body 的标签里。最值得记住的是**单位陷阱**：官方 XML 参考写明，MJCF 的角度默认用度，读 URDF 时一律按弧度。同一个数写进两种文件，意思可能差 57 倍，和上面的 2.18 是同一类陷阱。

---

## 4. 四个平台各管哪一层

### 4.1 先把“层”分清

| 层 | 白话 | 没有它会怎样 | 例子 |
|---|---|---|---|
| 物理引擎 | 只负责“给定 dt，往前算一步” | 物体不会动、不会碰 | PhysX、Newton；MuJoCo 也算（它还带仿真器的一部分功能，见 4.3） |
| 仿真器 | 物理引擎 + 场景 + 机器人导入 + 传感器 + 渲染 + 脚本接口 | 要自己从零搭舞台 | Isaac Sim、SAPIEN、MuJoCo |
| 机器人学习框架 | 把仿真包装成可训练的环境：并行、`reset`/`step`、观测奖励终止、对接训练库 | 每个人自己写一遍环境和训练接线 | Isaac Lab |
| 任务集 / 基准 | 一组固定的题目、示范数据和评测规则 | 没法比较不同方法 | RoboTwin 2.0、RoboDojo |
| 策略接口 | 把任意策略接到不同基准上 | 每个策略要为每个基准各写一套接线 | XPolicyLab |

第 1 周的图 1 说过：新手最常见的混乱，是只用一把尺子去排所有东西。这里的“层”就是其中一把尺子：**同一层的工具做同一类事，是二选一的关系；不同层的工具叠起来用。**

### 4.2 图 8

![四个平台各在哪一层](../assets/fig-08-platform-layers.svg)

*图 8：从上到下是越来越底层的支撑；箭头表示“上层建在下层之上”。这张图表示依赖关系，不是运行时间的先后。紫色一列是 MuJoCo：它自成一套，并且这一格跨了仿真器和物理引擎两行（4.3 节解释原因）。*

读图时抓三点：

1. **同一行的格子是同类选项**（Isaac Sim、SAPIEN 与 MuJoCo；RoboDojo 与 RoboTwin），不同行的叠着用。同类选项不能随意对调：上层软件通常只适配其中一个。
2. 蓝色、绿色和紫色是**三套各自独立的栈**。RoboTwin 的主分支建在 SAPIEN 上，不需要 Isaac Sim；RoboDojo 的仿真部分建在 Isaac Sim 和 Isaac Lab 上；紫色的 MuJoCo 这一套本章只画到第一层，建在它上面的库不展开，RoboTwin 和 RoboDojo 都不建在它上面。
3. XPolicyLab 在两套栈之上，同时服务两个基准。

### 4.3 逐个看

**Isaac Sim（仿真器）**

- **是什么**：NVIDIA 的机器人仿真应用，建在 Omniverse Kit（NVIDIA 用来做 3D 应用的工具包）之上。官方首页的说法：可以导入 URDF、MJCF、Onshape CAD 或 USD 格式的机器人和场景；用 PhysX 或 Newton 模拟；提供 RTX 渲染的传感器；可以生成合成数据；可以结合 ROS 2 验证。
- **管什么**：场景（USD）、物理、传感器、渲染，以及 Python 脚本接口（Core API 把刚体、关节体等包装成容易用的类）。
- **不管什么**：它提供舞台和物理，不替你定义“任务、奖励、成功条件”。那是上层的事。
- **注意**：2026 年 10 月 14 日刚发布 6.2.0；硬件门槛高（第 7 节）；默认从网上取资产，需要联网。

**Isaac Lab（机器人学习框架）**

- **官方说法**：“a unified and modular framework for robot learning”，构建在 Isaac Sim 之上。
- **管什么**：把仿真包装成可训练的环境。任务（观测、动作、奖励、终止、随机化事件）有两种写法：**manager 式**把环境拆成一个个“管理器”，各管观测、动作、随机化等，用配置类来组合，更模块化、容易换零件；**direct 式**由用户在一个类里直接实现全部逻辑，更灵活也更省性能。环境可以成批并行，在 GPU 上一起推进；README 说有 30 多个现成环境，可以配合 RSL RL、SKRL、RL Games、Stable Baselines 等训练库。
- **不管什么**：它不是仿真器本体。README 写明：完整功能（PhysX、RTX 渲染、ROS、URDF/MJCF 导入器）需要 Isaac Sim；只有“不依赖 Kit 的 Newton 工作流”不需要。README 还提醒：Isaac Sim 里含有专有许可的组件。
- **注意**：版本和 Isaac Sim 严格配对（第 7 节）。

**SAPIEN（仿真器）**

- **是什么**：RoboTwin 底层用的仿真库。文档说它默认用 PhysX 5 模拟刚体；关节驱动是第 2 周讲过的 PD 形式；有 URDF 加载器和渲染相机。
- **和 Isaac Sim 的关系**：同属“仿真器”这一层，做的是同一类事，但不是插拔式替换：RoboTwin 的代码是为 SAPIEN 写的。本手册不比较谁更好，也没有读过 SAPIEN 的完整文档，只用到 RoboTwin 要用的部分。

**MuJoCo（仿真器，官方自称物理引擎）**

- **是什么**：Google DeepMind 维护的物理库（Apache-2.0 许可证，最新版 3.16.0）。官方自称“通用物理引擎”，但自带模型格式 MJCF、查看器、传感器和离屏渲染，足够单独当轻量仿真器用，所以图 8 把它画成跨“仿真器”和“物理引擎”两行。
- **不管什么**：任务、奖励、终止不在它本体里，由建在它上面的库提供，例如 MuJoCo Playground、robosuite、dm_control。它的 GPU 并行版 MuJoCo Warp 和 Newton 有关，本章不展开。RoboTwin 和 RoboDojo 都不建在它上面，第 5 周的两条路径也不用它，所以本章只写到这里。
- **两个容易踩的坑**：① 文档里的 CCD 是凸体碰撞检测，不是 2.4 节的连续碰撞检测；② 它的接触是“软”的，物体静止时会陷进去一点点，这是模型故意允许的，不是 bug，也不是 2.4 节“整个穿过去”。

**RoboTwin 2.0（任务集 / 基准）**

- **是什么**：论文说它是可扩展的数据生成器加基准：50 个双臂操作任务、5 种机器人本体，带 5 类域随机化（杂乱干扰物、背景纹理、光照、桌面高度、语言指令）。官方代码里，每个任务是 `envs/` 下的一个 `.py` 文件；以第 1 周的 `place_empty_cup` 为例，里面有专家示范脚本（`play_once`）和成功判定（`check_success`）。
- **管什么**：题目、示范数据、评测规则，以及它自己的环境实现（`reset`、`take_action` 一类，第 2 周 `take_action` 就在这里）。
- **不管什么**：没有独立的学习框架层；策略接入已经移到 XPolicyLab（仓库里已经没有 `policy/` 目录）。
- **注意**：仓库的 README 还列出一个 IsaacLab-Arena 分支，本章没有读，上面说的都是主分支（commit ea8b211）。

**RoboDojo（任务集 / 基准）**

- **是什么**：仿真加真机的统一评测基准。README：42 个仿真任务、18 个真机任务、3 种机器人本体，覆盖泛化、记忆、精度、长时程和“开放”（README 写作 Open）五个维度；仿真部分在 Isaac Sim 里并行运行。
- **管什么**：出题、仿真评测客户端、资产与配置校验、结果汇总。README 原话：“eval-only in this release”，策略接入和策略服务器由 XPolicyLab 负责。
- **不管什么**：**不是训练框架。** 你的策略在别处训练，再通过 XPolicyLab 接进来被评测。
- **注意**：官网文档写明它基于 Isaac Sim 5.1 和 Isaac Lab，不是最新版本。榜单上的数字本手册没有核对，不引用。官方认可的榜单需要走云端评测，带防作弊验证。

**XPolicyLab（策略接口）**

- **是什么**：README 的定位是“策略代码和评测环境之间的共享层”。论文摘要：把 N 个策略接到 M 个评测环境，本来要 N×M 套接线，它把成本降到 N+M：规定统一的观测、动作和轨迹格式，再加一个最小的适配器接口。
- **怎么工作**：每个策略保留自己的依赖环境（conda 或 uv），作为一个服务运行；仿真器或真机一侧是客户端，两边通过 websocket 通信，可以在同一台机器上，也可以跨机器。README 说截至 2026 年 10 月已接入 63 个策略（论文摘要写的是 42 个，是更早的数字）；论文摘要说同一套适配器服务 RoboTwin 和 RoboDojo 的仿真评测，也用于标准化的真机评测。
- **和第 1 周的联系**：第 1 周图 2 里“策略在环境外”，在这里变成了真实的软件边界：策略是一个服务，环境是它的客户端。

### 4.4 同一个“一步”，两种写法

下面把你已经读过的 RoboTwin `take_action`（第 2 周）和 Isaac Lab 的 `ManagerBasedRLEnv.step`（本周新读的源码）放在一起：

| | RoboTwin 2.0 的 `take_action` | Isaac Lab 的 `step` |
|---|---|---|
| 一次调用收到什么 | 一个动作：关节格式 14 个数，或末端格式 | 一批动作：形状是“并行环境数 × 动作维数”的张量，每个并行环境一行 |
| 动作之后先做什么 | 规划（末端格式），再排时间表，得到一串中间目标点 | 动作管理器把动作处理成各个执行器的目标 |
| 物理小步有几个 | 每个中间目标点一个（1/250 秒）；两只手臂的目标点按进度交错推进，总数约等于较长的那只手臂的点数；个数随路径而定，某只手臂规划失败时，该臂固定 50 | 固定 `decimation` 个 |
| 每个物理小步里 | 设关节驱动目标 + 补偿力 → `scene.step()` → 同步渲染器 → `check_success()` | 应用动作 → 写入仿真 → `sim.step(render=False)` →（按间隔渲染）→ 更新场景 |
| 谁判定成功或终止 | 每个物理小步都查一次，成功立刻提前返回 | 所有物理小步做完后，终止管理器算一次，返回 terminated 与 time_outs 两类 |
| 结束之后 | 由评测脚本决定（第 1 周图 2） | `step` 内部自动重置已结束的子环境，返回的观测已经是重置之后的（配置打开 `compute_final_obs` 时，重置前的最后一次观测放在 `extras["final_obs"]` 里） |
| 并行 | 读过的代码里，一个对象推进一个场景 | 同时推进很多个子环境 |

两点值得带走：

1. **同一个词，粒度不同。** RoboTwin 的“一步”是“一个动作”，里面可能有几十个物理小步；Isaac Lab 的“一步”是固定数量的物理小步，并且是一批环境一起走。读别人的评测结果前，要先弄清它的“步数上限”是按哪种步算的。
2. **成功检查的频率不同。** RoboTwin 每个物理小步都查，Isaac Lab 每个策略步查一次。从这两段代码可以推论：一个只在极短时间内成立的成功条件，在 Isaac Lab 里可能被漏掉；如果成功是一个能保持住的状态，两者没有区别。这是读代码得出的推论，没有实验验证。

Isaac Lab 的返回值里 `terminated` 和 `time_outs` 分开，对应第 1 周 Gymnasium 的 terminated（按规则结束）和 truncated（被叫停，常见是超时）。

### 4.5 RoboDojo 为什么不是训练框架

这是本周验收里最容易答错的一点，所以单独说。依据只有一条，但很明确：RoboDojo 的 README 写着“eval-only in this release”，它提供的是仿真评测客户端、基准任务、资产与配置校验和结果汇总；策略的接入和服务由 XPolicyLab 负责。

所以一个完整的流程是：**在别处训练出策略（比如用 Isaac Lab 加某个训练库，或你自己的代码）→ 用 XPolicyLab 的适配器把它包成服务 → 由 RoboDojo 的客户端去跑评测。** RoboDojo 在其中只是“考场”。

### 4.6 你会遇到、但不是仿真器的东西：Blender

**Blender** 是开源的 3D 建模、动画和渲染软件（这类软件常称 DCC，数字内容创作工具）。它也有“刚体物理”，但官方手册把它放在动画和特效的语境里，挂在动画的时间线上；作者没有在手册里找到面向机器人的接口（reset、step、观测这类），也没找到 URDF / MJCF 导出。所以**别把它当仿真器**，本章不把它画进图 8。

你会在具身资料里遇到它的两个位置：**做资产、转格式**（能导出 USD、glTF、OBJ 等；导进 Isaac Sim 之后，刚体和碰撞体仍要自己加）；**批量渲染合成图像**（例如第三方项目 BlenderProc，产物是图像和标注，不是训练环境）。

---

## 5. 平台对照表

| 名字 | 属于哪一层 | 建在什么之上 | 你主要拿它做什么 | 它不负责什么 | 版本（2026-10-14 起核对） |
|---|---|---|---|---|---|
| Isaac Sim | 仿真器 | Omniverse Kit、USD、RTX、PhysX 或 Newton | 搭场景、导入机器人、传感器、合成数据 | 任务、奖励、成功条件、训练 | 6.2.0（当天发布） |
| Isaac Lab | 学习框架 | Isaac Sim（Newton 无 Kit 工作流除外） | 并行训练环境，对接 RL / 模仿学习库 | 不是仿真器本体；不替你决定评测协议 | v3.0.0-EA（对应 Sim 6.1）；开发主线对应 Sim 6.2；v2.3.X 对应 Sim 4.5–5.1 |
| SAPIEN | 仿真器 | PhysX 5 | 被 RoboTwin 用来仿真 | —— | RoboTwin 依赖 3.0.0b1 |
| MuJoCo | 仿真器（官方自称物理引擎） | 自成一体：C/C++ 库，带 Python 绑定 | 轻量的物理实验；读建在它上面的项目 | 任务、奖励、终止的定义，训练环境和基准（由别的库提供） | 3.16.0（2026-10-14 发布） |
| RoboTwin 2.0 | 任务集 / 基准 | SAPIEN（主分支） | 现成的双臂任务、示范数据、评测 | 没有独立学习框架；策略接入在 XPolicyLab | 代码 commit ea8b211（2026-09-24） |
| RoboDojo | 任务集 / 基准 | Isaac Sim 5.1 + Isaac Lab（依托项目还有其他） | 在分维度协议下评测策略，含真机 | 不训练策略 | 本次发布 eval-only；依赖 Isaac Sim 5.1、Isaac Lab 2.3 |
| XPolicyLab | 策略接口 | 不依赖某个仿真器 | 把策略接到多个基准 | 不是仿真器，也不是基准 | README 称 63 个策略 |

---

## 6. 选型：先问“我要做什么”，别问“哪个更好”

下面的对应关系是**个人归纳**，不是官方建议；依据是前面各节核对过的官方定位。

| 你要做的事 | 先看 | 理由 | 代价或注意 |
|---|---|---|---|
| 让自己的机器人（URDF）进仿真，看重力、碰撞、关节怎么动，或生成带相机的合成数据 | Isaac Sim | 能导入 URDF、MJCF、USD；有物理和 RTX 传感器 | 硬件门槛高；资产默认联网下载 |
| 训练策略（强化学习、模仿学习），需要成百上千个并行环境 | Isaac Lab（在 Isaac Sim 上） | 并行的 GPU 环境、与主流训练库对接 | 版本配对；还要额外的内存和显存 |
| 直接拿现成的双臂任务、示范数据和评测脚本做研究 | RoboTwin 2.0 | 50 个任务、示范和评测都有；主分支基于 SAPIEN，不依赖 Isaac | 机器人是它自带的 5 种本体；和 Isaac 生态不通用 |
| 手里已有策略，想在更严格的、分维度的、含真机的协议下评测 | RoboDojo（经 XPolicyLab 接入） | 评测任务、协议、榜单齐全 | 固定在 Isaac Sim 5.1 与 Isaac Lab 2.3；不训练 |
| 想让同一个策略同时跑多个基准 | XPolicyLab | 一份适配器接多个环境 | 要按它的格式包装策略 |
| 想用一个在 CPU 上就能跑的轻量物理引擎做小实验，或读懂建在 MuJoCo 上的项目 | MuJoCo | 官方 Python 包自带库，不需要 GPU | 第 5 周的两条路径都不用它；动手要 `pip install`，需要先授权 |
| 做 3D 资产、转格式、渲染合成图片 | Blender（不是仿真器） | 能导出 USD、glTF、OBJ 等 | 没有面向机器人的接口 |
| 让 agent 帮你操作这些工具 | 第 8 节 | 官方给了哪些入口 | 都等于让 agent 在你的机器上执行代码 |
| 现在没有合适的 GPU，也不想装大软件 | 本章的零安装路径（第 9 节） | 读文档、读源码、跑小脚本 | 不能声称跑过仿真器，见第 9 节 |

**一个迁移成本的推断**：如果想把杯子任务从 RoboTwin 搬到 Isaac Lab，机器人要先从 URDF 转成 USD，任务要重新写成 manager 式或 direct 式环境（观测、奖励、终止），成功判定的检查频率也会变。RoboTwin 里写好的 `place_empty_cup` 不能直接拿过去用。这是读代码后的推断，没有实际迁移过。

**第 5 周怎么选**：路线图要求“RoboTwin 小任务**或** Isaac Sim 抓取放置，只选一个”。这个选择取决于硬件和安装授权，等第 7 节的环境确认后再定。

---

## 7. 版本与环境记录

### 7.1 版本地图（2026-10-14 起核对；MuJoCo、Blender 为 2026-10-15）

平台版本变化很快：**这一节所有数字，使用前都要回到官方页面确认。**

| 项目 | 状态 | 说明 |
|---|---|---|
| Isaac Sim | 6.2.0（GitHub 发布 2026-10-14，GitHub 的时间是 UTC）；此前 6.1.0（2026-09-10）、6.0.1（2026-06-22）、6.0.0（2026-06-04）；7.0.0a1 为预发布 | 官方文档站的版本选择器里 6.2.0 是推荐版本；6.1 已不是最新 |
| Isaac Lab | 最新的正式标签是 v3.0.0-EA（2026-09-16，抢先体验版，对应 Isaac Sim 6.1）；默认分支 `develop` 和 `release/3.0.0` 对应 Isaac Sim 6.2，README 标 Python 3.12；`main` 分支和 v2.3.X 对应 Isaac Sim 4.5 / 5.0 / 5.1 | 选 Isaac Lab 版本就是选 Isaac Sim 版本 |
| RoboDojo | Isaac Sim 5.1 + Isaac Lab 2.3，README 标 Python 3.11；官网安装文档建议 Linux（Ubuntu 22.04）、驱动 570 或 580、CUDA 12.8 | 要用 RoboDojo，就不要装最新的 Isaac Sim 6.x |
| RoboTwin 2.0 | 主分支 commit ea8b211（2026-09-24）；依赖 `sapien==3.0.0b1`、`torch==2.4.1` | 第 1、2 周读过的代码（commit ea8b211）至今没有变化 |
| XPolicyLab | README 称 63 个策略；论文 arXiv:2608.09892 摘要写 42 个 | RoboDojo 的 README 写的是“40 多个”，数字随时间在更新，以 XPolicyLab 自己的 README 为准 |
| MuJoCo | 3.16.0（2026-10-14 发布），近几个月约每 1–5 周一版 | `pip install mujoco` 要求 Python 3.10 以上 |
| Blender | 5.2.2 LTS（2026-09-15） | `pip install bpy`（5.2.2）只支持 Python 3.13；官方 MCP 要求 Blender 5.1 以上 |

**由此得出一条实用规则**：先决定要跑哪个基准，再倒推 Isaac Sim 和 Isaac Lab 的版本；不要先装最新版。Python 版本也不同（Isaac Lab 3.0 标 3.12，RoboDojo 标 3.11），要用各自独立的虚拟环境。

### 7.2 官方对 Isaac Sim 的硬件要求

下表来自最新版官方“Requirements”页（x86_64）：

| | 最低 | 推荐（Good） | 理想（Ideal） |
|---|---|---|---|
| 操作系统 | Ubuntu 22.04 / 24.04，或 Windows 11 | 同左 | 同左 |
| CPU 核数 | 4 | 8 | 16 |
| 内存 | 32 GB | 64 GB | 64 GB |
| 存储 | 50 GB SSD | 500 GB SSD | 1 TB NVMe SSD |
| 显卡 | GeForce RTX 4080 | GeForce RTX 5080 | RTX PRO 6000 Blackwell |
| 显存 | 16 GB | 16 GB | 48 GB |
| 驱动 | Linux 595.58.03 / Windows 595.97 | 同左 | 同左 |

官方还写了几条：Ubuntu 22.04 的支持已被标记为弃用，将在以后的版本移除；没有 RT Core 的显卡（A100、H100）不支持；显存低于 16 GB 可能跑不动复杂场景；Isaac Lab 训练需要额外的内存和显存；容器只支持 Linux；需要联网获取资产。官方表格里**没有列出 WSL2**。容器文档里有一处写明“Windows 主机（含 WSL）不支持”，但它说的只是 Docker Compose 网页查看器这一种部署方式，不是整个 Isaac Sim；Isaac Sim 整体能不能在 WSL2 上用，没有读到明确声明。安装后可以运行官方的“兼容性检查器”轻量应用来检查本机是否满足要求。

**默认缓存位置**：在 Windows 上，Isaac Sim 6.2 的着色器缓存和扩展数据默认写在 `%LOCALAPPDATA%\ov`（启动日志写明着色器缓存上限 4000 MB），不在安装目录里。系统盘空间紧张的话，装之前就要想好怎么处理：官方页面没有给出修改这个位置的说明，可行的做法是关闭应用后把整个目录移到别的盘，并在原位置建一个目录联接。这是作者在安装过程中从启动日志里观察到的，不是官方文档的说明。

RoboDojo 官网的安装文档（针对 Isaac Sim 5.1）另给出：显存 16 GB 以上，内存 32 GB 以上，用 Docker 时要预留至少 300 GB，导出深度数据约 4.5 TB（可选）。

### 7.3 自查你的机器

在终端运行下面四条，记在“你的机器”一列，再和上表对照：

```bash
nvidia-smi
free -g
df -h
cat /etc/os-release
```

WSL 用户提示：`nvidia-smi` 可能不在 PATH 里，可以试 `/usr/lib/wsl/lib/nvidia-smi`。

| 项目 | 官方最低（Isaac Sim 6.2 文档） | 你的机器 | 满足？ |
|---|---|---|---|
| 操作系统 | Ubuntu 22.04 / 24.04，或 Windows 11 | | |
| 内存 | 32 GB | | |
| 显卡 | RTX 4080 | | |
| 显存 | 16 GB | | |
| 驱动 | Linux 595.58.03 / Windows 595.97 | | |
| 存储 | 50 GB SSD | | |

本手册只给出官方要求和自查方法，不记录作者的本机配置。**到目前为止：Isaac Sim 6.2.0 已在作者的开发环境（Windows 11）安装，官方兼容性检查器和完整应用都已成功启动（首次启动约 13.5 分钟，其中包含着色器和扩展预热）；没有用它跑过教程或实验；没有安装或运行过 Isaac Lab、RoboTwin 或 RoboDojo。**

---

## 8. Agent 如何使用这些工具

现在更常见的做法，是让 coding agent（Claude Code、Codex CLI 这类能读文档、写代码、跑命令的 AI 程序）替你去操作仿真工具。agent 够到这些工具，大致有三条路（作者的归纳）：**写 Python 脚本并运行**、**在终端敲命令**、**通过 MCP 连接服务**。官方没有说哪一种更好，各取所需。下表是各工具官方实际提供的入口（“没找到”只表示作者没在官方文档和仓库里搜到）：

| 工具 | 写代码 | 敲命令 | MCP | 官方给 agent 的说明 |
|---|---|---|---|---|
| Isaac Sim 6.2 | standalone Python 脚本，可无头运行 | `python.bat`（Linux 是 `python.sh`）运行脚本；`isaac-sim.sh --no-window` 无窗口启动 | 官方 MCP，只查文档 | 官方 Agent Skills（`v6.2.0` 标签下 44 个技能）、`AGENTS.md` |
| Isaac Lab（`develop` 分支） | Python 里的 `train`、`play` 函数 | `uv run isaaclab train` | 没找到 | 17 个面向用户的 skills |
| MuJoCo | `pip install mujoco` | `python -m mujoco.viewer`、`render` 等 | 官方没找到 | 没找到 |
| Blender 5.2 | `bpy`（`pip install bpy`，只支持 Python 3.13） | `blender -b -P 脚本` | 官方：Blender Lab 的 MCP | 未查 |
| RoboTwin | Python 项目 | `scripts/eval_policy.sh`（加 `--dry-run` 只检查计划、不启动） | 没找到 | 没找到 |
| LeRobot | Python 库 | 21 个 `lerobot-*` 命令 | 没找到 | `AGENT_GUIDE.md` |

三件事要留心：

1. **Isaac Sim 的官方 MCP 只查文档，不能操作仿真器。** 能让 agent 操作正在运行的 Isaac Sim 的，是官方的 Python Server 扩展：它在本机开一个套接字，收到 Python 代码就执行；默认只监听本机（127.0.0.1:8226），认证默认是关的。另一条路是 agent 自己写脚本再运行。
2. **这些入口本质上都是“让 agent 在你的机器上执行代码”。** 官方自己也这么提醒：Isaac Sim 的 skills 页说，工具白名单管不住仿真器进程里跑的 Python，真正的边界是操作系统的沙箱；Blender 官方 MCP 页说，它会在没有任何防护的情况下执行 LLM 生成的代码，建议在虚拟机里用。运行之前，先看清它要执行什么、在哪里执行。
3. **安装软件、接受许可协议，要你本人确认。** 这是本仓库的规则（`AGENTS.md`）；NVIDIA 官方的安装 skill 也要求先问你再动手，只是没有本仓库这么严。

---

## 9. 微实践

A、B、C 不用安装任何东西（需要 Python 3 和浏览器）；D、E 是可选项，E 要先装东西，需要你授权。

### A. 预测再运行：时间是怎么被切开的（约 15 分钟）

先在纸上回答，再运行：

1. 步长从 1/60 改成 1/1000，球落地时刻变不变？钻进地面的深度变多少倍？
2. 物理每秒 250 步、渲染每秒 30 帧，每帧里有几个物理步？是否均匀？
3. 厚 1 厘米的薄板、高 5 厘米的小球、40 米/秒的速度，要让“只看整点”的检测每次都能发现碰撞，步长最大是多少？

```bash
python3 -I experiments/w03_sim_loop_minimal.py --drop
python3 -I experiments/w03_sim_loop_minimal.py --clocks
python3 -I experiments/w03_sim_loop_minimal.py --tunnel
```

### B. 读文件、再弄坏它：URDF（约 15 分钟）

1. 打开 [`two_link_arm.urdf`](../../experiments/assets/two_link_arm.urdf)，数一数有几个连杆、几个关节、自由度几个。为什么固定关节不算自由度？
2. 运行解析脚本，对照第 2 周 4.1 节的数字。
3. **破坏实验**：把 `elbow` 关节的 `origin` 里的 0.30 改成 0.40（建议先复制一份再改）。关节取 (90°, −90°)，**先预测**手的位置，再运行。
4. 如果把 `--q shoulder=90` 里的 90 当成弧度，会发生什么？（脚本只做数学，不检查关节限位；这份 URDF 的肩关节限位是 ±π。）

```bash
python3 -I experiments/w03_sim_loop_minimal.py --urdf experiments/assets/two_link_arm.urdf --q shoulder=90 elbow=-90
```

### C. 只读代码：找到 decimation 循环（约 20 分钟）

打开 Isaac Lab 开发分支（对应 Isaac Sim 6.2）的 [`manager_based_rl_env.py`](https://github.com/isaac-sim/IsaacLab/blob/06f2d42/source/isaaclab/isaaclab/envs/manager_based_rl_env.py#L177-L284)（commit 06f2d42，`step` 函数在第 177–284 行），回答：

1. 哪一行是物理小步的循环？循环了几次？（第 217–218 行有个 `steps_per_call`：它是“物理引擎自己处理 decimation”时的写法，总的物理小步数仍是 `decimation`，先不用管它。）
2. 终止判定在循环里还是循环外？
3. 一个环境结束后，是在哪里重置的？返回的观测是重置前还是重置后的？
4. 回到第 2 周的 `take_action`（[commit ea8b211](https://github.com/RoboTwin-Platform/RoboTwin/blob/ea8b211/envs/_base_task.py#L1552)），把 4.4 节表里“物理小步有几个”和“谁判定成功”两行用自己的话再写一遍。

### D. 可选：Isaac Sim 的刚体落体教程（约 30 分钟阅读；**不要求运行**）

读官方 [Physics Simulation Fundamentals](https://docs.isaacsim.omniverse.nvidia.com/latest/physics/simulation_fundamentals.html) 的“Rigid Body”“Colliders”两节，对应 2.4、2.5 节的内容；再读 [Hello World](https://docs.isaacsim.omniverse.nvidia.com/latest/core_api_tutorials/tutorial_core_hello_world.html)，看它用哪几行代码创建了一个会下落的方块。教程需要 Isaac Sim 的图形界面才能照做，所以要先满足 7.2 节的官方要求。**这是可选项，不影响本周验收。**

### E. 可选：在真实引擎里对照 2.1 的落体（需要你先授权安装）

1. 在独立的虚拟环境里 `pip install mujoco`（Python 3.10 以上）。
2. 照 MuJoCo 官方文档 [Overview](https://mujoco.readthedocs.io/en/stable/overview.html) 里的最小例子（一个地面、一个带自由关节的方块），用[官方 Python 绑定](https://mujoco.readthedocs.io/en/stable/python.html)加载，循环调用 `mujoco.mj_step`，记录时间和方块高度。
3. **先预测再运行**：(a) 落地时刻和 2.1 节的 0.4515 秒比，差多少？差别来自哪里？(b) 方块停住以后，会不会陷进地面一点点？(c) 把 `m.opt.timestep` 从默认的 0.002 改成 0.02，会发生什么？
4. 记录轨迹时要写 `.copy()`，否则列表里全是同一块内存的最终值（官方文档的提醒）。

---

## 10. 常见误区

- **“Isaac Sim、Isaac Lab、RoboTwin、RoboDojo 是四个同类对手，选一个。”** 它们在不同的层，大多是叠着用的。只有同一行（Isaac Sim 与 SAPIEN；RoboTwin 与 RoboDojo）才是“同类二选一”的关系，而且连这种二选一，也各有依赖和代价，不是随时能换。
- **“Isaac Lab 是另一个仿真器。”** 它建在 Isaac Sim 上，负责把仿真包成可训练的环境。
- **“RoboDojo 能训练我的策略。”** 本次发布只做评测。
- **“仿真器就是渲染器，画面好看就是物理准确。”** 渲染和物理是两件事；碰撞用的是碰撞体，不是你看到的形状。
- **“步长越小越好。”** 小步长能缓解穿透和抖动，代价是每秒要算更多步。引擎通常还提供连续碰撞检测这类办法。
- **“URDF 转成 USD，格式变一下而已。”** 导入后还要检查碰撞体、基座是否固定、驱动增益和单位。
- **“同一个‘一步’在各平台是一回事。”** RoboTwin 的一步是一个动作，Isaac Lab 的一步是固定数量的物理小步；成功检查的频率也不同。
- **“不同平台的成功率可以直接比。”** 任务、步数上限、检查频率、评测协议都可能不同，不能直接比较。
- **“装最新版最好。”** 基准往往固定在旧版本（RoboDojo 在 Isaac Sim 5.1），Isaac Lab 的版本又和 Isaac Sim 严格配对。
- **“官方文档能装，我的机器就能跑。”** 先对照硬件要求表。官方表格里没有列出 WSL2。
- **“Blender 有刚体物理，所以能拿来训练机器人。”** Blender 的物理为动画和特效服务，没有面向机器人的接口。它在具身流程里多半用来做资产、转格式、渲染合成图。
- **“MuJoCo 文档里的 CCD 就是连续碰撞检测。”** 在 MuJoCo 里，CCD 是凸体碰撞检测；同一个缩写，先看展开。
- **“Isaac Sim 有官方 MCP，所以 agent 能用它操作仿真器。”** 官方 MCP 只做文档检索；操作运行中的仿真器靠 Python Server，或者 agent 自己写的脚本。

---

## 11. 自测题

1. 把下面五个名字归到图 8 的层里，并说出各自建在谁之上：PhysX、Isaac Sim、Isaac Lab、RoboDojo、XPolicyLab。
2. 你有一个新训练好的 VLA 策略，想看它在“记忆、长时程”这类维度上的表现。应该怎样把它接到 RoboDojo 上？RoboDojo 能不能继续训练这个策略？
3. Isaac Lab 里 `decimation = 8`，物理步长 1/240 秒。策略每秒做几次决策？一次决策对应多少毫秒的物理时间？和 RoboTwin 的 1/250 秒步长相比，两边“一个动作”的含义有什么不同？
4. 厚 1 厘米的薄板，直径 5 厘米的小球，以 40 米/秒的速度落下，步长 1/60 秒。算出单步位移，估计“只看整点”检测发现碰撞的大致概率，并说出两种改进办法。
5. 用自己的话说明 URDF 和 USD 的区别。把 URDF 导入 Isaac Sim 以后，你至少还要检查哪三件事？如果一个关节限位 `2.18` 本来是弧度，被一个按度读取的字段读到，会发生什么？
6. **迁移题**：假设你只有一台没有独立显卡的笔记本，不能安装 Isaac Sim。请设计一条能完成本周验收的“最小替代路径”，并说明哪些话不能说。
7. **串联题**：用杯子任务，从“策略输出 14 个数”开始，到“任务被判成功”结束，把本周和第 2 周学过的角色按先后串起来：策略、XPolicyLab 适配器、环境的 `step`、控制器、物理引擎、成功判定。注意区分“依赖关系”和“运行时顺序”。
8. MuJoCo 在图 8 里为什么是一格跨两行？它文档里的 CCD 和 Isaac Sim 教程里的 CCD 是一回事吗？朋友说“Blender 有刚体物理，能拿来训练机器人”，你怎么回答？
9. 你想让 agent 在 Isaac Sim 里运行一段 Python。官方 MCP 能做这件事吗？有哪两种办法？各自要留心什么？

---

## 12. 参考答案

1. 物理引擎：**PhysX**，是最底层，被 Isaac Sim 和 SAPIEN 用到。仿真器：**Isaac Sim**，建在 Omniverse Kit、USD、RTX 和 PhysX（或 Newton）之上。学习框架：**Isaac Lab**，建在 Isaac Sim 上（只有不依赖 Kit 的 Newton 工作流可以不用）。任务集 / 基准：**RoboDojo**，仿真部分建在 Isaac Sim 5.1 和 Isaac Lab 上。策略接口：**XPolicyLab**，站在策略和评测环境之间，不依赖某个仿真器。
2. 通过 **XPolicyLab**：按它的约定给策略写适配器（README 里，每个策略目录需要提供 `eval.sh` 和 `deploy.yml`），策略作为服务运行，RoboDojo 的客户端去连接并跑评测。RoboDojo 本次发布是 eval-only，**不负责训练**；继续训练要用你自己的训练代码，或者别的框架（比如 Isaac Lab 加某个训练库）。
3. 每个物理步 1/240 秒，8 步合起来 8/240 = 1/30 秒，所以**每秒 30 次决策**，一次决策对应约 **33.3 毫秒**。RoboTwin 的物理步长 1/250 秒，但它的“一个动作”不是固定步数：要展开成一串中间目标点，每个点一个物理步，个数随路径而定，某只手臂规划失败时该臂固定 50。所以 Isaac Lab 的一步时长是固定的，RoboTwin 的一步时长随动作变化。
4. 单步位移 = 40 × 1/60 ≈ **0.67 米**。检测窗口宽 = 球高 + 板厚 = 0.05 + 0.01 = 0.06 米。只看整点的发现概率约 0.06 ÷ 0.67 ≈ **9%**。改进办法：（a）缩小步长，让单步位移小于窗口宽，也就是步长小于 0.06 ÷ 40 = 1.5 毫秒，约每秒 667 步以上；（b）打开连续碰撞检测，也就是扫掠检测。后一种不依赖步长。注意这条估算只对本章的玩具模型成立。
5. URDF 是 ROS 的机器人描述 XML，只描述一台机器人，只能表示树结构，角度用弧度；USD 描述整个 3D 场景，可以分层叠加覆盖，物理信息通过 schema 附加到节点上，Isaac Sim 的关节限位教程提醒用度。导入后至少检查：**碰撞体**（是否缺失、近似方式对不对）、**基座**（固定还是可移动）、**驱动增益**（刚度和阻尼），还有**单位**。把弧度的 2.18 当度读，就是 2.18°（0.038 弧度），关节几乎不动，限位也会被理解成一个非常小的范围。
6. 最小替代路径：读官方文档（Physics Simulation Fundamentals、URDF 导入器、Isaac Lab 任务工作流）；读 `step` 与 `take_action` 的源码并填 4.4 节的表；运行本章脚本；用 URDF 解析脚本核对运动学。**可以说**：理解了平台分层、`step` 的结构、离散时间带来的现象。**不能说**：跑过 Isaac Sim、Isaac Lab、RoboTwin 或 RoboDojo；复现过任何仿真结果；本章的玩具模型“证明”了某个引擎的行为。这也是路线图里“允许的最小替代路径”的边界。
7. 依赖关系和运行时顺序是两回事。**依赖**（图 8）：策略和基准都通过 XPolicyLab 连接；基准建在仿真器上；物理引擎在最底。**运行时顺序**：基准的评测客户端从环境得到观测 → 经 XPolicyLab 的服务交给策略 → 策略输出 14 个数 → 回到环境的 `step`（或 `take_action`）→ 规划与时间表 → 每个物理小步里控制器算出力矩 → 物理引擎推进 → 检查成功。成功判定属于环境一侧，不在策略里。
8. MuJoCo 官方自称物理引擎，却自带模型格式、查看器、传感器和渲染，可单独当轻量仿真器用，所以跨“物理引擎”和“仿真器”两行。CCD 不是一回事：MuJoCo 里是凸体碰撞检测，Isaac Sim 教程里是连续碰撞检测。Blender 不行：它的物理为动画和特效服务，没有面向机器人的接口；它在具身资料里多半用来做资产、转格式、渲染合成图。
9. 官方 MCP 不能，它只查文档。两种办法：agent 自己写 standalone 脚本再运行；或用官方的 Python Server，把代码经本机套接字发给运行中的 Isaac Sim。要留心：两者都等于让 agent 在你的机器上执行代码，官方说工具白名单管不住仿真器进程里的 Python，真正的边界是操作系统的沙箱；Python Server 默认只监听本机、认证默认关，不要改成对外监听。

**微实践参考答案**（先自己做，再看）：

- A1：落地时刻几乎不变（这个例子里差在 2 毫秒以内）；钻进地面的深度随步长变小而变小，这个例子里缩小到约 1/7（0.030 → 0.0043 米），而步长缩小了 16.7 倍，所以不是严格的比例。A2：不均匀，是 8, 8, 9 循环。A3：窗口宽 0.06 米，速度 40 米/秒，步长要小于 1.5 毫秒。
- B1：4 个连杆（base、link1、link2、hand），3 个关节，自由度 2：固定关节不让任何东西动。B3：`elbow` 变成 0.40 后，(90°, −90°) 时手在 (0.25, 0.40)，因为第一节手臂变成了 0.40 米。B4：90 当成弧度就是约 5156°，绕了十四圈多；脚本不检查限位，真实仿真器遇到超出限位的目标会怎样，取决于软件，本章没有测。
- C：Agent 读源码的答案（commit 06f2d42）：（1）第 218 行 `for _ in range(self.cfg.decimation // steps_per_call)`，循环内第 222 行调用 `sim.step(render=False)`，通常循环 `decimation` 次；（2）终止判定在循环**外**（第 234 行），一个策略步只算一次；（3）同样在循环外，从第 245 行起找出需要重置的子环境并调用 `_reset_idx`，最后一步才计算观测，所以返回的观测是在重置**之后**算的；（4）见 4.4 节表。
- E（按官方文档和公式推导，作者没有运行）：(a) 官方最小例子里方块中心在 1 米高，高度方向的半尺寸是 0.3 米，所以底面离地 0.7 米，自由落体约 0.378 秒（公式 √(2h/g)，g 取 9.81），不是 2.1 节 1 米的 0.4515 秒；实际读数还会受软接触和步长影响一点。(b) 会陷进去一点点：MuJoCo 的软接触故意允许轻微穿入，不是 bug。(c) 官方文档写“步长太大，模拟会变得不稳定”。

---

## 13. 参考资料、当前局限、下周关联

**参考资料**（完整列表与核验日期见 [resources.md](../resources.md)）

- Isaac Sim 官方文档：[Requirements](https://docs.isaacsim.omniverse.nvidia.com/latest/installation/requirements.html)、[Physics Simulation Fundamentals](https://docs.isaacsim.omniverse.nvidia.com/latest/physics/simulation_fundamentals.html)（时间线、刚体、碰撞体、连续碰撞检测、关节、USD 单位）、[Hello World](https://docs.isaacsim.omniverse.nvidia.com/latest/core_api_tutorials/tutorial_core_hello_world.html)、[URDF 导入器](https://docs.isaacsim.omniverse.nvidia.com/latest/importer_exporter/ext_isaacsim_asset_importer_urdf.html)；GitHub 发布页（6.2.0 的发布日期）
- Isaac Lab：[官方文档](https://isaac-sim.github.io/IsaacLab/main/index.html)的[任务工作流](https://isaac-sim.github.io/IsaacLab/main/source/overview/core-concepts/task_workflows.html)；源码 `manager_based_rl_env.py` 的 `step` 和 `manager_based_env_cfg.py` 的 `decimation`（develop 分支 commit 06f2d42）；README 里的版本对应表
- ROS：[URDF 规范](https://wiki.ros.org/urdf/XML/model)（只能表示树结构、刚体连杆）与 [joint 元素](https://wiki.ros.org/urdf/XML/joint)（关节类型、弧度）
- OpenUSD：[Introduction to USD](https://openusd.org/release/intro.html)（场景描述、分层与覆盖、schema）
- PhysX：[Simulation 文档](https://nvidia-omniverse.github.io/PhysX/physx/5.5.1/docs/Simulation.html)（`simulate(dt)`、固定步长与子步）
- RoboTwin 2.0 官方代码（commit ea8b211）：`envs/_base_task.py`（`take_action`、`_update_render`）、`envs/robot/robot.py`（URDF 加载器）、`scripts/requirements.txt`（依赖）；论文 [arXiv:2506.18088](https://arxiv.org/abs/2506.18088)
- RoboDojo：[README](https://github.com/RoboDojo-Benchmark/RoboDojo)、[官网安装文档](https://robodojo-benchmark.com/doc/usage/install-and-download/)；XPolicyLab：[README](https://github.com/XPolicyLab/XPolicyLab)、论文 [arXiv:2608.09892](https://arxiv.org/abs/2608.09892)
- SAPIEN 文档：默认 PhysX 5、PD 关节驱动（第 2 周已核对）
- MuJoCo：[Overview](https://mujoco.readthedocs.io/en/stable/overview.html)、[Computation](https://mujoco.readthedocs.io/en/stable/computation/index.html)（积分器、软接触、碰撞）、[XML Reference](https://mujoco.readthedocs.io/en/stable/XMLreference.html)（`timestep`、`compiler/angle`）、[Python 绑定](https://mujoco.readthedocs.io/en/stable/python.html)、[GitHub Releases](https://github.com/google-deepmind/mujoco/releases)；[MuJoCo Warp](https://mujoco.readthedocs.io/en/stable/mjwarp/index.html)、[Newton](https://github.com/newton-physics/newton)、[Playground](https://github.com/google-deepmind/mujoco_playground)
- Blender：[下载页](https://www.blender.org/download/)、手册的[物理总览](https://docs.blender.org/manual/en/latest/physics/introduction.html)与[刚体](https://docs.blender.org/manual/en/latest/physics/rigid_body/introduction.html)、[命令行参数](https://docs.blender.org/manual/en/latest/advanced/command_line/arguments.html)、[作为 Python 模块使用](https://docs.blender.org/api/current/info_advanced_blender_as_bpy.html)、官方 [Blender Lab MCP](https://www.blender.org/lab/mcp-server/)；第三方：[BlenderProc](https://github.com/DLR-RM/BlenderProc)
- Agent 的官方入口：Isaac Sim 的 [Agent Skills](https://docs.isaacsim.omniverse.nvidia.com/latest/development_tools/agent_skills.html)、[Isaac Sim MCP Server](https://docs.isaacsim.omniverse.nvidia.com/latest/development_tools/isaac_sim_mcp.html)、[Python Server](https://docs.isaacsim.omniverse.nvidia.com/latest/development_tools/python_server.html)、[Standalone Python](https://docs.isaacsim.omniverse.nvidia.com/latest/python_scripting/manual_standalone_python.html)；Isaac Lab 的 [skills/README.md](https://github.com/isaac-sim/IsaacLab/blob/develop/skills/README.md)（`develop` 分支）；RoboTwin 的 [README](https://github.com/RoboTwin-Platform/RoboTwin/blob/ea8b211/README.md)（commit ea8b211）；LeRobot 的 [AGENT_GUIDE.md](https://github.com/huggingface/lerobot/blob/main/AGENT_GUIDE.md)

**当前局限**

- **没有用任何仿真器或基准跑过实验。** 本章关于 Isaac Sim、Isaac Lab、RoboTwin、RoboDojo 的说法，全部来自读文档、读源码和读 README；Isaac Sim 6.2.0 已安装并成功启动，但本章没有用它跑过教程或实验。
- Isaac Lab 的源码只读了开发分支（对应 Isaac Sim 6.2，commit 06f2d42）。RoboDojo 用的 2.3 版结构应当相近，但行号不同，本章没有读 2.3 的源码。
- 第 2、3、9 节的数字来自纯 Python 玩具模型，它不是 PhysX，也不是 SAPIEN 或 Isaac Sim；它只说明“时间被切成一步一步”这件事本身会带来什么，不说明任何引擎的具体行为。
- 本章没有测试 RoboTwin 或 Isaac Sim 里是否发生过穿透、杯子的真实碰撞体是什么、aloha-agilex 的 URDF 长什么样（资产不在仓库里）。
- Newton（Isaac Sim 文档列出的另一个物理后端）本章只读了 README 里的定位和 MuJoCo Warp 文档里的相关说明，没读它的文档站；RoboTwin 的 IsaacLab-Arena 分支、RoboDojo 引用的 IsaacLab-Arena 与 MagicSim 也没有读。
- MuJoCo、Blender 和第 8 节只读了官方文档与仓库，没有运行；BlenderProc 等第三方项目没读代码；Genesis、ManiSkill 等其他仿真器没有覆盖。ROS 官方有没有 MCP、官方 skills 在 Windows 加 WSL 的 Claude Code 里能不能被发现，都没有核实；作者也没找到 MuJoCo 的一手使用比例统计，所以不写“最常用”。
- RoboDojo 的排行榜数字、真机本体的细节没有核对，不引用。XPolicyLab 的论文只读了摘要。
- Isaac Sim 的许可证条款没有逐条核对；Isaac Lab 的 README 提到 Isaac Sim 含有专有许可的组件。
- “选型表”和“迁移成本”是读文档和代码后的个人归纳，没有实际迁移过。
- 平台版本在 2026-10-14 当天还在变化（Isaac Sim 6.2.0 当天发布），引用前要重新确认。

**下周关联**

第 4 周讲“策略怎样获得能力”：示范数据怎么存、训练集和策略怎么区分、行为克隆和强化学习在系统里的位置。本周的 XPolicyLab 会再次出现：它规定了统一的观测、动作和轨迹格式，正好可以拿来对照第 1、2 周分析过的 `lerobot/robotwin_unified` 数据。第 4 周备课时，还要核对“行为克隆的误差累积”的原始论文。第 5 周的“只选一个”闭环复现（RoboTwin 小任务，或 Isaac Sim 抓取放置），取决于第 7 节里的硬件与安装授权。
