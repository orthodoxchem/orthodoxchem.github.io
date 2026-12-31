// 방장만 Sim.step을 실행한다. 네트워크 좌석은 고정하고 각 화면에서만 자기 자리를 0과 바꾼다.
// send(-1, ...)은 전체 전송, send(0, ...)은 방장에게 전송. 전달받은 채널의 좌석만 신뢰한다.
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const round = n => Math.round(n * 100) / 100;
const index = (n, length) => Number.isInteger(n) && n >= 0 && n < length;
const columns = ['x', 'y', 'vx', 'vy', 'dir', 'hp', 'walk', 'kills', 'act', 'scd', 'acd', 'swing', 'burn', 'blind', 'slow', 'root', 'hitT', 'echo', 'gasp', 'icd', 'rank', 'diedAt', 'haze'];
const fields = ['wet', 'ice', 'salt', 'eth', 'fire', 'mg', 'charge', 'gas', 'na'];
// 여러 명이 동시에 행동할 때 좌표 문자열과 겹치는 효과음이 전송량을 지배한다.
// 좌표는 소수점 둘째 자리까지 보내고 한 구역에서 동시에 난 같은 소리는 한 번만 보낸다.
function packEffects(events) {
  const result=[], sounds=new Set();
  for (const ev of events) {
    const {k,x,y}=ev;
    if (k==='snd') {
      const key=ev.n+'/' + (x>>1) + '/' + (y>>1);
      if (sounds.has(key)) continue;
      sounds.add(key);
      result.push([0,ev.n,round(x),round(y)]);
    } else if (k==='sfx') result.push([1,ev.s,round(x),round(y),ev.col,ev.big]);
    else if (k==='throw') result.push([2,ev.e,ev.id,round(x),round(y)]);
    else if (k==='boom') result.push([3,round(x),round(y),ev.r]);
    else if (k==='zap') result.push([4,round(x),round(y)]);
    else result.push(ev);
  }
  return result;
}
function eventData(v) {
  if (!Array.isArray(v)) return v;
  switch(v[0]) {
    case 0: return {k:'snd',n:v[1],x:v[2],y:v[3]};
    case 1: return {k:'sfx',s:v[1],x:v[2],y:v[3],col:v[4],big:v[5]};
    case 2: return {k:'throw',e:v[1],id:v[2],x:v[3],y:v[4]};
    case 3: return {k:'boom',x:v[1],y:v[2],r:v[3]};
    case 4: return {k:'zap',x:v[1],y:v[2]};
  }
}
const controls = () => ({ mx:0, my:0, ax:0, ay:0, aimed:false, atk:false, pow:false, use:-1,
  stance:'stand',sprint:false,jump:false,gesture:'' });

export function createMatch({ G, mapSeed = 30, seed, players, seat, host, send }) {
  if (!Array.isArray(players) || players.length < 2 || players.length > 30) throw new RangeError('배틀은 2~30명이 필요해.');
  const count = players.length;
  if (!index(seat, count) || host !== (seat === 0) || !Number.isSafeInteger(seed) || typeof send !== 'function')
    throw new Error('방 정보와 참가 순서를 확인해 줘.');
  const roster = Array.from(players, (p, i) => {
    if (!p || typeof p.name !== 'string' || !G.CLUBS.some(c => c.id === p.club)) throw new Error('잘못된 참가자 정보');
    const name = Array.from(p.name.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069<>]/g, '').trim()).slice(0,20).join('');
    const power=p.power || 'float';
    if (typeof power!=='string' || !Object.hasOwn(G.STONES,power)) throw new Error('잘못된 초능력');
    return { name: name || '참가자 ' + (i+1), club:p.club, power };
  });
  const sim = new G.Sim({seed, mapSeed, players:roster, smap:true, skills:G.STONES, powerRules:G.powerRules});
  const bySeat = sim.ents.slice(0, count);
  [sim.ents[0], sim.ents[seat]] = [sim.ents[seat], sim.ents[0]];
  sim.seatOrder = sim.ents.map((e, i) => { e.id=i; e.me=i===0; return e.seat; });
  sim.me = sim.ents[0];
  const actors = bySeat.map(() => ({ seq:0, last:-1, control:controls(), action:null, quiz:null, nextAt:0,jumpHeld:false }));
  const items = Object.keys(G.ITEMS), stones = Object.keys(G.STONES);
  const code = id => items.indexOf(id);
  const questions = G.QUIZ;
  let seq=0, lastFrame=0, frameClock=0, inputClock=0, fullClock=0, finalFrames=0, quizId=0;
  let pending=null, lastPicks='', lastGround='', lastFeed=-1, idle=0, sentJump=false, sentStance='stand', sentLowMove=false;
  const batch=[], seenEvents=new WeakSet(), throwHistory=[];
  const refs = new WeakMap();
  let nextRef = 1;
  function ref(object) {
    if (!refs.has(object)) refs.set(object, nextRef++);
    return refs.get(object);
  }

  // 조준점은 위치가 아닌 캐릭터로부터의 변위로 전달한다. 입력 지연이 이동 거리를 늘리지 않는다.
  function makeInput(inp, action) {
    const unit = n => Number.isFinite(n) ? round(clamp(n,-1,1)) : 0;
    const aimed = inp.aimed === true && Number.isFinite(inp.ax) && Number.isFinite(inp.ay);
    return { type:'input', seed, seq:++seq, mx:unit(inp.mx), my:unit(inp.my),
      dx:aimed ? round(clamp(inp.ax-sim.me.x,-6.5,6.5)) : 0, dy:aimed ? round(clamp(inp.ay-sim.me.y,-6.5,6.5)) : 0,
      atk:inp.atk===true, pow:inp.pow===true, use:index(inp.use,6)?inp.use:-1, action,
      stance:G.Sim.stances.includes(inp.stance)?inp.stance:'stand',sprint:inp.sprint===true,
      jump:inp.jump===true,gesture:G.Sim.validGesture(inp.gesture)?inp.gesture:'' };
  }
  function accept(id,m) {
    if (!index(id,count) || sim.over || !bySeat[id].alive || m.type !== 'input') return false;
    const a=actors[id];
    if (!Number.isSafeInteger(m.seq) || m.seq<=a.seq || ![m.mx,m.my,m.dx,m.dy].every(Number.isFinite) ||
        Math.abs(m.mx)>1 || Math.abs(m.my)>1 || Math.abs(m.dx)>6.5 || Math.abs(m.dy)>6.5 ||
        !(m.use===-1 || index(m.use,6)) || typeof m.atk!=='boolean' || typeof m.pow!=='boolean' ||
        (m.stance!==undefined&&!G.Sim.stances.includes(m.stance)) ||
        (m.sprint!==undefined&&typeof m.sprint!=='boolean') || (m.jump!==undefined&&typeof m.jump!=='boolean') ||
        (m.gesture!==undefined&&!G.Sim.validGesture(m.gesture)) ||
        m.jumpH!==undefined||m.jumpV!==undefined||m.landT!==undefined||m.gestureT!==undefined) return false;
    const action=m.action;
    if (action != null) {
      if (!Array.isArray(action) || !(
        (action.length===1 && action[0]==='swap') ||
        (action.length===2 && action[0]==='box' && index(action[1],sim.boxes.length)) ||
        (action.length===3 && action[0]==='answer' && a.quiz && action[1]===a.quiz.id && index(action[2],3))
      )) return false;
      if (!a.action) a.action=action.slice();
    }
    a.seq=m.seq; a.last=sim.time;
    const c=a.control, d=Math.max(1,Math.hypot(m.dx,m.dy)/6.5);
    c.mx=m.mx; c.my=m.my; c.dx=m.dx/d; c.dy=m.dy/d;
    c.atk ||= m.atk; c.pow ||= m.pow;
    c.stance=m.stance??'stand';c.sprint=m.sprint===true;
    // 다음 네트워크 입력이 먼저 와도 방장이 아직 처리하지 않은 단발 동작은 지우지 않는다.
    if(m.jump===true&&!a.jumpHeld)c.jump=true;
    a.jumpHeld=m.jump===true;
    if(m.gesture&&!c.gesture)c.gesture=m.gesture;
    if (m.use!==-1) c.use=m.use;
    return true;
  }

  // 보급함과 여진석도 방장에서 거리·잠금·출제 번호를 다시 확인한다.
  sim.prompt=null;
  sim.request=(...a) => { if (sim.me.alive && !sim.over) pending=a; };
  const canOpen = (b,e) => b && e.alive && !b.open && !(b.lock>sim.time) &&
    Math.hypot(e.x-b.x,e.y-b.y)<1.5 && sim.los(e.x,e.y,b.x,b.y);
  function command(e,a) {
    const op=a.action; a.action=null;
    if (a.quiz && (!canOpen(sim.boxes[a.quiz.box],e) || sim.time>=a.quiz.until)) a.quiz=null;
    if (op && e.alive && !sim.over) {
      if (op[0]==='answer' && a.quiz && op[1]===a.quiz.id) {
        const box=sim.boxes[a.quiz.box], correct=a.quiz.order[op[2]]===0;
        a.quiz=null;
        if (correct) sim.openBox(box,e);
        else { box.lock=sim.time+8; sim.hurt(e,8,null,'shock'); }
        sim.privateEvent(e,{k:'answer',correct});
      } else if (!a.quiz && a.nextAt<=sim.time) {
        a.nextAt=sim.time+.2;
        if (op[0]==='swap' && e.stone) sim.swapStone(e);
        if (op[0]==='box' && canOpen(sim.boxes[op[1]],e)) {
          const order=[0,1,2];
          for(let j=2;j>0;j--){ const k=sim.ri(0,j); [order[j],order[k]]=[order[k],order[j]]; }
          a.quiz={id:++quizId,box:op[1],question:sim.ri(0,questions.length-1),order,until:sim.time+20};
        }
      }
    }
    e.quiz=!!a.quiz;
    if (!e.alive || a.quiz || sim.time-a.last>.35) {
      e.jumpQueued=a.jumpHeld=false;
      return controls();
    }
    const c=a.control;
    return {mx:c.mx,my:c.my,ax:e.x+c.dx,ay:e.y+c.dy,aimed:!!(c.dx||c.dy),atk:c.atk,pow:c.pow,use:c.use,
      stance:c.stance,sprint:c.sprint,jump:c.jump,gesture:c.gesture};
  }
  function collect() {
    // 메인 루프는 sim.ev를 한 프레임에 한 번 비운다. 원격 참가자 개인 알림은 방장 UI에 노출하지 않는다.
    for(let i=0;i<sim.ev.length;i++) {
      const ev=sim.ev[i];
      if (seenEvents.has(ev)) continue;
      seenEvents.add(ev);
      if (ev.audience!==0 && (batch.length<220 || ['answer','die','over','note','got','stone','sit'].includes(ev.k))) {
        const msg={...ev};
        if (ev.e) msg.e=ev.e.seat;
        if (ev.k!=='note' || !batch.some(q=>q.k==='note' && q.id===ev.id && q.audience===ev.audience)) batch.push(msg);
      }
      if (ev.audience!=null && ev.audience!==0) sim.ev.splice(i--,1);
    }
  }

  // 시시각각 변하는 좌표는 매번, 바닥·습득물·탈락 기록은 변경 시와 1초마다 전송한다.
  const wet0=sim.wet.slice();
  function ground() {
    return fields.map(key=>{
      const a=sim[key], row=[];
      for(let i=0;i<a.length;i++) {
        if (key==='na' ? a[i]<0 : a[i]<=0 || (key==='wet' && a[i]===wet0[i])) continue;
        row.push(i,key==='na'?a[i]:Math.max(1,Math.round(a[i]*10)));
      }
      return row;
    });
  }
  function snapshot(full) {
    const msg={type:'snapshot',seed,seq:++seq,time:round(sim.time),over:sim.over,winner:sim.winner?.seat??-1,
      zone:{...sim.zone},dark:round(sim.dark),events:packEffects(batch.splice(0)),
      people:bySeat.map(e=>[columns.map(k=>round(e[k]||0)),e.alive,stones.indexOf(e.stone),e.killer?.seat??-1,e.cause||'',
        e.inv.map(p=>p ? (code(p.id)+1)*16+p.n : 0),actors[e.seat].quiz,
        [e.stance,e.sprint,round(e.jumpH),round(e.jumpV),round(e.landT),e.gesture,round(e.gestureT)]]),
      proj:sim.proj.map(p=>[ref(p),p.id,round(p.x),round(p.y),round(p.t),p.src.seat,p.sx,p.sy,p.dur,p.vx,p.vy,p.fly]),
      boxes:sim.boxes.map(b=>b.open?-1:round(b.lock||0)),
      sit:sim.sit?{id:sim.sit.id,cx:sim.sit.cx,t:sim.sit.t,dur:sim.sit.dur}:null,
      rocks:sim.rocks.map(r=>[ref(r),r.x,r.y,r.fall,r.stone])};
    // 원본 events는 그대로 둔다. 바로 전 두 화면의 투척 표시만 선택 필드에 싣는다.
    // seq는 방장 입력과도 공유하므로 번호 차이 대신 실제 전송한 화면 수를 센다.
    if(throwHistory[0]||throwHistory[1])msg.recentThrows=throwHistory.filter(Boolean);
    const thrown=msg.events.filter(v=>Array.isArray(v)&&v[0]===2);
    throwHistory.push(thrown.length?[msg.seq,thrown]:null);
    if(throwHistory.length>2)throwHistory.shift();
    const picks=sim.picks.map(p=>[ref(p),round(p.x),round(p.y),p.k==='item'?code(p.id):-1-stones.indexOf(p.id),p.n||0]);
    const pk=JSON.stringify(picks);
    if (full || pk!==lastPicks) { msg.picks=picks; lastPicks=pk; }
    const groundState=ground(), key=JSON.stringify(groundState);
    if (full || key!==lastGround) { msg.ground=groundState; lastGround=key; }
    if (full || lastFeed!==sim.feed.length) {
      msg.feed=sim.feed.map(({k,v,c,t})=>[k,v,c,round(t)]); lastFeed=sim.feed.length;
    }
    return msg;
  }
  function broadcast() {
    const full=sim.over || fullClock<=0;
    if (full) fullClock=1;
    frameClock=sim.over ? .4 : .1;
    if (sim.over) finalFrames++;
    send(-1,snapshot(full));
  }

  // 유지 중인 메시와 효과가 같은 대상을 참조하도록 사라지지 않은 객체를 다시 쓴다.
  function syncList(list, rows, restore) {
    const old=new Map(list.map(p=>[p.netId,p]));
    list.length=0;
    for (const row of rows) {
      const object=old.get(row[0]) || {netId:row[0]};
      restore(object,row);
      list.push(object);
    }
  }
  function validMotion(state){
    if(!Array.isArray(state)||state.length!==7)return false;
    const [stance,sprint,h,v,land,gesture,remaining]=state;
    return G.Sim.stances.includes(stance)&&typeof sprint==='boolean'&&G.Sim.validGesture(gesture)&&
      [h,v,land,remaining].every(Number.isFinite)&&h>=0&&h<=.43&&Math.abs(v)<=2.9&&land>=0&&land<=.22&&
      remaining>=0&&remaining<=(G.Sim.gestureSeconds[gesture]||0);
  }
  function apply(m) {
    if (m.type!=='snapshot' || !Number.isSafeInteger(m.seq) || m.seq<=lastFrame || !Number.isFinite(m.time) ||
        typeof m.over !=='boolean' || (sim.over && !m.over) || (m.over && !index(m.winner,count)) ||
        !m.zone || !Array.isArray(m.people) || m.people.length!==count ||
        !Array.isArray(m.events) || !Array.isArray(m.proj) || !Array.isArray(m.rocks) ||
        !Array.isArray(m.boxes) || m.boxes.length!==sim.boxes.length) return false;
    for(const row of m.people) {
      if (!Array.isArray(row) || !Array.isArray(row[0]) || row[0].length!==columns.length ||
          !row[0].every(Number.isFinite) || !Array.isArray(row[5]) || row[5].length!==6 || typeof row[1]!=='boolean' ||
          !validMotion(row[7])) return false;
    }
    let receivedThrough=lastFrame;
    lastFrame=m.seq;
    idle=0; sim.time=m.time; sim.dark=m.dark; sim.zone={...m.zone}; sim.sit=m.sit;
    sim.over=m.over; sim.winner=m.over ? bySeat[m.winner] : null;
    m.people.forEach(([values,alive,stone,killer,cause,bag,quiz,motion],i)=>{
      const e=bySeat[i];
      columns.forEach((key,n)=>{e[key]=values[n];});
      e.alive=alive; e.stone=stones[stone]||null; e.killer=bySeat[killer]||null; e.cause=cause;
      e.inv=bag.map(v=>v?{id:items[(v>>4)-1],n:v%16}:null);
      e.quiz=!!quiz;
      [e.stance,e.sprint,e.jumpH,e.jumpV,e.landT,e.gesture,e.gestureT]=motion;
      if (i===seat) sim.prompt=quiz;
    });
    m.boxes.forEach((v,i)=>{sim.boxes[i].open=v===-1; sim.boxes[i].lock=v<0?0:v;});
    syncList(sim.proj,m.proj,(p,[,id,x,y,t,src,sx,sy,dur,vx,vy,fly])=>Object.assign(p,{id,x,y,t,src:bySeat[src],sx,sy,dur,vx,vy,fly}));
    syncList(sim.rocks,m.rocks,(r,[,x,y,fall,stone])=>Object.assign(r,{x,y,fall,stone}));
    if (m.picks) syncList(sim.picks,m.picks,(p,[,x,y,id,n])=>Object.assign(p,{x,y,k:id<0?'stone':'item',id:id<0?stones[-1-id]:items[id],n}));
    if (m.ground) fields.forEach((key,j)=>{
      const arr=sim[key], row=m.ground[j];
      if (key==='wet') arr.set(wet0); else arr.fill(key==='na'?-1:0);
      for(let n=0;n<row.length;n+=2) arr[row[n]]=key==='na' ? bySeat[row[n+1]].id : row[n+1]/10;
    });
    if (m.feed) sim.feed=m.feed.map(([k,v,c,t])=>({k,v,c,t,mine:k===sim.me.name||v===sim.me.name}));
    // 이미 받은 원본과 이미 복구한 화면은 건너뛴다. 피해, 투사체, 소지품은 현재 판정만 쓴다.
    if(Array.isArray(m.recentThrows)&&m.recentThrows.length<=2)for(const frame of m.recentThrows){
      if(!Array.isArray(frame))continue;
      const [id,rows]=frame;
      if(!Number.isSafeInteger(id)||id<=receivedThrough||id>=m.seq||!Array.isArray(rows)||rows.length>count)continue;
      receivedThrough=id;
      for(const raw of rows){
        if(!Array.isArray(raw)||raw[0]!==2||!index(raw[1],count)||!items.includes(raw[2])||
            !Number.isFinite(raw[3])||!Number.isFinite(raw[4]))continue;
        sim.ev.push({...eventData(raw),e:bySeat[raw[1]]});
      }
    }
    for(const raw of m.events) {
      const ev=eventData(raw);
      if (!ev?.k) continue;
      if (ev.audience!=null && ev.audience!==seat) continue;
      sim.ev.push(ev.e==null?{...ev}:{...ev,e:bySeat[ev.e]});
    }
    return true;
  }

  function receive(fromSeat,msg) {
    if (!msg || typeof msg!=='object' || msg.seed!==seed) return false;
    if (host) return fromSeat!==0 && accept(fromSeat,msg);
    return fromSeat===0 && apply(msg);
  }
  function drop(id) {
    if (!host || !index(id,count) || id===0 || sim.over || !bySeat[id].alive) return false;
    actors[id].quiz=null;
    sim.die(bySeat[id],null,'disconnect');
    collect();
    broadcast();
    return true;
  }
  function tick(dt, inp={}) {
    if (!Number.isFinite(dt) || dt<=0) return;
    dt=Math.min(.25,dt);
    if (!host) {
      if (sim.over) return;
      inputClock-=dt;
      // 앉기 전환과 걷기·정지 경계는 다음 정기 전송을 기다리지 않는다.
      const stance=G.Sim.stances.includes(inp.stance)?inp.stance:'stand';
      const lowMove=stance==='sit'&&!!(inp.mx||inp.my);
      if (sim.me.alive && (inputClock<=1e-8 || inp.atk || inp.pow || (inp.jump===true)!==sentJump || stance!==sentStance || lowMove!==sentLowMove || inp.gesture || index(inp.use,6) || pending)) {
        sentStance=stance;sentLowMove=lowMove;
        sentJump=inp.jump===true;
        send(0,makeInput(inp,pending)); pending=null; inputClock=.05;
      }
      // 다음 좌표가 오기 전까지 이미 확인받은 움직임만 짧게 이어 간다.
      idle+=dt;
      if (lastFrame && idle<=.11) for (const e of bySeat) if (e.alive) {
        const x=e.x,y=e.y;
        sim.shift(e,e.vx*dt,e.vy*dt);
        if(e.stance==='sit')e.walk+=Math.hypot(e.x-x,e.y-y);
        G.Sim.advanceMotion(e,dt);
      }
      return;
    }
    frameClock-=dt; fullClock-=dt;
    if (!sim.over) {
      if (sim.me.alive) accept(0,makeInput(inp,pending));
      pending=null;
      for (let time=dt; time>1e-9 && !sim.over;) {
        const d=Math.min(time,1/30), inputs=actors.map((a,i)=>command(bySeat[i],a));
        sim.step(d,inputs);
        for (const a of actors) {
          a.control.atk=a.control.pow=a.control.jump=false;
          a.control.use=-1;a.control.gesture='';
        }
        time-=d;
      }
      sim.prompt=actors[0].quiz;
    }
    collect();
    if (sim.over ? finalFrames===0 || (finalFrames<4 && frameClock<=1e-8) : frameClock<=1e-8) broadcast();
  }
  return {sim,tick,receive,drop};
}
