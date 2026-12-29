/*
章首的闭环：信号沿着环一直在流，中间一只小机械臂在搬杯子。
点任何一站，看它拿到什么、交出什么；“掐断这一环”会让中间的机械臂以对应的方式失败。
本章讲到的站是黄色的。代替各章静态的 fig-N-M-roadmap.svg，章号从图的锚点读出。
*/
(() => {
  const fig = document.querySelector(".fig-roadmap");
  if (!fig || !window.Stage) return;
  const S = Stage, { el, set, text, clamp, lerp, ease } = S;
  const ch = +fig.id.split("-")[1];
  const N = {
    policy: { name: "策略与决策", short: "策略", io: "拿到观测，交出动作：手往哪走，合不合。", cut: "画面照常进来，却没有人决定下一步，手停在原地。", chs: [4, 9, 10, 12, 13, 14] },
    control: { name: "控制器", io: "拿到动作，交出每个关节该用的力矩。", cut: "知道该去哪，却没有东西盯着误差，手晃过了头，把杯子碰倒。", chs: [2, 11] },
    body: { name: "身体与世界", io: "拿到力矩，手真的动了，杯子真的被碰到。仿真时，这一站由物理引擎来演。", cut: "指令全对，手指却夹不住，杯子提到一半滑了下去。", chs: [2, 3, 11] },
    sense: { name: "传感器与观测", short: "传感器", io: "看着真实的世界，交出画面和读数。", cut: "画面停在了刚才。杯子已经被人挪开，手还是往老地方伸。", chs: [1, 5, 8] },
    train: { name: "数据与训练", short: "训练", io: "拿到示范和试错的记录，交出策略的参数。它发生在机器人上岗之前。", cut: "策略的参数是随机的。手会动，但不知道自己在往哪动。", chs: [4, 12, 13, 14] },
    task: { name: "任务与规则", short: "规则", io: "规定什么算做完：杯子离桌就行，还是要放稳？规则不同，同一局可以算成功，也可以算失败。", chs: [1, 5, 9, 15] },
    judge: { name: "成功判定", short: "判定", io: "拿真实的结果对照规则，说这一局成没成。", cut: "没有人看结果。手里是空的，照样记了成功。", chs: [5, 6, 15] },
    eval: { name: "评测与边界", short: "评测", io: "拿到许多局的成败，交出成功率，以及它在哪些条件下才算数。一局成功说明不了什么。", chs: [6, 15] },
  };
  const FOCUS = { 1: [], 2: ["control", "body"], 3: ["body"], 4: ["train", "policy"], 5: ["judge", "policy", "control", "body", "sense"], 6: ["eval", "judge"], 7: [], 8: ["sense"], 9: ["policy", "task"],
    10: ["policy"], 11: ["control", "body"], 12: ["train", "policy"], 13: ["train", "policy"], 14: ["train", "policy"], 15: ["judge", "eval", "task"] };
  const here = FOCUS[ch] || [];
  const ICON = {
    train: "M4 9 20 2 36 9 20 16Z M4 16 20 23 36 16 M4 23 20 30 36 23", task: "M8 30V3 M8 5Q14 1 21 5T34 5V20Q28 24 21 20T8 20",
    policy: "M6 16H14Q19 16 19 11V7H33 M19 12V21Q19 26 24 26H33 M29 3 33 7 29 11 M29 22 33 26 29 30", control: "M4 6H12 M18 6H36 M12 3H18V9H12Z M4 16H24 M30 16H36 M24 13H30V19H24Z M4 26H9 M15 26H36 M9 23H15V29H9Z",
    body: "M8 30H26 M17 30V25 M17 25 9 12 M9 12 24 5 M24 5 30 12 M26 17 30 12 35 16", judge: "M6 11V3H14 M26 3H34V11 M34 21V29H26 M14 29H6V21 M12 16 18 22 29 10",
    sense: "M3 9H11L14 4H25L29 9H37V29H3Z M27 18a7 7 0 1 1-14 0 7 7 0 0 1 14 0", eval: "M4 3V29H37 M12 24V17 M21 24V10 M30 24V5" };
  const RING = ["policy", "control", "body", "sense"];
  let sel = here[0] || "sense", cut = null, clock = 0, flow = 0, api;

  // 中间的小戏：一轮 5.2 秒，杯子每轮先被人挪一下，再由手去拿
  const T = 5.2, spots = [196, 268, 226, 290, 208, 252];
  const LOCAL = { w: 340, table: 150, base: [70, 138], l1: 104, l2: 96, cup: 26 };
  let film = {};
  function play(t) {
    const k = Math.floor(t / T), u = t - k * T, from = spots[k % 6], x = spots[(k + 1) % 6], nudged = lerp(from, x, ease((u - .15) / .5));
    const home = [150, 62], hover = 74, touch = LOCAL.table - 16;
    let aim = cut === "sense" ? from : cut === "judge" ? x + 34 : x, hand = home.slice(), open = 1, cx = nudged, cy = 0, tilt = 0, ok = 0;
    if (cut === "policy") return { hand: [home[0], home[1] + Math.sin(t * 1.4) * 1.2], open, cx, cy, tilt, ok, aim: nudged };
    if (cut === "train") return { hand: [150 + 58 * Math.sin(t * 1.9) + 34 * Math.sin(t * 3.1 + 1), 74 + 26 * Math.sin(t * 2.3 + 2)], open: .5 + .5 * Math.sin(t * 4), cx, cy, tilt, ok, aim: nudged };
    const go = ease((u - .9) / .9), down = ease((u - 1.8) / .5), up = ease((u - 2.7) / .7), back = ease((u - 4.1) / .8);
    hand = [lerp(home[0], aim, go), lerp(lerp(home[1], hover, go), touch, down)];
    open = 1 - ease((u - 2.35) / .25);
    const held = cut !== "sense" && cut !== "judge" && cut !== "control";
    if (cut === "control") {
      const w = clamp((u - .9) / 1.2, 0, 1) * (u < 3 ? 1 : Math.max(0, 1 - (u - 3)));
      hand[0] += 34 * w * Math.sin((u - .9) * 6.4);
      const hit = clamp((u - 2.05) / .35, 0, 1); tilt = 90 * ease(hit); cx += 16 * ease(hit); cy = 10 * ease(hit);
    }
    hand[1] = lerp(hand[1], hover - 6, up);
    if (held && u > 2.6) {
      const slip = cut === "body" ? clamp((u - 3.1) / .28, 0, 1) : 0;
      cy = Math.min(0, hand[1] - touch) * (slip ? 0 : 1); if (slip) cy = -46 * (1 - slip * slip);
      if (cut !== "body") cy = lerp(cy, 0, ease((u - 4) / .5));
    }
    if (u > 4 && held && cut !== "body") { hand[1] = lerp(hand[1], touch, ease((u - 4) / .5)); open = ease((u - 4.5) / .2); if (u > 4.6) hand = [lerp(x, home[0], ease((u - 4.6) / .6)), lerp(touch, home[1], ease((u - 4.6) / .6))]; }
    else if (u > 4.1) { hand = [lerp(hand[0], home[0], back), lerp(hand[1], home[1], back)]; open = Math.max(open, back); }
    if (u > 3.3 && u < 5) ok = (cut === "judge" || (held && cut !== "body")) ? 1 : -1;
    return { hand, open, cx, cy, tilt, ok, aim: aim === x ? nudged : aim };
  }

  function drawFilm(g, x, y, s) {
    g.setAttribute("transform", `translate(${x} ${y}) scale(${s})`);
    el("path", { d: `M20 ${LOCAL.table}H${LOCAL.w}`, class: "edge" }, g);
    const belief = S.cloud(g, { n: 60, size: 2.4 }), cup = S.cup(g);
    el("path", { d: `M${LOCAL.base[0] - 22} ${LOCAL.table}v-10h44v10`, fill: "var(--g5)" }, g);
    const a = el("path", { class: "loop-arm", "stroke-width": 15 }, g), b = el("path", { class: "loop-arm is-in", "stroke-width": 9 }, g);
    const j = [0, 1, 2].map(i => el("circle", { class: "loop-joint", r: 6 - i }, g)), grip = el("path", { class: "grip-finger", "stroke-width": 4.5 }, g);
    const ok = el("g", { class: "loop-ok" }, g); el("circle", { r: 12 }, ok); const mark = el("path", {}, ok);
    film = { draw(p) {
      const [hx, hy] = p.hand, wy = hy - 26, [bx, by] = LOCAL.base, dx = hx - bx, dy = wy - by, d = Math.min(Math.hypot(dx, dy), LOCAL.l1 + LOCAL.l2 - 1);
      const a0 = Math.atan2(dy, dx), c = clamp((LOCAL.l1 ** 2 + d * d - LOCAL.l2 ** 2) / (2 * LOCAL.l1 * d), -1, 1), e = [bx + LOCAL.l1 * Math.cos(a0 - Math.acos(c)), by + LOCAL.l1 * Math.sin(a0 - Math.acos(c))];
      const path = `M${bx} ${by}L${e[0].toFixed(1)} ${e[1].toFixed(1)}L${hx.toFixed(1)} ${wy.toFixed(1)}`;
      set(a, { d: path }); set(b, { d: path }); [[bx, by], e, [hx, wy]].forEach((q, i) => set(j[i], { cx: q[0], cy: q[1] }));
      const o = 9 + 9 * p.open; set(grip, { d: `M${hx - o} ${hy + 8}V${wy + 12}H${hx + o}V${hy + 8}M${hx} ${wy + 12}V${wy}` });
      cup.place(p.cx, LOCAL.table + p.cy - (p.tilt ? 9 * p.tilt / 90 : 0), LOCAL.cup, p.tilt);
      belief.node.style.opacity = cut === "policy" ? .35 : 1; belief.set(p.aim, LOCAL.table - 13, cut === "sense" ? 13 : 7, cut === "sense" ? 9 : 7);
      ok.style.opacity = p.ok ? 1 : 0; set(ok, { transform: `translate(${LOCAL.w - 14} 24)` }); set(mark, { d: p.ok > 0 ? "M-5 0L-1.5 4L5.500 -4" : "M-4 -4L4 4M4 -4L-4 4" });
    } };
  }

  api = S.mount(fig.id, {
    label: "机器人运行的闭环", cls: "loop",
    ask: here.length ? `这一章在闭环的${here.slice(0, 2).map(k => `“${N[k].name}”`).join("和")}${here.length > 2 ? "等几" : here.length > 1 ? "这两" : "这一"}站` : "先看整个环，再逐站打开",
    controls: S.button("cut", "掐断这一环", true),
    height: W => W < 560 ? 560 : 400,
    act() { cut = cut === sel ? null : sel; clock = Math.floor(clock / T) * T + (S.reduce ? 3.5 : 0); paint(); },
    draw(svg, W, H) {
      const small = W < 560, cxm = small ? W / 2 : W * .455, rx = small ? W / 2 - 46 : W * .275, top = small ? 118 : 58, bot = small ? 372 : 330, mid = (top + bot) / 2, r = 72;
      const L = cxm - rx, R = cxm + rx;
      const at = { policy: [L, mid], control: [cxm, top], body: [R, mid], sense: [cxm, bot] };
      if (small) Object.assign(at, { train: [L, 34], judge: [R, 480], task: [cxm, 480], eval: [L, 480] });
      else Object.assign(at, { train: [L, 0 + top - 18], judge: [W - 56, mid], task: [W - 56, top - 18], eval: [W - 56, bot + 6] });
      if (!small) at.train = [56, mid];
      const track = el("path", { class: "loop-track", d: `M${L} ${mid}V${top + r}Q${L} ${top} ${L + r} ${top}H${R - r}Q${R} ${top} ${R} ${top + r}V${bot - r}Q${R} ${bot} ${R - r} ${bot}H${L + r}Q${L} ${bot} ${L} ${bot - r}Z` }, svg);
      const line = (a, b) => el("path", { class: "loop-side", d: `M${at[a]}L${at[b]}` }, svg);
      line("train", "policy"); line("body", "judge"); line("task", "judge");
      if (small) el("path", { class: "loop-side", d: `M${R} 480V528H${L}V480` }, svg); else line("judge", "eval");
      const g = el("g", {}, svg), s = small ? Math.min(.86, (R - L - 40) / LOCAL.w) : Math.min(1.16, (R - L - 84) / LOCAL.w);
      drawFilm(g, cxm - LOCAL.w * s / 2, mid - 86 * s, s);
      const len = track.getTotalLength(), stop = {};
      for (const k of RING) { let best = 1e9; for (let q = 0; q < 240; q++) { const p = track.getPointAtLength(len * q / 240), d = Math.hypot(p.x - at[k][0], p.y - at[k][1]); if (d < best) { best = d; stop[k] = q / 240; } } }
      stop.policy = 0;
      const between = ["动作", "力矩", "画面、读数", "观测"], corner = [[L, top], [R, top], [R, bot], [L, bot]];
      corner.forEach(([x, y], i) => { const left = i === 0 || i === 3, up = i < 2; text(svg, x + (left ? 26 : -26), y + (up ? 40 : -30), between[i], "s halo", left ? "start" : "end"); });
      const tokens = Array.from({ length: 16 }, () => el("circle", { r: 3.6, class: "loop-token" }, svg));
      const nodes = {};
      for (const k in N) {
        const [x, y] = at[k], ring = RING.includes(k), big = ring ? 27 : 22, n = el("g", { class: "loop-node", tabindex: 0, role: "button", "aria-label": N[k].name }, svg);
        el("circle", { cx: x, cy: y, r: big + 9, class: "hit" }, n); el("circle", { cx: x, cy: y, r: big + 5, class: "halo" }, n); el("circle", { cx: x, cy: y, r: big, class: "disc" }, n);
        el("path", { d: ICON[k], transform: `translate(${x - 20 * (ring ? .72 : .6)} ${y - 16 * (ring ? .72 : .6)}) scale(${ring ? .72 : .6})` }, n);
        const below = !(k === "control" || (small && k === "train")) , ty = k === "control" ? y - big - 13 : y + big + 20;
        if (small && k === "train") text(n, x + 32, y + 5, N[k].name, "b halo"); else text(n, clamp(x, small ? 38 : 0, W - (small ? 38 : 0)), below ? ty : ty, small ? (N[k].short || N[k].name) : N[k].name, "b halo", "middle");
        nodes[k] = n;
        const go = () => { if (sel !== k) { sel = k; cut = null; } paint(); };
        n.addEventListener("click", go); n.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
        if (here.includes(k)) n.classList.add("is-here");
      }
      const slash = el("path", { class: "loop-cut" }, svg);
      api = api || {};
      view = { tokens, track, len, stop, nodes, slash, at };
      return paint;
    },
  });
  var view;
  function paint() {
    if (!view || !api?.root) return;
    for (const k in view.nodes) { view.nodes[k].classList.toggle("is-sel", k === sel); view.nodes[k].classList.toggle("is-cut", k === cut); view.nodes[k].setAttribute("aria-pressed", String(k === sel)); }
    const btn = api.root.querySelector('[data-do="cut"]'), n = N[sel];
    btn.hidden = !n.cut; btn.textContent = cut ? "接回去" : "掐断这一环"; btn.setAttribute("aria-pressed", String(!!cut));
    if (cut) { const [x, y] = view.at[cut]; view.slash.setAttribute("d", `M${x - 19} ${y + 19}L${x + 19} ${y - 19}`); } else view.slash.setAttribute("d", "");
    const entry = document.documentElement.hasAttribute("data-offline") ? "index.html" : "";
    const links = n.chs.filter(c => c !== ch).map(c => `<a href="../ch${String(c).padStart(2, "0")}/${entry}">${c}</a>`).join("、");
    api.say(`<b>${n.name}</b>　${cut ? n.cut : n.io}<br><span class="loop-links">${n.chs.includes(ch) ? "本章讲它" : ""}${links ? `${n.chs.includes(ch) ? "，" : ""}也见第 ${links} 章` : ""}</span>`);
    step(0);
  }
  function step(dt) {
    if (!view) return;
    clock += dt; if (cut !== "policy" || !dt) flow += dt * .045; else flow += dt * .045;
    const lit = RING.includes(sel) ? sel : here.find(k => RING.includes(k)) || "sense", i = RING.indexOf(lit), a = view.stop[lit], b = i === 3 ? 1 : view.stop[RING[i + 1]];
    view.tokens.forEach((n, q) => {
      const u = (flow + q / view.tokens.length) % 1, p = view.track.getPointAtLength(u * view.len), inside = u > a && u < b;
      set(n, { cx: p.x.toFixed(1), cy: p.y.toFixed(1) }); n.classList.toggle("is-on", inside && !cut); n.style.opacity = cut && lit === cut && inside ? 0 : 1;
    });
    film.draw?.(play(S.reduce && !cut ? 3.6 : clock));
  }
  paint();
  S.ticker(api.root, step);
})();
