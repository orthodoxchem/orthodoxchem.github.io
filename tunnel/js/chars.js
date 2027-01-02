// 학생 30명: VRM 모델 인스턴스, 애니메이션 상태, 표정, 안경, 휴대폰 손전등, 1인칭 몸. (chars 담당)
// 규격: SPEC.md §5.  createChars(engine, sim, { onProgress }) → { update, onEvent, headPos, handPos, setQuality, reset, dispose }
// 좌표: 월드 X = sim x, 월드 Z = sim y. 모델은 미터 단위 + (+Z 정면) → 루트 스케일 M, rotation.y = π/2 − dir.
import { THREE } from './lib.js';
import { railSignal } from './railSignal.js';
import { createTripwear } from './tripwear.js';
import { dressStudent } from './outfits.js';
import { createMotion } from './motion.js';
import { createAftermath } from './aftermath.js';
import { M, m, EYE, clamp, lerp, smooth } from './const.js';
import { loadModel, instantiate, prepareLook, setOutlines, shrinkModel } from './vrmrig.js';
import { loadClips, newPose, sampleClip, poseMix, addClip, postMul, mixTo, rotX, rotY, rotZ, aimBone, setWorldRot, BI, PARENT } from './charanim.js';

const ROOT = new URL('..', import.meta.url);           // 프로젝트 루트 (index.html 이 있는 곳)
const url = p => new URL(p, ROOT).href;
const TAU = Math.PI * 2;

// 공용 임시 객체 (프레임당 할당 없음)
const P = newPose(), SAD = newPose(), SNEAK = newPose();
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
const HQ_TORCH = handQuat(new THREE.Quaternion(), true, 0, -.09, 1, .72, -.69, -.06);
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
  const motion=createMotion(P,jointPos,ikArm,handQuat,curl);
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
  const geoBar = new THREE.BoxGeometry(1, 1, 1);
  const geoPhone = new THREE.BoxGeometry(0.066, 0.008, 0.138), geoLed = new THREE.CircleGeometry(0.006, 10).rotateX(-Math.PI / 2);
  const disposables = [glowTex, matFrame, matPhone, matLed, matGlow, geoBar, geoPhone, geoLed];
  const dressTravel=createTripwear(models,o=>disposables.push(o));

  /** 본에 붙는, 정규화 축(루트와 나란한 축)으로 정렬된 그룹 */
  function attach(inst, bone) {
    const k = BI[bone], node = inst.bones[k]; if (!node) return null;
    const g = new THREE.Group(); g.quaternion.fromArray(inst.model.B, k * 4).invert(); node.add(g); g.matrixAutoUpdate = false; g.updateMatrix(); return g;
  }
  const still = o => { o.matrixAutoUpdate = false; o.updateMatrix(); return o; };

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
    dressTravel(inst,i%N);
    const boy = md.def.gender === 'm';
    // 키 보정: 모델 원래 키를 17세 범위(남 1.66~1.80, 여 1.52~1.68 m)로 맞춘 뒤 명단의 scale 을 곱한다. 나는 눈높이가 카메라(EYE)와 같게.
    const norm = clamp(md.height, boy ? 1.66 : 1.52, boy ? 1.80 : 1.68) / md.height;
    const mscale = me ? EYE / md.eyeHeight : norm * (r.scale || 1);          // 모델 미터 → 실제 미터
    const c = {
      id: i, me, inst, model: md, mscale, scale: M * mscale, hipsWorld: md.hipsHeight * M * mscale,
      seed: (i * 0.618034) % 1, yaw: Math.PI / 2 - e.dir, sp: 0, phase: (i * 0.37) % 1, idleT: i * 1.7, idleRate: 0.85 + ((i * 7) % 10) * 0.03, lastWalk: e.walk,
      hasLight: !me && (!!r.role || (i * 13) % 10 < 7), fallSide: i % 2 ? 1 : -1,
      wHold: 0, wSit: 0, wCold: 0, wGrip: 0, wCover: 0, wGasp: 0, wHover: 0, wLow: 0, wTalk: 0, wAngry: 0, flinchT: 0, swingT: 0, throwT: 0, prevHit: 0, prevSwing: 0,
      crawl:0,stroke:0,sprint:0,wCrouch:0,listen:0,addressing:false,player:false,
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
      dressStudent(c,i%N,attach,disposables);
      if (c.hasLight) addPhone(c);
    }
    group.add(inst.root); chars.push(c);
  }
  // 밝은 옷이 손전등에 하얗게 타지 않게 밝은 쪽을 눌러 준다
  const softSeen = new WeakSet();
  function softClip(mt) {
    if (!mt || softSeen.has(mt)) return;
    softSeen.add(mt);
    const prev=mt.onBeforeCompile,key=mt.customProgramCacheKey?.bind(mt);
    const fabric=/CLOTH|HAIR/i.test(mt.name);
    mt.onBeforeCompile=(sh,r)=>{
      prev?.call(mt,sh,r);
      // 이 모델들의 로컬 y=0이 발바닥이다. 포복할 때 옷자락·소매·머리끝이 바닥에서 부드럽게 눌린다.
      if(fabric)sh.vertexShader=sh.vertexShader.replace('#include <skinning_vertex>',
        '#include <skinning_vertex>\nif(transformed.y<.005) transformed.y=.001+.004*exp((transformed.y-.005)*250.0);');
      sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',
        'gl_FragColor.rgb = gl_FragColor.rgb / (1.0 + 0.85 * max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)));\n#include <tonemapping_fragment>');
    };
    mt.customProgramCacheKey=()=> (key?.()||'')+(fabric?'|soft-floor':'|soft');
    mt.needsUpdate=true;
  }
  for (const c of chars) if (!c.me) for (const mesh of c.inst.meshes) for (const mt of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) softClip(mt);
  const hostBody=chars.pop(), localBodies=chars.slice();
  const firstBody=localBodies[0];
  let playerBody=hostBody;
  // 두 시점이 같은 몸통과 렌즈 소재를 쓴다. 실제 조명은 카메라에 달린 하나뿐이다.
  if(firstBody.torch){
    hostBody.torch=firstBody.torch.clone();hostBody.torch.visible=false;
    attach(hostBody.inst,'rightHand')?.add(hostBody.torch);
  }
  // 한겨울에게 돌려주는 안경. 왼쪽 다리가 꺾여 있고 콧등의 은색 테가 빛을 받는다.
  function borrowedGlasses(c){
    const g=attach(c.inst,'leftHand');if(!g)return null;
    const frame=new THREE.Group();frame.position.set(.074,-.047,0);
    frame.rotation.set(0,Math.PI/2,-.51,'ZXY');g.add(still(frame));
    const rim=new THREE.TorusGeometry(.027,.0026,7,32);
    const disc=new THREE.CircleGeometry(.026,28);
    const lens=new THREE.MeshBasicMaterial({color:0x97c4dc,transparent:true,opacity:.24,side:THREE.DoubleSide,depthWrite:false});
    const silver=new THREE.MeshStandardMaterial({color:0xb9c8d1,roughness:.24,metalness:.33});
    const edge=new THREE.MeshStandardMaterial({color:0x253347,roughness:.35});
    disposables.push(rim,disc,lens,silver,edge);
    function piece(geo,mt,x,y,z,sx,sy,sz,rx=0,ry=0){
      const part=new THREE.Mesh(geo,mt);
      part.position.set(x,y,z);part.rotation.set(rx,ry,0);part.scale.set(sx,sy,sz);frame.add(still(part));
    }
    for(const s of [-1,1]){
      piece(rim,edge,s*.035,0,0,1,.87,1);
      piece(disc,lens,s*.035,0,0,1,.87,1);
      piece(geoBar,silver,s*.063,.004,0,.009,.006,.005);
      piece(geoBar,edge,s*.062,.005,-.038,.004,.004,.077,.02,s>0?.04:-.08);
      piece(geoBar,edge,s*.061,.007,-.096,.0045,.005,.044,s<0?-.46:.16,s>0?.12:-.27);
    }
    piece(geoBar,silver,0,.005,0,.016,.004,.004);
    g.visible=false;return g;
  }
  const returnedGlasses=localBodies[1]&&borrowedGlasses(localBodies[1]);
  const aftermath=createAftermath([...localBodies,hostBody],attach);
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
    const sp = e.counterSpeed??Math.hypot(e.vx, e.vy);
    c.sp += (sp - c.sp) * (1 - Math.exp(-dt * (sp<c.sp?12:7)));
    let wMove = smooth(0.075, 1.82, c.sp);
    if (e.root > 0) wMove = 0; wMove *= 1 - c.wHover;
    let dW = e.walk - c.lastWalk; c.lastWalk = e.walk; if (!(dW > 0) || dW > 2) dW = 0;
    const back = (e.vx * Math.cos(e.dir) + e.vy * Math.sin(e.dir)) < -0.35 * sp ? -1 : 1;
    motion.state(c,e,dt,dW,back);
    // 통로에서는 발걸음의 실제 이동량으로 보폭을 정한다. 매점에서의 옆걸음이 남지 않게 한다.
    if(c.doorStep){
      c.walkZ=c.duckForward=1;
      c.walkX=c.duckSide=0;
      wMove=Math.max(wMove,smooth(.06,1.32,sp));
    }
    const wRun=(c.player||S.multiplayer)?c.sprint:smooth(2.52,3.69,c.sp);
    const span=(c.model.boneLen[BI.leftUpperLeg]+c.model.boneLen[BI.leftLowerLeg])*c.mscale;
    c.stride=clamp(span,.72,.855)*lerp(1.84,2.48,wRun);
    c.phase += dW/(c.stride*M); c.phase -= Math.floor(c.phase);
    c.idleT += dt * c.idleRate;
    sampleClip(clips.idle, c.idleT, P);
    c.wMove = wMove; c.wRun = wRun;
    if(wMove<=.001){
      // 다시 출발할 때 양발이 모인 지점부터 디뎌 첫 프레임에 다리가 벌어지지 않는다.
      c.phase=(c.phase<.5?.219:.719)+.028*(c.seed-.5);
      c.walkZ=c.walkX=undefined;
    }
    motion.gait(c,dt);
  }
  const ease = (c, k, target, rate, dt) => { c[k] += (target - c[k]) * (1 - Math.exp(-dt * rate)); };

  function pickLook(c, e, ctx) {
    // 가까운 사람(또는 나)을 본다. 0.6초마다 다시 고른다.
    const ents = S.ents, me = ents[0]; let best = -1, bd = 36;
    const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
    for (let j=0;j<ents.length;j++) {
      const o=ents[j];if(j===c.id||!o.alive)continue;
      const dx=o.x-e.x,dz=o.y-e.y;
      if(dx*fx+dz*fz<=0)continue;
      const d=(dx*dx+dz*dz)*(o===me?.5:1);
      if(d<bd){bd=d;best=j;}
    }
    c.lookId = e.lookId >= 0 ? e.lookId : best;
  }

  // 현장에서 쉬는 자세. 객차 좌석용 board()와 별개로 양쪽 신발 밑창을 바닥에 고정한다.
  const footL=new Float32Array(3),footR=new Float32Array(3);
  function squat(c){
    const q=P.q,md=c.model,w=c.wSit,cr=c.wCrouch;
    setWorldRot(q,BI.hips,0,0,0,1,w);
    P.hips[0]*=1-w;
    for(const leg of [sLegL,sLegR]){
      const side=leg===sLegL?1:-1,[u,l,f]=leg;
      const thigh=md.boneLen[u],shin=md.boneLen[l],sole=md.restPos[f*3+1];
      // 개별 다리 길이와 발목 높이로 무릎의 높이 및 위치를 구한다.
      const dx=(.047+.018*c.seed)*side/c.mscale;
      const back=shin*(.52+.045*cr+.021*side*(c.seed-.5));
      const down=Math.sqrt(Math.max(.001,shin*shin-back*back));
      const hip=(.297+.072*cr+.016*c.seed)/c.mscale;
      const rise=sole+down-hip;
      const reach=Math.sqrt(Math.max(.001,thigh*thigh-rise*rise-dx*dx));
      aimBone(q,u,md.restDir.subarray(u*3),dx,rise,reach,w);
      aimBone(q,l,md.restDir.subarray(l*3),0,-down,-back,w);
      const angle=side*(.075+.035*c.seed);
      setWorldRot(q,f,0,Math.sin(angle),0,Math.cos(angle),smooth(0,.35,w));
    }
    // 중간 프레임도 발목 위치를 다시 계산해 발이 먼저 지면 아래로 내려가지 않도록 한다.
    jointPos(P,md,BI.leftFoot,footL);jointPos(P,md,BI.rightFoot,footR);
    const dy=Math.max(md.restPos[BI.leftFoot*3+1]-footL[1],md.restPos[BI.rightFoot*3+1]-footR[1]);
    P.hips[1]+=dy*smooth(0,.22,w)/md.hipsHeight;
    P.hips[2]-=(footL[2]+footR[2])*.5*smooth(0,.5,w)/md.hipsHeight;
    rotX(q,BI.spine,(.21+.13*cr)*w);rotX(q,BI.chest,(.13+.12*cr)*w);
    rotX(q,BI.neck,(-.20+.02*cr)*w);rotX(q,BI.head,-.12*w);
    for(const s of ['left','right']){
      const sg=s==='left'?1:-1,U=BI[s+'UpperArm'],L=BI[s+'LowerArm'];
      aimBone(q,U,md.restDir.subarray(U*3),sg*.18,-.82,.62,w);
      aimBone(q,L,md.restDir.subarray(L*3),-sg*.55,-.13,.85,w);
      curl(q,s,.25*w,.20*w,.12*w,.18*w);
    }
  }

  // 충격 후 처음 눈을 뜨는 동안만 재생한다. 이동·대화·조사와 겹칠 때는 해당 동작에 양보한다.
  const careHand=new THREE.Quaternion();
  function wakingPose(c,t){
    const q=P.q,md=c.model,k=1/c.mscale;
    const pulse=t+c.seed*11,nod=Math.sin(pulse*2.7),shake=Math.sin(pulse*13.6);
    const w=c.recover*(1-c.offer)*(1-c.wMove)*(1-c.wTalk);
    function touch(side,x,y,z,fx,fy,fz,nx,ny,nz,bend,weight){
      const right=side==='right',sg=right?-1:1;
      ikArm(P,md,side,x,y,z,sg*.79,-.96,-.45,weight);
      handQuat(careHand,right,fx,fy,fz,nx,ny,nz);
      setWorldRot(q,BI[side+'Hand'],careHand.x,careHand.y,careHand.z,careHand.w,weight);
      curl(q,side,bend*weight,bend*.86*weight,bend*.42*weight,bend*.73*weight);
    }
    if(w>.005){
      const kind=c.id%6;
      const wince=smooth(.75,1,Math.sin(pulse*1.57));
      rotX(q,BI.spine,(.13+.039*nod+.05*wince)*w);
      rotX(q,BI.chest,(.047+.02*nod)*w);
      rotX(q,BI.neck,(.12+.062*nod)*w);
      rotZ(q,BI.head,(.038+.061*wince)*(kind%2?1:-1)*w);
      const shoulder=jointPos(P,md,BI.leftUpperArm,footL);
      const y=shoulder[1],z=shoulder[2];
      if(kind===0||kind===1){
        // 6번은 아픈 팔꿈치를 받치고, 1번은 다친 손목을 가슴 쪽으로 끌어당긴다.
        const hold=kind===0?.26:.17;
        touch('right',.033*k,y-hold*k,z+.178*k,1,.44,.1,0,0,-1,.34,w);
        touch('left',-.085*k,y-(hold+.054)*k,z+.212*k,-1,.29,-.2,0,.46,-1,.48,w);
      }else if(kind===2){
        // 어깨에서 소매로 떨어진 가루를 두 번 쓸어낸다.
        const brush=smooth(.03,.57,(pulse*.94)%1)*(1-smooth(.62,.96,(pulse*.94)%1));
        touch('right',-.209*k,y-.377*k,z+.192*k,-.06,-.87,.35,1,0,0,.16,w);
        touch('left',-(.071+.065*brush)*k,y-(.046+.155*brush)*k,z+(.111+.063*brush)*k,-.91,-.41,.03,0,.08,-1,.13,w);
      }else if(kind===3){
        // 뒤쪽에서 나는 소리에 반응해 한쪽 발에 체중을 싣는다. 실제 충돌 좌표는 유지한다.
        const back=wince*w;
        rotX(q,BI.chest,-.26*back);rotY(q,BI.neck,.41*back);
        rotZ(q,BI.spine,.09*back);
        if(c.wSit<.2){
          P.hips[2]-=.071*k*back/md.hipsHeight;
          rotX(q,BI.rightUpperLeg,.13*back);rotX(q,BI.rightLowerLeg,.19*back);
          rotX(q,BI.rightFoot,-.25*back);
        }
        touch('left',.18*k,y-(.26-.27*wince)*k,z+.24*k,.04,.91,.3,0,-.2,1,.19,w);
      }else{
        const side=kind===4?'left':'right',sg=side==='left'?1:-1;
        const head=jointPos(P,md,BI.head,footR);
        // 관자놀이를 누르거나 이마를 짚고 숨을 고른다.
        const forehead=kind===4;
        touch(side,head[0]+sg*(forehead?.071:.118)*k,head[1]+(.062+.007*shake)*k,
          head[2]+(forehead?.12:.036)*k,-sg*.41,.89,-.09,-sg*.86,-.24,forehead?-.93:-.33,.23,w);
      }
    }
    if(c.offer>.001){
      const shoulder=jointPos(P,md,BI.leftUpperArm,footL);
      // 상대가 안경을 집어 갈 때까지 손바닥을 위로 내민다. 말하는 손 동작보다 우선한다.
      touch('left',.087*k,shoulder[1]+(.068+.008*nod)*k,shoulder[2]+.391*k,
        -.144,.12,1,0,1,-.12,.109,c.offer);
    }
  }
  // 치료 중인 팔과 무릎 위 담요. 원래 자세의 관절 위치를 읽어 앉고 일어서는 동안에도 따라간다.
  function firstAidPose(c,e,dt,t,ctx){
    const q=P.q,md=c.model,k=1/c.mscale;
    const free=!e.foe&&!e.gestureT&&c.swingT<=0&&c.throwT<=0&&!c.crawl&&!c.wHover;
    function grip(side,x,y,z,fx,fy,fz,nx,ny,nz,w){
      const right=side==='right';
      const thermal=c.id===11;
      ikArm(P,md,side,x,y,z,right?-.94:.94,thermal?-.21:-.94,thermal?-.32:-.42,w);
      handQuat(careHand,right,fx,fy,fz,nx,ny,nz);
      setWorldRot(q,BI[side+'Hand'],careHand.x,careHand.y,careHand.z,careHand.w,w);
      // 웅크린 기본 자세에서 접힌 손가락을 먼저 펴야 천 안쪽으로 손끝이 파고들지 않는다.
      for(const finger of FING[side])for(const index of finger)mixTo(q,index,0,0,0,1,w);
      curl(q,side,.085*w,.09*w,.064*w,.13*w);
    }
    if(c.id===11){
      const w=ctx.warmYuchan&&free?smooth(.62,.95,c.wSit)*(1-c.wMove):0;
      if(w<.001)return;
      rotX(q,BI.neck,.072*w);
      // 두 팔꿈치는 무릎 바깥으로, 손바닥은 덮개의 구부러진 윗단을 향한다.
      for(const side of ['left','right']){
        const sign=side==='left'?1:-1;
        const y=.652+.002*Math.sin(t*2.2+sign);
        grip(side,sign*.121,y,.190+.013*sign,-sign*.64,-.78,.69,0,-1,-.21,w);
      }
      return;
    }
    const stage=ctx.aidStage||0;
    if(stage!==2)c.padTime=null;
    else c.padTime??=t;
    const protect=stage>0&&free&&e.pose!=='cold';
    const tending=protect&&!ctx.firstAid&&e.pose!=='hold';
    const guard=(e.grip==='sleeve'||ctx.story?.scene==='door'||e.doorGaze?.track)&&c.id===13;
    ease(c,'forearm',protect?(tending||guard?1:.65):0,12,dt);
    ease(c,'support',tending?1:0,13,dt);
    ease(c,'press',stage>=3?1:0,8,dt);
    const w=c.forearm;
    if(w<.002)return;
    const breath=Math.sin(t*2.53),still=1-c.wMove;
    const recoil=stage===2?Math.sin(Math.PI*clamp((t-c.padTime)/.75,0,1)):0;
    rotX(q,BI.neck,(.107+.012*breath+.111*recoil)*still*w);
    const shoulder=jointPos(P,md,BI.leftUpperArm,footL);
    const y=shoulder[1]-(.156-.044*c.wSit+.004*breath)*k;
    const z=shoulder[2]+(.282-.034*c.wSit)*k;
    grip('left',-.049*k,y,z,-.93,.21,.36,0,-.74,-.48,w);
    if(c.support>.002){
      // 2단계에선 밑에서 받치고, 넘겨받을 땐 소매를 뚫지 않도록 바깥 둘레를 돌아 덮는다.
      const elbow=jointPos(P,md,BI.leftLowerArm,footL);
      const wrist=jointPos(P,md,BI.leftHand,footR);
      const a=c.press*Math.PI*.51,up=Math.sin(a),down=Math.cos(a);
      const x=lerp(elbow[0],wrist[0],.617)-(.058-.041*up)*k;
      const yy=lerp(elbow[1],wrist[1],.617)-(.081*down+.014)*k;
      const zz=lerp(elbow[2],wrist[2],.617)+(.086*up+.01)*k;
      grip('right',x,yy,zz,1,.087*down,-.044-.70*up,-.48*up,down,-up,c.support);
    }
  }
  // 의자의 좌판, 양쪽 발판과 손잡이는 월드 단위다. 학생별 뼈 길이에 맞춰 푼다.
  const chairHand=new THREE.Quaternion();
  function chairPose(c,pushing,w){
    const md=c.model,k=1/c.scale,q=P.q;
    if(!pushing){
      setWorldRot(q,BI.hips,0,0,0,1,w);
      const hip=.753*k;
      P.hips[0]*=1-w; P.hips[1]=lerp(P.hips[1],hip/md.hipsHeight,w);
      P.hips[2]=lerp(P.hips[2],-.062*k/md.hipsHeight,w);
      for(const [u,l,f] of [sLegL,sLegR]){
        const sign=u===BI.leftUpperLeg?1:-1;
        const footY=.17*k+md.restPos[f*3+1],dx=.032*k*sign;
        const socket=jointPos(P,md,u,footL);
        const dy=footY-socket[1],dz=.484*k-socket[2],dist=Math.hypot(dy,dz);
        const a2=md.boneLen[u]**2-dx*dx,b=md.boneLen[l];
        const along=(a2-b*b+dist*dist)/(2*dist),out=Math.sqrt(Math.max(0,a2-along*along));
        const y=(dy*along+dz*out)/dist,z=(dz*along-dy*out)/dist;
        aimBone(q,u,md.restDir.subarray(u*3),dx,y,z,w);
        aimBone(q,l,md.restDir.subarray(l*3),0,dy-y,dz-z,w);
        setWorldRot(q,f,0,0,0,1,w);
      }
    } else rotX(q,BI.spine,.16*w);
    for(const side of ['left','right']){
      const right=side==='right',sg=right?-1:1;
      ikArm(P,md,side,sg*.32*k,(pushing?1.295:.965)*k,(pushing?.314:.108)*k,sg*.55,-1,-.7,w);
      handQuat(chairHand,right,0,-.24,1,0,-1,-.24);
      setWorldRot(q,BI[side+'Hand'],chairHand.x,chairHand.y,chairHand.z,chairHand.w,w);
      curl(q,side,.64*w,.72*w,.58*w,.38*w);
    }
  }
  // 5호차 문 앞. 손잡이 좌표는 타일 단위이므로 각자의 VRM 크기에 맞춰 변환한다.
  function braceProp(c,e,time){
    const md=c.model,q=P.q,k=1/c.scale;
    const cart=e.grip==='cart',back=e.grip==='frost'?(e.frostBack||0):0;
    if(c.phone)c.phone.visible=false;
    if(cart){
      // 무릎을 조금 굽혀 손잡이에 체중을 싣고 양발은 바닥에 둔다.
      // 마지막 답 뒤에는 카트에 실은 체중을 두 발로 옮겨 일어난다.
      const rising=e.reply?.rise!=null,w=rising?1-e.reply.rise:1;
      const drop=(rising ? .412*w : .181+.231*c.wCrouch)*k;
      const stance=rising?smooth(0,.24,w):1;
      setWorldRot(q,BI.hips,0,0,0,1,w);
      P.hips[0]*=1-w;P.hips[1]=lerp(P.hips[1],1,w)-drop/md.hipsHeight;
      P.hips[2]=lerp(P.hips[2],-.07*k,w);
      for(const leg of [sLegL,sLegR]){
        const sg=leg===sLegL?1:-1,[u,l,f]=leg,dx=sg*.053*k*w,dz=(.07+.128*sg)*k*w;
        const step=rising?Math.sin(Math.PI*clamp((e.reply.rise-(sg<0 ? .12 : .56))/.44,0,1)):0;
        const A=md.boneLen[u],B=md.boneLen[l],dy=md.restPos[f*3+1]-md.restPos[u*3+1]+drop+.075*k*step;
        const d=Math.hypot(dy,dz),along=(A*A-dx*dx-B*B+d*d)/(2*d);
        const bend=Math.sqrt(Math.max(0,A*A-dx*dx-along*along));
        const y=(dy*along+dz*bend)/d,z=(dz*along-dy*bend)/d;
        aimBone(q,u,md.restDir.subarray(3*u),dx,y,z,stance);
        aimBone(q,l,md.restDir.subarray(3*l),0,dy-y,dz-z,stance);
        setWorldRot(q,f,0,.048*sg,0,.99885,stance);
      }
      rotX(q,BI.spine,.18*w);rotX(q,BI.chest,.083*w);rotX(q,BI.head,-.107*w);
      // 신호를 마친 손은 손잡이를 다시 잡지 않고 옆으로 내려간다.
      if(rising){
        jointPos(P,md,BI.leftFoot,footL);jointPos(P,md,BI.rightFoot,footR);
        const dy=Math.max(md.restPos[BI.leftFoot*3+1]-footL[1],md.restPos[BI.rightFoot*3+1]-footR[1]);
        P.hips[1]+=dy/md.hipsHeight;
        return;
      }
    }else{
      rotX(q,BI.spine,.077-.106*back);rotX(q,BI.head,-.067+.17*back);
    }
    for(const side of ['left','right']){
      const right=side==='right',sg=right?-1:1;
      for(const finger of FING[side])for(const j of finger)mixTo(q,j,0,0,0,1,1);
      if(cart){
        // 손목보다 약간 앞·아래에 손잡이가 오도록 손가락을 감싼다.
        ikArm(P,md,side,sg*.28*k,(1.163+.15*(e.gripLift||0))*k,.328*k,sg*.62,-1,-.67,1);
        handQuat(careHand,right,0,-.21,1,0,-1,-.21);
        curl(q,side,.85,1.04,.64,.49);
      }else if(!right){
        const tremor=.009*Math.sin(time*17);
        ikArm(P,md,side,(.142-.046*back)*k,(1.842+tremor-.363*back)*k,(.517-.234*back)*k,.74,-1,-.55,1);
        handQuat(careHand,false,.08,.94,.36,-.09,-.13,1);
        for(let i=0;i<4;i++)rotY(q,FING.left[i][0],(i-1.5)*.086);
        if(back>0)curl(q,side,.56*back,.74*back,.42*back,.36*back);
      }else{
        ikArm(P,md,side,-.19*k,1.43*k,.345*k,-.88,-1,-.3,1);
        handQuat(careHand,true,.54,.74,.47,.16,.04,-.95);
        curl(q,side,.34,.42,.28,.32);
      }
      setWorldRot(q,BI[side+'Hand'],careHand.x,careHand.y,careHand.z,careHand.w,1);
    }
  }
  function animateNpc(c, e, dt, time, prep,ctx={}) {
    const q = P.q, md = c.model;
    baseGait(c, e, dt);
    // 상태 가중치
    const floating = S.floating ? S.floating(e) : (e.stone === 'float' && e.act > 0);
    ease(c, 'wHover', floating ? 1 : 0, 6, dt); ease(c, 'wCover', e.blind > 0 ? 1 : 0, 10, dt); ease(c, 'wGasp', e.gasp ? 1 : 0, 3, dt);
    ease(c, 'wLow', e.hp < 40 ? (1 - e.hp / 40) * 0.75 : 0, 3, dt); ease(c, 'wTalk', e.sayT > 0 || e.talk > 0 ? 1 : 0, 6, dt);
    const ps = e.down ? 'sit' : e.pose||e.stance; ease(c, 'wSit', ps === 'sit' || ps === 'crouch' || ps==='squat' ? 1 : 0, 10, dt); ease(c, 'wCold', ps === 'cold' ? 1 : 0, 6, dt); ease(c, 'wGrip', ps === 'hold' ? 1 : 0, 6, dt);
    ease(c,'wCrouch',ps==='crouch'||ps==='squat'?1:0,7,dt);
    const aid=ctx?.glassesOffer&&c===localBodies[1]&&!c.player;
    const shaken=ctx?.waking&&!c.player&&!e.foe&&!(e.gestureT>0||e.swing>0||c.throwT>0||c.crawl>0)&&ps!=='hold'&&ps!=='cold';
    ease(c,'offer',aid?1:0,12,dt);
    ease(c,'recover',shaken?1:0,8,dt);
    if(returnedGlasses&&c===localBodies[1])returnedGlasses.visible=!!aid&&c.offer>.21;
    if (e.hitT > c.prevHit + 0.01) c.flinchT = 0.36; c.prevHit = e.hitT;
    if (e.swing > c.prevSwing + 0.01 && c.swingT <= 0) c.swingT = 0.4; c.prevSwing = e.swing;
    if (c.flinchT > 0) c.flinchT -= dt; if (c.swingT > 0) { c.swingT -= dt; c.wAngry = 1; } if (c.throwT > 0) c.throwT -= dt;
    c.wAngry = Math.max(0, c.wAngry - dt * 0.7);
    const swingK = c.swingT > 0 ? 1 - c.swingT / 0.4 : -1, throwK = c.throwT > 0 ? 1 - c.throwT / 0.5 : -1;
    const bracing=e.grip==='cart'||e.grip==='frost'||e.grip==='rail';
    if(bracing||e.emptyHands||e.onShoulder)c.wHold=0;
    else ease(c, 'wHold', c.hasLight && c.recover<.15 && c.offer<.1 && c.wSit < .3 && c.crawl<.1 && !(e.jumpH>.02) && c.sprint<.4 && c.wCold < .3 && c.wGrip < .3 && !(c.id === 1 && e.talk > 0) ? 1 : 0, 6, dt);
    const lamp=c===hostBody&&ctx?.aftermath&&ctx.story?.four&&ctx.story.bag?.some(v=>v.id==='teacherTorch');
    if(c.phone)c.phone.visible=!lamp&&c.wHold>.5&&c.crawl<.35;
    if(c.torch)c.torch.visible=!!lamp&&c.wHold>.5&&c.crawl<.35;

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
    if(c.switchLow)c.wSit=1;
    if(c.wSit>.01&&e.grip!=='cart')squat(c);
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
      const held=lamp?HQ_TORCH:HQ_PHONE;
      setWorldRot(q, BI.rightHand, held.x, held.y, held.z, held.w, w);
      if(lamp)curl(q,'right',1.05*w,1.15*w,.6*w,.9*w);
      else curl(q,'right',.5*w,.75*w,.4*w,.25*w);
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
    const look=c.player?-1:c.addressing?0:c.lookId;
    if (look >= 0 && c.wCover < 0.3) {
      const o = S.ents[look], dx = o.x - e.x, dz = o.y - e.y, ry = c.yaw, lx = dx * Math.cos(ry) - dz * Math.sin(ry), lz = dx * Math.sin(ry) + dz * Math.cos(ry);
      const a = Math.atan2(lx, lz);
      if (Math.abs(a)<1.75) {
        ty=clamp(a,-1.05,1.05);
        if(look===0&&c.wSit>.01&&Number.isFinite(c.eye)){
          const head=jointPos(P,md,BI.head,footL)[1]+md.eyeHeight-md.headY;
          tp=clamp(Math.atan2(head*c.scale-c.eye,Math.hypot(dx,dz)),-.44,.26)*c.wSit;
        }
      }
    }
    if (prep || c.wMove < 0.1) ty += Math.sin(time * 0.6 + c.seed * 40) * (prep ? 0.35 : c.addressing?.027:.12);
    if(e.doorGaze==='wheel'){ty=0;tp=.54;}
    if(e.doorGaze==='friend'){ty=Math.atan2(S.ents[13].y-e.y,e.x-S.ents[13].x);tp=-.15;}
    if(e.doorGaze?.track){
      // 눈높이에서 병을 따라간다. 도윤이 손잡이를 움켜쥔 채 몸을 이미 숙인 만큼 뺀다.
      const g=e.doorGaze,dx=g.x-e.x,dz=g.z-e.y,cs=Math.cos(c.yaw),sn=Math.sin(c.yaw);
      const eye=md.eyeHeight*c.scale+engine.heightAt(e.x,e.y)-(e.grip==='cart'?.412:.62*c.wCrouch);
      ty=clamp(Math.atan2(dx*cs-dz*sn,dx*sn+dz*cs),-.94,.94);
      tp=clamp(Math.atan2(eye-g.y,Math.hypot(dx,dz))-.139+(g.startle||0),-.33,.55);
    }
    if(c.player)tp=clamp(-c.pitch,-.47,.54);
    ease(c, 'lookYaw', ty, 4, dt); ease(c, 'lookPitch', tp + c.wLow * 0.2, 4, dt);
    rotY(q, BI.neck, c.lookYaw * 0.4); rotY(q, BI.head, c.lookYaw * 0.55); rotX(q, BI.head, c.lookPitch);
    motion.body(c,e);
    motion.signal(c,e,false);
    if(c.recover>.005||c.offer>.001)wakingPose(c,time);
    if(ctx.aftermath&&(c.id===13||c.id===11))firstAidPose(c,e,dt,time,ctx);
    // 민서가 겨울에게 가방을 건네고 카트에 끈을 걸 때는 다친 왼팔 자세를 유지한다.
    if(ctx.aftermath&&c.id===1&&e.counterHand?.kind==='aid'){
      signalPalm(c,e,'right',e.counterHand,c.yaw);
      if(c.phone)c.phone.visible=false;
    }else if(ctx.aftermath&&((c.id===13&&e.bagHand)||(c.id===1&&e.counterHand)||(c.id===22&&e.onShoulder))){
      let h=e.counterHand||e.bagHand;
      if(e.onShoulder){
        // 민서(13)의 포즈 갱신 뒤에 도윤(22)을 그린다. 걸을 때 위아래로 움직이는 실제 어깨를 따라간다.
        const leader=chars[13],p=S.ents[13],y0=engine.heightAt(e.x,e.y);
        if(!leader.hidden){
          leader.inst.bonePos(BI.rightUpperArm,hand);
          h={x:hand.x-.05*Math.cos(p.dir),y:hand.y-y0+.045,z:hand.z-.05*Math.sin(p.dir),weight:e.onShoulder};
        }else{
          h={x:p.x-.22*Math.sin(p.dir),y:1.66,z:p.y+.22*Math.cos(p.dir),weight:e.onShoulder};
        }
      }
      const w=h.weight,k=1/c.scale,dx=h.x-e.x,dz=h.z-e.y;
      const a=Math.sin(c.yaw),b=Math.cos(c.yaw);
      const y=h.y+.018-(e.grip==='sleeve'?.452:0);
      ikArm(P,md,'right',(dx*b-dz*a)*k,(y+.064)*k,(dx*a+dz*b-.071)*k,-.9,-.78,-.3,w);
      handQuat(careHand,true,.06,-.62,1,-.92,-.33,-.22);
      setWorldRot(q,BI.rightHand,careHand.x,careHand.y,careHand.z,careHand.w,w);
      for(const finger of FING.right)for(const i of finger)mixTo(q,i,0,0,0,1,w);
      if(e.onShoulder)curl(q,'right',.25*w,.34*w,.3*w,.22*w);
      else curl(q,'right',.81*w,.94*w,.58*w,.39*w);
      if(c.phone)c.phone.visible=false;
    }
    if(e.grip==='rail'){
      // 민서는 카페칸의 +X 방향을 본다. 다친 왼팔은 그대로 두고 오른손으로 옆 난간을 친다.
      const k=1/c.scale,beat=e.gesture==='reach'?Math.max(0,1-(.65-e.gestureT)/.24):0;
      const rebound=Math.sin(beat*Math.PI)*.135;
      ikArm(P,md,'right',-.465*k,(1.139+rebound)*k,.14*k,-.81,-1,-.51,1);
      handQuat(careHand,true,.02,-.31,1,0,-1,-.26);
      setWorldRot(q,BI.rightHand,careHand.x,careHand.y,careHand.z,careHand.w,1);
      curl(q,'right',.68,.92,.47,.4);
    }else if(bracing)braceProp(c,e,time);
    if(c.id===13&&e.shelfHand)signalPalm(c,e,'left',e.shelfHand,c.yaw);
    if(e.reply){
      signalPalm(c,e,'left',e.reply,c.yaw);
      signalPalm(c,e,'right',e.reply.release,c.yaw);
    }
    if(ps==='chair'||ps==='pushChair'){
      if(c.phone)c.phone.visible=false;
      chairPose(c,ps==='pushChair',ps==='chair'?(ctx.seatWeight??1):1);
    }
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
  // 손목이 아니라 손바닥의 접촉점으로 두 손을 맞춘다. 손을 뒤집어도 손목에서
  // 중지 뿌리까지의 오프셋이 각 VRM의 손 길이와 함께 돌아간다.
  function signalPalm(c,e,side,h,yaw){
    if(!h?.w)return;
    const right=side==='right',md=c.model,root=c.inst.root.position,k=1/c.scale;
    const a=Math.sin(yaw),b=Math.cos(yaw),x=h.x-root.x,z=h.z-root.z;
    const sn=Math.sin(h.roll||0),cs=Math.cos(h.roll||0),w=h.w;
    handQuat(HQ,right,b*h.fx-a*h.fz,h.fy,a*h.fx+b*h.fz,b*sn,-cs,a*sn);
    const id=BI[side+'Hand'],tip=BI[side+'MiddleProximal'],p=md.restPos;
    _v.fromArray(p,tip*3).sub(_v2.fromArray(p,id*3)).multiplyScalar(.8).applyQuaternion(HQ);
    ikArm(P,md,side,(b*x-a*z)*k-_v.x,(h.y+engine.heightAt(e.x,e.y)-root.y)*k-_v.y,
      (a*x+b*z)*k-_v.z,right?-.82:.82,-.86,-.32,w);
    setWorldRot(P.q,id,HQ.x,HQ.y,HQ.z,HQ.w,w);
    for(const f of FING[side])for(const joint of f)mixTo(P.q,joint,0,0,0,1,w);
    // 두드릴 때는 겨울의 엄지를 옆에 둔다. 손바닥을 펴며 답을 받을 때 천천히 연다.
    const open=h.kind==='signal'?(h.roll||0)/Math.PI:1;
    for(const b of ['ThumbMetacarpal','ThumbProximal','ThumbDistal'])mixTo(P.q,BI[side+b],0,0,0,1,w*open);
    const bend=(h.curl??.22)*w;
    curl(P.q,side,bend,bend*.9,bend*.58,.14*w);
  }
  function animateMe(c, e, dt, time, ctx) {
    const q = P.q, md = c.model, view = ctx.view;
    baseGait(c, e, dt);
    ease(c,'wSit',e.stance==='sit'?1:0,10,dt);
    if(c.switchLow)c.wSit=1;
    if(c.wSit>.01)squat(c);
    if (e.hitT > c.prevHit + 0.01) c.flinchT = 0.3; c.prevHit = e.hitT;
    if (e.swing > c.prevSwing + 0.01 && c.swingT <= 0) c.swingT = 0.32; c.prevSwing = e.swing;
    if (c.flinchT > 0) c.flinchT -= dt; if (c.swingT > 0) c.swingT -= dt; if (c.throwT > 0) c.throwT -= dt;
    const floating = S.floating ? S.floating(e) : false; ease(c, 'wHover', floating ? 1 : 0, 6, dt);
    if (c.wHover > 0.01) { const w = c.wHover; rotX(q, BI.leftUpperLeg, -0.14 * w); rotX(q, BI.leftLowerLeg, 0.3 * w); rotX(q, BI.rightLowerLeg, 0.2 * w); rotX(q, BI.leftFoot, 0.5 * w); rotX(q, BI.rightFoot, 0.5 * w); }
    // 카메라 틀 (루트 기준, 모델 미터). 루트는 카메라보다 backM 만큼 뒤에 있다.
    const p = clamp(view.pitch, -1.2, 1.2), sp = Math.sin(p), cp = Math.cos(p), k = 1 / c.mscale;
    motion.body(c,e);
    const low=Math.max(c.wSit,c.crawl);
    const cy=low>.01?jointPos(P,md,BI.head,footL)[1]+md.eyeHeight-md.headY:md.eyeHeight,cz=c.backM;
    c.inst.root.position.y=lerp(view.eyeY-cy*c.scale,engine.heightAt(e.x,e.y),e.stance==='sit'&&!c.crawl?smooth(.18,.82,c.wSit):0);
    c.inst.hipsOffset.set(0,0,0);
    if(c.torch)c.torch.visible=c.crawl<.28&&!e.rearHold?.missing;
    if(c.crawl>.99){motion.signal(c,e,true,cy,cz,p);return;}
    const fy = sp, fz = cp, uy = cp, uz = -sp;                                 // 앞 f = (0, sin p, cos p), 위 u = (0, cos p, −sin p), 오른쪽 r = (−1, 0, 0)
    const wm = c.wMove, bobU = Math.sin(c.phase * TAU * 2) * 0.007 * wm + Math.sin(time * 1.6) * 0.0025, bobR = Math.sin(c.phase * TAU) * 0.009 * wm;
    const sk = c.swingT > 0 ? 1 - c.swingT / 0.32 : -1, punch = sk >= 0 ? smooth(0, 0.35, sk) * (1 - smooth(0.45, 1, sk)) : 0;
    const hurt = c.flinchT > 0 ? Math.sin(clamp(c.flinchT / 0.3, 0, 1) * Math.PI) : 0;
    let R_ = (0.175 - 0.09 * punch + bobR + 0.02 * hurt) * k, U_ = (-0.185 + 0.07 * punch + bobU - 0.05 * hurt) * k, F_ = (0.36 + 0.27 * punch - 0.07 * hurt) * k;
    const swing=Math.sin(c.phase*TAU),run=c.sprint*wm;
    R_+=k*(run*.037*swing+.024*smooth(0,.3,e.jumpH||0));
    U_+=k*(run*(.051*swing-.039)-.047*(e.jumpV||0)/2.9-.067*Math.sin(Math.PI*(e.landT||0)/.22));
    F_+=k*run*(.058*swing-.038);
    if(e.rearHold?.missing){U_=-.48*k;F_=.16*k;}
    if(e.doorHelp?.kind==='aid'){
      const low=e.doorHelp.lower??1;
      U_=lerp(U_,-.48*k,low);F_=lerp(F_,.16*k,low);
      if(c.torch&&low>.95)c.torch.visible=false;
    }
    let tx = -R_, ty = cy + uy * U_ + fy * F_, tz = cz + uz * U_ + fz * F_;
    // 아래를 볼 때 손이 몸 안으로 들어가지 않게 앞으로 밀어낸다
    const minZ = cz + 0.2 * k; if (tz < minZ) tz = minZ;
    ikArm(P, md, 'right', tx, ty, tz, -0.55, -1, -0.25,1-c.crawl);
    // 손: 리모컨 쥐듯 손전등을 앞으로 (손가락 = 앞, 손바닥 = 안쪽 아래)
    handQuat(HQ, true, 0, fy, fz, 0.72, -0.69 * cp, 0.69 * sp);
    const grip=(1-c.crawl)*(e.rearHold?.missing?0:1);
    setWorldRot(q, BI.rightHand, HQ.x, HQ.y, HQ.z, HQ.w,grip);curl(q,'right',1.05*grip,1.15*grip,.6*grip,.9*grip);
    // 던지기 / 물건 쓰기: 왼손이 아래에서 올라와 앞으로 뻗는다
    if (c.throwT > 0) {
      const tk = 1 - c.throwT / 0.5, up = smooth(0, 0.3, tk) * (1 - smooth(0.6, 1, tk)), fw = smooth(0.2, 0.5, tk) * (1 - smooth(0.6, 1, tk));
      const r2 = (-0.2 + 0.1 * fw) * k, u2 = (-0.3 + 0.24 * up) * k, f2 = (0.26 + 0.3 * fw) * k; let lz = cz + uz * u2 + fz * f2; if (lz < minZ) lz = minZ;
      ikArm(P, md, 'left', -r2, cy + uy * u2 + fy * f2, lz, 0.55, -1, -0.25, clamp(up * 1.6, 0, 1));
    }
    motion.signal(c,e,true,cy,cz,p);
    if(e.rearHold?.hand)signalPalm(c,e,'right',e.rearHold.hand,Math.PI/2-view.yaw);
    if(e.doorHelp?.kind==='signal'||e.doorHelp?.kind==='aid'){
      signalPalm(c,e,'left',e.doorHelp,Math.PI/2-view.yaw);
    }else if(e.doorGrip){
      // 오른손은 손잡이, 왼손은 민서의 오른손을 향한다. 카메라가 돌아도 두 접점은 같은 자리에 남는다.
      const a=Math.sin(view.yaw),b=Math.cos(view.yaw),world=1/c.scale;
      const reach=(side,h,right)=>{
        if(!h||!h.w)return;
        const dx=h.x-e.x,dz=h.z-e.y,fx=b*dx+a*dz;
        const blend=h.w*clamp((fx+.14)*4,0,1);
        const tx=(a*dx-b*dz)*world,ty=cy+(h.y+.018+engine.heightAt(e.x,e.y)-view.eyeY)*world,tz=cz+fx*world;
        ikArm(P,md,side,tx,ty,tz,right?-.85:.85,-.9,-.35,blend);
        handQuat(HQ,right,0,-.22,1,right?.77:-.77,-.54,-.12);
        setWorldRot(q,BI[side+'Hand'],HQ.x,HQ.y,HQ.z,HQ.w,blend);
        curl(q,side,.65*blend,.78*blend,.62*blend,.44*blend);
      };
      reach('right',e.doorGrip,true);reach('left',e.doorHelp,false);
    }
  }

  // ── 매 프레임 ──
  let frame = 0, spotUsers = [];
  const hand = new THREE.Vector3();

  const reactions=[1,0,2,3,1,0,1,3,2,0,3,0,2,0,2,3,1,0,3,1,2,3,2,1,0,3,2,0,1,3];
  const strain=[.84,.56,.37,.71],brow=[.035,.07,.42,.12],startled=[.07,.36,.10,.025];
  function setFace(c, e, dt, time, ctx={}) {
    const inst = c.inst;
    if ((c.blinkT -= dt) <= 0) { c.blinkT = 2 + ((c.id * 37 + Math.floor(time * 3)) % 30) * 0.1; c.blink = 0.14; }
    let bl = 0; if (c.blink > 0) { c.blink -= dt; bl = Math.sin(clamp(c.blink / 0.14, 0, 1) * Math.PI); }
    if (c.wCover > 0.3) bl = Math.max(bl, c.wCover);
    if(ctx.aftermath){
      // 사고 전의 미소·수줍음 가중치가 남지 않게 한다. 대사에 붙은 웃음도 여기서는 긴장이 조금 풀릴 뿐이다.
      c.mj=c.ma=c.ms=c.mu=0;
      const speaking=ctx.four?ctx.speaker===c.id:e.talk>0||e.sayT>0, wake=ctx.waking;
      const treated=c.id===11?ctx.warmYuchan:c.id===13?ctx.aidStage>=3:ctx.firstAid;
      const id=c.id%30,type=reactions[id];
      const winded=e.gasp||c.wGasp>.2||e.hp<45;
      const alarm=e.mood==='fear'||e.mood==='surprised'||c.flinchT>0;
      const tense=e.mood==='angry'||e.foe||c.wAngry>.55;
      const pulse=Math.sin(time*(winded?4.7:2.55+c.seed)+c.seed*27);
      const flit=Math.pow(.5+.5*Math.sin(time*.96+id*4.2),9);
      // 울먹임, 충격, 이를 악문 얼굴, 눈을 뜨기 힘든 얼굴. 놀람과 눈감김은 겹치지 않는다.
      let sad=strain[type],frown=brow[type],shock=startled[type];
      if(tense){sad=.25;frown=.69;shock=.05;}
      else if(alarm){sad=.54;frown=.035;shock=.41;}
      else if(e.mood==='sorrow'||winded){sad=.83;frown=.055;shock=.09;}
      if(id===1&&wake){sad=.80;frown=.07;shock=ctx.glassesOffer?.16:.11;}
      if(id===13&&ctx.aidStage>0&&ctx.aidStage<3){
        sad=.74;frown=.16;shock=.03;bl=Math.max(bl,(speaking?.1:.28)+.17*pulse);
        if(ctx.aidStage===2&&c.padTime!=null){
          const since=time-c.padTime;
          bl=Math.max(bl,smooth(0,.095,since)*(1-smooth(.56,.92,since)));
        }
      }
      const exhausted=(type===3||winded)&&!speaking&&!alarm;
      const lower=exhausted?.18+.09*pulse+.20*flit:.022+.025*pulse;
      bl=clamp(Math.max(bl,lower),0,1);
      const intensity=treated&&!tense&&!alarm&&!winded?.77:1;
      const express=(1-.92*bl)*intensity;
      const breath=(winded?.057:.026)*pulse;
      const syllable=Math.abs(Math.sin(time*12.2+id*.78))*(.67+.31*Math.sin(time*4.7+c.seed*12));
      const voice=speaking?(wake?.22:.33)*syllable:0;
      inst.setExpression('joy',0);inst.setExpression('fun',0);
      inst.setExpression('aa',voice);
      inst.setExpression('blink',bl);
      inst.setExpression('sorrow',clamp(sad+breath,0,.91)*express);
      inst.setExpression('angry',frown*express);
      inst.setExpression('surprised',clamp(shock-breath+.095*flit,0,.46)*express);
      inst.flushExpressions();
      return;
    }
    const talk = e.sayT > 0 || e.talk > 0 ? clamp(0.25 + 0.5 * Math.abs(Math.sin(time * 13 + c.seed * 9)) * (0.6 + 0.4 * Math.sin(time * 5.3 + c.id)), 0, 0.8) : 0;
    const sorrow = clamp(c.wLow * 0.9 + c.wGasp * 0.7 + c.recover*(.29+.22*c.seed)*(1-c.wTalk), 0, 0.9), angry = c.wAngry > 0.05 ? Math.min(0.9, c.wAngry) * (1 - sorrow * 0.5) : 0, sur = c.flinchT > 0 ? 0.7 : 0;
    const md = e.mood; c.mj = (c.mj || 0) + ((md === 'joy' ? .75 : md === 'shy' ? .45 : 0) - (c.mj || 0)) * Math.min(1, dt * 7); c.ma = (c.ma || 0) + ((md === 'angry' ? .8 : 0) - (c.ma || 0)) * Math.min(1, dt * 7); c.ms = (c.ms || 0) + ((md === 'sorrow' ? .8 : md === 'fear' ? .6 : md === 'shy' ? .15 : 0) - (c.ms || 0)) * Math.min(1, dt * 7); c.mu = (c.mu || 0) + ((md === 'surprised' ? .8 : md === 'fear' ? .25 : 0) - (c.mu || 0)) * Math.min(1, dt * 9);
    if (e.talk > 0 || c.mj + c.ma + c.ms + c.mu > .02) { const k = talk > 0 ? .7 : 1; inst.setExpression('blink', c.mj > .5 || c.mu > .4 ? 0 : bl); inst.setExpression('aa', talk * .85); inst.setExpression('joy', c.mj * k); inst.setExpression('angry', Math.max(c.ma, angry) * k); inst.setExpression('sorrow', Math.max(c.ms, sorrow) * k); inst.setExpression('surprised', Math.max(c.mu, sur) * k); inst.flushExpressions(); return; } inst.setExpression('joy', 0);
    inst.setExpression('blink', sur > 0 ? 0 : bl); inst.setExpression('aa', Math.max(talk, c.wGasp * 0.25 + (sur > 0 ? 0.3 : 0)));
    inst.setExpression('sorrow', sorrow * (1 - angry)); inst.setExpression('angry', angry); inst.setExpression('surprised', sur);
    inst.flushExpressions();
  }

  // 카메라와 플레이어 몸 사이의 좁은 구간만 판정한다. 옆줄이나 낮게 웅크린 학생은 남긴다.
  function blocksPlayer(c,e,ground,ctx,rangeSq){
    if(c.player||ctx.state!=='play')return false;
    // 가방을 잡고 동행하는 민서는 카메라와 겨울 사이에 서야 한다.
    // 겨울과 가까워졌다는 이유로 사라지지 않게 하고 렌즈 안에 들어올 때만 가린다.
    if(ctx.third&&(c.id===13&&e.bagHand||e.leading||e.onShoulder)&&engine.camera?.position){
      const p=engine.camera.position;
      return (p.x-e.x)**2+(p.z-e.y)**2<.34**2 && p.y<ground+m(1.88);
    }
    if(rangeSq<.47*.47)return true;
    // 통로나 옆문에서 다른 친구의 등이 조사 상대 얼굴을 완전히 가리는 경우만 제외한다.
    const target=ctx.attention;
    if(target&&e!==target&&rangeSq<9){
      const dx=target.x-S.me.x,dz=target.y-S.me.y,n=dx*dx+dz*dz;
      if(n>.01&&n<14){
        const x=e.x-S.me.x,z=e.y-S.me.y,t=(x*dx+z*dz)/n;
        if(t>.01&&t<.975&&(x-dx*t)**2+(z-dz*t)**2<.365**2)return true;
      }
    }
    const cam=engine.camera?.position;
    if(!ctx.third||!cam)return false;
    const me=S.me,dx=me.x-cam.x,dz=me.y-cam.z,lenSq=dx*dx+dz*dz;
    if(lenSq<.01)return false;
    const x=e.x-cam.x,z=e.y-cam.z;
    const t=(x*dx+z*dz)/lenSq;
    if(t>1||t<-.42/Math.sqrt(lenSq))return false;
    const u=Math.max(0,t);
    if((x-u*dx)**2+(z-u*dz)**2>(.36+.27*u)**2)return false;
    const base=engine.heightAt(me.x,me.y)+m(me.jumpH||0);
    const bot=base+m(me.stance==='crawl'?.10:me.stance==='sit'?.30:.55);
    const top=base+m(me.stance==='crawl'?.45:me.stance==='sit'?1.03:1.65);
    const floor=ground+m(e.jumpH||0);
    const height=e.stance==='crawl'?.5:e.stance==='sit'||e.pose==='sit'||e.pose==='crouch'?1.09:c.model.headHeight*c.mscale;
    return floor<=lerp(cam.y,top,u)&&floor+m(height)>=lerp(cam.y,bot,u);
  }

  function update(dt, ctx) {
    frame++;
    aftermath.update(ctx);
    const local=ctx.third===true?playerBody:firstBody;
    if(chars[0]!==local){
      const prev=chars[0];prev.inst.root.visible=false;
      for(const key of ['crawl','stroke','sprint','switchLow','wSit','phase','sp','walkZ','walkX','duckForward','duckSide','lastWalk','throwT','swingT','flinchT','prevHit','prevSwing'])local[key]=prev[key];
      local.yaw=Math.PI/2-S.ents[0].dir;chars[0]=local;
    }
    local.pitch=ctx.view.pitch||0;
    const ents = S.ents, view = ctx.view, time = ctx.time, prep = !S.story && S.time < 14 && ctx.state !== 'title';
    const far = (engine.Q && engine.Q.charFar) || 55, low = engine.quality === 'low';
    const origin=ctx.third&&engine.camera?.position;
    const cx = origin?origin.x:view.x, cz = origin?origin.z:view.z, fdx = view.dirX, fdz = view.dirZ;
    spotUsers.length = 0;
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i], e = ents[i], root = c.inst.root; if (!e || e.inactive) { root.visible = false; c.hidden = true; continue; }
      if (c.me) { // ── 1인칭 몸 ──
        const show = e.alive && ctx.state === 'play' && (!ctx.treating||e.doorHelp?.kind==='aid'); root.visible = show; c.hidden = !show; if (!show) continue;
        c.backM=.10-.17*c.wSit*(1-c.crawl)-.21*c.crawl;
        if(e.doorHelp?.kind==='aid')c.backM-=.12*e.doorHelp.w;
        if(e.doorGrip?.tap)c.backM-=.139*e.doorGrip.w; // 문턱 앞에서 유리를 두드릴 때만 상체를 내민다.
        const back = c.backM * c.scale;
        root.position.set(view.x - fdx * back, view.eyeY - c.model.eyeHeight * c.scale, view.z - fdz * back);
        root.rotation.set(0, Math.PI / 2 - view.yaw, 0);
        animateMe(c, e, dt, time, ctx); c.inst.applyPose(P); c.inst.commit();
        continue;
      }
      // ── 위치, 방향 ──
      const gy = engine.heightAt(e.x, e.y)+(e.grip==='sleeve'?.452:0);
      if (e.alive || !c.frozen) root.position.set(e.x, gy+m(e.jumpH||0), e.y);
      const dxMe=S.me.x-e.x,dzMe=S.me.y-e.y,close=dxMe*dxMe+dzMe*dzMe;
      if(e.talk>0)c.listen=2.8;else c.listen=Math.max(0,c.listen-dt);
      const bracing=!!e.rearHold?.missing||e.grip==='cart'||e.grip==='frost'||e.grip==='rail'||!!e.counterHand||!!e.onShoulder||!!e.leading;
      c.addressing=S.story && !bracing && !e.foe && e.lookId<=0 && close>.12 && close<16 && (c.listen>0||
        (ctx.story?.talk && close<5.8 && (e.pose==='sit'||e.pose==='crouch') && dxMe*fdx+dzMe*fdz<-.35));
      c.eye=view.y-gy;
      if (e.alive) {
        c.doorStep=ctx.story?.scene==='door'&&e.counterSpeed!=null;
        const dir=c.addressing&&!c.doorStep?Math.atan2(dzMe,dxMe):e.dir;
        let d=(Math.PI/2-dir)-c.yaw;d-=Math.round(d/TAU)*TAU;
        const rate=c.addressing?6:c.player?11:8;
        if(bracing||c.doorStep)c.yaw=Math.PI/2-dir;
        else c.yaw+=clamp(d*(1-Math.exp(-dt*rate)),-8.8*dt,8.8*dt);
      }
      root.rotation.set(0, c.yaw, 0);
      // ── 보이는지, 얼마나 자주 갱신할지 ──
      const dx = e.x - cx, dz = e.y - cz, dist = Math.hypot(dx, dz), front = dx * fdx + dz * fdz; c.dist = dist;
      const hidden = c.player?(ctx.state!=='play'||!!ctx.story?.rescueShot?.detail):dist>far||(front< -2.5&&dist>3)||blocksPlayer(c,e,gy,ctx,close);
      c.hidden = hidden; root.visible = !hidden;
      c.acc += dt;
      if (hidden) { root.updateMatrix(); if (!e.alive && !c.frozen) { c.deadT = 1; } continue; }
      if (c.phone) c.phone.visible = !bracing && (e.alive || c.frozen);
      if (!e.alive) { // ── 쓰러짐 ──
        if (c.frozen) { root.updateMatrix(); continue; }
        c.deadT += dt; const k = clamp(c.deadT / 0.9, 0, 1);
        collapse(c, k); c.inst.applyPose(P); c.inst.commit();
        c.inst.setExpression('blink', smooth(0.3, 0.8, k)); c.inst.setExpression('aa', 0); c.inst.setExpression('angry', 0); c.inst.setExpression('surprised', 0); c.inst.setExpression('sorrow', 0.4); c.inst.flushExpressions();
        if (c.led) c.led.parent.children[2].visible = false;                     // 떨어진 휴대폰은 빛 번짐 끔
        if (k >= 1) c.frozen = true;
        continue;
      }
      const every = c.player || dist < (low ? 9 : 16) ? 1 : dist < (low ? 20 : 34) ? 2 : 4;
      if (every > 1 && (frame + i) % every) { root.updateMatrix(); continue; }
      const adt = Math.min(0.2, c.acc); c.acc = 0;
      animateNpc(c, e, adt, time, prep,ctx); c.inst.applyPose(P); c.inst.commit();
      if (dist < 26) setFace(c, e, adt, time,ctx);
      if (!c.player&&c.phone?.visible&&front > -1 && dist < 30) spotUsers.push(c);
    }
    if(S.rearLine&&local.torch)S.rearLine(local.torch);
    if(S.stepLine)S.stepLine(chars[0].inst.bonePos(BI.leftMiddleProximal,hand));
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
  const staged=new Map();
  function stage(id,scene,x,y,z,yaw,pose){
    const c=chars[id],obj=c.inst.root;
    if(!staged.has(id))staged.set(id,{c,parent:obj.parent,visible:obj.visible,
      pos:obj.position.clone(),rot:obj.quaternion.clone(),offset:c.inst.hipsOffset.clone(),phone:c.phone?.visible,
      glow:c.led?.parent.children[2].visible,led:c.led?.visible});
    Object.assign(staged.get(id),{x,y,z,yaw,pose:pose||null});
    scene.add(obj);obj.visible=true;
  }
  function tickStage(dt,time,ctx={}){
    for(const {c,x,y,z,yaw,pose} of staged.values()){
      const e=S.ents[c.id],rig=c.inst,md=c.model,q=P.q;
      if(ctx.four){
        // 카메라가 사다리를 올라오면, 내려다보던 셋이 서로 다른 때 고개를 든다.
        const rise=smooth(.34+c.seed*.45,2.65+c.seed*.41,time);
        const sway=Math.sin(time*2.83+c.seed*22);
        rig.hipsOffset.set(0,0,0);
        sampleClip(clips.idle,time*.68+c.seed*7,P);
        rotX(q,BI.spine,.053+.129*(1-rise)+.013*sway);
        rotX(q,BI.head,.22*(1-rise)+.019*sway);
        rotY(q,BI.head,.072*Math.sin(time*.84+c.seed*23));
        if(c.phone)c.phone.visible=false;
        if(c.id===1){
          // 리안이 오른손을 내밀었다가 겨울이 올라오면 천천히 거둔다.
          const w=1-smooth(1.2,2.2,time);
          aimBone(q,BI.rightUpperArm,md.restDir.subarray(BI.rightUpperArm*3),-.14,-.59,.88,w);
          aimBone(q,BI.rightLowerArm,md.restDir.subarray(BI.rightLowerArm*3),.26,-.24,1,w);
          handQuat(careHand,true,.29,-.175,1,0,.94,.13);
          setWorldRot(q,BI.rightHand,careHand.x,careHand.y,careHand.z,careHand.w,w);
          const phone=smooth(1.94,2.95,time);
          if(c.phone){
            const at=ctx.signalTime||0,light=ctx.flash==='phone';
            const up=light?smooth(.05,.46,at)*(1-smooth(1.16,1.82,at)):0;
            c.phone.visible=phone>.1;
            c.led.visible=c.led.parent.children[2].visible=light&&at>=.43&&at<1.16;
            aimBone(q,BI.rightUpperArm,md.restDir.subarray(BI.rightUpperArm*3),-.16-.25*up,-.86+.98*up,.42+.39*up,phone);
            aimBone(q,BI.rightLowerArm,md.restDir.subarray(BI.rightLowerArm*3),.44-.25*up,.61+.28*up,.74-.33*up,phone);
            setWorldRot(q,BI.rightHand,HQ_PHONE.x,HQ_PHONE.y,HQ_PHONE.z,HQ_PHONE.w,phone);
            curl(q,'right',.5*phone,.75*phone,.4*phone,.25*phone);
            rotX(q,BI.head,.255*phone*(ctx.answered?.19:1));
          }
        }else if(c.id===13){
          if(ctx.aidStage===3){
            aimBone(q,BI.leftUpperArm,md.restDir.subarray(BI.leftUpperArm*3),.055,-.822,.565);
            aimBone(q,BI.leftLowerArm,md.restDir.subarray(BI.leftLowerArm*3),-.874,.365+.017*sway,.38);
          }
          const wave=ctx.wave||0,tilt=.34*Math.sin(time*7);
          if(wave){
            rotY(q,BI.head,-.34*wave);rotX(q,BI.head,-.126*wave);
            aimBone(q,BI.rightUpperArm,md.restDir.subarray(BI.rightUpperArm*3),-.66,.27,.47,wave);
            aimBone(q,BI.rightLowerArm,md.restDir.subarray(BI.rightLowerArm*3),tilt*.54,.97,.1,wave);
            handQuat(careHand,true,tilt,1,0,-.18,0,1);
            setWorldRot(q,BI.rightHand,careHand.x,careHand.y,careHand.z,careHand.w,wave);
            for(const finger of FING.right)for(const index of finger)mixTo(q,index,0,0,0,1,wave);
          }
        }else if(c.id===22){
          const brace=1-smooth(.8,2.41,time);
          if(brace){
            const sit=c.wSit,crouch=c.wCrouch;
            c.wSit=brace;c.wCrouch=1;squat(c);c.wSit=sit;c.wCrouch=crouch;
          }
          rotY(q,BI.head,-.34*smooth(2.85,3.55,time)*(1-smooth(4.6,5.4,time)));
          rotX(q,BI.spine,.043+.025*sway);
          if(ctx.signalDry){
            if(!c.signal){
              const base=attach(c.inst,'rightHand');
              if(base){
                const s=c.signal=railSignal(THREE,o=>disposables.push(o),glowTex);
                s.root.scale.setScalar(1/c.mscale);
                s.root.position.set(-.066,-.026,.012);s.root.rotation.x=Math.PI/2;
                base.add(s.root);
              }
            }
            if(c.signal){
              // 도윤이 쓰던 두 번, 한 박자 쉬고 한 번. 손등의 박자를 불빛으로 돌려준다.
              const at=ctx.signalTime||0,w=smooth(0,.37,at)*(1-smooth(1.85,2.57,at));
              const pulse=t=>smooth(0,.052,t)*(1-smooth(.152,.222,t));
              const light=pulse(at-.32)+pulse(at-.72)+pulse(at-1.42);
              c.signal.root.visible=true;c.signal.light(light);
              aimBone(q,BI.rightUpperArm,md.restDir.subarray(BI.rightUpperArm*3),-.28-.3*w,-.86+1.22*w,.44);
              aimBone(q,BI.rightLowerArm,md.restDir.subarray(BI.rightLowerArm*3),.23-.11*w,.03+w,.84-.56*w);
              handQuat(careHand,true,.22,0,1,.94,0,-.22);
              setWorldRot(q,BI.rightHand,careHand.x,careHand.y,careHand.z,careHand.w,1);
              for(const finger of FING.right)for(const index of finger)mixTo(q,index,0,0,0,1,1);
              for(const index of [BI.rightThumbMetacarpal,BI.rightThumbProximal,BI.rightThumbDistal])mixTo(q,index,0,0,0,1,1);
              curl(q,'right',.81,.96,.88,.68);
              rotZ(q,BI.rightThumbMetacarpal,.34);
              rotX(q,BI.head,-.19*w);
            }
          }else if(c.signal)c.signal.root.visible=false;
        }
      }else{
        e.vx=e.vy=0;e.pose=pose;c.yaw=yaw;animateNpc(c,e,dt,time,false,ctx);
      }
      rig.root.position.set(x,y,z);rig.root.rotation.set(0,yaw,0);
      rig.applyPose(P);rig.commit();setFace(c,e,dt,time,ctx);
    }
  }
  function unstage(){
    for(const {c,parent,pos,rot,offset,phone,visible,led,glow} of staged.values()){
      const obj=c.inst.root;
      (parent||group).add(obj);obj.position.copy(pos);obj.quaternion.copy(rot);obj.visible=visible;
      c.inst.hipsOffset.copy(offset);if(c.phone)c.phone.visible=phone;
      if(c.signal)c.signal.root.visible=false;
      if(c.led){c.led.visible=led;c.led.parent.children[2].visible=glow;}
    }
    staged.clear();
  }

  function headPos(id, out) {
    const c = chars[id], e = S.ents[id]; if (!c || !e) return false;
    if (c.me || c.hidden) {
      const height=e.stance==='crawl'?.47:e.stance==='sit'?1.04:c.model.headHeight*c.mscale;
      out.set(e.x,engine.heightAt(e.x,e.y)+m((e.jumpH||0)+height*(e.alive?1:.2)),e.y);
    }
    else { c.inst.bonePos(BI.head, out); out.y += 0.19 * c.scale; }
    return !!e.alive;
  }
  function handPos(id, out) {
    const c = chars[id], e = S.ents[id]; if (!c || !e) return false;
    if (c.hidden) out.set(e.x, engine.heightAt(e.x, e.y) + m(1.1), e.y); else c.inst.bonePos(BI.rightHand, out);
    return !!e.alive;
  }

  // 승차 장면의 좌석 좌표는 실제 미터 단위다. 전투와 1인칭의 뼈대·표정을 독립적으로 보존한다.
  let riding = null;
  function board(scene, seats) {
    riding?.dispose();
    aftermath.update(null);
    if(returnedGlasses)returnedGlasses.visible=false;
    const people = new Map(), propRoots = [], owned = [];
    const keep = item => { owned.push(item); return item; };
    const lap = newPose(), rest = newPose(), tmp = new THREE.Vector3();
    const bone = (id,k,out=new THREE.Vector3()) => {
      const actor=people.get(id);
      return actor?.inst.bones[BI[k]] ? actor.inst.bonePos(k,out) : null;
    };
    const eyePos = (id,out=new THREE.Vector3()) => {
      if(!bone(id,'head',out))return null;
      const {inst,model,scale}=people.get(id);
      if(bone(id,'leftEye',out)&&bone(id,'rightEye',tmp))return out.add(tmp).multiplyScalar(.5);
      return inst.bonePos('head',out).addScaledVector(tmp.set(0,1,0),scale*(model.eyeHeight-model.headY));
    };
    const headPos=(id,out=new THREE.Vector3())=>{
      if(!bone(id,'head',out))return null;
      const {model,scale}=people.get(id);
      return out.addScaledVector(tmp.set(0,1,0),scale*(model.eyeHeight-model.headY));
    };
    const white=keep(new THREE.MeshStandardMaterial({color:0xfbf9ef,roughness:.36}));
    const tip=keep(new THREE.SphereGeometry(1,12,8));
    const screen=keep(new THREE.MeshBasicMaterial({color:0x9ac8da,toneMapped:false}));
    const phoneBack=keep(new THREE.MeshStandardMaterial({color:0x354654,roughness:.38}));
    const badge=keep(new THREE.MeshStandardMaterial({color:0x73aebd,roughness:.65}));
    function part(parent,geo,mt,x,y,z,a,b,d){
      const o=new THREE.Mesh(geo,mt); o.position.set(x,y,z);o.scale.set(a,b,d);parent.add(still(o));return o;
    }
    // 손바닥에는 이어버드와 실리콘 팁, 뒤쪽 학생이 든 전화에는 액정만. 전투용 LED와 빛은 잠시 숨긴다.
    function addProp(inst,side,ear){
      const parent=attach(inst,side+'Hand');
      if(!parent)return null;
      propRoots.push(parent);
      if(ear){
        part(parent,tip,white,.061,-.026,.01,.012,.010,.011);
        part(parent,geoBar,white,.045,-.026,.01,.03,.007,.008);
        part(parent,tip,badge,.065,-.026,.019,.006,.006,.006);
      } else {
        part(parent,geoPhone,phoneBack,-.06,-.021,.03,1,1,1);
        part(parent,geoPhone,screen,-.06,-.025,.03,.92,.18,.92);
        part(parent,tip,matFrame,-.083,-.016,.08,.006,.002,.006);
      }
      return parent;
    }
    // 차내에서 무릎에 덮은 얇은 담요. 각 모델의 실제 허벅지 길이를 따라 양옆과 무릎 앞에 주름을 준다.
    function blanket(a){
      const u=60,v=56,g=keep(new THREE.PlaneGeometry(1,1,u,v)),pos=g.attributes.position,colors=[];
      const base=new THREE.Color(a.rian?0x663047:[0x3f5363,0x74604e,0x496462][a.id%3]);
      for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
        const x=i/u*2-1,t=j/v,end=Math.max(0,t-.67)/.33;
        const fold=.005*Math.cos(14*x+2*t)+.004*Math.sin(17*x-t)+.003*Math.cos(27*x-7*t);
        // 허리와 무릎 사이에서 주름치마가 수직으로 올라온다. 담요를 허리에 여미고 양옆으로 늘어뜨린다.
        const tucked=1-smooth(.075,.325,t),hem=Math.min(i,u-i,v-j);
        const height=a.lap+.02+fold+.095*tucked-.15*Math.pow(Math.abs(x),6)-.18*Math.pow(end,1.55)-.035*t;
        pos.setXYZ(j*(u+1)+i,(.22-.028*tucked)*x,height,
          a.z+.033-.748*Math.min(t,.67)-.038*Math.sin(end*1.57)+.013*x*x+.007*Math.sin(9*x)*end);
        const c=base.clone().multiplyScalar(1+fold*9);
        const check=(i%12<3?1:0)+(j%8<2?1:0);
        if(check)c.lerp(new THREE.Color(0x182139),.36*check);
        if(i%12===7||j%8===5)c.lerp(new THREE.Color(a.rian?0xe19d9e:0xc1b59e),.21);
        if(hem===2||hem===0)c.lerp(new THREE.Color(0xefcc9a),hem===2?.58:.3);
        colors.push(c.r,c.g,c.b);
      }
      g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
      const m=keep(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1}));
      const mesh=new THREE.Mesh(g,m);mesh.position.x=a.x;scene.add(mesh);propRoots.push(mesh);a.cover=mesh;
    }
    // 서 있는 학생의 소품은 배치 좌표가 실제 미터인 그룹에 붙인다. 착석 컷에서 함께 숨긴다.
    function tripProp(a){
      const holder=new THREE.Group();
      holder.scale.setScalar(1/a.scale);
      a.inst.root.add(holder);
      propRoots.push(holder);
      const obj=new THREE.Group();holder.add(obj);
      const fabric=color=>keep(new THREE.MeshStandardMaterial({color,roughness:.74}));
      if(a.pose==='snap'){
        obj.name='반 친구들을 모으는 휴대폰';
        part(obj,geoBar,phoneBack,0,0,0,.158,.079,.012);
        part(obj,geoBar,screen,0,0,-.0064,.149,.071,.001);
        part(obj,geoBar,badge,0,.037,0,.156,.005,.013);
        part(obj,tip,matFrame,-.058,.022,.007,.015,.015,.005);
        part(obj,tip,badge,-.058,.022,.012,.009,.009,.002);
        part(obj,tip,white,-.035,.022,.008,.004,.004,.002);
      }else if(a.pose==='stow'){
        const bag=fabric(0xbf743a);
        part(obj,tip,bag,0,0,0,.203,.133,.122);
        part(obj,tip,bag,0,-.026,-.092,.141,.076,.052);
        part(obj,geoBar,matFrame,0,.005,-.135,.192,.006,.005);
        for(const s of [-1,1]){
          part(obj,geoBar,phoneBack,s*.092,-.117,0,.023,.018,.18);
          part(obj,geoBar,phoneBack,s*.06,.128,0,.017,.055,.018);
        }
        part(obj,geoBar,phoneBack,0,.154,0,.131,.015,.018);
        part(obj,geoBar,white,.102,-.012,-.129,.038,.045,.006);
      }else{
        const orange=fabric(0xff932a),leaf=fabric(0x69893d);
        part(obj,tip,orange,0,0,0,.036,.031,.035);
        part(obj,tip,leaf,.011,.032,0,.017,.004,.009);
      }
      return obj;
    }
    for(const seat of seats){
      const {id,x,z,pose,turn=0}=seat;
      const c=id===0 ? hostBody : localBodies[id];
      if(!c||people.has(id))continue;
      const {inst,model,mscale:scale}=c,root=inst.root;
      const snapshot={parent:root.parent,visible:root.visible,pos:root.position.clone(),rot:root.quaternion.clone(),
        scale:root.scale.clone(),offset:inst.hipsOffset.clone(),phone:c.phone?.visible,expr:{...inst.exprW},
        constraints:model.constraints.map(({dst})=>[inst.list[dst],inst.list[dst].quaternion.clone()]),
        bones:inst.bones.map(b=>b?[b.position.clone(),b.quaternion.clone()]:null)};
      const hipDelta=(model.hipsHeight-model.restPos[BI.leftUpperLeg*3+1])*scale;
      const standing=['stow','snap','call','lean'].includes(pose);
      const a={id,x,z,turn,pose,standing,home:seat.home,photo:seat.photo,inst,model,c,scale,snapshot,rian:pose==='rian'||id===1,chat:pose==='chat',phone:pose==='phone',
        sleep:pose==='sleep',seat:.519+hipDelta,lap:.609,clock:id*2.753,elapsed:0};
      // 발목에서 바닥까지의 실측 길이를 반영한다. 키가 큰 학생은 그만큼 무릎과 손이 위로 온다.
      a.legs=['left','right'].map(side=>{
        const sign=side==='left'?1:-1,u=BI[side+'UpperLeg'],l=BI[side+'LowerLeg'],f=BI[side+'Foot'];
        const dx=sign*(model.def.gender==='m'?.044:-.004),dz=(id%3)*.019+.034*sign;
        const calf=model.boneLen[l]*scale,foot=model.restPos[f*3+1]*scale;
        const down=Math.sqrt(Math.max(0,calf*calf-dz*dz-.009**2)),lift=foot+down-.519;
        a.lap=Math.max(a.lap,.609+.72*lift);
        return {sign,u,l,f,dx,dz,lift,down,forward:Math.sqrt(Math.max(0,(model.boneLen[u]*scale)**2-dx*dx-lift*lift))};
      });
      people.set(id,a);
      scene.add(root);root.visible=true;root.scale.setScalar(scale);root.rotation.set(0,Math.PI,0);
      root.position.set(x,0,z+.012);inst.hipsOffset.set(0,0,0);
      if(c.phone)c.phone.visible=false;
      if(a.rian)a.ear=addProp(inst,'left',true);
      if(a.phone)addProp(inst,'right',false);
      if(standing&&pose!=='call')a.held=tripProp(a);
      if(!standing&&(a.rian||model.def.gender==='f'&&model.list.some(n=>/SkirtFront/.test(n.name))))blanket(a);
    }
    const palmUp=handQuat(new THREE.Quaternion(),false,.71,.12,.69,-.14,1,-.08);
    const protect=handQuat(new THREE.Quaternion(),false,.31,.55,.79,.66,.45,-.69);
    const atRest={};
    for(const side of ['left','right'])atRest[side]=handQuat(new THREE.Quaternion(),side==='right',side==='right'?.35:-.35,-.11,1,0,-1,0);
    let reach=0,brace=0,jolt=0,smile=0,focus=0,voiced=0,first=true,disposed=false;
    const palms=new THREE.Quaternion();
    // 통로에서 짐을 올리거나 사진을 찍는 학생. 두 발의 위치는 고정하고 상체와 손목만 움직인다.
    function standPassenger(a,t,cue){
      const {id,x,z,turn,pose,scale,model:md,inst,held}=a;
      const wave=pose==='call',snap=pose==='snap',stow=pose==='stow',lean=pose==='lean';
      const sideToAisle=x>=0?1:-1,phase=a.clock;
      // 휴대폰을 든 도윤은 친구들을 모으다가 민서를 가린 걸 알고 옆으로 몸을 뺀다.
      const gather=snap&&id===22,clear=gather&&cue.beat==='classJoin'?smooth(.08,.97,cue.since):0;
      const nod=Math.sin(t*2.2+phase),sway=Math.sin(t*1.4+.23*phase);
      const lift=.5+.5*Math.sin(1.67*t+phase),shake=Math.sin(t*7.7+phase);
      const eye=md.eyeHeight*scale;
      const camera=cue.look||[0,1.36,-1.72];
      const target=Math.atan2(x-camera[0],z-camera[2]);
      const yaw=gather?-.07:wave||snap?lerp(turn,target,.60):turn;
      const head=wave||snap?clamp(target-yaw,-.65,.65):.055*sway;
      const tilt=wave||snap?clamp(Math.atan2(eye-camera[1],Math.max(.5,z-camera[2])),-.18,.26):stow?-.49:.45;
      const bow=lean?.49+.088*nod:stow?.16+.058*lift:.055+.018*sway;
      inst.root.position.set(x,0,z);inst.root.rotation.set(0,Math.PI+yaw,0);
      const q=lap.q;q.set(rest.q);lap.hips.set(rest.hips);
      for(const {sign,u,l,f} of a.legs){
        const stride=sign*(lean?.062:.039);
        aimBone(q,u,md.restDir.subarray(u*3),sign*.018,-.4,.047+stride*.5);
        aimBone(q,l,md.restDir.subarray(l*3),sign*.012,-.4,-.047+stride*.5);
        setWorldRot(q,f,0,sign*.045,0,Math.sqrt(1-.045*.045));
      }
      jointPos(lap,md,BI.leftFoot,footL);jointPos(lap,md,BI.rightFoot,footR);
      lap.hips[1]+=Math.max(md.restPos[BI.leftFoot*3+1]-footL[1],md.restPos[BI.rightFoot*3+1]-footR[1])/md.hipsHeight;
      rotX(q,BI.spine,bow*.62);rotX(q,BI.chest,bow*.38);
      rotY(q,BI.chest,.055*sway+head*.26);rotZ(q,BI.spine,.028*nod+.38*clear);
      rotX(q,BI.neck,(tilt-bow)*.44);rotX(q,BI.head,(tilt-bow)*.56+.034*nod);
      rotY(q,BI.head,head*.74);rotZ(q,BI.head,wave?.086+.045*sway:.019*sway);
      // 렌즈를 향해 들었을 때 민서와 휴대폰이 포개진다. 세로에서는 한 뼘 더 뻗는다.
      const photoZ=.32+.018*sway,frame=gather&&cue.beat!=='ride';
      const depth=frame?1-(photoZ-z+.018)/-camera[2]:0;
      const photoY=frame?lerp(lerp(camera[1],1.09,depth),eye-.5,clear)+.005*nod:eye-.127+.014*nod;
      const photoX=frame?lerp(x+.07*photoZ-lerp(camera[0],-.683,depth),-.079,clear):gather?.135:0;
      const bagY=eye+.097+.081*lift,bagZ=.325+.055*lift;
      if(held){
        if(snap){
          held.position.set(photoX,photoY,photoZ);held.rotation.set(tilt+.62*clear,.022*sway,.032*nod);
        }
        if(stow){held.position.set(0,bagY,bagZ);held.rotation.set(.11*lift,.095*sway,.037*nod);}
      }
      for(const side of ['left','right']){
        const right=side==='right',s=right?-1:1;
        let hx=s*.205,hy=eye-.605+.014*nod,hz=.106+.024*sway,bend=.28,px=s*.66,py=-.92,pz=-.65;
        handQuat(palms,right,s*.04,-1,.11,-s,0,.18);
        if(stow){
          hx=s*.161;hy=bagY-.083+.014*s*nod;hz=bagZ-.061;
          handQuat(palms,right,-s*.14,.38,.9,-s,.57,0);bend=.40;py=-.4;
        }else if(gather&&right){
          // 휴대폰을 잡지 않은 쪽 손으로 가까이 오라는 손짓을 한다.
          const beckon=.5+.5*Math.sin(t*5.7);
          hx=lerp(-.32-.045*beckon,-.39,clear);hy=eye+.04-.085*beckon-.56*clear;
          hz=.16+.12*beckon;handQuat(palms,true,-.2,1-.48*clear,-.61*beckon+clear,0,0,1);
          bend=.11+.46*beckon*(1-clear);
        }else if(snap){
          hx=photoX+s*(gather?.072:.106);hy=photoY-.046+.004*s*nod;hz=photoZ-.015-.026*clear;
          handQuat(palms,right,-s*.33,.9,.27+.44*clear,-s,-.26,.19);bend=.48;px=s*.58;
        }else if(wave&&s===sideToAisle){
          hx=s*(.304+.061*shake);hy=eye+.079+.024*nod;hz=.146+.034*sway;
          handQuat(palms,right,s*.42*shake,1,.06,0,0,1);bend=.085;px=s*.94;
        }else if(lean){
          if(!right){
            hx=.124;hy=eye-.397+.039*nod;hz=.552+.043*nod;
            handQuat(palms,false,-.15,.024,1,0,1,0);bend=.16;
          }else{
            hx=-.21;hy=eye-.546;hz=.23;
          }
        }
        ikArm(lap,md,side,hx/scale,hy/scale,hz/scale,px,py,pz,1);
        setWorldRot(q,BI[side+'Hand'],palms.x,palms.y,palms.z,palms.w);
        curl(q,side,bend,bend*.73,bend*.65,bend*.72);
      }
      if(lean&&held){
        jointPos(lap,md,BI.leftHand,footL);
        held.position.set(footL[0]*scale-.011,footL[1]*scale+.049,footL[2]*scale+.068);
      }
      const blink=cue.beat==='classJoin'?1:(t*.31+id*.381)%1;
      inst.setExpression('blink',blink<.047?Math.sin(Math.PI*blink/.047):0);
      inst.setExpression('aa',(wave?.52:lean?.25:snap?.17:.08)*(.45+.55*Math.sin(t*8.2+phase)**2));
      inst.setExpression('joy',wave?.45+.11*sway:lean?.34:snap?.22:.09);
      inst.setExpression('surprised',0);inst.setExpression('sorrow',0);inst.setExpression('angry',0);
      inst.applyPose(lap);inst.commit();inst.flushExpressions();
    }
    // 3호차에서 매점으로 가는 민서. 평소와 같은 다리 길이와 보행 계산을 독립된 탑승 자세에 쓴다.
    const walking=createMotion(lap,jointPos,ikArm,handQuat,curl);
    function leaveSeat(a,seconds,dt){
      const {inst,model:md,scale}=a;
      const step=a.depart??={model:md,mscale:scale,wMove:1,wSit:0,wRun:0,crawl:0,
        stride:clamp((md.boneLen[BI.leftUpperLeg]+md.boneLen[BI.leftLowerLeg])*scale,.72,.855)*1.8};
      const distance=seconds*1.16;
      step.phase=(.19+distance/step.stride)%1;
      inst.root.position.set(-.052,0,-1.06-distance);
      inst.root.rotation.set(0,Math.PI,0);
      sampleClip(clips.idle,seconds,lap);
      walking.gait(step,dt);
      const q=lap.q,glance=1-smooth(.12,.84,seconds);
      rotY(q,BI.chest,-.24*glance);rotY(q,BI.neck,-.36*glance);rotY(q,BI.head,-.6*glance);
      const stride=Math.cos(TAU*step.phase);
      ikArm(lap,md,'right',-.304/scale,(md.eyeHeight*scale-.709)/scale,(.09+.053*stride)/scale,-.43,-.73,-.56,1);
      handQuat(palms,true,0,-.94,.28,1,0,0);
      setWorldRot(q,BI.rightHand,palms.x,palms.y,palms.z,palms.w);
      curl(q,'right',1,.92,.72,.68);
      inst.setExpression('aa',0);inst.setExpression('joy',.08);inst.setExpression('blink',0);
      inst.applyPose(lap);inst.commit();inst.flushExpressions();
    }
    function posePassenger(a,t,cue){
      const {id,model:md,scale,inst,rian,phone,sleep,chat,turn}=a;
      const beat=cue.beat||'ride',phase=a.clock;
      const reply=beat==='snackReply',tap=id===13&&(beat.startsWith('backrest')||reply);
      const photo=beat==='classPic'||beat==='classJoin',aisle=(beat==='ride'||photo)&&!cue.title;
      const winter=a.pose==='winter',minseo=id===13&&aisle,peek=aisle&&a.pose==='peek'&&!minseo;
      const join=beat==='classJoin'?smooth(.18,1.08,cue.since):0,sideToAisle=Math.sign(a.x)||1;
      const place=aisle&&a.photo,px=place?place[0]:a.x,pz=place?place[1]:a.z;
      if(a.standing){
        const standing=aisle||!a.home;
        if(a.held)a.held.visible=standing;
        if(standing){standPassenger(a,t,cue);return;}
        inst.root.position.set(a.home[0],0,a.home[1]+.012);inst.root.rotation.set(0,Math.PI,0);
      }else if(a.pose==='peek'||a.photo){
        inst.root.position.set(px-(peek?.077*sideToAisle:0),0,pz+(peek?-.068:.012));
        if(a.cover)a.cover.position.set(px,0,pz-a.z);
      }
      const nod=Math.sin(t*1.64+phase), sway=Math.sin(2.15*t+phase*.24);
      const startle=rian?jolt:smooth(.08+.08*(id%5),.82,jolt);
      const speaking=rian?voiced:chat?smooth(.4,.8,Math.sin(t*1.72+phase))*(1-startle):0;
      lap.q.set(rest.q);lap.hips.set(rest.hips);lap.hips[1]=a.seat/(md.hipsHeight*scale);
      const q=lap.q;
      for(const {sign,u,l,f,dx,dz,lift,down,forward} of a.legs){
        aimBone(q,u,md.restDir.subarray(u*3),dx,lift,forward);
        aimBone(q,l,md.restDir.subarray(l*3),sign*.009,-down,dz);
        setWorldRot(q,f,0,sign*.029,0,Math.sqrt(1-.029*.029));
      }
      const look=cue.look||[.39,1.14,-.49];
      const face=clamp(Math.atan2(a.x-look[0],a.z+.012-look[2]),-.3,1.29);
      const portrait=photo&&(winter||rian||minseo);
      const angle=Math.atan2(px-look[0],pz-look[2]);
      const yaw=portrait?lerp(rian?1.04:winter?-.18:.44,angle,join):tap?-.32:rian?lerp(.21,face,focus)+.032*nod-.10*smile:peek?Math.atan2(a.x-look[0],a.z-look[2]):clamp(a.standing?0:turn,-1.15,1.15)+.038*nod;
      const lean=winter?.052+.82*(1-join):tap?.52:rian?.027+.053*reach+.22*jolt:(phone?.10:sleep?.14:.018+.06*speaking)+.19*startle;
      const pitch=portrait?lerp(winter?.94:rian?.31:-.14,Math.atan2(a.seat+(md.eyeHeight-md.hipsHeight)*scale-look[1],pz-look[2]),join):rian?clamp(Math.atan2((a.seat+(md.eyeHeight-md.hipsHeight)*scale)-look[1],.86),-.20,.23)+.11*(1-focus)+.04*smile:
        phone?.64-.40*startle:sleep?.49-.31*startle:.044+.042*nod;
      rotY(q,BI.spine,yaw*.19);rotY(q,BI.chest,yaw*.20);
      rotX(q,BI.spine,lean*.57+.009*nod);
      rotX(q,BI.chest,lean*.43+.007*nod);
      rotZ(q,BI.chest,.013*sway+(sleep?.11*Math.sign(turn||1):0)-.058*brace);
      rotY(q,BI.neck,tap?.225:yaw*.27);rotY(q,BI.head,tap?.48:yaw*.34);
      rotX(q,BI.neck,pitch*.42);
      rotX(q,BI.head,pitch*.58-lean*.62+speaking*.036*Math.sin(t*6.4)-.055*brace);
      rotZ(q,BI.head,(rian?.03+.11*smile:sleep?.16*Math.sign(turn||1):.015*nod)-.046*brace);
      if(winter||rian&&photo)rotZ(q,BI.spine,(winter?1:-1)*.184*join);
      if(peek){
        rotZ(q,BI.spine,-sideToAisle*(.33+.025*nod));rotZ(q,BI.chest,-sideToAisle*.19);
        rotZ(q,BI.head,sideToAisle*.29);rotX(q,BI.head,-.17);
      }
      // 두 뼈 IK로 배치한 손목을 기준으로 손바닥을 회전한다. 좌석 등받이의 기울기와는 독립적이다.
      for(const side of ['left','right']){
        const left=side==='left',sign=left?1:-1;
        let x=sign*.116,y=a.lap+.045,z=.215+.023*nod,roll=.16;
        palms.copy(atRest[side]);
        if(tap&&left){
          // 등받이 윗부분에 손등이 닿는 시각은 노크 효과음과 같다.
          const tick=cue.tapTime,leave=reply?1:beat==='backrest3'?smooth(.12,.62,tick):0;
          const next=beat==='backrest1'?.19:beat==='backrest2'?.52:Infinity;
          const gap=Math.min(tick,Math.max(0,next-tick));
          x=lerp(.193,x,leave);y=lerp(1.039,y,leave);
          z=lerp(.534-.119*smooth(.014,.092,gap),z,leave);
          handQuat(palms,false,.13,-.21,1,0,-1,0);
          palms.slerp(atRest.left,leave);roll=.74-.58*leave;
          if(reply){
            // 세 번 두드린 손을 들어 매점으로 같이 가자는 손짓을 한다.
            const lift=smooth(.05,.6,cue.since),come=.5+.5*Math.sin(5.2*t);
            x=lerp(x,.338,lift);y=lerp(y,.963+.024*come,lift);z=lerp(z,.38,lift);
            handQuat(palms,false,.05,1,.43-.79*come,0,0,1);
            palms.slerp(atRest.left,1-lift);roll=.16+lift*(.05+.53*come);
          }
        }else if(minseo&&photo&&!left){
          x=-.215;y=1.281;z=.302;
          handQuat(palms,true,0,-.94,.28,1,0,0);roll=1;
        }else if(rian&&photo&&left){
          // 촬영 직전 겨울의 소매를 당겨 렌즈 쪽을 보게 한다.
          x=.34-.073*join;y=.806+.05*join;z=.197-.126*join;
          handQuat(palms,false,1,.04,-.21,0,-1,0);roll=.44;
        }else if(peek&&sign===sideToAisle){
          const wave=Math.sin(t*6.5+phase);
          x=sign*(.409+.043*wave);y=1.119+.024*nod;z=.14;
          handQuat(palms,!left,sign*.46*wave,1,.08,0,0,1);roll=.073;
        }else if(rian&&left){
          const offer=Math.max(reach,brace);
          x=lerp(x,.39,offer); y=lerp(y,.844+.012*nod,offer)+.235*brace;z=lerp(z,.248,offer)+.09*brace;
          palms.slerp(palmUp,offer).slerp(protect,brace);roll=.11+.06*(1-offer);
        } else if(phone&&!left){
          x=-.075;y=.796+.014*nod;z=.324;palms.copy(HQ_PHONE);roll=.48;
        } else if(chat&&left){
          y+=.16*speaking;z+=.068*speaking;x+=.025*speaking;
          palms.slerp(HQ_TALK,speaking);
        }
        ikArm(lap,md,side,x/scale,y/scale,z/scale,sign*.39,-.91,-.59,1);
        setWorldRot(q,BI[side+'Hand'],palms.x,palms.y,palms.z,palms.w);
        curl(q,side,roll,roll*.88,roll*.54,roll*.65);
      }
      if(a.ear)a.ear.visible=beat==='ear'&&reach>.5;
      const blink=beat==='classJoin'?1:(t*.32+id*.381)%1;
      inst.setExpression('blink',sleep?1-startle:blink<.046?Math.sin(Math.PI*blink/.046):0);
      inst.setExpression('aa',peek?.25+.13*nod:speaking*(.18+.32*Math.abs(Math.sin(t*12.6+phase)))+.15*brace);
      inst.setExpression('joy',beat==='impact'||beat==='palm'?0:reply&&tap?.46:portrait?.12+join*.49:rian?smile*.42:peek?.48:chat?.26:.04);
      inst.setExpression('surprised',.7*brace);inst.setExpression('sorrow',0);inst.setExpression('angry',0);
      inst.applyPose(lap);inst.commit();inst.flushExpressions();
    }
    function update(dt,time,cue={}){
      if(disposed)return;
      const beat=cue.beat||'ride';
      const mix=(a,b,speed)=>first?b:lerp(a,b,1-Math.exp(-Math.max(0,dt)*speed));
      reach=mix(reach,beat==='ear'?1:0,6); brace=mix(brace,beat==='palm'||beat==='impact'?1:0,8);
      jolt=mix(jolt,beat==='impact'?1:0,10);focus=mix(focus,beat==='ride'||beat==='classPic'||beat==='classJoin'?0:1,5.5);
      smile=mix(smile,cue.mood==='joy'&&beat==='ear'?1:0,6);
      voiced=mix(voiced,cue.talk?1:0,14);
      for(const a of people.values()){
        if(a.pose==='winter'){
          a.inst.root.visible=beat==='classPic'||beat==='classJoin';
          if(!a.inst.root.visible)continue;
        }
        if(a.id===13){
          const out=cue.leftSeat&&beat!=='satchel';
          if(a.cover)a.cover.visible=!cue.leftSeat;
          a.inst.root.visible=!out;
          if(out)continue;
          if(beat==='satchel'){leaveSeat(a,cue.since,dt);continue;}
        }
        a.elapsed+=dt;
        if(beat!=='impact'&&beat!=='palm'&&!a.rian&&!a.standing&&!a.photo&&a.pose!=='winter'&&a.pose!=='peek'&&!first&&a.elapsed<(Math.abs(a.z)>3?.10:.055))continue;
        a.elapsed=0;
        posePassenger(a,time,cue);
      }
      first=false;
    }
    function dispose(){
      if(disposed)return;disposed=true;
      for(const o of propRoots)o.removeFromParent();
      for(const o of owned)o.dispose();
      for(const {inst,c,snapshot:s} of people.values()){
        const root=inst.root;
        root.removeFromParent();s.parent?.add(root);root.position.copy(s.pos);root.quaternion.copy(s.rot);
        root.scale.copy(s.scale);root.visible=s.visible;inst.hipsOffset.copy(s.offset);
        if(c.phone)c.phone.visible=s.phone;
        for(let i=0;i<inst.bones.length;i++){
          const b=inst.bones[i],p=s.bones[i]; if(!b||!p)continue;
          b.position.copy(p[0]);b.quaternion.copy(p[1]);b.updateMatrix();
        }
        for(const [node,rotation] of s.constraints){node.quaternion.copy(rotation);node.updateMatrix();}
        for(const n of Object.keys(inst.exprW))inst.setExpression(n,s.expr[n]||0);
        inst.flushExpressions();inst.commit();
      }
      people.clear();if(riding===api)riding=null;
    }
    const api={update,dispose,headPos,eyePos,joint:bone};riding=api;
    return api;
  }

  function reset(s) {
    unstage();
    riding?.dispose();
    aftermath.update(null);
    if(returnedGlasses)returnedGlasses.visible=false;
    S = s || S;
    const assigned=i=>{
      const seat=S.multiplayer?(S.seatOrder?.[i]??i):i;
      return seat===0?hostBody:localBodies[seat];
    };
    playerBody=assigned(0);playerBody.id=0;
    chars[0]=firstBody;
    for(let i=1;i<N;i++){chars[i]=assigned(i);chars[i].id=i;}
    for (const c of [...chars,playerBody]) {
      c.inst.root.visible=false;
      c.player=c.id===0;c.crawl=c.stroke=c.sprint=c.pitch=c.recover=c.offer=0;c.switchLow=false;
      c.walkZ=c.walkX=c.duckForward=c.duckSide=undefined;
      c.forearm=c.support=c.press=0;c.padTime=null;
      if(c.torch)c.torch.visible=!!c.me;
      const e = S.ents[c.id]; if (!e) continue;
      c.wSit=c.wCrouch=c.listen=0;c.addressing=false;c.lookId=-1;c.lookYaw=c.lookPitch=c.lookT=0;
      Object.assign(c, { yaw: Math.PI / 2 - e.dir, sp: 0, lastWalk: e.walk, wHold: c.hasLight ? 1 : 0, wCover: 0, wGasp: 0, wHover: 0, wLow: 0, wTalk: 0, wAngry: 0, flinchT: 0, swingT: 0, throwT: 0, prevHit: 0, prevSwing: 0, lookYaw: 0, lookPitch: 0, gest: null, deadT: e.alive ? 0 : 1, frozen: false, acc: 0 });
      c.inst.hipsOffset.set(0, 0, 0);
      c.mj=c.ma=c.ms=c.mu=0;
      for (const n of ['blink', 'aa', 'sorrow', 'angry', 'surprised','joy','fun']) c.inst.setExpression(n, 0); c.inst.flushExpressions();
      if (c.led) c.led.parent.children[2].visible = true;
      c.inst.root.position.set(e.x, engine.heightAt(e.x, e.y), e.y); c.inst.root.rotation.set(0, c.yaw, 0);
      sampleClip(clips.idle, c.idleT, P); c.inst.applyPose(P); c.inst.commit();
    }
  }
  reset(S);
  onProgress(1, '준비됐다');

  return {
    update, onEvent, headPos, handPos, reset, stage, tickStage, unstage, board,
    minseoDressing: aftermath.getWrap,
    setQuality() { applyQuality(); },
    dispose() {
      riding?.dispose();
      aftermath.dispose();
      for (const c of [...localBodies,hostBody]) c.inst.dispose(); engine.scene.remove(group);
      for (const d of disposables) d.dispose && d.dispose(); for (const v of fpMats.values()) v.dispose();
    },
    // 디버그 / 시험용
    _chars: chars, _hostBody: hostBody, _models: models, _clips: clips, _ikArm: ikArm,
  };
}
