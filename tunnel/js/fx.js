// 움직이는 것 전부: 젖은 바닥, 얼음, 불, 전기, 연기, CO₂ 안개, 끊어진 전차선, 폭발, 먼지. 물건과 돌은 fx_items.js.
import { THREE } from './lib.js';
import { G, m, clamp, hash, at } from './const.js';
import { FR, makeShared, GLSL_COMMON, buildAtlas, quadGeo, iattr, PREMULT, ADD, Sprites, Lines, Streaks, Motes } from './fx_core.js';

const R = (a = 1, b = 0) => b + Math.random() * a, RS = a => (Math.random() - .5) * 2 * a;

// ── 불꽃: 노이즈로 일렁이는 세로 빌보드 ──
class Flames {
  constructor(cap, U, noise) {
    this.cap = cap; this.n = 0; const g = this.geo = quadGeo(0, 1); this.aP = iattr(g, 'iP', new Float32Array(cap * 4)); this.aM = iattr(g, 'iM', new Float32Array(cap * 4)); g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ uniforms: { ...U, uN: { value: noise } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...PREMULT,
      vertexShader: `attribute vec4 iP, iM; varying vec2 vUv; varying vec4 vM; varying float vF; ${GLSL_COMMON}
        void main(){ vec3 c = iP.xyz; vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); float sway = sin(uTime * 3.1 + iM.x * 20.) * .08 * uv.y; vec3 w = c + r * ((position.x + sway) * iP.w * iM.w) + vec3(0., position.y * iP.w * 1.5, 0.); vUv = uv; vM = iM; vF = fogAt(c); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: `uniform sampler2D uN; varying vec2 vUv; varying vec4 vM; varying float vF; uniform float uTime;
        void main(){ vec2 p = vUv; float sp = 1.15 + vM.x * .5; float n = texture2D(uN, vec2(p.x * .55 + vM.x * 3.7, p.y * .42 - uTime * sp * .55)).r * .6 + texture2D(uN, vec2(p.x * 1.1 - vM.x * 5.1, p.y * .8 - uTime * sp * .95)).g * .4;
          float x = abs(p.x - .5) * 2., y = p.y; float body = (1. - smoothstep(.0, .95 - y * .62, x)) * smoothstep(0., .07, y); float v = body * (1.18 - y * .92) + (n - .5) * (.75 + y * .9); float a = smoothstep(.34, .62, v) * vM.y; if (a < .01) discard;
          float h = smoothstep(.42, 1.0, v); vec3 col = mix(vec3(1.4, .22, .02), vec3(3.2, 1.25, .16), h); col = mix(col, vec3(4.2, 3.0, 1.3), smoothstep(.75, 1.15, v)); col = mix(col, vec3(.25, .5, 1.6), (1. - smoothstep(.0, .16, y)) * .55);
          vec3 mg = mix(vec3(1.6, 1.9, 2.6), vec3(7., 7., 6.6), h); col = mix(col, mg, vM.z);
          gl_FragColor = vec4(col * a * vF, a * .25); 
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 28;
  }
  begin() { this.n = 0; }
  add(x, y, z, s, seed, a, mg, w) { if (this.n >= this.cap) return; const j = this.n++ * 4, P = this.aP.array, M = this.aM.array; P[j] = x; P[j + 1] = y; P[j + 2] = z; P[j + 3] = s; M[j] = seed; M[j + 1] = a; M[j + 2] = mg; M[j + 3] = w; }
  end() { this.geo.instanceCount = this.n; if (this.n) { this.aP.needsUpdate = this.aM.needsUpdate = true; } }
}

export async function createFx(engine, sim0) {
  const { W, H, T, SOLID } = G; let sim = sim0; const grp = new THREE.Group(); grp.name = 'fx'; engine.scene.add(grp);
  const U = makeShared(engine), atlas = await buildAtlas(), noise = engine.tex.load('assets/tex/noise.webp', false), low = () => engine.quality === 'low';
  const spr = new Sprites(1400, atlas, U), sparks = new Streaks(900, U), arcs = new Lines(420, U, 0), motes = new Motes(700, U), flames = new Flames(160, U, noise); grp.add(spr.mesh, sparks.mesh, arcs.mesh, motes.mesh, flames.mesh);
  let items = null; try { items = await (await import('./fx_items.js')).createItemFx(engine, sim, { spr, sparks, arcs, U, FR }); } catch (e) { console.warn('[fx] fx_items', e); }
  const limits = () => { const l = low(); spr.limit = l ? 420 : 1400; sparks.limit = l ? 260 : 900; motes.setCount(l ? 180 : 700); }; limits(); engine.onQuality.push(limits);
  const gy = (x, z) => engine.heightAt(x, z);

  // ── 바닥의 물, 얼음, 에탄올, 전류: 칸 격자를 한 장의 텍스처로 올려 한 셰이더로 그린다 ──
  const cells = new Uint8Array(W * H * 4), cellTex = new THREE.DataTexture(cells, W, H); cellTex.magFilter = cellTex.minFilter = THREE.LinearFilter; cellTex.needsUpdate = true;
  const NX = W * 2, NZ = H * 2, fg = new THREE.PlaneGeometry(W, H, NX, NZ).rotateX(-Math.PI / 2).translate(W / 2, 0, H / 2);
  const sit = () => { const P = fg.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, gy(P.getX(i), P.getZ(i)) + .022); P.needsUpdate = true; }; 
  const pm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .05, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, normalMap: engine.tex.load('assets/tex/water_n.webp', false), normalScale: new THREE.Vector2(.35, .35), envMapIntensity: 5 });
  pm.onBeforeCompile = sh => {
    sh.uniforms.uTime = engine.uniforms.uTime; sh.uniforms.uCell = { value: cellTex }; sh.uniforms.uN = { value: noise };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp; uniform float uTime; uniform sampler2D uCell, uN; vec4 gCell; float gIce, gEth, gCrack;`)
      .replace('#include <map_fragment>', `vec2 cu = vWp.xz / vec2(${W}., ${H}.); vec4 nz = texture2D(uN, vWp.xz * .21); vec4 nz2 = texture2D(uN, vWp.xz * .63 + 7.); gCell = texture2D(uCell, cu + (nz.rg - .5) * vec2(.006, .02)); float e = (nz.r - .5) * .55 + (nz2.g - .5) * .25;
        float w = smoothstep(.36, .5, gCell.r + e); gIce = smoothstep(.3, .52, gCell.g + e * .8); gEth = smoothstep(.36, .5, gCell.b + e); float al = max(w * .8, max(gIce * .92, gEth * .55)); if (al < .01) discard;
        gCrack = smoothstep(.055, .0, abs(nz2.b - .42)) * .8 + smoothstep(.03, .0, abs(nz.b - .5)) * .7; vec3 cw = vec3(.012, .02, .024), ci = mix(vec3(.16, .3, .4), vec3(.5, .64, .72), clamp(nz2.r * .8 + gCrack, 0., 1.)), ce = mix(vec3(.12, .08, .2), vec3(.05, .16, .18), nz.r);
        diffuseColor.rgb = mix(mix(cw, ce, gEth * (1. - w * .6)), ci, gIce); diffuseColor.a = al;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .26 + gCrack * .35, gIce);')
      .replace('#include <normal_fragment_maps>', `vec3 mapN = texture2D(normalMap, vWp.xz * .55 + vec2(uTime * .02, uTime * .013)).xyz * 2. - 1.; vec3 mapN2 = texture2D(normalMap, vWp.xz * .23 - vec2(uTime * .013, uTime * .017)).xyz * 2. - 1.; vec3 nn = normalize(vec3((mapN.xy + mapN2.xy) * mix(.16, .05, gIce), 1.)); normal = normalize((viewMatrix * vec4(nn.x, nn.z, -nn.y, 0.)).xyz);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nvec2 zo = vec2(floor(uTime * 17.) * .37, floor(uTime * 13.) * .71); float z1 = abs(texture2D(uN, vWp.xz * .11 + zo).r - .5), z2 = abs(texture2D(uN, vWp.zx * .19 - zo).r - .5), z3 = abs(texture2D(uN, vWp.xz * .34 + zo.yx).g - .5); float vein = smoothstep(.022, .0, z1) + smoothstep(.016, .0, z2) * .8 + smoothstep(.02, .0, z3) * .25; totalEmissiveRadiance += vec3(.5, .95, 2.4) * gCell.a * (.045 + 3.2 * vein) + vec3(.02, .045, .06) * gIce;`);
  };
  pm.customProgramCacheKey = () => 'fx30floor'; const floor = new THREE.Mesh(fg, pm); floor.renderOrder = 6; floor.receiveShadow = true; floor.frustumCulled = false; grp.add(floor);

  // ── CO₂ 앞면: 겹친 세로 장막 ──
  const NC = 9, cg = quadGeo(0, 1), cp = iattr(cg, 'iC', new Float32Array(NC * 2 * 4)); cg.instanceCount = NC * 2;
  const cm = new THREE.ShaderMaterial({ uniforms: { ...U, uN: { value: noise } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 iC; varying vec3 vP; varying float vA; ${GLSL_COMMON} void main(){ vec3 w = vec3(iC.x + sin(position.x * 9. + iC.z) * .5, position.y * ${m(2.9).toFixed(2)}, 8. + (position.x + .5) * 20.); vP = w; vA = iC.w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform sampler2D uN; varying vec3 vP; varying float vA; ${GLSL_COMMON} void main(){ float n = texture2D(uN, vec2(vP.z * .07 + uTime * .012 + vP.x * .13, vP.y * .13 - uTime * .01)).r * .65 + texture2D(uN, vec2(vP.z * .19 - uTime * .02, vP.y * .28 + vP.x * .3)).g * .35; float h = vP.y / ${m(2.9).toFixed(2)}; float a = smoothstep(.28, .72, n + (.55 - h) * .75) * (1. - smoothstep(.55, 1., h)) * vA; float d = length(vP - cameraPosition); a *= smoothstep(.3, 2.2, d); vec3 c = vec3(.17, .185, .165) * (.35 + flashAt(vP) * 1.6); gl_FragColor = vec4(mix(uFogCol, c, fogAt(vP)), a); if (a < .01) discard;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const co2 = new THREE.Mesh(cg, cm); co2.frustumCulled = false; co2.renderOrder = 20; co2.visible = false; grp.add(co2);

  // ── 끊어진 전차선 ──
  const wire = new THREE.Group(), top = m(6.6); { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector3(Math.sin(t * 2.6) * .55 * (1 - t * .3), -t * (top - .03), Math.sin(t * 4.2) * .22)); } const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, 40, .022, 6), mt = new THREE.MeshStandardMaterial({ color: 0x7a4a2c, roughness: .45, metalness: .9 }); wire.add(new THREE.Mesh(g, mt)); const c2 = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .4, 0), new THREE.Vector3(-3, .25, .1), new THREE.Vector3(-8, .7, 0)]); wire.add(new THREE.Mesh(new THREE.TubeGeometry(c2, 20, .02, 5), mt)); wire.userData.tip = pts[14]; } wire.visible = false; grp.add(wire);
  const L = (c, d) => engine.lights.add({ x: 0, y: -50, z: 0, color: c, intensity: 0, distance: d, kind: 'fx' }), fireL = [L(0xff8a3c, 13), L(0xff8a3c, 13), L(0xff8a3c, 13)], arcL = L(0x9fc4ff, 15), arcL2 = L(0x9fc4ff, 11), boomL = [L(0xffb060, 22), L(0xffb060, 22)], miscL = L(0xffa050, 6); const bt = [0, 0], bp = [1, 1];
  const cl = fireL.map(() => ({ x: 0, z: 0, y: 0, n: 0, mg: 0 })), charged = new Int32Array(300); let cellT = 0, scan = 0, dripT = 0, dustT = 0, lighterT = 0, gasT = 0;

  function dust(x, z, n, sp = 1.4, y = .15) { for (let i = 0; i < n; i++) spr.emit(x + RS(.5), gy(x, z) + y + R(.3), z + RS(.5), RS(sp), R(.7, .2), RS(sp), R(1.4, 1), .5, R(1.4, 1.4), FR.smoke[i & 3], .5, .47, .43, .3, { drag: 1.6, soft: .5 }, gy(x, z)); }
  function boom(x, z, r) { const y = gy(x, z), k = bt[0] < bt[1] ? 0 : 1; boomL[k].x = x; boomL[k].y = y + 1.2; boomL[k].z = z; bt[k] = 1; bp[k] = 160 * r; boomL[k].color.set(0xffb060);
    for (let i = 0; i < 16 * r; i++) spr.emit(x + RS(.3), y + .4 + R(.5), z + RS(.3), RS(3.5), R(3.5, .5), RS(3.5), R(.5, .3), .5, R(1.4, 1.2) * r, FR.smoke[i & 3], 1, .55, .15, .9, { add0: 1, add1: .2, lit: 0, self0: 5, self1: .2, drag: 2.5, r1: .4, g1: .1, b1: .03 }, y); for (let i = 0; i < 12 * r; i++) spr.emit(x + RS(.6), y + .6, z + RS(.6), RS(1.6), R(1.6, .5), RS(1.6), R(2.5, 2), .8, R(2, 2.4) * r, FR.smoke[i & 3], .22, .21, .2, .5, { drag: .9, soft: .6, grav: -.25 }, y); for (let i = 0; i < 34 * r; i++) sparks.emit(x, y + .4, z, RS(7), R(6, 1), RS(7), R(.8, .4), .02, 3, 1.5, .4, 1, 12, .6, .03, 0, y, 1); }

  function onEvent(ev, ctx) {
    if (ev.k === 'boom') boom(ev.x, ev.y, clamp(ev.r || 1, .8, 2.2));
    else if (ev.k === 'zap') { const y = gy(ev.x, ev.y); for (let i = 0; i < 14; i++) sparks.emit(ev.x, y + .6, ev.y, RS(4), R(3.5), RS(4), R(.4, .2), .014, 1.6, 2.2, 4, 1, 10, .5, .035, 0, y, 1); arcL.x = ev.x; arcL.y = y + 1; arcL.z = ev.y; arcL.intensity = Math.max(arcL.intensity, 60); }
    else if (ev.k === 'flash') { boomL[0].x = ev.x; boomL[0].y = 1.4; boomL[0].z = ev.y; bt[0] = 1; bp[0] = 420; boomL[0].color.set(0xffffff); for (let i = 0; i < 12; i++) spr.emit(ev.x, 1 + R(), ev.y, RS(1), R(1), RS(1), R(2, 1.5), .6, 3, FR.smoke[i & 3], .9, .9, .92, .5, { drag: 1 }); }
    else if (ev.k === 'spray') { const y = gy(ev.x, ev.y) + m(1.1); for (let i = 0; i < (low() ? 26 : 60); i++) { const a = ev.a + RS(.3), s = R(6, 5); spr.emit(ev.x + Math.cos(a) * .5, y - .1, ev.y + Math.sin(a) * .5, Math.cos(a) * s, RS(.8) - .3, Math.sin(a) * s, R(1, .8), .18, R(1.2, 1.1), FR.smoke[i & 3], .93, .95, 1, .55, { drag: 2.6, self0: .06, grav: .3, soft: .4 }, y - m(1.1)); } }
    else if (ev.k === 'rock') { dust(ev.x, ev.y, 14, 2.2); for (let i = 0; i < 16; i++) sparks.emit(ev.x, .3, ev.y, RS(3), R(4), RS(3), R(.8, .5), .05, .4, .36, .32, 1, 11, .3, .01, 1, 0, 1); }
    else if (ev.k === 'smash') { const y = gy(ev.x, ev.y); for (let i = 0; i < 40; i++) sparks.emit(ev.x, y + .25, ev.y, RS(4), R(3.4, .6), RS(4), R(.7, .4), .022, .6, 1.5, 1.1, 1, 11, .3, .02, .7, y, 1); for (let i = 0; i < 8; i++) spr.emit(ev.x + RS(.4), y + .3, ev.y + RS(.4), RS(1.4), R(1), RS(1.4), .7, .2, .9, FR.dust, .7, .9, .85, .35, { drag: 2 }, y); }
    else if (ev.k === 'slip' || ev.k === 'ko') dust(ev.x, ev.y, 7, 1.2);
    else if (ev.k === 'swave' || (ev.k === 'sit' && ev.id === 'quake')) dustT = ev.k === 'swave' ? 3.5 : 2;
    else if (ev.k === 'power' && ev.id === 'cold') { const e = ev.e, y = gy(e.x, e.y); const a0 = Math.atan2(e.c.ay - e.y, e.c.ax - e.x); for (let i = 0; i < (low() ? 40 : 110); i++) { const a = a0 + RS(.6), s = R(7, 2); sparks.emit(e.x + Math.cos(a) * .5, y + R(.9, .1), e.y + Math.sin(a) * .5, Math.cos(a) * s, R(1.3), Math.sin(a) * s, R(.9, .5), .02, .9, 1.7, 2.3, 1, 3, 1.2, .03, .2, y, 0); } for (let i = 0; i < 26; i++) { const a = a0 + RS(.55), s = R(4, 2); spr.emit(e.x + Math.cos(a) * .5, y + .25, e.y + Math.sin(a) * .5, Math.cos(a) * s, R(.3), Math.sin(a) * s, R(1.8, 1.2), .4, 1.9, FR.smoke[i & 3], .7, .88, 1, .34, { drag: 1.2, self0: .1, soft: .4 }, y); } arcL2.x = e.x + Math.cos(a0) * 1.5; arcL2.y = y + 1; arcL2.z = e.y + Math.sin(a0) * 1.5; arcL2.intensity = 40; }
    else if (ev.k === 'lighter') lighterT = 3;
    if (items) items.onEvent(ev, ctx);
  }

  function upload(cx) {
    const { wet, ice, eth, charge } = sim; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, j = i * 4, t = sim.t[i]; const s = SOLID[t] || t === T.CANAL; cells[j] = !s && wet[i] > 0 ? Math.min(255, wet[i] * 60) : 0; cells[j + 1] = !s && ice[i] > 0 ? Math.min(255, ice[i] * 130) : 0; cells[j + 2] = !s && eth[i] > 0 ? 255 : 0; cells[j + 3] = charge[i] > 0 && !s ? Math.min(255, charge[i] * 420) : 0; } cellTex.needsUpdate = true;
  }

  function update(dt, ctx) {
    const cx = ctx.view.x, cz = ctx.view.z, t = ctx.time; if (!sim) return;
    U.uFogDen.value = engine.scene.fog.density; U.uFogCol.value.copy(engine.scene.fog.color); if ((cellT -= dt) <= 0) { cellT = .07; upload(cx); }
    // 불
    flames.begin(); for (const c of cl) { c.n = 0; c.x = c.z = c.y = c.mg = 0; } const xa = clamp(cx - 30 | 0, 1, W - 2), xb = clamp(cx + 30 | 0, 1, W - 2); let nc = 0;
    for (let y = 2; y < H - 2; y++) for (let x = xa; x <= xb; x++) { const i = y * W + x;
      if (sim.fire[i] > 0) { const a = clamp(sim.fire[i], 0, 1), mg = sim.mg[i] ? 1 : 0, h = gy(x + .5, y + .5), nf = low() ? 2 : 4; for (let k = 0; k < nf; k++) { const s = hash(i, k); flames.add(x + .5 + (hash(i, k + 9) - .5) * .8, h - .03, y + .5 + (hash(i, k + 5) - .5) * .8, (.7 + s * .65) * (mg ? .85 : 1), s, a, mg, .75 + s * .3); }
        for (const c of cl) if (!c.n || Math.abs(c.x / c.n - x) + Math.abs(c.z / c.n - y) < 5) { c.x += x; c.z += y; c.y = h; c.n++; c.mg += mg; break; }
        if (Math.random() < dt * (mg ? 9 : 5)) sparks.emit(x + R(), h + .4, y + R(), RS(.7), R(2.2, 1), RS(.7), R(1.2, .8), .013, mg ? 5 : 3, mg ? 5 : 1.2, mg ? 5 : .25, 1, -1.2, .5, .025, 0, h, 0);
        if (Math.random() < dt * (low() ? .8 : 2)) spr.emit(x + R(), h + 1.1, y + R(), RS(.25), R(.8, .7), RS(.25), R(2.5, 2.2), .5, R(1.4, 1.6), FR.smoke[(x + y) & 3], mg ? .8 : .12, mg ? .8 : .11, mg ? .82 : .1, .42, { drag: .3 }, h); }
      if (sim.charge[i] > 0 && nc < 300 && !SOLID[sim.t[i]]) charged[nc++] = i;
      if (sim.gas[i] > .05 && Math.random() < dt * .8) spr.emit(x + R(), .2, y + R(), RS(.15), R(.12), RS(.15), 3.5, 1, 2.2, FR.smoke[(x + y) & 3], .35, .6, .25, .16 * sim.gas[i], { soft: .5, self0: .03 }, 0); }
    flames.end(); for (let k = 0; k < cl.length; k++) { const c = cl[k], l = fireL[k]; if (c.n) { l.x = c.x / c.n + .5; l.z = c.z / c.n + .5; l.y = c.y + 1; l.color.set(c.mg ? 0xf2f6ff : 0xff8a3c); l.intensity = (14 + Math.min(c.n, 6) * 5) * (c.mg ? 2.6 : 1) * (.8 + .2 * Math.sin(t * 17 + k) * Math.sin(t * 7.3) + R(.12)); } else l.intensity = 0; }
    // 전기 아크
    arcs.begin(); arcL.intensity *= Math.exp(-dt * 9); arcL2.intensity *= Math.exp(-dt * 3);
    if (nc) { const n = Math.min(low() ? 10 : 26, nc); let sx = 0, sz = 0; for (let k = 0; k < n; k++) { const i = charged[Math.random() * nc | 0], x = i % W + R(), z = (i / W | 0) + R(); sx += x; sz += z; const a = R(6.28), l = R(1.1, .4), y = gy(x, z) + .05, sg = 4; let px = x, py = y, pz = z; for (let q = 1; q <= sg; q++) { const f = q / sg, nx = x + Math.cos(a) * l * f + RS(.12), nz = z + Math.sin(a) * l * f + RS(.12), ny = y + Math.sin(f * 3.14) * R(.22) + .01; arcs.seg(px, py, pz, nx, ny, nz, .018, .9, 1.8, 5, 1); px = nx; py = ny; pz = nz; } } arcL.x = sx / n; arcL.z = sz / n; arcL.y = .8; arcL.intensity = Math.max(arcL.intensity, 16 + R(22)); }
    // 전차선
    const w = sim.wire; wire.visible = !!w && Math.abs(w.x - cx) < 45; if (wire.visible) { const s = w.on ? 1 : .15; wire.position.set(w.x - wire.userData.tip.x, top, w.y - wire.userData.tip.z); wire.rotation.set(Math.sin(t * 1.7) * .012 * s, 0, Math.sin(t * 1.3) * .016 * s);
      if (w.on) { const y = .06; for (let k = 0; k < 5; k++) { const a = R(6.28), l = R(1.3, .5); let px = w.x, py = y + .1, pz = w.y; for (let q = 1; q <= 5; q++) { const f = q / 5, nx = w.x + Math.cos(a) * l * f + RS(.14), nz = w.y + Math.sin(a) * l * f + RS(.14), ny = y + R(.3) * (1 - f); arcs.seg(px, py, pz, nx, ny, nz, .026, 1.2, 2.4, 6, 1); px = nx; py = ny; pz = nz; } } if (Math.random() < dt * 40) sparks.emit(w.x, .15, w.y, RS(4.5), R(4, 1), RS(4.5), R(.9, .4), .015, 2.6, 2.8, 4, 1, 11, .3, .03, 0, 0, 1); if (Math.random() < dt * 5) spr.emit(w.x, .2, w.y, RS(.3), R(.8, .4), RS(.3), 2.4, .3, 1.8, FR.smoke[k0++ & 3], .5, .55, .6, .3, null, 0); arcL2.x = w.x; arcL2.y = 1; arcL2.z = w.y; arcL2.intensity = 26 + R(46) * (Math.random() < .3 ? 2 : 1); } }
    arcs.end();
    for (let k = 0; k < 2; k++) { bt[k] = Math.max(0, bt[k] - dt * 3.6); boomL[k].intensity = bp[k] * bt[k] * bt[k]; }
    if (lighterT > 0) { lighterT -= dt; miscL.x = cx + ctx.view.dirX * .8; miscL.y = ctx.view.y - .2; miscL.z = cz + ctx.view.dirZ * .8; miscL.intensity = 9 + R(2); } else miscL.intensity = 0;
    // CO₂
    const z = sim.zone, on = z.L > 1 || z.R < W - 1; co2.visible = on; if (on) { for (let k = 0; k < NC; k++) { const j = k * 4, f = 1 - k / NC; cp.array[j] = z.L + .6 - k * 1.1; cp.array[j + 2] = k * 2.1; cp.array[j + 3] = .62 * (k ? 1 : .45); const q = (NC + k) * 4; cp.array[q] = z.R - .6 + k * 1.1; cp.array[q + 2] = k * 1.7 + 4; cp.array[q + 3] = .62 * (k ? 1 : .45); } cp.needsUpdate = true; }
    const inz = on ? clamp(Math.max(z.L + 1 - cx, cx - z.R + 1) / 3, 0, 1) : 0, fd = .03 + inz * .075; engine.scene.fog.density += (fd - engine.scene.fog.density) * Math.min(1, dt * 2); engine.scene.fog.color.setRGB(.0015 + inz * .02, .0021 + inz * .023, .0031 + inz * .019);
    // 흙먼지, 물방울
    if (dustT > 0) { dustT -= dt; for (let k = 0; k < (low() ? 2 : 6); k++) { const x = cx + RS(9), zz = clamp(cz + RS(8), 8, 27); if (sim.inCar(x, zz)) continue; sparks.emit(x, m(5) + R(1.5), zz, RS(.2), -.5, RS(.2), 1.6, .022, .5, .45, .4, .8, 9, 0, .02, 1, 0, 0); if (Math.random() < .35) spr.emit(x, m(4.5), zz, RS(.2), -R(1.2, .7), RS(.2), 3, .5, 2.4, FR.smoke[k & 3], .42, .39, .35, .3, { drag: .1 }); } }
    if ((dripT -= dt) <= 0) { dripT = R(.35, .12); const x = cx + RS(12), zz = 8.5 + R(18.5); if (!sim.inCar(x, zz)) sparks.emit(x, m(5.5), zz, 0, -1, 0, 2, .012, .7, .9, 1, .8, 9.8, 0, .035, 1, zz > 25 && zz < 27 ? -.2 : 0, 2); }
    spr.update(dt); sparks.update(dt); motes.mat.uniforms.uPx.value = engine.renderer.domElement.height;
    if (items) items.update(dt, ctx);
  }
  let k0 = 0; sparks.onSplash = (x, y, z) => { for (let i = 0; i < 4; i++) sparks.emit(x, y + .03, z, RS(.7), R(1.1, .5), RS(.7), .28, .008, .7, .9, 1, .7, 9, 0, .03, 1, y, 0); };
  sit(); upload(0);
  return { update, onEvent, reset(s) { sim = s; spr.clear(); sparks.clear(); arcs.clear(); dustT = lighterT = 0; engine.scene.fog.density = .03; sit(); upload(0); if (items) items.reset(s); }, dispose() { engine.scene.remove(grp); } };
}
