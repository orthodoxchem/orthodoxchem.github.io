// 방은 게임이 열려 있는 동안에만 존재한다. 신호 서버에는 별명과 플레이 기록을 저장하지 않는다.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const prefix = 'oxc-t30-v3-';
const MAX = 30;
// 공개 승강장은 같은 주소로 먼저 접속한 기기 한 곳만 등록에 성공한다.
export const platforms = Object.freeze(['TUNNEL2A','TUNNEL2B','TUNNEL2C','TUNNEL2D','TUNNEL2E']);
const clubs = ['chem', 'phys', 'bio', 'earth', 'info'];
const codePattern = /^[A-HJ-NP-Z2-9]{8}$/;
const nonce = () => crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff;
const randomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), x => alphabet[x % 32]).join('');
export function roomCode(raw) {
  const s = String(raw || '').trim().split('#room=').at(-1).toUpperCase().replace(/[\s-]/g, '');
  return codePattern.test(s) ? s : '';
}
export function playerName(raw) {
  return typeof raw === 'string' ? raw.normalize('NFC').replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 _-]/g, '').trim().replace(/ +/g,' ').slice(0,10).trim() : '';
}
const validPower = id => typeof id === "string" && /^[a-zA-Z0-9_-]{1,32}$/.test(id);
const validPlayer = p => !!(p && p.name && playerName(p.name) === p.name && clubs.includes(p.club) && validPower(p.power));
const validList = a => Array.isArray(a) && a.length >= 2 && a.length <= MAX && a.every(validPlayer)
  && new Set(a.map(p => p.name.toLowerCase())).size === a.length;
const errors = {
  'peer-unavailable':'방이 없어. 초대 코드와 방장이 접속 중인지 확인해 줘.',
  'unavailable-id':'이미 사용 중인 방 번호야. 방을 다시 만들어 줘.',
  'browser-incompatible':'이 브라우저는 실시간 연결을 지원하지 않아. 최신 브라우저에서 열어 줘.',
  'network':'방 연결 서버에 닿지 않아. 인터넷 연결을 확인한 뒤 다시 시도해 줘.',
  'webrtc':'친구와 직접 연결하지 못했어. 다른 네트워크에서 다시 시도해 줘.',
  full:'이미 30명이 모였어.', playing:'벌써 경기가 시작됐어.', duplicate:'이미 있는 이름이야. 다른 별명으로 들어와 줘.',
  version:'게임 버전이 달라. 모두 새로고침한 뒤 다시 만나자.', left:'방장이 방을 닫았어.',
  timeout:'응답이 늦어서 연결이 끊겼어. 방 번호와 네트워크를 확인해 줘.',
  cancel:'경기 준비 중 연결이 끊겼어. 대기실에서 다시 시작해 줘.',
};
const pick = p => ({name:p.name,club:p.club,power:p.power});
export class TunnelRoom {
  constructor({change, start, packet, drop, close, Peer, powers, now = () => Date.now()}) {
    this.emit=change; this.startGame=start; this.onPacket=packet; this.onDrop=drop; this.onClose=close;
    this.valid=p=>validPlayer(p)&&(!powers||powers.has(p.power));
    this.Peer=Peer; this.now=now; this.phase='idle'; this.links=new Map(); this.members=[];
    this.notice=''; this.host=false; this.seat=0; this.code=''; this.peer=null; this.seed=0;
  }
  get canStart() {
    return this.host && this.phase==='lobby' && this.members.length >= 2 &&
      this.members.every(p => p.ready && (!p.link || p.link.conn.open));
  }
  view() {
    const {phase,host,seat,code,canStart,notice}=this;
    return {phase,host,seat,code,canStart,notice,players:this.members.map(p=>({...pick(p),ready:p.ready}))};
  }
  async open(person,code=null,platform=null) {
    if (this.phase!=='idle' || !this.valid(person) || (platform!==null && !platforms.includes(platform)) || (code!==null && !roomCode(code))) throw new Error('별명과 초대 코드를 확인해 줘.');
    this.host=code===null; this.code=this.host?(platform||randomCode()):roomCode(code); this.person=pick(person);
    this.phase='connecting'; this.deadline=this.now()+25000;
    this.timer=setInterval(()=>this.watch(),1500);
    this.emit(this.view());
    try {
      if (!this.Peer) {
        await import('../vendor/peerjs.min.js');
        this.Peer=window.Peer;
      }
      if (this.phase!=='connecting') return;
      // 각 방마다 새 피어를 만든다. 게임은 HTTPS에서만 외부 신호 서버를 사용한다.
      const peer=this.peer=new this.Peer(prefix+(this.host?this.code:'p-'+randomCode()+randomCode()),{secure:true,debug:0});
      peer.on('open',()=>{
        if(this.phase!=='connecting')return;
        if(this.host) {
          this.phase='lobby'; this.members=[{...this.person,ready:true}]; this.emit(this.view());
        } else {
          const conn=peer.connect(prefix+this.code,{reliable:true,serialization:'binary',label:'t30-v3'});
          if (!conn) return this.fail('network');
          this.attach(conn);
        }
      });
      peer.on('connection',conn=>{
        if(!this.host || conn.label!=='t30-v3' || this.phase==='closed' || this.links.size>=MAX+3 || this.links.has(conn.peer)) {conn.close();return;}
        this.attach(conn);
      });
      peer.on('error',err=>{
        if(this.phase==='closed')return;
        if(this.phase==='playing' || (this.host && this.phase==='lobby' && ['webrtc','peer-unavailable'].includes(err.type)))return;
        this.fail(err.type);
      });
      peer.on('disconnected',()=>{
        if(this.phase!=='closed' && this.phase!=='playing')this.fail('network');
      });
    } catch { this.fail('network'); }
  }
  attach(conn) {
    const link={conn,last:this.now(), admitted:false,seat:-1, ack:false, actions:0, window:this.now()};
    this.links.set(conn.peer,link);
    conn.on('open',()=>{
      if(!this.host)this.sendOne(link,{t:'join',p:this.person,v:3});
      else if(this.phase!=='lobby')this.reject(link,'playing');
    });
    conn.on('data',raw=>{
      if(this.phase==='closed' || this.links.get(conn.peer)!==link)return;
      if(typeof raw!=='string' || raw.length>(this.host?1800:160000))return this.disconnected(link);
      if(this.now()-link.window>1000){link.window=this.now();link.actions=0;}
      if(++link.actions>160)return this.disconnected(link);
      let msg;
      try{msg=JSON.parse(raw);}catch{return;}
      if(!msg || typeof msg.t!=='string')return;
      link.last=this.now();
      if(msg.t==='pulse')return;
      if(msg.t==='exit')return this.disconnected(link);
      if(this.host)this.inHost(link,msg);else this.inGuest(link,msg);
    });
    conn.on('close',()=>this.disconnected(link));
    conn.on('error',()=>this.disconnected(link));
  }
  sendOne(link,msg) {
    if(!link?.conn.open)return;
    try { link.conn.send(typeof msg==='string'?msg:JSON.stringify(msg)); }
    catch { queueMicrotask(()=>this.disconnected(link)); }
  }
  reject(link,why) {
    this.sendOne(link,{t:'stop',why});
    this.links.delete(link.conn.peer);
    setTimeout(()=>link.conn.close(),350);
  }
  inHost(link,m) {
    if(!link.admitted) {
      if(m.t!=='join' || m.v!==3 || !this.valid(m.p))return this.reject(link,'version');
      if(this.phase!=='lobby')return this.reject(link,'playing');
      if(this.members.length>=MAX)return this.reject(link,'full');
      if(this.members.some(p=>p.name.toLowerCase()===m.p.name.toLowerCase()))return this.reject(link,'duplicate');
      link.admitted=true;
      this.members.push({...pick(m.p),ready:false,link});
      this.publish(); return;
    }
    switch(this.phase){
      case 'lobby':
        if(m.t==='ready' && typeof m.ready==='boolean'){
          const person=this.members.find(p=>p.link===link);
          if(person && person.ready!==m.ready){ person.ready=m.ready; this.publish(); }
        }
        break;
      case 'starting':
        if(m.t==='ack' && m.seed===this.seed) { link.ack=true; this.tryLaunch(); }
        break;
      case 'playing':
        if(m.t==='game' && m.data?.type==='input' && link.seat>0)this.onPacket(link.seat,m.data);
        break;
    }
  }
  inGuest(link,m) {
    if(m.t==='stop')return this.fail(m.why);
    if(m.t==='list' && ['connecting','lobby','starting'].includes(this.phase)) {
      if(!validList(m.players) || !m.players.every(this.valid) || !Number.isInteger(m.seat) || m.seat<1 || m.players[m.seat]?.name!==this.person.name)return this.fail('version');
      link.admitted=true; link.seat=0; this.seat=m.seat;
      this.phase='lobby'; this.members=m.players.map(p=>({...pick(p),ready:p.ready===true}));
      this.emit(this.view());return;
    }
    if(this.phase==='lobby' && m.t==='prepare' && this.members.every(p=>p.ready) && Number.isSafeInteger(m.seed)){
      this.phase='starting';this.deadline=this.now()+12500;this.seed=m.seed;this.emit(this.view());
      this.sendOne(link,{t:'ack',seed:m.seed}); return;
    }
    if(this.phase==='starting' && m.t==='go' && m.seed===this.seed && validList(this.members)){
      this.launch();return;
    }
    if(this.phase==='playing' && m.t==='game' && m.data?.type==='snapshot')this.onPacket(0,m.data);
  }
  publish() {
    if(!this.host || this.phase!=='lobby')return;
    const state=this.view();
    this.members.forEach(({link},i)=>{if(link){link.seat=i;this.sendOne(link,{t:'list',players:state.players,seat:i});}});
    this.emit(state);
  }
  ready(value) {
    if(this.host || this.phase!=='lobby')return;
    this.sendOne(this.links.values().next().value,{t:'ready',ready:!!value});
  }
  begin() {
    if(!this.canStart)return false;
    this.seed=nonce()||1;this.phase='starting';this.deadline=this.now()+8500;this.notice='';
    for(const {link} of this.members.slice(1)){link.ack=false;this.sendOne(link,{t:'prepare',seed:this.seed});}
    this.emit(this.view()); return true;
  }
  tryLaunch(){
    if(this.phase!=='starting' || this.members.length<2 || !this.members.slice(1).every(p=>p.link.ack && p.link.conn.open))return;
    for(const {link} of this.members.slice(1))this.sendOne(link,{t:'go',seed:this.seed});
    this.launch();
  }
  launch() {
    this.phase='playing';
    if(this.host)for(const link of this.links.values())if(!link.admitted)this.reject(link,'playing');
    // 경기 중 새 참가를 막고, 이미 연결된 데이터 채널만 유지한다.
    this.startGame({players:this.members.map(pick),seat:this.seat,seed:this.seed,host:this.host});
  }
  send(to,data) {
    if(this.phase!=='playing')return;
    const raw=JSON.stringify({t:'game',data});
    for(const link of this.links.values()) {
      if(!link.admitted || (to!==-1 && to!==link.seat))continue;
      const n=link.conn.dataChannel?.bufferedAmount||0;
      if(n>192000 && !data.over && this.host)continue;
      this.sendOne(link,raw);
    }
  }
  disconnected(link) {
    if(this.phase==='closed' || this.links.get(link.conn.peer)!==link)return;
    this.links.delete(link.conn.peer);
    try{link.conn.close();}catch{}
    if(!this.host)return this.fail('left');
    if(!link.admitted)return;
    if(this.phase==='playing'){this.onDrop(link.seat);return;}
    this.members=this.members.filter(p=>p.link!==link);
    if(this.phase==='starting'){this.phase='lobby';this.notice=errors.cancel;}
    this.publish();
  }
  watch() {
    if(this.phase==='closed')return;
    if(this.phase==='connecting' && this.now()>this.deadline)return this.fail('timeout');
    if(this.phase==='starting' && this.now()>this.deadline){
      if(!this.host)return this.fail('timeout');
      this.phase='lobby'; this.notice=errors.cancel;
      for(const p of this.members.slice(1))if(!p.link.ack)p.ready=false;
      this.publish();
    }
    for(const link of this.links.values()){
      if(this.now()-link.last>18000)this.disconnected(link);
      else this.sendOne(link,{t:'pulse'});
    }
  }
  fail(why) {
    if(this.phase==='closed')return;
    this.shutdown();
    this.onClose(Object.hasOwn(errors,why)?errors[why]:errors.network,why);
  }
  shutdown() {
    if(this.phase==='closed')return;
    this.phase='closed';clearInterval(this.timer);
    for(const link of this.links.values())this.sendOne(link,this.host?{t:'stop',why:'left'}:{t:'exit'});
    this.links.clear();
    const old=this.peer; if(old)setTimeout(()=>{try{old.destroy();}catch{}},200);
  }
}
