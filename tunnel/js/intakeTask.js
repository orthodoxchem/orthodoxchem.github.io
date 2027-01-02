// 10일 사연 접수대. 녹음기 시계는 복도의 공용 시계보다 4분 느리다.
// 접수대에는 기기의 조작음과 짧은 사유만 남고, 목소리는 전파탑에서 확인한다.
const ink='#102537',slate='#476474',paper='#f7edcf',mint='#8cead5',amber='#ffc16f',pale='#e9f7fc',rose='#ff9981';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const stamp=m=>'18:'+String(m).padStart(2,'0');
const path=(d,c,w=2)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
function controls({grid,btn},labels,active=-1){
  const buttons=labels.map((label,j)=>label?btn(j,'<small>'+['A','D','E'][j]+'</small>'+label,j===active?'fl-on':''):'').filter(Boolean);
  return grid(buttons.length,buttons);
}
function forms(ui){
  const {svg,box,txt,line,dot}=ui;
  // 한쪽은 앞으로 밀렸고, 다른 쪽은 안으로 들어갔다. 점선을 두 화살촉에 맞춘다.
  const aligned=[false,false];
  return {
    title:'두 장짜리 접수표',size:3,path:[0,1,2],
    feedback:'리안 “종이가 젖어서 서로 밀렸어. 여기 점선 사이에 204라고 쓰여 있어.”',
    get goal(){return aligned.every(Boolean)?'두 장의 점선이 나란하다. 접수표 떼기':'복도표와 녹음표의 점선을 양옆 화살표에 맞추자.';},
    get hint(){return aligned.every(Boolean)?'이제 E로 두 장을 함께 떼자.':
      !aligned[0]?'왼쪽 종이가 너무 많이 나왔어. 복도표를 위로 밀자.':'오른쪽 점선은 위에 있어. 녹음표를 아래로 당겨 보자.';},
    act(i){
      if(i===2){
        if(aligned.every(Boolean)){this.done=true;return;}
        this.feedback='도윤 “잠깐! 숫자까지 잘릴 것 같아. 점선만 떼자.”';return;
      }
      aligned[i]=!aligned[i];
      this.feedback=!aligned[i]?'한쪽이 다시 어긋났다. 종이 숫자가 잘리지 않게 점선을 맞추자.':
        i===0?'왼쪽은 학생들이 이동한 날의 복도 방송표다. 오른쪽과 같은 날짜가 찍혀 있다.':
          '오른쪽은 204번 녹음표다. 민서 “기계가 다시 켜진 시각도 찍혀 있어.”';
    },
    view(){
      let body=box(9,5,402,151,'#1d394b',slate,12)+box(38,15,344,16,ink,slate);
      for(const [j,x] of [48,216].entries()){
        const y=aligned[j]?107:j?82:132;
        body+=box(x,22,156,131,paper,'#baaa89',2)+
          txt(x+78,y-34,j?'204 · 녹음기':'복도 방송',ink,19)+
          txt(x+78,y-11,j?'작동 기록':'이동 기록',slate,15)+
          line(x+2,y,x+154,y,aligned[j]?'#047a6f':'#b24a32',3,'stroke-dasharray="6 5"')+
          repeat(4,i=>dot(x+9,33+i*34,3.8,ink)+dot(x+147,33+i*34,3.8,ink));
        if(y<130)body+=line(x+29,y+16,x+121,y+16,'#c2b9a7',3)+line(x+29,y+26,x+97,y+26,'#c2b9a7',3);
      }
      body+='<path d="M13 95L43 107L13 119ZM407 95L377 107L407 119Z" fill="'+amber+'"/>';
      const labels=aligned.every(Boolean)?[null,null,'점선 따라 떼기']:
        [aligned[0]?'다시 내리기':'복도표 ↑',aligned[1]?'다시 올리기':'녹음표 ↓','떼기'];
      return svg(162,body,'복도표의 점선은 '+(aligned[0]?'화살표 높이':'아래')+', 녹음표 점선은 '+(aligned[1]?'화살표 높이':'위')+'에 있다.')+
        controls(ui,labels,aligned.every(Boolean)?2:-1);
    }
  };
}
export function intakeTask(ui,port){
  if(port==='forms')return forms(ui);
  const {svg,box,txt,line,dot}=ui;
  let stage=0,heard=0,last=-1,auto=false,answer=-1;
  const cue=['deskBell','deskHall','deskButton'];
  const subtitle=['딩 · 동','딩 · 동','딸깍 · 띡'];
  const pieces=[
    '딩, 동. 복도 출발 벨이다. 표시창에 ‘학교 단체 이동’. 도윤 “여기서 다 같이 떠난 거야?”',
    '딩, 동. 민서 “이건 복도에서 울린 그 벨이잖아. 그런데 왜 시간이 달라?”',
    '딸깍, 띡. 204번 기계가 다시 켜졌다. 겨울 “이건 버튼 누르는 소리 같아.”'
  ];
  function clock(x,m,c){
    const a=m*Math.PI/30;
    let body=dot(x,68,29,ink,c);
    for(let i=0;i<12;i++){
      const k=i*Math.PI/6;
      body+=dot(x+24*Math.sin(k),68-24*Math.cos(k),i%3?1.1:1.9,c);
    }
    const h=m*Math.PI/360;
    return body+line(x,68,x+21*Math.sin(a),68-21*Math.cos(a),c,2.8)+
      line(x,68,x-13*Math.sin(h),68+13*Math.cos(h),pale,3.6)+dot(x,68,3,c);
  }
  function panel(){
    const synced=stage>=2,times=[12,synced?12:8,synced?14:10];
    let body=box(3,157,414,29,ink,ink);
    for(let j=0;j<3;j++){
      const x=73+137*j,lit=heard&(1<<j),hot=stage===2?j===2:last===j;
      const c=lit?j===2?amber:mint:'#9db1ba';
      body+=box(x-65,5,130,152,hot?'#254355':'#142f43',hot?c:slate,9)+
        txt(x,28,['복도','녹음실','204번 기기'][j],pale,16)+
        clock(x,times[j],c)+txt(x,121,stamp(times[j]),c,21)+
        txt(x,146,lit?subtitle[j]:'○ 듣기',c,16);
    }
    body+=txt(210,178,synced?'복도 시각으로 통일　·　기기음은 벨이 끝난 2분 뒤':
      stage===1?'같은 벨　·　녹음기와 복도 시계가 4분 차이 난다':'소리와 시각을 하나씩 확인하자.',pale,15);
    return svg(187,body,times.map((m,i)=>stamp(m)+(heard&(1<<i)?' '+subtitle[i]:' 미확인')).join(', '));
  }
  function letter(){
    const body=box(18,8,384,156,paper,'#bd9c72',7)+
      txt(35,35,'204번　·　사고 이틀 뒤',ink,16,'start')+txt(380,35,'18:14',ink,19,'end')+
      line(34,47,383,47,slate,1.5,'stroke-dasharray="6 4"')+txt(210,72,'다시 녹음한 까닭',slate,15)+
      txt(210,100,'“종소리에 이름이 묻혀요.',ink,21)+txt(210,130,'제가 다시 읽을게요.”',ink,21)+
      path('M290 145q8 -10 16 0t16 0t16 0','#447eab',3)+
      repeat(2,i=>dot(18+i*384,50,6,ink));
    return svg(175,body,'204번 18시 14분. 다시 녹음한 까닭. 종소리에 이름이 묻혀요. 제가 다시 읽을게요.');
  }
  return {
    title:'204번 접수 시계',size:3,path:[0,1,2,1,1,0,2],cue:'',
    feedback:'도윤 “학교 애들 떠난 걸 못 들은 걸까? 204번만 나중에 들어왔잖아.”',
    get goal(){
      if(!stage)return '두 장에 남은 소리 세 개를 골라 듣자.';
      if(stage===1)return '같은 벨이 울린 시각으로 녹음기 시계를 맞추자.';
      if(stage===2)return '두 버튼의 시험음을 18:14의 소리와 비교하자.';
      return answer<0?'접수표를 누구와 같이 읽을까?':'친구와 더 읽거나 게시판에 답장을 남기자.';
    },
    get hint(){
      if(!stage)return '소리는 자막으로도 남는다. 세 곳을 어떤 순서로 들어도 돼.';
      if(stage===1)return '복도는 18:12에 울렸는데 녹음기에는 18:08로 찍혔어. 녹음기 쪽에 4분을 더해 보자.';
      if(stage===2)return '딸깍 하는 손잡이 소리 뒤에 짧은 띡 소리가 난다. 다시 녹음할 때 나는 소리를 들어 보자.';
      return '도윤은 접수 시각을, 민서는 은결의 글씨를 본다. 마지막에 고른 친구와 내일 이야기를 이어 간다.';
    },
    act(i){
      this.cue='';
      if(!stage){
        heard|=1<<i;last=i;this.cue=cue[i];
        this.feedback=i===1&&!(heard&1)?'딩, 동. 민서 “녹음실에서 이런 소리가 난다고? 복도 쪽도 들어 볼래?”':pieces[i];
        if(heard===7)stage=1;
      }else if(stage===1){
        if(i===2){stage=0;this.feedback='어느 소리를 다시 들을까? 표에 적힌 시각은 그대로야.';return;}
        if(!i){this.feedback='18:04로 돌려 보니 복도와 8분이나 벌어진다. 리안이 분침을 원래대로 돌렸다.';return;}
        stage=2;this.feedback='겨울 “잠깐. 애들 떠난 뒤에 기계가 다시 켜졌어.” 리안 “자동 재생이면 저절로 켜져. 시험해 보자.”';
      }else if(stage===2){
        if(i===2){this.cue='deskButton';this.feedback='18:14. 딸깍, 띡. 짧은 두 소리다.';return;}
        if(!i){
          this.cue='deskAuto';auto=true;
          this.feedback='삐―. 자동 재생은 길게 한 번만 울렸다. 민서 “딸깍 하는 소리가 빠졌어.”';return;
        }
        this.cue='deskButton';stage=3;
        this.feedback='딸깍, 띡. ‘다시 녹음’을 누를 때 나는 소리다. 민서가 접수표를 뒤집었다. “뒤에 은결이 글씨야.”';
      }else{
        if(i===2){
          if(answer<0){this.feedback='도윤과 민서가 내 쪽으로 고개를 기울였다.';return;}
          this.done=true;return;
        }
        answer=i;
        this.feedback=i?'민서가 종이 끝을 만졌다. “우리 이름인지도 모르는데… 얘가 부르면 나 응, 하고 대답할 것 같아.”':
          '도윤 “우리가 고가교 건넌 날 저녁이야.” 접수 시각을 손가락으로 짚었다. “벨을 듣고도, 한 번 더 읽으려고 남았네.”';
      }
    },
    get receipt(){
      return {fact:answer?'deskLetter':'deskTime',auto,
        text:'204번은 출발 벨이 울리고 2분 뒤에 다시 녹음했다.',
        memory:answer?'민서와 은결이 글을 읽었다. 이름이 종소리에 묻혀서 처음부터 다시 읽었다고 했다.':
          '도윤과 시계를 맞췄다. 우리가 고가교를 건넌 날 18시 14분, 은결이가 다시 녹음을 눌렀다.'};
    },
    view(){
      const labels=stage===0?['복도','녹음실','기기']:stage===1?['4분 빼기','4분 더하기','다시 듣기']:
        stage===2?['자동 재생','녹음 버튼','18:14 듣기']:['도윤과 읽기','민서와 읽기',answer<0?null:'답장 적기'];
      return (stage===3?letter():panel())+controls(ui,labels,stage===3?answer:stage===0?last:-1);
    }
  };
}
