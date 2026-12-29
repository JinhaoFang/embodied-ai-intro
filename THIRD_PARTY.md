# 许可与第三方素材

| 内容 | 适用许可 |
|---|---|
| 本仓库原创的代码、样式与配置 | [MIT](LICENSE) |
| 手册正文与原创配图 | [知识共享署名 4.0 国际（CC BY 4.0）](LICENSE-docs) |
| 下表中的素材、数据和改写代码 | 各自的原有条款 |

转载或改编正文时，请注明“具身智能入门”、仓库链接及所做的修改。转用第三方素材时，请保留对应的作者、来源、许可与修改说明。仓库附有 [Apache License 2.0 全文](docs/assets/media/LICENSE-Apache-2.0.txt)。各图的截取时刻、制作步骤及使用位置见[图片登记表](docs/assets/FIGURES.md)。

## 第三方素材

| 使用位置 | 原作者与来源 | 许可、加工与范围 |
|---|---|---|
| 图 1.5、4.10，网页中的对应画面及[十局关节与动作记录](experiments/data/ch04_place_empty_cup_15950-15959.csv) | Hugging Face LeRobot 的 [`lerobot/robotwin_unified`，1287871](https://huggingface.co/datasets/lerobot/robotwin_unified/tree/1287871839fae2296bc27b88a5457c3e1eba8e1f)，仿真示范第 15950–15959 局 | [LeRobot 0.7.1 文档](https://github.com/huggingface/lerobot/blob/v0.7.1/docs/source/robotwin.mdx)明确列出该库并标注 Apache 2.0。该快照没有独立许可声明，文档与快照的总局数也有差异，转用前宜确认许可覆盖的版本。两张拼图分别取 6 帧与 10 个开局，缩放拼接并在后者标局号。CSV 提取关节、夹爪和动作数值用于离线计算 |
| 图 4.9 | Kim 等，[*OpenVLA: An Open-Source Vision-Language-Action Model*](https://arxiv.org/abs/2406.09246v3)，图 2 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，原图未修改 |
| [第 5 章脚本](experiments/ch05_pick_place_variants.py) | Copyright (c) 2021–2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved. 据 [Isaac Sim 6.2.0 的 Franka 抓取放置示例](https://docs.isaacsim.omniverse.nvidia.com/6.2.0/examples/manipulation_franka_pick_place.html) `pick_place.py` 改写 | Apache 2.0。保留源文件版权和许可声明，精简机器人选项，增加参数、逐阶段日志、判分记录与截图功能。改写版仍按 Apache 2.0 提供 |
| 图 5.2、5.4 及网页中的对应画面 | 由上述示例在 NVIDIA Isaac Sim 6.2.0 中渲染。[资产清单](https://docs.isaacsim.omniverse.nvidia.com/6.2.0/assets/usd_assets_robots_manipulator.html#frankarobotics)中 FrankaPanda 标注 Apache 2.0 | 选取视口截图、缩放、加说明并拼接。按 [6.2.0 许可问答](https://docs.isaacsim.omniverse.nvidia.com/6.2.0/common/license-faq.html)，只提供内部仿真的视频、报告、数据等输出无需 NVIDIA AI Enterprise 许可。本仓库不分发软件、三维模型或纹理 |
| 附录 B 图 5.5 | NVIDIA Isaac Sim 6.2.0 的软件界面和视口 | 教学窗口截图，经裁边、标号、缩放。上述输出说明未单列软件界面截图，[附加组件条款](https://docs.isaacsim.omniverse.nvidia.com/6.2.0/common/license-isaac-sim-additional.html)与源代码许可分开适用。界面截图的再分发授权待确认 |
| 图 6.5 | Li 等，[*Evaluating Real-World Robot Manipulation Policies in Simulation*](https://arxiv.org/abs/2405.05941)（SIMPLER），图 4 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。12 张子图缩放后重排为 3×4，加中文列标签，网页按条件单独显示 |
| 新版第一章图 1.4（桌边第二机位裁切、拼合及中文注记，交互可切换三路机位）、首页与原版第 8 章录像、图 8.1、8.3、8.7、8.11、8.12，[夹爪与时刻](experiments/data/ch08_droid_gripper.csv)及[杯色像素数](experiments/data/ch08_cup_pixels.csv) | Khazatsky 等，[*DROID: A Large-Scale In-The-Wild Robot Manipulation Dataset*](https://arxiv.org/html/2403.12945v2)。DROID 1.0.1，AUTOLab，2023-07-07 09:42:23 一局 | 论文第 1、3 节明确完整数据集使用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。三路画面裁成 4:3、缩小、按采集时刻重排并转码为 `ch08-droid-pour.mp4` 与 WebM。截帧加文字，首页转为网点画，提取时序和像素数作图 |
| 图 12.1、[PushT 录像](docs/assets/media/ch12-pusht.mp4)及 [WebM 版](docs/assets/media/ch12-pusht.webm) | Hugging Face LeRobot，[diffusion_pusht，046fc281b](https://huggingface.co/lerobot/diffusion_pusht/tree/046fc281b07dcb97b191aaf3d48b457347f3dabe) 的 `replay.mp4` | 模型库标注 Apache 2.0。MP4 与原片相同，WebM 为转码，网页裁切显示。拼图截取从 0 编号的第 10、55、89 帧，裁切、缩放并拼接。未分发权重。录像与本书的五组评测无逐局对应关系 |
| 图 12.8 | Jianlan Luo、Charles Xu、Jeffrey Wu、Sergey Levine，[*Precise and Dexterous Robotic Manipulation via Human-in-the-Loop Reinforcement Learning*](https://arxiv.org/html/2410.21845v1#A1.SS1)，2024，图 8–10 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。缩放三张照片并拼接，保留原英文标记，网页按任务显示对应区域 |
| 网页字体 | Google Noto Serif SC 与 JetBrains Mono。构建使用 `@fontsource-variable/noto-serif-sc`、`@fontsource-variable/jetbrains-mono` | SIL Open Font License 1.1。构建时原样复制所用字体文件，许可随站点保存在 `static/fonts/LICENSE-noto-serif-sc.txt` 与 `static/fonts/LICENSE-jetbrains-mono.txt` |

以上素材的权利人如有异议，请在仓库提 issue，我们会尽快替换或移除。
