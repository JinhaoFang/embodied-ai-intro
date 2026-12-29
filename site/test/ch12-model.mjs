import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import "../assets/ch12-model.js";
const M = globalThis.ImitationLab;
const csv = key => {
  const [keys, ...rows] = readFileSync(new URL("../../experiments/data/ch12_" + key + ".csv", import.meta.url), "utf8")
    .trim().split(/\r?\n/).map(r => r.split(","));
  return rows.map(row => Object.fromEntries(keys.map((k, i) => [k, isNaN(Number(row[i])) ? row[i] : +row[i]])));
};
const rows = csv("recovery"), labels = csv("labels"), noise = csv("noise"), data = M.train(labels);
const errors = seed => noise.filter(r => r.seed === seed);
assert.equal(data.base.length, 875);
assert.equal(labels.filter(r => r.agent === "learner" && r.x > 10).length, 6);
assert.equal(labels.filter(r => r.agent === "expert" && r.x > 10).length, 0);
const first = rows.slice(0, 200);
assert.equal(csv("imitation").find(r => r.setting === "选一种（k=1）").success, M.summary(first, "base", false).success);
for (const [key, full, restart] of [["base", 175, 0], ["expert", 196, 1], ["learner", 197, 22], ["replace", 197, 6]]) {
  assert.deepEqual(M.summary(first, key, false), { total: 200, success: full });
  assert.deepEqual(M.summary(first, key, true), { total: 22, success: restart });
}
const python = JSON.parse(execFileSync("python3", ["-IB", "-c", `
import sys, json
sys.path.insert(0, "experiments")
import ch12_recovery as r
P,_=r.train()
rows = {}
for s in (1,3,5,88,159):
    t=r.episode(s,P)["restart_step"]
    for k,pl in P.items():
        for j in {0,max(0,t)}:
            rows[f"{s}-{k}-{j}"]=r.play(s,pl,(P["base"],j))
print(json.dumps(dict(branch=r.branch_trials(), rows=rows)))
`], { encoding: "utf-8", cwd: fileURLToPath(new URL("../../", import.meta.url)) }));
function compare(a, b) {
  assert.equal(a.length, b.length);
  a.forEach(([x,y], i) => assert.ok(Math.hypot(b[i][0]-x, b[i][1]-y) < 1e-9));
}
for (const [id, [code, path]] of Object.entries(python.rows)) {
  const [seed, name, t] = id.split("-"), actual = M.play(data, errors(+seed), name, +t);
  assert.equal(actual.code, code);
  assert.equal(actual.code, rows[seed-1][+t ? "restart_"+name : name]);
  compare(actual.path, path);
}
for (const [rule, reference] of Object.entries(python.branch)) {
  const actual = M.fork(data, errors(2003), rule);
  assert.equal(actual.step, reference.step);
  assert.equal(actual.code, reference.code);
  compare(actual.path, reference.path);
}
const record = M.play(data, errors(3)), [x, y] = record.path[50];
for (const [angle, code] of [[0,0],[135,1]]) {
  const theta = angle * Math.PI / 180;
  assert.equal(M.play(data, errors(3), "base", 50, {x, y, ux:Math.cos(theta), uy:Math.sin(theta)}).code,code);
}
for(const r of csv("pusht")) {
  assert.equal(r.episodes,100);
  const k = r.exec_steps;
  for (let step=1; step<=16; step++) {
    const next = [1,...Array.from({length:16}, (_,i)=>1+k*(i+1))].find(q=>q>=step);
    assert.deepEqual(M.schedule(k,step,false),{next,previous:next-1,seen:[next-1,next].includes(step),wait:next-step});
    assert.equal(M.schedule(k, step, true).seen,true);
  }
}
assert.throws(()=>M.schedule(16,3,true),RangeError);
console.log("第 12 章模型与 Python 的 32 条最近邻轨迹、4 条分岔轨迹一致，补标与队列边界通过");
