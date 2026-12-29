// 图 1.3　两个接触过程的教学示意。连杆、行程和泡沫轮廓都取自同页的静态图。
(() => {
  const S = window.Stage, source = document.querySelector("#fig-1-3 .fig-svg");
  if (!S || !source?.querySelector(".ground-foam")) return;
  const { el, set, text, lerp, clamp } = S;
  let material = "foam", progress = 0, touch = 1, frame = 0;

  function layout(width) {
    const wide = width >= 610, span = Math.min(width, 860);
    const body = Math.min(1.1, (wide ? span * .44 : span) / 350);
    const detail = Math.min(2.15, (wide ? span * .52 - 74 : span - 68) / 195);
    const first = 222 * body + 4;
    const second = 117 * detail + 10;
    const base = wide ? Math.max(first, second) : first + 22 + second;
    return { body, detail, base, height: Math.ceil(base + 24),
      left: wide ? (width - span) / 2 : (width - body * 350) / 2,
      floor: wide ? base : first,
      crop: wide ? (width + span) / 2 - 74 - detail * 195 : (width - 68 - detail * 195) / 2 };
  }

  // 接触前泡沫静止，接触后按压入深度插值两条同构曲线。
  function compression(step, end, selector) {
    const pad = step.querySelector(selector), d = pad.getAttribute("d"), pattern = /-?\d+(?:\.\d+)?/g;
    const final = end.querySelector(selector).getAttribute("d").match(pattern).map(Number);
    return t => {
      let i = 0;
      set(pad, { d: d.replace(pattern, v => lerp(+v, final[i++], t)) });
    };
  }

  function draw(svg, W, H, api) {
    const foam = material === "foam";
    const model = source.querySelector(".ground-" + material).cloneNode(true);
    const end = source.querySelector(".ground-" + material + "-end");
    const [hx, hy, upper, lower, radius] = model.dataset.links.split(" ").map(Number);
    const estimate = +model.dataset.estimate;
    const { body, detail, base, left, floor, crop } = layout(W);
    const X = x => crop + detail * (x - 151), Y = y => base + detail * (y - 209);
    const step = model.querySelector(".ground-step"), toe = step.querySelector(".ground-toe");
    const thigh = step.querySelector(".ground-thigh"), shin = step.querySelector(".ground-shin");
    const deform = foam ? [".ground-pad", ".ground-pores"].map(s => compression(step, end, s)) : [];
    const origin = node => node.transform.baseVal.getItem(0).matrix;
    const { e: x0, f: y0 } = origin(toe), { e: x1, f: y1 } = origin(end.querySelector(".ground-toe"));
    touch = foam ? (estimate - radius - y0) / (y1 - y0) : 1;
    set(model, { transform: `translate(${left} ${floor - 209 * body}) scale(${body})` });
    svg.append(model);
    // 特写引用同一条前腿。主图与局部不各算一套姿态。
    step.id = "ground-moving-leg";
    const clip = el("clipPath", { id: "ground-close-up" }, svg);
    el("rect", { x: 151, y: 99, width: 195, height: 119 }, clip);
    const inset = el("g", { transform: `translate(${X(0)} ${Y(0)}) scale(${detail})`,
      "clip-path": "url(#ground-close-up)" }, svg);
    el("use", { href: "#" + step.id }, inset);
    const points = el("g", { fill: "var(--belief)" }, svg);
    for (let x = 230; x < 340; x += 5) el("circle", { cx: X(x), cy: Y(estimate), r: 2.5 }, points);
    text(svg, X(346), Y(estimate) + 5, "原先估计");
    const contact = el("g", {}, svg);
    const dot = el("circle", { r: 3, fill: "var(--g5)" }, contact);
    const line = el("path", { fill: "none", stroke: "var(--g5)", "stroke-width": 1.5 }, contact);
    const note = text(contact, X(346), 0, foam ? "脚底" : "接触处", "b");
    const hint = el("g", {}, svg);
    const x = X(x0 + radius) + 8, y = Y(y0);
    el("path", { class: "ink", transform: `translate(${x} ${y}) rotate(${foam ? 90 : 0})`,
      d: "M0 0H27M21 -5L27 0L21 5" }, hint);
    if (foam) text(hint, x + 9, y + 10, "向下压", "b halo");
    else text(hint, x, y - 20 * detail - 10, "向前推", "b halo");

    const state = () => {
      if (progress < touch) return foam
        ? "一排黄点是预计的高度。机器人准备踩在泡沫顶面。"
        : "一排黄点贴着地面。机器人以为前方是平地，照常迈步。";
      if (!foam) return "前脚被透明块挡住，控制器<b>上调</b>了地形高度估计。";
      if (progress === touch) return "脚刚碰到泡沫，脚底恰好在原先估计的高度。";
      return "泡沫撑不住脚，控制器<b>下调</b>了地形高度估计。";
    };
    function seek(t) {
      cancelAnimationFrame(frame);
      progress = clamp(t, 0, 1);
      api.update();
    }
    // 用户可以从整机或特写的脚上起手。键盘只需停一次。
    function handle(ax, ay, scale, main) {
      const grab = el("circle", { r: Math.max(23, radius * scale + 6), class: "hit",
        "aria-valuemin": 0, "aria-valuemax": 100, "aria-orientation": foam ? "vertical" : "horizontal" }, svg);
      const pos = t => [ax + scale * lerp(x0, x1, t), ay + scale * lerp(y0, y1, t)];
      const distance = scale * (foam ? y1 - y0 : x1 - x0);
      grab.addEventListener("pointerdown", () => cancelAnimationFrame(frame));
      S.drag(grab, {
        label: foam ? "向下压前脚，向上收回" : "向右推前脚，向左收回",
        at: () => pos(progress),
        move(x, y) {
          const travel = foam ? y - ay - y0 * scale : x - ax - x0 * scale;
          const t = travel / distance;
          seek(Math.abs(travel - touch * distance) < 1 ? touch : t);
        },
        nudge(x, y) {
          const t = (Math.round(progress * 10) + x + y) / 10;
          seek(t === Math.round(touch * 10) / 10 ? touch : t);
        },
        number: () => Math.round(progress * 100),
        value: () => progress === 0 ? "迈步前" : progress < touch ? "还没接触" :
          foam ? progress === touch ? "刚碰到泡沫" : "泡沫下陷" : "碰到透明块",
      });
      if (!main) set(grab, { tabindex: -1 });
      grab.addEventListener("keydown", e => {
        if (e.key !== "Home" && e.key !== "End") return;
        e.preventDefault();
        seek(e.key === "Home" ? 0 : 1);
      });
      return t => {
        const [cx, cy] = pos(t);
        set(grab, { cx, cy });
      };
    }
    const small = handle(left, floor - 209 * body, body, false);
    const large = handle(X(0), Y(0), detail, true);
    return () => {
      const x = lerp(x0, x1, progress), y = lerp(y0, y1, progress);
      const distance = Math.hypot(x - hx, y - hy);
      // 余弦定理确定膝盖位置，拖动过程中不拉长小腿。
      const a = Math.atan2(y - hy, x - hx) +
        Math.acos((distance ** 2 + upper ** 2 - lower ** 2) / (2 * upper * distance));
      const kx = hx + upper * Math.cos(a), ky = hy + upper * Math.sin(a);
      const b = Math.atan2(y - ky, x - kx);
      set(thigh, { transform: `translate(${hx} ${hy}) rotate(${a * 180 / Math.PI})` });
      set(shin, { transform: `translate(${kx} ${ky}) rotate(${b * 180 / Math.PI})` });
      set(toe, { transform: `translate(${x} ${y})` });
      if (foam) deform.forEach(press => press(clamp((progress - touch) / (1 - touch), 0, 1)));
      small(progress);
      large(progress);
      hint.style.display = progress ? "none" : "";
      const px = X(foam ? x : x + radius), py = Y(foam ? y + radius : y);
      contact.style.display = progress >= touch && Math.abs(py - Y(estimate)) > 21 ? "" : "none";
      set(dot, { cx: px, cy: py });
      set(line, { d: `M${px} ${py}H${X(338)}` });
      set(note, { y: py + 5 });
      api.say(state());
    };
  }

  S.mount("fig-1-3", {
    label: "四足机器人迈向泡沫和透明块",
    ask: "拖动前脚。脚碰到的地方比原先估计的高，还是低？",
    controls: S.options("obstacle", [["foam", "泡沫"], ["clear", "透明块"]], 0, "障碍物") +
      S.button("step", "迈一步", true) + S.button("reset", "收脚"),
    height: w => layout(w).height, draw,
    pick(value, group, api) {
      cancelAnimationFrame(frame);
      material = value;
      progress = 0;
      api.redraw();
    },
    act(action, api) {
      cancelAnimationFrame(frame);
      if (action === "reset" || S.reduce) {
        progress = action === "reset" ? 0 : 1;
        api.update();
        return;
      }
      // 在碰到泡沫的瞬间稍停，让人看清刚碰到和压下去是两回事。
      const from = progress === 1 ? 0 : progress, start = performance.now();
      const pause = from < touch && touch < 1;
      const first = pause ? (touch - from) * 1300 : 0;
      const second = pause ? first + 330 : 0;
      const last = pause ? touch : from;
      function tick(now) {
        const ms = now - start;
        if (ms < first) progress = lerp(from, touch, S.ease(ms / first));
        else if (ms < second) progress = touch;
        else progress = lerp(last, 1, S.ease((ms - second) / ((1 - last) * 1300)));
        api.update();
        if (progress < 1) frame = requestAnimationFrame(tick);
      }
      tick(start);
    },
  });
})();
