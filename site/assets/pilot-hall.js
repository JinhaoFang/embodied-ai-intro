// 新版第 1 章。开场与静态图共用门、柱和机器人，换视角只移动相机。
(() => {
  const S = window.Stage;
  const lobby = document.querySelector("#fig-1-1 .fig-svg");
  const hall = document.querySelector("#fig-1-2 .fig-svg");
  if (!S || !lobby?.querySelector(".elevator-wall") || !hall?.querySelector(".hall-car")) return;
  const {el, text, clamp, set, button, options} = S;
  const groups = (p, attrs = {}) => el("g", attrs, p);
  const line = (p, d, color = "var(--g3)", w = 1, attrs = {}) =>
    el("path", {d, fill:"none", stroke:color, "stroke-width":w, ...attrs}, p);
  const rect = (p, x,y,width,height,fill,rx = 0) => el("rect", {x,y,width,height,fill,rx}, p);
  const circle = (p,cx,cy,r,fill) => el("circle",{cx,cy,r,fill},p);
  const clone = (p, node) => p.appendChild(node.cloneNode(true));
  const gray = n => "var(--g" + n + ")";
  const ink = "var(--ink)", paper = "var(--paper)", gold = "var(--cup)";
  const centered = (p,x,y,label,style="b") => text(p,x,y,label,style,"middle");

  // 平行于面板墙移动，镜头一直正向前。柱面位于镜头与墙的中间。
  // 俯视图与照片横轴都采用墙上的示意长度，绝对值 54 为柱子两侧的临界视线。
  function layout(w) {
    const wide = w >= 625, unit = Math.min(wide ? w*.54 : w, 495);
    const photoH = unit*224/400;
    return {wide, unit, photoH, planW:wide ? w-unit-34 : w, planH:wide ? photoH : 138,
      h:wide ? photoH+43 : photoH+210};
  }
  let pos = 0, lit = true, toggled = false;
  function status() {
    if (Math.abs(pos) <= 44) return (toggled ? "灯光变了，照片还和刚才一样。" : "柱子挡住了上行键，看不出灯亮没亮。") + "换个角度试试。";
    if (Math.abs(pos)<64) return "上行键刚露出一点。再挪一段，就能看清整个键。";
    return (lit ? "<b>灯亮着。</b>" : "<b>灯没亮。</b>") + "车没动时，切换灯光也能看出差别。";
  }
  S.mount("fig-1-1", {
    cls:"pilot-lobby",label:"移动小车，比较上行键被挡住和露出来时的照片",
    ask:"拖动小车看看，上行键亮了吗？",
    controls:button("left","往左挪",true)+button("right","往右挪")+button("light","切换灯光")+button("reset","复原"),
    height:w=>layout(w).h,
    act(which,api) {
      if (which==="reset") {pos=0;lit=true;toggled=false;}
      else if (which==="light") {lit=!lit;toggled=true;}
      else {pos=clamp(pos+(which==="left"?-82:82),-100,100);}
      api.update();
    },
    draw(svg,w,h,api) {
      const {wide,unit,photoH,planW,planH}=layout(w);
      const px=wide?unit+34:0, py=wide?33:photoH+63;
      const cam=clone(svg,lobby.querySelector("svg"));
      set(cam,{x:0,y:33,width:unit,height:photoH,overflow:"hidden","aria-hidden":true});
      const wall=cam.querySelector(".elevator-wall"),post=cam.querySelector(".elevator-post");
      const led=cam.querySelector(".call-light");
      text(svg,0,20,"相机里的画面","b");
      const read=text(svg,unit,20,"","s","end");
      const plan=groups(svg,{transform:"translate("+px+" "+py+")"});
      text(plan,0,-13,"从上方看","b");
      const p=planW/2,k=Math.min((planW-56)/294,1.3);
      const y0=12, y=planH-30, col=(y0+y)/2;
      rect(plan,0,y0-6,planW,6,gray(2));
      for (const side of [-1,1]) {
        rect(plan,p+side*92*k-54*k,y0-8,k*108,8,gray(4));
        rect(plan,p+side*92*k-.7,y0-8,1.4,8,paper);
      }
      rect(plan,p-4,y0-4,8,7,ink,1);
      const marker=centered(plan,p, y0+20,"上行键","s halo");
      const ray=line(plan,"",ink,1.5,{"stroke-dasharray":"4 4"});
      rect(plan,p-27*k,col-3,54*k,6,gray(5));
      const label=text(plan,p+27*k+9,col+4,"柱子","s");
      line(plan,"M"+(p-100*k)+" "+y+"H"+(p+100*k),gray(3),1.3);
      for (const sign of [-1,1]) line(plan,"M"+(p+sign*100*k)+" "+(y-4)+"v8");
      plan.appendChild(marker);
      const cart=groups(plan,{"aria-valuemin":-100,"aria-valuemax":100});
      rect(cart,-27,-23,54,51,"transparent",4);
      for (const dx of [-18,11]) rect(cart,dx,-9,7,21,ink,2);
      rect(cart,-13,-14,26,30,gold,5);
      rect(cart,-8,-11,16,13,"var(--i-dark)",3);
      rect(cart,-4,-16,8,6,"var(--i-dark)",1);
      line(cart,"M-5 9L0 5L5 9","var(--i-dark)",1.6);
      const adjust=v=>{pos=Math.round(clamp(v,-100,100));api.update();};
      S.drag(cart,{label:"小车横向位置，用左右方向键移动",at:()=>[px+p+pos*k,py+y],
        move:x=>adjust((x-px-p)/k),nudge:(dx,dy)=>adjust(pos+(dx-dy)*10),
        number:()=>pos,value:()=>pos===0?"正中间":(pos<0?"偏左":"偏右")+Math.abs(pos)+"%"});
      cart.addEventListener("keydown",e=>{
        if (e.key==="Home" || e.key==="End") {e.preventDefault();adjust(e.key==="Home"?-100:100);}
      });
      return ()=>{
        set(wall,{transform:"translate("+(-pos)+" 0)"});
        set(post,{transform:"translate("+(-2*pos)+" 0)"});
        set(led,{visibility:lit?"visible":"hidden"});
        const seen=Math.abs(pos)>54;
        set(ray,{d:"M"+(p+pos*k)+" "+y+" L"+(seen?p:p+pos*k/2)+" "+(seen?y0:col)});
        const side=pos>0?-1:1;
        set(label,{x:p+side*(27*k+9),"text-anchor":side<0?"end":"start"});
        set(cart,{transform:"translate("+(p+pos*k)+" "+y+")"});
        read.textContent=Math.abs(pos)<=44?"上行键被挡住":Math.abs(pos)<64?"露出一部分":lit?"灯亮":"灯灭";
        api.say(status());
      };
    },
  });

  const tasks=[["door","到门口"],["press","按上行键"],["stair","上台阶"]];
  const bodies=[["wheel","小车"],["arm","带臂小车"],["leg","四足机器人"]];
  const replies={
    door:["小车已经到了门前。若任务到此为止，它不需要一只手。","同样能到门口，装上的手臂还没派上用场。","它也能走到门口。选路和保持身体平衡是两件可以同时发生的事。"],
    press:["车到位了，可按钮还在上方。这辆小车没有能伸过去的部件。","手能伸到按钮旁。还要对得准、按得动，才有机会把灯按亮。","它能走到墙边。这台四足机器人没有装手臂，能否用别的部位按键还要另试。"],
    stair:["这级台阶高过了图中小车的轮子。换一条带坡道的路线，可能就能绕过去。","多一条手臂可以帮它按键，轮子仍然过不了眼前这级台阶。","前脚有机会落在高一层的踏面上。脚下能支撑住身体吗？"],
  };
  let task="door", body="wheel";
  S.mount("fig-1-2", {
    label:"改变任务和机器人的身体，看当前还差哪一步", cls:"pilot-hall",
    ask:"如果还得按上行键，这辆车够用吗？",
    controls:button("reset","复原"),
    height:w=>Math.min(285, w*.61)+14,
    init(api) {
      const top=api.root.querySelector(".st-extra");
      top.innerHTML='<div>任务'+options("mission",tasks,0,"任务")+'</div>'+
        '<div>机器人'+options("body",bodies,0,"机器人")+'</div>';
    },
    pick(val,g,api) {if(g==="mission")task=val;else body=val;api.update();},
    act(_,api) {task="door";body="wheel";S.pick(api.root,"mission",task);S.pick(api.root,"body",body);api.update();},
    draw(svg,w,h,api) {
      const scale=(h-14)/188, scene=groups(svg,{transform:"translate("+(w/2)+" "+(h-9)+") scale("+scale+")"});
      const span=Math.min(w/(2*scale)-1,218);
      line(scene,"M"+(-span)+" 0H"+span,gray(3));
      const door=groups(scene);
      // 门框和墙面以侧视剖面显示。灯座画在朝向小车的一侧。
      const jamb=span-87;
      rect(door,86,-167,jamb,167,gray(1));
      rect(door,99,-151,jamb-18,151,gray(2));
      rect(door,103,-146,jamb-26,146,gray(1));
      line(door,"M86 0V-167H"+span+"M99 -149V0M"+(86+jamb/2+2)+" -145V0",gray(4),1.3);
      rect(door,86+jamb/2-6,-161,18,6,gray(5),1);
      line(door,"M"+(86+jamb/2-2)+" -157l2 -2l2 2m3 -2l2 2l2 -2",paper,1);
      const panel=clone(door,hall.querySelector(".hall-panel"));
      const area=rect(door,-65,-2,88,4,gold,1);
      const stairs=groups(scene);
      el("path",{d:"M44 0V-30H89V-60H134V-90H"+span+"V0Z",fill:gray(1)},stairs);
      line(stairs,"M44 0V-30H89V-60H134V-90H"+span,gray(4),1.5);
      rect(stairs,44,-31,46,5,gold);
      const robot=groups(scene);
      const shapes=[clone(robot,hall.querySelector(".hall-drive .hall-car")),
        clone(robot,hall.querySelector(".hall-press .hall-car")),clone(robot,hall.querySelector(".hall-dog"))];
      return ()=>{
        const index=bodies.findIndex(([id])=>id===body), stepping=task==="stair";
        set(door,{visibility:stepping?"hidden":"visible"});set(stairs,{visibility:stepping?"visible":"hidden"});
        set(area,{visibility:task==="door"?"visible":"hidden"});
        set(panel,{visibility:task==="press"?"visible":"hidden"});
        shapes.forEach((g,i)=>set(g,{visibility:i===index?"visible":"hidden"}));
        // 平地与登阶分别取静态图源中的前腿姿态。
        const flat=shapes[2].querySelector(".hall-flat"), lift=shapes[2].querySelector(".hall-lift");
        set(flat,{display:stepping?"none":"inline"});
        set(lift,{display:stepping?"inline":"none"});
        set(robot,{transform:"translate("+(index===2?0:stepping?-9:task==="door"&&index===1?-37:0)+" 0)"});
        api.say(replies[task][index]);
      };
    }
  });
})();
