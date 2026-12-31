// 학생 30명: VRM 모델 인스턴스, 애니메이션 상태, 표정, 안경, 휴대폰 손전등, 1인칭 몸. (chars 담당)
// 규격: SPEC.md §5.  createChars(engine, sim, { onProgress }) → { update, onEvent, headPos, handPos, setQuality, reset, dispose }
// 좌표: 월드 X = sim x, 월드 Z = sim y. 모델은 미터 단위 + (+Z 정면) → 루트 스케일 M, rotation.y = π/2 − dir.
import { THREE } from './lib.js';
import { M, m, EYE, clamp, lerp, smooth } from './const.js';
import { loadModel, instantiate, prepareLook, setOutlines, shrinkModel } from './vrmrig.js';
import { loadClips, newPose, sampleClip, poseMix, addClip, postMul, rotX, rotY, rotZ, aimBone, setWorldRot, BI, PARENT } from './charanim.js';

const ROOT = new URL('..', import.meta.url);           // 프로젝트 루트 (index.html 이 있는 곳)
const url = p => new URL(p, ROOT).href;
const TAU = Math.PI * 2;

// 공용 임시 객체 (프레임당 할당 없음)
const P = newPose(), Q = newPose(), R = newPose(), SAD = newPose(), SNEAK = newPose();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _m4 = new THREE.Matrix4();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const _S = new Float32Array(3), _chain = new Int8Array(12);

// 손 방향 만들기: 손가락 방향 F, 손바닥 법선 N (루트 기준) → 정규화 "월드" 쿼터니언.  T-포즈: 오른손 F=(-1,0,0), 왼손 F=(1,0,0), 손바닥 N=(0,-1,0)
function handQuat(out, right, fx, fy, fz, nx, ny, nz) {
  _a.set(fx, fy, fz).normalize(); _b.set(nx, ny, nz); _b.addScaledVector(_a, -_b.dot(_a)).normalize();
  if (right) { _c.crossVectors(_a, _b); _m4.makeBasis(_v.copy(_a).negate(), _v2.copy(_b).negate(), _c); }
  else { _c.crossVectors(_b, _a); _m4.makeBasis(_a, _v2.copy(_b).negate(), _c); }
  return out.setFromRotationMatrix(_m4);
}
const HQ_PHONE = handQuat(new THREE.Quaternion(), true, 0.72, 0.5, 0.42, -0.15, 0.3, -0.94);   // 휴대폰을 세워 들기: 손바닥이 몸 쪽
const HQ_COVER = handQuat(new THREE.Quaternion(), false, -0.8, 0.55, 0.1, 0.1, -0.25, -1);      // 왼손으로 눈 가리기
const HQ_MOUTH = handQuat(new THREE.Quaternion(), false, -0.75, 0.6, 0.05, 0.2, -0.1, -1);      // 왼손으로 입 가리기 (기침)
const HQ_TALK = handQuat(new THREE.Quaternion(), false, 0.35, 0.45, 0.8, -0.6, 0.7, -0.2);      // 말할 때 왼손 (손바닥이 위·안쪽)

const FING = { right: [], left: [] };
for (const s of ['right', 'left']) for (const f of ['Index', 'Middle', 'Ring', 'Little']) FING[s].push([BI[s + f + 'Proximal'], BI[s + f + 'Intermediate'], BI[s + f + 'Distal']]);
/** 손가락 말아 쥐기 (라디안). 오른손은 +Z 축, 왼손은 −Z 축으로 굽는다. */
function curl(q, side, a1, a2, a3, thumb) {
  const sg = side === 'right' ? 1 : -1;
  for (const f of FING[side]) { postMul(q, f[0], 0, 0, Math.sin(sg * a1 / 2), Math.cos(a1 / 2)); postMul(q, f[1], 0, 0, Math.sin(sg * a2 / 2), Math.cos(a2 / 2)); postMul(q, f[2], 0, 0, Math.sin(sg * a3 / 2), Math.cos(a3 / 2)); }
  if (thumb) { // 엄지: 손가락 쪽(Y축)으로 돌리고 손바닥 쪽(Z축)으로 조금 굽힌다
    const t = -sg * thumb, z = sg * thumb * 0.45;
    postMul(q, BI[side + 'ThumbMetacarpal'], 0, Math.sin(t / 2), 0, Math.cos(t / 2)); postMul(q, BI[side + 'ThumbMetacarpal'], 0, 0, Math.sin(z / 2), Math.cos(z / 2));
    postMul(q, BI[side + 'ThumbProximal'], 0, Math.sin(t * 0.35), 0, Math.cos(t * 0.35)); postMul(q, BI[side + 'ThumbDistal'], 0, Math.sin(t * 0.3), 0, Math.cos(t * 0.3));
  }
}

/** 포즈가 적용됐을 때 본 k 관절의 위치 (루트 기준, 미터) → out[0..2]. 없는 본은 건너뛴다. */
function jointPos(pose, mdl, k, out) {
  let n = 0; for (let b = k; b >= 0; b = PARENT[b]) if (mdl.boneIdx[b] >= 0) _chain[n++] = b;
  const q = pose.q, rp = mdl.restPos, H = mdl.hipsHeight;
  let px = pose.hips[0] * H, py = pose.hips[1] * H, pz = pose.hips[2] * H, rx = 0, ry = 0, rz = 0, rw = 1, prev = _chain[n - 1];
  for (let i = n - 1; i >= 0; i--) {
    const b = _chain[i];
    if (i < n - 1) { // 부모 회전으로 레스트 오프셋을 돌려 더한다
      const ox = rp[b * 3] - rp[prev * 3], oy = rp[b * 3 + 1] - rp[prev * 3 + 1], oz = rp[b * 3 + 2] - rp[prev * 3 + 2];
      const ix = rw * ox + ry * oz - rz * oy, iy = rw * oy + rz * ox - rx * oz, iz = rw * oz + rx * oy - ry * ox, iw = -rx * ox - ry * oy - rz * oz;
      px += ix * rw + iw * -rx + iy * -rz - iz * -ry; py += iy * rw + iw * -ry + iz * -rx - ix * -rz; pz += iz * rw + iw * -rz + ix * -ry - iy * -rx;
    }
    const o = b * 4, bx = q[o], by = q[o + 1], bz = q[o + 2], bw = q[o + 3];
    const nx = rw * bx + rx * bw + ry * bz - rz * by, ny = rw * by - rx * bz + ry * bw + rz * bx, nz = rw * bz + rx * by - ry * bx + rz * bw, nw = rw * bw - rx * bx - ry * by - rz * bz;
    rx = nx; ry = ny; rz = nz; rw = nw; prev = b;
  }
  out[0] = px; out[1] = py; out[2] = pz; return out;
}

/** 두 뼈 IK: 팔(side)의 손목이 루트 기준 목표 (tx,ty,tz) (미터)에 오게 한다. 팔꿈치는 pole 방향으로. w = 섞는 비율. */
function ikArm(pose, mdl, side, tx, ty, tz, px, py, pz, w) {
  const U = BI[side + 'UpperArm'], L = BI[side + 'LowerArm']; if (mdl.boneIdx[U] < 0 || w <= 0) return;
  jointPos(pose, mdl, U, _S);
  const l1 = mdl.boneLen[U], l2 = mdl.boneLen[L], max = (l1 + l2) * 0.985;
  let dx = tx - _S[0], dy = ty - _S[1], dz = tz - _S[2], d = Math.hypot(dx, dy, dz) || 1e-4;
  if (d > max) { dx *= max / d; dy *= max / d; dz *= max / d; d = max; }
  const ux = dx / d, uy = dy / d, uz = dz / d;
  const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
  // pole 에서 팔 방향 성분을 뺀 수직 방향
  const pd = px * ux + py * uy + pz * uz; let ex = px - ux * pd, ey = py - uy * pd, ez = pz - uz * pd; const el = Math.hypot(ex, ey, ez) || 1; ex /= el; ey /= el; ez /= el;
  const e1x = ux * ca * l1 + ex * sa * l1, e1y = uy * ca * l1 + ey * sa * l1, e1z = uz * ca * l1 + ez * sa * l1;   // 어깨 → 팔꿈치
  aimBone(pose.q, U, mdl.restDir.subarray(U * 3, U * 3 + 3), e1x, e1y, e1z, w);
  aimBone(pose.q, L, mdl.restDir.subarray(L * 3, L * 3 + 3), dx - e1x, dy - e1y, dz - e1z, w);
}

// 작은 빛 번짐 스프라이트 텍스처 (휴대폰 LED)
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(235,242,255,.55)'); r.addColorStop(1, 'rgba(200,220,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); })); }

export async function createChars(engine, sim, opts = {}) {
  const onProgress = opts.onProgress || (() => { });
  let S = sim;
  onProgress(0, '2학년 3반 명단을 읽는 중');
  const [manifest, clips] = await Promise.all([fetch(url('assets/chars/manifest.json')).then(r => r.json()), loadClips(url('assets/anim/clips.json'))]);
  sampleClip(clips.sad, 0, SAD); sampleClip(clips.sneak, 0, SNEAK);
  const roster = manifest.roster || [];
  const N = S.ents.length;

  // ── 모델 읽기 (명단에 나오는 것만, 두 개씩) ──
  const ids = [...new Set(roster.slice(0, N).map(r => r.model))].filter(id => manifest.models[id]);
  const models = {}; let done = 0;
  await pool(ids, 2, async id => {
    try { const md = await loadModel(url(manifest.models[id].file)); md.id = id; md.def = manifest.models[id]; models[id] = md; }
    catch (e) { console.error('[chars] 모델을 못 읽음: ' + id, e); }
    onProgress(0.05 + 0.8 * (++done / ids.length), '2학년 3반을 부르는 중');
  });
  const okIds = Object.keys(models); if (!okIds.length) throw new Error('캐릭터 모델을 하나도 읽지 못했다');

  // ── 차림(의상 + 머리색) 준비 ──
  const lookOf = (r, md) => {
    const def = md.def, tx = {}, o = def.outfits && def.outfits[r.outfit], h = def.hair && def.hair[r.hair];
    if (o && o.textures) for (const k in o.textures) tx[k] = url(o.textures[k]);
    if (h && !Array.isArray(h)) for (const k in h) tx[k] = url(h[k]);
    return { textures: tx, hide: def.hide || [] };
  };
  const entries = []; const lookJobs = [];
  for (let i = 0; i < N; i++) {
    const r = roster[i] || roster[i % Math.max(1, roster.length)] || { model: okIds[0], scale: 1 };
    const md = models[r.model] || models[okIds[i % okIds.length]], look = lookOf(models[r.model] ? r : { ...r, outfit: 'default', hair: 'orig' }, md);
    entries.push({ r, md, look }); lookJobs.push(prepareLook(md, look).catch(e => console.warn('[chars] 차림 준비 실패', e)));
  }
  await Promise.all(lookJobs);
  if (engine.Q && engine.Q.texMax) for (const id of okIds) shrinkModel(models[id], engine.Q.texMax);
  onProgress(0.92, '줄을 세우는 중');

  // ── 공용 소품 재질 / 지오메트리 ──
  const group = new THREE.Group(); group.name = 'chars'; engine.scene.add(group);
  const glowTex = glowTexture();
  const matFrame = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.45, metalness: 0.35 });
  const matPhone = new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.35, metalness: 0.4 });
  const matLed = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const matGlow = new THREE.SpriteMaterial({ map: glowTex, color: 0xdfe8ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: true });
  const geoRim = new THREE.TorusGeometry(0.0255, 0.0019, 5, 18), geoBar = new THREE.BoxGeometry(1, 1, 1);
  const geoPhone = new THREE.BoxGeometry(0.066, 0.008, 0.138), geoLed = new THREE.CircleGeometry(0.006, 10).rotateX(-Math.PI / 2);
  const disposables = [glowTex, matFrame, matPhone, matLed, matGlow, geoRim, geoBar, geoPhone, geoLed];

  /** 본에 붙는, 정규화 축(루트와 나란한 축)으로 정렬된 그룹 */
  function attach(inst, bone) {
    const k = BI[bone], node = inst.bones[k]; if (!node) return null;
    const g = new THREE.Group(); g.quaternion.fromArray(inst.model.B, k * 4).invert(); node.add(g); g.matrixAutoUpdate = false; g.updateMatrix(); return g;
  }
  const still = o => { o.matrixAutoUpdate = false; o.updateMatrix(); return o; };

  function addGlasses(c) {
    const md = c.model, g = attach(c.inst, 'head'); if (!g) return;
    const hx = md.restPos[BI.head * 3], hy = md.restPos[BI.head * 3 + 1], hz = md.restPos[BI.head * 3 + 2];
    const hasEye = md.boneIdx[BI.leftEye] >= 0;
    const ex = hasEye ? Math.abs(md.restPos[BI.leftEye * 3] - hx) : 0.031, ey = (hasEye ? md.restPos[BI.leftEye * 3 + 1] : hy + 0.065) - hy, ez = (hasEye ? md.restPos[BI.leftEye * 3 + 2] : hz + 0.02) - hz;
    const z = ez + 0.074, sx = Math.max(1.05, ex / 0.0255 * 0.98);
    for (const s of [-1, 1]) {
      const rim = new THREE.Mesh(geoRim, matFrame); rim.position.set(s * ex, ey - 0.004, z); rim.scale.set(sx, 0.86, 1); g.add(still(rim));
      const temple = new THREE.Mesh(geoBar, matFrame); temple.scale.set(0.0022, 0.0022, 0.085); temple.position.set(s * (ex + 0.0255 * sx + 0.002), ey, z - 0.043); temple.rotation.y = s * 0.09; g.add(still(temple));
    }
    const bridge = new THREE.Mesh(geoBar, matFrame); bridge.scale.set(Math.max(0.006, 2 * ex - 2 * 0.0255 * sx + 0.004), 0.0022, 0.0022); bridge.position.set(0, ey + 0.002, z); g.add(still(bridge));
    c.glasses = g;
  }
  function addPhone(c) {
    const g = attach(c.inst, 'rightHand'); if (!g) return;
    // 정규화 손 좌표: 손가락 −X, 손바닥 −Y, 엄지 +Z.  휴대폰은 손바닥 쪽에 세워 쥔다 (긴 축 = 엄지 방향)
    const p = new THREE.Group(); p.position.set(-0.062, -0.022, 0.03); g.add(still(p));
    const body = new THREE.Mesh(geoPhone, matPhone); p.add(still(body));
    const led = new THREE.Mesh(geoLed, matLed); led.position.set(-0.018, 0.0045, 0.052); p.add(still(led));
    const glow = new THREE.Sprite(matGlow); glow.position.set(-0.018, 0.02, 0.052); glow.scale.setScalar(0.085); p.add(still(glow));
    c.phone = p; c.led = led;
  }

  // 1인칭 몸: 손전등 바로 앞에 있어서 그대로 두면 새하얗게 탄다 → 가까울수록 받는 빛을 줄인다 (약 6칸 거리에서 받는 밝기로 고정)
  function dimNear(mat) {
    const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
    mat.onBeforeCompile = (sh, r) => { prev && prev.call(mat, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb *= min(1.0, length(vViewPosition) * 0.17);\n#include <tonemapping_fragment>'); };
    mat.customProgramCacheKey = () => key() + '|fpdim'; mat.needsUpdate = true; return mat;
  }
  const fpMats = new Map();
  function fpMaterial(mt) { let v = fpMats.get(mt); if (!v) { v = mt.clone(); v.name = mt.name; if (mt.isOutline) { v.isOutline = true; v.side = mt.side; } dimNear(v); v.update && v.update(0); fpMats.set(mt, v); } return v; }

  function addTorch(c) {
    const g = attach(c.inst, 'rightHand'); if (!g) return;
    const t = new THREE.Group(); t.position.set(-0.075, -0.034, 0.012); g.add(still(t));     // 손바닥 안, 손가락 방향(−X)으로 누운 작은 손전등
    const mb = dimNear(new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.4, metalness: 0.7 })), mh = dimNear(new THREE.MeshStandardMaterial({ color: 0x6b7078, roughness: 0.3, metalness: 0.9 }));
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.105, 12).rotateZ(Math.PI / 2), mb); t.add(still(body));
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.015, 0.03, 14).rotateZ(Math.PI / 2), mh); head.position.x = -0.066; t.add(still(head));
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.0165, 14).rotateY(-Math.PI / 2), matLed); lens.position.x = -0.0815; t.add(still(lens));
    disposables.push(mb, mh, body.geometry, head.geometry, lens.geometry); c.torch = t;
  }

  // ── 인스턴스 만들기 ──
  const chars = [];
  // 방장 좌석의 전신 모델을 별도로 준비한다. 1인칭 모델은 머리와 광원이 전용이다.
  for (let i = 0; i <= N; i++) {
    const { r, md, look } = entries[i%N], inst = instantiate(md, look), e = S.ents[i%N], me = i === 0;
    const boy = md.def.gender === 'm';
    // 키 보정: 모델 원래 키를 17세 범위(남 1.66~1.80, 여 1.52~1.68 m)로 맞춘 뒤 명단의 scale 을 곱한다. 나는 눈높이가 카메라(EYE)와 같게.
    const norm = clamp(md.height, boy ? 1.66 : 1.52, boy ? 1.80 : 1.68) / md.height;
    const mscale = me ? EYE / md.eyeHeight : norm * (r.scale || 1);          // 모델 미터 → 실제 미터
    const c = {
      id: i, me, inst, model: md, mscale, scale: M * mscale, hipsWorld: md.hipsHeight * M * mscale,
      seed: (i * 0.618034) % 1, yaw: Math.PI / 2 - e.dir, sp: 0, phase: (i * 0.37) % 1, idleT: i * 1.7, idleRate: 0.85 + ((i * 7) % 10) * 0.03, lastWalk: e.walk,
      hasLight: !me && (!!r.role || (i * 13) % 10 < 7), fallSide: i % 2 ? 1 : -1,
      wHold: 0, wSit: 0, wCold: 0, wGrip: 0, wCover: 0, wGasp: 0, wHover: 0, wLow: 0, wTalk: 0, wAngry: 0, flinchT: 0, swingT: 0, throwT: 0, prevHit: 0, prevSwing: 0,
      blinkT: 1 + (i % 5) * 0.7, blink: 0, mouth: 0, lookYaw: 0, lookPitch: 0, lookT: 0, lookId: -1, gest: null, gestT: 0, gestCd: 2 + (i % 7),
      deadT: 0, frozen: false, hidden: false, acc: 0, dist: 0, glasses: null, phone: null, torch: null, led: null,
    };
    inst.root.scale.setScalar(c.scale);
    for (const mesh of inst.meshes) { mesh.castShadow = !me; mesh.receiveShadow = false; }
    if (me) {
      // 머리(얼굴·머리카락)는 머리 본을 0 으로 줄여 감춘다. 카메라가 눈 자리에 있기 때문.
      const head = inst.bones[BI.head]; if (head) { head.scale.setScalar(0.0001); head.updateMatrix(); }
      for (const mesh of inst.meshes) mesh.material = Array.isArray(mesh.material) ? mesh.material.map(fpMaterial) : fpMaterial(mesh.material);
      addTorch(c);
    } else {
      if (r.glasses) addGlasses(c);
      if (c.hasLight) addPhone(c);
    }
    group.add(inst.root); chars.push(c);
  }
  // 밝은 옷이 손전등에 하얗게 타지 않게 밝은 쪽을 눌러 준다
  const softSeen = new WeakSet();
  function softClip(mt) { if (!mt || softSeen.has(mt)) return; softSeen.add(mt); const prev = mt.onBeforeCompile, key = mt.customProgramCacheKey ? mt.customProgramCacheKey.bind(mt) : () => ''; mt.onBeforeCompile = (sh, r) => { prev && prev.call(mt, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = gl_FragColor.rgb / (1.0 + 0.85 * max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)));\n#include <tonemapping_fragment>'); }; mt.customProgramCacheKey = () => key() + '|soft'; mt.needsUpdate = true; }
  for (const c of chars) if (!c.me) for (const mesh of c.inst.meshes) for (const mt of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) softClip(mt);
  const hostBody=chars.pop(), localBodies=chars.slice();
  hostBody.inst.root.visible=false;
  // 템플릿의 재질 유니폼을 한 번 올려 둔다 (MToon)
  for (const id of okIds) for (const v of models[id].variants.values()) v && v.update && v.update(0);

  let outline = true;
  function applyQuality() {
    const Qy = engine.Q || {}; outline = Qy.outline !== false;
    for (const id of okIds) setOutlines(models[id], outline);
    for (const v of fpMats.values()) if (v.isOutline) v.visible = false;       // 1인칭 몸은 외곽선 없이
    const sh = (Qy.shadows || 0) > 0; for (const c of chars) if (!c.me) for (const mesh of c.inst.meshes) mesh.castShadow = sh;
  }
  applyQuality();

  // ── 애니메이션: NPC ──
  const sLegL = [BI.leftUpperLeg, BI.leftLowerLeg, BI.leftFoot], sLegR = [BI.rightUpperLeg, BI.rightLowerLeg, BI.rightFoot];

  function baseGait(c, e, dt) {
    const sp = Math.hypot(e.vx, e.vy);
    c.sp += (sp - c.sp) * (1 - Math.exp(-dt * 9));
    let wMove = smooth(0.12, 0.7, c.sp); const wRun = smooth(2.1, 3.3, c.sp);
    if (e.root > 0) wMove = 0; wMove *= 1 - c.wHover;
    let dW = e.walk - c.lastWalk; c.lastWalk = e.walk; if (!(dW > 0) || dW > 2) dW = 0;
    const back = (e.vx * Math.cos(e.dir) + e.vy * Math.sin(e.dir)) < -0.35 * sp ? -1 : 1;
    const stride = lerp(clips.walk.stride, clips.run.stride, wRun) * c.hipsWorld;
    c.phase += back * dW / stride; c.phase -= Math.floor(c.phase);
    c.idleT += dt * c.idleRate;
    sampleClip(clips.idle, c.idleT, P);
    if (wMove > 0.001) {
      sampleClip(clips.walk, c.phase * clips.walk.duration, Q);
      if (wRun > 0.001) { sampleClip(clips.run, c.phase * clips.run.duration, R); poseMix(Q, R, wRun); }
      poseMix(P, Q, wMove);
    }
    c.wMove = wMove; c.wRun = wRun;
  }
  const ease = (c, k, target, rate, dt) => { c[k] += (target - c[k]) * (1 - Math.exp(-dt * rate)); };

  function pickLook(c, e, ctx) {
    // 가까운 사람(또는 나)을 본다. 0.6초마다 다시 고른다.
    const ents = S.ents, me = ents[0]; let best = -1, bd = 36;
    const dm = (me.x - e.x) ** 2 + (me.y - e.y) ** 2; if (me.alive && dm < 49) { best = 0; bd = dm * 0.5; }
    for (let j = 1; j < ents.length; j++) { const o = ents[j]; if (j === c.id || !o.alive) continue; const d = (o.x - e.x) ** 2 + (o.y - e.y) ** 2; if (d < bd) { bd = d; best = j; } }
    c.lookId = e.lookId >= 0 ? e.lookId : best;
  }

  function animateNpc(c, e, dt, time, prep) {
    const q = P.q, md = c.model;
    baseGait(c, e, dt);
    // 상태 가중치
    const floating = S.floating ? S.floating(e) : (e.stone === 'float' && e.act > 0);
    ease(c, 'wHover', floating ? 1 : 0, 6, dt); ease(c, 'wCover', e.blind > 0 ? 1 : 0, 10, dt); ease(c, 'wGasp', e.gasp ? 1 : 0, 3, dt);
    ease(c, 'wLow', e.hp < 40 ? (1 - e.hp / 40) * 0.75 : 0, 3, dt); ease(c, 'wTalk', e.sayT > 0 || e.talk > 0 ? 1 : 0, 6, dt);
    const ps = e.down ? 'sit' : e.pose; ease(c, 'wSit', ps === 'sit' || ps === 'crouch' ? 1 : 0, 5, dt); ease(c, 'wCold', ps === 'cold' ? 1 : 0, 6, dt); ease(c, 'wGrip', ps === 'hold' ? 1 : 0, 6, dt);
    if (e.hitT > c.prevHit + 0.01) c.flinchT = 0.36; c.prevHit = e.hitT;
    if (e.swing > c.prevSwing + 0.01 && c.swingT <= 0) c.swingT = 0.4; c.prevSwing = e.swing;
    if (c.flinchT > 0) c.flinchT -= dt; if (c.swingT > 0) { c.swingT -= dt; c.wAngry = 1; } if (c.throwT > 0) c.throwT -= dt;
    c.wAngry = Math.max(0, c.wAngry - dt * 0.7);
    const swingK = c.swingT > 0 ? 1 - c.swingT / 0.4 : -1, throwK = c.throwT > 0 ? 1 - c.throwT / 0.5 : -1;
    ease(c, 'wHold', c.hasLight && c.wSit < .3 && c.wCold < .3 && c.wGrip < .3 && !(c.id === 1 && e.talk > 0) ? 1 : 0, 6, dt); if (c.phone) c.phone.visible = c.wHold > .5;

    // 1) 자세: 기운 없음(슬픈 자세) / 움츠림(가스)
    if (c.wLow > 0.01) poseMix(P, SAD, c.wLow * 0.8, 1, 17);
    if (c.wGasp > 0.01) poseMix(P, SNEAK, c.wGasp * 0.35, 1, 9);
    // 2) 부양: 다리가 늘어진다. 얼어붙음: 상체만 버둥거린다.
    if (c.wHover > 0.01) {
      const w = c.wHover, sw = Math.sin(time * 1.7 + c.seed * 9) * 0.06;
      rotX(q, BI.leftUpperLeg, (-0.16 + sw) * w); rotX(q, BI.rightUpperLeg, (-0.06 - sw) * w); rotX(q, BI.leftLowerLeg, 0.3 * w); rotX(q, BI.rightLowerLeg, 0.2 * w);
      rotX(q, BI.leftFoot, 0.55 * w); rotX(q, BI.rightFoot, 0.5 * w); rotZ(q, BI.leftUpperArm, 0.18 * w); rotZ(q, BI.rightUpperArm, -0.18 * w);
    }
    if (e.root > 0) { const s = Math.sin(time * 11 + c.seed * 5); rotY(q, BI.spine, s * 0.1); rotX(q, BI.spine, 0.12 + s * 0.03); rotZ(q, BI.leftUpperArm, 0.25 + s * 0.08); rotZ(q, BI.rightUpperArm, -0.25 + s * 0.08); }
    // 2-1) 앉기: 여학생은 무릎을 꿇고 단정하게, 남학생은 무릎을 세우고
    if (c.wSit > 0.01) { const w = c.wSit, girl = md.def.gender === 'f', cr = e.pose === 'crouch' ? 1 : 0, H = md.hipsHeight;
      if (girl) { for (const s of ['left', 'right']) { rotX(q, BI[s + 'UpperLeg'], -1.42 * w); rotX(q, BI[s + 'LowerLeg'], 2.55 * w); rotX(q, BI[s + 'Foot'], .75 * w); } P.hips[1] = lerp(P.hips[1], .2 / H, w); }
      else { for (const s of ['left', 'right']) { const o = s === 'left' ? .06 : -.05; rotX(q, BI[s + 'UpperLeg'], (-2.2 + o) * w); rotX(q, BI[s + 'LowerLeg'], (2.2 + o) * w); rotX(q, BI[s + 'Foot'], .05 * w); } P.hips[1] = lerp(P.hips[1], .14 / H, w); }
      rotX(q, BI.spine, (.22 + cr * .22) * w); rotX(q, BI.chest, (.12 + cr * .16) * w); rotX(q, BI.neck, (cr * .3 - .05) * w);
      for (const s of ['left', 'right']) { const sg = s === 'left' ? 1 : -1, U = BI[s + 'UpperArm'], L = BI[s + 'LowerArm']; aimBone(q, U, md.restDir.subarray(U * 3), sg * .22, girl ? -.92 : -.42, girl ? .34 : .88, w); aimBone(q, L, md.restDir.subarray(L * 3), -sg * (girl ? .3 : .62), girl ? -.35 : -.12, .85, w); }
    }
    // 2-2) 두 손을 앞으로: 냉기
    if (c.wCold > 0.01) { const w = c.wCold; for (const s of ['left', 'right']) { const sg = s === 'left' ? 1 : -1, U = BI[s + 'UpperArm'], L = BI[s + 'LowerArm']; aimBone(q, U, md.restDir.subarray(U * 3), sg * .28, -.5, .82, w); aimBone(q, L, md.restDir.subarray(L * 3), -sg * .16, -.05 + Math.sin(time * 14) * .02, 1, w); } rotX(q, BI.spine, .12 * w); }
    // 2-3) 손잡기: 한 손을 옆 앞으로 내민다
    if (c.wGrip > 0.01) { const w = c.wGrip, U = BI.rightUpperArm, L = BI.rightLowerArm; aimBone(q, U, md.restDir.subarray(U * 3), -.35, -.78, .5, w); aimBone(q, L, md.restDir.subarray(L * 3), -.1, -.12, 1, w); }
    // 3) 숨, 기침, 움찔
    const br = Math.sin(time * (1.5 + c.wGasp * 2.2) + c.seed * 20); rotX(q, BI.chest, br * (0.012 + c.wGasp * 0.03));
    let cough = 0;
    if (c.wGasp > 0.05) { const ph = (time * 0.55 + c.seed) % 1; cough = ph < 0.3 ? Math.abs(Math.sin(ph / 0.3 * Math.PI * 3)) * c.wGasp : 0; rotX(q, BI.spine, 0.16 * c.wGasp + cough * 0.1); rotX(q, BI.chest, 0.1 * c.wGasp + cough * 0.12); rotX(q, BI.neck, 0.12 * c.wGasp + cough * 0.1); }
    if (c.flinchT > 0) { const k = Math.sin(clamp(c.flinchT / 0.36, 0, 1) * Math.PI); rotX(q, BI.spine, -0.16 * k); rotX(q, BI.chest, 0.3 * k); rotZ(q, BI.spine, c.fallSide * 0.12 * k); rotX(q, BI.neck, 0.2 * k); rotZ(q, BI.leftShoulder, -0.25 * k); rotZ(q, BI.rightShoulder, 0.25 * k); }
    // 4) 준비 시간: 두리번거리고, 말할 때 끄덕이거나 고개를 젓는다
    if (c.gest) { c.gestT += dt; addClip(P, c.gest, c.gestT, 0.9); if (c.gestT >= c.gest.duration) c.gest = null; }
    else if ((c.gestCd -= dt) <= 0 && (prep || c.wTalk > 0.5) && c.wMove < 0.3) { c.gest = (c.id + Math.floor(time)) % 3 ? clips.agree : clips.headshake; c.gestT = 0; c.gestCd = 3.5 + c.seed * 6; }
    // 5) 왼팔: 눈 가리기 > 입 가리기(기침) > 말하는 손짓
    if (c.wCover > 0.02) {
      const w = c.wCover; aimBone(q, BI.leftUpperArm, md.restDir.subarray(BI.leftUpperArm * 3), 0.2, -0.38, 0.9, w); aimBone(q, BI.leftLowerArm, md.restDir.subarray(BI.leftLowerArm * 3), -0.62, 0.78, -0.08, w);
      setWorldRot(q, BI.leftHand, HQ_COVER.x, HQ_COVER.y, HQ_COVER.z, HQ_COVER.w, w); rotX(q, BI.neck, 0.18 * w); rotY(q, BI.head, -0.25 * w);
    } else if (cough > 0.02 || c.wGasp > 0.3) {
      const w = clamp(c.wGasp * 0.9, 0, 1); aimBone(q, BI.leftUpperArm, md.restDir.subarray(BI.leftUpperArm * 3), 0.25, -0.62, 0.74, w); aimBone(q, BI.leftLowerArm, md.restDir.subarray(BI.leftLowerArm * 3), -0.6, 0.78, 0.15, w);
      setWorldRot(q, BI.leftHand, HQ_MOUTH.x, HQ_MOUTH.y, HQ_MOUTH.z, HQ_MOUTH.w, w);
    } else if (c.wTalk > 0.02 && c.wMove < 0.5) {
      const w = c.wTalk * (1 - c.wMove * 2) * 0.9, s = Math.sin(time * 5.2 + c.seed * 30) * 0.12;
      aimBone(q, BI.leftUpperArm, md.restDir.subarray(BI.leftUpperArm * 3), 0.28, -0.9, 0.3, w); aimBone(q, BI.leftLowerArm, md.restDir.subarray(BI.leftLowerArm * 3), 0.25 + s, 0.25 + s, 0.9, w);
      setWorldRot(q, BI.leftHand, HQ_TALK.x, HQ_TALK.y, HQ_TALK.z, HQ_TALK.w, w);
    }
    // 6) 오른팔: 휴대폰 손전등 들기 → 주먹질 / 던지기가 덮어쓴다
    if (c.wHold > 0.02) {
      const w = c.wHold, bob = Math.sin(c.phase * TAU * 2) * 0.03 * c.wMove;
      aimBone(q, BI.rightUpperArm, md.restDir.subarray(BI.rightUpperArm * 3), -0.2, -0.88, 0.36, w); aimBone(q, BI.rightLowerArm, md.restDir.subarray(BI.rightLowerArm * 3), 0.4, 0.34 + bob, 0.84, w);
      setWorldRot(q, BI.rightHand, HQ_PHONE.x, HQ_PHONE.y, HQ_PHONE.z, HQ_PHONE.w, w); curl(q, 'right', 0.5 * w, 0.75 * w, 0.4 * w, 0.25 * w);
    }
    if (swingK >= 0) { // 주먹: 뒤로 당겼다가(0~0.25) 뻗고(0.25~0.5) 돌아온다
      const wind = smooth(0, 0.22, swingK) * (1 - smooth(0.22, 0.4, swingK)), hit = smooth(0.2, 0.42, swingK) * (1 - smooth(0.6, 1, swingK)), w = clamp(wind + hit, 0, 1);
      aimBone(q, BI.rightUpperArm, md.restDir.subarray(BI.rightUpperArm * 3), -0.35 * wind + 0.12 * hit, -0.35 * wind - 0.02 * hit, -0.3 * wind + hit, w);
      aimBone(q, BI.rightLowerArm, md.restDir.subarray(BI.rightLowerArm * 3), 0.3 * wind + 0.1 * hit, 0.55 * wind + 0.05 * hit, 0.75 * wind + hit, w);
      rotY(q, BI.spine, (-0.28 * wind + 0.34 * hit)); rotX(q, BI.spine, 0.1 * hit); curl(q, 'right', 0.9 * w, 1.1 * w, 0.7 * w, 0.4 * w);
    } else if (throwK >= 0) { // 던지기: 머리 뒤로 올렸다가 앞으로
      const wind = smooth(0, 0.3, throwK) * (1 - smooth(0.3, 0.5, throwK)), rel = smooth(0.32, 0.55, throwK) * (1 - smooth(0.7, 1, throwK)), w = clamp(wind + rel, 0, 1);
      aimBone(q, BI.rightUpperArm, md.restDir.subarray(BI.rightUpperArm * 3), -0.45 * wind - 0.15 * rel, 0.55 * wind + 0.25 * rel, -0.4 * wind + rel, w);
      aimBone(q, BI.rightLowerArm, md.restDir.subarray(BI.rightLowerArm * 3), 0.1 * wind, 0.95 * wind + 0.1 * rel, -0.1 * wind + rel, w);
      rotY(q, BI.spine, -0.25 * wind + 0.3 * rel); rotX(q, BI.spine, -0.08 * wind + 0.14 * rel);
    }
    // 7) 고개: 가까운 사람 / 나를 본다. 준비 시간에는 두리번.
    if ((c.lookT -= dt) <= 0) { c.lookT = 0.6 + c.seed * 0.3; pickLook(c, e); }
    let ty = 0, tp = 0;
    if (c.lookId >= 0 && c.wCover < 0.3) {
      const o = S.ents[c.lookId], dx = o.x - e.x, dz = o.y - e.y, ry = c.yaw, lx = dx * Math.cos(ry) - dz * Math.sin(ry), lz = dx * Math.sin(ry) + dz * Math.cos(ry);
      const a = Math.atan2(lx, lz); if (Math.abs(a) < 1.75) { ty = clamp(a, -1.05, 1.05); tp = clamp(Math.atan2(0.0, Math.hypot(dx, dz) + 0.5), -0.3, 0.3); }
    }
    if (prep || c.wMove < 0.1) ty += Math.sin(time * 0.6 + c.seed * 40) * (prep ? 0.35 : 0.12);
    ease(c, 'lookYaw', ty, 4, dt); ease(c, 'lookPitch', tp + c.wLow * 0.2, 4, dt);
    rotY(q, BI.neck, c.lookYaw * 0.4); rotY(q, BI.head, c.lookYaw * 0.55); rotX(q, BI.head, c.lookPitch);
    c.inst.hipsOffset.set(0, c.wHover * (0.05 + Math.sin(time * 2.1 + c.seed * 9) * 0.012) / 1, 0);
  }

  // 쓰러짐 (피 없음): 무릎이 꺾이고 → 옆으로 쓰러져 → 가만히 눕는다. k = 0..1
  function collapse(c, k) {
    const q = P.q, a = smooth(0, 0.5, k), b = smooth(0.36, 1, k), s = c.fallSide;
    sampleClip(clips.idle, c.idleT, P);
    rotX(q, BI.leftUpperLeg, -0.95 * a + 0.3 * b); rotX(q, BI.rightUpperLeg, -0.8 * a + 0.35 * b);
    rotX(q, BI.leftLowerLeg, 1.6 * a - 0.55 * b); rotX(q, BI.rightLowerLeg, 1.45 * a - 0.25 * b);
    rotX(q, BI.leftFoot, 0.35 * a); rotX(q, BI.rightFoot, 0.35 * a);
    rotX(q, BI.spine, 0.32 * a); rotX(q, BI.chest, 0.2 * a); rotX(q, BI.neck, 0.28 * a); rotZ(q, BI.head, -s * 0.3 * b); rotZ(q, BI.spine, -s * 0.12 * b);
    // 팔은 힘없이: 위팔을 몸 앞쪽으로 조금
    rotX(q, BI.leftUpperArm, -0.35 * b); rotX(q, BI.rightUpperArm, -0.5 * b); rotX(q, BI.leftLowerArm, -0.5 * b); rotX(q, BI.rightLowerArm, -0.6 * b);
    rotZ(q, BI.hips, s * 1.47 * b);                                           // 몸 전체가 옆으로 넘어간다
    const h0 = P.hips[1], squat = lerp(h0, 0.58, a);
    P.hips[1] = lerp(squat, 0.155 / Math.max(0.6, c.model.hipsHeight), b); P.hips[0] += -s * 0.3 * b; P.hips[2] += 0.1 * a;
    c.inst.hipsOffset.set(0, 0, 0);
  }

  // ── 애니메이션: 1인칭 몸 ──
  const HQ = new THREE.Quaternion();
  function animateMe(c, e, dt, time, ctx) {
    const q = P.q, md = c.model, view = ctx.view;
    baseGait(c, e, dt);
    if (e.hitT > c.prevHit + 0.01) c.flinchT = 0.3; c.prevHit = e.hitT;
    if (e.swing > c.prevSwing + 0.01 && c.swingT <= 0) c.swingT = 0.32; c.prevSwing = e.swing;
    if (c.flinchT > 0) c.flinchT -= dt; if (c.swingT > 0) c.swingT -= dt; if (c.throwT > 0) c.throwT -= dt;
    const floating = S.floating ? S.floating(e) : false; ease(c, 'wHover', floating ? 1 : 0, 6, dt);
    if (c.wHover > 0.01) { const w = c.wHover; rotX(q, BI.leftUpperLeg, -0.14 * w); rotX(q, BI.leftLowerLeg, 0.3 * w); rotX(q, BI.rightLowerLeg, 0.2 * w); rotX(q, BI.leftFoot, 0.5 * w); rotX(q, BI.rightFoot, 0.5 * w); }
    // 카메라 틀 (루트 기준, 모델 미터). 루트는 카메라보다 backM 만큼 뒤에 있다.
    const p = clamp(view.pitch, -1.2, 1.2), sp = Math.sin(p), cp = Math.cos(p), k = 1 / c.mscale;
    const cy = md.eyeHeight, cz = c.backM;
    const fy = sp, fz = cp, uy = cp, uz = -sp;                                 // 앞 f = (0, sin p, cos p), 위 u = (0, cos p, −sin p), 오른쪽 r = (−1, 0, 0)
    const wm = c.wMove, bobU = Math.sin(c.phase * TAU * 2) * 0.007 * wm + Math.sin(time * 1.6) * 0.0025, bobR = Math.sin(c.phase * TAU) * 0.009 * wm;
    const sk = c.swingT > 0 ? 1 - c.swingT / 0.32 : -1, punch = sk >= 0 ? smooth(0, 0.35, sk) * (1 - smooth(0.45, 1, sk)) : 0;
    const hurt = c.flinchT > 0 ? Math.sin(clamp(c.flinchT / 0.3, 0, 1) * Math.PI) : 0;
    let R_ = (0.175 - 0.09 * punch + bobR + 0.02 * hurt) * k, U_ = (-0.185 + 0.07 * punch + bobU - 0.05 * hurt) * k, F_ = (0.36 + 0.27 * punch - 0.07 * hurt) * k;
    let tx = -R_, ty = cy + uy * U_ + fy * F_, tz = cz + uz * U_ + fz * F_;
    // 아래를 볼 때 손이 몸 안으로 들어가지 않게 앞으로 밀어낸다
    const minZ = cz + 0.2 * k; if (tz < minZ) tz = minZ;
    ikArm(P, md, 'right', tx, ty, tz, -0.55, -1, -0.25, 1);
    // 손: 리모컨 쥐듯 손전등을 앞으로 (손가락 = 앞, 손바닥 = 안쪽 아래)
    handQuat(HQ, true, 0, fy, fz, 0.72, -0.69 * cp, 0.69 * sp);
    setWorldRot(q, BI.rightHand, HQ.x, HQ.y, HQ.z, HQ.w, 1); curl(q, 'right', 1.05, 1.15, 0.6, 0.9);
    // 던지기 / 물건 쓰기: 왼손이 아래에서 올라와 앞으로 뻗는다
    if (c.throwT > 0) {
      const tk = 1 - c.throwT / 0.5, up = smooth(0, 0.3, tk) * (1 - smooth(0.6, 1, tk)), fw = smooth(0.2, 0.5, tk) * (1 - smooth(0.6, 1, tk));
      const r2 = (-0.2 + 0.1 * fw) * k, u2 = (-0.3 + 0.24 * up) * k, f2 = (0.26 + 0.3 * fw) * k; let lz = cz + uz * u2 + fz * f2; if (lz < minZ) lz = minZ;
      ikArm(P, md, 'left', -r2, cy + uy * u2 + fy * f2, lz, 0.55, -1, -0.25, clamp(up * 1.6, 0, 1));
    }
    c.inst.hipsOffset.set(0, 0, 0);
  }

  // ── 매 프레임 ──
  let frame = 0, spotUsers = [];
  const hand = new THREE.Vector3();

  function setFace(c, e, dt, time) {
    const inst = c.inst;
    if ((c.blinkT -= dt) <= 0) { c.blinkT = 2 + ((c.id * 37 + Math.floor(time * 3)) % 30) * 0.1; c.blink = 0.14; }
    let bl = 0; if (c.blink > 0) { c.blink -= dt; bl = Math.sin(clamp(c.blink / 0.14, 0, 1) * Math.PI); }
    if (c.wCover > 0.3) bl = Math.max(bl, c.wCover);
    const talk = e.sayT > 0 || e.talk > 0 ? clamp(0.25 + 0.5 * Math.abs(Math.sin(time * 13 + c.seed * 9)) * (0.6 + 0.4 * Math.sin(time * 5.3 + c.id)), 0, 0.8) : 0;
    const sorrow = clamp(c.wLow * 0.9 + c.wGasp * 0.7, 0, 0.9), angry = c.wAngry > 0.05 ? Math.min(0.9, c.wAngry) * (1 - sorrow * 0.5) : 0, sur = c.flinchT > 0 ? 0.7 : 0;
    const md = e.mood; c.mj = (c.mj || 0) + ((md === 'joy' ? .75 : md === 'shy' ? .45 : 0) - (c.mj || 0)) * Math.min(1, dt * 7); c.ma = (c.ma || 0) + ((md === 'angry' ? .8 : 0) - (c.ma || 0)) * Math.min(1, dt * 7); c.ms = (c.ms || 0) + ((md === 'sorrow' ? .8 : md === 'fear' ? .6 : md === 'shy' ? .15 : 0) - (c.ms || 0)) * Math.min(1, dt * 7); c.mu = (c.mu || 0) + ((md === 'surprised' ? .8 : md === 'fear' ? .25 : 0) - (c.mu || 0)) * Math.min(1, dt * 9);
    if (e.talk > 0 || c.mj + c.ma + c.ms + c.mu > .02) { const k = talk > 0 ? .7 : 1; inst.setExpression('blink', c.mj > .5 || c.mu > .4 ? 0 : bl); inst.setExpression('aa', talk * .85); inst.setExpression('joy', c.mj * k); inst.setExpression('angry', Math.max(c.ma, angry) * k); inst.setExpression('sorrow', Math.max(c.ms, sorrow) * k); inst.setExpression('surprised', Math.max(c.mu, sur) * k); inst.flushExpressions(); return; } inst.setExpression('joy', 0);
    inst.setExpression('blink', sur > 0 ? 0 : bl); inst.setExpression('aa', Math.max(talk, c.wGasp * 0.25 + (sur > 0 ? 0.3 : 0)));
    inst.setExpression('sorrow', sorrow * (1 - angry)); inst.setExpression('angry', angry); inst.setExpression('surprised', sur);
    inst.flushExpressions();
  }

  function update(dt, ctx) {
    frame++;
    const ents = S.ents, view = ctx.view, time = ctx.time, prep = !S.story && S.time < 14 && ctx.state !== 'title';
    const far = (engine.Q && engine.Q.charFar) || 55, low = engine.quality === 'low';
    const cx = view.x, cz = view.z, fdx = view.dirX, fdz = view.dirZ;
    spotUsers.length = 0;
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i], e = ents[i], root = c.inst.root; if (!e || e.inactive) { root.visible = false; c.hidden = true; continue; }
      if (c.me) { // ── 1인칭 몸 ──
        const show = e.alive && ctx.state === 'play'; root.visible = show; c.hidden = !show; if (!show) continue;
        c.backM = 0.1;                                                                  // 카메라가 가슴 앞에 오도록 몸을 10cm 뒤로
        const back = c.backM * c.scale;
        root.position.set(view.x - fdx * back, view.eyeY - c.model.eyeHeight * c.scale, view.z - fdz * back);
        root.rotation.set(0, Math.PI / 2 - view.yaw, 0);
        animateMe(c, e, dt, time, ctx); c.inst.applyPose(P); c.inst.commit();
        continue;
      }
      // ── 위치, 방향 ──
      const gy = engine.heightAt(e.x, e.y);
      if (e.alive || !c.frozen) root.position.set(e.x, gy, e.y);
      if (e.alive) { let d = (Math.PI / 2 - e.dir) - c.yaw; d -= Math.round(d / TAU) * TAU; c.yaw += d * (1 - Math.exp(-dt * 10)); }
      root.rotation.set(0, c.yaw, 0);
      // ── 보이는지, 얼마나 자주 갱신할지 ──
      const dx = e.x - cx, dz = e.y - cz, dist = Math.hypot(dx, dz), front = dx * fdx + dz * fdz; c.dist = dist;
      const hidden = dist > far || (front < -2.5 && dist > 3); c.hidden = hidden; root.visible = !hidden;
      c.acc += dt;
      if (hidden) { root.updateMatrix(); if (!e.alive && !c.frozen) { c.deadT = 1; } continue; }
      if (c.phone) c.phone.visible = e.alive || c.frozen;
      if (!e.alive) { // ── 쓰러짐 ──
        if (c.frozen) { root.updateMatrix(); continue; }
        c.deadT += dt; const k = clamp(c.deadT / 0.9, 0, 1);
        collapse(c, k); c.inst.applyPose(P); c.inst.commit();
        c.inst.setExpression('blink', smooth(0.3, 0.8, k)); c.inst.setExpression('aa', 0); c.inst.setExpression('angry', 0); c.inst.setExpression('surprised', 0); c.inst.setExpression('sorrow', 0.4); c.inst.flushExpressions();
        if (c.led) c.led.parent.children[2].visible = false;                     // 떨어진 휴대폰은 빛 번짐 끔
        if (k >= 1) c.frozen = true;
        continue;
      }
      const every = dist < (low ? 9 : 16) ? 1 : dist < (low ? 20 : 34) ? 2 : 4;
      if (every > 1 && (frame + i) % every) { root.updateMatrix(); continue; }
      const adt = Math.min(0.2, c.acc); c.acc = 0;
      animateNpc(c, e, adt, time, prep); c.inst.applyPose(P); c.inst.commit();
      if (dist < 26) setFace(c, e, adt, time);
      if (c.hasLight && front > -1 && dist < 30) spotUsers.push(c);
    }
    // ── 학생 손전등: 가까운 몇 명에게만 진짜 SpotLight 를 준다 ──
    const L = engine.lights, n = L && L.spot ? (L.spotCount || 0) : 0;
    if (n > 0) {
      spotUsers.sort((a, b) => a.dist - b.dist);
      for (let i = 0; i < n; i++) {
        const sp = L.spot(i); if (!sp) continue; const c = spotUsers[i];
        if (!c) { sp.intensity = 0; continue; }
        const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); c.inst.bonePos(BI.rightHand, hand);
        sp.position.set(hand.x + fx * 0.12, hand.y + 0.1, hand.z + fz * 0.12); sp.target.position.set(hand.x + fx * 9, hand.y - 1.3, hand.z + fz * 9);
        sp.intensity = 55 * (0.92 + 0.08 * Math.sin(ctx.time * 9 + c.id)); sp.distance = 22; sp.target.updateMatrixWorld();
      }
    }
  }

  function onEvent(ev) {
    const e = ev.e; if (!e || !chars[e.id]) return; const c = chars[e.id];
    if (ev.k === 'swing') { if (c.swingT <= 0) c.swingT = c.me ? 0.32 : 0.4; c.wAngry = 1; }
    else if (ev.k === 'throw' || ev.k === 'use') c.throwT = 0.5;
    else if (ev.k === 'power') { c.gest = clips.agree; c.gestT = 0; }
  }

  // 엔딩: 학생 하나를 다른 장면에 세운다
  let staged = null;
  function stage(id, scene, x, y, z, yaw, pose) { const c = chars[id]; staged = { c, x, y, z, yaw, pose: pose || null }; scene.add(c.inst.root); c.inst.root.visible = true; }
  function tickStage(dt, time) { if (!staged) return; const { c, x, y, z, yaw } = staged, e = S.ents[c.id]; e.vx = e.vy = 0; e.pose = staged.pose; c.yaw = yaw; animateNpc(c, e, dt, time, false); c.inst.root.position.set(x, y, z); c.inst.root.rotation.set(0, yaw, 0); c.inst.applyPose(P); c.inst.commit(); setFace(c, e, dt, time); }
  function unstage() { if (!staged) return; group.add(staged.c.inst.root); staged = null; }

  function headPos(id, out) {
    const c = chars[id], e = S.ents[id]; if (!c || !e) return false;
    if (c.me || c.hidden) out.set(e.x, engine.heightAt(e.x, e.y) + c.model.headHeight * c.scale * (e.alive ? 1 : 0.2), e.y);
    else { c.inst.bonePos(BI.head, out); out.y += 0.19 * c.scale; }
    return !!e.alive;
  }
  function handPos(id, out) {
    const c = chars[id], e = S.ents[id]; if (!c || !e) return false;
    if (c.hidden) out.set(e.x, engine.heightAt(e.x, e.y) + m(1.1), e.y); else c.inst.bonePos(BI.rightHand, out);
    return !!e.alive;
  }

  function reset(s) {
    S = s || S;
    hostBody.inst.root.visible=false;
    for(let i=1;i<N;i++){
      localBodies[i].inst.root.visible=false;
      const hostHere=S.multiplayer && S.seatOrder?.[i]===0;
      chars[i]=hostHere?hostBody:localBodies[i];
      chars[i].id=i;
    }
    for (const c of chars) {
      const e = S.ents[c.id]; if (!e) continue;
      Object.assign(c, { yaw: Math.PI / 2 - e.dir, sp: 0, lastWalk: e.walk, wHold: c.hasLight ? 1 : 0, wCover: 0, wGasp: 0, wHover: 0, wLow: 0, wTalk: 0, wAngry: 0, flinchT: 0, swingT: 0, throwT: 0, prevHit: 0, prevSwing: 0, lookYaw: 0, lookPitch: 0, gest: null, deadT: e.alive ? 0 : 1, frozen: false, acc: 0 });
      c.inst.hipsOffset.set(0, 0, 0);
      for (const n of ['blink', 'aa', 'sorrow', 'angry', 'surprised']) c.inst.setExpression(n, 0); c.inst.flushExpressions();
      if (c.led) c.led.parent.children[2].visible = true;
      c.inst.root.position.set(e.x, engine.heightAt(e.x, e.y), e.y); c.inst.root.rotation.set(0, c.yaw, 0);
      sampleClip(clips.idle, c.idleT, P); c.inst.applyPose(P); c.inst.commit();
    }
  }
  reset(S);
  onProgress(1, '준비됐다');

  return {
    update, onEvent, headPos, handPos, reset, stage, tickStage, unstage,
    setQuality() { applyQuality(); },
    dispose() {
      for (const c of [...localBodies,hostBody]) c.inst.dispose(); engine.scene.remove(group);
      for (const d of disposables) d.dispose && d.dispose(); for (const v of fpMats.values()) v.dispose();
    },
    // 디버그 / 시험용
    _chars: chars, _models: models, _clips: clips,
  };
}
