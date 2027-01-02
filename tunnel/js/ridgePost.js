// 고갯마루 초소. 발전기와 통행 사진은 같은 전원으로 이어진다.
const dark='#102436',white='#f5f4e9',lime='#7bf3cd',blue='#81d8ff',gold='#ffcb6c',red='#ff9c85',edge='#55778b';
const path=(d,c,w=2,fill='none')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" stroke-linecap="round" stroke-linejoin="round"/>';
const group=(x,y,v=1)=>'<g transform="translate('+x+' '+y+') scale('+v+')">';
const end='</g>';

// 열린 벨트의 두 직선 구간과 두 바퀴에 감긴 원호의 길이를 더한다.
// 손잡이 바퀴는 반지름이 18과 36인 두 단, 발전기 풀리는 18이다.
const idle=18,shaft=[152,180,209,238];
function belt(R,D){
  const a=Math.asin((R-idle)/D),c=Math.cos(a),s=Math.sin(a);
  return {a,c,s,len:2*D*c+Math.PI*(R+idle)+2*a*(R-idle)};
}
const length=belt(36,180).len;
function drive(q){
  const R=q.big?36:18,D=shaft[q.rail],{a,c,s,len}=belt(R,D);
  const slack=length-len,fit=Math.abs(slack)<2;
  return {R,D,c,s,slack,fit,turns:fit?R/idle:0};
}
function generatorView(ui,q){
  const {svg,box,txt,line,dot}=ui,{R,D,c,s,slack,fit,turns}=drive(q);
  const x=78,y=107,X=x+D,Y=turns===2&&q.test;
  let g=box(1,1,418,239,dark,edge,12);
  const note=fit?'벨트가 팽팽하다':slack>0?'벨트가 처졌다':'벨트 길이가 모자란다';
  g+=txt(16,25,note,fit?lime:gold,17,'start')+txt(404,25,'전원 기준  2바퀴',white,16,'end');
  g+=line(196,156,351,156,edge,7);
  for(const d of shaft)g+=dot(x+d,156,5,d===D?gold:dark,edge);
  g+=box(X-6,y,12,43,edge,white,2)+box(X-15,148,30,14,gold,dark,2);
  g+=dot(x,y,36,q.big?'#885d32':'#213e51',q.big?gold:edge)+dot(x,y,18,q.big?'#213e51':'#885d32',q.big?edge:gold);
  g+=dot(X,y,18,'#294d5e',blue);
  const sag=Math.min(48,Math.max(0,slack)*.67);
  if(slack>=-2){
    const u=x+R*s,v=X+idle*s;
    g+=path('M'+u+' '+(y-R*c)+'L'+v+' '+(y-idle*c)+'A18 18 0 0 1 '+v+' '+(y+idle*c)+
      'Q'+(x+D*.48)+' '+(y+R+sag)+' '+u+' '+(y+R*c)+'A'+R+' '+R+' 0 '+(R===idle?0:1)+' 1 '+u+' '+(y-R*c),fit?lime:gold,4);
  }else{
    g+=path('M'+(X-27)+' '+(y-14)+'Q'+(x+D*.5)+' '+(y-23)+' '+x+' '+(y-R)+'A'+R+' '+R+' 0 0 0 '+x+' '+(y+R)+'L'+(X-35)+' '+(y+19),red,4);
    g+=path('M'+(X-28)+' 97l11 17m-11 0 11-17',red,3);
  }
  // 시험 한 번에 실제 회전비만큼 돌아간다. 회전 수와 전원등은 동작 줄이기에서도 남긴다.
  const moving=q.test&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const spin=(cx,n,shape)=>!moving||!n?shape:'<g>'+shape+
    '<animateTransform attributeName="transform" type="rotate" from="0 '+cx+' '+y+'" to="'+(360*n)+' '+cx+' '+y+'" dur="1.25s" fill="freeze"/></g>';
  g+=spin(X,turns,line(X-12,y-8,X+12,y+8,white,3)+dot(X+11,y+7,4,gold,dark));
  g+=spin(x,1,line(x,y,x-28,y-27,white,6)+dot(x-28,y-27,8,gold,dark)+dot(x,y,6,white,dark));
  g+=path('M'+(X+18)+' 107H384V78',Y?lime:edge,3)+box(361,47,45,31,Y?'#306555':'#294252',edge,3)+dot(383,62,9,Y?lime:dark,white);
  g+=txt(x,183,'손잡이 · '+(q.big?'큰 홈':'작은 홈'),gold,16)+txt(292,183,'발전기 위치 '+(q.rail+1)+'/4',blue,16);
  g+=box(13,194,394,35,'#183b4d','#183b4d',4);
  g+=txt(210,218,q.test?'손잡이 1바퀴   →   발전기 '+(fit?turns+'바퀴':slack>0?'헛돎':'연결 안 됨'):'손잡이를 돌려 전원등 확인',Y?lime:white,18);
  return svg(240,g,note+'. '+(q.big?'큰 홈':'작은 홈')+'. '+(q.test?'발전기 '+turns+'바퀴.':'시험 전.'));
}
export function dynamo(ui){
  const {grid,btn}=ui;
  const begin={big:false,rail:0,test:false},stack=[begin],now=()=>stack.at(-1);
  const first='리안 “물에 젖은 배터린 빼놨어. 저 손발전기로 통행 기록부터 켜 보자.”';
  const lit=q=>q.test&&drive(q).turns===2;
  return {title:'초소 손발전기',size:6,path:[0,1,3,5],feedback:first,
    get goal(){return lit(now())?'리안에게 손잡이 건네기':'손잡이 한 바퀴로 발전기 두 바퀴 돌리기';},
    get hint(){
      const q=now(),d=drive(q);
      if(lit(q))return '리안이 계속 돌려야 기록을 끝까지 볼 수 있어.';
      if(d.slack < -2)return '바퀴 사이가 너무 멀어. 발전기를 왼쪽으로 옮겨 봐.';
      if(!d.fit)return '벨트가 미끄러지지 않게 발전기를 오른쪽으로 밀어 봐.';
      if(!q.big)return '같이 한 바퀴 돌면 큰 바퀴가 벨트를 더 멀리 끌어. S로 큰 홈에 걸어 봐.';
      return '팽팽해졌어. W로 시험하고 오른쪽 전원등을 봐.';
    },
    act(i){
      const p=now(),q={...p};
      if(i===4){if(stack.length>1)stack.pop();this.feedback=stack.length===1?first:'한 동작 전으로 돌아왔다.';return;}
      if(i===5){
        if(!lit(q)){this.feedback='전원등이 꺼져 있어. 손잡이로 발전기가 몇 바퀴 도는지 먼저 보자.';return;}
        this.done=true;this.receipt={fact:'postPower',memory:'큰 홈에 벨트를 걸어 리안에게 손잡이를 넘겼다.'};return;
      }
      if(i===3){
        const d=drive(q);q.test=true;
        this.feedback=!d.fit?(d.slack>0?'손잡이만 돌아간다. 벨트가 미끄러졌다.':'벨트가 발전기까지 닿지 않는다.'):
          d.turns===1?'두 바퀴가 같은 크기라 같이 한 번만 돌았어. 불이 약해.':'전원등이 켜졌다. 화면에 학생 둘이 잠깐 보인다!';
        if(!p.test)stack.push(q);
        return;
      }
      if(i===1)q.big=!p.big;
      else if(i===0||i===2)q.rail+=i===0?1:-1;
      else return false;
      if(q.rail<0||q.rail>=shaft.length){this.feedback='받침이 레일 끝에 닿았다.';return;}
      q.test=false;stack.push(q);const d=drive(q);
      this.feedback=d.fit?'벨트가 두 바퀴 둘레를 빈틈없이 감쌌다.':d.slack>0?'아래쪽 벨트가 늘어진다.':'바퀴가 멀어져 벨트가 풀렸다.';
    },
    view(){
      const q=now();
      return generatorView(ui,q)+grid(3,[btn(2,'← 좁혀 A'),btn(3,'돌리기 W'),btn(0,'벌려 D →'),btn(4,'한 동작 전'),btn(1,q.big?'작은 홈 S':'큰 홈 S'),btn(5,'건네기 E',lit(q)?'fl-on':'')]);
    }
  };
}
