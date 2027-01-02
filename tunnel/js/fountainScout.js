// 9일 광장. 자석은 유리 밖에서 부표 테두리의 쇠고리를 잡는다.
// 어느 통을 조사하는지, 각 통의 눈금과 목표량은 이어지는 밸브의 배치 그대로다.
export function fountainScout({svg,line,txt,box,dot,grid,btn},{cap,target,order}){
  const names='ABC',full=order.indexOf(0),name=names[full],amount=cap[full];
  const ink='#0a1b28',chalk='#f0f7f4',green='#86efd7',gold='#ffbd6a',grey='#9fbac9',blue='#66d8ff';
  const sign=order.indexOf(1)<order.indexOf(2)?1:-1;
  const drift=[sign,-sign,0],hole=[3+2*sign,3-2*sign,3];
  const row=['아래 칸','가운데 칸','맨 위 칸','수면'],way=d=>d>0?'오른쪽':'왼쪽';
  const stack=[{tank:1,x:3,y:0,close:false,bubble:false}],now=()=>stack.at(-1);
  const landing=s=>Math.max(0,Math.min(6,s.x+drift[s.y]));
  const ready=s=>landing(s)===hole[s.y];
  const step=n=>Array(Math.abs(n)).fill(n>0?0:2);
  let cx=3;
  const path=[...step(full-1),5];
  for(let i=0;i<3;i++){
    path.push(...step(hole[i]-drift[i]-cx),5);
    cx=hole[i];
  }
  function hint(s){
    if(!s.close)return s.y?'다시 '+name+' 수조를 골라 E로 확대하면 자석을 움직일 수 있어.':'물이 가득 찬 '+name+' 수조의 주황 부표만 바닥에 있어. 좌우로 고르고 E로 확대해.';
    if(ready(s))return '지금 자석을 떼면 틈을 통과해. E로 놓자.';
    const d=hole[s.y]-drift[s.y]-s.x;
    return (drift[s.y]?'기포도 부표도 '+way(drift[s.y])+'으로 한 칸 밀려. ':'여긴 물살이 없어. ')+way(d)+'으로 '+Math.abs(d)+'칸 옮기고 E로 놓자.';
  }
  function goal(s){
    if(!s.close)return s.y?'다시 '+name+' 수조의 부표 따라가기':'물이 가득 찬 통을 골라 E로 살펴보기';
    if(s.y===3)return '조절대에 불이 들어왔다.';
    return s.y===2?'수면 한가운데로 부표 띄우기':'자석으로 부표를 옮겨 '+(s.y?'두 번째':'첫 번째')+' 틈으로 올리기';
  }
  function cork(x,y,held){
    return dot(x,y,14,ink,'#b5d0d7')+dot(x,y,10,gold)+
      line(x-8,y,x+8,y,chalk,4)+(held?box(x-12,y+9,24,7,'#dc6345',ink,2):'');
  }
  function survey(s){
    let a=txt(210,24,'배수문 잠김   /   수위 센서 점검',gold,17);
    cap.forEach((n,i)=>{
      const x=72+138*i,h=n*117/amount,top=190-h,on=s.tank===i;
      a+=box(x-63,38,126,214,on?'#183a4a':'#0c202e',on?green:'#3a5867',12)+txt(x,61,names[i]+'     '+(i===full?n:0)+' / '+n+' L',on?green:chalk,18)+
        box(x-42,top,84,h,'#102534',grey,3);
      if(i===full)a+=box(x-40,top+1,80,h-2,'#155575','none',2);
      const mark=190-target[i]*117/amount;
      a+=line(x-48,mark,x+48,mark,gold,2,'stroke-dasharray="5 5"')+(i===full?cork(x+(s.x-3)*8,177-31*s.y,s.y>0||s.x!==3):cork(x,177,false))+
        txt(x,215,'목표 '+target[i]+' L',gold,16)+txt(x,239,on?'▲ 확대':i===full?'물이 가득 참':'빈 통',on?green:grey,16);
    });
    return a;
  }
  function cutaway(s){
    const px=x=>54+x*52,py=y=>228-y*55,dx=drift[s.y],end=landing(s),x=px(s.x),y=py(s.y);
    let a=txt(15,23,name+'  '+amount+' L',chalk,18,'start')+txt(210,23,row[s.y],gold,18)+
      txt(405,23,dx?(dx>0?'물살  →':'←  물살'):'물살 없음',blue,18,'end')+
      box(14,38,392,220,'#0e2533','#709aae',12)+box(18,62,384,192,'#144966','none',7)+line(22,62,398,62,blue,3);
    for(let j=0;j<7;j++){
      const p=px(j);
      a+=line(p,75,p,247,'#30718b',1,'stroke-dasharray="3 7"');
      if(j!==s.x)a+=dot(p,y,3,'#83b6c8');
    }
    hole.forEach((col,i)=>{
      const u=py(i)-28,m=px(col),active=i===s.y;
      for(const [x,w] of [[19,m-42],[m+23,378-m]]){
        a+=box(x,u-5,w,10,'#405767','#a6c2c9',3)+dot(x+7,u,2,ink)+dot(x+w-7,u,2,ink);
      }
      a+=line(m-22,u-8,m-22,u+8,active?green:grey,4)+line(m+22,u-8,m+22,u+8,active?green:grey,4);
      if(active){
        for(const n of [0,6]){
          const p=px(n),v=py(i);
          if(n!==s.x&&dx)a+=txt(p,v+6,dx>0?'→':'←',blue,22);
        }
      }
    });
    if(s.bubble&&s.y<3){
      const q=px(end),r=ready(s)?py(s.y+1):y-16;
      a+=line(x,y,q,r,blue,2,'stroke-dasharray="3 4"')+dot(q,r,7,'none',blue)+dot(q+9,r-7,3,blue);
    }
    return a+cork(x,y,s.y<3);
  }
  return {
    title:'분수대 점검 로봇',size:6,path,
    get goal(){return goal(now());},get hint(){return hint(now());},
    feedback:'도윤 “주황색이 부표야. 물 위에 떠 있어야 되는데…”',
    act(i){
      const s={...now()};
      if(i===4){
        if(stack.length===1){this.feedback='처음 본 수조 세 개야.';return false;}
        stack.pop();this.feedback='한 동작 전으로 돌아왔다.';return;
      }
      if(i===1){
        if(!s.close){this.feedback='수조 세 개가 다 보인다. 좌우로 골라 봐.';return false;}
        s.close=false;s.bubble=false;this.feedback='로봇은 그대로 두고 카메라만 뒤로 뺐다.';
      }else if(i===0||i===2){
        const dir=i===0?1:-1,k=s.close?'x':'tank';
        if(s[k]+dir<0||s[k]+dir>(s.close?6:2)){this.feedback='여기가 '+way(dir)+' 끝이야.';return false;}
        s[k]+=dir;s.bubble=false;
        this.feedback=s.close?'부표를 '+way(dir)+'으로 옮겼다. W로 기포를 보내 물살을 볼 수 있다.':
          names[s.tank]+' 수조. '+(s.tank===full?'물이 꼭대기까지 차 있다.':'비어 있다.');
      }else if(!s.close){
        if(s.tank!==full){this.feedback='민서 “빈 통이니까 바닥에 있는 게 당연하지. 물 찬 건 어느 쪽이야?”';return false;}
        s.close=true;
        this.feedback=s.y?'자석이 부표를 잡고 있다.':'도윤 “유리 밖에서 자석으로 잡았어. 자석을 떼면 물살에 밀려. 기포부터 보내 볼래?”';
      }else if(i===3){
        if(s.bubble)return false;
        s.bubble=true;
        this.feedback=(drift[s.y]?'기포가 '+way(drift[s.y])+'으로 밀려 ':'기포가 곧장 올라가 ')+(ready(s)?'틈을 통과했다.':'판에 부딪혔다.');
      }else{
        const old=s.x,pass=ready(s);s.x=landing(s);s.bubble=false;
        if(!pass){
          this.feedback=drift[s.y]?'부표가 '+way(drift[s.y])+'으로 밀려 판에 걸렸다. 자석으로 다시 잡았다.':'여긴 물살이 없어. 수면 아래 빈틈에 맞춰 봐.';
          if(s.x===old&&!now().bubble)return false;
        }else{
          s.y++;
          this.feedback=['','민서 “올라갔다! 근데 위에선 물이 반대로 흘러.”','도윤 “이제 가운데로. 위에는 물살이 없어.”','수면에 주황 부표가 떠올랐다. 배수문 조절대에 불이 들어왔다.'][s.y];
          if(s.y===3)this.done=true;
        }
      }
      stack.push(s);
    },
    view(){
      const s=now(),what=s.close?name+' 수조 '+row[s.y]+'. 부표는 왼쪽부터 '+(s.x+1)+'번째. '+(s.y===3?'수면에 도착.':'위쪽 틈은 '+(hole[s.y]+1)+'번째. '+(drift[s.y]?way(drift[s.y])+' 물살.':'물살 없음.')):
        names[s.tank]+' 선택. '+name+'에 물이 가득 차 있다.';
      const keys=s.close?[2,3,0,4,1,5]:[2,0,4,5];
      return svg(266,s.close?cutaway(s):survey(s),what)+grid(s.close?3:2,keys.map(k=>btn(k,
        ['오른쪽 →','전체 보기 S','← 왼쪽','기포 W','되돌리기',s.close?'놓기 E':'확대 E'][k],k===5?'fl-warn':k===4?'':'fl-on')));
    }
  };
}
