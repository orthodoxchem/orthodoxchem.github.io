const dark='#0c2130',milk='#edf9ff',steel='#7893a1',blue='#7ad5ff',gold='#ffd183',mint='#72f2cc',red='#ff987e';
const name=d=>d<0?'왼쪽':'오른쪽';
const side=d=>d<0?'서쪽':'동쪽';
const path=(d,c,w=3)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
const label=(x,y,t,c=milk,size=18)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle" font-weight="700" font-size="'+size+'">'+t+'</text>';

// 소리의 첫 떨림부터 표시한다. 두 마이크는 약 1 m 간격, 음원은 그 연장선 위.
// 같은 시간축의 한 눈금이 1 ms다. 뒤쪽에 큰 울림이 있어도 처음 도달한 시각은 변하지 않는다.
export function bellTrace(first,compact=false){
  let p='<rect width="300" height="138" rx="9" fill="'+dark+'" fill-opacity=".96"/>';
  p+=label(77,22,'첫 떨림 확대',milk,19)+label(219,22,'한 칸 1 ms',mint,18);
  for(let n=0;n<10;n++)p+=path('M'+(74+n*24)+' 33v78',n===1||n===4?steel:'#345267',1);
  for(const d of [-1,1]){
    const y=d<0?49:91,c=d<0?blue:gold;
    const x=d===first?98:170;
    p+=label(32,y+7,compact?side(d):name(d),c,20)+path('M62 '+y+'H290','#38576a',2);
    p+=path('M62 '+y+'H'+x+'l5 -13 7 26 7 -23 7 18 6 -11 5 3h16l4 -4 5 10 4 -6H290',c,3);
    p+=path('M'+x+' '+(y-17)+'v35',milk,2);
    p+=path('M'+(x-5)+' '+(y-17)+'h10l-5 6Z',milk,2);
  }
  p+=label(144,131,'흰 선 사이 3 ms',milk,18);
  return p;
}
export function bellPanel(first){
  const desc=side(first)+' 마이크가 같은 종소리를 약 3밀리초 먼저 받았다.';
  return '<svg role="img" aria-label="'+desc+'" viewBox="0 0 300 138" xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;max-width:300px;margin:auto">'+bellTrace(first,true)+'</svg>';
}

export function rainMic({svg,line,box,dot,txt,grid,btn},trail=false){
  const cloth=trail?-1:1,xTarget=210+cloth*142;
  const past=[];
  let s={offset:0,step:0,tap:0,pick:0};
  function goal(){
    return s.step===0?'물받이를 젖은 천 위로 옮겨 끝을 내리자.':
      s.step===1?'한쪽 마이크 바깥에서 시험 종을 울려 보자.':
      s.step===2?'흰 선이 더 일찍 그어진 마이크를 고르자.':
      '시험을 마쳤다. 두 마이크를 역무실로 가져가자.';
  }
  function hint(){
    if(!s.step)return '물방울이 철판을 때려. '+(trail?'A로 왼쪽':'D로 오른쪽')+' 끝까지 보내고 S로 젖은 천에 대 봐.';
    if(s.step===1)return 'A나 D로 시험 종을 한쪽 끝에 놓고 E로 한 번 울려 봐.';
    if(s.step===2)return '두 줄은 같은 시간에 시작해. 흰 선이 더 왼쪽에 있는 '+name(s.tap)+' 마이크가 먼저 떨렸어. '+(s.tap<0?'A':'D')+'로 골라 E.';
    return '같은 종소리가 가까운 마이크에 먼저 닿아. 역무실에서도 첫 떨림을 비교하자.';
  }
  function roof(){
    const x=210+s.offset*71;
    let p=box(3,3,414,274,dark,'#365669');
    if(!s.step){
      p+=line(43,30,377,30,steel,5)+box(x-26,12,52,30,gold,dark,6)+box(x-9,36,18,33,steel,dark);
      p+=box(24,150,372,15,'#597485',milk)+box(xTarget-39,112,78,52,mint,dark,7);
      for(let j=-1;j<=1;j++)p+=line(xTarget+19*j,119,xTarget+19*j,157,'#319779',4);
      const on=x===xTarget;
      for(let j=0;j<3;j++)p+=dot(x,79+j*(on?13:26),5,blue);
      if(!on)p+=path('M'+(x-26)+' 123l15 17m22 0l15 -17',red,4);
      p+=txt(xTarget,193,'젖은 천',mint,18)+txt(210,193,'철판',milk,18);
      for(let n=0;n<2;n++){
        const y=213+n*27;
        p+=txt(48,y+6,n?'오른쪽':'왼쪽',n?gold:blue,17);
        let d='M90 '+y;
        for(let i=0;i<50;i++)d+='l6 '+(i%2?1:-1)*(on?4:13);
        p+=path(d,n?gold:blue,2.5);
      }
      return p+txt(210,269,on?'끝을 내려 천에 닿게 하자':'철판 잡음',on?mint:red,17);
    }
    p+=txt(210,26,'시험 종  ·  마이크 간격 약 1 m',mint,18);
    p+=line(114,76,306,76,steel,8);
    for(const d of [-1,1]){
      const x=210+d*96,c=d<0?blue:gold,u=210+d*166;
      p+=box(x-28,49,56,44,'#213f52',c,7)+txt(x,77,name(d),c,17);
      if(s.tap===d){
        p+=box(u-18,49,36,33,gold,dark,11)+line(u-20,82,u+20,82,gold,6)+dot(u,89,5,gold);
        if(s.step>1)p+=path('M'+(u-25)+' 49l-6 -9m56 9l6 -9',gold);
      }else if(s.step===1)p+=dot(u,69,13,'none',steel);
    }
    if(s.step===1){
      p+=box(23,121,374,131,'#173144',steel,8);
      p+=txt(210,155,'물은 천을 타고 흐른다',blue,19);
      for(const y of [178,194])p+=line(48,y,372,y,steel,2);
      p+=txt(210,229,s.tap?name(s.tap)+'에서 한 번 울리기':'시험 종을 놓을 쪽 고르기',milk,17);
    }else{
      p+='<g transform="translate(25 101) scale(1.23)">'+bellTrace(s.tap)+'</g>';
      if(s.pick)p+=path('M'+(210+s.pick*96-16)+' 41h32',s.step===3?mint:milk,5);
    }
    return p;
  }
  return {
    title:'시험 종',size:6,path:[cloth<0?2:0,cloth<0?2:0,1,2,5,2,5,5],
    get goal(){return goal();},get hint(){return hint();},
    feedback:trail?'민서 “내가 펴 둔 천 보여? 물받이 끝을 여기에 대 봐.”':'겨울 “빗방울이 철판을 칠 때마다 두 줄이 다 튀어. 종소리를 구별할 수가 없어.”',
    act(i){
      const say=msg=>{this.feedback=msg;};
      const set=(patch,msg)=>{past.push(s);if(past.length>24)past.shift();s={...s,...patch};say(msg);};
      if(i===4){
        if(!past.length)return say('아직 움직이지 않았다.');
        s=past.pop();return say('한 동작 전으로 돌아왔다.');
      }
      const d=i===2?-1:i===0?1:0;
      if(!s.step){
        if(d){
          const offset=s.offset+d;
          if(Math.abs(offset)>2)return say('레일 끝이다. 천이 있는 쪽으로 맞추자.');
          return set({offset},offset===cloth*2?'천 바로 위다. S로 물받이를 내리자.':'물방울이 철판을 때린다. 천 위까지 옮기자.');
        }
        if(i!==1)return say('물받이 끝을 천 바로 위로 옮기고 S로 내려 보자.');
        if(s.offset!==cloth*2)return say('끝이 철판에 닿아 덜컹거린다. 젖은 천 위로 옮겨야겠다.');
        return set({step:1},'물이 천을 타고 내려가자 철판이 조용해졌다. 시험 종을 어디에 놓을까?');
      }
      if(s.step===1){
        if(d)return set({tap:d},name(d)+' 마이크 바깥에 종을 놓았다. E로 울려 보자.');
        if(i!==5||!s.tap)return say('A 또는 D로 종을 한쪽 끝에 놓자.');
        return set({step:2},'겨울 “한 번만 쳤는데 두 줄의 시작이 달라. 먼저 떨린 쪽이 어디야?”');
      }
      if(s.step===2){
        if(d)return set({pick:d},name(d)+' 마이크를 골랐다. E로 비교하자.');
        if(i!==5||!s.pick)return say('위가 왼쪽, 아래가 오른쪽 마이크야. A나 D로 골라 줘.');
        if(s.pick!==s.tap)return say('이쪽은 아직 고요한데 반대쪽은 벌써 떨려. 더 왼쪽에 있는 흰 선을 봐.');
        return set({step:3},name(s.tap)+'이 먼저다. 같은 소리도 먼 쪽까지 1 m 더 가려면 약 3 ms가 걸린다.');
      }
      if(i!==5)return say('마이크 두 개를 함께 가져가자.');
      this.done=true;say('두 마이크에 같은 시계가 연결됐다.');
    },
    view(){
      const k=(i,str,style='')=>btn(i,str,style),back=k(4,'되돌리기');
      const controls=!s.step?[k(2,'A 왼쪽'),k(0,'D 오른쪽'),back,k(1,'S 내리기','fl-on')]:
        s.step===3?[back,k(5,'E 가져가기','fl-on')]:
        [k(2,'A 왼쪽',s.pick<0?'fl-warn':''),k(0,'D 오른쪽',s.pick>0?'fl-warn':''),back,k(5,s.step===1?'E 종 울리기':'E 비교하기','fl-on')];
      const desc=!s.step?'물받이는 가운데에서 '+s.offset+'칸. 젖은 천은 '+name(cloth)+' 끝.':
        s.step===1?'마이크 한 쌍과 시험 종.':name(s.tap)+' 마이크가 같은 종소리를 약 3밀리초 먼저 기록했다.';
      return svg(280,roof(),desc)+grid(2,controls);
    }
  };
}
