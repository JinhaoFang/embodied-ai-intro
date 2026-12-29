/*
核对第 9 章浏览器版模型与 Python 实验一致：搜索展开数与计划长度逐个相等；不滑脱时各智能体的结局相同；
带滑脱时用固定种子跑 300 局，成功数与公开 CSV 相差不超过 4 个标准差。用法：node site/test/ch09-model.mjs
*/
import fs from "node:fs";
import assert from "node:assert/strict";
import "../assets/ch09-model.js";
const M = globalThis.ToyRoom, csv = f => { const [h, ...r] = fs.readFileSync(new URL(`../../experiments/data/${f}.csv`, import.meta.url), "utf8").trim().split("\n").map(l => l.split(",")); return r.map(x => Object.fromEntries(h.map((k, i) => [k, x[i]]))); };
for (const r of csv("ch09_task_planning_search")) {
  const n = +r.n_toys, p = M.plan(M.initial(n)); assert.equal(p.steps.length, +r.plan_length); assert.equal(p.thought, +r.astar_expanded);
  let s = M.initial(n), sum = 0; for (let i = 0; i < n; i++) { const q = M.plan(s, { only: [i] }); sum += q.thought; for (const a of q.steps) s = M.apply(s, a); } assert.equal(sum, +r.hierarchical_expanded);
}
assert.equal(M.plan(M.initial(3, 1)).steps.length, 13);
const NAMES = { "全部具备": "full", "固定脚本": "script", "规划但不监控": "blind", "监控但不用失败原因": "forget", "没有 clear 动作": "stuck" };
let seed = 9; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
for (const r of csv("ch09_task_planning")) {
  const held = /手里|两者/.test(r.scenario), wall = /被挡|两者/.test(r.scenario); let ok = 0, acts = 0;
  for (let e = 0; e < 300; e++) {
    const h = held ? Math.floor(rnd() * 3) : null, floor = [0, 1, 2].filter(i => i !== h), w = M.world(3, { held: h, walls: wall ? [`p${floor[Math.floor(rnd() * floor.length)]}`] : [], random: rnd });
    let end; for (const x of M.run(NAMES[r.agent], w)) if (x.type === "end") end = x; ok += end.why === "success"; acts += end.used;
  }
  const p = +r.success / 300, sd = Math.sqrt(300 * p * (1 - p)); assert.ok(Math.abs(ok - +r.success) <= 4 * sd + 1e-9, `${r.agent} ${r.scenario} ${ok} 对 ${r.success}`);
  assert.ok(Math.abs(acts / 300 - +r.mean_actions_all) < .5, `${r.agent} ${r.scenario} 步数 ${acts / 300} 对 ${r.mean_actions_all}`);
}
console.log("第 9 章模型：与 Python 实验一致");
