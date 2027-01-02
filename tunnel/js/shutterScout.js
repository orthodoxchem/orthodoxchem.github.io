// 옛 송신실의 방수 셔터를 옆에서 본 단면. 물가에 사람이 접근하지 않고 탐사차가 조작한다.
// 안쪽 두 압력판은 넓이가 같고 바깥은 대기 중이다. 수면에서 깊이가 1:3이므로 물의 힘도 1:3이다.
export function shutterScout({svg,box,txt,line,dot,grid,btn},hasTrail){
  const ink='#0d2232',pale='#eaf6f7',steel='#7696a8',mint='#81ebcc',gold='#ffca70',blue='#7cd6ff',red='#ff8c7b';
  const rows=['문 위 표지','위 압력판','아래 압력판'],ys=[36,124,212];
  const water=80,force=ys.map(y=>Math.max(0,(y-water)/44));
  const stack=[{row:hasTrail?1:0,seen:0,clips:[0,0,0],stage:0,pin:0}],read=()=>stack.at(-1);
  const free=s=>4-s.clips[1]-s.clips[2];
  function goal(s){
    if(!s.stage)return (s.seen&6)===6?'문 위 표지를 비춰 송신실인지 확인하기':(s.seen&1?'두 압력판 조사하기':'문패와 두 압력판 조사하기')+'  '+[0,1,2].filter(j=>s.seen&(1<<j)).length+' / 3';
    if(s.stage===1)return '물에 밀린 만큼 받침을 대고 잠금핀 맞추기';
    if(s.stage===2)return '도윤에게 떨리는 셔터를 잡아 달라고 하기';
    return '노란 핀을 오른쪽으로 밀어 잠그기';
  }
  function hint(s){
    if(!s.stage){
      const j=[0,1,2].find(k=>!(s.seen&(1<<k)));
      return j===s.row?'E로 '+rows[j]+' 비추기.':(j<s.row?'위':'아래')+'로 카메라를 옮겨 '+rows[j]+(j?'을':'를')+' 확인해.';
    }
    if(s.stage===1){
      if(s.clips[1]>1)return '위에 너무 많아. 위 압력판을 골라 A로 하나씩 빼 봐.';
      const j=s.clips[1]<1?1:2;
      if(s.clips[2]===3&&j===2)return '두 줄이 다 맞았어. E를 눌러 잠금핀을 대 봐.';
      return '위는 하나, 아래는 셋이 필요해. '+(s.row===j?'D로 받침을 더 대 봐.':(j===1?'W로 위':'S로 아래')+' 압력판을 골라.');
    }
    if(s.stage===2)return '두 판 사이가 떨려서 핀이 안 들어가. E로 도윤을 불러 봐.';
    return s.pin===2?'노란 핀이 끝까지 갔어. E로 걸쇠를 잠가.':'D로 핀을 오른쪽 끝까지 밀어 줘.';
  }
  function section(s){
    const pan=s.stage===0,active=s.stage<2;
    let a=box(7,5,406,254,'#0b2130','#36576a',12)+
      box(10,water,149,176,'#124765','none',5)+line(11,water,158,water,blue,3)+
      txt(20,72,'수면',blue,15,'start')+txt(87,33,s.seen&1?'↓ 구 송신실':'↓ ▨▨▨▨',s.seen&1?gold:steel,17)+
      box(152,11,14,238,'#294251',steel,2);
    // 난간 위로 번진 빛, 물속으로 내려가는 계단
    for(let n=0;n<5;n++){
      const x=14+23*n,y=149+19*n;
      a+=box(x,y,23,250-y,'#263e50','#527989',1)+line(x,y-37,x,y,'#9fbac8',3);
    }
    a+=line(14,112,128,206,'#b5c5bc',4)+dot(45,98,4,'none',blue)+dot(52,90,2,blue);
    if(pan){
      a+=txt(290,31,s.seen&1?'옛 송신실 출입문':'문패에 흙이 묻어 있다',pale,16)+txt(290,57,'안쪽은 물  /  바깥은 공기',steel,15);
    }else a+=txt(290,30,'남은 받침   '+free(s)+' / 4',gold,19)+txt(290,55,'눈금 하나에 받침 하나',pale,15);
    for(const j of [1,2]){
      const y=ys[j],n=force[j],sel=s.row===j&&active,readout=s.seen&(1<<j),held=s.clips[j],match=n===held;
      const offset=Math.max(0,n-held)*9;
      const x=169+offset;
      a+=box(139,y-19,x-139,38,'#164b65','#163747',2)+box(x-8,y-20,12,40,match?mint:'#efac66',ink,2);
      a+=line(129,y,137+offset,y,blue,3)+line(130+offset,y-5,137+offset,y,blue,3)+line(130+offset,y+5,137+offset,y,blue,3);
      if(readout){
        a+=line(135+j*6,water+3,135+j*6,y,blue,2,'stroke-dasharray="3 5"');
        for(let z=0;z<=n;z++)a+=line(131+j*6,water+z*44,139+j*6,water+z*44,pale,2);
      }
      a+=box(210,y-33,191,66,sel?'#204055':'#112c3f',sel?gold:'#3b5867',8)+
        txt(220,y-10,j===1?'위':'아래',sel?gold:pale,16,'start')+
        txt(389,y-10,readout?'밀림  '+n+'칸':'미확인',readout?blue:steel,16,'end');
      if(readout){
        for(let k=0;k<3;k++)a+=box(224+54*k,y+2,48,19,k<held?(k<n?mint:red):k<n?'#643b2e':'#152639',k<n?gold:steel,3);
      }else a+=txt(305,y+17,'센서를 비춰 줘',steel,15);
    }
    if(pan){
      const y=ys[s.row];
      a+=box(173,y-13,31,26,gold,ink,5)+dot(184,y,9,ink)+dot(184,y,5,mint);
    }else if(s.stage>=2){
      const r=218+s.pin*48;
      a+=line(218,168,375,168,ink,22)+line(218,168,375,168,steel,4)+
        box(358,156,31,24,'#16465a',mint,4)+box(r,162,61,12,gold,ink,4)+
        line(r,159,r,177,gold,6)+txt(288,78,s.stage===2?'⚠  셔터 진동':'도윤이 잡고 있다',s.stage===2?red:mint,16);
    }
    return a;
  }
  return {
    title:'방수 셔터 탐사차',size:6,
    path:[...(hasTrail?[3]:[]),5,1,5,1,5,0,0,0,3,0,5,5,0,0,5],
    get hint(){return hint(read());},get goal(){return goal(read());},
    feedback:hasTrail?'민서 “발자국이 돌아간 데가 여기야. 문 아래쪽이 툭툭 튀어나와.”':'리안 “문이 왜 이래? 아래가 자꾸 밀려 나와!”',
    act(i){
      if(i===4){
        if(stack.length===1){this.feedback='아직 셔터 앞이야.';return false;}
        stack.pop();this.feedback='한 동작 전으로 돌아왔다.';return;
      }
      const s={...read(),clips:[...read().clips]};
      const fail=msg=>{this.feedback=msg;return false;};
      const j=s.row;
      if(s.stage<2&&(i===1||i===3)){
        const to=j+(i===1?1:-1);
        if(to>2||to<s.stage)return fail('더 갈 수 없어. '+hint(s));
        s.row=to;
        this.feedback=s.stage?'물의 힘 '+force[to]+'칸. 받침 '+s.clips[to]+'개를 댔다.':rows[to]+(s.seen&(1<<to)?' 확인 완료.':' 확인 전. E로 비춰 봐.');
      }else if(!s.stage){
        if(i!==5)return fail('카메라를 위아래로 움직여 줘.');
        if(s.seen&(1<<j))return fail('여긴 확인했어. '+hint(s));
        s.seen|=1<<j;
        this.feedback=['겨울 “여기가 송신실 맞아. 계단 난간이 물속에 있어.”','위쪽 판이 한 칸 밀려 있다.','아래쪽 판이 세 칸이나 밀렸다.'][j];
        if(s.seen===7){
          s.stage=1;s.row=2;
          this.feedback='리안 “같은 크긴데 아래가 세 배나 밀렸어. 깊어서 수압이 더 세. 아래부터 받쳐 줘!”';
        }
      }else if(s.stage===1){
        if(i===5){
          if(s.clips[1]!==1||s.clips[2]!==3)return fail(s.clips[1]>1?'아래쪽이 아직 벌어져. 위쪽 받침을 빼서 아래로 보내자.':'틈이 남아 핀이 안 들어가. 밀린 칸 수만큼 받쳐 줘.');
          s.stage++;this.feedback='핀을 대자 셔터가 덜컹거린다. 도윤 “내가 떨림 잡을게. 준비되면 말해.”';
        }else if(i===0||i===2){
          if(i===2&&!s.clips[j])return fail('여기는 아직 뺄 받침이 없어.');
          if(i===0&&(!free(s)||s.clips[j]===3))return fail(hint(s));
          const k=s.clips[j]+=i===0?1:-1;
          this.feedback=k>force[j]?'받침이 지나치게 많아. 붉은 받침은 빼 줘.':
            k===force[j]?(free(s)?'이쪽은 딱 맞아. 반대쪽을 보자.':'두 판이 나란해졌다. 잠금핀을 대자.'):(force[j]-k)+'칸이 남았다. 여기에 받침을 더 대자.';
        }
      }else if(s.stage===2){
        if(i!==5)return fail(hint(s));
        s.stage++;this.feedback='쿵쿵대던 소리가 뚝 멎었다. 도윤 “지금이야. 오른쪽 구멍까지 밀어!”';
      }else{
        if(i===5){
          if(s.pin!==2)return fail('핀이 아직 구멍에 안 닿았어.');
          this.done=true;this.feedback='딸깍. 도윤이 손을 떼도 잠금핀이 그대로다.';
        }else if((i===0&&s.pin<2)||(i===2&&s.pin>0)){
          s.pin+=i===0?1:-1;
          this.feedback=s.pin===2?'핀 끝이 걸쇠 안에 들어갔다. E로 잠그자.':'핀을 오른쪽 끝까지 밀어 줘.';
        }else return fail(hint(s));
      }
      stack.push(s);
    },
    view(){
      const s=read(),action=['비추기 E','핀 대기 E','도윤 부르기 E','잠그기 E'][s.stage];
      const keys=[[3,1,4,5],[2,3,0,4,1,5],[4,5],[2,0,4,5]][s.stage];
      const labels=[s.stage===1?'받침 ＋ D':'밀기 →','아래 S',s.stage===1?'받침 − A':'← 당기기','위 W','되돌리기',action];
      const seen=[1,2].map(j=>rows[j]+(s.seen&(1<<j)?' 밀림 '+force[j]+'칸, 받침 '+s.clips[j]+'개':' 미확인')).join('. ');
      return svg(264,section(s),(s.stage<2?rows[s.row]+' 선택. ':'핀 이동 '+s.pin+' / 2. ')+seen)+
        grid(s.stage===1?3:2,keys.map(k=>btn(k,labels[k],k===5?'fl-warn':k===4?'':'fl-on')));
    }
  };
}
