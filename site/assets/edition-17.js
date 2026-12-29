// 两种手工设定的后果对应同一预测。这里只显示进入历史的那一幅画面。
(() => {
  const S=window.Stage;
  if(!S) return;
  const {el,set,text}=S;
  let phase=0, held=false;
  S.mount("fig-17-1", {
    label:"比较预想和相机实际拍到的杯子，追到下一次推理的历史",
    ask:"让夹爪抬起来，再把新画面写入历史。改成拿住了，预想会跟着变吗？",
    controls:S.options("actual",[["no","没拿住"],["yes","拿住了"]],0,"设定执行结果")
      +S.options("phase",[["0","先预测"],["1","抬手"],["2","更新历史"]],0,"查看哪个时刻")
      +S.button("reset","复原"),
    height:()=>313,
    pick(v,g,api) {
      if(g==="actual"){
        held=v==="yes";
        if(phase===0){phase=1;S.pick(api.root,"phase","1");}
      }else phase=Number(v);
      api.update();
    },
    act(n,api){
      phase=0;held=false;
      S.pick(api.root,"phase","0");S.pick(api.root,"actual","no");api.update();
    },
    draw(svg,w,h,api){
      const unit=Math.min(1,w/305),size=45*unit,base=215, raised=base-65;
      const half=w/2, lx=w*.25, rx=w*.75;
      text(svg,lx,22,"预想的画面","b","middle");
      const label=text(svg,rx,22,"","b","middle");
      for(const x of [lx,rx]) el("path",{d:`M${x-half*.39} ${base}h${half*.78}`,stroke:"var(--g3)","stroke-width":1.7},svg);
      const leftGrip=S.gripper(svg,42), rightGrip=S.gripper(svg,42);
      const predicted=S.ghost(svg), observed=S.cup(svg);
      const position=(hand,x,higher)=>hand.place(x,(higher?raised:base)-size*.4,size,unit);
      position(leftGrip,lx,true);
      predicted.place(lx,raised,size);
      const before=text(svg,lx,241,"","s","middle");
      const after=text(svg,rx,241,"","s","middle");
      const status=text(svg,w/2,286,"","b","middle");
      const slash=el("path",{d:`M${lx-size*.7} ${raised+1}l${size*1.4} ${-size*1.2}`,
        stroke:"var(--ink-2)","stroke-width":1.5,"stroke-dasharray":"4 3"},svg);
      return ()=>{
        position(rightGrip,rx,phase>0);
        observed.place(rx,held&&phase>0?raised:base,size);
        set(slash,{visibility:phase===2?"visible":"hidden"});
        label.textContent=phase===0?"此刻的实拍":"抬手后的实拍";
        before.textContent=phase===2?"丢弃预测表示":"杯子预计离桌";
        after.textContent=phase===0?"杯子在桌上":held?"杯子已离桌":"杯子仍在桌上";
        status.textContent=["尚未执行 · 只有预想","已收到新画面","历史更新 · "+(held?"杯子离桌":"杯子留在桌上")][phase];
        api.say(phase===0?"散点杯子随手上升，只是预测。相机拍到的杯子还在桌面。":
          phase===1?(held?"这次相机也看到了杯子离桌。手能不能一直拿稳，还要继续观察。":
            "手抬起来了，杯子没有。模型预想的结果和实际执行分开了。"):
          (held?"预想和实拍吻合，":"预想落空，")+"更新历史时写入的是实拍。仅凭这一步，还不知道模型会不会纠偏。");
      };
    }
  });
})();
