// A08 · The Wrecklight Shrine (The Stormwall). Mournful: sea-green lantern light, wet stone, grey mist and spray.
// The stone (bake/wreck.js): a broken ship's bow set into a storm-grey sea wall on a two-step ledge, its deck the
// table, its stem snapped off, a mast stump behind with a yard, two mooring bollards. Here: the sea-glass lantern on
// an iron arm off the mast, two smaller ones at the yard's ends, a torn sail, drowned sailors' tokens hung on cords
// from the yard, anchor chains out of the hawse hole and draped over the bollards to a great iron anchor, a wreath of
// sea pinks on the stem, and on the deck a conch, a brass compass, rings, sea glass, a sea-glass knife, gull
// feathers, shells, a coil of knotted rope, a bottle with a letter and pale candles.
import { KIT, P, V3, THREE, tube, lathe, ell, warp, TAU, DEG, WAX, GOLD, BRASS, SILVER, IRON, metalFn, mix, n3, sst, candleCluster, dishCandle, R2, pick } from '../dress/common.js';
const { sin, cos, PI, abs, hypot, sqrt, atan2, max, min } = Math;

const COPPER = '#7fc8aa', COPPER_LO = '#2c4a40', ROPE = ['#5a4a34', '#b8a07a'], SEAGLASS = ['#58e8b8', '#7ad8e8', '#a8f0c8', '#3ab890'];
const BONE_WAX = ['#9a9a90', '#eee8da'], SEA_WAX = ['#6a8a82', '#d8efe6'];

export const LOOK = {
  name: 'The Wrecklight Shrine', land: 'The Stormwall', mood: 'Mournful', seed: 81,
  pals: [
    { dark: '#1f2428', light: '#9ca6aa', metal: '#86ceb2', moss: '#3a5a4a', glow: '#8affd4' },   // storm-grey stone, verdigris copper
    { dark: '#2a2622', light: '#b8ae9c', metal: '#7cc8a8', moss: '#5a9e86', glow: '#8affd4' },   // bleached driftwood, copper sheathing
  ],
  glowGain: 0.85, self: 0.2, wet: 0.65,
  candle: { color: '#ffd2a8', n: 4, dist: 4.5, k: 0.36 },
  lights: [
    { p: [0, 3.45, 0.36], c: '#3cffb4', i: 2.2, d: 7.5, flick: 0.08 },   // the sea-glass lantern over the deck
    { p: [-0.95, 3.55, -0.42], c: '#4ad8ff', i: 0.8, d: 3.5, flick: 0.1 },   // the blue lantern on the yard
    { p: [0.95, 3.55, -0.42], c: '#5affc0', i: 0.8, d: 3.5, flick: 0.1 },    // the green lantern on the yard
    { p: [0, 1.25, 0.25], c: '#7affd8', i: 0.55, d: 2.6 },                  // the copper compass rose on the deck
  ],
  sky: { hemi: '#557280', hemiI: 0.95, ground: '#161c20', moon: '#b0c8d8', moonI: 1.4, fog: '#2a3840', top: '#060a0e', horizon: '#324650', grass: '#26302c', grass2: '#3a4442', dayGrass: '#6a7a5a', dayGrass2: '#8a8a6a' },
  view: { target: [0, 1.85, 0.1], close: [28, 15, 8.3], far: [34, 20, 13.0], fov: 40 },
};

// ------------------------------------------------------------------ helpers (this altar's own)
// a chain of iron links along a curve; r = link size
function chain(A, pts, r = 0.032, col = ['#1c1a1e', '#5a5048'], rust = 0.35) {
  const cv = new THREE.CatmullRomCurve3(pts), L = cv.getLength(), n = max(2, Math.round(L / (r * 1.55)));
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), X = V3(1, 0, 0), m = new THREE.Matrix4();
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = cv.getPointAt(u), tg = cv.getTangentAt(u);
    const g = new THREE.TorusGeometry(r * 0.62, r * 0.2, 4, 8).scale(1.45, 1, 1);
    q.setFromUnitVectors(X, tg); q2.setFromAxisAngle(X, (i % 2) * PI / 2 + 0.3); q.multiply(q2);
    m.compose(p, q, V3(1, 1, 1)); g.applyMatrix4(m);
    A.add(g, v => mix(mix(col[0], col[1], 0.5 + 0.5 * n3(v.x * 40, v.y * 40, v.z * 40)), '#7a4a2a', rust * sst(0.2, 0.7, n3(v.x * 13 + 3, v.y * 13, v.z * 13))), 0);
  }
  return cv;
}
// a hanging sea-glass lantern: copper cap and base, six copper bars, green glass glowing from within
function seaLantern(A, x, y, z, s = 1, glass = '#4affb8', o = {}) {
  const S = l => l.map(([a, b]) => [a * s, b * s]), mf = metalFn(COPPER, COPPER_LO, 70);
  A.add(lathe(S([[0.001, 0], [0.07, 0], [0.085, 0.02], [0.07, 0.035], [0.001, 0.035]]), 6), mf, -0.2, [x, y, z]);
  A.add(lathe(S([[0.06, 0.03], [0.075, 0.08], [0.078, 0.2], [0.066, 0.27], [0.001, 0.29]]), 6), glass, 1.25, [x, y, z]);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; A.add(new THREE.BoxGeometry(0.012 * s, 0.26 * s, 0.012 * s), mf, -0.2, [x + cos(a) * 0.079 * s, y + 0.16 * s, z + sin(a) * 0.079 * s], [0, -a, 0]); }
  A.add(lathe(S([[0.095, 0], [0.085, 0.025], [0.04, 0.08], [0.02, 0.1], [0.028, 0.11], [0.001, 0.13]]), 6), mf, -0.25, [x, y + 0.27 * s, z]);
  A.add(new THREE.TorusGeometry(0.022 * s, 0.006 * s, 5, 12), mf, -0.2, [x, y + 0.42 * s, z]);
  if (o.drops) for (let k = 0; k < 6; k++) { const a = (k + 0.5) / 6 * TAU; A.add(new THREE.OctahedronGeometry(0.012 * s, 0), glass, 0.9, [x + cos(a) * 0.09 * s, y - 0.01 * s, z + sin(a) * 0.09 * s], [0, 0, 0], [1, 1.8, 1]); }
  return [x, y + 0.42 * s, z];
}
// a rope along points (two twisted strands), knots as lumps where asked
function rope(A, pts, r = 0.012, knots = [], seg = 40) {
  const cv = new THREE.CatmullRomCurve3(pts);
  A.add(tube(pts, r, seg, 6), v => mix(ROPE[0], ROPE[1], 0.5 + 0.45 * sin(v.x * 300 + v.y * 300 + v.z * 300)), 0);
  for (const u of knots) { const p = cv.getPointAt(u); A.add(ell(r * 2.4, r * 2.6, r * 2.4, 8, 6), mix(ROPE[0], ROPE[1], 0.6), 0, [p.x, p.y, p.z], [A.R(), A.R(), 0]); }
  return cv;
}
function ropeCoil(A, x, y, z, R = 0.12, turns = 4, r = 0.012) {
  const pts = []; for (let i = 0; i <= turns * 16; i++) { const u = i / (turns * 16), a = u * turns * TAU, rr = R * (0.55 + 0.45 * u); pts.push(V3(x + cos(a) * rr, y + r + 0.004 * sin(a * 3) + (u > 0.95 ? (u - 0.95) * 0.6 : 0), z + sin(a) * rr)); }
  pts.push(V3(x + R * 1.5, y + r, z + R * 0.6), V3(x + R * 2.4, y + r, z + R * 0.3));
  rope(A, pts, r, [0.98], turns * 28);
  A.add(ell(r * 3, r * 2.6, r * 3, 8, 6), mix(ROPE[0], ROPE[1], 0.5), 0, [x + R * 2.4, y + r, z + R * 0.3]);
}
// a conch shell: a spiral cone with knobs, its pink mouth turned up
function conch(A, x, y, z, s = 1, yaw = 0) {
  const g = new THREE.Group(), out = [];
  const prof = [[0.001, 0], [0.03, 0.02], [0.06, 0.06], [0.075, 0.1], [0.07, 0.14], [0.05, 0.18], [0.03, 0.22], [0.012, 0.27], [0.001, 0.3]].map(([a, b]) => [a * s, b * s]);
  const body = lathe(prof, 18); warp(body, v => { const a = atan2(v.x, v.z), k = 1 + 0.12 * sin(a * 7 + v.y * 60 / s) * sst(0.08 * s, 0.2 * s, v.y); v.x *= k; v.z *= k; v.x += 0.01 * s * sin(v.y * 30 / s); });
  body.rotateZ(PI / 2 - 0.25); body.rotateY(yaw);
  A.add(body, v => mix('#c8a888', '#f2e2cc', 0.5 + 0.5 * sin(v.x * 260 + v.y * 100)), 0.04, [x, y + 0.075 * s, z]);
  const lip = new THREE.SphereGeometry(1, 14, 8, 0, PI, 0, PI).scale(0.06 * s, 0.03 * s, 0.11 * s); lip.rotateY(yaw + PI / 2);
  A.addThin(lip, '#f0a8a0', 0.12, [x + cos(yaw) * 0.04 * s, y + 0.1 * s, z - sin(yaw) * 0.04 * s]);
}
// a brass sailor's compass: a round case, a glass with a rose and a needle
function compass(A, x, y, z, s = 1, yaw = 0) {
  const mf = metalFn(BRASS, '#5a3a12', 90);
  A.add(lathe([[0.001, 0], [0.07 * s, 0], [0.075 * s, 0.008 * s], [0.075 * s, 0.03 * s], [0.068 * s, 0.034 * s], [0.06 * s, 0.03 * s], [0.001, 0.03 * s]], 28), mf, -0.3, [x, y, z]);
  A.add(new THREE.CircleGeometry(0.06 * s, 28).rotateX(-PI / 2), '#e8e0c8', 0.2, [x, y + 0.031 * s, z]);
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + yaw; A.add(new THREE.BoxGeometry(0.003 * s, 0.001, 0.02 * s), '#3a2a1a', 0, [x + sin(a) * 0.048 * s, y + 0.032 * s, z + cos(a) * 0.048 * s], [0, a, 0]); }
  A.add(new THREE.ConeGeometry(0.008 * s, 0.09 * s, 4).rotateZ(PI / 2), '#a81c20', 0.3, [x, y + 0.034 * s, z], [0, yaw + 0.6, 0], [1, 0.25, 1]);
  A.add(new THREE.TorusGeometry(0.012 * s, 0.003 * s, 5, 12), mf, -0.2, [x + 0.08 * s * sin(yaw), y + 0.02 * s, z + 0.08 * s * cos(yaw)], [0, yaw + PI / 2, 0]);
}
function ring(A, x, y, z, r = 0.012, col = GOLD, lean = 0.2) { A.add(new THREE.TorusGeometry(r, r * 0.24, 6, 20), metalFn(col, '#5a3a12', 120), -0.3, [x, y + r * 0.3, z], [PI / 2 - lean, A.R() * 3, 0]); }
// a knife of sea glass: a leaf blade of green glass on a bone-and-copper hilt
function glassKnife(A, x, y, z, yaw = 0, s = 1) {
  const sh = new THREE.Shape(); sh.moveTo(0, -0.012 * s); sh.quadraticCurveTo(0.14 * s, -0.026 * s, 0.24 * s, 0); sh.quadraticCurveTo(0.14 * s, 0.022 * s, 0, 0.012 * s); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.004 * s, bevelEnabled: true, bevelThickness: 0.002 * s, bevelSize: 0.003 * s, bevelSegments: 1, curveSegments: 8 });
  g.rotateX(-PI / 2); g.rotateY(yaw); A.add(g, '#5ae8b4', 0.75, [x, y + 0.008, z]);
  const hg = new THREE.CylinderGeometry(0.011 * s, 0.013 * s, 0.11 * s, 8).rotateZ(PI / 2).translate(-0.055 * s, 0, 0); hg.rotateY(yaw); A.add(hg, '#e0d8c4', 0.04, [x, y + 0.012, z]);
  const gd = new THREE.BoxGeometry(0.012 * s, 0.01 * s, 0.06 * s); gd.rotateY(yaw); A.add(gd, metalFn(COPPER, COPPER_LO), -0.2, [x, y + 0.012, z]);
}
// a grey-and-white gull feather lying on a surface
function feather(A, x, y, z, yaw = 0, s = 1, lift = 0) {
  const g = new THREE.PlaneGeometry(0.045 * s, 0.24 * s, 1, 6); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const yy = p.getY(i) / (0.12 * s); p.setX(i, p.getX(i) * (1 - sst(-0.6, 1, yy) * 0.75) + 0.01 * s * yy * yy); p.setZ(i, 0.012 * s * (1 - yy * yy)); }
  g.rotateX(-PI / 2 + lift); g.rotateY(yaw); g.computeVertexNormals();
  A.addThin(g, v => [mix('#4a4e54', '#f2f2ee', sst(-0.06, 0.04, (v.x - x) * sin(yaw) + (v.z - z) * cos(yaw) + 0.03)), 0.02], 0, [x, y + 0.006, z]);
  A.add(KIT.wire([V3(x - sin(yaw) * 0.12 * s, y + 0.008, z - cos(yaw) * 0.12 * s), V3(x + sin(yaw) * 0.13 * s, y + 0.008, z + cos(yaw) * 0.13 * s)], 0.0018 * s, '#e8e4dc', 0, 3, 3), null);
}
// a sea pink (thrift): a pink pom on a thin stalk from a cushion of grass
function seaPinks(A, x, y, z, n = 7, s = 1, cols = ['#f08ab8', '#e86aa0', '#f8c0d8', '#d8508c']) {
  for (let k = 0; k < 10; k++) { const a = A.R() * TAU, L = (0.06 + A.R() * 0.06) * s; A.soup.tri(V3(x + cos(a) * 0.012, y, z + sin(a) * 0.012), V3(x - cos(a) * 0.012, y, z - sin(a) * 0.012), V3(x + cos(a + 0.4) * L * 0.6, y + L, z + sin(a + 0.4) * L * 0.6), mix('#3a5a34', '#7a9a50', A.R())); }
  for (let k = 0; k < n; k++) {
    const a = A.R() * TAU, d = A.R() * 0.07 * s, h = (0.1 + A.R() * 0.12) * s, tx = x + cos(a) * d, tz = z + sin(a) * d;
    A.add(KIT.wire([V3(x + cos(a) * d * 0.3, y, z + sin(a) * d * 0.3), V3(tx, y + h, tz)], 0.002 * s, '#4a6a3a', 0, 3, 3), null);
    const c = pick(A, cols); for (let j = 0; j < 7; j++) { const b = A.R() * TAU, e = A.R() * PI; A.add(new THREE.OctahedronGeometry(0.008 * s, 0), mix(c, '#ffffff', A.R() * 0.3), 0.1, [tx + sin(e) * cos(b) * 0.014 * s, y + h + cos(e) * 0.012 * s, tz + sin(e) * sin(b) * 0.014 * s]); }
  }
}
// a wreath of sea pinks and sea grass, a ring of radius R standing in the plane facing `yaw`
function wreath(A, c, R = 0.16, yaw = 0, s = 1) {
  const ca = cos(yaw), sa = sin(yaw), at = (a, r, dz = 0) => V3(c.x + cos(a) * r * ca + dz * sa, c.y + sin(a) * r, c.z - cos(a) * r * sa + dz * ca);
  const pts = []; for (let i = 0; i <= 40; i++) pts.push(at(i / 40 * TAU, R));
  A.add(tube(pts, 0.018 * s, 60, 6, true), v => mix('#2e4a2c', '#5a7a44', 0.5 + 0.5 * n3(v.x * 50, v.y * 50, v.z * 50)), 0);
  for (let k = 0; k < 80; k++) { const a = A.R() * TAU, r = R + (A.R() - 0.5) * 0.04, p = at(a, r, (A.R() - 0.3) * 0.03), L = 0.05 + A.R() * 0.04, b = a + (A.R() - 0.5) * 1.5;
    A.soup.tri(p, V3(p.x + 0.006, p.y, p.z), V3(p.x + cos(b) * L * ca, p.y + sin(b) * L, p.z - cos(b) * L * sa), mix('#3a5a30', '#8aa860', A.R())); }
  for (let k = 0; k < 26; k++) { const a = A.R() * TAU, p = at(a, R + (A.R() - 0.5) * 0.03, 0.02), col = pick(A, ['#f08ab8', '#e86aa0', '#f8c0d8', '#d8508c']);
    for (let j = 0; j < 6; j++) A.add(new THREE.OctahedronGeometry(0.009, 0), mix(col, '#ffffff', A.R() * 0.3), 0.12, [p.x + (A.R() - 0.5) * 0.026, p.y + (A.R() - 0.5) * 0.026, p.z + (A.R() - 0.5) * 0.026]); }
  // a black ribbon tied at the bottom, tails hanging
  const b = at(-PI / 2, R, 0.025); A.add(ell(0.02, 0.016, 0.01, 8, 6), '#141418', 0, [b.x, b.y, b.z]);
  for (const d of [-1, 1]) A.addThin(warp(new THREE.PlaneGeometry(0.028, 0.18, 1, 5), v => { v.x += d * (0.12 - v.y) * 0.25; v.z += 0.01 * sin(v.y * 30); }), '#1a1a20', 0.02, [b.x + d * 0.015 * ca, b.y - 0.09, b.z - d * 0.015 * sa], [0, yaw, 0]);
}
// a glass bottle lying on its side, a rolled letter inside
function bottle(A, x, y, z, yaw = 0, s = 1) {
  const g = lathe([[0.001, 0], [0.035, 0], [0.038, 0.01], [0.038, 0.13], [0.03, 0.16], [0.013, 0.18], [0.013, 0.22], [0.016, 0.225], [0.001, 0.23]].map(([a, b]) => [a * s, b * s]), 14);
  g.rotateZ(-PI / 2); g.rotateY(yaw); A.add(g, '#2a7a62', 0.22, [x, y + 0.038 * s, z]);
  const cork = new THREE.CylinderGeometry(0.012 * s, 0.012 * s, 0.03 * s, 8).rotateZ(PI / 2).translate(0.235 * s, 0, 0); cork.rotateY(yaw); A.add(cork, '#8a6a48', 0, [x, y + 0.038 * s, z]);
  const pap = new THREE.CylinderGeometry(0.014 * s, 0.014 * s, 0.1 * s, 8).rotateZ(PI / 2).translate(0.07 * s, 0, 0); pap.rotateY(yaw); A.add(pap, '#e8dcc0', 0.15, [x, y + 0.035 * s, z]);
}
// a great iron anchor: ring, stock, shank, curved arms with flukes. Its crown at (x, y, z); it leans back by `lean`
function anchor(A, x, y, z, yaw = 0, lean = 0.3, s = 1) {
  const grp = [], col = v => mix(mix('#17151a', '#4a4248', 0.5 + 0.5 * n3(v.x * 30, v.y * 30, v.z * 30)), '#6a3a1e', 0.4 * sst(0.25, 0.7, n3(v.x * 9 + 5, v.y * 9, v.z * 9)));
  grp.push(new THREE.CylinderGeometry(0.035 * s, 0.045 * s, 1.0 * s, 10).translate(0, 0.55 * s, 0));
  grp.push(new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 0.62 * s, 8).rotateZ(PI / 2).translate(0, 0.94 * s, 0));
  for (const sx of [-1, 1]) grp.push(new THREE.SphereGeometry(0.045 * s, 8, 6).translate(sx * 0.31 * s, 0.94 * s, 0));
  grp.push(new THREE.TorusGeometry(0.08 * s, 0.022 * s, 8, 20).translate(0, 1.11 * s, 0));
  grp.push(new THREE.TorusGeometry(0.42 * s, 0.04 * s, 8, 28, PI * 0.78).rotateZ(PI + PI * 0.11).translate(0, 0.45 * s, 0));
  for (const sx of [-1, 1]) { const a = -PI / 2 + sx * PI * 0.39, px = cos(a) * 0.42 * s, py = 0.45 * s + sin(a) * 0.42 * s; const fl = new THREE.ConeGeometry(0.1 * s, 0.22 * s, 3).scale(1, 1, 0.35).rotateZ(sx * 0.6).translate(px, py + 0.06 * s, 0); grp.push(fl); }
  grp.push(new THREE.SphereGeometry(0.06 * s, 10, 8).translate(0, 0.05 * s, 0));
  for (const g of grp) { g.rotateX(-lean); g.rotateY(yaw); A.add(g, col, 0, [x, y, z]); }
  // the ring's top, for a chain to start from
  const ry = 1.11 * s, top = V3(0, ry * cos(lean), -ry * sin(lean)).applyAxisAngle(V3(0, 1, 0), yaw); return V3(x + top.x, y + top.y, z + top.z);
}
// a long strand of kelp lying on stone: a dark olive ribbon with frilled edges
function kelp(A, pts, w = 0.05) {
  const cv = new THREE.CatmullRomCurve3(pts), n = 24;
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, p0 = cv.getPointAt(u0), p1 = cv.getPointAt(u1), t = cv.getTangentAt(u0), sx = V3(-t.z, 0, t.x).normalize().multiplyScalar(w * (0.6 + 0.4 * sin(u0 * 9))), sy = V3(-t.z, 0, t.x).normalize().multiplyScalar(w * (0.6 + 0.4 * sin(u1 * 9)));
    const c = mix('#2a3018', '#6a6a2a', 0.4 + 0.4 * sin(u0 * 12));
    A.soup.quad(p0.clone().add(sx).add(V3(0, 0.004 * sin(i * 2.3), 0)), p1.clone().add(sy).add(V3(0, 0.004 * cos(i * 1.7), 0)), p1.clone().sub(sy), p0.clone().sub(sx), c, 0.02);
  }
}
// a torn sail hanging from the yard: grey canvas, ragged foot, a slow billow
function sail(A, x0, x1, y, z, drop = 1.3) {
  const w = x1 - x0, g = new THREE.PlaneGeometry(w, drop, 18, 16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) + w / 2) / w, v = (drop / 2 - p.getY(i)) / drop; let yy = y - v * drop, zz = z + 0.12 * sin(u * PI) * v + 0.04 * sin(u * 9 + v * 5) * v;
    // the ragged foot: the cloth is torn shorter towards one side
    const foot = 0.55 + 0.35 * u + 0.12 * sin(u * 23) + 0.08 * sin(u * 51); if (v > foot) yy = y - foot * drop - (v - foot) * 0.05;
    p.setXYZ(i, x0 + u * w + 0.03 * sin(v * 7), yy, zz);
  }
  g.computeVertexNormals();
  A.addThin(g, v => [mix('#262826', '#66645c', 0.55 + 0.3 * n3(v.x * 6, v.y * 6, 1) - 0.25 * sst(-0.1, 0.4, n3(v.x * 3 + 4, v.y * 3, 2))), 0.03], 0);
}
// a broken plank (driftwood) lying on the ground
function plank(A, x, y, z, yaw, L = 0.9, w = 0.14) {
  const g = new THREE.BoxGeometry(L, 0.035, w, 10, 1, 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const xx = p.getX(i); if (xx > L / 2 - 0.01) p.setX(i, xx - 0.12 * abs(sin(p.getZ(i) * 60))); }
  g.computeVertexNormals(); g.rotateZ(0.04); g.rotateY(yaw); A.add(g, v => mix('#5a5248', '#b0a890', 0.5 + 0.4 * sin(v.x * 80 * cos(yaw) - v.z * 80 * sin(yaw) + n3(v.x * 9, 0, v.z * 9) * 3)), 0, [x, y + 0.018, z]);
}

export function dress(A, M) {
  const dk = M.deckY, fl = M.floorY, mz = M.mast.z, yy = M.mast.yard, yz = M.mast.yardZ;
  // ---------------------------------------------------------------- the lanterns, the sail, the tokens
  A.sec('mast');
  // an iron arm out of the mast, the sea-glass lantern hung from it over the deck
  const armY = 4.3, armZ = 0.36, iron = v => mix('#141218', '#3a3440', 0.5 + 0.5 * sin(v.y * 40));
  A.add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 16), iron, 0, [0, armY, mz]);
  A.add(tube([V3(0, armY + 0.02, mz + 0.15), V3(0, armY + 0.05, mz + 0.3), V3(0, armY + 0.02, armZ - 0.08), V3(0, armY - 0.06, armZ)], 0.018, 24, 6), iron, 0);
  A.add(tube([V3(0, armY - 0.32, mz + 0.16), V3(0, armY - 0.18, mz + 0.35), V3(0, armY - 0.03, armZ - 0.2)], 0.011, 16, 5), iron, 0);
  for (let k = 0; k < 3; k++) A.add(new THREE.TorusGeometry(0.016, 0.004, 5, 10), iron, 0, [0, armY - 0.1 - k * 0.035, armZ], [0, (k % 2) * PI / 2, 0], [1, 1.5, 1]);
  seaLantern(A, 0, armY - 0.62, armZ, 1.55, '#3cffb4', { drops: true });
  // two smaller lanterns hung from the yard's ends on short ropes
  for (const [sx, glass] of [[-1, '#46d8ff'], [1, '#5affc0']]) {
    const x = sx * 0.9; rope(A, [V3(x, yy, yz), V3(x, yy - 0.18, yz), V3(x, yy - 0.34, yz)], 0.007, [0.5]);
    seaLantern(A, x, yy - 0.34 - 0.42 * 0.95, yz, 0.95, glass);
    // the shrouds: ropes from the yard down to the deck's edge, with knots
    const e = M.deckEdge[3]; rope(A, [V3(x * 0.98, yy + 0.02, yz), V3(sx * (e[0] + 0.15), (yy + dk) / 2 + 0.2, (yz + e[1]) / 2), V3(sx * (e[0] - 0.02), dk + 0.02, e[1])], 0.009, [0.3, 0.55, 0.8]);
  }
  // the torn sail, hanging behind the yard
  sail(A, -0.88, 0.86, yy - 0.04, mz - 0.26, 1.45);
  // drowned sailors' tokens on cords from the yard: rings, a copper tag, small bells
  const toks = [-0.62, -0.45, -0.3, 0.3, 0.46, 0.62];
  toks.forEach((x, i) => { const L = 0.22 + 0.12 * ((i * 5) % 3), b = V3(x, yy - L, yz + 0.07);
    A.add(KIT.wire([V3(x, yy, yz + 0.07), b], 0.0018, i % 2 ? '#a8182c' : '#d8c8a0', 0, 3, 3), null);
    if (i % 3 === 0) A.add(KIT.bellGeo(0.026), metalFn(COPPER, COPPER_LO), -0.25, [x, b.y - 0.034, b.z]);
    else if (i % 3 === 1) A.add(new THREE.TorusGeometry(0.02, 0.005, 6, 16), metalFn(i < 3 ? GOLD : SILVER), -0.35, [x, b.y - 0.02, b.z]);
    else { A.add(new THREE.BoxGeometry(0.035, 0.05, 0.004), metalFn(COPPER, COPPER_LO), -0.25, [x, b.y - 0.026, b.z]); }
  });
  // a pulley block on the mast with a line down to the deck
  A.add(ell(0.04, 0.06, 0.03, 10, 8), '#5a4a38', 0, [0.16, 3.55, mz + 0.05]);
  rope(A, [V3(0.17, 3.5, mz + 0.06), V3(0.2, 2.4, mz + 0.1), V3(0.24, dk + 0.25, mz + 0.18), V3(0.32, dk + 0.02, mz + 0.24)], 0.008, [0.6]);

  // ---------------------------------------------------------------- on the deck (the table)
  A.sec('table');
  const r0 = M.rose;
  compass(A, r0[0], dk, r0[2], 1.2, 0.3);
  ring(A, r0[0] + 0.13, dk, r0[2] + 0.06, 0.013, GOLD); ring(A, r0[0] + 0.16, dk, r0[2] - 0.02, 0.011, SILVER, 0.1); ring(A, r0[0] - 0.12, dk, r0[2] + 0.1, 0.012, GOLD, 0.4);
  conch(A, -0.36, dk, 0.42, 1.15, 0.7);
  glassKnife(A, 0.18, dk, 0.62, -0.45, 1.05);
  bottle(A, 0.36, dk, -0.12, 2.3, 1.0);
  for (const [x, z, a] of [[-0.18, 0.72, 1.2], [0.42, 0.28, -0.4], [-0.48, 0.04, 2.6], [0.05, -0.28, 0.4]]) feather(A, x, dk, z, a, 1.0, 0.05);
  P.TOUCH.shells(A, [[0.26, dk, 0.42], [-0.3, dk, -0.18], [0.02, dk, 0.9]]);
  for (let k = 0; k < 26; k++) { const a = A.R() * TAU, d = 0.25 + A.R() * 0.35, x = sin(a) * d * 0.9, z = r0[2] + cos(a) * d; if (abs(x) > 0.6 - 0.4 * max(0, z - 0.4)) continue;
    A.add(new THREE.IcosahedronGeometry(0.012 + 0.01 * A.R(), 0), pick(A, SEAGLASS), 0.45, [x, dk + 0.008, z], [A.R() * 3, A.R() * 3, 0], [1, 0.5, 1]); }
  ropeCoil(A, -0.36, dk, -0.36, 0.13, 4, 0.013);
  candleCluster(A, 0.42, dk, -0.4, 4, [BONE_WAX, SEA_WAX], { spread: 0.11, hmin: 0.07, hmax: 0.32, smoke: 2.2 });
  candleCluster(A, -0.52, dk, 0.2, 3, BONE_WAX, { spread: 0.08, hmin: 0.06, hmax: 0.2 });
  candleCluster(A, 0.08, dk, 1.0, 3, SEA_WAX, { spread: 0.06, hmin: 0.05, hmax: 0.14 });
  // the wreath of sea pinks hung on the stem, facing the way the bow looks
  wreath(A, V3(0, 1.66, 1.88), 0.19, 0, 1);

  // ---------------------------------------------------------------- the chains and the anchor
  A.sec('chains');
  // out of the right hawse hole, down the bow, across the ledge to the great anchor lying at the front right
  const hw = M.hawse, aTop = anchor(A, 1.18, fl, 1.55, -0.9, 1.25, 1.05);
  chain(A, [V3(hw[0] + 0.03, hw[1], hw[2]), V3(hw[0] + 0.12, hw[1] - 0.2, hw[2] + 0.08), V3(hw[0] + 0.24, fl + 0.03, hw[2] + 0.22), V3(0.9, fl + 0.03, 1.4), aTop]);
  // the same on the left, its chain draped over the left bollard and down the ledge
  const hl = [-hw[0] - 0.03, hw[1], hw[2]], bl = M.bollards[0];
  chain(A, [V3(...hl), V3(hl[0] - 0.12, hl[1] - 0.15, hl[2] + 0.04), V3(-1.2, bl[1] + 0.05, bl[2] - 0.05), V3(bl[0], bl[1] + 0.06, bl[2]), V3(bl[0] - 0.14, bl[1] - 0.2, bl[2] + 0.12), V3(bl[0] - 0.22, M.stepY + 0.25, bl[2] + 0.45), V3(bl[0] - 0.3, M.stepY + 0.03, bl[2] + 0.68), V3(bl[0] - 0.05, M.stepY + 0.03, bl[2] + 0.88), V3(bl[0] + 0.35, M.stepY + 0.03, bl[2] + 0.82)]);
  // a chain swagged from the mast collar over the right gunwale, down to the right bollard
  const br = M.bollards[1], e5 = M.deckEdge[5];
  chain(A, [V3(0.2, dk + 0.12, mz + 0.05), V3(0.5, dk + 0.04, e5[1] - 0.25), V3(e5[0] + 0.04, dk + 0.03, e5[1]), V3(e5[0] + 0.2, dk - 0.3, e5[1] + 0.2), V3(br[0] - 0.08, br[1] + 0.04, br[2] - 0.1), V3(br[0] + 0.05, br[1] + 0.05, br[2])], 0.028);
  // rope tied round each bollard
  for (const b of M.bollards) { const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU * 1.1; pts.push(V3(b[0] + cos(a) * 0.13, b[1] - 0.2 + i * 0.002, b[2] + sin(a) * 0.13)); } rope(A, pts, 0.014, [0.95]); }

  // ---------------------------------------------------------------- the ledge: candles, shells, kelp, sea pinks
  A.sec('ledge');
  for (const b of M.bollards) candleCluster(A, b[0], b[1], b[2], 3, BONE_WAX, { spread: 0.07, hmin: 0.05, hmax: 0.18 });
  for (let k = -6; k <= 6; k++) { if (A.R() < 0.25 || abs(k) < 1) continue; const a = k * 10 * DEG + (A.R() - 0.5) * 0.05, r = 2.38; dishCandle(A, sin(a) * r, M.stepY, cos(a) * r, 0.05 + A.R() * 0.08, A.R() < 0.6 ? BONE_WAX : SEA_WAX, COPPER); }
  P.TOUCH.shells(A, [[-0.95, fl, 1.25], [0.55, fl, 1.65], [-1.7, fl, 0.2]]);
  for (const [x, z, a] of [[-1.4, 1.55, 0.6], [1.6, 0.4, -1.1], [-0.4, 1.85, 2.2]]) feather(A, x, fl, z, a, 1.1);
  for (const [x, z] of [[-1.65, -0.45], [1.75, -0.3], [-0.7, 1.75], [1.85, 0.75]]) seaPinks(A, x, fl, z, 6, 1.0);
  kelp(A, [V3(-1.9, M.stepY + 0.01, 0.9), V3(-1.6, fl + 0.01, 1.1), V3(-1.2, fl + 0.01, 1.5), V3(-0.9, fl + 0.01, 1.75)], 0.045);
  kelp(A, [V3(1.3, fl + 0.01, -0.6), V3(1.55, fl + 0.01, -0.2), V3(1.85, fl + 0.01, 0.1), V3(2.3, M.stepY + 0.01, 0.2)], 0.04);
  kelp(A, [V3(0.4, fl + 0.01, 1.4), V3(0.65, fl + 0.01, 1.7), V3(0.6, fl + 0.01, 1.95)], 0.035);
  // the wall's caps: candles in the rain and a few gull feathers
  for (const sx of [-1, 1]) { candleCluster(A, sx * (M.wall.wingX + 0.05), M.wall.wingTop, M.wall.wingZ - 0.25, 3, BONE_WAX, { spread: 0.07, hmin: 0.06, hmax: 0.2 }); seaPinks(A, sx * (M.wall.wingX - 0.25), M.wall.wingTop, M.wall.wingZ - 0.2, 5, 0.9); }
  seaPinks(A, -0.45, M.wall.top, M.wall.z - 0.3, 6, 1.0); seaPinks(A, 0.5, M.wall.top, M.wall.z - 0.35, 5, 0.9);

  // ---------------------------------------------------------------- the cliff top round it: rocks, thrift, driftwood, puddles
  A.sec('ground');
  const rockCol = v => mix('#16191d', '#545a62', 0.45 + 0.5 * n3(v.x * 2.6, v.y * 2.6, v.z * 2.6) + 0.25 * n3(v.x * 9, v.y * 9, v.z * 9));
  for (const [a, r, s, h] of [[150, 3.4, 0.9, 0.45], [-150, 3.3, 1.1, 0.5], [200, 4.3, 1.4, 0.8], [-205, 4.1, 1.2, 0.7], [110, 3.5, 0.55, 0.3], [-105, 3.6, 0.6, 0.32], [178, 5.2, 1.8, 1.2], [-168, 5.4, 1.5, 1.0], [60, 3.6, 0.35, 0.2], [-55, 3.8, 0.4, 0.22]]) {
    const x = sin(a * DEG) * r, z = cos(a * DEG) * r; A.add(KIT.rock(s, h, s * 0.8, a, 2.2, 0.42, 20, 14), rockCol, 0, [x, h * 0.3, z], [0, a * DEG, 0]);
  }
  // sea stacks far out in the mist behind the wall
  // coarse sea grass in tufts, and pebbles
  for (let k = 0; k < 120; k++) { const a = A.R() * TAU, d = 2.75 + A.R() * 3.2, x = sin(a) * d, z = cos(a) * d;
    for (let j = 0; j < 5; j++) { const b = A.R() * TAU, L = 0.12 + A.R() * 0.16; A.soup.tri(V3(x + cos(b) * 0.015, 0, z + sin(b) * 0.015), V3(x - cos(b) * 0.015, 0, z - sin(b) * 0.015), V3(x + cos(b + 0.5) * L * 0.5, L, z + sin(b + 0.5) * L * 0.5), mix('#2e3a2a', '#7a8a5a', A.R())); } }
  for (let k = 0; k < 30; k++) { const a = A.R() * TAU, d = 2.7 + A.R() * 2.5, s2 = 0.04 + A.R() * 0.07; A.add(KIT.rock(s2, s2 * 0.6, s2 * 0.8, k, 2.2, 0.3, 8, 6), v => mix('#4a5058', '#9aa0a6', 0.5 + 0.5 * n3(v.x * 20, v.y * 20, v.z * 20)), 0, [sin(a) * d, s2 * 0.2, cos(a) * d], [0, A.R() * 3, 0]); }
  for (let k = 0; k < 26; k++) { const a = A.R() * TAU, d = 2.8 + A.R() * 2.2, x = sin(a) * d, z = cos(a) * d; seaPinks(A, x, 0, z, 4 + ((A.R() * 5) | 0), 1.1 + A.R() * 0.4); }
  plank(A, 2.9, 0, 1.4, 0.7, 1.0); plank(A, -3.0, 0, 1.0, -0.4, 0.8); plank(A, 2.6, 0, -1.6, 2.1, 1.2, 0.18);
  // a broken oar
  A.add(new THREE.CylinderGeometry(0.02, 0.022, 1.1, 8).rotateZ(PI / 2), '#8a7a60', 0, [-2.7, 0.03, 2.0], [0, 0.5, 0]);
  A.add(new THREE.BoxGeometry(0.34, 0.02, 0.13), '#9a8a6a', 0, [-2.2, 0.02, 1.71], [0, 0.5, 0.05]);
  for (const [x, z, r] of [[1.6, 2.95, 0.5], [-2.0, 2.7, 0.35], [0.6, 3.4, 0.3], [-0.6, 3.1, 0.42]]) A.addThin(new THREE.CircleGeometry(r, 20).rotateX(-PI / 2).scale(1, 1, 0.6), '#1e2a30', 0.0, [x, 0.004, z]);
  for (const [x, z, a] of [[2.3, 2.4, 0.3], [-2.6, 2.2, 2.0], [0.2, 2.9, 1.0]]) feather(A, x, 0, z, a, 1.2, 0.08);
  // spray: flecks of foam caught on the rocks behind
  for (let k = 0; k < 160; k++) { const a = PI + (A.R() - 0.5) * 2.2, d = 3.6 + A.R() * 2.5, y = 0.2 + A.R() * A.R() * 2.4; const x = sin(a) * d, z = cos(a) * d, s = 0.01 + A.R() * 0.02;
    A.soup.tri(V3(x, y, z), V3(x + s, y + s * 0.5, z), V3(x + s * 0.3, y - s, z + s * 0.4), '#dceeee', 0.25); }
}
