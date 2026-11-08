/*
站点构建：把 docs/ 里的 Markdown 按网页阅读习惯重组成静态站点，输出到 build/site/。
用法：cd site && npm ci && node build.mjs            构建（有断链或结构警告时退出码为 1）
      node build.mjs --serve [--port 8000]           构建并本地预览，docs/ 或 site/ 改动后自动重建
结构：config.mjs 页面清单与首页数据；lib/structure.mjs 读章节约定结构；lib/markdown.mjs 渲染规则；
      lib/templates.mjs 页面模板；assets/ 样式、脚本与图标；字体取自 npm 包 @fontsource-variable（按 unicode-range 分片，浏览器只下载用到的字）。
      docs/agents/、docs/templates/ 不上站。
链接：指向已发布页面的 .md 改成页面地址；docs/ 里的图片等资源复制到站点；其余相对链接（experiments/、tools/、
      CHANGELOG.md 等）改成 GitHub 仓库地址。docs/ 里的源文件不改。
*/

import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as config from "./config.mjs";
import { createRenderer, slugify, uniqueId, escapeHtml, plain } from "./lib/markdown.mjs";
import * as S from "./lib/structure.mjs";
import * as T from "./lib/templates.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const DOCS = path.join(ROOT, "docs");
const OUT = path.join(ROOT, "build", "site");
const SKIP = ["agents", "templates"];

function outDirFor(src) {
  if (src === "experiments/README.md") return "experiments/";
  if (src === "assets/FIGURES.md") return "figures/";
  return src.replace(/\.md$/, "/");
}

function rel(fromDir, to) {
  const a = "/" + fromDir;
  const b = "/" + to;
  let r = path.posix.relative(a.endsWith("/") ? a : path.posix.dirname(a), b);
  if ((to === "" || to.endsWith("/")) && r && !r.endsWith("/")) r += "/";
  return r || "./";
}

function collectPages() {
  const list = [];
  const seq = [];
  for (const part of config.parts) {
    for (const src of part.pages) { list.push({ src, kind: "chapter", part }); seq.push(src); }
    for (const src of part.appendix || []) list.push({ src, kind: "appendix", part });
  }
  for (const c of config.companions) {
    list.push({ src: c.page, kind: "doc", companion: c });
    for (const child of c.children || []) list.push({ src: child, kind: "doc", parentCompanion: c });
  }
  for (const m of config.maintainer) list.push({ src: m.page, kind: "doc", maintainer: m });
  for (const p of list) {
    p.abs = path.join(DOCS, p.src);
    p.out = outDirFor(p.src);
    p.id = p.src.replace(/\.md$/, "").replace(/[/]/g, "-");
    p.md = fs.readFileSync(p.abs, "utf8");
    p.parsed = S.parsePage(p.md);
    const m = p.parsed.title.match(/^(第\s*(\d+)\s*章|附录\s*([A-Z]))[\s　]+(.*)$/);
    p.label = m ? (m[2] || m[3]) : "";
    p.numberText = m ? m[1].replace(/\s+/g, " ") : "";
    p.title = m ? m[4] : p.parsed.title;
    p.fullTitle = p.parsed.title;
    p.navLabel = p.companion?.label || p.maintainer?.label || p.title.replace(/[：:].*$/, "");
    p.tags = config.chapterTags[p.src] || [];
    p.minutes = S.countReading(p.md);
  }
  const bySrc = new Map(list.map((p) => [p.src, p]));
  seq.forEach((src, i) => {
    const p = bySrc.get(src);
    p.prev = seq[i - 1] ? bySrc.get(seq[i - 1]) : null;
    p.next = seq[i + 1] ? bySrc.get(seq[i + 1]) : null;
  });
  for (const part of config.parts) {
    const apps = (part.appendix || []).map((s) => bySrc.get(s));
    apps.forEach((p, i) => { p.prev = apps[i - 1] || null; p.next = apps[i + 1] || null; });
  }
  return { list, bySrc };
}

function build() {
  const t0 = Date.now();
  const warnings = [];
  const { list, bySrc } = collectPages();
  const byAbs = new Map(list.map((p) => [p.abs, p]));
  const assets = new Map();

  const ctx = {
    resolveLink(href, env) {
      if (!href) return { href: "" };
      if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return { href, external: /^https?:/i.test(href) };
      if (href.startsWith("#") || href.startsWith("/")) return { href };
      const [p, anchor] = href.split("#");
      const abs = path.resolve(path.dirname(env.src), decodeURI(p));
      const hash = anchor ? `#${anchor}` : "";
      const page = byAbs.get(abs);
      if (page) return { href: rel(env.out, page.out) + hash };
      const inDocs = abs.startsWith(DOCS + path.sep);
      const relDocs = inDocs ? path.relative(DOCS, abs).split(path.sep) : null;
      if (inDocs && !SKIP.includes(relDocs[0]) && !abs.endsWith(".md") && fs.existsSync(abs) && fs.statSync(abs).isFile()) {
        const sitePath = relDocs.join("/");
        assets.set(sitePath, abs);
        return { href: rel(env.out, sitePath) + hash };
      }
      if (!fs.existsSync(abs)) warnings.push(`${path.relative(ROOT, env.src)}: 链接目标不存在 ${href}`);
      const repoRel = path.relative(ROOT, abs).split(path.sep).join("/");
      const kind = fs.existsSync(abs) && fs.statSync(abs).isDirectory() ? "tree" : "blob";
      return { href: `${config.site.repo}/${kind}/${config.site.branch}/${repoRel}${hash}`, external: true };
    },
    imageSize(src, env) {
      if (/^[a-z]+:/i.test(src)) return null;
      const abs = path.resolve(path.dirname(env.src), decodeURI(src.split("#")[0]));
      if (!fs.existsSync(abs)) return null;
      if (abs.endsWith(".svg")) {
        const head = fs.readFileSync(abs, "utf8").slice(0, 600);
        const w = head.match(/\bwidth="([\d.]+)"/);
        const h = head.match(/\bheight="([\d.]+)"/);
        if (w && h) return [Math.round(+w[1]), Math.round(+h[1])];
        const vb = head.match(/viewBox="[\d.\s-]+?\s([\d.]+)\s([\d.]+)"/);
        return vb ? [Math.round(+vb[1]), Math.round(+vb[2])] : null;
      }
      if (abs.endsWith(".png")) {
        const b = fs.readFileSync(abs).subarray(16, 24);
        return [b.readUInt32BE(0), b.readUInt32BE(4)];
      }
      return null;
    },
  };
  const R = createRenderer(ctx);

  const staticFiles = writeStatic();
  const shell = { config, list, bySrc, rel, staticFiles, escapeHtml };
  const searchDocs = [];
  fs.mkdirSync(OUT, { recursive: true });

  for (const page of list) {
    const env = newEnv(page);
    const html = page.kind === "doc" ? renderDoc(page, env, R) : renderChapter(page, env, R, warnings);
    if (page.parsed.status) html.statusHtml = R.renderInline(page.parsed.status.text, env);
    page.toc = env.headings;
    page.contentHtml = html.content;
    page.extract = html;
  }
  for (const page of list) {
    const doc = T.pageLayout(shell, page, page.extract);
    writeFile(path.join(OUT, page.out, "index.html"), doc);
    indexForSearch(page, searchDocs);
  }

  const qs = sixQuestions(bySrc.get(config.questionSource.page), R, warnings);
  writeFile(path.join(OUT, "index.html"), T.homePage(shell, qs));
  writeFile(path.join(OUT, "404.html"), T.notFound(shell));
  writeFile(path.join(OUT, "search.json"), JSON.stringify(searchDocs));
  writeFile(path.join(OUT, ".nojekyll"), "");
  for (const [sitePath, abs] of assets) {
    const dest = path.join(OUT, sitePath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(abs, dest);
  }
  const figures = [...assets.keys()].filter((a) => /\.(svg|png|jpe?g)$/.test(a)).length;
  console.log(`站点：${list.length + 1} 页，${figures} 张图，${Date.now() - t0} ms → ${path.relative(ROOT, OUT)}/`);
  for (const w of warnings) console.warn(`警告：${w}`);
  return warnings;
}

function newEnv(page) {
  return { src: page.abs, out: page.out, ids: new Set(["main", "top", "toc", "must-do", "quiz"]), headings: [], figs: figureKeys(page.md) };
}

function figureKeys(md) {
  const set = new Set();
  for (const m of md.matchAll(/^\*图 ([\dA-Z]+)\.(\d+)/gm)) set.add(`${m[1]}.${m[2]}`);
  return set;
}

function heading(R, env, level, text, opts = {}) {
  const m = text.match(/^(\d+(?:\.\d+)*)\.?\s+(.*)$/);
  const id = opts.id || uniqueId(env.ids, slugify(text));
  if (opts.id) env.ids.add(opts.id);
  const body = m ? m[2] : text;
  if (!opts.noToc) env.headings.push({ level, id, number: m ? m[1] : "", text: plain(body), kind: opts.kind || "" });
  const num = m ? `<span class="h-no">${m[1]}</span>` : "";
  return `<h${level} id="${id}"${opts.cls ? ` class="${opts.cls}"` : ""}>${num}<span class="h-text">${R.renderInline(body, env)}</span>` +
    `<a class="h-anchor" href="#${id}" aria-label="本节链接">#</a></h${level}>`;
}

function renderBodyText(R, env, text) {
  let out = "";
  for (const part of S.splitByH3(text)) {
    if (part.heading && /^延伸/.test(part.heading)) {
      const label = part.heading.replace(/^延伸[：:]\s*/, "");
      const h = heading(R, env, 3, part.heading, { kind: "ext", noToc: false, cls: "ext-h" });
      out += `<details class="extension"><summary><span class="ext-tag">延伸 · 选读</span><span class="ext-title">${R.renderInline(label, env)}</span>` +
        `<span class="ext-hint">展开</span></summary><div class="ext-body">${h}${R.render(part.text, env)}</div></details>`;
    } else {
      out += R.render((part.heading ? `### ${part.heading}\n\n` : "") + part.text, env);
    }
  }
  return out;
}

function renderChapter(page, env, R, warnings) {
  const parsed = page.parsed;
  const kinds = parsed.sections.map((s) => S.classify(s.heading));
  const answersIdx = kinds.indexOf("answers");
  const answerBlocks = answersIdx >= 0 ? S.parseAnswers(parsed.sections[answersIdx]) : [];
  const used = new Set();
  const out = { brief: [], intro: "", sections: [], end: null, mustDo: null, question: "", next: "" };

  if (parsed.pre.some((l) => l.text.trim())) out.sections.push(`<div class="sec">${R.render(parsed.pre.map((l) => l.text).join("\n"), env)}</div>`);

  parsed.sections.forEach((sec, i) => {
    const kind = kinds[i];
    const text = S.sectionText(sec);
    if (kind === "intro") {
      const { items, rest } = S.parseIntro(sec);
      for (const it of items) {
        if (it.label === "中心问题") { out.question = R.renderInline(it.text, env); continue; }
        if (/必做/.test(it.label)) out.mustDo = { meta: it.meta, text: it.text, minutes: (it.meta.match(/约\s*(\d+)\s*分钟/) || [])[1] };
        out.brief.push({ label: it.label, labelHtml: R.renderInline(it.label, env), meta: it.meta, html: R.renderInline(it.text, env) });
      }
      env.headings.push({ level: 2, id: "brief", number: "", text: "本章导读", kind: "brief" });
      out.intro = renderIntroRest(R, env, rest);
      return;
    }
    if (kind === "answers") return;
    if (kind === "practice") { out.sections.push(renderPractice(R, env, sec, answerBlocks, used)); return; }
    if (kind === "quiz") { out.sections.push(renderQuiz(R, env, sec, answerBlocks, used, warnings, page)); return; }
    if (kind === "end") { out.end = renderEnd(R, env, sec); out.next = out.end.next; return; }
    out.sections.push(`<section class="sec">${heading(R, env, 2, sec.heading)}${renderBodyText(R, env, text)}</section>`);
  });

  const left = answerBlocks.filter((b, i) => !used.has(i) && b.text);
  if (left.length && answersIdx >= 0) {
    const sec = parsed.sections[answersIdx];
    let html = `<section class="sec answers">${heading(R, env, 2, sec.heading)}`;
    for (const b of left) html += (b.label ? `<p class="answer-label"><strong>${escapeHtml(b.label)}</strong>${b.note ? ` <span>${R.renderInline(b.note, env)}</span>` : ""}</p>` : "") + R.render(b.text, env);
    html += `</section>`;
    const endAt = out.sections.length;
    out.sections.splice(endAt, 0, html);
  }
  out.content = out.sections.join("\n");
  return out;
}

function renderIntroRest(R, env, rest) {
  const lines = rest.split("\n");
  const at = lines.findIndex((l) => /^\*\*前置/.test(l));
  const before = at >= 0 ? lines.slice(0, at).join("\n") : rest;
  let html = R.render(before, env).replace('<figure class="fig"', '<figure class="fig fig-roadmap"');
  if (at >= 0) {
    const m = lines[at].match(/^\*\*([^*]+)\*\*\s*(（[^）]*）)?[:：]?\s*(.*)$/);
    const label = m ? m[1] : "前置";
    const note = m && m[2] ? m[2].replace(/[（）]/g, "") : "";
    const body = [m ? m[3] : lines[at], ...lines.slice(at + 1)].join("\n");
    html += `<aside class="prereq"><div class="prereq-head"><span class="prereq-icon" aria-hidden="true"></span><span>${escapeHtml(label)}</span>` +
      `${note ? `<small>${escapeHtml(note)}</small>` : ""}</div><div class="prereq-body">${R.render(body, env)}</div></aside>`;
  }
  return html;
}

function renderPractice(R, env, sec, answers, used) {
  let html = `<section class="sec practice">${heading(R, env, 2, sec.heading)}`;
  for (const part of S.splitByH3(S.sectionText(sec))) {
    const must = part.heading && part.heading.match(/^必做[：:]\s*(.*?)\s*(?:（([^）]*)）)?$/);
    if (!must) { html += R.render((part.heading ? `### ${part.heading}\n\n` : "") + part.text, env); continue; }
    const ai = answers.findIndex((b, i) => !used.has(i) && b.label && /必做|微实践|练习|上手/.test(b.label));
    let answer = "";
    if (ai >= 0) {
      used.add(ai);
      const extra = answers.map((b, i) => [b, i]).filter(([b, i]) => !used.has(i) && b.label && /必做|微实践|练习|上手/.test(b.label));
      const blocks = [answers[ai], ...extra.map(([b, i]) => { used.add(i); return b; })];
      answer = `<details class="answer answer-task"><summary><span>参考答案</span><small>先写下你的判断，再展开对照</small></summary><div class="answer-body">` +
        blocks.map((b) => (blocks.length > 1 || b.note ? `<p class="answer-label"><strong>${escapeHtml(b.label.replace(/^第\s*\d+\s*节的?/, ""))}</strong>${b.note ? ` <span>${R.renderInline(b.note, env)}</span>` : ""}</p>` : "") + R.render(b.text, env)).join("") +
        `</div></details>`;
    }
    const h = heading(R, env, 3, must[1], { id: "must-do", kind: "task", cls: "task-title" });
    html += `<div class="task"><div class="task-head"><span class="task-badge">必做</span>${must[2] ? `<span class="task-time">${escapeHtml(must[2])}</span>` : ""}</div>` +
      `${h}<div class="task-body">${R.render(answer ? part.text.replace(/\s*参考答案见第\s*\d+\s*节[^。]*。?/g, "") : part.text, env)}</div>${answer}</div>`;
  }
  return html + `</section>`;
}

function renderQuiz(R, env, sec, answers, used, warnings, page) {
  const list = S.parseOrderedList(S.sectionText(sec));
  let ai = answers.findIndex((b, i) => !used.has(i) && b.label && /自测/.test(b.label));
  if (ai < 0) ai = answers.findIndex((b, i) => !used.has(i) && !b.label && S.parseOrderedList(b.text).items.length === list.items.length);
  const ans = ai >= 0 ? S.parseOrderedList(answers[ai].text) : null;
  let html = `<section class="sec quiz" id="quiz-sec">${heading(R, env, 2, sec.heading, { kind: "quiz" })}`;
  if (!list.items.length || !ans || ans.items.length !== list.items.length) {
    if (ai >= 0 || list.items.length) warnings.push(`${page.src}: 自测题与参考答案未能逐题配对，按原样显示`);
    return html + R.render(S.sectionText(sec), env) + `</section>`;
  }
  used.add(ai);
  html += `<div class="quiz-bar"><span>${list.items.length} 题 · 先自己作答，再逐题展开对照</span><button type="button" class="quiz-all" data-open="0">展开全部答案</button></div>`;
  if (list.lead) html += R.render(list.lead, env);
  if (ans.lead) html += R.render(ans.lead, env);
  html += `<ol class="quiz-list">`;
  list.items.forEach((q, i) => {
    html += `<li class="quiz-item"><span class="quiz-no">${i + 1}</span><div class="quiz-main"><div class="quiz-q">${R.render(q, env)}</div>` +
      `<details class="answer"><summary><span>参考答案</span></summary><div class="answer-body">${R.render(ans.items[i], env)}</div></details></div></li>`;
  });
  html += `</ol>`;
  if (list.tail) html += R.render(list.tail, env);
  if (ans.tail) html += R.render(ans.tail, env);
  return html + `</section>`;
}

function renderEnd(R, env, sec) {
  const parts = S.parseEnd(sec);
  let html = `<section class="sec ch-end">${heading(R, env, 2, "参考资料与当前局限", { kind: "refs" })}`;
  if (parts.other) html += R.render(parts.other, env);
  if (parts.refs) html += `<div class="refs">${R.render(parts.refs, env)}</div>`;
  if (parts.limits) html += `<aside class="limits"><div class="limits-head">当前局限</div>${R.render(parts.limits, env)}</aside>`;
  html += `</section>`;
  return { html, next: parts.next ? R.render(parts.next, env) : "" };
}

function renderDoc(page, env, R) {
  const parsed = page.parsed;
  let html = "";
  const pre = parsed.pre.map((l) => l.text).join("\n").trim();
  if (pre) html += `<div class="sec">${renderBodyText(R, env, pre)}</div>`;
  for (const sec of parsed.sections) {
    html += `<section class="sec">${heading(R, env, 2, sec.heading)}${renderBodyText(R, env, S.sectionText(sec))}</section>`;
  }
  return { content: html };
}

function sixQuestions(page, R, warnings) {
  const md = page.md;
  const lines = md.split("\n");
  const start = lines.findIndex((l) => l.startsWith("|") && l.includes(config.questionSource.header));
  const rows = new Map();
  if (start >= 0) {
    for (let i = start + 2; i < lines.length && lines[i].startsWith("|"); i++) {
      const cells = lines[i].split("|").slice(1, -1).map((c) => c.trim());
      rows.set(cells[1], { question: cells[0], analogy: cells[2] });
    }
  }
  const env = { src: page.abs, out: "", ids: new Set(), headings: [], figs: new Set() };
  return config.questions.map((q, i) => {
    const row = rows.get(q.name);
    if (!row) warnings.push(`首页：第 7 章表格里找不到“${q.name}”`);
    return { ...q, index: i + 1, question: row ? R.renderInline(row.question, env) : "", analogy: row ? R.renderInline(row.analogy, env) : "" };
  });
}

function indexForSearch(page, docs) {
  const html = page.contentHtml;
  const re = /<h([23]) id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g;
  let last = 0;
  let cur = { id: "", title: "" };
  const push = (end) => {
    const text = strip(html.slice(last, end));
    if (text) docs.push({ u: page.out + (cur.id ? `#${cur.id}` : ""), p: page.numberText ? `${page.numberText}　${page.title}` : page.title, h: cur.title, x: text });
  };
  let m;
  while ((m = re.exec(html))) {
    push(m.index);
    cur = { id: m[2], title: strip(m[3]).replace(/#$/, "").trim() };
    last = m.index + m[0].length;
  }
  push(html.length);
  if (page.extract.question) docs.push({ u: page.out, p: page.numberText ? `${page.numberText}　${page.title}` : page.title, h: "中心问题", x: strip(page.extract.question) });
}

function strip(html) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, " ")
    .replace(/<a class="h-anchor"[^>]*>#<\/a>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function writeStatic() {
  const files = {};
  const src = path.join(HERE, "assets");
  for (const name of fs.readdirSync(src)) {
    const abs = path.join(src, name);
    if (fs.statSync(abs).isDirectory()) continue;
    const buf = fs.readFileSync(abs);
    const hash = crypto.createHash("sha1").update(buf).digest("hex").slice(0, 8);
    writeFile(path.join(OUT, "static", name), buf);
    files[name] = `static/${name}?v=${hash}`;
  }
  files["fonts.css"] = writeFonts();
  return files;
}

const FONTS = [
  ["@fontsource-variable/noto-serif-sc", "Display Serif", () => true],
  ["@fontsource-variable/jetbrains-mono", "Mono", (block) => /latin(-ext)?-wght-normal/.test(block)],
];

function writeFonts() {
  let css = "";
  for (const [pkg, family, keep] of FONTS) {
    const dir = path.join(HERE, "node_modules", pkg);
    const index = fs.readFileSync(path.join(dir, "index.css"), "utf8");
    for (const block of index.match(/@font-face\s*{[^}]*}/g) || []) {
      if (!keep(block)) continue;
      const file = (block.match(/url\(\.\/files\/([^)]+\.woff2)\)/) || [])[1];
      if (!file) continue;
      writeFile(path.join(OUT, "static", "fonts", file), fs.readFileSync(path.join(dir, "files", file)));
      css += block.replace(/font-family:\s*'[^']+'/, `font-family: '${family}'`).replace("./files/", "fonts/") + "\n";
    }
  }
  const hash = crypto.createHash("sha1").update(css).digest("hex").slice(0, 8);
  writeFile(path.join(OUT, "static", "fonts.css"), css);
  return `static/fonts.css?v=${hash}`;
}

function writeFile(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
}

function serve(port) {
  const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" };
  http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = path.join(OUT, p);
    if (!file.startsWith(OUT)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) { res.writeHead(404, { "content-type": types[".html"] }); return res.end(fs.readFileSync(path.join(OUT, "404.html"))); }
    res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
  }).listen(port, () => console.log(`预览：http://localhost:${port}/`));
  let timer = null;
  const rebuild = () => { clearTimeout(timer); timer = setTimeout(() => spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { stdio: "inherit" }), 150); };
  fs.watch(DOCS, { recursive: true }, rebuild);
  fs.watch(HERE, { recursive: true }, (_, f) => { if (f && !f.startsWith("node_modules")) rebuild(); });
}

const args = process.argv.slice(2);
fs.rmSync(OUT, { recursive: true, force: true });
const warnings = build();
if (args.includes("--serve")) {
  const i = args.indexOf("--port");
  serve(i >= 0 ? Number(args[i + 1]) : 8000);
} else if (warnings.length) {
  process.exitCode = 1;
}
