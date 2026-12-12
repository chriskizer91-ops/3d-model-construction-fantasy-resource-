// T01 · The Rosewild Tower (Home Isle, a witch's tower). Pass 2: a real building you can walk into, full of rose-witch
// magic. Romantic and cosy: warm rose-gold light in every window, a soft pink glow from the walk-in glass greenhouse,
// fairy lights in the wisteria, glowing purple foxgloves everywhere, rune stones floating round the tower and its rooms.
// The stone (bake/rosewild.js): hollow walls, real door and window holes, flagged and planked floors, the stair round
// the inside of the wall with its balustrade, stairwells with parapets, balconies, the greenhouse floor and planters,
// the slate hat and its boarded underside.
// Here: glass (fanlights and casements standing open), the front door ajar, balcony doors, joists, beams and rafters,
// every room furnished (potion kitchen, herb room and greenhouse, library and scrying room, star room and bedchamber),
// the magic (floating rune stones, foxgloves, wisps, crystals, floating books and candles, a bubbling cauldron, rune
// circles, a turning orrery, star maps, glowing bottles, a familiar's perch), and outside the great rose briar,
// wisteria with fairy lights, Kore's threads with bells, window boxes, the dooryard garden.
import { KIT, P, V3, THREE, tube, lathe, ell, warp, TAU, DEG, WAX, GOLD, BRASS, IRON, SILVER, metalFn, mix, n3, sst, candleCluster, floatCandle, petals, R2, pick } from '../dress/common.js';
const { sin, cos, PI, hypot, atan2, sqrt, abs, min, max, floor, round, asin } = Math;

const H = 24.6;
// where you arrive and the floors you can jump to (yaw 0 looks toward -z); y is the walking height
const WALK = {
  start: [0, 0.03, 5.65, 0],
  floors: [
    { name: 'Potion kitchen', at: [0.2, 0.45, 1.2, 0.9] },
    { name: 'Herb room and greenhouse', at: [0.69, 4.35, 0.6, -0.9] },
    { name: 'Library and scrying room', at: [-0.22, 8.25, -0.99, 2.28] },
    { name: 'Star room and bedchamber', at: [0.04, 12.15, 1.05, -0.88] },
  ],
  solid: [],
};
export const LOOK = {
  name: 'The Rosewild Tower', kind: 'Witch', height: H, land: 'Home Isle', mood: 'Romantic and cosy', seed: 101,
  pals: [
    { dark: '#4a2c40', light: '#e6c2cc', metal: '#e8b85c', moss: '#5e6e40', glow: '#ff9ac8' },   // rose-lilac stone
    { dark: '#22122a', light: '#8e5c8e', metal: '#e8b85c', moss: '#6a7444', glow: '#ff9ac8' },   // plum slate
    { dark: '#2a2030', light: '#a48c9c', metal: '#d0a050', moss: '#4a5a34', glow: '#c48aff' },   // plinth and flags (violet sigils)
    { dark: '#2a160c', light: '#b07a48', metal: '#e0b060', moss: '#4a5a30', glow: '#c890ff' },   // oak: floors, boards (foxglove-violet runes)
    { dark: '#6a4a58', light: '#f4dce0', metal: '#e8b85c', moss: '#6a6a48', glow: '#ff9ac8' },   // limewashed rose plaster inside
  ],
  glowGain: 1.0, self: 0.16, wet: 0.1,
  candle: { color: '#ffbe90', n: 4, dist: 6, k: 0.45 },
  lights: [
    { p: [-0.5, 1.9, 0.05], c: '#ff9ad8', i: 2.4, d: 6.5, flick: 0.1 },       // the kitchen: cauldron and hearth
    { p: [0.1, 7.0, 0.3], c: '#ffc49a', i: 1.8, d: 6.0, flick: 0.04 },        // the herb room
    { p: [2.0, 5.6, 2.1], c: '#ff7ab8', i: 2.4, d: 6.5, flick: 0.05 },        // the greenhouse's pink glow
    { p: [-0.1, 10.9, 0.1], c: '#ffc49a', i: 1.8, d: 6.0, flick: 0.04 },      // the library
    { p: [0.4, 15.0, 0.1], c: '#d8b0ff', i: 2.0, d: 7.0, flick: 0.03 },       // the star room
    { p: [0, 3.0, 5.4], c: '#ffb070', i: 1.7, d: 7, flick: 0.08 },            // the door lanterns
  ],
  sky: { hemi: '#5a4490', hemiI: 0.95, ground: '#241a2c', moon: '#d0c0ff', moonI: 1.5, fog: '#3a2850', fogD: 0.0045, top: '#0a0620', horizon: '#5a3470', grass: '#2a3424', grass2: '#463050', dayGrass: '#6a8a48', dayGrass2: '#8aa058' },
  view: { target: [0, H * 0.45, 0], close: [20, 6, H * 1.25], far: [30, 10, H * 1.8], fov: 45 },
  walk: WALK,
};

const M4 = a => new THREE.Matrix4().fromArray(a);
const pt = (m, x, y, z) => V3(x, y, z).applyMatrix4(m);
const addIn = (A, g, m, col, glow = 0, thin = false) => { g.applyMatrix4(m); return thin ? A.addThin(g, col, glow) : A.add(g, col, glow); };
const archShape = (w, y0, ys, n = 16) => { const s = new THREE.Shape(); s.moveTo(-w / 2, y0); s.lineTo(w / 2, y0); s.lineTo(w / 2, ys); for (let i = 1; i < n; i++) { const a = i / n * PI; s.lineTo(cos(a) * w / 2, ys + sin(a) * w / 2); } s.lineTo(-w / 2, ys); s.closePath(); return s; };
const fanShape = (w, ys, n = 14) => { const s = new THREE.Shape(); s.moveTo(w / 2, ys); for (let i = 1; i < n; i++) { const a = i / n * PI; s.lineTo(cos(a) * w / 2, ys + sin(a) * w / 2); } s.lineTo(-w / 2, ys); s.closePath(); return s; };
const WARM = '#ffc078', OAK = ['#3a2010', '#8a5a30'], OAKD = ['#24140a', '#5a3a20'];
const oak = (k = 0.5, c = OAK) => v => mix(c[0], c[1], k * 0.6 + 0.4 * (0.5 + 0.5 * n3(v.x * 3, v.y * 26, v.z * 3)));
const glassCol = v => { const k = 0.5 + 0.5 * n3(v.x * 9, v.y * 9, v.z * 9); return [mix('#ff9a6a', '#ffd89a', k), 1.5 + 0.6 * k]; };
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
const FOX = ['#5a1a8a', '#8a3ac8', '#c07af0', '#e8c0ff'];

// ------------------------------------------------------------------ roses, briar, wisteria, fairy lights
const ROSES = [['#6a0618', '#c8203e'], ['#7a0a1e', '#d8304c'], ['#9a1a40', '#f06a8c'], ['#b0305a', '#f8a8c4'], ['#c84a70', '#fcd0dc']];
const LEAVES = ['#1e3a1c', '#4a6a30'];
// a cheap rose facing n (a few low petals round a bud); for the hundreds on the briar
const _up = V3(0, 1, 0);
function rose2(A, p, n, s, col, glow = 0.06) {
  const q = new THREE.Quaternion().setFromUnitVectors(_up, n.clone().normalize()), m = new THREE.Matrix4().compose(p, q, V3(s, s, s)), c0 = col[0], c1 = col[1];
  addIn(A, ell(0.022, 0.024, 0.022, 5, 3).translate(0, 0.018, 0), m, c0, glow);
  const ph = A.R() * TAU;
  for (let ring = 0; ring < 2; ring++) { const np = ring ? 5 : 3, rr = ring ? 0.03 : 0.014;
    for (let k = 0; k < np; k++) { const a = ph + (k + ring * 0.5) / np * TAU, g = new THREE.SphereGeometry(1, 4, 2, 0, PI, 0, PI).scale(0.026 * (1 + ring * 0.4), 0.026 - ring * 0.006, 0.007);
      g.rotateX(-0.35 - ring * 0.55).rotateY(-a + PI / 2).translate(cos(a) * rr, 0.016, sin(a) * rr); addIn(A, g, m, mix(c0, c1, 0.3 + ring * 0.45), glow); } }
}
function leafAt(A, p, d, s = 1, col) {
  const side = V3(0, 1, 0).cross(d).normalize(); if (side.lengthSq() < 0.01) side.set(1, 0, 0);
  const L = 0.09 * s, w = 0.035 * s, tip = p.clone().addScaledVector(d, L), mid = p.clone().addScaledVector(d, L * 0.5);
  A.soup.quad(p, mid.clone().addScaledVector(side, w).add(V3(0, 0.01 * s, 0)), tip, mid.clone().addScaledVector(side, -w).add(V3(0, 0.01 * s, 0)), col || mix(LEAVES[0], LEAVES[1], A.R()), 0.04);
}
// a thorny cane along points with leaves, roses and short side shoots
function cane(A, pts, r0, o = {}) {
  const g = KIT.bough(A, pts, u => r0 * (1 - u * (o.taper ?? 0.75)), o.seed || 1, o.tub || 60, o.radial || 6, { pal: ['#2a2418', '#5a5236', '#7a7048'], ridges: 3, twist: 7, moss: 0.3 }), curve = g.userData.curve;
  const p = V3(), t = V3(), out = c => { const v = V3(c.x - (o.ax || 0), 0, c.z - (o.az || 0)); return v.lengthSq() < 1e-6 ? V3(0, 0, 1) : v.normalize(); };
  const Lc = curve.getLength();
  for (let k = 0; k < Lc * (o.thorns ?? 6); k++) { const u = A.R(); curve.getPointAt(u, p); curve.getTangentAt(u, t); const a = A.R() * TAU, rr = r0 * (1 - u * 0.7), nn = V3(cos(a), sin(a) * 0.6, sin(a)).cross(t).normalize();
    A.soup.tri(p.clone().addScaledVector(nn, rr * 0.7).addScaledVector(t, -0.015), p.clone().addScaledVector(nn, rr * 0.7).addScaledVector(t, 0.015), p.clone().addScaledVector(nn, rr + 0.035).addScaledVector(t, 0.012), '#6a5030'); }
  for (let k = 0; k < Lc * (o.leaves ?? 26); k++) { const u = A.R(); curve.getPointAt(u, p); const n = out(p), d = n.clone().multiplyScalar(0.6).add(V3((A.R() - 0.5) * 1.6, (A.R() - 0.4) * 1.2, (A.R() - 0.5) * 1.6)).normalize(); leafAt(A, p.clone().addScaledVector(n, 0.02).add(V3((A.R() - 0.5) * (o.spread || 0), (A.R() - 0.5) * (o.spread || 0), (A.R() - 0.5) * (o.spread || 0))), d, (o.ls || 1) * (0.9 + A.R() * 0.8)); }
  for (let k = 0; k < Lc * (o.roses ?? 1.6); k++) { const u = A.R(); curve.getPointAt(u, p); const n = out(p).add(V3(0, 0.35, 0)).add(V3((A.R() - 0.5) * 0.6, 0, (A.R() - 0.5) * 0.6)); rose2(A, p.clone().addScaledVector(n.normalize(), r0 * 0.6 + 0.03), n, (o.rs || 1.6) * (0.75 + 0.5 * A.R()), pick(A, o.cols || ROSES)); }
  return curve;
}
// a rose bush of cheap roses: stems, leaves, roses facing up and out
function bush(A, x, y, z, s = 1, cols = ROSES) {
  const n = 5 + ((A.R() * 4) | 0);
  for (let k = 0; k < n; k++) {
    const a = A.R() * TAU, h = (0.3 + A.R() * 0.4) * s, lx = cos(a) * (0.08 + 0.16 * A.R()) * s, lz = sin(a) * (0.08 + 0.16 * A.R()) * s, e = V3(x + lx, y + h, z + lz);
    A.add(KIT.wire([V3(x, y, z), V3(x + lx * 0.5, y + h * 0.55, z + lz * 0.5), e], 0.008 * s, '#2e3a20', 0, 4, 3), null);
    rose2(A, e, V3(lx, h, lz), 2.2 * s * (0.8 + 0.4 * A.R()), pick(A, cols));
    for (let l = 0; l < 6; l++) { const u = 0.3 + 0.6 * A.R(), b = A.R() * TAU; leafAt(A, V3(x + lx * u, y + h * u, z + lz * u), V3(cos(b), 0.3 + A.R() * 0.5, sin(b)).normalize(), 1.3 * s); }
  }
}
// a big hanging spray of wisteria (fewer, larger florets than the altars' sprays, for a tower)
function wist(A, top, len = 0.8, s = 1, cols = ['#e8d8f8', '#b892e0', '#7a52b8'], glow = 0.16) {
  const n = max(8, (16 * len) | 0), sway = (A.R() - 0.5) * 0.12;
  for (let i = 0; i < n; i++) {
    const u = i / n, a = A.R() * TAU, rr = (0.09 * (1 - u) * (0.6 + 0.4 * sin(u * PI + 0.3)) + 0.01) * s * (0.6 + 0.5 * A.R());
    A.add(new THREE.OctahedronGeometry(0.024 * s * (1.1 - 0.5 * u) * (0.7 + 0.5 * A.R()), 0), u < 0.5 ? mix(cols[0], cols[1], u * 2) : mix(cols[1], cols[2], (u - 0.5) * 2), glow, [top.x + cos(a) * rr + sway * u * u, top.y - u * len, top.z + sin(a) * rr], [A.R() * 3, A.R() * 3, 0], [1, 0.7, 1]);
  }
}
// fairy lights: a sagging wire between points with small warm bulbs
function fairy(A, pts, n = 20, sag = 0.12, col = '#ffd8a0') {
  const q = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; for (let j = 0; j < 8; j++) { const t = j / 8; q.push(a.clone().lerp(b, t).add(V3(0, -sag * 4 * t * (1 - t), 0))); } } q.push(pts[pts.length - 1].clone());
  A.add(KIT.wire(q, 0.006, '#2a2a1c', 0, q.length * 2, 3), null);
  const c = new THREE.CatmullRomCurve3(q), p = V3();
  for (let i = 0; i < n; i++) { c.getPointAt((i + 0.5) / n, p); A.add(new THREE.IcosahedronGeometry(0.03, 0), i % 3 ? col : '#ff9ac8', 2.2, [p.x, p.y - 0.03, p.z]); }
}
// Kore's red and gold threads with little brass bells, hung across a window (thicker than the altars', for a tower)
function threads(A, a, b, sag = 0.3, bells = 3) {
  for (const [k, col] of [[0, '#b01830'], [1, '#e0b050']]) {
    const off = V3(0, -k * 0.06, 0.03 * k), pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(a.clone().lerp(b, t).add(off).add(V3(0, -sag * 4 * t * (1 - t), 0))); }
    A.add(KIT.wire(pts, 0.01, col, k ? -0.5 : 0.12, 40, 4), null);
    if (k) continue;
    for (let j = 0; j < bells; j++) { const t = (j + 0.5) / bells, p = a.clone().lerp(b, t).add(V3(0, -sag * 4 * t * (1 - t), 0)), L = 0.1 + 0.06 * (j % 2);
      A.add(KIT.wire([p, V3(p.x, p.y - L, p.z)], 0.004, col, 0, 2, 3), null);
      A.add(KIT.bellGeo(0.055), metalFn('#e8c068', '#6a4214'), -0.35, [p.x, p.y - L - 0.06, p.z]); }
  }
}
// a bundle of drying lavender (or herbs) hanging head-down from p
function bundle(A, p, s = 1, lav = true) {
  A.add(KIT.wire([p, V3(p.x, p.y - 0.08 * s, p.z)], 0.004, '#8a6a40', 0, 2, 3), null);
  A.add(new THREE.CylinderGeometry(0.022 * s, 0.022 * s, 0.03 * s, 8), '#a8182c', 0.05, [p.x, p.y - 0.1 * s, p.z]);
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + A.R(), r = 0.03 * s + A.R() * 0.03 * s, L = (0.25 + 0.1 * A.R()) * s, b = V3(p.x + cos(a) * r, p.y - 0.1 * s - L, p.z + sin(a) * r);
    A.add(KIT.wire([V3(p.x, p.y - 0.1 * s, p.z), b], 0.004 * s, lav ? '#5a6a3a' : '#4a6a30', 0, 2, 3), null);
    if (lav) A.add(ell(0.012 * s, 0.05 * s, 0.012 * s, 5, 3), mix('#7a52b8', '#b48ed8', A.R()), 0.12, [b.x, b.y - 0.03 * s, b.z]);
    else A.add(ell(0.03 * s, 0.04 * s, 0.03 * s, 5, 3), mix('#3a5a2a', '#7a9a50', A.R()), 0.04, [b.x, b.y - 0.02 * s, b.z]); }
}
// a terracotta pot with a herb or a rose in it
function pot(A, x, y, z, s = 1, kind = 'herb') {
  A.add(lathe([[0.001, 0], [0.09, 0], [0.1, 0.02], [0.12, 0.18], [0.135, 0.19], [0.135, 0.22], [0.115, 0.22], [0.1, 0.2], [0.001, 0.2]].map(([a, b]) => [a * s, b * s]), 12), v => mix('#8a3a24', '#c86a40', 0.4 + 0.4 * n3(v.x * 20, v.y * 20, v.z * 20)), 0, [x, y, z]);
  const top = y + 0.2 * s;
  if (kind === 'fox') { foxglove(A, V3(x, top, z), 0.55 * s, 0.8 * s); foxglove(A, V3(x + 0.04 * s, top, z - 0.03 * s), 0.4 * s, 0.7 * s); return; }
  if (kind === 'rose') { bush(A, x, top, z, 0.7 * s, ROSES.slice(1)); return; }
  if (kind === 'lav') { for (let k = 0; k < 9; k++) { const a = A.R() * TAU, r = A.R() * 0.06 * s, h = (0.2 + A.R() * 0.15) * s, b = V3(x + cos(a) * (r + 0.05 * s), top + h, z + sin(a) * (r + 0.05 * s)); A.add(KIT.wire([V3(x + cos(a) * r, top, z + sin(a) * r), b], 0.004, '#5a6a3a', 0, 2, 3), null); A.add(ell(0.012 * s, 0.045 * s, 0.012 * s, 5, 3), mix('#7a52b8', '#b48ed8', A.R()), 0.15, [b.x, b.y + 0.03 * s, b.z]); } return; }
  for (let k = 0; k < 14; k++) { const a = A.R() * TAU, b = (A.R() * 0.8 + 0.3), d = V3(cos(a) * cos(b), sin(b), sin(a) * cos(b)); leafAt(A, V3(x, top, z), d, 1.0 * s, mix('#2e5a24', '#6a9a40', A.R())); }
}


// ------------------------------------------------------------------ new small things
// a foxglove: a leafy rosette, a tall stem and violet bells hanging round its top two thirds, glowing softly
function foxglove(A, b, h = 1.0, s = 1, glow = 0.55) {
  const lean = V3((A.R() - 0.5) * 0.12, 1, (A.R() - 0.5) * 0.12).normalize(), top = b.clone().addScaledVector(lean, h);
  A.add(KIT.wire([b, b.clone().addScaledVector(lean, h * 0.5).add(V3(0.01, 0, 0)), top], 0.008 * s, '#3a5a2a', 0, 6, 4), null);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + A.R(), d = V3(cos(a), 0.25, sin(a)).normalize(), L = 0.16 * s * (0.8 + 0.4 * A.R()), w = 0.05 * s, sd = V3(-sin(a), 0, cos(a)), p = b.clone().add(V3(0, 0.02, 0)), tip = p.clone().addScaledVector(d, L);
    A.soup.quad(p, p.clone().addScaledVector(d, L * 0.5).addScaledVector(sd, w), tip, p.clone().addScaledVector(d, L * 0.5).addScaledVector(sd, -w), mix('#2a4a22', '#5a7a3a', A.R()), 0.03); }
  const n = (14 + A.R() * 8) | 0;
  for (let i = 0; i < n; i++) {
    const u = 0.32 + 0.66 * i / n, p = b.clone().addScaledVector(lean, h * u), a = i * 2.4 + A.R() * 0.4, sz = 0.032 * s * (1.15 - 0.6 * u);
    const g = new THREE.CylinderGeometry(sz * 0.45, sz, sz * 2.0, 6, 1, true).translate(0, -sz, 0).rotateZ(1.25).rotateY(-a);
    const c = u > 0.9 ? FOX[1] : mix(FOX[1], FOX[2], A.R());
    A.addThin(g, v => [mix(c, FOX[3], 0.2 * A.R()), glow * (0.7 + 0.6 * u)], 0, [p.x + cos(a) * 0.025 * s, p.y, p.z + sin(a) * 0.025 * s]);
  }
  A.add(new THREE.OctahedronGeometry(0.012 * s, 0), FOX[2], glow * 1.4, [top.x, top.y + 0.01, top.z]);
}
// the ground outside: the plinth's top and step, the path, the grass
const gY = (x, z) => { const r = hypot(x, z); return r < 4.38 ? 0.45 : r < 4.62 ? 0.22 : (abs(x) < 0.95 && z > 4.5 && z < 6.0) ? 0.03 : 0; };
function foxPatch(A, c, n, r, h = 1.0, s = 1, keep = null, ground = false) {
  for (let i = 0; i < n; i++) { const a = A.R() * TAU, d = sqrt(A.R()) * r, p = V3(c.x + cos(a) * d, c.y, c.z + sin(a) * d); if (ground) p.y = gY(p.x, p.z); if (keep && !keep(p)) continue; foxglove(A, p, h * (0.7 + 0.5 * A.R()), s); }
}
// a rune stone: a rough slab of lilac stone with a carved rune glowing on each broad face
function runeStone(A, s = 1, glowCol = '#c890ff', glow = 1.6) {
  const g = KIT.rock(0.13 * s, 0.2 * s, 0.07 * s, (A.R() * 99) | 0, 2.6, 0.12, 8, 6);
  A.add(g, v => mix('#3a2a44', '#8a7090', 0.5 + 0.5 * n3(v.x * 20, v.y * 20, v.z * 20)), 0);
  for (const z of [1, -1]) { const seed = A.R(); const strokes = [[0, -0.12, 0, 0.12], [0, 0.05, (seed - 0.5) * 0.16, 0.12], [0, -0.02, 0.08 * (seed > 0.5 ? 1 : -1), -0.08], [-0.05, 0.0, 0.05, 0.04]];
    for (const [x0, y0, x1, y1] of strokes.slice(0, 2 + ((seed * 3) | 0))) { const L = hypot(x1 - x0, y1 - y0) * s, g2 = new THREE.BoxGeometry(0.014 * s, L, 0.01 * s).rotateZ(-atan2(x1 - x0, y1 - y0)).translate((x0 + x1) / 2 * s, (y0 + y1) / 2 * s, z * 0.068 * s);
      A.add(g2, glowCol, glow); } }
}
// a ring of rune stones turning round a pivot; each stone at its own height and tilt
function runeOrbit(A, c, R, n, o = {}) {
  KIT.movingPart(A, [c.x, c.y, c.z], { axis: 'y', speed: o.speed ?? 0.12 }, () => {
    for (let i = 0; i < n; i++) { const a = i / n * TAU + (o.ph || 0), y = (o.bob ?? 0.3) * sin(i * 2.3), n0 = A.solid.length;
      runeStone(A, o.s ?? 1, o.col, o.glow);
      const m = new THREE.Matrix4().compose(V3(c.x + sin(a) * R, c.y + y, c.z + cos(a) * R), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25 * sin(i * 1.7), a + PI / 2 + 0.3 * sin(i), 0.2 * cos(i * 1.3))), V3(1, 1, 1));
      for (const g of A.solid.slice(n0)) g.applyMatrix4(m); }
  });
}
// wisps: little glowing motes drifting (a turning cloud)
function wisps(A, c, R, H, n, col = '#ffd8f0', speed = 0.2) {
  KIT.movingPart(A, [c.x, c.y, c.z], { axis: 'y', speed }, () => {
    for (let i = 0; i < n; i++) { const a = A.R() * TAU, d = R * sqrt(A.R()), y = A.R() * H; A.add(new THREE.IcosahedronGeometry(0.012 + A.R() * 0.014, 0), A.R() < 0.4 ? '#e0b8ff' : col, 3.2, [c.x + cos(a) * d, c.y + y, c.z + sin(a) * d]); }
  });
}
// a glowing crystal cluster
function crystals(A, p, s = 1, col = ['#b070ff', '#f0d0ff'], glow = 1.4) {
  for (let k = 0; k < 6; k++) { const a = k * 1.9 + A.R(), L = (0.12 + A.R() * 0.18) * s, r = (0.025 + A.R() * 0.02) * s, tilt = k ? 0.35 + A.R() * 0.4 : 0;
    const g = new THREE.CylinderGeometry(0.0, r, L * 0.3, 6).translate(0, L * 0.85, 0); g.merge ? 0 : 0; const body = new THREE.CylinderGeometry(r, r * 0.9, L * 0.7, 6).translate(0, L * 0.35, 0);
    for (const q of [g, body]) A.add(q.rotateZ(tilt).rotateY(a), v => [mix(col[0], col[1], 0.3 + 0.6 * v.y / (L * s + 0.01)), glow], 0, [p.x, p.y, p.z]); }
}
// a bottle (or a jar) of something that glows
function bottle(A, x, y, z, s = 1, col = '#ff7ab8', glow = 1.2, kind = 0) {
  const prof = kind === 1 ? [[0.001, 0], [0.04, 0], [0.045, 0.06], [0.04, 0.1], [0.016, 0.12], [0.014, 0.16], [0.001, 0.16]] : kind === 2 ? [[0.001, 0], [0.05, 0], [0.052, 0.09], [0.045, 0.1], [0.001, 0.1]] : [[0.001, 0], [0.025, 0], [0.03, 0.05], [0.03, 0.12], [0.012, 0.15], [0.01, 0.19], [0.001, 0.19]];
  A.add(lathe(prof.map(([r, h]) => [r * s, h * s]), 8), v => [mix(col, '#ffffff', 0.25 * v.y / (0.19 * s)), glow], 0, [x, y, z]);
  A.add(new THREE.CylinderGeometry(0.011 * s, 0.009 * s, 0.025 * s, 6), '#6a4a2a', 0, [x, y + (kind === 2 ? 0.105 : kind === 1 ? 0.17 : 0.2) * s, z]);
}
// a book (closed, standing or lying), its spine coloured
const BOOKC = ['#6a1a2a', '#2a3a6a', '#3a5a2a', '#5a2a5a', '#7a4a1a', '#2a2a2a', '#8a6a3a', '#4a1a4a'];
function bookG(w = 0.04, h = 0.22, d = 0.16) { return new THREE.BoxGeometry(w, h, d); }

// ------------------------------------------------------------------ the dressing
export function dress(A, M) {
  const STO = M.storeys.map(s => ({ m: M4(s.m), h: s.h, prof: s.prof })), MR = M4(M.roof.m), RI = M.RI;
  const Wp = (k, x, y, z) => V3(x, y, z).applyMatrix4(STO[k].m);
  const Pp = (k, r, th, y) => Wp(k, r * sin(th * DEG), y, r * cos(th * DEG));
  const addK = (k, g, col, glow = 0, thin = false) => addIn(A, g, STO[k].m, col, glow, thin);
  // put a geometry in storey k at (x, y, z) turned by yaw, then into the world
  const putK = (k, g, col, glow, x, y, z, yaw = 0, thin = false) => { g.rotateY(yaw); g.translate(x, y, z); return addK(k, g, col, glow, thin); };
  const rAt = (k, y) => { const p = STO[k].prof, u = min(1, max(0, y / STO[k].h)) * 8, i = min(7, floor(u)), w = u - i; return p[i] + (p[i + 1] - p[i]) * w; };
  const surf = (Y, az, off = 0) => { const k = min(3, max(0, floor(Y))), y = (Y - k) * STO[k].h; return V3(sin(az) * (rAt(k, y) + off), y, cos(az) * (rAt(k, y) + off)).applyMatrix4(STO[k].m); };
  const RP = M.roof.prof, roofR = y => { for (let i = 4; i < RP.length; i++) if (RP[i][1] >= y) { const a = RP[i - 1], b = RP[i], u = (y - a[1]) / (b[1] - a[1]); return a[0] + (b[0] - a[0]) * u; } return RP[RP.length - 1][0]; };
  const roofP = (y, az, off = 0) => { const r = roofR(y) + off; return V3(sin(az) * r, y, cos(az) * r).applyMatrix4(MR); };
  const solid = (k, x0, y0, z0, x1, y1, z1) => { const a = Wp(k, x0, y0, z0), b = Wp(k, x1, y1, z1); LOOK.walk.solid.push([min(a.x, b.x), min(a.y, b.y), min(a.z, b.z), max(a.x, b.x), max(a.y, b.y), max(a.z, b.z)].map(v => +v.toFixed(2))); };
  LOOK.walk.solid.length = 0;
  const solidAt = (k, x, z, hw, h) => solid(k, x - hw, 0, z - hw, x + hw, h, z + hw);
  const OPEN = M.open.map(o => ({ ...o, F: STO[o.k].m.clone().multiply(new THREE.Matrix4().makeRotationY(o.a * DEG)).multiply(new THREE.Matrix4().makeTranslation(0, o.y0, o.R - 0.02)).multiply(new THREE.Matrix4().makeRotationX(-Math.atan(o.slope))) }));

  // ---------------------------------------------------------------- glass: fanlights, casements standing open, balcony doors folded back
  A.sec('glass');
  for (const o of OPEN) {
    const F = o.F;
    if (o.kind === 'W') {
      const w = 1.0, sh = 1.45;
      addIn(A, new THREE.ShapeGeometry(fanShape(w, sh, 16), 1).translate(0, 0, 0.0), F, glassCol, 0, true);
      for (let i = 1; i < 5; i++) { const a = i / 5 * PI; addIn(A, KIT.wire([V3(0, sh, 0.01), V3(cos(a) * w / 2, sh + sin(a) * w / 2, 0.01)], 0.008, '#2a1c22', 0, 1, 3), F, null); }
      addIn(A, new THREE.BoxGeometry(w, 0.05, 0.06).translate(0, sh, 0), F, oak(0.4));
      // two leaded casements hinged at the jambs, swung out
      for (const sg of [-1, 1]) { const g = []; const lw = 0.5, lh = sh - 0.02, ang = sg * 1.05;
        const m = F.clone().multiply(new THREE.Matrix4().makeTranslation(sg * w / 2, 0.01, 0.12)).multiply(new THREE.Matrix4().makeRotationY(ang));
        const pane = new THREE.PlaneGeometry(lw - 0.06, lh - 0.06, 1, 1).translate(-sg * lw / 2, lh / 2, 0); addIn(A, pane, m, glassCol, 0, true);
        for (const [x, y, ww, hh] of [[-sg * lw / 2, 0.02, lw, 0.04], [-sg * lw / 2, lh - 0.02, lw, 0.04], [-sg * 0.02, lh / 2, 0.04, lh], [-sg * (lw - 0.02), lh / 2, 0.04, lh]]) addIn(A, new THREE.BoxGeometry(ww, hh, 0.035).translate(x, y, 0), m, oak(0.5));
        for (const d of [-1, 1]) for (let c = -3; c <= 3; c++) { const x0 = -sg * lw / 2 + c * 0.12; const p0 = V3(x0 - d * 0.3, 0.03, 0.012), p1 = V3(x0 + d * 0.3, lh - 0.03, 0.012); addIn(A, KIT.wire([p0, p1], 0.004, '#2a1c22', 0, 1, 3), m, null); void g; }
      }
      continue;
    }
    if (o.kind === 'D') continue;
    // balcony doors and the greenhouse door: a glazed fanlight; the balcony doors folded back into the reveal
    const w = 1.1, sh = 1.85;
    addIn(A, new THREE.ShapeGeometry(fanShape(w, sh, 16), 1), F, glassCol, 0, true);
    addIn(A, new THREE.BoxGeometry(w, 0.06, 0.07).translate(0, sh, 0), F, oak(0.4));
    for (let i = 1; i < 6; i++) { const a = i / 6 * PI; addIn(A, KIT.wire([V3(0, sh, 0.01), V3(cos(a) * w / 2, sh + sin(a) * w / 2, 0.01)], 0.008, '#2a1c22', 0, 1, 3), F, null); }
    if (o.kind === 'B') for (const sg of [-1, 1]) { const lw = w / 2, lh = sh - 0.03, m = F.clone().multiply(new THREE.Matrix4().makeTranslation(sg * w / 2, 0.0, -0.05)).multiply(new THREE.Matrix4().makeRotationY(-sg * 1.45));
      addIn(A, new THREE.PlaneGeometry(lw - 0.1, lh * 0.62, 1, 1).translate(-sg * lw / 2, lh * 0.62, 0), m, glassCol, 0, true);
      addIn(A, new THREE.BoxGeometry(lw, lh * 0.3, 0.05).translate(-sg * lw / 2, lh * 0.15, 0), m, oak(0.6, OAKD));
      for (const [x, y, ww, hh] of [[-sg * 0.03, lh / 2, 0.06, lh], [-sg * (lw - 0.03), lh / 2, 0.06, lh], [-sg * lw / 2, lh - 0.03, lw, 0.06], [-sg * lw / 2, lh * 0.31, lw, 0.05]]) addIn(A, new THREE.BoxGeometry(ww, hh, 0.055).translate(x, y, 0), m, oak(0.5, OAKD)); }
  }
  // ---------------------------------------------------------------- the front door: round-topped planks, iron straps, the heart-star knocker, standing ajar
  A.sec('door');
  const DM = STO[0].m, D = M.door;
  { const w = D.w, r = w / 2, np = 8, pw = w / np, hinge = DM.clone().multiply(new THREE.Matrix4().makeTranslation(-r + 0.02, 0, D.z0 + 0.05)).multiply(new THREE.Matrix4().makeRotationY(1.2)).multiply(new THREE.Matrix4().makeTranslation(r, 0, 0));
    for (let k = 0; k < np; k++) { const x0 = -r + k * pw, sh = new THREE.Shape(); sh.moveTo(x0 + 0.004, 0.01); sh.lineTo(x0 + pw - 0.004, 0.01);
      for (let i = 0; i <= 4; i++) { const x = x0 + pw - 0.004 - i * (pw - 0.008) / 4; sh.lineTo(x, D.spring + sqrt(max(0, r * r - x * x)) - 0.01); } sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }).translate(0, 0, -0.04), tone = A.R();
      addIn(A, g, hinge, v => mix('#2e170e', '#7a4628', 0.35 + 0.3 * tone + 0.25 * n3(v.x * 4, v.y * 24, v.z * 4)), 0); }
    for (const y of [0.55, 1.6, 2.45]) { addIn(A, new THREE.BoxGeometry(w * 0.92, 0.07, 0.02).translate(0, y, 0.05), hinge, IRON);
      for (let k = 0; k < 6; k++) addIn(A, new THREE.SphereGeometry(0.018, 6, 4).translate((k / 5 - 0.5) * w * 0.8, y, 0.062), hinge, '#3a3a40'); }
    const hs = new THREE.Shape(), kk = 0.2 / 34; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, x = 16 * sin(a) ** 3 * kk, y = (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) * kk; if (i) hs.lineTo(x, y); else hs.moveTo(x, y); }
    addIn(A, new THREE.ExtrudeGeometry(hs, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2, curveSegments: 2 }).translate(0, 1.38, 0.06), hinge, metalFn(GOLD, '#6a4010', 90), -0.5);
    addIn(A, KIT.star5(0.05, 0.012, 10, 0.45).translate(0, 1.38, 0.095), hinge, '#ffd890', 1.2);
    addIn(A, new THREE.TorusGeometry(0.06, 0.012, 6, 20).translate(0, 1.5, 0.06), hinge, metalFn(GOLD), -0.4);
    const e0 = pt(DM, -r, 0, D.z0), e1 = pt(hinge, r, 0, 0); void e0; void e1;
    // lanterns either side of the portal, lavender bundles over it, a broom
    for (const sx of [-1, 1]) { const b = pt(DM, sx * 1.62, 2.75, D.z1 - 0.1); addIn(A, KIT.wire([V3(sx * 1.42, 2.9, D.z1 - 0.2), V3(sx * 1.62, 3.0, D.z1 - 0.05)], 0.018, IRON, 0, 4, 4), DM, null);
      P.lantern(A, b.x, b.y - 0.62, b.z + 0.1, 1.3, BRASS); bundle(A, pt(DM, sx * 1.15, 3.85, D.z1 - 0.04), 1.1, sx < 0); bundle(A, pt(DM, sx * 0.85, 3.98, D.z1 - 0.03), 1.0, true); }
    { const f = pt(DM, 1.62, 0.02, D.z1 + 0.06), t = pt(DM, 1.38, 1.65, D.z1 - 0.02), d = t.clone().sub(f); const L = d.length(); d.normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(_up, d); A.add(new THREE.CylinderGeometry(0.02, 0.024, L, 6).translate(0, L / 2, 0).applyQuaternion(q).translate(f.x, f.y, f.z), v => mix('#5a3a20', '#a07040', 0.5 + 0.3 * n3(v.x * 9, v.y * 30, v.z * 9)), 0);
      A.addThin(new THREE.ConeGeometry(0.17, 0.5, 10, 2, true).translate(0, 0.22, 0).applyQuaternion(q).translate(f.x, f.y, f.z), v => mix('#8a6a2a', '#e0c070', 0.4 + 0.5 * n3(v.x * 60, v.y * 10, v.z * 60)), 0); }
    for (let k = 0; k < 9; k++) { const x = (k / 8 - 0.5) * 2.6; wist(A, pt(DM, x, 3.45 + 0.35 * cos(x * 1.2), D.z1 + 0.04), 0.4 + 0.6 * A.R() * (1 - abs(x) / 1.6), 1.1, pick(A, [['#e8d8f8', '#b892e0', '#7a52b8'], ['#dcc4f2', '#9c6cd4', '#5c2c9a']]), 0.14); }
    // foxgloves round the door, potted roses and lavender on the steps, candles in the jars by the door
    foxPatch(A, pt(DM, -1.65, 0.45, 4.15), 5, 0.22, 1.25, 1.1, null, true); foxPatch(A, pt(DM, 1.75, 0.45, 4.12), 5, 0.22, 1.3, 1.1, null, true);
    for (const [x, kd, s] of [[-2.25, 'rose', 1.2], [2.45, 'lav', 1.1], [-2.95, 'lav', 1.0], [3.1, 'rose', 1.1]]) { const zz = sqrt(4.5 * 4.5 - x * x); pot(A, x, 0.22, zz, s, kd); }
    for (const [x, zz] of [[-1.2, 4.42], [1.15, 4.42]]) { const b = pt(DM, x, 0, zz); candleCluster(A, b.x, 0.22, b.z, 3, [WAX.bone, WAX.lilac], { spread: 0.1, hmin: 0.08, hmax: 0.2, r: 0.04 }); }
  }

  // ---------------------------------------------------------------- joists and beams under every upper floor; the star room's rafters into a hub
  A.sec('timber');
  for (let k = 1; k <= 3; k++) {
    const rot = k === 2 ? PI : 0, ts = M.WELL.ts[0] + rot, te = M.WELL.te[0] + rot, inWell = (x, z) => { const r = hypot(x, z); let a = atan2(x, z); while (a < ts) a += TAU; while (a > ts + TAU) a -= TAU; return r > M.WELL.rIn - 0.05 && a < te + 0.02; };
    for (let j = -5; j <= 5; j++) { const z = j * 0.46, L = sqrt(max(0, (RI - 0.05) ** 2 - z * z)); if (L < 0.3) continue;
      let segs = [], x = -L, cur = null; for (let i = 0; i <= 60; i++) { const xx = -L + 2 * L * i / 60, w = inWell(xx, z); if (!w && cur == null) cur = xx; if ((w || i === 60) && cur != null) { segs.push([cur, w ? xx - 2 * L / 60 : xx]); cur = null; } } void x;
      for (const [a, b] of segs) if (b - a > 0.2) addK(k, new THREE.BoxGeometry(b - a, 0.22, 0.09).translate((a + b) / 2, -0.19, z), oak(0.45, OAKD)); }
    // the great beam across, on stone corbels (kept clear of the well)
    const bz = k === 2 ? 0.0 : 0.0, bx = sqrt(RI * RI - 0.0); void bz;
    addK(k, new THREE.BoxGeometry(0.26, 0.3, 2 * RI - 0.05).translate(0, -0.45, 0).rotateY(PI / 2 + 0.55), oak(0.5, OAKD)); void bx;
  }
  { // rafters from the eave ring up to the hub, a collar ring, the hub with its star; the orrery hangs from it
    const LIN = M.roof.lin, top = LIN[LIN.length - 1], n = 16;
    for (let i = 0; i < n; i++) { const a = i / n * TAU, pts = LIN.slice(1).map(([r, y]) => V3(sin(a) * (r - 0.09), y, cos(a) * (r - 0.09))); pts.push(V3(sin(a) * 0.2, top[1] - 0.1, cos(a) * 0.2));
      addIn(A, tube(pts, 0.055, 24, 4), MR, oak(0.5, OAKD)); }
    for (const [y, r] of [[0.35, 2.46], [1.95, 1.62]]) { const q = []; for (let i = 0; i <= 32; i++) { const a = i / 32 * TAU; q.push(V3(sin(a) * r, y, cos(a) * r)); } addIn(A, tube(q, 0.06, 64, 5), MR, oak(0.4, OAKD)); }
    addIn(A, new THREE.CylinderGeometry(0.28, 0.22, 0.3, 16).translate(0, top[1] - 0.15, 0), MR, oak(0.6, OAKD));
    addIn(A, KIT.star5(0.2, 0.03, 10, 0.45).rotateX(PI / 2).translate(0, top[1] - 0.31, 0), MR, '#ffd27a', 1.6);
  }

  // ---------------------------------------------------------------- the stair: floating candles light the way up, foxgloves in pots at the wall, a glowing rune on every third riser
  A.sec('stair');
  for (let k = 0; k < 3; k++) for (let i = 1; i <= M.NT; i++) { const a = M.FL[k] * DEG + (i - 0.5) * M.DTH;
    if (i % 3 === 2) { const p = Wp(k, sin(a) * 2.3, i * M.RISE + 2.2 + 0.08 * sin(i * 1.7), cos(a) * 2.3); KIT.candle(A, p.x, p.y, p.z, 0.13, 0.024, WAX.bone, { drips: 2 }); A.add(ell(0.04, 0.01, 0.04, 10, 4), mix(WAX.bone[0], WAX.bone[1], 0.6), 0, [p.x, p.y, p.z]); }
    if (i % 6 === 4) { const p = Wp(k, sin(a) * 2.5, i * M.RISE, cos(a) * 2.5); pot(A, p.x, p.y, p.z, 0.9, i % 12 === 4 ? 'fox' : 'lav'); }
    if (i % 3 === 0) { const b = M.FL[k] * DEG + (i - 1) * M.DTH, m = STO[k].m.clone().multiply(new THREE.Matrix4().makeRotationY(b)).multiply(new THREE.Matrix4().makeTranslation(0, (i - 0.5) * M.RISE, 2.05)).multiply(new THREE.Matrix4().makeRotationY(-PI / 2));
      addIn(A, KIT.star5(0.06, 0.008, 5, 0.42).translate(0, 0, 0.006), m, '#d8a0ff', 1.6); } }
  // ---------------------------------------------------------------- the potion kitchen (ground floor)
  A.sec('kitchen');
  { const k = 0, cx = -0.5, cz = 0.05;
    // the cauldron on three legs over a fire, a violet-pink brew bubbling and steaming, rune stones circling it
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4; addK(k, KIT.wire([V3(cx + cos(a) * 0.42, 0.52, cz + sin(a) * 0.42), V3(cx + cos(a) * 0.5, 0.25, cz + sin(a) * 0.5), V3(cx + cos(a) * 0.55, 0.0, cz + sin(a) * 0.55)], 0.03, IRON, 0, 6, 5), null); }
    addK(k, lathe([[0.001, 0.3], [0.26, 0.31], [0.44, 0.44], [0.52, 0.62], [0.5, 0.82], [0.42, 0.94], [0.45, 0.98], [0.47, 1.0], [0.39, 1.0], [0.36, 0.95], [0.001, 0.9]], 24).translate(cx, 0, cz), v => mix('#16161c', '#4a4a54', 0.4 + 0.4 * n3(v.x * 20, v.y * 20, v.z * 20)), 0);
    for (const s of [-1, 1]) addK(k, new THREE.TorusGeometry(0.09, 0.015, 6, 14).rotateY(PI / 2).translate(cx + s * 0.5, 0.88, cz), IRON);
    addK(k, new THREE.CircleGeometry(0.38, 24).rotateX(-PI / 2).translate(cx, 0.92, cz), v => [mix('#b040ff', '#ff9ad8', 0.5 + 0.5 * n3(v.x * 30, 0, v.z * 30)), 2.4], 0);
    for (let i = 0; i < 9; i++) { const p = Wp(k, cx + (A.R() - 0.5) * 0.5, 0.93 + A.R() * 0.06, cz + (A.R() - 0.5) * 0.5); A.add(new THREE.IcosahedronGeometry(0.025 + A.R() * 0.035, 1), '#f0c0ff', 2.6, [p.x, p.y, p.z]); }
    { const p = Wp(k, cx, 0.95, cz); A.smokes.push(KIT.smokeGeo(p.x, p.y, p.z, A.R, 1.6, 0.09)); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; addK(k, new THREE.CylinderGeometry(0.04, 0.045, 0.5, 6).rotateZ(PI / 2).rotateY(a).translate(cx + cos(a) * 0.12, 0.06, cz + sin(a) * 0.12), '#3a2414'); }
    { const p = Wp(k, cx, 0.12, cz); A.add(new THREE.IcosahedronGeometry(0.16, 1), '#ff8a40', 2.8, [p.x, p.y, p.z]); A.flames.push(KIT.flameGeo(p.x, p.y - 0.04, p.z, 3.6)); }
    runeOrbit(A, Wp(k, cx, 1.65, cz), 0.95, 5, { s: 1.0, speed: 0.35, bob: 0.18 });
    solid(k, cx - 0.6, 0, cz - 0.6, cx + 0.6, 1.0, cz + 0.6);
    // the hearth against the wall (left of the door), its hood and flue, a kettle on a hook
    { const th = 300 * DEG, r = 2.25, x = r * sin(th), z = r * cos(th), yaw = th + PI;
      const hearth = [[boxG(1.5, 0.35, 0.7), '#6a5060', 0, 0, 0], [boxG(0.25, 1.1, 0.6), '#8a7080', -0.62, 0.35, -0.02], [boxG(0.25, 1.1, 0.6), '#8a7080', 0.62, 0.35, -0.02], [boxG(1.6, 0.25, 0.72), '#9a8090', 0, 1.45, 0]];
      for (const [g, c, dx, dy, dz] of hearth) putK(k, g.translate(dx, dy, dz), v => mix('#4a3444', c, 0.5 + 0.4 * n3(v.x * 8, v.y * 8, v.z * 8)), 0, x, 0, z, yaw);
      putK(k, new THREE.CylinderGeometry(0.42, 0.78, 2.1, 4, 1).rotateY(PI / 4).scale(1.0, 1, 0.55).translate(0, 2.75, -0.05), v => mix('#5a4050', '#a08898', 0.5 + 0.4 * n3(v.x * 6, v.y * 6, v.z * 6)), 0, x, 0, z, yaw);
      const f = Wp(k, x - 0.15 * sin(th), 0.4, z - 0.15 * cos(th)); A.add(new THREE.IcosahedronGeometry(0.15, 1), '#ff9a40', 2.6, [f.x, f.y, f.z]);
      for (const d of [-0.2, 0, 0.2]) A.flames.push(KIT.flameGeo(f.x + d * cos(th), f.y, f.z - d * sin(th), 3.0));
      const kp = Wp(k, x - 0.1 * sin(th), 0.85, z - 0.1 * cos(th)); A.add(lathe([[0.001, 0], [0.14, 0.01], [0.17, 0.1], [0.15, 0.2], [0.06, 0.24], [0.001, 0.25]], 14), '#2a2a30', 0, [kp.x, kp.y, kp.z]);
      solid(k, x - 0.8, 0, z - 0.8, x + 0.8, 1.6, z + 0.8);
      for (let i = 0; i < 4; i++) bottle(A, Wp(k, x + (i - 1.5) * 0.3 * cos(th), 1.7, z - (i - 1.5) * 0.3 * sin(th)).x, Wp(k, 0, 1.7, 0).y, Wp(k, x + (i - 1.5) * 0.3 * cos(th), 1.7, z - (i - 1.5) * 0.3 * sin(th)).z, 1.2, pick(A, ['#ff7ab8', '#b070ff', '#ffb050', '#70e0c0']), 1.3, i % 3); }
    // the worktable: oak top, turned legs; bottles, mortar, a recipe book, herbs, candles
    { const x = 0.55, z = -0.85, yaw = 0.5;
      putK(k, boxG(1.6, 0.07, 0.75).translate(0, 0.83, 0), oak(0.6), 0, x, 0, z, yaw);
      for (const [dx, dz] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]]) putK(k, new THREE.CylinderGeometry(0.04, 0.035, 0.83, 8).translate(dx, 0.415, dz), oak(0.4), 0, x, 0, z, yaw);
      const tp = (dx, dz) => Wp(k, x + dx * cos(yaw) + dz * sin(yaw), 0.9, z - dx * sin(yaw) + dz * cos(yaw));
      for (let i = 0; i < 7; i++) { const p = tp(-0.65 + i * 0.12, -0.22 + (i % 2) * 0.08); bottle(A, p.x, p.y, p.z, 1.1, pick(A, ['#ff7ab8', '#b070ff', '#ffb050', '#70e0c0', '#ff5070']), 1.4, i % 3); }
      { const p = tp(0.35, 0.05); A.add(lathe([[0.001, 0], [0.09, 0], [0.1, 0.07], [0.085, 0.09], [0.07, 0.05], [0.001, 0.04]], 14), '#8a7a8a', 0, [p.x, p.y, p.z]); A.add(new THREE.CylinderGeometry(0.018, 0.026, 0.18, 6).rotateZ(0.5), '#9a8a98', 0, [p.x + 0.03, p.y + 0.1, p.z]); }
      { const p = tp(-0.15, 0.12); A.add(new THREE.BoxGeometry(0.34, 0.03, 0.26).rotateY(yaw + 0.2), '#e8dcc0', 0.15, [p.x, p.y + 0.015, p.z]); A.add(new THREE.BoxGeometry(0.36, 0.02, 0.28).rotateY(yaw + 0.2), '#5a1a2a', 0, [p.x, p.y, p.z]); }
      { const p = tp(0.65, -0.15); candleCluster(A, p.x, p.y, p.z, 4, [WAX.bone, WAX.lilac], { spread: 0.09, hmin: 0.08, hmax: 0.24, r: 0.03 }); }
      { const p = tp(-0.5, 0.2); crystals(A, p, 0.8); }
      solid(k, x - 0.85, 0, z - 0.85, x + 0.85, 0.9, z + 0.85); }
    // curved shelves right of the door, full of glowing bottles and jars; crystals; a broom
    for (const y of [0.9, 1.4, 1.9, 2.4]) { const a0 = 35, a1 = 82, q = []; for (let i = 0; i <= 10; i++) { const a = (a0 + (a1 - a0) * i / 10) * DEG; q.push(V3(sin(a) * 2.42, y, cos(a) * 2.42)); }
      addK(k, tube(q, 0.04, 20, 4).scale(1, 0.4, 1).translate(0, y * 0.6, 0), oak(0.55));
      for (let i = 0; i < 9; i++) { const a = (a0 + 3 + (a1 - a0 - 6) * i / 8) * DEG, p = Wp(k, sin(a) * 2.38, y + 0.025, cos(a) * 2.38); bottle(A, p.x, p.y, p.z, 1.0 + A.R() * 0.5, pick(A, ['#ff7ab8', '#b070ff', '#ffb050', '#70e0c0', '#ff5070', '#d0a0ff']), 1.2 + A.R(), (A.R() * 3) | 0); } }
    crystals(A, Pp(k, 2.3, 58, 0.0), 1.6); crystals(A, Pp(k, 2.0, 320, 0.0), 1.2, ['#ff70b0', '#ffd0e8']);
    // herbs hanging from the joists, a garlic string, foxgloves in pots on the window sills
    for (let i = 0; i < 10; i++) { const a = A.R() * TAU, d = 0.4 + A.R() * 0.9, p = Wp(k, sin(a) * d, 3.6, cos(a) * d); bundle(A, p, 1.3, i % 2 === 0); }
    for (const a of [120, 240]) { const o = OPEN.find(q => q.k === k && q.a === a); if (!o) continue; const b = pt(o.F, 0.25, 0.0, -0.7); pot(A, b.x, b.y, b.z, 1.0, 'fox'); const c = pt(o.F, -0.25, 0, -0.9); candleCluster(A, c.x, c.y, c.z, 2, [WAX.bone], { spread: 0.06, hmin: 0.1, hmax: 0.2, r: 0.03 }); }
    wisps(A, Wp(k, 0, 1.2, 0), 1.6, 2.2, 22);
  }

  // ---------------------------------------------------------------- the herb room (first floor) and its walk-in greenhouse
  A.sec('herbroom');
  { const k = 1;
    // the potting bench against the wall, pots of seedlings and foxgloves, a trowel, seed jars on a shelf above
    { const th = 112 * DEG, r = 2.15, x = r * sin(th), z = r * cos(th), yaw = th;
      putK(k, boxG(1.5, 0.06, 0.6).translate(0, 0.85, 0), oak(0.5), 0, x, 0, z, yaw);
      putK(k, boxG(1.45, 0.04, 0.55).translate(0, 0.25, 0), oak(0.4), 0, x, 0, z, yaw);
      for (const [dx, dz] of [[-0.68, -0.24], [0.68, -0.24], [-0.68, 0.24], [0.68, 0.24]]) putK(k, boxG(0.06, 0.85, 0.06).translate(dx, 0, dz), oak(0.4), 0, x, 0, z, yaw);
      const tp = (dx, y, dz) => Wp(k, x + dx * cos(yaw) + dz * sin(yaw), y, z - dx * sin(yaw) + dz * cos(yaw));
      for (let i = 0; i < 5; i++) { const p = tp(-0.6 + i * 0.3, 0.91, 0.05); pot(A, p.x, p.y, p.z, 0.8, ['herb', 'fox', 'rose', 'lav', 'herb'][i]); }
      for (let i = 0; i < 6; i++) { const p = tp(-0.6 + i * 0.24, 1.55, 0.22); bottle(A, p.x, p.y, p.z, 1.2, pick(A, ['#a0e070', '#ff9ac8', '#c890ff', '#ffd070']), 0.9, 2); }
      putK(k, boxG(1.5, 0.04, 0.2).translate(0, 1.53, 0.2), oak(0.55), 0, x, 0, z, yaw);
      solid(k, x - 0.8, 0, z - 0.8, x + 0.8, 0.9, z + 0.8); }
    // a drying rack hung from the joists: two poles on chains, bundles of lavender and herbs, glowing bottles
    { for (const dz of [-0.35, 0.35]) { const a = Wp(k, -1.0, 3.0, dz), b = Wp(k, 1.0, 3.0, dz); A.add(KIT.wire([a, b], 0.025, '#6a4a2a', 0, 2, 5), null);
        for (const x of [-0.9, 0.9]) A.add(KIT.wire([Wp(k, x, 3.0, dz), Wp(k, x, 3.62, dz)], 0.006, IRON, 0, 2, 3), null);
        for (let i = 0; i < 8; i++) bundle(A, Wp(k, -0.85 + i * 0.24, 2.98, dz), 1.15, (i + (dz > 0 ? 1 : 0)) % 2 === 0); }
      for (let i = 0; i < 4; i++) { const p = Wp(k, -0.6 + i * 0.4, 2.98, 0); A.add(KIT.wire([p, V3(p.x, p.y - 0.35, p.z)], 0.004, '#8a6a40', 0, 2, 3), null); bottle(A, p.x, p.y - 0.55, p.z, 1.1, i % 2 ? '#c890ff' : '#ff9ac8', 1.8, 1); } }
    // the familiar's perch: a brass stand with a little white owl, a dish of seed, a feather
    { const p = Pp(k, 2.05, 256, 0), q = Pp(k, 2.05, 256, 1.45); A.add(KIT.wire([p, q], 0.025, BRASS, -0.2, 2, 6), null);
      A.add(lathe([[0.001, 0], [0.22, 0], [0.2, 0.04], [0.04, 0.08], [0.001, 0.08]], 14), metalFn(BRASS), -0.2, [p.x, p.y, p.z]);
      A.add(new THREE.CylinderGeometry(0.022, 0.022, 0.6, 8).rotateZ(PI / 2).rotateY(-256 * DEG), metalFn(BRASS), -0.2, [q.x, q.y, q.z]);
      const o = q.clone().add(V3(0, 0.17, 0)); A.add(ell(0.11, 0.15, 0.1, 10, 8), v => mix('#c8c0b8', '#fff8f0', 0.5 + 0.5 * n3(v.x * 40, v.y * 40, v.z * 40)), 0, [o.x, o.y, o.z]);
      A.add(ell(0.09, 0.08, 0.085, 10, 8), '#f4ece4', 0, [o.x, o.y + 0.17, o.z]);
      const f = V3(-sin(256 * DEG), 0, -cos(256 * DEG)); for (const s of [-1, 1]) { const e = o.clone().add(V3(0, 0.18, 0)).addScaledVector(f, 0.07).add(V3(-f.z * s * 0.035, 0, f.x * s * 0.035)); A.add(new THREE.SphereGeometry(0.022, 8, 6), '#ffc040', 1.4, [e.x, e.y, e.z]); }
      solidAt(k, sin(256 * DEG) * 2.05, cos(256 * DEG) * 2.05, 0.3, 1.6); }
    for (const a of [300, 180]) { const o = OPEN.find(q => q.k === k && q.a === a); if (o) { const b = pt(o.F, 0, 0.0, -0.6); pot(A, b.x, b.y, b.z, 1.1, 'fox'); } }
    for (const [r, a] of [[1.9, 80], [2.0, 40], [1.95, 268]]) pot(A, ...Pp(k, r, a, 0).toArray(), 1.5, 'fox');
    runeOrbit(A, Wp(k, 0, 1.4, 0), 0.75, 3, { s: 0.8, speed: -0.25, bob: 0.2 });
    wisps(A, Wp(k, 0, 0.8, 0), 1.6, 2.4, 18, '#d8ffd0');
  }
  // the greenhouse: brass ribs, glass panes (some clear, some glowing rose), roses and foxgloves in the planters
  A.sec('greenhouse');
  { const G = M.green, m = M4(G.m), r = G.r, hc = G.hc, a = G.a * DEG, Dg = G.D;
    const inTower = (x, y, z) => hypot(x, z + Dg) < rAt(1, max(0, y)) + 0.05; void a;
    const nM = 14, bands = [[-0.52, -0.1], [-0.1, 0.3], [0.3, 0.68], [0.68, 1.0]];
    for (let i = 0; i < nM; i++) for (let b = 0; b < bands.length; b++) {
      const [s0, s1] = bands[b], t0 = Math.acos(s1), t1 = Math.acos(s0), g = new THREE.SphereGeometry(r * 0.99, 3, 2, i / nM * TAU, TAU / nM, t0, t1 - t0).translate(0, hc, 0);
      const pos = g.attributes.position; let c = V3(); for (let q = 0; q < pos.count; q++) c.add(V3(pos.getX(q), pos.getY(q), pos.getZ(q))); c.multiplyScalar(1 / pos.count);
      if (inTower(c.x, c.y, c.z)) continue; if ((i + b) % 2 === 1 && b < 3) continue;   // clear panes left open to the night
      addIn(A, g, m, v => { const k = n3(v.x * 6, v.y * 6, v.z * 6); return [mix('#ff5aa0', '#ffb4d6', 0.5 + 0.5 * k), 0.9 + 0.4 * k]; }, 0, true);
    }
    for (let i = 0; i < nM; i++) { const q = []; for (let j = 0; j <= 20; j++) { const t = Math.acos(0.52) * 0 + j / 20 * Math.acos(-0.52), p = V3(sin(t) * cos(i / nM * TAU) * r, hc + cos(t) * r, sin(t) * sin(i / nM * TAU) * r); if (!inTower(p.x, p.y, p.z)) q.push(p); else if (q.length) break; }
      if (q.length > 1) addIn(A, KIT.wire(q, 0.022, BRASS, -0.2, 40, 4), m, null); }
    for (const yy of [-0.1, 0.3, 0.68]) { const rr = sqrt(1 - yy * yy) * r; let q = []; for (let j = 0; j <= 48; j++) { const t = j / 48 * TAU, p = V3(cos(t) * rr, hc + yy * r, sin(t) * rr); if (inTower(p.x, p.y, p.z)) { if (q.length > 1) addIn(A, KIT.wire(q, 0.018, BRASS, -0.2, q.length * 2, 4), m, null); q = []; } else q.push(p); } if (q.length > 1) addIn(A, KIT.wire(q, 0.018, BRASS, -0.2, q.length * 2, 4), m, null); }
    addIn(A, lathe([[0.001, 0], [0.14, 0], [0.1, 0.08], [0.04, 0.18], [0.02, 0.5], [0.001, 0.52]], 10).translate(0, hc + r - 0.02, 0), m, metalFn(BRASS), -0.3);
    addIn(A, KIT.star5(0.12, 0.025, 10, 0.45).translate(0, hc + r + 0.62, 0), m, '#ffd890', 1.6);
    // in the planters: roses and foxgloves all round, a lantern hanging from the crown, rune stones turning in the dome
    const pr = sqrt(r * r - hc * hc) - 0.12;
    for (let i = 0; i < 9; i++) { const b = (-120 + i * 30) * DEG, p = pt(m, sin(b) * pr, 0.78, cos(b) * pr); if (i % 2) bush(A, p.x, p.y, p.z, 1.3); else foxPatch(A, p, 3, 0.08, 1.0, 1.1); }
    { const p = pt(m, 0, hc + r - 0.05, 0); A.add(KIT.wire([p, V3(p.x, p.y - 0.5, p.z)], 0.006, BRASS, 0, 2, 3), null); P.lantern(A, p.x, p.y - 0.95, p.z, 1.0, BRASS); }
    runeOrbit(A, pt(m, 0, 1.75, 0), 0.55, 3, { s: 0.6, speed: 0.3, bob: 0.1, col: '#ffa0d8' });
    wisps(A, pt(m, 0, 0.6, 0), 0.9, 1.6, 14, '#ffc8e8');
    fairy(A, Array.from({ length: 9 }, (_, i) => { const b = (-120 + i * 30) * DEG; return pt(m, sin(b) * (r - 0.06), hc + 0.25, cos(b) * (r - 0.06)); }), 18, 0.08);
    // the corbel outside: roses climbing round the glass from below
    const c = pt(m, 0, hc, 0);
    for (let j = 0; j < 4; j++) { const a0 = j / 4 * TAU + 0.4, q = []; for (let i = 0; i <= 8; i++) { const u = i / 8, aa = a0 + u * 1.2, y = -1.8 + u * (hc + r * 0.6 + 1.8), rr = y < 0 ? 1.34 * (0.35 + 0.65 * (1 + y / 2.4)) + 0.08 : sqrt(max(0.01, r * r - (y - hc) ** 2)) + 0.06; q.push(pt(m, cos(aa) * rr, y, sin(aa) * rr)); }
      if (q.every(p => { const l = p.clone().applyMatrix4(m.clone().invert()); return !inTower(l.x, l.y, l.z); })) cane(A, q, 0.03, { seed: 60 + j, tub: 30, radial: 5, leaves: 22, roses: 2.5, rs: 1.4, ax: c.x, az: c.z }); }
  }

  // ---------------------------------------------------------------- the library and scrying room (second floor)
  A.sec('library');
  { const k = 2;
    // tall curved bookshelves between the balcony door and the stairwell, and a short case by the stair
    const shelf = (a0, a1, H, nS) => { const r = 2.42;
      for (const a of [a0, a1]) putK(k, boxG(0.05, H, 0.36), oak(0.5, OAKD), 0, sin(a * DEG) * r, 0, cos(a * DEG) * r, a * DEG + PI / 2);
      for (let s = 0; s <= nS; s++) { const y = 0.08 + s * (H - 0.12) / nS, q = []; for (let i = 0; i <= 12; i++) { const a = (a0 + (a1 - a0) * i / 12) * DEG; q.push(V3(sin(a) * r, y, cos(a) * r)); } addK(k, tube(q, 0.17, 24, 4).scale(1, 0.12, 1).translate(0, y * 0.88, 0), oak(0.5, OAKD));
        if (s === nS) continue; let a = a0 + 1.2; while (a < a1 - 1.5) { const w = 0.03 + A.R() * 0.035, h = 0.22 + A.R() * 0.12, tilt = A.R() < 0.08 ? 0.3 : 0, ar = a * DEG;
          putK(k, bookG(w, h, 0.2).translate(0, h / 2, 0).rotateZ(tilt), pick(A, BOOKC), 0, sin(ar) * (r - 0.02), y + 0.03, cos(ar) * (r - 0.02), ar + PI / 2); a += (w + 0.006) / r / DEG * (tilt ? 1.6 : 1); } }
      for (let a = a0; a <= a1; a += 6) solidAt(k, sin(a * DEG) * 2.4, cos(a * DEG) * 2.4, 0.2, H); };
    shelf(254, 267, 2.5, 5); shelf(303, 318, 2.5, 5); shelf(68, 86, 1.6, 3);
    // the scrying bowl on a pedestal in the casting circle: silver water full of stars
    { const p = Wp(k, 0, 0, 0); A.add(lathe([[0.001, 0], [0.28, 0], [0.26, 0.06], [0.12, 0.12], [0.09, 0.7], [0.16, 0.78], [0.36, 0.86], [0.42, 0.95], [0.38, 0.96], [0.001, 0.9]], 20), metalFn(SILVER, '#4a4a5a', 30), -0.2, [p.x, p.y, p.z]);
      A.galaxy(new THREE.CircleGeometry(0.37, 24).rotateX(-PI / 2).translate(p.x, p.y + 0.93, p.z), [p.x, p.y + 0.93, p.z], 0.37);
      A.add(new THREE.TorusGeometry(0.4, 0.012, 6, 40).rotateX(PI / 2), '#e0c8ff', 1.6, [p.x, p.y + 0.96, p.z]);
      runeOrbit(A, Wp(k, 0, 1.55, 0), 0.6, 4, { s: 0.75, speed: 0.22, bob: 0.12 });
      solid(k, -0.45, 0, -0.45, 0.45, 1.0, 0.45); }
    // the reading desk by the window, open book, candles, quill, globe; the chair; a round rug
    { const th = 285 * DEG, r = 2.18, x = r * sin(th), z = r * cos(th), yaw = th;
      putK(k, boxG(1.3, 0.06, 0.65).translate(0, 0.76, 0), oak(0.55, OAKD), 0, x, 0, z, yaw);
      for (const [dx, dz] of [[-0.58, -0.26], [0.58, -0.26], [-0.58, 0.26], [0.58, 0.26]]) putK(k, new THREE.CylinderGeometry(0.035, 0.03, 0.76, 8).translate(dx, 0.38, dz), oak(0.4, OAKD), 0, x, 0, z, yaw);
      const tp = (dx, dz) => Wp(k, x + dx * cos(yaw) + dz * sin(yaw), 0.82, z - dx * sin(yaw) + dz * cos(yaw));
      { const p = tp(0, 0.02); for (const s of [-1, 1]) A.add(new THREE.BoxGeometry(0.2, 0.02, 0.28).rotateZ(s * 0.12).rotateY(yaw), '#f0e4c8', 0.25, [p.x + s * 0.1 * cos(yaw), p.y + 0.02, p.z - s * 0.1 * sin(yaw)]); }
      { const p = tp(0.45, -0.15); candleCluster(A, p.x, p.y, p.z, 4, [WAX.bone, WAX.lilac], { spread: 0.08, hmin: 0.1, hmax: 0.26, r: 0.028 }); }
      { const p = tp(-0.45, -0.12); A.add(new THREE.SphereGeometry(0.13, 16, 10), v => mix('#2a4a6a', '#c8a060', 0.5 + 0.5 * n3(v.x * 14, v.y * 14, v.z * 14)), 0.1, [p.x, p.y + 0.24, p.z]); A.add(new THREE.TorusGeometry(0.15, 0.008, 4, 24), metalFn(BRASS), -0.2, [p.x, p.y + 0.24, p.z]); A.add(new THREE.CylinderGeometry(0.06, 0.08, 0.1, 10), metalFn(BRASS), -0.2, [p.x, p.y + 0.05, p.z]); }
      for (let i = 0; i < 5; i++) { const p = tp(-0.2 + i * 0.03, 0.22); A.add(bookG(0.24, 0.04, 0.18).rotateY(yaw + i * 0.2), pick(A, BOOKC), 0, [p.x, p.y + 0.02 + i * 0.04, p.z]); }
      solid(k, x - 0.75, 0, z - 0.75, x + 0.75, 0.8, z + 0.75);
      const cp = Wp(k, x - 0.72 * sin(th), 0, z - 0.72 * cos(th)), cy = th + PI;
      A.add(boxG(0.55, 0.12, 0.55).rotateY(cy), '#6a1a3a', 0, [cp.x, cp.y + 0.38, cp.z]); A.add(boxG(0.55, 0.65, 0.12).translate(0, 0, 0.24).rotateY(cy), '#6a1a3a', 0, [cp.x, cp.y + 0.45, cp.z]);
      for (const [dx, dz] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) A.add(boxG(0.05, 0.38, 0.05).translate(dx, 0, dz).rotateY(cy), oak(0.4, OAKD), 0, [cp.x, cp.y, cp.z]); }
    { const p = Wp(k, 0, 0.012, 0); A.add(new THREE.CylinderGeometry(1.15, 1.15, 0.012, 40), v => { const r = hypot(v.x - p.x, v.z - p.z); return mix('#4a1a3a', '#a04a6a', 0.5 + 0.5 * sin(r * 22)); }, 0, [p.x, p.y, p.z]); }
    // floating books turning slowly round the room, floating candles above them
    KIT.movingPart(A, [...Wp(k, 0, 2.3, 0).toArray()], { axis: 'y', speed: 0.15 }, () => { const c = Wp(k, 0, 2.3, 0);
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, y = 0.25 * sin(i * 2.1), rr = 1.25 + 0.15 * sin(i * 1.3), op = i % 3 === 0;
        const g = op ? new THREE.BoxGeometry(0.34, 0.02, 0.24).rotateZ(0.15) : bookG(0.05, 0.24, 0.17); g.rotateX(0.3 * sin(i)).rotateY(a + 0.7).translate(c.x + sin(a) * rr, c.y + y, c.z + cos(a) * rr); A.add(g, op ? '#f0e4c8' : pick(A, BOOKC), op ? 0.4 : 0); } });
    KIT.movingPart(A, [...Wp(k, 0, 2.9, 0).toArray()], { axis: 'y', speed: -0.08 }, () => { const c = Wp(k, 0, 2.9, 0);
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.3, rr = 0.9 + 0.4 * (i % 2); A.add(new THREE.CylinderGeometry(0.022, 0.024, 0.16, 8), WAX.bone[1], 0.2, [c.x + sin(a) * rr, c.y + 0.1 * sin(i * 1.7), c.z + cos(a) * rr]);
        A.add(new THREE.SphereGeometry(0.022, 6, 4).scale(1, 1.8, 1), '#ffd890', 3.2, [c.x + sin(a) * rr, c.y + 0.1 * sin(i * 1.7) + 0.11, c.z + cos(a) * rr]); } });
    // a star map on the wall over the stairwell, and crystals and foxgloves at the window
    { const th = 345 * DEG, r = RI - 0.03, m = STO[k].m.clone().multiply(new THREE.Matrix4().makeRotationY(th)).multiply(new THREE.Matrix4().makeTranslation(0, 1.9, r)).multiply(new THREE.Matrix4().makeRotationY(PI));
      addIn(A, new THREE.PlaneGeometry(1.1, 0.8), m, v => mix('#1a1438', '#2a2050', 0.5 + 0.5 * n3(v.x * 5, v.y * 5, v.z * 5)), 0.2, true);
      for (let i = 0; i < 40; i++) { const x = (A.R() - 0.5) * 1.0, y = (A.R() - 0.5) * 0.7; addIn(A, new THREE.CircleGeometry(0.004 + A.R() * 0.01, 5).translate(x, y, 0.004), m, '#fff0d0', 2.2, true); }
      for (let i = 0; i < 6; i++) addIn(A, KIT.wire([V3((A.R() - 0.5) * 0.9, (A.R() - 0.5) * 0.6, 0.005), V3((A.R() - 0.5) * 0.9, (A.R() - 0.5) * 0.6, 0.005)], 0.0025, '#e8c068', 0.8, 1, 3), m, null);
      addIn(A, new THREE.TorusGeometry(0.6, 0.03, 4, 4).rotateZ(PI / 4).scale(1, 0.72, 1), m, metalFn(GOLD), -0.3); }
    for (const a of [0, 120]) { const o = OPEN.find(q => q.k === k && q.a === a); if (o) { const b = pt(o.F, 0.25, 0, -0.55); crystals(A, b, 1.1); const c = pt(o.F, -0.25, 0, -0.6); pot(A, c.x, c.y, c.z, 1.0, 'fox'); } }
    wisps(A, Wp(k, 0, 1.0, 0), 1.7, 2.4, 16);
  }

  // ---------------------------------------------------------------- the star room and bedchamber (under the hat)
  A.sec('starroom');
  { const k = 3;
    // the canopy bed against the wall, a rose quilt, pillows, gauze
    { const th = 98 * DEG, r = 1.45, x = r * sin(th), z = r * cos(th), yaw = th + PI / 2, Lb = 2.0, Wb = 1.45;
      const lp = (dx, y, dz) => Wp(k, x + dx * sin(th) + dz * cos(th), y, z + dx * cos(th) - dz * sin(th));
      putK(k, boxG(Wb, 0.3, Lb).translate(0, 0.2, 0), oak(0.5, OAKD), 0, x, 0, z, th);
      putK(k, boxG(Wb - 0.06, 0.2, Lb - 0.06).translate(0, 0.5, 0), '#f4e8ec', 0.04, x, 0, z, th);
      putK(k, boxG(Wb + 0.04, 0.1, Lb * 0.7).translate(0, 0.62, -Lb * 0.12), v => mix('#a02a5a', '#e07aa0', 0.5 + 0.5 * sin(v.x * 30) * sin(v.z * 30)), 0.05, x, 0, z, th);
      for (const s of [-0.35, 0.35]) putK(k, ell(0.3, 0.1, 0.18, 10, 6).translate(s, 0.72, Lb / 2 - 0.25), '#fff4f0', 0.05, x, 0, z, th);
      for (const [dx, dz] of [[-Wb / 2, -Lb / 2], [Wb / 2, -Lb / 2], [-Wb / 2, Lb / 2], [Wb / 2, Lb / 2]]) putK(k, new THREE.CylinderGeometry(0.04, 0.05, 2.3, 8).translate(dx, 1.15, dz), oak(0.5, OAKD), 0, x, 0, z, th);
      putK(k, boxG(Wb + 0.1, 0.06, Lb + 0.1).translate(0, 2.3, 0), v => [mix("#4a1a4a", "#8a3a7a", 0.5 + 0.5 * sin(v.x * 20) * sin(v.z * 20)), 0.06], 0, x, 0, z, th);
      putK(k, boxG(Wb, 0.9, 0.06).translate(0, 0.6, Lb / 2), oak(0.6, OAKD), 0, x, 0, z, th);
      // gauze drapes gathered at the four posts, tied with rose ribbons
      for (const [dx, dz] of [[-Wb / 2, -Lb / 2], [Wb / 2, -Lb / 2], [-Wb / 2, Lb / 2], [Wb / 2, Lb / 2]]) { const g = new THREE.CylinderGeometry(0.12, 0.2, 2.2, 10, 6, true, 0, PI * 1.6);
        warp(g, v => { const u = (v.y + 1.1) / 2.2, pinch = 1 - 0.65 * Math.exp(-((u - 0.45) ** 2) / 0.01); v.x *= pinch * (1 + 0.15 * sin(atan2(v.x, v.z) * 7)); v.z *= pinch; });
        putK(k, g.rotateY(atan2(dx, dz) + PI * 0.2).translate(dx, 1.2, dz), v => [mix('#f0d0e8', '#ffe8f4', 0.5 + 0.5 * sin(v.y * 9)), 0.1], 0, x, 0, z, th, true);
        putK(k, new THREE.TorusGeometry(0.075, 0.018, 4, 12).rotateX(PI / 2).translate(dx, 1.19, dz), '#c02a6a', 0.1, x, 0, z, th); }
      for (let i = 0; i < 12; i++) { const p = lp((A.R() - 0.5) * 1.6, 2.28, (A.R() - 0.5) * 1.2); A.add(new THREE.IcosahedronGeometry(0.02, 0), '#ffd8a0', 2.4, [p.x, p.y - 0.02, p.z]); }
      solid(k, x - 1.1, 0, z - 1.1, x + 1.1, 0.8, z + 1.1); void yaw; void lp; }
    // the orrery hanging from the hub: brass rings, a gold sun, planets on arms, turning; a second ring turning the other way
    { const MRi = MR.clone(), top = M.roof.lin[M.roof.lin.length - 1][1], hub = pt(MRi, 0, top - 0.3, 0), c = hub.clone().add(V3(0, -2.2, 0));
      A.add(KIT.wire([hub, c.clone().add(V3(0, 0.2, 0))], 0.01, BRASS, -0.2, 2, 4), null);
      A.add(new THREE.SphereGeometry(0.16, 16, 12), '#ffd27a', 2.6, [c.x, c.y, c.z]);
      KIT.movingPart(A, [c.x, c.y, c.z], { axis: 'y', speed: 0.18 }, () => {
        const P_ = [[0.45, '#b0c0ff', 0.04], [0.75, '#ff9a7a', 0.055], [1.05, '#a0e0c0', 0.07], [1.35, '#e8c8ff', 0.05]];
        P_.forEach(([R, col, s], i) => { const a = i * 2.1; A.add(new THREE.TorusGeometry(R, 0.008, 4, 48).rotateX(PI / 2), metalFn(BRASS), -0.25, [c.x, c.y - 0.02 * i, c.z]);
          A.add(KIT.wire([V3(c.x, c.y - 0.02 * i, c.z), V3(c.x + sin(a) * R, c.y - 0.02 * i, c.z + cos(a) * R)], 0.006, BRASS, -0.2, 1, 3), null);
          A.add(new THREE.SphereGeometry(s, 12, 8), col, 1.2, [c.x + sin(a) * R, c.y - 0.02 * i, c.z + cos(a) * R]); });
      });
      KIT.movingPart(A, [c.x, c.y, c.z], { axis: 'y', speed: -0.07 }, () => { A.add(new THREE.TorusGeometry(1.6, 0.014, 4, 64).rotateX(PI / 2 + 0.35), metalFn(GOLD), -0.3, [c.x, c.y, c.z]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; A.add(KIT.star5(0.05, 0.01, 5, 0.45), '#ffe8a0', 2.0, [c.x + sin(a) * 1.6, c.y + sin(a) * 0.55, c.z + cos(a) * 1.6]); } });
      runeOrbit(A, c.clone().add(V3(0, -1.1, 0)), 1.5, 5, { s: 0.9, speed: 0.1, bob: 0.25 }); }
    // a chest at the foot of the bed, a crystal ball, star maps and moons hung on threads, candles, a telescope at the balcony door
    { const th = 40 * DEG, x = 2.0 * sin(th), z = 2.0 * cos(th); putK(k, boxG(0.9, 0.5, 0.5), oak(0.5, OAKD), 0, x, 0, z, th); putK(k, new THREE.CylinderGeometry(0.25, 0.25, 0.9, 12, 1, false, 0, PI).rotateZ(PI / 2).translate(0, 0.5, 0), oak(0.6, OAKD), 0, x, 0, z, th);
      const p = Wp(k, x, 0.75, z); A.add(new THREE.SphereGeometry(0.14, 20, 14), '#e8d8ff', 0.6, [p.x, p.y + 0.14, p.z]); A.galaxy(new THREE.SphereGeometry(0.12, 16, 10).translate(p.x, p.y + 0.14, p.z), [p.x, p.y + 0.14, p.z], 0.12);
      A.add(lathe([[0.001, 0], [0.1, 0], [0.06, 0.04], [0.08, 0.06], [0.001, 0.06]], 12), metalFn(GOLD), -0.3, [p.x, p.y - 0.02, p.z]);
      candleCluster(A, ...Wp(k, x + 0.3 * cos(th), 0.5, z - 0.3 * sin(th)).toArray(), 3, [WAX.bone, WAX.lilac], { spread: 0.07, hmin: 0.1, hmax: 0.22, r: 0.028 });
      solid(k, x - 0.55, 0, z - 0.55, x + 0.55, 0.6, z + 0.55); }
    for (let i = 0; i < 9; i++) { const a = A.R() * TAU, d = 0.6 + A.R() * 1.4, y = 3.2 + A.R() * 1.8, p = Wp(k, sin(a) * d, y, cos(a) * d), L = 0.4 + A.R() * 0.6;
      A.add(KIT.wire([p, V3(p.x, p.y + L, p.z)], 0.003, '#e0c8a0', 0, 1, 3), null);
      if (i % 2) A.add(KIT.crescent(0.12).rotateY(A.R() * TAU), '#ffe8b0', 1.8, [p.x, p.y - 0.1, p.z]); else A.add(KIT.star5(0.09, 0.02, 5, 0.42).rotateY(A.R() * TAU), '#ffd890', 2.0, [p.x, p.y - 0.1, p.z]); }
    { const o = OPEN.find(q => q.k === k && q.kind === 'B'), b = pt(o.F, 0.9, 0, -0.9), dir = pt(o.F, 0, 1.0, 2).sub(b).normalize();
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; A.add(KIT.wire([V3(b.x, b.y + 1.1, b.z), V3(b.x + cos(a) * 0.35, b.y, b.z + sin(a) * 0.35)], 0.014, oak(0.5, OAKD)(V3()), 0, 2, 4), null); }
      const t0 = b.clone().add(V3(0, 1.15, 0)), q = new THREE.Quaternion().setFromUnitVectors(_up, dir);
      A.add(new THREE.CylinderGeometry(0.05, 0.075, 1.1, 12).applyQuaternion(q), metalFn(BRASS), -0.2, [t0.x, t0.y, t0.z]); }
    for (const a of [60, 180]) { const o = OPEN.find(q => q.k === k && q.a === a); if (o) { const b = pt(o.F, 0, 0, -0.35); pot(A, b.x, b.y, b.z, 1.0, 'fox'); } }
    { const p = Wp(k, 0, 0.012, 0); A.add(new THREE.CylinderGeometry(1.0, 1.0, 0.012, 40), v => { const r = hypot(v.x - p.x, v.z - p.z); return mix('#1a1a4a', '#4a3a8a', 0.5 + 0.5 * sin(r * 18)); }, 0, [p.x, p.y + 0.25, p.z]); void p; }
    wisps(A, Wp(k, 0, 0.8, 0), 1.8, 4.0, 22, '#e0d0ff');
  }

  // ---------------------------------------------------------------- balconies: pots, foxgloves, lavender, wisteria under, fairy lights on the parapet
  A.sec('balconies');
  for (const B of M.balc) {
    const m = M4(B.m), R = B.R - 0.08;
    for (let i = 0; i < 5; i++) { const a = (-70 + i * 35) * DEG, p = pt(m, sin(a) * (R - 0.32), 0, cos(a) * (R - 0.32)); pot(A, p.x, p.y, p.z, 1.0 + A.R() * 0.4, ['fox', 'lav', 'rose', 'fox', 'herb'][i]); }
    for (let i = 0; i < 7; i++) { const a = (-90 + i * 30) * DEG; wist(A, pt(m, sin(a) * (R + 0.1), -0.08, cos(a) * (R + 0.1)), 0.4 + 0.7 * A.R(), 1.2, pick(A, [['#e8d8f8', '#b892e0', '#7a52b8'], ['#dcc4f2', '#9c6cd4', '#5c2c9a']]), 0.14); }
    fairy(A, Array.from({ length: 8 }, (_, i) => { const a = (-100 + i * 200 / 7) * DEG; return pt(m, sin(a) * R, 1.05, cos(a) * R); }), 14, 0.06);
    for (let i = 0; i < 4; i++) { const a = (-60 + i * 40) * DEG; bundle(A, pt(m, sin(a) * (R + 0.09), 0.98, cos(a) * (R + 0.09)), 0.9, i % 2 === 0); }
  }

  // ---------------------------------------------------------------- outside: window boxes of foxgloves and roses, Kore's threads with bells
  A.sec('windows-out');
  OPEN.forEach((o, i) => { if (o.kind !== 'W') return; const m = o.F;
    addIn(A, new THREE.BoxGeometry(1.2, 0.2, 0.26).translate(0, -0.24, 0.42), m, v => mix('#4a2a1c', '#7a4a2c', 0.5 + 0.4 * sin(v.x * 50)), 0);
    for (let j = 0; j < 5; j++) { const x = (j / 4 - 0.5) * 1.0, p = pt(m, x, -0.14, 0.42); if (j % 2) foxglove(A, p, 0.55 + A.R() * 0.2, 0.8); else rose2(A, p, pt(m, x, 0.4, 1.2).sub(p).normalize(), 1.6, pick(A, ROSES.slice(2))); }
    for (let j = 0; j < 3; j++) { const x = (j / 2 - 0.5) * 0.9; wist(A, pt(m, x, -0.3, 0.5), 0.3 + A.R() * 0.35, 1.0); }
    if (i % 3 === 1) threads(A, pt(m, -0.8, 2.25, 0.3), pt(m, 0.8, 2.35, 0.3), 0.35, 3);
  });


  // ---------------------------------------------------------------- the great rose briar, kept off the doors, the windows, the greenhouse and the balconies
  A.sec('briar');
  // zones the canes walk round: each opening (wider for the front door, the greenhouse and the balconies)
  const ZONES = M.open.map(o => { const big = o.kind === 'D' ? [1.5, -0.3, 4.6] : o.kind === 'G' ? [1.85, -2.0, 2.6] : o.kind === 'B' ? [1.6, -1.4, 3.4] : [o.w / 2 + 0.32, o.y0 - 0.35, o.y1 + o.w / 2 + 0.3]; return { k: o.k, a: o.a * DEG, hw: big[0], y0: big[1], y1: big[2] }; });
  const dodge = (Y, az) => { const k = min(3, max(0, floor(Y))), yl = (Y - k) * STO[k].h, r = rAt(k, yl);
    for (const Z of ZONES) { const ys = (Z.k - k) * STO[k].h, y0 = Z.y0 + ys, y1 = Z.y1 + ys; if (yl < y0 || yl > y1) continue; const da = atan2(sin(az - Z.a), cos(az - Z.a)), hw = Z.hw / r;
      if (abs(da) < hw) { const e = min(1, min(yl - y0, y1 - yl) / 0.4); az = Z.a + Math.sign(da || 1) * (abs(da) + (hw - abs(da)) * e); } }
    return az; };
  const clear = Y => { const fy = Y - Math.round(Y) + 0.072; return Y > 0.6 ? 0.13 + 0.2 * sst(0.14, 0.03, abs(fy)) : 0.13; };
  const canes = [
    { a0: -0.95, turns: 0.42, Y1: 4.0, r: 0.16, roof: true },
    { a0: 0.95, turns: -0.4, Y1: 4.0, r: 0.15, roof: true },
    { a0: 2.6, turns: 0.3, Y1: 3.6, r: 0.13 },
    { a0: -2.6, turns: -0.45, Y1: 4.0, r: 0.15, roof: true },
    { a0: 3.3, turns: 0.25, Y1: 2.8, r: 0.12 },
    { a0: 1.6, turns: 0.2, Y1: 2.1, r: 0.12 },
  ];
  canes.forEach((C, ci) => {
    const pts = [], ar = C.a0 - 0.15 * Math.sign(C.turns);
    pts.push(V3(sin(ar) * 4.75, -0.05, cos(ar) * 4.75), V3(sin(ar) * 4.5, 0.3, cos(ar) * 4.5));
    const N = 30;
    for (let i = 0; i <= N; i++) { const u = i / N, Y = 0.05 + u * (C.Y1 - 0.05 - (C.roof ? 0.12 : 0)), az = dodge(Y, C.a0 + C.turns * TAU * u ** 1.5 + 0.1 * sin(u * 17 + ci)); pts.push(surf(Y, az, clear(Y) + 0.03 * sin(u * 23 + ci))); }
    if (C.roof) { const az = dodge(C.Y1 - 0.13, C.a0 + C.turns * TAU + 0.1 * sin(17 + ci)), az2 = az + 0.25 * Math.sign(C.turns);
      pts.push(roofP(0.0, az, -0.3).add(V3(0, -0.12, 0)), roofP(0.05, az, 0.1), roofP(0.3, az2, 0.12), roofP(0.9, az2 + 0.1, 0.1), roofP(1.6, az2 + 0.3, 0.08), roofP(2.3, az2 + 0.45, 0.07)); }
    const curve = cane(A, pts, C.r, { seed: 10 + ci, tub: 200, radial: 7, taper: 0.8, leaves: 40, ls: 1.9, spread: 0.35, roses: 2.0, rs: 2.6, thorns: 4, ax: 0, az: 0 });
    const p = V3();
    for (let k = 0; k < 14; k++) { const u = 0.06 + 0.92 * (k + A.R()) / 14; curve.getPointAt(u, p); const out = V3(p.x, 0, p.z).normalize(), side = V3(0, 1, 0).cross(out);
      const sg = (A.R() < 0.5 ? -1 : 1), L = 0.5 + A.R() * 0.7, e = p.clone().addScaledVector(side, sg * L).addScaledVector(out, 0.15).add(V3(0, (A.R() - 0.2) * L * 0.8, 0)), mid = p.clone().lerp(e, 0.5).addScaledVector(out, 0.18);
      // keep side shoots off openings too
      const Ye = (() => { for (let kk = 3; kk >= 0; kk--) { const b = V3(0, 0, 0).applyMatrix4(STO[kk].m).y; if (e.y >= b) return kk + (e.y - b) / STO[kk].h; } return 0; })(), aze = atan2(e.x, e.z);
      if (abs(dodge(Ye, aze) - aze) > 1e-3) continue;
      cane(A, [p, mid, e], C.r * 0.32, { seed: 100 + ci * 30 + k, tub: 10, radial: 4, taper: 0.7, leaves: 45, ls: 1.7, spread: 0.2, roses: 1.8, rs: 2.3, thorns: 3, ax: 0, az: 0 });
      rose2(A, e.clone().addScaledVector(out, 0.04), out.clone().add(V3(0, 0.3, 0)), 2.6, pick(A, ROSES)); }
  });
  for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + 0.3; if (abs(atan2(sin(a), cos(a))) < 0.35) continue; const pts = [V3(sin(a) * 4.45, 0.3, cos(a) * 4.45)]; for (let i = 1; i <= 4; i++) { const u = i / 4, aa = a + (A.R() - 0.5) * 0.5 * u; pts.push(V3(sin(aa) * (4.45 + u * 0.9), 0.3 * (1 - u) ** 1.5 - 0.04, cos(aa) * (4.45 + u * 0.9))); }
    KIT.bough(A, pts, u => 0.09 * (1 - u * 0.8), 200 + k, 16, 6, { pal: ['#2a2418', '#5a5236', '#7a7048'], moss: 0.6 }); }

  // ---------------------------------------------------------------- wisteria and fairy lights under the belts and the brim (not over the doors and windows)
  A.sec('wisteria');
  const WC = [['#e4d0f6', '#a87ad8', '#6a3aaa'], ['#dcc4f2', '#9c6cd4', '#5c2c9a'], ['#f0e4fa', '#c4a2e8', '#8a5ac8']];
  const overOpen = (k, az, pad = 0) => M.open.some(o => o.k === k && abs(atan2(sin(az - o.a * DEG), cos(az - o.a * DEG))) * rAt(k, 2) < (o.kind === 'W' ? o.w / 2 + 0.25 : o.kind === 'D' ? 1.5 : 1.7) + pad);
  const nearBig = (k, az) => M.open.some(o => o.k === k && o.kind !== 'W' && abs(atan2(sin(az - o.a * DEG), cos(az - o.a * DEG))) * rAt(k, 0) < 1.9);
  for (let Y = 1; Y <= 3; Y++) {
    for (let k = 0; k < 24; k++) { const az = k / 24 * TAU + A.R() * 0.15, heavy = 0.5 + 0.5 * sin(az * 2 + Y * 1.3); if (overOpen(Y - 1, az) || nearBig(Y, az)) continue; if (heavy < 0.35 && A.R() < 0.6) continue;
      const p = surf(Y - 0.1, az, 0.22); wist(A, p, 0.35 + 1.1 * heavy * (0.5 + 0.6 * A.R()), 1.7, pick(A, WC), 0.2); }
    const fp = []; for (let k = 0; k <= 24; k++) fp.push(surf(Y - 0.075, k / 24 * TAU + 0.1, 0.24)); fairy(A, fp, 40, 0.18, '#ffcc88');
  }
  { const fp = [];
    for (let k = 0; k < 34; k++) { const az = k / 34 * TAU + A.R() * 0.1, heavy = 0.55 + 0.45 * sin(az * 3 + 1); const p = roofP(0.08, az, -0.08 - A.R() * 0.3); wist(A, p, (overOpen(3, az, 0.2) ? 0.35 : 0.6 + 1.5 * heavy) * (0.5 + 0.6 * A.R()), 2.0, pick(A, WC), 0.22); }
    for (let k = 0; k <= 36; k++) fp.push(roofP(0.1, k / 36 * TAU, 0.06)); fairy(A, fp, 60, 0.3, '#ffcc88'); }

  // ---------------------------------------------------------------- the great ring of rune stones turning round the tower, and wisps about it
  A.sec('runes-out');
  runeOrbit(A, V3(0, 12.4, 0), 5.1, 10, { s: 2.3, speed: 0.06, bob: 0.6, glow: 2.0 });
  runeOrbit(A, V3(0, 6.6, 0), 5.3, 7, { s: 1.7, speed: -0.045, bob: 0.5, ph: 0.3, col: '#ff9ad8', glow: 1.8 });
  wisps(A, V3(0, 0.6, 0), 5.6, 9.0, 36, '#ffd8f0', 0.05);

  // ---------------------------------------------------------------- the hat's curled tip: a gold star on a thread
  A.sec('tip');
  { const e = V3(...M.roof.tipEnd).applyMatrix4(MR); A.add(KIT.wire([e, V3(e.x, e.y - 0.6, e.z)], 0.008, GOLD, -0.3, 2, 3), null);
    A.add(KIT.star5(0.3, 0.06, 5, 0.45), '#ffd27a', 2.2, [e.x, e.y - 0.95, e.z]); A.add(new THREE.IcosahedronGeometry(0.06, 1), '#fff0c0', 3, [e.x, e.y - 0.95, e.z + 0.04]); }

  // ---------------------------------------------------------------- the dooryard garden: the outdoor cauldron, roses, lilacs, foxgloves, lanterns, petals
  A.sec('garden');
  { const cx = -4.35, cz = 3.7;
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.4; A.add(KIT.wire([V3(cx + cos(a) * 0.3, 0.42, cz + sin(a) * 0.3), V3(cx + cos(a) * 0.36, 0.2, cz + sin(a) * 0.36), V3(cx + cos(a) * 0.4, 0.0, cz + sin(a) * 0.4)], 0.025, IRON, 0, 6, 5), null); }
    A.add(lathe([[0.001, 0.25], [0.2, 0.26], [0.33, 0.36], [0.38, 0.5], [0.36, 0.66], [0.3, 0.74], [0.32, 0.77], [0.34, 0.78], [0.28, 0.78], [0.26, 0.74], [0.001, 0.7]], 20), v => mix('#1a1a20', '#4a4a54', 0.4 + 0.4 * n3(v.x * 20, v.y * 20, v.z * 20)), 0, [cx, 0, cz]);
    A.add(new THREE.CircleGeometry(0.27, 20).rotateX(-PI / 2), v => [mix('#ff6ab0', '#ffc0e0', 0.5 + 0.5 * n3(v.x * 30, 0, v.z * 30)), 2.2], 0, [cx, 0.72, cz]);
    for (let k = 0; k < 6; k++) A.add(new THREE.IcosahedronGeometry(0.03 + A.R() * 0.03, 0), '#ffd0ec', 2.5, [cx + (A.R() - 0.5) * 0.3, 0.76 + A.R() * 0.05, cz + (A.R() - 0.5) * 0.3]);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; A.add(new THREE.DodecahedronGeometry(0.07 + A.R() * 0.04, 0), '#4a4048', 0, [cx + cos(a) * 0.42, 0.04, cz + sin(a) * 0.42]); }
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; A.add(new THREE.CylinderGeometry(0.03, 0.035, 0.4, 5).rotateZ(PI / 2).rotateY(a), '#4a3020', 0, [cx + cos(a) * 0.1, 0.06, cz + sin(a) * 0.1]); }
    A.add(new THREE.IcosahedronGeometry(0.13, 1), '#ff9a40', 2.6, [cx, 0.12, cz]); A.flames.push(KIT.flameGeo(cx, 0.08, cz, 3.2));
    A.smokes.push(KIT.smokeGeo(cx, 0.78, cz, A.R, 1.4, 0.07));
    pot(A, cx + 0.75, 0, cz - 0.25, 1.4, 'lav'); pot(A, cx + 0.5, 0, cz + 0.45, 1.2, 'herb'); pot(A, cx - 0.2, 0, cz - 0.75, 1.3, 'fox');
    runeOrbit(A, V3(cx, 1.3, cz), 0.6, 3, { s: 0.7, speed: 0.3, bob: 0.1 });
    LOOK.walk.solid.push([cx - 0.5, 0, cz - 0.5, cx + 0.5, 0.8, cz + 0.5]);
  }
  const RED = [['#6a0618', '#c8203e'], ['#7a0a1e', '#d8304c'], ['#8a0e2a', '#e05070'], ['#b0305a', '#f8a8c4']];
  for (const [x, z, s] of [[4.2, 4.0, 2.0], [3.4, 4.6, 1.6], [4.9, 3.1, 1.7], [-5.0, 2.6, 1.6], [-4.4, -4.2, 1.8], [4.3, -4.3, 1.8], [-3.3, -5.1, 1.5], [3.4, -5.0, 1.5]]) bush(A, x, 0, z, s, RED);
  for (const [x, z, s] of [[2.4, 5.2, 1.2], [-2.6, 5.1, 1.1], [5.3, -2.6, 1.2], [-5.3, -2.4, 1.2], [-5.4, 0.8, 1.0], [5.4, 1.0, 1.0]]) P.lilacBush(A, x, 0, z, s);
  for (const [x, z] of [[1.25, 5.9], [-1.25, 5.9], [5.0, -5.0], [-5.0, -5.0]]) P.lantern(A, x, 0, z, 2.2, BRASS);
  for (const [x, z] of [[1.6, 5.0], [-1.7, 5.2], [5.2, 2.2], [-5.3, -0.8], [0.6, -5.5], [-2.5, -5.2], [3.0, 5.4]]) foxPatch(A, V3(x, 0, z), 6, 0.45, 1.25, 1.2);
  petals(A, 0, 0.005, 0, 6.0, 140, ['#b8142e', '#d83a5a', '#e8708c', '#f4b0c4'], (x, z) => hypot(x, z) > 4.7 && abs(x) < 5.9 && abs(z) < 5.9 && !(abs(x) < 1.0 && z > 4.4));
  const WF = ['#f6f2ff', '#ece4fa', '#fff8f0', '#e8d8f4', '#c9a6e8'];
  for (let i = 0; i < 80; i++) { const a = A.R() * TAU, d = 4.75 + A.R() * 1.3, x = sin(a) * d, z = cos(a) * d; if (abs(x) > 5.9 || abs(z) > 5.9 || (abs(x) < 1.1 && z > 4.4)) continue; KIT.flower(A, x, 0, z, 0.08 + A.R() * 0.2, { col: pick(A, WF), s: 1 + A.R() * 0.6 }); }
  for (let k = 0; k < 4; k++) { const a = (k * 90 + 45) * DEG; KIT.fern(A, sin(a) * 5.4, 0, cos(a) * 5.4, 1.0); }
}
