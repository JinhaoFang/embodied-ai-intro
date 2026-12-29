/*
第 9 章的前五个场景发生在同一间玩具屋里，规则来自 ch09-model.js（与 Python 实验一致）。
开头的哑剧（9.1）→ 亲手排一次（9.3）→ 想过多少种局面（9.4）→ 拿掉一样本事（9.5）→ 语言模型打分（9.6）。
图 9.7 用假设的开口与 RoboTwin 脚本的四次拉动请求对照。
*/
(() => {
  const S = window.Stage, M = window.ToyRoom, holder = document.getElementById("experiment-data");
  if (!S || !M || !holder || !document.getElementById("fig-9-3")) return;
  const { el, set, text, clamp, lerp, ease } = S, [TALLY, SEARCH] = JSON.parse(holder.textContent);
  const TOY = ["球", "积木", "鸭子"], WAIT = S.reduce ? 0 : 1;
  const say = ([k, a]) => k === "goto" ? (a === "box" ? "去盒边" : a === "home" ? "回起点" : `去${TOY[+a[1]]}那边`) : k === "pick" ? `拿起${TOY[a]}` : k === "put" ? "放进盒子" : k === "open" ? "开盖" : k === "drop" ? "放下" : "搬开椅子";

  // 三个玩具，原点在底部中心，高约 22
  function toy(parent, i) {
    const g = el("g", { class: "toy" }, parent);
    if (i === 0) { el("circle", { cx: 0, cy: -11, r: 11, class: "cup-body" }, g); el("path", { d: "M-10 -14Q0 -7 10 -14M-6 -2Q0 -9 6 -2", class: "toy-line" }, g); }
    else if (i === 1) { el("rect", { x: -10, y: -20, width: 20, height: 20, rx: 2.5, class: "cup-body" }, g); el("path", { d: "M-4 -5V-15H4M-4 -10H2", class: "toy-line" }, g); }
    else { el("path", { d: "M-15 -8Q-13 0 -3 0H5Q13 0 13 -8Q13 -11 9 -11Q13 -14 11 -19Q9 -24 3 -23Q-3 -22 -3 -15Q-3 -11 -8 -11Q-13 -11 -15 -14Z", class: "cup-body" }, g); el("path", { d: "M11 -19L18 -17L11 -15Z", class: "cup-rim" }, g); el("circle", { cx: 6, cy: -18, r: 1.6, fill: "var(--g5)" }, g); }
    return g;
  }

  // 屋子：画出状态，并把一个动作演出来。act() 返回 Promise
  const places = { home: "起点", p0: "A 点", p1: "B 点", p2: "C 点", box: "盒边" };
  function room(svg, W, floor, k, showPlaces = false) {
    const X = { home: 64 * k + 5, p0: W * .30, p1: W * .46, p2: W * .62, box: W * .88 }, reach = 34 * k, bw = 62 * k, bh = 40 * k;
    el("path", { d: `M0 ${floor}H${W}`, class: "edge" }, svg);
    if (showPlaces) {
      for (const [id, label] of Object.entries(places)) text(svg, X[id], floor + 20, label, "", "middle");
    }
    const back = el("g", {}, svg), toys = [], box = el("g", {}, svg), chair = el("g", { class: "chair" }, svg), bot = el("g", {}, svg);
    [0, 1, 2].forEach(i => { toys[i] = toy(back, i); });
    el("path", { d: `M${X.box - bw / 2} ${floor - bh}V${floor}H${X.box + bw / 2}V${floor - bh}`, class: "box-body" }, box); const lid = el("path", { class: "box-lid", "stroke-width": 6 * k }, box);
    el("path", { d: "M-15 0V-46M15 0V-24M-15 -24H15M-15 -46H-9", class: "chair-line" }, chair); const bang = text(svg, 0, 0, "", "big halo", "middle");
    const shade = el("path", { class: "bot-arm" }, bot); el("rect", { x: -22, y: -24, width: 40, height: 18, rx: 6, class: "bot-base" }, bot); [-13, 9].forEach(x => el("circle", { cx: x, cy: -5, r: 5, class: "bot-wheel" }, bot)); el("path", { d: "M-2 -24V-92", class: "bot-mast" }, bot); el("circle", { cx: -2, cy: -92, r: 6, class: "bot-joint" }, bot); const claw = el("path", { class: "bot-claw" }, bot);
    let s = null, p = { x: X.home, y: -50, r: 34, open: 1, lid: 0, chair: 1 }, wall = null, busy = 0;
    const stand = L => (L === "box" ? X.box - 86 * k : X[L] - reach);
    const at = (i, L) => {
      // 同一地点可叠放多个玩具，在画面上稍微错开，以免盖住彼此。
      const ids = [0, 1, 2].filter(j => s.toys[j] === L);
      return stand(L) + reach + (ids.indexOf(i) - (ids.length - 1) / 2) * 14 * k;
    };
    function draw() {
      set(bot, { transform: `translate(${p.x.toFixed(1)} ${floor}) scale(${k})` });
      set(shade, { d: `M-2 -92L${p.r} ${Math.min(-70, p.y - 24)}V${p.y - 14}` }); const o = 7 + 7 * p.open; set(claw, { d: `M${p.r - o} ${p.y}v-12h${2 * o}v12` });
      const a = -p.lid * 1.95; set(lid, { d: `M${X.box + bw / 2} ${floor - bh}l${-bw * Math.cos(a)} ${bw * Math.sin(a) * (p.lid ? 1 : 0)}` });
      if (!s) return; let inside = 0;
      s.toys.forEach((t, i) => { let x, y; if (t === "hand") { x = p.x + p.r * k; y = floor + (p.y + 14) * k; } else if (t === "inbox") { x = X.box + (inside++ - 1) * 17 * k; y = floor - 16 * k; } else { x = at(i, t); y = floor; } set(toys[i], { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})` }); });
      chair.style.opacity = wall ? p.chair : 0; if (wall) set(chair, { transform: `translate(${X[wall] - 26 * k - (1 - p.chair) * 60} ${floor}) scale(${k})` });
    }
    const tween = (to, ms) => new Promise(done => { if (!WAIT) { Object.assign(p, to); draw(); return done(); } const from = { ...p }, t0 = performance.now(), me = ++busy; const f = now => { if (me !== busy) return done(true); const u = clamp((now - t0) / ms, 0, 1), e = ease(u); for (const q in to) p[q] = lerp(from[q], to[q], e); draw(); u < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
    return {
      put(state, walls = []) { busy++; s = state; wall = walls[0] || null; p = { x: stand(s.robot), y: -50, r: 34, open: s.hold === null ? 1 : .25, lid: s.lid === "open" ? 1 : 0, chair: 1 }; bang.textContent = ""; draw(); },
      async act([a, arg], ok, next, speed = 1) {
        const ms = 430 / speed, pop = t => { bang.textContent = t; set(bang, { x: p.x + 20 * k, y: floor - 104 * k }); };
        bang.textContent = "";
        // 重置或重播会让当前 tween 返回 true，旧动作不能再覆盖新的房间。
        if (a === "goto") {
          const to = stand(arg);
          if (ok) { if (await tween({ x: to }, ms * 1.3)) return; }
          else {
            const from = p.x;
            if (await tween({ x: arg === wall ? to - 22 * k : lerp(from, to, .7) }, ms)) return;
            pop("？");
            if (await tween({ x: from }, ms * .8)) return;
          }
        } else if (a === "pick") {
          if (await tween({ y: -14 }, ms * .6)) return;
          if (ok) s = next;
          if (await tween({ open: ok ? .25 : .1 }, ms * .2)) return;
          if (await tween({ y: -50 }, ms * .6)) return;
          if (!ok) {
            pop("？");
            if (await tween({ open: s.hold === null ? 1 : .25 }, ms * .2)) return;
          }
        } else if (a === "open") {
          if (await tween({ r: 52, y: -44 }, ms * .5)) return;
          if (ok) {
            s = next;
            if (await tween({ lid: 1, y: -66 }, ms * .7)) return;
          } else {
            if (await tween({ r: 60 }, ms * .15) || await tween({ r: 50 }, ms * .15)) return;
            pop("？");
          }
          if (await tween({ r: 34, y: -50 }, ms * .4)) return;
        } else if (a === "put") {
          if (await tween({ r: 80, y: ok ? -34 : -48 }, ms * .7)) return;
          if (ok) s = next; else pop("？");
          if (await tween({ r: 34, y: -50, open: s.hold === null ? 1 : .25 }, ms * .6)) return;
        } else if (a === "drop") {
          if (await tween({ y: -14 }, ms * .6)) return;
          if (ok) s = next;
          if (await tween({ open: 1 }, ms * .15) || await tween({ y: -50 }, ms * .4)) return;
        } else if (a === "clear") {
          if (await tween({ chair: 0 }, ms * 1.6)) return;
          if (ok) { wall = null; s = next; }
        }
        if (ok) s = next; draw(); if (bang.textContent) setTimeout(() => { bang.textContent = ""; }, 900);
      },
    };
  }
  const chips = (box, steps, mark = []) => { box.innerHTML = steps.map((a, i) => `<li class="${mark[i] || ""}">${say(a)}</li>`).join(""); };
  const sleep = ms => new Promise(r => setTimeout(r, WAIT ? ms : 0));
  const kOf = W => clamp(W / 820, .56, 1);
  const H0 = W => Math.round(150 * kOf(W) + 24);

  /* 图 9.1　哑剧 */
  function sceneMime() {
    let r = null, token = 0, mark = [], hold = true, view = M.initial(3, 1);
    const steps = M.script(3);
    const api = S.mount("fig-9-1", {
      label: "照着清单收玩具的机器人", cls: "room", controls: S.options("start", [["held", "开始时手里拿着积木"], ["free", "开始时两手空空"]], 0, "开局") + S.button("again", "再看一遍"),
      height: H0, init(api) { api.root.querySelector(".st-extra").innerHTML = `<ol class="chips"></ol>`; },
      pick(v) { hold = v === "held"; play(); }, act: () => play(),
      draw(svg, W, H) { r = room(svg, W, H - 14, kOf(W)); r.put(view); return () => {}; },
    });
    if (!api) return; const list = api.root.querySelector(".chips"); chips(list, steps); api.say("它照着清单，一步一步做。");
    async function play() {
      const me = ++token, w = M.world(3, { held: hold ? 1 : null, slip: 0 }); view = w.s; r.put(view); mark = []; chips(list, steps, mark); api.say(hold ? "它照着清单，一步一步做。" : "同一份清单，换成两手空空的开局。"); await sleep(700);
      for (let i = 0; i < steps.length; i++) {
        if (me !== token) return; mark[i] = "is-now"; chips(list, steps, mark); const ok = w.step(steps[i]); await r.act(steps[i], ok, w.s, 1.25); if (me !== token) return; view = w.s; mark[i] = ok ? "is-ok" : "is-no"; chips(list, steps, mark);
        if (hold && i === 1) api.say("手里有东西，盖子没打开。清单上没有写“开盖要空出手”，它就接着往下做。");
      }
      const n = w.s.toys.filter(t => t === "inbox").length; api.say(n ? `清单走完，<b>${n} 个玩具都进了盒子</b>。同样的 14 步，差别只在开始时手里有没有东西。` : `清单走完，它停下来，像是完成了任务。盒子里<b>一个玩具也没有</b>。`);
    }
    let begun = false; new IntersectionObserver(([e]) => { if (e.isIntersecting && !begun) { begun = true; play(); } }, { threshold: .5 }).observe(api.root);
  }

  /* 图 9.3　亲手排一次 */
  function scenePlan() {
    let s = M.initial(3, 1), done = [], r = null, token = 0, lock = false;
    const why = ([k, a]) => k === "pick" ? (s.hold !== null ? "手里已经有东西" : s.toys[a] === "inbox" ? "已经在盒子里" : "得先走到它旁边") : k === "put" ? (s.hold === null ? "手里没有东西" : s.robot !== "box" ? "得先走到盒边" : "盖子还关着") : k === "open" ? (s.lid === "open" ? "已经开了" : s.robot !== "box" ? "得先走到盒边" : "开盖要空出手") : k === "drop" ? "手里没有东西" : "已经在这里";
    const menu = () => [...Object.keys(places).map(L => ["goto", L]), ["open"], ["drop"], ...[0, 1, 2].map(i => ["pick", i]), ["put", s.hold ?? 0]];
    const can = a => M.actions(s).some(b => b[0] === a[0] && b[1] === a[1]);
    const api = S.mount("fig-9-3", {
      label: "亲手给机器人排步骤", cls: "room", ask: "还是那间屋子，手里拿着积木，盖子关着。这回你来排",
      controls: S.button("auto", "让它自己想", true) + S.button("reset", "从头来"), height: W => H0(W) + 16,
      init(api) { api.root.querySelector(".st-extra").innerHTML = `<div class="acts" role="group" aria-label="可选的动作"></div>`; api.root.querySelector(".acts").addEventListener("click", e => { const b = e.target.closest("button"); if (b) choose(JSON.parse(b.dataset.a)); }); },
      act(a) { if (a === "reset") { token++; lock = false; s = M.initial(3, 1); done = []; r.put(s); paint("盖子怎么也打不开的时候，想想手里的东西。"); } else auto(); },
      draw(svg, W, H) { r = room(svg, W, H - 30, kOf(W), true); r.put(s); return () => {}; },
    });
    if (!api) return; const box = api.root.querySelector(".acts");
    const buttons = menu().map(() => box.appendChild(document.createElement("button")));
    function paint(msg) {
      menu().forEach((a, i) => {
        const b = buttons[i], ok = can(a), [action, to] = a;
        b.type = "button";
        b.dataset.a = JSON.stringify(a);
        b.className = ok ? "" : "is-off";
        b.setAttribute("aria-disabled", String(!ok));
        b.textContent = action === "goto" ? (to === "home" ? "回起点" : "去" + places[to]) : action === "put" ? "放进盒子" : say(a);
        const items = TOY.filter((_, j) => s.toys[j] === to);
        const hint = !ok ? why(a) : action === "goto" ? items.join("、") : "";
        if (hint) b.appendChild(document.createElement("small")).textContent = hint;
      });
      if (msg) api.say(msg);
    }
    async function choose(a) {
      if (lock) return; if (!can(a)) return paint(`现在做不了“${a[0] === "put" ? "放进盒子" : say(a)}”：<b>${why(a)}</b>。这就是它的前提。`);
      lock = true; const me = token, next = M.apply(s, a); s = next; done.push(a); paint(); await r.act(a, true, next, 1.5); if (me !== token) return; lock = false;
      const left = M.plan(s).steps.length;
      api.say(M.goal(s) ? `全收好了，用了 <b>${done.length} 步</b>。${done.length === 13 ? "这就是最短的走法。" : "最短的走法是 13 步。"}` : `已经走了 ${done.length} 步。从现在的局面出发，最少还要 <b>${left} 步</b>。`);
    }
    async function auto() {
      if (lock || M.goal(s)) return;
      const me = ++token, p = M.plan(s); lock = true; api.say(`它在脑子里试了 <b>${p.thought}</b> 种局面，找到 ${p.steps.length} 步的走法。`); await sleep(1100);
      for (const a of p.steps) { if (me !== token) return; const n = M.apply(s, a); s = n; done.push(a); paint(); await r.act(a, true, n, 1.7); }
      if (me === token) { lock = false; api.say(`收好了，一共 <b>${done.length} 步</b>。先放下积木，腾出手，才有办法开盖。`); }
    }
    paint("能做的动作是亮的，灰的写着为什么做不了。");
  }

  /* 图 9.4　想过多少种局面 */
  function sceneSearch() {
    let n = 3, one = false, shown = 0, goal = 793, raf = 0, ctx = null, cv = null, order = null, cw = 0, ch = 0;
    const fmt = v => v.toLocaleString("en-US");
    const api = S.mount("fig-9-4", {
      label: "玩具越多，要想的局面越多", ask: "每个黄点是它动手之前想过的一种局面。给它多加几个玩具",
      controls: S.options("n", [1, 2, 3, 4, 5].map(i => [i, `${i} 个`]), 2, "玩具个数") + S.options("how", [["all", "一起想"], ["one", "一次只想一个"]], 0, "怎么想"), height: () => 1,
      init(api) { api.root.querySelector(".st-extra").innerHTML = `<canvas class="field" role="img" aria-label="黄点的面积表示想过的局面数"></canvas>`; cv = api.root.querySelector("canvas"); },
      pick(v, g) { if (g === "n") n = +v; else one = v === "one"; grow(); },
      draw(svg, W) {
        cw = W; ch = W < 560 ? 330 : 390; const d = Math.min(3, devicePixelRatio || 1), c = Math.sqrt(W * ch * .92 / (.87 * SEARCH[4].astar_expanded)), cols = Math.floor(W / c), rows = Math.floor(ch / (c * .87)), pts = [];
        cv.width = W * d; cv.height = ch * d; cv.style.height = ch + "px"; ctx = cv.getContext("2d"); ctx.scale(d, d); const cx = W / 2, cy = ch / 2, rt = S.rng(4);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = (i + .5 + (j % 2) * .5) * c, y = (j + .5) * c * .87; pts.push([((x - cx) / W) ** 4 + ((y - cy) / ch) ** 4 + rt() * .002, x, y]); }
        order = pts.sort((a, b) => a[0] - b[0]); order.r = c * .39; shown = 0; dots(goal); return () => {};
      },
    });
    if (!api) return;
    function dots(k) { // 只补画新增的点；变少时整张重画
      if (!ctx) return; const css = getComputedStyle(document.documentElement); if (k < shown) { ctx.clearRect(0, 0, cw, ch); shown = 0; }
      ctx.fillStyle = css.getPropertyValue("--cup"); const r = order.r * 2, end = Math.min(k, order.length); for (let i = shown; i < end; i++) ctx.fillRect(order[i][1] - r / 2, order[i][2] - r / 2, r, r); shown = end;
    }
    function grow() {
      const row = SEARCH.find(q => q.n_toys === n); goal = one ? row.hierarchical_expanded : row.astar_expanded; cancelAnimationFrame(raf); const from = goal < shown ? 0 : shown, t0 = performance.now(), ms = S.reduce ? 1 : 1300; if (goal < shown) dots(0);
      const f = now => { const u = clamp((now - t0) / ms, 0, 1); dots(Math.round(from + (goal - from) * u * u)); if (u < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f);
      api.say(one ? `一次只想一个玩具，${n} 个加起来只想了 <b>${fmt(goal)}</b> 种局面，计划还是同样的 ${row.plan_length} 步。` : `${n} 个玩具一起想，想了 <b>${fmt(goal)}</b> 种局面，换来 ${row.plan_length} 步的计划。${n === 5 ? `要是不估计剩余步数，得想 ${fmt(row.bfs_expanded)} 种，是现在这一片的八倍。` : ""}`);
    }
    new MutationObserver(() => { shown = 0; ctx?.clearRect(0, 0, cw, ch); dots(goal); }).observe(document.documentElement, { attributeFilter: ["data-theme"] }); grow();
  }

  /* 图 9.5　拿掉一样本事 */
  function sceneSkills() {
    const KIND = [["full", "一样不少", "全部具备"], ["blind", "不看结果", "规划但不监控"], ["forget", "不记原因", "监控但不用失败原因"], ["stuck", "不会搬椅子", "没有 clear 动作"]], START = [["free", "两手空空", "标准"], ["held", "手里有积木", "手里已有玩具"], ["wall", "椅子挡着球", "有玩具被挡"], ["both", "两样都有", "两者都有"]];
    let kind = "forget", start = "wall", r = null, token = 0, view = M.initial(3), walls = ["p0"];
    const api = S.mount("fig-9-5", {
      label: "拿掉机器人的一样本事", cls: "room", ask: "拿掉它的一样本事，再给它一间不太顺利的屋子",
      controls: `<span class="st-pair"><span class="st-lab">机器人</span>${S.options("kind", KIND, 2, "机器人的本事")}</span><span class="st-pair"><span class="st-lab">开局</span>${S.options("start", START, 2, "开局")}</span>${S.button("go", "再跑一局")}`, height: H0,
      init(api) { api.root.querySelector(".st-extra").innerHTML = `<ol class="chips"></ol>`; const t = document.createElement("div"); t.className = "tally"; api.root.querySelector(".st-foot").before(t); },
      pick(v, g) { if (g === "kind") kind = v; else start = v; play(); }, act: () => play(),
      draw(svg, W, H) { r = room(svg, W, H - 14, kOf(W)); r.put(view, walls); return () => {}; },
    });
    if (!api) return; const list = api.root.querySelector(".chips"), tally = api.root.querySelector(".tally");
    const END = { success: "成功", finished: "做完了清单却没收好", timeout: "耗到 60 步上限", nowhere: "认输停下" };
    function count() {
      const row = TALLY.find(q => q.agent === KIND.find(k => k[0] === kind)[2] && q.scenario === START.find(k => k[0] === start)[2]);
      const parts = [["success", row.success], ["finished", row.script_done], ["timeout", row.timeout], ["nowhere", row.gave_up]].filter(q => q[1]);
      tally.innerHTML = `<div class="bar">${parts.map(([k, v]) => `<i class="t-${k}" style="flex:${v}"></i>`).join("")}</div><p>同类开局 300 局，${parts.map(([k, v]) => `${END[k]} <b>${v}</b> 局`).join("，")}，平均每局 ${row.mean_actions_all.toFixed(1)} 步。${start === "free" ? "" : "单局示意固定玩具身份，统计时随机选取。"}</p>`; return row;
    }
    async function play() {
      const me = ++token, held = start === "held" || start === "both" ? 1 : null; walls = start === "wall" || start === "both" ? ["p0"] : []; count();
      const w = M.world(3, { held, walls }); view = w.s; r.put(view, walls); let steps = [], mark = [], bumps = 0; api.say("它先想好一份计划，再动手。");
      for (const e of M.run(kind, w)) {
        if (me !== token) return;
        if (e.type === "plan") { steps = e.steps; mark = []; chips(list, steps, mark); if (e.replans) { list.classList.remove("is-new"); void list.offsetWidth; list.classList.add("is-new"); } await sleep(e.replans ? 420 : 800); }
        else if (e.type === "act") {
          mark[e.i] = "is-now"; chips(list, steps, mark); await r.act(e.a, e.ok, w.s, bumps > 2 ? 3 : 1.5); if (me !== token) return; view = w.s; walls = w.walls; mark[e.i] = e.ok ? "is-ok" : "is-no"; chips(list, steps, mark);
          if (!e.ok && e.a[0] === "goto") { bumps++; api.say(kind === "forget" ? `撞上椅子 <b>${bumps}</b> 次了。它知道没走成，却没记住为什么，重新想出来的第一步还是往那边去。` : kind === "blind" ? "撞上椅子了。它没有看结果，接着做下一步。" : "撞上椅子了。它记住这边过不去，重新想一份计划。"); }
          else if (!e.ok && e.a[0] === "pick" && view.toys[e.a[1]] !== view.robot) api.say(`它没到${TOY[e.a[1]]}旁边就伸手，抓了空。`);
          else if (!e.ok && e.a[0] === "pick" && kind !== "blind") { api.say("滑脱了。玩具还在地上，重新想出来的第一步还是拿起它。"); }
          else if (!e.ok && e.a[0] === "pick") { api.say("滑脱了，它没有发现，空着手往盒边走。"); }
          if (bumps >= 14) return api.say(`它会这样一直撞到第 60 步。<b>它按固定规则重排，没记下挡路的椅子，还是选了原来的路。</b>`);
        } else api.say(e.why === "success" ? `<b>收好了</b>，用了 ${e.used} 步，中途重新计划 ${e.replans} 次。` : e.why === "nowhere" ? `它记得球那边过不去，也知道自己搬不动椅子，<b>第 ${e.used} 步就认输停下</b>。` : `计划做完了，盒子里只有 <b>${w.s.toys.filter(t => t === "inbox").length}</b> 个玩具，它并不知道。`);
      }
    }
    count(); api.say("它先想好一份计划，再动手。"); let begun = false; new IntersectionObserver(([e]) => { if (e.isIntersecting && !begun) { begun = true; play(); } }, { threshold: .4 }).observe(api.root);
  }

  /* 图 9.6　该不该做 × 做不做得成 */
  function sceneScore() {
    let hold = true, open = false; const ROW = [["放进盒子", .45, () => hold && open], ["开盖", .25, () => !hold && !open], ["去积木那边", .1, () => true], ["去鸭子那边", .1, () => true], ["放下", .05, () => hold], ["回起点", .05, () => true]];
    S.mount("fig-9-6", {
      label: "语言模型的分数乘上可行性", ask: "机器人站在盒边。改一改手里和盖子的状态，看哪一步胜出",
      controls: S.options("hold", [["1", "手里拿着球"], ["0", "手空着"]], 0, "手") + S.options("lid", [["0", "盖子关着"], ["1", "盖子开着"]], 0, "盖子"), height: W => W < 560 ? 262 : 286,
      pick(v, g, api) { if (g === "hold") hold = v === "1"; else open = v === "1"; api.update(); },
      draw(svg, W, H, api) {
        const small = W < 560, x0 = small ? 78 : 104, xa = x0 + (W - x0) * .37, xb = x0 + (W - x0) * (small ? .62 : .56), w1 = (xa - x0 - 34) / .45, w2 = (W - xb - 44) / .45, rh = (H - 34) / 6;
        text(svg, x0, 14, small ? "该不该做" : "语言模型：该不该做", "s"); text(svg, (xa + xb) / 2, 14, small ? "做得成？" : "现在做得成吗", "s", "middle"); text(svg, xb, 14, "乘起来", "s");
        const rows = ROW.map(([n, p], i) => { const y = 30 + rh * i + rh / 2, g = el("g", {}, svg); const name = text(g, x0 - 10, y + 5, n, "", "end"); el("rect", { x: x0, y: y - 8, width: p * w1, height: 16, rx: 3, fill: "var(--g3)" }, g); text(g, x0 + p * w1 + 6, y + 5, p.toFixed(2), "n"); const m = el("path", { class: "ink", transform: `translate(${(xa + xb) / 2} ${y})` }, g), bar = el("rect", { x: xb, y: y - 8, height: 16, rx: 3, class: "cup-body" }, g), v = text(g, 0, y + 5, "", "n"); return { name, m, bar, v }; });
        return () => {
          const val = ROW.map(([, p, f]) => (f() ? p : 0)), top = Math.max(...val), wins = ROW.filter((_, i) => val[i] === top).map(q => q[0]), name = wins.join("</b>”和“<b>");
          rows.forEach((q, i) => { const ok = ROW[i][2](); set(q.m, { d: ok ? "M-6 0L-2 5L7 -5" : "M-5 -5L5 5M5 -5L-5 5" }); q.m.style.opacity = ok ? 1 : .35; set(q.bar, { width: val[i] * w2 }); q.v.textContent = val[i].toFixed(2); set(q.v, { x: xb + val[i] * w2 + 6 }); q.name.setAttribute("class", "t" + (val[i] === top ? " b" : "")); });
          api.say(hold && !open ? `“<b>${name}</b>”并列最高。真正该做的是“放下”，可它只有 0.05 分：打分只看眼前这一步，不知道放下之后就能开盖。` : hold ? "盖子开着，“<b>放进盒子</b>”现在做得成，两边的分数一致。" : !open ? "手一空，“<b>开盖</b>”就做得成了。可是谁来让它先把手空出来呢？" : `“<b>${name}</b>”并列最高，去拿下一个玩具。`);
        };
      },
    });
  }

  // 图 9.7 假设开口由读者给出。固定指令不能决定这个量。
  function sceneDrawer() {
    const need = 12, total = 4 * 4;
    let gap = null;
    S.mount("fig-9-7", {
      label: "比较拉动请求和抽屉开口", ask: "拖动把手试几种开口。光看请求，能确定开了多大吗？",
      controls: S.button("unknown", "只看请求") + S.button("7", "7 cm") + S.button("16", "16 cm"),
      height: () => 228,
      act(name, api) { gap = name === "unknown" ? null : Number(name); api.update(); },
      draw(svg, W, H, api) {
        const left = Math.max(6, (W - 650) / 2), edge = left + (W - 2 * left) * .34;
        const scale = (W - left - 36 - edge) / total;
        const X = cm => edge + scale * cm;
        text(svg, left, 21, W < 420 ? "请求 / cm" : "拉动请求", "b");
        for (let j = 0; j < 4; j++) {
          const x = X(j * 4), end = X((j + 1) * 4);
          el("path", { d: `M${x} 38H${end-3}l-5 -5`, class: "edge" }, svg);
          text(svg, (x + end) / 2, 21, W < 420 ? "4" : "4 cm", "n", "middle");
        }
        el("path", { d: `M${left} 74H${edge}V102H${left}Z M${left} 178H${edge}V194H${left}Z`, fill: "var(--g2)" }, svg);
        const space = el("rect", { x: edge, y: 102, height: 70, fill: "var(--cup)", opacity: .34 }, svg);
        const base = el("path", { fill: "none", stroke: "var(--g5)", "stroke-width": 5 }, svg);
        const pull = el("g", { "aria-valuemin": 0, "aria-valuemax": total }, svg);
        el("rect", { x: -14, y: -35, width: 46, height: 70, class: "hit" }, pull);
        el("path", { d: "M0 -15h16v30H0", fill: "none", stroke: "var(--g5)", "stroke-width": 6 }, pull);
        el("circle", { cx: 16, cy: 0, r: 8, class: "knob" }, pull);
        el("path", { d: `M${X(need)} 75V188`, class: "ref" }, svg);
        text(svg, X(need), 66, "至少 12 cm", "b", "middle");
        const caption = text(svg, W / 2, H - 9, "", "b", "middle");
        const change = v => { gap = clamp(Math.round(v), 0, total); api.update(); };
        S.drag(pull, { label: "试设抽屉开口（厘米）", at: () => [X(gap ?? total), 139],
          move: x => change((x - edge) / scale), nudge: dx => change((gap ?? total) + dx) });
        return () => {
          const known = gap !== null, front = X(gap ?? total);
          set(space, { width: known ? gap * scale : 0 });
          set(base, { d: `M${left + 5} 172H${front}V106`, "stroke-dasharray": known ? "" : "5 6" });
          set(pull, { transform: `translate(${front} 139)`, "aria-valuenow": gap ?? total,
            "aria-valuetext": known ? "假设 " + gap + " 厘米" : "开口未知，把手在请求终点，左右键试设" });
          caption.textContent = known ? `假设开口 ${gap} cm` : "虚框按请求画出，开口未知";
          if (!known) api.say("请求一共拉 16 cm。还缺抽屉的位置记录，暂时不能判断。");
          else if (gap < need) api.say(`还差 <b>${need - gap} cm</b>。先比较手和把手的位移，看看它们是从哪里开始分开的。`);
          else api.say(`<b>${gap === need ? "刚好达到门槛" : "多出 " + (gap - need) + " cm"}</b>。开口这一项通过了，接着还得查手能不能绕过柜沿。`);
        };
      },
    });
  }

  sceneMime(); scenePlan(); sceneSearch(); sceneSkills(); sceneScore(); sceneDrawer();
})();
