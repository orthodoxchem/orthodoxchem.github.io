// 정수장 방문객용 모형. 실제 정수 설비와 분리된 전시대의 세 단면이다.
// 받이 두 개는 체험장 표식의 도착 번호와 같다. 모형에서 샌 물은 시험 수차 위의 통으로 모인다.
const ink='#0b1c29',steel='#375267',mist='#90b6c9',white='#f3faf8',mint='#85f1c5',amber='#ffce67',
  water='#65d5ff',blue='#1678ad',danger='#ff9481',rust='#be6337';
const num=side=>side>0?6:2;
const turn=d=>d>0?'시계 방향':'반시계 방향';
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const path=(d,c,w=3,fill='none',extra='')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>';
const group=(x,y,angle,content)=>'<g transform="translate('+x+' '+y+') rotate('+angle+')">'+content+'</g>';
const stream=(d,w=7)=>path(d,blue,w+4)+path(d,water,w)+path(d,'#c6f5ff',2,'none','stroke-dasharray="9 12" class="model-run"');
const drop=(x,y,c=water)=>group(x,y,0,path('M0 -7 Q-9 4 0 6 Q9 4 0 -7Z',c,1,c));
const anim='<style>@media(prefers-reduced-motion:no-preference){.model-run{animation:model-drip .7s linear infinite}@keyframes model-drip{to{stroke-dashoffset:-21}}}</style>';
export function modelWheel({svg,line,box,txt,dot,grid,btn},{exhibit,leak,spin,plan,marks}){
 const rain=exhibit==='rain',test=exhibit==='jet',bad=leak===1?1:-1,good=-bad;
 const rim=num(bad),ok=num(good),drive=spin===-1?-1:1;
 const stack=[];
 let q={cover:0,checked:0,feed:0,row:0,wet:false,belt:0,port:0,angle:0,msg:''};
 const inspected=h=>!!(q.checked&(h===1?2:1));
 const hit=()=>q.wet&&q.feed===bad&&q.row;
 const reaches=()=>q.port===2*good;
 const arrow=(x,y,d)=>group(x,y,d, path('M-9 -6 L0 0 L-9 6',amber,4));
 const bag=(x,y)=>group(x,y,0,box(-10,-16,20,16,ink,white,4)+box(-25,-10,50,33,'#fd873c','#ffd087',5)+
  line(-20,5,20,5,rust,2)+dot(-10,3,5,ink)+dot(10,3,5,ink)+line(-8,3,8,3,ink,3)+line(0,1,0,-6,ink,3));
 function wheel(x,y,r,d,angle=0){
   const vanes=dot(0,0,r-8,'#1c3546',mist)+seq(8,i=>group(0,0,i*45,line(0,0,0,-r+5,mist,5)+
     box(-3,-r-1,8,17,i?steel:amber,i?mist:white,2)))+dot(0,0,11,steel,white)+dot(0,0,4,ink);
   const sweep=path('M-27 -22 A35 35 0 0 1 27 -22',amber,4)+arrow(d*27,-22,d>0?51:129);
   return group(x,y,angle,vanes)+(d?group(x,y,0,sweep):'');
 }
 function gutters(){
   let art=box(2,2,416,250,ink,steel,12)+txt(210,26,'견학 모형  ·  빗가림 시험',white,20);
   art+=line(13,71,407,71,steel,6);
   for(const h of [-1,1]){
     const x=210+h*102,covered=q.cover===h,read=inspected(h),broken=bad===h;
     const level=!read||!covered?35:broken?28:0;
     art+=seq(10,j=>{const xx=x-72+16*j,y=36+9*(j%3);return line(xx,y,xx-4,y+9,water,2)+
       (covered?'':line(xx,81+j%3*16,xx-4,91+j%3*16,water,2));});
     art+=line(x-87,107,x+87,107,steel,19)+line(x-87,103,x+87,103,'#7792a4',4)+
        box(x-16,94,32,26,'#516d7f',mist,2)+txt(x,114,num(h),white,20);
     if(covered)art+=box(x-90,62,180,15,'#ad7428',amber,5)+line(x-73,66,x+74,66,'#fff1b2',2)+
       line(x-87,77,x-92,88,amber,3)+line(x+87,77,x+92,88,amber,3);
     art+=box(x-64,147,128,61,'#0c2c40',mist,6);
     if(level)art+=box(x-60,204-level,120,level,blue,water,3);
     if(read&&broken){
       art+=path('M'+(x+27)+' 98 l-5 7 6 4 -7 7',danger,3)+drop(x+21,127)+drop(x+21,144)+drop(x+21,161);
     }else if(!covered||!read)art+=drop(x-35,137)+drop(x+46,154);
     art+=seq(4,i=>line(x-63,158+i*13,x-52,158+i*13,white,2))+
       dot(x+59,116,7,!read?steel:broken?danger:mint,white);
     art+=txt(x,237,num(h)+'번  '+(!read?'미확인':broken?'누수':'빗물뿐'),!read?white:broken?danger:mint,20);
   }
   if(!q.cover)art+=box(164,63,92,14,'#ae762b',amber,4);
   return svg(254,anim+art,'빗가림판 '+(q.cover?num(q.cover)+'번':'가운데')+'. '+
     [-1,1].map(h=>num(h)+'번 '+(!inspected(h)?'미확인':h===bad?'다시 참':'빗물뿐')).join(', '));
 }
 function spinner(){
   const y=128-q.row*53;
   let art=box(2,2,416,250,ink,steel,12)+txt(87,27,'시험 물통',white,20);
   for(const h of [-1,1]){
     const x=88+h*39,on=h===q.feed;
     art+=box(x-31,40,62,49,'#1a3346',on?amber:mist,5)+
       (bad===h?box(x-27,48,54,37,blue,water,3):'')+txt(x,72,num(h)+'번',on?amber:white,20);
     art+=line(x,91,x,105,steel,8)+line(x,105,88,105,steel,8);
     if(on&&h===bad)art+=stream('M'+x+' 91 V105 H88 V126',4);
   }
   art+=box(62,115,53,91,'#314657',mist,6)+line(88,129,88,192,ink,7)+
     txt(179,222,'분사구',mist,17);
   const active=q.feed===bad&&q.wet;
   const channel='M88 128 H152 V'+y+' H188';
   art+=path(channel,steel,18)+path(channel,mist,10)+
     (active?stream('M88 128 H152 V'+y+' H'+(q.row?287:302),7):'');
   for(const r of [1,0,-1])art+=box(172,120-r*53,22,16,q.row===r?amber:steel,q.row===r?white:mist,3);
   if(!active)art+=path('M199 '+y+' H274',mist,2,'none','stroke-dasharray="6 5"');
   if(active&&!q.row)art+=seq(6,i=>drop(270+6*i,140+(i%3)*9));
   const dir=hit();
   art+=wheel(310,128,59,dir,dir*24);
   art+=txt(310,30,dir?turn(dir):'수차 정지',dir?mint:white,20)+
     txt(72,234,q.feed?num(q.feed)+'번 연결':'통 선택',amber,19)+
     txt(310,234,q.row>0?'위쪽 날개':q.row<0?'아래 날개':'가운데 축',amber,19);
   return svg(254,anim+art,'시험 물통 '+rim+'번에 물이 있다. '+(q.feed?num(q.feed)+'번 연결':'연결 전')+
     '. 분사구 '+(q.row>0?'위':q.row<0?'아래':'가운데')+'. '+(dir?turn(dir):'정지'));
 }
 function gearing(){
   // 화면 위가 -y. 시계 방향으로 도는 축은 아래를 향한 물길을 왼쪽으로 옮긴다.
   const cx=299,cy=83,theta=-30*q.port,pt=(r)=>[cx+r*Math.sin(-theta*Math.PI/180),cy+r*Math.cos(theta*Math.PI/180)];
   const dir=drive*q.belt,wet=reaches();
   let art=box(2,2,416,250,ink,steel,12)+txt(84,28,'수차',white,19)+txt(299,28,'우회 물길',white,19)+
     wheel(84,83,42,drive,q.angle)+dot(cx,cy,32,'#1d3746',mist);
   for(const h of [-1,1]){
     const x=cx+h*84,sound=h===good,selected=q.port===h*2,c=sound?mint:danger;
     art+=path('M'+x+' 127 V150 H'+(x+h*6)+' V189',steel,19);
     if(sound){
       art+=line(x,140,x,186,mint,5)+box(x-16,132,32,12,mint,mint,4);
       if(wet)art+=stream('M'+x+' 130 V187',9);
     }else{
       art+=path('M'+(x-10)+' 158 l10 5 11 -8',danger,5)+path('M'+(x-11)+' 129 l22 18 M'+(x+11)+' 129 l-22 18',danger,4);
       if(selected)art+=drop(x+13,179)+drop(x-15,182);
     }
     art+=txt(x,216,num(h)+'번',white,19)+txt(x,240,sound?'정상':'균열',c,19);
   }
   const [endX,endY]=pt(94);
   art+=line(cx,cy,endX,endY,steel,25)+line(cx,cy,endX,endY,mist,16);
   if(q.angle)art+=stream('M'+cx+' '+cy+' L'+endX+' '+endY,7);
   if(q.angle&&!wet&&Math.abs(q.port)<2)art+=drop(endX,endY+14);
   for(const x of [84,cx])art+=dot(x,cy,17,ink,white)+dot(x,cy,6,mist);
   if(q.belt){
     const crossed=q.belt<0,offset=crossed?2.7:0,ya=cy-17,yb=cy+17;
     art+=line(84+offset,ya,cx-offset,crossed?yb:ya,amber,5)+line(84+offset,yb,cx-offset,crossed?ya:yb,ink,9)+line(84+offset,yb,cx-offset,crossed?ya:yb,amber,5);
   }
   art+=txt(190,55,!q.belt?'띠 선택':q.belt>0?'나란히':'엇갈림',amber,18)+
     txt(84,151,turn(drive),white,18)+txt(cx,54,dir?turn(dir):'정지',dir?amber:mist,16);
   art+=box(16,165,137,72,'#173b4e',mist,6)+bag(84,199);
   if(!wet)art+=box(18,167,133,68,'#235675',water,4)+seq(6,i=>line(29+i*20,172,21+i*20,229,water,3));
   else art+=box(18,225,133,10,blue,water,3);
   art+=txt(cx,226,wet?'통과':q.port===2*bad?'누수':'',wet?mint:danger,17);
   return svg(254,anim+art,'수차 '+turn(drive)+'. '+(dir?'우회 축 '+turn(dir):'띠 선택 전')+'. '+rim+'번 균열, '+ok+'번 정상. '+
     (wet?'주황색 가방이 보인다.':q.port?'물길이 '+(q.port>0?'오른쪽':'왼쪽')+'으로 '+Math.abs(q.port)+'칸.':'물길이 아래를 향한다.'));
 }
 function checkRain(i){
   if(i===2||i===0){
     q.cover=i===2?-1:1;
     q.msg=num(q.cover)+'번 위로 빗가림판을 밀었다. '+(inspected(q.cover)?'아까 비웠을 때 어떤 물이 남았지?':'받이를 비우고 물이 다시 차는지 보자.');
   }else if(i===5){
     if(!q.cover){q.msg='두 받이에 빗물이 쏟아진다. 가림판을 어느 한쪽에 먼저 씌우자.';return;}
     if(!inspected(q.cover)){
       q.checked|=q.cover===1?2:1;
       q.msg=bad===q.cover?'리안 “비를 막았는데 다시 차! 저 이음매 밑에 물방울 보여?”':'리안 “여긴 비를 막으니까 바닥이 말랐어.”';
     }else if(q.checked!==3)q.msg='반대편에도 가림판을 씌우고 비워 보자.';
     else if(q.cover!==bad)q.msg='여긴 빗물만 들어왔어. 비를 가려도 다시 찬 쪽이 어디였지?';
     else q.done=true;
   }
 }
 function jet(i){
   if(i===5){
     if(hit()){q.done=true;return;}
     q.wet=true;
     q.msg=!q.feed?'어느 통에서 시험용 물을 받을지 먼저 고르자.':q.feed!==bad?'물줄기가 안 나와. 비를 가렸을 때 다시 찬 통을 보자.':
       !q.row?'가운데 축에 부딪혀 물이 튀었다. 리안 “축에서 떨어진 날개를 밀어 봐.”':
       '리안 “'+turn(q.row)+'으로 돌았어! 분사구는 그대로 두자.”';
     return;
   }
   q.wet=false;
   if(i===2||i===0)q.feed=i===2?-1:1;
   if(i===1||i===3)q.row=Math.max(-1,Math.min(1,q.row+(i===3?1:-1)));
   q.msg='왼쪽에서 오른쪽으로 쏜다. '+(q.row?'위아래로 바꿔 보면 회전 방향도 바뀔까?':'물줄기가 축을 바로 향한다.');
 }
 function belt(i){
   if(i===5){
     if(reaches()){q.done=true;return;}
     if(!q.belt){q.msg='수차와 물길의 축이 떨어져 있다. 두 축을 돌릴 띠부터 골라 보자.';return;}
     const delta=-drive*q.belt;
     const next=Math.max(-2,Math.min(2,q.port+delta));
     if(next!==q.port)q.angle+=30*drive;
     q.port=next;
     q.msg=reaches()?'물줄기가 돌아갔다! 민서 “유리 너머로 주황색이 보여. 가까이 보자.”':
       q.port===2*bad?'금이 간 관에서 또 샌다! 리안 “띠를 바꾸면 저쪽 축이 거꾸로 돌아.”':
       '우회 물길이 '+(delta<0?'왼쪽':'오른쪽')+'으로 한 칸 돌아갔다. '+(delta===good?'방향이 맞아.':'균열 쪽으로 가고 있어.');
   }else if(i===0||i===2){
     q.belt=i===2?1:-1;
     q.msg=q.belt===1?'나란히 걸었다. 시험 물을 쏘면 두 축이 같은 방향으로 돈다.':'엇갈려 걸었다. 시험 물을 쏘면 두 축이 반대 방향으로 돈다.';
   }
 }
 const choose=(i,label,on)=>btn(i,label,on?'fl-on':'');
 return {
   title:rain?'모형 누수계':test?'시험 수차':'우회 물길',size:6,
   path:rain?[bad<0?0:2,5,bad<0?2:0,5,5]:test?[bad<0?2:0,3,5,5]:[drive===bad?2:0,5,5,5],
   get goal(){return rain?q.checked===3?'빗물이 없어도 다시 찬 받이를 골라 보자.':'받이 한쪽씩 비를 가리고 비워 보자.':
     test?hit()?'회전 방향을 기억하고 시험을 멈추자.':'물이 고인 통을 골라 수차의 날개를 돌리자.':
       reaches()?'물이 걷힌 창 너머를 보자.':'모형의 물길을 정상인 '+ok+'번 관으로 돌리자.';},
   get hint(){return rain?'A와 D로 가림판을 옮겨. 각 받이에서 E로 비워 보고, 둘 다 시험하면 다시 찬 쪽에서 E를 눌러.':
     test?rim+'번 통을 고르고 W나 S로 위나 아래 날개를 겨눠. E로 시험하면 위는 시계 방향, 아래는 반대로 돌아.':
       '아래를 향한 물길은 시계 방향이면 왼쪽으로 가. '+(drive===bad?'나란히':'엇갈려')+' 걸고 E로 한 칸씩 돌려 '+ok+'번에 맞춰.';},
   get feedback(){return q.msg||(rain?(plan?'리안 “도면엔 두 관이 있어. 빗물까지 섞여서 어느 쪽이 샌 건지 모르겠어.”':'리안 “아까 네가 발판 잡아 줬잖아. 어느 쪽이 다시 차는지 이번엔 내가 볼게.”'):
       test?(marks?'민서 “표식이 닿은 받이야. 여기 모인 물로 시험해 보자.”':'리안 “현황판에서 다시 찬 통에 물이 모였어.”'):'리안 “수차는 '+turn(drive)+'이었어. 어느 띠로 연결할까?”');},
   get receipt(){return rain?{fact:'modelLeak',leak:bad,memory:'비를 가려도 '+rim+'번 받이에만 물이 찼다.'}:
     test?{spin:q.row}:{fact:'modelWheel',leak:bad,spin:drive,belt:q.belt,memory:'리안이 수차가 도는 쪽을 알려 줬다. 띠를 '+(q.belt===1?'나란히':'엇갈리게')+' 걸자 창 너머 주황색 가방이 보였다.'};},
   get done(){return !!q.done;},
   act(i){
     if(i===4){q=stack.pop()||q;return;}
     if(!rain&&!test&&reaches()&&i!==5)return false;
     if(!test&&(i===1||i===3))return false;
     stack.push({...q});if(stack.length>80)stack.shift();
     (rain?checkRain:test?jet:belt)(i);
   },
   view(){
     const command=rain?q.checked===3?'누수 표시':'비우기':test?hit()?'시험 끝':'물 쏘기':reaches()?'창 보기':'한 칸 돌리기';
     const last=[btn(4,'되돌리기'),btn(5,command+' E','fl-on')];
     const controls=test?grid(3,[choose(2,'A 2번',q.feed<0),choose(3,'W 올리기',q.row>0),choose(0,'6번 D',q.feed>0),last[0],choose(1,'S 내리기',q.row<0),last[1]]):
       grid(2,[choose(2,rain?'A 2번 덮기':'A 나란히',(rain?q.cover:-q.belt)<0),choose(0,rain?'6번 덮기 D':'엇갈려 D',(rain?q.cover:-q.belt)>0),...last]);
     return (rain?gutters():test?spinner():gearing())+(!rain&&!test&&reaches()?grid(2,last):controls);
   }
 };
}

// 현장에서 다시 돌아보면 같은 쪽의 누수등, 날개와 두 띠, 물이 걷힌 낮은 창이 보인다.
export function modelStand({T,batch,keep},pin,map){
 const blue=0x50c6e9,steel=0x526b7a,caseColor=0x172e43,white=0xd9ebe8,
   yellow=0xf5c35e,mint=0x7dffe4,bad=map.leak===1?1:-1;
 const add=(name,draw)=>{
   const g=new T.Group(),p=batch(g);g.name=name;
   draw(p);keep(p.finish());pin.model.add(g);return g;
 };
 add('견학 전시대',p=>{
   p.box(0,.33,-.035,.82,.6,.245,caseColor);
   p.box(0,.63,.005,.89,.05,.29,steel);
   for(const d of [-1,1])p.box(d*.306,.05,0,.09,.10,.37,steel);
 });
 if(!map.site){
   add('두 받이',p=>{
     for(const d of [-1,1]){
       const x=d*.22;
       p.tube(x,.722,.008,.286,.139,.286,steel);
       p.tube(x,.79,.008,.25,.014,.25,blue);
       p.box(x,.85,-.09,.045,.446,.045,steel);
       p.rod(x,.96,-.09,x,.96,.015,.072,white);
       for(let i=0;i<(d<0?1:2);i++)p.light(x-.034*i,.498,.1,.019,.07,.016,white);
     }
   });
   const roof=add('받이 빗가림판',p=>p.box(0,1.088,0,.356,.036,.277,yellow));
   const leak=add('모형의 누수 표시등',p=>{
     p.rod(0,.958,.015,0,.79,.015,.033,blue,'lit');
     p.light(0,.326,.124,.12,.09,.021,0xff5c51);
     p.light(-bad*.154,.326,.124,.205,.026,.022,yellow);
   });
   return (s,done)=>{roof.position.x=done?bad*.22:0;leak.position.x=bad*.22;leak.visible=done;};
 }
 const test=pin.c==='B',axle=test?.127:-.207;
 const rotor=add(test?'물순환 시험 수차':'우회 수차',p=>{
   for(let j=0;j<8;j++){
     const a=j*Math.PI/4,x=Math.sin(a),y=Math.cos(a);
     p.rod(0,0,0,x*.183,y*.183,0,.022,white);
     p.box(x*.172,y*.172,0,.087,.04,.093,j?steel:yellow,-a);
   }
   p.tube(0,0,0,.09,.116,.09,steel,0,0,Math.PI/2);
 });
 rotor.position.set(axle,.887,0);
 if(test){
   const jet=add('시험 분사구',p=>{
     p.box(-.318,0,0,.13,.082,.11,yellow);
     p.rod(-.25,0,0,.055,0,0,.028,blue,'lit');
   });
   add('분사구 눈금',p=>p.box(-.368,.887,-.087,.054,.418,.05,white));
   return (s,done)=>{jet.position.y=.887+(s.jet||0)*.15;rotor.rotation.z=done?-(s.jet||0)*.4:0;};
 }
 add('우회 축',p=>{
   p.tube(.207,.887,0,.126,.13,.126,steel,0,0,Math.PI/2);
   for(const d of [-1,1])p.box(d*.243,.361,.137,.06,.314,.047,d===bad?0xf47868:mint);
 });
 const rubber=cross=>add(cross?'엇갈린 띠':'나란한 띠',p=>{
   for(const d of [-1,1])p.rod(axle,.887+d*.047,.069+d*.008,.207,.887+(cross?-d:d)*.047,.069+d*.008,.021,yellow);
 });
 const open=rubber(false),cross=rubber(true);
 const fall=add('창을 가린 물줄기',p=>{
   for(let i=-3;i<=3;i++)p.rod(.054*i,.555,.173,.058*i,.126,.176,.049,i%2?blue:0x3487bb);
 });
 const bag=add('낮은 창의 주황 가방',p=>{
   p.box(0,.306,.134,.277,.223,.071,0xf98539);
   p.box(0,.406,.133,.14,.089,.037,yellow);
   p.light(0,.323,.173,.136,.024,.016,white);
   for(const d of [-1,1])p.box(.064*d,.33,.178,.044,.041,.012,caseColor);
 });
 return (s,done)=>{
   const dir=s.evidence?.belt;
   cross.visible=!!done&&dir===-1;open.visible=!!done&&dir===1;
   fall.visible=!done;bag.visible=!!done;
   rotor.rotation.z=done?-(s.jet||0)*Math.PI/3:0;
 };
}
