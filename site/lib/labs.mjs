// 小实验与正文共用公开 CSV。列名和数值在构建期核对，不从浏览器加载外部数据。
import fs from "node:fs";
const cups = ["ch04_place_empty_cup_15950-15959"];
const tables = {
  "chapters/pilot/ch20/": ["ch06/B"],
  "chapters/ch01/": cups,
  "chapters/ch02/": cups,
  "chapters/ch04/": cups,
  "chapters/ch06/": ["pilot-grid", "A", "B", "A-repeat", "A-timeout3", "B-timeout3"].map(n => "ch06/" + n),
  "chapters/ch07/": ["ch07_capability_ablation", "ch07_replay", "ch07_estimates", "ch07_checks", "ch07_exposure"],
  "chapters/ch12/": ["ch12_imitation", "ch12_pusht", "ch12_recovery", "ch12_labels", "ch12_noise"],
  "chapters/ch08/": ["ch08_bias_calibration", "ch08_droid_gripper", "ch08_cup_pixels"],
  "chapters/ch09/": ["ch09_task_planning", "ch09_task_planning_search"],
  "chapters/ch10/": ["ch10_arm_motion"],
  "chapters/ch13/": ["ch13_rewards", "ch13_routes"],
  "chapters/ch14/": ["ch14_action_tokens", "ch14_action_tokens_last5", "ch14_windows"],
  "chapters/ch15/": ["ch15_delay", "ch14_action_tokens", "ch14_action_tokens_last5"],
};
function readData(file) {
  const content = fs.readFileSync(new URL("../../experiments/data/" + file + ".csv", import.meta.url), "utf8");
  const [header, ...lines] = content.trim().split(/\r?\n/);
  const keys = header.split(",");
  // 第 6 章只读取固定的头六列，之后的自由文本可能带引号和逗号。
  if (file.startsWith("ch06/")) {
    if (!header.startsWith("index,x,y,result,gate,phase,reason,")) throw new Error(file + " 表头不符");
    return lines.map(line => {
      const [index, x, y, result, , phase] = line.split(",", 6);
      if (![index, x, y].every(v => v && Number.isFinite(+v)) || !["SUCCESS", "FAIL"].includes(result)) {
        throw new Error(file + " 位置信息异常");
      }
      return { index: +index, x: +x, y: +y, result, phase };
    });
  }
  // 第 10、11 章共用一张异构表，只给第 10 章带上规划行。
  const planning = file === "ch10_arm_motion";
  if (planning) {
    if (header !== "kind,setting,value1,value2,value3") throw new Error(file + " 表头不符");
    const rows = lines.filter(line => line.startsWith("plan,"));
    if (rows.length !== 5) throw new Error(file + " 缺少规划预算");
    return rows.map(line => {
      const [, budget, wins, total, mean, ...extra] = line.split(",");
      const values = [budget, wins, total, ...(wins === "0" && mean === "nan" ? [] : [mean])];
      if (extra.length || values.some(v => !v || !Number.isFinite(+v))) throw new Error(file + " 规划行异常 " + line);
      return { budget: +budget, wins: +wins, total: +total, mean: +wins ? +mean : null };
    });
  }
  return lines.map(line => {
    const values = line.split(",");
    if (values.length !== keys.length) throw new Error("实验数据列不齐 " + file);
    return Object.fromEntries(keys.map((key, i) => {
      const value = values[i];
      if (["config", "reward", "agent", "scenario", "experiment", "setting", "actions"].includes(key)) return [key, value];
      if (["mean_success_steps", "mean_actions_on_success", "median_success_time_s"].includes(key) && value === "nan") return [key, null];
      if (!value || !Number.isFinite(Number(value))) throw new Error(file + " 非数字 " + value);
      return [key, Number(value)];
    }));
  });
}

export function labAssets(out, base, files) {
  const edition = /^chapters\/pilot\/ch(\d{2})\/$/.exec(out)?.[1];
  if (!edition && !/^chapters\/ch\d+\/$/.test(out)) return "";
  const names = tables[out];
  // 每章都有场景工具箱与章首闭环；其余按章加载
  const ch = out.split("/")[1];
  const extra = {
    ch02: files["ch02-stages.js"] ? [] : ["arm-lab"],
    ch08: ["footage-lab"],
    ch11: files["ch11-stages.js"] ? ["ch10-model"] : ["control-lab"],
    ch15: files["ch15-stages.js"] ? [] : ["control-lab"],
    ch13: files["ch13-stages.js"] ? [] : ["observation-lab"],
    ch14: files["ch14-stages.js"] ? [] : ["observation-lab"],
  }[ch] || [];
  const bundles = edition === "01" ? ["stage", "pilot-hall", "pilot-ground", "pilot-demo", "pilot-detour", "pilot-pi"] :
    edition === "11" ? ["stage","ch10-model","ch10-stages"] :
    edition === "20" ? ["stage","ch06-model","ch20-model","edition-20"] :
    edition ? ["stage", "edition-" + edition].filter(b => files[b + ".js"]) :
    ["stage", "loop", ...extra, ch + "-model", ch + "-stages"].filter(b => files[b + ".js"]);
  if (bundles.some(b => !files[b + ".js"])) throw new Error(`${out} 场景脚本未齐`);
  const data = names ? JSON.stringify(names.map(readData)).replaceAll("<", "\\u003c") : "";
  return `${bundles.filter(b => files[b + ".css"]).map(b => `<link rel="stylesheet" href="${base}${files[b + ".css"]}">`).join("")}
    ${data ? `<script type="application/json" id="experiment-data">${data}</script>` : ""}
    ${bundles.map(b => `<script defer src="${base}${files[b + ".js"]}"></script>`).join("")}`;
}
