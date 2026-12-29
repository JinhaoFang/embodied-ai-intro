// 图 11.1、11.3–11.7。除最后的字段示意外，现场计算都在 ch11-model.js。
(() => {
  const S = window.Stage, M = window.ArmControl;
  if (!S || !M || !document.getElementById("fig-11-7")) return;
  const { el, set, text, clamp, options, button, pick } = S;
  const mid = (g, x, y, t, cls = "") => text(g, x, y, t, cls, "middle");
  const line = (g, d, cls, width) => el("path", { d, class: cls, ...(width ? { "stroke-width": width } : {}) }, g);
  const mount = (n, config) => S.mount("fig-11-" + n, { cls: "actuator", ...config });
  const move = (node, x, y) => set(node, { transform: `translate(${x} ${y})` });
  const count = n => n.toLocaleString("en-US");
  const fixed = (x, places = 1) => (+x.toFixed(places)).toString();
  const reset = button("reset", "重置");
  function extra(api, content, cls = "") {
    const row = document.createElement("div");
    row.className = "a-options " + cls;
    row.innerHTML = content;
    api.root.querySelector(".st-extra").append(row);
    return row;
  }
  function range(api, label, min, max, step, update) {
    const bar = document.createElement("label");
    bar.className = "a-slide";
    bar.innerHTML = `${label}<input type="range" min="${min}" max="${max}" step="${step}" aria-label="${label}"><output></output>`;
    api.scene.after(bar);
    const input = bar.querySelector("input"), out = bar.querySelector("output");
    input.oninput = () => { update(input.valueAsNumber); api.update(); };
    return (x, t) => { input.value = x; input.setAttribute("aria-valuetext", t); out.textContent = t; };
  }
  function grip(svg, min, max, opts, radius = 9) {
    const g = el("g", { "aria-valuemin": min, "aria-valuemax": max }, svg);
    el("circle", { r: 22, class: "hit" }, g);
    el("circle", { r: radius, class: "knob" }, g);
    g.addEventListener("pointerdown", () => g.classList.add("by-pointer"));
    for (const ev of ["keydown", "blur"]) g.addEventListener(ev, () => g.classList.remove("by-pointer"));
    S.drag(g, opts);
    return () => {
      const value = opts.value();
      move(g, ...opts.at());
      set(g, { "aria-valuenow": parseFloat(value), "aria-valuetext": value });
    };
  }
  function arrow(x, y, X, Y) {
    const a = Math.atan2(Y - y, X - x);
    const end = s => `${X - 9 * Math.cos(a + s)} ${Y - 9 * Math.sin(a + s)}`;
    return `M${x} ${y}L${X} ${Y}M${end(.5)}L${X} ${Y}L${end(-.5)}`;
  }

  // 同一块桌板，弹簧上端跟随目标。下端在桌面处被挡住。
  function press() {
    let depth = 5, fixedX = false, soft = 2000, sync;
    const setDepth = (mm, api) => { depth = clamp(Math.round(mm * 10) / 10, -4, 15); api.update(); };
    mount(1, {
      label: "同一目标下不同控制设置的下压力", ask: "拖低中间的目标，板擦还能往下吗？",
      controls: options("rail", [["free", "右边能滑动"], ["fixed", "用导轨锁住"]], 0, "右边能否横向滑动") + reset,
      height: () => 317,
      init(api) {
        sync = range(api, "左边每压低 1 毫米多用", 200, 10000, 100, n => { soft = n; });
      },
      draw(svg, W, H, api) {
        const y = 186, scale = 5.2, gap = 29, cx = W / 2;
        const top = mid(svg, cx, H - 13, "", "a-mid");
        const hands = [-1, 1].map(s => {
          const x = cx + s * (W / 4 + gap / 2), w = Math.min(230, W / 2 - gap - 12);
          const v = mid(svg, x, 29, "", "big");
          const k = mid(svg, x, 52, "", "s");
          const x0 = x - w / 2;
          line(svg, `M${x0} 72h${w}`, "a-core", 8);
          const meter = line(svg, "", "ink", 5);
          const gate = x0 + w * 30 / 200;
          line(svg, `M${gate} 63V81`, "ink", 1.5);
          text(svg, gate, 98, "30 牛", "s", w < 148 ? "start" : "middle");
          const rail = el("g", {}, svg);
          for (const d of [-1, 1]) line(rail, `M${x + d * 38} 120V${y}`, "a-edge", 5);
          const spring = line(svg, "", "ink");
          const pad = el("g", {}, svg);
          el("rect", { x: -32, y: -13, width: 64, height: 13, rx: 4, fill: "var(--cup)" }, pad);
          el("rect", { x: -32, y: -4, width: 64, height: 4, rx: 1, fill: "var(--cup-shade)" }, pad);
          const cap = el("rect", { x: -25, y: -4, width: 50, height: 8, rx: 3, fill: "var(--g4)" }, svg);
          return (K, F) => {
            k.textContent = (K / 1000).toFixed(K === soft ? 1 : 2) + " 牛 / 毫米";
            v.textContent = F.toFixed(1) + " 牛";
            set(meter, { d: `M${x0} 72h${w * F / 200}` });
            rail.style.display = s === 1 && fixedX ? "" : "none";
            const bottom = y + scale * Math.min(0, depth), t = y - 78 + depth * 2.9;
            move(pad, x, bottom); move(cap, x, t);
            const start = t + 3, h = bottom - 13 - start;
            let path = `M${x} ${start}`;
            for (let i = 1; i <= 8; i++) path += `L${x + (i % 2 ? -10 : 10)} ${start + i * h / 9}`;
            set(spring, { d: path + `L${x} ${bottom - 13}`, "stroke-width": 1.2 + K / 3200 });
          };
        });
        el("rect", { x: 1, y, width: W-2, height: 13, class: "table" }, svg);
        line(svg, `M1 ${y}H${W-1}`, "edge");
        const target = line(svg, "", "a-aim");
        line(svg, `M${cx} ${y - 38}V${y + 88}`, "hair");
        const knob = grip(svg, -4, 15, {
          label: "目标低于桌面的毫米数，负号表示悬空",
          at: () => [cx, y + depth * scale],
          value: () => depth + " 毫米",
          move: (_, t) => setDepth((t - y) / scale, api),
          nudge: (dx, dy) => setDepth(depth + (dx + dy) * .1, api),
        }, 12);
        return () => {
          const right = M.stiffness(fixedX), f = [soft, right].map(k => M.press(depth, k));
          hands[0](soft, f[0]); hands[1](right, f[1]);
          sync(soft, fixed(soft / 1000) + " 牛");
          set(target, { d: `M10 ${y + depth * scale}H${W-10}` });
          top.textContent = depth === 0 ? "目标刚好在桌面" : `目标比桌面${depth > 0 ? "低" : "高"} ${Math.abs(depth)} 毫米`;
          knob();
          const verdict = f.every(v => v > 30) ? "两边都超过了 30 牛" : f.every(v => v <= 30) ? "两边都没超过 30 牛" : `只有${f[0] > 30 ? "左" : "右"}边超过 30 牛`;
          api.say(depth < 0 ? "板擦悬在桌面上方，没有下压力。把目标往下拖，看看哪一刻手停了，力却还在变。" :
            depth === 0 ? "刚好碰到桌面，弹簧还没压缩。继续往下拖，看看哪边更快过线。" :
              `板擦都停在桌面，<b>${verdict}</b>。${fixedX ? "锁住横向后，右边更难让开，同样的下压要求会换来更大的力。" : "保持目标不动，锁住右边的横向滑动，再比一次。"}`);
        };
      },
      pick(v, g, api) { fixedX = v === "fixed"; api.update(); },
      act(_, api) { fixedX = false; depth = 5; soft = 2000; pick(api.root, "rail", "free"); api.update(); },
    });
  }

  // 沿水平杆移动握点，力箭头可以独立转动。虚线落在真实作用线上。
  function lever() {
    let cm = 55, angle = 30, arc = false;
    const length = W => Math.min(415, W - 133);
    mount(3, {
      label: "力臂与力矩", ask: "沿杆拖握点，再转一转 10 牛的箭头",
      controls: options("angle", [["90", "垂直压"], ["30", "斜着压"], ["0", "沿杆推"]], 1, "用力方向") +
        button("arc", "看转动") + reset,
      height: W => 219 + length(W) / 2,
      draw(svg, W, H, api) {
        const L = length(W), x = (W - L) / 2 - 21, y = 156, r = 72, end = () => x + L * cm / 55;
        const report = mid(svg, W / 2, 23, "", "a-mid");
        const guide = el("g", {}, svg), rotated = el("g", { "pointer-events": "none" }, svg);
        const axis = line(guide, "", "ref");
        axis.style.pointerEvents = "none";
        const arm = line(guide, "", "ink");
        arm.style.pointerEvents = "none";
        const armName = mid(guide, 0, 0, "力臂", "b halo");
        const corner = line(guide, "", "ray");
        const base = `M${x} ${y}h${L}`;
        line(svg, base, "a-edge", 20); line(svg, base, "a-core", 16);
        el("circle", { cx: x, cy: y, r: 9, fill: "var(--ink)" }, svg);
        mid(svg, x, y - 28, "轴心", "b");
        const force = line(guide, "", "ink", 3);
        const arcPath = line(rotated, "", "ink");
        const mark = el("circle", { r: 7, fill: "var(--cup)" }, rotated);
        const angleLabel = mid(svg, W / 2, H - 15, "", "b");
        const change = n => { angle = clamp(Math.round(n), 0, 90); pick(api.root, "angle", String(angle)); api.update(); };
        const changeGrip = n => { cm = clamp(Math.round(n), 10, 55); api.update(); };
        const point = grip(svg, 10, 55, {
          label: "握点距轴心的距离", at: () => [end(), y], value: () => cm + " 厘米",
          move: t => changeGrip((t - x) * 55 / L), nudge: (dx, dy) => changeGrip(cm + dx - dy),
        });
        const tail = () => [end() + r * Math.cos(angle * Math.PI / 180), y - r * Math.sin(angle * Math.PI / 180)];
        const direction = grip(guide, 0, 90, {
          label: "力与杆的夹角", at: tail, value: () => angle + " 度",
          move: (u, v) => change(Math.atan2(Math.max(0, y - v), Math.max(0, u - end())) * 180 / Math.PI),
          nudge: (dx, dy) => change(angle - dx - dy),
        }, 8);
        // 可拖的箭尾要在杆面上层，沿杆推时也要能点中。
        svg.append(guide); svg.append(rotated);
        return () => {
          const { arm: d, torque, arc: travel } = M.lever(cm / 100, angle);
          const a = angle * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), [u, v] = tail();
          const px = end() - (end() - x) * c * c, py = y + (end() - x) * c * s;
          guide.style.display = arc ? "none" : "";
          rotated.style.display = arc ? "" : "none";
          set(axis, { d: `M${u} ${v}L${px-32*c} ${py+32*s}` });
          set(arm, { d: `M${x} ${y}L${px} ${py}` });
          armName.style.display = py - y > 46 && !arc ? "" : "none";
          set(armName, { x: (x + px)/2 - 14, y: (y + py)/2 + 5 });
          set(corner, { d: d > .03 && angle < 84 ? `M${px-s*9} ${py-c*9}l${c*9} ${-s*9}l${s*9} ${c*9}` : "" });
          set(force, { d: arrow(u, v, end() + 14*c, y - 14*s) });
          const tx = x + L * Math.cos(.1), ty = y - L * Math.sin(.1);
          set(arcPath, { d: `M${x} ${y}L${tx} ${ty}` });
          set(mark, { cx: x + (tx - x) * cm / 55, cy: y + (ty - y) * cm / 55 });
          point(); direction();
          report.textContent = arc ? `握点走过 ${fixed(travel*100)} 厘米　杆端 5.5 厘米` :
            `力臂 ${fixed(d * 100)} 厘米　力矩 ${fixed(torque, 2)} 牛·米`;
          angleLabel.textContent = `握点离轴 ${cm} 厘米　${arc ? "转过 0.1 弧度" : "夹角 " + angle + "°"}`;
          api.root.querySelector('[data-do="arc"]').textContent = arc ? "看施力" : "看转动";
          api.say(arc ? "灰杆是起点，黑线是转过同一个角度之后的位置。握点越远，走的弧越长。" :
            angle === 0 ? "虚线穿过轴心，力臂是零。换个握点也拧不动，转一转箭头再试。" :
              angle === 90 ? `现在力臂正好等于握点离轴的距离。把箭头拖斜，握点不动，力矩也会变小。` :
              `从轴心到虚线的垂距只有 <b>${fixed(d * 100)} 厘米</b>。同样用力，越顺着杆推，越难拧动。`);
        };
      },
      pick(v, g, api) { angle = +v; arc = false; api.update(); },
      act(name, api) {
        if (name === "arc") arc = !arc;
        else { angle = 30; cm = 55; arc = false; pick(api.root, "angle", "30"); }
        api.update();
      },
    });
  }

  function jacobian() {
    let angle = 20, up = false;
    const scale = W => Math.min(690, (W - 100) / .55);
    mount(4, {
      label: "接近伸直时固定手速所需的瞬时关节速度",
      ask: "把肘往上抬到伸直，手还要每秒走 10 厘米",
      controls: options("direction", [["out", "向右伸"], ["up", "向上抬"]], 0, "手的瞬时方向") +
        button("straight", "伸直") + button("fold", "弯到 90°") + reset,
      height: W => 223 + .20 * scale(W),
      draw(svg, W, H, api) {
        const s = scale(W), x = (W - .55 * s) / 2 - 18, y = 92;
        const screen = ([u, v]) => [x + u * s, y - v * s];
        const angleText = text(svg, 6, 21, "", "a-mid");
        const reach = text(svg, W - 6, 21, "", "b", "end");
        line(svg, `M${x} ${y}h${s * .55}`, "ref");
        const rod = line(svg, "", "a-edge", 20), core = line(svg, "", "a-core", 16);
        const tip = el("circle", { r: 8, fill: "var(--cup)" }, svg);
        el("circle", { cx: x, cy: y, r: 8, fill: "var(--g5)" }, svg);
        mid(svg, x, y - 23, "肩", "b");
        const desired = line(svg, "", "ink", 3), tangent = line(svg, "", "ray");
        const bars = ["肩", "肘"].map((joint, i) => {
          const t = H - 66 + i * 40;
          text(svg, 6, t, joint, "b");
          const label = text(svg, 37, t, "", "n");
          const note = text(svg, W - 4, t, "", "b", "end");
          const left = 146, width = W - left - 58;
          line(svg, `M${left} ${t - 4}h${width}`, "a-core", 7);
          const fill = line(svg, "", "ink", 5);
          return n => {
            label.textContent = n === null ? "无解" : `${n.toFixed(2)} rad/s`;
            note.textContent = n === null ? "—" : Math.abs(n) > M.limit ? "超限" : "限内";
            set(fill, { d: n ? `M${left} ${t - 4}h${width * clamp(Math.abs(n) / M.limit, 0, 1)}` : "" });
          };
        });
        mid(svg, W / 2, H - 97, "横条画到速度上限 2 rad/s 为止", "s");
        const height = a => screen(M.demand(a).points[1])[1];
        const change = a => { angle = clamp(Math.round(a), 0, 90); api.update(); };
        const elbow = grip(svg, 0, 90, {
          label: "肘弯曲角度，往上抬让手臂伸直",
          at: () => screen(M.demand(angle).points[1]), value: () => angle + " 度",
          move: (_, v) => {
            let lo = 0, hi = 90;
            for (let k = 0; k < 10; k++) {
              const mid = (lo + hi) / 2;
              if (height(mid) > v) hi = mid;
              else lo = mid;
            }
            change((lo + hi) / 2);
          },
          nudge: (dx, dy) => change(angle + dy - dx),
        });
        return () => {
          const d = M.demand(angle, up), [[u, v], [ex, ey], [tx, ty]] = d.points.map(screen);
          const path = `M${u} ${v}L${ex} ${ey}L${tx} ${ty}`;
          set(rod, { d: path }); set(core, { d: path }); set(tip, { cx: tx, cy: ty });
          const a = d.q[0] + d.q[1], dx = 36 * Math.sin(a), dy = 36 * Math.cos(a);
          set(tangent, { d: `M${tx-dx} ${ty-dy}l${2*dx} ${2*dy}M${tx} ${ty - 37}v74` });
          set(desired, { d: up ? arrow(tx, ty - 11, tx, ty - 50) : arrow(tx + 11, ty, tx + 48, ty) });
          svg.append(tip); elbow();
          angleText.textContent = `肘角 ${angle}°`;
          reach.textContent = `离伸直还差 ${fixed((.55 - d.x)*1000, 2)} 毫米`;
          bars.forEach((draw, j) => draw(d.need?.[j] ?? null));
          api.say(up ? `手尖在肩的正右方。只转肩，每秒 <b>${d.peak.toFixed(2)} 弧度</b>，就能让手在这一瞬间向上走。伸直后也行。` :
            !d.need ? "两条细线重合了。两个关节都只能给手竖直的速度，怎么组合都不能向右。把目标改成向上试试。" :
            `细线是两个关节各自能给手的速度方向。${d.peak > M.limit ? "肘" + (d.need[0] > M.limit ? "和肩都" : "先") + "<b>超过了上限</b>。改成向上试试。" : "肩和肘反向转动，竖直速度刚好抵消。继续把肘抬高。"}负号表示顺时针。`);
        };
      },
      pick(v, _, api) { up = v === "up"; api.update(); },
      act(name, api) {
        angle = name === "reset" ? 20 : name === "straight" ? 0 : 90;
        if (name === "reset") { up = false; pick(api.root, "direction", "out"); }
        api.update();
      },
    });
  }

  // 同一比例的俯视放大图，拖的是实际时间。每个 λ 只在第一次选择时积分一次。
  function tracking() {
    const runs = new Map(), start = 1690, end = M.steps;
    let lambda = 0, step = end, sync, runId = 0, reading;
    const get = () => {
      if (!runs.has(lambda)) runs.set(lambda, M.track(lambda));
      return runs.get(lambda);
    };
    mount(5, {
      label: "改变关节速度惩罚后的末段跟踪", ask: "把最后 0.30 秒放慢，哪种设置能让手最靠近终点？",
      controls: button("play", "慢放 10 倍", true) + button("stop", "跳到终点") + reset,
      height: W => Math.min(313, 144 + W * .27),
      init(api) {
        extra(api, "速度惩罚 λ" + options("lambda", M.lambdas.map(l => [String(l), String(l)]), 0, "速度惩罚 λ"), "a-lambdas");
        sync = range(api, "拖动时刻", start, end, 1, n => { runId++; step = n; });
        reading = document.createElement("div");
        reading.className = "a-results";
        api.scene.before(reading);
      },
      draw(svg, W, H, api) {
        const scale = Math.min(W - 72, 670) / .069;
        const x = u => W / 2 + (u - .515) * scale, y = v => H - 55 - .005 * scale - v * scale;
        const dot = (r, attrs) => el("circle", { r, ...attrs }, svg);
        const p = (u, v) => `${x(u).toFixed(2)},${y(v).toFixed(2)}`;
        mid(svg, W / 2, 19, "实心是手尖，虚圈是此刻的目标", "b");
        for (const u of [.49,.51,.53,.549]) {
          line(svg, `M${x(u)} 36V${H-39}`, "hair");
          mid(svg, x(u), H - 19, fixed(u * 100) + " cm");
        }
        line(svg, `M${p(.48, 0)}L${p(.549, 0)}`, "ref");
        const trace = line(svg, "", "ink", 2.5), error = line(svg, "", "ray");
        const tip = dot(7, { fill: "var(--cup)", stroke: "var(--cup-shade)", "stroke-width": 1.5 });
        const goal = dot(11, { class: "ref" });
        return () => {
          const t = get(), a = t.path[step];
          sync(step, (step / 1000).toFixed(3) + " 秒");
          set(trace, { d: t.path.slice(start, step+1).map((v, i) => (i ? "L" : "M") + p(v.x, v.y)).join("") });
          set(tip, { cx: x(a.x), cy: y(a.y) });
          set(goal, { cx: x(a.target), cy: y(0) });
          set(error, { d: `M${p(a.x, a.y)}L${p(a.target, 0)}` });
          const seen = t.first !== null && t.first <= step;
          reading.innerHTML = `<span>请求最快 <b>${a.request.toFixed(2)}</b> rad/s</span><span>${a.request > M.limit ? "正在限速" : "此刻未限速"}</span><span>相差 <b>${(a.error * 1000).toFixed(1)}</b> 毫米</span>`;
          api.say(step < end ? (seen ? "请求已超过每秒 2 弧度。注意手开始往哪儿偏。" :
            "还没触发限速。手也可能已经落后，虚圈正沿直线继续走。") :
            `到点时相差 <b>${(t.error*1000).toFixed(1)} 毫米</b>。${seen ? "从 " + (t.first/1000).toFixed(3) + " 秒起遇到限速。" : "全程没有限速，但手在目标后方。"}${lambda === .02 ? "在这些选项里这一趟最准，试试更大的值。" : "换成 0.02，比较最后的位置。"}`);
        };
      },
      pick(v, _, api) { runId++; lambda = Number(v); api.update(); },
      act(name, api) {
        const id = ++runId;
        if (name === "reset") { lambda = 0; pick(api.root, "lambda", "0"); }
        if (name !== "play" || S.reduce) { step = end; api.update(); return; }
        const then = performance.now();
        function tick(now) {
          if (runId !== id) return;
          step = clamp(start + Math.round((now - then)/10), start, end);
          api.update();
          if (step < end) requestAnimationFrame(tick);
        }
        tick(then);
      },
    });
  }

  function contact() {
    const sample = M.heights(), k = M.stiffness();
    let stiffness = k, all = false, cutoff = 30, sync;
    mount(6, {
      label: "固定同一批高度误差，改变刚度、超限阈值和统计分母",
      ask: "一个点是一次请求。换分母，过线的次数变吗？",
      controls: options("denom", [["hits", "只看接触"], ["all", "全部请求"]], 0, "统计分母") + reset,
      height: W => W < 470 ? 292 : 336,
      init(api) {
        extra(api, options("k", [["joint", "关节弹簧"], ["2000", "2,000 N/m"], ["200", "200 N/m"]], 0, "刚度设置"));
        sync = range(api, "超过多少牛算超限", 0, 80, 1, f => { cutoff = f; });
      },
      draw(svg, W, H, api) {
        const report = mid(svg, W / 2, 24, "", "a-mid");
        const subtitle = mid(svg, W / 2, 49, "", "b");
        const colors = ["var(--cup)", "var(--g4)", "var(--g1)"];
        const labels = ["超限", "接触未超", "没碰到"];
        const legend = labels.map((l,i) => {
          const x = (i+.5)*W/3;
          mid(svg, x, H-29, l, "b");
          return mid(svg, x, H-7, "", "n");
        });
        const paths = colors.map(stroke => el("path", { stroke, fill: "none", "stroke-linecap": "round" }, svg));
        // 按力从大到小排。各批点的字符串只构造一次，改阈值仅改变切分位置。
        function grid(n) {
          const height = H-128;
          const cols = Math.max(1, Math.round(Math.sqrt(n*(W - 10)/height)));
          const rows = Math.ceil(n / cols), dx = (W - 10) / cols, dy = height / rows;
          let dots = "";
          const ends = [0];
          for (let i=0; i<n; i++) {
            dots += `M${(5 + (i%cols+.5)*dx).toFixed(1)} ${(66 + (Math.floor(i/cols)+.5)*dy).toFixed(1)}h.01`;
            ends.push(dots.length);
          }
          return { diameter: .73*Math.min(dx, dy), at: (a, b) => dots.slice(ends[a], ends[b]) };
        }
        const groups = [grid(sample.hits.length), grid(sample.total)];
        return () => {
          const { over, denominator, fraction, medianOnContact } = M.contact(sample, stiffness, cutoff, all);
          const g = groups[+all], edge = [0, over, sample.hits.length, denominator];
          paths.forEach((path, i) => {
            set(path, { d: g.at(edge[i], edge[i+1]), "stroke-width": g.diameter });
            legend[i].textContent = i === 2 && !all ? "不计入" : count(edge[i+1] - edge[i]);
          });
          sync(cutoff, cutoff + " 牛");
          const pct = fraction > 0 && fraction < .001 ? "<0.1%" : (100*fraction).toFixed(1) + "%";
          report.textContent = `超限 ${count(over)} / ${count(denominator)}　${pct}`;
          subtitle.textContent = `约 ${count(Math.round(stiffness))} N/m　接触力中位数 ${medianOnContact.toFixed(1)} 牛`;
          api.say(`黄点 ${count(over)} 个，按力从大到小排。${all ? "另有 9,971 次没碰到桌面，浅点只增加分母，擦桌子时也得查它们。" :
            "分母只算碰到桌面的 10,029 次。切到全部请求，超限次数不变。"}${!over ? "这批没有超限，不保证下一批也没有。" : ""}`);
        };
      },
      pick(v, group, api) {
        if (group === "denom") all = v === "all";
        else stiffness = v === "joint" ? k : +v;
        api.update();
      },
      act(_, api) {
        all = false; stiffness = k; cutoff = 30;
        pick(api.root, "denom", "hits"); pick(api.root, "k", "joint"); api.update();
      },
    });
  }

  function drive() {
    const records = M.drive;
    let source = "copy", profile = "blocked";
    mount(7, {
      label: "沿左臂目标、实际角和接触记录排查",
      ask: "实线是计划。换一列记录叠上去，还能对得齐吗？",
      controls: options("signal", [["copy", "采集的目标"], ["angle", "实际角"], ["contact", "再查接触"]], 0, "叠加字段") +
        button("switch", "换一趟") + reset,
      height: () => 293,
      draw(svg, W, H, api) {
        const x = i => 42 + (W-67) * i / 6, y = a => 222 - a * 5.1;
        const title = text(svg, 4, 21, "", "b"), caseNo = text(svg, W-4, 21, "", "b", "end");
        for (const a of [0,10,20,30]) {
          text(svg, 30, y(a) + 5, a+"°", "", "end");
          line(svg, `M${x(0)} ${y(a)}H${x(6)}`, "hair");
        }
        line(svg, `M${x(0)} ${y(0)}L${x(6)} ${y(30)}`, "ink", 2);
        const points = records.target.map((_, i) => {
          mid(svg, x(i), y(0) + 26, i + 1, "n");
          return el("circle", { cx: x(i), r: 6, fill: "var(--cup)", stroke: "var(--ink)", "stroke-width": 1.2 }, svg);
        });
        const strip = line(svg, "", "a-edge", 6);
        const contact = mid(svg, W/2, H - 5, "", "b");
        return () => {
          const blocked = profile === "blocked", show = source === "contact", actual = source !== "copy";
          title.textContent = actual ? "黄点 · get_qpos()" : "黄点 · joint_action.left_arm";
          caseNo.textContent = blocked ? "第一趟" : "第二趟";
          const data = actual ? records[profile] : records.target;
          points.forEach((p, i) => set(p, { cy: y(data[i]) }));
          set(strip, { d: show && blocked ? `M${x(4)} 263H${x(6)}` : "" });
          contact.textContent = !show ? "七个采样时刻，尚未查看接触" : blocked ? "第 5 次起，手与挡块接触" : "这段连续记录没有接触";
          api.say(!actual ? "七个点全都重合。这一列也是驱动目标，换一趟也看不出手是否跟上。查查实际角。" :
            !show ? (blocked ? "实际角停在了 20°，目标还在走。是碰到了东西，还是驱动出不了力？" :
              "第二个点已经落后，最后差 6°。先核对接触出现在什么时候。") :
              blocked ? "角度停住和接触发生在同一次采样，受阻是优先线索。要判是否超力，还缺受力记录。" :
                "还没碰到东西就落后了。比对限速前后请求、时刻和实际响应，光凭这些点还不能锁定原因。");
        };
      },
      pick(v, _, api) { source = v; api.update(); },
      act(name, api) {
        if (name === "switch") profile = profile === "blocked" ? "slow" : "blocked";
        else { source = "copy"; profile = "blocked"; pick(api.root, "signal", source); }
        api.update();
      },
    });
  }
  press(); lever(); jacobian(); tracking(); contact(); drive();
})();
