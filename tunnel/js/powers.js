// 이야기에서 사용하는 전역 STONES는 여섯 개 그대로 둔다.
// 실제 참가자끼리 시작한 판만 아래의 추가 동작을 방장 시뮬레이션에 연결한다.
export function registerPowers(G) {
  if (G.POWER_LIST) return;
  const {W,H,T,NOTHROW,ITEMS} = G;
  const at=(x,y)=>(y|0)*W+(x|0);
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const live=(e,id)=>e.stone===id && e.act>0;
  const pool={}, cast=new Map();
  function add(id,name,desc,cd,act,fn) {
    pool[id]=Object.freeze({id,name,desc,group,col,cd,act});
    if (fn) cast.set(id,fn);
  }
  let group='여진석', col;
  for (const [id,p] of Object.entries(G.STONES)) {
    pool[id]=Object.freeze({...p,id,group});
  }
  const family=(name,color)=>{group=name;col=color;};
  const opponents=(s,e,range,cos=-1,origin=e)=>s.ents.filter(p=>{
    if (p===e || !p.alive) return false;
    const d=dist(origin,p);
    return d<=range && s.los(origin.x,origin.y,p.x,p.y,NOTHROW) &&
      (cos===-1 || (p.x-origin.x)*Math.cos(e.dir)+(p.y-origin.y)*Math.sin(e.dir)>=d*cos);
  }).sort((a,b)=>dist(origin,a)-dist(origin,b));
  const area=(s,e,radius,fn)=>s.splash(e.x,e.y,radius,fn);
  function ray(s,e,length,fn) {
    const dx=Math.cos(e.dir),dy=Math.sin(e.dir),seen=new Set();
    for (let d=.4; d<=length; d+=.25) {
      const x=e.x+dx*d,y=e.y+dy*d,i=at(x,y);
      if (x<1 || y<1 || x>=W-1 || y>=H-1 || NOTHROW[s.t[i]]) break;
      if (!seen.has(i)) { seen.add(i); fn(i); }
    }
  }
  const hit=(s,e,p,amount)=>s.hurt(p,amount,e,'punch');
  function dash(s,e,meters) {
    if (e.root>0) return false;
    const sx=e.x,sy=e.y;
    for (let i=1;i<=Math.abs(meters)*10;i++) {
      const x=sx+Math.sign(meters)*Math.cos(e.dir)*i/10,y=sy+Math.sign(meters)*Math.sin(e.dir)*i/10;
      if (s.block(x,y) || s.ents.some(p=>p!==e&&p.alive&&Math.hypot(p.x-x,p.y-y)<.61)) break;
      e.x=x;e.y=y;
    }
    return Math.hypot(sx-e.x,sy-e.y)>.05;
  }
  const stop=e=>{e.vx=e.vy=e.kx=e.ky=0;};
  const heal=(e,n)=>{e.hp=Math.min(100,e.hp+n);};
  const water=(s,i)=>{s.wet[i]=Math.max(s.wet[i],11);s.eth[i]=0;if(!s.mg[i])s.fire[i]=0;};
  const launch=(s,e,id,angle)=>{
    const h=ITEMS[id].hit, dx=Math.cos(angle),dy=Math.sin(angle);
    s.proj.push({id,x:e.x+dx*.45,y:e.y+dy*.45,vx:dx*h.v,vy:dy*h.v,src:e,t:h.t,fly:1});
    s.ev.push({k:'throw',e,id,x:e.x+dx*4,y:e.y+dy*4});
  };

  family('이동','#70d9ef');
  add('rush','가속 신발','4초간 달리는 속도가 55% 빨라진다. 발이 묶인 동안에는 멈춘다.',12,4);
  add('skip','한 칸 더','바라보는 쪽으로 최대 여섯 걸음 이동한다. 벽이나 사람 앞에서 멈춘다.',10,.35,
    (s,e)=>dash(s,e,4.8));
  add('reverse','반작용 도약','앞의 상대를 밀어내며 세 걸음 뒤로 물러난다.',10,.4,(s,e)=>{
    for (const p of opponents(s,e,3,.45)) s.push(p,p.x-e.x,p.y-e.y,8);
    dash(s,e,-2.8);
  });
  add('anchor','자이로 닻','관성을 지우고 5초간 밀려나지 않는다. 대신 이동 속도가 20% 줄어든다.',11,5,
    (s,e)=>stop(e));
  add('rewind','되감는 발자국','약 2초 전의 내 위치로 복귀한다. 체력과 장비는 돌아오지 않는다.',17,.55,(s,e)=>{
    const past=e.trail?.[0];
    if (!past || s.time-past.t<1.7 || s.block(past.x,past.y)) return false;
    e.x=past.x;e.y=past.y;stop(e);e.trail=[];
  });
  add('exchange','자리 바꾸기','정면에 가까이 선 한 사람과 자리를 바꾼다. 닻을 내린 상대에겐 통하지 않는다.',16,.6,(s,e)=>{
    const p=opponents(s,e,6,.8)[0];
    if (!p || live(p,'anchor')) return false;
    [p.x,e.x]=[e.x,p.x]; [p.y,e.y]=[e.y,p.y];stop(p);stop(e);
  });

  family('힘과 운동','#ffa978');
  add('pulse','압력 고리','사방으로 짧은 충격파를 내보낸다. 주변 상대에게 피해 9와 밀치기를 준다.',11,.5,(s,e)=>{
    for (const p of opponents(s,e,3.6)) {hit(s,e,p,9);s.push(p,p.x-e.x,p.y-e.y,14);}
  });
  add('vortex','소용돌이','시야에 들어온 주변 상대를 내 쪽으로 끌어당기고 1초간 늦춘다.',12,.5,(s,e)=>{
    for (const p of opponents(s,e,5.5)) {s.push(p,e.x-p.x,e.y-p.y,13);p.slow=Math.max(p.slow,1);}
  });
  add('shear','옆바람','정면의 상대와 날아오는 공을 내 오른쪽으로 비껴낸다.',8,.55,(s,e)=>{
    const dx=-Math.sin(e.dir),dy=Math.cos(e.dir);
    for (const p of opponents(s,e,5,.45)) s.push(p,dx,dy,17);
    for (const p of s.proj) if (p.vx!=null && dist(e,p)<5 && s.los(e.x,e.y,p.x,p.y)) {
      const v=Math.hypot(p.vx,p.vy);p.vx=dx*v;p.vy=dy*v;
    }
  });
  add('clamp','관성 집게','정면에서 가장 가까운 사람의 속도를 지우고 1.4초간 발을 붙든다.',12,.45,(s,e)=>{
    const p=opponents(s,e,5,.91)[0]; if (!p) return false;
    stop(p);p.root=Math.max(p.root,1.4);
  });
  add('ram','완충 범퍼','짧게 전진해 눈앞의 한 사람을 밀친다. 충돌 피해는 15다.',12,.6,(s,e)=>{
    dash(s,e,2.6);
    const p=opponents(s,e,1.65,.48)[0];
    if (p) {hit(s,e,p,15);s.push(p,p.x-e.x,p.y-e.y,11);}
  });
  add('brake','비상 제동','근처 발사체를 떨어뜨리고 달리던 상대를 감속시킨다. 멈춰 있으면 영향이 없다.',10,.4,(s,e)=>{
    for(const p of s.proj) if (p.vx!=null && dist(p,e)<4 && s.los(e.x,e.y,p.x,p.y)) {p.vx=p.vy=0;p.t=0;}
    for(const p of opponents(s,e,4)) if (Math.hypot(p.vx,p.vy)>1) {stop(p);p.slow=2;}
  });

  family('물과 열','#72c8ff');
  add('sprinkler','국소 강우','주변 바닥을 적시고 일반 화염을 끈다. 젖은 곳은 전기와 냉기에 약해진다.',8,.6,
    (s,e)=>area(s,e,3,i=>water(s,i)));
  add('thaw','염분 파동','주변 얼음을 녹이고 10초간 다시 얼지 않게 한다. 전류가 더 강해질 수 있다.',9,.5,
    (s,e)=>area(s,e,3.6,i=>{if(s.ice[i]>0)water(s,i);s.ice[i]=0;s.salt[i]=Math.max(s.salt[i],10);}));
  add('frost','서리길','정면을 따라 7초간 미끄러운 서리길을 남긴다. 소금과 불이 있는 칸은 건너뛴다.',11,.5,
    (s,e)=>ray(s,e,7,i=>{if (s.salt[i]<=0 && s.fire[i]<=0) s.ice[i]=7;}));
  add('evaporate','건조막','근처의 얕은 물과 얼음을 걷어낸다. 수로나 계속 새는 물은 남는다.',9,.4,
    (s,e)=>area(s,e,3.7,i=>{s.ice[i]=0;if(s.wet[i]<900)s.wet[i]=0;}));
  add('forge','열선','정면 얼음과 서리를 녹인다. 이미 흘러나온 게임 속 연료는 불붙을 수 있다.',12,.6,
    (s,e)=>ray(s,e,6,i=>{s.ice[i]=0;if(s.eth[i]>0||s.gas[i]>.05)s.ignite(i,e,2);}));
  add('nozzle','분수포','좁은 물줄기로 앞사람을 밀고 물길을 만든다. 내 발밑은 마른 채로 남는다.',10,.55,(s,e)=>{
    ray(s,e,5,i=>{if(i!==at(e.x,e.y))water(s,i);});
    for (const p of opponents(s,e,5,.96)) {s.push(p,Math.cos(e.dir),Math.sin(e.dir),12);p.slow=1.25;}
  });

  family('전자기','#edca66');
  add('ground','방전 고리','내 주변의 게임 속 전하를 없애고 4초간 전기 피해를 막는다.',13,4,
    (s,e)=>area(s,e,3.5,i=>{s.charge[i]=0;}));
  add('arc','연쇄 방전','앞의 한 명에게서 최대 두 명에게 더 튄다. 피해는 16, 11, 6으로 줄어든다.',13,.5,(s,e)=>{
    let origin=e;
    const visited=new Set();
    for (const n of [16,11,6]) {
      const p=opponents(s,e,origin===e?5:3.5,origin===e?.75:-1,origin).find(other=>!visited.has(other));
      if (!p) break;
      visited.add(p);s.hurt(p,n,e,'shock');s.ev.push({k:'zap',x:p.x,y:p.y});origin=p;
    }
    return visited.size>0;
  });
  add('repel','반자성 막','4초간 날아오는 금속 물건을 바깥으로 밀어낸다. 일반 공은 그대로 들어온다.',12,4);
  add('induction','유도 전류','정면에서 금속 도구를 지닌 상대의 도구 사용을 3초 늦추고 피해 8을 준다.',12,.6,(s,e)=>{
    const p=opponents(s,e,6,.7).find(q=>q.inv.some(v=>v && ITEMS[v.id].metal));
    if(!p)return false;
    p.icd=Math.max(p.icd||0,3);s.hurt(p,8,e,'shock');
  });
  add('taser','전위차','가까운 정면 상대를 2초간 늦춘다. 게임 속 젖은 바닥에 서 있다면 피해가 8에서 18로 커진다.',10,.45,(s,e)=>{
    const p=opponents(s,e,4,.87)[0];if(!p)return false;
    p.slow=2;s.hurt(p,s.isWet(at(p.x,p.y))?18:8,e,'shock');
  });
  add('rail','궤도 전류','정면에서 처음 만난 레일로 전류가 퍼진다. 레일을 벗어나거나 떠서 피할 수 있다.',14,.5,(s,e)=>{
    let point=-1;ray(s,e,9,i=>{if(point<0 && s.t[i]===T.RAIL)point=i;});
    if (point<0) return false;
    s.conduct(point%W+.5,(point/W|0)+.5,8,25,e);
  });
  family('방어와 회복','#9ee4ad');
  add('foam','충격 흡수층','5초간 폭발과 낙석 피해를 80% 줄인다. 밀려나는 힘은 그대로다.',13,5);
  add('shell','복합 장갑','5초간 근접 공격과 투사체 피해를 절반으로 줄인다. 이동 속도도 조금 낮아진다.',12,5);
  add('filter','여진석 호흡막','4초 동안 게임 속 CO₂ 구간과 기체 피해를 60% 줄인다. 구간 밖에 계속 머무를 수는 없다.',16,4);
  add('medic','회복 박동','4초간 매초 체력 6을 회복한다. 그사이 피해를 받으면 멈춘다.',22,4);
  add('cleanse','상태 복원','시야 방해, 감속, 결빙, 연소를 해제하고 체력 6을 회복한다.',15,.75,(s,e)=>{
    e.haze=e.blind=e.slow=e.root=e.burn=0;heal(e,6);
  });
  add('mirror','반사 섬유','3초 안에 처음 받은 직접 공격의 절반을 막고 최대 14를 상대에게 돌려준다.',13,3);

  family('빛과 감지','#d6a4fa');
  add('scan','열화상','6초간 가장 가까운 상대의 이름, 방향과 남은 체력을 읽는다.',14,6);
  add('lens','분광기','7초간 가장 가까운 바닥 아이템의 종류와 방향을 보여 준다.',10,7);
  add('flare','반사광','나를 바라보는 주변 상대의 시야를 잠시 흐린다. 등을 돌리면 피할 수 있다.',12,.45,(s,e)=>{
    for(const p of opponents(s,e,6.5)) if ((e.x-p.x)*Math.cos(p.dir)+(e.y-p.y)*Math.sin(p.dir)>0) p.blind=1.3;
  });
  add('nullwave','상쇄파','앞사람의 지속 능력을 끊고 재사용까지 최소 4초가 걸리게 한다.',13,.5,(s,e)=>{
    const p=opponents(s,e,6,.83)[0];if(!p)return false;
    p.act=p.echo=0;p.scd=Math.max(4,p.scd);
  });
  add('beacon','보급 신호','8초간 잠기지 않은 가장 가까운 미개봉 보급함을 찾는다.',10,8);
  add('blackout','빛 가리개','정면 부채꼴 안에 든 상대에게 3초간 주변 조명이 어둡게 보인다.',12,.4,(s,e)=>{
    for(const p of opponents(s,e,5.5,.55))p.haze=3;
  });

  family('현장 제어','#96d9d0');
  add('absorb','물방울 수집','근처의 얕은 물 한 칸마다 체력 3을 회복하고 마른 바닥을 남긴다. 최대 18까지 회복한다.',18,.65,(s,e)=>{
    let n=0;area(s,e,3,i=>{if(n<6 && s.wet[i]>0 && s.wet[i]<900 && s.ice[i]<=0){s.wet[i]=0;n++;}});
    heal(e,n*3);return n>0;
  });
  add('sink','열 회수','주변 일반 불길을 걷어 최대 체력 16을 회복하고 몸에 붙은 불을 끈다.',16,.6,(s,e)=>{
    let n=0;area(s,e,3,i=>{if(s.fire[i]>0 && !s.mg[i]){s.fire[i]=0;n++;}});
    const hot=e.burn>0;e.burn=0;heal(e,Math.min(16,n*4));return hot||n>0;
  });
  add('vent','국소 환기','가까운 가연성 기체를 흩뜨린다. 양쪽에서 좁혀 오는 CO₂ 구간에는 영향이 없다.',8,.7,
    (s,e)=>area(s,e,4.2,i=>{s.gas[i]=0;}));
  add('sieve','거름망','주변 바닥에 남은 게임 속 반응성 조각과 연료를 걷어낸다. 이미 난 불은 남는다.',10,.5,
    (s,e)=>area(s,e,3.6,i=>{s.na[i]=-1;s.eth[i]=0;}));
  add('rescue','비상 우회','CO₂에 갇혔을 때 밝은 구간 쪽으로 최대 다섯 걸음을 움직인다. 벽과 닫힌 문은 넘지 못한다.',16,.5,(s,e)=>{
    if(e.x>=s.zone.L && e.x<=s.zone.R)return false;
    const dir=e.dir;e.dir=e.x<s.zone.L?0:Math.PI;
    const ok=dash(s,e,4);e.dir=dir;return ok;
  });
  add('sticky','점착 신발','5초간 얼음 위에서도 멈추고 방향을 바꿀 수 있다. 걸려 있던 감속을 한 번 해제한다.',10,5,
    (s,e)=>{e.slow=0;stop(e);});

  family('휴대 장비','#ffa7af');
  add('copy','여분 한 개','가방 앞쪽에 있는 소모품 하나를 복제한다. 구급함과 무제한 도구는 복제되지 않는다.',20,.5,(s,e)=>{
    const p=e.inv.find(v=>v && v.id!=='med' && !ITEMS[v.id].keep && v.n<12);
    if(!p)return false;p.n++;
  });
  add('supply','구슬통','가방에 쇠구슬 세 개를 채운다. 같은 칸에는 최대 열두 개가 들어간다.',17,.5,
    (s,e)=>s.give(e,'ball',3));
  add('fan','세 갈래 송구','시선에서 좌우로 퍼지는 볼펜 세 자루를 동시에 날린다. 한 자루당 피해 5.',11,.6,(s,e)=>{
    for(const a of [-.24,0,.24])launch(s,e,'pen',e.dir+a);
  });
  add('serve','회전 서브','바라보는 방향으로 농구공 하나를 강하게 쏜다. 빗나간 공은 누구나 주울 수 있다.',12,.65,
    (s,e)=>launch(s,e,'bball',e.dir));
  add('retrieve','회수 집게','정면의 가까운 바닥 아이템 하나를 줍는다. 벽 뒤에는 닿지 않는다.',7,.5,(s,e)=>{
    const p=s.picks.filter(p=>p.k==='item' && dist(e,p)<=6 && (p.x-e.x)*Math.cos(e.dir)+(p.y-e.y)*Math.sin(e.dir)>.5*dist(e,p) && s.los(e.x,e.y,p.x,p.y,NOTHROW)).sort((a,b)=>dist(e,a)-dist(e,b))[0];
    if (!p || !s.give(e,p.id,p.n))return false;
    s.picks.splice(s.picks.indexOf(p),1);s.privateEvent(e,{k:'got',id:p.id});
  });
  add('parry','포수 장갑','4초간 나를 향한 첫 공을 잡아 가방에 넣는다. 가방이 꽉 차면 발치에 놓는다.',13,4);

  function activate(s,e) {
    const id=e.stone;
    // 최초 여섯 개의 작동 방식은 원래 시뮬레이터가 담당한다.
    if (pool[id].group==='여진석') return false;
    const ok=cast.get(id)?.(s,e);
    if (ok===false) {
      e.scd=1.5;e.act=0;
      s.privateEvent(e,{k:'powerMiss',id});
    } else s.sfx(pool[id].name,e.x,e.y-.45,pool[id].col,.8);
    return true;
  }
  function tick(s,e,dt) {
    if(e.haze>0)e.haze=Math.max(0,e.haze-dt);
    if(e.stone==='rewind') {
      e.trail ||= [];
      if(!e.trail.length || s.time-e.trail[e.trail.length-1].t>=.1) e.trail.push({x:e.x,y:e.y,t:s.time});
      while(e.trail[0]?.t<s.time-2.12)e.trail.shift();
    } else e.trail=null;
    if(e.act<=0)return;
    if(e.stone==='medic')heal(e,6*dt);
    if (e.stone==='parry' || e.stone==='repel') {
      for (let j=s.proj.length-1;j>=0;j--) {
        const p=s.proj[j];
        if(p.src===e || p.vx==null || dist(e,p)>1.8 || !s.los(e.x,e.y,p.x,p.y,NOTHROW))continue;
        const x=p.x-e.x,y=p.y-e.y;
        if(x*p.vx+y*p.vy>=0)continue;
        if(e.stone==='parry' && ['ball','bball','base'].includes(p.id)) {
          s.proj.splice(j,1);e.act=0;
          if(!s.give(e,p.id,1))s.drop(e.x,e.y,p.id,1);
          s.sfx('잡았다',e.x,e.y,pool.parry.col);break;
        }
        if(e.stone==='repel' && ITEMS[p.id].metal) {
          const m=Math.hypot(p.vx,p.vy)/Math.max(.01,Math.hypot(x,y));
          p.vx=x*m;p.vy=y*m;p.src=e;s.sfx('팅',p.x,p.y,pool.repel.col);
        }
      }
    }
  }
  function damage(s,e,v,src,cause,soft) {
    if(e.act<=0)return v;
    if(e.stone==='ground' && cause==='shock')return 0;
    if(e.stone==='foam' && (cause==='rock'||cause==='boom'))return v*.2;
    if(e.stone==='shell' && (cause==='ball'||cause==='punch'))return v*.5;
    if(e.stone==='filter' && (cause==='co2'||cause==='gas'))return v*.4;
    if(e.stone==='medic')e.act=0;
    if(e.stone==='mirror' && src?.alive && src!==e && !soft) {
      e.act=0;
      // 먼저 해제하고 반사해 두 사람이 함께 사용해도 한없이 왕복하지 않는다.
      s.hurt(src,Math.min(14,v*.5),e,'punch');return v*.5;
    }
    return v;
  }
  function speed(s,e,v) {
    if (live(e,'rush'))return v*1.55;
    if (live(e,'anchor'))return v*.8;
    if (live(e,'shell'))return v*.9;
    return v;
  }
  function locate(s,e) {
    if(e.act<=0)return null;
    let candidates, label;
    if (e.stone==='echo'||e.stone==='scan') {
      candidates=s.ents.filter(p=>p.alive && p!==e);
      label=e.stone==='echo'?p=>'발소리':p=>p.name+' · 체력 '+Math.ceil(p.hp);
    } else if(e.stone==='lens') {
      candidates=s.picks.filter(p=>p.k==='item');
      label=p=>ITEMS[p.id].name;
    } else if(e.stone==='beacon') {
      candidates=s.boxes.filter(p=>!p.open && p.lock<=s.time);
      label=()=> '보급함';
    } else return null;
    const target=candidates.sort((a,b)=>dist(a,e)-dist(b,e))[0];
    if(!target)return null;
    return {target,label:label(target)};
  }
  G.POWER_LIST=Object.freeze(Object.values(pool));
  G.STONES=Object.freeze(pool);
  G.powerRules=Object.freeze({activate,tick,damage,speed,locate});
}
