// 이야기 엔진과 1부 대본. 퀘스트, 대사, 선택지, 힌트, 호감도, 저장 지점. (통합 담당 소유)
// 대본은 제너레이터로 쓴다: yield 한 번 = 한 프레임 기다림.
import { G, clamp, lerp, at, store } from './const.js';
import { getAnchors } from './anchors.js';

// 1부의 과학 노트
export const STORY_NOTES = [
  { id: 'efire', t: '전기 화재에는 물을 쓰지 않는다', eq: '물 + 이온 = 도체', x: '물에 녹은 이온이 전기를 나른다. 전기가 살아 있는 불에 물을 뿌리면 물줄기를 타고 내가 감전된다. CO₂ 소화기는 전기가 통하지 않고 산소를 밀어낸다.', hint: '전기에서 난 불을 끄는 법.' },
  { id: 'float', t: '5cm면 충분하다', eq: '3kV/mm × 50mm = 150kV', x: '마른 공기는 1mm에 약 3kV를 버틴다. 계산으로는 5cm 떠 있으면 25kV가 건너오지 못한다. 현실의 전차선은 조건이 나빠 훨씬 멀리서도 방전된다. 게임에서만 통하는 방법이다.', hint: '전기가 흐르는 물 위를 건너는 법.' },
  { id: 'distill', t: '증류로 마실 물 만들기', eq: '물(액체) → 수증기 → 물(액체)', x: '끓이면 물만 기체가 되어 날아가고 흙, 소금, 기름은 남는다. 그 김을 차갑게 식히면 깨끗한 물이 된다.', hint: '흙탕물에서 물만 꺼내는 법.' },
  { id: 'ethanol', t: '끓는점이 다르면 나눌 수 있다', eq: '에탄올 78℃ < 물 100℃', x: '섞인 액체를 데우면 끓는점이 낮은 쪽이 먼저 기체가 된다. 처음 나오는 김을 식혀 받으면 에탄올이 진해진다.', hint: '술에서 불붙는 것만 꺼내는 법.' },
  { id: 'co2', t: 'CO₂는 가라앉는다', eq: 'CO₂ 44 g/mol > 공기 약 29 g/mol', x: '이산화탄소는 공기보다 무거워 낮은 곳부터 고인다. 바닥에 앉은 사람부터 숨이 찬다.', hint: '왜 앉아 있던 애들부터 숨이 찼을까.' },
  { id: 'slip', t: '얼음판에서는 마찰이 사라진다', eq: '마찰력 = 마찰 계수 × 수직항력', x: '걸을 때 발은 바닥을 뒤로 밀고, 마찰력이 나를 앞으로 민다. 얼음은 마찰 계수가 아주 작아서 밀 곳이 없다. 뛰던 사람은 관성으로 계속 미끄러진다.', hint: '뛰어오는 사람을 멈추는 법.' },
  { id: 'mgfire', t: '금속 화재는 모래로 덮는다', eq: '2Mg + CO₂ → 2MgO + C', x: '타는 마그네슘은 물과 CO₂에서도 산소를 빼앗아 계속 탄다. 물은 수소까지 만들어 더 위험하다. 마른 모래로 덮어 산소를 끊는다.', hint: '물로도 소화기로도 안 꺼지는 불.' },
  { id: 'lime', t: '소석회가 CO₂를 붙잡는다', eq: 'Ca(OH)₂ + CO₂ → CaCO₃ + H₂O', x: '수산화칼슘은 염기성이고 CO₂는 산성 기체다. 둘이 만나면 탄산칼슘(석회석)이 된다. 잠수함과 우주선의 공기 정화도 같은 원리다.', hint: '공기 중의 CO₂를 줄이는 법.' },
  { id: 'elcb', t: '누전 차단기', eq: '나간 전류 ≠ 돌아온 전류 → 차단', x: '전기가 정해진 길 밖으로 새면 나간 전류와 돌아온 전류가 달라진다. 차단기는 그 차이를 느끼고 스스로 끊는다.', hint: '올리자마자 떨어지는 차단기.' },
  { id: 'ice', t: '얼음은 전기가 잘 통하지 않는다', eq: '이온이 움직여야 전류가 흐른다', x: '물이 전기를 나르는 것은 녹아 있는 이온이 움직이기 때문이다. 얼면 이온이 갇혀 움직이지 못한다.', hint: '젖은 바닥의 전기를 끊는 법.' },
  { id: 'melt', t: '소금물은 잘 얼지 않는다', eq: '어는점 내림: 포화 소금물 약 −21℃', x: '물에 무언가 녹아 있으면 어는점이 내려간다. 영하 10도로는 진한 소금물을 얼릴 수 없다. 겨울 도로에 염화칼슘을 뿌리는 이유다.', hint: '리안의 손으로도 얼지 않는 물.' },
  { id: 'still', t: '흙에서 물을 모으는 구덩이', eq: '증발 → 응결', x: '구덩이를 비닐로 덮으면 햇볕에 데워진 흙 속의 물이 증발했다가 비닐에 닿아 다시 물방울이 된다. 가운데를 돌로 눌러 두면 한곳으로 떨어진다. 바다의 증류기와 같은 원리다.', hint: '물이 안 보이는 땅에서 물을 얻는 법.' },
  { id: 'foil', t: '가늘수록 뜨거워진다', eq: '열 = 전류² × 저항 × 시간', x: '은박지를 가운데만 가늘게 자르면 그곳의 저항이 커진다. 전류가 흐르면 가는 곳이 달아올라 불이 붙는다. 손을 데기 쉬우니 현실에서는 따라 하지 말자.', hint: '건전지와 껌 종이로 불을 피우는 법.' },
  { id: 'can', t: '부푼 통조림은 먹지 않는다', eq: '세균의 발효 → 기체 발생', x: '통조림이 부풀었다면 안에서 세균이 자라며 기체를 만든 것이다. 보툴리누스균의 독소는 아주 적은 양으로도 위험하다. 살짝 찌그러지기만 한 것과는 다르다.', hint: '먹어도 되는 통조림을 고르는 법.' },
  { id: 'lever', t: '지렛대', eq: '토크 = 힘 × 받침점까지의 거리', x: '받침점에서 멀리 밀수록 같은 힘으로 더 크게 돌릴 수 있다. 2m 파이프 끝을 밀면 손으로 밀 때의 몇 배가 된다.', hint: '녹슨 해치를 여는 법.' },
];

export function createStory(env) {
  const { engine, api, view, safe, mods, auto } = env; let startAt = null;   // mods() → { ui, chars, world, fx, audio, ending }
  let sim, me, pal, A, co = null, nextHit = false, cpFn = null, cpPos = null, cpAff = 30, respawnT = 0, barkT = 0, time = 0, pulseT = 0, pulseN = 0, zoneT = 0, lampLight = null;
  const S = {};                                   // 이야기 상태(깃발)
  const hots = new Map(), gates = [];
  const hud = { chapter: '1부. 터널', quest: null, steps: [], aff: 30, air: null, timer: null, saved: 0, total: 28, talk: false, palReady: false, palCd: 0, hintN: 0, hintMax: 3, hot: null, bag: [] };
  const found = new Set(store.get('snotes', []));
  const ui = () => mods().ui, U = (f, ...a) => safe(mods().ui, f, ...a), snd = n => safe(mods().audio, 'play', n);
  const ev = o => { sim.ev.push(o); };
  const who = n => n === '한겨울' ? me : n === '홍리안' ? pal : sim.ents.find(e => e.name === n) || null;
  const dist = (a, x, y) => Math.hypot(a.x - x, a.y - y);
  const npc = (e, o) => { e.ai.s = { mode: 'stay', ...o }; e.ai.path = null; e.ai.t = 0; };
  const place = (e, x, y, dir) => { e.x = x; e.y = y; e.vx = e.vy = e.kx = e.ky = 0; if (dir != null) { e.dir = dir; e.c.ax = x + Math.cos(dir); e.c.ay = y + Math.sin(dir); } };
  const has = k => hud.bag.some(b => b.id === k), take = (id, name, sym) => { if (!has(id)) { hud.bag.push({ id, name, sym }); U('toast', name, '챙겼다.', 2.6); snd('pick'); } }, drop = id => { hud.bag = hud.bag.filter(b => b.id !== id); };

  // ── 대본 도구 (제너레이터) ──
  function* wait(t) { let k = 0; while (k < t) { k += S.dt; yield; } }
  function* until(f) { while (!f()) yield; }
  function* say(name, text, o = {}) {
    const e = who(name); hud.talk = true; S.lock = !o.free; S.focus = o.look === false ? null : (e && e !== me ? e : S.focus);
    if (e) { if (o.mood !== undefined) e.mood = o.mood; e.talk = Math.min(6, 0.6 + text.length * 0.055); if (e !== me) e.lookId = 0; }
    U('line', name || null, text, { mood: o.mood || null, wait: true }); ev({ k: 'line', who: name || null, text, mood: o.mood || null });
    nextHit = false; let k = 0; const need = auto ? 0.12 : 0.25, autoT = auto ? 0.2 : (o.auto || 0);
    for (; ;) {
      k += S.dt; yield;
      const done = !ui() || ui().lineDone !== false;
      if (nextHit && k > need) { nextHit = false; if (!done) { U('skipLine'); continue; } break; }
      if (autoT && k > autoT) break;
    }
    if (e) e.talk = 0;
  }
  function endTalk() { U('line', null); hud.talk = false; S.lock = false; S.focus = null; for (const e of sim.ents) if (e.lookId === 0 && e.id > 1) e.lookId = -1; }
  // 걸으면서 듣는 한마디 (조작을 막지 않는다)
  function bark(name, text, secs = 3.2, mood) { if (hud.talk) return; const e = who(name); if (e) { if (mood !== undefined) e.mood = mood; e.talk = 1.5; } U('line', name || null, text, { mood: mood || null, wait: false }); ev({ k: 'line', who: name || null, text, mood: mood || null }); barkT = secs; }
  function* choose(prompt, options, o = {}) {
    let got = -1; S.lock = true; hud.talk = true; S.choice = { n: options.length, pick: i => { got = i; } };
    U('choice', prompt, options, i => { got = i; }, { who: o.who || null, kind: o.kind || 'talk' });
    let k = 0; while (got < 0) { k += S.dt; if (auto && k > 0.25) got = o.ok ?? 0; yield; }
    S.choice = null; U('closeChoice'); return got;
  }
  const aff = (d, reason) => { hud.aff = clamp(hud.aff + d, 0, 100); U('affection', hud.aff, d, reason || ''); ev({ k: 'aff', d, v: hud.aff }); };
  const note = id => { if (found.has(id)) return; found.add(id); S.fresh.push(id); store.set('snotes', [...found]); const n = STORY_NOTES.find(q => q.id === id); U('toast', '과학 노트에 적었다.', n.t, 5); ev({ k: 'note2', id }); snd('note'); };
  function quest(id, title, text, steps, hints) { S.q = { id, hints, n: 0 }; hud.quest = { title, text }; hud.steps = steps.map(t => ({ text: t, done: false })); hud.hintN = 0; hud.hintMax = hints.length; ev({ k: 'quest', id, title }); }
  const step = i => { if (hud.steps[i] && !hud.steps[i].done) { hud.steps[i].done = true; ev({ k: 'step' }); snd('ok'); } };
  const solve = id => { ev({ k: 'solve', id }); me.hp = Math.min(100, me.hp + 50); pal.hp = 100; hud.steps.forEach(s => { s.done = true; }); };
  const hintsFor = h => { if (S.q) { S.q.hints = h; S.q.n = 0; hud.hintN = 0; hud.hintMax = h.length; } };
  // 상호작용 지점
  function hot(key, label, fn, o = {}) { const a = A[key] || o.at; hots.set(key, { key, x: a.x, y: a.z, h: (a.h || 0) + (o.dh || 0), label, fn, on: true, r: o.r || 2.1, ent: o.ent || null }); }
  const unhot = k => hots.delete(k);
  const goal = (x, y, act) => { S.goal = x == null ? null : { x, y, act: act || null }; };
  const TITLES = { q1: '문 앞의 불', q2: '25,000V', q3: '마실 물', q4: '작은 불', gang: '한 사람 몫', q5: '가라앉는 공기', q7: '환기구' };
  const cp = (fn, pos) => { cpFn = fn; cpPos = pos; cpAff = hud.aff; ev({ k: 'checkpoint' }); if (!auto) store.set('cp', { name: fn.name, title: TITLES[fn.name] || '', aff: hud.aff, time, hints: S.hintsUsed, inv: me.inv }); };
  const run = g => { co = g; };

  // ── 전기가 흐르는 물웅덩이 ──
  const band = { n: [], s: [] };
  function setupBand() {
    const cf = sim.cars[3], x0 = cf.x0 + 3, x1 = cf.x0 + 7; band.x0 = x0; band.x1 = x1; band.n = []; band.s = [];
    for (let x = x0; x <= x1; x++) { for (let y = 8; y <= 12; y++) band.n.push(at(x, y)); for (const y of [20, 21, 22, 23, 24, 27]) band.s.push(at(x, y)); }
    for (const i of band.n.concat(band.s)) if (!G.SOLID[sim.t[i]]) sim.wet[i] = 9999;
    sim.wire = { x: A.wire.x, y: A.wire.z, on: true };
  }
  function hazards() {   // 위험 칸 표시 (반 아이들이 피해 다닌다)
    sim.haz.fill(0); const live = S.power && !S.frozen;
    if (live) { for (const i of band.n.concat(band.s)) sim.haz[i] = 1; for (let x = band.x0 - 8; x <= band.x1 + 8; x++) { sim.haz[at(x, 9)] = 1; sim.haz[at(x, 11)] = 1; sim.haz[at(x, 25)] = 1; sim.haz[at(x, 26)] = 1; } }
    if (S.ring) for (const i of S.ring) sim.haz[i] = 1;
    if (sim.wire) sim.wire.on = !!S.power;
  }
  function pulse(dt) {
    if ((pulseT -= dt) > 0) return; pulseT = 0.42; pulseN++; const n0 = sim.ev.length, quiet = pulseN % 3 !== 0;
    if (S.power && sim.wire) { sim.conduct(sim.wire.x, sim.wire.y, 9, 24, null); if (!S.frozen) { sim.conduct(sim.wire.x, 22.5, 8, 24, null); sim.conduct(sim.wire.x, 25.5, 7, 24, null); } }
    if (S.ring && S.power) sim.conduct(S.ringSrc.x, S.ringSrc.y, 6, 26, null);
    if (quiet) sim.ev.length = n0;     // 소리와 효과음 글자는 세 번에 한 번만
  }
  // 불: 이야기가 켜 둔 동안 계속 탄다
  function keepFire(list, mg) { for (const i of list) { sim.fire[i] = Math.max(sim.fire[i], 2.5); if (mg) sim.mg[i] = 1; sim.fSrc[i] = -1; } }
  const fireOff = list => { for (const i of list) { sim.fire[i] = 0; sim.mg[i] = 0; } };

  // ── 1부 대본 ──
  function* intro() {
    S.lock = true; U('fade', 1, 0); U('chapter', '1부. 터널', '수학여행 이틀째, 03시 12분', 3.6); ev({ k: 'chapter', n: 1, title: '1부. 터널' }); yield* wait(auto ? 0.3 : 3.2);
    yield* say(null, '돌아오는 밤 기차. 내 옆자리는 하필 홍리안이다.', { look: false });
    yield* say(null, '반에서 아무도 못 건드리는 애. 그리고 나는, 아무도 안 건드리는 애.', { look: false });
    yield* say('홍리안', '야. 이어폰 한쪽 줘 봐.', { look: false });
    yield* say('홍리안', '…뭐야, 과학 팟캐스트? 진짜 찐따네.', { mood: 'joy', look: false });
    yield* say('한겨울', '…싫으면 돌려줘.', { look: false });
    yield* say('홍리안', '누가 싫대.', { look: false });
    yield* say(null, '그때 바닥이 먼저 떨었다. 잘게, 빠르게. P파다, 라고 생각한 순간.', { look: false });
    U('line', null); ev({ k: 'snd', n: 'quake', x: me.x, y: me.y }); ev({ k: 'swave' }); yield* wait(auto ? 0.2 : 2.2);
    U('fade', 0, 2.5); pal.mood = 'fear';
    yield* say('홍리안', '…야. 한겨울. 살아 있냐.', { mood: 'fear' });
    yield* say('한겨울', '어… 응. 너는?');
    yield* say('홍리안', '멀쩡해. 근데 저기 봐. 문.', { mood: 'surprised' });
    endTalk(); pal.mood = null; run(q1());
  }

  function* q1() {   // 문 앞의 전기 불
    cp(q1, { me: [A.kid0.x, A.kid0.z, 0], pal: [A.kid0.x + 1.65, A.kid0.z + .3] });
    const c3 = sim.cars[2], fires = [at(c3.x0 + 9, c3.y0), at(c3.x0 + 10, c3.y0), at(c3.x0 + 9, c3.y0 + 1), at(c3.x0 + 10, c3.y0 + 1)];
    S.fire1 = fires; S.power = true; npc(pal, { mode: 'follow', who: 0, keep: 2 });
    if (sim.has(me, 'water') < 0 && sim.has(me, 'ext') < 0) sim.give(me, 'water', 1);
    quest('q1', '문 앞의 불', '하나 남은 출입문 옆 제어함에서 불이 났다. 물통은 손에 있다.', ['불을 끌 방법을 찾는다', '불을 끈다', '객차 밖으로 나간다'], [
      '불이 어디서 났는지 봐. 전기 제어함이야. 아직 전기가 살아 있어.', '물에는 이온이 녹아 있어서 전기가 통해. 전기 불에 물을 부으면 내가 감전돼.', '객차 뒤쪽 벽에 빨간 CO₂ 소화기가 있어. 가져와서 불 앞에서 쓰면 돼. (물건 칸 숫자 키)']);
    const out = () => { if (!S.fire1) return; fireOff(S.fire1); S.fire1 = null; step(0); step(1); unhot('panel3'); note('efire'); };
    hot('ext3', 'CO₂ 소화기 챙기기', () => { sim.give(me, 'ext', 3); U('toast', 'CO₂ 소화기', '불을 끄고 앞을 밀어낸다. 전기가 통하지 않는다.', 3.5); snd('pick'); unhot('ext3'); step(0); });
    hot('panel3', '불 끄기', () => { const k = sim.has(me, 'ext'); if (k >= 0) { me.c.ax = A.panel3.x; me.c.ay = A.panel3.z; sim.use(me, k); out(); } else run(q1water(true)); }, { r: 2.6 });
    goal(A.ext3.x, A.ext3.z - .9, 'interact');
    let warned = false;
    while (S.fire1) {
      if (hots.has('ext3') === false && S.goal && S.goal.act === 'interact' && dist(me, A.ext3.x, A.ext3.z) < 3) goal(A.panel3.x - .5, A.panel3.z + 1.6, 'interact');
      if (S.used === 'ext' && dist(me, A.panel3.x, A.panel3.z) < 4.2) out();
      else if (S.used === 'water' && dist(me, A.panel3.x, A.panel3.z) < 6 && !warned) { warned = true; S.used = null; yield* q1water(false); }
      S.used = null; yield;
    }
    yield* say('홍리안', '…오. 제법인데.', { mood: 'surprised' }); aff(4, '불을 껐다');
    yield* say('한겨울', '전기 불에는 물을 쓰면 안 돼. 물이 전기를 나르거든.');
    yield* say('홍리안', '아 됐고. 나가자.', { mood: null });
    endTalk(); goal(c3.x0 + 9.9, c3.y0 - 1.2);
    yield* until(() => me.y < c3.y0 - .35); step(2); solve('q1'); run(stones());
  }
  function* q1water(asked) {   // 전기 불에 물을 쓰려 했다
    ev({ k: 'zap', x: me.x, y: me.y }); ev({ k: 'snd', n: 'zap', x: me.x, y: me.y }); sim.hurt(me, 14, null, 'shock'); pal.mood = 'angry';
    yield* say('홍리안', asked ? '맨손으로 뭘 어쩌게? 물 부으려고? 전기 불이잖아!' : '미쳤어?! 전기 불에 물을 왜 뿌려!', { mood: 'angry' });
    yield* say('한겨울', '…찌릿했어. 물줄기를 타고 올라왔어.');
    aff(-2, '무모했다'); endTalk(); pal.mood = null; if (S.q && S.q.n < 2) hint();
    if (asked) run(q1resume());
  }
  function* q1resume() { while (S.fire1) { if (S.used === 'ext' && dist(me, A.panel3.x, A.panel3.z) < 4.2) { fireOff(S.fire1); S.fire1 = null; step(0); step(1); unhot('panel3'); note('efire'); } S.used = null; yield; } run(q1after()); }
  function* q1after() { const c3 = sim.cars[2]; yield* say('홍리안', '…오. 제법인데.', { mood: 'surprised' }); aff(4, '불을 껐다'); endTalk(); goal(c3.x0 + 9.9, c3.y0 - 1.2); yield* until(() => me.y < c3.y0 - .35); step(2); solve('q1'); run(stones()); }

  function* stones() {   // 돌이 떨어진다
    const c3 = sim.cars[2]; S.lock = true; ev({ k: 'snd', n: 'quake', x: me.x, y: me.y }); ev({ k: 'sit', id: 'quake', cx: me.x }); yield* wait(auto ? 0.2 : 1.4);
    ev({ k: 'rock', x: me.x + 1.2, y: me.y - 1 }); sim.dropStone(c3.x0 + 8.5, c3.y0 - 2.4, 'float');
    yield* say(null, '천장에서 뭔가 떨어졌다. 돌이다. 그런데, 빛난다.', { look: false });
    pal.stone = 'cold'; pal.scd = 0; ev({ k: 'power', e: pal, id: 'cold' });
    yield* say('홍리안', '뭐야 이거… 앗, 차가워!', { mood: 'surprised' });
    yield* say('홍리안', '손이 얼음장이 됐어. 너도 주워 봐, 저 분홍색.', { mood: null });
    endTalk(); goal(c3.x0 + 8.5, c3.y0 - 2.4);
    yield* until(() => me.stone === 'float');
    yield* say(null, '발밑이 허전하다. 내려다보니, 떠 있다. 5cm쯤.', { look: false });
    yield* say('홍리안', '…그게 다야?', { mood: 'joy' });
    yield* say('한겨울', '그게 다인 것 같아.');
    yield* say('홍리안', '나는 손 시린 게 다고. 완전 쓸데없네, 둘 다.', { mood: null });
    endTalk(); run(q2());
  }

  function* q2() {   // 25,000V
    const c3 = sim.cars[2]; cp(q2, { me: [c3.x0 + 9.5, c3.y0 - 1.6, 0], pal: [c3.x0 + 8.3, c3.y0 - 1.5] });
    me.stone = 'float'; pal.stone = 'cold'; S.power = true; S.frozen = false; npc(pal, { mode: 'follow', who: 0, keep: 2 });
    quest('q2', '25,000V', '끊어진 전차선이 젖은 바닥에 닿아 있다. 전기를 끊는 차단기는 건너편 배전실에 있다.', ['젖은 바닥을 건넌다', '배전실에서 주 차단기를 내린다'], [
      '물이 고인 데만 번쩍거려. 마른 데는 멀쩡해. 레일도 쇠라서 전기가 타고 와.', '공기는 전기가 잘 안 통해. 1mm에 3,000V쯤 버텨. 바닥에 안 닿으면 되는 거 아냐?', '돌이 있으면 스페이스. 5cm 떠 있는 4초 동안 물 위를 지나가. 레일은 밟지 마.']);
    goal(band.x0 - 1.5, 12.5, 'float'); let told = false, shock = 0;
    yield* say('홍리안', '저기 봐. 전선 떨어진 데. 바닥이 번쩍번쩍해.', { mood: 'fear', free: true, auto: 3 }); endTalk(); pal.mood = null;
    while (me.x < band.x1 + 1.6) {
      if (me.hitT > 0.2 && sim.charge[at(me.x, me.y)] > 0 && !told && ++shock > 0) { told = true; bark('홍리안', '물 밟지 마! 레일도!', 3, 'angry'); }
      if (S.goal && S.goal.act === 'float' && me.x > band.x0 - 2.2) goal(band.x1 + 2.5, 10.5, 'float');
      yield;
    }
    step(0); note('float'); bark('홍리안', '…뭐야, 진짜 건넜어?', 3, 'surprised'); goal(A.breaker.x, A.breaker.z + .9, 'interact');
    let off = false; hot('breaker', '주 차단기 내리기', () => { off = true; });
    yield* until(() => off); unhot('breaker'); S.power = false; snd('breaker'); safe(mods().world, 'setBreaker', false); step(1);
    yield* say(null, '철컥. 터널이 한꺼번에 어두워지고 비상등만 남았다. 바닥의 불꽃도 사라졌다.', { look: false }); endTalk();
    npc(pal, { mode: 'follow', who: 0, keep: 2 }); goal(null); gather([5, 6, 7, 8, 9, 10]);
    yield* until(() => dist(pal, me.x, me.y) < 3.2 || (auto && (S.k = (S.k || 0) + S.dt) > 6)); if (auto) place(pal, me.x + 1, me.y + .6);
    yield* say('홍리안', '5cm.', { mood: null });
    yield* say('홍리안', '…쓸모 있네. 인정.', { mood: 'joy' }); aff(6, '먼저 건너가 길을 열었다');
    yield* say('한겨울', '공기 5cm는 15만 볼트를 버텨. 계산으로는.');
    yield* say('홍리안', '계산으로는? …방금 목숨을 계산에 건 거야?', { mood: 'surprised' });
    yield* say('홍리안', '카페칸에 애들 있어. 가 보자.', { mood: null });
    endTalk(); solve('q2'); run(q3());
  }

  function* q3() {   // 마실 물 (증류)
    cp(q3, { me: [A.breaker.x, 8.6, 1.57], pal: [A.breaker.x + 1.2, 8.8] }); S.power = false; npc(pal, { mode: 'follow', who: 0, keep: 2 });
    const cf = sim.cars[3], eun = sim.ents[3];
    quest('q3', '마실 물', '카페칸에 반 아이들이 모여 있다.', ['카페칸으로 간다'], ['카페칸은 열차 가운데, 창이 큰 칸이야. 동쪽 문이 열려 있어.']);
    goal(cf.x0 + 9.5, cf.y0 + 3.5); yield* until(() => sim.inCar(me.x, me.y) && me.x > cf.x0 && me.x < cf.x1 + 1);
    eun.lookId = 0;
    yield* say('고은채', '한겨울? 홍리안이랑 같이 다녀? …아무튼, 물 없어?', { mood: 'surprised' });
    yield* say('고은채', '민서가 계속 토해. 생수는 탈선할 때 다 깨졌어.', { mood: 'sorrow' });
    yield* say('홍리안', '수로에 물 많던데.', { mood: null });
    yield* say('고은채', '그거 흙탕물이야. 기름도 떠 있고. 마시면 더 탈 나.', { mood: null });
    yield* say('한겨울', '…꺼낼 수 있어. 물만.');
    endTalk();
    quest('q3', '마실 물', '수로 물은 흙과 기름이 섞여 있다. 거기서 물만 꺼내야 한다.', ['수로에서 물을 뜬다', '카페칸 주전자로 끓인다', '김을 식혀 물방울을 모은다'], [
      '수로 물을 그대로는 못 마셔. 일단 떠 와. 수로는 기둥 너머 남쪽이야.', '끓이면 물만 김이 돼서 날아가. 흙이랑 기름은 주전자에 남고.', '김을 호스로 빼서 차갑게 식히면 깨끗한 물이 돼. 차가운 거라면 옆에 있잖아. 주전자 앞에서 R.']);
    let got = false; hot('scoop', '물 뜨기', () => { got = true; }); goal(A.scoop.x, A.scoop.z - .9, 'interact');
    yield* until(() => got); unhot('scoop'); take('jug', '흙탕물 한 통', '물'); step(0); ev({ k: 'snd', n: 'splash', x: me.x, y: me.y });
    bark('홍리안', '으, 냄새. 이걸 마신다고?', 3, null);
    yield* boil('jug', '이 물을 어떻게 마실 물로 만들까?', ['끓였다가 그대로 식힌다', '끓인 김을 모아서 식힌다', '천으로 거른다'], 1, ['끓이면 세균은 죽는데, 흙이랑 기름은 그대로 남잖아.', null, '천으로는 큰 알갱이만 걸러져. 녹아 있는 건 그대로야.'], '고은채');
    step(1); hintsFor(['김이 호스 끝에서 그냥 새어 나가고 있어. 다시 물로 바꿔야 해.', '기체는 차가워지면 액체가 돼. 호스를 차갑게 만들 방법이 있을까?', '주전자 앞에서 R. 리안의 영하 10도 손이 냉각기야.']);
    yield* say(null, '물이 끓는다. 호스 끝에서 하얀 김이 그대로 흩어진다.', { look: false }); endTalk();
    goal(A.kettle.x, A.kettle.z + 1.2, 'pal'); S.palAsk = null; yield* until(() => S.palAsk && dist(me, A.kettle.x, A.kettle.z) < 4.5); S.palAsk = null;
    yield* cool();
    yield* say('홍리안', '…이걸 잡고 있으라고? 내 손으로?', { mood: 'surprised' });
    yield* say('한겨울', '영하 10도잖아. 냉각기로 딱이야.');
    yield* say('홍리안', '사람을 냉각기 취급하네.', { mood: 'angry' });
    endTalk(); for (let i = 0; i < 4; i++) { snd('drip'); yield* wait(auto ? 0.05 : 0.8); }
    U('toast', '똑, 똑.', '컵에 맑은 물이 고인다.', 3); sim.give(me, 'water', 3); drop('jug'); step(2); note('distill');
    yield* say('홍리안', '…손 시려.', { mood: 'sorrow' });
    const k = yield* choose('리안의 손끝이 하얗다.', ['목도리를 풀어 손을 감싸 준다', '조금만 참아. 거의 다 됐어', '…손 잡아 줄까?'], { ok: 0 });
    if (k === 0) { yield* say('홍리안', '…뭐야. 따뜻하네.', { mood: 'shy' }); yield* say('홍리안', '빨간색. 너 이거 맨날 하고 다니더라.', { mood: 'shy' }); aff(8, '목도리를 내줬다'); S.scarf = true; }
    else if (k === 1) { yield* say('홍리안', '하. 말은 쉽지.', { mood: 'angry' }); aff(1, ''); }
    else { yield* say('홍리안', '미, 미쳤냐?! …나중에.', { mood: 'shy' }); aff(5, '용기를 냈다'); }
    pal.pose = null; pal.mood = null;
    yield* say('고은채', '진짜 맑아… 살았다. 민서야, 이거 마셔.', { mood: 'joy' });
    endTalk(); solve('q3'); run(q4());
  }
  // 주전자 앞 선택 (증류 두 번에 같이 쓴다)
  function* boil(need, prompt, opts, ok, wrong, wrongWho) {
    let used = false; hot('kettle', '주전자 쓰기', () => { used = true; }); goal(A.kettle.x, A.kettle.z + 1.1, 'interact');
    for (; ;) {
      yield* until(() => used); used = false; if (!has(need)) { bark(null, '넣을 것이 없다.', 2); continue; }
      const i = yield* choose(prompt, opts, { kind: 'science', ok });
      if (i === ok) break; yield* say(wrongWho, wrong[i], { mood: null }); endTalk(); hint();
    }
    unhot('kettle'); endTalk(); snd('boil');
  }
  function* cool() { const k = A.kettle; npc(pal, { mode: 'goto', x: k.x + 1.1, y: k.z + 1.1, keep: .5 }); let t = 0; while (dist(pal, k.x + 1.1, k.z + 1.1) > 1.2 && (t += S.dt) < 5) yield; if (dist(pal, k.x, k.z) > 3.5) place(pal, k.x + 1.1, k.z + 1.1); pal.ai.s = { mode: 'stay', aim: { x: k.x, y: k.z } }; pal.pose = 'cold'; ev({ k: 'power', e: pal, id: 'cold' }); snd('freeze'); }

  function* q4() {   // 알코올 램프
    cp(q4, { me: [A.kettle.x, A.kettle.z + 1.4, -1.57], pal: [A.kettle.x + 1.2, A.kettle.z + 1.3] }); S.power = false; npc(pal, { mode: 'follow', who: 0, keep: 1.6 });
    yield* say('고은채', '휴대폰 배터리가 12%야. 손전등 꺼지면 애들 패닉 와.', { mood: 'fear' });
    yield* say('홍리안', '버너는? 저걸로 불 켜 두면 되잖아.', { mood: null });
    yield* say('고은채', '가스가 거의 없어. 한 번 더 끓이면 끝이야.', { mood: null });
    endTalk();
    quest('q4', '작은 불', '오래 가는 불빛이 필요하다. 버너는 한 번 더 쓸 수 있다.', ['선반에서 불이 붙을 만한 것을 찾는다', '불붙는 성분만 골라 받는다', '램프를 만든다'], [
      '술에는 에탄올이 들어 있어. 요리에 쓰는 맛술도 술이야. 카운터 선반을 봐.', '에탄올은 78℃, 물은 100℃에서 끓어. 먼저 끓는 쪽이 먼저 김이 돼.', '맛술을 약하게 데워서 처음 나오는 김만 식혀 받아. 그게 진한 에탄올이야.']);
    let got = false; hot('shelf', '선반 살펴보기', () => { got = true; }); goal(A.shelf.x, A.shelf.z + 1.2, 'interact');
    yield* until(() => got); unhot('shelf'); take('wine', '맛술 한 병', '술'); step(0);
    bark('홍리안', '맛술? 그걸로 뭘 해.', 3, null);
    yield* boil('wine', '맛술을 데운다. 언제 나오는 김을 받아야 할까?', ['팔팔 끓을 때 나오는 김', '끓기 전, 78℃쯤에서 처음 나오는 김', '다 졸아든 뒤 남은 것'], 1, ['그건 물이 많이 섞여 나와. 불이 안 붙어.', null, '남은 건 설탕물이야. 에탄올은 먼저 날아갔어.'], '고은채');
    yield* cool();
    yield* say('홍리안', '또 나야? …줘 봐.', { mood: null });
    endTalk(); for (let i = 0; i < 3; i++) { snd('drip'); yield* wait(auto ? 0.05 : 0.7); }
    drop('wine'); step(1); note('ethanol'); pal.pose = null;
    yield* say(null, '빈 병에 받은 에탄올을 붓고, 물티슈를 꼬아 심지를 만들었다.', { look: false });
    yield* say('한겨울', '이제 불씨만 있으면 되는데…');
    yield* say('홍리안', '야, 허준영. 라이터 내놔.', { mood: null });
    yield* say('허준영', '어? 나, 나 그런 거 없는데?', { mood: 'surprised' });
    yield* say('홍리안', '체육관 뒤에서 맨날 피우는 거 모르는 사람 있냐. 내놔.', { mood: 'angry' });
    yield* say('허준영', '…선생님한테 말하지 마라.', { mood: 'sorrow' });
    sim.give(me, 'light', 1); U('toast', '라이터', '작은 불꽃. 알코올이나 가스에 불을 붙인다.', 3.5); snd('pick'); ev({ k: 'lighter', e: me });
    S.lamp = true; lamp(true); step(2); snd('ok'); for (const e of sim.ents) if (e.id > 1 && dist(e, A.kettle.x, A.kettle.z) < 8) e.mood = 'joy';
    yield* say(null, '파란 불꽃이 올라왔다. 카페칸이 조금 따뜻해졌다.', { look: false });
    yield* say('홍리안', '…너 이런 건 어디서 배웠냐.', { mood: null });
    yield* say('한겨울', '팟캐스트.');
    yield* say('홍리안', '하, 진짜 찐따. …근데 좀 멋있네.', { mood: 'joy' }); aff(4, '불을 만들었다');
    endTalk(); pal.mood = null; solve('q4'); run(gang());
  }
  function lamp(on) { if (on && !lampLight) lampLight = engine.lights.add({ x: A.kettle.x - 1, y: engine.M * 1.25, z: A.kettle.z, color: 0x9fc4ff, intensity: 16, distance: 11, kind: 'fx' }); if (lampLight) lampLight.on = on; }

  function* gang() {   // 패거리: 한 사람 몫의 공기
    cp(gang, { me: [A.kettle.x, A.kettle.z + 1.4, 0], pal: [A.kettle.x + 1.2, A.kettle.z + 1.3] }); S.power = false; S.frozen = false; lamp(true); npc(pal, { mode: 'follow', who: 0, keep: 2 });
    const siu = sim.ents[4], cf = sim.cars[3], c5 = sim.cars[4], foes = [22, 26, 28].map(i => sim.ents[i]), boss = foes[0];
    place(siu, cf.x1 - 1.5, cf.y0 + 3.5, Math.PI); siu.lookId = 0; siu.mood = 'fear'; siu.pose = null;
    yield* say('전시우', '큰일났어. 8호차 쪽 애들이 숨이 차대. 바닥에 앉아 있던 애들부터!', { mood: 'fear' });
    yield* say('한겨울', 'CO₂야. 공기보다 무거워서 낮은 데부터 차올라.'); note('co2');
    yield* say('전시우', '환기구 옆 5호차가 그나마 나은데… 권도윤네가 막고 있어. 아무도 못 들어오게.', { mood: 'sorrow' });
    yield* say('홍리안', '…권도윤.', { mood: 'angry' });
    endTalk(); pal.mood = null; S.co2 = true; ev({ k: 'zone', stage: 0 });
    foes.forEach((f, i) => { f.down = false; f.stun = 0; f.hp = 60; f.foe = 0; f.pose = null; f.mood = 'angry'; f.saved = false; place(f, c5.x0 + 6 + i * 1.2, 20.9 + (i % 2) * 1.1, Math.PI); npc(f, { mode: 'stay' }); f.lookId = 0; });
    quest('gang', '한 사람 몫', '권도윤 패거리가 환기구 옆 5호차를 막고 있다.', ['학교 물건을 챙긴다 (바닥에 떨어진 것)', '5호차로 간다'], [
      '맨손으로 가면 밀려. 애들 짐에서 쏟아진 거라도 챙겨. 농구공, 하키채, 음료수병.', '숫자 키로 던져. 농구공은 멀리 밀어내고, 하키채는 앞을 쓸어내.', '제일 좋은 건 이거야. 음료수병을 깨서 바닥을 적시고, R로 얼려. 다 미끄러질걸?']);
    goal(c5.x0 + 1, 21.8); yield* until(() => { if (['bball', 'stick', 'bottle', 'base', 'ruler', 'comp', 'pen'].some(k => sim.has(me, k) >= 0)) step(0); return dist(me, boss.x, boss.y) < 5.5; }); step(1);
    boss.name = '권도윤'; S.focus = boss;
    yield* say('권도윤', '거기까지. 여긴 자리 찼어.', { mood: 'angry' });
    yield* say('권도윤', '홍리안? 너 왜 찐따랑 붙어 다녀. 이쪽으로 와. 네 자리는 있어.', { mood: null });
    yield* say('홍리안', '…얘가 네 찐따냐?', { mood: 'angry' });
    yield* say('권도윤', '공기는 한 사람 몫이래. 계산해 봤잖아, 다들. 약한 놈부터 빠지는 거지.', { mood: 'angry' });
    const i = yield* choose('뭐라고 할까?', ['"계산이 틀렸어. CO₂는 붙잡을 수 있어."', '"비켜. 뒤에 숨 못 쉬는 애들 있어."', '(리안의 앞을 막아선다)'], { who: '한겨울', ok: 0 });
    if (i === 0) { yield* say('권도윤', '찐따가 또 과학 얘기하네. 밀어내.', { mood: 'angry' }); aff(2, '물러서지 않았다'); }
    else if (i === 1) { yield* say('권도윤', '그건 걔들 사정이고.', { mood: 'angry' }); aff(3, '애들부터 챙겼다'); }
    else { yield* say('홍리안', '야, 너 지금… 나 막아 주는 거야?', { mood: 'shy' }); yield* say('권도윤', '하, 가지가지 한다. 밀어내.', { mood: 'angry' }); aff(5, '앞을 막아섰다'); }
    endTalk(); pal.mood = 'angry'; hud.steps = [{ text: '학교 물건으로 패거리를 물러나게 한다 (0/3)', done: false }]; foes.forEach(f => { f.foe = 1; f.hp = 60; }); goal(boss.x, boss.y, 'fight');
    bark('홍리안', '던져! 뭐든 던져! 병 깨면 내가 얼릴게!', 3.5, 'angry'); let tip = 0; S.palAsk = null; S.gang = true;
    while (foes.some(f => f.foe)) {
      const k = foes.filter(f => !f.foe).length; hud.steps[0].text = `학교 물건으로 패거리를 물러나게 한다 (${k}/3)`;
      if (S.palAsk) { S.palAsk = null; if (pal.scd <= 0) { let wx = 0, wy = 0, c = 0; for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const X = me.x + x | 0, Y = me.y + y | 0; if (X < 1 || Y < 8 || X > G.W - 2 || Y > 23) continue; const j = Y * G.W + X; if (sim.isWet(j) && sim.salt[j] <= 0) { wx += X + .5; wy += Y + .5; c++; } } if (c) { wx /= c; wy /= c; pal.pose = 'cold'; S.poseT = 1; pal.ai.s.aim = { x: wx, y: wy }; for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const X = me.x + x | 0, Y = me.y + y | 0; if (X < 1 || Y < 8 || X > G.W - 2 || Y > 23) continue; const j = Y * G.W + X; if (sim.isWet(j) && sim.salt[j] <= 0) sim.ice[j] = 9; } ev({ k: 'power', e: pal, id: 'cold' }); snd('freeze'); pal.scd = 5; pal.act = .3; note('slip'); bark('홍리안', '얼어라!', 2, 'angry'); } else bark('홍리안', '젖은 데가 없잖아! 병부터 깨!', 2.4, 'angry'); } }
      if (S.poseT > 0 && (S.poseT -= S.dt) <= 0) { pal.pose = null; pal.ai.s.aim = null; }
      if ((tip += S.dt) > 14) { tip = 0; if (S.q.n < 3) hint(); }
      if (auto && !['bball', 'stick', 'bottle', 'base', 'ruler', 'comp', 'pen'].some(q => sim.has(me, q) >= 0)) sim.give(me, 'bball', 1);
      yield;
    }
    hud.steps[0].text = '학교 물건으로 패거리를 물러나게 한다 (3/3)'; step(0); S.gang = false; pal.pose = null; pal.ai.s.aim = null; pal.mood = null; yield* wait(auto ? .1 : 1); S.focus = boss;
    yield* say('권도윤', '…아, 진짜. 농구공을 누가 사람한테 던지냐.', { mood: 'sorrow' });
    yield* say('한겨울', '일어나. 5호차 문은 열어 두고. 너희 자리도 있어.');
    yield* say('권도윤', '…뭐?', { mood: 'surprised' });
    yield* say('한겨울', '한 사람 몫이라는 계산, 내가 틀리게 만들 거야.');
    yield* say('홍리안', '…너 방금 좀 멋있었어. 취소하기 전에 빨리 가.', { mood: 'shy' }); aff(5, '적도 살리려 했다');
    endTalk(); pal.mood = null; foes.forEach(f => { f.down = false; f.pose = 'sit'; f.mood = 'sorrow'; f.saved = true; }); solve('gang'); run(q5());
  }

  function* q5() {   // CO₂와 소석회
    { const c5 = sim.cars[4]; cp(q5, { me: [c5.x0 + 4, 21.6, 0], pal: [c5.x0 + 5.2, 22] }); } S.power = false; S.frozen = false; S.mg = null; lamp(true); npc(pal, { mode: 'follow', who: 0, keep: 2 });
    const siu = sim.ents[4], c5 = sim.cars[4], r2 = sim.rooms.find(r => r.name === '자재 창고'); siu.lookId = 0;
    yield* say('전시우', '계산은 다 했어. 이대로면 깨끗한 공기는 한 사람 몫이야.', { mood: 'sorrow' });
    yield* say('한겨울', '아니. 계산에 빠진 게 있어. CO₂를 붙잡으면 돼.');
    yield* say('홍리안', '그게 돼?', { mood: 'surprised' });
    yield* say('한겨울', '재료만 있으면. …자재 창고로 가자.');
    endTalk(); pal.mood = null; S.co2 = true; gather([2, 24, 25, 27, 29, 18, 19, 20, 21, 23, 4]);
    quest('q5', '가라앉는 공기', '터널 양 끝에서 CO₂가 밀려온다. 반 아이들이 5호차로 모이고 있다.', ['자재 창고에서 CO₂를 붙잡을 재료를 구한다', '5호차 송풍구에 흡수기를 단다', '송풍기에 전기를 넣는다'], [
      'CO₂는 산성 기체야. 염기성 물질이랑 만나면 붙잡혀.', '소석회가 수산화칼슘이야. Ca(OH)₂ + CO₂ → CaCO₃ + H₂O.', '자재 창고 자루 중에 소석회를 골라. 자재 창고는 5호차를 지나 동쪽 벽이야.']);
    // 자재 창고 문 앞의 마그네슘 불
    const mg = [at(r2.x0 + 1, 7), at(r2.x0 + 2, 7), at(r2.x0 + 1, 8), at(r2.x0 + 2, 8)]; S.mg = mg; goal(A.mgfire.x, A.mgfire.z + 2.2);
    yield* until(() => dist(me, A.mgfire.x, A.mgfire.z) < 7.5);
    yield* say('홍리안', '불이야. 문 앞이 다 막혔어. …근데 불빛이 왜 저렇게 하얘?', { mood: 'surprised' }); endTalk(); pal.mood = null;
    const keep = { q: hud.quest, s: hud.steps, Q: S.q };
    quest('q6', '꺼지지 않는 불', '자재 창고 문 앞에서 은회색 가루가 하얗게 타고 있다.', ['불의 정체를 알아낸다', '불을 끈다'], [
      '불꽃이 하얗고 눈부셔. 나무나 기름이 타는 게 아니야. 화물칸에서 쏟아진 금속 가루야.', '마그네슘은 물에서도 CO₂에서도 산소를 빼앗아 계속 타. 물도 소화기도 안 돼.', '산소를 끊어야 해. 서쪽 벽 움푹한 곳에 빨간 방화사 통이 있어. 마른 모래로 덮어.']);
    let sand = false, tried = false; hot('sand', '모래 양동이 들기', () => { sand = true; take('sand', '마른 모래 양동이', '모래'); unhot('sand'); });
    hot('mgfire', '불 끄기', () => { tried = true; }, { r: 3.2 }); goal(A.mgfire.x, A.mgfire.z + 2.4, 'interact');
    for (; ;) {
      yield* until(() => tried); tried = false;
      const i = yield* choose('흰 불꽃을 내며 타는 금속 가루. 뭘로 끌까?', ['물을 붓는다', 'CO₂ 소화기를 쏜다', '마른 모래로 덮는다'], { kind: 'science', ok: 2 }); step(0);
      if (i === 2 && sand) break;
      if (i === 2) { yield* say('한겨울', '모래가 있어야 해. 터널에는 방화사 통이 있을 거야.'); endTalk(); goal(A.sand.x, A.sand.z + 1, 'interact'); yield* until(() => sand); goal(A.mgfire.x, A.mgfire.z + 2.4, 'interact'); continue; }
      ev({ k: 'boom', x: A.mgfire.x, y: A.mgfire.z, r: 1.6 }); ev({ k: 'flash', x: A.mgfire.x, y: A.mgfire.z }); ev({ k: 'snd', n: 'boom', x: A.mgfire.x, y: A.mgfire.z }); sim.hurt(me, 12, null, 'fire'); sim.push(me, 0, 1, 7);
      yield* say('홍리안', '뒤로!', { mood: 'fear' });
      yield* say('한겨울', i === 0 ? '물이 닿으니까 더 터졌어. 수소가 나온 거야.' : '소화기 CO₂에서 산소를 빼앗아서 더 타. 마그네슘이야.'); aff(-1, ''); endTalk(); pal.mood = null; hint();
    }
    fireOff(mg); S.mg = null; unhot('mgfire'); drop('sand'); step(1); note('mgfire'); ev({ k: 'snd', n: 'spray', x: A.mgfire.x, y: A.mgfire.z });
    yield* say('홍리안', '모래로 불을 끄는 건 처음 봐.', { mood: 'surprised' }); aff(3, '침착했다'); endTalk(); pal.mood = null;
    hud.quest = keep.q; hud.steps = keep.s; S.q = keep.Q; hud.hintN = S.q.n; hud.hintMax = S.q.hints.length;
    // 소석회 고르기
    let look = false; hot('lime', '자루 살펴보기', () => { look = true; }); goal(A.lime.x, A.lime.z + 1, 'interact');
    for (; ;) {
      yield* until(() => look); look = false;
      const i = yield* choose('자루가 세 종류다. 어느 것이 CO₂를 붙잡을까?', ['시멘트', '소석회 (수산화칼슘)', '석고 (황산칼슘)'], { kind: 'science', ok: 1 });
      if (i === 1) break; yield* say('한겨울', i === 0 ? '시멘트는 굳는 데 며칠이 걸려. 지금 필요한 건 그게 아니야.' : '석고는 이미 반응이 끝난 염이야. CO₂를 붙잡지 못해.'); endTalk(); hint();
    }
    unhot('lime'); take('lime', '소석회 한 자루', '석회'); take('pipe', '쇠파이프', '파이프'); step(0);
    yield* say('홍리안', '파이프는 왜 챙겨?', { mood: null }); yield* say('한겨울', '…혹시 몰라서. 지렛대는 언제나 쓸모가 있어.'); endTalk();
    hintsFor(['소석회를 물에 개어 천에 바르면 흡수기가 돼. 바람이 지나가는 곳에 걸어야 해.', '5호차 천장에 송풍구가 있어. 환기구 바로 옆 칸이야.', '5호차 가운데 천장 송풍구 아래에서 F.']);
    let hung = false; hot('fan5', '흡수기 달기', () => { hung = true; }, { r: 2.4 }); goal(A.fan5.x, A.fan5.z, 'interact');
    yield* until(() => hung); unhot('fan5'); drop('lime'); const w = sim.has(me, 'water'); if (w >= 0 && --me.inv[w].n <= 0) me.inv[w] = null; step(1);
    yield* say(null, '소석회를 물에 개어 커튼에 바르고 송풍구에 걸었다. 송풍구는 조용하다. 전기가 없다.', { look: false }); endTalk();
    hintsFor(['송풍기를 돌리려면 전기가 필요해. 차단기는 배전실에 있어.', '차단기를 올려 봐. 무슨 일이 생기는지 보자.', '배전실 주 차단기에서 F.']);
    // 차단기를 올리면 누전으로 다시 떨어진다 → 웅덩이를 얼려야 한다
    let flip = false; hot('breaker', '주 차단기 올리기', () => { flip = true; }); goal(A.breaker.x, A.breaker.z + .9, 'interact');
    yield* until(() => flip); flip = false; snd('breaker'); ev({ k: 'zap', x: A.wire.x, y: A.wire.z }); yield* wait(auto ? 0.05 : 0.5); snd('breaker');
    yield* say(null, '철컥. …탁. 올리자마자 다시 떨어진다.', { look: false });
    yield* say('한겨울', '누전 차단기야. 전기가 새는 길이 있으면 스스로 끊어 버려.'); note('elcb');
    yield* say('홍리안', '새는 데라면… 아까 그 웅덩이잖아.', { mood: null }); endTalk();
    hintsFor(['전기가 새는 곳은 전선이 떨어진 그 웅덩이야. 물을 없앨 수는 없어.', '물이 전기를 나르는 건 이온이 움직여서야. 이온이 못 움직이게 하면?', '얼음 속 이온은 못 움직여. 웅덩이 앞에서 R. 리안에게 얼려 달라고 해.']);
    goal(band.x1 + 1.8, 10.5, 'pal'); S.palAsk = null;
    yield* until(() => S.palAsk && me.x > band.x1 + .3 && me.x < band.x1 + 7 && me.y > 7.5 && me.y < 13); S.palAsk = null;
    yield* say('홍리안', '얼리라고? 이 넓은 걸?', { mood: 'surprised' });
    yield* say('한겨울', '너밖에 못 해.');
    endTalk(); npc(pal, { mode: 'goto', x: band.x1 + 1.5, y: 10.5, keep: .5 }); let t = 0; while (dist(pal, band.x1 + 1.5, 10.5) > 1 && (t += S.dt) < 6) yield; if (dist(pal, band.x1 + 1.5, 10.5) > 1.5) place(pal, band.x1 + 1.5, 10.5);
    pal.ai.s = { mode: 'stay', aim: { x: band.x0, y: 10.5 } }; pal.pose = 'cold'; yield* wait(0.3); pal.scd = 0; sim.power(pal); for (const i of band.n) if (!G.SOLID[sim.t[i]]) sim.ice[i] = 9999; S.frozen = true; snd('freeze');
    yield* wait(auto ? 0.1 : 1.6); pal.pose = null;
    yield* say('홍리안', '…됐냐.', { mood: null });
    yield* say('한겨울', '얼음 속에서는 이온이 못 움직여. 이제 전기가 퍼질 길이 없어.'); note('ice'); aff(4, '리안의 능력을 믿었다');
    yield* say('홍리안', '쓸데없는 능력이라더니.', { mood: 'joy' }); endTalk(); pal.mood = null; npc(pal, { mode: 'follow', who: 0, keep: 2 });
    hintsFor(['이제 차단기가 버틸 거야.', '배전실로 돌아가.', '배전실 주 차단기에서 F.']); goal(A.breaker.x, A.breaker.z + .9, 'interact');
    yield* until(() => flip); unhot('breaker'); S.power = true; snd('breaker'); safe(mods().world, 'setBreaker', true); step(2); S.scrub = true; note('lime');
    yield* say(null, '철컥. 이번에는 버틴다. 비상등이 돌아오고, 멀리서 송풍기가 돌기 시작했다.', { look: false });
    endTalk(); gather([3, 11, 12, 13, 14, 15, 16, 17]); solve('q5'); goal(A.fan5.x, A.fan5.z);
    yield* until(() => sim.inCar(me.x, me.y) && Math.abs(me.x - A.fan5.x) < 6);
    const eun = sim.ents[3]; eun.lookId = 0;
    yield* say('고은채', '소석회 흡수기? …한겨울, 너 화학부 들어와라.', { mood: 'joy' });
    yield* say('홍리안', '얘는 내 짝이야.', { mood: 'angry' });
    yield* say('홍리안', '…아니, 그러니까. 지금은.', { mood: 'shy' }); aff(3, '');
    endTalk(); pal.mood = null; run(q7());
  }

  function* q7() {   // 환기구
    const c5 = sim.cars[4], vx = sim.vent.x, vy = sim.vent.y; cp(q7, { me: [A.fan5.x, A.fan5.z, 1.57], pal: [A.fan5.x + 1.2, A.fan5.z + .2] });
    S.power = true; S.frozen = true; S.scrub = true; S.co2 = true; pal.stone = 'cold'; pal.act = 0; if (!has('pipe')) take('pipe', '쇠파이프', '파이프'); npc(pal, { mode: 'follow', who: 0, keep: 2 });
    const siu = sim.ents[4]; siu.lookId = 0;
    yield* say('전시우', '잠깐. …P파야. 큰 거 온다. 몇 초 안 남았어!', { mood: 'fear' });
    ev({ k: 'snd', n: 'quake', x: me.x, y: me.y }); ev({ k: 'swave' }); yield* wait(auto ? 0.2 : 2);
    yield* say('한겨울', '흡수기는 시간을 벌 뿐이야. 나가야 해. 환기구로.');
    endTalk();
    // 사다리 둘레에 소금기 있는 물이 고이고, 송풍기 전선이 빠져 있다
    const ring = []; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const d = Math.hypot(x, y), X = vx + x, Y = vy + y; if (d > 1.5 && d < 3.4 && sim.walk(X, Y) && !sim.inCar(X, Y)) { const i = at(X, Y); ring.push(i); sim.wet[i] = 9999; sim.salt[i] = 9999; } }
    S.ring = ring; S.ringSrc = { x: vx + 2.5, y: vy + .5 };
    quest('q7', '환기구', '사다리 둘레에 지하수가 고였고, 빠진 전선이 물에 닿아 있다. 리안은 5cm를 뜰 수 없다.', ['환기구 사다리로 간다', '리안과 함께 물을 건넌다', '해치를 연다'], [
      '혼자서는 건널 수 있어. 문제는 리안이야. 리안에게 얼려 달라고 해 볼까? (R)', '돌의 힘은 닿아 있는 사람에게도 번지는 것 같아. 아까 리안 손이 닿았을 때 내 손도 차가웠어.', '리안 옆에서 F로 손을 잡고, 스페이스. 5cm를 둘이 나누면 2.5cm씩이야.']);
    goal(vx, vy + 4.6); yield* until(() => dist(me, vx, vy) < 6.5); step(0);
    yield* say('홍리안', '물이 또 번쩍거려. …얼리면 되지?', { mood: null });
    endTalk(); goal(vx, vy + 4.4, 'pal'); S.palAsk = null; let hold = false;
    hot('rian', '손 내밀기', () => { hold = true; }, { ent: pal, r: 2.2, at: { x: pal.x, z: pal.y, h: 1.2 } });
    let froze = false;
    while (!hold) {
      if (S.palAsk && !froze) { S.palAsk = null; froze = true; pal.ai.s = { mode: 'stay', aim: { x: vx, y: vy } }; pal.pose = 'cold'; yield* wait(0.3); ev({ k: 'power', e: pal, id: 'cold' }); snd('freeze'); yield* wait(auto ? 0.1 : 1.2); pal.pose = null;
        yield* say('홍리안', '…안 얼어. 왜 안 얼어!', { mood: 'surprised' });
        yield* say('한겨울', '지하수에 소금기가 있어. 어는점 내림이야. 영하 10도로는 안 돼.'); note('melt');
        yield* say('홍리안', '그럼 넌 가. 넌 뜰 수 있잖아.', { mood: 'sorrow' });
        yield* say('한겨울', '싫어.'); endTalk(); npc(pal, { mode: 'follow', who: 0, keep: 1.5 }); goal(null); S.goal = { x: pal.x, y: pal.y, act: 'interact', ent: pal }; if (S.q.n < 1) hint(); }
      if (auto && froze) hold = dist(me, pal.x, pal.y) < 2.4 || hold;
      yield;
    }
    unhot('rian');
    yield* say('한겨울', '…손.', { mood: null });
    yield* say('홍리안', '뭐?', { mood: 'surprised' });
    yield* say('한겨울', '잡아. 같이 뜰 수 있을지도 몰라.');
    yield* say('홍리안', '…미끄러지면 죽는다, 너.', { mood: 'shy' });
    endTalk(); S.hold = true; pal.pose = 'hold'; me.pose = 'hold'; npc(pal, { mode: 'follow', who: 0, keep: .75 }); me.scd = 0; goal(vx, vy, 'float');
    bark(null, '손이 차갑다. 그런데 놓고 싶지 않다. (스페이스로 함께 뜬다)', 5);
    yield* until(() => dist(me, vx, vy) < 1.15 && dist(pal, vx, vy) < 1.9 && !sim.floating(me)); step(1);
    S.hold = false; pal.pose = null; me.pose = null; place(pal, vx + .62, vy + .6, Math.atan2(me.y - vy - .6, me.x - vx - .62)); npc(pal, { mode: 'stay' });
    yield* say('홍리안', '…2.5cm.', { mood: 'joy' });
    yield* say('한겨울', '2.5cm.'); aff(10, '손을 잡고 함께 건넜다');
    yield* say('홍리안', '손 놔도 돼. …아니, 좀 이따 놔.', { mood: 'shy' });
    endTalk(); pal.mood = null;
    hintsFor(['해치가 녹슬어서 손으로는 안 열려. 힘을 키울 도구가 필요해.', '긴 막대를 틈에 끼우면 작은 힘으로 큰 힘을 낼 수 있어. 지렛대야.', '받침점에서 멀리 밀수록 힘이 커져. 파이프의 가장 먼 끝을 밀어.']);
    let use = false; hot('ladder', '해치 열기', () => { use = true; }, { r: 2.6, dh: 1.6 }); goal(vx, vy, 'interact');
    for (; ;) {
      yield* until(() => use); use = false; yield* say(null, '사다리 끝의 해치는 녹슬어 꿈쩍도 하지 않는다. 틈에 쇠파이프를 끼웠다.', { look: false });
      const i = yield* choose('파이프의 어디를 밀어야 가장 작은 힘으로 열릴까?', ['받침점 가까이', '파이프 한가운데', '받침점에서 가장 먼 끝'], { kind: 'science', ok: 2 });
      if (i === 2) break; snd('creak'); yield* say('홍리안', '꿈쩍도 안 하잖아!', { mood: 'angry' }); endTalk(); pal.mood = null; hint();
    }
    unhot('ladder'); snd('creak'); yield* say('홍리안', '같이 민다. 하나, 둘…!', { mood: null }); snd('hatch'); safe(mods().world, 'setHatch', true); step(2); note('lever'); solve('q7');
    U('line', null); U('fade', 1, 1.6); yield* wait(auto ? 0.2 : 1.9); run(ending());
  }

  const RANK = v => v < 40 ? '같은 반' : v < 55 ? '짝' : v < 75 ? '썸' : '거의 사귀는 사이';
  function* ending() {
    S.lock = true; S.done = true; hud.quest = null; hud.steps = []; hud.air = null; hots.clear(); goal(null);
    const data = { title: '두 사람 몫', lines: ['사다리 끝에서 해치를 밀었다. 바깥 공기는 차고, 멀쩡했다.', '신호가 안 잡힌 건 터널 탓이 아니었다.', '달이, 반쯤 부서져 있었다.'], saved: hud.total, total: hud.total, aff: Math.round(hud.aff), affRank: RANK(hud.aff), notes: found.size, noteTotal: STORY_NOTES.length, time: Math.round(time), hints: S.hintsUsed, next: '2부 본편은 만드는 중. 부서진 세상을 걸어 다니며 물, 불, 먹을 것을 과학으로 구한다.' };
    store.set('cp', null); api.ending(data); U('fade', 0, 2.5); yield* wait(auto ? 0.2 : 2.6);
    yield* say(null, '바깥 공기는 차고, 멀쩡했다.', { look: false });
    yield* say(null, '달이, 반쯤 부서져 있었다. 돌들이 비처럼 내리고 있었다.', { look: false });
    yield* say('홍리안', '…한겨울. 저거, 뭐야.', { mood: 'fear', look: false });
    yield* say('한겨울', '모르겠어. 근데 물이랑 불은 만들 수 있어.', { look: false });
    yield* say('홍리안', '하. 든든하네, 찐따.', { mood: 'joy', look: false });
    yield* camp(); data.aff = Math.round(hud.aff); data.affRank = RANK(hud.aff); data.notes = found.size; data.hints = S.hintsUsed; data.time = Math.round(time);
    U('line', null); hud.talk = false; hud.quest = null; api.result(data); co = null;
  }

  function* camp() {   // 2부 맛보기: 첫째 날 밤
    const E = (f, ...a) => safe(mods().ending, f, ...a), sci = { kind: 'science' };
    U('line', null); hud.talk = false; U('fade', 1, 1.2); yield* wait(auto ? .1 : 1.4); U('chapter', '2부. 달이 부서진 세상', '맛보기 · 첫째 날 밤', 3.4); ev({ k: 'chapter', n: 2, title: '2부. 달이 부서진 세상' }); E('setCamp'); E('setStill', 0); E('setFire', false); yield* wait(auto ? .1 : 3); U('fade', 0, 1.6);
    quest('camp', '첫째 날 밤', '해치 옆에 자리를 잡았다. 물, 불, 먹을 것이 필요하다.', ['물을 모을 방법을 찾는다', '불을 피운다', '먹을 것을 고른다'], ['흙이 축축해. 그 속에 물이 있다는 뜻이야.', '건전지랑 껌 종이. 은박지는 전기가 통해.', '부푼 통조림은 안에서 세균이 기체를 만든 거야.']);
    yield* say('홍리안', '추워. …그리고 목말라.', { mood: 'sorrow', look: false });
    for (; ;) { const i = yield* choose('흙은 축축한데 고인 물은 없다. 어떻게 물을 모을까?', ['흙을 손으로 꽉 짠다', '구덩이를 파고 비닐로 덮는다', '비가 올 때까지 기다린다'], { ...sci, ok: 1 }); if (i === 1) break; yield* say('홍리안', i ? '돌이 비처럼 오는데 물은 언제 오는데.' : '…흙탕물 한 방울 나왔다. 축하해.', { mood: 'angry', look: false }); }
    E('setStill', 1); step(0); note('still'); yield* say('한겨울', '해가 뜨면 흙 속의 물이 증발해서 비닐에 맺혀. 가운데로 모여서 컵에 떨어지고.', { look: false });
    yield* say('홍리안', '아침까지 기다려야 되네. 그럼 불은? 라이터 돌려줬잖아, 너.', { mood: null, look: false });
    for (; ;) { const i = yield* choose('가방에 건전지와 껌 한 통이 있다. 불을 어떻게 붙일까?', ['건전지로 나뭇가지를 문지른다', '껌을 씹으면서 생각한다', '은박지 가운데를 가늘게 잘라 건전지 양 끝에 댄다'], { ...sci, ok: 2 }); if (i === 2) break; yield* say('홍리안', i ? '하나 줘. …맛있네. 근데 불은.' : '그걸로 석기 시대부터 다시 시작하게?', { mood: i ? 'joy' : 'angry', look: false }); }
    snd('flick'); E('setFire', true); step(1); note('foil'); yield* say('홍리안', '우와. …방금 껌 종이로 불 피운 거야?', { mood: 'surprised', look: false }); aff(3, '껌 종이로 불을 피웠다');
    for (; ;) { const i = yield* choose('무너진 편의점에서 통조림 세 개를 찾았다. 어느 것을 먹을까?', ['뚜껑이 볼록하게 부푼 것', '살짝 찌그러졌지만 납작한 것', '이음매가 녹슬어 국물이 새는 것'], { ...sci, ok: 1 }); if (i === 1) break; yield* say('한겨울', i ? '새는 건 공기가 들어갔다는 뜻이야. 안 돼.' : '부푼 건 안에서 세균이 기체를 만든 거야. 절대 안 돼.', { look: false }); }
    step(2); note('can'); yield* say('홍리안', '참치. 세상이 망해도 참치는 맛있네.', { mood: 'joy', look: false });
    yield* say('홍리안', '있잖아. 아까 물 건널 때. 손, 왜 계속 안 놨어?', { mood: 'shy', look: false });
    const k = yield* choose('불빛에 리안의 귀가 빨갛다.', ['놓는 걸 깜빡했어', '네가 미끄러질까 봐', '…놓기 싫어서'], { ok: 2 });
    if (k === 0) { yield* say('홍리안', '계산은 그렇게 잘하면서 그걸 깜빡하냐.', { mood: 'joy', look: false }); aff(2, ''); } else if (k === 1) { yield* say('홍리안', '미끄러진 건 너였거든. …고마워.', { mood: 'joy', look: false }); aff(4, '걱정해 줬다'); } else { yield* say('홍리안', '…', { mood: 'shy', look: false }); yield* say('홍리안', '야. 그런 건 좀, 예고하고 말해.', { mood: 'shy', look: false }); aff(8, '솔직하게 말했다'); }
    E('setStill', 2); yield* say(null, '동이 틀 무렵, 비닐 안쪽에 작은 물방울이 맺혔다. 컵에 맑은 물이 한 모금 고여 있었다.', { look: false });
    yield* say('홍리안', '먼저 마셔. …아니다. 반반.', { mood: 'joy', look: false }); solve('camp');
  }

  // 반 아이들을 대피 장소(5호차와 환기구 옆)로 모은다
  function gather(ids) { const c5 = sim.cars[4]; ids.forEach((id, k) => { const e = sim.ents[id]; if (!e) return; const inCar = k % 3 !== 2, x = inCar ? c5.x0 + 2 + (id * 3 % 9) : sim.vent.x - 5 + (id % 4) * 1.3, y = inCar ? c5.y0 + 1.6 + (id % 4) * 1.1 : sim.vent.y + 1 + (id % 2); const p = sim.near(x | 0, y | 0) || { x, y }; e.pose = null; e.mood = null; npc(e, { mode: 'goto', x: p.x, y: p.y, keep: .6, done: 'sit' }); e.saved = true; }); }

  function hint() { if (!S.q) return; const h = S.q.hints, n = Math.min(S.q.n, h.length - 1); U('hint', n + 1, h.length, h[n]); if (S.q.n < h.length) { S.q.n++; S.hintsUsed++; } hud.hintN = S.q.n; snd('ui'); }

  // ── 판 시작 ──
  const SCENES = { q1, q2, q3, q4, gang, q5, q7, ending };
  function reset(s, stageOnly) {
    sim = s; me = sim.me; pal = sim.ents[1]; A = getAnchors(sim); for (const k in S) delete S[k]; Object.assign(S, { dt: 0, lock: false, focus: null, goal: null, hintsUsed: 0, fresh: [], power: true, frozen: false });
    hots.clear(); gates.length = 0; hud.quest = null; hud.steps = []; hud.aff = 30; hud.air = null; hud.timer = null; hud.bag = []; hud.talk = false; hud.hot = null; time = 0; pulseT = 0; zoneT = 0; respawnT = 0; if (lampLight) lampLight.on = false;
    const c3 = sim.cars[2], cf = sim.cars[3], c5 = sim.cars[4], c2 = sim.cars[1];
    A.kid0 = { x: c3.x0 + 5.5, z: c3.y0 + 2.6 };
    me.stone = null; pal.stone = null; me.inv = [null, null, null, null]; me.hp = 100; pal.hp = 100;
    place(me, A.kid0.x, A.kid0.z, 0); place(pal, A.kid0.x + 1.65, A.kid0.z + .3, Math.PI); view.yaw = 0.15; view.pitch = -0.05; npc(pal, { mode: 'stay' }); pal.lookId = 0;
    // 반 아이들 배치
    const put = (id, x, y, pose, mood) => { const e = sim.ents[id]; if (!e) return; const p = sim.near(x | 0, y | 0) || { x, y }; place(e, p.x, p.y, Math.atan2(me.y - p.y, me.x - p.x)); npc(e, { mode: 'stay' }); e.pose = pose || null; e.mood = mood || null; e.saved = false; e.hp = 100; };
    put(5, c3.x0 + 2.5, c3.y0 + 2.5, 'crouch', 'fear'); put(6, c3.x0 + 3.5, c3.y0 + 4.5, 'sit', 'fear');
    [7, 8, 9, 10].forEach((id, k) => put(id, c2.x0 + 3 + k * 2, c2.y0 + 2 + k % 3, k % 2 ? 'sit' : 'crouch', 'fear'));
    [3, 11, 12, 13, 14, 15, 16, 17].forEach((id, k) => put(id, cf.x0 + 6 + k % 5, cf.y0 + 3.5 + (k / 5 | 0) * 1.2 + (k % 2) * .4, k ? (k % 3 ? 'sit' : 'crouch') : null, k ? 'sorrow' : null));
    [4, 18, 19, 20, 21, 22, 23].forEach((id, k) => put(id, c5.x0 + 3 + k % 4 * 2, c5.y0 + 2 + (k / 4 | 0) * 2.4, k ? 'sit' : null, 'fear'));
    [2, 24, 25, 26, 27, 28, 29].forEach((id, k) => put(id, 100 + k * 2.5, 21 + k % 3, k % 2 ? 'sit' : 'crouch', 'fear'));
    const nm = (id, n) => { const o = sim.ents.find(e => e.name === n); if (o && o.id !== id) o.name = sim.ents[id].name; sim.ents[id].name = n; }; nm(22, '권도윤'); nm(8, '허준영'); nm(13, '차민서');
    { const e = sim.ents[8]; place(e, cf.x0 + 9.5, cf.y0 + 2.5, Math.PI / 2); e.pose = null; e.mood = null; }
    const item = (id, x, y) => sim.drop(x, y, id);
    item('pen', c3.x0 + 7.5, c3.y0 + 3.5); item('ruler', c3.x0 + 3.5, c3.y0 + 2.5); item('bottle', c3.x0 + 10.5, c3.y0 + 4.5); item('comp', cf.x0 + 3.5, cf.y0 + 4.5); item('bottle', cf.x0 + 8.5, cf.y1 - 1); item('bball', cf.x1 + 1.5, 21.5); item('stick', cf.x1 + 2.6, 22.6); item('base', c5.x0 - 1.5, 20.6); item('bottle', c5.x0 + .5, 22.4); item('bball', c5.x0 + 2.5, 20.6);
    setupBand(); sim.zone.L = 0; sim.zone.R = G.W; sim.zone.dps = 3; sim.zone.phase = 'story';
    safe(mods().world, 'setBreaker', true); safe(mods().world, 'setHatch', false);
    if (stageOnly) { co = null; return; }
    const at0 = startAt; startAt = null; const start = SCENES[at0];
    if (start) { if (at0 !== 'q1') { me.stone = 'float'; pal.stone = 'cold'; npc(pal, { mode: 'follow', who: 0 }); } if (/q[4-7]|gang|ending/.test(at0)) sim.give(me, 'water', 3); const sv = api2.save; api2.save = null; if (sv) { hud.aff = sv.aff ?? 30; time = sv.time || 0; S.hintsUsed = sv.hints || 0; if (Array.isArray(sv.inv)) me.inv = me.inv.map((_, i) => sv.inv[i] || null); } run(warp(start)); }
    else run(intro());
  }
  function* warp(fn) { const g = fn(); let r = g.next(); if (cpPos) { place(me, cpPos.me[0], cpPos.me[1], cpPos.me[2]); view.yaw = cpPos.me[2] || 0; place(pal, cpPos.pal[0], cpPos.pal[1]); } while (!r.done) { yield; r = g.next(); } }

  // ── 매 프레임 ──
  function update(dt, ctx) {
    if (!sim) return; S.dt = dt; time += dt;
    // 쓰러짐 → 저장 지점
    if (sim.downed && respawnT <= 0) { respawnT = 2.2; U('fade', 1, 0.7); U('line', null); bark(null, sim.downed === me ? '눈앞이 하얘졌다.' : '리안이 쓰러졌다!', 2); }
    if (respawnT > 0) { respawnT -= dt; S.lock = true; if (respawnT <= 0) { sim.downed = null; S.retry = false; hud.aff = cpAff; S.fire1 = null; S.mg = null; S.ring = null; S.hold = false; S.gang = false; for (const e of sim.ents) { e.foe = 0; } me.pose = pal.pose = null; me.hp = 100; pal.hp = 100; me.burn = pal.burn = 0; me.slow = 0; sim.charge.fill(0); if (cpPos) { place(me, cpPos.me[0], cpPos.me[1], cpPos.me[2]); view.yaw = cpPos.me[2] || 0; view.pitch = 0; place(pal, cpPos.pal[0], cpPos.pal[1]); } hots.clear(); U('fade', 0, 1); S.lock = false; hud.talk = false; U('closeChoice'); S.choice = null; if (cpFn) run(cpFn()); } return; }
    if (co) { try { const r = co.next(); if (r.done && co && r === undefined) co = null; } catch (e) { console.error('[story]', e); co = null; } }
    // 대화할 때 너무 붙어 있으면 한 걸음 물러난다
    if (S.lock && S.focus && !S.hold && !S.ring && !S.done) { const f = S.focus, dx = f.x - me.x, dy = f.y - me.y, d = Math.hypot(dx, dy) || 1; if (d < 1.75 && f.pose !== 'cold') sim.shift(f, dx / d * dt * 1.5, dy / d * dt * 1.5); if (f !== pal) { const px = pal.x - me.x, py = pal.y - me.y, al = (px * dx + py * dy) / d, sd = (px * -dy + py * dx) / d; if (al > -.4 && al < d + .3 && Math.abs(sd) < .95) { const g = sd < 0 ? -1 : 1; sim.shift(pal, -dy / d * g * dt * 2.4, dx / d * g * dt * 2.4); } } }
    if (barkT > 0 && (barkT -= dt) <= 0 && !hud.talk) U('line', null);
    // 계속 타는 불, 전기, 위험 칸
    if (S.fire1) keepFire(S.fire1, false); if (S.mg) keepFire(S.mg, true);
    hazards(); pulse(dt);
    // 손을 잡고 있으면 능력이 나뉜다
    if (S.hold) { const c = Math.cos(view.yaw), q = Math.sin(view.yaw); let tx = me.x + c * .25 + q * .72, ty = me.y + q * .25 - c * .72; if (!sim.walk(tx, ty)) { tx = me.x - c * .7; ty = me.y - q * .7; } const k = Math.min(1, dt * 9); pal.vx = pal.vy = 0; pal.hp = Math.max(pal.hp, 70); sim.shift(pal, (tx - pal.x) * k, (ty - pal.y) * k); pal.ai.s = { mode: 'stay', aim: { x: me.x + c * 4, y: me.y + q * 4 } }; if (sim.floating(me)) { pal.stone = 'float'; pal.act = me.act; } else if (pal.stone === 'float') { pal.stone = 'cold'; pal.act = 0; } }
    // CO₂: 양 끝에서 밀려온다. 흡수기가 돌면 멈추고 조금 물러난다.
    const z = sim.zone;
    if (S.co2 && !S.done) { const sp = S.scrub ? -0.25 : 0.11; zoneT = clamp(zoneT + dt * sp, S.scrub ? 30 : 0, 100); z.L = lerp(0, 46, zoneT / 100); z.R = lerp(G.W, 98, zoneT / 100); z.toL = z.L; z.toR = z.R; hud.air = clamp(1 - zoneT / 100, 0, 1) * (S.scrub ? 1 : .9) + (S.scrub ? 0 : 0); } else if (!S.co2) { z.L = 0; z.R = G.W; hud.air = null; }
    // 리안의 능력 표시
    hud.palReady = pal.stone === 'cold'; hud.palCd = 0;
    // 상호작용 지점
    let best = null, bd = 99; for (const h of hots.values()) { if (!h.on) continue; if (h.ent) { h.x = h.ent.x; h.y = h.ent.y; } const dx = h.x - me.x, dy = h.y - me.y, d = Math.hypot(dx, dy); if (d > 16) continue; const dot = d > .6 ? (dx * view.dirX + dy * view.dirZ) / d : 1; const sc = d * (dot > .3 ? 1 : 2.2); if (sc < bd) { bd = sc; best = h; h._d = d; h._dot = dot; } }
    if (best && !hud.talk) { const gy = engine.heightAt(best.x, best.y) + best.h * engine.M; hud.hot = hud.hot || {}; hud.hot.x = best.x; hud.hot.y = gy; hud.hot.z = best.y; hud.hot.label = best.label; hud.hot.key = 'F'; hud.hot.near = best._d < best.r && (best._dot > 0.1 || best._d < 1); hud.hot.id = best.key; }
    else if (S.goal && !hud.talk && S.q && S.q.n > 0 && S.goal.act !== 'fight') { // 힌트를 한 번이라도 쓰면 목적지 방향을 보여 준다
      const g = S.goal, gx = g.ent ? g.ent.x : g.x, gz = g.ent ? g.ent.y : g.y, d = Math.hypot(gx - me.x, gz - me.y); if (d > 2.4) { hud.hot = hud.hot || {}; hud.hot.x = gx; hud.hot.z = gz; hud.hot.y = engine.heightAt(gx, gz) + 1.5 * engine.M; hud.hot.label = `이쪽 ${Math.round(d * .75)}m`; hud.hot.near = false; hud.hot.id = null; } else hud.hot = null;
    } else hud.hot = null;
    hud.saved = 0; for (const e of sim.ents) if (e.id > 1 && e.saved) { hud.saved++; const s = e.ai.s; if (s && s.arrived && s.done === 'sit' && !e.pose) e.pose = 'sit'; }
    ctx.story = hud;
  }

  const api2 = {
    save: null, hud, S, notes: STORY_NOTES, found, reset, update,
    get lock() { return !!S.lock; }, get focus() { return S.focus; }, get power() { return S.done ? 1 : S.power ? 1 : 0.4; }, get goal() { return S.goal; }, get choice() { return S.choice; },
    next() { nextHit = true; },
    interact() { if (hud.talk) { nextHit = true; return; } const h = hud.hot && hud.hot.near ? hots.get(hud.hot.id) : null; if (h) { snd('ui'); h.fn(); } },
    hint() { if (!hud.talk) hint(); },
    pal() { if (hud.talk) return; if (pal.stone !== 'cold') { bark('홍리안', '뭘 어쩌라고.', 2); return; } S.palAsk = true; if (!S.goal || S.goal.act !== 'pal') bark('홍리안', '지금? 여기서 뭘 얼려.', 2.2); },
    onEvent(e) { if (e.k === 'use' && e.e === me) S.used = e.id; },
    get startAt() { return startAt; }, set startAt(v) { startAt = v; }, stage(s) { reset(s, true); hud.quest = null; const c = s.cars[3], x = c.x0 - 7.5; place(s.me, x, 22.6, 0); place(pal, x + 2.55, 23.25, Math.PI + .12); pal.lookId = 0; pal.mood = null; pal.pose = null; S.power = true; for (const i of band.n.concat(band.s)) sim.wet[i] = sim.wet[i]; },
    retry() { U('fade', 1, 0); respawnT = .05; S.retry = true; U('fade', 0, 1); },
    jump(name) { const f = SCENES[name]; if (f) { hots.clear(); U('line', null); hud.talk = false; S.lock = false; me.stone = 'float'; pal.stone = 'cold'; run(warp(f)); } },
  };
  return api2;
}
