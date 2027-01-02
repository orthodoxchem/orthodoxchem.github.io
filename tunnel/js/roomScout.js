// 산장 끝방. 로봇이 문으로 복귀하기 전까지 방 안 사진은 화면에만 보인다.
// 판정, 전력, 카메라 빛의 위치를 입력 이력으로 복원한다.
export function roomScout({svg,line,txt,box,dot,note,grid,btn,dx,dy}){
  const walls=['...#...','.#.#.#.','.#...#.','...#...'];
  const initial={x:0,y:2,scan:0,view:0,angle:0,seen:0,power:26};
  const past=[initial],read=()=>past.at(-1);
  const left='#81edd5',lamp='#ffcf80',fog='#97bac9',dark='#0b1924',light='#e0f0ed';
  const bed=s=>s.y===0?(s.x===1?1:s.x===5?2:0):0;
  const inspect=s=>!!(bed(s)&&!(s.scan&bed(s)));
  const seen=s=>[1,2,4].filter(bit=>s.seen&bit).length;
  const goHome=s=>s.x===0&&s.y===2;
  const bedName=k=>k===1?'창가':'안쪽';
  const start='도윤 “창가 침대 밑에 빨간 게 움직여!”　방향키나 WASD로 이동 · E로 비추기';
  const ray=(s,i)=>s.seen&(1<<i);
  const lamps=s=>[-1,0,1].map((v,i)=>dot(185+25*i,174,6,ray(s,i)?left:dark,s.angle===v?lamp:fog)).join('');
  function camera(s){
    const x=210+s.angle*125,first=s.view===1;
    let body=box(2,2,416,190,dark,'#2c5269',12);
    // 침상 가장자리와 바닥의 원근은 고정하고, 보는 방향에 따라 조명과 반사만 옮긴다.
    body+=`<path d="M23 146L78 92H342L397 146Z" fill="#203343"/>`;
    for(let i=-2;i<=2;i++)body+=line(210+i*49,93,210+i*81,146,'#304959',1);
    body+=box(17,30,386,15,'#506677','#8196a3',3)+box(20,19,380,15,first?'#507381':'#53668b','#9babaf',6);
    for(const u of [30,378])body+=box(u,44,11,94,'#436073','#879ba7',2);
    for(const u of [66,346])body+=box(u,44,8,51,'#344b5b','none',1);
    if(first){
      // 창문 쪽 바람이 들어올 때 두 가닥이 같이 흔들린다.
      body+=box(51,46,69,31,'#759db3','#8cbecb',2)+line(86,47,86,76,dark,3);
      for(let i=0;i<2;i++)body+=`<path d="M${91+14*i} 45 Q${64+14*i} 81 ${101+14*i} 125" stroke="${i?'#96505b':'#f47569'}" stroke-width="${i?6:14}" fill="none"><animateTransform attributeName="transform" type="rotate" values="-6 90 45;5 90 45;-6 90 45" dur="1.8s" repeatCount="indefinite"/></path>`;
      body+=box(318,103,42,17,'#92bec7','#498596',6)+box(346,104,7,15,'#7292b6','none',1);
    }else{
      body+=box(58,111,48,13,'#617687',fog,5)+line(64,109,82,101,fog,4);
      body+='<g transform="rotate(-11 328 116)">'+box(295,94,67,46,'#eee5cd','#c4b395',1)+
        box(299,97,59,32,'#37647b','none',1)+line(303,103,342,103,'#cce9b9',3);
      for(let i=0;i<5;i++)body+=dot(306+i*10,115,3.5,'#f2bd9f')+line(306+i*10,121,306+i*10,127,i===2?'#d8894d':'#93acd1',7);
      body+='<path d="M350 127L362 127L349 139Z" fill="#b4aa90"/></g>';
    }
    body+='<defs><radialGradient id="scoutLamp" gradientUnits="userSpaceOnUse" cx="'+x+'" cy="99" r="135"><stop offset="0%" stop-color="#c3e4ef" stop-opacity=".08"/><stop offset="35%" stop-color="#c3e4ef" stop-opacity=".12"/><stop offset="63%" stop-color="#020912" stop-opacity=".74"/><stop offset="100%" stop-color="#020912" stop-opacity=".93"/></radialGradient></defs>'+
      '<rect x="13" y="15" width="394" height="137" fill="url(#scoutLamp)" rx="8"/>';
    if(!first&&s.angle===1&&s.seen===7)for(const sign of [-1,1]){
      const X=335+sign*34;
      body+=line(X+sign*15,153,X,136,dark,12)+line(X+sign*15,153,X,136,left,6)+line(X,136,X,122,left,6);
    }
    body+=txt(26,34,bedName(s.view)+' 침대',light,15,'start')+lamps(s)+txt(389,179,seen(s)+' / 3',fog,14,'end');
    for(const a of [-1,1])for(const b of [-1,1]){
      const X=x+a*48,Y=96+b*39;
      body+=line(X,Y,X-a*12,Y,lamp,2)+line(X,Y,X,Y-b*12,lamp,2);
    }
    return svg(196,body,bedName(s.view)+' 침대 아래. '+['왼쪽','가운데','오른쪽'][s.angle+1]+' 조명. 확인 '+seen(s)+'곳.');
  }
  function plan(s){
    let out='';
    const X=x=>42+x*56,Y=y=>44+y*40;
    for(let j=0;j<4;j++)for(let i=0;i<7;i++){
      const x=X(i),y=Y(j),wall=walls[j][i]==='#';
      out+=box(x-26,y-18,52,36,wall?'#394b58':'#102b3b',wall?'#506674':'#264957',4);
      if(wall)for(let k=0;k<3;k++)out+=line(x-19+k*13,y+10,x-6+k*13,y-10,'#60717a',3);
    }
    for(const [x,k] of [[1,1],[5,2]]){
      const color=s.scan&k?left:lamp;
      out+=box(X(x)-45,1,90,22,'#183749',color,5)+txt(X(x),17,bedName(k)+' 침대',color,15);
      out+=dot(X(x),44,12,color)+txt(X(x),50,s.scan&k?'✓':'↓',dark,17);
    }
    out+=txt(X(0),Y(2)+6,'문',left,15);
    out+='<polyline points="'+past.map(p=>X(p.x)+','+Y(p.y)).join(' ')+'" stroke="'+left+'" stroke-width="2" stroke-dasharray="4 4" fill="none"/>';
    const x=X(s.x),y=Y(s.y);
    if(s.scan&2)out+=box(x+9,y-11,13,16,'#f3eccc',dark,1)+box(x+11,y-10,9,10,'#508199',fog,1);
    if(s.x!==0||s.y!==2)out+=box(2,Y(2)-14,13,28,left,'none',2);
    for(const i of [-1,1])out+=box(x+i*14-3,y-11,6,22,dark,fog,3);
    out+=box(x-11,y-11,22,22,s.scan===3?lamp:left,light,4)+dot(x,y,7,dark)+dot(x-2,y-2,2,light);
    return svg(189,out,'로봇 '+(s.y+1)+'행 '+(s.x+1)+'열. 왼쪽 문으로 돌아오기. 창가 1행 2열, 안쪽 1행 6열.');
  }
  const canGrab=s=>s.view!==2||s.angle===1;
  const ready=s=>s.view?s.seen===7&&canGrab(s):inspect(s);
  return {
    size:6,title:'끝방 수색 로봇',
    get goal(){const s=read();return s.view?s.seen===7?(s.view===1?'사람은 없다. 창가를 확인했다고 표시하자.':canGrab(s)?'사진이 집게 사이에 들어왔어. E로 집어 줘.':'오른쪽 사진으로 빛을 돌려 집게를 맞추자.'):'좌우로 빛을 돌려 침대 밑을 끝까지 확인하자.':
      s.scan===3?'사진을 가지고 왼쪽 문으로 돌아오자.':inspect(s)?bedName(bed(s))+' 침대 앞이야. 카메라를 낮추자.':
      s.scan?bedName(3-s.scan)+' 침대도 확인하자.':'두 침대 앞의 노란 원까지 로봇을 보내자.';},
    get hint(){const s=read();return s.view?'가운데 불빛을 기준으로 왼쪽 한 번, 오른쪽 두 번. 세 불이 켜지면 E.':'침대 바로 아래의 원에서 E로 카메라를 내려. 오른쪽 방은 가운데 통로를 지나야 해. 전력이 부족하면 되돌리기로 복구할 수 있어.';},
    path:[3,3,0,5,2,0,0,5,0,1,1,0,0,3,3,0,5,2,0,0,5,2,1,1,2,2,1,2,2,3],
    feedback:start,
    act(i){
      if(i===4){
        if(past.length===1){this.feedback='출발점이야.';return false;}
        past.pop();this.feedback='한 동작 전으로 돌아왔다.';return;
      }
      const s={...read()};
      if(s.view){
        if(i===5&&ready(s)){
          this.feedback=s.view===1?'도윤 “커튼 끈이었어. 창틈에서 바람이 들어와.”':'민서 “오른쪽에 우리 반 사진이야. 로봇 앞 집게로 가져와 줘.” 집게가 모서리를 잡았다.';
          s.scan|=s.view;s.view=0;s.seen=0;s.angle=0;
        }else if(i===0||i===2){
          s.angle=Math.max(-1,Math.min(1,s.angle+dx[i]));s.seen|=1<<(s.angle+1);
          this.feedback=(s.view===1?['창문이 조금 열렸다. 붉은 끈이 흔들린다.','가운데엔 아무도 없다.','옆으로 누운 건 물병이다.']:
            ['운동화가 한 짝 있다.','이쪽도 아무도 없다.','종이 모서리가 접혔다. 사진 한 장이다.'])[s.angle+1];
        }else{this.feedback=s.seen===7?'집게를 오른쪽 사진 앞에 맞춰 봐.':'아직 어두운 쪽으로 빛을 돌려 보자.';return false;}
      }else if(i===5){
        if(!inspect(s)){this.feedback=this.goal;return false;}
        s.view=bed(s);s.seen=2;s.angle=0;this.feedback='가운데는 비었어. 양쪽 구석도 비춰 줘.';
      }else{
        const x=s.x+dx[i],y=s.y+dy[i];
        if(!s.power){this.feedback='전력이 떨어졌다. 되돌리기로 돌아가자.';return false;}
        if(walls[y]?.[x]!=='.'){this.feedback=walls[y]?.[x]==='#'?'가구가 막고 있어. 짙은 바닥 쪽으로 돌아가자.':'벽이야. 방 안쪽으로 방향을 돌리자.';return false;}
        s.x=x;s.y=y;s.power--;
        this.done=goHome(s)&&s.scan===3;
        this.feedback=inspect(s)?'여기서 E로 침대 아래 보기.':goHome(s)&&!this.done?'아직 확인하지 못한 침대가 있어.':!s.power?'전력이 다 됐다. 갈림길까지 되돌려 보자.':s.scan&2?'사진을 집게에 물고 있다.':'물에 젖은 바닥을 바퀴가 긁는다.';
      }
      past.push(s);
    },
    view(){
      const s=read(),key=s.view?(s.view===2&&ray(s,2)?'사진 집기':'확인 기록'):'아래 보기';
      const keys=(s.view?[2,0]:[2,3,1,0]).map(d=>btn(d,(s.view?'비추기 ':'')+['→','↓','←','↑'][d],'fl-on',['오른쪽','아래','왼쪽','위'][d]));
      return note('창가 '+(s.scan&1?'✓':'○')+'　안쪽 '+(s.scan&2?'✓':'○'),'이동 전력 '+s.power+' / 26')+
        (s.view?camera(s):plan(s))+grid(keys.length,keys)+
        grid(2,[btn(5,key+' E',ready(s)?'fl-warn':''),btn(4,'되돌리기')]);
    }
  };
}
