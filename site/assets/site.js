/*
站点交互，无依赖。功能：深浅色与字号（localStorage），移动端导航抽屉，阅读进度与目录高亮，
“标记本章”与各处进度显示，继续阅读，全站搜索（/ 或 Ctrl/⌘+K，按需加载索引），
代码复制，图片放大，自测“展开全部答案”，配套页表格筛选，首页六个问题切换，打印前展开所有折叠。
首页主图：两连杆机械臂用解析逆运动学求关节角，按时间轴依次走过六个问题（感知→任务→运动→控制→执行→检查）；
悬停标注可锁定某个问题，点击跳到下方详解；减少动态效果时停在“抬起确认”这一帧；不在视口内时暂停。
本地存储键：eai:theme、eai:font、eai:done（已读页面 id 列表）、eai:last（最近阅读位置）。
*/
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const base = ($(".topbar") || {}).dataset?.base || "./";
  const offline = root.hasAttribute("data-offline");

  // 双击版使用构建时生成的同源副本，避免 file:// 下被拦截的 fetch 和画布像素读取。
  function payload(url) {
    return new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      tag.onload = () => { tag.remove(); resolve(tag.payload); };
      tag.onerror = () => { tag.remove(); reject(new Error("无法读取随书文件 " + url)); };
      tag.src = url + ".js";
      document.head.append(tag);
    });
  }

  function unpack(encoded) {
    const bytes = atob(encoded), data = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) data[i] = bytes.charCodeAt(i);
    return data;
  }

  // file:// 的 download 属性可能被忽略。用同一份字节另存，保留原链接供右键打开。
  if (offline) {
    const book = new URL(base, document.baseURI).href;
    let files;
    document.addEventListener("click", async e => {
      const link = e.target.closest?.("a[download]");
      if (!link) return;
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !link.href.startsWith(book)) return;
      e.preventDefault();
      try {
        files ??= payload(base + "static/downloads");
        const path = link.href.slice(book.length).split("#")[0];
        const data = unpack((await files)[path]);
        const save = document.createElement("a");
        save.download = path.split("/").pop();
        save.href = URL.createObjectURL(new Blob([data], { type: "application/octet-stream" }));
        save.click();
        setTimeout(() => URL.revokeObjectURL(save.href), 5000);
      } catch {
        files = null;
        toast("无法另存，可在读本目录中打开原文件");
      }
    });
  }

  async function videoURL(href) {
    const ext = document.createElement("video").canPlayType('video/mp4; codecs="avc1.640028"') ? "mp4" : "webm";
    const url = new URL(href.replace(/mp4$/, ext), document.baseURI).href;
    let data;
    if (offline) {
      if (!url.startsWith(new URL(base + "assets/media/", document.baseURI).href)) throw new Error("非随书录像");
      data = unpack(await payload(url));
    } else {
      const response = await fetch(url);
      if (!response.ok) throw new Error(response.status);
      data = await response.blob();
    }
    return URL.createObjectURL(new Blob([data], { type: "video/" + ext }));
  }

  // 整段取回便于跳转。多个场景共用同一段录像，离开页面时由浏览器释放。
  const clips = new Map();
  window.courseFootage = href => {
    if (!clips.has(href)) clips.set(href, videoURL(href));
    return clips.get(href);
  };

  $('[data-action="theme"]')?.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("eai:theme", next); } catch {}
  });
  const fonts = ["s", "m", "l"];
  $('[data-action="font"]')?.addEventListener("click", () => {
    const cur = root.dataset.font || "m";
    const next = fonts[(fonts.indexOf(cur) + 1) % fonts.length];
    if (next === "m") delete root.dataset.font; else root.dataset.font = next;
    try { next === "m" ? localStorage.removeItem("eai:font") : localStorage.setItem("eai:font", next); } catch {}
    toast({ s: "字号：小", m: "字号：标准", l: "字号：大" }[next]);
  });

  let toastTimer;
  function toast(text) {
    let el = $(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      el.setAttribute("role", "status");
      Object.assign(el.style, { position: "fixed", left: "50%", bottom: "28px", transform: "translateX(-50%)", zIndex: 95, padding: "10px 18px", background: "var(--ink)", color: "var(--paper)", font: "500 12px var(--mono)", letterSpacing: ".04em", transition: "opacity .2s", pointerEvents: "none" });
      document.body.append(el);
    }
    el.textContent = text;
    el.style.opacity = "1";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.opacity = "0"; }, 1400);
  }

  const navBtn = $(".nav-toggle");
  const scrim = $(".scrim");
  const setNav = (open) => {
    document.body.classList.toggle("nav-open", open);
    navBtn?.setAttribute("aria-expanded", String(open));
    if (open) $(".nav-item.is-current")?.scrollIntoView({ block: "center" });
  };
  navBtn?.addEventListener("click", () => setNav(!document.body.classList.contains("nav-open")));
  scrim?.addEventListener("click", () => setNav(false));
  $$(".sidebar a").forEach((a) => a.addEventListener("click", () => setNav(false)));

  const done = new Set(store.get("eai:done", []));
  function paintDone() {
    $$("[data-page]").forEach((el) => {
      const on = done.has(el.dataset.page);
      if (el.classList.contains("nav-item")) el.classList.toggle("is-done", on);
      if (el.classList.contains("row") || el.closest(".appendix-row")) el.classList.toggle("is-read", on);
    });
    $$("[data-part-meter]").forEach((m) => {
      const id = m.dataset.partMeter;
      const ids = $$(`#part-${id} .row[data-page]`).map((c) => c.dataset.page);
      const total = Number(m.dataset.total) || ids.length;
      const n = ids.length ? ids.filter((x) => done.has(x)).length : countPart(id);
      m.querySelector(".pm-bar i")?.style.setProperty("--p", total ? n / total : 0);
      const t = m.querySelector(".pm-text");
      if (t) t.textContent = `${n} / ${total}`;
    });
    $$("[data-part-progress]").forEach((el) => {
      const items = $$(`.nav-part[data-part="${el.dataset.partProgress}"] > ol:first-of-type .nav-item`);
      const n = items.filter((a) => done.has(a.dataset.page)).length;
      el.textContent = n ? `${n}/${items.length}` : "";
    });
    const btn = $(".done-btn");
    if (btn) {
      const on = done.has(btn.dataset.done);
      btn.classList.toggle("is-done", on);
      $(".done-text", btn).textContent = on ? "已读完（点一下取消）" : "读完了，标记本章";
    }
  }
  function countPart(id) {
    const cards = $$(`#part-${id} .row[data-page]`);
    return cards.filter((c) => done.has(c.dataset.page)).length;
  }
  $(".done-btn")?.addEventListener("click", (e) => {
    const id = e.currentTarget.dataset.done;
    if (done.has(id)) done.delete(id); else { done.add(id); toast("已标记，首页和导航会显示进度"); }
    store.set("eai:done", [...done]);
    paintDone();
  });
  paintDone();

  const article = $(".article");
  const bar = $(".read-progress");
  const pct = $("[data-pct]");
  const tocLinks = $$(".toc-list a");
  const targets = tocLinks.map((a) => document.getElementById(a.dataset.target)).filter(Boolean);
  let activeId = "";
  function onScroll() {
    if (article) {
      const r = article.getBoundingClientRect();
      const total = r.height - innerHeight + 120;
      const p = Math.min(1, Math.max(0, -r.top / (total > 0 ? total : 1)));
      bar?.style.setProperty("--p", p.toFixed(4));
      bar?.classList.toggle("is-got", p > .985); // 读到底，夹爪拿起杯子
      if (pct) pct.textContent = `${String(Math.round(p * 100)).padStart(2, "0")}%`;
    }
    if (targets.length) {
      const line = 120;
      let cur = targets[0];
      for (const t of targets) { if (t.getBoundingClientRect().top - line <= 0) cur = t; else break; }
      if (innerHeight + scrollY >= document.body.scrollHeight - 4) cur = targets[targets.length - 1];
      if (cur && cur.id !== activeId) {
        activeId = cur.id;
        tocLinks.forEach((a) => a.classList.toggle("is-active", a.dataset.target === activeId));
        const act = $(".toc-list a.is-active");
        const box = $(".toc-inner");
        if (act && box) {
          const ar = act.getBoundingClientRect(), br = box.getBoundingClientRect();
          if (ar.top < br.top + 60 || ar.bottom > br.bottom - 60) box.scrollTo({ top: act.offsetTop - box.clientHeight / 2, behavior: "smooth" });
        }
        saveLast();
      }
    }
  }
  let ticking = false;
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { onScroll(); ticking = false; }); } }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  function saveLast() {
    if (!document.body.classList.contains("page-chapter")) return;
    const no = (document.body.dataset.page?.startsWith("chapters-ch") ? "原版 " : "") + ($(".kicker-no")?.textContent || "");
    const title = [...document.querySelectorAll(".ch-title > span")].map((x) => x.textContent.trim()).join("：") || document.title;
    const sec = $(".toc-list a.is-active span:last-child")?.textContent || "";
    // 还在看开场时，目录已高亮第一项。此时继续阅读应保留开场画面。
    const inOpening = activeId === "brief" && !$("#brief")?.open && $(".ch-overview");
    // 双击版只记章节编号，移动整本书后仍可继续阅读。
    const target = offline ? { page: document.body.dataset.page } : { path: location.pathname };
    store.set("eai:last", { ...target, hash: inOpening ? "" : activeId, label: no, title, sec: inOpening ? "本章概览" : sec, t: Date.now() });
  }
  if (document.body.classList.contains("page-chapter")) saveLast();

  const cont = $("[data-continue]");
  const last = store.get("eai:last", null);
  const lastPath = offline ? $$("a[data-page]").find(el => el.dataset.page === last?.page)?.href : last?.path;
  if (cont && lastPath) {
    cont.href = lastPath + (last.hash ? `#${last.hash}` : "");
    $("[data-continue-text]", cont).textContent = `继续阅读 ${last.label}`;
    const note = $("[data-continue-note]");
    if (note) { note.hidden = false; note.textContent = `上次读到：${last.title.trim()}${last.sec ? ` · ${last.sec}` : ""}`; }
  }

  $$(".code-copy").forEach((b) => b.addEventListener("click", async () => {
    const code = b.closest(".code").querySelector("pre").innerText;
    try { await navigator.clipboard.writeText(code); b.textContent = "已复制"; b.classList.add("is-done"); }
    catch { b.textContent = "复制失败"; }
    setTimeout(() => { b.textContent = "复制"; b.classList.remove("is-done"); }, 1600);
  }));

  const lb = $(".lightbox");
  let lastFocus = null;
  $$(".fig-zoom").forEach((btn) => btn.addEventListener("click", () => {
    const img = $("img", btn);
    const svg = $("svg", btn);
    const cap = btn.parentElement.querySelector("figcaption");
    $("svg", lb)?.remove();
    $("img", lb).hidden = !img;
    if (img) { $("img", lb).src = img.currentSrc || img.src; $("img", lb).alt = img.alt; }
    else $("img", lb).after(svg.cloneNode(true));
    $("figcaption", lb).innerHTML = cap ? cap.innerHTML : "";
    lastFocus = btn;
    lb.hidden = false;
    $(".lightbox-fig", lb).scrollTo(0, 0);
    document.body.style.overflow = "hidden";
    $(".lightbox-close", lb).focus();
  }));
  const closeLb = () => { if (!lb || lb.hidden) return; lb.hidden = true; document.body.style.overflow = ""; lastFocus?.focus(); };
  lb?.addEventListener("click", closeLb);

  $$(".quiz-all").forEach((b) => b.addEventListener("click", () => {
    const open = b.dataset.open !== "1";
    $$(".quiz-list details", b.closest(".quiz")).forEach((d) => { d.open = open; });
    b.dataset.open = open ? "1" : "0";
    b.textContent = open ? "收起全部答案" : "展开全部答案";
  }));

  const filter = $("[data-filter]");
  if (filter) {
    const rows = $$(".prose tbody tr");
    const count = $("[data-filter-count]");
    const cells = rows.map((r) => [...r.cells].map((c) => [c, c.innerHTML]));
    const total = rows.length;
    count.textContent = `${total} 条`;
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    let timer;
    filter.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const q = filter.value.trim().toLowerCase();
        let shown = 0;
        rows.forEach((r, i) => {
          const hit = !q || r.textContent.toLowerCase().includes(q);
          r.hidden = !hit;
          if (hit) shown++;
          cells[i].forEach(([c, html]) => {
            c.innerHTML = q && hit ? highlightHtml(html, new RegExp(esc(q), "gi")) : html;
          });
        });
        $$(".prose .sec").forEach((s) => {
          const t = $$("tbody tr", s);
          if (t.length) s.hidden = q && t.every((r) => r.hidden);
        });
        count.textContent = q ? `${shown} / ${total} 条` : `${total} 条`;
      }, 80);
    });
  }
  function highlightHtml(html, re) {
    return html.replace(/(^|>)([^<]+)(?=<|$)/g, (m, a, text) => a + text.replace(re, (x) => `<mark>${x}</mark>`));
  }

  const tabs = $$(".six-tab");
  function selectQ(id, focus) {
    tabs.forEach((t) => { const on = t.dataset.q === id; t.classList.toggle("is-active", on); t.setAttribute("aria-expanded", String(on)); if (on && focus) t.focus(); });
    $$(".six-panel").forEach((p) => { const on = p.dataset.q === id; p.hidden = !on; p.classList.toggle("is-active", on); });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => { selectQ(t.dataset.q); dispatchEvent(new CustomEvent("eai:q", { detail: t.dataset.q })); });
    t.addEventListener("keydown", (e) => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); selectQ(tabs[(i + d + tabs.length) % tabs.length].dataset.q, true); }
    });
  });
  const arm = $(".arm");
  if (arm) {
    const S = [230, 434], L1 = 230, L2 = 200;
    const H = [330, 236], C1 = [362, 132], C2 = [480, 150], A = [540, 246], G = [540, 306];
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const q = (s) => $(s, arm);
    const el = { l1: q(".link1"), l2: q(".link2"), l1i: q(".link1i"), l2i: q(".link2i"), j0: q(".j0"), j1: q(".j1"), j2: q(".j2"), palm: q(".palm"), f1: q(".f1"), f2: q(".f2"),
      fa1: q(".fa1"), fa2: q(".fa2"), a1: q(".arc1"), a2: q(".arc2"), t1: q(".ang1"), t2: q(".ang2"), cup: q(".cup"), plan: q(".plan"),
      belief: q(".belief"), cross: q(".cross") };
    const steps = $$(".step", arm);
    const annos = $$(".anno", arm);
    const live = $("[data-arm-phase]");
    const cap = $("[data-arm-caption]");
    const names = Object.fromEntries(annos.map((a) => [a.dataset.q, a.querySelector(".anno-no").textContent + " " + a.querySelector(".anno-name").textContent]));
    const questions = Object.fromEntries($$(".six-panel").map((p) => [p.dataset.q, $(".six-question", p)?.textContent.trim() || ""]));
    const f = (n) => n.toFixed(1);
    const lerp = (a, b, t) => a + (b - a) * t;
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const clamp = (t) => Math.max(0, Math.min(1, t));
    const span = (t, a, b) => clamp((t - a) / (b - a));
    const bez = (t) => [0, 1].map((k) => { const u = 1 - t; return u * u * u * H[k] + 3 * u * u * t * C1[k] + 3 * u * t * t * C2[k] + t * t * t * A[k]; });
    el.plan.setAttribute("d", `M${H} C${C1} ${C2} ${A} L${G}`);

    function ik([x, y]) {
      const dx = x - S[0], dy = y - S[1];
      const d = Math.min(Math.hypot(dx, dy), L1 + L2 - .01);
      const c2 = Math.max(-1, Math.min(1, (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2)));
      let best = null;
      for (const s of [1, -1]) {
        const t2 = s * Math.acos(c2);
        const t1 = Math.atan2(dy, dx) - Math.atan2(L2 * Math.sin(t2), L1 + L2 * Math.cos(t2));
        const E = [S[0] + L1 * Math.cos(t1), S[1] + L1 * Math.sin(t1)];
        if (!best || E[1] < best.E[1]) best = { t1, t2, E };
      }
      return best;
    }
    function arc(c, r, a0, a1) {
      const p0 = [c[0] + r * Math.cos(a0), c[1] + r * Math.sin(a0)], p1 = [c[0] + r * Math.cos(a1), c[1] + r * Math.sin(a1)];
      return `M${f(p0[0])} ${f(p0[1])}A${r} ${r} 0 ${Math.abs(a1 - a0) > Math.PI ? 1 : 0} ${a1 > a0 ? 1 : 0} ${f(p1[0])} ${f(p1[1])}`;
    }
    function pose(W, phi, g, cupDy, grip) {
      const { t1, t2, E } = ik(W);
      const W2 = [E[0] + L2 * Math.cos(t1 + t2), E[1] + L2 * Math.sin(t1 + t2)];
      const d1 = `M${S[0]} ${S[1]}L${f(E[0])} ${f(E[1])}`, d2 = `M${f(E[0])} ${f(E[1])}L${f(W2[0])} ${f(W2[1])}`;
      el.l1.setAttribute("d", d1); el.l1i.setAttribute("d", d1);
      el.l2.setAttribute("d", d2); el.l2i.setAttribute("d", d2);
      [[el.j0, S], [el.j1, E], [el.j2, W2]].forEach(([c, p]) => { c.setAttribute("cx", f(p[0])); c.setAttribute("cy", f(p[1])); });
      const u = [Math.cos(phi), Math.sin(phi)], n = [-u[1], u[0]];
      const P = [W2[0] + 12 * u[0], W2[1] + 12 * u[1]];
      const at = (a, b) => [P[0] + a * n[0] + b * u[0], P[1] + a * n[1] + b * u[1]];
      const pt = (p) => `${f(p[0])} ${f(p[1])}`;
      el.palm.setAttribute("d", `M${pt(at(-g - 3, 0))}L${pt(at(g + 3, 0))}M${pt([W2[0], W2[1]])}L${pt(P)}`);
      el.f1.setAttribute("d", `M${pt(at(-g, 0))}L${pt(at(-g, 30))}`);
      el.f2.setAttribute("d", `M${pt(at(g, 0))}L${pt(at(g, 30))}`);
      el.fa1.setAttribute("d", `M${pt(at(-g - 20, 20))}L${pt(at(-g - 5, 20))}M${pt(at(-g - 10, 15))}L${pt(at(-g - 5, 20))}L${pt(at(-g - 10, 25))}`);
      el.fa2.setAttribute("d", `M${pt(at(g + 20, 20))}L${pt(at(g + 5, 20))}M${pt(at(g + 10, 15))}L${pt(at(g + 5, 20))}L${pt(at(g + 10, 25))}`);
      el.a1.setAttribute("d", arc(S, 40, t1, 0));
      el.a2.setAttribute("d", arc(E, 28, t1, t1 + t2));
      const m1 = t1 / 2, m2 = t1 + t2 / 2;
      el.t1.setAttribute("x", f(S[0] + 58 * Math.cos(m1))); el.t1.setAttribute("y", f(S[1] + 58 * Math.sin(m1) + 4));
      el.t2.setAttribute("x", f(E[0] + 42 * Math.cos(m2) - 10)); el.t2.setAttribute("y", f(E[1] + 42 * Math.sin(m2) + 4));
      el.t1.textContent = `θ₁ ${Math.round(-t1 * 180 / Math.PI)}°`;
      el.t2.textContent = `θ₂ ${Math.round(Math.abs(t2) * 180 / Math.PI)}°`;
      el.cup.setAttribute("transform", `translate(0 ${f(cupDy)})`);
      el.belief.setAttribute("transform", `translate(0 ${f(cupDy)})`);
      el.cross.setAttribute("transform", `translate(0 ${f(cupDy)})`);
      arm.classList.toggle("is-gripping", grip);
    }

    const T = 11600;
    const PHI0 = 1.05, PHI1 = Math.PI / 2, OPEN = 28, SHUT = 17.5, LIFT = -64;
    function frame(t) {
      let W = H, phi = PHI0, g = OPEN, cupDy = 0, grip = false, focus = "", step = -1, done = false;
      const sense = ease(span(t, 0, 1500));
      el.belief.setAttribute("rx", f(lerp(74, 22, sense)));
      el.belief.setAttribute("ry", f(lerp(28, 9, sense)));
      el.plan.style.opacity = String(t < 1500 ? 0 : t < 2100 ? span(t, 1500, 2100) : t < 9400 ? 1 : 1 - span(t, 9400, 10600));
      if (t < 1500) { focus = "sense"; step = 0; }
      else if (t < 2100) { focus = "task"; step = 1; }
      else if (t < 2700) { focus = "motion"; step = 1; }
      if (t >= 2700 && t < 5000) {
        const k = ease(span(t, 2700, 5000));
        if (k < .78) { W = bez(ease(k / .78)); phi = lerp(PHI0, PHI1, k / .78); }
        else { const m = ease((k - .78) / .22); W = [lerp(A[0], G[0], m), lerp(A[1], G[1], m)]; phi = PHI1; }
        focus = t < 3500 ? "motion" : "control"; step = 1;
      } else if (t >= 5000 && t < 9400) {
        phi = PHI1;
        if (t < 6000) { const k = ease(span(t, 5000, 5800)); W = G; g = lerp(OPEN, SHUT, k); grip = t > 5500; focus = "exec"; step = 2; }
        else if (t < 7400) { const k = ease(span(t, 6000, 7200)); W = [G[0], G[1] + LIFT * k]; cupDy = LIFT * k; g = SHUT; grip = true; focus = t < 6700 ? "exec" : "check"; step = 3; done = t > 6700; }
        else if (t < 8400) { W = [G[0], G[1] + LIFT]; cupDy = LIFT; g = SHUT; grip = true; focus = "check"; step = 3; done = true; }
        else { const k = ease(span(t, 8400, 9200)); W = [G[0], G[1] + LIFT * (1 - k)]; cupDy = LIFT * (1 - k); g = lerp(SHUT, OPEN, span(t, 9150, 9400)); grip = t < 9150; step = 3; }
      } else if (t >= 9400) {
        const k = ease(span(t, 9400, 11000));
        if (k < .22) { const m = k / .22; W = [lerp(G[0], A[0], m), lerp(G[1], A[1], m)]; phi = PHI1; }
        else { W = bez(1 - (k - .22) / .78); phi = lerp(PHI1, PHI0, (k - .22) / .78); }
      }
      pose(W, phi, g, cupDy, grip);
      arm.classList.toggle("is-done", done);
      steps.forEach((s, i) => { s.classList.toggle("is-on", i === step); s.classList.toggle("is-past", step > i || (t >= 9400)); });
      autoFocus(focus);
    }

    let manual = "", shown = null;
    function paintFocus(id) {
      if (id === shown) return;
      shown = id;
      if (id) arm.dataset.focus = id; else delete arm.dataset.focus;
      annos.forEach((a) => a.classList.toggle("is-on", a.dataset.q === id));
      if (live) live.textContent = id ? names[id] : "复位，下一轮";
      if (cap && id && questions[id]) cap.textContent = questions[id];
    }
    function autoFocus(id) { if (!manual) paintFocus(id); }
    annos.forEach((a) => {
      const on = () => { manual = a.dataset.q; paintFocus(manual); };
      const off = () => { manual = ""; };
      a.addEventListener("mouseenter", on);
      a.addEventListener("focus", on);
      a.addEventListener("mouseleave", off);
      a.addEventListener("blur", off);
      const go = () => selectQ(a.dataset.q);
      a.addEventListener("click", go);
      a.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });

    // 点右边的问题，线稿上对应的部件亮 4 秒
    let hold = 0;
    addEventListener("eai:q", (e) => { manual = e.detail; paintFocus(manual); clearTimeout(hold); hold = setTimeout(() => { manual = ""; }, 4000); });

    if (reduce) {
      frame(7800);
      autoFocus("");
      arm.classList.add("is-done");
    } else {
      let visible = true, start = performance.now(), paused = 0, raf = 0;
      const loop = (now) => { frame((now - start) % T); raf = requestAnimationFrame(loop); };
      const run = () => { if (!raf && visible && !document.hidden) { start += performance.now() - paused; raf = requestAnimationFrame(loop); } };
      const stop = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; paused = performance.now(); } };
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? run() : stop(); }).observe(arm);
      document.addEventListener("visibilitychange", () => (document.hidden ? stop() : run()));
      paused = performance.now();
      frame(0);
      run();
    }
  }

  const modal = $(".search-modal");
  if (!modal) return;
  const input = $(".search-input input", modal);
  const results = $(".search-results", modal);
  const stat = $(".search-stat", modal);
  let docs = null;
  let loading = null;
  let sel = 0;
  let items = [];
  const SUGGEST = ["卡尔曼", "构型空间", "雅可比", "DAgger", "奖励漏洞", "VLA", "成功率", "域随机化"];

  function openSearch(q) {
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    if (typeof q === "string") input.value = q;
    input.focus();
    input.select();
    load().then(run);
  }
  function closeSearch() { modal.hidden = true; document.body.style.overflow = ""; }
  function load() {
    if (docs) return Promise.resolve(docs);
    if (!loading) {
      results.innerHTML = `<div class="search-empty">正在载入索引…</div>`;
      const index = offline ? payload(base + "search") : fetch(base + "search.json").then(r => r.json());
      loading = index.then((d) => {
        docs = d.map((x) => ({ ...x, lp: x.p.toLowerCase(), lh: x.h.toLowerCase(), lx: x.x.toLowerCase() }));
        return docs;
      }).catch(() => {
        loading = null;
        const tip = offline ? "请保留整份读本，包括首页旁的 search.js。" : "请从站点地址访问，或使用双击版。";
        results.innerHTML = `<div class="search-empty">索引载入失败。${tip}</div>`;
      });
    }
    return loading;
  }
  const escHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function mark(text, terms) {
    let out = escHtml(text);
    for (const t of terms) out = out.replace(new RegExp(escHtml(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), (m) => `<mark>${m}</mark>`);
    return out;
  }
  function run() {
    if (!docs) return;
    const q = input.value.trim().toLowerCase();
    if (!q) {
      items = [];
      results.innerHTML = `<div class="search-empty">输入词语搜索全部章节、术语表和资料索引。<div class="search-hint">${SUGGEST.map((s) => `<button type="button" data-s="${s}">${s}</button>`).join("")}</div></div>`;
      $$("[data-s]", results).forEach((b) => b.addEventListener("click", () => { input.value = b.dataset.s; run(); input.focus(); }));
      stat.textContent = "";
      return;
    }
    const terms = q.split(/\s+/).filter(Boolean);
    const scored = [];
    for (const d of docs) {
      let score = 0;
      let ok = true;
      for (const t of terms) {
        const inH = d.lh.includes(t), inP = d.lp.includes(t), ix = d.lx.indexOf(t);
        if (!inH && !inP && ix < 0) { ok = false; break; }
        score += (inH ? 12 : 0) + (inP ? 5 : 0) + (ix >= 0 ? 2 + Math.min(4, d.lx.split(t).length - 1) : 0);
      }
      if (ok) scored.push([score, d]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    const top = scored.slice(0, 40);
    stat.textContent = scored.length ? `${scored.length} 处匹配` : "";
    if (!top.length) { items = []; results.innerHTML = `<div class="search-empty">没有找到 <b>${escHtml(q)}</b>。换个说法，或者用更短的词试试。</div>`; return; }
    const groups = new Map();
    for (const [, d] of top) { if (!groups.has(d.p)) groups.set(d.p, []); groups.get(d.p).push(d); }
    let html = "";
    for (const [p, list] of groups) {
      html += `<div class="sr-group">${escHtml(p)}</div>`;
      for (const d of list) {
        const i = d.lx.indexOf(terms[0]);
        const start = Math.max(0, i - 36);
        const snip = (start > 0 ? "…" : "") + d.x.slice(start, start + 140);
        html += `<a class="sr" role="option" href="${base}${d.u}"><div class="sr-h">${mark(d.h || p, terms)}</div><div class="sr-x">${mark(snip, terms)}</div></a>`;
      }
    }
    results.innerHTML = html;
    items = $$(".sr", results);
    sel = 0;
    paintSel();
    items.forEach((a, i) => a.addEventListener("mousemove", () => { if (sel !== i) { sel = i; paintSel(false); } }));
    items.forEach((a) => a.addEventListener("click", closeSearch));
  }
  function paintSel(scroll = true) {
    items.forEach((a, i) => a.classList.toggle("is-active", i === sel));
    if (scroll) items[sel]?.scrollIntoView({ block: "nearest" });
  }
  let runTimer;
  input?.addEventListener("input", () => { clearTimeout(runTimer); runTimer = setTimeout(run, 60); });
  input?.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); paintSel(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); paintSel(); }
    else if (e.key === "Enter" && items[sel]) { e.preventDefault(); location.href = items[sel].href; closeSearch(); }
  });
  modal?.addEventListener("click", (e) => { if (e.target === modal) closeSearch(); });
  $(".search-trigger")?.addEventListener("click", () => openSearch());

  addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); openSearch(); return; }
    if (e.key === "Escape") {
      if (modal && !modal.hidden) closeSearch();
      else if (lb && !lb.hidden) closeLb();
      else if (document.body.classList.contains("nav-open")) setNav(false);
    }
  });

  addEventListener("beforeprint", () => $$("details").forEach((d) => { d.dataset.wasOpen = d.open ? "1" : ""; d.open = true; }));
  addEventListener("afterprint", () => $$("details").forEach((d) => { d.open = d.dataset.wasOpen === "1"; }));

  function openSection() {
    if (!location.hash) return;
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const t = document.getElementById(id);
    const d = t?.closest("details");
    if (d) { d.open = true; t.scrollIntoView(); }
  }
  openSection();
  addEventListener("hashchange", openSection);
  $$('.toc-list a[href="#brief"]').forEach(link => link.addEventListener("click", () => {
    if (location.hash === link.hash) openSection();
  }));
})();
