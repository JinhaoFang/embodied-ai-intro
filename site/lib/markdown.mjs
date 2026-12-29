/*
Markdown 渲染：markdown-it 加本站规则。createRenderer(ctx) 返回 render(md, env) 与 renderInline(md, env)。
env 需要：src（源文件绝对路径）、out（页面输出目录，如 "chapters/ch08/"）、ids（本页已用的锚点 Set）、
figs（本页图号 Set，如 "7.4"）、headings（收集 h2/h3 供目录用）。
加粗按中文标点放宽（markdown-it-cjk-friendly，避免 “**……。**中文” 不生效）。
规则：标题锚点与 GitHub 一致（slugify）；带 “1.” “2.1” 的标题拆出编号；相对链接经 ctx.resolveLink 改写；
“图 7.4” 文字在本页有该图时变成锚点链接；以 **标签** 开头的引用块变成提示块；表格单元格带 data-label；代码块高亮并带复制栏。
*/

import MarkdownIt from "markdown-it";
import hljs from "highlight.js/lib/common";
import cjkFriendly from "markdown-it-cjk-friendly";
import { inlineSvg } from "./svg.mjs";

export function slugify(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
}

export function uniqueId(ids, base) {
  let id = base || "section";
  let n = 1;
  while (ids.has(id)) id = `${base}-${n++}`;
  ids.add(id);
  return id;
}

export function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const CALLOUTS = [
  [/^先想一想/, "think"],
  [/^(注意|提醒|小心)/, "warn"],
  [/^(为什么要在意|为什么)/, "why"],
  [/^(例|举例)/, "example"],
];

const LANG_NAMES = { py: "python", sh: "bash", shell: "bash", console: "bash", text: "", txt: "", "": "" };

export function createRenderer(ctx) {
  const md = new MarkdownIt({
    html: true,
    linkify: false,
    typographer: false,
    highlight(code, lang) {
      const name = LANG_NAMES[lang] ?? lang;
      if (name && hljs.getLanguage(name)) {
        try {
          return hljs.highlight(code, { language: name, ignoreIllegals: true }).value;
        } catch {}
      }
      return escapeHtml(code);
    },
  });

  md.use(cjkFriendly);

  md.core.ruler.push("site_headings", (state) => {
    const env = state.env;
    const tokens = state.tokens;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.type !== "heading_open") continue;
      const inline = tokens[i + 1];
      const raw = inline.content;
      const id = uniqueId(env.ids, slugify(raw));
      t.attrSet("id", id);
      const level = Number(t.tag.slice(1));
      const m = raw.match(/^(\d+(?:\.\d+)*)\.?\s+(.*)$/);
      const textForToc = m && level >= 2 ? m[2] : raw;
      if (m && level >= 2) {
        t.meta = { number: m[1] };
        inline.content = m[2];
        inline.children = null;
        const sub = [];
        state.md.inline.parse(m[2], state.md, env, sub);
        inline.children = sub;
      }
      if (env.headings && (level === 2 || level === 3)) {
        env.headings.push({ level, id, number: m && level >= 2 ? m[1] : "", text: plain(textForToc) });
      }
    }
  });

  md.core.ruler.push("site_callouts", (state) => {
    const tokens = state.tokens;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].type !== "blockquote_open") continue;
      const inline = tokens[i + 2];
      if (!inline || inline.type !== "inline") continue;
      const lead = inline.children || [];
      let kind = "note";
      let label = "";
      if (lead[0] && lead[0].type === "strong_open" && lead[1] && lead[1].type === "text") {
        label = lead[1].content;
        for (const [re, k] of CALLOUTS) if (re.test(label)) kind = k;
      }
      tokens[i].attrSet("class", `callout callout-${kind}${label ? " has-label" : ""}`);
    }
  });

  md.core.ruler.push("site_tables", (state) => {
    const tokens = state.tokens;
    let heads = [];
    let col = 0;
    let inHead = false;
    for (const t of tokens) {
      if (t.type === "thead_open") { heads = []; inHead = true; }
      else if (t.type === "thead_close") inHead = false;
      else if (t.type === "tr_open") col = 0;
      else if (t.type === "inline" && inHead) heads.push(t.content.replace(/\*\*/g, ""));
      else if (t.type === "td_open") { t.attrSet("data-label", heads[col] || ""); col++; }
    }
  });

  md.core.ruler.push("site_figure_refs", (state) => {
    const env = state.env;
    if (!env.figs || !env.figs.size) return;
    const re = /图 (\d+|[A-Z])\.(\d+)/g;
    for (const block of state.tokens) {
      if (block.type !== "inline" || !block.children) continue;
      if (/^\*?图 /.test(block.content) && block.content.startsWith("*图")) continue;
      const out = [];
      let depth = 0;
      for (const t of block.children) {
        if (t.type === "link_open") depth++;
        if (t.type === "link_close") depth--;
        if (t.type !== "text" || depth > 0 || !re.test(t.content)) { out.push(t); continue; }
        re.lastIndex = 0;
        let last = 0;
        let m;
        while ((m = re.exec(t.content))) {
          const key = `${m[1]}.${m[2]}`;
          if (!env.figs.has(key)) continue;
          if (m.index > last) out.push(textToken(state, t.content.slice(last, m.index)));
          const h = new state.Token("html_inline", "", 0);
          h.content = `<a class="fig-ref" href="#fig-${m[1]}-${m[2]}">${m[0]}</a>`;
          out.push(h);
          last = m.index + m[0].length;
        }
        if (last < t.content.length) out.push(textToken(state, t.content.slice(last)));
      }
      block.children = out;
    }
  });

  const rules = md.renderer.rules;

  rules.heading_open = (tokens, idx) => {
    const t = tokens[idx];
    const id = t.attrGet("id");
    const num = t.meta && t.meta.number ? `<span class="h-no">${t.meta.number}</span>` : "";
    return `<${t.tag} id="${id}">${num}<span class="h-text">`;
  };
  rules.heading_close = (tokens, idx) => {
    const open = tokens[idx - 2];
    const id = open.attrGet("id");
    return `</span><a class="h-anchor" href="#${id}" aria-label="本节链接">#</a></${tokens[idx].tag}>\n`;
  };

  const defaultLink = rules.link_open || ((tokens, idx, opts, env, self) => self.renderToken(tokens, idx, opts));
  rules.link_open = (tokens, idx, opts, env, self) => {
    const t = tokens[idx];
    const href = t.attrGet("href");
    const r = ctx.resolveLink(href, env);
    t.attrSet("href", r.href);
    if (r.download) t.attrSet("download", "");
    if (r.external) {
      t.attrSet("target", "_blank");
      t.attrSet("rel", "noopener");
      t.attrJoin("class", "ext");
    }
    return defaultLink(tokens, idx, opts, env, self);
  };

  rules.image = (tokens, idx, opts, env) => {
    const t = tokens[idx];
    const src = t.attrGet("src");
    const r = ctx.resolveLink(src, env);
    const alt = t.children ? t.children.map((c) => c.content).join("") : t.content;
    const size = ctx.imageSize(src, env);
    const dims = size ? ` width="${size[0]}" height="${size[1]}"` : "";
    // 绝对路径只留在渲染上下文里，非标准图注或行内图片也不会带出本机目录。
    const ref = r.file?.endsWith(".svg") ? (env.svgFiles ??= []).push(r.file) : 0;
    return `<img src="${r.inline || r.href}" alt="${escapeHtml(alt)}"${dims} loading="lazy" decoding="async"${ref ? ` data-svg="${ref}"` : ""}>`;
  };

  rules.table_open = () => `<div class="table-wrap"><table>\n`;
  rules.table_close = () => `</table></div>\n`;

  rules.fence = (tokens, idx, opts) => {
    const t = tokens[idx];
    const lang = (t.info || "").trim().split(/\s+/)[0];
    const name = LANG_NAMES[lang] ?? lang;
    const body = opts.highlight(t.content, lang);
    const label = name || "文本";
    return `<div class="code"><div class="code-bar"><span class="code-lang">${escapeHtml(label)}</span>` +
      `<button class="code-copy" type="button" aria-label="复制代码">复制</button></div>` +
      `<pre><code class="hljs${name ? ` language-${name}` : ""}">${body}</code></pre></div>\n`;
  };

  return {
    md,
    render: (src, env) => postProcess(md.render(src, env), env.svgFiles),
    renderInline: (src, env) => md.renderInline(src, env),
  };
}

function textToken(state, content) {
  const t = new state.Token("text", "", 0);
  t.content = content;
  return t;
}

export function plain(s) {
  return s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*`_]/g, "")
    .trim();
}

const FIGURE = /<p><img ([^>]*?)><\/p>\s*<p><em>(图 ([\dA-Z]+)\.(\d+))[\s　]*([\s\S]*?)<\/em><\/p>/g;
const LONE_IMG = /<p>(<img [^>]*?>)<\/p>/g;

function postProcess(html, svgFiles = []) {
  html = html.replace(FIGURE, (_, attrs, label, a, b, caption) => {
    const file = svgFiles[Number(attrs.match(/ data-svg="(\d+)"/)?.[1]) - 1];
    const plainAttrs = attrs.replace(/ data-svg="[^"]+"/, "");
    // 章首路线图在网页上由闭环组件代替（loop.js），静态图只留给没有脚本的环境
    const roadmap = /roadmap\.svg/.test(attrs);
    const svg = file && !roadmap ? inlineSvg(file, `f${a}-${b}`) : null;
    return `<figure class="fig${roadmap ? " fig-roadmap" : ""}" id="fig-${a}-${b}"><button class="fig-zoom" type="button" aria-label="放大查看${label}">${svg || `<img ${plainAttrs}>`}</button>` +
      `<figcaption><span class="fig-no">${label}</span>${caption}</figcaption></figure>`;
  });
  html = html.replace(LONE_IMG, (_, img) => `<figure class="fig"><button class="fig-zoom" type="button" aria-label="放大查看">${img}</button></figure>`);
  return html;
}
