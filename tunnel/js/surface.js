import {createJourney,chapters,names,rank} from './surfaceStory.js';
import {createSurfaceWorld} from './surfaceWorld.js';

const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const no=i=>String(i).padStart(2,'0');
const btn=(k,txt,i=0,cls='',title='')=>'<button type="button" class="'+cls+'" data-do="'+k+'" data-i="'+i+'"'+(title?' aria-label="'+esc(title)+'"':'')+'>'+txt+'</button>';
const key=(s)=>'<kbd>'+s+'</kbd>';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const gauges={
 align:'반사된 얼굴을 빈 테두리에 끌어 놓자.',
 mirror:'빛의 점을 가로로 끌어 도착을 맞춘다.',
 rise:'밝은 거울을 위로 끌어 올린다.',
 signal:'빛을 보낼 창을 눌러 선택한다.',
 offset:'시간을 좌우로 밀면 시계가 바뀐다.',
 filter:'잡음으로 의심되는 세로줄을 누른다.',
 echo:'아랫줄을 두드려 긴 신호와 짧은 신호를 바꾼다.',
 rotate:'지도 모형을 눌러 돌려 본다.',
 pulse:'윗줄에서 내가 보낼 횟수를 바꿔 본다.',
 shade:'표지를 눌러 차광벽을 열고 닫는다.',
 shutters:'아래 시간 띠를 끌어 겹치는 구간을 고른다.',
 retime:'도착점을 끌어 출발 시각을 조절한다.',
 recheck:'두 점을 가로로 끌어 같은 칸에 맞춘다.'
};

// 화면 크기와 관계없이 계기판 안의 좌표는 312 × 108이다.
export function onGauge(id,x,y,initial){
 const col=(v,max)=>clamp(Math.round(v),0,max);
 const slot=col((x-49)/38,6);
 if(id==='align')return [[0,col((x-43)/23,4)],[1,col((69-y)/15,2)]];
 if(id==='mirror')return [[initial,col(slot-initial,3)]];
 if(id==='rise')return [[1,col((89-y)/33,2)]];
 if(id==='signal')return [[2,col((y-21)/32,2)]];
 if(id==='offset')return [[initial,col(x/62.4-.5,4)]];
 if(id==='filter')return [[0,x<84?0:x<150?1:2]];
 if(id==='pulse')return [[0,2-col((x-90)/73,2)]];
 if(id==='shutters')return [[1,x<96?0:x<140?1:2]];
 if(id==='retime')return [[0,col(slot-1,3)]];
 if(id==='recheck')return [[initial,col(slot-initial-1,2)]];
 return [];
}

// 조절할 때마다 다시 그리는 관측 화면. 값은 실시간 재계산하고 판정은 확인할 때만 한다.
export function diagram(n,s){
 const [a,b,c]=s.sliders;
 const ink='#ecf4ef',dim='#688b9c',warm='#ffc687',cool='#81e3d8';
 const bar=(x,y,w,h,col=dim)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2" fill="'+col+'"/>';
 const line=(x,y,u,v,col=dim,dashed=false)=>'<path d="M'+x+' '+y+'L'+u+' '+v+'" fill="none" stroke="'+col+'" stroke-width="2" '+(dashed?'stroke-dasharray="4 5"':'')+'/>';
 const txt=(x,y,t,col=ink,size=12)=>'<text x="'+x+'" y="'+y+'" fill="'+col+'" font-size="'+size+'" text-anchor="middle">'+esc(t)+'</text>';
 const dot=(x,y,col=cool,r=5)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+col+'"/>';
 let p='';
 switch(n.id){
 case 'rotate':
  p+='<g transform="rotate('+((a-2)*90)+' 155 52)">'+bar(100,21,110,62,'#456374')+bar(123,35,65,37,'#9a6947')+bar(139,66,36,8,warm)+line(95,63,121,52,ink)+line(198,35,224,62,cool)+line(214,62,224,62,cool)+line(224,53,224,62,cool)+'</g>';
  p+=txt(46,37,'처마 그늘',dim)+txt(265,38,'↘ 내리막',cool)+txt(155,101,'나  ·  '+n.rows[1][1][b],warm);break;
 case 'pulse':case 'echo':
  for(let i=0;i<2;i++){
   const y=30+i*46;p+=txt(36,y+5,i?'수신':'발신');p+=line(69,y,305,y);
   const signals=n.id==='pulse'?Array(i?3:3-a).fill(0):i?[a,b,c]:[0,0,1];
   signals.forEach((v,j)=>p+=bar(90+j*73,y-8,v?48:16,16,i?cool:warm));
  }break;
 case 'shade':{
  const x=b?2:11; p+=txt(42,19,a?'24℃':'냉각 중',warm)+txt(220,19,'여진석 표지   '+x+'칸',ink);
  for(let i=0;i<12;i++)p+=bar(15+i*24,32,18,32,i<x?ink:'#29475b');
  p+=txt(153,90,c?'같은 통로  ·  24℃  ·  2칸':'세척실  ·  17℃  ·  1칸',cool);break;}
 case 'signal':{
  const y=a?65:92;const ty=[21,53,86][c];p+=dot(25,20,warm,9)+line(25,20,134,y,warm)+line(120,y+10,148,y-10,b?ink:dim);
  if(b)p+=line(134,y,244,ty,a?cool:warm,!a);
  [21,53,86].forEach((h,i)=>p+=bar(247,h-10,5,20,i===2?cool:dim)+txt(280,h+5,['높은 창','벽','관리창'][i]));
  p+=txt(65,93,a?'5 cm':'0 cm',cool);break;}
 case 'offset':case 'shutters':{
  const hours=n.id==='offset';
  if(hours){
   const fmt=v=>no(Math.floor(v/60))+':'+no(v%60),corr=[-7,-4,0,4,7];
   for(const [i,j] of [[0,0],[1,corr[a]-7],[2,corr[b]+4]]){
    const y=23+i*31;p+=txt(33,y,['등대','창고','전망대'][i])+txt(100,y,fmt(840+j),j===0?cool:warm)+txt(177,y,fmt(860+j),j===0?cool:warm)+txt(265,y,i?fmt(858+j):'가려짐',ink);
   }
  }else{
   const k=[3,0,-3][a];for(let i=0;i<=14;i+=2)p+=txt(70+i*16,16,30+i,dim,11);
   p+=txt(33,39,'왼쪽')+txt(33,62,'오른쪽')+bar(70,28,65,14,warm)+bar(70+(5+k)*16,51,81,14,cool)+bar(70+[0,2,5][b]*16,82,[17,33,33][b],9,ink);
  }break;}
 case 'align':
  p+='<rect x="78" y="25" width="67" height="58" rx="18" fill="none" stroke="'+cool+'" stroke-dasharray="5 3"/>';
  for(const [x,y,col] of [[43+23*a,69-15*b,warm],[194,54,cool]]){
   const winter=col===warm,hair=winter?'#292943':'#9d224a';
   p+='<g transform="translate('+x+' '+y+')">'+dot(0,0,col,23)+dot(-18,1,'#F39188',4)+dot(18,1,'#F39188',4)+dot(0,0,'#ffe0c8',18)
    +'<path d="'+(winter?'M-18 0Q-23-21 0-20Q21-23 18 3L9-9L6-4L1-9L-9-3L-9-9Z':'M-19 8Q-24-21 0-20Q22-21 19 8L14-6L5-6L2-13L1-6H-15Z')+'" fill="'+hair+'"/>'
    +dot(-7,0,'#332232',2.35)+dot(7,0,'#332232',2.35)
    +'<path d="M-4 8Q0 11 4 8" fill="none" stroke="#a45558" stroke-width="1.8"/>'
    +(winter?'<path d="M-16 -3H-2V1Q-9 10-16 1ZM-2 -1H2M2 -3H16V1Q9 10 2 1Z" stroke="#222235" stroke-width="1.7" fill="none"/>':'')+'</g>';
  }break;
 case 'filter':
  for(let i=0;i<4;i++){
   const y=19+i*23;p+=txt(30,y+4,no(i)+'시',ink,11)+line(54,y,306,y);
   if(i<3)p+=dot(117,y,a===0?warm:dim,4);
   p+=dot(54+[17,19,22,24][i]*6.3,y,cool,5)+txt(274,y-3,[17,19,22,24][i]+'분',ink,11);
   if(a===2)for(let j=0;j<4;j++)p+=line(54+63*j,4,54+63*j,96,warm,true);
  }break;
 case 'rise':{
  const h=a===0?Math.min(1,b):b,y=89-33*h;
  p+=line(60,22,302,22,cool,true)+line(114,y,274,y,warm)+bar(84,y-7,28,14,ink)+bar(270,14,16,17,cool)+txt(36,28,'5cm')+txt(36,93,'0cm')+txt(184,62,(h*2.5)+' cm',warm);break;}
 default:{
  const pos=n.id==='mirror'?s.sliders.map((v,i)=>v+i):n.id==='retime'?[a+b]:[a+1,b+2];
  for(let i=0;i<=6;i++)p+=line(49+38*i,18,49+38*i,101,i===3?cool:'#344a59',i!==3)+txt(49+38*i,13,i,i===3?cool:dim,11);
  pos.forEach((v,i)=>{let y=30+i*19;p+=txt(23,y+4,i+1)+bar(49,y-1,v*38,2,dim)+dot(49+v*38,y,v===3?cool:warm);});
 }}
 return '<svg class="sf-chart" role="img" aria-label="'+esc(n.title)+' 실험 표시" viewBox="0 0 312 108" xmlns="http://www.w3.org/2000/svg">'+p+'</svg>';

}

export function createSurface({root,store,onTitle,engine,api,chars}){
 const journey=createJourney(store);
 let world,live=false,modal='',raf=0,last=0,drag=null,gauge=null,force=false,keys=new Set(),sound=null,previous='',top=55,lower=0;
 const $=s=>root.querySelector(s);
 const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 function tone(high=false){
  if(api?.mute||!window.AudioContext)return;
  try{
   if(!sound)sound=new window.AudioContext();
   if(sound.state==='suspended')sound.resume().catch(()=>{});
   const t=sound.currentTime;
   for(const [freq,offset] of high?[[392,0],[587.33,.105],[783.99,.21]]:[[328,0]]){
    const osc=sound.createOscillator(),gain=sound.createGain();osc.frequency.value=freq;
    gain.gain.setValueAtTime(.0001,t+offset);gain.gain.exponentialRampToValueAtTime(.033,t+offset+.016);gain.gain.exponentialRampToValueAtTime(.0001,t+offset+.27);osc.connect(gain);gain.connect(sound.destination);osc.start(t+offset);osc.stop(t+.3+offset);
   }
  }catch{/* 음소거 기기 */}
 }
 function start(flags={},resume=false){
  if(live)stop();journey.start(flags,resume);
  world=createSurfaceWorld(engine,chars||globalThis.T30?.chars);live=true;modal='';last=0;force=true;previous='';
  root.tabIndex=-1;
  root.innerHTML='<div class="sf-sky"></div><div class="sf-look" aria-label="끌어서 주변 둘러보기"></div><div class="sf-header"></div><div class="sf-pins"></div><div class="sf-reset"></div><div class="sf-panel" aria-live="polite"></div><div class="sf-popup" hidden></div>';
  root.addEventListener('click',click);window.addEventListener('keydown',keydown,true);window.addEventListener('keyup',keyup,true);
  root.addEventListener('pointerdown',grab);root.addEventListener('pointermove',adjust);
  root.addEventListener('lostpointercapture',drop);
  window.addEventListener('blur',blur);window.addEventListener('resize',measure);
  $('.sf-look').addEventListener('pointerdown',e=>{if(!live||modal)return;drag=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId);});
  $('.sf-look').addEventListener('pointermove',e=>{
   if(!drag||modal)return;world.look((e.clientX-drag[0])*.0035,(e.clientY-drag[1])*.0027);
   drag=[e.clientX,e.clientY];force=true;
  });
  $('.sf-look').addEventListener('lostpointercapture',()=>drag=null);
  paint();root.focus({preventScroll:true});frame(performance.now());
 }
 function stop(){
  if(!live)return;live=false;cancelAnimationFrame(raf);blur();modal='';world.clear();world=null;
  root.removeEventListener('click',click);window.removeEventListener('keydown',keydown,true);window.removeEventListener('keyup',keyup,true);window.removeEventListener('blur',blur);window.removeEventListener('resize',measure);
  root.removeEventListener('pointerdown',grab);root.removeEventListener('pointermove',adjust);
  root.removeEventListener('lostpointercapture',drop);
  root.replaceChildren();if(sound)sound.close().catch(()=>{});sound=null;
 }
 function blur(){keys.clear();drag=null;gauge=null;}
 function grab(e){
  if(!live||modal||journey.node.kind!=='lab'||journey.state.success||!e.target.closest('.sf-chart'))return;
  e.preventDefault();
  const svg=e.target.closest('.sf-chart'),mat=svg.getScreenCTM()?.inverse();
  if(!mat)return;
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(mat),id=journey.node.id;
  if(['echo','rotate','shade'].includes(id)){
   command('slide',id==='echo'?clamp(Math.round((pt.x-90)/73),0,2):id==='shade'?1:0);return;
  }
  const row=id==='offset'?(pt.y<62?0:1):clamp(Math.round((pt.y-30)/19),0,id==='mirror'?3:1);
  gauge={id,mat,pointer:e.pointerId,row};
  root.setPointerCapture(e.pointerId);adjust(e);
 }
 function adjust(e){
  if(!gauge||gauge.pointer!==e.pointerId||journey.node.id!==gauge.id)return;
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(gauge.mat);
  let dirty=false;
  for(const [i,newValue] of onGauge(gauge.id,pt.x,pt.y,gauge.row)){
   const delta=newValue-journey.state.sliders[i];
   if(delta)dirty=journey.act('slide',i,delta)||dirty;
  }
  if(dirty){const p=$('.sf-panel'),y=p.scrollTop;paint();p.scrollTop=y;}
 }
 function drop(e){if(gauge?.pointer===e.pointerId)gauge=null;}
 function frame(now){
  if(!live)return;
  raf=requestAnimationFrame(frame);
  const dt=Math.min(.09,(now-last)/1000);
  if(!force&&(document.hidden||modal||((now-last)<(engine.soft?160:reduce?100:34))))return;
  force=false;last=now;
  if(keys.size){
   const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
   world.walk(axis('KeyD','KeyA')*dt*1.6,axis('KeyS','KeyW')*dt*1.6);
   world.look(axis('ArrowLeft','ArrowRight')*dt,axis('ArrowUp','ArrowDown')*.72*dt);
  }
  const w=root.clientWidth||innerWidth,h=root.clientHeight||innerHeight;
  const layout=world.render(dt,w,h,top,lower||h*.67)||[];
  const pins=$('.sf-pins').children;
  for(let i=0;i<layout.length;i++){
   if(!pins[i])continue;
   const [x,y]=layout[i],cw=Math.min(110,w/3-5);
   pins[i].style.left=clamp(x,cw/2+3,w-cw/2-3)+'px';
   pins[i].style.top=clamp(y,top+22,Math.max(top+22,lower-33))+'px';
   pins[i].style.opacity=(x<-25||x>w+25)?'.4':'1';
  }
 }
 function panel(n,s){
  const header='<div class="sf-kicker">'+esc(n.title)+'</div>',go=txt=>btn('advance',txt+' '+key('E'),0,'sf-confirm');
  switch(n.kind){
   case 'line':{
    const [speaker,words]=n.lines[s.line];return '<div class="sf-speech"><div class="sf-speaker">'+esc(speaker)+' <small>'+no(s.line+1)+' / '+no(n.lines.length)+'</small></div><p>'+esc(words)+'</p></div>'+go(s.line+1===n.lines.length?'계속':'다음');
   }
   case 'pick':return header+'<p>'+esc(n.ask)+'</p><div class="sf-answers">'+n.options.map(([t],i)=>btn('pick',key(i+1)+esc(t),i)).join('')+'</div>';
   case 'look':return header+'<p>'+esc(s.note||'장면 속 표시를 눌러 살펴보자. 주변은 손가락이나 마우스로 끌어 볼 수 있다.')+'</p><div class="sf-actions"><span>'+s.seen.length+' / '+n.items.length+' 조사</span>'+n.items.map(([label],i)=>btn('look',(s.seen.includes(i)?'✓ ':key(i+1))+esc(label),i,s.focus===i?'sf-chosen':'')).join('')+(journey.complete()?go('이동'):'')+'</div>';
   case 'lab':{
   const detail=s.note?'<p class="sf-result '+(s.success?'sf-ok':'')+'">'+esc(s.note)+'</p>':'<small class="sf-gesture">'+esc(gauges[n.id])+'</small>';
    return '<div class="sf-labgrid"><div>'+header+'<p>'+esc(n.ask)+'</p>'+diagram(n,s)+'</div><div class="sf-adjust">'+n.rows.map(([name,opts],i)=>'<div class="sf-row '+(s.active===i?'sf-chosen':'')+'"><span>'+esc(name)+'</span>'+(s.success?'<b>'+esc(opts[s.sliders[i]])+'</b>':btn('minus','−',i,'',name+' 이전')+btn('slide',esc(opts[s.sliders[i]]),i,'sf-value',name+' '+opts[s.sliders[i]])+btn('plus','+',i,'',name+' 다음'))+'</div>').join('')+detail+'<div class="sf-actions">'+(s.success?go('계속'):btn('hint','힌트 '+key('H'))+btn('test','확인 '+key('E'),0,'sf-confirm'))+'</div></div></div>';
   }
   case 'photo':return header+'<p>'+['나만 아직 화면 밖이다. 출발 신호를 보내던 하람이 손을 내린다.','한 걸음. 민서가 손을 뻗어 문을 잡는다.','두 걸음. 리안이 옆자리를 비운다.','이쪽을 봐. 내가 가운데 설 때까지 기다려 줘서 고마워.'][s.steps]+'</p>'+go(s.steps===3?'사진 찍기':'한 걸음 앞으로');
   case 'end':return '<div class="sf-endtitle">2학년 3반 · 오늘 먼저 출발할 사람들</div><p>'+esc(s.memory.fifth==='child'?'시온 옆으로 차를 가져왔다. 출석부에 이름은 서른. 오늘 대답을 못 한 칸은 채우지 않았다.':'처음으로 내 얼굴이 다른 애들이랑 똑같은 크기로 가운데 찍혔다. 서른 명의 첫봄.')+'</p><div class="sf-actions">'+btn('png','사진 저장')+btn('log','지나온 날들')+btn('title','제목 화면으로',0,'sf-confirm')+'</div>';
  }
 }
 function paint(){
  const n=journey.node,s=journey.state;
  const items=journey.book.filter(o=>o.c===n.c),at=items.findIndex(o=>o.id===n.id)+1;
  world.set(n,s);force=true;
  root.dataset.sf=n.kind;
  $('.sf-header').innerHTML='<div class="sf-route"><small>달 없는 땅　/　'+no(n.c)+'　·　'+esc(n.day)+'</small><b>'+esc(n.place)+'</b><i><em style="width:'+Math.round(at/items.length*100)+'%"></em></i></div><div class="sf-tools">'+btn('log','수첩 '+key('N'))+btn('menu','메뉴 '+key('Esc'))+'</div>';
  $('.sf-reset').innerHTML=n.world==='photo'?'':btn('reset','시점 복귀');
  $('.sf-pins').innerHTML=n.kind==='look'?n.items.map(([txt],i)=>btn('look',(s.seen.includes(i)?'✓ ':no(i+1)+' ')+esc(txt),i,s.seen.includes(i)?'sf-found':'')).join(''):'';
  const p=$('.sf-panel');
  p.innerHTML=panel(n,s);p.scrollTop=0;
  if(previous!==n.id){previous=n.id;if(!reduce&&p.animate)p.animate([{opacity:.25,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:170});}
  measure();
 }
 function measure(){top=$('.sf-header').getBoundingClientRect().bottom;lower=$('.sf-panel').getBoundingClientRect().top;force=true;}
 function popup(which=''){
  blur();modal=which;
  const el=$('.sf-popup'),s=journey.state,n=journey.node;
  root.querySelectorAll('.sf-header,.sf-look,.sf-panel,.sf-reset,.sf-pins').forEach(a=>a.inert=!!which);
  if(!which){el.hidden=true;el.innerHTML='';root.focus({preventScroll:true});measure();return;}
  el.hidden=false;
  const banner='<div class="sf-route"><small>2부 '+no(n.c)+' · '+esc(n.day)+' · 자동 저장</small><b>'+esc(chapters[n.c-1])+'</b></div>';
  const head='<div class="sf-actions">'+banner+btn('close','돌아가기',0,'sf-confirm')+'</div>';
  const stats='<p>리안 · '+rank(s.aff)+'　'+s.aff+' / 100　　조사 '+s.found+'　 실험 '+s.labs+'　 힌트 '+s.hints+'</p>';
  const speaker=s.flags.plan===0?'후미 L8 · 준영과 가온':s.flags.plan===1?'5호차 C5 · 준영':s.flags.plan===2?'5호차 C5 · 가온':'후미 L8 · 태린';
  const body=which==='log'?stats+'<div class="sf-entry"><small>터널에서 온 기록</small><p>'+speaker+'　·　'+(s.flags.broadcast?'매일 아침 방송':'셋씩 인계')+(s.flags.echoes?.length?'　·　잔향 '+s.flags.echoes.length+'개':'')+'</p></div>'+[...s.journal].reverse().map(([,d,title,text,lines])=>lines?.length>1?'<details class="sf-entry"><summary>'+esc(d)+' · '+esc(title)+'　<small>대화 '+lines.length+'줄</small></summary>'+lines.map(([who,words])=>'<p><b>'+esc(who)+'</b>　'+esc(words)+'</p>').join('')+'</details>':'<div class="sf-entry"><small>'+esc(d)+' · '+esc(title)+'</small><p>'+esc(text)+'</p></div>').join(''):
   stats+'<div class="sf-actions">'+btn('log','기억과 선택 보기')+btn('mute',api?.mute?'소리 켜기':'소리 끄기')+btn('title','저장하고 제목으로')+'</div><p>장면을 끌어 시선을 돌리고 표시된 물건을 눌러 조사한다. 조사할 곳은 대화창 아래에서도 고를 수 있다. 수첩은 지난 대화와 선택을 기억한다.</p><p>W A S D 이동　방향키 시선　E · 스페이스 진행　숫자 선택　N 수첩　H 실험 힌트　Esc 메뉴</p><p>실험은 위아래 키로 줄을 고르고 좌우 키로 값을 바꾼다. 틀려도 재시도할 수 있다. 여진석과 결정화는 작품 속 설정이다.</p><div class="sf-chapters">'+chapters.map((name,i)=>'<span class="'+(n.c===i+1?'sf-current':'')+'">'+no(i+1)+'　'+esc(name)+(n.c>i+1?'　✓':'')+'</span>').join('')+'</div>';
  el.innerHTML='<div class="sf-paper" role="dialog" aria-modal="true" aria-label="'+(which==='log'?'수첩':'메뉴')+'">'+head+'<div class="sf-scroll">'+body+'</div></div>';
  el.querySelector('button').focus({preventScroll:true});
 }
 function picture(){
  const s=journey.state;
  world.render(0,1480,880,0,880);
  const image=document.createElement('canvas');image.width=1560;image.height=1200;const g=image.getContext('2d');
  g.fillStyle='#fbf4dc';g.fillRect(0,0,1560,1200);g.drawImage(engine.renderer.domElement,40,40,1480,880);
  g.fillStyle='#172a36';g.textAlign='center';g.font='bold 40px sans-serif';g.fillText('2학년 3반 · 오늘 먼저 출발할 사람들',780,991);
  g.font='24px sans-serif';for(let i=0;i<3;i++)g.fillText(names.slice(i*10,i*10+10).join('　'),780,1049+i*43);
  g.font='20px sans-serif';g.fillText('첫봄　·　'+s.found+'개의 기록　/　'+s.labs+'개의 실험',780,1181);
  const a=document.createElement('a');a.download='터널30_첫봄_단체사진.png';a.href=image.toDataURL('image/png');a.click();force=true;
 }
 function command(k,i=0){
  if(k==='close')return popup();
  if(k==='title'){stop();onTitle();return;}
  if(k==='menu'||k==='log'){popup(modal===k?'':k);return;}
  if(k==='mute'){api?.setMute?.(!api?.mute);popup(modal);return;}
  if(modal)return;
  if(k==='reset'){world.reset();force=true;return;}
  if(k==='png'){try{picture()}catch{const p=$('.sf-panel p');if(p)p.textContent='사진 저장을 지원하지 않는 환경입니다. 이 화면을 캡처해 주세요.'}return;}
  const n=journey.node,s=journey.state;
  if(k==='advance'){
   if(n.kind==='pick'||s.done)return;
   if(n.kind==='lab'&&!s.success)k='test';
   else if(n.kind==='look'&&!journey.complete()){k='look';i=n.items.findIndex((_,j)=>!s.seen.includes(j));}
   else if(n.kind==='photo'&&s.steps<3)k='walk';
   else k='next';
  }
  if(k==='plus'||k==='minus'){if(!journey.act('slide',i,k==='plus'?1:-1))return;}
  else if(!journey.act(k,i))return;
  tone(k==='test'&&s.success||k==='next'&&s.done);paint();
  if(k==='test'||k==='hint'||k==='slide'||k==='plus'||k==='minus'){
   const p=$('.sf-panel');if(p.scrollHeight>p.clientHeight)p.scrollTop=p.scrollHeight;
  }
 }
 function click(e){const a=e.target.closest?.('button[data-do]');if(!a||!root.contains(a))return;command(a.dataset.do,+a.dataset.i);}
 function keydown(e){
  if(!live||e.ctrlKey||e.altKey||e.metaKey)return;
  const k=e.code,n=journey.node,s=journey.state;
  if(k==='Tab')return;
  if((k==='Enter'||k==='Space')&&e.target?.tagName==='BUTTON'&&!e.repeat)return;
  if(!/^(Escape|Key[WASDEHNR]|Arrow(Up|Down|Left|Right)|Space|Enter|Digit[1-9]|Numpad[1-9])$/.test(k))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(k==='Escape'){if(!e.repeat)popup(modal?'':'menu');return;}
  if(k==='KeyN'){if(!e.repeat)command('log');return;}
  if(modal)return;
  if(k==='KeyR'){command('reset');return;}
  if(k==='KeyH'){if(!e.repeat)command('hint');return;}
  if(['KeyE','Space','Enter'].includes(k)){if(!e.repeat)command('advance');return;}
  if(n.kind==='lab'&&!s.success&&k.startsWith('Arrow')){
   if(k==='ArrowUp'||k==='ArrowDown'){s.active=(s.active+(k==='ArrowUp'?-1:1)+n.rows.length)%n.rows.length;paint();}
   else command(k==='ArrowLeft'?'minus':'plus',s.active);return;
  }
  if(k.startsWith('Digit')||k.startsWith('Numpad')){
   if(!e.repeat)command(n.kind==='pick'?'pick':n.kind==='look'?'look':'slide',+k.slice(-1)-1);return;
  }
  if(n.kind==='photo'&&k==='KeyW'){if(!e.repeat)command('advance');return;}
  keys.add(k);force=true;
 }
 function keyup(e){if(!live)return;keys.delete(e.code);}
 return {start,stop,get state(){return journey.state},get node(){return journey.node},get running(){return live},get active(){return live},action:command};
}
