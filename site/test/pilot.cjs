/* 新版首章的读者路径。用已经安装的 Playwright，传入双击版根目录时全程断网。 */
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const root = process.argv[2];
const base = root ? pathToFileURL(path.resolve(root) + path.sep).href : "http://localhost:8000/";
const page = route => new URL(route + (root ? "index.html" : ""), base).href;
const pilot = page("chapters/pilot/ch01/");

async function walk(browser, width, height) {
  const mobile = width < 500;
  const errors = [];
  const p = await browser.newPage({ viewport:{width,height}, isMobile:mobile, hasTouch:mobile,
    offline:Boolean(root), reducedMotion:width===1440?"no-preference":"reduce",
    colorScheme:width===390?"dark":"light" });
  p.setDefaultTimeout(10000);
  p.on("pageerror", e=>errors.push(e.message));
  p.on("console", m=>{if(m.type()==="error") errors.push(m.text());});
  const click = locator=>mobile?locator.tap():locator.click();
  const fig = n=>p.locator("#fig-1-"+n);
  const act = (n,name)=>click(fig(n).locator('[data-do="'+name+'"]'));
  const knobs = n=>fig(n).locator(".grab");
  const val = async el=>Number(await el.getAttribute("aria-valuenow"));
  const message = n=>fig(n).locator(".st-say").innerText();
  const wait = async n=>p.waitForFunction(n=>document.querySelector("#fig-1-"+n)?.classList.contains("st"),n);
  await p.goto(page("roadmap/"));
  await click(p.locator('.prose a[href*="chapters/pilot/ch01/"]').first());
  await p.waitForURL(pilot);
  for(const n of [1,2,3,4,5,6]) await wait(n);
  await p.evaluate(()=>document.fonts.ready);
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll(".ch-basis,.ch-overview")]
    .map(x=>x.checkVisibility() && x.getBoundingClientRect().bottom<=innerHeight)),[true,true]);
  assert.equal(await p.locator("main .st").count(),6);
  assert.equal(await p.locator(".ch-overview a").count(),3);
  for(const link of await p.locator(".ch-overview a").all()) {
    await click(link);
    const hash=await link.getAttribute("href");
    await p.waitForFunction(hash=>location.hash===hash && document.getElementById(decodeURIComponent(hash.slice(1)))?.checkVisibility(),hash);
  }
  await click(p.locator('.ch-overview a[href="#fig-1-1"]'));
  const knob=knobs(1).first();
  const photo=fig(1).locator(".st-svg > svg");
  // 柱子完全挡住灯时，改变灯的状态不应改变相机的任何像素。
  // 嵌套 SVG 的 boundingBox 包含裁剪区外的几何。仅截取 viewBox 映射到屏幕的矩形。
  const capture=async()=>{
    const clip=await photo.evaluate(async el=>{
      el.ownerSVGElement.scrollIntoView({block:"center",behavior:"instant"});
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const {x,y,width,height}=el.viewBox.baseVal, m=el.getScreenCTM();
      const a=new DOMPoint(x,y).matrixTransform(m), b=new DOMPoint(x+width,y+height).matrixTransform(m);
      return {x:Math.ceil(a.x),y:Math.ceil(a.y),
        width:Math.floor(b.x)-Math.ceil(a.x),height:Math.floor(b.y)-Math.ceil(a.y)};
    });
    assert.ok(clip.width>200 && clip.height>110 && clip.x>=0 && clip.y>=50 &&
      clip.x+clip.width<=width && clip.y+clip.height<=height,JSON.stringify(clip));
    return p.screenshot({clip,animations:"disabled"});
  };
  const initial=await capture();
  await act(1,"light");
  assert.equal(Buffer.compare(await capture(),initial),0,"柱后切换灯光不应改变照片");
  await knob.focus();
  for(let i=0;i<8;i++) await p.keyboard.press("ArrowLeft");
  assert.equal(await val(knob),-80);
  assert.match(await message(1),/没亮/);
  const visibleDark=await capture();
  assert.notEqual(Buffer.compare(visibleDark, initial),0,"移动相机后照片应改变");
  await act(1,"light");
  assert.match(await message(1),/亮着/);
  assert.notEqual(Buffer.compare(await capture(),visibleDark),0,"移开后切换灯光应改变照片");
  await act(1,"reset");
  assert.equal(await val(knob),0);
  // 在同一次按压内连续移动。若重绘时把滑块移出 DOM，首个 move 之后就会失去捕获。
  await knob.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  const box=await knob.boundingBox();
  const x=box.x+box.width/2, y=box.y+box.height/2;
  const cdp=await p.context().newCDPSession(p);
  const touch=(kind,tx,ty)=>cdp.send("Input.dispatchTouchEvent",{
    type:"touch"+kind,touchPoints:kind==="End"?[]:[{x:tx,y:ty,id:1}]});
  if(mobile) await touch("Start",x,y);
  else {await p.mouse.move(x,y);await p.mouse.down();}
  const steps=[];
  for (const dx of [16,32,48,64,80,96,110,65,0,-60,-100]) {
    if(mobile) await touch("Move",x+dx,y); else await p.mouse.move(x+dx,y);
    steps.push(await val(knob));
  }
  if(mobile) await touch("End"); else await p.mouse.up();
  assert.ok(new Set(steps).size>=6 && Math.max(...steps)>=70 && steps.at(-1)<=-65,steps.toString());
  assert.match(await message(1),/亮着/);
  await act(1,"reset");
  const responses=new Set();
  for(const task of ["door","press","stair"]) {
    await click(fig(2).locator('[data-pick="'+task+'"]'));
    for(const body of ["wheel","arm","leg"]) {
      await click(fig(2).locator('[data-pick="'+body+'"]'));
      responses.add(await message(2));
      assert.equal(await fig(2).locator('button[aria-pressed="true"]').count(),2);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
    }
  }
  assert.equal(responses.size,9);
  await act(2,"reset");
  assert.match(await message(2),/小车已经到了门前/);
  for(const [type,expect] of [["foam",/下调/],["clear",/上调/]]) {
    await click(fig(3).locator('[data-pick="'+type+'"]'));
    await knobs(3).last().press("End");
    assert.equal(await val(knobs(3).first()),100);
    assert.match(await message(3),expect);
    await act(3,"reset");
    assert.equal(await val(knobs(3).last()),0);
  }
  const checksum=()=>p.evaluate(()=>{const c=document.querySelector("#fig-1-4 canvas");
    return c.getContext("2d").getImageData(0,0,c.width,c.height).data.reduce((s,n)=>s+n,0);});
  const samples=[];
  for(const n of [154,194]){
    await act(4,String(n));
    await p.waitForFunction(n=>Number(document.querySelector("#fig-1-4 input").value)===n,n);
    samples.push(await checksum());
  }
  assert.ok(samples.every(Boolean)&&samples[0]!==samples[1]);
  await click(fig(4).locator("summary"));
  await fig(4).locator(".pd-views button").last().waitFor({state:"visible"});
  await click(fig(4).locator(".pd-views button").last());
  assert.equal(await fig(4).locator(".pd-views button:visible").count(),1);
  await click(fig(4).locator("summary"));
  await fig(4).locator(".pd-views button").nth(1).waitFor({state:"visible"});
  assert.equal(await fig(4).locator(".pd-views button:visible").count(),2);
  const detour=fig(5), slider=knobs(5).first();
  const targetGeometry=()=>detour.evaluate(el=>{
    const read=cls=>el.querySelector(cls).getBoundingClientRect();
    const x=cls=>{const box=read(cls); return box.left+box.width/2;};
    return [x(".demo-left"),x(".demo-right"),x(".target")];
  });
  assert.equal(await val(slider),25);
  // 从横线中央按下，越过罐子再拉回。窄屏下，纵向拖动不应被页面滚动截走。
  await slider.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  const bar=await slider.boundingBox(), bx=bar.x+bar.width/2, by=bar.y+bar.height/2;
  const vertical=[];
  if(mobile) await touch("Start",bx,by);
  else {await p.mouse.move(bx,by);await p.mouse.down();}
  for(const dy of [-18,-36,-54,-72,-90,-108,-82,-40,0,35]) {
    if(mobile) await touch("Move",bx,by+dy); else await p.mouse.move(bx,by+dy);
    vertical.push(await val(slider));
  }
  if(mobile) await touch("End"); else await p.mouse.up();
  assert.ok(new Set(vertical).size>=7 && Math.max(...vertical)>=65 && vertical.at(-1)<15,vertical.toString());
  await act(5,"mid");
  assert.match(await message(5),/撞上/);
  const [l,r,m]=await targetGeometry();
  assert.ok(r-l>100 && Math.abs(l+r-2*m)<1);
  for(const [side,x] of [["left",l],["right",r]]){
    await click(detour.locator('[data-pick="'+side+'"]'));
    assert.ok(Math.abs((await targetGeometry())[2]-x)<1);
    assert.match(await message(5),/绕过/);
  }
  await click(detour.locator('[data-pick="mean"]'));
  await slider.press("End");
  assert.equal(await val(slider),100);
  assert.match(await message(5),/已经穿过/);
  await slider.press("Home");
  assert.equal(await val(slider),0);
  await slider.focus();
  for(let i=0;i<10;i++) await p.keyboard.press("ArrowUp");
  assert.equal(await val(slider),50);
  await act(5,"reset");
  assert.equal(await val(slider),25);
  const diagram=fig(6);
  assert.match(await diagram.locator(".st-cap").innerText(),/视觉语言模型.*VLM/);
  assert.match(await message(6),/黄杯.*左前方/);
  await act(6,"goal");
  assert.match(await message(6),/蓝杯.*右前方/);
  await act(6,"start");
  assert.match(await message(6),/蓝杯.*右前方.*更远/);
  await act(6,"goal");
  assert.match(await message(6),/黄杯.*右前方.*近些/);
  await act(6,"reset");
  assert.match(await message(6),/黄杯.*左前方/);
  const link=p.locator('.sec a[href*="knowledge-map"]').first();
  await click(link);
  await p.waitForFunction(()=>decodeURIComponent(location.hash)==="#同一个任务可以怎么做");
  assert.equal(await p.locator('h2[id="同一个任务可以怎么做"]').count(),1);
  const txt=await p.locator("main").innerText();
  for(const name of ["BC","ACT","扩散策略","π0.5","π0.7","WAM","RUA"]) assert.ok(txt.includes(name),name);
  // 从导览启动全新的一次加载。异步接管的图 1.4 不能把图 1.5 顶出视野。
  await click(p.locator('main a[href$="#fig-1-5"]').first());
  await p.waitForURL(pilot+"#fig-1-5");
  await wait(4);await wait(5);
  const top=await detour.evaluate(async el=>{
    await document.fonts.ready;
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    return el.getBoundingClientRect().top;
  });
  assert.ok(top>=50 && top<Math.min(230,height*.45),"导览回到绕罐图后顶部位置 "+top);
  await act(5,"mid");
  assert.match(await message(5),/撞上/);
  await p.goBack();
  await p.waitForFunction(()=>decodeURIComponent(location.hash)==="#同一个任务可以怎么做");
  await p.goBack();
  await click(p.locator(".pager-next"));
  await p.waitForURL(page("chapters/pilot/ch02/"));
  await click(p.locator(".pager-prev"));
  await p.waitForURL(pilot);
  if(mobile) await click(p.locator(".nav-toggle"));
  await click(p.locator('.nav-refs a[href*="roadmap"]'));
  await p.waitForURL(page("roadmap/"));
  assert.deepEqual(errors,[]);
  console.log(width+"×"+height,"首屏、三处跳读、遮挡、横向和纵向连续拖动、九种任务与身体组合、两种落脚、视频、绕罐、π0 条件变化与技术路线回跳均通过");
  await p.close();
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu","--disable-accelerated-video-decode"]});
  try{
    for(const wh of [[1440,900],[390,844],[320,568]]) await walk(browser,...wh);
    const p=await browser.newPage({javaScriptEnabled:false,offline:Boolean(root),viewport:{width:390,height:844}});
    await p.goto(pilot);
    assert.equal(await p.locator("main figure").count(),6);
    assert.equal(await p.locator("main figure:visible").count(),6);
    assert.equal(await p.locator("main figure .fig-svg:visible").count(),5);
    assert.ok(await p.locator("main figure img").evaluate(i=>i.complete && i.naturalWidth>0));
    await p.locator(".pager-next").click();
    await p.waitForURL(page("chapters/pilot/ch02/"));
    await p.locator(".edition-back a").click();
    await p.waitForURL(page("roadmap/"));
    console.log("无脚本六张图、下一章和学习路线回跳通过");
  }finally{await browser.close();}
})().catch(e=>{ console.error(e); process.exitCode=1; });
