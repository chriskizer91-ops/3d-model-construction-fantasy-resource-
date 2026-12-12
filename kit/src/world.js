// THE MAP — one walkable land joining the kit's scenes. Each scene keeps its own ground and pieces and is
// set down whole at a place on the map (turned to face the King's Road). Between them, a ground that blends
// from one scene's edge to the next, the King's Road with a lane to each scene's gate, and the ten epic altars
// beside the road. World axes: x east, z south, metres.
import * as RU from './ruins.js';
import * as FO from './forest.js';
import * as BW from './blightwood.js';
import * as CO from './colossus.js';
import { ground as wildsGround } from './wilds.js';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const corr = (cu) => [0.82 - 0.66 * cu, 0.82 - 0.74 * cu, 0.82 - 0.6 * cu];   // the corrupted scenes darken their own ground this way
// rect: [minX, maxX, minZ, maxZ] in the scene's own coordinates. own: the scene brings its own ground mesh.
export const REGIONS = [
  { key: 'colossus', name: 'The Colossus', x: -30, z: -370, rot: 0, rect: [-280, 280, -280, 280], ground: CO.ground, own: true, tint: (x, z) => corr(CO.corruption(x, z)) },
  { key: 'blight', name: 'Corrupted Old Growth', x: 500, z: -300, rot: 0, rect: [-210, 210, -210, 210], ground: BW.ground, own: true, tint: (x, z) => corr(BW.corruption(x, z)) },
  { key: 'ruins', name: 'The Fallen Crown', x: -520, z: -270, rot: 0, rect: [-180, 180, -180, 180], ground: RU.ground, own: true, tint: () => [1, 1, 1] },
  { key: 'forest', name: 'The Old Growth', x: 500, z: 240, rot: Math.PI, rect: [-210, 210, -210, 210], ground: FO.ground, own: true, tint: () => [0.82, 0.82, 0.82] },
  { key: 'wilds', name: 'The Wilds', x: -520, z: 200, rot: 0, rect: [-160, 160, -160, 160], ground: wildsGround, own: true, tint: () => [1, 1, 1] },
  { key: 'castle', name: 'The Castle', x: -150, z: 50, rot: Math.PI, rect: [-40, 40, -48, 8], ground: () => 0, own: false, tint: () => [1, 1, 1] },
  { key: 'village', name: 'The Village', x: 170, z: 50, rot: Math.PI, rect: [-52, 52, -48, 8], ground: () => 0, own: false, tint: () => [1, 1, 1] },
];
for (const R of REGIONS) { R.c = Math.cos(R.rot); R.s = Math.sin(R.rot); }
// scene coordinates ↔ map coordinates (three.js turn about y: world = (lx·c + lz·s, −lx·s + lz·c))
export const toWorld = (R, lx, lz) => [R.x + lx * R.c + lz * R.s, R.z - lx * R.s + lz * R.c];
export const toLocal = (R, x, z) => { const dx = x - R.x, dz = z - R.z; return [dx * R.c - dz * R.s, dx * R.s + dz * R.c]; };
export function worldBox(R, m = 0) {   // the scene's square on the map
  const [a, b, c, d] = R.rect, P = [[a, c], [a, d], [b, c], [b, d]].map(([x, z]) => toWorld(R, x, z));
  return [Math.min(...P.map((p) => p[0])) - m, Math.max(...P.map((p) => p[0])) + m, Math.min(...P.map((p) => p[1])) - m, Math.max(...P.map((p) => p[1])) + m];
}
for (const R of REGIONS) R.box = worldBox(R);
export function distToRegion(R, x, z) {
  const [lx, lz] = toLocal(R, x, z), [a, b, c, d] = R.rect;
  return Math.hypot(lx - Math.max(a, Math.min(b, lx)), lz - Math.max(c, Math.min(d, lz)));
}
export const PLAY = [-740, 740, -690, 490];         // the land you can walk; mountains rise beyond it
export const EXTENT = [-1060, 1060, -1000, 800];    // the ground mesh reaches this far (past it, fog)

// value noise for the hills between the scenes
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const hills = (x, z) => (vnoise(x / 90, z / 90) - 0.5) * 2 * 7 + (vnoise(x / 34 + 7, z / 34 - 3) - 0.5) * 2 * 2.2;

// the King's Road runs west–east along z ≈ 0; lanes run off it to each scene's gate
export const roadZ = (x) => 5 * Math.sin(x / 95) + 2 * Math.sin(x / 31 + 1);
export const ROAD_X = [-600, 600];
// lanes: from the road to the scene's edge where its own path begins (scene coords of that path's start)
export const LANES = [
  { key: 'colossus', at: [-20, 279] }, { key: 'blight', at: [-17, 209] }, { key: 'ruins', at: [-2, 181] },
  { key: 'forest', at: [-26, 209] }, { key: 'castle', at: [0, 7] }, { key: 'village', at: [0, 7] }, { key: 'wilds', at: [20, -159] },
].map((L) => { const R = REGIONS.find((r) => r.key === L.key), [x, z] = toWorld(R, L.at[0], L.at[1]); return { ...L, x, z }; });

// the ten epic altars: on flat stone-laid pads beside the road, each facing it (an altar's front is its +z)
export const EPIC_SPOTS = [
  { id: 1, x: 112, z: 30, face: 'north' }, { id: 2, x: -34, z: 30, face: 'north' }, { id: 3, x: -96, z: 30, face: 'north' },
  { id: 4, x: -462, z: -20, face: 'south' }, { id: 5, x: -300, z: -20, face: 'south' }, { id: 6, x: -430, z: 30, face: 'north' },
  { id: 7, x: 270, z: -118, face: 'south' }, { id: 8, x: -200, z: -20, face: 'south' }, { id: 9, x: 396, z: -20, face: 'south' },
  { id: 10, x: 440, z: 30, face: 'north' },
];
for (const A of EPIC_SPOTS) { A.z += roadZ(A.x); A.rot = A.face === 'north' ? Math.PI : 0; }

function blendGround(x, z) {
  let num = 0, den = 0, dmin = 1e9; const tn = [0, 0, 0];
  for (const R of REGIONS) {
    const [lx, lz] = toLocal(R, x, z), [a, b, c, d] = R.rect, cx = Math.max(a, Math.min(b, lx)), cz = Math.max(c, Math.min(d, lz));
    const dd = Math.hypot(lx - cx, lz - cz);
    if (dd === 0) return { h: R.ground(cx, cz) - (R.own ? 0.35 : 0.03), t: R.tint(cx, cz), inside: R, dmin: 0 };
    const w = 1 / (dd * dd + 1), tc = R.tint(cx, cz); num += w * R.ground(cx, cz); for (let k = 0; k < 3; k++) tn[k] += w * tc[k]; den += w; dmin = Math.min(dmin, dd);
  }
  let h = num / den + hills(x, z) * smooth(8, 70, dmin); const fade = smooth(10, 120, dmin), t = tn.map((v) => (v / den) * (1 - fade) + 0.86 * fade);
  // mountains round the edge of the land
  const out = Math.max(PLAY[0] - x, x - PLAY[1], PLAY[2] - z, z - PLAY[3], 0);
  h += smooth(0, 320, out) * 150 + out * 0.08 * (0.6 + vnoise(x / 60, z / 60));
  const rock = 1 - 0.3 * smooth(0, 160, out); return { h, t: t.map((v) => v * rock), dmin, out };
}
for (const A of EPIC_SPOTS) A.y = blendGround(A.x, A.z).h;
export function ground(x, z) { return groundTint(x, z).h; }
export function groundTint(x, z) {
  const B = blendGround(x, z); if (B.inside) return B; let h = B.h;
  for (const A of EPIC_SPOTS) { const m = 1 - smooth(17, 32, Math.hypot(x - A.x, z - A.z)); if (m > 0) h = h * (1 - m) + A.y * m; }
  B.h = h; return B;
}
export const insideOwn = (x, z) => { const B = blendGround(x, z); return B.inside && B.inside.own ? B.inside : null; };

// between the scenes: groves of the kit's small trees, a few old ruins beside the road
export function betweenPlan() {
  let a = 4242; const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  const P = [], D = Math.PI / 180;
  const nearRoad = (x, z, m) => (x > ROAD_X[0] - m && x < ROAD_X[1] + m && Math.abs(z - roadZ(x)) < m) || LANES.some((L) => Math.abs(x - L.x) < m * 0.8 && z > Math.min(L.z, roadZ(L.x)) - 2 && z < Math.max(L.z, roadZ(L.x)) + 2);
  const nearAltar = (x, z, m) => EPIC_SPOTS.some((A) => Math.hypot(x - A.x, z - A.z) < m);
  const low = (x, z, e) => Math.min(ground(x, z), ground(x - e, z - e), ground(x + e, z - e), ground(x - e, z + e), ground(x + e, z + e));
  const blightNear = (x, z) => Math.min(...REGIONS.filter((R) => R.key === 'blight' || R.key === 'colossus').map((R) => distToRegion(R, x, z)));
  for (let k = 0; k < 40000 && P.length < 1150; k++) {
    const x = PLAY[0] + 20 + r() * (PLAY[1] - PLAY[0] - 40), z = PLAY[2] + 20 + r() * (PLAY[3] - PLAY[2] - 40);
    if (REGIONS.some((R) => distToRegion(R, x, z) < 7) || nearRoad(x, z, 9) || nearAltar(x, z, 30)) continue;
    const grove = vnoise(x / 70 + 11, z / 70 - 5), wood = grove > 0.56 || (grove > 0.4 && r() < 0.12) || r() < 0.03;
    if (!wood) continue;
    const q = r(), dead = blightNear(x, z) < 90 ? 0.55 : 0.1;
    const kind = q < dead ? 'tree_dead' : q < dead + (1 - dead) * 0.5 ? 'tree_oak' : 'tree_pine';
    P.push({ piece: kind, x, z, y: low(x, z, 1.2) - 0.05, r: r() * 360 * D, s: 0.85 + r() * 0.6 });
  }
  // the road's old stones: every so often a broken wall end, a ruined cottage, a fallen stretch of wall beside the way
  const bits = ['wall_end_ruin', 'hut_ruin', 'wall_broken_8m', 'wall_end_ruin', 'wall_broken_8m'];
  let i = 0;
  for (let x = ROAD_X[0] + 50; x < ROAD_X[1] - 30; x += 70 + r() * 60) {
    const side = i % 2 ? 1 : -1, z = roadZ(x) + side * (13 + r() * 6);
    if (nearAltar(x, z, 26) || LANES.some((L) => Math.abs(x - L.x) < 16) || REGIONS.some((R) => distToRegion(R, x, z) < 10)) continue;
    const piece = bits[i++ % bits.length], dz = roadZ(x + 1) - roadZ(x - 1), along = Math.atan2(-dz, 2);
    P.push({ piece, x, z, y: low(x, z, piece === 'hut_ruin' ? 4 : 2.5) - 0.08, r: along + (piece === 'hut_ruin' ? (side > 0 ? 0 : Math.PI) : 0), s: 1 });
  }
  return P;
}
