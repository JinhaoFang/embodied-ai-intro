// 图 2.1。所有长度以桌边为基准，只比较车心、臂端与杯心的水平距离。
(() => {
  const S = window.Stage;
  const car = document.querySelector("#fig-2-1 .pan-cart");
  if (!S || !car) return;
  const {el, set, text, clamp} = S;
  const nose = Number(car.dataset.nose), reach = Number(car.dataset.reach);
  const scale = w => Math.min(3.85, (w - 24) / 144);
  let distance = 40, depth = 25;

  S.mount("fig-2-1", {
    label: "侧面看小车伸手取杯，比较水平距离",
    ask: "把车向右拖近桌子。够到以后，再把黄杯往桌里推。",
    controls: S.button("near", "车头贴桌边", true) +
      S.button("deep", "把杯子推到 45 厘米") + S.button("reset", "复原"),
    height: w => Math.round(93 + 66 * scale(w)),
    act(name, api) {
      if (name === "near") distance = nose;
      if (name === "deep") depth = 45;
      if (name === "reset") { distance = 40; depth = 25; }
      api.update();
    },
    draw(svg, w, h, api) {
      const k = scale(w), floor = h - 37;
      const edge = w / 2 + 11 * k, table = floor - 34 * k, arm = floor - 58 * k;
      const axle = () => edge - distance * k, center = () => edge + depth * k;
      const a = text(svg, w * .25, 18, "", "b", "middle");
      const b = text(svg, w * .75, 18, "", "b", "middle");
      const line = (d, cls = "edge") => el("path", {d, class: cls}, svg);
      line(`M5 ${floor}H${w - 5}`);
      el("rect", {x: edge, y: table, width: w - 5 - edge, height: floor - table, class: "table"}, svg);
      line(`M${edge} ${floor}V${table}H${w - 5}`);
      const rule = line("");
      const guides = line("", "ref");
      const gap = line("", "ink");
      const tip = el("circle", {r: 6, fill: "none", stroke: "var(--ink)", "stroke-width": 1.6}, svg);
      text(svg, w/2, h-10, `从车心最多往前伸 ${reach} 厘米`, "b", "middle");

      const body = el("g", {"aria-valuemin": 0, "aria-valuemax": 60 - nose}, svg);
      const vehicle = car.cloneNode(true);
      body.append(vehicle);
      set(vehicle, {transform: `scale(${k})`});
      el("rect", {x: -20*k, y: -25*k, width: 40*k, height: 27*k, class: "hit"}, body);
      const glass = el("g", {"aria-valuemin": 15, "aria-valuemax": 50}, svg);
      S.cup(glass).place(0, 0, 13*k);
      const hitW = Math.max(44, 17*k);
      el("rect", {x: -hitW/2, y: -hitW+4, width: hitW, height: hitW, class: "hit"}, glass);
      const moveCar = n => { distance = clamp(Math.round(n), nose, 60); api.update(); };
      const moveCup = n => { depth = clamp(Math.round(n), 15, 50); api.update(); };
      S.drag(body, {
        label: "移动车身，向右靠近桌边",
        at: () => [axle(), floor], move: x => moveCar((edge - x) / k),
        nudge: (x, y) => moveCar(distance - x + y),
        number: () => 60 - distance, value: () => `车心距桌边 ${distance} 厘米`,
      });
      S.drag(glass, {
        label: "移动杯子，向右远离桌边",
        at: () => [center(), table], move: x => moveCup((x - edge) / k),
        nudge: (x, y) => moveCup(depth + x - y),
        number: () => depth, value: () => `杯心距桌边 ${depth} 厘米`,
      });
      for (const [node, fn, start, end] of [[body, moveCar, 60, nose], [glass, moveCup, 15, 50]]) {
        node.addEventListener("keydown", e => {
          if (e.key !== "Home" && e.key !== "End") return;
          e.preventDefault();
          fn(e.key === "Home" ? start : end);
        });
      }

      return () => {
        const x = axle(), c = center(), end = x + k * reach;
        const delta = distance + depth - reach;
        a.textContent = `车心距桌边 ${distance} 厘米`;
        b.textContent = `杯心距桌边 ${depth} 厘米`;
        set(body, {transform: `translate(${x} ${floor})`});
        set(glass, {transform: `translate(${c} ${table})`});
        set(rule, {d: `M${x} 43V35H${c}V43M${edge} 31V44`});
        set(guides, {d: `M${x} 44V${arm-6*k}M${edge} 44V${table}M${c} 44V${table-16*k}`});
        set(gap, {d: `M${end} ${arm+11}H${c}`, visibility: delta ? "visible" : "hidden"});
        set(tip, {cx: end, cy: arm, visibility: delta ? "hidden" : "visible"});
        const result = delta > 0 ? `还差 ${delta} 厘米` :
          delta === 0 ? "刚好够到杯心" : `够得到，伸到最长会超过杯心 ${-delta} 厘米`;
        const note = delta > 0 && depth > reach - nose ?
          `车头贴到桌边，手最多也只能伸进 ${reach - nose} 厘米。` :
          delta > 0 ? `车还能往前开 ${distance-nose} 厘米。` :
          "这里只检查能否够到，还得看手指能不能夹稳。";
        api.say(`从车心到杯心共 ${distance + depth} 厘米，<b>${result}。</b>${note}`);
      };
    },
  });
})();
