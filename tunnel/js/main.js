import {makeMovement} from './movement.js';
// 시작, 게임 루프, 조작, 카메라. 이야기(퀘스트, 대사)는 story.js 가 맡는다. (통합 담당 소유)
import {createCoach} from './coach.js';
import {createFlood} from './flood.js';
import {chapters as legacyChapters} from './story_book.js';
import {createMinimap} from './minimap.js';
import {makeGuide} from './guide.js';
import { createMatch } from './match.js';
import { createLobby } from './lobby.js';
import { createSurface } from './surface.js';
import { createFields } from './fieldUI.js';
import { fieldTitle } from './fieldGame.js';
import { connectIncidents, afterChapter, registerIncidents } from './incidents.js';
import { THREE } from './lib.js';
import { G, M, m, EYE, MAP_SEED, clamp, lerp, store } from './const.js';
import { createEngine } from './engine.js';
import { createStory } from './story.js';
import { createBattle } from './battle.js';

const $ = s => document.querySelector(s), qs = new URLSearchParams(location.search);
const oldAt=Object.hasOwn(legacyChapters,qs.get('at'))||['q6','q8','q9','q10','q11','camp','stones'].includes(qs.get('at'));
const short = qs.get('legacy')!=='1' && location.hash!=='#ending' && !oldAt;
const canvas = $('#gl'), bootEl = $('#boot'), bootBar = $('#bootbar i'), bootMsg = $('#bootmsg');
const boot = (f, s) => { bootBar.style.width = Math.round(clamp(f, 0, 1) * 100) + '%'; if (s) bootMsg.textContent = s; };
// 모듈 하나가 깨져도 게임은 돈다: 불러오기에 실패하면 임시 모듈로 대신한다
async function mod(name, key) { try { const x = await import(`./${name}.js`); if (typeof x[key] !== 'function') throw new Error(key + ' 없음'); return x[key]; } catch (e) { console.error(`[${name}.js] 불러오기 실패 → 임시 모듈`, e); return (await import('./stubs.js'))[key]; } }
const safe = (o, f, ...a) => { if (!o || typeof o[f] !== 'function') return; try { return o[f](...a); } catch (e) { if (!safe.seen.has(f + e.message)) { safe.seen.add(f + e.message); console.error(`[${f}]`, e); } } }; safe.seen = new Set();

registerIncidents(G);
const { W } = G;
const touchDev = matchMedia('(pointer:coarse)').matches;
let quality = qs.get('q') || store.get('q', null) || (touchDev ? 'low' : 'mid');
const engine = createEngine(canvas, { quality });
if (engine.soft && !qs.get('q')) { quality = 'low'; engine.setQuality('low'); }

let sim = null, world, chars, fx, ui, audio, ending = null, story = null, state = 'boot', paused = false, mute = store.get('mute', false);
let shake = 0, kick = 0, tm = 0, ending3d = false;
const view = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, dirX: 1, dirZ: 0, eyeY: 0 };
const inp = { mx: 0, my: 0, ax: 0, ay: 0, atk: false, use: -1, pow: false, aimed: true }, keys = {}, mouse = { dx: 0, dy: 0, locked: false, drag: false, down: false, moved: 0 };
const calm = matchMedia('(prefers-reduced-motion:reduce)');
// story = 지금 판을 이끄는 쪽. 이야기(tale) 또는 배틀로얄(battle). 둘은 같은 모양의 객체다.
let coach,guide,moves,minimap,flood;
let tale = null, battle = null, mode = 'story', lobby, surface, fields, match, netAt=0, pumpTimer;
const newSim = () => new G.Sim({ seed: qs.has('seed') ? +qs.get('seed') : 7, mapSeed: MAP_SEED, club: 'chem', duo: true, cast: true, story: true });

// ── UI 와 이야기가 부르는 것 ──
const api = {
  G, store, engine, short,
  get sim() { return sim; }, get state() { return state; }, get quality() { return quality; }, get mute() { return mute; }, get found() { return tale ? new Set([...tale.found, ...battle.found]) : new Set(); }, get mode() { return mode; }, get battleOpt() { return bopt; }, get touch() { return touchDev; }, get notes() { return tale ? tale.notes.concat(battle.notes.filter(n => !tale.notes.some(q => q.id === n.id))) : []; },
  setQuality(q) { quality = q; store.set('q', q); engine.setQuality(q); safe(chars, 'setQuality', q); },
  setMute(v) { mute = !!v; store.set('mute', mute); safe(audio, 'setMute', mute); },
  startBattle(code) { if(state==='title')lobby.open(typeof code==='string'?code:''); },
  get fieldLabel(){return fieldTitle(store);},
  fieldSound(name){safe(audio,'play',name);},
  startFields(){
    if(!short||!['title','result'].includes(state)||mode==='battle'||!fields)return;
    moves.reset();coach.exit();guide.draw(false);minimap.hide();flood.update(null,0);
    state='field';mode='story';paused=false;ending3d=false;unlock();
    safe(ending,'hide');tale.cleanup();safe(chars,'reset',sim);
    safe(audio,'unlock');safe(audio,'stopScene');safe(audio,'setMute',mute);
    canvas.classList.remove('lost-focus');$('#ui').hidden=true;
    fields.start();
  },
  start(o) {
    if(state!=='title')return;
    if(!o?.cont && api.saved && !confirm('이야기를 처음부터 시작하면 현재 장면의 저장 기록이 바뀌어. 시작할까?'))return;
    if(!short&&o?.cont&&store.get('surface',null))return enterSurface({},true);
    if(!short&&!o?.cont){store.set('surface',null);store.set('cp',null);}
    const s=o?.cont?api.saved:null;
    mode='story';story=tale;begin(s?.name,s);
  },
  get legacySaved() { return store.get('surface',null)||store.get('cp',null); },
  get saved() {
    const cp=short?store.get('four',null):api.legacySaved;
    return short&&cp?.name==='signal'?{...cp,title:'민서가 간 카페칸'}:cp;
  },
  switchEdition() {
    if(state!=='title')return;
    const url=new URL(location.href);url.search='';url.hash='';
    if(short){url.searchParams.set('legacy','1');url.searchParams.set('resume','1');}
    location.assign(url);
  },
  restart() {
    if(mode==='battle'){toTitle();lobby.open();return;}
    if (story && paused && state === 'play') {
      ending3d=false;
      moves?.reset();guide?.cancel();setPaused(false);story.retry();lock();
    }
    else begin();
  },
  surface(flags) { enterSurface(flags,false); },
  toTitle() { toTitle(); },
  pause() { setPaused(true); }, resume() { setPaused(false); lock(); }, lock() { lock(); },
  interact() { story && story.interact(); }, answer(i) { story && story.choice && story.choice.pick(i); },
  ending(d) { ending3d = true; safe(ending, 'show', d); }, result(d) { state = 'result'; unlock(); safe(ui, 'result', d); },
  shake(v) { shake = Math.max(shake, v); },
};
function lock() { if (story?.lock||story?.choice||ui?.notesOpen||touchDev || qs.has('nolock')) return; try { const p = canvas.requestPointerLock && canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch { } }
function unlock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch { } }

function enterSurface(flags,resume) {
  moves?.reset();coach?.exit();guide?.draw(false);canvas.classList.remove('lost-focus');
  minimap?.hide();state='surface';mode='story';paused=false;ending3d=false;
  unlock();safe(ending,'hide');tale.cleanup?.();safe(chars,'reset',sim);safe(ui,'setPaused',false);
  safe(audio,'setMute',true);$('#ui').hidden=true;$('#surface').hidden=false;
  surface.start(flags,resume);
}
function startNetwork(config){
  const powers = new Set(G.POWER_LIST.map(p=>p.id));
  if(config.players.some(p=>!powers.has(p.power))) { toTitle();lobby.open('', '버전이 달라. 함께 새로고침한 뒤 다시 모여 줘.');return; }
  match=createMatch({...config,G,mapSeed:MAP_SEED,send:(to,data)=>lobby.send(to,data)});
  if(config.host)connectIncidents(match.sim,G,config.seed);
  mode='battle';story=battle;netAt=performance.now();
  begin();
  pumpTimer=setInterval(()=>{if(state==='play' && match && performance.now()-netAt>100)networkStep(performance.now(),true);},60);
}
function networkStep(now,idle=false){
  if(!match || state!=='play')return;
  let left=Math.min(1.25,(now-netAt)/1000);
  if(left<=0)return;
  netAt=now;
  const cmd=(paused||idle||!sim.me.alive)?{mx:0,my:0,ax:sim.me.x+Math.cos(view.yaw),ay:sim.me.y+Math.sin(view.yaw),use:-1}:inp;
  // 정상 프레임과 비활성 탭에서 같은 속도로 경기 시간을 센다.
  while(left>0.00001 && state==='play'){
    const d=Math.min(.05,left);left-=d;match.tick(d,cmd);
    cmd.use=-1;cmd.atk=cmd.pow=cmd.jump=false;cmd.gesture='';
    ctx.sim=sim;ctx.me=sim.me;ctx.state=state;ctx.story=battle.hud;
    battle.update(d,ctx);events(ctx);
  }
}
function begin(startAt, save) {
  if(mode==='battle' && (!match || state!=='title'))return;
  moves?.reset();coach?.exit(); guide?.cancel(); tale.cleanup?.();
  safe(audio, 'unlock'); sim = mode==='battle'?match.sim:newSim(); T30.sim = sim; shake = kick = 0; paused = false; ending3d = false; view.pitch = 0; for (const k in keys) keys[k] = 0; Object.assign(inp, { mx: 0, my: 0, atk: false, use: -1, pow: false });
  safe(ending, 'hide'); safe(ui, 'startMatch', sim); state = 'play';
  if (typeof startAt === 'string') { story.startAt = startAt; story.save = save || null; }
  story.reset(sim); safe(chars, 'reset', sim); safe(fx, 'reset', sim); safe(world, 'reset', sim);
  if (mode==='story' && qs.has('pos')) { const [x, y, a, p] = qs.get('pos').split(',').map(Number); if (sim.walk(x, y)) { sim.me.x = x; sim.me.y = y; } view.yaw = a || 0; view.pitch = p || 0; }
}
function toTitle() {
  if(state==='field'){fields.stop();$('#ui').hidden=false;}
  moves?.reset();coach?.exit();guide?.draw(false);
  clearInterval(pumpTimer);match=null;lobby?.shutdown();tale?.cleanup?.();
  if(state==='surface'){surface.stop(); $('#surface').hidden=true;$('#ui').hidden=false;safe(audio,'setMute',mute);}
  moves?.reset();guide?.cancel();coach?.exit(); mode = 'story'; story = tale; unlock(); safe(ending, 'hide'); ending3d = false; state = 'title'; paused = false; sim = newSim(); T30.sim = sim; story.stage(sim); safe(chars, 'reset', sim); safe(fx, 'reset', sim); safe(world, 'reset', sim); titleView(); safe(ui, 'showTitle', { found: api.notes.filter(n => api.found.has(n.id)).length, total: api.notes.length }); }
function setPaused(v) { if (state !== 'play') return; paused = v; if (v) {
    for(const k in keys)keys[k]=0;
    mouse.adjust=null;mouse.down=false;
    if(mode==='story'&&tale.S.dial?.kind==='relief')tale.S.dial.cancel=true;
    Object.assign(inp,{mx:0,my:0,atk:false,pow:false,use:-1});
    if(mode==='battle')battle.takeSwing();
    unlock();
  } safe(ui, 'setPaused', v); }
const titleView = () => { const c = sim.cars[3]; sim.me.x = c.x0 - 7.5; sim.me.y = 22.6; view.yaw = -0.16; view.pitch = 0.03; };

// ── 조작 ──
addEventListener('keydown', e => {
  if (state==='field'||state==='surface'||$('#lobby').open||e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code;
  if(k==='Escape' && moves?.expanded){moves.close();return;}
  if (k === 'Escape' || k === 'KeyP') { if (state === 'play') { if (paused) api.resume(); else setPaused(true); } return; }
  if (k === 'KeyN' && state !== 'boot') { safe(ui, 'notes'); if(ui.notesOpen)unlock();return; }
  if(ui?.notesOpen)return;
  if (state !== 'play' || paused) return; if (/^(Arrow|Space|Tab)/.test(k)) e.preventDefault(); if(mode==='story' && tale.S.dial && (k==='ArrowLeft'||k==='ArrowRight')){
    keys[k]=0;if(!e.repeat)tale.S.nudge+=(k==='ArrowLeft'?-1:1)*(tale.S.dial.fine?.0025:.01);return;
  }
  // 두 렌더 프레임 사이에 눌렀다 놓아도 첫 동작이 사라지지 않는다. 길게 누르면 기존 연속 조작이 이어진다.
  if(mode==='story'&&tale.S.four&&tale.S.dial&&!keys[k]&&!e.repeat&&(k==='KeyA'||k==='KeyD')){
    tale.S.nudge+=(k==='KeyA'?-1:1)*(tale.S.dial.fine?.01:.04);
  }
  keys[k] = 1; if (e.repeat) return;
  if (story.choice) { if (/^(Digit|Numpad)[1-4]$/.test(k)) { const i = +k[k.length - 1] - 1; if (i < story.choice.n) story.choice.pick(i); } return; }
  if(moves.key(k))return;
  if (k === 'Enter' || k === 'NumpadEnter') { story.next(); return; }
  if (/^Digit[1-6]$/.test(k)) inp.use = +k[5] - 1;
  if (k === 'Space') { if (story.lock) story.next(); else inp.pow = true; }
  if (k === 'KeyG' && mode==='story')guide.toggle();
  if (k === 'KeyQ' && mode==='battle') battle.attack();
  if (k === 'KeyF' || k === 'KeyE') {if(story.hud?.hot?.near)moves.reach();story.interact();} if (k === 'KeyR') story.pal(); if (k === 'KeyH') story.hint();
});
addEventListener('keyup', e => { keys[e.code] = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; mouse.drag = false;mouse.down=false;mouse.adjust=null;if(ui?.input){ui.input.hatchHeld=false;ui.input.holdCancel=true;} });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && !ending3d) setPaused(true); });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('mousedown', e => {
  if (state !== 'play' || paused || ui?.notesOpen) return; mouse.moved = 0; mouse.down = true;
  if(mode==='story'&&tale.S.four&&tale.S.dial&&e.button===0){mouse.adjust=tale.S.dial;mouse.pushed=false;return;}
  if (!mouse.locked && !touchDev && !qs.has('nolock') && !story.choice) { lock(); if (story.lock) story.next(); else if(mode==='battle' && e.button===0)battle.attack(); return; }
  if (e.button === 0) { if (story.choice) return; if (story.lock) story.next(); else if(mode==='battle')battle.attack(); else {if(story.hud?.hot?.near)moves.reach();story.interact();} } else if (e.button === 2) mouse.drag = true;
});
addEventListener('mouseup', () => {
  if(mouse.adjust&&!mouse.pushed&&state==='play'&&!paused&&mouse.adjust===tale.S.dial&&mouse.moved<4)story.interact();
  mouse.adjust=null;mouse.drag=false;mouse.down=false;
});
addEventListener('mousemove', e => {
  if(mouse.adjust)mouse.moved+=Math.abs(e.movementX||0)+Math.abs(e.movementY||0);
  if (mouse.locked || mouse.drag || (mouse.down && !mouse.locked)) { mouse.dx += e.movementX || 0; mouse.dy += e.movementY || 0; }
});
document.addEventListener('pointerlockchange', () => { const was = mouse.locked; mouse.locked = document.pointerLockElement === canvas; if (was && !mouse.locked && state === 'play' && !paused && !story.choice && !ui?.notesOpen && !ending3d) setPaused(true); });

function readInput(dt) {
  const me = sim.me, ti = (ui && ui.input) || {}, sens = 0.0023, lk = story.lock || !!story.choice;
  const lid=mode==='story'&&tale.S.dial;
  if(lid?.physics){
    const pushing=mouse.down&&mouse.adjust===lid&&(lid.kind==='relief'||mouse.moved<4);
    if(pushing)mouse.pushed=true;
    lid.held=!!(keys.KeyE||keys.KeyF||ti.hatchHeld||pushing);
    if(lid.kind==='relief'){
      // 앞 대화를 넘긴 키를 떼기 전에 손잡이가 저절로 뜨지 않게 한다.
      if(lid.held&&!lid.wasDown&&!lid.press&&!pushing)lid.held=false;
      if(ti.holdCancel){lid.cancel=true;ti.holdCancel=false;}
    }
  }
  if (ti.pause) { ti.pause = false; setPaused(true); return; }
  if (ti.next) { ti.next = false; story.next(); } if (ti.hint) { ti.hint = false; story.hint(); }
  if (ti.atk) { ti.atk=false; if(mode==='battle')battle.attack(); }
  if (ti.interact) { ti.interact = false; if(story.hud?.hot?.near)moves.reach();story.interact(); } if (ti.pal) { ti.pal = false; story.pal(); }
  if (lk) { // 대화 중: 말하는 사람 쪽으로 시선이 천천히 돌아간다
    inp.mx = inp.my = 0; inp.pow = false; inp.use = -1; mouse.dx = mouse.dy = 0; ti.lookX = ti.lookY = 0; ti.use = -1; ti.pow = false; const f = story.focus;
    if (f) { const a = Math.atan2(f.y - me.y, f.x - me.x), d = Math.hypot(f.x - me.x, f.y - me.y); let q = a - view.yaw; q -= Math.round(q / (Math.PI * 2)) * Math.PI * 2; const k = 1 - Math.exp(-dt * 5); view.yaw += q * k; const p = clamp(Math.atan2(m(mode==='story'&&tale.S.treat===13?.715:f.pose === 'sit' || f.pose === 'crouch' ? .89 : 1.36) - m(EYE+(story.eyeOffset||0))+engine.heightAt(f.x,f.y)-engine.heightAt(me.x,me.y), Math.max(.8, d)) - .06, -.6, .2); view.pitch += (p - view.pitch) * k; }
    inp.ax = me.x + Math.cos(view.yaw) * 3; inp.ay = me.y + Math.sin(view.yaw) * 3; return;
  }
  view.yaw += mouse.dx * sens + (ti.lookX || 0) * 0.0052 + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * dt * 2.4;
  view.pitch = clamp(view.pitch - mouse.dy * sens - (ti.lookY || 0) * 0.0045, -1.35, 1.35); mouse.dx = mouse.dy = 0; ti.lookX = ti.lookY = 0;
  const fw = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - (ti.my || 0), st = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + (ti.mx || 0), c = Math.cos(view.yaw), s = Math.sin(view.yaw);
  inp.mx = c * fw - s * st; inp.my = s * fw + c * st;
  const d = view.pitch < -0.06 ? clamp(m(EYE) / Math.tan(-view.pitch), 1.3, 6.5) : 6.5; inp.ax = me.x + c * d; inp.ay = me.y + s * d; inp.aimed = true; inp.atk = !!(story.takeSwing && story.takeSwing());
  if (ti.use >= 0) { inp.use = ti.use; ti.use = -1; } if (ti.pow) { inp.pow = true; ti.pow = false; }
}

// ── 사건 ──
function events(ctx) {
  const me = sim.me;
  for (let i = 0; i < sim.ev.length; i++) {
    const ev = sim.ev[i];
    if (ev.k === 'boom') { const d = Math.hypot(ev.x - me.x, ev.y - me.y); if (d < 16) shake = Math.max(shake, .6 * (1 - d / 16) * (ev.r || 1)); }
    else if (ev.k === 'swave') shake = 1.8; else if (ev.k === 'sit' && ev.id === 'quake') shake = Math.max(shake, .5);
    else if (ev.k === 'rock') { const d = Math.hypot(ev.x - me.x, ev.y - me.y); if (d < 9) shake = Math.max(shake, .4 * (1 - d / 9)); }
    safe(story, 'onEvent', ev, ctx); safe(chars, 'onEvent', ev, ctx); safe(fx, 'onEvent', ev, ctx); safe(ui, 'onEvent', ev, ctx); safe(audio, 'onEvent', ev, ctx); safe(world, 'onEvent', ev, ctx); safe(ending, 'onEvent', ev, ctx);
  }
  sim.ev.length = 0;
}

// ── 한 프레임 ──
const SKIP = +qs.get('skip') || 0;
const V = new THREE.Vector3(), ctx = { sim: null, me: null, view, time: 0, dt: 0, state: 'boot', paused: false, quality, power: 1, chars: null, world: null, quiz: false, prompt: null, story: null,
  // 월드 좌표 → 화면 좌표(CSS px). 화면 앞에 있으면 true.
  toScreen(x, y, z, out) { V.set(x, y, z).project(engine.camera); const s = engine.size; out.x = (V.x * .5 + .5) * s.w; out.y = (-V.y * .5 + .5) * s.h; out.z = V.z; return V.z > -1 && V.z < 1; } };
let last = performance.now(), frames = 0, auto = null, pw = 1;
function frame(now) {
  requestAnimationFrame(frame); const elapsed=Math.max(0,(now-last)/1000); let dt = Math.min(.05,elapsed); last = now; if (!(dt > 0)) dt = 0.016; tm += dt;
  if (!sim || state==='surface'||state==='field') return;
  if(state==='title'){
    // 표지가 메뉴를 완전히 덮는다. 30명과 열차를 뒤에서 계속 그리지 않는다.
    if(frames<3&&++frames===3){window.READY=true;bootEl.classList.add('done');}
    minimap?.hide();return;
  }
  const me = sim.me, playing = state === 'play' && !paused && !ui?.notesOpen && !qs.has('freeze');
  ctx.sim = sim; ctx.me = me; ctx.time = tm; ctx.dt = dt; ctx.cineDt=Math.min(.38,elapsed); ctx.state = state; ctx.paused = paused; ctx.quality = quality; ctx.chars = chars; ctx.world = world; ctx.quiz = !!story.choice; ctx.story = state === 'play' ? story.hud : null;
  if (state==='play' && mode==='battle') {
    if(!paused && !ui?.notesOpen && me.alive)readInput(dt);else Object.assign(inp,{mx:0,my:0,atk:false,pow:false,use:-1});
    moves.input(playing&&me.alive&&!story.lock&&!story.choice,true,me);
    networkStep(performance.now());
  } else if (playing) {
    if (!me.alive) { inp.mx = inp.my = 0; inp.atk = false; inp.use = -1; } else if (auto && mode === 'story') auto.input(dt, inp, view, story, sim); else if (!auto) {readInput(dt);guide.steer(dt,inp,view,sim);}
    const waking=tale.S.four&&tale.S.blur;
    if(waking){inp.mx=inp.my=0;inp.pow=false;}
    moves.input(me.alive&&!waking&&!tale.goal?.sweep&&!ending3d&&!story.lock&&!tale.S.dial&&!tale.S.ride,false,me,!!tale.S.keepLow);
    if (!ending3d) sim.step(dt, inp); inp.jump=false;inp.gesture=''; inp.use = -1; inp.pow = false; story.update(dt, ctx); if(state==='surface')return; events(ctx);
  }
  if(story.choice && mouse.locked)unlock();
  guide.draw(mode==='story' && playing && !ending3d);
  const ride=mode==='story'?tale.S.ride:null;
  ctx.ride=ride;
  ctx.aftermath=mode==='story'&&state==='play'&&!ending3d&&!ride;
  ctx.waking=ctx.aftermath&&tale.S.id==='intro';
  ctx.attention=ctx.aftermath?(tale.focus||(!tale.S.dial&&tale.goal?.ent)||null):null;
  ctx.glassesOffer=ctx.waking&&!!tale.S.blur;
  ctx.treating=!!(ctx.aftermath&&tale.S.treat);
  ctx.warmYuchan=!!(ctx.aftermath&&tale.S.flags?.warmYuchan);
  ctx.aidStage=ctx.aftermath?(tale.S.flags?.aidStage||0):0;
  ctx.firstAid=ctx.aftermath&&(tale.S.four?ctx.aidStage>=3:!['intro','q1','q2'].includes(tale.S.id));
  flood.update(mode==='story'&&state==='play'?tale.S:null,playing?dt:0);
  const free=state==='play'&&me.alive&&!story.lock&&!story.choice&&!ending3d&&!ride&&!(mode==='story'&&tale.S.dial);
  const canMove=playing&&free&&!(ctx.glassesOffer&&tale.S.four);
  const cafe=mode==='story'&&tale.S.counter;
  ctx.shelfHeight=cafe?1.607+.95*(cafe.shelf+1-cafe.fall):undefined;
  // 근접 작업과 사다리 직전의 좁은 길에서는 선택한 시점을 바꾸지 않고 잠시 눈높이로 본다.
  const closeWork=!!(mode==='story'&&free&&tale.S.four&&tale.goal&&
    (tale.S.pushBag||tale.S.pullPin||tale.S.windowRail?.toLadder||(tale.S.framed||tale.goal.rhythm||ctx.glassesOffer)&&tale.nearGoal(tale.goal)));
  moves.ready(canMove&&!tale.goal?.sweep,mode==='battle',closeWork);
  minimap?.update(ctx,canMove,mode==='story'?tale.goal:null);
  canvas.classList.toggle('lost-focus',!!(playing&&mode==='story'&&tale.S.blur&&!calm.matches));
  if(ride){
    ctx.power=1;
    coach.update(playing?(ride==='impact'?ctx.cineDt:dt):0,ride,sim.ents[1]);
    safe(audio,'update',dt,ctx);safe(ui,'update',dt,ctx);
    if(!SKIP||frames<4||frames%SKIP===0)engine.render(dt);
    if(++frames===3){window.READY=true;bootEl.classList.add('done');}
    return;
  }
  if(coach.active)coach.exit();
  // 정전: 고정 조명이 꺼지고 손전등만 남는다
  const target = state === 'title' ? 1 : story.power; pw += (target - pw) * Math.min(1, dt * 7); ctx.power = pw; engine.lights.power = pw; engine.uniforms.uBake.value = pw; engine.uniforms.uDark.value = 1 - pw;
  // 카메라
  const cam = engine.camera, fl = sim.floating(me) ? m(.05) : 0, sp = Math.hypot(me.vx, me.vy), bob = Math.sin(me.walk * 2.3) * m(.028) * clamp(sp / 3, 0, 1) * (fl ? 0 : 1);
  view.dirX = Math.cos(view.yaw); view.dirZ = Math.sin(view.yaw); view.x = me.x; view.z = me.y;
  if (state === 'title') { view.yaw = (engine.camera.aspect < 1 ? .2 : -0.16) + Math.sin(tm * .11) * .07; view.pitch = (engine.camera.aspect < 1 ? -.36 : .03) + Math.sin(tm * .17) * .015; }
  view.y = view.eyeY = engine.heightAt(me.x, me.y) + m(EYE) + m(story.eyeOffset||0) + fl + bob + m(moves.eye(paused?0:dt,me,free));
  let fall = 0; if (!me.alive) { const k = clamp((story.deadT || 0) / .9, 0, 1); fall = k * k * (3 - 2 * k); view.y = view.eyeY = lerp(view.y, engine.heightAt(me.x, me.y) + m(.3), fall); }
  if (shake > 0) shake = Math.max(0, shake - dt * 1.1); const sk = Math.min(1, shake) * .035 * (calm.matches ? .25 : 1), r = () => (Math.random() - .5) * sk;
  if (me.hitT > 0.2) kick = .05; kick *= Math.exp(-dt * 9);
  cam.position.set(view.x + r(), view.y + r(), view.z + r());
  cam.rotation.set(view.pitch + kick + r(), -view.yaw - Math.PI / 2, Math.cos(me.walk * 1.15) * .004 * clamp(sp / 3, 0, 1) + fall * 1.1); cam.updateMatrixWorld();
  ctx.transport=!!(state==='play'&&mode==='story'&&tale.S.transport);
  ctx.seatWeight=ctx.transport?clamp(-2*tale.S.eye,0,1):0;
  const careCut=mode==='story'&&tale.S.four&&tale.S.id==='care'&&!tale.goal;
  moves.camera(dt,ctx,cam,free&&!closeWork&&!careCut||ctx.transport);
  if (ending3d) safe(ending, 'update', dt, ctx); else { safe(world, 'update', dt, ctx); safe(chars, 'update', dt, ctx); safe(fx, 'update', dt, ctx); }
  safe(audio, 'update', dt, ctx); safe(ui, 'update', dt, ctx);
  if (!SKIP || frames < 4 || frames % SKIP === 0) engine.render(dt);   // SKIP: 시험용 (?skip=12 → 열두 프레임에 한 번만 그린다)
  if (++frames === 3) { window.READY = true; bootEl.classList.add('done'); }
}

// ── 시작 ──
const T30 = window.T30 = { engine, G, view, api, ctx, sim: null, get world() { return world; }, get chars() { return chars; }, get fx() { return fx; }, get ui() { return ui; }, get audio() { return audio; }, get ending() { return ending; }, get story() { return story; }, get state() { return state; },
  tp(x, y, yaw, pitch) { sim.me.x = x; sim.me.y = y; if (yaw != null) view.yaw = yaw; if (pitch != null) view.pitch = pitch; }, begin, setPaused };
(async () => {
  try {
    boot(.03, '모듈을 읽는 중');
    const [cWorld, cChars, cFx, cUI, cAudio, cPost, cEnd] = await Promise.all([mod('world', 'createWorld'), mod('chars', 'createChars'), mod('fx', 'createFx'), mod('ui', 'createUI'), mod('audio', 'createAudio'), mod('post', 'createPost'), mod('ending', 'createEnding')]);
    const stubs = await import('./stubs.js'), make = async (name, f, key, ...a) => { try { return await f(...a); } catch (e) { console.error(`[${name}] 만들기 실패 → 임시 모듈`, e); return await stubs[key](...a); } };
    sim = newSim(); T30.sim = sim;
    const env = { engine, api, view, safe, short, afterChapter, auto: qs.has('auto'), mods: () => ({ ui, chars, world, fx, audio, ending }) }; tale = createStory(env); battle = createBattle(env); story = tale; tale.startAt = qs.get('at') || null;
    ui = await make('ui', cUI, 'createUI', $('#ui'), api); boot(.08, '터널을 짓는 중');
    world = await make('world', cWorld, 'createWorld', engine, sim, { onProgress: (f, s) => boot(.08 + f * .3, s || '터널을 짓는 중') }); if (world && world.heightAt) engine.heightAt = world.heightAt;
    boot(.4, '2학년 3반을 부르는 중');
    chars = await make('chars', cChars, 'createChars', engine, sim, { onProgress: (f, s) => boot(.4 + f * .45, s || '2학년 3반을 부르는 중') });
    boot(.88, '불과 물을 준비하는 중'); fx = await make('fx', cFx, 'createFx', engine, sim, {});
    audio = await make('audio', cAudio, 'createAudio', { mute }); safe(audio, 'setMute', mute);
    flood=createFlood(engine.scene,name=>safe(audio,'play',name));
    if (!qs.has('nopost')) { try { engine.post = await cPost(engine); } catch (e) { console.error('[post] 실패', e); engine.post = null; } }
    try { ending = await cEnd(engine); } catch (e) { console.error('[ending]', e); }
    coach=createCoach(engine,chars);
    minimap=createMinimap();
    guide=makeGuide({tale,ui,root:$('#ui'),onReach:()=>moves.reach()});
    moves=makeMovement({root:$('#ui'),engine,inp,keys,view,ui,guide,calm});
    surface=createSurface({root:$('#surface'),store,onTitle:toTitle,engine,api,chars});
    fields=createFields({root:$('#field'),store,onTitle:toTitle,engine,api,chars,ending});
    lobby=createLobby({root:$('#lobby'),G,store,start:startNetwork,unlock:()=>safe(audio,'unlock'),
      packet:(seat,msg)=>match?.receive(seat,msg), drop:seat=>match?.drop(seat),
      disconnect:reason=>{if(state==='play' && mode==='battle' && !sim.over){toTitle();lobby.open('',reason);}}
    });
    addEventListener('pagehide',()=>{if(match)toTitle();else lobby.shutdown();});
    if (qs.has('auto')) auto = (await import('./autoplay.js')).createAuto();
    engine.resize(); boot(.93, '불을 켜는 중'); engine.quality === quality || engine.setQuality(quality); await engine.warm(); boot(1, '준비됐다'); toTitle();
    if (qs.has('battle') || location.hash.startsWith('#room=')) api.startBattle(location.hash);
    else if(location.hash==='#ending')begin('ending');
    else if(!short&&qs.get('resume')==='1'&&api.saved)api.start({cont:true});
    else if(qs.has('play')||location.hash==='#play')begin();
    requestAnimationFrame(frame);
  } catch (e) { console.error(e); bootMsg.textContent = '불러오지 못했다: ' + e.message; }
})();
