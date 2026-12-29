// RoboTwin ea8b211 的判分逻辑。以整数毫米输入，避免把十进制边界误判为圆内。
// 两爪参数是 [0,1] 内保存的请求，和 CSV 的同名列不做等同假设。
globalThis.CupEvidence = (() => {
  function judge(x, y, z, left, right) {
    const tests = [x * x + y * y < 35 * 35, Math.abs(z) < 15, left > .8, right > .8];
    return { tests, pass: tests.every(Boolean), distance: Math.hypot(x, y) };
  }
  function pair(records, i) {
    const row = records[i], next = records[i + 1];
    const adjacent = next && row.episode_index === next.episode_index && next.frame_index === row.frame_index + 1;
    return { state: row["state.right_gripper"], action: row["action.right_gripper"],
      after: adjacent ? next["state.right_gripper"] : null };
  }
  return { judge, pair, frames: [0, 60, 90, 130, 155, 178] };
})();
