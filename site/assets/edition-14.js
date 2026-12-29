// 只计算队列为空的时刻与可读帧，不推断模型是否真的纠偏。
(() => {
  const S = window.Stage;
  if (!S) return;
  const {el, set, text, clamp} = S;
  let hit = 3, prefix = 8;
  S.mount("fig-14-1", {
    label:"推积木时，一次生成的动作能沿用多久",
    ask:"拖动圆点改变积木被碰歪的时刻。换成连用两步，哪两张画面会送进模型？",
    controls:S.options("queue", [1,2,4,8].map(n=>[String(n),n===1?"每步重算":"连用 "+n+" 步"]),3,"每次先用几步")
      + S.button("reset","复原"),
    height:()=>288,
    pick(v,g,api){prefix=Number(v);api.update();},
    act(n,api){prefix=8;hit=3;S.pick(api.root,"queue","8");api.update();},
    draw(svg,w,h,api) {
      const pitch=(w-14)/9, X=i=>7+pitch*(i-.5);
      const center=(y,v,cls="")=>text(svg,w/2,y,v,cls,"middle");
      const tip=center(18,"","b");
      const slots=Array.from({length:9},(_,j)=>{
        const i=j+1,x=X(i);
        text(svg,x,49,i,"n","middle");
        const halo=el("circle",{cx:x,cy:83,r:12,fill:"none",stroke:"var(--ink)","stroke-width":1.7},svg);
        const frame=el("circle",{cx:x,cy:83,r:5.5,fill:"var(--g3)"},svg);
        const stripe=el("rect",{x:x-pitch/2+2,y:148,width:pitch-4,height:34,rx:4,fill:"var(--g1)"},svg);
        const number=text(svg,x,170,"","n","middle");
        return {halo,frame,stripe,number};
      });
      center(122,"圈出的画面供这次重算使用","s");
      const action=center(210,"","b");
      center(241,"每格是一个目标，数字是生成它的拍号","s");
      center(266,"按两帧历史推演 · 未计拍摄和推理延迟","s");
      const handle=el("g",{"aria-valuemin":1,"aria-valuemax":8},svg);
      el("rect",{x:-22,y:-22,width:44,height:44,class:"hit"},handle);
      el("circle",{r:9,fill:"var(--cup)",stroke:"var(--ink)"},handle);
      el("path",{d:"M-2 -3l-3 3 3 3M2 -3l3 3 -3 3",stroke:"var(--cup-in)",fill:"none"},handle);
      const change=n=>{hit=clamp(Math.round(n),1,8);api.update();};
      S.drag(handle,{label:"第几拍前碰歪积木",at:()=>[X(hit),83],move:x=>change((x-7)/pitch+.5),
        nudge:(a,b)=>change(hit+a-b),number:()=>hit,value:()=>"第 "+hit+" 拍发动作前"});
      handle.addEventListener("keydown",e=>{
        if(e.key==="Home"||e.key==="End"){e.preventDefault();change(e.key==="Home"?1:8);}
      });
      return () => {
        const next=1+Math.ceil((hit-1)/prefix)*prefix, prev=Math.max(1,next-1);
        tip.textContent=`第 ${hit} 拍被碰歪 · 第 ${next} 拍能重新计算`;
        set(handle,{transform:`translate(${X(hit)} 83)`});
        slots.forEach(({halo,frame,stripe,number},j)=>{
          const i=j+1, read=i===prev||i===next, planned=1+Math.floor(j/prefix)*prefix;
          set(halo,{visibility:read?"visible":"hidden"});
          set(frame,{fill:read?"var(--ink)":"var(--g3)"});
          number.textContent=planned;
          set(stripe,{stroke:i===next?"var(--ink)":"none","stroke-width":2,
            fill:i>=hit && i<next?"var(--g2)":"var(--g1)"});
        });
        const wait=next-hit;
        action.textContent=wait ? `第 ${hit} 拍起还要沿用 ${wait} 个旧目标` : "当拍就能改目标";
        const input=next===1?"刚开局，第一帧复制两份。":`重算读第 ${prev}、${next} 拍的画面。`;
        api.say(input+(hit>=prev
          ? "事发这一帧在里面。能读到这帧，还要看模型有没有学过怎样纠偏。"
          : "事发帧已被挤掉。持续歪斜仍可能看出来，只闪一拍的提示就错过了。"));
      };
    }
  });
})();
