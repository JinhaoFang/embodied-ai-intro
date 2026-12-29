// 对应 experiments/ch03_sim_loop_minimal.py。仅算是否发现穿越，不积分接触后的运动。
globalThis.WorldSteps = (() => {
  const low = 3 - .005 - .025, high = 3 + .005 + .025;
  function crossing(hz, offset) {
    let z = 80 + offset * .01, before = z, speed = 0, step = 0;
    const dt = 1 / hz;
    do {
      before = z; speed -= 9.81 * dt; z += speed * dt; step++;
    } while (z > high);
    return { before, z, step, hit: z >= low && z <= high, swept: z <= high && before >= low };
  }
  const clocks = (hz, fps, k) => Math.floor(hz * k / fps) - Math.floor(hz * (k - 1) / fps);
  function elbow(degrees, limited) {
    const requested = degrees * Math.PI / 180, angle = limited ? Math.max(-2.6, Math.min(2.6, requested)) : requested;
    const x = -25 * Math.sin(angle), y = 30 + 25 * Math.cos(angle);
    return { x, y, angle, clamped: angle !== requested, r: Math.hypot(x, y) };
  }
  // 与板的相交只看侧面，在圆环中沿法向通过则只看截面的径向距离。
  const clears = (x, radius, hull) => !hull && Math.abs(x) + radius < 20;
  const check = (atEnd, stable) => {
    const steps = Array.from({ length: 10 }, (_, i) => i === 5 || (stable && i > 5));
    const first = atEnd ? (steps[9] ? 10 : null) : steps.indexOf(true) + 1;
    return { steps, first };
  };
  return { low, high, crossing, clocks, elbow, clears, check };
})();
