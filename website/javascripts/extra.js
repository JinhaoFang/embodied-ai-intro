/*
站点脚本：把“图片段落 + 紧跟的图注段落”包成 <figure>（图注去掉斜体，编号单独加粗），点击图片在灯箱里放大，
页眉下方显示阅读进度。用 Zensical 的 document$ 订阅，保证即时导航换页后也会重新执行。读者设置“减少动态效果”时不做动画。
*/

(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function buildFigures(root) {
    root.querySelectorAll(".md-typeset > p > img:only-child, .md-typeset figure.course-map img").forEach((img) => {
      if (img.closest(".fig__frame")) return;
      const holder = img.closest("figure.course-map") || img.parentElement;
      let figure, caption;
      if (holder.tagName === "FIGURE") {
        figure = holder;
        caption = figure.querySelector("figcaption");
        const para = img.parentElement.tagName === "P" ? img.parentElement : null;
        if (para) para.replaceWith(img);
      } else {
        const next = holder.nextElementSibling;
        figure = document.createElement("figure");
        if (next && next.tagName === "P" && next.children.length === 1 && next.firstElementChild.tagName === "EM" &&
            next.textContent.trim() === next.firstElementChild.textContent.trim()) {
          caption = document.createElement("figcaption");
          caption.innerHTML = next.firstElementChild.innerHTML;
          next.remove();
        }
        holder.replaceWith(figure);
        figure.appendChild(img);
        if (caption) figure.appendChild(caption);
      }
      figure.classList.add("fig");
      const frame = document.createElement("a");
      frame.className = "fig__frame";
      frame.href = img.getAttribute("src");
      frame.setAttribute("aria-label", "放大查看：" + (img.alt || "图片"));
      img.replaceWith(frame);
      frame.appendChild(img);
      if (img.naturalWidth && img.naturalWidth < 560) figure.classList.add("fig--narrow");
      img.addEventListener("load", () => { if (img.naturalWidth < 560) figure.classList.add("fig--narrow"); }, { once: true });
      if (caption) {
        const first = caption.firstChild;
        if (first && first.nodeType === Node.TEXT_NODE) {
          const m = first.textContent.match(/^(图 \d+\.\d+|课程地图)　/);
          if (m) {
            const no = document.createElement("span");
            no.className = "fig__no";
            no.textContent = m[1];
            first.textContent = first.textContent.slice(m[0].length);
            caption.insertBefore(no, first);
          }
        }
      }
      frame.addEventListener("click", (event) => {
        event.preventDefault();
        openLightbox(img, caption);
      });
    });
  }

  function openLightbox(img, caption) {
    const box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", img.alt || "图片");
    const inner = document.createElement("div");
    inner.className = "lightbox__inner";
    const big = document.createElement("img");
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    inner.appendChild(big);
    if (caption) {
      const text = document.createElement("div");
      text.className = "lightbox__caption";
      const no = caption.querySelector(".fig__no");
      text.textContent = no ? no.textContent + "　" + caption.textContent.slice(no.textContent.length).trim() : caption.textContent;
      inner.appendChild(text);
    }
    box.appendChild(inner);
    document.body.appendChild(box);
    const previous = document.activeElement;
    box.tabIndex = -1;
    box.focus({ preventScroll: true });
    requestAnimationFrame(() => box.classList.add("is-open"));

    function close() {
      document.removeEventListener("keydown", onKey);
      box.classList.remove("is-open");
      const done = () => box.remove();
      if (reduceMotion.matches) done();
      else box.addEventListener("transitionend", done, { once: true });
      setTimeout(done, 400);
      if (previous && previous.focus) previous.focus({ preventScroll: true });
    }
    function onKey(event) {
      if (event.key === "Escape") close();
    }
    box.addEventListener("click", close);
    document.addEventListener("keydown", onKey);
  }

  let bar;
  function updateProgress() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    bar.style.setProperty("--progress", max > 0 ? Math.min(1, doc.scrollTop / max).toFixed(4) : 0);
  }
  function setupProgress() {
    if (bar) return;
    bar = document.createElement("div");
    bar.className = "reading-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    let ticking = false;
    window.addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { updateProgress(); ticking = false; });
    }, { passive: true });
  }

  function init() {
    buildFigures(document);
    setupProgress();
    updateProgress();
  }

  if (typeof document$ !== "undefined") document$.subscribe(init);
  else document.addEventListener("DOMContentLoaded", init);
})();
