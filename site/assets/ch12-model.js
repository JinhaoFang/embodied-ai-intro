// 12.3–12.5 用 Python 导出的逐点标签、起点和执行误差复算。
// 12.6 只推演 LeRobot 0.7.1 的队列，不在浏览器运行扩散网络。
(root => {
  const STEP = .25, END = 80, BRANCH = 2.5, H = .6;
  const GOAL = [10, 0], RADIUS = .4;
  const unit = (x, y) => { const d = Math.hypot(x, y) || 1; return [x / d, y / d]; };
  function closest([x, y], data) {
    let best, distance = Infinity;
    for (const row of data) {
      const d = (row.x - x) ** 2 + (row.y - y) ** 2;
      if (d < distance) { distance = d; best = row; }
    }
    return best;
  }
  function average([x, y], data) {
    let u = 0, v = 0;
    for (const r of data) {
      const w = Math.exp(-((r.x - x) ** 2 + (r.y - y) ** 2) / (2 * H * H));
      u += w * r.ux; v += w * r.uy;
    }
    return unit(u, v);
  }
  function train(labels) {
    const get = agent => labels.filter(p => p.agent === agent);
    const base = get("base"), expert = get("expert"), learner = get("learner");
    const replaced = learner.map((p, i) => p.x > GOAL[0] ? expert[i] : p);
    return { base, expert: [...base, ...expert], learner: [...base, ...learner], replace: [...base, ...replaced],
      up: base.filter(r => r.side === 1), down: base.filter(r => r.side === -1) };
  }
  // step=0 存起点，后面是各次位移误差。第 j 步后的位置记在 path[j]。
  function simulate(errors, policy) {
    const path = [[errors[0].dx, errors[0].dy]], commands = [];
    let code = 0;
    for (let i = 0; i < END; i++) {
      const p = path[i], [ux, uy] = policy(p, i);
      commands.push([ux, uy]);
      const x = p[0] + STEP * ux + errors[i + 1].dx, y = p[1] + STEP * uy + errors[i + 1].dy;
      path.push([x, y]);
      if (Math.hypot(x - 5, y) < 1) { code = 2; break; }
      if (Math.hypot(x - GOAL[0], y) <= RADIUS) { code = 1; break; }
    }
    return { path, commands, code };
  }
  function play(trained, errors, name = "base", step = 0, manual = null) {
    const data = manual ? [...trained.base, manual] : trained[name];
    return simulate(errors, (p, i) => {
      const { ux, uy } = closest(p, i < step ? trained.base : data);
      return [ux, uy];
    });
  }
  function fork(trained, errors, rule) {
    let step = -1;
    const result = simulate(errors, (p, i) => {
      if (step < 0 && p[0] >= BRANCH) step = i;
      if (step >= 0 && rule === "nearest") {
        const row = closest(p, trained.base);
        return [row.ux, row.uy];
      }
      const data = step < 0 || rule === "all" ? trained.base : trained[rule];
      return average(p, data);
    });
    return { ...result, step };
  }
  function summary(group, key, restart) {
    const rows = restart ? group.filter(r => r.restart_step >= 0) : group;
    const field = restart ? "restart_" + key : key;
    return { success: rows.filter(r => r[field] === 1).length, total: rows.length };
  }
  // 窗口相对上一拍起算，n_obs_steps = 2。第 n 步前的画面编号也为 n。
  function schedule(prefix, frame, persistent) {
    if (!Number.isInteger(prefix) || prefix < 1 || prefix > 15 || !Number.isInteger(frame) || frame < 1) {
      throw RangeError("执行前缀须为 1 至 15，画面编号从 1 开始");
    }
    const next = 1 + Math.ceil((frame - 1) / prefix) * prefix;
    const seen = persistent || next - frame < 2;
    return { next, previous: next - 1, seen, wait: next - frame };
  }
  root.ImitationLab = { unit, closest, average, train, play, fork, summary, schedule, GOAL, RADIUS, END };
})(globalThis);
