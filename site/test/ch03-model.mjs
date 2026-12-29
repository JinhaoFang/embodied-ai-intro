import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import "../assets/ch03-model.js";
const m = globalThis.WorldSteps;
const py = `import runpy, json
p=runpy.run_path("experiments/ch03_sim_loop_minimal.py")
data=[]
for hz in (60,250,1000):
    for h in p["START_OFFSETS"]:
        ok,pts=p["fall"](1/hz,80+h,True)
        data.append([pts[-2][1], pts[-1][1], len(pts)-1, p["fall"](1/hz,80+h,False)[0],ok])
print(json.dumps([data,[p["steps_per_frame"](h,f,12) for h,f in [(100,30),(120,60),(250,25),(250,30)]],p["load_urdf"]("experiments/assets/two_link_arm.urdf")[2]]))`;
const [data, series, joints] = JSON.parse(execFileSync("python3", ["-I", "-c", py], { cwd: fileURLToPath(new URL("../../", import.meta.url)) }));
const totals = [];
for (const hz of [60, 250, 1000]) {
  let n = 0;
  for (let i = 0; i < 65; i++) {
    const row = m.crossing(hz, i);
    assert.deepEqual([row.before, row.z, row.step, row.hit, row.swept], data.shift());
    n += +row.hit;
  }
  totals.push(n);
}
assert.deepEqual(totals, [6,27,65]);
for (const [hz,fps] of [[100,30],[120,60],[250,25],[250,30]]) assert.deepEqual(Array.from({length:12},(_,i)=>m.clocks(hz,fps,i+1)),series.shift());
assert.deepEqual(joints.map(j=>j.xyz[0]),[0,.30,.25]);
assert.deepEqual(joints[1].limit,[-2.6,2.6]);
assert.ok(Math.abs(m.elbow(180,true).r - 15.4811779)<1e-6);
assert.equal(m.elbow(-180,false).r,5);
assert.ok(!m.clears(10,10,false)); assert.ok(m.clears(-9,10,false)); assert.ok(!m.clears(0,10,true));
assert.equal(m.check(true,false).first,null); assert.equal(m.check(false,false).first,6);
assert.equal(m.check(true,true).first,10);
console.log("第 3 章模型复核了 195 次穿板对照、4 组时钟、URDF 限位、判分与孔边界");
