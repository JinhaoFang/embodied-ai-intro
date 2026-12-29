/*
在源文件层面读出章节结构，供页面模板重组：标题、状态行、二级小节，以及章节约定的几个特殊小节
（本章中心问题与验收、微实践里的必做、自测题、参考答案、参考资料/当前局限/下一章）。
只读取，不改写 docs/ 里的源文件；识别不到约定结构时原样交给普通渲染，保证旧格式页面也能显示。
*/

export function splitFences(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  let fenced = false;
  return lines.map((text) => {
    const isFence = /^\s*(```|~~~)/.test(text);
    const inside = fenced;
    if (isFence) fenced = !fenced;
    return { text, code: inside || isFence };
  });
}

function joinLines(lines) {
  return lines.map((l) => l.text).join("\n").replace(/^\n+|\n+$/g, "");
}

export function parsePage(md) {
  const lines = splitFences(md);
  let title = "";
  const pre = [];
  const sections = [];
  let cur = null;
  for (const l of lines) {
    if (!l.code && !title && /^# /.test(l.text)) { title = l.text.slice(2).trim(); continue; }
    if (!l.code && /^## /.test(l.text)) {
      cur = { heading: l.text.slice(3).trim(), lines: [] };
      sections.push(cur);
      continue;
    }
    (cur ? cur.lines : pre).push(l);
  }
  const page = { title, sections: sections.map((s) => ({ heading: s.heading, lines: s.lines })), pre };
  page.status = extractStatus(page);
  // 只提取开场前的独立段落。章节原文在 GitHub 上也能直接阅读和跳转。
  for (const [key, label] of [["overview", "本章概览"], ["basis", "读前基础"]]) {
    const i = pre.findIndex(l => l.text.trim());
    const prefix = `**${label}**`;
    if (i >= 0 && !pre[i].code && pre[i].text.startsWith(prefix)) {
      page[key] = pre.splice(i, 1)[0].text.slice(prefix.length).trim();
    }
  }
  return page;
}

function extractStatus(page) {
  const idx = page.pre.findIndex((l) => !l.code && /^>\s*状态[:：]/.test(l.text));
  if (idx < 0) return null;
  const block = [];
  let j = idx;
  while (j < page.pre.length && /^>/.test(page.pre[j].text)) { block.push(page.pre[j].text.replace(/^>\s?/, "")); j++; }
  page.pre.splice(idx, j - idx);
  const text = block.join(" ").replace(/^状态[:：]\s*/, "");
  const head = text.split(/[。]/)[0];
  const version = (head.match(/(全书修订版|草稿|已审阅|教学结构修订草稿)[^（(，,]*/) || [""])[0].trim();
  const date = (text.match(/\d{4}-\d{2}-\d{2}/) || [""])[0];
  const pending = /待学习者审阅|待审阅/.test(text);
  return { text, version: version || "草稿", date, pending };
}

export function sectionText(section) {
  return joinLines(section.lines);
}

export function classify(heading) {
  const h = heading.replace(/^\d+\.\s*/, "");
  if (/^本(章|附录)(中心问题与验收|要完成什么)/.test(h)) return "intro";
  if (/^微实践/.test(h)) return "practice";
  if (/^自测/.test(h)) return "quiz";
  if (/^参考答案/.test(h)) return "answers";
  if (/^参考资料/.test(h) && /(局限|下一)/.test(h)) return "end";
  return "body";
}

const LABELED = /^(?:- )?\*\*([^*]+?)\*\*[ \t]*(（[^）]*）)?(?:[:：]|　)\s*(.*)$/;

export function parseIntro(section) {
  const items = [];
  const rest = [];
  let collecting = true;
  for (const l of section.lines) {
    const m = !l.code && collecting && l.text.match(LABELED);
    if (m && /^(前置|主干)/.test(m[1])) collecting = false;
    if (m && collecting) { items.push({ label: m[1].trim(), meta: (m[2] || "").replace(/[（）]/g, ""), text: m[3].trim() }); continue; }
    if (items.length && l.text.trim() && !m) collecting = false;
    rest.push(l);
  }
  return { items, rest: joinLines(rest) };
}

export function splitByH3(text) {
  const lines = splitFences(text);
  const parts = [{ heading: null, lines: [] }];
  for (const l of lines) {
    if (!l.code && /^### /.test(l.text)) { parts.push({ heading: l.text.slice(4).trim(), lines: [] }); continue; }
    parts[parts.length - 1].lines.push(l);
  }
  return parts.map((p) => ({ heading: p.heading, text: joinLines(p.lines) })).filter((p) => p.heading || p.text);
}

export function parseAnswers(section) {
  const blocks = [];
  let cur = { label: null, lines: [] };
  for (const l of section.lines) {
    const m = !l.code && (l.text.match(/^\*\*([^*]*?(?:必做|自测|微实践|练习|上手)[^*]*)\*\*\s*(.*)$/) || l.text.match(/^###\s+(.*?(?:必做|自测|微实践|练习|上手).*?)()$/));
    if (m) {
      blocks.push(cur);
      cur = { label: m[1].trim(), note: m[2].replace(/[:：]\s*$/, "").trim(), lines: [] };
      continue;
    }
    cur.lines.push(l);
  }
  blocks.push(cur);
  return blocks
    .map((b) => ({ label: b.label, note: b.note || "", text: joinLines(b.lines) }))
    .filter((b) => b.label || b.text);
}

export function parseOrderedList(text) {
  const lines = splitFences(text);
  const lead = [];
  const items = [];
  const tail = [];
  let state = "lead";
  for (const l of lines) {
    const m = !l.code && l.text.match(/^(\d+)\.\s+(.*)$/);
    if (m && state !== "tail") { state = "list"; items.push([m[2]]); continue; }
    if (state === "list") {
      if (l.text.trim() === "" || /^\s{2,}/.test(l.text)) { items[items.length - 1].push(l.text.replace(/^\s{2,4}/, "")); continue; }
      state = "tail";
    }
    (state === "lead" ? lead : tail).push(l.text);
  }
  return {
    lead: lead.join("\n").trim(),
    items: items.map((it) => it.join("\n").trim()),
    tail: tail.join("\n").trim(),
  };
}

export function parseEnd(section) {
  const parts = [];
  let cur = { label: null, lines: [] };
  for (const l of section.lines) {
    const m = !l.code && l.text.match(/^\*\*(参考资料|当前局限|下一章|下一步|下一阶段|局限)\*\*[:：]?\s*(.*)$/);
    if (m) {
      parts.push(cur);
      cur = { label: m[1], lines: m[2] ? [{ text: m[2] }] : [] };
      continue;
    }
    cur.lines.push(l);
  }
  parts.push(cur);
  const out = {};
  for (const p of parts) {
    const text = joinLines(p.lines);
    if (!text) continue;
    const key = p.label === "参考资料" ? "refs" : /局限/.test(p.label || "") ? "limits" : p.label ? "next" : "other";
    out[key] = out[key] ? `${out[key]}\n\n${text}` : text;
  }
  return out;
}

export function countReading(text) {
  const cjk = (text.match(/[一-鿿]/g) || []).length;
  const words = (text.replace(/[一-鿿]/g, " ").match(/[A-Za-z0-9]+/g) || []).length;
  return Math.max(1, Math.round(cjk / 400 + words / 200));
}
