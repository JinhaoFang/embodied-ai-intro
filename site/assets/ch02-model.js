// 与 experiments/ch02_minimal_principles.py 同一组几何、动力学和采样参数。
// 两杆坐标用厘米、角度用度供页面显示，单关节内部计算使用 SI 单位。
globalThis.ArmBasics = (() => {
  const rad = Math.PI / 180, L1 = 30, L2 = 25, clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
  const fk = (a, b) => {
    const elbow = [L1 * Math.cos(a * rad), L1 * Math.sin(a * rad)];
    return { elbow, hand: [elbow[0] + L2 * Math.cos((a + b) * rad), elbow[1] + L2 * Math.sin((a + b) * rad)] };
  };
  // 同一个目标可以有两个肘向。超出圆环时返回最近能达到的位置，保留真实目标。
  const ik = (x, y, branch = 1) => {
    const d = Math.hypot(x, y), r = clamp(d, L1 - L2, L1 + L2);
    const b = branch * Math.acos(clamp((r * r - L1 ** 2 - L2 ** 2) / (2 * L1 * L2), -1, 1));
    const a = Math.atan2(y, x) - Math.atan2(L2 * Math.sin(b), L1 + L2 * Math.cos(b));
    const count = Math.abs(d - r) > 1e-8 ? 0 : Math.abs(Math.sin(b)) < 1e-7 ? 1 : 2;
    return { count, d, r, a: a / rad, b: b / rad, ...fk(a / rad, b / rad) };
  };
  const base = ([x, y], a) => [x * Math.cos(a * rad) + (y + 65) * Math.sin(a * rad),
    -x * Math.sin(a * rad) + (y + 65) * Math.cos(a * rad)];
  function response({ kp = 5, damp = true, g = 0, comp = false, ki = 0, ramp = 0, end = 3 } = {}) {
    const B = .1, M = .5, kd = damp ? 2 * Math.sqrt(kp * M) - B : 0, dt = .0001, goal = Math.PI / 4;
    let theta = 0, omega = 0, integral = 0;
    const series = [{ t: 0, angle: 0, target: ramp ? 0 : 45, torque: (ramp ? 0 : goal * kp) + (comp ? g * .1 : 0) }];
    for (let i = 1; i <= Math.round(end / dt); i++) {
      const t = i * dt, u = ramp ? Math.min(1, t / ramp) : 1;
      const target = goal * u * u * (3 - 2 * u), speed = ramp ? goal * 6 * u * (1 - u) / ramp : 0;
      integral += (target - theta) * dt;
      const load = g * .1 * Math.cos(theta);
      const torque = kp * (target - theta) + ki * integral + kd * (speed - omega) + (comp ? load : 0);
      omega += (torque - load - B * omega) * dt / M;
      theta += omega * dt;
      if (i % 100 === 0) series.push({ t, angle: theta / rad, target: target / rad, torque });
    }
    return series;
  }
  function hold(weight, mu, normal, accel) {
    const required = weight * (1 + accel / 9.81), capacity = 2 * mu * normal;
    return { required, capacity, ok: required <= capacity + 1e-10 };
  }
  return { fk, ik, base, response, hold, rad };
})();
