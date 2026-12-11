// THE CORRUPTED OLD GROWTH — where the corruption is deepest and still growing. 420 m across. At the edges the old
// growth is still itself (redwoods, oaks, dead giants); going in, the giants turn: blackened snags split by glowing
// magenta cracks, then the corrupted blossom giants glowing purple and pink, weeping ones trailing strands of blossom,
// giant mushrooms with glowing gills, crystals breaking out of the ground. At the centre stands the Heart, the
// biggest corrupted giant, ringed by crystal and mushrooms, and glowing veins run out from it across the ground.
// An old path, half swallowed, leads in from the south.
const D = Math.PI / 180;
const gauss = (dx, dz, s) => Math.exp(-(dx * dx + dz * dz) / (2 * s * s));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, f = (t) => t * t * (3 - 2 * t);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1); return a + (b - a) * f(xf) + (c - a) * f(zf) + (a - b - c + d) * f(xf) * f(zf); }

export const SIZE = 420, HALF = SIZE / 2;
export const HEART = { x: 0, z: -10, s: 1.5 };            // 79 m tall, its crown 110 m across
// how corrupted the ground is: 1 at the heart, fading out toward the edges, ragged
export function corruption(x, z) { const d = Math.hypot(x - HEART.x, z - HEART.z) + (vnoise(x * 0.012 + 3, z * 0.012) - 0.5) * 70; return 1 - smooth(85, 215, d); }
export const pathX = (z) => 18 * Math.sin(z / 40) * smooth(10, 60, z) + 5 * Math.sin(z / 13);
export const pathPoints = () => { const P = []; for (let z = HALF - 2; z >= 26; z -= 3) P.push({ x: pathX(z), z }); return P; };

function hills(x, z) {
  return 10 * gauss(x + 120, z + 70, 48) + 13 * gauss(x - 125, z - 95, 50) + 8 * gauss(x - 115, z + 125, 40) + 9 * gauss(x + 105, z - 135, 42)
    + 4 * gauss(x - HEART.x, z - HEART.z, 40) + 2.0 * (Math.sin(x * 0.033 + 2) * Math.cos(z * 0.029) + 1) + 0.6 * Math.sin(x * 0.12 + z * 0.08);
}
const PADS = [{ x: HEART.x, z: HEART.z, r: 26 }];
for (const p of PADS) p.h = hills(p.x, p.z);
export function ground(x, z) {
  let h = hills(x, z);
  const m = 1 - smooth(2.5, 7, Math.abs(x - pathX(z))); if (z > 20) h = h * (1 - m * 0.6) + hills(pathX(z), z) * m * 0.6;
  for (const p of PADS) { const k = 1 - smooth(0, 12, Math.hypot(x - p.x, z - p.z) - p.r); h = h * (1 - k) + p.h * k; }
  return h;
}

const ROOM = { blight_heart: 44, blight_giant: 24, blight_weeping: 26, blight_snag: 16, giant_mushroom: 16, giant_mushroom_cluster: 16, blight_crystals: 10,
  giant_redwood: 15, giant_redwood_twin: 14, giant_oak: 24, giant_dead_oak: 18, giant_snag: 9, giant_fallen: 8 };
export function blightPlan() {
  const P = [], r = rng(131), put = (piece, x, z, rot, s = 1, y) => P.push({ piece, x, z, y: y ?? ground(x, z), r: rot, s });
  const placed = [], free = (x, z, room) => placed.every((q) => Math.hypot(q.x - x, q.z - z) > (q.room + room) * 0.6);
  const pathDist = (x, z) => (z < 20 ? Infinity : Math.abs(x - pathX(z)));
  // the Heart, ringed by crystal spires and mushrooms
  put('blight_heart', HEART.x, HEART.z, 0.4, HEART.s); placed.push({ x: HEART.x, z: HEART.z, room: 64 });
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + 0.3, R = 34 + (k % 2) * 7, x = HEART.x + Math.cos(a) * R, z = HEART.z + Math.sin(a) * R;
    if (pathDist(x, z) < 12) continue; put(k % 2 ? 'giant_mushroom_cluster' : 'blight_crystals', x, z, a + 1.2, 0.9 + r() * 0.3); placed.push({ x, z, room: 14 }); }
  // the giants, chosen by how deep the corruption is where each one stands
  for (let k = 0, n = 0; k < 9000 && n < 130; k++) {
    const x = (r() * 2 - 1) * (HALF - 12), z = (r() * 2 - 1) * (HALF - 12), cu = corruption(x, z), q = r();
    let kind;
    if (cu > 0.72) kind = q < 0.36 ? 'blight_weeping' : q < 0.66 ? 'blight_giant' : q < 0.86 ? 'giant_mushroom' : q < 0.94 ? 'giant_mushroom_cluster' : 'blight_crystals';
    else if (cu > 0.4) kind = q < 0.3 ? 'blight_giant' : q < 0.48 ? 'blight_weeping' : q < 0.7 ? 'blight_snag' : q < 0.86 ? 'giant_mushroom' : 'giant_dead_oak';
    else if (cu > 0.15) kind = q < 0.35 ? 'blight_snag' : q < 0.55 ? 'giant_dead_oak' : q < 0.72 ? 'giant_snag' : q < 0.86 ? 'giant_redwood' : 'blight_giant';
    else kind = q < 0.4 ? 'giant_redwood' : q < 0.55 ? 'giant_redwood_twin' : q < 0.7 ? 'giant_oak' : q < 0.85 ? 'giant_dead_oak' : 'giant_snag';
    const room = ROOM[kind];
    if (pathDist(x, z) < 6 + room * 0.35 || !free(x, z, room)) continue;
    put(kind, x, z, r() * 6.283, 0.85 + r() * 0.35); placed.push({ x, z, room }); n++;
  }
  // smaller life under them: the ordinary trees near the edges, dead ones going in, nothing living near the heart
  for (let k = 0, n = 0; k < 9000 && n < 260; k++) {
    const x = (r() * 2 - 1) * (HALF - 4), z = (r() * 2 - 1) * (HALF - 4), cu = corruption(x, z);
    if (pathDist(x, z) < 4 || cu > 0.85) continue;
    if (!placed.every((p) => Math.hypot(p.x - x, p.z - z) > Math.min(7, p.room * 0.35))) continue;
    const kind = cu > 0.45 ? 'tree_dead' : r() < cu * 1.6 ? 'tree_dead' : r() < 0.55 ? 'tree_pine' : 'tree_oak';
    put(kind, x, z, r() * 6.283, 0.8 + r() * 0.6); n++;
  }
  return P;
}
// veins of light spreading out from the heart across the ground, branching, thinning as they go
export function groundVeins() {
  const r = rng(77), V = [];
  const walk = (x, z, dir, w, len, depth) => {
    const pts = []; let a = dir;
    for (let s = 0; s < len; s++) {
      pts.push({ x, z, w: w * (1 - s / len) + 0.06 });
      a += (r() - 0.5) * 0.5 + (vnoise(x * 0.04, z * 0.04) - 0.5) * 0.3; x += Math.cos(a) * 2; z += Math.sin(a) * 2;
      if (Math.abs(x) > HALF - 3 || Math.abs(z) > HALF - 3) break;
      if (depth < 2 && r() < 0.035) walk(x, z, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5), w * 0.6, Math.round((len - s) * 0.6), depth + 1);
    }
    if (pts.length > 2) V.push(pts);
  };
  for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283 + r() * 0.25; walk(HEART.x + Math.cos(a) * 9, HEART.z + Math.sin(a) * 9, a, 0.55, 45 + Math.round(r() * 50), 0); }
  return V;
}
export const SPOTS = {
  bpath: [pathX(200), 200, pathX(176), 176], bturn: [pathX(120), 120, pathX(100), 100], bdeep: [pathX(62), 62, HEART.x, HEART.z],
  bheart: [HEART.x + 16, HEART.z + 30, HEART.x, HEART.z],
};
