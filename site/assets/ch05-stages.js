(() => {
  const S = window.Stage, M = window.PickPlaceEvidence;
  const shots = document.querySelector("#fig-5-2 img"), nudges = document.querySelector("#fig-5-4 img");
  if (!S || !M || !shots || !nudges) return;
  const { el, set, text, clamp } = S;
  const mid = (p, x, y, s, cls = "") => text(p, x, y, s, cls, "middle");
  const line = (p, d, cls = "edge") => el("path", { d, class: cls }, p);
  const transform = (node, x, y) => set(node, { transform: `translate(${x} ${y})` });
  const insert = (ref, where, id) => {
    if (!ref) return false;
    const slot = document.createElement("div"); slot.id = id; ref[where](slot);
    return true;
  };
  function section(n) {
    return document.querySelector(`.sec h2[id^="${n}-"]`)?.closest(".sec");
  }
  // 一张图里每格 420 × 236，略去题注条。保留仿真器里的颜色。
  function frame(svg, sheet, x, y, w, h, zoom = 1) {
    const viewport = el("svg", { x, y, width: w, height: h, overflow: "hidden", preserveAspectRatio: "xMidYMid slice" }, svg);
    el("image", { href: sheet.src, width: 1260, height: sheet === shots ? 472 : 236 }, viewport);
    const bw = Math.min(420, 201 * w / h) / zoom, bh = bw * h / w;
    return i => set(viewport, { viewBox: `${(i % 3) * 420 + (420 - bw) / 2} ${Math.floor(i / 3) * 236 + 233 - bh} ${bw} ${bh}` });
  }
  function cube(parent, size) {
    const g = el("g", {}, parent);
    el("rect", { x: -size / 2, y: -size / 2, width: size, height: size, class: "cup-body" }, g);
    el("rect", { x: size * .31, y: -size / 2, width: size * .19, height: size, class: "cup-side" }, g);
    return g;
  }

  function opening() {
    if (!insert(document.querySelector(".opening"), "prepend", "shift05")) return;
    const shifts = [2, 4, 8];
    let index = 1;
    const change = (api, i) => {
      index = clamp(i, 0, 2); S.pick(api.root, "offset", index); api.update();
    };
    S.mount("shift05", {
      label: "移动方块查三次实测截图", ask: "沿桌面挪一挪方块，手还对着原来的抓点",
      controls: S.options("offset", shifts.map((v, i) => [i, `挪 ${v} cm`]), 1, "方块偏移量"),
      height: W => W < 520 ? 316 : 247,
      pick(v, _, api) { change(api, +v); },
      draw(svg, W, H, api) {
        const small = W < 520, panel = small ? W : W * .42, unit = Math.min((panel - 8) / 18, small ? 11 : 16);
        const X = v => panel / 2 + (v - 3) * unit, floor = small ? 127 : H - 33;
        const pw = small ? Math.min(W, 315) : W - panel - 10;
        const show = frame(svg, nudges, small ? (W - pw) / 2 : panel + 10, 2, pw, small ? 132 : H - 29, 1.26);
        const y = small ? floor + 140 : floor;
        const grip = S.gripper(svg, small ? 148 : 6);
        grip.place(X(0), y - unit * 5 - 13, 6.8 * unit, small ? .7 : 1.1);
        line(svg, `M4 ${y}H${panel - 4}`);
        line(svg, `M${X(0)} ${y - unit * 5 - 28}V${y + 8}`, "ref");
        const box = cube(svg, unit * 5);
        el("circle", { r: 6.5, class: "knob" }, box);
        mid(svg, X(0), y + 24, "抓点", "s");
        const label = mid(svg, panel * .77, y + 24, "", "b");
        if (!small) mid(svg, panel + 10 + pw / 2, H - 6, "Isaac Sim · 三次仿真截图，取自图 5.4", "s");
        S.drag(box, {
          label: "开局后挪方块，向右挪得更远", at: () => [X(shifts[index]), y - unit * 2.5],
          move: x => change(api, x < X(3) ? 0 : x < X(6) ? 1 : 2),
          nudge: (dx, dy) => change(api, index + dx - dy)
        });
        return () => {
          const d = shifts[index];
          transform(box, X(d), y - unit * 2.5);
          set(box, { "aria-valuemin": 2, "aria-valuemax": 8, "aria-valuenow": d, "aria-valuetext": `${d} 厘米` });
          label.textContent = `偏 ${d} cm`;
          show(index);
          api.say([
            "挪开 <b>2 cm</b>，居然还抓起来了。再挪远一些，手能降到底吗？",
            "挪开 <b>4 cm</b>，手指压住方块，等到超时也没能合爪。再把方块往右挪。",
            "挪开 <b>8 cm</b>，手终于能降到底了。手指合拢，方块却留在了外面。"
          ][index] + (small ? " 上图为仿真截图。" : ""));
        };
      }
    });
  }

  function timeline() {
    let i = 4;
    const comments = [
      "控制器记下了抓放坐标。方块中心比桌面高半个边长。",
      "手已到达抓点上方。手动了，方块的位置还没有变。",
      "刚进入合爪阶段。哪怕方块正好在手指中间，现在也还不能说拿住了。",
      "这一圈方块已经离开桌面。记录里 30.9 厘米是这一刻的高度，整局最高是 31.0 厘米。",
      "方块已经贴近目标，可手指这时才要张开。松手后它会留在这里吗？",
      "手撤开后又观察了半秒，方块仍在目标附近。回到刚张爪那一刻，比较两次方块的位置。"
    ];
    const change = (api, j) => { i = clamp(j, 0, 5); api.update(); };
    S.mount("fig-5-2", {
      label: "手与方块的六个实测时刻", ask: "拖动时间线，把松手前后对在一起",
      controls: S.button("prev", "上一张") + S.button("next", "下一张") + S.button("start", "开局"),
      height: W => W < 520 ? 286 : 320,
      act(v, api) { change(api, v === "start" ? 0 : i + (v === "prev" ? -1 : 1)); },
      draw(svg, W, H, api) {
        const small = W < 520, w = small ? Math.min(324, W) : Math.min(W * .66, 448);
        const h = small ? 140 : 218;
        const show = frame(svg, shots, small ? (W - w) / 2 : 0, 5, w, h);
        const cx = small ? W / 2 : (w + W) / 2;
        const phase = mid(svg, cx, small ? 172 : 66, "", "b");
        const y = mid(svg, cx, small ? 197 : 114, "", "");
        const z = small ? y : mid(svg, cx, 144, "", "");
        const base = H - 43, X = step => 14 + (W - 28) * step / 577;
        line(svg, `M14 ${base}H${W - 14}`);
        const dots = M.frames.map(r => el("circle", { cx: X(r.step), cy: base, r: 4, fill: "var(--g4)" }, svg));
        text(svg, 0, base + 31, "开局", "s");
        text(svg, W, base + 31, "放稳", "s", "end");
        const selected = mid(svg, W / 2, base + 31, "", "n");
        const handle = el("g", {}, svg);
        el("circle", { r: 20, class: "hit" }, handle);
        el("circle", { r: 8, class: "knob" }, handle);
        const choose = x => {
          const distances = M.frames.map(r => Math.abs(x - X(r.step)));
          change(api, distances.indexOf(Math.min(...distances)));
        };
        el("rect", { x: 0, y: base - 15, width: W, height: 30, class: "hit" }, svg)
          .addEventListener("click", e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); choose(p.x); });
        svg.append(handle);
        S.drag(handle, {
          label: "截图时刻", at: () => [X(M.frames[i].step), base],
          move: choose, nudge: (dx, dy) => change(api, i + dx - dy)
        });
        return () => {
          const r = M.frames[i]; show(i);
          phase.textContent = `第 ${r.step} 圈　${r.phase}`;
          const a = `沿 y 轴 ${r.y / 10} cm`, b = `中心高度 ${r.z / 10} cm`;
          if (small) y.textContent = a + "　" + b;
          else { y.textContent = a; z.textContent = b; }
          selected.textContent = `${(r.step / 60).toFixed(3)} s`;
          dots.forEach((d, k) => set(d, { fill: k < i ? "var(--belief)" : "var(--g4)" }));
          transform(handle, X(r.step), base);
          set(handle, { "aria-valuemin": 0, "aria-valuemax": 577, "aria-valuenow": r.step, "aria-valuetext": phase.textContent });
          api.root.querySelector('[data-do="prev"]').disabled = i === 0;
          api.root.querySelector('[data-do="next"]').disabled = i === 5;
          api.say(comments[i]);
        };
      }
    });
  }

  function cycle() {
    let step = 0, shift = false;
    const labels = ["推进世界", "读回状态", "算新目标", "交给驱动", "下圈推进"];
    const calls = ["simulation_app.update()", "scenario.read_robot_state()", "controller.forward(…)", "scenario.apply_robot_state(…)", "simulation_app.update()"];
    S.mount("fig-5-3", {
      label: "把到达抓点上方的一圈拆开，可切换到偏移八厘米的运行", ask: "一步步走过第 201 圈，新指令从何时起才可能改变手的位置？",
      controls: S.options("pick", [[0, "原位"], [8, "挪 8 cm"]], 0, "开局摆法") +
        S.button("step", "下一步", true) + S.button("reset", "从头"),
      height: W => W < 510 ? 275 : 268,
      pick(v, _, api) { shift = !!+v; api.update(); },
      act(v, api) { step = v === "reset" ? 0 : (step + 1) % labels.length; api.update(); },
      draw(svg, W, H, api) {
        const small = W < 510, spacing = (W - 52) / 4;
        const unit = Math.min(10, (W - 8) / 27), cx = W / 2 - 4 * unit, base = 142;
        const grip = S.gripper(svg, 7);
        grip.place(cx, 68, unit * 7, .82);
        const item = cube(svg, unit * 5);
        line(svg, `M${cx - 6 * unit} ${base}H${cx + 14 * unit}`);
        line(svg, `M${cx} 73V${base + 5}`, "ref");
        mid(svg, cx, base + 22, "原抓点", "s");
        const pos = mid(svg, cx + 9 * unit, 70, "", "b");
        const badge = mid(svg, cx + 9 * unit, 35, "", "b");
        const prefix = mid(svg, W / 2, H - 4, "", "n");
        const X = i => 26 + spacing * i, y = H - 71;
        line(svg, `M26 ${y}H${W - 26}`, "hair");
        const dots = labels.map((name, i) => {
          const g = el("g", { class: "waypoint05", tabindex: 0, role: "button", "aria-label": name }, svg);
          transform(g, X(i), y);
          const point = el("circle", { r: 5 }, g);
          const caption = mid(g, 0, 28, small ? ["推进", "读回", "计算", "下发", "下圈"][i] : name);
          el("rect", { x: -22, y: -17, width: 44, height: 51, class: "hit" }, g);
          const select = () => { step = i; api.update(); };
          g.addEventListener("click", select);
          g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(); } });
          return () => {
            set(point, { fill: step === i ? "var(--cup)" : "var(--g3)", r: step === i ? 9 : 4 });
            set(g, { "aria-pressed": step === i });
            set(caption, { class: step === i ? "t b" : "t" });
          };
        });
        return () => {
          transform(item, cx + (shift ? 8 * unit : 0), base - unit * 2.5);
          badge.textContent = step === 4 ? "第 202 圈" : "第 201 圈";
          pos.textContent = shift ? "偏 8 cm" : "未偏移";
          prefix.textContent = calls[step];
          dots.forEach(f => f());
          api.root.querySelector('[data-do="step"]').textContent = step === 4 ? "重看这一圈" : "下一步";
          api.say([
            "第 201 圈先执行上圈留下的指令。方块的位置也会同步给规划场景，原来的抓点保留。",
            "读回的是关节和手的实测状态。手已经到达原抓点上方。" + (shift ? "这条反馈没有把方块的新位置交给它作抓点。" : "把方块挪开再看这条记录。"),
            "阶段从靠近切到下降。手仍朝原抓点去。",
            "下发关节位置和速度目标，随即将方块暂时移出规划避障。物理碰撞仍然生效，手要等下次推进才会动。",
            "新目标最早能在这一圈影响实测位置。手是否已经移动、移动多少，仍要读回这一圈的状态。"
          ][step] + " 画面只示意手和目标的相对位置。");
        };
      }
    });
  }

  function settle() {
    if (!insert(section(3)?.querySelector("details"), "before", "settle05")) return;
    let slip = 18;
    const change = (api, v) => { slip = clamp(Math.round(v), 1, 30); api.update(); };
    S.mount("settle05", {
      label: "六十次检查中插入一次速度超限", ask: "把超速的那一圈拖到第 30 圈，什么时候才能算放稳？",
      controls: S.button("toggle", "去掉超速") + S.button("last", "卡在第 30 圈") + S.button("reset", "复位"),
      height: W => W < 500 ? 206 : 221,
      act(v, api) { slip = v === "last" ? 30 : v === "reset" || !slip ? 18 : 0; api.update(); },
      draw(svg, W, H, api) {
        const X = t => 10 + (W - 20) * (t - 1) / 59, Y = streak => H - 35 - (H - 105) * streak / 30;
        text(svg, 0, 19, "假设只有一圈线速度超过 5 cm/s", "s");
        line(svg, `M10 ${Y(30)}H${W - 10}`, "ref");
        text(svg, W - 3, Y(30) - 9, "连续 30 圈", "s", "end");
        for (const t of [1, 10, 20, 30, 40, 50, 60]) mid(svg, X(t), H - 7, String(t), "s");
        const dots = Array.from({ length: 60 }, (_, i) => el("rect", { x: X(i + 1) - (W - 20) / 166, width: (W - 20) / 83 }, svg));
        const cursor = el("g", {}, svg);
        const goal = el("circle", { r: 5.5, fill: "var(--cup)", stroke: "var(--ink)" }, svg);
        line(cursor, `M0 -10V${Y(0) - 46}`, "ink");
        el("circle", { r: 21, class: "hit" }, cursor);
        el("circle", { r: 8, class: "knob" }, cursor);
        const count = text(svg, W - 4, 47, "", "b halo", "end");
        S.drag(cursor, {
          label: "速度超限的圈号", at: () => [X(slip), 47],
          move: x => change(api, 1 + (x - 10) * 59 / (W - 20)),
          nudge: (dx, dy) => change(api, slip + dx - dy)
        });
        return () => {
          const { samples, passed } = M.settling(slip);
          const after = passed - 30;
          samples.forEach(({ t, streak }, i) => {
            set(dots[i], { y: Y(streak), height: streak === null ? 2 : Y(0) + 2 - Y(streak),
              fill: streak === null ? "var(--g2)" : t > after ? "var(--cup)" : "var(--g4)" });
          });
          set(goal, { cx: X(passed), cy: Y(30) });
          set(cursor, { visibility: slip ? "visible" : "hidden", "aria-valuenow": slip || 1, "aria-valuemin": 1, "aria-valuemax": 30 });
          transform(cursor, X(slip || 1), 47);
          count.textContent = slip ? `第 ${slip} 圈归零` : "全程合格";
          api.root.querySelector('[data-do="toggle"]').textContent = slip ? "去掉超速" : "加一次超速";
          api.say((slip ? `前 ${slip - 1} 圈不再计入。第 ${slip + 1} 圈才重新起算，到<b>第 ${passed} 圈</b>放稳。` :
            "每圈都合格，<b>第 30 圈</b>就能过关。") + " 黄柱表示最后连续合格的圈数，通过后就不必再查。");
        };
      }
    });
  }

  function compare() {
    let reveal = 1;
    S.mount("fig-5-4", {
      label: "给六次运行逐次加上举起和放稳两条判据", ask: "先只查手，随后再加上对方块的两次检查",
      controls: S.options("cut", [[1, "只查手"], [2, "再查举起"], [3, "再查放稳"]], 0, "检查到哪一关"),
      height: W => Math.min(136, W * .22) + 281,
      pick(v, _, api) { reveal = +v; api.update(); },
      draw(svg, W, H, api) {
        const h = H - 281, w = Math.min((W - 8) / 3, h * 1.75);
        for (let i = 0; i < 3; i++) {
          const cx = W / 2 + (i - 1) * (w + 4);
          frame(svg, nudges, cx - w / 2, 2, w, h, W < 510 ? 1.7 : 1.3)(i);
          mid(svg, cx, h + 23, ["2 cm · 抬手", "4 cm · 卡住", "8 cm · 合爪"][i], "s");
        }
        const margin = W < 410 ? 75 : 124, gap = (W - margin) / 3;
        const X = i => margin + (i + .5) * gap;
        ["动作完成", "曾举起", "放稳"].forEach((v, i) => mid(svg, X(i), h + 61, v, "b"));
        const rows = M.trials.map((run, i) => {
          const y = h + 86 + i * 31;
          text(svg, 0, y + 4, run.name, "s");
          line(svg, `M0 ${y + 15}H${W}`, "hair");
          const gates = M.gates(run);
          const tests = gates.map((ok, k) => {
            const g = el("g", {}, svg); transform(g, X(k), y);
            if (ok === true) {
              el("circle", { r: 8, class: "cup-body" }, g);
              line(g, "M-3 -1L-1 2 4 -3", "tick05");
            } else if (ok === false) line(g, "M-5 -5L5 5M-5 5L5 -5", "ink");
            else line(g, "M-5 0H5", "edge");
            const cover = el("circle", { cx: X(k), cy: y, r: 3, fill: "var(--g2)" }, svg);
            return () => {
              set(g, { visibility: k < reveal ? "visible" : "hidden" });
              set(cover, { visibility: k < reveal ? "hidden" : "visible" });
            };
          });
          return () => { tests.forEach(f => f()); return gates.slice(0, reveal).every(Boolean); };
        });
        mid(svg, W / 2, H - 3, "✓ 通过　× 失败　— 没有进入　· 暂时不看", "s");
        return () => {
          const count = rows.map(f => f()).filter(Boolean).length;
          api.say(`这六条记录中，<b>${count} 条</b>${["满足手的条件。挪开 8 cm 的那局也在里面。", "还满足举起条件。只查到这里，松手后掉到地上的也能过关。", "通过全部三关。收紧水平容差的一局和原位那局，动作记录相同，判分不同。"][reveal - 1]}`);
        };
      }
    });
  }

  function pipeline() {
    if (!insert(section(5)?.querySelector("p"), "after", "queue05")) return;
    let old = [true, true, true];
    const stages = ["所用画面", "抓点", "驱动收到"];
    S.mount("queue05", {
      label: "把旧画面、旧目标、积压的指令分别换成最新的版本", cls: "pipe05",
      ask: "杯子向右挪了。把各处的旧记录依次换掉，手会跟着改向吗？",
      controls: stages.map((s, i) => S.button(String(i), s)).join("") + S.button("reset", "复位"),
      height: W => W < 440 ? 259 : 236,
      act(v, api) {
        if (v === "reset") old = [true, true, true];
        else old[+v] = !old[+v];
        api.update();
      },
      draw(svg, W, H, api) {
        const small = W < 440, span = W / 3, side = Math.min(46, span * .25);
        const X = (i, s) => span * (i + .5) + (s ? side : -side);
        const at = small ? 77 : 66, w = small ? 25 : 33;
        mid(svg, W / 2, 20, "假设第 1 秒移动，第 1.3 秒执行", "s");
        const views = stages.map((s, i) => {
          const cx = (i + .5) * span;
          mid(svg, cx, at - 18, s, "b");
          const floor = at + 87;
          line(svg, `M${cx - .44 * span} ${floor}h${.88 * span}`);
          const item = i === 1 ? S.ghost(svg) : S.cup(svg);
          const hand = i === 2 ? S.gripper(svg, at + 2) : null;
          const note = mid(svg, cx, floor + 26, "", "b");
          const ver = mid(svg, cx, floor + 51, "", "s");
          if (i === 0) {
            const r = .41 * span;
            line(svg, `M${cx - r} ${floor - 10}v-61h${2*r}v61`, "hair");
          }
          return value => {
            item.place(X(i, i === 2 ? 1 : value), floor, w);
            if (hand) hand.place(X(i, value), floor - 16, w + 4, small ? .58 : .76);
            note.textContent = i === 0 ? (value ? "1.1 秒" : "0.9 秒") : value ? "右侧" : "左侧";
            ver.textContent = i === 0 ? "拍摄时间" : old[i] ? (i === 1 ? "沿用旧抓点" : "积压的指令") : i === 1 ? "据画面重算" : "按现有抓点";
          };
        });
        return () => {
          const values = M.pipeline(old);
          views.forEach((f, i) => f(values[i]));
          const first = values.indexOf(0);
          const comments = [
            "最早断在取图。策略用的画面拍于杯子移动之前，即使每次都重新算目标，也只能得到左侧。",
            "新画面已经拍到右侧，抓点却沿用旧值。要查的是哪些事件能触发重算。",
            "抓点已经移到右侧，驱动收到的仍是积压的旧指令。给相机提速也搬不走这条指令。",
            "取到新画面、据此更新抓点、发出新指令，三处都已接通。手能不能真正到达右侧，还需要跟踪记录。"
          ];
          api.say(comments[first < 0 ? 3 : first]);
          old.forEach((v, i) => {
            const b = api.root.querySelector(`[data-do="${i}"]`);
            b.textContent = (v ? ["换新画面", "重算抓点", "取新指令"] : ["用旧画面", "沿用抓点", "取旧指令"])[i];
          });
        };
      }
    });
  }

  opening(); timeline(); cycle(); settle(); compare(); pipeline();
})();
