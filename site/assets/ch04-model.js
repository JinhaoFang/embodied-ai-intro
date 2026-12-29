// 最近邻判据与两个 Python 脚本一致。只在同一状态表示下比较，14 个分量未经缩放。
globalThis.DemoLearning = (() => {
  function organize(table) {
    const keys = Object.keys(table[0]).filter(k => k.startsWith("state."));
    const episodes = new Map();
    for (const row of table) {
      if (!episodes.has(row.episode_index)) episodes.set(row.episode_index, []);
      episodes.get(row.episode_index).push({ state:keys.map(k=>row[k]), action:keys.map(k=>row[k.replace("state.","action.")]), frame:row.frame_index, episode:row.episode_index });
    }
    return [...episodes].map(([episode, rows]) => {
      const hands = ["left","right"].filter(side => {
        const waist=keys.indexOf("state."+side+"_waist"), grip=keys.indexOf("state."+side+"_gripper");
        return rows.some(r=>Math.abs(r.state[waist]-rows[0].state[waist])>.05) && rows.some(r=>r.state[grip]<.5);
      });
      const pair = ["left","right"].map(s=>rows[1].action[keys.indexOf("state."+s+"_gripper")]);
      return { episode, rows, hand:hands.join("+"), pair };
    });
  }
  function error(train, validation) {
    let total=0;
    for (const query of validation) {
      let best=null, score=Infinity;
      for (const candidate of train) {
        let d=0;
        for (let j=0;j<query.state.length;j++) {
          const difference = query.state[j]-candidate.state[j];
          d += difference*difference;
          if (d>=score) break;
        }
        if (d<score) { score=d; best=candidate; }
      }
      let delta=0;
      for (let j=0;j<query.action.length;j++) delta+=Math.abs(best.action[j]-query.action[j]);
      total+=delta/query.action.length;
    }
    return { mae:total/validation.length, n:train.length, m:validation.length };
  }
  function holdout(episodes, ids) {
    const train=[], check=[];
    for (const e of episodes) (ids.includes(e.episode)?check:train).push(...e.rows);
    return error(train, check);
  }
  function probe(episodes, gap) {
    const train=[], check=[];
    for (const {rows} of episodes) for (let i=5; i+5<rows.length; i+=11) {
      check.push(rows[i]); train.push(rows[i-gap], rows[i+gap]);
    }
    return error(train, check);
  }
  function mean(group) {
    return [0,1].map(i=>group.reduce((sum,e)=>sum+e.pair[i],0)/group.length);
  }
  function vote(step, stride, k=6, decay=.5) {
    const votes=[];
    for (let i=1;i<=step;i+=stride) if(step<i+k) votes.push({start:i,weight:Math.exp(-decay*votes.length)});
    const sum=votes.reduce((s,v)=>s+v.weight,0);
    return votes.map(v=>({start:v.start,weight:v.weight/sum}));
  }
  // 两条对称的折线路径，起点 (0,-60)，折点 (±48,0)，终点 (0,60)。距离单位为厘米。
  function route(weight) {
    const x = 48 * (2*weight-1);
    const margin=60*Math.abs(x)/Math.hypot(x,60)-19;
    return {x,margin,hit:margin<=0};
  }
  return {organize,error,holdout,probe,mean,vote,route};
})();
