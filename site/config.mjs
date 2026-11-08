/*
站点配置：页面清单、分篇、首页文案与六个问题的配色。build.mjs 只从这里读站点结构。
页面路径相对 docs/；章节标题取自各 Markdown 的一级标题，不在这里重复。
新增章节：加进对应篇的 pages；新增配套页：加进 companions。
*/

export const site = {
  name: "具身智能入门",
  tagline: "先看全景，再展开系统",
  description: "写给有 Python 与 AI 基础的读者：先建立具身智能的全景与知识主干，再逐层打开机器人原理、系统与核心能力。",
  url: "https://jinhaofang.github.io/embodied-ai-intro/",
  repo: "https://github.com/JinhaoFang/embodied-ai-intro",
  branch: "main",
  license: [
    ["正文 CC BY 4.0", "LICENSE-docs"],
    ["代码 MIT", "LICENSE"],
    ["第三方素材各依原有条款", "THIRD_PARTY.md"],
  ],
};

export const parts = [
  {
    id: "intro",
    name: "入门篇",
    range: "第 1–6 章",
    lede: "给闭环里的每个框起名字：观测、策略、控制、物理、示范与评测，各在哪里、怎样协同。",
    pages: ["chapters/ch01.md", "chapters/ch02.md", "chapters/ch03.md", "chapters/ch04.md", "chapters/ch05.md", "chapters/ch06.md"],
    appendix: ["chapters/appendix-a.md", "chapters/appendix-b.md", "chapters/appendix-c.md"],
  },
  {
    id: "core",
    name: "核心能力篇",
    range: "第 7–15 章",
    lede: "一句“把杯子拿来”背后的六个问题：每个问题怎样回答、没答好是什么样、能力从哪里学来。",
    pages: ["chapters/ch07.md", "chapters/ch08.md", "chapters/ch09.md", "chapters/ch10.md", "chapters/ch11.md",
      "chapters/ch12.md", "chapters/ch13.md", "chapters/ch14.md", "chapters/ch15.md"],
  },
];

export const nextStage = {
  name: "前沿方向",
  range: "第 16 章起 · 候选",
  lede: "由第 15 章必做里的路线说明决定先走哪条：语言模型 agent 控制机器人、真实部署，或更深的学习方法。",
  link: "roadmap.md",
};

export const companions = [
  { page: "knowledge-map.md", label: "知识地图", note: "整个领域的主干与板块" },
  { page: "glossary.md", label: "术语表", note: "白话定义、常见混淆、首见章", filter: true },
  { page: "resources.md", label: "资料索引", note: "论文、源码与核验记录", filter: true },
  { page: "roadmap.md", label: "学习路线", note: "三个阶段与章节契约" },
  { page: "experiments/README.md", label: "实验记录", note: "真实运行的日志与结果",
    children: ["experiments/ch05-pick-place-runs.md", "experiments/ch06-position-sweep.md"] },
];

export const maintainer = [{ page: "assets/FIGURES.md", label: "配图登记表" }];

export const chapterTags = {
  "chapters/ch07.md": ["overview"],
  "chapters/ch08.md": ["sense"],
  "chapters/ch09.md": ["task"],
  "chapters/ch10.md": ["motion"],
  "chapters/ch11.md": ["control", "exec"],
  "chapters/ch12.md": ["learn"],
  "chapters/ch13.md": ["learn"],
  "chapters/ch14.md": ["learn"],
  "chapters/ch15.md": ["overview"],
};

export const questions = [
  { id: "sense", name: "感知与状态估计", color: "#0072B2", chapters: ["chapters/ch08.md"], loop: "传感器与观测" },
  { id: "task", name: "任务规划", color: "#E69F00", chapters: ["chapters/ch09.md"], loop: "策略与决策" },
  { id: "motion", name: "运动规划", color: "#009E73", chapters: ["chapters/ch10.md"], loop: "策略与决策" },
  { id: "control", name: "控制", color: "#D55E00", chapters: ["chapters/ch11.md"], loop: "控制器" },
  { id: "exec", name: "执行", color: "#CC79A7", chapters: ["chapters/ch11.md"], loop: "物理 / 仿真器（含执行器）" },
  { id: "check", name: "结果检查", color: "#56B4E9", chapters: ["chapters/ch07.md", "chapters/ch06.md"], loop: "成功判定" },
];

export const offline = [
  { id: "learn", name: "能力从哪来", note: "示范与训练：模仿、试错、预训练", chapters: ["chapters/ch12.md", "chapters/ch13.md", "chapters/ch14.md"] },
  { id: "eval", name: "凭什么说它会了", note: "评测与能力边界", chapters: ["chapters/ch06.md", "chapters/ch15.md"] },
];

export const questionSource = { page: "chapters/ch07.md", header: "能力的名字" };
