// 탐색 중에만 보이는 고정 방향 지도. 전투에서는 다른 참가자 정보를 조회하지 않는다.
import {G,clamp,store} from './const.js';
const {T,W,H}=G, AQUA='#75f7db', SUN='#ffce71', SKY='#99c8ff', ROSE='#ff98b1', WHITE='#fff9e9', INK='#0b1925';
const tau=Math.PI*2,LOCKED='#ff735e';
// 3호차 앞쪽 옆문은 손전등을 찾는 동안만 닫힌다. 통행 판정과 같은 두 칸을 읽는다.
function sideTiles(ctx){
 const {sim,story}=ctx,car=sim.cars[2];
 if(!story?.four||!sim.story||sim.multiplayer||!car)return 0;
 const i=car.y0*W+car.x0+9;
 return (sim.t[i]===T.HULL?1:0)|(sim.t[i+1]===T.HULL?2:0);
}
// 정비로의 옆문, 유리 난간, 사다리 셔터는 각각 한 번에 설치되거나 사라진다.
// 3호차의 잠금 표시와 구분해서, 통행 판정이 바뀔 때만 지도를 다시 그린다.
function exitTiles({sim,story}){
 const car=sim.cars[4];
 if(!story?.four||!sim.story||sim.multiplayer||!car)return 0;
 const end=car.y1*W+car.x1;
 return (sim.t[end-3]===T.HULL?1:0)|(sim.t[end-2]===T.HULL?2:0)|
   (sim.t[end+3*W-10]===T.WINDOW?4:0)|(sim.t[end+W]===T.HULL?8:0);
}
// 새 본편에서 구조 신호를 보낸 세 사람만 지도에 남긴다.
const companions=new Set([1,13,22]);
const css=`
.tunnel-map{position:fixed;z-index:6;box-sizing:border-box;display:block;pointer-events:auto;cursor:pointer;overflow:hidden;
 border:1px solid #cce1e94a;border-radius:16px;background:#0e1d29ef;color:#fff7e3;box-shadow:0 5px 19px #08122355;touch-action:manipulation;
 padding:0;font:650 12px/1.2 system-ui,"Malgun Gothic",sans-serif;text-align:left}
.tunnel-map.tm-folded,.tunnel-map[hidden],.tm-fold[hidden],
body:has(#ui:not([data-mode=play]),#ui[hidden],#ui.is-vn,#ui.is-paused,#ui .modal:not([hidden]),#lobby[open],#surface:not([hidden])) :is(.tunnel-map,.tm-fold){display:none}
.tm-fold{position:fixed;z-index:7;display:flex;align-items:center;justify-content:center;gap:5px;cursor:pointer;touch-action:manipulation;
 pointer-events:auto;border:1px solid #afdfda45;border-radius:9px;background:#18323f;color:#b5f0e2;box-sizing:border-box;
 width:34px;height:32px;padding:0;font:700 12px/1.1 system-ui,"Malgun Gothic",sans-serif}
.tm-fold svg{width:16px;height:16px}
.tm-fold:not(.tm-open) span,.tm-fold:not(.tm-open) kbd{display:none}
.tm-fold.tm-open{width:124px;height:36px;padding:0 7px;border-radius:14px;background:#0e1d29ef;box-shadow:0 5px 19px #08122355}
.tm-fold.tm-open svg{transform:rotate(180deg)}
.tm-fold kbd{font:600 11px system-ui;background:#ffffff17;color:#fff7e3;padding:2px 5px;border-radius:4px}
.tm-fold:hover,.tm-fold:focus-visible,.tunnel-map:focus-visible,.tunnel-map:hover{border-color:#79eed5;outline:none}
.tunnel-map canvas{display:block;width:100%;height:var(--field);border-block:1px solid #aec6cd30;box-sizing:border-box}
.tunnel-map .tm-row{display:flex;align-items:center;gap:8px;padding:0 10px;height:26px;white-space:nowrap}
.tunnel-map .tm-here,.tunnel-map .tm-task{overflow:hidden;text-overflow:ellipsis;flex:1}
.tunnel-map .tm-task{color:#c7dbe1;font-weight:550}
.tunnel-map .tm-k{display:flex;align-items:center;gap:5px;color:#9bc2c5;font-size:11px}
.tunnel-map kbd{color:#f7f6e8;background:#ffffff13;border-radius:4px;padding:1px 5px;border:1px solid #ffffff24;font:600 10px system-ui}
.tunnel-map .tm-range{color:#ffcf7c;font-variant-numeric:tabular-nums}
.tunnel-map .tm-key{display:none}
.tunnel-map.tm-small{font-size:11px;border-radius:12px}
.tunnel-map.tm-small .tm-row{height:23px;padding:0 7px;gap:5px}
.tunnel-map:not(.tm-full) .tm-row:first-child{height:34px;padding-right:42px}
.tunnel-map.tm-small .tm-row:first-child{gap:3px}
.tunnel-map.tm-small kbd{display:none}
.tunnel-map.tm-flat .tm-row:last-of-type,.tunnel-map.tm-flat canvas,.tunnel-map.tm-flat .tm-bottom{display:none}
.tunnel-map.tm-full{z-index:16;box-shadow:0 10px 32px #0008,0 0 0 150vmax #06111bb8;font-size:clamp(12px,1.1vw,16px);border-color:#b8f3f087}
.tunnel-map.tm-full .tm-row{height:40px;padding-inline:15px}
.tunnel-map.tm-full .tm-k{font-size:12px}
.tunnel-map.tm-full .tm-key{display:flex;justify-content:center;gap:7px 19px;padding:6px 8px 14px;flex-wrap:wrap;font-weight:550;font-size:12px;color:#bbd3db}
.tunnel-map .tm-key span{display:flex;align-items:center;gap:6px}
.tunnel-map .tm-key i{width:9px;height:9px;background:var(--dot);display:inline-block;border-radius:50%}
.tunnel-map .tm-key .gate{border-radius:1px;height:4px}
.tunnel-map .tm-key .diamond{border-radius:2px;transform:rotate(45deg)}
@media(max-width:540px),(max-height:510px){
 .tunnel-map.tm-full .tm-row{height:32px;padding-inline:9px}
 .tunnel-map.tm-full .tm-key{font-size:11px;gap:5px 10px;padding:4px 5px 10px}
}
`;

function atlas(sim,side){
 const tile=10,c=document.createElement('canvas');c.width=W*tile;c.height=H*tile;
 const p=c.getContext('2d');p.scale(tile,tile);
 const box=(x,y,w,h,col)=>{p.fillStyle=col;p.fillRect(x,y,w,h);};
 const floor={ [T.ROOM]:'#345265',[T.CAR]:'#3e5663',[T.CANAL]:'#164366',[T.SEAT]:'#29404e',
  [T.ROCK]:'#101e2b',[T.HULL]:'#a2b4b9',[T.WINDOW]:'#426b86',[T.WALL]:'#839eaa',[T.RAIL]:'#283d4b' };
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const k=sim.t[y*W+x];box(x,y,1,1,floor[k]||'#283d4b');
  if(k===T.SEAT){
   box(x+.12,y+.12,.76,.76,'#5d8394');box(x+.13,y+.13,.19,.74,'#91afbc');
  }else if(k===T.WINDOW)box(x,y+.33,1,.34,'#a0e4ff');
  else if(k===T.RAIL){box(x+.4,y+.06,.18,.88,'#51616c');box(x,y+.23,1,.1,'#7b8c93');box(x,y+.67,1,.1,'#7b8c93');}
  else if(k===T.CANAL)box(x+.21,y+.44,.47,.13,'#396886');
  else if(k===T.RUBBLE){box(x,y,1,1,'#19232c');box(x+.12,y+.3,.54,.55,'#6c665f');box(x+.61,y+.09,.27,.41,'#a2947c');}
 }
 // 3호차 등 막힌 출입구를 제외하고 실제 통행 가능한 타일만 표시한다.
 for(const a of [...sim.cars,...sim.rooms]){
  const room=a.y0<8;
  for(const y of room?[a.y1+1]:[a.y0,a.y1])for(let x=a.x0;x<=a.x1;x++){
   if(sim.t[y*W+x]===(room?T.ROOM:T.CAR))box(x,y+.31,1,.38,AQUA);
  }
  if(!room)for(const x of [a.x0,a.x1])for(let y=a.y0;y<=a.y1;y++){
   if(sim.t[y*W+x]===T.CAR)box(x+.31,y,.38,1,AQUA);
  }
 }
 if(side){
  const car=sim.cars[2];
  for(let k=0;k<2;k++)if(side&(1<<k)){
   const x=car.x0+9+k;
   box(x,car.y0+.1,1,.8,INK);
   box(x,car.y0+.24,1,.52,LOCKED);
  }
 }
 return c;
}

export function location(sim,x,y){
 for(const list of [sim.cars,sim.rooms])for(const r of list){
  if(x>=r.x0&&x<r.x1+1&&y>=r.y0&&y<r.y1+1)return r.name;
 }
 if(y<8)return '설비 구역';
 if(y<13)return '선로 옆 통로';
 if(y>=25)return '배수로';
 if(y>=19)return '열차 옆 통로';
 return '객차 사이';
}

export function createMinimap(){
 const styles=document.createElement('style');styles.textContent=css;document.head.append(styles);
 const root=document.createElement('button');root.type='button';root.className='tunnel-map';root.hidden=true;
 root.setAttribute('aria-keyshortcuts','Tab');
 root.innerHTML='<span class="tm-row"><span class="tm-here"></span><span class="tm-k"><span></span><kbd>Tab</kbd></span></span><canvas aria-hidden="true"></canvas><span class="tm-row tm-bottom"><span class="tm-task"></span><span class="tm-range"></span></span><span class="tm-key"></span>';
 document.body.append(root);
 const fold=document.createElement('button');fold.type='button';fold.className='tm-fold';fold.hidden=true;
 fold.innerHTML='<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l6-6 6 6"/></svg><span>지도 펼치기</span><kbd>K</kbd>';
 fold.setAttribute('aria-keyshortcuts','K');document.body.append(fold);
 let folded=store.get('mapFolded',false)===true;
 const get=s=>root.querySelector(s),canvas=get('canvas'),g=canvas.getContext('2d');
 const here=get('.tm-here'),task=get('.tm-task'),action=get('.tm-k span'),range=get('.tm-range'),legend=get('.tm-key');
 let sim,me,map,gate,counter,side,exit,goal,path,ctx,battle,full=false,vertical=false,dirty=true,key='',frame=0,reroute=0,relayout=0,screen='';
 let w,h,scale,ox,oy,small;
 const label=(el,msg)=>{if(el.textContent!==msg)el.textContent=msg;};
 const xy=(x,y)=>vertical?[ox-y*scale,oy+x*scale]:[ox+x*scale,oy+y*scale];
 function keyItems(){
  const items=[[WHITE,'나'],[AQUA,'문','gate'],['#a0e4ff','차창','gate']];
  if(side)items.push([LOCKED,'잠긴 문','gate']);
  if(battle)items.push(['#eb6e76','위험 구역','diamond'],['#85e3af','안전 경계','gate'],['#76cafa','다음 경계','gate']);
  else items.push([SKY,'친구'],[ROSE,'리안'],[SUN,'목표','diamond'],[SUN,'경로','gate']);
  legend.innerHTML=items.map(([color,name,cls=''])=>'<span><i class="'+cls+'" style="--dot:'+color+'"></i>'+name+'</span>').join('');
 }
 function layout(now){
  const ww=innerWidth,hh=innerHeight,dpr=Math.min(2,window.devicePixelRatio||1);
  const narrow=ww<760,short=hh<505;
  small=!full&&(narrow||hh<600);
  vertical=full&&ww<hh*.90;
  let left,top,flat=false;
  if(full){
   w=Math.min(ww-28,1360);h=Math.min(hh-(short?130:168),vertical?w*3.42:w*.27);
   h=Math.max(84,h);top=Math.max(8,(hh-h-(short?100:124))/2);left=(ww-w)/2;
  }else{
   const rect=sel=>document.querySelector(sel)?.getBoundingClientRect();
   const quest=rect('#ui .quest'),strip=rect('#ui .strip'),pal=rect('#ui .tr');
   // 퀘스트가 아직 hidden인 첫 프레임에도 그 자리까지 지도에 쓰지 않는다.
   const questRight=quest?.right||(narrow?Math.max(ww*.56+10,270):336);
   const gapLeft=Math.max(questRight,strip?.right||0)+12,gapRight=(pal?.width?pal.left:ww-8)-12;
   const gap=gapRight-gapLeft;
   if(!narrow&&gap>=165){
    w=Math.floor(Math.min(gap,small?202:Math.min(296,Math.max(238,ww*.206))));
    left=battle?clamp((ww-w)/2,gapLeft,gapRight-w):gapRight-w;
    h=short?66:Math.min(137,Math.max(86,Math.round(w*.445)));
    top=Math.max(9,quest?.top||13);
   }else{
    small=true;w=Math.min(185,Math.max(124,Math.floor(ww*.42)));
    const notices=rect('#ui .notices');
    const right=Math.min(ww-9,pal?.right||ww-9)-w;
    const inset=Math.max(9,quest?.left||9);
    const below=x=>{
     const q=x<questRight+8?quest?.bottom||146:0;
     const p=x+w+8>(pal?.left||ww-165)?pal?.bottom||128:0;
     const s=x<(strip?.right||0)+8&&x+w+8>(strip?.left||0)?strip?.bottom||0:0;
     let y=Math.ceil(Math.max(q,p,s,9)+9);
     if(notices?.height&&notices.left<x+w+8&&notices.bottom>y&&notices.top<y+(folded?38:156))y=Math.ceil(notices.bottom+9);
     return y;
    };
    const rightTop=below(right),leftTop=below(inset);
    // 세로 화면은 리안 패널 밑에 붙인다. 알림이 뜨면 왼쪽 아래 빈칸으로 피한다.
    const useRight=hh>=ww&&rightTop<=leftTop+36;
    left=useRight?right:inset;top=useRight?rightTop:leftTop;
    h=Math.min(93,Math.floor(w*.52),hh-top-215);
    if(h<57){flat=true;h=0;}
   }
  }
  const stamp=[w,h,left,top,dpr,small,full,flat,folded].join(',');
  fold.hidden=full;
  if(stamp!==screen){
   screen=stamp;
   root.className='tunnel-map'+(small?' tm-small':'')+(full?' tm-full':'')+(flat?' tm-flat':'')+(folded&&!full?' tm-folded':'');
   fold.className=folded?'tm-fold tm-open':'tm-fold';
   const foldLeft=folded?(left>innerWidth/2?left+w-124:left):left+w-36;
   fold.style.cssText='left:'+Math.round(foldLeft)+'px;top:'+Math.round(top+(folded?0:2))+'px';
   fold.setAttribute('aria-expanded',String(!folded));
   fold.title=folded?'지도 펼치기 (K) · 전체 지도 (Tab)':'지도 접기 (K)';
   fold.setAttribute('aria-label',fold.title);
   root.style.cssText='width:'+w+'px;--field:'+h+'px;left:'+Math.round(left)+'px;top:'+Math.round(top)+'px';
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);g.setTransform(dpr,0,0,dpr,0,0);
   label(action,full?'접기':flat?'지도 열기':'전체 지도');
   root.setAttribute('aria-expanded',String(full));
  }
  relayout=now+(narrow?120:350);
 }
 function route(now){
  if(!goal){path=null;key='';return;}
  const nav=ctx.story?.nav;
  if(nav&&nav.id===goal.id){
   path=nav.path?.length>1?nav.path.slice(1):nav.path;key='';return;
  }
  const next=[goal.id,goal.x|0,goal.y|0,me.x|0,me.y|0].join('/');
  if(next!==key||now>=reroute){
   path=sim.findPath(me.x,me.y,goal.x,goal.y,me,W*H*2);
   const last=path?.[path.length-1];
   if(!last||(last[0]|0)!==(goal.x|0)||(last[1]|0)!==(goal.y|0))path=null;
   key=next;reroute=now+450;
  }
  if(path?.length>1)path[0]=[me.x,me.y];
  if(path?.length)path[path.length-1]=[goal.x,goal.y];
 }
 const dot=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill();};
 const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
 function arrow(x,y,ang,color,size){
  g.save();g.translate(x,y);g.rotate(ang);g.beginPath();
  g.moveTo(size,0);g.lineTo(-size*.76,-size*.71);g.lineTo(-size*.37,0);g.lineTo(-size*.76,size*.71);g.closePath();
  g.lineJoin='round';g.strokeStyle=INK;g.lineWidth=3;g.stroke();g.fillStyle=color;g.fill();g.restore();
 }
 function text(str,x,y,color,size){
  g.textBaseline='middle';g.textAlign='center';g.font='700 '+size+'px system-ui,"Malgun Gothic",sans-serif';
  g.lineJoin='round';g.lineWidth=3;g.strokeStyle='#101e2c';g.strokeText(str,x,y);g.fillStyle=color;g.fillText(str,x,y);
 }
 function paint(){
  const near=goal&&!!ctx.story?.hot?.near;
  const addr=location(sim,me.x,me.y);
  label(here,full?'터널 전도　·　'+addr:addr);
  if(goal){
   let d=0,x=me.x,y=me.y;
   for(const [a,b] of path||[]){d+=Math.hypot(a-x,b-y);x=a;y=b;}
   const nav=ctx.story?.nav;
   const address=nav?.place||location(sim,goal.x,goal.y);
   label(task,full?address+'　·　'+goal.label:nav?((nav.arrow||'◇')+'  '+address):goal.label);
   label(range,nav?.range||(near?'도착':path?.length?Math.ceil(.75*d)+' m':'경로 확인 중'));
  }else if(battle){
   const gap=Math.max(sim.zone.L-me.x,me.x-sim.zone.R);
   label(task,gap>0?'안전 구역까지':'안전 구역 폭');
   label(range,Math.ceil(.75*(gap>0?gap:sim.zone.R-sim.zone.L))+' m');
  }else{label(task,'주변 탐색');label(range,'');}
  root.setAttribute('aria-label',here.textContent+' · '+task.textContent+' '+range.textContent+(side?' · 3호차 옆문 잠김':'')+' · '+action.textContent);
  if(!h)return;
  const pad=full?10:0;
  scale=full?Math.min((w-pad*2)/(vertical?H:W),(h-pad*2)/(vertical?W:H)):w/(small?18:24);
  if(full){
   ox=(w+(vertical?H:-W)*scale)/2;oy=(h-(vertical?W:H)*scale)/2;
  }else{
   ox=clamp(w*.5-me.x*scale,w-W*scale,0);
   oy=clamp(h*.5-me.y*scale,h-H*scale,0);
  }
  box(0,0,w,h,INK);g.save();g.translate(ox,oy);
  if(vertical)g.rotate(Math.PI/2);
  g.drawImage(map,0,0,W*scale,H*scale);
  if(battle){
   const L=sim.zone.L*scale,R=sim.zone.R*scale;
   box(0,0,L,H*scale,'#bd344f73');box(R,0,W*scale-R,H*scale,'#bd344f73');
   for(const x of [L,R])box(x-1,0,2,H*scale,'#85e3af');
   if(sim.zone.phase!=='end'&&sim.zone.toR>sim.zone.toL){
    for(const v of [sim.zone.toL,sim.zone.toR]){
     if(v*scale<=L+2||v*scale>=R-2)continue;
     for(let y=0;y<H*scale;y+=7)box(v*scale-1,y,2,4,'#76cafa');
    }
   }
  }
  g.restore();
  const [px,py]=xy(me.x,me.y);
  const angle=(ctx.view?.yaw??me.dir)+(vertical?Math.PI/2:0);
  if(!full){
   const cone=g.createRadialGradient(px,py,4,px,py,48);
   cone.addColorStop(0,'#bceaff88');cone.addColorStop(1,'#a6deff00');
   g.beginPath();g.moveTo(px,py);g.arc(px,py,48,angle-.60,angle+.60);g.fillStyle=cone;g.fill();
  }
  const size=full?clamp(scale*1.55,9,14):small?10:11;
  for(const list of [sim.cars,sim.rooms])for(const r of list){
   const car=r.y0>8;
   const [x,y]=xy((r.x0+r.x1+1)/2,car?r.y0-.82:(r.y0+r.y1+1)/2);
   if(x<10||x>w-10||y<5||y>h-5)continue;
   const tag=r.name.replace('자재 창고','자재창고');
   const gapX=size*tag.length/2+2;
   if(!full&&(x<gapX||x>w-gapX||Math.abs(px-x)<gapX&&Math.abs(py-y)<13))continue;
   if(vertical&&car){
    text(tag,clamp(x,20,w-20),y,r.name===addr?SUN:WHITE,size);
   }else text(tag,x,y,r.name===addr?SUN:car?WHITE:'#cbebfb',size);
  }
  // 전투에서는 친구 점, 이름, 개수도 그리지 않는다.
  if(!battle){
   for(const e of sim.ents){
    if(e===me||e.inactive||!e.alive||e===goal?.ent||ctx.story?.four&&!companions.has(e.id))continue;
    if(ctx.story?.four){
      const scene=ctx.story.scene;
      if(e.id===13&&!['care','counter','door','run','last'].includes(scene))continue;
      if(e.id===22&&!['run','last'].includes(scene))continue;
    }
    const [x,y]=xy(e.x,e.y);
    if(x<1||x>w-1||y<1||y>h-1)continue;
    const r=e.id===1?4.3:full?2.8:3.2;
    dot(x,y,r+1.4,INK);dot(x,y,r,e.id===1?ROSE:SKY);
   }
  }
  const inside=(x,y)=>x>=10&&x<=w-10&&y>=10&&y<=h-10;
  function edge(fromX,fromY,x,y){
   const dx=x-fromX,dy=y-fromY;
   const u=Math.min(1,dx===0?Infinity:((dx>0?w-10:10)-fromX)/dx,dy===0?Infinity:((dy>0?h-10:10)-fromY)/dy);
   return [fromX+dx*u,fromY+dy*u,Math.atan2(dy,dx)];
  }
  if(!battle&&goal?.other){
   const [u,v]=xy(goal.other.x,goal.other.y);
   if(inside(u,v)){
    dot(u,v,5,INK);dot(u,v,3.6,AQUA);
    text(goal.other.name,u,v+14,AQUA,small?10:11);
   }
  }
  if(goal){
   const [tx,ty]=xy(goal.x,goal.y);
   let cut=null;
   if(!near&&path?.length){
    g.save();g.beginPath();g.moveTo(px,py);
    let x=px,y=py;
    for(const node of path){
     const [nx,ny]=xy(...node);
     if(!full&&!inside(nx,ny)){
      cut=edge(x,y,nx,ny);g.lineTo(cut[0],cut[1]);break;
     }
     g.lineTo(nx,ny);x=nx;y=ny;
    }
    g.lineJoin='round';g.lineCap='round';g.strokeStyle='#1f2128df';g.lineWidth=5;g.stroke();
    g.strokeStyle=SUN;g.lineWidth=2.5;g.setLineDash([6,4]);g.stroke();g.restore();
   }
   if(full||inside(tx,ty)){
    const pulse=near?12:8;
    g.beginPath();g.arc(tx,ty,pulse,0,tau);g.strokeStyle=SUN;g.lineWidth=1.6;g.stroke();
    g.save();g.translate(tx,ty);g.rotate(Math.PI/4);box(-5,-5,10,10,INK);box(-3.8,-3.8,7.6,7.6,SUN);g.restore();
   }
   if(cut||!full&&!inside(tx,ty))arrow(...(cut||edge(px,py,tx,ty)),SUN,8);
  }else if(battle&&!full){
   const dir=me.x<sim.zone.L?1:me.x>sim.zone.R?-1:0;
   if(dir)arrow(dir>0?w-13:13,py,dir>0?0:Math.PI,'#85e3af',9);
  }
  if(!battle&&goal?.cafeDoors){
   // 이름표와 진행선을 덮지 않도록 X와 열린 문기둥만 얹고, 플레이어를 맨 위에 그린다.
   const {shut,open}=goal.cafeDoors;
   const [x,y]=xy(...shut),[a,b]=xy(...open),r=clamp(scale*.58,2.6,4.8);
   // 발판에 붙어 선 경우에만 X를 문 옆으로 살짝 밀어 내 위치 화살표와 분리한다.
   const cross=(shut[1]-me.y)*scale,along=(shut[0]-me.x)*scale;
   const push=Math.max(0,Math.sqrt(Math.max(0,(r+9)**2-cross**2))-Math.abs(along));
   g.save();g.translate(x,y);if(vertical)g.rotate(Math.PI/2);
   g.translate((me.x<=shut[0]?1:-1)*push,0);g.rotate(Math.PI/4);
   for(const k of [2,0]){
    const c=k?INK:'#ff735e';
    box(-r-k,-1-k/2,2*(r+k),2+k,c);box(-1-k/2,-r-k,2+k,2*(r+k),c);
   }
   g.restore();
   g.save();g.translate(a,b);if(vertical)g.rotate(Math.PI/2);
   for(const s of [-1,1]){
    const d=s*clamp(scale,4.5,10);
    box(d-2.5,-r-2,5,2*r+4,INK);box(d-1.5,-r-1,3,2*r+2,'#53ffdf');
   }
   g.restore();
  }
  dot(px,py,7,'#102a37');arrow(px,py,angle,WHITE,8);
 }
 function update(context,enabled,target){
  if(!enabled||!context?.sim||context.paused||context.quiz||context.story?.talk){hide();return;}
  ctx=context;
  const changed=sim!==ctx.sim||gate!==ctx.sim.fourGate||counter!==ctx.sim.counterGate;
  const nextSide=sideTiles(ctx),nextExit=exitTiles(ctx);
  if(changed||side!==nextSide||exit!==nextExit){
   exit=nextExit;
   counter=ctx.sim.counterGate;
   sim=ctx.sim;gate=sim.fourGate;side=nextSide;map=atlas(sim,side);battle=!!sim.multiplayer||!sim.story;
   key='';dirty=true;if(changed)full=false;keyItems();
  }
  me=sim.me;
  const hidden=ctx.story?.four&&target?.ent&&(!companions.has(target.ent.id)||target.ent.inactive||!target.ent.alive);
  goal=battle||hidden?null:target;
  const now=performance.now(),viewport=innerWidth+'x'+innerHeight;
  if(root.hidden){root.hidden=false;dirty=true;}
  if(!dirty&&now<frame&&viewport===screenSize)return;
  if(dirty||now>=relayout||viewport!==screenSize){screenSize=viewport;layout(now);}
  if(!folded||full){route(now);paint();}
  dirty=false;frame=now+50;
 }
 let screenSize='';
 function hide(){
  if(!root.hidden){root.hidden=fold.hidden=true;full=false;dirty=true;root.blur();fold.blur();}
 }
 function toggleFold(){
  if(root.hidden||full)return;
  folded=!folded;store.set('mapFolded',folded);
  dirty=true;fold.blur();update(ctx,true,goal);
 }
 function toggle(){
  full=!full;dirty=true;root.blur();update(ctx,true,goal);
 }
 function onKey(e){
  if(root.hidden||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  if(e.code!=='Tab'&&!(full&&e.code==='Escape')&&!(!full&&e.code==='KeyK'))return;
  if(!(folded&&!full?fold:root).getClientRects().length)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat){if(e.code==='KeyK')toggleFold();else toggle();}
 }
 function closeLocked(e){
  if(!full||root.hidden||!document.pointerLockElement)return;
  e.preventDefault();e.stopImmediatePropagation();toggle();
 }
 root.addEventListener('click',toggle);
 fold.addEventListener('click',toggleFold);
 window.addEventListener('keydown',onKey,true);
 window.addEventListener('mousedown',closeLocked,true);
 // UI는 지도보다 나중에 그려진다. 줄바꿈, 회전, 퀘스트 표시 직후 페인트 전에 다시 배치한다.
 const watcher=typeof ResizeObserver==='function'?new ResizeObserver(()=>{
  if(root.hidden||full||!ctx)return;
  layout(performance.now());if(!folded)paint();
 }):null;
 if(watcher)for(const name of ['.quest','.tr','.strip','.notices']){
  const node=document.querySelector('#ui '+name);if(node)watcher.observe(node);
 }
 function dispose(){
  watcher?.disconnect();
  window.removeEventListener('keydown',onKey,true);
  window.removeEventListener('mousedown',closeLocked,true);
  root.remove();fold.remove();styles.remove();
 }
 return {update,hide,dispose,get expanded(){return full;}};
}

