// 도윤이 끈을 당기면 뒷손잡이를 축으로 카트 앞이 돌아간다.
// 창 쪽으로 틀어질수록 반대편 앞바퀴가 문턱에 먼저 닿는다.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const name=side=>side<0?'왼쪽':side>0?'오른쪽':'가운데';
const key=(yaw,side)=>['W','D','S','A'][(Math.round((side*Math.PI/2-yaw)*2/Math.PI)%4+4)%4];
export function* cartBrake(t,{cart,reach,moveCart,carryBag,vertical,close}){
  const {me,pal,sim,api,view,art,hud,snd,U}=t;
  const doyun=sim.ents[22],period=3.4;
  const tug=hud.tug={left:3,ready:false,miss:false,side:0,lead:1};
  let clock=0,rise=0,angle=0,bagZ=15.70,wrong=0,push=0,recoil=0;
  function pull(g,dt){
    if(Math.hypot(me.x-cart[0],me.y-cart[1])>g.r){
      art.read(null);return;
    }
    clock+=dt;
    if(tug.left&&clock>=period){
      clock-=period;tug.left--;tug.miss=false;wrong=0;
      if(!tug.left){sim.gesture(pal,'reach');tug.lead=0;}
      else tug.lead=-tug.lead;
    }
    rise=tug.left?.5-.5*Math.cos(clock*Math.PI*2/period):Math.min(1,clock*1.6);
    // 한 번 끌 때마다 놓였던 앞축이 반대로 흔들린다. 세 번 놓치면 리안이 멈춰 잡는다.
    const open=rise>=.52;
    tug.rise=rise;
    if(!open)wrong=0;
    const gap=me.y-15.5;
    const side=gap<-.165?-1:gap>.165?1:0;
    if(side!==tug.side)wrong=0;
    tug.side=side;
    const fit=tug.fit=side===tug.lead;
    if(open)tug.miss=false;
    if(open&&!tug.ready){
      snd('creak');
      if(!tug.left)U('toast','홍리안','내가 똑바로 잡았어. 이제 가운데로 넣어!',2.7);
    }
    tug.ready=open;
    wrong=Math.max(0,wrong-dt);
    push=Math.max(0,push-dt);
    recoil=Math.sin(Math.PI*push/.42);
    angle=(.145+.047*recoil)*tug.lead*Math.min(1,Math.sqrt(rise)*1.55);
    const direction=name(tug.lead);
    // 어느 쪽에서 문을 보고 있든, 가방을 목표 바퀴까지 옮길 실제 키를 알려 준다.
    const dir=tug.lead||-side;
    const step=tug.step=key(view.yaw,dir);
    tug.arrow=({W:'↑',A:'←',S:'↓',D:'→'})[step];
    const steer=api.touch?tug.arrow+' 스틱 이동':step+'로 이동';
    const put=api.touch?'사용 눌러 밀기':'E로 밀기';
    const hint=!tug.left&&!fit?'리안이 카트를 바로잡았다. 가방을 가운데로 옮겨.':
      wrong?side?'그쪽 바퀴는 뒤야. 반대쪽으로 옮겨!':'가방 끝이 접혀. 먼저 온 바퀴에 가운데를 대!':
      !fit?steer+' · 문턱에 더 가까운 바퀴 앞에 서기':open?'바퀴가 들렸다! '+put:'가방을 그대로 두고 바퀴가 들릴 때 밀어.';
    tug.action=!tug.left&&!fit?'가운데로 옮기기':wrong?'먼저 닿는 바퀴를 찾아':!fit?steer:open?'지금 가방 넣기':'바퀴가 들릴 때까지 기다리기';
    tug.help=!fit?steer+(tug.left?' · '+direction+' 바퀴 쪽':' · 가운데로'):open?put:'눈금까지 들리면 밀기';
    g.reason=!tug.left?'리안이 양쪽 바퀴를 받쳤다':wrong?'빈 쪽으로 카트가 돈다':!fit?'문턱에 가까운 바퀴를 먼저 막자':'가방이 들어갈 틈을 보자';
    g.atHint=tug.miss&&fit?'아직 걸려. 바퀴가 뜨면 다시 밀어!':fit?
      open?'지금이야! 가방을 밀어 넣어!':'거기서 기다려. 도윤이가 당기고 있어.':
      !tug.left?(api.touch?tug.arrow:step)+'로 가운데에 맞춰. 리안이 양쪽을 다 받쳤어.':
      (open?'지금 ':'')+direction+' 바퀴가 먼저 와. '+(api.touch?tug.arrow+' 방향으로 짧게 걸어.':step+'로 한 걸음 옮겨.');
    doyun.gripLift=vertical(rise);
    moveCart(1-.81*rise,.29);
    art.gate?.({slot:1,lift:doyun.gripLift,slew:angle});
    bagZ+=clamp(15.5+clamp(gap,-.18,.18)-bagZ,-dt*3,dt*3);
    carryBag(63.23+.34*recoil,.81-.28*recoil,bagZ,0,true);
    art.read('brake',{value:rise,open,fit,angle,side,wrong,title:tug.left?'문턱에 먼저 닿을 바퀴':'리안이 양쪽을 잡았다',
      tag:wrong?'가방이 빗나갔다':open?'앞바퀴가 떴다':tug.miss?'아직 안 들어가!':'도윤이 당기는 중',hint});
  }
  function accept(){
    if(!tug.ready){
      if(!tug.miss){tug.miss=true;snd('clunk');}
      return false;
    }
    if(tug.fit)return true;
    if(!wrong){snd('cloth');sim.gesture(me,'reach');wrong=1.24;push=.42;}
    return false;
  }
  yield* reach(cart,'앞바퀴가 뜰 때 가방 밀어 넣기',
    ['유리문 앞으로 돌아가서 어느 바퀴가 먼저 나오는지 봐.'],
    {...close,r:1.24,reason:'먼저 닿는 바퀴부터 막자',face:[64.66,15.5],tick:pull,accept});
  hud.tug=null;sim.gesture(me,'reach');
  return {rise,angle,bagZ,recoil};
}
