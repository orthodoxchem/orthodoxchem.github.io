// 5호차 유리문. 겨울은 문짝을 잡고 서서 양쪽 친구에게 말을 건다.
// 카트의 받침과 끈은 움직이지 않는다. 움직이는 것은 유리문과 사람뿐이다.
const minseo=0,doyun=1;
const ease=v=>v*v*(3-2*v);
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=v=>Math.min(1,Math.max(0,v));
const place='5호차 문';
const origin=[63.67,15.89];
const describe=[
  ['민서가 다친 팔을 감싸고 있다','도윤이 바퀴를 내려다본다'],
  ['민서가 도윤 쪽을 쳐다본다','도윤이 손잡이에 매달려 있다'],
  ['민서가 오른손을 내민다','도윤이 민서에게서 눈을 떼지 않는다']
];
const wrong=[
  ['권도윤','문 잡았지? 민서가 왜 안 와?'],
  ['차민서','난 도윤이가 보고 있을 때 갈래.'],
  ['권도윤','겨울아, 민서가 손 내밀잖아.']
];
const help=[
  '왼쪽에서 민서가 멈췄어. 문을 잡고 있다고 말해 줘.',
  '오른쪽 도윤이를 불러. 도윤이가 민서를 봐 줘야 건널 수 있어.',
  '왼쪽으로 돌아서서 민서가 내민 오른손을 잡아 줘.'
];
const action=(phase,side)=>phase===2&&side===minseo?'손잡기':'부르기';

// A·D / 화살표는 한 번 누르면 방향이 바뀐다. 마우스와 터치의 짧은 흔들림은 무시한다.
function* look(t,phase,actors){
  const {S,me,view,api,visit,U,hints,shift}=t;
  const target=phase===1?doyun:minseo;
  let yaw=view.yaw,drag=0,again=0;
  const d=S.dial={kind:'witness',phase,target,value:.5,tolerance:.08,side:null,
    select(side){
      if(S.dial!==d||S.lock||d.called||!(side===minseo||side===doyun))return;
      d.side=side;drag=0;
    }};
  S.nudge=0;S.toggle=false;
  hints(help[phase],(target===minseo?'왼쪽 민서':'오른쪽 도윤')+' 쪽을 보고 '+action(phase,target)+'.');
  yield* visit([...origin,1.1],'민서와 문턱 건너기',{act:'dial',r:2,place,
    reason:'문을 잡은 채 두 사람을 살피자',
    accept(){
      if(d.side===null){
        U('toast',place,api.touch?'아래에서 어느 쪽을 볼지 골라 봐.':'A·D로 먼저 양쪽을 살펴보자.',1.8);
        return false;
      }
      if(d.side!==target){
        if(again<=0){U('toast',...wrong[phase],2.5);again=1.5;}
        return false;
      }
      // 빠르게 돌아보며 말을 걸어도 카메라가 도착한 뒤에 대사를 시작한다.
      d.called=true;
      return false;
    },
    tick(g,dt){
      const side=-Math.sin(view.yaw)*me.c.mx+Math.cos(view.yaw)*me.c.my;
      drag+=turn(view.yaw-yaw);
      const delta=S.nudge||(Math.abs(drag)>.065?drag:Math.abs(side)>.43?side:0);
      if(delta&&!d.called)d.select(delta<0?minseo:doyun);
      S.nudge=0;S.toggle=false;
      again-=dt;
      if(d.side!==null){
        const actor=actors[d.side],aim=Math.atan2(actor.y-me.y,actor.x-me.x);
        const diff=turn(aim-yaw);
        yaw+=diff*(1-Math.exp(-dt*10));
        view.pitch+=((d.side===doyun?-.117:phase===2?-.48:-.173)-view.pitch)*(1-Math.exp(-dt*9));
        g.reason=describe[phase][d.side];
        d.value=d.side;
      }
      shift(me,...origin,yaw);view.yaw=yaw;
      if(d.called){
        const a=actors[target];
        if(Math.abs(turn(Math.atan2(a.y-me.y,a.x-me.x)-yaw))<.055)S.used=true;
      }
    }
  });
  S.nudge=0;S.toggle=false;S.dial=null;
}

export function* doorWitness(t){
  const {S,F,me,sim,api,art,shift,view,say,animate,snd,mission,step}=t;
  const min=sim.ents[13],boy=sim.ents[22],actors=[min,boy];
  const gate=passage=>art.gate?.({crossing:passage});
  const hand=w=>{
    min.bagHand=w?{x:min.x+.18,y:1.22,z:min.y+.58,weight:w}:null;
  };
  const ax=me.x,az=me.y,angle=view.yaw,pitch=view.pitch;
  const mx=min.x,mz=min.y;
  S.framed=true;
  min.lookId=22;
  yield* say(22,'멈췄어. …민서야, 미안해. 네가 먼저 가.');
  // 얼음에 금이 가며 문짝만 튄다. 겨울이 미닫이문을 받아 다시 열어 둔다.
  snd('creak');
  yield* animate(.52,v=>{
    const k=ease(v);
    gate(1-.59*k);
    view.yaw=angle+turn(-angle)*k;view.pitch=pitch+(-.38-pitch)*k;
    shift(min,mx-.28*k,mz-.08*k,.37);
  });
  snd('clunk');api.shake?.(.14);
  boy.doorGaze='wheel';min.mood='fear';min.lookId=0;
  yield* say(13,'잠깐. 또 닫히는 거 아냐?','fear');
  yield* say(0,F.strap?'약속했잖아. 내가 잡을게.':'리안아, 문 나한테 넘겨 줘. 민서부터 보내자.');
  yield* animate(.95,v=>{
    const k=ease(v),lift=ease(clamp((v-.45)/.55));
    if(v>=.45&&!me.doorGrip){sim.gesture(me,'reach');snd('creak');}
    const p=.41+.49*lift;
    gate(p);view.pitch=-.38-.32*k;
    shift(me,ax+(origin[0]-ax)*k,az+(origin[1]-az)*k,0);
    if(v>=.45)me.doorGrip={x:64.384,z:15.26+p*.985,y:1.28,w:clamp((v-.45)*5)};
  });
  snd('clunk');
  mission('민서와 문턱 건너기',['민서의 발이 멈춘 이유','두 사람의 눈길','다치지 않은 손'],[]);
  yield* look(t,0,actors);
  step(0);
  yield* say(0,'민서야, 문 잡았어. 이리 와.');
  min.lookId=22;
  yield* say(13,'싫어. 도윤이가 바퀴만 보잖아. …또 나만 남으면 어떡해.');
  yield* look(t,1,actors);
  step(1);
  yield* say(0,'도윤아, 민서 눈 좀 봐 줘.');
  yield* say(22,'쇳소리가 나서… 또 굴러가는 줄 알았어.','fear');
  boy.doorGaze='friend';boy.lookId=13;
  yield* animate(.53,v=>{view.pitch=-.117+.036*ease(v);});
  yield* say(22,'민서야. 나 여기 있어. 네가 다 건널 때까지 보고 있을게.','sorrow');
  min.mood='sorrow';
  yield* animate(.53,v=>hand(ease(v)));
  yield* look(t,2,actors);
  step(2);
  // 겨울의 왼손에 민서의 오른손이 닿는다. 민서가 건넌 뒤에야 문에서 손을 뗀다.
  const a=view.yaw,p=view.pitch,sx=min.x,sz=min.y;
  snd('cloth');
  yield* animate(.45,v=>{
    view.pitch=p+(-.78-p)*ease(v);
    me.doorHelp={...min.bagHand,w:ease(v)};
  });
  yield* say(13,'잡았어. 나 간다.');
  yield* animate(2.18,v=>{
    const k=ease(v),w=1-ease(clamp((v-.29)/.23));
    const exit=ease(clamp((v-.74)/.26));
    // 문틀 끝 x=63.71에 닿기 전에 열린 한 칸(z=15.29~15.71) 안에 먼저 발을 놓는다.
    const x=sx+(65.64-sx)*k,z=sz+(15.30-sz)*ease(clamp(v/.216))+.10*ease(clamp((k-.26)/.38));
    const travel=Math.hypot(x-min.x,z-min.y);
    shift(min,x,z,1.18*(1-ease(clamp(v/.27))));
    min.walk+=travel;
    min.counterSpeed=travel/Math.max(.001,S.dt);
    const look=clamp((x-origin[0]+.26)/.81);
    if(w>0){
      min.bagHand={x:x+.18-.43*look,y:1.22+.14*k,z:z+.58-.39*look,weight:w};
      me.doorHelp={...min.bagHand,w};
    }else{min.bagHand=null;me.doorHelp=null;}
    const face=Math.atan2(z-origin[1],x-origin[0]);
    view.yaw=a+turn(face-a)*ease(clamp(v*3));
    view.pitch=-.78+.67*ease(clamp(v*1.64));
    shift(me,origin[0]+(63.12-origin[0])*exit,origin[1]+(15.5-origin[1])*exit,view.yaw);
    me.doorGrip.w=1-exit;
    gate(.9+.1*exit);
  });
  delete min.counterSpeed;
  me.doorGrip=null;boy.doorGaze=null;
  min.lookId=22;boy.lookId=13;F.sawMin=true;
  yield* say(13,'나 건넜어. 도윤아, 너도 와.');
  yield* say(22,'응. 잠깐만… 손잡이 놓고 갈게.');
}

// 첫 탭으로 친구를 보고, 같은 버튼을 다시 눌러 그 친구를 부른다.
export function witnessControls(root,input){
  const row=document.createElement('div');
  row.hidden=true;row.className='door-witness';row.setAttribute('role','group');
  row.setAttribute('aria-label','5호차 문 양쪽 살피기');
  let current;
  const buttons=['민서','도윤'].map((name,side)=>{
    const button=document.createElement('button');
    button.type='button';
    button.addEventListener('click',e=>{
      e.preventDefault();e.stopPropagation();button.blur();
      if(!current||current.called)return;
      if(current.side===side)input.interact=true;
      else current.select(side);
    });
    row.append(button);
    return d=>{
      const active=d.side===side;
      const label=active?name+' '+action(d.phase,side):side?'도윤 보기 →':'← 민서 보기';
      if(label!==button.textContent){button.textContent=label;button.setAttribute('aria-pressed',String(active));}
    };
  });
  root.append(row);
  return d=>{
    current=d;row.hidden=!d;
    if(d)for(const update of buttons)update(d);
  };
}
