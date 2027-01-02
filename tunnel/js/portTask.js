// 7일 회랑과 8일 식당. 입력 기록만으로 실험 중간 상태까지 복원한다.
const paper='#f6f1db',muted='#a9c9d6',dark='#0c1d2b',metal='#496875',edge='#86abb9';
const gold='#ffbf6b',cold='#9ceeff',water='#43bbeb',mint='#77f1c7',warn='#ff9578',tape='#2386df';
const curve=(d,c,w,extra='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>';
const polygon=(points,c)=>'<polygon points="'+points+'" fill="'+c+'"/>';
function control(ui,labels,state){
  if(state===2)return ui.grid(1,[ui.btn(2,'<small>3 · E</small>'+labels[2],'fl-on')]);
  return ui.grid(3,labels.map((label,i)=>ui.btn(i,'<small>'+(i+1)+'</small>'+label,state===i?'fl-on':'')));
}
function slip({box,line},x,y){
  return box(x,y,56,28,paper,'#c9c7a6',2)+box(x+5,y-4,21,9,tape,tape,1)+
    line(x+9,y+12,x+44,y+12,metal,2)+line(x+9,y+20,x+32,y+20,metal,2);
}

// 통기구가 닫혀 있고 아래 배수관은 물로 차 있다. 수면 위 압력이 내려가 유출이 곧 멎는다.
function gutter(ui){
  const {svg,box,line,txt,dot}=ui;
  let vent=false,drain=false;
  const empty=()=>vent&&drain;
  return {
    size:3,path:[0,1,2],done:false,
    title:'회랑 빗물통 비우기',
    get goal(){return empty()?'물이 다 빠졌다. 밸브와 마개를 닫고 지붕 빗물을 받자.':
      '저장통을 비워야 창을 타고 흐르는 빗물을 돌려 받을 수 있다.';},
    get hint(){return !vent?'리안 “통이 찌그러져. 물 빠진 만큼 공기가 들어갈 자리가 없잖아.”':
      !drain?'도윤 “윗마개는 열렸어. 이제 아래로 물이 빠질 길도 열어.”':'두 곳을 닫아야 물을 모을 수 있어.';},
    feedback:'도윤 “아래 손잡이는 내가 잡을게. 윗마개 좀 띄워 줄래?”',
    act(i){
      if(i===2){
        if(empty()){this.done=true;return;}
        this.feedback='민서 “아직 찼어. 물이 빠져야 빗물을 받을 수 있어.”';return false;
      }
      if(empty()){this.feedback='통은 비었어. 이제 두 곳을 닫아 두자.';return false;}
      if(i===1)vent=!vent;else drain=!drain;
      this.feedback=empty()?'훅, 하고 공기가 들어가자 물이 쏟아졌다.':'';
      if(!empty())this.feedback=drain?'도윤 “어? 조금 나오다 말았어. 손잡이는 끝까지 열었는데.”':
        vent?'겨울 “윗마개 띄웠어. 도윤아, 아래쪽 열어 봐.”':'똑. 통 안에서 물방울 소리가 들린다.';
    },
    view(){
      const stalled=drain&&!vent,cap=vent?8:38,level=empty()?158:stalled?83:70;
      const status=empty()?'통이 비었다':stalled?'흐름 멈춤':'물이 찼다';
      const state='윗마개 '+(vent?'열림':'닫힘')+', 아래 밸브 '+(drain?'열림':'닫힘')+', '+status;
      let p=box(30,47,184,127,dark,edge,16)+box(36,level,172,168-level,'#145073','#145073',8)
        +line(39,level,205,level,water,3)+box(94,39,54,10,metal,edge,3)
        +box(91,cap-2,60,12,gold,gold,3)+line(112,cap-5,130,cap-5,gold,5);
      if(vent){
        p+=box(104,35,34,20,dark,dark,2);
        for(const x of [111,131])p+=line(x,25,x,58,mint,3)+polygon((x-5)+',54 '+x+',63 '+(x+5)+',54',mint);
      }
      for(let k=0;k<5;k++)p+=line(41,78+17*k,k%2?51:59,78+17*k,muted,2);
      p+=txt(123,128,status,empty()?mint:paper,18)+curve('M199 149 H322 V171',metal,21)
        +curve('M199 149 H322 V171',drain&&empty()?water:dark,10)
        +dot(255,149,16,dark,edge)+line(drain?242:255,drain?149:136,drain?268:255,drain?149:162,gold,7)
        +line(244,177,397,177,edge,3)+txt(321,128,drain?'아래 열림':'아래 닫힘',gold)
        +txt(239,34,'윗마개',muted,15,'start')+txt(391,34,vent?'열림':'닫힘',vent?mint:paper,17,'end')
        +line(237,48,394,48,metal)+txt(317,78,stalled?'통 안 기압 ↓':vent?'바깥 공기 유입':'공기 통로 닫힘',stalled?warn:paper,17)
        +txt(318,100,empty()?'배수 완료':stalled?'몇 방울만':'배수관',muted,15);
      if(stalled)p+=dot(333,169,3,water)+dot(345,172,2,water);
      return svg(189,p,state)+control(ui,[drain?'아래 잠그기':'아래 열기',vent?'마개 내리기':'마개 띄우기','둘 다 닫기'],empty()?2:-1);
    }
  };
}

// 물받이는 양쪽 중 한 곳만 덮는다. 리안은 느린 물줄기 하나를 막을 수 있다.
function galley(ui,reverse){
  const {svg,box,line,txt,dot}=ui;
  const fast=reverse?1:0,placename=['왼쪽','오른쪽'];
  let pan=-1,ice=-1;
  const safe=()=>ice>=0&&pan===fast;
  return {
    size:3,path:[fast,2],done:false,title:'쪽지 쪽으로 새는 물 막기',
    get goal(){return safe()?'마른 길로 가자.':'물받이 하나와 리안의 얼음으로 두 곳에서 새는 물을 막자.';},
    get hint(){return ice!==-1?'얼음이 없는 '+placename[fast]+' 물줄기 아래에 물받이를 놓자.':pan===fast?'센 물줄기는 물받이에 들어가고 있어. 리안에게 남은 한 곳을 부탁해.':
      '5호차에서도 물살이 세면 얼음이 떨어졌어. '+placename[fast]+' 굵은 물줄기를 물받이로 받자.';},
    feedback:'리안 “한 군데만 얼릴 수 있어. 너 물받이 좀 밀어 줄래?”',
    act(i){
      if(i<2){
        pan=i;
        this.feedback=safe()?'두 곳 모두 물이 멎었다.':ice===i?'리안 “거긴 이미 막았어. 물받이는 반대쪽으로!”':
          '물받이가 '+placename[i]+' 배수구 위에 걸렸다. 반대쪽 물은 아직 식판 밑으로 흐른다.';
      }else if(ice!==-1){this.feedback='리안 “이쪽은 이미 얼었어. 물받이를 굵은 물줄기 밑으로!”';return false;}
      else if(pan>=0&&pan!==fast){this.feedback='탁! 얇은 얼음이 떨어졌다. 리안 “이쪽은 물살이 너무 세. 자리 바꾸자!”';return false;}
      else{
        ice=1-fast;
        this.feedback=pan<0?'리안 “가는 쪽은 막았어. 나머지는 네가 받아 줘!”':'리안 “한 방울도 안 새. 손 떼도 되겠어.”';
      }
      this.done=safe();
    },
    view(){
      const x=[72,348],c=pan<0?210:x[pan];
      let p=box(9,9,402,192,dark,metal,10)+box(19,153,382,37,'#224051',metal,4);
      const state=[];
      for(let k=0;k<2;k++){
        const big=fast===k,here=x[k],caught=pan===k,solid=ice===k;
        const flow=solid?'얼음':big?'센 물살':'약한 물살';
        const f=solid?'얼음':caught?'물받이':'식판 쪽';
        state.push(placename[k]+' '+flow+', '+f);
        p+=curve('M'+(here+(k?48:-48))+' 35 H'+here+' V58',metal,19)+
          box(here-14,47,28,13,edge,edge,3)+txt(here+(k?-36:36),34,flow,big?gold:cold,17,k?'end':'start');
        if(solid)p+=polygon((here-14)+',60 '+(here-8)+',83 '+(here+15)+',71 '+(here+13)+',60',cold);
        else{
          const stop=caught?125:157;
          p+=line(here,63,here,stop,water,big?13:5);
          if(big)for(const sign of [-1,1])p+=line(here+sign*5,69,here+sign*13,stop-1,cold,2);
          if(!caught)p+=curve('M'+here+' 157 Q'+here+' 170 '+(here+(k?-23:23))+' 170 H'+(k?251:169),water,6)+
            polygon(k?'249,162 236,170 249,178':'171,162 184,170 171,178',cold);
        }
        p+=txt(here,182,f,caught||solid?mint:paper,15);
      }
      p+=box(171,64,78,31,'#e4e5db',edge,6)+box(180,69,60,21,metal,edge,3)+txt(210,85,'식판',paper,14);
      p+=polygon((c-48)+',113 '+(c+48)+',113 '+(c+32)+',148 '+(c-32)+',148',gold)
        +box(c-40,118,80,10,pan<0||pan===ice?metal:water,metal,4)+txt(c,143,'물받이',dark,15)
        +slip(ui,182,160);
      return svg(212,p,state.join('. '))+control(ui,['왼쪽에 놓기','오른쪽에 놓기','리안과 얼리기'],pan);
    }
  };
}

// 쪽지 위로 누르는 식판은 오른쪽 끝에 있다. 겨울이 아래로 누르고 도윤이 받침을 고정한다.
function serving(ui){
  const {svg,box,line,txt,dot}=ui;
  const at=n=>74+n*34;
  let pos=4,up=false;
  const effort=()=>20*pos,load=()=>40*(8-pos);
  return {
    size:3,path:[1,1,2,2],done:false,title:'식판 아래 쪽지 꺼내기',
    get goal(){return up?'도윤이 받치는 동안 민서가 쪽지를 꺼낼 수 있다.':'받침을 옮기고 지렛대의 왼쪽 끝을 눌러 오른쪽 식판을 들자.';},
    get hint(){return up?'이제 종이를 빼낼 수 있어.':'받침을 식판에 가까이 둘수록 네 쪽이 길어져. 힘에 받침까지의 거리를 곱해 봐.';},
    feedback:'도윤 “나 이제 잡을 수 있어. 받침 어디에 둘까?”',
    act(i){
      if(up){
        if(i!==2){this.feedback='도윤 “지금 옮기면 다시 떨어져. 일단 쪽지부터!”';return false;}
        this.done=true;return;
      }
      if(i!==2){
        const to=pos+(i?1:-1);
        if(to<1||to>7){this.feedback='받침이 판 끝에 닿았다.';return false;}
        pos=to;this.feedback='도윤 “여기 잡았어. '+(effort()>load()?'겨울아, 지금 눌러 봐!”':'조금 더 옮길까?”');return;
      }
      if(effort()<=load()){
        this.feedback='판이 꿈쩍도 안 한다. 도윤 “내가 식판 쪽으로 더 붙을까?”';return false;
      }
      up=true;this.feedback='도윤 “내가 고정했어. 민서야, 네 쪽으로 당겨!”';
    },
    view(){
      const x=at(pos),y=130,angle=up?-9:0;
      const turn=(n)=>' transform="rotate('+n+' '+x+' '+y+')"';
      const eq=(force,n)=>force+' × '+n+' = '+force*n;
      const aria='왼쪽 힘 20 N, 받침까지 '+pos+'칸. 오른쪽 식판 40 N, 받침까지 '+(8-pos)+'칸. '+
        (up?'식판이 들렸다.':'쪽지가 끼었다.');
      let p=box(8,7,194,40,dark,edge)+box(218,7,194,40,dark,edge)
        +txt(105,33,eq(20,pos),effort()>load()?mint:paper,18)+txt(315,33,eq(40,8-pos),gold,18);
      p+=box(9,181,402,12,metal,edge,3)+box(310,157,84,24,metal,metal,4)+slip(ui,328,132);
      p+=polygon((x-22)+',179 '+x+',130 '+(x+22)+',179',gold)+dot(x,y+4,6,dark,gold);
      let arm=box(58,117,305,13,metal,edge,4);
      for(let n=0;n<=8;n++)arm+=line(at(n),119,at(n),127,n===pos?gold:paper,n===pos?5:2);
      for(let n=0;n<4;n++)arm+=box(308,106-9*n,76,8,n%2?edge:metal,paper,3);
      arm+=txt(346,74,'식판 40 N',gold,15)+line(74,88,74,105,mint,5)+polygon('64,103 84,103 74,116',mint)
        +txt(74,76,'누르기 20 N',mint,15);
      p+='<g'+turn(angle)+'>'+arm+'</g>'+txt(x,209,'받침',gold,15)
        +txt(361,209,'쪽지',paper,15);
      return svg(217,p,aria)+control(ui,['← 받침','받침 →',up?'쪽지 꺼내기':'판 누르기'],up?2:-1);
    }
  };
}
export function portTask(ui,options){
  if(options.port==='gutter')return gutter(ui);
  if(options.port==='galley')return galley(ui,options.lift);
  return serving(ui);
}
