// 3일 6현장. A 바로 북쪽 두 벽을 운반교 레일로 쓰고 남쪽 복도에서 손잡이를 민다.
// 지도의 A와 충돌 칸은 그대로 둔다. 두 바퀴가 끝에 닿을 때만 북쪽 통로를 연다.
import {replace} from './fieldRoute.js';

const hints=[
  '도윤 “발판은 내가 잡았어. 서쪽 손잡이부터 한 칸씩 밀자.”',
  '민서 “한쪽만 밀면 비스듬해져. 바로 옆 동쪽 손잡이 좀 밀어 줘.”',
  '도윤 “둘 다 반쯤 왔어! 서쪽 바퀴를 끝까지 보내 줘.”',
  '민서 “동쪽만 한 번 더! 바닥에 깔린 그림 보여?”',
  '철컥. 바퀴가 멈추자 광장으로 가는 북쪽 통로가 열렸다.'
];
const point=(map,i)=>[map.marks.A[0]+(Math.min(i,3)%2),map.marks.A[1]];
const wheels=i=>[Math.ceil(i/2),Math.floor(i/2)];

export const floorCart={
  key:'3-6',focus:'A',label:'운반교',extra:4,
  start(){return {step:0,done:false};},
  view(q,map){
    const i=q.step,[west,east]=wheels(i),side=i%2?'동쪽':'서쪽';
    return {point:point(map,i),title:i===4?'시장 약도 확인하기':'양쪽 손잡이를 번갈아 밀기',
      hint:hints[i],meter:'서 '+west+'/2 · 동 '+east+'/2',prompt:i===4?'약도 보기':side+' 밀기'};
  },
  act(q,map,s){
    const i=q.step,[x,z]=point(map,i);
    if(i>=4)return {msg:hints[4],done:false};
    if(s.x!==x||s.z!==z||s.lost||s.done||s.focus!=='A')return {msg:hints[i],done:false};
    q.step++;
    if(q.step===4){
      q.done=true;
      const [a,b]=map.marks.A,u=a+2,v=b-3;
      if(s.tiles[v]?.[u]==='#'){
        replace(s,u,v,'.');
        s.repairs[u+','+v]='trace';
        s.trail={x:u,z:v};
      }
    }
    return {msg:hints[q.step],done:q.done};
  },
  hide(x,z,map){
    const [a,b]=map.marks.A;
    return z===b-1&&(x===a||x===a+1);
  },
  draw(b,at,map,s,q){
    const [a,row]=map.marks.A,z=row-1,x=a+.5;
    const y=Math.max(at(a,z),at(a+1,z))+.012;
    const i=q?.step||0,done=i===4,progress=wheels(i);
    const {box,rod,light,tube}=b;
    const gauge=1.24;
    const dark=0x1b3042,steel=0x49677d,metal=0xc0d2d9,cream=0xffeed0;
    const gold=0xffb732,teal=0x65f5cf,red=0xc94136;
    // 승강대에 놓인 두 줄 레일, 고정된 끝막이, 진행 표시등.
    box(x,y+.033,z,1.96,.066,.986,steel);
    for(const d of [-1,1]){
      box(x+d*.936,y+.1,z,.073,.11,.96,dark);
      for(let j=0;j<5;j++)box(x+d*.936,y+.162,z-.38+j*.19,.074,.018,.111,j%2?dark:gold);
    }
    for(const side of [0,1]){
      const u=a+side,rail=x+(side-.5)*gauge,k=progress[side],v=z+.24-k*.24;
      const active=!done&&s.focus==='A'&&i%2===side;
      const color=active?gold:k===2?teal:metal;
      box(rail,y+.078,z,.138,.049,.946,metal);
      box(rail,y+.106,z,.061,.025,.94,dark);
      box(rail,y+.146,z-.42,.26,.134,.106,red);
      for(let j=1;j<=2;j++){
        const fn=k>=j?light:box;
        fn(u+(side ? .344 : -.344),y+.092,z+.39-j*.167,.127,.05,.104,k>=j?teal:dark);
      }
      // 궤도를 따라 0.24칸 움직일 때마다 이동 거리와 반지름에 맞춰 바퀴를 돌린다.
      tube(rail,y+.215,v,.2,.147,.2,dark,Math.PI/2);
      for(const d of [-1,1]){
        tube(rail+d*.075,y+.215,v,.112,.024,.112,gold,Math.PI/2);
        const theta=-k*.24/.1;
        rod(rail+d*.09,y+.215,v,rail+d*.09,y+.215+.048*Math.cos(theta),v+.048*Math.sin(theta),.023,dark);
      }
      // 손잡이 막대는 같은 자리에 있고 미끄럼봉만 짐칸을 따라 뻗는다.
      for(const sign of [-1,1]){
        const bx=u+sign*.213;
        rod(bx,y+.311,v+.11,bx,y+.374,z+.416,.055,metal);
        rod(bx,y+.374,z+.416,bx,y+.658,z+.446,.055,dark);
      }
      rod(u-.239,y+.658,z+.446,u+.239,y+.658,z+.446,.085,color,active?'lit':'solid');
      // 위에서 볼 때 동쪽에는 두 줄, 서쪽에는 한 줄로 표시해 색을 구분하지 않아도 된다.
      for(let j=0;j<=side;j++){
        const mark=u+.1*(j-side/2);
        rod(mark-.016,y+.658,z+.446,mark+.016,y+.658,z+.446,.093,dark);
      }
      if(active){
        for(const d of [-1,1])rod(u+d*.109,y+.762,z+.419,u,y+.826,z+.31,.043,cream,'lit');
      }
    }
    // 두 대차 사이를 잇는 차체가 한쪽을 먼저 밀면 그쪽으로 돌아간다.
    const angle=Math.atan((progress[1]-progress[0])*.24/gauge);
    const cz=z+.24-i*.12;
    const load=(offset,h,depth,width,height,length,color)=>{
      const co=Math.cos(angle),si=Math.sin(angle);
      box(x+co*offset+si*depth,y+h,cz-si*offset+co*depth,width,height,length,color,0,angle);
    };
    load(0,.312,0,1.69,.116,.395,dark);
    load(0,.389,0,1.64,.06,.406,red);
    for(const d of [-1,1]){
      load(d*.467,.534,0,.636,.263,.365,d>0?0xc07e3d:0x995536);
      load(d*.467,.679,0,.66,.04,.392,0xf3b66b);
      for(const t of [-1,1])load(d*.467+t*.208,.55,0,.048,.314,.401,cream);
      load(d*.467,.54,.19,.201,.089,.019,cream);
    }
    if(i===3){
      // 서쪽 바퀴가 먼저 밀려나면 종이 한 귀퉁이만 보인다.
      box(x-.218,y+.14,z+.31,.262,.035,.189,cream);
      rod(x-.282,y+.164,z+.342,x-.157,y+.164,z+.24,.043,0xc5492e);
    }else if(done){
      // 서로 다른 두 노선이 하나의 광장에서 만나는 약도.
      box(x,y+.14,z+.223,.704,.035,.39,cream);
      for(const d of [-1,1]){
        const tint=d<0?0xc5492e:0x2462a3;
        rod(x+d*.282,y+.164,z+.342,x+d*.177,y+.164,z+.196,.043,tint);
        rod(x+d*.177,y+.164,z+.196,x,y+.164,z+.139,.043,tint);
      }
      tube(x,y+.17,z+.139,.115,.032,.115,dark);
      tube(x,y+.19,z+.139,.063,.021,.063,gold);
    }
  }
};
