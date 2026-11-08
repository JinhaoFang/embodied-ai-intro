# 实验代码与可复现配置

这里放可执行代码、环境配置、运行脚本和精简样本。真实仿真结果供正文解释系统与评测关系；具体操作见附录 B，批量实验方法见附录 C。原实验中的真实仿真数据保留；第 7 章之后的玩具模型若修正机制，会重跑并同步数据与结论。

文件名里的 `chNN` 是章号（2026-10-18 前叫 `wNN`，表示第几周）。生成配图的脚本统一用 [`tools/figstyle.py`](../tools/figstyle.py) 的样式，`python3 figures/build.py` 会调用它们重画全书的图。

| 脚本 | 内容 | 状态 |
|---|---|---|
| [`ch02_minimal_principles.py`](ch02_minimal_principles.py) | 两连杆正/逆运动学；单关节 PD / PID 控制数值仿真；生成第 2 章图 2.6、图 2.7、图 2.8、图 2.11 | 仅依赖 Python 3 标准库、无随机数；Agent 于 2026-10-14 运行，学习者未复核 |
| [`ch03_sim_loop_minimal.py`](ch03_sim_loop_minimal.py) + [`assets/two_link_arm.urdf`](assets/two_link_arm.urdf) | 落体步长对比、薄板穿透（逐步检测 vs 扫掠检测）、三种时钟的物理步数、单位陷阱；解析教学 URDF 并做正运动学；生成第 3 章图 3.2 | 仅依赖 Python 3 标准库、无随机数；**纯 Python 玩具模型，不是任何物理引擎**；Agent 于 2026-10-14 运行，学习者未复核 |
| [`ch04_demo_to_samples.py`](ch04_demo_to_samples.py) + [`data/ch04_place_empty_cup_15950-15959.csv`](data/ch04_place_empty_cup_15950-15959.csv) | 把 10 局真实示范切成（状态，动作）样本；核对动作 = 下一帧状态；起点相同、手不同；动作块补齐；按帧切与按局切的验证误差对比；`--holdout` 自选留出局（第 8 节必做第 3 关） | 仅依赖 Python 3 标准库，随机切分固定种子；CSV 从 `lerobot/robotwin_unified`（revision 1287871）导出，只含关节与动作数值；**没有训练或运行任何真实策略**；Agent 于 2026-10-15 运行，2026-10-16 加 `--holdout` 并逐一运行 45 种两局留出；学习者未复核 |
| [`ch05_pick_place_variants.py`](ch05_pick_place_variants.py) | Isaac Sim 6.2.0 官方 Franka 抓取放置示例的改写版：逐阶段打印步数、时间与方块位置；开关 `--pick`、`--place`、`--nudge`、`--physics-dt`、`--settle-xy`、`--capture`、`--hold`（判分后保留窗口）、`--timeout-scale`（附录 C 的消融，2026-10-16 新增，默认不变）；开局打印方块与目标的物理属性（附录 B 实践与图 5.4、5.5） | 需要 Isaac Sim 6.2.0（Windows 用 `python.bat` 运行）；无随机数；保留 NVIDIA 的 Apache-2.0 版权头；**Agent 于 2026-10-16 在 Isaac Sim 里实际运行（10 种设置，含 1 次带窗口运行，另有截图运行）**（记录见 [`docs/experiments/ch05-pick-place-runs.md`](../docs/experiments/ch05-pick-place-runs.md)）；学习者未复核 |
| [`ch06_position_sweep.py`](ch06_position_sweep.py) + [`data/ch06/`](data/ch06/) | 附录 C 的批量实验：按种子（或网格）生成方块初始位置，每个位置启动一次 Isaac Sim 运行第 5 章改写脚本，每局写一行 CSV；`summary` 算成功率与 Wilson 区间、按关和阶段分类失败；`figure` 画俯视散点图（图 6.2、6.3）；`--from` 照搬旧结果的位置做消融重跑 | 批量脚本本身只依赖 Python 3 标准库，运行仿真需要 Isaac Sim 6.2.0；**Agent 于 2026-10-16 从 WSL 调起 Windows 上的 Isaac Sim 实际运行**（预实验 49 局、条件 A 与 B 各 50 局、重复 5 局、消融重跑），记录见 [`docs/experiments/ch06-position-sweep.md`](../docs/experiments/ch06-position-sweep.md)；Windows 原生命令行下运行批量脚本本身未测试；学习者未复核 |
| [`ch07_capability_bench.py`](ch07_capability_bench.py) + [`data/ch07_capability_ablation.csv`](data/ch07_capability_ablation.csv) | 第 7 章能力台架：二维玩具世界，逐项降级并比较两种结果读数；8 种配置 × 3 种场景汇总；估计器误差曲线；`--blind` 是第 7 章必做 | 仅依赖 Python 3 标准库、种子固定；Agent 于 2026-11-06 运行；玩具模型，不代表任何真实系统 |
| [`ch08_pixels_to_state.py`](ch08_pixels_to_state.py) + [`data/ch08_bias_calibration.csv`](data/ch08_bias_calibration.csv) | 第 8 章：针孔相机的投影与反投影、误差传播的蒙特卡洛核对、噪声与偏差随测量次数的变化；在第 7 章台架上换成像素测量，扫相机位置标定偏差并加在线标定；`--logs` 是第 8 章必做 | 仅依赖 Python 3 标准库、种子固定，复用 ch07 台架；Agent 于 2026-11-06 运行；玩具模型 |
| [`ch09_task_planning.py`](ch09_task_planning.py) + [`data/ch09_task_planning.csv`](data/ch09_task_planning.csv) | 第 9 章：收玩具的符号模型，A* 与广度优先搜索、逐个玩具分解的搜索开销；5 种智能体 × 4 种开局；`--saycan` 语言模型打分乘可行性的手算例子（分数为假设值）；`--blind` 是第 9 章必做 | 仅依赖 Python 3 标准库、种子固定；Agent 于 2026-11-06 运行；符号玩具模型 |
| [`ch10_arm_motion.py`](ch10_arm_motion.py) + [`data/ch10_arm_motion.csv`](data/ch10_arm_motion.csv) | 第 10 章：独立的两连杆模型，构型空间的保守边检查、RRT 路径独立验收、关节空间 RRT 的成功率与路径长度、雅可比与奇异位形的关节速度需求、阻尼最小二乘的笛卡尔直线跟踪、无摩擦且横向自由接触的法向力统计；`--plan N --seeds`、`--track λ`、`--contact K` 是第 10 章必做 | 仅依赖 Python 3 标准库、种子固定；Agent 于 2026-11-06 运行；二维玩具模型，不是 RoboTwin 的规划器 |
| [`test_capability_models.py`](test_capability_models.py) | 行为回归：两种控制器共用执行误差、边内碰撞反例、返回路径加密核对、自由接触的力平衡 | 仅标准库；`python3 -I experiments/test_capability_models.py -v`；4 项检查已通过 |

- 经过核验、去隐私、面向读者的**实验报告**统一放在 [`docs/experiments/`](../docs/experiments/)。
- 日志、权重、隐私信息和大型输出不要默认提交 Git；记录版本、命令、seed 和产物索引。
- 尚未运行的示例只能标注为计划或未验证，不得写成完成复现。
