/*
第 8 章的十个场景，逐一代替图 8.3–8.12。公式与参数同 experiments/ch08_pixels_to_state.py 和 figures/ch08.py，
录像、夹爪与像素数来自随页的公开 CSV；教学设定的误差大小在图注里写明。
顺序：谁看得见（8.3）→ 一个像素只给方向（8.4）→ 误差椭圆（8.5）→ 合成（8.6）→ 遮挡（8.7）→ 噪声与偏差（8.8）→
二百局（8.9）→ 手眼标定（8.10）→ 延迟（8.11）→ 夹爪读数（8.12）。
*/
(() => {
  const holder = document.getElementById("experiment-data"), S = window.Stage;
  if (!holder || !S || !document.getElementById("fig-8-4")) return;
  const { el, set, text, clamp, lerp, ease } = S;
  const [BENCH, ROWS, PIXELS] = JSON.parse(holder.textContent);
  const N = ROWS.length, FPS = (N - 1) / ROWS[N - 1].time_s;
  const cm = (v, d = 1) => `${v.toFixed(d)} cm`;
  const range = (node, lo, hi) => set(node, { "aria-valuemin": lo, "aria-valuemax": hi });
  const F_PX = 240 / Math.tan(18.5 * Math.PI / 180); // 480 行、视场角 37° 的焦距，约 717 像素
  const clipHref = document.querySelector('#fig-8-1 a[href$=".mp4"], #fig-8-1-static a[href$=".mp4"]')?.href;

  // 把画面变灰，只留杯子的黄。规则同 ch08_cup_pixels.py，边缘改成渐变
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const buf = document.createElement("canvas"), bctx = buf.getContext("2d", { willReadFrequently: true });
  function isolate(video, view, canvas, crop = [0, 0, 400, 300]) {
    const [x, y, w, h] = crop;
    if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
    buf.width = w; buf.height = h;
    bctx.drawImage(video, x, view * 300 + y, w, h, 0, 0, w, h);
    const img = bctx.getImageData(0, 0, w, h), d = img.data, h0 = view === 2 ? 42.5 : 39.5; // 手腕相机里木桌偏黄，门槛抬高一点
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b), c = hi - lo + .001;
      let a = 0;
      if (hi === r && g > b) { const hue = 60 * (g - b) / c; a = smooth(h0, h0 + 4, hue) * smooth(.42, .6, c / hi) * smooth(55, 85, hi); }
      else if (hi === g) { const hue = 120 + 60 * (b - r) / c; a = (1 - smooth(63, 69, hue)) * smooth(.4, .55, c / hi) * smooth(55, 85, hi); }
      const l = 34 + .8 * (.3 * r + .59 * g + .11 * b);
      d[i] = l + a * (Math.min(255, r * 1.12) - l); d[i + 1] = l * .99 + a * (Math.min(255, g * 1.05) - l * .99); d[i + 2] = l * .95 + a * (b * .7 - l * .95);
    }
    canvas.getContext("2d").putImageData(img, 0, 0);
  }

  /* 图 8.3　谁看得见杯子 */
  function sceneViews() {
    const names = ["桌边相机一", "桌边相机二", "手腕相机"], keys = ["side1", "side2", "wrist"], max = keys.map(k => Math.max(...PIXELS.map(p => p[k])));
    let step = 300, reel = null, canv = [], head, vals;
    const at = i => PIXELS[i];
    const paint = api => {
      api.update(); reel?.get("v", step, v => canv.forEach((c, k) => isolate(v, k, c)));
    };
    S.mount("fig-8-3", {
      label: "三台相机各自能看到多少杯子", ask: "把画面里不是杯子的部分都变灰，三台相机各剩下多少？", cls: "views",
      height: () => 172,
      init(api) {
        api.root.querySelector(".st-extra").innerHTML = `<div class="tri">${names.map(n => `<div><canvas width="400" height="300" role="img" aria-label="${n}，只有杯子保留颜色"></canvas><span>${n}</span></div>`).join("")}</div>`;
        canv = [...api.root.querySelectorAll("canvas")];
        S.footage(clipHref).then(url => { reel = S.frames(url, FPS); paint(api); }).catch(() => { api.root.querySelector(".st-extra").replaceChildren(document.querySelector("#fig-8-3-static img").cloneNode()); });
      },
      draw(svg, W, H, api) {
        const x0 = W < 560 ? 62 : 88, x1 = W - 8, X = i => x0 + (x1 - x0) * i / (N - 1), short = W < 560 ? ["相机一", "相机二", "手腕"] : names;
        keys.forEach((k, j) => {
          const y = 42 + j * 44;
          text(svg, x0 - 12, y - 4, short[j], "", "end"); el("path", { d: `M${x0} ${y}H${x1}`, class: "hair" }, svg);
          let d = `M${x0} ${y}`; PIXELS.forEach((p, i) => { d += `L${X(i).toFixed(1)} ${(y - 32 * Math.sqrt(p[k] / max[j])).toFixed(1)}`; });
          el("path", { d: d + `L${x1} ${y}Z`, class: "cup-body" }, svg);
        });
        const gone = [X(249), X(296)];
        el("path", { d: `M${gone[0]} 42V36H${gone[1]}V42`, class: "edge" }, svg); text(svg, (gone[0] + gone[1]) / 2, 28, "3.3 秒看不见", "b halo", "middle");
        const line = el("path", { class: "ink" }, svg), grab = el("g", {}, svg); el("rect", { x: x0 - 8, y: 0, width: x1 - x0 + 16, height: H, class: "hit" }, grab);
        head = el("circle", { r: 8, cy: 150, class: "knob" }, grab); const tm = text(svg, 0, 168, "", "n", "middle");
        const go = i => {
          const next = clamp(Math.round(i), 0, N - 1);
          if (next !== step) { step = next; paint(api); }
        };
        const seek = x => go((x - x0) / (x1 - x0) * (N - 1));
        S.drag(range(grab, 0, ROWS.at(-1).time_s), {
          label: "录像时间", at: () => null, move: seek, nudge: (dx, dy) => go(step + dx - dy),
          number: () => ROWS[step].time_s, value: () => `${ROWS[step].time_s.toFixed(1)} 秒，第 ${step} 帧`
        });
        const point = e => seek(new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x);
        grab.addEventListener("pointerdown", e => { if (!e.button) point(e); });
        grab.addEventListener("pointermove", e => { if (!e.buttons && e.pointerType === "mouse") point(e); });
        return () => {
          const x = X(step), p = at(step), t = ROWS[step].time_s;
          set(line, { d: `M${x} 6V142` }); set(head, { cx: x }); set(tm, { x: clamp(x, x0 + 14, x1 - 14) }); tm.textContent = t.toFixed(1) + " s";
          const say = (k, i) => p[k] < 6 ? `${["相机一", "相机二", "手腕相机"][i]}<b>看不见</b>` : `${["相机一", "相机二", "手腕相机"][i]} <b>${p[k]}</b> 个`;
          api.say(`第 ${t.toFixed(1)} 秒，画面里属于杯子的像素：${keys.map(say).join("，")}。左右拖动，换个时刻再看。`);
        };
      },
    });
  }

  /* 图 8.4　一个像素只告诉你方向 */
  function scenePixel() {
    let mode = "photo", d = 3, h = .6, touched = false; const ROW0 = 240 + F_PX * .6 / 3, TALL = .4;
    const f = F_PX, near = () => mode === "photo" ? .8 : .5, farthest = 3.95;
    const api = S.mount("fig-8-4", {
      id: "camera", label: "拖动杯子，看照片变不变", ask: "拖一拖杯子，看右上角的照片变不变",
      controls: S.options("mode", [["photo", "只有照片"], ["table", "知道桌面在哪"]], 0, "已知条件"),
      height: W => W < 560 ? 330 : 380,
      pick(v, g, api) { touched = true; mode = v; h = .6; d = clamp(d, near(), farthest); api.redraw(); },
      draw(svg, W, H, api) {
        const small = W < 560, P = (W - 56) / 4.25, floor = H - 58, cx = 30, iw = small ? 132 : 210, ih = iw * .75, ix = W - iw - 1, iy = 1, k = iw / 640, defs = el("defs", {}, svg);
        const cp = el("clipPath", { id: "in84" }, defs); el("rect", { x: ix, y: iy, width: iw, height: ih }, cp);
        const cs = el("clipPath", { id: "sc84" }, defs); el("rect", { x: 0, y: -10, width: W, height: mode === "table" ? floor + 10 : H }, cs);
        const g = el("g", { "clip-path": "url(#sc84)" }, svg), fan = el("path", { class: "fan" }, g), rays = el("path", { class: "ray" }, g);
        if (mode === "table") { el("path", { d: `M${cx} ${floor}H${W}`, class: "edge" }, svg); for (let m = 1; m <= 4; m++) text(svg, cx + 12 + m * P, floor + 38, m + " m", "s", "middle"); }
        const blind = el("path", { stroke: "var(--g5)", "stroke-width": 5 }, svg), blindT = text(svg, 0, floor + 20, "看不到桌面的一段", "s", "middle");
        const post = el("path", { class: "edge" }, svg), camG = el("g", {}, svg), cam = S.camera(camG, { x: cx, y: 0, s: small ? .8 : 1 });
        const cup = S.cup(svg);
        el("rect", { x: ix, y: iy, width: iw, height: ih, fill: "var(--sheet)", stroke: "var(--ink)", "stroke-width": 1.5 }, svg);
        const pg = el("g", { "clip-path": "url(#in84)" }, svg), pcup = S.cup(pg), row = el("path", { class: "ref" }, pg); text(svg, ix + iw, iy + ih + 18, "相机拍到的照片", "s", "end");
        const distance = v => { touched = true; d = clamp(v, near(), farthest); api.update(); };
        const height = v => { h = clamp(v, .3, 1); api.update(); };
        cup.node.addEventListener("pointerdown", () => { touched = true; });
        S.drag(range(cup.node, near(), farthest), {
          label: "杯子的距离", at: () => [cx + 12 + d * P, 0], move: x => distance((x - cx - 12) / P),
          nudge: (dx, dy) => distance(d + (dx - dy) * .05), value: () => d.toFixed(2) + " 米"
        });
        if (mode === "table") {
          set(camG, { "aria-orientation": "vertical" });
          S.drag(range(camG, .3, 1), {
            label: "相机高度", at: () => [0, floor - h * P], move: (_, y) => height((floor - y) / P),
            nudge: (dx, dy) => height(h + (dx - dy) * .02), value: () => h.toFixed(2) + " 米"
          });
        }
        return () => {
          const cy = floor - h * P, lens = [cx + 12, cy], x = lens[0] + d * P, photo = mode === "photo";
          const slope = photo ? (ROW0 - 240) / f : h / d, tall = photo ? TALL / 3 * d : TALL, by = photo ? cy + slope * d * P : floor;
          const v = 240 + f * slope, top = v - f * tall / d, ok = v < 480, edge = h * f / 240, far = 6 * P;
          cam.place(cx, cy); set(post, { d: photo ? "" : `M${cx} ${cy + 12}V${floor}` });
          set(fan, { d: `M${lens} l${far} ${-far * 240 / f}v${far * 480 / f}Z` });
          const s1 = (v - 240) / f, s0 = (top - 240) / f; set(rays, { d: `M${lens} l${photo ? far : d * P} ${(photo ? far : d * P) * s1}M${lens} l${photo ? far : d * P} ${(photo ? far : d * P) * s0}` });
          cup.place(x, by, tall * P / 1.04); pcup.place(ix + 320 * k, iy + v * k, tall * f / d * k / 1.04);
          set(row, { d: photo || !ok ? "" : `M${ix} ${iy + v * k}H${ix + iw}` });
          set(blind, { d: photo ? "" : `M${lens[0]} ${floor + 3}H${lens[0] + edge * P}` }); set(blindT, { x: lens[0] + edge * P / 2 }); blindT.style.display = photo ? "none" : "";
          if (photo) api.say(`它可以是 <b>${d.toFixed(2)} 米</b>外一只 ${(tall * 100).toFixed(0)} 厘米高的杯子，照片还是同一张。光凭照片，分不出是哪一只。`);
          else if (ok) api.say(`杯底在照片的第 <b>${Math.floor(v)}</b> 行，桌面在镜头下方 ${h.toFixed(2)} 米，两条合起来，杯子只能在 <b>${d.toFixed(2)} 米</b>外。相机也能上下拖。`);
          else {
            // 杯沿在中心线之上还伸出 10 个绘图单位，杯身高 104，见 Stage.cup。
            const gone = top - (v - top) * 10 / 104 >= 480;
            api.say(`${gone ? "连杯口都落到照片下方了" : "杯底掉出了照片下沿"}。这台相机看不到 <b>${edge.toFixed(2)} 米</b>以内的桌面，把它抬高只会更远。`);
          }
        };
      },
    });
    // 第一次滚到眼前时自己来回走一趟，碰过就停
    let t = 0; S.ticker(api.scene, dt => { if (touched || t > 5) return; t += dt; if (t > .8) { d = 3 - 1.75 * (.5 - .5 * Math.cos(clamp((t - .8) / 4, 0, 1) * 2 * Math.PI)); api.update(); } });
  }

  /* 图 8.5　误差椭圆 */
  function sceneEllipse() {
    let pos = [3.6, .35], two = false;
    S.mount("fig-8-5", {
      label: "从上往下看，误差是一个沿视线拉长的椭圆", ask: "从上往下看：把杯子拖远一点，误差会往哪个方向长？",
      controls: S.button("two", "在侧面再加一台"), height: W => W < 560 ? 230 : 300,
      act(a, api) { two = !two; api.root.querySelector("[data-do]").setAttribute("aria-pressed", String(two)); api.redraw(); },
      draw(svg, W, H, api) {
        const BIG = 3, clipId = "in85", dc = el("clipPath", { id: clipId }, el("defs", {}, svg)); el("rect", { width: W, height: H }, dc); svg = el("g", { "clip-path": `url(#${clipId})` }, svg); text(svg, W, 14, "误差放大 3 倍画出", "s", "end");
        const P = (W - 50) / 5.3, y0 = H * .42, c1 = [22, y0], c2 = [22 + 2.7 * P, H - 14];
        for (let m = 1; m <= 5; m++) { const r = m * P; el("path", { d: `M${c1[0] + r * Math.cos(.62)} ${c1[1] - r * Math.sin(.62)}A${r} ${r} 0 0 1 ${c1[0] + r * Math.cos(.62)} ${c1[1] + r * Math.sin(.62)}`, class: "hair" }, svg); text(svg, c1[0] + r - 5, c1[1] - 5, m + " m", "s", "end"); }
        S.camera(svg, { x: c1[0], y: c1[1], s: .9 }); if (two) S.camera(svg, { x: c2[0], y: c2[1], angle: -90, s: .9 });
        const ring = el("path", { class: "hair", stroke: "var(--g3)" }, svg), ring2 = el("path", { class: "hair" }, svg), g = el("g", {}, svg), cup = el("g", {}, g);
        el("circle", { r: 22, class: "hit" }, cup); el("circle", { r: 8, class: "cup-body" }, cup); el("circle", { r: 5, class: "cup-rim" }, cup); const cl = S.cloud(g, { n: 130, size: 2.6 }); cl.node.style.pointerEvents = "none";
        const px = () => [c1[0] + pos[0] * P, y0 - pos[1] * P];
        const put = (x, y) => { pos = [clamp((x - c1[0]) / P, 1, 5), clamp((y0 - y) / P, -.75, .75)]; api.update(); };
        S.drag(range(cup, 1, Math.hypot(5, .75)), {
          label: "杯子在桌上的位置", at: px, move: put, nudge: (dx, dy) => { const [x, y] = px(); put(x + dx * 4, y + dy * 4); },
          number: () => Math.hypot(...pos), value: () => `离相机 ${Math.hypot(...pos).toFixed(1)} 米`
        });
        const look = (c, p) => { const dx = (p[0] - c[0]) / P, dy = (p[1] - c[1]) / P, d = Math.hypot(dx, dy); return { a: Math.atan2(dy, dx), d, sd: 4 * d * d / (F_PX * .6), sl: 4 * d / F_PX }; };
        const inv = o => { const c = Math.cos(o.a), s = Math.sin(o.a), u = 1 / o.sd ** 2, v = 1 / o.sl ** 2; return [u * c * c + v * s * s, (u - v) * c * s, u * s * s + v * c * c]; };
        const oval = (p, o) => { const n = 40, c = Math.cos(o.a), s = Math.sin(o.a); return Array.from({ length: n + 1 }, (_, i) => { const q = i / n * 2 * Math.PI, u = 2 * o.sd * BIG * P * Math.cos(q), v = 2 * o.sl * BIG * P * Math.sin(q); return `${i ? "L" : "M"}${(p[0] + u * c - v * s).toFixed(1)} ${(p[1] + u * s + v * c).toFixed(1)}`; }).join(""); };
        return () => {
          const p = px(), o1 = look(c1, p); set(cup, { transform: `translate(${p})` }); set(ring, { d: oval(p, o1) });
          if (!two) { set(ring2, { d: "" }); cl.set(p[0], p[1], o1.sd * BIG * P, o1.sl * BIG * P, o1.a); return api.say(`离相机 ${o1.d.toFixed(1)} 米，沿视线前后差 <b>±${cm(o1.sd * 100, 0)}</b>，左右只差 ±${cm(o1.sl * 100)}。越远，拉得越长。`); }
          const o2 = look(c2, p), A = inv(o1), B = inv(o2), a = A[0] + B[0], b = A[1] + B[1], c = A[2] + B[2]; set(ring2, { d: oval(p, o2) });
          const m = (a + c) / 2, q = Math.hypot((a - c) / 2, b), lo = m - q, hi = m + q, ang = .5 * Math.atan2(2 * b, a - c) + Math.PI / 2, s1 = 1 / Math.sqrt(lo), s2 = 1 / Math.sqrt(hi);
          cl.set(p[0], p[1], s1 * BIG * P, s2 * BIG * P, ang); api.say(`两台从不同方向看，各自拿准的方向补上对方的。最差的方向也只剩 <b>±${cm(s1 * 100)}</b>。`);
        };
      },
    });
  }

  /* 图 8.6　合成，与正文里的数字相连 */
  function sceneFusion() {
    const start = { a: 50, sa: 4, b: 55, sb: 2 }, v = { ...start };
    const out = () => { const va = v.sa ** 2, vb = v.sb ** 2, w = va / (va + vb), m = v.a + w * (v.b - v.a), s = Math.sqrt(va * vb / (va + vb)); return { va, vb, w, m, s }; };
    // 标准正态的分位数（Acklam 近似的中段与尾段）
    const q = p => { const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924], b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857], c = [-.00778489400243029, -.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878], d = [.00778469570904146, .32246712907004, 2.445134137143, 3.75440866190742];
      if (p > .5) return -q(1 - p); if (p < .02425) { const t = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * t + c[1]) * t + c[2]) * t + c[3]) * t + c[4]) * t + c[5]) / ((((d[0] * t + d[1]) * t + d[2]) * t + d[3]) * t + 1); }
      const t = p - .5, r = t * t; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * t / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); };
    const Z = Array.from({ length: 60 }, (_, i) => q((i + .5) / 60));
    let api = null;
    const words = document.querySelectorAll(".v[data-v]");
    const tenths = w => { const t = w * 10, n = Math.round(t), han = "零一二三四五六七八九十"[n]; return Math.abs(t - n) < .06 ? `${han}成` : `约${han}成`; };
    const num = x => String(+x.toFixed(1));
    function sync(lit) {
      const o = out(), val = { a: num(v.a), sa: num(v.sa), b: num(v.b), sb: num(v.sb), va: num(o.va), vb: num(o.vb), w: String(+o.w.toFixed(2)), t: tenths(o.w), m: num(o.m), s: num(o.s) };
      words.forEach(n => {
        const k = n.dataset.v, s = val[k];
        if (lim[k]) set(n, { "aria-valuenow": v[k], "aria-valuetext": s + " cm" });
        if (s === undefined || n.textContent === s) return;
        n.textContent = s;
        if (lit) { n.classList.add("is-lit"); requestAnimationFrame(() => requestAnimationFrame(() => n.classList.remove("is-lit"))); }
      });
    }
    const lim = { a: [42, 62], b: [42, 62], sa: [1.5, 6], sb: [1.5, 6] };
    const change = (k, x) => { v[k] = Math.round(clamp(x, ...lim[k]) * 10) / 10; api.update(); sync(true); };
    api = S.mount("fig-8-6", {
      label: "两台相机的读数怎样合成", ask: "左右拖动两台相机的读数，或者拖小圆点改它的误差",
      controls: S.button("reset", "恢复原来的数"), height: W => W < 560 ? 318 : 370,
      act() { Object.assign(v, start); api.update(); sync(true); },
      draw(svg, W, H, api) {
        // 两端各留出最宽的点云。60 个分位点约在均值 ±2.4 倍标准差以内。
        const small = W < 560, x0 = 16, lo = 27, hi = 77, k = (W - 2 * x0) / (hi - lo);
        const X = c => x0 + (c - lo) * k, read = x => lo + (x - x0) / k;
        const dot = Math.min(small ? 5.6 : 10.5, .42 * k), Y = small ? [84, 176, 284] : [96, 204, 330];
        const pile = (cls, y) => { const g = el("g", { class: cls }, svg), n = Z.map(() => el("circle", { r: dot * .44 }, g)); return (m, s) => { const col = new Map(); Z.forEach((z, i) => { const c = Math.round(z * s * k / dot), h = col.get(c) || 0; col.set(c, h + 1); set(n[i], { cx: (X(m) + c * dot).toFixed(1), cy: (y - dot * (h + .55)).toFixed(1) }); }); }; };
        const bands = [el("path", { stroke: "var(--g2)", fill: "none" }, svg), el("path", { stroke: "var(--g2)", fill: "none" }, svg)];
        el("path", { d: `M0 ${Y[2]}H${W}`, class: "edge" }, svg);
        for (let c = 30; c <= 70; c += small ? 10 : 5) { el("path", { d: `M${X(c)} ${Y[2]}v6`, class: "edge" }, svg); text(svg, X(c), Y[2] + 22, c, "n", "middle"); } text(svg, W, Y[2] + 22, "cm", "s", "end");
        const cams = [["a", "sa", "相机一", "p1"], ["b", "sb", "相机二", "p2"]].map(([m, s, name, cls], i) => {
          const y = Y[i], g = el("g", {}, svg); el("path", { d: `M0 ${y}H${W}`, class: "hair" }, svg);
          const hit = el("rect", { y: y - 70, height: 82, class: "hit" }, g), draw = pile(cls, y), label = text(svg, 0, y - 56, "", "b"), knob = el("circle", { r: 7, cy: y, class: "knob" }, el("g", {}, svg)), tick = el("path", { class: "ink" }, svg), bar = el("path", { class: "hair", stroke: "var(--ink)" }, svg);
          svg.append(g); const h = el("g", {}, svg); el("rect", { x: -18, y: -20, width: 36, height: 40, class: "hit" }, h); h.append(knob); set(knob, { cy: 0 });
          S.drag(range(g, ...lim[m]), {
            label: name + "的读数", at: () => [X(v[m]), y], move: x => change(m, read(x)),
            nudge: (dx, dy) => change(m, v[m] + (dx - dy) * .5), value: () => cm(v[m])
          });
          S.drag(range(h, ...lim[s]), {
            label: name + "的误差", at: () => [X(v[m] + v[s]), y], move: x => change(s, read(x) - v[m]),
            nudge: (dx, dy) => change(s, v[s] + (dx - dy) * .2), number: () => v[s], value: () => "正负 " + cm(v[s])
          });
          return () => { draw(v[m], v[s]); label.textContent = `${name}说 ${num(v[m])} cm，± ${num(v[s])}`; set(hit, { x: X(v[m]) - Math.max(24, v[s] * k * 1.8), width: 2 * Math.max(24, v[s] * k * 1.8) }); set(h, { transform: `translate(${X(v[m] + v[s])} ${y})` }); set(tick, { d: `M${X(v[m])} ${y - 5}v10` }); set(bar, { d: `M${X(v[m])} ${y}H${X(v[m] + v[s]) - 7}` }); };
        });
        const sum = pile("pm", Y[2]), res = text(svg, 0, Y[2] - (small ? 58 : 80), "", "b"), mt = el("path", { class: "ink" }, svg);
        return () => {
          const o = out(); cams.forEach(f => f()); sum(o.m, o.s); res.textContent = `合起来 ${num(o.m)} cm，± ${num(o.s)}`; set(mt, { d: `M${X(o.m)} ${Y[2] - 5}v10` });
          [[v.a, 1 - o.w, Y[0]], [v.b, o.w, Y[1]]].forEach(([c, w, y], i) => set(bands[i], { d: (() => { const y1 = Y[2] - (small ? 40 : 58), ym = (Y[1] + 10 + y1) / 2; return `M${X(c)} ${y + 6}V${Math.min(ym, y + (i ? 6 : Y[1] - Y[0] + 4))}C${X(c)} ${y1} ${X(o.m)} ${ym - 4} ${X(o.m)} ${y1}`; })(), "stroke-width": (1 + 11 * w).toFixed(1) }));
          const who = o.w > .5 ? "相机二" : "相机一", big = Math.max(o.w, 1 - o.w);
          api.say(Math.abs(o.w - .5) < 1e-9 ? `两台一样准，各说一半，合起来 <b>± ${num(o.s)} cm</b>，还是比单独一台准。` : `${who}更准，占 <b>${(big * 100).toFixed(0)}%</b> 的分量。合起来 <b>± ${num(o.s)} cm</b>，比哪一台都准。点越挤，把握越大。`);
        };
      },
    });
    // 正文里的四个输入值也能直接拖
    words.forEach(n => {
      const k = n.dataset.v; if (!lim[k]) return;
      n.classList.add("is-drag"); n.title = "左右拖动改这个数";
      set(range(n, ...lim[k]), { tabindex: 0, role: "slider", "aria-label":
        { a: "相机一的读数", sa: "相机一的误差", b: "相机二的读数", sb: "相机二的误差" }[k] });
      let from = null;
      n.addEventListener("pointerdown", e => {
        if (e.button || !e.isPrimary) return;
        e.preventDefault(); n.setPointerCapture(e.pointerId); from = [e.clientX, v[k]];
      });
      n.addEventListener("pointermove", e => {
        if (from && n.hasPointerCapture(e.pointerId)) change(k, from[1] + (e.clientX - from[0]) * (k.length > 1 ? .03 : .08));
      });
      n.addEventListener("lostpointercapture", () => { from = null; });
      n.addEventListener("keydown", e => {
        const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (d) { e.preventDefault(); change(k, v[k] + d * (k.length > 1 ? .2 : .5) * (e.shiftKey ? 5 : 1)); }
      });
    });
    sync(false);
  }

  /* 图 8.7　挡住镜头 */
  function sceneOcclusion() {
    const Q = { slow: .12, mid: 2.4, fast: 26 }, r = S.rng(11); // 每秒放松的方差，cm²；适中一档在 3.3 秒后约为 ±3 cm
    let rate = "mid", held = false, cover = 0, t = 0, acc = 0, x = 0, est = 0, P = .4, lost = null, blind = 0, seen = 9, gain = 0, log = [], g = null;
    const hand = t => (S.reduce ? 0 : 19 * Math.sin(t * .62));
    let demo = false;
    const title = "遮挡后让杯子滑落";
    function showDrop(on, api) {
      demo = on;
      if (on) { blind = 0; lost = null; }
      const drop = api.root.querySelector('[data-do="drop"]');
      drop.textContent = on ? "提前移开遮挡" : title;
      drop.setAttribute("aria-pressed", String(on));
    }
    const api = S.mount("fig-8-7", {
      label: "挡住镜头，看把握怎样放松", ask: "替机械臂的胳膊挡住镜头，看程序的把握怎样松开",
      controls: `<button type="button" class="st-btn is-main" data-hold aria-pressed="false">按住，挡住镜头</button>${S.button("drop", title)}<span class="st-lab">把握放松得</span>${S.options("rate", [["slow", "太慢"], ["mid", "适中"], ["fast", "太快"]], 1, "把握放松得多快")}`,
      height: W => W < 560 ? 340 : 390,
      init(api) { showDrop(false, api); },
      pick(v) { rate = v; }, act(_, api) { showDrop(!demo, api); },
      draw(svg, W, H) {
        const dc = el("clipPath", { id: "in87" }, el("defs", {}, svg)); el("rect", { y: -4, width: W, height: H + 8 }, dc); svg = el("g", { "clip-path": "url(#in87)" }, svg);
        const small = W < 560, k = W / (small ? 60 : 78), table = H - 150, c = W / 2 + (small ? 14 : 30), cw = 7.2 * k;
        const fan = el("path", { class: "fan" }, svg), cam = [34, 26]; el("path", { d: `M0 ${table}H${W}`, class: "edge" }, svg);
        const grip = S.gripper(svg, -20), cup = S.cup(svg), cl = S.cloud(svg, { n: 170, size: 3 });
        const arm = el("g", {}, svg); el("path", { d: "M-40 -90L70 60", stroke: "var(--g2)", "stroke-width": small ? 62 : 84, "stroke-linecap": "round" }, arm); el("path", { d: "M-8 -46L20 -8", stroke: "var(--g3)", "stroke-width": small ? 64 : 86 }, arm);
        S.camera(svg, { x: cam[0], y: cam[1], angle: 32, s: small ? .9 : 1.15 });
        const note = text(svg, 0, 0, "真的杯子（只有我们看得见）", "s halo", "middle");
        const by = H - 58, bh = 40; el("path", { d: `M0 ${by}H${W}`, class: "hair" }, svg); const band = el("path", { fill: "var(--accent)", opacity: .38 }, svg), edge = el("path", { class: "ink", "stroke-width": 1.5 }, svg), err = el("path", { class: "ref" }, svg);
        text(svg, 0, by - bh - 8, small ? "误差范围" : "程序报告的误差范围，最近 12 秒", "s"); const now = text(svg, W, by - bh - 8, "", "b", "end"); text(svg, 0, H - 2, "虚线：其实差多少", "s");
        g = () => {
          const X = c + x * k, E = c + est * k, sd = Math.sqrt(P), lift = small ? 20 : 26, y = table - (lost === null ? lift : 0), H0 = c + hand(t) * k;
          set(fan, { d: cover > .5 ? "" : `M${cam[0] + 18} ${cam[1] + 11}L${W} ${table - 120}V${table}H${cam[0] + 60}Z` });
          grip.place(H0, table - lift - cw * .78, cw * (lost === null ? .98 : .6), k / 9.5); cup.place(X, y, cw); cup.node.classList.toggle("is-out", cover > .5); note.style.opacity = cover > .5 ? 1 : 0; set(note, { x: clamp(X, 90, W - 90), y: table + 20 });
          cl.node.classList.toggle("on-cup", cover <= .5 && Math.abs(est - x) < 3); cl.set(E, table - (Math.abs(est - x) > 6 ? 0 : lift) - cw * .5, Math.max(sd, .5) * k, Math.min(sd, 2) * k * .8 + 5); set(arm, { transform: `translate(${lerp(-150, 58, ease(cover))} ${lerp(-120, 34, ease(cover))})` });
          const T = 12, tx = q => W * (1 - (t - q) / T), vy = q => clamp(q, -6, 6) / 6 * bh;
          if (log.length > 1) { const up = log.map(q => `${tx(q[0]).toFixed(1)} ${(by - vy(q[1])).toFixed(1)}`), dn = log.map(q => `${tx(q[0]).toFixed(1)} ${(by + vy(q[1])).toFixed(1)}`).reverse(); set(band, { d: `M${up.join("L")}L${dn.join("L")}Z` }); set(edge, { d: `M${up.join("L")}` }); set(err, { d: "M" + log.map(q => `${tx(q[0]).toFixed(1)} ${(by - vy(q[2])).toFixed(1)}`).join("L") }); }
          now.textContent = `± ${cm(sd)}`;
        };
        return g;
      },
    });
    if (!api) return;
    api.say("现在镜头看得见杯子，程序说误差不到 1 厘米。按住按钮，把它挡住。");
    const btn = api.root.querySelector("[data-hold]");
    const hold = on => { held = on; btn.classList.toggle("is-down", on); btn.setAttribute("aria-pressed", String(on)); };
    const off = () => hold(false);
    btn.addEventListener("pointerdown", e => {
      if (e.button || !e.isPrimary) return;
      e.preventDefault(); btn.setPointerCapture(e.pointerId); hold(true);
    });
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) btn.addEventListener(event, off);
    btn.addEventListener("contextmenu", e => e.preventDefault());
    btn.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); hold(true); } });
    btn.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") off(); });
    btn.addEventListener("blur", off); addEventListener("blur", off);
    function tick(dt) {
      const before = hand(t); t += dt; const dv = hand(t) - before;
      // 单指也能完成一次遮挡和滑落。等画面真正被挡住才滑落，重新看见后再计校正时间。
      const wasHidden = cover > .5;
      cover = clamp(cover + (held || demo ? dt : -dt) / .22, 0, 1); const hid = cover > .5;
      if (hid) {
        blind = wasHidden ? blind + dt : 0;
        if (demo && lost === null) lost = x;
        if (demo && blind >= 3.3) showDrop(false, api);
      } else {
        if (wasHidden) { seen = 0; api.first = null; }
        seen += dt;
      }
      if (lost !== null) { x = lost; if (!hid && seen > 5) { lost = null; } } else x += (hand(t) - x) * Math.min(1, dt * 6);
      est += dv; P += Q[rate] * dt; acc += dt;
      if (acc > .1) { acc = 0; if (!hid) { gain = P / (P + 1); api.first ??= gain; est += gain * (x + S.gauss(r) - est); P = P / (P + 1); } }
      log.push([t, Math.sqrt(P), est - x]); while (log.length && log[0][0] < t - 12) log.shift();
      g?.(); const sd = Math.sqrt(P), off = Math.abs(est - x);
      if (hid) api.say(`已经 <b>${blind.toFixed(1)} 秒</b>没看见杯子，程序说它还跟着手，误差 <b>± ${cm(sd)}</b>。${lost !== null ? "它不知道杯子已经滑落了。" : ""}`);
      else if (api.first === null) api.say("遮挡已经移开，等下一次相机读数。");
      else if (off > 3.2 && seen < 5) api.say(`镜头拍到了杯子，黄点还没跟上。第一张新画面占 <b>${(api.first * 100).toFixed(0)}%</b> 的分量。${rate === "slow" ? "试试让把握松得快一点。" : ""}`);
      else if (seen < 3.5) api.say(`杯子一露面，新画面占到 <b>${((api.first || gain) * 100).toFixed(0)}%</b> 的分量，误差马上收回到 ± ${cm(sd)}。`);
      else api.say(rate === "fast" ? "把握放松得太快，画面抖一下，程序就跟着跳一下，看黄点有多不安分。" : `看得见的时候，误差稳定在 <b>± ${cm(sd)}</b>。`);
    }
    S.ticker(api.root, tick, true);
  }

  /* 图 8.8　噪声与偏差 */
  function sceneShots() {
    let bias = 0, shots = [], seed = S.rng(21), grab = null, anim = 0;
    const limit = 11;
    const mean = () => { const n = shots.length || 1, s = shots.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]); return [bias + s[0] / n, s[1] / n]; };
    const api = S.mount("fig-8-8", {
      label: "反复测量，再把相机碰歪", ask: "先测几十次，再把上面的相机往旁边拖，然后伸手去抓",
      controls: S.button("1", "测 1 次") + S.button("10", "10 次") + S.button("100", "100 次") + S.button("grab", "伸手抓", true) + S.button("clear", "重来"),
      height: W => W < 560 ? 340 : 400,
      act(a, api) {
        if (a === "clear") { shots = []; bias = 0; seed = S.rng(21); grab = null; }
        else if (a === "grab") { if (!shots.length) shots.push([S.gauss(seed) * 2.5, S.gauss(seed) * 2.5]); const m = mean(); grab = { m, hit: Math.hypot(...m) < 6, t: 0 }; run(); }
        else { grab = null; for (let i = 0; i < +a && shots.length < 400; i++) shots.push([S.gauss(seed) * 2.5, S.gauss(seed) * 2.5]); }
        api.update();
      },
      draw(svg, W, H, api) {
        const small = W < 560, cx = W / 2, cy = H / 2 + 26;
        // 保留同样的 ±11 cm 试验范围，同时给两侧的相机把手和散点留出空间。
        const k = Math.min(small ? 13.5 : 22, (cx - 30) / limit, (cx - 6) / (limit + 8)), R = 3.6 * k;
        const line = el("path", { class: "hair", "stroke-dasharray": "3 5" }, svg); el("circle", { cx, cy, r: 6 * k, class: "ref" }, svg); text(svg, cx, cy + 6 * k + 18, "手指张开的范围：± 6 cm", "s halo", "middle");
        const cup = el("g", { class: "topcup" }, svg); el("circle", { r: R, class: "cup-body" }, cup); el("circle", { r: R * .88, class: "cup-in" }, cup); el("circle", { r: R * .66, cy: R * .04, class: "cup-rim" }, cup); [[-.2, .1, 0], [.22, -.12, 1], [.1, .3, 1]].forEach(([x, y, w]) => el("circle", { cx: x * R, cy: y * R, r: R * .19, fill: w ? "var(--sheet)" : "var(--cup)" }, cup));
        const dots = el("path", { stroke: "var(--ink)", "stroke-width": small ? 3.4 : 4.6, "stroke-linecap": "round", opacity: .62 }, svg), cl = S.cloud(svg, { n: 110, size: 2.8 }), cross = el("path", { class: "ink" }, svg);
        const jaws = [el("rect", { width: 10, height: 2.6 * k, rx: 3, class: "grip-palm" }, svg), el("rect", { width: 10, height: 2.6 * k, rx: 3, class: "grip-palm" }, svg)];
        const cg = el("g", {}, svg); el("rect", { x: -30, y: -18, width: 60, height: 44, class: "hit" }, cg); S.camera(cg, { x: 0, y: 0, angle: 90 });
        const aim = v => { bias = clamp(v, -limit, limit); grab = null; api.update(); };
        S.drag(range(cg, -limit, limit), {
          label: "相机碰歪了多少", at: () => [cx + bias * k, 22], move: x => aim((x - cx) / k),
          nudge: (dx, dy) => aim(bias + (dx - dy) * .5), value: () => cm(bias)
        });
        const lab = text(svg, 0, 14, "", "b halo");
        return () => {
          const m = mean(), n = shots.length, mx = cx + m[0] * k, my = cy + m[1] * k, sd = 2.5 / Math.sqrt(n || 1), real = Math.hypot(...m), e = grab ? ease(grab.t) : 0;
          set(cg, { transform: `translate(${cx + bias * k} 22)` }); set(line, { d: `M${cx + bias * k} 44V${cy}` });
          lab.textContent = Math.abs(bias) < .25 ? "" : `歪了 ${cm(Math.abs(bias))}`; set(lab, { x: cx + bias * k + (bias > 0 ? -26 : 26), "text-anchor": bias > 0 ? "end" : "start", y: 27 });
          set(dots, { d: shots.map(p => `M${(cx + (bias + p[0]) * k).toFixed(1)} ${(cy + p[1] * k).toFixed(1)}h0`).join("") });
          cl.node.style.opacity = n ? 1 : 0; cl.node.classList.toggle("on-cup", real < 4.5); if (n) cl.set(mx, my, Math.max(sd, .16) * k); set(cross, { d: n ? `M${mx - 9} ${my}h18M${mx} ${my - 9}v18` : "" });
          const lift = grab?.hit && grab.t >= 1 ? 1.12 : 1; set(cup, { transform: `translate(${grab?.hit && grab.t >= 1 ? mx - (mx - cx) : cx} ${cy}) scale(${lift})` });
          const close = grab?.hit ? R + 6 : 7; jaws.forEach((j, i) => { const q = i ? 1 : -1; j.style.opacity = grab ? 1 : 0; set(j, { x: mx + q * lerp(6.2 * k, close, e) - 5 + (grab?.hit && grab.t >= 1 ? cx - mx : 0), y: my - 1.3 * k }); });
          if (grab && grab.t >= 1) api.say(grab.hit ? `<b>拿到了。</b>离杯子中心 ${cm(real)}，在手指张开的范围里。` : `<b>抓空了。</b>程序说误差只有 ± ${cm(sd)}，其实差了 <b>${cm(real)}</b>。多测几次可以减小噪声，不能消除相机的固定偏差。`);
          else if (!n) api.say("每点一次，相机量一次杯子的位置，留下一个黑点。黄点是程序心里的杯子。");
          else api.say(`测了 ${n} 次，程序报告误差 <b>± ${cm(sd)}</b>，其实差 <b>${cm(real)}</b>。${Math.abs(bias) > 1 && n > 30 ? "它越来越有把握，却没有更准。" : n < 10 ? "多测几次，黄点会越收越紧。" : ""}`);
        };
      },
    });
    function run() { cancelAnimationFrame(anim); let last = performance.now(); if (S.reduce) { grab.t = 1; return api.update(); } const go = now => { if (!grab) return; grab.t = Math.min(1, grab.t + (now - last) / 650); last = now; api.update(); if (grab.t < 1) anim = requestAnimationFrame(go); }; anim = requestAnimationFrame(go); }
  }

  /* 图 8.9　二百局 */
  function sceneBench() {
    let i = 7; const off = r => +((+(r.config.split(" ")[1] || 0)) * 100).toFixed(1), fix = r => r.config.includes("在线标定");
    const order = (() => { const r = S.rng(5), a = Array.from({ length: 200 }, (_, i) => i); for (let i = 199; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })();
    S.mount("fig-8-9", {
      id: "bias", label: "相机偏多少，二百局里能成功几局", ask: "每只杯子是一局。把相机一点点拖歪，看有多少只还拿得到",
      height: W => W < 560 ? 296 : 356,
      draw(svg, W, H, api) {
        const small = W < 560, cols = small ? 20 : 25, rows = 200 / cols, cw = W / cols, ch = small ? 20 : 31, w = small ? 9 : 15;
        const cups = order.map((_, q) => { const g = el("g", { transform: `translate(${(cw * (q % cols + .5)).toFixed(1)} ${ch * (Math.floor(q / cols) + 1)}) scale(${w / 100})` }, svg); return el("path", { d: "M-50 -104L-37 0H37L50 -104Z", class: "mini" }, g); });
        const y = rows * ch + 46, x0 = small ? 14 : 24, x1 = W - (small ? 22 : 34), X = q => x0 + (x1 - x0) * q / (BENCH.length - 1); el("path", { d: `M${x0} ${y}H${X(7)}`, class: "edge" }, svg);
        const lim = (X(3) + X(4)) / 2; el("path", { d: `M${lim} ${y - 22}V${y + 10}`, class: "ref" }, svg); text(svg, lim, y - 28, small ? "手指容忍 6 cm" : "手指最多容忍 6 cm", "s halo", "middle");
        BENCH.forEach((r, q) => { const g = el("g", { class: "stop" }, svg); el("circle", { cx: X(q), cy: y, r: 4, fill: "var(--g3)" }, g); el("rect", { x: X(q) - 18, y: y - 18, width: 36, height: 54, class: "hit" }, g); text(g, X(q), y + 28, fix(r) ? (small ? "9+" : "9＋参照") : off(r), "n", "middle"); g.addEventListener("click", () => { i = q; api.update(); }); });
        const k = el("g", {}, svg); el("circle", { r: 20, class: "hit" }, k); el("circle", { r: 10, class: "knob" }, k);
        // 最后两档的偏差都是 9 厘米。编号代表所选实验条件，读屏时同时说明是否加了独立参照。
        const select = q => { const n = clamp(Math.round(q), 0, BENCH.length - 1); if (n !== i) { i = n; api.update(); } };
        S.drag(range(k, 1, BENCH.length), {
          label: "相机偏差实验条件", at: () => [X(i), y], number: () => i + 1,
          move: x => select((x - x0) / (x1 - x0) * (BENCH.length - 1)), nudge: (dx, dy) => select(i + dx - dy),
          value: () => (fix(BENCH[i]) ? "9 厘米加独立参照" : off(BENCH[i]) + " 厘米")
        });
        return () => {
          const r = BENCH[i]; set(k, { transform: `translate(${X(i)} ${y})` });
          order.forEach((o, q) => { cups[q].setAttribute("class", "mini " + (o < r.success ? "is-ok" : o < r.success + r.timeout ? "" : "is-hit")); });
          const a = r.mean_grasp_attempts.toFixed(1), sd = (r.mean_std_at_grasp_m * 100 + 1e-9).toFixed(1);
          api.say(fix(r) ? `相机还是偏 9 cm，但每次抓空都用手腕上的传感器量一次差多少，再扣掉：<b>${r.success}</b> 局成功，平均抓 ${a} 次。` : `偏 ${off(r)} cm：<b>${r.success}</b> 局拿到杯子，平均每局抓 ${a} 次。抓取时，程序报告的标准差平均为 <b>${sd} cm</b>。`);
        };
      },
    });
  }

  /* 图 8.10　手眼标定 */
  function sceneCalib() {
    const real = [5.2, -1.6], poses = [-70, -35, 5, 40, 85, 130, 170, 215].map(a => a * Math.PI / 180); let c = [2.2, 2.4], tries = 0;
    const miss = () => Math.hypot(c[0] - real[0], c[1] - real[1]);
    S.mount("fig-8-10", {
      label: "把标定板叠回一起", ask: "手摆了 8 个姿势拍同一块板子。拖动手腕上的相机，把 8 块板子叠回一块", controls: S.button("again", "再碰歪一次"),
      height: W => W < 560 ? 420 : 360,
      act(a, api) { tries++; const q = tries * 2.1; c = [real[0] + 4.2 * Math.cos(q), real[1] + 4.2 * Math.sin(q)]; api.update(); },
      draw(svg, W, H, api) {
        const small = W < 560, K = small ? 11 : 13, hx = small ? W * .36 : W * .17, hy = small ? 70 : H / 2 - 6, bx = small ? W / 2 : W * .66, by = small ? 285 : H / 2 - 4, q = small ? 13 : 17;
        el("rect", { x: small ? 0 : W * .36, y: small ? 150 : 0, width: small ? W : W * .64, height: small ? 262 : H - 8, rx: 6, class: "table" }, svg);
        const boards = poses.map(() => { const g = el("g", {}, svg); el("rect", { x: -3.4 * q, y: -2.4 * q, width: 6.8 * q, height: 4.8 * q, class: "bd" }, g); let d = ""; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) d += `M${(i - 3) * q} ${(j - 2) * q}h${q}v${q}h${-q}Z`; el("path", { d, class: "sq" }, g); return g; });
        el("rect", { x: hx - 20, y: hy - 32, width: 40, height: 64, rx: 6, fill: "var(--g3)" }, svg); el("path", { d: `M${hx + 20} ${hy - 24}h26M${hx + 20} ${hy + 24}h26`, class: "grip-finger", "stroke-width": 9 }, svg); text(svg, hx + 14, hy - (small ? 46 : 84), "手腕，从上往下看", "s", "middle");
        const arm = el("path", { class: "ink", "stroke-width": 3 }, svg), g = el("g", {}, svg); el("circle", { r: 24, class: "hit" }, g); el("circle", { r: 17, class: "knob" }, g); S.camera(g, { x: 0, y: 0, s: .72 });
        const move = (x, y) => { c = [clamp((x - hx) / K, -3, 11), clamp((y - hy) / K, -5.2, 4.6)]; if (miss() < .3) c = real.slice(); api.update(); };
        S.drag(range(g, 0, Math.hypot(real[0] + 3, 4.6 - real[1])), {
          label: "程序以为相机装在哪", at: () => [hx + c[0] * K, hy + c[1] * K], move,
          nudge(dx, dy) {
            // 已对齐时，方向键也要能走出吸附区。
            const step = miss() === 0 ? 4 : 2;
            move(hx + c[0] * K + dx * step, hy + c[1] * K + dy * step);
          },
          number: miss, value: () => `板子散开 ${miss().toFixed(1)} 厘米`
        });
        return () => {
          const e = [c[0] - real[0], c[1] - real[1]], miss = Math.hypot(...e), done = miss < .02; set(g, { transform: `translate(${hx + c[0] * K} ${hy + c[1] * K})` }); set(arm, { d: `M${hx} ${hy}L${hx + c[0] * K} ${hy + c[1] * K}` });
          boards.forEach((b, i) => { const a = poses[i], x = e[0] * Math.cos(a) - e[1] * Math.sin(a), y = e[0] * Math.sin(a) + e[1] * Math.cos(a); set(b, { transform: `translate(${bx + x * K * 1.3} ${by + y * K * 1.3}) rotate(-9)`, class: done ? "board is-done" : "board", opacity: done ? (i ? 0 : 1) : .3 }); });
          api.say(done ? "<b>叠成一块了。</b>相机真正装在手上的位置就在这里，手眼标定做的正是这件事。" : `同一块板子，8 个姿势算出 8 个位置，散开 <b>± ${cm(miss)}</b>。板子没动过，是相机的位置记错了。${miss < 1.5 ? "快叠上了。" : ""}`);
        };
      },
    });
  }

  /* 图 8.11　延迟 */
  function sceneDelay() {
    // 录制时刻与夹爪读数来自两组统计量。进入控制与手指夹住物体是两个事件。
    const RECEIVE = 41, CONTROL = 123, END = CONTROL + 212;
    const MS = [[0, "拍摄"], [RECEIVE, "收到"], [CONTROL, "控制开始"], [END, "反馈（推算）"]];
    const V = 20; // 传送带速度，cm/s，教学设定
    let ms = S.reduce ? CONTROL : 0, dir = 1, skew = false, auto = !S.reduce;
    const gapAt = m => dir * V * m / 1000;
    const go = (t, api) => { auto = false; ms = clamp(Math.round(t), 0, END); api.update(); };
    const api = S.mount("fig-8-11", {
      label: "传送带上的杯子与画面延迟", ask: "调转传送带方向，哪部分偏差也跟着变？",
      controls: S.options("dir", [["1", "往右"], ["0", "停下"], ["-1", "往左"]], 0, "传送带方向") +
        S.button("skew", "读数向左偏 1 cm") + S.button("control", "看控制开始时") + S.button("end", "看反馈变化时") +
        (S.reduce ? "" : S.button("replay", "慢放到控制开始")),
      height: W => W < 560 ? 266 : 302,
      init(api) { api.root.querySelector('[data-do="skew"]').setAttribute("aria-pressed", "false"); },
      pick(v, g, api) { dir = +v; go(ms, api); },
      act(name, api) {
        if (name === "skew") {
          skew = !skew;
          api.root.querySelector('[data-do="skew"]').setAttribute("aria-pressed", String(skew));
          go(ms, api);
        } else if (name === "replay") { ms = 0; auto = true; api.update(); }
        else go(name === "control" ? CONTROL : END, api);
      },
      draw(svg, W, H, api) {
        const small = W < 560, x0 = 20, x1 = W - 26, X = m => x0 + (x1 - x0) * m / END, k = small ? 9 : 15, belt = H - 56, cw = 6.4 * k, C = W / 2;
        el("path", { d: `M${X(0)} 40H${X(END)}`, class: "edge" }, svg); const past = el("path", { stroke: "var(--ink)", "stroke-width": 3 }, svg);
        MS.forEach(([m, n], i) => { el("path", { d: `M${X(m)} 33v14`, class: "ink" }, svg); const a = i === 0 ? "start" : i === 3 ? "end" : "middle", up = small && i === 1; text(svg, X(m) + (i === 0 ? -8 : i === 3 ? 8 : 0), up ? 66 : 22, n, "b", a); if (!small || i !== 0) text(svg, X(m) + (i === 0 ? -8 : i === 3 ? 8 : 0), up ? 82 : 66, m + " ms", "s", a); });
        const head = el("g", {}, svg); el("rect", { x: -20, y: -22, width: 40, height: 44, class: "hit" }, head); el("circle", { r: 9, class: "knob" }, head);
        const ticks = el("path", { stroke: "var(--g3)", "stroke-width": 2 }, svg); el("rect", { x: 0, y: belt, width: W, height: 16, rx: 8, class: "table" }, svg); svg.append(ticks);
        const cup = S.cup(svg), gh = S.ghost(svg);
        const br = el("path", { class: "ink", "stroke-width": 1.5 }, svg);
        const bt = text(svg, C, belt + 46, "", "b halo", "middle");
        const time = text(svg, C, 106, "", "n", "middle");
        S.drag(head, { label: "拍摄后经过的时间", at: () => [X(ms), 40], move: x => go((x - x0) / (x1 - x0) * END, api), nudge: dx => go(ms + dx, api) });
        return () => {
          const start = C - dir * 3.4 * k, shift = gapAt(ms) * k;
          const x = start + shift, aim = start - (skew ? k : 0);
          set(head, { transform: `translate(${X(ms)} 40)`, "aria-valuemin": 0, "aria-valuemax": END,
            "aria-valuenow": Math.round(ms), "aria-valuetext": Math.round(ms) + " 毫秒" });
          set(past, { d: `M${X(0)} 40H${X(ms)}` });
          time.textContent = `拍摄后 ${Math.round(ms)} ms`;
          let d = ""; for (let q = ((shift % 34) + 34) % 34; q < W; q += 34) d += `M${q.toFixed(1)} ${belt + 3}v10`; set(ticks, { d });
          cup.place(x, belt, cw);
          gh.node.style.opacity = ms >= RECEIVE ? 1 : 0;
          gh.place(aim, belt, cw);
          const delta = -gapAt(ms) - (skew ? 1 : 0);
          const off = Math.abs(delta) >= .05;
          set(br, { d: ms >= RECEIVE && off ? `M${aim} ${belt + 24}v6H${x}v-6` : "" });
          bt.textContent = ms < RECEIVE ? "画面还在路上" : off ? `读数偏${delta < 0 ? "左" : "右"} ${cm(Math.abs(delta))}` : "读数与杯心重合";
          if (ms < RECEIVE) api.say("照片刚拍下，控制程序还没收到画面。");
          else {
            const event = ms === CONTROL ? "控制刚开始。" : ms === END ? "这是推算的反馈变化时刻，还不知道何时夹住。" : "";
            const motion = dir ? `杯子向${dir > 0 ? "右" : "左"}走了 <b>${cm(Math.abs(gapAt(ms)))}</b>。` : "杯子没动，画面再旧也不会让它移位。";
            api.say(event + motion + (skew ? "相机读数始终向左偏 <b>1 cm</b>。试着反向或停下。" : "黄点留在拍照时的位置。"));
          }
        };
      },
    });
    if (api) S.ticker(api.root, dt => {
      if (!auto) return;
      ms = Math.min(CONTROL, ms + dt * 1000 / 18);
      if (ms >= CONTROL) auto = false;
      api.update();
    });
  }

  /* 图 8.12　两次合拢 */
  function sceneGrip() {
    const initial = [154, 222], pins = initial.slice(); let canv = [], reel = null; const crop = [140, 66, 240, 190];
    const a = ROWS.findIndex(r => r.time_s >= 9), b = ROWS.findIndex(r => r.time_s >= 17);
    // 记录间隔有轻微抖动。取相邻两个实际时刻的中点作分界，在两端自然停到同一批记录。
    function nearest(t) {
      let i = a;
      while (i < b && (ROWS[i].time_s + ROWS[i + 1].time_s) / 2 < t) i++;
      return i;
    }
    const paint = i => reel?.get(i, pins[i], v => isolate(v, 1, canv[i], crop));
    const api = S.mount("fig-8-12", {
      label: "两次合拢的读数与画面", ask: "夹爪说两次都合拢了。拖动两个圆点，对照同一记录步的画面",
      height: W => W < 560 ? 251 : 271,
      controls: S.button("reset", "回到两次合拢"),
      act(_, api) { initial.forEach((p, i) => { pins[i] = p; paint(i); }); api.update(); },
      init(api) {
        api.root.querySelector(".st-extra").innerHTML = `<div class="duo">${["一", "二"].map(n => `<div><canvas width="240" height="190" role="img" aria-label="第${n}个圆点对应的桌边相机画面"></canvas><p></p></div>`).join("")}</div>`; canv = [...api.root.querySelectorAll("canvas")];
        S.footage(clipHref).then(url => { reel = S.frames(url, FPS); paint(0); setTimeout(() => paint(1), 60); }).catch(() => api.root.querySelector(".st-extra").remove());
      },
      draw(svg, W, H, api) {
        const x0 = 40, x1 = W - 24, y0 = H - 42, y1 = 52, X = t => x0 + (x1 - x0) * (t - 9) / 8, Y = v => y0 - (y0 - y1) * v;
        ["指令", "反馈"].forEach((word, i) => {
          const x = x0 + 86 * i;
          el("path", { d: `M${x} 14h26`, class: i ? "ink" : "ref" }, svg);
          text(svg, x + 31, 18, word, i ? "b" : "");
        });
        [0, .5, 1].forEach(v => { el("path", { d: `M${x0} ${Y(v)}H${x1}`, class: "hair" }, svg); text(svg, x0 - 8, Y(v) + 4, v, "n", "end"); }); for (let t = 9; t <= 17; t += 2) text(svg, X(t), H - 12, t + " s", "s", "middle");
        const path = key => "M" + ROWS.slice(a, b + 1).map(r => `${X(r.time_s).toFixed(1)} ${Y(r[key]).toFixed(1)}`).join("L");
        el("path", { d: path("command"), class: "ref" }, svg); el("path", { d: path("measured"), class: "ink", "stroke-width": 2.5 }, svg);
        const guides = pins.map(() => el("path", { class: "ink" }, svg));
        const marks = pins.map((_, i) => {
          const g = el("g", {}, svg);
          el("rect", { x: -20, y: -20, width: 40, height: 40, class: "hit" }, g);
          el("circle", { r: 11, class: "knob" }, g);
          text(g, 0, 4.5, ["一", "二"][i], "b", "middle");
          const choose = j => {
            const next = clamp(j, a, b);
            if (next === pins[i]) return;
            pins[i] = next; api.update(); paint(i);
          };
          S.drag(range(g, ROWS[a].time_s, ROWS[b].time_s), {
            label: `第${["一", "二"][i]}个时刻`, at: () => [X(ROWS[pins[i]].time_s), 0],
            move: x => choose(nearest(9 + 8 * (x - x0) / (x1 - x0))), nudge: (dx, dy) => choose(pins[i] + dx - dy),
            number: () => ROWS[pins[i]].time_s, value: () => `${ROWS[pins[i]].time_s.toFixed(1)} 秒，第 ${pins[i]} 帧`
          });
          return g;
        });
        return () => {
          const xs = pins.map(i => X(ROWS[i].time_s)), ys = pins.map(i => Y(ROWS[i].measured));
          // 两个把手靠近时只错开编号。横坐标不变，短引线的端点仍是原始反馈值。
          const close = Math.abs(xs[0] - xs[1]) < 42 && Math.abs(ys[0] - ys[1]) < 42;
          const middle = clamp((ys[0] + ys[1]) / 2, y1 + 8, y0 - 14);
          pins.forEach((p, i) => {
            const r = ROWS[p], y = close ? middle + (i ? 22 : -22) : ys[i];
            set(marks[i], { transform: `translate(${xs[i]} ${y})` });
            set(guides[i], { d: close ? `M${xs[i]} ${ys[i]}V${y}` : "" });
            const cap = canv[i]?.nextElementSibling;
            if (cap) cap.innerHTML = `<b>${["一", "二"][i]}</b> 第 ${p} 步 · ${r.time_s.toFixed(1)} 秒<br>指令 ${r.command.toFixed(2)}　反馈 <b>${r.measured.toFixed(2)}</b>`;
          });
          const [p, q] = pins.map(i => ROWS[i].measured);
          if (pins[0] === pins[1]) api.say("两个圆点选中了同一帧。拖开其中一个，对比不同时间的画面。");
          else if (p > .85 && q > .85 && Math.min(...pins) < 165 && Math.max(...pins) > 205)
            api.say("两个读数几乎一样，较早的画面里杯子还立在桌上，稍后它跟着手离开了桌面。");
          else api.say(`读数一个 <b>${p.toFixed(2)}</b>，一个 <b>${q.toFixed(2)}</b>。读数只反映手指合到哪。要确认拿住，还得看杯子有没有跟着抬起。`);
        };
      },
    });
  }

  sceneViews(); scenePixel(); sceneEllipse(); sceneFusion(); sceneOcclusion(); sceneShots(); sceneBench(); sceneCalib(); sceneDelay(); sceneGrip();
})();
