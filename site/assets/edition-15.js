// 两步回报的手算，不从当前奖励推测任何一次训练的表现。
(() => {
  const S = window.Stage;
  if (!S) return;
  const {el, set, text, clamp} = S;
  let bonus=1, discount=95;
  const fmt = n=>Number(n.toFixed(2));
  S.mount("fig-15-1", {
    label:"推迟一步拿杯子的提示分与折扣损失",
    ask:"拖动折扣标记，找出等一步和立刻拿恰好打平的位置。再取消等待的奖励。",
    controls:S.options("bonus",[["0","不奖等待"],["0.5","奖 0.5 分"],["1","奖 1 分"]],2,"等待一步的分数")+
      S.button("tie","调到打平")+S.button("reset","复原"),
    height:()=>269,
    pick(v,g,api){bonus=+v;api.update();},
    act(v,api){
      if(v==="tie")discount=100-bonus*10;
      else {discount=95;bonus=1;S.pick(api.root,"bonus","1");}
      api.update();
    },
    draw(svg,w,h,api){
      const left=16,right=w-16,scale=(right-left)/11;
      const rect=(y,color)=>el("rect",{x:left,y,height:21,fill:color,rx:2},svg);
      text(svg,left,21,"立刻拿","b");
      text(svg,right,21,"10 分","b","end");
      set(rect(31,"var(--g4)"),{width:scale*10});
      text(svg,left,82,"等一步再拿","b");
      const total=text(svg,right,82,"","b","end");
      const early=rect(92,"var(--cup)"),late=rect(92,"var(--g4)");
      el("path",{d:`M${left+scale*10} 23V58M${left+scale*10} 88V124`,stroke:"var(--ink)","stroke-dasharray":"2 4"},svg);
      const formula=text(svg,w/2,148,"","","middle");
      const pos=d=>left+(d-80)*(right-left)/20;
      const lineY=198;
      el("path",{d:`M${left} ${lineY}H${right}`,stroke:"var(--g3)"},svg);
      for(let d=80;d<=100;d++){
        el("path",{d:`M${pos(d)} ${lineY-4}v8`,stroke:"var(--g4)"},svg);
        if(d%5===0)text(svg,pos(d),227,(d/100).toFixed(2),"s","middle");
      }
      const rate=text(svg,w/2,257,"","b","middle");
      const slider=el("g",{"aria-valuemin":.8,"aria-valuemax":1},svg);
      el("rect",{x:-22,y:-22,width:44,height:44,class:"hit"},slider);
      el("circle",{r:10,stroke:"var(--ink)",fill:"var(--paper)","stroke-width":1.5},slider);
      el("path",{d:"M-2 -3l-4 3 4 3M2 -3l4 3 -4 3",stroke:"var(--ink)",fill:"none"},slider);
      const change=d=>{discount=clamp(Math.round(d),80,100);api.update();};
      S.drag(slider,{label:"折扣因子",at:()=>[pos(discount),lineY],
        move:x=>change(80+20*(x-left)/(right-left)),nudge:(a,b)=>change(discount+a-b),
        number:()=>discount/100,value:()=>(discount/100).toFixed(2)});
      slider.addEventListener("keydown",e=>{
        if(e.key==="Home"||e.key==="End"){e.preventDefault();change(e.key==="Home"?80:100);}
      });
      return ()=>{
        const sum=fmt(bonus+discount/10),diff=fmt(sum-10),factor=(discount/100).toFixed(2);
        set(slider,{transform:`translate(${pos(discount)} ${lineY})`});
        set(early,{width:bonus*scale});
        set(late,{x:left+bonus*scale,width:discount*scale/10});
        total.textContent=sum+" 分";
        rate.textContent="折扣因子 γ = "+factor;
        formula.textContent=`提示 ${bonus} 分 ＋ 拿起 10 × ${factor} = ${sum} 分`;
        api.say(`推迟一步少了 ${fmt(10-discount/10)} 分，等待能得 ${bonus} 分。` +
          (diff===0?"两种做法打平。":(diff>0?"等一步":"立刻拿")+`更划算，多 ${Math.abs(diff)} 分。`));
      };
    }
  });
})();
