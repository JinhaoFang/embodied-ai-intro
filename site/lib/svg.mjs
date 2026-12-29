/*
矢量图内联：把 docs/assets 里的 SVG 变成页面的一部分。去掉白底、换成主题颜色变量、字体跟随页面，
深浅色切换时图跟着变，文字可以选中。源文件不改，GitHub 上看到的仍是原图。
颜色对应 tools/figstyle.py 的色板；遇到色板外的颜色原样保留。
*/
import fs from "node:fs";

const MAX = 120_000; // 再大的图（逐面绘制的网格）仍用 <img>
const COLORS = {
  "#ffffff": "var(--paper)", "#f6f8fa": "var(--g1)", "#eff0f2": "var(--g1)", "#d0d7de": "var(--rule)", "#8c959f": "var(--g3)", "#57606a": "var(--ink-2)", "#1f2328": "var(--ink)",
  "#0072b2": "var(--d-blue)", "#d55e00": "var(--d-verm)", "#009e73": "var(--d-green)", "#007656": "var(--d-green-ink)", "#e69f00": "var(--d-gold)", "#cc79a7": "var(--d-rose)", "#56b4e9": "var(--d-sky)",
  "#dbf1eb": tint("green"), "#dbebf4": tint("blue"), "#f9e8db": tint("verm"), "#fcf2db": tint("gold"), "#f8ecf3": tint("rose"),
  "#f0be00": "var(--cup)", "#cc9c00": "var(--cup-shade)", "#c69500": "var(--belief)", "#e1dfd6": "var(--g1)", "#cbc8bd": "var(--g2)", "#a6a296": "var(--g3)", "#6e6b61": "var(--g4)", "#383630": "var(--g5)",
  "#faf8f3": "var(--paper)", "#f2efe7": "var(--g1)", "#171612": "var(--ink)", "#4a4740": "var(--ink-2)", "#bab4a5": "var(--rule-2)", "#b0391a": "var(--accent-ink)",
};
function tint(name) { return `color-mix(in srgb, var(--d-${name}) 15%, var(--paper))`; }

export function inlineSvg(file, prefix) {
  if (!file.endsWith(".svg") || fs.statSync(file).size > MAX) return null;
  let s = fs.readFileSync(file, "utf8").replace(/<\?xml[\s\S]*?\?>|<!--[\s\S]*?-->/g, "").trim();
  s = s.replace(/\bid="([^"]+)"/g, `id="${prefix}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${prefix}-$1)`)
    .replace(/\b(xlink:href|href)="#([^"]+)"/g, `$1="#${prefix}-$2"`)
    .replace(/aria-labelledby="([^"]+)"/, (_, ids) => `aria-labelledby="${ids.split(/\s+/).map((x) => `${prefix}-${x}`).join(" ")}"`);
  s = s.replace(/<svg\b([^>]*)>/, (_, a) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, "")} class="fig-svg">`);
  s = s.replace(/<rect width="[\d.]+" height="[\d.]+" fill="#(?:FFFFFF|FAF8F3)"\/>/i, "");
  s = s.replace(/ font-family="'Noto Sans CJK SC'[^"]*"/g, "");
  return s.replace(/#[0-9a-fA-F]{6}\b/g, (c) => COLORS[c.toLowerCase()] || c);
}
