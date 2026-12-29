// 第 15 章。开场和三种记录是教学设定，延迟网格与判分数据由构建期读入。
(() => {
  const S = window.Stage, M = window.DeliveryModel, holder = document.getElementById("experiment-data");
  if (!S || !M || !holder || !document.getElementById("fig-15-5")) return;
  const [grid, last, five] = JSON.parse(holder.textContent);
  const { el, set, text, button, options, pick, clamp } = S;
  const stage = (n, opts) => S.mount("fig-15-" + n, { cls: "delivery", ...opts });
  const mid = (g,x,y,s,c = "") => text(g,x,y,s,c,"middle");
  const path = (g, d, cls, width) => el("path", { d, class:cls, ...(width ? {"stroke-width":width} : {}) }, g);
  const group = (title, content) => `<span class="d-group">${title}${content}</span>`;
  const reset = button("reset","重置");
  function controls(api, content) {
    const bar = document.createElement("div");
    bar.className = "d-controls";
    bar.innerHTML = content;
    api.root.querySelector(".st-extra").append(bar);
    return bar;
  }
  function slide(api, label, min, max, step, onInput) {
    const bar = document.createElement("label");
    bar.className = "d-slider";
    bar.innerHTML = `${label}<input type="range" min="${min}" max="${max}" step="${step}" aria-label="${label}"><output></output>`;
    api.scene.after(bar);
    const input = bar.querySelector("input"), output = bar.querySelector("output");
    input.oninput = () => { onInput(input.valueAsNumber); api.update(); };
    return (v, description) => { input.value = v; output.textContent = description; input.setAttribute("aria-valuetext",description); };
  }
  function cart(svg, ghost = false) {
    const g = el("g", {}, svg), paint = ghost ? { class: "d-dots" } : { fill: "var(--g5)" };
    el("rect", { x:-42, y:-40, width:84, height:26, rx:6, ...paint }, g);
    const wheels = [-26,26].map(x => {
      el("circle", { cx:x, cy:-11, r:10, ...paint }, g);
      if (!ghost) return path(g,`M${x-5} -11h10M${x} -16v10`,"",1.5);
    });
    if (ghost) path(g,"M-17 -76H17L13 -40H-13Z","d-dots");
    else S.cup(g).place(0,-40,34);
    return (x,y,scale,angle=0) => {
      set(g,{ transform:`translate(${x} ${y}) scale(${scale})` });
      if (!ghost) wheels.forEach((wheel,i) => set(wheel, { transform:`rotate(${angle} ${i ? 26 : -26} -11)`, stroke:"var(--g2)" }));
    };
  }

  // 两行共享外部坐标轴，轮子转过的弧长相同也可以对应不同的车身位移。
  function arrival() {
    let seconds = 6, mode = "slow", wheel = false, epoch = 0;
    stage(1, {
      label: "同一条三米直路，命令、轮轴和车身的距离",
      ask: "拖动车身，再换一次里程计的数据来源",
      controls: options("source", [["cmd","按命令"],["wheel","按轮轴"]],0,"里程计的来源") +
        button("run","重放",true) + reset,
      height: () => 308,
      init(api) { controls(api, group("行驶记录", options("trip",[["slow","甲"],["slip","乙"],["ok","丙"]],0,"选择一段记录"))); },
      draw(svg, W, H, api) {
        const s = clamp(W / 590,.63,1), pad = 50*s, unit = (W - pad*2)/3;
        const x = m => pad+m*unit, rows = [111,232];
        const read = rows.map((y, i) => {
          path(svg, `M4 ${y}H${W-4}`, "edge");
          return text(svg, 5, y - 89, "", "d-title");
        });
        const gate = x(3);
        path(svg, `M${gate} 34V${rows[1]+10}`, "ref");
        for (let i = 0; i <= 3; i++) {
          path(svg,`M${x(i)} 232v8`,"ink");
          mid(svg,x(i),260,i === 3 ? "门口 3 m" : i+" m","b");
        }
        const upper = cart(svg,true), lower = cart(svg);
        const clock = text(svg,W-5,22,"","b","end");
        const report = mid(svg,W/2,294,"","b");
        const handle = el("g",{"aria-valuemin":0,"aria-valuemax":6},svg);
        el("rect",{x:-43*s,y:-79*s,width:86*s,height:81*s,class:"hit"},handle);
        el("circle",{cx:0,cy:-26*s,r:7,class:"knob"},handle);
        // 以车身的实测位移反推记录时刻，拖轮轴或切换算法不会改写车身位置。
        const at = () => [x(M.trip(seconds,mode,wheel).actual),rows[1]];
        const change = value => { epoch++; seconds=clamp(Math.round(value*10)/10,0,6); api.update(); };
        S.drag(handle,{
          label:"沿路拖动车身回放，单位秒",at,
          value:()=>seconds.toFixed(1)+" 秒",
          move:u=>change((u-pad)/unit/M.trip(6,mode,wheel).actual*6),
          nudge:(dx,dy)=>change(seconds + .1*(dx-dy)),
        });
        handle.addEventListener("pointerdown",()=>{epoch++;handle.classList.add("by-pointer");});
        for(const k of ["keydown","blur"]) handle.addEventListener(k,()=>handle.classList.remove("by-pointer"));
        return () => {
          const t = M.trip(seconds,mode,wheel);
          upper(x(t.estimated),rows[0],s);
          lower(x(t.actual),rows[1],s,t.wheel * 180 / Math.PI / .1);
          set(handle,{transform:`translate(${at().join(" ")})`,"aria-valuenow":seconds,"aria-valuetext":seconds.toFixed(1)+" 秒"});
          read[0].textContent = `里程计　${t.estimated.toFixed(2)} 米`;
          read[1].textContent = `外部相机　${t.actual.toFixed(2)} 米`;
          report.textContent = `命令累计 ${t.command.toFixed(2)} m　轮轴折算 ${t.wheel.toFixed(2)} m`;
          clock.textContent = `${seconds.toFixed(1)} / 6 秒`;
          const gap = Math.abs(t.actual - t.estimated);
          api.say(seconds === 0 ? "出发时两边都在零点。重放一次，看看距离从哪里开始分开。" :
            seconds < 6 ? `车身还在门外。${gap > .004 ? "里程计已经多报 " + gap.toFixed(2) + " 米。" : "这时里程与外部记录吻合。"}` :
            mode === "ok" ? "这次三条记录都到 3 米。还得确认车已停稳、台面位置正确，才能考虑伸臂。" :
            mode === "slow" ? (wheel ? "轮子只转了相当于 2.5 米的圈数。改按轮轴算，里程和车身对上了。试试乙。" :
              "仪表报到站，车还差半米。保持这趟记录不动，改用车轮实际转过的圈数算里程。") :
            "即使改按轮轴算，仍会多报半米。车轮转够了，车身没跟上。这趟设定了打滑。");
        };
      },
      pick(v, group, api) {
        epoch++;
        if (group === "trip") mode=v;
        else wheel=v==="wheel";
        api.update();
      },
      act(name,api) {
        const id=++epoch;
        if(name==="reset"){
          seconds=6; mode="slow"; wheel=false;
          pick(api.root,"trip",mode);pick(api.root,"source","cmd");api.update(); return;
        }
        if(S.reduce){ seconds=6;api.update();return; }
        const start=performance.now();
        const tick = now => {
          if(id!==epoch)return;
          seconds=clamp(Math.floor((now-start)/100)/10,0,6);
          api.update();
          if(seconds<6)requestAnimationFrame(tick);
        };
        tick(start);
      },
    });
  }

  // 两局的前两层证据一样。直到补拍外部视角，才看见那一局里杯子、车或脚的变化。
  function evidence() {
    let task="pick", layer="plan", alternate=false;
    const records = {
      pick: {
        plan: "合拢手指，往上抬", read:"手已抬起，夹爪合到九成",
        question:"杯子离开桌面了吗？",
        note:"夹爪的读数只描述两指间距。换一局，这列数还可以保持一样。",
        outside:["杯子仍在桌上，先中止送达，查手指和杯壁有没有接触。","杯子和手都离开了桌面。已经提起，还要查搬运途中是否滑落。"],
      },
      drive: {
        plan:"车轮要向前滚 3 米",read:"两轮各转了相当于 3 米的圈数",
        question:"车身走到门前了吗？",
        note:"轮轴转角足够，车与地面之间仍有可能打滑。先要一条外部位置记录。",
        outside:["车身还差半米。要是轮径和标尺都对，就该查轮地打滑。","车身位置和轮轴推算吻合。位置条件满足，是否停稳要另看速度。"],
      },
      foot: {
        plan:"前脚落下，准备移重心",read:"腿伸到了预定角度，脚下有载荷",
        question:"这只脚能当固定支点吗？",
        note:"脚下有力还可能在滑。需要看脚相对地面是否持续留在原处。",
        outside:["前脚受力后滑离最初的接触点。把它当固定支点会算错身体位移。","这段记录中脚受力后保持在初触点。只支持这一步的接触判断。"],
      },
    };
    stage(3,{
      label:"更换任务，逐层比较命令、机身读数和接触证据",
      ask:"换一局，查哪一层才能看出差别？",
      controls:options("layer",[["plan","命令"],["read","身体读数"],["outside","外部录像"]],0,"调取证据")+
        button("other","换一局",true)+reset,
      height:()=>285,
      init(api){ controls(api,options("task",[["pick","抓杯"],["drive","送到门口"],["foot","下台阶"]],0,"任务")); },
      draw(svg,W,H,api) {
        const title=text(svg,4,21,"","d-title");
        const question=mid(svg,W/2,53,"","b");
        const world=el("g",{},svg);
        const result=mid(svg,W/2,H-5,"","b");
        function showHand(visible){
          const x = W/2;
          path(world,`M16 236H${W-16}`,"edge");
          const grip=S.gripper(world,89);
          grip.place(x,142,33,1.1);
          if (visible) S.cup(world).place(alternate ? x : x+70,alternate?156:236,37);
          else {
            S.ghost(world).place(x,156,37);
            mid(world,x,195,"杯子在哪里？","b");
          }
        }
        function showCart(visible){
          const goal=W-55, actual=goal-(alternate?0:Math.min(W*.24,130));
          path(world,`M16 231H${W-16}`,"edge");
          path(world,`M${goal} 98V231`,"ref");
          mid(world,goal,90,"门口","b");
          if(visible)cart(world)(actual,231,1);
          else cart(world,true)(goal,231,1);
          mid(world,(goal+15)/2,121,visible ? (alternate ? "车到了" : "差半米") : "推算的位置","b");
        }
        function showFoot(visible){
          const x = W/2 - 10;
          const slip=visible && !alternate ? 37 : 0;
          const front=x+69-slip;
          path(world,`M5 201H${x}v34H${W-5}`,"edge");
          const body=x-slip;
          path(world,`M${body-70} 119h137`,"d-stroke",22);
          for (const [u,v,w,z] of [[body-58,120,body-77,195],[body+48,120,front,229]]) {
            path(world,`M${u} ${v}l29 41L${w} ${z}`,"d-stroke",11);
            el("circle",{cx:w,cy:z,r:6,fill:"var(--g5)"},world);
          }
          if(visible){
            el("circle",{cx:x+69,cy:229,r:5,fill:"var(--cup)"},world);
            mid(world,x+69,255,"初触点","s");
            if(slip)path(world,`M${x+65} 218h-26l6 -5m-6 5l6 5`,"ink",2);
          } else {
            path(world,`M${x+39} 240h61`,"d-dots");
            mid(world,x+66,258,"会不会滑？","s");
          }
        }
        return()=>{
          const record=records[task], visible=layer==="outside";
          title.textContent=`${alternate?"乙":"甲"}　${record.plan}`;
          question.textContent=record.question;
          result.textContent=layer==="plan" ? "示意预定动作，尚无实际读数" : record.read;
          world.replaceChildren();
          ({pick:showHand,drive:showCart,foot:showFoot})[task](visible);
          api.say(visible ? record.outside[+alternate] :
            layer==="read" ? record.note :
            "这是程序发出的请求。先看身体返回了什么，再核对外部记录。");
        };
      },
      pick(value,group,api){
        if(group==="layer")layer=value;
        else task=value;
        api.update();
      },
      act(name,api){
        if(name==="other")alternate=!alternate;
        else{
          alternate=false;task="pick";layer="plan";
          pick(api.root,"task",task);pick(api.root,"layer",layer);
        }
        api.update();
      },
    });
  }

  function delay(){
    let period=2, lag=8, gain=.5, step=1, horizon=16, sync, summary;
    const compact = n => Math.abs(n)<.0001 && n!==0 ? n.toExponential(1) : String(+n.toFixed(4));
    stage(4,{
      label:"用不同时间的读数修正偏差，比较每步增益和测量延迟",
      ask:"沿曲线拖动圆点，追查这一步扣掉的是哪次读数",
      controls:button("next","下一步",true)+button("best","换成网格最快值")+reset,
      height:()=>307,
      init(api){
        controls(api,
          group("延迟",options("lag",[["8","8 ms"],["0","0 ms"]],0,"总延迟"))+
          group("周期",options("period",[1,2,4,8].map(t=>[String(t),t+" ms"]),1,"控制周期"))+
          group("看前几步",options("view",[16,40,200].map(t=>[String(t),String(t)]),0,"显示步数")));
        sync=slide(api,"每步增益 g",0,2,.005,g=>{gain=g;});
        summary=document.createElement("div");summary.className="d-summary";
        api.scene.after(summary);
      },
      draw(svg,W,H,api){
        const x0=47, right=W-18, y0=147, half=90;
        const status=mid(svg,W/2,21,"","d-title");
        const band=el("rect",{x:x0,width:right-x0,fill:"var(--g1)"},svg);
        const axes=[-1,0,1].map(sign=>{
          const y=y0-sign*half;
          path(svg,`M${x0} ${y}H${right}`,sign?"hair":"edge");
          return text(svg,x0-8,y+5,"","n","end");
        });
        const route=path(svg,"","ink",2.3),trace=path(svg,"","d-stroke",1.5);
        const ticks=[0,.5,1].map(k=>mid(svg,x0+k*(right-x0),261,"","n"));
        const prior=el("circle",{r:6,class:"d-dots"},svg);
        const rule=mid(svg,W/2,H-6,"","b");
        const knob=el("g",{"aria-valuemin":0},svg);
        el("circle",{r:20,class:"hit"},knob);el("circle",{r:8,class:"knob"},knob);
        let at=[x0,y0], n=horizon;
        const goto=i=>{step=clamp(Math.round(i),0,n-1); api.update();};
        S.drag(knob,{label:"当前步",at:()=>at,value:()=>step+" 步",
          move:u=>goto((u-x0)*n/(right-x0)),nudge:(dx,dy)=>goto(step+dx-dy)});
        knob.addEventListener("pointerdown",()=>knob.classList.add("by-pointer"));
        for(const k of ["keydown","blur"])knob.addEventListener(k,()=>knob.classList.remove("by-pointer"));
        return()=>{
          const d=lag/period, r=M.response(gain,d), {values}=r;
          // 纵轴超过 ±12 后保留首个越界点的真实值，横轴止于该点，避免发散后把初始区间压成直线。
          const stop=values.findIndex(v=>Math.abs(v)>12);
          n=Math.min(horizon,stop<0?values.length-1:stop);
          step=Math.min(step,n-1);
          const shown=values.slice(0,n+1), max=Math.max(1,Math.ceil(Math.max(...shown.map(Math.abs))));
          const x=i=>x0+(right-x0)*i/n;
          const y=i=>y0-half*values[i]/max;
          const p=i=>x(i)+" "+y(i);
          set(band,{y:y0-.05*half/max,height:.10*half/max});
          axes.forEach((a,i)=>{a.textContent=(i-1)*max;});
          ticks.forEach((t,i)=>{t.textContent=i===0?"0":i===1?"步数":n;});
          set(route,{d:shown.map((v,i)=>(i?"L":"M")+p(i)).join("")});
          const j=step-d, read=values[j]??1;
          set(trace,{d:`M${p(step)}V${y0+half}`+(j>=0?`M${p(j)}V${y0+half}`:"")});
          prior.style.display=j>=0 && d>0?"":"none";
          if(j>=0)set(prior,{cx:x(j),cy:y(j)});
          at=[x(step),y(step)];
          set(knob,{transform:`translate(${at.join(" ")})`,"aria-valuemax":n-1,"aria-valuenow":step,"aria-valuetext":"第 "+step+" 步"});
          const from=j<0?"开始前的 1":(d===0?"当前值":"第 "+j+" 步");
          status.textContent=`第 ${step} 步　用${from}修正`;
          const v=compact(values[step]), e=compact(values[step+1]);
          rule.textContent=`${v} − ${gain} × ${read<0?"("+compact(read)+")":compact(read)} ≈ ${e}`;
          if (rule.getComputedTextLength() > W-4) {
            rule.textContent=`偏差 ${v}　→　${e}`;
          }
          sync(gain,gain.toFixed(3));
          const stable = r.stable ? (r.settled===null?"稳定，200 步内样本不足":`${r.settled} 步 · ${r.settled*period} 毫秒进入并保持`)
            : gain===0?"没有修正":gain===r.edge?"临界振荡":"振荡发散";
          summary.innerHTML=`<span>延迟 <b>${d} 步</b></span><span>${stable}</span><span>稳定需 0 &lt; g &lt; ${d>1?"约 ":""}${compact(r.edge)}</span>`;
          const cut=n<horizon?`曲线在第 ${n} 步首次超出 ±12，截到该步。`:"";
          const note=gain===0?"比例为零，误差不变。" : gain===r.edge?"经过零点也可能又回到原处，试着降低增益。" :
            !r.stable?"同一份旧信息还在起作用。把延迟去掉，或换成网格内的最快稳定值。" :
              (r.settled===null?"误差会逐渐缩小，这次窗口还不够长。" :
                d===0?"这一拍就用这一拍的误差。把延迟改回 8 毫秒试试。" :
                  "曲线进灰带后还得保持到第 200 步。固定 8 毫秒延迟，改周期再选一次增益。");
          api.say(`这次读到 <b>${compact(read)}</b>，修正后是 ${e}。${cut}${note}`);
          api.root.querySelector('[data-do="next"]').textContent=step===n-1?"回第 0 步":"下一步";
        };
      },
      pick(v,g,api){
        if(g==="lag")lag=+v;
        if(g==="period")period=+v;
        if(g==="view")horizon=+v;
        api.update();
      },
      act(name,api){
        if(name==="best")gain=grid.find(r=>r.delay_steps===lag/period).fastest_gain;
        if(name==="next"){
          const n=Number(api.root.querySelector(".grab").getAttribute("aria-valuemax"));
          step=step===n?0:step+1;
        }
        if(name==="reset"){
          period=2;lag=8;gain=.5;step=1;horizon=16;
          for(const [g,v] of [["period","2"],["lag","8"],["view","16"]])pick(api.root,g,v);
        }
        api.update();
      },
    });
  }

  // 一次只在读者明确点击后调出两行结果。未选择或直接查看均不替读者填答案。
  function windowComparison(){
    const assigned={bins:64, mm:.25};
    let {bins,mm}=assigned;
    let opened=false, note, prompt, record, frozen=null, inputs;
    // 先看参考答案的人，之后再填的内容也属于改写。空白初稿同样保留。
    function capture(before){
      if(frozen!==null)return;
      frozen={before,text:note.value.trim()};
      record.textContent=before+(frozen.text ? "的预测　"+frozen.text : "未填写预测");
      prompt.textContent="可以在这里修改判断，原来的记录会保留。";
    }
    const api=stage(5,{
      label:"保存预测并比较同一批轨迹的两种判分窗口",ask:"同样 200 局，怎样算合格？",
      controls:button("show","调出两行记录",true)+button("restore","恢复题设"),
      height:()=>206,
      init(api){
        const area=api.root.querySelector(".st-extra");
        const draft=document.createElement("div");
        draft.className="d-review";
        draft.innerHTML=`<label><span>看数据前，我预计两组局数会怎样？为什么？</span><textarea autocomplete="off" rows="2" aria-label="我的预测" placeholder="可留空，直接查看"></textarea></label><div class="d-first"></div>`;
        area.append(draft);
        note=draft.querySelector("textarea");
        prompt=draft.querySelector("label span");
        record=draft.querySelector(".d-first");
        const answer=api.root.closest(".task")?.querySelector(".answer-task");
        const remember=before=>{capture(before);api.update();};
        const openedAnswer=()=>{if(answer?.open)remember("首次展开参考答案前");};
        answer?.addEventListener("toggle",openedAnswer);
        openedAnswer();
        // 从验收题回查原始数据时，保留本页未下载的草稿，不写入浏览器存储。
        for(const link of api.root.closest(".task-body")?.querySelectorAll('a[href*="ch14"]')||[]){
          if(!link.hasAttribute("download")){
            link.target="_blank";
            link.relList.add("noopener");
            link.setAttribute("aria-label",link.textContent+"（新标签页）");
          }
          link.addEventListener("click",()=>remember("首次点开判分资料前"));
        }
        inputs=controls(api,"");
        inputs.classList.add("d-window-input");
        inputs.innerHTML=`<label>档数<select>${[4,8,16,32,64,128,256].map(n=>`<option>${n}</option>`).join("")}</select></label>
          <label>容差<select><option value=".25">0.25 毫米</option><option value="1">1 毫米</option></select></label>`;
        const [n,t]=inputs.querySelectorAll("select");
        n.onchange=()=>{bins=+n.value;api.update();};
        t.onchange=()=>{mm=+t.value;api.update();};
      },
      draw(svg,W,H,api){
        const scene=el("g",{},svg);
        function drawWindow(i, title, wins) {
          const top=i*94+20, width=W-12;
          text(scene,6,top,title,"b");
          text(scene,W-6,top,opened ? `${wins} / 200` : "? / 200","d-title","end");
          if(opened) {
            // 同一批样本，两个嵌套集合按结果分组，点序不代表轨迹编号。
            const cols=50, dx=width/cols, dy=13, radius=Math.min(4.2,dx*.33);
            for (let j=0;j<200;j++){
              el("circle",{cx:6+dx*((j%cols)+.5), cy:top+18+Math.floor(j/cols)*dy,r:radius,
                fill:j<wins?"var(--cup)":"var(--g2)"},scene);
            }
          } else {
            const dx=width/5;
            for(let j=0;j<5;j++){
              const x=6+dx*(j+.5), checked=i===1||j===4;
              path(scene,`M${x-dx*.4} ${top+43}h${dx*.8}`, checked?"ink":"hair",checked?4:1);
              mid(scene,x,top+30,String(36+j),checked?"b":"s");
              if(checked)mid(scene,x,top+66,"查","b");
            }
          }
        }
        return()=>{
          inputs.hidden=!opened;
          const [n,t]=inputs.querySelectorAll("select");
          n.value=String(bins); t.value=mm===1?"1":".25";
          scene.replaceChildren();
          const result=opened?M.compare(last,five,bins,mm):null;
          drawWindow(0,"只查第 40 步",result?.last);
          drawWindow(1,"第 36–40 步都要合格",result?.five);
          const show=api.root.querySelector('[data-do="show"]');
          show.textContent=opened?"收起记录":"调出两行记录";
          show.setAttribute("aria-expanded",String(opened));
          api.root.querySelector('[data-do="restore"]').hidden=!opened;
          const original=bins===assigned.bins && mm===assigned.mm;
          const condition=`${bins} 档，容差 ${mm} 毫米。`;
          if(!opened){
            api.say(condition+(frozen===null ? "下排多检查了四个时刻。可以先写下判断，也可以直接看记录。" :
              "打开记录会沿用这组条件。"));
          } else {
            api.say(condition+"黄点是合格局，按结果分组。"+(original ?
              "自己算一下相差多少局，再想想这些采样点能证明什么。" :
              "这是另一组条件，记录验收结果前请恢复题设。"));
          }
        };
      },
      act(name,api){
        if(name==="restore")({bins,mm}=assigned);
        else {
          opened=!opened;
          if(opened)capture("首次调出本图记录前");
        }
        api.update();
      },
    });
    return {
      api,
      predictionLines(){
        const current=note.value.trim();
        if(frozen===null)return ["预测草稿　"+(current||"未记录")];
        const lines=[frozen.before+"的预测　"+(frozen.text||"未记录")];
        if(current!==frozen.text)lines.push("后续改写　"+(current||"未记录"));
        return lines;
      },
    };
  }

  // 所有作答仅存在当前标签页的 DOM 中。只有读者亲手点击时才下载包含本人输入的纯文本。
  function worksheet(comparison) {
    const body=comparison.api.root.closest(".task-body");
    if(!body)return;
    const marks=[...body.querySelectorAll(":scope > p")].filter(p=>/^[①②③④]|^自查/.test(p.querySelector("strong")?.textContent||""));
    if(marks.length!==5)return;
    const names=["抓取偏差与证据","两行对照和适用范围","六种职责与暂停条件","路线、反证和建议复核"];
    const hints=["时间从哪里算起？扣除运动后还剩什么？","固定了什么？两行各写判据、分子和分母。差几局？能证明什么？","标明数据来源与缺失信号，写出谁接管、怎样确认已停和恢复条件。","预算怎么分？哪条结果会让我改选？我亲自核过哪一项？"];
    const intro=document.createElement("div");
    intro.className="d-review";
    intro.textContent="可在各项下方记下判断。回查第 14 章会打开新标签页。草稿只留在本页，刷新会丢失，离开前可下载自己的记录。";
    marks[0].before(intro);
    const fields=names.map((name,i)=>{
      const row=document.createElement("div"); row.className="d-review";
      row.innerHTML=`<label>我的判断 · ${name}<textarea autocomplete="off" rows="${i===2?5:3}" placeholder="${hints[i]}"></textarea></label>
        <div class="d-actions"><label>完成方式<select aria-label="${name}的完成方式"><option value="">未标记</option>
          <option>独立完成</option><option>提示后完成</option><option>Agent 协作</option><option>未验证</option></select></label>
        <button class="st-btn" type="button">下载我的记录</button></div>`;
      marks[i+1].before(row);
      return row;
    });
    function download(){
      const lines=["移动机械臂验收记录",""];
      fields.forEach((row,i)=>{
        const state=row.querySelector("select").value||"未标记";
        lines.push(names[i]+"　"+state);
        if(i===1)lines.push(...comparison.predictionLines());
        lines.push(row.querySelector("textarea").value.trim()||"未填写","");
      });
      const link=document.createElement("a");
      link.href=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"}));
      link.download="移动机械臂验收记录.txt";
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    }
    for(const row of fields)row.querySelector("button").addEventListener("click",download);
  }
  arrival(); evidence(); delay(); worksheet(windowComparison());
})();
