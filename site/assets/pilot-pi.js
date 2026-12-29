// 只演示信息依赖。模型的连续动作没有在浏览器中运行或解码。
(() => {
  const S = window.Stage;
  if (!S || !document.getElementById("fig-1-6")) return;
  const {el, set, text, button} = S;
  let blue = false, left = false;
  const ink="var(--ink)", quiet="var(--ink-2)", paper="var(--paper)", wire="var(--g4)";
  S.mount("fig-1-6", {
    label: "π0 的图文主干和动作专家，比较改口或移动起点时手要往哪儿伸",
    ask: "同一张桌子，换一句指令，或者把手移到左边。",
    controls: button("goal","换目标",true)+button("start","换起点")+button("reset","复原"),
    height: w => w < 630 ? 426 : 302,
    act(which,api) {
      if(which==="goal") blue=!blue;
      else if(which==="start") left=!left;
      else left=blue=false;
      api.update();
    },
    draw(svg,w,h,api) {
      const narrow=w<630;
      const label=(x,y,t,strong=false)=>text(svg,x,y,t,strong?"b":"","middle");
      const path=(d,color=wire,width=1.5,where=svg)=>el("path",{d,fill:"none",stroke:color,
        "stroke-width":width,"stroke-linecap":"round","stroke-linejoin":"round"},where);
      function arrow(x,y,X,Y) {
        path("M"+x+" "+y+"L"+X+" "+Y);
        const angle=Math.atan2(Y-y,X-x)*180/Math.PI;
        const g=el("g",{transform:"translate("+X+" "+Y+")rotate("+angle+")"},svg);
        path("M-6 -3L0 0L-6 3",wire,1.5,g);
      }
      function cups(x,y) {
        for(const dir of [-1,1]){
          const g=el("g",{transform:"translate("+(x+dir*28)+" "+y+")"},svg);
          const c=dir<0?"var(--cup)":"var(--d-blue)";
          path("M10 -6C24 -8 24 8 10 6",c,3,g);
          for(const r of [13,10,8])el("circle",{r,fill:r===10?paper:c},g);
        }
      }
      const net=(x,y,width,title,sub)=>{
        el("rect",{x:x-width/2,y,width,height:62,rx:6,fill:"var(--g1)",stroke:wire},svg);
        label(x,y+23,title,true);label(x,y+45,sub);
      };
      const input=narrow?w*.217:w*.135;
      const core=narrow?w*.72:w*.5;
      const out=narrow?w*.5:w*.86;
      const W=narrow?Math.min(205,w*.52):Math.min(237,w*.35);
      const start=core-W/2,end=core+W/2;
      const a=narrow?12:35,b=a+115;
      cups(input,a+13);
      const instruction=label(input,a+52,"",true);
      arrow(input+Math.min(55,w*.17),a+31,start-3,a+31);
      net(core,a,W,narrow?"图文主干":"视觉语言主干（VLM）","联系指令和画面");
      arrow(core,a+62,core,b-3);
      label(core+38,a+94,"图文信息");
      net(core,b,W,"动作专家","估计动作该怎样改");
      label(input,b+11,"关节角",true);
      const pose=label(input,b+30,"");
      label(input,b+60,"一串随机数");
      arrow(input+Math.min(54,w*.186),b+18,start-3,b+18);
      arrow(input+Math.min(54,w*.186),b+55,start-3,b+55);
      // 循环从下方绕回动作专家，与送到控制器的输出分开。
      path("M"+(core+33)+" "+(b+62)+"v25h-66");
      arrow(core-33,b+87,core-33,b+64);
      label(core,b+106,"候选动作与生成进度");
      if (narrow) {
        path("M"+(start+9)+" "+(b+62)+"v15H"+(w*.225));
        arrow(w*.225,b+77,w*.225,b+142);
        label(w*.225,b+162,"多轮修正后");
      } else {
        arrow(end+1,b+32,out-76,b+32);
        label((end+out-76)/2,b+20,"输出");
      }
      const y=narrow?306:101;
      label(out,y-28,"一段动作",true);
      cups(out,y);
      const course=path("",ink,2.2);
      const hand=el("g",{},svg);
      path("M-13 -11V-4L-6 2M13 -11V-4L6 2M-16 6H16",ink,2.4,hand);
      el("rect",{x:-8,y:6,width:16,height:9,rx:1,fill:ink},hand);
      const caption=label(out,y+106,"");
      return ()=>{
        const x=out+(left?-60:0),target=out+(blue?28:-28);
        const dx=target>x?"右":"左";
        const name=blue?"蓝杯":"黄杯";
        pose.textContent=left?"手在最左边":"手在两杯之间";
        instruction.textContent="“拿"+name+"”";
        set(hand,{transform:"translate("+x+" "+(y+66)+")"});
        set(course,{d:"M"+x+" "+(y+58)+"C"+x+" "+(y+42)+" "+target+" "+(y+42)+" "+target+" "+(y+19)+"m-4 6l4 -6l4 6"});
        caption.textContent="向"+dx+"前方伸";
        api.say(left ? "手在两只杯子左边。拿"+name+"要<b>往右前方伸</b>，"+(blue?"比拿黄杯伸得更远。":"比拿蓝杯伸得近些。") :
          "目标是"+name+"，手在两只杯子中间。要够到它，手得<b>往"+dx+"前方伸</b>。");
      };
    }
  });
})();
