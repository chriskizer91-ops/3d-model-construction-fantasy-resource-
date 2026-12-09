// THE WILDS — rolling hills, a long wall that follows the ground over them, woods, a lonely farm and a witch's hut.
// The ground is one height function; the wall, towers, huts and trees all stand on it.
import { STD } from './pieces.js';

const gauss = (dx, dz, s) => Math.exp(-(dx * dx + dz * dz) / (2 * s * s));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function hills(x, z) {
  let h = 9 * gauss(x + 60, z - 5, 30) + 12 * gauss(x - 30, z + 12, 26) + 7 * gauss(x - 92, z - 22, 22) + 6 * gauss(x + 102, z + 38, 26)
    + 5 * gauss(x - 50, z - 62, 22) + 4 * gauss(x + 40, z + 70, 24)
    + 1.6 * (Math.sin(x * 0.07 + 1) * Math.cos(z * 0.06) + 1) + 0.6 * Math.sin(x * 0.21 + z * 0.17);
  return h * (1 - smooth(110, 150, Math.hypot(x, z)));
}
// the wall's path: an easy S across the land, a joint every 14 m; towers where the line runs straight
const PATH = [];
for (let i = 0; i <= 16; i++) { const x = -112 + i * 14; PATH.push({ x, z: 26 * Math.sin(x / 55) - 8 }); }
const TOWER_AT = [4, 9, 13];
for (const i of TOWER_AT) { PATH[i].z = (PATH[i - 1].z + PATH[i + 1].z) / 2; PATH[i].tower = true; }
export const FARM = { x: -46, z: -58, rot: 20 }, WITCH = { x: 58, z: 52, rot: 200 };
// flat pads: towers, the farmstead, the witch's hut (the ground blends smoothly into each)
const PADS = [...TOWER_AT.map((i) => ({ x: PATH[i].x, z: PATH[i].z, r: 6.5 })), { x: FARM.x, z: FARM.z, r: 15 }, { x: WITCH.x, z: WITCH.z, r: 13 }];
for (const p of PADS) p.h = hills(p.x, p.z);
export function ground(x, z) {
  let h = hills(x, z);
  for (const p of PADS) { const m = 1 - smooth(p.r, p.r + 9, Math.hypot(x - p.x, z - p.z)); h = h * (1 - m) + p.h * m; }
  return h;
}
export const wallPoints = () => PATH.map((p) => ({ ...p, y: ground(p.x, p.z) }));
const distToWall = (x, z) => {
  let best = 1e9;
  for (let i = 0; i < PATH.length - 1; i++) {
    const a = PATH[i], b = PATH[i + 1], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - a.x - t * dx, z - a.z - t * dz));
  }
  return best;
};
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const D = Math.PI / 180;
export function wildsPlan(towers) {
  const P = [], put = (piece, x, z, rotDeg = 0, s = 1, y = null) => P.push({ piece, x, z, y: y ?? ground(x, z), r: rotDeg * D, s });
  for (const t of towers) { P.push({ piece: 'tower', x: t.x, z: t.z, y: t.y, r: t.r, s: 1 }); P.push({ piece: 'tower_footing', x: t.x, z: t.z, y: t.y, r: t.r, s: 1 }); }
  put('hut_farm', FARM.x, FARM.z, FARM.rot, 1, PADS[3].h); put('hut_witch', WITCH.x, WITCH.z, WITCH.rot, 1, PADS[4].h);
  // the woods: clear of the wall, the farm and its fields, thicker and darker round the witch
  const r = rng(77); let n = 0;
  for (let k = 0; k < 1400 && n < 190; k++) {
    const x = (r() * 2 - 1) * 118, z = (r() * 2 - 1) * 118;
    if (Math.hypot(x, z) > 118 || distToWall(x, z) < 10 || Math.hypot(x - FARM.x, z - FARM.z) < 24 || Math.hypot(x - WITCH.x, z - WITCH.z) < 9) continue;
    if (Math.hypot(x, z - 40) < 7) continue;                                       // keep the path to the tower door open
    const nearWitch = Math.hypot(x - WITCH.x, z - WITCH.z) < 34, q = r();
    if (Math.hypot(x - (WITCH.x - 5), z - (WITCH.z - 13)) < 9) continue;          // the way in to the witch's door stays clear
    const kind = nearWitch ? (q < 0.45 ? 'tree_dead' : 'tree_pine') : q < 0.5 ? 'tree_oak' : q < 0.92 ? 'tree_pine' : 'tree_dead';
    if (!nearWitch && r() < 0.35 && distToWall(x, z) < 22) continue;              // thinner near the wall
    put(kind, x, z, r() * 360, 0.8 + r() * 0.5); n++;
  }
  // a couple of extra oaks shading the farm, dead trees leaning over the witch's clearing
  for (const [dx, dz] of [[-17, -6], [15, -12], [-9, 16]]) put('tree_oak', FARM.x + dx, FARM.z + dz, dx * 7, 1.15);
  for (const [dx, dz] of [[-10, -1], [9, 5], [-6, 10], [11, 9]]) put('tree_dead', WITCH.x + dx, WITCH.z + dz, dx * 11, 1.2);
  return P;
}
export { STD };
