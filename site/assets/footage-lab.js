// 第 8 章开场：三台相机的真机录像与夹爪读数共用一条时间轴。录像是三路画面竖着叠成的一条，这里拆成三格。
// 脚本未执行或录像加载失败时，保留正文里的静态截图。
(() => {
  const fig = document.getElementById("fig-8-1");
  const link = fig && fig.querySelector('a[href$=".mp4"]');
  const holder = document.getElementById("experiment-data");
  if (!link || !holder) return;
  const rows = JSON.parse(holder.textContent)[1];
  const n = rows.length, end = rows[n - 1].time_s, fps = (n - 1) / end;
  const W = 400, H = 300;
  const names = ["桌边相机一", "桌边相机二", "手腕相机"];
  const marks = [["合拢", 154], ["又松开", 170], ["再合拢", 194], ["提起来", 222], ["倒", 300], ["放下", 416]];
  // 旁白按步号分段，文字只说画面和读数里看得到的事
  const story = [[0, "手还在高处，手腕相机能看见整个杯子和碗。"], [100, "手往杯子边上降，手腕相机里的杯子越来越不完整。"],
    [139, "第一次合拢，虚线先动，实线过一会儿才跟上。"], [156, "又松开了，杯子还立在桌上。"], [176, "再合拢一次。"],
    [198, "手抬起来，杯子跟着离开了桌面，这才说明拿住了。"], [249, "手翻过去准备倒，相机一被胳膊挡死，一点杯子都看不见。"], [297, "倒了。相机一只从缝里看到一点，相机二看得清清楚楚。"],
    [364, "倒完了，杯子重新出现在相机一里。"], [414, "放下，松手，离开。"]];

  const lab = document.createElement("div");
  lab.className = "fl"; lab.id = "footage"; lab.role = "group";
  lab.setAttribute("aria-label", "真机录像：三台相机与夹爪读数");
  const X = i => (100 * i / (n - 1)).toFixed(2), Y = v => (36 - 32 * v).toFixed(2);
  const curve = key => "M" + rows.map((r, i) => `${X(i)} ${Y(r[key])}`).join("L");
  lab.innerHTML = `<div class="fl-views">${names.map((name, k) =>
      `<button type="button" class="fl-view" data-view="${k}" aria-label="放大${name}"><canvas width="${W}" height="${H}"></canvas><span>${name}</span></button>`).join("")}</div>
    <p class="fl-live" aria-live="off"></p>
    <div class="fl-track"><div class="fl-legend"><span class="is-cmd">指令：要它合到哪</span><span class="is-got">反馈：它实际合到哪</span></div>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path class="fl-cmd" d="${curve("command")}"/><path class="fl-got" d="${curve("measured")}"/><line class="fl-now" y1="0" y2="40"/></svg>
      <input type="range" min="0" max="${n - 1}" step="1" value="0" aria-label="录像进度"></div>
    <div class="fl-bar"><button type="button" class="fl-play">播放</button>${marks.map(([t, s]) => `<button type="button" data-step="${s}">${t}</button>`).join("")}<output></output></div>
    <p class="fl-credit">真机录像，真人遥操作，按真实速度播放。取自 DROID 公开数据集，CC BY 4.0，画面有裁切。点小画面可以放大。</p>`;

  const video = document.createElement("video");
  video.muted = true; video.playsInline = true; video.preload = "auto";

  const views = [...lab.querySelectorAll(".fl-view")], range = lab.querySelector("input");
  const now = lab.querySelector(".fl-now"), live = lab.querySelector(".fl-live"), out = lab.querySelector("output"), play = lab.querySelector(".fl-play");
  const pens = views.map(v => v.querySelector("canvas").getContext("2d"));
  let step = 0, timer = 0;

  function show(i) {
    step = Math.max(0, Math.min(n - 1, i));
    const r = rows[step];
    if (video.readyState >= 2) pens.forEach((c, k) => c.drawImage(video, 0, k * H, W, H, 0, 0, W, H));
    range.value = step;
    range.setAttribute("aria-valuetext", r.time_s.toFixed(1) + " 秒");
    now.setAttribute("x1", X(step)); now.setAttribute("x2", X(step));
    out.textContent = `${r.time_s.toFixed(1)} 秒　指令 ${r.command.toFixed(2)}　反馈 ${r.measured.toFixed(2)}`;
    const line = story.filter(s => s[0] <= step).pop()[1];
    if (live.textContent !== line) live.textContent = line;
  }
  const current = () => Math.floor(video.currentTime * fps + 1e-3);
  const seek = i => { video.currentTime = (i + .4) / fps; };
  const tick = () => { show(current()); if (!video.paused && !video.ended) timer = requestAnimationFrame(tick); };
  const enlarge = k => views.forEach((v, i) => v.classList.toggle("is-main", i === k));

  views.forEach((v, k) => v.onclick = () => enlarge(k));
  range.oninput = () => { video.pause(); seek(+range.value); };
  lab.querySelectorAll("[data-step]").forEach(b => b.onclick = () => { video.pause(); seek(+b.dataset.step); });
  play.onclick = () => { if (!video.paused) return video.pause(); if (video.ended || step >= n - 2) video.currentTime = 0; video.play(); };
  video.addEventListener("seeked", () => show(current()));
  video.addEventListener("play", () => { play.textContent = "暂停"; cancelAnimationFrame(timer); tick(); });
  video.addEventListener("pause", () => { play.textContent = "播放"; });
  enlarge(1);

  const still = document.createElement("details");
  still.className = "fl-still";
  still.innerHTML = "<summary>看静态截图（图 8.1）</summary>";
  fig.before(lab, still);
  still.append(fig);
  if (location.hash === "#fig-8-1") still.open = true;
  const giveUp = () => { still.replaceWith(fig); lab.remove(); };
  video.addEventListener("error", giveUp);
  video.addEventListener("loadeddata", () => {
    seek(122);
    // 只在进入视野、且读者没有要求减少动态效果时，自动放一遍
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); video.play().catch(() => {}); } }, { threshold: .4 });
    io.observe(lab);
  }, { once: true });
  show(122);
  // 整段取下来再播（约 2 MB）：服务器不支持分段读取时，直接用地址播放会拖不动
  Stage.footage(link.href).then(url => { video.src = url; }).catch(giveUp);
})();
