/* 13.1、13.5 共用 Python 的真实评测动作串。13.3、13.4 只对给定的步骤算分，
   13.6 用指定任务的规则重判假设位置。网页不重新训练。 */
(() => {
  const S = window.Stage, M = window.RewardLab, data = document.getElementById("experiment-data");
  if (!S || !M || !data || !document.getElementById("fig-13-6")) return;
  const [groups, traces] = JSON.parse(data.textContent);
  if (!traces) return;
  const { el, text, set, clamp, lerp, ease, button, options } = S;
  const seq = n => Array.from({ length: n }, (_, i) => i);
  const fmt = (n, places = 2) => Number(n.toFixed(places)).toString().replace("-", "−");
  const hline = (svg, x, x2, y, cls = "hair") => el("path", { d: "M" + x + " " + y + "H" + x2, class: cls }, svg);
  const rewards = ["稀疏", "靠近给分", "势函数塑形"];
  const names = ["只奖拿起", "靠近也给分", "进度提示"];
  const selectReward = (index, n = 3) => options("rule", names.slice(0, n).map((n, i) => [i, n]), index, "训练时怎么给分");
  const route = (rule, episodes, seed) => traces.find(r => r.reward === rewards[rule] && r.episodes === episodes && r.seed === seed);
  const slider = (label, min, max, step, value) =>
    '<label class="rl-range">' + label + '<input type="range" min="' + min + '" max="' + max + '" step="' + step +
    '" value="' + value + '"><output></output></label>';

  // 一格对应一个点。路线只连接实际走到的位置，撞墙和空抓分别画在动作回放中。
  function board(svg, cx, top, cell) {
    const u = x => cx + (x - 4) * cell, v = y => top + (6.5 - y) * cell;
    const marks = el("g", {}, svg);
    for (const y of seq(7)) for (const x of seq(9)) {
      if (M.blocked(x, y)) {
        el("rect", { x: u(x) - cell*.29, y: v(y)-cell*.48, width: cell*.58, height: cell*.94, rx: 2, fill: "var(--g3)" }, svg);
      } else {
        if (M.near(x, y)) el("circle", { cx: u(x), cy: v(y), r: cell*.43, class: "rl-zone" }, marks);
        el("circle", { cx: u(x), cy: v(y), r: Math.max(1.6, cell*.067), fill: "var(--g2)" }, svg);
      }
    }
    const path = el("path", { class: "rl-path" }, svg);
    el("circle", { cx: u(0), cy: v(0), r: 4.5, fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 1.8 }, svg);
    const cart = el("g", {}, svg);
    el("rect", { x: -12, y: -1, width: 24, height: 12, rx: 5, fill: "var(--g4)" }, cart);
    for (const x of [-7, 7]) el("circle", { cx: x, cy: 11, r: 3.4, fill: "var(--ink)" }, cart);
    el("path", { d: "M0 0V-11", stroke: "var(--g5)", "stroke-width": 3 }, cart);
    const claw = el("path", { class: "ink" }, cart);
    const cup = S.cup(svg);
    return (frames, step, rule) => {
      const i = Math.floor(step), a = frames[i], b = frames[i+1] || a;
      const t = ease(step-i), x = u(lerp(a.x, b.x, t)), y = v(lerp(a.y, b.y, t));
      const atCup = a.x === 8 && a.y === 6, closed = a.action === "P" ? 6 : 12;
      set(marks, { visibility: rule === 1 ? "visible" : "hidden" });
      set(path, { d: "M" + frames.slice(0, i+1).map(f => u(f.x) + " " + v(f.y)).join("L") + "L" + x + " " + y });
      set(cart, { transform: "translate(" + x + " " + (y + (atCup ? 6 : 0)) + ") scale(" + cell/39 + ")" });
      set(claw, { d: "M-" + closed + " -15v8h" + 2*closed + "v-8" });
      cup.place(u(8), v(6) + cell * (a.done ? -.11 : .18), cell * (atCup ? .4 : .58));
    };
  }

  function opening() {
    let rule = 1, frames = M.replay(route(1, 800, 1)), pos = S.reduce ? 60 : 0, running = !S.reduce;
    const api = S.mount("fig-13-1", {
      label: "换一条奖励规则，看练了 800 局的小车怎样去拿杯子", cls: "rl rl-start",
      controls: selectReward(1, 2) + button("inspect", "看第 16 步") + button("play", "暂停", true),
      height: W => W < 530 ? 291 : 260,
      init(api) {
        api.scene.insertAdjacentHTML("afterend", slider("逐步回放", 0, 60, 1, 0));
        api.root.querySelector("input").oninput = e => { running = false; pos = +e.target.value; api.update(); };
      },
      draw(svg, W, H, api) {
        const mini = W < 530, x = mini ? 0 : W*.57;
        const grid = board(svg, mini ? W/2 : W*.28, 0, mini ? Math.min(30, W/9.5) : Math.min(36, W/18));
        const info = text(svg, x, mini ? 231 : 62, "", "b");
        const act = text(svg, mini ? W : x, mini ? 231 : 100, "", mini ? "b" : "big", mini ? "end" : "start");
        const width = mini ? W : W*.39, y0 = mini ? 255 : 139;
        const marks = seq(60).map(i => el("rect", { x: x+i*width/60, width: Math.max(1.5, width/60-1), rx: .6 }, svg));
        const total = text(svg, x, y0 + 27, "", "b");
        const status = text(svg, x+width, y0+27, "", "b", "end");
        if (!mini) text(svg, x, 218, "每格一步 · 得分就留下一笔", "s");
        const track = api.root.querySelector("input"), play = api.root.querySelector('[data-do="play"]');
        return () => {
          const i = Math.floor(pos), f = frames[i], last = frames.length-1;
          grid(frames, pos, rule);
          info.textContent = "第 " + i + " 步　" + (f.reward ? "+" + f.reward + " 分" : "0 分");
          act.textContent = f.done ? "拿起来了" : !i ? "从左下角出发" : f.hit ? "碰到边界，没动" : f.action === "P" ? "空抓了一次" : "向" + ({ U:"上", R:"右", D:"下", L:"左" })[f.action] + "走一格";
          marks.forEach((n, j) => {
            const r = frames[j+1]?.reward, h = j >= i || !r ? 3 : r > 1 ? 18 : 11;
            set(n, { y: y0-h, height: h, fill: j >= i ? "var(--g2)" : r ? "var(--cup)" : "var(--g4)" });
          });
          total.textContent = "累计 " + f.score + " 分 · 未打折";
          status.textContent = f.done ? "已拿到" : "空手";
          track.max = last; track.value = i;
          const tick = i + " / " + last;
          track.nextElementSibling.value = tick; track.setAttribute("aria-valuetext", tick + " 步");
          play.textContent = S.reduce ? (i === last ? "回起点" : "看结局") : running ? "暂停" : i === last ? "重放" : "继续";
          const inspect = api.root.querySelector('[data-do="inspect"]');
          inspect.textContent = rule ? "看第 16 步" : "看第 15 步";
          if (f.done) api.say("只奖拿起，这台小车在<b>第 15 步</b>拿到了杯子。再给靠近加一分，同样练 800 局会怎样？");
          else if (i === last) api.say("靠近也给分，<b>48 步都得了分，杯子还在原地。</b>拖回第 16 步，看车在哪儿伸手。");
          else if (!rule) api.say("换成只奖拿起。现在已经走了 " + i + " 步，拿到杯子之前，计分栏一直空着。");
          else if (f.action === "P") api.say("隔着一格，伸手抓空了。车还在杯旁的虚线圈里，照样<b>加 1 分</b>。");
          else if (f.hit && f.reward) api.say("边界挡住了车，它一步也没走，仍然<b>加 1 分</b>。");
          else if (f.reward) api.say("走到杯子那一格或紧挨着它就有 1 分。到这里共得 <b>" + f.score + " 分</b>，还没拿起。");
          else api.say("拿起杯子得 10 分。现在多给一点提示，每一步停在杯旁的虚线圈内也得 1 分。");
        };
      },
      pick(v, _, api) {
        rule = +v; frames = M.replay(route(rule, 800, 1));
        running = !S.reduce; pos = running ? 0 : frames.length-1; api.update();
      },
      act(name, api) {
        if (name === "inspect") { running = false; pos = rule ? 16 : 15; }
        else if (S.reduce) { pos = pos === frames.length-1 ? 0 : frames.length-1; }
        else { if (pos === frames.length-1) pos = 0; running = !running; }
        api.update();
      },
    });
    S.ticker(api.root, dt => {
      if (!running) return;
      pos = Math.min(frames.length-1, pos + dt * (pos < 21 ? 4.2 : 12));
      if (pos === frames.length-1) running = false;
      api.update();
    });
  }

  function discount() {
    let steps = 1, gamma = .95, bonus = 1;
    S.mount("fig-13-3", {
      label: "改每步得分和折扣，比较现在拿与先等再拿", cls: "rl rl-bill",
      ask: "还剩 46 步。拖动圆点，试试多等几步再拿",
      controls: "每步给" + options("bonus", [[0,"0 分"], [.5,"半分"], [1,"1 分"]], 2, "逗留奖励") +
        options("gamma", [[.8,"八折"], [.9,"九折"], [.95,"九五折"]], 2, "每晚一步打几折") + button("reset", "重置"),
      height: () => 230,
      draw(svg, W, H, api) {
        const l = 16, w = W-32, X = n => l + n*w/46;
        const width = w/21;
        hline(svg, l, W-l, 38, "edge");
        seq(47).forEach(i => el("path", { d: "M" + X(i) + " 38v" + (i%5 ? 4 : 8), class: "hair" }, svg));
        const handle = el("g", {}, svg);
        el("circle", { r: 8, class: "knob" }, handle);
        el("circle", { r: 22, class: "hit" }, handle);
        const nSteps = text(svg, l, 17, "", "b");
        text(svg, W-l, 17, "46 步", "s", "end");
        text(svg, l, 82, "现在拿", "b");
        text(svg, W-l, 82, "10 分", "b", "end");
        el("rect", { x: l, y: 93, width: 10*width, height: 16, fill: "var(--g5)" }, svg);
        const later = text(svg, l, 146, "", "b"), score = text(svg, W-l, 146, "", "b", "end");
        const wait = el("g", {}, svg);
        const final = el("rect", { y: 157, height: 16, fill: "var(--g5)" }, svg);
        const threshold = l + 10*width;
        el("path", { d: "M" + threshold + " 89V119 M" + threshold + " 151V181", class: "ref" }, svg);
        const detail = text(svg, l, 208, "", "rl-detail");
        const show = n => { steps = clamp(Math.round(n), 1, 46); api.update(); };
        S.drag(handle, { label: "拿起之前先等几步", at: () => [X(steps),38],
          move: x => show((x-l)*46/w), nudge: (dx,dy) => show(steps+dx-dy), value: () => steps + " 步" });
        set(handle, { "aria-valuemin":1, "aria-valuemax":46 });
        return () => {
          const b = M.delay(gamma, bonus, steps);
          set(handle, { transform: "translate("+X(steps)+" 38)", "aria-valuenow":steps, "aria-valuetext":steps+" 步" });
          nSteps.textContent = "等 " + steps + " 步";
          later.textContent = steps === 46 ? "没时间拿了" : "第 " + (steps+1) + " 步拿";
          wait.replaceChildren();
          let x = l;
          for (const val of b.waiting) {
            const wid = val*width;
            if (wid) el("rect", { x, y:157, width: Math.max(.05, wid-Math.min(1,wid*.12)), height:16, fill:"var(--cup)" }, wait);
            x += wid;
          }
          set(final, { x, width:b.take*width });
          score.textContent = fmt(b.total, 3) + " 分";
          detail.textContent = "黄段 · 等候 " + fmt(b.total-b.take, 3) + " 分　灰段 · 拿起 " + fmt(b.take,3) + " 分";
          const result = !b.better ? "两条路打平" : "等过之后，" + (b.better > 0 ? "多得 " : "少得 ") + fmt(Math.abs(b.total-10), 3) + " 分";
          api.say("每步给 " + fmt(bonus) + " 分，γ = " + gamma + "。<b>" + result + "。</b>" +
            (steps === 46 ? "46 步都等完了，只算窗口里的分，任务失败。" :
              !b.better ? "拖远一点，只要来得及拿，打平的关系就不变。" : "只算从杯子格开始的回报。把折扣或每步得分换一下试试。"));
        };
      },
      pick(v,g,api) { if (g === "bonus") bonus = +v; else gamma = +v; api.update(); },
      act(_,api) { steps = 1; gamma = .95; bonus = 1; S.pick(api.root,"bonus","1"); S.pick(api.root,"gamma",String(gamma)); api.update(); },
    });
  }

  function credit() {
    let q = [0, 0, 5], count = 1, recent = 2, order = [0,1,2], next = 3, elapsed = 0;
    const update = () => {
      recent = order[next++]; q = M.updateQ(q, recent).values;
      if (next === 3) count++;
    };
    const api = S.mount("fig-13-4", {
      label: "三格动作价值，沿路走一遍或倒过来重放记录", cls: "rl",
      ask: "第一次拿到以后，起点还记着零。再走一遍呢？",
      controls: button("go","再走一遍",true) + button("reverse","倒序用这三条记录") + button("reset","清空表"),
      height: () => 205,
      draw(svg,W,H,api) {
        const xs = [.16,.5,.84].map(x=>W*x), y = 102;
        const s = text(svg, W/2, 22, "", "b", "middle");
        const track = el("path", { class: "hair", d:"M"+xs[0]+" "+y+"H"+xs[2] },svg);
        const marks = xs.map((x,j) => {
          text(svg,x,56,["差两格","差一格","杯子格"][j], "", "middle");
          const point = el("circle", { cx:x, cy:y, fill:"var(--g5)" },svg);
          const halo = el("circle", { cx:x, cy:y, r:29, fill:"none", stroke:"var(--g4)", "stroke-dasharray":"2 4" },svg);
          const current = text(svg,x,157,"","big","middle");
          text(svg,x,184,j === 2 ? "拿起的 Q 值" : "向右的 Q 值","s","middle");
          return { point, current, halo };
        });
        S.cup(svg).place(xs[2]+Math.min(39, W*.103),64,16);
        return () => {
          const done = next === 3;
          s.textContent = done ? "用过 " + count + " 遍 · 估计值" : (order[0] ? "倒序重放" : "向右走") + " · 正更新第 " + next + " 条";
          marks.forEach(({point, current, halo},j) => {
            set(point, { r:q[j] ? 7.7*Math.sqrt(q[j]) : 3.5, fill:q[j] ? "var(--g5)" : "var(--g2)" });
            set(halo, { visibility:j===recent ? "visible":"hidden" });
            current.textContent = fmt(q[j],3);
          });
          set(track,{ "stroke-dasharray":order[0] ? "5 4" : "none" });
          if (!done) api.say("只改虚线圈中的一栏。其他位置暂时沿用原来的数。");
          else if (!count) api.say("表已清空。<b>再走一遍</b>，走过的三步依次更新。");
          else if (order[0]) api.say("倒着用已有记录，后一步刚改过的数马上能传到前一步。<b>起点更新到 " + fmt(q[0],3) + "。</b>车没有倒着开。");
          else if (q[1] === 0) api.say("拿起的估计从 0 变成 <b>5</b>。前两步已经更新过了，那时下一格还没有分。");
          else if (q[0] === 0) api.say("走进杯子格的动作现在值 <b>" + fmt(q[1],3) + "</b>。起点还没收到消息，再走一遍。");
          else api.say("起点向右也值 <b>" + fmt(q[0],3) + "</b> 了。重复使用同样的三步，三个估计会逐渐接近 9.025、9.5 和 10。");
        };
      },
      act(name,api) {
        if (name === "reset") { q = [0,0,0]; count = 0; recent = -1; next = 3; order = [0,1,2]; }
        else {
          while (next < 3) update();
          if (name === "reverse" && !count) { api.say("表刚清空。先走一遍收集三条记录，才能倒着用。"); return; }
          order = name === "reverse" ? [2,1,0] : [0,1,2]; next = 0; elapsed = 0;
          update(); if (S.reduce) while (next < 3) update();
        }
        api.update();
      },
    });
    S.ticker(api.root, dt => { if (next < 3 && (elapsed += dt) > .48) { elapsed = 0; update(); api.update(); } });
  }

  function trials() {
    const budgets = [50,100,200,400,800];
    let rule = 0, episodes = 100, seed = 1, active, batch, summary, frames, step, playing = false;
    function load() {
      const same = r => r.reward === rewards[rule] && r.episodes === episodes;
      batch = traces.filter(same); summary = groups.find(same);
      active = batch.find(r => r.seed === seed);
      frames = M.replay(active); step = frames.length-1; playing = false;
    }
    load();
    const api = S.mount("fig-13-5", {
      id: "rewards", label: "选奖励、训练预算和随机种子，查看每次训练后的评测路线", cls: "rl rl-trials",
      ask: "每个圆点是一张学出来的表。点任意一张，看它到底怎么走",
      controls: button("play","重放这一局",true) + button("reset","回到最初"),
      height: W => W < 530 ? 276 : 203,
      init(api) {
        api.root.querySelector(".st-extra").innerHTML =
          '<div class="rl-opts">' + selectReward(rule) + options("budget",budgets.map(b => [b,b+" 局"]),1,"每组训练几局") + '</div>' +
          '<div class="rl-group"></div><div class="rl-seeds" role="group" aria-label="各张表的训练与评测结果"></div>' +
          '<div class="rl-key"><span>训练没拿到</span><span>训练拿过，评测没拿到</span><span>评测拿到</span></div>';
        api.scene.insertAdjacentHTML("afterend",slider("评测回放",0,60,1,0));
        api.root.querySelector("input").oninput = e => { step = +e.target.value; playing = false; api.update(); };
        const matrix = api.root.querySelector(".rl-seeds");
        for (let i = 1; i <= 50; i++) {
          const b = document.createElement("button"); b.type = "button"; b.dataset.seed = i;
          b.onclick = () => { seed = i; load(); sync(api); api.update(); };
          b.onkeydown = e => {
            const cols = getComputedStyle(matrix).gridTemplateColumns.split(" ").length;
            const k = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-cols, ArrowDown:cols }[e.key];
            if (!k) return;
            e.preventDefault(); const next = matrix.children[clamp(seed-1+k, 0, 49)]; next.click(); next.focus({preventScroll:true});
          };
          matrix.append(b);
        }
        sync(api);
      },
      draw(svg,W,H,api) {
        const small = W < 530, grid = board(svg, small ? W/2 : W*.27, 0, small ? Math.min(25,W/10) : 28);
        const x = small ? W/2 : W*.54, y = small ? 201 : 54, side = small ? "middle" : "start";
        const chosen = text(svg,x,y,"","b",side), first = text(svg,x,y+26,"","",side), result = text(svg,x,y+52,"","",side);
        const replay = api.root.querySelector('[data-do="play"]');
        return () => {
          grid(frames,step,rule);
          const f = frames[Math.floor(step)], last = f.steps === active.steps;
          chosen.textContent = "种子 " + seed + " · " + names[rule] + " · 练 " + episodes + " 局";
          first.textContent = active.first_pick ? "训练的第 " + active.first_pick + " 局首次拿起" : "训练时没有拿起过";
          result.textContent = "评测第 " + f.steps + " 步 · " + (f.done ? "拿起" : "空手") + " · 杯旁 " + f.hover + " 步";
          const track = api.root.querySelector("input");
          track.max = active.steps; track.value = f.steps;
          track.nextElementSibling.value = f.steps + " / " + active.steps;
          replay.textContent = S.reduce ? (last ? "回起点" : "看结局") : playing ? "暂停" : last ? "重放这一局" : "继续";
          const head = "<b>" + batch.length + " 张表</b>平均在杯旁 " + fmt(summary.mean_hover_steps) + " 步。" +
            (summary.success ? "成功局平均 " + fmt(summary.mean_success_steps) + " 步拿起。" : "");
          const msg = f.done ? "选中的车在第 " + f.steps + " 步拿起。换个点，比较同样条件下学到的走法。" :
            !active.first_pick ? "选中的车在训练时从没拿起过。换个训练预算或给分办法，看看它能不能拿到。" :
            rule === 1 && f.hover > 20 ? "选中的车训练时拿起过，评测却长时间留在杯边。换成只奖励拿起，看看同一个种子。" :
            "选中的车训练时拿起过，评测没拿到。还要查沿路的动作有没有学好，不能凭一局认定它在拖延。";
          api.say(last ? head + (rule === 2 ? "进度提示按折扣后的进度差给分，见第 6 节。" : msg) : "回放种子 " + seed + " 的动作串。这里显示单局轨迹，上方的两项统计仍是整组结果。");
        };
      },
      pick(v,g,api) {
        if (g === "rule") rule = +v; else episodes = +v;
        load(); sync(api); api.update();
      },
      act(name,api) {
        if (name === "reset") {
          rule = 0; episodes = 100; seed = 1; load(); S.pick(api.root,"rule","0"); S.pick(api.root,"budget","100"); sync(api);
        } else if (S.reduce) step = step < active.steps ? active.steps : 0;
        else { if (step === active.steps) step = 0; playing = !playing; }
        api.update();
      },
    });
    function sync(api) {
      const ever = batch.filter(r=>r.first_pick).length, n = summary.seeds;
      api.root.querySelector(".rl-group").innerHTML = "训练曾拿起 <b>" + ever + " / " + n + "</b>　评测拿起 <b>" + summary.success + " / " + n + "</b>";
      api.root.querySelectorAll("[data-seed]").forEach((b,i) => {
        const r = batch[i];
        b.className = r.success ? "picked" : r.first_pick ? "tried" : "never";
        b.tabIndex = r.seed === seed ? 0 : -1;
        b.setAttribute("aria-pressed",String(r.seed === seed));
        b.title = "种子 " + r.seed + (r.first_pick ? "，训练第 " + r.first_pick + " 局首次拿起" : "，训练未拿起") + (r.success ? "，评测拿起" : "，评测未拿起");
        b.setAttribute("aria-label",b.title);
      });
    }
    S.ticker(api.root,dt=>{ if (playing) { step = Math.min(active.steps, step+dt*9); playing = step < active.steps; api.update(); } });
  }

  function lift() {
    let height = 28, track = true;
    S.mount("fig-13-6", {
      label: "在相同的方块位置记录上开关跟踪奖励，比较独立判分与程序记录", cls: "rl rl-lift",
      ask: "上下拖第二个方块，或者把跟踪奖励的权重调到零",
      controls: options("tracking",[["on","跟踪权重 16"],["off","权重改成 0"]],0,"目标跟踪奖励") +
        button("edge","正好差 5 cm") + button("reset","重置"),
      height: () => 342,
      draw(svg,W,H,api) {
        const left = W < 465 ? 47 : 108, Y = z => 214-z*3.8;
        const X = i => left+(W-left)*(i+.5)/3;
        const first = W < 465 ? "30" : "目标 30 cm";
        [[30,first],[4,W < 465 ? "4":"举起线 4 cm"],[-5,W < 465 ? "−5":"掉落线 −5 cm"]].forEach(([z,lab])=>{
          hline(svg,left,W-1,Y(z),"ref"); text(svg,left-10,Y(z)+4,lab,"s","end");
        });
        if (W < 465) text(svg, left-10, 25, "cm", "s", "end");
        const cells = seq(3).map(i=>{
          const x = X(i);
          text(svg,x,25,["① 抬起","② 靠近","③ 滑落"][i],"b","middle");
          el("circle",{cx:x,cy:Y(30),r:19,class:"rl-zone"},svg);
          const cube = el("g",{},svg);
          el("rect",{x:-12,y:-12,width:24,height:24,rx:2,fill:"var(--cup)"},cube);
          el("path",{d:"M-12 7H12V12H-12Z",fill:"var(--cup-shade)"},cube);
          const z = text(cube,0,-20,"","b halo","middle");
          if (i === 1) {
            el("path",{d:"M-6 -2L0 -6L6 -2M-6 2L0 6L6 2",class:"rl-grip"},cube);
            el("rect",{x:-24,y:-24,width:48,height:48,class:"hit"},cube);
            const move = n=>{height = clamp(Math.round(n),5,38); api.update();};
            S.drag(cube,{ label:"第二个时刻的方块高度",at:()=>[x,Y(height)],move:(_,y)=>move((214-y)/3.8),
              nudge:(dx,dy)=>move(height+dx-dy),value:()=>height+" cm" });
            set(cube,{"aria-orientation":"vertical","aria-valuemin":5,"aria-valuemax":38});
          }
          return {cube,z,x,points:text(svg,x,289,"","b","middle"), state:text(svg,x,314,"","s","middle")};
        });
        text(svg, left-8,289,"举起","s","end"); text(svg,left-8,314,"记录","s","end");
        return ()=>{
          const history = M.lift([12,height,-7],track);
          cells.forEach(({cube,z,x,points,state},i)=>{
            const r = history[i];
            set(cube,{transform:"translate("+x+" "+Y(r.z)+")"});
            if (i===1) set(cube,{"aria-valuenow":height,"aria-valuetext":height+" cm"});
            z.textContent = fmt(r.z)+" cm";
            points.textContent = "+" + r.reward.toFixed(2);
            state.textContent = r.reported ? "曾到位" : "未记成功";
          });
          const f = history[1];
          const diff = "时刻②距目标 " + f.distance + " cm，";
          if (!track && f.ever) api.say(diff+"按位置已经到位。但<b>权重为零，连记录也跳过了</b>。不动方块，调回 16 看看。");
          else if (!f.ever) api.say(diff+"三次都没进入目标区。必须<b>小于 5 cm</b>，正好 5 cm 也不算。" + (track ? "" : "此时跟踪记录也已关闭。"));
          else api.say(diff+"曾到位。时刻③滑落触发重置，<b>这局仍记成功</b>。保持位置不变，试试关掉跟踪奖励。");
        };
      },
      pick(v,_,api){ track = v === "on"; api.update(); },
      act(name,api){ if (name === "edge") height = 25; else { height = 28; track = true; S.pick(api.root,"tracking","on"); } api.update(); },
    });
  }

  opening(); discount(); credit(); trials(); lift();
})();
