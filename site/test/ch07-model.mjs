import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import "../assets/ch07-model.js";

const M = globalThis.Courier;
const at = name => fileURLToPath(new URL("../../experiments/" + name, import.meta.url));
function read(name) {
  const [keys, ...lines] = fs.readFileSync(at("data/ch07_" + name + ".csv"), "utf8").trim().split(/\r?\n/).map(s => s.split(","));
  return lines.map(values => Object.fromEntries(keys.map((k, i) => [k, ["scenario", "config"].includes(k) ? values[i] : +values[i]])));
}
const raw = read("replay"), runs = M.indexRows(raw);
const groups = [...read("capability_ablation"), ...read("checks")], labels = ["静态", "椅子被挪", "杯子被挪"];
assert.equal(runs.length, 36);
assert.deepEqual(groups.filter((r, i) => !(i % 3)).map(r => r.config), [
  "全部具备", "估计读真值", "估计只看当前一帧", "估计不遗忘旧信息", "任务层不检查不重试", "路径直线不绕障",
  "路径只规划一次", "控制没有位置反馈", "只取消抓前检查", "只取消抓后重试", "执行准确有反馈", "执行准确无反馈"
]);
for (const [i, r] of groups.entries()) {
  assert.equal(r.episodes, r.success + r.collision + r.timeout + r.carried_nothing + r.misplaced);
  assert.equal(r.claimed_done, r.success + r.carried_nothing + r.misplaced);
  assert.equal(r.scenario, labels[i % 3]);
}
for (const run of runs) {
  assert.equal(run.frames[0].step, 0);
  for (const frame of run.frames) {
    const s = M.sample(run, frame.step);
    for (const k of ["x", "y", "cx", "cy", "phase", "outcome", "step"]) assert.equal(s[k], frame[k]);
  }
  assert.equal(M.sample(run, 999).step, run.last.step);
  assert.equal(M.sample(run, -1).step, 0);
  if (run.last.outcome === 0) assert.ok(Math.hypot(run.last.cx - 1500, run.last.cy - 5000) <= 300.01);
}
for (const [before, after, wins, tries] of [[0, 0, 136, 1], [1, 0, 161, 1], [0, 1, 193, 2], [1, 1, 194, 1]]) {
  const idx = M.code(before, after) * 3;
  assert.equal(groups[idx].success, wins);
  assert.equal(runs[idx].grasps.length, tries);
  assert.equal(runs[idx].last.outcome, before || after ? 0 : 3);
  assert.equal(M.aim(runs[idx].grasps[0]).reach.toFixed(1), before ? "26.6" : "52.2");
  assert.equal(M.aim(runs[idx].grasps[0]).miss.toFixed(1), before ? "5.2" : "3.2");
}
const events = read("exposure");
assert.equal(events.length, 200);
assert.ok(events.every((r, i) => r.seed === i + 1 && r.base_event === r.old_event));
for (const [code, n, base, old] of [[-1, 200, 195, 107], [3, 118, 118, 30], [2, 79, 76, 76], [1, 1, 1, 1], [0, 2, 0, 0]]) {
  assert.deepEqual(M.exposure(events, code), { n, base, old });
}
assert.equal(runs[11].grasps.length, 12);
assert.equal(runs[19].last.outcome, 1);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "courier-"));
try {
  execFileSync("python3", ["-I", "-B", at("ch07_web_traces.py"), "--quick", "--out", tmp]);
  for (const name of ["ch07_estimates.csv", "ch07_replay.csv"]) {
    assert.equal(fs.readFileSync(path.join(tmp, name), "utf8"), fs.readFileSync(at("data/" + name), "utf8"));
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log("第 7 章复核 36 条回放、四种抓取检查、200 对实际事件、100 步估计和 36 格汇总");
