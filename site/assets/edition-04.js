// 图 4.1。两段示范互为镜像。换边时的中间线段经过圆心，标出首次接触。
(() => {
  const S = window.Stage;
  const objects = document.querySelector("#fig-4-1 .pan-can");
  if (!S || !objects) return;
  const {el, set, text} = S;
  const side = Number(objects.dataset.x), row = Number(objects.dataset.y);
  const end = Number(objects.dataset.start), radius = Number(objects.dataset.radius);
  const groups = ["first", "second"];
  let choice = [-1, -1];

  S.mount("fig-4-1", {
    label: "选出接近高罐和绕到罐后时手的位置",
    ask: "拖动第一处或第二处的实心点，试试把两位示范者的路线接起来。",
    controls: S.options("first", [["-1", "① 左"], ["1", "① 右"]], 0, "第一处的位置") +
      S.options("second", [["-1", "② 左"], ["1", "② 右"]], 0, "第二处的位置") +
      S.button("switch", "中途换边", true) + S.button("reset", "复原"),
    height: w => w < 480 ? 292 : 352,
    pick(value, group, api) {
      choice[groups.indexOf(group)] = Number(value);
      api.update();
    },
    act(name, api) {
      if (name === "reset") choice = [-1, -1];
      else choice[1] = -choice[0];
      api.update();
    },
    draw(svg, w, h, api) {
      const cx = w/2, k = Math.min((h - 30) / (2*end + 42), (w-22)/278);
      const cy = h/2 + 22*k, x = side*k, y = row*k;
      const path = (parent, d, color, size, dash = "") =>
        el("path", {d, fill: "none", stroke: color, "stroke-width": size,
          "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": dash || "none"}, parent);
      const ink = "var(--ink)", paper = "var(--paper)", gray = "var(--g3)";
      const route = sign => `M${cx} ${cy+end*k}L${cx+sign*x} ${cy+y}V${cy-y}L${cx} ${cy-end*k}`;
      for (const sign of [-1, 1]) path(svg, route(sign), gray, 1.8, "5 6");
      const scene = el("g", {transform: `translate(${cx} ${cy}) scale(${k})`}, svg);
      scene.append(objects.cloneNode(true));
      const front = path(svg, "", ink, 3);
      const blocked = path(svg, "", ink, 2.6, "3 5");
      const contact = el("g", {}, svg);
      el("circle", {r: 10, fill: paper}, contact);
      path(contact, "M-4 -4L4 4M4 -4L-4 4", ink, 2.8);
      el("circle", {cx, cy: cy+end*k, r: 4.5, fill: ink}, svg);
      text(svg, cx+16, cy+end*k+4, "起点", "s");
      text(svg, cx+32*k+8, cy-(end+21)*k+4, "黄杯", "b");

      const points = groups.map((group, i) => {
        const py = cy + (i ? -y : y);
        const label = i ? "②" : "①";
        const choose = sign => {choice[i] = sign; api.update();};
        for (const sign of [-1, 1]) {
          const px = cx+sign*x;
          el("circle", {cx:px, cy:py, r:8, fill:paper, stroke:gray, "stroke-width":2}, svg);
          text(svg, px + sign*28, py+5, label + (sign < 0 ? " 左" : " 右"), "b halo",
            sign < 0 ? "end" : "start");
          const spot = el("circle", {cx:px, cy:py, r:22, class:"hit", cursor:"pointer"}, svg);
          spot.addEventListener("click", () => choose(sign));
        }
        const handle = el("g", {"aria-valuemin":0, "aria-valuemax":1}, svg);
        el("circle", {r:12, fill:ink, stroke:paper, "stroke-width":2}, handle);
        el("circle", {r:22, class:"hit"}, handle);
        S.drag(handle, {
          label: i ? "第二处，选择罐子左侧或右侧" : "第一处，选择罐子左侧或右侧",
          at: () => [cx+choice[i]*x, py],
          move: px => choose(px < cx ? -1 : 1),
          nudge: (dx, dy) => choose(dx-dy > 0 ? 1 : -1),
          number: () => (choice[i]+1)/2,
          value: () => choice[i] < 0 ? "左边，跟甲走" : "右边，跟乙走",
        });
        handle.addEventListener("keydown", e => {
          if (e.key === "Home" || e.key === "End") {
            e.preventDefault();
            choose(e.key === "Home" ? -1 : 1);
          }
        });
        return () => {
          set(handle, {transform: `translate(${cx+choice[i]*x} ${py})`});
          S.pick(api.root, group, String(choice[i]));
        };
      });

      return () => {
        points.forEach(paint => paint());
        const [a, b] = choice;
        const r = radius / Math.hypot(side, row);
        const px = cx+a*x*r, py = cy+y*r;
        set(front, {d: a === b ? route(a) :
          `M${cx} ${cy+end*k}L${cx+a*x} ${cy+y}L${px} ${py}`});
        set(blocked, {d: a === b ? "" :
          `M${px} ${py}L${cx+b*x} ${cy-y}L${cx} ${cy-end*k}`});
        set(contact, {transform: `translate(${px} ${py})`, visibility: a === b ? "hidden" : "visible"});
        const first = a < 0 ? "左" : "右", second = b < 0 ? "左" : "右";
        api.say(a === b ?
          `<b>两次都选${first}边，整段能绕过去。</b>只改一处，看看两点之间的路。` :
          `<b>先${first}后${second}，中间一段撞上了高罐。</b>叉号是第一次碰到的位置，后面的虚线走不通。`);
      };
    },
  });
})();
