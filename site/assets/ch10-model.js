// 与 experiments/ch10_arm_motion.py 同一模型。关节角用弧度，桌上距离用米。
(root => {
  const PI = Math.PI, rad = PI / 180, L1 = .30, L2 = .25, radius = .02;
  const cup = [.38, .16], rim = .06, start = [-30 * rad, 50 * rad], goal = [40 * rad, 45 * rad];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const length = path => path.slice(1).reduce((d, b, i) => d + dist(path[i], b), 0);

  function pose([a, b]) {
    const x = L1 * Math.cos(a), y = L1 * Math.sin(a);
    return [[0, 0], [x, y], [x + L2 * Math.cos(a + b), y + L2 * Math.sin(a + b)]];
  }
  function segment([x, y], [u, v]) {
    const dx = u - x, dy = v - y;
    const t = Math.max(0, Math.min(1, ((cup[0] - x) * dx + (cup[1] - y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x + t * dx - cup[0], y + t * dy - cup[1]);
  }
  function clearance(q) {
    const [base, elbow, tip] = pose(q);
    return Math.min(segment(base, elbow), segment(elbow, tip)) - rim - radius;
  }
  const collides = q => clearance(q) <= 0;

  // 仅用于两个给定的可达目标。关于肩到手尖的连线反射得另一解。
  function boxGoals(far = false) {
    const x = .38, y = far ? .31 : .26;
    const b = Math.acos((x * x + y * y - L1 * L1 - L2 * L2) / (2 * L1 * L2));
    const direction = Math.atan2(y, x);
    const a = direction - Math.atan2(L2 * Math.sin(b), L1 + L2 * Math.cos(b));
    return [[a, b], [2 * direction - a, -b]];
  }
  const carryingGap = q => Math.min(clearance(q), dist(pose(q)[2], cup) - 2 * rim);

  // 只有严格证明了整段净空才返回 null。另区分碰撞见证点与精度耗尽。
  function inspect(a, b) {
    if (collides(a)) return { hit: true, q: a };
    if (collides(b)) return { hit: true, q: b };
    function check(l, r) {
      const mid = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2], gap = clearance(mid);
      if (gap <= 0) return { hit: true, q: mid };
      const d1 = r[0] - l[0], d2 = r[1] - l[1];
      if (gap > (L1 * Math.abs(d1) + L2 * Math.abs(d1 + d2)) / 2 + 1e-12) return null;
      if (Math.max(Math.abs(d1), Math.abs(d2)) <= 1e-5) return { hit: false, q: mid };
      return check(l, mid) || check(mid, r);
    }
    return check(a, b);
  }
  // 回放沿原折线走到首次不能放行的边。细分定位只用于显示，绝不放行未决边。
  function trip(points) {
    const path = [points[0]], ends = [0];
    let stop = null;
    for (const b of points.slice(1)) {
      const a = path.at(-1);
      stop = inspect(a, b);
      if (stop?.hit) {
        let l = a, r = stop.q;
        for (let i = 0; i < 22; i++) {
          const mid = mix(l, r, .5), left = inspect(l, mid);
          if (left?.hit) r = left.q;
          else l = mid;
        }
        stop.q = r;
      }
      const q = stop ? stop.q : b;
      path.push(q);
      ends.push(ends.at(-1) + dist(a, q));
      if (stop) break;
    }
    function at(t) {
      const d = ends.at(-1) * t;
      for (let i = 1; i < ends.length; i++) {
        if (d < ends[i]) return mix(path[i - 1], path[i], (d - ends[i - 1]) / (ends[i] - ends[i - 1]));
      }
      return path.at(-1);
    }
    return { path, stop, at, distance: ends.at(-1) };
  }

  // MT19937，按 Python random.Random 的单个无符号 32 位整数种子初始化，
  // 每个 random() 由两个输出的高 27 位与高 26 位组成。
  function random(seed) {
    const s = new Uint32Array(624);
    s[0] = 19650218;
    const scramble = (x, k) => Math.imul(x ^ (x >>> 30), k);
    for (let i = 1; i < 624; i++) s[i] = scramble(s[i - 1], 1812433253) + i;
    let j = 1;
    for (let i = 0; i < 1247; i++) {
      const first = i < 624;
      s[j] = (s[j] ^ scramble(s[j - 1], first ? 1664525 : 1566083941)) + (first ? seed : -j);
      if (++j === 624) { s[0] = s[623]; j = 1; }
    }
    s[0] = 0x80000000;
    let index = 0;
    function next() {
      const i = index;
      index = (i + 1) % 624;
      const x = (s[i] & 0x80000000) | (s[index] & 0x7fffffff);
      let y = s[i] = s[(i + 397) % 624] ^ (x >>> 1) ^ (x & 1 ? 0x9908b0df : 0);
      y ^= y >>> 11;
      y ^= (y << 7) & 0x9d2c5680;
      y ^= (y << 15) & 0xefc60000;
      return y ^ (y >>> 18);
    }
    return () => ((next() >>> 5) * 67108864 + (next() >>> 6)) / 9007199254740992;
  }

  function rrt(seed, budget, trace = null) {
    const rand = random(seed), nodes = [{ q: start }], step = .5;
    for (let count = 1; count <= budget; count++) {
      const target = rand() < .2 ? goal : [-PI + 2 * PI * rand(), -PI + 2 * PI * rand()];
      let nearest, best = Infinity;
      for (const node of nodes) {
        const d = (node.q[0] - target[0]) ** 2 + (node.q[1] - target[1]) ** 2;
        if (d < best) { nearest = node; best = d; }
      }
      const a = nearest.q, d = dist(a, target);
      const q = mix(a, target, d > 1e-9 ? Math.min(1, step / d) : 0);
      const safe = !inspect(a, q);
      trace?.push({ target, a, q, safe });
      if (!safe) continue;
      const branch = { q, parent: nearest };
      nodes.push(branch);
      if (dist(q, goal) < step && !inspect(q, goal)) {
        const path = [goal];
        for (let n = branch; n; n = n.parent) path.push(n.q);
        return { count, path: path.reverse() };
      }
    }
    return { count: budget, path: null };
  }
  root.ArmMotion = { rad, radius, cup, rim, start, goal, mix, dist, length, pose, boxGoals, carryingGap, clearance, collides, inspect, trip, rrt, random };
})(globalThis);
