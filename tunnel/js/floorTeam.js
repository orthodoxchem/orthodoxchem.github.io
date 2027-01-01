// 14일 송신실 입구. F에서 고정한 발판 옆으로 수레를 굴려 문을 비운다.
// 수레가 가는 두 칸은 원래 벽의 홈이다. 걸을 수 있는 칸과 B 표시는 유지한다.
const answer='민서가 수레 뒤 손잡이를 두 번 쳤다. 민서 “겨울아, 준비됐으면 수레를 한 번 쳐 줘!”';
const choose='리안 “북쪽 앞손잡이를 당길래, 남쪽 뒷손잡이를 밀래? 난 반대쪽 잡을게.”';
const pull='리안 “난 뒤를 밀게. 북쪽으로 한 칸 당겨서 홈에 걸어 줘.”';
const push='리안 “내가 앞에서 당길게. 북쪽으로 한 칸 밀고 뒤에서 잡아 줘.”';
const front='front',rear='rear';
const side=role=>role===front?-1:1;

// 먼저 손잡이를 고른 뒤 E로 확정한다. 앞뒤를 살펴보는 동안에는 결정되지 않는다.
function target(q,map,s){
  const [x,z]=map.marks.B;
  if(!q.step)return [x,z];
  if(q.step===1)return [x,s.z>z?z+1:z-1];
  return [x,z+side(q.role)-1];
}
function touching(q,map,s){
  const [x,z]=target(q,map,s);
  return x===s.x&&z===s.z;
}
function docked(q,map,s){
  return q.done||(q.step===2&&touching(q,map,s));
}
function handle(a,z,d,floor,locked){
  return [a-.21,floor+(locked&&d<0?.45:.68),z-d*.2];
}
const facing=d=>Math.atan2(-.21,-d*.2);

// 겨울이 실제로 손잡이를 잡는 두 칸에서만 손을 뻗게 한다.
function grip(q,map,s){
  if(!q?.role||q.done)return null;
  const [x,z]=map.marks.B,d=side(q.role),cz=z-Number(docked(q,map,s));
  if(s.x!==x||s.z!==cz+d)return null;
  const bar=i=>{
    const row=cz+i;
    const y=((s.level||map.level)?.[row*map.w+x]??.5)-.5;
    return handle(x,row,i,y*.32,false);
  };
  return {hero:bar(d),partner:bar(-d),front:d<0};
}

export const floorTeam={
  key:'14-5',focus:'B',label:'짐수레',extra:8,
  start(){return {step:0,role:null,done:false};},
  grip,
  view(q,map,s){
    const point=target(q,map,s),actors=[];
    const [a,b]=map.marks.B;
    if(!q.step){
      actors.push({id:13,x:a+.09,z:b+.91,angle:-1.17,work:'cover',
        target:handle(a,b+1,1,((map.level[(b+1)*map.w+a]??.5)-.5)*.32,false)});
      actors.push({id:1,x:a,z:b-1.12,angle:0});
    }else if(q.step===1){
      actors.push({id:1,x:a+.64,z:b-.16,angle:-1.57});
    }
    if(q.step)actors.push({id:13,x:a+.72,z:b+.38,angle:-1.97});
    actors.push({id:22,x:a+1.63,z:b+.1,angle:-1.57});
    if(!q.step)return {point,actors,title:'민서의 두드림에 답하기',hint:answer,
      meter:'톡　톡　…',prompt:'한 번 두드리기'};
    if(q.step===1){
      const leading=point[1]<map.marks.B[1];
      return {point,actors,title:'리안과 앞뒤 정하기',hint:choose,meter:'북쪽 앞 · 남쪽 뒤',
        prompt:leading?'앞에서 당기기':'뒤에서 밀기'};
    }
    const leading=q.role===front,near=docked(q,map,s);
    const [x,z]=map.marks.B,d=-side(q.role);
    if(grip(q,map,s))actors.push({id:1,x,z:z-Number(near)+d,angle:facing(d)});
    return {point,actors,title:near?'수레 멈추기':'수레와 북쪽으로 한 걸음',
      hint:near?(leading?'민서 “앞바퀴가 홈 위야. 손잡이를 내려!”':'민서 “지금이야. 뒷손잡이의 브레이크를 잡아!”'):(leading?pull:push),
      meter:near?'정지선 도착':leading?'겨울 앞 · 리안 뒤':'리안 앞 · 겨울 뒤',
      prompt:leading?'손잡이 내리기':'브레이크 잡기'};
  },
  act(q,map,s){
    if(q.done||s.lost||s.done||s.focus!=='B'||!touching(q,map,s))return {done:false,msg:''};
    if(q.step===0){
      q.step=1;
      return {done:false,msg:'톡. '+choose};
    }
    if(q.step===1){
      q.role=s.z<map.marks.B[1]?front:rear;
      q.step=2;
      return {done:false,msg:q.role===front?pull:push};
    }
    q.done=true;
    const leading=q.role===front;
    const text=leading?'내가 손잡이를 내리자 앞바퀴가 홈에 걸렸다. 리안 “나갈 때도 네가 앞에 서. 뒤는 내가 볼게.”':
      '내가 브레이크를 잡자 수레가 멎었다. 리안 “내가 먼저 갈게. 너까지 오는 거 다 보고 갈 거야.”';
    const memory=leading?'겨울이 앞에서 당기고 리안이 뒤에서 밀었다.':'리안이 앞에서 당기고 겨울이 뒤에서 수레를 멈췄다.';
    return {done:true,msg:text,evidence:{fact:q.role,memory,text}};
  },
  hide(x,z,map){
    const [a,b]=map.marks.B;
    return x===a-1&&(z===b||z===b-1);
  },
  draw(b,at,map,s,q){
    const [a,row]=map.marks.B,x=a-1,y=at(x,row),{box,rod,tube,light}=b;
    const dark=0x1b3443,steel=0x738997,white=0xffefd4,red=0xb93a34;
    const amber=0xffb836,mint=0x5bf6cd,brown=0x935034;
    const arrived=docked(q,map,s),travel=arrived?1:0;
    const cx=x+.29,cz=row-travel;
    // 벽 안쪽의 짐수레 전용 홈과 끝막이. 발판과 레일을 분리한다.
    box(x,y+.034,row-.5,.994,.068,1.985,steel);
    box(x-.336,y+.227,row-.5,.317,.453,1.986,dark);
    for(let j=0;j<7;j++)box(x-.336,y+.461,row+.318-.273*j,.295,.021,.154,j%2?amber:dark);
    for(const d of [-1,1]){
      const rail=cx+d*.222;
      box(rail,y+.072,row-.5,.117,.042,1.94,dark);
      box(rail,y+.093,row-.5,.045,.022,1.94,white);
      box(rail,y+.16,row-1.411,.165,.136,.105,red);
      for(const end of [-1,1]){
        const z=cz+end*.235,h=y+.196;
        tube(rail,h,z,.186,.092,.186,dark,Math.PI/2);
        tube(rail+d*.05,h,z,.113,.023,.113,amber,Math.PI/2);
        const angle=-travel/.093;
        rod(rail+d*.063,h,z,rail+d*.063,h+.05*Math.cos(angle),z+.05*Math.sin(angle),.021,red);
      }
    }
    // 짐 위에 묶인 두 개의 끈과 북쪽으로 움직이는 차체.
    box(cx,y+.314,cz,.544,.076,.733,red);
    box(cx,y+.503,cz,.457,.302,.55,brown);
    box(cx,y+.669,cz,.474,.034,.562,0xe1a758);
    for(const d of [-1,1])box(cx+d*.142,y+.521,cz,.047,.344,.568,white);
    // 민서의 두 번과 겨울의 답. 색과 관계없이 세 번째 등이 채워진다.
    for(let i=0;i<3;i++){
      const lit=i<2||q.step>0;
      (lit?light:box)(cx,y+.699,cz+(i-1)*.145,.139,.028,.093,lit?(i<2?amber:mint):dark);
    }
    // 앞은 고리, 뒤는 가로 브레이크. 진행 방향으로 한 칸 걸어가면 함께 굴러간다.
    for(const d of [-1,1]){
      const held=q.role&&side(q.role)===d;
      const ink=q.done?mint:held||q.step===1?amber:steel;
      const pos=cz+d;
      const [ax,h,z]=handle(a,pos,d,at(a,pos),q.done);
      rod(cx,y+.33,cz+d*.323,ax-.155,h,z,.054,steel);
      rod(ax-.155,h,z,ax+.155,h,z,.075,ink,ink===steel?'solid':'lit');
      if(d<0){
        for(const k of [-.155,.155])rod(ax+k,h,z,ax+k,h,z+.09,.041,dark);
        rod(ax-.155,h,z+.09,ax+.155,h,z+.09,.046,ink);
      }else{
        rod(ax-.128,h-.065,z,ax+.128,h-(q.done?.036:.108),z,.042,red);
      }
      const tag=q.done?mint:held?white:ink;
      // 화살표와 제동선은 손잡이를 고르기 전에도 두 곳을 함께 표시한다.
      if(!q.done&&q.step>0){
        const base=at(a,pos)+.031;
        if(d<0){
          for(const sign of [-1,1])rod(a+sign*.143,base,pos+.091,a,base,pos-.096,.049,tag,'lit');
        }else{
          for(const sign of [-1,1])rod(a-.138,base,pos+sign*.067,a+.138,base,pos+sign*.067,.045,tag,'lit');
        }
      }
    }
    if(arrived){
      box(x+.22,y+.112,row,.47,.035,.394,dark);
      for(const d of [-1,1])light(x+.222,y+.139,row+d*.087,.337,.022,.05,q.done?mint:amber);
    }
  }
};
