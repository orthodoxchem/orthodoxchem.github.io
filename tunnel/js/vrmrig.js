// VRM 리그 도우미: 모델을 한 번 읽어 "템플릿"으로 두고, 인스턴스는 SkeletonUtils.clone 으로 만든다.
// 클론에는 three-vrm 이 붙지 않으므로, 정규화 휴머노이드 회전 qn 을 원본 본 회전으로 바꾸는 식을 직접 쓴다:
//   raw.quaternion = inv(Pw) * qn * Pw * restLocal        (three-vrm 의 VRMHumanoidRig.update 와 같은 식)
//   Pw = 원본 본의 부모의 레스트 "월드" 회전 (인스턴스 루트 기준), restLocal = 원본 본의 레스트 로컬 회전.
// VRM 0.x 는 rotateVRM0 (scene.rotation.y = π) 뒤의 월드 회전으로 Pw 를 재므로 부호 뒤집기가 따로 필요 없다.
import { THREE, GLTFLoader, SkeletonUtils, BufferGeometryUtils, VRMLoaderPlugin, VRMUtils } from './lib.js';
import { BONE_NAMES, NB, BI, sampleClip, newPose } from './charanim.js';

const loader = new GLTFLoader();
loader.register(p => new VRMLoaderPlugin(p));
const texLoader = new THREE.TextureLoader();

/** 낮은 화질: 그림을 max 픽셀 이하로 줄인다 (그래픽 메모리 1/4). 같은 그림을 나눠 쓰는 텍스처는 한 번만 줄인다. */
export function shrink(t, max) {
  const src = t && t.source, im = src && src.data; if (!im || !im.width || src._small) return t; const k = max / Math.max(im.width, im.height); if (k >= 1) return t;
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); src.data = c; src._small = true; src.needsUpdate = true; if (im.close) im.close(); t.needsUpdate = true; return t;
}
export function shrinkModel(model, max) {
  const one = m => { if (!m) return; for (const k in m) { const v = m[k]; if (v && v.isTexture) shrink(v, max); } if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) shrink(v, max); } };
  for (const arr of model.materials.values()) arr.forEach(one); for (const v of model.variants.values()) one(v);
}

// 표정 이름 통일 (VRM0 프리셋 / VRM1 표정 → 공통 이름)
const EXPR_ALIAS = { happy: 'joy', joy: 'joy', sad: 'sorrow', sorrow: 'sorrow', relaxed: 'fun', fun: 'fun', angry: 'angry', surprised: 'surprised', blink: 'blink', blinkleft: 'blinkLeft', blinkright: 'blinkRight', blink_l: 'blinkLeft', blink_r: 'blinkRight', aa: 'aa', a: 'aa', ih: 'ih', i: 'ih', ou: 'ou', u: 'ou', ee: 'ee', e: 'ee', oh: 'oh', o: 'oh', neutral: 'neutral' };

const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _box = new THREE.Box3();

/**
 * VRM 파일을 읽어 템플릿(Model)을 만든다.
 * @returns {Promise<Model>} { url, version(0|1), template(Group: 발이 원점, +Z 정면, 미터), list, boneIdx, A, B, restPos, restDir,
 *   hipsHeight, eyeHeight, headHeight, height, expr:{이름:[{mesh,index,weight}]}, materials:Map(이름→[Material]) }
 */
export async function loadModel(url, opts = {}) {
  // .vrm.json: 어디서나 내려받을 수 있게 base64 로 감싼 VRM
  let gltf; if (/\.json$/.test(url)) { const r = await fetch(url); if (!r.ok) throw new Error('못 읽음 ' + r.status + ' ' + url); const j = await r.json(), s = atob(j.data), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); gltf = await loader.parseAsync(u.buffer, ''); } else gltf = await loader.loadAsync(url);
  const vrm = gltf.userData.vrm;
  if (!vrm) throw new Error('VRM 이 아님: ' + url);
  const version = vrm.meta?.metaVersion === '0' ? 0 : 1;
  // VRoid 파일은 조각마다 몸 전체 정점을 공유한다. 조각별로 실제 쓰는 정점만 남긴다 (전체 762만 → 수십만 개)
  { const seen = new Set(); vrm.scene.traverse(o => { if (o.isMesh && o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); compact(o.geometry); } }); }
  // 스켈레톤을 하나로 합쳐 본 텍스처 / 스켈레톤 갱신 횟수를 줄인다 (실패해도 무방)
  if (opts.combine !== false) { try { VRMUtils.combineSkeletons(vrm.scene); } catch (e) { console.info('combineSkeletons 생략', e.message); } }
  if (opts.merge !== false) { try { mergeByMaterial(vrm.scene); } catch (e) { console.info('메시 병합 생략', e.message); } }
  VRMUtils.rotateVRM0(vrm);

  // --- 표정 바인딩을 뽑아 두고, 클론에 필요 없는 보조 오브젝트는 씬에서 뺀다
  const exprRaw = [];
  for (const ex of vrm.expressionManager?.expressions ?? []) {
    const name = EXPR_ALIAS[String(ex.expressionName).toLowerCase()] || ex.expressionName;
    for (const b of (ex._binds || ex.binds || [])) if (b.primitives && b.index != null) for (const mesh of b.primitives) exprRaw.push({ name, mesh, index: b.index, weight: b.weight ?? 1 });
    ex.parent?.remove(ex);
  }
  const nroot = vrm.humanoid?.normalizedHumanBonesRoot; nroot?.parent?.remove(nroot);

  const template = new THREE.Group(); template.name = 'char';
  template.add(vrm.scene);
  template.updateMatrixWorld(true);

  const list = []; template.traverse(o => list.push(o));
  const idxOf = new Map(list.map((o, i) => [o, i]));

  // --- 휴머노이드 본: 인덱스 + 레스트 데이터
  const boneIdx = new Int16Array(NB).fill(-1), A = new Float32Array(NB * 4), B = new Float32Array(NB * 4), restPos = new Float32Array(NB * 3);
  const Pw = new THREE.Quaternion(), a = new THREE.Quaternion(), b = new THREE.Quaternion();
  for (let k = 0; k < NB; k++) {
    const node = vrm.humanoid.getRawBoneNode(BONE_NAMES[k]); if (!node) continue;
    boneIdx[k] = idxOf.get(node);
    node.parent.matrixWorld.decompose(_p, Pw, _s);
    a.copy(Pw).invert(); b.copy(Pw).multiply(node.quaternion);
    a.toArray(A, k * 4); b.toArray(B, k * 4);
    node.getWorldPosition(_p).toArray(restPos, k * 3);
  }
  // 레스트에서 뼈가 뻗은 방향 (자식 본 쪽), 팔/다리 길이 (IK · 조준용)
  const restDir = new Float32Array(NB * 3), boneLen = new Float32Array(NB);
  const CHILD = { leftUpperArm: 'leftLowerArm', leftLowerArm: 'leftHand', rightUpperArm: 'rightLowerArm', rightLowerArm: 'rightHand', leftUpperLeg: 'leftLowerLeg', leftLowerLeg: 'leftFoot', rightUpperLeg: 'rightLowerLeg', rightLowerLeg: 'rightFoot', leftHand: 'leftMiddleProximal', rightHand: 'rightMiddleProximal', neck: 'head', spine: 'chest' };
  for (const n in CHILD) { const k = BI[n], c = BI[CHILD[n]]; if (boneIdx[k] < 0 || boneIdx[c] < 0) continue;
    const dx = restPos[c * 3] - restPos[k * 3], dy = restPos[c * 3 + 1] - restPos[k * 3 + 1], dz = restPos[c * 3 + 2] - restPos[k * 3 + 2], l = Math.hypot(dx, dy, dz) || 1;
    restDir[k * 3] = dx / l; restDir[k * 3 + 1] = dy / l; restDir[k * 3 + 2] = dz / l; boneLen[k] = l; }

  const hipsNode = list[boneIdx[BI.hips]];
  const hipsParentInv = new THREE.Matrix4().copy(hipsNode.parent.matrixWorld).invert();
  const hipsHeight = restPos[BI.hips * 3 + 1];
  const headY = restPos[BI.head * 3 + 1];
  const eyeHeight = boneIdx[BI.leftEye] >= 0 ? restPos[BI.leftEye * 3 + 1] : headY + 0.07;
  const eyeForward = boneIdx[BI.leftEye] >= 0 ? restPos[BI.leftEye * 3 + 2] : 0.08;

  // --- 메시 / 재질 목록, 키(머리 꼭대기)
  const materials = new Map(); let top = 0, tris = 0; const meshIdx = [];
  for (let i = 0; i < list.length; i++) {
    const o = list[i]; if (!o.isMesh) continue; meshIdx.push(i);
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    _box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); top = Math.max(top, _box.max.y);
    tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      m.update?.(0); // MToon: 유니폼 한 번 올리기
      const n = baseName(m.name); if (!materials.has(n)) materials.set(n, []); if (!materials.get(n).includes(m)) materials.get(n).push(m);
    }
  }
  // --- VRM 1.0 노드 컨스트레인트 (소매·허벅지 비틀림 보조 본). 클론에서는 three-vrm 이 돌지 않으므로 직접 푼다.
  const AX = { PositiveX: [1, 0, 0], NegativeX: [-1, 0, 0], PositiveY: [0, 1, 0], NegativeY: [0, -1, 0], PositiveZ: [0, 0, 1], NegativeZ: [0, 0, -1], X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] };
  const constraints = [];
  for (const c of vrm.nodeConstraintManager?.constraints ?? []) {
    const dst = idxOf.get(c.destination), src = idxOf.get(c.source); if (dst === undefined || src === undefined) continue;
    const type = c.aimAxis !== undefined ? 'aim' : c.rollAxis !== undefined ? 'roll' : 'rot';
    const axis = new THREE.Vector3().fromArray(AX[c.aimAxis ?? c.rollAxis] || [1, 0, 0]);
    const chain = []; let ok = type !== 'aim';
    if (type === 'aim') for (let n = c.source.parent; n; n = n.parent) { if (n === c.destination.parent) { ok = true; break; } chain.push(idxOf.get(n)); }
    if (!ok) continue;
    constraints.push({ type, dst, src, weight: c.weight ?? 1, axis, rest: c.destination.quaternion.clone(), restInv: c.destination.quaternion.clone().invert(), srcRestInv: c.source.quaternion.clone().invert(), chain });
  }

  pruneMorphs(list, exprRaw);
  const expr = {};
  for (const e of exprRaw) { const mi = idxOf.get(e.mesh); if (mi === undefined) continue; (expr[e.name] ||= []).push({ mesh: mi, index: e.index, weight: e.weight }); }

  return { url, version, vrm, template, list, boneIdx, A, B, restPos, restDir, boneLen, hipsParentInv, hipsHeight, headY, eyeHeight, eyeForward, headHeight: top, height: top, expr, materials, meshIdx, constraints, tris: tris | 0, variants: new Map() };
}

/** 색인이 가리키는 정점만 남긴다. 그려지는 모양은 똑같다. */
function compact(g) {
  const ix = g.index, pos = g.attributes.position; if (!ix || !pos) return;
  const n = pos.count, a = ix.array, map = new Int32Array(n).fill(-1), old = []; let k = 0;
  for (let i = 0; i < a.length; i++) if (map[a[i]] < 0) { map[a[i]] = k++; old.push(a[i]); }
  if (k > n * .95) return;
  const pick = at => {
    const il = at.isInterleavedBufferAttribute, src = il ? at.data.array : at.array, st = il ? at.data.stride : at.itemSize, off = il ? at.offset : 0, sz = at.itemSize, out = new src.constructor(k * sz);
    for (let i = 0; i < k; i++) for (let c = 0, o = old[i] * st + off; c < sz; c++) out[i * sz + c] = src[o + c];
    const r = new THREE.BufferAttribute(out, sz, at.normalized); r.name = at.name; if (at.gpuType) r.gpuType = at.gpuType; return r;
  };
  for (const name in g.attributes) g.setAttribute(name, pick(g.attributes[name]));
  for (const name in g.morphAttributes) g.morphAttributes[name] = g.morphAttributes[name].map(pick);
  const I = new (k > 65535 ? Uint32Array : Uint16Array)(a.length); for (let i = 0; i < a.length; i++) I[i] = map[a[i]]; g.setIndex(new THREE.BufferAttribute(I, 1));
}

/** 게임이 쓰는 표정의 모양만 남긴다. 개수도 모델끼리 맞춰서 얼굴 셰이더를 함께 쓴다. (57개를 다 두면 윈도우에서 셰이더 하나에 몇 초씩 걸린다) */
const USED_EXPR = new Set(['blink', 'aa', 'joy', 'fun', 'angry', 'sorrow', 'surprised']);
function pruneMorphs(list, exprRaw) {
  for (let i = exprRaw.length; i--;) if (!USED_EXPR.has(exprRaw[i].name)) exprRaw.splice(i, 1);
  for (const o of list) {
    const ma = o.isMesh && o.geometry && o.geometry.morphAttributes; if (!ma || !ma.position) continue;
    const moves = ma.position.map(at => { const v = at.array; for (let i = 0; i < v.length; i++) if (v[i] > 1e-6 || v[i] < -1e-6) return true; return false; });
    for (let i = exprRaw.length; i--;) if (exprRaw[i].mesh === o && !moves[exprRaw[i].index]) exprRaw.splice(i, 1);     // 이 조각을 움직이지 않는 표정
    const mine = exprRaw.filter(e => e.mesh === o), used = [...new Set(mine.map(e => e.index))].sort((a, b) => a - b), g = o.geometry;
    if (!used.length) { g.morphAttributes = {}; g.morphTargetsRelative = false; o.morphTargetInfluences = undefined; o.morphTargetDictionary = undefined; continue; }
    const size = used.length <= 8 ? 8 : Math.ceil(used.length / 4) * 4, zero = new THREE.BufferAttribute(new Float32Array(ma.position[0].array.length), 3);
    for (const name in ma) ma[name] = Array.from({ length: size }, (_, i) => i < used.length ? ma[name][used[i]] : zero);
    delete ma.normal; for (const e of mine) e.index = used.indexOf(e.index);
    o.morphTargetInfluences = new Array(size).fill(0); o.morphTargetDictionary = {};
  }
}

/**
 * 같은 재질 · 같은 스켈레톤을 쓰는 스킨 메시를 하나로 합친다 (VRoid 머리카락은 가닥마다 메시라 드로콜이 100개가 넘는다).
 * 모프 타깃이 있는 메시(얼굴)는 건드리지 않는다. 외곽선 재질은 첫 메시의 것을 쓴다.
 */
function mergeByMaterial(scene) {
  const groups = new Map();
  scene.traverse(o => {
    if (!o.isSkinnedMesh || !o.geometry || !o.skeleton) return;
    const g = o.geometry; if (Object.keys(g.morphAttributes || {}).length) return;
    const m0 = Array.isArray(o.material) ? o.material[0] : o.material; if (!m0) return;
    const sig = Object.keys(g.attributes).sort().map(n => { const a = g.attributes[n]; return n + ':' + a.array.constructor.name + a.itemSize + (a.normalized ? 'n' : '') + (a.isInterleavedBufferAttribute ? '#' : ''); }).join(',');
    const key = [m0.uuid, Array.isArray(o.material) ? o.material.length : 0, o.skeleton.uuid, sig, g.index ? g.index.array.constructor.name : '-', o.parent.uuid, o.matrix.elements.map(v => v.toFixed(4)).join(' '), o.bindMatrix.elements.map(v => v.toFixed(4)).join(' '), o.renderOrder, o.visible, o.bindMode].join('|');
    if (sig.includes('#')) return;   // 인터리브 버퍼는 합치지 않는다
    (groups.get(key) || groups.set(key, []).get(key)).push(o);
  });
  let before = 0, after = 0;
  for (const arr of groups.values()) {
    before += arr.length; if (arr.length < 2) { after += arr.length; continue; }
    const merged = BufferGeometryUtils.mergeGeometries(arr.map(o => o.geometry), false);
    if (!merged) { after += arr.length; continue; }
    const first = arr[0], mesh = new THREE.SkinnedMesh(merged, first.material);
    mesh.name = first.name + '+' + (arr.length - 1); mesh.bindMode = first.bindMode; mesh.bind(first.skeleton, first.bindMatrix);
    mesh.position.copy(first.position); mesh.quaternion.copy(first.quaternion); mesh.scale.copy(first.scale); mesh.renderOrder = first.renderOrder; mesh.layers.mask = first.layers.mask;
    if (Array.isArray(first.material)) { const n = merged.index ? merged.index.count : merged.attributes.position.count; merged.clearGroups(); first.material.forEach((_, i) => merged.addGroup(0, n, i)); }
    first.parent.add(mesh);
    for (const o of arr) { o.parent.remove(o); o.geometry.dispose(); }
    after++;
  }
  return { before, after };
}

const baseName = n => String(n || '').replace(/ \(Outline\)$/, '');

// ---------------------------------------------------------------- 텍스처 / 재질 변형
const texCache = new Map();
/** 교체용 베이스컬러 텍스처를 읽는다 (캐시). orig = 원래 맵 (필터/색공간 등을 그대로 물려받는다) */
export function loadTexture(url, orig) {
  let p = texCache.get(url);
  if (!p) {
    p = new Promise(res => texLoader.load(url, t => res(t), undefined, () => { console.warn('텍스처 실패', url); res(null); }));
    texCache.set(url, p);
  }
  return p.then(t => { if (t && orig && !t.userData.inited) { t.userData.inited = 1; t.flipY = orig.flipY; t.colorSpace = orig.colorSpace; t.wrapS = orig.wrapS; t.wrapT = orig.wrapT; t.minFilter = orig.minFilter; t.magFilter = orig.magFilter; t.anisotropy = orig.anisotropy; t.channel = orig.channel; t.needsUpdate = true; } return t; });
}

/**
 * look = { textures:{재질이름:url}, hide:[재질이름] } 에 필요한 재질 변형을 미리 만든다 (텍스처 로딩 대기).
 * instantiate 는 동기이므로, 텍스처가 필요한 look 은 이 함수를 먼저 await 한다.
 */
export async function prepareLook(model, look) {
  const tx = look?.textures || {}; const jobs = [];
  for (const name in tx) {
    for (const m of model.materials.get(name) || []) {
      const key = m.uuid + '|' + tx[name]; if (model.variants.has(key)) continue;
      model.variants.set(key, null);
      jobs.push(loadTexture(tx[name], m.map).then(t => {
        if (!t) { model.variants.delete(key); return; }
        const v = m.clone(); v.name = m.name;
        if (m.isOutline) { v.isOutline = true; v.side = m.side; }
        const sameShade = m.shadeMultiplyTexture && m.map && (m.shadeMultiplyTexture === m.map || m.shadeMultiplyTexture.source === m.map.source);
        v.map = t; if (sameShade) v.shadeMultiplyTexture = t;
        v.needsUpdate = true; v.uniformsNeedUpdate = true; v.update?.(0);
        model.variants.set(key, v);
      }));
    }
  }
  await Promise.all(jobs);
}

// ---------------------------------------------------------------- 인스턴스
const _pose = newPose();

export class Inst {
  constructor(model, look) {
    this.model = model;
    const root = this.root = SkeletonUtils.clone(model.template);
    const list = this.list = []; root.traverse(o => list.push(o));
    // 클론은 메시마다 스켈레톤을 새로 만든다 → 템플릿에서 같은 스켈레톤을 쓰던 메시끼리 다시 공유시킨다
    const skMap = new Map(); this.skeletons = [];
    for (let i = 0; i < list.length; i++) {
      const o = list[i]; o.matrixAutoUpdate = false;
      if (o.isSkinnedMesh) {
        const src = model.list[i].skeleton; let sk = skMap.get(src);
        if (!sk) { sk = o.skeleton; skMap.set(src, sk); this.skeletons.push(sk); } else o.skeleton = sk;
        o.frustumCulled = false; // 컬링은 캐릭터 단위로 chars.js 가 한다
      }
    }
    root.matrixAutoUpdate = false;
    this.bones = new Array(NB); for (let k = 0; k < NB; k++) this.bones[k] = model.boneIdx[k] >= 0 ? list[model.boneIdx[k]] : null;
    this.hipsNode = this.bones[BI.hips];
    this.meshes = model.meshIdx.map(i => list[i]);
    this.exprW = {}; this.exprDirty = false;
    this.hipsOffset = new THREE.Vector3(); // 루트 기준 추가 오프셋 (미터): 공중 부양, 쓰러짐 등
    if (look) this.setLook(look);
  }

  /** 의상/머리색 텍스처 변형과 숨김 목록을 적용한다. (prepareLook 을 먼저 await 해 둘 것) */
  setLook(look) {
    const model = this.model, tx = look.textures || {}, hide = look.hide || [];
    for (let n = 0; n < this.meshes.length; n++) {
      const mesh = this.meshes[n], src = model.list[model.meshIdx[n]];
      const arr = Array.isArray(src.material) ? src.material : [src.material];
      let hidden = arr.length > 0;
      const out = arr.map(m => { const name = baseName(m.name); if (!hide.includes(name)) hidden = false; const url = tx[name]; return (url && model.variants.get(m.uuid + '|' + url)) || m; });
      mesh.material = Array.isArray(src.material) ? out : out[0];
      mesh.visible = !hidden;
    }
  }

  /** 정규화 로컬 회전 q(THREE.Quaternion 또는 [x,y,z,w]) 를 본 하나에 쓴다. */
  setBone(name, q) {
    const k = typeof name === 'number' ? name : BI[name], node = this.bones[k]; if (!node) return;
    if (q.isQuaternion) writeBone(node, this.model.A, this.model.B, k, q.x, q.y, q.z, q.w); else writeBone(node, this.model.A, this.model.B, k, q[0], q[1], q[2], q[3]);
    node.updateMatrix();
  }
  /** 엉덩이 위치 (루트 기준, 미터). */
  setHips(x, y, z) { const h = this.hipsNode; h.position.set(x, y, z).applyMatrix4(this.model.hipsParentInv); h.updateMatrix(); }

  /** 포즈 버퍼 전체를 본에 쓴다. pose.hips 는 엉덩이 높이 단위. */
  applyPose(pose) {
    const m = this.model, A = m.A, B = m.B, q = pose.q, bones = this.bones;
    for (let k = 0; k < NB; k++) { const node = bones[k]; if (!node) continue; const o = k * 4; writeBone(node, A, B, k, q[o], q[o + 1], q[o + 2], q[o + 3]); node.updateMatrix(); }
    const H = m.hipsHeight, off = this.hipsOffset;
    this.hipsNode.position.set(pose.hips[0] * H + off.x, pose.hips[1] * H + off.y, pose.hips[2] * H + off.z).applyMatrix4(m.hipsParentInv);
    this.hipsNode.updateMatrix();
    if (m.constraints.length) this.solveConstraints();
  }
  /** VRM 노드 컨스트레인트(aim / roll / rotation)를 로컬 공간에서 푼다. */
  solveConstraints() {
    const list = this.list;
    for (const c of this.model.constraints) {
      const dst = list[c.dst], src = list[c.src];
      if (c.type === 'aim') {
        // 소스 위치를 목적지 부모 공간으로 (스케일 1 가정)
        _p.copy(src.position); for (let i = 0; i < c.chain.length; i++) { const n = list[c.chain[i]]; _p.applyQuaternion(n.quaternion).add(n.position); }
        _p.sub(dst.position).normalize(); _s.copy(c.axis).applyQuaternion(c.rest);
        _q.setFromUnitVectors(_s, _p).multiply(c.rest);
      } else if (c.type === 'roll') {
        _q2.copy(c.restInv).multiply(src.quaternion).multiply(c.srcRestInv).multiply(c.rest);      // 소스 델타를 목적지 로컬로
        _p.copy(c.axis).applyQuaternion(_q2); _q3.setFromUnitVectors(c.axis, _p).invert();           // 비틀림 성분만 남긴다
        _q.copy(c.rest).multiply(_q3).multiply(_q2);
      } else { _q.copy(c.rest).multiply(c.srcRestInv).multiply(src.quaternion); }
      dst.quaternion.copy(c.rest); if (c.weight >= 1) dst.quaternion.copy(_q); else dst.quaternion.slerp(_q, c.weight);
      dst.updateMatrix();
    }
  }
  /** 편의 함수: 클립 하나를 시간 t 에서 그대로 적용 */
  applyClip(clip, time) { sampleClip(clip, time, _pose); this.applyPose(_pose); }

  /** 루트 변환과 모든 본의 월드 행렬을 지금 갱신한다 (bonePos 가 같은 프레임에 정확해진다). */
  commit() { this.root.updateMatrix(); this.root.updateMatrixWorld(true); }

  /** 표정 가중치 (0..1). 이름: blink, blinkLeft, blinkRight, aa, ih, ou, ee, oh, joy, angry, sorrow, surprised, fun */
  setExpression(name, w) {
    if (!this.model.expr[name]) return; w = w < 0.002 ? 0 : w > 1 ? 1 : w;
    if ((this.exprW[name] || 0) === w) return; this.exprW[name] = w; this.exprDirty = true;
  }
  /** 바뀐 표정을 모프 타깃에 반영 (프레임당 한 번) */
  flushExpressions() {
    if (!this.exprDirty) return; this.exprDirty = false; const ex = this.model.expr, list = this.list;
    for (const n in this.exprW) for (const b of ex[n]) { const inf = list[b.mesh].morphTargetInfluences; if (inf) inf[b.index] = 0; }
    for (const n in this.exprW) { const w = this.exprW[n]; if (!w) continue; for (const b of ex[n]) { const inf = list[b.mesh].morphTargetInfluences; if (inf) inf[b.index] = Math.min(1, inf[b.index] + w * b.weight); } }
  }
  /** 본의 월드 위치 (마지막 commit / 렌더 시점 기준) */
  bonePos(name, out) { const node = this.bones[typeof name === 'number' ? name : BI[name]] || this.hipsNode; return out.setFromMatrixPosition(node.matrixWorld); }
  bone(name) { return this.bones[BI[name]]; }

  dispose() { this.root.removeFromParent(); for (const sk of this.skeletons) sk.dispose(); }
}

function writeBone(node, A, B, k, x, y, z, w) {
  const o = k * 4, ax = A[o], ay = A[o + 1], az = A[o + 2], aw = A[o + 3];
  // t = A * q
  const tx = aw * x + ax * w + ay * z - az * y, ty = aw * y - ax * z + ay * w + az * x, tz = aw * z + ax * y - ay * x + az * w, tw = aw * w - ax * x - ay * y - az * z;
  const bx = B[o], by = B[o + 1], bz = B[o + 2], bw = B[o + 3], Q = node.quaternion;
  // (t * B) — _onChangeCallback 을 피하려고 내부 필드에 직접 쓴다
  Q._x = tw * bx + tx * bw + ty * bz - tz * by; Q._y = tw * by - tx * bz + ty * bw + tz * bx; Q._z = tw * bz + tx * by - ty * bx + tz * bw; Q._w = tw * bw - tx * bx - ty * by - tz * bz;
}

/** 템플릿에서 인스턴스를 만든다. look = { textures, hide } (선택) */
export function instantiate(model, look) { return new Inst(model, look); }

/** 모든 재질에서 MToon 외곽선을 켜고 끈다 (품질 설정) */
export function setOutlines(model, on) {
  for (const arr of model.materials.values()) for (const m of arr) if (m.isOutline) m.visible = on;
  for (const v of model.variants.values()) if (v && v.isOutline) v.visible = on;
}
