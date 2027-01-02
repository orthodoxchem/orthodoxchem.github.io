// 브라우저 ?auto=1과 Node 검증이 같은 경로 탐색과 실제 상호작용 함수를 사용한다.
export function createAuto(){
  let path=null,pi=1,again=0,cd=0,mark=-1;
  return {input(dt,inp,view,story,sim){
    inp.mx=inp.my=0;inp.use=-1;inp.pow=false;inp.atk=false;inp.aimed=true;
    cd-=dt;inp.stance='stand';
    const g=story.goal, me=sim.me;
    if(story.lock||!g)return;
    if(g.act==='dial'){
      const dial=story.S.dial, d=dial.target-dial.value;
      if(dial.kind==='relief'){dial.held=!dial.ready;return;}
      const ready=Math.abs(d)<dial.tolerance*.87;
      if(dial.physics)dial.held=ready;
      if(ready){if(!dial.physics)story.interact();}
      else {
        const n=Math.sign(d)*Math.min(1,Math.abs(d)/dt);
        inp.mx=-Math.sin(view.yaw)*n;inp.my=Math.cos(view.yaw)*n;
      }
      return;
    }
    if(g.id!==mark){mark=g.id;again=0;path=null;cd=0;}
    const gx=g.ent?.x??g.x,gy=g.ent?.y??g.y,d=Math.hypot(gx-me.x,gy-me.y);
    const face=(x,y)=>{
      view.yaw=Math.atan2(y-me.y,x-me.x);
      view.dirX=Math.cos(view.yaw);view.dirZ=Math.sin(view.yaw);
      inp.ax=x;inp.ay=y;
    };
    face(gx,gy);
    if(d<=g.r*.94&&story.nearGoal(g)){
      // 정비로의 안내 지점은 두 손잡이 사이다. 직접 옆으로 걸어 등과 봉을 맞춘다.
      if(g.pickBar){face(...g.face);inp.mx=1;return;}
      const brake=story.hud.tug;
      if(brake?.lead){
        face(...g.face);
        if(!brake.fit){inp.my=brake.lead;return;}
      }
      if(g.low){inp.stance='sit';if(me.stance!=='sit')return;}
      if(g.act==='float'&&!sim.floating(me)){
        if(me.scd<=0){inp.pow=true;inp.mx=.32;}
      }else if(cd<=0&&!g.pass&&!g.rhythm?.rest&&(!story.hud?.tug||story.hud.tug.ready)){
        if(g.act==='pal')story.pal();else story.interact();
        cd=.18;
      }
      return;
    }
    if((again-=dt)<=0||!path){
      again=.32;path=sim.findPath(me.x,me.y,gx,gy,me,6500);pi=1;
    }
    if(!path)return;
    while(pi<path.length-1&&Math.hypot(path[pi][0]-me.x,path[pi][1]-me.y)<.25)pi++;
    if(pi<path.length)face(...path[pi]);
    inp.mx=view.dirX;inp.my=view.dirZ;
  }};
}
