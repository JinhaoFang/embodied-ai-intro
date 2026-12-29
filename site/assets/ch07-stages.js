(() => {
  const S = window.Stage, M = window.Courier, holder = document.getElementById("experiment-data");
  if (!S || !M || !holder || !document.getElementById("fig-7-2")) return;
  const [matrix, raw, curves, extra, events] = JSON.parse(holder.textContent);
  if (!raw || !curves || !extra || !events) return;
  const runs = M.indexRows(raw), groups = [...matrix, ...extra];
  const { el, set, text, clamp } = S;
  const mid = (p, x, y, s, cls = "") => text(p, x, y, s, cls, "middle");
  const line = (p, d, cls = "edge") => el("path", { d, class: cls }, p);
  const place = (p, x, y) => set(p, { transform: `translate(${x} ${y})` });
  const show = (node, on) => set(node, { visibility: on ? "visible" : "hidden" });
  const cases = selected => S.options("scene", M.cases.map((s, i) => [i, s]), selected, "开局以后改变什么");
  const insert = (ref, where, id) => {
    if (!ref) return false;
    const slot = document.createElement("div"); slot.id = id; ref[where](slot); return true;
  };
  const body = n => document.querySelector(`.sec h2[id^="${n}-"]`)?.closest(".sec");
  const asSeconds = r => (r.step / 10).toFixed(1);
  function selector(api, selected, onSelect) {
    const host = api.root.querySelector(".st-extra"), label = document.createElement("label");
    const input = document.createElement("select");
    M.labels.forEach((s, i) => input.add(new Option(s, i)));
    input.value = selected; input.addEventListener("change", () => onSelect(+input.value));
    label.append("用哪套办法　", input); host.append(label); return input;
  }
  function overhead(svg, W, H, opening) {
    const scale = Math.min((W - 20) / 10, (H - 38) / 6);
    const w = 10 * scale, h = 6 * scale;
    const zoom = opening && W >= 685;
    const L = zoom ? (W - w - 252) / 2 : (W - w) / 2, T = 13;
    const X = mm => L + mm * scale / 1000, Y = mm => T + h - mm * scale / 1000;
    const floor = el("g", {}, svg);
    const marks = [];
    for (let x = 0; x <= 10; x++) for (let y = 0; y <= 6; y++) marks.push(`M${X(x*1000)} ${Y(y*1000)}h0`);
    el("path", { d: marks.join(""), class: "floor07" }, floor);
    // 杯垫上的圆也是成功判据所用的 30 cm 容差。
    const goal = el("g", {}, svg);
    place(goal, X(1500), Y(5000));
    el("circle", { r: scale * .30, class: "ref" }, goal);
    mid(svg, X(1500), Y(5000) - scale * .30 - 8, "杯垫", "b halo");
    mid(svg, X(1000), Y(1000) + 28, "出发", "s halo");
    const trail = line(svg, "", "trail07");
    const chairs = ["a", "b", "d"].map(id => {
      const chair = el("g", {}, svg), r = scale * .45;
      el("circle", { r, class: "chair07" }, chair);
      el("path", { d: `M${-.5*r} ${-.36*r}h${r}v${.92*r}M${-.5*r} ${.56*r}v${-.92*r} M${-.5*r} ${.2*r}h${r}`, class: "leg07" }, chair);
      return r => place(chair, X(r[id + "x"]), Y(r[id + "y"]));
    });
    const belief = S.cloud(svg, { n: 53, size: 2.7 });
    const bot = el("g", {}, svg), r = .30 * scale;
    el("circle", { r, class: "bot07" }, bot);
    el("circle", { r: r * .52, fill: "var(--g4)" }, bot);
    for (const sign of [-1, 1]) el("rect", { x: sign * r * .86 - r * .17, y: -r * .53, width: r * .34, height: r * 1.06, rx: 1.8, fill: "var(--ink)" }, bot);
    line(bot, `M${-r*.27} 0L0 ${-r*.33}L${r*.27} 0`, "face07");
    const hand = line(svg, "", "arm07");
    const cup = S.cup(svg), size = Math.max(15, .47 * scale);
    // 同一趟车第一次伸手的局部放大。半径和实际距离按同比例，不混用剩余路程。
    const closeUp = (() => {
      if (!zoom) return () => {};
      const cx = L + w + 140, y = 132, ratio = 1.9;
      mid(svg, cx, 22, "第一次伸手 · 局部放大", "b");
      el("circle", { cx, cy: y, r: 45 * ratio, class: "ref" }, svg);
      el("circle", { cx, cy: y, r: 9, class: "bot07" }, svg);
      const arm = line(svg, "", "arm07"), item = S.cup(svg);
      const note = mid(svg, cx, y + 118, "", "b");
      mid(svg, cx, y + 68, "能伸 45 cm", "s halo");
      return run => {
        const f = run.grasps[0], d = M.aim(f), x = cx + (f.cx - f.x) * ratio / 10, z = y - (f.cy - f.y) * ratio / 10;
        const toward = Math.min(1, 45 / d.guessed);
        set(arm, { d: `M${cx} ${y}L${cx + toward * (f.ex - f.x)*ratio/10} ${y - toward * (f.ey - f.y)*ratio/10}` });
        item.place(x, z + 9, 19);
        note.textContent = `杯心距车 ${d.reach.toFixed(1)} cm`;
      };
    })();
    const notice = mid(svg, L + w / 2, H - 4, "", "b");
    el("circle", { cx: X(1000), cy: Y(1000), r: 3.2, fill: "var(--g3)" }, floor);
    return (run, time, scene, finished) => {
      const p = M.sample(run, time);
      const x = X(p.x), y = Y(p.y), last = run.last;
      const reach = p.phase === 1;
      const held = p.cx === p.x && p.cy === p.y;
      chairs.forEach(draw => draw(p)); closeUp(run);
      const next = run.frames[p.i + 1], prev = run.frames[p.i - 1] || p;
      const target = next?.phase === p.phase ? next : p;
      const angle = (Math.atan2(-(target.y - prev.y), target.x - prev.x) * 180 / Math.PI + 90);
      set(bot, { transform: `translate(${x} ${y}) rotate(${angle})` });
      set(trail, { d: `M${X(1000)} ${Y(1000)}` + run.frames.slice(0, p.i + 1).map(q => `L${X(q.x)} ${Y(q.y)}`).join("") + `L${x} ${y}` });
      cup.place(X(p.cx), Y(p.cy) + size * .48, size);
      const attempts = run.grasps.filter(g => g.step <= time);
      const grasp = attempts.at(-1), count = attempts.length;
      const estimate = reach ? grasp : p;
      // 伸手目标固定在抓取开始时。估计散点只在接近和抓取时画。
      show(belief.node, !opening && p.phase < 2 && !finished && estimate.sigma > 0);
      if (!opening && p.phase < 2 && estimate.sigma > 0) {
        belief.set(X(estimate.ex), Y(estimate.ey), Math.min(28, Math.max(4, estimate.sigma * scale / 1000)));
      }
      if (reach) {
        const tx = X(grasp.ex), ty = Y(grasp.ey);
        const d = Math.hypot(tx - x, ty - y) || 1, k = Math.min(.45 * scale / d, 1);
        set(hand, { d: `M${x} ${y}L${x + (tx - x)*k} ${y + (ty - y)*k}` });
      }
      show(hand, reach);
      const state = p.phase === 0 ? (count ? "重新靠近" : "去厨房") : reach ? `第 ${count} 次伸手` :
        p.phase === 3 ? "走完步骤" : held ? "带着杯子往回走" : "空手往回走";
      notice.textContent = `${(time/10).toFixed(1)} 秒　${finished ? M.outcomes[last.outcome] : state}`;
      const info = {
        0: "杯子停在杯垫范围内。第一次伸手时，车停在哪里？",
        1: "车撞上椅子，任务提前结束。比较椅子的位置和车实际走过的路。",
        2: "时间用完，杯子没有送到。查它从哪一步开始反复尝试。",
        3: "车到杯垫前松开了手，杯子仍在厨房。把时间拖回伸手的那一刻。",
        4: "车做完了全部步骤，松手时杯子却在杯垫范围外。"
      }[last.outcome];
      if (finished) return info;
      if (reach) {
        const d = M.aim(grasp);
        if (d.reach > 45) return `这次伸手时车离杯子 <b>${d.reach.toFixed(1)} 厘米</b>，手只能伸 45 厘米。`;
        if (d.miss > 6) return `车够得着杯子，瞄准的位置却偏了 <b>${d.miss.toFixed(1)} 厘米</b>，超过 6 厘米容差。`;
        return "距离和瞄准都合格。能不能拿住，还要等这一秒的抓取结束。";
      }
      if (p.phase === 2) return held ? "这一次，杯子和车一起走了。" : "它已经在往回走，杯子却停在原地。";
      if (scene === 1 && time >= 60) return "第 6 秒，椅子已经移到路上。车是否还沿着原来的方向走？";
      if (scene === 2 && time >= 130) return "第 13 秒杯子换了位置。看估计的位置什么时候才能跟上。";
      return opening ? "车要去右上角的厨房拿杯子，再送往左上角的杯垫。" :
        "黄杯子是真的，散点是车估计的位置。轨迹画的是车已经走过的路。";
    };
  }

  function replay(opening) {
    const id = opening ? "delivery07" : "fig-7-2";
    if (opening && !insert(document.querySelector(".opening"), "prepend", id)) return;
    let mode = opening ? 4 : 0, scene = 0, playing = false, clock = 0, time = Infinity;
    let slider, select, play;
    const run = () => runs[mode * 3 + scene];
    const end = () => run().last.step;
    const stop = () => { playing = false; cancelAnimationFrame(clock); };
    const update = (api, t) => {
      stop(); time = clamp(t, 0, end()); api.update();
    };
    const replay = api => {
      if (playing) { stop(); api.update(); return; }
      if (S.reduce) return update(api, end());
      if (time >= end()) time = 0;
      playing = true;
      let last = performance.now();
      const tick = now => {
        if (!playing) return;
        time = Math.min(end(), time + Math.min(120, now - last) / 20);
        last = now;
        if (time >= end()) playing = false;
        api.update();
        if (playing) clock = requestAnimationFrame(tick);
      };
      clock = requestAnimationFrame(tick); api.update();
    };
    S.mount(id, {
      label: opening ? "一局送杯任务，切换抓取前后是否检查" : "种子 2 的三十六条实算路径，切换配置与场景",
      cls: "route07",
      ask: opening ? "走完全程，杯子到了吗？" : "挪椅子、换找路办法，或把车退回伸手那一刻",
      controls: (opening ? S.options("mode", [[4, "都不查"], [0, "前后都查"]], 0, "抓取检查") : cases(0)) +
        S.button("play", "重放", true) + S.button("grasp", "看伸手") + (opening ? "" : S.button("event", "看变化")) + S.button("end", "看结局"),
      height: W => Math.min(opening ? 274 : 370, W * .60 + 36),
      init(api) {
        const root = api.root;
        if (!opening) select = selector(api, mode, v => { mode = v; update(api, end()); });
        play = root.querySelector('[data-do="play"]');
        slider = document.createElement("input");
        slider.type = "range"; slider.min = 0; slider.step = 1; slider.setAttribute("aria-label", "回放到第几步");
        slider.addEventListener("input", () => update(api, Number(slider.value)));
        root.querySelector(".st-foot").before(slider);
        const credit = document.createElement("div"); credit.className = "st-cap";
        credit.textContent = (opening ? "二维教学模型 · 种子 2 · " : "散点示意位置估计，灰线是已走过的路。") +
          (S.reduce ? "拖动时间查看过程。" : "五倍速回放，采样点间用直线连接。");
        if (opening) root.append(credit);
        else root.querySelector(".st-cap")?.before(credit);
        if (S.reduce) play.hidden = true;
        if (opening && !S.reduce) {
          // 首次进入时演一趟，读者接管后只响应自己的操作。
          const once = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting || document.hidden) return;
            once.disconnect(); time = 0; replay(api);
          }, { threshold: .12 });
          for (const event of ["pointerdown", "keydown"]) root.addEventListener(event, () => once.disconnect(), { once: true });
          once.observe(root);
        }
        document.addEventListener("visibilitychange", () => { if (document.hidden) { stop(); api.update(); } });
      },
      pick(v, group, api) {
        if (group === "mode") mode = +v; else scene = +v;
        update(api, end());
      },
      act(v, api) {
        if (v === "play") return replay(api);
        const r = run();
        if (v === "grasp") {
          const first = r.grasps.find(f => f.step > time) || r.grasps[0];
          return update(api, first?.step ?? end());
        }
        update(api, v === "event" ? (scene === 1 ? 60 : 130) : end());
      },
      draw(svg, W, H, api) {
        const render = overhead(svg, W, H, opening);
        return () => {
          const r = run();
          time = Math.min(end(), time); slider.max = end(); slider.value = Math.floor(time);
          slider.setAttribute("aria-valuetext", `${(time/10).toFixed(1)} 秒，共 ${asSeconds(r.last)} 秒`);
          play.textContent = playing ? "暂停" : time === 0 || time >= end() ? "重放" : "继续";
          const grasp = api.root.querySelector('[data-do="grasp"]');
          grasp.disabled = !r.grasps.length; grasp.textContent = r.grasps.length > 1 ? "换次伸手" : "看伸手";
          if (!opening) {
            const event = api.root.querySelector('[data-do="event"]');
            event.disabled = scene === 0 || end() < (scene === 1 ? 60 : 130);
            if (select) select.value = mode;
          }
          const summary = render(r, time, scene, time >= end());
          api.say(summary + (!opening && time >= end() ? ` 这一局抓了 <b>${r.grasps.length}</b> 次。` : ""));
        };
      }
    });
  }


  function checks() {
    const target = body(2)?.querySelectorAll("table")[1];
    if (!target || !insert(target.parentNode.matches(".sec") ? target : target.parentNode, "before", "checks07")) return;
    let before = false, after = false;
    const toggle = (id, at) => S.options(id, [[0, `抓${at}不查`], [1, `抓${at}查`]], 0, `抓${at}检查`);
    S.mount("checks07", {
      label: "在开场那一局里分别接通抓取前后的检查，再看两百局", ask: "只补一道检查，车得再抓一次，还是能第一次就抓到？",
      controls: toggle("before", "前") + toggle("after", "后"),
      height: W => W < 510 ? 243 : 252,
      pick(v, g, api) { if (g === "before") before = !!+v; else after = !!+v; api.update(); },
      draw(svg, W, H, api) {
        const left = 21, right = W - 21;
        const X = cm => left + (right - left) * cm / 62;
        text(svg, 0, 19, "这一局 · 第一次伸手", "b");
        const distance = text(svg, W, 19, "", "n", "end");
        const y = 92;
        line(svg, `M${left} ${y}H${right}`);
        const limit = X(45);
        line(svg, `M${limit} 43V${y + 11}`, "ref");
        const hand = line(svg, "", "arm07"), item = S.cup(svg);
        el("circle", { cx: left, cy: y - 16, r: 14, class: "bot07" }, svg);
        mid(svg, limit, y + 27, "最长 45 cm", "s");
        const outcome = text(svg, 0, y + 27, "", "b");
        const name = text(svg, 0, H - 74, "", "b");
        const costs = text(svg, W, H - 74, "", "s", "end");
        const cells = Array.from({ length: 200 }, (_, i) => {
          const step = W / 40;
          return el("rect", { x: (i % 40 + .12) * step, y: H - 59 + Math.floor(i / 40) * 12, width: step * .76, height: 8 }, svg);
        });
        return () => {
          const index = M.code(before, after) * 3, r = runs[index], agg = groups[index];
          const d = M.aim(r.grasps[0]);
          const x = X(d.reach);
          item.place(x, y - 1, 30);
          distance.textContent = `相距 ${d.reach.toFixed(1)} cm`;
          set(hand, { d: `M${left} ${y - 16}H${Math.min(limit, x)}` });
          outcome.textContent = before ? "一抓就拿到" : after ? "第二次拿到" : "空手回来";
          name.textContent = `成功 ${agg.success} / 200`;
          costs.textContent = `每局平均抓 ${agg.mean_grasp_attempts.toFixed(2)} 次`;
          cells.forEach((c, i) => set(c, { fill: i < agg.success ? "var(--cup)" : "var(--g2)" }));
          const comments = before ? after ?
            "两处都查，第一把就够到了。和只查抓后相比，整批只多成功 1 局，但尝试次数少了。" :
            "抓前再靠近，第一把就抓到了。不过整批里还有 33 局空手回来。" :
            after ? "第一把仍然够不着。车发现手空着，重新接近，第二把抓住了。" :
              "抓点误差合格，杯子却在臂长之外。车没查到这个差距，抓完又直接往回走。";
          api.say(comments + " 黄格是整批成功数，按结果排列。");
        };
      }
    });
  }

  function control() {
    const table = body(2)?.querySelectorAll("table")[2];
    if (!table || !insert(table.parentNode.matches(".sec") ? table : table.parentNode, "before", "control07")) return;
    let accurate = true;
    S.mount("control07", {
      label: "同一静态布局，比较有无位置反馈，打开或关闭执行偏差", ask: "如果身体完全照着指令走，还能看出位置反馈的用处吗？",
      controls: S.options("actuator", [[1, "执行准确"], [0, "加回执行误差"]], 0, "执行条件"),
      height: W => Math.min(303, W * .33 + 96),
      pick(v, _, api) { accurate = !!+v; api.update(); },
      draw(svg, W, H, api) {
        const left = W / 2, k = Math.min((left - 7) / 10, (H - 90) / 6);
        const draws = [0, 1].map(j => {
          const cx = (j + .5) * left;
          const X = x => cx + (x / 1000 - 5) * k, Y = y => 28 + (6 - y / 1000) * k;
          mid(svg, cx, 17, j ? "按指令推算" : "读实际车位", "b");
          const init = runs[0].frames[0];
          for (const id of ["a", "b", "d"]) el("circle", { cx: X(init[id + "x"]), cy: Y(init[id + "y"]), r: k * .45, class: "chair07" }, svg);
          el("circle", { cx: X(1500), cy: Y(5000), r: Math.max(5, k * .3), class: "ref" }, svg);
          const rule = line(svg, "", "trail07");
          const stop = el("circle", { r: Math.max(4, .3 * k), class: "bot07" }, svg);
          const cup = S.cup(svg);
          const status = mid(svg, cx, H - 34, "", "b"), rate = mid(svg, cx, H - 9, "", "s");
          return () => {
            const idx = (accurate ? 10 + j : j ? 7 : 0) * 3;
            const r = runs[idx], m = groups[idx], end = r.last;
            set(rule, { d: `M${X(1000)} ${Y(1000)}` + r.frames.map(p => `L${X(p.x)} ${Y(p.y)}`).join("") });
            set(stop, { cx: X(end.x), cy: Y(end.y) });
            const w = Math.max(11, k * .4); cup.place(X(end.cx), Y(end.cy) + w * .5, w);
            status.textContent = "本局" + M.outcomes[end.outcome];
            rate.textContent = `整批成 ${m.success} / ${m.episodes}`;
          };
        });
        return () => {
          draws.forEach(draw => draw());
          api.say(accurate ? "这批静态开局两边都全胜。即使不用实际车位，照指令推算也不会累积执行偏差。" :
            "有了执行误差，右车以为自己在路上，实际却撞上了椅子。这一批只剩 35 局成功。两条线取自种子 2。");
        };
      }
    });
  }

  function tally() {
    let scene = 0, metric = "success", selected = 4;
    const names = ["完整系统", "读真值", "只看一眼", "不遗忘", "两次都不查", "走直线", "段内不重搜", "无车位反馈"];
    S.mount("fig-7-3", {
      label: "比较不同配置在三种场景里的任务成绩、走完步骤和尝试成本", ask: "只换计分办法，哪两条原本相差很远的成绩会变成一样？",
      cls: "scores07", height: () => 315,
      controls: cases(0) + S.options("metric", [["success", "送到"], ["claimed_done", "步骤走完"], ["mean_grasp_attempts", "平均抓几次"]], 0, "观察指标"),
      pick(v, group, api) {
        if (group === "scene") scene = +v;
        else metric = v;
        api.update();
      },
      draw(svg, W, H, api) {
        const L = W < 470 ? 90 : 130, max = W - L - 58;
        const rows = names.map((name, index) => {
          const g = el("g", { class: "row07", role: "button", tabindex: 0 }, svg);
          const y = 17 + index * 34;
          const label = text(g, 0, y + 5, name);
          line(g, `M${L} ${y}h${max}`, "hair");
          const bar = el("rect", { x: L, y: y - 6, height: 12 }, g);
          const number = text(g, W - 1, y + 4, "", "n", "end");
          el("rect", { x: 0, y: y - 16, width: W, height: 32, class: "hit" }, g);
          const change = () => { selected = index; api.update(); };
          g.addEventListener("click", change);
          g.addEventListener("keydown", e => { if (["Enter", " "].includes(e.key)) { e.preventDefault(); change(); } });
          return () => {
            const r = groups[index * 3 + scene], cost = metric === "mean_grasp_attempts";
            const v = r[metric];
            set(g, { "aria-pressed": selected === index, "aria-label": `${name}，${cost ? v.toFixed(2) + " 次" : v + " 局"}` });
            set(label, { class: selected === index ? "t b" : "t" });
            set(bar, { width: v / (cost ? 12 : r.episodes) * max, fill: selected === index ? "var(--cup)" : "var(--g3)" });
            number.textContent = cost ? v.toFixed(2) : `${v} 局`;
          };
        });
        const key = mid(svg, W / 2, H - 9, "", "s");
        return () => {
          rows.forEach(f => f());
          const r = groups[selected * 3 + scene];
          key.textContent = metric === "mean_grasp_attempts" ? "横轴满格为 12 次　点任意行查失败组成" : "每行 200 局　点任意行查失败组成";
          const terms = [[r.collision, "碰撞"], [r.timeout, "超时"], [r.carried_nothing, "空手走完"], [r.misplaced, "放偏"]]
            .filter(([n]) => n).map(([n, why]) => `${why} ${n} 局`).join("，");
          let reading = `步骤走完 ${r.claimed_done} 局，实际送到 <b>${r.success} 局</b>。${terms}。`;
          if (metric === "mean_grasp_attempts") reading = `每局平均抓 <b>${r.mean_grasp_attempts.toFixed(2)} 次</b>，包括还没抓就撞停的局。${terms}。`;
          if (r.success === 0 && metric !== "mean_grasp_attempts") reading = "200 局全部碰撞，没有成功局可以统计用时。";
          api.say(`<b>${names[selected]} · ${M.cases[scene]}</b>　${reading}`);
        };
      }
    });
  }


  function exposure() {
    const intro = body(3)?.querySelector('h3[id^="33-"] + p + p');
    if (!insert(intro, "after", "actual07")) return;
    let event = -1;
    const notes = [
      "两个开局都没走到第 13 秒，谈不上能否跟上新位置。整趟评测中的失败不能删。",
      "这局早已把杯子拿在手里，程序不再把它挪走。",
      "程序尝试过，但没有找到符合要求的落点。两边都在旧位置继续，这些局没考到重新定位。",
      "两边实际遇上挪动的是同一批 118 局。原来差不多的静态成绩，在这里拉开了距离。"
    ];
    S.mount("actual07", {
      label: "按第十三秒的真实事件筛选同一种子的两组记录", ask: "相邻两点来自同一开局。只留下真的挪过杯子的那批",
      controls: S.options("event", [[-1, "全部"], [3, "真挪了"], [2, "没落点"], [1, "已拿住"], [0, "已结束"]], 0, "第十三秒发生了什么"),
      height: W => W < 500 ? 240 : 282,
      pick(v, _, api) { event = +v; api.update(); },
      draw(svg, W, H, api) {
        const gap = Math.min(W / 20, (H - 66) / 10), cx = W / 2;
        const cells = events.map((r, i) => {
          const x = cx + (i % 20 - 9.5) * gap, y = 19 + Math.floor(i / 20) * gap;
          const pair = el("g", {}, svg);
          for (const [dx, pass] of [[-.19, r.base_success], [.19, r.old_success]]) {
            const sz = gap * .15;
            el("circle", { cx: x + dx * gap, cy: y, r: sz, class: pass ? "won07" : "lost07" }, pair);
          }
          return () => set(pair, { opacity: event === -1 || r.base_event === event ? 1 : .09 });
        });
        const info = mid(svg, W / 2, H - 27, "", "b");
        mid(svg, W / 2, H - 4, "每对左侧是完整系统，右侧不遗忘　实心成功", "s");
        return () => {
          cells.forEach(f => f());
          const { n, base, old } = M.exposure(events, event);
          info.textContent = `完整 ${base} / ${n}　不遗忘 ${old} / ${n}`;
          api.say(event === -1 ? "按出发时整批 200 局算，分别有 195 和 107 局成功。两个系统真的都遇到了 200 次移杯吗？" : notes[event]);
        };
      }
    });
  }

  function track() {
    let i = 49, focus = "slow";
    const kinds = ["single", "zero", "slow", "fast"], names = ["只看一眼", "不遗忘", "慢慢忘", "忘得快"];
    S.mount("fig-7-4", {
      label: "固定小车，拖动时刻，比较四种估计的平均误差",
      ask: "把时间拖过第 5 秒，刚才最准确的估计，现在还好吗？",
      controls: S.options("estimate", kinds.map((k, j) => [k, names[j]]), 2, "突出一条曲线") +
        S.button("before", "移动前") + S.button("jump", "刚移走") + S.button("after", "再过三秒"),
      height: W => W < 500 ? 294 : 318,
      pick(v, _, api) { focus = v; api.update(); },
      act(v, api) { i = v === "jump" ? 50 : v === "after" ? 80 : 49; api.update(); },
      draw(svg, W, H, api) {
        const X = t => 43 + t * (W - 61) / 99, Y = e => H - 102 - (H - 133) * e / 1.22;
        text(svg, 0, 15, "平均误差（米）", "s");
        const clock = text(svg, W - 4, 15, "", "b", "end");
        for (const n of [0, .3, .6, .9, 1.2]) {
          line(svg, `M43 ${Y(n)}H${X(99)}`, "hair");
          text(svg, 32, Y(n) + 4, String(n), "n", "end");
        }
        for (const n of [0, 25, 50, 75, 99]) mid(svg, X(n), H - 77, n === 50 ? "5 秒挪杯" : String(n / 10), n === 50 ? "b" : "s");
        line(svg, `M${X(50)} ${Y(1.2)}V${Y(0)}`, "ref");
        const traces = el("g", {}, svg);
        const items = kinds.map((k, j) => {
          const path = el("path", { d: curves.map((r, n) => `${n ? "L" : "M"}${X(n).toFixed(2)} ${Y(r[k]).toFixed(2)}`).join(""), fill: "none" }, traces);
          const x = (j + .5) * W / 4;
          const name = mid(svg, x, H - 40, names[j]);
          const value = mid(svg, x, H - 14, "", "n");
          return () => {
            const on = k === focus;
            if (on) traces.append(path);
            set(path, { stroke: on ? "var(--accent-ink)" : "var(--g3)", "stroke-width": on ? 2.8 : 1.4, opacity: on ? 1 : .76 });
            set(name, { class: on ? "t b" : "t" });
            value.textContent = curves[i][k].toFixed(3);
          };
        });
        const g = el("g", {}, svg);
        line(g, `M0 ${Y(1.20)}V${Y(0)}`, "ink");
        el("rect", { x: -16, y: Y(1.2) - 6, width: 32, height: Y(0) - Y(1.2) + 13, class: "hit" }, g);
        const knob = el("circle", { r: 7, class: "knob" }, g);
        const change = v => { i = clamp(Math.round(v), 0, 99); api.update(); };
        S.drag(g, { label: "固定车实验的时间，单位秒", at: () => [X(i), Y(curves[i][focus])],
          move: x => change(99 * (x - X(0)) / (X(99) - X(0))), nudge: (dx, dy) => change(i + dx - dy) });
        return () => {
          clock.textContent = `${(i / 10).toFixed(1)} 秒`;
          items.forEach(f => f());
          place(g, X(i), 0); set(knob, { cy: Y(curves[i][focus]) });
          set(g, { "aria-valuemin": 0, "aria-valuemax": 9.9, "aria-valuenow": i / 10, "aria-valuetext": clock.textContent });
          const lowest = kinds.reduce((best, k) => curves[i][k] < curves[i][best] ? k : best);
          api.say(`这一刻，<b>${names[kinds.indexOf(lowest)]}</b>的平均误差最小。${i < 50 ?
            "杯子还没动，旧读数也能帮忙定位。" : lowest === "single" ?
            "杯子刚挪走，旧读数在把估计往原处拉。" : "积累了新的读数，愿意忘掉旧位置的估计跟了上来。"}`);
        };
      }
    });
  }

  function navigation() {
    const p = body(5)?.querySelector("h2 + p + p");
    if (!insert(p, "after", "nav07")) return;
    let stop = 1;
    const reports = [
      ["GOAL_OCCUPIED", "目标位置被标成占用。查目标在哪个坐标系里、地图上是哪一格。"],
      ["FAILED_TO_MAKE_PROGRESS", "已经进入路径跟踪。进展检查没有通过，轮速、外部画面和自报位置可以分开查。"],
      ["NO_VALID_CONTROL", "已经有路径，控制器此刻给不出有效控制。先查局部障碍与速度限制。"],
      ["已发出速度指令", "走到了发布速度的位置。车是否移动、杯子是否拿到，还得各查一条记录。"]
    ];
    S.mount("nav07", {
      label: "把 Nav2 的返回信息对应到求路、控制和执行", ask: "换一条返回信息。现在能把排查范围缩到哪里？",
      controls: S.options("signal", [[0, "目标占用"], [1, "没进展"], [2, "无有效控制"], [3, "已发指令"]], 1, "假设看到的返回信息"),
      height: () => 145,
      pick(v, _, api) { stop = +v; api.update(); },
      draw(svg, W, H, api) {
        const x = i => 29 + (W - 58) * i / 4;
        const title = mid(svg, W / 2, 28, "", "n");
        line(svg, `M29 81H${W - 29}`, "ref");
        const path = line(svg, "", "ink");
        const nodes = ["给目标", "求路径", "跟踪", "发速度", "车移动"].map((name, i) => {
          mid(svg, x(i), 121, name, "s"); return el("circle", { cx: x(i), cy: 81, r: 8, stroke: "var(--ink)" }, svg);
        });
        return () => {
          const idx = [1, 2, 2, 3][stop];
          title.textContent = reports[stop][0];
          set(path, { d: `M29 81H${x(idx)}` });
          nodes.forEach((c, i) => set(c, { fill: i < idx ? "var(--ink)" : i === idx ? "var(--cup)" : "var(--paper)" }));
          api.say(reports[stop][1] + " 按 Nav2 源码构造的示例。");
        };
      }
    });
  }

  replay(true); checks(); control(); replay(false); tally(); exposure(); track(); navigation();
})();
