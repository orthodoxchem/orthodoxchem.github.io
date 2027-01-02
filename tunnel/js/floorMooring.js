// 7-1. 로봇은 부두의 레일 위에 있다. 계류줄은 건드리지 않고 렌즈로 매듭을 끝까지 따라간다.
const white=0xfff0d0,steel=0x43637a,black=0x162b40,red=0xce3b37,blue=0x1b4864;
const round=0xffbc33,square=0x57e9dc;
const at=(s,p)=>s.x===p[0]&&s.z===p[1];
const end=[15,11],other=[12,11];
const mark=x=>x===13?'네모':'동그라미';
const cleat=(q,two)=>two===q.flip?13:14;
const offset=(q,two)=>13.5+(cleat(q,two)===13?1.04:-1.04);
const bow=two=>two?16.04:14.95;
function start(map,s,facts){
  const log=facts?.['6-6']?.fact;
  return {stage:0,flip:log==='pierTwo',pier:log==='pierOne'?1:log==='pierTwo'?2:0,rejected:false,done:false};
}
function point(q,s){
  if(q.stage===1)return other;
  if(q.stage===2){
    if(q.rejected)return [cleat(q,true),11];
    // 어느 쪽이든 직접 골라 볼 수 있다. 지도에는 가까운 쪽부터 표시한다.
    return [s.x<=13?13:14,11];
  }
  return end;
}
function view(q,map,s){
  const p=point(q,s),here=at(s,p);
  const common={point:p,face:2,balance:here||q.stage===2&&s.z===11&&(s.x===13||s.x===14)};
  if(!q.stage)return {...common,marker:'전망대 난간',title:'화물 옆에서 두 배 찍기',meter:'첫 번째 시점',
    hint:here?'민서 “창문이 올라가! 저것도 1호야?”':q.pier?'어제 기록을 찾은 '+q.pier+'부두 쪽에서 보자. 출항을 취소한 2호는 어느 배일까?':'민서가 찾은 난간에서 로봇을 올리자.',
    prompt:'난간에서 촬영'};
  if(q.stage===1)return {...common,marker:'반대편 레일',title:'난간 반대편에서 줄 끝 확인하기',meter:'두 번째 시점',
    hint:here?'민서 “밧줄이 겹쳐도 이어진 건 아냐. 창 밑에 묶인 줄을 봐.”':'난간을 따라 서쪽으로 세 칸. 로봇도 같이 옮겨 보자.',
    prompt:'교차한 줄 촬영'};
  const otherPost=s.x===13?'동쪽 동그라미':'서쪽 네모';
  const step=s.mode==='over'?(s.x===13?'D':'A'):s.dir===2?(s.x===13?'A 후 W':'D 후 W'):'옆 칸';
  if(q.stage===2)return {...common,marker:mark(p[0])+' 말뚝',title:'창 밑으로 이어진 밧줄 고르기',
    meter:common.balance?mark(s.x)+' · '+otherPost+' '+step:'네모와 동그라미',
    hint:q.rejected?'앞쪽 1호에 묶인 줄이었다. 다른 쪽 말뚝으로 가자.':
      here?'흰 띠 사이를 따라가 봐. 열린 창 아래에 묶인 줄이면 여기서 찍자.':'다른 쪽은 옆 칸이야. 두 말뚝 중 창 아래까지 이어진 줄을 고르자.',
    prompt:mark(p[0])+' 줄 따라 찍기'};
  return {...common,marker:'로봇 회수대',title:'열린 창을 확대해 보기',meter:'안쪽 배 · 2호',
    hint:here?'민서 “이상해. 창이 열려도 아무도 안 보여.”':'동쪽 레일 끝으로 돌아가자. 저 배에 누가 있을까?',
    prompt:'로봇 회수하기'};
}
function act(q,map,s){
  if(q.done||s.lost||s.done||s.focus!=='A'||!at(s,point(q,s)))return null;
  if(!q.stage){q.stage++;return {done:false,msg:'앞은 1호다. 뒤에 겹쳐 보이는 창도 1호일까?'};}
  if(q.stage===1){q.stage++;return {done:false,msg:'민서 “왼쪽, 오른쪽 다 찍었어. 창 바로 밑에 줄이 하나 있네.”'};}
  if(q.stage===2){
    if(s.x!==cleat(q,true)){
      q.rejected=true;
      return {done:false,msg:'붉게 표시한 줄은 앞쪽 1호에 묶여 있다. 창은 그 뒤에 있다.'};
    }
    q.stage++;
    return {done:false,msg:'두 줄은 서로 비껴간다. 창이 달린 안쪽 배는 2호다!'};
  }
  q.done=true;
  const memory=mark(cleat(q,true))+' 말뚝의 줄은 앞쪽 1호를 지나 안쪽 동백 2호에 묶여 있었다. 그 창문이 열렸다.';
  return {done:true,msg:'민서가 두 사진을 나란히 놓았다. “창문이 열린 건 동백 2호야. 출항을 취소한 배.”',
    evidence:{fact:'innerWindow',text:'창문 안쪽은 어두워서 보이지 않았다.',memory}};
}
function hide(x,z){return z===12&&x>=11&&x<=16;}
function post(b,x){
  const tint=x===13?square:round;
  b.tube(x,.418,12.29,.153,.421,.153,black);
  b.tube(x,.591,12.29,.264,.064,.264,steel);
  b.tube(x,.491,12.29,.194,.11,.194,tint);
  if(x===13)b.light(x,.654,12.29,.228,.071,.228,tint);
  else b.tube(x,.654,12.29,.25,.074,.25,tint);
}
function ship(b,q,two){
  const x=offset(q,two),z=bow(two);
  const {box,light,rod}=b;
  // 두 배 모두 같은 붉은 도장이다. 숫자와 창의 모양을 따로 읽는다.
  box(x,.155,z+.97,1.87,.59,2.18,red);
  box(x,.475,z+.99,1.91,.071,2.20,white);
  box(x,.543,z+.99,1.96,.065,2.23,black);
  box(x,.627,z+.99,1.89,.105,2.17,red);
  box(x,.693,z+.99,1.93,.049,2.20,white);
  box(x,1.138,z+1.059,1.726,.868,1.66,white);
  box(x,1.591,z+.996,1.817,.106,1.883,red);
  box(x,1.665,z+1.037,1.65,.055,1.721,white);
  box(x,1.809,z+1.26,1.142,.274,1.17,white);
  for(const j of [-1,0,1])box(x+j*.342,1.805,z+.667,.291,.176,.03,blue);
  box(x,1.986,z+1.267,1.263,.071,1.269,steel);
  rod(x,2,z+1.27,x,2.49,z+1.27,.044,black);
  light(x,2.46,z+1.27,.1,.082,.093,round);
  for(const j of [-1,1]){
    box(x+j*.827,1.768,z+1.692,.11,.249,.29,black);
    box(x+j*.850,1.154,z+.822,.067,.35,.896,blue);
    for(let k=0;k<6;k++)box(x+j*.857,.863,z+.499+k*.224,.041,.305,.041,steel);
    box(x+j*.857,1.011,z+1.062,.059,.042,1.194,steel);
    b.part('hoop',x+j*.716,.491,z-.128,.218,.218,.438,black);
  }
  if(two){
    box(x,1.143,z+.212,.904,.794,.056,steel);
    box(x,1.145,z+.173,.768,.646,.037,black);
    for(const j of [-1,1])box(x+j*.634,1.113,z+.195,.213,.595,.074,blue);
  }else{
    for(let j=-2;j<=2;j++)box(x+j*.319,1.196,z+.194,.256,.336,.052,blue);
    light(x,1.501,z+.171,1.409,.033,.042,steel);
  }
  const front=z-.131;
  box(x,.266,front,.506,.351,.041,blue);
  if(two){
    for(const dy of [-.105,0,.105])light(x,.266+dy,front-.028,.187,.035,.027,white);
    for(const j of [-1,1])light(x-j*.076,.266+j*.053,front-.028,.036,.117,.027,white);
  }else{
    light(x,.265,front-.028,.041,.245,.027,white);
    light(x+.04,.342,front-.028,.12,.041,.027,white,.62);
  }
  const knot=x+(x<13.5?.335:-.335);
  box(knot,.72,z-.077,.251,.06,.199,steel);
  b.tube(knot,.776,z-.085,.113,.13,.11,black);
  box(knot,.841,z-.085,.232,.049,.122,black);
}
// 두 줄이 투영에서 한 번 겹치지만 계류점부터 고리까지 높이가 다르다.
function cable(q,two,t){
  const x=cleat(q,two),X=offset(q,two),endX=X+(X<13.5?.335:-.335);
  return [x+(endX-x)*t,.49+.292*t-(two?.091:.35)*Math.sin(t*Math.PI),12.31+(bow(two)-12.40)*t];
}
function draw(b,ground,map,s,q){
  for(let x=11;x<=16;x++){
    b.box(x,.188,12,.997,.077,.995,steel);
    for(let i=0;i<5;i++)b.box(x-.39+i*.196,.229,12,.186,.022,.966,i%2?0x91654b:0xa57958);
    b.box(x,.302,11.52,1,.119,.037,white);
    for(const z of [11.753,12.009])b.box(x,.278,z,1,.082,.046,steel);
    if(x===12||x===15){
      b.box(x,.309,11.87,.362,.089,.406,round);
      b.box(x,.29,12.366,.622,.13,.017,white);
    }
  }
  for(const x of [13,14])post(b,x);
  for(const two of [false,true]){
    ship(b,q,two);
    const marked=two?q.stage===3||q.done:q.rejected&&q.stage===2;
    for(let j=0;j<42;j++){
      const from=cable(q,two,j/42),to=cable(q,two,(j+1)/42);
      const band=j%7===2||j%7===3;
      const c=marked?(two?0x6bffde:0xff845c):band?white:0xb48754;
      b.rod(...from,...to,marked?.078:band?.063:.061,c,marked||band?'lit':'solid');
    }
  }
}
function build(b,part){
  part('mooring-window',w=>{
    w.box(0,0,0,.756,.66,.047,blue);
    for(const i of [-1,1]){
      w.box(i*.367,0,-.031,.036,.657,.039,white);
      w.box(0,i*.317,-.031,.768,.039,.041,white);
    }
    w.light(0,-.23,-.049,.206,.061,.052,0xdc8e56);
  });
  part('mooring-robot',r=>{
    r.box(0,.122,0,.341,.154,.328,round);
    for(const i of [-1,1])for(const j of [-1,1])r.tube(i*.101,.051,j*.161,.106,.069,.105,black,0,0,Math.PI/2);
    r.tube(0,.291,0,.056,.276,.056,steel);
    r.box(0,.427,0,.267,.174,.183,white);
    r.box(0,.426,.101,.162,.111,.051,black);
    r.light(0,.427,.136,.069,.054,.022,square);
  });
  part('mooring-ring',r=>r.part('hoop',0,0,0,.442,.442,.55,white,0,0,-Math.PI/2,'lit'));
}
const smooth=x=>Math.min(1,Math.max(0,x))**2*(3-2*Math.min(1,Math.max(0,x)));
function animate(group,q,map,s,time,dt,playing){
  group.visible=!!q;if(!q)return;
  const state=group.userData,robot=group.getObjectByName('mooring-robot');
  const x=q.done?15:Math.max(12,Math.min(15,s.x));
  const settled=s.z===11&&s.x>=12;
  const u=state.x??15;
  state.x=q.done?15:settled?u+(x-u)*(1-Math.exp(-dt*9)):u;
  robot.position.set(state.x,.324,11.866);
  const window=group.getObjectByName('mooring-window');
  state.clock=(state.clock??.34)+(playing?dt:0);
  const t=state.clock%2.86,opening=smooth((t-.368)/.741)-smooth((t-1.54)/.776);
  window.position.set(offset(q,true),1.147+.394*opening,bow(true)+.101);
  const ring=group.getObjectByName('mooring-ring');
  ring.visible=!q.done&&q.stage===2&&settled&&(x===13||x===14);
  ring.position.set(x,.671,12.29);
  if(s.focus!=='A'||!settled||q.done)return;
  return {actors:[{id:13,x:11.27,z:11.09,angle:Math.atan2(x-11.27,.91)}]};
}
function detail(cam,group,s,ratio){
  const q=s.floor?.q;
  if(!q||s.focus!=='A'||s.detour||!s.floor.balance||s.lookAway&&(s.mode==='over'||s.dir!==2))return false;
  const shot=q.stage;
  const eye=shot===0?[15,1.25,12.104]:shot===1?[12,2.43,11.78]:
    shot===2?[13.5,4.91,10.155]:[offset(q,true)+.356,1.42,13.47];
  const center=shot===2?[13.5,.658,14.309]:shot===3?[offset(q,true),1.141,16.15]:[13.5,1.02,15.64];
  const frame=shot===2?5.56:shot===3?2.2:5.48;
  const dist=Math.hypot(...eye.map((v,i)=>v-center[i]));
  cam.aspect=ratio;
  cam.fov=2*Math.atan(Math.max(shot===2?.546:shot===3?.408:.442,frame/(2*dist*ratio)))*180/Math.PI;
  cam.position.set(...eye);cam.lookAt(...center);return true;
}
export const floorMooring={key:'7-1',focus:'A',label:'전망대 로봇',extra:15,start,view,act,hide,draw,build,animate,detail};
