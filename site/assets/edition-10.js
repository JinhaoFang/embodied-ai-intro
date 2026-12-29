// 桌面高度为零，向下为正。拖动的是程序要求的目标，黄块表示实际高度。
(() => {
  const S = window.Stage;
  if (!S) return;
  const {el, set, text} = S;
  let target = 2, stiffness = 2;
  const heightLabel = () => !target ? "和桌面齐平" :
    "比桌面" + (target>0?"低 ":"高 ") + Math.abs(target) + " 毫米";
  const force = () => stiffness * Math.max(0,target);
  S.mount("fig-10-1", {
    label:"在硬桌面上下拖动板擦的目标，比较静止时向下的力",
    ask:"拖动右边的圆钮降低目标，再换一种软硬程度。黄块停在哪里？",
    height:w=>w>=530?305:340,
    controls:S.options("spring",[["2","软些 · 每毫米 2 牛"],["7","硬些 · 每毫米 7 牛"]],0,"偏离目标一毫米产生的力")
      +S.button("level","目标对齐桌面")+S.button("reset","复原"),
    pick(v,group,api) { stiffness=+v; api.update(); },
    act(name,api) {
      if(name==="level") target=0;
      else { target=stiffness=2; S.pick(api.root,"spring","2"); }
      api.update();
    },
    draw(svg,w,h,api) {
      const wide = w >= 530;
      const base = 158, k = 12, ink = "var(--ink)";
      const width = wide ? w*.58 : w;
      const right = width-26, center = (width-30)*.5;
      const rect=(x,y,width,height,fill,rx=0,g=svg)=>el("rect",{x,y,width,height,fill,rx},g);
      const block = el("g",{},svg);
      const rod = rect(center-8,50,16,0,"var(--g3)");
      rect(-30,-42,60,16,"var(--g4)",4,block);
      rect(-57,-28,114,28,"var(--cup)",3,block);
      rect(-57,-6,114,6,"var(--cup-shade)",0,block);
      rect(6,base,width-48,13,"var(--g2)",2);
      el("path",{d:"M6 "+base+"H"+(width-42),stroke:"var(--g5)","stroke-width":1.7},svg);
      text(svg,9,base-11,"桌面","halo");
      const targetLabel = text(svg,width/2,23,"","b","middle");
      const knob = el("g",{"aria-orientation":"vertical","aria-valuemin":-8,"aria-valuemax":4},svg);
      el("line",{x1:6-right,x2:0,y1:0,y2:0,stroke:ink,
        "stroke-width":2,"stroke-dasharray":"5 5"},knob);
      rect(6-right,-12,right+12,24,"transparent",0,knob);
      el("circle",{r:22,class:"hit"},knob);
      el("circle",{r:13,fill:"var(--paper)",stroke:ink,"stroke-width":1.6},knob);
      el("path",{d:"M-4 -3L0 -7L4 -3M-4 3L0 7L4 3",fill:"none",stroke:ink,"stroke-width":1.6},knob);
      const x=wide?width+24:14, y=wide?149:308, size=w-x-(wide?18:14);
      const reading = text(svg,x+size/2,y-17,"","b","middle");
      rect(x,y,size,7,"var(--g1)",3);
      const bar = rect(x,y,0,7,"var(--g5)",3);
      text(svg,x,y+27,"0 牛","s");
      text(svg,x+size,y+27,"56 牛","s","end");
      const change=v=>{target=S.clamp(Math.round(v),-4,8);api.update();};
      S.drag(knob,{label:"目标高于桌面几毫米，向下拖降低。负值代表低于桌面",
        at:()=>[right,base+k*target],move:(_,py)=>change((py-base)/k),
        nudge:(dx,dy)=>change(target+dy-dx),number:()=>-target,
        value:()=>heightLabel()+"，静止时下压力 "+force()+" 牛"});
      knob.addEventListener("keydown",e=>{
        if(["Home","End"].includes(e.key)){e.preventDefault(); change(e.key==="Home"?8:-4);}
      });
      return ()=>{
        const yActual=base+k*Math.min(target,0), yGoal=base+k*target;
        set(knob,{transform:"translate("+right+" "+yGoal+")"});
        set(block,{transform:"translate("+center+" "+yActual+")"});
        set(rod,{height:yActual-92});
        targetLabel.textContent="虚线目标"+heightLabel();
        set(bar,{width:size*force()/56});
        reading.textContent="静止时下压力　"+force()+" 牛";
        api.say(target<0 ? "板擦悬在桌面上方，底面跟随目标，<b>还没有接触。</b>" :
          target===0 ? "板擦刚好挨到桌面。目标和实际位置重合，<b>下压力仍为零。</b>" :
          "板擦被挡在桌面。目标每低 1 毫米，多压 "+stiffness+" 牛，现在是 <b>"+force()+" 牛</b>。");
      };
    }
  });
})();
