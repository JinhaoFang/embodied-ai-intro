// 图 5.1。左侧固定为抬起杯子的预测。右侧是可遮挡的假想相机画面。
(() => {
  const S = window.Stage;
  if (!S) return;
  const {el, set, text, clamp} = S;
  let view = 0, raised = false;
  const views = ["看不见杯子和指尖", "看见指尖，桌面被挡住", "看见手和桌面"];
  S.mount("fig-5-1", {
    label: "对照预测与执行后相机能看到的结果",
    ask: "往下拖挡板，先露出手，再露出桌面。换一次抓取，预测还一样吗？",
    controls: S.button("hand", "只看手") + S.button("all", "看全场", true) +
      S.button("swap", "换一次抓取") + S.button("reset", "复原"),
    height: () => 282,
    act(name, api) {
      if (name === "hand") view = 1;
      if (name === "all") view = 2;
      if (name === "swap") raised = !raised;
      if (name === "reset") { view = 0; raised = false; }
      api.update();
    },
    draw(svg, w, h, api) {
      const left = w/4, right = 3*w/4, half = Math.min(152, w/4-8);
      const levels = [68, 150, 232];
      for (const x of [left, right]) {
        text(svg, x, 20, x === left ? "模型预想" : "桌边相机", "b", "middle");
        el("rect", {x:x-half, y:219, width:half*2, height:8, class:"table"}, svg);
        el("path", {d:`M${x-half} 219h${half*2}`, class:"edge"}, svg);
        S.gripper(svg, 37).place(x, 122, 36, 1.1);
      }
      const predicted = S.ghost(svg);
      predicted.place(left, 136, 40);
      const observed = S.cup(svg);
      text(svg, left, 258, "预计杯子离桌", "s", "middle");
      const curtain = el("g", {"aria-valuemin":0, "aria-valuemax":2,
        "aria-orientation":"vertical"}, svg);
      const panel = el("rect", {x:-half, y:0, width:half*2, fill:"var(--g1)"}, curtain);
      el("path", {d:`M${-half} 0H${half}`, class:"edge"}, curtain);
      el("rect", {x:-24, y:-9, width:48, height:18, rx:9, fill:"var(--paper)",
        stroke:"var(--ink-2)", "stroke-width":1.5}, curtain);
      el("path", {d:"M-7 -2H7M-7 2H7", class:"ink"}, curtain);
      el("rect", {x:-half, y:-18, width:half*2, height:44, class:"hit"}, curtain);
      const caption = text(svg, right, 258, "", "b", "middle");
      const show = n => {view = clamp(Math.round(n), 0, 2); api.update();};
      S.drag(curtain, {
        label: "移动挡板，向下看得更多", at: () => [right, levels[view]],
        move: (_, y) => show((y-levels[0])/82),
        nudge: (dx,dy) => show(view+dx+dy),
        number: () => view, value: () => views[view],
      });
      curtain.addEventListener("keydown", e => {
        if (e.key === "Home" || e.key === "End") {
          e.preventDefault();
          show(e.key === "Home" ? 0 : 2);
        }
      });
      return () => {
        observed.place(right, raised ? 136 : 219, 40);
        set(panel, {height: 266-levels[view]});
        set(curtain, {transform: `translate(${right} ${levels[view]})`});
        caption.textContent = view === 0 ? "挡板后面看不见" :
          view === 1 ? "只露出手" : "手和桌面都可见";
        const trial = raised ? "第二次" : "第一次";
        const feedback = view === 0 ? "指尖和桌面都被挡住了。<b>还不能判断拿到没有。</b>" :
          raised ? "<b>相机看见黄杯跟着手离开桌面。</b>这一刻与预测相符，还要留意运送中会不会滑落。" :
          view === 1 ? "<b>手指之间空着。</b>现在还看不出杯子去了哪里，再往下看看。" :
          "<b>手抬起来了，黄杯还在桌上。</b>实际画面推翻了预测，应先重新找准杯子。";
        api.say(`${trial}抓取。${feedback}`);
      };
    },
  });
})();
