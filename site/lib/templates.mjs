import { labAssets } from "./labs.mjs";
/*
页面模板：pageLayout（章节、附录、配套页）、homePage（首页）、notFound（404）。
shell 由 build.mjs 传入：config、list（全部页面）、bySrc、rel(from, to)、staticFiles、escapeHtml。
所有链接都写成相对地址，站点放在任何子路径下都能用。图标是内联 SVG（线宽 1.5，currentColor）。
视觉语言：世界是灰的，只有杯子有颜色（见 site.css 开头）。首页首屏是真机录像转成的网点画（home.js）；
armPlate() 是六个问题旁边那张机械臂拿杯子的线稿，标注挂在对应部件上，动画由 site.js 驱动。
*/

const ICON = {
  menu: '<path d="M4 7h16M4 12h10M4 17h16"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  sun: '<circle cx="12" cy="12" r="3.6"/><path d="M12 3v1.6M12 19.4V21M3 12h1.6M19.4 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1"/>',
  moon: '<path d="M19.5 14.6A7.6 7.6 0 0 1 9.4 4.5a7.6 7.6 0 1 0 10.1 10.1Z"/>',
  type: '<path d="M3.5 18 8 6l4.5 12M5.2 14h5.6M14.5 18l3-8 3 8M15.4 15.8h4.2"/>',
  github: '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
  arrowL: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  arrowR: '<path d="M4 12h16M14 6l6 6-6 6"/>',
  arrowUR: '<path d="M7 17 17 7M8 7h9v9"/>',
  check: '<path d="m4.5 12.5 4.5 4.5L19.5 6.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};

export function icon(name, size = 18) {
  return `<svg class="i i-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${ICON[name]}</svg>`;
}

const THEME_BOOT = `<script>(function(){try{var d=document.documentElement,t=localStorage.getItem("eai:theme"),f=localStorage.getItem("eai:font");d.dataset.theme=t==="dark"||t==="light"?t:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");if(f)d.dataset.font=f}catch(e){}})()</script>`;

const pad = (s) => String(s).padStart(2, "0");

function head(shell, { title, description, out, base: fixed }) {
  const { config, rel, staticFiles, escapeHtml } = shell;
  const base = fixed || rel(out, "");
  return `<!doctype html>
<html lang="zh-CN" data-theme="light"${shell.offline ? " data-offline" : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description || config.site.description)}">
<meta name="theme-color" content="#f1f0eb" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#161613" media="(prefers-color-scheme: dark)">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description || config.site.description)}">
<meta property="og:type" content="article">
<link rel="icon" href="${base}${staticFiles["favicon.svg"]}" type="image/svg+xml">
${THEME_BOOT}
<link rel="stylesheet" href="${base}${staticFiles["fonts.css"]}">
<link rel="stylesheet" href="${base}${staticFiles["site.css"]}">
<script defer src="${base}${staticFiles["site.js"]}"></script>
${labAssets(out, base, staticFiles)}${out === "" && !fixed ? `<link rel="stylesheet" href="${base}${staticFiles["home.css"]}"><script defer src="${base}${staticFiles["home.js"]}"></script>` : ""}
</head>`;
}

function topbar(shell, page, crumbs) {
  const { config, rel, staticFiles } = shell;
  const out = page ? page.out : "";
  const base = rel(out, "");
  return `<a class="skip" href="#main">跳到正文</a>
<header class="topbar" data-base="${base}">
  <div class="topbar-inner">
    ${page ? `<button class="icon-btn nav-toggle" type="button" aria-label="打开导航" aria-expanded="false">${icon("menu", 20)}</button>` : ""}
    <a class="brand" href="${base}${shell.offline ? "index.html" : ""}"><svg class="logo" viewBox="0 0 32 32" width="24" height="24" fill="none" aria-hidden="true"><path d="M3 28.5h26" stroke="currentColor" stroke-width="2"/><path d="M10 27 7 13l14-7" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 13V7h9v6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 12h7l-1.300 9h-4.400Z" fill="#f0be00"/></svg><span>${config.site.name}</span></a>
    ${crumbs ? `<nav class="crumbs" aria-label="位置">${crumbs}</nav>` : ""}
    <div class="top-actions">
      <button class="search-trigger" type="button" aria-label="搜索全站">${icon("search", 15)}<span>搜索</span><kbd>/</kbd></button>
      <button class="icon-btn" type="button" data-action="font" aria-label="调整字号" title="字号">${icon("type")}</button>
      <button class="icon-btn" type="button" data-action="theme" aria-label="切换深浅色" title="深浅色">${icon("sun")}${icon("moon")}</button>
      <a class="icon-btn hide-sm" href="${config.site.repo}" target="_blank" rel="noopener" aria-label="GitHub 仓库" title="GitHub">${icon("github")}</a>
    </div>
  </div>
  <div class="read-progress" aria-hidden="true">${page ? `<i class="rp-wire"></i><svg class="rp-hand" viewBox="0 0 22 22"><path class="rp-a" d="M11 3H5v9l2 4"/><path class="rp-b" d="M11 3h6v9l-2 4"/><path d="M11 3V-4"/></svg><svg class="rp-cup" viewBox="0 0 22 22"><path d="M5 7h12l-1.8 14H6.800Z" fill="var(--cup)"/><ellipse cx="11" cy="7" rx="6" ry="1.9" fill="var(--cup-in)"/></svg>` : ""}</div>
</header>`;
}

function sidebar(shell, page) {
  const { config, bySrc, rel } = shell;
  const link = (p, extra = "") => {
    const cur = p === page;
    const no = p.label ? `<span class="nav-no">${p.kind === "chapter" ? pad(p.label) : p.label}</span>` : `<span class="nav-no nav-dash">—</span>`;
    return `<li><a class="nav-item${cur ? " is-current" : ""}${extra}" href="${rel(page.out, p.out)}" data-page="${p.id}"${cur ? ' aria-current="page"' : ""}>` +
      `${no}<span class="nav-title">${p.navLabel}</span><span class="nav-check" aria-hidden="true">${icon("check", 13)}</span></a></li>`;
  };
  let html = `<aside class="sidebar" aria-label="全书导航"><div class="sidebar-scroll"><nav>`;
  html += `<ol class="nav-refs">${link(bySrc.get("roadmap.md"))}${link(bySrc.get("knowledge-map.md"))}</ol>`;
  const addParts = (parts, legacy) => parts.forEach((part, i) => {
    const open = part.pages.includes(page.src) || (part.appendix || []).includes(page.src) ||
      (page.kind === "doc" && !legacy && !i);
    html += `<details class="nav-part" data-part="${part.id}"${open ? " open" : ""}><summary><span class="nav-part-idx">${pad(i + 1)}</span><span class="nav-part-name">${part.name}</span>` +
      `<span class="nav-part-progress" data-part-progress="${part.id}"></span></summary><ol>`;
    html += part.pages.map((s) => link(bySrc.get(s))).join("");
    html += `</ol>`;
    if (part.appendix) html += `<div class="nav-sub">附录</div><ol>${part.appendix.map((s) => link(bySrc.get(s), " is-appendix")).join("")}</ol>`;
    html += `</details>`;
  });
  addParts(config.parts,false);
  html += '<div class="nav-sub">原版读本与附录</div>';
  addParts(config.archive,true);
  html += `<details class="nav-part" open><summary><span class="nav-part-idx">+</span><span class="nav-part-name">配套</span></summary><ol>`;
  for (const c of config.companions) {
    if (!["roadmap.md", "knowledge-map.md"].includes(c.page)) html += link(bySrc.get(c.page));
    if (c.children && (c.page === page.src || c.children.includes(page.src))) {
      html += c.children.map((s) => link(bySrc.get(s), " is-child")).join("");
    }
  }
  html += `</ol></details></nav></div></aside><div class="scrim" hidden></div>`;
  return html;
}

function tocInline(page) {
  const items = (page.toc || []).filter((h) => h.level === 2 && h.kind !== "brief");
  if (items.length < 3) return "";
  return `<details class="toc-inline"><summary><span class="mono-label">本页目录</span><small>${items.length} 节</small>${icon("plus", 14)}</summary><ol>` +
    items.map((h) => `<li><a href="#${h.id}"><span class="toc-no">${h.number || "·"}</span><span>${h.text}</span></a></li>`).join("") + `</ol></details>`;
}

function tocRail(page) {
  const items = (page.toc || []).filter((h) => h.level === 2 || (h.level === 3 && h.kind !== "ext"));
  if (items.length < 2) return `<aside class="toc" aria-hidden="true"></aside>`;
  const li = items.map((h) => `<li class="toc-l${h.level}${h.kind ? ` toc-${h.kind}` : ""}"><a href="#${h.id}" data-target="${h.id}">` +
    `${h.level === 2 ? `<span class="toc-no">${h.number || "·"}</span>` : ""}<span>${h.text}</span></a></li>`).join("");
  return `<aside class="toc" aria-label="本页目录"><div class="toc-inner"><div class="toc-head"><span class="mono-label">本页</span><span class="toc-pct" data-pct>00%</span></div>` +
    `<ol class="toc-list">${li}</ol><a href="#top" class="toc-top">${icon("arrowL", 13)}回到顶部</a></div></aside>`;
}

const TAG_NAMES = { overview: "全景", learn: "能力来源" };

function tagChips(shell, page) {
  const qs = shell.config.questions;
  return page.tags.map((t) => {
    const i = qs.findIndex((x) => x.id === t);
    return i >= 0
      ? `<span class="tag" style="--c:${qs[i].color}"><b>Q${i + 1}</b>${qs[i].name}</span>`
      : `<span class="tag tag-plain"><b>·</b>${TAG_NAMES[t] || t}</span>`;
  }).join("");
}

function statusPill(status) {
  if (!status) return "";
  return `<a class="status${status.pending ? " is-pending" : ""}" href="#version" title="${status.text.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/"/g, "&quot;")}">` +
    `${status.version}${status.pending ? "，待审阅" : ""}</a>`;
}

function chapterHeader(shell, page, x) {
  const part = page.part;
  const brief = x.brief.map((b, i) => {
    const isTask = /必做/.test(b.label);
    return `<div class="brief-item${isTask ? " is-task" : ""}"><div class="brief-label"><span class="brief-idx">${pad(i + 1)}</span><span>${b.labelHtml || b.label}</span></div>` +
      `<div class="brief-text">${b.html}</div>${b.meta ? `<div class="brief-meta">${b.meta}</div>` : ""}` +
      `${isTask && x.mustDoFound ? `<a class="brief-link" href="#must-do">去做这道题 ${icon("arrowR", 14)}</a>` : ""}</div>`;
  }).join("");
  const question = x.question ? `<div class="ch-question"><span class="q-mark">中心问题</span><p>${x.question}</p></div>` : "";
  const fold = x.overview || x.opening;
  const road = fold ? (x.intro.match(/<figure class="fig fig-roadmap"[\s\S]*?<\/figure>/) || [""])[0] : "";
  const guide = `${brief ? `<section class="brief"${fold ? "" : ' id="brief"'} aria-label="本章导读">${brief}</section>` : ""}
${x.intro ? `<div class="intro">${road ? x.intro.replace(road, "") : x.intro}</div>` : ""}`;
  const mins = page.minutes;
  const numeral = page.kind === "chapter" ? pad(page.label) : page.label;
  return `<header class="ch-hero">
  <div class="ch-kicker"><span>${part.name}</span><span class="kicker-no">${page.numberText}</span><span class="kicker-tags">${tagChips(shell, page)}</span></div>
  <div class="ch-headline">
    <span class="ch-numeral" aria-hidden="true">${numeral}</span>
    <h1 class="ch-title">${formatTitle(page.title)}</h1>
  </div>
  ${x.overview ? `<div class="ch-overview" role="group" aria-label="本章概览">${x.overview}</div>` : x.opening ? "" : question}
  <dl class="ch-meta">
    ${x.basis ? `<div class="ch-basis"><dt>读前基础</dt><dd>${x.basis}</dd></div>` : ""}
    <div><dt>阅读</dt><dd>约 ${mins} 分钟</dd></div>
    ${x.mustDo && x.mustDo.minutes ? `<div><dt>必做</dt><dd>约 ${x.mustDo.minutes} 分钟</dd></div>` : ""}
    ${page.parsed.status ? `<div><dt>版本</dt><dd>${statusPill(page.parsed.status)}</dd></div>` : ""}
  </dl>
</header>
${x.opening ? `<div class="opening prose">${x.opening}</div>` : ""}
${fold ? `${x.overview ? "" : question}
${road}
<details class="guide-fold" id="brief"><summary><span>这一章怎么走</span><small>位置、收获、${x.mustDo ? "必做、" : ""}前置</small>${icon("plus", 14)}</summary>${tocInline(page)}${x.overview ? question : ""}${guide}</details>` : `${tocInline(page)}
${guide}`}`;
}

function formatTitle(t) {
  const i = t.search(/[：:]/);
  if (i < 0) return `<span class="t-main">${t}</span>`;
  return `<span class="t-main">${t.slice(0, i)}</span><span class="t-sub">${t.slice(i + 1)}</span>`;
}

function pager(shell, page, nextNote) {
  const { rel } = shell;
  const cell = (p, dir) => p
    ? `<a class="pager-cell pager-${dir}" href="${rel(page.out, p.out)}"><span class="pager-dir">${dir === "prev" ? icon("arrowL", 14) + "上一章" : "下一章" + icon("arrowR", 14)}</span>` +
      `<span class="pager-no">${p.numberText}</span><span class="pager-title">${p.title}</span>${dir === "next" && nextNote ? `<span class="pager-note">${nextNote}</span>` : ""}</a>`
    : `<span class="pager-cell pager-empty"></span>`;
  return `<nav class="pager" aria-label="翻页">${cell(page.prev, "prev")}${cell(page.next, "next")}</nav>`;
}

function stripP(html) {
  return html.replace(/^<p>|<\/p>\s*$/g, "").trim();
}

export function pageLayout(shell, page, x) {
  const { config, escapeHtml } = shell;
  const isDoc = page.kind === "doc";
  const crumbs = isDoc
    ? `<span>配套</span><i>/</i><span class="crumb-cur">${page.navLabel}</span>`
    : `<span>${page.legacy ? "原版 · " : ""}${page.part.name}</span><i>/</i><span class="crumb-cur">${page.numberText}</span>`;
  x.mustDoFound = /id="must-do"/.test(x.content);
  const filter = page.companion && page.companion.filter
    ? `<div class="filter"><label>${icon("search", 16)}<input type="search" placeholder="输入词语筛选，表格只留匹配的行" data-filter></label><span class="filter-count" data-filter-count></span></div>`
    : "";
  const status = page.parsed.status;
  const body = isDoc
    ? `<header class="doc-hero"><div class="ch-kicker"><span>配套</span>${page.companion?.note ? `<span class="kicker-no">${page.companion.note}</span>` : ""}</div>` +
      `<h1 class="doc-title">${page.title}</h1><dl class="ch-meta"><div><dt>阅读</dt><dd>约 ${page.minutes} 分钟</dd></div>${status ? `<div><dt>版本</dt><dd>${statusPill(status)}</dd></div>` : ""}</dl>${filter}${tocInline(page)}</header>` +
      `<div class="prose${page.companion?.filter ? " is-filterable" : ""}">${page.noteHtml || ""}${x.content}</div>`
    : `${chapterHeader(shell, page, x)}<div class="prose">${x.content}${x.end ? x.end.html : ""}</div>`;
  const versionNote = status ? `<details class="version-note" id="version"><summary><span class="mono-label">关于这一版</span>${icon("plus", 14)}</summary><p>${x.statusHtml || escapeHtml(status.text)}</p></details>` : "";
  const foot = isDoc ? versionNote : `<footer class="ch-foot">
    <div class="done-row"><button type="button" class="done-btn" data-done="${page.id}"><span class="done-box">${icon("check", 14)}</span><span class="done-text">读完了，标记本章</span></button>
    <span class="done-hint">进度只保存在这台设备的浏览器里</span></div>
    ${versionNote}
    ${!page.legacy ? `<div class="edition-back"><a href="${shell.rel(page.out,"roadmap/")}">全书目录与选读路线</a></div>` : ""}
    ${!page.legacy && x.next ? `<div class="prose edition-next">${x.next}</div>` : ""}
    ${pager(shell, page, page.legacy && x.next ? stripP(x.next) : "")}
  </footer>`;
  const title = isDoc ? `${page.title} · ${config.site.name}` : `${page.legacy ? "原版 · " : ""}${page.numberText} ${page.title} · ${config.site.name}`;
  const description = x.summary || x.question?.replace(/<[^>]+>/g, "") || config.site.description;
  return `${head(shell, { title, description, out: page.out })}
<body class="${isDoc ? "page-doc" : "page-chapter"}" data-page="${page.id}">
${topbar(shell, page, crumbs)}
<div class="layout" id="top">
${sidebar(shell, page)}
<main class="main" id="main" tabindex="-1">
  <article class="article">
    ${body}
    ${foot}
  </article>
  ${siteFooter(shell, page.out)}
</main>
${tocRail(page)}
</div>
${overlays()}
</body>
</html>
`;
}

function overlays() {
  return `<div class="search-modal" hidden role="dialog" aria-modal="true" aria-label="搜索">
  <div class="search-box">
    <div class="search-input">${icon("search", 18)}<input type="search" placeholder="搜索章节、概念、术语" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div>
    <div class="search-results" role="listbox"></div>
    <div class="search-foot"><span><kbd>↑</kbd><kbd>↓</kbd> 选择</span><span><kbd>Enter</kbd> 打开</span><span class="search-stat"></span></div>
  </div>
</div>
<div class="lightbox" hidden role="dialog" aria-modal="true" aria-label="查看大图">
  <button class="lightbox-close icon-btn" type="button" aria-label="关闭">${icon("x", 22)}</button>
  <figure class="lightbox-fig"><img alt=""><figcaption></figcaption></figure>
</div>`;
}

function siteFooter(shell, out) {
  const { config, rel } = shell;
  const lic = config.site.license.map(([label, file]) => {
    const href = shell.offline
      ? rel(out, shell.bySrc.get("../" + file)?.out || file + ".txt")
      : `${config.site.repo}/blob/${config.site.branch}/${file}`;
    return `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
  }).join("");
  return `<footer class="site-footer"><div class="sf-inner"><div class="sf-brand"><span class="sf-name">${config.site.name}</span><span class="sf-tag">${config.site.tagline}</span></div>` +
    `<div class="sf-links">${lic}<a href="${rel(out, "figures/")}">配图登记表</a><a href="${config.site.repo}" target="_blank" rel="noopener">源码</a></div></div></footer>`;
}

const ANNO = {
  sense: { x: 452, y: 54, ax: 404, ay: 84, short: "杯子在哪" },
  task: { x: 40, y: 54, ax: 0, ay: 0, short: "先做什么" },
  motion: { x: 236, y: 132, ax: 424, ay: 166, short: "怎样过去" },
  control: { x: 40, y: 300, ax: 222, ay: 426, short: "怎样跟上" },
  exec: { x: 612, y: 150, ax: 566, ay: 298, short: "用对力" },
  check: { x: 612, y: 222, ax: 602, ay: 282, short: "拿到了吗" },
};

function armPlate(qs) {
  const anno = qs.map((q) => {
    const a = ANNO[q.id];
    const leader = a.ax ? `<path class="anno-lead" d="M${a.x + (a.x > 400 ? -6 : 120)} ${a.y - 4} L${a.ax} ${a.ay}"/><circle class="anno-pin" cx="${a.ax}" cy="${a.ay}" r="2.6"/>` : "";
    return `<g class="anno" data-q="${q.id}" tabindex="0" role="button" aria-label="问题 ${q.index}：${q.name}">${leader}` +
      `<rect class="anno-hit" x="${a.x - 8}" y="${a.y - 20}" width="136" height="38"/>` +
      `<rect class="anno-sw" x="${a.x}" y="${a.y - 11}" width="7" height="7" style="fill:${q.color}"/>` +
      `<text class="anno-no" x="${a.x + 13}" y="${a.y - 4}">Q${q.index}</text>` +
      `<text class="anno-name" x="${a.x + 36}" y="${a.y - 4}">${q.name}</text>` +
      `<text class="anno-short" x="${a.x + 13}" y="${a.y + 13}">${a.short}</text></g>`;
  }).join("");
  const steps = ["找到杯子", "移到杯前", "合拢夹爪", "抬起确认"].map((s, i) =>
    `<text class="step" data-step="${i}" x="54" y="${92 + i * 22}"><tspan class="step-no">${i + 1}</tspan>  ${s}</text>`).join("");
  const hatch = Array.from({ length: 33 }, (_, i) => `M${44 + i * 20} 474l-12 14`).join("");
  return `<svg class="arm" viewBox="0 0 760 560" role="img" aria-label="线稿：机械臂从桌上拿起一只杯子，六个问题的标注分别指向相机、任务列表、规划路径、关节、夹爪和结果">
  <defs>
    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" class="grid-line"/></pattern>
    <marker id="tick" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="6" markerHeight="6"><path d="M0 3h6" class="dim"/></marker>
  </defs>
  <rect width="760" height="560" fill="url(#grid)" class="grid-bg"/>
  <g class="ground"><path d="M30 474H730"/><path class="hatch" d="${hatch}"/></g>
  <g class="q-task">
    <rect class="panel" x="40" y="70" width="150" height="104"/>
    ${steps}
  </g>
  <g class="q-sense">
    <path class="mount" d="M404 30v44"/>
    <rect class="cam" x="388" y="74" width="32" height="20"/><circle class="cam-lens" cx="404" cy="98" r="5"/>
    <path class="cone" d="M404 103 L486 352 M404 103 L614 352"/>
    <ellipse class="belief" cx="540" cy="352" rx="64" ry="22"/>
    <path class="cross" d="M530 352h20M540 342v20"/>
  </g>
  <g class="table"><path d="M420 374H660"/><path d="M420 381H660" class="thin"/><path d="M440 381V474M640 381V474"/></g>
  <g class="cup-g"><g class="cup"><path d="M522 330h36l-4 44h-28z"/><path d="M558 340c10 0 12 18 0 20" class="thin"/></g></g>
  <path class="plan q-motion" d=""/>
  <g class="robot">
    <path class="plinth" d="M180 474V444h100v30"/><path class="thin" d="M192 444v-10h76v10"/>
    <g class="q-control"><path class="arc arc1" d=""/><path class="arc arc2" d=""/>
      <text class="ang ang1" x="0" y="0"></text><text class="ang ang2" x="0" y="0"></text></g>
    <path class="link link1" d=""/><path class="link link2" d=""/><path class="link-in link1i" d=""/><path class="link-in link2i" d=""/>
    <circle class="joint j0" r="9"/><circle class="joint j1" r="7"/><circle class="joint j2" r="5"/>
    <g class="grip q-exec"><path class="palm" d=""/><path class="finger f1" d=""/><path class="finger f2" d=""/></g>
    <g class="force q-exec"><path class="farrow fa1" d=""/><path class="farrow fa2" d=""/></g>
  </g>
  <g class="q-check verdict"><circle cx="602" cy="296" r="13"/><path d="m595 296 5 5 9-10"/></g>
  <g class="dims"><path d="M230 500H540" marker-start="url(#tick)" marker-end="url(#tick)"/><text x="380" y="516">0.31 m</text></g>
  ${anno}
</svg>`;
}

export function homePage(shell, qs) {
  const { config, bySrc, rel, list } = shell;
  const guide = bySrc.get("roadmap.md");
  const qById = new Map(config.questions.map((q, i) => [q.id, { ...q, index: i + 1 }]));
  const row = (p) => {
    const x = p.extract;
    const qc = p.tags.filter((t) => qById.has(t)).map((t) => qById.get(t));
    return `<li><a class="row" href="${rel("", p.out)}" data-page="${p.id}">
      <span class="row-no">${pad(p.label)}<i>${icon("check", 14)}</i></span>
      <span class="row-title">${p.title.replace(/[：:].*$/, "")}<small>${p.title.includes("：") ? p.title.replace(/^[^：]*：/, "") : ""}</small></span>
      <span class="row-q">${x.summary ? shell.escapeHtml(x.summary) : x.question || ""}</span>
      <span class="row-meta">${qc.length ? `<span class="row-tags">${qc.map((q) => `<b style="--c:${q.color}" title="${q.name}">Q${q.index}</b>`).join("")}</span>` : ""}<span>${p.minutes} 分钟</span></span>
      <span class="row-go">${icon("arrowR", 16)}</span>
    </a></li>`;
  };
  const catalog = parts => parts.map((part, i) => {
    const apps = (part.appendix || []).map((s) => bySrc.get(s));
    return `<section class="part-block" id="part-${part.id}">
      <header class="part-head"><span class="part-index">${pad(i + 1)}</span><h3>${part.name}</h3><span class="part-range">${part.range}</span><p>${part.lede}</p>
        <div class="part-meter" data-part-meter="${part.id}" data-total="${part.pages.length}"><span class="pm-text">0 / ${part.pages.length}</span><span class="pm-bar"><i></i></span></div></header>
      <ol class="rows">${part.pages.map((s) => row(bySrc.get(s))).join("")}</ol>
      ${apps.length ? `<div class="appendix-row"><span class="mono-label">附录</span>${apps.map((p) => `<a href="${rel("", p.out)}" data-page="${p.id}"><b>${p.label}</b>${p.title.replace(/[：:].*$/, "")}</a>`).join("")}</div>` : ""}
    </section>`;
  }).join("");
  const six = qs.map((q, i) => `<div class="six-item"><button class="six-tab${i === 0 ? " is-active" : ""}" type="button" aria-expanded="${i === 0}" data-q="${q.id}"><span class="six-num">${q.index}</span><span class="six-name">${q.name}</span></button>
    <div class="six-panel${i === 0 ? " is-active" : ""}" data-q="${q.id}"${i === 0 ? "" : " hidden"}><p class="six-question">${q.question}</p><p class="six-analogy">换成你自己去厨房拿杯子：${q.analogy}</p>
      <p class="six-links">${q.chapters.map((s) => { const p = bySrc.get(s); return `<a href="${rel("", p.out)}">${p.numberText}　${p.title.replace(/[：:].*$/, "")}${icon("arrowR", 14)}</a>`; }).join("")}</p></div></div>`).join("");
  const offline = config.offline.map((o) => `<div class="off-item"><p class="off-name">${o.name}</p><p class="off-note">${o.note}</p><p class="off-links">${o.chapters.map((s) => { const p = bySrc.get(s); return `<a href="${rel("", p.out)}">第 ${p.label} 章</a>`; }).join("")}</p></div>`).join("");
  const comps = config.companions.map((c, i) => { const p = bySrc.get(c.page); return `<a class="comp" href="${rel("", p.out)}"><span class="comp-idx">${pad(i + 1)}</span><span class="comp-name">${c.label}</span><span class="comp-note">${c.note}</span>${icon("arrowUR", 16)}</a>`; }).join("");
  const first = bySrc.get(config.parts[0].pages[0]);

  return `${head(shell, { title: `${config.site.name} · ${config.site.tagline}`, description: config.site.description, out: "" })}
<body class="page-home">
${topbar(shell, null, "")}
<main id="main" tabindex="-1">
<section class="hero">
  <div class="pour" data-pour="assets/media/ch08-droid-pour.mp4"><canvas aria-hidden="true"></canvas><noscript><img src="assets/fig-8-1-regrasp.jpg" alt="真机抓杯子的五个时刻"></noscript></div>
  <div class="hero-text">
    <h1 class="hero-title"><span>具身智能</span><span>入门</span></h1>
    <p class="hero-lede">夹爪张开，黄杯子还留在桌上。第二次，它终于把杯子拿了起来。是谁决定再抓一次的？沿着这个动作，看看人怎样教、机器怎样学，又怎样知道自己做到了。</p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="${rel("", first.out)}" data-continue><span data-continue-text>从第 1 章开始</span>${icon("arrowR", 17)}</a>
      <a class="btn btn-line" href="#chapters">全书 20 章</a>
      <a class="btn btn-line" href="${rel("", guide.out)}">按兴趣选读</a>
    </div>
    <p class="hero-continue" data-continue-note hidden></p>
  </div>
  <p class="pour-note"><span class="live-note">真机录像，逐格转成网点，只有杯子保留颜色。<strong>移入鼠标或按住画面，看原片。</strong></span><span class="still-note">真机抓杯子的五个时刻。</span>取自 DROID 公开数据集，CC BY 4.0</p>
</section>

<section class="band six" id="six">
  <div class="wrap">
    <header class="band-head"><h2>一句“把杯子拿来”，<br>背后有六个问题</h2>
    <p>相机拍到的是杯子刚才的位置，手指合上时它可能已经滑走。选一个问题，看看该去哪里找证据。</p></header>
    <div class="six-grid">
      <figure class="hero-plate">${armPlate(qs)}</figure>
      <div class="six-list">${six}</div>
    </div>
    <div class="offline-items">${offline}</div>
  </div>
</section>

<section class="band catalog" id="chapters">
  <div class="wrap">
    <header class="band-head"><h2>全书目录</h2><p>前六章先认识这个领域。接下来可以逐章读，也可以从一个感兴趣的问题进入。章节末尾可标记阅读进度。</p></header>
    ${catalog(config.parts)}
    <details class="old-catalog" id="original">
      <summary>原版 15 章与三份实践附录</summary>
      ${catalog(config.archive)}
    </details>
  </div>
</section>

<section class="band comps-band">
  <div class="wrap">
    <header class="band-head"><h2>读的时候随手查</h2></header>
    <div class="comps">${comps}</div>
  </div>
</section>
${siteFooter(shell, "")}
</main>
${overlays()}
</body>
</html>
`;
}

export function notFound(shell) {
  const { config } = shell;
  const base = new URL(config.site.url).pathname;
  return `${head(shell, { title: `找不到页面 · ${config.site.name}`, out: "", base })}
<body class="page-404">
<main class="nf"><p class="mono-label">404 · 没有这一页</p><h1>这一页不在这里</h1><p>可能是章节改了名字。回到首页，或者用搜索找找。</p><a class="btn btn-primary" href="${base}">回到首页 ${icon("arrowR", 17)}</a></main>
</body>
</html>
`;
}
