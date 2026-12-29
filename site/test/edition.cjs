/* 从真实离线首页进新书，逐章检查导航、概览、关键缩写、非默认条件和退路。 */
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");
const base=pathToFileURL(path.resolve(process.argv[2]||"build/offline")+path.sep);
const url=n=>new URL((n?"chapters/pilot/ch"+String(n).padStart(2,"0")+"/":"")+"index.html",base).href;
const rows=[0,6,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1];

// 从真实可点区域按下，移开再拉回，不依赖能走通的预设按钮。
async function dragAndReturn(p,knob,n,mobile){
  const vertical=[5,9,10].includes(n);
  const delta=({2:35,4:130,5:90,6:-110,7:-48,9:-35,10:-34,12:35,13:66,14:78})[n];
  assert.ok(delta,"拖动方向未配置 "+n);
  const at=()=>knob.evaluate(el=>{
    const target=el.querySelector(".hit") || el;
    const r=target.getBoundingClientRect();
    const x=r.x+r.width/2,y=r.y+r.height/2;
    return {x,y,hit:el.contains(document.elementFromPoint(x,y)),value:+el.getAttribute("aria-valuenow")};
  });
  await knob.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  const origin=await at();
  assert.ok(origin.hit,"第 "+n+" 章拖柄未命中 "+JSON.stringify(origin));
  const cdp=mobile?await p.context().newCDPSession(p):null;
  async function move(fraction,kind="Move"){
    const x=origin.x+(vertical?0:delta*fraction);
    const y=origin.y+(vertical?delta*fraction:0);
    if(mobile) await cdp.send("Input.dispatchTouchEvent",{type:"touch"+kind,touchPoints:kind==="End"?[]:[{x,y,id:1}]});
    else if(kind==="End")await p.mouse.up();
    else {await p.mouse.move(x,y);if(kind==="Start")await p.mouse.down();}
  }
  await move(0,"Start");
  for(const k of [.2,.45,.7,1])await move(k);
  const end=await at();
  for(const k of [.67,.33,0])await move(k);
  await move(0,"End");
  if(cdp)await cdp.detach();
  const back=await at();
  const log="第 "+n+" 章 "+JSON.stringify({origin,end,back});
  assert.notEqual(end.value,origin.value,log);
  assert.ok(Math.abs(vertical?end.y-origin.y:end.x-origin.x)>1,log);
  assert.equal(back.value,origin.value,log);
}

async function inspect(p,n,mobile) {
  const scene=p.locator("#fig-"+n+"-1");
  if(!rows[n] || n===1) return;
  const press=async selector=>{
    const node=scene.locator(selector);
    if(mobile) await node.tap(); else await node.click();
  };
  const act=key=>press('[data-do="'+key+'"]');
  const pick=(group,key)=>press('[data-group="'+group+'"][data-pick="'+key+'"]');
  const say=async pattern=>assert.match(await scene.locator(".st-say").innerText(),pattern,"第"+n+"章 "+pattern);
  const initial=await scene.locator(".st-say").innerText();
  const knob=scene.locator(".grab").first();
  if(n!==15){
    for(const handle of await scene.locator(".grab").all()){
      await dragAndReturn(p,handle,n,mobile);
      await act("reset");
    }
  }
  switch (n) {
    case 2:
      await act("near");await say(/够得到/);await act("deep");await say(/差 10 厘米/);break;
    case 4:
      await act("switch");await say(/撞上/);await pick("first","1");await pick("second","1");await say(/两次都选右/);break;
    case 5:
      await act("hand");await say(/手指之间空着/);await act("all");await say(/还在桌上/);
      await act("swap");await say(/离开桌面/);break;
    case 6:
      for(let k=1;k<=3;k++){await act("give");await say(/75%/);}
      await say(/前三次全做完/);await act("back");await say(/2 次做完/);break;
    case 7:
      await pick("wrist","right");await say(/前方10 厘米/);await act("align");await say(/前后相差为零/);break;
    case 8:
      await pick("look","lamp");await say(/两个停车点/);await pick("look","window");await pick("look","door");
      await say(/刚才看见过/);break;
    case 9:
      await pick("elbow","-1");await say(/终点能放下/);await act("switch");await say(/会碰柱/);
      await act("reach");await say(/合成一种/);await knob.press("ArrowUp");await say(/还差/);break;
    case 10:
      await pick("spring","7");await say(/14 牛/);await act("level");await say(/下压力仍为零/);break;
    case 11:
      await say(/第 100 次.*还没找到/);await act("more");await act("more");await say(/第 220 次.*找到路了/);break;
    case 12:{
      await pick("shape","parts");await say(/都留有空隙/);await act("edge");await say(/贴边/);
      const boundary=async (key,x,width)=>{
        await knob.press(key);
        const actual=await scene.locator(".overlap").evaluate(el=>[+el.getAttribute("x"),+el.getAttribute("width")]);
        assert.deepEqual(actual,[x,width]);
      };
      await boundary("ArrowRight",20,1);await boundary("End",22,16);await boundary("Home",-38,16);
      await pick("shape","none");await say(/没有这件底座/);break;
    }
    case 13:
      await act("third");await say(/第 3 局.*1、22、6/);break;
    case 14:
      await say(/8、9/);await pick("queue","2");await say(/2、3/);break;
    case 15:
      await knob.evaluate(el=>el.closest("svg").scrollIntoView({block:"center",behavior:"instant"}));
      {
        const box=async()=>knob.evaluate(el=>{
          const {e:x,f:y}=el.getScreenCTM(), r=el.ownerSVGElement.getBoundingClientRect();
          return {x,y,u:(x-r.left)/r.width,v:(y-r.top)/r.height,width:r.width};
        });
        const a=await box();
        assert.ok(a.u>.67 && a.u<.77 && a.v>.67 && a.v<.8,"折扣拖柄与刻度脱节");
        if(mobile){
          const cdp=await p.context().newCDPSession(p);
          const touch=(type,u)=>cdp.send("Input.dispatchTouchEvent",{type:"touch"+type,
            touchPoints:type==="End"?[]:[{x:a.x-u*a.width,y:a.y,id:1}]});
          await touch("Start",0);
          for(const dx of [.08,.18,.3,.42]) await touch("Move",dx);
          await touch("End");
          await cdp.detach();
        }else{
          await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(a.x-.42*a.width,a.y,{steps:5});await p.mouse.up();
        }
        assert.ok((await box()).u<.4 && Number(await knob.getAttribute("aria-valuenow"))<.9);
        await say(/立刻拿/);
        await knob.press("End");await say(/等一步更划算/);
        await knob.press("Home");await say(/立刻拿/);
      }
      await act("tie");await say(/打平/);await pick("bonus","0");await say(/立刻拿/);break;
    case 16:
      await pick("mode","code");await say(/状态没有改变/);await pick("input","1");await say(/重新建立/);
      await pick("input","0");await say(/三组/);break;
    case 17:
      await pick("phase","1");await say(/杯子没有/);await pick("phase","2");await say(/预想落空/);
      await pick("actual","yes");await say(/吻合/);break;
    case 18:
      await pick("sponge","near");await say(/先拿起/);await pick("sponge","miss");await say(/又去找/);break;
    case 20:
      for(const [price,expect] of [[1,/全部最省.*28/],[2,/常用区最省.*41/],[6,/并列.*45/],[7,/近半区最省.*45/]]){
        await pick("price",String(price));await say(expect);
      }
  }
  await act("reset");
  assert.equal(await scene.locator(".st-say").innerText(),initial,"第 "+n+" 章复原");
}
async function walk(browser,width,height,js) {
  const mobile=width<500,errors=[];
  const p=await browser.newPage({viewport:{width,height},offline:true,javaScriptEnabled:js,
    isMobile:mobile,hasTouch:mobile,colorScheme:width===390?"dark":"light",reducedMotion:"reduce"});
  p.setDefaultTimeout(8000);
  p.on("pageerror",e=>errors.push(e.message));
  p.on("console",m=>{if(m.type()==="error")errors.push(m.text());});
  p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  const fail=[];
  await p.goto(url(0));
  await p.locator(".hero [data-continue]").click();
  for(let n=1;n<=20;n++){
    await p.waitForURL(url(n));
    await p.evaluate(()=>document.fonts.ready);
    assert.equal(await p.locator("main h1").count(),1);
    const nav=p.locator(".sidebar a[aria-current='page']");
    assert.equal(await nav.count(),1);
    assert.equal(await nav.evaluate(a=>a.href),url(n));
    if(js && rows[n])await p.locator("#fig-"+n+"-"+rows[n]+".st").waitFor();
    if(js && n===1)await p.locator(".pilot-demo").waitFor();
    const info=await p.evaluate(()=>{
      const main=document.querySelector("main");
      const header=main.querySelector(".ch-basis");
      return {basis:header.getBoundingClientRect().bottom,
        anchors:[...main.querySelectorAll(".ch-overview a")].filter(a=>!a.hash||!document.getElementById(decodeURIComponent(a.hash.slice(1)))?.getClientRects().length).map(a=>a.textContent),
        overflow:document.documentElement.scrollWidth-innerWidth,
        text:main.innerText};
    });
    if(info.basis>height || info.overflow>0 || info.anchors.length)fail.push([n,Math.round(info.basis),info.overflow,info.anchors]);
    const text=info.text.replace(/\s+/g,"");
    if([1,5,16].includes(n))for(const pair of ["视觉语言模型（vision-languagemodel，VLM）","视觉语言动作模型（vision-language-actionmodel，VLA）"])
      assert.ok(text.toLowerCase().includes(pair.toLowerCase()),"第 "+n+" 章 "+pair);
    assert.ok(!text.includes("叫电梯")&&!text.includes("叫梯"),"第 "+n+" 章日常用语");
    if(js){
      assert.equal(await p.locator("main .st").count(),rows[n],"第"+n+"章的交互数");
      await inspect(p,n,mobile);
    } else assert.equal(await p.locator("main figure:visible").count(),rows[n]);
    const prev=p.locator(".pager-prev"),next=p.locator(".pager-next");
    if(n>1)assert.equal(await prev.evaluate(a=>a.href),url(n-1));
    if(n<20){assert.equal(await next.evaluate(a=>a.href),url(n+1));await next.click();}
    else assert.equal(await next.count(),0);
  }
  assert.deepEqual(errors,[]);
  await p.locator(".edition-back a").click();
  await p.waitForURL(new URL("roadmap/index.html",base).href);
  const count=await p.locator('main a[href*="chapters/pilot/"]').evaluateAll(links=>new Set(links.map(a=>a.href.split("#")[0])).size);
  assert.equal(count,20);
  console.log(width+"×"+height,js?"正常":"关闭脚本","全书导航、正文术语、23 幅图和回查",JSON.stringify(fail));
  await p.close();
  return fail;
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu","--disable-accelerated-video-decode"]});
  try{
    let failures=[];
    for(const settings of [[320,568,true],[390,844,true],[1440,900,true],[390,844,false]])
      failures.push(...await walk(browser,...settings));
    assert.deepEqual(failures,[],"首屏或链接有误");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
