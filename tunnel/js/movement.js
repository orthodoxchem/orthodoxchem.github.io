// 입력 소유권은 main, 자세와 높이의 최종 판정은 Sim, 화면의 시선과 손은 여기서 연결한다.
const actions=[
  ['KeyC','C','앉기 · 오리걸음','sit'],['KeyZ','Z','기어가기','crawl'],['KeyJ','J','점프','jump'],
  ['ShiftLeft','Shift','달리기','run'],['KeyT','T','손 흔들기','wave'],['KeyX','X','가리키기','point'],
  ['KeyV','V','시점 변경','view'],['KeyB','B','가방','bag']
];
const bindings=new Map(actions.map(([code,,,id])=>[code,id]));
export function makeMovement({root,engine,inp,keys,view,ui,guide,calm}){
  let stance='stand',running=false,third=false,available=false,look=0,zoom=0,returnDelay=0;
  try{third=localStorage.getItem('t30.view')==='third';}catch{}
  const pref=root.querySelector?.('.view-pref'),quick=document.createElement('button');
  quick.type='button';quick.className='mv-view';
  function reflect(){
    const label=third?'3인칭':'1인칭';
    quick.textContent=(third?'1인칭':'3인칭')+'  V';
    quick.setAttribute('aria-label',(third?'1인칭':'3인칭')+'으로 전환 (V)');
    if(pref){pref.textContent='시점 · '+label;pref.setAttribute('aria-pressed',String(third));}
  }
  function flip(){third=!third;reflect();try{localStorage.setItem('t30.view',third?'third':'first');}catch{}}
  pref?.addEventListener('click',()=>{pref.blur();flip();});
  quick.addEventListener('click',()=>{quick.blur();use('view');});reflect();
  const box=document.createElement('div');box.className='mv';box.hidden=true;
  box.innerHTML='<section class="mv-keys" hidden aria-label="동작 고르기"></section><button type="button" class="mv-open" aria-expanded="false"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="4" r="2"/><path d="m5 11 3-4 5 1 3 5h5m-8-5-3 7 5 3v4m-5-7-4 5H2"/></svg><span>동작</span><kbd>M</kbd></button>';
  const menu=box.querySelector('section'),open=box.querySelector('button'),status=open.querySelector('span'),buttons={};
  for(const [,key,label,id]of actions){
    const b=buttons[id]=document.createElement('button');
    b.type='button';b.innerHTML='<kbd>'+key+'</kbd><span>'+label+'</span>';
    b.addEventListener('click',()=>{b.blur();use(id);});menu.append(b);
  }
  box.append(quick);root.append(box);
  function change(b,v){if(b.textContent!==v)b.textContent=v;}
  function expand(on){menu.hidden=!on;open.setAttribute('aria-expanded',String(on));}
  open.addEventListener('click',()=>{open.blur();expand(menu.hidden);});
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!box.contains(e.target))expand(false);});
  function closeBag(){root.classList.remove('show-bag');}
  function use(id){
    if(!available||id==='bag'&&buttons.bag.hidden)return;
    if(id==='menu'){expand(menu.hidden);return;}
    if(id==='view'&&!quick.hidden)flip();
    if(id==='sit'||id==='crawl'){guide.cancel();stance=stance===id?'stand':id;running=false;}
    if(id==='jump'){guide.cancel();stance='stand';inp.jump=true;}
    if(id==='wave'||id==='point'){inp.gesture=id;}
    if(id==='run'){running=!running;stance='stand';}
    if(id==='bag')root.classList.toggle('show-bag');else closeBag();
    expand(false);
  }
  function key(code){
    if(!available)return false;
    if(code==='KeyM'){use('menu');return true;}
    if(code==='ShiftLeft'||code==='ShiftRight')return false;
    const id=bindings.get(code);if(id){use(id);return true;}
    if(code==='Space'){stance='stand';}
    return false;
  }
  function reset(){
    root.classList.remove('third-view');
    stance='stand';look=zoom=returnDelay=0;running=false;available=false;box.hidden=true;expand(false);closeBag();
    Object.assign(inp,{jump:false,gesture:'',stance:'stand',sprint:false});
  }
  function input(enabled,battle,me,keepLow=false){
    if(!enabled){if(!keepLow)stance='stand';running=false;inp.jump=false;inp.gesture='';}
    if(inp.pow)stance='stand';
    if(inp.use>=0&&!inp.gesture&&enabled)inp.gesture='reach';
    inp.stance=stance;
    inp.sprint=enabled&&stance==='stand'&&!!(running||keys.ShiftLeft||keys.ShiftRight);
  }
  function ready(on,battle,closeWork=false){
    available=!!on;
    quick.hidden=buttons.view.hidden=closeWork;
    box.hidden=!available;
    if(!on){if(!menu.hidden)expand(false);closeBag();return;}
    buttons.bag.hidden=battle;
    const text=stance==='sit'?(inp.mx||inp.my?'오리걸음':'앉은 자세'):stance==='crawl'?'포복':running?'달리기':'동작';
    change(status,text);
    if(!menu.hidden){
      for(const id of ['sit','crawl','run','view','bag'])buttons[id].setAttribute('aria-pressed',String(id===stance||id==='run'&&running||id==='view'&&third||id==='bag'&&root.classList.contains('show-bag')));
      change(buttons.sit.lastElementChild,stance==='sit'?'일어서기':'앉기 · 오리걸음');
      change(buttons.crawl.lastElementChild,stance==='crawl'?'일어서기':'기어가기');
      change(buttons.view.lastElementChild,third?'1인칭':'3인칭');
      change(buttons.run.lastElementChild,running?'걷기':'달리기');
    }
  }
  function reach(){if(available)inp.gesture='reach';}
  function eye(dt,me,active){
    const pace=Math.min(1,Math.hypot(me.vx||0,me.vy||0)/1.42);
    const desired=!active?0:me.stance==='sit'?-.6+.057*pace:me.stance==='crawl'?-1.16:0;
    look+=(desired-look)*(1-Math.exp(-dt*12));
    const drop=calm.matches?0:.085*Math.sin(Math.PI*Math.min(1,(me.landT||0)/.22));
    const step=active&&!calm.matches&&me.stance==='sit'?-.009*pace*Math.cos((me.walk||0)*Math.PI*4/.96):0;
    return look+(me.jumpH||0)-drop+step;
  }
  function camera(dt,ctx,cam,active){
    positionCamera(dt,ctx,cam,active);
    const me=ctx.sim.me;
    if(!ctx.third&&ctx.sim.counterGate&&me.x>54.12&&me.x<57.12&&me.y>14&&me.y<15.08&&me.stance!=='stand'){
      const cap=engine.heightAt(me.x,me.y)+(ctx.shelfHeight??1.607)-.12;
      if(cam.position.y>cap){cam.position.y=cap;cam.updateMatrixWorld();}
    }
    root.classList.toggle('third-view',ctx.third);
  }
  function positionCamera(dt,ctx,cam,active){
    ctx.third=false;
    // 짧은 구조 장면 동안만 고정된 자리에서 본다. 이동 방향이나 저장한 시점 설정은 바꾸지 않는다.
    const shot=ctx.story?.rescueShot;
    if(shot&&!active){
      zoom=0;returnDelay=third?.46:0;ctx.third=true;
      cam.position.set(...shot.eye);cam.lookAt(...shot.target);cam.updateMatrixWorld();
      const dx=shot.target[0]-shot.eye[0],dz=shot.target[2]-shot.eye[2],d=Math.hypot(dx,dz)||1;
      view.dirX=dx/d;view.dirZ=dz/d;
      return;
    }
    // 손을 뻗고 한 걸음만 움직여도 이어지는 근접 장면 사이에는 어깨 너머로 튀지 않는다.
    if(!active||!third){zoom=0;returnDelay=third ? .46 : 0;return;}
    // 경사로에서는 미는 학생 바로 뒤를 피해서 두 사람이 모두 보이는 쪽에서 따라간다.
    const sim=ctx.sim,me=sim.me,ground=engine.heightAt(me.x,me.y);
    const c=ctx.transport ? .48 : view.dirX,s=ctx.transport ? .8773 : view.dirZ;
    const prone=me.stance==='crawl',sit=me.stance==='sit',aim=ground+(prone?.58:sit?1.07+.83*(look+.6):1.51)+(me.jumpH||0)*.68;
    const tight=sim.block(me.x-s*.67,me.y+c*.67,.13)||sim.block(me.x+s*.67,me.y-c*.67,.13);
    const escort=!!(sim.counterGate&&sim.ents?.[13]?.bagHand);
    const offset=tight?.038:escort?.27:.19,dx=-c-s*offset,dz=-s+c*offset;
    // 앞뒤 칸막이와 좌석을 통과하지 않게 어깨에서 카메라까지 확인한다.
    let clear=0,ceiling=Infinity;
    const reach=prone?3.35:sit?2.95:3.48;
    for(let t=.12;t<reach;t+=.095){
      const x=me.x+dx*t,z=me.y+dz*t;
      if(sim.block(x,z,.14)||engine.heightAt(x,z)>ground+.65)break;
      if(sim.counterGate&&x>54.03&&x<57.19&&z>13.96&&z<15.14){
        const cap=ground+(ctx.shelfHeight??1.607)-.154;
        if(!prone&&!sit&&cap<aim+.22)break;
        ceiling=Math.min(ceiling,cap);
      }
      clear=t;
    }
    zoom=zoom===0?clear:Math.min(clear,zoom+dt*5.8);
    // 벽이 가릴 때는 즉시 당기고, 다시 여유가 생겼을 때만 잠시 기다린다.
    // 통로와 출입문 사이를 훑는 동안 잠깐 열린 틈으로 카메라가 튀어나오지 않는다.
    if(zoom<(escort?1.54:prone?1.36:.78)){returnDelay=.43;return;}
    if(returnDelay>0&&!ctx.transport){
      if(clear<(escort?1.76:prone?1.62:1.06))return;
      returnDelay=Math.max(0,returnDelay-dt);
      if(returnDelay>0)return;
    }
    const rise=Math.min(1.36,Math.max(-.42,(escort?.59:.38)-view.pitch*.85));
    const y=Math.min(ceiling,ground+2.92,Math.max(ground+.38,aim+rise*zoom));
    cam.position.set(me.x+dx*zoom,y,me.y+dz*zoom);
    cam.lookAt(me.x+c*.66,aim+.28+view.pitch*.62,me.y+s*.66);
    cam.updateMatrixWorld();ctx.third=true;
  }
  return {reset,key,input,ready,eye,camera,reach,get expanded(){return !menu.hidden;},close(){expand(false);}};
}
