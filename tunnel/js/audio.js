// 터널 30 — 소리 전부. Web Audio 로 합성한다 (소리 파일 없음, 외부 자원 없음).
// 흐름: 소리 하나 → (거리 감쇠, 가림, 좌우) → 마른 버스 + 터널 잔향(컨볼버, 직접 만든 3.5초 임펄스)
//       → 덕킹(귀울림) → 컴프레서 → 리미터 → 소프트 클립 → 출력.
// unlock() 전에는 AudioContext 를 만들지 않는다. 그 전의 모든 호출은 조용히 아무 일도 하지 않는다.
import { G, clamp, lerp } from './const.js';

const { W, H, T } = G;
const TAU = Math.PI * 2;
const R = Math.random;
const rr = (a, b) => a + R() * (b - a);
const mtof = n => 440 * Math.pow(2, (n - 69) / 12);

const MAXV = 24;          // 동시에 나는 소리 수
const POST = 0.5;         // 컴프레서 뒤 음량 (크롬의 자동 메이크업 게인을 되돌린다)
const REV = 0.85;         // 잔향 돌아오는 양
const BLIP_CPS = 30;      // 대사가 찍히는 속도 어림 (글자/초). ui 의 타자 속도와 비슷하면 된다

// ───────────────────────── 버퍼 (잡음, 타닥, 아크, 보글, 임펄스) ─────────────────────────
const cache = new Map();
function makeBuffers(ac) {
  const sr = ac.sampleRate; let B = cache.get(sr); if (B) return B;
  const mk = (ch, sec) => { const n = Math.max(1, Math.round(sec * sr)); try { return new AudioBuffer({ numberOfChannels: ch, length: n, sampleRate: sr }); } catch (e) { return ac.createBuffer(ch, n, sr); } };
  // 이어 붙여도 틱 소리가 안 나게: 끝에 이어질 표본으로 처음을 겹쳐 섞는다
  const fill = (buf, gen) => { const d = buf.getChannelData(0), n = d.length, f = Math.min(n >> 1, (sr * .05) | 0); for (let i = 0; i < n; i++) d[i] = gen(); for (let k = 0; k < f; k++) { const a = k / f; d[k] = d[k] * a + gen() * (1 - a); } return d; };
  B = {};
  B.white = mk(1, 2); fill(B.white, () => R() * 2 - 1);
  { let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0; B.pink = mk(1, 5); fill(B.pink, () => { const w = R() * 2 - 1; b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; const v = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926; return v; }); }
  { let v = 0; B.brown = mk(1, 5); fill(B.brown, () => { v = (v + (R() * 2 - 1) * .02) / 1.02; return v * 3.5; }); }
  // 타닥 (불, 자갈, 잔해, 얼음): 짧게 사라지는 잡음 알갱이들
  { B.crackle = mk(1, 4); const d = B.crackle.getChannelData(0), n = d.length;
    const pop = (amp, tau, k) => { const pos = (R() * n) | 0, m = Math.min(n, (tau * 6) | 0); let lp = 0; for (let j = 0; j < m; j++) { lp += k * ((R() * 2 - 1) - lp); d[(pos + j) % n] += lp * amp * Math.exp(-j / tau); } };
    for (let i = 0; i < 560; i++) pop(.06 + R() * R() * .28, sr * rr(.0004, .002), rr(.3, .9));
    for (let i = 0; i < 80; i++) pop(.35 + R() * R() * .7, sr * rr(.002, .008), rr(.15, .6)); }
  // 아크 (전기): 켜졌다 꺼졌다 하는 잡음 묶음에 교류 주기의 문을 씌운다
  { B.arc = mk(1, 3); const d = B.arc.getChannelData(0), n = d.length; let i = 0;
    while (i < n) { const on = R() < .55, len = (sr * (on ? rr(.02, .22) : rr(.03, .3))) | 0;
      if (on) { const amp = rr(.3, 1), f = R() < .5 ? 100 : 120; let prev = 0; for (let k = 0; k < len && i + k < n; k++) { const w = R() * 2 - 1, hp = w - prev; prev = w; d[i + k] = hp * .5 * amp * (((i + k) * f / sr) % 1 < .5 ? 1 : .22) * (.6 + .4 * Math.sin((i + k) * .013)) * Math.min(1, k / 40, (len - k) / 40); } }
      i += len; } }
  // 보글 (끓는 물, 흐르는 물): 위로 휘는 짧은 사인 방울들
  { B.bubble = mk(1, 3); const d = B.bubble.getChannelData(0), n = d.length;
    for (let b = 0; b < 180; b++) { const pos = (R() * n) | 0, len = (sr * rr(.025, .08)) | 0, f0 = rr(240, 950), up = rr(1.25, 1.9), amp = .08 + R() * R() * .3; let ph = 0; for (let k = 0; k < len; k++) { const u = k / len; ph += TAU * f0 * (1 + (up - 1) * u) / sr; d[(pos + k) % n] += Math.sin(ph) * amp * Math.min(1, k / 30) * Math.exp(-u * 4); } } }
  // 터널 임펄스: 3.5초. 지수로 줄어드는 잡음, 꼬리로 갈수록 어둡게, 앞쪽에 가까운 벽의 반사 몇 개와 먼 끝에서 돌아오는 메아리
  { B.ir = mk(2, 3.5);
    for (let ch = 0; ch < 2; ch++) { const d = B.ir.getChannelData(ch), n = d.length; let lp = 0;
      for (let i = 0; i < n; i++) { const t = i / sr, fc = 420 + 9000 * Math.exp(-t * 1.9), a = 1 - Math.exp(-TAU * fc / sr); lp += a * ((R() * 2 - 1) - lp); d[i] = lp * Math.pow((2 - a) / a, .3) * Math.exp(-t * 2.1) * Math.min(1, .25 + t / .06) * .5; }
      const taps = ch ? [.023, .7, .053, .5, .091, .36, .149, .26, .37, .16, .66, .09] : [.019, .7, .047, .5, .083, .36, .131, .26, .33, .16, .61, .09];
      for (let k = 0; k < taps.length; k += 2) { const i0 = (taps[k] * sr) | 0, w = Math.max(8, (sr * (.0006 + taps[k] * .004)) | 0), amp = taps[k + 1]; for (let j = 0; j < w && i0 + j < n; j++) d[i0 + j] += amp * (R() * 2 - 1) * (1 - j / w); } } }
  cache.set(sr, B); return B;
}
// 소프트 클립: 0.6 까지는 그대로, 그 위는 둥글게 눌러 0.89 를 넘지 않는다
const CLIP = (() => { const n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a <= .6 ? a : .6 + .35 * Math.tanh((a - .6) / .35)); } return c; })();

// ───────────────────────── 합성 도구 한 벌 (AudioContext 와 OfflineAudioContext 양쪽에서 쓴다) ─────────────────────────
export function buildKit(ac, opt = {}) {
  const B = makeBuffers(ac), sr = ac.sampleRate, FMAX = Math.min(20000, sr * .45);
  const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; };
  const filt = (type, f, q = .7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = Math.min(f, FMAX); b.Q.value = q; return b; };
  const panner = () => ac.createStereoPanner ? ac.createStereoPanner() : null;

  // ── 마스터 ──
  const sum = gain(1), comp = ac.createDynamicsCompressor(), lim = ac.createDynamicsCompressor(), post = gain(POST), clip = ac.createWaveShaper(), master = gain(1);
  comp.threshold.value = -18; comp.knee.value = 14; comp.ratio.value = 4; comp.attack.value = .005; comp.release.value = .25;
  lim.threshold.value = -6; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08;
  clip.curve = CLIP;
  sum.connect(comp); comp.connect(lim); lim.connect(post); post.connect(clip); clip.connect(master); if (opt.connect !== false) master.connect(ac.destination);
  const duckLP = filt('lowpass', FMAX, .5), duck = gain(1); duckLP.connect(duck); duck.connect(sum);
  // 버스: world(세상의 소리. 귀울림 때 눌린다), ui(알림), body(숨, 심장), music(패드), ringBus(귀울림)
  const world = gain(1), ui = gain(1), body = gain(1), music = gain(0), ringBus = gain(1);
  world.connect(duckLP); ui.connect(sum); body.connect(sum); music.connect(sum); ringBus.connect(sum);
  const revIn = gain(1), conv = ac.createConvolver(), revOut = gain(REV); conv.buffer = B.ir; revIn.connect(conv); conv.connect(revOut); revOut.connect(duckLP);
  let an = null;

  // ── 봉투와 소스 ──
  // 타악기형: a 초에 peak 까지 올라가(hold 초 유지) t+dur 에 사라진다
  function perc(t, a, dur, peak, dst, hold = 0) {
    const g = ac.createGain(), p = g.gain; peak = Math.max(peak, 1e-4);
    p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a); if (hold > 0) p.setValueAtTime(peak, t + a + hold);
    p.exponentialRampToValueAtTime(peak * .001, t + dur); p.linearRampToValueAtTime(0, t + dur + .01);
    g.connect(dst); return g;
  }
  // 꺾은선: pts = [시각, 값, 시각, 값, ...]
  function line(t, pts, dst) { const g = ac.createGain(), p = g.gain; p.setValueAtTime(pts[1], t + pts[0]); for (let i = 2; i < pts.length; i += 2) p.linearRampToValueAtTime(pts[i + 1], t + pts[i]); g.connect(dst); return g; }
  function tone(type, f0, f1, t, dur, peak, dst, a = .004, hold = 0) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(perc(t, a, dur, peak, dst, hold)); o.start(t); o.stop(t + dur + .03); return o;
  }
  function nz(buf, type, f0, f1, q, t, dur, peak, dst, a = .003, hold = 0, rate = 1) {
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; if (rate !== 1) s.playbackRate.value = rate;
    const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(Math.min(f0, FMAX), t); if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.min(f1, FMAX), t + dur);
    s.connect(f); f.connect(perc(t, a, dur, peak, dst, hold)); s.start(t, R() * (buf.duration - .05)); s.stop(t + dur + .03); return f;
  }
  // 계속 도는 소스 (t 에 시작, dur 가 있으면 멈춤)
  function loopSrc(buf, rate, t, dur) { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(t, R() * (buf.duration - .05)); if (dur) s.stop(t + dur); return s; }
  function oscSrc(type, f, t, dur) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.start(t); if (dur) o.stop(t + dur); return o; }
  // 종: 유리 차임(부드러움) / 금속(안 어울리는 배음)
  const BELL = [[1, 1, 1], [2.0, .3, .55], [3.01, .12, .35], [4.24, .07, .25]], METAL = [[1, 1, 1], [2.76, .55, .6], [5.4, .3, .35], [8.93, .15, .2]];
  function bell(f, t, dur, peak, dst, metal) { const P = metal ? METAL : BELL; for (let i = 0; i < P.length; i++) { const q = P[i]; if (f * q[0] > FMAX * .8) break; tone('sine', f * q[0], 0, t, dur * q[2], peak * q[1], dst, .003); } }
  // 패드 한 음: 느리게 열리는 저역 필터 + 살짝 어긋난 두 파형
  function pad(f, t, a, hold, r, peak, dst, bright = 900) {
    const lp = filt('lowpass', bright * .45, .4); lp.frequency.setValueAtTime(bright * .45, t); lp.frequency.linearRampToValueAtTime(bright, t + a); lp.frequency.linearRampToValueAtTime(bright * .5, t + a + hold + r);
    lp.connect(line(t, [0, 0, a, peak, a + hold, peak * .8, a + hold + r, 0], dst));
    for (let i = 0; i < 2; i++) { const o = ac.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = i ? 7 : -6; o.connect(lp); o.start(t); o.stop(t + a + hold + r + .05); }
  }

  // ── 소리 표 ──
  // def(이름, { r: 들리는 거리(칸), ref: 기준 거리, gap: 같은 소리 최소 간격(초), pri: 우선순위 0..3, send: 잔향, v: 음량, bus }, (t, dst, p) => 길이)
  const S = {};
  const def = (name, o, f) => { S[name] = Object.assign({ name, r: 22, ref: 3, gap: .03, pri: 1, send: .3, v: 1, bus: 'world', last: -9, f }, o); };

  def('cloth', {r:6,ref:1.4,gap:.14,send:.08}, (t,d)=>{
    nz(B.white,'bandpass',1700,640,.57,t,.23,.11,d,.055);
    nz(B.brown,'bandpass',400,180,.85,t+.07,.14,.19,d,.021);return .27;
  });
  // 출발 직후의 가까운 생활음. 기존 버퍼와 효과음 버스를 재사용한다.
  def('rideShutter',{pri:0,send:.054},(t,d)=>{
    nz(B.white,'bandpass',4300,1730,1.2,t,.047,.164,d,.001);
    nz(B.pink,'bandpass',670,350,.8,t+.008,.083,.174,d,.003);
    nz(B.white,'bandpass',2870,1190,.93,t+.094,.063,.117,d,.002);
    tone('triangle',356,218,t+.096,.05,.032,d,.001);
    return .17;
  });
  def('rideBag',{pri:0,send:.046},(t,d)=>{
    nz(B.white,'bandpass',1380,720,.57,t,.358,.11,d,.081,.03);
    nz(B.brown,'bandpass',350,145,.7,t+.163,.245,.245,d,.045);
    nz(B.pink,'bandpass',420,190,.86,t+.347,.191,.274,d,.007);
    tone('sine',125,77,t+.347,.141,.062,d,.009);
    return .55;
  });
  def('rideRail',{pri:0,send:.035},(t,d)=>{
    for(const lag of [0,.126]){
      const peak=lag?.71:1;
      nz(B.brown,'bandpass',204,85,.69,t+lag,.179,.26*peak,d,.009);
      nz(B.pink,'bandpass',863,330,.75,t+lag,.112,.125*peak,d,.005);
    }
    return .314;
  });
  // 제동 직전의 바퀴 마찰. 전체 장면의 시간은 프레임이 아니라 오디오 시계에 맞춘다.
  // 해치 위에서 송신을 눌렀을 때. 두 차례의 잡음 뒤 수신이 끊어진다.
  def('radioNoise',{pri:3,gap:.6,send:.065},(t,d)=>{
    tone('triangle',1420,1260,t,.064,.058,d,.001);
    for(const [at,len] of [[.07,.18],[.31,.46]]){
      nz(B.white,'bandpass',2420,810,.8,t+at,len,.21,d,.003,.032);
      nz(B.pink,'highpass',1030,0,.68,t+at,len,.16,d,.008,.035);
    }
    nz(B.white,'bandpass',1630,530,1,t+.81,.042,.115,d,.001);
    return .89;
  });
  // 서문 접수소의 방송 시작음과 종료 잡음. 방송 문장은 화면 자막에 표시한다.
  for(const start of [true,false])def(start?'westOpening':'westEnd',{bus:'ui',pri:3,gap:.16,send:.1},(t,d)=>{
    if(start){
      tone('sine',523,523,t,.16,.095,d,.009);
      tone('sine',659,659,t+.15,.24,.079,d,.009);
    }
    const at=t+(start?.39:0);
    nz(B.pink,'bandpass',1970,940,1,at,.23,.098,d,.006,.02);
    nz(B.white,'bandpass',2150,1100,.93,at+.205,.10,.084,d,.005,.018);
    return start?.74:.34;
  });
  // 두 녹음에서 같은 종과 충격 사이의 간격은 일정하다. 복도에선 잔향이 더 길다.
  for(const hall of [false,true])def(hall?'hallPlayback':'deskPlayback',{bus:'ui',pri:3,gap:.19,send:hall?.42:.09},(t,d)=>{
    nz(B.pink,'bandpass',640,1080,.65,t,1.06,.036,d,.006,.05);
    bell(992,t+.09,hall?.65:.32,.115,d,true);
    tone('sine',144,49,t+.72,.23,.23,d,.007);
    nz(B.brown,'lowpass',925,175,.6,t+.72,hall?.38:.18,.26,d,.002,.04);
    return 1.13;
  });
  def('knock',{pri:3,gap:.095,send:.31},(t,d)=>{
    tone('sine',205,90,t,.12,.6,d,.002);
    tone('triangle',437,310,t,.062,.16,d,.001);
    nz(B.white,'bandpass',1450,470,1.1,t,.051,.24,d,.001);
    nz(B.brown,'lowpass',640,230,.5,t+.032,.14,.3,d,.003);return .25;
  });
  // 복도 출발 벨이 녹음실까지 들린다. 같은 두 음에 울림과 음량만 다르다.
  for(const hall of [false,true])def(hall?'deskHall':'deskBell',{pri:3,gap:.09,send:hall?.09:.18},(t,d)=>{
    for(const [i,f] of [659.25,493.88].entries()){
      const at=t+i*.215;
      tone('sine',f,f,at,.28,hall?.107:.171,d,.009);
      tone('sine',f*2,f*2,at,.146,hall?.018:.047,d,.01);
    }
    return .52;
  });
  def('deskAuto',{pri:3,gap:.09,send:.08},(t,d)=>{
    tone('sine',776,776,t,.36,.145,d,.014);return .38;
  });
  def('deskButton',{pri:3,gap:.09,send:.06},(t,d)=>{
    nz(B.white,'bandpass',1950,630,1.1,t,.044,.27,d,.001);
    tone('triangle',263,134,t,.065,.162,d,.001);
    tone('sine',988,988,t+.135,.103,.139,d,.006);return .26;
  });
  // 2호 승선구. 식당 소리가 철제 난간 너머로 새어 나온다. 종이띠와 같은 순간에 한 음씩 난다.
  [164.81,246.94,220,196].forEach((hz,i)=>def('railNote'+i,{pri:3,gap:.12,send:.18},(t,d)=>{
    tone('sine',hz,hz,t,.255,.215,d,.019);
    tone('triangle',2*hz,2*hz,t,.169,.068,d,.014);
    tone('sine',1295,1240,t,.073,.051,d,.002);
    return .28;
  }));
  // 전시 수조 안에서 난 짧은 금속성 울림. 한 번 닿을 때 한 번만 재생한다.
  def('glassTap',{pri:3,gap:.09,send:.2},(t,d)=>{
    tone('sine',768,737,t,.127,.21,d,.002);
    tone('sine',1854,1818,t,.098,.073,d,.001);
    nz(B.white,'bandpass',2030,1130,1.4,t,.022,.106,d,.001);
    return .18;
  });
  def('shutter',{pri:2,gap:.12,send:.08},(t,d)=>{
    nz(B.white,'bandpass',2700,820,1,t,.061,.32,d);
    nz(B.white,'bandpass',1300,2300,1,t+.074,.054,.22,d);
    tone('triangle',350,110,t,.085,.18,d);return .19;
  });
  // 부두 두 녹음기의 시차를 압축해 재생한다. 겹치면 한 번의 화음으로 들린다.
  for(let n=-5;n<=5;n++)def('pier'+n,{pri:2,gap:.21,send:.19},(t,d)=>{
    for(let side=0;side<2;side++){
      const at=t+.13*Math.max(0,side?n:-n),f=side?164.8:130.81;
      tone('triangle',f*.97,f,at,.46,.16,d,.041,.20);
      tone('sine',f*2,f*1.994,at,.47,.077,d,.04,.19);
      nz(B.pink,'bandpass',820,310,1.7,at,.37,.084,d,.045,.11);
    }
    return .53+Math.abs(n)*.13;
  });
  def('railbrake',{pri:3,gap:.63,send:.19},(t,d)=>{
    const skid=line(t,[0,0,.08,.26,.36,.58,.515,.48,.623,.9,.65,0],d);
    nz(B.pink,'bandpass',490,2380,1.5,t,.65,.65,skid,.062,.52);
    nz(B.white,'bandpass',1300,4700,2.9,t,.65,.34,skid,.122,.46);
    nz(B.brown,'lowpass',310,590,.8,t,.65,.61,skid,.11,.51);
    for(const f of [638,973,1541]){
      const o=tone('triangle',f,f*1.46,t,.65,.056,skid,.088,.53);
      o.detune.setValueAtTime(-14,t+.22);
      o.detune.linearRampToValueAtTime(32,t+.38);
      o.detune.linearRampToValueAtTime(-48,t+.62);
    }
    return .67;
  });
  // 차체 충격과 파열이 하나의 소리로 재생되어 화면 전환 뒤에도 꼬리가 남는다.
  // 기존 월드 버스, 리미터, 음소거를 함께 쓰며 블립이 시작되기 전에 잦아든다.
  def('derail',{pri:3,gap:.4,send:.31,v:.9},(t,d)=>{
    const side=pan=>{
      const node=panner();if(!node)return d;
      node.pan.value=pan;node.connect(d);return node;
    };
    const left=side(-.54),right=side(.58);
    // 정면 폭발, 객차 바닥을 타고 넘어오는 천둥 같은 저역과 차체 진동
    nz(B.white,'bandpass',6200,740,.66,t,.312,.66,d,.002);
    nz(B.pink,'bandpass',1360,177,.69,t,.76,.81,left,.004,.034);
    nz(B.brown,'lowpass',507,85,.58,t,2.86,.91,d,.012,.128);
    tone('sine',117,34,t,1.14,.674,d,.006);
    tone('triangle',231,71,t,.42,.21,d,.003);
    nz(B.brown,'bandpass',177,57,.74,t+.166,1.87,.61,right,.095,.185);
    // 바퀴가 두 차례 들리며 옆으로 끌리는 소리
    for(const delay of [.32,.436]){
      nz(B.white,'bandpass',1743,371,.78,t+delay,.236,.32,left,.003);
      tone('triangle',139,58,t+delay,.315,.278,d,.005);
    }
    nz(B.pink,'bandpass',1820,378,1.64,t+.313,1.12,.46,left,.085,.427);
    // 두 번째 금속 파열과 객실 안쪽에 떨어지는 잔해
    const hit=t+.55;
    nz(B.white,'bandpass',5330,1080,.73,hit,.527,.681,right,.002,.021);
    nz(B.brown,'lowpass',647,88,.57,hit,2.17,.834,d,.012,.076);
    tone('sine',154,41,hit,.816,.592,d,.005);
    for(const f of [294,744,1273,2137])tone('triangle',f,f*.72,hit,.53,59/(f+330),right,.003);
    nz(B.crackle,'highpass',1690,403,.8,hit+.123,2.35,.65,right,.06,.173);
    for(let i=0;i<11;i++){
      const at=hit+.084+.013*i*i+rr(0,.059),out=i%2?right:left;
      const f=rr(617,3720);
      nz(B.white,'bandpass',f,f*.54,1.6,at,rr(.074,.151),.177,out,.003);
      tone('sine',f,f*.934,at,rr(.075,.194),.036,out,.003);
    }
    // 0~8초. 소리를 되풀이하지 않고 차체를 타고 이동하는 충격과 굴착음을 겹친다.
    // 완만하게 오르내리는 지속음. 저음이 약한 기기에서도 마찰과 붕괴를 들을 수 있게 한다.
    const roll=(buf,hz,rate,env,dst,type='lowpass',q=.65)=>{
      const f=filt(type,hz[1],q);
      f.frequency.setValueAtTime(hz[1],t);
      for(let i=2;i<hz.length;i+=2)f.frequency.exponentialRampToValueAtTime(hz[i+1],t+hz[i]);
      const src=loopSrc(buf,rate,t,8.53);
      src.playbackRate.setValueAtTime(rate,t);
      src.playbackRate.exponentialRampToValueAtTime(rate*.53,t+8.35);
      src.connect(f); f.connect(line(t,env,dst));
    };
    roll(B.brown,[0,560,2,220,3.12,690,4.2,310,5.8,520,7.38,305,8.4,61],.82,
      [0,0,.24,.74,1.34,1.15,2.5,.82,3.12,1.25,4.8,.81,5.75,1.2,6.68,.87,7.39,1.02,7.91,.56,8.43,0],d);
    roll(B.pink,[0,550,1.2,360,2.4,1020,3.5,405,4.88,1200,6.17,368,7.44,750,8.21,140],1.08,
      [0,0,.42,.36,1.21,.61,2,.87,2.87,.52,3.4,.86,4.2,.63,5.26,.82,6.38,.55,7.4,.68,8.23,0],left,'bandpass',.68);
    roll(B.pink,[0,1350,2.2,740,3.3,2400,5,450,6,2100,7.9,280],.94,
      [0,0,1,.56,1.8,.8,2.74,.55,3.21,.79,4.5,.46,5.94,.76,7.32,.48,8.25,0],right,'bandpass',.82);
    // 트랙 각부가 벽면을 치는 간격이 벌어지고 차체가 기울면서 반대편이 한 번 더 걸린다.
    for(const [time,base,amp,side] of [[1.32,132,.67,left],[2.16,165,.53,right],[3.12,113,1,d],[4.51,143,.64,left],[5.76,118,.95,right],[7.34,135,.81,d]]){
      const on=t+time;
      tone('sine',base,36,on,1.01,.53*amp,d,.012);
      nz(B.brown,'lowpass',640,91,.81,on,1.36,.97*amp,d,.008,.08);
      nz(B.white,'bandpass',3860,570,.65,on,.64,.41*amp,side,.014);
      nz(B.crackle,'highpass',1840,360,.66,on+.079,1.17,.64*amp,side,.05,.32,.78);
      tone('triangle',base*2.27,base*.78,on+.035,.61,.126*amp,side,.006);
    }
    for(const [a,span,hz,out] of [[.79,2.01,921,right],[2.27,1.93,611,left],[4.18,2.81,778,right],[6.16,1.32,363,left]]){
      const f=nz(B.white,'bandpass',hz*1.3,hz*.45,7,t+a,span,.17,out,.17,span*.55);
      f.frequency.setValueAtTime(hz,t+a+.33);
      f.frequency.linearRampToValueAtTime(hz*1.58,t+a+span*.59);
      tone('triangle',hz*1.12,hz*.61,t+a,span,.039,out,.19,span*.49);
    }
    // 최후 충돌의 저역과 작은 낙하음이 사라진 다음에만 이명.
    ring(t+8.02,.71);
    return 8.91;
  });
  // 폭발: 깊은 몸통 + 찢는 소리 + 잔해 꼬리
  def('boom', { r: 36, ref: 6, gap: .08, pri: 3, send: .5 }, (t, d) => {
    tone('sine', 95, 30, t, 1.1, .9, d, .003); tone('triangle', 180, 45, t, .26, .45, d, .002);
    nz(B.white, 'bandpass', 5200, 700, .7, t, .2, .55, d, .001); nz(B.brown, 'lowpass', 520, 70, .5, t, 1.7, .8, d, .01);
    nz(B.crackle, 'bandpass', 2300, 1200, .6, t + .12, 1.9, .3, d, .08); return 2.2;
  });
  // 감전: 60/120 Hz 험 + 아크 잡음 + 불꽃
  def('zap', { r: 22, ref: 3, gap: .125, pri: 2, send: .3 }, (t, d) => {
    const bp = filt('bandpass', 1100, .6); bp.connect(perc(t, .004, .34, .3, d)); oscSrc('sawtooth', 60, t, .4).connect(bp); oscSrc('sawtooth', 120, t, .4).connect(bp);
    tone('sawtooth', 900, 90, t, .2, .1, d); nz(B.arc, 'highpass', 2200, 0, .5, t, .32, .55, d, .002);
    for (let i = 0; i < 3; i++) nz(B.white, 'highpass', 5500, 0, .5, t + R() * .25, .02, .3, d, .001); return .45;
  });
  def('splash', { r: 20, ref: 2.5, gap: .08, send: .4 }, (t, d) => {
    nz(B.white, 'bandpass', 1700, 420, .8, t, .42, .5, d, .004); nz(B.white, 'highpass', 3200, 0, .5, t, .26, .16, d, .004); tone('sine', 180, 70, t, .15, .3, d, .003);
    for (let i = 0; i < 4; i++) { const f = rr(650, 1500); tone('sine', f, f * 1.9, t + rr(.06, .45), .045, .07, d, .002); } return .7;
  });
  // 마그네슘 섬광: 밝게 지지는 소리 + 훅
  def('flash', { r: 30, ref: 5, gap: .1, pri: 3, send: .45 }, (t, d) => {
    nz(B.white, 'highpass', 5200, 0, .5, t, .6, .4, d, .002); nz(B.crackle, 'highpass', 4000, 0, .5, t, .9, .35, d, .01, 0, 1.5);
    tone('sine', 120, 45, t, .3, .6, d, .004); nz(B.brown, 'lowpass', 320, 90, .5, t, .38, .4, d, .004); return 1.0;
  });
  def('hit', { r: 14, ref: 2, gap: .06, send: .25 }, (t, d) => { tone('sine', 150, 60, t, .09, .3, d, .002); nz(B.white, 'lowpass', 500, 160, .6, t, .1, .35, d, .002); nz(B.white, 'bandpass', 2500, 0, .5, t, .06, .07, d, .002); return .2; });
  def('swing', { r: 10, ref: 1.5, gap: .1, pri: 0, send: .15 }, (t, d) => { nz(B.white, 'bandpass', 900, 2300, 1.5, t, .14, .14, d, .04); return .18; });
  def('throw', { r: 12, ref: 1.5, gap: .08, pri: 0, send: .15 }, (t, d) => { nz(B.white, 'bandpass', 500, 1300, 1.3, t, .17, .14, d, .05); return .2; });
  def('shot', { r: 16, ref: 2, gap: .08, send: .3 }, (t, d) => { tone('triangle', 720, 190, t, .09, .22, d, .002); tone('sine', 2400, 1500, t + .02, .2, .04, d, .01); nz(B.white, 'bandpass', 1800, 0, 1, t, .03, .1, d, .001); return .25; });
  // CO₂ 소화기: 0.5초 쉬익
  def('spray', { r: 20, ref: 3, gap: .12, pri: 2, send: .3 }, (t, d) => {
    nz(B.white, 'highpass', 2800, 0, .6, t, .56, .34, d, .02, .36); nz(B.white, 'bandpass', 5200, 4200, 1.4, t, .52, .2, d, .02, .3); nz(B.pink, 'bandpass', 900, 600, .6, t, .56, .4, d, .03, .3); return .6;
  });
  def('power', { r: 18, ref: 3, gap: .1, send: .5 }, (t, d) => { tone('sine', 420, 1250, t, .24, .1, d, .02); tone('triangle', 630, 1900, t, .3, .05, d, .03); return .35; });
  // 돌마다 다른 유리 차임
  def('st_float', { r: 18, ref: 3, gap: .15, pri: 2, send: .6 }, (t, d) => { bell(mtof(76), t, .7, .16, d); bell(mtof(83), t + .09, .7, .14, d); bell(mtof(88), t + .18, 1.1, .14, d); tone('sine', 330, 660, t, .5, .06, d, .2); return 1.4; });
  def('st_drop', { r: 18, ref: 3, gap: .15, pri: 2, send: .6 }, (t, d) => { tone('sine', 700, 1700, t, .05, .22, d, .002); bell(mtof(72), t + .04, .9, .15, d); bell(mtof(79), t + .16, 1.0, .12, d); return 1.2; });
  def('st_cold', { r: 18, ref: 3, gap: .15, pri: 2, send: .6 }, (t, d) => { bell(mtof(96), t, .9, .1, d); bell(mtof(91), t + .08, 1.0, .11, d); bell(mtof(84), t + .17, 1.2, .1, d); nz(B.crackle, 'highpass', 5000, 0, .5, t, .7, .2, d, .02, 0, 1.8); return 1.4; });
  def('st_mag', { r: 18, ref: 3, gap: .15, pri: 2, send: .5 }, (t, d) => { bell(220, t, .9, .2, d, true); tone('sine', 110, 104, t, .6, .2, d, .01); nz(B.white, 'highpass', 2500, 0, .5, t, .015, .25, d, .001); return 1.0; });
  def('st_stat', { r: 18, ref: 3, gap: .15, pri: 2, send: .5 }, (t, d) => { bell(mtof(86), t, .8, .13, d); bell(mtof(93), t + .07, .6, .08, d); for (let i = 0; i < 4; i++) nz(B.white, 'highpass', 6000, 0, .5, t + R() * .35, .015, .14, d, .001); return 1.0; });
  def('st_echo', { r: 18, ref: 3, gap: .15, pri: 2, send: .7 }, (t, d) => { for (let i = 0; i < 4; i++) bell(mtof(74), t + i * .19, .5, .16 * Math.pow(.55, i), d); tone('sine', 1174, 1160, t, .9, .03, d, .3); return 1.3; });
  def('pick', { r: 12, ref: 2, gap: .06, send: .35 }, (t, d) => { nz(B.white, 'highpass', 3000, 0, .5, t, .012, .12, d, .001); tone('triangle', 620, 1040, t, .1, .1, d, .004); bell(mtof(88), t + .04, .3, .07, d); return .4; });
  // 쓰러짐: 몸이 바닥에 닿는 소리 + 낮게 떨어지는 음 (비명 아님)
  def('die', { r: 18, ref: 2.5, gap: .1, send: .35 }, (t, d) => { tone('sine', 110, 45, t, .2, .5, d, .004); nz(B.white, 'lowpass', 320, 0, .6, t, .15, .4, d, .004); nz(B.white, 'bandpass', 1800, 0, .5, t + .02, .09, .06, d, .01); tone('sine', 300, 70, t + .05, .5, .1, d, .03); return .65; });
  // 지진: 10초 초저음 + 덜그럭
  def('quake', { r: 400, ref: 150, gap: 4, pri: 3, send: .3 }, (t, d) => {
    const g = line(t, [0, 0, 1.6, 1, 6.5, .85, 10, 0], d), f1 = filt('lowpass', 95, .7), s1 = loopSrc(B.brown, .7, t, 10.1); s1.connect(f1); f1.connect(g);
    const og = gain(.4), lfo = oscSrc('sine', 5.3, t, 10.1), lg = gain(.18); lfo.connect(lg); lg.connect(og.gain); oscSrc('sine', 33, t, 10.1).connect(og); og.connect(g);
    const f2 = filt('bandpass', 2100, .8), g2 = gain(.2); loopSrc(B.crackle, 1.4, t, 10.1).connect(f2); f2.connect(g2); g2.connect(g);
    const f3 = filt('bandpass', 3400, 3), g3 = gain(.1); loopSrc(B.arc, .8, t, 10.1).connect(f3); f3.connect(g3); g3.connect(g); return 10.2;
  });
  def('rock', { r: 22, ref: 3.5, gap: .07, pri: 2, send: .45 }, (t, d) => { nz(B.white, 'highpass', 1500, 0, .5, t, .05, .5, d, .001); tone('sine', 140, 50, t, .22, .6, d, .003); nz(B.crackle, 'bandpass', 1300, 900, .6, t + .03, .75, .45, d, .01, 0, .8); nz(B.brown, 'lowpass', 400, 100, .5, t, .4, .4, d, .004); return .9; });
  // 상황 경보: 두 음
  def('alarm', { bus: 'ui', gap: 1.5, pri: 3, send: .3 }, (t, d) => {
    const lp = filt('lowpass', 2600, .5); lp.connect(d);
    for (let k = 0; k < 2; k++) { const tt = t + k * .52; tone('square', 880, 0, tt, .2, .05, lp, .01, .12); tone('square', 660, 0, tt + .22, .26, .05, lp, .01, .16); tone('sine', 880, 0, tt, .2, .06, d, .01, .12); tone('sine', 660, 0, tt + .22, .26, .06, d, .01, .16); } return 1.2;
  });
  def('rumble', { bus: 'ui', gap: 2, pri: 3, send: .3 }, (t, d) => { nz(B.brown, 'lowpass', 70, 170, .6, t, 2.8, .9, d, 1.4); tone('sine', 38, 44, t, 2.6, .4, d, 1.2); nz(B.crackle, 'bandpass', 2000, 0, .8, t + .4, 2.2, .12, d, 1); return 3; });
  // 정전: 차단기가 떨어지고 전기가 스르르 꺼진다
  def('powerdown', { bus: 'ui', gap: 2, pri: 3, send: .5 }, (t, d) => {
    nz(B.white, 'highpass', 1800, 0, .5, t, .015, .4, d, .001); tone('sine', 90, 50, t, .15, .5, d, .002);
    const lp = filt('lowpass', 2600, 1); lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(140, t + 1.3); lp.connect(d);
    tone('sawtooth', 400, 36, t + .03, 1.35, .2, lp, .02); tone('sawtooth', 603, 54, t + .03, 1.3, .09, lp, .02); nz(B.pink, 'lowpass', 1200, 90, .5, t, 1.6, .3, d, .05); return 1.7;
  });
  def('swave', { bus: 'ui', gap: 2, pri: 3, send: .4 }, (t, d) => {
    const g = line(t, [0, 0, .5, 1, 1.8, .9, 4.2, 0], d), f1 = filt('lowpass', 130, .7); loopSrc(B.brown, .8, t, 4.3).connect(f1); f1.connect(g);
    const og = gain(.45); oscSrc('sine', 29, t, 4.3).connect(og); og.connect(g); const f2 = filt('bandpass', 1900, .7), g2 = gain(.25); loopSrc(B.crackle, 1.2, t, 4.3).connect(f2); f2.connect(g2); g2.connect(g); return 4.4;
  });
  // CO₂ 구간이 줄어든다: 낮은 경적 + 바람
  def('zone', { bus: 'ui', gap: 3, pri: 3, send: .6 }, (t, d) => {
    const lp = filt('lowpass', 420, .7); lp.connect(line(t, [0, 0, .35, .3, 1.7, .27, 2.6, 0], d));
    for (const f of [73.4, 110.2, 146.6]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .97, t); o.frequency.linearRampToValueAtTime(f, t + .3); o.connect(lp); o.start(t); o.stop(t + 2.7); }
    nz(B.pink, 'bandpass', 280, 950, .6, t + .1, 2.6, .3, d, 1.2); return 2.8;
  });
  def('lose', { bus: 'ui', gap: 2, pri: 3, send: .7 }, (t, d) => { tone('sine', 196, 98, t, 1.9, .18, d, .05); tone('sine', 233, 116.5, t + .06, 1.9, .1, d, .05); tone('sine', 60, 40, t, .5, .4, d, .01); return 2; });
  def('win', { bus: 'ui', gap: 2, pri: 3, send: .8 }, (t, d) => { [72, 76, 79, 84].forEach((n, i) => bell(mtof(n), t + i * .15, 1.6, .11, d)); tone('sine', mtof(48), 0, t, 2, .1, d, .4); return 2.4; });

  // ── 이야기 ──
  // 해결: 따뜻한 두 음
  def('solve', { bus: 'ui', gap: .4, pri: 3, send: .55 }, (t, d) => { bell(mtof(71), t, 1.3, .16, d); tone('sine', mtof(59), 0, t, 1.0, .06, d, .02); bell(mtof(76), t + .17, 1.7, .18, d); tone('sine', mtof(64), 0, t + .17, 1.3, .07, d, .02); return 2; });
  // 과학 노트: 연필 사각 + 딩
  def('note', { bus: 'ui', gap: .4, pri: 2, send: .3 }, (t, d) => { nz(B.white, 'bandpass', 3200, 2600, .7, t, .08, .09, d, .01); nz(B.white, 'bandpass', 3600, 3000, .7, t + .1, .06, .08, d, .01); nz(B.white, 'bandpass', 2900, 2300, .7, t + .18, .11, .1, d, .015); bell(mtof(88), t + .32, .9, .12, d); return 1.3; });
  // 호감도: 하트 퐁 (오를 때 / 내릴 때)
  def('aff_up', { bus: 'ui', gap: .25, pri: 2, send: .5 }, (t, d) => { tone('sine', 520, 1040, t, .08, .12, d, .004); bell(mtof(81), t + .05, .8, .13, d); bell(mtof(85), t + .17, 1.1, .13, d); tone('sine', 72, 50, t + .05, .1, .12, d, .008); tone('sine', 78, 52, t + .2, .09, .09, d, .008); return 1.4; });
  def('aff_down', { bus: 'ui', gap: .25, pri: 2, send: .5 }, (t, d) => { tone('sine', 480, 300, t, .1, .08, d, .004); bell(mtof(77) * .99, t + .04, .7, .1, d); bell(mtof(74) * .985, t + .2, 1.0, .09, d); return 1.3; });
  // 새 퀘스트
  def('quest', { bus: 'ui', gap: .5, pri: 3, send: .5 }, (t, d) => {
    nz(B.pink, 'bandpass', 500, 2200, .8, t, .3, .1, d, .22); tone('sine', 58, 40, t + .18, .45, .35, d, .006);
    [62, 69, 74].forEach((n, i) => { const tt = t + .2 + i * .11; tone('triangle', mtof(n), 0, tt, .5, .09, d, .006); bell(mtof(n + 12), tt, .9, .07, d); }); return 1.5;
  });
  // 장 제목: 낮게 쿵 + 서서히 올라오는 패드
  def('chapter', { bus: 'ui', gap: 3, pri: 3, send: .7 }, (t, d) => {
    tone('sine', 62, 27, t, 2.4, .7, d, .008); nz(B.brown, 'lowpass', 220, 50, .5, t, 1.6, .5, d, .01); nz(B.white, 'bandpass', 900, 200, .6, t, .25, .1, d, .003);
    [50, 57, 65].forEach((n, i) => pad(mtof(n), t + .3 + i * .25, 2.6, .5, 2.6, .09, d, 2200)); bell(mtof(81), t + 2.9, 2.2, .05, d); return 6.6;
  });
  def('checkpoint', { bus: 'ui', gap: .5, pri: 2, send: .5 }, (t, d) => {
    const s = loopSrc(B.pink, 1, t, 1), f = filt('bandpass', 400, 1.1); f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2400, t + .4); f.frequency.exponentialRampToValueAtTime(600, t + .95);
    s.connect(f); f.connect(line(t, [0, 0, .35, .22, .95, 0], d)); bell(mtof(84), t + .38, .9, .05, d); return 1.1;
  });
  def('step', { bus: 'ui', gap: .15, pri: 2, send: .35 }, (t, d) => { nz(B.white, 'bandpass', 2400, 0, 3, t, .02, .08, d, .001); bell(mtof(79), t, .35, .08, d); bell(mtof(86), t + .07, .3, .05, d); return .5; });

  // ── 과학 소품 ──
  // 주전자 끓는 소리: 6초 (5초마다 다시 부르면 이어진다)
  def('boil', { r: 16, ref: 2.5, gap: 4.8, pri: 2, send: .25 }, (t, d) => {
    const g = line(t, [0, 0, .9, 1, 4.8, 1, 6, 0], d), f1 = filt('lowpass', 1900, .6), g1 = gain(.42); loopSrc(B.bubble, 1.1, t, 6.1).connect(f1); f1.connect(g1); g1.connect(g);
    const f2 = filt('lowpass', 230, .7), g2 = gain(.5); loopSrc(B.pink, 1, t, 6.1).connect(f2); f2.connect(g2); g2.connect(g);
    const f3 = filt('highpass', 5200, .5), g3 = line(t, [0, 0, 3, .035, 6, .05], g); loopSrc(B.white, 1, t, 6.1).connect(f3); f3.connect(g3); return 6.1;
  });
  // 유리컵에 떨어지는 물방울
  def('drip', { r: 12, ref: 2, gap: .09, pri: 1, send: .45 }, (t, d, p) => { const r = p || rr(.9, 1.15); tone('sine', 720 * r, 1750 * r, t, .05, .26, d, .002); bell(2150 * r, t + .012, .4, .07, d); tone('sine', 430 * r, 300 * r, t + .03, .09, .08, d, .004); return .5; });
  // 얼어붙는 소리
  def('freeze', { r: 16, ref: 2.5, gap: .3, pri: 2, send: .4 }, (t, d) => {
    nz(B.crackle, 'highpass', 3500, 0, .5, t, 1.15, .5, d, .03, .5, 1.7); tone('sine', 2600, 5200, t, .55, .03, d, .1); bell(mtof(98), t + .2, .5, .04, d); bell(mtof(103), t + .45, .6, .04, d);
    nz(B.white, 'bandpass', 900, 0, 2, t + .55, .05, .28, d, .001); return 1.3;
  });
  // 차단기 레버: 철컥
  def('breaker', { r: 20, ref: 3, gap: .3, pri: 3, send: .45 }, (t, d) => {
    nz(B.white, 'highpass', 2000, 0, .5, t, .014, .45, d, .001); tone('sine', 95, 55, t, .17, .65, d, .002); bell(310, t, .45, .16, d, true); nz(B.white, 'bandpass', 1400, 0, 2, t + .075, .03, .2, d, .001);
    const lp = filt('lowpass', 600, .7); lp.connect(d); tone('sawtooth', 120, 48, t + .05, .65, .1, lp, .01); return .8;
  });
  // 지렛대: 끼이익
  def('creak', { r: 18, ref: 2.5, gap: .4, pri: 2, send: .4 }, (t, d) => {
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(46, t); o.frequency.linearRampToValueAtTime(96, t + .45); o.frequency.linearRampToValueAtTime(58, t + .8); o.frequency.linearRampToValueAtTime(112, t + 1.05);
    const g = line(t, [0, 0, .08, .5, .5, .35, .85, .5, 1.1, 0], d);
    for (const [f, q, v] of [[620, 9, 1], [1480, 12, .7], [2650, 10, .35]]) { const b = filt('bandpass', f, q), bg = gain(v); b.frequency.setValueAtTime(f * .94, t); b.frequency.linearRampToValueAtTime(f * 1.07, t + 1.05); o.connect(b); b.connect(bg); bg.connect(g); }
    o.start(t); o.stop(t + 1.15); nz(B.white, 'bandpass', 1900, 0, 1.5, t, 1.05, .03, d, .1, .6); return 1.2;
  });
  // 해치가 쾅 열린다 + 바깥 공기
  def('hatch', { r: 30, ref: 5, gap: .5, pri: 3, send: .6 }, (t, d) => {
    bell(140, t, 1.3, .4, d, true); bell(233, t + .01, 1.0, .25, d, true); nz(B.white, 'highpass', 1200, 0, .5, t, .035, .6, d, .001); tone('sine', 80, 38, t, .5, .8, d, .003);
    nz(B.crackle, 'bandpass', 2400, 0, .8, t + .05, .55, .2, d, .02); nz(B.pink, 'bandpass', 300, 1500, .6, t + .15, 1.9, .3, d, .5, .5); return 2.2;
  });
  def('sand', { r: 12, ref: 2, gap: .3, send: .25 }, (t, d) => { nz(B.crackle, 'highpass', 3000, 0, .5, t, .95, .4, d, .1, .55, 2.2); nz(B.white, 'bandpass', 4200, 3000, .6, t, .95, .1, d, .12, .5); return 1; });
  def('pour', { r: 12, ref: 2, gap: .3, send: .25 }, (t, d) => { nz(B.bubble, 'highpass', 500, 0, .5, t, 1.1, .35, d, .1, .7, 1.4); nz(B.white, 'bandpass', 2200, 1500, .7, t, 1.1, .07, d, .1, .7); return 1.2; });
  // 알코올 램프에 불 붙이기: 칙 + 화륵
  def('ignite', { r: 14, ref: 2, gap: .2, pri: 2, send: .3 }, (t, d) => { nz(B.white, 'highpass', 3200, 0, .5, t, .13, .2, d, .01); nz(B.pink, 'bandpass', 300, 900, .7, t + .1, .45, .35, d, .08); nz(B.crackle, 'highpass', 1200, 0, .5, t + .15, .5, .15, d, .05); return .7; });
  def('float', { r: 14, ref: 2, gap: .2, pri: 2, send: .5 }, (t, d) => { const o = tone('sine', 220, 330, t, .7, .1, d, .15); const l = oscSrc('sine', 7, t, .8), lg = gain(5); l.connect(lg); lg.connect(o.frequency); tone('sine', 440, 660, t, .7, .04, d, .2); return .8; });
  def('cold', { r: 14, ref: 2, gap: .2, pri: 2, send: .5 }, (t, d) => { nz(B.white, 'highpass', 4200, 0, .5, t, .6, .1, d, .15, .2); bell(mtof(96), t + .1, .7, .05, d); nz(B.crackle, 'highpass', 5000, 0, .5, t + .1, .5, .15, d, .05, 0, 2); return .75; });
  def('door', { r: 18, ref: 2.5, gap: .3, send: .35 }, (t, d) => { nz(B.pink, 'bandpass', 520, 380, 1, t, .5, .3, d, .08, .3); tone('sine', 100, 60, t + .48, .14, .45, d, .003); nz(B.white, 'bandpass', 1200, 0, 2, t + .48, .03, .2, d, .001); return .7; });

  // ── UI ──
  def('ui', { bus: 'ui', gap: .04, pri: 2, send: .1 }, (t, d) => { tone('sine', 880, 0, t, .06, .07, d, .003); tone('triangle', 1320, 0, t, .04, .03, d, .003); return .1; });
  def('ok', { bus: 'ui', gap: .08, pri: 2, send: .25 }, (t, d) => { bell(mtof(79), t, .3, .09, d); bell(mtof(84), t + .08, .5, .1, d); return .7; });
  def('bad', { bus: 'ui', gap: .15, pri: 2, send: .2 }, (t, d) => { tone('triangle', 196, 180, t, .2, .12, d, .006); tone('triangle', 147, 135, t + .13, .28, .12, d, .006); return .5; });

  // ── 내 몸 ──
  def('st_con', { r: 14, ref: 1.6, gap: .1, pri: 0, send: .28 }, (t, d, p) => { const r = p || 1; nz(B.white, 'bandpass', 1700 * r, 900, .9, t, .05, .2, d, .002); tone('sine', 165 * r, 85, t, .06, .16, d, .002); return .1; });
  def('st_car', { r: 14, ref: 1.6, gap: .1, pri: 0, send: .12 }, (t, d, p) => { const r = p || 1; tone('sine', 108 * r, 60, t, .14, .3, d, .003); nz(B.white, 'lowpass', 650, 0, .6, t, .07, .14, d, .002); nz(B.white, 'bandpass', 245 * r, 0, 7, t, .17, .14, d, .002); return .2; });
  def('st_grav', { r: 14, ref: 1.6, gap: .1, pri: 0, send: .22 }, (t, d, p) => { const r = p || 1; nz(B.crackle, 'bandpass', 2500 * r, 1600, .6, t, .17, .55, d, .004, 0, rr(.8, 1.3)); nz(B.white, 'bandpass', 850, 0, .8, t, .08, .1, d); tone('sine', 120, 70, t, .05, .08, d, .002); return .2; });
  def('st_wet', { r: 14, ref: 1.6, gap: .1, pri: 0, send: .3 }, (t, d, p) => { const r = p || 1; nz(B.white, 'bandpass', 1500 * r, 480, .8, t, .17, .2, d, .004); tone('sine', 520 * r, 1250, t + .02, .045, .04, d, .002); tone('sine', 150, 80, t, .06, .12, d, .002); return .22; });
  def('br_in', { bus: 'body', gap: .2, pri: 0, send: .05 }, (t, d, p) => { const n = p || 1; nz(B.pink, 'bandpass', 1500, 2100, .7, t, n, .5, d, n * .45); return n + .05; });
  def('br_out', { bus: 'body', gap: .2, pri: 0, send: .05 }, (t, d, p) => { const n = p || 1; nz(B.pink, 'bandpass', 1000, 620, .6, t, n, .5, d, n * .2); return n + .05; });
  def('heart', { bus: 'body', gap: .2, pri: 2, send: 0 }, (t, d) => { tone('sine', 62, 40, t, .13, .7, d, .008); nz(B.brown, 'lowpass', 120, 0, .5, t, .1, .3, d, .005); tone('sine', 74, 46, t + .17, .1, .45, d, .006); return .32; });
  def('tick', { bus: 'body', gap: .1, pri: 2, send: .15 }, (t, d) => { nz(B.white, 'bandpass', 2600, 0, 6, t, .03, .25, d, .001); tone('sine', 1900, 0, t, .02, .06, d, .001); return .06; });
  def('cough', { bus: 'body', gap: 1, pri: 2, send: .25 }, (t, d) => { const n = R() < .5 ? 2 : 3; for (let i = 0; i < n; i++) { const tt = t + i * rr(.17, .22); nz(B.white, 'bandpass', rr(700, 1100), 400, 1.2, tt, .11, .45 - i * .08, d, .008); nz(B.pink, 'lowpass', 300, 0, .7, tt, .09, .35, d, .005); } return .75; });
  def('gasp', { bus: 'body', gap: 1, pri: 2, send: .15 }, (t, d) => { nz(B.pink, 'bandpass', 900, 2600, 1.1, t, .5, .45, d, .32); return .55; });

  // ── 배경 한 번짜리 ──
  def('adrip', { r: 26, ref: 4, gap: .1, pri: 0, send: 1.1 }, (t, d, p) => { const f = p || 1200; tone('sine', f, f * 2.1, t, .04, .3, d, .002); tone('sine', f * .62, f * .5, t + .02, .07, .1, d, .003); return .15; });
  def('groan', { r: 80, ref: 30, gap: 8, pri: 1, send: 1.2 }, (t, d) => {
    const f = rr(52, 88), n = rr(2.6, 4.2), bp = filt('bandpass', f * 4, 3); bp.connect(line(t, [0, 0, n * .35, .5, n * .7, .35, n, 0], d));
    for (const m of [1, 1.503, 2.02, 2.71]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * m, t); o.frequency.linearRampToValueAtTime(f * m * rr(.9, .97), t + n * .5); o.frequency.linearRampToValueAtTime(f * m * rr(1, 1.06), t + n); o.connect(bp); o.start(t); o.stop(t + n + .05); }
    tone('sine', f * .5, f * .46, t, n, .25, d, n * .3); return n + .1;
  });
  def('mtick', { r: 20, ref: 3, gap: .05, pri: 0, send: .6 }, (t, d) => { const f = rr(2600, 5200); tone('sine', f, 0, t, .06, .1, d, .001); nz(B.white, 'highpass', 6000, 0, .5, t, .008, .1, d, .001); if (R() < .35) tone('sine', f * 1.07, 0, t + rr(.07, .16), .05, .06, d, .001); return .25; });
  // 패드 화음 (제목, 엔딩)
  def('chord', { bus: 'music', gap: 0, pri: 3, send: .7 }, (t, d, p) => {
    const a = p.a || 2.4, hold = Math.max(.1, p.len - a), r = p.r || 4;
    for (let i = 0; i < p.n.length; i++) pad(mtof(p.n[i]), t + i * .35, a, hold, r, i ? .11 : .15, d, p.bright || 900);
    if (p.bell) bell(mtof(p.bell), t + a * .8, 3.2, .045, d); return a + hold + r + 1.2;
  });

  // ── 목소리(소리 하나) 관리 ──
  const voices = [];
  function free(v) { for (const n of v.nodes) { try { n.disconnect(); } catch (e) { /* 이미 끊김 */ } } }
  function sweep(now) { for (let i = voices.length; i--;) if (voices[i].end < now) { free(voices[i]); voices.splice(i, 1); } }
  function steal(pri, now) {     // 자리가 없으면 덜 중요한 소리 하나를 빨리 줄여 끈다
    if (pri <= 0) return false; let k = -1; for (let i = 0; i < voices.length; i++) { const v = voices[i]; if (v.pri < pri && !v.dying && (k < 0 || v.pri < voices[k].pri)) k = i; }
    if (k < 0) return false; const v = voices[k]; v.dying = true; if (v.vin) { v.vin.gain.cancelScheduledValues(now); v.vin.gain.setTargetAtTime(0, now, .01); } v.end = Math.min(v.end, now + .08); return true;
  }
  const busOf = n => n === 'ui' ? ui : n === 'body' ? body : n === 'music' ? music : world;
  // 소리 하나를 낸다. vin → [저역] → [좌우] → 버스 (+ 잔향)
  function spawn(d, t, vol, pan, cut, send, p) {
    if (voices.length >= MAXV && !steal(d.pri, t)) return null;
    const vin = gain(vol), nodes = [vin]; let n = vin;
    if (cut < 16000) { const f = filt('lowpass', cut, .5); n.connect(f); n = f; nodes.push(f); }
    if (pan) { const pn = panner(); if (pn) { pn.pan.value = clamp(pan, -1, 1); n.connect(pn); n = pn; nodes.push(pn); } }
    n.connect(busOf(d.bus));
    if (send > .002) { const s = gain(send); n.connect(s); s.connect(revIn); nodes.push(s); }
    const v = { end: t + 1, nodes, vin, pri: d.pri, name: d.name, dying: false };
    try { v.end = t + (d.f(t, vin, p) || 1) + .08; } catch (e) { free(v); throw e; }
    voices.push(v); return v;
  }

  // ── 대사 블립: 한 줄 전체를 발진기 하나에 미리 예약한다 ──
  let talk = null;
  function stopBlips(t) { if (!talk) return; const v = talk; talk = null; try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, .008); v.o.stop(t + .06); } catch (e) { /* 이미 끝남 */ } v.end = Math.min(v.end, t + .1); }
  function blips(t, base, type, scale, text, peak) {
    stopBlips(t); const per = 2, step = per / BLIP_CPS, n = Math.min(Math.ceil(text.length / per), 44); if (!n) return;
    const o = ac.createOscillator(), lp = filt('lowpass', base * 4.5, .5), g = gain(0), s = gain(.14); o.type = type; o.connect(lp); lp.connect(g); g.connect(ui); g.connect(s); s.connect(revIn);
    g.gain.setValueAtTime(0, t); let any = false;
    for (let i = 0; i < n; i++) {
      const c = text.charCodeAt(i * per); if (c <= 32 || c === 46 || c === 44 || c === 33 || c === 63 || c === 0x2026 || c === 0x3002) continue;     // 띄어쓰기와 문장 부호에서는 쉰다
      const tt = t + i * step, f = base * Math.pow(2, scale[(R() * scale.length) | 0] / 12);
      o.frequency.setValueAtTime(f * 1.07, tt); o.frequency.exponentialRampToValueAtTime(f, tt + .028);
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(peak, tt + .008); g.gain.exponentialRampToValueAtTime(peak * .03, tt + step * .82); g.gain.linearRampToValueAtTime(0, tt + step * .9); any = true;
    }
    const end = t + n * step + .05; o.start(t); o.stop(end);
    talk = { end: end + .05, nodes: [o, lp, g, s], g, o, pri: 3, name: 'line', dying: false, vin: null }; voices.push(talk); if (!any) stopBlips(t);
  }

  // ── 귀울림: 3.2 kHz 사인 + 나머지를 누른다 ──
  function ring(t, k) {
    const dur = 1.7 + 1.3 * k, g = gain(1); g.connect(ringBus); tone('sine', 3200, 3170, t, dur, .05 * (.4 + .6 * k), g, .04); tone('sine', 3243, 3220, t, dur * .8, .025 * (.4 + .6 * k), g, .06);
    duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(lerp(.6, .2, k), t, .03); duck.gain.setTargetAtTime(1, t + .35 + .5 * k, dur * .3);
    duckLP.frequency.cancelScheduledValues(t); duckLP.frequency.setTargetAtTime(lerp(2500, 600, k), t, .03); duckLP.frequency.setTargetAtTime(FMAX, t + .3 + .5 * k, dur * .28);
    voices.push({ end: t + dur + .1, nodes: [g], vin: null, pri: 3, name: 'ring', dying: false });
  }

  // ── 계속 도는 소리 (불, 전기, 가스, CO₂, 수로, 숨 막힘 박동) ──
  const LOOP = {
    fire(g, t) { const a = loopSrc(B.crackle, 1, t), f1 = filt('highpass', 700, .5); a.connect(f1); f1.connect(g); const b = loopSrc(B.brown, 1, t), f2 = filt('lowpass', 420, .6), g2 = gain(.6); b.connect(f2); f2.connect(g2); g2.connect(g);
      const c = loopSrc(B.pink, 1.3, t), f3 = filt('bandpass', 1800, .5), g3 = gain(.12); c.connect(f3); f3.connect(g3); g3.connect(g);
      const e = loopSrc(B.white, 1, t), f4 = filt('highpass', 6000, .5), g4 = gain(0); e.connect(f4); f4.connect(g4); g4.connect(g); return { src: [a, b, c, e], extra: g4.gain }; },      // extra = 마그네슘의 흰 불꽃 쉬익
    elec(g, t) { const a = oscSrc('sawtooth', 60, t), f1 = filt('bandpass', 180, 1), g1 = gain(.5); a.connect(f1); f1.connect(g1); g1.connect(g); const b = oscSrc('sawtooth', 120, t), f2 = filt('bandpass', 2400, 2), g2 = gain(.1); b.connect(f2); f2.connect(g2); g2.connect(g);
      const c = loopSrc(B.arc, 1, t), f3 = filt('highpass', 1800, .5), g3 = gain(.8); c.connect(f3); f3.connect(g3); g3.connect(g); return { src: [a, b, c] }; },
    gas(g, t) { const a = loopSrc(B.white, 1, t), f1 = filt('bandpass', 6500, 1.2), g1 = gain(.5); a.connect(f1); f1.connect(g1); g1.connect(g); const b = loopSrc(B.white, .7, t), f2 = filt('highpass', 3000, .5), g2 = gain(.14); b.connect(f2); f2.connect(g2); g2.connect(g); return { src: [a, b] }; },
    co2(g, t) { const a = loopSrc(B.pink, .6, t), f1 = filt('lowpass', 300, .6); a.connect(f1); f1.connect(g); const b = loopSrc(B.pink, 1, t), f2 = filt('bandpass', 520, .7), g2 = gain(.3); b.connect(f2); f2.connect(g2); g2.connect(g);
      const l = oscSrc('sine', .13, t), lg = gain(200); l.connect(lg); lg.connect(f2.frequency); const c = loopSrc(B.brown, 1, t), f3 = filt('lowpass', 90, .6), g3 = gain(.8); c.connect(f3); f3.connect(g3); g3.connect(g); return { src: [a, b, c, l] }; },
    water(g, t) { const a = loopSrc(B.white, 1, t), f1 = filt('bandpass', 1300, .5), g1 = gain(.3); a.connect(f1); f1.connect(g1); g1.connect(g); const b = loopSrc(B.pink, 1, t), f2 = filt('bandpass', 480, .9), g2 = gain(.5); b.connect(f2); f2.connect(g2); g2.connect(g);
      const c = loopSrc(B.bubble, .85, t), f3 = filt('lowpass', 1600, .5), g3 = gain(.45); c.connect(f3); f3.connect(g3); g3.connect(g);
      const l1 = oscSrc('sine', .31, t), a1 = gain(.1); l1.connect(a1); a1.connect(g1.gain); const l2 = oscSrc('sine', .73, t), a2 = gain(.15); l2.connect(a2); a2.connect(g2.gain); return { src: [a, b, c, l1, l2] }; },
    pulse(g, t) { const a = oscSrc('sine', 57, t), g1 = gain(.5); a.connect(g1); g1.connect(g); const l = oscSrc('sine', .55, t), lg = gain(.5); l.connect(lg); lg.connect(g1.gain);       // 느린 박동
      const b = loopSrc(B.pink, 1, t), f2 = filt('bandpass', 240, 1.2), g2 = gain(.12); b.connect(f2); f2.connect(g2); g2.connect(g); const lg2 = gain(.12); l.connect(lg2); lg2.connect(g2.gain); return { src: [a, l, b] }; },
  };
  const LOOPSEND = { fire: .3, elec: .3, gas: .25, co2: .5, water: .45, pulse: 0 };
  const loops = {};
  function loopOn(kind, t) {
    let L = loops[kind]; if (L) return L;
    const g = gain(0), lp = filt('lowpass', 18000, .5), pn = panner(); g.connect(lp); let n = lp; if (pn) { lp.connect(pn); n = pn; }
    n.connect(kind === 'pulse' ? body : world); const s = gain(LOOPSEND[kind] || 0); n.connect(s); s.connect(revIn);
    const made = LOOP[kind](g, t); L = loops[kind] = { g, lp, pn, s, src: made.src, extra: made.extra || null, idle: 0 }; return L;
  }
  function loopOff(kind, t) { const L = loops[kind]; if (!L) return; loops[kind] = null; for (const s of L.src) { try { s.stop(t + .05); } catch (e) { /* 이미 멈춤 */ } } voices.push({ end: t + .2, nodes: [L.g, L.lp, L.s].concat(L.pn ? [L.pn] : []), vin: null, pri: 3, name: 'loop', dying: false }); }
  // level 0..1, pan -1..1, cut Hz. 0.2초마다 불린다. 오래 조용하면 소스를 치운다
  function loopSet(kind, level, pan, cut, t, extra) {
    let L = loops[kind]; if (!L) { if (level < .004) return; L = loopOn(kind, t); }
    L.g.gain.setTargetAtTime(level, t, .22); L.lp.frequency.setTargetAtTime(clamp(cut, 200, 18000), t, .2); if (L.pn) L.pn.pan.setTargetAtTime(clamp(pan, -1, 1), t, .12);
    if (L.extra) L.extra.setTargetAtTime(extra || 0, t, .3);
    if (level < .004) { L.idle += 1; if (L.idle > 40) loopOff(kind, t); } else L.idle = 0;
  }
  function loopPan(kind, pan, t) { const L = loops[kind]; if (L && L.pn) L.pn.pan.setTargetAtTime(clamp(pan, -1, 1), t, .08); }

  // ── 바탕 소리: 터널 공기 (낮은 드론 + 바람) ──
  let bed = null;
  function bedOn(t) {
    if (bed) return bed;
    const out = gain(0), s = gain(.5); out.connect(world); out.connect(s); s.connect(revIn);
    const f1 = filt('lowpass', 125, .7), g1 = gain(.55); loopSrc(B.pink, .8, t).connect(f1); f1.connect(g1); g1.connect(out);
    const g2 = gain(.11); oscSrc('sine', 50.3, t).connect(g2); oscSrc('sine', 50.9, t).connect(g2); g2.connect(out);      // 살짝 어긋난 두 사인: 0.6 Hz 로 울렁인다
    const l1 = oscSrc('sine', .06, t), a1 = gain(.14); l1.connect(a1); a1.connect(g1.gain); const l2 = oscSrc('sine', .11, t), a2 = gain(28); l2.connect(a2); a2.connect(f1.frequency);
    const f3 = filt('bandpass', 420, .5), g3 = gain(.05); loopSrc(B.pink, 1, t).connect(f3); f3.connect(g3); g3.connect(out); const l3 = oscSrc('sine', .09, t), a3 = gain(150); l3.connect(a3); a3.connect(f3.frequency);
    // 객차 안 형광등의 가는 윙 소리
    const f4 = filt('bandpass', 2200, 4), g4 = gain(0); oscSrc('sawtooth', 100, t).connect(f4); f4.connect(g4); g4.connect(out);
    bed = { out, send: s, drone: f1, air: g3, buzz: g4 }; return bed;
  }
  // level: 전체, car: 객차 안(0|1) → 더 가깝고 마르게, power: 전기
  function bedSet(level, car, power, t) {
    const b = bedOn(t); b.out.gain.setTargetAtTime(.9 * level, t, .5); b.drone.frequency.setTargetAtTime(car ? 80 : 125, t, .5); b.air.gain.setTargetAtTime(car ? .012 : .05, t, .5);
    b.send.gain.setTargetAtTime(car ? .12 : .5, t, .4); b.buzz.gain.setTargetAtTime(car ? .012 * power : 0, t, .3); revOut.gain.setTargetAtTime(car ? REV * .45 : REV, t, .4);
  }

  return {
    ac, B, S, duck, duckLP, voices, spawn, sweep, blips, stopBlips, ring, loopSet, loopPan, loopOff, loops, bedSet, bedOn,
    buses: { world, ui, body, music, ringBus, revIn, revOut, duck, sum, master },
    setMute(b, t) { master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(b ? 0 : 1, t, .05); },
    setMusic(v, t) { music.gain.setTargetAtTime(v, t, .8); },
    analyser() { if (!an) { an = ac.createAnalyser(); an.fftSize = 2048; master.connect(an); an.data = new Float32Array(an.fftSize); } return an; },
    close() { try { for (const k in loops) if (loops[k]) loopOff(k, ac.currentTime); for (const v of voices) free(v); voices.length = 0; master.disconnect(); if (ac.close) ac.close(); } catch (e) { /* 무시 */ } },
  };
}

// ───────────────────────── 게임 쪽 ─────────────────────────
const ALIAS = { hiss: 'spray', kettle: 'boil', plink: 'drip', ice: 'freeze', clunk: 'breaker', lever: 'creak', whoosh: 'checkpoint', chime: 'solve', heartbeat: 'heart', down: 'die', over: 'lose', dark: 'powerdown', quakeon: 'rumble', lamp: 'ignite' };
const STONE = { float: 'st_float', drop: 'st_drop', cold: 'st_cold', mag: 'st_mag', stat: 'st_stat', echo: 'st_echo' };
// 패드 화음 진행 (MIDI). 제목: 느린 D 단조. 승리: 조금 더 따뜻한 F 장조
const PROG = {
  title: [{ n: [38, 57, 65], bell: 76 }, { n: [46, 57, 62] }, { n: [43, 58, 62], bell: 74 }, { n: [45, 57, 64] }],
  win: [{ n: [41, 57, 65], bell: 77 }, { n: [40, 55, 64], bell: 72 }, { n: [38, 57, 60], bell: 69 }, { n: [46, 53, 60], bell: 74 }],
  play: [{ n: [38, 57] }, { n: [46, 53] }, { n: [43, 58] }, { n: [45, 52] }],
};
const SCALE_ME = [-2, 0, 0, 0, 1, 3], SCALE_PAL = [-2, 0, 2, 4, 5, 7, 7], SCALE_ETC = [0, 0, 2, 3, 5];

export async function createAudio({ mute = false } = {}) {
  let K = null, muted = !!mute, dead = false, disposed = false;
  const L = { x: 0, z: 0, yaw: 0, sim: null, ok: false };        // 듣는 사람 (카메라)
  const P = { vol: 1, pan: 0, cut: 20000, send: 0 };             // locate 결과 (재사용)
  const acc = new Float64Array(9), pw = new Float32Array(64), pacc = new Float32Array(64), oEnd = new Float64Array(3);
  const chordP = { n: null, len: 7, a: 2.4, r: 4, bright: 900, bell: 0 };
  let lastSim = null, scanT = 0, panT = 0, stepAcc = 0, prevWalk = 0, stepSide = 0, wasAirborne = false;
  let inCar = 0, won = false, mg = 0;
  let tBreath = 0, breathIn = true, tHeart = 0, tCough = 0, tDrip = 0, tGroan = 0, tTick = 0, tMus = 0, musI = 0, musMode = '', tBoom = 0;
  const lp = { fire: 0, elec: 0, gas: 0, co2: 0, water: 0 };    // 고리 소리의 좌우 (팬 갱신용)
  const lx = { fire: 0, elec: 0, gas: 0, co2: 0, water: 0 }, ly = { fire: 0, elec: 0, gas: 0, co2: 0, water: 0 }, lon = { fire: 0, elec: 0, gas: 0, co2: 0, water: 0 };

  function unlock() {
    if (dead || disposed) return;
    try {
      if (!K) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { dead = true; return; }
        let ac; try { ac = new AC({ latencyHint: 'interactive' }); } catch (e) { ac = new AC(); }
        K = buildKit(ac); const t = ac.currentTime; K.setMute(muted, t); K.bedOn(t);
        tDrip = t + 1.5; tGroan = t + rr(9, 18); tTick = t + 4; tMus = t + .6; tBreath = t + 2; tHeart = t; tCough = t + 2;
      }
      if (K.ac.state !== 'running' && K.ac.resume) { const p = K.ac.resume(); if (p && p.catch) p.catch(() => { }); }
    } catch (e) { console.info('[audio] 소리를 켤 수 없다:', e && e.message); K = null; dead = true; }
  }
  // 첫 입력에서 미리 켠다 (제목 화면의 패드가 나오도록). 모두 사용자 입력 핸들러 안이다.
  const gesture = () => { if (!K || K.ac.state !== 'running') unlock(); };
  const GEST = ['pointerdown', 'keydown', 'touchend'];
  try { for (const g of GEST) window.addEventListener(g, gesture, { passive: true }); } catch (e) { /* 창이 없으면 넘어간다 */ }

  // 위치 (sim x, y) → 음량, 좌우, 저역 차단, 잔향. 안 들리면 false
  function locate(x, y, d, occ) {
    const dx = x - L.x, dz = y - L.z, dist = Math.hypot(dx, dz), dn = dist / d.r; if (dn >= 1) return false;
    const c = Math.cos(L.yaw), s = Math.sin(L.yaw), side = (-s * dx + c * dz) / Math.max(dist, 1.2), front = (c * dx + s * dz) / Math.max(dist, .001);
    P.vol = d.ref / (d.ref + dist) * (1 - dn * dn); P.pan = clamp(side, -1, 1) * .8;
    P.cut = Math.max(1100, 18000 * Math.exp(-dist / 10)) * (front < 0 ? 1 + front * .35 : 1); P.send = d.send * (1 + 2.5 * dn);
    if (occ && dist > 1.5 && L.sim && L.sim.los && !L.sim.los(L.x, L.z, x, y)) { P.cut = Math.min(P.cut, 700); P.vol *= .4; }      // 벽 뒤: 먹먹하게, -8 dB
    return P.vol > .004;
  }
  function emit(name, x, y, vol, p, occ) {
    if (!K || muted || K.ac.state !== 'running') return null; const d = K.S[name] || K.S[ALIAS[name]]; if (!d) return null;
    const now = K.ac.currentTime; if (now - d.last < d.gap) return null;
    let v = vol == null ? 1 : vol, pan = 0, cut = 20000, send = d.send;
    if (x != null && y != null && L.ok) { if (!locate(x, y, d, occ !== false)) return null; v *= P.vol; pan = P.pan; cut = P.cut; send = P.send; }
    if(name==='derail')K.stopBlips(now);
    d.last=now;
    const voice=K.spawn(d,now+.004,v*d.v,pan,cut,send,p);
    // 브라우저가 다음 프레임을 늦게 그려도 제동과 충돌 사이에 공백이 생기지 않게 한다.
    if(name==='railbrake'&&voice){
      K.stopBlips(now);
      const hit=K.S.derail;hit.last=now+.654;
      K.spawn(hit,hit.last,hit.v,0,20000,hit.send);
    }
    return voice;
  }
  function play(name, x, y) { try { if (name === 'boilstop') { if (K) for (const v of K.voices) if (v.name === 'boil' && v.vin) { const t = K.ac.currentTime; v.vin.gain.setTargetAtTime(0, t, .15); v.end = Math.min(v.end, t + .8); K.S.boil.last = -9; } return; } if (name === 'note') { emit('note'); return; } emit(name, x, y); } catch (e) { warn(e); } }
  let warned = false; const warn = e => { if (!warned) { warned = true; console.error('[audio]', e); } };

  function resetSim(sim) { lastSim = sim; won = false; stepAcc = 0; wasAirborne=false; prevWalk = sim.me ? sim.me.walk : 0; pacc.fill(0); const n = Math.min(sim.ents.length, 64); for (let i = 0; i < n; i++) pw[i] = sim.ents[i].walk || 0; scanT = 0; if (K) K.stopBlips(K.ac.currentTime); }

  function surface(sim, x, y) {
    const xi = x | 0, yi = y | 0; if (xi < 0 || yi < 0 || xi >= W || yi >= H) return 'st_con'; const i = yi * W + xi, t = sim.t[i];
    if (t === T.CANAL || (sim.wet && sim.wet[i] > 0 && !(sim.ice && sim.ice[i] > 0))) return 'st_wet';
    if (t === T.CAR) return 'st_car'; if (yi >= 8 && yi <= 12) return 'st_grav'; return 'st_con';
  }

  // 0.2초마다: 주변 격자를 훑어 불, 전기, 가스의 양과 중심을 구한다
  function scan(sim, me) {
    acc.fill(0); mg = 0; const fire = sim.fire, ch = sim.charge, gas = sim.gas, mgA = sim.mg; if (!fire || !ch || !gas) return;
    const x0 = Math.max(0, (me.x | 0) - 14), x1 = Math.min(W - 1, (me.x | 0) + 14);
    for (let y = 0; y < H; y++) { const dy = y + .5 - me.y, row = y * W;
      for (let x = x0; x <= x1; x++) { const i = row + x, f = fire[i] > 0, c = ch[i] > 0, g = gas[i] > .05; if (!f && !c && !g) continue; const dx = x + .5 - me.x, w = 1 / (1 + (dx * dx + dy * dy) / 9);
        if (f) { acc[0] += w; acc[1] += w * (x + .5); acc[2] += w * (y + .5); if (mgA && mgA[i]) mg += w; }
        if (c) { acc[3] += w; acc[4] += w * (x + .5); acc[5] += w * (y + .5); }
        if (g) { const wg = w * Math.min(1, gas[i]); acc[6] += wg; acc[7] += wg * (x + .5); acc[8] += wg * (y + .5); } } }
    const wr = sim.wire; if (wr && wr.on) { const dx = wr.x - me.x, dy = wr.y - me.y, w = 2.5 / (1 + (dx * dx + dy * dy) / 9); acc[3] += w; acc[4] += w * wr.x; acc[5] += w * wr.y; }     // 끊어진 전차선
  }
  const LOOPDEF = { r: 30, ref: 4, send: 0 };
  function hazard(kind, k, gainK, vol, sim, me, now, on, extra) {
    const w = acc[k]; let level = 0, pan = 0, cut = 18000;
    if (on && w > .01) { const x = acc[k + 1] / w, y = acc[k + 2] / w; lx[kind] = x; ly[kind] = y; lon[kind] = 1; level = (1 - Math.exp(-w * gainK)) * vol;
      const dist = Math.hypot(x - me.x, y - me.y); if (locate(x, y, LOOPDEF, true)) { pan = dist < 1.5 ? P.pan * dist / 1.5 : P.pan; cut = Math.max(P.cut, 1500); if (P.cut <= 700) { cut = 700; level *= .4; } } }
    else lon[kind] = 0;
    K.loopSet(kind, level, pan, cut, now, extra);
  }
  function envTick(ctx, sim, me, now) {
    const st = ctx.state, title = st === 'title', active = (st === 'play' || st === 'dead') && !ctx.paused;
    inCar = sim.inCar && sim.inCar(me.x, me.y) ? 1 : 0;
    K.bedSet(ctx.paused ? .35 : title ? .6 : 1, inCar, ctx.power == null ? 1 : ctx.power, now);
    scan(sim, me);
    hazard('fire', 0, .9, .5, sim, me, now, active, mg > .01 ? Math.min(.25, mg * .2) : 0);
    hazard('elec', 3, 1.2, .3, sim, me, now, active);
    hazard('gas', 6, .7, .16, sim, me, now, active);
    // CO₂ 벽: 가까울수록 커지는 낮은 바람 소리
    const z = sim.zone; let lv = 0, pan = 0, cut = 4000;
    if (z && active) { const dl = z.L > .5 ? me.x - z.L : 99, dr = z.R < W - .5 ? z.R - me.x : 99, near = Math.min(dl, dr);
      if (near < 16) { lv = near <= 0 ? 1 : Math.pow(1 - near / 16, 1.6); if (near > 0) { const fx = dl < dr ? z.L : z.R; lx.co2 = fx; ly.co2 = me.y; lon.co2 = 1; pan = sidePan(fx, me.y) * Math.min(1, near / 2); } else { lon.co2 = 0; cut = 1200; } } }
    if (!lv) lon.co2 = 0; K.loopSet('co2', lv * .5, pan, cut, now);
    // 수로: y 25~26. 수로 쪽(+z)에서 들린다
    const wv = clamp((me.y - 20.5) / 4, 0, 1); lx.water = me.x; ly.water = 25.5; lon.water = wv > 0 && Math.abs(me.y - 25.5) > 1 ? 1 : 0;
    const flood=ctx.story?.flood;
    const surge=flood?(.105+.21*flood.level)*(flood.active?1:.55):0;
    K.loopSet('water', Math.max(surge,(title ? .5 : 1) * wv * wv * .2 * (inCar ? .35 : 1)) * (ctx.paused ? .3 : 1), lon.water ? sidePan(me.x, 25.5) * .7 : 0, flood?4300:inCar ? 1400 : 9000, now);
    // 숨 막힘: 공기가 40% 아래면 느린 박동
    const air = ctx.story && ctx.story.air != null ? ctx.story.air : 1; K.loopSet('pulse', active && air < .4 ? (.4 - air) / .4 * .5 : 0, 0, 18000, now);
  }
  function sidePan(x, y) { const dx = x - L.x, dz = y - L.z, d = Math.hypot(dx, dz); return clamp((-Math.sin(L.yaw) * dx + Math.cos(L.yaw) * dz) / Math.max(d, 1.2), -1, 1) * .8; }

  let departureTime=0, railAt=1.64;
  function departure(dt,now,active,ride){
    if(!active||!ride||muted){
      if(departureTime)for(const v of K.voices){
        if(v.vin&&!v.dying&&v.name.startsWith('ride')){
          v.vin.gain.setTargetAtTime(0,now,.009);
          v.end=Math.min(v.end,now+.065);v.dying=true;
        }
      }
      if(!ride){departureTime=0;railAt=1.64;}
      if(!active||!ride)return;
    }
    const before=departureTime;
    departureTime+=dt;
    // 소리를 끈 동안 지난 동작은 다시 재생하지 않는다.
    const playLocal=(name,pan,level)=>{
      if(muted)return;
      const d=K.S[name];
      K.spawn(d,now+.004,level,pan,7600,d.send);
    };
    if(before<.73&&departureTime>=.73)playLocal('rideShutter',-.67,.49);
    if(before<2.47&&departureTime>=2.47)playLocal('rideBag',.57,.54);
    if(departureTime>=railAt){
      playLocal('rideRail',rr(-.16,.16),rr(.24,.33));
      railAt=departureTime+rr(2.49,2.73);
    }
  }
  function update(dt, ctx) {
    if (!K || disposed) return;
    try {
      const ac = K.ac; if (ac.state !== 'running') return; const now = ac.currentTime, sim = ctx.sim, me = ctx.me || (sim && sim.me), v = ctx.view; if (!sim || !me || !v) return;
      L.x = v.x; L.z = v.z; L.yaw = v.yaw; L.sim = sim; L.ok = true; if (sim !== lastSim) resetSim(sim);
      K.sweep(now);
      const st = ctx.state, active = st === 'play' && !ctx.paused, story = ctx.story || null;
      const departing=st==='play'&&ctx.ride==='ride';
      departure(dt,now,active,departing);
      if ((scanT -= dt) <= 0) { scanT = .2; envTick(ctx, sim, me, now); }
      if ((panT -= dt) <= 0) { panT = .08; for (const k in lon) if (lon[k]) K.loopPan(k, sidePan(lx[k], ly[k]) * (k === 'water' ? .7 : 1), now); }

      // ── 발소리 (나) ──
      const dw = me.walk - prevWalk; prevWalk = me.walk; const sp = Math.hypot(me.vx || 0, me.vy || 0);
      if (active && !muted && !ctx.ride) {
        const airborne=me.jumpH>0,low=me.stance==='crawl';
        if(airborne!==wasAirborne){
          if(airborne||me.landT>0)emit(surface(sim,me.x,me.y),null,null,airborne?.57:1.22,airborne?1.12:.77);
          stepAcc=0;wasAirborne=airborne;
        }
        if (dw > 0 && dw < 1 && !airborne && !(sim.floating && sim.floating(me))) stepAcc += dw;
        if (sp <= .3) stepAcc = Math.min(stepAcc, .5);
        else if(low&&stepAcc>=.48){stepAcc=0;emit('cloth',null,null,.85,rr(.88,1.05));}
        else if (stepAcc >= .75) { stepAcc = 0; stepSide = 1 - stepSide; emit(surface(sim, me.x, me.y), null, null, .8 + R() * .25, (stepSide ? 1.04 : .96) * rr(.93, 1.07)); }
        // ── 다른 아이들 발소리 (10칸 안, 최대 3개) ──
        const ents = sim.ents, n = Math.min(ents.length, 64);
        for (let i = 1; i < n; i++) { const e = ents[i], w = e.walk || 0, d = w - pw[i]; pw[i] = w; if (!(d > 0 && d < 1)||e.jumpH>0) continue; const dx = e.x - me.x, dy = e.y - me.y; if (dx * dx + dy * dy > 100) { pacc[i] = 0; continue; }
          if ((pacc[i] += d) >= .8) { pacc[i] = 0; const k = oEnd[0] < now ? 0 : oEnd[1] < now ? 1 : oEnd[2] < now ? 2 : -1; if (k >= 0) { const name = e.stance==='crawl'?'cloth':surface(sim, e.x, e.y), dd = K.S[name]; dd.last = -9; if (emit(name, e.x, e.y, .7, rr(.95, 1.2))) oEnd[k] = now + .16; dd.last = -9; } } }

        // ── 숨, 심장, 기침 ──
        const hp = me.hp == null ? 100 : me.hp, air = story && story.air != null ? story.air : 1, timer = story && story.timer != null ? story.timer : null;
        const stress = Math.max(hp < 40 ? (40 - hp) / 40 : 0, air < .4 ? (.4 - air) / .4 : 0, me.gasp ? .85 : 0);
        if (now >= tBreath) { const per = lerp(4.4, 1.45, stress), lv = lerp(.03, .13, stress); if (breathIn) { emit('br_in', null, null, lv, per * .36); tBreath = now + per * .44; } else { emit('br_out', null, null, lv * .9, per * .46); tBreath = now + per * .56; } breathIn = !breathIn; }
        const tense = timer != null && timer < 20 && timer > 0;
        if (hp < 30 || tense || air < .2) { if (now >= tHeart) { const bpm = tense ? 84 + (20 - timer) * 3.2 : hp < 30 ? 96 + (30 - hp) * 1.4 : 110; emit('heart', null, null, tense ? .55 : .5 + (30 - Math.min(30, hp)) / 60); if (tense) emit('tick', null, null, .6); tHeart = Math.max(now, tHeart) + 60 / bpm; if (tHeart < now) tHeart = now + 60 / bpm; } }
        else tHeart = now + .3;
        if (me.gasp) { if (now >= tCough) { emit(R() < .6 ? 'cough' : 'gasp', null, null, .45); tCough = now + rr(2.6, 5); } } else tCough = Math.min(Math.max(tCough, now + .6), now + 1.5);
      }

      // ── 배경: 물방울, 먼 쇳소리, 식는 금속 ──
      if (!muted) {
        const quiet = ctx.ride?0:ctx.paused ? .4 : 1;
        if(now-K.S.derail.last<8.6||now-K.S.railbrake.last<.65){
          tDrip=now+1.2;tGroan=now+4;tTick=now+.94;
        }else if(ctx.ride){
          tDrip=tGroan=now+2;
          if(departing)tTick=now+.51;
          else if(now>=tTick){emit('mtick',null,null,.13,1.05,false); tTick=now+.79;}
        }
        if (now >= tDrip) { const a = R() * TAU, d = rr(3, 15); emit('adrip', L.x + Math.cos(a) * d, L.z + Math.sin(a) * d, (inCar ? .3 : .75) * quiet, rr(850, 1750), false); tDrip = now + (R() < .25 ? rr(.18, .5) : rr(1.4, 5.5)); }
        if (now >= tGroan) { const a = R() < .5 ? 0 : Math.PI; emit('groan', L.x + Math.cos(a) * rr(25, 50), L.z + rr(-3, 3), .6 * quiet, null, false); tGroan = now + rr(20, 40); }
        if (now >= tTick) { const a = R() * TAU, d = rr(2, 9); emit('mtick', L.x + Math.cos(a) * d, L.z + Math.sin(a) * d, (inCar ? 1 : .6) * quiet, null, false); tTick = now + (R() < .3 ? rr(.2, .7) : rr(2.5, 9)); }
      }

      // ── 패드 (제목, 승리. 게임 중에는 아주 작게) ──
      const mode = st === 'title' ? 'title' : won ? 'win' : st === 'play' ? 'play' : 'off';
      if (mode !== musMode) { musMode = mode; musI = 0; tMus = Math.min(tMus, now + (mode === 'play' ? 5 : .4)); }
      K.setMusic(ctx.paused ? .1 : mode === 'title' ? 1 : mode === 'win' ? 1.1 : mode === 'play' ? (story && story.talk ? .34 : .2) : 0, now);
      if (mode !== 'off' && !muted && now >= tMus) { const pr = PROG[mode], c = pr[musI++ % pr.length], len = mode === 'play' ? 8 : 6.5;
        chordP.n = c.n; chordP.len = len; chordP.bell = c.bell || 0; chordP.bright = mode === 'win' ? 1300 : mode === 'title' ? 950 : 700; chordP.a = mode === 'play' ? 3 : 2.4; chordP.r = 4;
        emit('chord', null, null, 1, chordP); tMus = now + (mode === 'play' ? rr(11, 15) : len + .4); }
    } catch (e) { warn(e); }
  }

  function nameHash(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997; return h / 997; }
  function onEvent(ev, ctx) {
    if (!K || muted || disposed || !ev) return;
    try {
      const k = ev.k, me = ctx && ctx.me, now = K.ac.currentTime; if (K.ac.state !== 'running') return;
      if (k === 'snd') { if (ev.n === 'quake') emit('quake'); else emit(ev.n, ev.x, ev.y); }
      else if (k === 'power') { const n = STONE[ev.id]; if (n && ev.e) emit(n, ev.e.x, ev.e.y); }
      else if (k === 'boom') { if (me && now - tBoom > .5) { const r = (ev.r || 1) + 2.5, d = Math.hypot(ev.x - me.x, ev.y - me.y); if (d < r && ctx.sim.los(me.x, me.y, ev.x, ev.y)) { tBoom = now; K.ring(now, clamp(1 - d / r, .15, 1)); } } }
      else if (k === 'flash') { if (me && now - tBoom > .5) { const d = Math.hypot(ev.x - me.x, ev.y - me.y); if (d < 6.5 && ctx.sim.los(me.x, me.y, ev.x, ev.y)) { tBoom = now; K.ring(now, clamp(1.15 - d / 6.5, .2, 1)); } } }
      else if (k === 'rock') emit('rock', ev.x, ev.y);
      else if (k === 'sit') {
        if(ev.id==='quake'&&(now-K.S.derail.last<8.6||now-K.S.railbrake.last<.8))return;
        emit(ev.id === 'quake' ? 'rumble' : ev.id === 'dark' ? 'powerdown' : 'alarm');
      }
      else if (k === 'swave') emit('swave');
      else if (k === 'zone') emit('zone');
      else if (k === 'over') { won = !!(ctx && ctx.sim && ctx.sim.winner === ctx.sim.me); emit(won ? 'win' : 'lose'); }
      else if (k === 'down') { if (ev.e) emit('die', ev.e.x, ev.e.y); }
      // 이야기
      else if (k === 'line') {
        const who = ev.who, text = ev.text || ''; if (!who || !text) { K.stopBlips(now); return; }
        const soft = ev.mood === 'shy' || ev.mood === 'sorrow' ? .8 : ev.mood === 'angry' || ev.mood === 'surprised' ? 1.2 : 1, up = ev.mood === 'joy' || ev.mood === 'surprised' ? 1.08 : ev.mood === 'sorrow' ? .94 : 1;
        if (who === '한겨울') K.blips(now + .02, 190 * up, 'triangle', SCALE_ME, text, .085 * soft);
        else if (who === '홍리안') K.blips(now + .02, 392 * up, 'triangle', SCALE_PAL, text, .07 * soft);
        else K.blips(now + .02, (250 + nameHash(who) * 130) * up, 'sine', SCALE_ETC, text, .06 * soft);
      }
      else if (ctx?.story && (k==='aff'||k==='step'||k==='quest'||k==='checkpoint'))return;
      else if (k === 'solve') emit('solve');
      else if (k === 'note') emit('note');
      else if (k === 'aff') emit((ev.d || 0) < 0 ? 'aff_down' : 'aff_up');
      else if (k === 'quest') emit('quest');
      else if (k === 'chapter') emit('chapter');
      else if (k === 'checkpoint') emit('checkpoint');
      else if (k === 'step') emit('step');
    } catch (e) { warn(e); }
  }

  return {
    unlock, update, onEvent, play,
    impactTime(){ return K&&K.S.derail.last>=0 ? K.ac.currentTime-K.S.derail.last : null; },
    stopScene(){
      if(!K)return;
      const now=K.ac.currentTime;
      for(const v of K.voices){
        if(!['railbrake','derail','ring'].includes(v.name))continue;
        const g=(v.vin||v.nodes[0])?.gain;
        if(g){g.cancelScheduledValues(now);g.setTargetAtTime(0,now,.012);}
        v.end=now+.08;v.dying=true;
      }
      if(K.S.derail.last>=0){
        K.duck.gain.cancelScheduledValues(now);K.duck.gain.setTargetAtTime(1,now,.022);
        K.duckLP.frequency.cancelScheduledValues(now);K.duckLP.frequency.setTargetAtTime(Math.min(K.ac.sampleRate*.45,20000),now,.022);
      }
      K.S.derail.last=K.S.railbrake.last=-9;
    },
    setMute(b) { muted = !!b; if (K) { try { K.setMute(muted, K.ac.currentTime); if (muted) K.stopBlips(K.ac.currentTime); } catch (e) { warn(e); } } },
    // 시험용: 지금 상태와 출력 크기
    debug() { if (!K) return { on: false, dead }; const an = K.analyser(); an.getFloatTimeDomainData(an.data); let pk = 0, sq = 0; for (let i = 0; i < an.data.length; i++) { const a = Math.abs(an.data[i]); if (a > pk) pk = a; sq += a * a; }
      return { on: true, state: K.ac.state, time: +K.ac.currentTime.toFixed(2), sr: K.ac.sampleRate, voices: K.voices.length, names: K.voices.map(v => v.name).join(','), loops: Object.keys(K.loops).filter(k => K.loops[k]).join(','), peak: +pk.toFixed(4), rms: +Math.sqrt(sq / an.data.length).toFixed(4), music: musMode }; },
    dispose() { disposed = true; try { for (const g of GEST) window.removeEventListener(g, gesture); } catch (e) { /* 무시 */ } if (K) { K.close(); K = null; } },
  };
}
