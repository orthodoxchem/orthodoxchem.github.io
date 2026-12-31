// 캐릭터 애니메이션 데이터 + 포즈 수학 (VRM 정규화 휴머노이드 공간).
// 정규화 공간: 모델은 +Z 를 보고, T-포즈에서 모든 본의 회전이 항등이며, 각 본의 로컬 축은 월드 축과 나란하다.
// 포즈 = 본마다 로컬 쿼터니언(Float32Array) + 엉덩이 위치(엉덩이 높이 단위). 프레임당 할당 없음.

export const BONE_NAMES = [
  'hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'leftEye', 'rightEye', 'jaw',
  'leftShoulder', 'leftUpperArm', 'leftLowerArm', 'leftHand',
  'rightShoulder', 'rightUpperArm', 'rightLowerArm', 'rightHand',
  'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'leftToes',
  'rightUpperLeg', 'rightLowerLeg', 'rightFoot', 'rightToes',
  'leftThumbMetacarpal', 'leftThumbProximal', 'leftThumbDistal',
  'leftIndexProximal', 'leftIndexIntermediate', 'leftIndexDistal',
  'leftMiddleProximal', 'leftMiddleIntermediate', 'leftMiddleDistal',
  'leftRingProximal', 'leftRingIntermediate', 'leftRingDistal',
  'leftLittleProximal', 'leftLittleIntermediate', 'leftLittleDistal',
  'rightThumbMetacarpal', 'rightThumbProximal', 'rightThumbDistal',
  'rightIndexProximal', 'rightIndexIntermediate', 'rightIndexDistal',
  'rightMiddleProximal', 'rightMiddleIntermediate', 'rightMiddleDistal',
  'rightRingProximal', 'rightRingIntermediate', 'rightRingDistal',
  'rightLittleProximal', 'rightLittleIntermediate', 'rightLittleDistal',
];
export const NB = BONE_NAMES.length;
/** 본 이름 → 인덱스 */
export const BI = {}; BONE_NAMES.forEach((n, i) => { BI[n] = i; });

// 부모 본 (휴머노이드 계층). upperChest 가 없는 모델은 런타임에서 chest 로 대체한다.
const PARENT_NAME = {
  spine: 'hips', chest: 'spine', upperChest: 'chest', neck: 'upperChest', head: 'neck', leftEye: 'head', rightEye: 'head', jaw: 'head',
  leftShoulder: 'upperChest', leftUpperArm: 'leftShoulder', leftLowerArm: 'leftUpperArm', leftHand: 'leftLowerArm',
  rightShoulder: 'upperChest', rightUpperArm: 'rightShoulder', rightLowerArm: 'rightUpperArm', rightHand: 'rightLowerArm',
  leftUpperLeg: 'hips', leftLowerLeg: 'leftUpperLeg', leftFoot: 'leftLowerLeg', leftToes: 'leftFoot',
  rightUpperLeg: 'hips', rightLowerLeg: 'rightUpperLeg', rightFoot: 'rightLowerLeg', rightToes: 'rightFoot',
};
for (const s of ['left', 'right']) for (const f of ['Thumb', 'Index', 'Middle', 'Ring', 'Little']) {
  const seg = f === 'Thumb' ? ['Metacarpal', 'Proximal', 'Distal'] : ['Proximal', 'Intermediate', 'Distal'];
  PARENT_NAME[s + f + seg[0]] = s + 'Hand'; PARENT_NAME[s + f + seg[1]] = s + f + seg[0]; PARENT_NAME[s + f + seg[2]] = s + f + seg[1];
}
/** 부모 본 인덱스 (-1 = 루트) */
export const PARENT = new Int8Array(NB); BONE_NAMES.forEach((n, i) => { PARENT[i] = PARENT_NAME[n] ? BI[PARENT_NAME[n]] : -1; });

// ---------------------------------------------------------------- 클립
/** clips.json 을 읽어 { 이름: Clip } 을 돌려준다. Clip.tracks[boneIndex] = Float32Array(4*frames | 4) | null */
export async function loadClips(url) {
  const j = await (await fetch(url)).json();
  const out = {};
  for (const name in j.clips) {
    const c = j.clips[name], tracks = new Array(NB).fill(null);
    for (const b in c.bones) if (BI[b] !== undefined) tracks[BI[b]] = new Float32Array(c.bones[b]);
    out[name] = { name, fps: j.fps, frames: c.frames, duration: c.duration, loop: !!c.loop, additive: !!c.additive, stride: c.stride || 0, hips: c.hips ? new Float32Array(c.hips) : null, tracks };
  }
  return out;
}

/** 새 포즈 버퍼 (전부 항등, 엉덩이 = (0,1,0)) */
export function newPose() {
  const q = new Float32Array(NB * 4); for (let i = 0; i < NB; i++) q[i * 4 + 3] = 1;
  return { q, hips: new Float32Array([0, 1, 0]) };
}
export function poseIdentity(p) { const q = p.q; q.fill(0); for (let i = 3; i < NB * 4; i += 4) q[i] = 1; p.hips[0] = 0; p.hips[1] = 1; p.hips[2] = 0; }
export function poseCopy(dst, src) { dst.q.set(src.q); dst.hips.set(src.hips); }

/** 클립을 시간 t(초) 에서 샘플해 pose 를 덮어쓴다. loop 클립은 감싸고, 아니면 끝에서 멈춘다. */
export function sampleClip(clip, t, pose) {
  const N = clip.frames, q = pose.q;
  let f = t * clip.fps, i0, i1, a;
  if (clip.loop) { f = f % N; if (f < 0) f += N; i0 = Math.floor(f); a = f - i0; i1 = (i0 + 1) % N; }
  else { if (f < 0) f = 0; if (f > N - 1) f = N - 1; i0 = Math.floor(f); a = f - i0; i1 = Math.min(N - 1, i0 + 1); }
  const b = 1 - a;
  for (let k = 0; k < NB; k++) {
    const tr = clip.tracks[k], o = k * 4;
    if (!tr) { q[o] = 0; q[o + 1] = 0; q[o + 2] = 0; q[o + 3] = 1; continue; }
    if (tr.length === 4) { q[o] = tr[0]; q[o + 1] = tr[1]; q[o + 2] = tr[2]; q[o + 3] = tr[3]; continue; }
    const p0 = i0 * 4, p1 = i1 * 4;
    let x = tr[p0] * b + tr[p1] * a, y = tr[p0 + 1] * b + tr[p1 + 1] * a, z = tr[p0 + 2] * b + tr[p1 + 2] * a, w = tr[p0 + 3] * b + tr[p1 + 3] * a;
    const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); q[o] = x * l; q[o + 1] = y * l; q[o + 2] = z * l; q[o + 3] = w * l;
  }
  const h = clip.hips;
  if (h) { const m = h.length / 3; if (m === 1) { pose.hips[0] = h[0]; pose.hips[1] = h[1]; pose.hips[2] = h[2]; } else { const p0 = i0 * 3, p1 = i1 * 3; pose.hips[0] = h[p0] * b + h[p1] * a; pose.hips[1] = h[p0 + 1] * b + h[p1 + 1] * a; pose.hips[2] = h[p0 + 2] * b + h[p1 + 2] * a; } }
  else { pose.hips[0] = 0; pose.hips[1] = 1; pose.hips[2] = 0; }
}

/** dst = lerp(dst, src, w) (본마다 nlerp, 엉덩이는 선형). from/to = 섞을 본 인덱스 범위(선택). */
export function poseMix(dst, src, w, from = 0, to = NB) {
  if (w <= 0) return; const a = dst.q, b = src.q, u = 1 - w;
  for (let k = from; k < to; k++) {
    const o = k * 4; let s = w; if (a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3] < 0) s = -w;
    const x = a[o] * u + b[o] * s, y = a[o + 1] * u + b[o + 1] * s, z = a[o + 2] * u + b[o + 2] * s, ww = a[o + 3] * u + b[o + 3] * s;
    const l = 1 / Math.sqrt(x * x + y * y + z * z + ww * ww); a[o] = x * l; a[o + 1] = y * l; a[o + 2] = z * l; a[o + 3] = ww * l;
  }
  if (from === 0) { dst.hips[0] += (src.hips[0] - dst.hips[0]) * w; dst.hips[1] += (src.hips[1] - dst.hips[1]) * w; dst.hips[2] += (src.hips[2] - dst.hips[2]) * w; }
}

/** 가산 클립을 얹는다: q = q * nlerp(I, delta, w) */
export function addClip(pose, clip, t, w) {
  if (w <= 0) return; const N = clip.frames, q = pose.q;
  let f = t * clip.fps; if (clip.loop) { f %= N; if (f < 0) f += N; } else f = Math.max(0, Math.min(N - 1, f));
  const i0 = Math.floor(f), a = f - i0, i1 = clip.loop ? (i0 + 1) % N : Math.min(N - 1, i0 + 1), b = 1 - a;
  for (let k = 0; k < NB; k++) {
    const tr = clip.tracks[k]; if (!tr || tr.length === 4) continue;
    const p0 = i0 * 4, p1 = i1 * 4;
    let x = (tr[p0] * b + tr[p1] * a) * w, y = (tr[p0 + 1] * b + tr[p1 + 1] * a) * w, z = (tr[p0 + 2] * b + tr[p1 + 2] * a) * w, ww = 1 - w + (tr[p0 + 3] * b + tr[p1 + 3] * a) * w;
    const l = 1 / Math.sqrt(x * x + y * y + z * z + ww * ww); postMul(q, k, x * l, y * l, z * l, ww * l);
  }
}

// ---------------------------------------------------------------- 쿼터니언 도우미 (배열 오프셋 기반)
/** q[k] = q[k] * r  (본 자신의 축 기준으로 추가 회전) */
export function postMul(q, k, x, y, z, w) {
  const o = k * 4, ax = q[o], ay = q[o + 1], az = q[o + 2], aw = q[o + 3];
  q[o] = aw * x + ax * w + ay * z - az * y; q[o + 1] = aw * y - ax * z + ay * w + az * x; q[o + 2] = aw * z + ax * y - ay * x + az * w; q[o + 3] = aw * w - ax * x - ay * y - az * z;
}
/** q[k] = r * q[k]  (부모 축 기준으로 추가 회전) */
export function preMul(q, k, x, y, z, w) {
  const o = k * 4, bx = q[o], by = q[o + 1], bz = q[o + 2], bw = q[o + 3];
  q[o] = w * bx + x * bw + y * bz - z * by; q[o + 1] = w * by - x * bz + y * bw + z * bx; q[o + 2] = w * bz + x * by - y * bx + z * bw; q[o + 3] = w * bw - x * bx - y * by - z * bz;
}
/** 부모 축 기준 축-각 회전을 얹는다. axis: 0=x(앞으로 숙임 +), 1=y(왼쪽으로 돌림 +), 2=z */
export function rotX(q, k, a) { preMul(q, k, Math.sin(a / 2), 0, 0, Math.cos(a / 2)); }
export function rotY(q, k, a) { preMul(q, k, 0, Math.sin(a / 2), 0, Math.cos(a / 2)); }
export function rotZ(q, k, a) { preMul(q, k, 0, 0, Math.sin(a / 2), Math.cos(a / 2)); }
/** 본 k 를 목표 쿼터니언 쪽으로 w 만큼 섞는다 */
export function mixTo(q, k, x, y, z, w, t) {
  const o = k * 4; if (q[o] * x + q[o + 1] * y + q[o + 2] * z + q[o + 3] * w < 0) { x = -x; y = -y; z = -z; w = -w; }
  const u = 1 - t, nx = q[o] * u + x * t, ny = q[o + 1] * u + y * t, nz = q[o + 2] * u + z * t, nw = q[o + 3] * u + w * t, l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw);
  q[o] = nx * l; q[o + 1] = ny * l; q[o + 2] = nz * l; q[o + 3] = nw * l;
}
export function setQ(q, k, x, y, z, w) { const o = k * 4; q[o] = x; q[o + 1] = y; q[o + 2] = z; q[o + 3] = w; }

const _acc = new Float32Array(4);
/** 본 k 의 "정규화 월드 회전"(캐릭터 루트 기준) = 조상들의 로컬 회전의 곱. out = [x,y,z,w] */
export function worldRot(q, k, out, includeSelf = true) {
  let x = 0, y = 0, z = 0, w = 1; let n = includeSelf ? k : PARENT[k];
  while (n >= 0) { const o = n * 4, ax = q[o], ay = q[o + 1], az = q[o + 2], aw = q[o + 3];
    const nx = aw * x + ax * w + ay * z - az * y, ny = aw * y - ax * z + ay * w + az * x, nz = aw * z + ax * y - ay * x + az * w, nw = aw * w - ax * x - ay * y - az * z;
    x = nx; y = ny; z = nz; w = nw; n = PARENT[n]; }
  out[0] = x; out[1] = y; out[2] = z; out[3] = w; return out;
}
/** 벡터 (vx,vy,vz) 를 쿼터니언 q4[0..3] 의 역으로 돌린다 → out[0..2] */
function invRot(r, vx, vy, vz, out) {
  const x = -r[0], y = -r[1], z = -r[2], w = r[3];
  const ix = w * vx + y * vz - z * vy, iy = w * vy + z * vx - x * vz, iz = w * vz + x * vy - y * vx, iw = -x * vx - y * vy - z * vz;
  out[0] = ix * w + iw * -x + iy * -z - iz * -y; out[1] = iy * w + iw * -y + iz * -x - ix * -z; out[2] = iz * w + iw * -z + ix * -y - iy * -x;
}
const _v = new Float32Array(3);
/**
 * 본 k 가 (레스트에서 rest 방향을 보던 뼈) 캐릭터 루트 기준 방향 (dx,dy,dz) 을 향하도록 로컬 회전을 "최단 호"로 정한다.
 * 부모들의 현재 회전을 고려한다. t = 섞는 비율(1 = 완전히). rest = [x,y,z] 단위 벡터.
 */
export function aimBone(q, k, rest, dx, dy, dz, t = 1) {
  worldRot(q, k, _acc, false); invRot(_acc, dx, dy, dz, _v);
  let bx = _v[0], by = _v[1], bz = _v[2]; const l = Math.hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l;
  const ax = rest[0], ay = rest[1], az = rest[2];
  let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, w = 1 + ax * bx + ay * by + az * bz;
  if (w < 1e-4) { x = 0; y = 0; z = 1; w = 0; } // 정반대 방향
  const n = 1 / Math.hypot(x, y, z, w);
  if (t >= 1) setQ(q, k, x * n, y * n, z * n, w * n); else mixTo(q, k, x * n, y * n, z * n, w * n, t);
}
/** 본 k 의 "월드"(루트 기준) 회전이 (x,y,z,w) 가 되도록 로컬 회전을 정한다. */
export function setWorldRot(q, k, x, y, z, w, t = 1) {
  worldRot(q, k, _acc, false); const px = -_acc[0], py = -_acc[1], pz = -_acc[2], pw = _acc[3];
  const lx = pw * x + px * w + py * z - pz * y, ly = pw * y - px * z + py * w + pz * x, lz = pw * z + px * y - py * x + pz * w, lw = pw * w - px * x - py * y - pz * z;
  if (t >= 1) setQ(q, k, lx, ly, lz, lw); else mixTo(q, k, lx, ly, lz, lw, t);
}
