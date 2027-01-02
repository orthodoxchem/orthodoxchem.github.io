// 열람대 발받침. 수면과 평행한 이동 레일 위에서 바닥의 한 점을 바라본다.
// 굴절 법칙 n₁sinθ₁=n₂sinθ₂에 맞는 경계점을 찾는다. 점선은 공기 중 광선을 바닥까지 연장한 선이다.
export function sightPoint(eye,object,air,water){
  let min=Math.min(eye,object),max=Math.max(eye,object);
  for(let j=0;j<30;j++){
    const m=(min+max)*.5,a=m-eye,b=object-m;
    if(a/Math.hypot(a,air)>(4/3)*b/Math.hypot(b,water))max=m;else min=m;
  }
  const edge=(min+max)*.5;
  return {edge,guess:edge+(edge-eye)*water/air};
}
export function readingPool({svg,line,box,dot,txt,grid,btn},stamp){
  const dark='#091d2a',cream='#eff9f6',grey='#98b6c7',mint='#7cf1d2',gold='#ffbd63',pink='#ff9883',sky='#80daff';
  const stack=[{stage:0,rail:stamp?6:0,trace:false,side:0,raised:false}];
  const read=()=>stack.at(-1),step=stamp?2:0;
  const target=stamp?2:4,foot=stamp?1:-1; // 같은 열람대를 파도 쪽에서 보면 좌우가 바뀐다
  const x=i=>84+42*i,light=x(target);
  const stageName=s=>s.stage===0?'물속 받침':s.stage===1?'끌어 올리기':'열람대 다리';
  const dir=d=>d<0?'왼쪽':'오른쪽';
  const straight=s=>s.rail===target;
  const sight=s=>sightPoint(x(s.rail),light,82,85);
  function goal(s){
    if(s.stage===0)return straight(s)?'곧게 선 빛을 따라 겨울의 힘으로 받침 띄우기':'받침에서 온 빛이 수면에 수직이 되도록 눈 옮기기';
    if(s.stage===1)return '수면에 띄운 받침을 리안에게 건네기';
    if(s.done)return '녹음 카드를 읽을 수 있다.';
    if(!s.side)return '구슬이 굴러간 쪽 다리 고르기';
    return s.raised?(s.side===foot?'수평이 됐다. 빈틈에 받침 끼우기':'더 기울었다. 내려놓고 반대쪽 보기'):'겨울의 힘으로 선택한 다리를 조금 들기';
  }
  function hint(s){
    if(s.stage===0){
      if(straight(s))return '바로 밑이야. E로 받침을 띄워 봐.';
      const n=target-s.rail;
      return '공기 중의 점선을 그대로 이으면 빗나가. '+dir(n)+'으로 '+Math.abs(n)+'칸 옮겨서 수직으로 내려다봐.';
    }
    if(s.stage===1)return '리안이 마른 손으로 받아 줄 거야. E를 한 번 더 눌러.';
    if(s.raised)return s.side===foot?'E로 받침을 끼우면 구슬이 멈춰.':'S로 원래 자리에 놓고 '+dir(foot)+' 다리를 선택해.';
    return (s.side===foot?'이 다리가 짧아.':'구슬이 '+dir(foot)+' 끝에 걸렸어. 그쪽을 골라.')+' W로 들고 E로 받침을 끼워.';
  }
  const wedge=(x,y)=>'<path d="M'+(x-18)+' '+(y+8)+'h36v-17h-9l-27 12Z" fill="'+gold+'" stroke="'+dark+'" stroke-width="2"/>'+dot(x,y,3.5,cream);
  function pool(s){
    const u=x(s.rail),{edge,guess}=sight(s),ok=straight(s),up=s.stage===1;
    let a=box(8,5,404,256,dark,'#345466',12)+
      box(12,132,396,118,'#144364','none',5)+line(12,132,408,132,sky,3)+
      txt(20,124,'수면',sky,15,'start')+txt(20,23,stamp?'뒷면 · 파도':'앞면 · 날짜',grey,15,'start')+
      txt(400,23,ok?'수직':edge<u?'빛이 왼쪽 아래에서 온다':'빛이 오른쪽 아래에서 온다',ok?mint:gold,15,'end')+
      box(22,223,376,24,'#294958',grey,4);
    for(let j=0;j<7;j++){
      const p=x(j);
      a+=dot(p,50,3.5,grey)+line(p,57,p,222,'#416879',1,'stroke-dasharray="3 6"')+txt(p,242,j+1,p===u?mint:grey,16);
    }
    a+=line(u,50,edge,132,gold,3)+dot(edge,132,5,cream,gold)+line(u,63,u,220,mint,2,'stroke-dasharray="6 6"');
    if(!ok){
      a+=line(edge,132,guess,217,pink,2,'stroke-dasharray="6 5"')+dot(guess,217,8,'none',pink);
      const legend=u>=210?78:342;
      a+=line(legend-46,80,legend+46,80,s.trace?gold:pink,2,s.trace?'':'stroke-dasharray="6 5"')+
        txt(legend,72,s.trace?'수면에서 꺾임':'빛의 연장선',s.trace?gold:pink,15);
    }
    if(s.trace||ok)a+=line(edge,132,light,up?132:217,ok?mint:gold,3)+wedge(light,up?131:217);
    // 글자는 공기 중의 광선이 지나가지 않는 쪽에 둔다.
    if(up)a+=txt(target>3?123:297,189,'겨울이 받침을 띄웠다',mint,17);
    return a+box(u-22,35,44,27,'#244454',cream,10)+dot(u,49,11,cream)+dot(u+Math.sign(edge-u)*4,50,6,dark)+dot(u+2,47,2,cream);
  }
  function table(s){
    const lift=s.raised?1:0;
    const level=s.done||s.side===foot&&lift;
    const yLeft=117+(foot<0?24:0)-(s.side<0?24*lift:0),yRight=117+(foot>0?24:0)-(s.side>0?24*lift:0);
    const marbleX=level?210:210+foot*119,marbleY=(yRight-yLeft)*(marbleX-80)/260+yLeft-15;
    let a=box(8,5,404,256,dark,'#345466',12)+txt(210,30,level?'구슬을 다시 놓아도 멈춰 있다':'구슬이 낮은 쪽에 걸렸다',level?mint:cream,17)+
      line(46,227,374,227,grey,5)+line(42,117,378,117,mint,2,'stroke-dasharray="7 6"')+
      line(80,yLeft,340,yRight,'#4f7789',16)+line(80,yLeft-5,340,yRight-5,cream,4)+
      box(182,(yLeft+yRight)/2-68,56,26,'#284859',grey,5)+txt(210,(yLeft+yRight)/2-50,'204',cream,16)+
      dot(marbleX,marbleY,10,gold,cream);
    for(const sign of [-1,1]){
      const p=210+sign*130,y=sign<0?yLeft:yRight,base=227-(s.side===sign?lift*24:0),sel=s.side===sign;
      a+=box(p-14,y+6,28,base-y-7,sel?'#188477':'#425e71',sel?mint:grey,4)+
        txt(p,249,sign<0?'왼쪽':'오른쪽',sel?mint:cream,16);
      if(sel)a+=line(p-9,195,p,185,mint,3)+line(p,185,p+9,195,mint,3);
    }
    a+=wedge(s.done?210+foot*130:210,215);
    if(!s.done)a+=txt(210,187,'리안이 들고 있다',gold,15);
    return a;
  }
  return {
    title:'물속의 받침',size:6,
    path:[step,step,step,step,5,5,foot===1?0:2,3,5],
    feedback:'리안 “열람대 받침이 저 밑에 빠졌어. 아래에서 올라오는 주황빛 보여?”',
    get goal(){return goal(read());},get hint(){return hint(read());},
    act(i){
      if(i===4){
        if(stack.length===1){this.feedback='처음 들여다본 자리야.';return false;}
        stack.pop();this.feedback='한 동작 전으로 돌아왔다.';return;
      }
      const s={...read()},fail=t=>{this.feedback=t;return false;};
      if(!s.stage){
        if(i===0||i===2){
          const r=s.rail+(i? -1:1);
          if(r<0||r>6)return fail('여기가 레일 끝이야. '+hint(s));
          s.rail=r;
          this.feedback=straight(s)?'리안 “거기! 빛이 곧게 올라오는 자리야.”':
            '주황빛이 눈의 '+dir(target-r)+' 아래에서 온다. 그쪽으로 옮겨 보자.';
        }else if(i===5){
          if(!straight(s)){
            if(s.trace)return fail('받침은 물속에서 움직이지 않았어. '+hint(s));
            s.trace=true;
            this.feedback='겨울 “돌만 들렸어.” 리안 “빛이 물에서 나올 때 꺾이잖아. 바로 위에서 봐.”';
          }else{
            s.stage=1;
            this.feedback='주황색 받침이 올라왔다. 리안이 손을 내민다.';
          }
        }else return fail(hint(s));
      }else if(s.stage===1){
        if(i!==5)return fail(hint(s));
        s.stage=2;this.feedback='리안 “받침은 내가 끼울게. 어느 다리가 짧은지 구슬로 보자.”';
      }else if(i===2||i===0){
        if(s.raised)return fail('들고 있는 쪽을 먼저 S로 내려놔.');
        const side=i===0?1:-1;
        if(s.side===side)return fail(hint(s));
        s.side=side;this.feedback=dir(side)+' 다리 아래로 힘을 모았다. W로 살짝 들어 보자.';
      }else if(i===3){
        if(s.raised||!s.side)return fail(hint(s));
        s.raised=true;
        this.feedback=s.side===foot?'양끝이 같은 높이다. 틈으로 받침이 들어갈 것 같다.':'열람대가 더 기울었다. 리안 “반대야. 내려 줘!”';
      }else if(i===1){
        if(!s.raised)return fail(hint(s));
        s.raised=false;this.feedback='천천히 내려놨다. 구슬이 '+dir(foot)+'에 닿았다.';
      }else{
        if(!s.raised||s.side!==foot)return fail(hint(s));
        s.done=true;this.done=true;this.feedback='리안이 받침을 끼웠다. 힘을 풀어도 열람대가 기울지 않는다.';
      }
      stack.push(s);
    },
    view(){
      const s=read(),keys=s.stage===0?[2,0,4,5]:s.stage===1?[4,5]:[2,3,0,4,1,5];
      const label=['오른쪽 D','내리기 S','왼쪽 A','들기 W','되돌리기',['띄우기 E','건네기 E','끼우기 E'][s.stage]];
      const aria=stageName(s)+'. '+(s.stage<2?(s.rail+1)+'번 시점. '+(straight(s)?'빛이 수직이다.':dir(target-s.rail)+' 아래에서 빛이 올라온다.'):
        (s.side===foot&&s.raised?'열람대 수평.':'구슬이 '+dir(foot)+' 끝에 있다.'))+' '+goal(s);
      return svg(266,s.stage<2?pool(s):table(s),aria)+grid(s.stage===2?3:2,keys.map(k=>btn(k,label[k],k===5?'fl-warn':k===4?'':'fl-on')));
    }
  };
}
