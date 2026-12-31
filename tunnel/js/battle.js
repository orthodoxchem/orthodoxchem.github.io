// 배틀로얄 모드: 30명, CO₂가 양 끝에서 밀려온다. 규칙은 sim.js, 여기서는 안내, 표시, 결과만 맡는다. (story.js 와 같은 모양의 객체)
import { G, clamp, at, store } from './const.js';

export function createBattle(env) {
  const { engine, api, view, safe, mods } = env, { ITEMS, STONES, SITS, NOTES, QUIZ, CAUSES, PREP } = G;
  let sim, me, pal, choice = null, swing = false, deadT = 0, overT = 0, done = false, barkT = 0, tickT = 0, bag = [], fresh = [], seen = {}, feedN = 0;
  const found = new Set(store.get('notes', [])), hud = { battle: true, quest: { title: '배틀로얄', text: '' }, steps: [], aff: 100, air: null, timer: null, talk: false, palReady: true, palCd: 0, hintN: 0, hintMax: 0, hot: null, bag: [], strip: null };
  const U = (f, ...a) => safe(mods().ui, f, ...a), snd = n => safe(mods().audio, 'play', n), bark = (w, t, s = 3) => { U('line', w, t, { wait: false }); barkT = s; };
  const boxNear = () => sim.boxes.find(b => !b.open && (b.lock || 0) <= sim.time && Math.hypot(b.x - me.x, b.y - me.y) < 1.5), stoneNear = () => sim.picks.find(p => p.k === 'stone' && Math.hypot(p.x - me.x, p.y - me.y) < 1.1);
  const INTRO = [[.3, '03시 12분. 열차가 멈췄고, 양쪽 입구가 무너졌다.'], [4.4, 'CO₂가 양 끝에서 새어 들어온다. 맑은 공기는 한 사람 몫.'], [8.6, '바닥의 물건을 챙기자. 농구공, 하키채, 음료수병, 나트륨.'], [PREP, '시작. 마지막까지 남아라.']];

  function openBox(b) {
    if (!bag.length) bag = QUIZ.map((_, i) => i).sort(() => Math.random() - .5); const q = QUIZ[bag.pop()], o = [0, 1, 2].sort(() => Math.random() - .5); me.quiz = true;
    const pick = i => { if (!choice) return; choice = null; me.quiz = false; U('closeChoice'); if (b.open) return; if (o[i] === 0) { sim.openBox(b, me); U('toast', '정답', '보급함이 열렸다.', 2.4); snd('ok'); } else { b.lock = sim.time + 8; sim.hurt(me, 8, null, 'shock'); U('toast', '오답', '손끝이 찌릿하다. 8초 뒤에 다시 열 수 있다.', 3); snd('zap'); } };
    choice = { n: 3, pick }; U('choice', q[0], o.map(k => q[1][k]), pick, { kind: 'science' });
  }
  function reset(s, stage) {
    sim = s; me = sim.me; pal = sim.ents[1]; choice = null; swing = false; deadT = overT = barkT = tickT = 0; done = false; fresh = []; seen = {}; feedN = 0; hud.hot = null; hud.quest = { title: '남은 사람 30명', text: sim.duo ? '리안과 둘이 끝까지 남으면 이긴다.' : '마지막 한 사람이 되면 이긴다.' }; hud.steps = [];
    sim.me.lookId = -1; view.yaw = 0; view.pitch = -.05; const c = sim.cars.find(q => me.x >= q.x0 && me.x <= q.x1); if (c) view.yaw = me.x < (c.x0 + c.x1) / 2 ? 0 : Math.PI;
    safe(mods().world, 'setBreaker', true); safe(mods().world, 'setHatch', false);
  }
  function finish() {
    if (done) return; done = true; choice = null; U('closeChoice'); U('line', null); const win = sim.winner === me, t = Math.max(0, (me.diedAt || sim.time) - PREP), rank = me.rank || 1;
    let title, lines; if (win && sim.duoWin) { title = '둘이 살아남았다'; lines = ['한겨울과 홍리안만 남았다.', '사다리를 올라 해치를 밀었다. 바깥 공기는 멀쩡했다.', '싸울 이유가, 처음부터 없었다.']; } else if (win) { title = '마지막 한 사람'; lines = ['혼자 사다리를 올라 해치를 밀었다.', '바깥 공기는 멀쩡했다. 서른 명이 다 같이 올라왔어도 됐다.']; }
    else { title = `${rank}등`; lines = [me.killer ? `${me.killer.name}에게 밀려 쓰러졌다.` : '터널이 이겼다.']; const c = CAUSES[me.cause]; if (c) lines.push(`쓰러진 까닭: ${c[0]}. ${c[1]}`); }
    const stats = [['등수', `${rank} / 30`], ['버틴 시간', `${t / 60 | 0}분 ${String(t % 60 | 0).padStart(2, '0')}초`], ['쓰러뜨린 사람', `${me.kills}명`]]; if (fresh.length) stats.push(['새 과학 노트', `${fresh.length}개`]);
    if (win) api.ending({}); api.result({ kick: '배틀로얄', title, lines, stats, next: win ? null : '지도의 흰 구간이 숨 쉴 수 있는 곳이다. 젖은 바닥에 배터리, 물 옆에 나트륨.', win });
  }
  function update(dt, ctx) {
    const z = sim.zone, prep = sim.time < PREP; if (barkT > 0 && (barkT -= dt) <= 0) U('line', null);
    for (const [t, s] of INTRO) if (sim.time >= t && !seen[t]) { seen[t] = 1; bark(null, s, 3.9); }
    if ((tickT -= dt) <= 0) { tickT = .25; const n = sim.alive(), q = `남은 사람 ${n}명`; if (hud.quest.title !== q) hud.quest = { title: q, text: hud.quest.text };
      const s1 = prep ? `준비 시간 ${Math.ceil(PREP - sim.time)}초` : z.phase === 'wait' ? `CO₂ 이동까지 ${Math.ceil(z.t)}초` : z.phase === 'shrink' ? 'CO₂가 밀려온다' : '마지막 구간'; hud.steps = [{ text: s1, done: false }, { text: `쓰러뜨린 사람 ${me.kills}명`, done: false }]; hud.aff = pal.alive ? pal.hp : 0;
      hud.strip = { L: z.L / G.W, R: z.R / G.W, tL: z.toL / G.W, tR: z.toR / G.W, me: me.x / G.W, pal: sim.duo && pal.alive ? pal.x / G.W : -1, vent: sim.vent.x / G.W };
      while (feedN < sim.feed.length) { const f = sim.feed[feedN++], c = CAUSES[f.c]; U('feed', `${f.k ? f.k + ' → ' : ''}${f.v} · ${c ? c[0] : '쓰러짐'}`, f.mine || f.v === '홍리안'); } }
    hud.palReady = !!pal.stone && pal.alive; hud.palCd = pal.stone ? clamp(pal.scd / STONES[pal.stone].cd, 0, 1) : 1; if (hud.palCd > 0) hud.palReady = false;
    // 안내 표시: 보급함, 돌, 안전 구간
    const b = boxNear(), st = me.stone && stoneNear(), set = (x, y, h, label, near) => { hud.hot = hud.hot || {}; Object.assign(hud.hot, { x, y: engine.heightAt(x, y) + h * engine.M, z: y, label, near, key: 'F' }); };
    const out = !prep && (z.phase === 'shrink' || z.t < 12 ? me.x < z.toL + 1 || me.x > z.toR - 1 : me.x < z.L + 1 || me.x > z.R - 1);
    if (!me.alive) hud.hot = null; else if (b) set(b.x, b.y, .7, '보급함 열기 (퀴즈)', true); else if (st) set(st.x, st.y, .6, STONES[st.id].name + '로 바꾸기', true);
    else if (out) { const tx = clamp(me.x, z.toL + 3, Math.max(z.toL + 3, z.toR - 3)); set(tx, clamp(me.y, 20.5, 23.5), 1.4, `숨 쉴 수 있는 곳 ${Math.round(Math.abs(tx - me.x) * .75)}m`, false); }
    else { let q = null, d = 9; for (const c of sim.boxes) if (!c.open) { const k = Math.hypot(c.x - me.x, c.y - me.y); if (k < d && sim.los(me.x, me.y, c.x, c.y)) { d = k; q = c; } } if (q) set(q.x, q.y, .7, '보급함', false); else hud.hot = null; }
    if (!me.alive) { deadT += dt; if (deadT > 2.8) finish(); } else if (sim.over && (overT += dt) > 1.8) finish(); ctx.story = hud;
  }
  return {
    hud, notes: NOTES, found, reset, update, save: null, startAt: null, get lock() { return false; }, get focus() { return null; }, get goal() { return null; }, get choice() { return choice; }, get power() { const d = sim && sim.dark > 0 ? clamp(sim.dark / 1.5, 0, 1) * clamp((18 - sim.dark) / .4, 0, 1) : 0; return 1 - d * .95; }, get deadT() { return deadT; },
    next() { }, hint() { }, retry() { }, stage() { }, takeSwing() { const s = swing; swing = false; return s; },
    interact() { if (choice || !me.alive) return; const b = boxNear(); if (b) return openBox(b); if (me.stone && stoneNear()) { sim.swapStone(me); return; } swing = true; },
    pal() { if (!pal.alive) return bark(null, '리안은 쓰러졌다.', 2); if (!pal.stone || pal.scd > 0) return bark('홍리안', '아직이야. 좀 기다려.', 2); let f = null, d = 7; for (const e of sim.ents) if (e.alive && e.id > 1) { const k = Math.hypot(e.x - pal.x, e.y - pal.y); if (k < d) { d = k; f = e; } } if (f) { pal.c.ax = f.x; pal.c.ay = f.y; pal.dir = Math.atan2(f.y - pal.y, f.x - pal.x); } sim.power(pal); bark('홍리안', pal.stone === 'cold' ? '얼어라!' : '간다!', 1.8); },
    onEvent(e) {
      if (e.k === 'sit') { const s = SITS[e.id]; U('toast', s.name, s.text, 5.5); snd('alarm'); } else if (e.k === 'swave') U('toast', 'S파 도달', '빨간 원이 생긴 곳에 바위가 떨어진다.', 3); else if (e.k === 'zone') U('toast', 'CO₂가 밀려온다', '위쪽 지도의 밝은 구간으로 움직이자.', 3.5);
      else if (e.k === 'note' && !found.has(e.id)) { found.add(e.id); fresh.push(e.id); store.set('notes', [...found]); const n = NOTES.find(q => q.id === e.id); if (n) U('toast', '과학 노트에 적었다.', n.t, 4.4); snd('note'); }
      else if (e.k === 'die' && e.e === pal && sim.duo) bark(null, '리안이 쓰러졌다.', 3);
    },
  };
}
