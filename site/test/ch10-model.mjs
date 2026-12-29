// node site/test/ch10-model.mjs，Python 直接调用仓库实验，无中间数据文件。
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import "../assets/ch10-model.js";

const M = globalThis.ArmMotion;
const ref = JSON.parse(execFileSync("python3", ["-IB", "-c", `
import sys, random, json, math
sys.path.insert(0, "experiments")
import ch10_arm_motion as m
r = random.Random(14)
poses = [(math.radians(x), math.radians(y)) for x in range(-180,181,6) for y in range(-180,181,6)]
poses += [m.START, m.GOAL, (math.radians(5), math.radians(47.5))]
a = (-.5412663066701662, 1.372352386849704)
b = (-.5043974696654663, 1.870991222940437)
edges = [(a,b),(m.START,m.START),(m.START,m.GOAL)] + list(zip(poses[::17], poses[7::17]))
print(json.dumps(dict(random=[r.random() for _ in range(1600)],
    poses=[[q,m.clearance(*q),m.collides(*q)] for q in poses],
    loaded=[m.carrying_gap(q) for q in poses],
    goals=[m.box_goals(far) for far in (False, True)],
    edges=[[a,b,m.edge_free(a,b)] for a,b in edges],
    plans=[m.rrt(i,400) for i in range(100)])))
`], { cwd: new URL("../../", import.meta.url), maxBuffer: 2 ** 21 }));
const rand = M.random(14);
for (const u of ref.random) assert.equal(rand(), u);
for (const [q, gap, hit] of ref.poses) {
  assert.equal(M.collides(q), hit);
  assert.ok(Math.abs(M.clearance(q) - gap) < 1e-14);
}
ref.poses.forEach(([q], i) => {
  assert.ok(Math.abs(M.carryingGap(q) - ref.loaded[i]) < 1e-14);
  assert.equal(M.carryingGap(q) <= 0, ref.loaded[i] <= 0);
});
for (const far of [false, true]) {
  const qs = M.boxGoals(far);
  qs.forEach((q, i) => {
    assert.ok(M.dist(q, ref.goals[+far][i]) < 1e-14);
    assert.ok(M.dist(M.pose(q)[2], [.38, far ? .31 : .26]) < 1e-14);
  });
  assert.deepEqual(qs.map(M.collides), [true, false]);
  assert.deepEqual(qs.map(q => M.carryingGap(q) <= 0), [true, !far]);
  assert.ok(Math.abs(M.carryingGap(qs[1]) - (far ? .03 : -.02)) < 1e-14);
}
for (const [a, b, free] of ref.edges) assert.equal(!M.inspect(a, b), free);
const route = deg => M.trip([M.start, [M.start[0], deg * M.rad], M.goal]);
assert.equal(route(120).stop.hit, true);
assert.equal(route(150).stop, null);
const straight = M.trip([M.start, M.goal]);
assert.ok(M.collides(straight.at(1)));
assert.ok(Math.abs(straight.distance / M.dist(M.start, M.goal) - .35737) < .00001);
const runs = ref.plans.map(([path, count], seed) => {
  const p = M.rrt(seed, 400);
  assert.equal(p.count, count);
  assert.equal(p.path.length, path.length);
  path.forEach((q, i) => assert.ok(M.dist(p.path[i], q) < 1e-12));
  assert.equal(M.trip(p.path).stop, null);
  return p;
});
const rows = fs.readFileSync(new URL("../../experiments/data/ch10_arm_motion.csv", import.meta.url), "utf8")
  .trim().split(/\r?\n/).filter(s => s.startsWith("plan,"));
assert.equal(rows.length, 5);
for (const line of rows) {
  const [, n, ok, total, avg] = line.split(",");
  assert.equal(+total, runs.length);
  const wins = runs.filter(p => p.count <= +n);
  assert.equal(wins.length, +ok);
  const mean = wins.reduce((s, p) => s + M.length(p.path), 0) / wins.length;
  assert.equal(mean.toFixed(3).toLowerCase(), avg);
  for (const [i, p] of runs.entries()) assert.deepEqual(M.rrt(i, +n), p.count <= +n ? p : { path: null, count: +n });
}
console.log(`第 10 章模型：${ref.poses.length} 个空手与载杯姿态、两处目标各两解、${ref.edges.length} 条边、100 个种子的首条路径与 Python 一致，五档成功数与均长符合 CSV`);
