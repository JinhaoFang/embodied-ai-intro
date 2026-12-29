// 从碰杯到拿杯。姿态图只供定位，每条边都由 ArmMotion 另行检查。
(() => {
  const S = window.Stage, M = window.ArmMotion, holder = document.getElementById("experiment-data");
  // 新版第 11 章只用随机树，沿用同一组碰撞检查和采样顺序。
  const treeOnly = document.getElementById("fig-11-1");
  if (!S || !M || (!treeOnly && (!holder || !document.getElementById("fig-10-1")))) return;
  const [rows] = treeOnly ? [] : JSON.parse(holder.textContent);
  const { el, text, set, clamp, button, options } = S;
  const { start, goal, rad, pose, mix, dist, collides } = M;
  const pi = Math.PI, limit = x => clamp(x, -pi, pi);
  const angle = v => String(+((v / rad).toFixed(1))).replace("-", "−") + "°";
  const angles = q => `肩角 ${angle(q[0])}，肘角 ${angle(q[1])}`;
  const line = (parent, cls, d = "") => el("path", { class: cls, d }, parent);
  const dots = (parent, [cx, cy], r, fill = "var(--ink)") => el("circle", { cx, cy, r, fill }, parent);
  const place = (node, p) => set(node, { transform: `translate(${p})` });
  const path = points => points.length ? "M" + points.join("L") : "";
  const put = (node, d) => set(node, { d });
  const mid = mix(start, goal, .5);
  function knob(parent) {
    const g = el("g", {}, parent);
    el("circle", { r: 19, class: "hit" }, g);
    el("circle", { r: 7, class: "knob" }, g);
    guardTouch(g);
    return g;
  }
  // 部分触屏会把 SVG 子元素上的拖画当成滚页，只在把手和画路区域拦截。
  function guardTouch(node) {
    node.addEventListener("touchstart", e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  }
  function local(svg, e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [p.x, p.y];
  }

  // 各场景独用一个时钟。重放或手动编辑时替换回调，重排保留进度。
  function clock(api) {
    let frame;
    S.ticker(api.root, dt => frame?.(dt));
    return (seconds, fn) => {
      frame = null;
      if (!fn) return;
      if (S.reduce) return fn(1);
      let t = 0;
      frame = dt => {
        t = Math.min(1, t + dt / seconds);
        if (t === 1) frame = null;
        fn(t);
      };
      fn(0);
    };
  }

  function table(svg, x, y, scale) {
    const xy = ([u, v]) => [x + u * scale, y - v * scale];
    const [cx, cy] = xy(M.cup), r = M.rim * scale;
    const footprint = el("circle", { cx, cy, r, class: "ref" }, svg);
    const cup = el("g", {}, svg);
    dots(cup, [cx, cy], r, "var(--cup)");
    el("circle", { cx, cy, r: r * .75, stroke: "var(--cup-shade)", "stroke-width": r * .12, fill: "none" }, cup);
    const fallen = S.cup(svg);
    fallen.place(cx, cy, 1.7 * r, -52);
    const arm = el("g", {}, svg);
    const outer = line(arm, "m-link"), core = line(arm, "m-link core");
    set(outer, { "stroke-width": 2 * M.radius * scale });
    set(core, { "stroke-width": 2 * M.radius * scale - 3 });
    const joints = [arm, arm, svg].map(g => dots(g, [0, 0], Math.max(4, M.radius * scale * .69)));
    function update(q, down = false, show = true) {
      const pts = pose(q).map(xy);
      put(outer, path(pts)); put(core, path(pts));
      joints.forEach((n, i) => place(n, pts[i]));
      arm.style.display = show ? "" : "none";
      cup.style.display = down ? "none" : "";
      footprint.style.display = fallen.node.style.display = down ? "" : "none";
      return pts;
    }
    return { xy, update };
  }

  // 图 10.1 只露手尖时仍按整臂计碰撞。回放停在接触瞬间，保留杯子的原轮廓。
  function replay() {
    const trip = M.trip([start, goal]), first = trip.distance / dist(start, goal);
    let t = 1, whole = false, run, slider, output;
    const gapAt = q => 100 * (dist(pose(q)[2], M.cup) - M.rim);
    const nearest = Math.min(...Array.from({ length: 1001 }, (_, i) => gapAt(mix(start, goal, i / 1000)))).toFixed(1);
    function play() {
      const end = whole ? first : 1;
      run(whole ? 2 : 3.6, u => { t = u * end; api.update(); });
    }
    const api = S.mount("fig-10-1", {
      cls: "motion", label: "手尖绕过杯子的回放",
      controls: options("view", [["tip", "只看手尖"], ["all", "看整条手臂"]], 0, "回放范围") + button("again", "重放", true),
      height: w => Math.min(322, w * .86),
      init(api) {
        const bar = document.createElement("label");
        bar.className = "m-clock";
        bar.innerHTML = '拖动回放<input aria-label="回放进度" type="range" min="0" max="1000"><output></output>';
        api.scene.after(bar);
        slider = bar.querySelector("input"); output = bar.querySelector("output");
        slider.oninput = () => { run(); t = +slider.value / 1000; api.update(); };
      },
      pick(v) { whole = v === "all"; play(); }, act: play,
      draw(svg, W, H, api) {
        const k = (H - 42) / .61;
        const guide = line(svg, "m-guide"), tail = line(svg, "ink");
        const desk = table(svg, W / 2 - k * .25, H - 18 - .15 * k, k);
        const point = u => desk.xy(pose(mix(start, goal, u))[2]);
        const arc = Array.from({ length: 121 }, (_, i) => point(i / 120));
        put(guide, path(arc));
        for (const [u, s] of [[0, "起点"], [1, "终点"]]) {
          const [x, y] = point(u);
          dots(svg, [x, y], 4, "var(--g3)");
          text(svg, x + 12, y + 5, s, "halo");
        }
        return () => {
          const q = t === first ? trip.at(1) : mix(start, goal, t), down = t >= first;
          desk.update(q, down, whole);
          put(tail, path([...arc.slice(0, Math.ceil(t * 120)), point(t)]));
          slider.value = Math.round(t * 1000); output.value = Math.round(t * 100) + "%";
          slider.setAttribute("aria-valuetext", output.value);
          const gap = gapAt(q).toFixed(1);
          api.say(!whole && t === 1 ? `手尖中心离杯沿最近的时候，也还有 <b>${nearest} 厘米</b>，杯子却倒了。切到“看整条手臂”，看是谁碰的。` : `手尖中心离原来的杯沿 <b>${gap} 厘米</b>。` + (!down ? "杯子还好好的。" :
            !whole ? "杯子倒了，手尖却没挨着它。" :
            collides(q) || t === first ? "<b>前臂碰到了杯子。</b>" : "前臂已经扫过了杯子的位置。"));
        };
      },
    });
    run = clock(api); play();
  }

  // 每半度一行，扫描一次，多幅图在不同的实际像素宽度下共用轮廓。
  const bands = [];
  function silhouette(carry = false) {
    if (bands[+carry]) return bands[+carry];
    const blocked = carry ? q => M.carryingGap(q) <= 0 : collides;
    const left = [], right = [];
    for (let y = -180; y <= 180; y += .5) {
      let lo, hi;
      for (let x = -180; x <= 180; x++) {
        if (blocked([x * rad, -y * rad])) { lo ??= x; hi = x; }
      }
      if (lo != null) { left.push([lo - .5, y]); right.push([hi + .5, y]); }
    }
    return bands[+carry] = path(left.concat(right.reverse())) + "Z";
  }
  function chart(svg, cx, cy, size, names = true, targetsOnly = false) {
    const h = size / 2, k = h / pi;
    const xy = ([a, b]) => [cx + a * k, cy - b * k];
    const read = (x, y) => [limit((x - cx) / k), limit((cy - y) / k)];
    const area = { x: cx - h, y: cy - h, width: size, height: size };
    for (const v of [-h, 0, h]) {
      line(svg, "hair", `M${cx - h} ${cy + v}h${size}M${cx + v} ${cy - h}v${size}`);
    }
    text(svg, cx, cy + h + 20, "肩角 →", "b", "middle");
    text(svg, cx - h, cy + h + 20, "−180°");
    text(svg, cx + h, cy + h + 20, "180°", "", "end");
    text(svg, cx - h - 6, cy - h + 6, "180°", "", "end");
    text(svg, cx - h - 6, cy + 4, "肘角 ↑", "b", "end");
    text(svg, cx - h - 6, cy + h, "−180°", "", "end");
    const band = el("path", { class: "cup-body", transform: `translate(${cx} ${cy}) scale(${size / 360})`, d: silhouette() }, svg);
    const plot = el("g", {}, svg);
    if (targetsOnly) return { xy, plot, band };
    for (const [q, s, side] of [[start, "起", -1], [goal, "终", 1]]) {
      const [x, y] = xy(q);
      set(dots(svg, [x, y], 5, side < 0 ? "var(--ink)" : "var(--paper)"), { stroke: "var(--ink)", "stroke-width": 2 });
      if (names) text(svg, x + side * 18, y + 5, s, "b halo", "middle");
    }
    return { xy, read, area, plot };
  }
  const layout = w => {
    const stacked = w < 630, size = Math.min(stacked ? w - 60 : w / 2 - 65, 368);
    const desk = stacked ? Math.min(278, w - 18) : size;
    return { stacked, size, desk, height: size + 62 + (stacked ? desk + 20 : 0) };
  };
  function pair(svg, W) {
    const { stacked, size, desk, height } = layout(W);
    const x = stacked ? W / 2 : W / 4, y = stacked ? desk / 2 + 10 : size / 2 + 22;
    const trail = line(svg, "ray");
    const world = table(svg, x, y, desk / 1.16);
    const map = chart(svg, stacked ? W / 2 + 18 : W * .75 + 20, height - size / 2 - 34, size);
    const caption = text(svg, x, y + desk / 2 + 8, "", "b", "middle");
    return { world, map, caption, x, y, trail };
  }
  const pairHeight = w => layout(w).height;

  function poses() {
    let q = mid;
    S.mount("fig-10-3", {
      cls: "motion", label: "手臂与姿态图双向联动", height: pairHeight,
      ask: "拖肘、手尖或圆点，把前臂移出杯子",
      controls: button("start", "起点") + button("mid", "走到一半") + button("goal", "终点"),
      act(v, api) { q = { start, mid, goal }[v]; api.update(); },
      draw(svg, W, H, api) {
        const { world, map, caption, x, y } = pair(svg, W);
        const guide = line(map.plot, "m-guide"), cross = line(map.plot, "ray");
        put(guide, path([map.xy(start), map.xy(goal)]));
        const surface = el("rect", { ...map.area, class: "m-map" }, svg);
        guardTouch(surface);
        surface.onpointerdown = e => {
          if (e.button || !e.isPrimary) return;
          surface.setPointerCapture(e.pointerId);
          change(map.read(...local(svg, e)));
        };
        surface.onpointermove = e => {
          if (surface.hasPointerCapture(e.pointerId)) change(map.read(...local(svg, e)));
        };
        const handles = [knob(svg), knob(svg), knob(svg)];
        function change(next) { q = next; api.update(); }
        const point = i => i === 2 ? map.xy(q) : world.xy(pose(q)[i + 1]);
        const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
        for (const g of handles) set(g, { "aria-valuemin": -180, "aria-valuemax": 180 });
        handles.forEach((g, i) => S.drag(g, {
          label: ["拖肘转肩", "拖手尖弯肘", "姿态点，左右调肩，上下调肘"][i],
          // 姿态点的横轴是肩角，读屏同时给出可用上下键改变的肘角。
          at: () => point(i), number: () => +(q[i === 1 ? 1 : 0] / rad).toFixed(1), value: () => angles(q),
          move(u, v) {
            const [a, b] = world.xy(pose(q)[1]);
            if (i === 0) change([Math.atan2(y - v, u - x), q[1]]);
            if (i === 1) change([q[0], wrap(Math.atan2(b - v, u - a) - q[0])]);
            if (i === 2) change(map.read(u, v));
          },
          nudge(dx, dy) {
            const step = (dx - dy) * rad;
            change(i === 0 ? [limit(q[0] + step), q[1]] : i === 1 ? [q[0], limit(q[1] + step)] :
              [limit(q[0] + dx * rad), limit(q[1] - dy * rad)]);
          },
        }));
        return () => {
          world.update(q);
          caption.textContent = angles(q);
          const [u, v] = map.xy(q);
          put(cross, `M${map.area.x} ${v}H${u}V${map.area.y + map.area.height}`);
          handles.forEach((g, i) => place(g, point(i)));
          const gap = M.clearance(q);
          api.say(gap <= 0 ? "点在黄带里，<b>前臂碰杯</b>。只动手尖试试，肘的位置会留在原地。" :
            `点在黄带外，整条手臂和杯子之间还隔着 <b>${(gap * 100).toFixed(2)} 厘米</b>。`);
        };
      },
    });
  }

  function drawRoute() {
    const history = [];
    let bends = [], cursor = start, trip = null, t = 0, pen = false;
    const points = () => [start, ...bends, goal];
    const edit = q => { run(); trip = null; cursor = q; t = 0; api.update(); };
    function play() {
      pen = false;
      trip = M.trip(points());
      run(clamp(trip.distance * .85, 1, 5), u => { t = u; api.update(); });
    }
    const api = S.mount("fig-10-4", {
      cls: "motion", label: "画一条让手臂绕开杯子的路线", height: pairHeight,
      ask: "画一条绕开黄带的路，让手臂照着走",
      controls: button("go", "走一遍", true) + button("undo", "撤一笔") + button("reset", "重画") + button("example", "试试先收手"),
      init(api) {
        api.root.querySelector(".st-extra").innerHTML = '<p class="m-hint">从起点拖到终点，或点选拐点再试走。方向键移动，回车落点，空格试走。</p>';
      },
      act(name) {
        if (name === "go") return play();
        if (name === "example") { history.push(bends.slice()); bends = [[start[0], 150 * rad]]; return play(); }
        if (name === "undo") bends = history.pop() || [];
        else { bends = []; history.length = 0; }
        pen = false;
        edit(bends.at(-1) || start);
      },
      draw(svg, W, H, api) {
        const { world, map, caption, trail } = pair(svg, W);
        let lastTrip;
        const route = line(map.plot, "m-guide"), ink = line(map.plot, "m-route");
        const penMark = line(map.plot, "ray"), dot = knob(svg);
        const surface = el("rect", { ...map.area, class: "m-map", tabindex: 0, role: "application",
          "aria-label": "画路。方向键每次移动五度，回车落点，空格试走，退格撤销。" }, svg);
        guardTouch(surface);
        const undo = api.root.querySelector('[data-do="undo"]');
        let pointer = null, stroke = null;
        function sample(e) {
          const q = map.read(...local(svg, e));
          if (dist(q, bends.at(-1) || start) > .05 && dist(q, goal) > .04) bends.push(q);
          pen = false; edit(q);
        }
        surface.onpointerdown = e => {
          if (!e.isPrimary || e.button) return;
          e.preventDefault(); surface.setPointerCapture(e.pointerId); pointer = e.pointerId;
          surface.classList.add("by-pointer"); surface.focus({ preventScroll: true });
          stroke = bends.slice();
          if (dist(map.read(...local(svg, e)), start) < .18) bends = [];
          sample(e);
        };
        surface.onpointermove = e => { if (e.pointerId === pointer) sample(e); };
        surface.onpointercancel = () => {
          if (pointer === null) return;
          pointer = null; bends = stroke; edit(bends.at(-1) || start);
        };
        surface.onpointerup = e => {
          if (e.pointerId !== pointer) return;
          pointer = null;
          sample(e);
          if (bends.length !== stroke.length || bends.some((q, i) => q !== stroke[i])) history.push(stroke);
          api.update();
          if (dist(cursor, goal) < .2) play();
        };
        surface.onkeydown = e => {
          surface.classList.remove("by-pointer");
          const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
          if (d) {
            pen = true;
            edit(cursor.map((v, i) => limit(v + d[i] * (e.shiftKey ? 25 : 5) * rad)));
          } else if (e.key === "Enter") {
            if (dist(cursor, bends.at(-1) || start) > 1e-8) { history.push(bends.slice()); bends.push(cursor); }
            pen = false; edit(cursor);
          } else if (e.key === " ") play();
          else if (e.key === "Backspace") undo.click();
          else return;
          e.preventDefault();
        };
        return () => {
          undo.disabled = !history.length;
          const q = trip ? trip.at(t) : cursor, done = trip && t === 1;
          const down = done && trip.stop?.hit;
          if (trip !== lastTrip) {
            lastTrip = trip;
            put(trail, trip ? path(Array.from({ length: 240 }, (_, i) => world.xy(pose(trip.at(i / 239))[2]))) : "");
          }
          world.update(q, down);
          caption.textContent = angles(q);
          place(dot, map.xy(q));
          put(route, path(points().map(map.xy)));
          put(ink, path((trip ? trip.path : [start, ...bends]).map(map.xy)));
          put(penMark, pen ? path([bends.at(-1) || start, cursor].map(map.xy)) : "");
          const msg = !trip ? (pen ? angles(q) + "，回车在这里拐弯。" :
            !bends.length ? "还没拐弯。虚线就是开场撞杯的走法。" :
            collides(q) ? "这一点落进了黄带，前臂碰杯。" : "这个姿态没碰杯。连到终点的那一段也能过去吗？") :
            !done ? "圆点沿着你画的路走，手臂照着两个角度摆。" :
            down ? "<b>碰杯了。</b>实线停在碰到杯沿的地方，余下的虚线没走。" :
            trip.stop ? "离杯沿太近，无法确认整段安全，这里不放行。" :
            "<b>到了，杯子还立着。</b>每一段都绕开了黄带。";
          api.say(msg);
        };
      },
    });
    const run = clock(api);
  }

  const fullHeight = w => Math.min(420, w - 64) + 52;
  function single(svg, w, h) {
    return chart(svg, w / 2 + 18, h / 2 - 8, h - 52, false);
  }
  function tree() {
    let seed = 0, budget = 100, events, result, count, back;
    function prepare() {
      events = [];
      result = M.rrt(seed, 400, events);
      count = 0; back = 0;
    }
    prepare();
    const api = S.mount(treeOnly ? treeOnly.id : "fig-10-5", {
      cls: "motion", label: "让树从起点长到终点", ask: "先让它撒一百个点。没找到路，接着撒，还是换一串点？",
      height: fullHeight, controls: button("one", "再撒一点") + button("more", "再给 100 次", true) + button("other", "换一串点") + button("reset", "从头看"),
      init(api) {
        api.root.querySelector(".st-extra").innerHTML = '<p class="m-hint">实心是起点，空心是终点。十字指向这次撒的点，虚线是想迈的一步。</p>';
      },
      act(name) {
        if (name === "reset" || name === "other") {
          seed = name === "reset" ? 0 : (seed + 29) % 100;
          prepare(); budget = 100;
        } else budget = Math.min(count + (name === "one" ? 1 : 100), 400);
        grow();
      },
      draw(svg, W, H, api) {
        const map = single(svg, W, H), xy = map.xy;
        const twigs = line(map.plot, "edge");
        const samples = [line(map.plot, "cloud"), line(map.plot, "cloud on-cup")];
        samples.forEach(n => set(n, { "stroke-width": 4 }));
        const attempt = line(svg, "ref"), sample = line(svg, "ink", "M-6 0H6M0 -6V6");
        const found = line(map.plot, "m-route");
        const more = api.root.querySelectorAll('[data-do="one"], [data-do="more"]');
        const seg = ({ a, q }) => path([xy(a), xy(q)]);
        let last = -1, oldSeed;
        return () => {
          if (count !== last || seed !== oldSeed) {
            last = count; oldSeed = seed;
            const pts = ["", ""];
            let branches = "";
            for (const event of events.slice(0, count)) {
              pts[+collides(event.target)] += "M" + xy(event.target) + "h0";
              if (event.safe) branches += seg(event);
            }
            put(twigs, branches); samples.forEach((n, i) => put(n, pts[i]));
          }
          const e = events[count - 1], win = count === result.count && result.path;
          sample.style.display = e && !win ? "" : "none";
          if (e) place(sample, xy(e.target));
          put(attempt, e && !win ? seg(e) : "");
          put(found, win ? path(win.slice(-Math.max(1, Math.ceil(back * win.length))).reverse().map(xy)) : "");
          for (const b of more) b.disabled = !!win;
          const prefix = count ? `${seed} 号点串，第 <b>${count}</b> 次。` : "";
          const msg = win ? back < 1 ? "接到终点了，沿树枝往回找。" : "沿粗线回到起点，<b>找到路了</b>。" :
            !e ? "树上还只有起点。" :
            count === budget && budget % 100 === 0 ? "这次预算用完，<b>还没找到路</b>。" :
            e.safe ? "整段都能走，接上了一枝。" : "这一步没通过检查，树没有长。";
          api.say(prefix + msg);
        };
      },
    });
    const run = clock(api);
    function grow() {
      const from = count, end = Math.min(budget, result.count);
      run((end - from) * .047, t => {
        count = from + Math.floor((end - from) * t);
        api.update();
        if (t === 1 && count === result.count && result.path) run(1.2, u => { back = u; api.update(); });
      });
    }
    if (S.reduce) grow();
    else {
      const observer = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { observer.disconnect(); if (!count) grow(); }
      });
      observer.observe(api.root);
    }
  }

  function routes() {
    let row = rows.find(r => r.budget === 50), focus = "all";
    const runs = Array.from({ length: row.total }, (_, i) => M.rrt(i, rows.at(-1).budget));
    S.mount("fig-10-6", {
      cls: "motion", label: "一百次搜索的首条路径", height: fullHeight,
      ask: "每次最多试几下？把一百次找到的路叠起来",
      controls: '<div class="m-pick"><div class="m-list">上限' +
        options("budget", rows.map(r => [r.budget, r.budget]), rows.indexOf(row), "采样上限") +
        '</div><div class="m-list">突出' + options("seed", [["all", "全部"], ["14", "14 号"], ["0", "0 号"]], 0, "查看哪条路") + '</div></div>',
      pick(v, g, api) {
        if (g === "budget") row = rows.find(r => r.budget === +v);
        else focus = v;
        api.update();
      },
      draw(svg, W, H, api) {
        const { plot, xy } = single(svg, W, H);
        const lines = runs.map(p => p.path && line(plot, "ray", path(p.path.map(xy))));
        const selected = line(plot, "m-route");
        return () => {
          const n = row.wins, p = runs[focus];
          lines.forEach((el, i) => {
            if (el) el.style.opacity = runs[i].count > row.budget ? 0 : p ? .14 : Math.min(.95, 2.6 / Math.sqrt(n));
          });
          put(selected, p?.path && p.count <= row.budget ? path(p.path.map(xy)) : "");
          const msg = !n ? "还没有路可以算平均。" : `平均 <b>${row.mean.toFixed(2)} 弧度</b>。`;
          const note = !p ? "" : p.count > row.budget ? `${focus} 号还没找到路。` :
            `${focus} 号在第 ${p.count} 次找到，长 <b>${M.length(p.path).toFixed(2)} 弧度</b>，再多给预算也不变。`;
          api.say(`上限 ${row.budget} 次，${row.total} 次搜索中 <b>${n} 次</b>找到路。${msg}${note}`);
        };
      },
    });
  }

  // 图 10.7 只筛终点。换肘是切换解，不在两个姿态之间做运动插值。
  function goals() {
    let index = 0, carry = false, far = false;
    const labels = ["甲", "乙"];
    S.mount("fig-10-7", {
      cls: "motion", label: "同一手尖位置的两种弯肘方法", height: pairHeight,
      ask: "换个肘姿避开杯子，再拿上一只杯子试试",
      controls: options("elbow", [[0, "肘姿甲"], [1, "肘姿乙"]], 0, "肘姿") +
        options("load", [[0, "空手"], [1, "拿杯"]], 0, "手里") +
        options("offset", [[0, "原位置"], [1, "往后挪 5 厘米"]], 0, "目标位置"),
      pick(v, group, api) {
        if (group === "elbow") index = +v;
        if (group === "load") carry = !!+v;
        if (group === "offset") far = !!+v;
        api.update();
      },
      draw(svg, W, H, api) {
        const { stacked, size, desk, height } = layout(W);
        const x = stacked ? W / 2 : W / 4, y = stacked ? desk / 2 + 10 : size / 2 + 22;
        const k = desk / .64;
        const ghost = line(svg, "m-guide");
        const world = table(svg, x - k * .2, y + k * .18, k);
        const load = el("g", {}, svg);
        dots(load, [0, 0], M.rim * k, "var(--cup)");
        el("circle", { r: M.rim * k, fill: "none", stroke: "var(--ink)", "stroke-width": 2 }, load);
        dots(load, [0, 0], 5);
        const caption = text(svg, x, y + desk / 2 + 8, "", "b", "middle");
        const map = chart(svg, stacked ? W / 2 + 18 : W * .75 + 20, height - size / 2 - 34, size, false, true);
        const points = labels.map(s => {
          const g = el("g", {}, map.plot);
          const dot = dots(g, [0, 0], 3);
          text(g, 11, 4, s, "b halo");
          return { g, dot };
        });
        return () => {
          const qs = M.boxGoals(far), q = qs[index];
          const gaps = qs.map(v => carry ? M.carryingGap(v) : M.clearance(v));
          put(ghost, path(pose(qs[1 - index]).map(world.xy)));
          const pts = world.update(q);
          place(load, pts[2]);
          load.style.display = carry ? "" : "none";
          caption.textContent = labels[index] + " · " + angles(q);
          put(map.band, silhouette(carry));
          points.forEach(({ g, dot }, i) => {
            place(g, map.xy(qs[i]));
            set(dot, { fill: index === i ? "var(--ink)" : "var(--paper)", stroke: "var(--ink)", "stroke-width": 1.5 });
          });
          const where = carry && !far ? "两只杯子重叠了 2 厘米。" :
            "甲的前臂碰杯，乙" + (index ? "还隔着 " + (100 * gaps[1]).toFixed(1) + " 厘米。" : "能避开。");
          api.say(where + (gaps[1] <= 0 ? "<b>两个终点都不能用。</b>把目标往后挪试试。" :
            index ? "<b>只有乙能当终点。</b>还得找一条路过去。" : "<b>只有乙能当终点。</b>换到乙，手尖还在原处。"));
        };
      },
    });
  }

  // 图 10.8 展开的是一次请求里的诊断线索。重试与微调循环不按时间比例播放。
  function stops() {
    const stations = [
      ["查起点", "start_state"], ["反解终点", "ik_result"], ["出初稿", "get_seed_set"],
      ["优化", "traj_result"], ["排时间", "optimized_dt"], ["逐点下发", "control_idx"],
      ["手臂跟上", "get_qpos()"],
    ];
    // 前四条为 cuRobo v0.7.7 MotionGenStatus 的值，最后一条是执行假设。
    const cases = [
      { stop: 0, status: "Start state is colliding with world",
        note: "<b>查起点就停了。</b>把手臂摆回碰撞世界，查哪一截陷进了桌面。多搜几次也改不了起点。" },
      { stop: 1, status: "IK Fail",
        note: "<b>没反解出可用的终点。</b>先核对基座坐标和夹爪偏移，再换个允许的朝向。给树多撒点也接不上。" },
      { stop: 3, status: "Finetune TrajOpt Fail",
        note: "<b>第一遍优化就没过。</b>微调前的 traj_result.success 全是假，先查初稿绕哪边。这次没进微调，改微调次数没用。" },
      { stop: 4, status: "dt exceeded maximum allowed trajectory dt",
        note: "<b>排时间时碰到了步长上限。</b>先对照关节限速和允许的最大时间步。把输出插得更密，肘也转不快。" },
      { stop: 6, status: "规划成功，肘慢了半拍，前臂擦到杯子",
        note: "<b>手臂没跟上。</b>补齐障碍、重查指令后，把实际关节角按时间叠上去。只读驱动目标，看不出偏差。" },
    ];
    let current = cases[0], inside = false, progress = 0, run;
    S.mount("fig-10-8", {
      cls: "motion m-stops", label: "这次失败停在哪一站",
      ask: "换一回，看看失败停在哪一站",
      controls: options("request", cases.map((_, i) => [i, "第" + "一二三四五"[i] + "回"]), 0, "去盒边") +
        options("scope", [["outer", "只看外层"], ["inner", "看里面的原因"]], 0, "观察范围"),
      height: w => w < 710 ? 282 : 116,
      init(api) {
        run = clock(api);
        api.root.querySelector(".st-extra").append(api.root.querySelector(".st-bar"));
      },
      pick(value, group, api) {
        if (group === "request") current = cases[+value];
        else inside = value === "inner";
        run(.3 + current.stop * .16, inside ? t => { progress = t; api.update(); } : null);
        if (!inside) api.update();
      },
      draw(svg, W, H, api) {
        const vertical = W < 710, x = Math.max(16, W / 2 - 128);
        const at = i => vertical ? [x, 25 + 39 * i] : [(i + .5) * W / stations.length, 55];
        line(svg, "m-guide", path([at(-.45), at(6)]));
        const traveled = line(svg, "ray");
        const labels = stations.map(([label, name], i) => {
          const [u, v] = at(i);
          set(dots(svg, [u, v], 5, "var(--paper)"), { stroke: "var(--g3)", "stroke-width": 2 });
          text(svg, vertical ? u + 20 : u, vertical ? v + 5 : v - 21, label, "b", vertical ? "start" : "middle");
          return text(svg, vertical ? u + 100 : u, vertical ? v + 5 : v + 30, name,
            "n m-name", vertical ? "start" : "middle");
        });
        const point = dots(svg, [0, 0], 10, "var(--cup)");
        return () => {
          const pos = at(S.lerp(-.45, current.stop, progress));
          put(traveled, inside ? path([at(-.45), pos]) : "");
          point.style.display = inside ? "" : "none";
          place(point, pos);
          for (const label of labels) label.style.visibility = inside ? "visible" : "hidden";
          if (inside) {
            api.say(`<span class="m-status">${current.status}</span>${current.note}`);
          } else {
            const ok = current.stop === 6;
            api.say(`<span class="m-status">${ok ? "Success" : "Fail"}</span>` +
              (ok ? "规划器交出了轨迹。手臂走得怎么样，外层没说。切到“看里面的原因”。" : "只知道规划失败了，分不出是哪一步。切到“看里面的原因”，点会停在出事的那一站。"));
          }
        };
      },
    });
  }

  if (treeOnly) { tree(); return; }
  replay(); poses(); drawRoute(); tree(); routes(); goals(); stops();
})();
