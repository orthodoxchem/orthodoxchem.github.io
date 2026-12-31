// 시험용 자동 조작: 이야기의 목표(story.goal)를 따라가며 퀘스트를 푼다. (?auto=1, 또는 Node 시험)
import { G } from './const.js';
export function createAuto() {
  const A = { t: 0, path: null, pi: 0, cd: 0, stuck: 0, lx: 0, ly: 0, log: [] };
  A.input = (dt, inp, view, story, sim) => {
    const me = sim.me; inp.mx = inp.my = 0; inp.use = -1; inp.pow = false; inp.aimed = true; A.cd -= dt;
    inp.ax = me.x + Math.cos(view.yaw) * 3; inp.ay = me.y + Math.sin(view.yaw) * 3;
    if (story.lock) return; const g = story.goal; if (!g) return;
    const gx = g.ent ? g.ent.x : g.x, gy = g.ent ? g.ent.y : g.y, d = Math.hypot(gx - me.x, gy - me.y), act = g.act;
    // 패거리: 가진 것을 던진다
    if (act === 'fight') { const f = sim.ents.filter(e => e.foe && !e.down).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]; if (f && A.cd <= 0) { view.yaw = Math.atan2(f.y - me.y, f.x - me.x); inp.ax = f.x; inp.ay = f.y; const k = ['stick', 'bball', 'base', 'bottle', 'comp', 'ruler', 'pen'].map(id => sim.has(me, id)).find(i => i >= 0); if (k != null && k >= 0) { const it = me.inv[k].id, fd = Math.hypot(f.x - me.x, f.y - me.y); if (it !== 'stick' || fd < 2.3) { inp.use = k; A.cd = .8; } } } if (!f || Math.hypot(f.x - me.x, f.y - me.y) > 2) return; }
    // 레일과 젖은 바닥에서는 뜬다
    const look = (k) => { const x = me.x + Math.cos(A.dir || 0) * k, y = me.y + Math.sin(A.dir || 0) * k; return sim.haz[(y | 0) * G.W + (x | 0)]; };
    if (d < 1.35 && (act === 'interact' || act === 'pal') || (act === 'interact' && story.hud.hot && story.hud.hot.near && d < 2)) {
      if (A.cd <= 0) { A.cd = .5; if (act === 'pal') story.pal(); else { const h = story.hud.hot; if (h) view.yaw = Math.atan2(h.z - me.y, h.x - me.x); view.dirX = Math.cos(view.yaw); view.dirZ = Math.sin(view.yaw); story.interact(); } } if (d < .7) return;
    }
    A.t -= dt; if (A.t <= 0 || !A.path) { A.t = .5; A.path = sim.findPath(me.x, me.y, gx, gy, act === 'float' ? null : me, 6000); A.pi = 1; }
    const p = A.path; if (!p || A.pi >= p.length) return; let [x, y] = p[A.pi]; if (Math.hypot(x - me.x, y - me.y) < .3) { A.pi++; if (A.pi >= p.length) return; [x, y] = p[A.pi]; }
    A.dir = Math.atan2(y - me.y, x - me.x); const hz = look(.9) || look(.45), on = sim.haz[(me.y | 0) * G.W + (me.x | 0)];
    if (hz && !on && !sim.floating(me)) { if (me.stone === 'float' && me.scd <= 0) inp.pow = true; else return; }
    if (sim.floating(me) && me.act < .5 && hz && !on) return;
    inp.mx = Math.cos(A.dir); inp.my = Math.sin(A.dir); view.yaw = A.dir; view.dirX = inp.mx; view.dirZ = inp.my; inp.ax = me.x + inp.mx * 3; inp.ay = me.y + inp.my * 3;
  };
  return A;
}
