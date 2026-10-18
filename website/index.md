---
title: 沿着一个闭环，六章入门
description: 写给有 Python 与 AI 基础的读者：沿着一个闭环，六章入门具身智能。
hide:
  - navigation
  - toc
  - path
---

<div class="hero" markdown>

<p class="hero__kicker">入门篇 · 六章 · 草稿 v0.1</p>

# 具身智能入门 { .hero__title }

<p class="hero__lede">你已经会 Python、懂一些 AI。这一篇带你走进机器人：沿着“看 → 想 → 动 → 世界变了 → 再看”这个闭环，每章打开其中一块，每章一个亲手做的任务。</p>

<p class="hero__actions" markdown>
[开始阅读第 1 章](chapters/ch01.md){ .md-button .md-button--primary }
[先看知识地图](knowledge-map.md){ .md-button }
</p>

</div>

<figure class="course-map" markdown>

![课程地图：策略输出动作，控制器把它变成力矩，物理与仿真器推进世界，传感器交回观测，构成闭环；成功判定读真值、按任务规则判分，评测汇总成功率；示范经训练得到策略的参数。每个框标出讲它的章](assets/fig-0-course-map.svg)

<figcaption>课程地图　六章沿着一个闭环展开。框里写着讲它的章；每章开头都用同一张图标出“本章在哪”。</figcaption>

</figure>

## 六章与一份附录 { .section-title }

<div class="grid cards chapter-cards" markdown>

-   <span class="card__no">第 1 章</span>

    **[从 AI 到具身智能](chapters/ch01.md)**

    具身智能和你熟悉的 AI 差在哪？一个任务的闭环长什么样，成功由谁判定？

    <span class="card__task">必做　看一局示范回放 · 30 分钟 · 零安装</span>

-   <span class="card__no">第 2 章</span>

    **[动作怎样变成物理运动](chapters/ch02.md)**

    策略输出的 14 个数，怎样变成关节转动、杯子被夹住？

    <span class="card__task">必做　算逆解、找干活的关节 · 25 分钟 · Python 3</span>

-   <span class="card__no">第 3 章</span>

    **[仿真工具链](chapters/ch03.md)**

    Isaac Sim、Isaac Lab、RoboTwin、RoboDojo 各管哪一层？

    <span class="card__task">必做　Isaac Sim 里看落体与穿透 · 50 分钟</span>

-   <span class="card__no">第 4 章</span>

    **[从专家示范到学习策略](chapters/ch04.md)**

    专家、示范、训练集、策略是什么关系？示范成功为什么不等于学会？

    <span class="card__task">必做　你来当策略 · 40 分钟 · 零安装</span>

-   <span class="card__no">第 5 章</span>

    **[从任务到评测，完整走一遍](chapters/ch05.md)**

    一局抓取放置从开局到判分怎样串起来？“完成”为什么不等于“成功”？

    <span class="card__task">必做　先预测，再运行 4 个改动 · 50 分钟</span>

-   <span class="card__no">第 6 章</span>

    **[只改一处，量出成功率](chapters/ch06.md)**

    “这个专家有多可靠”要多少、什么样的证据才能说？下一步研究什么？

    <span class="card__task">必做　审一份报告，写下实验设计 · 45 分钟</span>

</div>

<p class="appendix-line" markdown>还有 [附录 A　装软件之前](chapters/appendix-a.md)：版本、硬件自查，以及让 agent 替你操作工具前要知道的事。</p>

## 怎么读 { .section-title }

<div class="grid principles" markdown>

<div markdown>
**按顺序读**

第 1–4 章用公开基准 RoboTwin 2.0 的“把空杯放到杯垫上”贯穿；第 5–6 章换成 Isaac Sim 的 Franka 抓取放置，能亲手改、亲手跑。
</div>

<div markdown>
**每章一个必做**

约 25–50 分钟，有可核对的产出。第 1、2、4、6 章零安装或只需 Python 3；第 3、5 章要用 Isaac Sim，没有显卡也有替代路径。
</div>

<div markdown>
**证据分开写**

作者的归纳、按源码画的结构、脚本的计算、真实运行的结果分开写，图的右下角有证据标签，依据集中在[资料索引](resources.md)。
</div>

<div markdown>
**边界写在明处**

入门篇没有训练任何学习策略，所有运行都在仿真里。每章末尾的“当前局限”写清没做到的事。
</div>

</div>
