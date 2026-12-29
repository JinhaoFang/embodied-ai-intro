import fs from "node:fs";
import assert from "node:assert/strict";
import "../assets/ch05-model.js";

const M = globalThis.PickPlaceEvidence;
const source = fs.readFileSync(new URL("../../docs/experiments/ch05-pick-place-runs.md", import.meta.url), "utf8");
const logs = [...source.matchAll(/^```\r?\n(\[w05\][\s\S]*?)\r?\n```/gm)].map(m => m[1]);
assert.equal(logs.length, 8);
const normal = logs[0];
for (const { step, y, z } of M.frames) {
  const line = normal.split("\n").find(l => l.includes(step ? "step=" + step + " " : "config pick="));
  const xyz = /(?:at |cube=|pick=)\(([^)]+)\)/.exec(line)[1].split(", ").map(n => +n * 1000);
  assert.deepEqual(xyz.slice(1), [y, z]);
}
for (const [i, j] of [0, 4, 5, 1, 3, 7].entries()) {
  const log = logs[j], run = M.trials[i];
  assert.equal(run.done, +/step=(\d+) .* gate 1 passed/.exec(log)?.[1] || null);
  assert.equal(run.high, +(log.match(/cube max height ([.\d]+) m/)?.[1]) * 1000 || null);
  assert.equal(run.stable, +/step=(\d+) .* gate 3 passed/.exec(log)?.[1] || null);
  const flag = log.match(/RESULT FAIL gate=(\w+)/)?.[1];
  assert.deepEqual(M.gates(run), {
    controller: [false, null, null], lift: [true, false, null],
    settle: [true, true, false], undefined: [true, true, true]
  }[flag]);
}
assert.deepEqual(M.gates({ done: 1, high: 75, stable: 31 }), [true, true, true]);
for (let k = 0; k <= 60; k++) {
  const s = M.settling(k);
  assert.equal(s.passed, k <= 30 ? k + 30 : 30);
  assert.equal(s.samples.filter(r => r.streak === 30).length, 1);
}
for (let n = 0; n < 8; n++) {
  const old = [1, 2, 4].map(b => Boolean(n & b)), out = M.pipeline(old);
  assert.equal(out[2], n === 0 ? 1 : 0);
  assert.equal(out.indexOf(0), old.indexOf(true));
}
console.log("第 5 章核对六个截图时刻、六种实验结果、保持计数边界和 8 组信号版本");
