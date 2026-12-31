// fx 의 바탕: 스프라이트 입자, 줄무늬 입자(불똥, 물방울), 선분(전기 아크), 손전등 속 먼지. (fx 담당)
// 전부 인스턴스 한 덩어리씩이라 그리기 호출은 종류마다 1번이다. 매 프레임 할당 없음.
import { THREE } from './lib.js';

// 아틀라스 칸 번호 (4 × 4, 한 칸 256 px)
export const FR = { smoke: [0, 1, 4, 5], glow: 2, dust: 3, spark: 6, blob: 7 };

// 모든 fx 셰이더가 같이 쓰는 유니폼
export function makeShared(engine) {
  return {
    uTime: engine.uniforms.uTime,
    uFlash: { value: 1 },                              // 손전등 세기 0..1
    uAmb: { value: 0.035 },                            // 어둠 속에서도 남는 아주 약한 밝기
    uFogCol: { value: new THREE.Color(0x05070a) },
    uFogDen: { value: 0.03 },
  };
}

// 손전등 원뿔 안에서만 밝아지는 값과 안개. 카메라 앞 방향은 viewMatrix 에서 꺼낸다.
export const GLSL_COMMON = /* glsl */`
uniform float uTime, uFlash, uAmb, uFogDen;
uniform vec3 uFogCol;
float flashAt(vec3 p) {
  vec3 d = p - cameraPosition; float l = length(d) + 1e-4;
  vec3 fw = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  float c = dot(d / l, fw);
  float cone = smoothstep(0.80, 0.965, c);
  return uFlash * cone * smoothstep(46.0, 22.0, l) / (1.0 + 0.055 * l * l);
}
float fogAt(vec3 p) { float f = uFogDen * length(p - cameraPosition); return exp(-f * f); }
`;

const img = url => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });

// 스프라이트 네 장을 한 장으로 모은다. 파일이 없으면 그려서 채운다.
export async function buildAtlas() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  const [glow, smoke, spark, dust] = await Promise.all(['glow', 'smoke', 'spark', 'dust'].map(n => img(`assets/tex/${n}.webp`)));
  const radial = (x, y, stops) => { const r = g.createRadialGradient(x + 128, y + 128, 0, x + 128, y + 128, 126); for (const [o, a] of stops) r.addColorStop(o, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(x, y, 256, 256); };
  if (smoke) g.drawImage(smoke, 0, 0, 512, 512); else for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) radial(x, y, [[0, .7], [.5, .35], [1, 0]]);
  if (glow) g.drawImage(glow, 512, 0, 256, 256); else radial(512, 0, [[0, 1], [.3, .5], [1, 0]]);
  if (dust) g.drawImage(dust, 768, 0, 256, 256); else radial(768, 0, [[0, 1], [.5, .3], [1, 0]]);
  if (spark) { g.save(); g.filter = 'grayscale(1) brightness(3)'; g.drawImage(spark, 512, 256, 256, 256); g.restore(); } else radial(512, 256, [[0, 1], [.15, .6], [.5, 0]]);
  radial(768, 256, [[0, .9], [.35, .6], [.7, .18], [1, 0]]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

function quadGeo(y0, y1) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, y0, 0, .5, y0, 0, .5, y1, 0, -.5, y1, 0]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}
const iattr = (g, name, arr) => { const a = new THREE.InstancedBufferAttribute(arr, 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
const PREMULT = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export { quadGeo, iattr, PREMULT, ADD };

// ───────────────────────── 스프라이트 입자 ─────────────────────────
// 카메라를 보는 사각형. add(0 = 보통 알파, 1 = 더하기)와 lit(손전등에 반응), self(스스로 빛남)가 입자마다 다르다.
const ST = 32;
// 기본 성질. emit 의 마지막 인자로 넘기는 "종류" 객체가 이것을 덮어쓴다(종류 객체는 모듈 상수: 할당 없음).
const DEF = { r1: -1, g1: 0, b1: 0, add0: 0, add1: 0, lit: 1, self0: 0, self1: 0, grav: 0, drag: 0, soft: 0, fadeIn: 0.15, vrot: 0.4, pow: 0.6 };
export class Sprites {
  constructor(cap, atlas, U) {
    this.cap = cap; this.limit = cap; this.n = 0; this.S = new Float32Array(cap * ST);
    const g = this.geo = quadGeo(-.5, .5);
    this.aPos = iattr(g, 'iPos', new Float32Array(cap * 4)); this.aCol = iattr(g, 'iCol', new Float32Array(cap * 4));
    this.aMisc = iattr(g, 'iMisc', new Float32Array(cap * 4)); this.aExt = iattr(g, 'iExt', new Float32Array(cap * 4));
    g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { ...U, uAtlas: { value: atlas } }, transparent: true, depthWrite: false, ...PREMULT,
      vertexShader: /* glsl */`
        attribute vec4 iPos, iCol, iMisc, iExt;
        varying vec2 vUv; varying vec4 vCol; varying float vAdd, vWy; varying vec2 vSoft;
        ${GLSL_COMMON}
        void main() {
          float c = cos(iMisc.x), s = sin(iMisc.x);
          vec2 r = vec2(position.x * c - position.y * s, position.x * s + position.y * c) * iPos.w;
          vec4 mv = viewMatrix * vec4(iPos.xyz, 1.0);
          float near = smoothstep(0.2, 1.3, -mv.z);            // 얼굴 바로 앞에서는 옅어진다
          mv.xy += r; gl_Position = projectionMatrix * mv;
          vWy = iPos.y + r.x * viewMatrix[0][1] * 0.0 + r.x * viewMatrix[1][0] + r.y * viewMatrix[1][1];
          float fr = iMisc.y; vec2 cell = vec2(mod(fr, 4.0), floor(fr / 4.0));
          vec2 q = uv * 0.96 + 0.02; vUv = vec2((cell.x + q.x) * 0.25, 1.0 - (cell.y + 1.0 - q.y) * 0.25);
          float f = fogAt(iPos.xyz), light = iExt.z + iMisc.w * (uAmb + flashAt(iPos.xyz) * 2.4);
          vec3 col = iCol.rgb * light;
          col = mix(uFogCol * (1.0 - iMisc.z), col, f);
          vCol = vec4(col, iCol.a * near); vAdd = iMisc.z; vSoft = iExt.xy;
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uAtlas;
        varying vec2 vUv; varying vec4 vCol; varying float vAdd, vWy; varying vec2 vSoft;
        void main() {
          vec4 t = texture2D(uAtlas, vUv);
          float a = t.a * vCol.a;
          if (vSoft.y > 0.0) a *= smoothstep(vSoft.x, vSoft.x + vSoft.y, vWy);   // 바닥에 닿는 곳은 부드럽게
          if (a < 0.004) discard;
          gl_FragColor = vec4(vCol.rgb * t.rgb * a, a * (1.0 - vAdd));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 30;
  }
  // 하나 내보낸다. k = 종류 객체(위 DEF 의 일부). 자리가 없으면 버린다.
  emit(x, y, z, vx, vy, vz, life, s0, s1, frame, r, g, b, a, k, ground) {
    if (this.n >= this.limit) return -1; const S = this.S, o = this.n++ * ST, d = DEF; k = k || d;
    S[o] = x; S[o + 1] = y; S[o + 2] = z; S[o + 3] = vx; S[o + 4] = vy; S[o + 5] = vz; S[o + 6] = 0; S[o + 7] = life; S[o + 8] = s0; S[o + 9] = s1;
    S[o + 10] = Math.random() * 6.283; S[o + 11] = (Math.random() - .5) * 2 * (k.vrot ?? d.vrot);
    S[o + 12] = r; S[o + 13] = g; S[o + 14] = b; S[o + 15] = a;
    const r1 = k.r1 ?? d.r1; if (r1 < 0) { S[o + 16] = r; S[o + 17] = g; S[o + 18] = b; } else { S[o + 16] = r1; S[o + 17] = k.g1; S[o + 18] = k.b1; }
    S[o + 19] = k.add0 ?? d.add0; S[o + 20] = k.add1 ?? S[o + 19]; S[o + 21] = k.lit ?? d.lit; S[o + 22] = k.self0 ?? d.self0; S[o + 23] = k.self1 ?? S[o + 22];
    S[o + 24] = frame; S[o + 25] = k.grav ?? d.grav; S[o + 26] = k.drag ?? d.drag; S[o + 27] = ground || 0; S[o + 28] = k.soft ?? d.soft; S[o + 29] = k.fadeIn ?? d.fadeIn; S[o + 30] = k.pow ?? d.pow;
    return o;
  }
  update(dt) {
    const S = this.S, P = this.aPos.array, C = this.aCol.array, Mi = this.aMisc.array, E = this.aExt.array; let n = this.n;
    for (let i = 0; i < n;) {
      const o = i * ST, age = S[o + 6] + dt, life = S[o + 7];
      if (age >= life) { n--; if (i < n) S.copyWithin(o, n * ST, n * ST + ST); continue; }
      S[o + 6] = age; const k = age / life, dr = Math.max(0, 1 - S[o + 26] * dt);
      S[o + 3] *= dr; S[o + 5] *= dr; S[o + 4] = S[o + 4] * dr - S[o + 25] * dt;
      S[o] += S[o + 3] * dt; S[o + 1] += S[o + 4] * dt; S[o + 2] += S[o + 5] * dt; S[o + 10] += S[o + 11] * dt;
      const fi = S[o + 29], fade = (k < fi ? k / fi : 1) * (1 - k) * (1 - k * k), sk = Math.pow(k, S[o + 30]), j = i * 4;
      P[j] = S[o]; P[j + 1] = S[o + 1]; P[j + 2] = S[o + 2]; P[j + 3] = S[o + 8] + (S[o + 9] - S[o + 8]) * sk;
      C[j] = S[o + 12] + (S[o + 16] - S[o + 12]) * k; C[j + 1] = S[o + 13] + (S[o + 17] - S[o + 13]) * k; C[j + 2] = S[o + 14] + (S[o + 18] - S[o + 14]) * k; C[j + 3] = S[o + 15] * fade;
      Mi[j] = S[o + 10]; Mi[j + 1] = S[o + 24]; Mi[j + 2] = S[o + 19] + (S[o + 20] - S[o + 19]) * k; Mi[j + 3] = S[o + 21];
      E[j] = S[o + 27]; E[j + 1] = S[o + 28]; E[j + 2] = S[o + 22] + (S[o + 23] - S[o + 22]) * k; E[j + 3] = 0;
      i++;
    }
    this.n = n; this.geo.instanceCount = n;
    if (n) for (const a of [this.aPos, this.aCol, this.aMisc, this.aExt]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
  clear() { this.n = 0; this.geo.instanceCount = 0; }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ───────────────────────── 선분 (더하기 혼합) ─────────────────────────
// A → B 를 화면에서 폭 w 로 그린다. taper 1 = 꼬리 쪽이 사라짐(불똥), 0 = 고르게(아크).
export class Lines {
  constructor(cap, U, taper) {
    this.cap = cap; this.n = 0;
    const g = this.geo = quadGeo(0, 1);
    this.aA = iattr(g, 'iA', new Float32Array(cap * 4)); this.aB = iattr(g, 'iB', new Float32Array(cap * 4)); this.aCol = iattr(g, 'iCol', new Float32Array(cap * 4));
    g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { ...U, uTaper: { value: taper } }, transparent: true, depthWrite: false, ...ADD,
      vertexShader: /* glsl */`
        attribute vec4 iA, iB, iCol;
        varying vec2 vUv; varying vec4 vCol;
        ${GLSL_COMMON}
        void main() {
          vec4 a = viewMatrix * vec4(iA.xyz, 1.0), b = viewMatrix * vec4(iB.xyz, 1.0);
          vec2 d = b.xy - a.xy; float l = length(d); d = l > 1e-5 ? d / l : vec2(0.0, 1.0);
          vec4 p = mix(a, b, position.y);
          float w = max(iA.w, -p.z * 0.0016);                   // 멀어도 한 픽셀은 남게
          p.xy += vec2(-d.y, d.x) * position.x * w + d * (position.y * 2.0 - 1.0) * w * 0.5;
          gl_Position = projectionMatrix * p; vUv = uv;
          float light = mix(1.0, uAmb + flashAt(iA.xyz) * 3.0, iB.w);
          vCol = vec4(iCol.rgb * light * fogAt(iA.xyz) * (iA.w / w), iCol.a);
        }`,
      fragmentShader: /* glsl */`
        uniform float uTaper;
        varying vec2 vUv; varying vec4 vCol;
        void main() {
          float x = 1.0 - abs(vUv.x * 2.0 - 1.0);
          float a = x * x * mix(smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y), (1.0 - vUv.y) * smoothstep(0.0, 0.06, vUv.y), uTaper);
          vec3 c = vCol.rgb * a * vCol.a + vec3(1.0) * pow(x, 6.0) * a * vCol.a * 0.6 * (1.0 - uTaper);   // 아크는 심이 하얗다
          gl_FragColor = vec4(c, 0.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 34;
  }
  begin() { this.n = 0; }
  seg(ax, ay, az, bx, by, bz, w, r, g, b, a, lit) {
    if (this.n >= this.cap) return; const j = this.n++ * 4, A = this.aA.array, B = this.aB.array, C = this.aCol.array;
    A[j] = ax; A[j + 1] = ay; A[j + 2] = az; A[j + 3] = w; B[j] = bx; B[j + 1] = by; B[j + 2] = bz; B[j + 3] = lit || 0; C[j] = r; C[j + 1] = g; C[j + 2] = b; C[j + 3] = a;
  }
  end() { const n = this.n; this.geo.instanceCount = n; if (n) for (const a of [this.aA, this.aB, this.aCol]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
  clear() { this.n = 0; this.geo.instanceCount = 0; }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ───────────────────────── 줄무늬 입자 (불똥, 물방울, 부스러기) ─────────────────────────
const KT = 20;
export class Streaks {
  constructor(cap, U) { this.cap = cap; this.limit = cap; this.n = 0; this.S = new Float32Array(cap * KT); this.lines = new Lines(cap, U, 1); this.mesh = this.lines.mesh; this.onSplash = null; }
  // mode: 0 바닥에서 사라짐, 1 튄다(불똥), 2 물방울(바닥에서 onSplash)
  emit(x, y, z, vx, vy, vz, life, w, r, g, b, a, grav, drag, stretch, lit, ground, mode) {
    if (this.n >= this.limit) return; const S = this.S, o = this.n++ * KT;
    S[o] = x; S[o + 1] = y; S[o + 2] = z; S[o + 3] = vx; S[o + 4] = vy; S[o + 5] = vz; S[o + 6] = 0; S[o + 7] = life; S[o + 8] = w; S[o + 9] = r; S[o + 10] = g; S[o + 11] = b; S[o + 12] = a;
    S[o + 13] = grav; S[o + 14] = drag; S[o + 15] = stretch; S[o + 16] = lit; S[o + 17] = ground; S[o + 18] = mode;
  }
  update(dt) {
    const S = this.S, L = this.lines; let n = this.n; L.begin();
    for (let i = 0; i < n;) {
      const o = i * KT, age = S[o + 6] + dt; let dead = age >= S[o + 7];
      if (!dead) {
        S[o + 6] = age; const dr = Math.max(0, 1 - S[o + 14] * dt);
        S[o + 3] *= dr; S[o + 5] *= dr; S[o + 4] = S[o + 4] * dr - S[o + 13] * dt;
        S[o] += S[o + 3] * dt; S[o + 1] += S[o + 4] * dt; S[o + 2] += S[o + 5] * dt;
        if (S[o + 1] < S[o + 17] + .02 && S[o + 4] < 0) {
          const md = S[o + 18];
          if (md === 1) { S[o + 1] = S[o + 17] + .02; S[o + 4] *= -.38; S[o + 3] *= .7; S[o + 5] *= .7; }
          else { if (md === 2 && this.onSplash) this.onSplash(S[o], S[o + 17], S[o + 2]); dead = true; }
        }
      }
      if (dead) { n--; if (i < n) S.copyWithin(o, n * KT, n * KT + KT); continue; }
      const k = age / S[o + 7], st = S[o + 15], fade = k < .1 ? k * 10 : 1 - (k - .1) / .9;
      L.seg(S[o], S[o + 1], S[o + 2], S[o] - S[o + 3] * st, S[o + 1] - S[o + 4] * st, S[o + 2] - S[o + 5] * st, S[o + 8], S[o + 9], S[o + 10], S[o + 11], S[o + 12] * fade, S[o + 16]);
      i++;
    }
    this.n = n; L.end();
  }
  clear() { this.n = 0; this.lines.clear(); }
  dispose() { this.lines.dispose(); }
}

// ───────────────────────── 손전등 빛줄기 속 먼지 ─────────────────────────
// 카메라를 따라다니는 상자 안의 점들. 위치는 셰이더가 상자 크기로 감아 돌린다(CPU 일 없음).
export class Motes {
  constructor(count, U) {
    const g = this.geo = new THREE.BufferGeometry(), p = new Float32Array(count * 3), s = new Float32Array(count);
    for (let i = 0; i < count; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); s[i] = Math.random(); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { ...U, uBox: { value: new THREE.Vector3(15, 6, 15) }, uPx: { value: 540 } }, transparent: true, depthWrite: false, ...ADD,
      vertexShader: /* glsl */`
        attribute float seed; uniform vec3 uBox; uniform float uPx;
        varying float vA;
        ${GLSL_COMMON}
        void main() {
          vec3 drift = vec3(sin(uTime * 0.11 + seed * 40.0) * 0.5 + uTime * 0.035, -uTime * (0.015 + seed * 0.03) + sin(uTime * 0.23 + seed * 17.0) * 0.12, cos(uTime * 0.09 + seed * 31.0) * 0.5);
          vec3 w = mod(position * uBox + drift - cameraPosition, uBox) - uBox * 0.5 + cameraPosition;
          vec4 mv = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * mv;
          float d = -mv.z;
          gl_PointSize = clamp(uPx * (0.012 + seed * 0.018) / max(d, 0.3), 1.0, 7.0);
          vec3 e = abs(w - cameraPosition) / (uBox * 0.5);
          float edge = (1.0 - smoothstep(0.75, 1.0, max(e.x, max(e.y, e.z)))) * smoothstep(0.5, 1.6, d);
          float tw = 0.65 + 0.35 * sin(uTime * (1.0 + seed * 2.0) + seed * 60.0);
          vA = edge * tw * (uAmb * 0.25 + flashAt(w) * 4.5);
        }`,
      fragmentShader: /* glsl */`
        varying float vA;
        void main() {
          vec2 q = gl_PointCoord * 2.0 - 1.0; float a = max(0.0, 1.0 - dot(q, q)); a *= a * vA;
          if (a < 0.004) discard;
          gl_FragColor = vec4(vec3(1.0, 0.95, 0.86) * a, 0.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Points(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 36; this.count = count;
  }
  setCount(n) { this.geo.setDrawRange(0, Math.min(n, this.count)); }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}
