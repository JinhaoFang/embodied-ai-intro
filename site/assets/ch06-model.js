// 只重算原始记录的子集，不预测没有试过的位置。
globalThis.PositionSweep = (() => {
  const A = { x: .50, y: 0, h: .20, w: .50 };
  const B = { x: .50, y: 0, h: .50, w: .90 };
  const passed = r => r.result === "SUCCESS";
  const stats = rows => {
    const k = rows.filter(passed).length;
    return { k, n: rows.length, p: rows.length ? k / rows.length : null };
  };
  // CSV 坐标保留到毫米。用整数比较，避免闭边界点因小数舍入被漏掉。
  const mm = v => Math.round(1000 * v);
  const contains = (box, r) => 2 * Math.abs(mm(r.x) - mm(box.x)) <= mm(box.h) &&
    2 * Math.abs(mm(r.y) - mm(box.y)) <= mm(box.w);
  function split(rows, box) {
    const inside = [], outside = [];
    for (const row of rows) (contains(box, row) ? inside : outside).push(row);
    return { inside, outside };
  }
  // Wilson 区间与 experiments/ch06_position_sweep.py 的 wilson 一致。
  function interval(k, n, z = 1.959964) {
    if (!n) return [0, 1];
    const p = k / n, z2 = z * z, q = 1 + z2 / n;
    const mid = (p + z2 / (2 * n)) / q;
    const span = z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n)) / q;
    return [Math.max(0, mid - span), Math.min(1, mid + span)];
  }
  function pairs(rows, later) {
    // 复跑表的 index 从 0 重新编号。对齐坐标后再谈一局的改变。
    return later.map(r => {
      const original = rows.filter(a => a.x === r.x && a.y === r.y && a.phase === "APPROACH_PICK");
      if (original.length !== 1) throw new Error("重测位置无法唯一匹配");
      return { early: original[0], late: r };
    });
  }
  return { A, B, stats, passed, contains, split, interval, pairs };
})();
