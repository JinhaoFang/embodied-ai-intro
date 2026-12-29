import fs from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import "../assets/ch06-model.js";

const M = globalThis.PositionSweep;
const read = name => fs.readFileSync(new URL("../../experiments/data/ch06/" + name + ".csv", import.meta.url), "utf8")
  .trim().split(/\r?\n/).slice(1).map(line => {
    const [index, x, y, result, , phase] = line.split(",", 6);
    return { index: +index, x: +x, y: +y, result, phase };
  });
const [grid, a, b, again, ta, tb] = ["pilot-grid", "A", "B", "A-repeat", "A-timeout3", "B-timeout3"].map(read);
const script = fileURLToPath(new URL("../../experiments/ch06_position_sweep.py", import.meta.url));
const python = (...args) => execFileSync("python3", ["-I", ...args], { encoding: "utf8" }).trim();
for (const [rows, options] of [[a, "--seed 1 --n 50 --x .4 .6 --y -.25 .25"],
  [b, "--seed 2 --n 50 --x .25 .75 --y -.45 .45"], [grid, "--grid 7 7 --x .25 .85 --y -.45 .45"]]) {
  const plan = python(script, "plan", ...options.split(" ")).split("\n").map(s => s.trim().split(/\s+/).map(Number));
  assert.deepEqual(rows.map(r => [r.index, r.x, r.y]), plan);
}
assert.deepEqual([grid, a, b, again, ta, tb].map(rows => [M.stats(rows).n, M.stats(rows).k]),
  [[49, 20], [50, 45], [50, 22], [5, 5], [5, 0], [28, 1]]);
assert.deepEqual(a.slice(0, 5), again);
assert.equal(M.stats([]).p, null);
assert.equal(M.split(a, M.A).inside.length, 50);
for (const x of [.40, .60]) for (const y of [-.25, .25]) assert.ok(M.contains(M.A, { x, y }));
assert.ok(!M.contains(M.A, { x: .601, y: 0 }));
const { inside, outside } = M.split(b, M.A);
assert.deepEqual([inside.length, M.stats(inside).k, outside.length, M.stats(outside).k], [11, 10, 39, 12]);
assert.equal(b.filter(r => r.x >= .60).length, 19);
const later = [...M.pairs(a, ta), ...M.pairs(b, tb)];
assert.equal(later.length, 33);
assert.deepEqual(later.filter(r => M.passed(r.late)).map(r => [r.early.index, r.late.index, r.early.x, r.early.y]), [[45, 25, .363, .338]]);
const wp = JSON.parse(python("-c", "import json,runpy,sys; f=runpy.run_path(sys.argv[1])['wilson']; print(json.dumps([[k,n,*f(k,n)] for n in range(51) for k in range(n+1)]))", script));
for (const [k, n, lo, hi] of wp) {
  const [l, h] = M.interval(k, n);
  assert(Math.abs(l - lo) < 1e-12 && Math.abs(h - hi) < 1e-12);
}
console.log("第 6 章核对六份 CSV 共 187 局、三个抽样计划、33 组坐标配对和 1,326 个 Wilson 区间");
