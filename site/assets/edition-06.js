// 图 6.1。固定十二分，把末次的分逐个移给前面的尝试。静态图保留两个极端。
(() => {
  const S = window.Stage;
  if (!S) return;
  const {el, set, text, clamp} = S;
  let last = 3;
  S.mount("fig-6-1", {
    label: "四次装红薯，十二分按不同方式分配",
    ask: "把第四行的圆点往左拖。每挪出一分，就能补齐上面一次。",
    controls: S.button("give", "挪出一分", true) + S.button("back", "移回一分") + S.button("reset", "复原"),
    height: () => 264,
    act(name, api) {
      if (name === "reset") last = 3;
      else last = clamp(last + (name === "give" ? -1 : 1), 0, 3);
      api.update();
    },
    draw(svg, w, h, api) {
      const unit = Math.min(104, (w-102)/4);
      const left = w/2 - 2*unit + 5;
      const names = ["拉开", "拿起", "放入", "关好"];
      names.forEach((name, j) => text(svg, left+(j+.5)*unit, 20, name, "b", "middle"));
      const rows = Array.from({length:4}, (_, i) => {
        const y = 47 + 42*i;
        text(svg, left-14, y+4, `第${i+1}次`, "s", "end");
        const score = text(svg, left+unit*4+8, y+4, "", "b");
        const cells = names.map((_, j) => {
          const x = left+(j+.5)*unit;
          const box = el("rect", {x:left+unit*j+3, y:y-13, width:unit-6, height:26, rx:4}, svg);
          const tick = el("path", {d:`M${x-6} ${y}l4 4l8 -8`, fill:"none",
            stroke:"var(--cup-in)", "stroke-width":2.25, "stroke-linejoin":"round", "stroke-linecap":"round"}, svg);
          return filled => {
            set(box, {fill:filled ? "var(--cup)" : "var(--g1)"});
            set(tick, {visibility:filled ? "visible" : "hidden"});
          };
        });
        return n => {
          score.textContent = `${n} 分`;
          cells.forEach((paint, j) => paint(j<n));
        };
      });

      const x = () => left+last*unit;
      const handle = el("g", {"aria-valuemin":0, "aria-valuemax":3}, svg);
      el("circle", {r:11, fill:"var(--paper)", stroke:"var(--ink)", "stroke-width":1.6}, handle);
      el("path", {d:"M-2 -3l-3 3l3 3M2 -3l3 3l-3 3", class:"ink"}, handle);
      el("rect", {x:-20, y:-20, width:40, height:40, class:"hit"}, handle);
      const change = n => {last = clamp(Math.round(n), 0, 3); api.update();};
      S.drag(handle, {
        label: "第四次保留几分，向左把分数移给前三次", at: () => [x(), 173],
        move: px => change((px-left)/unit), nudge: (dx,dy) => change(last+dx-dy),
        number: () => last, value: () => `第四次 ${last} 分，合计做完 ${3-last} 次`,
      });
      handle.addEventListener("keydown", e => {
        if (e.key === "Home" || e.key === "End") {
          e.preventDefault();
          change(e.key === "Home" ? 0 : 3);
        }
      });
      text(svg, w/2, 218, "合计 12 / 16 分　平均进度 75%", "", "middle");
      const full = text(svg, w/2, 251, "", "big", "middle");
      return () => {
        const finished = 3 - last;
        rows.forEach((paint, i) => paint(i === 3 ? last : i < finished ? 4 : 3));
        set(handle, {transform: `translate(${x()} 173)`});
        full.textContent = `做完 ${finished} 次，成功率 ${finished*25}%`;
        api.root.querySelector('[data-do="give"]').disabled = last === 0;
        api.root.querySelector('[data-do="back"]').disabled = last === 3;
        const msg = finished === 0 ? "四次都只差最后一步。<b>一次也没关好炸篮。</b>" :
          last === 0 ? "<b>前三次全做完了。</b>第四次连炸篮都没拉开，平均进度仍是 75%。" :
          `<b>已经有 ${finished} 次做完。</b>第四次停在“${names[last-1]}”这一步之后，平均进度仍是 75%。`;
        api.say(msg);
      };
    },
  });
})();
