/*
第 9 章的玩具屋：experiments/ch09_task_planning.py 的浏览器版，规则、代价和搜索次序都与它一致，由 site/test/ch09-model.mjs 对照检查。
状态 { robot, hold, toys, lid, blocked }：robot 是 home、p0…、box；toys[i] 是位置名、hand 或 inbox；blocked 是已知被挡的位置。
动作 [名字, 参数]：goto、pick、put、open、drop、clear。clear 代价 3，其余 1。只放规则，不碰页面。
*/
(root => {
  const SLIP = .15, CAP = 60, CLEAR = 3;
  const initial = (n, held = null) => ({ robot: "home", hold: held, toys: Array.from({ length: n }, (_, i) => (i === held ? "hand" : `p${i}`)), lid: "closed", blocked: [] });
  const key = s => `${s.robot}|${s.hold}|${s.toys}|${s.lid}|${s.blocked}`;
  const goal = (s, only) => s.toys.every((t, i) => t === "inbox" || (only && !only.includes(i)));

  function actions(s, canClear = true) {
    const out = [], n = s.toys.length;
    for (const L of ["home", ...Array.from({ length: n }, (_, i) => `p${i}`), "box"]) if (L !== s.robot && !s.blocked.includes(L)) out.push(["goto", L]);
    if (s.hold === null) {
      s.toys.forEach((t, i) => { if (t === s.robot) out.push(["pick", i]); });
      if (s.robot === "box" && s.lid === "closed") out.push(["open"]);
      if (canClear && s.robot === "home") [...s.blocked].sort().forEach(L => out.push(["clear", L]));
    } else {
      if (s.robot === "box" && s.lid === "open") out.push(["put", s.hold]);
      out.push(["drop"]);
    }
    return out;
  }
  function apply(s, [kind, arg]) {
    const r = { ...s, toys: [...s.toys], blocked: [...s.blocked] };
    if (kind === "goto") r.robot = arg;
    else if (kind === "pick") { r.hold = arg; r.toys[arg] = "hand"; }
    else if (kind === "put") { r.toys[arg] = "inbox"; r.hold = null; }
    else if (kind === "open") r.lid = "open";
    else if (kind === "drop") { r.toys[r.hold] = r.robot; r.hold = null; }
    else if (kind === "clear") r.blocked = r.blocked.filter(b => b !== arg);
    return r;
  }
  const guess = (s, only) => s.toys.reduce((h, t, i) => h + (only && !only.includes(i) ? 0 : t === "inbox" ? 0 : t === "hand" ? 1 : 2), 0);

  // A*；返回 { steps, thought }，thought 是展开过的状态数，无解时 steps 为 null
  const memo = new Map(); // 同一局面只想一次
  function plan(start, opt = {}) {
    const id = `${key(start)}|${opt.canClear ?? true}|${opt.only ?? ""}`;
    if (!memo.has(id)) memo.set(id, search(start, opt));
    const r = memo.get(id); return { steps: r.steps && [...r.steps], thought: r.thought };
  }
  function search(start, { canClear = true, only = null }) {
    const heap = [], best = new Map([[key(start), 0]]), from = new Map();
    const less = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
    const push = x => { heap.push(x); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (less(heap[i], heap[p]) >= 0) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && less(heap[l], heap[m]) < 0) m = l; if (r < heap.length && less(heap[r], heap[m]) < 0) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return top; };
    let count = 0, thought = 0; push([guess(start, only), 0, 0, start]);
    while (heap.length) {
      const [, cost, , cur] = pop(); let k = key(cur);
      if (cost > best.get(k)) continue;
      if (goal(cur, only)) { const steps = []; while (from.has(k)) { const [p, a] = from.get(k); steps.unshift(a); k = p; } return { steps, thought }; }
      thought++;
      for (const a of actions(cur, canClear)) {
        const nx = apply(cur, a), nk = key(nx), c = cost + (a[0] === "clear" ? CLEAR : 1);
        if (c < (best.get(nk) ?? Infinity)) { best.set(nk, c); from.set(nk, [k, a]); push([c + guess(nx, only), c, ++count, nx]); }
      }
    }
    return { steps: null, thought };
  }
  const script = n => [["goto", "box"], ["open"], ...Array.from({ length: n }, (_, i) => [["goto", `p${i}`], ["pick", i], ["goto", "box"], ["put", i]]).flat()];

  // 真实世界：walls 是真的被挡的位置，机器人撞上了才知道
  function world(n, { held = null, walls = [], slip = SLIP, random = Math.random } = {}) {
    const w = { s: initial(n, held), walls: [...walls] };
    w.step = a => {
      const s = w.s, [kind, arg] = a; let ok = false;
      if (kind === "goto") ok = !w.walls.includes(arg);
      else if (kind === "pick") ok = s.hold === null && s.toys[arg] === s.robot && random() > slip;
      else if (kind === "put") ok = s.robot === "box" && s.hold === arg && s.lid === "open";
      else if (kind === "open") ok = s.robot === "box" && s.hold === null && s.lid === "closed";
      else if (kind === "drop") ok = s.hold !== null;
      else if (kind === "clear") { ok = s.robot === "home" && s.hold === null && w.walls.includes(arg); if (ok) w.walls = w.walls.filter(x => x !== arg); }
      if (ok) w.s = { ...apply({ ...s, blocked: [] }, a) };
      return ok;
    };
    w.done = () => goal(w.s);
    return w;
  }
  // 机器人的四种本事：full 一样不少；blind 不看结果；forget 不记原因；stuck 不会搬椅子；script 照清单做
  function* run(kind, w) {
    const n = w.s.toys.length; let used = 0, replans = 0;
    if (kind === "script" || kind === "blind") {
      const steps = kind === "script" ? script(n) : plan(w.s).steps; yield { type: "plan", steps, replans };
      for (let i = 0; i < steps.length; i++) { const ok = w.step(steps[i]); used++; yield { type: "act", a: steps[i], ok, i, used }; }
      return yield { type: "end", why: w.done() ? "success" : "finished", used, replans };
    }
    let known = [], steps = null, want = null, i = 0;
    while (used < CAP) {
      if (w.done()) return yield { type: "end", why: "success", used, replans };
      const now = { ...w.s, blocked: known };
      if (!steps || key(now) !== want) {
        const p = plan(now, { canClear: kind !== "stuck" });
        if (steps !== null || used) replans++;
        if (!p.steps) return yield { type: "end", why: "nowhere", used, replans };
        steps = p.steps; i = 0; yield { type: "plan", steps, replans };
      }
      const a = steps[i]; want = key(apply(now, a)); const ok = w.step(a); used++;
      yield { type: "act", a, ok, i, used }; i++;
      if (!ok) { if (a[0] === "goto" && kind !== "forget") known = [...known, a[1]]; steps = []; want = ""; }
      else if (a[0] === "clear") known = known.filter(x => x !== a[1]);
    }
    yield { type: "end", why: w.done() ? "success" : "timeout", used, replans };
  }
  root.ToyRoom = { SLIP, CAP, initial, actions, apply, plan, script, world, run, goal, key };
})(globalThis);
