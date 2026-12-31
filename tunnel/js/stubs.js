// 임시 모듈: 진짜 모듈이 없거나 깨졌을 때 게임이 계속 돌게 한다. 각 담당이 js/world.js, js/chars.js, js/fx.js, js/ui.js, js/audio.js, js/post.js 를 새로 써서 대신한다.
import { THREE } from './lib.js';
import { G, M, m } from './const.js';

export async function createWorld(engine, sim) {
  const { W, H, T, SOLID } = G, g = new THREE.Group(); engine.scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, H, W, H).rotateX(-Math.PI / 2).translate(W / 2, 0, H / 2), new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: .9 })); floor.receiveShadow = true; g.add(floor);
  const hgt = { [T.ROCK]: 6, [T.WALL]: 4, [T.HULL]: 3.2, [T.SEAT]: 1.1, [T.RUBBLE]: 1, [T.WINDOW]: 1.2 }, col = { [T.ROCK]: 0x2c2a28, [T.WALL]: 0x6a6a66, [T.HULL]: 0xb9b6ac, [T.SEAT]: 0x23335a, [T.RUBBLE]: 0x4a4641, [T.WINDOW]: 0x8fb3c4 };
  const list = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = sim.t[y * W + x]; if (SOLID[t]) list.push([x, y, t]); }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .85 }), list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach(([x, y, t], i) => { o.position.set(x + .5, hgt[t] / 2, y + .5); o.scale.set(1, hgt[t], 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(col[t])); }); im.castShadow = im.receiveShadow = true; g.add(im);
  for (let x = 8; x < W; x += 12) engine.lights.add({ x, y: 4, z: 10, color: 0xffb070, intensity: 14, distance: 16, kind: 'static' });
  return { heightAt: () => 0, update() { }, dispose() { engine.scene.remove(g); } };
}

export async function createChars(engine, sim) {
  let S = sim; const g = new THREE.Group(); engine.scene.add(g);
  const geo = new THREE.CapsuleGeometry(.28 * M, 1.0 * M, 4, 10).translate(0, .8 * M, 0), list = [];
  for (let i = 0; i < 30; i++) { const b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(i / 30, .5, .55), roughness: .7 })); b.castShadow = true; g.add(b); list.push(b); }
  return {
    update(dt, ctx) { for (let i = 0; i < 30; i++) { const e = S.ents[i], b = list[i]; b.visible = i > 0; b.position.set(e.x, engine.heightAt(e.x, e.y), e.y); b.rotation.z = e.alive ? 0 : Math.PI / 2; if (!e.alive) b.position.y += .3; } },
    onEvent() { }, headPos(id, out) { const e = S.ents[id]; out.set(e.x, engine.heightAt(e.x, e.y) + m(1.7), e.y); return e.alive; }, handPos(id, out) { const e = S.ents[id]; out.set(e.x, engine.heightAt(e.x, e.y) + m(1.1), e.y); return e.alive; },
    setQuality() { }, reset(s) { S = s; }, dispose() { engine.scene.remove(g); },
  };
}

export async function createFx(engine, sim) { return { update() { }, onEvent() { }, reset() { }, dispose() { } }; }
export async function createAudio() { return { unlock() { }, update() { }, onEvent() { }, play() { }, setMute() { }, dispose() { } }; }
export async function createPost() { return null; }

export async function createUI(root, api) {
  const el = (t, s, css) => { const e = document.createElement(t); if (s != null) e.textContent = s; if (css) e.style.cssText = css; return e; };
  const box = el('div', null, 'position:absolute;inset:0;display:grid;place-items:center;color:#fff;font:16px sans-serif;text-align:center;pointer-events:none');
  const mid = el('div', null, 'pointer-events:auto;background:rgba(0,0,0,.6);padding:20px 28px;border-radius:10px;max-width:90vw'), hud = el('div', null, 'position:absolute;left:12px;top:10px;color:#fff;font:14px monospace;white-space:pre;text-shadow:0 1px 2px #000'), nar = el('div', null, 'position:absolute;left:0;right:0;bottom:18%;text-align:center;color:#fff;font:600 18px sans-serif;text-shadow:0 2px 6px #000');
  box.append(mid); root.append(box, hud, nar); let narT = 0;
  const btn = (s, f) => { const b = el('button', s, 'font:600 18px sans-serif;padding:10px 22px;margin:8px'); b.onclick = f; return b; };
  const show = (...kids) => { mid.replaceChildren(...kids); box.style.display = kids.length ? 'grid' : 'none'; };
  const ui = {
    input: { mx: 0, my: 0, lookX: 0, lookY: 0, atk: false, use: -1, pow: false, interact: false, pause: false },
    loading(f, label) { show(el('div', `불러오는 중 ${Math.round(f * 100)}% ${label || ''}`)); },
    showTitle() { show(el('h1', '터널 30'), el('p', '임시 화면'), btn('시작', () => api.start({ club: 'chem' }))); },
    startMatch() { show(); }, setPaused(v) { v ? show(el('p', '멈춤'), btn('계속', () => api.resume())) : show(); },
    update(dt, ctx) { const s = ctx.sim, me = s.me; hud.textContent = `HP ${Math.ceil(me.hp)}  남은 ${s.alive()}명  ${s.time.toFixed(0)}s\n돌 ${me.stone || '-'}  ` + me.inv.map((v, i) => `${i + 1}:${v ? v.id + '×' + v.n : '-'}`).join(' '); if (narT > 0 && (narT -= dt) <= 0) nar.textContent = ''; },
    onEvent() { }, narr(h, s, t = 4) { nar.textContent = h + ' ' + s; narT = t; }, prompt() { }, hurt() { }, flashWhite() { },
    quizOpen: false, quiz(q, opts, cb) { ui.quizOpen = true; show(el('p', q), ...opts.map((o, i) => btn(`${i + 1}. ${o}`, () => { ui.closeQuiz(); cb(i); }))); }, closeQuiz() { ui.quizOpen = false; show(); },
    result(d) { show(el('h2', d.win ? '환기구 밖' : `${d.rank}등`), el('p', d.text || ''), btn('다시', () => api.restart()), btn('처음으로', () => api.toTitle())); },
    dispose() { root.replaceChildren(); },
  };
  return ui;
}
