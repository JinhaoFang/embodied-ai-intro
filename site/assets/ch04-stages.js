(() => {
  const S=window.Stage,M=window.DemoLearning,table=document.getElementById("experiment-data");
  if(!S||!M||!table||!document.getElementById("fig-4-2"))return;
  const {el,text,set,clamp}=S, [rows]=JSON.parse(table.textContent), data=M.organize(rows);
  const sheet=document.querySelector("#fig-4-10 img");
  const mid=(p,x,y,s,cls="")=>text(p,x,y,s,cls,"middle");
  const line=(p,d,cls="edge")=>el("path",{d,class:cls},p);
  const hand=e=>e.hand==="left"?"左":"右";
  const inject=(host,where,id)=>{if(!host)return false;const t=document.createElement("div");t.id=id;host[where](t);return true;};
  function photo(svg,x,y,width,i){
    const frame=el("svg",{x,y,width,height:width*.75,overflow:"hidden",viewBox:`${4+(i%5)*328} ${4+Math.floor(i/5)*248} 320 240`},svg);
    el("image",{href:sheet.src,width:1640,height:496},frame);
    return frame;
  }
  function opening(){
    if(!sheet||!inject(document.querySelector(".opening"),"prepend","choice04"))return;
    let reveal=true;
    S.mount("choice04",{
      label:"两局不同开场，相同的十四个关节值",cls:"choice04",
      controls:S.options("camera",[["none","只给关节值"],["show","加上相机"]],1,"给策略哪些输入"),
      height:W=>Math.min(242,(W-8)*.375)+78,
      pick(v,_,api){reveal=v==="show";api.update();},
      draw(svg,W,H,api){
        const width=(H-78)/.75;
        const slots=[0,3].map((j,i)=>{
          const x=W/2+(i?4:-4-width),cx=x+width/2;
          const camera=photo(svg,x,1,width,j);
          const hidden=el("g",{},svg);
          el("rect",{x,y:1,width,height:H-78,fill:"var(--g1)"},hidden);
          mid(hidden,cx,(H-78)/2,"相机未接入","b");
          mid(svg,cx,H-55,`第 ${data[j].episode} 局`,"b");
          // 每个小点代表一列，非零的两格是夹爪请求。
          const r=data[j].rows[1],cell=Math.min(15,(width-12)/14);
          r.state.forEach((v,k)=>el("circle",{cx:cx+(k-6.5)*cell,cy:H-32,r:Math.min(5,cell*.36),fill:v?"var(--cup)":"var(--g3)"},svg));
          return show=>{set(camera,{visibility:show?"visible":"hidden"});set(hidden,{visibility:show?"hidden":"visible"});};
        });
        mid(svg,W/2,H-7,"关节记录　灰点为 0，黄点为 1","s");
        return ()=>{
          slots.forEach(f=>f(reveal));
          api.say(reveal?"杯子一右一左，下面的十四个数却一模一样。把相机关掉，还能区分吗？":"两个输入完全相同。固定选左或固定选右，都会在其中一局选错。");
        };
      }
    });
  }

  function split(){
    let ids=[15958,15959];
    const cache=new Map();
    const other=(index,value,api)=>{
      const old=ids[index];
      if(ids[1-index]===value)ids[1-index]=old;
      ids[index]=value;
      api.update();
    };
    S.mount("fig-4-2",{
      label:"任选两局留出，现场重算最近邻的验证误差",ask:"换掉一局，看看验证误差和训练集的左右手比例",
      cls:"split04",height:W=>W<520?260:238,
      controls:S.button("both","留两局右手") + S.button("mixed","一左一右")+S.button("reset","复位"),
      init(api){
        const box=api.root.querySelector(".st-extra");
        for(const i of [0,1]){
          const label=document.createElement("label");label.textContent=i?"和 ":"验证局 ";
          const select=document.createElement("select");
          data.forEach(e=>select.add(new Option(`${e.episode} · ${hand(e)}`,e.episode)));
          select.value=ids[i];select.addEventListener("change",()=>other(i,+select.value,api));label.append(select);box.append(label);
        }
      },
      act(v,api){ids=v==="both"?[15956,15957]:v==="mixed"?[15957,15959]:[15958,15959];api.update();},
      draw(svg,W,H,api){
        const small=W<520,dx=(H-42)/10,max=Math.max(...data.map(e=>e.rows.length));
        const left=91,end=small?W-14:W*.61;
        const bars=data.map((e,i)=>{
          const y=12+i*dx;
          text(svg,3,y+4,`${e.episode}　${hand(e)}`,"s");
          return el("rect",{x:left,y:y-5,width:(end-left)*e.rows.length/max,height:10},svg);
        });
        const info=small?[mid(svg,W/2,H-17,"","b")]:[text(svg,W*.68,53,"随机留帧　0.0040","s"),text(svg,W*.68,89,"两局完整留出","b"),text(svg,W*.68,127,"","big")];
        return ()=>{
          api.root.querySelectorAll("select").forEach((s,i)=>{s.value=ids[i];});
          const key=[...ids].sort().join("-");
          if(!cache.has(key)) cache.set(key,M.holdout(data,ids));
          const r=cache.get(key),l=data.filter(e=>!ids.includes(e.episode)&&e.hand==="left").length;
          bars.forEach((bar,i)=>set(bar,{fill:ids.includes(data[i].episode)?"var(--cup)":"var(--g2)"}));
          info.at(-1).textContent=small?`随机帧 0.0040　整局 ${r.mae.toFixed(4)}`:r.mae.toFixed(4);
          api.say(`黄色的 ${r.m} 帧留作验证。训练侧 ${r.n} 帧，左手 ${l} 局、右手 ${8-l} 局。<b>平均误差 ${r.mae.toFixed(4)}</b>，和随机留帧考的是不同题。`);
        };
      }
    });
  }

  function feedback(){
    let release=true;
    S.mount("fig-4-4",{
      label:"松开时，示范和运行中的后果不同",ask:"在抬手前改一次决定，哪张桌子上的杯子会跟着变？",
      controls:S.options("action",[["lift","继续夹住"],["release","提前松手"]],1,"抬手之前的决定"),
      height:()=>245,
      pick(v,_,api){release=v==="release";api.update();},
      draw(svg,W,H,api){
        const x=W*.25,y=W*.75,s=Math.min(1,W/570);
        const frames=[x,y].map((u,j)=>{
          mid(svg,u,22,j?"实际执行":"读取示范","b");
          const grip=S.gripper(svg,45),cup=S.cup(svg);
          line(svg,`M${u-W*.22} 210h${W*.44}`);
          const label=mid(svg,u,236,"","s");
          return hold=>{
            grip.place(u,123,(hold?35:59)*s,s);
            cup.place(u,hold?123+22*s:210,34*s);
            label.textContent=hold?"随手抬起":"留在桌上";
          };
        });
        return ()=>{
          frames[0](true);frames[1](!release);
          api.say(release?"示范文件不会因为模型想松手而改变。真把它松开，下一次看到的就是留在桌上的杯子。":"两个杯子都抬起来了。两边看起来一样，只有右边会受这次决定影响。");
        };
      }
    });
  }

  function mean(){
    let group="all";
    S.mount("fig-4-6",{
      label:"十条真实标签的平均动作",ask:"如果知道杯子在左边或右边，最佳常数会移到哪儿？",
      controls:S.options("input",[["all","不分左右"],["left","左侧 4 局"],["right","右侧 6 局"]],0,"用于计算的分组"),
      height:()=>274,pick(v,_,api){group=v;api.update();},
      draw(svg,W,H,api){
        const width=Math.min(294,W-66),left=W/2-width/2+10;
        const X=v=>left+(v-.955)*width/.055,Y=v=>212-(v-.955)*166/.055;
        line(svg,`M${left} 46V212h${width}`,"ray");
        mid(svg,W/2,16,"纵轴右爪　横轴左爪","s");
        for (const v of [.97,1]){
          text(svg,left-7,Y(v)+4,v.toFixed(2),"s","end");mid(svg,X(v),231,v.toFixed(2),"s");
          line(svg,`M${left} ${Y(v)}H${X(1.01)}M${X(v)} ${Y(1.01)}V212`,"hair");
        }
        const a=data.find(e=>e.hand==="left").pair,b=data.find(e=>e.hand==="right").pair;
        line(svg,`M${X(a[0])} ${Y(a[1])}L${X(b[0])} ${Y(b[1])}`,"ref");
        [a,b].forEach((p,j)=>{
          const x=X(p[0]),y=Y(p[1]);
          el("circle",{cx:x,cy:y,r:10,fill:"var(--cup)"},svg);
          text(svg,x+(j?-17:17),y+4,j?"右手先收":"左手先收","b halo",j?"end":"start");
        });
        const ring=el("circle",{r:14,fill:"none",stroke:"var(--ink)","stroke-width":2.7},svg);
        const label=mid(svg,W/2,H-7,"","b");
        return ()=>{
          const subset=data.filter(e=>group==="all"||e.hand===group),p=M.mean(subset);
          set(ring,{cx:X(p[0]),cy:Y(p[1])});label.textContent=`均值圈　(${p[0].toFixed(3)}, ${p[1].toFixed(3)})`;
          api.say(group==="all"?"两种标签取平均，结果落在中间。十个开局里，没有一局这样同时收两只手。":
            `按开局照片中杯子所在的一侧分组，${subset.length} 局都由${hand(subset[0])}手起步。均值与这组标签重合。`);
        };
      }
    });
  }

  function chunks(){
    let step=8,stride=1;
    S.mount("fig-4-7",{
      label:"六步动作预测，比较重查次数和覆盖预测",ask:"拖到第八步，对照两种办法分别用了哪几份预测",
      height:()=>339,controls:S.options("stride",[[6,"整块执行"],[1,"每步重查"]],1,"重查间隔")+S.button("reset","复位"),
      pick(v,_,api){stride=+v;api.update();},
      act(_,api){step=8;stride=1;S.pick(api.root,"stride",1);api.update();},
      draw(svg,W,H,api){
        const l=20,r=W-68,cell=(r-l)/11,X=i=>l+(i-1)*cell;
        const ticks=Array.from({length:12},(_,i)=>mid(svg,X(i+1),21,i+1,"s"));
        text(svg,W-4,21,"权重","s","end");
        const lanes=Array.from({length:12},(_,i)=>{
          const y=43+20*i;
          const block=el("rect",{x:X(i+1)-cell*.38,y:y-5,width:cell*(Math.min(6,12-i)-.24),height:10,rx:2,fill:"var(--g2)"},svg);
          const mark=el("rect",{y:y-5,width:cell*.76,height:10,fill:"var(--cup)"},svg);
          const w=text(svg,W-3,y+4,"","s","end");
          return {block,mark,w};
        });
        const ruler=line(svg,"","ray"), handle=el("g",{},svg);
        el("circle",{r:20,class:"hit"},handle);el("circle",{r:8,class:"knob"},handle);
        const update=v=>{step=clamp(Math.round(v),1,12);api.update();};
        S.drag(handle,{label:"看第几步",at:()=>[X(step),295],move:x=>update(1+(x-l)/cell),nudge:(dx,dy)=>update(step+dx-dy)});
        mid(svg,W/2,H-8,"每行是一份六步预测，只显示前十二步","s");
        return ()=>{
          const votes=M.vote(step,stride);
          lanes.forEach(({block,mark,w},i)=>{
            const v=votes.find(q=>q.start===i+1);
            set(block,{opacity:i%stride===0?(i<step?1:.35):0});set(mark,{x:X(step)-cell*.38,visibility:v?"visible":"hidden"});
            w.textContent=v?(v.weight*100).toFixed(1)+"%":"";
          });
          set(ruler,{d:`M${X(step)} 26V294`});set(handle,{transform:`translate(${X(step)} 295)`,"aria-valuenow":step,"aria-valuemin":1,"aria-valuemax":12});
          ticks.forEach((n,i)=>set(n,{class:i+1===step?"t b":"t s"}));
          api.say(stride===1?`第 ${step} 步有 <b>${votes.length} 份</b>预测，最早的一份来自第 ${votes[0].start} 步，占 ${(100*votes[0].weight).toFixed(1)}%。`:
            `第 ${step} 步只用第 ${votes[0].start} 步给出的那一块。第 ${votes[0].start+6} 步才会再问。`);
        };
      }
    });
  }

  function routes(){
    let weight=50;
    S.mount("fig-4-8",{
      label:"两条折线路径的逐点加权平均",ask:"拖动中间的拐点，看两条路按比例平均后能不能走",
      controls:S.button("left","只走左路")+S.button("right","只走右路")+S.button("reset","各占一半"),
      height:()=>322,
      act(v,api){weight=v==="left"?0:v==="right"?100:50;api.update();},
      draw(svg,W,H,api){
        const cx=W/2,cy=148,s=Math.min(2,W/137),X=x=>cx+x*s;
        const path=x=>`M${cx} ${cy+60*s}L${X(x)} ${cy}L${cx} ${cy-60*s}`;
        [-48,48].forEach(v=>line(svg,path(v),"ref"));
        el("circle",{cx,cy,r:19*s,fill:"var(--g2)"},svg);
        const route=line(svg,"","ink"),g=el("g",{},svg);
        el("circle",{r:20,class:"hit"},g);el("circle",{r:9,class:"knob"},g);
        const setWeight=v=>{weight=clamp(Math.round(v),0,100);api.update();};
        S.drag(g,{label:"右路的比例，百分比",at:()=>[X(M.route(weight/100).x),cy],move:x=>setWeight(((x-cx)/(48*s)+1)*50),nudge:(dx,dy)=>setWeight(weight+dx-dy)});
        mid(svg,cx,17,"终点","s");mid(svg,cx,cy+60*s+19,"起点","s");
        const label=mid(svg,cx,H-7,"","b");
        return ()=>{
          const q=M.route(weight/100);
          set(route,{d:path(q.x)});set(g,{transform:`translate(${X(q.x)} ${cy})`,"aria-valuenow":weight,"aria-valuemin":0,"aria-valuemax":100});
          label.textContent=`左路 ${100-weight}%　右路 ${weight}%`;
          api.say(q.hit?"<b>经过障碍。</b>虚线两条路各自能走，实线却切进了圆里。只换比例也要重查整段。":
            `<b>绕开了。</b>最近处留有 ${q.margin.toFixed(1)} cm。这里把移动物体简化为点，圆半径 19 cm。`);
        };
      }
    });
  }

  function photos(){
    if(!sheet)return;
    let show=false;
    S.mount("fig-4-10",{
      label:"十局开场，第 0 帧图片和第 1 帧先变的夹爪",ask:"开局只有杯沿露出来的那几局，哪只手先动？",
      height:W=>{const n=W<610?2:5;return Math.ceil(10/n)*((Math.min(W,n*210)-(n-1)*6)/n*.75+29);},
      controls:S.options("hand",[["hide","看开局"],["show","对照动作"]],0,"选手记录"),
      pick(v,_,api){show=v==="show";api.update();},
      draw(svg,W,H,api){
        const n=W<610?2:5,width=Math.min(W,n*210),cell=(width-(n-1)*6)/n,h=.75*cell;
        const labels=data.map((e,j)=>{
          const x=(W-width)/2+(j%n)*(cell+6),y=Math.floor(j/n)*(h+29);
          photo(svg,x,y,cell,j);
          return mid(svg,x+cell/2,y+h+17,"","s");
        });
        return ()=>{
          labels.forEach((node,j)=>{node.textContent=show?`${data[j].episode}　${hand(data[j])}手`:String(data[j].episode);});
          api.say(show?"开局照片和先动的手，十局都对得上。第 15952、15954、15957 局的蓝杯只露出一部分，能否认出来还要另测。":"先看杯子在画面的哪一侧，再对照同一局里先合拢的夹爪。没有训练图像分类器。");
        };
      }
    });
  }

  function paired(){
    const tables=document.getElementById("7-九倍的差距有多少来自近邻")?.closest(".sec")?.querySelectorAll("table");
    const host=tables?.[1]?.parentElement;
    if(!host||!inject(host.matches(".sec")?tables[1]:host,"before","probe04"))return;
    let gap=1;
    const results=Array.from({length:5},(_,i)=>M.probe(data,i+1));
    S.mount("probe04",{
      label:"固定验证中心，只改变训练取样点的间距",ask:"把两侧的训练帧拉远。中心不动，误差会怎样变？",
      controls:S.options("gap",results.map((_,i)=>[i+1,`${i+1} 帧`]),0,"取样距离"),height:()=>288,
      pick(v,_,api){gap=+v;api.update();},
      draw(svg,W,H,api){
        const left=23,cell=(W-46)/10,X=i=>left+i*cell;
        mid(svg,W/2,17,"每 11 帧一段　中间一帧始终用于验证","s");
        const samples=Array.from({length:11},(_,i)=>{
          const x=X(i);mid(svg,x,82,String(i-5),"s");
          return el("circle",{cx:x,cy:51,r:i===5?8:5,fill:i===5?"var(--cup)":"var(--g2)"},svg);
        });
        const handles=[-1,1].map(sign=>{
          const g=el("g",{},svg);
          el("circle",{r:19,class:"hit"},g);el("circle",{r:7,class:"knob"},g);
          const change=v=>{gap=clamp(Math.round(v),1,5);S.pick(api.root,"gap",gap);api.update();};
          S.drag(g,{label:sign===1?"右侧训练帧间隔":"左侧训练帧间隔",at:()=>[X(5+sign*gap),51],move:x=>change(sign*(x-X(5))/cell),nudge:(dx,dy)=>change(gap+sign*(dx-dy))});
          return ()=>set(g,{transform:`translate(${X(5+sign*gap)} 51)`,"aria-valuenow":gap,"aria-valuemin":1,"aria-valuemax":5});
        });
        const bars=results.map((r,i)=>{
          const y=119+i*30;
          text(svg,1,y+5,`± ${i+1} 帧`,"s");
          text(svg,W-2,y+5,r.mae.toFixed(5),"n","end");
          return el("rect",{x:56,y:y-5,height:10,width:(W-139)*r.mae/.015},svg);
        });
        mid(svg,W/2,H-5,"同一批 154 个验证中心　308 个训练样本","s");
        return ()=>{
          handles.forEach(f=>f());bars.forEach((b,i)=>set(b,{fill:i===gap-1?"var(--cup)":"var(--g2)"}));
          api.say(`每段只取第 ${6-gap} 和第 ${6+gap} 帧进训练池，验证仍取第 6 帧。平均绝对误差 <b>${results[gap-1].mae.toFixed(5)}</b>。`);
        };
      }
    });
  }
  opening();split();feedback();mean();chunks();routes();photos();paired();
})();
