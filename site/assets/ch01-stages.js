// 画面始终来自图 1.5 的六张实际截帧。可逐帧查询的只有 CSV 里的数。
(() => {
  const S = window.Stage, M = window.CupEvidence, source = document.getElementById("experiment-data");
  if (!S || !M || !document.getElementById("fig-1-3")) return;
  const { el, set, text, clamp, cup, gripper, ghost } = S;
  const [rows = []] = source ? JSON.parse(source.textContent) : [];
  const record = rows.filter(r => r.episode_index === 15950);
  const sheet = document.querySelector("#fig-1-5 img");
  // 使用 SVG 的视口裁切原图，不创建额外媒体文件。
  function photo(parent, x, y, w, i) {
    const frame = el("svg", { x, y, width: w, height: w * .75, overflow: "hidden" }, parent);
    el("image", { href: sheet.src, width: 960, height: 480 }, frame);
    const show = j => set(frame, { viewBox: `${(j % 3) * 320} ${Math.floor(j / 3) * 240} 320 240` });
    show(i);
    return show;
  }
  const gripText = v => +v.toFixed(5);
  function opening() {
    const host = document.querySelector(".opening");
    if (!host || !sheet || record.length !== 179) return;
    const target = document.createElement("div");
    target.id = "cup-opening";
    host.prepend(target);
    let index = 5;
    const frames = M.frames, choices = ["开局", "伸手", "合拢", "移杯", "松手", "抬手"];
    const remarks = [
      "两张都是开局。右爪记作 1，杯子还在圆垫的右侧。",
      "手还没碰到杯子，右爪的记录已经从 1 降到了 0.6。",
      "右爪记作 0。手指贴近杯沿，单凭这个数还不知道抓牢了没有。",
      "和第 90 帧一样，右爪仍记作 0，杯子却已经换了地方。",
      "右爪的记录接近 1。右边的图能告诉你杯底和垫子相差几毫米吗？",
      "右爪又回到了 1，杯子却没回到开局的位置。换到合拢和移杯，两次读数也一样。"
    ];
    S.mount(target.id, {
      cls: "intro-cup", label: "第 15950 局，固定开局，对照六个时刻",
      controls: S.options("moment", choices.map((name, i) => [i, name]), 5, "右图的时刻"),
      height: w => Math.min(260, (w - 8) * .375) + 64,
      draw(svg, w, h, api) {
        const width = (h - 64) / .75, x = w / 2 + 4, lx = w / 2 - 4 - width;
        photo(svg, lx, 6, width, 0);
        const show = photo(svg, x, 6, width, 5);
        text(svg, lx, h - 34, "开局　0 帧", "b");
        text(svg, lx, h - 12, "右爪记录　1");
        const title = text(svg, x, h - 34, "", "b"), value = text(svg, x, h - 12, "");
        return () => {
          show(index);
          const i = frames[index];
          title.textContent = `${choices[index]}　${i} 帧`;
          value.textContent = `右爪记录　${gripText(M.pair(record, i).state)}`;
          api.say(remarks[index]);
        };
      },
      pick(v, _, api) { index = +v; api.update(); }
    });
  }

  // 1.2　把要换的部件放回同一次放杯中。
  function roles() {
    let selected = 0;
    const roles = [
      ["任务与规则", "RoboTwin", "检查杯与垫的相对位置", "换出题规则", "把容差从 3.5 cm 收紧到 1 cm。杯子还是原来的落点，差 2 cm 的一局会被改判。"],
      ["策略与决策", "专家脚本", "按坐标选手臂", "换拿杯策略", "让模型看图选手。仍用同一块桌子和同一条判据，却要另查它从哪里知道杯子在哪。"],
      ["身体与世界", "SAPIEN", "算出手和杯子怎样动", "换物理参数", "只把杯子变重，原来的夹持力可能不够。命令可以相同，最后的落点却可能改变。"]
    ];
    S.mount("fig-1-2", {
      label: "同一项操作任务中的分工", ask: "都在放杯子。只换一样，什么可能跟着变？",
      controls: S.options("role", roles.map((r, i) => [i, r[3]]), 0, "只改一项"),
      height: w => w < 540 ? 265 : 180,
      pick(v, _, api) { selected = +v; api.update(); },
      draw(svg, W, H, api) {
        const small = W < 540;
        const parts = roles.map(([name, tool, desc], i) => {
          const x = small ? 62 : (i + .5) * W / 3, y = small ? 8 + 85 * i : 14;
          const label = (dy, v, cls) => text(svg, x, y + dy, v, cls, small ? "start" : "middle");
          const dot = el("circle", { cx: small ? 30 : x, cy: y + (small ? 35 : 12), r: 10 }, svg);
          const title = label(small ? 14 : 55, name, "");
          label(small ? 40 : 88, tool, "big");
          label(small ? 62 : 116, desc);
          return active => {
            set(dot, { fill: active ? "var(--cup)" : "var(--g2)" });
            set(title, { class: "t" + (active ? " b" : "") });
          };
        });
        return () => { parts.forEach((show, i) => show(selected === i)); api.say(roles[selected][4]); };
      }
    });
  }

  // 1.3　直接挪动杯子。示意机的关节始终准确跟踪目标，唯一变化是是否重新取图。
  function feedback() {
    let pos = 32, fresh = false;
    const choose = [["old", "只用开局画面"], ["new", "落手前重看"]];
    S.mount("fig-1-3", {
      label: "杯子换位置时，旧照片和新照片分别会让手伸到哪里", ask: "把桌上的杯子左右拖动，手会跟谁走？",
      height: () => 254, controls: S.options("camera", choose, 0, "使用的画面") + S.button("reset", "杯子归位"),
      act(_, api) { pos = 0; fresh = false; S.pick(api.root, "camera", "old"); api.update(); },
      pick(v, _, api) { fresh = v === "new"; api.update(); },
      draw(svg, W, H, api) {
        const scale = Math.min(5, (W - 116) / 100), X = x => W / 2 + scale * x;
        const right = X(50) + 32, left = X(-50) - 32, s = Math.min(1, W / 420);
        const grip = gripper(svg, 112), part = ghost(svg), actual = cup(svg);
        text(svg, left, 19, "给程序的画面", "b");
        text(svg, right, 19, "黄点是它瞄准的位置", "s", "end");
        el("path", { d: `M${left} 92H${right}M${left} 215H${right}`, class: "edge" }, svg);
        const line = el("path", { class: "ref" }, svg);
        const marker = el("g", {}, svg);
        el("circle", { r: 22, class: "hit" }, marker);
        el("circle", { r: 6, class: "knob" }, marker);
        const drag = (node, label, y) => S.drag(node, {
          label, value: () => `${pos}，杯子相对开局的示意位置`, at: () => [X(pos), y],
          move(x) { pos = clamp(Math.round((x - W / 2) / scale), -50, 50); api.update(); },
          nudge(dx, dy) { pos = clamp(pos + dx - dy, -50, 50); api.update(); }
        });
        drag(actual.node, "左右挪杯子", 215);
        drag(marker, "桌面上的杯子", 235);
        return () => {
          const aim = X(fresh ? pos : 0), dx = Math.abs(X(pos) - aim), size = 38 * s;
          part.place(aim, 92, size); actual.place(X(pos), 215, size);
          grip.place(aim, 208 - size * .4, size + 10 * s, s);
          set(marker, { transform: `translate(${X(pos)} 234)` });
          set(line, { d: `M${aim} 96V113` });
          for (const node of [actual.node, marker]) set(node, { "aria-valuemin": -50, "aria-valuemax": 50, "aria-valuenow": pos });
          api.say(!pos ? "杯子没挪过。用开局画面也能对准，一次对准还看不出程序会不会纠偏。" :
            fresh ? "落手前重新看了一眼，目标跟着杯子变了。手能对准，靠的是这次更新。至于夹得牢不牢，还得看接触。" :
            dx > size + 14 * s ? "手准确地跟到了旧位置，两个指尖之间却什么也没有。试试让它在落手前重看。" :
            "关节跟住了原目标，杯心却已偏离。还能不能夹起，要看偏差、手指间距和接触情况。");
        };
      }
    });
  }

  // 1.4　从俯视图拖动参考点，侧面和两爪由独立量控制。严格不等号用整数毫米判定。
  function score() {
    let x = 30, y = 30, z = 8, left = 100, right = 100;
    const choices = [["xy", "各差 3 cm"], ["edge", "恰在圆周"], ["high", "还在半空"], ["claw", "一只没松"]];
    S.mount("fig-1-4", {
      label: "给放杯结果判分", cls: "score-cup", ask: "把黄色参考点拖进圆里，还缺哪一项？",
      height: w => w < 560 ? 422 : 252,
      controls: choices.map(([id, name]) => S.button(id, name)).join("") + S.button("reset", "复位"),
      act(v, api) {
        [x, y, z, left, right] = ({
          edge: [21, 28, 0, 100, 100], high: [0, 0, 35, 100, 100], claw: [10, 5, 2, 100, 80],
        })[v] || [30, 30, 8, 100, 100];
        api.update();
      },
      draw(svg, W, H, api) {
        const narrow = W < 560, px = narrow ? W * .255 : W * .176, pz = narrow ? W * .745 : W * .492;
        const scale = Math.min(1.72, (narrow ? W / 4 - 13 : W * .153 - 8) / 49);
        const cy = 108;
        text(svg, px, 16, "俯视 · 水平距离", "b", "middle");
        text(svg, pz, 16, "侧视 · 高度差", "b", "middle");
        const circle = el("circle", { cx: px, cy, r: 35 * scale, class: "ref" }, svg);
        set(circle, { style: "fill:var(--g1)" });
        el("circle", { cx: px, cy, r: 3, fill: "var(--ink)" }, svg);
        const line = el("path", { class: "ink" }, svg);
        const area = Math.min(63, scale * 40), level = el("g", { transform: `translate(${pz} ${cy})` }, svg);
        el("rect", { x: -area, y: -15 * scale, width: 2 * area, height: 30 * scale, fill: "var(--g1)" }, level);
        el("path", { d: `M${-area} ${-15 * scale}h${2 * area}M${-area} ${15 * scale}h${2 * area}`, class: "ref" }, level);
        el("path", { d: `M${-area} 0h${2 * area}`, class: "edge" }, level);
        const knob = () => {
          const g = el("g", {}, svg);
          el("circle", { r: 21, class: "hit" }, g);
          el("circle", { r: 11, fill: "var(--cup)", stroke: "var(--ink)", "stroke-width": 1.5 }, g);
          el("circle", { r: 2, fill: "var(--ink)" }, g);
          return g;
        };
        const A = knob(), B = knob(), limit = v => clamp(Math.round(v), -45, 45);
        const XY = () => [px + x * scale, cy - y * scale], Z = () => [pz, cy - z * scale];
        const xyText = () => `${x} 毫米，纵向 ${y} 毫米`, zText = () => `${z} 毫米`;
        S.drag(A, {
          label: "俯视参考点，方向键移动", at: XY, value: xyText,
          move(u, v) { x = limit((u - px) / scale); y = limit((cy - v) / scale); api.update(); },
          nudge(du, dv) { x = limit(x + du); y = limit(y - dv); api.update(); }
        });
        S.drag(B, {
          label: "参考点高度差", at: Z, value: zText,
          move(_, v) { z = limit((cy - v) / scale); api.update(); },
          nudge(du, dv) { z = limit(z + du - dv); api.update(); }
        });
        const read = (u, v) => text(svg, u, v, "", "b", "middle");
        const a = read(px, 204), b = read(pz, 204), loc = text(svg, px, 226, "", "s", "middle");
        text(svg, pz, 226, "上下拖动", "s", "middle");
        const sliders = ["左爪", "右爪"].map((name, i) => {
          const lo = narrow ? 27 : W * .692, hi = W - 25, v = (narrow ? 270 : 50) + i * 93;
          const label = text(svg, lo, v, "", "b"), h = v + 28;
          const X = value => lo + value / 100 * (hi - lo);
          const get = () => i ? right : left;
          const change = value => { value = clamp(Math.round(value), 0, 100); if (i) right = value; else left = value; api.update(); };
          el("path", { d: `M${lo} ${h}H${hi}M${X(80)} ${h - 9}v18`, class: "ray" }, svg);
          text(svg, lo, h + 21, "0", "s", "middle");
          text(svg, X(80), h + 21, "0.8", "s", "middle");
          text(svg, hi, h + 21, "1", "s", "middle");
          const g = el("g", {}, svg);
          el("circle", { r: 20, class: "hit" }, g);
          el("circle", { r: 8, class: "knob" }, g);
          S.drag(g, { label: name + "请求值", at: () => [X(get()), h], value: () => (get() / 100).toFixed(2),
            move: u => change((u - lo) / (hi - lo) * 100), nudge: (du, dv) => change(get() + du - dv) });
          return ok => {
            const val = get() / 100;
            label.textContent = `${ok ? "✓" : "×"} ${name}　${val.toFixed(2)} ${ok ? ">" : "≤"} 0.8`;
            set(g, { transform: `translate(${X(get())} ${h})`, "aria-valuemin": 0, "aria-valuemax": 1, "aria-valuenow": val, "aria-valuetext": val.toFixed(2) });
          };
        });
        return () => {
          const { tests, pass, distance } = M.judge(x, y, z, left / 100, right / 100);
          [A, B].forEach((node, i) => set(node, { transform: `translate(${(i ? Z : XY)().join(" ")})`, "aria-valuemin": -45, "aria-valuemax": 45,
            "aria-valuenow": i ? z : x, "aria-valuetext": (i ? zText : xyText)() }));
          set(line, { d: `M${px} ${cy}L${XY().join(" ")}` });
          a.textContent = `${tests[0] ? "✓" : "×"} ${(distance / 10).toFixed(3)} cm`;
          b.textContent = `${tests[1] ? "✓" : "×"} ${Math.abs(z / 10).toFixed(1)} cm`;
          loc.textContent = `(${x / 10}, ${y / 10}) cm`;
          sliders.forEach((update, i) => update(tests[2 + i]));
          const failed = ["水平距离要小于 3.5 cm", "高度差要小于 1.5 cm", "左爪请求要大于 0.8", "右爪请求要大于 0.8"].filter((_, i) => !tests[i]);
          api.say(pass ? "<b>四项都过了。</b>这一步会记成功。把任一爪拖到 0.8，或把参考点放到圆周上，结果就会变。" :
            `<b>通过 ${4 - failed.length} / 4 项。</b>${failed.join("，")}。${distance === 35 ? "落在圆周上也不算。" : ""}`);
        };
      }
    });
  }


  function trace() {
    if (!sheet || record.length !== 179) return;
    let i = 152;
    S.mount("fig-1-5", {
      label: "第 15950 局的 179 帧夹爪记录", cls: "trace-cup", ask: "点一张截帧，或拖动圆点，对照动作和下一行记录",
      controls: S.button("back", "前一帧") + S.button("next", "后一帧") + S.button("release", "松手时") + S.button("last", "局末"),
      height: w => Math.min(108, (w - 25) / 8) + 271,
      act(v, api) { i = v === "last" ? 178 : v === "release" ? 152 : clamp(i + (v === "next" ? 1 : -1), 0, 178); api.update(); },
      draw(svg, W, H, api) {
        const step = (W + 5) / 6, top = H - 232;
        const change = value => { i = clamp(Math.round(value), 0, 178); api.update(); };
        const buttons = M.frames.map((n, j) => {
          const x = j * step, width = step - 5;
          photo(svg, x, 0, width, j);
          text(svg, x + width / 2, top - 13, `${n}`, "n", "middle");
          const g = el("rect", { x, width, y: 0, height: top, role: "button", tabindex: 0, "aria-label": `查看第 ${n} 帧`, class: "hit cup-frame" }, svg);
          g.addEventListener("click", () => change(n));
          g.addEventListener("keydown", e => { if (["Enter", " "].includes(e.key)) { e.preventDefault(); change(n); } });
          return el("path", { d: `M${x} ${top - 34}h${width}`, "stroke-width": 5 }, g);
        });
        const X = j => 38 + j / 178 * (W - 54), Y = v => top + 100 - v * 82;
        for (const v of [0, .8, 1]) {
          el("path", { d: `M38 ${Y(v)}H${W - 16}`, class: v === .8 ? "ref" : "hair" }, svg);
          text(svg, 26, Y(v) + 4, String(v), "s", "end");
        }
        el("path", { d: record.map((r, j) => `${j ? "L" : "M"}${X(j)} ${Y(r["state.right_gripper"])}`).join(""), class: "ink" }, svg);
        const marker = el("path", { stroke: "var(--accent-ink)", "stroke-width": 2 }, svg);
        const handle = el("g", {}, svg);
        el("rect", { x: 28, y: top, width: W - 30, height: 127, class: "hit" }, handle);
        const dot = el("circle", { r: 7.5, class: "knob" }, handle);
        const stamp = text(svg, W / 2, H - 99, "", "b", "middle");
        const readouts = ["右爪记录", "本行动作", "下一行记录"].map((name, j) => {
          const x = (j + .5) * W / 3;
          text(svg, x, H - 61, name, "", "middle");
          return text(svg, x, H - 32, "", "n b", "middle");
        });
        const locate = x => change((x - 38) / (W - 54) * 178);
        S.drag(handle, { label: "按方向键逐帧移动，按住 Shift 每次移动五帧", value: () => `${i} 帧`,
          at: () => null, move: locate, nudge: (dx, dy) => change(i + dx - dy) });
        handle.addEventListener("pointerdown", e => { if (!e.button) locate(new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x); });
        return () => {
          const { state, action, after } = M.pair(record, i);
          const x = X(i);
          set(handle, { "aria-valuemin": 0, "aria-valuemax": 178, "aria-valuenow": i, "aria-valuetext": `${i} 帧` });
          set(marker, { d: `M${x} ${top + 3}V${top + 109}` });
          set(dot, { cx: x, cy: Y(state) });
          buttons.forEach((tag, j) => set(tag, { stroke: i === M.frames[j] ? "var(--cup)" : "none" }));
          stamp.textContent = `第 ${i} 帧　${record[i].timestamp.toFixed(2)} 秒　${M.frames.includes(i) ? "有截帧" : "只有数值"}`;
          [state, action, after].forEach((value, j) => { readouts[j].textContent = value === null ? "局末" : value.toFixed(5); });
          const msg = after === null ? "这一局到头了，不能拿下一局的第一行来比。" :
            i === 152 ? "右爪动作已过 0.8，记录还没过。走到下一帧，上一行的动作值才出现在记录里。" :
            i === 153 ? "右爪记录重新超过 0.8。这一项能通过，两个参考点的坐标却不在表里。" :
            `右爪记录${state > .8 ? "超过了" : "没有超过"} 0.8。本行动作${action === after ? "等于" : "不等于"}下一帧的记录${state === action ? "，这一步数值没变" : ""}。`;
          api.say(msg);
        };
      }
    });
  }
  opening(); roles(); feedback(); score(); trace();
})();
