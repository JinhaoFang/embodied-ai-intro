/*
  node site/build.mjs --offline
  CHROME=浏览器路径 node site/check-offline.mjs [双击版目录] [--http http://localhost:8000/]
  使用已装的 Playwright。只允许本地文件和可选的本机预览，浏览器禁用硬件加速。
*/
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const args = process.argv.slice(2);
const root = path.resolve(args[0] && args[0] !== "--http" ? args[0] : path.join(import.meta.dirname, "../build/offline"));
const base = pathToFileURL(root + path.sep);
const http = args.includes("--http") && new URL(args[args.indexOf("--http") + 1]);
if (http) assert.ok(/^https?:$/.test(http.protocol) && ["localhost", "127.0.0.1", "[::1]"].includes(http.hostname));
const pages = fs.readdirSync(root, { recursive: true }).filter(f => path.basename(f) === "index.html").sort();
assert.ok(pages.includes("index.html") && pages.length >= 51, "请先构建完整双击版");
const errors = [];
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--disable-gpu", "--disable-accelerated-video-decode"] });

async function tab(web = false) {
  const p = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(10000);
  if (!web) await p.context().setOffline(true);
  p.on("pageerror", err => errors.push(p.url() + " " + err.message));
  p.on("console", msg => { if (msg.type() === "error") errors.push(p.url() + " " + msg.text()); });
  await p.route(/^https?:/, route => {
    if (web && new URL(route.request().url()).origin === http.origin) return route.continue();
    errors.push("出现网络请求 " + route.request().url());
    return route.abort();
  });
  return p;
}

// 在脚本接管同号插图后核对真实锚点，包括闭环图新生成的跨章链接。
async function links() {
  const p = await tab(), ids = new Map(), anchors = [];
  for (const file of pages) {
    await p.goto(pathToFileURL(path.join(root, file)).href);
    const info = await p.evaluate(async () => {
      await document.fonts.ready;
      return {
        title: document.title,
        offline: document.documentElement.hasAttribute("data-offline"),
        fonts: [...document.fonts].some(f => f.status === "loaded"),
        ids: [...document.querySelectorAll("[id]")].map(el => el.id),
        urls: [...document.querySelectorAll("a[href],link[href],script[src],img[src],image[href]")]
          .map(el => new URL(el.getAttribute("href") || el.getAttribute("src"), document.baseURI).href)
          .filter(url => url.startsWith("file:")),
      };
    });
    assert.ok(info.offline && info.title && info.fonts, file + " 未正常载入");
    ids.set(file, new Set(info.ids));
    for (const url of info.urls) {
      const u = new URL(url);
      const dest = fileURLToPath(u), to = path.relative(root, dest);
      assert.ok(!path.isAbsolute(to) && !to.startsWith("..") && fs.statSync(dest).isFile(), file + " → " + url);
      if (u.hash && to.endsWith(".html")) anchors.push([file, to, decodeURIComponent(u.hash.slice(1))]);
    }
  }
  await p.close();
  for (const [src, to, id] of anchors) if (!ids.get(to)?.has(id)) errors.push(`${src} → ${to}#${id}`);
  console.log(`${pages.length} 个页面，${anchors.length} 个带锚点的站内链接`);
  assert.deepEqual(errors, []);
}

// 读取真实像素，空画布、被本地权限拦住的跨文件素材、只展示静态截图都会失败。
function frame(selector) {
  const c = document.querySelector(selector);
  if (!c) return 0;
  return c.getContext("2d").getImageData(0, 0, c.width, c.height).data.reduce((s, x) => s + x, 0);
}

async function tryBook(web = false) {
  const p = await tab(web), dir = web ? http : base;
  const url = part => new URL(part + (web ? "" : "index.html"), dir).href;
  await p.goto(url(""));
  await p.waitForSelector(".pour.is-on");
  assert.ok(await p.evaluate(frame, ".pour canvas"));
  assert.equal(await p.locator("#chapters .row[data-page^='chapters-pilot-']").count(),20);
  assert.equal(await p.locator("#original .row").count(),15);
  await p.locator(".row").first().click();
  await p.waitForURL(url("chapters/pilot/ch01/"));
  await p.locator(".pager-next").click();
  await p.waitForURL(url("chapters/pilot/ch02/"));
  await p.locator(".brand").click();
  await p.waitForURL(url(""));
  await p.locator("[data-continue]").click();
  await p.waitForLoadState();
  assert.ok(p.url().startsWith(url("chapters/pilot/ch02/")), "继续阅读丢失当前篇章");
  await p.goto(url(""));
  await p.locator("#original > summary").click();
  await p.locator("#original .row").first().click();
  await p.waitForURL(url("chapters/ch01/"));
  await p.locator(".pager-next").click();
  await p.waitForURL(url("chapters/ch02/"));
  await p.locator(".brand").click();
  await p.waitForURL(url(""));
  await p.locator("[data-continue]").click();
  await p.waitForLoadState();
  assert.ok(p.url().startsWith(url("chapters/ch02/")), "继续阅读返回了错误章节");
  await p.keyboard.press("/");
  await p.locator(".search-input input").fill("雅可比");
  const hit = p.locator(".sr").first();
  const dest = await hit.evaluate(a => a.href);
  assert.ok(dest.startsWith(dir.href) && dest.includes("#"));
  await p.keyboard.press("Enter");
  await p.waitForURL(dest);
  await p.waitForFunction(() => document.getElementById(decodeURIComponent(location.hash.slice(1)))?.getClientRects().length);

  for (const [ch, canvas, step] of [["08", "#footage canvas", '#footage [data-step="222"]'], ["12", "#fig-12-1 canvas", '#fig-12-1 [data-do="89"]']]) {
    await p.goto(url("chapters/ch" + ch + "/"));
    if (ch === "08") await p.waitForFunction(() => {
      const views = document.querySelectorAll("#footage canvas, #fig-8-3 canvas, #fig-8-12 canvas");
      return views.length === 8 && [...views].every(c => c.getContext("2d").getImageData(10, 10, 1, 1).data[3]);
    });
    const before = await p.evaluate(frame, canvas);
    await p.locator(step).click();
    await p.waitForFunction(([selector, previous]) => {
      const c = document.querySelector(selector);
      const now = c.getContext("2d").getImageData(0, 0, c.width, c.height).data.reduce((s, x) => s + x, 0);
      return now && now !== previous;
    }, [canvas, before]);
  }

  if (!web) {
    await p.setViewportSize({ width: 390, height: 844 });
    await p.goto(url("experiments/scripts/"));
    for (const file of ["ch12_recovery.py", "ch12_recovery.csv", "two_link_arm.urdf"]) {
      const a = p.locator(`a[href$="${file}"]`);
      const original = new URL(await a.evaluate(el => el.href));
      const [copy] = await Promise.all([p.waitForEvent("download"), a.click()]);
      assert.equal(copy.suggestedFilename(), file);
      assert.ok(fs.readFileSync(await copy.path()).equals(fs.readFileSync(original)), file + " 下载内容与原件不一致");
    }
  }
  await p.close();
  console.log(web ? "预览版导航、搜索、首页和两章录像已走查" : "断网导航、搜索、首页、两章录像和手机宽度的附件下载已走查");
}

try {
  await links();
  await tryBook();
  if (http) await tryBook(true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
