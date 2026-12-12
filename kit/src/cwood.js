// THE COLOSSUS WOOD — the whole map at spot B of the Aethermoor map (atlas 1092, 942: between Northwood and Dawnroost),
// on the map's own ground: its hills (to 213 m above the river), its river along the south and west, its forest.
//   The Colossus stands in the middle, in a clearing on the gentle ground east of the knoll.
//   Round it, a hexagon of Corrupted Old Growth (to 400 m), round that a hexagon of Old Growth (to 760 m).
//   Two towns, where the woods give way: the Fallen Crown in the west on the slope above the river (the great altar at its
//   gate), the castle and the walled village in the east on the broad bench (the domed altar between them).
//   Two roads from the towns meet at the foot of the Colossus's stair vine. The ten epic altars are out in the land.
// World axes: x east, z south, metres from the middle; heights in metres above the lowest point of the play area.
import { CWD } from './cwood_data.js';
import * as RU from './ruins.js';

export const PLAY = [-1200, 1200, -900, 900];      // the land you walk
export const EXTENT = [-1700, 1700, -1400, 1400];   // the ground goes on this far (the map's real land), then fog
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- the map's own ground ------------------------------------------------------------------------------------------
const b64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const NX = CWD.nx, NZ = CWD.nz, ST = CWD.step, GX = CWD.x0, GZ = CWD.z0;
const RAW = new Float32Array(new Int16Array(b64(CWD.h).buffer).length); { const h16 = new Int16Array(b64(CWD.h).buffer); for (let i = 0; i < h16.length; i++) RAW[i] = h16[i] / 10; }
const KIND = b64(CWD.kind);
export const BASE = CWD.base;          // metres above the sea of the play area's lowest point
function grid(F, x, z) {
  const fx = Math.max(0, Math.min(NX - 1.001, (x - GX) / ST)), fz = Math.max(0, Math.min(NZ - 1.001, (z - GZ) / ST)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * NX + i;
  return (F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + NX] * (1 - u) + F[k + NX + 1] * u) * v;
}
export const raw = (x, z) => grid(RAW, x, z);
export function kindAt(x, z) { const i = Math.round((x - GX) / ST), j = Math.round((z - GZ) / ST); return (i < 0 || j < 0 || i >= NX || j >= NZ) ? 3 : KIND[j * NX + i]; }

// ---- the river: the map's river line, a channel 34 m wide cut along it, its water running west ----------------------
export const RIVER_W = 34;
export const RIVER = CWD.river.map(([x, z]) => ({ x, z }));
{ // the water's height: the lowest ground near each point of the line, never rising downstream (west), a little below
  const L = RIVER.map((p) => { let m = 1e9; for (let a = 0; a < 6.28; a += 0.785) for (const d of [0, 12, 24]) m = Math.min(m, raw(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d)); return m; });
  for (let i = L.length - 2; i >= 0; i--) L[i] = Math.min(L[i], L[i + 1]);
  RIVER.forEach((p, i) => { p.level = L[i] - 0.6; });
  RIVER.forEach((p, i) => { const n = RIVER[Math.min(RIVER.length - 1, i + 1)], m = RIVER[Math.max(0, i - 1)], dx = n.x - m.x, dz = n.z - m.z, l = Math.hypot(dx, dz) || 1; p.nx = -dz / l; p.nz = dx / l; });   // p.n: to the river's left (north)
}
function nearestOn(line, x, z) {   // distance to a polyline, where on it, and the parameter
  let best = { d: 1e9, i: 0, t: 0 };
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], ex = b.x - a.x, ez = b.z - a.z, L2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / L2)), px = a.x + ex * t, pz = a.z + ez * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, i, t, x: px, z: pz };
  }
  return best;
}
export const riverLevelAt = (q) => RIVER[q.i].level * (1 - q.t) + RIVER[Math.min(RIVER.length - 1, q.i + 1)].level * q.t;
// a 10 m grid of the river's distance and level, so the ground can be asked for quickly
// (each segment of a line marks only the cells near it, so this is quick)
function rasterLine(line, reach, D, V, val) {
  for (let s = 0; s < line.length - 1; s++) {
    const a = line[s], b = line[s + 1], ex = b.x - a.x, ez = b.z - a.z, L2 = ex * ex + ez * ez || 1;
    const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - reach - GX) / ST)), i1 = Math.min(NX - 1, Math.ceil((Math.max(a.x, b.x) + reach - GX) / ST));
    const j0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - reach - GZ) / ST)), j1 = Math.min(NZ - 1, Math.ceil((Math.max(a.z, b.z) + reach - GZ) / ST));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = GX + i * ST, z = GZ + j * ST, t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / L2)), d = Math.hypot(x - a.x - ex * t, z - a.z - ez * t), k = j * NX + i;
      if (d < D[k]) { D[k] = d; V[k] = val(s, t); }
    }
  }
}
const RD = new Float32Array(NX * NZ).fill(1e4), RL = new Float32Array(NX * NZ);
rasterLine(RIVER, 140, RD, RL, (s, t) => RIVER[s].level * (1 - t) + RIVER[s + 1].level * t);
export const riverDist = (x, z) => grid(RD, x, z);
export function riverShape(x, z, h) {
  const d = grid(RD, x, z); if (d > RIVER_W / 2 + 60) return h;
  const L = grid(RL, x, z), half = RIVER_W / 2;
  if (d < half) return L - 0.4 - 2.2 * (1 - (d / half) ** 2);                                  // the channel under the water
  return Math.max(L + 0.35, L + 0.35 + (h - L - 0.35) * smooth(half, half + 60, d));            // its banks
}

// ---- the Colossus and the two hexagons of forest round it ------------------------------------------------------------
export const COL = { x: 100, z: -120 };
export const R_BLIGHT = 400, R_OLD = 760;
export function hexd(x, z) {   // distance from the Colossus measured in a hexagon (a corner of it is at this distance)
  const dx = x - COL.x, dz = z - COL.z; let m = 0;
  for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; m = Math.max(m, Math.abs(dx * Math.cos(a) + dz * Math.sin(a))); }
  return m / Math.cos(Math.PI / 6);
}
const wobble = (x, z) => (vnoise(x / 120 + 7, z / 120 - 3) - 0.5) * 110 + (vnoise(x / 40, z / 40) - 0.5) * 30;
export const corruption = (x, z) => 1 - smooth(R_BLIGHT - 110, R_BLIGHT + 20, hexd(x, z) + wobble(x, z));
export const oldGrowth = (x, z) => 1 - smooth(R_OLD - 40, R_OLD + 40, hexd(x, z) + wobble(x + 500, z));

// ---- the towns: the kit's own scenes set down whole, each on its own level ground -----------------------------------
// rect: the scene's own square [minX, maxX, minZ, maxZ]; rot turns it (its own +z, its front, faces that way)
export const TOWNS = [
  { key: 'ruins', name: 'The Fallen Crown', x: -930, z: -430, rot: Math.PI / 2, rect: [-180, 180, -180, 180], own: true, sceneGround: RU.ground, flatR: 120 },
  { key: 'castle', name: 'The Castle', x: 905, z: -20, rot: -Math.PI / 2, rect: [-40, 40, -48, 8], own: false, sceneGround: () => 0 },
  { key: 'village', name: 'The Village', x: 905, z: 135, rot: -Math.PI / 2, rect: [-52, 52, -48, 8], own: false, sceneGround: () => 0 },
];
for (const T of TOWNS) { T.c = Math.cos(T.rot); T.s = Math.sin(T.rot); }
export const toWorld = (T, lx, lz) => [T.x + lx * T.c + lz * T.s, T.z - lx * T.s + lz * T.c];
export const toLocal = (T, x, z) => { const dx = x - T.x, dz = z - T.z; return [dx * T.c - dz * T.s, dx * T.s + dz * T.c]; };
export function distToTown(T, x, z) { const [lx, lz] = toLocal(T, x, z), [a, b, c, d] = T.rect; return Math.hypot(lx - Math.max(a, Math.min(b, lx)), lz - Math.max(c, Math.min(d, lz))); }
export function townBox(T, m = 0) { const [a, b, c, d] = T.rect, P = [[a, c], [a, d], [b, c], [b, d]].map(([x, z]) => toWorld(T, x, z));
  return [Math.min(...P.map((p) => p[0])) - m, Math.max(...P.map((p) => p[0])) + m, Math.min(...P.map((p) => p[1])) - m, Math.max(...P.map((p) => p[1])) + m]; }
for (const T of TOWNS) { let s = 0, n = 0; const [a, b, c, d] = T.rect; for (let lx = a; lx <= b; lx += 20) for (let lz = c; lz <= d; lz += 20) { const [x, z] = toWorld(T, lx, lz); s += raw(x, z); n++; } T.y = s / n; T.box = townBox(T); }
TOWNS[2].y = TOWNS[1].y;   // the castle and the village share one level

// ---- the altars: the kit's four, and the ten epic altars ------------------------------------------------------------
const riverSpot = (x, off) => { const q = nearestOn(RIVER, x, RIVER.reduce((a, p) => (Math.abs(p.x - x) < Math.abs(a.x - x) ? p : a)).z), P = RIVER[q.i]; return { x: q.x + P.nx * off, z: q.z + P.nz * off, face: Math.atan2(-P.nx, -P.nz) }; };
// facing: the altar's front (its +z) turned toward that point
const toward = (A, tx, tz) => { A.rot = Math.atan2(tx - A.x, tz - A.z); return A; };
export const KIT_ALTARS = [
  toward({ piece: 'altar_great', x: -745, z: -492, pad: [24, 46] }, -745, -430),
  toward({ piece: 'altar_dome', x: 815, z: 60, pad: [24, 46] }, 600, 40),
  toward({ piece: 'altar_grove', x: 600, z: -470, pad: [30, 58] }, 460, -260),
  toward({ piece: 'altar_blight', x: -150, z: 70, pad: [30, 58] }, -60, -40),
];
export const EPIC_SPOTS = [
  { id: 1, ...riverSpot(640, -48), why: 'on the north bank of the river, in a meadow' },
  { id: 2, ...riverSpot(-560, -44), why: 'beside the river where it widens' },
  toward({ id: 3, x: 705, z: 48, why: 'beside the east road, outside the town' }, 705, 10),
  toward({ id: 4, x: -420, z: -640, why: 'among the dead giants in the north-west of the Old Growth' }, -300, -500),
  toward({ id: 5, x: 200, z: -830, why: 'on the high hill to the north, the highest ground of the map' }, 140, -500),
  toward({ id: 6, x: 260, z: 800, why: 'over the river, at the edge of the farmland to the south' }, 260, 600),
  toward({ id: 7, x: -1110, z: -760, why: 'on the cold hill in the north-west' }, -900, -500),
  { id: 8, ...riverSpot(-300, -46), why: 'on the bank where the river bends' },
  toward({ id: 9, x: 120, z: -420, why: 'in the corrupted wood north of the Colossus' }, 100, -120),
  { id: 10, ...riverSpot(990, 0), why: 'in the river\'s shallows in the east, half drowned' },
];
for (const A of EPIC_SPOTS) if (A.face !== undefined) A.rot = A.face + (A.id === 10 ? 0 : Math.PI);   // the river altars face the water
for (const A of EPIC_SPOTS) A.pad = A.id === 10 ? [0, 0] : [16, 34];

// ---- the roads: from each town to the foot of the Colossus's stair vine ---------------------------------------------
const catmull = (C, step = 6) => { const P = []; for (let i = 0; i < C.length - 1; i++) { const p0 = C[Math.max(0, i - 1)], p1 = C[i], p2 = C[i + 1], p3 = C[Math.min(C.length - 1, i + 2)], L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = Math.max(1, Math.ceil(L / step));
  for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); P.push({ x: f(p0[0], p1[0], p2[0], p3[0]), z: f(p0[1], p1[1], p2[1], p3[1]) }); } }
  P.push({ x: C[C.length - 1][0], z: C[C.length - 1][1] }); return P; };
export const STAIR_FOOT = { x: COL.x - 4, z: COL.z + 82 };
export const ROADS = [
  { name: 'The west road', w: 4.4, pts: catmull([[-834, -430], [-760, -432], [-660, -375], [-520, -295], [-360, -205], [-200, -115], [-40, -55], [STAIR_FOOT.x - 30, STAIR_FOOT.z + 6], [STAIR_FOOT.x, STAIR_FOOT.z]]) },
  { name: 'The east road', w: 4.4, pts: catmull([[890, -20], [800, 8], [650, 10], [500, 0], [340, -10], [200, -20], [STAIR_FOOT.x + 30, STAIR_FOOT.z + 6], [STAIR_FOOT.x, STAIR_FOOT.z]]) },
  { name: 'The river path', w: 3.0, pts: catmull([[650, 10], [655, 140], [660, 300], EPIC_SPOTS[0] ? [EPIC_SPOTS[0].x, EPIC_SPOTS[0].z - 14] : [640, 480]]) },
];
// each road's height: the ground along it, smoothed so the road runs in long easy grades
const preRoad = (x, z) => riverShape(x, z, raw(x, z));
for (const R of ROADS) { const h = R.pts.map((p) => preRoad(p.x, p.z)), n = 10; R.pts.forEach((p, i) => { let s = 0, c = 0; for (let k = -n; k <= n; k++) { const j = Math.max(0, Math.min(h.length - 1, i + k)); s += h[j]; c++; } p.y = s / c; }); }
const RDD = new Float32Array(NX * NZ).fill(1e4), RDY = new Float32Array(NX * NZ);
for (const R of ROADS) rasterLine(R.pts, 30, RDD, RDY, (s, t) => R.pts[s].y * (1 - t) + R.pts[s + 1].y * t);
export const roadDist = (x, z) => grid(RDD, x, z);

// ---- the ground: the map's land, the river cut in, the roads laid, level pads for the Colossus, towns and altars -----
const pads = [];
export function padH(x, z, r) { let s = 0, n = 0; for (let a = 0; a < 6.28; a += 0.5) for (const d of [0, r * 0.5, r]) { s += preRoad(x + Math.cos(a) * d, z + Math.sin(a) * d); n++; } return s / n; }
COL.y = padH(COL.x, COL.z, 120); pads.push({ x: COL.x, z: COL.z, r0: 150, r1: 300, y: COL.y });
for (const A of KIT_ALTARS) { A.y = padH(A.x, A.z, A.pad[0]); pads.push({ x: A.x, z: A.z, r0: A.pad[0], r1: A.pad[1], y: A.y }); }
for (const A of EPIC_SPOTS) { if (A.id === 10) { A.y = grid(RL, A.x, A.z) + 0.15; continue; } A.y = padH(A.x, A.z, 14); pads.push({ x: A.x, z: A.z, r0: A.pad[0], r1: A.pad[1], y: A.y }); }
const fine = (x, z) => (vnoise(x / 23, z / 23) - 0.5) * 2.4 + (vnoise(x / 7 + 9, z / 7) - 0.5) * 0.5;
export function groundRaw(x, z) {   // before the towns
  let h = preRoad(x, z) + fine(x, z) * smooth(RIVER_W / 2, RIVER_W / 2 + 20, grid(RD, x, z));
  const rd = grid(RDD, x, z); if (rd < 16) h = h + (grid(RDY, x, z) - h) * (1 - smooth(3.2, 15, rd));
  for (const P of pads) { const d = Math.hypot(x - P.x, z - P.z); if (d < P.r1) h = h + (P.y - h) * (1 - smooth(P.r0, P.r1, d)); }
  return h;
}
export function ground(x, z) {
  let h = groundRaw(x, z);
  for (const T of TOWNS) {
    const d = distToTown(T, x, z); if (d > 70) continue;
    const [lx, lz] = toLocal(T, x, z), [a, b, c, e] = T.rect, cx = Math.max(a, Math.min(b, lx)), cz = Math.max(c, Math.min(e, lz));
    const own = T.y + T.sceneGround(cx, cz) - (T.own ? 0.35 : 0.03);
    h = h + (own - h) * (1 - smooth(0, 70, d));
  }
  return h;
}
export const insideTown = (x, z) => TOWNS.find((T) => T.own && distToTown(T, x, z) === 0) || null;
// the ground's colour (a multiplier on the moss texture): forest floor, meadow, corrupted ground, river banks
export function tint(x, z) {
  const k = kindAt(x, z), cu = corruption(x, z), meadow = (k === 5 || k === 6) ? 1 : 0;
  // round each town the ground lightens to match the town's own (the Fallen Crown brings its own pale ground)
  const town = Math.max(...TOWNS.map((T) => 1 - smooth(T.own ? 0 : 10, T.own ? 90 : 60, distToTown(T, x, z))));
  let t = meadow ? [0.98, 0.98, 0.9] : [0.74, 0.76, 0.7]; t = t.map((v) => v + (1 - v) * town);
  t = t.map((v, i) => v * (1 - cu) + [0.16, 0.08, 0.22][i] * cu);
  const rd = grid(RD, x, z); if (rd < RIVER_W / 2 + 10) { const m = 1 - smooth(RIVER_W / 2 - 4, RIVER_W / 2 + 10, rd); t = t.map((v, i) => v * (1 - m) + [0.95, 0.86, 0.7][i] * m); }
  return t;
}

// ---- what stands on it --------------------------------------------------------------------------------------------
const ROOM = { giant_sequoia: 22, giant_redwood: 15, giant_redwood_twin: 14, giant_oak: 24, giant_oak_wide: 34, giant_dead_oak: 18, giant_snag: 9, giant_stump: 12, giant_fallen: 18,
  blight_heart: 44, blight_giant: 24, blight_weeping: 26, blight_snag: 16, giant_mushroom: 16, giant_mushroom_cluster: 16, blight_crystals: 10 };
// how far each one reaches along the ground (crystal spreading out, a fallen trunk lying along) — roads keep this clear
const FOOT = { blight_crystals: 15, giant_mushroom_cluster: 17, giant_fallen: 29, blight_snag: 13, giant_stump: 12, blight_heart: 30 };
const pick = (mix, q) => { for (const [k, w] of mix) { if (q < w) return k; q -= w; } return mix[0][0]; };
const OLD = [['giant_redwood', 0.27], ['giant_sequoia', 0.07], ['giant_redwood_twin', 0.13], ['giant_oak', 0.14], ['giant_oak_wide', 0.06], ['giant_dead_oak', 0.12], ['giant_snag', 0.13], ['giant_stump', 0.04], ['giant_fallen', 0.04]];
export function plan() {
  const P = [], r = rng(20261211), D = Math.PI / 180;
  const put = (piece, x, z, rot, s = 1, y) => P.push({ piece, x, z, y: y ?? ground(x, z), r: rot, s });
  // a grid of what's been placed (40 m cells), so the forest can be thrown quickly
  const cells = new Map(), key = (i, j) => i * 10007 + j;
  const add = (x, z, room) => { const k = key(Math.floor(x / 40), Math.floor(z / 40)); (cells.get(k) || cells.set(k, []).get(k)).push({ x, z, room }); };
  const free = (x, z, room, f = 0.62) => { const i = Math.floor(x / 40), j = Math.floor(z / 40);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const q of cells.get(key(i + a, j + b)) || []) if (Math.hypot(q.x - x, q.z - z) < (q.room + room) * f) return false; return true; };
  const clearOf = (x, z, m) => riverDist(x, z) > RIVER_W / 2 + 6 + m && roadDist(x, z) > 5 + m && TOWNS.every((T) => distToTown(T, x, z) > 18 + m)
    && KIT_ALTARS.every((A) => Math.hypot(x - A.x, z - A.z) > A.pad[0] + 10 + m) && EPIC_SPOTS.every((A) => Math.hypot(x - A.x, z - A.z) > (A.id === 10 ? 58 : 24) + m)
    && Math.hypot(x - COL.x, z - COL.z) > 205 + m;
  // the landmarks
  put('blight_colossus', COL.x, COL.z, 0, 1, COL.y); add(COL.x, COL.z, 150);
  for (const A of KIT_ALTARS) { put(A.piece, A.x, A.z, A.rot, 1, A.y); add(A.x, A.z, A.pad[0] + 8); }
  // three Hearts on alternate corners of the corrupted hexagon, a little in from them
  for (let k = 0; k < 3; k++) { const a = k * 2 * Math.PI / 3 + Math.PI / 6, x = COL.x + Math.cos(a) * 300, z = COL.z + Math.sin(a) * 300;
    if (clearOf(x, z, 34)) { put('blight_heart', x, z, r() * 6.28, 1.3); add(x, z, 52); } }
  // the giants, thrown at random; what each is depends on where it stands
  const want = { blight: 280, old: 640, outer: 70 }, got = { blight: 0, old: 0, outer: 0 };
  for (let k = 0; k < 400000 && (got.blight < want.blight || got.old < want.old || got.outer < want.outer); k++) {
    const x = PLAY[0] + 15 + r() * (PLAY[1] - PLAY[0] - 30), z = PLAY[2] + 15 + r() * (PLAY[3] - PLAY[2] - 30), cu = corruption(x, z), og = oldGrowth(x, z), q = r();
    const zone = cu > 0.15 ? 'blight' : og > 0.5 ? 'old' : 'outer'; if (got[zone] >= want[zone]) continue;
    if (zone === 'outer' && (kindAt(x, z) === 5 || kindAt(x, z) === 6 || r() < 0.4)) continue;
    let kind;
    if (zone === 'blight') {
      if (cu > 0.72) kind = q < 0.36 ? 'blight_weeping' : q < 0.66 ? 'blight_giant' : q < 0.86 ? 'giant_mushroom' : q < 0.94 ? 'giant_mushroom_cluster' : 'blight_crystals';
      else if (cu > 0.4) kind = q < 0.3 ? 'blight_giant' : q < 0.48 ? 'blight_weeping' : q < 0.7 ? 'blight_snag' : q < 0.86 ? 'giant_mushroom' : 'giant_dead_oak';
      else kind = q < 0.35 ? 'blight_snag' : q < 0.55 ? 'giant_dead_oak' : q < 0.72 ? 'giant_snag' : q < 0.86 ? 'giant_redwood' : 'blight_giant';
    } else kind = zone === 'old' ? pick(OLD, q) : (q < 0.5 ? 'giant_redwood' : q < 0.75 ? 'giant_oak' : 'giant_dead_oak');
    const room = ROOM[kind];
    if (!clearOf(x, z, FOOT[kind] ?? room * 0.35) || !free(x, z, room)) continue;
    // a giant needs footing: not on the steepest slopes
    const sl = Math.abs(raw(x + 8, z) - raw(x - 8, z)) + Math.abs(raw(x, z + 8) - raw(x, z - 8)); if (sl > 14 && kind !== 'giant_snag') continue;
    put(kind, x, z, r() * 6.283, 0.85 + r() * 0.35, ground(x, z) - 0.15); add(x, z, room); got[zone]++;
  }
  // the ordinary forest: pines on the map's pine ground, oaks on its leafy ground, dead trees in the corruption;
  // thinner under the giants, none in the meadows
  const nSmall = { n: 0 };
  // (the forest goes on past the edge of the play area, thinning out over 300 m, so the map has no hard edge)
  const E = 300;
  for (let k = 0; k < 400000 && nSmall.n < 9000; k++) {
    const x = PLAY[0] - E + r() * (PLAY[1] - PLAY[0] + 2 * E), z = PLAY[2] - E + r() * (PLAY[3] - PLAY[2] + 2 * E), kd = kindAt(x, z), cu = corruption(x, z), og = oldGrowth(x, z);
    if (kd === 5 || kd === 6 || kd === 1 || kd === 2) continue;
    const out = Math.max(PLAY[0] - x, x - PLAY[1], PLAY[2] - z, z - PLAY[3], 0); if (out > 0 && r() > 1 - smooth(0, E, out) * 0.95) continue;
    if (cu > 0.85 || (og > 0.5 && r() < 0.55) || !clearOf(x, z, -2) || !free(x, z, 3, 0.45)) continue;
    const kind = cu > 0.35 || (cu > 0.05 && r() < cu * 2) ? 'tree_dead' : kd === 3 ? (r() < 0.82 ? 'tree_pine' : 'tree_oak') : (r() < 0.7 ? 'tree_oak' : 'tree_pine');
    put(kind, x, z, r() * 6.283, kind === 'tree_pine' ? 1.0 + r() * 0.9 : 0.85 + r() * 0.6, ground(x, z) - 0.05); add(x, z, 3); nSmall.n++;
  }
  return P;
}

// places to stand: [x, y, z, look-at x, look-at z]
export function spots() {
  const at = (x, z, tx, tz) => [x, ground(x, z), z, tx, tz];
  const W = ROADS[0].pts, E = ROADS[1].pts;
  return {
    cw_west: at(W[6].x, W[6].z, W[14].x, W[14].z),                                                   // on the west road, leaving the Fallen Crown
    cw_foot: at(STAIR_FOOT.x - 6, STAIR_FOOT.z + 26, COL.x, COL.z),                                    // where the roads meet, before the Colossus
    cw_east: at(E[4].x, E[4].z, E[12].x, E[12].z),                                                    // on the east road, leaving the castle
    cw_river: at(EPIC_SPOTS[0].x - 30, EPIC_SPOTS[0].z - 30, EPIC_SPOTS[0].x + 20, EPIC_SPOTS[0].z + 60),  // by the river
    cw_old: at(KIT_ALTARS[2].x + Math.sin(KIT_ALTARS[2].rot) * 30, KIT_ALTARS[2].z + Math.cos(KIT_ALTARS[2].rot) * 30, KIT_ALTARS[2].x, KIT_ALTARS[2].z),
    cw_blight: at(KIT_ALTARS[3].x + Math.sin(KIT_ALTARS[3].rot) * 30, KIT_ALTARS[3].z + Math.cos(KIT_ALTARS[3].rot) * 30, KIT_ALTARS[3].x, KIT_ALTARS[3].z),
  };
}
