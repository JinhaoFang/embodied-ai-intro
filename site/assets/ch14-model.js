// 夹爪换算与解码对照 OpenVLA c8f03f4；量化沿用 experiments/ch14_action_tokens.py。
// 两种走法的解析速度场与时间换算只作教学计算，不运行 VLA。
(root => {
  function grip(raw, invert = true) {
    const scaled = raw * 2 - 1, sign = Math.sign(scaled);
    const command = (invert ? -sign : sign) || 0;
    return { scaled, sign, command };
  }

  // index 为从 0 开始的中心索引。档边界向右取，最大端点落在最后一档。
  function quantize(target, n, center = 0) {
    const lo = center - 20, width = 40 / n;
    const index = Math.min(n - 1, Math.max(0, Math.floor((target - lo) / width)));
    const decoded = lo + (index + .5) * width;
    return { index, decoded, width, error: Math.abs(target - decoded), clipped: target < lo || target > lo + 40 };
  }

  // 先算哪个中心，再按动作统计表的分位数反归一化。仅适用于开启换算的分量。
  function decode(bin, low, high) {
    const index = Math.min(254, Math.max(0, bin - 1));
    return low + (index + .5) / 255 * (high - low);
  }

  // A 取 (1,-1)、(-1,1)，任选时等概率。t=1 是噪声端，t=0 是示范端。
  // x_t = t ε + (1-t) A。给定 x_t 后，E[ε-A | x_t] = (x_t - E[A | x_t])/t。
  // 两个等协方差高斯的后验均值沿 (1,-1)，系数为 tanh(对数似然比/2)。
  function integrate(noise, direction = 0, count = 10) {
    const frames = [noise.slice()];
    for (let k = 0; k < count; k++) {
      const t = (count - k) / count, [x,y] = frames[k];
      const mean = direction || Math.tanh((1-t)*(x-y)/(t*t));
      frames.push([x - (x-mean)/(count-k), y - (y+mean)/(count-k)]);
    }
    return frames;
  }

  // 仅用名义频率。相机曝光、网络推理、排队与控制响应均不在换算内。
  function timing(rate, prefix) {
    return { period: 1000/rate, interval: prefix*1000/rate, remaining: 50-prefix };
  }

  const errors = row => [row.e36, row.e37, row.e38, row.e39, row.e40];
  function judge(row, tolerance) {
    const tail = errors(row);
    return { tail, last: tail[4] <= tolerance, held: tail.every(x => x <= tolerance) };
  }
  root.ActionLab = { grip, quantize, decode, integrate, timing, judge };
})(globalThis);
