// 来源为 docs/experiments/ch05-pick-place-runs.md，位置换成毫米。
// 没有截图的时刻不作插值。未进入的判分关保留空值。
globalThis.PickPlaceEvidence = (() => {
  const frames = [
    { step: 0,   y: 0,   z: 25,  phase: "记下坐标" },
    { step: 201, y: 0,   z: 25,  phase: "开始下降" },
    { step: 257, y: 0,   z: 25,  phase: "开始合爪" },
    { step: 333, y: -1,  z: 309, phase: "抬手结束" },
    { step: 461, y: 346, z: 25,  phase: "开始张爪" },
    { step: 577, y: 346, z: 25,  phase: "判定放稳" }
  ];
  const trials = [
    { name: "原位", done: 547, high: 310, stable: 577 },
    { name: "挪 2 cm", done: 595, high: 310, stable: 625 },
    { name: "挪 4 cm", done: null, high: null, stable: null },
    { name: "挪 8 cm", done: 555, high: 25, stable: null },
    { name: "目标悬空", done: 602, high: 484, stable: null },
    { name: "只收紧判分", done: 547, high: 310, stable: null }
  ];
  function gates({ done, high, stable }) {
    if (done === null) return [false, null, null];
    if (high < 25 + 50) return [true, false, null];
    return [true, true, stable !== null];
  }
  // 教学记录。静止条件始终满足，只允许一圈线速度超限。
  function settling(slip) {
    let streak = 0, passed = null;
    const samples = Array.from({ length: 60 }, (_, k) => {
      const t = k + 1, speed = t === slip ? .06 : .01;
      if (passed !== null) return { t, speed, streak: null };
      streak = speed <= .05 ? streak + 1 : 0;
      if (streak === 30) passed = t;
      return { t, speed, streak };
    });
    return { samples, passed };
  }
  // 仅示范版本引用。0 表示移动前的左侧，1 表示移动后的右侧。
  function pipeline(stale) {
    let side = 1;
    return stale.map(old => (side = old ? 0 : side));
  }
  return { frames, trials, gates, settling, pipeline };
})();
