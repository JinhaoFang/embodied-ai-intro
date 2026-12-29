/* 第 12 章。录像和输入视角来自作者材料，点机器人用 ch12-model 现场复算。
   PushT 两处分别演示队列逻辑、展示分组汇总，不把记录拼成一条虚构的轨迹。 */
(() => {
  const S = window.Stage, M = window.ImitationLab, holder = document.getElementById("experiment-data");
  if (!S || !M || !holder || !document.getElementById("fig-12-1")) return;
  const [, measured, runs, labels, noises] = JSON.parse(holder.textContent);
  if (!measured || !runs || !labels || !noises) return;
  const { el, set, text, clamp, button, options } = S;
  const trained = M.train(labels), errors = seed => noises.filter(r => r.seed === seed);
  const group = runs.filter(r => r.seed <= 200);
  const ink = "var(--ink)", mid = "var(--g3)", cup = "var(--cup)", paper = "var(--paper)";
  const mount = (id, spec) => S.mount("fig-12-" + id, {cls:"imit", ...spec});
  const line = (g, x1, y1, x2, y2, cls = "hair") => el("path", {d:"M"+x1+" "+y1+"L"+x2+" "+y2, class:cls}, g);
  const pt = (g, [cx,cy], r, fill, stroke = "none", w = 1.5) => el("circle", {cx, cy, r, fill, stroke, "stroke-width":w}, g);
  const path = (g, points, stroke = ink, width = 2.5, dash = "") => el("polyline", {
    points:points.map(p => p.join(",")).join(" "), fill:"none", stroke, "stroke-width":width,
    "stroke-linecap":"round", "stroke-linejoin":"round", "stroke-dasharray":dash || "none"
  },g);
  const label = (g,x,y,value,c="b") => text(g,x,y,value,c,"middle");
  const project = (x,y,s) => ([u,v]) => [x+s*u,y-s*v];
  const outcome = ["超时","进圈","撞到障碍"];
  function arrow(g, [x,y], [ux,uy], length, customClass="i-arrow") {
    const a = Math.atan2(-uy,ux)*180/Math.PI;
    el("path",{class:customClass,transform:"translate("+x+" "+y+") rotate("+a+")",
      d:"M0 0H"+length+"m-7 -4 7 4-7 4"},g);
  }
  function field(g, P, scale, data) {
    const [ox,oy] = P([5,0]), [gx,gy] = P(M.GOAL);
    pt(g,[ox,oy],scale,"var(--g1)","var(--g2)");
    pt(g,[gx,gy],M.RADIUS*scale,"none",ink,1.7);
    label(g,ox,oy+4,"障碍","s");
    label(g,gx,gy-.4*scale-12,"终点","b halo");
    el("path",{d:data.map(r=>"M"+P([r.x,r.y]).join(" ")+"h0").join(""),"stroke-linecap":"round",stroke:mid,
      "stroke-width":clamp(scale/16,1.65,3.4),opacity:.76,fill:"none"},g);
  }
  function row(api, html) {
    const z=document.createElement("div"); z.className="i-row"; z.innerHTML=html;
    api.root.querySelector(".st-extra").append(z);
    return z;
  }
  // 播放和拖动都沿原始帧/步号。换种子前先停止播放，减少动态时直接显示末步。
  function player(api, max, initial, fps, name, onFrame, formatter) {
    const block=document.createElement("div"); block.className="i-time";
    block.innerHTML=button("play","播放",true)+'<input type="range" min="0" step="1" aria-label="'+name+'"><output></output>';
    api.scene.after(block);
    const input=block.querySelector("input"), toggle=block.querySelector("button"), out=block.querySelector("output");
    const idle=()=>S.reduce?(value===limit?"回到开头":"看到最后"):(value===limit?"重放":"播放");
    let value=initial, limit=max, playing=false, raf=0, epoch=0;
    function stop() { cancelAnimationFrame(raf); playing=false; toggle.textContent=idle(); }
    function paint(i) {
      value=clamp(i,0,limit); input.max=limit; input.value=value;
      out.textContent=formatter(value,limit);
      input.setAttribute("aria-valuetext",out.textContent);
      toggle.textContent=playing?"暂停":idle();
      onFrame(value);
    }
    function run() {
      if (playing) { stop(); return; }
      if (S.reduce) { paint(value===limit?0:limit); return; }
      if (value===limit) paint(0);
      const from=value;
      epoch=performance.now(); playing=true;
      const tick=now=>{
        const i=Math.min(limit,from+Math.floor((now-epoch)*fps/1000));
        if (i!==value) paint(i);
        if (i===limit) stop(); else raf=requestAnimationFrame(tick);
      };
      toggle.textContent="暂停";
      raf=requestAnimationFrame(tick);
    }
    toggle.addEventListener("click",run);
    input.addEventListener("input",()=>{stop();paint(+input.value);});
    return {run, stop, jump(i,n=limit){stop();limit=n;paint(i);}};
  }

  function opening() {
    const link=document.querySelector('#fig-12-1 a[href$=".mp4"]')?.href;
    const still=document.querySelector("#fig-12-1 img");
    if (!link || !still) return;
    let reel, clock, canvas, step=10, failure=false, painted=false;
    const marks=[[10,"右边顶一下"],[55,"换到左下方"],[89,"回到右边"]];
    const api=mount(1,{
      label:"推 T 形块的仿真录像", ask:"蓝圆退开后，会从哪一边推？",
      height:()=>1,
      init(api) {
        const extra=api.root.querySelector(".st-extra");
        extra.innerHTML='<div class="i-clips"><canvas width="368" height="360" role="img" aria-label="蓝圆推灰色积木，红十字是指令，绿色是积木要盖住的位置"></canvas><div class="i-guide">'+
          marks.map(([t,s])=>'<button type="button" data-do="'+t+'"><span>'+(t/10).toFixed(1)+' s</span>'+s+'</button>').join("")+
          '<div class="i-note">蓝圆 · 实际位置　红十字 · 指令<br>绿色 · 积木要盖住的区域</div></div></div>';
        canvas=extra.querySelector("canvas");
        // 先画静态图的第一格，无网或浏览器不支持解码时保留整张拼图。
        still.loading="eager";
        const standby=()=>{ if(!painted && still.naturalWidth) canvas.getContext("2d").drawImage(still,0,0,300,294,0,0,368,360); };
        if(still.complete) standby(); else still.addEventListener("load",standby,{once:true});
      },
      draw(svg,W,H,api) {
        return ()=>{
          if(failure) return;
          api.root.querySelectorAll(".i-guide button").forEach((b,i)=>{
            b.setAttribute("aria-current",String(i===(step<47?0:step<75?1:2)));
          });
          api.say(step===0?"圆盘还没出发，画面上还没有红十字。"
            :step<14?"红十字先到，蓝圆还在追它。两个位置隔得开，指令和结果就都看得见。"
            :step<47?"蓝圆从右边推，T 形块转了过来，可是绿色轮廓还露在外面。"
            :step<60?"蓝圆离开了积木，新的红十字落到左下方。换了位置，才有机会往上推。"
            :step<75?"蓝圆从长柄末端往上顶。绿色露出来的部分变少了。"
            :step<84?"蓝圆再次退开，绕向右边。绿色只剩一条窄边。"
            :"两块 T 几乎重合。录像里能看见目标在变，光靠画面还数不出模型重算了几次。");
        };
      },
      act(name) { if(!failure) clock.jump(+name); }
    });
    if (!api) return;
    const fallback=()=>{
      if(failure) return;
      failure=true; clock.stop();
      const copy=still.cloneNode(); copy.className="i-fallback"; copy.loading="eager";
      api.root.querySelector(".st-extra").replaceChildren(copy); api.root.querySelector(".i-time").hidden=true;
      api.root.querySelector(".i-time").classList.add("i-hide");
      api.say("当前无法播放录像。三张截帧里，蓝圆从右侧转到了左下方，最后又回到右边。");
    };
    const show=i=>{
      step=i;
      if (reel) reel.get("push",i,v=>{ if(i===step && !failure) {canvas.getContext("2d").drawImage(v,72,108,368,360,0,0,368,360); painted=true;} });
      api.update();
    };
    clock=player(api,89,step,10,"作者录像时间",show,i=>(i/10).toFixed(1)+" s");
    api.root.querySelector(".st-extra").before(api.root.querySelector(".i-time"));
    clock.jump(step);
    S.footage(link).then(url=>{
      reel=S.frames(url,10); reel.video.addEventListener("error",fallback,{once:true}); show(step);
    }).catch(fallback);
  }

  function neighbor() {
    let seed=3, record=M.play(trained,errors(3)), t=50, clock;
    const api=mount(3,{
      label:"一步一步检查机器人和它借来的示范动作", ask:"往前拖几步。小圈已经落在身后，最近的示范指向哪边？",
      controls:button("prev","上一步")+button("next","下一步")+button("return","回到第 50 步"),
      height:w=>w<530?268:365,
      init(api) {
        row(api,options("seed",[[3,"第 3 局"],[1,"第 1 局"],[88,"第 88 局"]],0,"选择仿真种子")+
          '<span class="i-note">灰点是示范，黄点是模仿者</span>');
      },
      pick(v,g,api) {
        seed=+v; record=M.play(trained,errors(seed));
        clock.jump(S.reduce?record.commands.length:0,record.commands.length);
        if(!S.reduce) clock.run();
      },
      act(name,api) {
        if(name==="return"){
          seed=3; record=M.play(trained,errors(3)); S.pick(api.root,"seed","3"); clock.jump(50,record.commands.length);
        } else clock.jump(t+(name==="prev"?-1:1));
      },
      draw(svg,W,H,api) {
        const s=Math.min((W-44)/17, (H-132)/5.4), P=project((W-17*s)/2, s*2.4+15, s);
        field(svg,P,s,trained.base);
        const front=el("g",{},svg);
        const y=H-93; line(svg,0,y-28,W,y-28);
        return ()=>{
          front.replaceChildren();
          const pos=record.path[t], end=t===record.commands.length;
          const from=end?record.path[t-1]:pos;
          const q=M.closest(from,trained.base), a=[q.ux,q.uy];
          path(front,record.path.slice(t).map(P),mid,1.5,"4 5");
          path(front,record.path.slice(0,t+1).map(P));
          if(!end) line(front,...P(pos),...P([q.x,q.y]),"ref");
          pt(front,P([q.x,q.y]),4,paper,ink);
          pt(front,P(pos),6,cup,ink);
          const x1=W*.24,x2=W*.76;
          label(front,x1,y,"借来的示范","b"); label(front,x2,y,end?"最后一次发令":"当前位置","b");
          for(const [cx,loc,fill] of [[x1,q.x,mid],[x2,from[0],cup]]){
            label(front,cx,y+23,"x = "+loc.toFixed(2)+" m","n");
            const origin=[cx-a[0]*19,y+57+a[1]*19];
            arrow(front,origin,a,38); pt(front,origin,5,fill,ink);
          }
          api.root.querySelector('[data-do="prev"]').disabled=t===0;
          api.root.querySelector('[data-do="next"]').disabled=end;
          if(end) api.say(record.code===0?"走满 80 步，机器人还在终点右边。它反复查到了圈左边那几条向右的指令。"
            :record.code===1?"这局用 "+t+" 步进了圈。只看到这次成功，猜不出走过头以后它会怎么办。"
            :"第 "+t+" 步碰到障碍，连终点旁边也没到。只在终点附近补课，对这一局帮不上忙。");
          else if(pos[0]>10.4) api.say("它已越过终点圈的右缘，借到的动作仍指向<b>右"+(q.uy>0?"上":"下")+"</b>。再走一步，留意横坐标。");
          else api.say("第 "+t+" 步后，拿它的真实位置去查示范，抄到的是第 "+(q.seed-9999)+" 局示范里的方向。虚线是这局后来走的路。");
        };
      }
    });
    if(!api)return;
    clock=player(api,record.commands.length,t,12,"走过的步数",i=>{t=i;api.update();},(i,n)=>i+" / "+n+" 步");
    clock.jump(t);
  }

  function recovery() {
    const keys=["base","expert","learner","replace"], names=["原策略","补专家位置","补模仿者位置","换回六条"];
    let seed=3,key="expert",restart=true,manual=false,theta=0;
    const load=()=>{const e=errors(seed), t=group.find(q=>q.seed===seed).restart_step;
      return {e,t,position:M.play(trained,e).path[t]};};
    let info=load();
    function resetControl(api) {
      manual=false; S.pick(api.root,"model",key);
      api.root.querySelector('[data-do="manual"]').setAttribute("aria-pressed","false");
    }
    mount(4,{
      label:"等量补标对照和自己标一个动作", ask:"从同一个失误处接手。换一批标注，或者自己教它回头",
      height:()=>367,
      controls:button("manual","我来标一条",true)+button("match","指向终点")+button("reset","复原"),
      init(api) {
        row(api,options("restart",[[0,"从起点走"],[1,"过圈再接手"]],1,"比较方式")+
          options("seed",[[3,"第 3 局"],[5,"第 5 局"],[159,"第 159 局"]],0,"例子"));
        const controls=row(api,options("model",names.map((n,i)=>[keys[i],n]),1,"用谁走出的位置补标"));
        controls.classList.add("i-model-list");
      },
      pick(v,g,api) {
        if(g==="model") key=v;
        else if(g==="restart")restart=!!+v;
        else {seed=+v; info=load();}
        resetControl(api);api.update();
      },
      act(name,api){
        if(name==="reset" || name==="manual" && manual){
          if(name==="reset"){key="expert";seed=3;restart=true;info=load();S.pick(api.root,"seed",String(seed));S.pick(api.root,"restart","1");}
          resetControl(api);
        } else {
          restart=true; manual=true;
          S.pick(api.root,"restart","1"); S.pick(api.root,"model","manual");
          api.root.querySelector('[data-do="manual"]').setAttribute("aria-pressed","true");
          theta=name==="match"?Math.atan2(-info.position[1],10-info.position[0]):0;
        }
        api.update();
      },
      draw(svg,W,H,api){
        const top=el("g",{},svg), view=el("g",{},svg);
        const knob=el("g",{"aria-valuemin":0,"aria-valuemax":359},svg);
        pt(knob,[0,0],20,"transparent").setAttribute("class","hit");
        pt(knob,[0,0],8,paper,ink).setAttribute("class","knob");
        let cx=0,cy=0;
        const length=34;
        const pos=()=>[cx+length*Math.cos(theta),cy-length*Math.sin(theta)];
        const change=v=>{theta=v;api.update();};
        S.drag(knob,{label:"标注动作方向，左右键转动，每次 5 度",at:pos,
          move:(x,y)=>{if(Math.hypot(x-cx,y-cy)>1)change(Math.atan2(cy-y,x-cx));},
          nudge:(dx,dy)=>change(theta+(dx-dy)*Math.PI/36),
          value:()=>((Math.round(theta*180/Math.PI)%360+360)%360)+" 度，正右为零度"});
        return ()=>{
          top.replaceChildren(); view.replaceChildren();
          const {t,e,position}=info, [x,y]=position;
          const step=restart?t:0, mark=manual?{x,y,ux:Math.cos(theta),uy:Math.sin(theta)}:null;
          const run=M.play(trained,e,key,step,mark);
          api.root.querySelector('[data-do="manual"]').textContent=manual?"撤销标注":"我来标一条";
          const chosen=names[keys.indexOf(key)];
          const x0=W<430?98:135, x1=W-84;
          text(top,0,15,restart?"越过终点圈后救回了几局":"从起点出发进圈的局数","b");
          keys.forEach((k,j)=>{
            const cy=38+j*25, active=k===key&&!manual, row=M.summary(group,k,restart);
            text(top,0,cy+4,names[j],active?"b":"");
            el("rect",{x:x0,y:cy-5,width:x1-x0,height:10,rx:2,fill:"var(--g1)"},top);
            el("rect",{x:x0,y:cy-5,width:(x1-x0)*row.success/row.total,height:10,rx:2,fill:active?cup:"var(--g3)"},top);
            text(top,x1+12,cy+4,row.success+" / "+row.total,active?"n b":"n");
          });
          line(top,0,136,W,136);
          const title=manual?"拖圆钮教一条 · 单局":"第 "+seed+" 局 · "+chosen;
          text(top,0,159,title,"b");
          text(top,W,159,outcome[run.code]+" · "+(run.path.length-1)+" 步","b","end");
          const drawAt=restart?run.path.slice(t,t+6):run.path;
          const s=restart?Math.min((W-88)/3.25,68):Math.min((W-36)/Math.max(11,run.path.at(-1)[0]+.5),26);
          const P=restart?project(W*.48-10.44*s,246,s):project(17,237,s);
          if(restart) {
            const [gx,gy]=P(M.GOAL);
            pt(view,[gx,gy],M.RADIUS*s,"none",ink);
            label(view,gx,gy-10-.4*s,"终点","s halo");
            for(const q of trained.base)if(q.x>9.3 && Math.abs(q.y)<.96)pt(view,P([q.x,q.y]),1.7,mid);
            if(!manual) for(const q of trained[key].slice(trained.base.length)) {
              const [px,py]=P([q.x,q.y]);
              if(px>5 && px<W-8 && Math.abs(py-245)<64)pt(view,[px,py],3.3,paper,mid,1.3);
            }
          }else{
            field(view,P,s,trained.base);
          }
          path(view,drawAt.map(P),ink,2.1);
          const start=P(drawAt[0]), finish=P(drawAt.at(-1));
          [cx,cy]=start;
          if(restart)arrow(view,start,run.commands[t],length);
          pt(view,finish,4,paper,ink);
          pt(view,start,6,cup,ink);
          knob.style.display=manual?"":"none";
          if(manual){
            const [kx,ky]=pos(), direction=(Math.round(theta*180/Math.PI)%360+360)%360;
            set(knob,{transform:"translate("+kx+" "+ky+")","aria-valuenow":direction,"aria-valuetext":direction+" 度，正右为零度"});
          }
          const count=run.commands.length-step;
          label(view,W/2,H-6,restart?"黄点是接手处 · 画出随后 "+Math.min(5,count)+" 步":"黄点是起点 · 画出这一整局","s");
          if(manual) api.say("在原示范上只加你这一条，再从这里出发。"+(run.code===1?"走了 <b>"+count+" 步</b>进圈。这个位置已经教过，换个没教过的位置才算新考验。":"这次没回来。试着把圆钮转向终点，再看后几步还会不会借错动作。"));
          else if(!restart) api.say("第 "+seed+" 局从头走，"+(run.code===1?"进了圈。能赶在走过头之前修正，和走过头以后能回来，得分开试。":"走到上限也没进圈。改成在同样的失误处接手，比较最后一段。"));
          else if(key==="learner") api.say("从第 "+t+" 步接手，<b>"+count+" 步</b>进了圈。附近有模仿者跑偏时收集的位置，专家给它标了回头的方向。");
          else if(run.code===1) api.say("这局确实救回来了。指令仍有向右的分量，执行误差却把它带回了圈内。换到第 3 局再试。");
          else api.say("第 "+t+" 步后用"+chosen+"，仍然超时。"+(key==="replace"?"和补模仿者位置相比，从头走的成绩一样，但能救回的只剩 6 局。":"从这里接手，原来的终点已经在左边，借到的方向却仍然向右。"));
        };
      }
    });
  }

  function fork() {
    const rules=[["all","全部平均"],["up","只用上绕"],["down","只用下绕"],["nearest","只取最近"]];
    const cases=Object.fromEntries(rules.map(([k])=>[k,M.fork(trained,errors(2003),k)]));
    let rule="all";
    mount(5,{
      label:"从同一分岔点试不同的示范和动作选择方式", ask:"去掉执行误差，试试只用一边的示范，再把两边合起来",
      height:w=>w<490?278:365,
      controls:options("rule",rules,0,"过分岔线后怎样选动作"),
      pick(v,g,api){rule=v;api.update();},
      draw(svg,W,H,api) {
        const s=Math.min((W-58)/10,(H-99)/4.9), P=project((W-10*s)/2,2.4*s+12,s);
        const back=el("g",{},svg), front=el("g",{},svg);
        return ()=>{
          back.replaceChildren();front.replaceChildren();
          const chosen=cases[rule], t=chosen.step;
          field(back,P,s,["up","down"].includes(rule)?trained[rule]:trained.base);
          for(const k of ["up","down","all"]){
            if(k!==rule)path(back,cases[k].path.slice(t).map(P),mid,1.4,"4 5");
          }
          path(front,chosen.path.map(P),ink,2.8);
          pt(front,P(chosen.path[t]),5,cup,ink);
          const [x,y]=P(chosen.path.at(-1));
          if(chosen.code===2)el("path",{d:"M-6 -6L6 6M-6 6L6 -6",class:"ink",transform:"translate("+x+" "+y+")"},front);
          else pt(front,[x,y],5,cup,ink);
          const first=chosen.commands[t];
          line(front,0,H-76,W,H-76);
          const origin=[W*.24-13,H-35];
          arrow(front,origin,first,41);
          pt(front,origin,5,cup,ink);
          text(front,W*.43,H-44,"分岔后的第一步","b");
          text(front,W*.43,H-21,"("+first.map(v=>v.toFixed(4)).join(", ")+")","n");
          api.say(rule==="all"?"把 20 局都用上，第一步几乎水平向右。<b>第 "+chosen.commands.length+" 步撞上障碍</b>，这里没有执行噪声。"
            :rule==="nearest"?"20 局都在，只借最近一条的方向。这局从下方绕过，走了 "+chosen.commands.length+" 步进圈。"
            :"只保留"+(rule==="up"?"上绕的 12":"下绕的 8")+" 局，还是按距离加权平均，这次 "+chosen.commands.length+" 步进圈。虚线留下另外两种平均的结果。");
        };
      }
    });
  }

  function queue() {
    let prefix=8, frame=3, persistent=false;
    mount(6,{
      label:"查看第几步用上新画面",ask:"拖动提示出现的时刻。只闪一帧，会被下一次生成用到吗？",
      height:()=>299,
      controls:button("reset","复原"),
      init(api) {
        row(api,'<span>连续执行</span>'+options("prefix",measured.map(r=>[r.exec_steps,r.exec_steps+" 步"]),3,"连续执行步数"));
        row(api,options("event",[[0,"只闪一帧"],[1,"一直偏着"]],0,"变化持续多久"));
      },
      pick(v,g,api){if(g==="prefix") prefix=+v;else persistent=!!+v;api.update();},
      act(name,api){
        frame=3;prefix=8;persistent=false; S.pick(api.root,"prefix","8");S.pick(api.root,"event","0");api.update();
      },
      draw(svg,W,H,api) {
        const x0=2, dx=(W-4)/17, X=i=>x0+dx*(i+.5);
        const rows=el("g",{},svg);
        const marker=el("g",{"aria-valuemin":2,"aria-valuemax":9},svg);
        pt(marker,[0,0],22,"transparent").setAttribute("class","hit");
        pt(marker,[0,0],8,paper,ink).setAttribute("class","knob");
        const change=v=>{frame=clamp(Math.round(v),2,9);api.update();};
        S.drag(marker,{label:"提示最先出现在第几步前",at:()=>[X(frame),133],
          move:x=>change((x-x0)/dx-.5),nudge:dx=>change(frame+dx),value:()=>frame+" 步前"});
        return ()=>{
          rows.replaceChildren();
          const r=M.schedule(prefix,frame,persistent);
          text(rows,0,17,"第一次生成 · 共 16 格","b");
          text(rows,W,17,"取 "+prefix+" 格","b","end");
          for(let i=0;i<16;i++) {
            const x=x0+i*dx, active=i>=1&&i<=prefix;
            el("rect",{x:x+1,y:31,width:dx-2,height:25,rx:2,fill:active?cup:"var(--g1)"},rows);
            const a=label(rows,x+dx/2,48,i===0?"×":String(i),active?"b":"s");
            if(active)a.style.fill="var(--i-dark)";
          }
          text(rows,0,77,"× 上一拍，跳过","s");
          text(rows,W,77,"黄格进入队列","s","end");
          text(rows,0,110,"每步前的画面","b");
          text(rows,W,110,"第 "+frame+" 步前"+(persistent?"开始偏":"闪一下"),"b","end");
          line(rows,X(2),133,X(9),133,"edge");
          for(let i=2;i<=9;i++)pt(rows,[X(i),133],2.5,mid);
          set(marker,{transform:"translate("+X(frame)+" 133)","aria-valuenow":frame,"aria-valuetext":frame+" 步前"});
          for(let i=1;i<=16;i++) {
            const present=persistent?i>=frame:i===frame;
            const used=i===r.next||i===r.previous;
            el("rect",{x:X(i)-dx/2+1.5,y:154,width:dx-3,height:28,rx:2,
              fill:present?cup:paper,stroke:used?ink:mid,"stroke-width":used?2.5:1},rows);
            const n=label(rows,X(i),173,String(i),used?"b":"s");
            if(present)n.style.fill="var(--i-dark)";
            if((i-1)%prefix===0)pt(rows,[X(i),196],3,ink);
          }
          text(rows,0,224,"● 重新生成动作","s");
          text(rows,W,224,"粗框 · 此次使用的两帧","s","end");
          label(rows,W/2,258,"第 "+r.next+" 步前，取第 "+r.previous+"、"+r.next+" 帧","b i-heading");
          label(rows,W/2,284,r.seen?"画面里还有线索":"线索已经不在了", "b");
          const wait=r.wait?"在此之前还要照旧走 <b>"+r.wait+" 步</b>。":"这次刚好赶上重新生成。";
          api.say(wait+(r.seen?"模型有机会用上新线索，能不能选对还要看它学过什么。"
            :"虽然第 "+frame+" 帧曾进过缓存，但它在下一次生成前已经被挤掉。"));
        };
      }
    });
  }

  function results() {
    let reward=false, pick=8;
    mount(7,{
      label:"改变比较指标并核对推积木的分组成绩",ask:"比较连走 2 步和 4 步。换一种计分，两者的顺序还一样吗？",
      height:()=>271,
      init(api) {
        row(api,options("score",[[0,"成功局数"],[1,"平均最高奖励"]],0,"比较指标")+
          '<span class="i-note">仿真实测 · 每组 100 局</span>');
        row(api,'<span>选一组</span>'+options("focus",measured.map(r=>[r.exec_steps,r.exec_steps+" 步"]),3,"查看一组"));
      },
      pick(v,g,api){if(g==="score")reward=!!+v;else pick=+v;api.update();},
      draw(svg,W,H,api) {
        const start=W<450?57:81,width=W-start-67;
        return ()=>{
          svg.replaceChildren();
          for(let i=0;i<=4;i++){
            const x=start+width*i/4;
            line(svg,x,30,x,262);
            label(svg,x,20,reward?String(i/4):String(i*25),"s");
          }
          measured.forEach((r,i)=>{
            const y=54+i*46, active=pick===r.exec_steps, value=reward?r.mean_max_reward:r.success/r.episodes;
            const g=el("g",{style:"cursor:pointer"},svg);
            el("rect",{x:0,y:y-20,width:W,height:40,class:"hit"},g);
            text(g,start-12,y+5,r.exec_steps+" 步",active?"b":"","end");
            el("rect",{x:start,y:y-8,width:width*value,height:16,rx:2,fill:active?cup:"var(--g3)"},g);
            text(g,start+width*value+7,y+5,reward?r.mean_max_reward.toFixed(3):r.success+" 局",active?"b n":"n");
            g.addEventListener("click",()=>{pick=r.exec_steps;S.pick(api.root,"focus",String(pick));api.update();});
          });
          const r=measured.find(q=>q.exec_steps===pick);
          const phrase=reward?"4 步比 2 步高出 0.048 分。只比均值，看不出有多少局过线。"
            :"2 步比 4 步多成了 6 局。8 步在这五组中最多，还没有试过其余前缀。";
          api.say("连走 "+pick+" 步，<b>"+r.success+" 局成功</b>，平均最高奖励 "+r.mean_max_reward.toFixed(3)+"。"+phrase);
        };
      }
    });
  }

  function sensors() {
    const orig=document.querySelector("#fig-12-8 img");
    if(!orig)return;
    let device="ram", crop;
    mount(8,{
      label:"主板上四台相机与策略真正接收的画面",ask:"同一套相机，换个零件，哪一路画面多了出来？",
      height:()=>1,
      controls:options("device",[["ram","插内存条"],["ssd","装固态硬盘"]],0,"主板装配任务"),
      init(api) {
        const extra=api.root.querySelector(".st-extra");
        extra.innerHTML='<div class="i-images"><div><span class="i-photo-label">现场装了四台相机</span><div class="i-crop i-setup"></div></div>'+
          '<div class="i-camera"><span class="i-photo-label"></span><div class="i-crop i-inputs"></div></div></div>';
        crop=extra.querySelector(".i-inputs");
        for(const c of extra.querySelectorAll(".i-crop")) {
          const img=orig.cloneNode();img.loading="eager";img.decoding="sync";img.alt=c===crop?"":"主板上方两台手腕相机，桌边另有两台";
          c.append(img);
        }
      },
      pick(v,g,api){device=v;api.update();},
      draw(svg,W,H,api){
        return ()=>{
          const ssd=device==="ssd";
          crop.classList.toggle("is-ssd",ssd);
          crop.previousElementSibling.textContent=ssd?"固态硬盘 · 策略收到三路画面":"内存条 · 策略收到两路画面";
          crop.querySelector("img").alt=ssd?"两路手腕与一路侧面视角的固态硬盘画面":"手腕两路相机看到的内存条画面";
          api.say(ssd?"表 3 比表 2 多了 <b>side_2</b>，就是桌边的第二台。原图只写了 side，编号要回观测配置里查。"
            :"表 2 只列出 <b>wrist_1、wrist_2</b> 两路图像。两台桌边相机都装着，策略却用不到它们的画面。");
        };
      }
    });
  }

  opening(); neighbor(); recovery(); fork(); queue(); results(); sensors();
})();
