// 两个假设技能，语言分固定，比较可供性判断的影响。
(() => {
  const S=window.Stage;
  if (!S) return;
  const {el,text,set,options,button}=S;
  const ink="var(--ink)", mid="var(--g4)", yellow="var(--cup)";
  let state="far";
  S.mount("fig-18-1",{
    label:"海绵的位置、技能的可行性估计与选择",
    ask:"把海绵放到手边，或者让相机漏看它。机器人会先做什么？",
    controls:options("sponge",[["far","在水池边"],["near","在手边"],["miss","在手边却没看见"]],0,"海绵的位置与观测")+button("reset","复原"),
    pick(value,group,api){state=value;api.update();},
    act(name,api){state="far"; S.pick(api.root,"sponge",state);api.update();},
    height:()=>314,
    draw(svg,w,h,api){
      const group=x=>el("g",{transform:"translate("+x+" 0)"},svg);
      const path=(g,d,sw=2,stroke=ink)=>el("path",{d,fill:"none",stroke,"stroke-width":sw,"stroke-linecap":"round"},g);
      const center=(x,y,s)=>text(svg,x,y,s,"","middle");
      const hand=group(w*.24),sink=group(w*.77);
      path(hand,"M-10 106V89H10V106M-21 88H21M-19 84V64L-11 54M19 84V64L11 54",4);
      path(svg,"M1 108H"+(w-1),1,mid);
      center(w*.24,18,"夹爪前"); center(w*.77,18,"水池边");
      el("rect",{x:-44,y:28,width:88,height:58,rx:12,fill:"var(--g1)",stroke:mid},sink);
      el("circle",{cx:24,cy:57,r:7,fill:"none",stroke:mid},sink);
      const sponge=group(0);
      el("rect",{x:-17,y:33,width:34,height:21,rx:5,fill:yellow,stroke:ink},sponge);
      for (const [x,y] of [[-11,39],[1,43],[11,47],[-7,49],[10,38]])
        el("circle",{cx:x,cy:y,r:1.7,fill:"var(--cup-in)"},sponge);
      const mask=el("line",{x1:-20,y1:56,x2:19,y2:29,stroke:ink,"stroke-width":2},sponge);
      text(svg,0,137,"候选技能","b");
      text(svg,w,137,"语言分 × 做成的把握","", "end");
      const rows=["拿起","去找"].map((name,i)=>{
        const y=169+i*79;
        const label=text(svg,0,y,name,"b");
        const score=text(svg,w,y,"","n","end");
        el("rect",{x:0,y:y+12,width:w,height:12,fill:"var(--g1)"},svg);
        const bar=el("rect",{x:0,y:y+12,height:12},svg);
        const dot=el("circle",{cy:y+18,r:4,fill:yellow},svg);
        return (fit,can,wins)=>{
          const joint=fit*can;
          label.textContent=name+(wins?"  ·  先做":"");
          score.textContent=fit.toFixed(2)+" × "+can.toFixed(2)+" = "+joint.toFixed(2);
          set(bar,{width:w*joint,fill:wins?ink:mid});
          set(dot,{cx:w*joint,visibility:wins?"visible":"hidden"});
        };
      });
      text(svg,0,302,"0");text(svg,w,302,"1","","end");
      return ()=>{
        set(sponge,{transform:"translate("+(state==="far"?w*.77-10:w*.24)+" 0)"});
        set(mask,{visibility:state==="miss"?"visible":"hidden"});
        const near=state==="near";
        rows[0](.8,near ? .9 : .05,near);rows[1](.2,.9,!near);
        api.say(near?"<b>先拿起。</b>海绵已经在夹爪前，抓取的估计分数升高了。":
          state==="miss"?"<b>又去找了。</b>东西还在手边，系统却把它当成够不到。估计也会出错。":
          "<b>先去找。</b>海绵在水池边。原地拿起很合题意，却很难办到。");
      };
    }
  });
})();
