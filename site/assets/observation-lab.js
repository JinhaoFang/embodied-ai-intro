// 从章内图定位，脚本未执行时原图与正文保持完整。
(() => {
  const data = JSON.parse(document.getElementById("experiment-data").textContent);
  const byId = id => document.getElementById(id);
  const range = (id, label, min, max, step, value) =>
    `<label class="ob-row">${label}<input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"><output for="${id}"></output></label>`;

  function mount(anchor, id, title, controls, guide, render) {
    const fig = byId(anchor);
    const lab = document.createElement("div");
    lab.id = id;
    lab.className = "ob-lab";
    lab.role = "group";
    lab.setAttribute("aria-label", title);
    lab.innerHTML = `<div class="ob-title"><div><small>随文实验　/　${anchor.slice(4).replace("-", ".")}</small><strong>${title}</strong></div><button type="button">重置</button></div>
      ${controls}<div class="ob-live" aria-live="polite" aria-atomic="true"></div><details><summary>试一试</summary>${guide}</details>`;
    fig.before(lab);
    const update = () => render(lab.querySelector(".ob-live"), lab);
    const choices = [...lab.querySelectorAll("[data-value]")];
    function choose(button) {
      for (const x of choices) x.setAttribute("aria-pressed", String(x === button));
    }
    choices.forEach(button => button.onclick = () => { choose(button); update(); });
    const reset = () => {
      for (const x of lab.querySelectorAll("input")) x.value = x.defaultValue;
      choose(choices[0]);
      update();
    };
    lab.querySelector("button").onclick = reset;
    lab.oninput = update;
    reset();
    // 同一概念保留可放大的原图供公式核对和静态阅读。
    const more = document.createElement("details");
    more.className = "ob-static";
    more.innerHTML = `<summary>展开图 ${anchor.slice(4).replace("-", ".")} 与计算依据</summary>`;
    fig.before(more); more.append(fig);
    const follow = () => { if (location.hash === "#" + anchor) more.open = true; };
    follow();
    addEventListener("hashchange", follow);
    if (location.hash === "#" + id) lab.scrollIntoView();
  }
  const selected = lab => lab.querySelector('[aria-pressed="true"]').dataset.value;
  const options = values => '<div class="ob-options">' + values.map(s => `<button type="button" data-value="${s}">${s}</button>`).join("") + "</div>";
  const metrics = items => '<div class="ob-metrics">' + items.map(([key,value])=>`<span>${key}<b>${value}</b></span>`).join("") + "</div>";
  const explain = (text, note) => `<div class="ob-feedback">${text}</div><div class="ob-note">${note}</div>`;
  const bar = (label, value, n, color) => `<div class="ob-pair"><b>${value} / ${n}</b>${label}<div class="ob-strip"><i style="width:${100*value/n}%;background:${color}"></i></div></div>`;

  if(byId("fig-13-2")){
    const rows=data[0], budgets=[...new Set(rows.map(r=>r.episodes))];
    mount("fig-13-2","rewards","哪种奖励让机器人停在杯旁？", options(["稀疏","靠近给分","势函数塑形"])+range("budget","训练局数",0,budgets.length-1,1,3),
      "先固定 400 局，换奖励。然后选“稀疏”，增加训练预算。两次比较各能支持什么结论？",(out,lab)=>{
        const e=budgets[+byId("budget").value], r=rows.find(r=>r.episodes===e && r.reward===selected(lab));
        byId("budget").nextElementSibling.value=e+" 局";
        byId("budget").setAttribute("aria-valuetext",e+" 局");
        out.innerHTML=metrics([["成功",r.success+" / "+r.seeds],["平均逗留",r.mean_hover_steps+" 步"],["成功局平均",r.mean_success_steps===null?"无成功局":r.mean_success_steps+" 步"]])+
          explain("每个种子训练后只评一次贪心策略。逗留包括在附近不动的情形，单看这个数不能还原轨迹。","网格模型 · 种子 1–50。切换预先计算的对照结果，训练过程没有在浏览器中重跑。");
      });
  }
  if(byId("fig-14-3")){
    const bins=[...new Set(data[0].map(r=>r.bins))];
    mount("fig-14-3","criteria","到过目标，就算停稳了吗？",options(["0.25 mm","1 mm"])+range("bin-index","动作档数",0,bins.length-1,1,5),
      "先选 128 档和 0.25 mm。两条结果相差多少局？档数不变，放宽容差后再比一次。",(out,lab)=>{
        const b=bins[+byId("bin-index").value], t=parseFloat(selected(lab));
        const [last,held]=data.map(rows=>rows.find(r=>r.bins===b&&r.tolerance_mm===t));
        if(last.episodes!==held.episodes||held.success>last.success) throw Error("判据或样本不匹配");
        byId("bin-index").nextElementSibling.value=b+" 档";
        byId("bin-index").setAttribute("aria-valuetext",b+" 档");
        out.innerHTML=bar("第 40 步合格",last.success,last.episodes,"var(--teal)")+
          bar("末五步全合格",held.success,held.episodes,"var(--accent-ink)")+
          explain(`有 ${last.success-held.success} 局在最后一步达标，但第 36–39 步中至少有一步超出容差。`,"同一批一维模拟轨迹 · 种子 1–200。只改变判分窗口，五步合格也不能保证以后一直稳定。");
      });
  }
})();
