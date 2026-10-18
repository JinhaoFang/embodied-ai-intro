# 许可与第三方素材

本仓库分三部分授权：

| 内容 | 许可 | 文件 |
|---|---|---|
| 代码：`experiments/`、`figures/`、`tools/`、`website/` 里的脚本、样式与配置 | MIT | [`LICENSE`](LICENSE) |
| 正文与原创配图：`docs/` 里的 Markdown，`docs/assets/` 里由代码生成的 SVG | 知识共享署名 4.0 国际（CC BY 4.0） | [`LICENSE-docs`](LICENSE-docs) |
| 下表列出的第三方素材 | 各自原有的条款，**不在上面两项许可之内** | — |

转载或改编正文时，请注明来源（“具身智能入门”及仓库链接）并说明是否做过修改。

## 第三方素材

| 素材 | 来源 | 条款与说明 |
|---|---|---|
| `experiments/ch05_pick_place_variants.py` | 改写自 NVIDIA Isaac Sim 6.2.0 官方示例 `pick_place.py` | Apache License 2.0，文件头保留了 NVIDIA 的版权声明；改写部分同样按 Apache-2.0 提供 |
| 图 1.4、图 4.4（`docs/assets/fig-1-4-*.png`、`fig-4-4-*.png`）与 `experiments/data/ch04_place_empty_cup_15950-15959.csv` | Hugging Face 数据集 `lerobot/robotwin_unified` 的视频帧和关节数值（第 15950–15959 局） | LeRobot 文档称该数据集为 Apache 2.0，数据集页面本身没有许可证说明。这里只取了 16 张缩略帧和 10 局数值，用于教学讲解 |
| 图 5.2、图 5.4、图 5.5（`docs/assets/fig-5-2-*.png`、`fig-5-4-*.png`、`fig-5-5-*.png`） | NVIDIA Isaac Sim 6.2.0 的软件界面与视口截图，场景使用 NVIDIA 官方 Franka 资产 | Isaac Sim 软件及其界面的权利归 NVIDIA 所有；官方资产清单称 Franka 资产为 Apache 2.0。截图用于教学讲解 |

以上素材的权利人如有异议，请在仓库提 issue，我们会尽快替换或移除。
