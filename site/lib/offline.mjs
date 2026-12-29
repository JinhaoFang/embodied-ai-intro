// 双击版保留原仓库的实验路径，正文链接指向本地文件。只带上索引引用的公开材料。
const sweep = [
  ["pilot-grid", "预实验网格"],
  ["A", "抽样 A"],
  ["B", "抽样 B"],
  ["A-repeat", "抽样 A 的五次重放"],
  ["A-timeout3", "抽样 A 中失败的开局，延长时限"],
  ["B-timeout3", "抽样 B 中失败的开局，延长时限"],
];

export const localPages = [
  { src: "../experiments/README.md", out: "experiments/scripts/",
    noteHtml: "<p>这份读本的 <code>index.html</code> 旁有 <code>experiments</code> 文件夹。可在读本根目录复算，或点击链接另存单个文件。重建整套配图需回到源码仓库。</p>" },
  { src: "../experiments/data/ch06/README.md", out: "experiments/data/ch06/",
    md: "# 第 6 章逐局记录\n\n" +
      "点击文件名可保存原始表格。抽样规则与列名见[实验报告](../../../docs/experiments/ch06-position-sweep.md)。\n\n" +
      sweep.map(([file, label]) => `- [${file}.csv](${file}.csv)　${label}`).join("\n") },
  { src: "../THIRD_PARTY.md", out: "credits/",
    noteHtml: '<p>本地字体许可可查阅 <a href="../static/fonts/LICENSE-noto-serif-sc.txt">Noto Serif SC</a> 与 <a href="../static/fonts/LICENSE-jetbrains-mono.txt">JetBrains Mono</a> 随附的 OFL 文件。</p>' },
  { src: "../CHANGELOG.md", out: "changes/" },
];

export function attachment(file) {
  if (["LICENSE", "LICENSE-docs"].includes(file)) return file + ".txt";
  if (["tools/figstyle.py", "experiments/assets/two_link_arm.urdf"].includes(file) ||
      /^experiments\/(ch\d\d|test)_\w+\.py$/.test(file) ||
      /^experiments\/data\/ch\d\d_[\w-]+\.csv$/.test(file) ||
      sweep.some(([name]) => file === "experiments/data/ch06/" + name + ".csv")) return file;
  return null;
}

// file:// 不允许 fetch 读取旁边的文件。只在需要搜索或播放时，按脚本加载一份数据。
// 使用当前脚本节点传值，支持多份数据并发读取，无须启用本地文件互访权限。
export function payload(data) {
  return `document.currentScript.payload = ${JSON.stringify(data)};\n`;
}
