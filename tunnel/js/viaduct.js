// 고가교 상층. 하중이 쏠린 쪽에 같은 부표의 부력을 더 멀리 보태야 서랍이 수평으로 올라온다.
const ink='#0a1828',ice='#bfd5e2',warm='#ffd578',mint='#8ff4d4',white='#f6f7ea',red='#ff947b';
function drawer(ui,heavy){
  const {grid,btn,txt,svg,line,box,dot}=ui;
  const name=d=>d===0?'가운데':d<0?'왼쪽':'오른쪽',history=[];
  let q={slot:0,up:false};
  const low=()=>q.up&&q.slot===heavy?0:heavy;
  const read=()=>low()?name(heavy)+'이 더 낮다.':'서랍이 수평이 됐다.';
  const lab={
    title:'물에 잠긴 녹음함',size:6,path:[heavy<0?2:0,3,5],
    get goal(){return !low()?'도윤에게 부탁해 서랍 열기':q.up?'줄을 당겨 부표 내리기':'낮은 쪽 아래로 부표 밀어 넣기';},
    get hint(){return !low()?'양쪽 표시가 초록색이다. 손잡이를 당겨 봐.':q.up?'S로 줄을 당겨 내려. '+name(heavy)+' 끝까지 옮겨 봐.':
      q.slot===heavy?'줄을 놓으면 물속에 묶여 있던 부표가 떠올라.':'부표는 '+name(heavy)+' 끝에서 서랍을 들어 올려야 해.';},
    feedback:'도윤 “나 혼자 들면 이쪽이 걸려. 겨울아, 밑에 저 주황색 부표 좀 봐.”',
    view(){
      const tilt=q.up?(heavy-q.slot)*6:heavy*7,y=q.up?91:103;
      let a=txt(210,20,read(),low()?warm:mint,17);
      a+=box(8,30,404,148,'#0b1f2d','#456378',8)+box(9,103,402,74,'#194b65','none',6);
      for(let j=0;j<16;j++)a+=line(12+j*25,103,28+j*25,103,'#64c4d7',2);
      a+=box(192,36,36,127,'#213645','#506779')+line(210,44,210,157,'#536975',7);
      for(const d of [-1,1]){
        const x=210+d*161;
        a+=box(x-12,46,24,84,'#1d394b','#7699ae',4)+box(x-12,81,24,20,low()?'#704845':'#2e675e',low()?red:mint,3);
        a+=dot(x,59,5,low()?red:mint);
      }
      let front=box(-141,-22,282,44,'#59687b','#bdcdd5',6);
      front+=box(-121,-14,89,28,'#132332',ice,3)+txt(-76,6,'방송 기록',white,16);
      front+=box(34,-5,75,10,ink,ink)+line(39,-3,104,-3,white,6);
      for(let d of [-1,1])front+=dot(150*d,0,7,low()?warm:mint,'#132736');
      a+='<g transform="translate(210 '+y+') rotate('+tilt+')">'+front+'</g>';
      const x=210+106*q.slot,cy=q.up?y+35+Math.tan(tilt*Math.PI/180)*106*q.slot:155;
      for(let i=-1;i<=1;i++)a+=dot(210+i*106,170,4,i===q.slot?warm:ice);
      a+=line(49,170,371,170,ice,2)+line(x,cy,x,170,white,2);
      a+='<g transform="rotate('+(q.up?tilt:0)+' '+x+' '+cy+')">';
      a+=box(x-32,cy-12,64,24,'#fb8844',warm,11);
      for(const d of [-1,1])a+=box(x+16*d-3,cy-11,6,22,white,white,1);
      a+='</g>';
      if(q.up){
        a+=line(x,cy+3,x,cy-21,mint,3)+line(x,cy-21,x-6,cy-15,mint,3)+line(x,cy-21,x+6,cy-15,mint,3);
      }
      a+=txt(210,201,name(q.slot)+' 부표 · '+(q.up?'올라옴':'줄로 고정'),q.up?mint:ice,17);
      return svg(211,a,read()+' 부표 '+name(q.slot)+(q.up?' 위':' 아래'))+
        grid(3,[btn(2,'왼쪽 A'),btn(3,'줄 놓기 W'),btn(0,'오른쪽 D'),btn(4,'되돌리기'),btn(1,'줄 당기기 S'),btn(5,'서랍 열기 E')]);
    },
    act(i){
      lab.cue='mtick';
      const say=s=>{lab.feedback=s;};
      if(i===4){if(history.length)q=history.pop();return say(read());}
      if(i===5){
        if(!low()){lab.done=true;return;}
        lab.cue='clunk';return say('도윤 “안 빠져. '+name(heavy)+' 고리가 레일 아래 걸렸어.”');
      }
      const next={...q};
      if(i===2||i===0){
        if(q.up)return say('부표가 서랍에 눌렸다. 줄부터 당겨 내리자.');
        next.slot+=i===0?1:-1;
        if(Math.abs(next.slot)>1)return say('줄이 레일 끝에 닿았다. 여기서 줄을 놓을 수 있다.');
        say('줄을 잡고 부표를 '+name(next.slot)+(next.slot?' 끝으로':'로')+' 끌었다.');
      }else{
        next.up=i===3;
        if(next.up===q.up)return say(lab.hint);
        lab.cue='drip';
        say(!next.up?'줄을 당겨 부표를 다시 내렸다.':next.slot===heavy?
          '도윤 “됐다! 양쪽 다 홈에 들어갔어. 지금 당겨?”':next.slot===0?
          '서랍이 조금 떴지만 기울기는 그대로다.':'도윤 “아냐, 아냐! 더 기울어. 줄 당겨!”');
      }
      history.push(q);q=next;
    }
  };
  return lab;
}
// 녹음함의 두 수신기. '열두 명'은 동문과 서문을 합친 숫자가 아니다.
// 약도를 챙기지 않았으면 어느 쪽인지 수신기 표찰로 먼저 확인한다.
function receiver(ui,hasMap){
  const {grid,btn,txt,svg,line,box,dot}=ui;
  const freq=[28,30,32,34],tags=['동문','','','서문'],history=[];
  const source=['수신 기록 없음','잡음','잡음','지금까지 열두 명만 도착했습니다'];
  let q={f:2,hear:false,west:false,east:false,start:false};
  const finding=()=>q.west&&q.east;
  const lab={
    title:'교각 녹음함',size:6,path:[0,5,3,5,2,2,2,5,5],
    get goal(){
      if(finding())return '민서와 기록 두 줄 대조하기';
      if(q.west)return '동문 기록도 들어 보기';
      if(q.hear&&q.f===3)return q.start?'처음부터 다시 듣기':'처음으로 감아 방송 출처 듣기';
      return q.east?'서문에서 받은 녹음 찾기':'아침에 끊긴 방송 찾기';
    },
    get hint(){
      if(finding())return '같은 시각에 수신기가 따로 기록했어. 두 줄을 나란히 놓아 봐.';
      if(q.west)return '왼쪽 끝 28 kHz로 돌려. 기록이 비어 있는지도 확인해야 해.';
      if(q.f!==3)return '오른쪽으로 맞춰 봐. 서문은 34 kHz야.';
      if(!q.hear||q.start)return 'E로 녹음을 틀어 봐.';
      return 'W로 녹음을 처음까지 감은 뒤 E로 들어 봐.';
    },
    feedback:hasMap?'민서 “약도에 주파수가 적혀 있어. 동문은 28, 서문은 34.”':'민서 “선 하나에 수신기 하나씩이야. 불 켜지는 쪽 이름을 봐.”',
    view(){
      const {f,start,east,west,hear}=q;
      const color=f===3?mint:f===0?warm:ice,locked=!!tags[f];
      let g=box(7,6,406,114,'#102636','#426277',10);
      g+=txt(28,31,'오늘 아침',ice,16,'start')+txt(210,31,freq[f]+' kHz',color,19);
      g+=txt(387,31,locked?'수신기 · '+tags[f]:'잡음',color,16,'end');
      // 주파수 눈금. 소리를 끈 사람도 기록된 구간과 재생 위치를 함께 본다.
      g+=line(49,72,371,72,'#6a8797',2);
      for(let i=0;i<=12;i++)g+=line(54+i*26,72,54+i*26,i%4?66:57,ice,2);
      for(let i=0;i<4;i++){
        const x=54+i*104,now=i===f;
        g+=txt(x,101,freq[i]+(tags[i]&&(hasMap||now||i===0&&east||i===3&&west)?' '+tags[i]:''),now?color:ice,16);
        if(now)g+=dot(x,60,10,ink,color)+line(x,50,x,77,color,4);
      }
      g+=box(8,127,404,88,'#10202f','#415a70',8);
      for(let i=0;i<62;i++){
        let a=f===3?3+Math.abs(Math.sin(i*.52)*Math.cos(i*.34))*20:f===0?1:2+5*Math.abs(Math.cos(i*7.5));
        if(f===3&&i>17&&i<22)a=1;
        g+=line(27+6*i,160-a,27+6*i,160+a,locked?color:'#6e8192',3);
      }
      if(f===3)g+=line(start?24:159,133,start?24:159,185,white,3);
      const words=hear&&f===3&&start?'여기는 서문 접수소':hear?source[f]:start?'처음으로 감았다':f===3?'마지막에 멈춘 곳':'재생 대기';
      g+=txt(210,204,words,hear?white:ice,16);
      const bottom='동문 '+(east?'기록 없음':'미확인')+'   /   서문 '+(west?'열두 명':'미확인');
      g+=txt(210,239,bottom,finding()?mint:ice,17);
      return svg(249,g,freq[f]+' kHz '+tags[f]+' '+words+' '+bottom)+
        grid(3,[btn(2,'−2 kHz A'),btn(3,'처음으로 W'),btn(0,'＋2 kHz D'),
          btn(4,'되돌리기'),btn(1,'중간부터 S'),btn(5,finding()?'대조 E':'재생 E')]);
    },
    act(i){
      lab.cue='mtick';
      if(i===4){if(history.length)q=history.pop();lab.feedback='민서 “지금 켜진 쪽부터 들어 보자.”';return;}
      const before=q;
      if(i===5){
        if(finding()){lab.done=true;return;}
        if(q.f===0){
          lab.feedback='민서 “동문은 녹음이 아예 없어. 못 왔다는 뜻은 아니겠지?”';
          q={...q,hear:true,east:true};lab.cue='radioNoise';
        }else if(q.f===3){
          lab.feedback=q.start?'“여기는 서문 접수소. 지금까지 열두 명만 도착했습니다.”':'“…지금까지 열두 명만 도착했습니다.” 민서 “그 앞에 뭐라고 했어?”';
          lab.cue=q.start?'westOpening':'westEnd';
          q={...q,hear:true,west:q.west||q.start};
        }else{
          lab.feedback='지직… 도윤 “그 사이엔 잡음뿐이야. 양 끝 불 들어오는 쪽으로 돌려 봐.”';
          lab.cue='radioNoise';
        }
      }else if(i===2||i===0){
        const f=Math.max(0,Math.min(3,q.f+(i===2?-1:1)));
        if(f===q.f){lab.feedback='다이얼 끝이다. '+lab.hint;return;}
        q={...q,f,start:false,hear:false};
        lab.feedback=f===3?'목소리가 녹음된 구간이 있다. 중간부터 맞춰져 있다.':
          f===0?'표찰에 동문이라고 적혀 있다. 재생 버튼 옆에 불이 들어온다.':'두 수신기 사이에서 잡음이 섞인다.';
      }else if(q.f!==3){
        lab.feedback='녹음을 감을 수 없다. 목소리가 찍힌 쪽으로 맞추자.';return;
      }else{
        q={...q,start:i===3,hear:false};
        lab.feedback=q.start?'처음까지 되감았다. 출처부터 들어 보자.':'방송이 끊긴 부분으로 돌아왔다.';
        lab.cue='tick';
      }
      if(q!==before)history.push(before);
    }
  };
  return lab;
}

export function viaduct(ui,options){
  return options.viaduct==='B'?drawer(ui,options.leftLow?-1:1):receiver(ui,!!options.hasMap);
}
