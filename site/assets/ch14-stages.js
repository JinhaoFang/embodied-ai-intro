/* VLA 的输入与输出。开合只画请求，分档只改命令，生成进度与执行时间分开。
   末五步来自公开的逐局记录，网页可以按同样条件逐一重判。 */
(() => {
  const S = window.Stage, M = window.ActionLab, data = document.getElementById("experiment-data");
  if (!S || !M || !data || !document.getElementById("fig-14-6")) return;
  const [last, held, records] = JSON.parse(data.textContent);
  if (!records) return;
  const { el, text, set, options, button, clamp, lerp, ease } = S;
  const seq = n => Array.from({ length: n }, (_, i) => i);
  const round = (x, digits = 2) => +x.toFixed(digits);
  const show = (x,digits=2) => String(round(x,digits)).replace("-", "−");
  const sign = (x,digits = 2) => (round(x,digits)>0 ? "+" : "") + show(x,digits);
  const stroke = (svg,d,cls="hair") => el("path",{d,class:cls},svg);
  const line = (svg,x,y,to,cls="hair") => stroke(svg,"M"+x+" "+y+"H"+to,cls);
  const dot = (svg,cx,cy,r,fill="var(--g5)") => el("circle",{cx,cy,r,fill},svg);

  function gripper() {
    let raw = .2, invert = false, moving = false, duration = 1, was = 0, gap = 1;
    function change(api) {
      const target = -M.grip(raw,invert).command;
      was = gap; moving = !S.reduce && target !== was; duration = 0;
      if (!moving) gap = target;
      api.update();
    }
    const api = S.mount("fig-14-1", {
      label:"按 OpenVLA 的 LIBERO 脚本把夹爪末位换成开合请求", cls:"vla vla-grip",
      controls: options("signal",[[.2,"0.2"],[.5,"0.5"],[.8,"0.8"]],0,"模型末位假设值") +
        options("invert",[[0,"漏掉取反"],[1,"按脚本取反"]],0,"处理开合方向"),
      height:W=>W<560?284:251,
      draw(svg,W,H,api) {
        const small = W < 560, cx = small?W/2:W*.245, bottom = small?149:200;
        const k = small?.86:1.08;
        line(svg,small?16:W*.04,bottom,small?W-16:W*.45,"edge");
        const hand = S.gripper(svg,8), cup = S.cup(svg);
        cup.place(cx,bottom,54*k);
        const arrows=el("g",{},svg);
        const state = text(svg,cx,bottom+30,"","b","middle");
        const x = small?7:W*.515, right = small?W-7:W*.93, y = small?207:46;
        const spacing = small?30:58;
        const labels=["模型的最后一个数","乘 2 减 1，再取符号","送进 LIBERO"];
        const chain=labels.map((lab,i)=>{
          const name=text(svg,x,y+spacing*i,lab,i===2?"b":"");
          return {name,value:text(svg,right,y+spacing*i,"",i===2?"b":"n","end")};
        });
        return () => {
          const g=M.grip(raw,invert);
          hand.place(cx,bottom-22*k,k*(87+gap*31),k*1.24);
          arrows.replaceChildren();
          if (g.command) for (const side of [-1,1]) {
            const a=cx+side*76*k, b=a+side*(g.command>0?-1:1)*21*k, dy=bottom-74*k;
            const dir=Math.sign(b-a);
            stroke(arrows,"M"+a+" "+dy+"H"+b+"m"+(-dir*6)+" -5l"+(dir*6)+" 5l"+(-dir*6)+" 5","ink");
          }
          state.textContent = g.command ? (g.command>0?"请求合拢":"请求张开") : "方向未定";
          chain[0].value.textContent = raw;
          chain[1].value.textContent = sign(g.scaled)+" → "+sign(g.sign);
          chain[2].name.textContent = invert?"取反后发送":"直接发送";
          chain[2].value.textContent = sign(g.command);
          if (!g.command) api.say("正好在中点，取符号得到 <b>0</b>，取反还是 0。只凭这两行代码不能把它判成开或合。");
          else {
            const want=raw<.5?"合拢":"张开", sent=g.command>0?"合拢":"张开";
            api.say(invert ? "现在请求<b>"+sent+"</b>，跟模型的约定对上了。杯子还在图里，实际拿住没有得看反馈。" :
              "模型要"+want+"，环境却收到了<b>"+sent+"</b>的请求。把最后那次取反补上试试。");
          }
        };
      },
      pick(v,g,api){ if (g==="signal") raw=+v; else invert=!!+v; change(api); },
    });
    S.ticker(api.root,dt=>{
      if (!moving) return;
      duration=Math.min(1,duration+dt*2.5);
      gap=lerp(was,-M.grip(raw,invert).command,ease(duration)); moving=duration<1; api.update();
    });
  }

  function bins() {
    let n=8, target=0, shift=0, topBins=false;
    S.mount("fig-14-3",{
      label:"拖动想要的横移量，看最近的档中心和解码误差",cls:"vla vla-bins",
      ask:"拖圆点指定手要挪多远，再让它停回零",
      controls:options("bins",[8,9,128,255,256].map(i=>[i,i+" 档"]),0,"等宽中心数")+
        options("center",[[0,"对称范围"],[10,"范围右移 10 mm"]],0,"动作统计表范围") + button("zero","请求零位移") + button("top","试最后两个序号"),
      height:()=>259,
      draw(svg,W,H,api){
        const lo=18,w=W-36,X=v=>lo+(v+20)*w/40;
        text(svg,lo,23,"想要的位移","b");
        const request=text(svg,W-lo,23,"","b","end");
        line(svg,lo,54,W-lo,"edge");
        for (const val of [-20,-10,0,10,20]) {
          stroke(svg,"M"+X(val)+" 49v10","ray");
          text(svg,X(val),78,sign(val),"s","middle");
        }
        const knob=el("g",{},svg);
        el("circle",{r:8,class:"knob"},knob);
        el("circle",{r:21,class:"hit"},knob);
        const move=v=>{ topBins=false; target=clamp(round(v,3),-20,20); api.update(); };
        S.drag(knob,{label:"请求的位移，单位毫米",at:()=>[X(target),54],
          move:x=>move((x-lo)/w*40-20),nudge:(dx,dy)=>move(target+(dx-dy)*(n<20?.25:.01)),value:()=>target+" mm"});
        set(knob,{"aria-valuemin":-20,"aria-valuemax":20});
        const ruler=el("g",{},svg);
        const desc=text(svg,lo,113,"","b");
        const out=text(svg,lo,239,"","b");
        const err=text(svg,W-lo,239,"","b","end");
        return ()=>{
          const q=M.quantize(target,n,shift), start=shift-20;
          set(knob,{transform:"translate("+X(target)+" 54)","aria-valuenow":target,"aria-valuetext":target+" mm"});
          request.textContent=sign(target,3)+" mm";
          desc.textContent="可发出的位移 · "+sign(start)+" 到 "+sign(start+40)+" mm";
          ruler.replaceChildren();
          const count=Math.min(9,n), begin=clamp(q.index-4,0,n-count);
          const span=w/count, first=start+q.width*begin, axis=v=>lo+(v-first)/q.width*span;
          const y=159;
          for(let j=0;j<count;j++) {
            const x=lo+span*j, chosen=begin+j===q.index;
            line(ruler,x+1,y,x+span-1,"edge");
            dot(ruler,x+span/2,y,chosen?6:3.4,chosen?"var(--ink)":"var(--g3)");
            stroke(ruler,"M"+x+" "+(y-6)+"v12","hair");
          }
          stroke(ruler,"M"+(W-lo)+" "+(y-6)+"v12","hair");
          const dx=axis(q.decoded), wanted=clamp(axis(target),lo,W-lo);
          const marker=stroke(ruler,"M"+wanted+" "+(y-28)+"V"+(y-10)+"H"+dx+"v5","vla-difference");
          if(q.clipped) set(marker,{"stroke-dasharray":"3 3"});
          text(ruler,lo,194,sign(first,3),"s");
          text(ruler,W-lo,194,sign(first+count*q.width,3),"s","end");
          if (n>9) text(ruler,W/2,194,"局部放大 · 9 档","s","middle");
          out.textContent="解码 "+sign(q.decoded,4)+" mm";
          err.textContent="误差 "+show(q.error,4)+" mm";
          if(topBins) {
            const a=M.decode(255,-20,20), b=M.decode(256,-20,20);
            api.say("按 OpenVLA 默认解码规则，用 ±20 mm 这把尺，分档序号 255 解出 " + sign(a,4) +
              " mm，256 也解出 " + sign(b,4) + " mm。<b>两个序号共用最后一个中心。</b>");
            return;
          }
          const middle=shift?"中间位置现在是 +10 mm。":"";
          api.say(q.clipped ? "请求超出了可用范围，先被截到边上。<b>误差可以超过半档</b>，增加档数也补不回被截掉的部分。" :
            (target===0 && !shift ? (n%2 ? "中间有<b>正好为零</b>的一档。把范围整体右移，零还在中心吗？" :
              "零落在两档的边界。按本例的规则取右边，发出的请求仍是<b>"+sign(q.decoded,4)+" mm</b>。试试奇数个中心。") :
            middle + "一档宽 " + show(q.width,4) + " mm，范围内只算量化，误差最多<b>半档，约 " + show(q.width/2,4) + " mm</b>。"));
        };
      },
      pick(v,g,api){ topBins=false; if(g==="bins") n=+v; else shift=+v; api.update(); },
      act(name,api){
        topBins=name==="top";
        if(topBins) {
          n=255; shift=0; target=20;
          S.pick(api.root,"bins","255"); S.pick(api.root,"center","0");
        } else target=0;
        api.update();
      },
    });
  }

  function flow() {
    const rng=S.rng(14), noise=seq(200).map(()=>[S.gauss(rng),S.gauss(rng)]);
    const magnitude=Math.max(3,...noise.flat().map(Math.abs));
    let k=S.reduce?10:0, play=!S.reduce, side=0, index=0, histories;
    function compute(){histories=noise.map(point=>M.integrate(point,side));}
    compute();
    const api=S.mount("fig-14-4",{
      label:"动作块的两步横移量在生成过程中共同变化，选中一个候选查看两步示意",cls:"vla vla-flow",
      ask:"一颗点就是两步。盯住圈里的那一颗，看看它选哪一边",
      controls:options("side",[[0,"两边都行"],[-1,"先向左"],[1,"先向右"]],0,"图像和指令允许的走法")+
        button("sample","换一颗点")+button("play","暂停",true),
      height:W=>W<540?428:299,
      init(api){
        api.scene.insertAdjacentHTML("afterend",'<label class="vla-progress">生成进度<input type="range" min="0" max="10" step="1" value="0"><output></output></label>');
        api.root.querySelector("input").oninput=e=>{play=false;k=+e.target.value;api.update();};
      },
      draw(svg,W,H,api){
        const small=W<540, cx=small?W/2:W*.27, cy=small?125:150;
        const r=small?86:Math.min(108,W*.17), scale=(r-6)/magnitude;
        const X=x=>cx+x*scale,Y=y=>cy-y*scale;
        const tx=small?W/2:W*.765, ty=small?280:76, scaleX=Math.min(small?31:W*.048,39);
        text(svg,cx,19,"第二步横移 ↑","b","middle");
        line(svg,cx-r,cy,cx+r,"edge"); stroke(svg,"M"+cx+" "+(cy-r)+"V"+(cy+r),"edge");
        text(svg,cx,cy+r+24,"第一步横移 →","b","middle");
        const cloud=el("path",{class:"cloud","stroke-width":3.2},svg);
        const history=stroke(svg,"","vla-history");
        const focus=el("circle",{r:7,fill:"none",stroke:"var(--ink)","stroke-width":2},svg);
        const caption=text(svg,tx,ty-23,"选中点 · 候选动作","b","middle");
        const end=ty+(small?102:123);
        stroke(svg,"M"+tx+" "+ty+"V"+end,"ref");
        const trace=stroke(svg,"","ink");
        const nodes=seq(3).map(()=>dot(svg,0,0,4));
        const amounts=text(svg,tx,end+30,"","b","middle");
        const ctl=api.root.querySelector("input"), btn=api.root.querySelector('[data-do="play"]');
        return ()=>{
          const i=Math.floor(k),frac=k-i;
          const pts=histories.map(h=>h[i].map((value,j)=>lerp(value,h[Math.min(10,i+1)][j],frac)));
          set(cloud,{"stroke-width":i===10?7:3.2,d:pts.map(([a,b])=>"M"+X(a).toFixed(2)+" "+Y(b).toFixed(2)+"h0").join("")});
          const [a,b]=pts[index]; set(focus,{cx:X(a),cy:Y(b)});
          set(history,{d:"M"+[...histories[index].slice(0,i+1),pts[index]].map(([u,v])=>X(u)+" "+Y(v)).join("L")});
          const ys=[end,(ty+end)/2,ty],xs=[tx,tx+a*scaleX,tx+(a+b)*scaleX];
          set(trace,{d:"M"+xs.map((x,j)=>x+" "+ys[j]).join("L")});
          nodes.forEach((n,j)=>set(n,{cx:xs[j],cy:ys[j],r:j===2?6:4,fill:j?"var(--ink)":"var(--g3)"}));
          caption.textContent=(k===10?"生成结果":"候选动作")+" · 从下往上";
          amounts.textContent="第一步 "+sign(a)+"　第二步 "+sign(b);
          ctl.value=i; ctl.nextElementSibling.value=i+" / 10"; ctl.setAttribute("aria-valuetext",i+" 次");
          btn.textContent=S.reduce?(i===10?"看噪声":"看结果"):play?"暂停":i===10?"重新生成":"继续";
          if(i===10) api.say((side?"指令指定了方向，候选聚到同一处。":"两种走法都可行，候选分成两团。")+
            "圈里这一段<b>"+(a>0?"先右后左":"先左后右")+"</b>。换颗点再试，手仍没有执行任何一步。");
          else api.say("已做完 <b>"+i+" 次</b>更新。折线把当前两个数画成两步横移，向前的间隔只标先后。生成时两步都在改。");
        };
      },
      pick(v,_,api){side=+v;compute();k=S.reduce?10:0;play=!S.reduce;api.update();},
      act(name,api){
        if(name==="sample"){
          const flip=Math.sign(noise[index][0]-noise[index][1]);
          index=seq(noise.length).map(j=>(index+j+1)%noise.length).find(j=>Math.sign(noise[j][0]-noise[j][1])!==flip && Math.abs(noise[j][0]+noise[j][1])<2.4 && Math.abs(noise[j][0])<2.4);
        } else if(S.reduce)k=k===10?0:10;
        else { if (k===10)k=0; else if (play) k=Math.floor(k); play=!play; }
        api.update();
      },
    });
    S.ticker(api.root,dt=>{ if(play){ k=Math.min(10,k+dt*2.2);play=k<10;api.update(); } });
  }

  function cadence() {
    const rates=[50,20];
    let prefix=[25,16];
    S.mount("fig-14-5",{
      label:"两段预测各有 50 步，改变各自先用几步，比较下一次查询的时刻",cls:"vla",
      ask:"拖动两个圆点，试试让两次重查落在同一时刻",
      controls:button("equal","都用 16 步")+button("same","都在 0.5 秒重查")+button("reset","论文的两组设置"),
      height:()=>233,
      draw(svg,W,H,api){
        const l=14, w=W-2*l, X=t=>l+w*t/2500;
        const rows=rates.map((hz,i)=>{
          const y=61+i*88;
          const value=text(svg,l,y-31,"","b");
          const clock=text(svg,W-l,y-31,"","b","end");
          const width=w*1000/2500/hz;
          const bars=seq(50).map(j=>el("rect",{x:l+j*width,y:y-12,width:Math.max(.8,width-Math.min(1.4,width*.2)),height:24},svg));
          const handle=el("g",{},svg);
          stroke(handle,"M0 -21V20","ink");
          el("circle",{r:7.5,class:"knob"},handle);el("circle",{r:22,class:"hit"},handle);
          const move=n=>{prefix[i]=clamp(Math.round(n),1,50);api.update();};
          S.drag(handle,{label:hz+" Hz 组先用几步",at:()=>[X(M.timing(hz,prefix[i]).interval),y],
            move:x=>move((x-l)/width),nudge:(dx,dy)=>move(prefix[i]+dx-dy),value:()=>prefix[i]+" 步"});
          set(handle,{"aria-valuemin":1,"aria-valuemax":50});
          return {bars,handle,y,value,clock};
        });
        const join=stroke(svg,"","ref");
        line(svg,l,189,W-l,"edge");
        for(let i=0;i<=5;i++) {
          const x=X(i*500);
          stroke(svg,"M"+x+" 189v6","edge");
          text(svg,x,217,i/2+" s","s",i===0?"start":i===5?"end":"middle");
        }
        return ()=>{
          const time=rates.map((hz,i)=>M.timing(hz,prefix[i]).interval);
          rows.forEach(({bars,handle,y,value,clock},i)=>{
            value.textContent=rates[i]+" Hz · 先用 "+prefix[i]+" 步";
            clock.textContent=show(time[i]/1000)+" 秒";
            set(handle,{transform:"translate("+X(time[i])+" "+y+")","aria-valuenow":prefix[i],"aria-valuetext":prefix[i]+" 步"});
            bars.forEach((b,j)=>set(b,{fill:j<prefix[i]?"var(--g5)":"var(--g1)"}));
          });
          set(join,{d:"M"+X(time[0])+" 84V126",visibility:time[0]===time[1]?"visible":"hidden"});
          const original=prefix[0]===25 && prefix[1]===16;
          const status=time[0]===time[1]?"两组会在 <b>"+show(time[0]/1000)+" 秒</b>后重查，走过的步数却不同。" :
            (time[0]<time[1]?"50 Hz":"20 Hz")+" 组早 <b>"+show(Math.abs(time[0]-time[1])/1000)+" 秒</b>重查。";
          api.say((original?"论文设置。":"改过的假设。")+status+"先用圆点左侧的动作。这里没算推理耗时。");
        };
      },
      act(name,api){prefix=name==="same"?[25,10]:name==="equal"?[16,16]:[25,16];api.update();},
    });
  }

  function criteria() {
    const counts=[4,8,16,32,64,128,256];
    let n=128, tolerance=.25, seed=70, batch, single, all, maximum;
    function rebuild(){
      const match=r=>r.bins===n && r.tolerance_mm===tolerance;
      single=last.find(match).success; all=held.find(match).success;
      batch=records.filter(r=>r.bins===n).map(r=>({seed:r.seed,...M.judge(r,tolerance)}));
      maximum=Math.max(...batch.flatMap(r=>r.tail));
    }
    rebuild();
    function highlight(api) {
      for (const b of api.root.querySelectorAll("[data-trial]")) {
        b.tabIndex=+b.dataset.trial===seed?0:-1;
        b.setAttribute("aria-pressed",String(+b.dataset.trial===seed));
      }
    }
    function sync(api) {
      api.root.querySelector(".vla-stats").innerHTML="第 40 步 <b>"+single+"/200</b>　末五步 <b>"+all+"/200</b>";
      api.root.querySelectorAll("[data-trial]").forEach((b,i)=>{
        const r=batch[i], msg=r.held?"末五步全过":r.last?"仅末步判据通过":"末步未过";
        b.className=r.held?"all":r.last?"only":"miss";
        b.title="种子 "+r.seed+"，"+msg; b.setAttribute("aria-label",b.title);
      });
      highlight(api);
    }
    S.mount("fig-14-6",{
      id:"criteria",label:"选择档数、容差与种子，按末步和末五步重判一维实验",cls:"vla vla-results",
      ask:"点一颗空心圆，查出它是哪一步越过了界",
      controls:button("diff","再找一局改判",true)+button("reset","恢复原例"),
      height:W=>W<480?220:234,
      init(api){
        const above=api.root.querySelector(".st-extra");
        above.innerHTML='<div class="vla-opts"><span>档数</span>'+options("n",counts.map(v=>[v,v]),5,"不同中心数")+
          options("tol",[[.25,"±0.25 mm"],[1,"±1 mm"]],0,"容差")+
          '</div><div class="vla-stats"></div><div class="vla-samples" role="group" aria-label="200 局，按种子排列"></div>'+
          '<div class="vla-legend"><span>末五步全过</span><span>仅末步判据通过</span><span>末步未过</span></div>';
        const matrix=above.querySelector(".vla-samples");
        for(let i=1;i<=200;i++){
          const b=document.createElement("button"); b.type="button"; b.dataset.trial=i;
          b.onclick=()=>{seed=i;highlight(api);api.update();};
          b.onkeydown=e=>{
            const cols=getComputedStyle(matrix).gridTemplateColumns.split(" ").length;
            const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.key];
            if(!delta)return; e.preventDefault();
            const next=matrix.children[clamp(seed-1+delta,0,199)];
            next.click(); next.focus({preventScroll:true});
          };
          matrix.append(b);
        }
        sync(api);
      },
      pick(v,g,api){
        if(g==="n")n=+v;else tolerance=+v;
        rebuild();sync(api);api.update();
      },
      act(name,api){
        if(name==="reset"){
          n=128;tolerance=.25;seed=70;S.pick(api.root,"n","128");S.pick(api.root,"tol","0.25");
          rebuild();sync(api);
        }else{
          const next=seq(200).map(i=>batch[(seed+i)%200]).find(o=>o.last&&!o.held);
          if(next){seed=next.seed;highlight(api);}
        }
        api.update();
      },
      draw(svg,W,H,api){
        const l=13, y=H-44, x=i=>l+(W-2*l)*(i+.5)/5;
        const label=text(svg,l,23,"","b"), status=text(svg,W-l,23,"","b","end");
        line(svg,l,y,W-l,"edge");
        const lineAt=stroke(svg,"","ref");
        const marks=seq(5).map(i=>{
          const s=stroke(svg,"","vla-stem");
          const dot1=dot(svg,x(i),y,5);
          const v=text(svg,x(i),0,"","b halo","middle");
          text(svg,x(i),y+26,"第 "+(36+i)+" 步",W<410?"s":"","middle");
          return {s,dot1,v};
        });
        return ()=>{
          const r=batch[seed-1], limit=Math.max(tolerance*1.36, maximum);
          const Y=h=>y-h*(y-64)/limit;
          label.textContent="种子 "+seed+" · 误差 mm";
          status.textContent="虚线 "+tolerance+" mm";
          set(lineAt,{d:"M"+l+" "+Y(tolerance)+"H"+(W-l)});
          marks.forEach(({s,dot1,v},i)=>{
            const h=r.tail[i], top=Y(h), pass=h<=tolerance;
            set(s,{d:"M"+x(i)+" "+y+"V"+top});
            set(dot1,{cy:top,r:pass?4.5:6,fill:pass?"var(--ink)":"var(--paper)",stroke:"var(--ink)","stroke-width":2});
            const numberY=pass && top-Y(tolerance)<29 && y-top>26 ? top+23 : top-15;
            set(v,{y:numberY});
            v.textContent=h.toFixed(Math.abs(h-tolerance)<.0005 ? 5 : 3);
          });
          const missed=r.tail.flatMap((h,i)=>h>tolerance?[36+i]:[]);
          const note=!missed.length?"这五次采样都在范围内，但还不能证明一直静止。" :
            "第 "+missed.join("、")+" 步超差，"+(r.last?"只查末步就会放行。":"两种判法都没通过。");
          const delta=single-all;
          api.say("种子 "+seed+"，"+note+(delta?"这批共有 <b>"+delta+" 局</b>只通过末步判据。":"这批的两种合格数相同。可以换档数或收紧容差。"));
          const next=api.root.querySelector('[data-do="diff"]');
          next.disabled=!delta;
        };
      },
    });
  }

  gripper(); bins(); flow(); cadence(); criteria();
})();
