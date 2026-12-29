(() => {
  const S = window.Stage, M = window.PositionSweep, holder = document.getElementById("experiment-data");
  if (!S || !M || !holder || !document.getElementById("fig-6-2")) return;
  const [grid, a, b, , longA, longB] = JSON.parse(holder.textContent);
  const { el, set, text, clamp } = S;
  const mid = (p, x, y, s, cls = "") => text(p, x, y, s, cls, "middle");
  const line = (p, d, cls = "edge") => el("path", { d, class: cls }, p);
  const place = (p, x, y) => set(p, { transform: `translate(${x} ${y})` });
  const insert = (ref, where, id) => {
    if (!ref) return false;
    const slot = document.createElement("div"); slot.id = id; ref[where](slot); return true;
  };
  function result(parent, row, x, y, r) {
    const g = el("g", {}, parent); place(g, x, y);
    if (M.passed(row)) {
      el("circle", { r, fill: "var(--cup)", stroke: "var(--cup-shade)" }, g);
    } else {
      if (row.phase !== "APPROACH_PICK") el("circle", { r: r * 1.7, class: "edge" }, g);
      line(g, `M${-r} ${-r}L${r} ${r}M${-r} ${r}L${r} ${-r}`, "ink");
    }
    return g;
  }
  const pct = p => p === null ? "—" : `${+(p * 100).toFixed(1)}%`;
  const score = s => s.n ? `${s.k} / ${s.n}` : "没有样本";

  function opening() {
    if (!insert(document.querySelector(".opening"), "prepend", "groups06")) return;
    let block = 0;
    S.mount("groups06", {
      label: "两批各 50 局，可以按顺序每十局分开看", ask: "一个方块代表一局。每次只看十局，会报出多少？",
      controls: S.options("part", [[0, "全部"], [1, "第 1 排"], [2, "2"], [3, "3"], [4, "4"], [5, "5"]], 0, "取哪些记录"),
      height: W => W < 510 ? 186 : 248,
      pick(v, _, api) { block = +v; api.update(); },
      draw(svg, W, H, api) {
        const small = W < 510, cell = Math.min((W - 18) / 21, small ? 17 : 26);
        const cubes = [a, b].map((rows, group) => {
          const cx = W / 2 + (group ? 1 : -1) * 5.4 * cell;
          const label = mid(svg, cx, 31, "", "big");
          const value = mid(svg, cx, 56, "", "n");
          const cells = rows.map((r, i) => {
            const x = cx + (i % 10 - 4.5) * cell, y = 76 + Math.floor(i / 10) * cell;
            return el("rect", { x: x - cell * .35, y, width: cell * .7, height: cell * .7, rx: 1, class: M.passed(r) ? "cup-body" : "blank06" }, svg);
          });
          return () => {
            cells.forEach((c, i) => set(c, { opacity: !block || Math.floor(i / 10) === block - 1 ? 1 : .13 }));
            const s = M.stats(block ? rows.slice((block - 1) * 10, block * 10) : rows);
            label.textContent = `${group ? "B" : "A"}　${pct(s.p)}`;
            value.textContent = score(s); return s;
          };
        });
        for (let i = 0; i < 5; i++) {
          const pick = el("rect", { x: 0, y: 76 + (i - .15) * cell, width: W, height: cell, class: "hit row06" }, svg);
          pick.addEventListener("click", () => { block = block === i + 1 ? 0 : i + 1; S.pick(api.root, "part", block); api.update(); });
        }
        mid(svg, W / 2, H - 6, "实心成功　空心失败　各自按抽样顺序排", "s");
        return () => {
          const [u, v] = cubes.map(draw => draw());
          api.say(block ? `第 ${block} 排，A 成了 <b>${u.k} 局</b>，B 成了 <b>${v.k} 局</b>。两列各抽各的位置，排在同一格的两局，方块摆放的位置也不同。` :
            "两批各试了 50 局，A 比 B 多成了 <b>23 局</b>。点任意一排，只查那十局。");
        };
      }
    });
  }

  function variation() {
    let camera = false, mode = "shade";
    const edits = [
      ["shift", "挪位置", "方块移到右侧", "新位置写进初始抓点", "画面里的方块换了位置", "两种系统都要重新够到方块。只给脚本精确坐标，还测不到从画面定位这一段。"],
      ["shade", "遮镜头", "方块没有移动", "初始抓点不变", "画面里看不见方块", "只改镜头。脚本还有精确坐标和关节反馈，成绩不变不能证明它会看。"],
      ["mass", "加重量", "同形状，质量增加", "初始抓点不变", "外观仍然一样", "两种输入都可能给出原抓点。要看抬手时有没有滑落，得查手指能提供的力。"],
      ["task", "换任务", "改为杯口朝下", "原程序没有文字入口", "画面不传达新要求", "即使杯子到了目的地，还得查杯口朝向。要测理解指令，必须把新要求交给决策。"],
      ["tool", "换夹爪", "手指换长了", "抓点相对手腕改变", "杯子本身没变", "手腕到指尖的偏移、碰撞范围和驱动都要重新核对，旧的动作未必还能用。"]
    ];
    S.mount("fig-6-2", {
      label: "给按坐标抓取和靠相机定位的两种系统改变条件", ask: "镜头被挡住，哪个程序还知道杯子在哪？",
      controls: S.options("in", [["truth", "给坐标"], ["camera", "靠相机"]], 0, "物体位置从哪来") +
        S.options("edit", edits.map(r => r.slice(0, 2)), 1, "改变什么"),
      height: W => W < 500 ? 226 : 247,
      pick(v, group, api) { if (group === "in") camera = v === "camera"; else mode = v; api.update(); },
      draw(svg, W, H, api) {
        const k = clamp((W - 30) / 500, .6, 1), gap = .5 * W, cx = W / 4, floor = H - 39;
        mid(svg, cx, 21, "实际场景", "b");
        const source = mid(svg, cx + gap, 21, "", "b");
        const cup = S.cup(svg), estimate = S.ghost(svg), grip = S.gripper(svg, 39);
        const lens = S.camera(svg, { x: cx - 85 * k, y: 83, s: k, angle: 34 });
        const error = mid(svg, cx + gap, floor - 20, "？", "big");
        const blind = el("rect", { x: cx - 53 * k, y: 70, width: 9, height: 60, rx: 3, fill: "var(--g4)" }, svg);
        const plus = mid(svg, cx, floor - 19, "＋", "b");
        line(svg, `M8 ${floor}H${gap - 8}M${gap + 8} ${floor}H${W - 8}`);
        const name = mid(svg, cx, H - 12, "", "s"), info = mid(svg, cx + gap, H - 12, "", "s");
        return () => {
          const edit = edits.find(r => r[0] === mode), shift = mode === "shift" ? k * 44 : 0;
          const hidden = camera && mode === "shade";
          cup.place(cx + shift, floor, k * 51);
          estimate.place(cx + gap + shift, floor, k * 51);
          grip.place(cx + shift, floor - 66 * k, k * 70, mode === "tool" ? k * 1.38 : k);
          set(lens.node, { opacity: camera ? 1 : .35 });
          set(blind, { visibility: mode === "shade" ? "visible" : "hidden" });
          set(plus, { visibility: mode === "mass" ? "visible" : "hidden" });
          set(estimate.node, { visibility: hidden ? "hidden" : "visible" });
          set(error, { visibility: hidden ? "visible" : "hidden" });
          source.textContent = camera ? "只用这一帧定位" : "已知开局坐标";
          name.textContent = edit[2]; info.textContent = edit[camera ? 4 : 3];
          api.say((hidden ? "镜头里的杯子被挡住，单凭这一帧没法定位。该换视角，或查有没有更早的观测。" : edit[5]) +
            " 这里演示输入差别，不预测成败。");
        };
      }
    });
  }

  // 俯视共用同一把米尺，底座居中在下，向前为 +x，向左为 +y。
  function tabletop(svg, W, H, extra = 0) {
    const scale = Math.min((W - 62) / 1.02, H - 67 - extra);
    const cx = W / 2 + 16, floor = 24 + scale * .92;
    const X = y => cx - y * scale, Y = x => floor - x * scale;
    for (const x of [.25, .45, .65, .85]) {
      const y = Y(x); line(svg, `M${X(.45)} ${y}H${X(-.45)}`, "hair");
      text(svg, X(.45) - 18, y + 4, x.toFixed(2), "s", "end");
    }
    for (const y of [.45, 0, -.45]) mid(svg, X(y), 16, y ? (y > 0 ? "+0.45" : "−0.45") : "← y　0 m", "s");
    el("circle", { cx, cy: floor, r: 9, fill: "var(--g5)" }, svg);
    el("path", { d: `M${cx - 4} ${floor}l4 -6 4 6Z`, fill: "var(--paper)" }, svg);
    mid(svg, cx, floor + 29, "底座　向前 +x", "s");
    el("rect", { x: X(.35) - 5, y: Y(.45) - 5, width: 10, height: 10, class: "ref" }, svg);
    return { cx, floor, scale, X, Y };
  }

  function pilot() {
    let idx = grid.findIndex(r => r.x === .45 && r.y === .45);
    S.mount("fig-6-3", {
      label: "选择实测网格上的一个点，看对称位置有没有成功", ask: "把圆环拖到一个位置，再换到离底座一样远的另一侧",
      controls: S.button("mirror", "换到另一侧", true) + S.button("near", "正前方最近") + S.button("reset", "复位"),
      height: W => Math.min(467, W + 57),
      act(v, api) {
        idx = v === "mirror" ? Math.floor(idx / 7) * 7 + 6 - idx % 7 : v === "near" ? 3 : 20;
        api.update();
      },
      draw(svg, W, H, api) {
        const { X, Y, cx, floor, scale } = tabletop(svg, W, H, 26);
        const select = (i, j) => { idx = clamp(Math.round(i), 0, 6) * 7 + clamp(Math.round(j), 0, 6); api.update(); };
        const trace = line(svg, "", "ref");
        const points = el("g", {}, svg);
        grid.forEach((r, i) => {
          const x = X(r.y), y = Y(r.x);
          result(points, r, x, y, clamp(scale * .018, 4, 7));
          const hit = el("rect", { x: x - .07 * scale, y: y - .048 * scale, width: .14 * scale, height: .096 * scale, class: "hit row06" }, points);
          hit.addEventListener("click", () => { idx = i; api.update(); });
        });
        const circle = el("g", {}, svg);
        el("circle", { r: 14, class: "target06" }, circle);
        el("circle", { r: 17, class: "hit" }, circle);
        S.drag(circle, {
          label: "网格位置，上下改变前后，左右改变横向", at: () => [X(grid[idx].y), Y(grid[idx].x)],
          move: (x, y) => select(((floor - y) / scale - .25) / .10, ((cx - x) / scale + .45) / .15),
          nudge: (dx, dy) => select(Math.floor(idx / 7) - dy, idx % 7 - dx)
        });
        mid(svg, W / 2, H - 4, "外圈浅灰为后续超时　虚线框是放置目标", "s");
        return () => {
          const r = grid[idx], x = X(r.y), y = Y(r.x), d = Math.hypot(r.x, r.y);
          place(circle, x, y); set(trace, { d: `M${cx} ${floor}L${x} ${y}` });
          const status = M.passed(r) ? "成功" : ({ APPROACH_PICK: "在靠近时超时", GRASP: "在合爪时超时", LIFT: "在抬手时超时" })[r.phase];
          const desc = `(${r.x.toFixed(2)}, ${r.y.toFixed(2)}) 米，距底座 ${d.toFixed(2)} 米，${status}`;
          const other = grid[Math.floor(idx / 7) * 7 + 6 - idx % 7];
          const mirror = r.y === 0 ? "正前方的点没有另一侧，移开一格试试。" :
            M.passed(r) !== M.passed(other) ? "对面那个点离底座一样远，成败却相反。" : "对面那个点的成败相同。";
          set(circle, { "aria-valuemin": 0, "aria-valuemax": 48, "aria-valuenow": idx, "aria-valuetext": desc });
          api.say(`<b>${desc}</b>。${mirror}`);
        };
      }
    });
  }

  function samples() {
    let group = "B", box = { ...M.A };
    S.mount("fig-6-4", {
      label: "把宽 50、深 20 厘米的抽样框放进 B，分别数框内和框外的记录",
      ask: "把小框放回 B 那一批里，再把它移到桌子远端",
      controls: S.options("source", [["A", "A 的 50 局"], ["B", "B 的 50 局"]], 1, "原始记录") +
        S.button("far", "移到远端") + S.button("reset", "回到 A 的范围"),
      height: W => Math.min(463, W + 100),
      act(v, api) { box = { ...M.A, x: v === "far" ? .65 : .50 }; api.update(); },
      pick(v, _, api) { group = v; api.update(); },
      draw(svg, W, H, api) {
        const { X, Y, cx, floor, scale } = tabletop(svg, W, H, 76);
        const rect = (p, box, cls) => el("rect", {
          x: X(box.y + box.w / 2), y: Y(box.x + box.h / 2),
          width: box.w * scale, height: box.h * scale, class: cls
        }, p);
        const bg = rect(svg, M.B, "ref");
        const shade = rect(svg, M.A, "wash06");
        const dots = [a, b].map(rows => rows.map(r =>
          result(svg, r, X(r.y), Y(r.x), clamp(scale * .012, 3, 5))));
        const handle = el("g", {}, svg);
        el("rect", { x: -box.w * scale / 2, y: -box.h * scale / 2,
          width: box.w * scale, height: box.h * scale, stroke: "var(--ink)", "stroke-width": 1.7, fill: "transparent" }, handle);
        el("circle", { cx: 0, cy: -box.h * scale / 2, r: 7, class: "knob" }, handle);
        const move = (x, y) => {
          box.x = clamp(Math.round(x * 100), 35, 65) / 100;
          box.y = clamp(Math.round(y * 100), -20, 20) / 100;
          api.update();
        };
        S.drag(handle, {
          label: "小框中心，方向键每次平移 1 厘米", at: () => [X(box.y), Y(box.x)],
          move: (x, y) => move((floor - y) / scale, (cx - x) / scale),
          nudge: (dx, dy) => move(box.x - dy / 100, box.y - dx / 100)
        });
        const label = mid(svg, W / 2, H - 37, "", "s"), numbers = mid(svg, W / 2, H - 7, "", "b");
        return () => {
          const isA = group === "A", current = isA ? a : b, sample = isA ? M.A : M.B;
          const { inside, outside } = M.split(current, box), focus = M.stats(inside), rest = M.stats(outside);
          place(handle, X(box.y), Y(box.x)); set(shade, { x: X(box.y + box.w / 2), y: Y(box.x + box.h / 2) });
          set(bg, { x: X(sample.w / 2), y: Y(.50 + sample.h / 2),
            width: sample.w * scale, height: sample.h * scale });
          dots.forEach((all, i) => all.forEach((dot, j) => set(dot, {
            visibility: i === Number(!isA) ? "visible" : "hidden",
            opacity: M.contains(box, current[j]) ? 1 : .36
          })));
          const desc = `框心 (${box.x.toFixed(2)}, ${box.y.toFixed(2)}) 米`;
          label.textContent = `${group} 的原始点　${desc}`;
          numbers.textContent = `框内 ${score(focus)}　框外 ${score(rest)}`;
          set(handle, { "aria-valuemin": 35, "aria-valuemax": 65, "aria-valuenow": Math.round(100 * box.x), "aria-valuetext": desc });
          const origin = box.x === .5 && box.y === 0;
          if (!focus.n) api.say("框内没有这批记录。没有测过的位置算不出成功率，也不能说这些位置全都失败。");
          else if (origin && isA) api.say("A 的 50 个位置全在小框里，有 <b>45</b> 个成功。换到 B，小框里的点还是这 50 个吗？");
          else if (origin) api.say("B 这批点里，落在 A 范围的 <b>11</b> 局成了 <b>10</b> 局，其余 39 局只成了 12 局。移动框只筛记录。");
          else api.say(`框内 ${focus.n} 局，测得 <b>${pct(focus.p)}</b>。移动的是筛选框，${group} 的总成绩仍为 ${pct(M.stats(current).p)}。另抽一批才能检验新范围。`);
        };
      }
    });
  }

  function intervals() {
    const anchor = document.querySelector('.sec h3[id^="41-"] + p');
    if (!insert(anchor, "after", "interval06")) return;
    let n = 5, group = "A";
    S.mount("interval06", {
      label: "选择前几局，观察成功率和 Wilson 双侧区间",
      ask: "五局全胜，区间有多宽？把计数拖到第 50 局",
      controls: S.options("trial", [["A", "A"], ["B", "B"], ["all", "假设全胜"]], 0, "按哪批成绩估计") +
        S.button("all", "看满 50 局") + S.button("reset", "复位"),
      height: () => 212,
      pick(v, _, api) { group = v; api.update(); },
      act(v, api) { if (v === "reset") { n = 5; group = "A"; S.pick(api.root, "trial", group); } else n = 50; api.update(); },
      draw(svg, W, H, api) {
        const X = p => 22 + (W - 44) * p, N = j => X((j - 1) / 49);
        const note = mid(svg, W / 2, 22, "", "b");
        line(svg, `M${X(0)} 66H${X(1)}`);
        const band = el("line", { y1: 66, y2: 66, class: "band06" }, svg);
        const mark = el("circle", { cy: 66, r: 6, fill: "var(--ink)" }, svg);
        line(svg, `M${X(.80)} 39V84`, "ref");
        for (const p of [0, .5, .8, 1]) mid(svg, X(p), 103, pct(p), p === .8 ? "b" : "s");
        const cells = Array.from({ length: 50 }, (_, i) => el("circle", { cx: N(i + 1), cy: 142, r: clamp(W / 137, 1.8, 4) }, svg));
        line(svg, `M${N(1)} 170H${N(50)}`);
        const handle = el("g", {}, svg);
        line(handle, "M0 0V-35", "ink");
        el("circle", { r: 20, class: "hit" }, handle); el("circle", { r: 8, class: "knob" }, handle);
        const progress = mid(svg, W / 2, 204, "", "b");
        text(svg, 12, 204, "1", "s"); text(svg, W - 12, 204, "50", "s", "end");
        const change = j => { n = clamp(Math.round(j), 1, 50); api.update(); };
        S.drag(handle, { label: "采用前几局", at: () => [N(n), 170],
          move: x => change(1 + 49 * (x - 22) / (W - 44)), nudge: (dx, dy) => change(n + dx - dy) });
        return () => {
          const rows = group === "A" ? a : b;
          const k = group === "all" ? n : M.stats(rows.slice(0, n)).k;
          const [lo, hi] = M.interval(k, n);
          note.textContent = `${group === "all" ? "假设全胜" : group}　95% 区间　${pct(lo)} – ${pct(hi)}`;
          set(band, { x1: X(lo), x2: X(hi) }); set(mark, { cx: X(k / n) });
          cells.forEach((dot, i) => set(dot, { fill: i >= n ? "var(--g2)" : group === "all" || M.passed(rows[i]) ? "var(--cup)" : "var(--ink)" }));
          progress.textContent = `前 ${n} 局成功 ${k} 局`;
          place(handle, N(n), 170);
          set(handle, { "aria-valuemin": 1, "aria-valuemax": 50, "aria-valuenow": n, "aria-valuetext": progress.textContent });
          const judgement = lo >= .8 ? "下界已达到八成。" : hi < .8 ? "连区间上端也低于八成。" : "下界还没到八成。";
          api.say(`${group === "all" ? "这是全胜假设。" : ""}黑点是成功率 <b>${pct(k / n)}</b>，黄色横线是区间。${judgement} 提前翻看只为理解抽样，正式结论按事先约定的局数。`);
        };
      }
    });
  }

  function deadlines() {
    const anchor = document.querySelector('.sec h2[id^="5-"] + p + p');
    if (!insert(anchor, "after", "late06")) return;
    const pairs = [...M.pairs(a, longA), ...M.pairs(b, longB)];
    const saved = pairs.findIndex(({ late }) => M.passed(late));
    let extended = false, i = saved;
    S.mount("late06", {
      label: "在三十三个超时开局上比较原时限和三倍时限",
      ask: "把等候时间拉长三倍。挑一局，核对原始编号和重测编号",
      controls: S.options("limit", [["5", "原时限"], ["15", "三倍时限"]], 0, "各阶段时限") +
        S.button("previous", "上一局") + S.button("next", "下一局") + S.button("special", "找回那一局"),
      height: W => W < 470 ? 242 : 227,
      pick(v, _, api) { extended = v === "15"; api.update(); },
      act(v, api) { i = v === "special" ? saved : (i + (v === "previous" ? -1 : 1) + pairs.length) % pairs.length; api.update(); },
      draw(svg, W, H, api) {
        const small = W < 470, cols = small ? 7 : 14, step = Math.min((W - 40) / cols, 42);
        const x0 = (W - (cols - 1) * step) / 2 + 12;
        const heading = mid(svg, W / 2, 18, "", "b");
        text(svg, 3, 56, "A", "b"); text(svg, 3, 95, "B", "b");
        const nodes = pairs.map(({ early, late }, idx) => {
          const g = el("g", {}, svg);
          const j = idx - longA.length;
          place(g, x0 + (j < 0 ? idx : j % cols) * step, j < 0 ? 51 : 90 + Math.floor(j / cols) * 30);
          const old = result(g, early, 0, 0, 5), fresh = result(g, late, 0, 0, 5);
          const ring = el("circle", { r: 12, class: "target06" }, g);
          const hit = el("circle", { r: 14, class: "hit row06" }, g);
          hit.addEventListener("click", () => { i = idx; api.update(); });
          return () => {
            set(old, { visibility: extended ? "hidden" : "visible" });
            set(fresh, { visibility: extended ? "visible" : "hidden" });
            set(ring, { visibility: idx === i ? "visible" : "hidden" });
          };
        });
        const note = mid(svg, W / 2, H - 9, "", "n");
        return () => {
          nodes.forEach(f => f()); const { early, late } = pairs[i];
          const who = i < longA.length ? "A" : "B";
          const count = pairs.filter(r => M.passed(extended ? r.late : r.early)).length;
          heading.textContent = `靠近上限 ${extended ? 15 : 5} 秒　成功 ${count} / ${pairs.length}`;
          note.textContent = `${who} (${early.x.toFixed(3)}, ${early.y.toFixed(3)}) m`;
          const id = `原表 ${who} 的第 ${early.index} 号，重测表第 ${late.index} 号。`;
          api.say(id + (!extended ? "原来 5 秒没能靠近。把所有阶段的时限都改成三倍再比。" :
            M.passed(late) ? "这一处在 <b>5.47 秒</b>通过靠近阶段，随后放稳。其余位置呢？" : "这处等了 15 秒仍未靠近。光凭两次超时，看不出中间有没有动过。"));
        };
      }
    });
  }


  function matching() {
    const sheet = document.querySelector("#fig-6-5 img");
    if (!sheet) return;
    let task = 1, layer = 1;
    const variants = [[1, "原始仿真"], [2, "加背景"], [3, "再配纹理"]];
    S.mount("fig-6-5", {
      label: "保持真机图固定，比较同一任务的三个仿真版本",
      ask: "换掉仿真的背景和纹理。哪项差别还没法从照片里查？",
      controls: S.options("task", [[0, "罐子"], [1, "抽屉"], [2, "方块"]], 1, "任务") +
        S.options("layer", variants, 0, "仿真画面"),
      height: W => Math.min(300, (W - 8) / 2) * .8 + 38,
      pick(v, group, api) { if (group === "task") task = +v; else layer = +v; api.update(); },
      draw(svg, W, H, api) {
        const w = (H - 38) / .8;
        const frames = [0, 1].map(j => {
          const x = W / 2 + (j ? 4 : -w - 4);
          const view = el("svg", { x, y: 32, width: w, height: w * .8, overflow: "hidden" }, svg);
          el("image", { href: sheet.src, width: 1224, height: 790 }, view);
          const label = mid(svg, x + w / 2, 20, "", "b");
          return () => {
            set(view, { viewBox: `${6 + (j ? layer : 0) * 306} ${52 + task * 246} 300 240` });
            label.textContent = j ? ["", "原始仿真", "真实背景合成", "背景和纹理匹配"][layer] : "真机";
          };
        });
        return () => {
          frames.forEach(f => f());
          api.say(["", "比较背景边缘和机械臂的颜色。", "仿真中可以动的部分还在，周围换成了真实背景。", "再调纹理，外观更接近了。"][layer] +
            ["罐壁的摩擦够不够，两张图都看不出来。", "滑轨阻力和把手能否勾住，还得拉一次才知道。", "这些静止画面没告诉我们方块有多重。"][task]);
        };
      }
    });
  }

  opening(); variation(); pilot(); samples(); intervals(); deadlines(); matching();
})();
