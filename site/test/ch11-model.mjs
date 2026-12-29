// 对照真实 Python 入口和共享 CSV。node site/test/ch11-model.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import "../assets/ch10-model.js";
import "../assets/ch11-model.js";

const M = globalThis.ArmControl;
const near = (x, y, tol = 1e-11) => assert.ok(Math.abs(x - y) <= tol, `${x} 与 ${y} 相差超过 ${tol}`);
const raw = fs.readFileSync(new URL("../../experiments/data/ch10_arm_motion.csv", import.meta.url), "utf8");
const byKind = key => raw.trim().split(/\r?\n/).filter(r => r.startsWith(key + ",")).map(r => r.split(",").slice(1).map(Number));
const truth = JSON.parse(execFileSync("python3", ["-IB", "-c", `
import sys, json, random
sys.path.insert(0, "experiments")
import ch10_arm_motion as m
r = random.Random(10)
h = sorted(x for x in (r.gauss(0,m.PRESS_SIGMA) for _ in range(m.CONTACT_TRIALS)) if x>0)
print(json.dumps(dict(track=[m.track(l) for l in ${JSON.stringify(M.lambdas)}],
  k=[m.normal_stiffness(m.JOINT_STIFFNESS, lateral_fixed=b) for b in (False, True)],
  contact=[m.contact_stats(k) for k in m.CONTACT_SETTINGS],
  hits=len(h), cut=[sum(k*x > f for x in h) for k in (200,2000,7027.2) for f in (1,10,20,30,60)])))
`], { cwd: new URL("../../", import.meta.url) }));

near(M.lever(.55, 90).torque, 5.5);
near(M.lever(.30, 90).arc, .03);
near(M.lever(.55, 0).torque, 0);
near(M.lever(.55, 30).arm, .275);
const rows = byKind("demand");
assert.equal(rows.length, 8);
for (const [bend, reach, det, speed] of rows) {
  const d = M.demand(bend);
  near(d.x, reach, .000051);
  near(d.peak, speed, .00051);
  near(.3 * .25 * Math.sin(bend * Math.PI / 180), det, .0000051);
  near(d.points[2][1], 0);
  near(d.need[0] * d.x + d.need[1] * (d.x - d.points[1][0]), 0);
}
assert.equal(M.demand(0).need, null);
near(M.demand(0, true).peak, .1 / .55);
assert.ok(M.demand(20).peak > M.limit && M.demand(30).peak < M.limit);

const runs = new Map();
M.lambdas.forEach((l, i) => {
  const t = M.track(l);
  runs.set(l, t);
  near(t.error, truth.track[i][0]);
  near(t.peak, truth.track[i][1]);
  assert.equal(t.path.length, M.steps + 1);
  assert.equal(t.clipped, t.path.filter(p => p.request > M.limit).length);
  assert.equal(t.first, t.clipped ? t.path.findIndex(p => p.request > M.limit) : null);
});
assert.equal(byKind("track").length, 7);
for (const [l, err, speed] of byKind("track")) {
  near(runs.get(l).error, err, .0000051);
  near(runs.get(l).peak, speed, .00051);
}
assert.ok(runs.get(.02).clipped && !runs.get(.10).clipped && runs.get(.02).error < runs.get(.10).error);
near(M.stiffness(), truth.k[0]);
near(M.stiffness(true), truth.k[1]);
assert.equal(M.press(-1, 2000), 0);
assert.equal(M.press(15, 2000), 30);
near(M.press(5, M.stiffness()), 35.14, .01);
near(M.press(5, M.stiffness(true)), 64.62, .01);

const sample = M.heights();
assert.equal(sample.total, 20000);
assert.equal(sample.hits.length, 10029);
assert.equal(sample.hits.length, truth.hits);
assert.deepEqual([200,2000,7027.2].flatMap(k => [1,10,20,30,60].map(f => M.contact(sample, k, f).over)), truth.cut);
assert.equal(byKind("contact").length, 3);
byKind("contact").forEach(([setting, effective, median, fraction], i) => {
  const k = setting || M.stiffness(), t = M.contact(sample, k);
  near(k, effective, .051);
  near(t.medianOnContact, median, .0051);
  near(t.fraction, fraction, .0000000051);
  near(t.fraction, truth.contact[i][3]);
  near(t.medianOnContact, truth.contact[i][1]);
  assert.equal(M.contact(sample, k, 30, true).fraction, t.over / 20000);
});
console.log("第 11 章模型通过。核对 8 个姿态、9 组直线跟踪、两种约束、20,000 次抽样和 3 组接触统计。");
