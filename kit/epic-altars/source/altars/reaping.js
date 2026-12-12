// A06 · The Reaping Hearth (Harvest Downs). Warm, turning uneasy: amber candlelight and a low hearth fire on the
// millstone, a cold blue sky behind. The stone (bake/reaping.js): a threshing floor, a millstone table with a fire-hollow,
// a millstone "sun" on edge behind it, four staddle stones. Here: the hearth fire, two scythes crossed on a wooden frame
// over the sun-stone with sickles hung on its posts and a corn dolly from its beam, wheat sheaves, a stoneware crock, a
// loaf and apples, red poppies, a faceless straw figure sitting at the table, candles, a stubble field with stooks and a
// lonely straw man on a pole out in it.
import { KIT, P, V3, THREE, tube, lathe, ell, warp, TAU, DEG, WAX, GOLD, BRASS, IRON, metalFn, mix, n3, sst, candleCluster, dishCandle, R2, pick } from '../dress/common.js';
const { sin, cos, PI, hypot, abs, atan2, sqrt, min, max } = Math;

export const LOOK = {
  name: 'The Reaping Hearth', land: 'Harvest Downs', mood: 'Warm, turning uneasy', seed: 61,
  pal: { dark: '#5a4836', light: '#f0e2c6', metal: '#d8a850', moss: '#6c7438', glow: '#ff9840' },
  glowGain: 0.85, self: 0.2,
  candle: { color: '#ffa04c', n: 5, dist: 6, k: 0.42 },
  lights: [
    { p: [0, 1.35, 0.05], c: '#ff7a26', i: 3.4, d: 7, flick: 0.22 },     // the hearth fire
    { p: [0, 1.66, -1.05], c: '#ffb050', i: 0.8, d: 3.2, flick: 0.08 },   // the harvest sun's brass star
    { p: [-1.45, 1.25, 1.1], c: '#ff9a40', i: 0.5, d: 2.6, flick: 0.1 },  // warm on the straw figure
  ],
  sky: { hemi: '#4c6aa8', hemiI: 0.72, moonI: 1.15, ground: '#2a2014', moon: '#9ab4ff', fog: '#22324e', top: '#040814', horizon: '#34507a', grass: '#5a4a24', grass2: '#7a5e2c', dayGrass: '#a89048', dayGrass2: '#c8a85a' },
  view: { target: [0, 1.35, -0.1], close: [18, 10, 8.4], far: [30, 16, 13.5], fov: 40 },
};

// ------------------------------------------------------------------ colours
const STRAW = ['#8a6428', '#e8c878'];
const strawFn = (k = 0) => v => mix(STRAW[0], STRAW[1], 0.55 + 0.3 * n3(v.x * 70 + k, v.y * 9, v.z * 70) + 0.15 * sin((v.x + v.z) * 260 + v.y * 20));
const woodFn = (k = 0) => v => mix('#3a2414', '#8a6038', 0.45 + 0.35 * n3(v.x * 5 + k, v.y * 38, v.z * 5) + 0.15 * n3(v.x * 40, v.y * 4 + k, v.z * 40));
const TWINE = '#7a5a34';
const steelFn = (hi = 0.5) => v => mix('#2c2c34', '#b8bcc8', hi + 0.25 * n3(v.x * 30, v.y * 30, v.z * 30));

// ------------------------------------------------------------------ harvest things
// a sheaf of wheat standing at (x, y, z): stalks gathered at a twine band and fanned out above it, ears at the tops
function sheaf(A, x, y, z, h = 0.55, n = 34, o = {}) {
  const tie = y + h * (o.tie ?? 0.38), lean = o.lean || [0, 0], fan = o.fan ?? 0.12, foot = o.foot ?? 0.07;
  for (let k = 0; k < n; k++) {
    const a = A.R() * TAU, r = sqrt(A.R()), b = V3(x + cos(a) * r * foot, y, z + sin(a) * r * foot), m = V3(x + cos(a) * r * 0.035 + lean[0] * 0.4, tie, z + sin(a) * r * 0.035 + lean[1] * 0.4);
    const tp = V3(x + cos(a) * r * fan + lean[0], y + h * (0.92 + 0.12 * A.R()), z + sin(a) * r * fan + lean[1]);
    A.add(KIT.wire([b, m, tp], 0.0032, mix('#b08a40', '#dcc070', A.R()), 0, 4, 3), null);
    const d = tp.clone().sub(m).normalize(), ear = ell(0.009, 0.038, 0.009, 5, 4);
    A.add(ear, v => mix('#b89040', '#f0d888', 0.5 + 0.5 * sin(v.y * 160)), 0, [tp.x + d.x * 0.03, tp.y + d.y * 0.03, tp.z + d.z * 0.03], [atan2(d.z, d.y) * 0.8, 0, -atan2(d.x, d.y) * 0.8]);
    if (A.R() < 0.6) A.soup.tri(V3(tp.x, tp.y + 0.02, tp.z), V3(tp.x + d.x * 0.08 + 0.003, tp.y + 0.09, tp.z + d.z * 0.08), V3(tp.x + d.x * 0.08 - 0.003, tp.y + 0.09, tp.z + d.z * 0.08 + 0.003), '#e8d090');
  }
  A.add(new THREE.TorusGeometry(0.05, 0.009, 5, 18), TWINE, 0, [x + lean[0] * 0.4, tie, z + lean[1] * 0.4], [PI / 2, 0, 0]);
  A.add(new THREE.TorusGeometry(0.052, 0.006, 5, 18), TWINE, 0, [x + lean[0] * 0.42, tie + 0.03, z + lean[1] * 0.42], [PI / 2, 0, 0]);
}
// a sheaf lying on its side: stalks along `yaw`
function lyingSheaf(A, x, y, z, yaw, L = 0.5, n = 26) {
  const dx = cos(yaw), dz = -sin(yaw);
  for (let k = 0; k < n; k++) {
    const sp = (A.R() - 0.5) * 0.08, up = A.R() * 0.06, px = -dz * sp, pz = dx * sp;
    const b = V3(x - dx * L * 0.5 + px, y + 0.01 + up * 0.5, z - dz * L * 0.5 + pz), m = V3(x + px * 0.4, y + 0.02 + up * 0.5, z + pz * 0.4), tp = V3(x + dx * L * 0.45 + px * 2.2, y + 0.015 + up, z + dz * L * 0.45 + pz * 2.2);
    A.add(KIT.wire([b, m, tp], 0.003, mix('#b08a40', '#dcc070', A.R()), 0, 4, 3), null);
    A.add(ell(0.009, 0.009, 0.036, 5, 4), v => mix('#b89040', '#f0d888', 0.5 + 0.5 * sin(v.z * 160)), 0, [tp.x + dx * 0.03, tp.y, tp.z + dz * 0.03], [0, yaw - PI / 2, 0]);
  }
  A.add(new THREE.TorusGeometry(0.045, 0.008, 5, 16), TWINE, 0, [x, y + 0.04, z], [0, yaw + PI / 2, 0]);
}
// a red poppy on a hairy stem: four cupped petals and a dark heart
function poppy(A, x, y, z, h = 0.3, s = 1, o = {}) {
  const tp = V3(x + (A.R() - 0.5) * 0.06, y + h, z + (A.R() - 0.5) * 0.06);
  if (h > 0.02) A.add(KIT.wire([V3(x, y, z), V3((x + tp.x) / 2 + 0.01, y + h * 0.5, (z + tp.z) / 2), tp], 0.0028 * s, '#3a5a2a', 0, 5, 3), null);
  const tilt = o.tilt ?? 0.5, ph = A.R() * TAU;
  for (let k = 0; k < 4; k++) {
    const a = ph + k / 4 * TAU, g = new THREE.SphereGeometry(1, 8, 6, 0, PI, 0, PI * 0.5).scale(0.032 * s, 0.03 * s, 0.022 * s);
    A.add(g, v => mix('#7a0610', '#e8202a', 0.35 + 0.5 * sst(0, 0.03 * s, v.y) + 0.15 * n3(v.x * 90, v.y * 90, v.z * 90)), 0.12, [tp.x + cos(a) * 0.012 * s, tp.y, tp.z + sin(a) * 0.012 * s], [-tilt, -a + PI / 2, 0]);
  }
  A.add(ell(0.011 * s, 0.009 * s, 0.011 * s, 8, 6), '#141016', 0, [tp.x, tp.y + 0.006 * s, tp.z]);
  A.add(new THREE.CylinderGeometry(0.006 * s, 0.008 * s, 0.006 * s, 8), '#5a6a3a', 0.05, [tp.x, tp.y + 0.016 * s, tp.z]);
}
function poppyPatch(A, x, y, z, n = 6, r = 0.15, s = 1, hh = [0.15, 0.4]) { for (let k = 0; k < n; k++) { const a = A.R() * TAU, d = r * sqrt(A.R()); poppy(A, x + cos(a) * d, y, z + sin(a) * d, R2(A, hh[0], hh[1]), s * (0.85 + 0.4 * A.R())); } }
// an apple (bitten = false), lying on a surface
function apple(A, x, y, z, s = 1, col = ['#7a0e10', '#d83a24'], rot = false) {
  const r = 0.036 * s, g = warp(ell(r, r * 0.88, r, 14, 10), v => { const k = 1 - 0.18 * sst(r * 0.5, r * 0.9, v.y) * sst(r * 0.6, 0, hypot(v.x, v.z)); v.x *= k; v.z *= k; });
  A.add(g, v => rot ? mix('#2a1a0c', '#6a4a1a', 0.5 + 0.5 * n3(v.x * 120, v.y * 120, v.z * 120)) : mix(col[0], col[1], 0.45 + 0.35 * n3(v.x * 60, v.y * 60, v.z * 60) + 0.25 * sst(-r, r, v.y + v.x)), 0.03, [x, y + r * 0.86, z], [A.R() * 0.4, A.R() * TAU, 0]);
  A.add(new THREE.CylinderGeometry(0.002, 0.0025, 0.02, 4), '#3a2414', 0, [x, y + r * 1.75, z], [0.3, 0, 0.2]);
}
function loaf(A, x, y, z, yaw = 0, s = 1) {
  const g = warp(ell(0.15 * s, 0.075 * s, 0.09 * s, 22, 12), v => { if (v.y < 0) v.y *= 0.25; });
  A.add(g, v => { const sc = abs(sin((v.x * 1.2 + v.z * 0.6) * 42 / s)); return mix('#6a3410', '#d89a4a', 0.25 + 0.5 * sst(0, 0.07 * s, v.y) + 0.25 * sst(0.85, 1, sc) * sst(0.03, 0.06, v.y)); }, 0.02, [x, y + 0.012, z], [0, yaw, 0]);
}
// a salt-glazed stoneware crock, dark glaze over a pale foot, a cloth tied over its mouth
function crock(A, x, y, z, s = 1) {
  const pr = [[0.001, 0], [0.1, 0], [0.12, 0.03], [0.135, 0.12], [0.13, 0.2], [0.11, 0.25], [0.095, 0.27], [0.1, 0.29], [0.092, 0.3], [0.001, 0.3]].map(([r, h]) => [r * s, h * s]);
  A.add(lathe(pr, 28), v => mix(v.y < 0.13 * s ? '#bca684' : '#3a2416', v.y < 0.13 * s ? '#e6d8bc' : '#7a4a24', 0.5 + 0.35 * n3(v.x * 50, v.y * 50, v.z * 50) - 0.3 * sst(0.11 * s, 0.15 * s, v.y) * sst(0.17 * s, 0.13 * s, v.y)), 0.02, [x, y, z]);
  // a band of brass round the shoulder, a cloth over the mouth tied with twine
  A.add(new THREE.TorusGeometry(0.128 * s, 0.006 * s, 5, 30), metalFn(BRASS), -0.2, [x, y + 0.2 * s, z], [PI / 2, 0, 0]);
  const cl = warp(new THREE.CylinderGeometry(0.11 * s, 0.13 * s, 0.07 * s, 20, 3, true), v => { const a = atan2(v.x, v.z); const k = 1 + 0.08 * sin(a * 7) * sst(0.0, -0.035 * s, v.y); v.x *= k; v.z *= k; });
  A.addThin(cl, '#d8c8a0', 0.02, [x, y + 0.29 * s, z]);
  A.add(ell(0.11 * s, 0.025 * s, 0.11 * s, 16, 6), '#e0d2ae', 0.02, [x, y + 0.31 * s, z]);
  A.add(new THREE.TorusGeometry(0.1 * s, 0.005 * s, 4, 24), TWINE, 0, [x, y + 0.29 * s, z], [PI / 2, 0, 0]);
}
// a squat, ribbed gourd / pumpkin
function gourd(A, x, y, z, s = 1, col = ['#8a3a08', '#e88a2a']) {
  const g = warp(ell(0.16 * s, 0.11 * s, 0.16 * s, 24, 12), v => { const a = atan2(v.x, v.z), k = 1 - 0.07 * abs(sin(a * 5)); v.x *= k; v.z *= k; if (v.y > 0.08 * s) v.y -= 0.03 * s * sst(0.1 * s, 0, hypot(v.x, v.z)); });
  A.add(g, v => mix(col[0], col[1], 0.35 + 0.4 * abs(sin(atan2(v.x, v.z) * 5 + PI / 2)) + 0.2 * n3(v.x * 30, v.y * 30, v.z * 30)), 0.02, [x, y + 0.1 * s, z], [0, A.R() * TAU, 0]);
  A.add(tube([V3(x, y + 0.17 * s, z), V3(x + 0.01, y + 0.22 * s, z + 0.01), V3(x + 0.04 * s, y + 0.24 * s, z)], 0.012 * s, 6, 5), '#4a3a1a', 0);
}
// a sickle: a crescent of iron on a short wooden grip. o: where the grip end is, and the turn
function sickle(A, x, y, z, s = 1, rot = [0, 0, 0]) {
  const grp = []; // build at the origin, the grip pointing down, then turn
  const bl = KIT.crescent(0.16 * s, 0.004 * s, 0.0015 * s); bl.rotateZ(PI / 2).translate(0.02 * s, 0.13 * s, 0);
  grp.push([bl, steelFn(0.45), -0.08]);
  grp.push([tube([V3(0, -0.13 * s, 0), V3(0.004, -0.05 * s, 0), V3(0, 0.0, 0)], u => 0.013 * s * (1 - 0.15 * u), 6, 6), woodFn(3), 0]);
  grp.push([new THREE.CylinderGeometry(0.014 * s, 0.014 * s, 0.018 * s, 8), metalFn(BRASS), -0.2]);
  for (const [g, c, gl] of grp) { A.add(g, c, gl); g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); g.translate(x, y, z); }
}
// a scythe blade in the x-y plane at depth z: heel h, tip t, bulging out by b (to the left of heel->tip)
function blade(A, h, t, b, z, w = 0.1) {
  const N = 24, pts = [], nrm = [];
  const C = [(h[0] + t[0]) / 2, (h[1] + t[1]) / 2], dx = t[0] - h[0], dy = t[1] - h[1], L = hypot(dx, dy), px = -dy / L, py = dx / L, K = [C[0] + px * b * 2, C[1] + py * b * 2];
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = (1 - u) * (1 - u), bb = 2 * u * (1 - u), c = u * u;
    pts.push([a * h[0] + bb * K[0] + c * t[0], a * h[1] + bb * K[1] + c * t[1]]);
    const tx = 2 * (1 - u) * (K[0] - h[0]) + 2 * u * (t[0] - K[0]), ty = 2 * (1 - u) * (K[1] - h[1]) + 2 * u * (t[1] - K[1]), tl = hypot(tx, ty); nrm.push([-ty / tl, tx / tl]);
  }
  const strip = (f0, f1, col, glow) => {
    const pos = [];
    for (let i = 0; i < N; i++) {
      const q = [i, i + 1].map(j => { const ww = w * Math.pow(1 - j / N, 0.75) + 0.003, p = pts[j], n = nrm[j]; return [[p[0] + n[0] * ww * f0, p[1] + n[1] * ww * f0], [p[0] + n[0] * ww * f1, p[1] + n[1] * ww * f1]]; });
      const [a0, a1] = q[0], [b0, b1] = q[1];
      pos.push(a0[0], a0[1], z, b0[0], b0[1], z, b1[0], b1[1], z, a0[0], a0[1], z, b1[0], b1[1], z, a1[0], a1[1], z);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    A.addThin(g, col, glow);
  };
  strip(0.3, -0.35, steelFn(0.35), -0.05);   // the dark back of the blade (spine side bulges out)
  strip(-0.35, -0.75, v => mix('#9aa0ac', '#eef2fa', 0.6 + 0.3 * n3(v.x * 40, v.y * 40, 1)), 0.12); // the bright honed edge
  // the spine: a thin raised rib
  A.add(tube(pts.map((p, i) => V3(p[0] + nrm[i][0] * w * 0.3 * Math.pow(1 - i / N, 0.75), p[1] + nrm[i][1] * w * 0.3 * Math.pow(1 - i / N, 0.75), z)), u => 0.006 * (1 - u * 0.7), 24, 4), steelFn(0.25), 0);
}
// a scythe: the snath (pole) from `a` to `b` (x, y at depth z), two nibs, the blade at the top
function scythe(A, a, b, z, bladeTip, bulge, seed = 1) {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dx = b[0] - a[0], dy = b[1] - a[1], L = hypot(dx, dy), px = -dy / L, py = dx / L;
  const pts = [V3(a[0], a[1], z), V3(m[0] + px * 0.06 - dx * 0.2, m[1] + py * 0.06 - dy * 0.2, z), V3(m[0] - px * 0.05 + dx * 0.2, m[1] - py * 0.05 + dy * 0.2, z), V3(b[0], b[1], z)];
  KIT.bough(A, pts, u => 0.022 * (1 - 0.15 * u), seed, 40, 6, { pal: ['#3a2414', '#7a5432', '#a8845a'], ridges: 2, twist: 1 });
  for (const u of [0.42, 0.72]) { const p = new THREE.CatmullRomCurve3(pts).getPointAt(u); A.add(tube([p, V3(p.x + px * 0.03, p.y + py * 0.03, p.z + 0.07), V3(p.x + px * 0.03, p.y + py * 0.03, p.z + 0.14)], 0.014, 5, 6), woodFn(seed + u * 10), 0); }
  A.add(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 8), metalFn('#6a6670', '#222028'), -0.05, [b[0], b[1], z], [0, 0, atan2(dx, dy) * -1]);
  blade(A, b, bladeTip, bulge, z + 0.02, 0.15);
}
// the straw figure: a faceless corn-man sitting on a stool. (x, z) is where it sits, yaw turns it to face the table
function strawFigure(A, x, y, z, yaw, s = 1) {
  const c = cos(yaw), sn = sin(yaw), W = (lx, ly, lz) => V3(x + lx * c + lz * sn, y + ly, z - lx * sn + lz * c); // local -> world (+z local = forward)
  const seat = 0.44 * s;
  // the stool: a round seat on three splayed legs
  A.add(new THREE.CylinderGeometry(0.17 * s, 0.17 * s, 0.04 * s, 16), woodFn(7), 0, [W(0, 0, -0.05).x, y + seat, W(0, 0, -0.05).z]);
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.3, f = W(cos(a) * 0.2 * s, 0, -0.05 + sin(a) * 0.2 * s), t = W(cos(a) * 0.09 * s, seat - 0.02, -0.05 + sin(a) * 0.09 * s); A.add(tube([f, t], 0.016 * s, 2, 5), woodFn(k), 0); }
  const sy = y + seat + 0.02;
  const bundle = (pts, r, k) => { A.add(tube(pts, u => r(u), 18, 8), strawFn(k), 0.02); };
  // torso and hips: a bound bundle, twine at the waist and chest
  bundle([W(0, seat + 0.03, -0.06), W(0, seat + 0.25 * s, -0.04), W(0, seat + 0.5 * s, -0.02)], u => (0.11 - 0.02 * sin(u * PI) + 0.02 * u) * s, 1);
  for (const h of [0.14, 0.4]) { const p = W(0, seat + h * s, -0.05 + h * 0.04); A.add(new THREE.TorusGeometry(0.1 * s, 0.008 * s, 5, 20), TWINE, 0, [p.x, p.y, p.z], [PI / 2, 0, 0]); }
  // the head: a round sack of straw-stuffed cloth, no face at all, bound at the neck, straw bristling out of the crown
  const hp = W(0, seat + 0.63 * s, 0.0);
  A.add(warp(ell(0.085 * s, 0.1 * s, 0.085 * s, 18, 14), v => { v.y += 0.01 * sin(v.x * 40) * sst(0, 0.1, v.y); }), v => mix('#a8946a', '#d8c8a0', 0.5 + 0.4 * n3(v.x * 80, v.y * 80, v.z * 80)), 0.03, [hp.x, hp.y, hp.z], [0.18, yaw, 0.12]);
  { const hy = hp.y + 0.075 * s, ty = 0.12, tz = 0.1; // a wide, ragged straw hat pulled low, and a stitched seam down the blank face
    A.add(warp(new THREE.CylinderGeometry(0.2 * s, 0.21 * s, 0.012 * s, 28, 1), v => { const a = atan2(v.x, v.z); v.y += 0.018 * s * sin(a * 3 + 1) + 0.012 * s * sin(a * 7); }), strawFn(13), 0.02, [hp.x, hy, hp.z], [ty, yaw, tz]);
    A.add(lathe([[0.085 * s, 0], [0.08 * s, 0.07 * s], [0.06 * s, 0.1 * s], [0.001, 0.11 * s]], 18), strawFn(14), 0.02, [hp.x, hy, hp.z], [ty, yaw, tz]);
    A.add(new THREE.TorusGeometry(0.084 * s, 0.008 * s, 4, 20), '#6a1014', 0.04, [hp.x, hy + 0.012 * s, hp.z], [PI / 2 + ty, yaw, tz]);
    for (let k = 0; k < 5; k++) { const u = k / 4, p = W(0, seat + (0.58 + 0.08 * u) * s, 0.084 * s * sin(0.6 + u * 1.9)); A.add(new THREE.BoxGeometry(0.016 * s, 0.003 * s, 0.003 * s), '#3a2a1a', 0, [p.x, p.y, p.z], [0, yaw, 0]); } }
  const np = W(0, seat + 0.53 * s, -0.005); A.add(new THREE.TorusGeometry(0.045 * s, 0.009 * s, 5, 16), TWINE, 0, [np.x, np.y, np.z], [PI / 2, 0, 0]);
  A.add(new THREE.CylinderGeometry(0.06 * s, 0.1 * s, 0.06 * s, 12, 1, true), strawFn(4), 0, [np.x, np.y - 0.03, np.z]);
  for (let k = 0; k < 22; k++) { const a = A.R() * TAU, b = 0.3 + A.R() * 0.9, d = V3(cos(a) * sin(b), cos(b), sin(a) * sin(b)), o = V3(hp.x + d.x * 0.06 * s, hp.y + 0.06 * s + d.y * 0.03, hp.z + d.z * 0.06 * s);
    A.add(KIT.wire([o, o.clone().addScaledVector(d, (0.08 + 0.08 * A.R()) * s)], 0.0025, mix(STRAW[0], STRAW[1], A.R()), 0, 2, 3), null); }
  // arms: straw bundles reaching forward, the hands resting on the table's edge as tufts of loose straw
  for (const sd of [-1, 1]) {
    const sh = W(sd * 0.13 * s, seat + 0.45 * s, 0), el = W(sd * 0.17 * s, seat + 0.27 * s, 0.16 * s), wr = W(sd * 0.11 * s, seat + 0.37 * s, 0.36 * s);
    bundle([sh, el, wr], u => (0.04 - 0.01 * u) * s, 2 + sd);
    A.add(new THREE.TorusGeometry(0.032 * s, 0.006 * s, 4, 12), TWINE, 0, [wr.x, wr.y, wr.z], [0, yaw, 0]);
    for (let k = 0; k < 10; k++) { const d = V3((A.R() - 0.5) * 0.6, (A.R() - 0.6) * 0.5, 1).normalize(), dd = V3(d.x * c + d.z * sn, d.y, -d.x * sn + d.z * c); A.add(KIT.wire([wr, wr.clone().addScaledVector(dd, (0.07 + 0.06 * A.R()) * s)], 0.0022, mix(STRAW[0], STRAW[1], A.R()), 0, 2, 3), null); }
    // legs: thighs along the seat, shins down to the floor, straw feet splayed
    const hip = W(sd * 0.07 * s, seat + 0.07 * s, 0.0), th = W(sd * 0.08 * s, seat + 0.075 * s, 0.15 * s), kn = W(sd * 0.09 * s, seat + 0.06 * s, 0.27 * s), sn2 = W(sd * 0.1 * s, seat * 0.5, 0.31 * s), an = W(sd * 0.1 * s, 0.06, 0.32 * s);
    bundle([hip, th, kn], u => 0.048 * s, 5 + sd); bundle([kn, sn2, an], u => (0.044 - 0.01 * u) * s, 6 + sd);
    A.add(new THREE.TorusGeometry(0.04 * s, 0.006 * s, 4, 12), TWINE, 0, [an.x, an.y + 0.04, an.z], [PI / 2, 0, 0]);
    for (let k = 0; k < 9; k++) { const a = (A.R() - 0.5) * 1.6, dd = V3(sin(a + yaw) * 0.9, -0.15, cos(a + yaw) * 0.9); A.add(KIT.wire([an, an.clone().addScaledVector(dd, 0.1 * s)], 0.0022, mix(STRAW[0], STRAW[1], A.R()), 0, 2, 3), null); }
  }
  // a poppy tucked into its chest twine
  const ch = W(0.04 * s, seat + 0.4 * s, 0.1 * s); poppy(A, ch.x, ch.y - 0.02, ch.z, 0.0, 1.2, { tilt: 1.2 });
}
// the hearth fire: charred logs, embers, and tongues of flame (glowing sheets, as fire is in the game's painted light)
function hearthFire(A, y, r) {
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.4, p0 = V3(cos(a) * r * 0.95, y + 0.02, sin(a) * r * 0.95), p1 = V3(cos(a + PI) * 0.06, y + 0.14, sin(a + PI) * 0.06);
    KIT.bough(A, [p0, p0.clone().lerp(p1, 0.5).add(V3(0, 0.02, 0)), p1], u => 0.038 * (1 - 0.3 * u), k + 3, 14, 7, { pal: ['#0c0806', '#3a2416', '#ff6a1c'], ridges: 3 }); }
  for (let k = 0; k < 40; k++) { const a = A.R() * TAU, d = r * sqrt(A.R()); A.add(new THREE.IcosahedronGeometry(0.012 + 0.014 * A.R(), 0), pick(A, ['#ff4a0a', '#ff7a1a', '#ffb040', '#2a1a14']), 1.2 * A.R() + 0.2, [cos(a) * d, y + 0.012 + 0.02 * A.R(), sin(a) * d]); }
  const tongue = (h, w, k) => {
    const sh = new THREE.Shape(); sh.moveTo(-w, 0);
    for (let i = 1; i <= 8; i++) { const u = i / 8; sh.lineTo(-w * (1 - u) * (1 + 0.25 * sin(u * 9 + k)), h * u * 0.98 + 0.01 * sin(u * 17 + k)); }
    sh.lineTo(w * 0.05 * sin(k), h);
    for (let i = 7; i >= 1; i--) { const u = i / 8; sh.lineTo(w * (1 - u) * (1 + 0.25 * sin(u * 7 + k * 2)), h * u * 0.95); }
    sh.lineTo(w, 0);
    const g = new THREE.ShapeGeometry(sh, 4); return g;
  };
  for (let k = 0; k < 15; k++) {
    const a = k / 15 * PI + A.R() * 0.2, d = 0.03 + 0.15 * A.R(), h = 0.26 + 0.42 * A.R() * (1 - d * 2), w = 0.05 + 0.04 * A.R(), q = V3(cos(a * 2.3) * d, y + 0.08, sin(a * 2.3) * d);
    A.addThin(tongue(h, w, k), v => { const u = v.y / h; return [mix(mix('#ffd070', '#ff8a1c', sst(0.0, 0.4, u)), '#c02808', sst(0.45, 1, u)), 1.05 - 0.45 * u]; }, 0, [q.x, q.y, q.z], [0, a, (A.R() - 0.5) * 0.25]);
  }
  A.add(ell(0.13, 0.07, 0.13, 14, 8), '#ffb848', 1.1, [0, y + 0.09, 0]);
  A.flames.push(KIT.flameGeo(0.05, y + 0.1, 0.02, 2.6)); A.flames.push(KIT.flameGeo(-0.06, y + 0.1, -0.04, 2.2));
}

export function dress(A, M) {
  const top = M.topY, fl = M.floorY;
  // ---------------------------------------------------------------- the hearth fire in the millstone's eye
  A.sec('hearth');
  hearthFire(A, M.hearthY, M.eye - 0.12);
  A.smokes.push(KIT.smokeGeo(0.02, top + 0.45, 0.0, A.R, 2.8, 0.07));

  // ---------------------------------------------------------------- on the millstone
  A.sec('table');
  sheaf(A, -0.78, top, -0.55, 0.6, 40, { lean: [-0.05, -0.04], fan: 0.14 });
  sheaf(A, 0.8, top, -0.5, 0.55, 36, { lean: [0.06, -0.03], fan: 0.13 });
  lyingSheaf(A, -0.55, top, 0.75, -0.5, 0.55);
  crock(A, 0.5, top, -0.9, 1.05);
  // the loaf on a board, a knife beside it
  A.add(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 20), woodFn(9), 0, [0.62, top + 0.0125, 0.62], [0, 0.4, 0], [1, 1, 0.7]);
  loaf(A, 0.62, top + 0.025, 0.62, 0.6, 1);
  A.add(new THREE.BoxGeometry(0.16, 0.004, 0.022), steelFn(0.6), 0.05, [0.4, top + 0.03, 0.78], [0, -0.9, 0]); A.add(new THREE.BoxGeometry(0.08, 0.014, 0.02), woodFn(2), 0, [0.31, top + 0.032, 0.66], [0, -0.9, 0]);
  // apples in a brass dish, a few loose, one gone soft and brown
  A.add(lathe([[0.001, 0], [0.13, 0], [0.17, 0.035], [0.165, 0.04], [0.12, 0.012], [0.001, 0.012]], 28), metalFn(BRASS), -0.2, [0.98, top, 0.08]);
  for (const [dx, dz, dy, c] of [[0, 0, 0.012, 0], [0.065, 0.03, 0.02, 1], [-0.06, 0.04, 0.02, 0], [0.02, -0.07, 0.02, 1], [-0.03, -0.02, 0.07, 0]]) apple(A, 0.98 + dx, top + dy, 0.08 + dz, 1, c ? ['#5a7a10', '#b8c83a'] : ['#7a0e10', '#d83a24']);
  apple(A, 0.2, top, 0.98, 1, ['#7a0e10', '#d83a24']); apple(A, -0.98, top, 0.28, 1, ['#3a1a0a', '#5a3a18'], true);
  // poppies laid on the stone: a little bunch tied with twine, loose heads near the fire
  for (let k = 0; k < 7; k++) { const a = -0.25 + (k - 3) * 0.08, L = 0.28; const b = V3(-0.25 + cos(a) * 0.02, top + 0.012, 1.0), tp = V3(b.x - sin(a) * L, top + 0.02, b.z - cos(a) * L);
    A.add(KIT.wire([b, b.clone().lerp(tp, 0.5).add(V3(0, 0.01, 0)), tp], 0.003, '#3a5a2a', 0, 5, 3), null); poppy(A, tp.x, tp.y - 0.01, tp.z, 0.0, 1.1, { tilt: 1.3 }); }
  A.add(new THREE.TorusGeometry(0.022, 0.006, 4, 12), TWINE, 0, [-0.25, top + 0.02, 0.92], [0, 0, 0]);
  for (const [x, z] of [[0.62, -0.32], [-0.62, 0.3], [0.1, -0.68]]) poppy(A, x, top, z, 0.0, 1.0, { tilt: 1.2 });
  // a sickle laid along the front edge, a brass bowl of seed-grain
  sickle(A, -0.85, top + 0.012, 0.82, 1.0, [-PI / 2, 0.6, 0]);
  A.add(lathe([[0.001, 0], [0.06, 0], [0.09, 0.05], [0.095, 0.075], [0.085, 0.075], [0.001, 0.03]], 24), metalFn(BRASS), -0.25, [-0.95, top, -0.1]);
  A.add(ell(0.082, 0.03, 0.082, 18, 8), v => mix('#a07a30', '#e8c878', 0.5 + 0.5 * n3(v.x * 300, v.y * 300, v.z * 300)), 0, [-0.95, top + 0.07, -0.1]);
  // amber candles, in small clusters round the rim
  const AMBER = ['#a8642a', '#f4d098'];
  candleCluster(A, -1.0, top, -0.5, 4, AMBER, { spread: 0.1, hmin: 0.08, hmax: 0.3 });
  candleCluster(A, 1.08, top, -0.38, 3, [AMBER, WAX.bone], { spread: 0.08, hmin: 0.06, hmax: 0.24 });
  candleCluster(A, 0.0, top, 1.1, 3, AMBER, { spread: 0.07, hmin: 0.05, hmax: 0.16 });
  candleCluster(A, -0.15, top, -1.08, 3, WAX.bone, { spread: 0.07, hmin: 0.07, hmax: 0.22 });

  // ---------------------------------------------------------------- the straw figure, sitting at the table
  A.sec('figure');
  strawFigure(A, -1.42, fl, 1.0, atan2(1.42, -1.0) + 0.0, 1.0);

  // ---------------------------------------------------------------- the frame behind: crossed scythes, sickles, a corn dolly
  A.sec('frame');
  const S = M.sun, FZ = S.z + S.th / 2 + 0.16, PX = 1.42, TOPY = 3.25;
  for (const sd of [-1, 1]) {
    A.add(warp(new THREE.BoxGeometry(0.11, TOPY - fl + 0.05, 0.11, 1, 8, 1), v => { v.x += 0.006 * sin(v.y * 3 + sd); }), woodFn(sd * 3), 0, [sd * PX, (TOPY + fl) / 2, FZ]);
    // its foot, a wedge of stone and a peg
    A.add(KIT.block(0.24, 0.12, 0.24, { seed: 5 + sd }), v => mix('#bcb09a', '#e8dcc4', 0.5 + 0.4 * n3(v.x * 9, v.y * 9, v.z * 9)), 0, [sd * PX, fl + 0.06, FZ]);
    // two sickles hung on iron hooks down the post's face
    for (const [hy, k] of [[2.25, 0], [1.45, 1]]) {
      const hx = sd * PX, hz = FZ + 0.06;
      A.add(KIT.wire([V3(hx, hy, hz - 0.01), V3(hx, hy, hz + 0.05), V3(hx, hy + 0.04, hz + 0.07)], 0.006, '#2a2830', 0, 6, 4), null);
      sickle(A, hx + sd * 0.02, hy - 0.16, hz + 0.05, 1.0, [0, 0, sd * (0.25 + 0.2 * k) + (sd > 0 ? PI : 0) * 0]);
    }
  }
  A.add(warp(new THREE.BoxGeometry(2 * PX + 0.36, 0.12, 0.13, 10, 1, 1), v => { v.y -= 0.025 * (1 - (v.x / (PX + 0.2)) ** 2); }), woodFn(11), 0, [0, TOPY, FZ]);
  A.add(new THREE.BoxGeometry(2 * PX, 0.07, 0.08), woodFn(12), 0, [0, 0.62, FZ]);
  // twine lashings at the corners
  for (const sd of [-1, 1]) for (const yy of [TOPY - 0.08, 0.62]) A.add(new THREE.TorusGeometry(0.075, 0.01, 4, 12), TWINE, 0, [sd * PX, yy, FZ], [PI / 2, 0, 0]);
  // the two scythes, crossed in an X, their blades arching up over the sun-stone like horns
  const sz = FZ + 0.09;
  scythe(A, [1.18, 0.7], [-1.0, 2.82], sz, [0.05, 3.1], -0.34, 3);
  scythe(A, [-1.18, 0.7], [1.0, 2.82], sz + 0.05, [-0.05, 3.1], 0.34, 5);
  // lashed where they cross, with a strip of red cloth
  A.add(new THREE.TorusGeometry(0.05, 0.012, 5, 14), TWINE, 0, [0, 1.86, sz + 0.03], [0.3, 0, 0.8]);
  const rib = new THREE.PlaneGeometry(0.05, 0.26, 1, 6); warp(rib, v => { v.z += 0.04 * sin(v.y * 9); v.x += 0.03 * sin(v.y * 6); });
  A.addThin(rib, '#8a1018', 0.06, [0.1, 1.76, sz + 0.07], [0, 0, 0.5]); A.addThin(rib.clone(), '#a8141e', 0.06, [-0.1, 1.76, sz + 0.08], [0, 0.3, -0.5]);
  // a corn dolly hanging from the beam: a plaited spiral of straw with a red ribbon
  { const h = 0.42, cy = TOPY - 0.06, pr = []; for (let i = 0; i <= 22; i++) { const u = i / 22; pr.push([0.075 * Math.pow(sin(u * PI * 0.92 + 0.08), 0.8) * (1 + 0.14 * abs(sin(u * PI * 7))), -u * h]); }
    A.add(KIT.wire([V3(0, cy, FZ + 0.05), V3(0, cy - 0.2, FZ + 0.1)], 0.003, TWINE, 0, 2, 3), null);
    A.add(lathe(pr, 18), v => mix(STRAW[0], STRAW[1], 0.5 + 0.4 * sin(atan2(v.x, v.z) * 6 + v.y * 60)), 0.02, [0, cy - 0.2, FZ + 0.1]);
    for (let k = 0; k < 14; k++) { const a = A.R() * TAU; A.add(KIT.wire([V3(0, cy - 0.2 - h, FZ + 0.1), V3(cos(a) * 0.06, cy - 0.2 - h - 0.12 - 0.04 * A.R(), FZ + 0.1 + sin(a) * 0.06)], 0.002, mix(STRAW[0], STRAW[1], A.R()), 0, 2, 3), null); }
    A.add(new THREE.TorusGeometry(0.03, 0.01, 5, 12), '#b0141e', 0.08, [0, cy - 0.24, FZ + 0.1], [PI / 2, 0, 0]);
    A.addThin(new THREE.PlaneGeometry(0.035, 0.2), '#a8141e', 0.06, [0.03, cy - 0.33, FZ + 0.12], [0, 0.3, 0.2]); }
  // a hooded brass lantern on each end of the beam
  for (const sd of [-1, 1]) { const hx = sd * (PX + 0.1), hy = TOPY - 0.08; A.add(KIT.wire([V3(hx, hy, FZ + 0.06), V3(hx, hy - 0.22, FZ + 0.1)], 0.003, '#2a2830', 0, 2, 3), null); P.lantern(A, hx, hy - 0.62, FZ + 0.1, 0.62); }

  // ---------------------------------------------------------------- the threshing floor
  A.sec('floor');
  // candles on the staddle caps
  M.staddles.forEach(([x, y, z], i) => { candleCluster(A, x, y, z, 3 + (i % 2), i % 2 ? AMBER : [AMBER, WAX.bone], { spread: 0.08, hmin: 0.06, hmax: 0.26 }); if (i < 2) poppyPatch(A, x * 1.1, fl, z * 1.1 + 0.15, 4, 0.1, 1, [0.12, 0.3]); });
  // dish candles round the floor's brass ring
  for (let k = -7; k <= 7; k++) { if (A.R() < 0.2) continue; const a = k * 13 * DEG + (A.R() - 0.5) * 0.06, r = 2.34; dishCandle(A, sin(a) * r, fl, cos(a) * r, 0.05 + A.R() * 0.08, A.R() < 0.5 ? WAX.bone : AMBER); }
  // sheaves stood against the table's foot, poppies at their feet
  for (const [a, h] of [[-62, 0.58], [70, 0.52], [150, 0.6], [-140, 0.55]]) { const r = 1.18, x = sin(a * DEG) * r, z = cos(a * DEG) * r; sheaf(A, x, fl, z, h, 30, { lean: [sin(a * DEG) * -0.06, cos(a * DEG) * -0.06] }); poppyPatch(A, x * 1.12, fl, z * 1.12, 4, 0.1, 1, [0.1, 0.25]); }
  // gourds and a basket of apples at the front corners, a second crock
  gourd(A, 1.45, fl, 1.15, 1.1); gourd(A, 1.7, fl, 0.75, 0.75, ['#7a5a10', '#d8b040']); gourd(A, -1.95, fl, -0.3, 0.9);
  { const bx = 1.05, bz = 1.62; A.add(lathe([[0.001, 0], [0.15, 0], [0.19, 0.1], [0.2, 0.13], [0.185, 0.13], [0.17, 0.1], [0.001, 0.05]], 24), v => mix('#5a3a1a', '#b08a4a', 0.5 + 0.4 * sin(v.y * 160 + atan2(v.x, v.z) * 10)), 0, [bx, fl, bz]);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; apple(A, bx + cos(a) * 0.09 * (k ? 1 : 0), fl + 0.06 + (k ? 0 : 0.03), bz + sin(a) * 0.09 * (k ? 1 : 0), 0.95, k % 3 ? ['#7a0e10', '#d83a24'] : ['#5a7a10', '#b8c83a']); } }
  crock(A, -1.7, fl, -0.85, 0.85);
  apple(A, -1.15, fl, 1.55, 1, ['#3a1a0a', '#5a3a18'], true);
  // loose straw and spilled grain across the floor
  for (let k = 0; k < 160; k++) { const a = A.R() * TAU, d = 1.05 + 1.3 * sqrt(A.R()), x = sin(a) * d, z = cos(a) * d, yaw = A.R() * TAU, L = 0.08 + 0.12 * A.R();
    A.soup.quad(V3(x, fl + 0.003, z), V3(x + cos(yaw) * L, fl + 0.003, z + sin(yaw) * L), V3(x + cos(yaw) * L + 0.004, fl + 0.006, z + sin(yaw) * L + 0.004), V3(x + 0.004, fl + 0.006, z + 0.004), mix(STRAW[0], STRAW[1], A.R())); }
  // red petals fallen on the floor
  for (let k = 0; k < 40; k++) { const a = A.R() * TAU, d = 1.1 + 1.2 * sqrt(A.R()), g = new THREE.CircleGeometry(0.02 + 0.01 * A.R(), 6, 0, PI * 1.2);
    A.addThin(g, pick(A, ['#8a0a12', '#c81c24', '#e8303a']), 0.06, [sin(a) * d, fl + 0.004, cos(a) * d], [-PI / 2 + (A.R() - 0.5) * 0.3, A.R() * TAU, 0]); }
  lyingSheaf(A, -0.55, fl, 1.85, 0.35, 0.6); lyingSheaf(A, 0.35, fl, 2.0, -0.2, 0.5);
  poppyPatch(A, -0.1, fl, 1.95, 6, 0.16, 1.1, [0.1, 0.32]); poppyPatch(A, 1.75, fl, 1.25, 5, 0.12, 1, [0.1, 0.28]); poppyPatch(A, -1.95, fl, 0.55, 5, 0.12, 1, [0.1, 0.28]);
  sickle(A, 0.75, fl + 0.006, 2.05, 1.1, [-PI / 2, -0.4, 0]);
  for (const [x, z] of [[-0.35, 2.12], [0.05, 2.2], [0.6, 2.15]]) apple(A, x, fl, z, 0.95, A.R() < 0.5 ? ['#7a0e10', '#d83a24'] : ['#5a7a10', '#b8c83a']);
  for (const k of [2, 7]) { const [x, y, z] = M.corners[k]; P.lantern(A, x * 1.02, y, z * 1.02, 1.05, BRASS); }

  // ---------------------------------------------------------------- the stubble field round it
  A.sec('ground');
  const keep = (x, z) => hypot(x, z) > 2.75;
  // stubble: short cut stalks in rows
  for (let k = 0; k < 1700; k++) { const a = A.R() * TAU, d = 2.8 + 3.2 * sqrt(A.R()), x = sin(a) * d, z = cos(a) * d, h = 0.04 + 0.06 * A.R(), c = mix('#7a6028', '#d8b868', A.R());
    A.soup.tri(V3(x - 0.004, 0, z), V3(x + 0.004, 0, z), V3(x, h, z + 0.002), c); }
  // standing wheat at the back, as if the field was left half-cut
  for (let k = 0; k < 900; k++) { const a = (120 + 120 * A.R()) * DEG, d = 3.6 + 2.2 * A.R(), x = sin(a) * d, z = cos(a) * d, h = 0.6 + 0.25 * A.R(), lx = (A.R() - 0.5) * 0.08;
    const tp = V3(x + lx, h, z + lx * 0.5); A.soup.quad(V3(x - 0.003, 0, z), V3(x + 0.003, 0, z), V3(tp.x + 0.003, tp.y, tp.z), V3(tp.x - 0.003, tp.y, tp.z), '#a08838');
    A.add(new THREE.OctahedronGeometry(0.024, 0), mix('#b89040', '#ecd488', A.R()), 0, [tp.x, tp.y + 0.035, tp.z], [0, A.R() * 3, 0], [0.45, 1.8, 0.45]); }
  // stooks: sheaves stood together like little tents
  for (const [a, r] of [[48, 3.6], [-55, 3.9], [105, 4.3], [-110, 4.6], [20, 4.9], [-25, 5.2]]) { const x = sin(a * DEG) * r, z = cos(a * DEG) * r;
    for (let k = 0; k < 5; k++) { const b = k / 5 * TAU; sheaf(A, x + cos(b) * 0.14, 0, z + sin(b) * 0.14, 0.62, 14, { lean: [-cos(b) * 0.12, -sin(b) * 0.12], fan: 0.08, foot: 0.06 }); } }
  // red poppies through the stubble
  for (let k = 0; k < 26; k++) { const a = A.R() * TAU, d = 2.9 + 2.6 * sqrt(A.R()); poppyPatch(A, sin(a) * d, 0, cos(a) * d, 2 + ((A.R() * 4) | 0), 0.18, 1.1, [0.18, 0.45]); }
  // out in the field, behind: a straw man lashed to a pole, alone, its arms out
  { const x = 3.3, z = -3.6, H = 2.1;
    A.add(tube([V3(x, -0.05, z), V3(x + 0.02, H * 0.5, z), V3(x, H + 0.1, z)], 0.035, 6, 6), woodFn(21), 0);
    A.add(tube([V3(x - 0.62, H - 0.42, z), V3(x, H - 0.38, z), V3(x + 0.62, H - 0.44, z)], 0.025, 6, 6), woodFn(22), 0);
    A.add(tube([V3(x, H - 0.9, z), V3(x, H - 0.6, z), V3(x, H - 0.25, z)], u => 0.13 - 0.03 * sin(u * PI), 10, 8), strawFn(8), 0);
    for (const sd of [-1, 1]) { A.add(tube([V3(x, H - 0.37, z), V3(x + sd * 0.3, H - 0.4, z), V3(x + sd * 0.55, H - 0.46, z)], u => 0.045 - 0.015 * u, 8, 6), strawFn(9 + sd), 0);
      for (let k = 0; k < 7; k++) A.add(KIT.wire([V3(x + sd * 0.55, H - 0.46, z), V3(x + sd * (0.62 + 0.06 * A.R()), H - 0.5 - 0.1 * A.R(), z + (A.R() - 0.5) * 0.1)], 0.003, mix(STRAW[0], STRAW[1], A.R()), 0, 2, 3), null); }
    A.add(ell(0.11, 0.13, 0.11, 14, 10), v => mix('#8a7a5a', '#c8b890', 0.5 + 0.4 * n3(v.x * 60, v.y * 60, v.z * 60)), 0.02, [x, H - 0.08, z], [0.3, 0, 0.25]);
    for (let k = 0; k < 16; k++) { const a = A.R() * TAU; A.add(KIT.wire([V3(x, H - 0.9, z), V3(x + cos(a) * 0.12, H - 1.12 - 0.08 * A.R(), z + sin(a) * 0.12)], 0.003, mix(STRAW[0], STRAW[1], A.R()), 0, 2, 3), null); } }
}
