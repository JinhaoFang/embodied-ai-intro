// 同一截面的外观与碰撞模型。只查请求的姿势，未算从起点插入的动作。
(() => {
  const S = window.Stage;
  if (!S) return;
  const {el, set, text} = S;
  const rim = "var(--g3)";
  let offset = 0, model = "hull";
  const gap = () => 12 - Math.abs(offset);
  const where = () => offset ? (offset < 0 ? "偏左 " : "偏右 ") + Math.abs(offset) + " 毫米" : "居中";
  const kOf = w => Math.min(3.1,(w/2-23)/80);
  S.mount("fig-12-1", {
    label:"插入凹槽的请求位置与碰撞体对照",
    ask:"把一个凸包换成三块，再左右拖动榫头。哪一种检查会放过穿进侧壁的位置？",
    height:w=>Math.ceil(kOf(w)*72)+100,
    controls:S.options("shape",[["hull","一个凸包"],["parts","拆成三块"],["none","移除碰撞体"]],0,"底座的碰撞表示")
      +S.button("edge","移到右壁") +S.button("reset","复原"),
    pick(v,group,api) {model=v;api.update();},
    act(name,api) {
      if(name==="edge") offset=12;
      else {offset=0;model="hull";S.pick(api.root,"shape","hull");}
      api.update();
    },
    draw(svg,w,h,api) {
      const k=kOf(w), top=43+24*k;
      const rect=(g,x,y,width,height,fill)=>el("rect",{x,y,width,height,fill},g);
      const fixture=(g,pieces)=>{
        rect(g,-40,32,80,16,rim);
        for(const x of [-40,20]){
          rect(g,x,0,20,32,rim);
          if(pieces)el("path",{d:"M"+x+" 32h20",stroke:"var(--paper)","stroke-width":1},g);
        }
      };
      const left=w*.25,right=w*.75;
      const group=x=>el("g",{transform:"translate("+x+" "+top+") scale("+k+")"},svg);
      const appearance=group(left), collision=group(right);
      fixture(appearance,false);
      const hull=rect(collision,-40,0,80,48,rim);
      const parts=el("g",{},collision);
      fixture(parts,true);
      const visible=text(svg,left,h-24,"","b","middle"), checked=text(svg,right,h-24,"","b","middle");
      text(svg,left,20,"外观","b","middle");
      text(svg,right,20,"碰撞检查","b","middle");
      const overlap=el("rect",{class:"overlap",fill:"none",stroke:"var(--cup-in)",height:20,"stroke-width":1.3,
        "stroke-dasharray":"2 2"},collision);
      const centerY=top-2*k;
      const pegs = [left,right].map((cx,i)=>{
        const g=el("g",{"aria-valuemin":-30,"aria-valuemax":30},svg);
        rect(g,-8*k,-22*k,16*k,44*k,"var(--cup)");
        const a=Math.min(7,k*4);
        el("path",{d:"M-2 -3L-"+a+" 0L-2 3M2 -3L"+a+" 0L2 3",
          transform:"translate(0 "+(-10*k)+")",stroke:"var(--cup-in)","stroke-width":1.5,fill:"none"},g);
        rect(g,-Math.max(21,8*k),-22*k,Math.max(42,16*k),44*k,"transparent");
        const change=value=>{offset=S.clamp(Math.round(value),-30,30);api.update();};
        S.drag(g,{label:(i?"碰撞检查":"外观")+"中榫头的水平偏移，向右为正",at:()=>[cx+offset*k,centerY],
          move:px=>change((px-cx)/k), nudge:(dx,dy)=>change(offset+dx-dy),
          number:()=>offset,value:()=>where()});
        g.addEventListener("keydown",e=>{
          if(["Home","End"].includes(e.key)){e.preventDefault();change(e.key==="Home"?-30:30);}
        });
        return g;
      });
      // 重叠边界画在榫头上方，不遮挡拖柄。
      const layer=group(right);
      set(layer,{"pointer-events":"none"});
      layer.append(overlap);
      return ()=>{
        pegs.forEach((g,i)=>set(g,{transform:"translate("+((i?right:left)+offset*k)+" "+centerY+")"}));
        set(hull,{visibility:model==="hull"?"visible":"hidden"});
        set(parts,{visibility:model==="parts"?"visible":"hidden"});
        const actual=gap(), inside = model==="hull" || model==="parts" && actual<=0;
        // 高亮实际交集。偏移超过 28 毫米后榫头已完全落在侧壁内，交集不能再增宽。
        const start=offset<0 ? offset-8 : Math.max(20,offset-8);
        const end=offset<0 ? Math.min(-20,offset+8) : offset+8;
        const width=Math.max(0,end-start);
        set(overlap,{x:model==="hull"?offset-8:start,width:model==="hull" ? 16 : width,
          visibility:inside && (actual!==0 || model==="hull")?"visible":"hidden"});
        visible.textContent=actual>0?"最近间隙 "+actual+" mm":actual<0?"重叠宽 "+width+" mm":"恰好贴边";
        checked.textContent=model==="hull"?"槽口被封住":model==="none"?"没有底座":actual===0?"边缘接触":inside?"侧壁重叠":"留有空隙";
        const detail=actual>0?"两壁都留有空隙":actual<0?"榫头已经进入侧壁":"榫头刚好贴边";
        api.say("榫头"+where()+"。"+(model==="hull"?
          "同一个凸包连槽口也包进去了，<b>整段插入部分都重叠。</b>":
          model==="none"?"底座仍在画面里，"+detail+"，<b>碰撞检查却没有这件底座。</b>":
          "三块碰撞体保留了槽口，<b>"+detail+"。</b>"));
      };
    }
  });
})();
