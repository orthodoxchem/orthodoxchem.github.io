// 공용 상수. data.js 와 sim.js 는 일반 <script> 로 먼저 읽히고(전역 const), 여기서 모듈용으로 묶어 내보낸다.
/* global Sim, W, H, T, SOLID, OPAQUE, NOTHROW, PREP, ZONES, CLUBS, ITEMS, STONES, SITS, CAUSES, NOTES, QUIZ, NAMES, LINES */
export const G = { Sim, W, H, T, SOLID, OPAQUE, NOTHROW, PREP, ZONES, CLUBS, ITEMS, STONES, SITS, CAUSES, NOTES, QUIZ, NAMES, LINES };
registerPowers(G);
export const M = 4 / 3;            // 1 m = M 월드 단위 (1 월드 단위 = 시뮬레이션 1칸 = 0.75 m)
export const m = v => v * M;       // 미터 → 월드 단위
export const EYE = 1.5;            // 플레이어 눈높이 (m)
export const MAP_SEED = 30;        // 지도는 늘 같은 씨앗으로 만든다 (월드는 한 번만 짓는다)
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const at = (x, y) => (y | 0) * W + (x | 0);
// 결정적 해시 (칸마다 다른 무작위 값). 0..1
export const hash = (x, y = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('t30.' + k)); return v ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('t30.' + k, JSON.stringify(v)); } catch { } } };
import { registerPowers } from './powers.js';
