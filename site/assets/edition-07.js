// 同一张桌子只画一次。坐标沿所选正方向算，向右转手不改变目标点。
(() => {
  const S = window.Stage;
  if (!S) return;
  const {el, set, text} = S;
  const ink = "var(--ink)", gray = "var(--g4)";
  let x = 60, right = false;
  const hand = () => right ? [x - 50, 20] : [20, 50 - x];
  const position = a => "（" + a.join("，").replaceAll("-", "−") + "）";
  const scale = w => Math.min(5.1, ((w >= 620 ? w - 275 : w) - 42) / 80);

  S.mount("fig-7-1", {
    label: "房间、相机和手给同一枚圆片量位置。单位为厘米",
    ask: "先转动手腕，再左右拖一拖圆片。哪一行的正方向变了？",
    height: w => Math.ceil(60 * scale(w)) + (w < 620 ? 149 : 44),
    controls: S.options("wrist", [["up", "手朝上"], ["right", "手朝右"]], 0, "手腕朝向")
      + S.button("align", "圆片移到手的正上方") + S.button("reset", "复原"),
    pick(v, group, api) { right = v === "right"; api.update(); },
    act(name, api) {
      if (name === "align") x = 50;
      else { x = 60; right = false; S.pick(api.root, "wrist", "up"); }
      api.update();
    },
    draw(svg, w, h, api) {
      const wide = w >= 620, k = scale(w), l = (w - (wide ? 275 : 0) - 80 * k) / 2;
      const X = u => l + k * u, Y = v => 15 + k * (60 - v);
      const line = (g, d, stroke, weight = 1) => el("path", {d, stroke, "stroke-linecap": "round",
        "stroke-linejoin": "round", "stroke-width": weight, fill: "none"}, g);
      for (let i = 0; i <= 80; i += 10) line(svg, "M" + X(i) + " " + Y(0) + "V" + Y(60), "var(--g1)");
      for (let i = 0; i <= 60; i += 10) line(svg, "M" + X(0) + " " + Y(i) + "H" + X(80), "var(--g1)");
      const guide = line(svg, "", gray, 1.5);
      set(guide, {"stroke-dasharray": "3 4"});
      function axes(u, v, rotations) {
        const g = el("g", {transform: "translate(" + X(u) + " " + Y(v) + ")"}, svg);
        const dirs = el("g", {}, g), len = Math.min(36, k * 5);
        for (const a of rotations) {
          const p = line(dirs, "M0 0H" + len + "l-5 -3m5 3l-5 3", ink, 1.8);
          set(p, {transform: "rotate(" + a + ")"});
        }
        el("circle", {r: 3.8, fill: ink}, g);
        return dirs;
      }
      axes(0, 0, [0, -90]);
      axes(40, 50, [0, 90]);
      const wrist = axes(50, 20, [-90, 180]);
      text(svg, X(0), Y(0) + 19, "房间原点", "b");
      text(svg, X(40) - 12, Y(50) + 4, "相机正下方", "b halo", "end");
      text(svg, X(50), Y(20) + 24, "手", "b halo", "middle");
      const tx = wide ? X(80) + 43 : Math.max(4, w / 2 - 123);
      const top = wide ? 30 * k - 50 : Y(0) + 47;
      const edge = wide ? w - l : w - tx;
      text(svg, tx, top, "起点", "s");
      text(svg, tx + 67, top, "正方向", "s");
      text(svg, edge, top, "读数（厘米）", "s", "end");
      const rows = ["房间", "相机", "手"].map((name, i) => {
        const y = top + (i + 1) * (wide ? 42 : 27);
        text(svg, tx, y, name, "b");
        return [text(svg, tx + 67, y, ""), text(svg, edge, y, "", "b", "end")];
      });
      const disk = el("g", {"aria-valuemin": 5, "aria-valuemax": 75}, svg);
      el("circle", {r: 21, class: "hit"}, disk);
      el("circle", {r: 13, class: "cup-body", stroke: "var(--cup-shade)"}, disk);
      line(disk, "M-4 -3L-7 0L-4 3M4 -3L7 0L4 3", "var(--cup-in)", 1.7);
      const change = value => { x = S.clamp(Math.round(value), 5, 75); api.update(); };
      S.drag(disk, {label: "圆片在房间里向右几厘米", at: () => [X(x), Y(40)],
        move: px => change((px - l) / k), nudge: (dx, dy) => change(x + dx - dy),
        number: () => x, value: () => x + " 厘米，手上读作" + position(hand())});
      disk.addEventListener("keydown", e => {
        if (["Home", "End"].includes(e.key)) { e.preventDefault(); change(e.key === "Home" ? 5 : 75); }
      });
      return () => {
        set(wrist, {transform: "rotate(" + (right ? 90 : 0) + ")"});
        set(disk, {transform: "translate(" + X(x) + " " + Y(40) + ")"});
        const H = "H" + X(x), V = "V" + Y(40);
        set(guide, {d: "M" + X(50) + " " + Y(20) + (right ? H + V : V + H)});
        [[x, 40], [x - 40, 10], hand()].forEach((pair, i) => {
          rows[i][0].textContent = ["右、上", "右、下", right ? "右、上" : "上、左"][i];
          rows[i][1].textContent = position(pair);
        });
        const d = Math.abs(x - 50);
        const dx = !d ? "前后相差为零" : "圆片在手的" + (x < 50 ? "后方" : "前方") + d + " 厘米";
        const dy = !d ? "左右相差为零" : "还要往" + (x < 50 ? "左" : "右") + d + " 厘米";
        api.say(right ? "手朝右，<b>" + dx + "</b>，还要往手的左边走 20 厘米。"
          : "手朝上，往前走 20 厘米，<b>" + dy + "</b>。横向距离记在第二项里。");
      };
    }
  });
})();
