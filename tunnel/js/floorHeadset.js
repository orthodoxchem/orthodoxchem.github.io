// 10-5. 민서와 줄을 붙들었으면 도윤이 파도를 베껴 북쪽에서 기다린다.
// 의자를 내줬으면 민서 옆에 남은 도윤을 동쪽 청취석으로 부른다. 이전 저장도 동쪽 자리다.
import {sit} from './floorTag.js';
const clamp=n=>Math.max(0,Math.min(2,n));
const atPoint=(s,[x,z])=>s.x===x&&s.z===z;
function start(map,s,prior){
  return {stage:0,done:false,north:prior?.['10-4']?.fact==='tagHeld'};
}
function stations(map,q){
  const [x,z]=map.marks.A;
  return [[x,z],[x,z-2],q.north?[x,z-4]:[x+2,z-2],[x,z]];
}
function chair(map,q){
  const [u,v]=stations(map,q)[2],side=q.north?1:-1;
  const seat=u+.344*side,top=.394;
  return {u,v,side,seat,top,tip:[u+.171*side,.775,v-.178]};
}
const length=(q,s,x,j)=>clamp(q.north?j-s.z:s.x-x);
function view(q,map,s){
  const [x,z]=map.marks.A,point=stations(map,q)[q.stage],near=atPoint(s,point);
  const {seat,side,v,top,tip}=chair(map,q);
  const along=length(q,s,x,z-2);
  const actor={id:22,x:x+.515,z:z-.015,angle:Math.PI};
  if(q.stage===1)Object.assign(actor,{work:'cover',target:[x+.24,.94,z-.32]});
  if(q.north||q.stage===2)Object.assign(actor,{x:seat,z:v-.383,angle:-.132*side,work:'sit',
    target:{top,tip:(q.north||near)?[tip[0],tip[1]-.034,tip[2]-.036]:null}});
  if(q.stage===3){
    const left=!q.north&&s.x>x;
    Object.assign(actor,{x:s.x+(left?-.51:.51),z:s.z-.04,angle:near?Math.PI:left?1.56:-1.56,work:'listen'});
  }
  const actors=[actor];
  if(q.done)return {point,actors,title:'함께 들은 204번',meter:'둘이 듣는 중',prompt:'다시 듣기',hint:'도윤이 이어폰 한쪽을 꼭 쥐고 있다.'};
  if(!q.stage)return {point,actors,title:'녹음 목록에 전원 넣기',meter:'접점 열림',prompt:'접점 띄워 붙이기',
    hint:q.north?'도윤 “수첩에 그린 파도랑 똑같아. 겨울아, 거기서 목록 켜 줘.”':
      near?'겨울 “접점을 띄워서 붙여 볼게. 도윤아, 204번에 불 들어오나 봐 줘.”':'겨울 “도윤아, 나랑 같이 204번을 찾아보자. 목록에 불부터 켜고.”'};
  if(q.stage===1)return {point,actors,title:'복도 방송 끊기',meter:'스피커 켜짐',prompt:'이어폰 잭 꽂기',
    hint:near?'잭을 꽂으면 안쪽 스위치가 벌어져. 복도 스피커에 가던 신호가 이어폰으로 바뀐다.':
      q.north?'도윤 “다른 가족 목소리가 복도로 새잖아! 이쪽으로 와. 중간에 꽂는 데 있어.”':
        '도윤 “잠깐, 다른 가족 목소리까지 복도에 다 들려! 저쪽에 이어폰 있어.”'};
  if(q.stage===2)return {point,actors,marker:q.north?'북쪽 의자':'동쪽 의자',face:0,
    title:q.north?'북쪽 자리에서 한쪽 받기':'동쪽 자리에서 한쪽 건네기',
    meter:(q.north?'북쪽':'동쪽')+' · 이어폰 선 '+along+'/2칸',
    prompt:q.north?'도윤에게 이어폰 받기':'도윤에게 이어폰 건네기',
    hint:q.north?(near?'도윤 “혼자 듣지 말고 이쪽 껴. 둘이 듣자.”':
      '도윤이 북쪽 의자에서 한쪽을 내민다. 단자에서 북쪽으로 두 칸이다.'):
      near?'도윤 “난 여기 있어도 돼? 그날 내가 문을 잠갔는데도?”':
        '도윤이 동쪽 의자에 혼자 앉았다. 전환 단자에서 오른쪽으로 선을 풀며 가자.'};
  return {point,actors,title:'둘이서 204번 듣기',meter:'이어폰 한쪽씩',prompt:'파도표로 204번 재생',
    hint:near?'겨울 “한쪽 잘 들려? 파도 그려진 거, 이거다.”':'도윤이 선을 같이 감아 준다. 나란히 목록 앞으로 돌아가자.'};
}
function act(q,map,s){
  if(q.done)return {done:true,msg:'두 사람이 204번을 들었다.'};
  const v=view(q,map,s);
  if(s.lost||s.focus!=='A'||!atPoint(s,v.point))return {done:false,msg:v.hint};
  if(!q.stage){q.stage=1;return {done:false,msg:q.north?
    '목록이 켜지자 복도에 낯선 목소리가 울렸다. 도윤이 의자에서 이어폰 선을 들어 보였다.':
    '불이 켜지자 복도에서 낯선 목소리가 새어 나왔다. 도윤이 스피커를 막았다.'};}
  if(q.stage===1){q.stage=2;return {done:false,msg:q.north?
    '딸깍. 복도가 조용해졌다. 도윤 “여기, 파도 그려 둔 자리야.”':
    '딸깍. 스피커가 조용해졌다. 도윤은 손을 떼고 동쪽 의자에 앉았다.'};}
  if(q.stage===2){q.stage=3;return {done:false,msg:q.north?
    '도윤이 내 손에 한쪽을 쥐여 줬다. 겨울 “같이 들어 줘서 고마워.”':
    '겨울 “네 이름도 불렀을지 모르잖아.” 도윤이 조심스럽게 한쪽을 받았다.'};}
  q.done=true;
  return {done:true,msg:'복도는 조용했다. 이어폰을 낀 둘만 동시에 고개를 들었다.'};
}
function hide(x,z,map,s,q){
  return stations(map,q).some(([u,v])=>u===x&&v===z);
}
function grip(q,map,s){
  if(q.stage===2&&atPoint(s,stations(map,q)[2]))return {motion:'cover',hero:chair(map,q).tip};
}
function frame(cam,map,s,ratio){
  if(s.floor?.q.stage!==2||!atPoint(s,s.floor.point)||s.dir!==0)return;
  const {u,v,side}=chair(map,s.floor.q);
  cam.position.set(u-.185*side,1.154,v+(ratio<.85?.97:.708));
  cam.fov=Math.max(84,cam.fov);
  cam.lookAt(u+.12*side,.669,v-.192);
}

const ink=0x172e41,steel=0x4e7084,cream=0xffefc5,amber=0xffbb48,green=0x6dffc9,blue=0x63cdff;
function draw(b,at,map,s,q){
  if(!q)return;
  const {box,light,tube,rod}=b;
  const [x,z]=map.marks.A,Y=at(x,z),j=z-2;
  const power=q.stage>0,privateLine=q.stage>=2,playing=q.done;
  const cable=privateLine?green:amber;
  // 204번 안내기. 일곱 조각 숫자 옆에 앞 현장에서 본 파도를 붙인다.
  const back=z-.423;
  for(const sign of [-1,1])box(x+sign*.345,(Y+.56)/2,back,.075,.56-Y,.10,steel);
  box(x,.695,back,.94,.32,.18,ink);
  box(x,.545,back+.055,1,.064,.28,steel);
  const digit=[[0,1,2,3,4],[0,1,3,4,5,6],[1,2,5,6]];
  const segments=[[0,.098],[.052,.051],[0,0],[-.052,-.051],[0,-.098],[-.052,.051],[.052,-.051]];
  digit.forEach((a,i)=>a.forEach(n=>{
    const [dx,dy]=segments[n];
    light(x-.335+i*.155+dx,.706+dy,back+.097,dx?.023:.10,dx?.083:.021,.021,power?cream:steel);
  }));
  for(let i=0;i<4;i++)rod(x+.109+i*.07,.72+(i%2?.032:-.032),back+.10,
    x+.179+i*.07,.72+(i%2?-.032:.032),back+.10,.025,power?blue:steel,'lit');
  // 1번 접점이 올라가고 잭을 끝까지 밀면, 작은 판스프링이 스피커에서 떨어진다.
  const lamp=power?green:amber;
  for(const a of [-.29,-.05])box(x+a,.931,back,.055,.123,.071,amber);
  rod(x-.29,.943,back,x-.05,power?.943:1.069,back,.041,lamp,'lit');
  box(x+.24,.947,back,.346,.23,.157,steel);
  tube(x+.24,.94,z-.333,.192,.026,.192,ink,0,0,Math.PI/2);
  tube(x+.24,.94,z-.316,.086,.015,.086,power&&!privateLine?amber:steel,0,0,Math.PI/2,'lit');
  for(let i=-2;i<=2;i++)light(x+.24+i*.052,.608,back+.10,.028,playing?[.062,.091,.041,.082,.056][i+2]:.016,.02,playing?green:steel);
  // 벽을 따라 두 선을 깐다. 한 줄은 전원선, 다른 한 줄은 복도 스피커 선이다.
  for(let i=0;i<2;i++){
    const p=x-.414+i*.075;
    rod(p,.215,z-.43,p,.215,j-.27,.04,ink);
    rod(p,.237,z-.43,p,.237,j-.27,.022,i?lamp:power&&!privateLine?amber:steel,'lit');
  }
  const rack=j-.34;
  box(x,.401,rack,.855,.428,.235,ink);
  box(x,.573,rack+.126,.78,.052,.054,steel);
  for(const a of [-.228,.23])tube(x+a,.464,rack+.131,.10,.039,.10,amber,0,0,Math.PI/2);
  rod(x-.228,.464,rack+.166,x+.23,privateLine?.566:.464,rack+.166,.036,privateLine?steel:amber);
  const port=x+.09;
  tube(port,.314,rack+.132,.124,.049,.124,cream,0,0,Math.PI/2);
  tube(port,.314,rack+.164,.078,.045,.078,ink,0,0,Math.PI/2);
  const plug=rack+(privateLine?.236:.414);
  tube(port,.314,plug-.112,.035,.161,.035,amber,0,0,Math.PI/2);
  tube(port,.314,plug,.083,.164,.083,cable,0,0,Math.PI/2);
  // 단자에 꽂은 뒤, 선은 실제 청취석까지 이어진다. 북쪽에선 도윤이 한쪽을 먼저 내민다.
  const {u,v,seat,side,top,tip}=chair(map,q);
  const end=q.stage===2?length(q,s,x,j):0;
  const p=[x+.253,.244,rack+.053],to=q.north?[x+.253,.244,v-.22]:[u-.26,.244,rack+.053];
  rod(port,.314,plug+.08,...p,.025,cream);
  rod(...p,...to,.052,steel);
  const reach=q.north||q.stage===3?2:end;
  const tail=p.map((n,i)=>n+(to[i]-n)*reach*.5);tail[1]=.273;
  if(reach&&privateLine)rod(p[0],.273,p[2],...tail,.029,green,'lit');
  // 나란한 두 의자. 손이 닿는 쪽에만 작은 파도 표식을 단다.
  for(const x0 of [seat,u-.205*side]){
    box(x0,top-.041,v-.293,.413,.082,.332,steel);
    box(x0,top+.14,v-.484,.413,.334,.056,0x985034);
    for(const d of [-1,1])box(x0+d*.151,top*.5,v-.201,.045,top,.049,ink);
  }
  if(q.north){
    box(u-.213,.437,v-.294,.236,.035,.167,cream);
    for(let i=0;i<4;i++)rod(u-.31+i*.053,.46,v-.293+(i%2?.022:-.022),
      u-.257+i*.053,.46,v-.293+(i%2?-.022:.022),.016,blue);
  }
  if(q.stage<3){
    for(const ear of [-1,1]){
      const up=q.north||q.stage===2&&end===2;
      const [a,h,c]=up?(ear===side?tip:[seat,top+.145,v-.237]):
        [tail[0]+ear*.089,.471,tail[2]+.123];
      rod(...tail,a,h,c,.022,cream);
      tube(a,h,c,.096,.068,.096,cream,0,0,Math.PI/2);
      tube(a,h,c+.045,.051,.022,.051,ear>0?amber:blue,0,0,Math.PI/2,'lit');
    }
  }
}
export const floorHeadset={key:'10-5',focus:'A',label:'204 청취석',extra:12,start,view,act,hide,draw,sit,grip,frame};
