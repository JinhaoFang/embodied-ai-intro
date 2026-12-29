import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import fs from "node:fs";
import "../assets/ch06-model.js";
import "../assets/ch20-model.js";

const M=globalThis.Dispatch;
const file=name=>fileURLToPath(new URL("../../experiments/"+name,import.meta.url));
const read=group=>fs.readFileSync(file("data/ch06/"+group+".csv"),"utf8")
  .trim().split(/\r?\n/).slice(1).map(s=>{const [,x,y,result]=s.split(",",4);return {x:+x,y:+y,result};});
for(const price of [1,2,6,7,10]){
  const reference=JSON.parse(execFileSync("python3",["-IB",file("ch20_dispatch.py"),"--json","--price",String(price)],{encoding:"utf8"}));
  for(const group of ["A","B"]){
    const rows=read(group);
    const stats=[0,1,2].map(i=>M.count(M.decide(rows,i),price));
    assert.deepEqual(stats,reference[group].stats);
    assert.equal(rows.length,50);
  }
  assert.deepEqual(reference.A.changed,[]);
  assert.deepEqual(reference.B.changed,[["45","25"]]);
  const [full,common,near]=reference.B.stats;
  assert.deepEqual([full.ok,common.ok,near.ok],[22,10,5]);
  assert.deepEqual([full.fail,common.fail,near.fail],[28,1,0]);
  assert.deepEqual([full.skip,common.skip,near.skip],[0,39,45]);
}
const boundary=[.399,.400,.499,.500,.600,.601].map(x=>({x,y:-.25,result:"SUCCESS"}));
assert.equal(M.count(M.decide(boundary,1),1).ok,4);
assert.equal(M.count(M.decide(boundary,2),1).ok,2);
console.log("新版第 20 章核对两批记录、三个范围、五档代价、边界和重测位置");
