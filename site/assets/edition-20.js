// 同一列始终对应 B.csv 的同一行。窄屏将 50 个开局分成上下两排。
(() => {
  const S=window.Stage, M=window.Dispatch, data=document.getElementById("experiment-data");
  if (!S || !M || !data) return;
  const [rows]=JSON.parse(data.textContent);
  const {text,el,options,button}=S;
  const names=["全部","常用区","近半区"];
  const scenarios=names.map((_,i)=>M.decide(rows,i));
  let price=2;
  S.mount("fig-20-1",{
    label:"按三种范围重算五十个相同开局与人工负担",
    ask:"预先交给人算一份工作。事后处理一次失败，要花几份？",
    height:w=>w<570 ? 421 : 350,
    controls:options("price",["1","2","6","7"].map(v=>[v,v+" 份"]),1,"一次失败的处理代价")+button("reset","复原"),
    pick(v,g,api){price=Number(v);api.update();},
    act(n,api){price=2;S.pick(api.root,"price","2");api.update();},
    draw(svg,w,h,api){
      const cols=w<570 ? 25 : 50;
      const dy=cols===25?126:103;
      const k=(w-16)/(cols-1), r=Math.min(4.4,k*.32);
      const colors={SUCCESS:"var(--d-blue)",FAIL:"var(--d-verm)",SKIP:"var(--g4)"};
      function marker(x,y,kind){
        if(kind==="SUCCESS") el("circle",{cx:x,cy:y,r,fill:colors[kind]},svg);
        else el("path",{d:kind==="FAIL"?"M"+(x-r)+" "+(y-r)+"l"+2*r+" "+2*r+"m0 "+(-2*r)+"l"+(-2*r)+" "+2*r:"M"+(x-r)+" "+y+"h"+2*r,
          stroke:colors[kind],"stroke-linecap":"round","stroke-width":1.8,fill:"none"},svg);
      }
      [["SUCCESS","完成"],["FAIL","失败"],["SKIP","未接"]].forEach(([key,label],i)=>{
        const x=9+i*Math.min(105,w/3);
        marker(x,15,key);text(svg,x+13,20,label);
      });
      const labels=scenarios.map((jobs,i)=>{
        const y=54+i*dy;
        const {ok,fail,skip}=M.count(jobs,1);
        text(svg,0,y,names[i],"b");
        text(svg,w,y,"完成 "+ok+"　失败 "+fail+"　未接 "+skip,"","end");
        jobs.forEach((kind,j)=>marker(8+(j%cols)*k,y+22+Math.floor(j/cols)*18,kind));
        const costY=y+(cols===25?70:50);
        const tag=text(svg,0,costY,"","b");
        const math=text(svg,w,costY,"","n","end");
        el("path",{d:"M0 "+(costY+17)+"H"+w,stroke:"var(--rule)"},svg);
        return {tag,math};
      });
      return ()=>{
        const stats=scenarios.map(j=>M.count(j,price));
        const best=Math.min(...stats.map(s=>s.cost));
        stats.forEach(({fail,skip,cost},i)=>{
          labels[i].tag.textContent=cost===best?"最省":"";
          labels[i].math.textContent=skip+" + "+fail+" × "+price+" = "+cost+" 份";
        });
        const winners=names.filter((_,i)=>stats[i].cost===best);
        api.say("<b>"+winners.join("和")+(winners.length>1?"并列":"")+"最省，合计 "+best+" 份。</b>"+
          (price===1?"失败以后再做，花的工夫和一开始就自己做一样。":
           "缩小范围会减少需要补救的次数，也把一些原本能完成的工作交还给人。"));
      };
    }
  });
})();
