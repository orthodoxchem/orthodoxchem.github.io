// 후처리 (post 담당).
// 한 프레임: 장면 → HDR 버퍼(깊이 포함) → 밝은 곳만 뽑아 1/4 해상도 블룸(이중 필터 피라미드)
//   → 같은 1/4 버퍼에서 손전등 빛줄기를 깊이를 읽어 가며 적분(벽에서 멈춘다)
//   → 합성: 색수차 + 블룸 + 노출 + ACES + sRGB + 색 보정(청록 그림자, 따뜻한 밝은 곳, 살짝 들린 검정) + 비네트 + 상태 효과
//   → FXAA + 약한 선명화 + 필름 그레인 → 화면.
// three 의 EffectComposer/UnrealBloomPass 를 쓰지 않고 직접 엮었다: 전체 해상도 패스가 딱 두 번이라 mid 에서도 싸다.
// low 화질에서는 엔진이 이 모듈을 부르지 않는다. 대신 카메라에 붙인 값싼 빛줄기 메시(깊이 없음)만 켠다.
import { THREE } from './lib.js';
import { FullScreenQuad } from '../vendor/jsm/postprocessing/Pass.js';

const VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// 밝은 곳 뽑기 + 축소. 4번의 선형 샘플로 4×4(또는 2×2) 블록을 덮고, 밝기 역수 가중(Karis)으로 반짝이는 한 점이 깜빡이지 않게 한다.
const F_PRE = /* glsl */`
uniform sampler2D tScene; uniform vec2 uPx; uniform float uThr, uKnee; varying vec2 vUv;
vec3 tap(vec2 o){ return clamp(texture2D(tScene, vUv + o * uPx).rgb, 0.0, 40.0); }
float mx(vec3 c){ return max(c.r, max(c.g, c.b)); }
void main(){
  vec3 a = tap(vec2(-1.0, -1.0)), b = tap(vec2(1.0, -1.0)), c = tap(vec2(-1.0, 1.0)), d = tap(vec2(1.0, 1.0));
  float wa = 1.0 / (1.0 + mx(a)), wb = 1.0 / (1.0 + mx(b)), wc = 1.0 / (1.0 + mx(c)), wd = 1.0 / (1.0 + mx(d));
  vec3 col = (a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd);
  float br = mx(col), s = clamp(br - uThr + uKnee, 0.0, 2.0 * uKnee); s = s * s / (4.0 * uKnee + 1e-4);
  col *= max(s, br - uThr) / max(br, 1e-4);
  gl_FragColor = vec4(col, 1.0);
}`;
// 이중 필터(dual Kawase) 축소와 확대
const F_DOWN = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uHp; varying vec2 vUv;
void main(){
  vec3 s = texture2D(tSrc, vUv).rgb * 4.0;
  s += texture2D(tSrc, vUv - uHp).rgb; s += texture2D(tSrc, vUv + uHp).rgb;
  s += texture2D(tSrc, vUv + vec2(uHp.x, -uHp.y)).rgb; s += texture2D(tSrc, vUv - vec2(uHp.x, -uHp.y)).rgb;
  gl_FragColor = vec4(s * 0.125, 1.0);
}`;
const UP_BODY = /* glsl */`
vec3 up(sampler2D t, vec2 uv, vec2 hp){
  vec3 s = texture2D(t, uv + vec2(-hp.x * 2.0, 0.0)).rgb + texture2D(t, uv + vec2(0.0, hp.y * 2.0)).rgb + texture2D(t, uv + vec2(hp.x * 2.0, 0.0)).rgb + texture2D(t, uv + vec2(0.0, -hp.y * 2.0)).rgb;
  s += (texture2D(t, uv + vec2(-hp.x, hp.y)).rgb + texture2D(t, uv + vec2(hp.x, hp.y)).rgb + texture2D(t, uv + vec2(hp.x, -hp.y)).rgb + texture2D(t, uv + vec2(-hp.x, -hp.y)).rgb) * 2.0;
  return s / 12.0;
}`;
const F_UP = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uHp; uniform float uW; varying vec2 vUv;
${UP_BODY}
void main(){ gl_FragColor = vec4(up(tSrc, vUv, uHp) * uW, 1.0); }`;

// 손전등 빛줄기: 카메라 공간에서 시선 광선을 따라 원뿔 안의 산란을 적분한다. 광원이 카메라에 붙어 있으니 깊이만 알면 된다.
const BEAM_PARS = /* glsl */`
uniform sampler2D tNoise; uniform vec2 uTan; uniform vec3 uL, uA, uBeamCol; uniform vec4 uCone; // cos 바깥, cos 안, 길이, 세기
uniform mat3 uCamRot; uniform float uTime, uBeamCap;
vec3 beam(vec2 uv, float zsurf, float jit){
  vec3 D = vec3((uv * 2.0 - 1.0) * uTan, -1.0); float dl = length(D); vec3 Dn = D / dl;
  float tmax = min(zsurf * dl, uCone.z), sum = 0.0;
  for (int i = 0; i < 10; i++) {
    float f = (float(i) + jit) * 0.1, t = tmax * f * f, w = tmax * 0.2 * f;      // 가까운 쪽을 촘촘하게
    vec3 v = Dn * t - uL; float d2 = dot(v, v), c = dot(v, uA) * inversesqrt(d2 + 1e-4);
    float sp = smoothstep(uCone.x, uCone.y, c), fr = clamp(1.0 - d2 / (uCone.z * uCone.z), 0.0, 1.0);
    sum += sp * sp * fr * fr * w / (1.0 + d2 * 0.22);
  }
  // 먼지: 세계 방향에 붙은 잡음 두 겹이 천천히 흐른다
  vec3 wd = uCamRot * Dn; vec2 q = vec2(atan(wd.x, wd.z) * 0.8, wd.y * 1.3);
  float n = texture2D(tNoise, q + uTime * vec2(0.011, -0.017)).r * 0.6 + texture2D(tNoise, q * 2.7 - uTime * vec2(0.021, 0.008)).g * 0.4;
  float b = uBeamCap * (1.0 - exp(-sum * uCone.w)) * (0.45 + 1.1 * n);
  return uBeamCol * b;
}`;
// 1/4 버퍼의 마지막: 블룸을 한 번 더 넓히고 빛줄기를 더한다
const F_FOG = /* glsl */`
uniform sampler2D tSrc, tDepth; uniform vec2 uHp, uNF; uniform float uStrength; varying vec2 vUv;
${UP_BODY}
${BEAM_PARS}
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  vec3 col = up(tSrc, vUv, uHp) * uStrength;
  #ifdef BEAM
  float d = texture2D(tDepth, vUv).r, z = uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x));
  col += beam(vUv, z, ign(gl_FragCoord.xy));
  #endif
  gl_FragColor = vec4(col, 1.0);
}`;

const GRAIN = /* glsl */`
float grain(vec2 p, float t){ return fract(sin(dot(p + fract(t * 7.13) * vec2(131.7, 71.3), vec2(12.9898, 78.233))) * 43758.5453) - 0.5; }`;
// 합성: HDR → 화면용 색
const F_COMP = /* glsl */`
uniform sampler2D tScene, tFog; uniform float uExposure, uCA, uVig, uLift, uTime, uGrain, uAspect; uniform vec4 uFx; varying vec2 vUv;
vec3 fit(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
vec3 aces(vec3 c){
  const mat3 mi = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 mo = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  return clamp(mo * fit(mi * (c / 0.6)), 0.0, 1.0);
}
vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(0.41666)) - 0.055, step(0.0031308, c)); }
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
${GRAIN}
void main(){
  vec2 c = vUv - 0.5; float r2 = dot(c, c);
  vec2 o = c * r2 * uCA;                                   // 색수차: 가운데는 0, 가장자리로 갈수록
  vec3 A = texture2D(tScene, vUv - o).rgb, B = texture2D(tScene, vUv + o).rgb;
  vec3 col = max(vec3(B.r, (A.g + B.g) * 0.5, A.b), 0.0);
  col += texture2D(tFog, vUv).rgb;
  col = srgb(aces(col * uExposure));
  // 색 보정: 그림자는 차가운 청록, 밝은 곳은 따뜻하게. 검정은 살짝 들어 어두운 곳의 디테일을 남긴다.
  float l = luma(col);
  col *= mix(vec3(0.86, 1.01, 1.12), vec3(1.07, 1.0, 0.92), smoothstep(0.06, 0.62, l));
  col = col * (1.0 - uLift) + uLift * vec3(0.50, 0.82, 1.0);
  col = mix(vec3(luma(col)), col, 1.07);
  // 비네트
  float v = smoothstep(0.30, 0.98, length(c * vec2(mix(1.0, uAspect, 0.5), 1.0)) * 1.25);
  col *= 1.0 - uVig * v;
  // 상태 효과
  float l2 = luma(col);
  col = mix(col, vec3(l2) * vec3(0.80, 0.93, 0.74), uFx.z * 0.72);                   // 숨 막힘: 빛이 바래고 녹회색
  col *= 1.0 - uFx.z * v * (0.38 + 0.16 * sin(uTime * 3.1));
  col = mix(col, vec3(l2), uFx.w * 0.85) * (1.0 - 0.62 * uFx.w);                     // 쓰러짐: 무채색으로 어두워진다
  float e = smoothstep(0.16, 0.72, length(c));
  col = mix(col, vec3(0.78, 0.07, 0.05), uFx.x * e * 0.5); col.r += uFx.x * 0.04;     // 맞음: 가장자리의 붉은 맥박
  col = mix(col, vec3(1.0, 0.99, 0.95), uFx.y);                                      // 섬광: 하얗게
  col += grain(gl_FragCoord.xy, uTime) * uGrain * (1.0 - 0.55 * l2);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
// 마지막: FXAA(작은 판) + 약한 선명화 + 필름 그레인
const F_FXAA = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uPx; uniform float uSharp, uGrain, uTime; varying vec2 vUv;
${GRAIN}
void main(){
  vec3 nw = texture2D(tSrc, vUv + vec2(-1.0, -1.0) * uPx).rgb, ne = texture2D(tSrc, vUv + vec2(1.0, -1.0) * uPx).rgb;
  vec3 sw = texture2D(tSrc, vUv + vec2(-1.0, 1.0) * uPx).rgb, se = texture2D(tSrc, vUv + vec2(1.0, 1.0) * uPx).rgb, m = texture2D(tSrc, vUv).rgb;
  const vec3 L = vec3(0.299, 0.587, 0.114);
  float lnw = dot(nw, L), lne = dot(ne, L), lsw = dot(sw, L), lse = dot(se, L), lm = dot(m, L);
  float lmin = min(lm, min(min(lnw, lne), min(lsw, lse))), lmax = max(lm, max(max(lnw, lne), max(lsw, lse)));
  vec3 col = m;
  if (lmax - lmin > max(0.03, lmax * 0.12)) {
    vec2 dir = vec2(-((lnw + lne) - (lsw + lse)), (lnw + lsw) - (lne + lse));
    float red = max((lnw + lne + lsw + lse) * 0.03125, 0.0078125), rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
    dir = clamp(dir * rcp, -8.0, 8.0) * uPx;
    vec3 a = 0.5 * (texture2D(tSrc, vUv + dir * -0.16667).rgb + texture2D(tSrc, vUv + dir * 0.16667).rgb);
    vec3 b = a * 0.5 + 0.25 * (texture2D(tSrc, vUv + dir * -0.5).rgb + texture2D(tSrc, vUv + dir * 0.5).rgb);
    float lb = dot(b, L); col = (lb < lmin || lb > lmax) ? a : b;
  } else col += (m - 0.25 * (nw + ne + sw + se)) * uSharp;     // 가장자리가 아닌 곳만 살짝 또렷하게
  col += grain(gl_FragCoord.xy, uTime) * uGrain * (1.0 - 0.55 * lm);
  gl_FragColor = vec4(col, 1.0);
}`;
// low 화질용 빛줄기: 카메라 앞에 붙인 판 하나. 깊이를 모르므로 짧고 흐리게.
const V_LOWBEAM = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const F_LOWBEAM = /* glsl */`
varying vec2 vUv;
${BEAM_PARS}
void main(){ gl_FragColor = vec4(beam(vUv, 9.0, 0.5), 1.0); }`;

export async function createPost(engine) {
  const R = engine.renderer, gl = R.getContext();
  if (!R.capabilities.isWebGL2 && !gl.getExtension('OES_texture_half_float')) return null;
  const mat = (frag, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const noise = engine.tex.load('assets/tex/noise.webp', false);
  const v2 = () => new THREE.Vector2();

  const beamU = { tNoise: { value: noise }, uTan: { value: v2() }, uL: { value: new THREE.Vector3() }, uA: { value: new THREE.Vector3(0, 0, -1) }, uBeamCol: { value: new THREE.Color(1, 0.95, 0.86) }, uCone: { value: new THREE.Vector4(0.87, 0.99, 20, 0) }, uCamRot: { value: new THREE.Matrix3() }, uTime: engine.uniforms.uTime, uBeamCap: { value: 0.03 } };
  const mPre = mat(F_PRE, { tScene: { value: null }, uPx: { value: v2() }, uThr: { value: 1.0 }, uKnee: { value: 0.5 } });
  const mDown = mat(F_DOWN, { tSrc: { value: null }, uHp: { value: v2() } });
  const mUp = mat(F_UP, { tSrc: { value: null }, uHp: { value: v2() }, uW: { value: 1 } }, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const mFog = mat(F_FOG, { tSrc: { value: null }, tDepth: { value: null }, uHp: { value: v2() }, uNF: { value: v2() }, uStrength: { value: 0.5 }, ...beamU }, { defines: { BEAM: 1 } });
  const mComp = mat(F_COMP, { tScene: { value: null }, tFog: { value: null }, uExposure: { value: 1.15 }, uCA: { value: 0.012 }, uVig: { value: 0.42 }, uLift: { value: 0.014 }, uTime: engine.uniforms.uTime, uGrain: { value: 0 }, uAspect: { value: 1.6 }, uFx: { value: new THREE.Vector4() } });
  const mFxaa = mat(F_FXAA, { tSrc: { value: null }, uPx: { value: v2() }, uSharp: { value: 0.35 }, uGrain: { value: 0.035 }, uTime: engine.uniforms.uTime });
  const quad = new FullScreenQuad(mPre);

  // ── 버퍼 ──
  const LEVELS = 5; let rtScene = null, rtLDR = null, rtFog = null, chain = [], W = 0, H = 0, cssW = 1, cssH = 1;
  const cfg = { samples: 0, div: 4, fxaa: true, strength: 0.62, grain: 0.035, beam: 1 };
  const hdr = (w, h, o) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  function free() { for (const t of [rtScene, rtLDR, rtFog, ...chain]) t && t.dispose(); if (rtScene && rtScene.depthTexture) rtScene.depthTexture.dispose(); rtScene = rtLDR = rtFog = null; chain = []; }
  function alloc() {
    free(); if (!(engine.Q.post > 0) || W < 2 || H < 2) return;
    const dt = new THREE.DepthTexture(W, H); dt.minFilter = dt.magFilter = THREE.NearestFilter;
    rtScene = hdr(W, H, { depthBuffer: true, depthTexture: dt, samples: cfg.samples });
    rtLDR = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
    let w = Math.ceil(W / cfg.div), h = Math.ceil(H / cfg.div); rtFog = hdr(w, h);
    for (let i = 0; i < LEVELS; i++) { chain.push(hdr(w, h)); w = Math.max(1, Math.ceil(w / 2)); h = Math.max(1, Math.ceil(h / 2)); }
    mPre.uniforms.uPx.value.set(cfg.div * 0.25 / W, cfg.div * 0.25 / H); mFxaa.uniforms.uPx.value.set(1 / W, 1 / H); mComp.uniforms.uAspect.value = W / H;
  }
  function configure() {
    const p = engine.Q.post | 0; cfg.div = p >= 2 ? 2 : 4; cfg.samples = p >= 2 && !engine.soft ? 4 : 0; cfg.strength = p >= 2 ? 0.66 : 0.62;
    lowBeam.visible = !(p > 0);
  }

  // ── low 화질용 빛줄기 메시 (후처리가 꺼져 있을 때만 보인다) ──
  const lowBeam = new THREE.Mesh(quad._mesh.geometry, new THREE.ShaderMaterial({ vertexShader: V_LOWBEAM, fragmentShader: F_LOWBEAM, uniforms: beamU, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, fog: false }));
  lowBeam.frustumCulled = false; lowBeam.renderOrder = 9999; lowBeam.visible = false; engine.camera.add(lowBeam);
  // 후처리를 타지 않을 때도 유니폼은 맞아야 하므로 그리기 직전에 갱신한다
  lowBeam.onBeforeRender = (r, s, cam) => beamUniforms(cam, 0.6);

  const A = new THREE.Vector3(), m4 = new THREE.Matrix4();
  function beamUniforms(cam, k) {
    const f = engine.flash, e = cam.projectionMatrix.elements;
    beamU.uTan.value.set(1 / e[0], 1 / e[5]); beamU.uL.value.copy(f.position);
    A.copy(f.target.position).sub(f.position).normalize(); beamU.uA.value.copy(A);
    const on = f.visible && cfg.beam > 0 ? Math.min(1.5, f.intensity / 260) * cfg.beam * k : 0;
    // 눈에 보이는 것은 원뿔 전체가 아니라 밝은 심지 쪽이다
    beamU.uCone.value.set(Math.cos(f.angle * 0.92), Math.cos(f.angle * 0.22), Math.min(f.distance || 40, 26), 0.42 * on);
    beamU.uBeamCol.value.copy(f.color); beamU.uCamRot.value.setFromMatrix4(m4.extractRotation(cam.matrixWorld));
  }

  // ── 상태 효과와 눈의 적응 ──
  const fx = { damage: 0, blind: 0, gasp: 0, dead: 0 }, cur = { damage: 0, blind: 0, gasp: 0, dead: 0 };
  const pool = engine.scene.children.filter(o => o.isPointLight); let exposure = 1.15;
  const ease = (k, target, up, down, dt) => { const d = target - cur[k]; cur[k] += d * Math.min(1, dt * (d > 0 ? up : down)); };
  function drive(dt, alt) {
    let dmg = 0, bl = 0, ga = 0, de = 0; const T = window.T30, me = !alt && T && T.sim && T.sim.me, playing = T && T.ctx && (T.ctx.state === 'play' || T.ctx.state === 'dead');
    if (me && playing) {
      if (me.hitT > 0) dmg = 1; else if (me.alive && me.hp < 30) dmg = 0.16 + 0.12 * Math.sin(engine.uniforms.uTime.value * 5.2);
      bl = me.blind > 0 ? Math.min(1, me.blind / 1.1) : 0; ga = me.gasp ? 1 : 0; de = (!me.alive || me.down) ? 1 : 0;
    }
    ease('damage', Math.max(fx.damage, dmg), 24, 3.2, dt); ease('blind', Math.max(fx.blind, bl), 30, 2.2, dt); ease('gasp', Math.max(fx.gasp, ga), 1.6, 1.1, dt); ease('dead', Math.max(fx.dead, de), 1.3, 2.5, dt);
    mComp.uniforms.uFx.value.set(cur.damage * .4, cur.blind * .7, cur.gasp * .7, cur.dead);
    // 눈의 적응: 주변 조명이 밝으면 노출을 낮추고, 어두운 곳에 오래 있으면 올린다 (1.0 ~ 1.5)
    let target = R.toneMappingExposure;
    if (!alt) { const c = engine.camera.position; let L = 0; for (const p of pool) if (p.intensity > 0) L += p.intensity / (6 + p.position.distanceToSquared(c)); const k = Math.min(1, Math.max(0, (L - 0.25) / 2.2)); target = 1.5 - 0.5 * k * k * (3 - 2 * k); }
    exposure += (target - exposure) * Math.min(1, dt * (target < exposure ? 1.6 : 0.55));
    mComp.uniforms.uExposure.value = exposure;
  }

  function pass(material, target) { quad.material = material; R.setRenderTarget(target); quad.render(R); }
  function render(dt) {
    const alt = engine.alt, scene = alt ? alt.scene : engine.scene, cam = alt ? alt.camera : engine.camera;
    if (!rtScene) { alloc(); if (!rtScene) { R.render(scene, cam); return; } }
    drive(dt, !!alt); beamUniforms(cam, alt ? 0 : 1); lowBeam.visible = false;
    const autoClear = R.autoClear, prev = R.getRenderTarget(), info = R.info; info.autoReset = false; info.reset();
    R.autoClear = true; R.setRenderTarget(rtScene); R.render(scene, cam);
    R.autoClear = false;
    // 블룸 피라미드
    mPre.uniforms.tScene.value = rtScene.texture; pass(mPre, chain[0]);
    for (let i = 1; i < LEVELS; i++) { mDown.uniforms.tSrc.value = chain[i - 1].texture; mDown.uniforms.uHp.value.set(0.5 / chain[i].width, 0.5 / chain[i].height); pass(mDown, chain[i]); }
    for (let i = LEVELS - 2; i >= 1; i--) { mUp.uniforms.tSrc.value = chain[i + 1].texture; mUp.uniforms.uHp.value.set(0.5 / chain[i + 1].width, 0.5 / chain[i + 1].height); mUp.uniforms.uW.value = 1.0; pass(mUp, chain[i]); }
    // 블룸 마무리 + 손전등 빛줄기
    const u = mFog.uniforms; u.tSrc.value = chain[1].texture; u.uHp.value.set(0.5 / chain[1].width, 0.5 / chain[1].height); u.tDepth.value = rtScene.depthTexture; u.uNF.value.set(cam.near, cam.far); u.uStrength.value = cfg.strength / 3.2;
    pass(mFog, rtFog);
    // 합성 → FXAA → 화면
    mComp.uniforms.tScene.value = rtScene.texture; mComp.uniforms.tFog.value = rtFog.texture; mComp.uniforms.uGrain.value = cfg.fxaa ? 0 : cfg.grain;
    if (cfg.fxaa) { pass(mComp, rtLDR); mFxaa.uniforms.tSrc.value = rtLDR.texture; mFxaa.uniforms.uGrain.value = cfg.grain; pass(mFxaa, prev); } else pass(mComp, prev);
    R.setRenderTarget(prev); R.autoClear = autoClear; info.autoReset = true;
  }
  function setSize(w, h, dpr) {
    cssW = w; cssH = h; const nw = Math.max(2, Math.floor(w * dpr)), nh = Math.max(2, Math.floor(h * dpr));
    configure(); if (nw === W && nh === H && rtScene && engine.Q.post > 0 && rtScene.samples === cfg.samples && chain[0] && chain[0].width === Math.ceil(W / cfg.div)) return;
    W = nw; H = nh; alloc();
  }
  function setQuality() { configure(); if (!(engine.Q.post > 0)) free(); else if (!rtScene || rtScene.samples !== cfg.samples || chain[0].width !== Math.ceil(W / cfg.div)) alloc(); }

  { const s = R.getDrawingBufferSize(v2()); W = s.x; H = s.y; configure(); alloc(); }
  return {
    render, setSize, setQuality, fx, cfg,
    uniforms: { comp: mComp.uniforms, bloom: mPre.uniforms, fxaa: mFxaa.uniforms, beam: beamU },
    rebuild: alloc, get exposure() { return exposure; }, get sceneTarget() { return rtScene; },
    dispose() { free(); engine.camera.remove(lowBeam); lowBeam.material.dispose(); for (const m of [mPre, mDown, mUp, mFog, mComp, mFxaa]) m.dispose(); },
  };
}
