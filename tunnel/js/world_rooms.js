// 작업실 여섯 칸, 움푹한 곳, 무너진 양 끝, 환기 수직구와 사다리. world.js 가 불러 조명을 굽는다.
import { THREE } from './lib.js';
import { G, m, clamp, hash } from './const.js';
import { getAnchors } from './anchors.js';
import { Builder, xf, decalTable, textPlate } from './build.js';

const RH = m(2.9);
const TILES = { block: 2, concrete: 3, floor: 3, rock: 3, metal: 1, paint: 2, rust: 1.5, wood: 1, panel: 2 };

export async function buildRooms(engine, sim, env) {
  const { W, T } = G, tex = engine.tex, A = getAnchors(sim), D = await decalTable(), tAt = env.tileAt, lamps = [], meshes = [];
  const V2 = a => new THREE.Vector2(a, a), basic = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
  const flat = (c, r, me) => engine.bakeMaterial(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: me, vertexColors: true }));
  const plateMat = t => engine.bakeMaterial(new THREE.MeshStandardMaterial({ map: t, roughness: .9, metalness: 0, vertexColors: true }));
  const mats = {
    block: tex.mat('block', { vertexColors: true, color: 0xd9dad2, normalScale: V2(1.1) }), concrete: tex.mat('concrete', { vertexColors: true, color: 0xa5a6a2 }), floor: tex.mat('floor', { vertexColors: true, color: 0x9c9e9e }), rock: tex.mat('rock', { vertexColors: true, color: 0x857d72, normalScale: V2(1.7) }),
    metal: tex.mat('metal_dark', { vertexColors: true, color: 0xc0c4c8 }), paint: tex.mat('metal_paint', { vertexColors: true }), rust: tex.mat('rust', { vertexColors: true }), wood: tex.mat('wood', { vertexColors: true }),
    soft: flat(0xffffff, .85, 0), steel: flat(0xb9bec6, .3, .85), dark: flat(0x17181b, .7, .1),
    lit: basic(0xf4f1e4, 1.5), flick: basic(0xf4f1e4, 1.5), ledG: basic(0x3dff8a, 1.4), ledR: basic(0xff4030, 1.4), ledA: basic(0xffb238, 1.4), scr: basic(0x7fc4ff, .9), sky: basic(0x9fc6ff, 1.2),
    decal: engine.bakeMaterial(new THREE.MeshStandardMaterial({ map: tex.load('assets/tex/decals.webp', true), alphaTest: .4, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    sack0: plateMat(textPlate(['소석회', '수산화칼슘 20kg'], { bg: '#e6dcc4' })), sack1: plateMat(textPlate(['시멘트', '40kg'], { bg: '#b9b4a8' })), sack2: plateMat(textPlate(['석고', '황산칼슘 25kg'], { bg: '#ded9ce' })), sandp: plateMat(textPlate(['방화사', '마른 모래'], { bg: '#c22a1e', fg: '#fff' })),
    route: plateMat(textPlate([], { w: 512, h: 160, bg: '#16202a', draw: (g, w, h) => { g.strokeStyle = '#6fd0a0'; g.lineWidth = 6; g.beginPath(); g.moveTo(24, 92); g.lineTo(w - 24, 92); g.stroke(); g.strokeStyle = '#4aa0d8'; g.beginPath(); g.moveTo(24, 62); g.lineTo(w - 24, 62); g.stroke(); for (let i = 0; i < 13; i++) { g.fillStyle = i === 6 ? '#ff5038' : '#ffe6a8'; g.beginPath(); g.arc(34 + i * 37, i % 3 ? 92 : 62, i === 6 ? 11 : 6, 0, 7); g.fill(); } } })),
  };
  const B = new Builder(TILES); const DOOR = { '펌프실': 'door_pump', '배전실': 'door_power', '자재 창고': 'door_storage', '의무실': 'door_medical', '관제실': 'door_control', '환기실': 'door_vent' };
  const flush = (name, x) => { for (const me of B.meshes(mats, { name, cast: ['paint', 'wood', 'rock', 'soft', 'metal'] })) meshes.push(me); };
  let fanBig = null, lever = null, hatch = null; const leds = [mats.ledG, mats.ledA], ledBase = leds.map(q => q.color.clone());

  // ── 방 ──
  for (const r of sim.rooms) {
    const x0 = r.x0, x1 = r.x1 + 1, z0 = r.y0, z1 = r.y1 + 1, mx = (x0 + x1) / 2, w = x1 - x0;
    B.tint(1); B.quad('floor', [x0, .004, z0], [0, 0, z1 - z0 + 1], [w, 0, 0], 5, Math.ceil(w)); B.tint(.8); B.quad('concrete', [x0, RH, z0], [w, 0, 0], [0, 0, z1 - z0], Math.ceil(w), 4);
    B.tint(1); B.quad('block', [x0, 0, z0], [w, 0, 0], [0, RH, 0], Math.ceil(w), 3); B.quad('block', [x0, 0, z1], [0, 0, z0 - z1], [0, RH, 0], 4, 3); B.quad('block', [x1, 0, z0], [0, 0, z1 - z0], [0, RH, 0], 4, 3);
    for (let x = x0; x < x1; x++) { // 문이 있는 앞벽 안쪽
      const door = tAt(x, 7) === T.ROOM; if (!door) { B.tint(1); B.quad('block', [x + 1, 0, z1], [-1, 0, 0], [0, RH, 0], 1, 3); continue; }
      B.tint(1); B.quad('block', [x + 1, m(2.15), z1], [-1, 0, 0], [0, RH - m(2.15), 0]); B.tint(.7); B.quad('concrete', [x, m(2.15), z1], [1, 0, 0], [0, 0, 1]);
      if (tAt(x - 1, 7) !== T.ROOM) { B.tint(.8); B.quad('block', [x, 0, z1 + 1], [0, 0, -1], [0, m(2.15), 0], 1, 2); B.tint(.35, .42, .38); B.geo('paint', new THREE.BoxGeometry(.07, m(2.08), 1), xf(x + .12, m(1.04), z1 - .45, 0, .18, 0)); B.tint(.9); B.cbox('steel', x + .22, m(1), z1 - .8, .08, .05, .2); }
      if (tAt(x + 1, 7) !== T.ROOM) { B.tint(.8); B.quad('block', [x + 1, 0, z1], [0, 0, 1], [0, m(2.15), 0], 1, 2); }
    }
    // 천장 배관과 등
    for (let q = 0; q < 3; q++) { B.tint([.5, .7, .4][q]); B.tube(q === 1 ? 'rust' : 'metal', [x0, RH - .16 - q * .02, z0 + .5 + q * .22], [x1, RH - .16 - q * .02, z0 + .5 + q * .22], .05 + q * .015, 8); }
    for (let q = 0; q < 2; q++) { const x = x0 + w * (.28 + q * .44), z = (z0 + z1) / 2 + .3, fl = hash(r.x0, q) < .4; B.tint(.5); B.cbox('metal', x, RH - .1, z, 1.5, .08, .22); B.tint(1); B.cbox(fl ? 'flick' : 'lit', x, RH - .155, z, 1.4, .03, .12); lamps.push({ x, y: RH - .5, z, color: r.name === '의무실' ? 0xeaf4ff : 0xfff0d2, intensity: 14, distance: 8, flicker: fl ? 1 : 0, emissive: fl ? mats.flick : mats.lit }); }
    const dd = D[DOOR[r.name]]; for (let x = x0; x < x1; x++) if (dd && tAt(x, 7) === T.ROOM && tAt(x - 1, 7) !== T.ROOM) { B.tint(1.6); B.decal('decal', dd.uv, x + 1, m(2.42), z1 + 1.03, 0, 1, m(.95), m(.32)); }

    if (r.name === '펌프실') {
      const v = A.valve; for (const x of [x0 + 1.6, x1 - 1.9]) { B.hex(0x2f6a8c); B.cyl('paint', x, m(.42), z0 + .85, .42, 1.3, { rz: Math.PI / 2, seg: 20 }); B.cyl('paint', x + .75, m(.42), z0 + .85, .5, .14, { rz: Math.PI / 2, seg: 20 }); B.tint(.5); B.cbox('metal', x, .1, z0 + .85, 1.7, .2, .8); B.tint(.8); B.tube('steel', [x - .6, m(.42), z0 + .85], [x - 1.0, m(.42), z0 + .85], .1); }
      B.tint(.75); for (const [yy, rr] of [[m(1.0), .17], [m(1.9), .12]]) { B.tube('rust', [x0, yy, z0 + .24], [x1, yy, z0 + .24], rr, 12); for (let x = x0 + 1; x < x1; x += 2.1) B.cyl('metal', x, yy, z0 + .24, rr * 1.4, .09, { rz: Math.PI / 2 }); }
      B.hex(0xd22f22); B.geo('paint', new THREE.TorusGeometry(.27, .035, 8, 22), xf(v.x, m(1.0), v.z + .22)); for (let q = 0; q < 3; q++) B.tube('paint', [v.x - Math.cos(q * 2.09) * .27, m(1) - Math.sin(q * 2.09) * .27, v.z + .22], [v.x, m(1), v.z + .22], .018); B.tint(.7); B.tube('steel', [v.x, m(1), v.z - .1], [v.x, m(1), v.z + .24], .035);
      B.tint(.9); B.box('paint', x1 - .3, m(.9), z0 + 1.5, x1 - .02, m(1.9), z0 + 2.7, 'xYyzZ'); for (let q = 0; q < 6; q++) { B.hex(0xf4efe2); B.cyl('soft', x1 - .32, m(1.65) - (q / 3 | 0) * .42, z0 + 1.75 + (q % 3) * .34, .12, .03, { rz: Math.PI / 2, seg: 18 }); B.tint(.1); B.tube('dark', [x1 - .34, m(1.65) - (q / 3 | 0) * .42, z0 + 1.75 + (q % 3) * .34], [x1 - .34, m(1.65) - (q / 3 | 0) * .42 + .07, z0 + 1.79 + (q % 3) * .34], .008, 4); }
    } else if (r.name === '배전실') {
      const k = A.breaker; for (let q = 0; q < Math.floor(w / 1.1); q++) { const x = x0 + .1 + q * 1.1; if (Math.abs(x + .5 - k.x) < 1.0) continue; B.tint(.48, .53, .55); B.box('paint', x, 0, z0, x + 1.04, m(2.1), z0 + .7, 'xXYZ', 1); B.tint(.2); B.box('dark', x + .5, m(.1), z0 + .7, x + .53, m(2.0), z0 + .705, 'Z'); for (let j = 0; j < 7; j++) { B.tint(1); B.cbox(hash(q, j) < .55 ? 'ledG' : hash(q, j) < .8 ? 'ledA' : 'ledR', x + .16 + (j % 4) * .22, m(1.72) - (j / 4 | 0) * .16, z0 + .71, .055, .055, .02); } for (let j = 0; j < 5; j++) { B.tint(.1); B.box('dark', x + .12, m(.35) + j * .07, z0 + .7, x + .92, m(.35) + j * .07 + .03, z0 + .706, 'Z'); } if (D.hv && q % 2) { B.tint(1); B.decal('decal', D.hv.uv, x + .52, m(1.25), z0 + .72, 0, 1, m(.26), m(.3)); } }
      B.hex(0xd8d2be); B.box('paint', k.x - .95, m(.25), z0, k.x + .95, m(2.15), z0 + .32, 'xXYyZ', 1); B.tint(.08); B.box('dark', k.x - .3, m(.85), z0 + .32, k.x + .3, m(1.75), z0 + .325, 'Z'); for (const s of [-1, 1]) for (let j = 0; j < 6; j++) { B.tint(.12); B.cbox('dark', k.x + s * .62, m(.7) + j * .23, z0 + .34, .4, .15, .05); B.tint(.8); B.cbox('soft', k.x + s * .62 + .05, m(.7) + j * .23, z0 + .38, .08, .08, .06); }
      B.tint(1); for (let j = 0; j < 4; j++) B.cbox(j < 3 ? 'ledG' : 'ledA', k.x - .24 + j * .16, m(1.95), z0 + .33, .07, .07, .03); if (D.hv) B.decal('decal', D.hv.uv, k.x, m(2.45), z0 + .02, 0, 1, m(.4), m(.45));
      const lg = new THREE.Group(), lm = flat(0xd8241a, .4, .1), h = new THREE.Mesh(new THREE.BoxGeometry(.16, .62, .1), lm), kn = new THREE.Mesh(new THREE.BoxGeometry(.42, .13, .13), lm); h.position.y = .28; kn.position.y = .58; for (const q of [h, kn]) { const n = q.geometry.attributes.position.count; q.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); } lg.add(h, kn); lg.position.set(k.x, m(1.3), z0 + .4); meshes.push(lg); lever = lg;
      B.tint(.4); for (let q = 0; q < 5; q++) B.tube('dark', [x0 + 1 + q * .1, m(2.1), z0 + .35], [x0 + 1 + q * .1, RH, z0 + .35], .035);
    } else if (r.name === '자재 창고') {
      const l = A.lime, names = ['sack0', 'sack1', 'sack2']; for (let q = 0; q < 3; q++) for (let j = 0; j < 4; j++) { const x = l.x - 1.05 + q * 1.0, y = .14 + j * .26, z = l.z + .2; B.hex([0xe6dcc4, 0xb9b4a8, 0xded9ce][q]); B.geo('soft', new THREE.CapsuleGeometry(.14, .62, 4, 10), xf(x, y, z, 0, (hash(q, j) - .5) * .2, Math.PI / 2, 1, 1, 2)); B.tint(1); const p = B.bk(names[q]), base = p.p.length / 3, zz = z + .29; p.p.push(x - .33, y - .09, zz, x + .33, y - .09, zz, x - .33, y + .11, zz - .02, x + .33, y + .11, zz - .02); for (let c = 0; c < 4; c++) { p.n.push(0, 0, 1); p.c.push(1, 1, 1); } p.u.push(0, 0, 1, 0, 0, 1, 1, 1); p.i.push(base, base + 1, base + 2, base + 1, base + 3, base + 2); }
      const sx = x0 + 5.1; for (let j = 0; j < 4; j++) { B.tint(.7, .4, .2); B.box('paint', sx, m(.15) + j * m(.6), z0 + .05, sx + 2.6, m(.15) + j * m(.6) + .05, z0 + .6, 'xXYyZ', 1); for (let q = 0; q < 5; q++) { const t = hash(j * 5 + q, 9), xx = sx + .28 + q * .5, yy = m(.2) + j * m(.6) + .02; if (t < .35) { B.tint(.9 + t); B.cbox('wood', xx, yy + .17, z0 + .33, .42, .34, .4); } else if (t < .6) { B.hex(0xd9a63a); B.ball('soft', xx, yy + .12, z0 + .33, .17, .14, .2); } else if (t < .85) { B.hex([0x3a6ea5, 0xb04030, 0x4a8a5a][q % 3]); B.cyl('steel', xx, yy + .15, z0 + .33, .14, .3); } } } for (const x of [sx, sx + 2.6]) for (const z of [z0 + .08, z0 + .58]) { B.tint(.7, .4, .2); B.box('paint', x - .03, 0, z - .03, x + .03, m(2.3), z + .03, 'xXzZ'); }
      const pp = A.pipe; for (let q = 0; q < 5; q++) { B.tint(.7 + q * .06); B.tube('steel', [pp.x - .3 + q * .15, 0, pp.z + .5], [pp.x - .25 + q * .13, m(2), pp.z - .22], .035, 8); }
      B.tint(.8); for (const s of [-1, 1]) B.cyl('wood', x1 - 1.4, .55, z1 - .9 + s * .28, .55, .06, { rx: Math.PI / 2, seg: 22 }); B.tint(.15); B.cyl('dark', x1 - 1.4, .55, z1 - .9, .32, .5, { rx: Math.PI / 2, seg: 18 });
    } else if (r.name === '의무실') {
      const k = A.medbox; B.tint(1.1); B.box('paint', k.x - .45, m(1.05), z0, k.x + .45, m(1.8), z0 + .28, 'xXYyZ'); B.hex(0x1f9a58); B.cbox('soft', k.x, m(1.43), z0 + .29, .5, .15, .02); B.cbox('soft', k.x, m(1.43), z0 + .29, .15, .5, .02);
      for (const x of [x0 + 1.5, x1 - 1.6]) { B.hex(0x8f9aa2); B.box('paint', x - 1.1, m(.42), z0 + .35, x + 1.1, m(.5), z0 + 1.35, 'xXyzZ'); for (const a of [-1, 1]) for (const c of [.45, 1.25]) B.tube('steel', [x + a, 0, z0 + c], [x + a, m(.5), z0 + c], .035); B.hex(0xe8ecee); B.geo('soft', new THREE.BoxGeometry(2.1, .18, .95), xf(x, m(.56), z0 + .85)); B.hex(0x9cc4d8); B.geo('soft', new THREE.BoxGeometry(1.3, .05, 1.0), xf(x + .4, m(.64), z0 + .85)); B.hex(0xffffff); B.geo('soft', new THREE.CapsuleGeometry(.14, .5, 4, 8), xf(x - .8, m(.68), z0 + .85, Math.PI / 2, 0, 0)); }
      B.hex(0xdfe6e4); B.box('paint', x1 - .5, 0, z1 - 2, x1, m(1.9), z1 - .8, 'xYzZ', 1); B.hex(0xe07a30); B.box('soft', x0 + .02, m(1.2), z1 - 2.6, x0 + .1, m(1.6), z1 - .5, 'XYyzZ');
    } else if (r.name === '관제실') {
      B.tint(.42, .47, .5); B.box('paint', x0 + .7, 0, z0 + .55, x1 - .7, m(.78), z0 + 1.35, 'xXYZ', 1); B.tint(.3, .33, .36); B.geo('paint', new THREE.BoxGeometry(w - 1.5, .06, .5), xf(mx, m(.86), z0 + .78, .35, 0, 0));
      for (let q = 0; q < 5; q++) { const x = x0 + 1.4 + q * ((w - 2.8) / 4); B.tint(.12); B.box('dark', x - .5, m(1.02), z0 + .25, x + .5, m(1.62), z0 + .32, 'xXYyzZ'); B.tint(q % 2 ? .06 : 1); B.box(q % 2 ? 'dark' : 'scr', x - .45, m(1.06), z0 + .322, x + .45, m(1.58), z0 + .325, 'Z'); B.tint(.3); B.cbox('dark', x, m(.94), z0 + .3, .1, .3, .08); for (let j = 0; j < 9; j++) { B.tint(1); B.cbox(['ledG', 'ledA', 'ledR'][j % 3], x - .4 + j * .1, m(.875) - .02, z0 + .93, .05, .03, .05); } }
      { const p = B.bk('route'), base = 0; B.tint(1); p.p.push(mx - 2.2, m(1.85), z0 + .03, mx + 2.2, m(1.85), z0 + .03, mx - 2.2, m(2.6), z0 + .03, mx + 2.2, m(2.6), z0 + .03); for (let c = 0; c < 4; c++) { p.n.push(0, 0, 1); p.c.push(1.6, 1.6, 1.6); } p.u.push(0, 0, 1, 0, 0, 1, 1, 1); p.i.push(0, 1, 2, 1, 3, 2); }
      const rd = A.radio; B.tint(.14); B.cbox('dark', rd.x, m(.95), rd.z + .4, .5, .28, .34); B.tint(1); B.cbox('ledA', rd.x + .14, m(1.0), rd.z + .575, .14, .07, .01); B.tint(.2); B.tube('dark', [rd.x + .34, m(.82), rd.z + .5], [rd.x + .42, m(1.12), rd.z + .62], .015); B.ball('dark', rd.x + .42, m(1.14), rd.z + .63, .05);
      B.tint(.2); B.cyl('dark', mx + 1.2, m(.25), z0 + 2.1, .04, m(.5)); B.geo('dark', new THREE.BoxGeometry(.6, .1, .6), xf(mx + 1.2, m(.48), z0 + 2.1, 0, .5, 0)); B.geo('dark', new THREE.BoxGeometry(.56, .7, .09), xf(mx + 1.35, m(.85), z0 + 2.4, -.12, .5, 0));
      lamps.push({ x: mx, y: m(1.4), z: z0 + 1.6, color: 0x7fc4ff, intensity: 7, distance: 5, flicker: 0, emissive: mats.scr });
    } else {
      const f = A.bigfan, R = 1.15, y = m(1.55); B.tint(.06); B.geo('dark', new THREE.CircleGeometry(R, 28), xf(f.x, y, z0 + .03)); B.tint(.7); B.geo('metal', new THREE.TorusGeometry(R, .1, 8, 30), xf(f.x, y, z0 + .16)); for (let q = 1; q < 5; q++) B.geo('steel', new THREE.TorusGeometry(R * q / 5, .012, 4, 28), xf(f.x, y, z0 + .36)); for (let q = 0; q < 8; q++) B.tube('steel', [f.x, y, z0 + .36], [f.x + Math.cos(q * .785) * R, y + Math.sin(q * .785) * R, z0 + .36], .012, 4);
      fanBig = new THREE.Group(); const fg = new THREE.BoxGeometry(.95, .42, .04).translate(.55, 0, 0), fm = tex.mat('metal_dark', { color: 0x9aa0a8 }); for (let q = 0; q < 5; q++) { const me = new THREE.Mesh(fg, fm); me.rotation.set(.5, 0, 0); const h = new THREE.Group(); h.rotation.z = q * Math.PI * 2 / 5; h.add(me); fanBig.add(h); } fanBig.position.set(f.x, y, z0 + .2); fanBig.traverse(o => { o.userData.noBake = true; }); meshes.push(fanBig);
      B.tint(.8); B.box('metal', x0, m(2.05), z1 - 1.4, x1, m(2.6), z1 - .6, 'xXYyzZ', 1); for (let x = x0 + 1.2; x < x1; x += 1.9) { B.tint(.5); B.box('metal', x - .04, m(2.02), z1 - 1.44, x + .04, m(2.63), z1 - .56, 'xXYyzZ'); } for (const s of [-1, 1]) { B.hex(0x5a7d8c); B.box('paint', f.x + s * 3 - .7, 0, z0, f.x + s * 3 + .7, m(1.7), z0 + .9, 'xXYZ', 1); }
    }
    flush('room_' + r.name);
  }
  // ── 방이 아닌 움푹한 곳 (2~7 줄) ──
  const isOpen = (x, z) => { const t = tAt(x, z); return z < 8 && z >= 2 && t !== T.ROCK && t !== T.WALL; }, inRoom = x => sim.rooms.some(r => x >= r.x0 - 1 && x <= r.x1 + 1);
  for (let x = 2; x < W - 2; x++) for (let z = 2; z < 8; z++) {
    if (!isOpen(x, z) || inRoom(x)) continue; const wob = (a, b) => (hash(a, b) - .5) * .28; B.tint(.75); B.quad('floor', [x, .003, z], [0, 0, 1], [1, 0, 0]); B.tint(.55); B.quad('rock', [x, m(2.7) + wob(x, z), z], [1, 0, 0], [0, 0, 1], 2, 2);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, -1]]) if (!isOpen(x + dx, z + dz) && z + dz < 8) { B.tint(.7 + hash(x, z) * .3); if (dz) B.quad('rock', [x, 0, z], [1, 0, 0], [0, m(2.9), 0], 2, 4); else if (dx < 0) B.quad('rock', [x, 0, z + 1], [0, 0, -1], [0, m(2.9), 0], 2, 4); else B.quad('rock', [x + 1, 0, z], [0, 0, 1], [0, m(2.9), 0], 2, 4); for (let q = 0; q < 2; q++) { const s = .18 + hash(x + q, z) * .3; B.rock('rock', x + .5 + dx * .5 + wob(x, q), hash(x, z + q) * m(2), z + .5 + dz * .5 + wob(z, q), s, x + q * 3.3 + z); } }
    if (tAt(x, z) === T.RUBBLE) for (let q = 0; q < 5; q++) { B.tint(.7 + hash(x, q) * .4); B.rock(q % 3 ? 'rock' : 'concrete', x + .5 + (hash(x, q) - .5) * .7, .12 + hash(z, q) * .5, z + .5 + (hash(z + x, q) - .5) * .7, .25 + hash(q, x) * .25, x * 1.3 + q); }
    if (x % 5 === 0 && z === 6) { B.tint(.9); B.box('wood', x - .1, 0, z + .8, x + .1, m(2.6), z + 1, 'xXzZ', 1); }
  }
  // 방화사 통
  { const s = A.sand; B.hex(0xc22a1e); for (const d of [-.32, .32]) { B.cyl('paint', s.x + d, .26, s.z, .27, .5, { r2: .31, seg: 18 }); B.hex(0xb99a68); B.geo('soft', new THREE.CircleGeometry(.28, 16).rotateX(-Math.PI / 2), xf(s.x + d, .48, s.z)); B.hex(0xc22a1e); B.geo('steel', new THREE.TorusGeometry(.3, .012, 4, 16, Math.PI), xf(s.x + d, .52, s.z)); } B.box('paint', s.x - .8, m(.75), s.z - .32, s.x + .8, m(1.6), s.z - .26, 'xXyYZ'); { const p = B.bk('sandp'), z = s.z - .255; p.p.push(s.x - .72, m(.85), z, s.x + .72, m(.85), z, s.x - .72, m(1.5), z, s.x + .72, m(1.5), z); for (let c = 0; c < 4; c++) { p.n.push(0, 0, 1); p.c.push(1, 1, 1); } p.u.push(0, 0, 1, 0, 0, 1, 1, 1); p.i.push(0, 1, 2, 1, 3, 2); } B.tint(.8); B.tube('wood', [s.x + .62, .02, s.z + .2], [s.x + .72, m(1.05), s.z - .2], .025); lamps.push({ x: s.x, y: m(2), z: s.z + .8, color: 0xffb070, intensity: 9, distance: 6, flicker: 0 }); }
  flush('alcove');

  // ── 무너진 양 끝 ──
  for (const s of [-1, 1]) {
    const e = s < 0 ? 2 : W - 2, X = d => e - s * d;               // d: 끝에서 안쪽으로의 거리
    for (let q = 0; q < 150; q++) { const d = hash(q, 11 + s) ** 1.5 * 6.5, z = 8 + hash(q, 21 + s) * 19.5, top = m(7.5) * (1 - d / 6.6) ** 1.25, y = hash(q, 31 + s) * top, r = .45 + hash(q, 41 + s) * .85 * (1 - d / 9), sol = G.SOLID[tAt(X(d) | 0, z | 0)]; if (!sol && y < m(2.2) && d > 1.6) continue; B.tint(.55 + hash(q, 7) * .55); B.rock(q % 4 ? 'rock' : 'concrete', X(d), y, z, r, q * 1.37, .75); }
    for (let x = 0; x < 8; x++) for (let z = 8; z < 28; z++) { const xx = s < 0 ? 1 + x : W - 2 - x; if (tAt(xx, z) !== T.RUBBLE) continue; for (let q = 0; q < 5; q++) { B.tint(.6 + hash(xx + q, z) * .5); B.rock(q % 3 ? 'rock' : 'concrete', xx + .5 + (hash(xx, z + q) - .5) * .6, .1 + q * .16, z + .5 + (hash(z, xx + q) - .5) * .6, .42 - q * .045, xx + z * 1.7 + q); } }
    B.tint(.5); B.box('rock', s < 0 ? 0 : W - 2, 0, 7, s < 0 ? 2.1 : W, m(8.6), 28.5, s < 0 ? 'X' : 'x', 1.4);
    for (let q = 0; q < 12; q++) { const d = 1 + hash(q, 51 + s) * 4, z = 9 + hash(q, 52) * 15, y = 1 + hash(q, 53) * 5; B.tint(.7); B.tube('rust', [X(d), y, z], [X(d + .8 + hash(q, 54)), y - .3 - hash(q, 55), z + (hash(q, 56) - .5)], .022, 5); }
    lamps.push({ x: X(6), y: m(3), z: 16, color: 0xff7a3a, intensity: 12, distance: 12, flicker: 1 });
  }
  flush('collapse');

  // 대기 구역의 얇은 접이식 단열 방석. 배수구와 주 통로는 비워 두고 접지 높이도 함께 맞춘다.
  const pads=sim.smap?[[74.42,21.48],[75.65,21.48],[74.42,20.5],[75.65,20.5]]:[];
  const padHeight=.019;
  for(const [i,[x,z]] of pads.entries()){
    B.hex(0x203f48);B.cbox('soft',x,.008,z,1.08,.016,.856);
    B.hex(i%3?0x598986:0x52847e);
    B.quad('soft',[x-.514,padHeight,z-.401],[0,0,.802],[1.028,0,0]);
    B.hex(0x355f60);
    for(const dx of [-.254,0,.254])B.quad('soft',[x+dx-.006,padHeight+.001,z-.401],[0,0,.802],[.012,0,0]);
    B.hex(0xe1b869);
    B.quad('soft',[x+.387,padHeight+.001,z+.296],[0,0,.064],[.106,0,0]);
  }
  if(pads.length)flush('emergency_pads');

  // ── 환기 수직구와 사다리 ──
  { const v = A.ladder, top = m(8.6), lz = v.z + .2; B.tint(.95); for (const s of [-.3, .3]) B.tube('steel', [v.x + s, 0, lz], [v.x + s, top, lz], .038, 8); for (let y = .35; y < top; y += .4) B.tube('steel', [v.x - .3, y, lz], [v.x + .3, y, lz], .024, 6);
    for (let q = 0; q < 6; q++) { B.tint(.8); B.geo('steel', new THREE.TorusGeometry(.62, .022, 5, 18, Math.PI * 1.25), xf(v.x, m(2.6) + q * .95, lz - .28, Math.PI / 2, 0, -Math.PI * .125 + Math.PI)); }
    B.tint(.6); B.geo('concrete', new THREE.CylinderGeometry(1.35, 1.35, m(2.2), 20, 1, true).scale(-1, 1, 1), xf(v.x, m(8.2), v.z)); B.hex(0xe0b020); for (let q = 0; q < 24; q++) if (q % 2) B.geo('soft', new THREE.RingGeometry(1.1, 1.28, 3, 1, q * Math.PI / 12, Math.PI / 12).rotateX(-Math.PI / 2), xf(v.x, .012, v.z)); if (D.exit_r) { B.tint(1.5); B.decal('decal', D.exit_r.uv, v.x, m(2.45), v.z - .32, 0, 1, m(.9), m(.45)); B.decal('decal', D.exit_l.uv, v.x, m(2.45), v.z - .34, 0, -1, m(.9), m(.45)); }
    flush('shaft'); hatch = new THREE.Group(); const hm = tex.mat('rust', { color: 0xb0a090 }), disc = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, .14, 24), hm); disc.position.x = 1.15; hatch.add(disc); hatch.position.set(v.x - 1.15, m(9.1), v.z); meshes.push(hatch);
    lamps.push({ x: v.x, y: m(5.4), z: v.z, color: 0xa9cbff, intensity: 34, distance: 14, flicker: 0 });
    const cg = new THREE.CylinderGeometry(1.0, 1.9, m(8), 28, 8, true), cm = new THREE.ShaderMaterial({ uniforms: { uTime: engine.uniforms.uTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vH; varying vec3 vN, vV;\nvoid main(){ vH = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }', fragmentShader: 'uniform float uTime; varying float vH; varying vec3 vN, vV;\nvoid main(){ float e = abs(dot(normalize(vN), normalize(vV))); float a = pow(e, 1.7) * (.25 + .75 * vH) * (.9 + .1 * sin(uTime * .7 + vH * 9.)) * .11 * smoothstep(.5, 3., length(vV)) * exp(-.0009 * dot(vV, vV)); gl_FragColor = vec4(vec3(.62, .78, 1.) * a, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const cone = new THREE.Mesh(cg, cm); cone.position.set(v.x, m(4), v.z); cone.userData.noBake = true; cone.renderOrder = 4; meshes.push(cone); }

  let on = true, lv = 1, open = 0, hv = 0, spin = 0, byHand=false;
  return {
    meshes, lamps, heightAt: (x, z) => {
      if(z>=2&&z<8)return 0;
      if(x>73.8&&x<76.25&&z>20&&z<22&&pads.some(([u,v])=>Math.abs(x-u)<=.54&&Math.abs(z-v)<=.428))return padHeight;
      return null;
    },
    setBreaker(v) { on = !!v; }, setHatch(v) {
      if(typeof v==='number'){byHand=true;open=hv=Math.min(1,Math.max(0,v));}
      else {open=v?1:0;if(!v)byHand=false;}
    }, reset() { on = true; open = hv = 0;byHand=false; },
    update(dt, ctx) {
      const t = on ? 1 : 0; lv += (t - lv) * Math.min(1, dt * 12); if (lever) lever.rotation.x = (1 - lv) * 2.5 + .12; hv += (open - hv) * Math.min(1, dt * 3);
      if(hatch){
        // 카메라가 +Z를 바라보므로 화면 왼쪽 경첩은 +X에 있다. 구판의 스위치는 원래 방향을 쓴다.
        const side=byHand?1.15:-1.15;
        hatch.position.x=A.ladder.x+side;hatch.children[0].position.x=-side;
        hatch.rotation.z=hv*(byHand?-1.55:1.6);
      }
      for (let i = 0; i < leds.length; i++) leds[i].color.copy(ledBase[i]).multiplyScalar(on ? 1 : .05); spin += dt * (on ? 2.6 : .25); if (fanBig) fanBig.rotation.z = spin;
    },
  };
}
