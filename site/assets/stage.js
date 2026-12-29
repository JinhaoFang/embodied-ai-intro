/*
场景工具箱（window.Stage），给闭环图与各章的可操作场景共用。
约定：灰的是世界，实心黄（cup）是真的杯子，黄色散点（cloud、ghost）是程序以为的杯子。
每个场景按容器的真实像素宽度绘制，宽度变化时重画，手机上字号不缩小；状态放在场景自己的闭包里，重画不丢。
场景接管原图的编号与图注，原图留给打印和没有脚本的环境。能拖的东西也能用方向键操作。
*/
window.Stage = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; };

  function el(tag, attrs, parent, text) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    parent?.append(n);
    return n;
  }
  const set = (n, attrs) => { for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const text = (parent, x, y, s, cls = "", anchor = "start") => el("text", { x, y, class: "t " + cls, "text-anchor": anchor }, parent, s);

  function rng(seed) {
    return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

  // 散点云：点按向日葵的排法铺成二维正态分布，疏密就是把握大小
  function unitCloud(n) {
    const r = rng(7), out = [];
    for (let i = 0; i < n; i++) {
      const rad = Math.sqrt(-2 * Math.log(1 - (i + .5) / n)), a = i * 2.39996 + r() * .5;
      out.push([rad * Math.cos(a), rad * Math.sin(a)]);
    }
    return out;
  }
  function cloud(parent, { n = 150, size = 3, cls = "" } = {}) {
    const pts = unitCloud(n), node = el("path", { class: "cloud " + cls, "stroke-width": size }, parent);
    return { node, set(x, y, sx, sy = sx, angle = 0) {
      const c = Math.cos(angle), s = Math.sin(angle);
      node.setAttribute("d", pts.map(([u, v]) => `M${(x + u * sx * c - v * sy * s).toFixed(1)} ${(y + u * sx * s + v * sy * c).toFixed(1)}h0`).join(""));
    } };
  }

  // 侧视的杯子，单位宽 100；place 的 (x, y) 是杯底中点，w 是杯口宽
  const CUP = "M-50 -104L-37 -5Q-36 0 -31 0H31Q36 0 37 -5L50 -104Z";
  function cup(parent, cls = "") {
    const g = el("g", { class: "cup " + cls }, parent);
    el("path", { d: CUP, class: "cup-body" }, g);
    el("path", { d: "M18 -100L13 0H31Q36 0 37 -5L50 -104Z", class: "cup-side" }, g);
    el("ellipse", { cx: 0, cy: -104, rx: 50, ry: 10, class: "cup-rim" }, g);
    el("ellipse", { cx: 0, cy: -103, rx: 43, ry: 7, class: "cup-in" }, g);
    return { node: g, place(x, y, w = 40, tilt = 0) { g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tilt.toFixed(1)}) scale(${(w / 100).toFixed(4)})`); } };
  }
  // 程序以为的杯子：同样的轮廓，用散点填
  function ghost(parent, cls = "") {
    const g = el("g", { class: "ghost " + cls }, parent), r = rng(3); let d = "";
    for (let y = -108; y <= -4; y += 9) for (let x = -52; x <= 52; x += 9) {
      const px = x + (r() - .5) * 6, py = y + (r() - .5) * 6, half = 37 + 13 * (-py / 104);
      if (Math.abs(px) < half && py > -112 && py < -2) d += `M${px.toFixed(1)} ${py.toFixed(1)}h0`;
    }
    el("path", { d, class: "cloud", "stroke-width": 2.6, "vector-effect": "non-scaling-stroke" }, g);
    return { node: g, place(x, y, w = 40) { g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${w / 100})`); } };
  }
  // 从上往下伸的夹爪；(x, y) 是指尖高度的中点，open 是两指间距
  function gripper(parent, top = -400) {
    const g = el("g", { class: "grip" }, parent);
    const stem = el("path", { class: "grip-stem" }, g), palm = el("rect", { class: "grip-palm", rx: 3 }, g);
    const f = [el("path", { class: "grip-finger" }, g), el("path", { class: "grip-finger" }, g)];
    return { node: g, place(x, y, open = 40, s = 1) {
      const up = y - 46 * s;
      set(stem, { d: `M${x} ${up}V${top}`, "stroke-width": 15 * s });
      set(palm, { x: x - 27 * s, y: up - 9 * s, width: 54 * s, height: 16 * s });
      f.forEach((n, i) => { const k = i ? 1 : -1, fx = x + k * (open / 2 + 4 * s); set(n, { d: `M${x + k * 20 * s} ${up + 4 * s}L${fx} ${up + 16 * s}V${y}`, "stroke-width": 8 * s }); });
    } };
  }
  function camera(parent, { x, y, angle = 0, s = 1 }) {
    const g = el("g", { class: "cam" }, parent);
    el("path", { d: "M12 -6L21 -11V11L12 6Z", class: "cam-hood" }, g);
    el("rect", { x: -16, y: -11, width: 29, height: 22, rx: 4, class: "cam-body" }, g);
    el("circle", { cx: -5, cy: 0, r: 4, class: "cam-dot" }, g);
    const place = (x, y, a = angle) => g.setAttribute("transform", `translate(${x} ${y}) rotate(${a}) scale(${s})`);
    place(x, y);
    return { node: g, place };
  }

  // 指针坐标换成场景坐标；at() 给出把手当前位置，move(x, y) 收到新位置，nudge(dx, dy) 给方向键
  // 数值与读屏用语分开，便于表达“正负 2 厘米”一类不以数字开头的读数。
  // 同组其他控件、预设和复原也可能改变读数，在场景重画后一起更新。
  const values = new WeakMap();
  function syncValue(node) {
    const reader = values.get(node);
    if (!reader) return;
    const label = reader.value?.();
    const n = reader.number ? reader.number() : parseFloat(label);
    if (label !== undefined && node.getAttribute("aria-valuetext") !== String(label)) node.setAttribute("aria-valuetext", label);
    if (Number.isFinite(n) && node.getAttribute("aria-valuenow") !== String(n)) node.setAttribute("aria-valuenow", n);
  }
  function drag(node, { label, at, move, nudge, value, number, end }) {
    const svg = node.ownerSVGElement || node;
    set(node, { tabindex: 0, role: "slider", "aria-label": label, class: (node.getAttribute("class") || "") + " grab" });
    if (value || number) values.set(node, { value, number });
    const speak = () => syncValue(node);
    const point = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
    let off = null, pointerId = null;
    // SVG 的拖柄可能是一个 g，部分触屏仍会把它的纵向操作交给页面滚动。
    node.addEventListener("touchstart", e => {
      if (e.touches.length === 1 && e.cancelable) e.preventDefault();
    }, { passive: false });
    node.addEventListener("pointerdown", e => {
      if (e.button || !e.isPrimary || pointerId !== null) return;
      pointerId = e.pointerId;
      e.preventDefault(); node.setPointerCapture(e.pointerId); node.focus({ preventScroll: true }); node.closest(".st")?.classList.add("is-touched");
      const [x, y] = point(e), a = at() || [x, y]; off = [a[0] - x, a[1] - y]; node.classList.add("is-held");
    });
    node.addEventListener("pointermove", e => { if (!off || e.pointerId !== pointerId) return; const [x, y] = point(e); move(x + off[0], y + off[1]); speak(); });
    const stop = e => { if (!off || e.pointerId !== pointerId) return; pointerId = null; off = null; node.classList.remove("is-held"); end?.(); speak(); };
    node.addEventListener("pointerup", stop); node.addEventListener("pointercancel", stop);
    node.addEventListener("lostpointercapture", stop);
    node.addEventListener("keydown", e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault(); nudge(d[0] * (e.shiftKey ? 5 : 1), d[1] * (e.shiftKey ? 5 : 1)); speak(); end?.();
    });
    speak();
    return node;
  }

  // 只在看得见的时候跑动画；减少动态效果时不跑，always 用于必须随时间推进的模拟
  function ticker(node, fn, always = false) {
    let raf = 0, last = 0, seen = false;
    const step = now => { const dt = clamp((now - last) / 1000, 0, .12); last = now; fn(dt); raf = requestAnimationFrame(step); };
    const sync = () => {
      const on = seen && !document.hidden && (always || !reduce);
      if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(step); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { rootMargin: "80px" }).observe(node);
    document.addEventListener("visibilitychange", sync);
  }

  /*
  mount(图号锚点, { id, label, ask, height(W), draw(svg, W, H), controls, extra })
  draw 建好图形并返回 update()；返回对象的 redraw() 强制重画，update() 只刷新，say(html) 改那句结论。
  */
  function mount(figId, o) {
    const fig = document.getElementById(figId);
    if (!fig) return null;
    const root = document.createElement("div");
    root.className = "st " + (o.cls || ""); root.id = figId; fig.id = figId + "-static"; fig.classList.add("st-src");
    root.setAttribute("role", "group"); root.setAttribute("aria-label", o.label);
    root.innerHTML = `${o.id ? `<span id="${o.id}" class="st-anchor"></span>` : ""}${o.ask ? `<p class="st-ask">${o.ask}</p>` : ""}<div class="st-extra"></div><div class="st-scene"></div>
      <div class="st-foot"><p class="st-say"></p><div class="st-bar">${o.controls || ""}</div></div><p class="st-sr" aria-live="polite"></p>`;
    const cap = fig.querySelector("figcaption");
    if (cap) { const c = document.createElement("div"); c.className = "st-cap"; c.innerHTML = cap.innerHTML; root.append(c); }
    fig.before(root);
    const scene = root.querySelector(".st-scene"), sayEl = root.querySelector(".st-say"), sr = root.querySelector(".st-sr");
    let update = () => {}, W = 0, timer = 0;
    const api = { root, scene, svg: null,
      say(html) { if (sayEl.innerHTML === html) return; sayEl.innerHTML = html; clearTimeout(timer); timer = setTimeout(() => { sr.textContent = sayEl.textContent; }, 900); },
      update: () => update(),
      redraw() { const w = Math.round(scene.clientWidth); if (!w) return; W = w; const H = o.height(w); scene.textContent = ""; api.svg = el("svg", { class: "st-svg", viewBox: `0 0 ${w} ${H}`, width: w, height: H }, scene);
        const paint = o.draw(api.svg, w, H, api);
        const handles = [...root.querySelectorAll(".grab")].filter(node => values.has(node));
        update = () => {
          paint?.();
          handles.forEach(syncValue);
        };
        update();
      }
    };
    o.init?.(api);
    new ResizeObserver(() => { if (Math.abs(Math.round(scene.clientWidth) - W) > 1) api.redraw(); }).observe(scene);
    api.redraw();
    root.querySelectorAll("[data-pick]").forEach(b => b.addEventListener("click", () => { pick(root, b.dataset.group, b.dataset.pick); o.pick?.(b.dataset.pick, b.dataset.group, api); }));
    root.querySelectorAll("[data-do]").forEach(b => b.addEventListener("click", () => o.act?.(b.dataset.do, api)));
    if (location.hash && [figId, o.id].includes(location.hash.slice(1))) requestAnimationFrame(() => root.scrollIntoView());
    return api;
  }
  const pick = (root, group, v) => root.querySelectorAll(`[data-group="${group}"]`).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.pick === v)));
  const options = (group, list, on = 0, label = "") => `<span class="st-seg" role="group"${label ? ` aria-label="${label}"` : ""}>${list.map(([v, t], i) => `<button type="button" data-group="${group}" data-pick="${v}" aria-pressed="${i === on}">${t}</button>`).join("")}</span>`;
  const button = (act, t, main) => `<button type="button" class="st-btn${main ? " is-main" : ""}" data-do="${act}">${t}</button>`;

  const footage = window.courseFootage;
  // 按步号取帧：同一时间只跳一处，后来的请求顶掉旧的
  function frames(url, fps) {
    const video = document.createElement("video");
    video.muted = true; video.playsInline = true; video.preload = "auto"; video.src = url;
    const want = new Map(); let busy = false;
    const next = () => {
      if (busy || video.readyState < 1) return;
      const e = want.entries().next().value; if (!e) return;
      want.delete(e[0]); busy = true;
      const t = (e[1].step + .4) / fps, done = () => { busy = false; e[1].cb(video); next(); };
      if (Math.abs(video.currentTime - t) < 1e-3 && video.readyState >= 2) return done();
      video.addEventListener("seeked", done, { once: true }); video.currentTime = t;
    };
    video.addEventListener("loadeddata", next);
    return { video, get(key, step, cb) { want.set(key, { step, cb }); next(); } };
  }

  return { el, set, text, rng, gauss, cloud, unitCloud, cup, ghost, gripper, camera, drag, syncValue, ticker, mount, options, button, pick, footage, frames, clamp, lerp, ease, reduce };
})();
