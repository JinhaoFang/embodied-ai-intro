import fs from "node:fs";
import assert from "node:assert/strict";
import "../assets/ch14-model.js";
const M = globalThis.ActionLab;
const close = (x,y) => assert.ok(Math.abs(x-y) < 1e-10, x + " 与 " + y + " 不符");
function read(file) {
  const [head, ...rows] = fs.readFileSync(new URL("../../experiments/data/ch14_" + file + ".csv", import.meta.url), "utf8")
    .trim().split(/\r?\n/).map(l => l.split(","));
  return rows.map(row => Object.fromEntries(head.map((key, i) => [key, +row[i]])));
}
const tails = read("windows");
assert.equal(tails.length, 1400);
for (const suffix of ["", "_last5"]) {
  const summary = read("action_tokens"+suffix);
  assert.equal(summary.length, 14);
  for (const s of summary) {
    const group = tails.filter(r => r.bins === s.bins);
    assert.deepEqual(group.map(r=>r.seed),Array.from({length:200},(_,i)=>i+1));
    const outcomes = group.map(r=>M.judge(r,s.tolerance_mm));
    assert.ok(outcomes.every(o=>o.tail.every(e=>Number.isFinite(e) && e>=0) && (!o.held || o.last)));
    assert.equal(outcomes.filter(o=>suffix?o.held:o.last).length,s.success);
    const median = group.map(r=>r.e40).sort((a,b)=>a-b)[100];
    assert.equal(+median.toFixed(4),s.median_final_error_mm);
    assert.ok(Math.abs(M.quantize(0,s.bins).width - s.bin_width_mm) < 5.01e-5);
  }
}
const seventy = M.judge(tails.find(r=>r.bins===128 && r.seed===70),.25);
assert.equal(seventy.last,true); assert.equal(seventy.held,false);
assert.deepEqual(seventy.tail.map(e=>+e.toFixed(3)),[.120,.058,.337,.199,.108]);
for (const x of [0,.2,.5,.8,1]) {
  assert.equal(M.grip(x).command, x === .5 ? 0 : x < .5 ? 1 : -1);
  assert.equal(M.grip(x,false).command, x === .5 ? 0 : x < .5 ? -1 : 1);
}
for (const n of [4,8,9,16,32,64,80,128,255,256]) {
  for(let i=-2000;i<=2000;i++) {
    const q=M.quantize(i/100,n);
    assert.ok(q.error <= 20/n + 1e-10);
    assert.ok(q.index >= 0 && q.index < n);
  }
  close(M.quantize(0,n).decoded,n%2?0:20/n);
}
assert.equal(M.quantize(21,8).clipped,true);
assert.equal(M.quantize(-20,8).decoded,-17.5);
assert.equal(M.quantize(20,8).decoded,17.5);
close(M.decode(128,-20,20),0); close(M.decode(128,-10,30),10);
close(M.decode(255,-20,20),M.decode(256,-20,20));
for (let i=1;i<=255;i++) close(M.quantize(M.decode(i,-20,20),255).decoded,M.decode(i,-20,20));
for(const side of [-1,1]) {
  const f=M.integrate([1.5,-.4],side);
  assert.equal(f.length,11);
  f.forEach(([x,y],k)=>{ close(x,1.5*(1-k/10)+side*k/10); close(y,-.4*(1-k/10)-side*k/10); });
}
const right=M.integrate([.9,-.7]), left=M.integrate([-.9,.7]);
for(let i=0;i<=10;i++) {
  close(left[i][0],-right[i][0]);close(left[i][1],-right[i][1]);
}
close(right[10][0],1); close(right[10][1],-1);
assert.deepEqual(M.integrate([0,0]).at(-1),[0,0]);
assert.deepEqual(M.timing(50,25),{period:20,interval:500,remaining:25});
assert.deepEqual(M.timing(20,16),{period:50,interval:800,remaining:34});
assert.deepEqual(M.timing(50,50),{period:20,interval:1000,remaining:0});
console.log("第 14 章模型：1,400 份末五步记录与 28 组汇总、夹爪、分档、流匹配和执行节拍通过");
