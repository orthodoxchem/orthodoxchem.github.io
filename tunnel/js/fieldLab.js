import {viaduct} from './viaduct.js';
import {hillCamera} from './hillCamera.js';
import {deskBell} from './deskBell.js';
import {dynamo} from './ridgePost.js';
import {lodgeCall} from './lodgeCall.js';
import {stairDrain} from './stairDrain.js';
import {modelWheel} from './modelWheel.js';
import {postFilm} from './postFilm.js';
import {photoWick} from './photoWick.js';
import {awningRain} from './awningRain.js';
import {printShop} from './printShop.js';
import {landingTray} from './landingTray.js';
import {signFilm} from './signFilm.js';
import {signFlow} from './signFlow.js';
import {atticPhoto} from './atticPhoto.js';
import {roofRadio} from './roofRadio.js';
import {gateDawn} from './gateDawn.js';
import {lampBeam,roofLight} from './glassYard.js';
import {seedTray} from './seedTray.js';
import {stormTray,stormGlass} from './glassStorm.js';
import {boothDoor} from './boothDoor.js';
import {railSpout} from './railSpout.js';
import {rainMic} from './stationBell.js';
import {lodgeAntenna} from './lodgeAntenna.js';
import {trackLock} from './trackLock.js';
import {cartScout} from './cartScout.js';
import {portTask} from './portTask.js';
import {intakeTask} from './intakeTask.js';
import {tagScout} from './tagScout.js';
import {railScout} from './railScout.js';
import {skidScout} from './skidScout.js';
import {roomScout} from './roomScout.js';
import {boothScout} from './boothScout.js';
import {ticketScout} from './ticketScout.js';
import {bridgeScout} from './bridgeScout.js';
import {freightLatch} from './freightLatch.js';
import {caseCamera} from './caseCamera.js';
import {readingPool} from './readingPool.js';
import {earLead} from './earLead.js';
import {waterDial} from './waterDial.js';
import {diningHands} from './diningHands.js';
import {relayTape} from './northRelay.js';
import {deckScout} from './deckScout.js';
import {foldScout} from './foldScout.js';
import {shutterScout} from './shutterScout.js';
import {fountainScout} from './fountainScout.js';
import {pondScan} from './pondScan.js';
import {flowerScout,bloom} from './flowerScout.js';
import {stationRubbing} from './stationRubbing.js';
import {trailLight} from './trailLight.js';
// 현장 장비 8종. 상태는 세션 안에만 두고, 빛·물·신호는 같은 상태에서 계산해 그린다.
// solution()은 검사용 초기 해법의 복사본이다. 조작 화면은 플레이어의 입력만 반영한다.
const MINT='#86e7cd', INK='#101f2c', PALE='#edf6f3', AMBER='#ffbf77', DIM='#91abb9', EDGE='#426075';
const ABC='ABCDEFGHIJKLMN';
const range=n=>Array.from({length:n},(_,i)=>i);
const mod=(n,d)=>(n%d+d)%d;
const sum=a=>a.reduce((s,n)=>s+n,0);
const pick=(arr,rng)=>arr[rng(arr.length)];
function shuffled(values,rng){
  const a=values.slice();
  for(let i=a.length-1;i>0;i--){
    const j=rng(i+1);[a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function random(seed,day,kind){
  let v=(0x6d2b79f5+seed+day*10007)>>>0;
  for(const s of kind)v=Math.imul(v^s.charCodeAt(0),16777619);
  return max=>{
    v^=v<<13;v^=v>>>17;v^=v<<5;
    return Math.floor((v>>>0)/4294967296*max);
  };
}
const style=`<style>
.field-lab .fl-work{max-width:440px;margin:0 auto;color:#edf6f3;font:600 14px/1.35 system-ui,sans-serif;font-variant-numeric:tabular-nums;word-break:keep-all}
.field-lab .fl-work *{box-sizing:border-box}
.field-lab .fl-work svg{width:100%;display:block;height:auto;font-family:inherit;overflow:visible}
.field-lab .fl-work .fl-panel{border:1px solid #385668;border-radius:12px;background:#091824;padding:5px 5px 3px;margin-bottom:8px}
.field-lab .fl-work .fl-controls{display:grid;gap:6px;margin:6px 0;align-items:stretch}
#field .field-lab .fl-work button[data-lab]{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:4px;min-width:0;min-height:42px;margin:0;padding:6px 4px;border:1px solid #557488;background:#1a3445;color:#edf6f3;border-radius:9px;font:inherit;line-height:1.25;box-shadow:none;cursor:pointer;touch-action:manipulation}
#field .field-lab .fl-work button[data-lab] small{display:block;width:100%;font-size:12px;font-weight:550;color:#c7d9e1}
#field .field-lab .fl-work button[data-lab].fl-on{border-color:#86e7cd;background:#153c3e;color:#a5ffe5}
#field .field-lab .fl-work button[data-lab].fl-warn{border-color:#ffbf77;background:#412d20;color:#ffd9a8}
#field .field-lab .fl-work button[data-lab]:hover{border-color:#9deedb}
#field .field-lab .fl-work button[data-lab]:active{background:#325566}
#field .field-lab .fl-work button[data-lab]:focus-visible{outline:3px solid #ffbf77;outline-offset:1px;z-index:1}
.field-lab .fl-work .fl-note{display:flex;gap:5px 12px;flex-wrap:wrap;align-items:center;justify-content:space-between;color:#c5d9e2;font-size:13px;margin:4px 0 6px}
.field-lab .fl-work .fl-note strong{color:#86e7cd;font-weight:750}
#field .field-lab .fl-work .fl-tile[data-lab]{position:relative;display:block;padding:0;height:clamp(46px,8vh,66px)}
.field-lab .fl-work .fl-tile svg{height:100%;width:100%;overflow:hidden}
.field-lab .fl-work .fl-tilerow{gap:2px;background:#0a1720;border-radius:10px}
@media(max-width:380px){#field .field-lab .fl-work button[data-lab]{font-size:13px}#field .field-lab .fl-work .fl-controls{gap:4px}#field .field-lab .fl-work .fl-tilerow{gap:2px}}
</style>`;
const svg=(h,content,aria)=>`<div class="fl-panel"><svg role="img" aria-label="${aria}" viewBox="0 0 420 ${h}" xmlns="http://www.w3.org/2000/svg">${content}</svg></div>`;
const line=(x,y,a,b,c=EDGE,w=2,extra='')=>`<path d="M${x} ${y}L${a} ${b}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
const txt=(x,y,t,c=PALE,s=16,anchor='middle')=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="${anchor}" font-size="${s}" font-weight="700">${t}</text>`;
const box=(x,y,w,h,c=INK,stroke=EDGE,r=6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="${stroke}" stroke-width="1.5" rx="${r}"/>`;
const dot=(x,y,r,c,outline='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${outline}" stroke-width="1.75"/>`;
const note=(a,b)=>`<div class="fl-note"><span>${a}</span><strong>${b}</strong></div>`;
const grid=(n,items,cls='')=>`<div class="fl-controls ${cls}" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${items.join('')}</div>`;
const btn=(i,label,cls='',aria='')=>`<button type="button" data-lab="${i}" class="${cls}"${aria?' aria-label="'+aria+'"':''}>${label}</button>`;
const arrow=(x,y,dir,c)=>`<path transform="translate(${x} ${y}) rotate(${dir*90})" d="M-5 -5L4 0L-5 5Z" fill="${c}"/>`;
const dx=[1,0,-1,0],dy=[0,1,0,-1];

// qa/play37-b-variants.mjs에서 각 장비의 입력 조합을 비교해 겹치는 판만 교체했다.
// 게임에서는 해법을 만들며 재추첨하지 않는다. 격자·수조·목표가 모두 같은 시드에서 나온다.
const offsetBySite={
  '2-1B':1,'2-5A':1,'2-6A':1,'3-3A':1,'4-4B':1,'6-3B':1,
  '9-5B':3,'9-6B':3,'10-2B':2,'10-4A':3,'11-2B':11,'11-4B':1,'12-3B':1
};
export function labPreset(day,site,station){
  const key=day+'-'+(site+1)+station;
  // 8~11일에는 거울 6개 중 5개를 꺾는 조합이 여섯 가지뿐이라 마지막 판은 4개를 바꾼다.
  const port=({'7-5B':'gutter','8-1B':'galley','8-1A':'serving','10-6B':'forms','10-6A':'intake'})[key];
  return {...(port?{port}:{}),tagScan:key==='1-3A',freightLatch:key==='6-6B',caseCamera:key==='6-3A',roomScan:key==='2-2A',boothScan:key==='8-4B',bridgeScan:key==='3-6B',pondScan:key==='5-2B',...(key==='8-6A'?{deckScan:true}:{}),...(key==='13-2A'?{foldScan:true}:{}),flowerScan:key==='4-5B',flowerCall:key==='4-5A',
    ...(key==='3-4A'?{ticketScan:true}:{}),
    ...(key==='2-3A'||key==='2-3B'?{atticPhoto:station}:{}),
    ...(key==='4-1B'?{awningRain:true}:{}),
    ...(key==='4-3B'?{wick:true}:{}),
    ...(key==='4-2A'||key==='4-2B'?{printShop:station}:{}),
    ...(key==='1-2B'?{trailLight:true}:{}),
    ...(key==='1-3A'?{wetRail:true}:{}),
    ...(key==='1-5B'?{skidScan:true}:{}),
    ...(key==='3-5A'?{stairDrain:true}:{}),
    ...(key==='9-2A'||key==='9-2B'?{sign:station}:{}),
    ...(key==='14-1A'?{roofRadio:true}:{}),
    ...(key==='14-2B'?{cartScan:true}:key==='14-2A'?{trackLock:true}:{}),
    ...(key==='14-4B'?{rainMic:true}:{}),
    ...(key==='1-6B'?{floatMast:true}:{}),
    ...(key==='14-5A'?{boothDoor:true}:{}),
    ...(key==='4-6B'||key==='4-6A'?{yard:true}:{}),
    ...(key==='3-2A'||key==='3-2B'?{viaduct:station}:{}),
    ...(key==='3-3A'||key==='3-3B'?{hill:station}:{}),
    ...(key==='2-1A'?{deskBell:true}:{}),
    ...(key==='1-4B'||key==='1-4A'?{post:station}:{}),
    ...(key==='1-1B'?{landing:true}:{}),
    ...(key==='5-3A'||key==='5-3B'?{seedTray:station}:{}),
    ...(key==='5-1B'||key==='5-1A'?{storm:true}:{}),
    ...(key==='6-1A'?{exhibit:'rain'}:key==='6-2B'?{exhibit:'jet'}:key==='6-2A'?{exhibit:'belt'}:{}),
    ...(key==='11-1B'?{shutterScan:true}:{}),
    ...(key==='9-4B'?{fountainScan:true}:key==='9-4A'?{fountain:true}:{}),
    ...(key==='10-5B'?{earLead:true}:{}),
    ...(key==='10-2B'||key==='10-2A'?{waterDial:station}:{}),
    ...(key==='13-1B'?{handScreen:true}:{}),
    ...(key==='13-6B'||key==='13-6A'?{dawn:true}:{}),
    ...(key==='12-6B'?{northTape:true}:{}),
    ...(key==='11-4B'?{poolScan:true}:{}),
    ...(key==='9-3A'||key==='9-3B'?{rubbing:key==='9-3A'?'paper':'cover'}:{}),
    nightGuide:key==='7-6A',innerPier:key==='7-4A',westSignal:key==='3-4B',offset:offsetBySite[key]??0,aligned:key==='11-2B'};
}
export function createLab(kind,seed=0,day=1,options={}){
  const factory={power,mirror,balance,echo,pipe,tide,radio,rove}[kind];
  if(typeof factory!=='function')throw new RangeError('알 수 없는 현장 장비');
  const level=day<4?0:day<8?1:day<12?2:3;
  const rng=random(seed+(options.offset??0),day,kind);
  const scout=options.boothScan?boothScout:options.wetRail?railScout:options.skidScan?skidScout:options.tagScan?tagScout:options.caseCamera?caseCamera:options.pondScan?pondScan:options.flowerScan?flowerScout:options.bridgeScan?bridgeScout:options.roomScan?roomScout:null;
  // B의 카메라와 A의 호출기는 같은 벨을 본다. fieldGame에서 B에 더한 3967을 되돌려 같은 음을 표시한다.
  const lead=scout===flowerScout?echoNotes(random((seed+6033)%10000+(offsetBySite['4-5A']??0),day,'echo'),level)
    .slice(0,2).map(n=>tonesText[n]).join(' · '):'';
  const lab=options.trailLight?trailLight({svg,box,line,dot,txt,grid,btn},options):
    options.sign==='A'?signFilm({svg,box,line,txt,dot,grid,btn},options):
    options.sign==='B'?signFlow({svg,box,line,txt,dot,grid,btn},options):
    options.roofRadio?roofRadio({svg,line,box,dot,txt,grid,btn},options.westTower):
    options.atticPhoto?atticPhoto({svg,line,box,dot,txt,grid,btn,note},options.atticPhoto==='B',options.photoClip):
    options.awningRain?awningRain({svg,line,box,dot,txt,grid,btn},options):
    options.wick?photoWick({svg,line,box,dot,txt,grid,btn},options):
    options.printShop?printShop({svg,line,box,dot,txt,grid,btn},options):
    options.dawn&&kind==='echo'?gateDawn({svg,line,box,dot,txt,grid,btn},options.pair):
    options.dawn&&kind==='pipe'?railSpout({svg,line,box,dot,txt,grid,btn}):
    options.seedTray?seedTray({svg,line,box,dot,txt,grid,btn},options):
    options.viaduct?viaduct({svg,box,line,dot,txt,grid,btn},options):
    options.ticketScan?ticketScout({svg,box,line,dot,txt,grid,btn,note},options.access):
    options.hill?hillCamera({svg,box,line,dot,txt,grid,btn},options):
    options.deskBell?deskBell({svg,box,line,dot,txt,grid,btn}):
    options.post==='A'?postFilm({svg,line,box,dot,txt,grid,btn}):
    options.post==='B'?dynamo({svg,line,box,dot,txt,grid,btn}):
    options.dutyCall?lodgeCall({svg,line,box,dot,txt,grid,btn},options.staff):
    options.landing?landingTray({svg,box,line,txt,dot,grid,btn},options):
    options.rubbing?stationRubbing({svg,box,line,txt,dot,grid,btn},options.rubbing):
    options.waterDial?waterDial({svg,box,line,txt,dot,grid,btn},options):
    options.port==='forms'||options.port==='intake'?intakeTask({svg,box,line,txt,dot,grid,btn},options.port):
    options.port?portTask({svg,box,line,txt,dot,grid,btn},options):
    kind==='pipe'&&options.rainMic?rainMic({svg,line,box,dot,txt,grid,btn},options.trail):
    kind==='tide'&&options.floatMast?lodgeAntenna({svg,line,box,dot,txt,grid,btn}):
    kind==='tide'&&options.yard?lampBeam({svg,line,box,dot,txt,grid,btn},options.flowerMap):
    kind==='mirror'&&options.yard?roofLight({svg,line,box,dot,txt,grid,btn},options.flowerMap):
    kind==='power'&&options.storm?stormTray({svg,line,box,dot,txt,grid,btn}):
    kind==='pipe'&&options.storm?stormGlass({svg,line,box,dot,txt,grid,btn}):
    kind==='echo'&&options.boothDoor?boothDoor({svg,line,box,dot,txt,grid,btn},options.bell,options.role):
    kind==='balance'&&options.earLead?earLead({svg,line,box,dot,txt,grid,btn},options.north):
    kind==='tide'&&options.handScreen?diningHands({svg,line,box,dot,txt,grid,btn},options.liftShade):
    kind==='echo'&&options.northTape?relayTape({svg,line,box,txt,grid,btn}):
    kind==='tide'&&options.poolScan?readingPool({svg,line,box,dot,txt,grid,btn},options.stamp):
    kind==='echo'&&options.freightLatch?freightLatch({svg,line,txt,box,dot,note,grid,btn}):
    kind==='tide'&&options.trackLock?trackLock({svg,line,box,dot,txt,grid,btn},options.route,options.cart):
    kind==='rove'&&options.cartScan?cartScout({svg,line,box,dot,txt,grid,btn},options.track):
    kind==='rove'&&options.fountainScan?fountainScout({svg,line,txt,box,dot,grid,btn},fountainPlan(mod(seed-3967,10000))):
    kind==='rove'&&options.shutterScan?shutterScout({svg,line,txt,box,dot,grid,btn},options.footSteps):
    kind==='rove'&&options.foldScan?foldScout({svg,line,txt,box,dot,grid,btn},options):
    kind==='pipe'&&options.stairDrain?stairDrain({svg,line,txt,box,dot,grid,btn},options.nozzle):
    options.exhibit?modelWheel({svg,line,txt,box,dot,grid,btn},options):
    kind==='rove'&&options.deckScan?deckScout({svg,line,txt,box,dot,grid,btn},options.lens):
    kind==='rove'&&scout?scout({svg,line,txt,box,dot,note,grid,btn,dx,dy},scout===pondScan?!!options.rimClear:lead):factory(rng,level,options);
  let closed=false;
  return {
    port:options.port,title:lab.title,get goal(){return lab.goal;},get hint(){return lab.hint;},
    mirrorKeys:lab.mirrorKeys,switchKeys:lab.switchKeys,lantern:lab.lantern,
    view:()=>style+'<div class="fl-work">'+lab.view()+'</div>',
    act(index){
      if(closed||lab.done||!Number.isInteger(index)||index<0||index>=lab.size)return false;
      return lab.act(index)!==false;
    },
    rubbing:options.rubbing,get trace(){return lab.trace;},
    get inside(){return lab.inside;},get cue(){return lab.cue;},get receipt(){return lab.receipt;},
    get solved(){return !!lab.done;},
    get feedback(){return lab.feedback||'';},
    solution:()=>lab.path.slice(),
    setMuted(value){lab.setMuted?.(!!value);},
    dispose(){closed=true;lab.dispose?.();}
  };
}

// 야간에는 식당 바로 옆 대피실로 들어갈 수 있다. 구 접점판 저장은 원래의 스위치 배열을 쓴다.
function nightGuide(){
  return {
    title:'2호 야간 안내도',size:2,path:[1],
    goal:'지금은 밤이다. 문이 열린 곳으로 안내등을 켜자.',
    hint:'식당은 아침 여섯 시에 열린다. 밤에도 열려 있는 대피실에 가면 식당 벽 너머로 들을 수 있어.',
    feedback:'민서 “식당 안에 우리 애들이 있으면 어쩌지? 조금 더 가까이 가 볼래.”',
    act(i){
      if(!i){this.locked=true;this.feedback='찰칵. 식당 문에 자물쇠 표시가 켜졌다. 도윤 “여섯 시까지는 안 열려. 저 옆방은?”';}
      else this.done=true;
    },
    view(){
      const left=this.locked?AMBER:DIM,right=this.done?MINT:DIM;
      const route=box(8,8,202,92,'#263345',left)+box(210,8,202,92,'#183a40',MINT)+
        txt(109,41,'식당   ♪',PALE,21)+txt(109,79,'06시 개방',AMBER,19)+
        txt(311,41,'대피실',PALE,21)+txt(311,79,'밤에도 개방',MINT,19)+
        line(109,103,109,132,left,5)+line(109,132,210,132,left,5)+
        line(311,103,311,132,right,5)+line(311,132,210,132,right,5)+
        dot(210,132,8,PALE)+txt(210,162,'승선구',PALE,17)+
        (this.locked?box(164,34,26,24,AMBER,AMBER,3)+'<path d="M169 34v-5a8 8 0 1 1 16 0v5" stroke="'+AMBER+'" stroke-width="4" fill="none"/>':'');
      return svg(171,route,'승선구에서 식당과 대피실로 가는 두 길. 식당은 06시에 열리고 대피실은 밤에도 열린다.')+
        grid(2,[btn(0,'1　식당 쪽',this.locked?'fl-warn':''),btn(1,'2　대피실 쪽')]);
    }
  };
}

// 직렬 회로. 릴레이는 주접점 하나와 그 뒤의 보조 접점들을 반전시킨다.
// 조작 순서를 섞기 전의 행렬이 삼각형이므로 임의의 초기 상태에 해가 유일하다.
function power(rng,l,{nightGuide:night=false}={}){
  if(night)return nightGuide();
  const n=5+l,ids=range(n),seq=shuffled(ids,rng),buttons=shuffled(ids,rng),groups=[];
  for(let k=0;k<n;k++){
    const rest=shuffled(seq.slice(k+1),rng);
    groups[buttons[k]]=[seq[k],...rest.slice(0,1+rng(1+l))].sort((a,b)=>a-b);
  }
  const path=shuffled(ids,rng).slice(0,3+l+rng(2));
  const contacts=ids.map(()=>true);
  const labels=groups.map(g=>g.map(k=>k+1));
  const flip=i=>groups[i].forEach(k=>contacts[k]=!contacts[k]);
  path.forEach(flip);
  const gaps=()=>contacts.flatMap((v,i)=>v?[]:[i+1]);
  return {
    title:'릴레이 스위치로 전원 연결하기',switchKeys:n,
    goal:'벌어진 접점을 모두 닫아 오른쪽 장비까지 전기를 보내자.',
    hint:'버튼 아래 번호가 함께 열리거나 닫혀. 한 버튼에만 적힌 접점부터 살펴봐. 같은 버튼을 두 번 누르면 원래대로 돌아와.',
    size:n,path,feedback:'주황색으로 끊긴 접점을 찾아. 버튼마다 함께 바뀌는 번호가 달라.',
    act(i){
      flip(i);
      const open=gaps();this.done=!open.length;
      this.feedback=this.done?'전류가 한 바퀴 돌았다. 전원이 들어왔다.':ABC[i]+'를 눌러 '+labels[i].join('·')+'번이 바뀌었다. 남은 틈 '+open.length+'곳.';
    },
    view(){
      const step=358/n,open=gaps();
      let s=line(27,66,27,112)+line(27,112,393,112)+line(393,112,393,66)+
        line(15,73,39,73,AMBER,4)+line(21,82,33,82,AMBER,3)+txt(11,66,'+',AMBER)+
        dot(393,83,12,this.done?MINT:INK,this.done?MINT:DIM)+line(387,77,399,89,this.done?INK:DIM)+line(399,77,387,89,this.done?INK:DIM);
      let live=true;
      for(const k of ids){
        const x=31+(k+.5)*step,a=x-step*.27,b=x+step*.27;
        const c=contacts[k]?MINT:AMBER;
        s+=txt(x,23,k+1,c,18)+line(x-step*.5-4,66,a,66,live?MINT:EDGE,3)+
           line(a,66,b,contacts[k]?66:45,c,4)+dot(a,66,4,INK,c)+dot(b,66,4,INK,c);
        live=live&&contacts[k];
        s+=line(b,66,x+step*.5+4,66,live?MINT:EDGE,3)+txt(x,95,contacts[k]?'닫힘':'틈',c,14);
      }
      return svg(122,s,open.length?'벌어진 접점 '+open.join(','):'전원 연결 완료')+
        note('스위치마다 표시된 접점 전환',n-open.length+' / '+n+' 닫힘')+
        grid(n<=6?3:4,ids.map(i=>btn(i,ABC[i]+'<small>'+labels[i].join(' · ')+'</small>','','스위치 '+ABC[i]+', '+labels[i].join(',')+'번 함께 전환')));
    }
  };
}

// 수평선과 수직선을 번갈아 지나는 광로. 반사 규칙은 \ 이면 (x,y) → (y,x), / 이면 (-y,-x).
function mirror(rng,l,{drone=false,aligned=false,innerPier=false,lantern=false}={}){
  const turns=[2,3,3,4][l],cols=turns*2+1,rows=l<2?5:6;
  const pathRows=shuffled(range(rows),rng).slice(0,turns+1);
  const reverse=!!rng(2),cx=x=>reverse?cols-1-x:x;
  const rails=range(turns).map(t=>1+2*t);
  const order=l<2?rails:shuffled(rails,rng);
  // 후반에는 꺾인 광선이 한 번 이상 반대 방향으로 돌아와 스스로의 경로를 가로지른다.
  if(l>=2&&order.every((x,i)=>x===rails[i]))order.reverse();
  const pieces=[],active=new Set(),mark=(x,y)=>active.add(y*cols+cx(x));
  for(let t=0;t<turns;t++){
    const x=order[t],prev=order[t-1]??0,next=order[t+1]??cols-1;
    const y=pathRows[t],h=pathRows[t+1],down=h>y;
    for(let a=Math.min(y,h);a<=Math.max(y,h);a++)mark(x,a);
    for(let a=Math.min(prev,x);a<=Math.max(prev,x);a++)mark(a,y);
    if(t===turns-1)for(let a=x;a<cols;a++)mark(a,h);
    pieces.push({x:cx(x),y,correct:Number(down===(cx(x)>cx(prev)))},
      {x:cx(x),y:h,correct:Number(down===(cx(next)>cx(x)))});
  }
  const mirrors=shuffled(pieces,rng),ids=range(mirrors.length);
  const path=shuffled(ids,rng).slice(0,3+l-(aligned?1:0));
  mirrors.forEach((m,i)=>m.tilt=m.correct^(path.includes(i)?1:0));
  // 거울 번호는 섞여 있다. 빛이 닿는 순서로 첫 오차만 드론이 고치고 번호는 보존한다.
  const fixed=drone?mirrors.indexOf(pieces.find(m=>m.tilt!==m.correct)):-1;
  if(fixed>=0){
    mirrors[fixed].tilt=mirrors[fixed].correct;
    path.splice(path.indexOf(fixed),1);
  }
  const start=pathRows[0],finish=pathRows[turns],dir=reverse?2:0;
  // 불필요한 지점은 암벽이 아닌 어두운 여유 공간으로 남겨 빗나간 빛도 끝까지 볼 수 있다.
  const rocks=new Set(range(cols*rows).filter(i=>!active.has(i)&&rng(4)===0));
  // 끝 거울을 반대로 돌리면 같은 높이의 바깥 부두(1호)로 되돌아간다.
  // 기존에 저장된 반사경 순서와 해답을 유지하도록 난수를 모두 뽑은 뒤 이 길만 비운다.
  if(innerPier)for(let x=0;x<cols;x++)rocks.delete(finish*cols+x);
  // 도윤이 덮개의 마름모 바로 앞에서 반대편 광로를 비춘다.
  // 같은 격자와 반사 규칙으로 거꾸로 진행한다. 정답 경로와 별도로 계산한다.
  let lit=false;
  function trace(back=false){
    let x=back?cx(cols-1)+dx[dir]:cx(0)-dx[dir],y=back?finish:start,d=back?dir^2:dir,hit=-1;
    const points=[[x,y]],seen=new Set();
    for(;;){
      x+=dx[d];y+=dy[d];points.push([x,y]);
      if(x<0||x>=cols||y<0||y>=rows)return {points,hit,ok:back?x===cx(0)-dx[dir]&&y===start:x===cx(cols-1)+dx[dir]&&y===finish,outer:innerPier&&x===cx(0)-dx[dir]&&y===finish};
      if(rocks.has(y*cols+x))return {points,hit,rock:true};
      const id=(y*cols+x)*4+d;
      if(seen.has(id))return {points,hit,loop:true};
      seen.add(id);
      const k=mirrors.findIndex(m=>m.x===x&&m.y===y);
      if(k>=0){hit=k;d^=mirrors[k].tilt?1:3;}
    }
  }
  return {
    mirrorKeys:mirrors.length,lantern,
    title:innerPier?'식당 쪽 안개등 켜기':'반사경을 돌려 수광판 비추기',
    goal:innerPier?'민서 “방송 들었지? 1호는 바깥 부두야. 주황빛을 식당 쪽 2호에 보내 줘.”':'주황빛을 90도로 꺾어 반대편의 마름모 수광판까지 보내자.',
    hint:'주황빛이 마지막으로 닿은 반사경부터 봐. '+(reverse?'처음 빛은 왼쪽으로 가니 ／에서 아래로, ＼에서 위로 꺾여.':'처음 빛은 오른쪽으로 가니 ／에서 위로, ＼에서 아래로 꺾여.'),
    size:mirrors.length+Number(lantern),path,feedback:lantern?'도윤 “사다리에서 챙긴 비상등이야. 마름모 쪽에서 비춰 볼까?”':fixed<0?'버튼을 한 번 누를 때마다 그 반사경이 90도 돌아가.':
      '드론이 '+ABC[fixed]+' 거울을 돌려 빛을 꺾었어. 빛이 마지막으로 꺾인 곳을 봐.',
    act(i){
      if(lantern&&i===mirrors.length){
        lit=!lit;
        const f=trace(),back=lit?trace(true):null;
        this.feedback=!lit?'도윤 “껐어. 주황빛만 봐.”':f.hit>=0&&f.hit===back.hit?
          '도윤 “두 빛이 '+ABC[f.hit]+'에서 갈라지네. 거기서 방향을 바꿔 봐!”':'도윤 “내 파란빛 보여? 그 길을 거꾸로 따라오면 돼.”';
        return;
      }
      if(i===fixed)return false;
      mirrors[i].tilt^=1;const tr=trace();
      this.done=tr.ok;
      this.feedback=tr.outer?'도윤 “1호다. 빛이 이쪽으로 돌아왔어! '+ABC[tr.hit]+'만 돌려!”':tr.ok?'수광판이 켜졌다. 빛이 반대편까지 닿았다.':tr.loop?'빛이 같은 길을 돌고 있어.':tr.rock?'바위에 가로막혔다.':(tr.hit>=0?ABC[tr.hit]+'에서 꺾인 ':'')+'빛이 수광판을 빗나갔다.';
      if(lit&&!tr.ok&&tr.hit>=0&&tr.hit===trace(true).hit)
        this.feedback='도윤 “두 빛이 '+ABC[tr.hit]+'에서 갈라지네. 거기서 방향을 바꿔 봐!”';
    },
    view(){
      const tr=trace(),W=320/(cols-1),X=x=>50+x*W,Y=y=>24+y*33;
      const bound=x=>Math.max(15,Math.min(405,X(x)));
      let s='';
      for(const k of range(cols*rows)){
        const x=X(k%cols),y=Y(Math.floor(k/cols));
        s+=rocks.has(k)?box(x-10,y-10,20,20,'#324452','#587186',5)+line(x-5,y+5,x+5,y-5,DIM):dot(x,y,2,EDGE);
      }
      const coords=path=>path.map(([x,y])=>bound(x)+','+Math.min(Y(rows-1)+20,Math.max(4,Y(y)))).join(' ');
      const beam=coords(tr.points),back=lit&&!tr.ok?trace(true):null;
      s+=`<polyline points="${beam}" fill="none" stroke="#ffbf7738" stroke-width="10"/><polyline points="${beam}" fill="none" stroke="${tr.ok?MINT:AMBER}" stroke-width="3.5"/>`;
      const sx=reverse?405:15,ex=420-sx;
      s+=dot(sx,Y(start),11,AMBER)+arrow(sx,Y(start),dir,INK)+`<rect transform="translate(${ex} ${Y(finish)}) rotate(45)" width="17" height="17" x="-8.5" y="-8.5" fill="${tr.ok?MINT:INK}" stroke="${MINT}" stroke-width="3"/>`;
      if(back){
        const path=coords(back.points);
        s+='<polyline points="'+path+'" fill="none" stroke="#55bdff3b" stroke-width="10"/>'+
           '<polyline points="'+path+'" fill="none" stroke="#80deff" stroke-width="4" stroke-dasharray="7 4"/>'+
           dot(ex,Y(finish),9,'#80deff')+arrow(ex,Y(finish),dir^2,INK);
      }
      if(innerPier){
        s+=box(sx-12,Y(finish)-12,24,24,tr.outer?AMBER:INK,tr.outer?AMBER:DIM,4)
          +txt(sx,Y(finish)+6,'1',tr.outer?INK:PALE,18)
          +txt(ex,Y(finish)+5,'2',tr.ok?INK:MINT,15);
      }
      mirrors.forEach(({x,y,tilt},i)=>{
        const a=X(x),b=Y(y),v=tilt?10:-10;
        const locked=i===fixed;
        s+=(locked?box(a-14,b-14,28,28,'#153c3e',MINT,4):dot(a,b,14,'#142b3e',i===tr.hit?AMBER:EDGE))+
          line(a-10,b-v,a+10,b+v,locked?MINT:PALE,4);
        const caption=txt(a+17,b+5,ABC[i]+(locked?' 고정':''),locked?MINT:PALE,locked?14:15,'start');
        // 빛이 글자를 가로지를 때도 거울을 구별할 수 있게 한다.
        s+='<g aria-hidden="true" stroke="#091824" stroke-width="4" stroke-linejoin="round">'+caption+'</g>'+caption;
      });
      const other=back?' 도윤이 비춘 파란 점선은 마름모에서 출발해 '+(back.hit<0?'거울에 닿지 않았다.':ABC[back.hit]+'에서 마지막으로 꺾인다.'):'';
      return svg(Y(rows-1)+25,s,(innerPier?'1호 바깥 부두, 2호 식당. ':'')+'빛이 '+(reverse?'오른쪽':'왼쪽')+'에서 들어와 '+(tr.outer?'1호로 되돌아왔다.':tr.ok?'수광판에 닿았다.':ABC[tr.hit]+'에서 마지막으로 꺾인다.')+other)+
        grid(turns,mirrors.map((m,i)=>{
          const label=ABC[i]+'　'+(m.tilt?'＼':'／');
          if(i===fixed)return `<button type="button" disabled data-lab="${i}" class="fl-on" style="cursor:default" aria-label="반사경 ${ABC[i]} 드론 고정">${label} 드론 고정</button>`;
          return btn(i,label+(fixed<0?'':' 돌리기'),i===tr.hit?'fl-warn':'','반사경 '+ABC[i]+' 돌리기');
        }))+(lantern?grid(1,[btn(mirrors.length,lit?'L　비상등 끄기':'L　도윤에게 비상등 부탁하기',lit?'fl-on':'')]):'');
    }
  };
}

// 양쪽 짐은 각자 다른 홈에 고정돼 있다. 정수 눈금 위의 모든 평형점을 먼저 찾는다.
const balCache=new Map();
function equilibria(weights,signs){
  const id=weights.join('.')+'|'+signs.join('.');
  if(balCache.has(id))return balCache.get(id);
  const good=[],all=[];
  function add(prefix,total){
    const i=prefix.length;
    if(i===weights.length){all.push(prefix);if(!total)good.push(prefix);return;}
    for(let j=1;j<=5;j++)add([...prefix,j],total+weights[i]*signs[i]*j);
  }
  add([],0);
  const options=all.map(start=>{
    let count=Infinity,target;
    const locks=new Map();
    for(const a of good){
      let d=0,changed=0;
      for(let i=0;i<a.length;i++){
        d+=Math.abs(a[i]-start[i]);
        if(a[i]!==start[i])changed++;
      }
      // 한 짐만 한쪽으로 끝까지 미는 해법이 있는 배치는 사용하지 않는다.
      if(changed<2)return null;
      if(weights.length===4){
        const force=weights[0]*a[0]+weights[1]*a[1],previous=locks.get(force);
        if(!previous||d<previous.d||d===previous.d&&changed<previous.changed)
          locks.set(force,{force,d,changed,a});
      }
      if(d<count){count=d;target=a;}
    }
    return {start,count,target,locks:Array.from(locks.values())};
  }).filter(Boolean);
  balCache.set(id,options);return options;
}
function balance(rng,l){
  const set=l===0?[[2,3],[3,4],[2,5],[3,5],[3,2],[4,3],[5,2],[5,3]]:l===1?[[3,1,2],[4,2,3],[5,2,3],[5,1,3]]:
    [[1,4,2,3],[2,4,3,3],[2,5,3,4],[3,5,3,5],[3,5,2,4]];
  const weights=pick(set,rng),n=weights.length,ids=range(n);
  const signs=ids.map(i=>Math.floor(n/2)>i?-1:1);
  if(rng(2))for(const i of ids)signs[i]*=-1;
  const pool=equilibria(weights,signs);
  const candidates=pool.filter(v=>v.count>=3+l&&v.count<=5+l);
  const choice=pick(candidates,rng),{start}=choice,at=start.slice(),path=[];
  // 기존 배치와 버튼 순서는 그대로 둔다. 후반은 수평 외에도 양쪽 걸쇠가 모두 걸려야 한다.
  const torque=(sign,positions=at)=>sum(ids.map(i=>signs[i]===sign?weights[i]*positions[i]:0));
  const levels=choice.locks.filter(v=>v.force!==torque(-1)&&v.force!==torque(1));
  const demanding=levels.filter(v=>v.d>=7&&v.d<=11&&v.changed>=3);
  const varied=demanding.filter(v=>v.a.some(x=>x>1&&x<5)&&new Set(v.a).size>1);
  const lock=l===3?pick(varied.length?varied:demanding.length?demanding:levels,rng):null;
  const target=lock?.a||choice.target;
  for(const i of ids){
    const d=target[i]-start[i];
    for(let k=0;k<Math.abs(d);k++)path.push(i*2+(d*signs[i]>0?1:0));
  }
  return {
    title:'짐을 옮겨 발판 수평 맞추기',
    goal:lock?'발판을 수평으로 맞추고 양쪽 돌림힘이 각각 '+lock.force+'일 때 걸쇠를 잠그자.':'중심을 기준으로 왼쪽과 오른쪽의 돌림힘을 같게 맞추자.',
    hint:lock?'한쪽씩 맞춰. 무게와 거리의 곱 두 개를 더한 값이 걸쇠 눈금이어야 해. 한쪽에 맞음 표시가 뜨면 반대쪽 짐만 옮겨.':
      '각 짐의 무게에 중심에서 떨어진 칸 수를 곱하고 같은 쪽끼리 더해. 무거운 짐은 한 칸만 움직여도 변화가 커.',
    size:n*2,path,feedback:lock?'수평이어도 눈금이 다르면 판이 다시 움직여. 왼쪽과 오른쪽을 따로 확인해.':'짐마다 움직일 수 있는 쪽이 정해져 있어. 화살표로 한 칸씩 옮겨.',
    act(i){
      const k=i>>1,v=at[k]+signs[k]*(i%2?1:-1);
      if(v<1||v>5){this.feedback=v<1?'받침대에 닿았다. 다른 짐을 옮겨 봐.':'이미 끝 눈금이야.';return false;}
      at[k]=v;
      const left=torque(-1),right=torque(1),d=right-left;
      if(lock){
        this.done=left===lock.force&&right===lock.force;
        this.feedback=this.done?'양쪽 걸쇠가 걸렸다. 발판이 수평으로 고정됐다.':!d?'수평이지만 걸쇠 눈금과 달라. 양쪽 모두 '+lock.force+'에 맞춰.':
          left===lock.force?'왼쪽은 맞아. 오른쪽 짐만 움직여.':right===lock.force?'오른쪽은 맞아. 왼쪽 짐만 움직여.':
          ABC[k]+'를 옮겨 '+(signs[k]<0?'왼쪽':'오른쪽')+' 돌림힘이 '+weights[k]+'만큼 바뀌었다.';
        return;
      }
      this.done=!d;
      this.feedback=!d?'양쪽 돌림힘이 같아졌다. 판이 수평을 이룬다.':(d>0?'오른쪽':'왼쪽')+' 돌림힘이 '+Math.abs(d)+'만큼 커.';
    },
    view(){
      const left=torque(-1),right=torque(1),h=82+52*Math.ceil(n/2),angle=Math.max(-4,Math.min(4,(right-left)*.45));
      let s=txt(10,20,'왼쪽 '+left,left>right?AMBER:MINT,17,'start')+
        txt(410,20,'오른쪽 '+right,right>left?AMBER:MINT,17,'end')+
        txt(210,20,'무게 × 거리',DIM,15);
      for(let k=-5;k<=5;k++){
        const x=210+36*k;
        s+=line(x,49,x,h-19,k?EDGE:DIM,k?1:2)+txt(x,43,k?Math.abs(k):'▲',k?DIM:PALE,14);
      }
      // 중앙 받침을 넘지 않도록 좌우에 독립적인 줄을 둔다. 식은 해당 짐의 줄 아래에 붙인다.
      const lane=[0,0];
      ids.forEach(i=>{
        const side=signs[i],right=side===1,x=210+36*side*at[i],y=64+52*lane[+right]++;
        const center=210+103*side,c=right?MINT:'#b9d9ff';
        s+=line(210+36*side,y,210+180*side,y,EDGE,3)+box(x-23,y-12,46,24,c,c,5)+
          txt(x,y+5,ABC[i]+' '+weights[i],INK,15)+box(center-85,y+16,170,21,'#091824','none',0)+
          txt(center,y+32,ABC[i]+'  '+weights[i]+' × '+at[i]+' = '+weights[i]*at[i],c,16);
      });
      const tilt=angle*2.7;
      s+=line(20,h-15-tilt,400,h-15+tilt,this.done?MINT:AMBER,5)+`<path d="M200 ${h}L210 ${h-15}L220 ${h}Z" fill="${DIM}"/>`;
      const gauge=v=>v===lock?.force?'✓ 맞음':Math.abs(v-lock.force)+(v<lock.force?' 부족':' 초과');
      return svg(h,s,'돌림힘 왼쪽 '+left+', 오른쪽 '+right)+
        (lock?note('왼쪽 '+gauge(left)+'　·　걸쇠 '+lock.force,'오른쪽 '+gauge(right)):'')+
        grid(n===2?2:4,ids.flatMap(i=>[btn(2*i,'← '+ABC[i],'',ABC[i]+' 왼쪽 이동'),btn(2*i+1,ABC[i]+' →','',ABC[i]+' 오른쪽 이동')]));
    }
  };
}

// 신호음을 재생할 때마다 예전 예약음을 중단한다. 배경 오디오를 바꾸지 않으며 소리가 없어도 풀 수 있다.
const tonesText=['','도','미','솔','시'];
function echoNotes(rng,l){
  const count=[4,5,6,8][l],tones=l?4:3,reverse=l>=2;
  const notes=range(count).map(()=>1+rng(tones));
  if(new Set(notes).size<2)notes[count-1]=notes[0]%tones+1;
  if(reverse&&notes.every((v,i)=>v===notes[count-1-i]))notes[count-1]=notes[0]%tones+1;
  return notes;
}
function echo(rng,l,{flowerCall}={}){
  const notes=echoNotes(rng,l),count=notes.length,tones=l?4:3,reverse=l>=2;
  const path=reverse?notes.slice().reverse():notes.slice();
  const tags=tonesText,hz=[0,261.63,329.63,392,493.88];
  let cursor=0,revealed=true,muted=false,ctx=null,nodes=[];
  function stop(){
    for(const o of nodes){try{o.stop();}catch{/* 이미 끝난 소리 */}}
    nodes=[];
  }
  function play(seq){
    stop();
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(muted||!Audio)return;
    try{
      ctx??=new Audio();
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      const start=ctx.currentTime+.025;
      seq.forEach((v,i)=>{
        const at=start+i*.36+Math.floor(i/4)*.22;
        const osc=ctx.createOscillator(),amp=ctx.createGain();
        osc.type='sine';osc.frequency.value=hz[v];
        amp.gain.setValueAtTime(.0001,at);
        amp.gain.exponentialRampToValueAtTime(.095,at+.018);
        amp.gain.exponentialRampToValueAtTime(.0001,at+.29);
        osc.connect(amp);amp.connect(ctx.destination);
        osc.start(at);osc.stop(at+.3);nodes.push(osc);
      });
    }catch{stop();}
  }
  return {
    title:'안내기의 신호음에 응답하기',
    goal:reverse?'표시된 음을 마지막 음부터 거꾸로 눌러 응답하자.':'표시된 음을 왼쪽부터 순서대로 눌러 응답하자.',
    hint:reverse?'오른쪽 끝에서 왼쪽으로 읽어. 재생을 누르면 응답 기록은 남고 신호가 다시 보여.':'음 높이와 이름이 함께 표시돼. 몇 음씩 나눠 외우고 재생으로 중간에 다시 확인해.',
    size:tones+1,path,feedback:'첫 음을 누르면 악보가 가려져. 소리를 끄고 음 이름만 보고도 응답할 수 있어.',
    setMuted(v){muted=v;if(v)stop();},
    dispose(){stop();if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});ctx=null;},
    act(i){
      if(!i){
        revealed=true;play(notes);this.feedback=(muted?'악보를 다시 열었다. ':'신호를 다시 재생한다. ')+(reverse?'오른쪽부터 읽어.':'왼쪽부터 읽어.');
        return;
      }
      play([i]);
      if(path[cursor]!==i){revealed=true;this.feedback=(cursor+1)+'번째 음이 달라. 맞힌 음은 남아 있어.';return;}
      cursor++;this.done=cursor===count;revealed=this.done;
      this.feedback=this.done?'응답이 일치했다. 안내기의 확인등이 켜졌다.':cursor+'음 일치. '+(reverse?'거꾸로 ':'')+'다음 음을 눌러.';
    },
    view(){
      const sx=i=>24+(i+.5)*372/count,sy=v=>122-(v-1)*28;
      let s=(flowerCall?bloom(24,13,.42)+txt(46,18,'꽃집 벨  '+tags[notes[0]]+' · '+tags[notes[1]],PALE,16,'start'):
        txt(12,18,'녹음된 신호',PALE,16,'start'))+txt(408,18,reverse?'← 오른쪽부터':'왼쪽부터 →',AMBER,16,'end');
      for(let j=1;j<=tones;j++)s+=line(26,sy(j),402,sy(j),EDGE,1.3)+txt(11,sy(j)+5,tags[j],DIM,14);
      notes.forEach((v,i)=>{
        const k=reverse?count-1-i:i,done=k<cursor,show=revealed||done;
        const x=sx(i),y=show?sy(v):80,c=done?MINT:k===cursor?AMBER:PALE;
        if(k===cursor)s+=box(x-19,29,38,108,'#ffbf7715',AMBER);
        s+=dot(x,y,14,show?c:INK,c)+txt(x,y+5,show?tags[v]:'?',show?INK:c,16);
        s+=txt(x,157,done?'✓':k+1,c,15);
      });
      return svg(166,s,notes.map((v,i)=>revealed||(reverse?count-1-i:i)<cursor?tags[v]:'숨김').join(' '))+
        note((reverse?'역순':'순서대로')+' 응답',cursor+' / '+count+'음')+
        grid(tones+1,[btn(0,muted?'악보':'▷ 재생','fl-on'),...range(tones).map(k=>btn(k+1,tags[k+1]))]);
    }
  };
}

// 각 칸의 네 비트는 동·남·서·북 방향으로 열린 관이다. 양끝이 맞아야 물이 이동한다.
function pipe(rng,l){
  const w=l<2?3:4,h=l===0?2:3,n=w*h,ids=range(n);
  const entry=rng(h)*w,exit=rng(h)*w+w-1;
  const ports=ids.map(()=>0),pipes=ids.map(()=>0);
  ports[entry]=4;ports[exit]=1;
  if(l>=2)ports[n-w+1+rng(w-2)]|=2;
  function next(p,d){
    const x=p%w+dx[d],y=Math.floor(p/w)+dy[d];
    return x<0||y<0||x>=w||y>=h?-1:y*w+x;
  }
  // 무작위로 뻗는 급수관. 가지 끝에는 막힌 감지기가 달려 있다.
  const connected=[entry],seen=new Set(connected);
  while(connected.length<n){
    const frontier=[];
    for(const p of connected)for(let d=0;d<4;d++){
      const q=next(p,d);if(q!==-1&&!seen.has(q))frontier.push([p,d,q]);
    }
    const [p,d,q]=pick(frontier,rng);
    pipes[p]|=1<<d;pipes[q]|=1<<(d^2);
    connected.push(q);seen.add(q);
  }
  for(const i of ids)pipes[i]|=ports[i];
  const turn=a=>((a<<1)&15)|(a>>3);
  const path=[];
  const change=shuffled(ids.filter(i=>pipes[i]!==15),rng).slice(0,[3,5,7,8][l]);
  for(const i of change){
    const steps=pipes[i]===5||pipes[i]===10?1:1+rng(l===0?1:3);
    for(let j=0;j<4-steps;j++)pipes[i]=turn(pipes[i]);
    for(let j=0;j<steps;j++)path.push(i);
  }
  function flow(){
    const wet=new Set(),leaks=new Set();
    if(pipes[entry]&4)wet.add(entry);else leaks.add(entry+':2');
    for(const p of wet){
      for(let d=0;d<4;d++){
        if(!(pipes[p]&(1<<d)))continue;
        const q=next(p,d);
        if(q>=0&&(pipes[q]&(1<<(d^2))))wet.add(q);
        else if(q>=0||!(ports[p]&(1<<d)))leaks.add(p+':'+d);
      }
    }
    const exits=ids.filter(i=>ports[i]&3),blocked=exits.filter(i=>(ports[i]&pipes[i])!==ports[i]);
    const flowing=exits.filter(i=>wet.has(i)&&!blocked.includes(i)).length;
    return {wet,leaks,blocked,flowing,count:exits.length,ok:wet.size===n&&!leaks.size&&flowing===exits.length};
  }
  return {
    title:'배관을 돌려 물길 잇기',
    goal:l>=2?'모든 칸에 물을 보내고 오른쪽과 아래쪽 두 출구까지 새지 않게 잇자.':'들어온 물이 모든 칸과 출구에 닿도록 관을 이어 누수를 막자.',
    hint:'입구는 왼쪽, 출구는 바깥쪽으로 향한 화살표야. 물방울이 새는 틈부터 맞춰. 끝이 둥근 관은 막힌 감지기라 연결 한 곳이면 돼.',
    size:n,path,feedback:'관을 누르면 시계 방향으로 90도 돌아가. 물이 닿은 관은 밝게 보여.',
    act(i){
      if(pipes[i]===15){this.feedback='네 갈래가 모두 열려 있어. 옆 칸을 돌려 봐.';return false;}
      pipes[i]=turn(pipes[i]);
      const {wet,leaks,blocked,ok}=flow();this.done=ok;
      this.feedback=ok?'물이 모든 구간을 지나 출구로 흐른다.':wet.size===0?'입구가 막혀 있다. 왼쪽의 들어오는 화살표부터 맞춰.':
        blocked.length&&wet.has(blocked[0])?(wet.size===n?'모든 칸에 물이 닿았지만 출구가 막혔어. ':'출구에서 물이 고여. ')+
          (ports[blocked[0]]&1?'오른쪽':'아래쪽')+' 화살표가 있는 관을 출구로 돌려 봐.':
        leaks.size?'물이 '+leaks.size+'곳에서 새고 있다. 주황색 점 옆 관을 확인해.':'아직 물이 닿지 않은 관이 있어.';
    },
    view(){
      const {wet,leaks,blocked,flowing,count}=flow();
      return note('물 '+wet.size+'/'+n+'칸 · 주황 점은 누수','출구 '+flowing+'/'+count+(blocked.length?' · 막힘':''))+
        grid(w,ids.map(i=>{
          const on=wet.has(i),c=on?MINT:'#91abb9',directions=[];
          let content='',tips='';
          for(let d=0;d<4;d++){
            const ax=40*dx[d],ay=30*dy[d];
            if(pipes[i]&(1<<d)){
              directions.push(['오른쪽','아래','왼쪽','위'][d]);
              content+=line(40,30,40+ax,30+ay,INK,17)+line(40,30,40+ax,30+ay,c,9);
            }
            if(leaks.has(i+':'+d))tips+=dot(40+.66*ax,30+.66*ay,5,AMBER,INK);
            if(ports[i]&(1<<d)){
              const x=40+.79*ax,y=30+.76*ay;
              const shut=d!==2&&blocked.includes(i);
              tips+=dot(x,y,8,shut?'#ff937d':d===2?AMBER:on?MINT:PALE,INK)+arrow(x,y,d===2?0:d,INK);
              if(shut)tips+=line(x-5*dy[d]+8*dx[d],y+5*dx[d]+8*dy[d],x+5*dy[d]+8*dx[d],y-5*dx[d]+8*dy[d],'#ff937d',3);
            }
          }
          content+=dot(40,30,7,c)+(directions.length===1?dot(40,30,4,INK):'');
          const label=(Math.floor(i/w)+1)+'행 '+(i%w+1)+'열 '+directions.join(' ')+' 관 회전'+(ports[i]===4?' · 입구':ports[i]?' · '+(ports[i]&1?'오른쪽':'아래쪽')+' 출구 '+(blocked.includes(i)?'막힘':on?'흐름':'물 없음'):'');
          return btn(i,`<svg viewBox="0 0 80 60" preserveAspectRatio="none" aria-hidden="true">${content+tips}</svg>`,
            'fl-tile'+(on?' fl-on':''),label);
        }),'fl-tilerow');
    }
  };
}

// 수조·무전기·로봇은 한 번에 가능한 조작을 간선으로 삼아 최소 조작 횟수를 계산한다.
function search(start,key,neighbors,done){
  const queue=[{s:start,path:[]}],seen=new Set([key(start)]);
  for(let head=0;head<queue.length;head++){
    const {s,path}=queue[head];
    if(done?.(s))return path;
    for(const [move,v] of neighbors(s)){
      const id=key(v);if(seen.has(id))continue;
      seen.add(id);queue.push({s:v,path:[...path,move]});
    }
  }
  return done?null:queue;
}
const pourMoves=[[0,1],[1,0],[0,2],[2,0],[1,2],[2,1]];
function pour(amount,cap,i){
  const [a,b]=pourMoves[i],liters=Math.min(amount[a],cap[b]-amount[b]);
  if(liters<=0)return null;
  const result=amount.slice();result[a]-=liters;result[b]+=liters;return result;
}
let reservoirs;
function tideOptions(){
  if(reservoirs)return reservoirs;
  reservoirs=[[],[],[],[]];
  for(let a=5;a<=17;a++)for(let b=3;b<a;b++)for(let c=2;c<b;c++){
    const cap=[a,b,c];
    const list=search([a,0,0],s=>s.join('.'),s=>pourMoves.map((_,i)=>[i,pour(s,cap,i)]).filter(p=>p[1]));
    for(const {s,path} of list){
      const d=path.length;
      if(d<3||d>11)continue;
      const level=d<=4?0:d<=6?1:d<=8?2:3;
      reservoirs[level].push({cap,s,path});
    }
  }
  return reservoirs;
}
// 예비 배수 밸브를 여는 부표. 기존 조작 기록의 수량은 그대로 재현된다.
// 도달 가능한 상태만 골라 부표를 지나서도 완수할 수 있는지 실제 물 이동으로 판정한다.
const floatChecks=new WeakMap();
function floatCheck(task){
  if(floatChecks.has(task))return floatChecks.get(task);
  const {cap,s:target,path}=task,start=[cap[0],0,0],used=new Set();
  let volumes=start;
  for(const index of path){
    volumes=pour(volumes,cap,index);
    volumes.forEach((v,i)=>used.add(i+':'+v));
  }
  const moves=s=>pourMoves.map((_,i)=>[i,pour(s,cap,i)]).filter(p=>p[1]);
  const states=search(start,s=>s.join('.'),moves);
  const options=[];
  for(const {s,path:pre} of states){
    if(pre.length<2||pre.length>5)continue;
    for(let i=0;i<3;i++){
      const level=s[i],id=i+':'+level;
      if(!level||level===cap[i]||used.has(id))continue;
      used.add(id);
      const route=search([...start,false],v=>v.join('.'),
        v=>moves(v.slice(0,3)).map(([j,next])=>[j,[...next,v[3]||next[i]===level]]),
        v=>v[3]&&target.every((q,k)=>q===v[k]));
      if(!route||route.length>path.length+7)continue;
      const different=new Set(route).size;
      const repeated=route.filter((a,j)=>j>=2&&route[j-2]===a).length;
      options.push({i,level,path:route,score:different*3-repeated-Math.abs(route.length-path.length-3)});
    }
  }
  const best=options.sort((a,b)=>b.score-a.score)[0];
  floatChecks.set(task,best);
  return best;
}
export function fountainPlan(seed){
  return tidePlan(random(seed+labPreset(9,3,'A').offset,9,'tide'),2);
}
function tidePlan(rng,l){
  const task=pick(tideOptions()[l],rng),order=shuffled([0,1,2],rng);
  const cap=order.map(i=>task.cap[i]),target=order.map(i=>task.s[i]);
  return {task,order,cap,target};
}
function tide(rng,l,{fountain=false}={}){
  const {task,order,cap,target}=tidePlan(rng,l);
  const source=order.indexOf(0);
  let amount=order.map(i=>i===0?task.cap[0]:0);
  const float=l===3?floatCheck(task):null;
  const sensor=float?order.indexOf(float.i):-1;
  const signal=float?ABC[sensor]+' '+float.level+' L':'';
  let released=!float;
  const path=(float?.path||task.path).map(move=>{
    const [a,b]=pourMoves[move];
    return pourMoves.findIndex(([i,j])=>order[i]===a&&order[j]===b);
  });
  const max=Math.max(...cap);
  return {
    title:fountain?'분수 배수문 열기':'배수조 사이의 물 옮기기',
    get goal(){return !released?'먼저 '+signal+'에 부표를 맞춰 밸브를 열자. 그다음 세 수조를 점선에 맞추자.':
      (fountain?'세 부표가 모두 점선에 닿으면 배수문이 열려. ':'세 수조를 점선 눈금에 맞추자. ')+target.map((v,i)=>ABC[i]+' '+v+' L').join(' · ');},
    get hint(){
      if(!released)return '먼저 '+signal+'만 맞춰. 한 통이 비거나 다른 통이 찰 때까지 물이 흘러. 가득 찬 통의 물을 다른 통으로 덜면 얼마나 남을까?';
      return '물을 보내면 출발 수조가 비거나 받는 수조가 찰 때까지 멈출 수 없어. 작은 수조를 가득 채웠다 비워서 양을 재 봐.';
    },
    size:6,path,feedback:fountain?'도윤 “'+ABC[source]+'에 물이 가득 찼어. 옆에 빈 통으로 나눠 줘.”':'버튼의 화살표 방향으로 옮겨. 물은 버리거나 더할 수 없어.',
    act(i){
      const next=pour(amount,cap,i),[a,b]=pourMoves[i];
      if(!next){this.feedback=amount[a]===0?ABC[a]+' 수조가 비어 있어.':ABC[b]+' 수조가 이미 가득 찼어.';return false;}
      const moved=amount[a]-next[a];amount=next;
      if(!released&&amount[sensor]===float.level){
        released=true;this.feedback='부표가 걸려 밸브가 열렸다. 이제 세 통을 점선에 맞춰. 부표가 있던 통도 움직여도 돼.';return;
      }
      const matched=amount.every((v,j)=>v===target[j]);
      this.done=matched&&released;
      if(matched&&!released){this.feedback='점선은 맞았지만 밸브가 닫혀 있어. 먼저 '+signal+'에 한 번 맞춰야 해.';return;}
      this.feedback=this.done?'세 수조가 모두 목표 눈금에 맞았다.':ABC[a]+'에서 '+ABC[b]+'로 '+moved+' L 옮겼다. '+(next[a]===0?ABC[a]+'가 비었다.':ABC[b]+'가 찼다.');
    },
    view(){
      let s='';
      amount.forEach((v,i)=>{
        const x=70+i*140,unit=115/max,h=cap[i]*unit,y=150-h;
        const marker=released?target[i]:float.level,active=released||sensor===i,ok=active&&v===marker;
        s+=txt(x,21,ABC[i]+'   '+v+' / '+cap[i]+' L',ok?MINT:PALE,17)+
          box(x-44,y,88,h,'#132f42',ok?MINT:DIM,4);
        if(v)s+=box(x-41,150-v*unit,82,v*unit,ok?'#19766e':'#216284','none',2);
        for(let j=1;j<cap[i];j++)s+=line(x-42,150-j*unit,x-34,150-j*unit,DIM,1.5);
        if(fountain){
          const top=150-v*unit;
          s+=line(x-14,top,x+14,top,'#081c26',10)+line(x-13,top,x+13,top,ok?MINT:'#ffb362',6);
        }
        if(active){
          s+=line(x-51,150-marker*unit,x+51,150-marker*unit,ok?MINT:AMBER,3,'stroke-dasharray="6 5"')+
            txt(x,174,(ok?'✓ ':released?'목표 ':'부표 ')+marker+' L',ok?MINT:AMBER,16);
          if(!released)s+=dot(x+45,150-marker*unit,6,AMBER,INK);
        }
      });
      return (float?note(released?'② 세 수조 맞추기':'① 부표 맞추기',released?'✓ 밸브 열림':signal):'')+
        svg(184,s,'현재 수량 '+amount.join(', ')+' 리터')+
        grid(3,[0,2,4,1,3,5].map(i=>{
          const [a,b]=pourMoves[i];return btn(i,ABC[a]+' → '+ABC[b]);
        }));
    }
  };
}

// 저장 신호와 수신 신호를 같게 한다. 고단계의 큰 다이얼은 위상축도 함께 돌린다.
function radio(rng,l,{westSignal=false}={}){
  const base=18+rng(12),target=[4+rng(17),rng(8)],coupled=Math.max(l-1,0);
  // 앞서 맞춘 서문 방송 주파수로 고정한다.
  if(westSignal)target[0]=34-base;
  const deltas=[[-4,-coupled],[4,coupled],[-1,0],[1,0],[0,-1],[0,1]];
  function change([f,p],i){
    const [df,dp]=deltas[i];
    if(f+df<0||f+df>24)return null;
    return [f+df,mod(p+dp,8)];
  }
  const candidates=search(target,s=>s[0]*8+s[1],s=>deltas.map((_,i)=>[i,change(s,i)]).filter(p=>p[1]))
    .filter(({s,path})=>path.length>=3+l&&path.length<=4+l&&s[0]!==target[0]&&s[1]!==target[1]);
  const initial=westSignal?{s:[target[0],mod(target[1]-3,8)],path:[4,4,4]}:pick(candidates,rng);
  let now=initial.s;
  // 주파수·위상 다이얼은 그대로 두고 마지막 사흘에는 증폭기와 감쇠기를 따로 연결한다.
  const gainStage=l===3;
  const gainPlan=gainStage?pick([[3,4],[5,4],[2,6],[7,4],[4,5],[6,3],[5,2]],rng):[8,8];
  const gainTarget=gainPlan[1];
  let gain=gainPlan[0];
  const gainPath=search(gain,x=>x,x=>[[6,x+3],[7,x-2]].filter(([,v])=>v>=1&&v<=8),x=>x===gainTarget);
  const path=initial.path.slice().reverse().map(i=>i^1).concat(gainPath);
  function difference(){
    return [target[0]-now[0],mod(target[1]-now[1]+4,8)-4];
  }
  const desc=westSignal?'서문 방송과 같은 주파수야. 녹음이 세 눈금 늦어. 위상을 앞으로 돌려 봐.':coupled?'큰 다이얼은 위상도 '+(45*coupled)+'°씩 돌려. 작은 다이얼로 주파수만 조절할 수 있어.':'먼저 주파수를 맞춰. 그다음 위상을 돌리면 파도가 옆으로 움직여.';
  return {
    title:westSignal?'서문 중계기 · 점검 녹음':gainStage?'무전기 파형과 신호 세기 맞추기':'무전기의 주파수와 위상 맞추기',
    goal:westSignal?'위상을 맞춰 어느 기둥으로 가야 하는지 듣자.':gainStage?'주파수와 위상 차이를 없애고 실선의 높이도 점선과 맞추자.':'수신기의 실선을 점선으로 표시된 기준 신호에 맞춰 녹음을 열자.',
    get hint(){
      if(gainStage&&gain!==gainTarget&&now.every((v,i)=>v===target[i]))
        return '세기는 1~8칸이야. 증폭은 3칸 더하고 감쇠는 2칸 빼. 둘을 한 번씩 쓰면 1칸만 높일 수 있어.';
      return desc+' 위상은 360°를 돌면 원래대로 돌아와.';
    },
    size:gainStage?8:6,path,feedback:desc,
    act(i){
      if(i>=6){
        const next=gain+(i===6?3:-2);
        if(next<1||next>8){this.feedback=next<1?'더 낮출 수 없어. 증폭부터 해 봐.':'8칸을 넘어. 먼저 감쇠로 낮춰 봐.';return false;}
        gain=next;
      }else{
        if(westSignal&&i<4)return false;
        const s=change(now,i);
        if(!s){this.feedback='다이얼 끝에 닿았다. 작은 다이얼이나 반대 방향을 써 봐.';return false;}
        now=s;
      }
      const [f,p]=difference();this.done=!f&&!p&&gain===gainTarget;
      this.feedback=this.done?'두 신호가 맞았다. 녹음이 재생된다.':
        f?(f>0?'실선의 진동이 더 느려. 주파수를 높여 봐.':'실선이 더 빠르게 떨려. 주파수를 낮춰 봐.'):
        p&&westSignal?(Math.abs(p)===1?'“…번째 기둥 밑길…”':'“…기둥… 길…”')+' 위상을 '+(p>0?'＋':'−')+' 쪽으로 '+Math.abs(p)+'칸 더.':
        p?'주파수가 맞았다. 위상을 '+(p>0?'＋':'−')+' 방향으로 돌려.':
        '주파수와 위상이 맞았다. 증폭과 감쇠로 높이를 '+gainTarget+'칸에 맞춰.';
    },
    view(){
      let s='';
      for(let x=18;x<=402;x+=32)s+=line(x,32,x,124,EDGE,1);
      for(let y=34;y<=124;y+=22.5)s+=line(18,y,402,y,EDGE,1);
      const wave=([f,p],level)=>range(241).map(j=>{
        const y=79-(5+level*4)*Math.sin(Math.PI*2*((base+f)*j/1920+p/8));
        return (18+1.6*j).toFixed(1)+','+y.toFixed(1);
      }).join(' ');
      const [df,dp]=difference();
      s+=txt(14,19,'기록 신호 ┅',AMBER,16,'start')+txt(406,19,'수신기  '+(base+now[0])+' kHz    '+now[1]*45+'°',MINT,16,'end')+
        `<polyline points="${wave(now,gain)}" stroke="${MINT}" stroke-width="3.5" fill="none"/><polyline points="${wave(target,gainTarget)}" stroke="${AMBER}" stroke-width="2.5" fill="none" stroke-dasharray="5 4"/>`+
        txt(12,151,'주파수 조절  '+(df>0?'＋':df<0?'−':'✓ ')+Math.abs(df)+' kHz',df?PALE:MINT,17,'start')+txt(407,151,'위상 조절  '+(dp>0?'＋':dp<0?'−':'✓ ')+Math.abs(dp)*45+'°',dp?PALE:MINT,17,'end');
      if(gainStage){
        s+=txt(12,181,'세기 '+gain+'칸',MINT,16,'start')+txt(407,181,'목표 '+gainTarget+'칸',AMBER,16,'end');
        for(let j=1;j<=8;j++){
          const x=84+j*25;
          s+=box(x,166,20,18,j<=gain?MINT:INK,j===gainTarget?AMBER:EDGE,4);
          if(j===gainTarget)s+=txt(x+10,181,'◆',j<=gain?INK:AMBER,13);
        }
      }
      return svg(gainStage?193:162,s,'주파수 차이 '+Math.abs(df)+' 킬로헤르츠, 위상 차이 '+Math.abs(dp)*45+'도'+(gainStage?', 세기 '+gain+'칸 목표 '+gainTarget+'칸':''))+
        grid(westSignal?2:3,(westSignal?[4,5]:[0,2,4,1,3,5]).map(i=>{
          const k=i>>1,sign=i%2?'＋':'−',label=['큰 다이얼','작은 다이얼','위상'][k];
          return btn(i,label+'<small>'+sign+['4 kHz','1 kHz','45°'][k]+'</small>');
        }))+(gainStage?grid(2,[btn(6,'증폭 ＋3칸','fl-on'),btn(7,'감쇠 −2칸','fl-warn')]):'');
    }
  };
}

// 로봇은 어느 순서로 관측점을 찾아도 된다. 실수한 한 걸음은 경로·기록·배터리까지 되돌린다.
function rove(rng,l){
  const w=[6,7,7,8][l],h=l<2?4:5,ids=range(w*h);
  const count=[1,2,2,3][l],all=(1<<count)-1;
  let walls,start,exit,spots,path;
  function move([p,mask],d){
    const x=p%w+dx[d],y=Math.floor(p/w)+dy[d],q=y*w+x;
    if(x<0||y<0||x>=w||y>=h||walls.has(q))return null;
    const index=spots.indexOf(q);
    return [q,index<0?mask:mask|(1<<index)];
  }
  const finish=([p,m])=>p===exit&&m===all;
  for(let attempt=0;;attempt++){
    const layout=shuffled(ids,rng);
    start=rng(h)*w;exit=rng(h)*w+w-1;
    const spare=layout.filter(v=>v!==start&&v!==exit);
    spots=spare.slice(0,count);
    walls=new Set(spare.slice(count,count+[5,7,10,13][l]));
    if(attempt===36){
      // 재시도 한도에서도 난도를 유지하는 지그재그 우회로.
      start=0;exit=w*h-1;spots=[w*(h-1),w-1,w+2].slice(0,count);walls.clear();
      if(l===0)walls.add(2*w+2);
    }
    path=search([start,0],s=>s[0]*8+s[1],s=>[0,1,2,3].map(d=>[d,move(s,d)]).filter(p=>p[1]),finish);
    if(attempt===36||path&&path.length>=6+l*2&&path.length<=[12,18,24,30][l])break;
  }
  const history=[[start,0]],budget=path.length+[5,4,2,1][l],remaining=()=>budget+1-history.length;
  return {
    title:'구조 로봇으로 관측 기록 회수하기',
    goal:'글자가 적힌 관측점 '+count+'곳을 모두 지나 오른쪽 출구로 가자.',
    hint:'방향 버튼은 한 칸에 전력 하나를 써. 관측점은 어느 순서로 가도 돼. 전력이 부족하면 되돌리기로 갈림길까지 돌아가.',
    size:5,path,feedback:'밝은 원이 로봇이야. 빗금이 있는 잔해는 지나갈 수 없어.',
    act(i){
      if(i===4){
        if(history.length===1){this.feedback='아직 출발점이야.';return false;}
        history.pop();this.feedback='한 칸을 되돌리고 전력을 복구했다.';return;
      }
      if(!remaining()){this.feedback='전력을 다 썼다. 되돌리기로 경로를 줄여 봐.';return false;}
      const prev=history.at(-1),v=move(prev,i);
      if(!v){this.feedback='길이 막혔다. 다른 방향을 찾아봐.';return false;}
      history.push(v);this.done=finish(v);
      this.feedback=this.done?'로봇이 기록을 모두 갖고 출구에 도착했다.':
        !remaining()?'전력이 바닥났다. 되돌리기로 경로를 줄여 봐.':
        v[1]!==prev[1]?ABC[spots.indexOf(v[0])]+' 기록 회수. '+(v[1]===all?'이제 출구로!':'다음 관측점으로 가자.'):
        v[0]===exit?'회수하지 않은 기록이 남았다.':'이동한 경로를 따라 점선이 남는다.';
    },
    view(){
      const [pos,mask]=history.at(-1),unit=384/w;
      const X=p=>18+(p%w+.5)*unit,Y=p=>23+41*Math.floor(p/w);
      let s='';
      for(const k of ids){
        const x=X(k),y=Y(k),wall=walls.has(k);
        s+=box(x-unit/2+2,y-18,unit-4,36,wall?'#344d5c':'#0e2230',wall?'#557488':'#254252',6);
        if(wall)for(const t of [-10,0,10])s+=line(x+t-6,y+9,x+t+6,y-9,DIM,2);
      }
      s+=`<polyline points="${history.map(([k])=>X(k)+','+Y(k)).join(' ')}" fill="none" stroke="${MINT}" stroke-width="2.5" stroke-dasharray="5 5"/>`;
      s+=txt(X(exit),Y(exit)+5,'출구',MINT,15);
      spots.forEach((p,i)=>{
        const visited=mask&(1<<i);
        s+=dot(X(p),Y(p),14,visited?MINT:AMBER)+txt(X(p),Y(p)+6,visited?'✓':ABC[i],INK,17);
      });
      const x=X(pos),y=Y(pos);
      s+=dot(x,y,16,INK,PALE)+box(x-10,y-7,20,14,MINT,'none',4)+dot(x-4,y,2,INK)+dot(x+4,y,2,INK);
      return note('기록 '+spots.map((_,i)=>ABC[i]+(mask&(1<<i)?'✓':'○')).join('  '),'남은 전력 '+remaining()+' / '+budget)+
        svg(41*h+6,s,'로봇 '+(Math.floor(pos/w)+1)+'행 '+(pos%w+1)+'열. 출구 '+(Math.floor(exit/w)+1)+'행 '+w+'열.')+
        grid(5,[2,3,1,0,4].map(d=>btn(d,['→','↓','←','↑','되돌리기'][d],d===4?'':'fl-on',['오른쪽','아래','왼쪽','위','한 칸 되돌리기'][d])));
    }
  };
}
