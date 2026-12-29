// π0 v1，附录 A-B；实际缓存范围按 openpi 215abfb 的非 pi05 分支。
(() => {
  const S = window.Stage;
  if (!S) return;
  const {el,set,text}=S;
  const labels=["图文","本体状态","候选动作"];
  let changed=2, code=false;
  S.mount("fig-16-1", {
    label:"π0 各组输入能读什么，哪些计算可以复用",
    ask:"只改候选动作，再试着改指令。哪些组可能受影响？把结构允许的做法和代码对一对。",
    controls: S.options("input",[["2","改动作"],["1","换状态"],["0","改指令"]],0,"改动哪组输入")
      + S.options("mode",[["rule","按依赖关系"],["code","看代码"]],0,"计算方式")
      + S.button("reset","复原"),
    height:()=>327,
    pick(v,g,api){if(g==="input") changed=Number(v);else code=v==="code";api.update();},
    act(n,api){changed=2;code=false;S.pick(api.root,"input","2");S.pick(api.root,"mode","rule");api.update();},
    draw(svg,w,h,api){
      const dx=Math.min(120,(w-73)/3),start=(w-3*dx+61)/2;
      const title=text(svg,w/2,19,"","b","middle");
      const cols=labels.map((label,j)=>text(svg,start+(j+.5)*dx,57,label,"","middle"));
      const cells=[];
      for(let i=0;i<3;i++){
        const y=92+50*i;
        text(svg,start-9,y+4,labels[i],"b","end");
        for(let j=0;j<3;j++){
          const x=start+j*dx;
          const allowed=j<=i;
          const box=el("rect",{x:x+2,y:y-21,width:dx-4,height:42,rx:3,fill:allowed?"var(--g1)":"none"},svg);
          if(allowed){
            const dot=el("circle",{cx:x+dx/2,cy:y,r:5.5,fill:"var(--ink)"},svg);
            cells.push({i,j,box,dot});
          }else{
            el("path",{d:`M${x+dx/2-6} ${y}h12`,stroke:"var(--g3)","stroke-width":1.8},svg);
          }
        }
      }
      text(svg,w/2,235,"行查列 · 点表示能读，横线表示不能读","s","middle");
      const status=labels.map((name,j)=>{
        const x=(j+.5)*w/3;
        text(svg,x,272,name,"","middle");
        return text(svg,x,297,"","b","middle");
      });
      return ()=>{
        title.textContent=code?"openpi 215abfb · 实际计算":"只按注意力关系判断";
        cols.forEach((c,j)=>set(c,{class:"t"+(j===changed?" b":"")}));
        cells.forEach(({i,j,box,dot})=>{
          const mark=j===changed;
          set(box,{stroke:mark?"var(--ink)":"none","stroke-width":1.5});
          set(dot,{r:mark?8:5.5,fill:mark?"var(--accent-ink)":"var(--ink)"});
        });
        status.forEach((label,i)=>{
          const reuse=code ? changed===2 && i===0 : i<changed;
          label.textContent=reuse?(code?"读缓存":"可复用"):"重算";
        });
        const note=changed===0?"改指令后，三组都可能受影响。图文也得重新计算。":
          changed===1?(code?"换成本体的新读数，这里按重新调用模型算。程序会重新建立图文缓存。":
            "本体状态和动作都能读到新状态。图文看不到它，若图文输入相同，理论上可以复用。"):
          code?"同一次生成的下一轮，代码读图文缓存。状态没有改变，却跟着候选动作又算了一遍。":
            "同一次生成里只改动作和进度，图文、状态都不依赖动作，理论上都能复用。";
        api.say(note);
      };
    }
  });
})();
