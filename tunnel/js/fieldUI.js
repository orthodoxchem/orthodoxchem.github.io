import {ringPanel} from './deskBell.js';
import {cases} from './relayCases.js';
import {takeSupply,reviveSupply,catchControl,catchCue,flowCatch} from './ridgeCatch.js';
import {createFieldWorld} from './fieldWorld.js';
import {floorFor,onPoint} from './fieldFloor.js';
import {expedition,pockets} from './fieldGame.js';
import {vec,dirs,block,effects,crossings,items,makeMap,move,toolsFor,routeOffer,supplyOutlook,floatPlank} from './fieldRoute.js';

const txt=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pad=n=>String(n).padStart(2,'0');
const btn=(id,label,cls='',extra='')=>`<button type="button" data-go="${id}" class="${cls}" ${extra}>${label}</button>`;
const row=(...parts)=>'<div class="flex">'+parts.join('')+'</div>';
const homeButton=()=>btn('home','여정 보기'),playButton=()=>btn('play','현장으로','primary');
const arrows=['↑','→','↓','←'];
const marker=(map,s,k)=>s.floor?.focus===k?s.floor.marker:map.labels[k];
// 안내창과 현장 단면도는 실제 호스가 사용하는 공통 높이를 읽는다.
function siphonPanel(p){
 if(!p)return '';
 const line=y=>+(143-y*68).toFixed(1);
 const a=line(p.top),b=line(p.receiving),hi=line(p.crest),lo=line(p.intake),out=line(p.out);
 const desc=(p.primed?'호스에 물이 찼다.':'호스에 공기 방울이 있다.')+' 흡입구는 물속에, 최고점은 두 수면보다 위에 있다. 토출구는 출구 쪽 수면'+
   (out===a?'과 높이가 같다.':out>a?'보다 낮다.':'보다 높다.');
 const hose=`M74 ${lo} V${hi+16} Q74 ${hi} 90 ${hi} H206 Q222 ${hi} 222 ${hi+16} V${out}`;
 return `<svg viewBox="0 0 320 148" style="display:block;width:100%;height:auto" role="img" aria-label="${desc}">
 <rect width="320" height="148" rx="12" fill="#0a2133"/>
 <path fill="#16699a" d="M12 129V${a}H102V129ZM128 129V${b}H308V129Z"/>
 <path stroke="#719cb7" stroke-width="3" fill="none" d="M12 48V129H102V48 M128 87V129H308V87"/>
 <path stroke="#9befff" stroke-width="2" d="M12 ${a}H102 M128 ${b}H308"/>
 <path stroke="#9befff" stroke-dasharray="5 4" d="M104 ${a}H226"/>
 <path stroke="#537d95" stroke-width="11" fill="none" d="${hose}"/>
 <path stroke="${p.primed?'#82f5ee':'#122d40'}" stroke-width="5" fill="none" d="${hose}"/>
 ${p.primed?'':'<path d="M91 29H182" stroke="#f3f0ca" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 13"/>'}
 <path stroke="#ffcc78" stroke-width="6" d="M64 ${lo}H84 M212 ${out}H232"/>
 <g fill="#e9f7ff" font-size="14" font-weight="600">
 <text x="143" y="18" text-anchor="middle">최고점</text>
 <text x="16" y="${a-7}" fill="#9befff">수면</text>
 <text x="60" y="${lo+5}" text-anchor="end">흡입구</text>
 <text x="238" y="${out+4}" fill="#ffda97">토출구</text>
 <text x="58" y="144" text-anchor="middle">출구 쪽</text>
 <text x="218" y="144" text-anchor="middle">받는 수조</text></g></svg>`;
}

// 가방을 향할 때와 작업대 밖에서는 수첩을 접는다. H에서도 같은 두 기록을 보여 준다.
function claimPanel(c){
 if(!c)return '';
 const n=c.n,one=n>=3||c.first==='in',two=n>=3||c.first==='out';
 const choose=n===6,first=choose?'08:15':'접수표',last=choose?'08:50':'반환표';
 const box=(name,lead,line,on)=>'<div style="flex:1;min-width:0;padding:4px 1px;border-radius:6px;background:'+
   (c.here===name?'#65502a':on?'#15504b':'#183447')+'"><b style="display:block;font-size:13px;color:#fff1c8">'+
   lead+'</b><span style="font-size:12px;color:#edfff7">'+line+'</span></div>';
 const title=!n?'17번 · 학교 깃발':n===1?'17번 · 둘 다 확인':n===2?'17번 · 남은 장부':
   n===3?'17번 · 쪽지 앞면':n===4?(c.map?'배달 지도와 대조':'옆에서 도장 비추기'):n===5?'17번 · 반쪽 해':'17번 · 어느 녹음?';
 const label=n===3?'손글씨 인화지':n===4?'번진 도장':n===5?'반환표와 일치':c.tried?'08:15엔 깃발만':'';
 return '<section style="background:#081c29f7;padding:5px;border-radius:9px;text-align:center;line-height:1.36;color:#a4f3e5;font-size:13px">'+
  title+'<div style="display:flex;gap:4px;margin-top:3px">'+
  box(choose?first:'접수대',(choose||n===1?'서 · ':'')+first,choose?'방송':one?'08시 10분':'미확인',one)+
  box(choose?last:'반환대',(choose||n===1?'북 · ':'')+last,choose?'방송':two?'08시 45분':'미확인',two)+
  '</div>'+(label?'<div style="margin-top:3px">'+label+'</div>':'')+'</section>';
}

function chart(map,s,aim,plan){
 const picks=s.floor?.focus===aim?s.floor.picks:null;
 const trail=picks?[]:plan.steps,stops=new Map();
 const closed=new Set(s.floor?.blocked?.map(([x,z])=>x+z*map.w));
 let x=s.x,z=s.z;
 for(const k of trail||[]){x+=vec[k][0];z+=vec[k][1];stops.set(x+z*map.w,k);}
 const sketch=map.day===1&&map.site===0&&s.scan&&!map.oldLanding&&!s.visited.includes('B');
 let svg=`<svg viewBox="0 0 ${map.w*20} ${map.h*20+(sketch?46:0)}" role="img" aria-label="길찾기 지도${sketch?'. B 착륙대 옆면. 왼쪽부터 물, 돌 홈, 회전축.':''}">`;
 s.tiles.forEach((line,r)=>[...line].forEach((c,i)=>{
   const key=i+r*map.w,me=i===s.x&&r===s.z,route=stops.has(key);
   const door=s.trail?.x===i&&s.trail?.z===r||s.cut?.x===i&&s.cut?.z===r;
   const shut=closed.has(key);
   const show=s.scan||route||door||shut||Math.abs(i-s.x)+Math.abs(r-s.z)<=5||map.labels[c];
   if(!show)return;
   const wet=s.level[key]<s.water&&!s.repairs?.[i+','+r];
   const goal=picks?picks.some(([x,z])=>i===x&&r===z):s.floor?.focus===aim?s.floor.point[0]===i&&s.floor.point[1]===r:c===aim;
   const col=me?'#91eed7':shut?'#963c36':goal?'#ffbc71':door?'#22695c':c==='#'?'#192636':block[c]?(route?'#cc5838':'#7b4145'):wet?'#275f83':'#355261';
   const sym=me?arrows[s.dir]:shut?'×':goal?'◎':door?'◇':s.visited.includes(c)?'✓':map.labels[c]&&c!==aim?txt(c):block[c]?c:route?'•':'';
   svg+=`<rect x="${20*i}" y="${20*r}" width="19" height="19" rx="2" fill="${col}"/>`;
   if(goal&&picks)svg+=`<rect x="${20*i}" y="${20*r}" width="19" height="19" rx="2" fill="none" stroke="#ffbc71" stroke-width="2"/>`;
   if(sym)svg+=`<text x="${20*i+9.5}" y="${20*r+14}" fill="${me||c===aim?'#10212a':'#e6f6ee'}" text-anchor="middle" font-size="14" font-weight="800">${sym}</text>`;
 }));
 if(sketch)svg+=`<g transform="translate(0 ${map.h*20+1})" fill="#edf9f6" font-size="13" font-weight="700">
   <rect width="259" height="44" rx="4" fill="#0a2b3a"/>
   <text x="6" y="18">B 착륙대</text><text x="6" y="35">옆면도</text>
   <path d="M76 6H249M76 22H133M159 22H249" stroke="#e8bb6a" stroke-width="3"/>
   <path d="M82 16q6 -6 12 0t12 0t12 0" stroke="#77d9ff" stroke-width="3" fill="none"/>
   <path d="M131 20v6h29v-6" fill="none" stroke="#6aedce" stroke-width="3"/>
   <path d="M201 6L190 22H212Z" fill="#bad1d9"/>
   <g text-anchor="middle"><text x="99" y="39" fill="#77d9ff">물</text><text x="146" y="40" fill="#6aedce">돌 홈</text><text x="201" y="39">회전축</text></g>
 </g>`;
 return `<div class="mini">${svg}</svg><div class="legend"><b class="amber">◎ ${txt(marker(map,s,aim))}</b><span>• ${plan.gate?'지름길':'일반 경로'}</span>${closed.size?'<span class="amber">× 통행 불가</span>':''}${s.trail||s.cut?'<span class="accent">◇ 열린 샛문</span>':''}${Object.entries(map.labels).filter(([c])=>c!==aim&&!s.visited.includes(c)).map(([c,t])=>`<span>${txt(c)} ${txt(t)}</span>`).join('')}</div></div>`;
}
const memories=f=>Object.values(f||{}).map(v=>'<p class="clue">'+txt(v.memory)+'</p>').join('');
const inventory=s=>'능력 '+s.cell+'회 · 구조판 '+s.bridge+'개';
const pocket=day=>`<p class="clue"><b>가방 속 이야기　·　${txt(pockets[day-1][0])}</b><br>${txt(pockets[day-1][1])}</p>`;
const target=s=>s.detour&&!s.visited.includes('P')?'P':s.focus;
const radioSide=(map,s)=>map.day===14&&map.site===0&&s.floor?.focus==='B'&&s.floor.q.stage>=2
  &&target(s)==='B'&&s.z===4&&s.x>=13&&s.x<=15;
// 지도, H, 현장 안내는 같은 목적지와 장애물 선택을 사용한다.
function directions(map,s,k=target(s)){
 const {direct,fast}=crossings(map,s,k),plan=(s.shortcut===k&&fast)||direct;
 const way=plan.steps,d=way[0],relative=(d-s.dir+4)%4;
 let n=0;
 while(n<way.length&&way[n]===d)n++;
 const turn=!n?'':s.mode==='first'&&radioSide(map,s)&&d%2?(d===1?'→ 오른쪽':'← 왼쪽')+' 옆걸음 '+n+'칸':s.mode==='first'?['↑ 전진 '+n+'칸','오른쪽으로 돌기','↓ 뒤로 '+n+'칸','왼쪽으로 돌기'][relative]:arrows[d]+' '+dirs[d]+' '+n+'칸';
 const dest=marker(map,s,k);
 return {k,direct,fast,plan,dest,route:turn?turn+'　·　'+dest+'까지 '+plan.cost+'걸음':dest+' 도착'};
}
// 지금 우회해도 이 현장 전체를 일반 경로로 걸어 나갈 수 있는지 확인한다.
function supplyAdvice(map,s){
 const q=supplyOutlook(map,s,floorFor(map));
 if(!q)return s.floor&&s.step?'<br>장치 조작 중에는 복귀 지점까지 계산해. 출구까지의 걸음은 달라질 수 있어.':'';
 if(!q.blocked)return q.spare<7?'<br><b class="amber">가방 경유 시 '+(q.spare?'출구까지 여유 '+q.spare+'걸음':'마지막 걸음에 출구 도착')+'</b>':'';
 const place=q.blocked==='>'?'출구':map.labels[q.blocked];
 const destination=place+(q.blocked==='F'?'한테':'에');
 const advice=q.after?map.viaduct&&q.after==='B'?'서랍을 열고 나서 가방을 챙기자.':
   q.after===s.floor?.focus?'발판을 다 건넌 뒤 가방을 챙기자.':map.labels[q.after]+'에 들른 뒤 가방을 챙기자.':
   q.plain!=null?'가방을 건너뛰면 출구까지 갈 수 있어.':'지도에서 지름길을 찾아보자.';
 return '<br><b class="amber">'+txt('지금 가방을 챙기면 일반 경로로는 '+destination+' 가기 전에 물이 차. '+advice)+'</b>';
}
// 줄을 놓거나 짐에서 손을 떼면 돌아갈 위치가 바뀐다. 가방을 경유한 뒤의 실제 안내 지점을 미리 계산한다.
function throughPack(map,s,steps){
 const copy=structuredClone(s),cfg=copy.floor&&floorFor(map);
 for(const d of steps){
   move(map,copy,d);
   if(copy.lost)return '도착 전 침수';
   if(cfg&&copy.floor.focus===copy.focus)Object.assign(copy.floor,cfg.view(copy.floor.q,map,copy));
 }
 const after=crossings(map,copy).direct;
 const changed=copy.floor?.focus===s.focus&&copy.floor.point.some((v,i)=>v!==s.floor.point[i]);
 return (copy.spent-s.spent+after.cost)+'걸음'+(changed?' · '+copy.floor.marker+' 복귀':'')+(after.loses?' · 침수 위험':'');
}
export function createFields({root,store,engine,api,chars,onTitle,ending}){
 const powerName=c=>floatPlank(game.map,game.s,c)?'겨울의 널판 부양':c==='X'?'겨울의 부양':c==='~'?'리안의 결빙':'도윤의 진동 억제';
 const viaGate=g=>block[g.c][0]+' · '+g.tools.map(t=>t==='board'?'구조판 1개':powerName(g.c)+' 1회').join(' 또는 ');
 const $=sel=>root.querySelector(sel);
 let game,world,live=false,page='',day=1,raf=0,last=0,dirty=true,under='',showHint=false,hold=null,nextMove=0,notice='',noticeAt=0,turn=0;
 // 출구 안내는 이 화면에만 남는다. 각 칸의 비용과 진행 상황은 직접 걸을 때처럼 저장한다.
 let escort=null;
 function exitRoad(known){
   const {s,map}=game;
   if(!s||s.focus!=='>'||s.lost||s.done||s.floor||s.rescue||s.detour||s.shortcut==='>'||
      map.order==='CAFB>'||map.day===13&&map.site===4||map.day===14&&map.site===5||
      !s.visited.includes('F')||s.tiles[s.z][s.x]==='P'&&!s.visited.includes('P'))return null;
   const r=known||crossings(map,s).direct;
   // 마지막 한 걸음으로 간신히 닿는 경우도 직접 걸을 때만 허용한다.
   return r&&!r.gate&&!r.loses&&r.steps.length&&s.spent+r.cost<s.limit?r:null;
 }
 function escortButton(road,small=false){
   return road?btn('follow',small?'따라가기 G':'일행 따라 출구까지 · '+road.cost+'걸음 G','','aria-keyshortcuts="G"'):'';
 }
 function leaveEscort(){
   if(!escort)return;
   escort=null;release();
   if(page==='walk')hud();
 }
 function follow(){
   if(escort||!['walk','found'].includes(page)||!exitRoad()||globalThis.document?.hidden)return;
   if(page==='found')walkUI();
   release();notice='';noticeAt=0;
   escort={next:performance.now()+460};
   hud();
 }
 function walkTogether(now){
   if(globalThis.document?.hidden||page!=='walk')return leaveEscort();
   if(now<escort.next)return;
   const {s}=game,route=exitRoad();
   if(!route)return leaveEscort();
   const d=route.steps[0],[dx,dz]=vec[d],before=s.step;
   const tile=s.tiles[s.z+dz]?.[s.x+dx];
   if(!tile||tile==='#'||block[tile])return leaveEscort();
   escort.next=now+(s.mode==='first'?250:175);
   walking(d);
   if(escort&&s.step===before)leaveEscort();
 }
 function hideEscort(){if(globalThis.document?.hidden){leaveEscort();pausePickup();}}

 const sounds=new Map();
 function sound(name,synced=false){
   if(api.mute)return;
   const now=performance.now();
   if(!synced&&now-(sounds.get(name)||-999)<135)return;
   sounds.set(name,now);api.fieldSound?.(name);
 }
 const fresh=()=>{dirty=true;hold=null;escort=null;};
 function modal(id,content,cls=''){
   page=id;fresh();
   root.innerHTML=`<div class="modal ${id==='home'||id==='choice'?'landing':''}"><section class="panel ${cls}" tabindex="-1">${content}</section></div>`;
   $('.panel').focus({preventScroll:true});
 }
 function dismiss(){game.closeLab();walkUI();}
 // 첫날은 목록을 거치지 않고 방금 내려온 무전기에서 이어 간다.
 let ridge=false;
 function lowerRadio(){
   if(ridge)ending.hide();
   pickup=null;asleep=false;
   ridge=false;
 }
 function ridgeView(called=false){
   day=1;const c=cases[0];
   const trail=store.get('escapeTrail',null);
   const start=trail?.version===1?(trail.strap?
     (trail.signalDry?'도윤 “너희가 손등 두드려 준 거… 불빛으로도 통하네.”':'가방끈 자국이 남은 도윤의 손이 자꾸 떨렸다. “리안아. 네 폰, 아직 켜져?”'):
     '도윤 “민서야, 네 가방… 미안해.” 민서 “우리 나왔잖아. 됐어.”'):'터널에서 빠져나온 건 우리 넷이다.';
   if(!ridge&&ending){
     ending.show({four:true,ridgeTrail:{aidStage:3,signalDry:trail?.version===1&&trail.signalDry===true}});
     ending.drone('ridge');ridge=true;
   }
   const saved=reviveSupply(game.record.surge,trail);
   if(ridge&&saved)return startPickup(saved,true);
   page=called?'supplies':'ridge';fresh();
   root.innerHTML=`<div class="summit${ridge?'':' plain'}">
     <div class="flex split"><div class="kicker">2부　 /　 첫날　·　터널 위 고갯길</div>${btn('title','처음 화면')}</div>
     <section tabindex="-1" aria-live="polite">
       <h2>${called?'대답이 없다':'드론이 내려 준 무전기'}</h2>
       ${called?`<p>겨울 “과학고 학생 넷이에요! 터널 위에… 끊겼어.”　<strong>송신 실패 · 일몰 시 전원 차단</strong></p>
       <p>${trail?.ridge==='wave'?'민서 “손만 흔들 땐 그냥 지나쳤잖아. 저 비탈 거울로 다시 불러 보자!”':trail?.ridge==='light'?'도윤 “아까도 빛을 비췄을 때 멈췄잖아. 비탈 거울로 다시 불러 봐!”':'리안 “비탈 거울에 햇빛이 튀니까 드론이 멈췄어. 다시 비춰 보자!”'}</p>
       <p class="supply">해치에서 물이 솟구치며 구조함이 열렸다. ${trail?.strap?'도윤 “카트 묶을 때처럼 구조함 끈을 걸게. 하나만 골라!”':'리안 “둘 다 떠내려가겠어! 하나만 골라서 띄워!”'}</p>
       <div class="grab">${c.options.map((o,i)=>btn('pick-'+i,'<b>'+(i+1)+'</b> '+txt(o.label)+'<small>'+(i?'착륙대 받치기 · 구조판 두 장 추가':'착륙대 도면 · 지도 전체 보기')+'</small>','option')).join('')}</div>`:
       `<p>${txt(start)}</p><p>민서 “겨울아, 화면 켜졌어. 선생님이랑 애들 어디 있는지 물어봐!”</p>
         ${btn('radio','송신 버튼 누르기　E','primary')}`}
     </section></div>`;
   $('.summit section').focus({preventScroll:true});
 }
 // 해치 위의 물건은 첫 입력 직전 멈춰 있다. 내려놓은 뒤에만 실제 가방에 들어간다.
 let pickup=null,catchLabel='',caughtAt=0,asleep=false;
 function startPickup(state,resume=false){
   page='supply';fresh();pickup=game.record.surge=state;
   catchLabel='';asleep=resume&&state.phase==='play';
   caughtAt=state.t;
   if(resume)ending.drone('called');
   ending.drone({supply:state});
   root.innerHTML=`<div class="drift" tabindex="-1">
     <header>${btn('title','처음 화면')}<span>${state.pick?'구조판 두 장':'방수 지도'}　→　주황 작업대</span><b class="drift-time"></b></header>
     <section><div aria-live="polite"><strong></strong><p></p></div>
       <div class="drift-buttons">${btn('tow-left','← A')}${btn('tow-up','','primary')}${btn('tow-right','D →')}</div>
     </section></div>`;
   $('.drift').focus({preventScroll:true});
   game.save();drawPickup();
 }
 function drawPickup(){
   const p=pickup;
   const [task,line,act]=asleep?['잠시 멈춤','이어가면 다시 물이 차올라.','계속하기']:catchCue(p);
   if(catchLabel!==task+line+act){
     catchLabel=task+line+act;
     $('.drift strong').textContent=task;$('.drift p').textContent=line;
     $('[data-go="tow-up"]').textContent=act+'　E';
     for(const dir of ['left','right'])$('[data-go="tow-'+dir+'"]').disabled=asleep||p.phase!=='play'||!p.raised;
   }
   const counter=$('.drift-time'),secs=Math.ceil(p.limit-p.t);
   const val=p.phase==='safe'?'확보':p.phase==='ready'?(p.strap?'고정끈 +5초':'시작 전'):'침수 '+secs+'초';
   if(counter.textContent!==val)counter.textContent=val;
   counter.classList.toggle('danger',secs<=6);
 }
 function controlPickup(val){
   const p=pickup,dir=val==='right'?1:val==='left'?-1:0;
   if(asleep){
     if(!dir){asleep=false;last=0;drawPickup();}
     return;
   }
   if(p.phase==='safe'){if(!dir)command('pick-'+p.pick);return;}
   if(p.phase==='lost'){if(!dir)startPickup(takeSupply(p.pick,p.strap,p.miss+1));return;}
   const noise=catchControl(p,dir);
   if(noise)sound(noise);
   game.save();drawPickup();
 }
 function movePickup(dt){
   if(!pickup||asleep||pickup.phase!=='play')return;
   const noise=flowCatch(pickup,dt);
   if(noise)sound(noise);
   if(pickup.phase!=='play'||pickup.t>=caughtAt+.75){
     game.save();caughtAt=pickup.t;
   }
   drawPickup();
 }
 function pausePickup(){
   if(page==='supply'&&pickup?.phase==='play'){asleep=true;drawPickup();game.save();}
 }
 // 밤은 낮의 마지막 저장 뒤에 선택한다. 밤을 유보하고 다음 날로 가도 다시 열 수 있다.
 function watchOffer(d){
   const w=game.watch.at(d);
   if(!w)return '';
   const label=game.watch.pending(d)?d+'일 밤 이어하기':game.watch.result(d)?d+'일 밤 다시 하기':w.offer;
   return btn('dusk-'+d,txt(label),'watch-offer');
 }
 function watchStart(d){
   if(!game.watch.start(d))return;
   day=d;showHint=false;watchView();
 }
 function watchView(){
   const v=game.watch.view(day);
   if(!v)return home();
   const buttons=v.buttons.map((label,i)=>{
     const key=['W','D','S','A','E','F'][i];
     return btn('watchstep-'+i,'<kbd>'+key+'</kbd><span>'+txt(label||'—')+'</span>',
       'watch-btn key-'+i+(i>=4?' main':''),label?'':'disabled');
   });
   const arrows=buttons.slice(0,4).join(''),moves=buttons.slice(4).join('');
   const previous=page==='watch',old=previous?$('.modal')?.scrollTop||0:0;
   const q=game.watch.pending(day).q;
   const held=previous&&hold?.night&&!q.warn&&hold.phase===q.phase&&game.watch.canHold(day,hold.d)?hold:null;
   modal('watch',`<div class="night-head"><div class="kicker">${day}일 밤　 /　 ${txt(game.watch.at(day).place||cases[day-1].place)}</div><h2>${txt(v.title)}</h2></div>
     <div class="night-scene">${v.scene}</div>
     <div class="night-voice" aria-live="polite"><b class="accent">${txt(v.goal)}</b><p>${txt(v.line)}</p></div>
     <div class="night-keypad${game.watch.at(day).repeat===false||v.buttons.slice(0,4).some(b=>b&&b.length>1)?' night-switches':''}"><div class="night-pad">${arrows}</div><div class="night-pair">${moves}</div></div>
     ${showHint?'<p class="clue">'+txt(v.hint)+'</p>':''}
     <div class="night-tools">${btn('watchhint',showHint?'힌트 접기':'힌트 H')}${btn('watchundo','한 수 뒤로','',v.undo?'':'disabled')}${btn('home','저장 후 목록')}</div>`,'watch-card');
   if(old)$('.modal').scrollTop=old;
   hold=held;
 }
 function watchStep(i){
   if(page!=='watch')return;
   const done=game.watch.act(day,i);
   if(!done)return watchView();
   showHint=false;sound('solve');
   const canContinue=game.record.days.length===day&&day<14;
   const frame=game.watch.ending;
   modal('dawn',`<div class="night-head"><div class="kicker">${day}일 밤　 /　 ${txt(game.watch.at(day).place||cases[day-1].place)}</div><h2>${txt(game.watch.at(day).title)}</h2></div>
     ${frame?.scene?'<div class="night-scene">'+frame.scene+'</div>':''}
     ${frame?.line?'<p>'+txt(frame.line)+'</p>':''}
     <p class="clue">${txt(done.memory)}</p>
     ${canContinue?'':'<p>'+txt(done.morning)+'</p>'}
     ${row(canContinue?btn('next','다음 날 · '+txt(cases[day].place),'primary'):'',homeButton())}`,'watch-card');
 }
 function home(){
   releaseJourney();prints={};passing=null;
   game.closeLab();game.save();
   const a=game.active,r=game.record,n=r.days.length,d=a?.day||Math.min(n+1,14),c=cases[d-1];
   if(!a&&!n)return ridgeView();
   const waiting=!a&&r.watchDay&&game.watch.pending(r.watchDay)?r.watchDay:0;
   const subtitle=a?a.day+'일차 · '+(a.site+1)+'번째 현장부터':n===14?'14일의 기록을 다시 읽거나 다른 선택을 해 볼 수 있어.':'물에 잠긴 열차를 빠져나왔다. 먼저 떠난 스물여섯 명을 찾아야 한다.';
   const list=cases.map((o,i)=>{
     const replay=i<n,on=i===d-1,allowed=on||replay;
     return btn('day-'+(i+1),`<b>${pad(i+1)}${replay?' ✓':''}</b>${txt(o.place)}`,on?'primary':replay?'cleared':'',allowed?'':'disabled');
   }).join('');
   modal('home',`<div class="flex split"><div class="kicker">터널 30　 /　 2부　 ·　 ${n}일 완료</div>${btn('title','처음 화면')}</div>
     <h1>${n===14&&!a?'서른 명의 사진':'사라진 반을 찾아서'}</h1><p>${txt(subtitle)}</p>
     ${waiting?watchOffer(waiting):''}
     <div class="agenda">${list}</div>
     <div class="rule"><div class="kicker">${d}일차　 /　 ${txt(c.place)}</div><h2>${txt(c.title)}</h2></div>
     <p>${txt(a?game.site.why:n===14?c.ending:n?c.opening:'드론은 무전기만 줄에 매달아 내려 주고 고갯길 위로 돌아갔다. 부러진 안테나를 잡고 아무리 불러 봐도 대답이 없었다.')}</p>
     ${row(a?btn('resume',txt(game.site.name)+' 이어하기','primary main-action'):n===14?btn('final','구조 기록 보기','primary main-action'):btn('day-'+d,'오늘의 선택','primary main-action'),btn('guide','조작법'))}
     <small>현장마다 자동 저장돼. 실제 날짜와 관계없이 바로 다음 날로 갈 수 있어.</small>`,'home');
 }
 function choose(d){
   if(!cases[d-1]||d>game.record.days.length+1)return;
   if(game.active?.day===d){resume();return;}
   day=d;
   const c=cases[d-1],r=game.record.latest?.[d]||game.record.days[d-1];
   if(r){
     modal('memory',`<div class="kicker">${d}일차의 기록　 /　 ${txt(c.place)}</div><h2>${txt(c.title)}</h2>
      <p>${txt(c.opening)}</p><div class="clue"><b>${txt(c.options[r.pick].label)}</b><br>${txt(game.reply(r))}</div><p>${txt(c.ending)}</p>
      ${memories(r.facts)}${game.record.best[d]?.pack?pocket(d):''}
      ${r.night?'<p class="clue">'+txt(r.night.memory)+'</p>':''}${watchOffer(d)}
      <small>물자 ${r.pack}/6　·　${r.spent}걸음　·　${r.fails}회 재시도</small>
      ${row(homeButton(),!game.active?btn('again','다른 선택으로 다시 걷기','primary'):'') }`);
     return;
   }
   choice();
 }
 function choice(){
   const stayed=day===10&&['stayDoyun','stayWinter'].includes(game.watch.result(9)?.fact);
   const c=stayed?{...cases[day-1],
     question:'도윤이 가방을 멨다. “혼자 안 갈게. 다 같이 역에 가서 찾아볼까?” 리안이 벽을 가리켰다. “잠깐, 부스에서 본 그림이야.” 게시판부터 확인하려면 뭘 준비할까?'}:cases[day-1];
   const answer=day===13&&(game.record.latest?.[12]||game.record.days[11])?.facts?.['12-6']?.fact==='westAnswer';
   const gate=day===14&&(game.record.latest?.[13]||game.record.days[12])?.facts?.['13-6'];
   const morning=gate?.fact==='westFirst'?'서관에서 첫 줄이 움직였다. 도윤이 시계를 본다. “약속한 시간 됐어. 우리 차례야.” ':
     gate?.fact==='eastFirst'?'민서가 뒤를 돌아봤다. “우리 문이 닫혀야 애들 쪽이 열려. 얼른 나가자!” ':'';
   modal('choice',`<div class="kicker">${day}일차　 /　 ${txt(c.place)}</div><h2>${txt(c.title)}</h2>
     ${game.watch.result(day-1)?'<p class="clue">'+txt(game.watch.result(day-1).morning)+'</p>':''}
     <p>${txt(answer?'어젯밤 우산이 빙글 돌던 창이다. '+c.opening:morning+c.opening)}</p><p class="rule">${txt(c.question)}</p>
     ${c.options.map((o,i)=>btn('pick-'+i,txt(o.label)+'<small>'+txt(effects[o.effect])+'</small>','option')).join('')}
     ${row(homeButton())}`);
 }
 function resume(){
   if(!game.active)return home();
   day=game.active.day;
   world.set(game.map);dirty=true;
   if(game.s.lost)return loss();
   if(game.active.team&&game.openTeam()){showHint=false;return teamView();}
   if(game.active.work[game.s.focus]?.length&&game.openLab(false,api.mute))return labView();
   brief(false);
 }
 function suggestedRoute(){
   const offer=routeOffer(game.map,game.s);
   if(!offer)return '';
   const pack=offer.id==='pack';
   const name=pack?'비상 가방 경유':'지름길 안내';
   const info=pack?(offer.extra?'+'+offer.extra+'걸음':'추가 걸음 없음'):offer.saved+'걸음 단축';
   const sub=pack?'능력·구조판 +1':viaGate(offer.gate);
   return btn('suggest',name+'　'+info+' <kbd>R</kbd><small>'+txt(sub)+'</small>','route-offer','aria-keyshortcuts="R"');
 }
 function brief(first){
   const a=game.active,c=game.chapter,b=game.site,s=game.s;
   const onSlope=day===1&&a.site===0&&!game.map.oldLanding;
   const unread=onSlope&&!s.visited.includes('B');
   const onward=target(s)==='P'?'가방을 챙기면 '+marker(game.map,s,s.focus)+' 쪽으로 다시 안내할게.':
     (s.floor?.focus===s.focus&&s.floor.hint)||(unread&&s.visited.includes('A')?
       (s.visited.includes('F')?'물살은 멎었다. 드론 왼쪽 다리에 깔린 빨간 끈을 빼야 사진을 읽을 수 있다.':
         '착륙대가 기울면서 드론이 사진 끈을 밟았다. 물살부터 막자.'):(s.visited.includes('A')?b.after:b.why));

   const reply=first?game.reply():'';
   const title=unread?(s.visited.includes('A')?'사진 속 구조 안내 읽기':'드론이 신고를 전했을까?'):c.title;
   modal('brief',`<div class="beat-copy"><div class="kicker">${day}일차　 /　 ${txt(c.place)}　 ·　 ${a.site+1} / 6</div>
    <div class="tick">${Array.from({length:6},(_,i)=>'<i class="'+(i<=a.site?'on':'')+'"></i>').join('')}</div>
    <h2>${txt(b.name)}</h2><p class="accent">${txt(title)}</p>${reply?'<p>'+txt(reply)+'</p>':''}
    ${s.lead?'<div class="rule">'+txt(s.lead.memory)+'<br><b class="accent">'+txt(s.lead.effect)+'</b></div>':''}
    <p class="clue">${txt(onward)}</p>
    </div><div class="beat-actions">
    <p>${s.visited.length?'이제':'먼저'} <b>${txt(game.job(target(s))[0])}</b>　·　지도에서 ${txt(marker(game.map,s,target(s)))} 찾기</p>
    <small>${first&&day===1?'한 칸 걸을 때마다 물이 찬다. 길에서 멈추거나 장비를 조작할 땐 물도 멈춘다. ':''}${txt(effects[c.options[a.pick].effect])}　·　${s.limit-s.spent}걸음 남음</small>
    ${suggestedRoute()}
    ${row(playButton(),game.alternate?btn('parallel',txt(game.map.labels[game.alternate])+'부터 가기'):'',btn('guide','조작법'),homeButton())}</div>`,'route-beat');
 }
 function walkUI(){
   page='walk';fresh();notice='';noticeAt=0;turn=0;
   root.innerHTML=`<header class="cap"><section><div class="kicker"></div><h2></h2></section><div class="meter"></div>${btn('menu','메뉴')}</header>
    <div class="map-toggle">${btn('view','시점')+btn('map','지도')}</div>
    <div class="manual">${[0,3,2,1].map(i=>btn('move-'+i,arrows[i],'','aria-label="'+dirs[i]+'"')).join('')}</div>
    ${game.map.day===6&&game.map.site===4?'<div class="hose-view" style="position:absolute;left:8px;top:max(88px,12vh);width:min(320px,calc(100% - 163px),46vh);pointer-events:none"></div>':''}
    ${game.map.day===4&&!game.map.site?'<div class="claim-view" style="position:absolute;left:7px;top:max(88px,11vh);width:min(228px,calc(100% - 152px));pointer-events:none"></div>':''}
    ${game.map.day===14&&game.map.site===3?'<div class="bell-view" style="position:absolute;left:7px;top:max(87px,11vh);width:min(250px,calc(100% - 143px),58vh);pointer-events:none"></div>':''}
    ${game.map.day===12&&game.map.site>=4?'<div class="atlas-view" style="position:absolute;left:7px;top:max(87px,11vh);width:min(216px,calc(100% - 152px),36vh);pointer-events:none"></div>':''}
    <footer class="bar"><div class="lead" aria-live="polite"></div><div class="flex cmds"></div></footer>`;
   hud();root.focus({preventScroll:true});
 }
 function hud(){
   if(page!=='walk')return;
   const {s,map,active:a}=game,c=s.tiles[s.z][s.x],rem=s.limit-s.spent;
   const {k,direct,fast,plan,dest,route:moveHint}=directions(map,s);
   const task=s.floor?.focus===k?s.floor:null;
   if(day===14&&map.site===3) $('.bell-view').innerHTML=task?.scope?floorFor(map).panel(task.scope):'';
   if(day===12&&map.site>=4) $('.atlas-view').innerHTML=task?.atlas?floorFor(map).panel(task.atlas):'';
   if(day===4&&!map.site)$('.claim-view').innerHTML=claimPanel(task?.claim);
   if(day===6&&map.site===4)$('.hose-view').innerHTML=task?.profile&&s.mode==='over'&&s.x===15&&s.z<=4?siphonPanel(task.profile):'';
   const alt=k!=='P'&&c===game.alternate,ready=alt||onPoint(s,k)||c==='P'&&!s.visited.includes('P');
   const heading=day===1&&k==='P'?'가방 경유 · '+game.job(s.focus)[0]:game.job(k)[0];
   $('.cap .kicker').textContent=day+'일차　'+map.place+'　'+(a.site+1)+'/6';
   $('.cap h2').textContent=alt?game.job(c)[0]:heading;
   $('.meter').classList.toggle('low',rem<18);
   $('.meter').innerHTML=`<b>${rem}</b> 걸음<i style="--left:${100*rem/s.limit}%"></i>`;
   $('[data-go="view"]').textContent=s.mode==='over'?'1인칭':'위에서 보기';
   const road=exitRoad(direct);
   if(escort&&!road)escort=null;
   if(escort){
     const d=road.steps[0],[dx,dz]=vec[d];
     escort.guide={x:s.x+dx,z:s.z+dz,d};
     const leader=['리안','민서','도윤'].includes(map.labels.F)?map.labels.F:'일행';
     $('.lead').innerHTML='<b class="accent">'+leader+' 따라 출구까지 '+road.cost+'걸음</b>'+
       '<small>'+(s.deepStep?'물길 · 2걸음　':'')+'침수 '+Math.round(s.water*100)+'%　·　방향키로 직접 걷기</small>';
     const buttons=$('.cmds');
     if(!buttons.innerHTML.includes('data-go="halt"'))buttons.innerHTML=btn('halt','멈추기 G','warm','aria-keyshortcuts="G"');
     dirty=true;return;
   }
   const route=day===1&&ready&&c==='>'?'출구 도착':task&&onPoint(s,k)?task.prompt:alt?map.labels[c]+'부터 해도 돼. 계속 가면 '+dest+'까지 '+plan.cost+'걸음':ready?game.job(c)[0]:moveHint;
   const footing=s.deepStep?'물길 · 2걸음　':s.mode==='first'?dirs[s.dir]+'을 보는 중 · ':'';
   const preview=plan.gate?viaGate(plan.gate):fast&&fast.cost+4<=direct.cost?'지도에서 '+(direct.cost-fast.cost)+'걸음 단축 가능':'';
   const pending=!ready&&map.labels[c]&&!s.visited.includes(c)&&c!==k?'여기는 '+map.labels[c]+' · 지금은 '+dest+' 쪽으로':s.rescue?'구조대가 놓은 발판을 따라가자.':'';
   $('.lead').innerHTML=`<b class="${ready?'amber':'accent'}">${txt(route)}</b><small>${footing}능력 ${s.cell}　구조판 ${s.bridge}　침수 ${Math.round(s.water*100)}%</small>${notice||pending||preview?'<small class="amber">'+txt(notice||pending||preview)+'</small>':''}`;
   const act=ready?btn('use',c==='>'?(s.rescue?'친구들과 합류 E':'나가기 E'):c==='P'?'챙기기 E':c==='F'?'돕기 E':c==='C'?'살피기 E':'조작 E','primary'):k==='P'?btn('detour','우회 취소'):btn('why','목표 H');
   if(task&&!alt&&!(c==='P'&&!s.visited.includes('P'))){
     const beat=task.beat;
     const clock=beat?'<div class="pulse-strip" aria-hidden="true"><i style="left:'+beat.open/beat.period*100+'%;width:'+(beat.close-beat.open)/beat.period*100+'%"></i><em></em></div>':'';
     const firstWalk=day===1&&!map.site&&task.focus==='C'&&task.q?.stage===0;
     const radio=radioSide(map,s)&&s.mode==='first';
     const meter=firstWalk?'걸을 때만 물이 차. 잠긴 칸은 두 걸음.':
       radio?task.meter+' · 좌우 옆걸음':s.mode==='first'&&task.bearings?task.bearings[s.dir]:task.meter;
     const line=task.balance?(s.deepStep?'물길 · 2걸음　':'')+meter:ready?meter+'　·　'+task.prompt:route;
     $('.lead').innerHTML='<b class="'+(ready?'amber':'accent')+'">'+txt(line)+'</b>'+clock+
       '<small>'+txt(notice&&!beat?notice:task.hint)+'</small>'+
       (task.listen?'<small class="float-caption amber" aria-live="polite"></small>':'')+
       (beat&&notice?'<small class="amber">'+txt(notice)+'</small>':!ready&&!task.balance?'<small>'+txt(plan.gate?preview:meter)+'</small>':'');
     $('.cmds').innerHTML=ready?btn('use',txt(task.prompt)+' E','primary'):btn('why','힌트 H');
   }else if(road) $('.cmds').innerHTML=act+escortButton(road,true);
   else $('.cmds').innerHTML=act+(matchMedia('(pointer:coarse),(max-width:680px)').matches?'':btn('guide','조작법'));
   dirty=true;
 }
 function note(msg){
   notice=msg;noticeAt=msg?performance.now()+2150:0;hud();
 }
 function walking(d,how=''){
   if(page!=='walk'||!vec[d])return;
   if(game.s.floor?.holdForReply&&world.busy?.(game.s.floor.q))return note(game.s.floor.wait);
   const {s}=game,[dx,dz]=vec[d],c=s.tiles[s.z+dz]?.[s.x+dx],cost=block[c];
   if(cost&&!how){
     turn=d;
     const rest=day===6&&c==='~',tools=toolsFor(game.map,s,c);
     const help=floatPlank(game.map,s,c)?'리안은 손을 쉬게 하자. 겨울이 화단 옆 널판을 띄워 걸칠 수 있다':cost[1];
     modal('block',`<div class="kicker">${dirs[d]} 지름길</div><h2>${cost[0]}</h2><p>${rest?'리안이 손목을 쉬고 있어. 오늘 급류는 구조판으로만 건널 수 있다.':help+'. 힘을 아끼려면 지도에서 돌아갈 길을 확인하자.'}</p>
      ${row(tools.includes('power')?btn('power',powerName(c)+' · '+s.cell+'회 남음','primary'):'',tools.includes('board')?btn('board','구조판 놓기 · '+s.bridge+'개 남음'):'',btn('play','돌아가기'))}`);return;
   }
   const before=s.step,spent=s.spent,msg=game.walk(d,how);
   if(s.lost)return loss();
   if(s.step!==before){
     s.deepStep=s.spent-spent===2;
     if(how)sound('whoosh');else sound(s.deepStep?'st_wet':'mtick');
     if(day===14&&game.map.site===4&&s.floor?.q.step===0&&onPoint(s)){
       const q=s.floor.q;
       sound('knock');
       setTimeout(()=>{if(live&&page==='walk'&&game.s?.floor?.q===q&&!q.step&&onPoint(game.s))sound('knock');},230);
     }
     if(onPoint(s,target(s))||s.tiles[s.z][s.x]==='P'&&!s.visited.includes('P')||s.tiles[s.z][s.x]===game.alternate||(s.floor?.focus===s.focus&&s.floor.balance))hold=null;
   }
   note(s.step!==before&&s.deepStep?'':msg);
 }
 function loss(){
   sound('rumble');
   const {active:a,s,map}=game,cp=a.checkpoint;
   const message=cp?'방금 마친 일은 그대로야. '+map.labels[cp.key]+' 앞에서 '+game.job(cp.field.focus)[0]+'부터 이어가자.':'아직 이 현장의 첫 목표에 닿지 못했어. 지도를 열면 지름길과 물에 잠길 길을 비교할 수 있어.';
   modal('loss',`<div class="kicker">${txt(game.map.place)} / 침수</div><h2>물이 출구를 막았다</h2>
    <p>${txt(message)}</p>
    <small>${s.attempt<3?'재도전하면 이 현장에서 18걸음 더 갈 수 있어.':'이 현장에 추가된 54걸음은 그대로 유지돼.'}${cp&&a.pack>cp.pack?' 직전 목표 이후에 챙긴 가방은 다시 찾을 수 있어.':''}</small>
    ${row(cp?btn('recover','직전 목표에서 계속','primary'):'',btn('retry','현장 입구에서 다시',cp?'':'primary'),homeButton())}`);
 }
 function use(){
   const {s,map}=game,c=s.tiles[s.z][s.x];
   if(target(s)==='P'&&c!=='P')return note('비상 가방으로 안내 중이야. 지도에서 원래 목표로 바꿀 수 있어.');
   if(c===game.alternate)game.prioritize(c);
   if(s.floor?.focus===s.focus&&c!=='P'){
     hold=null;
     if(world.busy?.(s.floor.q))return note(s.floor.wait||'잠깐, 부표와 유리를 같이 보자.');
     const k=s.focus,out=game.operate();
     if(!out)return note(s.floor.hint);
     if(day===1&&map.site===4){
       sound('clunk');
       if(out.done){
         const stage=s.solvedFloor;
         for(const delay of [290,545])setTimeout(()=>{if(live&&game.s?.solvedFloor===stage)sound('knock');},delay);
       }
     }
     else if(day===14&&map.site===4&&s.floor?.q.step===1)sound('knock');
     else if(k==='>'&&s.floor?.q.stage===2)sound('clunk');
     else if(k==='>'&&s.floor?.q.stage===3)sound('pick');
     else if(!out.quiet)sound(out.done?'pick':s.floor?.beat?'mtick':'whoosh');
     if(out.done&&k==='>')return finish();
     if(out.done)return found(k,out.msg);
     faceDevice(s);game.save();
     return note(out.msg);
   }
   if(c!==s.focus&&map.labels[c]&&!s.visited.includes(c)&&c!=='P'){
     const next=game.job();
     return modal('why',`<div class="kicker">${txt(map.place)}　/　${txt(map.labels[c])}</div><h2>${txt(next[0])}</h2>
       <p>${txt(next[1])}</p><p class="clue">먼저 지도에서 <b>${txt(marker(map,s,s.focus))}</b> 표시로 가자.</p>${row(playButton(),btn('map','지도'))}`);
   }
   if(c==='>'&&c===s.focus)return finish();
   if(game.openTeam()){showHint=false;return teamView();}
   if(game.openLab(false,api.mute)){
     if(game.map.skid&&game.station==='B'&&!game.active.work.B?.length)sound('creak');
     showHint=false;return labView();
   }
   const shortcut=s.detour?s.returnShortcut:s.shortcut;
   const msg=game.inspect(c);
   if(!msg)return note('먼저 '+map.labels[s.focus]+' 표식까지 이동해.');
   sound('pick');
   if(c!=='P')return found(c,msg);
   // 가방은 진행 중인 목표를 끝내지 않는다. 선택해 둔 지름길이 아직 유효할 때만 다시 안내한다.
   hold=null;
   s.shortcut=shortcut===s.focus&&crossings(map,s).fast?s.focus:null;
   delete s.returnShortcut;
   game.save();
   const carry=map.site<5?'다음 현장 능력 +1':'이번 현장만';
   if(game.active.pack>1)return note((s.floor?.focus===s.focus?inventory(s):'가방 회수')+' · '+carry);
   found('P','구조판 한 개와 능력 한 번을 얻었다.\n'+inventory(s)+' · '+carry);
 }
 function found(k,msg,scene=''){
   const next=game.job(target(game.s))[0];
   const watch=k==='A'&&(day===13&&game.map.site===4||day===14&&game.map.site===5);
   const onward=watch?btn('watch',day===13?'건너편 창문 보기':'구조 열차 맞이하기','primary'):playButton();
   modal('found',`<div class="beat-copy"><div class="kicker">${txt(game.site.name)}　 /　 ${txt(game.map.labels[k])}</div><h2>${txt(game.job(k)[0])}</h2>
      ${scene?'<div class="stage">'+scene+'</div>':''}<p class="clue">${txt(msg).replaceAll('\n','<br>')}</p>${k==='P'&&game.active.pack===1?pocket(day):''}</div><div class="beat-actions"><p>다음은 <b class="accent">${txt(next)}</b></p>${watch?'':suggestedRoute()}${row(onward,watch?'':escortButton(exitRoad()),btn('map','지도'))}</div>`,'route-beat');
 }
 function teamView(lastButton=null){
   const cfg=game.joint,work=game.active.team;
   if(!cfg||!work)return walkUI();
   const {line,scene,goal,hint,buttons}=cfg.view(work.state);
   const hotkey=i=>game.s.photoBeam===1?'WDSAE'[i]:i+1;
   const actions=buttons.map((label,i)=>btn('act-'+i,'<kbd>'+hotkey(i)+'</kbd>'+txt(label||'—'),'choice-key',label?'':'disabled aria-label="지금은 쓸 수 없는 동작"')).join('');
   const top=$('.modal')?.scrollTop||0;
   const label=game.s.photoBeam===1?'리안과 반사경 비추기':game.s.focus==='A'?cfg.instrument:game.map.labels.F+(game.map.labels.F==='민서'?'와':'과')+' 함께';
   modal('team',`<div class="kicker">${txt(game.site.name)}　/　${txt(label)}</div>
    <h2>${txt(cfg.title)}</h2><p class="team-speech" role="status">${txt(line)}</p>
    <div class="stage">${scene}</div><p class="accent">${txt(goal)}</p>
    <div class="team-keys">${actions}</div>
    ${showHint?'<p class="clue">'+txt(hint)+'</p>':''}
    ${row(btn('undo','한 수 뒤로','',work.past.length?'':'disabled'),btn('clue',showHint?'힌트 접기':'힌트 H'),btn('restart','처음부터'),btn('play','현장으로'))}`,'team');
   if(lastButton!==null)$('[data-go="act-'+lastButton+'"]')?.focus({preventScroll:true});
   $('.modal').scrollTop=top;
 }
 function teamAct(i){
   if(page!=='team')return;
   const k=game.s.focus,rec=game.active.team.state;
   const horn=k==='A'&&day===7&&game.active.site===1&&!rec.cut&&i===2;
   if(horn)sound('pier'+((rec.second?-2:2)+rec.offset));
   const out=game.assist(i);
   if(!out){if(!horn)sound('tick');return teamView(i);}
   sound('solve');
   if(k==='A'&&day===11&&game.active.site===5)return found(k,[game.site.clue,game.site.after,out.text].join('\n'));
   if(k==='A')return found(k,[out.text,game.site.clue,game.site.after].filter(Boolean).join('\n'));
   const msg=[out.text,game.job('F')[2],out.bonus?'힘을 아꼈다. 이번 현장에서 능력을 한 번 더 쓸 수 있다.':''].filter(Boolean).join('\n');
   found('F',msg,out.scene);
 }
 let bellClock;
 function labView(lastButton=null){
   const {lab,station}=game;
   const [title,why]=game.job(station);
   const top=$('.modal')?.scrollTop||0;
   modal('lab',`<div class="kicker">${txt(game.site.name)}　 /　 ${txt(lab.title==='산장 안테나'?'안테나 받침 · 옆면':game.instrument)}</div>
      <h2>${txt(title)}</h2>${lab.title==='드론 착륙대'?'':'<p>'+txt(why)+'</p>'}
      <p class="accent">${txt(lab.goal)}</p><div class="field-lab">${lab.view()}</div>
      <p class="lab-reply" role="status">${txt(lab.feedback||'')}</p>
      ${showHint?'<p class="clue">'+txt(lab.hint)+'</p>':''}
      ${row(btn('hint',showHint?'힌트 접기':(lab.mirrorKeys||lab.switchKeys||0)>=8?'힌트 보기 /':'힌트 보기 H'),btn('reset','처음 상태'),btn('back','현장으로'))}`,'lab');
   bellClock=lab.title==='숙직실 전화'&&!lab.inside?{panel:$('.field-lab')}:null;
   if(lastButton!==null) $('[data-lab="'+lastButton+'"]')?.focus({preventScroll:true});
   $('.modal').scrollTop=top;
 }
 function manipulate(i){
   const k=game.station;
   if(game.act(i)){
     sound('solve');
     if(k==='A'&&game.s.photoBeam===1&&game.openTeam()){
       showHint=false;
       return teamView();
     }
     const text=k==='A'?game.site.clue+(game.s.focus==='>'?'\n'+game.site.after:''):game.job(k)[2];
     found(k,text);
   }else{
     if(game.lab?.cue)sound(game.lab.cue,true);
     else if(game.instrument!==items.echo)sound('tick');
     labView(i);
   }
 }
 function finish(){
   const last=game.site.after,early=game.map.order==='CAFB>',r=game.next();
   if(!r)return;
   sound('solve');
   if(r.run){
     if(day===14)return album('door');
     const c=cases[day-1];
     modal('evening',`<div class="kicker">${day}일차　 /　 현장 6곳 통과</div><h2>${txt(c.title)}</h2>
       <p>${txt(day===12&&r.run.facts?.['12-6']?.fact==='westAnswer'?'민서가 창가에 노란 우산을 세워 뒀다. “내일 아침에 우리 못 찾으면 어떡해. 잘 보이게 여기 둘래.”':c.ending)}</p><small>${r.run.spent}걸음 · 비상 가방 ${r.run.pack}/6 · 재시도 ${r.run.fails}회</small>
       ${watchOffer(day)}
       ${row(day<14?btn('next','다음 날 · '+txt(cases[day].place),'primary'):btn('final','구조 열차에 오르기','primary'),homeButton())}`);return;
   }
   world.set(game.map);
   if(early)modal('link',`<div class="kicker">굽잇길 정차대　 /　 길 안내 신호 수신</div><h2>${txt(game.site.name)}으로</h2><p>${txt(last)}</p>${playButton()}`);
   else brief(false);
 }
 let albumPhase='',beats=0,passing=null;
 let trip=null,prints={};
 function releaseJourney(){
   if(trip){trip=null;world?.clear();}
 }
 function drawTrip(q,t){
   try{
     if(!q.draw){
       world.set(makeMap(14,5,cases[13].sites[5]));
       q.draw=world.journey(q.canvas,q.kind);
     }
     q.draw(t);
   }catch(error){
     console.error('승강장 장면 렌더링 실패',error);q.canvas.hidden=true;q.draw=()=>{};
   }
 }
 function tripView(kind,pocket,film){
   const walk=kind==='platform',photo=kind==='teacher';
   const title=walk?'은결이 손을 따라':photo?'사진 밖의 한 사람':'열어 둔 자리';
   const line=walk?'은결 “여기서 오른쪽이야. 저기 2번 아래 선생님 보여?”':
     photo?'겨울 “오 선생님, 잠깐만요. 또 사진에 안 나오셨잖아요.”':'오 선생님 “다들 들어갔지? 나도 탄다.”';
   const detail=walk?(pocket?'민서가 속삭였다. “은결아.” ':'')+'민서가 노란 이어폰을 감은 재생기를 돌려주다 둘이 같이 울었다. 은결이가 내 손을 잡았다.':
     photo?(film?'도윤이 즉석카메라에 아껴 둔 필름을 넣었다. “마지막 한 장, 누굴 찍기로 했더라?”':'수학여행 날에도 카메라 뒤에 계셨다. 선생님이 내 휴대폰을 보고 멋쩍게 웃으셨다.'):
     '친구들이 자리에 앉는 동안 나는 문 옆에 서 있었다. 승강장엔 선생님만 남았다.';
   const label=walk?'중앙 홀에서 친구들과 2번 승강장 쪽을 바라본다':photo?'해솔역에서 두 손으로 카메라를 든 선생님':'3호차 안에서 본 선생님이 승강장에 서 있다';
   const action=walk?btn('stride','2번 승강장으로 걷기　W','primary'):
     photo?btn('pose','손 흔들어 주세요　A / D')+btn('snap','선생님 찍기　E','primary'):
     btn('stride','문 옆으로 비켜 서기　E','primary');
   modal('album',`<div class="kicker">${walk?'해솔역　 /　 중앙 홀':photo?'해솔역　 /　 2번 승강장':'구조 열차　 /　 3호차 문 앞'}</div>
     <h2>${title}</h2>
     <canvas class="portrait" width="${photo?1280:864}" height="${photo?640:432}" role="img" aria-label="${label}"></canvas>
     <p class="handoff" aria-live="polite">${line}</p><p class="dim">${detail}</p>
     ${row(action,homeButton())}`,'album');
   trip={kind,canvas:$('.portrait'),time:0,last:0,moving:false,pose:0,inside:false};
   drawTrip(trip,0);
 }
 function travel(dt){
   const q=trip;
   if(!q?.moving||page!=='album')return;
   const walk=q.kind==='platform';
   q.time+=dt;
   const t=Math.min(1,q.time/(walk?1.96:2.43)),slow=matchMedia('(prefers-reduced-motion: reduce)').matches;
   const sample=slow?Math.floor(2*t)/2:t;
   if(sample===1||sample-q.last>=.022){
     drawTrip(q,sample);q.last=sample;
   }
   if(t<1)return;
   q.moving=false;
   if(walk)return album('class');
   q.inside=true;
   q.canvas.setAttribute('aria-label','선생님의 두 발이 모두 3호차 안에 들어왔다');
   $('.handoff').textContent='겨울 “선생님도 타셨어요.”';
   $('.dim').textContent='두 구두가 다 노란 선을 넘었다. 그제야 나는 문에서 눈을 뗐다.';
   const button=$('[data-go="stride"]');
   button.textContent='내 자리로 가기　E';button.disabled=false;
 }
 function startTrip(){
   if(page!=='album'||!trip||trip.moving||trip.kind==='teacher')return;
   if(trip.inside)return album('train');
   const walk=trip.kind==='platform',button=$('[data-go="stride"]');
   trip.moving=true;button.disabled=true;
   button.textContent=walk?'승강장으로 걷는 중':'선생님이 올라오신다';
   trip.canvas.setAttribute('aria-label',button.textContent);
 }
 function teacherPose(){
   if(page!=='album'||trip?.kind!=='teacher')return;
   const wave=trip.pose=1-trip.pose;
   drawTrip(trip,wave);
   trip.canvas.setAttribute('aria-label',wave?'선생님이 한 손을 들어 흔든다':'선생님이 두 손으로 카메라를 들고 웃는다');
   $('.handoff').textContent=wave?'선생님 “이렇게? 너희 사진 찍을 때보다 떨리는데.”':'겨울 “카메라도 같이 나오게요. 저희 찍어 주실 때처럼.”';
   $('[data-go="pose"]').textContent=wave?'카메라 들어 주세요　A / D':'손 흔들어 주세요　A / D';
 }
 function capture(kind,next){
   if(page!=='album'||albumPhase!==kind)return;
   prints[kind]=$('.portrait');sound('shutter');album(next);
 }
 function portrait(kind,beat=0,pocket=false){
   const canvas=$('.portrait');
   try{
     world.set(makeMap(14,5,cases[13].sites[5]));
     world.photograph(canvas,kind,beat,pocket);
   }catch(e){console.error('사진 렌더링 실패',e);canvas.hidden=true;}
   finally{world.clear();}
 }
 // 손등에 신호를 한 번 보내면 문을 받는 순서대로 사진이 바뀐다. 창을 가리면 여기서도 멈춘다.
 function passDoor(dt){
   const p=passing;
   if(!p||page!=='album'||albumPhase!=='hands'||!p.sign.isConnected){passing=null;return;}
   p.time+=dt;
   if(p.beat===1&&p.time>=1.15){
     p.beat=2;
     p.sign.setAttribute('aria-label','은결이 민서의 손 위로 같은 손잡이를 잡는다');
     $('.handoff').textContent=p.answer+'\n은결 “민서야, 이제 놔도 돼. 나 잡았어.”';
     $('.dim').textContent='도윤이 문턱을 넘었다. 민서의 오른손 바로 위로 은결이가 노란 손잡이를 잡았다.';
     portrait('door',2,p.pocket);
   }else if(p.beat===2&&p.time>=2.85){
     p.beat=3;
     p.sign.setAttribute('aria-label',p.pocket?'민서가 은결의 빈손에 이어폰 한쪽을 놓는다':'민서의 오른손이 은결의 빈손과 만난다');
     $('.handoff').textContent=p.exchange;
     $('.dim').textContent=p.pocket?'민서가 손잡이를 놓고 은결이에게 녹음기 이어폰 한쪽을 건넸다.':'민서가 손잡이를 놓았다. 어제 맞은편 창에 대고 있던 손이 민서의 손을 감쌌다.';
     portrait('door',3,p.pocket);
   }else if(p.beat===3&&p.time>=5.85)album('platform');
 }
 function album(phase){
   const r=game.record,run=r.latest?.[14]||r.days[13];
   if(!run||game.active)return home();
   releaseJourney();
   if(phase==='door')prints={};
   albumPhase=phase;beats=0;passing=null;
   const fact=run.facts?.['14-6']?.fact;
   const door=phase==='door',hands=phase==='hands',photo=phase==='class',pocket=fact==='pocket';
   if(['platform','teacher','board'].includes(phase))return tripView(phase,pocket,run.pack>0);
   const greeting=fact==='heard'?'민서 “아까 내가 잡아 준댔지. 도윤아, 먼저 들어가.”':
     '민서 “도윤아. 이번엔 내가 문 잡을게. 너 먼저 가.”';
   const place=door||hands?'해솔역　 /　 중앙 홀':photo?'해솔역　 /　 2번 승강장':'구조 열차　 /　 3호차';
   const exchange=pocket?'민서 “너 들으라고 녹음했어.”\n은결 “내 이름, 지금도 한 번만 불러 줘.”':
     '민서 “산장에 전화했지? 못 받아서 미안해.”\n은결 “받았잖아. 어제 창문에서.”';
   const line=door?greeting:hands?'두 번, 쉬고 한 번. 도윤이 내 손을 똑같이 눌러 줬다.':photo?'선생님 “이제 다 보인다. 겨울아, 네가 신호 줘.”':
     '뒤에서 내 등받이를 두 번, 한 박자 쉬고 한 번 더 쳤다. 이번엔 내가 손을 뻗었다.';
   const fromPier=run.facts?.['14-5']?.fact;
   const arrival=fromPier==='front'?'나는 뒤를 돌아봤다. 리안이 발판에서 마지막으로 내려왔다. ':fromPier==='rear'?'내 발이 바닥에 닿자 그제야 리안이 줄을 놓았다. ':'';
   const detail=door?arrival+'민서가 오른손으로 문을 당겼다. 도윤이 문턱에서 멈췄다. 5호차에서처럼 손잡이로 뻗은 손이 떨렸다. 나는 도윤의 손등에 손을 얹었다.':
     hands?'은결이가 우리 쪽으로 다가왔다.':
     photo?'2번 승강장에 도착하니 리안이 날 맨 앞으로 당겼다. 이번엔 내 안경까지 다 나오게 서라고 했다.':'';
   const caption=door?'민서가 문을 잡고 도윤이를 기다린다':hands?'도윤이 겨울의 손에 답하고 은결이 문으로 다가온다':photo?'3호차에 모였던 우리 반 서른 명이 해솔역에서 다시 모였다':'겨울이 뒷자리의 민서를 돌아봤다';
   const action=door?btn('group','도윤의 손등에 그 신호 보내기　E','primary'):hands?btn('waiting','곧 단체 사진을 찍는다','primary','disabled'):photo?btn('aboard','하나, 둘, 셋!　E','primary'):btn('answer','민서 쪽 등받이 두드리기　E','primary');
   modal('album',`<div class="kicker">${place}</div>
     <h2>${door?'열린 문':hands?'바로 옆에서':photo?'서른 명의 사진':'매점 갈래?'}</h2>
     <canvas class="portrait" width="1280" height="640" role="img" aria-label="${caption}"></canvas>
     <p class="handoff" aria-live="polite">${line}</p>${detail?'<p class="dim">'+detail+'</p>':'<div class="reply" aria-live="polite">툭　툭　　　툭</div>'}
     ${row(action,homeButton())}`,'album');
   portrait(hands?'door':phase,hands?1:0,pocket);
   if(hands){
     const sign=$('.portrait');
     passing={sign,answer:line,exchange,pocket,time:0,beat:1};
     for(const delay of [0,220,815])setTimeout(()=>{
       if(sign.isConnected&&live&&page==='album'&&albumPhase==='hands'&&!document.hidden)sound('mtick');
     },delay);
   }
   if(phase==='train'){
     const current=$('.reply');
     for(const delay of [540,770,1390])setTimeout(()=>{
       if(current.isConnected&&live&&page==='album'&&albumPhase==='train'&&!beats)sound('knock');
     },delay);
   }
 }
 function knockBack(){
   if(page!=='album'||albumPhase!=='train'||beats>=3)return;
   if(beats===2&&performance.now()<pauseUntil)return;
   beats++;sound('knock');
   const tip=$('.reply'),button=$('[data-go="answer"]');
   if(beats===1){tip.textContent='●　○　　　○　　한 번 더';return;}
   if(beats===2){
     pauseUntil=performance.now()+470;tip.textContent='●　●　　　○　　한 박자 쉬고…';button.disabled=true;
     setTimeout(()=>{if(button.isConnected){tip.textContent='●　●　　　○　　이제 마지막 한 번';button.disabled=false;}},480);
     return;
   }
   tip.textContent='●　●　　　●　　“응. 이번엔 같이 가자.”';
   button.disabled=true;
   setTimeout(()=>{if(button.isConnected&&page==='album')finalScene();},820);
 }
 let pauseUntil=0;
 function finalScene(){
   const r=game.record;
   if(r.days.length<14)return home();
   const count=r.days.reduce((n,d)=>n+Math.max(d.pack,r.best[d.day]?.pack||0),0),time=Math.round(r.elapsed/60);
   const note=count>=42?'민서가 우리가 모은 가방에서 마른 양말을 꺼냈다. 은결이가 제일 먼저 두 짝을 받아 들었다.':'민서가 옆자리로 건너와 이어폰 한쪽을 내게 건넸다.';
   const reply=(r.latest?.[14]||r.days[13]).pack>0?'나는 방금 뽑은 사진을 휴대폰으로 찍어 올리고 원본은 선생님께 드렸다.':'그 아래에 내가 찍은 선생님 사진도 올렸다.';
   modal('ending',`<div class="kicker">터널 30　 /　 구조 열차</div><h1>우리 반 단체방</h1>
    <canvas class="portrait print" width="1280" height="1292" style="aspect-ratio:1280/1292;width:min(100%,68vh)" role="img" aria-label="선생님이 찍은 우리 반과 내가 찍은 선생님 사진"></canvas>
    <p>${txt(note)} 선생님이 단체 사진을 보내셨다. ${reply}</p>
    <p class="clue">홍리안　“겨울이 이번엔 안경만 나온 거 아니지?”<br>한겨울　“응. 나도 보여. 선생님도 보여.”</p>
    <small>14일 · 84개 현장 · 비상 가방 ${count}개 · 누적 플레이 ${time?time+'분':'1분 미만'}</small>${row(homeButton(),btn('title','처음 화면','primary'))}`,'album');
   const canvas=$('.portrait'),ctx=canvas.getContext?.('2d');
   if(!ctx||prints.class?.hidden||prints.teacher?.hidden)canvas.hidden=true;
   else{
     ctx.fillStyle='#f9f3e4';ctx.fillRect(0,640,1280,12);
     ctx.drawImage(prints.class,0,0);ctx.drawImage(prints.teacher,0,652);
   }
   prints={};
 }
 function guide(){
   under=page;
   modal('guide',`<div class="kicker">지상 생존　 /　 조작법</div><h2>먼저 밝은 고리를 찾아가자</h2>
     <p class="help">위에서 볼 때 W A S D 또는 방향키로 한 칸씩 걷고, 표식 위에서 E로 조작해. 화면의 화살표와 행동 버튼을 눌러도 돼. 다음 갈림길까지의 방향과 거리는 아래에 표시돼.</p>
     <p class="help">V로 1인칭 전환. 앞뒤로 걷고 좌우 키로 돌아본다. M으로 경로를 보고 H로 목표를 확인해. 먼저 회수한 가방은 다음 현장에도 힘을 보태 줘.</p>
     <p class="help">가방이나 지름길이 표시되면 R로 골라. 출구에서는 G로 일행을 따라갈 수 있어. G를 다시 누르거나 방향키로 멈추고, 출구에서 E를 눌러 나가면 돼.</p>
     <p class="help">~ 급류, X 잔해, ! 흔들리는 발판에선 동료와 힘을 합쳐 길을 열 수 있어. 잠긴 길은 두 걸음이 들어. 마지막 걸음에 출구까지 닿아도 돼. 물에 막히면 직전 목표부터 다시 갈 수 있어.</p>
     ${btn('leave-guide','알겠어','primary')}`);
 }
 function menu(){
   const a=game.active;
   modal('menu',`<div class="kicker">${day}일차　 /　 ${a.site+1}번째 현장</div><h2>${txt(game.map.place)}</h2>
    <p>${txt(game.site.why)}</p>${row(playButton(),btn('guide','조작법'),btn('journal','모은 단서'),btn('check','현장 다시 시작'))}
    <small>이동과 장비 진행 상태는 이 브라우저에 저장돼.</small>${row(homeButton(),btn('title','처음 화면'))}`);
 }
 function mapUI(){
   const {map,s}=game,{k,direct,fast,plan}=directions(map,s);
   const via=k==='P',opt=s.spent<s.limit&&!s.visited.includes('P');
   const plain=via?crossings(map,s).direct:direct;
   const pack=opt?(via?direct:crossings(map,s,'P').direct):null;
   const tag=game.active.pack?'구조판 +1 · 능력 +1':'구조판 +1 · 능력 +1 · 오늘의 이야기';
   if(!via&&s.floor?.picks){
     return modal('map',`<div class="kicker">${day}일차　 /　 ${txt(map.place)}　·　${s.limit-s.spent}걸음 남음　·　${inventory(s)}</div>
       <h2>${txt(s.floor.title)}</h2>${chart(map,s,k,plan)}
       <p class="clue">${txt(s.floor.meter)}<br>${txt(s.floor.hint)}</p>
       ${row(playButton(),opt?btn('detour','가방까지 안내'):'')}`,'route-panel');
   }
   modal('map',`<div class="kicker">${day}일차　 /　 ${txt(map.place)}　·　${s.limit-s.spent}걸음 남음　·　${inventory(s)}</div>
    <h2>${txt(game.job(k)[0])}</h2>${chart(map,s,k,plan)}
    <div class="route-choices">${btn('regular','일반 경로　'+direct.cost+'걸음',plan.gate?'':'chosen','aria-pressed="'+!plan.gate+'"')}
      ${fast?btn('shortcut','지름길　'+fast.cost+'걸음<small>'+viaGate(fast.gate)+'</small>',plan.gate?'chosen':'','aria-pressed="'+!!plan.gate+'"'):''}</div>
    <small>${plan.loses?'<b class="amber">도착하기 전에 길이 잠겨. 다른 길을 찾아보자.</b>':plan.gate?'붉은 칸에서 어떻게 건널지 정해. 지금은 물자를 쓰지 않아.':'물에 잠길 칸은 두 걸음으로 계산했어.'}</small>
    ${opt?`<small>P 비상 가방　·　${tag}<br>일반 경로로 ${txt(marker(map,s,s.focus))}까지 직행 ${plain.cost}걸음 / 가방 경유 ${txt(throughPack(map,s,pack.steps))}${supplyAdvice(map,s)}</small>`:''}
    ${row(playButton(),game.alternate?btn('parallel',txt(map.labels[game.alternate])+'부터 · '+crossings(map,s,game.alternate).direct.cost+'걸음'):'',opt?btn('detour',via?'원래 목표로 안내':'가방까지 안내'):'')}`,'route-panel');
 }
 function command(id){
   if(!id||!live)return;
   const [k,val]=id.split('-'),n=Number(val);
   if(k==='halt')return leaveEscort();
   if(k==='follow')return follow();
   if(escort)leaveEscort();
   if(k==='move')return step(n);
   switch(k){
    case 'day':return choose(n);
    case 'dusk':if(['home','memory','evening'].includes(page))return watchStart(n);break;
    case 'watchstep':return watchStep(n);
    case 'watchundo':if(page==='watch'){game.watch.undo(day);return watchView();}break;
    case 'watchhint':if(page==='watch'){showHint=!showHint;return watchView();}break;
    case 'radio':if(page==='ridge'){if(ridge)ending.drone('called');sound('radioNoise');return ridgeView(true);}break;
    case 'tow':if(page==='supply')return controlPickup(val);break;
    case 'pick':
    if(page==='supplies'&&ridge&&[0,1].includes(n)){
      sound('splash');return startPickup(takeSupply(n,store.get('escapeTrail',null)?.strap===true));
    }
    if((['choice','supplies'].includes(page)||page==='supply'&&pickup.phase==='safe'&&pickup.pick===n)&&game.begin(day,n)){
      const direct=page==='supplies'||page==='supply';
      lowerRadio();world.set(game.map);
      if(direct){
        walkUI();sound('pick');
        return note('밝은 고리가 비탈 거울이야. M으로 길을 봐.');
      }
      brief(true);
    }break;
    case 'again':return choice();
    case 'guide':return guide();
    case 'leave':return under==='home'?home():under==='brief'?brief(false):under==='menu'?menu():walkUI();
    case 'resume':return resume();
    case 'menu':return menu();
    case 'home':return home();
    case 'play':return walkUI();
    case 'watch':
      game.s.mode='over';game.save();walkUI();
      sound(day===13?'pick':'rumble');
      return note(day===13?'북쪽 창문에 노란 우산이 움직인다.':game.s.floor?'열차가 왔다! 발판이 뜬다. 줄을 잡자.':'2번 승강장에 열차가 들어온다. 중앙 홀로 가자!');
    case 'title':game.save();return onTitle();
    case 'power':case 'board':{
      const d=turn,{s}=game,old=s.dir;
      walkUI();walking(d,k);
      // 뒤로 걸어 장애물을 넘었을 때도 카메라가 반 바퀴 돌아가지 않는다.
      if(s.mode==='first'&&!s.lost&&d!==old){s.dir=old;game.save();hud();}
      return;
    }
    case 'view':game.s.mode=game.s.mode==='over'?'first':'over';faceDevice(game.s);
      if(game.s.mode==='over'&&((day===13||day===7)&&game.map.site===4||day===7&&game.map.site===0))game.s.lookAway=true;
      game.save();return note(game.s.mode==='first'?radioSide(game.map,game.s)?'원과 별 사이에서는 좌우 옆걸음':'좌우로 돌기 · 앞으로 걷기':'위에서 보기 · 위쪽이 북쪽이야.');
    case 'map':return mapUI();
    case 'parallel':if(game.prioritize(game.alternate)){
      delete game.s.returnShortcut;game.save();
      return page==='map'?mapUI():walkUI();
    }break;
    case 'suggest':{
      if(page!=='brief'&&page!=='found')return;
      const offer=routeOffer(game.map,game.s);
      if(!offer)return;
      if(offer.id==='pack')return command('detour');
      game.s.shortcut=game.s.focus;
      game.save();walkUI();return note('붉은 칸 앞에서 건널 방법을 골라.');
    }
    case 'regular':case 'shortcut':
      if(page!=='map')return;
      game.s.shortcut=k==='shortcut'?target(game.s):null;game.save();return mapUI();
    case 'detour':{
      const {s,map}=game;
      if(s.visited.includes('P'))return walkUI();
      if(!s.detour){s.returnShortcut=s.shortcut;s.shortcut=null;s.detour=true;}
      else{
        s.detour=false;
        s.shortcut=s.returnShortcut===s.focus&&crossings(map,s).fast?s.focus:null;
        delete s.returnShortcut;
      }
      game.save();return walkUI();
    }
    case 'why':{
     const {map,s}=game,{k:aim,plan,dest,route}=directions(map,s);
     const floor=s.floor?.focus===aim?s.floor:null,[title,hint]=game.job(aim);
     const tip=floor?.picks?'두 칸 중 한 곳에 서서 선택 E':onPoint(s,aim)?'여기서 '+(floor?.prompt||(aim==='P'?'챙기기':'조작하기'))+' E':route;
     const extra=plan.loses?'이 길은 도착 전에 잠겨.':plan.gate?'지름길 · '+viaGate(plan.gate):'';
     const more=aim==='P'?'가방을 챙기면 '+marker(map,s,s.focus)+' 안내로 돌아간다.':hint;
     return modal('why',`<div class="kicker">${txt(map.place)}　 /　 ${txt(dest)}</div><h2>${txt(title)}</h2>${siphonPanel(floor?.profile)}${claimPanel(floor?.claim)}${floor?.scope?floorFor(map).panel(floor.scope):''}${floor?.atlas?floorFor(map).panel(floor.atlas):''}
     <p class="clue">${[floor?.meter,tip,extra].filter(Boolean).map(txt).join('<br>')}</p>
     <p>${txt(more)}</p>${row(playButton(),btn('map','지도'),aim==='P'?btn('detour','우회 취소'):btn('journal','모은 단서'))}`);}
    case 'journal':return modal('journal',`<div class="kicker">${day}일차　 /　 기록</div><h2>${txt(game.chapter.title)}</h2>
     <div class="notes">${game.active.log.map((v,i)=>'<p class="clue">'+(i+1)+'. '+txt(v)+'</p>').join('')||'<p>장비를 복구하면 단서가 남는다.</p>'}</div>
     ${game.s.visited.includes('C')&&!game.s.visited.includes('A')?'<p>'+txt(game.site.pre)+'</p>':''}${day>1?memories((game.record.latest?.[day-1]||game.record.days[day-2])?.facts):''}${game.active.pack?pocket(day):''}${playButton()}`);
    case 'use':return use();
    case 'act':return teamAct(n);
    case 'undo':return teamAct('undo');
    case 'clue':showHint=!showHint;return teamView();
    case 'restart':if(page==='team'&&game.openTeam(true))return teamView();break;
    case 'hint':showHint=!showHint;return labView();
    case 'back':return dismiss();
    case 'reset':game.openLab(true,api.mute);return labView();
    case 'check':return modal('check',`<h2>이 현장의 입구로 돌아갈까?</h2><p>여기에서 해결한 장비와 걸음이 초기화돼. 이전 현장에서 모은 단서는 유지돼.</p>${row(btn('retry','다시 시작','warm'),btn('play','계속하기'))}`);
    case 'retry':game.retry();world.set(game.map);return brief(false);
    case 'recover':if(page==='loss'&&game.recover()){world.set(game.map);return walkUI();}break;
    case 'next':day++;return choice();
    case 'final':return album('door');
    case 'group':if(page==='album'&&albumPhase==='door')return album('hands');break;
    case 'aboard':return capture('class','teacher');
    case 'snap':return capture('teacher','board');
    case 'pose':return teacherPose();
    case 'stride':return startTrip();
    case 'answer':return knockBack();
   }
 }
 // 장치에 도착한 순간만 손잡이와 숫자판을 본다. 그 다음 회전과 후진은 사용자가 맡는다.
 function faceDevice(s){
   s.lookAway=false;
   if(s.mode!=='first'||s.floor?.focus!==target(s))return;
   if(radioSide(game.map,s)||day===14&&!game.map.site&&s.floor.focus==='B'&&s.floor.q.stage===1&&s.x===13&&s.z===5){s.dir=0;return;}
   if(Number.isInteger(s.floor.face)&&onPoint(s))s.dir=s.floor.face;
   else if(day===5&&game.map.site===1&&s.x===1&&s.z>=7&&s.z<=11)s.dir=s.floor.q.stage===4?0:2;
   else if(day===1&&!game.map.site&&s.floor.focus==='C'&&(s.floor.balance||onPoint(s)))s.dir=1;
   else if(s.floor.profile&&onPoint(s))s.dir=1;
   else if(s.floor.listen&&onPoint(s))s.dir=3;
   else if(day===3&&game.map.site===4&&s.floor.focus==='B'&&(onPoint(s)||s.floor.balance))s.dir=0;
   else if(s.floor.focus==='A'&&onPoint(s))s.dir=day===6&&game.map.site===5?2:0;
 }
 function step(d){
   if(page!=='walk')return;
   const {s}=game;
   if(s.mode==='first'){
     if(d%2&&radioSide(game.map,s)){
       walking(d);s.dir=0;s.lookAway=false;game.save();hud();return;
     }
     if(d%2){s.lookAway=true;s.dir=(s.dir+d)%4;game.save();note('');return;}
     const old=s.dir,before=s.step;
     walking((old+d)%4);s.dir=old;
     if(before!==s.step&&(!s.lookAway||onPoint(s)))faceDevice(s);
     game.save();hud();
   }else{
     if(s.lookAway)s.lookAway=false;
     walking(d);
   }
 }
 function click(e){
   const el=e.target.closest('button');
   if(!el||!root.contains(el)||el.disabled)return;
   if(el.dataset.lab!==undefined&&page==='lab')return manipulate(Number(el.dataset.lab));
   if(el.dataset.go?.startsWith('move-')&&e.detail)return;
   if(e.detail&&page==='watch'&&/^watchstep-[0-3]$/.test(el.dataset.go)&&game.watch.at(day)?.repeat!==false)return;
   command(el.dataset.go);
 }
 let rubbingStroke=null;
 function down(e){
   if(page==='lab'&&game.lab?.rubbing==='paper'&&e.target.closest('[data-graphite]')&&!(e.button>0)){
     rubbingStroke={x:e.clientX,y:e.clientY,id:e.pointerId,lab:game.lab};
     e.preventDefault();return;
   }
   const id=e.target.closest('button')?.dataset.go;
   if(page==='watch'&&/^watchstep-[0-3]$/.test(id)&&game.watch.at(day)?.repeat!==false){
     if(e.target.closest('button').disabled||e.button>0)return;
     e.preventDefault();
     const d=Number(id.slice(-1));
     hold=game.watch.canHold(day,d)?{d,id:e.pointerId,night:true,phase:game.watch.pending(day).q.phase}:null;
     nextMove=performance.now()+360;
     return watchStep(d);
   }
   if(escort&&id==='halt'){e.preventDefault();leaveEscort();return;}
   if(escort&&id?.startsWith('move-'))leaveEscort();
   if(!id?.startsWith('move-')||page!=='walk')return;
   e.preventDefault();const d=Number(id.slice(-1));
   hold={d,id:e.pointerId};nextMove=performance.now()+360;step(d);
 }
 function release(e){
   const p=rubbingStroke;rubbingStroke=null;hold=null;
   if(!p||e?.type!=='pointerup'||e.pointerId!==p.id||page!=='lab'||game?.lab!==p.lab)return;
   const x=e.clientX-p.x,y=e.clientY-p.y;
   if(Math.max(Math.abs(x),Math.abs(y))<22)return;
   manipulate(Math.abs(x)>Math.abs(y)?x<0?3:1:y<0?0:2);
 }
 function key(e){
   if(!live||e.ctrlKey||e.altKey||e.metaKey)return;
   if(e.code==='KeyR'&&['brief','found'].includes(page)&&$('[data-go="suggest"]')){
     e.preventDefault();if(!e.repeat)command('suggest');return;
   }
   if(e.code==='KeyG'&&['walk','found'].includes(page)){
     if(escort||exitRoad()){e.preventDefault();if(!e.repeat){if(escort)leaveEscort();else follow();}}
     return;
   }
   if(escort&&['Escape','KeyE'].includes(e.code)){e.preventDefault();leaveEscort();return;}
   if(e.code==='Escape'){
     e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
     if(page==='walk')menu();else if(page==='guide')command('leave');
     else if(['menu','map','why','block','lab','team','check','journal'].includes(page))dismiss();else if(page==='home'||page==='ridge'||page==='supply')onTitle();else home();return;
   }
   if(page==='watch'){
     const i=({KeyW:0,ArrowUp:0,KeyD:1,ArrowRight:1,KeyS:2,ArrowDown:2,KeyA:3,ArrowLeft:3,KeyE:4,KeyF:5})[e.code];
     if(i!==undefined){
       e.preventDefault();if(e.repeat)return;
       if(game.watch.canHold(day,i)){hold={d:i,code:e.code,night:true,phase:game.watch.pending(day).q.phase};nextMove=performance.now()+360;}
       else hold=null;
       return watchStep(i);
     }
     if(e.code==='Backspace'||e.code==='KeyH'){
       e.preventDefault();release();if(!e.repeat)command(e.code==='Backspace'?'watchundo':'watchhint');
     }
     return;
   }
   if(page==='supply'){
     const val=({KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyE:'up',Space:'up',Enter:'up'})[e.code];
     if(val){
       if(e.code!=='KeyE'&&val==='up'&&e.target?.closest?.('button'))return;
       e.preventDefault();if(!e.repeat)controlPickup(val);
     }
     return;
   }
   if(page==='ridge'||page==='supplies'){
     if(e.repeat)return;
     if(page==='ridge'&&['KeyE','Space','Enter'].includes(e.code)){e.preventDefault();command('radio');}
     else if(page==='supplies'&&/^(Digit|Numpad)[12]$/.test(e.code)){e.preventDefault();command('pick-'+(Number(e.code.at(-1))-1));}
     return;
   }
   if(page==='album'){
     const id=albumPhase==='teacher'&&['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)?'pose':
       albumPhase==='platform'&&['KeyW','ArrowUp'].includes(e.code)?'stride':
       ['Space','KeyE','Enter'].includes(e.code)?({door:'group',class:'aboard',teacher:'snap',board:'stride',platform:'stride',train:'answer'})[albumPhase]:null;
     if(id){e.preventDefault();if(!e.repeat)command(id);}
     return;
   }
   if(page==='lab'&&(e.code==='Slash'||e.code==='KeyH'&&(game.lab?.mirrorKeys||game.lab?.switchKeys||0)<8)){
     e.preventDefault();if(!e.repeat)command('hint');return;
   }
   if(page==='lab'&&['물에 잠긴 녹음함','교각 녹음함','교각 점검 로봇','관측창 차광막','고가교 관측판','초소 손발전기','초소 통행 기록','빗물에 가린 문패','인화기 기록지','숙직실 전화','모종판 아래','우산 운반대'].includes(game.lab?.title)){
     const i=({KeyA:2,ArrowLeft:2,KeyD:0,ArrowRight:0,KeyW:3,ArrowUp:3,KeyS:1,ArrowDown:1,Backspace:4,KeyE:5,Enter:5})[e.code];
     if(i!==undefined){e.preventDefault();if(!e.repeat)manipulate(i);return;}
     if(e.code==='KeyH'){e.preventDefault();if(!e.repeat)command('hint');return;}
   }
   if(page==='lab'&&game.lab?.title==='되돌아온 불빛'){
     const i=({KeyA:2,ArrowLeft:2,KeyD:0,ArrowRight:0,KeyW:3,ArrowUp:3,KeyS:1,ArrowDown:1,KeyL:4,KeyE:5,Enter:5})[e.code];
     if(i!==undefined){e.preventDefault();if(!e.repeat&&(i!==4||game.lab.lantern))manipulate(i);return;}
     if(e.code==='KeyH'){e.preventDefault();if(!e.repeat)command('hint');return;}
   }
   if(page==='lab'&&(game.lab?.mirrorKeys||game.lab?.switchKeys)){
     const lab=game.lab,i=e.code==='KeyL'&&lab.lantern?lab.mirrorKeys:
       /^Key[A-H]$/.test(e.code)?e.code.charCodeAt(3)-65:-1;
     if(i>=0&&(i<(lab.mirrorKeys||lab.switchKeys)||e.code==='KeyL')){
       e.preventDefault();
       if(!e.repeat&&$('[data-lab="'+i+'"]:not(:disabled)'))manipulate(i);
       return;
     }
   }
   if(page==='lab'&&game.lab?.rubbing){
     const i=({KeyW:0,ArrowUp:0,KeyD:1,ArrowRight:1,KeyS:2,ArrowDown:2,KeyA:3,ArrowLeft:3,KeyE:4,Enter:4})[e.code];
     if(i!==undefined){e.preventDefault();if(!e.repeat)manipulate(i);return;}
     if(e.code==='KeyH'){e.preventDefault();if(!e.repeat)command('hint');return;}
   }
   if(page==='lab'&&(game.lab?.port||['사진 받침','다락 채광창','중정 약도','물시계 물레'].includes(game.lab?.title))){
     if(game.lab.title==='물시계 물레'&&(e.code==='KeyF'||e.code==='Digit4'||e.code==='Numpad4')){
       e.preventDefault();if(!e.repeat)manipulate(3);return;
     }
     const i=/^(Digit|Numpad)[123]$/.test(e.code)?Number(e.code.at(-1))-1:
       ({KeyA:0,ArrowLeft:0,KeyD:1,ArrowRight:1,KeyE:2})[e.code];
     if(i!==undefined){e.preventDefault();if(!e.repeat)manipulate(i);return;}
     if(e.code==='KeyH'){e.preventDefault();if(!e.repeat)command('hint');return;}
   }
   if(page==='lab'&&['방송함 빗소리','사진 밑 물막','두 줄의 안내','식당의 손 그림자','빗물통 아래 시간표','내일의 두 문','송신실 미닫이문','사라진 두 줄','역 광장 물받이','지붕 위 수신기','온실 물받이','창 너머 우산','드론 착륙대','산장 안테나','야간 당직의 전화'].includes(game.lab?.title)){
     const i=({KeyA:2,ArrowLeft:2,KeyD:0,ArrowRight:0,KeyW:3,ArrowUp:3,KeyS:1,ArrowDown:1,Backspace:4,KeyE:5,Enter:5})[e.code];
     if(i!==undefined){e.preventDefault();if(!e.repeat)manipulate(i);return;}
     if(e.code==='KeyH'){e.preventDefault();if(!e.repeat)command('hint');return;}
   }
   if(page==='lab'&&game.lab?.title==='2호 야간 안내도'){
     const n=({Digit1:0,Numpad1:0,Digit2:1,Numpad2:1})[e.code];
     if(n!==undefined){e.preventDefault();if(!e.repeat)manipulate(n);return;}
     if(e.code==='KeyH'){e.preventDefault();if(!e.repeat)command('hint');return;}
   }
   if(page==='lab'&&game.instrument==='도르래'){
     const k=({KeyA:0,KeyD:0,Digit1:0,KeyE:1,Digit2:1,Backspace:2})[e.code];
     if(k!==undefined){e.preventDefault();if(!e.repeat)manipulate(k);return;}
     if(e.code==='KeyH'){e.preventDefault();if(!e.repeat)command('hint');return;}
   }
   if(page==='lab'&&['계단 배수관','모형 누수계','시험 수차','우회 물길'].includes(game.lab?.title)){
     const i=({KeyD:0,ArrowRight:0,KeyS:1,ArrowDown:1,KeyA:2,ArrowLeft:2,KeyW:3,ArrowUp:3,Backspace:4,KeyE:5})[e.code];
     if(i!==undefined){e.preventDefault();if(!e.repeat)manipulate(i);return;}
     if(e.code==='KeyH'){e.preventDefault();if(!e.repeat)command('hint');return;}
   }
   if(page==='lab'&&game.lab?.title==='꽃집 수색 로봇'){
     const k=({KeyD:0,ArrowRight:0,Digit2:1,Numpad2:1,KeyA:2,ArrowLeft:2,Digit1:3,Numpad1:3,Backspace:4,KeyE:5})[e.code];
     if(k!==undefined){e.preventDefault();if(!e.repeat)manipulate(k);return;}
   }
   if(page==='lab'&&['건널판 점검 로봇','난간 점검 로봇','방송실 수색 로봇','세 지붕의 불빛','물에 잠긴 거울','대합실 탐사차','짐수레 수문','시험 종','이어폰 걸쇠','하선 안내 로봇','안내판 탐사차','방수 셔터 탐사차','물속의 받침','분수대 점검 로봇'].includes(game.lab?.title)&&e.code==='KeyH'){e.preventDefault();if(!e.repeat)command('hint');return;}
   if(page==='lab'&&['건널판 점검 로봇','난간 점검 로봇','끝방 수색 로봇','운반교 수색 로봇','방송실 수색 로봇','세 지붕의 불빛','물에 잠긴 거울','대합실 탐사차','짐수레 수문','시험 종','이어폰 걸쇠','하선 안내 로봇','안내판 탐사차','방수 셔터 탐사차','물속의 받침','분수대 점검 로봇','연못 탐사정','관찰창 탐사차'].includes(game.lab?.title)){
     if(game.lab.title==='연못 탐사정'&&(e.code==='KeyS'||e.code==='ArrowDown')){e.preventDefault();return;}
     const k=({KeyD:0,ArrowRight:0,KeyS:1,ArrowDown:1,KeyA:2,ArrowLeft:2,KeyW:3,ArrowUp:3,Backspace:4,KeyE:5})[e.code];
     if(k!==undefined){e.preventDefault();if(!e.repeat)manipulate(k);return;}
   }
   if(page==='team'){
     if(game.s.photoBeam===1){
       const i=({KeyW:0,ArrowUp:0,KeyD:1,ArrowRight:1,KeyS:2,ArrowDown:2,KeyA:3,ArrowLeft:3,KeyE:4})[e.code];
       if(i!==undefined){e.preventDefault();if(!e.repeat)teamAct(i);return;}
     }
     const k=/^(Digit|Numpad)[1-5]$/.test(e.code)?'act-'+(Number(e.code.at(-1))-1):({KeyH:'clue',Backspace:'undo'})[e.code];
     if(k){e.preventDefault();if(!e.repeat&&$('[data-go="'+k+'"]:not(:disabled)'))command(k);}
     return;
   }
   if(page!=='walk'){
     if(!e.repeat&&e.code==='KeyE'&&['brief','found','link','why','map'].includes(page))command($('[data-go="watch"]')?'watch':'play');
     if(e.code==='KeyM'&&page==='map'&&!e.repeat)command('play');
     return;
   }
   const d=({ArrowUp:0,KeyW:0,ArrowRight:1,KeyD:1,ArrowDown:2,KeyS:2,ArrowLeft:3,KeyA:3})[e.code];
   if(d!=null){
     e.preventDefault();if(e.repeat)return;
     if(escort)leaveEscort();
     hold={d,code:e.code};nextMove=performance.now()+310;step(d);return;
   }
   const act=({KeyM:'map',KeyV:'view',KeyE:'use',KeyH:'why',KeyP:'menu'})[e.code];
   if(act&&!e.repeat){e.preventDefault();command(act);}
 }
 function up(e){if(e.code===hold?.code)release();}
 function blur(){leaveEscort();release();pausePickup();if(live){game.save();last=0;}}
 function frame(now){
   if(!live)return;
   const elapsed=last?Math.max(0,(now-last)/1000):0,dt=Math.min(.24,elapsed);
   last=now;
   if(passing&&!document.hidden)passDoor(dt);
   if(bellClock){
     if(page!=='lab')bellClock=null;
     else if(!document.hidden&&ringPanel(bellClock.panel,bellClock,dt))sound('knock',true);
   }
   if(trip?.moving&&!document.hidden)travel(dt);
   if(ridge&&!document.hidden){
     if(page==='supply')movePickup(dt);
     ending.update(dt);engine.renderer.setRenderTarget(null);
     engine.renderer.render(ending.scene,ending.camera);
   }
   if(!document.hidden&&['walk','lab','team','found','brief','map'].includes(page))game.time(Math.min(1,elapsed));
   if(!document.hidden&&page==='watch'){
     game.watch.time(day,Math.min(1,elapsed));
     if(hold?.night&&now>=nextMove){nextMove=now+189;watchStep(hold.d);}
   }
   if(page==='walk'){
     if(escort)walkTogether(now);
     if(hold&&now>=nextMove){nextMove=now+165;step(hold.d);}
     if(noticeAt&&now>noticeAt)note('');
     const beat=game.s?.floor?.beat;
     if(beat&&page==='walk'){
       const pin=$('.pulse-strip em'),phase=game.active.seconds%beat.period;
       if(pin){
         pin.style.left=100*phase/beat.period+'%';
         pin.parentNode.classList.toggle('still',phase>=beat.open&&phase<=beat.close);
       }
     }
   }
   if((dirty||page==='walk')&&game.s){
     const s=game.s;
     const playing=page==='walk'&&!document.hidden;
     const cue=world.render(target(s)===s.focus?s:{...s,focus:'P'},dt,playing,escort?.guide);
     if(playing&&cue){
       if(cue.sound)sound(cue.sound,true);
       const text=$('.float-caption');
       if(text&&text.textContent!==cue.caption)text.textContent=cue.caption;
     }
     dirty=false;
   }
   raf=requestAnimationFrame(frame);
 }
 function resize(){dirty=true;}
 function start(){
   game=expedition(store);world=createFieldWorld(engine,chars);
   live=true;last=0;root.tabIndex=-1;root.hidden=false;
   root.addEventListener('click',click);root.addEventListener('pointerdown',down);
   window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
   window.addEventListener('blur',blur);window.addEventListener('keydown',key,true);window.addEventListener('keyup',up,true);
   window.addEventListener('resize',resize);window.addEventListener('pagehide',blur);
   globalThis.document?.addEventListener?.('visibilitychange',hideEscort);
   if(game.active)world.set(game.map);
   home();raf=requestAnimationFrame(frame);
 }
 function stop(){
   albumPhase='';passing=null;trip=null;prints={};
   lowerRadio();
   if(!live)return;live=false;escort=null;release();
   globalThis.document?.removeEventListener?.('visibilitychange',hideEscort);game.save();game.closeLab();world.clear();game=world=null;
   cancelAnimationFrame(raf);root.removeEventListener('click',click);root.removeEventListener('pointerdown',down);
   window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',release);
   window.removeEventListener('blur',blur);window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',up,true);
   window.removeEventListener('resize',resize);window.removeEventListener('pagehide',blur);
   root.hidden=true;root.replaceChildren();
 }
 return {start,stop};
}
