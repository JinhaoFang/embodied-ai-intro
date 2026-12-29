// 第 15 章。匀速记录为教学设定。延迟模型逐步复算 ch15_delay.py，判分比较只读同种子的两份 CSV。
(root => {
  const duration = 6;
  function trip(seconds, mode, wheelFeedback) {
    // 起点和角度对齐，无转弯。slow 表示轮速跟不上，slip 表示轮子空转，ok 两者都正常。
    const t = Math.max(0, Math.min(duration, seconds)), command = .5 * t;
    const wheel = mode === "slow" ? 2.5 * (t/duration) : command;
    const actual = mode === "slip" ? 2.5 * (t/duration) : wheel;
    return { command, wheel, actual, estimated: wheelFeedback ? wheel : command };
  }

  const bound = delay => delay === 1 ? 1 : 2 * Math.sin(Math.PI / (4 * delay + 2));
  function response(gain, delay) {
    const values = [1], edge = bound(delay);
    for (let i = 0; i < 200; i++) {
      const next = values[i] - gain * (values[i - delay] ?? 1);
      values.push(next);
      if (Math.abs(next) > 1e6) break;
    }
    const first = values.findLastIndex(e => Math.abs(e) >= .05) + 1;
    const settled = first <= values.length - 5 ? first : null;
    return { values, edge, settled, stable: gain > 0 && gain < edge };
  }
  function compare(last, five, bins, tolerance) {
    const find = rows => rows.find(row => row.bins === bins && row.tolerance_mm === tolerance);
    const a = find(last), b = find(five);
    if (!a || !b || a.episodes !== b.episodes || a.median_final_error_mm !== b.median_final_error_mm ||
      a.bin_width_mm !== b.bin_width_mm || b.success > a.success || a.success > a.episodes || b.success < 0)
      throw new Error("两份判分汇总不匹配");
    return { last: a.success, five: b.success, total: a.episodes, lost: a.success - b.success };
  }
  root.DeliveryModel = { duration, trip, bound, response, compare };
})(globalThis);
