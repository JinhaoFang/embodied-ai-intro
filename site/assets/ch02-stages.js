// 两节平面手臂、单个带重力的转动关节与接触模型分别计算，不将几何轨迹冒充执行记录。
(() => {
  const S = window.Stage, M = window.ArmBasics;
  if (!S || !M || !document.getElementById("fig-2-6")) return;
  const { el, set, text, clamp } = S, { rad } = M;
  const mid = (svg, x, y, v, cls = "") => text(svg, x, y, v, cls, "middle");
  const line = (p, d, cls = "edge") => el("path", { d, class: cls }, p);
  const fixed = (v, n = 1) => (Math.abs(v) < 0.5 * 10 ** -n ? 0 : v).toFixed(n).replace("-", "−");
  const knob = (parent, radius = 8) => {
    const g = el("g", {}, parent);
    el("circle", { r: 21, class: "hit" }, g);
    el("circle", { r: radius, class: "knob" }, g);
    return g;
  };
  const moveTo = (g, [x, y]) => set(g, { transform: `translate(${x} ${y})` });
  const sliderState = (node, value, label, lo, hi) => set(node, {
    "aria-valuemin": lo, "aria-valuemax": hi, "aria-valuenow": value, "aria-valuetext": label,
  });
  function opening() {
    const where = document.querySelector(".opening");
    if (!where) return;
    const holder = document.createElement("div"); holder.id = "arm-reach"; where.prepend(holder);
    arm(holder.id, true);
  }

  function arm(id, intro = false) {
    const home = intro ? [36, 22] : M.fk(30, 45).hand;
    let pos = [...home], branch = 1;
    const presets = { near: [2, 0], far: [60, 0], straight: [55, 0], folded: [5, 0], corner: [25, 30], reset: home };
    S.mount(id, {
      label: intro ? "两把直尺能碰到的点" : "固定手尖，切换两种肘向，或拖动肘转动上臂",
      cls: "arm-basics" + (intro ? " reach-intro" : ""), id: intro ? null : "arm-lab",
      ask: intro ? "把黄点拖近肩膀，找一处手尖够不到的位置" : "拖动手尖换目标。手尖不动时，肘还能往哪儿摆？",
      controls: (intro ? S.button("near", "离肩 2 cm") + S.button("far", "离肩 60 cm")
        : S.button("flip", "翻到另一侧", true) + S.button("corner", "直角示例") + S.button("folded", "折叠") + S.button("straight", "伸直"))
        + S.button("reset", "复位"),
      height: W => Math.min(intro ? 334 : 420, W - 8) + (W < 715 ? (intro ? 28 : 56) : 0),
      act(v, api) {
        if (v === "flip") branch *= -1;
        else { pos = [...presets[v]]; branch = 1; }
        api.update();
      },
      draw(svg, W, H, api) {
        const small = W < 715, box = Math.min(intro ? 334 : 420, W - 8), r = (box - 26) / 136;
        const ox = small ? W / 2 : W * .43, oy = box / 2;
        const point = ([x, y]) => [ox + r * x, oy - r * y];
        const target = p => {
          const d = Math.hypot(...p), scale = Math.min(1, 65 / Math.max(d, 1));
          pos = p.map(v => v * scale);
          api.update();
        };
        // 半径 5 到 55 cm 的整圈都可访问。
        el("circle", { cx: ox, cy: oy, r: 55 * r, fill: "var(--g1)" }, svg);
        el("circle", { cx: ox, cy: oy, r: 5 * r, fill: "var(--paper)" }, svg);
        if (!intro) line(svg, `M${ox - 60 * r} ${oy}h${120 * r}M${ox} ${oy - 60 * r}v${120 * r}`, "hair");
        const alternate = line(svg, "", "ref"), links = line(svg, "", "arm02-link"), core = line(svg, "", "arm02-core");
        const gap = line(svg, "", "ink");
        el("circle", { cx: ox, cy: oy, r: 5, fill: "var(--ink)" }, svg);
        const tip = el("circle", { r: 4.5, fill: "var(--ink)" }, svg);
        const elbow = knob(svg, 7);
        if (!intro) {
          const turn = a => {
            const pose = M.ik(...pos, branch);
            target(M.fk(a, pose.b).hand);
          };
          S.drag(elbow, { label: "转肩，肘角不变", at: () => point(M.ik(...pos, branch).elbow),
            move: (u, v) => turn(Math.atan2(oy - v, u - ox) / rad),
            nudge: (dx, dy) => turn(M.ik(...pos, branch).a + dx - dy) });
        } else {
          set(elbow.querySelector(".knob"), { class: "arm02-fixed" });
        }
        const handle = knob(svg, 10);
        set(handle.querySelector(".knob"), { class: "arm02-goal" });
        S.drag(handle, { label: "目标点，方向键每次移动一厘米", at: () => point(pos),
          move: (u, v) => target([Math.round((u - ox) / r * 10) / 10, Math.round((oy - v) / r * 10) / 10]),
          nudge: (dx, dy) => target([pos[0] + dx, pos[1] - dy]) });
        const X = small ? W / 2 : Math.max(ox + box / 2, W * .71), side = small ? "middle" : "start";
        const label = (dy, value, cls) => text(svg, X, (small ? box : H / 2 - 42) + dy, value, cls, side);
        const inset = el("g", { transform: `translate(${small ? 55 : 86} 72)` }, svg);
        el("circle", { r: 49, fill: "var(--paper)", stroke: "var(--g3)" }, inset);
        el("circle", { r: 34, class: "ref" }, inset);
        el("circle", { r: 3, fill: "var(--ink)" }, inset);
        const detailHand = el("circle", { r: 4, fill: "var(--ink)" }, inset);
        const detailTarget = el("circle", { r: 5, class: "arm02-goal" }, inset);
        mid(inset, 0, 67, "内圈放大", "s halo");
        const distance = label(8, "", "b");
        const angles = !intro && label(34, "", "b");
        if (!small) {
          label(69, "灰色圆环内可达", "s");
          label(90, intro ? "肩固定在圆心" : "拖肘可以转肩", "s");
        }
        return () => {
          const q = M.ik(...pos, branch), hand = point(q.hand);
          set(inset, { visibility: q.d < 5 ? "visible" : "hidden", "pointer-events": "none" });
          set(detailHand, { cx: 6.8 * q.hand[0], cy: -6.8 * q.hand[1] });
          set(detailTarget, { cx: 6.8 * pos[0], cy: -6.8 * pos[1] });
          const path = ({ elbow, hand }) => `M${ox} ${oy}L${point(elbow)}L${point(hand)}`;
          [links, core].forEach(l => set(l, { d: path(q) }));
          set(alternate, { d: !intro && q.count === 2 ? path(M.ik(...pos, -branch)) : "" });
          set(tip, { cx: hand[0], cy: hand[1] });
          moveTo(elbow, point(q.elbow)); moveTo(handle, point(pos));
          set(gap, { d: q.count ? "" : `M${hand}L${point(pos)}`, "stroke-dasharray": "3 4" });
          distance.textContent = `目标距肩 ${fixed(q.d)} cm`;
          if (!intro) {
            angles.textContent = `肩 ${fixed(q.a)}°　肘 ${fixed(q.b)}°`;
            sliderState(elbow, q.a, angles.textContent, -360, 360);
            api.root.querySelector('[data-do="flip"]').disabled = q.count !== 2;
          }
          sliderState(handle, pos[0], `横向 ${fixed(pos[0])}，纵向 ${fixed(pos[1])} 厘米`, -65, 65);
          const coords = `(${fixed(pos[0], 2)}, ${fixed(pos[1], 2)}) cm`;
          if (!q.count) api.say(`<b>${q.d < 5 ? "太近了，已经折到底" : "太远了，已经伸直"}。</b>手尖离肩 ${q.r} cm，离黄点还差 ${fixed(Math.abs(q.d - q.r))} cm。${intro ? "" : "显示的是最近的姿势。"}`);
          else if (q.count === 1) api.say(`<b>${q.d > 30 ? "完全伸直" : "完全折回"}。</b>手尖刚好碰到边界，两种肘向在这里合成一种。`);
          else api.say(intro ? "两节手臂弯一弯就能碰到黄点。往圆心拖，或者试试只离肩 2 cm 的地方。" :
            `手尖在 <b>${coords}</b>。虚线也能到，最后一节的方向却不同。翻转肘向只是换解，没有规划两者之间的路。`);
        };
      }
    });
  }

  function motion() {
    let door = 35, center = [0, 0], angle = 35;
    S.mount("fig-2-3", {
      label: "合页限制门把手的运动，硬币可以平移也可以旋转", ask: "推一推门把手和硬币。再拖硬币箭头，币心能不动吗？",
      height: () => 236, controls: S.button("reset", "复位"),
      act(_, api) { door = angle = 35; center = [0, 0]; api.update(); },
      draw(svg, W, H, api) {
        const u = Math.min(W / 4 - 7, 114), cx = W * .75, cy = 110, bx = W * .25 - .59 * u, by = 151;
        const L = 1.25 * u, R = Math.min(u * .53, 44), room = u - R - 7;
        const handle = () => [bx + L * Math.cos(door * rad), by - L * Math.sin(door * rad)];
        line(svg, `M${bx + L} ${by}A${L} ${L} 0 0 0 ${bx} ${by - L}`, "ref");
        line(svg, `M${bx - 10} ${by}h${L + 20}`);
        const bar = line(svg, "", "arm02-link"), pin = knob(svg);
        el("circle", { cx: bx, cy: by, r: 5, fill: "var(--ink)" }, svg);
        const changeDoor = v => { door = clamp(Math.round(v), 0, 90); api.update(); };
        S.drag(pin, { label: "门把手角度", at: handle,
          move: (x, y) => changeDoor(Math.atan2(Math.max(0, by - y), Math.max(0, x - bx)) / rad),
          nudge: (dx, dy) => changeDoor(door - dy - dx) });
        const coin = el("g", {}, svg);
        el("circle", { r: R, fill: "var(--cup)" }, coin);
        el("circle", { r: R - 5, stroke: "var(--cup-shade)", fill: "none" }, coin);
        const arrow = line(coin, `M0 0H${R - 5}m-11 -5l7 5-7 5`, "arm02-coin");
        const shift = (x, y) => { center = [x, y].map(v => clamp(v, -1, 1)); api.update(); };
        const c = () => [cx + room * center[0], cy + 40 * center[1]], turn = knob(svg, 7);
        S.drag(coin, { label: "移动硬币", at: c, move: (x, y) => shift((x - cx) / room, (y - cy) / 40),
          nudge: (dx, dy) => shift(center[0] + dx / 8, center[1] + dy / 8) });
        const rot = v => { angle = (Math.round(v) + 360) % 360; api.update(); };
        const dot = () => [c()[0] + R * Math.cos(angle * rad), c()[1] - R * Math.sin(angle * rad)];
        S.drag(turn, { label: "旋转硬币上的箭头", at: dot, move: (x, y) => rot(Math.atan2(c()[1] - y, x - c()[0]) / rad),
          nudge: (dx, dy) => rot(angle + (dx - dy) * 5) });
        const a = mid(svg, W * .25, H - 27, "", "b"), b = mid(svg, cx, H - 27, "", "b");
        return () => {
          set(bar, { d: `M${bx} ${by}L${handle()}` }); moveTo(pin, handle()); moveTo(coin, c()); moveTo(turn, dot());
          set(arrow, { transform: `rotate(${-angle})` });
          a.textContent = `门　${door}°`; b.textContent = `硬币　${angle}°`;
          sliderState(pin, door, a.textContent, 0, 90); sliderState(turn, angle, b.textContent, 0, 360);
          sliderState(coin, center[0], `横向 ${fixed(center[0])}，纵向 ${fixed(-center[1])}，示意坐标`, -1, 1);
          api.say(`门转到 ${door}°，把手的位置就定了。硬币的箭头指向 ${angle}°，币心却仍能左右、前后移动。`);
        };
      }
    });
  }

  function coordinates() {
    let p = [20, 0], angle = 90;
    S.mount("fig-2-5", {
      label: "杯子在世界坐标和基座坐标中的位置", ask: "杯子不动，只转底座。哪一对数字变了？",
      controls: S.options("axis", [[90, "朝上"], [0, "朝右"], [180, "朝左"]], 0, "基座 x 轴") + S.button("reset", "复位"),
      height: w => w < 600 ? 363 : 286,
      pick(v, _, api) { angle = +v; api.update(); },
      act(_, api) { angle = 90; p = [20, 0]; S.pick(api.root, "axis", "90"); api.update(); },
      draw(svg, W, H, api) {
        const small = W < 600, ox = W * (small ? .5 : .35), oy = 90, s = 2.1, by = oy + 65 * s;
        const axis = (x, y, a, length, cls) => {
          const g = el("g", { transform: `translate(${x} ${y}) rotate(${-a})` }, svg);
          line(g, `M0 0H${length}m-6 -4l6 4-6 4M0 0V${-length}m-4 6l4 -6 4 6`, cls);
          return g;
        };
        axis(ox, oy, 0, 72, "ray");
        text(svg, ox + 116, oy + 4, "x", "n"); text(svg, ox + 6, 15, "y", "n halo");
        el("circle", { cx: ox, cy: by, r: 17, fill: "var(--g2)" }, svg);
        const base = axis(ox, by, 90, 43, "ink"), vector = line(svg, "", "ref");
        const label = mid(svg, ox, by + 50, "", "b halo");
        const target = el("g", {}, svg);
        el("circle", { r: 21, class: "hit" }, target);
        el("circle", { r: 15, fill: "var(--cup)", stroke: "var(--cup-shade)", "stroke-width": 2 }, target);
        el("circle", { r: 3, fill: "var(--ink)" }, target);
        const at = () => [ox + s * p[0], oy - s * p[1]];
        const change = (x, y) => { p = [clamp(Math.round(x), -46, 46), clamp(Math.round(y), -32, 23)]; api.update(); };
        S.drag(target, { label: "桌上的杯子", at, move: (x, y) => change((x - ox) / s, (oy - y) / s),
          nudge: (dx, dy) => change(p[0] + dx, p[1] - dy) });
        const read = [0, 1].map(i => text(svg, small ? W / 2 : W * .63, (small ? 312 : 115) + i * 34, "", "b", small ? "middle" : "start"));
        return () => {
          const pair = v => `(${fixed(v[0] / 100, 2)}, ${fixed(v[1] / 100, 2)}) m`;
          const local = M.base(p, angle);
          moveTo(target, at()); set(base, { transform: `translate(${ox} ${by}) rotate(${-angle})` });
          set(vector, { d: `M${ox} ${by}L${at()}` });
          label.textContent = `基座　x ${angle === 90 ? "↑　y ←" : angle === 0 ? "→　y ↑" : "←　y ↓"}`;
          read[0].textContent = "世界　" + pair(p); read[1].textContent = "基座　" + pair(local);
          sliderState(target, p[0], read[0].textContent, -46, 46);
          api.say(`从底座指向杯子的箭头，按世界的轴量是 ${pair([p[0],p[1]+65])}。${angle === 0 ? "两套轴同向，平移原点就够了。" : "再按底座的轴量，得到 " + pair(local) + "。"}杯子也可以拖。`);
        };
      }
    });
  }

  // 2.7、2.8、2.11　只在设置改变时积分。读者可以停在任意一次取样，切换方案作同一时刻的比较。
  function simulation(kind) {
    const path = kind === "trajectory", pid = kind === "pid", duration = pid ? 10 : 3;
    const choices = path ? [
      ["step", "立刻给 45°", {}], ["ramp", "1.5 秒到目标", { ramp: 1.5 }]
    ] : pid ? [
      ["pd", "仅 PD", { g: 9.81 }], ["pid", "加积分", { g: 9.81, ki: 2 }], ["comp", "补重力", { g: 9.81, comp: true }]
    ] : [
      ["p", "只有 P", { damp: false }], ["pd", "加阻尼", {}], ["load", "竖起来", { g: 9.81 }], ["comp", "补重力", { g: 9.81, comp: true }]
    ];
    const index = path ? 1 : pid ? 1 : 2;
    const limit = duration * 100, cache = new Map();
    let current = choices[index][0], i = limit, kp = 5, token = 0, curves = null, peak = 0, highest = 0;
    function load() {
      const key = current + ":" + kp;
      if (!cache.has(key)) cache.set(key, M.response({ ...choices.find(c => c[0] === current)[2], kp, end: duration }));
      curves = cache.get(key);
      peak = Math.max(...curves.map(r => Math.abs(r.torque)));
      highest = Math.max(...curves.map(r => r.angle));
    }
    load();
    const seek = (api, frame) => {
      token++; i = clamp(Math.round(frame), 0, limit);
      api.root.querySelector('[data-do="play"]').textContent = S.reduce ? "看末帧" : "播放";
      api.update();
    };
    function run(api) {
      const button = api.root.querySelector('[data-do="play"]');
      if (S.reduce || button.textContent === "暂停") return seek(api, S.reduce ? limit : i);
      button.textContent = "暂停";
      const id = ++token, start = performance.now(), initial = i === limit ? 0 : i;
      function tick(t) {
        if (id !== token) return;
        i = clamp(initial + Math.round((t - start) / 10), 0, limit);
        api.update();
        if (i < limit) requestAnimationFrame(tick); else button.textContent = "播放";
      }
      requestAnimationFrame(tick);
    }
    const labels = path ? ["fig-2-7", "关节角和力矩随轨迹变化", "换一种时间表，拖圆点看同一时刻的角度和出力"] :
      pid ? ["fig-2-11", "单杆的积分作用", "把圆点停在第三秒，对照积分和重力补偿"] :
        ["fig-2-8", "同一根杆的三秒响应", "在水平面加上阻尼，再竖起来。还差几度？"];
    S.mount(labels[0], {
      label: labels[1], ask: labels[2], cls: "arm-sim",
      controls: S.options("method", choices.map(c => c.slice(0, 2)), index, "控制方案") +
        (!path && !pid ? S.options("gain", [[5, "Kp 5"], [20, "Kp 20"]], 0, "刚度，阻尼同时重算") : "") +
        S.button("play", S.reduce ? "看末帧" : "播放", true) + S.button("third", path ? "看起步" : pid ? "第 3 秒" : "第 1 秒") + S.button("reset", "复位"),
      height: W => (W < 600 ? 350 : 218) + (path ? 94 : 0),
      pick(v, group, api) { if (group === "gain") kp = +v; else current = v; load(); seek(api, i); },
      act(v, api) {
        if (v === "play") return run(api);
        if (v === "third") return seek(api, path ? 0 : pid ? 300 : 100);
        current = choices[index][0]; kp = 5; load();
        S.pick(api.root, "method", current); S.pick(api.root, "gain", 5); seek(api, limit);
      },
      draw(svg, W, H, api) {
        const small = W < 600, ox = small ? W / 2 - 55 : W * .095, oy = small ? 115 : 155, r = small ? 96 : Math.min(125, W * .166);
        const start = small ? 140 : 13, top = start + 22, x0 = small ? 39 : W * .42, x1 = W - 20, max = path || pid ? 60 : 100;
        const X = n => x0 + (x1 - x0) * n / limit, Y = a => top + 104 * (1 - a / max);
        const arm = line(svg, "", "arm02-link"), target = line(svg, "", "ref"), tip = el("circle", { r: 7, fill: "var(--cup)" }, svg);
        el("circle", { cx: ox, cy: oy, r: 6, fill: "var(--ink)" }, svg);
        line(svg, `M${ox} ${oy}h${r}`, "hair");
        const pos = a => [ox + r * Math.cos(a * rad), oy - r * Math.sin(a * rad)];
        for (const a of [0, 45, max]) {
          line(svg, `M${x0} ${Y(a)}H${x1}`, "hair");
          text(svg, x0 - 7, Y(a) + 4, `${a}°`, "s", "end");
        }
        const angle = line(svg, "", "ink"), goal = line(svg, "", "ref");
        const stamp = text(svg, x0 - 28, start + 1, "", "b");
        text(svg, x1, start + 1, "虚线为目标", "s", "end");
        const torqueY = v => Y(0) + 33 + (4.5 - v) * 11;
        let torque, force;
        if (path) {
          for (const t of [0, 4]) {
            line(svg, `M${x0} ${torqueY(t)}H${x1}`, "hair"); text(svg, x0 - 7, torqueY(t) + 3, String(t), "s", "end");
          }
          force = text(svg, x0, Y(0) + 24, "", "b");
          torque = line(svg, "", "ink");
        }
        const bottom = H - 52;
        for (let j = 0; j <= duration; j += pid ? 2 : 1) mid(svg, X(j * 100), bottom + 27, `${j} s`, "s");
        const guide = line(svg, "", "ray"), handle = knob(svg, 8);
        const change = v => seek(api, v);
        S.drag(handle, { label: "取样时刻，左右键每次移动 0.01 秒", at: () => [X(i), bottom],
          move: x => change((x - x0) * limit / (x1 - x0)), nudge: (dx, dy) => change(i + dx - dy) });
        let shown = null;
        const plot = (l, fn) => set(l, { d: curves.map((r, j) => `${j ? "L" : "M"}${X(j).toFixed(2)} ${fn(r).toFixed(2)}`).join("") });
        return () => {
          if (shown !== curves) {
            shown = curves;
            plot(angle, p => Y(p.angle)); plot(goal, p => Y(p.target));
            if (path) plot(torque, p => torqueY(p.torque));
          }
          const row = curves[i];
          const rod = a => `M${ox} ${oy}L${pos(a)}`;
          set(arm, { d: rod(row.angle) }); set(target, { d: rod(row.target) });
          const [tx, ty] = pos(row.angle); set(tip, { cx: tx, cy: ty });
          set(guide, { d: `M${X(i)} ${top}V${bottom}` }); moveTo(handle, [X(i), bottom]);
          sliderState(handle, row.t, `${row.t.toFixed(2)} 秒，关节 ${fixed(row.angle)} 度`, 0, duration);
          stamp.textContent = `${row.t.toFixed(2)} s　关节 ${fixed(row.angle)}°`;
          if (path) force.textContent = `力矩 ${fixed(row.torque, 2)} N·m`;
          const reason = path ?
            (current === "ramp" ? `峰值降到 ${fixed(peak, 2)} N·m，关节却会越过终点 ${fixed(highest - 45)}°。` : `一开始就要 ${fixed(peak, 2)} N·m。试试平滑起步。`) :
            current === "p" ? `没有速度反馈，最高冲到 ${fixed(highest)}°，三秒还在晃。` :
            current === "pid" ? `积分能补上偏差，但先冲到 ${fixed(highest)}°。` :
            current === "comp" ? "模型准确时，补偿单独托住杆，关节能像在水平面一样追目标。" :
            current === "load" || pid ? `杆要托住自己。${duration} 秒时还差 ${fixed(45 - curves[limit].angle)}°。` :
            "加了阻尼，在水平面平稳接近 45°。竖起来，重力就会影响结果。";
          const currentText = path ? `目标 ${fixed(row.target)}°。` : `此刻${row.angle > 45 ? "越过目标" : "离目标还差"} ${fixed(Math.abs(45 - row.angle), 2)}°。`;
          api.say(currentText + reason + (!path && !pid && kp === 20 && current !== "p" ? "Kp 改到 20 时也重算了 Kd。" : ""));
        };
      }
    });
  }

  function friction() {
    let normal = 2, mu = .5, weight = 2, accel = 0;
    S.mount("fig-2-9", {
      label: "压力、摩擦和向上加速的关系", ask: "能稳稳托住的杯子，突然向上提，还能跟上吗？",
      controls: S.options("motion", [[0, "静止"], [3, "向上加速 3 m/s²"]], 0, "竖直加速度") +
        S.options("mu", [[.5, "μ 0.5"], [.25, "μ 0.25"]], 0, "静摩擦系数") +
        S.options("weight", [[2, "杯重 2 N"], [4, "4 N"]], 0, "杯重") + S.button("reset", "复位"),
      height: W => W < 600 ? 357 : 255,
      act(_, api) {
        normal = weight = 2; accel = 0; mu = .5;
        S.pick(api.root, "motion", 0); S.pick(api.root, "weight", 2); S.pick(api.root, "mu", .5); api.update();
      },
      pick(v, group, api) { if (group === "motion") accel = +v; if (group === "weight") weight = +v; if (group === "mu") mu = +v; api.update(); },
      draw(svg, W, H, api) {
        const small = W < 600, cx = small ? W / 2 : W * .22, cy = small ? 90 : 125;
        const x0 = small ? 25 : W * .47, x1 = W - 25, X = v => x0 + (x1 - x0) * v / 8, y = H - 44;
        // 夹持区画成竖直杯壁，两只手指的箭头表示法向压力。黄色柱表示容量，不是实际摩擦力。
        el("rect", { x: cx - 28, y: cy - 35, width: 56, height: 74, rx: 4, fill: "var(--cup)" }, svg);
        el("ellipse", { cx, cy: cy - 35, rx: 28, ry: 5.5, fill: "var(--cup-shade)" }, svg);
        const arrows = [-1, 1].map(sign => {
          const g = el("g", { transform: `translate(${cx} ${cy}) scale(${sign} 1)` }, svg);
          el("rect", { x: 28, y: -35, width: 14, height: 53, rx: 4, fill: "var(--g4)" }, g);
          line(g, "M35 -35v-20h-35", "arm02-link");
          return line(g, "", "ink");
        });
        const note = mid(svg, cx, cy + 63, "", "b");
        const bars = ["两侧摩擦上限", "随手运动所需"].map((name, j) => {
          const Y = (small ? 181 : 30) + j * 55;
          const label = text(svg, x0, Y, name, "b");
          line(svg, `M${x0} ${Y + 13}H${x1}`, "hair");
          const bar = el("rect", { x: x0, y: Y + 7, height: 12, fill: j ? "var(--ink)" : "var(--cup)" }, svg);
          return val => { set(bar, { width: X(val) - x0 }); label.textContent = `${name}　${fixed(val, 2)} N`; };
        });
        line(svg, `M${x0} ${y}H${x1}`);
        const handle = knob(svg);
        text(svg, x0, y - 24, "拖动圆点，改变每边的压力", "s");
        [0, 2, 4, 6, 8].forEach(v => mid(svg, X(v), y + 25, v + " N", "s"));
        const change = v => { normal = Math.round(10 * clamp(v, 0, 8)) / 10; api.update(); };
        S.drag(handle, { label: "每边压力，牛顿", at: () => [X(normal), y], move: x => change((x - x0) * 8 / (x1 - x0)),
          nudge: (dx, dy) => change(normal + .1 * (dx - dy)) });
        return () => {
          const { required, capacity, ok } = M.hold(weight, mu, normal, accel);
          bars[0](capacity); bars[1](required);
          moveTo(handle, [X(normal), y]); sliderState(handle, normal, `${normal} 牛顿`, 0, 8);
          note.textContent = `每侧 ${fixed(normal)} N`;
          arrows.forEach(a => set(a, { d: normal ? `M${48 + normal * 9} 0H48m7 -5-7 5 7 5` : "" }));
          api.say(ok ? (Math.abs(capacity - required) < 1e-9 ? "<b>恰好够。</b>没有余量。试试向上加速，或把杯壁换得更滑。" :
            `<b>还能跟上。</b>按现在的运动，实际只要 ${fixed(required, 2)} N，上限还多出 ${fixed(capacity - required, 2)} N。`) :
            `<b>摩擦还差 ${fixed(required - capacity, 2)} N。</b>${capacity >= weight ? "能托住，却跟不上这次加速。" : "连静止托住都不够。"}`);
        };
      }
    });
  }
  opening(); motion(); coordinates(); arm("fig-2-6"); simulation("trajectory"); simulation("pd"); friction(); simulation("pid");
})();
