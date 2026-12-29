import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import "../assets/ch04-model.js";

const M=globalThis.DemoLearning;
const [keys,...rows]=fs.readFileSync(new URL("../../experiments/data/ch04_place_empty_cup_15950-15959.csv",import.meta.url),"utf8").trim().split(/\r?\n/).map(l=>l.split(","));
const episodes=M.organize(rows.map(row=>Object.fromEntries(row.map((v,i)=>[keys[i],+v]))));
assert.equal(episodes.length,10);
assert.deepEqual(episodes.filter(e=>e.hand==="left").map(e=>e.episode),[15953,15955,15958,15959]);
for (const e of episodes) {
  assert.deepEqual(e.rows[0].state,episodes[0].rows[1].state);
  assert.deepEqual(e.rows[1].state,e.rows[0].state);
  assert.equal(e.pair[0]<e.pair[1],e.hand==="left");
}
assert.deepEqual(M.mean(episodes).map(v=>v.toFixed(3)),["0.988","0.982"]);
for(const [pair,n,value] of [[[15958,15959],334,"0.0370"],[[15956,15957],354,"0.0277"],[[15953,15955],362,"0.0459"]]){
  const r=M.holdout(episodes,pair);assert.equal(r.mae.toFixed(4),value);assert.equal(r.m,n);assert.equal(r.n+r.m,1741);
}
const ref=execFileSync("python3",["-IB","experiments/ch04_neighbor_probe.py"],{cwd:fileURLToPath(new URL("../../",import.meta.url)),encoding:"utf8"}).trim().split("\n").slice(1);
for (const line of ref) {
  const [d,n,m,mae]=line.split(",").map(Number),r=M.probe(episodes,d);
  assert.equal(r.n,n);assert.equal(r.m,m);assert.ok(Math.abs(mae-r.mae)<1e-9);
}
assert.equal(M.vote(8,1).length,6);assert.equal(M.vote(8,6).length,1);
assert.equal(M.vote(8,1)[0].start,3);
assert.ok(M.vote(8,1)[0].weight>M.vote(8,1)[5].weight);
assert.ok(!M.route(0).hit&&M.route(.5).hit&&!M.route(1).hit);
console.log("第 4 章模型复核十局手别、三组整局留出、五档固定验证间距、重叠预测和绕行");
