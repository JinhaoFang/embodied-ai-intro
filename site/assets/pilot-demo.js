// 图 1.4。DROID 同一局的三路录像，前两路来自桌边，第三路在手腕上。
// 按随书 MP4 / WebM 的帧率定位，帧号从 0 算起。字幕只描述画面里的变化。
(() => {
  const S = window.Stage, id = "fig-1-4", fig = document.getElementById(id);
  const source = fig?.querySelector('figcaption a[href$=".mp4"]');
  if (!S?.footage || !source) return;

  const fps = 7071 / 500, start = 130, end = 222;
  const marks = [[154, "第一次合拢"], [194, "第二次合拢"]];
  const views = [
    ["桌边看杯底", 112, 352],
    ["手腕看杯口", 56, 678],
    ["桌子另一侧", 112, 48],
  ];
  const line = n => {
    if (n < 144) return "夹爪张开，一根手指对着杯口，另一根在杯外。";
    if (n < 158) return "夹爪第一次在杯沿合拢，杯底还贴着桌面。";
    if (n < 180) return "夹爪又张开了，黄杯子留在桌上。";
    if (n < 200) return "夹爪挪了个位置，第二次在杯沿合拢。";
    return "第二次合拢后，黄杯子跟着夹爪离开了桌面。";
  };

  // 等第一帧真的解码出来才接替拼图。减少动态时直接给出结果，播放由读者启动。
  const initial = S.reduce ? end : start;
  S.footage(source.href).then(url => {
    const film = S.frames(url, fps);
    film.get("cup", initial, () => {
      // 读者可能从导览直接跳到下文。用同一段正文量出换图后仍未被浏览器抵消的位移。
      const after = fig.nextElementSibling;
      const beforeTop = after?.getBoundingClientRect().top;
      const api = S.mount(id, {
        label: "重看黄杯子被抓起的过程", cls: "pilot-demo",
        init(api) {
          api.scene.hidden = true;
          api.root.querySelector(".st-extra").innerHTML = `
            <div class="pd-views">${views.map(([name], i) => `
              <button type="button" aria-pressed="false" aria-label="${name}，放大画面" ${i === 2 ? "hidden" : ""}>
                <canvas width="288" height="216"></canvas><span>${name}</span>
              </button>`).join("")}
            </div>
            <div class="pd-reel">
              ${S.button("play", "播放", true)}
              <div class="pd-track">
                <input type="range" aria-label="拖动回看抓杯子的录像" min="${start}" max="${end}" value="${initial}">
                <div class="pd-marks">${marks.map(([n, name]) => `
                  <button type="button" data-do="${n}" style="left:${(n - start) / (end - start) * 100}%">${name}</button>`).join("")}
                </div>
              </div>
              <span class="pd-time"></span>
            </div>`;
        },
        controls: `<details>
          <summary>查看另一台相机和采集说明</summary>
          <p>另一台相机拍到有人握着白色手柄，就在画面右侧。光凭手柄入镜，仍然看不出它控制什么。</p>
          <p>据 <a href="https://arxiv.org/html/2403.12945v2#S3.SS1">DROID 的采集说明</a>，<b>人用手柄指定机械臂末端的位置、朝向和夹爪的开合程度。</b>这段示范不能证明机器人会自己决定重抓。</p>
        </details>`,
      });
      if (!api) return;
      const find = s => api.root.querySelector(s);
      const images = [...api.root.querySelectorAll(".pd-views button")];
      const pens = images.map(b => b.querySelector("canvas").getContext("2d"));
      const note = find("details"), play = find('[data-do="play"]'), range = find("input");
      let shown = initial, wanted = initial, timer = 0, run = 0, zoom = -1;

      function display() {
        images.forEach((b, i) => {
          b.hidden = zoom >= 0 ? i !== zoom : i === (note.open ? 1 : 2);
          b.setAttribute("aria-pressed", String(zoom === i));
          b.setAttribute("aria-label", views[i][0] + (zoom === i ? "，还原画面" : "，放大画面"));
        });
        find(".pd-views").classList.toggle("is-zoom", zoom >= 0);
      }
      images.forEach((b, i) => b.onclick = () => { zoom = zoom === i ? -1 : i; display(); });
      note.ontoggle = () => {
        zoom = -1;
        display();
        find("summary").textContent = note.open ? "收起采集说明，回到手腕视角" : "查看另一台相机和采集说明";
      };

      function paint(n) {
        shown = n;
        views.forEach(([, x, y], i) => pens[i].drawImage(film.video, x, y, 288, 216, 0, 0, 288, 216));
        const time = (n / fps).toFixed(1) + " 秒";
        find(".pd-time").textContent = time;
        range.value = n;
        range.setAttribute("aria-valuetext", time + "，" + line(n));
        api.say(line(n));
        if (!timer) play.textContent = shown === end ? "重播" : "播放";
      }
      function pause() {
        cancelAnimationFrame(timer);
        timer = 0;
        run++;
        wanted = shown;
        play.textContent = shown === end ? "重播" : "播放";
      }
      function seek(n) {
        const token = run;
        wanted = n;
        film.get("cup", n, () => {
          // 同一轮播放允许慢一帧解码。暂停、拖动或重播后，旧画面不能覆盖新位置。
          if (token === run && (timer || n === wanted)) paint(n);
        });
      }
      function replay() {
        const from = wanted === end ? start : wanted, t0 = performance.now();
        run++;
        wanted = shown;
        play.textContent = "暂停";
        const tick = now => {
          const n = Math.min(end, from + Math.floor(Math.max(0, now - t0) * fps / 1000));
          timer = n < end ? requestAnimationFrame(tick) : 0;
          if (n !== wanted) seek(n);
        };
        tick(t0);
      }
      play.onclick = () => timer ? pause() : replay();
      range.oninput = () => { pause(); seek(+range.value); };
      for (const [n] of marks) find(`[data-do="${n}"]`).onclick = () => { pause(); seek(n); };
      document.addEventListener("visibilitychange", () => { if (document.hidden && timer) pause(); });
      new IntersectionObserver(([e]) => { if (!e.isIntersecting && timer) pause(); }).observe(api.root);
      film.video.addEventListener("error", () => {
        pause();
        api.root.remove();
        fig.id = id;
        fig.classList.remove("st-src");
      });
      paint(initial);
      if (beforeTop < 0) {
        const shift = after.getBoundingClientRect().top - beforeTop;
        if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: "instant" });
      }
    });
  }).catch(() => { /* 取不到随书录像时保留原图和图注。 */ });
})();
