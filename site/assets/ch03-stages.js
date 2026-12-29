(() => {
  const S = window.Stage, M = window.WorldSteps;
  if (!S || !M || !document.getElementById("fig-3-3")) return;
  const { el, set, text, clamp } = S;
  const mid = (p, x, y, v, cls = "") => text(p, x, y, v, cls, "middle");
  const line = (p, d, cls = "edge") => el("path", { d, class: cls }, p);
  function slider(svg, { label, left, right, y, min, max, change, get }) {
    line(svg, `M${left} ${y}H${right}`);
    const X = v => left + (right - left) * (v - min) / (max - min);
    const g = el("g", {}, svg);
    el("circle", { r: 21, class: "hit" }, g); el("circle", { r: 8, class: "knob" }, g);
    const go = v => change(clamp(Math.round(v), min, max));
    S.drag(g, { label, at: () => [X(get()), y], move: x => go(min + (x - left) / (right - left) * (max - min)),
      nudge: (dx, dy) => go(get() + dx - dy) });
    return () => set(g, { transform: `translate(${X(get())} ${y})`, "aria-valuemin": min, "aria-valuemax": max, "aria-valuenow": get() });
  }
  function inject(host, where, id) {
    if (!host) return false;
    const target = document.createElement("div"); target.id = id; host[where](target); return true;
  }
  function opening() {
    if (!inject(document.querySelector(".opening"), "prepend", "first-fall")) return;
    const { before, z, step } = M.crossing(60, 0);
    let mode = 0;
    S.mount("first-fall", {
      label: "小球在相邻两次更新间穿过薄板", ask: "离薄板只差一步。再算一步，会碰上吗？", cls: "first-fall",
      controls: S.options("time", [[0, "上一步"], [1, "下一步"], [2, "查中间"]], 0, "观察时刻"),
      height: () => 250,
      pick(v, _, api) { mode = +v; api.update(); },
      draw(svg, W, H, api) {
        const cx = W / 2, scale = 279, Y = h => 74 + (3 - h) * scale, r = .025 * scale;
        el("rect", { x: cx - Math.min(118, W * .35), y: Y(3.005), width: Math.min(236, W * .7), height: scale * .01, fill: "var(--ink)" }, svg);
        text(svg, cx + 24, 64, "薄板　3 m", "s");
        for (const h of [3.1, 3, 2.9, 2.8, 2.7, 2.6, 2.5]) {
          const u = cx - Math.min(118, W * .35);
          line(svg, `M${u} ${Y(h)}h9`, "edge");
          if (h === 2.7 || h === 2.5) text(svg, u + 14, Y(h) + 4, h.toFixed(1), "s");
        }
        const old = el("circle", { cx, cy: Y(before), r, class: "ref" }, svg);
        const path = line(svg, `M${cx} ${Y(before)}V${Y(z)}`, "ref");
        const ball = el("circle", { cx, r, fill: "var(--cup)", stroke: "var(--cup-shade)" }, svg);
        const a = text(svg, cx - 18, Y(before) + 4, `${before.toFixed(3)} m`, "b", "end");
        const b = text(svg, cx + 18, Y(z) + 4, `${z.toFixed(3)} m`, "b");
        const t = mid(svg, cx, H - 6, "", "s");
        return () => {
          set(ball, { cy: Y(mode === 2 ? M.high : mode ? z : before) });
          set(old, { opacity: mode ? 1 : 0 }); set(path, { opacity: mode === 2 ? 1 : 0 });
          set(a, { opacity: mode ? .7 : 1 }); set(b, { visibility: mode ? "visible" : "hidden" });
          t.textContent = mode === 2 ? "线段只用来检查两点之间是否穿过" : `第 ${mode ? step : step - 1} 个物理步　每步 1/60 秒`;
          api.say(["球还在板上方。小球每一步都查重叠，下一步会查到什么？",
            "球已经在板下面。只查这两个位置，程序会报两次都没碰到。",
            "把上一步到下一步扫一遍，球心经过 3.030 m 时球底刚碰到板面。示意停在首次接触处，未算反弹。"][mode]);
        };
      }
    });
  }

  function clocks() {
    let hz = 100, fps = 30, decimation = 10, frame = 3;
    S.mount("fig-3-2", {
      label: "物理、渲染和决策三条时间轴", cls: "clocks03", ask: "拖动圆点逐帧看，再把画面帧率加倍",
      controls: S.options("hz", [[100,"100 步/秒"],[200,"200 步/秒"]], 0, "物理频率") +
        S.options("fps", [[30,"30 帧/秒"],[60,"60 帧/秒"]], 0, "渲染帧率") +
        S.options("dec", [[10,"隔 10 步决定"],[20,"隔 20 步决定"]], 0, "决策间隔") + S.button("reset","复位"),
      height: () => 223,
      pick(v, group, api) {
        if (group === "hz") hz = +v;
        if (group === "fps") { frame = Math.max(1, Math.round(frame * (+v / fps))); fps = +v; }
        if (group === "dec") decimation = +v;
        api.redraw();
      },
      act(_, api) {
        hz = 100; fps = 30; decimation = 10; frame = 3;
        for (const [name, v] of [["hz", hz], ["fps", fps], ["dec", decimation]]) S.pick(api.root, name, v);
        api.redraw();
      },
      draw(svg, W, H, api) {
        const X = t => 52 + (W - 80) * t / .2;
        const area = el("rect", { y: 13, height: 136, fill: "var(--g1)" }, svg);
        [hz, fps, hz / decimation].forEach((freq, j) => {
          const y = 34 + j * 48;
          text(svg, 0, y + 4, ["物理", "画面", "决策"][j], "b");
          line(svg, `M52 ${y}H${X(.2)}`, "hair");
          for (let k = 1; k <= freq * .2; k++) {
            const x = X(k / freq);
            if (!j) line(svg, `M${x} ${y-9}v18`, "ray");
            else if (j === 1) el("rect", { x:x-4, y:y-4, width:8, height:8, fill:"var(--g5)" }, svg);
            else el("circle", { cx:x, cy:y, r:7, fill:"var(--cup)", stroke:"var(--cup-shade)" }, svg);
          }
        });
        const guide = line(svg, "", "ink");
        const knob = slider(svg, { label: "第几帧", left:X(1/fps), right:X(.2), y:165, min:1, max:fps/5,
          get:()=>frame, change:v=>{frame=v;api.update();} });
        [0,100,200].forEach(v=>mid(svg,X(v/1000),H-20,v+" ms","s"));
        return () => {
          const x = X(frame / fps), x0 = X((frame - 1) / fps);
          set(area, { x:x0, width:x-x0 }); set(guide, {d:`M${x} 10V160`}); knob();
          const seq = [1,2,3].map(k=>M.clocks(hz,fps,k));
          api.say(`第 ${frame} 帧，间隔内算了 <b>${M.clocks(hz,fps,frame)} 个物理步</b>。前三个间隔依次为 ${seq.join("、")} 步。每隔 ${1000*decimation/hz} 毫秒才做一次决定。`);
        };
      }
    });
  }

  function tunnel() {
    let hz = 60, offset = 0, sweep = false;
    const data = new Map([60,250,1000].map(f=>[f,Array.from({length:65},(_,i)=>M.crossing(f,i))]));
    S.mount("fig-3-3", {
      label: "一颗球以不同起始高度下落的 65 次检测", ask: "每个小点代表一个起点。把起点抬高半米，结果会变吗？", cls:"clocks03",
      controls: S.options("rate", [[60,"1/60 秒"],[250,"1/250 秒"],[1000,"1/1000 秒"]], 0, "物理步长") +
        S.options("detector", [["end","只查步末"],["swept","扫过中间"]], 0, "检测方式") + S.button("half","抬到 80.50 m") + S.button("reset","复位"),
      height:()=>259,
      pick(v, group, api) { if (group === "rate") hz = +v; else sweep = v === "swept"; api.update(); },
      act(v, api) {
        if (v === "half") offset=50;
        else { hz=60; offset=0; sweep=false; S.pick(api.root,"rate",60); S.pick(api.root,"detector","end"); }
        api.update();
      },
      draw(svg, W, H, api) {
        const x0=23,x1=W-23,scale=(x1-x0)/1.45,cx=W/2,X=z=>cx+(3-z)*scale;
        const label=mid(svg,cx,17,"","b");
        el("rect",{x:X(M.high),width:.06*scale,y:40,height:65,fill:"var(--g1)"},svg);
        el("rect",{x:X(3.005),width:.01*scale,y:40,height:65,fill:"var(--ink)"},svg);
        line(svg,`M${x0} 74H${x1}`,"hair");
        const a=el("circle",{cy:74,r:4,fill:"var(--g5)"},svg),b=el("circle",{cy:74,r:5,fill:"var(--cup)",stroke:"var(--cup-shade)"},svg);
        const route=line(svg,"","ref");
        text(svg,x0,119,"高　3.7 m","s");mid(svg,cx,119,"板　3 m","s");text(svg,x1,119,"2.3 m　低","s","end");
        const tally=mid(svg,cx,152,"","b"), X0=i=>x0+i/64*(x1-x0);
        const dots=Array.from({length:65},(_,i)=>el("circle",{cx:X0(i),cy:177,r:Math.min(4,(x1-x0)/150)},svg));
        const knob=slider(svg,{label:"在 80 米基础上增加的厘米数",left:x0,right:x1,y:203,min:0,max:64,get:()=>offset,change:v=>{offset=v;api.update();}});
        const cursor=line(svg,"","ray");
        text(svg,x0,242,"80.00 m","s");text(svg,x1,242,"80.64 m","s","end");
        const height=mid(svg,cx,242,"","b");
        return ()=>{
          const trials=data.get(hz), row=trials[offset], detected=r=>sweep?r.swept:r.hit;
          const n=trials.filter(detected).length;
          label.textContent=`球心　${row.before.toFixed(3)} → ${row.z.toFixed(3)} m`;
          set(a,{cx:X(row.before)});set(b,{cx:X(row.z)});
          set(route,{d:sweep?`M${X(row.before)} 74H${X(row.z)}`:""});
          dots.forEach((dot,i)=>set(dot,{fill:detected(trials[i])?"var(--cup)":"var(--g3)"}));
          tally.textContent=`黄色命中　${n} / 65`;height.textContent=`${(80+offset/100).toFixed(2)} m`;
          knob();set(cursor,{d:`M${X0(offset)} 165V194`});
          api.say(detected(row)?(row.hit?"<b>发现了。</b>这一步结束时，球心刚好在 2.970 到 3.030 m 的区间里。":"<b>扫到了。</b>步末已经过板，连接两个球心，途中经过了检测区。"):
            "<b>漏掉了。</b>两次记录分列检测区两侧。可以移动起点、缩短步长，或保持两个位置不变，改查中间。");
        };
      }
    });
  }

  function limit() {
    let degrees = -180, restricted = true;
    S.mount("fig-3-4", {
      label:"肘关节限位下的最短伸展距离", ask:"把肘折到底，切换教学文件里的限位",
      controls:S.options("limit",[["urdf","遵守限位"],["free","忽略限位"]],0,"关节角约束") + S.button("corner","直角姿势") + S.button("fold","折到底") + S.button("reset","复位"),
      height:W=>W<590?378:302,
      pick(v,_,api){restricted=v==="urdf";api.update();},
      act(v,api){degrees=v==="corner"?-90:-180;if(v==="reset"){restricted=true;S.pick(api.root,"limit","urdf");}api.update();},
      draw(svg,W,H,api){
        const small=W<590,cx=small?W/2:W*.3,cy=198,s=3.06;
        const X=x=>cx+s*x,Y=y=>cy-s*y;
        const hole=el("circle",{cx,cy,fill:"var(--g1)"},svg);
        const a=line(svg,`M${cx} ${cy}V${Y(30)}`,"joint03"),b=line(svg,"","joint03"),ideal=line(svg,"","ref");
        el("circle",{cx,cy,r:6,fill:"var(--g5)"},svg);
        el("circle",{cx,cy:Y(30),r:6,class:"knob03"},svg);
        const hand=el("circle",{r:8,fill:"var(--cup)",stroke:"var(--cup-shade)"},svg);
        const rows=["肩固定在 90°","","",""].map((v,i)=>text(svg,small?W/2:W*.58,(small?255:67)+i*(small?20:32),v,i===3?"b":"",small?"middle":"start"));
        const knob=slider(svg,{label:"请求的肘角，度",left:32,right:W-32,y:H-40,min:-180,max:180,get:()=>degrees,change:v=>{degrees=v;api.update();}});
        [-180,0,180].forEach((v,i)=>mid(svg,32+i*(W-64)/2,H-11,v+"°","s"));
        return ()=>{
          const actual=M.elbow(degrees,restricted), goal=M.elbow(degrees,false);
          set(hole,{r:s*M.elbow(180,restricted).r});set(b,{d:`M${cx} ${Y(30)}L${X(actual.x)} ${Y(actual.y)}`});
          set(ideal,{d:actual.clamped?`M${cx} ${Y(30)}L${X(goal.x)} ${Y(goal.y)}`:""});
          set(hand,{cx:X(actual.x),cy:Y(actual.y)});knob();
          rows[1].textContent=`请求肘角　${degrees}°`;
          rows[2].textContent=`用于计算　${(actual.angle*180/Math.PI).toFixed(1)}°`;
          rows[3].textContent=`手尖距肩　${actual.r.toFixed(2)} cm`;
          api.say(actual.clamped?"<b>请求已超限。</b>虚线指向原来的目标，实线只折到文件允许的边界，灰色内圈都够不到。":
            `手尖在 (${(actual.x/100).toFixed(3)}, ${(actual.y/100).toFixed(3)}) m。${Math.abs(actual.angle)>2.6?"这是纯几何结果，超出了 URDF 限位。":"这一角度符合肘关节限位。"}`);
        };
      }
    });
  }

  function checking() {
    if (!inject(document.getElementById("44-同一个一步两种写法"),"after","step-checks")) return;
    let atEnd = true, stable = false;
    S.mount("step-checks",{
      label:"同一段运动在每步和末步检查下的差别",ask:"十个小步里，第六步碰到目标。什么时候检查？",
      controls:S.options("when",[["end","只在最后查"],["each","逐步查"]],0,"结果检查")+
        S.options("stay",[["pass","只经过"],["hold","到达后留下"]],0,"预设运动"),
      height:()=>191,
      pick(v,group,api){if(group==="when")atEnd=v==="end";else stable=v==="hold";api.update();},
      draw(svg,W,H,api){
        const X=i=>22+i*(W-44)/9;
        ["位置满足条件的时刻","程序检查的时刻"].forEach((s,j)=>text(svg,3,15+j*71,s,"b"));
        const marks=Array.from({length:10},(_,i)=>{
          mid(svg,X(i),170,String(i+1),"n");
          return [el("circle",{cx:X(i),cy:43,r:8},svg),el("circle",{cx:X(i),cy:113,r:8},svg)];
        });
        return ()=>{
          const {steps,first}=M.check(atEnd,stable);
          marks.forEach(([pass,read],i)=>{
            const visited=(atEnd?i===9:true)&&(!first||i<first);
            set(pass,{fill:steps[i]?"var(--cup)":"var(--g2)"});
            set(read,{fill:visited?"var(--ink)":"none",stroke:"var(--g4)","stroke-dasharray":visited?"":"2 3"});
          });
          api.say(first?`第 <b>${first}</b> 步读到条件成立。${first===6?"按首次命中就停，后面的空圈不会再检查。":"这一次直到末步仍满足条件。"}`:
            "第 10 步才检查，已经找不到第 6 步的经过。上排是预先给出的整段运动，下排实心点才是实际检查。");
        };
      }
    });
  }

  function ring(){
    let hull=true,x=0,radius=8;
    S.mount("fig-3-6",{
      label:"圆环中垂直穿入的钉子和不同碰撞近似",ask:"拖动钉子。画面上的孔和引擎里的孔一样大吗？",
      controls:S.options("shape",[["hull","单个凸包"],["hole","保留孔"]],0,"碰撞形状")+
        S.options("width",[[8,"细钉"],[22,"粗钉"]],0,"钉子半径")+S.button("reset","复位"),
      height:W=>W<500?241:314,
      pick(v,group,api){if(group==="shape")hull=v==="hull";else radius=+v;api.update();},
      act(_,api){x=0;radius=8;hull=true;S.pick(api.root,"shape","hull");S.pick(api.root,"width",8);api.update();},
      draw(svg,W,H,api){
        const cx=[W*.25,W*.75],cy=H*.5,s=Math.min((W*.25-6)/51,(H*.5-35)/51);
        mid(svg,cx[0],19,"画出来的环","b");mid(svg,cx[1],19,"参与碰撞的形状","b");
        const parts=cx.map((u,j)=>{
          el("circle",{cx:u,cy,r:s*46,fill:"var(--g2)"},svg);
          const hole=el("circle",{cx:u,cy,r:20*s,fill:"var(--paper)"},svg);
          el("circle",{cx:u,cy,r:20*s,stroke:"var(--g4)","stroke-dasharray":"3 4",fill:"none"},svg);
          const g=el("g",{},svg),peg=el("circle",{fill:"var(--cup)",stroke:"var(--cup-shade)","stroke-width":2},g);
          el("circle",{r:20,class:"hit"},g);
          const change=v=>{x=clamp(Math.round(v),-28,28);api.update();};
          S.drag(g,{label:j?"移动碰撞截面上的钉子":"移动外观图里的钉子",at:()=>[u+s*x,cy],
            move:v=>change((v-u)/s),nudge:(dx,dy)=>change(x+dx-dy)});
          return ()=>{
            set(hole,{visibility:j&&hull?"hidden":"visible"});set(peg,{r:radius*s});
            set(g,{transform:`translate(${u+s*x} ${cy})`,"aria-valuemin":-28,"aria-valuemax":28,"aria-valuenow":x,"aria-valuetext":`偏移 ${x} 毫米`});
          };
        });
        const result=mid(svg,W/2,H-7,"","b");
        return ()=>{
          parts.forEach(fn=>fn());
          const ok=M.clears(x,radius,hull),raw=M.clears(x,radius,false);
          result.textContent=`孔半径 20 mm　钉半径 ${radius} mm　偏 ${Math.abs(x)} mm`;
          api.say(ok?"<b>能无接触地通过。</b>孔保留下来了，偏移和钉半径相加仍小于孔半径。":
            !raw?(Math.abs(x)+radius===20?"恰好擦边，没有间隙。这里把不接触作为通过条件。":"钉子已碰到环壁。即使去掉封孔的凸包，仍不能无接触地穿入。"):
              "从外观看，细钉能通过。单个凸包却封住了孔，换成保留孔的碰撞形状再看。");
        };
      }
    });
  }
  opening(); clocks(); tunnel(); limit(); checking(); ring();
})();
