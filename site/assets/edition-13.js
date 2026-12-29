// 只切换 CSV 里同一批难例的两组记录，不在浏览器重做实验。
(() => {
  const S = window.Stage, data = document.querySelector("#fig-13-1 .bc-episodes");
  if (!S || !data) return;
  const rows = data.dataset.pairs.split(";").map(line => line.split(",").map(Number));
  const {el, set, text, clamp} = S;
  const labels = ["补专家的位置", "补模仿者的位置", "换掉其中六条"];
  let middle = false, index = 0;
  S.mount("fig-13-1", {
    label:"比较同一批超时局，从头重跑与从走偏处继续的结果",
    ask:"让三辆车都从走过头的地方接手。拖动标记，能找到三辆都回来的一局吗？",
    controls:S.options("start", [["all","从起点重跑"],["mid","从走偏处接手"]], 0, "从哪里出发")
      + S.button("third","接手第 3 局",true) + S.button("reset","复原"),
    height:() => 279,
    pick(v,g,api){ middle = v === "mid"; api.update(); },
    act(v,api){
      index = rows.findIndex(r => r[0] === 3);
      middle = v === "third";
      S.pick(api.root, "start", middle ? "mid" : "all");
      api.update();
    },
    draw(svg,w,h,api) {
      const left = 16, dx = (w - left * 2) / (rows.length - 1), x = i => left + i * dx;
      const r = Math.min(dx * .31, 5.5), barY = 213;
      const bars = labels.map((label,j) => {
        const y = 20 + j * 60;
        text(svg, 5, y, label, "b");
        const count = text(svg, w - 5, y, "", "b", "end");
        const glyphs = rows.map((row,i) => {
          const group = el("g", {transform:`translate(${x(i)} ${y + 24})`}, svg);
          const ok = el("circle", {r,fill:"var(--d-blue)"}, group);
          const fail = el("path",{d:`M${-r} ${-r}L${r} ${r} M${r} ${-r}L${-r} ${r}`,
            stroke:"var(--d-verm)", "stroke-width":2, "stroke-linecap":"round"},group);
          const focus = el("circle",{r:r + Math.min(3,dx*.15),stroke:"var(--ink)",fill:"none"}, group);
          return (result,selected) => {
            set(ok,{visibility:result?"visible":"hidden"});
            set(fail,{visibility:result?"hidden":"visible"});
            set(focus,{visibility:selected?"visible":"hidden"});
          };
        });
        return {count,glyphs};
      });
      el("path",{d:`M${left} ${barY}H${w-left}`, stroke:"var(--g3)"},svg);
      rows.forEach((_,i)=>el("circle",{cx:x(i),cy:barY,r:1.8,fill:"var(--g4)"},svg));
      const handle = el("g",{"aria-valuemin":1, "aria-valuemax":rows.length},svg);
      el("rect",{x:-20,y:-22,width:40,height:44,class:"hit"},handle);
      el("circle",{r:10,stroke:"var(--ink)", fill:"var(--paper)", "stroke-width":1.6},handle);
      el("path",{d:"M-2 -4l-4 4 4 4M2 -4l4 4 -4 4",stroke:"var(--ink)",fill:"none"},handle);
      const detail = text(svg,w/2,257,"","b","middle");
      const select = n => {index=clamp(Math.round(n),0,rows.length-1);api.update();};
      S.drag(handle,{label:"选一局对照",at:()=>[x(index),barY],
        move:px=>select((px-left)/dx),nudge:(a,b)=>select(index+a-b),
        number:()=>index+1,value:()=>`第 ${rows[index][0]} 局，原车在第 ${rows[index][1]} 步走过头`});
      handle.addEventListener("keydown",e=>{
        if(e.key==="Home"||e.key==="End"){e.preventDefault();select(e.key==="Home"?0:rows.length-1);}
      });
      return () => {
        const offset = middle ? 5 : 2;
        bars.forEach(({count,glyphs},j) => {
          let n = 0;
          rows.forEach((row,i)=>{n+=row[offset+j];glyphs[i](row[offset+j], i===index);});
          count.textContent = `本局${rows[index][offset+j]?"成功":"超时"} · 共 ${n} / ${rows.length}`;
        });
        set(handle,{transform:`translate(${x(index)} ${barY})`});
        const [id,step] = rows[index];
        detail.textContent = `第 ${id} 局 · ${middle?"原车走完 "+step+" 步后接手":"从头重跑"}`;
        const recovered = labels.filter((_,j)=>rows[index][offset+j]);
        const note = recovered.length === 3 ? "三辆都进了圈。" : "成功的教法只有" + recovered.join("、") + "。";
        api.say(`第 ${id} 局，${note} ` + (middle
          ? "这 22 个残局分别救回 1、22、6 局。"
          : "整局重跑分别赢了 21、22、22 局。后两种教法仍分不出高下。"));
      };
    }
  });
})();
