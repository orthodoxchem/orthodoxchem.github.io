import {cases} from './relayCases.js';
import {createFieldWorld} from './fieldWorld.js';
import {onPoint} from './fieldFloor.js';
import {expedition,pockets} from './fieldGame.js';
import {vec,dirs,block,effects,crossings,items,makeMap} from './fieldRoute.js';

const txt=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pad=n=>String(n).padStart(2,'0');
const btn=(id,label,cls='',extra='')=>`<button type="button" data-go="${id}" class="${cls}" ${extra}>${label}</button>`;
const row=(...parts)=>'<div class="flex">'+parts.join('')+'</div>';
const homeButton=()=>btn('home','여정 보기'),playButton=()=>btn('play','현장으로','primary');
const arrows=['↑','→','↓','←'];
const marker=(map,s,k)=>s.floor?.focus===k?s.floor.marker:map.labels[k];
function chart(map,s,aim,plan){
 const trail=plan.steps,stops=new Map();
 let x=s.x,z=s.z;
 for(const k of trail||[]){x+=vec[k][0];z+=vec[k][1];stops.set(x+z*map.w,k);}
 let svg=`<svg viewBox="0 0 ${map.w*20} ${map.h*20}" role="img" aria-label="길찾기 지도">`;
 s.tiles.forEach((line,r)=>[...line].forEach((c,i)=>{
   const key=i+r*map.w,me=i===s.x&&r===s.z,route=stops.has(key);
   const door=s.trail?.x===i&&s.trail?.z===r||s.cut?.x===i&&s.cut?.z===r;
   const show=s.scan||route||door||Math.abs(i-s.x)+Math.abs(r-s.z)<=5||map.labels[c];
   if(!show)return;
   const wet=s.level[key]<s.water&&!s.repairs?.[i+','+r];
   const goal=s.floor?.focus===aim?s.floor.point[0]===i&&s.floor.point[1]===r:c===aim;
   const col=me?'#91eed7':goal?'#ffbc71':door?'#22695c':c==='#'?'#192636':block[c]?(route?'#cc5838':'#7b4145'):wet?'#275f83':'#355261';
   const sym=me?arrows[s.dir]:goal?'◎':door?'◇':s.visited.includes(c)?'✓':map.labels[c]&&c!==aim?txt(c):block[c]?c:route?'•':'';
   svg+=`<rect x="${20*i}" y="${20*r}" width="19" height="19" rx="2" fill="${col}"/>`;
   if(sym)svg+=`<text x="${20*i+9.5}" y="${20*r+14}" fill="${me||c===aim?'#10212a':'#e6f6ee'}" text-anchor="middle" font-size="14" font-weight="800">${sym}</text>`;
 }));
 return `<div class="mini">${svg}</svg><div class="legend"><b class="amber">◎ ${txt(marker(map,s,aim))}</b><span>• ${plan.gate?'지름길':'일반 경로'}</span>${s.trail||s.cut?'<span class="accent">◇ 열린 샛문</span>':''}${Object.entries(map.labels).filter(([c])=>c!==aim&&!s.visited.includes(c)).map(([c,t])=>`<span>${txt(c)} ${txt(t)}</span>`).join('')}</div></div>`;
}
const memories=f=>Object.values(f||{}).map(v=>'<p class="clue">'+txt(v.memory)+'</p>').join('');
const viaGate=g=>block[g.c][0]+' · '+(g.tools.includes('board')?'구조판 1개':g.c==='X'?'겨울의 부양 1회':g.c==='~'?'리안의 결빙 1회':'도윤의 진동 억제 1회');
const pocket=day=>`<p class="clue"><b>가방 속 이야기　·　${txt(pockets[day-1][0])}</b><br>${txt(pockets[day-1][1])}</p>`;
const target=s=>s.detour&&!s.visited.includes('P')?'P':s.focus;
export function createFields({root,store,engine,api,chars,onTitle,ending}){
 const $=sel=>root.querySelector(sel);
 let game,world,live=false,page='',day=1,raf=0,last=0,dirty=true,under='',showHint=false,hold=null,nextMove=0,notice='',noticeAt=0,turn=0;
 const sounds=new Map();
 function sound(name,synced=false){
   if(api.mute)return;
   const now=performance.now();
   if(!synced&&now-(sounds.get(name)||-999)<135)return;
   sounds.set(name,now);api.fieldSound?.(name);
 }
 const fresh=()=>{dirty=true;hold=null;};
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
   ridge=false;
 }
 function ridgeView(called=false){
   day=1;const c=cases[0];
   const trail=store.get('escapeTrail',null);
   const start=trail?.version===1?(trail.strap?
     '도윤이 손바닥을 폈다. 가방끈에 눌린 자국이 아직 선명하다.':
     '도윤이 빈손을 내려다봤다. “민서야, 네 가방… 카트 밑에 두고 왔어.”'):'터널에서 빠져나온 건 우리 넷이다.';
   if(!ridge&&ending){
     ending.show({four:true});
     ending.drone('ridge');ridge=true;
   }
   page=called?'supplies':'ridge';fresh();
   root.innerHTML=`<div class="summit${ridge?'':' plain'}">
     <div class="flex split"><div class="kicker">2부　 /　 첫날　·　터널 위 고갯길</div>${btn('title','처음 화면')}</div>
     <section tabindex="-1" aria-live="polite">
       <h2>${called?'대답이 없다':'무전기야. …안테나가 부러졌어.'}</h2>
       ${called?`<p>치지직. 화면에 한 줄만 떠 있다. <strong>산장 무전함은 해가 지면 꺼집니다.</strong></p>
       <p>민서가 손을 흔들었다. 드론이 멎었다가 다시 멀어진다. 리안이 길가를 가리켰다. “방금 저 거울이 번쩍였어. 따라가 보자!”</p>
       <p class="supply">물이 바위 위로 올라온다. 하나만 챙겨서 비탈 거울로 가자.</p>
       <div class="grab">${c.options.map((o,i)=>btn('pick-'+i,'<b>'+(i+1)+'</b> '+txt(o.label)+'<small>'+txt(effects[o.effect])+'</small>','option')).join('')}</div>`:
       `<p>${txt(start)} 민서가 무전기를 가리켰다. “겨울아, 우리 여기 있다고 해 봐!”</p>
         ${btn('radio','송신 버튼 누르기　E','primary')}`}
     </section></div>`;
   $('.summit section').focus({preventScroll:true});
 }
 function home(){
   game.closeLab();game.save();
   const a=game.active,r=game.record,n=r.days.length,d=a?.day||Math.min(n+1,14),c=cases[d-1];
   if(!a&&!n)return ridgeView();
   const subtitle=a?a.day+'일차 · '+(a.site+1)+'번째 현장부터':n===14?'14일의 기록을 다시 읽거나 다른 선택을 해 볼 수 있어.':'물에 잠긴 열차를 빠져나왔다. 먼저 떠난 스물여섯 명을 찾아야 한다.';
   const list=cases.map((o,i)=>{
     const replay=i<n,on=i===d-1,allowed=on||replay;
     return btn('day-'+(i+1),`<b>${pad(i+1)}${replay?' ✓':''}</b>${txt(o.place)}`,on?'primary':replay?'cleared':'',allowed?'':'disabled');
   }).join('');
   modal('home',`<div class="flex split"><div class="kicker">터널 30　 /　 2부　 ·　 ${n}일 완료</div>${btn('title','처음 화면')}</div>
     <h1>${n===14&&!a?'서른 명의 사진':'사라진 반을 찾아서'}</h1><p>${txt(subtitle)}</p>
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
      <p>${txt(c.opening)}</p><div class="clue"><b>${txt(c.options[r.pick].label)}</b><br>${txt(c.options[r.pick].reply)}</div><p>${txt(c.ending)}</p>
      ${memories(r.facts)}${game.record.best[d]?.pack?pocket(d):''}
      <small>물자 ${r.pack}/6　·　${r.spent}걸음　·　${r.fails}회 재시도</small>
      ${row(homeButton(),!game.active?btn('again','다른 선택으로 다시 걷기','primary'):'') }`);
     return;
   }
   choice();
 }
 function choice(){
   const c=cases[day-1];
   modal('choice',`<div class="kicker">${day}일차　 /　 ${txt(c.place)}</div><h2>${txt(c.title)}</h2>
     <p>${txt(c.opening)}</p><p class="rule">${txt(c.question)}</p>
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
 function brief(first){
   const a=game.active,c=game.chapter,b=game.site,s=game.s;
   const pond=day===6?game.facts['5-2']?.fact:'';
   const reply=!first?'':pond==='handle'&&a.pick===1?'겨울 “어제 발판도 내가 들어 올렸잖아. 이번엔 내가 잡을게. 넌 좀 앉아.”':c.options[a.pick].reply;
   const title=!a.site&&!a.field.step&&day===1?'해 지기 전에 산장 무전망에 연결하기':c.title;
   modal('brief',`<div class="kicker">${day}일차　 /　 ${txt(c.place)}　 ·　 ${a.site+1} / 6</div>
    <div class="tick">${Array.from({length:6},(_,i)=>'<i class="'+(i<=a.site?'on':'')+'"></i>').join('')}</div>
    <h2>${txt(b.name)}</h2><p class="accent">${txt(title)}</p>${reply?'<p>'+txt(reply)+'</p>':''}
    ${s.lead?'<div class="rule">'+txt(s.lead.memory)+'<br><b class="accent">'+txt(s.lead.effect)+'</b></div>':''}
    <p class="clue">${day===1&&!a.site&&!s.visited.includes('A')?'<b>구조 요청이 전해졌을까?</b><br>':''}${txt(s.floor?.hint||(s.visited.includes('A')?b.after:b.why))}</p>
    <p>${s.visited.length?'이제':'먼저'} <b>${txt(game.job(target(s))[0])}</b>　·　지도에서 ${txt(marker(game.map,s,target(s)))} 찾기</p>
    <small>${first&&day===1?'한 칸 걸을 때마다 물이 찬다. 길에서 멈추거나 장비를 조작할 땐 물도 멈춘다. ':''}${txt(effects[c.options[a.pick].effect])}　·　${s.limit-s.spent}걸음 남음</small>
    ${row(playButton(),game.alternate?btn('parallel',txt(game.map.labels[game.alternate])+'부터 가기'):'',btn('guide','조작법'),homeButton())}`);
 }
 function walkUI(){
   page='walk';fresh();notice='';noticeAt=0;turn=0;
   root.innerHTML=`<header class="cap"><section><div class="kicker"></div><h2></h2></section><div class="meter"></div>${btn('menu','메뉴')}</header>
    <div class="map-toggle">${btn('view','시점')+btn('map','지도')}</div>
    <div class="manual">${[0,3,2,1].map(i=>btn('move-'+i,arrows[i],'','aria-label="'+dirs[i]+'"')).join('')}</div>
    <footer class="bar"><div class="lead" aria-live="polite"></div><div class="flex cmds"></div></footer>`;
   hud();root.focus({preventScroll:true});
 }
 function hud(){
   if(page!=='walk')return;
   const {s,map,active:a}=game,k=target(s),c=s.tiles[s.z][s.x],rem=s.limit-s.spent;
   const {direct,fast}=crossings(map,s,k),plan=(s.shortcut===k&&fast)||direct;
   const way=plan.steps,d=way[0];let next=0;
   while(next<way.length&&way[next]===d)next++;
   const task=s.floor?.focus===k?s.floor:null;
   const alt=k!=='P'&&c===game.alternate,ready=alt||onPoint(s,k)||c==='P'&&!s.visited.includes('P');
   const dest=marker(map,s,k),heading=game.job(k)[0];
   $('.cap .kicker').textContent=day+'일차　'+map.place+'　'+(a.site+1)+'/6';
   $('.cap h2').textContent=alt?game.job(c)[0]:heading;
   $('.meter').classList.toggle('low',rem<18);
   $('.meter').innerHTML=`<b>${rem}</b> 걸음<i style="--left:${100*rem/s.limit}%"></i>`;
   $('[data-go="view"]').textContent=s.mode==='over'?'1인칭':'위에서 보기';
   const relative=(d-s.dir+4)%4;
   const turnHint=s.mode==='first'?['↑ 전진 '+next+'칸','오른쪽으로 돌기','↓ 뒤로 '+next+'칸','왼쪽으로 돌기'][relative]:arrows[d]+' '+dirs[d]+' '+next+'칸';
   const route=task&&onPoint(s,k)?task.prompt:alt?map.labels[c]+'부터 해도 돼. 계속 가면 '+dest+'까지 '+plan.cost+'걸음':ready?game.job(c)[0]:way.length?turnHint+'　·　'+dest+'까지 '+plan.cost+'걸음':dest+' 표식을 찾아가자';
   const footing=s.deepStep?'물길 · 2걸음　':s.mode==='first'?dirs[s.dir]+'을 보는 중 · ':'';
   const preview=plan.gate?viaGate(plan.gate):fast&&fast.cost+4<=direct.cost?'지도에서 '+(direct.cost-fast.cost)+'걸음 단축 가능':'';
   const pending=!ready&&map.labels[c]&&!s.visited.includes(c)&&c!==k?'여기는 '+map.labels[c]+' · 지금은 '+dest+' 쪽으로':s.rescue?'구조대가 놓은 발판을 따라가자.':'';
   $('.lead').innerHTML=`<b class="${ready?'amber':'accent'}">${txt(notice||route)}</b><small>${footing}능력 ${s.cell}　구조판 ${s.bridge}　침수 ${Math.round(s.water*100)}%</small>${pending||preview?'<small class="amber">'+txt(pending||preview)+'</small>':''}`;
   const act=ready?btn('use',c==='>'?(s.rescue?'친구들과 합류 E':'나가기 E'):c==='P'?'챙기기 E':c==='F'?'돕기 E':c==='C'?'살피기 E':'조작 E','primary'):k==='P'?btn('detour','우회 취소'):btn('why','목표 H');
   if(task&&!(c==='P'&&!s.visited.includes('P'))){
     const beat=task.beat;
     const clock=beat?'<div class="pulse-strip" aria-hidden="true"><i style="left:'+beat.open/beat.period*100+'%;width:'+(beat.close-beat.open)/beat.period*100+'%"></i><em></em></div>':'';
     const line=task.balance?(s.deepStep?'물길 · 2걸음　':'')+task.meter:ready?task.meter+'　·　'+task.prompt:route;
     $('.lead').innerHTML='<b class="'+(ready?'amber':'accent')+'">'+txt(line)+'</b>'+clock+
       '<small>'+txt(notice&&!beat?notice:task.hint)+'</small>'+
       (task.listen?'<small class="float-caption amber" aria-live="polite"></small>':'')+
       (beat&&notice?'<small class="amber">'+txt(notice)+'</small>':!ready&&!task.balance?'<small>'+txt(task.meter)+'</small>':'');
     $('.cmds').innerHTML=ready?btn('use',txt(task.prompt)+' E','primary'):btn('why','힌트 H');
   }else $('.cmds').innerHTML=act+(matchMedia('(pointer:coarse),(max-width:680px)').matches?'':btn('guide','조작법'));
   dirty=true;
 }
 function note(msg){
   notice=msg;noticeAt=msg?performance.now()+2150:0;hud();
 }
 function walking(d,how=''){
   if(page!=='walk'||!vec[d])return;
   const {s}=game,[dx,dz]=vec[d],c=s.tiles[s.z+dz]?.[s.x+dx],cost=block[c];
   if(cost&&!how){
     turn=d;
     const rest=day===6&&c==='~';
     modal('block',`<div class="kicker">${dirs[d]} 지름길</div><h2>${cost[0]}</h2><p>${rest?'리안이 손목을 쉬고 있어. 오늘 급류는 구조판으로만 건널 수 있다.':cost[1]+'. 힘을 아끼려면 지도에서 돌아갈 길을 확인하자.'}</p>
      ${row(s.cell&&!rest?btn('power','능력 쓰기 · '+s.cell+' 남음','primary'):'',s.bridge&&c!=='X'?btn('board','구조판 놓기 · '+s.bridge+' 남음'):'',btn('play','돌아가기'))}`);return;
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
     if(onPoint(s,target(s))||s.tiles[s.z][s.x]==='P'&&!s.visited.includes('P')||s.tiles[s.z][s.x]===game.alternate||s.floor?.balance)hold=null;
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
   if(s.floor&&c!=='P'){
     hold=null;
     if(world.busy?.(s.floor.q))return note('잠깐, 부표와 유리를 같이 보자.');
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
   if(game.openLab(false,api.mute)){showHint=false;return labView();}
   const msg=game.inspect(c);
   if(!msg)return note('먼저 '+map.labels[s.focus]+' 표식까지 이동해.');
   sound('pick');found(c,msg);
 }
 function found(k,msg){
   const next=game.job(target(game.s))[0];
   const watch=k==='A'&&(day===13&&game.map.site===4||day===14&&game.map.site===5);
   const onward=watch?btn('watch',day===13?'건너편 창문 보기':'구조 열차 맞이하기','primary'):playButton();
   modal('found',`<div class="kicker">${txt(game.site.name)}　 /　 ${txt(game.map.labels[k])}</div><h2>${txt(game.job(k)[0])}</h2>
      <p class="clue">${txt(msg).replaceAll('\n','<br>')}</p>${k==='P'&&game.active.pack===1?pocket(day):''}<p>다음은 <b class="accent">${txt(next)}</b></p>${row(onward,btn('map','지도'))}`);
 }
 function teamView(lastButton=null){
   const cfg=game.joint,work=game.active.team;
   if(!cfg||!work)return walkUI();
   const {line,scene,goal,hint,buttons}=cfg.view(work.state);
   const actions=buttons.map((label,i)=>btn('act-'+i,'<kbd>'+(i+1)+'</kbd>'+txt(label||'—'),'choice-key',label?'':'disabled aria-label="지금은 쓸 수 없는 동작"')).join('');
   const top=$('.modal')?.scrollTop||0;
   const label=game.s.focus==='A'?cfg.instrument:game.map.labels.F+(game.map.labels.F==='민서'?'와':'과')+' 함께';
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
   if(k==='A')return found(k,[out.text,game.site.clue,game.site.after].filter(Boolean).join('\n'));
   const msg=[out.text,game.job('F')[2],out.bonus?'힘을 아꼈다. 이번 현장에서 능력을 한 번 더 쓸 수 있다.':''].filter(Boolean).join('\n');
   found('F',msg);
 }
 function labView(lastButton=null){
   const {lab,station}=game;
   const [title,why]=game.job(station);
   const top=$('.modal')?.scrollTop||0;
   modal('lab',`<div class="kicker">${txt(game.site.name)}　 /　 ${txt(game.instrument)}</div>
      <h2>${txt(title)}</h2><p>${txt(why)}</p>
      <p class="accent">${txt(lab.goal)}</p><div class="field-lab">${lab.view()}</div>
      <p class="lab-reply" role="status">${txt(lab.feedback||'')}</p>
      ${showHint?'<p class="clue">'+txt(lab.hint)+'</p>':''}
      ${row(btn('hint',showHint?'힌트 접기':'힌트 보기'),btn('reset','처음 상태'),btn('back','현장으로'))}`,'lab');
   if(lastButton!==null) $('[data-lab="'+lastButton+'"]')?.focus({preventScroll:true});
   $('.modal').scrollTop=top;
 }
 function manipulate(i){
   const k=game.station;
   if(game.act(i)){
     sound('solve');
     const text=k==='A'?game.site.clue+(game.s.focus==='>'?'\n'+game.site.after:''):game.job(k)[2];
     found(k,text);
   }else{if(game.instrument!==items.echo)sound('tick');labView(i);}
 }
 function finish(){
   const last=game.site.after,early=game.map.order==='CAFB>',r=game.next();
   if(!r)return;
   sound('solve');
   if(r.run){
     if(day===14)return album('door');
     const c=cases[day-1];
     modal('evening',`<div class="kicker">${day}일차　 /　 현장 6곳 통과</div><h2>${txt(c.title)}</h2>
       <p>${txt(c.ending)}</p><small>${r.run.spent}걸음 · 비상 가방 ${r.run.pack}/6 · 재시도 ${r.run.fails}회</small>
       ${row(day<14?btn('next','다음 날 · '+txt(cases[day].place),'primary'):btn('final','구조 열차에 오르기','primary'),homeButton())}`);return;
   }
   world.set(game.map);
   if(early)modal('link',`<div class="kicker">굽잇길 정차대　 /　 길 안내 신호 수신</div><h2>${txt(game.site.name)}으로</h2><p>${txt(last)}</p>${playButton()}`);
   else brief(false);
 }
 let albumPhase='',beats=0;
 function album(phase){
   const r=game.record,run=r.latest?.[14]||r.days[13];
   if(!run||game.active)return home();
   albumPhase=phase;beats=0;
   const fact=run.facts?.['14-6']?.fact;
   const door=phase==='door',photo=phase==='class';
   const greeting=fact==='heard'?'민서 “아까 내가 잡아 준댔지. 도윤아, 먼저 들어가.”':
     '민서 “도윤아. 이번엔 내가 문 잡을게. 너 먼저 가.”';
   const place=door?'해솔역　 /　 중앙 홀':photo?'해솔역　 /　 2번 승강장':'구조 열차　 /　 3호차';
   const line=door?greeting:photo?'두 번, 쉬고 한 번. 도윤이 내 손을 똑같이 눌러 주고 민서 옆을 지나갔다.'+
     (fact==='pocket'?' 민서가 은결이에게 이어폰 한쪽을 건넸다. “너 들으라고 녹음했어.”':' 리안이 날 맨 앞으로 끌었다. “뒤에 서면 또 안 나와.”'):
     '뒤에서 내 등받이를 두 번, 한 박자 쉬고 한 번 더 쳤다. 이번엔 내가 손을 뻗었다.';
   const fromPier=run.facts?.['14-5']?.fact;
   const arrival=fromPier==='front'?'나는 뒤를 돌아봤다. 리안이 발판에서 마지막으로 내려왔다. ':fromPier==='rear'?'내 발이 바닥에 닿자 그제야 리안이 줄을 놓았다. ':'';
   const detail=door?arrival+'민서가 오른손으로 문을 당겼다. 도윤이 문턱에서 멈췄다. 5호차에서처럼 손잡이로 뻗은 손이 떨렸다. 나는 도윤의 손등에 손을 얹었다.':
     photo?'선생님이 휴대폰을 가로로 돌리셨다. “이제 다 보인다. 겨울아, 네가 신호 줘.”':'';
   const caption=door?'민서가 문을 잡고 도윤이를 기다린다':photo?'3호차에 모였던 우리 반 서른 명이 해솔역에서 다시 모였다':'겨울이 뒷자리의 민서를 돌아봤다';
   const action=door?btn('group','도윤의 손등에 그 신호 보내기　E','primary'):photo?btn('aboard','하나, 둘, 셋!　E','primary'):btn('answer','민서 쪽 등받이 두드리기　E','primary');
   modal('album',`<div class="kicker">${place}</div>
     <h2>${door?'열린 문':photo?'서른 명의 사진':'매점 갈래?'}</h2>
     <canvas class="portrait" width="1280" height="640" role="img" aria-label="${caption}"></canvas>
     <p>${line}</p>${detail?'<p class="dim">'+detail+'</p>':'<div class="reply" aria-live="polite">툭　툭　　　툭</div>'}
     ${row(action,homeButton())}`,'album');
   world.set(makeMap(14,5,cases[13].sites[5]));
   try{world.photograph($('.portrait'),phase);}
   catch(e){console.error('사진 렌더링 실패',e);$('.portrait').hidden=true;}
   finally{world.clear();}
   if(photo){
     const sign=$('.portrait');
     for(const delay of [0,220,815])setTimeout(()=>{
       if(sign.isConnected&&live&&page==='album'&&albumPhase==='class')sound('mtick');
     },delay);
   }
   if(phase==='train'){
     const current=$('.reply');
     sound('shutter');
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
   modal('ending',`<div class="kicker">터널 30　 /　 구조 열차</div><h1>우리 반 단체방</h1>
    <canvas class="portrait print" width="1280" height="640" role="img" aria-label="선생님이 보내 준 해솔역 단체 사진"></canvas>
    <p>${txt(note)} 그때 선생님이 사진을 보내셨다.</p>
    <p class="clue">홍리안　“겨울이 이번엔 안경만 나온 거 아니지?”<br>한겨울　“응. 나도 보여. 다 보여.”</p>
    <small>14일 · 84개 현장 · 비상 가방 ${count}개 · 누적 플레이 ${time?time+'분':'1분 미만'}</small>${row(homeButton(),btn('title','처음 화면','primary'))}`,'album');
   world.set(makeMap(14,5,cases[13].sites[5]));
   try{world.photograph($('.portrait'),'class');}catch(e){console.error('사진 렌더링 실패',e);$('.portrait').hidden=true;}finally{world.clear();}
 }
 function guide(){
   under=page;
   modal('guide',`<div class="kicker">지상 생존　 /　 조작법</div><h2>먼저 밝은 고리를 찾아가자</h2>
     <p class="help">위에서 볼 때 W A S D 또는 방향키로 한 칸씩 걷고, 표식 위에서 E로 조작해. 화면의 화살표와 행동 버튼을 눌러도 돼. 다음 갈림길까지의 방향과 거리는 아래에 표시돼.</p>
     <p class="help">V로 1인칭 전환. 앞뒤로 걷고 좌우 키로 돌아본다. M으로 경로를 보고 H로 목표를 확인해. 먼저 회수한 가방은 다음 현장에도 힘을 보태 줘.</p>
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
   const {map,s}=game,k=target(s),via=k==='P',opt=s.spent<s.limit&&!s.visited.includes('P');
   const plain=crossings(map,s),pack=opt?crossings(map,s,'P'):null;
   const {direct,fast}=via?pack:plain,plan=(s.shortcut===k&&fast)||direct;
   let extra='';
   if(opt){
     const [x,z]=map.marks.P,spent=pack.direct.cost;
     const water=Math.min(.96,s.water+(.96-s.water)*spent/Math.max(1,s.limit-s.spent));
     const after=crossings(map,{...s,x,z,spent:s.spent+spent,water}).direct;
     extra=spent+after.cost;
   }
   const tag=game.active.pack?'구조판과 능력':'구조판과 능력, 오늘의 짧은 이야기';
   modal('map',`<div class="kicker">${day}일차　 /　 ${txt(map.place)}　·　${s.limit-s.spent}걸음 남음</div>
    <h2>${txt(game.job(k)[0])}</h2>${chart(map,s,k,plan)}
    <div class="route-choices">${btn('regular','일반 경로　'+direct.cost+'걸음',plan.gate?'':'chosen','aria-pressed="'+!plan.gate+'"')}
      ${fast?btn('shortcut','지름길　'+fast.cost+'걸음<small>'+viaGate(fast.gate)+'</small>',plan.gate?'chosen':'','aria-pressed="'+!!plan.gate+'"'):''}</div>
    <small>${plan.loses?'<b class="amber">도착하기 전에 길이 잠겨. 다른 길을 찾아보자.</b>':plan.gate?'붉은 칸에서 어떻게 건널지 정해. 지금은 물자를 쓰지 않아.':'물에 잠길 칸은 두 걸음으로 계산했어.'}</small>
    ${opt?`<small>P 비상 가방　·　${tag}<br>일반 경로로 다음 목표까지 직행 ${plain.direct.cost}걸음 / 가방 경유 ${extra}걸음</small>`:''}
    ${row(playButton(),game.alternate?btn('parallel',txt(map.labels[game.alternate])+'부터 · '+crossings(map,s,game.alternate).direct.cost+'걸음'):'',opt?btn('detour',via?'원래 목표로 안내':'가방까지 안내'):'')}`,'route-panel');
 }
 function command(id){
   if(!id||!live)return;
   const [k,val]=id.split('-'),n=Number(val);
   if(k==='move')return step(n);
   switch(k){
    case 'day':return choose(n);
    case 'radio':if(page==='ridge'){if(ridge)ending.drone('called');sound('radioNoise');return ridgeView(true);}break;
    case 'pick':if(['choice','supplies'].includes(page)&&game.begin(day,n)){
      const direct=page==='supplies';
      lowerRadio();world.set(game.map);
      if(direct){
        walkUI();sound('pick');
        return note('밝은 고리가 비탈 거울이야. 걸을 때만 물이 차. M으로 길을 봐.');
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
    case 'power':case 'board':{const d=turn;walkUI();return walking(d,k);}
    case 'view':game.s.mode=game.s.mode==='over'?'first':'over';faceDevice(game.s);game.save();return note(game.s.mode==='first'?'좌우로 돌기 · 앞으로 걷기':'위에서 보기 · 위쪽이 북쪽이야.');
    case 'map':return mapUI();
    case 'parallel':if(game.prioritize(game.alternate))return page==='map'?mapUI():walkUI();break;
    case 'regular':case 'shortcut':
      if(page!=='map')return;
      game.s.shortcut=k==='shortcut'?target(game.s):null;game.save();return mapUI();
    case 'detour':game.s.detour=!game.s.detour;game.s.shortcut=null;game.save();return walkUI();
    case 'why':{
     const floor=game.s.floor,route=floor?crossings(game.map,game.s).direct.steps:[];
     const tip=floor?'<p class="clue">'+txt(floor.meter)+'<br>'+txt(route.length?'지도에서 ◎까지　'+route.map(d=>arrows[d]).join(' '):'여기서 '+floor.prompt+' E')+'</p>':'';
     return modal('why',`<div class="kicker">${txt(game.map.place)}　 /　 ${txt(marker(game.map,game.s,game.s.focus))}</div><h2>${txt(game.job()[0])}</h2>${tip}
     <p>${txt(game.job()[1])}</p>${row(playButton(),btn('map','지도'),btn('journal','모은 단서'))}`);}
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
    case 'group':return album('class');
    case 'aboard':return album('train');
    case 'answer':return knockBack();
   }
 }
 // 장치에 도착한 순간만 손잡이와 숫자판을 본다. 그 다음 회전과 후진은 사용자가 맡는다.
 function faceDevice(s){
   s.lookAway=false;
   if(s.mode!=='first'||!s.floor)return;
   if(day===5&&game.map.site===1&&s.x===1&&s.z>=7&&s.z<=11)s.dir=s.floor.q.stage===4?0:2;
   else if(day===1&&!game.map.site&&s.floor.focus==='C'&&(s.floor.balance||onPoint(s)))s.dir=1;
   else if(s.floor.listen&&onPoint(s))s.dir=3;
   else if(day===3&&game.map.site===4&&s.floor.focus==='B'&&(onPoint(s)||s.floor.balance))s.dir=0;
   else if(s.floor.focus==='A'&&onPoint(s))s.dir=day===6&&game.map.site===5?2:0;
 }
 function step(d){
   if(page!=='walk')return;
   const {s}=game;
   if(s.mode==='first'){
     if(d%2){s.lookAway=true;s.dir=(s.dir+d)%4;game.save();note('');return;}
     const old=s.dir,before=s.step;
     walking((old+d)%4);s.dir=old;
     if(before!==s.step&&(!s.lookAway||onPoint(s)))faceDevice(s);
     game.save();hud();
   }else walking(d);
 }
 function click(e){
   const el=e.target.closest('button');
   if(!el||!root.contains(el)||el.disabled)return;
   if(el.dataset.lab!==undefined&&page==='lab')return manipulate(Number(el.dataset.lab));
   if(el.dataset.go?.startsWith('move-')&&e.detail)return;
   command(el.dataset.go);
 }
 function down(e){
   const id=e.target.closest('button')?.dataset.go;if(!id?.startsWith('move-')||page!=='walk')return;
   e.preventDefault();const d=Number(id.slice(-1));
   hold={d,id:e.pointerId};nextMove=performance.now()+360;step(d);
 }
 function release(){hold=null;}
 function key(e){
   if(!live||e.ctrlKey||e.altKey||e.metaKey)return;
   if(e.code==='Escape'){
     e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
     if(page==='walk')menu();else if(page==='guide')command('leave');
     else if(['menu','map','why','block','lab','team','check','journal'].includes(page))dismiss();else if(page==='home'||page==='ridge')onTitle();else home();return;
   }
   if(page==='ridge'||page==='supplies'){
     if(e.repeat)return;
     if(page==='ridge'&&['KeyE','Space','Enter'].includes(e.code)){e.preventDefault();command('radio');}
     else if(page==='supplies'&&/^(Digit|Numpad)[12]$/.test(e.code)){e.preventDefault();command('pick-'+(Number(e.code.at(-1))-1));}
     return;
   }
   if(page==='album'&&['Space','KeyE','Enter'].includes(e.code)){
     e.preventDefault();if(!e.repeat)command(albumPhase==='door'?'group':albumPhase==='class'?'aboard':'answer');return;
   }
   if(page==='lab'&&game.lab?.title==='끝방 수색 로봇'){
     const k=({KeyD:0,ArrowRight:0,KeyS:1,ArrowDown:1,KeyA:2,ArrowLeft:2,KeyW:3,ArrowUp:3,Backspace:4,KeyE:5})[e.code];
     if(k!==undefined){e.preventDefault();if(!e.repeat)manipulate(k);return;}
   }
   if(page==='team'){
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
     hold={d,code:e.code};nextMove=performance.now()+310;step(d);return;
   }
   const act=({KeyM:'map',KeyV:'view',KeyE:'use',KeyH:'why',KeyP:'menu'})[e.code];
   if(act&&!e.repeat){e.preventDefault();command(act);}
 }
 function up(e){if(e.code===hold?.code)release();}
 function blur(){release();if(live){game.save();last=0;}}
 function frame(now){
   if(!live)return;
   const elapsed=last?Math.max(0,(now-last)/1000):0,dt=Math.min(.24,elapsed);
   last=now;
   if(ridge&&!document.hidden){
     ending.update(dt);engine.renderer.setRenderTarget(null);
     engine.renderer.render(ending.scene,ending.camera);
   }
   if(!document.hidden&&['walk','lab','team','found','brief','map'].includes(page))game.time(Math.min(1,elapsed));
   if(page==='walk'){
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
     const cue=world.render(target(s)===s.focus?s:{...s,focus:'P'},dt,playing);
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
   if(game.active)world.set(game.map);
   home();raf=requestAnimationFrame(frame);
 }
 function stop(){
   albumPhase='';
   lowerRadio();
   if(!live)return;live=false;release();game.save();game.closeLab();world.clear();game=world=null;
   cancelAnimationFrame(raf);root.removeEventListener('click',click);root.removeEventListener('pointerdown',down);
   window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',release);
   window.removeEventListener('blur',blur);window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',up,true);
   window.removeEventListener('resize',resize);window.removeEventListener('pagehide',blur);
   root.hidden=true;root.replaceChildren();
 }
 return {start,stop};
}
