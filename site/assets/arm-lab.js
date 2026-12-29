// 图 2.6 的交互补充。长度用米，关节角用度，θ2 相对于上臂。
(() => {
  const L1 = .30, L2 = .25, rad = Math.PI / 180;
  const near = L1 - L2, far = L1 + L2;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

  function pose([a, b]) {
    const elbow = [L1 * Math.cos(a * rad), L1 * Math.sin(a * rad)];
    const hand = [elbow[0] + L2 * Math.cos((a + b) * rad),
                  elbow[1] + L2 * Math.sin((a + b) * rad)];
    return [[0, 0], elbow, hand];
  }

  // cos θ2 由余弦定理给出。边界处两支重合，±180° 表示同一肘角。
  function inverse([x, y]) {
    const r = Math.hypot(x, y);
    if (r < near - 1e-12 || r > far + 1e-12) return [];
    const cos = (r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2);
    const angle = Math.acos(clamp(cos, -1, 1));
    const solutions = Math.abs(Math.sin(angle)) < 1e-7 ? [Math.round(angle / Math.PI) * Math.PI] : [angle, -angle];
    return solutions.map(b => {
      const a = Math.atan2(y, x) - Math.atan2(L2 * Math.sin(b), L1 + L2 * Math.cos(b));
      return [Math.atan2(Math.sin(a), Math.cos(a)) / rad, b / rad];
    });
  }

  const scale = 240;
  const xy = ([x, y]) => [x * scale, -y * scale];
  const number = (v, decimals) => (Math.abs(v) < .5 * 10 ** -decimals ? 0 : v).toFixed(decimals).replace('-', '−');
  const degrees = v => number(v, 1) + '°';
  const meters = v => number(v, 3) + ' m';

  function mount(figure) {
    const title = '同一个手的位置，肘可以朝两边弯';
    const presets = [['图中位置', pose([30, 45])[2]], ['折叠', [.05, 0]], ['伸直', [.55, 0]], ['够不到', [.6, 0]]];
    const limit = .6;
    const names = ['目标 x', '目标 y'];
    const root = document.createElement('div');
    root.className = 'arm-lab';
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', title);
    root.innerHTML = `
      <div class="al-heading"><span>动手试</span>${title}</div>
      <div class="al-note">在图上拖动目标，或用滑杆调整坐标。试试把目标移到圆环内外。</div>
      <div class="al-panes">
        <div>
          <div class="al-label">工作空间 <span>环带内可达</span></div>
          <svg class="al-world" viewBox="-160 -160 320 320" aria-hidden="true">
            <circle r="${far * scale}" fill="var(--paper-2)" stroke="var(--rule-2)" stroke-dasharray="4 4"/>
            <circle r="${near * scale}" fill="var(--sheet)" stroke="var(--rule-2)"/>
            <path d="M-144 0H144 M0 -144V144" stroke="var(--rule-2)"/>
            <text x="146" y="-7">x</text><text x="8" y="-143">y</text>
            <g class="al-links"></g>
            <circle r="6" fill="var(--ink)" stroke="var(--sheet)" stroke-width="2"/>
            <g class="al-target"></g>
          </svg>
        </div>
        <div class="al-panel">
          <div class="al-ranges">${names.map(name => `<label>${name}
            <input type="range" min="${-limit}" max="${limit}" step="0.001" aria-label="${name}">
            <span></span></label>`).join('')}</div>
          <div class="al-buttons">${presets.map(([name]) => `<button type="button">${name}</button>`).join('')}</div>
          <div class="al-read" role="status" aria-atomic="true"></div>
        </div>
      </div>
      <div class="al-note al-foot">计算 · 不限制关节转角。两节连杆长 0.30 m 和 0.25 m，手尖离基座最近 0.05 m，最远 0.55 m。</div>`;
    const find = selector => root.querySelector(selector);
    const ranges = [...root.querySelectorAll('input')];
    let state = presets[0][1];

    function render(values) {
      state = values;
      const solutions = inverse(values);
      const hand = values;
      root.classList.toggle('al-hit', !solutions.length);
      ranges.forEach((input, i) => {
        input.value = values[i];
        input.nextElementSibling.textContent = meters(values[i]);
        input.setAttribute('aria-valuetext', input.nextElementSibling.textContent);
      });
      find('.al-links').innerHTML = solutions.map((q, i) => {
        const points = pose(q).map(xy);
        return `<g class="${i ? 'al-other' : 'al-first'}" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="${points.join(' ')}" stroke-width="${i ? 3 : 4}" stroke-dasharray="${i ? '6 6' : 'none'}"/>
          <circle cx="${points[1][0]}" cy="${points[1][1]}" r="5" fill="var(--sheet)" stroke-width="3"/>
        </g>`;
      }).join('');
      const marker = `<circle r="8" fill="var(--sheet)" stroke="var(--accent)" stroke-width="3"/>
        <circle r="3" fill="var(--accent)"/>`;
      find('.al-target').innerHTML = `<g transform="translate(${xy(hand)})">${solutions.length ? marker :
        '<path d="M-6 -6L6 6M6 -6L-6 6" stroke="var(--accent)" stroke-width="3"/>'}</g>`;
      const r = Math.hypot(...values);
      const message = ['无解 · ' + (r < near ? '太近' : '太远'), '两解重合', '两组逆解'][solutions.length];
      find('.al-read').innerHTML = `<b>${message}</b><span>距基座 ${meters(r)}</span>
        <div>${solutions.map(([a, b], i) => `<div class="al-row"><i></i>${i ? '虚线' : '实线'}　θ₁ ${degrees(a)}　θ₂ ${degrees(b)}</div>`).join('')}</div>`;
    }

    ranges.forEach((input, i) => input.addEventListener('input', () => {
      const values = [...state];
      values[i] = input.valueAsNumber;
      render(values);
    }));
    root.querySelectorAll('button').forEach((button, i) => {
      button.addEventListener('click', () => render(presets[i][1]));
    });

    function drag(svg, update) {
      const move = event => {
        const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
        update(point.x, -point.y);
      };
      svg.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0) return;
        svg.setPointerCapture(event.pointerId);
        move(event);
      });
      svg.addEventListener('pointermove', event => {
        if (svg.hasPointerCapture(event.pointerId)) move(event);
      });
    }
    drag(find('.al-world'), (x, y) => {
      render([x, y].map(v => clamp(Math.round(v / scale * 1000) / 1000, -.6, .6)));
    });
    render(state);
    figure.after(root);
  }

  const figure = document.getElementById('fig-2-6');
  if (figure && !figure.nextElementSibling?.classList.contains('arm-lab')) mount(figure);
})();
