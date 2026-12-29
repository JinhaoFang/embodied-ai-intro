// 只求平面两圆交点，分别量立柱到两段线段的最短距离，不假装两解之间有路。
(() => {
  const S = window.Stage;
  if (!S) return;
  const {el, set, text} = S;
  let d = 30, side = 1, post = 1;
  const gray = "var(--g4)", dark = "var(--g5)", paper = "var(--paper)";
  const sideName = s => s > 0 ? "右" : "左";
  function segment(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], x = 20*post - a[0], y = 15 - a[1];
    const t = S.clamp((x*dx + y*dy) / (dx*dx + dy*dy), 0, 1);
    return Math.hypot(x - t*dx, y - t*dy);
  }
  function solve(s) {
    const e = [s*Math.sqrt(625 - d*d/4), d/2];
    const gap = Math.min(segment([0,0], e), segment(e, [0,d])) - 5;
    return {e, hit: gap <= 1e-8};
  }

  S.mount("fig-9-1", {
    label: "换一侧弯肘。拖动取餐点，看两种姿势何时合为一种",
    ask: "换个肘姿，再把黄点往远处拖。实线是当前姿势，虚线是另一种摆法。细弧的交点在哪里？",
    height: w => Math.min(400, Math.round(w*.86 + 84)),
    controls: S.options("elbow", [["1","肘向右"], ["-1","肘向左"]], 0, "检查哪种肘姿")
      + S.button("switch", "立柱换边") + S.button("reach", "伸直") + S.button("reset","复原"),
    pick(v, group, api) { side = +v; api.update(); },
    act(name, api) {
      if (name === "switch") post *= -1;
      else if (name === "reach") d = 50;
      else { d = 30; side = post = 1; S.pick(api.root, "elbow", "1"); }
      api.update();
    },
    draw(svg,w,h,api) {
      const k = Math.min((h-66)/55, (w-38)/51), mid = w/2, y = h-33;
      const X = x => mid + x*k, Y = v => y - v*k;
      const line = (attrs, g=svg) => el("path",{fill:"none", "stroke-linejoin":"round",
        "stroke-linecap":"round", ...attrs},g);
      // 肩上方与手尖下方的半圆，底部在肩的水平线处裁去多余圆弧。
      const clip = el("clipPath",{id:"edition-elbow-field"},el("defs",{},svg));
      el("rect",{x:0,y:0,width:w,height:y+2},clip);
      const arcs = el("g",{"clip-path":"url(#edition-elbow-field)"},svg);
      const arc = (v,up) => "M"+X(-25)+" "+Y(v)+"a"+(25*k)+" "+(25*k)+" 0 0 "+(up?1:0)+" "+(50*k)+" 0";
      line({d:arc(0,true),stroke:"var(--g3)","stroke-width":1.1},arcs);
      const otherArc = line({stroke:"var(--g3)","stroke-width":1.1},arcs);
      line({d:"M" + mid + " " + Y(55) + "V" + y, stroke:"var(--g2)"});
      for (let i=0; i<=55; i+=5) line({d:"M" + (mid-4) + " " + Y(i) + "h8",stroke:gray});
      line({d:"M" + X(-23) + " " + Y(50) + "H" + X(23), stroke:gray, "stroke-dasharray":"1 4"});
      text(svg,X(-22),Y(50)-7,"最远 50 cm","s halo");
      const col = el("circle",{r:4*k,cy:Y(15),fill:"var(--g2)",stroke:gray},svg);
      const colLabel = text(svg,0,Y(15)+4*k+19,"立柱","halo","middle");
      const alternative = line({stroke:gray,"stroke-width":2,"stroke-dasharray":"4 5"});
      const arm = line({stroke:dark, "stroke-width":2*k});
      el("circle",{cx:mid, cy:y, r:9, fill:dark},svg);
      el("circle",{cx:mid, cy:y, r:3, fill:paper},svg);
      text(svg,mid,y+26,"肩","b","middle");
      const elbow = el("circle",{r:k, fill:paper, stroke:dark, "stroke-width":2},svg);
      const cross = line({d:"M-8 -8L8 8M-8 8L8 -8", stroke:"var(--ink)", "stroke-width":2.7});
      const dist = text(svg,0,0,"","b halo");
      const disk = el("g",{"aria-orientation":"vertical","aria-valuemin":10,"aria-valuemax":55},svg);
      el("circle",{r:22, class:"hit"},disk);
      el("circle",{r:13, class:"cup-body",stroke:"var(--cup-shade)"},disk);
      line({d:"M-3 -4L0 -7L3 -4M-3 4L0 7L3 4",stroke:"var(--cup-in)","stroke-width":1.6},disk);
      const change = next => {d = S.clamp(Math.round(next), 10, 55); api.update();};
      S.drag(disk,{label:"取餐点离肩的距离，向上增加", at:()=>[mid,Y(d)],
        move:(_,py)=>change((y-py)/k),nudge:(dx,dy)=>change(d+dx-dy),
        number:()=>d,value:()=>d+" 厘米"});
      disk.addEventListener("keydown",e=>{
        if (["Home","End"].includes(e.key)) {e.preventDefault(); change(e.key==="Home"?10:55);}
      });
      return () => {
        set(disk,{transform:"translate("+mid+" "+Y(d)+")"});
        set(otherArc,{d:arc(d,false)});
        set(col,{cx:X(20*post)});
        set(colLabel,{x:X(20*post)});
        set(dist,{x:mid+21,y:Y(d)+4});
        dist.textContent = d+" cm";
        const status = "柱在"+sideName(post)+"边。";
        if (d>50) {
          set(arm,{d:"M"+mid+" "+y+"V"+Y(50),"opacity":.45});
          set(alternative,{d:""});
          set(elbow,{visibility:"hidden"});
          set(cross,{visibility:"hidden"});
          api.say(status+"手臂伸直也<b>还差 "+(d-50)+" 厘米</b>，两种肘姿都够不到。灰线是伸直的长度。");
          return;
        }
        const chosen = solve(side), other = solve(-side);
        const path = ({e}) => "M"+mid+" "+y+"L"+X(e[0])+" "+Y(e[1])+"L"+mid+" "+Y(d);
        set(arm,{d:path(chosen),opacity:1});
        set(elbow,{visibility:"visible",cx:X(chosen.e[0]),cy:Y(chosen.e[1])});
        set(alternative,{d:d===50?"":path(other)});
        set(cross,{visibility:chosen.hit?"visible":"hidden",transform:"translate("+X(20*post)+" "+Y(15)+")"});
        if (d===50) api.say(status+"<b>两种姿势合成一种。</b>手臂完全伸直，黄点再远一点就够不到。");
        else api.say(status + "肘向"+sideName(side)+"，<b>"+(chosen.hit ? "会碰柱。" : "终点能放下。")+
          "</b>"+(other.hit?"另一种姿势会碰柱。":chosen.hit?"换个肘姿就能放下。":"两种都能放下。")+"沿途还要另查。");
      };
    }
  });
})();
