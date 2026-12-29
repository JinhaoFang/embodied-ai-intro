// 轨迹由 Python 计算。这里仅配对抽样帧、判定应显示的事件与分母，不再次模拟行动。
globalThis.Courier = (() => {
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const labels = ["完整系统", "直接读真值", "只看最新一眼", "不遗忘旧信息", "抓前抓后都不查", "只走直线",
    "段内不重搜", "不看实际车位", "只关抓前检查", "只关抓后重试", "执行准确有反馈", "执行准确无反馈"];
  const outcomes = ["成功", "碰撞", "超时", "空手回来", "放偏"];
  const cases = ["静态", "移椅", "移杯"];
  const code = (before, after) => before ? (after ? 0 : 9) : (after ? 8 : 4);
  const aim = r => ({
    reach: dist(r.x, r.y, r.cx, r.cy) / 10, guessed: dist(r.x, r.y, r.ex, r.ey) / 10,
    miss: dist(r.ex, r.ey, r.cx, r.cy) / 10
  });
  function indexRows(rows) {
    const runs = Array.from({ length: 3 * labels.length }, () => []);
    for (const row of rows) runs[row.run].push(row);
    return runs.map(run => {
      const grasps = [], last = run.at(-1);
      run.forEach((r, i) => {
        if (r.phase === 1 && run[i - 1]?.phase !== 1) grasps.push(r);
      });
      return { frames: run, last, grasps };
    });
  }
  function sample({ frames }, step) {
    let i = 0;
    while (i + 1 < frames.length && frames[i + 1].step <= step) i++;
    const row = frames[i], next = frames[i + 1] || row;
    const frac = Math.max(0, Math.min(1, (step - row.step) / (next.step - row.step || 1)));
    const x = row.x + frac * (next.x - row.x), y = row.y + frac * (next.y - row.y);
    // 仅在两个相邻样本都拿着杯子时让它跟车插值。移杯和抓起是离散事件。
    const holding = r => r.x === r.cx && r.y === r.cy;
    const carry = holding(row) && holding(next);
    return { ...row, i, x, y, cx: carry ? x : row.cx, cy: carry ? y : row.cy };
  }
  function exposure(rows, event) {
    // 两组在同一种子下实际发生了相同事件。保留整批和每类实际事件两个口径。
    const picked = rows.filter(r => event === -1 || (r.base_event === event && r.old_event === event));
    const sum = field => picked.reduce((n, r) => n + r[field], 0);
    return { n: picked.length, base: sum("base_success"), old: sum("old_success") };
  }
  return { labels, cases, outcomes, indexRows, code, sample, aim, exposure };
})();
