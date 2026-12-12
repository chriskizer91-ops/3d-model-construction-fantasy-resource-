// A03 · The Bell of Vows (the Heartwood), after Chris's painting. Tender and solemn: warm candlelight in a violet
// forest night, a shaft of golden light through old oaks. The stone (bake/bells.js): an open six-sided Gothic gazebo
// of purple-grey stone and gold (clustered pillars, pinnacles, pointed arches with pierced tracery, gables, a ribbed
// roof) over a ten-sided platform with a gold star. Here: the great bronze bell, ornate, hung on a chain from the
// vault, its braided red-and-gold rope and tassels falling to the table; a branching brass candelabra of drip candles;
// an open book with a red ribbon and a little bell; two gold rings on a red velvet cushion; a brass bowl; acorns, oak
// and maple leaves; Kore's red-gold threads with bells and red cloth in the arches; gnarled roots over the steps;
// old oaks behind; purple flowers; wet flagstones; motes drifting in the golden shaft.
import { KIT, P, V3, THREE, tube, lathe, ell, TAU, DEG, GOLD, BRASS, mix, n3, metalFn, candleCluster, wisteria, vine, pick } from '../dress/common.js';
const { sin, cos, PI, hypot, atan2, sqrt, abs, max, min, pow } = Math;

const BRONZE = ['#2e1a0a', '#e6b060'], OLDGOLD = '#d8a848', RED = '#9a1428', CREAM = ['#b8a490', '#f6ecd8'], LILAC = ['#7a62a8', '#d8c8f0'];
const OAK = ['#3a4a1c', '#5a6a24', '#8a8030', '#b0782a'], MAPLE = ['#7a1a14', '#a8301c', '#c85a22', '#d88a2a', '#8a2a3a'];
const BARK = ['#1c1418', '#4a3c40', '#7a6a6c'];
const bronze = v => mix(BRONZE[0], BRONZE[1], 0.52 + 0.3 * sin(v.y * 30) * 0.5 + 0.28 * n3(v.x * 14, v.y * 14, v.z * 14));
const brass = metalFn(BRASS, '#5a3a12', 70), gold = metalFn(GOLD, '#6a4410', 80);
const iron = v => mix('#120e10', '#4a4048', 0.45 + 0.35 * sin(v.y * 40 + v.x * 13));

export const LOOK = {
  name: 'The Bell of Vows', land: 'The Heartwood', mood: 'Tender and solemn', seed: 37,
  pal: { dark: '#272130', light: '#a898b0', metal: '#dcae50', moss: '#56662a', glow: '#ffc874' },
  glowGain: 0.85, self: 0.2,
  candle: { color: '#ffb868', n: 6, dist: 6, k: 0.42 },
  lights: [
    { p: [0.1, 2.25, 0.95], c: '#ffb050', i: 1.3, d: 3.0 },            // the bell catching the candlelight
    { p: [0, 3.0, 0], c: '#ffd890', i: 0.6, d: 3.6, flick: 0.06 },      // under the vault
    { p: [3.4, 6.2, -1.2], c: '#ffd070', i: 1.6, d: 11, flick: 0.02 },  // the golden shaft through the oaks
    { p: [-3.2, 2.6, 2.4], c: '#9a72e0', i: 0.8, d: 8 },                // violet night from the left
  ],
  sky: { hemi: '#6a5690', ground: '#2a2030', moon: '#ffd8a8', fog: '#2c2240', top: '#08060f', horizon: '#3e2a52', grass: '#3a3044', grass2: '#4a3a56', dayGrass: '#6a6274', dayGrass2: '#7a6a84' },
  view: { target: [0, 2.4, 0], close: [5, 14, 10.2], far: [22, 20, 15.5], fov: 40 },
};

// ------------------------------------------------------------------ leaves
const OAKG = (() => { const s = new THREE.Shape(), n = 28, pts = []; for (let i = 0; i <= n; i++) { const q = i / n, w = 0.32 * pow(sin(PI * min(1, q * 1.05 + 0.03)), 0.7) * (0.78 + 0.22 * cos(q * 4 * TAU / 2 * 1.75)); pts.push([q, w]); }
  s.moveTo(0, 0); for (const [x, y] of pts) s.lineTo(x, y); for (let i = pts.length - 1; i >= 0; i--) s.lineTo(pts[i][0], -pts[i][1]); return s; })();
// a maple leaf: five pointed lobes on a short stalk
const MAPLEG = (() => { const s = new THREE.Shape(), N = 40; for (let i = 0; i <= N; i++) { const a = i / N * TAU, lob = abs(sin(a * 2.5)), r = 0.18 + 0.3 * pow(lob, 0.5) * (a > PI * 0.8 && a < PI * 1.2 ? 0.2 : 1) + 0.12 * pow(abs(sin(a * 7.5)), 4); const x = 0.5 + sin(a) * r, y = cos(a) * r; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y); } return s; })();
function leaf(A, shape, x, y, z, L, yaw, tilt = 0, col, glow = 0.04) {
  const g = new THREE.ShapeGeometry(shape, 1).rotateX(-PI / 2); g.scale(L, 1, L);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.12 * L * sin(min(1, max(0, p.getX(i) / L)) * PI) * 0.4 - 0.08 * abs(p.getZ(i))); g.computeVertexNormals();
  A.addThin(g, col, glow, [x, y, z], [tilt, yaw, 0, 'YXZ']);
}
const oakLeaf = (A, x, y, z, L, yaw, tilt = 0, col) => leaf(A, OAKG, x, y, z, L, yaw, tilt, col || mix(pick(A, OAK), OAK[1], 0.3));
const mapleLeaf = (A, x, y, z, L, yaw, tilt = 0, col) => leaf(A, MAPLEG, x, y, z, L, yaw, tilt, col || pick(A, MAPLE), 0.06);
function acorn(A, x, y, z, s = 1) {
  A.add(ell(0.014 * s, 0.019 * s, 0.014 * s, 8, 6), '#9a6a2a', 0.03, [x, y + 0.017 * s, z]);
  A.add(ell(0.016 * s, 0.009 * s, 0.016 * s, 8, 4), '#5a4022', 0, [x, y + 0.031 * s, z]);
  A.add(new THREE.CylinderGeometry(0.002 * s, 0.002 * s, 0.012 * s, 4), '#4a3018', 0, [x, y + 0.042 * s, z]);
}

// ------------------------------------------------------------------ the bell
// the bell's outer radius at a height fraction q (0 mouth .. 1 crown), from KIT.bellGeo's profile
const BPROF = [[0.62, 0.0], [0.58, 0.05], [0.48, 0.18], [0.4, 0.38], [0.37, 0.6], [0.36, 0.85], [0.3, 0.95], [0.18, 0.99]];
const bellR = q => { for (let i = 1; i < BPROF.length; i++) if (q <= BPROF[i][1]) { const [r0, y0] = BPROF[i - 1], [r1, y1] = BPROF[i], u = (q - y0) / (y1 - y0); return r0 + (r1 - r0) * u; } return 0.18; };
function theBell(A, x, mouthY, z, s, ceil) {
  const h = 1.15 * s, crown = mouthY + h;
  KIT.movingPart(A, [x, ceil, z], { axis: 'z', swing: 0.035, speed: 1.1, ph: 0.4 }, () => {
    A.add(KIT.bellGeo(s), v => [bronze(v), -0.1], 0, [x, mouthY, z]);
    // gold bands; a lip of gold
    for (const q of [0.07, 0.12, 0.3, 0.72, 0.8, 0.9]) { const r = bellR(q) * s + 0.004; A.add(new THREE.TorusGeometry(r, q < 0.2 ? 0.009 : 0.006, 4, 56), OLDGOLD, -0.5, [x, mouthY + q * h, z], [PI / 2, 0, 0]); }
    A.add(new THREE.TorusGeometry(s * 0.6, 0.013, 5, 56), OLDGOLD, -0.5, [x, mouthY + 0.01, z], [PI / 2, 0, 0]);
    // a garland of oak leaves and acorns raised round the waist, a frieze of little stars round the shoulder
    for (let k = 0; k < 30; k++) {
      const a = k / 30 * TAU, q = 0.5 + 0.06 * sin(a * 5), r = bellR(q) * s + 0.006, px = x + sin(a) * r, pz = z + cos(a) * r, py = mouthY + q * h;
      A.add(ell(0.032, 0.013, 0.006, 6, 4), v => [mix('#8a5a1c', '#f0c070', 0.55 + 0.4 * n3(v.x * 60, v.y * 60, v.z * 60)), -0.25], 0, [px, py, pz], [0, a, 0.9 * (k % 2 ? 1 : -1) + 0.3 * cos(a * 5)]);
      if (k % 3 === 0) A.add(ell(0.01, 0.013, 0.008, 6, 4), '#c88a34', -0.3, [x + sin(a) * (r + 0.004), py - 0.03, z + cos(a) * (r + 0.004)]);
    }
    for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * TAU, q = 0.76, r = bellR(q) * s + 0.004; A.add(KIT.star5(0.016, 0.004, 10, 0.5), OLDGOLD, -0.5, [x + sin(a) * r, mouthY + q * h, z + cos(a) * r], [0, a, 0]); }
    // a ten-pointed star medallion on the front and back, ringed in gold
    for (const sd of [1, -1]) { const q = 0.33, r = bellR(q) * s; A.add(KIT.star5(0.075, 0.01, 10, 0.5), gold, -0.7, [x, mouthY + q * h, z + sd * (r + 0.008)], [0.18 * sd, sd > 0 ? 0 : PI, 0]); A.add(new THREE.TorusGeometry(0.095, 0.006, 4, 32), OLDGOLD, -0.5, [x, mouthY + q * h, z + sd * (r + 0.004)], [0.18 * sd, sd > 0 ? 0 : PI, 0]); }
    // the crown: a ring of loops and a heavy gold boss
    for (const a of [0, PI / 3, 2 * PI / 3]) A.add(new THREE.TorusGeometry(0.055, 0.016, 6, 16, PI), bronze, -0.1, [x, crown - 0.01, z], [0, a, 0]);
    A.add(ell(0.06, 0.04, 0.06, 12, 8), gold, -0.4, [x, crown + 0.01, z]);
    // the chain up to the vault: links turned in turn, a gold ring at the top
    const n = Math.round((ceil - crown - 0.08) / 0.07);
    for (let k = 0; k < n; k++) { const y = crown + 0.08 + (k + 0.5) * (ceil - crown - 0.1) / n; A.add(new THREE.TorusGeometry(0.03, 0.009, 5, 12).scale(1, 1.45, 1), iron, 0, [x, y, z], [0, k % 2 ? PI / 2 : 0, 0]); }
    A.add(new THREE.TorusGeometry(0.06, 0.013, 6, 18), gold, -0.4, [x, ceil - 0.08, z]);
    // the clapper: an iron rod, a gold-banded ball hanging out of the mouth
    A.add(new THREE.CylinderGeometry(0.012, 0.012, h * 0.7, 6), iron, 0, [x, mouthY + h * 0.4, z]);
    A.add(new THREE.SphereGeometry(0.055, 14, 10), v => mix('#6a4418', '#e0aa58', 0.5 + 0.4 * sin(v.y * 90)), -0.2, [x, mouthY - 0.02, z]);
  });
  A.add(lathe([[0.001, 0], [0.12, 0], [0.11, -0.03], [0.05, -0.06], [0.001, -0.07]], 20), gold, -0.4, [x, ceil, z]);
  return crown;
}
// a braided rope: three strands (red, gold, red) wound round a path
function braid(A, pts, r = 0.022, turns = 30) {
  const cv = new THREE.CatmullRomCurve3(pts), N = 160, fr = cv.computeFrenetFrames(N, false);
  const cols = [[RED, 0.03], ['#b07a24', -0.15], ['#7a0e1e', 0.03]];
  for (let k = 0; k < 3; k++) {
    const sp = []; for (let i = 0; i <= N; i++) { const u = i / N, p = cv.getPointAt(u), a = u * turns * TAU + k * TAU / 3; sp.push(p.clone().addScaledVector(fr.normals[i], cos(a) * r * 0.55).addScaledVector(fr.binormals[i], sin(a) * r * 0.55)); }
    A.add(tube(sp, r * 0.6, N * 2, 6), cols[k][0], cols[k][1]);
  }
  return cv;
}
function tassel(A, x, y, z, L = 0.16, s = 1) {
  A.add(ell(0.03 * s, 0.035 * s, 0.03 * s, 10, 8), gold, -0.4, [x, y, z]);
  A.add(new THREE.CylinderGeometry(0.03 * s, 0.024 * s, 0.03 * s, 12), OLDGOLD, -0.35, [x, y - 0.04 * s, z]);
  A.add(new THREE.CylinderGeometry(0.026 * s, 0.05 * s, L, 16, 1, true), v => [((atan2(v.x, v.z) * 8 / PI + 16) | 0) % 2 ? '#c89238' : '#e8c060', -0.3], 0, [x, y - 0.055 * s - L / 2, z]);
  A.add(new THREE.TorusGeometry(0.03 * s, 0.006, 4, 16), RED, 0.05, [x, y - 0.075 * s, z], [PI / 2, 0, 0]);
}
// ------------------------------------------------------------------ the brass tree candelabrum
function candelabrum(A, x, y, z, H = 0.78) {
  // a domed foot with three root-feet
  A.add(lathe([[0.001, 0], [0.13, 0], [0.135, 0.015], [0.1, 0.03], [0.05, 0.06], [0.035, 0.1], [0.001, 0.1]], 24), brass, -0.15, [x, y, z]);
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.4; A.add(tube([V3(x + cos(a) * 0.04, y + 0.06, z + sin(a) * 0.04), V3(x + cos(a) * 0.12, y + 0.03, z + sin(a) * 0.12), V3(x + cos(a) * 0.17, y + 0.008, z + sin(a) * 0.17)], u => 0.016 * (1 - 0.6 * u), 10, 6), brass, -0.15); }
  // the trunk, gnarled, a little crooked
  const trunk = []; for (let i = 0; i <= 10; i++) { const u = i / 10; trunk.push(V3(x + 0.015 * sin(u * 7), y + 0.08 + (H - 0.08) * u, z + 0.012 * cos(u * 5))); }
  A.add(tube(trunk, u => 0.024 * (1 - 0.45 * u) * (1 + 0.15 * sin(u * 31)), 40, 8), brass, -0.15);
  // branches: [height up the trunk, angle, reach, rise], each curving up to a drip pan and a cream candle
  const arms = [[0.32, 0.2, 0.3, 0.16], [0.32, PI + 0.2, 0.3, 0.16], [0.46, 1.4, 0.22, 0.17], [0.46, PI + 1.5, 0.2, 0.2], [0.58, -0.5, 0.18, 0.2], [0.58, PI - 0.6, 0.17, 0.2]];
  for (const [yy, a, rr, rise] of arms) {
    const b = V3(x, y + yy, z), e = V3(x + cos(a) * rr, y + yy + rise, z + sin(a) * rr);
    A.add(tube([b, V3(x + cos(a) * rr * 0.5, y + yy - 0.03, z + sin(a) * rr * 0.5), V3(x + cos(a) * rr * 0.95, y + yy + rise * 0.3, z + sin(a) * rr * 0.95), e], u => 0.012 * (1 - 0.35 * u), 18, 6), brass, -0.15);
    // a curl and a little brass leaf on each branch
    const m = V3(x + cos(a) * rr * 0.55, y + yy - 0.02, z + sin(a) * rr * 0.55); A.add(new THREE.TorusGeometry(0.022, 0.004, 4, 12, PI * 1.5), brass, -0.15, [m.x, m.y - 0.02, m.z], [0, -a + PI / 2, 0]);
    leaf(A, OAKG, m.x, m.y + 0.01, m.z, 0.06, -a + 0.8, -0.5, '#c8a050', -0.15);
    A.add(lathe([[0.001, 0], [0.045, 0], [0.05, 0.012], [0.02, 0.01], [0.015, 0.025], [0.001, 0.025]], 14), brass, -0.15, [e.x, e.y - 0.025, e.z]);
    KIT.candle(A, e.x, e.y, e.z, 0.12 + A.R() * 0.08, 0.02, CREAM, { drips: 7 });
  }
  A.add(lathe([[0.001, 0], [0.05, 0], [0.055, 0.012], [0.02, 0.01], [0.015, 0.025], [0.001, 0.025]], 14), brass, -0.15, [x, y + H - 0.02, z]);
  KIT.candle(A, x, y + H, z, 0.17, 0.022, CREAM, { drips: 8, smoke: 1.6 });
}
// an open book of vows, a red ribbon over the front edge with a little brass bell on it
function openBook(A, x, y, z, yaw = 0, s = 1, ribbonDrop = 0) {
  const W = 0.15 * s, D = 0.21 * s, c = cos(yaw), sn = sin(yaw), Pp = (a, h, b) => V3(x + a * c + b * sn, y + h, z - a * sn + b * c);
  const leather = v => mix('#2a0a10', '#6a1a22', 0.5 + 0.3 * n3(v.x * 40, v.y * 40, v.z * 40));
  for (const sd of [-1, 1]) {
    A.add(new THREE.BoxGeometry(W + 0.012, 0.014, D + 0.014).translate(sd * (W / 2 + 0.003), 0, 0), leather, 0, [x, y + 0.007, z], [0, yaw, sd * 0.08]);
    A.add(new THREE.BoxGeometry(W * 0.96, 0.024, D * 0.96).translate(sd * (W / 2), 0.012, 0), '#d8c8a0', 0.05, [x, y + 0.006, z], [0, yaw, sd * 0.08]);
    const g = new THREE.PlaneGeometry(W, D, 10, 2).rotateX(-PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + W / 2) / W; p.setX(i, sd * (u * W * 0.98 + 0.004)); p.setY(i, 0.03 + 0.03 * sin(min(1, u * 1.6) * PI / 2) * (1 - u * 0.4)); }
    g.computeVertexNormals(); A.addThin(g, mix('#e8d8b4', '#fff2d4', 0.5), 0.12, [x, y, z], [0, yaw, 0]);
    // lines of writing, the first one red; a gold-leaf initial
    for (let l = 0; l < 11; l++) { const bz = -D * 0.4 + l * D * 0.075, len = W * (0.5 + 0.3 * ((l * 7) % 3) / 2), a = sd * (W * 0.14 + len / 2 + 0.01), u = abs(a) / W, h = 0.032 + 0.03 * sin(min(1, u * 1.6) * PI / 2) * (1 - u * 0.4); const q = Pp(a, h, bz);
      A.add(new THREE.BoxGeometry(len, 0.001, 0.004), l === 0 ? '#8a1a20' : '#3a2a20', l === 0 ? 0.2 : 0, [q.x, q.y, q.z], [0, yaw, 0]); }
    if (sd < 0) { const q = Pp(-W * 0.82, 0.062, -D * 0.36); A.add(new THREE.BoxGeometry(0.026, 0.002, 0.026), OLDGOLD, -0.5, [q.x, q.y, q.z], [0, yaw, 0]); }
    for (const dz of [-1, 1]) { const q = Pp(sd * (W + 0.002), 0.008, dz * D / 2); A.add(new THREE.BoxGeometry(0.03, 0.016, 0.03), OLDGOLD, -0.3, [q.x, q.y, q.z], [0, yaw, 0]); }
  }
  // the ribbon from the spine, over the front edge, down; a little bell at its end
  const pts = [Pp(0, 0.04, -D * 0.4), Pp(0, 0.033, 0), Pp(0.004, 0.03, D * 0.5), Pp(0.01, 0.005, D * 0.56)];
  if (ribbonDrop) { pts.push(Pp(0.014, -0.012, ribbonDrop), Pp(0.016, -0.12, ribbonDrop + 0.01), Pp(0.018, -0.2, ribbonDrop + 0.005)); }
  else pts.push(Pp(0.012, 0.0, D * 0.7));
  A.add(KIT.wire(pts, 0.006, '#a8182c', 0.12, 30, 3), null);
  const e = pts[pts.length - 1]; A.add(KIT.bellGeo(0.035), metalFn('#e0b860', '#6a4214'), -0.3, [e.x, e.y - 0.042, e.z]);
}
// a red velvet cushion with gold piping and tassels, two gold rings standing in its cleft
function ringCushion(A, x, y, z, yaw = 0, s = 1.6) {
  const vel = v => mix('#4a0818', '#b0203a', 0.5 + 0.4 * n3(v.x * 40, v.y * 40, v.z * 40));
  const g = new THREE.SphereGeometry(1, 24, 14); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); p.setXYZ(i, Math.sign(X) * pow(abs(X), 0.5) * 0.1 * s, (Y * 0.035 * (1 - 0.35 * Math.exp(-X * X * 40) * (Y > 0 ? 1 : 0)) + 0.035) * s, Math.sign(Z) * pow(abs(Z), 0.5) * 0.085 * s); }
  g.computeVertexNormals(); A.add(g, vel, 0.02, [x, y, z], [0, yaw, 0]);
  const c = cos(yaw), sn = sin(yaw), Pp = (a, h, b) => [x + a * c + b * sn, y + h, z - a * sn + b * c];
  // gold piping round the edge, gold tassels at the corners
  const rim = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * TAU, X = Math.sign(cos(t)) * pow(abs(cos(t)), 0.5) * 0.1 * s, Z = Math.sign(sin(t)) * pow(abs(sin(t)), 0.5) * 0.085 * s; rim.push(V3(...Pp(X, 0.036 * s, Z))); }
  A.add(KIT.wire(rim, 0.004 * s, OLDGOLD, -0.35, 80, 4), null);
  for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const q = Pp(a * 0.1 * s, 0.036 * s, b * 0.085 * s); tassel(A, q[0], q[1] - 0.01, q[2], 0.06, 0.6); }
  for (const [a, tilt] of [[-0.022, 0.3], [0.022, -0.3]]) {
    const q = Pp(a * s, 0.115 * s * 0.62 + 0.012, 0), w = yaw + PI / 2 + tilt;
    A.add(new THREE.TorusGeometry(0.032, 0.0065, 10, 36), gold, -0.7, q, [0, w, 0]);
    A.add(new THREE.OctahedronGeometry(0.008, 0), '#ff6a8a', 0.9, [q[0], q[1] + 0.036, q[2]]);
  }
}
// a lupine spike: a stem with a cone of purple florets
function lupine(A, x, z, h, cols = ['#e2ccf6', '#9a6ad8', '#5a3a9a']) {
  A.add(new THREE.CylinderGeometry(0.004, 0.006, h, 4), '#3a5a2a', 0, [x, h / 2, z]);
  const n = (h * 70) | 0; for (let i = 0; i < n; i++) { const u = i / n, a = i * 2.4, r = 0.028 * (1 - u * 0.75); A.add(new THREE.OctahedronGeometry(0.011 * (1 - 0.5 * u), 0), mix(cols[2], u > 0.6 ? cols[0] : cols[1], u), 0.18, [x + cos(a) * r, h * 0.45 + u * h * 0.58, z + sin(a) * r]); }
  for (let l = 0; l < 4; l++) { const a = A.R() * TAU, m = V3(x, 0.05, z), e = V3(x + cos(a) * 0.1, 0.08, z + sin(a) * 0.1); A.soup.quad(m, V3((m.x + e.x) / 2 - sin(a) * 0.02, 0.09, (m.z + e.z) / 2 + cos(a) * 0.02), e, V3((m.x + e.x) / 2 + sin(a) * 0.02, 0.09, (m.z + e.z) / 2 - cos(a) * 0.02), '#3a5a2a'); }
}
// a draped length of red cloth with a gold hem, hanging from p, w wide, L long, facing yaw
function cloth(A, p, w, L, yaw) {
  const g = new THREE.PlaneGeometry(w, L, 8, 10), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const X = q.getX(i), Y = q.getY(i), u = (L / 2 - Y) / L; q.setZ(i, 0.025 * sin(X / w * 3 * TAU + u * 2) * (0.3 + u)); q.setX(i, X * (1 - 0.25 * u)); }
  g.translate(0, -L / 2, 0); g.computeVertexNormals();
  A.addThin(g, v => (v.y < -L + 0.04 ? [OLDGOLD, -0.35] : [mix('#4a0614', '#a8162c', 0.5 + 0.4 * sin(v.x * 60)), 0.04]), 0, [p.x, p.y, p.z], [0, yaw, 0]);
}

export function dress(A, M) {
  const top = M.topY, fl = M.floorY, A6 = M.A6, RC = M.Rc;
  const cornerPt = (k, r = RC, y = 0) => V3(sin(M.cang[k]) * r, y, cos(M.cang[k]) * r);
  // ---------------------------------------------------------------- the bell, its chain and its rope
  A.sec('bell');
  const S = 0.68, mouth = 1.8; theBell(A, 0, mouth, 0, S, M.eave);
  const rope = [V3(0, mouth - 0.075, 0), V3(0.005, mouth - 0.35, 0.01), V3(0.02, 1.4, 0.03), V3(0.05, top + 0.12, 0.08), V3(0.1, top + 0.03, 0.22), V3(0.28, top + 0.03, 0.32), V3(0.36, top + 0.03, 0.18), V3(0.22, top + 0.03, 0.06), V3(0.06, top + 0.032, 0.2), V3(-0.02, top + 0.03, 0.42), V3(0.02, top + 0.028, 0.62)];
  braid(A, rope, 0.024, 46);
  tassel(A, 0.004, mouth - 0.3, 0.01, 0.2, 1.3);           // the woven knot and tassel below the clapper
  tassel(A, 0.04, top + 0.06, 0.68, 0.1, 0.9);               // the rope's end on the table
  // ---------------------------------------------------------------- on the table
  A.sec('table');
  candelabrum(A, -0.78, top, -0.18, 0.95);
  candleCluster(A, -0.48, top, -0.42, 2, CREAM, { spread: 0.06, hmin: 0.07, hmax: 0.12, r: 0.02 });
  KIT.candle(A, -1.02, top, 0.42, 0.2, 0.03, CREAM, { drips: 9 });
  KIT.candle(A, -0.92, top, 0.58, 0.09, 0.024, CREAM, { drips: 6 });
  KIT.candle(A, 0.9, top, -0.42, 0.26, 0.034, LILAC, { drips: 10, smoke: 1.4 });
  KIT.candle(A, 1.04, top, -0.26, 0.14, 0.028, LILAC, { drips: 8 });
  KIT.candle(A, 0.98, top, -0.62, 0.08, 0.024, LILAC, { drips: 5 });
  openBook(A, -0.44, top, 0.96, 0.22, 1.8, 0.44);
  ringCushion(A, 0.62, top, 0.74, -0.35, 2.0);
  // a small brass singing bowl and its striker
  A.add(lathe([[0.001, 0], [0.06, 0], [0.1, 0.035], [0.115, 0.07], [0.11, 0.072], [0.095, 0.04], [0.055, 0.012], [0.001, 0.012]], 28), brass, -0.2, [0.55, top, -0.32]);
  A.add(new THREE.TorusGeometry(0.112, 0.004, 4, 40), OLDGOLD, -0.4, [0.55, top + 0.07, -0.32], [PI / 2, 0, 0]);
  A.add(new THREE.CylinderGeometry(0.008, 0.01, 0.2, 8).rotateZ(PI / 2), '#5a3a20', 0, [0.6, top + 0.01, -0.1], [0, 0.5, 0]);
  // acorns, oak leaves and maple leaves
  for (const [x, z, s] of [[0.06, 1.02, 1.3], [0.12, 1.08, 1.2], [0.02, 1.12, 1.1], [0.16, 0.96, 1.2], [-0.95, 0.12, 1.1], [0.95, 0.2, 1.0]]) acorn(A, x, top, z, s);
  for (const [x, z, a] of [[0.08, 0.9, 0.3], [0.22, 1.02, 2.0], [-0.08, 1.06, 4.0], [-0.9, 0.22, 1.0]]) oakLeaf(A, x, top + 0.004, z, 0.11, a);
  for (const [x, z] of [[-0.98, 0.8], [0.3, 1.2], [0.98, 0.5], [-0.6, -0.8], [0.2, -0.9], [-1.15, -0.2]]) mapleLeaf(A, x, top + 0.005, z, 0.12 + A.R() * 0.04, A.R() * TAU);
  // ---------------------------------------------------------------- the arches: Kore's threads with bells, red cloth
  A.sec('arches');
  for (let k = 0; k < 6; k++) {
    const a = k * PI / 3, c = cos(a), sn = sin(a), P_ = (x, y, zz) => V3(x * c + zz * sn, y, -x * sn + zz * c), zz = A6 - 0.2;
    P.threads(A, P_(-RC / 2 + 0.2, M.spring + 0.02, zz), P_(RC / 2 - 0.2, M.spring + 0.02, zz), 0.3, 5);
    P.threads(A, P_(-RC / 2 + 0.24, M.spring + 0.32, zz - 0.04), P_(RC / 2 - 0.24, M.spring + 0.32, zz - 0.04), 0.18, 3);
    if (k === 3) continue;
    for (const sx of [-1, 1]) cloth(A, P_(sx * (RC / 2 - 0.3), M.spring + 0.28, zz + 0.04), 0.3, 0.7 + A.R() * 0.2, a - sx * 0.5);
  }
  // ivy along the eaves, sprays of wisteria at three corners
  for (const k of [0, 1, 4, 5]) {
    const p0 = cornerPt(k, RC + 0.16, M.ctop + 0.02), p1 = cornerPt((k + 1) % 6, RC + 0.16, M.ctop + 0.02), m = p0.clone().lerp(p1, 0.5); m.y -= 0.12;
    vine(A, [p0, p0.clone().lerp(m, 0.5).add(V3(0, -0.03, 0)), m, m.clone().lerp(p1, 0.5).add(V3(0, 0.02, 0)), p1], 0.012, 34, 5 + k, ['#2e4a1c', '#6a7a2a']);
  }
  for (const k of [0, 2, 5]) { const p = cornerPt(k, RC + 0.2, M.eave); wisteria(A, p, 0.55, 1.0); wisteria(A, V3(p.x * 0.97 + 0.05, p.y, p.z * 0.97), 0.4, 0.9); }
  // a gold ten-pointed star finial on the roof, gold knops and little stars on the pinnacles
  A.add(new THREE.CylinderGeometry(0.014, 0.024, 0.26, 8), gold, -0.4, [0, M.roofTop + 0.11, 0]);
  A.add(ell(0.035, 0.03, 0.035, 10, 8), gold, -0.4, [0, M.roofTop + 0.04, 0]);
  A.add(KIT.star5(0.15, 0.03, 10, 0.5), gold, -0.9, [0, M.roofTop + 0.38, 0]);
  for (let k = 0; k < 6; k++) { const p = cornerPt(k); A.add(ell(0.03, 0.045, 0.03, 10, 8), gold, -0.45, [p.x, M.pinTop + 0.03, p.z]); A.add(KIT.star5(0.04, 0.01, 10, 0.5), gold, -0.6, [p.x, M.pinTop + 0.11, p.z], [0, M.cang[k], 0]); }
  // gilded crockets curling up the pinnacles' edges
  for (let k = 0; k < 6; k++) { const ca = M.cang[k], c0 = cornerPt(k);
    for (let i = 1; i <= 5; i++) { const u = i / 6.2, y = M.pinBase + (M.pinTop - M.pinBase) * u, Rh = 0.17 * (1 - u) + 0.012 * u;
      for (let j = 0; j < 4; j++) { const b = PI / 4 + j * PI / 2 + ca, px = c0.x + sin(b) * (Rh + 0.02), pz = c0.z + cos(b) * (Rh + 0.02);
        A.add(ell(0.026, 0.014, 0.012, 6, 4), v => [mix('#7a6470', '#d8a850', 0.5 + 0.4 * sin(v.y * 200)), -0.2], 0, [px, y, pz], [0, b, -0.7]); } } }
  // ---------------------------------------------------------------- roots: old, gnarled, over the platform's foot and the steps
  A.sec('roots');
  const roots = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU + 0.3 + (A.R() - 0.5) * 0.3, r0 = M.bodyR - 0.03, y0 = 0.55 + A.R() * 0.25, out = 2.95 + A.R() * 0.4, side = (A.R() < 0.5 ? -1 : 1) * (0.35 + A.R() * 0.3), wob = () => (A.R() - 0.5) * 0.06;
    const at_ = (r, y, tw = 0) => V3(sin(a + tw) * r, y, cos(a + tw) * r);
    roots.push([[at_(r0, y0), at_(r0 + 0.07, 0.43 + wob(), 0.03), at_(1.6, 0.33 + wob(), side * 0.15), at_(1.95, 0.33, side * 0.3), at_(2.3, 0.32 + wob(), side * 0.42), at_(2.5, 0.25, side * 0.5), at_(2.62, 0.14, side * 0.55), at_(2.8, 0.06, side * 0.62), at_(out, 0.0, side * 0.8)], 0.09 + A.R() * 0.035]);
  }
  for (let k = 0; k < 6; k++) { if (k === 0 || k === 5) continue; const p = cornerPt(k), a = M.cang[k] + (A.R() - 0.5) * 0.5;
    roots.push([[V3(p.x * 0.99, 0.64, p.z * 0.99), V3(p.x * 1.08, 0.5, p.z * 1.08), V3(p.x * 1.14, 0.32, p.z * 1.14), V3(sin(a) * 2.55, 0.26, cos(a) * 2.55), V3(sin(a) * 2.75, 0.08, cos(a) * 2.75), V3(sin(a + 0.12) * 3.2, 0.0, cos(a + 0.12) * 3.2)], 0.075]); }
  const RPAL = ['#2a2024', '#6a5a5a', '#94848a'];
  roots.forEach(([rp, th], i) => { const g = KIT.bough(A, rp, u => th * 1.35 * (1.1 - 0.75 * u) * (1 + 0.18 * sin(u * 23 + i)), 30 + i * 3, 44, 7, { pal: RPAL, moss: 0.8, ridges: 4, twist: 7 }); if (i % 2 === 0) KIT.mossOn(A, g, 90, 0.028, 7 + i);
    // a side rootlet
    const cv = g.userData.curve, m = cv.getPointAt(0.55), d = cv.getTangentAt(0.55), sd = V3(-d.z, 0, d.x).normalize().multiplyScalar(i % 2 ? 1 : -1);
    KIT.bough(A, [m, m.clone().addScaledVector(sd, 0.25).add(V3(0, -0.04, 0)), m.clone().addScaledVector(sd, 0.55).addScaledVector(d, 0.3).setY(0.0)], u => th * 0.45 * (1 - 0.7 * u), 70 + i, 14, 5, { pal: RPAL }); });
  // ---------------------------------------------------------------- the old oaks behind, their roots running out
  A.sec('oaks');
  const tips = [];
  const oak = (T0, lean, H, seed, branches) => {
    const trunk = [T0, V3(T0.x + lean[0] * 0.2, 1.3, T0.z + lean[1] * 0.2), V3(T0.x + lean[0] * 0.55, 2.8, T0.z + lean[1] * 0.5), V3(T0.x + lean[0], H, T0.z + lean[1])];
    KIT.bough(A, trunk, u => 0.62 * (1 - 0.5 * u) * (1 + 0.6 * pow(1 - u, 6)), seed, 40, 14, { pal: BARK, moss: 0.7, ridges: 6, twist: 4 });
    const tc = new THREE.CatmullRomCurve3(trunk);
    for (const [u, a, el, L] of branches) {
      const b0 = tc.getPointAt(u), d = V3(sin(a) * cos(el), sin(el), cos(a) * cos(el)).normalize();
      const bp = [b0, b0.clone().addScaledVector(d, L * 0.35).add(V3(0, 0.35, 0)), b0.clone().addScaledVector(d, L * 0.7).add(V3(0, 0.3, 0)), b0.clone().addScaledVector(d, L).add(V3(0, -0.15, 0))];
      KIT.bough(A, bp, v => 0.24 * (1 - 0.8 * v), seed + a * 3, 24, 8, { pal: BARK, moss: 0.5 });
      const bc = new THREE.CatmullRomCurve3(bp);
      for (const v of [0.5, 0.8]) { const p0 = bc.getPointAt(v), tw = V3(p0.x + (A.R() - 0.5) * 1.1, p0.y + 0.3 + A.R() * 0.5, p0.z + (A.R() - 0.5) * 0.8); KIT.bough(A, [p0, p0.clone().lerp(tw, 0.5).add(V3(0, 0.1, 0)), tw], w => 0.06 * (1 - 0.8 * w), seed + 40 + v * 9 + a, 8, 5, { pal: BARK }); tips.push(tw); }
      tips.push(bp[3]);
    }
    // great roots flaring at its foot
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + seed, L = 1.2 + A.R() * 1.0; KIT.bough(A, [V3(T0.x, 0.6, T0.z), V3(T0.x + sin(a) * 0.55, 0.2, T0.z + cos(a) * 0.55), V3(T0.x + sin(a) * L, -0.02, T0.z + cos(a) * L)], u => 0.3 * (1 - 0.8 * u), seed + k * 7, 16, 8, { pal: BARK, moss: 0.8 }); }
  };
  oak(V3(-5.6, -0.2, -3.0), [0.5, 0.2], 4.8, 11, [[0.62, 0.9, 0.45, 3.2], [0.75, 0.2, 0.55, 2.6], [0.9, -0.8, 0.5, 2.4], [0.55, 2.4, 0.3, 2.6], [0.95, 1.6, 0.75, 2.0], [0.8, -2.2, 0.4, 2.2]]);
  oak(V3(5.5, -0.2, -3.6), [-0.4, 0.3], 5.0, 23, [[0.6, -0.9, 0.42, 3.0], [0.78, -0.2, 0.55, 2.6], [0.92, 0.8, 0.5, 2.4], [0.5, -2.4, 0.3, 2.4], [0.95, -1.6, 0.75, 2.0], [0.82, 2.2, 0.4, 2.2]]);
  oak(V3(2.8, -0.2, -7.6), [0.1, -0.2], 5.4, 37, [[0.7, 0.6, 0.5, 2.6], [0.8, -0.6, 0.5, 2.6], [0.95, 0.0, 0.8, 1.8], [0.6, 2.8, 0.4, 2.2]]);
  // leaf masses on the tips, kept off the gazebo: dark olive with violet and gold, oak leaves over their skins, wisteria
  for (const c of tips) {
    if (hypot(c.x, c.z) < 2.6 && c.y < 6.2) c.y = 6.2 + A.R() * 0.4;
    for (let m = 0; m < 2; m++) {
      const cc = V3(c.x + (A.R() - 0.5) * 0.7, c.y + (A.R() - 0.2) * 0.5, c.z + (A.R() - 0.5) * 0.6), R = 0.4 + A.R() * 0.18, sd = A.R() * 9;
      const blob = new THREE.IcosahedronGeometry(1, 1), bp = blob.attributes.position;
      for (let i = 0; i < bp.count; i++) { const v = V3(bp.getX(i), bp.getY(i), bp.getZ(i)), k = 1 + 0.32 * n3(v.x * 2 + sd, v.y * 2, v.z * 2 + sd); bp.setXYZ(i, v.x * R * k, v.y * R * 0.72 * k, v.z * R * k); }
      blob.computeVertexNormals(); A.add(blob, v => mix('#1a1622', '#3a3a24', 0.5 + 0.5 * (v.y / R)), 0.03, [cc.x, cc.y, cc.z]);
      for (let k = 0; k < 56; k++) {
        const u = A.R() * TAU, w = Math.acos(2 * A.R() - 1) * 0.9, n = V3(sin(w) * cos(u), cos(w), sin(w) * sin(u)), p = V3(cc.x + n.x * R * 1.02, cc.y + n.y * R * 0.74, cc.z + n.z * R * 1.02);
        const rnd = V3(A.R() - 0.5, A.R() - 0.5, A.R() - 0.5), d = n.clone().cross(rnd).normalize(), sv = n.clone().cross(d).normalize(), L = 0.16 + A.R() * 0.09, wd = L * 0.3;
        const rr = A.R(), col = rr < 0.12 ? mix('#c8a040', '#e0c060', A.R()) : rr < 0.3 ? mix('#5a3a7a', '#9a72c8', A.R()) : mix('#2a3218', '#6a6a2a', 0.3 + 0.5 * n.y + 0.2 * A.R()), lift = n.clone().multiplyScalar(0.02);
        A.soup.quad(p.clone().add(lift), p.clone().addScaledVector(d, L * 0.45).addScaledVector(sv, wd).addScaledVector(n, 0.03), p.clone().addScaledVector(d, L).addScaledVector(n, 0.015), p.clone().addScaledVector(d, L * 0.45).addScaledVector(sv, -wd).addScaledVector(n, 0.03), col, rr < 0.12 ? 0.25 : 0.1);
      }
      if (A.R() < 0.35) wisteria(A, V3(cc.x, cc.y - R * 0.6, cc.z), 0.45 + A.R() * 0.3, 1.1);
    }
  }
  // ---------------------------------------------------------------- the ground: wet flagstones, leaves, flowers
  A.sec('ground');
  for (let ring = 0; ring < 3; ring++) {
    const r0 = 3.05 + ring * 0.52, n = 16 + ring * 4;
    for (let k = 0; k < n; k++) { const a = (k + (ring % 2) * 0.5) / n * TAU + (A.R() - 0.5) * 0.05; if (ring === 2 && A.R() < 0.35) continue; const w = TAU * r0 / n - 0.06, d = 0.46;
      const g = KIT.block(w, 0.05, d, { bevel: 0.015, rough: 0.006, seed: k + ring * 31, seg: 0.12 }); A.add(g, v => [mix('#2a2232', '#6a5a72', 0.35 + 0.35 * n3(v.x * 3 + k, v.y * 3, v.z * 3 + ring) + 0.15 * sin(v.x * 9)), 0.02], 0, [sin(a) * r0, -0.005, cos(a) * r0], [0, a, 0]); }
  }
  for (let k = 0; k < 120; k++) { const a = A.R() * TAU, r = 2.2 + A.R() * 2.8, x = sin(a) * r, z = cos(a) * r, y = r < 2.4 ? fl : r < 2.72 ? M.stepY[0] : 0.025; mapleLeaf(A, x, y + 0.004 + (k % 5) * 0.0005, z, 0.1 + A.R() * 0.06, A.R() * TAU, (A.R() - 0.5) * 0.3); }
  for (let k = 0; k < 40; k++) { const a = A.R() * TAU, r = 1.6 + A.R() * 0.8, x = sin(a) * r, z = cos(a) * r; oakLeaf(A, x, fl + 0.004 + (k % 4) * 0.0005, z, 0.08 + A.R() * 0.04, A.R() * TAU, 0, mix(pick(A, OAK), '#7a5a2a', 0.4)); }
  for (let k = 0; k < 34; k++) { const a = (A.R() - 0.5) * 3.6 + (k % 2 ? 0 : PI), r = 3.4 + A.R() * 1.8; lupine(A, sin(a) * r, cos(a) * r, 0.35 + A.R() * 0.4); }
  for (let k = 0; k < 40; k++) { const a = A.R() * TAU, r = 3.2 + A.R() * 2.2; KIT.flower(A, sin(a) * r, 0, cos(a) * r, 0.06 + A.R() * 0.14, { col: A.R() < 0.6 ? '#f4eef8' : '#d8b8f0', s: 1.1 + A.R() * 0.5 }); }
  for (const [a, r, s] of [[60, 3.6, 1.1], [-60, 3.7, 1.0], [110, 3.5, 1.2], [-115, 3.4, 1.1], [150, 3.3, 1.0], [-150, 3.4, 1.0], [25, 4.6, 0.9], [-30, 4.5, 1.0]]) KIT.fern(A, sin(a * DEG) * r, 0, cos(a * DEG) * r, s, '#34502a');
  P.lilacBush(A, -3.6, 0, 1.0, 1.1); P.lilacBush(A, 3.7, 0, 0.6, 1.0); P.lilacBush(A, -2.9, 0, -2.4, 1.2); P.lilacBush(A, 3.0, 0, -2.2, 1.1);
  // ---------------------------------------------------------------- the golden shaft: motes drifting down through it, fireflies
  for (let k = 0; k < 170; k++) { const u = A.R(), p = V3(4.6, 7.4, -2.6).lerp(V3(1.6, 1.0, 0.6), u); p.add(V3((A.R() - 0.5) * 1.0 * (0.4 + u), (A.R() - 0.5) * 0.5, (A.R() - 0.5) * 1.0 * (0.4 + u))); A.add(new THREE.OctahedronGeometry(0.008 + A.R() * 0.01, 0), A.R() < 0.7 ? '#ffe0a0' : '#fff0c8', 1.8, [p.x, p.y, p.z]); }
  for (let k = 0; k < 40; k++) { const a = A.R() * TAU, r = 2.6 + A.R() * 2.6, y = 0.4 + A.R() * 3.4; A.add(new THREE.OctahedronGeometry(0.012 + A.R() * 0.008, 0), A.R() < 0.6 ? '#ffd870' : '#e8c8ff', 2.0, [sin(a) * r, y, cos(a) * r]); }
}
