/* 창 양쪽의 역할을 나눈다. 겨울이 비출 곳을 짚고, 민서가 등을 고정한다.
   도윤이 떨림을 멎게 해도 끊어진 연결봉 너머로는 효과가 전해지지 않는다. */
const bars=[67.2,68.53],mark=i=>bars[i]-.46,level=19.58;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const ease=x=>x*x*(3-2*x);
const labels=['한 줄','두 줄'];
const name='도윤 · 흔들리는 제동 손잡이';
export function brakeMotion(q,i){
  const k=i?q.wobble:q.brake?.loose??q.wobble;
  return k*(1-q.gate)*Math.sin((i?18:13)*q.time);
}
export function windowHandles({root,group,box,tube,steel,brass,rubber,yellow,mint,glass}){
  const lock=group(root,'민서 · 이동등 고정쇠',bars[1]-.29,1.67,20.69);
  box(lock,steel,-.04,-.14,.10,.10,.34,.18);
  const hook=group(lock,'등 걸쇠',0,0,0);
  box(hook,yellow,.16,0,0,.39,.074,.082);
  box(hook,steel,.32,-.06,0,.062,.17,.086);
  const rods=bars.map((x,i)=>{
    const bar=group(root,i?'옆 제동 손잡이':name,x,1.64,22.18);
    box(root,brass,x,1.14,21.85,1.20,1.16,.43);
    tube(bar,steel,0,0,0,.063,1.09,'x');
    for(const side of [-1,1]){
      tube(bar,rubber,.28*side,0,0,.077,.25,'x');
      tube(bar,yellow,.415*side,0,0,.081,.042,'x');
      tube(bar,steel,.505*side,0,-.17,.043,.42,'z');
    }
    // 깨진 봉은 아래쪽만 흔들리고, 멀쩡한 봉은 꺾인 부분까지 고리와 함께 뛴다.
    const rod=group(root,labels[i]+' 띠 · 연결봉',x,1.64,21.86);
    tube(rod,steel,0,0,.16,.073,.35,'z');
    const top=i?1.08:.52;
    tube(rod,brass,0,top/2,0,.052,top);
    const head=box(rod,rubber,0,.29,-.065,.50,.28,.089);
    const bands=[];
    for(let j=0;j<=i;j++)bands.push(box(rod,yellow,(j-i/2)*.16,.29,-.12,.092,.22,.022));
    if(i){
      tube(rod,brass,-(x-66.16)/2,top,0,.049,x-66.16,'x');
      tube(rod,steel,66.16-x,top,-.16,.072,.39,'z');
      tube(rod,yellow,0,top,0,.082,.14);
    }else{
      tube(root,steel,x,2.45,21.86,.052,.23);
      tube(root,rubber,x,2.555,21.86,.09,.11);
    }
    return {bar,rod,head,bands};
  });
  return q=>{
    const b=q.brake;
    hook.rotation.z=1.45*(1-(b?.locked||0)*(1-q.gate));
    rods.forEach(({bar,rod,head,bands},i)=>{
      bar.name=(b?.side??0)===i?name:'옆 제동 손잡이';
      rod.position.y=bar.position.y=1.64+brakeMotion(q,i);
      const lit=b&&q.phase==='hold'&&Math.abs(q.lamp-bars[i])<.53;
      head.material=lit?steel:rubber;
      for(const band of bands)band.material=lit?(i&&q.wobble===0?mint:glass):yellow;
    });
  };
}
export function* windowBrake(t,q,{focus,reach,slide}){
  const {S,sim,me,snd,animate,say,hud,U,npc}=t,min=sim.ents[13],dy=sim.ents[22];
  const b=q.brake={side:0,loose:.073,stage:'inspect',wrong:false,drops:0};
  function light(x,dt){
    q.lamp=x;
    min.bagHand.x=x;
    slide(min,x+.33,20.12,Math.PI/2,dt);
  }
  function release(){
    dy.grip=null;dy.gripLift=0;
    b.loose=q.wobble=.073;
  }
  function* catchBar(i){
    b.stage='catch';
    const ax=dy.x,lx=q.lamp,x=bars[i];
    npc(22,{aim:{x,y:21.6}});
    yield* animate(.32+Math.abs(ax-x)*.43,v=>{
      const p=ease(v);
      slide(dy,ax+(x-ax)*p,22.58,-Math.PI/2,S.dt);
      light(lx+(x-lx)*p,S.dt);
    });
    b.side=i;b.heldX=x;dy.grip='cart';snd('mtick');
    yield* animate(.47,v=>{
      if(i)q.wobble=.073*(1-ease(v));
      else b.loose=.073*(1-ease(v));
    });
  }
  yield* focus(67.74,22.15,.04,.37);
  snd('rumble');
  yield* animate(.44,v=>{b.loose=.073*(1-ease(v));});
  yield* say(22,'잠깐. 내가 잡은 데만 떨림이 멎어. 고리도 멈췄어?');
  release();snd('clunk');
  yield* focus(66.16,21.47,-.08,.24);
  yield* say(0,'아니, 또 튀었어. 민서야, 손잡이 위로 불 좀 올려 줘.');
  yield* focus(67.44,19.57,-.05,.34);
  b.stage='window';
  yield* reach([67.44,19.57,1.3],'민서 옆에서 손잡이 살펴보기',
    ['창 끝을 돌아와. 민서 옆에서 봐야 두 손잡이가 다 보여.'],{
      r:.28,pass:true,place:'민서 옆',reason:'민서가 이동등으로 손잡이 위를 비춘다'
  });
  yield* focus(67.82,21.86,.06,.34);
  yield* say(13,'네가 가리키는 데 비출게. 어느 쪽이 고리랑 연결돼 있어?');
  for(;;){
    b.stage='aim';
    const retry=b.wrong||b.drops>0;
    let aim=1;
    const tip=retry?'민서 옆, 두 줄 띠 앞에 서서 도윤이를 불러.':'민서 옆에서 창을 따라 옆으로 움직여. 손잡이 위의 봉을 비춰 봐.';
    const title=b.drops?'불빛을 돌려 도윤에게 다시 잡아 달라 하기':b.wrong?'이어진 봉 쪽으로 불빛 옮기기':'창가에서 두 손잡이 비춰 보기';
    yield* reach([mark(1),level,1.4],title,[tip,'고리가 튀어 오를 때 같이 흔들리는 봉을 찾아.'],{
      r:.51,place:retry?'두 줄 띠':'두 손잡이',reason:'민서 옆에서 움직이면 빛이 따라온다',face:[bars[1],21.86],
      tick(g,dt){
        const x=clamp(me.x+.46,bars[0],bars[1]+1.10);
        light(q.lamp+clamp(x-q.lamp,-dt*3.8,dt*3.8),dt);
        // 두 위치에 하나의 도착 판정을 쓴다. 이미 끊어진 걸 본 뒤에는 그쪽에 다시 세우지 않는다.
        aim=!retry&&!hud.nav?.walking&&Math.hypot(me.x-mark(0),me.y-level)<=.46?0:1;
        g.x=mark(aim);g.face[0]=bars[aim];
        g.r=Math.abs(q.lamp-bars[aim])<.53?.51:0;
        g.arrival=labels[aim]+' 띠 손잡이 짚기';
        g.atHint=aim?'이 봉은 고리랑 같이 흔들려. 도윤이한테 잡아 달라고 하자.':'손잡이 위에 틈이 보여. 창을 따라 옆 손잡이도 비춰 봐.';
        const hint=me.x<66.07||me.y>20.96?'창 끝을 돌아 민서의 이동등 옆으로':
          q.lamp>69.06?'두 줄 띠를 지나쳤다 · 한 발 돌아오기':
          q.lamp<67.73?'한 줄 띠 · 봉 중간이 끊겼다':q.lamp>68?'두 줄 띠 · 고리와 같이 흔들린다':'두 띠 사이 · 옆걸음으로 빛 맞추기';
        g.reason=hud.quest.text=hint;
      },
      away(){U('toast','차민서',tip,1.8);return true;}
    });
    sim.gesture(me,'reach');
    yield* focus(bars[aim],21.86,.055,.27);
    yield* catchBar(aim);
    if(!aim){
      b.wrong=true;
      yield* say(22,'여긴 중간이 끊어졌어. 다른 쪽 좀 비춰 줘!');
      release();snd('clunk');continue;
    }
    if(!b.drops)yield* say(22,'이쪽이야! 나 잡고 있을게. 고리 좀 봐 줘!');
    b.stage='pin';
    const ok=yield* reach([mark(1),20.56,1.36],'민서와 이동등 고정하기',
      ['창으로 한 발 다가가서 노란 걸쇠에 이동등을 걸어. 그래야 네가 자리를 떠도 도윤이가 손잡이를 볼 수 있어.'],{
        // 자동 이동은 창틀의 걸쇠와 유리 너머 도윤의 손잡이를 함께 향한다.
        r:.39,place:'노란 걸쇠',reason:'도윤이가 손잡이를 놓치지 않게 불빛을 고정하자',arrival:'노란 걸쇠에 이동등 걸기',face:[bars[1],20.97],
        atHint:'창틀의 노란 걸쇠야. 이동등을 여기 걸고 고리로 돌아가자.',
        tick(g,dt){
          light(q.lamp+clamp(me.x+.46-q.lamp,-dt*3.8,dt*3.8),dt);
          return Math.abs(q.lamp-bars[1])<.97;
        }
    });
    if(ok)break;
    b.stage='lost';b.drops++;release();snd('clunk');
    yield* focus(bars[1],22.18,.04,.23);
    if(b.drops===1)yield* say(22,'손이 안 보여서 놓쳤어! 다시 여기 비춰 줄래?');
    else U('toast','권도윤','다시 비춰 줘! 먼저 이동등을 걸어 줘.',2.2);
  }
  b.stage='fixed';sim.gesture(me,'reach');snd('mtick');
  const lx=q.lamp;
  yield* animate(.36,v=>{
    light(lx+(bars[1]-lx)*ease(Math.min(1,v*2)),S.dt);
    b.locked=ease(Math.max(0,2*v-1));
  });
  yield* say(13,'불빛 고정했어! 겨울아, 창 끝으로 돌아가서 주황 고리를 띄워!');
}
