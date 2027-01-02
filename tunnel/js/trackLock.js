// 대합실 단면. 두 칸의 바닥 면적은 같다. 수평관은 수면이 같아지면 닫힌다.
// 한 번 배출하는 양은 계량통 하나(수심 20cm). 수심이 낮으면 남은 양만 빠진다.
export function trackLock({svg,box,dot,line,txt,grid,btn},route,cart){
  const bg='#102234',teal='#81f3d3',gold='#ffd473',white='#f1f7fa',blue='#8edafa',warn='#ff9b87';
  const later=route==='eastFirst',right=cart==='cartRight',key=right?0:2,side=right?'오른쪽':'왼쪽';
  const history=[{h:later?[30,90]:[90,30],step:0,flow:0}];
  const now=()=>history.at(-1),tell=t=>{work.feedback=t;};
  const rail=later?'서관 대기선':'수문 앞';
  const cm=n=>n>0&&n<.1?'0.1 미만':String(Math.round(10*n)/10);
  const aim=s=>s.step===0?(Math.max(...s.h)>40?'양쪽 물을 노란 선까지 빼자.':s.h[0]!==s.h[1]?'물이 문을 한쪽으로 민다. 높이를 맞추자.':'두 수면이 같다. 수문을 들어 올리자.'):
    s.step===1?'탐사차가 찾은 노란 끈에 받는 선로를 잇자.':
    s.step===2?(later?'수레를 받기 전에 멈춤턱을 세우자.':'바퀴 밑에 끼인 노란 끈을 들어 올리자.'):
    later?'서관에 준비됐다는 신호를 보내자.':'도윤에게 손잡이를 넘겨 수레를 당기자.';
  function hint(s){
    const [a,b]=s.h;
    if(!s.step){
      if(a+b>80)return (a>=b?'A로 왼쪽':'D로 오른쪽')+' 물을 빼자. 한 통을 빼면 그쪽만 20cm 내려가.';
      if(a!==b)return 'W로 바닥의 관을 열어 봐. 넓이가 같으니까 양쪽 다 '+cm((a+b)/2)+'cm에서 멎을 거야.';
      return '높이가 같으면 양쪽이 미는 힘도 같아. E로 열어 보자.';
    }
    if(s.step===1)return (right?'D':'A')+'로 '+side+' 선로를 골라. 노란 끈 매듭이 보이는 쪽이야.';
    if(s.step===2)return later?'S로 우리 쪽에 턱을 세워. 빈 선로로 바로 보내면 끝까지 굴러가.':'W로 끈만 살짝 띄워. 그대로 끌면 바퀴가 걸려.';
    return later?'E로 수신등을 켜면 저쪽에서 수레를 밀어 줄 거야.':'E로 도윤이랑 같이 당기자.';
  }
  function water(s){
    let p=txt(210,26,'대합실 수문  /  노란 선 40cm',gold,19);
    for(let i=0;i<2;i++){
      const x=12+i*211,h=s.h[i],y=221-h*1.45;
      p+=box(x,41,185,185,'#152f40','#55748a',6);
      if(h)p+=box(x+3,y,179,221-y,'#286895','none',0)+line(x+3,y,x+182,y,blue,3);
      for(let n=0;n<=100;n+=20)p+=line(x+6,221-1.45*n,x+20,221-1.45*n,white,2);
      for(let j=0;j<8;j++)p+=line(x+4+j*23,163,x+19+j*23,163,gold,3);
      p+=txt(x+93,66,(i?'수레 쪽 ':'대합실 ')+cm(h)+'cm',h>40?warn:teal,18);
      if(h>0)p+=box(x+76,y-7,34,11,gold,bg,4);
      p+=txt(x+92,250,(i?'D 오른쪽':'A 왼쪽')+' 배수',white,17);
    }
    const [a,b]=s.h,d=Math.sign(a-b)||s.flow;
    p+=box(199,78,22,141,'#546b7e',white,4)+box(145,197,130,23,bg,blue,6);
    if(d)p+=line(186,208,234,208,teal,4)+line(210+d*24,208,210+d*14,201,teal,3)+line(210+d*24,208,210+d*14,215,teal,3);
    else p+=dot(210,208,6,teal);
    p+=txt(210,283,a!==b?(d>0?'왼쪽':'오른쪽')+' 물이 더 세게 민다':s.flow?'물이 '+(d>0?'오른쪽':'왼쪽')+'으로 흘러 높이가 같아졌다':'양쪽에서 미는 힘이 같다',a===b?teal:white,17);
    return p;
  }
  function rails(s){
    const x=right?312:108,r=s.step>=2,ready=s.step>=3;
    let p=txt(210,25,rail+'  /  '+(later?'수신등 꺼짐':ready?'바퀴 풀림':'바퀴 걸림'),gold,19);
    for(const u of [108,312]){
      p+=box(u-89,40,178,130,'#183647','#416073');
      for(const n of [-1,1])p+=line(u+40*n,45,u+40*n,165,'#9fb4be',6);
    }
    for(const n of [-1,1]){
      const v=r?x:210;
      p+=line(v+40*n,r?165:188,210+40*n,237,r?teal:'#b5c8cf',6)+line(210+40*n,237,210+40*n,267,white,6);
    }
    const y=later?54:91;
    for(const n of [-1,1])p+=box(x+n*40-9,y+22,18,43,bg,white,5);
    p+=box(x-41,y,82,44,'#c6882f',gold,5)+box(x-19,y+4,38,34,'#ffefcd',bg,3);
    for(let n=0;n<3;n++)p+=line(x-14,y+12+n*8,x+12,y+12+n*8,bg,2);
    p+=line(x,y+40,x+25,y+50,gold,5)+dot(x+25,y+50,8,gold);
    if(!later)p+=line(x+25,y+50,x+40,ready?y+16:y+65,gold,6);
    else p+=box(146,ready?235:259,128,ready?14:5,ready?gold:'#59768c',bg,5);
    return p+txt(210,289,!r?'받는 선로가 비었다':later?(ready?'멈춤턱 세움':'멈춤턱 누움'):(ready?'끈이 풀렸다':'노란 끈이 바퀴에 끼었다'),white,17);
  }
  const drain=later?0:2;
  const work={title:'짐수레 수문',size:6,path:[drain,drain,3,5,key,later?1:3,5],done:false,
    feedback:later?'민서 “우리가 먼저 나왔잖아. 선생님 수레는 저 문 뒤에서 신호를 기다리고 있어.”':'리안 “서관에서 일찍 보낸 수레야. 문 앞에 멈춰 있어. 바퀴 좀 봐.”',
    get goal(){return aim(now());},get hint(){return hint(now());},
    get receipt(){if(this.done)return {delivery:later?'catch':'lift',levels:now().h};},
    act(i){
      const s=now(),[a,b]=s.h;
      const move=(change,t)=>{history.push({...s,...change});tell(t);};
      if(i===4){if(history.length>1)history.pop();return tell('한 동작을 되돌렸다. '+aim(now()));}
      if(!s.step){
        if(i===0||i===2){
          const idx=i===0?1:0,h=s.h.slice(),amount=Math.min(20,h[idx]);
          if(s.h.every(n=>n<=40))return tell('이제 선로가 보인다. '+aim(s));
          if(!amount)return tell('이쪽은 바닥이 드러났다. 반대편 물높이를 보자.');
          h[idx]-=amount;
          return move({h,flow:0},(idx?'오른쪽':'왼쪽')+' 물이 '+cm(amount)+'cm 줄었다. '+aim({h,step:0}));
        }
        if(i===3){
          if(a===b)return tell('수면이 같아서 흐르지 않는다. '+aim(s));
          const h=(a+b)/2;
          return move({h:[h,h],flow:Math.sign(a-b)},'높은 쪽에서 낮은 쪽으로 흘렀다. 양쪽 '+cm(h)+'cm. '+(h>40?'아직 노란 선 위야.':'문이 더는 밀리지 않아.'));
        }
        if(i!==5)return tell(aim(s));
        if(a!==b)return tell('문이 '+(a>b?'오른쪽':'왼쪽')+'으로 눌려 꼼짝도 안 한다. 바닥 관으로 두 쪽을 이을 수 있다.');
        if(a>40)return tell('양쪽 물높이는 같지만 선로가 아직 잠겨 있다. 한 통씩 더 빼자.');
        return move({step:1},'수문이 올라갔다. '+(later?'먼 쪽 대기선에 짐수레가 보인다.':'바로 앞에 멈춰 있던 짐수레다.'));
      }
      if(s.step===1){
        if(i!==0&&i!==2)return tell(aim(s));
        if(i!==key)return tell('그쪽은 텅 비었다. 노란 매듭이 보이는 쪽으로 선로를 돌리자.');
        return move({step:2},side+'으로 이어졌다. '+aim({step:2}));
      }
      if(s.step===2){
        if(i!==(later?1:3))return tell(later?'도윤 “잠깐! 멈춤턱 안 세우면 여기서 못 받아!”':'민서 “그대로 당기지 마. 노란 끈이 감겨 있어.”');
        return move({step:3},later?'도윤이 턱을 세웠다. 이제 수신등을 켜자.':'겨울이 끈 끝을 띄웠다. 도윤 “내가 잡았어. 같이 당겨!”');
      }
      if(i!==5)return tell(aim(s));
      this.done=true;tell(later?'수신등이 켜졌다. 수레가 턱에 닿아 멈췄다.':'바퀴가 돌았다. 수레가 짐받이에 닿았다.');
    },
    view(){
      const s=now(),k=(n,t)=>btn(n,t,n===5?'fl-on':''),back=k(4,'되돌리기');
      const keys=[[k(2,'A 왼쪽 빼기'),k(0,'D 오른쪽 빼기'),k(3,'W 바닥 관 열기'),k(5,'E 수문 열기'),back],
        [k(2,'A 왼쪽 연결'),k(0,'D 오른쪽 연결'),back],
        [later?k(1,'S 멈춤턱 세우기'):k(3,'W 끈 띄우기'),k(5,later?'E 수신등':'E 당기기'),back],
        [back,k(5,later?'E 수신등 켜기':'E 함께 당기기')]][s.step];
      const desc=!s.step?'왼쪽 '+cm(s.h[0])+'cm, 오른쪽 '+cm(s.h[1])+'cm. 노란 선 40cm.':rail+' '+side+'의 노란 매듭. ';
      return svg(298,!s.step?water(s):rails(s),desc+aim(s))+grid(2,keys);
    }
  };
  return work;
}
