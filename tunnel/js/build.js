// 고정 소품을 짓는 작은 도구: 재질 이름별로 정점을 모아 한 메시로 합친다. (열차, 방이 같이 쓴다)
import { THREE } from './lib.js';
import { m } from './const.js';

const _v = new THREE.Vector3(), _n = new THREE.Matrix3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const cache = {}; const G0 = (k, f) => cache[k] || (cache[k] = f());
export const xf = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));

export class Builder {
  constructor(tiles) { this.tiles = tiles; this.b = new Map(); this.c = [1, 1, 1]; }
  tint(r, g = r, b = r) { if (r > 1 && g === r && b === r && r > 5) { const c = new THREE.Color(r); this.c = [c.r, c.g, c.b]; } else this.c = [r, g, b]; return this; }
  hex(h, k = 1) { const c = new THREE.Color(h); this.c = [c.r * k, c.g * k, c.b * k]; return this; }
  bk(key) { let b = this.b.get(key); if (!b) this.b.set(key, b = { p: [], n: [], u: [], c: [], i: [] }); return b; }
  grid(b, base, nu, nv) { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, c = a + nu + 1; b.i.push(a, a + 1, c, a + 1, c + 1, c); } }
  // o + u·s + v·t, 법선 = u × v
  quad(key, o, u, v, nu = 1, nv = 1) {
    let nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const b = this.bk(key), base = b.p.length / 3, t = m(this.tiles[key] || 1), ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const s = i / nu, r = j / nv, x = o[0] + u[0] * s + v[0] * r, y = o[1] + u[1] * s + v[1] * r, z = o[2] + u[2] * s + v[2] * r; b.p.push(x, y, z); b.n.push(nx, ny, nz); b.c.push(...this.c); if (ay >= ax && ay >= az) b.u.push(x / t, -z / t); else if (az >= ax) b.u.push(x / t, y / t); else b.u.push(z / t, y / t); }
    this.grid(b, base, nu, nv);
  }
  // 상자 (faces: x X y Y z Z, seg: 이 길이마다 나눔)
  box(key, x0, y0, z0, x1, y1, z1, faces = 'xXYzZ', seg = 0) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, n = l => seg ? Math.max(1, Math.ceil(l / seg - .01)) : 1, a = n(dx), b = n(dy), c = n(dz);
    for (const f of faces) switch (f) {
      case 'Y': this.quad(key, [x0, y1, z0], [0, 0, dz], [dx, 0, 0], c, a); break; case 'y': this.quad(key, [x0, y0, z0], [dx, 0, 0], [0, 0, dz], a, c); break;
      case 'Z': this.quad(key, [x0, y0, z1], [dx, 0, 0], [0, dy, 0], a, b); break; case 'z': this.quad(key, [x0, y0, z0], [0, dy, 0], [dx, 0, 0], b, a); break;
      case 'X': this.quad(key, [x1, y0, z0], [0, dy, 0], [0, 0, dz], b, c); break; case 'x': this.quad(key, [x0, y0, z0], [0, 0, dz], [0, dy, 0], c, b); break;
    }
  }
  cbox(key, x, y, z, sx, sy, sz, faces = 'xXyYzZ') { this.box(key, x - sx / 2, y - sy / 2, z - sz / 2, x + sx / 2, y + sy / 2, z + sz / 2, faces); }
  // three 도형을 행렬로 옮겨 넣기
  geo(key, g, mat, uvs = 1) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index, b = this.bk(key), base = b.p.length / 3; _n.getNormalMatrix(mat);
    for (let k = 0; k < P.count; k++) { _v.fromBufferAttribute(P, k).applyMatrix4(mat); b.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize(); b.n.push(_v.x, _v.y, _v.z); b.u.push(U ? U.getX(k) * uvs : 0, U ? U.getY(k) * uvs : 0); b.c.push(...this.c); }
    if (I) for (let k = 0; k < I.count; k++) b.i.push(base + I.getX(k)); else for (let k = 0; k < P.count; k++) b.i.push(base + k);
  }
  cyl(key, x, y, z, r, h, o = {}) { const { rx = 0, rz = 0, ry = 0, r2 = r, seg = 14 } = o; this.geo(key, G0('c' + seg + '_' + (r2 / r).toFixed(2), () => new THREE.CylinderGeometry(r2 / r, 1, 1, seg)), xf(x, y, z, rx, ry, rz, r, h, r), 2); }
  tube(key, a, b, r, seg = 6) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 1e-5) return; const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); this.geo(key, G0('c' + seg + '_1.00', () => new THREE.CylinderGeometry(1, 1, 1, seg)), new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(r, L, r)), 2); }
  ball(key, x, y, z, r, sy = r, sz = r) { this.geo(key, G0('s', () => new THREE.SphereGeometry(1, 12, 8)), xf(x, y, z, 0, 0, 0, r, sy, sz)); }
  rock(key, x, y, z, r, seed = 1, sy = .7) { this.geo(key, G0('ico', () => { const g = new THREE.DodecahedronGeometry(1, 0); return g; }), xf(x, y, z, seed * 1.7, seed * 2.9, seed * .9, r, r * sy, r * (.8 + (seed % 1) * .4)), 1.2); }
  // 데칼 (아틀라스 uv)
  decal(key, uv, x, y, z, nx, nz, w, h) { const b = this.bk(key), base = b.p.length / 3, rx = nz, rz = -nx, [u0, v0, u1, v1] = uv; w /= 2; h /= 2; b.p.push(x - rx * w, y - h, z - rz * w, x + rx * w, y - h, z + rz * w, x - rx * w, y + h, z - rz * w, x + rx * w, y + h, z + rz * w); for (let k = 0; k < 4; k++) { b.n.push(nx, 0, nz); b.c.push(...this.c); } b.u.push(u0, v0, u1, v0, u0, v1, u1, v1); b.i.push(base, base + 1, base + 2, base + 1, base + 3, base + 2); }
  // 메시로 만들기. mats: { key: Material }, opt.cast: 그림자를 드리우는 key 목록
  meshes(mats, opt = {}) {
    const out = []; for (const [key, b] of this.b) { if (!b.i.length || !mats[key]) { if (!mats[key]) console.warn('[build] 재질 없음', key); continue; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); g.computeBoundingSphere(); const me = new THREE.Mesh(g, mats[key]); me.name = (opt.name || 'b') + '_' + key; me.castShadow = !!(opt.cast && opt.cast.includes(key)); me.receiveShadow = !mats[key].isMeshBasicMaterial; if (mats[key].isMeshBasicMaterial) me.userData.noBake = true; if (mats[key].transparent) me.renderOrder = 3; out.push(me); }
    this.b.clear(); return out;
  }
}
export async function decalTable() { try { const r = await fetch('assets/tex/index.json'); if (r.ok) return (await r.json()).decals || {}; } catch { } return {}; }
// 캔버스로 만든 작은 글자판
export function textPlate(lines, o = {}) { const { w = 256, h = 128, bg = '#e9dfc8', fg = '#2a2520', size = 44 } = o, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); if (o.draw) o.draw(g, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((s, i) => { g.font = `800 ${i ? size * .5 : size}px system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`; g.fillText(s, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.05); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
