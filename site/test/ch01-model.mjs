import assert from "node:assert/strict";
import fs from "node:fs";
import "../assets/ch01-model.js";

const { judge, pair, frames } = globalThis.CupEvidence;
const [header, ...lines] = fs.readFileSync(new URL("../../experiments/data/ch04_place_empty_cup_15950-15959.csv", import.meta.url), "utf8").trim().split(/\r?\n/);
const keys = header.split(","), rows = lines.map(line => Object.fromEntries(line.split(",").map((v, i) => [keys[i], +v])));
const names = keys.filter(k => k.startsWith("action."));
assert.equal(names.length, 14);
assert.equal(rows.length, 1741);
let n = 0;
for (const [i, row] of rows.entries()) {
  const adjacent = row.episode_index === rows[i + 1]?.episode_index;
  if (adjacent) {
    assert.equal(pair(rows, i).action, pair(rows, i).after);
    for (const k of names) assert.equal(row[k], rows[i + 1][k.replace("action.", "state.")]);
    n++;
  } else assert.equal(pair(rows, i).after, null);
}
assert.equal(n, 1731);
assert.deepEqual(frames.map(i => +pair(rows, i).state.toFixed(5)), [1, .6, 0, 0, .97990, 1]);
assert.ok(pair(rows, 152).state < .8 && pair(rows, 153).state > .8);
assert.equal(pair(rows, 178).after, null);
assert.equal(judge(20, 25, 10, .81, 1).pass, true);
assert.deepEqual(judge(21, 28, -15, .8, .8).tests, [false, false, false, false]);
assert.equal(judge(30, 30, 0, 1, 1).pass, false);
assert.equal(judge(0, 0, 15, 1, 1).pass, false);
assert.equal(judge(34, 0, -14, 1, 1).pass, true);
console.log("第 1 章模型核对了 1,731 对相邻帧、十个局末及四条严格判据");
