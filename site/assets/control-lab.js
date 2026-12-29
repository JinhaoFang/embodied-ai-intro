// Inline companions to figures 11.4 and 15.2. The printed figures stand alone.
(() => {
  function mount(id, title, content, setup) {
    const figure = document.querySelector('figure#' + id);
    if (!figure || figure.nextElementSibling?.classList.contains('control-lab')) return;
    const lab = document.createElement('section');
    lab.className = 'control-lab';
    lab.setAttribute('aria-label', title);
    lab.innerHTML = `<div class="cl-head"><b>${title}</b><button type="button">重置</button></div>${content}`;
    const update = setup(lab);
    lab.addEventListener('input', update);
    lab.querySelector('button').onclick = () => {
      for (const el of lab.querySelectorAll('input')) el.value = el.defaultValue;
      for (const el of lab.querySelectorAll('select')) el.selectedIndex = 0;
      update();
    };
    update();
    figure.after(lab);
  }

  // ch10_arm_motion.py normal_stiffness at (-20°, 90°), both joint springs 1000 N·m/rad.
  function stiffnesses() {
    const a = -20 * Math.PI / 180, b = a + Math.PI / 2;
    const x2 = -0.25 * Math.sin(b), x1 = x2 - 0.30 * Math.sin(a);
    const y2 = 0.25 * Math.cos(b), y1 = y2 + 0.30 * Math.cos(a);
    const xx = x1 ** 2 + x2 ** 2, yy = y1 ** 2 + y2 ** 2, xy = x1 * y1 + x2 * y2;
    return [1000 / yy, 1000 * xx / (xx * yy - xy ** 2)];
  }

  mount('fig-11-4', '锁住横向位移会增大接触力', `
    <div class="cl-settings">
      <label>目标低于桌面 <span class="cl-value"></span>
        <input type="range" name="depth" aria-label="目标低于桌面的距离" min="0" max="15" step="0.1" value="5">
      </label>
      <label>直接设定法向刚度 <span class="cl-value"></span>
        <input type="range" name="stiffness" aria-label="直接设定法向刚度" min="200" max="10000" step="100" value="2000">
      </label>
    </div>
    <div class="cl-key">接触力（N） · 虚线为 30 N 比较阈值</div>
    <div class="cl-results" role="status" aria-atomic="true"></div>
    <div class="cl-note">计算 · 两连杆静态近似。手停在桌面，力等于法向刚度乘目标误差（米）。后两行沿用本节姿态和关节刚度，仅改变横向约束。这里固定一次误差，图 11.4 的 5 mm 是随机误差的标准差。</div>
  `, lab => {
    const [depth, stiffness] = lab.querySelectorAll('input');
    const [free, fixed] = stiffnesses();
    return () => {
      const mm = depth.valueAsNumber, k = stiffness.valueAsNumber;
      show(depth, mm.toFixed(1) + ' mm');
      show(stiffness, k + ' N/m');
      // All bars span the same 0–200 N range, including at maximum displacement.
      lab.querySelector('.cl-results').innerHTML = [
        ['直接设定', k], ['横向自由', free], ['导轨锁定', fixed]
      ].map(([name, value]) => {
        const force = value * mm / 1000;
        const state = force > 30 ? '超限' : force === 30 ? '达到阈值' : '未超限';
        return `<div class="cl-force" data-over="${force > 30}">
          <div class="cl-pair"><b>${name}</b><span>${state}　${force.toFixed(2)} N</span></div>
          <div class="cl-meter" aria-hidden="true"><i style="width:${force / 2}%"></i></div>
          <div class="cl-pair"><span>${Math.round(value).toLocaleString('en-US')} N/m</span>
            <span>达到 30 N 需 ${(30000 / value).toFixed(2)} mm</span></div>
        </div>`;
      }).join('');
    };
  });

  function show(input, value) {
    input.previousElementSibling.textContent = value;
    input.setAttribute('aria-valuetext', value);
  }

  // Same history, cutoff and strict 5% window as experiments/ch15_delay.py.
  function response(g, d) {
    const values = [1];
    for (let n = 0; n < 200; n++) {
      const next = values[n] - g * (values[n - d] ?? 1);
      values.push(next);
      if (Math.abs(next) > 1e6) break;
    }
    const first = values.findLastIndex(v => Math.abs(v) >= 0.05) + 1;
    return { values, settled: first <= values.length - 5 ? first : null };
  }

  function plot(svg, values, steps) {
    const outside = values.findIndex(v => Math.abs(v) > 1.25);
    const last = outside === -1 ? steps : Math.min(steps, outside);
    const x = i => 100 * i / last;
    const y = e => 50 - 40 * e;
    // Stop at the first crossing. Never connect points across an off-scale excursion.
    const samples = values.slice(0, last + 1);
    const points = samples.map((v, i) => `${x(i)},${y(v)}`);
    const markers = last <= 40 ? samples.map((v, i) =>
      `<path d="M${x(i)} ${y(v)}h0.001" vector-effect="non-scaling-stroke"/>`).join('') : '';
    svg.innerHTML = `<rect width="100" y="48" height="4" fill="var(--rule)" />
      <path d="M0 10H100 M0 90H100" stroke="var(--rule)" vector-effect="non-scaling-stroke"/>
      <path d="M0 50H100" stroke="var(--ink-3)" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
      <polyline points="${points.join(' ')}" fill="none" stroke="var(--accent-ink)" stroke-width="2"
        stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      <g stroke="var(--accent-ink)" stroke-width="4" stroke-linecap="round">${markers}</g>`;
    svg.nextElementSibling.textContent = last + ' 步';
    return last === outside ? `第 ${last} 步超出纵轴 ±1.25，曲线在此截断。` : '';
  }

  mount('fig-15-2', '周期越短，8 ms 占的步数越多', `
    <div class="cl-settings">
      <div class="cl-pair">
        <label>延迟 <select name="delay"><option>8</option><option>0</option></select> ms</label>
        <label>周期 <select name="period"><option>2</option><option>1</option><option>4</option><option>8</option></select> ms</label>
      </div>
      <label>每步增益 g <span class="cl-value"></span>
        <input type="range" name="gain" aria-label="每步增益" min="0" max="2" step="0.005" value="0.11">
      </label>
    </div>
    <div class="cl-pair cl-key"><span>偏差 e · 灰带 ±0.05</span>
      <label>显示 <select name="steps"><option>40</option><option>200</option></select> 步</label>
    </div>
    <div class="cl-chart" aria-hidden="true">
      <span>1</span><span>0</span><span>−1</span>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"></svg><span></span><span>0</span>
    </div>
    <div class="cl-results" role="status" aria-atomic="true"></div>
    <div class="cl-note">计算 · 一维线性递推，初始及更早的偏差均为 1。修正要求 |e| &lt; 0.05 并保持到第 200 步，至少 5 个样本。改变显示步数不影响判定。未模拟惯性、饱和与噪声。</div>
  `, lab => {
    const [delay, period, steps] = lab.querySelectorAll('select');
    const gain = lab.querySelector('input');
    return () => {
      const g = gain.valueAsNumber, d = delay.value / period.value;
      show(gain, g.toFixed(3));
      const { values, settled } = response(g, d);
      const bound = d === 1 ? 1 : 2 * Math.sin(Math.PI / (4 * d + 2));
      const stable = g > 0 && g < bound;
      const result = stable
        ? (settled === null ? '200 步窗口不足' : `修正用时 ${settled} 步 · ${settled * period.value} ms`)
        : (g === 0 ? '没有修正' : g === bound ? '临界振荡' : '振荡发散');
      const clipped = plot(lab.querySelector('svg'), values, Number(steps.value));
      const stop = Math.abs(values.at(-1)) > 1e6 ? `第 ${values.length - 1} 步 |e| 超过 10⁶，计算停止。` : '';
      lab.querySelector('.cl-results').innerHTML = `
        <div class="cl-pair"><b>延迟 ${d} 步 · ${stable ? '渐近稳定' : '非渐近稳定'}</b><b>${result}</b></div>
        <div>稳定要求增益大于 0 且小于上界（${d > 1 ? '约 ' + bound.toFixed(4) : bound}）。${clipped}${stop}</div>`;
    };
  });
})();
