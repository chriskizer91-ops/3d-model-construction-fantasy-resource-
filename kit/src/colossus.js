// THE COLOSSUS — a corrupted valley with one tree in it that dwarfs everything: about 216 m tall on its mountain of
// crystal, its crown some 260 m across. Around it, at a distance, ordinary corrupted giants (the 40–50 m blossom giants,
// mushrooms, black snags) and fields of crystal shards look small. Veins of light run out from the crystal mountain
// across the black ground; an old path leads in from the south to the foot of the crystal.
// Same shape of module as blightwood.js, so the viewer builds its ground, veins, path and motes the same way.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (dx, dz, s) => Math.exp(-(dx * dx + dz * dz) / (2 * s * s));
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, f = (t) => t * t * (3 - 2 * t);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1); return a + (b - a) * f(xf) + (c - a) * f(zf) + (a - b - c + d) * f(xf) * f(zf); }

export const SIZE = 560, HALF = SIZE / 2;
export const HEART = { x: 0, z: -20, s: 1 };          // the Colossus (named HEART so the viewer's shared code finds it)
export function corruption(x, z) { const d = Math.hypot(x - HEART.x, z - HEART.z) + (vnoise(x * 0.01 + 7, z * 0.01) - 0.5) * 80; return 1 - 0.55 * smooth(160, 300, d); }
export const pathX = (z) => 22 * Math.sin(z / 52) * smooth(60, 120, z) + 6 * Math.sin(z / 15);
export const pathPoints = () => { const P = []; for (let z = HALF - 2; z >= 58; z -= 3) P.push({ x: pathX(z), z }); return P; };
// a valley: hills all round, the ground level under the crystal mountain
function hills(x, z) {
  const r = Math.hypot(x - HEART.x, z - HEART.z);
  return 26 * smooth(170, 290, r) * (0.7 + 0.6 * vnoise(x * 0.008, z * 0.008)) + 6 * gauss(x + 150, z - 120, 50) + 7 * gauss(x - 170, z + 60, 55)
    + 1.8 * (Math.sin(x * 0.03 + 1) * Math.cos(z * 0.027) + 1) + 0.5 * Math.sin(x * 0.11 + z * 0.09);
}
const PAD = { x: HEART.x, z: HEART.z, r: 72 }; PAD.h = hills(PAD.x, PAD.z);
export function ground(x, z) {
  let h = hills(x, z);
  const m = 1 - smooth(2.5, 7, Math.abs(x - pathX(z))); if (z > 50) h = h * (1 - m * 0.6) + hills(pathX(z), z) * m * 0.6;
  const k = 1 - smooth(0, 20, Math.hypot(x - PAD.x, z - PAD.z) - PAD.r); return h * (1 - k) + PAD.h * k;
}
const ROOM = { blight_giant: 26, blight_weeping: 28, blight_snag: 16, giant_mushroom: 16, giant_mushroom_cluster: 16, blight_crystals: 10, giant_dead_oak: 18 };
export function blightPlan() {
  const P = [], r = rng(151), put = (piece, x, z, rot, s = 1, y) => P.push({ piece, x, z, y: y ?? ground(x, z), r: rot, s });
  const placed = [{ x: HEART.x, z: HEART.z, room: 150 }], free = (x, z, room) => placed.every((q) => Math.hypot(q.x - x, q.z - z) > (q.room + room) * 0.6);
  const pathDist = (x, z) => (z < 50 ? Infinity : Math.abs(x - pathX(z)));
  put('blight_colossus', HEART.x, HEART.z, 0, 1, PAD.h);   // unturned: the stair vine's foot faces south, to the path
  // shards of crystal breaking the ground round the mountain, thinning outward
  for (let k = 0, n = 0; k < 3000 && n < 34; k++) { const a = r() * 6.283, d = 80 + Math.pow(r(), 1.5) * 170, x = HEART.x + Math.cos(a) * d, z = HEART.z + Math.sin(a) * d;
    if (pathDist(x, z) < 9 || !free(x, z, 8)) continue; put('blight_crystals', x, z, r() * 6.283, 0.5 + r() * 0.9); placed.push({ x, z, room: 8 }); n++; }
  // the ordinary corrupted giants, out round the valley: they look small here
  for (let k = 0, n = 0; k < 9000 && n < 70; k++) {
    const x = (r() * 2 - 1) * (HALF - 14), z = (r() * 2 - 1) * (HALF - 14), d = Math.hypot(x - HEART.x, z - HEART.z), q = r();
    if (d < 130) continue;
    const kind = d < 210 ? (q < 0.3 ? 'blight_giant' : q < 0.55 ? 'blight_weeping' : q < 0.75 ? 'giant_mushroom' : q < 0.88 ? 'giant_mushroom_cluster' : 'blight_snag')
      : (q < 0.3 ? 'blight_snag' : q < 0.5 ? 'blight_giant' : q < 0.65 ? 'blight_weeping' : q < 0.85 ? 'giant_dead_oak' : 'giant_mushroom');
    const room = ROOM[kind];
    if (pathDist(x, z) < 6 + room * 0.35 || !free(x, z, room)) continue;
    put(kind, x, z, r() * 6.283, 0.85 + r() * 0.35); placed.push({ x, z, room }); n++;
  }
  for (let k = 0, n = 0; k < 6000 && n < 150; k++) {
    const x = (r() * 2 - 1) * (HALF - 4), z = (r() * 2 - 1) * (HALF - 4);
    if (Math.hypot(x - HEART.x, z - HEART.z) < 120 || pathDist(x, z) < 4) continue;
    if (!placed.every((p) => Math.hypot(p.x - x, p.z - z) > Math.min(7, p.room * 0.35))) continue;
    put('tree_dead', x, z, r() * 6.283, 0.8 + r() * 0.6); n++;
  }
  return P;
}
export function groundVeins() {
  const r = rng(91), V = [];
  const walk = (x, z, dir, w, len, depth) => {
    const pts = []; let a = dir;
    for (let s = 0; s < len; s++) {
      pts.push({ x, z, w: w * (1 - s / len) + 0.08 });
      a += (r() - 0.5) * 0.45 + (vnoise(x * 0.03, z * 0.03) - 0.5) * 0.3; x += Math.cos(a) * 2.5; z += Math.sin(a) * 2.5;
      if (Math.abs(x) > HALF - 3 || Math.abs(z) > HALF - 3) break;
      if (depth < 2 && r() < 0.03) walk(x, z, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5), w * 0.6, Math.round((len - s) * 0.6), depth + 1);
    }
    if (pts.length > 2) V.push(pts);
  };
  for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283 + r() * 0.2; walk(HEART.x + Math.cos(a) * 62, HEART.z + Math.sin(a) * 62, a, 1.1, 50 + Math.round(r() * 50), 0); }
  return V;
}
export const SPOTS = {
  cpath: [pathX(270), 270, pathX(240), 240], cnear: [pathX(120), 120, HEART.x, HEART.z], cfoot: [pathX(60), 60, HEART.x, HEART.z],
};
