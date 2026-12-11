// THE OLD GROWTH — a forest where every tree is a giant. 420 m across: an old flagstone path comes in from
// the south and winds north to a clearing where the Elder stands (the biggest redwood, 93 m), beside the
// hollow stump. Giants everywhere else: redwoods, twin-topped redwoods, domed oaks, a few vast spreading
// oaks, dead oaks, snags with fire hollows, fallen giants with their roots torn up. Ordinary trees grow
// underneath as saplings, which is what makes the giants read as giants.
const D = Math.PI / 180;
const gauss = (dx, dz, s) => Math.exp(-(dx * dx + dz * dz) / (2 * s * s));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const SIZE = 420, HALF = SIZE / 2;
// the path: from the south edge, winding north to the clearing at the middle
export const pathX = (z) => 24 * Math.sin(z / 46) * smooth(-10, 40, z) + 6 * Math.sin(z / 17);
export const pathPoints = () => { const P = []; for (let z = HALF - 2; z >= 4; z -= 3) P.push({ x: pathX(z), z }); return P; };
export const CLEARING = { x: 0, z: -8, r: 36 };
export const ELDER = { x: -4, z: -18, s: 1.35 };           // a giant sequoia, 111 m tall: the landmark of the forest
export const STUMP = { x: 15, z: 4, r: -100 * D };         // its doorway faces west, toward the path's end
export const SNAG = { x: pathX(118) + 11, z: 118 };         // a walk-in snag beside the path
export const COTTAGE = { x: pathX(156) - 16, z: 156 };      // a ruined cottage in a glade by the path
export const FALLEN = [{ x: pathX(70) - 30, z: 64, r: 25 * D }, { x: 74, z: -44, r: 120 * D }, { x: -82, z: -96, r: -35 * D }, { x: 96, z: 112, r: 70 * D }, { x: -120, z: 40, r: 95 * D }];

function hills(x, z) {
  return 9 * gauss(x + 120, z - 60, 50) + 12 * gauss(x - 130, z + 90, 55) + 8 * gauss(x - 100, z - 130, 40) + 10 * gauss(x + 110, z + 140, 45)
    + 2.2 * (Math.sin(x * 0.035 + 1) * Math.cos(z * 0.03) + 1) + 0.7 * Math.sin(x * 0.11 + z * 0.09) + 0.35 * Math.sin(x * 0.27 - z * 0.21);
}
// level ground under things that need it: the clearing, the stump, the cottage, the snag, each fallen giant
const PADS = [{ ...CLEARING, r: CLEARING.r + 4 }, { x: STUMP.x, z: STUMP.z, r: 11 }, { x: COTTAGE.x, z: COTTAGE.z, r: 11 }, { x: SNAG.x, z: SNAG.z, r: 8 },
  ...FALLEN.map((f) => ({ x: f.x, z: f.z, r: 26, long: f.r }))];
for (const p of PADS) p.h = hills(p.x, p.z);
export function ground(x, z) {
  let h = hills(x, z);
  const m = 1 - smooth(2.5, 7, Math.abs(x - pathX(z))); if (z > 0) h = h * (1 - m * 0.6) + hills(pathX(z), z) * m * 0.6;   // the path is cut level across slopes
  for (const p of PADS) {
    let d;
    if (p.long !== undefined) { const c = Math.cos(p.long), s = Math.sin(p.long), lx = (x - p.x) * c - (z - p.z) * s, lz = (x - p.x) * s + (z - p.z) * c; d = Math.hypot(Math.max(0, Math.abs(lx - 2) - 24), Math.max(0, Math.abs(lz) - 5)) + 1; }
    else d = Math.hypot(x - p.x, z - p.z) - p.r;
    const k = 1 - smooth(0, 10, d); h = h * (1 - k) + p.h * k;
  }
  return h;
}

// how much room each giant needs (trunk and crown), so they crowd like old growth but don't grow through each other
const ROOM = { giant_sequoia: 22, giant_redwood: 15, giant_redwood_twin: 14, giant_oak: 24, giant_oak_wide: 34, giant_dead_oak: 18, giant_snag: 9 };
export function forestPlan() {
  const P = [], r = rng(97), put = (piece, x, z, rot, s = 1, y) => P.push({ piece, x, z, y: y ?? ground(x, z), r: rot, s });
  const pathDist = (x, z) => (z < 2 ? Infinity : Math.abs(x - pathX(z)));
  const placed = [];
  const free = (x, z, room) => placed.every((q) => Math.hypot(q.x - x, q.z - z) > (q.room + room) * 0.62);
  // the landmarks first
  put('giant_sequoia', ELDER.x, ELDER.z, 0.7, ELDER.s); placed.push({ x: ELDER.x, z: ELDER.z, room: 40 });
  put('giant_stump', STUMP.x, STUMP.z, STUMP.r, 1, PADS[1].h); placed.push({ x: STUMP.x, z: STUMP.z, room: 12 });
  put('giant_snag', SNAG.x, SNAG.z, -90 * D, 1, PADS[3].h); placed.push({ x: SNAG.x, z: SNAG.z, room: 10 });   // doorway faces the path (−x)
  put('hut_ruin', COTTAGE.x, COTTAGE.z, 90 * D, 1, PADS[2].h); placed.push({ x: COTTAGE.x, z: COTTAGE.z, room: 12 });
  FALLEN.forEach((f, i) => { put('giant_fallen', f.x, f.z, f.r, 1, PADS[4 + i].h); for (let t = -20; t <= 26; t += 9) placed.push({ x: f.x + Math.cos(f.r) * t, z: f.z - Math.sin(f.r) * t, room: 6 }); });
  // giants: dart throwing, densest away from the path
  const mix = [['giant_redwood', 0.3], ['giant_sequoia', 0.06], ['giant_redwood_twin', 0.14], ['giant_oak', 0.14], ['giant_oak_wide', 0.06], ['giant_dead_oak', 0.12], ['giant_snag', 0.18]];
  for (let k = 0, n = 0; k < 6000 && n < 96; k++) {
    let q = r(), kind = mix[0][0]; for (const [kk, w] of mix) { if (q < w) { kind = kk; break; } q -= w; }
    const x = (r() * 2 - 1) * (HALF - 12), z = (r() * 2 - 1) * (HALF - 12), room = ROOM[kind];
    if (Math.hypot(x - CLEARING.x, z - CLEARING.z) < CLEARING.r + room * 0.5) continue;
    if (pathDist(x, z) < 6 + room * 0.35) continue;
    if (!free(x, z, room)) continue;
    put(kind, x, z, r() * 6.283, 0.85 + r() * 0.35); placed.push({ x, z, room }); n++;
  }
  // saplings and ordinary trees under the giants
  for (let k = 0, n = 0; k < 8000 && n < 300; k++) {
    const x = (r() * 2 - 1) * (HALF - 4), z = (r() * 2 - 1) * (HALF - 4);
    if (pathDist(x, z) < 4 || Math.hypot(x - CLEARING.x, z - CLEARING.z) < CLEARING.r - 4) continue;
    if (!placed.every((p) => Math.hypot(p.x - x, p.z - z) > Math.min(7, p.room * 0.35))) continue;
    const q = r(), kind = q < 0.5 ? 'tree_pine' : q < 0.82 ? 'tree_oak' : 'tree_dead';
    put(kind, x, z, r() * 6.283, kind === 'tree_pine' ? 1.0 + r() * 0.8 : 0.8 + r() * 0.5); n++;
  }
  return P;
}
export const SPOTS = {
  fpath: [pathX(200), 200, pathX(180), 180], fsnag: [SNAG.x - 7.5, SNAG.z, SNAG.x, SNAG.z], finsnag: [SNAG.x - 1.0, SNAG.z, SNAG.x + 3, SNAG.z],
  fclear: [pathX(10), 14, ELDER.x, ELDER.z], fstump: [STUMP.x + Math.sin(STUMP.r) * 9, STUMP.z + Math.cos(STUMP.r) * 9, STUMP.x, STUMP.z],
  finstump: [STUMP.x, STUMP.z, STUMP.x + Math.sin(STUMP.r) * 5, STUMP.z + Math.cos(STUMP.r) * 5], ffallen: [FALLEN[0].x - 4, FALLEN[0].z + 8, FALLEN[0].x - 18, FALLEN[0].z - 6],
};
