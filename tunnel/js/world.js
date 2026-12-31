// 고정된 세계: 터널 껍데기, 바닥, 선로, 수로, 기둥, 잔해, 머리 위 구조물, 표지, 고정 조명, 구운 조명, heightAt.
// 열차(world_train.js)와 방(world_rooms.js)은 다른 담당이 짓고, 여기서 불러 붙인다(없으면 임시 상자).
// 모든 고정 지오메트리는 재질 × X 방향 16칸 덩어리로 합친다(시야 밖 덩어리는 안 그린다).
import { THREE, BufferGeometryUtils } from './lib.js';
import { G, M, m, clamp, hash } from './const.js';
import { getAnchors } from './anchors.js';

const CH = 16;                         // 덩어리 폭(칸)
const X0 = 2, X1 = 126;                // 본선 x 범위
const ZN = 8, ZS = 24.5, ZB = 28;      // 북벽, 아치 남쪽 발, 수로 칸 남벽
const SPR = m(3.3), CROWN = m(8.0);    // 아치가 시작하는 높이, 천장 꼭대기
const ZC = (ZN + ZS) / 2, AH = (ZS - ZN) / 2, AV = CROWN - SPR;
const BEAM_B = m(2.85), BEAM_T = m(3.6), BAY_H = m(3.25);
const CANAL_D = m(0.45), WATER_Y = -m(0.17), BANK = 0.4;
const TA = 10.5;                       // 빈 선로 중심 z (RAIL 줄 9, 11 사이)
const DADO = m(1.15);
// 텍스처 한 장이 덮는 길이(월드 단위)
const TILE = { lining: m(4), concrete: m(3), floor: m(3), ballast: m(2), rock: m(3), metal: m(1), paint: m(2) };
const AMBER = 0xffa244, COLD = 0xcfe3ff, GREEN = 0x49ffa0;

// ── 작은 잡음 ──
const sm = t => t * t * (3 - 2 * t);
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
const fbm = (x, y) => vnoise(x, y) * .55 + vnoise(x * 2.1 + 9, y * 2.1 + 4) * .3 + vnoise(x * 4.3 + 3, y * 4.3 + 7) * .15;
const archY = z => SPR + AV * Math.sqrt(Math.max(0, 1 - ((z - ZC) / AH) ** 2));

export async function createWorld(engine, sim, { onProgress } = {}) {
  const { W, H, T } = G, tex = engine.tex;
  const group = new THREE.Group(); group.name = 'world'; engine.scene.add(group);
  const tick = async (f, s) => { try { onProgress && onProgress(f, s); } catch { } await new Promise(r => setTimeout(r)); };
  const tAt = (x, z) => (x < 0 || z < 0 || x >= W || z >= H) ? T.ROCK : sim.t[(z | 0) * W + (x | 0)];
  const env = { los: (a, b, c, d) => sim.los(a, b, c, d), M, m, tileAt: tAt };
  const inCar = (x, z) => sim.cars.some(c => x >= c.x0 && x <= c.x1 && z >= c.y0 && z <= c.y1);
  let anchors = {}; try { anchors = getAnchors(sim); } catch (e) { console.warn('[world] anchors', e); }
  await tick(.02, '터널을 짓는 중');

  // ── 다른 담당의 부분 ──
  async function sub(load, fn, label) {
    try { const mod = await load(); if (typeof mod[fn] !== 'function') throw new Error(fn + ' 없음'); const r = await mod[fn](engine, sim, env); if (!r || !Array.isArray(r.meshes)) throw new Error('반환값에 meshes 가 없다'); return r; }
    catch (e) { console.warn(`[world] ${label} 을(를) 못 썼다 → 임시 상자로 대신한다: ` + (e && e.message || e)); return null; }
  }
  let train = await sub(() => import('./world_train.js'), 'buildTrain', 'world_train.js'); await tick(.12, '열차를 세우는 중');
  let rooms = await sub(() => import('./world_rooms.js'), 'buildRooms', 'world_rooms.js'); await tick(.2, '작업실을 짓는 중');

  // ═════════ 지오메트리 모으기 ═════════
  const buckets = new Map(), GLOBAL = { lens0: 1, lens1: 1, lens2: 1, puddle: 1 };
  let HI = 0, CR = 1, CG = 1, CB = 1;      // HI: 머리 위 구조물(열차에 가리지 않는다), C*: 지금 정점 색
  const tint = (r, g = r, b = r) => { CR = r; CG = g; CB = b; };
  function bk(key, x) { const c = GLOBAL[key] ? 0 : clamp(Math.floor(x / CH), 0, 7), k = key + '|' + HI + '|' + c; let b = buckets.get(k); if (!b) buckets.set(k, b = { key, c, hi: HI, p: [], n: [], u: [], c3: [], i: [] }); return b; }
  const grid = (b, base, nu, nv) => { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, c = a + nu + 1; b.i.push(a, a + 1, c, a + 1, c + 1, c); } };
  // 평면 조각: o + u·s + v·t. 법선 = u × v. UV 는 월드 좌표를 재질 타일 크기로 나눈 것.
  function quad(key, ox, oy, oz, ux, uy, uz, vx, vy, vz, nu = 1, nv = 1, tile = TILE[key] || 1) {
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const b = bk(key, ox + (ux + vx) * .5), base = b.p.length / 3, ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const s = i / nu, t = j / nv, x = ox + ux * s + vx * t, y = oy + uy * s + vy * t, z = oz + uz * s + vz * t;
      b.p.push(x, y, z); b.n.push(nx, ny, nz); b.c3.push(CR, CG, CB);
      if (ay >= ax && ay >= az) b.u.push(x / tile, -z / tile); else if (az >= ax) b.u.push(x / tile, y / tile); else b.u.push(z / tile, y / tile);
    }
    grid(b, base, nu, nv);
  }
  // 상자. faces: x X y Y z Z (소문자 = 음의 방향 면). seg > 0 이면 그 길이마다 나눈다(구운 조명이 고르게 먹도록).
  function box(key, x0, y0, z0, x1, y1, z1, faces = 'xXYzZ', seg = 0, tile) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, n = l => seg ? Math.max(1, Math.ceil(l / seg - .01)) : 1, nx = n(dx), ny = n(dy), nz = n(dz);
    if (faces.includes('Y')) quad(key, x0, y1, z0, 0, 0, dz, dx, 0, 0, nz, nx, tile);
    if (faces.includes('y')) quad(key, x0, y0, z0, dx, 0, 0, 0, 0, dz, nx, nz, tile);
    if (faces.includes('Z')) quad(key, x0, y0, z1, dx, 0, 0, 0, dy, 0, nx, ny, tile);
    if (faces.includes('z')) quad(key, x0, y0, z0, 0, dy, 0, dx, 0, 0, ny, nx, tile);
    if (faces.includes('X')) quad(key, x1, y0, z0, 0, dy, 0, 0, 0, dz, ny, nz, tile);
    if (faces.includes('x')) quad(key, x0, y0, z0, 0, 0, dz, 0, dy, 0, nz, ny, tile);
  }
  // 곡면: pos(i, j, out) 을 격자로 찍고 법선은 이웃 차분으로. 격자 밖(-1, n+1)도 부르므로 이음매가 매끄럽다.
  function surf(key, nu, nv, pos, uvf, colf) {
    const w = nu + 3, P = new Float32Array(w * (nv + 3) * 3), o = [0, 0, 0];
    for (let j = -1; j <= nv + 1; j++) for (let i = -1; i <= nu + 1; i++) { pos(i, j, o); const k = ((j + 1) * w + i + 1) * 3; P[k] = o[0]; P[k + 1] = o[1]; P[k + 2] = o[2]; }
    const b = bk(key, P[(((nv >> 1) + 1) * w + (nu >> 1) + 1) * 3]), base = b.p.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const k = ((j + 1) * w + i + 1) * 3, kl = k - 3, kr = k + 3, kd = k - w * 3, ku = k + w * 3;
      const ax = P[kr] - P[kl], ay = P[kr + 1] - P[kl + 1], az = P[kr + 2] - P[kl + 2], bx = P[ku] - P[kd], by = P[ku + 1] - P[kd + 1], bz = P[ku + 2] - P[kd + 2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz) || 1;
      b.p.push(P[k], P[k + 1], P[k + 2]); b.n.push(nx / l, ny / l, nz / l); uvf(i, j, P[k], P[k + 1], P[k + 2], o); b.u.push(o[0], o[1]);
      const c = colf ? colf(i, j, P[k], P[k + 1], P[k + 2]) : 1; b.c3.push(CR * c, CG * c, CB * c);
    }
    grid(b, base, nu, nv);
  }
  // 관: a → b, 반지름 r, 옆면 sides 개, 길이 방향 segs 칸
  function tube(key, ax, ay, az, bx, by, bz, r, sides = 6, segs = 1) {
    let dx = bx - ax, dy = by - ay, dz = bz - az; const L = Math.hypot(dx, dy, dz) || 1e-6; dx /= L; dy /= L; dz /= L;
    let ux = 0, uy = 1, uz = 0; if (Math.abs(dy) > .9) { ux = 1; uy = 0; }
    let e1x = dy * uz - dz * uy, e1y = dz * ux - dx * uz, e1z = dx * uy - dy * ux; const l1 = Math.hypot(e1x, e1y, e1z); e1x /= l1; e1y /= l1; e1z /= l1;
    const e2x = dy * e1z - dz * e1y, e2y = dz * e1x - dx * e1z, e2z = dx * e1y - dy * e1x;
    const b = bk(key, (ax + bx) / 2), base = b.p.length / 3, tile = TILE[key] || 1, off = sides === 4 ? Math.PI / 4 : 0;
    for (let j = 0; j <= segs; j++) for (let i = 0; i <= sides; i++) {
      const a = i / sides * Math.PI * 2 + off, c = Math.cos(a), s = Math.sin(a), nx = e1x * c + e2x * s, ny = e1y * c + e2y * s, nz = e1z * c + e2z * s, t = j / segs * L;
      b.p.push(ax + dx * t + nx * r, ay + dy * t + ny * r, az + dz * t + nz * r); b.n.push(nx, ny, nz); b.u.push(i / sides * Math.max(1, Math.round(6.28 * r / tile)), t / tile); b.c3.push(CR, CG, CB);
    }
    grid(b, base, sides, segs);
  }
  // x 방향으로 긴 것은 덩어리 경계에서 잘라 넣는다
  const spanX = (xa, xb, fn) => { for (let x = xa; x < xb - 1e-6;) { const e = Math.min(xb, (Math.floor(x / CH + 1e-6) + 1) * CH); fn(x, e); x = e; } };
  const pipeX = (key, xa, xb, y, z, r, sides = 6) => spanX(xa, xb, (a, b) => tube(key, a, y, z, b, y, z, r, sides, Math.max(1, Math.ceil((b - a) / 2))));
  // three 기본 도형을 행렬로 옮겨 넣기
  const _v = new THREE.Vector3(), _m3 = new THREE.Matrix3(), _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  const TM = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => _m4.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
  function addGeo(key, geo, mat4, uvs = 1) {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index;
    _v.set(0, 0, 0).applyMatrix4(mat4); const b = bk(key, _v.x), base = b.p.length / 3; _m3.getNormalMatrix(mat4);
    for (let k = 0; k < P.count; k++) { _v.fromBufferAttribute(P, k).applyMatrix4(mat4); b.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, k).applyMatrix3(_m3).normalize(); b.n.push(_v.x, _v.y, _v.z); b.u.push(U ? U.getX(k) * uvs : 0, U ? U.getY(k) * uvs : 0); b.c3.push(CR, CG, CB); }
    if (I) for (let k = 0; k < I.count; k++) b.i.push(base + I.getX(k)); else for (let k = 0; k < P.count; k++) b.i.push(base + k);
  }
  const GEO = { rock: new THREE.DodecahedronGeometry(1, 0), rock2: new THREE.IcosahedronGeometry(1, 0), box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 10), cone: new THREE.CylinderGeometry(.35, 1, 1, 12, 1, true), ball: new THREE.SphereGeometry(1, 8, 6), wheel: new THREE.TorusGeometry(1, .14, 5, 12), bucket: new THREE.CylinderGeometry(1, .78, 1, 12, 1, true) };

  // 데칼(표지, 얼룩): 아틀라스 uv 는 index.json 에서
  let DEC = {}; try { const r = await fetch('assets/tex/index.json'); if (r.ok) DEC = (await r.json()).decals || {}; } catch (e) { console.info('[world] 데칼 목록 없음'); }
  function decalUV(b, name) { const d = DEC[name], e = .0015; const [u0, v0, u1, v1] = d.uv; b.u.push(u0 + e, v0 + e, u1 - e, v0 + e, u0 + e, v1 - e, u1 - e, v1 - e); for (let k = 0; k < 4; k++) b.c3.push(CR, CG, CB); }
  // 벽 데칼: (x,y,z) 가운데, 벽 법선 (nx,nz). w,h 미터(없으면 권장 크기 × scale)
  function wallDecal(name, x, y, z, nx, nz, scale = 1, w, h) {
    const d = DEC[name]; if (!d) return; const key = d.kind === 'grime' ? 'grime' : 'sign', off = key === 'grime' ? .008 : .016; w = m(w || d.w * scale); h = m(h || d.h * scale);
    const rx = nz, rz = -nx, b = bk(key, x), base = b.p.length / 3, cx = x + nx * off, cz = z + nz * off;
    b.p.push(cx - rx * w / 2, y - h / 2, cz - rz * w / 2, cx + rx * w / 2, y - h / 2, cz + rz * w / 2, cx - rx * w / 2, y + h / 2, cz - rz * w / 2, cx + rx * w / 2, y + h / 2, cz + rz * w / 2);
    for (let k = 0; k < 4; k++) b.n.push(nx, 0, nz); decalUV(b, name); b.i.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  function floorDecal(name, x, z, rot = 0, scale = 1, y = 0, key) {
    const d = DEC[name]; if (!d) return; key = key || (d.kind === 'grime' ? 'grime' : 'sign'); const w = m(d.w * scale) / 2, h = m(d.h * scale) / 2, s = Math.sin(rot), c = Math.cos(rot);
    const ux = c * w, uz = -s * w, vx = -s * h, vz = -c * h, b = bk(key, x), base = b.p.length / 3; y += key === 'sign' ? .012 : .007;
    b.p.push(x - ux - vx, y, z - uz - vz, x + ux - vx, y, z + uz - vz, x - ux + vx, y, z - uz + vz, x + ux + vx, y, z + uz + vz);
    for (let k = 0; k < 4; k++) b.n.push(0, 1, 0); decalUV(b, name); b.i.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }

  // ═════════ 조명 목록 ═════════
  const lamps = [];   // { x,y,z,color,intensity,distance, flicker, grp, indoor, cone }
  const flickOf = (x, z) => { const h = hash(x * 3 + 11, z * 5 + 3); return h < .16 ? -1 : h < .36 ? 1 : 0; };   // -1 죽음, 1 깜빡임, 0 정상
  // 벽 비상등(둥근 모서리 대신 상자 둘): 벽 위 (x,y,z), 벽 법선 nz(±1) 또는 nx
  function bulkhead(x, y, z, nx, nz, st, color = AMBER, I = 34, R = 13) {
    const ax = Math.abs(nz) * .19 + Math.abs(nx) * .07, az = Math.abs(nx) * .19 + Math.abs(nz) * .07, cx = x + nx * .07, cz = z + nz * .07;
    tint(.16, .17, .18); box('paint', cx - ax, y - .13, cz - az, cx + ax, y + .13, cz + az, 'xXyYzZ');
    const lx = Math.abs(nz) * .14 + Math.abs(nx) * .04, lz = Math.abs(nx) * .14 + Math.abs(nz) * .04, ex = x + nx * .16, ez = z + nz * .16;
    if (st < 0) { tint(.1, .09, .08); box('paint', ex - lx, y - .085, ez - lz, ex + lx, y + .085, ez + lz, 'xXyYzZ'); return; }
    const c = new THREE.Color(color), grp = st > 0 ? 1 + ((x * 7 + z * 3 | 0) & 1) : 0; tint(c.r * 2.2, c.g * 2.2, c.b * 2.2);
    box('lens' + grp, ex - lx, y - .085, ez - lz, ex + lx, y + .085, ez + lz, 'xXyYzZ');
    lamps.push({ x: x + nx * .45, y: y - .05, z: z + nz * .45, color, intensity: I, distance: R, flicker: st > 0 ? 1 : 0, grp, gs: 1 });
  }

  // ═════════ 1. 바닥 ═════════
  const cz0 = sim.cars.map(c => (c.y0 + c.y1 + 1) / 2).sort((a, b) => a - b), TB = cz0.length ? cz0[cz0.length >> 1] : 16.5;   // 열차 선로 중심 z
  const BAL = [[TA - 2.05, TA + 2.05], [TB - 2.5, TB + 2.5]];     // 자갈 띠
  {
    // 슬래브(통로) 띠: 자갈 띠 사이와 바깥
    const strips = [[ZN, BAL[0][0]], [BAL[0][1], BAL[1][0]], [BAL[1][1], 25], [27, ZB]];
    for (const [za, zb] of strips) spanX(X0, X1, (xa, xb) => { tint(.9 + .1 * hash(xa, za | 0)); quad('floor', xa, 0, za, 0, 0, zb - za, xb - xa, 0, 0, Math.max(1, Math.round(zb - za)), xb - xa); });
    // 자갈: 가장자리는 0, 가운데는 살짝 울퉁불퉁
    for (const [za, zb] of BAL) spanX(X0, X1, (xa, xb) => {
      const nu = (xb - xa) * 2, nv = Math.round((zb - za) * 2); tint(1);
      surf('ballast', nv, nu, (j, i, o) => { const x = xa + i / 2, z = za + (zb - za) * j / nv, e = Math.min(1, Math.min(z - za, zb - z) / .45); o[0] = x; o[1] = e > 0 ? .012 + .055 * e * fbm(x * 1.7, z * 1.7) : 0; o[2] = z; },
        (j, i, x, y, z, o) => { o[0] = x / TILE.ballast; o[1] = z / TILE.ballast; }, (j, i, x, y, z) => .78 + .3 * fbm(x * .6 + 5, z * .8));
    });
    // 자갈 띠의 연석
    tint(.82, .82, .8); for (const [za, zb] of BAL) for (const z of [za, zb]) spanX(X0, X1, (xa, xb) => box('concrete', xa, 0, z - .07, xb, .035, z + .07, 'YzZ', 2));
    // 침목과 레일
    for (const zc of [TA, TB]) {
      for (let x = X0 + .4; x < X1; x += .86) { tint(.62 + .2 * hash(x * 10 | 0, zc | 0)); box('concrete', x - .15, 0, zc - 1.72, x + .15, .075, zc + 1.72, 'xXYzZ'); }
      for (const s of [-1, 1]) {
        const z = zc + s;
        spanX(X0, X1, (xa, xb) => {
          const n = Math.ceil((xb - xa) / 2);
          tint(.42, .36, .32); box('metal', xa, .07, z - .1, xb, .1, z + .1, 'YzZ', 2);                 // 밑판
          tint(.5, .44, .4); box('metal', xa, .1, z - .025, xb, .22, z + .025, 'zZ', 2);                 // 복부
          tint(.55, .5, .46); quad('metal', xa, .22, z - .05, 0, .06, 0, xb - xa, 0, 0, 1, n); quad('metal', xa, .22, z + .05, xb - xa, 0, 0, 0, .06, 0, n, 1);   // 머리 옆
          tint(1.5, 1.5, 1.55); quad('metal', xa, .28, z - .05, 0, 0, .1, xb - xa, 0, 0, 1, n);        // 닳아서 반짝이는 윗면
        });
        // 체결구
        tint(.3, .27, .25); for (let x = X0 + .4; x < X1; x += .86) { box('metal', x - .09, .075, z - .17, x + .09, .11, z - .1, 'xXYzZ'); box('metal', x - .09, .075, z + .1, x + .09, .11, z + .17, 'xXYzZ'); }
      }
    }
    // 배수 격자: 남쪽 통로 가운데
    const zd = 22.55;
    for (let x = X0 + 6; x < X1 - 6; x += 7) {
      tint(.03); quad('metal', x, .004, zd - .17, 0, 0, .34, 3, 0, 0);
      tint(.5, .5, .52); for (let k = 0; k < 20; k++) quad('metal', x + .05 + k * .15, .012, zd - .17, 0, 0, .34, .07, 0, 0);
      box('metal', x - .04, 0, zd - .21, x + 3.04, .016, zd - .17, 'YzZ'); box('metal', x - .04, 0, zd + .17, x + 3.04, .016, zd + .21, 'YzZ');
    }
    // 노란 안전선(닳았다): 빈 선로 옆, 열차 선로 옆
    for (const z of [BAL[0][1] + .28, BAL[1][1] + .3]) for (let x = X0 + 1; x < X1 - 1; x += 2) { const h = hash(x, z * 10 | 0); if (h < .22) continue; tint(.75 * (.6 + h * .4), .58 * (.6 + h * .4), .1); quad('paint', x, .005, z - .06, 0, 0, .12, h < .5 ? 1.2 : 2, 0, 0); }
  }
  await tick(.26, '선로를 까는 중');

  // ═════════ 2. 수로 ═════════
  {
    const g = [.5, .56, .5];
    spanX(X0, X1, (xa, xb) => {
      const n = xb - xa; tint(g[0], g[1], g[2]);
      quad('concrete', xa, 0, 25, 0, -CANAL_D, BANK, n, 0, 0, 1, n);                                   // 북쪽 비탈
      quad('concrete', xa, -CANAL_D, 25 + BANK, 0, 0, 2 - BANK * 2, n, 0, 0, 2, n);                    // 바닥
      quad('concrete', xa, -CANAL_D, 27 - BANK, 0, CANAL_D, BANK, n, 0, 0, 1, n);                      // 남쪽 비탈
      tint(.95, .95, .92); box('concrete', xa, 0, 24.86, xb, .03, 25.0, 'Yz', 2); box('concrete', xa, 0, 27.0, xb, .03, 27.14, 'YZ', 2);   // 갓돌
    });
    // 난간: 기둥 사이 몇 칸만 (나머지는 뚫려 있다. 물 뜨는 자리는 반드시 뚫는다)
    const sc = anchors.scoop;
    for (let x = 7; x < X1 - 8; x += 7) {            // 기둥은 x, x-2.. : 기둥 [x-2, x) 다음 칸 [x, x+5)
      const xa = x, xb = x + 5; if (tAt(xa - 1, 24) !== T.WALL || tAt(xb, 24) !== T.WALL) continue;
      if (sc && sc.x > xa - 1 && sc.x < xb + 1) continue; const h = hash(x, 91); if (h < .42) { if (h > .2) { tint(1); for (let k = 0; k < 4; k++) floorDecal('hazard', xa + .66 + k * 1.33 * .92, 24.7, 0, 1); } continue; }
      const z = 24.93; tint(.78, .6, .12);
      for (let k = 0; k <= 4; k++) tube('paint', xa + k * 1.25, 0, z, xa + k * 1.25, m(1.05), z, .035, 5);
      tube('paint', xa, m(1.05), z, xb, m(1.05), z, .04, 5, 3); tube('paint', xa, m(.56), z, xb, m(.56), z, .03, 5, 3);
    }
    // 물 뜨는 자리: 낮은 디딤돌, 말뚝, 밧줄에 묶인 양동이
    if (sc) {
      const x = sc.x, z = 25;
      tint(.8, .8, .78); box('concrete', x - .75, -CANAL_D, z, x + .75, -m(.14), z + .55, 'xXYZ', .5); box('concrete', x - .75, -.02, z - .3, x + .75, .05, z, 'xXYzZ');
      tint(.75, .58, .1); tube('paint', x + .62, 0, z - .16, x + .62, m(.5), z - .16, .05, 6); addGeo('paint', GEO.ball, TM(x + .62, m(.5), z - .16, 0, 0, 0, .065));
      tint(.62, .66, .7); addGeo('metal', GEO.bucket, TM(x - .1, .05 + m(.13), z - .22, 0, .4, 0, m(.13), m(.26), m(.13))); addGeo('metal', GEO.cyl, TM(x - .1, .062, z - .22, 0, 0, 0, m(.1), .02, m(.1)));
      addGeo('metal', GEO.wheel, TM(x - .1, .05 + m(.27), z - .22, 0, .4, 0, m(.125), m(.14), m(.125)));   // 손잡이
      tint(.62, .5, .3); const R = [[x + .62, m(.42), z - .16], [x + .5, .04, z - .1], [x + .3, .03, z - .34], [x + .1, .03, z - .12], [x - .02, m(.2), z - .2], [x - .1, m(.4), z - .22]];
      for (let k = 0; k + 1 < R.length; k++) tube('paint', ...R[k], ...R[k + 1], .016, 4);
      floorDecal('puddle', x - .2, z - .7, .8, .5, 0, 'puddle');
    }
  }

  // ═════════ 3. 껍데기: 북벽, 아치, 리브, 기둥과 보, 수로 칸, 양 끝 ═════════
  const open = new Uint8Array(W);   // 북벽: 0 막힘, 1 문(ROOM), 2 움푹한 곳(FLOOR)
  for (let x = 0; x < W; x++) { const t = tAt(x, 7); open[x] = t === T.ROOM ? 1 : (t === T.ROCK || t === T.WALL) ? 0 : 2; }
  const HOPEN = [0, m(2.1), m(2.6)];
  {
    for (let x = X0; x < X1; x++) {
      const o = open[x], n = fbm(x * .37, 2.2);
      if (!o) {
        tint(.5 + n * .12, .56 + n * .12, .54 + n * .1); quad('lining', x, 0, ZN, 1, 0, 0, 0, DADO, 0, 1, 2);     // 아래쪽 칠한 띠
        tint(.86 + n * .2); quad('lining', x, DADO, ZN, 1, 0, 0, 0, SPR - DADO, 0, 1, 3);
        tint(.7); box('concrete', x, 0, ZN, x + 1, .16, ZN + .14, 'YZ');                                           // 걸레받이
      } else { tint(.86 + n * .2); box('lining', x, HOPEN[o], ZN - .3, x + 1, SPR, ZN, 'yzZ' + (open[x - 1] !== o ? 'x' : '') + (open[x + 1] !== o ? 'X' : ''), 1); }
    }
    // 아치 천장
    const NS = 30, arc = [0]; for (let j = 1; j <= NS; j++) { const a = (j - .5) / NS * Math.PI; arc.push(arc[j - 1] + Math.hypot(AH * Math.sin(a), AV * Math.cos(a)) * Math.PI / NS); }
    HI = 1; tint(1);
    spanX(X0, X1, (xa, xb) => surf('lining', xb - xa, NS, (i, j, o) => { const a = j / NS * Math.PI; o[0] = xa + i; o[1] = SPR + AV * Math.sin(a); o[2] = ZC - AH * Math.cos(a); },
      (i, j, x, y, z, o) => { o[0] = x / TILE.lining; o[1] = (arc[clamp(j, 0, NS)] + SPR) / TILE.lining; },
      (i, j, x, y, z) => (.72 + .36 * fbm(x * .21, j * .33)) * (1 - .3 * Math.sin(j / NS * Math.PI) ** 6)));
    // 리브: 기둥마다 하나
    const RD = .34, RW = .3;
    for (let xr = 6; xr < X1 - 3; xr += 7) {
      if (xr < X0 + 2) continue; tint(.8, .8, .78);
      const P = (j, d, o) => { const a = j / NS * Math.PI, c = Math.cos(a), s = Math.sin(a), nz = c / AH, ny = -s / AV, l = Math.hypot(nz, ny) || 1; o[1] = SPR + AV * s + ny / l * d; o[2] = ZC - AH * c + nz / l * d; };
      const uv = (i, j, x, y, z, o) => { o[0] = x / TILE.concrete; o[1] = arc[clamp(j, 0, NS)] / TILE.concrete; };
      surf('concrete', 1, NS, (i, j, o) => { o[0] = xr - RW + i * RW * 2; P(j, RD, o); }, uv);
      surf('concrete', 1, NS, (i, j, o) => { o[0] = xr + RW; P(j, i > 0 ? 0 : RD, o); }, uv);
      surf('concrete', 1, NS, (i, j, o) => { o[0] = xr - RW; P(j, i > 0 ? RD : 0, o); }, uv);
      HI = 0; if (!open[xr - 1] && !open[xr]) box('concrete', xr - RW, 0, ZN, xr + RW, SPR, ZN + RD, 'xXZ', 1); HI = 1;
    }
    HI = 0;
    // 기둥(24번 줄의 WALL)과 그 위의 긴 보
    for (let x = X0; x < X1; x++) {
      if (tAt(x, 24) !== T.WALL || tAt(x - 1, 24) === T.WALL) continue; let xe = x; while (tAt(xe, 24) === T.WALL) xe++;
      tint(.92, .92, .9); box('concrete', x, 0, 24, xe, BEAM_B, 25, 'xXzZ', 1);
      tint(.8, .8, .78); box('concrete', x - .16, BEAM_B - .42, 23.84, xe + .16, BEAM_B, 25.16, 'xXyzZ', 1); box('concrete', x - .1, 0, 23.9, xe + .1, .22, 25.1, 'xXYzZ', 1);
      tint(1); wallDecal('hazard', (x + xe) / 2, m(1.0), 24, 0, -1, 1, 1.5, .19); wallDecal('hazard', (x + xe) / 2, m(1.0), 25, 0, 1, 1, 1.5, .19); wallDecal('hazard', x, m(1.0), 24.5, -1, 0, 1, .75, .19); wallDecal('hazard', xe, m(1.0), 24.5, 1, 0, 1, .75, .19);
    }
    tint(.88, .88, .86); spanX(X0, X1, (xa, xb) => box('concrete', xa, BEAM_B, 23.88, xb, BEAM_T, 25.12, 'yzZ', 1));
    // 보 위에서 아치 발까지 막는 벽(남쪽), 수로 칸의 낮은 천장과 남벽(거친 암반)
    tint(.8); spanX(X0, X1, (xa, xb) => { quad('lining', xa, BEAM_T, 25.12, xb - xa, 0, 0, 0, BAY_H - BEAM_T + .01, 0, xb - xa, 1); quad('concrete', xa, BAY_H, 25.1, xb - xa, 0, 0, 0, 0, ZB + .4 - 25.1, xb - xa, 3); });
    tint(1); spanX(X0, X1, (xa, xb) => {
      const nu = (xb - xa) * 2, nv = 8;
      surf('rock', nu, nv, (i, j, o) => { const x = xa + i / 2, y = -.05 + (BAY_H + .1) * j / nv; o[0] = x; o[1] = y; o[2] = ZB + .32 - .5 * fbm(x * .55, y * .7 + 3) - .12 * vnoise(x * 2.3, y * 2.3); },
        (i, j, x, y, z, o) => { o[0] = -x / TILE.rock; o[1] = y / TILE.rock; }, (i, j, x, y) => .7 + .45 * fbm(x * .3 + 2, y * .5));
    });
    // 양 끝(암반으로 막는다. 무너진 더미는 방 담당이 그 앞에 쌓는다)
    for (const [xe, s] of [[X0, 1], [X1, -1]]) { tint(.8); HI = 1; surf('rock', 22, 12, (i, j, o) => { const z = (s > 0 ? ZN - .6 + i : ZB + .6 - i), y = -.2 + j * (CROWN + .4) / 12; o[0] = xe + s * (.1 + .7 * fbm(z * .4, y * .4 + 8)); o[1] = y; o[2] = z; }, (i, j, x, y, z, o) => { o[0] = z / TILE.rock; o[1] = y / TILE.rock; }); HI = 0; }
  }
  await tick(.34, '천장을 올리는 중');

  // ═════════ 4. 벽 설비: 케이블 트레이, 배관, 단자함, 표지, 얼룩 ═════════
  {
    const z = ZN, ty = m(2.74);
    // 케이블 트레이 + 케이블
    tint(.5, .52, .54); spanX(X0, X1, (xa, xb) => { box('metal', xa, ty, z + .05, xb, ty + .025, z + .42, 'yYZ', 2); box('metal', xa, ty, z + .4, xb, ty + .1, z + .425, 'YzZ', 2); });
    for (let x = X0 + 1; x < X1; x += 2) { tint(.4, .42, .44); box('metal', x - .03, ty - .2, z, x + .03, ty, z + .06, 'xXZ'); box('metal', x - .03, ty - .04, z, x + .03, ty, z + .42, 'xXyZ'); }
    const cab = [[.11, .05, .05, .05, .06], [.2, .04, .6, .5, .1], [.27, .035, .05, .05, .05], [.34, .045, .08, .08, .09]];
    for (const [dz, r, cr, cg, cb] of cab) { tint(cr * 3, cg * 3, cb * 3); pipeX('paint', X0, X1, ty + .025 + r, z + dz, r, 5); }
    // 굵은 소화 배관(빨강)과 가는 배관
    tint(.62, .1, .08); pipeX('paint', X0, X1, m(3.08), z + .16, .085, 7);
    tint(.6, .62, .66); pipeX('metal', X0, X1, m(2.56), z + .08, .04, 5);
    for (let x = X0 + 2; x < X1; x += 3) { tint(.3, .31, .33); box('metal', x - .035, m(3.08) - .12, z, x + .035, m(3.08) + .12, z + .27, 'xXyYZ'); }
    for (let x = X0 + 5; x < X1; x += 6) { tint(.5, .09, .07); tube('paint', x - .05, m(3.08), z + .16, x + .05, m(3.08), z + .16, .12, 8); }
    for (let x = 14; x < X1 - 6; x += 23) {      // 밸브
      tint(.62, .1, .08); tube('paint', x, m(3.08), z + .16, x, m(3.08) - .3, z + .16, .05, 6); tint(.75, .12, .08); addGeo('paint', GEO.wheel, TM(x, m(3.08) - .32, z + .16, Math.PI / 2, 0, 0, .15));
    }
    // 단자함 + 전선관, 표지, 얼룩
    for (let x = X0 + 4; x < X1 - 3; x++) {
      const solid = !open[x] && !open[x - 1] && !open[x + 1], h = hash(x, 17), near = open[x - 2] === 1 || open[x + 2] === 1 || open[x - 3] === 1 || open[x + 3] === 1;
      if (!solid || (x - 6) % 7 === 0 || (x - 6) % 7 === 6) continue;
      if (h < .1) { tint(.5, .53, .5); box('paint', x + .25, m(1.25), z, x + .75, m(1.85), z + .16, 'xXyYZ'); tint(.3, .31, .32); tube('metal', x + .5, m(1.85), z + .06, x + .5, ty, z + .06, .022, 5, 2); tint(1); wallDecal('hv', x + .5, m(1.56), z + .16, 0, 1, .72); }
      else if (h < .16) { tint(1); wallDecal('hv', x + .5, m(1.75), z, 0, 1, 1.25); }
      else if (h < .2) { tint(1); wallDecal('nosmoke', x + .5, m(1.7), z, 0, 1, 1.3); }
      else if (h < .25) { tint(1); wallDecal('km', x + .5, m(1.6), z, 0, 1, 1.2); }
      if (near && hash(x, 3) < .6) {     // 문 근처: 비상구 화살표 (문 쪽을 가리킨다)
        let d = 0; for (let k = 1; k <= 4 && !d; k++) { if (open[x + k] === 1) d = 1; else if (open[x - k] === 1) d = -1; }
        if (d && h >= .1) { tint(1); wallDecal(d > 0 ? 'exit_r' : 'exit_l', x + .5, m(2.2), z, 0, 1, 1.1); }   // 벽을 마주 보면 +x 가 오른쪽
      }
      const g = hash(x, 41); tint(1);
      if (g < .2) wallDecal('leak', x + .3 + g, m(1.9), z, 0, 1, 1.25); else if (g < .32) wallDecal('leak2', x + .5, m(2.3), z, 0, 1, 1.5); else if (g < .4) wallDecal('stain', x + .5, m(.8), z, 0, 1, 1.2); else if (g < .45) wallDecal('crack', x + .5, m(1.6), z, 0, 1, 1.4);
    }
    // 문 위의 초록 비상구등
    for (let x = X0; x < X1; x++) if (open[x] === 1 && open[x - 1] !== 1) {
      let xe = x; while (open[xe] === 1) xe++; const cx = (x + xe) / 2, c = new THREE.Color(GREEN);
      tint(.12, .14, .13); box('paint', cx - .42, m(2.2), z, cx + .42, m(2.48), z + .09, 'xXyYZ'); tint(c.r * 1.5, c.g * 1.5, c.b * 1.5); box('lens0', cx - .38, m(2.23), z + .09, cx + .38, m(2.45), z + .1, 'xXyYZ');
      lamps.push({ x: cx, y: m(2.3), z: z + .5, color: GREEN, intensity: 7, distance: 7, flicker: 0, grp: 0, gs: .7 });
    }
    // 남쪽 보 옆: 케이블 다발과 배관
    const zb = 23.88; tint(.15, .15, .16); pipeX('paint', X0, X1, m(3.36), zb - .06, .05, 5); tint(.6, .5, .1); pipeX('paint', X0, X1, m(3.22), zb - .05, .035, 5); tint(.55, .57, .6); pipeX('metal', X0, X1, m(3.02), zb - .09, .07, 6);
    for (let x = X0 + 1.5; x < X1; x += 3.5) { tint(.3, .31, .33); box('metal', x - .03, m(2.92), zb - .2, x + .03, m(3.46), zb, 'xXyYz'); }
    // 기둥의 소화기와 표지
    for (let x = 5, k = 0; x < X1 - 6; x += 7, k++) {
      if (tAt(x, 24) !== T.WALL) continue;
      if (k % 3 === 1) { tint(1); wallDecal('extinguisher', x + 1, m(1.75), 24, 0, -1, 1.3); tint(.7, .08, .06); addGeo('paint', GEO.cyl, TM(x + 1, m(.42), 23.86, 0, 0, 0, .1, m(.5), .1)); tint(.1); addGeo('paint', GEO.cyl, TM(x + 1, m(.71), 23.86, 0, 0, 0, .04, m(.1), .04)); tint(.3); box('metal', x + .86, m(.14), 23.95, x + 1.14, m(.19), 24, 'xXyYz'); }
      else if (k % 3 === 2) { tint(1); wallDecal('nosmoke', x + 1, m(1.7), 24, 0, -1, 1.2); }
      else { tint(1); wallDecal('km', x + 1, m(1.7), 24, 0, -1, 1.1); }
      const g = hash(x, 77); tint(1); if (g < .5) wallDecal('leak2', x + .5 + g, m(2.1), 24, 0, -1, 1.5); if (g > .6) wallDecal('leak', x + 1, m(1.8), 25, 0, 1, 1.2);
    }
    // 바닥 얼룩과 웅덩이
    for (let i = 0; i < 70; i++) {
      const x = X0 + 6 + hash(i, 501) * (X1 - X0 - 12), zz = [8.2, 12.6, 19.2, 27.1][i & 3] + hash(i, 502) * [.2, 1.2, 4.4, .8][i & 3], r = hash(i, 503);
      if (inCar(x | 0, zz | 0)) continue; tint(1);
      if (r < .3) floorDecal('puddle', x, zz, r * 20, .55 + r, 0, 'puddle'); else if (r < .5) floorDecal('oil', x, zz, r * 20, .9); else if (r < .8) floorDecal('stain', x, zz, r * 20, 1.3); else floorDecal('crack', x, zz, r * 20, 1.5);
    }
  }
  await tick(.4, '배관을 다는 중');

  // ═════════ 5. 머리 위: 전차선과 지지물, 작업등 ═════════
  const cones = [];
  {
    HI = 1;
    const PX = []; for (let x = 20; x < X1 - 6; x += 14) PX.push(x);
    const CWA = m(5.0), MSA = m(5.72), CWB = m(5.0), MSB = m(6.05), zB = TB + 1.75, wx = anchors.wire ? anchors.wire.x : -99;
    for (const px of PX) {
      // 빈 선로: 천장에서 내린 짧은 관 + 애자 + 곡선당김 팔
      const vyA = archY(TA) - .05; tint(.42, .44, .47); tube('metal', px, vyA, TA, px, MSA + .3, TA, .05, 6); box('metal', px - .2, vyA - .04, TA - .2, px + .2, vyA, TA + .2, 'xXyzZ');
      tint(.5, .3, .22); for (let k = 0; k < 3; k++) addGeo('paint', GEO.cyl, TM(px, MSA + .08 + k * .075, TA, 0, 0, 0, .085, .035, .085));
      const vyA2 = archY(TA - 1.45) - .05; tint(.42, .44, .47); tube('metal', px, vyA2, TA - 1.45, px, CWA + .25, TA - 1.45, .04, 5); tube('metal', px, CWA + .25, TA - 1.45, px, CWA + .05, TA + .18, .028, 5);
      // 열차 선로: 기둥 + 위팔(조가선) + 아래팔(전차선) + 가새
      const vyB = archY(zB) - .05; tint(.4, .42, .45); tube('metal', px, vyB, zB, px, CWB - .25, zB, .085, 4, 3); box('metal', px - .28, vyB - .05, zB - .28, px + .28, vyB, zB + .28, 'xXyzZ');
      tube('metal', px, MSB + .35, zB, px, MSB + .06, TB, .045, 5); tube('metal', px, CWB + .02, zB, px, CWB + .06, TB - .2, .035, 5); tube('metal', px, MSB + .3, zB, px, CWB + .05, TB + .5, .025, 4);
      tint(.5, .3, .22); for (let k = 0; k < 3; k++) { addGeo('paint', GEO.cyl, TM(px, MSB + .27 - k * .012, zB - .35 - k * .09, Math.PI / 2 - .17, 0, 0, .08, .035, .08)); addGeo('paint', GEO.cyl, TM(px, CWB + .03, zB - .3 - k * .09, Math.PI / 2, 0, 0, .07, .035, .07)); }
      tint(1); wallDecal('hv', px - .09, CWB - .05 + m(.3), zB, -1, 0, 1.3);
    }
    // 전선: 조가선(처짐) + 전차선 + 드로퍼
    const xs = [X0 + .5, ...PX, X1 - .5];
    for (let k = 0; k + 1 < xs.length; k++) {
      const xa = xs[k], xb = xs[k + 1], L = xb - xa, n = Math.max(2, Math.round(L / 2));
      for (const [zc, cw, ms, st] of [[TA, CWA, MSA, .16], [TB, CWB, MSB, .2]]) {
        const sag = .32 * (L / 14), broken = zc === TA && wx > xa && wx < xb, zs = (k & 1 ? st : -st), my = t => ms - sag * 4 * t * (1 - t), zz = t => zc + zs * (1 - 2 * t);
        tint(.5, .36, .26);
        for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; tube('metal', xa + L * t0, my(t0), zc, xa + L * t1, my(t1), zc, .022, 4); }
        if (broken) {      // 끊어진 구간: 전차선은 fx 가 늘어뜨린다. 여기는 양쪽 끝의 짧은 토막과 덜렁거리는 드로퍼만.
          tube('metal', xa, cw, zz(0), xa + 2.2, cw - .12, zz(.15), .02, 4); tube('metal', xb, cw, zz(1), xb - 1.8, cw - .2, zz(.87), .02, 4);
          for (let i = 1; i < n; i++) { const t = i / n; tint(.4, .4, .42); tube('metal', xa + L * t, my(t), zc, xa + L * t + (hash(i, k) - .5) * .5, my(t) - .35 - hash(i, k + 5) * .5, zc + (hash(i, k + 9) - .5) * .3, .01, 3); }
          continue;
        }
        for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; tube('metal', xa + L * t0, cw, zz(t0), xa + L * t1, cw, zz(t1), .02, 4); }
        tint(.4, .4, .42); for (let i = 1; i < n; i++) { const t = i / n; tube('metal', xa + L * t, cw, zz(t), xa + L * t, my(t), zc, .009, 3); }
      }
    }
    // 작업등: 천장에서 줄로 내려온 갓등(찬 흰색). 아래로 빛기둥이 보인다.
    const wl = []; for (let x = 13; x < X1 - 8; x += 28) wl.push([x, 21.9]); for (let x = 27; x < X1 - 8; x += 56) wl.push([x, 12.9]);
    for (const [x, z] of wl) {
      const y = m(4.45), vy = archY(z) - .03, c = new THREE.Color(COLD);
      tint(.08); tube('metal', x, vy, z, x, y + .28, z, .014, 4, 3); tint(.2, .24, .22); addGeo('paint', GEO.cone, TM(x, y + .16, z, 0, 0, 0, .36, .3, .36)); addGeo('paint', GEO.cyl, TM(x, y + .33, z, 0, 0, 0, .1, .08, .1));
      tint(c.r * 3, c.g * 3, c.b * 3); addGeo('lens0', GEO.cyl, TM(x, y + .03, z, 0, 0, 0, .3, .02, .3));
      lamps.push({ x, y: y - .25, z, color: COLD, intensity: 130, distance: 18, flicker: 0, grp: 0, gs: 1.5, rt: .3 }); cones.push({ x, y: y + .05, z, h: y + .02, r: 3.3, color: COLD });
    }
    HI = 0;
  }

  // ═════════ 6. 벽 비상등 ═════════
  {
    for (let x = 10, k = 0; x < X1 - 4; x += 12, k++) {     // 북벽
      let lx = x; for (const d of [0, 1, -1, 2, -2, 3]) if (!open[x + d] && !open[x + d - 1] && (x + d - 6) % 7 !== 0) { lx = x + d; break; }
      bulkhead(lx, m(2.32), ZN, 0, 1, flickOf(lx, 8));
      tint(.3, .31, .32); tube('metal', lx, m(2.32) + .13, ZN + .05, lx, m(2.74), ZN + .05, .02, 5);
    }
    for (let x = 5, k = 0; x < X1 - 6; x += 7, k++) {       // 기둥: 하나 걸러 북쪽 면, 가끔 수로 쪽 면
      if (tAt(x, 24) !== T.WALL) continue;
      if (k % 2 === 1) bulkhead(x + 1, m(2.3), 24, 0, -1, flickOf(x, 24));
      if (k % 3 === 0) bulkhead(x + 1, m(2.15), 25, 0, 1, flickOf(x, 25), AMBER, 22, 10);
    }
  }
  await tick(.46, '등을 다는 중');

  // ═════════ 7. 잔해와 자갈 부스러기 ═════════
  function rubblePile(tx, tz) {
    const n = 6 + (hash(tx, tz) * 4 | 0);
    for (let k = 0; k < n; k++) {
      const h1 = hash(tx * 7 + k, tz * 13 + 1), h2 = hash(tx * 3 + k * 5, tz + 77), h3 = hash(tx + k * 11, tz * 5 + 9), big = k < 2;
      const s = big ? .5 + h1 * .24 : .14 + h1 * .22, px = tx + .5 + (h2 - .5) * (big ? .3 : .9), pz = tz + .5 + (h3 - .5) * (big ? .3 : .9);
      if (k % 3 === 2) { tint(.8 + h2 * .2); addGeo('concrete', GEO.box, TM(px, s * .3, pz, h1 * 1.1 - .55, h2 * 6.28, h3 * .9 - .45, s * 2.3, s * .5, s * 1.5), .4); }
      else { tint(.7 + h3 * .35); addGeo('rock', k & 1 ? GEO.rock : GEO.rock2, TM(px, s * .6, pz, h1 * 6, h2 * 6, h3 * 6, s * 1.25, s * .85, s), .7); }
    }
    tint(1); if (hash(tx, tz + 5) < .7) floorDecal('scorch', tx + .5, tz + .5, hash(tx, tz) * 6, 1.6);
  }
  const mine = (x, z) => z >= 8 && x >= 8 && x <= 120 && !inCar(x, z);
  for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) if (sim.t[z * W + x] === T.RUBBLE && !inCar(x, z) && (mine(x, z) || !rooms)) rubblePile(x, z);
  for (let i = 0; i < 420; i++) {       // 흩어진 부스러기
    const x = X0 + 1 + hash(i, 900) * (X1 - X0 - 2), z = ZN + .2 + hash(i, 901) * 16.6, s = .03 + hash(i, 902) * .07, t = tAt(x, z);
    if (inCar(x | 0, z | 0) || G.SOLID[t]) continue; tint(.6 + hash(i, 903) * .5);
    addGeo('rock', GEO.rock2, TM(x, s * .5, z, i, i * 2, i * 3, s * 1.4, s * .8, s), .3);
  }

  // ═════════ 8. 다른 담당이 없을 때의 임시 열차와 방 ═════════
  if (!train) {
    const CAR_H = m(2.9); tint(.74, .73, .68);
    for (const c of sim.cars) {
      for (let z = c.y0; z <= c.y1; z++) for (let x = c.x0; x <= c.x1; x++) {
        const t = tAt(x, z);
        if (t === T.HULL) box('paint', x, 0, z, x + 1, CAR_H, z + 1, 'xXzZ', 1);
        else if (t === T.WINDOW) { box('paint', x, 0, z, x + 1, m(1.0), z + 1, 'xXzZY'); box('paint', x, m(2.0), z, x + 1, CAR_H, z + 1, 'xXzZy'); }
        else if (t === T.SEAT) { tint(.2, .26, .45); box('paint', x + .08, 0, z + .08, x + .92, m(.9), z + .92, 'xXzZY'); tint(.74, .73, .68); }
        else if (t === T.RUBBLE) { tint(.5, .4, .28); box('paint', x + .06, 0, z + .06, x + .94, .9, z + .94, 'xXzZY'); tint(.74, .73, .68); }
      }
      box('paint', c.x0, CAR_H, c.y0, c.x1 + 1, CAR_H + .25, c.y1 + 1, 'xXzZYy', 1);
      tint(.4, .45, .5); quad('paint', c.x0 + 1, .02, c.y0 + 1, 0, 0, 5, 11, 0, 0, 5, 11); tint(.74, .73, .68);
      lamps.push({ x: c.x0 + 6.5, y: m(2.5), z: c.y0 + 3.5, color: 0xdfeaff, intensity: 22, distance: 9, flicker: hash(c.x0, 5) < .4 ? 1 : 0, grp: 1, indoor: 1, gs: .8 });
    }
  }
  if (!rooms) {
    const RH = m(2.8);
    for (let z = 2; z < 8; z++) for (let x = 2; x < W - 2; x++) {
      const t = tAt(x, z);
      if (t === T.WALL) { tint(.8, .82, .78); box('concrete', x, 0, z, x + 1, RH, z + 1, 'xXzZ', 1); }
      else if (t !== T.ROCK) { tint(.8); quad('floor', x, 0, z, 0, 0, 1, 1, 0, 0); quad('concrete', x, RH, z, 1, 0, 0, 0, 0, 1); }
      else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const q = tAt(x + a, z + b); return q !== T.ROCK && q !== T.WALL && z + b < 8; })) { tint(.75); box('rock', x, 0, z, x + 1, RH, z + 1, 'xXzZ', 1); }
    }
    for (const r of sim.rooms) lamps.push({ x: (r.x0 + r.x1 + 1) / 2, y: m(2.4), z: 4.8, color: 0xe8f0ff, intensity: 20, distance: 9, flicker: 0, grp: 0, indoor: 1, gs: .8 });
    // 환기구 사다리
    const v = sim.vent; if (v) { HI = 1; tint(.5, .46, .4); const top = archY(v.y) + .5; for (const s of [-.28, .28]) tube('metal', v.x + s, 0, v.y + .4, v.x + s, top, v.y + .4, .03, 5, 6); for (let y = .4; y < top; y += .4) tube('metal', v.x - .28, y, v.y + .4, v.x + .28, y, v.y + .4, .02, 4); HI = 0; }
  }
  await tick(.5, '잔해를 쌓는 중');

  // ═════════ 조명 모으기 ═════════
  const subLamps = [];
  for (const sb of [train, rooms]) if (sb && Array.isArray(sb.lamps)) for (const l of sb.lamps) {
    if (!l || !(l.intensity > 0)) continue; const t = tAt(l.x, l.z);
    subLamps.push({ x: l.x, y: l.y, z: l.z, color: l.color ?? 0xffffff, intensity: l.intensity, distance: l.distance || 12, flicker: l.flicker > 0 ? 1 : 0, grp: 1 + (subLamps.length & 1), indoor: (t === T.CAR || t === T.SEAT || t === T.ROOM || l.z < 8) ? 1 : 0, emissive: l.emissive || null, gs: .8, fl: l.flicker || 0 });
  }
  const all = lamps.concat(subLamps);
  // 굽는 값: 깜빡이는 등은 반쯤만 굽는다(실시간 조명이 나머지를 맡는다)
  const bakeL = all.map(l => ({ x: l.x, y: l.y, z: l.z, color: l.color, intensity: l.intensity * (l.flicker ? .5 : 1), distance: l.distance, indoor: l.indoor }));
  const isCarTile = t => t === T.CAR || t === T.SEAT || t === T.HULL || t === T.WINDOW;
  const losLo = (x0, z0, x1, z1) => !isCarTile(tAt(x1, z1)) && sim.los(x0, z0, x1, z1);     // 열차 밑바닥은 어둡게 둔다
  const AMB = 0.004;

  // ═════════ 재질 ═════════
  const V2 = a => new THREE.Vector2(a, a), atlas = tex.load('assets/tex/decals.webp', true), waterN = tex.load('assets/tex/water_n.webp', false);
  const mats = {
    lining: tex.mat('lining', { vertexColors: true, color: 0xa3a8aa, normalScale: V2(1.3) }),
    concrete: tex.mat('concrete', { vertexColors: true, color: 0xaaaba6, normalScale: V2(1.2) }),
    floor: tex.mat('floor', { vertexColors: true, color: 0x9c9e9e, normalScale: V2(1.3) }),
    ballast: tex.mat('ballast', { vertexColors: true, color: 0x8f8a82, normalScale: V2(1.7) }),
    rock: tex.mat('rock', { vertexColors: true, color: 0x847d73, normalScale: V2(1.6) }),
    metal: tex.mat('metal_dark', { vertexColors: true, color: 0xc0c4c8 }),
    paint: tex.mat('metal_paint', { vertexColors: true, color: 0xffffff }),
    sign: engine.bakeMaterial(new THREE.MeshStandardMaterial({ map: atlas, alphaTest: .5, roughness: .5, metalness: .05, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    grime: engine.bakeMaterial(new THREE.MeshStandardMaterial({ map: atlas, transparent: true, depthWrite: false, roughness: .85, metalness: 0, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })),
    puddle: new THREE.MeshStandardMaterial({ map: atlas, color: 0x05080a, transparent: true, depthWrite: false, roughness: .05, metalness: 0, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    lens0: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), lens1: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), lens2: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }),
  };
  const CAST = { concrete: 1, rock: 1, metal: 1, paint: 1 }, RECV = { lining: 1, concrete: 1, floor: 1, ballast: 1, rock: 1, metal: 1, paint: 1 }, NOBAKE = { lens0: 1, lens1: 1, lens2: 1, puddle: 1 };

  // ═════════ 굽고 합치기 ═════════
  const meshes = [], disposables = [], per = new Map(); let nb = 0, tris = 0;
  for (const b of buckets.values()) {
    if (!b.i.length) continue;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(b.c3, 3)); geo.setIndex(b.i);
    if (!NOBAKE[b.key]) { const xa = b.c * CH, xb = xa + CH, near = bakeL.filter(l => l.x > xa - l.distance && l.x < xb + l.distance && !(b.hi && l.indoor)); engine.bakeLights(geo, near, { los: b.hi ? undefined : losLo, ambient: AMB }); }
    const k = b.key + '|' + b.c; if (!per.has(k)) per.set(k, { key: b.key, list: [] }); per.get(k).list.push(geo);
    b.p = b.n = b.u = b.c3 = b.i = null;
    if (++nb % 5 === 0) await tick(.5 + .4 * nb / buckets.size, '빛을 굽는 중');
  }
  for (const { key, list } of per.values()) {
    let geo = list[0]; if (list.length > 1) { geo = BufferGeometryUtils.mergeGeometries(list, false); for (const g of list) g.dispose(); }
    geo.computeBoundingSphere(); geo.computeBoundingBox(); tris += geo.index.count / 3;
    const mesh = new THREE.Mesh(geo, mats[key]); mesh.castShadow = !!CAST[key]; mesh.receiveShadow = !!RECV[key]; mesh.matrixAutoUpdate = false; mesh.name = 'w_' + key;
    if (key === 'grime' || key === 'puddle') mesh.renderOrder = 2;
    group.add(mesh); meshes.push(mesh); disposables.push(geo);
  }
  await tick(.9, '물을 채우는 중');

  // ── 다른 담당의 메시: 장면에 붙이고 조명을 굽는다 ──
  const baked = new WeakSet();
  for (const sb of [train, rooms]) {
    if (!sb) continue; let cnt = 0;
    for (const o of sb.meshes) {
      if (!o) continue; group.add(o); o.updateMatrixWorld(true);
      const jobs = []; o.traverse(q => { if (q.isMesh && !q.isInstancedMesh && !q.isSkinnedMesh && q.geometry && q.geometry.attributes.position && q.geometry.attributes.normal && !q.userData.noBake && !q.geometry.attributes.bake) jobs.push(q); });
      for (const q of jobs) {
        try {
          if (baked.has(q.geometry)) q.geometry = q.geometry.clone(); baked.add(q.geometry);
          const hi = !!q.userData.hi; engine.bakeLights(q.geometry, bakeL.filter(l => !(hi && l.indoor)), { matrix: q.matrixWorld, los: hi ? undefined : env.los, ambient: AMB });
        } catch (e) { console.warn('[world] 굽기 실패', q.name, e.message); }
        if (++cnt % 12 === 0) await tick(.92, '빛을 굽는 중');
      }
    }
  }

  // ═════════ 물 ═════════
  {
    const g = new THREE.PlaneGeometry(X1 - X0, 2 - .12, 62, 1).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, WATER_Y, 26);
    const uv = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, P.getX(i) / m(2), P.getZ(i) / m(2));
    const wm = new THREE.MeshStandardMaterial({ color: 0x0b1a1c, roughness: .07, metalness: 0, normalMap: waterN, normalScale: V2(.55), transparent: true, opacity: .82 });
    wm.onBeforeCompile = sh => {
      sh.uniforms.uTime = engine.uniforms.uTime;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <normal_fragment_maps>',
        'vec3 mapN = texture2D( normalMap, vNormalMapUv + vec2( uTime * .021, uTime * .013 ) ).xyz * 2.0 - 1.0;\nvec3 mapN2 = texture2D( normalMap, vNormalMapUv * .47 + vec2( -uTime * .012, uTime * .017 ) ).xyz * 2.0 - 1.0;\nmapN = normalize( mapN + mapN2 ); mapN.xy *= normalScale;\nnormal = normalize( tbn * mapN );');
    };
    wm.customProgramCacheKey = () => 'w30water';
    const water = new THREE.Mesh(g, wm); water.renderOrder = 1; water.receiveShadow = true; water.name = 'w_water'; group.add(water); meshes.push(water); disposables.push(g, wm);
  }

  // ═════════ 등 주변의 빛무리(점)와 작업등 빛기둥 ═════════
  const NL = all.length, gPos = new Float32Array(NL * 3), gCol = new Float32Array(NL * 3), gSize = new Float32Array(NL), gI = new Float32Array(NL).fill(1), cc = new THREE.Color();
  all.forEach((l, i) => { gPos[i * 3] = l.x; gPos[i * 3 + 1] = l.y; gPos[i * 3 + 2] = l.z; cc.set(l.color); gCol[i * 3] = cc.r; gCol[i * 3 + 1] = cc.g; gCol[i * 3 + 2] = cc.b; gSize[i] = (1.1 + Math.sqrt(l.intensity) * .16) * (l.gs || 1); });
  const glowGeo = new THREE.BufferGeometry(); glowGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3)); glowGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3)); glowGeo.setAttribute('size', new THREE.BufferAttribute(gSize, 1)); const gIAttr = new THREE.BufferAttribute(gI, 1); gIAttr.setUsage(THREE.DynamicDrawUsage); glowGeo.setAttribute('aI', gIAttr);
  const glowMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex.load('assets/tex/glow.webp', true) }, uPower: { value: 1 }, uScale: { value: 400 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float size; attribute float aI; attribute vec3 color; uniform float uPower, uScale; varying vec3 vC;\nvoid main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; float d = -mv.z; float px = size * uScale / max(d, .5); gl_PointSize = clamp(px, 2.5, 180.);\n vC = color * aI * uPower * (.35 + .65 * exp(-.0007 * d * d)) * min(1., px / 2.5) * smoothstep(.6, 2.2, d); }',
    fragmentShader: 'uniform sampler2D map; varying vec3 vC;\nvoid main(){ float a = texture2D(map, gl_PointCoord).a; gl_FragColor = vec4(vC * a * a * .55, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  });
  const glow = new THREE.Points(glowGeo, glowMat); glow.frustumCulled = false; glow.renderOrder = 5; glow.name = 'w_glow'; group.add(glow); disposables.push(glowGeo, glowMat);
  let coneMat = null;
  if (cones.length) {
    const parts = cones.map(c => { const g = new THREE.CylinderGeometry(.22, c.r, c.h, 24, 6, true).translate(c.x, c.y - c.h / 2, c.z); const n = g.attributes.position.count, a = new Float32Array(n), P = g.attributes.position; for (let i = 0; i < n; i++) a[i] = clamp((P.getY(i) - (c.y - c.h)) / c.h, 0, 1); g.setAttribute('aH', new THREE.BufferAttribute(a, 1)); return g; });
    const cg = BufferGeometryUtils.mergeGeometries(parts, false); parts.forEach(g => g.dispose());
    coneMat = new THREE.ShaderMaterial({
      uniforms: { uPower: { value: 1 }, uColor: { value: new THREE.Color(COLD) }, uTime: engine.uniforms.uTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aH; varying float vH; varying vec3 vN, vV, vW;\nvoid main(){ vH = aH; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mv = viewMatrix * w; vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float uPower, uTime; uniform vec3 uColor; varying float vH; varying vec3 vN, vV, vW;\nvoid main(){ float e = abs(dot(normalize(vN), normalize(vV))); float d = length(vV); float dust = .8 + .2 * sin(vW.x * 9. + vW.y * 5. + uTime * .6) * sin(vW.z * 7. - vW.y * 4. + uTime * .4);\n float a = pow(e, 1.6) * (.12 + .88 * vH * vH) * dust * uPower * .085 * smoothstep(.4, 2.5, d) * exp(-.0004 * d * d); gl_FragColor = vec4(uColor * a, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    const cm = new THREE.Mesh(cg, coneMat); cm.renderOrder = 4; cm.name = 'w_cones'; cm.frustumCulled = false; group.add(cm); disposables.push(cg, coneMat);
  }

  // ═════════ 실시간 조명 등록 ═════════
  const handles = all.map(l => engine.lights.add({ x: l.x, y: l.y, z: l.z, color: l.color, intensity: l.intensity * (l.rt ?? .45), distance: l.distance, kind: 'static' }));
  const flick = []; all.forEach((l, i) => { if (l.flicker) flick.push({ i, h: handles[i], base: handles[i].intensity, grp: l.grp || 1 }); });
  // 다른 담당의 등 유리 재질: 정전과 깜빡임에 맞춰 밝기를 바꾼다
  const emis = new Map();
  for (const l of subLamps) if (l.emissive && !emis.has(l.emissive)) { const mt = l.emissive, isE = !!(mt.emissive && mt.emissive.isColor && (mt.emissive.r + mt.emissive.g + mt.emissive.b) > 0); emis.set(mt, { mt, isE, base: isE ? (mt.emissiveIntensity ?? 1) : mt.color.clone(), grp: l.flicker ? l.grp : 0 }); }
  const emisList = [...emis.values()], lensBase = [1, 1, 1], fv = [1, 1, 1];

  function heightAt(x, z) {
    let h;
    if (train && train.heightAt) { try { h = train.heightAt(x, z); if (h != null && h === h) return h; } catch (e) { console.warn('[world] train.heightAt', e); train.heightAt = null; } }
    if (rooms && rooms.heightAt) { try { h = rooms.heightAt(x, z); if (h != null && h === h) return h; } catch (e) { console.warn('[world] rooms.heightAt', e); rooms.heightAt = null; } }
    if (z > 25 && z < 27 && x >= X0 && x < X1) { const d = Math.min(z - 25, 27 - z); return -CANAL_D * Math.min(1, d / BANK); }
    return 0;
  }

  const info = { tris: Math.round(tris), meshes: meshes.length, lamps: all.length };
  await tick(1, '터널 준비 끝');

  return {
    heightAt, anchors, info, group, lamps: all,
    update(dt, ctx) {
      const t = ctx.time, pw = ctx.power == null ? 1 : ctx.power;
      // 깜빡임: 묶음 1 은 자주 끊기고, 묶음 2 는 가끔 어두워진다
      const a = hash(t * 17 | 0, 71), b = hash(t * 9 | 0, 33);
      fv[1] = a < .22 ? .08 : a < .34 ? .5 : 1; fv[2] = b < .1 ? .15 : (.85 + .15 * Math.sin(t * 40));
      for (let g = 0; g < 3; g++) mats['lens' + g].color.setScalar(lensBase[g] * fv[g] * pw);
      for (let k = 0; k < flick.length; k++) { const f = flick[k], v = fv[f.grp] || 1; f.h.intensity = f.base * v; gI[f.i] = v; }
      if (flick.length) gIAttr.needsUpdate = true;
      for (let k = 0; k < emisList.length; k++) { const e = emisList[k], v = (fv[e.grp] || 1) * pw; if (e.isE) e.mt.emissiveIntensity = e.base * v; else e.mt.color.copy(e.base).multiplyScalar(v); }
      glowMat.uniforms.uPower.value = pw; if (coneMat) coneMat.uniforms.uPower.value = pw;
      glowMat.uniforms.uScale.value = engine.renderer.domElement.height / (2 * Math.tan(engine.camera.fov * Math.PI / 360));
      if (train && train.update) { try { train.update(dt, ctx); } catch (e) { console.warn('[world] train.update', e); train.update = null; } }
      if (rooms && rooms.update) { try { rooms.update(dt, ctx); } catch (e) { console.warn('[world] rooms.update', e); rooms.update = null; } }
    },
    onEvent(ev, ctx) { if (train && train.onEvent) { try { train.onEvent(ev, ctx); } catch { } } if (rooms && rooms.onEvent) { try { rooms.onEvent(ev, ctx); } catch { } } },
    reset() { if (rooms && rooms.reset) rooms.reset(); },
    setBreaker(v) { if (rooms && rooms.setBreaker) rooms.setBreaker(v); }, setHatch(v) { if (rooms && rooms.setHatch) rooms.setHatch(v); },
    dispose() { for (const h of handles) h.remove(); engine.scene.remove(group); for (const d of disposables) d.dispose(); for (const k in GEO) GEO[k].dispose(); },
  };
}
