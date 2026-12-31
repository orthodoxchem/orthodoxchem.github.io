'use strict';
// ───────── 시뮬레이션: 화면과 무관하게 돌아간다 (서버로 옮길 수 있게 분리) ─────────

const W = 128, H = 30, N = W * H, PREP = 14;
const T = { FLOOR: 0, ROCK: 1, WALL: 2, HULL: 3, SEAT: 4, CAR: 5, RAIL: 6, CANAL: 7, RUBBLE: 8, WINDOW: 9, ROOM: 10 };
const SOLID = new Uint8Array(16), OPAQUE = new Uint8Array(16), NOTHROW = new Uint8Array(16);
[T.ROCK, T.WALL, T.HULL, T.SEAT, T.RUBBLE, T.WINDOW].forEach(v => SOLID[v] = 1);
[T.ROCK, T.WALL, T.HULL].forEach(v => { OPAQUE[v] = 1; NOTHROW[v] = 1; });
NOTHROW[T.WINDOW] = 1;
const DIRS = [1, -1, W, -W];
const at = (x, y) => (y | 0) * W + (x | 0);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// 안전 구간: [기다림, 줄어드는 시간, 폭, 밖에 있을 때 초당 피해]
const ZONES = [[42, 18, 84, 2], [26, 16, 54, 4], [22, 14, 32, 7], [18, 12, 17, 11], [16, 10, 8, 16], [14, 10, 0, 24]];

class Sim {
  constructor(o = {}) {
    const seed = o.seed ?? (Math.random() * 1e9 | 0); this.seed = seed; this.rnd = mulberry(o.mapSeed ?? seed); this.duo = !!o.duo; this.duoWin = false; this.story = !!o.story; this.smap = this.story || !!o.smap; this.haz = new Uint8Array(N); this.wire = null; this.downed = null;
    this.time = 0; this.ev = []; this.feed = []; this.ents = []; this.picks = []; this.boxes = [];
    this.proj = []; this.rocks = []; this.pulse = 0; this.pulses = {}; this.pace = .1; this.gridT = 0;
    this.over = false; this.winner = null; this.dark = 0; this.sit = null; this.sitT = 30; this.sitBag = [];
    const f = () => new Float32Array(N);
    this.wet = f(); this.salt = f(); this.ice = f(); this.eth = f(); this.fire = f(); this.mg = f(); this.gas = f(); this.charge = f(); this.cDmg = f();
    this.cPulse = new Int32Array(N); this.fSrc = new Int16Array(N).fill(-1); this.na = new Int16Array(N).fill(-1);
    this.genMap(); if (o.mapSeed != null) this.rnd = mulberry(seed); this.spawn(o);
    const vx = 34 + this.rnd() * (W - 68) | 0;
    this.vent = this.near(vx, 21) || { x: vx + .5, y: 21.5 }; if (this.smap) this.vent = { x: this.cars[4].x1 + 1.5, y: 21.5 }; if (this.smap) for (let y = -3; y <= 3; y++) for (let x = -4; x <= 4; x++) { const i = at(this.vent.x + x, this.vent.y + y); if (this.t[i] === T.RUBBLE) this.t[i] = T.FLOOR; }
    this.zone = { L: 0, R: W, fromL: 0, fromR: W, toL: 0, toR: W, stage: 0, phase: 'wait', t: ZONES[0][0], dps: 2 };
    this.pickZone();
    // A* 작업 공간
    this.g = new Float32Array(N); this.from = new Int32Array(N); this.stamp = new Uint32Array(N); this.closed = new Uint32Array(N); this.tick = 0;
  }
  ri(a, b) { return a + (this.rnd() * (b - a + 1) | 0); }
  pick(a) { return a[this.rnd() * a.length | 0]; }

  // ── 지도 ──
  genMap() {
    const t = this.t = new Uint8Array(N).fill(T.ROCK); this.labels = []; this.cars = []; this.rooms = [];
    const set = (x, y, v) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) t[y * W + x] = v; };
    const rect = (x0, y0, x1, y1, v) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, v); };
    rect(2, 8, W - 3, 24, T.FLOOR);
    rect(2, 9, W - 3, 9, T.RAIL); rect(2, 11, W - 3, 11, T.RAIL);
    rect(2, 25, W - 3, 26, T.CANAL); rect(2, 27, W - 3, 27, T.FLOOR);
    for (let x = 5; x < W - 6; x += 7) rect(x, 24, x + 1, 24, T.WALL);
    // 위쪽 작업실
    const kinds = ['펌프실', '배전실', '자재 창고', '의무실', '관제실', '환기실'];
    let x = 3, k = this.ri(0, 5);
    while (x < W - 14) {
      const w = this.ri(10, 13);
      if (this.rnd() < .78) {
        rect(x, 2, x + w, 7, T.WALL); rect(x + 1, 3, x + w - 1, 6, T.ROOM);
        const d = x + this.ri(2, 3), e = x + w - this.ri(3, 4);
        rect(d, 7, d + 1, 7, T.ROOM); rect(e, 7, e + 1, 7, T.ROOM);
        const name = kinds[k++ % 6]; this.rooms.push({ x0: x + 1, x1: x + w - 1, y0: 3, y1: 6, name });
        this.labels.push({ x: x + w / 2 + .5, y: 4.9, s: name });
        if (name === '펌프실') for (let i = 0; i < 9; i++) this.wet[at(x + this.ri(2, w - 2), this.ri(3, 6))] = 9999;
      } else {
        rect(x, 5, x + w, 7, T.FLOOR);
        for (let i = 0; i < 5; i++) set(x + this.ri(0, w), this.ri(5, 6), T.RUBBLE);
      }
      x += w;
    }
    // 열차 8량
    const off = [0, 0, 1, 0, -1, 0, 1, 0], names = ['1호차', '2호차', '3호차', '카페칸', '5호차', '화물칸', '7호차', '8호차'];
    for (let c = 0; c < 8; c++) {
      const x0 = 4 + c * 15, y0 = 13 + off[c], x1 = x0 + 12, y1 = y0 + 6;
      rect(x0, y0, x1, y1, T.HULL); rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, T.CAR);
      for (let i = x0 + 4; i <= x0 + 8; i++) { set(i, y0, T.WINDOW); set(i, y1, T.WINDOW); }
      rect(x0 + 2, y0, x0 + 3, y0, T.CAR); rect(x0 + 9, y1, x0 + 10, y1, T.CAR);
      if (this.rnd() < .7) rect(x0 + 9, y0, x0 + 10, y0, T.CAR);
      if (this.rnd() < .7) rect(x0 + 2, y1, x0 + 3, y1, T.CAR);
      set(x0, y0 + 3, T.CAR); set(x1, y0 + 3, T.CAR);
      if (names[c] === '화물칸') for (let i = 0; i < 6; i++) set(x0 + this.ri(3, 9), this.pick([y0 + 1, y0 + 5]), T.RUBBLE);
      else if (names[c] === '카페칸') rect(x0 + 4, y0 + 2, x0 + 8, y0 + 2, T.SEAT);
      else for (let i = x0 + 4; i <= x0 + 8; i += 2) { set(i, y0 + 1, T.SEAT); set(i, y1 - 1, T.SEAT); }
      this.cars.push({ x0, y0, x1, y1, name: names[c] });
      this.labels.push({ x: x0 + 6.5, y: y0 + 3.6, s: names[c] });
    }
    // 무너진 양 끝과 잔해
    for (let i = 0; i < 46; i++) { const e = this.rnd() < .5, rx = e ? this.ri(2, 6) : this.ri(W - 7, W - 3); set(rx, this.ri(8, 27), T.RUBBLE); }
    for (let i = 0; i < 42; i++) { const rx = this.ri(9, W - 10), ry = this.pick([8, 10, 12, 21, 22, 23]); if (t[at(rx, ry)] === T.FLOOR) set(rx, ry, T.RUBBLE); }
    if (this.smap) { const c3 = this.cars[2], cf = this.cars[3]; for (const [x, y] of [[c3.x0 + 2, c3.y0], [c3.x0 + 3, c3.y0], [c3.x0 + 9, c3.y1], [c3.x0 + 10, c3.y1], [c3.x0 + 2, c3.y1], [c3.x0 + 3, c3.y1], [c3.x0, c3.y0 + 3], [c3.x1, c3.y0 + 3], [cf.x0 + 2, cf.y0], [cf.x0 + 3, cf.y0], [cf.x0 + 2, cf.y1], [cf.x0 + 3, cf.y1], [cf.x0, cf.y0 + 3]]) t[y * W + x] = T.HULL; for (let y = 8; y <= 27; y++) for (let x = cf.x0 + 1; x <= cf.x0 + 9; x++) if (t[y * W + x] === T.RUBBLE) t[y * W + x] = T.FLOOR; }
    // 닿을 수 없는 빈칸은 메운다
    const seen = new Uint8Array(N), q = [at(20, 10)]; if (SOLID[t[q[0]]]) t[q[0]] = T.FLOOR; seen[q[0]] = 1;
    while (q.length) { const i = q.pop(); for (const d of DIRS) if (!seen[i + d] && !SOLID[t[i + d]]) { seen[i + d] = 1; q.push(i + d); } }
    for (let i = 0; i < N; i++) if (!SOLID[t[i]] && !seen[i]) t[i] = T.ROCK;
  }
  walk(x, y) { return x > 0 && y > 0 && x < W && y < H && !SOLID[this.t[at(x, y)]]; }
  near(x, y) { for (let r = 0; r < 9; r++) for (let k = 0; k < 24; k++) { const X = x + this.ri(-r, r), Y = y + this.ri(-r, r); if (this.walk(X, Y)) return { x: X + .5, y: Y + .5 }; } return null; }
  freeIn(L = 3, R = W - 4) { for (let k = 0; k < 80; k++) { const x = this.ri(L | 0, R | 0), y = this.ri(3, 27); if (this.walk(x, y)) return { x: x + .5, y: y + .5 }; } return this.near((L + R) / 2 | 0, 21); }
  inCar(x, y) { return this.cars.some(c => x >= c.x0 && x < c.x1 + 1 && y >= c.y0 && y < c.y1 + 1); }

  rollItem() { const w = k => ITEMS[k].w || ITEMS[k].wb || 0; let s = 0; for (const k in ITEMS) s += w(k); let r = this.rnd() * s; for (const k in ITEMS) if ((r -= w(k)) < 0) return k; return 'water'; }
  drop(x, y, id, n) { const p = this.near(x | 0, y | 0); if (p) this.picks.push({ x: p.x, y: p.y, k: 'item', id, n: n ?? (ITEMS[id].pack || 1) }); }
  dropStone(x, y, id) { const p = this.near(x | 0, y | 0); if (p) this.picks.push({ x: p.x, y: p.y, k: 'stone', id }); }

  spawn(o) {
    const CAST = o.cast ? [['한겨울', null, 'float'], ['홍리안', 'bio', 'cold'], ['류시온', 'phys', 'stat'], ['고은채', 'chem', 'drop'], ['전시우', 'earth', 'mag']] : []; const names = NAMES.filter(v => !CAST.some(q => q[0] === v)); for (let i = names.length; i-- > 1;) { const j = this.rnd() * (i + 1) | 0;[names[i], names[j]] = [names[j], names[i]]; }
    for (let i = 0; i < 30; i++) {
      const c = this.cars[i === 0 ? this.ri(2, 5) : i % 8], p = this.near(this.ri(c.x0 + 2, c.x1 - 2), this.ri(c.y0 + 2, c.y1 - 2) + (i && i % 2 ? this.pick([-5, 5]) : 0));
      const club = i === 0 ? (o.club || 'chem') : (CAST[i] && CAST[i][1]) || CLUBS[i % 5].id;
      const e = {
        id: i, me: i === 0, name: CAST[i] ? CAST[i][0] : i === 0 ? '나' : names[i], club, x: p.x, y: p.y, vx: 0, vy: 0, kx: 0, ky: 0, dir: Math.PI / 2, hp: 100, alive: true, kills: 0,
        inv: [null, null, null, null, null, null], stone: null, act: 0, scd: 0, acd: 0, swing: 0, burn: 0, blind: 0, slow: 0, root: 0, walk: 0, lp: 0, hitT: 0, last: null, say: '', sayT: 0,
        hair: this.ri(0, 5), tone: this.ri(0, 2), look: this.rnd(), rocked: 0, dmg: 0,
        ai: { t: this.rnd() * .5, path: null, pi: 0, icd: 3 + this.rnd() * 5, skill: .35 + this.rnd() * .6, brave: this.rnd(), goal: null, box: 0, mode: '' },
        c: { mx: 0, my: 0, ax: p.x, ay: p.y + 1, atk: false, use: -1, pow: false },
      };
      if (!o.story) { for (const [id, n] of CLUBS.find(q => q.id === club).start) this.give(e, id, n); if (CAST[i] && CAST[i][2]) e.stone = CAST[i][2]; } e.mood = null; e.talk = 0; e.lookId = -1; e.pose = null; e.down = false; e.foe = 0; e.stun = 0;
      this.ents.push(e);
    }
    this.me = this.ents[0]; this.bot0 = !!o.auto; if (this.duo) { const q = this.near(this.me.x + 1 | 0, this.me.y | 0); if (q) { this.ents[1].x = q.x; this.ents[1].y = q.y; } }
    if (o.story) return;
    for (let i = 0; i < 84; i++) { const p = this.freeIn(); this.drop(p.x, p.y, this.rollItem()); }
    const cargo = this.cars[5]; for (const id of ['na', 'na', 'eth', 'mg', 'mg', 'salt', 'bat']) this.drop(this.ri(cargo.x0 + 2, cargo.x1 - 2), cargo.y0 + 3, id);
    for (const r of this.rooms) { const id = { '배전실': 'bat', '의무실': 'med', '자재 창고': 'eth', '펌프실': 'salt', '환기실': 'ext', '관제실': 'ball' }[r.name]; this.drop(this.ri(r.x0, r.x1), 4, id); if (this.rnd() < .5) this.drop(this.ri(r.x0, r.x1), 5, id); }
    const st = Object.keys(STONES); for (let i = 0; i < 14; i++) { const p = this.freeIn(); this.dropStone(p.x, p.y, st[i % 6]); }
    for (let i = 0; i < 13; i++) { const x0 = 6 + i * 9; const p = this.freeIn(x0, x0 + 8); if (p) this.boxes.push({ x: p.x, y: p.y, open: false, lock: 0 }); }
  }
  give(e, id, n) {
    let s = e.inv.find(v => v && v.id === id);
    if (s) { if (s.n >= 12) return false; s.n = Math.min(12, s.n + n); return true; }
    const i = e.inv.indexOf(null); if (i < 0) return false; e.inv[i] = { id, n }; return true;
  }
  has(e, id) { return e.inv.findIndex(v => v && v.id === id); }

  // ── 물리: 전기·불·가스 ──
  isWet(i) { return (this.t[i] === T.CANAL || this.wet[i] > 0) && this.ice[i] <= 0; }
  cond(i) { return this.isWet(i) || this.t[i] === T.RAIL; }
  los(x0, y0, x1, y1, tab = OPAQUE) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d * 3); if (!n) return true;
    for (let k = 1; k < n; k++) if (tab[this.t[at(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)]]) return false; return true;
  }
  note(id, src) { if (src && src.me) this.ev.push({ k: 'note', id }); }
  sfx(s, x, y, col = '#111', big = 1) { this.ev.push({ k: 'sfx', s, x, y, col, big }); }
  snd(n, x, y) { this.ev.push({ k: 'snd', n, x, y }); }

  conduct(x, y, range, dmg, src) {
    const s = at(x, y), p = ++this.pulse; this.pulses[p] = src;
    if (src && src.club === 'phys') dmg *= 1.3;
    const zap = (i, v) => { this.charge[i] = .45; this.cPulse[i] = p; this.cDmg[i] = v; if (this.gas[i] > .05) this.boomGas(i, src); };
    this.snd('zap', x, y); this.sfx('지지직', x, y, '#e8b900');
    if (!this.cond(s)) { zap(s, dmg * .6); for (const d of DIRS) if (!SOLID[this.t[s + d]]) zap(s + d, dmg * .35); return 1; }
    const seen = new Map([[s, 0]]), q = [s]; let h = 0, salted = 0;
    while (h < q.length && q.length < 200) {
      const i = q[h++], d = seen.get(i), sl = this.salt[i] > 0; if (sl) salted++;
      zap(i, dmg * (sl ? 1.4 : 1) * Math.pow(.95, d));
      if (d < range + (sl ? 4 : 0)) for (const o of DIRS) if (!seen.has(i + o) && this.cond(i + o)) { seen.set(i + o, d + 1); q.push(i + o); }
    }
    if (q.length > 3) this.note(salted > 2 ? 'salt' : 'wetshock', src);
    return q.length;
  }
  ignite(i, src, dur = 3.5, mg = 0) {
    if (SOLID[this.t[i]]) return; if (this.gas[i] > .05) return this.boomGas(i, src);
    if (this.isWet(i) && !mg) return;
    if (this.eth[i] > 0) { dur += 3; this.eth[i] = 0; this.note('eth', src); }
    if (this.fire[i] <= 0) this.fSrc[i] = src ? src.id : -1;
    this.fire[i] = Math.max(this.fire[i], dur); if (mg) this.mg[i] = 1;
  }
  boomGas(i0, src) {
    const seen = new Set([i0]), q = [i0]; let h = 0;
    while (h < q.length && q.length < 130) { const i = q[h++]; for (const d of DIRS) if (!seen.has(i + d) && this.gas[i + d] > .05) { seen.add(i + d); q.push(i + d); } }
    let cx = 0, cy = 0; for (const i of q) { this.gas[i] = 0; cx += i % W; cy += i / W | 0; if (this.rnd() < .25) this.ignite(i, src, 1.6); }
    cx = cx / q.length + .5; cy = cy / q.length + .5;
    for (const e of this.ents) if (e.alive && (seen.has(at(e.x, e.y)) || DIRS.some(d => seen.has(at(e.x, e.y) + d)))) { this.hurt(e, 52, src, 'gas'); this.push(e, e.x - cx, e.y - cy, 9); }
    for (const i of q) if (this.rnd() < .3) this.ev.push({ k: 'boom', x: i % W + .5, y: (i / W | 0) + .5, r: 1.2 });
    this.ev.push({ k: 'boom', x: cx, y: cy, r: 3 }); this.sfx('콰아앙', cx, cy, '#6fae3a', 1.8); this.snd('boom', cx, cy); this.note('gas', src);
  }
  explode(x, y, r, dmg, src, cause) {
    if (src && src.club === 'chem') r *= 1.2;
    this.ev.push({ k: 'boom', x, y, r }); this.snd('boom', x, y);
    for (const e of this.ents) { if (!e.alive) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < r + .3 && this.los(x, y, e.x, e.y)) { this.hurt(e, dmg * (1 - .55 * d / r), src, cause); this.push(e, e.x - x, e.y - y, 10); } }
    const R = Math.ceil(r); for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) {
      if (j * j + k * k > r * r) continue; const X = x + k, Y = y + j; if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) continue; const i = at(X, Y);
      if (this.wet[i] < 900) this.wet[i] *= .4; if (this.eth[i] > 0 || this.gas[i] > .05) this.ignite(i, src);
    }
  }
  push(e, dx, dy, f) { const d = Math.hypot(dx, dy) || 1; e.kx += dx / d * f; e.ky += dy / d * f; }

  blast(x, y, src) { this.sfx('펑!', x, y, '#2f8fdd', 1.5); this.note('na', src); this.explode(x, y, 2.5, 62, src, 'boom'); }
  splash(x, y, r, fn) { const R = Math.ceil(r); for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) if (j * j + k * k <= r * r + .3) { const X = x + k, Y = y + j; if (X > 0 && Y > 0 && X < W && Y < H) { const i = at(X, Y); if (!SOLID[this.t[i]] && this.los(x, y, X, Y, NOTHROW)) fn(i); } } }

  land(p) {
    const { x, y, src, id } = p, i = at(x, y);
    if (id === 'water') { this.splash(x, y, 1.7, i => { if (this.fire[i] > 0 && !this.mg[i]) this.fire[i] = 0; this.wet[i] = Math.max(this.wet[i], 20); this.eth[i] = 0; }); this.sfx('첨벙', x, y, '#2f8fdd'); this.snd('splash', x, y); }
    if (id === 'eth') { let hot = false; this.splash(x, y, 1.7, i => { if (this.fire[i] > 0) hot = true; if (!this.isWet(i)) this.eth[i] = 22; }); this.sfx('촤악', x, y, '#9a6bd6'); this.snd('splash', x, y); if (hot) this.ignite(i, src); }
    if (id === 'salt') {
      let n = 0, melt = 0; this.splash(x, y, 2.2, i => { if (this.ice[i] > 0) { this.ice[i] = 0; melt++; if (this.wet[i] < 12) this.wet[i] = 12; } if (this.isWet(i)) { this.salt[i] = 24; n++; } });
      // 이어진 물로 녹아 퍼진다
      const q = [i], seen = new Set(q); let h = 0; if (this.isWet(i)) while (h < q.length && q.length < 34) { const a = q[h++]; this.salt[a] = 24; for (const d of DIRS) if (!seen.has(a + d) && this.isWet(a + d)) { seen.add(a + d); q.push(a + d); } }
      this.sfx('사르르', x, y, '#4b8f9e'); if (melt) this.note('melt', src);
    }
    if (id === 'bat') this.conduct(x, y, 9, 34, src);
    if (id === 'na') { if (this.isWet(i)) this.blast(x, y, src); else { this.na[i] = src ? src.id : 0; this.sfx('데구르', x, y, '#6d7680', .7); } }
    if (id === 'mg') {
      this.ev.push({ k: 'flash', x, y }); this.sfx('번쩍', x, y, '#f06a1e', 1.3); this.snd('flash', x, y);
      for (const e of this.ents) if (e.alive && e !== src && Math.hypot(e.x - x, e.y - y) < 5 && this.los(x, y, e.x, e.y)) e.blind = 1.7;
      this.ignite(i, src, 5.5, 1); for (const d of DIRS) if (!SOLID[this.t[i + d]]) this.ignite(i + d, src, 3.2, 0);
    }
  }
  use(e, slot) {
    const s = e.inv[slot]; if (!s || e.icd > 0) return; const id = s.id;
    if (id === 'med' && e.hp >= 100) return;
    e.icd = .35; this.ev.push({ k: 'use', e, id });
    let dx = e.c.ax - e.x, dy = e.c.ay - e.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; e.dir = Math.atan2(dy, dx);
    const def = ITEMS[id];
    if (def.melee) { // 하키채: 앞을 크게 휘두른다 (닳지 않는다)
      e.icd = .7; e.swing = .25; this.snd('swing', e.x, e.y); this.ev.push({ k: 'swing', e, id });
      for (const o of this.ents) { if (!o.alive || o === e || o.down || this.pal(o, e)) continue; const a = o.x - e.x, b = o.y - e.y, q = Math.hypot(a, b); if (q < def.melee.r && (a * dx + b * dy) / (q || 1) > .35 && this.los(e.x, e.y, o.x, o.y, NOTHROW)) { this.hurt(o, def.melee.dmg, e, 'punch'); this.push(o, dx, dy, def.melee.push); this.sfx('퍽', o.x, o.y - .5, '#c69a5b'); this.snd('hit', o.x, o.y); } }
      return;
    }
    if (id === 'light') { this.ev.push({ k: 'lighter', e }); this.snd('flick', e.x, e.y); const X = e.x + dx * 1.1, Y = e.y + dy * 1.1, i = at(X, Y); if (this.eth[i] > 0 || this.gas[i] > .05) this.ignite(i, e, 3); return; }
    if (def.hit) { this.proj.push({ id, x: e.x + dx * .5, y: e.y + dy * .5, vx: dx * def.hit.v, vy: dy * def.hit.v, src: e, t: def.hit.t, fly: 1 }); this.snd('throw', e.x, e.y); this.ev.push({ k: 'throw', e, id, x: e.x + dx * 5, y: e.y + dy * 5 }); if (--s.n <= 0) e.inv[slot] = null; return; }
    if (id === 'med') { e.hp = Math.min(100, e.hp + (e.club === 'bio' ? 60 : 45)); this.sfx('+45', e.x, e.y - .5, '#1c9a5b'); this.snd('pick', e.x, e.y); }
    else if (id === 'ball') { this.proj.push({ id, x: e.x + dx * .5, y: e.y + dy * .5, vx: dx * 15, vy: dy * 15, src: e, t: .75 }); this.snd('shot', e.x, e.y); }
    else if (id === 'ext') {
      this.ev.push({ k: 'spray', x: e.x, y: e.y, a: e.dir }); this.snd('spray', e.x, e.y); this.sfx('치이익', e.x + dx * 1.6, e.y + dy * 1.6, '#444'); this.push(e, -dx, -dy, 6); this.note('recoil', e);
      for (const o of this.ents) { if (!o.alive || o === e) continue; const a = o.x - e.x, b = o.y - e.y, q = Math.hypot(a, b); if (q < 4 && (a * dx + b * dy) / (q || 1) > .7 && this.los(e.x, e.y, o.x, o.y)) { this.push(o, dx, dy, 15 - q * 2); this.hurt(o, 5, e, 'punch'); } }
      for (let r = .5; r < 4; r += .5) for (let w = -.5; w <= .5; w += .25) { const X = e.x + Math.cos(e.dir + w) * r, Y = e.y + Math.sin(e.dir + w) * r; if (!this.los(e.x, e.y, X, Y, NOTHROW)) continue; const i = at(X, Y); if (this.fire[i] > 0) { if (this.mg[i]) { this.fire[i] = 6; this.note('mg', e); for (const d of DIRS) this.ignite(i + d, e, 3, 0); } else this.fire[i] = 0; } this.gas[i] *= .3; }
    } else {
      let r = Math.min(d, 6.5), X = e.x, Y = e.y; for (let k = .25; k <= r; k += .25) { const a = e.x + dx * k, b = e.y + dy * k; if (NOTHROW[this.t[at(a, b)]]) break; X = a; Y = b; }
      this.proj.push({ id, x: X, y: Y, sx: e.x, sy: e.y, src: e, t: 0, dur: .18 + Math.hypot(X - e.x, Y - e.y) * .045 }); this.snd('throw', e.x, e.y); this.ev.push({ k: 'throw', e, id, x: X, y: Y });
    }
    if (--s.n <= 0) e.inv[slot] = null;
  }
  power(e) {
    if (!e.stone || e.scd > 0) return; const st = STONES[e.stone]; e.act = st.act; e.scd = st.cd; this.snd('power', e.x, e.y); this.ev.push({ k: 'power', e, id: e.stone });
    const dx = Math.cos(e.dir), dy = Math.sin(e.dir);
    if (e.stone === 'float') this.sfx('두둥(5cm)', e.x, e.y - .8, st.col, .9);
    if (e.stone === 'drop') this.sfx('퐁', e.x, e.y - .8, st.col);
    if (e.stone === 'echo') { this.sfx('위이잉', e.x, e.y - .8, st.col); e.echo = 4; }
    if (e.stone === 'mag') this.sfx('철컥', e.x, e.y - .8, st.col);
    if (e.stone === 'stat') this.conduct(clamp(e.x + dx * .9, 1, W - 2), clamp(e.y + dy * .9, 1, H - 2), 7, 22, e);
    if (e.stone === 'cold') {
      this.sfx('쩌적', e.x + dx, e.y + dy, st.col); let n = 0; const q = [], seen = new Set();
      for (let r = .5; r < 3.4; r += .5) for (let w = -.6; w <= .6; w += .3) { const i = at(e.x + Math.cos(e.dir + w) * r, e.y + Math.sin(e.dir + w) * r); if (!seen.has(i) && this.isWet(i) && this.salt[i] <= 0) { seen.add(i); q.push(i); } }
      let h = 0; while (h < q.length && q.length < 34) { const i = q[h++]; for (const d of DIRS) if (!seen.has(i + d) && this.isWet(i + d) && this.salt[i + d] <= 0) { seen.add(i + d); q.push(i + d); } }
      for (const i of q) { this.ice[i] = 7; n++; }
      for (const o of this.ents) if (o.alive && o !== e) { if (seen.has(at(o.x, o.y)) && !this.floating(o)) { o.root = 1.3; this.hurt(o, 8, e, 'punch'); } else if (Math.hypot(o.x - e.x - dx, o.y - e.y - dy) < 1.6) o.slow = 1.6; }
      if (n > 3) this.note('freeze', e);
    }
  }
  pal(a, b) { return this.duo && a && b && ((a.id === 0 && b.id === 1) || (a.id === 1 && b.id === 0)); }
  floating(e) { return e.stone === 'float' && e.act > 0; }
  shield(e) { return e.stone === 'drop' && e.act > 0; }

  hurt(e, v, src, cause, soft) {
    if (!e.alive || this.over || (!this.story && this.time < PREP)) return; if (this.story && e.id > 1 && !e.foe) return; if (src && src !== e && this.pal(src, e)) return;
    if (src && src !== e && src.me === false && e.me) v *= .8;
    if (src === e) v *= .6;
    if (cause === 'punch' && this.shield(e)) v *= .7;
    e.hp -= v; if (!soft) { e.hitT = .25; if (src && src !== e) src.dmg += v; }
    if (src && src !== e) e.last = { s: src, t: this.time };
    e.cause = cause;
    if (e.hp <= 0 && this.story) { e.hp = e.id <= 1 ? .01 : 1; if (e.foe) { e.foe = 0; e.down = true; e.mood = 'sorrow'; this.ev.push({ k: 'ko', e, x: e.x, y: e.y }); this.snd('die', e.x, e.y); return; } if (e.id <= 1 && !this.downed) { this.downed = e; this.ev.push({ k: 'down', e, cause }); } return; }
    if (e.hp <= 0) this.die(e, src && src !== e ? src : (e.last && this.time - e.last.t < 7 ? e.last.s : null), cause);
  }
  die(e, k, cause) {
    if (this.alive() <= 1) { e.hp = 1; return; }
    e.alive = false; e.rank = this.alive() + 1; e.killer = k; e.cause = cause; e.diedAt = this.time;
    if (k) { k.kills++; if (!k.me && this.rnd() < .5) this.say(k, this.pick(LINES.kill)); }
    this.feed.push({ k: k ? k.name : null, v: e.name, c: cause, t: this.time, mine: e.me || (k && k.me) });
    this.ev.push({ k: 'die', x: e.x, y: e.y, e }); this.snd('die', e.x, e.y);
    for (const s of e.inv) if (s) this.drop(e.x, e.y, s.id, s.n); if (e.stone) this.dropStone(e.x, e.y, e.stone);
    if (this.alive() === 1) { this.over = true; this.winner = this.ents.find(q => q.alive); this.winner.rank = 1; this.ev.push({ k: 'over' }); }
    else if (this.duo && this.alive() === 2 && this.ents[0].alive && this.ents[1].alive) { this.over = true; this.duoWin = true; this.winner = this.ents[0]; this.ents[0].rank = 1; this.ents[1].rank = 1; this.ev.push({ k: 'over' }); }
  }
  alive() { let n = 0; for (const e of this.ents) if (e.alive) n++; return n; }
  say(e, s) { e.say = s; e.sayT = 2.4; }

  // ── 한 걸음 ──
  step(dt, inp) {
    this.time += dt; const me = this.me;
    for (const e of this.ents) {
      if (!e.alive) continue;
      for (const k of ['acd', 'scd', 'act', 'swing', 'blind', 'slow', 'root', 'hitT', 'sayT', 'echo', 'talk']) if (e[k] > 0) e[k] -= dt; if (e.icd > 0) e.icd -= dt;
      if (e.me && !this.bot0) { if (inp) Object.assign(e.c, inp); } else if (this.story) this.sbot(e, dt); else this.bot(e, dt);
      const c = e.c; if (!e.me || c.aimed) e.dir = Math.atan2(c.ay - e.y, c.ax - e.x); else if (c.mx || c.my) e.dir = Math.atan2(c.my, c.mx);
      if (c.pow) this.power(e); if (c.use >= 0) this.use(e, c.use); if (c.atk) this.swing(e);
      c.pow = false; c.use = -1;
      this.move(e, dt); this.touch(e, dt);
    }
    // 감독: 생존자가 예정보다 빨리 줄면 봇들이 몸을 사린다 (한 판 4~5분 유지)
    if ((this.paceT = (this.paceT || 0) - dt) <= 0) { this.paceT = 1; const n = this.alive(), want = 2 + 28 * Math.pow(clamp(1 - (this.time - PREP) / 255, 0, 1), 1.25); this.pace = clamp(.42 + (n - want) / 7, .03, 1); }
    // 서로 밀어내기
    const L = this.ents; for (let i = 0; i < 30; i++) if (L[i].alive) for (let j = i + 1; j < 30; j++) if (L[j].alive) { const dx = L[j].x - L[i].x, dy = L[j].y - L[i].y, d = dx * dx + dy * dy; if (d < .36 && d > 1e-6) { const q = Math.sqrt(d), p = (.6 - q) * .5; this.shift(L[i], -dx / q * p, -dy / q * p); this.shift(L[j], dx / q * p, dy / q * p); } }
    this.projs(dt); this.gridT += dt; while (this.gridT > .1) { this.gridT -= .1; this.grid(.1); }
    this.zoneStep(dt); this.sitStep(dt);
    if (this.dark > 0) this.dark -= dt;
  }
  shift(e, dx, dy) { if (!this.block(e.x + dx, e.y)) e.x += dx; if (!this.block(e.x, e.y + dy)) e.y += dy; }
  block(x, y, r = .29) { const t = this.t; return SOLID[t[at(x - r, y - r)]] || SOLID[t[at(x + r, y - r)]] || SOLID[t[at(x - r, y + r)]] || SOLID[t[at(x + r, y + r)]]; }
  move(e, dt) {
    const i = at(e.x, e.y), fl = this.floating(e), ice = this.ice[i] > 0 && !fl, c = e.c; let mx = c.mx, my = c.my; const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
    let sp = 4.1; if (!e.me) sp *= .9; if (e.slow > 0) sp *= .55; if (e.root > 0) sp = 0; if (this.t[i] === T.CANAL && !fl && !ice) sp *= .75; if (e.me && e.quiz) sp *= .5;
    const grip = Math.min(1, (fl ? 3.5 : ice ? 1.6 : 16) * dt), kd = Math.exp(-dt * (fl ? 2.4 : ice ? 2 : 7));
    e.vx += (mx * sp - e.vx) * grip; e.vy += (my * sp - e.vy) * grip; e.kx *= kd; e.ky *= kd;
    const dx = (e.vx + e.kx) * dt, dy = (e.vy + e.ky) * dt, n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / .2) || 1;
    for (let k = 0; k < n; k++) { if (!this.block(e.x + dx / n, e.y)) e.x += dx / n; else { e.vx = 0; e.kx *= -.2; } if (!this.block(e.x, e.y + dy / n)) e.y += dy / n; else { e.vy = 0; e.ky *= -.2; } }
    e.walk += Math.hypot(e.vx, e.vy) * dt;
  }
  touch(e, dt) {
    const i = at(e.x, e.y), fl = this.floating(e), sh = this.shield(e);
    if (this.charge[i] > 0 && e.lp !== this.cPulse[i]) {
      e.lp = this.cPulse[i]; const src = this.pulses[e.lp] || null;
      if (fl) { this.note('float', e); this.sfx('무사!', e.x, e.y - .9, '#e65aa0', .8); }
      else { let v = this.cDmg[i]; if (sh) { v *= 1.6; e.act = 0; this.note('dropshock', e); } this.hurt(e, v, src, 'shock'); e.slow = Math.max(e.slow, .7); this.ev.push({ k: 'zap', x: e.x, y: e.y }); }
    }
    if (this.fire[i] > 0) { if (sh) this.note('dropfire', e); else { const s = this.fSrc[i]; e.bSrc = s >= 0 ? this.ents[s] : null; e.burn = 1.5; this.hurt(e, 13 * dt, e.bSrc, 'fire', true); } }
    if (e.burn > 0) { e.burn -= dt; if (sh || (this.isWet(i) && !fl)) e.burn = 0; else this.hurt(e, 7 * dt, e.bSrc, 'fire', true); }
    if (this.na[i] >= 0 && sh) { const s = this.ents[this.na[i]]; this.na[i] = -1; this.blast(e.x, e.y, s); }
    const z = this.zone; if (e.x < z.L || e.x > z.R) { this.hurt(e, z.dps * (e.club === 'bio' ? .5 : 1) * dt, null, 'co2', true); e.gasp = 1; if (!e.me && this.rnd() < dt * .08) this.say(e, this.pick(LINES.zone)); } else e.gasp = 0;
    if (!this.story || e.me) for (let k = this.picks.length; k--;) {
      const p = this.picks[k], d = Math.abs(p.x - e.x) + Math.abs(p.y - e.y);
      if (e.stone === 'mag' && e.act > 0 && p.k === 'item' && ITEMS[p.id].metal && d < 9 && d > .3) { p.x += (e.x - p.x) * dt * 3; p.y += (e.y - p.y) * dt * 3; }
      if (d > .75) continue;
      if (p.k === 'item') { if (this.give(e, p.id, p.n)) { this.picks.splice(k, 1); if (e.me) { this.ev.push({ k: 'got', id: p.id }); this.snd('pick', e.x, e.y); } } }
      else if (!e.stone) { e.stone = p.id; e.scd = 0; e.act = 0; this.picks.splice(k, 1); if (e.me) { this.ev.push({ k: 'stone', id: p.id }); this.snd('power', e.x, e.y); } }
    }
  }
  swapStone(e) { const k = this.picks.findIndex(p => p.k === 'stone' && Math.hypot(p.x - e.x, p.y - e.y) < 1.1); if (k < 0) return false; const p = this.picks[k], o = e.stone; e.stone = p.id; e.scd = 1; e.act = 0; if (o) p.id = o; else this.picks.splice(k, 1); this.ev.push({ k: 'stone', id: e.stone }); return true; }
  openBox(b, e) { b.open = true; this.sfx('딸깍', b.x, b.y, '#1c9a5b'); for (let i = 0; i < 3; i++) this.drop(b.x, b.y, this.pick(['na', 'bat', 'mg', 'med', 'ball', 'eth'])); if (this.rnd() < .45) this.dropStone(b.x, b.y, this.pick(Object.keys(STONES))); this.snd('power', b.x, b.y); }
  swing(e) {
    if (e.acd > 0 || e.root > 0) return; e.acd = e.me ? .5 : .85; e.swing = .2; this.snd('swing', e.x, e.y); this.ev.push({ k: 'swing', e });
    for (const o of this.ents) { if (!o.alive || o === e || this.pal(o, e)) continue; const dx = o.x - e.x, dy = o.y - e.y, d = Math.hypot(dx, dy); if (d < 1.35 && (dx * Math.cos(e.dir) + dy * Math.sin(e.dir)) / (d || 1) > .45 && this.los(e.x, e.y, o.x, o.y, NOTHROW)) { if (this.time >= PREP) { this.hurt(o, e.me ? 9 : 5, e, 'punch'); this.sfx('퍽', o.x, o.y - .5, '#111', .9); this.snd('hit', o.x, o.y); } this.push(o, dx, dy, 5); } }
  }
  projs(dt) {
    for (let k = this.proj.length; k--;) {
      const p = this.proj[k];
      if (p.id !== 'ball' && !p.fly) { p.t += dt; if (p.t >= p.dur) { this.proj.splice(k, 1); this.land(p); } continue; }
      p.t -= dt; const n = 4; let dead = p.t <= 0;
      for (let s = 0; s < n && !dead; s++) {
        p.x += p.vx * dt / n; p.y += p.vy * dt / n; if (NOTHROW[this.t[at(p.x, p.y)]]) { dead = true; break; }
        for (const o of this.ents) if (o.alive && o !== p.src && Math.hypot(o.x - p.x, o.y - p.y) < .42) {
          if (o.stone === 'mag' && o.act > 0) { const s2 = p.src; p.vx = (s2.x - o.x); p.vy = (s2.y - o.y); const q = Math.hypot(p.vx, p.vy) || 1; p.vx *= 15 / q; p.vy *= 15 / q; p.src = o; p.t = .8; this.sfx('팅', o.x, o.y - .6, '#d3362b'); this.note('mag', o); }
          else { const h = p.fly ? ITEMS[p.id].hit : null; this.hurt(o, h ? h.dmg : 16, p.src, 'ball'); if (!this.story || o.foe || o === this.me) this.push(o, p.vx, p.vy, h ? h.push : 3); this.snd('hit', o.x, o.y); this.sfx(p.id === 'bball' ? '텅!' : p.id === 'pen' ? '톡' : '퍽', o.x, o.y - .5, '#fff', .9); dead = true; } break;
        }
      }
      if (dead) { this.proj.splice(k, 1); if (p.fly) { const bx = clamp(p.x - p.vx * .03, 1, W - 2), by = clamp(p.y - p.vy * .03, 1, H - 2); if (ITEMS[p.id].hit.wet) { this.splash(bx, by, 1.9, i => { this.wet[i] = Math.max(this.wet[i], 40); }); this.ev.push({ k: 'smash', x: bx, y: by }); this.snd('smash', bx, by); this.sfx('쨍그랑', bx, by, '#7fd0a0'); } else this.drop(bx, by, p.id, 1); } }
    }
  }
  grid(dt) {
    const { wet, salt, ice, eth, fire, mg, gas, charge, na } = this;
    for (let i = W; i < N - W; i++) {
      if (wet[i] > 0 && wet[i] < 900) wet[i] -= dt; if (salt[i] > 0) salt[i] -= dt; if (ice[i] > 0) ice[i] -= dt; if (eth[i] > 0) eth[i] -= dt; if (charge[i] > 0) charge[i] -= dt;
      if (na[i] >= 0 && this.isWet(i)) { const s = this.ents[na[i]]; na[i] = -1; this.blast(i % W + .5, (i / W | 0) + .5, s); }
      if (gas[i] > 0) { gas[i] -= dt * .045; if (this.rnd() < .03) { const j = i + this.pick(DIRS); if (!SOLID[this.t[j]] && gas[j] < gas[i] * .6) { const m = (gas[i] + gas[j]) / 2; gas[i] = gas[j] = m; } } if (gas[i] < 0) gas[i] = 0; }
      if (fire[i] > 0) {
        fire[i] -= dt; if (this.isWet(i) && !mg[i]) { fire[i] = 0; continue; } if (fire[i] <= 0) { mg[i] = 0; continue; }
        const s = this.fSrc[i], src = s >= 0 ? this.ents[s] : null;
        for (const d of DIRS) { const j = i + d; if (gas[j] > .05) this.boomGas(j, src); else if (eth[j] > 0 && this.rnd() < .45) this.ignite(j, src); }
      }
    }
  }
  pickZone() {
    const z = this.zone, w = ZONES[z.stage][2]; z.fromL = z.L; z.fromR = z.R;
    const lo = Math.max(z.L, this.vent.x - w + 2), hi = Math.min(z.R - w, this.vent.x - 2); let L = w < 20 ? this.vent.x - w / 2 : lo + this.rnd() * Math.max(0, hi - lo);
    L = clamp(L, z.L, Math.max(z.L, z.R - w)); z.toL = L; z.toR = L + w; z.dps = ZONES[z.stage][3];
  }
  zoneStep(dt) {
    const z = this.zone; if (this.story || this.time < PREP) return; z.t -= dt;
    if (z.phase === 'shrink') { const f = clamp(1 - z.t / ZONES[z.stage][1], 0, 1); z.L = z.fromL + (z.toL - z.fromL) * f; z.R = z.fromR + (z.toR - z.fromR) * f; }
    if (z.t <= 0) {
      if (z.phase === 'wait') { z.phase = 'shrink'; z.t = ZONES[z.stage][1]; this.ev.push({ k: 'zone', stage: z.stage }); }
      else if (z.phase === 'shrink') { if (z.stage < ZONES.length - 1) { z.stage++; z.phase = 'wait'; z.t = ZONES[z.stage][0]; this.pickZone(); } else { z.phase = 'end'; z.t = 1e9; } }
    }
  }
  // ── 상황 ──
  sitStep(dt) {
    if (this.over) return;
    if (!this.sit && !this.story) { this.sitT -= dt; if (this.sitT <= 0) { if (!this.sitBag.length) this.sitBag = Object.keys(SITS).sort(() => this.rnd() - .5); this.startSit(this.sitBag.pop()); } }
    const s = this.sit; if (s) {
      s.t += dt;
      if (s.id === 'wire' && s.t > 4 && (s.p -= dt) <= 0) { s.p = .62; const y = this.rnd() < .5 ? 9 : 11, x = clamp(s.cx + this.ri(-6, 6), 3, W - 4); this.conduct(x + .5, y + .5, 9, 15, null); this.conduct(x + .5, 20 - y + .5, 9, 15, null); }
      if (s.id === 'quake') {
        if (s.t > 3.6 && !s.s) { s.s = 1; this.ev.push({ k: 'swave' }); this.snd('quake', s.cx, 15); }
        if (s.t > 3.6 && (s.p -= dt) <= 0 && s.rl.length) { s.p = .16; s.rl.shift().fall = 1.15; }
      }
      if (s.id === 'spill' && s.t > 4 && !s.s) { s.s = 1; for (let k = 0; k < 14; k++) this.ignite(at(s.c.x0 + this.ri(1, 11), s.c.y0 + this.ri(1, 5)), null); this.sfx('화르륵', s.c.x0 + 6, s.c.y0 + 3, '#f06a1e', 1.4); }
      if (s.t > s.dur) { if (s.id === 'quake' && this.me.alive && !this.me.rocked && Math.abs(this.me.x - s.cx) < 30) this.note('psw', this.me); this.sit = null; this.sitT = 15 + this.rnd() * 8; }
    }
    for (let k = this.rocks.length; k--;) {
      const r = this.rocks[k]; if (r.fall == null) continue; r.fall -= dt; if (r.fall <= 0) {
        this.rocks.splice(k, 1); this.ev.push({ k: 'rock', x: r.x, y: r.y }); this.snd('hit', r.x, r.y); if (this.rnd() < .4) this.sfx('쿵', r.x, r.y, '#111', 1.1);
        for (const e of this.ents) if (e.alive && Math.hypot(e.x - r.x, e.y - r.y) < 1.15) { if (e.me) e.rocked = 1; this.hurt(e, 36, null, 'rock'); e.slow = 1; }
        if (r.stone) this.dropStone(r.x, r.y, this.pick(Object.keys(STONES)));
      }
    }
  }
  startSit(id, cx0) {
    const z = this.zone, L = Math.max(z.L, z.toL - 6) + 2, R = Math.min(z.R, z.toR + 6) - 2; let cx = L + this.rnd() * Math.max(1, R - L);
    if (cx0 != null) cx = cx0; else if (this.me.alive && this.rnd() < .5) cx = clamp(this.me.x + (this.rnd() - .5) * 14, Math.min(L, R), Math.max(L, R));
    const s = this.sit = { id, t: 0, cx, dur: 11, p: 0 };
    if (id === 'leak') { const y = this.pick([10, 21, 16]); for (let k = 0; k < 6; k++) this.splash(clamp(cx + this.ri(-6, 6), 3, W - 4) + .5, y + this.ri(-2, 2) + .5, 2.6, i => { this.wet[i] = Math.max(this.wet[i], 26 + this.rnd() * 6); }); s.dur = 8; }
    if (id === 'gas') { const p = this.near(cx | 0, this.pick([5, 10, 16, 21])) || { x: cx, y: 10 }; const q = [at(p.x, p.y)], seen = new Set(q); let h = 0; while (h < q.length && q.length < 74) { const i = q[h++]; this.gas[i] = 1; for (const d of DIRS) if (!seen.has(i + d) && !SOLID[this.t[i + d]] && this.rnd() < .85) { seen.add(i + d); q.push(i + d); } } s.dur = 16; s.cx = p.x; }
    if (id === 'quake') {
      this.me.rocked = 0; s.rl = []; for (let k = 0; k < 30; k++) { const x = clamp(cx + (this.rnd() - .5) * 34, 3, W - 4), y = this.pick([4, 5, 8, 9, 10, 11, 12, 21, 22, 23, 26]) + .5; if (this.walk(x, y) && !this.inCar(x, y)) { const r = { x, y, fall: null, stone: s.rl.length < 3 }; s.rl.push(r); this.rocks.push(r); } } s.dur = 10; s.rl.sort(() => this.rnd() - .5);
    }
    if (id === 'dark') { this.dark = 18; s.dur = 18; }
    if (id === 'spill') { const c = this.cars.reduce((a, b) => Math.abs(b.x0 + 6 - cx) < Math.abs(a.x0 + 6 - cx) ? b : a); s.c = c; s.cx = c.x0 + 6; for (let y = c.y0 + 1; y < c.y1; y++) for (let x = c.x0 + 1; x < c.x1; x++) if (this.rnd() < .8 && !SOLID[this.t[y * W + x]] && !this.isWet(y * W + x)) this.eth[y * W + x] = 16; s.dur = 10; }
    this.ev.push({ k: 'sit', id, cx: s.cx });
  }
  sight(e) { return this.dark > 0 ? 4.2 + 3.6 * (1 - this.dark / 18) : 10.5; }

  // ── 봇 ──
  danger(i, e) {
    let d = 0; if (this.fire[i] > 0 && !(e && this.shield(e))) d += 3; if (this.charge[i] > 0) d += 3; if (this.haz[i]) d += 3;
    const x = i % W, y = i / W | 0, z = this.zone, s = this.sit; if (x < z.L + .5 || x > z.R - .5) d += .6;
    if (this.na[i] >= 0) d += .5; if (this.eth[i] > 0) d += s && s.id === 'spill' ? 2 : .4; if (this.gas[i] > .05) d += .5;
    if (s && s.id === 'wire' && Math.abs(x - s.cx) < 16 && this.cond(i)) d += 2;
    if (this.rocks.length) for (const r of this.rocks) if (r.fall != null && Math.abs(r.x - x - .5) < 1.6 && Math.abs(r.y - y - .5) < 1.6) { d += 2.5; break; }
    return d;
  }
  findPath(sx, sy, tx, ty, e, max = 1300) {
    const s = at(sx, sy), goal = at(tx, ty); if (s === goal) return [[tx, ty]]; if (SOLID[this.t[goal]]) return null;
    const T0 = ++this.tick, { g, from, stamp, closed, t } = this, gx = tx | 0, gy = ty | 0, hp = [], hf = [];
    const h = i => { const dx = Math.abs(i % W - gx), dy = Math.abs((i / W | 0) - gy); return Math.max(dx, dy) + .41 * Math.min(dx, dy); };
    const up = (i, f) => { let k = hp.length; hp.push(i); hf.push(f); while (k) { const p = k - 1 >> 1; if (hf[p] <= f) break; hp[k] = hp[p]; hf[k] = hf[p]; k = p; } hp[k] = i; hf[k] = f; };
    const pop = () => { const r = hp[0], li = hp.pop(), lf = hf.pop(), n = hp.length; if (n) { let k = 0; for (; ;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; hp[k] = hp[c]; hf[k] = hf[c]; k = c; } hp[k] = li; hf[k] = lf; } return r; };
    g[s] = 0; stamp[s] = T0; from[s] = -1; up(s, h(s)); let best = s, bh = h(s), n = 0;
    while (hp.length && n++ < max) {
      const i = pop(); if (closed[i] === T0) continue; closed[i] = T0; if (i === goal) { best = i; break; } const hi = h(i); if (hi < bh) { bh = hi; best = i; }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const j = i + dx + dy * W; if (SOLID[t[j]] || closed[j] === T0) continue; if (dx && dy && (SOLID[t[i + dx]] || SOLID[t[i + dy * W]])) continue;
        const c = g[i] + (dx && dy ? 1.41 : 1) + this.danger(j, e) * 4; if (stamp[j] !== T0 || c < g[j]) { stamp[j] = T0; g[j] = c; from[j] = i; up(j, c + h(j)); }
      }
    }
    const out = []; for (let i = best; i !== -1; i = from[i]) out.push([i % W + .5, (i / W | 0) + .5]); out.reverse(); if (best === goal) out[out.length - 1] = [tx, ty]; return out;
  }
  go(b, x, y) { b.ai.path = this.findPath(b.x, b.y, x, y, b); b.ai.pi = 1; }
  safeNear(b) { const s = at(b.x, b.y), seen = new Set([s]), q = [[s, 0]]; let h = 0; while (h < q.length) { const [i, d] = q[h++]; if (d && this.danger(i, b) < .4) return i; if (d < 8) for (const o of DIRS) if (!seen.has(i + o) && !SOLID[this.t[i + o]]) { seen.add(i + o); q.push([i + o, d + 1]); } } return -1; }

  bot(b, dt) {
    const a = b.ai, c = b.c; a.t -= dt; a.icd -= dt; c.atk = false;
    if (b.blind > 0) { c.mx = Math.cos(b.look * 9 + this.time * 3); c.my = Math.sin(b.look * 7 + this.time * 3); return; }
    if (a.t <= 0) { a.t = .22 + (1 - a.skill) * .3; this.think(b); }
    const f = a.foe; if (f && f.alive && a.mode === 'fight') { const d = Math.hypot(f.x - b.x, f.y - b.y); c.ax = f.x; c.ay = f.y; if (d < 1.2 && this.time > PREP) { c.atk = true; } }
    let mx = 0, my = 0; const p = a.path;
    if (p && a.pi < p.length) {
      let [x, y] = p[a.pi]; if (Math.hypot(x - b.x, y - b.y) < .3) { a.pi++; if (a.pi < p.length)[x, y] = p[a.pi]; }
      mx = x - b.x; my = y - b.y; const m = Math.hypot(mx, my) || 1; mx /= m; my /= m;
      if (a.mode !== 'fight') { c.ax = b.x + mx; c.ay = b.y + my; }
    }
    if (a.mode === 'fight' && f && Math.hypot(f.x - b.x, f.y - b.y) < .95) { const s = b.look > .5 ? 1 : -1; mx = -(f.y - b.y) * s * .7; my = (f.x - b.x) * s * .7; }
    c.mx = mx; c.my = my;
    if (a.stuck == null) a.stuck = 0; if ((mx || my) && Math.hypot(b.vx, b.vy) < .4) { a.stuck += dt; if (a.stuck > .6) { a.stuck = 0; a.goal = null; a.path = null; } } else a.stuck = 0;
  }
  sbot(b, dt) {
    const a = b.ai, c = b.c, s = a.s || (a.s = { mode: 'stay' }); a.t -= dt; c.atk = false; c.mx = c.my = 0; s.blocked = false;
    if (b.down) return;
    if (b.stun > 0) { b.stun -= dt; if (b.stun <= 0) b.pose = null; return; }
    if (this.ice[at(b.x, b.y)] > 0 && b.foe) { b.stun = 2.4; b.pose = 'crouch'; b.vx *= 1.8; b.vy *= 1.8; this.hurt(b, 34, this.me, 'punch'); this.ev.push({ k: 'slip', e: b, x: b.x, y: b.y }); this.sfx('미끌!', b.x, b.y - .6, '#6cc5de', 1.2); return; }
    if (b.foe) { const o = this.me, dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy); if (d < 12) { s.mode = 'goto'; s.x = o.x - dx / (d || 1) * .5; s.y = o.y - dy / (d || 1) * .5; s.keep = .55; s.moving = true; b.shoveT = (b.shoveT || 0) - dt; if (d < 1.15 && b.shoveT <= 0) { b.shoveT = 1.5; b.swing = .2; this.ev.push({ k: 'swing', e: b }); this.push(o, dx, dy, 7); this.hurt(o, 7, b, 'punch'); this.snd('hit', o.x, o.y); } } }
    else if (b.id === 1) { b.shoveT = (b.shoveT || 0) - dt; if (b.shoveT <= 0) for (const o of this.ents) if (o.foe && !o.down && Math.hypot(o.x - b.x, o.y - b.y) < 1.5) { b.shoveT = 1.6; b.swing = .2; this.ev.push({ k: 'swing', e: b }); this.push(o, o.x - b.x, o.y - b.y, 9); this.hurt(o, 14, this.me, 'punch'); this.sfx('퍽', o.x, o.y - .5, '#ff7aa2'); this.snd('hit', o.x, o.y); break; } }
    let tx = null, ty = null, keep = 0;
    if (s.mode === 'follow') { const o = this.ents[s.who || 0]; tx = o.x; ty = o.y; keep = s.keep || 1.7; } else if (s.mode === 'goto') { tx = s.x; ty = s.y; keep = s.keep || .4; }
    if (tx != null) {
      const d = Math.hypot(tx - b.x, ty - b.y);
      if (d > keep + (s.moving ? 0 : .7)) {
        s.moving = true; if (a.t <= 0 || !a.path) { a.t = .4; this.go(b, tx, ty); }
        const p = a.path;
        if (p && a.pi < p.length) {
          let [x, y] = p[a.pi]; if (Math.hypot(x - b.x, y - b.y) < .3) { a.pi++; if (a.pi < p.length)[x, y] = p[a.pi]; }
          const ni = at(x, y), bad = this.haz[ni] || this.fire[ni] > 0 || this.charge[ni] > 0, here = at(b.x, b.y), inBad = this.haz[here] || this.charge[here] > 0;
          if (a.pi < p.length && (!bad || inBad || this.floating(b))) { let mx = x - b.x, my = y - b.y; const q = Math.hypot(mx, my) || 1; c.mx = mx / q; c.my = my / q; c.ax = b.x + c.mx; c.ay = b.y + c.my; } else if (bad) s.blocked = true;
        }
      } else { s.moving = false; a.path = null; if (s.mode === 'goto') { s.mode = 'stay'; s.arrived = true; } }
    }
    if (s.aim) { c.ax = s.aim.x; c.ay = s.aim.y; }
    else if (!(c.mx || c.my)) { const o = b.lookId >= 0 ? this.ents[b.lookId] : s.mode === 'follow' ? this.ents[s.who || 0] : null; if (o && o !== b) { c.ax = o.x; c.ay = o.y; } else { c.ax = b.x + Math.cos(b.dir) * 2; c.ay = b.y + Math.sin(b.dir) * 2; } }
    if (c.ax === b.x && c.ay === b.y) c.ax += .01;
  }
  think(b) {
    const a = b.ai, i = at(b.x, b.y), z = this.zone, prep = this.time < PREP, D = this.danger(i, b);
    if (prep && this.rnd() < .03) this.say(b, this.pick(LINES.prep));
    // 1) 위험하면 피한다
    if (D >= 2) { if (b.stone === 'float' && b.scd <= 0 && this.cond(i)) b.c.pow = true; if (b.stone === 'drop' && b.scd <= 0 && this.fire[i] > 0) b.c.pow = true; const s = this.safeNear(b); if (s >= 0 && (this.rnd() < a.skill + .3)) { a.mode = 'dodge'; this.go(b, s % W + .5, (s / W | 0) + .5); return; } }
    if (this.sit && this.sit.id === 'quake' && this.sit.t < 5 && !this.inCar(b.x, b.y) && Math.abs(b.x - this.sit.cx) < 18 && a.skill > .55) { const c = this.cars.reduce((p, q) => Math.abs(q.x0 + 6 - b.x) < Math.abs(p.x0 + 6 - b.x) ? q : p); a.mode = 'dodge'; this.go(b, c.x0 + 6.5, c.y0 + 3.5); return; }
    // 2) 가장 가까운 상대
    let foe = null, fd = 99; const sg = Math.min(8.5, this.sight(b)); for (const o of this.ents) if (o.alive && o !== b && !this.pal(o, b)) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < fd && d < sg && this.los(b.x, b.y, o.x, o.y)) { fd = d; foe = o; } }
    const med = this.has(b, 'med'); if (b.hp < 58 && med >= 0 && (!foe || fd > 3 || b.hp < 32) && !(b.icd > 0)) b.c.use = med;
    // 3) 공기가 있는 곳으로
    const m = 1.5, tl = z.phase === 'shrink' || z.t < 9 ? z.toL : z.L, tr = z.phase === 'shrink' || z.t < 9 ? z.toR : z.R;
    if ((b.x < tl + m || b.x > tr - m) && z.stage < 6 && !prep && (!foe || fd > 2 || b.x < z.L || b.x > z.R)) {
      if (a.mode !== 'zone' || !a.path || a.pi >= a.path.length) { const L = Math.min(tl + m, (tl + tr) / 2), R = Math.max(tr - m, (tl + tr) / 2), x = clamp(b.x, L, R) + (b.x < L ? 1 : -1) * this.rnd() * Math.min(6, (R - L) / 2), p = this.near(x | 0, clamp(b.y | 0, 8, 23)); if (p) this.go(b, p.x, p.y); } a.mode = 'zone'; if (foe) this.fight(b, foe, fd, true); return;
    }
    // 4) 싸움
    // 초반엔 서로 눈치만 본다. 시간이 갈수록 대담해진다
    const will = prep ? 0 : this.pace * (.4 + a.brave * .8), hit = b.last && this.time - b.last.t < 2.5 && b.last.s.alive && (this.pace > .3 || a.brave > .8);
    if (foe && !prep && (fd < 7.8 * will - .2 || hit)) {
      if (b.hp < 25 + 45 * (1 - will) && foe.hp > b.hp - 10 * (1 - will) && a.brave < .85 && z.stage < 5) { const dx = b.x - foe.x, dy = b.y - foe.y, d = fd || 1; const p = this.near(clamp(b.x + dx / d * 7, z.L + 2, z.R - 2) | 0, clamp(b.y + dy / d * 5, 3, 27) | 0); a.mode = 'flee'; a.wary = this.time + 6; if (p && (!a.path || a.pi >= a.path.length)) this.go(b, p.x, p.y); if (this.rnd() < .05) this.say(b, this.pick(LINES.low)); this.fight(b, foe, fd, true); return; }
      a.mode = 'fight'; a.foe = foe; if (this.rnd() < .025) this.say(b, this.pick(LINES.fight)); this.fight(b, foe, fd, false); return;
    }
    // 5) 줍기, 돌아다니기 (멀리 보이는 상대에게는 과학으로 견제한다)
    if (foe && !prep && fd > 2.2 && this.rnd() < will * .5) this.fight(b, foe, fd, true);
    if (a.path && a.pi < a.path.length && (a.mode === 'loot' || a.mode === 'roam') && this.rnd() < .9) return;
    if (this.duo && b.id === 1 && this.me.alive) { const dm = Math.hypot(this.me.x - b.x, this.me.y - b.y); if (dm > 4.5) { a.mode = 'roam'; const q = this.near(this.me.x + this.ri(-2, 2) | 0, this.me.y + this.ri(-2, 2) | 0); if (q) { this.go(b, q.x, q.y); return; } } }
    let best = null, bd = 13; const full = !b.inv.includes(null);
    for (const p of this.picks) { if (p.k === 'stone' ? b.stone : full && this.has(b, p.id) < 0) continue; if (p.x < z.L || p.x > z.R) continue; const d = Math.hypot(p.x - b.x, p.y - b.y) * (p.k === 'stone' ? .6 : 1); if (d < bd) { bd = d; best = p; } }
    for (const q of this.boxes) if (!q.open) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (d < 1) { if ((a.box += .3) > 4) { a.box = 0; this.openBox(q, b); } b.c.mx = b.c.my = 0; a.path = null; return; } if (a.skill > .7 && d < bd) { bd = d; best = q; } }
    if (best) { a.mode = 'loot'; this.go(b, best.x, best.y); if (a.path && a.path.length < 2 && bd > 1) best = null; }
    if (!best) { a.mode = 'roam'; const L = Math.max(z.L, z.toL) + 1, R = Math.min(z.R, z.toR) - 1; const p = this.freeIn(clamp(b.x - 16, Math.min(L, R), Math.max(L, R)), clamp(b.x + 16, Math.min(L, R), Math.max(L, R))); if (p) this.go(b, p.x, p.y); }
  }
  fight(b, f, d, run) {
    const a = b.ai, c = b.c, fi = at(f.x, f.y), bi = at(b.x, b.y), wet = this.isWet(fi), myWet = this.cond(bi), jit = () => (this.rnd() - .5) * 2.2 * (1 - a.skill);
    c.ax = f.x + jit(); c.ay = f.y + jit();
    if (b.stone && b.scd <= 0 && this.rnd() < a.skill * .5) { const s = b.stone; if ((s === 'cold' && wet && d < 3.4) || (s === 'stat' && ((wet && !myWet && d < 2.2) || d < 1.2)) || (s === 'drop' && d < 2) || (s === 'mag' && this.has(f, 'ball') >= 0) || (s === 'float' && wet && myWet)) { c.pow = true; c.ax = f.x; c.ay = f.y; } }
    if (a.icd <= 0 && !(b.icd > 0) && this.los(b.x, b.y, f.x, f.y, NOTHROW)) {
      const h = id => this.has(b, id); let u = -1;
      if (wet && d > 2.9 && h('na') >= 0) u = h('na'); else if (this.cond(fi) && !myWet && d < 6.5 && h('bat') >= 0) u = h('bat'); else if (d > 1.4 && d < 5 && !myWet && h('bat') >= 0 && h('water') < 0 && this.rnd() < .4) u = h('bat');
      else if (wet && h('salt') >= 0 && h('bat') >= 0 && this.salt[fi] <= 0 && this.rnd() < .4) u = h('salt');
      else if (!wet && d > 2.4 && d < 6.5 && h('water') >= 0 && (h('na') >= 0 || h('bat') >= 0 || b.stone === 'stat')) { u = h('water'); a.icd = -1; }
      else if ((this.eth[fi] > 0 || this.gas[fi] > .05) && d > 2 && this.gas[bi] <= 0 && h('mg') >= 0) u = h('mg'); else if (d > 2.2 && h('eth') >= 0 && h('mg') >= 0) u = h('eth');
      else if (d < 2.3 && h('stick') >= 0) u = h('stick'); else if (d > 1.7 && h('ball') >= 0) u = h('ball'); else if (d > 1.6 && d < 6.5 && ['base', 'bball', 'comp', 'ruler', 'bottle', 'pen'].some(k => h(k) >= 0)) u = h(['base', 'bball', 'comp', 'ruler', 'bottle', 'pen'].find(k => h(k) >= 0)); else if (d < 2.6 && h('ext') >= 0 && (run || this.rnd() < .3)) u = h('ext'); else if (d > 2.4 && h('mg') >= 0 && this.rnd() < .25) u = h('mg');
      if (u >= 0) { c.use = u; const id = b.inv[u].id; a.icd = id === 'water' || id === 'eth' ? .5 : id === 'ball' || ITEMS[id].hit || ITEMS[id].melee ? 1.1 + (1 - a.skill) * 1.2 : 1.2 + (1 - a.skill) * 1.4; if (this.rnd() < .12 && LINES[b.club]) this.say(b, this.pick(LINES[b.club])); }
    }
    if (!run) {
      // 던질 것이 있으면 거리를 유지한다
      const armed = ['na', 'bat', 'ball', 'mg', 'eth', 'base', 'bball', 'comp', 'ruler', 'pen'].some(id => this.has(b, id) >= 0);
      if (armed && a.skill > .4 && a.icd < 1.2 && d > 2.2 && d < 6) { a.path = null; return; }
      const D = this.danger(fi, b); if (D < 2) this.go(b, f.x, f.y); else a.path = null;
    }
  }
}
if (typeof module !== 'undefined') module.exports = { Sim, W, H, T, PREP, SOLID, OPAQUE, NOTHROW, ZONES };
