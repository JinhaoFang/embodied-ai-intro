// 第 11 章。共用第 10 章的正运动学和 Python 随机数序列。计算统一用米、秒、弧度。
(root => {
  const arm = root.ArmMotion;
  if (!arm) return;
  const { pose, rad, random } = arm, a = .30, b = .25, limit = 2, dt = .001, steps = 1990;
  const speeds = [.35, .549], lambdas = [0, .005, .01, .015, .02, .05, .08, .1, .2];

  // 平面力的方向从沿杆指向轴心转到竖直向下。d 为轴到握点的距离，单位米。
  function lever(d, angle) {
    const r = d * Math.sin(angle * rad);
    return { arm: r, torque: r * 10, arc: d * .1 };
  }

  function jac(q) {
    const [, [u, v], [x, y]] = pose(q);
    return [-y, v - y, x, x - u];
  }
  function gram([xx, xy, yx, yy], lambda = 0) {
    return [xx * xx + xy * xy + lambda ** 2, xx * yx + xy * yy, yx * yx + yy * yy + lambda ** 2];
  }
  function solve(j, vx, vy, lambda) {
    const [xx, xy, yx, yy] = j;
    if (lambda === 0) {
      const det = xx * yy - xy * yx;
      if (Math.abs(det) < 1e-9) return null;
      return [(yy * vx - xy * vy) / det, (xx * vy - yx * vx) / det];
    }
    // q' = Jᵀ (JJᵀ + λ²I)⁻¹ v
    const [x, z, y] = gram(j, lambda), det = x * y - z * z;
    const tx = (y * vx - z * vy) / det, ty = (x * vy - z * vx) / det;
    return [xx * tx + yx * ty, xy * tx + yy * ty];
  }
  function level(bend) {
    return [-Math.atan2(b * Math.sin(bend), a + b * Math.cos(bend)), bend];
  }

  // 向上时手尖在水平线上，只转肩就是一个解，在伸直处不要求唯一解。
  function demand(degrees, up = false) {
    const q = level(degrees * rad), points = pose(q), x = points[2][0];
    const need = up ? [.1 / x, 0] : solve(jac(q), .1, 0, 0);
    return { q, points, x, need, peak: need && Math.max(...need.map(Math.abs)) };
  }

  // 与 ch10_arm_motion.track 一致。每步保存实际位置和本步积分前的最大关节速度请求。
  function track(lambda) {
    const [from, to] = speeds;
    const q = level(Math.acos((from ** 2 - a ** 2 - b ** 2) / (2 * a * b)));
    const path = [{ x: from, y: 0, target: from, request: 0, error: 0 }];
    let peak = 0, first = null, clipped = 0;
    for (let n = 1; n <= steps; n++) {
      const target = from + .1 * n * dt;
      const last = path[n - 1];
      const w = solve(jac(q), .1 + 5 * (target - last.x), -5 * last.y, lambda);
      if (!w) throw new RangeError("此姿态无法直接求逆");
      const request = Math.max(...w.map(Math.abs));
      peak = Math.max(peak, request);
      if (request > limit) { first ??= n; clipped++; }
      for (let i = 0; i < 2; i++) q[i] += Math.max(-limit, Math.min(limit, w[i])) * dt;
      const [x, y] = pose(q)[2];
      path.push({ x, y, target, request, error: Math.hypot(target - x, y) });
    }
    return { path, peak, first, clipped, error: Math.hypot(path.at(-1).x - to, path.at(-1).y) };
  }

  function stiffness(fixed = false) {
    const [x, z, y] = gram(jac([-20 * rad, 90 * rad]));
    return fixed ? 1000 * x / (x * y - z * z) : 1000 / y;
  }
  function press(mm, k) {
    return Math.max(0, mm) * k / 1000;
  }

  // Python random.Random(10).gauss(0, .005) 一次取两项，第二项留给下次。
  function heights() {
    const rng = random(10), hits = [], total = 20000;
    for (let n = 0; n < total; n += 2) {
      const theta = rng() * 2 * Math.PI, r = Math.sqrt(-2 * Math.log(1 - rng()));
      for (const h of [Math.cos(theta) * r * .005, Math.sin(theta) * r * .005]) if (h > 0) hits.push(h);
    }
    hits.sort((x, y) => x - y);
    return { hits, total };
  }
  function contact(batch, k, cutoff = 30, all = false) {
    const { hits, total } = batch;
    const over = hits.reduce((n, h) => n + (h * k > cutoff), 0), denominator = all ? total : hits.length;
    return { over, denominator, fraction: over / denominator, medianOnContact: hits[hits.length >> 1] * k };
  }

  // 示意读数，仅用于区分“读回目标”“读实际角”“核对接触”。单位度。
  const drive = {
    target: [0, 5, 10, 15, 20, 25, 30],
    blocked: [0, 5, 10, 15, 20, 20, 20],
    slow: [0, 4, 8, 12, 16, 20, 24],
  };
  root.ArmControl = { limit, lambdas, dt, steps, drive, lever, demand, track, stiffness, press, heights, contact };
})(globalThis);
