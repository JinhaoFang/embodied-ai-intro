---
title: 先看全景，再展开系统
description: 写给有 Python 与 AI 基础的读者：先建立领域全景与知识主干，再沿六章展开原理、系统与能力证据。
hide:
  - navigation
  - toc
  - path
---

<div class="hero" markdown>

<p class="hero__kicker">入门篇 · 六章 · 教学结构修订草稿</p>

# 具身智能入门 { .hero__title }

<p class="hero__lede">你已经会 Python、懂一些 AI。这一篇先帮你建立具身智能的全景与知识主干，再展开身体、仿真和学习，最后理解系统怎样协同、能力怎样验证。每次深入之前，先知道这一部分为什么值得学。</p>

<p class="hero__actions" markdown>
[先看知识地图](knowledge-map.md){ .md-button .md-button--primary }
[阅读第 1 章](chapters/ch01.md){ .md-button }
</p>

</div>

<figure class="course-map" markdown>

![课程地图：策略输出动作，控制器把它变成力矩，物理与仿真器推进世界，传感器交回观测，构成闭环；成功判定读真值、按任务规则判分，评测汇总成功率；示范经训练得到策略的参数。每个框标出讲它的章](assets/fig-0-course-map.svg)

<figcaption>课程地图　先看全景，再展开原理、系统与证据。此图表示运行闭环；领域全景还包括任务与身体、能力来源和能力边界。</figcaption>

</figure>

## 六章与实践参考 { .section-title }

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

    MuJoCo、Newton 负责哪一层？与仿真应用、学习框架怎样组合？

    <span class="card__task">必做　Isaac Sim 里看落体与穿透 · 50 分钟</span>

-   <span class="card__no">第 4 章</span>

    **[从专家示范到学习策略](chapters/ch04.md)**

    专家、示范、训练集、策略是什么关系？示范成功为什么不等于学会？

    <span class="card__task">必做　你来当策略 · 40 分钟 · 零安装</span>

-   <span class="card__no">第 5 章</span>

    **[机器人系统怎样协同，又会在哪里失败](chapters/ch05.md)**

    信息、动作、反馈和判分怎样协同？失败时沿哪一段查原因？

    <span class="card__task">必做　分析失败，迁移到新任务 · 25 分钟 · 零安装</span>

-   <span class="card__no">第 6 章</span>

    **[怎样判断机器人学会了，又能泛化到哪里](chapters/ch06.md)**

    离线预测、闭环成功和变化后的表现，分别能支持什么能力结论？

    <span class="card__task">必做　补证据，提出评测问题 · 25 分钟 · 零安装</span>

</div>

<p class="appendix-line" markdown>实践时按需查阅：[附录 A　装软件之前](chapters/appendix-a.md)、[附录 B　Franka 抓取放置](chapters/appendix-b.md)、[附录 C　位置扫描与实验设计](chapters/appendix-c.md)。</p>

## 怎么读 { .section-title }

<div class="grid principles" markdown>

<div markdown>
**先立主干**

从知识地图开始，明确每章的位置与作用。案例帮助理解关系；读完换一个任务，看看同样的解释怎样成立。
</div>

<div markdown>
**每章一个必做**

约 25–50 分钟，有可核对的产出。第 1、2、4、5、6 章零安装或只需 Python 3；第 3 章需 Isaac Sim，也提供替代路径。操作与实验细节在附录。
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
