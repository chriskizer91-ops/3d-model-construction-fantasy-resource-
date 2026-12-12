// T03 · The Moonmere Tower (Mirrormere, witch). Pass 2: a moon witch's house you can walk into.
// Dreamy and eerie: cool silver-blue moonlight, a great silver moon held in the broken upper half, still black water
// full of stars round a small rock island, mist on the water, and violet foxglove glowing everywhere.
// The stone (bake/moonmere.js): walls with real doors and windows, floors on joists and a column, a wall stair, the
// hearth, the balcony, the parapet, and the floating rings, fragments and cap. Here: everything else.
//   outside   the water (stars, lilies, floating candles, mist, wisps), the landing and boat, crescent lanterns,
//             foxglove on the island, in window boxes, in pots by the door and climbing round it, rune stones
//             orbiting the tower, the held moon with its hoops and runestones, silver chains, the crown's star
//   kitchen   hearth fire, a bubbling cauldron, a worktable, shelves of glowing bottles, hanging herbs, stores
//   library   bookcases, a reading desk under the window, books and candles floating round the column, an orrery,
//             a star map, an owl on its perch, a rug
//   bedroom   a canopied bed with a sleeping white hare, a wardrobe, a standing mirror, a scrying basin in a rune
//             circle, a moon mobile, moths at the moon windows
//   terrace   an armillary turning under the held moon, a telescope, rune stones circling, lanterns, foxglove
import { KIT, V3, THREE, tube, lathe, ell, TAU, DEG, WAX, mix, n3, sst, metalFn, candleCluster, floatCandle, vine, pick } from '../dress/common.js';
const { sin, cos, PI, hypot, atan2, sqrt, abs, max, min, floor } = Math;

const SILV = '#e4ecf6', SILV_LO = '#566276', PAD = ['#16402e', '#4e8250'];
const silver = metalFn(SILV, SILV_LO, 70), brass = metalFn('#e8c070', '#5a3a14', 60);
const WOOD = ['#241a14', '#4a3626', '#6e5240'], OAK = v => mix('#3a2818', '#6a4a30', 0.5 + 0.35 * sin(v.y * 37 + v.x * 11) + 0.15 * n3(v.x * 9, v.y * 9, v.z * 9));
const GLINT = '#e8f0ff', BONE = WAX.bone, FOX = ['#5a1a7a', '#a050e0', '#e2b8ff'], RUNE = '#c8b4ff';

// ------------------------------------------------------------------ where things are (kept in step with the bake)
const FL = [0.95, 4.95, 8.95, 12.95], AI = 2.35;
const pol = (r, deg, y = 0) => [r * sin(deg * DEG), y, r * cos(deg * DEG)];
const yawTo = (a, b) => atan2(-(b[0] - a[0]), -(b[2] - a[2]));   // the walker's yaw looking from a to b
const P_KIT = [0.55, FL[0], 1.15], P_LIB = [...pol(0.95, 250, FL[1])], P_BED = [...pol(0.95, 30, FL[2])], P_TER = [...pol(0.95, 150, FL[3])];

export const LOOK = {
  name: 'The Moonmere Tower', kind: 'Witch', land: 'Mirrormere', mood: 'Dreamy and eerie', height: 26.9, seed: 31,
  pals: [
    { dark: '#14302c', light: '#a9d2c2', metal: '#e8eff9', moss: '#3a6a52', glow: '#bcd2ff' },   // 0 pale sea-green stone, silver
    { dark: '#10161f', light: '#5c6c82', metal: '#e8eff9', moss: '#34584a', glow: '#bcd2ff' },   // 1 blue-grey slate
    { dark: '#0b1412', light: '#56706a', metal: '#c8d4e0', moss: '#24503a', glow: '#a8c0ff' },   // 2 wet island rock
    { dark: '#1c120c', light: '#8a6646', metal: '#e8eff9', moss: '#3a5040', glow: '#c8a8ff' },   // 3 oak timber
    { dark: '#38344a', light: '#dcd8e8', metal: '#e8eff9', moss: '#5a6a58', glow: '#c8b8ff' },   // 4 lilac lime plaster
  ],
  glowGain: 0.85, self: 0.16, wet: 0.45,
  candle: { color: '#ffd2a0', n: 4, dist: 4.2, k: 0.42, cell: 1.4 },
  lights: [
    { p: [0, 18.5, 0], c: '#d4e0ff', i: 3.6, d: 10, flick: 0.02 },                  // the held moon
    { p: [0, 15.0, 0], c: '#b8c8ff', i: 1.6, d: 6, flick: 0.02 },                   // its light down on the terrace
    { p: [...pol(1.25, 216, 1.7)], c: '#ff9a52', i: 2.2, d: 6.5, flick: 0.12 },     // the kitchen's hearth and cauldron
    { p: [...pol(0.9, 320, 7.4)], c: '#ffcf9a', i: 1.5, d: 6, flick: 0.05 },        // the library
    { p: [...pol(0.8, 140, 11.3)], c: '#b8c4ff', i: 1.4, d: 6, flick: 0.04 },       // the bedchamber (moonlit)
    { p: [0.0, 4.1, 3.75], c: '#ffcf9a', i: 0.9, d: 5, flick: 0.08 },               // the door's lantern
  ],
  sky: { hemi: '#3c4a80', ground: '#0c121a', hemiI: 0.9, moon: '#c4d4ff', moonI: 1.5, fog: '#1a2444', fogD: 0.0055, top: '#02040f', horizon: '#2a3462',
    grass: '#121a20', grass2: '#1c2438', dayGrass: '#3e6448', dayGrass2: '#6a7a8a' },
  view: { target: [0, 12.5, 0], close: [20, 6, 34], far: [30, 10, 50], fov: 45 },
  walk: {
    start: [0, 0.6, 4.1, 0],
    floors: [
      { name: 'Potion kitchen', at: [...P_KIT, yawTo(P_KIT, pol(1.5, 216))] },
      { name: 'Library', at: [...P_LIB, yawTo(P_LIB, pol(1.6, 330))] },
      { name: 'Bedchamber', at: [...P_BED, yawTo(P_BED, pol(1.6, 180))] },
      { name: 'Moon terrace', at: [...P_TER, yawTo(P_TER, pol(3, 10))] },
    ],
    solid: [],   // filled below, once the furniture is placed
  },
};
const SOLID = LOOK.walk.solid;
const solidAt = (c, w, h, d, yaw = 0) => { const ca = abs(cos(yaw)), sa = abs(sin(yaw)), hx = (w * ca + d * sa) / 2, hz = (w * sa + d * ca) / 2; SOLID.push([+(c[0] - hx).toFixed(2), +c[1].toFixed(2), +(c[2] - hz).toFixed(2), +(c[0] + hx).toFixed(2), +(c[1] + h).toFixed(2), +(c[2] + hz).toFixed(2)]); };

// ------------------------------------------------------------------ small helpers
// a local frame at (x, y, z) turned by yaw: p(a, b, c) -> world; things built facing local +z
const LF = (x, y, z, yaw) => ({ p: (a, b, c) => [x + a * cos(yaw) + c * sin(yaw), y + b, z - a * sin(yaw) + c * cos(yaw)], yaw, r: (rx = 0, rz = 0) => [rx, yaw, rz, 'YXZ'] });
// a frame against the inside wall at angle th (deg), front `r` from the middle, facing the room
const wallF = (deg, r, y) => { const [x, , z] = pol(r, deg); return LF(x, y, z, deg * DEG + PI); };
const boxIn = (A, F, w, h, d, a, b, c, col, glow = 0, rx = 0, rz = 0) => A.add(new THREE.BoxGeometry(w, h, d), col, glow, F.p(a, b, c), F.r(rx, rz));
// a lighter crescent than the kit's (which is 1,700 triangles): fewer curve points, a one-step bevel on the big ones
function cres(R, depth = 0.08, bevel = 0.02) {
  const r2 = R * 0.83, dx = R * 0.42, x = (R * R - r2 * r2 + dx * dx) / (2 * dx), y = sqrt(R * R - x * x), a1 = atan2(y, x), a2 = atan2(y, x - dx), s = new THREE.Shape();
  s.absarc(0, 0, R, a1, TAU - a1, false); s.absarc(dx, 0, r2, TAU - a2, a2, true);
  const big = R > 0.2;
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: big, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: big ? 14 : 7 }).translate(-R * 0.18, 0, -depth / 2);
}
function archShape(hw, b, sp, c) {
  const rho = hw + c, hA = sqrt(rho * rho - c * c), s = new THREE.Shape();
  s.moveTo(-hw, b); s.lineTo(hw, b); s.lineTo(hw, sp);
  s.absarc(-c, sp, rho, 0, atan2(hA, c), false); s.absarc(c, sp, rho, atan2(hA, -c), PI, false); s.lineTo(-hw, b);
  return s;
}
function waterLily(A, x, y, z, s = 1, col = ['#e8e4f4', '#ffffff']) {
  const ph = A.R() * TAU;
  for (let ring = 0; ring < 3; ring++) {
    const n = 8 - ring, L = (0.05 - ring * 0.01) * s, up = 0.3 + ring * 0.42;
    for (let k = 0; k < n; k++) {
      const a = ph + (k + ring * 0.5) / n * TAU, g = new THREE.SphereGeometry(1, 6, 4, 0, PI, 0, PI).scale(0.017 * s, L * 0.5, 0.006 * s);
      g.translate(0, L * 0.5, 0); g.rotateX(PI / 2 - up);
      A.add(g, v => mix(ring ? col[1] : '#e8e0f4', col[1], 0.3 + ring * 0.3 + 0.3 * v.y / L), 0.45 + ring * 0.1, [x, y + 0.006 * s, z], [0, -a + PI / 2, 0, 'YXZ']);
    }
  }
  A.add(ell(0.013 * s, 0.009 * s, 0.013 * s, 8, 5), '#ffe08a', 1.2, [x, y + 0.015 * s, z]);
}
function lilyPad(A, x, y, z, r, yaw) {
  const g = new THREE.CircleGeometry(r, 18, 0.2, TAU - 0.4).rotateX(-PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const d = hypot(p.getX(i), p.getZ(i)) / r; p.setY(i, 0.006 * d * d); } g.computeVertexNormals();
  A.addThin(g, v => [mix(PAD[0], PAD[1], 0.4 + 0.25 * sin(atan2(v.x, v.z) * 11) + 0.25 * n3(v.x * 30 + x, 0, v.z * 30)), 0.05], 0, [x, y, z], [0, yaw, 0]);
}
// a silver chain hanging from p0 through a sagging curve to p1 (or straight down `drop` when p1 is a number)
function chain(A, p0, p1, sag = 0.3, linkL = 0.085, end = null) {
  const a = V3(...p0), b = typeof p1 === 'number' ? V3(a.x + 0.06, a.y - p1, a.z + 0.04) : V3(...p1), mid = a.clone().lerp(b, 0.5); mid.y -= sag;
  const cv = new THREE.QuadraticBezierCurve3(a, mid, b), n = max(2, floor(cv.getLength() / linkL)), p = V3(), tg = V3();
  for (let i = 0; i < n; i++) {
    cv.getPointAt((i + 0.5) / n, p); cv.getTangentAt((i + 0.5) / n, tg);
    const g = new THREE.TorusGeometry(linkL * 0.42, linkL * 0.11, 3, 6).scale(1, 1.45, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), tg.clone().normalize()), q2 = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), i % 2 ? PI / 2 : 0);
    g.applyQuaternion(q2).applyQuaternion(q); g.translate(p.x, p.y, p.z); A.add(g, silver, -0.35);
  }
  if (end === 'orb') { A.add(new THREE.IcosahedronGeometry(0.07, 1), '#d8e6ff', 1.5, [b.x, b.y - 0.08, b.z]); A.add(new THREE.TorusGeometry(0.08, 0.008, 4, 16), SILV, -0.4, [b.x, b.y - 0.08, b.z], [PI / 2, 0, 0]); }
  if (end === 'moon') A.add(cres(0.09, 0.012, 0.003), silver, -0.6, [b.x, b.y - 0.1, b.z], [0, A.R() * TAU, PI / 2]);
}
// a silver crescent lantern on a pole: a crescent (horns up) holding a glowing orb in a silver cage
function crescentLantern(A, x, y, z, h = 2.6, yaw = 0, col = '#d8e6ff') {
  A.add(new THREE.CylinderGeometry(0.035, 0.05, h, 8).translate(0, h / 2, 0), v => mix('#1c2230', '#3a4658', 0.5 + 0.5 * sin(v.y * 40)), 0, [x, y, z]);
  A.add(lathe([[0.001, 0], [0.11, 0], [0.12, 0.04], [0.06, 0.08], [0.045, 0.14], [0.001, 0.14]], 10), silver, -0.2, [x, y, z]);
  A.add(new THREE.SphereGeometry(0.06, 10, 8), silver, -0.4, [x, y + h, z]);
  A.add(cres(0.34, 0.03, 0.008), silver, -0.5, [x, y + h + 0.3, z], [0, yaw, PI / 2]);
  const oy = y + h + 0.47;
  A.add(new THREE.IcosahedronGeometry(0.1, 2), col, 1.7, [x, oy, z]);
  A.add(new THREE.TorusGeometry(0.105, 0.007, 4, 18), SILV, -0.4, [x, oy, z], [PI / 2, 0, 0]);
  A.add(new THREE.TorusGeometry(0.105, 0.007, 4, 18), SILV, -0.4, [x, oy, z], [0, yaw, 0]);
  A.add(new THREE.ConeGeometry(0.03, 0.12, 6), silver, -0.3, [x, oy + 0.15, z]);
}
function boat(A, x, y, z, yaw) {
  const L = 1.25, Wd = 0.5, D = 0.4, Q = (lx, ly, lz) => { const c = cos(yaw), s = sin(yaw); return [x + lx * c + lz * s, y + ly, z - lx * s + lz * c]; };
  const hull = new THREE.SphereGeometry(1, 28, 10, 0, TAU, PI / 2, PI / 2), p = hull.attributes.position;
  for (let i = 0; i < p.count; i++) { const hx = p.getX(i), hy = p.getY(i), hz = p.getZ(i), bow = sst(0.3, 1, hx); p.setXYZ(i, hx * L, hy * D * (1 - 0.25 * bow) + 0.12 * hx ** 4 * D * 2.2, hz * Wd * (1 - 0.55 * bow * bow)); }
  hull.computeVertexNormals();
  A.addThin(hull, v => { const pl = floor((v.y + D) / 0.07); return [mix(WOOD[1], WOOD[2], 0.3 + 0.25 * sin(pl * 2.3) + 0.25 * n3(v.x * 8, pl, v.z * 8)), 0]; }, 0, Q(0, D * 0.82, 0), [0, yaw, 0]);
  const rim = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, hx = cos(a), bow = sst(0.3, 1, hx); rim.push(V3(...Q(hx * L, D * 0.82 + 0.12 * hx ** 4 * D * 2.2 + 0.01, sin(a) * Wd * (1 - 0.55 * bow * bow)))); }
  A.add(tube(rim, 0.022, 80, 5, true), WOOD[0], 0);
  for (const lx of [-0.4, 0.3]) A.add(new THREE.BoxGeometry(0.16, 0.035, 2 * Wd * (lx > 0 ? 0.78 : 0.86)), WOOD[2], 0, Q(lx, D * 0.62, 0), [0, yaw, 0]);
  for (const sz of [-1, 1]) { const g = new THREE.CylinderGeometry(0.018, 0.018, 1.9, 6).rotateZ(PI / 2 - 0.08 * sz); A.add(g, WOOD[1], 0, Q(0.05, D * 0.7, sz * 0.18), [0, yaw + 0.06 * sz, 0]);
    A.add(new THREE.BoxGeometry(0.42, 0.012, 0.11), WOOD[2], 0, Q(-0.95, D * 0.66, sz * 0.24), [0, yaw + 0.1 * sz, 0]); }
  A.add(new THREE.TorusGeometry(0.09, 0.022, 5, 14), '#a8987a', 0, Q(-0.85, D * 0.45, 0), [PI / 2, 0, 0]);
  return { bow: V3(...Q(L * 0.98, D * 0.9, 0)), stern: V3(...Q(-0.4, D * 0.66, 0)) };
}
function mist(A, pts, w = 0.22) {
  const g = tube(pts, u => w * (0.3 + 0.7 * sin(min(1, u * 1.05) * PI)), 48, 6), p = g.attributes.position, yc = pts[0].y;
  for (let i = 0; i < p.count; i++) p.setY(i, yc + (p.getY(i) - yc) * 0.35);
  g.computeVertexNormals(); A.smokes.push(g);
}
function reeds(A, x, y, z, n = 7, h = 0.9) {
  for (let i = 0; i < n; i++) {
    const a = A.R() * TAU, d = 0.1 * A.R(), bx = x + cos(a) * d, bz = z + sin(a) * d, hh = h * (0.6 + 0.6 * A.R()), lx = (A.R() - 0.5) * 0.18, lz = (A.R() - 0.5) * 0.18;
    A.add(KIT.wire([V3(bx, y - 0.05, bz), V3(bx + lx * 0.4, y + hh * 0.6, bz + lz * 0.4), V3(bx + lx, y + hh, bz + lz)], 0.006, mix('#2a4a30', '#6a8a50', A.R()), 0, 6, 3), null);
    if (A.R() < 0.4) A.add(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 6), '#3a2418', 0, [bx + lx * 0.93, y + hh - 0.08, bz + lz * 0.93], [lz, 0, -lx]);
  }
}

// ------------------------------------------------------------------ foxglove: a spike of violet bells that glow
function foxglove(A, x, y, z, h = 0.8, s = 1, glow = 0.8) {
  const R = A.R, lx = (R() - 0.5) * 0.14 * h, lz = (R() - 0.5) * 0.14 * h, pts = [V3(x, y, z), V3(x + lx * 0.3, y + h * 0.5, z + lz * 0.3), V3(x + lx, y + h, z + lz)];
  A.add(KIT.wire(pts, 0.006 * s, '#36563a', 0, 6, 4), null);
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + R(), L = (0.1 + 0.08 * h) * s, e = V3(x + cos(a) * L, y + 0.03 * s, z + sin(a) * L), m = V3(x + cos(a) * L * 0.5, y + 0.05 * s, z + sin(a) * L * 0.5), sx = -sin(a) * 0.035 * s, sz = cos(a) * 0.035 * s;
    A.soup.quad(V3(x, y + 0.01, z), V3(m.x + sx, m.y, m.z + sz), e, V3(m.x - sx, m.y, m.z - sz), mix('#2a4a30', '#5a8050', R())); }
  const cv = new THREE.CatmullRomCurve3(pts), n = floor(9 + 9 * h), a0 = R() * TAU, up = V3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const u = 0.4 + 0.52 * i / n, p = cv.getPointAt(u), sz = 0.03 * s * (1.15 - 0.75 * (u - 0.4) / 0.52), a = a0 + (R() - 0.5) * 2.4;
    const dir = V3(cos(a) * 0.8, -0.6, sin(a) * 0.8).normalize(), g = new THREE.CylinderGeometry(0.42 * sz, 0.62 * sz, 1.5 * sz, 5, 1, true).translate(0, -0.75 * sz, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, -1, 0), dir)).translate(p.x + dir.x * 0.012 * s, p.y, p.z + dir.z * 0.012 * s);
    A.addThin(g, v => [mix(FOX[0], FOX[1], 0.35 + 0.65 * sst(p.y + 0.01, p.y - 0.02, v.y)), glow * (0.6 + 0.4 * sst(p.y, p.y - 0.03, v.y))], 0);
    if (i % 3 === 0) A.add(new THREE.OctahedronGeometry(0.22 * sz, 0), FOX[2], glow * 1.6, [p.x + dir.x * 1.3 * sz, p.y + dir.y * 1.3 * sz, p.z + dir.z * 1.3 * sz]);
    void up;
  }
  for (let i = 0; i < 4; i++) { const p = cv.getPointAt(0.93 + 0.018 * i); A.add(ell(0.01 * s, 0.016 * s, 0.01 * s, 6, 4), mix('#5a7a4a', FOX[0], i / 4), 0.2, [p.x + (R() - 0.5) * 0.02, p.y, p.z + (R() - 0.5) * 0.02]); }
}
function foxClump(A, x, y, z, n = 3, h = 0.8, s = 1) { for (let k = 0; k < n; k++) { const a = A.R() * TAU, d = k ? 0.06 + 0.1 * A.R() : 0; foxglove(A, x + cos(a) * d, y, z + sin(a) * d, h * (0.7 + 0.5 * A.R()), s); } }
// a clay pot (round) with foxglove in it
function foxPot(A, x, y, z, r = 0.14, n = 3, h = 0.65) {
  A.add(lathe([[0.001, 0], [r * 0.7, 0], [r, r * 1.3], [r * 1.12, r * 1.45], [r * 1.05, r * 1.55], [r * 0.95, r * 1.45], [0.001, r * 1.4]], 12), v => mix('#3a2c3c', '#7a6478', 0.5 + 0.4 * sin(v.y * 40)), 0, [x, y, z]);
  foxClump(A, x, y + r * 1.4, z, n, h, 0.8);
}
// ------------------------------------------------------------------ magic pieces
// a rune stone: a rough sea-green stone with glowing rune strokes on its two faces
function runeStone(A, x, y, z, s, seed, yaw = 0, col = RUNE) {
  A.add(KIT.rock(s * 0.5, s * 0.8, s * 0.32, seed, 2.6, 0.1, 9, 7), v => mix('#284642', '#a2ccbc', 0.4 + 0.35 * sst(-0.1, 0.25, v.y / s)), 0, [x, y, z], [0, yaw, 0]);
  const F = LF(x, y, z, yaw), R = KIT.mix ? A.R : A.R;
  for (const side of [1, -1]) {
    const zz = side * s * 0.33, sw = s * 0.035;
    boxIn(A, F, sw, s * 0.72, 0.006, 0, 0, zz, col, 1.8);
    for (let k = 0; k < 3; k++) { const yy = (R() - 0.45) * s * 0.55, sd = R() < 0.5 ? -1 : 1, an = (R() - 0.5) * 1.4; boxIn(A, F, s * 0.28, sw, 0.006, sd * s * 0.12, yy, zz, col, 1.8, 0, an); }
  }
}
// a leaded window in a hole: glowing glass in the arch's head (the lights below left open, to see out), leading,
// a wooden sill inside with a candle or a pot on it. th: the side's angle; A0/A1: outer/inner apothems; y: floor
function windowGlass(A, th, A0, A1, y, kind, i, M) {
  const zc = (A0 + A1) / 2, put = g => { g.rotateY(th); return g; }, lead = '#28303c';
  if (kind === 'win') {
    const W = M.win, top = W.sp + sqrt((W.hw + W.c) ** 2 - W.c * W.c);
    const head = new THREE.ShapeGeometry(archShape(W.hw, W.sp, W.sp, W.c), 6); // the pointed head only (above the springing)
    { const g = head.clone().translate(0, y, zc); A.add(put(g), v => [mix('#5a6ce0', '#c8a0ff', sst(y + W.sp, y + top, v.y)), 0.75], 0); const g2 = head.clone().rotateY(PI).translate(0, y, zc - 0.004); A.add(put(g2), '#8a8cf0', 0.6, 0); }
    A.add(put(new THREE.BoxGeometry(2 * W.hw, 0.025, 0.03).translate(0, y + W.sp, zc)), lead, 0);
    A.add(put(new THREE.BoxGeometry(0.02, top - W.b, 0.025).translate(0, y + (top + W.b) / 2, zc)), lead, 0);
    for (const yy of [W.b + 0.4, W.b + 0.8]) A.add(put(new THREE.BoxGeometry(2 * W.hw, 0.014, 0.02).translate(0, y + yy, zc)), lead, 0);
    // a little silver crescent in the head's glass
    A.add(put(cres(0.07, 0.01, 0.003).rotateZ(PI / 2).translate(0, y + W.sp + 0.2, zc + 0.02)), silver, 0.6);
    // the inside sill board
    A.add(put(new THREE.BoxGeometry(2 * W.hw + 0.16, 0.04, A0 - A1 + 0.12).translate(0, y + W.b + 0.02, zc - 0.06)), OAK, 0);
  } else if (kind === 'ocu') {
    const O = M.ocu, g = new THREE.CircleGeometry(O.r, 20, -PI / 2 - 1.0, 2.0).translate(0, y + O.cy, zc);
    A.add(put(g), '#a8c0ff', 1.3, 0); A.add(put(new THREE.CircleGeometry(O.r, 20, -PI / 2 - 1.0, 2.0).rotateY(PI).translate(0, y + O.cy, zc - 0.004)), '#9cb4ff', 0.9, 0);
    A.add(put(new THREE.TorusGeometry(O.r - 0.01, 0.014, 4, 28).translate(0, y + O.cy, zc)), lead, 0);
    for (let k = 0; k < 5; k++) { const a = k / 5 * PI; A.add(put(new THREE.BoxGeometry(2 * O.r - 0.02, 0.012, 0.015).rotateZ(a).translate(0, y + O.cy, zc)), lead, 0); }
    A.add(put(KIT.star5(0.07, 0.012, 10, 0.45).translate(0, y + O.cy, zc + 0.01)), silver, 0.8);
  }
}
// a plank door leaf shaped to its arch, hinged on one side and standing open into the room by `ang`
function doorLeaf(A, h, z, y, hinge, ang, thick = 0.07) {
  const g = new THREE.ExtrudeGeometry(archShape(h.hw - 0.02, 0.01, h.sp, h.c - 0.01), { depth: thick, bevelEnabled: false, curveSegments: 10 });
  g.translate(-hinge * (h.hw - 0.02), 0, -thick);   // the hinge edge to x = 0
  const k = new THREE.Matrix4().makeRotationY(hinge * ang); g.applyMatrix4(k); g.translate(hinge * (h.hw - 0.02), y, z);
  A.add(g, v => { const pl = floor(v.x * 5 + v.z * 5 + 20); return [mix(mix(WOOD[1], WOOD[2], 0.35 + 0.3 * sin(pl * 2.7) + 0.2 * n3(pl, v.y * 3, 0)), WOOD[0], 0.15), 0.05]; }, 0);
  // silver strap hinges and a ring pull, set on the leaf's room side
  const n = V3(sin(hinge * ang), 0, cos(hinge * ang)).multiplyScalar(-1), along = V3(cos(hinge * ang), 0, -sin(hinge * ang)).multiplyScalar(-hinge);
  const P0 = V3(hinge * (h.hw - 0.02), y, z);
  for (const yy of [0.5, h.sp - 0.3]) { const c = P0.clone().addScaledVector(along, 0.5).addScaledVector(n, thick + 0.01); A.add(new THREE.BoxGeometry(1.0, 0.05, 0.015), silver, -0.3, [c.x, c.y + yy, c.z], [0, hinge * ang, 0]); }
  const rp = P0.clone().addScaledVector(along, 2 * h.hw - 0.2).addScaledVector(n, thick + 0.02); A.add(new THREE.TorusGeometry(0.07, 0.012, 6, 16), silver, -0.4, [rp.x, rp.y + 1.05, rp.z], [0, hinge * ang, 0]);
}
// a bottle: a slim glass lathe with a glowing potion inside and a cork
function bottle(A, x, y, z, h = 0.22, col = '#a070ff', glow = 1.0, fat = 1) {
  const r = h * 0.22 * fat;
  A.add(lathe([[0.001, 0], [r, 0], [r * 1.05, h * 0.5], [r * 0.4, h * 0.72], [r * 0.32, h * 0.9], [r * 0.38, h * 0.93], [0.001, h * 0.93]], 8), v => [mix(col, '#ffffff', 0.35 * sst(y + h * 0.3, y + h * 0.7, v.y)), glow * (v.y < y + h * 0.55 ? 1 : 0.35)], 0, [x, y, z]);
  A.add(new THREE.CylinderGeometry(r * 0.3, r * 0.34, h * 0.1, 6), '#8a6a4a', 0, [x, y + h * 0.97, z]);
}
function book(A, F, a, b, c, w, h, d, col, open = false) {
  if (!open) { boxIn(A, F, w, h, d, a, b + h / 2, c, col, 0); boxIn(A, F, w * 0.82, h * 0.94, d * 0.02, a, b + h / 2, c + d / 2 + 0.002, '#e8dcc0', 0.05); return; }
  for (const sd of [-1, 1]) { boxIn(A, F, w / 2, 0.012, d, a + sd * w / 4, b + 0.006, c, col, 0, 0, sd * 0.06); boxIn(A, F, w / 2 - 0.02, 0.02, d - 0.02, a + sd * w / 4, b + 0.02, c, '#efe4cc', 0.12, 0, sd * 0.08); }
}
const BOOKS = ['#4a1e3a', '#1e2e4a', '#2a4a3a', '#5a3a1e', '#3a2a5a', '#6a2a2a', '#22323a', '#4a4a6a', '#6a5a3a'];
// a bookcase against the wall: sides, shelves, a back, rows of books (some glowing faintly)
function bookcase(A, deg, r, y, w, h, nSh, solidIt = true) {
  const F = wallF(deg, r, y), d = 0.34;
  for (const sx of [-1, 1]) boxIn(A, F, 0.05, h, d, sx * (w / 2 - 0.025), h / 2, 0, OAK);
  boxIn(A, F, w, 0.05, d, 0, h - 0.025, 0, OAK); boxIn(A, F, w, 0.02, 0.02, 0, h - 0.06, d / 2, '#c8b080', 0.2);
  boxIn(A, F, w, h, 0.02, 0, h / 2, -d / 2 + 0.01, '#2a1c14');
  for (let k = 0; k < nSh; k++) {
    const sy = 0.08 + k * (h - 0.14) / nSh; boxIn(A, F, w - 0.1, 0.03, d, 0, sy, 0, OAK);
    let a = -w / 2 + 0.07;
    while (a < w / 2 - 0.1) { const bw = 0.03 + 0.035 * A.R(), bh = (h - 0.14) / nSh * (0.6 + 0.3 * A.R()); if (A.R() < 0.08) { a += 0.06; continue; }
      book(A, F, a + bw / 2, sy + 0.015, 0, bw, bh, d * 0.8, pick(A, BOOKS)); if (A.R() < 0.06) boxIn(A, F, bw * 0.4, bh * 0.5, 0.004, a + bw / 2, sy + 0.015 + bh * 0.5, d * 0.4 + 0.004, '#d8c0ff', 1.2); a += bw + 0.004; }
  }
  if (solidIt) solidAt(F.p(0, 0, 0), w, h, d, F.yaw);
  return F;
}
// a table (oak top, turned legs) in frame F: top w x d at height h
function table(A, F, w, d, h, solidIt = true) {
  boxIn(A, F, w, 0.05, d, 0, h - 0.025, 0, OAK);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = F.p(sx * (w / 2 - 0.07), 0, sz * (d / 2 - 0.07)); A.add(lathe([[0.035, 0], [0.04, 0.05], [0.03, 0.12], [0.032, h * 0.5], [0.04, h * 0.55], [0.03, h * 0.6], [0.032, h - 0.05], [0.04, h - 0.05]], 8), OAK, 0, p); }
  boxIn(A, F, w - 0.14, 0.06, 0.03, 0, h - 0.08, d / 2 - 0.07, OAK); boxIn(A, F, w - 0.14, 0.06, 0.03, 0, h - 0.08, -d / 2 + 0.07, OAK);
  if (solidIt) solidAt(F.p(0, 0, 0), w, h, d, F.yaw);
}
function chair(A, F, h = 0.46) {
  boxIn(A, F, 0.44, 0.04, 0.42, 0, h, 0, OAK);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) boxIn(A, F, 0.04, h, 0.04, sx * 0.19, h / 2, sz * 0.18, OAK);
  for (const sx of [-1, 1]) boxIn(A, F, 0.04, 0.55, 0.04, sx * 0.19, h + 0.27, -0.18, OAK);
  boxIn(A, F, 0.42, 0.22, 0.03, 0, h + 0.42, -0.19, OAK); A.add(cres(0.07, 0.01, 0.003), silver, 0.4, F.p(0, h + 0.42, -0.17), F.r(0, PI / 2));
  boxIn(A, F, 0.38, 0.05, 0.36, 0, h + 0.045, 0.01, '#3a2a5a');
}
// a crystal cluster: violet and silver-blue points that glow
function crystals(A, x, y, z, s = 1, cols = ['#b48cff', '#9cc8ff', '#e0d0ff']) {
  const n = 5 + ((A.R() * 4) | 0);
  for (let k = 0; k < n; k++) { const a = A.R() * TAU, tilt = 0.15 + 0.45 * A.R() * (k ? 1 : 0.2), L = (0.08 + 0.14 * A.R()) * s * (k ? 0.8 : 1.4), r = L * 0.18;
    const g = new THREE.ConeGeometry(r, L * 0.25, 6).translate(0, L * 0.5 + L * 0.125, 0); g.merge ? 0 : 0; const body = new THREE.CylinderGeometry(r, r * 1.1, L * 0.5, 6).translate(0, L * 0.25, 0);
    for (const gg of [g, body]) { gg.rotateZ(tilt * cos(a)).rotateX(tilt * sin(a)); A.add(gg, pick(A, cols), 1.3 + 0.4 * A.R(), [x, y, z]); } }
}
// an orrery: a brass sun on a stand, rings and little planets turning round it
function orrery(A, x, y, z, s = 1) {
  A.add(lathe([[0.001, 0], [0.16 * s, 0], [0.17 * s, 0.03 * s], [0.05 * s, 0.06 * s], [0.03 * s, 0.5 * s], [0.06 * s, 0.53 * s], [0.001, 0.55 * s]], 12), brass, -0.2, [x, y, z]);
  const c = [x, y + 0.75 * s, z];
  A.add(new THREE.IcosahedronGeometry(0.07 * s, 2), '#ffd890', 1.8, c);
  A.add(new THREE.CylinderGeometry(0.008 * s, 0.008 * s, 0.2 * s, 6), brass, 0, [x, y + 0.6 * s, z]);
  const pl = [[0.16, '#c8d4ff', 0.02, 0.5], [0.26, '#ffb0c8', 0.028, -0.35], [0.37, '#a8ffe0', 0.034, 0.24], [0.48, '#d0b8ff', 0.04, -0.16]];
  pl.forEach(([r, col, pr, sp], k) => KIT.movingPart(A, c, { axis: 'y', speed: sp }, () => {
    A.add(new THREE.TorusGeometry(r * s, 0.004 * s, 4, 40), brass, -0.3, c, [PI / 2 + 0.06 * k, 0, 0.04 * k]);
    const a = k * 1.7; A.add(new THREE.SphereGeometry(pr * s, 10, 8), col, 1.1, [c[0] + cos(a) * r * s, c[1] + 0.06 * k * sin(a) * r, c[2] + sin(a) * r * s]);
    A.add(new THREE.CylinderGeometry(0.003 * s, 0.003 * s, r * s, 4).rotateZ(PI / 2).rotateY(-a).translate(cos(a) * r * s / 2, 0, sin(a) * r * s / 2), brass, 0, c);
  }));
}
// an armillary sphere: nested silver rings turning the opposite ways round a glowing moon-pearl
function armillary(A, x, y, z, R = 0.45) {
  const c = [x, y, z];
  A.add(new THREE.IcosahedronGeometry(R * 0.22, 2), '#e8f0ff', 1.9, c);
  KIT.movingPart(A, c, { axis: 'y', speed: 0.25 }, () => { A.add(new THREE.TorusGeometry(R, 0.016, 5, 56), silver, -0.5, c, [0, 0, 0]); A.add(new THREE.TorusGeometry(R, 0.016, 5, 56), silver, -0.5, c, [PI / 2, 0, 0]);
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; A.add(new THREE.OctahedronGeometry(0.022, 0), '#d8e4ff', 1.6, [x + cos(a) * R, y + sin(a) * R, z]); } });
  KIT.movingPart(A, c, { axis: 'y', speed: -0.18 }, () => { A.add(new THREE.TorusGeometry(R * 0.82, 0.012, 5, 48), brass, -0.4, c, [PI / 2 - 0.41, 0, 0]); A.add(new THREE.TorusGeometry(R * 0.82, 0.006, 4, 48), '#c8b4ff', 1.2, c, [PI / 2 - 0.41, 0.3, 0]); });
  KIT.movingPart(A, c, { axis: 'y', speed: 0.4 }, () => { A.add(new THREE.TorusGeometry(R * 0.64, 0.01, 5, 40), silver, -0.4, c, [0.6, 0, 0.5]); A.add(cres(0.07, 0.01, 0.004), silver, 1.0, [x + R * 0.64, y, z], [0, 0, PI / 2]); });
}
// an owl: a pale barn owl of ellipsoids with amber eyes that glow a little
function owl(A, x, y, z, yaw, s = 1) {
  const F = LF(x, y, z, yaw);
  A.add(ell(0.11 * s, 0.17 * s, 0.1 * s, 12, 9), v => mix('#c8b8a0', '#f4ece0', sst(y, y + 0.25 * s, v.y) * 0.6 + 0.3 * n3(v.x * 40, v.y * 40, v.z * 40)), 0, F.p(0, 0.17 * s, 0));
  A.add(ell(0.095 * s, 0.085 * s, 0.085 * s, 12, 8), '#f2ebe0', 0, F.p(0, 0.37 * s, 0.01 * s));
  A.add(ell(0.085 * s, 0.07 * s, 0.02 * s, 12, 6), '#fffaf2', 0.05, F.p(0, 0.37 * s, 0.075 * s));
  for (const sx of [-1, 1]) { A.add(new THREE.SphereGeometry(0.018 * s, 8, 6), '#ffb030', 1.4, F.p(sx * 0.035 * s, 0.38 * s, 0.09 * s)); A.add(new THREE.SphereGeometry(0.009 * s, 6, 4), '#100808', 0, F.p(sx * 0.035 * s, 0.38 * s, 0.105 * s));
    A.add(ell(0.035 * s, 0.13 * s, 0.07 * s, 8, 6), '#b09878', 0, F.p(sx * 0.1 * s, 0.17 * s, -0.01 * s), F.r(0, sx * 0.15)); }
  A.add(new THREE.ConeGeometry(0.012 * s, 0.03 * s, 5), '#d8b070', 0, F.p(0, 0.35 * s, 0.1 * s), F.r(PI / 2 + 0.3));
}
// a white hare curled asleep
function hare(A, x, y, z, yaw, s = 1) {
  const F = LF(x, y, z, yaw), col = v => mix('#d8d8e4', '#ffffff', 0.5 + 0.4 * n3(v.x * 30, v.y * 30, v.z * 30));
  A.add(ell(0.18 * s, 0.11 * s, 0.13 * s, 12, 8), col, 0.05, F.p(0, 0.1 * s, 0));
  A.add(ell(0.075 * s, 0.065 * s, 0.07 * s, 10, 8), col, 0.05, F.p(0.17 * s, 0.1 * s, 0.03 * s));
  for (const sz of [-1, 1]) A.add(ell(0.025 * s, 0.012 * s, 0.11 * s, 8, 5), col, 0.05, F.p(0.13 * s, 0.15 * s, 0.03 * s + sz * 0.03 * s), F.r(0.1, 0.5 + sz * 0.2));
  A.add(new THREE.SphereGeometry(0.035 * s, 8, 6), '#ffffff', 0.1, F.p(-0.18 * s, 0.12 * s, 0));
}
// a bundle of drying herbs hanging from a cord
function herbBundle(A, x, y, z, len = 0.4, col = '#4a6a3a') {
  A.add(KIT.wire([V3(x, y, z), V3(x, y - 0.25, z)], 0.003, '#a8987a', 0, 2, 3), null);
  for (let k = 0; k < 9; k++) { const a = A.R() * TAU, sp = 0.02 + 0.05 * A.R(); A.add(KIT.wire([V3(x, y - 0.25, z), V3(x + cos(a) * sp, y - 0.25 - len * (0.6 + 0.4 * A.R()), z + sin(a) * sp)], 0.005, mix(col, '#8aa060', A.R()), 0, 3, 3), null); }
  A.add(new THREE.TorusGeometry(0.018, 0.006, 4, 8), '#8a6a4a', 0, [x, y - 0.25, z], [PI / 2, 0, 0]);
}

export function dress(A, M) {
  const wy = M.water, Ri = M.kerbRi, YI = M.isleY;
  // ================================================================ the water: still, black-blue, full of stars
  A.sec('water');
  { const g = new THREE.RingGeometry(4.4, Ri + 0.04, 120, 3).rotateX(-PI / 2);
    A.add(g, v => [mix(mix('#03061a', '#0c1438', 0.5 + 0.5 * n3(v.x * 0.9, 0, v.z * 0.9)), '#1a2a5a', 0.4 * sst(0.4, 0.9, n3(v.x * 2.3 + 4, 1, v.z * 2.3))), 0.5], 0, [0, wy, 0]); }
  for (let k = 0; k < 520; k++) {
    const a = A.R() * TAU, d = 5.0 + (Ri - 5.05) * A.R(), x = sin(a) * d, z = cos(a) * d, s = 0.006 + 0.016 * A.R() ** 3, y = wy + 0.003, c = pick(A, ['#ffffff', '#dce6ff', '#e4dcff', '#c8dcff']);
    A.soup.quad(V3(x - s, y, z), V3(x, y, z - s * 0.3), V3(x + s, y, z), V3(x, y, z + s * 0.3), c, 1.5);
    A.soup.quad(V3(x, y, z - s), V3(x + s * 0.3, y, z), V3(x, y, z + s), V3(x - s * 0.3, y, z), c, 1.5);
  }
  for (let k = 0; k < 150; k++) {
    const u = A.R(), th = (24 + (A.R() - 0.5) * 22 * (0.4 + u)) * DEG, r = 5.05 + u * (Ri - 5.1), x = sin(th) * r, z = cos(th) * r, w = 0.05 + 0.12 * A.R() * (1 - u * 0.5), y = wy + 0.004;
    A.soup.quad(V3(x - w * cos(th), y, z + w * sin(th)), V3(x, y, z - 0.012), V3(x + w * cos(th), y, z - w * sin(th)), V3(x, y, z + 0.012), GLINT, 2.0 + A.R());
  }
  const padSpots = [[-50, 5.3, 0.2, 1], [-44, 5.7, 0.15, 0], [-58, 5.65, 0.14, 1], [-120, 5.4, 0.2, 1], [-112, 5.8, 0.13, 0], [-128, 5.75, 0.16, 0], [150, 5.5, 0.18, 1], [160, 5.8, 0.14, 0],
    [95, 5.35, 0.2, 1], [102, 5.75, 0.15, 1], [86, 5.8, 0.12, 0], [-8, 5.6, 0.16, 1], [-15, 5.3, 0.12, 0], [205, 5.4, 0.17, 1], [60, 5.8, 0.13, 0], [-170, 5.5, 0.14, 1], [-80, 5.8, 0.12, 0]];
  for (const [deg, r, s, lily] of padSpots) { const th = deg * DEG, x = sin(th) * r, z = cos(th) * r; lilyPad(A, x, wy + 0.005, z, s, A.R() * TAU); if (lily) waterLily(A, x + 0.03, wy + 0.008, z, 2.4 + A.R() * 0.6); }
  for (const [deg, r, h] of [[-30, 5.35, 0.07], [-22, 5.75, 0.05], [12, 5.5, 0.06], [38, 5.85, 0.05], [-65, 5.45, 0.06], [70, 5.4, 0.07], [130, 5.55, 0.05], [-140, 5.5, 0.06], [175, 5.75, 0.05], [-95, 5.55, 0.07], [5, 5.85, 0.04], [-38, 5.85, 0.05]])
    floatCandle(A, sin(deg * DEG) * r, wy + 0.004, cos(deg * DEG) * r, h, BONE);
  for (let k = 0; k < 7; k++) { const a0 = k * 51 * DEG + 0.3, len = 1.0 + 0.4 * sin(k), r = 5.1 + 0.45 * sin(k * 1.7), pts = [];
    for (let i = 0; i <= 10; i++) { const a = a0 + i / 10 * len; pts.push(V3(sin(a) * (r + 0.2 * sin(i * 0.9 + k)), wy + 0.18, cos(a) * (r + 0.2 * sin(i * 0.9 + k)))); } mist(A, pts, 0.3); }
  for (let k = 0; k < 16; k++) { const th = A.R() * TAU, r = 5.0 + 0.9 * A.R(), y = wy + 0.35 + 1.6 * A.R() ** 2, s = 0.025 + 0.025 * A.R();
    A.add(new THREE.IcosahedronGeometry(s, 1), pick(A, ['#cfe6ff', '#d8c0ff', '#e0d8ff']), 2.2, [sin(th) * r, y, cos(th) * r]); }
  for (const deg of [-75, -70, -150, 120, 128, 70, 200, 215, -105]) { const th = deg * DEG; reeds(A, sin(th) * (Ri - 0.18), wy, cos(th) * (Ri - 0.18), 6 + ((A.R() * 4) | 0), 0.8); }

  // ================================================================ the island: shore rocks, ferns, moonflowers, foxglove
  A.sec('isle');
  for (let k = 0; k < 28; k++) {
    const th = k / 28 * TAU + A.R() * 0.15, r = 4.55 + 0.35 * A.R(), s = 0.25 + 0.35 * A.R(); if (abs(((th / DEG + 180) % 360) - 180 - 30) < 12) continue;
    A.add(KIT.rock(s * 1.3, s * 0.7, s, k * 3.1, 2.6, 0.2, 10, 7), v => mix('#0e1816', '#4a5e58', 0.35 + 0.4 * sst(-0.2, 0.3, v.y) + 0.2 * n3(v.x * 4, v.y * 4, v.z * 4)), 0, [sin(th) * r, wy + s * 0.1, cos(th) * r], [0, th + A.R(), 0]);
    if (A.R() < 0.5) A.add(ell(s * 0.7, s * 0.18, s * 0.6, 8, 4), '#2a5236', 0, [sin(th) * r, wy + s * 0.55, cos(th) * r]);
  }
  const offPath = th => abs(sin(th)) * 4 > 1.6 || cos(th) < 0;   // keep the front path to the door clear
  for (const deg of [-60, -100, -140, 160, 120, 80, 200, -25, 50]) { const th = deg * DEG, r = 3.85 + 0.1 * A.R(); KIT.fern(A, sin(th) * r, YI, cos(th) * r, 0.8 + 0.3 * A.R(), '#2c5a48'); }
  for (let k = 0; k < 45; k++) { const th = A.R() * TAU, r = 3.65 + 0.5 * A.R(); if (!offPath(th)) continue; KIT.flower(A, sin(th) * r, YI, cos(th) * r, 0.1 + A.R() * 0.2, { col: pick(A, ['#f2f0ff', '#dcd8f8', '#ffffff', '#c8d8f4']), s: 1.1 + A.R() * 0.6 }); }
  for (const [deg, r, s] of [[-40, 3.8, 0.12], [-35, 3.95, 0.08], [140, 3.85, 0.1], [-130, 3.9, 0.11], [100, 3.9, 0.09]]) KIT.glowcapCluster(A, sin(deg * DEG) * r, YI, cos(deg * DEG) * r, 3, s * 7, KIT.CAP.teal);
  // foxglove in clumps round the island (Chris asked for purple foxglove glow)
  for (const deg of [-32, -70, -110, -165, 165, 118, 75, 205, 245, 290]) { const th = deg * DEG, r = 3.75 + 0.3 * A.R(); foxClump(A, sin(th) * r, YI, cos(th) * r, 3 + ((A.R() * 2) | 0), 0.9, 1.1); }

  // ================================================================ the front door: the leaf standing open, lantern, steps
  A.sec('door');
  const Dr = M.door, A0 = M.AO[0];
  doorLeaf(A, Dr, AI + 0.08, M.FL[0], -1, 86 * DEG);
  solidAt([-0.66, M.FL[0], AI - 0.64], 0.16, 2.5, 1.42);
  { const bx = 0.0, by = 4.25, bz = A0 + 0.75;   // a lantern on an iron bracket over the door
    A.add(KIT.wire([V3(bx, by + 0.35, A0 + 0.02), V3(bx, by + 0.38, bz - 0.25), V3(bx, by + 0.3, bz)], 0.018, '#262c38', 0, 10, 5), null);
    A.add(KIT.wire([V3(bx, by + 0.3, bz), V3(bx, by + 0.05, bz)], 0.006, SILV, -0.3, 2, 4), null);
    A.add(lathe([[0.001, 0.2], [0.1, 0.2], [0.13, 0.15], [0.1, 0.12], [0.09, -0.08], [0.12, -0.1], [0.001, -0.12]], 8), '#2a3040', 0, [bx, by - 0.2, bz]);
    A.add(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8), '#ffd8a0', 1.9, [bx, by - 0.22, bz]); }
  for (const sx of [-1, 1]) crescentLantern(A, sx * 1.55, YI, A0 + 0.95, 2.2, 0);
  candleCluster(A, -0.8, YI + 0.14, A0 + 0.6, 4, [BONE, WAX.lilac], { spread: 0.1, hmin: 0.07, hmax: 0.3, r: 0.03, smoke: 1.4 });
  candleCluster(A, 0.85, YI + 0.14, A0 + 0.6, 3, [BONE], { spread: 0.08, hmin: 0.06, hmax: 0.22, r: 0.028 });
  // foxglove in pots on the plinth either side of the door, and foxglove climbing up round the portal
  for (const sx of [-1, 1]) foxPot(A, sx * 1.35, M.FL[0], A0 + 0.2, 0.15, 4, 0.75);
  for (const sx of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14, y = M.FL[0] + u * 3.6, x = sx * (1.08 + 0.1 * sin(u * 9 + sx) - 0.35 * sst(0.75, 1, u)); pts.push(V3(x, y, A0 + 0.33 + 0.04 * sin(u * 13))); }
    const cv = vine(A, pts, 0.02, 40, sx > 0 ? 3 : 5, ['#2a4a3e', '#6a9a7e']);
    for (let k = 0; k < 22; k++) { const p = cv.getPointAt(0.1 + 0.88 * k / 22); foxglove(A, p.x, p.y - 0.12, p.z + 0.04, 0.28 + 0.12 * A.R(), 0.7, 0.85); }
  }
  // a broom against the wall
  { const x = 1.6, z = A0 + 0.12, y = M.FL[0];
    A.add(new THREE.CylinderGeometry(0.018, 0.022, 1.5, 6).translate(0, 1.15, 0), WOOD[2], 0, [x, y, z], [0.12, 0, -0.18]);
    A.addThin(new THREE.ConeGeometry(0.15, 0.5, 12, 1, true).translate(0, 0.27, 0), v => mix('#5a4a2a', '#a89050', 0.5 + 0.5 * sin(atan2(v.x, v.z) * 13)), 0, [x, y, z], [0.12, 0, -0.18]); }
  // window boxes of foxglove under the kitchen's windows (outside)
  for (const k of [7, 8, 9]) { const th = k * 36 * DEG, F = LF(sin(th) * (A0 + 0.16), M.FL[0] + M.win.b - 0.16, cos(th) * (A0 + 0.16), th);
    boxIn(A, F, 0.95, 0.2, 0.28, 0, 0.1, 0, OAK); boxIn(A, F, 0.97, 0.03, 0.3, 0, 0.2, 0, '#2a1c14');
    for (let i = 0; i < 4; i++) { const p = F.p(-0.33 + i * 0.22, 0.2, 0); foxglove(A, p[0], p[1], p[2], 0.42 + 0.15 * A.R(), 0.8); }
    A.add(new THREE.BoxGeometry(0.05, 0.05, 0.3), '#262c38', 0, F.p(-0.4, -0.05, -0.05), F.r()); A.add(new THREE.BoxGeometry(0.05, 0.05, 0.3), '#262c38', 0, F.p(0.4, -0.05, -0.05), F.r()); }
  // flat stones to the landing
  for (let k = 0; k < 4; k++) { const th = (14 + k * 5) * DEG, r = 4.1 + k * 0.22; A.add(KIT.rock(0.24, 0.05, 0.2, k + 40, 2.6, 0.1, 8, 5), '#4a5a58', 0, [sin(th) * r, YI - 0.02 - k * 0.1, cos(th) * r], [0, th, 0]); }

  // ================================================================ the landing and the moored boat
  A.sec('boat');
  { const th = 30 * DEG, c = cos(th), s = sin(th), Q = (r, y, t = 0) => V3(sin(th) * r + c * t, y, cos(th) * r - s * t);
    for (const r of [4.75, 5.35]) for (const t of [-0.32, 0.32]) A.add(new THREE.CylinderGeometry(0.06, 0.07, 0.75, 7), WOOD[0], 0, [Q(r, 0, t).x, wy + 0.12, Q(r, 0, t).z]);
    for (let i = 0; i < 7; i++) { const r = 4.55 + i * 0.16; A.add(new THREE.BoxGeometry(0.78, 0.04, 0.14), v => mix(WOOD[1], WOOD[2], 0.5 + 0.3 * sin(v.x * 40 + i)), 0, [Q(r, 0).x, wy + 0.42, Q(r, 0).z], [0, th + (i % 2 ? 0.03 : -0.02), 0]); }
    const post = Q(5.4, wy + 0.55, 0.36); A.add(new THREE.CylinderGeometry(0.07, 0.08, 0.7, 7), WOOD[0], 0, [post.x, wy + 0.3, post.z]);
    const bt = boat(A, sin(44 * DEG) * 5.55, wy - 0.12, cos(44 * DEG) * 5.55, 44 * DEG - PI / 2 + 0.1);
    A.add(KIT.wire([V3(post.x, post.y - 0.05, post.z), V3((post.x + bt.bow.x) / 2, wy + 0.25, (post.z + bt.bow.z) / 2), bt.bow], 0.012, '#a8987a', 0, 12, 4), null);
    crescentLantern(A, bt.bow.x - 0.12, bt.bow.y - 0.25, bt.bow.z - 0.02, 0.55, 0.3, '#ffe0b0');
    KIT.candle(A, bt.stern.x, bt.stern.y + 0.02, bt.stern.z, 0.12, 0.03, BONE, { drips: 3 }); }
  A.sec('lanterns');
  for (const deg of [-35, 62, 135, -125, -80]) { const th = deg * DEG, r = (M.kerbRi + M.kerbRo) / 2; crescentLantern(A, sin(th) * r, M.kerbY, cos(th) * r, 2.5 + 0.3 * sin(deg), th); }

  // ================================================================ buttress finials and climbing moonflower vines
  A.sec('vines');
  for (const [th, r, y] of M.butt) { const x = sin(th) * r, z = cos(th) * r;
    A.add(lathe([[0.001, 0], [0.12, 0], [0.13, 0.05], [0.06, 0.1], [0.04, 0.3], [0.07, 0.34], [0.001, 0.36]], 10), silver, -0.25, [x, y - 0.02, z]);
    A.add(cres(0.22, 0.025, 0.006), silver, -0.5, [x, y + 0.52, z], [0, th, PI / 2]);
    A.add(new THREE.IcosahedronGeometry(0.065, 1), '#d8e6ff', 1.4, [x, y + 0.62, z]); }
  const wallOut = y => y < 4.95 ? M.AO[0] + 0.05 : y < 8.95 ? M.AO[1] + 0.05 : M.AO[2] + 0.05;
  for (const [a0, turn, top, seed] of [[-60, 0.5, 9.2, 3], [100, -0.4, 7.2, 5], [205, 0.4, 11.4, 7], [-150, -0.3, 6.0, 9]]) {
    const pts = [], n = 16;
    for (let i = 0; i <= n; i++) { const u = i / n, y = YI + u * (top - YI), th = (a0 * DEG) + turn * u + 0.12 * sin(u * 9 + seed), r = wallOut(y) / cos(((th / DEG % 36) + 36) % 36 * DEG - 18 * DEG) * cos(18 * DEG) * 0 + wallOut(y) + 0.02; pts.push(V3(sin(th) * r, y, cos(th) * r)); }
    const cv = vine(A, pts, 0.03, 50, seed, ['#2a4a3e', '#7aa08e']);
    for (let k = 0; k < 22; k++) { const p = cv.getPointAt(0.08 + 0.9 * A.R()), o = V3(p.x, 0, p.z).normalize().multiplyScalar(0.06);
      if (k % 3 === 0) { foxglove(A, p.x + o.x, p.y - 0.1, p.z + o.z, 0.3, 0.7, 0.8); continue; }
      for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; A.add(new THREE.CircleGeometry(0.028, 5), '#f4f6ff', 0.5, [p.x + o.x + cos(a) * 0.025 * o.z * 15, p.y + sin(a) * 0.025, p.z + o.z - cos(a) * 0.025 * o.x * 15], [0, atan2(o.x, o.z), 0]); }
      A.add(new THREE.SphereGeometry(0.012, 5, 4), '#ffe8a0', 0.9, [p.x + o.x * 1.3, p.y, p.z + o.z * 1.3]); } }

  // ================================================================ windows: leaded glass, sills
  A.sec('windows');
  M.windows.forEach(([th, a0, a1, y, kind], i) => windowGlass(A, th, a0, a1, y, kind, i, M));
  for (const e of M.matB) { const m = new THREE.Matrix4().fromArray(e);
    for (const zf of [0.258, -0.258]) { const g = new THREE.ShapeGeometry(archShape(0.22, -0.48, 0.28, 0.09), 6); if (zf < 0) g.rotateY(PI); g.translate(0, 0, zf); g.applyMatrix4(m); A.add(g, '#a8d4ff', 0.9); } }

  // ================================================================ rune stones orbiting the tower (outside, mid height)
  A.sec('orbit');
  KIT.movingPart(A, [0, 7.5, 0], { axis: 'y', speed: 0.07 }, () => {
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + 0.3, r = 4.75 + 0.2 * sin(k * 2.1), y = 7.3 + 1.3 * sin(k * 2.7 + 0.5), s = 0.4 + 0.12 * sin(k * 1.3);
      runeStone(A, sin(a) * r, y, cos(a) * r, s, 200 + k, a + PI / 2);
      for (let j = 0; j < 3; j++) { const b = a + (j - 1) * 0.06; A.add(new THREE.IcosahedronGeometry(0.03, 0), '#c8d8ff', 2.0, [sin(b) * (r + 0.3), y - 0.45 - 0.12 * j, cos(b) * (r + 0.3)]); } }
  });

  // ================================================================ the potion kitchen (ground floor)
  A.sec('kitchen');
  const y0 = M.FL[0], Hd = M.hearth.th / DEG;
  // the fire in the hearth: logs, embers, flames
  { const F = wallF(Hd, 2.1, y0);
    for (const [a, rz] of [[-0.18, 0.15], [0.16, -0.12], [0, 0.0]]) A.add(new THREE.CylinderGeometry(0.06, 0.07, 0.62, 7).rotateZ(PI / 2 + rz), v => mix('#1a100a', '#4a2e1a', 0.5 + 0.5 * n3(v.x * 20, v.y * 20, v.z * 20)), 0, F.p(a * 0.3, 0.07 + (a === 0 ? 0.1 : 0), a), F.r());
    for (let k = 0; k < 14; k++) A.add(ell(0.03 + 0.03 * A.R(), 0.015, 0.03 + 0.02 * A.R(), 6, 4), pick(A, ['#ff6a20', '#ff9a40', '#ffc060']), 2.0, F.p((A.R() - 0.5) * 0.7, 0.02, (A.R() - 0.5) * 0.35));
    for (let k = 0; k < 6; k++) { const p = F.p((k - 2.5) * 0.11, 0.14, (A.R() - 0.5) * 0.15); A.flames.push(KIT.flameGeo(p[0], p[1], p[2], 3.2 + 2.2 * A.R())); }
    const hk = F.p(0, 0.85, 0.05); A.add(KIT.wire([V3(hk[0], hk[1] + 0.25, hk[2]), V3(hk[0], hk[1], hk[2])], 0.01, '#1a1a22', 0, 3, 4), null);
    A.add(lathe([[0.001, 0], [0.12, 0.02], [0.15, 0.1], [0.14, 0.2], [0.12, 0.22], [0.001, 0.22]], 10), '#1e1e26', 0, [hk[0], hk[1] - 0.22, hk[2]]); }   // a kettle on the hook
  // the cauldron on the hearth stone: an iron pot on three legs over a small fire, the brew glowing, bubbles, steam
  { const [cx, , cz] = pol(1.42, Hd), cy = y0 + 0.09, R = 0.36;
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; A.add(new THREE.CylinderGeometry(0.025, 0.035, 0.32, 6), '#16161c', 0, [cx + cos(a) * R * 0.75, cy + 0.12, cz + sin(a) * R * 0.75], [sin(a) * 0.2, 0, -cos(a) * 0.2]); }
    A.add(lathe([[0.001, 0.2], [0.18, 0.21], [0.3, 0.28], [R, 0.42], [R * 1.02, 0.56], [R * 0.93, 0.66], [R * 0.98, 0.7], [R * 0.92, 0.72], [R * 0.86, 0.66], [R * 0.9, 0.56]], 20), v => mix('#121218', '#3a3a48', 0.3 + 0.4 * n3(v.x * 12, v.y * 12, v.z * 12)), 0, [cx, cy, cz]);
    A.add(new THREE.CircleGeometry(R * 0.89, 24).rotateX(-PI / 2), v => [mix('#6a20c0', '#a0ffd0', 0.5 + 0.5 * n3(v.x * 9 + 3, 0, v.z * 9)), 2.2], 0, [cx, cy + 0.63, cz]);
    for (let k = 0; k < 14; k++) { const a = A.R() * TAU, d = R * 0.75 * sqrt(A.R()), s = 0.02 + 0.035 * A.R(); A.add(new THREE.SphereGeometry(s, 8, 6, 0, TAU, 0, PI / 2), mix('#c8a0ff', '#c0ffe8', A.R()), 2.4, [cx + cos(a) * d, cy + 0.63, cz + sin(a) * d]); }
    for (const sx of [-1, 1]) A.add(new THREE.TorusGeometry(0.07, 0.014, 5, 12, PI), '#2a2a34', 0, [cx + sx * R * 0.95, cy + 0.66, cz], [0, PI / 2, 0]);
    for (let k = 0; k < 4; k++) { const p = [cx + (A.R() - 0.5) * 0.2, cy + 0.05, cz + (A.R() - 0.5) * 0.2]; A.flames.push(KIT.flameGeo(p[0], p[1], p[2], 2.4 + 1.5 * A.R())); }
    for (let k = 0; k < 3; k++) A.smokes.push(KIT.smokeGeo(cx + (k - 1) * 0.1, cy + 0.7, cz, A.R, 1.6 + 0.6 * k, 0.11));
    // a ladle, and violet glimmers rising out of the brew
    A.add(KIT.wire([V3(cx + 0.1, cy + 0.6, cz), V3(cx + 0.22, cy + 0.95, cz + 0.05), V3(cx + 0.3, cy + 1.1, cz + 0.08)], 0.012, '#3a2a1a', 0, 6, 4), null);
    for (let k = 0; k < 12; k++) A.add(new THREE.OctahedronGeometry(0.012 + 0.012 * A.R(), 0), pick(A, ['#d8b0ff', '#b0ffe0', '#ffffff']), 2.2, [cx + (A.R() - 0.5) * 0.5, cy + 0.8 + 1.4 * A.R(), cz + (A.R() - 0.5) * 0.5]);
    solidAt([cx, y0, cz], 0.8, 0.8, 0.8); }
  // the mantel: jars, a skull, candles, a silver crescent, foxglove in a jug, bunches of herbs hanging from it
  { const F = wallF(Hd, M.hearth.front - 0.13, M.hearth.mantel);
    candleCluster(A, ...F.p(-0.62, 0, 0.02), 4, [BONE, WAX.lilac], { spread: 0.07, hmin: 0.08, hmax: 0.3, r: 0.025 });
    for (let k = 0; k < 6; k++) bottle(A, ...F.p(-0.35 + k * 0.13, 0, 0.03 * (k % 2)), 0.14 + 0.1 * A.R(), pick(A, ['#9a60ff', '#60e0c0', '#ff80c0', '#80a0ff']), 0.9);
    KIT.placeSkull(A, ...F.p(0.55, 0, 0.0), 0.11, F.yaw);
    A.add(cres(0.14, 0.02, 0.006), silver, 0.8, F.p(0.25, 0.42, -0.1), F.r(0, PI / 2));
    for (let k = 0; k < 4; k++) herbBundle(A, ...F.p(-0.6 + k * 0.4, -0.25, 0.16), 0.3, pick(A, ['#4a6a3a', '#6a5a3a', '#5a4a6a'])); }
  // the worktable under the windows: a mortar, bottles, an open book, foxglove sprigs, crystals, candles
  { const F = wallF(292, 1.42, y0); table(A, F, 1.5, 0.7, 0.9); const ty = 0.9;
    const P = (a, c) => F.p(a, ty, c);
    A.add(lathe([[0.001, 0], [0.1, 0], [0.12, 0.08], [0.11, 0.13], [0.08, 0.13], [0.06, 0.05], [0.001, 0.05]], 12), '#8a8a90', 0, P(-0.5, 0.1));
    A.add(new THREE.CylinderGeometry(0.02, 0.03, 0.22, 6), '#9a9aa0', 0, ...[P(-0.47, 0.12)], [0.4, 0, 0.3]);
    book(A, F, 0.05, ty, 0.05, 0.42, 0.04, 0.3, '#3a1a3a', true);
    for (let k = 0; k < 5; k++) bottle(A, ...P(0.35 + 0.08 * k, -0.2 + 0.04 * (k % 2)), 0.16 + 0.08 * A.R(), pick(A, ['#a070ff', '#70e8c8', '#ff8ad8']), 1.1);
    crystals(A, ...P(0.55, 0.15), 0.9);
    candleCluster(A, ...P(-0.2, -0.22), 5, [BONE, WAX.lilac], { spread: 0.1, hmin: 0.08, hmax: 0.32, r: 0.027 });
    for (let k = 0; k < 3; k++) { const p = P(-0.25 + k * 0.08, 0.22); A.add(KIT.wire([V3(p[0], p[1] + 0.01, p[2]), V3(p[0] + 0.25, p[1] + 0.012, p[2] - 0.03)], 0.005, '#3a5a34', 0, 2, 3), null); foxglove(A, p[0] + 0.25, p[1], p[2], 0.08, 0.5, 0.8); }
    chair(A, LF(...wallF(292, 0.75, y0).p(0, 0, 0), 292 * DEG)); }
  // shelves of glowing bottles and jars on the back wall
  { const F = wallF(180, 2.17, y0), w = 1.3, h = 2.2;
    for (const sx of [-1, 1]) boxIn(A, F, 0.05, h, 0.3, sx * (w / 2 - 0.025), h / 2, 0, OAK);
    for (let k = 0; k < 5; k++) { const sy = 0.3 + k * 0.45; boxIn(A, F, w, 0.03, 0.3, 0, sy, 0, OAK);
      for (let i = 0; i < 7; i++) { if (A.R() < 0.15) continue; const p = F.p(-0.52 + i * 0.17, sy + 0.015, (A.R() - 0.5) * 0.12); bottle(A, ...p, 0.12 + 0.16 * A.R(), pick(A, ['#a070ff', '#70e8c8', '#ff8ad8', '#8ab0ff', '#c0ff80']), 1.0 + 0.4 * A.R(), 0.9 + 0.6 * A.R()); } }
    solidAt(F.p(0, 0, 0), w, h, 0.3, F.yaw); }
  // stores under the stair: barrels, a crate, sacks
  for (const [deg, r, s] of [[128, 1.95, 1], [146, 1.98, 0.85], [162, 1.9, 0.9]]) { const [x, , z] = pol(r, deg);
    A.add(lathe([[0.001, 0], [0.24 * s, 0], [0.28 * s, 0.35 * s], [0.24 * s, 0.7 * s], [0.001, 0.7 * s]], 12), v => mix('#3a2818', '#6a4a30', 0.5 + 0.4 * sin(atan2(v.x, v.z) * 12)), 0, [x, y0, z]);
    for (const hy of [0.1, 0.6]) A.add(new THREE.TorusGeometry(0.255 * s + 0.02 * sin(hy * 3), 0.01, 4, 20), '#2a2a30', 0, [x, y0 + hy * s, z], [PI / 2, 0, 0]);
    solidAt([x, y0, z], 0.56 * s, 0.7 * s, 0.56 * s); }
  { const F = wallF(112, 2.0, y0); boxIn(A, F, 0.5, 0.42, 0.45, 0, 0.21, 0, OAK); for (let k = 0; k < 3; k++) A.add(ell(0.17, 0.2, 0.14, 8, 6), '#8a7a5a', 0, F.p(-0.2 + k * 0.2, 0.62, 0), F.r()); }
  // herbs and foxglove hung from the joists to dry, a hanging lantern
  for (let j = 0; j < 9; j++) { const ph = 9 + 18 * (11 + j), r = 0.8 + 0.5 * (j % 3); const [x, , z] = pol(r, ph); herbBundle(A, x, M.FL[1] - 0.3, z, 0.35, pick(A, ['#4a6a3a', '#6a7a3a', '#5a3a6a'])); }
  for (const [deg, r] of [[260, 1.4], [330, 1.1]]) { const [x, , z] = pol(r, deg); const p = V3(x, M.FL[1] - 0.6, z); A.add(KIT.wire([V3(x, M.FL[1] - 0.3, z), p], 0.004, SILV, 0, 2, 3), null); foxglove(A, x, p.y - 0.35, z, 0.0001, 0.001, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; foxglove(A, x + cos(a) * 0.05, p.y, z + sin(a) * 0.05, 0.22, 0.6, 0.9); } }
  { const [x, , z] = pol(0.85, 200); A.add(KIT.wire([V3(x, M.FL[1] - 0.3, z), V3(x, M.FL[1] - 0.9, z)], 0.005, '#2a2a34', 0, 2, 3), null); A.add(lathe([[0.001, 0.12], [0.08, 0.1], [0.09, -0.1], [0.06, -0.14], [0.001, -0.14]], 8), '#2a3040', 0, [x, M.FL[1] - 1.0, z]); A.add(new THREE.SphereGeometry(0.06, 8, 6), '#c8a8ff', 1.8, [x, M.FL[1] - 1.02, z]); }
  // foxglove pots on the inside sills
  for (const k of [7, 8, 9]) { const [x, , z] = pol(AI + 0.12, k * 36); foxPot(A, x, y0 + M.win.b + 0.04, z, 0.1, 3, 0.45); }
  // glowing motes over the sigil
  for (let k = 0; k < 30; k++) { const a = A.R() * TAU, r = 0.5 + 0.9 * A.R(); A.add(new THREE.OctahedronGeometry(0.008 + 0.008 * A.R(), 0), pick(A, ['#d8c0ff', '#c0e0ff']), 2.2, [sin(a) * r, y0 + 0.2 + 2.6 * A.R(), cos(a) * r]); }

  // ================================================================ the library (first floor)
  A.sec('library');
  const y1 = M.FL[1];
  bookcase(A, 72, 2.12, y1, 1.4, 2.6, 6);
  bookcase(A, 288, 2.12, y1, 1.4, 2.4, 5);
  bookcase(A, 252, 2.12, y1, 1.4, 1.5, 3);
  // a star map above the tall bookcase: dark blue vellum with silver stars and lines
  { const F = wallF(72, AI - 0.02, y1 + 2.75), w = 1.3, h = 0.85;
    A.addThin(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), v => [mix('#0c1430', '#1c2a5a', 0.5 + 0.4 * n3(v.x * 4, v.y * 4, 1)), 0.25], 0, F.p(0, 0, 0), F.r());
    const st = []; for (let k = 0; k < 40; k++) { const p = [(A.R() - 0.5) * w * 0.9, h * (0.08 + 0.84 * A.R())]; st.push(p); A.add(new THREE.OctahedronGeometry(0.006 + 0.01 * A.R() ** 2, 0), '#f0f4ff', 1.6, F.p(p[0], p[1], 0.01)); }
    for (let k = 0; k < 9; k++) { const a = st[k * 3], b = st[k * 3 + 1], L = hypot(b[0] - a[0], b[1] - a[1]), an = atan2(b[1] - a[1], b[0] - a[0]); boxIn(A, F, L, 0.003, 0.002, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.006, '#b8c8ff', 0.9, 0, an); }
    A.add(new THREE.TorusGeometry(0.2, 0.004, 4, 32), '#d8e0ff', 0.9, F.p(0.35, 0.45, 0.008), F.r()); }
  // the reading desk under the window at 324 degrees, a chair, an open book, a crystal ball, quill and ink, candles
  { const F = wallF(326, 1.62, y1); table(A, F, 1.2, 0.62, 0.78); const ty = 0.78, P = (a, c) => F.p(a, ty, c);
    book(A, F, -0.05, ty, 0.04, 0.46, 0.04, 0.32, '#2a1a4a', true);
    A.add(lathe([[0.001, 0], [0.06, 0], [0.07, 0.02], [0.03, 0.05], [0.05, 0.08], [0.001, 0.08]], 10), silver, -0.3, P(0.4, -0.05)); A.galaxy(new THREE.SphereGeometry(0.1, 20, 14).translate(...P(0.4, -0.05)).translate(0, 0.17, 0), [P(0.4, -0.05)[0], ty + y1 + 0.17, P(0.4, -0.05)[2]], 0.1);
    A.add(new THREE.CylinderGeometry(0.03, 0.035, 0.06, 8), '#101018', 0, P(-0.42, -0.15)); A.add(KIT.wire([V3(...P(-0.42, -0.15)).add(V3(0, 0.05, 0)), V3(...P(-0.36, -0.1)).add(V3(0, 0.28, 0))], 0.004, '#f0e8f8', 0.2, 2, 3), null);
    candleCluster(A, ...P(-0.45, 0.12), 3, [BONE], { spread: 0.06, hmin: 0.1, hmax: 0.28, r: 0.026 });
    for (let k = 0; k < 3; k++) book(A, F, 0.32 + 0.02 * k, ty + 0.05 * k, 0.18, 0.28, 0.05, 0.2, pick(A, BOOKS));
    chair(A, LF(...wallF(326, 1.0, y1).p(0, 0, 0), 326 * DEG)); }
  // books and candles floating round the column, slowly circling
  KIT.movingPart(A, [0, y1 + 2.5, 0], { axis: 'y', speed: 0.12 }, () => {
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, r = 0.85 + 0.12 * sin(k * 2.3), y = y1 + 2.3 + 0.35 * sin(k * 1.9), F = LF(sin(a) * r, y, cos(a) * r, a + PI / 2 + 0.3 * sin(k));
      if (k % 3 === 0) book(A, F, 0, 0, 0, 0.34, 0.035, 0.24, pick(A, BOOKS), true); else { boxIn(A, F, 0.06, 0.24, 0.17, 0, 0, 0, pick(A, BOOKS), 0, 0.3 * sin(k), 0.4 * cos(k)); boxIn(A, F, 0.05, 0.22, 0.008, 0, 0, 0.087, '#e8dcc0', 0.15, 0.3 * sin(k), 0.4 * cos(k)); }
      A.add(new THREE.OctahedronGeometry(0.012, 0), '#e0d0ff', 2.0, [sin(a) * r, y - 0.12, cos(a) * r]); }
  });
  for (let k = 0; k < 8; k++) { const a = (k / 8 + 0.06) * TAU, r = 1.15; KIT.candle(A, sin(a) * r, y1 + 3.0 + 0.1 * sin(k * 1.7), cos(a) * r, 0.16 + 0.06 * (k % 3), 0.024, BONE, { drips: 3 }); }
  // the orrery on its stand, the owl on its perch by the balcony door, a round rug, foxglove at the balcony door
  orrery(A, ...pol(1.38, 45, y1), 1.1); solidAt(pol(1.38, 45, y1), 0.4, 1.1, 0.4);
  { const [x, , z] = pol(1.75, 335); A.add(lathe([[0.001, 0], [0.16, 0], [0.17, 0.03], [0.04, 0.05], [0.03, 1.3], [0.001, 1.3]], 8), OAK, 0, [x, y1, z]);
    A.add(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6).rotateZ(PI / 2).rotateY(335 * DEG), OAK, 0, [x, y1 + 1.3, z]); owl(A, x, y1 + 1.32, z, 335 * DEG + PI + 0.4, 1.2); solidAt([x, y1, z], 0.35, 1.5, 0.35); }
  { const g = new THREE.RingGeometry(0.4, 1.15, 40, 2).rotateX(-PI / 2); A.add(g, v => { const r = hypot(v.x, v.z); return [mix('#3a1a4a', '#6a3a7a', 0.5 + 0.5 * sin(r * 40)) , abs(r - 0.95) < 0.02 ? 0.6 : 0.03]; }, 0, [0, y1 + 0.006, 0]); }
  for (const sx of [-1, 1]) foxPot(A, sx * 0.85, y1, AI - 0.25, 0.16, 4, 0.7);
  for (const k of [1, 3, 4, 9]) { const [x, , z] = pol(AI + 0.1, k * 36); candleCluster(A, x, y1 + M.win.b + 0.04, z, 2, [BONE], { spread: 0.05, hmin: 0.08, hmax: 0.16, r: 0.022 }); }
  doorLeaf(A, M.bdoor, AI + 0.06, y1, 1, 80 * DEG, 0.06);
  // the balcony: foxglove planters at its corners, a crescent lantern, a little bench
  { const bz0 = M.balcony.A, bz1 = M.balcony.A + M.balcony.d - 0.14;
    for (const sx of [-1, 1]) { foxPot(A, sx * 0.92, y1, bz1 - 0.18, 0.15, 4, 0.75); }
    crescentLantern(A, 0.95, y1, bz0 + 0.3, 1.1, 0.5); KIT.candle(A, -0.4, y1 + 1.0, bz1 + 0.07, 0.12, 0.025, BONE, { drips: 2 }); }

  // ================================================================ the bedchamber (second floor)
  A.sec('bedchamber');
  const y2 = M.FL[2];
  // a canopied bed, head to the back wall: oak frame, crescent finials, a starry quilt, pillows, a sleeping white hare
  { const F = wallF(180, 1.38, y2), L = 1.92, W = 1.45;
    boxIn(A, F, W, 0.3, L, 0, 0.3, 0, OAK); boxIn(A, F, W - 0.06, 0.2, L - 0.06, 0, 0.53, 0, '#e8e4f0', 0.04);
    A.add(new THREE.BoxGeometry(W + 0.04, 0.12, L - 0.4).translate(0, 0, 0.2), v => [mix('#16204a', '#2a3a7a', 0.5 + 0.4 * n3(v.x * 6, v.y * 6, v.z * 6)), 0.02], 0, F.p(0, 0.66, 0), F.r());
    for (let k = 0; k < 40; k++) A.add(new THREE.OctahedronGeometry(0.009, 0), '#e8eeff', 1.4, F.p((A.R() - 0.5) * W, 0.725, -0.6 + 1.6 * A.R()));
    for (const sx of [-1, 1]) A.add(ell(0.28, 0.08, 0.17, 10, 6), '#f0eef8', 0.05, F.p(sx * 0.34, 0.7, -L / 2 + 0.25), F.r());
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = F.p(sx * (W / 2 - 0.04), 0, sz * (L / 2 - 0.04)); A.add(lathe([[0.045, 0], [0.04, 0.4], [0.03, 0.5], [0.032, 2.05], [0.045, 2.1], [0.001, 2.12]], 8), OAK, 0, p); A.add(cres(0.07, 0.012, 0.004), silver, 0.7, [p[0], p[1] + 2.22, p[2]], F.r(0, PI / 2)); }
    boxIn(A, F, W, 0.9, 0.06, 0, 0.75, -L / 2 + 0.02, OAK); A.add(cres(0.2, 0.03, 0.008), silver, 0.9, F.p(0, 1.0, -L / 2 + 0.06), F.r(0, PI / 2));
    for (const sz of [-1, 1]) boxIn(A, F, W, 0.06, 0.05, 0, 2.08, sz * (L / 2 - 0.04), OAK);
    for (const sx of [-1, 1]) boxIn(A, F, 0.05, 0.06, L, sx * (W / 2 - 0.04), 2.08, 0, OAK);
    // the canopy: a gauze roof and gauze curtains drawn back to the posts
    A.addThin(new THREE.PlaneGeometry(W, L).rotateX(-PI / 2), '#b8b0e0', 0.12, F.p(0, 2.1, 0), F.r());
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const g = new THREE.CylinderGeometry(0.04, 0.12, 1.9, 8, 1, true).translate(0, -0.95, 0); A.addThin(g, '#c0b8e8', 0.1, F.p(sx * (W / 2 - 0.1), 2.08, sz * (L / 2 - 0.1)), F.r()); }
    hare(A, ...F.p(0.2, 0.72, 0.45), F.yaw + 0.9, 1.1);
    solidAt(F.p(0, 0, 0), W, 1.0, L, F.yaw); }
  // a nightstand with a moon lamp and candles
  { const F = wallF(150, 2.0, y2); boxIn(A, F, 0.45, 0.6, 0.4, 0, 0.3, 0, OAK); candleCluster(A, ...F.p(-0.1, 0.6, 0.05), 3, [BONE, WAX.lilac], { spread: 0.06, hmin: 0.08, hmax: 0.22, r: 0.024 });
    A.add(new THREE.SphereGeometry(0.09, 14, 10), '#e8eeff', 1.6, F.p(0.12, 0.72, 0)); A.add(lathe([[0.001, 0], [0.06, 0], [0.04, 0.03], [0.02, 0.05], [0.001, 0.05]], 8), silver, 0, F.p(0.12, 0.6, 0)); }
  // a wardrobe under the stair, a chest at the bed's foot
  { const F = wallF(72, 2.05, y2); boxIn(A, F, 1.1, 2.0, 0.55, 0, 1.0, 0, OAK); for (const sx of [-1, 1]) { boxIn(A, F, 0.5, 1.8, 0.02, sx * 0.27, 1.0, 0.28, mix('#4a3020', '#5a4030', 0.5)); A.add(cres(0.08, 0.012, 0.004), silver, 0.6, F.p(sx * 0.27, 1.45, 0.3), F.r(0, PI / 2)); }
    solidAt(F.p(0, 0, 0), 1.1, 2.0, 0.55, F.yaw); }
  { const [x, , z] = pol(0.62, 180); const F = LF(x, y2, z, PI); boxIn(A, F, 0.9, 0.45, 0.42, 0, 0.225, 0, OAK); boxIn(A, F, 0.92, 0.05, 0.44, 0, 0.47, 0, '#3a2818'); A.add(KIT.star5(0.06, 0.01, 10, 0.45), silver, 0.7, F.p(0, 0.25, 0.22), F.r()); }
  // a standing oval mirror in the corner, its glass faintly silver
  { const F = wallF(90, 1.95, y2); const g = new THREE.CircleGeometry(0.42, 28).scale(0.75, 1.3, 1); A.add(g, v => [mix('#8ea0c8', '#e8f0ff', 0.5 + 0.4 * n3(v.x * 3, v.y * 3, 2)), 0.55], 0, F.p(0, 1.05, 0.02), F.r(-0.08));
    A.add(new THREE.TorusGeometry(0.42, 0.025, 6, 36).scale(0.75, 1.3, 1), silver, -0.3, F.p(0, 1.05, 0.02), F.r(-0.08));
    for (const sx of [-1, 1]) A.add(new THREE.CylinderGeometry(0.02, 0.025, 1.6, 6), OAK, 0, F.p(sx * 0.36, 0.8, -0.04)); A.add(cres(0.1, 0.015, 0.005), silver, 0.9, F.p(0, 1.68, 0.02), F.r(0, PI / 2)); }
  // the scrying basin: a stone pedestal and a silver bowl of moon water inside a glowing rune circle on the floor
  { const [x, , z] = pol(1.12, 118), c = [x, y2, z];
    A.add(lathe([[0.001, 0], [0.22, 0], [0.22, 0.06], [0.1, 0.12], [0.08, 0.7], [0.14, 0.78], [0.001, 0.78]], 10), v => mix('#4a6a64', '#a8c8bc', 0.4 + 0.3 * n3(v.x * 8, v.y * 8, v.z * 8)), 0, c);
    A.add(lathe([[0.001, 0.76], [0.14, 0.77], [0.3, 0.84], [0.36, 0.92], [0.34, 0.93], [0.28, 0.87], [0.001, 0.86]], 24), silver, -0.4, c);
    A.add(new THREE.CircleGeometry(0.3, 28).rotateX(-PI / 2), v => [mix('#5a78c8', '#f0f6ff', sst(0.2, 0.0, hypot(v.x - 0.05, v.z + 0.04))), 1.3], 0, [x, y2 + 0.905, z]);
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; A.add(new THREE.BoxGeometry(0.06, 0.004, 0.012), RUNE, 1.6, [x + cos(a) * 0.55, y2 + 0.004, z + sin(a) * 0.55], [0, -a + (k % 3) * 0.6, 0]); }
    A.add(new THREE.RingGeometry(0.62, 0.64, 48).rotateX(-PI / 2), '#c8d4ff', 1.4, [x, y2 + 0.004, z]); A.add(new THREE.RingGeometry(0.46, 0.475, 48).rotateX(-PI / 2), '#c8d4ff', 1.2, [x, y2 + 0.004, z]);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.3; A.add(KIT.star5(0.035, 0.003, 5, 0.45).rotateX(-PI / 2), '#e0e8ff', 1.5, [x + cos(a) * 0.72, y2 + 0.005, z + sin(a) * 0.72]); }
    solidAt(c, 0.75, 0.95, 0.75); }
  // a moon mobile turning over the bed, moths glowing at the round windows, a rug
  { const [x, , z] = pol(1.3, 180); const c = [x, y2 + 3.05, z]; A.add(KIT.wire([V3(x, y2 + 3.7, z), V3(x, y2 + 3.1, z)], 0.003, SILV, 0, 2, 3), null);
    KIT.movingPart(A, c, { axis: 'y', speed: 0.2 }, () => { A.add(new THREE.TorusGeometry(0.3, 0.006, 4, 30), silver, -0.4, c, [PI / 2, 0, 0]);
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, p = [x + cos(a) * 0.3, y2 + 2.75 - 0.08 * (k % 2), z + sin(a) * 0.3]; A.add(KIT.wire([V3(p[0], c[1], p[2]), V3(...p)], 0.002, SILV, 0, 2, 3), null); A.add(cres(0.05, 0.01, 0.003), '#e8f0ff', 1.3, p, [0, a, PI / 2]); } }); }
  for (const k of [9, 0, 1]) { const [x, , z] = pol(AI - 0.3, k * 36); for (let i = 0; i < 3; i++) { const p = [x + (A.R() - 0.5) * 0.5, y2 + 2.7 + 0.6 * A.R(), z + (A.R() - 0.5) * 0.5];
    for (const sx of [-1, 1]) A.addThin(new THREE.CircleGeometry(0.035, 6, 0, PI).rotateZ(sx * 0.4), '#e8e0ff', 1.3, p, [0.4, A.R() * TAU, 0]); A.add(new THREE.SphereGeometry(0.01, 6, 4), '#ffffff', 2.0, p); } }
  { const g = new THREE.CircleGeometry(0.8, 32).rotateX(-PI / 2).scale(1, 1, 0.65); A.add(g, v => [mix('#22305a', '#4a5a8a', 0.5 + 0.5 * sin(hypot(v.x, v.z * 1.5) * 30)), 0.04], 0, [...pol(0.95, 300, y2 + 0.006)]); }
  for (const k of [3, 4, 6, 7, 8]) { const [x, , z] = pol(AI + 0.1, k * 36); if (k % 2) foxPot(A, x, y2 + M.win.b + 0.04, z, 0.09, 2, 0.4); else candleCluster(A, x, y2 + M.win.b + 0.04, z, 2, [BONE], { spread: 0.05, hmin: 0.07, hmax: 0.15, r: 0.02 }); }

  // ================================================================ the stair: silver crescent sconces with candles, and drifting motes up the well
  A.sec('stair');
  for (const [k, f] of [[0, 0.3], [0, 0.7], [1, 0.3], [1, 0.7], [2, 0.33], [2, 0.78]]) {
    const th = (M.S0 / DEG + k * M.ADV / DEG + f * 140), y = M.FL[0] + 4 * k + M.RISE * f * 17 + 1.55, [x, , z] = pol(AI - 0.06, th), F = LF(x, y, z, th * DEG + PI);
    A.add(cres(0.12, 0.02, 0.006), silver, 0.5, F.p(0, 0.02, 0.05), F.r(0, PI / 2));
    boxIn(A, F, 0.03, 0.03, 0.16, 0, -0.04, 0.08, '#2a3040');
    A.add(lathe([[0.001, 0], [0.06, 0], [0.065, 0.015], [0.001, 0.012]], 10), silver, -0.2, F.p(0, -0.025, 0.15));
    KIT.candle(A, ...F.p(0, -0.015, 0.15), 0.12 + 0.05 * f, 0.022, BONE, { drips: 3 });
  }
  for (let k = 0; k < 40; k++) { const th = A.R() * TAU, r = 1.4 + 0.8 * A.R(), y = M.FL[0] + 0.6 + 12 * A.R();
    A.add(new THREE.OctahedronGeometry(0.01 + 0.012 * A.R(), 0), pick(A, ['#d8c0ff', '#c0e0ff', '#fff0c8']), 2.2, [sin(th) * r, y, cos(th) * r]); }

  // ================================================================ wisps: little lights drifting round the tower and through the rooms
  A.sec('wisps');
  KIT.movingPart(A, [0, 6, 0], { axis: 'y', speed: -0.05 }, () => {
    for (let k = 0; k < 26; k++) { const th = A.R() * TAU, r = 3.4 + 2.2 * A.R(), y = 1.2 + 13 * A.R() ** 1.3, s = 0.03 + 0.03 * A.R(), col = pick(A, ['#cfe6ff', '#d8c0ff', '#c8ffe8']), p = [sin(th) * r, y, cos(th) * r];
      A.add(new THREE.IcosahedronGeometry(s, 1), col, 2.4, p);
      A.add(new THREE.SphereGeometry(s * 2.4, 8, 6), col, 0.5, p); } });
  for (const y0 of M.FL.slice(0, 3)) for (let k = 0; k < 10; k++) { const th = A.R() * TAU, r = 0.5 + 1.5 * A.R(), p = [sin(th) * r, y0 + 1.0 + 2.2 * A.R(), cos(th) * r];
    A.add(new THREE.IcosahedronGeometry(0.018, 1), pick(A, ['#ffe8b0', '#d8c0ff', '#c8ffe8']), 2.4, p); }
  // a ring of glowing bottles hanging from the library's joists on silver threads
  for (let k = 0; k < 9; k++) { const th = (k / 9) * 360 + 200, [x, , z] = pol(1.65 + 0.15 * (k % 2), th); if (((th % 360) + 360) % 360 > 85 && ((th % 360) + 360) % 360 < 185) continue;
    const yb = M.FL[2] - 0.3 - 0.4 - 0.35 * (k % 3); A.add(KIT.wire([V3(x, M.FL[2] - 0.3, z), V3(x, yb + 0.2, z)], 0.003, SILV, 0.2, 2, 3), null); bottle(A, x, yb, z, 0.2, pick(A, ['#a070ff', '#70e8c8', '#8ab0ff', '#ff8ad8']), 1.4, 1.2); }

  // ================================================================ the moon terrace (roof)
  A.sec('terrace');
  const y3 = M.FL[3];
  { const c = [0, y3, 0]; A.add(lathe([[0.001, 0], [0.3, 0], [0.3, 0.08], [0.18, 0.16], [0.12, 0.9], [0.2, 1.0], [0.001, 1.0]], 10), v => mix('#4a6a64', '#b8d8cc', 0.45 + 0.3 * n3(v.x * 8, v.y * 8, v.z * 8)), 0, c);
    armillary(A, 0, y3 + 1.55, 0, 0.5); solidAt(c, 0.6, 1.0, 0.6); }
  // a brass telescope on a tripod, aimed up at the held moon
  { const [x, , z] = pol(1.25, 215), hy = y3 + 1.15;
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; A.add(KIT.wire([V3(x, hy, z), V3(x + cos(a) * 0.45, y3, z + sin(a) * 0.45)], 0.02, OAK(V3(0, 0, 0)), 0, 2, 5), null); }
    const dir = V3(-x, 18.4 - hy, -z).normalize(), g = new THREE.CylinderGeometry(0.06, 0.08, 1.1, 12).translate(0, 0.25, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir));
    A.add(g, brass, -0.2, [x, hy, z]); A.add(new THREE.CircleGeometry(0.075, 12).translate(0, 0, 0.001).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), dir)), '#d8e6ff', 1.2, [x + dir.x * 0.8, hy + dir.y * 0.8, z + dir.z * 0.8]);
    solidAt([x, y3, z], 0.8, 1.3, 0.8); }
  // rune stones circling over the terrace, lanterns at the parapet, foxglove planters, candles, crystals
  KIT.movingPart(A, [0, y3 + 2.2, 0], { axis: 'y', speed: -0.1 }, () => { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, r = 1.85; runeStone(A, sin(a) * r, y3 + 2.2 + 0.25 * sin(k * 2.2), cos(a) * r, 0.3, 300 + k, a); } });
  for (const deg of [126, 234, 306]) { const [x, , z] = pol(AI - 0.18, deg); crescentLantern(A, x, y3, z, 1.5, deg * DEG); }
  for (const deg of [160, 200, 250, 330, 0]) { const [x, , z] = pol(AI - 0.25, deg); foxPot(A, x, y3, z, 0.17, 4, 0.8); }
  candleCluster(A, ...pol(1.7, 280, y3 + 1.0), 4, [BONE, WAX.lilac], { spread: 0.08, hmin: 0.08, hmax: 0.28, r: 0.026 });
  { const [x, , z] = pol(1.75, 280); boxIn(A, LF(x, y3, z, 280 * DEG), 0.5, 1.0, 0.4, 0, 0.5, 0, v => mix('#4a6a64', '#9ab8ac', 0.5 + 0.3 * n3(v.x * 6, v.y * 6, v.z * 6))); solidAt([x, y3, z], 0.55, 1.0, 0.55); }
  crystals(A, ...pol(1.15, 120, y3), 1.4);

  // ================================================================ the held moon, its hoops and runestones
  A.sec('moon');
  const Mn = M.moon, mc = [0, Mn.y, 0];
  { const g = new THREE.SphereGeometry(Mn.r, 48, 32);
    A.add(g, v => { const n = 0.6 * n3(v.x * 1.4 + 3, v.y * 1.4, v.z * 1.4) + 0.4 * n3(v.x * 4, v.y * 4 + 2, v.z * 4), cr = sst(0.55, 0.7, n3(v.x * 2.6 + 7, v.y * 2.6, v.z * 2.6));
      return [mix(mix('#f2f5ff', '#aab8d4', sst(0.3, 0.7, n)), '#8a98bc', 0.55 * cr), 0.85 + 0.3 * (1 - n) - 0.25 * cr]; }, 0, mc); }
  KIT.movingPart(A, mc, { axis: 'y', speed: 0.12 }, () => {
    A.add(new THREE.TorusGeometry(Mn.r + 0.32, 0.035, 6, 96), silver, -0.45, mc, [PI / 2 - 0.35, 0, 0.1]);
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, p = V3(cos(a) * (Mn.r + 0.32), 0, sin(a) * (Mn.r + 0.32)).applyEuler(new THREE.Euler(-0.35, 0, 0.1)); A.add(new THREE.OctahedronGeometry(0.05, 0), '#e8f0ff', 1.6, [mc[0] + p.x, mc[1] + p.y, mc[2] + p.z]); }
  });
  KIT.movingPart(A, mc, { axis: 'y', speed: -0.08 }, () => {
    A.add(new THREE.TorusGeometry(Mn.r + 0.55, 0.028, 6, 96), silver, -0.4, mc, [PI / 2 + 0.42, 0, -0.2]);
    A.add(new THREE.TorusGeometry(Mn.r + 0.55, 0.012, 4, 96), '#cfe0ff', 0.9, mc, [PI / 2 + 0.42, 0, -0.2]);
  });
  KIT.movingPart(A, mc, { axis: 'y', speed: 0.18 }, () => {
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, r = Mn.r + 0.8, y = Mn.y + 0.35 * sin(a * 2 + 0.5); runeStone(A, cos(a) * r, y, sin(a) * r, 0.3 + 0.06 * sin(k * 2.3), 70 + k, PI / 2 - a); }
  });

  // ================================================================ silver chains from the floating stones
  A.sec('chains');
  M.anchorsA.forEach((p, i) => { if (i % 3 === 1) return; chain(A, p, 0.6 + 0.7 * ((i * 7) % 5) / 4, 0.02, 0.085, i % 4 === 0 ? 'moon' : null); });
  M.anchorsB.forEach((p, i) => chain(A, p, 0.9 + 1.2 * ((i * 5) % 4) / 3, 0.02, 0.09, i % 3 === 0 ? 'orb' : null));
  M.anchorsC.forEach((p, i) => { if (i % 2) return; const th = atan2(p[0], p[2]); let best = null, bd = 1e9;
    for (const q of M.blocksB) { const d = abs(((atan2(q[0], q[2]) - th + 3 * PI) % TAU) - PI); if (d < bd) { bd = d; best = q; } }
    chain(A, p, [best[0] * 0.98, best[1] + 0.95, best[2] * 0.98], 0.35, 0.1); });

  // ================================================================ the crown: a gold ten-pointed star in the crescent's cradle
  A.sec('crown');
  { const Cr = M.crown, y = Cr.y + 0.18;
    A.add(KIT.star5(0.3, 0.06, 10, 0.5), '#ffd890', 1.7, [0, y, 0]);
    A.add(new THREE.TorusGeometry(0.36, 0.02, 6, 40), '#e8b456', 0.9, [0, y, 0]);
    for (const sx of [-1, 1]) { const hx = sx * 0.66, hy = Cr.y + 0.44; A.add(KIT.wire([V3(hx, hy, 0), V3(hx * 1.02, hy - 0.35, 0.02)], 0.005, SILV, -0.3, 3, 3), null);
      A.add(new THREE.IcosahedronGeometry(0.05, 1), '#dce8ff', 1.6, [hx * 1.02, hy - 0.4, 0.02]); } }
  for (let k = 0; k < 16; k++) { const th = A.R() * TAU, r = 3.1 + 1.0 * A.R(), y = 15.0 + 7 * A.R(), s = 0.06 + 0.12 * A.R(); if (abs(y - Mn.y) < 2.2 && r < 3.4) continue;
    A.add(KIT.rock(s, s * 0.7, s * 0.9, k + 90, 2.4, 0.15, 7, 5), v => mix('#3c5a54', '#9ac4b4', 0.5 + 0.3 * sst(-0.1, 0.1, v.y)), 0, [sin(th) * r, y, cos(th) * r], [A.R() * 3, A.R() * 3, 0]); }
}
