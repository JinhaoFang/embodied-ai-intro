# 附录 A　装软件之前：版本、硬件与 Agent 入口

> 状态：修订草稿（2026-12-24），待审阅。见 [修订记录](../../CHANGELOG.md)。

## 1. 先定任务，再选后端和版本

**复现已有实验**时，跟随原报告和代码。**新建项目**时，先看任务是否支持拟用后端，再核对该版本的 Python、驱动与加速库。把彼此冲突的依赖放在独立环境中。

| 用途 | 已查的版本组合 | 复核重点 |
|---|---|---|
| 第 5、6 章 Franka 复现 | Isaac Sim 6.2.0 独立安装包 | 脚本直接调用 Isaac Sim，见[附录 B](appendix-b.md)的资产和物理设置 |
| 第 3 章读环境步 | Isaac Lab 代码快照 `06f2d42` | 跟踪该版本的 `step` 与重置次序 |
| 第 3 章 RoboDojo 示例 | Isaac Sim 5.1、Isaac Lab 2.3、Python 3.11 | 按基准对应版本检查，不套用 Franka 环境 |
| 第 1、2 章 RoboTwin 2.0 | `ea8b211`，依赖 `sapien==3.0.0b1` 和 `torch==2.4.1` | 快照限定了源码解释的范围，不能确定公开示范的生成版本 |
| 新项目选用 Isaac Lab 3.1.0 | [发布说明](https://github.com/isaac-sim/IsaacLab/releases/tag/v3.1.0)列出 Python 3.12、Newton 1.9.0 与 Isaac Sim 6.3 | 先核对所需任务的 Newton 支持。此版已弃用 Isaac Sim / Kit 执行路径，计划在 3.2 移除 |

独立使用 MuJoCo 或 Newton 时按各自的安装指南选版本。使用 GPU 实现还要核对所选求解器、MJX 或 MuJoCo Warp 的依赖。

## 2. 官方对 Isaac Sim 的硬件要求，以及自查

在实际部署系统检查。Windows 上可在任务管理器“性能”查看 CPU 物理内核、内存、GPU 专用显存和目标磁盘介质，在资源管理器看分区可用空间，用 `winver` 和 `nvidia-smi` 查系统及驱动。WSL 里的内存、核心数和磁盘视图可能与 Windows 宿主机不同。原生 Linux 上可运行以下只读命令。

```bash
nvidia-smi
free -g
df -h
cat /etc/os-release
lscpu
lsblk -o NAME,TYPE,ROTA,SIZE,MOUNTPOINT
```

用每插槽核心数乘插槽数估算物理核数，再用 `df` 的挂载点查实际安装盘。`ROTA=0` 表示系统报告非旋转介质，虚拟盘或阵列仍需核对底层硬件。

| 项目 | [Isaac Sim 6.2.0 官方要求](https://docs.isaacsim.omniverse.nvidia.com/6.2.0/installation/requirements.html)（x86_64） | 你的机器 | 满足？ |
|---|---|---|---|
| 操作系统 | Ubuntu 22.04 / 24.04，或 Windows 11 | | |
| CPU 核数 | 4 | | |
| 内存 | 32 GB | | |
| 显卡 | GeForce RTX 4080 | | |
| 显存 | 16 GB | | |
| 驱动 | Linux 595.58.03 / Windows 595.97 | | |
| 存储 | 50 GB SSD | | |

官方还有“推荐”和“理想”两档，见 Requirements 页。另外几条：没有 RT Core 的显卡（A100、H100）不支持；显存低于 16 GB 可能跑不动复杂场景；Isaac Lab 训练要额外的内存和显存；需要联网获取资产；官方表格里**没有列出 WSL2**，Isaac Sim 整体能不能在 WSL2 上用，没有读到明确声明。装好后可以运行官方的“兼容性检查器”再核对一次。

安装目录、系统盘缓存和模型资产可能占用不同分区。复现前分别检查余量，训练时另估并行环境所需内存和显存。

## 3. Agent 如何使用这些工具

按实际权限区分入口。同样叫 MCP，有的只查询文档，有的可以运行代码。

| 任务 | 可用入口 | 需要核对 |
|---|---|---|
| 查 Isaac Sim 6.2 文档 | 官方文档 MCP | 只能检索资料 |
| 执行 Franka 示例 | 自带 `python.bat` 或 `python.sh` 运行 standalone 脚本 | 文件读写、资产联网、运行上限 |
| 操作已启动的 Isaac Sim | Python Server 扩展 | 能执行代码，核对监听范围、认证与进程权限 |
| 操作 Blender | `bpy` 或 Blender Lab MCP | 官方提醒生成代码可以直接执行，宜隔离运行 |

运行脚本前先确认它会改哪些文件、是否联网和怎样停止。工具白名单无法限制仿真进程内部所有 Python 操作，需要用操作系统权限和沙箱隔离。安装软件、接受许可或开放服务前应取得对应授权。

## 4. 参考资料

完整列表与核验日期见 [resources.md](../resources.md) 的平台条目；MuJoCo 与 Newton 的更新依据分别见官方 [MuJoCo Releases](https://github.com/google-deepmind/mujoco/releases)、[Newton Releases](https://github.com/newton-physics/newton/releases)和 [Newton 安装指南](https://newton-physics.github.io/newton/latest/guide/installation.html)。
