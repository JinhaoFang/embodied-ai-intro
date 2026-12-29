# 第 5 章运行记录：Franka 抓取放置

> 执行者：Agent，2026-10-16。学习者未复核。本页支持[第 5 章的系统案例](../chapters/ch05.md)和[附录 B 的操作与复现](../chapters/appendix-b.md)；日志和运行结果未随教学结构修订改变。
>
> 2026-10-18 起章节改称“第 N 章”，脚本随之改名（运行时的文件名是 `w05_pick_place_variants.py`），代码未变，只改了文件头注释；日志前缀仍是 `[w05]`。下文命令已换成新文件名。

## 环境与命令

| 项目 | 内容 |
|---|---|
| 仿真器 | Isaac Sim 6.2.0，官方 Windows 独立安装包（standalone），用安装目录里的 `python.bat` 运行 |
| 原始示例 | 安装目录内 `standalone_examples/api/isaacsim.robot_motion.examples/manipulation/pick_place.py`，加 `--test --headless` 运行，输出 `PASS: franka pick/place completed with a settled placement.` |
| 改写脚本 | [`experiments/ch05_pick_place_variants.py`](../../experiments/ch05_pick_place_variants.py)：只保留 Franka；控制器、主循环和三道检查与原示例相同，不加开关时阈值也相同；加了命令行开关和逐阶段记录 |
| 物理 | 脚本固定 `device="cpu"`（物理在 CPU 上算），步长默认 1/60 秒 |
| 随机性 | 脚本里没有随机数；方块位置、目标位置都是写死的坐标 |
| 机器人资产 | Franka 默认从 NVIDIA 官方在线资产库加载（路径带版本号 6.2），首次加载未缓存的资产时需要联网；也可以配置离线资产包 |

命令格式（Windows 命令行，在 Isaac Sim 安装目录下）：

```bat
python.bat <仓库路径>\experiments\ch05_pick_place_variants.py --headless --test [开关]
```

每次运行从启动到退出约 30–50 秒（模块和着色器缓存已建好之后；第一次启动要久得多）。

## 结果一览

| 运行 | 开关 | 结果 | 拦下它的是 | 关键数字 |
|---|---|---|---|---|
| default-a | 无 | 成功 | — | 第 547 步控制器完成；第 577 步放稳 |
| default-b | 无（重跑一次） | 成功 | — | 两次脚本输出的 `[w05]` 行逐字相同 |
| nudge | `--nudge 0 0.08` | 失败 | 关 2（举高） | 8 个阶段全部完成（第 555 步），方块最高只有 0.025 m |
| far | `--pick 0.95 0 0.025` | 失败 | 关 1（控制器超时） | 第一个阶段 APPROACH_PICK 5 秒超时，位置误差 0.096 m |
| air | `--place 0.45 0.35 0.30` | 失败 | 关 3（放稳） | 控制器完成、举高通过；松手后方块落到地面 (0.435, 0.323, 0.025) |
| nudge2 | `--nudge 0 0.02` | 成功 | — | 下降阶段 105 圈（默认 56）。合爪前后方块中心的 y 从 0.015 m 变为 0.001 m，初值为 0.020 m |
| nudge4 | `--nudge 0 0.04` | 失败 | 关 1（控制器超时） | DESCEND_PICK 5 秒超时，位置误差 0.0399 m；截图显示手指压在方块上 |
| dt20 | `--physics-dt 0.05` | 失败 | 关 1（控制器超时） | **不是有效的步长实验**：仿真器时钟每圈只走约 0.017 秒，而脚本按 0.05 秒给控制器计时；运送途中方块掉落，RELEASE 阶段 2 秒超时 |
| tight | `--settle-xy 0.002` | 失败 | 关 3（放稳） | 动作与 default 逐行相同；方块离目标约 5–6 mm，超过收紧后的 2 mm 阈值 |
| gui | `--test --hold`（去掉 `--headless`，带窗口） | 成功 | — | 阶段时间线、三道关和每 100 圈的仿真器时钟与 default 逐行相同；判分后窗口保持打开，用窗口的关闭操作关掉后脚本以退出码 0 结束 |
| schemas | 无（加了开局打印物理属性的脚本版本） | 成功 | — | `/World/Cube` 挂有刚体与碰撞体（`PhysicsRigidBodyAPI`、`PhysicsCollisionAPI` 等）；`/World/PlaceTarget` 为空；阶段时间线与 default 相同。另用同版本加 `--nudge 0 0.08` 并经 `findstr` 筛选运行一次，结果与 nudge 逐行相同 |

## 逐次记录

以下摘录脚本的 `[w05]` 配置、阶段切换与判分行。阶段名右侧是刚进入的阶段。`t` 是脚本累加的时间，核对物理推进要另看 `simulator clock`。官方示例成功时打印 `PASS`，改写脚本打印 `RESULT SUCCESS`。

### default-a（default-b 与之逐字相同）

```
[w05] config pick=(0.450, 0.000, 0.025) place=(0.450, 0.350, 0.025) nudge=None physics_dt=0.016667
[w05] step=201 t=3.350 phase APPROACH_PICK -> DESCEND_PICK; cube=(0.450, 0.000, 0.025)
[w05] step=257 t=4.283 phase DESCEND_PICK -> GRASP; cube=(0.450, 0.000, 0.025)
[w05] step=270 t=4.500 phase GRASP -> LIFT; cube=(0.451, -0.000, 0.025)
[w05] step=333 t=5.550 phase LIFT -> APPROACH_PLACE; cube=(0.462, -0.001, 0.309)
[w05] step=407 t=6.783 phase APPROACH_PLACE -> DESCEND_PLACE; cube=(0.447, 0.353, 0.211)
[w05] step=461 t=7.683 phase DESCEND_PLACE -> RELEASE; cube=(0.446, 0.346, 0.025)
[w05] step=486 t=8.100 phase RELEASE -> RETREAT; cube=(0.446, 0.346, 0.025)
[w05] step=547 t=9.117 phase RETREAT -> DONE; cube=(0.446, 0.346, 0.025)
[w05] step=547 t=9.117 gate 1 passed: controller reports DONE
[w05] step=547 t=9.117 gate 2 passed: cube max height 0.310 m
[w05] step=577 t=9.617 gate 3 passed: settled 30 consecutive steps at (0.446, 0.346, 0.025)
[w05] RESULT SUCCESS
```

### nudge：控制器 reset 之后，把方块沿 y 方向挪 8 cm

```
[w05] config pick=(0.450, 0.000, 0.025) place=(0.450, 0.350, 0.025) nudge=[0.0, 0.08] physics_dt=0.016667
[w05] step=0 cube teleported to (0.450, 0.080, 0.025) after reset
[w05] step=201 t=3.350 phase APPROACH_PICK -> DESCEND_PICK; cube=(0.450, 0.080, 0.025)
[w05] step=257 t=4.283 phase DESCEND_PICK -> GRASP; cube=(0.451, 0.085, 0.025)
[w05] step=270 t=4.500 phase GRASP -> LIFT; cube=(0.451, 0.085, 0.025)
[w05] step=333 t=5.550 phase LIFT -> APPROACH_PLACE; cube=(0.451, 0.085, 0.025)
[w05] step=407 t=6.783 phase APPROACH_PLACE -> DESCEND_PLACE; cube=(0.451, 0.085, 0.025)
[w05] step=461 t=7.683 phase DESCEND_PLACE -> RELEASE; cube=(0.451, 0.085, 0.025)
[w05] step=498 t=8.300 phase RELEASE -> RETREAT; cube=(0.451, 0.085, 0.025)
[w05] step=555 t=9.250 phase RETREAT -> DONE; cube=(0.451, 0.085, 0.025)
[w05] step=555 t=9.250 gate 1 passed: controller reports DONE
[w05] RESULT FAIL gate=lift reason=cube max height 0.025 m < required 0.075 m
```

### far：方块放在 0.95 m 远处

```
[w05] config pick=(0.950, 0.000, 0.025) place=(0.450, 0.350, 0.025) nudge=None physics_dt=0.016667
[w05] RESULT FAIL gate=controller reason=APPROACH_PICK timed out after 5.000 s (position error 0.0960 m, orientation error 0.6788 rad).
```

### air：放置目标抬到 30 cm 高

```
[w05] config pick=(0.450, 0.000, 0.025) place=(0.450, 0.350, 0.300) nudge=None physics_dt=0.016667
[w05] step=201 t=3.350 phase APPROACH_PICK -> DESCEND_PICK; cube=(0.450, 0.000, 0.025)
[w05] step=257 t=4.283 phase DESCEND_PICK -> GRASP; cube=(0.450, 0.000, 0.025)
[w05] step=270 t=4.500 phase GRASP -> LIFT; cube=(0.451, -0.000, 0.025)
[w05] step=333 t=5.550 phase LIFT -> APPROACH_PLACE; cube=(0.462, -0.001, 0.309)
[w05] step=471 t=7.850 phase APPROACH_PLACE -> DESCEND_PLACE; cube=(0.449, 0.353, 0.484)
[w05] step=514 t=8.567 phase DESCEND_PLACE -> RELEASE; cube=(0.449, 0.340, 0.292)
[w05] step=539 t=8.983 phase RELEASE -> RETREAT; cube=(0.435, 0.323, 0.025)
[w05] step=602 t=10.033 phase RETREAT -> DONE; cube=(0.435, 0.323, 0.025)
[w05] step=602 t=10.033 gate 1 passed: controller reports DONE
[w05] step=602 t=10.033 gate 2 passed: cube max height 0.484 m
[w05] RESULT FAIL gate=settle reason=cube at (0.435, 0.323, 0.025) not settled on target within 2190 steps
```

### nudge2、nudge4：方块挪开 2 cm、4 cm

```
[w05] config pick=(0.450, 0.000, 0.025) place=(0.450, 0.350, 0.025) nudge=[0.0, 0.02] physics_dt=0.016667 settle_xy=0.05
[w05] step=0 cube teleported to (0.450, 0.020, 0.025) after reset
[w05] step=201 t=3.350 phase APPROACH_PICK -> DESCEND_PICK; cube=(0.450, 0.020, 0.025)
[w05] step=306 t=5.100 phase DESCEND_PICK -> GRASP; cube=(0.454, 0.015, 0.025)
[w05] step=319 t=5.317 phase GRASP -> LIFT; cube=(0.455, 0.001, 0.025)
[w05] step=383 t=6.383 phase LIFT -> APPROACH_PLACE; cube=(0.462, -0.002, 0.309)
[w05] step=457 t=7.617 phase APPROACH_PLACE -> DESCEND_PLACE; cube=(0.447, 0.352, 0.211)
[w05] step=510 t=8.500 phase DESCEND_PLACE -> RELEASE; cube=(0.445, 0.346, 0.026)
[w05] step=535 t=8.917 phase RELEASE -> RETREAT; cube=(0.445, 0.346, 0.025)
[w05] step=595 t=9.917 phase RETREAT -> DONE; cube=(0.445, 0.346, 0.025)
[w05] step=595 t=9.917 gate 1 passed: controller reports DONE; simulator clock=9.967
[w05] step=595 t=9.917 gate 2 passed: cube max height 0.310 m
[w05] step=625 t=10.417 gate 3 passed: settled 30 consecutive steps at (0.445, 0.346, 0.025)
[w05] RESULT SUCCESS
```

```
[w05] config pick=(0.450, 0.000, 0.025) place=(0.450, 0.350, 0.025) nudge=[0.0, 0.04] physics_dt=0.016667 settle_xy=0.05
[w05] step=0 cube teleported to (0.450, 0.040, 0.025) after reset
[w05] step=201 t=3.350 phase APPROACH_PICK -> DESCEND_PICK; cube=(0.450, 0.040, 0.025)
[w05] RESULT FAIL gate=controller reason=DESCEND_PICK timed out after 5.000 s (position error 0.0399 m, orientation error 0.2285 rad).
```

### dt20：加 `--physics-dt 0.05`（无效的步长实验，见下方“读日志时注意”）

```
[w05] config pick=(0.450, 0.000, 0.025) place=(0.450, 0.350, 0.025) nudge=None physics_dt=0.050000
[w05] step=101 t=5.050 phase APPROACH_PICK -> DESCEND_PICK; cube=(0.450, -0.000, 0.025)
[w05] step=146 t=7.300 phase DESCEND_PICK -> GRASP; cube=(0.450, -0.000, 0.025)
[w05] step=152 t=7.600 phase GRASP -> LIFT; cube=(0.450, 0.000, 0.025)
[w05] step=199 t=9.950 phase LIFT -> APPROACH_PLACE; cube=(0.463, -0.011, 0.282)
[w05] step=265 t=13.250 phase APPROACH_PLACE -> DESCEND_PLACE; cube=(0.498, 0.454, 0.025)
[w05] step=307 t=15.350 phase DESCEND_PLACE -> RELEASE; cube=(0.498, 0.454, 0.025)
[w05] RESULT FAIL gate=controller reason=RELEASE timed out after 2.000 s (position error 0.0046 m, orientation error 0.0068 rad).
```

### tight：关 3 的水平距离阈值从 0.05 m 收紧到 0.002 m

阶段切换的 8 行与 default-a 逐字相同，最后几行：

```
[w05] step=547 t=9.117 gate 1 passed: controller reports DONE
[w05] step=547 t=9.117 gate 2 passed: cube max height 0.310 m
[w05] RESULT FAIL gate=settle reason=cube at (0.446, 0.346, 0.025) not settled on target within 2190 steps
```

## 读日志时注意

- **“完成”和“成功”不同**：nudge 里控制器 8 个阶段全部完成，合爪阶段也判定“夹爪已合上”，但手里是空的，是关 2 发现的。
- **目标方块没有碰撞体**：原示例只给红方块加了碰撞，绿色目标只是一个看得见的标记（schemas 运行打印的物理属性列表为空）。air 里方块松手后直接穿过“目标”的位置落到地面。
- **dt20 不是有效的步长实验**：另一次同设置运行每 100 圈打印一次仿真器时钟（`SimulationManager.get_simulation_time()`）：第 100、200、300 圈分别是 1.750、3.450、5.100 秒，每圈约 0.017 秒；脚本却按每圈 0.05 秒累加控制器时间（第 300 圈 t=15.000）。控制器的时钟比世界快约 3 倍，失败不能归因于物理步长。RELEASE 超时时位置误差 4.6 mm，但完成条件还要求到位后保持稳定、夹爪张开到位，哪一条没满足没有区分。方块在 APPROACH_PLACE 途中掉落（之后各行方块都在地面上）。
- **默认设置下一圈一个物理步**：同样的时钟记录在默认设置下为第 0、100、200、300、400、500 圈 0.050、1.717、3.383、5.050、6.717、8.383 秒，每 100 圈 1.667 秒，与 1/60 秒一致；第 547 圈 9.167 秒。0.05 秒的固定差是循环开始前的 3 次更新。
- **截图运行**：[图 5.2](../assets/fig-5-2-pick-place-keyframes.png) 是单独加 `--capture` 的默认运行，仍在第 547 圈完成、第 577 圈放稳。[图 5.4](../assets/fig-5-4-nudge-three-outcomes.png) 从左到右取自另外三次带 `--capture` 的运行。2 cm 对应 nudge2 的第 319 圈，刚进入 LIFT。4 cm 对应 nudge4 的 DESCEND_PICK 超时。8 cm 对应 nudge 的第 257 圈，刚进入 GRASP。阶段和结果与表中相应运行一致，画面没有给出接触力。早期截图代码曾额外推进仿真，出现过第 546 圈完成的结果，已修正并排除。[附录 B 图 5.5](../assets/fig-5-5-isaac-sim-window.png) 另取自 gui 判分结束后的 `--hold` 窗口。

## 局限

- 脚本分几次加入时钟打印、失败截图、`--hold` 与物理属性输出。早期日志缺少后来新增的字段。除表中明确修改的参数外，阶段判据与阈值保持不变。
- 带窗口只运行过 1 次，未在运行中测试暂停或转动镜头等界面操作。
- 只在同一台机器、一个版本上运行。默认设置的记录一致性不能推广到 GPU 物理、其他版本或其他机器。
- 每种改动只测一个指定开局。另有用于截图、打印时钟或核对物理属性的重跑。只有默认设置安排了两次相同流程的重复性检查。不能用这些记录估计随机开局的成功率，也不能从 2、4、8 cm 三个点推得连续的容错范围。
- 改写脚本去掉了原示例对 UR10 与表面吸盘的支持，结论只针对 Franka 与两指夹爪。
