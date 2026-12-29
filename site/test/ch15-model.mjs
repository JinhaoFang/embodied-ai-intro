// node site/test/ch15-model.mjs
import fs from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import "../assets/ch15-model.js";
const M = globalThis.DeliveryModel;
function csv(file) {
  const [fields, ...rows] = fs.readFileSync(new URL("../../experiments/data/" + file + ".csv", import.meta.url), "utf8")
    .trim().split(/\r?\n/).map(row => row.split(","));
  return rows.map(row => Object.fromEntries(fields.map((f, i) => [f, Number(row[i])])));
}
assert.deepEqual(M.trip(6, "slow", false), { actual: 2.5, command: 3, wheel: 2.5, estimated: 3 });
assert.equal(M.trip(6, "slow", true).estimated, 2.5);
assert.equal(M.trip(3, "slip", true).actual, 1.25);
assert.equal(M.trip(6, "slip", true).estimated, 3);
assert.equal(M.trip(6, "ok", true).actual, 3);
assert.equal(M.trip(0, "ok", false).command, 0);
const ref = JSON.parse(execFileSync("python3", ["-IB", "-c", `
import json, sys
sys.path.insert(0, "experiments")
import ch15_delay as m, ch14_action_tokens as t
print(json.dumps(dict(
  runs=[[g,d,m.simulate(g,d),m.settle_step(m.simulate(g,d))] for d in m.DELAYS
    for g in (0,.005,.06,.11,.185,.20,.35,.5,.7,1,1.5,2)],
  oracle=[[d,*m.best_settle(d)] for d in m.DELAYS],
  windows=[t.sweep(last_steps=k) for k in [1,5]]
)))
`], { cwd: new URL("../../", import.meta.url), maxBuffer: 2**20 }));
for (const [g,d,points,begin] of ref.runs) {
  const r = M.response(g,d);
  assert.deepEqual(r.values, points);
  assert.equal(r.settled, begin);
}
const delays = csv("ch15_delay");
assert.equal(delays.length, 5);
for (const [d,g,t] of ref.oracle) {
  const row = delays.find(r => r.delay_steps === d);
  assert.equal(row.fastest_gain, g);
  assert.equal(row.fastest_settle_steps, t);
  assert.equal(M.response(g,d).settled, t);
  assert.ok(Math.abs(row.max_gain_analytic - M.bound(d)) <= .00005);
  assert.equal(M.response(M.bound(d),d).stable, false);
  assert.equal(M.response(0,d).stable, false);
}
assert.deepEqual(M.response(1,1).values.slice(0,7),[1,0,-1,-1,0,1,1]);
assert.equal(M.response(.5,4).stable, false);
assert.equal(M.response(.5,2).stable, true);
const last = csv("ch14_action_tokens"), five = csv("ch14_action_tokens_last5");
assert.equal(last.length,14); assert.equal(last.length,five.length);
for (const [i, row] of last.entries()) {
  const record = M.compare(last,five,row.bins,row.tolerance_mm);
  for (const [window, key] of ["last","five"].entries()) {
    const [tol, bins, ,wins, total] = ref.windows[window][i];
    assert.deepEqual([tol,bins,wins,total],[row.tolerance_mm,row.bins,record[key],record.total]);
  }
}
assert.deepEqual(M.compare(last,five,128,.25), { last:182, five:147, total:200, lost:35 });
// 验收题改用 64 档。用逐局误差直接核对两份汇总、分母和参考答案中的反例。
const rows=csv("ch14_windows").filter(r=>r.bins===64);
assert.deepEqual(rows.map(r=>r.seed),Array.from({length:200},(_,i)=>i+1));
const end=rows.filter(r=>r.e40<=.25);
const whole=rows.filter(r=>Math.max(r.e36,r.e37,r.e38,r.e39,r.e40)<=.25);
const missed=end.filter(r=>!whole.includes(r));
assert.deepEqual([end.length,whole.length,missed.length],[149,47,102]);
const example=missed.find(r=>r.seed===4);
assert.deepEqual([example.e39.toFixed(3),example.e40.toFixed(3)],["0.329","0.081"]);
assert.deepEqual(M.compare(last,five,64,.25),
  {last:end.length,five:whole.length,total:rows.length,lost:missed.length});
assert.throws(() => M.compare(last,[],128,.25));
console.log("第 15 章模型通过。复核三种行驶情形、60 条延迟轨迹、五行增益网格、14 组配对判分和 64 档的 200 局验收记录。");
