// 图 1.5。只显示同一时刻的目标点，不把穿过障碍的计划当成真实执行。
(() => {
  const S = window.Stage;
  const objects = document.querySelector("#fig-1-5 .detour-table");
  if (!S || !objects) return;
  const {el, set, text, clamp, options, button} = S;
  const travel = Number(objects.dataset.travel);
  const radius = Number(objects.dataset.radius);
  const swing = Number(objects.dataset.swing);
  const ink = "var(--ink)", soft = "var(--g4)", paper = "var(--paper)";
  let t = 25, mode = "mean";
  const path = (parent,d,color,weight,extra={}) =>
    el("path",{d,stroke:color,"stroke-width":weight,fill:"none","stroke-linecap":"round",...extra},parent);
  S.mount("fig-1-5", {
    label: "两条绕行路线在同一时刻的位置与平均位置",
    ask: "拖动横线，比较两次示范中夹爪的位置。中点在哪儿？",
    cls: "detour",
    height:w=>Math.min(336,Math.max(275,w*.68)),
    controls: options("route",[["mean","取平均"],["left","跟左路"],["right","跟右路"]],0,"采用哪条计划")
      +button("mid","走到一半",true)+button("reset","复原"),
    pick(value,group,api){ mode=value; api.update(); },
    act(name,api){
      if(name==="mid") t=50;
      else {t=25;mode="mean";S.pick(api.root,"route",mode);}
      api.update();
    },
    draw(svg,w,h,api) {
      const k=Math.min((h-19)/(travel*2+47),(w-34)/212);
      const cx=w/2, cy=7+(travel+42)*k;
      const X=x=>cx+x*k, Y=y=>cy+y*k;
      const group=el("g",{transform:"translate("+cx+" "+cy+") scale("+k+")"},svg);
      group.append(objects.cloneNode(true));
      const curve = sign => "M0 "+travel+"Q"+(sign*2*swing)+" 0 0 "+(-travel);
      for (const sign of [-1,1]) path(group,curve(sign),soft,1.6,{"stroke-dasharray":"3 4"});
      const track=path(group,"",ink,2,{"stroke-dasharray":"4 5"});
      el("circle",{cx,cy:Y(travel),r:3,fill:ink},svg);
      text(svg,cx+16,Y(travel)+4,"起点","s halo");
      text(svg,cx+37*k,Y(-travel-21)+4,"黄杯","s");
      const badge=text(svg,X(64),Y(-45),"高罐","s halo");
      path(svg,"M"+X(55)+" "+Y(-47)+"L"+X(24)+" "+Y(-23),soft,1);
      const cross=el("g",{class:"detour-time"},svg);
      const guide=path(cross,"",soft,1.5);
      const left=el("circle",{class:"demo-left",r:5.5,fill:ink,stroke:paper,"stroke-width":1.5},cross);
      const right=el("circle",{class:"demo-right",r:5.5,fill:ink,stroke:paper,"stroke-width":1.5},cross);
      const selected=el("g",{class:"target"},cross);
      el("circle",{r:9,fill:paper,stroke:ink,"stroke-width":1.5},selected);
      const ok=el("circle",{r:5,fill:ink},selected);
      const hit=path(selected,"M-5 -5L5 5M-5 5L5 -5",ink,2.5);
      const marker=el("g",{"aria-valuemin":0,"aria-valuemax":100,"aria-orientation":"vertical"},svg);
      const extent=Math.min(w/2-16,100*k);
      const grabX=cx-extent;
      el("rect",{x:grabX-14,y:-19,width:extent*2+28,height:38,class:"hit"},marker);
      el("circle",{cx:grabX,r:10,fill:paper,stroke:ink,"stroke-width":1.4},marker);
      path(marker,"M"+(grabX-3)+" -2l3 -3l3 3 M"+(grabX-3)+" 2l3 3l3 -3",ink,1.4);
      const change=value=>{t=clamp(Math.round(value),0,100);api.update();};
      const y=()=>Y(travel*(1-t/50));
      S.drag(marker,{label:"比较同一时刻的位置。向上靠近黄杯",at:()=>[grabX,y()],
        move:(_,py)=>change(50*(1-(py-cy)/(k*travel))),nudge:(dx,dy)=>change(t+(dx-dy)*5),
        value:()=>t===0?"起点":t===100?"杯旁":"走到全程的 "+t+"%",number:()=>t});
      marker.addEventListener("keydown",e=>{
        if(e.key==="Home"||e.key==="End"){e.preventDefault();change(e.key==="Home"?0:100);}
      });
      return ()=>{
        // 两条二次曲线在相同参数 u 上横坐标相反、纵坐标相等。
        const u=t/100, dx=swing*4*u*(1-u), dy=travel*(1-2*u);
        const sign=mode==="mean"?0:mode==="left"?-1:1;
        const inside=Math.hypot(dx*sign,dy)<=radius;
        set(track,{d:curve(sign)});
        set(guide,{d:"M"+grabX+" 0H"+(cx+extent)});
        set(left,{cx:X(-dx)});set(right,{cx:X(dx)});
        set(cross,{transform:"translate(0 "+y()+")"});
        set(marker,{transform:"translate(0 "+y()+")"});
        set(selected,{transform:"translate("+X(sign*dx)+" 0)"});
        set(hit,{visibility:inside?"visible":"hidden"});
        set(ok,{visibility:inside?"hidden":"visible"});
        set(badge,{visibility:Math.abs(dy+45)<11?"hidden":"visible"});
        const note=mode==="mean" ? (inside ? "<b>中点落在罐子里。</b>两边都能绕过去，取平均却会撞上。" :
          dy < -radius ? "这个目标点在罐子后面，可通往它的中线已经穿过了罐子。" :
          "两个小点代表两次示范，圆圈标出中点。沿中线往杯子走，前面有个高罐。") :
          "整段都沿"+(sign<0?"左":"右")+"边走，圆圈和这一侧的示范重合。这条路绕过了高罐。";
        api.say(note);
      };
    }
  });
})();
