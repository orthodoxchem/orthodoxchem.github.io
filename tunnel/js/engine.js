// 렌더러, 장면, 카메라, 손전등, 조명 풀, 텍스처 로더, 정점에 구운 조명. (통합 담당 소유. 다른 모듈은 여기 API만 쓴다.)
import { THREE } from './lib.js';
import { RoomEnvironment } from '../vendor/jsm/environments/RoomEnvironment.js';
import { M, clamp } from './const.js';
import { shrink } from './vrmrig.js';

export const QUALITY = {
  low:  { dpr: 1, maxDpr: 1.5,    shadows: 0,    pointLights: 3,  npcSpots: 0, aniso: 2, post: 0, charFar: 38, outline: false, texMax: 512 },
  mid:  { dpr: 1,   maxDpr: 1.25, shadows: 1024, pointLights: 6,  npcSpots: 2, aniso: 4, post: 1, charFar: 55, outline: true },
  high: { dpr: 1,   maxDpr: 2,    shadows: 2048, pointLights: 10, npcSpots: 3, aniso: 8, post: 2, charFar: 70, outline: true },
};

export function createEngine(canvas, opts = {}) {
  let quality = opts.quality || 'mid', Q = QUALITY[quality];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.debug.checkShaderErrors = /[?&]shaders\b/.test(location.search);     // 셰이더 오류 확인은 느리다: ?shaders 일 때만
  let soft = false; try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); soft = /swiftshader|llvmpipe|software|microsoft basic render|warp\b/i.test(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''); } catch { }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030405);
  scene.fog = new THREE.FogExp2(0x05070a, 0.03);
  const camera = new THREE.PerspectiveCamera(72, 1, 0.07, 170); camera.rotation.order = 'YXZ'; scene.add(camera);

  // 아주 약한 환경 반사 (젖은 바닥, 금속이 죽지 않게)
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.035; pm.dispose();
  const hemi = new THREE.HemisphereLight(0x7f93ad, 0x2a211a, 0.32); scene.add(hemi);

  // 공용 유니폼: 모든 셰이더가 같은 객체를 공유한다
  const uniforms = { uTime: { value: 0 }, uBake: { value: 1 }, uDark: { value: 0 } };

  // ── 손전등 ──
  const flash = new THREE.SpotLight(0xfff1dc, 17, 46, 0.56, 0.6, 1.05);
  flash.position.set(0.22, -0.2, 0.05); flash.target.position.set(0.02, -0.1, -6); camera.add(flash, flash.target);
  flash.shadow.bias = -0.0015; flash.shadow.normalBias = 0.03; flash.shadow.camera.near = 0.25; flash.shadow.camera.far = 46;
  { // 손전등 무늬(쿠키): 가운데 밝고, 고리와 얼룩이 있다
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const r = g.createRadialGradient(128, 128, 4, 128, 128, 128); r.addColorStop(0, '#fff'); r.addColorStop(.22, '#e9e6de'); r.addColorStop(.5, '#a9a59c'); r.addColorStop(.8, '#57544e'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    g.globalCompositeOperation = 'multiply'; g.strokeStyle = 'rgba(228,228,228,.4)'; g.lineWidth = 9; for (const q of [46, 78, 104]) { g.beginPath(); g.arc(128, 128, q, 0, 7); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; flash.map = t;
  }

  // ── 조명 풀: 가상 조명 여러 개 중 카메라에 중요한 것만 진짜 조명에 배정한다 ──
  // 조명 수가 바뀌면 셰이더가 다시 컴파일되므로 화질마다 수를 고정한다. 안 쓰는 조명은 visible = false 로 셰이더에서 아예 뺀다
  // (윈도우에서는 조명 하나마다 컴파일 시간과 메모리가 크게 는다).
  const MAXP = 10, MAXS = 3, real = [], spots = [], virt = new Set();
  for (let i = 0; i < MAXP; i++) { const l = new THREE.PointLight(0xffffff, 0, 14, 2); l.visible = true; scene.add(l); real.push(l); }
  for (let i = 0; i < MAXS; i++) { const l = new THREE.SpotLight(0xdfe8ff, 0, 22, 0.42, 0.6, 2); scene.add(l, l.target); spots.push(l); }
  const lights = {
    // o: {x,y,z,color,intensity,distance,kind:'static'|'fx'} → 핸들. 핸들의 값을 직접 바꾸면 다음 프레임에 반영된다. h.remove() 로 지운다.
    add(o) { const h = { x: 0, y: 1, z: 0, intensity: 1, distance: 12, kind: 'fx', on: true, ...o, color: new THREE.Color(o.color ?? 0xffffff), remove() { virt.delete(h); } }; virt.add(h); return h; },
    spot(i) { return i < Q.npcSpots ? spots[i] : null; },
    get spotCount() { return Q.npcSpots; },
    power: 1,  // 0 = 정전 (static 조명이 꺼진다)
    update() {
      const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, list = [];
      for (const h of virt) { if (!h.on) continue; const I = h.intensity * (h.kind === 'static' ? lights.power : 1); if (I <= 0.001) continue; const d2 = (h.x - cx) ** 2 + (h.y - cy) ** 2 + (h.z - cz) ** 2; if (d2 > 70 * 70) continue; h._s = I / (4 + d2); h._I = I; list.push(h); }
      list.sort((a, b) => b._s - a._s);
      for (let i = 0; i < MAXP; i++) { const l = real[i], h = i < Q.pointLights ? list[i] : null; if (h) { l.position.set(h.x, h.y, h.z); l.color.copy(h.color); l.intensity = h._I; l.distance = h.distance; } else l.intensity = 0; }
      for (let i = Q.npcSpots; i < MAXS; i++) spots[i].intensity = 0;
    },
    fit() { for (let i = 0; i < MAXP; i++) real[i].visible = i < Q.pointLights; for (let i = 0; i < MAXS; i++) spots[i].visible = i < Q.npcSpots; },
  };

  // ── 텍스처 ──
  const loader = new THREE.TextureLoader(), cache = new Map(), missing = new Set();
  const load = (url, srgb, onMissing) => {
    if (cache.has(url)) return cache.get(url);
    const t = loader.load(url, q => { if (Q.texMax) shrink(q, Q.texMax); }, undefined, () => { if (!missing.has(url)) { missing.add(url); console.info('[tex] 없음: ' + url); } onMissing && onMissing(t); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Q.aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; cache.set(url, t); return t;
  };
  const tex = {
    load,
    // PBR 세트 (assets/tex/<name>_c|_n|_orm.webp). repeat 은 UV 를 미터 단위로 넣었을 때 쓰는 값이 아니다: UV 는 호출하는 쪽이 "텍스처 한 장 = 1" 로 맞춘다.
    pbr(name) { const b = 'assets/tex/' + name; return { map: load(b + '_c.webp', true), normalMap: load(b + '_n.webp', false), aoMap: load(b + '_orm.webp', false), roughnessMap: load(b + '_orm.webp', false), metalnessMap: load(b + '_orm.webp', false) }; },
    // 바로 쓰는 재질. params 로 color, roughness, metalness, normalScale 등을 덮어쓴다. bake:true 면 정점 조명(attribute bake)을 받는다.
    mat(name, params = {}) { const { bake = true, ...p } = params; const mt = new THREE.MeshStandardMaterial({ ...tex.pbr(name), roughness: 1, metalness: 1, ...p }); return bake ? bakeMaterial(mt) : mt; },
  };

  // ── 정점에 구운 고정 조명 ──
  // 재질 패치: geometry 에 vec3 attribute 'bake'(복사조도 RGB)가 있으면 그만큼 더 밝아진다. uBake 로 한꺼번에 끈다(정전).
  function bakeMaterial(mt) {
    const prev = mt.onBeforeCompile;
    mt.onBeforeCompile = (sh, r) => {
      prev && prev(sh, r); sh.uniforms.uBake = uniforms.uBake;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 bake;\nvarying vec3 vBake;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = bake;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBake;\nuniform float uBake;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vBake * diffuseColor.rgb * 0.3183 * uBake;');
    };
    const key = mt.customProgramCacheKey ? mt.customProgramCacheKey() : ''; mt.customProgramCacheKey = () => key + '|bake'; return mt;
  }
  // geometry 의 각 정점에 lamps([{x,y,z,color,intensity,distance}])의 빛을 계산해 'bake' attribute 로 넣는다.
  // opts.matrix: 정점을 월드로 옮기는 Matrix4 (없으면 이미 월드 좌표), opts.los(x0,z0,x1,z1): 벽에 가리면 false, opts.ambient: 기본 밝기(Color 또는 숫자)
  function bakeLights(geo, lamps, o = {}) {
    const P = geo.attributes.position, Nn = geo.attributes.normal, n = P.count, out = new Float32Array(n * 3), v = new THREE.Vector3(), nn = new THREE.Vector3(), nm = o.matrix ? new THREE.Matrix3().getNormalMatrix(o.matrix) : null;
    const amb = o.ambient == null ? 0 : o.ambient, ca = [], cols = lamps.map(l => new THREE.Color(l.color ?? 0xffffff));
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, i); if (o.matrix) v.applyMatrix4(o.matrix); if (Nn) { nn.fromBufferAttribute(Nn, i); if (nm) nn.applyMatrix3(nm).normalize(); } else nn.set(0, 1, 0);
      let r = amb, g = amb, b = amb;
      for (let k = 0; k < lamps.length; k++) {
        const l = lamps[k], dx = l.x - v.x, dy = l.y - v.y, dz = l.z - v.z, d2 = dx * dx + dy * dy + dz * dz, R = l.distance || 14; if (d2 > R * R) continue;
        const d = Math.sqrt(d2) || 1e-3, ndl = (nn.x * dx + nn.y * dy + nn.z * dz) / d; if (ndl <= 0.02) continue;
        if (o.los && !o.los(l.x, l.z, v.x + nn.x * 0.35, v.z + nn.z * 0.35)) continue;
        const f = 1 - d / R, w = l.intensity * ndl / (0.6 + d2) * f * f; r += cols[k].r * w; g += cols[k].g * w; b += cols[k].b * w;
      }
      out[i * 3] = r; out[i * 3 + 1] = g; out[i * 3 + 2] = b;
    }
    geo.setAttribute('bake', new THREE.BufferAttribute(out, 3)); return geo;
  }

  // ── 크기와 화질 ──
  let scale = 1, vw = 1, vh = 1;
  function resize() {
    vw = Math.max(1, canvas.clientWidth || innerWidth); vh = Math.max(1, canvas.clientHeight || innerHeight);
    const dpr = Math.min(Q.maxDpr, (devicePixelRatio || 1) * Q.dpr, soft ? 750 / Math.max(vw, vh) : Infinity) * scale;
    renderer.setPixelRatio(dpr); renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.fov = camera.aspect < .8 ? 88 : camera.aspect < 1.2 ? 80 : 72; camera.updateProjectionMatrix();
    if (engine.post && engine.post.setSize) engine.post.setSize(vw, vh, dpr);
  }
  function setQuality(q) {
    if (!QUALITY[q]) return; const live = ready && q !== quality; quality = q; Q = QUALITY[q]; engine.quality = q; engine.Q = Q; scale = 1; lights.fit();
    flash.castShadow = Q.shadows > 0; if (Q.shadows) { flash.shadow.mapSize.set(Q.shadows, Q.shadows); if (flash.shadow.map) { flash.shadow.map.dispose(); flash.shadow.map = null; } }
    for (const t of cache.values()) { t.anisotropy = Q.aniso; t.needsUpdate = !!t.image; }
    if (camera.aspect !== camera.aspect) camera.aspect = 1;
    resize(); for (const f of engine.onQuality) try { f(q, Q); } catch (e) { console.error(e); }
    if (engine.post && engine.post.setQuality) engine.post.setQuality(q, Q);
    if (live) warm();
  }
  // 셰이더를 한꺼번에 병렬로 컴파일해 둔다. 끝날 때까지 새로 그리지 않는다 (하나씩 그리며 컴파일하면 수십 초씩 멈춘다).
  let ready = false, warming = 0;
  async function warm(sc = scene, cam = camera) {
    const id = ++warming, prev = renderer.getRenderTarget(), t0 = performance.now(); lights.update();
    try {
      if (engine.post && Q.post > 0 && engine.post.sceneTarget) renderer.setRenderTarget(engine.post.sceneTarget);
      const hid = []; sc.traverse(o => { if (Array.isArray(o.material) && o.material.some(q => !q.visible)) { hid.push([o, o.material]); o.material = o.material.filter(q => q.visible); } });   // 안 보이는 외곽선은 컴파일하지 않는다
      const p = renderer.compileAsync(sc, cam); for (const [o, q] of hid) o.material = q; renderer.setRenderTarget(prev);
      await Promise.race([p, new Promise(r => setTimeout(r, 60000))]);
    } catch (e) { renderer.setRenderTarget(prev); console.warn('[warm]', e); }
    if (id === warming) warming = 0; ready = true; engine.warmMs = Math.round(performance.now() - t0);
  }
  // 프레임이 계속 느리면 해상도를 조금씩 낮춘다
  let slowT = 0, fastT = 0;
  function govern(dt) { if (dt > 1 / 26) { slowT += dt; fastT = 0; if (slowT > 2.5 && scale > 0.55) { scale = Math.max(0.55, scale - 0.12); slowT = 0; resize(); } } else { slowT = Math.max(0, slowT - dt); if (dt < 1 / 55) { fastT += dt; if (fastT > 6 && scale < 1) { scale = Math.min(1, scale + 0.08); fastT = 0; resize(); } } else fastT = 0; } }

  // 중복 프레임을 GPU에 계속 쌓지 않는다. 대사와 조작은 다음 화면을 기다리지 않는다.
  const gl=renderer.getContext();
  let fence=null, lastPaint=0;
  function canPaint(){
    const now=performance.now();
    if(soft && now-lastPaint<115)return false;
    if(fence){
      const result=gl.clientWaitSync(fence,0,0);
      if(result===gl.TIMEOUT_EXPIRED && now-lastPaint<1800)return false;
      gl.deleteSync(fence);fence=null;
    }
    lastPaint=now;return true;
  }
  const engine = {
    THREE, renderer, scene, camera, uniforms, flash, hemi, lights, tex, bakeMaterial, bakeLights, M, soft,
    quality, Q, onQuality: [], post: null, alt: null,
    heightAt: () => 0,           // world.js 가 바꿔 끼운다: (x,z) → 바닥 높이(월드 단위)
    setQuality, resize, warm,
    get size() { return { w: vw, h: vh }; },
    render(dt) {
      if (warming || !canPaint()) return;
      uniforms.uTime.value += dt; lights.update(); govern(dt);
      // engine.alt = { scene, camera } 가 있으면 본 장면 대신 그것을 그린다 (엔딩 장면)
      if (engine.post && Q.post > 0) engine.post.render(dt); else if (engine.alt) renderer.render(engine.alt.scene, engine.alt.camera); else renderer.render(scene, camera);
      if(gl.fenceSync)fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    },
  };
  addEventListener('resize', resize); setQuality(quality);
  return engine;
}
