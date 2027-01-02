// 4번 문에 붙은 내일 아침 모의 운전판. 실제 문은 움직이지 않는다.
// 한 칸은 이 모형의 전력 눈금이다. 버튼으로 출발 시각을 고른 뒤 한 분씩 미리 본다.
export function gateDawn({svg,box,dot,line,txt,grid,btn},pair){
  const bg='#091c2b',ink='#142e42',rim='#416075',west='#ffc672',east='#84d7ff',paper='#f1f6fa',sea='#7ff6ca',red='#ff987e';
  const gates=[{name:'서관',color:west,head:'친구들',to:'승강장 확인소',count:3,start:7,hold:3},
    {name:'동관',color:east,head:'우리 넷',to:'송신실',count:1,start:5,hold:2}];
  const initial=()=>({minute:0,westAt:-1,eastAt:-1,sent:false});
  const history=[initial()],state=()=>history.at(-1),clock=m=>'06:0'+m;
  const at=(s,i)=>i?s.eastAt:s.westAt;
  function door(s,i){
    const g=gates[i],t=at(s,i),age=t<0?-1:s.minute-t;
    const moved=Math.min(g.count,Math.max(0,age));
    return {moved,age,load:age===0?g.start:age>=1&&age<=g.count?g.hold:0};
  }
  const load=s=>door(s,0).load+door(s,1).load;
  const finished=s=>gates.every((g,i)=>door(s,i).moved===g.count);
  const status=(s,g,i)=>{
    const d=door(s,i);
    return d.age<0?'닫힘':d.age===0?(load(s)>8?'전력 부족':'여는 중'):d.moved===g.count?
      (d.load?'통과 · 닫는 중':'통과 · 문 닫힘'):d.moved+'줄 통과';
  };
  function goal(s){
    if(s.sent)return '양쪽 문이 열리는 시각을 보냈다.';
    if(finished(s))return '양쪽에 내일 출발 시각 보내기';
    if(load(s)>8)return '전력 초과. 한쪽 예약을 빼거나 이전으로 돌아가자.';
    if(s.minute===5)return '시간이 모자라. 처음으로 돌려 다른 순서로 시험하자.';
    if(s.minute===0&&!load(s))return '두 문이 전력 8칸을 나눠 쓴다. 먼저 열 문을 고르자.';
    if(!load(s))return '아직 닫힌 문을 열 차례다.';
    return '06:05까지 두 쪽 모두 통과시키자. 한 번에 1분씩 시험한다.';
  }
  function hint(s){
    if(finished(s))return '친구들이 갈 곳은 승강장 확인소, 우리는 송신실이야. E로 출발 시각을 보내자.';
    if(s.minute===5)return 'S로 되감고 A로 서관부터 열어 봐. 처음에 전력이 일곱 칸만 들어.';
    if(load(s)>8)return s.minute===0?'동관을 한 번 더 눌러 끄고 서관부터 올려 봐.':'서관을 취소한 뒤 동관을 통과한 네 명의 표시가 뜰 때까지 한 번 더 시험해.';
    if(s.westAt<0&&door(s,1).load)return s.eastAt===s.minute?'동관을 먼저 올리면 우리 넷이 다 지나갈 때까지 기다려야 해.':'동관이 두 칸을 쓰는 동안 서관까지 켜면 아홉 칸이 돼. 1분 더 지나면 동관이 꺼져.';
    if(s.westAt<0)return 'A로 서관, E로 1분 진행. 문을 올릴 때 일곱 칸, 열린 뒤엔 세 칸만 써.';
    if(s.eastAt<0&&s.minute>s.westAt)return 'D로 동관 예약을 켜. 서관을 잡는 세 칸에 다섯 칸을 더할 수 있어.';
    return 'E로 다음 1분을 보자. 열린 문으로 한 줄씩 지나가.';
  }
  function lane(s,i){
    const g=gates[i],d=door(s,i),x=i?215:6,c=g.color;
    const label=d.age<0?'열 때 '+g.start+' · 유지 '+g.hold:clock(at(s,i))+' 개방';
    let a=box(x,52,199,144,ink,d.load?c:rim,9)+txt(x+12,76,g.name,c,19,'start')+
      txt(x+186,76,g.head,paper,16,'end')+txt(x+99,98,label,c,16)+
      line(x+17,148,x+183,148,rim,3)+line(x+98,108,x+98,147,rim,3);
    if(d.age===0){
      for(let n=0;n<3;n++)a+=line(x+89,111+n*6,x+109,111+n*6,c,4);
    }else if(d.age<0||!d.load){
      for(let n=0;n<6;n++)a+=line(x+89,111+n*6,x+109,111+n*6,rim,4);
    }else a+=line(x+89,110,x+109,110,sea,4);
    // 점 하나는 한 명이 아니라 한 줄이다. 서관 인원은 아직 알 수 없다.
    for(let j=0;j<g.count;j++){
      const past=j<d.moved,X=x+(past?132+j*18:75-(j-d.moved)*20),color=past?sea:c;
      a+=dot(X,125,5,color)+box(X-5,132,10,13,color,'none',3);
    }
    return a+txt(x+99,169,status(s,g,i),d.moved===g.count?sea:paper,17)+txt(x+99,189,'→ '+g.to,c,15);
  }
  function render(s){
    const n=load(s),bad=n>8;
    let a=txt(10,23,'내일 모의 운전',paper,17,'start')+
      txt(410,23,clock(s.minute)+'  /  06:05',east,17,'end')+lane(s,0)+lane(s,1);
    for(let j=0;j<8;j++)a+=box(9+j*38,32,34,12,j>=n?ink:bad?red:j<door(s,0).load?west:east,rim,3);
    a+=txt(410,46,(bad?'초과 ':'전력 ')+n+'/8',bad?red:sea,17,'end');
    for(let m=0;m<=5;m++){
      const x=6+m*69,labels=gates.filter((g,i)=>at(s,i)===m);
      a+=box(x,205,64,46,s.minute===m?'#244760':bg,s.minute===m?paper:rim,6)+
        txt(x+32,223,'0'+m+'분',paper,14)+txt(x+32,244,labels.length===2?'겹침':labels[0]?.name||'·',labels.length===2?red:labels[0]?.color||rim,16);
    }
    const aria='모의 운전 '+clock(s.minute)+'. 전력 '+n+'/8. '+gates.map((g,i)=>g.name+' '+status(s,g,i)+' '+door(s,i).load+'칸, 처음 '+g.start+' 유지 '+g.hold).join('. ');
    const choice=i=>at(s,i)>=0&&at(s,i)<s.minute?null:btn(i?0:2,gates[i].name+(at(s,i)===s.minute?' 취소':' 열기')+(i?' D':' A'),at(s,i)===s.minute?'fl-on':'');
    const buttons=[choice(0),choice(1)].filter(Boolean);
    return svg(256,a,aria)+(!finished(s)&&s.minute<5&&buttons.length?grid(buttons.length,buttons):'')+
      grid(3,[btn(4,'한 수 뒤로'),btn(1,'처음 S'),btn(5,finished(s)?'전송 E':'1분 후 E','fl-on')]);
  }
  return {
    title:'내일의 두 문',size:6,path:[2,5,0,5,5,5],
    feedback:pair?'민서 “도윤아, 우리 문부터 열면 애들은 얼마나 기다려야 돼?”':'리안 “저쪽에 줄이 세 줄이야. 우린 한 줄인데… 같이 열리긴 해?”',
    get goal(){return goal(state());},get hint(){return hint(state());},view(){return render(state());},
    get receipt(){
      const s=state();
      if(!s.sent)return;
      const first=s.westAt<s.eastAt;
      return {fact:first?'westFirst':'eastFirst',westAt:s.westAt,eastAt:s.eastAt,
        memory:'서관 '+clock(s.westAt)+' · 동관 '+clock(s.eastAt)+'에 문이 열린다. '+(first?'서관 세 줄이 먼저 움직인다.':'우리가 먼저 나와 송신실로 간다.')};
    },
    act(i){
      if(i===4){
        if(history.length<2){this.feedback='첫 시각이야.';return false;}
        history.pop();this.feedback='바로 전 상태야. 문이 쓰는 전력을 다시 보자.';return true;
      }
      if(i===1){history.push(initial());this.feedback='모형을 첫 시각으로 되돌렸다.';return true;}
      const s={...state()},reject=msg=>{this.feedback=msg;return false;};
      if(i===0||i===2){
        const idx=i===2?0:1,g=gates[idx],key=idx?'eastAt':'westAt';
        if(s.minute===5||s[key]>=0&&s[key]<s.minute)return reject(hint(s));
        s[key]=s[key]<0?s.minute:-1;
        const n=load(s);
        this.feedback=n>8?(n===12?'두 문이 같이 올라가려면 12칸이 필요해. 지금은 8칸뿐이야.':'동관 2칸에 서관 7칸. 한 칸이 모자라.') :
          s[key]<0?g.name+' 예약을 뺐다.':n===8?'서관을 잡아 주는 데 세 칸. 동관을 올리는 데 다섯 칸. 딱 맞아!':g.name+' 예약. 문이 올라가면 '+g.hold+'칸만 써.';
      }else if(i===5){
        if(finished(s)){
          s.sent=this.done=true;
          this.feedback='서관과 동관에 내일 아침 출발 시각을 보냈다.';
        }else{
          if(load(s)>8||s.minute===5)return reject(hint(s));
          if(!load(s))return reject('닫힌 문을 먼저 골라 줘. 지금은 아무도 못 나가.');
          s.minute++;
          this.feedback=finished(s)?'민서 “마지막 줄까지 나왔어! 이제 저쪽에도 시간 알려 주자.”':
            s.westAt<0&&door(s,1).moved?'겨울 “우린 나왔어. 서관에도 문 열릴 때까지 기다려 달라고 하자.”':
            s.westAt<0?'민서 “우리 문만 열렸어. 아직 두 칸을 쓰고 있어.”':
            s.eastAt<0?'도윤 “서관 문이 올라갔어. 이제 다섯 칸이 남네.”':'한 줄이 문을 지났다. 남은 줄도 지켜보자.';
        }
      }else return reject(hint(s));
      history.push(s);
      return true;
    }
  };
}
