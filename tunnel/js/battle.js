// 실제 참가자 개인전의 안내와 결과. 위치, 피해, 보급함 판정은 방장 시뮬레이션이 맡는다.
import { G, clamp, store } from './const.js';

export function createBattle(env) {
  const { engine, api, view, safe, mods } = env;
  const { STONES, SITS, NOTES, QUIZ, CAUSES, PREP } = G;
  const found = new Set(store.get('notes', []));
  const hud = { battle:true, quest:{title:'배틀로얄',text:''}, steps:[], aff:0, air:null, timer:null,
    talk:false, palReady:false, palCd:1, hintN:0, hintMax:0, hot:null, bag:[], strip:null };
  const U = (f,...args) => safe(mods().ui,f,...args);
  const sound = name => safe(mods().audio,'play',name);
  let sim, me, choice, promptId, swing, deadT, overT, done, barkT, tickT, fresh, feedN, intro;
  const boxNear = () => sim.boxes.find(b => !b.open && b.lock<=sim.time &&
    Math.hypot(b.x-me.x,b.y-me.y)<1.5 && sim.los(me.x,me.y,b.x,b.y));
  const stoneNear = () => sim.picks.find(p => p.k==='stone' && Math.hypot(p.x-me.x,p.y-me.y)<1.1);
  const say = line => { U('line',null,line,{wait:false}); barkT=3.6; };
  const opening = [
    [.3,'클릭 또는 Q로 공격하고 F로 교체해. 휴대폰에선 휘두르기와 물건 표시를 눌러.'],
    [4.4,'CO₂가 양쪽에서 밀려온다. 위쪽 지도의 밝은 구간으로 움직이자.'],
    [8.6,'바닥에 놓인 물건과 여진석은 가까이 가면 주울 수 있다.'],
    [PREP,'시작. 마지막까지 남아라.']
  ];

  function reset(s) {
    if (!s.multiplayer || s.count<2) throw new Error('두 명 이상 모인 방에서 시작해 줘.');
    sim=s; me=s.me; choice=null; promptId=0; swing=done=false;
    deadT=overT=barkT=tickT=feedN=intro=0; fresh=[];
    hud.hot=hud.strip=null; hud.steps=[];
    hud.quest={title:'남은 사람 '+sim.alive()+'명',text:'마지막 한 사람이 되면 이긴다.'};
    view.yaw=me.dir; view.pitch=-.05;
    safe(mods().world,'setBreaker',true);
    safe(mods().world,'setHatch',false);
  }

  function syncPrompt() {
    const q=me.alive && !sim.over && sim.prompt;
    if (!q) {
      if (choice) U('closeChoice');
      choice=null; promptId=0;
      return;
    }
    if (q.id===promptId) return;
    promptId=q.id;
    const question=QUIZ[q.question];
    const pick = i => {
      if (!choice || q.id!==promptId || !Number.isInteger(i) || i<0 || i>2) return;
      choice=null; U('closeChoice');
      sim.request('answer',q.id,i);
    };
    choice={n:3,pick};
    U('choice',question[0],q.order.map(i=>question[1][i]),pick,{kind:'science'});
  }

  function finish() {
    if (done) return;
    done=true; choice=null;
    U('closeChoice'); U('line',null);
    const win=sim.winner===me, t=Math.max(0,(me.diedAt||sim.time)-PREP), rank=me.rank||1;
    const title=win?'마지막 한 사람':rank+'등';
    const lines=win?[me.name+' 님이 마지막까지 남았다.']:['우승 · '+sim.winner.name];
    if (!win) {
      if (me.killer) lines.push(me.killer.name+' 님에게 밀려 쓰러졌다.');
      const c=CAUSES[me.cause];
      if (c) lines.push(c[0]+' · '+c[1]);
    }
    const stats=[['등수',rank+' / '+sim.count],['버틴 시간',Math.floor(t/60)+'분 '+String(Math.floor(t%60)).padStart(2,'0')+'초'],['쓰러뜨린 사람',me.kills+'명']];
    if (fresh.length) stats.push(['새 과학 노트',fresh.length+'개']);
    api.result({kick:'배틀로얄',title,lines,stats,next:null,win});
  }

  function updateHUD() {
    const n=sim.alive(), z=sim.zone, prep=sim.time<PREP;
    const status=prep?'준비 시간 '+Math.ceil(PREP-sim.time)+'초'
      :z.phase==='wait'?'CO₂ 이동까지 '+Math.ceil(z.t)+'초':z.phase==='shrink'?'CO₂가 밀려온다':'마지막 구간';
    const title=sim.over?'우승 · '+sim.winner.name:'남은 사람 '+n+'명';
    const alert=sim.sit && SITS[sim.sit.id];
    const text=me.alive && !sim.over && alert ? alert.name+' · '+Math.max(1,Math.ceil(sim.sit.dur-sim.sit.t))+'초 남음　'+alert.text.replace(/^\d+초 뒤 [^·]+· /,'') : me.alive?'마지막 한 사람이 되면 이긴다.':me.rank+'등으로 탈락했어. 경기가 끝나면 결과를 볼 수 있어.';
    if (hud.quest.title!==title || hud.quest.text!==text) hud.quest={title,text};
    hud.steps=[{text:status,done:false},{text:'쓰러뜨린 사람 '+me.kills+'명',done:false}];
    // 인원이 줄어들면 서로 찾을 수 있게 거리와 객차 방향만 알려 준다.
    if (me.alive && !sim.over && me.stone) {
      const status = me.act>0 ? '사용 중 '+Math.ceil(me.act)+'초' : me.scd>0 ? '대기 '+Math.ceil(me.scd)+'초' : '준비됨';
      hud.steps.push({text: STONES[me.stone].name+' · '+status,done:false});
    }
    const scan=me.alive && G.powerRules?.locate(sim,me);
    if ((n<=5 || scan || me.club==='info') && me.alive && !sim.over) {
      let nearest=null, distance=Infinity;
      for (const e of sim.ents) if (e!==me && e.alive) {
        const d=Math.hypot(e.x-me.x,e.y-me.y);
        if (d<distance) { distance=d; nearest=e; }
      }
      if (scan) { nearest=scan.target; distance=Math.hypot(nearest.y-me.y,nearest.x-me.x); }
      if (nearest && (n<=5 || scan || distance<16)) {
        const a=Math.atan2(nearest.y-me.y,nearest.x-me.x)-view.yaw;
        const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(a*4/Math.PI)+80)%8];
        hud.steps.push({text:arrow+' '+(scan?scan.label:'가까운 상대')+' '+Math.max(1,Math.round(distance*.75))+'m',done:false});
      }
    }
    hud.strip={L:z.L/G.W,R:z.R/G.W,tL:z.toL/G.W,tR:z.toR/G.W,me:me.x/G.W,pal:-1,vent:sim.vent.x/G.W};
    while (feedN<sim.feed.length) {
      const f=sim.feed[feedN++], cause=f.c==='disconnect'?'연결 종료':CAUSES[f.c]?.[0]||'쓰러짐';
      U('feed',(f.k?f.k+' → ':'')+f.v+' · '+cause,f.mine);
    }
  }

  function guide() {
    const z=sim.zone, b=boxNear(), stone=me.stone && stoneNear();
    const mark=(x,y,h,label,near) => {
      hud.hot ||= {};
      Object.assign(hud.hot,{x,y:engine.heightAt(x,y)+h*engine.M,z:y,label,near,key:'F'});
    };
    const moving=z.phase==='shrink'||z.t<12;
    if (!me.alive || sim.over) hud.hot=null;
    else if (b) mark(b.x,b.y,.7,'보급함 열기 (퀴즈)',true);
    else if (stone) mark(stone.x,stone.y,.6,'교체 · '+STONES[stone.id].name,true);
    else if (sim.time>=PREP && z.phase!=='end' && (me.x<(moving?z.toL:z.L)+1 || me.x>(moving?z.toR:z.R)-1)) {
      const margin=Math.min(3,(z.toR-z.toL)/2), tx=clamp(me.x,z.toL+margin,z.toR-margin);
      mark(tx,clamp(me.y,20.5,23.5),1.4,'환기구 방향 '+Math.round(Math.abs(tx-me.x)*.75)+'m',false);
    } else {
      let q=null,d=9;
      for (const c of sim.boxes) if (!c.open && c.lock<=sim.time) {
        const k=Math.hypot(c.x-me.x,c.y-me.y);
        if (k<d && sim.los(me.x,me.y,c.x,c.y)) { d=k; q=c; }
      }
      if (q) mark(q.x,q.y,.7,'보급함',false); else hud.hot=null;
    }
  }
  function update(dt,ctx) {
    ctx.story=hud;
    if (done) return;
    if (barkT>0 && (barkT-=dt)<=0) U('line',null);
    if (!sim.over && me.alive) while (intro<opening.length && sim.time>=opening[intro][0]) say(opening[intro++][1]);
    syncPrompt();
    if ((tickT-=dt)<=0 || feedN<sim.feed.length) { tickT=.2; updateHUD(); }
    guide();
    if (!me.alive) deadT+=dt;
    if (sim.over && (overT+=dt)>1.8) finish();
  }
  return {
    hud, notes:NOTES, found, reset, update, save:null, startAt:null,
    get lock(){return false;}, get focus(){return null;}, get goal(){return null;}, get choice(){return choice;},
    get power(){const d=sim?.dark>0?clamp(sim.dark/1.5,0,1)*clamp((18-sim.dark)/.4,0,1):0; return (1-d*.95)*(me?.haze>0 ? .2 : 1);},
    get deadT(){return deadT;},
    next(){}, hint(){}, retry(){}, stage(){}, pal(){},
    attack(){if(!choice && me.alive && !sim.over)swing=true;},
    takeSwing(){const s=swing; swing=false; return s;},
    interact(){
      if (choice || !me.alive || sim.over) return;
      const b=boxNear();
      if (b) sim.request('box',sim.boxes.indexOf(b));
      else if (me.stone && stoneNear()) sim.request('swap');
    },
    onEvent(e){
      if (e.k==='sit') { const s=SITS[e.id]; U('toast',s.name,s.text,5.5); sound('alarm'); }
      else if (e.k==='swave') U('toast','S파 도달','빨간 원이 생긴 곳에 바위가 떨어진다.',3);
      else if (e.k==='zone') U('toast','CO₂가 밀려온다','위쪽 지도의 밝은 구간으로 움직이자.',3.5);
      else if (e.k==='powerMiss') U('toast','지금은 쓸 수 없어',STONES[e.id].desc,3);
      else if (e.k==='answer') {
        U('toast',e.correct?'정답':'오답',e.correct?'보급함이 열렸다.':'8초 뒤에 다시 열 수 있다.',3);
        sound(e.correct?'ok':'zap');
      } else if (e.k==='note' && !found.has(e.id)) {
        found.add(e.id); fresh.push(e.id); store.set('notes',[...found]);
        const n=NOTES.find(q=>q.id===e.id);
        if (n) U('toast','과학 노트에 적었다.',n.t,4.4);
        sound('note');
      }
    }
  };
}
