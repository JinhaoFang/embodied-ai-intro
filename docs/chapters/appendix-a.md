# 附录 A　装软件之前：版本、硬件与 Agent 入口

> 状态：草稿（2026-10-18），内容原为第 3 章第 7、8 节，移到这里是因为它们是随时要回来查的参考资料，而且变化最快。学习者尚未审阅。

第 3 章按职责讲清了物理引擎、仿真器、学习框架与基准的分工。真正动手装之前，还要回答三个实际问题：装哪个版本？我的机器够不够？要不要让 agent 替我操作？这份附录按这个顺序回答。**这里的版本号和硬件数字变化很快，使用前都要回到官方页面确认。**

## 1. 版本地图（MuJoCo、Newton 于 2026-11-06 复查；其余沿用原核对日期）

平台版本变化很快：**这一节所有数字，使用前都要回到官方页面确认。**

| 项目 | 状态 | 说明 |
|---|---|---|
| Isaac Sim | 6.2.0（2026-10-14 发布）；此前 6.1.0（2026-09-10） | 官方文档站里 6.2.0 是推荐版本 |
| Isaac Lab | 最新正式标签 v3.0.0-EA（2026-09-16，对应 Isaac Sim 6.1）；开发主线对应 Isaac Sim 6.2；v2.3.X 对应 Isaac Sim 4.5–5.1 | 选 Isaac Lab 版本就是选 Isaac Sim 版本 |
| RoboDojo | Isaac Sim 5.1 + Isaac Lab 2.3，Python 3.11 | 要用 RoboDojo，就不要装最新的 Isaac Sim 6.x |
| RoboTwin 2.0 | 主分支 commit ea8b211（2026-09-24）；依赖 `sapien==3.0.0b1`、`torch==2.4.1` | 第 1、2 章读过的代码至今没有变化 |
| MuJoCo | 3.17.0（2026-10-22 发布，2026-11-06 查官方 Releases） | C/C++ 与 Python 物理接口；GPU 实现另查 MJX、MuJoCo Warp 的配套要求 |
| Newton | v1.7.0（2026-10-14 发布，2026-11-06 查官方 Releases） | 可独立使用；安装按其对应版本指南，不套用 Isaac Sim 的整套要求；`latest` 文档可能描述开发版 |
| Blender | 5.2.2 LTS（2026-09-15） | `pip install bpy`（5.2.2）只支持 Python 3.13；官方 MCP 要求 Blender 5.1 以上 |

**由此得出一条实用规则**：先决定要跑哪个基准，再倒推 Isaac Sim 和 Isaac Lab 的版本；不要先装最新版。Python 版本也不同（Isaac Lab 3.0 标 3.12，RoboDojo 标 3.11），要用各自独立的虚拟环境。

## 2. 官方对 Isaac Sim 的硬件要求，以及自查

先在终端运行下面四条，把结果填进下表的“你的机器”一列（WSL 里 `nvidia-smi` 可能不在 PATH 里，可以试 `/usr/lib/wsl/lib/nvidia-smi`）：

```bash
nvidia-smi
free -g
df -h
cat /etc/os-release
```

| 项目 | 官方最低（最新版 Requirements 页，x86_64） | 你的机器 | 满足？ |
|---|---|---|---|
| 操作系统 | Ubuntu 22.04 / 24.04，或 Windows 11 | | |
| CPU 核数 | 4 | | |
| 内存 | 32 GB | | |
| 显卡 | GeForce RTX 4080 | | |
| 显存 | 16 GB | | |
| 驱动 | Linux 595.58.03 / Windows 595.97 | | |
| 存储 | 50 GB SSD | | |

官方还有“推荐”和“理想”两档，见 Requirements 页。另外几条：没有 RT Core 的显卡（A100、H100）不支持；显存低于 16 GB 可能跑不动复杂场景；Isaac Lab 训练要额外的内存和显存；需要联网获取资产；官方表格里**没有列出 WSL2**，Isaac Sim 整体能不能在 WSL2 上用，没有读到明确声明。装好后可以运行官方的“兼容性检查器”再核对一次。

**默认缓存位置**：在 Windows 上，Isaac Sim 6.2 的着色器缓存和扩展数据默认写在 `%LOCALAPPDATA%\ov`（上限 4000 MB），不在安装目录里。系统盘紧张的话，装之前就要想好：官方页面没给修改说明，可行的做法是关闭应用后把整个目录移到别的盘，并在原位置建目录联接。这是作者从启动日志里观察到的，不是官方文档的说明。

本手册只给出官方要求和自查方法，不记录作者的本机配置。第 5、6 章的运行用的是 Isaac Sim 6.2.0 的 Windows 官方安装包；Isaac Lab、RoboTwin、RoboDojo 没有安装。

## 3. Agent 如何使用这些工具

现在更常见的做法，是让 coding agent（Claude Code、Codex CLI 这类能读文档、写代码、跑命令的 AI 程序）替你去操作仿真工具。agent 够到这些工具，大致有三条路（作者的归纳）：**写 Python 脚本并运行**、**在终端敲命令**、**通过 MCP 连接服务**。官方没有说哪一种更好，各取所需。下表是各工具官方实际提供的入口（“没找到”只表示作者没在官方文档和仓库里搜到）：

| 工具 | 写代码 | 敲命令 | MCP | 官方给 agent 的说明 |
|---|---|---|---|---|
| Isaac Sim 6.2 | standalone Python 脚本，可无头运行 | `python.bat`（Linux 是 `python.sh`）运行脚本；`isaac-sim.sh --no-window` 无窗口启动 | 官方 MCP，只查文档 | 官方 Agent Skills（`v6.2.0` 标签下 44 个技能）、`AGENTS.md` |
| Isaac Lab（`develop` 分支） | Python 里的 `train`、`play` 函数 | `uv run isaaclab train` | 没找到 | 17 个面向用户的 skills |
| MuJoCo | `mujoco` Python 接口，加载模型、推进物理 | 官方查看器与渲染入口 | 官方没找到（2026-10-15 检索） | 未更新检索 |
| Newton | Python API，可独立加载模型并驱动仿真 | 官方示例入口见 Newton README | 未核对 | 未核对 |
| Blender 5.2 | `bpy`（`pip install bpy`，只支持 Python 3.13） | `blender -b -P 脚本` | 官方：Blender Lab 的 MCP | 未查 |
| RoboTwin | Python 项目 | `scripts/eval_policy.sh`（加 `--dry-run` 只检查计划、不启动） | 没找到 | 没找到 |
| LeRobot | Python 库 | 21 个 `lerobot-*` 命令 | 没找到 | `AGENT_GUIDE.md` |

三件事要留心：

1. **Isaac Sim 的官方 MCP 只查文档，不能操作仿真器。** 能让 agent 操作正在运行的 Isaac Sim 的，是官方的 Python Server 扩展：它在本机开一个套接字，收到 Python 代码就执行；默认只监听本机（127.0.0.1:8226），认证默认是关的。另一条路是 agent 自己写脚本再运行。
2. **这些入口本质上都是“让 agent 在你的机器上执行代码”。** 官方自己也这么提醒：Isaac Sim 的 skills 页说，工具白名单管不住仿真器进程里跑的 Python，真正的边界是操作系统的沙箱；Blender 官方 MCP 页说，它会在没有任何防护的情况下执行 LLM 生成的代码，建议在虚拟机里用。运行之前，先看清它要执行什么、在哪里执行。
3. **安装软件、接受许可协议，要你本人确认。** 这是本仓库的规则（`AGENTS.md`）；NVIDIA 官方的安装 skill 也要求先问你再动手，只是没有本仓库这么严。

## 4. 参考资料

完整列表与核验日期见 [resources.md](../resources.md) 的平台条目；MuJoCo 与 Newton 的更新依据分别见官方 [MuJoCo Releases](https://github.com/google-deepmind/mujoco/releases)、[Newton Releases](https://github.com/newton-physics/newton/releases)和 [Newton 安装指南](https://newton-physics.github.io/newton/latest/guide/installation.html)。
