// A09 · The Midnight Rookery (Northwood). Creepy: ember-orange candlelight inside iron cages, deep shadow, and one cold
// moonbeam falling through the star cut in the obelisk onto the table.
// The stone (bake/rookery.js): a black slate obelisk with a ten-pointed star cut through it, on a ten-sided plinth,
// over a low slab table, on a two-step dais; claw marks gouged everywhere. Here: iron hooks on the obelisk holding
// hanging cages with pine-resin candles, two iron gibbet posts with more cages, ravens (on the cages, the table, the
// plinth), a row of little bird skulls, raven feathers, black candles, a twig nest with a single black egg, the dust in
// the moonbeam, the game's horned skull, roots and dead pines round the clearing.
import { KIT, P, V3, THREE, tube, lathe, ell, warp, TAU, DEG, WAX, IRON, metalFn, mix, n3, sst, candleCluster, R2, pick } from '../dress/common.js';
const { sin, cos, PI, abs, hypot, sqrt, atan2, max, min } = Math;

const BLACK_WAX = ['#07070a', '#3a3642'], RESIN = ['#5a2606', '#e8a040'], BONE = ['#a89c84', '#ece2cc'];
const ironCol = v => mix('#0c0b0e', '#3a3438', 0.5 + 0.5 * n3(v.x * 30, v.y * 30, v.z * 30));
const rustCol = v => mix(ironCol(v), '#5a2e16', 0.35 * sst(0.2, 0.7, n3(v.x * 11 + 3, v.y * 11, v.z * 11)));

export const LOOK = {
  name: 'The Midnight Rookery', land: 'Northwood', mood: 'Creepy', seed: 91,
  pals: [
    { dark: '#08090b', light: '#4a5058', metal: '#9a6a44', moss: '#243426', glow: '#9cb8ff' },   // black slate, dull copper, cold moon-blue carvings
    { dark: '#0a0a0c', light: '#50545a', metal: '#9a6a44', moss: '#243426', glow: '#ff7428' },   // the table: its claw marks glow like embers
  ],
  glowGain: 0.9, self: 0.12,
  candle: { color: '#ff6a1c', n: 11, dist: 3.6, k: 0.5 },
  lights: [
    { p: [0, 3.3, -0.4], c: '#9cb8ff', i: 1.4, d: 3.2 },        // the moonbeam leaving the star
    { p: [0.05, 1.45, 0.42], c: '#a8c4ff', i: 1.0, d: 2.2 },    // where it falls on the table
    { p: [0, 3.3, -1.7], c: '#7c98ff', i: 1.3, d: 2.6 },        // behind the star (the cut's walls and the back)
  ],
  sky: { hemi: '#1c2436', hemiI: 0.55, ground: '#060708', moon: '#8aa2ff', moonI: 1.05, fog: '#0c1118', top: '#020306', horizon: '#141b26', grass: '#0e130e', grass2: '#161416', dayGrass: '#4a5a3a', dayGrass2: '#5a5a48' },
  view: { target: [0, 2.05, -0.1], close: [18, 11, 8.4], far: [26, 17, 13.0], fov: 40 },
};

// ------------------------------------------------------------------ this altar's own things
function chain(A, pts, r = 0.022) {
  const cv = new THREE.CatmullRomCurve3(pts), L = cv.getLength(), n = max(2, Math.round(L / (r * 1.55)));
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), X = V3(1, 0, 0), m = new THREE.Matrix4();
  for (let i = 0; i <= n; i++) { const u = i / n, p = cv.getPointAt(u), tg = cv.getTangentAt(u), g = new THREE.TorusGeometry(r * 0.62, r * 0.2, 4, 8).scale(1.45, 1, 1);
    q.setFromUnitVectors(X, tg); q2.setFromAxisAngle(X, (i % 2) * PI / 2); q.multiply(q2); m.compose(p, q, V3(1, 1, 1)); g.applyMatrix4(m); A.add(g, rustCol, 0); }
}
// an iron cage hung from `top`: a ring to hang by, a dome of bars, eight bulging bars, a floor; a resin candle inside
function cage(A, x, y, z, s = 1, o = {}) {
  const H = 0.34 * s, R = 0.11 * s, y1 = y - 0.05 * s, y0 = y1 - H;
  A.add(new THREE.TorusGeometry(0.025 * s, 0.006 * s, 5, 12), ironCol, 0, [x, y - 0.02 * s, z], [0, o.yaw || 0, 0]);
  A.add(lathe([[0.001, 0], [R * 1.08, 0], [R * 1.1, 0.012 * s], [R * 0.9, 0.02 * s], [0.001, 0.02 * s]], 16), ironCol, 0, [x, y0, z]);
  for (const yy of [y0 + 0.02 * s, y0 + H * 0.55, y1 - 0.02 * s]) A.add(new THREE.TorusGeometry(R * (yy > y0 + H * 0.5 && yy < y1 - 0.03 ? 1.08 : 1.0), 0.005 * s, 4, 20), rustCol, 0, [x, yy, z], [PI / 2, 0, 0]);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + (o.yaw || 0), pts = []; for (let i = 0; i <= 6; i++) { const u = i / 6, rr = R * (1 + 0.1 * sin(u * PI)); pts.push(V3(x + cos(a) * rr, y0 + 0.02 * s + u * (H - 0.04 * s), z + sin(a) * rr)); }
    pts.push(V3(x + cos(a) * R * 0.6, y1 + 0.03 * s, z + sin(a) * R * 0.6), V3(x + cos(a) * 0.01, y1 + 0.045 * s, z + sin(a) * 0.01)); A.add(KIT.wire(pts, 0.0045 * s, '#1a161a', 0, 14, 4), rustCol); }
  // a little door hanging open on one side
  if (o.door) { const a = o.door; A.add(new THREE.BoxGeometry(0.004 * s, H * 0.55, R * 0.9), rustCol, 0, [x + cos(a) * R * 1.35, y0 + H * 0.4, z + sin(a) * R * 1.35], [0, -a + 0.9, 0]); }
  let fl = null;
  if (o.candle !== false) { const h = (o.h || 0.12) * s; KIT.candle(A, x, y0 + 0.02 * s, z, h, 0.026 * s, RESIN, { drips: 5, smoke: o.smoke || 0 }); fl = [x, y0 + 0.02 * s + h, z];
    // amber resin dripped down onto the floor of the cage
    for (let k = 0; k < 4; k++) { const a = A.R() * TAU, d = 0.03 + 0.05 * A.R(); A.add(ell(0.012 * s, 0.004 * s, 0.012 * s, 8, 4), '#c8781a', 0.35, [x + cos(a) * d, y0 + 0.021 * s, z + sin(a) * d]); } }
  if (o.bone) { birdSkull(A, x + 0.03 * s, y0 + 0.02 * s, z + 0.02, 0.8 * s, 1.2); }
  return { top: V3(x, y1 + 0.045 * s, z), bottom: y0, flame: fl };
}
// an iron hook out of the obelisk: from p0 (on the stone) out along dx (±1), curling up at the tip
function hook(A, p0, dx, dz = 0.1) {
  const pts = [p0, V3(p0.x, p0.y, p0.z + dz), V3(p0.x + dx * 0.2, p0.y + 0.03, p0.z + dz + 0.02), V3(p0.x + dx * 0.32, p0.y + 0.0, p0.z + dz + 0.02), V3(p0.x + dx * 0.36, p0.y + 0.07, p0.z + dz + 0.02), V3(p0.x + dx * 0.33, p0.y + 0.12, p0.z + dz + 0.02)];
  A.add(tube(pts, u => 0.014 * (1 - 0.5 * u), 30, 6), rustCol, 0);
  A.add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 10).rotateX(PI / 2), ironCol, 0, [p0.x, p0.y, p0.z + 0.01]);
  return V3(p0.x + dx * 0.32, p0.y - 0.005, p0.z + dz + 0.02);
}
// a raven: glossy black, blue-violet sheen, amber eyes that catch the candlelight
function raven(A, x, y, z, yaw = 0, s = 1, o = {}) {
  const G = [], col = v => mix('#050508', '#2c2e48', 0.25 + 0.35 * sst(0.3, 1, n3(v.x * 40, v.y * 40, v.z * 40)));
  const ca = cos(yaw), sa = sin(yaw), W = (lx, ly, lz) => [x + (lx * ca + lz * sa) * s, y + ly * s, z + (-lx * sa + lz * ca) * s];
  const pitch = o.peck ? 0.7 : -0.35, hy = o.peck ? 0.07 : 0.19, hz = o.peck ? 0.14 : 0.1;
  A.add(ell(0.065 * s, 0.07 * s, 0.13 * s, 12, 10).rotateX(pitch * 0.6).rotateY(yaw), col, 0, W(0, 0.1, 0));
  A.add(ell(0.042 * s, 0.042 * s, 0.05 * s, 10, 8).rotateY(yaw), col, 0, W(0, hy, hz));
  A.add(new THREE.ConeGeometry(0.016 * s, 0.075 * s, 6).rotateX(PI / 2 + (o.peck ? 0.9 : 0.1)).rotateY(yaw), '#121216', 0, W(0, hy - 0.01, hz + 0.075 - (o.peck ? 0.02 : 0)));
  for (const sx of [-1, 1]) {
    A.add(ell(0.016 * s, 0.055 * s, 0.13 * s, 8, 6).rotateX(pitch * 0.6 - 0.1).rotateY(yaw), col, 0, W(sx * 0.055, 0.115, -0.03));
    A.add(new THREE.SphereGeometry(0.008 * s, 6, 4), '#ffa83a', 0.9, W(sx * 0.03, hy + 0.012, hz + 0.028));
    A.add(KIT.wire([V3(...W(sx * 0.025, 0.05, 0.0)), V3(...W(sx * 0.03, 0.0, 0.02))], 0.004 * s, '#1a1612', 0, 3, 3), null);
    for (const t of [-0.4, 0, 0.4]) A.add(KIT.wire([V3(...W(sx * 0.03, 0.002, 0.02)), V3(...W(sx * 0.03 + sin(t) * 0.04, 0.002, 0.02 + cos(t) * 0.04))], 0.0025 * s, '#1a1612', 0, 2, 3), null);
  }
  A.add(new THREE.ConeGeometry(0.05 * s, 0.16 * s, 4).scale(1, 1, 0.3).rotateX(-PI / 2 - 0.25 + (o.peck ? 0.5 : 0)).rotateY(yaw), col, 0, W(0, 0.09 + (o.peck ? 0.06 : 0), -0.18));
}
// a little bird skull: round braincase, long beak, dark sockets
function birdSkull(A, x, y, z, s = 1, yaw = 0) {
  const ca = cos(yaw), sa = sin(yaw), W = (lx, ly, lz) => [x + (lx * ca + lz * sa) * s, y + ly * s, z + (-lx * sa + lz * ca) * s], bc = v => mix(BONE[0], BONE[1], 0.5 + 0.4 * n3(v.x * 90, v.y * 90, v.z * 90));
  A.add(ell(0.018 * s, 0.016 * s, 0.022 * s, 10, 8).rotateY(yaw), bc, 0.04, W(0, 0.016, 0));
  A.add(new THREE.ConeGeometry(0.008 * s, 0.05 * s, 6).rotateX(PI / 2 + 0.15).rotateY(yaw), bc, 0.04, W(0, 0.011, 0.04));
  for (const sx of [-1, 1]) A.add(new THREE.SphereGeometry(0.0065 * s, 6, 4), '#0a0806', 0, W(sx * 0.012, 0.02, 0.012));
}
// a raven's feather: black with a blue sheen, lying on a surface (or stuck upright with `up`)
function feather(A, x, y, z, yaw = 0, s = 1, up = 0) {
  const g = new THREE.PlaneGeometry(0.05 * s, 0.26 * s, 1, 6); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const yy = p.getY(i) / (0.13 * s); p.setX(i, p.getX(i) * (1 - sst(-0.7, 1, yy) * 0.7) + 0.012 * s * yy * yy); p.setZ(i, 0.01 * s * (1 - yy * yy)); }
  g.rotateX(-PI / 2 + up); g.rotateY(yaw); g.computeVertexNormals();
  A.addThin(g, v => [mix('#040406', '#30345a', sst(0.2, 0.9, n3(v.x * 60, v.y * 60, v.z * 60))), 0], 0, [x, y + 0.006 + (up ? 0.11 * s * sin(up) : 0), z]);
}
// a nest of twigs with a single black egg
function nest(A, x, y, z, R = 0.14) {
  A.add(lathe([[0.001, 0], [R * 0.7, 0.005], [R * 0.95, 0.04], [R * 0.75, 0.05], [R * 0.4, 0.03], [0.001, 0.025]], 18), '#3a2c1e', 0, [x, y, z]);
  for (let k = 0; k < 70; k++) { const a = A.R() * TAU, b = a + (A.R() - 0.5) * 1.6, r1 = R * (0.75 + 0.3 * A.R()), r2 = R * (0.75 + 0.3 * A.R()), h1 = 0.01 + 0.05 * A.R(), h2 = 0.01 + 0.05 * A.R();
    A.add(KIT.wire([V3(x + cos(a) * r1, y + h1, z + sin(a) * r1), V3(x + cos((a + b) / 2) * R * 1.05, y + (h1 + h2) / 2 + 0.01, z + sin((a + b) / 2) * R * 1.05), V3(x + cos(b) * r2, y + h2, z + sin(b) * r2)], 0.0028, mix('#4a3a28', '#9a8262', A.R()), 0, 4, 3), null); }
  A.add(ell(0.034, 0.045, 0.034, 14, 10), v => mix('#020204', '#24263a', sst(0.6, 1.0, v.y - y > 0.07 ? 1 : 0) + 0.2 * n3(v.x * 80, v.y * 80, v.z * 80)), 0.02, [x, y + 0.06, z], [0.25, 0, 0.15]);
  feather(A, x + R * 0.9, y + 0.04, z - 0.02, 0.6, 0.7, 0.5);
}
// a dead pine: a bare grey-black trunk with a few broken limbs
function snag(A, x, z, h, seed) {
  const pal = { pal: ['#060507', '#1a1618', '#322c2e'] }, la = A.R() * TAU, lean = 0.15 + 0.25 * A.R(), lx = cos(la) * lean, lz = sin(la) * lean;
  const pts = [V3(x, -0.15, z), V3(x + lx * 0.2 + 0.06, h * 0.3, z + lz * 0.2), V3(x + lx * 0.55 - 0.08, h * 0.62, z + lz * 0.55 + 0.05), V3(x + lx, h, z + lz)], cv = new THREE.CatmullRomCurve3(pts);
  KIT.bough(A, pts, u => 0.24 * (1 - u * 0.88) * (1 + 0.6 * max(0, 0.15 - u) / 0.15) + 0.015, seed, 34, 8, pal);
  for (let k = 0; k < 9; k++) { const u = 0.3 + k * 0.075 + 0.03 * A.R(), a = k * 2.3 + A.R(), p = cv.getPointAt(u), L = (1 - u) * 1.8 + 0.25, dn = A.R() < 0.5 ? -0.35 : 0.25;
    const q1 = V3(p.x + cos(a) * L * 0.45, p.y + L * dn * 0.4, p.z + sin(a) * L * 0.45), q2 = V3(p.x + cos(a + 0.3) * L, p.y + L * dn, p.z + sin(a + 0.3) * L);
    KIT.bough(A, [p, q1, q2], v => 0.05 * (1 - u * 0.6) * (1 - v * 0.85), seed + k * 7, 10, 5, pal);
    if (A.R() < 0.5) KIT.bough(A, [q1, V3(q1.x + (A.R() - 0.5) * 0.4, q1.y + 0.25, q1.z + (A.R() - 0.5) * 0.4)], v => 0.015 * (1 - v * 0.8), seed + k, 5, 4, pal); }
  P.roots(A, x, 0, z, 0.2, 5, 0.9, 0.06, seed);
}

export function dress(A, M) {
  const fl = M.floorY, ob = M.ob, tb = M.table, ty = tb.y;
  // ---------------------------------------------------------------- the obelisk: hooks and hanging cages, the moonbeam
  A.sec('obelisk');
  ob.hooks.forEach(([hx, hy], i) => {
    const sx = Math.sign(hx), tip = hook(A, V3(hx - sx * 0.06, hy, ob.front), sx, 0.08);
    const L = 0.12 + 0.08 * (i % 2); chain(A, [tip, V3(tip.x, tip.y - L * 0.5, tip.z), V3(tip.x, tip.y - L, tip.z)], 0.02);
    const c = cage(A, tip.x, tip.y - L, tip.z, 1.0, { yaw: i * 0.4, smoke: i === 0 ? 1.6 : 0, door: i === 3 ? 0.8 : 0, bone: i === 2 });
    if (i === 1) raven(A, c.top.x - 0.01, c.top.y - 0.005, c.top.z, -1.2, 0.95);
  });
  // dust caught in the moonbeam, from the star down to the table
  { const a = V3(0, ob.star[1], ob.front + 0.02), b = V3(0.05, ty + 0.02, tb.z - 0.05);
    for (let k = 0; k < 260; k++) { const u = A.R(), p = a.clone().lerp(b, u), r = (0.06 + 0.22 * u) * sqrt(A.R()), th = A.R() * TAU;
      A.add(new THREE.OctahedronGeometry(0.004 + 0.005 * A.R(), 0), '#d0dcff', 1.4 + 1.2 * A.R(), [p.x + cos(th) * r, p.y + sin(th) * r * 0.6, p.z + sin(th) * r * 0.5]); }
    // where it lands: a ten-pointed star of cold light on the table, the nest in its middle
    const st = new THREE.Shape(); for (let k = 0; k <= 20; k++) { const a2 = k / 20 * TAU + PI / 2, rr = k % 2 ? 0.13 : 0.3; k ? st.lineTo(cos(a2) * rr, sin(a2) * rr * 1.25) : st.moveTo(cos(a2) * rr, sin(a2) * rr * 1.25); }
    A.add(new THREE.ShapeGeometry(st).rotateX(-PI / 2), '#5c74b8', 0.3, [b.x, ty + 0.0025, b.z + 0.02]); }
  // black candles round the obelisk's foot, on the plinth
  for (const [a, n] of [[-50, 3], [50, 3], [-128, 2], [128, 2]]) { const r = (M.plinth.R + M.plinth.R0) / 2 + 0.02, x = sin(a * DEG) * r, z = ob.z + cos(a * DEG) * r; candleCluster(A, x, M.plinth.y0, z, n, BLACK_WAX, { spread: 0.05, hmin: 0.1, hmax: 0.3 }); }
  for (let k = 0; k < 5; k++) birdSkull(A, -0.36 + k * 0.18, M.plinth.y, ob.front + 0.14, 1.7, (A.R() - 0.5) * 0.4);
  raven(A, 0.62, M.plinth.y, ob.z + 0.45, 0.9, 1.05);

  // ---------------------------------------------------------------- the table
  A.sec('table');
  nest(A, 0.05, ty, tb.z - 0.03, 0.17);
  // the row of little bird skulls along the front edge
  for (let k = 0; k < 9; k++) birdSkull(A, -0.72 + k * 0.18, ty, tb.z + tb.d / 2 - 0.09, 1.9, (A.R() - 0.5) * 0.3);
  candleCluster(A, -0.72, ty, tb.z - 0.24, 4, BLACK_WAX, { spread: 0.09, hmin: 0.1, hmax: 0.42, smoke: 2.0 });
  candleCluster(A, 0.74, ty, tb.z - 0.26, 3, BLACK_WAX, { spread: 0.07, hmin: 0.1, hmax: 0.3 });
  { const px = 0.78, pz = tb.z + 0.12; A.add(lathe([[0.001, 0], [0.06, 0], [0.06, 0.012], [0.015, 0.02], [0.001, 0.02]], 10), ironCol, 0, [px, ty, pz]);
    A.add(tube([V3(px, ty, pz), V3(px, ty + 0.55, pz), V3(px - 0.08, ty + 0.62, pz), V3(px - 0.2, ty + 0.6, pz)], 0.009, 20, 5), rustCol, 0);
    chain(A, [V3(px - 0.2, ty + 0.6, pz), V3(px - 0.2, ty + 0.5, pz)], 0.016); cage(A, px - 0.2, ty + 0.5, pz, 0.75, { h: 0.1, door: 2.5 }); }
  raven(A, -0.42, ty, tb.z + 0.05, 0.6, 1.0, { peck: true });
  for (const [x, z, a] of [[-0.2, 0.2, 0.4], [0.28, -0.25, 2.1], [0.76, 0.1, -0.6], [-0.58, -0.1, 1.9]]) feather(A, x, ty, tb.z + z, a, 0.9);

  // ---------------------------------------------------------------- the gibbets, the dais
  A.sec('dais');
  for (const sx of [-1, 1]) {
    const x = sx * 2.85, z = 0.25, top = 2.75;
    A.add(new THREE.CylinderGeometry(0.035, 0.05, top, 8), ironCol, 0, [x, top / 2, z]);
    A.add(lathe([[0.001, 0], [0.12, 0], [0.12, 0.05], [0.06, 0.08], [0.001, 0.08]], 10), ironCol, 0, [x, 0, z]);
    const arm = [V3(x, top - 0.05, z), V3(x - sx * 0.3, top + 0.02, z), V3(x - sx * 0.62, top - 0.04, z)];
    A.add(tube(arm, 0.02, 16, 6), rustCol, 0); A.add(tube([V3(x, top - 0.45, z), V3(x - sx * 0.3, top - 0.12, z)], 0.012, 8, 5), rustCol, 0);
    A.add(new THREE.ConeGeometry(0.04, 0.12, 6), ironCol, 0, [x, top + 0.04, z]);
    chain(A, [V3(x - sx * 0.6, top - 0.06, z), V3(x - sx * 0.6, top - 0.35, z), V3(x - sx * 0.6, top - 0.6, z)], 0.024);
    cage(A, x - sx * 0.6, top - 0.6, z, 1.25, { yaw: sx, door: sx > 0 ? 2.2 : 0, bone: sx < 0 });
    raven(A, x - sx * 0.3, top + 0.04, z, -sx * 1.4 + (sx < 0 ? 0.3 : -0.5), 1.1);
  }
  // black candles in iron dishes round the step
  for (let k = -6; k <= 6; k++) { if (A.R() < 0.3 || abs(k) < 1) continue; const a = k * 10 * DEG + (A.R() - 0.5) * 0.05, r = 2.33, x = sin(a) * r, z = cos(a) * r;
    A.add(lathe([[0.001, 0], [0.05, 0], [0.058, 0.012], [0.052, 0.016], [0.035, 0.008], [0.001, 0.008]], 12), ironCol, 0, [x, M.stepY, z]); KIT.candle(A, x, M.stepY + 0.008, z, 0.07 + A.R() * 0.12, 0.022, BLACK_WAX, { drips: 4 }); }
  KIT.placeSkull(A, -1.55, fl, 0.15, 0.62, 0.7);
  raven(A, 1.25, fl, 0.95, -0.7, 1.0, { peck: true }); raven(A, -0.66, M.plinth.y, ob.z + 0.4, -0.6, 0.95); raven(A, 1.9, M.stepY, 1.05, 2.4, 1.05);
  for (const [x, z, a] of [[-1.2, -2.9, 0.4], [-0.8, -3.1, 2.2], [1.4, -3.0, -1.0]]) raven(A, x, 0, z, a, 1.1, { peck: a > 1 });
  for (let k = 0; k < 18; k++) { const a = A.R() * TAU, d = 0.9 + A.R() * 1.0, x = sin(a) * d, z = cos(a) * d; if (abs(x) < 1.0 && z > -0.1 && z < 1.0) continue; feather(A, x, fl, z, A.R() * TAU, 0.8 + A.R() * 0.4); }
  for (let k = 0; k < 6; k++) { const a = A.R() * TAU, d = 1.3 + A.R() * 0.6; birdSkull(A, sin(a) * d, fl, cos(a) * d, 1.6, A.R() * TAU); }

  // ---------------------------------------------------------------- the clearing: dead pines, roots, needles, ferns
  A.sec('ground');
  for (const [a, r, h] of [[145, 4.4, 4.6], [-140, 4.8, 5.4], [105, 5.6, 3.8], [-92, 5.2, 4.4], [178, 6.0, 6.2], [-175, 7.2, 5.0], [128, 7.4, 5.6]]) snag(A, sin(a * DEG) * r, cos(a * DEG) * r, h, ((a + 400) | 0) % 50);
  
  P.roots(A, 0, 0, 0, 2.5, 9, 1.6, 0.06, 5);
  for (let k = 0; k < 140; k++) { const a = A.R() * TAU, d = 2.7 + A.R() * 3.4, x = sin(a) * d, z = cos(a) * d;
    for (let j = 0; j < 4; j++) { const b = A.R() * TAU, L = 0.08 + A.R() * 0.18; A.soup.tri(V3(x + cos(b) * 0.012, 0, z + sin(b) * 0.012), V3(x - cos(b) * 0.012, 0, z - sin(b) * 0.012), V3(x + cos(b + 0.6) * L * 0.6, L, z + sin(b + 0.6) * L * 0.6), mix('#1c2418', '#4a4a32', A.R())); } }
  for (const [a, r] of [[35, 3.1], [-40, 3.3], [125, 3.0], [-120, 3.2], [75, 3.6], [-70, 3.5]]) KIT.fern(A, sin(a * DEG) * r, 0, cos(a * DEG) * r, 0.9, '#203a26');
  for (let k = 0; k < 14; k++) { const a = A.R() * TAU, d = 2.8 + A.R() * 2.0; feather(A, sin(a) * d, 0, cos(a) * d, A.R() * TAU, 1.0); }
  for (const [x, z, s] of [[2.6, 1.8, 0.35], [-2.9, 1.4, 0.3], [3.1, -1.6, 0.45], [-3.2, -1.9, 0.5]]) A.add(KIT.rock(s, s * 0.55, s * 0.8, x * 3, 2.4, 0.3), v => mix('#0c0d10', '#3a3e44', 0.5 + 0.5 * n3(v.x * 3, v.y * 3, v.z * 3)), 0, [x, s * 0.15, z]);
}
