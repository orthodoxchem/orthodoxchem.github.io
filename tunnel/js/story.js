// 1부 전용 실행기. 한 장면이 대사와 현장 조작을 번갈아 기다린다.
import { G, clamp, store, m } from './const.js';
import { getAnchors } from './anchors.js';
import { createFieldArt } from './story_art.js';
import { chapters as longChapters, STORY_NOTES, script as longScript } from './story_book.js';
import { fourChapters, fourScript, fourStage, flowWater } from './four.js';
export { STORY_NOTES };

// sim의 고정 인덱스 그대로. 전투 모드는 이 명부를 사용하지 않는다.
export const CLASS = '한겨울 홍리안 류시온 고은채 전시우 김하람 장하율 안다온 허준영 박이든 조은결 신유찬 노아인 차민서 정다솔 배소율 윤도겸 민재하 유나래 문가온 남지후 서라온 권도윤 백건우 이채운 양지안 강서준 손예담 임로운 송태린'.split(' ');
export const CENTRAL = [4,22,23,24,25,26,28], REAR = [8,18,19,20,21,27,29];
const initial = () => ({
  aff:30, plan:0, edit:false, broadcast:true, promise:false, rowoon:false, scarf:false,
  hand:false, listen:false, bag:false, envelope:false, careful:true, voice:false, bench:2,
  chance:false, saved:0, hints:0, time:0, moved:0, free:0
});
const aliases = { q6:'pump', q8:'rest', q9:'pump', q10:'bridge', q11:'ending', camp:'ending', stones:'q2' };
const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);

export function createStory(env) {
  const short=!!env.short, chapters=short?fourChapters:longChapters, script=short?fourScript:longScript;
  const names=Object.keys(chapters);
  const resolve=id=>Object.hasOwn(chapters,id)?id:(!short&&aliases[id])||'intro';
  const { engine, api, view, safe, mods, auto } = env;
  let sim, me, pal, art, seq, cp, requested, live = false, visitId = 0;
  const S = {}, F = {}, hud = {};
  const found = new Set(store.get('snotes', []).filter(id => STORY_NOTES.some(n => n.id === id)));
  const U = (fn,...a) => safe(mods().ui, fn, ...a);
  const snd = name => safe(mods().audio,'play',name);
  const ev = (k,o={}) => sim.ev.push({k,...o});
  const clearDialog = () => {
    U('line',null); U('closeChoice'); hud.talk = false; S.lock = false; S.choice = null;
    S.advance = false; S.focus = null;
  };
  function* say(who,text,mood) {
    const id = typeof who === 'number' ? who : CLASS.indexOf(who);
    const actor = sim.ents[id], name = actor ? actor.name : who;
    S.advance = false; S.lock = true; hud.talk = true;
    const relayed = mood==='잔향'||mood==='수신 확인'||mood==='다시 듣기';
    S.focus = !S.framed && !S.ending && !relayed && id > 0 && dist(me,actor) < 7 ? actor : null;
    if(relayed)mood=undefined;
    S.speaker=id;
    if (actor) { actor.talk = clamp(text.length*.07, .65, 3.8); if (mood !== undefined) actor.mood = mood; }
    U('line',name,text,{mood,wait:true,joinPhoto:short&&S.ride==='classPic'}); ev('line',{who:name,text});
    // 같은 키로 타자 출력을 마치고, 대사를 넘기고, 다음 물건까지 잡지 않도록 한다.
    // 보고 있는 줄에서만 기다린다. 닫은 뒤의 첫 조작에는 지연을 두지 않는다.
    const manual=short&&!auto,reply=manual&&S.afterBeats;
    S.afterBeats=false;
    let elapsed=0,ready=reply?.72:manual?.36:.08;
    hud.waitNext=manual;
    do {
      yield; elapsed+=S.dt;
      if(auto&&elapsed>=.09)break;
      if(S.advance){
        S.advance=false;
        if(mods().ui?.lineDone===false){
          U('skipLine');
          if(manual)ready=Math.max(ready,elapsed+.34);
        }else if(elapsed>ready)break;
        // 난간·손등을 두드리던 입력은 이 답신에서만 흘려보낸다.
        // 연타해도 계속 대기 상태에 빠지지 않게 연장에는 끝을 둔다.
        if(reply)ready=Math.max(ready,Math.min(1.54,elapsed+.24));
      }
      hud.waitNext=manual&&elapsed<=ready;
    }while(true);
    hud.waitNext=false;
    U('line',null); S.speaker=-1; S.focus = null; S.lock = false; hud.talk = false;
  }
  function* lines(...rows) {
    for (const row of rows) {
      if (Array.isArray(row)) yield* say(...row);
      else if (row) yield* say(null,row);
    }
  }
  function* choose(id,prompt,options,preferred=0,science=false) {
    if (!options.length || options.length>4) throw Error('선택지 개수 확인 '+id);
    U('line',null); let picked = -1;
    S.lock = true; hud.talk = true; hud.hot = null;
    const pick = i => { if (picked < 0 && Number.isInteger(i) && i>=0 && i<options.length) picked = i; };
    S.choice = {id, n:options.length,pick};
    U('choice',prompt,options,pick,{kind:science?'science':'talk'});
    do {
      yield;
      if (auto) pick(env.autoPick?.(id,preferred,options,{...F}) ?? preferred);
    } while (picked < 0);
    S.choice = null; hud.talk = false; S.lock = false; S.advance = false;
    U('closeChoice'); ev('decision',{id,answer:picked});
    return picked;
  }
  function* wait(seconds, full=false) {
    let t=0, duration=auto && !full ? Math.min(seconds,.15) : seconds;
    while (t<duration) { yield; t+=S.dt; }
  }
  function hints(...tips) { S.tips = tips; hud.hintN = 0; hud.hintMax = tips.length; }
  function clearHint() {
    if(!S.hintFor)return;
    S.hintFor=null; U('hint',0,0,'');
  }
  function lowered(g){return g.low && (me.stance==='sit'||me.stance==='crawl');}
  function hint() {
    if (!S.tips?.length || hud.talk) return;
    const g=S.goal;
    const n = Math.min(hud.hintN,S.tips.length-1);
    let tip=S.tips[n];
    if(short){
      if(!g)return; // 장면 전환 중에는 방금 끝낸 행동의 힌트를 다시 띄우지 않는다.
      const here=nearGoal(g),beat=g.rhythm;
      // 힌트는 물어본 순간의 동작에만 유효하다. 박자와 자세는 같은 목표 안에서도 바뀐다.
      S.hintFor={g,here,tips:S.tips,low:lowered(g),count:beat?.count,rest:beat?.rest,atHint:g.atHint};
      let local=here&&g.atHint;
      if(beat){
        if(!here){
          const where=g.ent?'카트 옆 도윤이한테 돌아가.':'짐 옆 노란 난간에 가까이 가.';
          tip=where+(beat.count===2?' 마지막 한 번만 남았어.':beat.count===1?' 첫 번째는 쳤어. 이어서 두드려.':'');
        }else if(beat.count===1){
          local='한 번 더 두드려. 그다음 한 박자 쉬고 마지막 한 번이야.';
        }else if(beat.count===2){
          local=beat.rest?'두 번 쳤어. ‘마지막’이 뜨면 한 번만 더 두드려.':beat.source+'에 마지막 한 번만 더 두드려.';
        }
      }else if(g.act==='pal'){
        if(!here)local='5호차 유리문 앞으로 돌아가. 문 오른쪽에 물이 새는 관이 있어.';
        else if(n>0&&api?.touch)tip='지원 버튼을 눌러 리안에게 물을 얼려 달라고 해.';
      }else if(!here&&!g.trace&&S.id==='door'&&S.freeze&&g.act==='interact'&&!hud.tug){
        local='리안이 물을 얼린 자리로 돌아가. 거기서 5호차 유리문에 손이 닿아.';
      }else if(g.low&&S.id==='counter'){
        if(!here)local='매점 왼쪽 끝을 돌아 직원 통로 입구까지 가.';
        else local=lowered(g)?'선반 아래 빈틈을 확인해.':api?.touch?'동작에서 앉기를 누른 뒤 사용을 눌러.':'C로 앉고 E로 틈을 살펴봐.';
      }else if(g.low){
        if(!here)local='짐에 조금 더 가까이 붙어. 멀어지면 다시 떨어져.';
        else if(n>0)tip=lowered(g)?'그 자세로 파란 가로핀을 잡아.':'앉거나 엎드려야 파란 손잡이에 손이 닿아.';
      }
      // 거리 안내를 요청해도 도착 후에 볼 단계별 힌트가 소모되지 않는다.
      if(local){
        U('hint',1,1,local);snd('ui');
        const flag=here?'askedHere':'askedAway';
        if(!g[flag]){g[flag]=true;F.hints++;}
        return;
      }
    }
    U('hint',n+1,S.tips.length,tip); snd('ui');
    if(hud.hintN < S.tips.length) { hud.hintN++; F.hints++; }
  }
  function mission(text,steps,tips) {
    const title = chapters[S.id][0];
    hud.quest = {title,text}; hud.steps = steps.map(t=>({text:t,done:false}));
    hints(...tips); ev('quest',{id:S.id,title});
  }
  function step(i) { if(hud.steps[i] && !hud.steps[i].done){ hud.steps[i].done=true; ev('step',{i}); } }
  function note(id) {
    if(found.has(id)) return;
    const n=STORY_NOTES.find(n=>n.id===id);
    if(!n) throw Error('과학 노트 없음 '+id);
    found.add(id);
    if(!auto||env.persistAuto) store.set('snotes',Array.from(found));
    ev('note2',{id});
  }
  function aff(delta,reason) {
    F.aff = clamp(F.aff + delta,0,100); hud.aff = F.aff;
    ev('aff',{d:delta,v:F.aff});
  }
  function take(id,name,sym) {
    if(hud.bag.some(o=>o.id===id)) return;
    hud.bag.push({id,name,sym}); if(S.id!=='intro'&&S.id!=='q1')U('toast',name,'가방에 넣었다.',2.2);
  }
  function shift(e,x,y,dir=0) {
    e.x=x; e.y=y; e.dir=dir; e.vx=e.vy=e.kx=e.ky=0;
    e.c.ax=x+Math.cos(dir); e.c.ay=y+Math.sin(dir);
  }
  function npc(id,behavior={}) {
    const e=sim.ents[id]; e.ai.s={mode:'stay',...behavior}; e.ai.path=null; e.ai.t=0;
  }
  function put(id,x,y,pose=null,dir) {
    const e=sim.ents[id];
    if(sim.block(x,y)) { const p=sim.near(x|0,y|0); x=p.x;y=p.y; }
    shift(e,x,y,dir??Math.atan2(me.y-y,me.x-x)); npc(id);
    e.pose=pose; e.mood=null; e.lookId=-1;
  }
  function follow() { pal.pose=null; pal.lookId=0; npc(1,{mode:'follow',who:0,keep:1.65}); }
  function sendRear() {
    put(1,113.5,16.5); pal.stone='cold'; S.remote=true;
  }
  function moveVolunteer(bit) {
    const id = bit===1?8:19;
    put(id,bit===1?67.5:73.5,16.5,'sit');
    F.moved|=bit;
  }
  function gather(final=false) {
    // 사다리 앞은 민서·도윤과 다음 장면의 은결이까지 쓴다. 다온이도 뒤쪽 줄에 앉힌다.
    // 휴식 장면을 저장점에서 열면 겨울의 시작점이 하람의 자리와 겹친다.
    if(!final&&Math.hypot(me.x-74.42,me.y-21.48)<1) shift(me,73.3,21.48);
    const slots=[];
    for(let c=0;c<12;c++) for(let r=0;r<4;r++){
      const x=79.85+c*1.08+(r%2)*.23, y=20.45+r*1.02;
      if(!sim.block(x,y,.4)) slots.push([x,y]);
    }
    for(let i=2;i<30;i++){
      const [x,y]=slots[i-2];
      put(i,x,y,i%4?'sit':null,Math.PI);
      sim.ents[i].saved=true;
    }
    // 건우는 판 앞에서, 도겸은 경사로에서 대기한다. 리안과 하람의 엔딩 위치를 비워 둔다.
    put(23,77.58,19.35); put(16,77.46,23.16);
    if(final) F.saved=28;
    hud.saved=F.saved;
    if(!final) { for (const e of sim.ents) e.saved=false; }
  }
  function startStage(id) {
    const n=names.indexOf(id), past=name=>n>=names.indexOf(name);
    const [_,x,y,angle] = chapters[id];
    shift(me,x,y,angle||0); view.yaw=me.dir; view.pitch=-.035;
    put(1,x+1.65,y+.2,null,Math.PI);
    for (const [i,e] of sim.ents.entries()) {
      e.name=CLASS[i]; e.pose=e.mood=null; e.hp=100; e.scd=e.act=e.slow=e.burn=e.root=e.foe=e.stun=0;
      e.down=e.saved=e.inactive=false; e.stone=null; e.lookId=-1; e.talk=0; e.alive=true;
    }
    if(short){fourStage({S,F,sim,me,put,npc,follow,view},id);return;}
    // 실제 열차 평면의 통로와 좌석 사이. 주연도 먼 객차의 숫자에 포함된다.
    [[5,37.36,16.14],[6,36.64,18.69],[16,44.5,16.5],[2,45.25,18.52],
     [13,51.45,16.6],[3,56.4,16.4],[9,59.5,17.5],[10,55.5,18.4],[7,51.5,14.5],
     [11,35.68,18.64],[12,43.71,18.94],[14,45.32,19.4],[15,59.5,14.4],[17,60.45,17.5],
     [4,66.5,14.35],[22,65.5,15.4],[23,66.4,16.55],[24,71.5,14.5],
     [25,73.47,16.74],[26,67.4,15.5],[28,73.63,14.45]]
      .forEach(([i,a,b])=>put(i,a,b,({5:'hold',11:'crouch',14:'sit',9:'crouch',15:'sit',28:'crouch',24:'sit'})[i]||null));
    for(const [a,b] of [[6,11],[11,6],[2,14],[14,2],[5,0],[12,16],[7,13],[3,9],[10,3],[15,17],[22,23],[24,28]])sim.ents[a].lookId=b;
    sim.ents[16].dir=-1.35;
    npc(16,{aim:{x:45.65,y:14.69}});
    const back=[[110.63,15.42],[111.52,17.76],[112.55,15.24],[112.5,18.34],[118.66,18.39],[119.65,17.19],[119.36,14.93]];
    REAR.forEach((i,j)=>put(i,...back[j],j===1?'crouch':j===4?'sit':null,j<4?.23:Math.PI));
    if(past('q3')) { me.stone='float'; pal.stone='cold'; }
    if(past('gang')&&!past('rest')) sendRear();
    else if(past('q1')) follow();
    if(past('rest')) { gather(past('bridge')); S.remote=false; }
    if(!past('rest')&&F.moved) for(const bit of [1,2]) if(F.moved&bit) moveVolunteer(bit);
    if(past('gang')&&!past('rest')) put(13,62.1,16.9);
    // 원래 투척 조작도 유지한다. 필요한 증거물은 던지거나 잃어도 친구와 대조할 수 있다.
    const loose=[
      ['pen',37.5,16.6,'q1'],['ruler',50.6,17.35,'q2'],
      ['comp',56.9,16.5,'radio'],['bball',61.6,16.45,'q5']
    ];
    for(const [item,x,y,until] of loose) {
      if(!past(until)&&sim.has(me,item)<0)sim.picks.push({x,y,k:'item',id:item,n:1});
    }
    S.power = past('q3')? .75:1;
  }
  function target(p) {
    if(typeof p==='number') { const e=sim.ents[p]; return {x:e.x,y:e.y,h:1.1,ent:e}; }
    if(typeof p==='string') {
      const a=S.A[p];
      // 서랍과 기계 바로 앞의 걸을 수 있는 바닥을 목적지로 한다.
      return {x:a.x+a.fx*.88,y:a.z+a.fz*.88,h:a.h};
    }
    return {x:p[0],y:p[1],h:p[2]??1};
  }
  function* visit(p,label,options={}) {
    const g={...target(p),id:++visitId,label,act:options.act||'interact',r:options.r??1.7,low:!!options.low,face:options.face,accept:options.accept};
    if(short)Object.assign(g,{reason:options.reason,place:options.place,arrival:options.arrival,
      pass:!!options.pass,rhythm:options.rhythm,atHint:options.atHint,away:options.away});
    if(sim.block(g.x,g.y)&&!g.ent) {
      const q=sim.near(g.x|0,g.y|0); g.x=q.x; g.y=q.y;
    }
    S.goal=g; S.used=false; S.lock=false; S.advance=false; hud.hot=null;
    if(options.tips) hints(...options.tips);
    const old=hud.quest?.text;
    while(!S.used) {
      if(g.ent){g.x=g.ent.x;g.y=g.ent.y;}
      const active=options.tick?.(g,S.dt);
      if(short&&active===false){S.goal=null;hud.hot=null;return false;}
      if(g.pass&&nearGoal(g))break;
      // 목표 바로 앞에서 마지막 걸음보다 먼저 누른 조사. 같은 목표·시야·거리일 때만 한 번 받아들인다.
      if(g.arriving>0){
        g.arriving-=S.dt;
        if(g.arriving>=-1e-8&&nearGoal(g))break;
        if(g.arriving<=0)U('toast',g.label,'표시된 곳까지 조금만 더 가까이 와.',1.4);
      }
      if(g.act==='float' && sim.floating(me) && dist(me,g)<=g.r) {
        if(options.autoRise) break;
        g.label=options.raised||'떠 있는 동안 기록하기';
      } else g.label=label;
      if(hud.quest&&options.help) hud.quest.text=options.help;
      yield;
    }
    if(hud.quest&&old) hud.quest.text=old;
    S.goal=null; hud.hot=null; S.used=false;
    ev('inspect',{id:S.id,label}); if(!short)snd('pick');
    return true;
  }
  // 실제 시점과 이동으로 계기를 돌린다. E로 고정, R로 측정 간격을 좁힌다.
  function* dial(kind, label, from, target, tolerance, onMove, fail, extra={}) {
    const origin=[me.x,me.y], home=view.yaw, old=hud.quest.text;
    let value=from, fine=false, attempts=0, idle=0;
    const care=kind==='shelter'||kind==='dressing'; S.dial={kind, value,target,tolerance,care}; S.nudge=0; S.used=false;
    const g={x:me.x,y:me.y,h:1,id:++visitId,label,act:'dial',r:2};
    if(short){g.reason=extra.reason;g.place=extra.place;}
    S.goal=g; S.lock=false;
    while(true){
      const dx=me.c.mx,dy=me.c.my;
      // 이동키/스틱의 좌우 성분 또는 화면 끌기의 각도. 플레이어는 장비 앞에 고정.
      const dir=-Math.sin(home)*dx+Math.cos(home)*dy;
      idle=Math.abs(dir)+Math.abs(view.yaw-home)>.01?0:idle+S.dt;
      if(idle>12){
        U('toast',short?label:care?'위치 맞추기':'장비 조절',short?extra.guide:'A·D 또는 왼쪽 스틱으로 움직여. R로 미세 조절, E로 확정.',4);
        idle=0;
      }
      value=clamp(value+S.nudge+(fine?.22:.68)*(dir*S.dt+(view.yaw-home)*1.4),0,1);
      S.nudge=0; shift(me,...origin,home); view.yaw=home;
      if(S.toggle){ fine=!fine; S.toggle=false; }
      S.dial.value=value; S.dial.fine=fine;
      onMove(value,attempts);
      g.label=label+(fine?' · 미세':'')+(short||care?'':' 고정');
      hud.quest.text=extra.guide || 'A·D 또는 드래그로 조절 · ← → 한 칸씩 · R 미세 조절 · E 고정';
      if(S.used){
        S.used=false;
        const aligned=extra.accept?extra.accept(value):kind==='surface'?Math.round(value*15)>=12:kind==='pumpA'||kind==='pumpB'?Math.round(value*25)===Math.round(target*25):Math.abs(value-target)<=tolerance+1e-8;
        if(aligned){
          value=target; onMove(value,attempts); break;
        }
        attempts++; S.dial.attempts=attempts;
        U('toast',care?'위치 조절':kind==='hatch'?'손 위치 바꾸기':kind==='tow'||kind==='relief'?'차민서':'다시 측정',fail(value),3.5);
        if(attempts>=2) hint();
      }
      yield;
    }
    S.goal=null; S.toggle=false; hud.hot=null; hud.quest.text=old;
    const prior=S.lock; S.lock=true;
    ev('measured',{kind,value,attempts}); if(!care)snd('cloth'); yield* wait(.45);
    S.dial=null;S.lock=prior;
  }
  function* animate(seconds,draw,hold=true) {
    const lock=S.lock; if(hold) S.lock=true;
    const duration=auto?Math.min(seconds,.3):seconds;
    let t=0;
    while(t<duration) { draw(t/duration); yield; t+=S.dt; }
    draw(1); S.lock=lock;
  }
  function record(id,progress=false) {
    const snapshot={version:3,name:id,title:chapters[id][0],aff:F.aff,time:F.time,hints:F.hints,flags:{...F},
      bag:hud.bag.map(v=>({...v})),inv:me.inv.map(v=>v?{...v}:null)};
    cp=snapshot;
    if(!auto||env.persistAuto) store.set(short?'four':'cp',snapshot);
    if(!progress)ev('checkpoint',{id});
  }
  function* run(from) {
    if(short) S.lock=false;
    const tools={sim,me,pal,S,F,hud,engine,api,view,art,auto,mods,safe,ev,U,snd,shift,npc,put,follow,sendRear,moveVolunteer,gather,
      say,lines,choose,wait,step,hints,hint,mission,visit,dial,animate,note,aff,take,found,record};
    const game=script(tools);
    for(let i=names.indexOf(from);i<names.length;i++){
      const id=names[i]; S.id=id; S.goal=null; S.dial=null; S.focus=null;
      hud.hot=null; hud.quest=null; hud.panel=null; hud.steps=[]; hud.hintN=0; S.tips=[]; art.clear();
      record(id);
      yield* game[id]();
      S.retrying=false;
      ev('solve',{id});
      // api.surface()가 다음 모드를 동기적으로 열 수도 있다.
      if(S.ending) break;
      if(!short&&env.afterChapter){
        art.clear(); hud.panel=null;
        const extra=env.afterChapter(id,tools);
        if(extra) yield* extra;
      }
    }
  }
  function reset(s,stageOnly=false) {
    clearHint();
    cleanup(); sim=s; me=sim.me; pal=sim.ents[1];
    const save=flow.save, from=resolve(requested || save?.name);
    if(!stageOnly) { requested=null; flow.save=null; }
    Object.keys(F).forEach(k=>delete F[k]); Object.assign(F,initial(),save?.flags||{});
    Object.assign(F,{aff:save?.aff??F.aff,time:save?.time??F.time,hints:save?.hints??F.hints});
    for (const k in S) delete S[k];
    Object.assign(S,{A:getAnchors(s),flags:F,lock:false,waveCd:0,dt:0,eye:0,goal:null,focus:null,hintsUsed:F.hints});
    Object.assign(hud,{chapter:'1부. 나 아직 안 탔어',quest:null,steps:[],aff:F.aff,air:null,timer:null,
      saved:F.saved,total:28,talk:false,waitNext:false,palReady:false,palCd:0,hintN:0,hintMax:0,hot:null,panel:null,bag:save?.bag?.map(o=>({...o}))||[]});
    sim.downed=null; sim.haz.fill(0); sim.zone.L=0; sim.zone.R=G.W; sim.zone.phase='story';
    sim.picks.length=0; me.inv=Array.from({length:4},(_,i)=>save?.inv?.[i]?{...save.inv[i]}:null);
    startStage(stageOnly?'intro':from);
    if(short){hud.chapter='터널 탈출';hud.four=true;hud.total=3;hud.knock=hud.beats=hud.tug=hud.lift=null;}
    safe(mods().world,'setBreaker',true); safe(mods().world,'setHatch',false);
    if(stageOnly) return;
    clearDialog(); U('fade',0,.4);
    if(short) S.lock=true; // 첫 프레임의 시퀀스 시작 전까지 이동을 막는다.
    art=createFieldArt(engine,sim,view); live=true;
    seq=run(from);
  }
  // 가까이서 나를 볼 수 있는 한 사람만 답한다.
  function greeting(dt) {
    S.waveCd=Math.max(0,(S.waveCd||0)-dt);
    if(S.waveCd||S.lock||S.ride||hud.talk||!S.goal||me.gesture!=='wave'||me.gestureT<1.18)return;
    const fx=Math.cos(view.yaw),fy=Math.sin(view.yaw);
    let other=null,score=6;
    for(const e of sim.ents){
      if(e===me||!e.alive||e.down||e.foe||e.stun>0||e.pose==='hold'||e.pose==='crouch'||e.talk>0)continue;
      const dx=e.x-me.x,dy=e.y-me.y,d=Math.hypot(dx,dy),dot=(dx*fx+dy*fy)/(d||1);
      if(d>5||dot<.72||!sim.los(me.x,me.y,e.x,e.y))continue;
      const weight=d+5*(1-dot);
      if(weight<score){other=e;score=weight;}
    }
    if(!other)return;
    S.waveCd=4;sim.gesture(other,'wave');
    const response={
      홍리안:'응. 이번엔 봤어.',류시온:'여기. 나도 보여?',고은채:'응, 뒤쪽도 확인했어.',
      김하람:'이번엔 안 잘렸어. 다 봤어.',차민서:'나 여기 있어. 너도 잘 보여.',
      백건우:'나 양손 다 비었어. 뭐 들 거 있어?',권도윤:'응, 기다릴게.'
    };
    U('toast',other.name,response[other.name]||'여기 있어, 겨울아.',1.8);
  }
  function nearGoal(g,from=me){
    if(!g)return false;
    const d=dist(from,g);
    if(d>g.r)return false;
    if(d<.39||g.act==='dial')return true;
    const k=1-.38/d;
    return sim.los(from.x,from.y,from.x+(g.x-from.x)*k,from.y+(g.y-from.y)*k);
  }
  function update(dt,ctx) {
    if(!live) return;
    S.dt=dt; S.cineDt=ctx?.cineDt||dt; F.time+=dt;
    if(short&&S.blur){
      // 쓰러진 위치에서 리안의 손을 찾는 동안에는 시선만 움직인다.
      const [,x,y]=chapters.intro;
      shift(me,x,y,view.yaw);
    }
    if(!short&&S.gate && me.x>63.70 && me.x<65.5 && me.y>14.65 && me.y<16.42){
      me.x=63.70; me.vx=me.kx=0;
    }
    if(sim.downed){flow.retry(); return;}
    if(short&&flowWater(S,dt,api,snd,U)){
      const at=S.id,failures=(F.failedAt===at?F.failures||0:0)+1;
      const resumeCart=S.cartReady?{strap:F.strap}:null;
      const resumeHatch=S.dial?.kind==='hatch'?S.resumeHatch||S.hatchStart:null;
      const safePoint=S.safePoint,blocked=S.flood.blocked;
      flow.retry(); F.failures=failures;F.failedAt=at; S.retrying=true;S.resumeCart=resumeCart;
      S.resumeHatch=resumeHatch;S.safePoint=safePoint;
      const where=resumeHatch?'사다리 맨 위':resumeCart?'카트 앞':safePoint?.kind==='lift'?'민서 앞':['step','counter'].includes(safePoint?.kind)?safePoint.place:safePoint?.kind==='rail'?'정비로 이동등 앞':safePoint?'도윤을 구한 자리':'직전 지점';
      const bonus=failures-(resumeHatch?.prior??safePoint?.prior??0);
      U('toast',blocked,where+'에서 다시 시작해.'+(bonus<=3?' 10초를 더 벌었어.':''),3);
      // reset 직후 dt는 0이다. 카메라가 장 시작 좌표를 그리기 전에 아래에서 구조 지점까지 복원한다.
    }
    if(short&&S.flood?.lost){clearHint();hud.hot=null;art.hideRoute();return;}
    if(seq?.next().done) seq=null;
    S.rearScene?.update(dt);
    S.stepScene?.update(dt);
    S.counterScene?.update(dt);
    if(!live) return;
    const g=S.goal;
    if(g&&!hud.talk) {
      const d=dist(me,g), near=nearGoal(g);
      const visible=art.route(g,dt,near,S.flood);
      hud.hot={x:visible.x,z:visible.y,y:engine.heightAt(visible.x,visible.y)+m(visible.h??.4),
        near,guided:g.act!=='dial',key:g.act==='pal'?'R':g.act==='float'&&!sim.floating(me)?'Space':'E',
        label:near?g.arrival||g.label:(visible.turn||'')+g.label+' · '+Math.ceil(d*.75)+'m',id:g.id};
    } else { hud.hot=null; art.hideRoute(); }
    const asked=S.hintFor;
    if(asked&&(!g||asked.g!==g||asked.tips!==S.tips||asked.here!==hud.hot?.near||asked.low!==lowered(g)
      ||asked.count!==g.rhythm?.count||asked.rest!==g.rhythm?.rest||asked.atHint!==g.atHint))clearHint();
    if(!short)greeting(dt);
    art.update(dt);
    S.pipe?.update(dt,S.freeze||0);
    if(short){hud.flood=S.flood;hud.scene=S.id;}
    hud.instrument=!!S.dial;
    hud.hideNames=!!(S.lock||S.counting||S.transport);
    hud.palReady=pal.stone==='cold'||S.remote; hud.palCd=0;
    hud.aff=F.aff; hud.saved=F.saved; hud.remote=!!S.remote; S.hintsUsed=F.hints;
    ctx.story=hud;
  }
  function interact() {
    if(hud.talk){ S.advance=true; return; }
    const g=S.goal;
    if(!g||S.lock) return;
    if(!nearGoal(g)){
      const closing=(g.x-me.x)*me.vx+(g.y-me.y)*me.vy;
      if(short&&g.act==='interact'&&!g.pass&&!g.accept&&!g.rhythm&&!g.low&&!g.other&&!g.away&&
        closing>.04&&dist(me,g)<=g.r+.21&&dist(me,g)>g.r){
        g.arriving=.12;return;
      }
      if(!g.away?.())U('toast',g.label,'바닥의 표시를 따라 조금 더 가까이 와.',1.5);
      return;
    }
    if(g.pass||S.used)return;
    if(g.low&&me.stance!=='sit'&&me.stance!=='crawl'){
      U('toast','아래 틈을 봐야 해',short&&api?.touch?'앉기를 누른 뒤 사용을 눌러.':'C로 앉거나 Z로 엎드린 뒤 E를 눌러.',2.6);return;
    }
    if(g.act==='float'&&!sim.floating(me)){
      // 터치의 행동 버튼도 같은 부양을 실행한다. 스페이스와 동일한 재사용 시간.
      if(me.scd<=0) sim.power(me);
      else U('toast','다시 뜨기까지',Math.ceil(me.scd)+'초',1);
      return;
    }
    if(g.accept&&!g.accept(g))return;
    S.used=true;
  }
  function cleanup(){
    if(live)safe(mods().audio,'stopScene');
    S.pipe?.dispose(); S.pipe=null;
    S.rearScene?.dispose();S.rearScene=null;
    S.stepScene?.dispose();S.stepScene=null;
    S.counterScene?.dispose();S.counterScene=null;
    S.collapse?.dispose(); S.collapse=null;
    live=false; seq=null;
    art?.dispose(); art=null;
  }
  const flow={
    S,hud,found,nearGoal,notes:STORY_NOTES,reset,update,cleanup,save:null,
    get lock(){return !!S.lock;}, get focus(){return S.treat?sim.ents[S.treat]:S.focus;}, get choice(){return S.choice;},
    get power(){return S.ending?1:S.power??1;}, get eyeOffset(){return S.eye||0;},
    get goal(){return S.goal;}, get startAt(){return requested;},set startAt(v){requested=v;},
    next(){S.advance=true;}, interact,hint,
    pal(){
      if(S.lock||hud.talk) return;
      if(S.dial?.kind==='relief'){
        const d=S.dial;
        U('toast','홍리안',d.settling?'물살이 줄어든다!':d.ready?'이제 내려놔! 받침이 나왔어.':'아직 물이 너무 세! 받침이 나올 때까지 띄워 줘.',1.65);
        return;
      }
      if(S.dial){S.toggle=true; return;}
      if(S.goal?.act==='pal') interact();
      // 1부에서는 R과 힌트가 별도 버튼이다. 리안에게 말을 걸어도 힌트를 소모하지 않는다.
      else if(short&&S.goal) U('toast','리안에게 부탁하기',api?.touch?'목표에 지원이 뜰 때 눌러.':'목표에 R이 뜰 때 눌러.',1.6);
      else if(S.goal) hint();
    },
    onEvent(e){if(e.k==='use'&&e.e===me) S.usedItem=e.id;},
    retry(){
      if(!cp) return;
      if(S.ending) safe(mods().ending,'hide');
      flow.save=cp; requested=cp.name; reset(sim);
    },
    jump(id){requested=id; flow.save=null; reset(sim);},
    stage(s){
      reset(s,true);
      const x=s.cars[3].x0-7.5;
      shift(me,x,22.6); put(1,x+2.55,23.25,null,Math.PI+.12); pal.lookId=0;
    }
  };
  return flow;
}
