// 숙직실에 들어온 전화와 복도 녹음은 시작 시각이 다르다.
// 명료한 한쪽에서만 들리는 부분과, 양쪽 모두에 녹음된 종·충격음을 구분한다.
const ink='#0d1b2b',paper='#fff7e7',faint='#a9c2d1',aqua='#78e4d0',gold='#ffcd7d',red='#ffa897';
const bell=['딩','쾅'],parts=['침대가','두 대 있어요.','옷장이 넘어져서','문이 안 열려요.','창가 침대 밑에','빨간 게 움직여요.'];
const onTop=[true,false,false,true,true,false];
const x=i=>74+i*35;
const label=n=>'20'+(n+1)+'호';
const cues=['전화','복도'];
export function lodgeCall(ui,staff=false){
  const {svg,line,box,txt,dot,btn,grid}=ui;
  const delay=staff?-2:2;
  const undo=[];
  let q={heard:0,offset:delay,scene:0,room:1,wrong:-1},msg='도윤 “말이 중간중간 끊겨. 잠깐, 복도 비상벨에도 같은 통화가 녹음됐어.”';
  const next=(state,text,cue='mtick')=>{
    undo.push({q,msg});if(undo.length>48)undo.shift();
    q={...q,...state};msg=text;game.cue=cue;
  };
  function goal(){
    if(q.scene)return '로봇을 보낼 방을 평면도에 표시하기';
    if(q.heard!==3)return q.heard===1?'복도 녹음도 확인하기':q.heard===2?'전화 녹음도 확인하기':'같은 순간을 담은 두 녹음 비교하기';
    return q.offset?'아래 줄을 옮겨 딩과 쾅 맞추기':'이어진 문장 재생하기';
  }
  function hint(){
    if(q.scene)return '침대가 둘뿐이고 옷장이 문 바로 앞에 넘어진 방을 찾아. 빨간 건 창가 쪽이야.';
    if(q.heard!==3)return 'W는 전화, S는 복도 녹음이야. 종소리와 쾅 소리가 양쪽에 모두 남았어.';
    return q.offset?'복도 녹음을 '+(q.offset>0?'왼쪽으로':'오른쪽으로')+' 옮겨 봐. ‘딩’끼리, ‘쾅’끼리 세로로 나란히 오면 돼.':'둘을 겹쳐서 들어 보자. E로 재생해.';
  }
  function recording(){
    const ready=q.heard===3,match=ready&&!q.offset;
    let s=box(0,0,420,228,ink,ink,9)+txt(16,24,'야간 당직   /   두 녹음',paper,16,'start')+
      txt(405,24,match?'시각 일치':ready?'아래 줄 이동':'재생 대기',match?aqua:gold,15,'end');
    for(const i of [0,1]){
      const y=76+i*80,seen=q.heard&(1<<i),color=i?gold:aqua;
      s+=box(8,y-35,404,72,'#152d3e','#254455',6)+txt(17,y-13,cues[i],color,14,'start');
      if(!seen){s+=txt(210,y+9,'▶  '+cues[i]+' 녹음 확인',faint,16);continue;}
      const gap=i?q.offset:0;
      for(let n=0;n<9;n++){
        const u=x(n+gap);
        if(u<45||u>401)continue;
        const strike=n===2?0:n===6?1:-1,j=[0,1,-1,2,3,4,-1,5,-1][n];
        const noise=strike<0&&(j<0||onTop[j]!==!i);
        if(strike>=0){
          s+=box(u-17,y-30,34,59,match?'#1c564e':'#293643',match?aqua:paper,4)+txt(u,y-10,bell[strike],paper,15);
        }
        for(let m=0;m<7;m++){
          const h=strike>=0?(strike?[16,5,12,6,11,3,2]:[17,13,9,6,4,3,2])[m]:noise?1.3:3+9*Math.sin((n+2)*(m+1))**2;
          s+=line(u-12+m*4,y+9-h,u-12+m*4,y+9+h,noise?'#546c7a':strike>=0?paper:color,2);
        }
      }
    }
    if(match)for(const i of [2,6])s+=line(x(i),105,x(i),126,aqua,2);
    s+=txt(210,217,'점선은 녹음이 끊긴 부분',faint,14);
    const positions=i=>'딩 '+(3+i)+'칸, 쾅 '+(7+i)+'칸.';
    return svg(228,s,'전화 '+(q.heard&1?positions(0):'재생 전.')+' 복도 '+(q.heard&2?positions(q.offset):'재생 전.'));
  }
  function plan(){
    let s=box(0,0,420,246,ink,ink,9)+txt(210,24,'침대 두 대   /   문 앞에 넘어진 옷장',paper,16);
    for(let j=0;j<3;j++){
      const a=11+136*j,selected=j===q.room,edge=q.wrong===j?red:selected?gold:faint;
      s+=box(a,39,126,153,'#1e3547',edge,4)+line(a+10,40,a+49,40,'#95e2ee',5);
      for(const side of (j===0?[0]:[0,1])){
        const l=a+10+69*side;
        s+=box(l,54,37,64,'#688699',ink,4)+box(l+3,57,31,15,paper,ink,4)+
          box(l+3,78,31,36,'#416482','none',3)+line(l+4,83,l+33,83,aqua);
      }
      // 문 오른쪽 벽에 서 있는 옷장과, 문을 가로막은 옷장.
      const standing=j===1;
      const cx=standing?a+95:a+15,cy=standing?121:123,w=standing?22:26,h=standing?59:66;
      s+=box(cx,cy,w,h,'#99694d','#ffd39c',2)+line(cx+w/2,cy+2,cx+w/2,cy+h-2,'#573e35')+
        dot(cx+w/2+5,cy+h/2,2,paper)+dot(cx+w/2-5,cy+h/2,2,paper);
      s+=line(a,135,a,176,ink,5)+line(a+1,135,a+(standing?39:8),standing?148:175,edge,4);
      if(!standing)s+=line(cx+4,cy+6,cx+22,cy+59,'#ecd0a1',2);
      s+=txt(a+63,216,label(j),edge,17);
      if(selected)s+=line(a+39,227,a+87,227,gold,4)+dot(a+63,238,4,gold);
    }
    return svg(246,s,'201호 침대 하나, 옷장 넘어짐. 202호 침대 둘, 옷장 서 있음. 203호 침대 둘, 옷장이 문을 막음. 선택 '+label(q.room));
  }
  function listen(i){
    const line=parts.map((t,n)=>onTop[n]===!i?t:'…').join(' ').replace(/… …/g,'…');
    next({heard:q.heard|(1<<i)},cues[i]+'  “'+line+'”',i?'hallPlayback':'deskPlayback');
  }
  const game={title:'야간 당직의 전화',size:6,path:[3,1,delay>0?2:0,delay>0?2:0,5,0,5],
    get goal(){return goal();},get feedback(){return msg;},get hint(){return hint();},
    view(){
      const sheet=q.scene;
      return (sheet?plan():recording())+grid(3,[
        btn(2,sheet?'← 이전 방 A':'← 이동 A'),btn(3,sheet?'단서 W':'전화 W',q.heard&1&&!sheet?'fl-on':''),btn(0,sheet?'다음 방 D →':'이동 D →'),
        btn(4,'한 동작 전'),btn(1,sheet?'다시 듣기 S':'복도 S',q.heard&2&&!sheet?'fl-on':''),btn(5,sheet?'표시 E':'합치기 E',sheet||q.heard===3&&!q.offset?'fl-on':'')]);
    },
    act(i){
      this.cue=null;
      if(i===4){
        if(!undo.length){msg='첫 녹음부터 다시 확인할 수 있어.';return;}
        ({q,msg}=undo.pop());return;
      }
      if(q.scene){
        if(i===3||i===1){next({},i===3?'민서 “침대가 하나뿐인 방은 아냐. 옷장이 문을 막았댔어.”':parts.join(' '),i===1?'deskPlayback':'tick');return;}
        if(i===5){
          if(q.room===2){this.done=true;return;}
          next({wrong:q.room},q.room?'리안 “여긴 문이 멀쩡히 열려. 녹음에서 옷장이 어떻게 됐댔지?”':'민서 “여긴 침대가 하나야. 두 대 있는 방이랬어.”','creak');return;
        }
        const room=Math.max(0,Math.min(2,q.room+(i===2?-1:1)));
        next({room},label(room)+' 입구. '+(room===1?'옷장이 벽 쪽에 서 있다.':'문 안쪽을 옷장이 막고 있다.'));return;
      }
      if(i===1||i===3){listen(i===1?1:0);return;}
      if(q.heard!==3){msg=hint();return;}
      if(i===5){
        if(q.offset){msg='딩, 딩… 종이 두 번 울려. 두 줄이 아직 어긋나 있어.';this.cue='hallPlayback';return;}
        next({scene:1},'야간 당직 “'+parts.join(' ')+'”','deskPlayback');return;
      }
      const offset=Math.max(-2,Math.min(2,q.offset+(i===2?-1:1)));
      next({offset},offset?'아래쪽이 '+(offset>0?'늦어.':'빨라.')+' 종이 같은 칸에 와야 해.':'도윤 “이제 한 번씩만 들려. 안 들리던 말도 이어지겠다.”');
    }};
  return game;
}
