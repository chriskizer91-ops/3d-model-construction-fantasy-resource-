// T05 · The Stormwall Beacon (The Stormwall). Wizard's tower, pass 2: a lighthouse you can walk into. Mournful:
// sea-green beacon light, wet shining stone, grey mist and spray, and a storm wizard's magic inside.
// The stone (bake/stormbeacon.js): a hollow ten-sided tower with five floors, an outside stair with a landing and a
// door at every floor, a corbelled gallery, a lantern room, and the keeper's cottage at its foot. Here: doors standing
// ajar, casement windows open inward with glowing glass, oak joists radiating to iron hubs, and the rooms: the brine
// kitchen (hearth, bubbling cauldron, bottles, drying kelp), the library of tides (shelves, floating books and candles,
// a chart desk), the bedchamber (box bed, sea chest, the familiar's perch), the storm-scrying room (a storm orb over a
// rune circle, orbiting rune stones, star maps), the orrery workshop (a turning orrery, lightning jars), the lantern
// room (the great green lens, turning). Outside: rune stones orbiting the lantern, purple foxgloves glowing round the
// door, up the walls and in window boxes, wisps, ship's bells, nets, the broken anchor, kelp on the rocks.
import { KIT, P, V3, THREE, tube, lathe, ell, warp, TAU, DEG, GOLD, BRASS, SILVER, IRON, metalFn, mix, n3, sst, candleCluster, dishCandle, floatCandle, R2, pick } from '../dress/common.js';
const { sin, cos, PI, abs, hypot, sqrt, atan2, max, min, pow, round, floor } = Math;

const COPPER = '#7fc8aa', COPPER_LO = '#2c4a40', ROPE = ['#5a4a34', '#b8a07a'], SEAGLASS = ['#58e8b8', '#7ad8e8', '#a8f0c8', '#3ab890'];
const BONE_WAX = ['#9a9a90', '#eee8da'], SEA_WAX = ['#6a8a82', '#d8efe6'];
const BEAM = '#46ffbe', LAMP = '#ffc47a', FOX = ['#5a1a7a', '#c060ff', '#e8b0ff'], VIOLET = '#b45cff';
const YB = 0.45, HS = 4, FL = [0.45, 4.45, 8.45, 12.45, 16.45, 20.45], YT = 20.45;

export const LOOK = {
  name: 'The Stormwall Beacon', kind: 'Wizard', height: 28, land: 'The Stormwall', mood: 'Mournful', seed: 505,
  pals: [
    { dark: '#1c2126', light: '#a4aeb2', metal: '#86ceb2', moss: '#3a5a4a', glow: '#8affd4' },   // storm-grey stone, verdigris copper
    { dark: '#1e3a32', light: '#86c8ae', metal: '#b8e8d0', moss: '#4a8a70', glow: '#8affd4' },   // sea-green copper
    { dark: '#14181e', light: '#5a6472', metal: '#86ceb2', moss: '#4a6a50', glow: '#8affd4' },   // dark wet slate
    { dark: '#24160c', light: '#a87a4c', metal: '#d0a868', moss: '#4a3a24', glow: '#ffc47a' },   // oak boards, brass nails
    { dark: '#3a3a3a', light: '#e4ded0', metal: '#7ad0b0', moss: '#7a8a72', glow: '#8affd4' },   // lime-washed stone inside
  ],
  glowGain: 0.85, self: 0.2, wet: 0.7,
  candle: { color: '#ffd2a8', n: 4, dist: 5, k: 0.38 },
  lights: [
    { p: [0, YT + 0.95 + 1.25, 0], c: BEAM, i: 7.0, d: 34, flick: 0.03 },     // the great green lens
    { p: [1.0, YB + 1.3, -0.2], c: '#ff9a50', i: 2.2, d: 7, flick: 0.12 },     // the kitchen hearth and cauldron
    { p: [0.0, FL[1] + 2.6, 0.2], c: '#ffc890', i: 1.9, d: 7, flick: 0.05 },    // the library's floating candles
    { p: [0.3, FL[2] + 2.2, 0.0], c: '#ffb878', i: 1.3, d: 6, flick: 0.08 },    // the bedchamber's lamp
    { p: [0.0, FL[3] + 1.9, 0.0], c: '#7ad8ff', i: 2.2, d: 7, flick: 0.18 },    // the storm orb
    { p: [0.0, FL[4] + 2.4, 0.0], c: '#b890ff', i: 1.7, d: 7, flick: 0.06 },    // the orrery's lamp and the foxglove glow
  ],
  sky: { hemi: '#4e6a78', hemiI: 0.95, ground: '#141a1e', moon: '#a8c0d4', moonI: 1.35, fog: '#2a3a42', fogD: 0.0062, top: '#05090c', horizon: '#2e424c', grass: '#232c28', grass2: '#36403c', dayGrass: '#66765a', dayGrass2: '#86866a' },
  view: { target: [0, 12.6, 0], close: [22, 6, 42], far: [30, 11, 62], fov: 45 },
};
// ------------------------------------------------------------------ helpers (this tower's own)
const ironCol = v => mix(mix('#141218', '#3a3440', 0.5 + 0.5 * n3(v.x * 30, v.y * 30, v.z * 30)), '#6a3a1e', 0.35 * sst(0.25, 0.7, n3(v.x * 9 + 5, v.y * 9, v.z * 9)));
const copperCol = metalFn(COPPER, COPPER_LO, 70);
function rope(A, pts, r = 0.012, knots = [], seg = 40) {
  const cv = new THREE.CatmullRomCurve3(pts);
  A.add(tube(pts, r, seg, 5), v => mix(ROPE[0], ROPE[1], 0.5 + 0.45 * sin(v.x * 300 + v.y * 300 + v.z * 300)), 0);
  for (const u of knots) { const p = cv.getPointAt(u); A.add(ell(r * 2.4, r * 2.6, r * 2.4, 8, 6), mix(ROPE[0], ROPE[1], 0.6), 0, [p.x, p.y, p.z], [A.R(), A.R(), 0]); }
  return cv;
}
function ropeCoil(A, x, y, z, R = 0.16, turns = 5, r = 0.016) {
  const pts = []; for (let i = 0; i <= turns * 14; i++) { const u = i / (turns * 14), a = u * turns * TAU, rr = R * (0.55 + 0.45 * u); pts.push(V3(x + cos(a) * rr, y + r + 0.006 * sin(a * 3) + (u > 0.95 ? (u - 0.95) * 0.6 : 0), z + sin(a) * rr)); }
  pts.push(V3(x + R * 1.5, y + r, z + R * 0.6), V3(x + R * 2.4, y + r, z + R * 0.3));
  rope(A, pts, r, [0.98], turns * 22);
}
// a hanging sea-glass lantern: copper cap and base, six copper bars, glass glowing from within
function seaLantern(A, x, y, z, s = 1, glass = '#4affb8', o = {}) {
  const S = l => l.map(([a, b]) => [a * s, b * s]);
  A.add(lathe(S([[0.001, 0], [0.07, 0], [0.085, 0.02], [0.07, 0.035], [0.001, 0.035]]), 6), copperCol, -0.2, [x, y, z]);
  A.add(lathe(S([[0.06, 0.03], [0.075, 0.08], [0.078, 0.2], [0.066, 0.27], [0.001, 0.29]]), 6), glass, o.glow ?? 1.25, [x, y, z]);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; A.add(new THREE.BoxGeometry(0.012 * s, 0.26 * s, 0.012 * s), copperCol, -0.2, [x + cos(a) * 0.079 * s, y + 0.16 * s, z + sin(a) * 0.079 * s], [0, -a, 0]); }
  A.add(lathe(S([[0.095, 0], [0.085, 0.025], [0.04, 0.08], [0.02, 0.1], [0.028, 0.11], [0.001, 0.13]]), 6), copperCol, -0.25, [x, y + 0.27 * s, z]);
  A.add(new THREE.TorusGeometry(0.022 * s, 0.006 * s, 5, 12), copperCol, -0.2, [x, y + 0.42 * s, z]);
  return [x, y + 0.42 * s, z];
}
// a ship's bell: bronze-green, with a clapper and a short bell rope; hung from (x, y, z)
function shipBell(A, x, y, z, s = 0.2, ph = 0) {
  KIT.movingPart(A, [x, y, z], { axis: 'x', swing: 0.12, speed: 1.3 + ph * 0.2, ph }, () => {
    A.add(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6), ironCol, 0, [x, y - 0.05, z]);
    A.add(KIT.bellGeo(s), v => [mix('#5a3a1a', '#c89a4a', 0.4 + 0.3 * sin(v.y * 50) + 0.3 * n3(v.x * 12, v.y * 12, v.z * 12)), -0.15], 0, [x, y - 0.1 - s * 1.1, z]);
    A.add(new THREE.TorusGeometry(s * 0.56, 0.008, 4, 28), mix(COPPER, '#ffffff', 0.1), -0.3, [x, y - 0.1 - s * 0.95, z], [PI / 2, 0, 0]);
    A.add(new THREE.SphereGeometry(s * 0.16, 8, 6), ironCol, 0, [x, y - 0.1 - s * 1.12, z]);
    rope(A, [V3(x, y - 0.1 - s * 1.1, z), V3(x + 0.02, y - 0.1 - s * 1.6, z + 0.02), V3(x, y - 0.1 - s * 2.4, z + 0.03)], 0.008, [0.95], 12);
  });
}
// an iron anchor: ring, stock, shank, curved arms with flukes. broken: one arm snapped off (it lies beside)
function anchor(A, x, y, z, yaw = 0, lean = 0.3, s = 1, broken = false) {
  const grp = [];
  grp.push(new THREE.CylinderGeometry(0.035 * s, 0.045 * s, 1.0 * s, 10).translate(0, 0.55 * s, 0));
  grp.push(new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 0.62 * s, 8).rotateZ(PI / 2).translate(0, 0.94 * s, 0));
  for (const sx of [-1, 1]) grp.push(new THREE.SphereGeometry(0.045 * s, 8, 6).translate(sx * 0.31 * s, 0.94 * s, 0));
  grp.push(new THREE.TorusGeometry(0.08 * s, 0.022 * s, 8, 20).translate(0, 1.11 * s, 0));
  grp.push(new THREE.TorusGeometry(0.42 * s, 0.04 * s, 8, 28, PI * (broken ? 0.44 : 0.78)).rotateZ(PI + PI * 0.11 + (broken ? PI * 0.34 : 0)).translate(0, 0.45 * s, 0));
  for (const sx of broken ? [1] : [-1, 1]) { const a = -PI / 2 + sx * PI * 0.39, px = cos(a) * 0.42 * s, py = 0.45 * s + sin(a) * 0.42 * s; grp.push(new THREE.ConeGeometry(0.1 * s, 0.22 * s, 3).scale(1, 1, 0.35).rotateZ(sx * 0.6).translate(px, py + 0.06 * s, 0)); }
  grp.push(new THREE.SphereGeometry(0.06 * s, 10, 8).translate(0, 0.05 * s, 0));
  if (broken) grp.push(new THREE.ConeGeometry(0.05 * s, 0.1 * s, 5).translate(-0.04 * s, 0.03 * s, 0).rotateZ(0.8)); // the jagged stump
  for (const g of grp) { g.rotateX(-lean); g.rotateY(yaw); A.add(g, ironCol, 0, [x, y, z]); }
}
// a strand of kelp lying over the rocks: a dark olive ribbon
function kelp(A, pts, w = 0.06) {
  const cv = new THREE.CatmullRomCurve3(pts), n = 22;
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, p0 = cv.getPointAt(u0), p1 = cv.getPointAt(u1), t = cv.getTangentAt(u0), sx = V3(-t.z, 0, t.x).normalize().multiplyScalar(w * (0.6 + 0.4 * sin(u0 * 9))), sy = V3(-t.z, 0, t.x).normalize().multiplyScalar(w * (0.6 + 0.4 * sin(u1 * 9)));
    A.soup.quad(p0.clone().add(sx).add(V3(0, 0.006, 0)), p1.clone().add(sy).add(V3(0, 0.006, 0)), p1.clone().sub(sy).add(V3(0, 0.006, 0)), p0.clone().sub(sx).add(V3(0, 0.006, 0)), mix('#1e2612', '#5a5a22', 0.4 + 0.4 * sin(u0 * 12)), 0.02);
  }
}
// bladderwrack: a clump of short forked dark fronds with little bladders, on a rock at (x, y, z)
function wrack(A, x, y, z, n = 10, s = 1) {
  for (let k = 0; k < n; k++) {
    const a = A.R() * TAU, L = (0.12 + A.R() * 0.16) * s, p0 = V3(x, y, z), p1 = V3(x + cos(a) * L * 0.6, y + 0.02 + L * 0.25 * A.R(), z + sin(a) * L * 0.6), p2 = V3(x + cos(a + 0.3) * L, y + 0.01, z + sin(a + 0.3) * L);
    const c = mix('#2a2a12', '#6a6228', A.R()); const w = 0.02 * s;
    A.soup.quad(p0.clone().add(V3(-sin(a) * w, 0, cos(a) * w)), p1.clone().add(V3(-sin(a) * w, 0, cos(a) * w)), p1.clone().add(V3(sin(a) * w, 0, -cos(a) * w)), p0.clone().add(V3(sin(a) * w, 0, -cos(a) * w)), c, 0.02);
    A.soup.tri(p1.clone().add(V3(-sin(a) * w, 0, cos(a) * w)), p2, p1.clone().add(V3(sin(a) * w, 0, -cos(a) * w)), c, 0.02);
    if (k % 3 === 0) A.add(new THREE.SphereGeometry(0.012 * s, 5, 4), '#4a4a1a', 0, [p1.x, p1.y + 0.008, p1.z]);
  }
}
// a sea pink (thrift) cushion
function seaPinks(A, x, y, z, n = 6, s = 1) {
  const cols = ['#f08ab8', '#e86aa0', '#f8c0d8', '#d8508c'];
  for (let k = 0; k < 8; k++) { const a = A.R() * TAU, L = (0.06 + A.R() * 0.06) * s; A.soup.tri(V3(x + cos(a) * 0.012, y, z + sin(a) * 0.012), V3(x - cos(a) * 0.012, y, z - sin(a) * 0.012), V3(x + cos(a + 0.4) * L * 0.6, y + L, z + sin(a + 0.4) * L * 0.6), mix('#3a5a34', '#7a9a50', A.R())); }
  for (let k = 0; k < n; k++) {
    const a = A.R() * TAU, d = A.R() * 0.07 * s, h = (0.1 + A.R() * 0.12) * s, tx = x + cos(a) * d, tz = z + sin(a) * d;
    A.add(KIT.wire([V3(x + cos(a) * d * 0.3, y, z + sin(a) * d * 0.3), V3(tx, y + h, tz)], 0.002 * s, '#4a6a3a', 0, 3, 3), null);
    const c = pick(A, cols); for (let j = 0; j < 5; j++) { const b = A.R() * TAU, e = A.R() * PI; A.add(new THREE.OctahedronGeometry(0.009 * s, 0), mix(c, '#ffffff', A.R() * 0.3), 0.1, [tx + sin(e) * cos(b) * 0.014 * s, y + h + cos(e) * 0.012 * s, tz + sin(e) * sin(b) * 0.014 * s]); }
  }
}
// a gull feather lying on a surface
function feather(A, x, y, z, yaw = 0, s = 1) {
  const g = new THREE.PlaneGeometry(0.045 * s, 0.24 * s, 1, 5); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const yy = p.getY(i) / (0.12 * s); p.setX(i, p.getX(i) * (1 - sst(-0.6, 1, yy) * 0.75) + 0.01 * s * yy * yy); p.setZ(i, 0.012 * s * (1 - yy * yy)); }
  g.rotateX(-PI / 2); g.rotateY(yaw); g.computeVertexNormals();
  A.addThin(g, v => [mix('#4a4e54', '#f2f2ee', sst(-0.06, 0.04, (v.x - x) * sin(yaw) + (v.z - z) * cos(yaw) + 0.03)), 0.02], 0, [x, y + 0.006, z]);
}
// a plank or a log of driftwood lying on the ground
function plank(A, x, y, z, yaw, L = 0.9, w = 0.14) {
  const g = new THREE.BoxGeometry(L, 0.04, w, 10, 1, 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const xx = p.getX(i); if (xx > L / 2 - 0.01) p.setX(i, xx - 0.12 * abs(sin(p.getZ(i) * 60))); }
  g.computeVertexNormals(); g.rotateZ(0.04); g.rotateY(yaw); A.add(g, v => mix('#5a5248', '#b0a890', 0.5 + 0.4 * sin(v.x * 80 * cos(yaw) - v.z * 80 * sin(yaw) + n3(v.x * 9, 0, v.z * 9) * 3)), 0, [x, y + 0.02, z]);
}
function driftLog(A, x, y, z, yaw, L = 1.6, r = 0.11) {
  const pts = []; for (let i = 0; i <= 6; i++) { const u = i / 6 - 0.5; pts.push(V3(x + cos(yaw) * u * L, y + r + 0.03 * sin(i * 1.7), z - sin(yaw) * u * L + 0.04 * sin(i * 2.3))); }
  A.add(tube(pts, r, 14, 7), v => mix('#6a6050', '#c8bea8', 0.45 + 0.4 * sin((v.x * cos(yaw) - v.z * sin(yaw)) * 40 + n3(v.x * 6, v.y * 6, v.z * 6) * 4)), 0);
  // a stub branch
  const c = pts[2]; A.add(tube([c, V3(c.x + 0.1, c.y + 0.25, c.z + 0.08), V3(c.x + 0.12, c.y + 0.38, c.z + 0.18)], r * 0.35, 6, 5), '#a89e88', 0);
}
// a fishing net hung between points: a lattice of thin cord, sagging, with glass floats
function net(A, a, b, drop, nx = 10, ny = 8, floats = []) {
  const P_ = (u, v) => { const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, y = a.y + (b.y - a.y) * u - v * drop - 0.18 * sin(u * PI) * (0.4 + v); return V3(x + 0.04 * sin(v * 6 + u * 9) * (b.z - a.z), y, z - 0.04 * sin(v * 6 + u * 9) * (b.x - a.x) + 0.05 * v); };
  for (let i = 0; i <= nx; i++) { const pts = []; for (let j = 0; j <= 6; j++) pts.push(P_(i / nx, j / 6 * (0.75 + 0.25 * sin(i * 1.3)))); A.add(KIT.wire(pts, 0.004, '#4a4030', 0, 8, 3), null); }
  for (let j = 0; j <= ny; j++) { const v = j / ny * 0.75, pts = []; for (let i = 0; i <= 8; i++) pts.push(P_(i / 8, v)); A.add(KIT.wire(pts, 0.004, '#4a4030', 0, 12, 3), null); }
  for (const [u, v, c] of floats) { const p = P_(u, v); A.add(new THREE.SphereGeometry(0.085, 12, 9), c, 0.55, [p.x, p.y - 0.06, p.z]); A.add(new THREE.TorusGeometry(0.06, 0.008, 4, 14), '#6a5a40', 0, [p.x, p.y - 0.03, p.z], [PI / 2, 0, 0]); }
}

// ------------------------------------------------------------------ this pass's helpers: rooms and magic
const oak = (seed = 0) => v => mix('#2a1a0e', '#8a5e36', 0.45 + 0.3 * sin(v.x * 40 + v.z * 40 + n3(v.x * 3, v.y * 9, v.z * 3 + seed) * 4) + 0.2 * n3(v.x * 8, v.y * 2, v.z * 8));
const darkOak = v => mix('#1a100a', '#5a3a22', 0.45 + 0.3 * sin(v.y * 60 + n3(v.x * 4, v.y * 4, v.z * 4) * 3));
const brassCol = metalFn(BRASS, '#4a3010', 80);
// a face's frame inside a room: n = outward normal of face k, u = along it
const fdir = k => { const a = k * 36 * DEG; return { nx: sin(a), nz: cos(a), ux: cos(a), uz: -sin(a), a }; };
// a point at distance r from the axis toward face k, shifted u along the face
const fp = (k, r, u = 0) => { const d = fdir(k); return [d.nx * r + d.ux * u, d.nz * r + d.uz * u]; };
// yaw that turns an object's +z toward the room's middle from face k
const faceYaw = k => k * 36 * DEG + PI;
// add a box at a room-local spot: centre (r from axis toward face k, u along it), y, size, yaw = facing the middle
function boxAt(A, k, r, u, y, w, h, d, col, glow = 0, yawOff = 0) { const [x, z] = fp(k, r, u); A.add(new THREE.BoxGeometry(w, h, d), col, glow, [x, y + h / 2, z], [0, faceYaw(k) + yawOff, 0]); return [x, z]; }
// rotate a local offset (lx along the face, lz toward the middle) of an object standing at face k into world x, z
const loc = (k, r, lx, lz) => { const d = fdir(k); return [d.nx * (r - lz) + d.ux * lx, d.nz * (r - lz) + d.uz * lx]; };

// a foxglove: a leaf rosette and a tall spike of hanging purple bells that glow violet (taller ones bloom higher)
function foxglove(A, x, y, z, h = 0.7, s = 1, lean = [0, 0]) {
  const top = V3(x + lean[0] * h, y + h, z + lean[1] * h), base = V3(x, y, z);
  A.add(tube([base, V3(x + lean[0] * h * 0.3, y + h * 0.5, z + lean[1] * h * 0.3), top], 0.006 * s, 6, 4), '#3e6a36', 0);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + A.R(), L = (0.13 + A.R() * 0.07) * s, w = 0.045 * s, tip = V3(x + cos(a) * L, y + 0.03, z + sin(a) * L), mid = V3(x + cos(a) * L * 0.5, y + 0.05, z + sin(a) * L * 0.5), sx = -sin(a) * w, sz = cos(a) * w;
    A.soup.quad(base, V3(mid.x + sx, mid.y, mid.z + sz), tip, V3(mid.x - sx, mid.y, mid.z - sz), mix('#2e5a2c', '#5e8a4a', A.R()), 0.02); }
  const nb = 9 + floor(h * 10);
  for (let i = 0; i < nb; i++) {
    const u = 0.42 + 0.56 * i / nb, a = i * 2.39 + A.R() * 0.4, p = V3(base.x + (top.x - base.x) * u, base.y + (top.y - base.y) * u, base.z + (top.z - base.z) * u), bs = (0.024 - 0.012 * u) * s * (1.6 - u);
    const c = mix(FOX[0], FOX[1], 0.3 + 0.6 * A.R() * (1 - u * 0.5));
    A.add(new THREE.CylinderGeometry(bs * 0.55, bs, bs * 2.4, 6, 1, true).translate(0, -bs * 1.2, 0).rotateX(0.9).rotateY(a), v => [mix(c, FOX[2], 0.25 * sst(-0.01, 0.0, -(v.y - p.y))), 0.75], 0, [p.x + cos(a) * bs * 0.6, p.y, p.z + sin(a) * bs * 0.6]);
  }
  A.add(new THREE.SphereGeometry(0.01 * s, 5, 4), mix(FOX[1], '#ffffff', 0.3), 0.9, [top.x, top.y, top.z]);
}
// a clump of foxgloves
function foxClump(A, x, y, z, n = 3, h = 0.7, s = 1, R = 0.12) { for (let i = 0; i < n; i++) { const a = A.R() * TAU, d = A.R() * R; foxglove(A, x + cos(a) * d, y, z + sin(a) * d, h * (0.7 + 0.5 * A.R()), s, [(A.R() - 0.5) * 0.15, (A.R() - 0.5) * 0.15]); } }
// a pot of foxgloves
function foxPot(A, x, y, z, s = 1, n = 3) {
  A.add(lathe([[0.001, 0], [0.11 * s, 0], [0.14 * s, 0.2 * s], [0.16 * s, 0.22 * s], [0.15 * s, 0.24 * s], [0.001, 0.22 * s]], 12), v => mix('#6a3420', '#b86a48', 0.5 + 0.3 * n3(v.x * 20, v.y * 20, v.z * 20)), 0, [x, y, z]);
  foxClump(A, x, y + 0.22 * s, z, n, 0.55 * s, s, 0.06 * s);
}
// a window box of foxgloves under a window (outside), from the window record w
function windowBox(A, w) {
  const d = fdir(w.k), r = w.ao * 1.0 + 0.16, cy = w.y0 - 0.12, len = (w.w * 2 + 0.3) * w.m;
  A.add(new THREE.BoxGeometry(len, 0.2, 0.26), darkOak, 0, [d.nx * r, cy, d.nz * r], [0, d.a, 0]);
  for (const sx of [-1, 1]) A.add(tube([V3(d.nx * (r - 0.13) + d.ux * sx * len * 0.4, cy - 0.25, d.nz * (r - 0.13) + d.uz * sx * len * 0.4), V3(d.nx * (r + 0.1) + d.ux * sx * len * 0.4, cy - 0.1, d.nz * (r + 0.1) + d.uz * sx * len * 0.4)], 0.012, 4, 4), '#1e1c20', 0);
  for (let i = 0; i < 4; i++) { const u = (-0.4 + 0.8 * i / 3) * len; foxglove(A, d.nx * r + d.ux * u, cy + 0.1, d.nz * r + d.uz * u, 0.45 + 0.2 * A.R(), 0.8, [d.nx * 0.08, d.nz * 0.08]); }
}
// a floating rune stone: a rough grey stone with glowing carved runes on its faces
function runeStone(A, x, y, z, s = 0.2, col = '#8affd4', seed = 1) {
  A.add(KIT.rock(s, s * 1.25, s * 0.8, seed, 2.4, 0.12, 10, 8), v => [mix('#2a3036', '#7a8690', 0.5 + 0.4 * n3(v.x * 9, v.y * 9, v.z * 9)), 0.12], 0.12, [x, y, z], [0, seed, 0]);
  for (let i = 0; i < 3; i++) { const a = seed + i * 2.1, nx = sin(a), nz = cos(a), rr = s * 1.02;
    for (const [ax, ay, bx, by] of [[0, -0.5, 0, 0.5], [0, 0.1, 0.35, 0.4], [0, -0.1, -0.3, -0.35], [-0.2, 0.5, 0.2, 0.5]].slice(0, 2 + (i % 3))) {
      const p0 = V3(x + nx * rr + cos(a) * ax * s * 0.5, y + ay * s * 0.7, z + nz * rr - sin(a) * ax * s * 0.5), p1 = V3(x + nx * rr + cos(a) * bx * s * 0.5, y + by * s * 0.7, z + nz * rr - sin(a) * bx * s * 0.5);
      A.add(tube([p0, p1], 0.018 * s / 0.2, 1, 4), col, 2.4);
    } }
}
// a ring of rune stones orbiting a centre (one moving part), bobbing at different heights
function runeOrbit(A, cx, cy, cz, R, n, s, speed, col = '#8affd4', seed = 3) {
  KIT.movingPart(A, [cx, cy, cz], { axis: 'y', speed }, () => { for (let i = 0; i < n; i++) { const a = i / n * TAU, yy = cy + 0.25 * sin(i * 2.3 + seed); runeStone(A, cx + sin(a) * R, yy, cz + cos(a) * R, s * (0.8 + 0.4 * ((i * 7) % 3) / 2), col, seed + i * 1.7); } });
}
// drifting wisps: small glowing motes in a loose cloud that slowly turns
function wisps(A, cx, cy, cz, n = 12, R = 1, H = 1, col = '#a8ffe8', speed = 0.15) {
  KIT.movingPart(A, [cx, cy, cz], { axis: 'y', speed }, () => { for (let i = 0; i < n; i++) { const a = A.R() * TAU, d = R * sqrt(A.R()), yy = cy + (A.R() - 0.5) * H, s = 0.012 + A.R() * 0.018;
    A.add(new THREE.OctahedronGeometry(s, 0), mix(col, '#ffffff', 0.4), 2.2, [cx + cos(a) * d, yy, cz + sin(a) * d]); A.add(new THREE.OctahedronGeometry(s * 1.7, 0), col, 0.35, [cx + cos(a) * d, yy, cz + sin(a) * d]); } });
}
// a cluster of glowing crystals
function crystals(A, x, y, z, n = 5, s = 1, col = '#7affd8') {
  for (let i = 0; i < n; i++) { const a = i / n * TAU + A.R(), h = (0.08 + A.R() * 0.14) * s, r = 0.018 * s * (0.8 + A.R() * 0.5), tilt = 0.15 + A.R() * 0.35;
    const g = new THREE.CylinderGeometry(0.001, r, h * 0.3, 6).translate(0, h * 0.65, 0); const b = new THREE.CylinderGeometry(r, r * 1.1, h, 6).translate(0, h * 0.0, 0);
    for (const gg of [g, b]) { gg.rotateZ(tilt); gg.rotateY(a); A.add(gg, v => [mix(col, '#ffffff', 0.35 * sst(0, h, v.y - y)), 1.1], 0, [x, y + h * 0.5 * cos(tilt), z]); } }
}
// a book (closed): cover and page block. yaw about y, tilt about the spine (lean on a shelf)
function book(A, x, y, z, w, h, d, col, yaw = 0, lean = 0, glow = 0) {
  const g = new THREE.BoxGeometry(d, h, w).translate(0, h / 2, 0).rotateZ(lean).rotateY(yaw), p = new THREE.BoxGeometry(d * 0.92, h * 0.94, w * 0.9).translate(0.004, h / 2, 0).rotateZ(lean).rotateY(yaw);
  A.add(g, v => mix(col, '#000000', 0.25 + 0.2 * n3(v.x * 40, v.y * 40, v.z * 40)), glow, [x, y, z]); A.add(p, '#d8ccae', 0, [x, y + 0.001, z]);
}
// an open book lying or floating: two page blocks in a shallow V, a cover under; runes glow on its pages
function openBook(A, x, y, z, yaw = 0, s = 1, glowPages = 0.3) {
  const w = 0.16 * s, d = 0.22 * s;
  for (const sx of [-1, 1]) { const g = new THREE.BoxGeometry(w, 0.02 * s, d).translate(sx * w / 2, 0, 0).rotateZ(-sx * 0.12).rotateY(yaw); A.add(g, '#e6dcc0', glowPages * 0.4, [x, y + 0.012 * s, z]); }
  A.add(new THREE.BoxGeometry(w * 2.12, 0.012 * s, d * 1.06).rotateY(yaw), '#4a1e1e', 0, [x, y, z]);
  for (let i = 0; i < 4; i++) { const sx = i < 2 ? -1 : 1, lz = (i % 2 - 0.5) * d * 0.4, lx = sx * w * 0.5; A.add(new THREE.BoxGeometry(w * 0.6, 0.004, 0.012 * s).rotateY(yaw), '#3affc0', 1.4 * glowPages / 0.3, [x + cos(yaw) * lx + sin(yaw) * lz, y + 0.03 * s, z - sin(yaw) * lx + cos(yaw) * lz]); }
}
// a bookcase against face k of a room (r = its middle's distance from the axis): oak frame, shelves, books
function bookcase(A, k, r, u, y, W = 1.1, H = 2.1, D = 0.32, seed = 1) {
  const yaw = faceYaw(k), at = (lx, ly, lz) => { const [x, z] = loc(k, r, u + lx, lz); return [x, y + ly, z]; };
  const col = oak(seed);
  for (const sx of [-1, 1]) A.add(new THREE.BoxGeometry(0.05, H, D), col, 0, at(sx * (W / 2 - 0.025), H / 2, 0), [0, yaw, 0]);
  const nsh = 5; for (let i = 0; i <= nsh; i++) A.add(new THREE.BoxGeometry(W, 0.035, D), col, 0, at(0, 0.06 + i * (H - 0.1) / nsh, 0), [0, yaw, 0]);
  A.add(new THREE.BoxGeometry(W + 0.1, 0.07, D + 0.06), col, 0, at(0, H + 0.03, 0.02), [0, yaw, 0]);
  const cols = ['#5a1e22', '#1e3a4a', '#2a4a2a', '#6a4a1e', '#3a2a4a', '#1a1a1a', '#7a6a4a', '#2e5a5a'];
  for (let i = 0; i < nsh; i++) {
    let lx = -W / 2 + 0.06; const sy = 0.06 + i * (H - 0.1) / nsh + 0.0175;
    while (lx < W / 2 - 0.1) {
      const bw = 0.025 + A.R() * 0.035, bh = (H / nsh - 0.08) * (0.65 + 0.3 * A.R()), bd = D * (0.7 + 0.25 * A.R()); if (A.R() < 0.08) { lx += 0.07; continue; }
      const lean = lx > W / 2 - 0.2 && A.R() < 0.5 ? 0.25 : 0, [bx, byy, bz] = at(lx + bw / 2, sy, -D / 2 + bd / 2 + 0.01);
      book(A, bx, byy, bz, bw, bh, bd, pick(A, cols), yaw + PI / 2, lean, A.R() < 0.06 ? 0.4 : 0); lx += bw + 0.004;
    }
  }
}
// a glowing bottle (lathe), corked
function bottle(A, x, y, z, h = 0.2, col = '#3affb0', glow = 0.9, r = 0.04) {
  A.add(lathe([[0.001, 0], [r, 0], [r * 1.05, h * 0.55], [r * 0.4, h * 0.75], [r * 0.32, h * 0.95], [0.001, h * 0.95]], 8), col, glow, [x, y, z]);
  A.add(new THREE.CylinderGeometry(r * 0.3, r * 0.26, h * 0.12, 6), '#8a6a44', 0, [x, y + h, z]);
}
// a shelf of bottles against face k
function bottleShelf(A, k, r, u, y, W = 1.0, rows = 3, seed = 2) {
  const yaw = faceYaw(k), at = (lx, ly, lz) => { const [x, z] = loc(k, r, u + lx, lz); return [x, y + ly, z]; };
  const cols = ['#3affb0', '#7ad8ff', '#b45cff', '#ffb84a', '#4affe0', '#e870ff'];
  for (let i = 0; i < rows; i++) {
    A.add(new THREE.BoxGeometry(W, 0.03, 0.22), oak(seed + i), 0, at(0, i * 0.42, 0), [0, yaw, 0]);
    for (const sx of [-1, 1]) A.add(new THREE.BoxGeometry(0.03, 0.12, 0.16), darkOak, 0, at(sx * W * 0.4, i * 0.42 - 0.08, -0.02), [0, yaw, 0]);
    for (let b = 0; b < 6; b++) { const lx = -W / 2 + 0.1 + b * (W - 0.2) / 5 + (A.R() - 0.5) * 0.04, [bx, byy, bz] = at(lx, i * 0.42 + 0.015, 0); bottle(A, bx, byy, bz, 0.12 + A.R() * 0.14, pick(A, cols), A.R() < 0.7 ? 0.8 : 0.1, 0.025 + A.R() * 0.025); }
  }
}
// a bundle of drying herbs (or kelp) hanging from (x, y, z) on a string
function herbBundle(A, x, y, z, L = 0.35, col = '#5a7a3a', glow = 0) {
  A.add(new THREE.CylinderGeometry(0.003, 0.003, 0.15, 3), '#8a7a5a', 0, [x, y - 0.075, z]);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + A.R(), sp = 0.03 + A.R() * 0.05, p0 = V3(x, y - 0.15, z), p1 = V3(x + cos(a) * sp, y - 0.15 - L * (0.7 + 0.3 * A.R()), z + sin(a) * sp), w = 0.012;
    A.soup.quad(V3(p0.x - w, p0.y, p0.z), V3(p0.x + w, p0.y, p0.z), V3(p1.x + w * 2.5, p1.y, p1.z), V3(p1.x - w * 2.5, p1.y, p1.z), mix(col, '#c8c070', 0.3 * A.R()), glow); }
  A.add(new THREE.TorusGeometry(0.018, 0.006, 4, 8), '#b8a07a', 0, [x, y - 0.16, z], [PI / 2, 0, 0]);
}
// a stool / chair / table made of oak
function table(A, x, y, z, w, d, h, yaw = 0, col = oak(3)) {
  A.add(new THREE.BoxGeometry(w, 0.06, d).rotateY(yaw), col, 0, [x, y + h - 0.03, z]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lx = sx * (w / 2 - 0.07), lz = sz * (d / 2 - 0.07); A.add(new THREE.BoxGeometry(0.07, h - 0.06, 0.07), col, 0, [x + cos(yaw) * lx + sin(yaw) * lz, y + (h - 0.06) / 2, z - sin(yaw) * lx + cos(yaw) * lz]); }
  A.add(new THREE.BoxGeometry(w - 0.14, 0.05, 0.04).rotateY(yaw), col, 0, [x, y + 0.18, z]);
}
function stool(A, x, y, z, h = 0.45) { A.add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 12), oak(5), 0, [x, y + h, z]); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; A.add(new THREE.CylinderGeometry(0.02, 0.025, h, 5), darkOak, 0, [x + cos(a) * 0.11, y + h / 2, z + sin(a) * 0.11], [sin(a) * 0.12, 0, -cos(a) * 0.12]); } }
function chair(A, x, y, z, yaw) {
  const col = oak(7), P_ = (lx, ly, lz) => [x + cos(yaw) * lx + sin(yaw) * lz, y + ly, z - sin(yaw) * lx + cos(yaw) * lz];
  A.add(new THREE.BoxGeometry(0.44, 0.05, 0.42).rotateY(yaw), col, 0, P_(0, 0.46, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.add(new THREE.BoxGeometry(0.045, 0.46, 0.045), col, 0, P_(sx * 0.19, 0.23, sz * 0.18));
  for (const sx of [-1, 1]) A.add(new THREE.BoxGeometry(0.045, 0.6, 0.045), col, 0, P_(sx * 0.19, 0.76, -0.19));
  A.add(new THREE.BoxGeometry(0.42, 0.14, 0.03).rotateY(yaw), col, 0, P_(0, 0.95, -0.19)); A.add(new THREE.BoxGeometry(0.42, 0.06, 0.03).rotateY(yaw), col, 0, P_(0, 0.7, -0.19));
}
// a rug: a flat ten-sided cloth with a border, lying on the floor
function rug(A, x, y, z, R, c0, c1, yaw = 0) {
  const g = new THREE.CircleGeometry(R, 10).rotateX(-PI / 2).rotateY(yaw + PI / 10);
  A.add(g, v => { const r = hypot(v.x - x, v.z - z) / R; return mix(c0, c1, r > 0.82 && r < 0.92 ? 0.9 : 0.15 + 0.2 * sin(r * 30) * sst(0.3, 0.6, r)); }, 0, [x, y + 0.006, z]);
}
// a ship's bell, rope, anchor etc. come from pass 1 below
// an arched leaf shape (door or casement), hinge at x = 0, width W, straight to sp then arched to tp
function archLeaf(W, sp, tp, n = 8) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(W, 0); s.lineTo(W, sp); for (let i = 1; i <= n; i++) { const a = i / n * PI; s.lineTo(W / 2 + W / 2 * cos(a), sp + (tp - sp) * sin(a)); } s.lineTo(0, sp); s.closePath(); return s; }
// put a flat thing (built in x-y, x from the hinge) standing at a hinge on face k: (u, n) in the face's frame, opened by ang toward the room
function hingeYaw(k, ang, side = 1) { const d = fdir(k), dx = side * d.ux * cos(ang) - d.nx * sin(ang), dz = side * d.uz * cos(ang) - d.nz * sin(ang); return atan2(-dz, dx); }

export function dress(A, M) {
  const ST = M.stair, G = M.gal, LN = M.lan, C = M.cot, inAp = M.inAp;
  const kAt = y => { const v = max(0, y - YB), j = min(4, floor(v / HS)), u = (v - j * HS) / HS; return y >= YT ? pow(M.Q, 5) : pow(M.Q, j) * (1 + (M.Q - 1) * u); };
  const apIn = y => (M.R0 * M.C18 - M.TH) * kAt(y), apOut = y => M.R0 * M.C18 * kAt(y);

  // ---------------------------------------------------------------- the lantern room: copper frame, glazing bars, and the great green lens (turning)
  A.sec('lantern');
  const n = 10, Rf = LN.R - 0.08, y0 = LN.ld1, y1 = LN.lc0, corner = k => (PI / n + k * TAU / n);
  for (let k = 0; k < n; k++) {
    const a = corner(k), x = sin(a) * Rf, z = cos(a) * Rf, b = corner(k + 1), x2 = sin(b) * Rf, z2 = cos(b) * Rf;
    A.add(new THREE.BoxGeometry(0.07, y1 - y0, 0.07), copperCol, -0.15, [x, (y0 + y1) / 2, z], [0, a, 0]);
    if (k === 0) continue; // face 1 (between corners 0 and 1) is the door
    for (const [ya, yb] of [[y0 + 0.05, y1 - 0.05], [y1 - 0.05, y0 + 0.05]]) A.add(tube([V3(x, ya, z), V3(x2, yb, z2)], 0.014, 1, 4), copperCol, -0.1);
    for (const yy of [y0 + 0.04, (y0 + y1) / 2, y1 - 0.04]) A.add(tube([V3(x, yy, z), V3(x2, yy, z2)], 0.02, 1, 4), copperCol, -0.1);
  }
  // the door into the lantern: a copper-framed glass leaf standing open on the gallery side
  { const W = 2 * LN.R * M.C18 * M.T18 * 0.96, hz = LN.R * M.C18, d = fdir(1), hx = d.nx * hz - d.ux * W / 2, hzz = d.nz * hz - d.uz * W / 2, yaw = hingeYaw(1, -1.2, 1);
    const fr = new THREE.ExtrudeGeometry(archLeaf(W, 2.2, 2.55), { depth: 0.04, bevelEnabled: false, curveSegments: 4 });
    A.add(warp(fr, v => { const inX = v.x > 0.06 && v.x < W - 0.06 && v.y > 0.06 && v.y < 2.2; if (inX) v.z = v.z * 0.15 + 0.017; }), copperCol, -0.15, [hx, YT, hzz], [0, yaw, 0]);
    A.addThin(new THREE.PlaneGeometry(W - 0.12, 2.1).translate(W / 2, 1.13, 0.02), '#9affe0', 0.35, [hx, YT, hzz], [0, yaw, 0]); }
  // the lens: on a brass pedestal; the prism beehive, its bullseyes and the bright core turn slowly
  const lY = LN.ld1 + 1.25;
  A.add(lathe([[0.001, 0], [0.42, 0], [0.42, 0.08], [0.3, 0.14], [0.24, 0.6], [0.34, 0.95], [0.5, 1.0], [0.001, 1.0]], 20), brassCol, -0.25, [0, YT, 0]);
  A.add(new THREE.SphereGeometry(0.2, 14, 10), '#a8ffe0', 1.8, [0, lY, 0]);
  KIT.movingPart(A, [0, lY, 0], { axis: 'y', speed: 0.35 }, () => {
    const lensP = []; const NR = 14;
    for (let i = 0; i <= NR; i++) { const u = i / NR, yy = (u - 0.5) * 1.15, r = 0.58 * sqrt(max(0.02, 1 - pow(abs(u - 0.5) * 2, 2.2))); lensP.push([max(0.06, r), yy - 0.035], [max(0.05, r * 0.9), yy + 0.035]); }
    lensP.unshift([0.001, -0.62]); lensP.push([0.001, 0.62]);
    A.add(lathe(lensP, 30), v => [mix('#0e8a5e', '#8affd0', 0.45 + 0.45 * sin(v.y * 55)), 0.9], 1.0, [0, lY, 0]);
    A.add(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 30), brassCol, -0.3, [0, lY, 0]);
    for (const yy of [-0.42, 0.42]) A.add(new THREE.TorusGeometry(0.46, 0.016, 5, 30), brassCol, -0.3, [0, lY + yy, 0], [PI / 2, 0, 0]);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; A.add(new THREE.CircleGeometry(0.17, 18), '#6affc0', 1.35, [sin(a) * 0.6, lY, cos(a) * 0.6], [0, a, 0]); A.add(new THREE.TorusGeometry(0.17, 0.012, 4, 18), brassCol, -0.3, [sin(a) * 0.605, lY, cos(a) * 0.605], [0, a, 0]); }
  });
  // a keeper's stool and an oil can by the lens, a foxglove pot by the door
  stool(A, -0.9, YT, -0.85, 0.5); foxPot(A, 0.55, YT, 1.25, 0.9, 3);

  // ---------------------------------------------------------------- the dome's finial and the copper ship weathervane
  A.sec('vane');
  const dT = LN.domeTop;
  A.add(new THREE.SphereGeometry(0.24, 14, 10), copperCol, -0.15, [0, dT + 0.12, 0]);
  A.add(lathe([[0.001, 0], [0.11, 0], [0.13, 0.05], [0.08, 0.12], [0.06, 0.3], [0.04, 0.32], [0.001, 0.33]], 10), copperCol, -0.15, [0, dT + 0.3, 0]);
  A.add(new THREE.CylinderGeometry(0.022, 0.03, 1.15, 8), copperCol, -0.1, [0, dT + 1.1, 0]);
  for (let k = 0; k < 4; k++) { const a = k * PI / 2; A.add(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6).rotateZ(PI / 2), copperCol, -0.1, [sin(a) * 0.45, dT + 0.8, cos(a) * 0.45], [0, a + PI / 2, 0]); A.add(new THREE.OctahedronGeometry(0.06, 0), metalFn(GOLD, '#5a3a12', 100), -0.4, [sin(a) * 0.92, dT + 0.8, cos(a) * 0.92]); }
  A.add(new THREE.SphereGeometry(0.07, 10, 8), metalFn(GOLD, '#5a3a12', 100), -0.4, [0, dT + 1.7, 0]);
  KIT.movingPart(A, [0, dT + 1.25, 0], { axis: 'y', speed: 0.12 }, () => {
    const y = dT + 1.25;
    const hull = new THREE.Shape(); hull.moveTo(-0.42, 0.02); hull.lineTo(0.46, 0.02); hull.quadraticCurveTo(0.42, -0.14, 0.26, -0.16); hull.lineTo(-0.34, -0.16); hull.quadraticCurveTo(-0.44, -0.1, -0.42, 0.02);
    const ex = o => ({ depth: 0.02, bevelEnabled: false, ...o });
    const hg = new THREE.ExtrudeGeometry(hull, ex()); hg.translate(0.35, 0, -0.01); A.add(hg, copperCol, -0.2, [0, y, 0]);
    for (const [mx, h] of [[0.18, 0.62], [0.52, 0.5]]) {
      A.add(new THREE.BoxGeometry(0.02, h, 0.02), copperCol, -0.2, [mx, y + h / 2, 0]);
      for (const [sy, sw] of [[0.2, 0.32], [0.42, 0.24]]) { if (sy > h - 0.05) continue; const sg = warp(new THREE.BoxGeometry(sw, 0.16, 0.012, 4, 1, 1), v => { v.z += 0.03 * cos(v.x / sw * PI); }); A.add(sg, copperCol, -0.2, [mx, y + sy, 0]); }
    }
    A.add(new THREE.BoxGeometry(0.16, 0.05, 0.008), '#9a2a2a', 0.1, [0.26, y + 0.66, 0]);
    A.add(new THREE.BoxGeometry(0.62, 0.025, 0.025), copperCol, -0.2, [-0.3, y - 0.05, 0]);
    const tail = new THREE.Shape(); tail.moveTo(0, 0); tail.lineTo(-0.2, 0.14); tail.lineTo(-0.16, 0); tail.lineTo(-0.2, -0.14); tail.closePath();
    A.add(new THREE.ExtrudeGeometry(tail, ex({ depth: 0.015 })), copperCol, -0.2, [-0.55, y - 0.05, -0.008]);
  });

  // ---------------------------------------------------------------- rune stones orbiting the lantern, and the tower's wisps
  A.sec('magic-out');
  runeOrbit(A, 0, YT + 2.5, 0, 4.5, 8, 0.32, 0.16, '#8affd4', 11);
  runeOrbit(A, 0, YT + 4.4, 0, 3.0, 5, 0.22, -0.24, '#c890ff', 23);
  wisps(A, 0, 11, 0, 70, 6.2, 20, '#a8ffe8', 0.05);
  wisps(A, 0, 4.4, 5.5, 12, 1.0, 1.2, '#d8b0ff', 0.12);

  // ---------------------------------------------------------------- the gallery: iron davits with ship's bells, sea-glass lamps, a cask
  A.sec('gallery');
  [2, 4, 6].forEach((k, i) => {
    const d = fdir(k), r0 = G.apG - G.parW / 2, top = YT + G.par;
    const p = r => V3(d.nx * r, 0, d.nz * r), b = p(r0), e = p(r0 + 0.62);
    A.add(tube([V3(b.x, top - 0.25, b.z), V3(b.x, top + 0.38, b.z), V3((b.x + e.x) / 2, top + 0.52, (b.z + e.z) / 2), V3(e.x, top + 0.42, e.z)], 0.024, 16, 5), ironCol, 0);
    A.add(tube([V3(b.x, top - 0.1, b.z), V3((b.x * 2 + e.x) / 3, top + 0.14, (b.z * 2 + e.z) / 3), V3((b.x + e.x * 2) / 3, top + 0.42, (b.z + e.z * 2) / 3)], 0.012, 8, 4), ironCol, 0);
    shipBell(A, e.x, top + 0.4, e.z, 0.2 + (i % 2) * 0.05, i * 1.3);
  });
  [1, 3, 5, 7].forEach((k, i) => { const [x, z] = fp(k, G.apG - 0.3); seaLantern(A, x, G.y0 - 0.95, z, 1.1, i % 2 ? '#46d8ff' : '#4affb8', { glow: 1.1 }); A.add(KIT.wire([V3(x, G.y0, z), V3(x, G.y0 - 0.48, z)], 0.004, '#2a2a2e', 0, 3, 3), null); });
  { const [x, z] = fp(5, (G.apT + G.apG) / 2 + 0.3, 0.3); A.add(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 14), v => mix('#4a3828', '#8a6a48', 0.5 + 0.4 * sin(atan2(v.x, v.z) * 18)), 0, [x, YT + 0.25, z]); for (const yy of [0.08, 0.42]) A.add(new THREE.TorusGeometry(0.205, 0.012, 4, 20), ironCol, 0, [x, YT + yy, z], [PI / 2, 0, 0]); }
  { const [x, z] = fp(3, (G.apT + G.apG) / 2 + 0.2, -0.3); ropeCoil(A, x, YT, z, 0.17, 4, 0.016); }
  foxPot(A, ...(([x, z]) => [x, YT, z])(fp(4, G.apG - 0.45, 0.25)), 1.0, 4); foxPot(A, ...(([x, z]) => [x, YT, z])(fp(6, G.apG - 0.45, -0.2)), 0.9, 3);
  feather(A, ...(([x, z]) => [x, YT, z])(fp(2, G.apG - 0.6)), 1.2, 1.0);

  // ---------------------------------------------------------------- the stair: sea-glass lamps on iron hooks, foxgloves on the landings, candles
  A.sec('stair');
  const T_ = ST.treads, rw = t => ((ST.rin + ST.rpi) / 2) * t[2];
  for (const [i, glass] of [[8, '#4affb8'], [30, '#46d8ff'], [50, '#5affc0'], [70, '#4affb8'], [88, '#46d8ff']]) {
    const [top, th, k] = T_[i], r = (ST.rpi + 0.12) * k, yy = top + 1.05;
    A.add(tube([V3(sin(th) * r, yy - 0.05, cos(th) * r), V3(sin(th) * (r + 0.05), yy + 0.25, cos(th) * (r + 0.05)), V3(sin(th) * (r - 0.25), yy + 0.4, cos(th) * (r - 0.25))], 0.012, 8, 4), ironCol, 0);
    seaLantern(A, sin(th) * (r - 0.25), yy - 0.05, cos(th) * (r - 0.25), 1.1, glass);
  }
  for (let j = 1; j <= 4; j++) { // a pot of foxgloves on each landing, against the parapet, beside the door
    const th = ST.landC[j - 1] - 10 * DEG, k = pow(M.Q, j), r = (ST.rpi - 0.3) * k; foxPot(A, sin(th) * r, FL[j], cos(th) * r, 1.0, 4);
    const th2 = ST.landC[j - 1] + 13 * DEG, r2 = (ST.rpi - 0.25) * k; dishCandle(A, sin(th2) * r2, FL[j], cos(th2) * r2, 0.1, j % 2 ? BONE_WAX : SEA_WAX, COPPER);
  }
  for (const i of [2, 5, 11]) { const [top, th, k] = T_[i], r = (ST.rin + 0.3) * k; dishCandle(A, sin(th + 0.02) * r, top, cos(th + 0.02) * r, 0.08 + 0.05 * (i % 2), i % 2 ? BONE_WAX : SEA_WAX, COPPER); }
  // three rune stones circling over the stair's foot
  { const th = ST.th0 + ST.land - 2 * DEG, r = ST.rout - 0.2; runeOrbit(A, sin(th) * r, YB + 2.1, cos(th) * r, 0.5, 3, 0.13, 0.5, '#c890ff', 5); }

  // ---------------------------------------------------------------- windows: casements open inward, glowing leaded glass, a glazed arch head
  A.sec('windows');
  const glassCol = (i, lit) => lit ? (i % 3 === 1 ? '#8affd0' : LAMP) : '#3a5058';
  M.windows.forEach((w, i) => {
    const d = fdir(w.k), kk = kAt(w.y0 + 0.8), hw = w.w * kk, sp = w.spring - w.y0, tp = w.top - w.y0, lit = i % 5 !== 3;
    const nm = (w.ao + w.ai) / 2, ai = w.ai + 0.02;
    // the fixed arch head: glass in a thin oak frame at mid-wall
    const head = new THREE.Shape(); head.moveTo(-hw, sp); for (let q = 0; q <= 10; q++) { const x = -hw + 2 * hw * q / 10, rho = hw + w.c * kk, dx = abs(x) + w.c * kk; head.lineTo(x, sp + sqrt(max(0, rho * rho - dx * dx))); } head.closePath();
    A.addThin(new THREE.ShapeGeometry(head, 2), glassCol(i, lit), lit ? -1.2 : 0.08, [d.nx * nm, w.y0, d.nz * nm], [0, d.a, 0]);
    A.add(new THREE.BoxGeometry(hw * 2, 0.05, 0.08), darkOak, 0, [d.nx * nm, w.y0 + sp, d.nz * nm], [0, d.a, 0]);
    // two leaves hinged at the inner jambs, swung in
    for (const side of [-1, 1]) {
      const W = hw - 0.01, hx = d.nx * ai + d.ux * side * hw, hz = d.nz * ai + d.uz * side * hw, ang = 1.15 + 0.15 * ((i + side) % 2);
      const yaw = hingeYaw(w.k, ang, -side), fr = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(W, 0); s.lineTo(W, sp - 0.02); s.lineTo(0, sp - 0.02); s.closePath(); const h = new THREE.Path(); h.moveTo(0.05, 0.05); h.lineTo(W - 0.05, 0.05); h.lineTo(W - 0.05, sp - 0.07); h.lineTo(0.05, sp - 0.07); h.closePath(); s.holes.push(h); return s; })(), { depth: 0.04, bevelEnabled: false });
      A.add(fr, darkOak, 0, [hx, w.y0, hz], [0, yaw, 0]);
      const pane = new THREE.PlaneGeometry(W - 0.1, sp - 0.12).translate(W / 2, (sp - 0.02) / 2, 0.02);
      A.addThin(pane, v => [mix(glassCol(i, lit), '#ffffff', 0.15 * sst(0.4, 0.9, sin((v.x + v.y) * 40) * sin((v.x - v.y) * 40))), 0], lit ? -1.0 : 0.06, [hx, w.y0, hz], [0, yaw, 0]);
    }
  });
  // window boxes of foxgloves under the windows the stair does not pass
  M.windows.filter((w, i) => [0, 2, 4, 6, 9, 12, 13].includes(i)).forEach(w => windowBox(A, w));

  // ---------------------------------------------------------------- doors: tarred oak leaves standing open into each room
  A.sec('doors');
  const tar = sh => v => mix('#121a1c', '#4e6a68', 0.35 + 0.25 * sh + 0.25 * n3(v.x * 3, v.y * 6, 2) + 0.1 * sin(v.y * 40));
  M.doors.forEach((dr, i) => {
    const d = fdir(dr.k), kk = kAt(dr.y0 + 1.2), hw = dr.w * kk, ai = dr.ai + 0.04, W = 2 * hw - 0.03, sp = dr.spring - dr.y0 - 0.02, tp = dr.top - dr.y0 - 0.04;
    const side = -1, hx = d.nx * ai + d.ux * side * hw, hz = d.nz * ai + d.uz * side * hw, yaw = hingeYaw(dr.k, 1.35, -side);
    const leaf = new THREE.ExtrudeGeometry(archLeaf(W, sp, tp), { depth: 0.07, bevelEnabled: false, curveSegments: 4 });
    A.add(warp(leaf, v => { v.z += 0.006 * sin(v.x * 40); }), tar(i * 0.3 % 1), 0, [hx, dr.y0 + 0.01, hz], [0, yaw, 0]);
    const P_ = (lx, ly, lz) => [hx + cos(yaw) * lx + sin(yaw) * lz, dr.y0 + ly, hz - sin(yaw) * lx + cos(yaw) * lz];
    for (const yy of [0.45, 1.5, sp - 0.2]) A.add(new THREE.BoxGeometry(W * 0.75, 0.07, 0.02), ironCol, 0, P_(W * 0.36, yy, 0.08), [0, yaw, 0]);
    A.add(new THREE.TorusGeometry(0.07, 0.012, 6, 14), brassCol, -0.2, P_(W - 0.15, 1.05, 0.1), [0, yaw, 0]);
    goldenStarOn(A, P_(W / 2, tp - 0.32, 0.08), yaw);
  });
  // the lantern door is above; the cottage's front door stands ajar inward
  { const D = C.door, hz = C.zf - C.th + 0.04, Wh = D.w - 0.015, sp = D.spring - D.y0 - 0.02, tp = D.top - D.y0 - 0.04;
    for (const side of [-1, 1]) {   // a pair of leaves, each folded back inward along its own jamb
      const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-side * Wh, 0); s.lineTo(-side * Wh, tp);
      for (let i = 1; i <= 8; i++) { const a = PI / 2 + i / 8 * PI / 2, ax = -side * (Wh + Wh * cos(a)); s.lineTo(ax, sp + (tp - sp) * sin(a)); }
      s.lineTo(0, sp); s.closePath();
      const yaw = side < 0 ? 1.45 : -1.45, hx = side * D.w;
      A.add(new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false, curveSegments: 4 }), tar(0.6 + 0.2 * side), 0, [hx, D.y0 + 0.01, hz], [0, yaw, 0]);
      const P_ = (lx, ly, lz) => [hx + cos(yaw) * lx + sin(yaw) * lz, D.y0 + ly, hz - sin(yaw) * lx + cos(yaw) * lz];
      for (const yy of [0.5, 1.6, 2.5]) A.add(new THREE.BoxGeometry(Wh * 0.8, 0.07, 0.02), ironCol, 0, P_(-side * Wh * 0.42, yy, 0.08), [0, yaw, 0]);
      A.add(new THREE.TorusGeometry(0.06, 0.011, 6, 14), brassCol, -0.2, P_(-side * (Wh - 0.12), 1.05, 0.09), [0, yaw, 0]);
      goldenStarOn(A, P_(-side * Wh * 0.5, 2.0, 0.08), yaw);
    }
  }

  // ---------------------------------------------------------------- oak joists under every floor: ten beams into an iron hub
  A.sec('joists');
  for (let j = 0; j < 5; j++) {
    const yc = FL[j + 1] - 0.3 - 0.11, Rin = apIn(yc) / M.C18 + 0.05;
    for (let k = 0; k < 10; k++) { const a = (k * 36 + 18) * DEG, L = Rin - 0.28; A.add(new THREE.BoxGeometry(0.15, 0.22, L), oak(j * 10 + k), 0, [sin(a) * (0.28 + L / 2), yc, cos(a) * (0.28 + L / 2)], [0, a, 0]); }
    A.add(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 20, 1, true), ironCol, 0, [0, yc, 0]); A.add(new THREE.CylinderGeometry(0.33, 0.33, 0.02, 20), '#141218', 0, [0, yc - 0.12, 0]);
    // timber corbels under the beam ends
    for (let k = 0; k < 10; k++) { const a = (k * 36 + 18) * DEG, r = Rin - 0.25; A.add(new THREE.BoxGeometry(0.16, 0.3, 0.4).translate(0, -0.15, 0), darkOak, 0, [sin(a) * r, yc - 0.11, cos(a) * r], [0, a, 0]); }
  }
  ROOMS(A, M, apIn, kAt);
  COTTAGE(A, M);
  OUTSIDE(A, M);
}
// a small gilded star boss
function goldenStarOn(A, p, yaw) { A.add(KIT.star5(0.07, 0.015, 10, 0.45), metalFn(GOLD, '#5a3a12', 100), -0.4, p, [0, yaw, 0]); }

// ------------------------------------------------------------------ the rooms, floor by floor
function ROOMS(A, M, apIn, kAt) {
  const ai = j => apIn(FL[j] + 0.5);
  // ---- floor 0: the brine kitchen (door 0; windows 5, 7, 8). Hearth and cauldron on face 3, bottles on 2 and 4
  A.sec('kitchen');
  { const y = FL[0], a = ai(0);
    // the hearth: a raised stone hearth, a hooded chimney breast of grey stone and an oak mantel
    const stoneC = v => mix('#2a2e32', '#8a9298', 0.45 + 0.4 * n3(v.x * 7, v.y * 7, v.z * 7));
    boxAt(A, 3, a - 0.3, 0, y, 1.5, 0.32, 0.62, stoneC);
    boxAt(A, 3, a - 0.12, 0, y + 0.32, 1.5, 1.1, 0.25, stoneC);           // back
    for (const sx of [-1, 1]) boxAt(A, 3, a - 0.32, sx * 0.68, y + 0.32, 0.16, 1.05, 0.55, stoneC);
    boxAt(A, 3, a - 0.34, 0, y + 1.37, 1.62, 0.14, 0.64, oak(9));         // mantel
    { const [x, z] = fp(3, a - 0.3); const hood = lathe([[0.95, 0], [0.55, 0.9], [0.32, 1.9], [0.001, 1.9]], 4); A.add(hood, stoneC, 0, [x, y + 1.51, z], [0, 3 * 36 * DEG + PI / 4, 0], [1, 1, 0.38]); }
    // the fire: embers and flames under a hanging kettle
    { const [x, z] = fp(3, a - 0.45); for (let i = 0; i < 6; i++) A.add(new THREE.CylinderGeometry(0.035, 0.04, 0.5, 6).rotateZ(PI / 2).rotateY(i * 0.9), v => mix('#2a1408', '#5a3418', n3(v.x * 20, v.y * 20, v.z * 20)), 0, [x + (A.R() - 0.5) * 0.2, y + 0.36 + (i % 2) * 0.05, z + (A.R() - 0.5) * 0.15]);
      A.add(ell(0.32, 0.05, 0.22, 10, 4), '#ff6a20', 2.4, [x, y + 0.34, z]); for (let i = 0; i < 4; i++) A.flames.push(KIT.flameGeo(x + (i - 1.5) * 0.09, y + 0.45, z + (A.R() - 0.5) * 0.08, 5.5)); }
    // the cauldron on its iron tripod before the hearth: sea-green brew glowing, bubbles rising
    { const [x, z] = fp(3, a - 1.15), yc = y + 0.32;
      A.add(lathe([[0.001, 0], [0.18, 0.02], [0.34, 0.14], [0.4, 0.32], [0.37, 0.5], [0.33, 0.56], [0.36, 0.6], [0.3, 0.6], [0.3, 0.52], [0.001, 0.52]], 20), v => mix('#0e0c10', '#3a3640', 0.4 + 0.5 * n3(v.x * 14, v.y * 14, v.z * 14)), 0, [x, yc, z]);
      A.add(new THREE.CircleGeometry(0.31, 24).rotateX(-PI / 2), v => [mix('#0a8a5a', '#9affd8', 0.5 + 0.5 * sin(hypot(v.x - x, v.z - z) * 40)), 1.3], 1.3, [x, yc + 0.5, z]);
      for (let i = 0; i < 9; i++) { const a2 = A.R() * TAU, d = A.R() * 0.24; A.add(new THREE.SphereGeometry(0.02 + A.R() * 0.03, 8, 6), '#b8ffe8', 1.6, [x + cos(a2) * d, yc + 0.52 + A.R() * 0.03, z + sin(a2) * d]); }
      for (let i = 0; i < 3; i++) { const a2 = i / 3 * TAU + 0.5; A.add(tube([V3(x + cos(a2) * 0.32, yc + 0.35, z + sin(a2) * 0.32), V3(x + cos(a2) * 0.42, yc + 0.1, z + sin(a2) * 0.42), V3(x + cos(a2) * 0.46, y, z + sin(a2) * 0.46)], 0.022, 6, 5), ironCol, 0); }
      A.add(new THREE.TorusGeometry(0.36, 0.012, 4, 24, PI), ironCol, 0, [x, yc + 0.62, z], [0, faceYaw(3), 0]);
      wisps(A, x, yc + 1.3, z, 14, 0.35, 1.2, '#9affd8', 0.4);
      for (let i = 0; i < 5; i++) A.add(new THREE.SphereGeometry(0.03 + 0.02 * i, 8, 6), '#c8fff0', 0.5 - 0.08 * i, [x + 0.02 * sin(i), yc + 0.75 + i * 0.18, z + 0.02 * cos(i)]); // rising steam
      // a ladle and a mortar on a little shelf of the hearth
      A.add(tube([V3(x + 0.1, yc + 0.5, z), V3(x + 0.25, yc + 0.85, z + 0.05)], 0.012, 2, 4), oak(4), 0); }
    bottleShelf(A, 2, a - 0.13, 0, y + 1.0, 1.05, 3, 11); bottleShelf(A, 4, a - 0.13, 0, y + 1.0, 1.05, 3, 13);
    // the worktable on face 6: a mortar, a knife, herbs, a spell book open, candles
    { const [x, z] = fp(6, a - 0.42), yaw = faceYaw(6); table(A, x, y, z, 1.25, 0.62, 0.86, yaw);
      const P_ = (lx, lz) => { const [xx, zz] = loc(6, a - 0.42, lx, lz); return [xx, y + 0.86, zz]; };
      openBook(A, ...P_(-0.25, 0.05), yaw, 1.1, 0.4); { const [mx, my, mz] = P_(0.35, -0.05); A.add(lathe([[0.001, 0], [0.08, 0], [0.1, 0.08], [0.085, 0.1], [0.06, 0.03], [0.001, 0.03]], 12), '#8a8a80', 0, [mx, my, mz]); A.add(new THREE.CylinderGeometry(0.018, 0.025, 0.2, 6), '#6a6a60', 0, [mx + 0.03, my + 0.12, mz], [0, 0, 0.4]); }
      for (const [lx, c] of [[0.1, '#b45cff'], [0.48, '#3affb0']]) { const [bx, by, bz] = P_(lx, 0.15); bottle(A, bx, by, bz, 0.16, c, 0.9, 0.03); }
      { const [cx, cy, cz] = P_(0.5, 0.18); candleCluster(A, cx, cy, cz, 2, BONE_WAX, { spread: 0.05, hmin: 0.08, hmax: 0.18 }); }
      for (let i = 0; i < 4; i++) { const [hx, hy, hz] = P_(-0.4 + i * 0.12, -0.12); foxglove(A, hx, hy, hz, 0.0001, 0.5); A.add(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 4).rotateZ(PI / 2).rotateY(yaw + 0.3 * i), '#5a7a3a', 0, [hx, hy + 0.01, hz]); }
      { const [sx, , sz] = P_(0, 0.55); stool(A, sx, y, sz); } }
    // a brine barrel and oars by the door (face 1), foxglove pots under window 8, a broom
    { const [x, z] = fp(1, a - 0.4); A.add(lathe([[0.001, 0], [0.27, 0], [0.31, 0.4], [0.27, 0.8], [0.001, 0.8]], 14), v => mix('#3a2c20', '#7a5a3a', 0.5 + 0.4 * sin(atan2(v.x - x, v.z - z) * 18)), 0, [x, y, z]); for (const yy of [0.12, 0.68]) A.add(new THREE.TorusGeometry(0.29, 0.014, 4, 20), ironCol, 0, [x, y + yy, z], [PI / 2, 0, 0]); crystals(A, x, y + 0.8, z, 4, 1.0, '#7affd8'); }
    { const [x, z] = fp(8, a - 0.3, -0.3); foxPot(A, x, y, z, 1.1, 4); const [x2, z2] = fp(8, a - 0.3, 0.35); foxPot(A, x2, y, z2, 0.9, 3); }
    { const [x, z] = fp(9, a - 0.25); for (let i = 0; i < 3; i++) { const [px, pz] = fp(9, a - 0.08, -0.4 + i * 0.4); A.add(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6).rotateX(PI / 2).rotateY(faceYaw(9)), oak(2), 0, [px, y + 1.75, pz]); }
      // an oilskin coat on a peg and a lantern
      const [cx, cz] = fp(9, a - 0.2, -0.4); A.add(lathe([[0.001, 0], [0.24, 0], [0.2, 0.5], [0.16, 0.9], [0.06, 1.05], [0.001, 1.08]], 8), v => mix('#6a5a1a', '#b89a3a', 0.4 + 0.3 * n3(v.x * 8, v.y * 8, v.z * 8)), 0, [cx, y + 0.7, cz], [0, 0, 0], [1, 1, 0.5]);
      const [lx, lz] = fp(9, a - 0.2, 0.4); seaLantern(A, lx, y + 1.35, lz, 1.0, '#ffcf8a', { glow: 1.0 }); }
    // herbs and kelp drying under the joists
    for (let i = 0; i < 12; i++) { const a2 = (i * 36 + 18 + (i >= 10 ? 9 : 0)) * DEG, r = 0.9 + (i % 3) * 0.45; herbBundle(A, sin(a2) * r, FL[1] - 0.52, cos(a2) * r, 0.3 + 0.15 * (i % 2), i % 3 === 0 ? '#3a4a1a' : '#5a7a3a', i % 4 === 0 ? 0.2 : 0); }
    for (let i = 0; i < 4; i++) { const a2 = (i * 72 + 54) * DEG; kelp(A, [V3(sin(a2) * 1.3, FL[1] - 0.52, cos(a2) * 1.3), V3(sin(a2) * 1.35, FL[1] - 1.1, cos(a2) * 1.35), V3(sin(a2) * 1.3, FL[1] - 1.5, cos(a2) * 1.3)], 0.05); }
    // a rune stone keeps the kitchen fire: one floating stone circling over the hearth
    { const [x, z] = fp(3, a - 0.9); runeOrbit(A, x, y + 2.3, z, 0.35, 2, 0.1, 0.6, '#ffb070', 41); }
  }

  // ---- floor 1: the library of tides (door 5; windows 1, 3, 9). Shelves on 0, 2, 6, 7, 8; chart desk in the middle
  A.sec('library');
  { const y = FL[1], a = ai(1);
    for (const [k, W] of [[0, 1.1], [2, 1.1], [7, 1.1], [8, 1.1], [4, 0.9]]) bookcase(A, k, a - 0.2, 0, y, W, 2.25, 0.3, 20 + k);
    // the chart desk and its chair
    const yaw = PI; table(A, 0, y, 0.15, 1.3, 0.75, 0.82, yaw, oak(31)); chair(A, 0, y, 0.85, yaw + PI);
    const dy = y + 0.82;
    A.addThin(new THREE.PlaneGeometry(0.9, 0.6).rotateX(-PI / 2).rotateY(0.1), v => { const u = v.x * 9, w = v.z * 9; return [mix('#c8b88a', '#8a7a54', 0.3 + 0.3 * n3(u, w, 1)), 0.05 + 0.6 * sst(0.94, 0.99, sin(u * 3 + sin(w * 2)) * cos(w * 2.4))]; }, 0, [-0.05, dy + 0.004, 0.12]);
    openBook(A, 0.45, dy, 0.3, 0.3, 1.0, 0.5);
    { // a brass astrolabe and a sea-glass paperweight
      A.add(new THREE.TorusGeometry(0.12, 0.01, 6, 24), brassCol, -0.3, [-0.45, dy + 0.13, -0.05]); A.add(new THREE.TorusGeometry(0.1, 0.008, 6, 24), brassCol, -0.3, [-0.45, dy + 0.13, -0.05], [0, PI / 2, 0]); A.add(new THREE.CylinderGeometry(0.04, 0.06, 0.02, 10), brassCol, -0.2, [-0.45, dy + 0.01, -0.05]);
      A.add(new THREE.SphereGeometry(0.045, 10, 8), '#46e8b0', 1.0, [0.15, dy + 0.045, 0.35]); }
    candleCluster(A, 0.5, dy, -0.08, 4, BONE_WAX, { spread: 0.07, hmin: 0.1, hmax: 0.26, smoke: 1.6 });
    // a celestial globe full of stars on a stand by face 6
    { const [x, z] = fp(6, a - 0.6, 0.15); A.add(lathe([[0.001, 0], [0.2, 0], [0.2, 0.04], [0.05, 0.08], [0.04, 0.7], [0.07, 0.75], [0.001, 0.75]], 12), darkOak, 0, [x, y, z]); A.galaxy(new THREE.SphereGeometry(0.24, 24, 16), [x, y + 1.0, z], 0.24); A.add(new THREE.TorusGeometry(0.27, 0.012, 6, 32), brassCol, -0.3, [x, y + 1.0, z], [0.4, 0, 0.3]); A.add(new THREE.TorusGeometry(0.27, 0.01, 6, 32), brassCol, -0.3, [x, y + 1.0, z], [PI / 2, 0, 0]); }
    // floating books circling slowly, and floating candles
    KIT.movingPart(A, [0, y + 2.2, 0], { axis: 'y', speed: 0.12 }, () => { for (let i = 0; i < 9; i++) { const a2 = i / 9 * TAU, r = 1.25 + 0.15 * (i % 2); openBook(A, sin(a2) * r, y + 2.0 + 0.35 * sin(i * 1.9), cos(a2) * r, a2 + PI / 2 + 0.3 * sin(i), 0.9, 0.6); } });
    for (let i = 0; i < 12; i++) { const a2 = i / 12 * TAU + 0.2, r = 0.6 + (i % 3) * 0.45, h = 2.6 + 0.5 * ((i * 7) % 5) / 5; KIT.candle(A, sin(a2) * r, y + h, cos(a2) * r, 0.1 + 0.08 * ((i * 3) % 4) / 3, 0.022, i % 2 ? BONE_WAX : SEA_WAX, { drips: 3 }); }
    { const [x, z] = fp(3, a - 0.32, 0); foxPot(A, x, y, z, 1.0, 4); const [x2, z2] = fp(9, a - 0.32, 0); foxPot(A, x2, y, z2, 0.9, 3); }
    rug(A, 0, y, 0.1, 1.3, '#2a3a4a', '#7a5a2a', 0.2);
  }

  // ---- floor 2: the bedchamber (door 9; windows 3, 6, 8). Bed head to face 1, chest, washstand on 4, wardrobe on 5
  A.sec('bedchamber');
  { const y = FL[2], a = ai(2), k = 1, yaw = faceYaw(k), Lb = 1.95, Wb = 1.05, rC = a - 0.05 - Lb / 2;
    const P_ = (lx, ly, lz) => { const [x, z] = loc(k, rC, lx, lz); return [x, y + ly, z]; };
    A.add(new THREE.BoxGeometry(Wb, 0.32, Lb).rotateY(yaw), oak(40), 0, P_(0, 0.22, 0));
    A.add(warp(new THREE.BoxGeometry(Wb - 0.08, 0.2, Lb - 0.1, 6, 1, 8), v => { v.y += 0.03 * sin(v.x * 9) * sin(v.z * 5); }).rotateY(yaw), v => mix('#c8c0b0', '#8a8478', 0.4 + 0.3 * n3(v.x * 6, v.y * 6, v.z * 6)), 0, P_(0, 0.47, 0));
    A.add(warp(new THREE.BoxGeometry(Wb - 0.02, 0.12, Lb * 0.62, 8, 1, 8), v => { v.y += 0.04 * sin(v.x * 7 + v.z * 3); }).rotateY(yaw), v => mix('#1e3a4a', '#3a6a7a', 0.5 + 0.4 * sin((v.x + v.z) * 30)), 0, P_(0, 0.6, Lb * 0.18));
    A.add(ell(0.36, 0.09, 0.2, 10, 6).rotateY(yaw), '#e4dccc', 0, P_(0, 0.66, -Lb / 2 + 0.25));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const h = sz < 0 ? 1.45 : 0.85; A.add(new THREE.BoxGeometry(0.08, h, 0.08), oak(41), 0, P_(sx * (Wb / 2 - 0.04), h / 2, sz * (Lb / 2 - 0.04))); A.add(new THREE.SphereGeometry(0.06, 10, 8), brassCol, -0.3, P_(sx * (Wb / 2 - 0.04), h + 0.04, sz * (Lb / 2 - 0.04))); }
    A.add(new THREE.BoxGeometry(Wb, 0.4, 0.05).rotateY(yaw), oak(42), 0, P_(0, 0.62, Lb / 2 - 0.02));
    A.add(new THREE.BoxGeometry(Wb, 1.0, 0.05).rotateY(yaw), oak(43), 0, P_(0, 1.0, -Lb / 2 + 0.02)); // headboard
    { const p = P_(0, 1.55, -Lb / 2 + 0.03); goldenStarOn(A, p, yaw + PI); }
    A.add(new THREE.BoxGeometry(0.9, 0.48, 0.48).rotateY(yaw), oak(44), 0, P_(0, 0.24, Lb / 2 + 0.3)); // sea chest at the foot
    for (const lx of [-0.3, 0.3]) A.add(new THREE.BoxGeometry(0.05, 0.5, 0.5).rotateY(yaw), ironCol, 0, P_(lx, 0.25, Lb / 2 + 0.3));
    // the bedside table with a candle and a storm-glass
    { const p = P_(Wb / 2 + 0.3, 0, -Lb / 2 + 0.25); table(A, p[0], y, p[2], 0.4, 0.4, 0.6, yaw, oak(45)); candleCluster(A, p[0], y + 0.6, p[2], 3, BONE_WAX, { spread: 0.05, hmin: 0.08, hmax: 0.2 }); A.add(lathe([[0.001, 0], [0.04, 0], [0.045, 0.2], [0.02, 0.26], [0.001, 0.27]], 10), '#9ae8ff', 0.6, [p[0] + 0.1, y + 0.6, p[2] + 0.08]); }
    // the washstand on face 4 and a round copper mirror; a wardrobe on face 5
    { const [x, z] = fp(4, a - 0.3); table(A, x, y, z, 0.7, 0.45, 0.82, faceYaw(4), oak(46)); A.add(lathe([[0.001, 0], [0.12, 0.02], [0.2, 0.1], [0.21, 0.12], [0.001, 0.1]], 16), '#d8d0c0', 0, [x, y + 0.82, z]); A.add(new THREE.CircleGeometry(0.22, 24), '#7a9aa0', 0.15, (() => { const [mx, mz] = fp(4, a - 0.02); return [mx, y + 1.55, mz]; })(), [0, faceYaw(4), 0]); A.add(new THREE.TorusGeometry(0.22, 0.02, 6, 24), copperCol, -0.2, (() => { const [mx, mz] = fp(4, a - 0.03); return [mx, y + 1.55, mz]; })(), [0, faceYaw(4), 0]); }
    boxAt(A, 5, a - 0.32, 0, y, 1.0, 2.0, 0.55, oak(47)); { const [x, z] = fp(5, a - 0.6); goldenStarOn(A, [x, y + 1.6, z], faceYaw(5)); }
    // the familiar's perch by window 3: a driftwood T on a stand, a storm petrel with glowing eyes
    { const [x, z] = fp(3, a - 0.75, -0.35); A.add(new THREE.CylinderGeometry(0.03, 0.05, 1.3, 6), '#9a9080', 0, [x, y + 0.65, z]); A.add(new THREE.CylinderGeometry(0.2, 0.25, 0.05, 10), '#6a6050', 0, [x, y + 0.02, z]);
      A.add(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6).rotateZ(PI / 2).rotateY(faceYaw(3)), '#b0a890', 0, [x, y + 1.3, z]);
      const bx = x, by = y + 1.42, bz = z, fy = faceYaw(3) + PI / 2;
      A.add(ell(0.09, 0.08, 0.16, 10, 8).rotateY(fy), '#1e2024', 0, [bx, by, bz]); A.add(ell(0.06, 0.06, 0.06, 8, 6), '#26282c', 0, [bx + sin(fy) * 0.12, by + 0.08, bz + cos(fy) * 0.12]);
      A.add(new THREE.ConeGeometry(0.018, 0.08, 5).rotateX(PI / 2).rotateY(fy), '#3a3a3a', 0, [bx + sin(fy) * 0.2, by + 0.07, bz + cos(fy) * 0.2]);
      for (const sx of [-1, 1]) { A.add(new THREE.SphereGeometry(0.012, 6, 4), '#8affd4', 2.0, [bx + sin(fy) * 0.15 + cos(fy) * sx * 0.035, by + 0.1, bz + cos(fy) * 0.15 - sin(fy) * sx * 0.035]); A.add(ell(0.02, 0.05, 0.15, 6, 4).rotateY(fy).rotateZ(sx * 0.3), '#141618', 0, [bx + cos(fy) * sx * 0.08, by + 0.01, bz - sin(fy) * sx * 0.08]); }
      A.add(new THREE.ConeGeometry(0.06, 0.16, 4).rotateX(-PI / 2).rotateY(fy), '#1a1c20', 0, [bx - sin(fy) * 0.18, by - 0.01, bz - cos(fy) * 0.18]); }
    // a star map pinned on face 7 between the windows
    starMap(A, 7, a - 0.02, 0, y + 1.7, 0.9, 0.7, 71);
    { const [x, z] = fp(6, a - 0.32, 0); foxPot(A, x, y, z, 1.0, 4); }
    rug(A, ...(() => { const p = P_(0.2, 0, Lb / 2 + 0.95); return [p[0], y, p[2]]; })(), 0.85, '#3a1a2a', '#8a6a3a', 0.4);
    wisps(A, 0, y + 1.8, 0, 10, 1.4, 1.5, '#d8b0ff', 0.1);
  }

  // ---- floor 3: the storm-scrying room (door 3; windows 0, 7, 9). Rune circle, basin, storm orb, orbiting stones
  A.sec('scrying');
  { const y = FL[3], a = ai(3);
    A.add(lathe([[0.001, 0], [0.32, 0], [0.32, 0.06], [0.2, 0.12], [0.14, 0.6], [0.22, 0.72], [0.42, 0.8], [0.44, 0.88], [0.38, 0.9], [0.001, 0.86]], 20), v => mix('#2a2e34', '#8a949a', 0.45 + 0.35 * n3(v.x * 9, v.y * 9, v.z * 9)), 0, [0, y, 0]);
    A.add(new THREE.CircleGeometry(0.38, 30).rotateX(-PI / 2), v => [mix('#0a3a4a', '#6ae8ff', 0.4 + 0.4 * sin(hypot(v.x, v.z) * 50)), 1.0], 1.0, [0, y + 0.875, 0]);
    // the storm orb: a ball of starry storm-glass with lightning inside, floating and turning over the basin
    const oy = y + 1.75; A.galaxy(new THREE.SphereGeometry(0.3, 28, 20), [0, oy, 0], 0.3);
    KIT.movingPart(A, [0, oy, 0], { axis: 'y', speed: 0.9 }, () => { for (let i = 0; i < 4; i++) { const pts = [V3(0, oy, 0)]; let p = V3(0, oy, 0); const dir = V3(sin(i * 1.7), cos(i * 2.3) * 0.7, cos(i * 1.7)).normalize(); for (let s = 1; s <= 5; s++) { p = V3(dir.x * 0.055 * s + (A.R() - 0.5) * 0.06, oy + dir.y * 0.055 * s + (A.R() - 0.5) * 0.06, dir.z * 0.055 * s + (A.R() - 0.5) * 0.06); pts.push(p); } A.add(tube(pts, 0.006, 10, 3), '#e8f8ff', 2.6); } });
    for (const [rr, w] of [[0.36, 0.012], [0.4, 0.008]]) KIT.movingPart(A, [0, oy, 0], { axis: rr < 0.38 ? 'x' : 'z', speed: rr < 0.38 ? 0.4 : -0.3 }, () => A.add(new THREE.TorusGeometry(rr, w, 6, 40), brassCol, -0.35, [0, oy, 0]));
    runeOrbit(A, 0, y + 1.6, 0, 1.15, 6, 0.13, 0.3, '#8affd4', 31);
    // crystals at the star's ten points, glowing
    for (let k = 0; k < 10; k++) { const an = k * 36 * DEG; crystals(A, sin(an) * 1.36, y, cos(an) * 1.36, 3, 0.8, k % 2 ? '#7affd8' : '#c890ff'); }
    starMap(A, 5, a - 0.02, 0, y + 1.75, 1.0, 1.0, 51); starMap(A, 1, a - 0.02, 0, y + 1.75, 0.8, 0.8, 52);
    // a stone bench under window 7 and foxgloves under 9; a shelf of storm-glasses on face 4
    boxAt(A, 2, a - 0.3, 0, y, 1.0, 0.45, 0.42, v => mix('#3a3e44', '#8a9298', 0.5 + 0.3 * n3(v.x * 8, v.y * 8, v.z * 8)));
    { const [x, z] = fp(9, a - 0.32, 0); foxPot(A, x, y, z, 1.0, 4); const [x2, z2] = fp(6, a - 0.32, 0.2); foxPot(A, x2, y, z2, 1.1, 5); }
    bottleShelf(A, 4, a - 0.13, 0, y + 1.1, 0.95, 2, 17);
    wisps(A, 0, y + 2.4, 0, 16, 1.6, 1.4, '#a8ffe8', -0.2);
  }

  // ---- floor 4: the orrery workshop (door 7; windows 1, 4, 6). Orrery in the middle, bench on 2-3, lightning jars on 9
  A.sec('workshop');
  { const y = FL[4], a = ai(4);
    // the orrery: a brass pillar, the sun lamp, planets on arms turning at their own speeds, armillary rings
    A.add(lathe([[0.001, 0], [0.4, 0], [0.4, 0.08], [0.28, 0.14], [0.12, 0.3], [0.08, 1.0], [0.14, 1.06], [0.001, 1.08]], 16), brassCol, -0.3, [0, y, 0]);
    const oy = y + 1.45; A.add(new THREE.SphereGeometry(0.13, 18, 12), '#ffd890', 2.2, [0, oy, 0]); A.add(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), brassCol, -0.3, [0, y + 1.25, 0]);
    [[0.25, 0.03, '#8a9aa8', 1.2], [0.37, 0.045, '#3affb0', 0.7], [0.5, 0.04, '#c890ff', 0.45], [0.64, 0.06, '#7ad8ff', 0.3], [0.78, 0.05, '#e8c890', 0.2]].forEach(([r, s, c, sp], i) => {
      KIT.movingPart(A, [0, oy, 0], { axis: 'y', speed: sp }, () => { const an = i * 1.3, yy = oy - 0.04 * i; A.add(new THREE.CylinderGeometry(0.006, 0.006, r, 4).rotateZ(PI / 2).translate(r / 2, 0, 0).rotateY(an), brassCol, -0.3, [0, yy, 0]); A.add(new THREE.CylinderGeometry(0.005, 0.005, oy - yy + 0.02, 4), brassCol, -0.3, [cos(an) * r, (yy + oy) / 2, -sin(an) * r]); A.add(new THREE.SphereGeometry(s, 12, 8), c, 1.0, [cos(an) * r, yy, -sin(an) * r]); if (i === 3) A.add(new THREE.TorusGeometry(s * 1.7, 0.006, 4, 20), brassCol, -0.3, [cos(an) * r, yy, -sin(an) * r], [1.2, 0, 0]); });
    });
    for (const [rr, ax, sp] of [[0.86, 'x', 0.1], [0.9, 'z', -0.08]]) KIT.movingPart(A, [0, oy, 0], { axis: ax, speed: sp }, () => { A.add(new THREE.TorusGeometry(rr, 0.014, 6, 60), brassCol, -0.35, [0, oy, 0], [PI / 2, 0, 0]); for (let k = 0; k < 10; k++) { const an = k * 36 * DEG; A.add(new THREE.OctahedronGeometry(0.025, 0), metalFn(GOLD, '#5a3a12', 100), -0.5, [cos(an) * rr, oy, sin(an) * rr]); } });
    // the workbench on faces 2 and 3, with a lens on a stand, a grinding wheel, tools, a lamp
    { const [x, z] = fp(2, a - 0.38, 0.2); table(A, x, y, z, 1.3, 0.62, 0.9, faceYaw(2), oak(51));
      const P_ = (lx, lz) => { const [xx, zz] = loc(2, a - 0.38, 0.2 + lx, lz); return [xx, y + 0.9, zz]; };
      { const [lx, ly, lz] = P_(-0.35, 0); A.add(new THREE.CylinderGeometry(0.015, 0.02, 0.35, 6), brassCol, -0.3, [lx, ly + 0.17, lz]); A.add(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 24).rotateX(PI / 2).rotateY(faceYaw(2)), '#9affe0', 0.7, [lx, ly + 0.45, lz]); A.add(new THREE.TorusGeometry(0.15, 0.012, 6, 24).rotateY(faceYaw(2)), brassCol, -0.3, [lx, ly + 0.45, lz]); }
      { const [gx, gy, gz] = P_(0.25, 0.05); A.add(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20).rotateX(PI / 2).rotateY(faceYaw(2) + PI / 2), '#7a7a72', 0, [gx, gy + 0.2, gz]); A.add(new THREE.BoxGeometry(0.06, 0.2, 0.2).rotateY(faceYaw(2)), oak(52), 0, [gx, gy + 0.1, gz]); }
      for (let i = 0; i < 4; i++) { const [tx, ty, tz] = P_(-0.1 + i * 0.08, 0.2); A.add(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 5).rotateZ(PI / 2).rotateY(faceYaw(2) + 0.2 * i), i % 2 ? brassCol : ironCol, i % 2 ? -0.3 : 0, [tx, ty + 0.01, tz]); }
      { const [sx, , sz] = P_(0, 0.6); stool(A, sx, y, sz, 0.6); } }
    // lightning jars: glass jars with copper caps, a glowing bolt in each, on a shelf on face 9 and the floor
    { const shelfY = y + 1.1; boxAt(A, 9, a - 0.13, 0, shelfY - 0.03, 1.0, 0.03, 0.24, oak(53));
      for (let i = 0; i < 4; i++) { const [x, z] = fp(9, a - 0.13, -0.36 + i * 0.24); leyden(A, x, shelfY, z, 0.9 + 0.2 * (i % 2)); }
      for (let i = 0; i < 2; i++) { const [x, z] = fp(8, a - 0.25, -0.2 + i * 0.35); leyden(A, x, y, z, 1.4); } }
    // wind chimes of copper hanging from the hub, a star chart on face 5, foxgloves by window 6
    for (let i = 0; i < 7; i++) { const an = i / 7 * TAU, L = 0.3 + 0.1 * (i % 3); A.add(new THREE.CylinderGeometry(0.012, 0.012, L, 6), copperCol, -0.2, [sin(an) * 0.18, FL[5] - 0.75 - L / 2, cos(an) * 0.18]); }
    starMap(A, 5, a - 0.02, 0, y + 1.7, 0.9, 0.9, 81);
    { const [x, z] = fp(6, a - 0.3, 0.1); foxPot(A, x, y, z, 1.0, 4); }
    wisps(A, 0, y + 2.6, 0, 10, 1.3, 1.0, '#c8a8ff', 0.15);
  }
}
// a star map: a dark-blue sheet with glowing stars and their lines, pinned to face k
function starMap(A, k, r, u, y, W, H, seed) {
  const [x, z] = fp(k, r, u), yaw = faceYaw(k), stars = [];
  A.addThin(new THREE.PlaneGeometry(W, H), v => [mix('#0e1a2e', '#1e2e4a', 0.5 + 0.3 * n3(v.x * 4, v.y * 4, seed)), 0.05], 0, [x, y, z], [0, yaw, 0]);
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 26; i++) stars.push([(rnd() - 0.5) * W * 0.86, (rnd() - 0.5) * H * 0.86, 0.006 + rnd() * 0.012]);
  const P_ = (lx, ly, off = 0.006) => [x + cos(yaw) * lx + sin(yaw) * off, y + ly, z - sin(yaw) * lx + cos(yaw) * off];
  for (const [lx, ly, rr] of stars) A.add(new THREE.CircleGeometry(rr, 6), '#e8f0ff', 1.6, P_(lx, ly), [0, yaw, 0]);
  for (let i = 0; i < 10; i++) { const a2 = stars[i], b = stars[i + 1]; const p0 = P_(a2[0], a2[1], 0.004), p1 = P_(b[0], b[1], 0.004); A.add(tube([V3(...p0), V3(...p1)], 0.002, 1, 3), '#8affd4', 0.9); }
  A.add(new THREE.TorusGeometry(min(W, H) * 0.42, 0.004, 3, 40), '#c8a868', 0.6, P_(0, 0, 0.005), [0, yaw, 0]);
}
// a lightning jar: glass, a copper foot band and cap, a rod with a glowing bolt inside
function leyden(A, x, y, z, s = 1) {
  A.add(lathe([[0.001, 0], [0.07 * s, 0], [0.075 * s, 0.22 * s], [0.06 * s, 0.26 * s], [0.001, 0.26 * s]], 12), '#3a6a7a', 0.2, [x, y, z]);
  A.add(new THREE.CylinderGeometry(0.077 * s, 0.077 * s, 0.09 * s, 12, 1, true), copperCol, -0.2, [x, y + 0.045 * s, z]);
  A.add(new THREE.CylinderGeometry(0.004, 0.004, 0.18 * s, 4), brassCol, -0.3, [x, y + 0.32 * s, z]); A.add(new THREE.SphereGeometry(0.018 * s, 8, 6), brassCol, -0.3, [x, y + 0.42 * s, z]);
  const pts = []; for (let i = 0; i <= 5; i++) pts.push(V3(x + (i % 2 ? 0.025 : -0.025) * s, y + (0.04 + 0.035 * i) * s, z + (i % 3 - 1) * 0.015 * s)); A.add(tube(pts, 0.004 * s, 12, 3), '#e8f8ff', 2.4);
  A.add(new THREE.SphereGeometry(0.05 * s, 8, 6), '#8ae8ff', 0.7, [x, y + 0.14 * s, z]);
}

// ------------------------------------------------------------------ the keeper's cottage: a porch-kitchen with a little hearth
function COTTAGE(A, M) {
  A.sec('cottage');
  const C = M.cot, zf = C.zf, D = C.door, y = YB, wood = v => mix('#2a2620', '#6a5a46', 0.5 + 0.35 * sin(v.x * 70 + n3(v.x * 5, v.y * 2, 1) * 3) + 0.2 * n3(v.x * 3, v.y * 9, v.z * 3));
  const ch = C.chim, zfIn = zf - C.th, xIn = C.w - C.th;
  // the little hearth: a dark firebox in the chimney breast, an iron fire basket with a small fire, a kettle on a crane
  { const fz = ch.z + ch.d / 2;
    A.addThin(new THREE.PlaneGeometry(0.42, 0.55), '#0a0806', 0, [ch.x, y + 0.3, fz + 0.004]);
    A.add(new THREE.BoxGeometry(0.58, 0.08, 0.14), v => mix('#3a3632', '#8a8478', 0.5 + 0.3 * n3(v.x * 9, v.y * 9, v.z * 9)), 0, [ch.x, y + 0.62, fz + 0.06]);
    A.add(new THREE.BoxGeometry(0.66, 0.08, 0.2), oak(61), 0, [ch.x, y + 1.15, fz + 0.09]);           // the mantel shelf
    for (let i = 0; i < 4; i++) bottle(A, ch.x - 0.22 + i * 0.15, y + 1.19, fz + 0.1, 0.12 + 0.04 * (i % 2), ['#3affb0', '#b45cff', '#5ae0ff', '#ffb070'][i], 0.9, 0.028);
    const bx = ch.x, bz = fz + 0.22;
    for (let i = 0; i < 5; i++) A.add(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), ironCol, 0, [bx - 0.14 + i * 0.07, y + 0.12, bz]);
    A.add(new THREE.BoxGeometry(0.34, 0.02, 0.22), ironCol, 0, [bx, y + 0.05, bz]);
    A.add(ell(0.13, 0.04, 0.08, 8, 4), '#ff6a20', 2.2, [bx, y + 0.1, bz]);
    for (let i = 0; i < 3; i++) A.flames.push(KIT.flameGeo(bx + (i - 1) * 0.06, y + 0.14, bz, 4.5));
    A.add(tube([V3(bx + 0.27, y + 0.1, fz + 0.03), V3(bx + 0.27, y + 0.62, fz + 0.03), V3(bx + 0.05, y + 0.6, bz)], 0.012, 6, 4), ironCol, 0);
    A.add(lathe([[0.001, 0], [0.09, 0.01], [0.11, 0.08], [0.08, 0.15], [0.04, 0.17], [0.001, 0.17]], 12), ironCol, 0, [bx + 0.05, y + 0.36, bz]);
    // a rocking chair by the fire and a rag rug
    chair(A, ch.x - 0.15, y, fz + 0.85, PI * 0.15); rug(A, ch.x - 0.15, y, fz + 0.75, 0.5, '#3a2a4a', '#7a6a4a', 0.3);
  }
  // the settle along the left wall under the window: an oak bench with a high back, oilskins and sea boots beside it
  { const x = -xIn + 0.24; A.add(new THREE.BoxGeometry(0.42, 0.06, 1.2), oak(62), 0, [x, y + 0.45, 4.0]); for (const zz of [3.45, 4.55]) A.add(new THREE.BoxGeometry(0.42, 0.45, 0.05), oak(63), 0, [x, y + 0.22, zz]);
    A.add(new THREE.BoxGeometry(0.05, 0.6, 1.2), oak(64), 0, [-xIn + 0.04, y + 0.78, 4.0]);
    A.add(warp(new THREE.BoxGeometry(0.36, 0.1, 0.9, 4, 1, 6), v => { v.y += 0.02 * sin(v.z * 9); }), v => mix('#2a3a4a', '#5a6a7a', 0.5 + 0.4 * sin(v.z * 30)), 0, [x, y + 0.53, 4.0]);
    for (const zz of [3.15, 3.32]) { A.add(new THREE.CylinderGeometry(0.06, 0.07, 0.42, 8), '#1a1a1a', 0, [x + (zz - 3.2) * 0.4, y + 0.21, zz]); A.add(new THREE.BoxGeometry(0.1, 0.08, 0.22), '#1a1a1a', 0, [x + (zz - 3.2) * 0.4, y + 0.04, zz + 0.06]); } }
  // windows: a glass pane with a cross of glazing bars in each side wall, weathered shutters folded back outside, a candle and foxgloves on the inner sill
  const W = C.win, wy = (W.y0 + W.y1) / 2, wzc = (W.z0 + W.z1) / 2, wh = W.y1 - W.y0, wwid = W.z1 - W.z0;
  for (const sx of [-1, 1]) {
    const xo = sx * C.w, xm = sx * (C.w - C.th / 2);
    A.addThin(new THREE.PlaneGeometry(wwid, wh), '#9adcd0', 0.25, [xm, wy, wzc], [0, PI / 2, 0]);
    A.add(new THREE.BoxGeometry(0.04, wh, 0.04), wood, 0, [xm, wy, wzc]); A.add(new THREE.BoxGeometry(0.04, 0.04, wwid), wood, 0, [xm, wy + 0.1, wzc]);
    for (const dzs of [-1, 1]) {
      const sg = new THREE.BoxGeometry(0.04, wh + 0.1, wwid / 2 + 0.04), ps = sg.attributes.position; for (let i = 0; i < ps.count; i++) ps.setX(i, ps.getX(i) + 0.006 * sin(ps.getY(i) * 60));
      A.add(sg, v => mix('#1e3a3a', '#4a7a72', 0.4 + 0.35 * sin(v.y * 45) + 0.25 * n3(v.x * 6, v.y * 6, v.z * 6)), 0, [xo + sx * 0.06, wy, wzc + dzs * (wwid / 2 + wwid / 4 + 0.05)], [0, dzs * sx * 0.25, 0]);
    }
    A.add(new THREE.BoxGeometry(0.22, 0.05, wwid + 0.3), v => mix('#6a6a64', '#9a9a90', 0.5 + 0.3 * n3(v.x * 9, v.y * 9, v.z * 9)), 0, [xo + sx * 0.06, W.y0 - 0.05, wzc]);
    foxClump(A, xo + sx * 0.12, W.y0 - 0.03, wzc - 0.15, 3, 0.4, 0.8, 0.08);
    candleCluster(A, sx * (xIn - 0.1), W.y0 + 0.002, wzc + 0.2, 2, BONE_WAX, { spread: 0.04, hmin: 0.06, hmax: 0.14 });
  }
  // a cross-beam and rafters under the slates, with a lantern and herbs hanging from it
  { const ye = C.eave - 0.08; A.add(new THREE.BoxGeometry(2 * C.w - 0.1, 0.16, 0.16), oak(65), 0, [0, ye, 4.1]); A.add(new THREE.BoxGeometry(2 * C.w - 0.1, 0.16, 0.16), oak(66), 0, [0, ye, 3.0]);
    seaLantern(A, -0.4, ye - 0.55, 4.1, 1.0, '#ffcf8a', { glow: 1.0 }); A.add(new THREE.CylinderGeometry(0.008, 0.008, 0.4, 4), ironCol, 0, [-0.4, ye - 0.25, 4.1]);
    for (let i = 0; i < 5; i++) herbBundle(A, 0.25 + i * 0.25, ye - 0.08, 3.0 + (i % 2) * 0.04, 0.3 + 0.1 * (i % 2), i % 2 ? '#5a7a3a' : '#7a6a3a', i === 2 ? 0.25 : 0); }
  // over the tower door: a rune stone floats, turning, a welcome
  runeOrbit(A, 0, y + 2.9, 3.3, 0.18, 2, 0.09, 0.5, '#8affd4', 61);
  // the door lantern on an iron bracket over the front door
  A.add(tube([V3(0, D.top + 0.55, zf + 0.01), V3(0, D.top + 0.7, zf + 0.25), V3(0, D.top + 0.62, zf + 0.45)], 0.018, 10, 5), ironCol, 0);
  seaLantern(A, 0, D.top + 0.05, zf + 0.45, 1.3, '#ffcf8a');
  A.add(new THREE.CylinderGeometry(0.1, 0.13, 0.32, 10), v => mix('#5a3a2a', '#8a5a40', 0.5 + 0.3 * n3(v.x * 9, v.y * 9, v.z * 9)), 0, [ch.x, ch.y1 + 0.14 + 0.16, ch.z]);
  // a wisp of smoke from the chimney: the keeper's fire is lit
  for (let i = 0; i < 7; i++) A.add(new THREE.SphereGeometry(0.08 + i * 0.035, 8, 6), '#8a9aa0', 0.05, [ch.x - 0.1 * i, ch.y1 + 0.5 + i * 0.3, ch.z - 0.05 * i * i]);
  // foxgloves round the front door: pots on the top step, clumps along the wall, and a garland arching over the door
  for (const sx of [-1, 1]) { foxPot(A, sx * 0.93, 0.45, 5.45, 1.2, 5); foxClump(A, sx * 1.5, YB, 5.25, 4, 0.75, 1.1, 0.15); foxClump(A, sx * 1.75, 0, 5.75, 5, 0.85, 1.2, 0.22); }
  for (let i = 0; i <= 12; i++) { const a = i / 12 * PI, px = -cos(a) * (D.w + 0.12), py = D.spring + sin(a) * (D.top - D.spring + 0.15); foxglove(A, px, py - 0.05, zf + 0.06, 0.12 + 0.06 * (i % 2), 0.6, [-cos(a) * 0.3, 0]); A.add(ell(0.06, 0.04, 0.04, 6, 4), '#2a4a2a', 0, [px, py, zf + 0.05]); }
}

// ------------------------------------------------------------------ outside: nets, oars, cask, the stair's foot, rocks, weed, foxgloves, spray
function OUTSIDE(A, M) {
  const C = M.cot, ST = M.stair, zf = C.zf, wood = v => mix('#2a2620', '#6a5a46', 0.5 + 0.35 * sin(v.x * 70 + n3(v.x * 5, v.y * 2, 1) * 3) + 0.2 * n3(v.x * 3, v.y * 9, v.z * 3));
  A.sec('door');
  // a net hung from pegs along the right wall of the cottage, with green glass floats
  net(A, V3(C.w + 0.05, C.eave - 0.25, zf - 0.6), V3(C.w + 0.05, C.eave - 0.15, 3.9), 1.6, 10, 8, [[0.2, 0.5, '#3ad8a0'], [0.55, 0.62, '#5ae0d8'], [0.8, 0.4, '#46c88a'], [0.38, 0.25, '#7ae8c8']]);
  for (const zz of [zf - 0.6, 3.9]) A.add(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6).rotateZ(PI / 2), wood, 0, [C.w + 0.1, C.eave - 0.22, zz]);
  // two oars leaning on the left wall, a cask with candles on the right, a coil of rope, a lobster pot
  for (const [z, a] of [[3.0, 0.16], [3.25, 0.1]]) { A.add(new THREE.CylinderGeometry(0.022, 0.026, 2.7, 8), wood, 0, [-C.w - 0.25, YB + 1.3, z], [0, 0, -a]); A.add(new THREE.BoxGeometry(0.03, 0.6, 0.16), wood, 0, [-C.w - 0.42, YB + 0.32, z], [0, 0, -a]); }
  { const x = C.w + 0.4, z = 4.3; A.add(new THREE.CylinderGeometry(0.26, 0.26, 0.7, 14), v => mix('#3a2c20', '#7a5a3a', 0.5 + 0.4 * sin(atan2(v.x - x, v.z - z) * 18)), 0, [x, YB + 0.35, z]); for (const yy of [0.1, 0.6]) A.add(new THREE.TorusGeometry(0.262, 0.014, 4, 20), ironCol, 0, [x, YB + yy, z], [PI / 2, 0, 0]);
    candleCluster(A, x, YB + 0.7, z, 3, SEA_WAX, { spread: 0.08, hmin: 0.08, hmax: 0.26 }); ropeCoil(A, x + 0.1, YB, z - 0.6, 0.2, 5, 0.02); }
  { const x = -C.w - 0.5, z = 4.4; for (let k = 0; k < 7; k++) { const a = k / 6 * PI; A.add(tube([V3(x - 0.3, YB + 0.02, z + cos(a) * 0.22), V3(x - 0.3, YB + 0.02 + sin(a) * 0.3, z + cos(a) * 0.22), V3(x + 0.3, YB + 0.02 + sin(a) * 0.3, z + cos(a) * 0.22)], 0.01, 6, 3), wood, 0); } A.add(new THREE.BoxGeometry(0.62, 0.03, 0.46), wood, 0, [x, YB + 0.015, z]); net(A, V3(x - 0.3, YB + 0.32, z - 0.05), V3(x + 0.3, YB + 0.32, z + 0.05), 0.25, 5, 3, []); }
  // the stair's foot: candles on the newel, sea pinks, and foxgloves climbing beside the first treads
  { const nth = ST.th0 - ST.dth * 1.0, nr = ST.rout - 0.25, nx = sin(nth) * nr, nz = cos(nth) * nr;
    candleCluster(A, nx, YB + 1.1, nz, 4, [BONE_WAX, SEA_WAX], { spread: 0.1, hmin: 0.07, hmax: 0.3 });
    seaPinks(A, nx + 0.3, YB, nz + 0.25, 5, 1.0); }
  // foxgloves round the terrace: in the strip between the stair and the edge, and against the tower's foot
  A.sec('foxgloves');
  for (let i = 0; i < 16; i++) { const a = (70 + i * 16.5) * DEG, r = 5.05 + 0.12 * sin(i * 2.1); foxClump(A, sin(a) * r, YB, cos(a) * r, 3 + (i % 3), 0.7 + 0.15 * (i % 2), 1.0, 0.15); }
  for (let i = 0; i < 6; i++) { const a = (-60 - i * 18) * DEG, r = 4.6; foxClump(A, sin(a) * r, YB, cos(a) * r, 4, 0.8, 1.1, 0.2); }

  A.sec('rocks');
  const rockCol = v => mix(mix('#14181c', '#505862', 0.45 + 0.5 * n3(v.x * 2.6, v.y * 2.6, v.z * 2.6) + 0.25 * n3(v.x * 9, v.y * 9, v.z * 9)), '#2a3a22', 0.5 * sst(0.1, 0.5, n3(v.x * 4 + 2, v.y * 4, v.z * 4)) * sst(0.6, 0.1, v.y));
  const rocks = [[150, 6.2, 0.9, 0.6], [-150, 6.1, 1.0, 0.7], [180, 6.3, 1.1, 0.85], [-118, 6.15, 0.7, 0.5], [118, 6.2, 0.75, 0.45], [205, 6.0, 0.8, 0.55], [-80, 6.15, 0.55, 0.35], [80, 6.2, 0.5, 0.3], [-40, 6.25, 0.45, 0.28], [40, 6.3, 0.4, 0.25], [-165, 6.0, 0.6, 0.5], [100, 6.1, 0.45, 0.4], [-100, 6.0, 0.5, 0.45], [60, 6.2, 0.4, 0.3]];
  for (const [a, r, s, h] of rocks) { const x = sin(a * DEG) * r, z = cos(a * DEG) * r, lim = 6.9 - s * 0.8, cx = max(-lim, min(lim, x)), cz = max(-lim, min(lim, z)); A.add(KIT.rock(s, h, s * 0.8, a, 2.2, 0.42, 18, 12), rockCol, 0, [cx, h * 0.3, cz], [0, a * DEG, 0]); wrack(A, cx, h * 0.75, cz, 8, 1.0); }
  kelp(A, [V3(-5.9, 0.05, 1.2), V3(-5.7, 0.2, 0.6), V3(-6.0, 0.1, -0.1), V3(-6.2, 0.02, -0.6)], 0.07);
  kelp(A, [V3(5.8, 0.02, -1.6), V3(5.9, 0.25, -2.2), V3(5.6, 0.3, -2.8), V3(5.2, 0.3, -3.6)], 0.06);
  for (let k = 0; k < 30; k++) { const a = A.R() * TAU, r = 5.6 * cos(PI / 10) + 0.1 + A.R() * 0.4; wrack(A, sin(a) * r, 0.02, cos(a) * r, 6, 0.9); }
  // the broken anchor on the rocks at the front left, its snapped arm beside it, a chain into the weed
  anchor(A, -4.6, 0.02, 4.2, 0.7, 1.15, 1.2, true);
  A.add(new THREE.TorusGeometry(0.5, 0.05, 8, 14, PI * 0.3), ironCol, 0, [-3.9, 0.06, 5.3], [PI / 2, 0, 0.6]);
  { const pts = [V3(-3.8, 0.5, 3.8), V3(-3.4, 0.08, 4.6), V3(-3.0, 0.05, 5.6)]; const cv = new THREE.CatmullRomCurve3(pts), L = cv.getLength(), nn = round(L / 0.05); for (let i = 0; i <= nn; i++) { const p = cv.getPointAt(i / nn); A.add(new THREE.TorusGeometry(0.025, 0.008, 4, 8), ironCol, 0, [p.x, p.y, p.z], [i % 2 ? PI / 2 : 0, 0.3 * i, 0]); } }
  driftLog(A, 4.3, 0.0, 4.7, 0.6, 1.9, 0.13); driftLog(A, -5.2, 0.0, -3.4, 2.1, 1.5, 0.1);
  plank(A, 2.4, 0, 6.2, 0.3, 1.0); plank(A, -6.0, 0.02, 2.1, 1.6, 0.8); plank(A, 3.8, 0.05, -5.0, 2.4, 1.2, 0.18);
  for (const [x, z] of [[-4.8, 3.0], [4.9, 2.7], [-2.6, 6.2], [3.6, -4.6], [-4.2, -4.4], [5.9, 0.6], [-6.0, 0.2], [2.6, 6.3]]) seaPinks(A, x, 0.02, z, 6, 1.1);
  for (const [x, z, s] of [[-0.9, 6.4, 1], [3.0, 5.9, 1.2], [-4.5, 1.6, 1.1]]) feather(A, x, 0.02, z, A.R() * 3, s);
  P.TOUCH.shells(A, [[0.9, 0.0, 6.3], [-2.9, 0.02, 6.0], [4.6, 0.02, 4.0]]);
  for (const [x, z, r] of [[2.0, 6.4, 0.4], [-1.6, 6.5, 0.3], [-5.9, -1.4, 0.35], [5.8, -1.0, 0.3]]) A.addThin(new THREE.CircleGeometry(r, 20).rotateX(-PI / 2).scale(1, 1, 0.6), '#1a2a30', 0.0, [x, 0.006, z]);
  // spray: flecks of foam caught on the windward side
  for (let k = 0; k < 220; k++) { const a = PI + (A.R() - 0.5) * 2.6, d = 5.6 + A.R() * 1.2, y = 0.1 + A.R() * A.R() * 3.2; const x = max(-6.9, min(6.9, sin(a) * d)), z = max(-6.9, min(6.9, cos(a) * d)), s = 0.01 + A.R() * 0.02;
    A.soup.tri(V3(x, y, z), V3(x + s, y + s * 0.5, z), V3(x + s * 0.3, y - s, z + s * 0.4), '#dceeee', 0.25); }
}

// ------------------------------------------------------------------ walk mode: arrive on the steps before the cottage door; one stop per floor
{
  const C18 = cos(PI / 10), Q = 0.95, R0 = 3.2, TH = 0.72;
  const apI = j => (R0 * C18 - TH) * pow(Q, j) * (1 + (Q - 1) * 0.4);   // the inner apothem a little above floor j
  const SOLID = [];
  const solid = (x0, y0, z0, x1, y1, z1) => SOLID.push([min(x0, x1), min(y0, y1), min(z0, z1), max(x0, x1), max(y0, y1), max(z0, z1)].map(v => +v.toFixed(2)));
  // a box on face k from radius r0 to r1, half-width hw (offset u along the face), as its bounding box
  const onFace = (k, r0, r1, hw, y0, y1, u = 0) => { const xs = [], zs = []; for (const r of [r0, r1]) for (const s of [-hw, hw]) { const [x, z] = fp(k, r, u + s); xs.push(x); zs.push(z); } solid(min(...xs), y0, min(...zs), max(...xs), y1, max(...zs)); };
  const round_ = (x, z, r, y0, y1) => solid(x - r, y0, z - r, x + r, y1, z + r);
  // the kitchen: hearth, cauldron, worktable, barrel
  { const y = FL[0], a = apI(0); onFace(3, a - 0.62, a, 0.8, y, y + 1.5); const [cx, cz] = fp(3, a - 1.15); round_(cx, cz, 0.45, y, y + 0.95); onFace(6, a - 0.73, a - 0.11, 0.63, y, y + 0.9); const [bx, bz] = fp(1, a - 0.4); round_(bx, bz, 0.3, y, y + 0.8); }
  // the library: the chart desk and the globe
  { const y = FL[1], a = apI(1); solid(-0.66, y, -0.23, 0.66, y + 0.82, 0.53); const [gx, gz] = fp(6, a - 0.6, 0.15); round_(gx, gz, 0.22, y, y + 1.3); }
  // the bedchamber: the bed and the chest at its foot, the wardrobe
  { const y = FL[2], a = apI(2); onFace(1, -0.5, a, 0.56, y, y + 2.2); onFace(5, a - 0.6, a, 0.5, y, y + 2.0); }
  // the scrying room: the basin's pedestal; the workshop: the orrery's foot and the bench; the lantern: the lens
  round_(0, 0, 0.45, FL[3], FL[3] + 0.9);
  { const y = FL[4], a = apI(4); round_(0, 0, 0.4, y, y + 1.1); onFace(2, a - 0.69, a - 0.07, 0.65, y, y + 0.9, 0.2); }
  round_(0, 0, 0.5, YT, YT + 1.0);
  // the cottage: the settle along the left wall
  solid(-1.6, YB, 3.4, -1.15, YB + 1.1, 4.6);
  const ang = (dx, dz) => +atan2(-dx, -dz).toFixed(3);   // yaw that looks along (dx, dz)
  LOOK.walk = {
    start: [0, 0.15, 6.05, 0],
    floors: [
      { name: "Keeper's porch", at: [0.1, YB, 4.25, 0] },
      { name: 'Brine kitchen', at: [-1.14, FL[0], 0.37, ang(0.95, -0.31)] },
      { name: 'Library of tides', at: [-0.4, FL[1], -1.2, PI] },
      { name: 'Bedchamber', at: [-0.71, FL[2], -0.97, ang(0.6, 0.8)] },
      { name: 'Storm-scrying room', at: [-1.5, FL[3], 0.0, ang(0.98, -0.18)] },
      { name: 'Orrery workshop', at: [0, FL[4], 1.5, 0] },
      { name: 'Gallery', at: [+(sin(144 * DEG) * 3.0).toFixed(2), YT, +(cos(144 * DEG) * 3.0).toFixed(2), ang(0.81, 0.59)] },
      { name: 'Lantern room', at: [0.77, YT, 0.64, ang(-0.77, -0.64)] },
    ],
    solid: SOLID,
  };
}
