// 只记录看过的地标。转动镜头不会使车换位置，也不会抹去先前的观察。
(() => {
  const S = window.Stage;
  if (!S) return;
  const {el, text, set} = S;
  const wall = "var(--g1)", rim = "var(--g4)", ink = "var(--ink)";
  let view = "door", square = true, seen = false;

  function object(g, item, x, y, k, isSquare) {
    const p = el("g", {transform: "translate(" + x + " " + y + ") scale(" + k + ")"}, g);
    const rect = (x,y,width,height,fill,rx=0) => el("rect", {x,y,width,height,fill,rx}, p);
    if (item === "door") {
      rect(-30,-55,60,110,rim);
      rect(-26,-51,52,106,wall);
      rect(4,4,16,4,ink,2);
    } else if (item === "lamp") {
      rect(-6,-15,12,30,rim,2);
      rect(-9,-10,18,17,wall,3);
    } else {
      if (isSquare) { rect(-16,-16,32,32,rim); rect(-12,-12,24,24,wall); }
      else el("circle", {r:16, fill:wall, stroke:rim, "stroke-width":4}, p);
      el("path", {d:"M0 -14V14M-14 0H14", stroke:rim, "stroke-width":2}, p);
    }
  }

  S.mount("fig-8-1", {
    label: "根据相机画面排除不可能的停车点",
    ask: "车停在一扇门前。试着往右看，再往左看。转回门口时还记得刚才的线索吗？",
    height: w => w < 540 ? 340 : 302,
    controls: S.options("look", [["window", "看左侧"], ["door", "看正前"], ["lamp", "看右侧"]], 1, "相机朝向")
      + S.button("swap","换个停车点") + S.button("reset", "复原"),
    pick(v, group, api) { view = v; if (view === "window") seen = true; api.update(); },
    act(name, api) {
      square = name === "reset" || !square;
      seen = false;
      view = "door";
      S.pick(api.root, "look", view);
      api.update();
    },
    draw(svg, w, h, api) {
      const wide = w >= 540, width = wide ? w * .65 : w;
      const k = Math.min(wide ? 1.35 : .92, (width - 14) / 350), y = wide ? 122 : 85;
      text(svg, width/2, 20, "墙面图 · 散点是可能的停车点", "b", "middle");
      el("path",{d:"M5 " + (y+55*k) + "H" + (width-5),stroke:rim,fill:"none"},svg);
      const candidates = [false, true].map((sq,i) => {
        const x = width / 2 + (i ? 91 : -91) * k;
        object(svg,"door",x,y,k);
        object(svg,"lamp",x+60*k,y-15*k,k);
        object(svg,"window",x-60*k,y-15*k,k,sq);
        const dots = S.cloud(svg, {n:54, size:3.1});
        dots.set(x, y+55*k+24, 10, 5);
        return dots.node;
      });
      const cx = wide ? width + (w-width)/2 : w/2;
      const cy = wide ? y : 260;
      text(svg,cx,wide ? 20 : 192,"此刻的镜头","b","middle");
      el("path", {d: "M-62 -43V-58H-47M47 -58H62V-43M62 43V58H47M-47 58H-62V43",
        transform:"translate(" + cx + " " + cy + ")", stroke:rim, fill:"none"},svg);
      const image = el("g",{},svg);
      const note = text(svg,cx,wide ? 225 : 337,"","", "middle");
      return () => {
        const observed = square ? "方窗" : "圆窗";
        image.replaceChildren();
        object(image,view,cx,cy,view === "door" ? .9 : 1.7,square);
        let label = view === "door" ? "正前方的门" : view === "lamp" ? "右边的壁灯" : "左边的" + observed;
        note.textContent = label;
        candidates.forEach((node,i) => set(node,{visibility: !seen || !!i === square ? "visible" : "hidden"}));
        api.say(seen ? (view === "window" ? "看见了" : "车没动，刚才看见过") + observed +
          "。只有<b>" + (square ? "右" : "左") + "边</b>的停车点符合这条线索。" :
          "两处都能看到一样的" + (view === "door" ? "门" : "灯") + "，<b>两个停车点都还可能。</b>");
      };
    }
  });
})();
