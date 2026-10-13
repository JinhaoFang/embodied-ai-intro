# Agent 入口（保持在仓库根目录）

本文件是让支持 `AGENTS.md` 的开发 Agent 自动发现项目规则的**短入口**。详细规则和工作流程放在 [`docs/agents/`](docs/agents/)。

1. 先读根目录 [`.agent-learning.json`](.agent-learning.json) 确定所有逻辑路径，**不得**另外生成同义 `MAP.md`、`RESOURCES.md`、`GLOSSARY.md`。
2. 再读 [`docs/agents/guidelines.md`](docs/agents/guidelines.md) 和 [`docs/agents/workflow.md`](docs/agents/workflow.md)；绘制教学图之前遵循其中的**第 8 节视觉规范**和 [`docs/assets/FIGURES.md`](docs/assets/FIGURES.md)。
3. 学习者状态仅保存在 `.learning/`，个人掌握度不得依据 Agent 写作质量推断；`.learning/` 默认不得公开提交。
4. 可公开内容主要保存于 `docs/`，`docs/agents/` 是协作规范而非私人状态；新研究问题可进入 `docs/research/`。
5. 论文事实需可核验来源；实验结果需真实日志；未获学习者确认不得标记“已审阅”或自动发布。

如果外部 Skill 的默认路径与本项目冲突，以 `.agent-learning.json` 的路径映射为准；如果教学规则与项目事实/隐私边界冲突，采用更严格的核验与隐私要求。
