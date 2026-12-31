// G는 걷기만 돕는다. 답 선택, 장비 조절과 마지막 조작은 플레이어의 몫이다.
export function makeGuide({tale,ui,root,onReach}){
  const el=document.createElement('button');el.type='button';el.className='walk-to';el.hidden=true;
  root.append(el);
  const text=document.createElement('span'),key=document.createElement('kbd');
  key.textContent='G';el.append(key,text);
  let target=null,path=null,index=0,again=0,stall=0,total=0;
  function cancel(){target=null;again=0;path=null;index=0;stall=total=0;}
  const eligible=()=>tale.goal&&!tale.lock&&tale.goal.act!=='dial'&&!tale.hud.talk;
  function toggle(){
    const g=tale.goal;
    if(!eligible()){cancel();return;}
    if(tale.hud.hot?.near){cancel();onReach?.();if(g.act==='pal')tale.pal();else tale.interact();return;}
    if(target){cancel();return;}
    target=g;
  }
  el.addEventListener('click',()=>{el.blur();toggle();});
  function draw(visible){
    if(!visible||!eligible()){el.hidden=true;cancel();return;}
    if(target&&target!==tale.goal)cancel();
    const g=tale.goal, near=tale.hud.hot?.near;
    el.hidden=false;
    const k=near?tale.hud.hot.key:'G';
    if(key.textContent!==k)key.textContent=k;
    if(near){const action=k==='Space'?'부양하기':g.label;if(text.textContent!==action)text.textContent=action;el.classList.add('following');return;}
    const value=(target?'걷기 중 · 중지':'길 따라 걷기')+'　'+(tale.hud.hot?.label||g.label);
    if(text.textContent!==value)text.textContent=value;
    el.classList.toggle('following',!!target);
  }
  function steer(dt,inp,view,sim){
    const g=tale.goal;
    if(!target||target!==g||!eligible()||inp.mx||inp.my){cancel();return;}
    const me=sim.me,x=g.ent?.x??g.x,y=g.ent?.y??g.y,d=Math.hypot(x-me.x,y-me.y);
    const face=(px,py,speed)=>{
      const a=Math.atan2(py-me.y,px-me.x),turn=a-view.yaw;
      view.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*speed);
      view.pitch+=(-.11-view.pitch)*Math.min(1,dt*6);
      inp.ax=me.x+3*Math.cos(view.yaw);inp.ay=me.y+3*Math.sin(view.yaw);
    };
    if(d<=g.r*.89){face(g.face?.[0]??x,g.face?.[1]??y,16);if((total+=dt)>.28)cancel();return;}
    if((again-=dt)<=0||!path){
      path=sim.findPath(me.x,me.y,x,y,me,6500);index=1;again=.4;
    }
    while(path&&index<path.length-1&&Math.hypot(path[index][0]-me.x,path[index][1]-me.y)<.26)index++;
    const [tx,ty]=path?.[index]||[x,y],len=Math.hypot(tx-me.x,ty-me.y)||1;
    face(tx,ty,9);inp.mx=(tx-me.x)/len;inp.my=(ty-me.y)/len;
    if(Math.hypot(me.vx,me.vy)<.25)stall+=dt;else stall=0;
    if(stall>1.5){cancel();ui.toast('길을 확인해 줘','잠시 멈췄어. 방향을 바꿔서 걸어 봐.',2.4);}
  }
  return {toggle,draw,steer,cancel};
}
