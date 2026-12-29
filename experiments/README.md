# 实验代码与可复现配置

新版[综合实践](../docs/chapters/pilot/ch20.md)可以直接用 [ch20_dispatch.py](ch20_dispatch.py) 按初始位置复算现有记录。运行 `python3 -IB experiments/ch20_dispatch.py --price 2`，把补救一次按两份人工计。无需启动仿真器。

下文沿用原版章号。先选要核对的证据。第 5、6 章保留了 Isaac Sim 脚本专家的仿真日志与逐局结果。第 8 章分析公开真机示范。第 12 章既有点机器人的教学计算，也有预训练策略的 PushT 仿真汇总。其余小实验用于隔离一个机制，结论限于脚本中的模型与条件。

从仓库根目录运行命令。读取表格或复算教学模型无需安装仿真器。**把新结果写到独立文件或目录，保留随书数据作为对照。** 下面三个入口依次为读取既有汇总、复算并核对三张表、只读指定位置的仿真结果。

```bash
python3 -IB experiments/ch12_pusht.py
python3 -IB experiments/ch12_recovery.py --check
python3 -IB experiments/ch06_position_sweep.py summary experiments/data/ch06/A.csv
```

## 入门篇的记录与复算

| 章节与脚本 | 数据和问题 | 怎样核对 |
|---|---|---|
| [第 2 章](ch02_minimal_principles.py) | 两连杆正逆运动学、单杆轨迹、PD 与 PID，生成图 2.6–2.8、2.11 | 标准库，无随机数。默认参数可复算，另试 `--kp 20` 或 `--ik .25 .30` |
| [第 3 章](ch03_sim_loop_minimal.py) | 落体、穿板、三种时钟与单位，解析[两连杆 URDF](assets/two_link_arm.urdf)。生成图 3.3 | 标准库。`--tunnel` 对照 65 个起点。`--urdf experiments/assets/two_link_arm.urdf --q shoulder=0 elbow=180` 能计算超限姿势的几何位置，不会替你做限位检查 |
| [第 4 章示范切分](ch04_demo_to_samples.py) | [十局仿真示范](data/ch04_place_empty_cup_15950-15959.csv)，取自 `lerobot/robotwin_unified` 1287871 的第 15950–15959 局。第 1、2 章复用这些记录 | 标准库。`--part samples` 核对 1,731 对相邻帧，`--part start` 对照手别，`--part split --holdout 15957,15959` 改留出局。默认整局留出 15958、15959 |
| [第 4 章近邻对照](ch04_neighbor_probe.py) | 同一组 154 个验证中心、308 个训练样本，改变训练帧与中心之间的间隔 | 标准库，直接运行。间隔 1–5 帧的平均绝对误差混合了关节弧度与开合比例，只能用来诊断这份离线数据 |
| [第 5 章 Franka](ch05_pick_place_variants.py) | [逐阶段日志与截图来源](../docs/experiments/ch05-pick-place-runs.md)。`--pick` 同时设初始位置和抓点，`--nudge` 在控制器记住抓点后移动方块 | 2026-10-16 在 Isaac Sim 6.2.0 运行。复测见[附录 B](../docs/chapters/appendix-b.md)，需对应环境与资产。示例按 Apache 2.0 改写。`--physics-dt 0.05` 那次实测两种时钟失配，不能用来推断物理步长的影响 |
| [第 6 章位置扫描](ch06_position_sweep.py) | [六份结果表](data/ch06/)与[实验报告](../docs/experiments/ch06-position-sweep.md)。网格 49 局，A 与 B 各 50 局，重复 5 局，三倍时限复测 33 局。图 6.3、6.4 | 标准库可用 `plan`、`summary`、`figure`。网格汇总加 `--fixed`。只有 `run` 启动仿真。2026-10-16 的批量运行用 `--wsl-cmd` 调用 Isaac Sim 6.2.0，原生 Windows 批量命令未实测。见[附录 C](../docs/chapters/appendix-c.md) |

## 核心能力篇的模型与数据

下表的教学计算和读表只需 Python 标准库。重新提取 DROID 媒体、评测 PushT 模型另有依赖。脚本开头说明具体参数。

| 脚本 | 记录 | 复算与边界 |
|---|---|---|
| [第 7 章送杯](ch07_capability_bench.py) | [八种配置 × 三个场景](data/ch07_capability_ablation.csv)，每格 200 局 | `--episodes 200 --jobs 1 --csv bench.csv` 重算原表。`--blind --reveal` 对照第 6 节的匿名记录，`--estimators` 另算固定车误差 |
| [第 7 章回放与拆分对照](ch07_web_traces.py) | [种子 2 的 36 次回放](data/ch07_replay.csv)、[四条估计误差曲线](data/ch07_estimates.csv)、[抓前、抓后与理想执行](data/ch07_checks.csv)、[实际移杯事件](data/ch07_exposure.csv) | `--out traces` 另存四张表，加 `--quick` 只算前两张。移杯对照有 200 对开局，其中 118 对确实挪动杯子 |
| [第 8 章真机素材](ch08_droid_clip.py)、[像素计数](ch08_cup_pixels.py) | DROID 1.0.1 公开遥操作示范的一局。[夹爪与时刻](data/ch08_droid_gripper.csv)、[杯色像素](data/ch08_cup_pixels.csv) | 读表无需下载原片。重新提取需要原始记录和 h5py、av、Pillow 等，数像素另用 NumPy。拍摄到控制开始的时差与夹爪闭合时间分开 |
| [第 8 章估计与标定](ch08_pixels_to_state.py) | 针孔几何、偏差与独立补偿，[9 组各 200 局](data/ch08_bias_calibration.csv) | `--bench --episodes 200` 及 `--logs --reveal`。复用第 7 章教学模型 |
| [第 9 章收玩具](ch09_task_planning.py) | [执行结果](data/ch09_task_planning.csv)与[搜索开销](data/ch09_task_planning_search.csv) | `--episodes 300` 比较清障与记忆，`--blind --reveal` 查看额外对照 |
| [第 10、11 章两连杆](ch10_arm_motion.py) | [规划、手速、跟踪与接触汇总](data/ch10_arm_motion.csv)，图 10.6、11.4–11.6 读不同分组 | `--plan 400 --seed 14` 重放规划，`--track 0.02` 改速度惩罚，`--contact 0` 与 `--contact 2000` 比较刚度。前者用关节弹簧，静态压力量不含撞击峰值 |
| [第 12 章模仿](ch12_imitation.py) | [点机器人对照](data/ch12_imitation.csv)，最近邻、平均方向、逐局补标和连续照抄 | `--episodes 200` 复算，`--blind --reveal` 看匿名对照。连续照抄只改变执行方式，未训练 ACT |
| [第 12 章等量补标](ch12_recovery.py) | [400 个评测开局](data/ch12_recovery.csv)、[示范与补标](data/ch12_labels.csv)、[网页用例的执行误差](data/ch12_noise.csv) | 默认读表，`--check` 重算核对，`--out recovery` 另存。按 1–200、201–400 分组。两种来源各加 80 条，替换对照换回 6 条。续跑只比较原策略越界超时的局 |
| [第 12 章 PushT](ch12_pusht.py) | [2026-12-25 仿真汇总](data/ch12_pusht.csv)。五种执行前缀，各 100 局，DDIM 去噪 10 次 | 默认只读。复测需本地模型和 LeRobot、PyTorch、Gymnasium、gym-pusht 等依赖。整理后的 `--rerun` 是独立 CPU 入口，未实跑，区别见下文 |
| [第 13 章网格 Q 学习](ch13_rewards.py) | [15 条汇总](data/ch13_rewards.csv)、[750 条训练与评测记录](data/ch13_routes.csv)。每条含首次拿起的训练局号及评测动作序列 | `--csv summary.csv --routes routes.csv`。`first_pick=0` 表示训练时从未拿起。撞墙和空抓也会记录。未训练 Isaac Lab 的 PPO 策略 |
| [第 14 章一维分档](ch14_action_tokens.py) | [末步](data/ch14_action_tokens.csv)、[末五步](data/ch14_action_tokens_last5.csv)和[逐局误差](data/ch14_windows.csv)，7 种档数 × 200 个种子 | `--last-steps 1` 和 `--last-steps 5` 换判据。加 `--windows windows.csv` 导出第 36–40 步误差。两张汇总的误差列都取末步。未运行 VLA |
| [第 15 章反馈延迟](ch15_delay.py) | [稳定上界与增益网格](data/ch15_delay.csv)，固定时延改变周期时，延迟步数跟着变 | 无参数。一维线性递推，最快步数只在所列候选增益和判定窗口内比较。综合练习另用第 14 章的两张汇总 |

### PushT 既有记录能复核到哪里

历史评测用 LeRobot 0.7.1 的预训练扩散策略和 `gym_pusht/PushT-v0`。每组开局种子 100000–100099，策略采样种子 0，最长 300 步。五行汇总没有保留逐局结果、模型文件摘要、完整命令或 gym-pusht 精确版本。开场录像来自[模型库](https://huggingface.co/lerobot/diffusion_pusht/tree/046fc281b07dcb97b191aaf3d48b457347f3dabe)，不能据此判断某一局是否改变走法。

已具备模型与兼容环境时，可用 `python3 -IB experiments/ch12_pusht.py --rerun MODEL_DIR --episodes 2 --prefix 8 --out trial.jsonl` 规划小批量复测。把 `MODEL_DIR` 换成本地模型目录。新入口冻结已结束的环境，记录依赖版本、模型文件摘要、种子、逐局结果和失败。设备、批量或执行顺序改变时，先在同一轮新日志内做比较。

## 回归与素材

- [模型回归](test_capability_models.py)和[学习与评测回归](test_learning_evidence.py)可用 `python3 -IB experiments/test_capability_models.py`、`python3 -IB experiments/test_learning_evidence.py` 运行。
- 图源在 `figures/` 或本目录，样式来自 [figstyle.py](../tools/figstyle.py)。`python3 figures/build.py` 重建静态代码图，录像、截图与第三方素材见[许可说明](../THIRD_PARTY.md)。
- 文件名里的 `chNN` 是章号。历史日志保留 `[w05]` 前缀。新实验应记录版本、命令、参数、种子和失败原因。公开报告放在 [docs/experiments/](../docs/experiments/)，大型输出、私人信息和权重不随书分发。
