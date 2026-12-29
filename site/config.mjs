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

// 新读本沿用第一章已交付的路径，原版网址、锚点和完成标记独立保留。
const chapters = (first, last) => Array.from({length:last-first+1},
  (_,i) => "chapters/pilot/ch"+String(first+i).padStart(2,"0")+".md");

export const parts = [
  { id:"field", name:"领域全景", range:"第 1–6 章", pages:chapters(1,6),
    lede:"从电梯门口走到餐桌旁。看不同的身体能干什么，机器人跟谁学，哪些任务已经试过。" },
  { id:"principles", name:"共同原理", range:"第 7–12 章", pages:chapters(7,12),
    lede:"相机认出了杯子，手却抓空了。沿着坐标、时间和接触，查出错在了哪一步。" },
  { id:"methods", name:"方法与模型", range:"第 13–18 章", pages:chapters(13,18),
    lede:"从跟人学、自己试，到听懂要求、预测后果和调用技能。带着同一个难题读不同团队的论文。" },
  { id:"practice", name:"现场与实践", range:"第 19–20 章", pages:chapters(19,20),
    lede:"一场演示结束以后，谁还需要在旁边守着？从实际使用条件和逐次记录出发，决定下一步该验证什么。" },
];

export const archive = [
  {
    id: "intro",
    name: "入门篇",
    range: "第 1–6 章",
    lede: "从一次放杯子开始，追踪指令如何变成动作，哪些记录能证明任务完成。",
    pages: ["chapters/ch01.md", "chapters/ch02.md", "chapters/ch03.md", "chapters/ch04.md", "chapters/ch05.md", "chapters/ch06.md"],
    appendix: ["chapters/appendix-a.md", "chapters/appendix-b.md", "chapters/appendix-c.md"],
  },
  {
    id: "core",
    name: "核心能力篇",
    range: "第 7–15 章",
    lede: "同一句“把杯子拿来”，失败可能出在六个环节。逐项改变条件，看看证据指向哪里。",
    pages: ["chapters/ch07.md", "chapters/ch08.md", "chapters/ch09.md", "chapters/ch10.md", "chapters/ch11.md",
      "chapters/ch12.md", "chapters/ch13.md", "chapters/ch14.md", "chapters/ch15.md"],
  },
];

export const companions = [
  { page: "knowledge-map.md", label: "知识地图与技术路线", note: "从同一任务比较学习方法、模型与系统分工" },
  { page: "glossary.md", label: "术语表", note: "白话定义、常见混淆、首见章", filter: true },
  { page: "resources.md", label: "资料索引", note: "论文、源码与核验记录", filter: true },
  { page: "roadmap.md", label: "学习路线", note: "全书目录、选读路线与原版索引" },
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
  { id: "sense", name: "感知与状态估计", color: "#0072B2", chapters: chapters(7,8), loop: "传感器与观测" },
  { id: "task", name: "任务规划", color: "#E69F00", chapters: chapters(11,11), loop: "策略与决策" },
  { id: "motion", name: "运动规划", color: "#009E73", chapters: chapters(9,9), loop: "策略与决策" },
  { id: "control", name: "控制", color: "#D55E00", chapters: chapters(10,10), loop: "控制器" },
  { id: "exec", name: "执行", color: "#CC79A7", chapters: chapters(12,12), loop: "物理 / 仿真器（含执行器）" },
  { id: "check", name: "结果检查", color: "#56B4E9", chapters: chapters(19,20), loop: "成功判定" },
];

export const offline = [
  { id: "learn", name: "能力从哪来", note: "示范与训练：模仿、试错、预训练", chapters: chapters(13,16) },
  { id: "eval", name: "凭什么说它会了", note: "评测与能力边界", chapters: [...chapters(6,6), ...chapters(19,20)] },
];

export const questionSource = { page: "chapters/ch07.md", header: "能力的名字" };
