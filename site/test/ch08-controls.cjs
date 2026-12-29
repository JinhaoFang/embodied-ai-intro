/*
 * 需要已安装的 Playwright。独立于 npm test 的无浏览器模型核对。
 * CHROME=浏览器路径 node site/test/ch08-controls.cjs
 * CHROME=浏览器路径 node site/test/ch08-controls.cjs build/offline
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const offline = process.argv[2];
const url = offline ? pathToFileURL(path.resolve(offline, "chapters/ch08/index.html")).href
                    : "http://localhost:8000/chapters/ch08/";
const rows = fs.readFileSync(path.resolve(__dirname, "../../experiments/data/ch08_droid_gripper.csv"), "utf8")
  .trim().split(/\r?\n/).slice(1).map(row => row.split(",").map(Number));

async function check(browser, width) {
  const mobile = width < 500, errors = [];
  const p = await browser.newPage({
    viewport: { width, height: 860 }, hasTouch: mobile, isMobile: mobile,
    reducedMotion: width === 1440 ? "no-preference" : "reduce",
    colorScheme: width === 390 ? "dark" : "light",
  });
  p.setDefaultTimeout(8000);
  p.on("pageerror", err => errors.push(err.message));
  if (offline) await p.context().setOffline(true);
  await p.goto(url);
  await p.evaluate(async () => {
    await document.fonts.ready;
    const node = document.querySelector("#fig-8-5");
    node.closest("details").open = true;
  });
  const fig = i => p.locator("#fig-8-" + i);
  const grab = (i, j = 0) => fig(i).locator(".grab").nth(j);
  const now = async n => Number(await n.getAttribute("aria-valuenow"));
  const say = i => fig(i).locator(".st-say").innerText();
  const click = n => mobile ? n.tap() : n.click();
  const action = (i, act) => click(fig(i).locator('[data-do="' + act + '"]'));
  const point = async n => {
    await n.evaluate(el => el.scrollIntoView({ behavior: "instant", block: "center" }));
    const r = await n.boundingBox();
    return [r.x + r.width / 2, r.y + r.height / 2];
  };
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", {
    type: "touch" + type, touchPoints: type === "End" ? [] : [{ x, y, id: 1 }],
  });
  const drag = async (n, dx, dy = 0) => {
    const [x, y] = await point(n);
    if (mobile) {
      await touch("Start", x, y);
      await touch("Move", x + dx, y + dy);
      await touch("End");
    } else {
      await p.mouse.move(x, y); await p.mouse.down();
      await p.mouse.move(x + dx, y + dy); await p.mouse.up();
    }
  };
  const sliders = () => p.locator('.st [role=slider], .v[role=slider]').evaluateAll(nodes =>
    nodes.filter(n => {
      const a = ["min", "now", "max"].map(k => n.getAttribute("aria-value" + k));
      return !n.getAttribute("aria-valuetext") || a.some(v => v == null || !Number.isFinite(+v))
        || +a[0] > +a[1] || +a[1] > +a[2];
    }).map(n => n.getAttribute("aria-label")));
  await grab(5).waitFor();
  assert.deepEqual(await sliders(), []);
  await grab(3).press("ArrowRight");
  assert.equal(await now(grab(3)), rows[301][1]);

  const cup = fig(4).getByRole("slider", { name: "杯子的距离" });
  await drag(cup, -1200);
  await cup.press("Shift+ArrowLeft");
  assert.equal(await now(cup), .8);
  await click(fig(4).locator('[data-pick="table"]'));
  await drag(cup, -1200);
  await drag(fig(4).getByRole("slider", { name: "相机高度" }), 0, -220);
  assert.equal(await now(cup), .5);
  assert.match(await say(4), /杯口都落到照片下方/);
  await click(fig(4).locator('[data-pick="photo"]'));
  assert.equal(await now(cup), .8);

  const dots = fig(6).locator(".grab"), copies = key => p.locator('.v[data-v="' + key + '"]');
  await dots.nth(1).press("ArrowRight");
  assert.equal(await now(dots.nth(1)), 4.2);
  assert.equal(await now(copies("sa")), 4.2);
  await copies("a").first().press("ArrowRight");
  assert.equal(await now(dots.first()), 50.5);
  await drag(dots.first(), 1200);
  await drag(dots.nth(1), 1200);
  assert.equal(await now(dots.first()), 62);
  assert.equal(await now(dots.nth(1)), 6);
  assert.deepEqual(await copies("a").allTextContents(), ["62", "62"]);
  assert.ok(await dots.nth(1).evaluate(n => n.getBoundingClientRect().right <= n.ownerSVGElement.getBoundingClientRect().right));
  await action(6, "reset");
  assert.equal(await now(dots.first()), 50);
  assert.equal(await now(dots.nth(1)), 4);
  assert.equal(await now(copies("a").last()), 50);

  // 一次触摸或一次点击就能看见滑落，提前松开和自动松开都恢复观测。
  const hold = fig(7).locator("[data-hold]"), auto = fig(7).locator('[data-do="drop"]');
  const waitCovered = hidden => p.waitForFunction(h => !!document.querySelector("#fig-8-7 .cup.is-out") === h, hidden);
  await point(hold);
  await hold.focus();
  await p.keyboard.down("Space"); await waitCovered(true);
  await p.keyboard.up("Space"); await waitCovered(false);
  await click(auto); await waitCovered(true);
  assert.match(await say(7), /滑落/);
  await click(auto); await waitCovered(false);
  await click(auto); await waitCovered(true); await waitCovered(false);
  assert.equal(await auto.getAttribute("aria-pressed"), "false");

  await drag(grab(8), 1200);
  await grab(8).press("Shift+ArrowRight");
  assert.equal(await now(grab(8)), 11);
  assert.ok(await grab(8).evaluate(n => n.getBoundingClientRect().right <= n.ownerSVGElement.getBoundingClientRect().right + .1));
  await action(8, "clear");
  assert.equal(await now(grab(8)), 0);
  await grab(9).press("ArrowRight");
  assert.equal(await now(grab(9)), 9);
  assert.match(await say(9), /196/);
  await grab(9).press("ArrowLeft");
  assert.equal(await now(grab(9)), 8);
  assert.match(await say(9), /0 局/);

  // 标定板叠合后，方向键还应允许离开吸附区。
  await drag(grab(10), 3 * (mobile ? 11 : 13), -4 * (mobile ? 11 : 13));
  assert.equal(await now(grab(10)), 0);
  await grab(10).press("ArrowRight");
  assert.ok(await now(grab(10)) > 0);
  await action(11, "control");
  assert.equal(await now(grab(11)), 123);
  await action(11, "end");
  assert.equal(await now(grab(11)), 335);

  const pin = grab(12), other = grab(12, 1);
  assert.equal(await now(pin), rows[154][1]);
  assert.match(await fig(12).locator(".duo p").first().innerText(), /154 步.*\n指令 0.69.*反馈 0.95/);
  if (!mobile) { await drag(pin, 1); assert.equal(await now(pin), rows[154][1]); }
  await pin.press("ArrowRight");
  assert.equal(await now(pin), rows[155][1]);
  await drag(pin, -1200);
  assert.equal(await now(pin), rows[128][1]);
  await pin.press("ArrowLeft");
  assert.equal(await now(pin), rows[128][1]);
  await drag(other, -1200);
  assert.equal(await now(other), rows[128][1]);
  const [a, b] = await Promise.all([pin.boundingBox(), other.boundingBox()]);
  assert.ok(Math.abs(a.y - b.y) >= a.height);
  await drag(pin, 1300);
  assert.equal(await now(pin), rows[241][1]);
  assert.equal(await now(other), rows[128][1]);
  await action(12, "reset");
  assert.equal(await now(pin), rows[154][1]);
  assert.equal(await now(other), rows[222][1]);
  assert.deepEqual(await sliders(), []);
  assert.deepEqual(errors, []);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await p.close();
  console.log(width + " px 第 8 章控件、遮挡、逐帧对齐与复原通过");
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME, args: ["--disable-gpu", "--disable-accelerated-video-decode"]
  });
  try { for (const width of [1440, 390, 320]) await check(browser, width); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
