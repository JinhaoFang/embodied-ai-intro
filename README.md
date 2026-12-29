# 具身智能入门：从 AI 到机器人闭环

> 柱子挡住了电梯的上行键。只给 AI 一张照片，它可以建议你换个角度。要它自己去看，得给它怎样的身体？
>
> **[开始读新版第一章](docs/chapters/pilot/ch01.md)**　·　[20 章目录和选读顺序](docs/roadmap.md)　·　[技术路线导览](docs/knowledge-map.md#同一个任务可以怎么做)　·　[离线阅读与构建](site/README.md)
>
> **[打开在线读本](https://jinhaofang.github.io/embodied-ai-intro/)**　·　[在线第一章](https://jinhaofang.github.io/embodied-ai-intro/chapters/pilot/ch01/)　·　全书修订版（2026-12-29）　·　[修订记录](CHANGELOG.md)

## 从一个具体问题开始

前六章可以直接读。原理篇从距离、时间和接触谈起，专题里会读一小段程序或对照论文。全书不要求安装仿真器或使用机器人。

| 想弄清的事 | 去哪里读 | 可以动手改什么 |
|---|---|---|
| 身体、任务和人的分工 | [01 从 AI 到具身智能](docs/chapters/pilot/ch01.md) · [02 轮子、腿和手](docs/chapters/pilot/ch02.md) · [03 谁在指挥](docs/chapters/pilot/ch03.md) | 挪动相机与小车，换个机位看操作者 |
| 学习、模型和进展 | [04 怎么学](docs/chapters/pilot/ch04.md) · [05 听指令](docs/chapters/pilot/ch05.md) · [06 看试验](docs/chapters/pilot/ch06.md) | 改变观察条件，比较相同进度下的完成次数 |
| 在哪里，看见了什么 | [07 坐标和时间](docs/chapters/pilot/ch07.md) · [08 定位与估计](docs/chapters/pilot/ch08.md) | 转动手腕、换视角排除一种解释 |
| 手臂会怎样动 | [09 姿势](docs/chapters/pilot/ch09.md) · [10 接触](docs/chapters/pilot/ch10.md) · [11 规划](docs/chapters/pilot/ch11.md) · [12 仿真](docs/chapters/pilot/ch12.md) | 改肘姿、下压力、搜索次数和碰撞形状 |
| 学习动作 | [13 行为克隆](docs/chapters/pilot/ch13.md) · [14 动作序列](docs/chapters/pilot/ch14.md) · [15 强化学习](docs/chapters/pilot/ch15.md) | 从走偏处接手，改变动作执行长度和奖励 |
| 研究模型和系统 | [16 从 OpenVLA 到 π 系列](docs/chapters/pilot/ch16.md) · [17 世界动作模型](docs/chapters/pilot/ch17.md) · [18 机器人智能体](docs/chapters/pilot/ch18.md) | 对比模型图与代码，查看预测落空时的更新，换一个技能 |
| 试用与实践 | [19 现场观察](docs/chapters/pilot/ch19.md) · [20 综合实践](docs/chapters/pilot/ch20.md) | 用真实记录比较接手范围和人工代价 |

## 原版读本和配套材料

下面的 15 章、实践附录及课程地图沿用原版编号。新旧版本可以分别查阅，原来的链接照常可用。

![课程地图：策略、控制器、物理与传感器构成运行闭环，任务规则、示范训练和结果评测连接其上；框内标明各章展开的位置](docs/assets/fig-0-course-map.svg)

*课程地图　原版入门篇六章：先看全景，再展开原理、系统与证据。此图表示运行系统视角；领域全景还包括任务与身体、能力来源和能力边界。*

## 从一只杯子入门

一排记录里，夹爪开度在最初和最后都是 1。只凭这两个数，怎样知道杯子拿起来过、放到了杯垫上？第一阶段从同一组记录出发，逐步补齐回答这个问题所需的证据。

| 章 | 试着做什么 | 用什么核对 |
|---|---|---|
| [1 从 AI 到具身智能](docs/chapters/ch01.md) | 对齐开局和撤手的画面，查最后一次动作有没有后继观测 | 放杯示范、控制指令与判分源码 |
| [2 动作怎样变成物理运动](docs/chapters/ch02.md) | 拖动手尖，比较同一目标的两组肘姿，检查能否拿住 | 两连杆的几何、关节驱动与摩擦上限 |
| [3 仿真工具链](docs/chapters/ch03.md) | 让小球落到薄板上，换步长。再检查细钉能不能穿过孔 | 离散碰撞检查、几何近似和一次环境步的执行顺序 |
| [4 从专家示范到学习策略](docs/chapters/ch04.md) | 固定测试帧，改变训练样本是否贴着测试时刻 | 同一批开局的分组与误差 |
| [5 机器人系统怎样协同](docs/chapters/ch05.md) | 改抓点与物体的偏差，追到第一项没通过的检查 | Franka 脚本、阶段记录和举起、放稳的判据 |
| [6 怎样判断学会与泛化](docs/chapters/ch06.md) | 把 187 条记录分回各自的实验，重算两组成功率 | 预实验、位置扫描、重复与超时对照 |

[知识地图](docs/knowledge-map.md)方便定位一个新名词。[学习路线](docs/roadmap.md)按读论文、排查失败和系统入门分路。途中可随时查[术语](docs/glossary.md)和[资料出处](docs/resources.md)。

## 把同一项任务拆开查

从[第 7 章](docs/chapters/ch07.md)的六个问题入手。物体没送到，可能是看错了、计划漏了一步、路走不通，也可能手已经到位却没抓稳。沿着证据选读，通常比先换模型更容易找出原因。

| 问题 | 网页里可以试什么 | 依据 |
|---|---|---|
| [7 失败会留下什么痕迹](docs/chapters/ch07.md) | 换一批开局，比较只拿掉一项能力的两次运行 | 送杯台架的逐步记录和配对实验 |
| [8 杯子在哪里](docs/chapters/ch08.md) | 对齐三路真机画面，反转传送带，分开偏差和延迟 | DROID 记录、投影和滤波模型 |
| [9 先做什么](docs/chapters/ch09.md) | 给收玩具排步骤，在计划中途挪动物体 | 玩具屋模型和 300 局汇总 |
| [10 怎样绕开杯子](docs/chapters/ch10.md) | 在姿态图上画路，再看手臂会在哪里碰撞 | 两连杆几何与一百次搜索 |
| [11 到位了还会出多大力](docs/chapters/ch11.md) | 改关节速度、刚度与接触条件 | 力矩、速度约束和接触计算 |
| [12 从示范学](docs/chapters/ch12.md) | 换补标位置与执行步数，检查偏离后能否回来 | 教学模型、PushT 示范录像与独立评测汇总 |
| [13 从试错学](docs/chapters/ch13.md) | 改奖励与训练预算，分开看得分和任务成功 | 路线记录、价值更新与举起判据 |
| [14 预训练模型与 VLA](docs/chapters/ch14.md) | 改动作档位、单位和验收窗口 | 公开实现与一维运动数据 |
| [15 回到全景](docs/chapters/ch15.md) | 审查移动机械臂的交付记录，先写判断，再换判据复算 | 教学案例、公开控制器与两组同条件对照 |

15 章均有网页交互。可直接阅读，也可以试着先猜结果，再改变一个条件。最后一章有一份可在浏览器中填写、下载的自查单。GitHub 的静态版本保留图片、核心数字、计算方法和实验入口。示范录像、模型回放、论文实测各有自己的结论范围。

## 实践与实验参考

| 材料 | 什么时候打开 |
|---|---|
| [附录 A 装软件之前](docs/chapters/appendix-a.md) | 安装、选择版本或让 agent 操作工具前 |
| [附录 B Franka 抓取放置](docs/chapters/appendix-b.md) | 想查看界面、追踪源码、改动并复现；保留原第 5 章的操作与真实日志 |
| [附录 C 位置扫描与实验设计](docs/chapters/appendix-c.md) | 想量成功率、抽样、计算区间或设计实验；保留原第 6 章的 187 局材料 |
| [实验记录](docs/experiments/) | 核对命令、设置、每局结果及结论局限 |

读正文、操作网页模型、核对随书记录都不需要安装仿真器。要在实际平台复跑，先看附录 A 的环境要求，再按任务查附录 B、C。

## 这份手册怎样对待证据

- **依据集中放。** 核心技术说法的来源在[资料索引](docs/resources.md)，写明核验日期和版本。
- **分清谁做了什么。** 作者归纳、源码结构、脚本计算、真实运行，以及学习者复核分别说明。
- **明确能力边界。** 入门篇没有训练学习策略。Franka 运行的是读仿真真值的脚本专家；运行结论来自仿真，没有真机验证。

## 仓库结构

| 位置 | 内容 |
|---|---|
| [docs/chapters/](docs/chapters/) | 入门篇六章、核心能力篇九章与三份附录 |
| [docs/assets/](docs/assets/) | 配图与[登记表](docs/assets/FIGURES.md) |
| [docs/experiments/](docs/experiments/) | 可核对的实验报告 |
| [experiments/](experiments/) | 脚本、配置与数据 |
| [figures/](figures/) | 结构图源文件；`python3 figures/build.py` 重画全书图 |
| [tools/](tools/) | 文档与配图检查、SVG 渲染、原文抓取 |
| [site/](site/) | 站点构建脚本、页面模板、样式与交互 |
| [docs/agents/](docs/agents/) | 维护与协作规则 |

## 与 Agent 协作

Agent 负责检索、核验、组织课程、形成草稿和经授权的实验；学习者负责理解、判断和最终审阅。路径映射见 [.agent-learning.json](.agent-learning.json)，规则见 [AGENTS.md](AGENTS.md)。个人学习记录存放于被 Git 忽略的 `.learning/`，不随手册发布。

## 本地预览

```bash
cd site && npm ci                  # 需要 Node.js 22 以上
node build.mjs --offline           # 输出到 build/offline/，保留整个目录，双击其中的 index.html
node build.mjs --serve             # 构建到 build/site/，并在 http://localhost:8000/ 预览
```

## 许可

正文与原创配图采用 [CC BY 4.0](LICENSE-docs)，代码采用 [MIT](LICENSE)。第三方截图、数据和示例代码各依原有条款，见 [THIRD_PARTY.md](THIRD_PARTY.md)。
