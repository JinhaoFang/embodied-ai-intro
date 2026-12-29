// 与 experiments/ch20_dispatch.py 交叉检查。只筛选已有记录，未接单的结果不计入完成。
globalThis.Dispatch = (() => {
  const M = globalThis.PositionSweep;
  function decide(rows, scope) {
    return rows.map(r => {
      const inside=M.contains(M.A, r);
      if (scope===0 || (inside && (scope===1 || r.x < .5))) return r.result;
      return "SKIP";
    });
  }
  function count(jobs,price) {
    const total=kind=>jobs.filter(x=>x===kind).length;
    const ok=total("SUCCESS"), fail=total("FAIL"), skip=total("SKIP");
    return {ok,fail,skip,cost:skip+price*fail};
  }
  return {decide,count};
})();
