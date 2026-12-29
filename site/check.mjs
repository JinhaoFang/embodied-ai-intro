/*
用真实浏览器检查站点。先开着预览（node build.mjs --serve），再运行：
  CHROME=浏览器路径 node site/check.mjs                         全部页面，桌面 1440 与手机 390 两种宽度
  CHROME=… node site/check.mjs --only ch09                      只查某几页，逗号分隔
  CHROME=… node site/check.mjs --only ch09 --shots 输出目录      另外给每个场景截三张图：桌面、深色、手机
默认每次只开一个检查页。资源足够时可以用 --lanes 2 等参数并行检查。
查什么：脚本错误、坏图、页面横向溢出；首屏概览与读前基础；每个场景有没有那句结论、字号是否过小、文字是否互相压住或伸出屏幕；
把每个按钮点一遍、每个能拖的东西用方向键推一遍、用鼠标拖一遍，看会不会报错。
不查好不好看、讲得对不对，这两件事要看截图和正文。发现问题时退出码为 1。不需要安装依赖。
*/
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i < 0 ? d : process.argv[i + 1]; };
const base = arg("base", "http://localhost:8000"), only = arg("only", "").split(",").filter(Boolean), shots = arg("shots", "");
const root = path.resolve(import.meta.dirname, "../build/site");
const LANES = Number(arg("lanes", "1"));
if (!Number.isInteger(LANES) || LANES < 1 || LANES > 8) throw new Error("--lanes 应为 1 到 8 之间的整数");
const found = (process.env.PATH || "").split(":").flatMap(d => ["google-chrome", "chromium", "chromium-browser", "chrome-headless-shell"].map(n => path.join(d, n))).find(f => fs.existsSync(f));
const chromeBin = process.env.CHROME || found;
if (!chromeBin) { console.error("没有找到浏览器，请用环境变量 CHROME 指明路径。"); process.exit(2); }
if (!(await fetch(base).catch(() => null))?.ok) { console.error(`${base} 打不开，先运行 cd site && node build.mjs --serve`); process.exit(2); }

// 页面必须是最新的，否则查的是旧版本。源文件比构建结果新时，等预览重建
const newest = dir => Math.max(0, ...fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.name !== "node_modules").map(e => { const f = path.join(dir, e.name); return e.isDirectory() ? newest(f) : fs.statSync(f).mtimeMs; }));
const sources = ["../docs", "assets", "lib", "../experiments/data", "build.mjs", "config.mjs"].map(d => path.resolve(import.meta.dirname, d));
const stale = () => { const built = fs.statSync(path.join(root, "index.html"), { throwIfNoEntry: false })?.mtimeMs ?? 0; return Math.max(...sources.map(f => fs.statSync(f).isDirectory() ? newest(f) : fs.statSync(f).mtimeMs)) > built; };
for (let i = 0; i < 20 && stale(); i++) await new Promise(r => setTimeout(r, 500));
if (stale()) { console.error("预览还停在旧版本：源文件改过，页面没有重建。重启预览再查。"); process.exit(2); }

const pages = [];
(function walk(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) walk(f); else if (e.name === "index.html") pages.push("/" + path.relative(root, dir).replaceAll("\\", "/").replace(/(.)$/, "$1/")); } })(root);
const list = pages.filter(p => !only.length || only.some(o => p.includes(o))).sort();
if (!list.length) { console.error("没有匹配的页面。"); process.exit(2); }

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "site-check-"));
const chrome = spawn(chromeBin, ["--headless", "--no-sandbox", "--window-size=1600,1400", "--remote-debugging-port=0", "--hide-scrollbars",
  "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--autoplay-policy=no-user-gesture-required",
  `--user-data-dir=${profile}`], { stdio: ["ignore", "ignore", "pipe"] });
const port = await new Promise((ok, no) => { let s = ""; chrome.stderr.on("data", d => { s += d; const m = /ws:\/\/[^:]+:(\d+)/.exec(s); if (m) ok(m[1]); }); chrome.on("exit", () => no(new Error("浏览器没有启动 " + s.slice(0, 300)))); });
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function visit(url, width, { dark = false, reduce = true } = {}, run) {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json(), c = new WebSocket(t.webSocketDebuggerUrl), wait = new Map(), errors = []; let id = 0;
  await new Promise(r => { c.onopen = r; });
  c.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)(m.result ?? {}); wait.delete(m.id); } else if (m.method === "Runtime.exceptionThrown") errors.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split("\n").slice(0, 2).join(" ")); };
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); c.send(JSON.stringify({ id, method, params })); });
  const ev = async code => { const r = await send("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) errors.push("检查脚本 " + r.exceptionDetails.exception?.description?.slice(0, 160)); return r.result?.value; };
  await Promise.all([send("Runtime.enable"), send("Page.enable"), send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 500 }),
    send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }, { name: "prefers-color-scheme", value: dark ? "dark" : "light" }] })]);
  await send("Page.navigate", { url: base + url });
  for (let i = 0; i < 40 && await ev("document.readyState") !== "complete"; i++) await sleep(100);
  await sleep(500);
  try { return await run({ ev, send, errors }); } finally { c.close(); await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`).catch(() => {}); }
}

// 在页面里执行：场景的结论、字号、文字压住或伸出屏幕
const LAYOUT = `(() => {
  const bad = [], name = s => s.id.replace(/^fig-(\\d+)-(\\d+).*/, "图 $1.$2");
  for (const st of document.querySelectorAll(".st")) {
    if (!st.querySelector(".st-say")?.textContent.trim()) bad.push(name(st) + " 没有结论句");
    for (const g of st.querySelectorAll('[role="slider"]')) {
      if (!g.checkVisibility({ opacityProperty: true })) continue;
      const attr = key => g.getAttribute("aria-value" + key);
      const value = attr("now"), low = +(attr("min") ?? 0), high = +(attr("max") ?? 100);
      if (!value?.trim() || !Number.isFinite(+value) || !(+value >= low && +value <= high)) {
        bad.push(name(st) + " 读屏数值缺失或超界 " + g.getAttribute("aria-label") + " " + value);
      }
    }
    for (const svg of st.querySelectorAll(".st-scene svg")) {
      const T = [...svg.querySelectorAll("text")].filter(t => t.textContent.trim() && t.checkVisibility({ opacityProperty: true })).map(t => ({ t, r: t.getBoundingClientRect(), s: t.textContent.trim().slice(0, 12) }));
      for (const { t, r, s } of T) {
        if (parseFloat(getComputedStyle(t).fontSize) < 11.5) bad.push(name(st) + " 字太小：" + s);
        if (r.left < -1 || r.right > innerWidth + 1) bad.push(name(st) + " 伸出屏幕：" + s);
      }
      T.forEach((a, i) => T.slice(i + 1).forEach(b => {
        const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (w > 2 && h > 5) bad.push(name(st) + " 文字压住：" + a.s + " / " + b.s);
      }));
    }
  }
  return [...new Set(bad)];
})()`;

const problems = [], note = (where, what) => problems.push(`${where}　${what}`);
// 在展开导读和操作场景之前，按读者的真实入口检查可见性与路径。
function chapterChecks() {
  const bad = [];
  for (const sel of [".ch-overview", ".ch-basis"]) {
    const el = document.querySelector(sel);
    if (!el?.innerText.trim() || !el.checkVisibility() || el.getBoundingClientRect().bottom > innerHeight) {
      bad.push(sel + " 未在首屏显示");
    }
  }
  for (const a of document.querySelectorAll('.ch-overview a[href^="#"]')) {
    if (!document.getElementById(decodeURIComponent(a.hash.slice(1)))?.checkVisibility()) bad.push("概览不能直达 " + a.textContent);
  }
  return bad;
}

async function toyRoomCheck() {
  const fig = document.getElementById("fig-9-3");
  if (!fig) return ["缺少手动排步骤的场景"];
  const rest = ["put1", "gotop0", "pick0", "gotobox", "put0", "gotop2", "pick2", "gotobox", "put2"];
  const act = async key => {
    const b = [...fig.querySelectorAll("button[data-a]")].find(b => JSON.parse(b.dataset.a).join("") === key);
    if (!b || b.getAttribute("aria-disabled") === "true") return false;
    b.click();
    await new Promise(resolve => setTimeout(resolve, 0));
    return true;
  };
  const reset = () => fig.querySelector('[data-do="reset"]').click();
  // 把积木带到盒边再放下可省去往返起点的两步。
  for (const early of [true, false]) {
    reset();
    const start = early ? ["drop", "gotobox", "open", "gotohome", "pick1", "gotobox"] : ["gotobox", "drop", "open", "pick1"];
    for (const key of [...start, ...rest]) {
      if (!await act(key)) return ["无法完成收玩具的步骤 " + key];
    }
    const result = fig.querySelector(".st-say").textContent;
    if (!result.includes("全收好了") || !result.includes(early ? "15 步" : "13 步")) return ["手动收玩具未完成或步数有误"];
  }
  reset();
  return [];
}

// 后台标签页有时会延迟解码，即使 DOM 已经就绪，三台相机仍可能是一片空白。
async function checkFootage(ev, send, where, pilot = false) {
  await send("Page.bringToFront");
  const painted = `(() => {
    const frames = document.querySelectorAll("${pilot ? '#fig-1-4.pilot-demo canvas' : '#footage canvas, #fig-8-3 canvas, #fig-8-12 canvas'}");
    return frames.length === ${pilot ? 3 : 8} && [...frames].every(c =>
      c.getContext("2d").getImageData(c.width / 2, c.height / 2, 1, 1).data[3] === 255);
  })()`;
  for (let i = 0; i < 50; i++) {
    if (await ev(painted)) return;
    await sleep(120);
  }
  note(where, "真机画面未完整显示");
}

async function checkPressure(ev, send, where) {
  const sel = "#fig-2-9 .grab";
  const pos = await ev(`(() => {
    const el = document.querySelector("${sel}");
    if (!el) return null;
    el.scrollIntoView({block:"center", behavior:"instant"});
    const {e:x, f:y} = el.getScreenCTM();
    return [x, y, +el.getAttribute("aria-valuenow"), el.contains(document.elementFromPoint(x, y))];
  })()`);
  if (!pos?.[3]) return note(where, "图 2.9 压力把手中心被遮挡");
  const [x, y, start] = pos;
  const mouse = (type, offset, buttons) => send("Input.dispatchMouseEvent",
    { type, x: x + offset, y, button: "left", buttons, clickCount: 1 });
  await mouse("mouseMoved", 0, 0);
  await mouse("mousePressed", 0, 1);
  await mouse("mouseMoved", 60, 1);
  const current = await ev(`Number(document.querySelector("${sel}").getAttribute("aria-valuenow"))`);
  if (!(current > start)) note(where, "图 2.9 从圆心右拖，压力未增加");
  await mouse("mouseMoved", 0, 1);
  await mouse("mouseReleased", 0, 0);
}

// 图 12.6 的游标对准每一格的中心，移动一整格才应加一步。
async function checkFrameDrag(ev, send, where) {
  const selector = "#fig-12-6 .grab";
  const pos = await ev(`(() => {
    const el = document.querySelector("${selector}");
    if (!el) return null;
    el.scrollIntoView({block: "center", behavior: "instant"});
    const matrix = el.getScreenCTM();
    const marks = [...el.ownerSVGElement.querySelectorAll("circle")].filter(c => c.getAttribute("cy") === "133");
    if (marks.length < 2) return null;
    const step = marks[1].getBoundingClientRect().x - marks[0].getBoundingClientRect().x;
    return [matrix.e, matrix.f, step, Number(el.getAttribute("aria-valuenow"))];
  })()`);
  if (!pos || !(pos[2] > 2)) return note(where, "图 12.6 未找到时间刻度或拖动把手");
  const [x, y, step, at] = pos;
  const mouse = (type, offset, buttons) => send("Input.dispatchMouseEvent",
    { type, x: x + offset, y, button: "left", buttons, clickCount: 1 });
  await mouse("mouseMoved", 0, 0);
  await mouse("mousePressed", 0, 1);
  for (const [delta, expected] of [[1, at], [step, at + 1], [0, at]]) {
    await mouse("mouseMoved", delta, 1);
    const got = await ev(`Number(document.querySelector("${selector}").getAttribute("aria-valuenow"))`);
    if (got !== expected) note(where, `图 12.6 横移 ${delta} px 后应在第 ${expected} 步，实际第 ${got} 步`);
  }
  await mouse("mouseReleased", 0, 0);
}

async function check(url, width) {
  const where = `${url} @${width}`;
  await visit(url, width, {}, async ({ ev, send, errors }) => {
    if (/^\/chapters\/(?:pilot\/)?ch\d+\/$/.test(url)) {
      for (const b of await ev(`(${chapterChecks})()`) || []) note(where, b);
    }
    if (url === "/chapters/ch09/") {
      for (const b of await ev(`(${toyRoomCheck})()`) || []) note(where, b);
    }
    if (url === "/chapters/ch08/") await checkFootage(ev, send, where);
    if (url === "/chapters/pilot/ch01/") await checkFootage(ev, send, where, true);
    if (url === "/chapters/ch02/") await checkPressure(ev, send, where);
    if (url === "/chapters/ch12/") await checkFrameDrag(ev, send, where);
    await ev(`document.querySelectorAll("img").forEach(i => { i.loading = "eager"; }); document.querySelectorAll("details").forEach(d => { d.open = true; })`); await sleep(450);
    const over = await ev("document.documentElement.scrollWidth - innerWidth"); if (over > 0) note(where, `横向溢出 ${over} px`);
    for (const s of await ev(`[...document.images].filter(i => i.getAttribute("src") && !i.naturalWidth && i.getClientRects().length).map(i => i.src)`) || []) note(where, "坏图 " + s);
    for (const b of await ev(LAYOUT) || []) note(where, b);
    // 每个按钮点一遍，每个把手用方向键推一遍
    await ev(`(async () => { for (const b of document.querySelectorAll(".st [data-pick], .st [data-do]")) { b.click(); await new Promise(r => setTimeout(r, 25)); }
      for (const g of document.querySelectorAll(".st .grab")) for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]) g.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); })()`);
    // 再用真实鼠标拖一下
    const n = await ev(`document.querySelectorAll(".st .grab").length`) || 0;
    for (let i = 0; i < n; i++) {
      const p = await ev(`(() => { const g = document.querySelectorAll(".st .grab")[${i}]; if (!g) return null; g.scrollIntoView({ block: "center", behavior: "instant" }); const r = g.getBoundingClientRect(); return r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; })()`); if (!p) continue;
      const m = (type, x, y, buttons) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons, clickCount: 1 });
      await m("mouseMoved", p[0], p[1], 0); await m("mousePressed", p[0], p[1], 1); for (const k of [20, 45, -30]) await m("mouseMoved", p[0] + k, p[1] + k / 3, 1); await m("mouseReleased", p[0], p[1], 0);
    }
    await sleep(250);
    for (const b of await ev(LAYOUT) || []) note(where, b + "（操作之后）");
    for (const e of new Set(errors)) note(where, "脚本错误 " + e);
  });
}
async function shoot(url, [tag, width, dark]) {
  await visit(url, width, { dark, reduce: false }, async ({ ev, send }) => {
    if (dark) await ev(`document.documentElement.dataset.theme = "dark"`);
    if (url === "/chapters/ch08/") await checkFootage(ev, send, `${url} @${tag}`);
    if (url === "/chapters/pilot/ch01/") await checkFootage(ev, send, `${url} @${tag}`, true);
    for (const id of await ev(`[...document.querySelectorAll(".st")].map(s => s.id)`)) {
      await ev(`(() => {
        const figure = document.getElementById("${id}");
        for (let el = figure.parentElement; el; el = el.parentElement) {
          if (el.tagName === "DETAILS") el.open = true;
        }
        figure.scrollIntoView({ block: "center", behavior: "instant" });
      })()`); await sleep(900);
      const [x, y, w, h] = await ev(`(() => { const r = document.getElementById("${id}").getBoundingClientRect(); return [r.x + scrollX, r.y + scrollY, r.width, r.height]; })()`); if (!w || !h) { note(url, id + " 截图时仍不可见"); continue; }
      const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: Math.max(0, x - 14), y: y - 14, width: w + 28, height: h + 28, scale: 1 } });
      fs.writeFileSync(path.join(shots, `${id}-${tag}.png`), Buffer.from(data, "base64"));
    }
  });
}

const jobs = list.flatMap(u => [1440, 390].map(w => () => check(u, w)));
if (shots) { fs.mkdirSync(shots, { recursive: true }); for (const u of list) for (const v of [["desktop", 1440, false], ["dark", 1440, true], ["phone", 390, false]]) jobs.push(() => shoot(u, v)); }
const total = jobs.length;
try { await Promise.all(Array.from({ length: LANES }, async () => { while (jobs.length) await jobs.shift()(); })); }
finally {
  // 浏览器主进程退出后，子进程可能仍在写入临时配置。等管道关闭再清理。
  const closed = new Promise(resolve => chrome.once("close", resolve));
  chrome.kill();
  await closed;
  await fs.promises.rm(profile, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 });
}
console.log(problems.sort().join("\n") || "没有发现问题"); console.log(`${list.length} 个页面，${total} 项，问题 ${problems.length} 条`);
process.exit(problems.length ? 1 : 0);
