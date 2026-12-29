/*
首页首屏：真机录像逐格转成网点画，只有杯子保留颜色；指针所到之处像放大镜一样露出原片。
录像三路画面竖着叠放，这里取中间一路（桌边相机二）。减少动态效果时停在杯子被提起来的那一格。
取色规则同 ch08-stages.js 的 isolate；深色模式下明暗反过来画。
*/
(() => {
  const box = document.querySelector("[data-pour]"), canvas = box?.querySelector("canvas");
  if (!canvas) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, SW = 400, SH = 300, OFF = 300;
  const ctx = canvas.getContext("2d"), src = document.createElement("canvas"), sx = src.getContext("2d", { willReadFrequently: true });
  const video = document.createElement("video");
  Object.assign(video, { muted: true, loop: true, playsInline: true, preload: "auto", playbackRate: .8 });
  let W = 0, H = 0, dpr = 1, cell = 7, lens = null, r = 0, seen = true, last = -1;
  const size = () => { const b = box.getBoundingClientRect(); W = b.width; H = b.height; dpr = Math.min(2, devicePixelRatio || 1); canvas.width = W * dpr; canvas.height = H * dpr; cell = W < 600 ? 5 : W < 1100 ? 6.4 : 7.4; last = -1; };
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // 桌上和夹爪边零星的黄不是杯子：只留最大的一块，以及不小于它三成的碎块（杯子被手指隔开时）
  function biggest(hue, cols, rows) {
    const mark = new Int32Array(cols * rows), sizes = [0], stack = [];
    for (let s = 0; s < hue.length; s++) {
      if (hue[s] <= .5 || mark[s]) continue;
      const id = sizes.length; sizes.push(0); mark[s] = id; stack.push(s);
      while (stack.length) { const q = stack.pop(), x = q % cols; sizes[id]++; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const n = q + v * cols + u; if (x + u < 0 || x + u >= cols || n < 0 || n >= hue.length || hue[n] <= .5 || mark[n]) continue; mark[n] = id; stack.push(n); } }
    }
    const floor = Math.max(...sizes) * .3; return mark.map(id => (id && sizes[id] >= floor ? 1 : 0));
  }

  function draw(force) {
    if (video.readyState < 2 || !W) return;
    if (!force && video.currentTime === last && r < .5 && !lens) return;
    last = video.currentTime;
    // 画面铺满容器，重心放在杯子和碗所在的下半部
    const X0 = W > 900 ? W * .37 : 0, FW = W - X0, k = Math.max(FW / SW, H / SH), vw = FW / k, vh = H / k, vx = (SW - vw) * .8, vy = (SH - vh) * .72, x0 = Math.floor(X0 / cell), cols = Math.ceil(FW / cell) + 1, rows = Math.ceil(H / (cell * .87)) + 1;
    src.width = cols; src.height = rows; sx.drawImage(video, vx, OFF + vy, vw, vh, 0, 0, cols, rows);
    const d = sx.getImageData(0, 0, cols, rows).data, css = getComputedStyle(document.documentElement), dark = document.documentElement.dataset.theme === "dark";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const ink = new Path2D(), cup = new Path2D(), wide = W > 900, hue = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const p = (j * cols + i) * 4, R = d[p], G = d[p + 1], B = d[p + 2], hi = Math.max(R, G, B), c = hi - Math.min(R, G, B) + .001;
      let a = 0; if (hi === R && G > B) a = smooth(40, 44, 60 * (G - B) / c) * smooth(.42, .6, c / hi) * smooth(60, 90, hi); else if (hi === G) a = (1 - smooth(63, 69, 120 + 60 * (B - R) / c)) * smooth(.42, .55, c / hi);
      hue[j * cols + i] = a;
    }
    const yellow = biggest(hue, cols, rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const p = (j * cols + i) * 4, R = d[p], G = d[p + 1], B = d[p + 2], x = (x0 + i + (j % 2) * .5) * cell, y = j * cell * .87;
      const edge = (wide ? smooth(X0, X0 + W * .2, x) : 1) * smooth(-10, H * .16, H - y);
      if (yellow[j * cols + i] && edge > .3) { const q = cell * .56; cup.moveTo(x + q, y); cup.arc(x, y, q, 0, 7); continue; }
      const l = (.3 * R + .59 * G + .11 * B) / 255, q = cell * .47 * Math.pow(dark ? l : Math.max(0, 1 - l * 1.2), dark ? .6 : .85) * edge;
      if (q > .45) { ink.moveTo(x + q, y); ink.arc(x, y, q, 0, 7); }
    }
    ctx.fillStyle = css.getPropertyValue("--g4"); ctx.fill(ink); ctx.fillStyle = css.getPropertyValue("--cup"); ctx.fill(cup);
    if (lens && r > 1) {
      ctx.save(); ctx.beginPath(); ctx.arc(lens[0], lens[1], r, 0, 7); ctx.clip(); ctx.drawImage(video, vx, OFF + vy, vw, vh, X0, 0, FW, H); ctx.restore();
      ctx.beginPath(); ctx.arc(lens[0], lens[1], r, 0, 7); ctx.lineWidth = 2; ctx.strokeStyle = css.getPropertyValue("--ink"); ctx.stroke();
    }
  }
  let want = 0;
  const loop = () => { r += (want - r) * .22; if (want === 0 && r < 1) lens = null; draw(); if (seen) requestAnimationFrame(loop); };
  const at = e => { const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (x < (W > 900 ? W * .42 : 0) || y < 0 || x > b.width || y > b.height) return leave(); lens = [x, y]; want = Math.min(130, W * .16); if (reduce) { r = want; draw(true); } };
  const leave = () => { want = 0; if (reduce) { lens = null; draw(true); } };
  const hero = box.parentElement;
  hero.addEventListener("pointermove", at); hero.addEventListener("pointerdown", at); hero.addEventListener("pointerleave", leave);
  addEventListener("resize", () => { size(); draw(true); });
  new MutationObserver(() => draw(true)).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  size();
  const fallback = () => {
    if (box.classList.contains("is-off")) return;
    seen = false;
    video.pause();
    box.classList.add("is-off");
    const still = document.createElement("img");
    still.src = "assets/fig-8-1-regrasp.jpg";
    still.alt = "真机抓杯子的五个时刻";
    box.append(still);
  };
  video.addEventListener("error", fallback, { once: true });
  window.courseFootage(box.dataset.pour).then(url => {
    video.src = url;
    video.addEventListener("loadeddata", () => { video.currentTime = reduce ? 15.7 : 4.2; }, { once: true });
    video.addEventListener("seeked", () => { box.classList.add("is-on"); draw(true); }, { once: true });
    if (reduce) return;
    new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen) { video.play().catch(() => {}); if (!was) loop(); } else video.pause(); }).observe(box);
    loop();
  }).catch(fallback);
})();
