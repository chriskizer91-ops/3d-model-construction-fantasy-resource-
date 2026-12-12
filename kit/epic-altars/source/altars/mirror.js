// A02 · The Moonmere Mirror (Mirrormere), v2 after Chris's painting. Dreamy: a violet night, the dark water full of
// stars, cool grey-green marble and silver, deep red cloth, warm candlelight.
// The stone (bake/mirror.js): a round terrace, three round steps, a wide round basin whose wall carries silver vines,
// the gold ten-pointed star on a front plaque and the moon's phases round its top, and nine square pillars in a half
// ring behind. Here: the dark starry water with green lily pads, white water lilies and floating candles; on the rim a
// silver ewer, a silver sickle, strands of pearls over the edge and a deep red cloth with a gold pattern draped over
// the rim and down the steps; silver upturned crescent moons on the pillars, Kore's red and gold threads with little
// brass bells swung between them, red cloths hanging down the two outer pillars to the ground; clusters of white and
// lilac drip candles at the pillar feet and on the steps, petals on the steps, purple flowers all round.
import { KIT, P, V3, THREE, tube, lathe, ell, TAU, DEG, WAX, mix, n3, sst, metalFn, candleCluster, floatCandle, flowerRing, petals, R2, pick } from '../dress/common.js';
const { sin, cos, PI, hypot, atan2, sqrt, abs, max, min, floor } = Math;

const SILV = '#e2e8f2', SILV_LO = '#5a6478', PEARL = '#f4f1f6', PAD = ['#1f4a2c', '#5a8c4a'];
const silver = metalFn(SILV, SILV_LO, 70);
const RED = ['#2a040c', '#5a0a1a', '#7e1426'], GOLDT = '#c8963c';
const LILAC_WAX = [WAX.bone, WAX.bone, WAX.lilac];

export const LOOK = {
  name: 'The Moonmere Mirror', land: 'Mirrormere', mood: 'Dreamy', seed: 23,
  pals: [
    { dark: '#18261f', light: '#86a290', metal: '#e6edf8', moss: '#4a6a3e', glow: '#b4c4ff' },   // grey-green marble, silver
    { dark: '#18261f', light: '#86a290', metal: '#e8b456', moss: '#4a6a3e', glow: '#ffd890' },   // the star plaque: gold
  ],
  glowGain: 0.8, self: 0.2, wet: 0.35,
  candle: { color: '#ffc488', n: 10, dist: 3.4, k: 0.42 },
  lights: [
    { p: [0, 1.9, 0], c: '#8a7cff', i: 1.3, d: 4.2 },              // the water's star-glow
    { p: [0, 3.4, -2.2], c: '#c8c0ff', i: 0.6, d: 5, flick: 0.05 },  // moonlight on the crescents
  ],
  sky: { hemi: '#5a4c94', ground: '#181424', moon: '#ccc6ff', fog: '#382c62', top: '#07051a', horizon: '#3c3070', grass: '#1a1e26', grass2: '#2a2442', dayGrass: '#4a6a52', dayGrass2: '#6a6a8a' },
  view: { target: [0, 1.5, 0], close: [0, 16, 9.4], far: [26, 22, 15.5], fov: 40 },
};

// ------------------------------------------------------------------ helpers
// a white water lily: rings of pointed petals round a golden heart
function waterLily(A, x, y, z, s = 1, col = ['#e8e4f4', '#ffffff']) {
  const ph = A.R() * TAU;
  for (let ring = 0; ring < 3; ring++) {
    const n = 8 - ring, L = (0.05 - ring * 0.01) * s, up = 0.3 + ring * 0.42;
    for (let k = 0; k < n; k++) {
      const a = ph + (k + ring * 0.5) / n * TAU, g = new THREE.SphereGeometry(1, 8, 6, 0, PI, 0, PI).scale(0.017 * s, L * 0.5, 0.006 * s);
      g.translate(0, L * 0.5, 0); g.rotateX(PI / 2 - up);
      A.add(g, v => mix(ring ? col[1] : '#f0d8ec', col[1], 0.3 + ring * 0.3 + 0.3 * v.y / L), 0.35 + ring * 0.1, [x, y + 0.006 * s, z], [0, -a + PI / 2, 0, 'YXZ']);
    }
  }
  A.add(ell(0.013 * s, 0.009 * s, 0.013 * s, 10, 6), '#ffd060', 1.2, [x, y + 0.015 * s, z]);
}
function lilyPad(A, x, y, z, r, yaw) {
  const g = new THREE.CircleGeometry(r, 24, 0.2, TAU - 0.4).rotateX(-PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const d = hypot(p.getX(i), p.getZ(i)) / r; p.setY(i, 0.005 * d * d); } g.computeVertexNormals();
  A.addThin(g, v => [mix(PAD[0], PAD[1], 0.45 + 0.25 * sin(atan2(v.x, v.z) * 11) + 0.25 * n3(v.x * 30 + x, 0, v.z * 30)), 0.04], 0, [x, y, z], [0, yaw, 0]);
}
// a silver sickle lying flat: a crescent blade and a dark wooden handle with a silver ferrule
function sickle(A, x, y, z, yaw, s = 1) {
  const R = 0.13 * s;
  A.add(KIT.crescent(R, 0.004, 0.0015).rotateX(-PI / 2).translate(0, 0.006, 0), silver, -0.6, [x, y, z], [0, yaw, 0]);
  const hx = 0.36 * R, hz = 0.86 * R;
  A.add(new THREE.CylinderGeometry(0.012 * s, 0.014 * s, 0.17 * s, 8).rotateX(PI / 2).translate(hx, 0.014, hz + 0.085 * s), v => mix('#2a1a12', '#5a3a24', 0.5 + 0.5 * sin(v.z * 300)), 0, [x, y, z], [0, yaw, 0]);
  A.add(new THREE.CylinderGeometry(0.016 * s, 0.016 * s, 0.02 * s, 10).rotateX(PI / 2).translate(hx, 0.014, hz + 0.005), silver, -0.5, [x, y, z], [0, yaw, 0]);
  A.add(new THREE.IcosahedronGeometry(0.014 * s, 1).translate(hx, 0.014, hz + 0.175 * s), '#d8e4ff', 0.6, [x, y, z], [0, yaw, 0]);
}
// a tall silver ewer with a long spout and a handle
function ewer(A, x, y, z, s = 1, yaw = 0) {
  const P_ = l => l.map(([a, b]) => [a * s, b * s]);
  A.add(lathe(P_([[0.001, 0], [0.07, 0], [0.075, 0.01], [0.05, 0.03], [0.07, 0.06], [0.11, 0.14], [0.12, 0.2], [0.1, 0.27], [0.05, 0.33], [0.04, 0.38], [0.055, 0.43], [0.07, 0.46], [0.062, 0.465], [0.035, 0.44], [0.001, 0.43]]), 28), silver, -0.35, [x, y, z]);
  A.add(new THREE.TorusGeometry(0.118 * s, 0.006 * s, 5, 32), SILV, -0.5, [x, y + 0.2 * s, z], [PI / 2, 0, 0]);
  A.add(new THREE.TorusGeometry(0.046 * s, 0.005 * s, 5, 24), SILV, -0.5, [x, y + 0.36 * s, z], [PI / 2, 0, 0]);
  const c = cos(yaw), sn = sin(yaw), Pt = (a, b, h) => V3(x + a * c * s + b * sn * s, y + h * s, z - a * sn * s + b * c * s);
  A.add(tube([Pt(0.1, 0, 0.16), Pt(0.17, 0, 0.26), Pt(0.22, 0, 0.38), Pt(0.27, 0, 0.44)], u => 0.022 * s * (1 - 0.6 * u), 14, 8), silver, -0.35);
  A.add(tube([Pt(-0.05, 0, 0.42), Pt(-0.15, 0, 0.44), Pt(-0.18, 0, 0.3), Pt(-0.1, 0, 0.17)], 0.011 * s, 16, 6), silver, -0.35);
  A.add(new THREE.IcosahedronGeometry(0.018 * s, 1), '#c8d4ff', 0.9, [x, y + 0.475 * s, z]);
}
// a string of pearls along points (a bead every `gap`)
function pearls(A, pts, gap = 0.022, r = 0.0095) {
  const cv = new THREE.CatmullRomCurve3(pts), n = max(2, (cv.getLength() / gap) | 0), p = V3();
  for (let i = 0; i <= n; i++) { cv.getPointAt(i / n, p); const big = i % 9 === 4; A.add(new THREE.IcosahedronGeometry(r * (big ? 1.5 : 1), 1), big ? '#e0e6ff' : PEARL, big ? 0.6 : 0.3, [p.x, p.y, p.z]); }
}
// pearls over the rim at angle an (degrees): over the top from inside, then hanging in a loop down the wall to a0..a1
function pearlLoop(A, M, a0, a1, drop) {
  const pts = [], R = M.rimR + 0.012;
  for (let i = 0; i <= 14; i++) { const u = i / 14, an = (a0 + (a1 - a0) * u) * DEG, d = sin(u * PI); pts.push(V3(sin(an) * (R + 0.02 * d), M.rimY - 0.01 - drop * d * (0.8 + 0.2 * d), cos(an) * (R + 0.02 * d))); }
  pts.unshift(V3(sin(a0 * DEG) * (M.rimR - 0.06), M.rimY + 0.008, cos(a0 * DEG) * (M.rimR - 0.06)), V3(sin(a0 * DEG) * (M.rimR + 0.005), M.rimY + 0.006, cos(a0 * DEG) * (M.rimR + 0.005)));
  pts.push(V3(sin(a1 * DEG) * (M.rimR + 0.005), M.rimY + 0.006, cos(a1 * DEG) * (M.rimR + 0.005)), V3(sin(a1 * DEG) * (M.rimR - 0.08), M.rimY + 0.008, cos(a1 * DEG) * (M.rimR - 0.08)));
  pearls(A, pts);
}
// deep red cloth with a gold pattern: a ribbon along a path. path: points (centre line), side: unit vector across,
// wid(u): width along it, folds: how deep the folds are. The colour comes from the cloth's own (along, across) metres.
function cloth(A, path, side, wid, nu = 90, nv = 18, folds = 0.012) {
  const cv = new THREE.CatmullRomCurve3(path, false, 'centripetal'), Ltot = cv.getLength(), pos = [], uvs = [], idx = [], p = V3(), tg = V3(), nr = V3();
  for (let i = 0; i <= nu; i++) {
    const u = i / nu; cv.getPointAt(u, p); cv.getTangentAt(u, tg); nr.crossVectors(tg, side).normalize(); const w = wid(u);
    for (let j = 0; j <= nv; j++) {
      const v = j / nv, f = folds * (sin(v * TAU * 2.5 + u * 3) * (0.4 + 0.6 * u) + 0.4 * sin(v * TAU * 6 + u * 11));
      pos.push(p.x + side.x * (v - 0.5) * w + nr.x * f, p.y + side.y * (v - 0.5) * w + nr.y * f, p.z + side.z * (v - 0.5) * w + nr.z * f); uvs.push(u * Ltot, (v - 0.5) * w);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  A.addThin(g, (vv, n, i) => {
    const s = uvs[i * 2], t = uvs[i * 2 + 1], w = abs(t), half = wid(s / Ltot) / 2;
    // a gold border near each edge, a diamond lattice with small flowers in the field
    if (half - w < 0.012) return [RED[0], 0];
    if (abs(half - w - 0.035) < 0.007) return [GOLDT, 0.04];
    const q = (s + t) / 0.09, r = (s - t) / 0.09, dq = abs(q - Math.round(q)), dr = abs(r - Math.round(r));
    if (min(dq, dr) < 0.045) return [mix(GOLDT, RED[1], 0.5), 0.02];
    const cq = abs(q - floor(q) - 0.5) + abs(r - floor(r) - 0.5); if (cq < 0.1) return [mix(GOLDT, RED[1], 0.2), 0.03];
    return [mix(RED[1], RED[2], 0.35 + 0.5 * n3(s * 9, t * 9, 0)), 0];
  }, 0);
}
// a purple flower spike (lupin or foxglove-like): a stem and florets on its top part
function spike(A, x, z, h, cols) {
  const lean = (A.R() - 0.5) * 0.12;
  A.add(KIT.wire([V3(x, 0, z), V3(x + lean * 0.5, h * 0.6, z), V3(x + lean, h, z)], 0.004, '#3a5a34', 0, 6, 3), null);
  const n = 9 + ((A.R() * 5) | 0);
  for (let i = 0; i < n; i++) { const u = 0.45 + 0.55 * i / n, a = i * 2.4, r = 0.022 * (1.1 - u * 0.6); A.add(new THREE.OctahedronGeometry(0.014 * (1.15 - u * 0.5), 0), mix(cols[0], cols[1], u), 0.1, [x + lean * u + cos(a) * r, h * u, z + sin(a) * r]); }
  for (let l = 0; l < 3; l++) { const a = A.R() * TAU, L = 0.08, b = V3(x, 0.02 + l * 0.03, z), e = V3(x + cos(a) * L, 0.06 + l * 0.03, z + sin(a) * L), sx = -sin(a) * 0.016, sz = cos(a) * 0.016, m = b.clone().lerp(e, 0.5);
    A.soup.quad(b, V3(m.x + sx, m.y + 0.01, m.z + sz), e, V3(m.x - sx, m.y + 0.01, m.z - sz), mix('#2e4a2c', '#5a7a4a', A.R())); }
}

export function dress(A, M) {
  const wy = M.waterY, wr = M.waterR, kw = wr / 1.595, rimY = M.rimY, rimR = M.rimR, rimMid = (M.rimR + M.rimIn) / 2;
  const onRim = (deg, r = rimMid) => [sin(deg * DEG) * r, rimY, cos(deg * DEG) * r];
  // ---------------------------------------------------------------- the water: dark and full of stars
  A.sec('water');
  // deep night-blue water (lit from within a little), and across it a band of the game's galaxy, like the sky's own
  { const g = new THREE.CircleGeometry(wr, 96, 0, TAU).rotateX(-PI / 2).translate(0, wy - 0.002, 0);
    A.add(g, v => [mix(mix('#05061a', '#141238', 0.5 + 0.5 * n3(v.x * 3, 0, v.z * 3)), '#2a1c5a', 0.35 * sst(0.3, 0.9, n3(v.x * 7 + 4, 1, v.z * 7))), 0.5]); }
  { const sh = new THREE.Shape(), N = 90, rot = -24 * DEG;
    for (let i = 0; i <= N; i++) { const a = i / N * TAU, wob = 1 + 0.18 * sin(a * 5 + 1) + 0.1 * sin(a * 11 + 2); let x = cos(a) * 2.0, y = sin(a) * 0.58 * wob; const X = x * cos(rot) - y * sin(rot), Y = x * sin(rot) + y * cos(rot), d = hypot(X, Y), k = d > wr - 0.01 ? (wr - 0.01) / d : 1; i ? sh.lineTo(X * k, Y * k) : sh.moveTo(X * k, Y * k); }
    const g = new THREE.ShapeGeometry(sh, 4).rotateX(-PI / 2).translate(0, wy, 0), nn = g.attributes.normal;
    // the normals lean toward the viewer so the band keeps its colour instead of a pale sheen at a low look
    for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 0.7, 0.714);
    A.galaxy(g, [0, wy, 0], 0.45); }
  // a scatter of small bright stars on the water, and a few big four-pointed sparkles
  for (let k = 0; k < 420; k++) {
    const a = A.R() * TAU, d = wr * 0.97 * sqrt(A.R()), x = sin(a) * d, z = cos(a) * d, s = 0.004 + 0.01 * A.R() ** 3, y = wy + 0.002, c = pick(A, ['#ffffff', '#dce4ff', '#e8dcff', '#c8d8ff']);
    A.soup.quad(V3(x - s, y, z), V3(x, y, z - s * 0.3), V3(x + s, y, z), V3(x, y, z + s * 0.3), c, 1.4);
    A.soup.quad(V3(x, y, z - s), V3(x + s * 0.3, y, z), V3(x, y, z + s), V3(x - s * 0.3, y, z), c, 1.4);
  }
  for (let [x, z, s] of [[0.15, 0.05, 0.07], [-0.35, -0.3, 0.05], [0.5, -0.45, 0.045], [-0.1, 0.62, 0.04], [0.7, 0.2, 0.035]]) {
    x *= kw; z *= kw; const y = wy + 0.003; A.soup.quad(V3(x - s, y, z), V3(x, y, z - s * 0.12), V3(x + s, y, z), V3(x, y, z + s * 0.12), '#ffffff', 2.2);
    A.soup.quad(V3(x, y, z - s), V3(x + s * 0.12, y, z), V3(x, y, z + s), V3(x - s * 0.12, y, z), '#ffffff', 2.2);
  }
  A.add(new THREE.TorusGeometry(wr - 0.004, 0.005, 4, 96), SILV, -0.6, [0, wy + 0.002, 0], [PI / 2, 0, 0]);
  // lily pads in drifts round the edge, white water lilies on some
  const pads = [[-1.05, 0.55, 0.16, 1], [-0.82, 0.88, 0.12, 0], [-1.25, 0.15, 0.11, 0], [-0.62, 1.12, 0.1, 1], [-1.15, -0.45, 0.14, 1], [-0.75, -0.95, 0.1, 0],
    [0.95, 0.72, 0.16, 1], [1.22, 0.3, 0.12, 0], [0.62, 1.05, 0.11, 0], [1.2, -0.4, 0.14, 1], [0.85, -0.95, 0.11, 0], [0.3, -1.25, 0.12, 1], [-0.25, -1.3, 0.1, 0], [0.38, 1.3, 0.08, 0]];
  for (const [x0, z0, r, lily] of pads) { const x = x0 * kw, z = z0 * kw; lilyPad(A, x, wy + 0.004, z, r, A.R() * TAU); if (lily) waterLily(A, x + (A.R() - 0.5) * r * 0.4, wy + 0.008, z + (A.R() - 0.5) * r * 0.4, 1.7 + A.R() * 0.4); }
  for (const [x, z, h] of [[-0.45, 0.62, 0.05], [0.1, 0.25, 0.06], [0.42, 0.62, 0.045], [-0.6, -0.12, 0.05], [0.55, -0.15, 0.04], [-0.05, -0.62, 0.05], [0.22, 1.0, 0.04]]) floatCandle(A, x * kw, wy + 0.003, z * kw, h, WAX.bone);

  // ---------------------------------------------------------------- on the rim: ewer, sickle, pearls, the red cloth
  A.sec('rim');
  { const [x, y, z] = onRim(44); ewer(A, x, y, z, 1.15, -0.5); }
  { const [x, y, z] = onRim(-36, rimMid + 0.02); sickle(A, x, y, z, -36 * DEG + PI * 0.9, 1.25); }
  // strands of pearls draped over the rim's front edge, left of the plaque and right by the cloth
  pearlLoop(A, M, -30, -16, 0.16); pearlLoop(A, M, -32, -14, 0.3); pearlLoop(A, M, -27, -19, 0.42);
  pearlLoop(A, M, 15, 24, 0.2); pearlLoop(A, M, 14, 26, 0.36);
  for (let k = 0; k < 14; k++) { const an = (-40 + A.R() * 30) * DEG, r = rimMid + (A.R() - 0.5) * 0.15; A.add(new THREE.IcosahedronGeometry(0.0095, 1), PEARL, 0.3, [sin(an) * r, rimY + 0.009, cos(an) * r]); }
  // the deep red cloth: lying across the rim, over its edge, down the wall and down the steps
  { const an = 31 * DEG, sd = V3(cos(an), 0, -sin(an)), Q = (r, y) => V3(sin(an) * r, y, cos(an) * r), S = M.steps;
    const path = [Q(rimMid - 0.08, rimY + 0.016), Q(rimR - 0.06, rimY + 0.018), Q(rimR + 0.03, rimY - 0.025), Q(rimR + 0.035, rimY - 0.3), Q(rimR + 0.04, M.wallY0 + 0.1), Q(rimR + 0.08, S[2].y + 0.016), Q(S[2].R - 0.05, S[2].y + 0.018),
      Q(S[2].R + 0.03, S[2].y - 0.03), Q(S[2].R + 0.035, S[1].y + 0.02), Q(S[2].R + 0.13, S[1].y + 0.016), Q(S[1].R - 0.04, S[1].y + 0.018), Q(S[1].R + 0.03, S[1].y - 0.03), Q(S[1].R + 0.04, S[0].y + 0.02), Q(S[1].R + 0.2, S[0].y + 0.016)];
    cloth(A, path, sd, u => 0.5 + 0.12 * u, 120, 20, 0.01); }

  // ---------------------------------------------------------------- the pillars: crescents, threads with bells, cloths
  A.sec('pillars');
  const cols = M.cols, inward = (c, d, y) => V3(c[0] - sin(c[3]) * d, y, c[2] - cos(c[3]) * d);
  for (const [x, y, z, a] of cols) {
    A.add(lathe([[0.001, 0], [0.13, 0], [0.135, 0.02], [0.08, 0.04], [0.05, 0.07], [0.035, 0.1], [0.05, 0.12], [0.001, 0.125]], 16), silver, -0.3, [x, y, z]);
    A.add(KIT.crescent(0.21, 0.018, 0.005), silver, -0.25, [x, y + 0.3, z], [0, a, PI / 2, 'YXZ']);
  }
  // Kore's red and gold threads with little brass bells, swung between the pillar tops
  for (let k = 0; k < cols.length - 1; k++) {
    const a = inward(cols[k], 0.2, M.colCap + 0.06), b = inward(cols[k + 1], 0.2, M.colCap + 0.06);
    P.threads(A, a, b, 0.34, 3); P.threads(A, V3(a.x, a.y + 0.08, a.z), V3(b.x, b.y + 0.08, b.z), 0.16, 0, ['#8a1024', '#e0b450']);
  }
  // deep red cloths hanging down the two outer pillars and pooling on the ground
  for (const k of [0, cols.length - 1]) {
    const [x, , z, a] = cols[k], sg = k ? -1 : 1, dir = V3(-cos(a) * sg, 0, sin(a) * sg); // the pillar's face toward the front
    const sd = V3(-dir.z, 0, dir.x), out = V3(sin(a), 0, cos(a)), side = sd.dot(out) > 0 ? 1 : -1, Q = (d, y, e = 0.07) => V3(x + dir.x * d + sd.x * e * side, y, z + dir.z * d + sd.z * e * side), cw = M.colCW / 2, bw = M.colBW / 2;
    const path = [Q(-0.1, M.colTop + 0.012), Q(cw + 0.008, M.colTop + 0.01), Q(cw + 0.03, M.colCap - 0.05), Q(cw + 0.02, M.colCap - 0.6), Q(bw + 0.02, M.colBase + 0.1), Q(bw + 0.03, M.colBase - 0.12), Q(bw + 0.06, M.apronY + 0.03, 0.1), Q(bw + 0.3, M.apronY + 0.008, 0.18), Q(bw + 0.6, M.apronY + 0.006, 0.28)];
    cloth(A, path, sd, u => 0.28 + 0.4 * sst(0.72, 1, u), 110, 18, 0.018);
  }

  // ---------------------------------------------------------------- candles, petals
  A.sec('candles');
  const S = M.steps, mid = i => (S[i].R + S[i].Rin) / 2;
  // white and lilac drip candles at the feet of the pillars (inner side)
  for (const k of [0, 1, 7, 8]) { const c = inward(cols[k], 0.5, 0), sm = k === 1 ? 1.4 : 0; candleCluster(A, c.x, M.apronY, c.z, 4, LILAC_WAX, { spread: 0.11, hmin: 0.08, hmax: 0.3, r: 0.03, smoke: sm }); }
  for (const k of [2, 6]) { const c = inward(cols[k], 0.45, 0); candleCluster(A, c.x, M.apronY, c.z, 3, LILAC_WAX, { spread: 0.08, hmin: 0.06, hmax: 0.22, r: 0.028 }); }
  // on the steps: a big cluster front left, a smaller one right by the cloth, single candles and tea lights
  { const an = -27 * DEG; candleCluster(A, sin(an) * mid(2), S[2].y, cos(an) * mid(2), 5, LILAC_WAX, { spread: 0.13, hmin: 0.07, hmax: 0.34, r: 0.034 }); }
  { const an = 42 * DEG; candleCluster(A, sin(an) * mid(1), S[1].y, cos(an) * mid(1), 3, LILAC_WAX, { spread: 0.08, hmin: 0.07, hmax: 0.24, r: 0.032 }); }
  { const an = -48 * DEG; candleCluster(A, sin(an) * mid(1), S[1].y, cos(an) * mid(1), 2, LILAC_WAX, { spread: 0.06, hmin: 0.05, hmax: 0.14, r: 0.026 }); }
  for (const [st, deg, h] of [[2, -55, 0.06], [2, 60, 0.05], [1, -12, 0.035], [0, -40, 0.04], [0, 24, 0.035], [0, 62, 0.05], [1, 70, 0.04], [0, -70, 0.04]]) KIT.candle(A, sin(deg * DEG) * mid(st), S[st].y, cos(deg * DEG) * mid(st), h, 0.028, WAX.bone, { drips: 2 });
  // pale petals on the steps' fronts
  for (let i = 0; i < 3; i++) petals(A, 0, S[i].y, 0, S[i].R - 0.03, 26, ['#f4eef4', '#f2d8e4', '#e4d0f0'], (x, z) => { const r = hypot(x, z); return z > 0.4 && r > S[i].Rin + 0.04 && r < S[i].R - 0.03; });
  petals(A, 0, M.apronY, 0, 3.8, 22, ['#f4eef4', '#e4d0f0'], (x, z) => { const r = hypot(x, z); return z > 1.2 && r > 3.05; });

  // ---------------------------------------------------------------- round about: purple flowers, ferns, still pools
  A.sec('ground');
  const PURP = [['#d8c0f4', '#7a4ab8'], ['#e8d8fa', '#9a62d0'], ['#c8a8ec', '#5a3290']];
  for (let k = 0; k < 64; k++) { const a = A.R() * TAU, d = 4.05 + A.R() * 1.5, x = sin(a) * d, z = cos(a) * d; if (z > 2.2 && abs(x) < 1.6) continue; spike(A, x, z, 0.32 + A.R() * 0.4, pick(A, PURP)); }
  for (const sx of [-1, 1]) for (let k = 0; k < 14; k++) { const a = sx * (42 + A.R() * 30) * DEG, d = 4.0 + A.R() * 0.9; spike(A, sin(a) * d, cos(a) * d, 0.3 + A.R() * 0.35, pick(A, PURP)); }
  flowerRing(A, 4.0, 5.8, 130, ['#b48ae4', '#d8c0f4', '#8a5ac8', '#f2ecfa'], (x, z) => !(z > 2.4 && abs(x) < 1.2));
  for (const [x, z] of [[-4.6, -2.2], [4.7, -2.0], [-3.2, -4.0], [3.3, -4.1]]) P.lilacBush(A, x, 0, z, 1.25);
  for (const [x, z, s] of [[-3.4, 3.0, 0.9], [3.5, 2.9, 0.9], [-4.3, 1.2, 0.7], [4.4, 1.3, 0.7]]) KIT.fern(A, x, 0, z, s, '#2e5a44');
  P.TOUCH.lilies(A, [[4.5, 0, 0.2], [-4.5, 0, 0.4]], ['#f4f0ff']);
}
