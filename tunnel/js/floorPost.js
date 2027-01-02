// 발전기와 기록실 사이의 널판. 한쪽을 도윤이 붙들어야 반대쪽 고정핀이 제 구멍에 들어간다.
const gold=0xfdb549,green=0x64f7cc,metal=0x345671;
const poses=[
  ['도윤과 널판 수평 맞추기','도윤','손잡이 넘기기','도윤 “내가 이쪽 떨림을 잡을게. 손잡이 좀 건네줄래?”','널판이 흔들린다'],
  ['도윤이 잡은 동안 반대편 핀 밀기','남쪽 고정핀','고정핀 밀기','겨울 “이번엔 내가 네 쪽을 볼게. 도윤아, 나 한 걸음만 물러날게.”','한쪽을 도윤이 잡았다'],
  ['도윤 곁에 돌아와 걸쇠 닫기','손잡이 걸쇠','걸쇠 닫기','도윤 “핀 들어갔어. 네가 이걸 잠그면 나도 손 놓을게.”','핀이 구멍 안에 들었다']
];
function view(q,map,s){
  const [x,z]=map.marks.F,[title,marker,prompt,hint,meter]=poses[q.stage];
  const actors=[{id:22,x:x+.26,z:z-.48,angle:-.24,work:q.stage?'team':'',target:[x+.16,.78,z-.16]}];
  return {point:[x,z+(q.stage===1?1:0)],title,marker,prompt,hint,meter,actors};
}
function grip(q,map,s){
  const [x,z]=map.marks.F,j=q.stage===1;
  if(s.x!==x||s.z!==z+(j?1:0))return;
  return {hero:[x-.15,j?.68:.78,j?z+.76:z-.16],motion:'team'};
}
function draw(b,at,map,s,q){
  const [x,z]=map.marks.F;
  const {box,rod,light}=b;
  box(x,-.17,z+.403,.796,.48,1.57,metal);
  for(let j=0;j<7;j++){
    const Z=z-.17+j*.211,y=.127+(q.stage?0:(j-3)*.024);
    box(x,y,Z,.825,.067,.199,0xaf7f50);
    for(const d of [-1,1])box(x+.35*d,y+.041,Z,.056,.017,.06,metal);
  }
  const Y=q.stage?.78:.70;
  for(const d of [-1,1])rod(x+d*.282,.154,z-.16,x+d*.282,Y,z-.16,.053,metal);
  rod(x-.306,Y,z-.16,x+.306,Y,z-.16,.074,q.done?green:gold);
  light(x+(q.done?0:-.263),Y,z-.16,.162,.115,.104,q.done?green:gold);
  for(const d of [-1,1])box(x+d*.302,.389,z+.76,.114,.492,.14,metal);
  const shift=q.stage>=2?0:-.182;
  rod(x-.332+shift,.625,z+.76,x+.332+shift,.625,z+.76,.069,q.stage>=2?green:gold);
  light(x-.127+shift,.653,z+.76,.155,.117,.112,q.stage>=2?green:gold);
}
function frame(cam,map,s,ratio){
  const [x,z]=map.marks.F;
  if(!s.floor||s.floor.focus!==s.focus||s.x!==x||s.z!==s.floor.point[1]||s.dir!==(s.entry??s.dir))return;
  cam.position.set(x,1.47,z+Math.max(1.79,1.29/ratio));
  cam.lookAt(x,.61,z+.19);
}
export const floorPost={key:'1-4',focus:'F',label:'도윤',extra:4,start:()=>({stage:0}),view,grip,draw,frame,
  hide:(x,z,map)=>x===map.marks.F[0]&&[map.marks.F[1],map.marks.F[1]+1].includes(z),
  height:(x,z,map)=>x===map.marks.F[0]&&[map.marks.F[1],map.marks.F[1]+1].includes(z)?.16:undefined,
  act(q){
    if(q.done)return {done:true,msg:'걸쇠가 닫혀 있다.'};
    q.stage++;
    if(q.stage===1)return {done:false,msg:'도윤이 손잡이를 쥐자 떨림이 멎었다. 남쪽 핀이 보인다.'};
    if(q.stage===2)return {done:false,msg:'딸깍. 도윤에게 돌아가 손잡이 걸쇠까지 닫자.'};
    q.done=true;
    return {done:true,msg:'겨울 “잠갔어. 이제 놔도 돼.”\n도윤이 손을 펴고 먼저 건넜다. “민서야! 화면에 있는 애, 너랑 같이 사진 찍던 애 아냐?”'};
  }
};
