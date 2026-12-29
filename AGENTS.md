# Agent 入口（保持在仓库根目录）

本文件只放导航，详细规则在 [`docs/agents/`](docs/agents/)。Claude Code 通过根目录 `CLAUDE.md` 导入本文件。

0. 推进学习、备课、写章节、同步学习进度时，使用 `learn` skill。
1. 先读 [`.agent-learning.json`](.agent-learning.json)：所有逻辑路径以它为准，**不得**另外生成同义的 `MAP.md`、`RESOURCES.md`、`GLOSSARY.md`。
2. 项目规则：[`docs/agents/guidelines.md`](docs/agents/guidelines.md)。写章节、做网页场景之前读[章节与场景制作指南 `docs/agents/chapter-guide.md`](docs/agents/chapter-guide.md)。画任何一张图之前读[配图规范 `docs/agents/figures.md`](docs/agents/figures.md)，画完登记到 [`docs/assets/FIGURES.md`](docs/assets/FIGURES.md)。
3. 自己审查或让子代理审查章节时，按 [`docs/agents/review.md`](docs/agents/review.md) 的顺序检查。
4. 安装软件、改动环境、处理缓存与磁盘空间之前，先读 [`docs/agents/environment.md`](docs/agents/environment.md)。
5. 学习者状态仅保存在 `.learning/`（入口 `.learning/README.md`），个人掌握度不得依据 Agent 写作质量推断；`.learning/` 默认不得公开提交。学习者本机的具体配置只记录在 `.learning/research/environment.md`，**不得写入任何公开文件**。
6. 论文事实需可核验来源；实验结果需真实日志；未获学习者确认不得标记“已审阅”或自动发布。
7. 抓网页原文、查链接、渲染 SVG、检查文档与配图用 [`tools/`](tools/) 里的脚本，不要临时重写；改图改 [`figures/`](figures/) 或 `experiments/` 里的源文件，再运行 `python3 figures/build.py`。提交前 `tools/check_docs.py` 与 `tools/check_figures.py` 会自动运行；改了网页，用 `site/check.mjs` 在真实浏览器里检查。

如果外部 Skill 的默认路径与本项目冲突，以 `.agent-learning.json` 的路径映射为准；如果教学规则与项目事实/隐私边界冲突，采用更严格的核验与隐私要求。
