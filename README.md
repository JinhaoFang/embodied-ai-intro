# 具身智能入门：从 AI 到机器人闭环

> 写给已经会 Python、懂一些 AI，但还没建立机器人与仿真系统认知的读者。入门篇共六章，沿着一个“看 → 想 → 动 → 世界变了 → 再看”的闭环展开，每章打开其中一块。
>
> **在线阅读：<https://jinhaofang.github.io/embodied-ai-intro/>**（有章节导航、中文搜索、深色模式）
>
> 状态：入门篇草稿 v0.1（2026-10-18）。各章顶部写着自己的状态，修订记录见 [CHANGELOG](CHANGELOG.md)。

![课程地图：策略输出动作，控制器把它变成力矩，物理与仿真器推进世界，传感器交回观测，构成闭环；成功判定读真值、按任务规则判分，评测汇总成功率；示范经训练得到策略的参数。每个框标出讲它的章](docs/assets/fig-0-course-map.svg)

*课程地图　入门篇六章沿着一个闭环展开，每章打开其中一块。框里写着讲它的章；各章开头的路线图用同样的位置标出“本章在哪”。*

## 入门篇六章

| 章 | 回答的问题 | 必做（约时长与条件） |
|---|---|---|
| [第 1 章　从 AI 到具身智能](docs/chapters/ch01.md) | 具身智能和你熟悉的 AI 差在哪？一个任务的完整闭环长什么样？成功由谁、按什么规则判定？ | 打开一局示范回放，把画面和数字对上（30 分钟，零安装） |
| [第 2 章　动作怎样变成物理运动](docs/chapters/ch02.md) | 策略输出的 14 个数，怎样变成关节转动、杯子被夹住？ | 算一个逆解，再在回放里找出干活的关节（25 分钟，只需 Python 3） |
| [第 3 章　仿真工具链](docs/chapters/ch03.md) | Isaac Sim、Isaac Lab、RoboTwin、RoboDojo 各管哪一层？ | 在 Isaac Sim 里看落体、薄板穿透、导入 URDF（50 分钟，需 Isaac Sim；有零安装替代） |
| [第 4 章　从专家示范到学习策略](docs/chapters/ch04.md) | 专家、示范、训练集、策略是什么关系？为什么示范成功不等于策略学会了？ | 你来当策略：只看关节值、只看画面，再查出验证分数为什么虚高（40 分钟，零安装） |
| [第 5 章　从任务到评测，完整走一遍](docs/chapters/ch05.md) | 一局抓取放置从开局到判分，在代码里怎样串起来？“完成”为什么不等于“成功”？ | 先预测再运行 4 个改动，看各被哪一关拦下（50 分钟，需 Isaac Sim；可读真实日志完成） |
| [第 6 章　只改一处，量出成功率](docs/chapters/ch06.md) | “这个专家有多可靠”要多少、什么样的证据才能说？下一步研究什么？ | 审一份埋了问题的报告，再写下自己的实验设计（45 分钟，零安装） |
| [附录 A　装软件之前](docs/chapters/appendix-a.md) | 装哪个版本？机器够不够？要不要让 agent 替你操作？ | — |

配套材料：[知识地图](docs/knowledge-map.md)（先看全局）、[术语表](docs/glossary.md)、[资料索引](docs/resources.md)、[入门篇路线](docs/roadmap.md)、[实验记录](docs/experiments/)。

## 怎么读

- **按顺序读。** 第 1–4 章用公开基准 RoboTwin 2.0 的“把空杯放到杯垫上”贯穿，第 5–6 章换成 Isaac Sim 自带的 Franka 抓取放置，因为它整局写在一个脚本里，能亲手改、亲手跑。
- **每章一个必做。** 必做约 25–50 分钟，有可核对的产出；其余练习标为可选。自测题和参考答案在章末，先自己做再看。
- **硬件。** 第 1、2、4、6 章零安装或只需 Python 3。第 3、5 章的必做要用 Isaac Sim 6.2（要求见附录 A）；没有合适显卡也能按文中的替代路径完成，只是不能说自己跑过仿真。

## 这份手册怎样对待证据

- **依据集中放。** 正文不放行内标注，每个核心说法的来源都在[资料索引](docs/resources.md)，写明核验日期和版本。
- **分清四种证据。** 作者的归纳、按源码画出的结构、本手册脚本的计算、真实运行的结果，四者分开写。每张结构图和数据图右下角有证据标签，截图在图注里写来源。
- **分清谁做过什么。** “Agent 已运行”“学习者已复核”“论文作者报告”分开写；每章末尾的“当前局限”集中写没做到的事。
- **入门篇的边界。** 入门篇没有训练任何学习策略：第 5、6 章跑的是读仿真真值的脚本专家。所有运行都在仿真里，没有真机。这两件事是下一阶段的起点。

## 仓库结构

| 位置 | 内容 |
|---|---|
| [`docs/chapters/`](docs/chapters/) | 六章与附录 |
| [`docs/assets/`](docs/assets/) | 全部配图与[登记表](docs/assets/FIGURES.md) |
| [`docs/experiments/`](docs/experiments/) | 公开的实验记录：命令、日志、结果 |
| [`experiments/`](experiments/) | 各章脚本和数据（`chNN_*.py`、`data/`） |
| [`figures/`](figures/) | 结构图的源文件；`python3 figures/build.py` 重画全书的图 |
| [`tools/`](tools/) | 文档与配图检查、SVG 渲染、读网页原文、整理站点源文件的小工具 |
| [`website/`](website/) 与 `zensical.toml` | 站点专用的首页、样式、脚本和配置；推送到 main 后由 GitHub Actions 构建并发布 |
| [`docs/agents/`](docs/agents/) | 写给维护者和 Agent 的协作规则，包括[配图规范](docs/agents/figures.md) |

## 与 Agent 协作写这份手册

这份手册由学习者与 coding agent 一起写成：Agent 负责检索、核验、排课、画图和经授权的实验；学习者负责理解、判断和最终审阅。仓库兼容 `learn` skill 的“已有仓库模式”，路径映射在 [`.agent-learning.json`](.agent-learning.json)，协作规则见 [`AGENTS.md`](AGENTS.md) 和 [`docs/agents/`](docs/agents/)。个人学习记录放在被 Git 忽略的 `.learning/`，不随手册发布。

## 本地预览站点

```bash
pip install zensical==0.0.71        # 需要 Python 3.11 以上，建议装在独立的虚拟环境里
python3 tools/build_site.py --serve # 浏览器打开 http://localhost:8000
```

## 许可

正文与原创配图采用 [CC BY 4.0](LICENSE-docs)，代码采用 [MIT](LICENSE)。数据集截图、Isaac Sim 截图和改写自 NVIDIA 示例的脚本各依原有条款，见 [THIRD_PARTY.md](THIRD_PARTY.md)。
