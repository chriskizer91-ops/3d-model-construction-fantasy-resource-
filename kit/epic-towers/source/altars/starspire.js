// T02 · The Star-Reader's Spire (Frostcrown Peaks, wondrous). Pass 2: a frost-wizard's building you can walk into.
// The stone (bake/starspire.js): the three-step base, the gabled door portal, four hollow storeys and the observatory
// drum with real window holes, five floors, the spiral stair with its parapet and guard rings, the corbelled balcony
// with a pierced parapet, the slate dome painted inside as the night sky, the pedestal.
// Here: glass, doors and every furnishing. Floor by floor: the frost kitchen (a hearth of cold blue fire, the bubbling
// cauldron, shelves of glowing jars, herbs drying, rune stones circling over a rune ring), the library (shelves, the
// reading desk, books and candles floating in a slow ring, the snowy owl on its perch), the bedchamber (a canopied
// bed, a wardrobe, a tub of glowing bath water, star lanterns), the scrying room (a crystal orb over a rune circle,
// rune stones orbiting it, a workbench, crystals), the observatory (the great telescope out through the dome's slit,
// a star-chart desk, a globe, an orrery hanging from the dome's hub). Glowing purple foxglove everywhere, inside and
// out. Outside: the armillary sphere turning round its white star, the balcony orrery, snow and icicles, lanterns.
import { KIT, P, V3, THREE, tube, lathe, ell, warp, TAU, DEG, WAX, SILVER, BRASS, metalFn, mix, n3, sst, candleCluster, R2, pick } from '../dress/common.js';
const { sin, cos, PI, hypot, abs, atan2, sqrt, min, max, floor } = Math;

const H = 31;
// walking levels, the stair, as in the bake (also in META)
const LV = [0.66, 5.26, 9.86, 14.46, 19.06];
export const LOOK = {
  name: "The Star-Reader's Spire", kind: 'Wizard', height: H, land: 'Frostcrown Peaks', mood: 'Wondrous', seed: 202,
  pals: [
    { dark: '#26395e', light: '#d4e3f6', metal: '#eef4fc', moss: '#f6faff', glow: '#a8d6ff' },   // 0 frosted blue-white stone, silver inlay
    { dark: '#141d30', light: '#5a6e90', metal: '#eef4fc', moss: '#f4f8ff', glow: '#a8d6ff' },   // 1 the dome's blue slates
    { dark: '#2a170a', light: '#b07c4a', metal: '#e0c890', moss: '#c8b898', glow: '#ffd08a' },   // 2 oak boards and beams
    { dark: '#363a52', light: '#d6d4dc', metal: '#eef4fc', moss: '#f0f4ff', glow: '#b8b4ff' },   // 3 the inside stone, warmer, violet-silver runes
    { dark: '#060a1e', light: '#243464', metal: '#f4e4b0', moss: '#ffffff', glow: '#eef2ff' },   // 4 the painted night sky in the dome
  ],
  glowGain: 0.9, self: 0.2,
  candle: { color: '#ffcf8a', n: 4, dist: 4.5, k: 0.45 },
  lights: [
    { p: [0, 28.8, 0], c: '#f2f6ff', i: 3.4, d: 26, flick: 0.03 },           // the armillary's star
    { p: [-0.9, 2.6, 1.1], c: '#ffb470', i: 1.6, d: 6.5, flick: 0.06 },      // the frost kitchen (lamps and the cauldron)
    { p: [0.2, 7.9, 1.0], c: '#ffc07a', i: 1.3, d: 6.0, flick: 0.05 },       // the library
    { p: [0.0, 12.6, 0.9], c: '#ffb8a0', i: 1.2, d: 5.5, flick: 0.05 },      // the bedchamber
    { p: [0.0, 16.9, 1.1], c: '#b49cff', i: 1.6, d: 6.0, flick: 0.08 },      // the scrying room, violet
    { p: [0.4, 21.5, 0.6], c: '#ffc888', i: 1.4, d: 6.5, flick: 0.05 },      // the observatory
  ],
  sky: { hemi: '#6e90cc', hemiI: 0.6, ground: '#121a2a', moon: '#cfe0ff', moonI: 1.25, fog: '#24365a', fogD: 0.0048, top: '#01040b', horizon: '#284270',
    grass: '#8ea6cc', grass2: '#7890b8', dayGrass: '#e6eef8', dayGrass2: '#c6d4e8' },
  view: { target: [0, 14.5, 0], close: [22, 8, 41], far: [30, 12, H * 2.1], fov: 45 },
  // walk mode: arrive on the path facing the door; one stop per floor; big furniture to bump into
  walk: {
    start: [0, 0, 9.6, 0],
    floors: [
      { name: 'Frost kitchen', at: [0.9, LV[0], 1.9, 0.75] },
      { name: 'Library', at: [-0.9, LV[1], 0.75, -2.3] },
      { name: 'Bedchamber', at: [-1.55, LV[2], -0.4, -2.3] },
      { name: 'Scrying room', at: [1.4, LV[3], 0.6, 1.75] },
      { name: 'Observatory', at: [-0.6, LV[4], 1.4, -1.6] },
      { name: 'Balcony', at: [0, LV[4], 3.4, PI] },
    ],
    solid: [],
  },
};
const SOLID = LOOK.walk.solid;
const solid = (x0, y0, z0, x1, y1, z1) => SOLID.push([min(x0, x1), min(y0, y1), min(z0, z1), max(x0, x1), max(y0, y1), max(z0, z1)].map(v => +v.toFixed(2)));

// ------------------------------------------------------------------ colours
const ICE = v => mix('#7eaedc', '#f0f8ff', 0.45 + 0.35 * n3(v.x * 20, v.y * 20, v.z * 20) + 0.2 * sin(v.y * 90));
const SNOW = (v, n) => mix('#a6bcda', '#f6faff', 0.35 + 0.65 * max(0, n.y) + 0.08 * n3(v.x * 30, v.y * 30, v.z * 30));
const WOOD = v => mix('#2e1c10', '#76502e', 0.45 + 0.25 * sin(v.x * 70 + 3 * n3(v.x * 3, v.y * 12, v.z * 3)) + 0.25 * n3(v.x * 40, v.y * 4, v.z * 40));
const OAK = v => mix('#3a2412', '#8a5e36', 0.45 + 0.2 * sin(v.y * 50 + v.x * 30 + 3 * n3(v.x * 4, v.y * 4, v.z * 4)) + 0.2 * n3(v.x * 30, v.y * 30, v.z * 30));
const DARKWOOD = v => mix('#1c1008', '#4a2e18', 0.5 + 0.3 * n3(v.x * 25, v.y * 6, v.z * 25));
const SIL = metalFn(SILVER, '#4a5468', 40), BRS = metalFn(BRASS, '#5a3a14', 30), IRONC = metalFn('#5a6476', '#141820', 40);
const GLASS = v => [mix('#ffb04a', '#ffe6a8', 0.35 + 0.35 * n3(v.x * 6, v.y * 6, v.z * 6)), 1.15];
const STONEC = v => mix('#5a6680', '#b8c4d8', 0.5 + 0.3 * n3(v.x * 6, v.y * 6, v.z * 6));
const FOX = ['#3a0e5a', '#8a3ad0', '#d8a0ff'];   // foxglove: throat, bell, rim

// ------------------------------------------------------------------ small makers
function icicle(A, x, y, z, L, r, glow = 0.3) {
  const g = warp(new THREE.ConeGeometry(r, L, 5, 3).rotateX(PI), v => { const k = 1 + 0.18 * sin(v.y * 60 + x * 9); v.x *= k; v.z *= k; });
  A.add(g, ICE, glow, [x, y - L / 2, z]);
}
function drift(A, x, y, z, L, Hh, W, yaw = 0, o = {}) {
  const g = new THREE.PlaneGeometry(2, 2, o.nx || 14, o.nz || 6).rotateX(-PI / 2), p = g.attributes.position, sd = x * 3.7 + z * 1.3, edge = o.edge || '#8ea6cc';
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), w = p.getZ(i), r = (o.box ? max(abs(u) ** 6, abs(w) ** 2) ** 0.5 : hypot(u, w * (1 + 0.25 * n3(u * 2 + sd, 1, 2)))) * (1 + 0.12 * n3(u * 1.6 + sd, w * 1.6, 5));
    const f = Math.pow(max(0, 1 - r * r), o.box ? 0.5 : 1.6) * (1 + (o.lean || 0) * w) * (0.85 + 0.25 * n3(u * 2.5, w * 2.5 + sd, 9));
    p.setXYZ(i, u * L, r > 1 ? -0.012 : Hh * max(0, f) - (o.sink ?? Hh * 0.1), w * W);
  }
  g.computeVertexNormals();
  const hiC = o.soft ? '#bccde6' : '#f4f8ff';
  A.add(g, (v, n) => mix(edge, mix('#b0c2de', hiC, max(0, n.y) * 0.8 + 0.2), sst(0, Hh * (o.soft ? 0.9 : 0.35), v.y)), 0.03, [x, y, z], o.rot || [0, yaw, 0]);
}
function crystal(A, x, y, z, h, r, ax = 0, az = 0, glow = 0.45, cols = ['#6a9ad0', '#eaf6ff']) {
  const g = new THREE.CylinderGeometry(r, r * 1.05, h, 6, 1); g.translate(0, h / 2, 0);
  const tip = new THREE.ConeGeometry(r, r * 2.2, 6); tip.translate(0, h + r * 1.1, 0);
  for (const q of [g, tip]) A.add(q, v => [mix(cols[0], cols[1], 0.3 + 0.7 * v.y / (h + r * 2)), glow * (0.5 + 0.5 * v.y / (h + r * 2))], 0, [x, y, z], [ax, A.R() * TAU, az]);
}
function crystalCluster(A, x, y, z, n = 5, s = 1, cols, glow = 0.45) {
  for (let k = 0; k < n; k++) { const a = A.R() * TAU, d = A.R() * 0.1 * s, h = (0.15 + 0.4 * A.R()) * s * (k ? 1 : 1.5); crystal(A, x + cos(a) * d, y - 0.02, z + sin(a) * d, h, (0.03 + 0.025 * A.R()) * s, cos(a) * (0.2 + 0.4 * A.R()) * (k ? 1 : 0.2), sin(a) * (0.2 + 0.4 * A.R()) * (k ? 1 : 0.2), glow, cols); }
}
function starGeo(R, r, depth = 0.02, n = 10) {
  const sh = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i * PI / n, k = i % 2 ? r : R; const x = sin(a) * k, y = cos(a) * k; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return g;
}
const shapeOf = (pts, k = 1, ds = 0) => new THREE.Shape(pts.map(([s, t]) => new THREE.Vector2(s * k, t + ds)));
// a point on face k of a ten-sided wall: x across the face, y up, z out of it (z = 0 on the plane at apothem a)
const onFace = (k, a) => { const an = k * 36 * DEG; return (x, y, z) => [sin(an) * (a + z) + cos(an) * x, y, cos(an) * (a + z) - sin(an) * x]; };
function ringSnow(A, y, a0, a1, Rout, h = 0.12, skip = []) {
  for (let k = 0; k < 10; k++) { if (skip.includes(k)) continue; const an = k * 36 * DEG, am = (a0 + a1) / 2, half = Rout * sin(PI / 10) * 0.95;
    drift(A, sin(an) * am, y, cos(an) * am, half, h * (0.8 + 0.4 * A.R()), (a1 - a0) / 2 * 0.95, an, { lean: 0.7, edge: '#a8bcd8', sink: 0.01, nx: 12, nz: 4 }); }
}
function rimIcicles(A, y, a, R, per = 6, Lmax = 0.45, skip = []) {
  for (let k = 0; k < 10; k++) { if (skip.includes(k)) continue; const an = k * 36 * DEG, half = R * sin(PI / 10);
    for (let j = 0; j < per; j++) { if (A.R() < 0.25) continue; const x = (j + 0.5 + (A.R() - 0.5) * 0.6) / per * 2 * half - half, px = sin(an) * (a - 0.03) + cos(an) * x, pz = cos(an) * (a - 0.03) - sin(an) * x;
      icicle(A, px, y, pz, 0.06 + Lmax * A.R() * A.R() + (j % 3 === 0 ? Lmax * 0.4 : 0), 0.014 + 0.014 * A.R(), 0.3); } }
}
// a box placed by its centre, turned by yaw
const boxAt = (A, w, h, d, col, glow, x, y, z, yaw = 0) => A.add(new THREE.BoxGeometry(w, h, d), col, glow, [x, y, z], [0, yaw, 0]);
// local-to-world for furniture turned by yaw round (x, z)
const frameAt = (x, z, yaw) => (u, w) => [x + cos(yaw) * u + sin(yaw) * w, z - sin(yaw) * u + cos(yaw) * w];

// ------------------------------------------------------------------ foxglove: a spike of violet bells that glow
function foxglove(A, x, y, z, h = 0.9, s = 1, lean = 0) {
  const R = A.R, ang = R() * TAU, tilt = lean + (R() - 0.5) * 0.15, top = V3(x + sin(ang) * tilt * h, y + h, z + cos(ang) * tilt * h);
  const mid = V3((x + top.x) / 2 + (R() - 0.5) * 0.04, y + h * 0.5, (z + top.z) / 2 + (R() - 0.5) * 0.04);
  A.add(tube([V3(x, y, z), mid, top], 0.008 * s + 0.004, 8, 5), '#2e5a2a', 0.02);
  // the rosette of soft leaves at the foot
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + R(), L = (0.12 + 0.08 * R()) * s, c = V3(x + cos(a) * L, y + 0.03, z + sin(a) * L), b = V3(x, y + 0.01, z), sd = V3(-sin(a) * L * 0.35, 0.01, cos(a) * L * 0.35);
    A.soup.tri(b, c.clone().add(sd), c.clone().sub(sd), '#3a6a32', 0.02); A.soup.tri(c.clone().add(sd), V3(x + cos(a) * L * 1.5, y + 0.06, z + sin(a) * L * 1.5), c.clone().sub(sd), '#4a7a3a', 0.02); }
  // the bells, largest at the bottom, hanging from one side of the stalk, opening to violet light
  const nb = 9 + floor(R() * 6), side = R() * TAU;
  for (let i = 0; i < nb; i++) {
    const u = 0.28 + 0.7 * i / nb, p = V3(x + (top.x - x) * u, y + h * u, z + (top.z - z) * u), sz = (0.05 - 0.028 * u) * s, a = side + (i % 2 ? 0.7 : -0.7) + (R() - 0.5) * 0.5;
    const g = lathe([[0.001, 0], [sz * 0.35, 0.002], [sz * 0.55, sz * 0.6], [sz * 0.62, sz * 1.25], [sz * 0.8, sz * 1.6], [sz * 0.7, sz * 1.62]], 7);
    A.add(g, v => { const k = (v.y - p.y + sz * 1.6) / (sz * 1.6); return [mix(FOX[0], mix(FOX[1], FOX[2], sst(0.6, 1, k)), sst(0, 0.5, k)), 0.35 + 0.9 * sst(0.4, 1, k)]; }, 0,
      [p.x + sin(a) * sz * 0.9, p.y - sz * 0.2, p.z + cos(a) * sz * 0.9], [PI * 0.62, a, 0, 'YXZ']);
  }
  for (let i = 0; i < 4; i++) { const u = 0.95 + i * 0.015; A.add(new THREE.SphereGeometry(0.008 * s, 5, 4), '#7a4aa0', 0.4, [x + (top.x - x) * u, y + h * u, z + (top.z - z) * u]); }
}
function pot(A, x, y, z, r = 0.12, col = '#5a6a88', n = 3, h = 0.7) {
  A.add(lathe([[0.001, 0], [r * 0.7, 0], [r * 0.8, 0.02], [r, r * 1.3], [r * 1.1, r * 1.4], [r * 1.05, r * 1.45], [r * 0.9, r * 1.4], [0.001, r * 1.3]], 14), v => mix('#1e2638', col, 0.5 + 0.4 * n3(v.x * 20, v.y * 20, v.z * 20)), 0, [x, y, z]);
  for (let k = 0; k < n; k++) { const a = k / n * TAU + A.R(), d = n > 1 ? r * 0.45 : 0; foxglove(A, x + cos(a) * d, y + r * 1.32, z + sin(a) * d, h * (0.75 + 0.4 * A.R()), 0.9, 0.08); }
}
// a floating rune stone: a rough slab with a rune carved in glowing light on both faces
const RUNES = [[[0, -1, 0, 1], [0, 0.3, 0.6, 0.9], [0, -0.2, 0.6, 0.3]], [[0, -1, 0, 1], [0, 1, 0.6, 0.4], [0.6, 0.4, 0, -0.2]], [[-0.5, -1, 0, 1], [0, 1, 0.5, -1], [-0.3, 0, 0.3, 0]],
  [[0, -1, 0, 1], [-0.6, 0.6, 0.6, -0.6]], [[-0.5, 1, 0.5, -1], [-0.5, -1, 0.5, 1], [0, -1, 0, 1]], [[0, -1, 0, 1], [0, 1, 0.6, 0.6], [0.6, 0.6, 0, 0.2], [0, 0.2, 0.6, -1]]];
function runeStone(A, x, y, z, s = 0.2, yaw = 0, k = 0, glowC = '#a8d6ff') {
  A.add(KIT.rock(s * 0.75, s, s * 0.3, k * 3 + 1), v => mix('#3a4860', '#9aa8c4', 0.5 + 0.4 * n3(v.x * 15, v.y * 15, v.z * 15)), 0, [x, y, z], [0, yaw, (A.R() - 0.5) * 0.3]);
  const R0 = RUNES[k % RUNES.length];
  for (const sd of [1, -1]) for (const [ax, ay, bx, by] of R0) {
    const L = hypot(bx - ax, by - ay) * s * 0.55, cx = (ax + bx) / 2 * s * 0.5, cy = (ay + by) / 2 * s * 0.55, an = atan2(bx - ax, by - ay);
    const g = new THREE.BoxGeometry(0.012 * s / 0.2, L, 0.01); g.rotateZ(-an); g.translate(cx, cy, sd * s * 0.31); g.rotateY(yaw);
    A.add(g, glowC, 2.2, [x, y, z]);
  }
}
// a ring of rune stones bobbing round a centre, turning slowly
function runeRing(A, cx, cy, cz, r, n, s, speed, glowC) {
  KIT.movingPart(A, [cx, cy, cz], { axis: 'y', speed }, () => {
    for (let i = 0; i < n; i++) { const a = i / n * TAU, yy = cy + 0.12 * sin(i * 2.3); runeStone(A, cx + sin(a) * r, yy, cz + cos(a) * r, s * (0.8 + 0.4 * A.R()), a + PI / 2, i, glowC);
      for (let j = 0; j < 3; j++) A.add(new THREE.OctahedronGeometry(0.008 + 0.006 * A.R(), 0), glowC, 1.6, [cx + sin(a - 0.12 - j * 0.07) * r, yy + (A.R() - 0.5) * 0.08, cz + cos(a - 0.12 - j * 0.07) * r]); }
  });
}
// wisps: little drifting lights
function wisps(A, cx, cy, cz, rx, ry, rz, n, cols = ['#dff0ff', '#c8a8ff', '#ffe6b0']) {
  for (let k = 0; k < n; k++) A.add(new THREE.OctahedronGeometry(0.012 + 0.02 * A.R() * A.R(), 0), pick(A, cols), 1.2 + 1.4 * A.R(), [cx + (A.R() - 0.5) * 2 * rx, cy + (A.R() - 0.5) * 2 * ry, cz + (A.R() - 0.5) * 2 * rz]);
}
function book(A, x, y, z, w, h, d, yaw, col) {
  const g = new THREE.BoxGeometry(d, h, w); A.add(g, col, 0, [x, y + h / 2, z], [0, yaw, 0]);
  const pg = new THREE.BoxGeometry(d * 0.92, h * 0.9, w * 0.08); A.add(pg, '#e8dcc0', 0.02, [x + cos(yaw) * 0 + sin(yaw) * 0, y + h / 2, z], [0, yaw, 0], [1, 1, 1]);
}
const BOOKC = ['#5a1a2a', '#1e3a5a', '#2a4a2a', '#6a4a1a', '#3a2a5a', '#7a2a1a', '#1a2a3a', '#4a1a4a'];
// a bookcase against a wall: (x, z) the middle of its back, yaw so its front looks along (sin yaw, cos yaw)
function bookcase(A, x, y, z, yaw, w = 1.3, h = 2.4, d = 0.34, o = {}) {
  const F = frameAt(x, z, yaw), put = (u, yy, ww, hh, dd, col, glow = 0) => { const [px, pz] = F(u, ww === 0 ? 0 : dd); A.add(new THREE.BoxGeometry(ww, hh, 0.02 + 0), col, glow, [px, y + yy, pz], [0, yaw, 0]); };
  void put;
  const P3 = (u, yy, ww) => { const [px, pz] = F(u, ww); return [px, y + yy, pz]; };
  A.add(new THREE.BoxGeometry(w, h, 0.03), DARKWOOD, 0, P3(0, h / 2, 0.015), [0, yaw, 0]);
  for (const u of [-w / 2, w / 2]) A.add(new THREE.BoxGeometry(0.04, h, d), OAK, 0, P3(u, h / 2, d / 2), [0, yaw, 0]);
  const shelves = o.shelves || 5;
  for (let i = 0; i <= shelves; i++) { const yy = 0.06 + i * (h - 0.1) / shelves; A.add(new THREE.BoxGeometry(w, 0.035, d), OAK, 0, P3(0, yy, d / 2), [0, yaw, 0]);
    if (i === shelves) continue;
    let u = -w / 2 + 0.04; const top = (h - 0.1) / shelves - 0.06;
    while (u < w / 2 - 0.08) {
      if (A.R() < 0.08 && o.jars !== false) { const r = 0.045 + 0.02 * A.R(), [px, py, pz] = P3(u + r, yy + 0.02, d * 0.5); A.add(lathe([[0.001, 0], [r, 0], [r, r * 2.2], [r * 0.5, r * 2.6], [r * 0.5, r * 3.0], [0.001, r * 3.0]], 10), v => [pick(A, ['#7ad8ff', '#c890ff', '#a0ffd0', '#ffd890']), 0.9], 0, [px, py, pz]); u += r * 2 + 0.03; continue; }
      const bw = 0.025 + 0.035 * A.R(), bh = top * (0.65 + 0.33 * A.R()), lean = A.R() < 0.1 ? 0.25 : 0, [px, py, pz] = P3(u + bw / 2, yy + 0.018, d * 0.48);
      A.add(new THREE.BoxGeometry(bw, bh, d * 0.78), pick(A, BOOKC), 0, [px, py + bh / 2, pz], [0, yaw, lean]);
      if (A.R() < 0.3) A.add(new THREE.BoxGeometry(bw * 1.02, 0.012, d * 0.79), metalFn('#e0c890', '#5a3a14', 40), 0, [px, py + bh * 0.8, pz], [0, yaw, lean]);
      u += bw + 0.004;
    }
  }
  const [a0, b0] = F(-w / 2 - 0.03, -0.02), [a1, b1] = F(w / 2 + 0.03, d + 0.02); solid(a0, y, b0, a1, y + h, b1);
}
function table(A, x, y, z, yaw, w, d, h = 0.8, col = OAK) {
  const F = frameAt(x, z, yaw);
  A.add(new THREE.BoxGeometry(w, 0.05, d), col, 0, [x, y + h - 0.025, z], [0, yaw, 0]);
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [px, pz] = F(u * (w / 2 - 0.06), v * (d / 2 - 0.06)); A.add(lathe([[0.03, 0], [0.035, 0.05], [0.025, 0.2], [0.035, h * 0.5], [0.025, h - 0.1], [0.035, h - 0.05]], 8), col, 0, [px, y, pz]); }
  const [a0, b0] = F(-w / 2, -d / 2), [a1, b1] = F(w / 2, d / 2); solid(a0, y, b0, a1, y + h, b1);
}
function chair(A, x, y, z, yaw) {
  const F = frameAt(x, z, yaw);
  A.add(new THREE.BoxGeometry(0.44, 0.05, 0.42), OAK, 0, [x, y + 0.46, z], [0, yaw, 0]);
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [px, pz] = F(u * 0.19, v * 0.18); A.add(new THREE.CylinderGeometry(0.02, 0.022, 0.46, 6), OAK, 0, [px, y + 0.23, pz]); }
  const [bx, bz] = F(0, -0.2); A.add(new THREE.BoxGeometry(0.44, 0.6, 0.04), OAK, 0, [bx, y + 0.78, bz], [0, yaw, 0]);
  A.add(starGeo(0.09, 0.04, 0.012), SIL, 0.3, [bx + sin(yaw) * 0.025, y + 0.85, bz + cos(yaw) * 0.025], [0, yaw, 0]);
}
// a star chart on paper: ink stars on parchment, pinned flat (pos, rotation)
function starChart(A, w, h, pos, rot, sd = 1, glow = 0.25) {
  A.addThin(new THREE.PlaneGeometry(w, h, 8, 8), v => { const q = n3(v.x * 70 + sd, v.y * 70, sd), r = n3(v.x * 9, v.y * 9 + sd, 2); return [q > 0.62 || abs(sin(v.x * 30 + v.y * 21 + sd)) < 0.02 ? '#203468' : mix('#c8b07a', '#f0e2bc', 0.5 + 0.5 * r), glow]; }, 0, pos, rot);
}
function bottle(A, x, y, z, s = 1, col = '#7ad8ff', glow = 0.8) {
  const r = 0.035 * s; A.add(lathe([[0.001, 0], [r, 0], [r * 1.05, r * 2.5], [r * 0.4, r * 3.2], [r * 0.35, r * 4.2], [0.001, r * 4.2]], 10), v => [col, glow * (0.6 + 0.4 * sst(0, r * 3, v.y - y))], 0, [x, y, z]);
  A.add(new THREE.CylinderGeometry(r * 0.38, r * 0.38, r * 0.6, 6), '#6a4a2a', 0, [x, y + r * 4.3, z]);
}
function herbs(A, x, y, z, n = 5) {
  for (let k = 0; k < n; k++) { const px = x + (k - (n - 1) / 2) * 0.16, L = 0.25 + 0.15 * A.R(), col = pick(A, ['#5a7a3a', '#7a8a4a', '#8a6aa0', '#6a8a5a']);
    A.add(tube([V3(px, y, z), V3(px, y - 0.12, z)], 0.004, 1, 4), '#6a5030', 0);
    for (let j = 0; j < 9; j++) { const a = j * 2.4, d = 0.01 + 0.05 * A.R(); A.soup.tri(V3(px, y - 0.12, z), V3(px + cos(a) * d - 0.01, y - 0.12 - L * (0.7 + 0.3 * A.R()), z + sin(a) * d), V3(px + cos(a) * d + 0.012, y - 0.12 - L * 0.8, z + sin(a) * d + 0.01), col, A.R() < 0.2 ? 0.4 : 0.02); }
  }
  A.add(tube([V3(x - (n / 2) * 0.17, y + 0.01, z), V3(x + (n / 2) * 0.17, y + 0.01, z)], 0.006, 2, 4), '#8a7050', 0);
}

// ------------------------------------------------------------------ windows: leaded lattice below, warm glass in the arch above
function windowSet(A, S, pts, o = {}) {
  const ks = o.ks || S.wins, sp = S.win.sp, ww = S.win.w, hA = S.win.hA, y0 = S.y0 + S.win.tb, D = S.wall;
  const head = pts.filter(([s, t]) => t >= sp - 1e-6), headShape = shapeOf([[ww / 2, sp], ...head.filter(([s, t]) => t > sp + 1e-6), [-ww / 2, sp]]);
  const bar = metalFn('#9aa8bc', '#20283a', 30);
  for (const k of ks) {
    const at = onFace(k, S.a), an = k * 36 * DEG, zg = -0.16;
    A.addThin(new THREE.ShapeGeometry(headShape, 3), GLASS, 0, at(0, y0, zg), [0, an, 0]);
    A.add(new THREE.TorusGeometry(ww * 0.2, 0.014, 4, 16), bar, 0, at(0, y0 + sp + (hA - sp) * 0.38, zg + 0.012), [0, an, 0]);
    A.add(new THREE.BoxGeometry(ww, 0.035, 0.035), bar, 0, at(0, y0 + sp, zg), [0, an, 0]);
    A.add(new THREE.BoxGeometry(0.03, sp, 0.03), bar, 0, at(0, y0 + sp / 2, zg), [0, an, 0]);
    // the diamond lattice of the lower lights (you see out between the leads)
    const step = 0.2;
    for (const sg of [1, -1]) for (let c = -sp - ww; c < sp + ww; c += step) {
      // the line x = sg * (y - c) clipped to |x| < ww/2, 0 < y < sp
      let ya = max(0, c - ww / 2 * sg * sg), yb = min(sp, c + ww / 2); if (sg < 0) { ya = max(0, c - ww / 2); yb = min(sp, c + ww / 2); }
      if (yb - ya < 0.03) continue; const xa = sg * (ya - c), xb = sg * (yb - c), L = hypot(xb - xa, yb - ya);
      const g = new THREE.BoxGeometry(0.012, L, 0.012); g.rotateZ(-atan2(xb - xa, yb - ya)); const p = at((xa + xb) / 2, y0 + (ya + yb) / 2, zg);
      A.add(g, bar, 0, p, [0, an, 0]);
    }
    if (o.chart && (k * 7 + floor(S.y0)) % 5 < 2) starChart(A, ww * 0.55, ww * 0.7, at(0.04, y0 + sp * 0.62, zg - 0.03), [0, an + PI, 0.06], k, 0.45);
    // outside: snow on the sill, an icicle or two
    if (o.snow !== false) { const s = at(0, y0 + 0.002, 0.11); drift(A, s[0], s[1], s[2], ww / 2 + 0.1, 0.06, 0.09, an, { box: true, edge: '#b0c4dc', sink: 0.005, nx: 8, nz: 3 });
      for (let j = 0; j < 3; j++) { if (A.R() < 0.35) continue; const p = at((j - 1) * ww * 0.4, y0 - 0.13, 0.15 + 0.03 * A.R()); icicle(A, p[0], p[1], p[2], 0.08 + 0.3 * A.R() * A.R(), 0.012, 0.3); } }
  }
}
// a door leaf: half a pointed arch (side = 1 right half, -1 left), hinged at its outer edge, swung open by `open` radians inward
function doorLeaf(A, D, hinge, y0, side, open, yawFace = 0) {
  const w = D.w / 2, r = (D.w * D.w / 4 + (D.hA - D.sp) ** 2) / D.w, cx = D.w / 2 - r, th = atan2(D.hA - D.sp, -cx), pts = [[0, 0], [w, 0], [w, D.sp]];
  for (let i = 1; i <= 10; i++) { const a = th * i / 10; pts.push([cx + r * cos(a), D.sp + r * sin(a)]); }
  const sh = new THREE.Shape(pts.map(([s, t]) => new THREE.Vector2(w - s, t)));    // u = 0 at the hinge (outer edge)
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false, curveSegments: 3 }); g.translate(0, 0, -0.08);
  // turn: the leaf lies along +u = toward the middle; side -1 mirrors it
  const dir = -side;   // the leaf reaches from its hinge toward the middle of the doorway
  if (dir < 0) g.scale(-1, 1, 1);
  const yaw = yawFace + side * open;   // swing inward (toward -z for the front face)
  const put = (geo, col, glow) => { geo.rotateY(yaw); A.add(geo, col, glow, [hinge[0], y0, hinge[1]]); };
  put(g, WOOD, 0);
  for (const hy of [0.45, 1.4, 2.3]) { const L = w * 0.8, sg = new THREE.BoxGeometry(L, 0.07, 0.02); sg.translate(dir * L / 2, hy, 0.012); put(sg, SIL, 0.3);
    const st = starGeo(0.09, 0.04, 0.02); st.translate(dir * L, hy, 0.014); put(st, SIL, 0.5);
    const sb = starGeo(0.09, 0.04, 0.02); sb.translate(dir * L, hy, -0.094); put(sb, SIL, 0.5); }
  const ring = new THREE.TorusGeometry(0.07, 0.013, 6, 18); ring.translate(dir * (w - 0.12), 1.15, 0.04); put(ring, SIL, 0.3);
  for (let i = 1; i < 4; i++) { const sm = new THREE.BoxGeometry(0.01, D.sp * 0.95, 0.01); sm.translate(dir * i * w / 4, D.sp * 0.48, 0.003); put(sm, '#1a1008', 0); }
}
// a blue lantern on an iron post
function blueLantern(A, x, y, z, s = 1, face = 1) {
  const iron = IRONC;
  A.add(new THREE.CylinderGeometry(0.05 * s, 0.07 * s, 2.3 * s, 8), iron, 0, [x, y + 1.15 * s, z]);
  A.add(new THREE.CylinderGeometry(0.12 * s, 0.14 * s, 0.12 * s, 10), iron, 0, [x, y + 0.06 * s, z]);
  A.add(tube([V3(x, y + 2.25 * s, z), V3(x, y + 2.5 * s, z + 0.12 * s * face), V3(x, y + 2.45 * s, z + 0.42 * s * face)], 0.022 * s, 10, 5), iron, 0);
  const lx = x, ly = y + 2.05 * s, lz = z + 0.42 * s * face;
  A.add(lathe([[0.001, 0.0], [0.12, 0.0], [0.15, 0.05], [0.15, 0.36], [0.17, 0.38], [0.1, 0.46], [0.02, 0.52], [0.001, 0.53]].map(([r, h]) => [r * s, h * s]), 10), v => [mix('#5ea6ff', '#d8f0ff', sst(0.1, 0.3, v.y - (ly - 0.25 * s))), 1.5], 0, [lx, ly - 0.26 * s, lz]);
  for (let k = 0; k < 5; k++) { const an = k / 5 * TAU; A.add(new THREE.BoxGeometry(0.018 * s, 0.42 * s, 0.018 * s), iron, 0, [lx + cos(an) * 0.155 * s, ly - 0.05 * s, lz + sin(an) * 0.155 * s]); }
  A.add(new THREE.ConeGeometry(0.2 * s, 0.16 * s, 10), iron, 0, [lx, ly + 0.2 * s, lz]);
  A.add(new THREE.ConeGeometry(0.2 * s, 0.08 * s, 10), SNOW, 0.03, [lx, ly + 0.27 * s, lz]);
  A.add(new THREE.SphereGeometry(0.07 * s, 10, 8), '#f0f8ff', 2.4, [lx, ly - 0.06 * s, lz]);
  for (let j = 0; j < 4; j++) icicle(A, lx + (A.R() - 0.5) * 0.3 * s, ly - 0.27 * s, lz + (A.R() - 0.5) * 0.3 * s, 0.05 + 0.12 * A.R(), 0.01, 0.4);
}
// a hanging star lantern: a ten-pointed star of glass on a chain
function starLantern(A, x, y, z, s = 1, col = '#ffe0a8', drop = 0.5) {
  A.add(tube([V3(x, y, z), V3(x, y - drop, z)], 0.005, 3, 4), SIL, 0);
  A.add(starGeo(0.12 * s, 0.05 * s, 0.05 * s), col, 1.6, [x, y - drop - 0.12 * s, z], [0, A.R() * PI, 0]);
  A.add(starGeo(0.12 * s, 0.05 * s, 0.05 * s), col, 1.6, [x, y - drop - 0.12 * s, z], [0, A.R() * PI + PI / 2, 0]);
}
// oak joists under a timber floor at level y, running front to back, skipping the stairwell
function joists(A, y, aIn, ST) {
  const yb = y - 0.3, Rin = aIn / cos(PI / 10);
  for (let x = -aIn + 0.35; x <= aIn - 0.3; x += 0.55) {
    // the decagon's extent in z at this x
    let zmax = 0; for (let k = 0; k < 10; k++) { const a0 = (18 + 36 * k) * DEG, a1 = a0 + 36 * DEG, x0 = sin(a0) * Rin, z0 = cos(a0) * Rin, x1 = sin(a1) * Rin, z1 = cos(a1) * Rin; if ((x - x0) * (x - x1) <= 0 && abs(x1 - x0) > 1e-6) zmax = max(zmax, z0 + (z1 - z0) * (x - x0) / (x1 - x0)); }
    const segs = [], dx = abs(x), rr = ST.rg + 0.05;
    if (dx < rr) { const dz = sqrt(rr * rr - dx * dx); segs.push([ST.zc + dz, zmax - 0.02], [-zmax + 0.02, ST.zc - dz]); } else segs.push([-zmax + 0.02, zmax - 0.02]);
    for (const [z0, z1] of segs) if (z1 - z0 > 0.2) A.add(new THREE.BoxGeometry(0.09, 0.22, z1 - z0), OAK, 0, [x, yb - 0.11, (z0 + z1) / 2]);
  }
  // a great beam across under them, on carved stone corbels at the walls (the beam stops at the stairwell)
  for (const sg of [1, -1]) { const x0 = sg * (aIn - 0.02), x1 = sg * 1.4; A.add(new THREE.BoxGeometry(abs(x1 - x0), 0.3, 0.26), OAK, 0, [(x0 + x1) / 2, yb - 0.37, 0.9]);
    A.add(new THREE.BoxGeometry(0.3, 0.32, 0.3), STONEC, 0, [x0 - sg * 0.13, yb - 0.66, 0.9]); }
  A.add(new THREE.BoxGeometry(2.8, 0.3, 0.26), OAK, 0, [0, yb - 0.37, 0.9 + 0.001]);
}

export function dress(A, M) {
  SOLID.length = 0;   // the furniture boxes are filled in as the rooms are dressed (the walker reads them after)
  const S = M.storeys, Dr = M.drum, ST = M.stair, SX = (r, a) => [r * sin(a), ST.zc + r * cos(a)];
  // ---------------------------------------------------------------- windows
  A.sec('windows');
  S.forEach((st, i) => windowSet(A, st, M.lancets.win[i], { ks: st.wins.filter(k => !(i === 0 && k === 0)), chart: true }));
  windowSet(A, Dr, M.lancets.dwin, { ks: Dr.wins, chart: true });

  // ---------------------------------------------------------------- the front door (both leaves open inward), the balcony door
  A.sec('door');
  { const D = S[0].door, zH = S[0].a + M.portal.z0 - 0.02;
    doorLeaf(A, D, [D.w / 2, zH], S[0].y0, 1, -1.35); doorLeaf(A, D, [-D.w / 2, zH], S[0].y0, -1, -1.35);
    const fy = M.steps[2].y, fa = S[0].a;
    blueLantern(A, 1.75, fy, fa + 0.55, 1.0, 1); blueLantern(A, -1.75, fy, fa + 0.55, 1.0, 1);
    // foxglove round the door: tall glowing spikes in stone troughs either side, and climbing the portal
    for (const sd of [-1, 1]) { const x = sd * 1.2, z = fa + 0.9;
      A.add(new THREE.BoxGeometry(0.5, 0.32, 0.36), STONEC, 0, [x, fy + 0.16, z]); A.add(new THREE.BoxGeometry(0.46, 0.04, 0.32), '#2a2018', 0, [x, fy + 0.31, z]);
      for (let k = 0; k < 4; k++) foxglove(A, x + (k - 1.5) * 0.1, fy + 0.32, z + (A.R() - 0.5) * 0.15, 0.8 + 0.5 * A.R(), 1.1, 0.06);
      for (let k = 0; k < 5; k++) foxglove(A, sd * (M.portal.w / 2 + 0.15 + 0.1 * A.R()), fy, fa + M.portal.z1 - 0.1 - 0.15 * A.R(), 0.9 + 0.8 * A.R(), 1.1, 0.04); }
    candleCluster(A, 0.95, fy, fa + 1.25, 3, ['#5a88b8', '#e4f2ff'], { spread: 0.08, hmin: 0.08, hmax: 0.26 });
    candleCluster(A, -0.95, fy, fa + 1.3, 3, ['#5a88b8', '#e4f2ff'], { spread: 0.08, hmin: 0.06, hmax: 0.22 });
    // snow on the portal's gable, icicles along its eaves
    const P0 = M.portal, a = S[0].a, y0 = S[0].y0, w = P0.w / 2, z0 = a + P0.z0 + 0.25, z1 = a + P0.z1 + 0.02;
    for (const sd of [-1, 1]) {
      const len = hypot(w, P0.gable - P0.h), ang = atan2(P0.gable - P0.h, w);
      drift(A, sd * w / 2, y0 + (P0.h + P0.gable) / 2 + 0.03, (z0 + z1) / 2, len / 2, 0.11, (z1 - z0) / 2, 0, { box: true, edge: '#b8cae2', sink: 0.0, nx: 10, nz: 3, rot: [0, 0, -sd * ang] });
      for (let j = 0; j < 7; j++) { const u = (j + 0.3 + 0.4 * A.R()) / 7, x = sd * w * (1 - u), y = y0 + P0.h + (P0.gable - P0.h) * u - 0.02; icicle(A, x, y, z1 - 0.03, 0.08 + 0.35 * A.R() * A.R(), 0.016, 0.3); }
    }
    // the little round lamp window over the door, a silver star in it
    A.add(new THREE.CircleGeometry(0.15, 20), GLASS, 0, [0, y0 + P0.h - 0.02, a + P0.z1 + 0.004]);
    // astrolabe on its stand by the door
    P.TOUCH.astrolabes(A, [[2.75, fy, fa + 0.05, 0.42]]);
  }
  { const D = Dr.door, a = Dr.a, y0 = Dr.y0;
    // the balcony door: a glazed door, open outward against the wall
    const leaf = new THREE.ExtrudeGeometry(shapeOf(M.lancets.ddoor.map(([s, t]) => [s + D.w / 2, t]), 0.98), { depth: 0.05, bevelEnabled: false, curveSegments: 3 }); leaf.translate(-D.w / 2 * 0.98, 0, 0);
    A.add(leaf, WOOD, 0, [-D.w / 2, y0, a + 0.02], [0, 1.4, 0]);
  }

  // ---------------------------------------------------------------- floor 0: the frost kitchen
  A.sec('kitchen');
  { const y = LV[0], st = S[0], aIn = st.aIn;
    // the hearth on the left wall (face 8): a stone chimney breast with a pointed opening of cold blue frost-fire
    const k = 8, an = k * 36 * DEG, F = (u, w) => [sin(an) * (aIn - w) + cos(an) * u, cos(an) * (aIn - w) - sin(an) * u];
    const box3 = (w, h, d, u, yy, ww, col = STONEC, glow = 0) => { const [px, pz] = F(u, ww); A.add(new THREE.BoxGeometry(w, h, d), col, glow, [px, y + yy, pz], [0, an, 0]); };
    box3(1.5, 3.0, 0.6, 0, 2.5, 0.3); box3(0.25, 1.0, 0.6, -0.625, 0.5, 0.3); box3(0.25, 1.0, 0.6, 0.625, 0.5, 0.3);
    box3(1.0, 1.0, 0.05, 0, 0.5, 0.03, '#0a0e18'); box3(1.0, 0.04, 0.55, 0, 0.98, 0.3, '#0a0e18');
    box3(1.7, 0.12, 0.75, 0, 1.06, 0.37);
    { const [px, pz] = F(0, 0.62); A.add(new THREE.TorusGeometry(0.42, 0.02, 4, 24, PI), SIL, 0.6, [px, y + 0.6, pz], [0, an, 0]); }
    for (const u of [-0.5, 0.5]) { const [px, pz] = F(u, 0.61); A.add(starGeo(0.12, 0.05, 0.03), SIL, 0.8, [px, y + 1.7, pz], [0, an, 0]); }
    for (let j = 0; j < 5; j++) { const [px, pz] = F(-0.6 + j * 0.3, 0.6); bottle(A, px, y + 1.12, pz, 0.8 + 0.5 * A.R(), pick(A, ['#7ad8ff', '#c890ff', '#a0ffd0']), 1.0); }
    { const [a0, b0] = F(-0.8, -0.05), [a1, b1] = F(0.8, 0.66); SOLID.push([min(a0, a1), y, min(b0, b1), max(a0, a1), y + 4, max(b0, b1)].map(v => +v.toFixed(2))); }
    // the frost-fire: blue-white crystal flames on the hearthstone
    const [fx, fz] = F(0, 0.32); A.add(new THREE.BoxGeometry(0.9, 0.08, 0.4), STONEC, 0, [fx, y + 0.04, fz], [0, an, 0]);
    for (let j = 0; j < 9; j++) { const u = (j - 4) * 0.09, [px, pz] = F(u, 0.42 + (A.R() - 0.5) * 0.12); crystal(A, px, y + 0.12, pz, 0.15 + 0.3 * A.R() * (1 - abs(u) * 1.6), 0.025 + 0.015 * A.R(), (A.R() - 0.5) * 0.4, (A.R() - 0.5) * 0.4, 1.8, ['#3a8aff', '#f4fcff']); }
    wisps(A, fx, y + 0.5, fz, 0.3, 0.25, 0.12, 14, ['#bfe6ff', '#ffffff', '#9ad0ff']);
    // the cauldron in front of it on an iron tripod, bubbling with violet-blue brew
    const [cx, cz] = F(0.9, 0.95), cy = y + 0.32;
    for (let j = 0; j < 3; j++) { const a2 = j / 3 * TAU; A.add(tube([V3(cx + cos(a2) * 0.42, y, cz + sin(a2) * 0.42), V3(cx + cos(a2) * 0.3, cy + 0.2, cz + sin(a2) * 0.3), V3(cx, cy + 1.15, cz)], 0.018, 6, 5), IRONC, 0); }
    A.add(tube([V3(cx, cy + 1.15, cz), V3(cx, cy + 0.62, cz)], 0.008, 3, 4), IRONC, 0);
    A.add(lathe([[0.001, 0], [0.16, 0.01], [0.3, 0.1], [0.36, 0.28], [0.33, 0.48], [0.3, 0.52], [0.32, 0.55], [0.28, 0.55], [0.26, 0.5], [0.28, 0.3], [0.001, 0.25]], 18), IRONC, 0, [cx, cy, cz]);
    for (const sd of [-1, 1]) A.add(new THREE.TorusGeometry(0.06, 0.012, 5, 12), IRONC, 0, [cx + sd * 0.36, cy + 0.42, cz], [0, PI / 2, 0]);
    A.add(new THREE.CircleGeometry(0.27, 20), v => [mix('#6a2ad0', '#7af0ff', 0.5 + 0.5 * n3(v.x * 18, v.z * 18, 1)), 1.7], 0, [cx, cy + 0.47, cz], [-PI / 2, 0, 0]);
    for (let j = 0; j < 12; j++) { const a2 = A.R() * TAU, d = A.R() * 0.22; A.add(new THREE.SphereGeometry(0.02 + 0.03 * A.R(), 8, 6), '#b8f4ff', 1.4, [cx + cos(a2) * d, cy + 0.48, cz + sin(a2) * d], [0, 0, 0], [1, 0.6, 1]); }
    for (let j = 0; j < 22; j++) { const u = j / 22, a2 = u * 9 + A.R(), d = 0.08 + 0.2 * u; A.add(new THREE.OctahedronGeometry(0.02 + 0.03 * u, 0), u < 0.5 ? '#c8a8ff' : '#e8f4ff', 1.0 - 0.6 * u, [cx + cos(a2) * d, cy + 0.6 + u * 1.6, cz + sin(a2) * d]); }
    solid(cx - 0.45, y, cz - 0.45, cx + 0.45, y + 1.0, cz + 0.45);
    // worktable on the right (face 2) with bottles, a mortar, a book of recipes, a candle
    const kt = 2, at2 = kt * 36 * DEG, T = (u, w) => [sin(at2) * (aIn - w) + cos(at2) * u, cos(at2) * (aIn - w) - sin(at2) * u];
    const [tx, tz] = T(0, 0.45); table(A, tx, y, tz, at2 + PI, 1.5, 0.7, 0.85);
    for (let j = 0; j < 7; j++) { const [bx, bz] = T(-0.6 + j * 0.2, 0.3 + 0.2 * A.R()); bottle(A, bx, y + 0.85, bz, 0.8 + 0.7 * A.R(), pick(A, ['#7ad8ff', '#c890ff', '#a0ffd0', '#d8a0ff']), 0.9); }
    { const [mx, mz] = T(0.45, 0.55); A.add(lathe([[0.001, 0], [0.08, 0], [0.1, 0.08], [0.09, 0.1], [0.07, 0.04], [0.001, 0.04]], 12), STONEC, 0, [mx, y + 0.85, mz]); }
    { const [bx, bz] = T(0.1, 0.55); A.add(new THREE.BoxGeometry(0.34, 0.04, 0.26), '#e8dcc0', 0.15, [bx, y + 0.87, bz], [0, at2 + 0.2, 0]); }
    { const [lx, lz] = T(-0.2, 0.62); KIT.candle(A, lx, y + 0.85, lz, 0.18, 0.03, WAX.bone, { drips: 3 }); }
    // shelves of jars behind the stair, either side (faces 4 and 6)
    for (const kk of [4, 6]) { const a3 = kk * 36 * DEG, [sx, sz] = [sin(a3) * (aIn - 0.02), cos(a3) * (aIn - 0.02)]; bookcase(A, sx, y, sz, a3 + PI, 1.3, 2.2, 0.3, { shelves: 4 }); }
    // drying herbs from the joists, a rack of copper pans by the hearth
    joists(A, LV[1], aIn, ST);
    for (const [x, z] of [[-1.2, 1.9], [-0.4, 2.1], [0.5, 2.05], [1.3, 1.6], [1.8, 0.4]]) herbs(A, x, LV[1] - 0.52, z, 4 + floor(A.R() * 3));
    // rune stones circling over the floor's rune ring, wisps round them
    runeRing(A, 0, y + 2.25, 1.55, 0.72, 5, 0.17, 0.28, '#b8c8ff');
    wisps(A, 0, y + 2.2, 1.2, 1.6, 1.0, 1.0, 30);
    // foxglove in pots by the door, inside
    pot(A, 1.15, y, 2.1, 0.14, '#4a5a7a', 3, 0.75); pot(A, -1.2, y, 2.05, 0.12, '#5a4a7a', 2, 0.7);
    // a hanging lamp of blue glass over the room
    starLantern(A, 0.2, LV[1] - 0.52, 1.0, 1.4, '#ffe2b0', 0.8);
  }

  // ---------------------------------------------------------------- floor 1: the library
  A.sec('library');
  { const y = LV[1], st = S[1], aIn = st.aIn;
    // bookcases on the blank faces (1, 3, 7, 9); 5 is behind the stair
    for (const k of [1, 7, 9]) { const an = k * 36 * DEG; bookcase(A, sin(an) * (aIn - 0.02), y, cos(an) * (aIn - 0.02), an + PI, 1.4, 3.0, 0.36, { shelves: 7 }); }
    { const an = 3 * 36 * DEG; bookcase(A, sin(an) * (aIn - 0.02), y, cos(an) * (aIn - 0.02), an + PI, 1.4, 1.1, 0.32, { shelves: 2 }); }
    { const an = 5 * 36 * DEG; bookcase(A, sin(an) * (aIn - 0.02), y, cos(an) * (aIn - 0.02), an + PI, 1.3, 3.2, 0.3, { shelves: 8 }); }
    // the reading desk in front of the front window, a chair, an open book, candles, an inkwell, a quill, a lens
    table(A, 0, y, 1.75, PI, 1.3, 0.65, 0.78, DARKWOOD); chair(A, 0, y, 1.05, PI);
    const ty = y + 0.78;
    A.add(new THREE.BoxGeometry(0.26, 0.03, 0.34), '#f0e4c4', 0.25, [-0.14, ty + 0.03, 1.72], [0, 0, 0.1]); A.add(new THREE.BoxGeometry(0.26, 0.03, 0.34), '#f0e4c4', 0.25, [0.14, ty + 0.03, 1.72], [0, 0, -0.1]);
    A.add(new THREE.BoxGeometry(0.56, 0.02, 0.36), '#3a1a2a', 0, [0, ty + 0.012, 1.72]);
    candleCluster(A, -0.48, ty, 1.9, 4, WAX.bone, { spread: 0.07, hmin: 0.08, hmax: 0.24 });
    A.add(new THREE.CylinderGeometry(0.03, 0.035, 0.05, 10), '#101018', 0, [0.45, ty + 0.025, 1.85]); A.add(tube([V3(0.45, ty + 0.04, 1.85), V3(0.52, ty + 0.3, 1.95)], 0.006, 2, 4), '#f4f4f8', 0.1);
    A.add(new THREE.TorusGeometry(0.06, 0.008, 6, 16), BRS, 0, [0.35, ty + 0.01, 1.6], [PI / 2, 0, 0]); A.add(new THREE.CircleGeometry(0.055, 16), '#c8e8ff', 0.3, [0.35, ty + 0.012, 1.6], [-PI / 2, 0, 0]);
    starChart(A, 0.5, 0.36, [0.35, ty + 0.006, 1.82], [-PI / 2, 0, 0.3], 7, 0.3);
    // books and candles floating in a slow ring under the beams, pages open, and a few drifting loose pages
    KIT.movingPart(A, [0, y + 3.0, 0.9], { axis: 'y', speed: 0.12 }, () => {
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = 1.55, px = sin(a) * r, pz = 0.9 + cos(a) * r * 0.75, py = y + 2.8 + 0.25 * sin(i * 1.7);
        if (hypot(px, pz - ST.zc) < 1.4) continue;
        if (i % 2) { const op = 0.5; A.add(new THREE.BoxGeometry(0.18, 0.02, 0.24), pick(A, BOOKC), 0, [px - 0.09, py, pz], [0, a, op]); A.add(new THREE.BoxGeometry(0.18, 0.02, 0.24), pick(A, BOOKC), 0, [px + 0.09, py, pz], [0, a, -op]);
          A.add(new THREE.BoxGeometry(0.16, 0.01, 0.22), '#f0e4c4', 0.4, [px - 0.08, py + 0.012, pz], [0, a, op]); A.add(new THREE.BoxGeometry(0.16, 0.01, 0.22), '#f0e4c4', 0.4, [px + 0.08, py + 0.012, pz], [0, a, -op]); }
        else KIT.candle(A, px, py - 0.08, pz, 0.12 + 0.08 * A.R(), 0.022, WAX.bone, { drips: 2 });
      }
    });
    wisps(A, 0, y + 2.6, 0.9, 1.8, 1.2, 1.2, 30, ['#ffe6b0', '#fff4d8', '#c8a8ff']);
    // the snowy owl on its perch by the left window (face 8)
    { const an = 8 * 36 * DEG, px = sin(an) * (aIn - 0.55) + cos(an) * 0.55, pz = cos(an) * (aIn - 0.55) - sin(an) * 0.55;
      A.add(new THREE.CylinderGeometry(0.03, 0.05, 1.5, 8), DARKWOOD, 0, [px, y + 0.75, pz]); A.add(new THREE.CylinderGeometry(0.16, 0.18, 0.05, 12), DARKWOOD, 0, [px, y + 0.025, pz]);
      A.add(tube([V3(px - 0.25, y + 1.5, pz), V3(px + 0.25, y + 1.5, pz)], 0.025, 2, 6), DARKWOOD, 0);
      const W = v => mix('#c8d0dc', '#ffffff', 0.6 + 0.4 * n3(v.x * 60, v.y * 60, v.z * 60)) ;
      A.add(ell(0.11, 0.17, 0.1, 14, 10), W, 0.05, [px, y + 1.68, pz]); A.add(ell(0.09, 0.08, 0.085, 12, 8), W, 0.05, [px, y + 1.88, pz]);
      for (const sd of [-1, 1]) { A.add(new THREE.SphereGeometry(0.02, 8, 6), '#ffd040', 1.2, [px + sd * 0.035 + sin(an + PI) * 0.0, y + 1.9, pz + 0.075]); A.add(ell(0.035, 0.12, 0.08, 8, 6), W, 0.03, [px + sd * 0.1, y + 1.66, pz - 0.01], [0.2, 0, sd * 0.15]); }
      A.add(new THREE.ConeGeometry(0.012, 0.03, 5), '#2a2a2a', 0, [px, y + 1.86, pz + 0.09], [PI / 2, 0, 0]);
      for (let j = 0; j < 30; j++) A.add(new THREE.SphereGeometry(0.008, 4, 3), '#3a3a40', 0, [px + (A.R() - 0.5) * 0.18, y + 1.55 + 0.25 * A.R(), pz + 0.05 + 0.04 * A.R()]);
    }
    // star charts pinned between the bookcases, a globe of the heavens
    for (const k of [2, 8]) { const an = k * 36 * DEG + (k === 2 ? 0.0 : 0); void an; }
    { const gx = 1.55, gz = 0.6; A.add(lathe([[0.18, 0], [0.2, 0.04], [0.05, 0.1], [0.04, 0.7], [0.08, 0.76]], 12), DARKWOOD, 0, [gx, y, gz]);
      A.add(new THREE.SphereGeometry(0.24, 20, 14), v => [n3(v.x * 40, v.y * 40, v.z * 40) > 0.55 ? '#fff4c8' : '#1a2a5a', n3(v.x * 40, v.y * 40, v.z * 40) > 0.55 ? 1.2 : 0.1], 0, [gx, y + 1.0, gz]);
      A.add(new THREE.TorusGeometry(0.28, 0.012, 6, 32), BRS, 0, [gx, y + 1.0, gz], [0, 0, 0.4]); solid(gx - 0.25, y, gz - 0.25, gx + 0.25, y + 1.25, gz + 0.25); }
    pot(A, -1.6, y, 1.4, 0.13, '#4a5a7a', 3, 0.8);
    joists(A, LV[2], aIn, ST);
    starLantern(A, -0.9, LV[2] - 0.52, 0.6, 1.1, '#ffe0a8', 0.9); starLantern(A, 1.0, LV[2] - 0.52, 1.6, 1.0, '#ffe0a8', 1.1);
  }

  // ---------------------------------------------------------------- floor 2: the bedchamber
  A.sec('bedchamber');
  { const y = LV[2], st = S[2], aIn = st.aIn;
    // the bed: a box bed along the front wall (head to the left), a canopy of deep blue on four oak posts, a starry coverlet
    const bx0 = -1.0, bx1 = 1.0, bz0 = 0.95, bz1 = 2.15, bl = bx1 - bx0, bw = bz1 - bz0, bcx = (bx0 + bx1) / 2, bcz = (bz0 + bz1) / 2;
    A.add(new THREE.BoxGeometry(bl, 0.35, bw), OAK, 0, [bcx, y + 0.3, bcz]);
    A.add(new THREE.BoxGeometry(bl - 0.08, 0.2, bw - 0.06), '#e8ecf4', 0, [bcx, y + 0.55, bcz]);
    A.add(new THREE.BoxGeometry(bl * 0.68, 0.08, bw + 0.04), v => [n3(v.x * 30, v.z * 30, 3) > 0.6 ? '#f0e0a0' : '#1a2a5a', n3(v.x * 30, v.z * 30, 3) > 0.6 ? 0.6 : 0.02], 0, [bcx + bl * 0.15, y + 0.66, bcz]);
    for (const sd of [-1, 1]) A.add(ell(0.17, 0.08, 0.26, 10, 6), '#f4f4fa', 0.02, [bx0 + 0.25, y + 0.72, bcz + sd * 0.3]);
    for (const [px, pz] of [[bx0, bz0], [bx1, bz0], [bx0, bz1], [bx1, bz1]]) A.add(new THREE.CylinderGeometry(0.045, 0.05, 2.3, 8), OAK, 0, [px, y + 1.15, pz]);
    A.add(new THREE.BoxGeometry(bl + 0.1, 0.06, bw + 0.1), OAK, 0, [bcx, y + 2.3, bcz]);
    for (const sd of [-1, 1]) { const g = new THREE.PlaneGeometry(bl * 0.98, 0.6, 12, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 * sin(p.getX(i) * 25)); g.computeVertexNormals();
      A.addThin(g, '#22306a', 0, [bcx, y + 2.0, bcz + sd * (bw / 2 + 0.04)]); }
    for (const sd of [-1, 1]) { const g = new THREE.PlaneGeometry(0.5, 1.9, 4, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.04 * sin(p.getX(i) * 30 + p.getY(i))); g.computeVertexNormals();
      A.addThin(g, '#22306a', 0, [bx1 + 0.03, y + 1.35, bcz + sd * 0.38], [0, PI / 2, 0]); }
    A.add(new THREE.BoxGeometry(0.06, 1.1, bw), OAK, 0, [bx0, y + 0.9, bcz]); A.add(starGeo(0.22, 0.1, 0.03), SIL, 0.8, [bx0 + 0.04, y + 1.25, bcz], [0, PI / 2, 0]);
    solid(bx0 - 0.05, y, bz0 - 0.05, bx1 + 0.05, y + 2.35, bz1 + 0.05);
    // a canopy of tiny stars hanging under the tester
    for (let j = 0; j < 26; j++) A.add(new THREE.OctahedronGeometry(0.012 + 0.012 * A.R(), 0), '#fff0c8', 1.6, [bx0 + A.R() * bl, y + 2.0 + 0.25 * A.R(), bz0 + A.R() * bw]);
    // the wardrobe on the left (face 8), the tub of glowing bath water on the right (face 2)
    { const an = 8 * 36 * DEG, wx = sin(an) * (aIn - 0.32), wz = cos(an) * (aIn - 0.32); A.add(new THREE.BoxGeometry(1.2, 2.2, 0.6), DARKWOOD, 0, [wx, y + 1.1, wz], [0, an, 0]);
      for (const sd of [-1, 1]) A.add(starGeo(0.1, 0.045, 0.02), SIL, 0.6, [wx - sin(an) * 0.31 + cos(an) * sd * 0.3, y + 1.4, wz - cos(an) * 0.31 - sin(an) * sd * 0.3], [0, an, 0]);
      const F = frameAt(wx, wz, an), [a0, b0] = F(-0.6, -0.3), [a1, b1] = F(0.6, 0.3); solid(a0, y, b0, a1, y + 2.2, b1);
      const [cx, cz] = F(0, 0); candleCluster(A, cx, y + 2.2, cz, 3, WAX.bone, { spread: 0.06, hmin: 0.1, hmax: 0.3 }); }
    { const an = 2 * 36 * DEG, tx = sin(an) * (aIn - 0.6), tz = cos(an) * (aIn - 0.6) - 0.1;
      A.add(lathe([[0.001, 0], [0.4, 0], [0.48, 0.1], [0.52, 0.5], [0.5, 0.52], [0.46, 0.5], [0.44, 0.12], [0.001, 0.1]], 22), metalFn('#d89060', '#4a2010', 30), 0, [tx, y, tz], [0, an, 0], [1.2, 1, 0.75]);
      A.add(new THREE.CircleGeometry(0.44, 22), v => [mix('#5a2ab0', '#8ae8ff', 0.5 + 0.5 * n3(v.x * 10, v.z * 10, 4)), 1.3], 0, [tx, y + 0.42, tz], [-PI / 2, 0, PI / 2 - an], [1.15, 0.72, 1]);
      for (let j = 0; j < 16; j++) A.add(new THREE.SphereGeometry(0.015 + 0.02 * A.R(), 6, 4), '#e8d8ff', 1.2, [tx + (A.R() - 0.5) * 0.4, y + 0.45 + 0.4 * A.R() * A.R(), tz + (A.R() - 0.5) * 0.6]);
      solid(tx - 0.45, y, tz - 0.6, tx + 0.45, y + 0.55, tz + 0.6); pot(A, 1.05, y, 0.6, 0.11, '#5a4a7a', 2, 0.6); }
    // a rug of deep blue with a gold rim, star lanterns, foxglove, a dressing mirror on the wall
    { const g = new THREE.CircleGeometry(0.9, 30); A.addThin(g, v => { const d = hypot(v.x, v.y); return [d > 0.8 ? '#c8a860' : n3(v.x * 8, v.y * 8, 9) > 0.5 ? '#2a3a7a' : '#1e2a5a', 0.03]; }, 0, [-1.3, y + 0.006, -0.3], [-PI / 2, 0, 0], [0.8, 0.9, 1]); }
    starLantern(A, -1.4, LV[3] - 0.52, -0.2, 1.1, '#ffd8b8', 0.8); starLantern(A, 0.0, LV[3] - 0.52, 1.55, 0.9, '#d8c8ff', 1.0);
    pot(A, -1.6, y, 1.6, 0.12, '#4a5a7a', 3, 0.7);
    { const an = 6 * 36 * DEG; A.add(new THREE.CircleGeometry(0.3, 24), '#9ab8e0', 0.25, [sin(an) * (aIn - 0.02), y + 1.6, cos(an) * (aIn - 0.02)], [0, an + PI, 0], [0.8, 1.2, 1]); }
    joists(A, LV[3], aIn, ST);
  }

  // ---------------------------------------------------------------- floor 3: the scrying room
  A.sec('scrying');
  { const y = LV[3], st = S[3], aIn = st.aIn, cx = 0, cz = 1.25;
    // the scrying orb on a stone pedestal at the heart of the rune circle, rune stones orbiting, light rising
    A.add(lathe([[0.25, 0], [0.27, 0.06], [0.14, 0.14], [0.1, 0.8], [0.16, 0.88], [0.2, 0.95]], 10), STONEC, 0, [cx, y, cz]);
    A.add(new THREE.SphereGeometry(0.2, 24, 18), v => [mix('#6a4ad0', '#e8f4ff', 0.5 + 0.5 * n3(v.x * 12, v.y * 12, v.z * 12)), 1.6], 0, [cx, y + 1.15, cz]);
    for (let j = 0; j < 4; j++) { const a = j / 4 * TAU + 0.4; A.add(tube([V3(cx + sin(a) * 0.2, y + 0.94, cz + cos(a) * 0.2), V3(cx + sin(a) * 0.17, y + 1.05, cz + cos(a) * 0.17)], 0.01, 2, 4), SIL, 0.3); }
    solid(cx - 0.3, y, cz - 0.3, cx + 0.3, y + 1.4, cz + 0.3);
    runeRing(A, cx, y + 1.25, cz, 0.8, 7, 0.16, -0.35, '#c8a8ff');
    KIT.movingPart(A, [cx, y + 1.15, cz], { axis: 'y', speed: 0.5 }, () => { for (let j = 0; j < 30; j++) { const a = j * 0.9, r = 0.3 + 0.15 * sin(j), h = j / 30 * 2.2; A.add(new THREE.OctahedronGeometry(0.012 + 0.01 * A.R(), 0), j % 3 ? '#d8c8ff' : '#ffffff', 1.6, [cx + sin(a) * r, y + 1.3 + h, cz + cos(a) * r]); } });
    // the workbench on the left (faces 8 and 9) with an orrery, lenses, crystals, a star map on the wall
    { const an = 8.5 * 36 * DEG, bx = sin(an) * (aIn - 0.42), bz = cos(an) * (aIn - 0.42); table(A, bx, y, bz, an + PI, 1.4, 0.6, 0.85, DARKWOOD);
      const ox = bx + sin(an + PI) * 0.0, oz = bz, oy = y + 0.85;
      A.add(lathe([[0.12, 0], [0.13, 0.03], [0.04, 0.08], [0.03, 0.35]], 10), BRS, 0, [ox, oy, oz]);
      KIT.movingPart(A, [ox, oy + 0.4, oz], { axis: 'y', speed: 0.4 }, () => {
        A.add(new THREE.SphereGeometry(0.06, 12, 8), '#ffd890', 2.0, [ox, oy + 0.4, oz]);
        for (const [r, col, pr, ph] of [[0.12, '#c0c8d0', 0.015, 0.4], [0.2, '#e8c890', 0.022, 2.2], [0.28, '#5a9ae0', 0.028, 4.0], [0.35, '#c86040', 0.02, 5.3]]) {
          A.add(new THREE.TorusGeometry(r, 0.003, 3, 40), BRS, 0, [ox, oy + 0.4, oz], [PI / 2, 0, 0]); A.add(new THREE.SphereGeometry(pr, 8, 6), col, 0.2, [ox + cos(ph) * r, oy + 0.4, oz + sin(ph) * r]); }
      });
      crystalCluster(A, bx + cos(an) * 0.5, oy, bz - sin(an) * 0.5, 5, 0.7, ['#6a3ab0', '#e8d0ff'], 0.9);
      bottle(A, bx - cos(an) * 0.45, oy, bz + sin(an) * 0.45, 1.0, '#c890ff'); bottle(A, bx - cos(an) * 0.55, oy, bz + sin(an) * 0.55, 0.8, '#7ad8ff');
      starChart(A, 0.9, 0.7, [sin(an) * (aIn - 0.02), y + 1.85, cos(an) * (aIn - 0.02)], [0, an + PI, 0], 11, 0.5); }
    // crystals growing from the floor by the walls, shelves of scrying glasses on the right
    crystalCluster(A, 1.55, y, 1.25, 7, 1.2, ['#5a3aa0', '#f0e4ff'], 0.9); crystalCluster(A, -1.75, y, -0.6, 6, 1.0, ['#3a6ab0', '#e8f4ff'], 0.8);
    { const an = 1 * 36 * DEG; bookcase(A, sin(an) * (aIn - 0.02), y, cos(an) * (aIn - 0.02), an + PI, 1.2, 2.0, 0.3, { shelves: 4 }); }
    pot(A, -0.9, y, 2.0, 0.13, '#5a4a7a', 3, 0.85); pot(A, 0.95, y, 2.0, 0.12, '#4a5a7a', 3, 0.8);
    wisps(A, 0, y + 2.2, 0.9, 1.6, 1.2, 1.0, 36, ['#d8c8ff', '#ffffff', '#b8a0ff']);
    // stone ribs under the observatory floor: corbels at each corner of the room
    for (let k = 0; k < 10; k++) { const a = (18 + 36 * k) * DEG, r = aIn / cos(PI / 10) - 0.18; A.add(new THREE.BoxGeometry(0.3, 0.5, 0.3), STONEC, 0, [sin(a) * r, LV[4] - 0.3 - 0.25, cos(a) * r], [0, a, 0]); }
  }

  // ---------------------------------------------------------------- floor 4: the observatory
  A.sec('observatory');
  const slitA = 72 * DEG, Dm = M.dome;
  { const y = LV[4], aIn = Dr.aIn;
    // the great telescope: a brass tube on a stone-footed mount at the front right, out through the dome's slit
    const base = V3(1.05, y + 1.1, 0.95), tgt = V3(sin(slitA) * 2.05, Dm.y0 + 0.9, cos(slitA) * 2.05), dir = tgt.clone().sub(base).normalize(), Lt = 6.2;
    A.add(new THREE.CylinderGeometry(0.28, 0.34, 0.25, 10), STONEC, 0, [base.x, y + 0.125, base.z]);
    A.add(lathe([[0.16, 0], [0.12, 0.1], [0.08, 0.8], [0.12, 0.9]], 12), BRS, -0.2, [base.x, y + 0.25, base.z]);
    A.add(new THREE.TorusGeometry(0.16, 0.025, 6, 20), BRS, 0, [base.x, base.y, base.z], [0, atan2(dir.x, dir.z) + PI / 2, 0]);
    solid(base.x - 0.35, y, base.z - 0.35, base.x + 0.35, y + 1.2, base.z + 0.35);
    const st0 = base.clone().addScaledVector(dir, -1.0), pts = []; for (let i = 0; i <= 10; i++) pts.push(st0.clone().addScaledVector(dir, Lt * i / 10));
    const radius = u => 0.1 + 0.08 * u * u, g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 1, 16, false), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = V3(p.getX(i), p.getY(i), p.getZ(i)), rel = v.clone().sub(st0), u = max(0, min(1, rel.dot(dir) / Lt)), c = st0.clone().addScaledVector(dir, u * Lt), off = v.sub(c); off.multiplyScalar(radius(u)); p.setXYZ(i, c.x + off.x, c.y + off.y, c.z + off.z); }
    g.computeVertexNormals(); A.add(g, BRS, -0.25);
    for (const u of [0.05, 0.25, 0.5, 0.75, 0.97]) { const c = st0.clone().addScaledVector(dir, u * Lt), tg = new THREE.TorusGeometry(radius(u) + 0.02, 0.022, 6, 24); tg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), dir)); tg.translate(c.x, c.y, c.z); A.add(tg, metalFn('#f0d890', '#5a3a14', 30), -0.4); }
    const tip = st0.clone().addScaledVector(dir, Lt), lens = new THREE.CircleGeometry(0.17, 20); lens.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), dir)); lens.translate(tip.x, tip.y, tip.z); A.add(lens, '#a8d8ff', 1.3);
    const ey = st0.clone().addScaledVector(dir, -0.15); A.add(tube([st0, ey], 0.035, 1, 8), BRS, 0);
    // snow on its outer end, icicles
    for (let i = 0; i < 6; i++) { const u = 0.72 + 0.26 * i / 5, c = st0.clone().addScaledVector(dir, u * Lt); icicle(A, c.x, c.y - radius(u), c.z, 0.05 + 0.15 * A.R() * A.R(), 0.01, 0.35); }
    // the star-chart desk on the right side, a chair, charts, a brass sextant, candles
    { const an = 2.6 * 36 * DEG, dx = sin(an) * (aIn - 0.4), dz = cos(an) * (aIn - 0.4); table(A, dx, y, dz, an + PI, 1.2, 0.6, 0.8, DARKWOOD);
      starChart(A, 0.7, 0.5, [dx, y + 0.81, dz], [-PI / 2, 0, an], 21, 0.45); candleCluster(A, dx + cos(an) * 0.45, y + 0.8, dz - sin(an) * 0.45, 3, WAX.bone, { spread: 0.05, hmin: 0.08, hmax: 0.2 });
      A.add(new THREE.TorusGeometry(0.12, 0.008, 4, 20, PI / 3), BRS, 0, [dx - cos(an) * 0.35, y + 0.82, dz + sin(an) * 0.35], [-PI / 2, 0, 0]); }
    // a celestial globe on the left, star charts round the walls
    { const gx = -1.5, gz = 0.9; A.add(lathe([[0.18, 0], [0.2, 0.04], [0.05, 0.1], [0.04, 0.7], [0.08, 0.76]], 12), DARKWOOD, 0, [gx, y, gz]);
      A.add(new THREE.SphereGeometry(0.26, 20, 14), v => [n3(v.x * 40, v.y * 40, v.z * 40) > 0.55 ? '#fff4c8' : '#14204a', n3(v.x * 40, v.y * 40, v.z * 40) > 0.55 ? 1.3 : 0.1], 0, [gx, y + 1.02, gz]);
      A.add(new THREE.TorusGeometry(0.3, 0.012, 6, 32), BRS, 0, [gx, y + 1.02, gz], [0.4, 0, 0]); solid(gx - 0.3, y, gz - 0.3, gx + 0.3, y + 1.3, gz + 0.3); }
    // the dome's ribs come down into a silver hub; from it hangs an orrery of the seven wanderers, turning
    const hubY = M.domeIn.y1 - 0.05;
    for (let j = 0; j < 10; j++) { const a = (18 + 36 * j) * DEG, pr = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * PI / 2, Di = M.domeIn; pr.push(V3(sin(a) * (Di.r1 + (Di.r0 - Di.r1) * cos(t) - 0.04), Di.y0 + (Di.y1 - Di.y0) * sin(t) - 0.04, cos(a) * (Di.r1 + (Di.r0 - Di.r1) * cos(t) - 0.04))); }
      A.add(tube(pr, 0.045, 24, 5), SIL, -0.3); }
    A.add(lathe([[0.001, -0.1], [0.3, -0.05], [0.34, 0.05], [0.001, 0.08]], 14), SIL, 0.2, [0, hubY, 0]);
    A.add(tube([V3(0, hubY - 0.1, 0), V3(0, hubY - 1.6, 0)], 0.012, 2, 5), SIL, 0);
    KIT.movingPart(A, [0, hubY - 1.7, 0], { axis: 'y', speed: 0.15 }, () => {
      A.add(new THREE.SphereGeometry(0.14, 16, 12), '#fff2c0', 2.6, [0, hubY - 1.75, 0]);
      for (const [r, col, pr, ph, hh] of [[0.32, '#c0c8d0', 0.03, 0.4, 0.0], [0.5, '#e8c890', 0.045, 2.2, 0.05], [0.7, '#5a9ae0', 0.055, 4.0, -0.04], [0.9, '#c86040', 0.045, 5.3, 0.06], [1.15, '#e0b880', 0.09, 1.2, -0.08], [1.35, '#d8c8a0', 0.075, 3.1, 0.1]]) {
        A.add(new THREE.TorusGeometry(r, 0.005, 3, 64), BRS, 0, [0, hubY - 1.75 + hh, 0], [PI / 2, 0, 0]);
        A.add(tube([V3(0, hubY - 1.75, 0), V3(cos(ph) * r, hubY - 1.75 + hh, sin(ph) * r)], 0.004, 2, 3), BRS, 0);
        A.add(new THREE.SphereGeometry(pr, 12, 8), col, 0.3, [cos(ph) * r, hubY - 1.75 + hh, sin(ph) * r]);
      }
    });
    // inside the slit: the night sky beyond, a dark band with stars
    { const half = 0.3, Di = M.domeIn, pos = [];
      for (let k = 1; k < 11; k++) { const t0 = k / 12 * PI / 2, t1 = (k + 1) / 12 * PI / 2, r0 = Di.r1 + (Di.r0 - Di.r1) * cos(t0) - 0.02, r1 = Di.r1 + (Di.r0 - Di.r1) * cos(t1) - 0.02, y0 = Di.y0 + (Di.y1 - Di.y0) * sin(t0), y1 = Di.y0 + (Di.y1 - Di.y0) * sin(t1), a0 = half / r0, a1 = half / r1, Pp = (r, yy, a) => [sin(slitA + a) * r, yy, cos(slitA + a) * r];
        pos.push(...Pp(r0, y0, a0), ...Pp(r0, y0, -a0), ...Pp(r1, y1, a1), ...Pp(r0, y0, -a0), ...Pp(r1, y1, -a1), ...Pp(r1, y1, a1)); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); A.add(g, v => [n3(v.x * 50, v.y * 50, v.z * 50) > 0.6 ? '#ffffff' : '#040814', n3(v.x * 50, v.y * 50, v.z * 50) > 0.6 ? 2 : 0.05], 0); }
    wisps(A, 0, y + 2.2, 0.6, 1.5, 1.2, 1.2, 30, ['#ffffff', '#dff0ff', '#ffe6b0']);
    pot(A, -1.0, y, 1.8, 0.12, '#4a5a7a', 3, 0.75);
    // a crystal on the newel's cap, glowing (the stair arrives here)
    crystal(A, 0, y + 1.3, ST.zc, 0.25, 0.05, 0, 0, 1.6, ['#6a9ad0', '#f4fcff']);
  }

  // ---------------------------------------------------------------- the stair: a hanging lamp in each turn, foxglove on the newel's landings
  A.sec('stair');
  for (let i = 0; i < 4; i++) { const [lx, lz] = SX(0.62, ST.th0 + i * ST.turn + 4.0); starLantern(A, lx, LV[i + 1] - 0.35, lz, 0.8, '#ffe2b8', 0.4); }

  // ---------------------------------------------------------------- snow and icicles on the stone
  A.sec('snow');
  for (let i = 0; i < 3; i++) { const st = M.steps[i], aIn = i < 2 ? M.steps[i + 1].a : S[0].a; ringSnow(A, st.y, aIn, st.a, st.R, 0.12 + 0.03 * i, [0]); }
  M.ledges.forEach((l, i) => { ringSnow(A, l.y1, S[i + 1].a, l.a, l.R, 0.14); rimIcicles(A, l.y0, l.a, l.R, 7, 0.55); });
  ringSnow(A, M.balcony.y1, Dr.a, M.par.a - 0.1, M.par.a / cos(PI / 10), 0.08, [0]);
  rimIcicles(A, M.balcony.y0, M.balcony.a, M.balcony.R, 9, 0.7);
  ringSnow(A, M.cornice.y1, M.dome.r0 - 0.02, M.cornice.R * cos(PI / 10), M.cornice.R, 0.12);
  rimIcicles(A, M.cornice.y0, M.cornice.R * cos(PI / 10), M.cornice.R, 6, 0.4);
  rimIcicles(A, M.steps[0].y - 0.02, M.steps[0].a, M.steps[0].R, 4, 0.12);

  // ---------------------------------------------------------------- the balcony: a silver rail on the pierced parapet, window boxes, the orrery
  A.sec('balcony');
  { const y = M.balcony.y1, R = M.par.a / cos(PI / 10), Hr = M.par.h, corners = [];
    for (let k = 0; k <= 10; k++) { const an = (18 + 36 * k) * DEG; corners.push(V3(sin(an) * R, y, cos(an) * R)); }
    for (let k = 0; k < 10; k++) { const p = corners[k], q = corners[k + 1];
      A.add(tube([V3(p.x, y + Hr + 0.03, p.z), V3(q.x, y + Hr + 0.03, q.z)], 0.035, 2, 6), SIL, -0.3);
      A.add(tube([V3(p.x, y + Hr + 0.08, p.z), V3(q.x, y + Hr + 0.08, q.z)], 0.03, 2, 5), SNOW, 0.03);
      if (k % 2) A.add(starGeo(0.12, 0.05, 0.02), SIL, -0.6, [p.x, y + Hr + 0.2, p.z], [0, (18 + 36 * k) * DEG, 0]);
      for (let j = 0; j < 5; j++) { if (A.R() < 0.4) continue; const u = (j + A.R()) / 5; icicle(A, p.x + (q.x - p.x) * u, y + Hr - 0.01, p.z + (q.z - p.z) * u, 0.06 + 0.22 * A.R() * A.R(), 0.01, 0.35); }
    }
    // window boxes of foxglove on the balcony, under the drum's windows facing front
    for (const k of [1, 9, 3, 7]) { const an = k * 36 * DEG, a = Dr.a + 0.2, bx = sin(an) * a, bz = cos(an) * a;
      A.add(new THREE.BoxGeometry(0.75, 0.28, 0.3), DARKWOOD, 0, [bx, y + 0.14, bz], [0, an, 0]);
      for (let j = 0; j < 4; j++) foxglove(A, bx + cos(an) * (j - 1.5) * 0.17, y + 0.28, bz - sin(an) * (j - 1.5) * 0.17, 0.6 + 0.35 * A.R(), 1.0, 0.05); }
    // the orrery on the balcony
    const ox = sin(40 * DEG) * 3.25, oz = cos(40 * DEG) * 3.25, oy = y;
    A.add(lathe([[0.22, 0], [0.24, 0.05], [0.1, 0.12], [0.06, 0.6], [0.1, 0.66], [0.06, 0.72], [0.02, 0.85]], 12), BRS, -0.2, [ox, oy, oz]);
    A.add(new THREE.TorusGeometry(0.5, 0.014, 5, 48), BRS, -0.4, [ox, oy + 0.85, oz], [PI / 2, 0, 0]);
    KIT.movingPart(A, [ox, oy + 0.9, oz], { axis: 'y', speed: 0.35 }, () => {
      A.add(new THREE.SphereGeometry(0.1, 14, 10), '#ffd890', 2.2, [ox, oy + 0.95, oz]);
      for (const [r, col, pr, ph, hh] of [[0.2, '#c0c8d0', 0.025, 0.4, 0.95], [0.3, '#e8c890', 0.035, 2.2, 0.97], [0.4, '#5a9ae0', 0.045, 4.0, 1.0], [0.48, '#c86040', 0.035, 5.3, 0.98]]) {
        const px = ox + cos(ph) * r, pz = oz + sin(ph) * r;
        A.add(tube([V3(ox, oy + 0.9, oz), V3(ox + cos(ph) * r * 0.5, oy + hh - 0.02, oz + sin(ph) * r * 0.5), V3(px, oy + hh - pr, pz)], 0.005, 6, 4), BRS, 0);
        A.add(new THREE.SphereGeometry(pr, 10, 8), col, 0.15, [px, oy + hh, pz]);
      }
    });
    solid(ox - 0.25, oy, oz - 0.25, ox + 0.25, oy + 1.0, oz + 0.25);
    // rune stones bobbing round the balcony outside the rail
    runeRing(A, 0, y + 1.6, 0, 4.6, 10, 0.24, 0.1, '#a8d6ff');
  }

  // ---------------------------------------------------------------- the dome outside: silver ribs, the observation slit
  A.sec('dome');
  { const prof = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * PI / 2; prof.push([Dm.r1 + (Dm.r0 - Dm.r1) * cos(a), Dm.y0 + (Dm.y1 - Dm.y0) * sin(a)]); }
    const onDome = (an, k, lift = 0) => { const [r, y] = prof[k]; const rr = r + lift; return V3(sin(an) * rr, y + lift * 0.4, cos(an) * rr); };
    for (let j = 0; j < 10; j++) { const an = (18 + 36 * j) * DEG; A.add(tube(prof.map((_, k) => onDome(an, k, 0.045)), 0.05, 40, 6), SIL, -0.35);
      for (let k = 2; k < 20; k += 3) A.add(new THREE.SphereGeometry(0.035, 6, 4), SIL, 0, onDome(an, k, 0.09).toArray()); }
    const half = 0.3, k0 = 1, k1 = 16, pos = [];
    for (let k = k0; k < k1; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], a0 = half / r0, a1 = half / r1, Pq = (r, y, a) => [sin(slitA + a) * (r + 0.03), y + 0.01, cos(slitA + a) * (r + 0.03)];
      pos.push(...Pq(r0, y0, -a0), ...Pq(r0, y0, a0), ...Pq(r1, y1, a1), ...Pq(r0, y0, -a0), ...Pq(r1, y1, a1), ...Pq(r1, y1, -a1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    A.add(g, v => ['#2a1a08', 0.5 + 0.6 * sst(24.4, 22.8, v.y)], 0);
    for (const sd of [-1, 1]) { const pts = []; for (let k = k0; k <= k1; k++) { const [r, y] = prof[k], a = sd * (half + 0.05) / r; pts.push(V3(sin(slitA + a) * (r + 0.09), y + 0.02, cos(slitA + a) * (r + 0.09))); } A.add(tube(pts, 0.06, 30, 6), SIL, -0.3); }
  }

  // ---------------------------------------------------------------- the armillary sphere: brass rings turning round a white star
  A.sec('armillary');
  { const C = [0, 28.8, 0], R = 2.0, yb = M.pedCap.y1, mT = metalFn('#f2d88e', '#5a3a14', 24), ring = (r, t, seg = 120) => new THREE.TorusGeometry(r, t, 8, seg);
    A.add(lathe([[0.3, 0], [0.32, 0.06], [0.16, 0.14], [0.11, 0.5], [0.16, 0.56], [0.09, 0.62], [0.08, 0.95]], 16), BRS, -0.2, [0, yb, 0]);
    for (let k = 0; k < 4; k++) { const an = k / 4 * TAU + PI / 4, pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8, r = 0.1 + (R * 0.62) * sin(u * PI / 2), y = yb + 0.85 + (C[1] - R * 0.78 - yb - 0.85) * u; pts.push(V3(cos(an) * r, y, sin(an) * r)); }
      A.add(tube(pts, 0.035, 16, 6), BRS, -0.2); }
    A.add(ring(R, 0.06), mT, -0.45, C); A.add(ring(R + 0.09, 0.02), mT, -0.5, C);
    for (let k = 0; k < 36; k++) { const an = k / 36 * TAU; A.add(new THREE.BoxGeometry(0.018, k % 3 ? 0.08 : 0.16, 0.13), mT, 0, [C[0] + cos(an) * (R + 0.02), C[1] + sin(an) * (R + 0.02), C[2]], [0, 0, an]); }
    A.add(ring(R * 1.06, 0.055), mT, -0.45, C, [PI / 2, 0, 0]);
    for (let k = 0; k < 10; k++) { const an = k / 10 * TAU; A.add(new THREE.ConeGeometry(0.06, 0.28, 4), mT, -0.5, [C[0] + sin(an) * (R * 1.06 + 0.16), C[1], C[2] + cos(an) * (R * 1.06 + 0.16)], [PI / 2, an, 0, 'YXZ']); }
    const tilt = 23.4 * DEG, ax = V3(sin(tilt), cos(tilt), 0);
    { const a0 = V3(...C).addScaledVector(ax, -R * 1.12), a1 = V3(...C).addScaledVector(ax, R * 1.2); A.add(tube([a0, a1], 0.03, 2, 8), mT, -0.4);
      A.add(starGeo(0.22, 0.09, 0.03), '#fff4d8', 1.4, a1.clone().addScaledVector(ax, 0.2).toArray(), [0, 0, -tilt]); }
    KIT.movingPart(A, C, { axis: 'y', speed: 0.22 }, () => {
      A.add(new THREE.TorusGeometry(R * 0.9, 0.09, 6, 120).scale(1, 1, 0.45), mT, -0.4, C, [PI / 2 + 23.4 * DEG, 0, 0]);
      for (let k = 0; k < 12; k++) { const an = k / 12 * TAU, p = V3(cos(an) * R * 0.9, 0, sin(an) * R * 0.9).applyAxisAngle(V3(1, 0, 0), -23.4 * DEG); A.add(new THREE.OctahedronGeometry(0.05, 0), '#eaf4ff', 1.2, [C[0] + p.x, C[1] + p.y, C[2] + p.z]); }
      A.add(ring(R * 0.8, 0.035), mT, -0.4, C, [PI / 2, 0, 0]);
      const pm = V3(cos(2.1) * R * 0.9, 0, sin(2.1) * R * 0.9).applyAxisAngle(V3(1, 0, 0), -23.4 * DEG); A.add(new THREE.SphereGeometry(0.11, 14, 10), '#dfe8f4', 0.5, [C[0] + pm.x, C[1] + pm.y, C[2] + pm.z]);
    });
    KIT.movingPart(A, C, { axis: 'y', speed: -0.13 }, () => {
      A.add(ring(R * 0.7, 0.03), mT, -0.4, C, [0, 0.5, 0]); A.add(ring(R * 0.7, 0.03), mT, -0.4, C, [0, 0.5 + PI / 2, 0]);
      A.add(ring(R * 0.58, 0.022), metalFn('#e8eef8', '#4a5468', 30), -0.6, C, [PI / 2 - 0.5, 0, 0.3]);
      for (let k = 0; k < 8; k++) { const an = k / 8 * TAU, p = V3(cos(an) * R * 0.58, 0, sin(an) * R * 0.58).applyEuler(new THREE.Euler(-0.5, 0, 0.3)); A.add(new THREE.OctahedronGeometry(0.03, 0), '#ffffff', 1.4, [C[0] + p.x, C[1] + p.y, C[2] + p.z]); }
    });
    A.add(new THREE.IcosahedronGeometry(0.3, 1), '#ffffff', 3.0, C);
    A.add(new THREE.IcosahedronGeometry(0.42, 1), '#d8ecff', 1.2, C, [0.3, 0.2, 0]);
    for (let k = 0; k < 10; k++) { const an = k / 10 * TAU; A.add(new THREE.ConeGeometry(0.06, 0.95, 5), '#eef6ff', 2.0, [C[0] + sin(an) * 0.55, C[1] + cos(an) * 0.55, C[2]], [0, 0, -an]); }
    for (let k = 0; k < 6; k++) { const an = k / 6 * TAU + 0.26; A.add(new THREE.ConeGeometry(0.04, 0.6, 5), '#eef6ff', 1.6, [C[0] + sin(an) * 0.4, C[1], C[2] + cos(an) * 0.4], [PI / 2, an, 0, 'YXZ']); }
    for (let k = 0; k < 40; k++) { const u = A.R() * TAU, v = Math.acos(2 * A.R() - 1), r = 0.6 + A.R() * 0.9; A.add(new THREE.OctahedronGeometry(0.015 + 0.02 * A.R(), 0), '#f4faff', 1.2 + A.R(), [C[0] + sin(v) * cos(u) * r, C[1] + cos(v) * r, C[2] + sin(v) * sin(u) * r]); }
    for (let k = 0; k < 16; k++) { const an = PI + (k / 15 - 0.5) * 1.6; icicle(A, C[0] + cos(an) * (R + 0.02), C[1] + sin(an) * (R + 0.02) - 0.05, C[2] + (A.R() - 0.5) * 0.06, 0.06 + 0.2 * A.R() * A.R(), 0.012, 0.4); }
  }

  // ---------------------------------------------------------------- the snowfield, the path, foxglove in the snow, crystals, motes, falling snow
  A.sec('ground');
  for (let k = 0; k < 20; k++) { const an = k / 20 * TAU + 0.08; if (abs(((an + PI) % TAU) - PI) < 0.42) continue; const r = M.steps[0].a + 0.18;
    drift(A, sin(an) * r, 0, cos(an) * r, 0.8, 0.14 + 0.08 * A.R(), 0.55, an, { nx: 10, nz: 6, soft: true }); }
  for (const [a, r, s] of [[125, 7.0, 0.6], [-130, 7.2, 0.7], [62, 7.4, 0.45], [-60, 7.0, 0.4], [170, 7.8, 0.8]]) { const x = sin(a * DEG) * r, z = cos(a * DEG) * r;
    A.add(KIT.rock(s, s * 0.6, s * 0.8, a), (v, n) => n.y > 0.45 ? mix('#c8d8ec', '#f4f8ff', n.y) : mix('#2a3448', '#6a7890', 0.5 + 0.5 * n3(v.x * 4, v.y * 4, v.z * 4)), 0, [x, s * 0.3, z]);
    crystalCluster(A, x + 0.5, 0, z + 0.2, 4, 1.2); }
  crystalCluster(A, 4.4, M.steps[0].y, 1.4, 5, 1.3); crystalCluster(A, -4.1, M.steps[0].y, -1.9, 5, 1.4);
  // flagstones of the path to the door, swept of snow, and clumps of glowing foxglove either side of it
  for (let k = 0; k < 9; k++) { const z = M.steps[0].a + 0.5 + k * 0.62, w = 1.4; A.add(new THREE.BoxGeometry(w * (0.9 + 0.15 * A.R()), 0.04, 0.55), (v, n) => n.y > 0.5 ? mix('#a8b6cc', '#dde6f2', 0.5 + 0.5 * n3(v.x * 6, v.z * 6, k)) : '#8a98b0', 0, [(A.R() - 0.5) * 0.12, 0.0, z], [0, (A.R() - 0.5) * 0.08, 0]); }
  for (let k = 0; k < 6; k++) { const sd = k % 2 ? 1 : -1, z = M.steps[0].a + 0.8 + (k >> 1) * 1.4 + A.R() * 0.3, x = sd * (1.05 + 0.3 * A.R());
    for (let j = 0; j < 3; j++) foxglove(A, x + (A.R() - 0.5) * 0.3, 0, z + (A.R() - 0.5) * 0.3, 0.7 + 0.5 * A.R(), 1.0, 0.07); }
  for (let k = 0; k < 900; k++) { const a = A.R() * TAU, d = 6.0 + 5.0 * sqrt(A.R()), x = sin(a) * d, z = cos(a) * d, h = 0.05 + 0.14 * A.R(), lx = (A.R() - 0.5) * 0.06; if (abs(x) < 1.0 && z > 0) continue; A.soup.tri(V3(x - 0.005, 0, z), V3(x + 0.005, 0, z), V3(x + lx, h, z + lx), mix('#4a5a6a', '#8a9aaa', A.R()), 0.02); }
  A.sec('motes');
  for (let k = 0; k < 220; k++) { const u = k / 220, an = u * TAU * 3.2 + 0.4, y = 1.5 + u * 25, st = S.find(q => y < q.y1 + 0.3) || Dr, r = (st.R || 2.8) + 1.2 + 0.5 * sin(u * 23) + (A.R() - 0.5) * 0.35;
    const s0 = 0.02 + 0.05 * A.R() * (k % 9 === 0 ? 2 : 1); A.add(new THREE.OctahedronGeometry(s0, 0), A.R() < 0.2 ? '#ffe6b0' : A.R() < 0.3 ? '#d8b8ff' : '#dff0ff', 1.0 + 1.2 * A.R(), [sin(an) * r, y + (A.R() - 0.5) * 0.4, cos(an) * r], [A.R(), A.R(), 0], [1, 1.8, 1]); }
  for (let k = 0; k < 1000; k++) { const a = A.R() * TAU, d = 4.2 + 8 * sqrt(A.R()), x = sin(a) * d, z = cos(a) * d, y = 0.3 + 32 * A.R() ** 1.3, s = 0.012 + 0.016 * A.R();
    A.soup.tri(V3(x - s, y, z), V3(x + s, y + s * 0.3, z + s * 0.4), V3(x, y + s * 1.4, z - s * 0.3), '#f4faff', 0.45 + 0.5 * A.R()); }
}
