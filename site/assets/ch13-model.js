// 网格规则与 experiments/ch13_rewards.py 相同。动作串来自 Python 实验，不在网页上重新训练。
(root => {
  const delta = { U: [0, 1], D: [0, -1], L: [-1, 0], R: [1, 0], P: [0, 0] };
  const blocked = (x, y) => x < 0 || x > 8 || y < 0 || y > 6 || (x === 4 && y < 5);
  const near = (x, y) => x + y >= 13; // 杯在右上角 (8, 6)，横纵距离之和为 14 - x - y。
  function replay(row) {
    const frames = [{ x: 0, y: 0, steps: 0, score: 0, reward: 0, hover: 0, done: false }];
    for (const action of row.actions) {
      const prev = frames.at(-1);
      const [dx, dy] = delta[action];
      const hit = blocked(prev.x + dx, prev.y + dy);
      const x = hit ? prev.x : prev.x + dx, y = hit ? prev.y : prev.y + dy;
      const done = action === "P" && x === 8 && y === 6;
      const nearby = !done && near(x, y);
      let reward = done ? 10 : 0;
      if (row.reward === "靠近给分" && nearby) reward++;
      if (row.reward === "势函数塑形") reward += (done ? 0 : .95 * (x + y)) - (prev.x + prev.y);
      frames.push({ x, y, done, hit, action, reward, steps: frames.length,
        score: prev.score + reward, hover: prev.hover + Number(nearby) });
    }
    return frames;
  }

  // 比较从杯子格立刻拿或先等几步再拿。达到剩余 46 步时，只计窗口内的分数。
  function delay(gamma, bonus, steps) {
    const waiting = Array.from({ length: steps }, (_, i) => bonus * gamma ** i);
    const take = steps < 46 ? 10 * gamma ** steps : 0;
    const total = waiting.reduce((a, b) => a + b, take);
    return { waiting, take, total, better: Math.abs(total - 10) < 1e-9 ? 0 : Math.sign(total - 10) };
  }

  // 从零开始反复使用三条固定样本。正序更新模拟真实走法，倒序更新只能重用已经收集的样本。
  function updateQ(q, index) {
    const goal = index === 2 ? 10 : .95 * q[index + 1];
    const values = q.slice();
    values[index] += .5 * (goal - q[index]);
    return { values, goal, old: q[index] };
  }

  // Isaac Lab ae37b02 的默认贡献 = 原始值 × 权重 × 环境步长。跟踪权重为 0 时，
  // RewardManager.compute 会跳过带 success_threshold 的 object_goal_distance 调用。
  // 假设 x、y 与目标相同，只改变方块参考点的世界高度 z（cm）。这里只计算举起奖励这一项。
  function lift(heights, tracking = true) {
    let ever = false;
    return heights.map(z => {
      const lifted = z > 4, distance = Math.abs(z - 30);
      ever ||= lifted && distance < 5;
      return { z, distance, lifted, reward: lifted ? 15 * .02 : 0,
        ever, reported: tracking && ever, dropped: z < -5 };
    });
  }
  root.RewardLab = { blocked, near, replay, delay, updateQ, lift };
})(globalThis);
