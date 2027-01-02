// 꽃시장의 마지막 두 장치. 옆에서 본 받침과 위에서 본 투광 거울.
// 받침대 양쪽 끝에는 기계적 제한이 있다. 거울은 수평에서만 잠긴다.
const ink='#0a1d2b',steel='#6992a5',gold='#ffd679',mint='#84f5ca',paper='#fff2d9',red='#ff9a87',water='#28648a';
const path=(d,c,w=2,fill='none')=>'<path d="'+d+'" stroke="'+c+'" fill="'+fill+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
const kDir=i=>i===0?1:i===2?-1:0;
const side=d=>d>0?'오른쪽':'왼쪽';
function device(start){
  const stack=[start];
  return {state:()=>stack.at(-1),next(delta){stack.push({...stack.at(-1),...delta});},
    back(){if(stack.length>1)stack.pop();return '바로 전 자리로 돌아왔다.';}};
}
export function lampBeam({svg,line,box,txt,dot,grid,btn},map){
  const weight=map?3:2;
  const {state,next,back}=device({arm:1,high:false});
  const torque=s=>s.high?0:weight*s.arm;
  const goal=s=>torque(s)===6?'양끝이 맞았다. 도윤에게 걸어 달라고 하자.':s.high?'띄운 추를 옮겨 내려놓자.':'거울과 추의 무게로 받침을 수평으로 맞추자.';
  const say=t=>{work.feedback=t;};
  const work={title:'물에 잠긴 거울',size:6,done:false,
    path:[3,...Array(6/weight-1).fill(0),1,5],
    feedback:'도윤 “왼쪽 끝에 거울이 달려 있어. 오른쪽 추를 어디에 놓아야 들릴까?”',
    get goal(){return goal(state());},
    get hint(){
      const s=state();
      if(torque(s)===6)return '이제 수평이야. E로 받침을 고정하자.';
      return '거울은 3kg이 두 칸 떨어져 있어. '+weight+'kg 추는 '+(weight===2?'세':'두')+' 칸이면 돼. '+
        (!s.high?'W로 추부터 띄워.':s.arm*weight===6?'지금 S로 놓아 봐.':s.arm*weight<6?'D로 오른쪽이야.':'A로 한 칸 돌아가자.');
    },
    act(i){
      const s=state();
      if(i===4)return say(back());
      if(i===3&&!s.high){next({high:true});return say('추를 띄우니 받침을 누르던 힘이 사라졌다. 끝으로 갈수록 거울을 더 세게 들어 올릴 수 있다.');}
      if(i===5){
        if(s.high)return say('추가 떠 있으면 받침을 누르지 못해. S로 내려놓자.');
        if(torque(s)!==6)return say('두 끝이 모두 홈에 맞아야 해. '+(torque(s)<6?'오른쪽 추가 더 멀어져야 해.':'추를 중심 쪽으로 옮겨 봐.'));
        this.done=true;return say('도윤이 양쪽을 걸었다. 거울에 빛이 들어온다.');
      }
      if(!s.high)return say('추가 홈에 걸려 있다. 겨울이 띄운 다음 옮길 수 있어.');
      if(i===1){
        next({high:false});
        return say(torque(state())===6?'리안 “됐다! 두 끝 높이가 같아. 도윤아, 걸어 줘!”':
          torque(state())<6?'거울이 여전히 물에 잠긴다. 추를 한 칸 더 멀리 옮기자.':'이번엔 거울이 너무 높아. 추를 중심으로 당기자.');
      }
      const arm=s.arm+kDir(i);
      if(arm<1||arm>4)return say('여기가 마지막 홈이다. S로 내려놓아 보자.');
      next({arm});say('중심에서 '+arm+'칸. 내려놓으면 '+weight+' × '+arm+'이 된다.');
    },
    view(){
      const s=state(),m=torque(s),dy=Math.max(-14,Math.min(15,(6-m)*6)),x=202+45*s.arm;
      const y=i=>158-i*dy;
      let p=txt(210,23,'옆에서 본 받침  /  한 칸씩 같은 간격',paper,17);
      p+=path('M169 227L202 159L235 227Z',steel,2,'#264252');
      p+=line(21,158,395,158,'#536b7d',2,'stroke-dasharray="5 7"');
      for(const n of [-1,1])p+=box(202+185*n-7,150,14,16,ink,m===6?mint:gold,3);
      p+=line(22,y(-4),382,y(4),steel,10);
      for(let i=-4;i<=4;i++)p+=dot(202+i*45,y(i),i?5:10,i===s.arm||i===-2?gold:ink,paper);
      const base=y(-2);
      p+=line(112,base,112,base-22,paper,4)+box(69,base-54,86,36,'#74bde1',paper,5)
        +line(81,base-25,100,base-44,paper,4)+line(99,base-24,118,base-43,paper,3)
        +txt(111,base-63,'거울 3kg',paper,17);
      const h=s.high?67:y(s.arm)-25;
      if(s.high)p+=line(x,h+15,x,y(s.arm)-8,mint,2,'stroke-dasharray="5 5"');
      p+=box(x-25,h-16,50,32,s.high?mint:gold,ink,6)+txt(x,h+6,weight+'kg',ink,17);
      p+='<g opacity=".66">'+box(8,165,403,65,water,'none',1)+'</g>'+line(9,165,410,165,'#79dcff',2);
      p+=txt(210,215,s.high?'추를 띄우는 중':m===6?'양끝이 홈에 맞았다':m<6?'거울 쪽이 내려갔다':'추 쪽이 내려갔다',paper,17);
      p+=txt(104,254,'3 × 2 = 6',gold,20)+txt(210,254,m<6?'&gt;':m>6?'&lt;':'=',mint,20)
        +txt(314,254,s.high?'떠 있음 · 0':weight+' × '+s.arm+' = '+m,m===6?mint:gold,20);
      p+=txt(210,282,'같은 추도 중심에서 멀수록 더 세게 돌린다',paper,16);
      const controls=s.high?[btn(2,'A 왼쪽'),btn(0,'D 오른쪽'),btn(1,'S 내려놓기','fl-on')]:
        [btn(3,'W 추 띄우기'),btn(5,'E 받침 고정',m===6?'fl-on':'')];
      return svg(294,p,'왼쪽 거울 3kg 두 칸. 오른쪽 추 '+weight+'kg '+s.arm+'칸. '+goal(s))+grid(2,[...controls,btn(4,'되돌리기')]);
    }
  };
  return work;
}

// 광선은 왼쪽에서 들어온다. 거울이 5도 돌아갈 때 반사광은 10도 돌아간다.
// 가운데 차광망은 곁에서 묶음을 올려야 걷힌다. 나머지 두 지붕도 조사할 수 있다.
export function roofLight({svg,line,box,dot,txt,grid,btn},map){
  const pulley=map?1:-1,button=map?0:2;
  const {state,next,back}=device({turn:0,saw:false,lift:false,read:0,inside:false,bag:1});
  const match=map?0:3;
  const say=t=>{work.feedback=t;};
  const label=s=>!s.lift&&Math.abs(s.turn)<=3?'처진 차광망':!s.turn?'가운데 지붕':Math.abs(s.turn)===4?side(s.turn)+' 지붕' :Math.abs(s.turn)===1?'가운데 유리':'지붕 사이';
  const goal=s=>s.inside?'민서의 표찰을 물병에 대서 끊긴 선을 잇자.':s.lift?'가운데 온실에 빛을 보내자.':s.saw?'꽃이 그려진 줄을 비추고 올리자.':'불빛을 가로막는 검은 띠를 살펴보자.';
  // 마주 보는 두 곡선의 끊긴 높이와 기울기가 맞는 표찰은 하나다.
  function shelter(s){
    const dark='#10293c',blue='#69caff',x=i=>60+100*i;
    let p=box(6,6,408,285,dark,steel,10)+box(11,11,398,87,'#184657',ink);
    for(let i=0;i<9;i++)p+=line(i*50+19,13,i*50+19,96,'#447080',3);
    for(let i=0;i<20;i++)p+=line((i*93)%370+24,18+i*7%57,(i*93)%370+21,27+i*7%57,'#6895a4',1.5);
    p+=box(105,32,198,38,ink,blue)+txt(204,57,'가운데 온실 · 대기실',paper,17);
    p+=dot(79,51,20,blue,ink)+dot(79,51,10,'#e3ffff',blue);
    p+=path('M319 60Q350 12 389 60L371 54L357 60L337 54Z',gold,2,'#e6b340')+path('M354 36V89',gold,3);
    p+=box(10,98,400,146,'#654837',ink);
    for(let i=0;i<4;i++){
      const u=x(i),active=i===s.bag;
      p+=box(u-43,113,83,115,active?'#b28653':'#976943',active?gold:'#bc915d',9);
      for(let j=0;j<3;j++)p+=line(u-32+j*6,121,u-2+j*5,121,'#e8ba76',2);
      p+=box(u-31,130,21,16,mint,ink)+box(u-39,143,38,72,'#91cbde',ink,7);
      p+=box(u-41,159,41,42,paper,'none',0);
      p+=path(i===match?'M'+(u-36)+' 181q9 -17 18 -4t18 0':
        i===(match+1)%4?'M'+(u-35)+' 170h35':i===(match+2)%4?'M'+(u-34)+' 191l10 -9 12 11 12 -9':'M'+(u-33)+' 190q18 -12 33 0','#11609b',3);
      if(i===match)p+=path('M'+(u+18)+' 124q-8 12 0 12t0 -12','#9be6ff',2,'#4ea7c9');
      if(active){
        p+=box(u,159,43,42,'#fff0b4',gold,1)+dot(u+36,165,2,ink);
        p+=path('M'+u+' 177q9 -13 18 0t18 0','#11609b',3);
        p+=txt(u+17,150,'표찰',paper,16);
      }
    }
    p+=txt(210,274,s.bag===match?'선이 한 번에 이어졌다':'물병의 파란 선과 표찰 높이를 비교하자',s.bag===match?mint:paper,17);
    const desc=['왼쪽 끝','왼쪽 안','오른쪽 안','오른쪽 끝'][s.bag]+(s.bag===match?'의 선이 표찰과 이어졌다.':'의 선이 이어지지 않는다.');
    return svg(298,p,'대기실의 물과 식량 네 묶음. '+desc)+grid(2,[btn(2,'A 왼쪽'),btn(0,'D 오른쪽'),btn(5,'E 맞대 보기','fl-on'),btn(4,'되돌리기')]);
  }
  const work={title:'세 지붕의 불빛',size:6,done:false,
    get inside(){return state().inside;},
    path:[5,button,button,button,button,5,3,2-button,2-button,2-button,2-button,5,...(map?[2]:[0,0]),5],
    feedback:'리안 “어두워서 안 보여. 저 까만 데 빛이 닿는데… 잎사귀야?”',
    get goal(){return goal(state());},
    get hint(){
      const s=state();
      if(s.inside)return '빗방울이 맺힌 '+(match?'오른':'왼')+'쪽 끝 물병을 봐. 표찰과 물병의 파란 선이 매끈하게 이어져.';
      if(s.lift)return '빛을 가운데 지붕의 마름모에 맞추고 E로 확인해 봐.';
      if(!s.turn&&!s.saw)return 'E로 살펴보자. 검은 띠에서 옆으로 줄이 이어져 있어.';
      if(s.turn===4*pulley)return s.saw?'W로 꽃무늬 고리를 띄워 줘. 줄 끝이 보이면 민서가 걸 거야.':'E로 비춰서 줄 끝을 찾아.';
      return side(pulley)+' 끝에 꽃 그림이 있어. '+(map?'D':'A')+'로 거울을 돌리고 E로 고리를 비추자.';
    },
    act(i){
      const s=state(),n=s.turn;
      if(i===4)return say(back());
      if(s.inside){
        if(kDir(i)){
          const bag=Math.min(3,Math.max(0,s.bag+kDir(i)));
          next({bag});
          return say(bag===match?'민서 “여기 봐. 파도가 이어져!”':'표찰의 파도가 물병에 그린 선과 어긋난다.');
        }
        if(i!==5||s.bag!==match)return say('파란 선이 중간에 끊겨. 옆 물병에 대 보자.');
        this.done=true;return say('민서가 물병을 품에 안았다. “은결이네. 이거 우리 둘이 그린 거야.”');
      }
      if(kDir(i)){
        const turn=n+kDir(i);
        if(Math.abs(turn)>4)return say('여기가 끝이다. E로 불빛이 닿은 자리를 살피자.');
        next({turn});return say(label(state())+'에 빛이 닿았다.');
      }
      if(i===3){
        if(s.lift)return say('민서가 고리를 잡아 줬어. 가운데 지붕을 비추자.');
        if(n!==4*pulley)return say('어두워서 어디에 걸지 안 보여. 꽃 그림에 빛을 맞추자.');
        if(!(s.read&1))return say('떠 있는 줄이 두 개다. E로 꽃무늬 고리를 찾아 줘.');
        next({lift:true});return say('민서 “걸었어! 가운데 까만 게 걷혀. 이제 거기 다시 비춰 봐.”');
      }
      if(i!==5)return say(this.hint);
      if(!n){
        if(!s.lift){
          next({saw:true});return say('도윤 “천이야. '+side(pulley)+' 끝 꽃무늬 봐. 줄이 거기까지 이어져!”');
        }
        next({inside:true});return say('민서 “파란 불이야! …물병 네 개? 잠깐, 내 표찰이랑 같은 그림이 있어.”');
      }
      if(!s.lift&&Math.abs(n)<4){next({saw:true});return say('차광망이 빛을 막고 있어. '+side(pulley)+' 끝의 꽃 그림을 찾아보자.');}
      if(Math.abs(n)<4)return say('빛이 마름모를 빗나갔다. 거울을 조금 더 돌려 지붕 마름모에 맞추자.');
      if(n*pulley>0){
        next({saw:true,read:s.read|1});
        return say(s.lift?'이미 줄을 걸었어. 가운데를 보자.':'민서 “긴 줄은 차광망에 걸렸어. 꽃 그림 달린 쪽을 띄워 주면 내가 걸게.”');
      }
      next({saw:true,read:s.read|2});
      return say('여기는 빈 화분 창고다. 불빛이 닿아도 파란 등은 꺼져 있다.');
    },
    view(){
      const s=state(),n=s.turn,deg=10*n,a=deg*Math.PI/180;
      if(s.inside)return shelter(s);
      const X=210,Y=241,top=72,span=(Y-top)*Math.tan(40*Math.PI/180);
      const proj=d=>X+span*d;
      let p=txt(210,22,'위에서 본 온실  /  파란 등이 켜지는 곳은?',paper,17);
      for(const d of [-1,0,1]){
        const x=proj(d),lit=d*4===n&&(s.lift||d!==0);
        p+=box(x-53,30,106,94,'#1b4053',lit?gold:steel,7);
        for(let j=-1;j<=1;j++)p+=line(x+j*25,44,x+j*25,117,'#376778',3);
        p+=path('M'+x+' 57l15 15-15 15-15-15Z',paper,2,lit?gold:ink);
        p+=box(x-47,32,94,23,ink,'none',4)+txt(x,50,!d?'가운데':d===pulley&&(s.read&1)?'차광망 줄':d!==pulley&&(s.read&2)?'화분 창고':side(d),paper,16);
      }
      const u=proj(pulley);
      p+=line(u,88,u,144,steel,4)+line(u,144,210,144,steel,4);
      if(!s.lift)p+=box(155,128,110,30,'#2b2732','#bd9593',4)+txt(210,149,s.saw?'차광망':'?',paper,17);
      else p+=line(157,130,263,130,mint,5);
      const flowerY=s.lift?107:143;
      for(let j=0;j<5;j++)p+=dot(u+10*Math.sin(j*1.257),flowerY+10*Math.cos(j*1.257),6,'#ff92ba',ink);
      p+=dot(u,flowerY,5,gold,ink);
      const hitY=!s.lift&&Math.abs(n)<=3?158:top,hitX=X+(Y-hitY)*Math.tan(a);
      p+=line(33,Y,X,Y,gold,4)+line(X,Y,hitX,hitY,gold,4)+dot(hitX,hitY,6,paper);
      p+=box(12,Y-15,30,30,'#1a4456',gold,6)+path('M22 233l10 8-10 8',gold,3);
      const m=(deg-90)*Math.PI/360,dx=Math.cos(m)*38,dy=Math.sin(m)*38;
      p+=line(X-dx,Y-dy,X+dx,Y+dy,ink,12)+line(X-dx,Y-dy,X+dx,Y+dy,mint,7)+dot(X,Y,5,ink,paper);
      p+=txt(78,204,'거울 이동 '+Math.abs(deg/2)+'°',mint,17)+txt(335,204,'빛 이동 '+Math.abs(deg)+'°',gold,17);
      p+=txt(210,295,label(s)+'  ·  '+(s.lift?'차광망 걷힘':'차광망 내려옴'),paper,16);
      const keys=[btn(2,'A 왼쪽'),btn(0,'D 오른쪽'),btn(5,'E 비춰 보기','fl-on')];
      if((s.read&1)&&!s.lift)keys.push(btn(3,'W 고리 띄우기'));
      return svg(305,p,label(s)+'에 빛. 꽃 고리는 '+side(pulley)+'. '+goal(s))+grid(2,[...keys,btn(4,'되돌리기')]);
    }
  };
  return work;
}
