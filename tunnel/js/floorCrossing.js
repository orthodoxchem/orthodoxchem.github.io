// 최종 송신 후의 구조 통로. 세로 발판이 밀려나면 건너기 전 두 사람이 앞뒤를 받친다.
// 이전 판에서 이미 도착한 플레이어에게는 없는 수레 역할을 소급 지정하지 않는다.
const route=Array.from({length:13},(_,i)=>i<=4?[i+1,1]:[5,i-3]);
const here=(s,p)=>s.x===p[0]&&s.z===p[1];
const targets=q=>q.front?[4,5,10,12]:[1,3,9,12];
const indexAt=s=>route.findIndex(p=>here(s,p));
function cast(q,s){
  const k=indexAt(s),actors=[];
  const front=q.front,order=[22,13,1];
  // 길을 살피러 돌아서도 이미 고정한 발판을 풀거나 동료를 물속으로 밀지 않는다.
  for(let i=0;i<3;i++){
    const id=order[i],index=Math.min(12,Math.max(0,(k<0?0:k)+(front?-1:1)*(i+1)));
    let [x,z]=route[index],angle=index<4?Math.PI/2:0;
    if(k<0||index===0||index===12){
      [x,z]=index===12?[[4.38,9],[6.18,9],[5.56,9]][i]:[[1.18,1.78],[1.88,2.15],[1.08,2.79]][i];
      angle=Math.atan2(s.x-x,s.z-z);
    }
    if(!front&&q.stage<2&&k>=3&&k<=5){
      // 리안은 들린 발판 바로 앞, 민서와 도윤은 모퉁이에서 줄을 잡는다.
      [x,z]=[[4.58,.87],[5.14,1.3],[5.02,2.02]][i];
      angle=i===2?0:Math.PI/2;
    }
    if(q.stage===3){
      [x,z]=({13:[5.62,9],1:[4.17,9.06],22:[4.67,8.56]})[id];angle=id===13?1.56:0;
    }
    if(k<0){
      // 우회하는 동안 동료는 줄을 놓지 않고 발판 위에 남는다.
      [x,z]=q.stage===3?[[5,7],[5,8],[5,9]][i]:[[2,1],[3,1],[4,1]][i];
      angle=Math.atan2(s.x-x,s.z-z);
    }
    actors.push({id,x,z,angle,work:q.stage===1&&id===22?'balance':q.stage===3&&id===13?'wave':''});
  }
  actors.push({id:10,x:q.stage===3?6.29:6.89,z:9,angle:-1.57,work:'wave'});
  return actors;
}
function view(q,map,s){
  const point=route[targets(q)[q.stage]],actors=cast(q,s);
  const front=q.front,near=here(s,point),meter=front?'겨울 선두 · 리안 맨 뒤':'리안 선두 · 겨울 맨 뒤';
  const step=[
    front?['꺾이는 곳에서 발판 살피기','아래쪽 끝 잡기','리안 “수레 밀 때처럼 네가 앞이야. 모퉁이에 발판 하나가 튀어 올라!”']:
      ['뒤에서 안내줄 잡기','줄 잡고 멈춰 세우기','리안 “내가 앞에 설게. 겨울아, 뒤쪽 줄 잡아 줘! 발판이 뜬다!”'],
    front?['한 걸음 나가서 홈에 걸기','발판 눌러 끼우기','도윤 “이쪽 끝은 내가 밟았어. 네 쪽을 눌러 봐!”']:
      ['모퉁이 앞에서 줄 당기기','줄 당겨 고정하기','리안 “내가 앞쪽을 누를게. 너는 뒤에서 당겨 줘!”'],
    front?['노란 우산을 향해 걷기','은결이에게 손 흔들기','민서 “저기 노란 우산! 은결아! 나 여기 있어!”']:
      ['친구들 뒤를 따라 건너기','민서에게 우산 가리키기','도윤 “뒤에 다 왔지? 겨울아, 앞에 저 우산 좀 봐.”'],
    ['중앙 홀에서 합류하기','친구들과 합류','은결 “민서야, 진짜 너 맞아? 다들 이쪽으로 와!”']
  ][q.stage];
  const marker=[front?'모퉁이':'안내줄',front?'발판 홈':'고정 줄','노란 우산','중앙 홀'][q.stage];
  return {point,actors,meter,marker,blocked:q.stage<2?[[5,3]]:[],title:step[0],prompt:step[1],hint:step[2],near};
}
export const floorCrossing={
  key:'14-6',focus:'>',label:'중앙 홀',extra:0,
  enabled:(s,history)=>['front','rear'].includes(history['14-5']?.fact),
  start(map,s,history){return {front:history['14-5'].fact==='front',stage:0,done:false};},
  view,
  act(q,map,s){
    if(q.done||!here(s,route[targets(q)[q.stage]]))return {done:false,msg:'발판 끝을 확인하자.'};
    if(q.stage===3){q.done=true;return {done:true,msg:'우린 다 같이 문 앞에 섰다.'};}
    q.stage++;
    return {done:false,msg:q.stage===2?'철컥. 양쪽 끝이 홈에 걸렸다. 건너가자.':view(q,map,s).hint};
  },
  // 벌어진 판에 걸음이 빠지지 않게 한다. 돌아서거나 물자를 찾으러 가는 동작은 막지 않는다.
  guard(q,s,x,z){
    if(!q.front&&q.stage<2&&z===1&&x===(q.stage?5:3)&&s.x<x)
      return q.stage?'리안이 앞쪽을 누르고 있어. 여기서 줄을 당기자.':'잠깐, 뒤쪽 안내줄부터 잡아 줘!';
    if(q.stage<2&&x===5&&z===3)return '발판이 들렸어. 모퉁이에서 먼저 고정하자.';
    if(!q.stage&&q.front&&x===5&&z===2)return '모퉁이에서 먼저 발판 끝을 잡자.';
    return '';
  },
  hide(x,z,map,s){
    const q=(s.floor||s.solvedFloor)?.q;
    return x===5&&z===3&&q?.stage<2;
  },
  draw(b,at,map,s,q){
    const amber=0xffc035,dark=0x172f43,lit=q.stage>=2?0x5af4ba:amber;
    if(q.stage<2){
      const r=q.stage===0?.35:.16;
      for(let i=-2;i<=2;i++)b.box(5,.29+(i+2)*.194*Math.sin(r),3+i*.194,.92,.09,.184,i%2?0xd39256:0xe3ab6a,0,0,-r);
    }
    // 양쪽 난간줄과 휘어져 있던 결합부. 누르면 색과 모양이 같이 달라진다.
    for(const side of [-1,1]){
      const x=5+side*.43;
      for(let z=2;z<=5;z++){
        b.rod(x,.21,z,x,.57,z,.042,dark);
        b.light(x,.57,z,.081,.083,.075,lit);
        if(z>2)b.rod(x,.57,z-1,x,.57,z,.032,0xf3ce8e);
      }
      b.box(x,.36,3.51,.12,q.stage<2?.32:.09,.14,lit);
    }
    for(let i=1;i<=3;i++){
      b.rod(i,.59,.57,i+1,.59,.57,.036,amber);
      b.rod(i,.19,.57,i,.61,.57,.049,dark);
    }
    const x=q.stage===3?6.29:6.89;
    b.rod(x-.13,.58,8.93,x-.13,1.52,8.93,.029,dark);
    b.cone(x-.13,1.55,8.93,1.07,.31,1.07,amber);
    b.tube(x-.13,1.405,8.93,1.057,.065,1.057,0xffdc58);
  }
};
