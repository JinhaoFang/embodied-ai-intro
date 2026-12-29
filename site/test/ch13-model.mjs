// 逐步复核 750 条动作串，同时独立重建原实验的 15 组汇总。
import fs from "node:fs";
import assert from "node:assert/strict";
import "../assets/ch13-model.js";
const M = globalThis.RewardLab;
function read(file) {
  const [head, ...lines] = fs.readFileSync(new URL("../../experiments/data/" + file + ".csv", import.meta.url), "utf8")
    .trim().split(/\r?\n/).map(l => l.split(","));
  return lines.map(row => Object.fromEntries(head.map((k, j) => [k,
    ["reward", "actions"].includes(k) ? row[j] : Number(row[j])])));
}
const records = read("ch13_routes"), groups = read("ch13_rewards");
assert.equal(records.length, 750);
assert.equal(groups.length, 15);
for (const group of groups) {
  const batch = records.filter(r => r.reward === group.reward && r.episodes === group.episodes);
  assert.deepEqual(batch.map(r => r.seed), Array.from({length: group.seeds}, (_, i) => 1 + i));
  let picks = 0, near = 0, duration = 0;
  for (const r of batch) {
    assert.ok(Number.isInteger(r.first_pick) && r.first_pick >= 0 && r.first_pick <= r.episodes);
    const f = M.replay(r), last = f.at(-1);
    assert.equal(f.length, r.steps + 1);
    assert.ok(f.slice(0,-1).every(s => !s.done));
    assert.equal(last.done, Boolean(r.success));
    assert.equal(last.hover, r.hover_steps);
    assert.ok(last.done || last.steps === 60);
    if (last.done) { picks++; duration += last.steps; }
    near += last.hover;
    const discounted = f.slice(1).reduce((s, p, i) => s + .95 ** i * p.reward, 0);
    if (r.reward === "势函数塑形" && last.done) {
      assert.ok(Math.abs(discounted - 10 * .95 ** (r.steps - 1)) < 1e-9);
      assert.equal(last.reward, -4);
    }
  }
  assert.equal(picks, group.success);
  assert.equal(near / group.seeds, group.mean_hover_steps);
  assert.equal(Number((duration / picks).toFixed(2)), group.mean_success_steps);
}
const initial = records.find(r => r.reward === "靠近给分" && r.episodes === 800 && r.seed === 1);
assert.equal(initial.first_pick, 205);
const frames = M.replay(initial);
assert.deepEqual(frames.slice(13,18).map(f => [f.action, f.x, f.y, f.reward]),
  ["R", "U", "U", "P", "P"].map(a => [a, 7, 6, 1]));
assert.equal(frames.at(-1).score, 48);
assert.equal(M.delay(.95, 1, 1).total, 10.5);
assert.equal(M.delay(.9, 1, 45).better, 0);
assert.equal(M.delay(.9, 1, 46).better, -1);
assert.equal(M.delay(.8, 1, 1).total, 9);
assert.equal(M.delay(.95, 1, 46).total.toFixed(2), "18.11");
for (const bonus of [0, .5, 1]) for (let n = 1; n <= 46; n++) {
  const expected = bonus * (1 - .95 ** n) / .05 + (n < 46 ? 10 * .95 ** n : 0);
  assert.ok(Math.abs(M.delay(.95, bonus, n).total - expected) < 1e-9);
}
const visit = (q, indices) => indices.reduce((r, i) => M.updateQ(r, i).values, q);
const forward = [0, 1, 2];
let q = visit([0, 0, 0], forward);
assert.deepEqual(q, [0, 0, 5]);
q = visit(q, forward);
assert.deepEqual(q, [0, 2.375, 7.5]);
assert.deepEqual(visit(q, forward), [1.128125, 4.75, 8.75]);
assert.deepEqual(visit([0, 0, 0], [2, 1, 0]), [1.128125, 2.375, 5]);
assert.deepEqual(M.lift([4, 5, 25, 35, 28, -5, -7]).map(s => [s.reward, s.reported, s.dropped]), [
  [0, false, false], [.3, false, false], [.3, false, false], [.3, false, false],
  [.3, true, false], [0, true, false], [0, true, true]]);
const untallied = M.lift([12, 28, -7], false).at(-1);
assert.equal(untallied.ever, true);
assert.equal(untallied.reported, false);
console.log("第 13 章模型：750 条路线、15 组统计、折扣、三格更新和举方块判据通过");
