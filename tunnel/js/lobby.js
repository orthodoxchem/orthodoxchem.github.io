import { TunnelRoom, playerName, roomCode, platforms } from './room.js';

export function createLobby({root,G,store,start,unlock,packet,drop,disconnect}){
  const $=q=>root.querySelector(q);
  const make=(tag,value,cl)=>{const n=document.createElement(tag);n.textContent=value;if(cl)n.className=cl;return n;};
  root.innerHTML=`
    <header><div><small>TUNNEL 30　 /　 02　 ONLINE</small><h2 id="room-title">배틀로얄</h2></div>
      <button type="button" class="exit" aria-label="대기실 닫기">×</button></header>
    <form class="ticket">
      <div class="cols">
        <section>
          <div class="tabs"><button type="button" data-tab="public">공개 방</button><button type="button" data-tab="create">방 만들기</button><button type="button" data-tab="join">코드 입력</button></div>
          <p class="public-info">같은 주소로 온 사람끼리 모여. 처음 온 사람이 방장이 돼. 공개할 별명을 써 줘.</p>
          <label class="codebox" hidden>초대 코드 또는 링크<input name="invite" autocomplete="off" placeholder="8자리 코드" spellcheck="false" maxlength="320"></label>
          <label>내 별명<input name="alias" autocomplete="off" maxlength="10" required placeholder="이름을 정해 줘"></label>
          <label>동아리<select name="club"></select></label>
          <p class="clubinfo"></p>
        </section>
        <section class="arsenal">
          <div class="kicker"><b>초능력</b><span class="num"></span><button type="button" class="roll">무작위</button></div>
          <select name="group" aria-label="초능력 분류"></select>
          <div class="powers" role="group" aria-label="초능력 선택"></div>
          <p class="how"></p>
        </section>
      </div>
      <p class="smallprint">개인전 · 마지막 한 사람이 승리해. 방장과 직접 연결하며 PeerJS로 연결을 중개해. 방 안에서 별명과 선택 장비를 함께 볼 수 있어.</p>
      <button class="go" type="submit">방 만들기</button>
    </form>
    <section class="hall" hidden>
      <div class="stub"><div><small>초대 코드</small><strong></strong></div><button type="button" class="copy">초대 링크 복사</button></div>
      <input hidden class="fallback" aria-label="초대 링크" readonly>
      <div class="kicker"><b class="count"></b><span class="ready"></span></div>
      <ol class="roster"></ol>
      <p class="tip"></p><button type="button" class="go"></button>
    </section>
    <p class="msg" role="status" aria-live="polite"></p>`;
  const form=$('form'),f=form.elements,hall=$('.hall'),status=$('.msg');
  const powers=G.POWER_LIST;
  const saved=store.get('loadout',{});
  let room,join=false,publicRoom=false,view,power=powers.find(p=>p.id===saved.power)||powers[0];
  f.alias.value=playerName(saved.name)||'열차'+(100+Math.floor(Math.random()*900));
  for(const c of G.CLUBS)f.club.add(new Option(c.name,c.id));
  f.club.value=G.CLUBS.find(c=>c.id===saved.club)?.id||'chem';
  f.club.onchange=()=>{
    const c=G.CLUBS.find(c=>c.id===f.club.value);
    $('.clubinfo').textContent=c.perk+' · '+c.start.map(([id,n])=>G.ITEMS[id].name+' ×'+n).join(', ');
  };
  f.club.onchange();
  $('.num').textContent=powers.length+'종';
  for(const g of new Set(powers.map(x=>x.group)))f.group.add(new Option(g,g));
  function choose(p){
    power=p;f.group.value=p.group;
    const list=$('.powers');list.replaceChildren();
    for(const a of powers.filter(x=>x.group===p.group)){
      const b=make('button',a.name);b.type='button';
      b.setAttribute('aria-pressed',a===p);b.onclick=()=>{choose(a);$('.powers [aria-pressed=true]')?.focus({preventScroll:true});};list.append(b);
    }
    $('.how').replaceChildren(make('b',p.name+'　↻ '+p.cd+'초'),make('span',p.desc));
  }
  choose(power);
  f.group.onchange=()=>choose(powers.find(p=>p.group===f.group.value));
  $('.roll').onclick=()=>choose(powers[Math.floor(Math.random()*powers.length)]);
  function tab(kind){
    join=kind==='join';publicRoom=kind==='public';$('.public-info').hidden=!publicRoom;
    for(const b of root.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===kind);
    $('.codebox').hidden=!join;f.invite.required=join;
    $('.ticket .go').textContent=publicRoom?'공개 방 빠른 입장':join?'초대받은 방에 접속':'방 만들고 초대하기';
    status.textContent='';
  }
  for(const b of root.querySelectorAll('[data-tab]'))b.onclick=()=>tab(b.dataset.tab);
  function setup(message=''){
    view=null;room=null;form.hidden=false;hall.hidden=true;$('.fallback').hidden=true;
    status.textContent=message;$('.exit').setAttribute('aria-label','대기실 닫기');
  }
  const invitation=()=>location.origin+location.pathname+'#room='+view.code;
  $('.copy').onclick=async()=>{
    const url=invitation();
    try{await navigator.clipboard.writeText(url);status.textContent='초대 링크를 복사했어. 같이 할 친구에게 보내 줘.';}
    catch{const field=$('.fallback');field.hidden=false;field.value=url;field.select();status.textContent='링크를 길게 누르거나 Ctrl+C로 복사해 줘.';}
  };
  function draw(v){
    view=v;form.hidden=true;hall.hidden=false;status.textContent=v.notice||'';
    const waiting=v.phase==='connecting',busy=v.phase==='starting',roster=$('.roster'),go=$('.hall .go');
    $('.exit').setAttribute('aria-label',v.host?'방 닫기':'방 나가기');
    $('.stub strong').textContent=waiting?'···· ····':v.code.slice(0,4)+' '+v.code.slice(4);
    $('.copy').disabled=waiting||busy;
    const platform=platforms.indexOf(v.code);
    $('.stub small').textContent=platform>=0?'공개 방 '+(platform+1)+' · 초대 코드':'초대 코드';
    $('.count').textContent=waiting?'연결 중…':'참가자 '+v.players.length+' / 30';
    $('.ready').textContent=waiting?'':v.players.filter(p=>p.ready).length+'명 준비';
    roster.replaceChildren();
    v.players.forEach((p,i)=>{
      const row=make('li','',i===v.seat?'self':'');
      row.append(make('b',p.name+(i===v.seat?' · 나':'')),make('span',G.CLUBS.find(c=>c.id===p.club)?.name+' · '+(powers.find(a=>a.id===p.power)?.name||'?')),make('em',i===0?'방장':p.ready?'준비':'대기',p.ready?'ok':''));
      roster.append(row);
    });
    const ready=v.players[v.seat]?.ready;
    go.disabled=waiting||busy||(v.host&&!v.canStart);
    go.textContent=waiting?'연결 중…':busy?'동시 출발 확인 중…':v.host?'경기 시작':ready?'준비 취소':'준비 완료';
    $('.tip').textContent=waiting?'연결에 몇 초 걸릴 수 있어. 창을 열어 둬.':v.host?
      (v.players.length===1?(platform>=0?'다음 참가자를 기다리고 있어. 초대 링크로 친구를 불러도 돼.':'혼자서는 출발할 수 없어. 친구에게 초대 링크를 보내 줘.'):v.canStart?'모두 준비됐어. 경기가 끝날 때까지 이 창을 열어 둬.':'참가자 전원이 준비되면 출발할 수 있어.'):
      ready?'방장이 시작할 때까지 기다려 줘.':'참가자와 장비를 확인하고 준비를 눌러 줘.';
  }
  function shutdown(){
    const old=room;room=null;view=null;old?.shutdown();if(root.open)root.close();
  }
  function leave(){shutdown();}
  $('.exit').onclick=leave;
  root.oncancel=e=>{e.preventDefault();leave();};
  $('.hall .go').onclick=()=>{
    if(!room||!view)return;
    unlock();
    if(view.host)room.begin();else room.ready(!view.players[view.seat]?.ready);
  };
  form.onsubmit=e=>{
    e.preventDefault();if(room)return;
    const person={name:playerName(f.alias.value),club:f.club.value,power:power.id};
    const code=join?roomCode(f.invite.value):null;
    if(!person.name){status.textContent='한글·영문·숫자로 별명을 입력해 줘.';f.alias.focus();return;}
    if(join&&!code){status.textContent='초대 링크나 8자리 코드를 확인해 줘.';f.invite.focus();return;}
    unlock();store.set('loadout',person);
    function connect(preferred,idx=0){
      const channel=publicRoom?platforms[idx]:null;
      const active=room=new TunnelRoom({
        change:draw,packet,drop,powers:new Set(powers.map(p=>p.id)),
        start:config=>{if(active!==room)return;root.close();start(config);},
        close:(reason,why)=>{
          if(active!==room)return;
          if(!root.open){disconnect(reason);return;}
          if(publicRoom){
            if(preferred===null && why==='unavailable-id')return connect(channel,idx);
            if(why==='full'||why==='playing'){
              if(idx+1<platforms.length)return connect(null,idx+1);
              reason='지금은 모든 공개 방이 경기 중이야. 방 만들기로 초대할 수도 있어.';
            }
          }
          setup(reason);
        }
      });
      active.open(person,preferred,channel).catch(e=>{active.shutdown();if(room===active)setup(e.message);});
    }
    connect(code);
  };
  return {
    open(raw='',message=''){
      shutdown();const code=roomCode(raw);tab(code?'join':'public');f.invite.value=code;
      setup(message);root.showModal();root.scrollTop=0;
      if(location.hash.startsWith('#room='))history.replaceState(null,'',location.pathname+location.search);
    },
    shutdown,send:(to,data)=>room?.send(to,data)
  };
}
