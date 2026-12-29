import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import "../assets/ch02-model.js";

const { fk, ik, base, response, hold } = globalThis.ArmBasics;
const near = (x, y, eps = 1e-7) => assert.ok(Math.abs(x - y) <= eps, `${x} 和 ${y} 相差过大`);
near(fk(90, -90).hand[0], 25);
near(fk(90, -90).hand[1], 30);
near(ik(25, 30).a, 10.3889, .0001);
for (const d of [0, 2, 5, 7, 55, 56]) assert.equal(ik(0, d).count, d < 5 || d > 55 ? 0 : d === 5 || d === 55 ? 1 : 2);
for (let a = -165; a <= 165; a += 15) for (let b = -179; b <= 179; b += 23) {
  const p = fk(a, b), rev = ik(...p.hand, Math.sign(b));
  near(p.elbow[0], rev.elbow[0]); near(p.elbow[1], rev.elbow[1]);
}
near(base([20, 0], 90)[0], 65); near(base([20, 0], 90)[1], -20);
assert.ok(hold(2, .5, 2, 0).ok);
assert.ok(!hold(2, .5, 2, 1).ok);
assert.ok(!hold(2, .2, 2, 0).ok);

// 从 Python 原实现直接读采样点，不在工作区写入图或 CSV。
const py = `import runpy, json, math
p=runpy.run_path("experiments/ch02_minimal_principles.py")
out=[]
for kp in (5,20):
    kd=2*math.sqrt(.5*kp)-.1
    p['simulate'].__globals__['KP']=kp
    p['simulate_target'].__globals__['KD_CRIT']=kd
    for d,g,c,k,end in [(0,0,False,0,3),(kd,0,False,0,3),(kd,9.81,False,0,3),(kd,9.81,True,0,3),(kd,9.81,False,2,10)]:
        out.append([math.degrees(v) for _,v in p['simulate'](d,g,c,k,end)])
    for ramp in (False,True):
        out.append([[math.degrees(a),math.degrees(g),t] for _,a,g,t in p['simulate_target'](ramp)])
print(json.dumps(out))`;
const ref = JSON.parse(execFileSync("python3", ["-I", "-c", py], { cwd: fileURLToPath(new URL("../../", import.meta.url)) }));
let count = 0;
for (const kp of [5, 20]) {
  for (const cfg of [{damp:false}, {}, {g:9.81}, {g:9.81,comp:true}, {g:9.81,ki:2,end:10}, {ramp:0}, {ramp:1.5}]) {
    const values = response({kp, ...cfg}), rows = ref.shift();
    assert.equal(values.length, rows.length);
    rows.forEach((row, i) => {
      const r = values[i]; count++;
      if (typeof row === "number") near(r.angle, row);
      else [r.angle, r.target, r.torque].forEach((x, j) => near(x, row[j]));
    });
  }
}
console.log(`第 2 章模型与 Python 的 ${count} 个采样时刻一致，正逆解、坐标与摩擦检查通过`);
