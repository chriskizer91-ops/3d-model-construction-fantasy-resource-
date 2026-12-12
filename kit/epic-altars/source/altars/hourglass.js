// A04 · The Hourglass Reliquary (Glass Desert). Mysterious: golden lamplight, glowing amber sand, starlight on brass.
// The stone (bake/hourglass.js): a three-step sundial dais, a drum pedestal carved with hourglasses and eyes, two
// astrolabe stands and two leaning obelisks with sun holes. Here: the great brass hourglass with glowing sand falling
// through it, inside an armillary of brass rings; two big brass astrolabes; glass lamps on the steps and on tall
// stands; little piles of glowing sand; glass flasks of coloured light; a rolled star chart; a sun-bleached horned skull
// half buried in a drift; dunes, and shards of desert glass jutting from the sand.
import { KIT, V3, THREE, tube, lathe, ell, warp, TAU, DEG, GOLD, BRASS, metalFn, mix, n3, sst, R2, pick, candleCluster } from '../dress/common.js';
const { sin, cos, PI, hypot, abs, max, min, pow, atan2 } = Math;

export const LOOK = {
  name: 'The Hourglass Reliquary', land: 'Glass Desert', mood: 'Mysterious', seed: 41,
  pal: { dark: '#44202a', light: '#eaaeac', metal: '#e8b850', moss: '#7a4a6e', glow: '#ffd28a' },
  glowGain: 0.95, self: 0.16, wet: 0.5,
  candle: { color: '#ffb868', n: 7, dist: 5, k: 0.4 },
  lights: [
    { p: [0, 2.05, 0.35], c: '#ff9a3a', i: 2.2, d: 5.5, flick: 0.04 },     // the glowing sand in the hourglass
    { p: [0.6, 4.8, 2.4], c: '#9a86ff', i: 1.0, d: 8, flick: 0 },        // violet starlight on brass
    { p: [-2.0, 3.2, -0.45], c: '#ffb060', i: 1.5, d: 4.5, flick: 0.06 }, // the globe lamps on the pillars
    { p: [2.0, 3.2, -0.45], c: '#ffb060', i: 1.5, d: 4.5, flick: 0.06 },
    { p: [0, 0.9, 2.3], c: '#ffa060', i: 0.8, d: 3.6, flick: 0.05 },      // lamplight and sand-glow on the front steps
  ],
  sky: { hemi: '#5a4aa0', ground: '#3a2030', hemiI: 0.85, moon: '#a89cf4', moonI: 1.3, fog: '#231a3e', top: '#04030f', horizon: '#3a2c62', grass: '#7a5070', grass2: '#5a3a58', dayGrass: '#c4909e', dayGrass2: '#dcb0b6' },
  view: { target: [0, 1.75, 0], close: [10, 10, 8.8], far: [26, 15, 14], fov: 40 },
};

const SAND = ['#5e3a58', '#b47e98'], GLOWSAND = '#ffae3c', BR = metalFn(BRASS, '#5a3c12', 70), DARKBR = metalFn('#b8904a', '#3a2408', 50);
const GLASS = '#f0e4ff';
const ROSE = ['#4a2232', '#c88a96'];

// ------------------------------------------------------------------ pieces
// a glass lamp: brass foot, a glowing glass globe, a short open chimney with its flame
function glassLamp(A, x, y, z, s = 1, col = '#ffcf78') {
  A.add(lathe([[0.001, 0], [0.05 * s, 0], [0.055 * s, 0.01 * s], [0.02 * s, 0.03 * s], [0.014 * s, 0.06 * s], [0.03 * s, 0.07 * s], [0.001, 0.07 * s]], 14), BR, -0.25, [x, y, z]);
  A.add(new THREE.SphereGeometry(0.055 * s, 14, 10), v => [mix('#d8701c', col, 0.5 + 5 * v.y / s), -1.55], 0, [x, y + 0.115 * s, z], [0, 0, 0], [1, 0.9, 1]);
  A.add(new THREE.TorusGeometry(0.056 * s, 0.006 * s, 5, 18), BR, -0.3, [x, y + 0.115 * s, z], [PI / 2, 0, 0]);
  A.add(lathe([[0.024 * s, 0], [0.026 * s, 0.008 * s], [0.02 * s, 0.03 * s], [0.023 * s, 0.036 * s]], 12), BR, -0.3, [x, y + 0.16 * s, z]);
  goldFlame(A, x, y + 0.19 * s, z, 1.35 * s);
}
// a golden flame (the game's candle flame burns lilac; lamp oil here burns gold): a glowing teardrop and a hot core.
// A tiny game flame sits inside it so the altar still hangs a candle light here.
function goldFlame(A, x, y, z, s = 1) {
  const k = 0.75 * s, g = lathe([[0.0005, 0], [0.012 * k, 0.01 * k], [0.016 * k, 0.028 * k], [0.011 * k, 0.05 * k], [0.0005, 0.085 * k]], 10);
  A.add(g, v => [mix('#fff2c8', '#ff9428', sst(0.01 * k, 0.07 * k, v.y)), -1.7], 0, [x, y, z]);
  A.add(new THREE.SphereGeometry(0.006 * k, 6, 4), '#ffffff', -2.4, [x, y + 0.02 * k, z]);
  A.flames.push(KIT.flameGeo(x, y + 0.01, z, 0.02));
}
// a tall brass lamp stand on the ground: tripod, pole, a big glass globe
function lampStand(A, x, y, z, h = 1.3) {
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; A.add(tube([V3(x + cos(a) * 0.2, y, z + sin(a) * 0.2), V3(x + cos(a) * 0.1, y + 0.12, z + sin(a) * 0.1), V3(x, y + 0.26, z)], 0.012, 8, 5), DARKBR, -0.15); }
  A.add(new THREE.CylinderGeometry(0.014, 0.018, h - 0.2, 7), DARKBR, -0.15, [x, y + 0.2 + (h - 0.2) / 2, z]);
  glassLamp(A, x, y + h, z, 1.6, '#ffc868');
}
// a heap of glowing sand
function sandPile(A, x, y, z, r = 0.1, h = 0.06) {
  A.add(warp(lathe([[0.001, h], [r * 0.35, h * 0.82], [r * 0.75, h * 0.32], [r, 0]], 14), v => { const a = atan2(v.x, v.z); v.x *= 1 + 0.12 * sin(a * 3 + x * 9); v.z *= 1 + 0.12 * sin(a * 3 + x * 9); }), v => [mix('#9a4410', GLOWSAND, 0.3 + 0.7 * v.y / h + 0.2 * n3(v.x * 90, v.y * 90, v.z * 90)), -(0.4 + 0.5 * sst(0, h, v.y))], 0, [x, y, z]);
  for (let k = 0; k < 6; k++) { const a = A.R() * TAU, d = r * (0.9 + 0.6 * A.R()); A.add(new THREE.OctahedronGeometry(0.005, 0), '#ffd890', 1.4, [x + cos(a) * d, y + 0.003, z + sin(a) * d]); }
}
// a glass flask with coloured light inside. kind: 'round' (long neck), 'cone', 'vial'
function flask(A, x, y, z, kind, liq, s = 1) {
  let prof, lvl;
  if (kind === 'round') { prof = [[0.001, 0], [0.04, 0.005], [0.07, 0.04], [0.075, 0.075], [0.06, 0.12], [0.02, 0.15], [0.016, 0.26], [0.022, 0.27]]; lvl = 0.085; }
  else if (kind === 'cone') { prof = [[0.001, 0], [0.075, 0.002], [0.08, 0.015], [0.03, 0.13], [0.022, 0.18], [0.026, 0.19]]; lvl = 0.07; }
  else { prof = [[0.001, 0], [0.022, 0.003], [0.024, 0.02], [0.024, 0.2], [0.03, 0.21]]; lvl = 0.13; }
  prof = prof.map(([r, h]) => [r * s, h * s]); lvl *= s;
  A.add(lathe(prof, 16), v => (v.y < lvl ? [mix(liq, '#ffffff', 0.15 + 0.3 * sst(lvl * 0.6, lvl, v.y)), 0.95] : [mix('#2a3e4a', GLASS, 0.35), 0.12]), 0, [x, y, z]);
  const top = prof[prof.length - 1];
  A.add(new THREE.CylinderGeometry(top[0] * 0.85, top[0] * 0.75, 0.03 * s, 8), '#6a4428', 0, [x, y + top[1] + 0.01 * s, z]);
  // a glassy highlight down its front
  A.add(KIT.wire(prof.slice(2, -1).map(([r, h]) => V3(x + r * 0.5 + 0.002, y + h, z + r * 0.86 + 0.002)), 0.0025 * s, GLASS, 0.6, 12, 3), null);
}
// a rolled star chart lying on a surface: two rolls and the open middle, dark blue with stars and gold lines
function starChart(A, x, y, z, yaw = 0) {
  const W = 0.3, Lo = 0.26, rr = 0.026, c = cos(yaw), s = sin(yaw), P = (u, v, h = 0) => V3(x + u * c + v * s, y + h, z - u * s + v * c);
  for (const sv of [-1, 1]) {
    const p = P(0, sv * (Lo / 2 + rr * 0.7), rr);
    A.add(new THREE.CylinderGeometry(rr, rr, W, 16), v => mix('#c8b080', '#efe0bc', 0.5 + 0.5 * sin(atan2(v.x, v.z) * 3)), 0.06, [p.x, p.y, p.z], [0, yaw, PI / 2]);
    for (const su of [-1, 1]) { const e = P(su * (W / 2 + 0.01), sv * (Lo / 2 + rr * 0.7), rr); A.add(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 8), BR, -0.3, [e.x, e.y, e.z], [0, yaw, PI / 2]); A.add(new THREE.SphereGeometry(0.014, 8, 6), BR, -0.3, [e.x + su * c * 0.02, e.y, e.z - su * s * 0.02]); }
  }
  const g = new THREE.PlaneGeometry(W * 0.96, Lo, 8, 6).rotateX(-PI / 2);
  A.addThin(g, v => [mix('#0e1638', '#1e2c62', 0.5 + 0.5 * n3(v.x * 20, 0, v.z * 20)), 0.12], 0, [x, y + 0.004, z], [0, yaw, 0]);
  const R = A.R, st = [];
  for (let k = 0; k < 26; k++) { const u = (R() - 0.5) * W * 0.85, v = (R() - 0.5) * Lo * 0.85, p = P(u, v, 0.007); st.push(p); A.add(new THREE.OctahedronGeometry(0.003 + 0.004 * R(), 0), '#f4f0ff', 1.6, [p.x, p.y, p.z]); }
  for (const ch of [[0, 3, 7, 11], [2, 5, 9], [14, 17, 20, 23]]) A.add(KIT.wire(ch.map(i => st[i]), 0.0012, '#e0b452', 0.9, ch.length * 3, 3), null);
  const cc = P(0.06, 0.02, 0.006); A.add(new THREE.TorusGeometry(0.06, 0.0015, 3, 32), '#e0b452', 0.9, [cc.x, cc.y, cc.z], [PI / 2, 0, 0]);
}
// a big brass astrolabe on a stand at (x, y, z), its face turned by yaw
function astrolabe(A, x, y, z, yaw, s = 1) {
  const R0 = 0.27 * s, cy = y + 0.36 * s + R0, c = cos(yaw), sn = sin(yaw), F = (u, v, w = 0) => [x + u * c + w * sn, cy + v, z - u * sn + w * c];
  // the stand: three feet, a turned post, a forked cradle
  A.add(lathe([[0.001, 0], [0.12 * s, 0], [0.13 * s, 0.02 * s], [0.06 * s, 0.05 * s], [0.03 * s, 0.09 * s], [0.025 * s, 0.3 * s], [0.04 * s, 0.33 * s], [0.02 * s, 0.36 * s], [0.001, 0.36 * s]], 18), DARKBR, -0.2, [x, y, z]);
  // the mater: a deep plate with a raised rim, the limb ticked
  A.add(new THREE.CylinderGeometry(R0, R0, 0.03 * s, 40).rotateX(PI / 2), v => mix('#4a3010', '#a07a38', 0.5 + 0.3 * n3(v.x * 30, v.y * 30, v.z * 30)), -0.2, F(0, 0, -0.005), [0, yaw, 0]);
  A.add(new THREE.TorusGeometry(R0, 0.014 * s, 8, 64), BR, -0.45, F(0, 0, 0.012), [0, yaw, 0]);
  A.add(new THREE.TorusGeometry(R0 * 0.82, 0.006 * s, 6, 56), BR, -0.4, F(0, 0, 0.014), [0, yaw, 0]);
  for (let k = 0; k < 36; k++) { const a = k / 36 * TAU, r = R0 * 0.9, p = F(sin(a) * r, cos(a) * r, 0.015); A.add(new THREE.BoxGeometry(0.004 * s, k % 3 ? 0.02 * s : 0.035 * s, 0.004), '#ffe6a8', -0.7, p, [0, yaw, -a]); }
  // the rete: an off-centre ecliptic ring, a tropic circle and ten star pointers, all glowing a little
  A.add(new THREE.TorusGeometry(R0 * 0.5, 0.005 * s, 5, 40), BR, -0.6, F(0, R0 * 0.18, 0.022), [0, yaw, 0]);
  A.add(new THREE.TorusGeometry(R0 * 0.3, 0.004 * s, 5, 32), BR, -0.5, F(0, 0, 0.022), [0, yaw, 0]);
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + 0.3, r = R0 * (0.45 + 0.3 * ((k * 7) % 3) / 2), p0 = F(sin(a) * r * 0.55, cos(a) * r * 0.55, 0.024), p1 = F(sin(a) * r, cos(a) * r, 0.024);
    A.add(KIT.wire([V3(...p0), V3(...p1)], 0.003 * s, BRASS, -0.5, 2, 3), null); A.add(new THREE.OctahedronGeometry(0.009 * s, 0), '#cfe0ff', 1.3, p1); }
  // the rule (alidade) across the face, and the throne and ring at the top
  A.add(new THREE.BoxGeometry(R0 * 1.9, 0.016 * s, 0.006 * s), BR, -0.5, F(0, 0, 0.03), [0, yaw, 0.6]);
  A.add(new THREE.SphereGeometry(0.014 * s, 10, 8), GOLD, -0.6, F(0, 0, 0.034));
  A.add(new THREE.BoxGeometry(0.06 * s, 0.05 * s, 0.03 * s), BR, -0.3, F(0, R0 + 0.02 * s, 0), [0, yaw, 0]);
  A.add(new THREE.TorusGeometry(0.035 * s, 0.007 * s, 6, 20), BR, -0.35, F(0, R0 + 0.075 * s, 0), [0, yaw + PI / 2, 0]);
  // the fork that holds it
  for (const su of [-1, 1]) A.add(tube([V3(x, y + 0.34 * s, z), V3(...F(su * R0 * 0.6, -R0 * 0.85, -0.03)), V3(...F(su * (R0 + 0.025), -R0 * 0.2, -0.01)), V3(...F(su * (R0 + 0.02), 0, -0.01))], 0.008 * s, 14, 5), DARKBR, -0.2);
}

// ------------------------------------------------------------------ the great hourglass in its armillary
const HG = { y0: 1.52, y1: 2.98, neck: 0.03 };
const bulbR = d => { const P = [[0, 0.03], [0.07, 0.05], [0.18, 0.15], [0.32, 0.26], [0.48, 0.33], [0.64, 0.345], [0.8, 0.3], [0.92, 0.21], [1, 0.14]]; for (let i = 1; i < P.length; i++) if (d <= P[i][0]) { const u = (d - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (u * u * (3 - 2 * u)); } return 0.14; };
function hourglass(A, M, camAz) {
  const yc = (HG.y0 + HG.y1) / 2, hh = (HG.y1 - HG.y0) / 2, y0 = M.capY;
  // base and top plates, turned and moulded
  A.add(lathe([[0.001, 0], [0.58, 0], [0.6, 0.025], [0.55, 0.04], [0.52, 0.07], [0.5, 0.1], [0.4, 0.12], [0.001, 0.12]], 48), BR, -0.3, [0, y0, 0]);
  A.add(lathe([[0.001, 0], [0.4, 0], [0.5, 0.02], [0.52, 0.05], [0.55, 0.08], [0.6, 0.095], [0.58, 0.12], [0.001, 0.12]], 48), BR, -0.3, [0, HG.y1, 0]);
  for (const yy of [y0 + 0.03, HG.y1 + 0.09]) for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; A.add(new THREE.OctahedronGeometry(0.014, 0), GOLD, -0.9, [sin(a) * 0.575, yy, cos(a) * 0.575]); }
  // five twisted columns with a knop half way
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * TAU + 18 * DEG, r = 0.47, pts = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, w = 0.012 * sin(t * PI * 6); pts.push(V3(sin(a) * r + cos(a) * w, HG.y0 - 0.01 + t * (HG.y1 - HG.y0 + 0.02), cos(a) * r - sin(a) * w)); }
    A.add(tube(pts, u => 0.022 + 0.008 * sst(0.85, 1, abs(u - 0.5) * 2), 48, 7), BR, -0.3);
    A.add(new THREE.SphereGeometry(0.04, 12, 8), BR, -0.35, [sin(a) * r, yc, cos(a) * r], [0, 0, 0], [1, 1.4, 1]);
    for (const sy of [-1, 1]) A.add(new THREE.CylinderGeometry(0.03, 0.036, 0.04, 10), BR, -0.3, [sin(a) * r, yc + sy * (hh - 0.02), cos(a) * r]);
  }
  // a crown on the top plate: ten-pointed gold star upright, a small orb, ten little spikes
  // a domed canopy over the top plate: a fringe of little bells, ribs, a lantern-knop and a finial with the star
  const yd = HG.y1 + 0.12;
  A.add(lathe([[0.001, 0], [0.54, 0], [0.53, 0.03], [0.47, 0.09], [0.38, 0.17], [0.26, 0.24], [0.14, 0.28], [0.07, 0.3], [0.001, 0.3]], 40), BR, -0.35, [0, yd, 0]);
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + 18 * DEG, pts = [[0.5, 0.03], [0.44, 0.11], [0.34, 0.19], [0.2, 0.26], [0.08, 0.3]].map(([r, y]) => V3(sin(a) * (r + 0.012), yd + y + 0.01, cos(a) * (r + 0.012)));
    A.add(tube(pts, 0.012, 12, 5), GOLD, -0.7); }
  for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, r = 0.585, L = k % 2 ? 0.05 : 0.08;
    A.add(KIT.wire([V3(sin(a) * r, HG.y1 + 0.1, cos(a) * r), V3(sin(a) * r, HG.y1 + 0.1 - L, cos(a) * r)], 0.0018, '#b88a3a', -0.2, 2, 3), null);
    A.add(KIT.bellGeo(0.026), metalFn('#ecc060', '#6a4214'), -0.45, [sin(a) * r, HG.y1 + 0.07 - L, cos(a) * r]); }
  A.add(lathe([[0.001, 0], [0.07, 0], [0.05, 0.04], [0.03, 0.06], [0.055, 0.1], [0.05, 0.14], [0.02, 0.17], [0.018, 0.27], [0.03, 0.29], [0.001, 0.31]], 18), BR, -0.4, [0, yd + 0.3, 0]);
  A.add(new THREE.SphereGeometry(0.045, 14, 10), '#ffd890', -1.6, [0, yd + 0.42, 0]);
  A.add(KIT.star5(0.13, 0.026, 10, 0.5), GOLD, -1.1, [0, yd + 0.72, 0], [0, camAz, 0]);
  A.add(new THREE.SphereGeometry(0.03, 12, 8), '#fff0c0', 1.4, [0, yd + 0.72, 0]);
  // the glass: a dark smoky back half (so the sand shows against it) and pale glints on the front
  const prof = []; for (let i = 0; i <= 40; i++) { const u = i / 40, y = HG.y0 + u * (HG.y1 - HG.y0), d = abs(y - yc) / hh; prof.push([bulbR(d), y]); }
  const back = lathe(prof, 28, camAz + PI / 2 + 0.1, PI - 0.2);
  A.addThin(back, v => { const d = abs(v.y - yc) / hh; return [mix('#3a2c58', '#9a8abc', 0.2 + 0.6 * sst(0.1, 0.7, d)), 0.14]; }, 0);
  for (let k = 2; k < 6; k += 1) {
    if (k === 5) continue;
    const a = camAz - 1.25 + k * 2.5 / 8, pts = prof.filter((_, i) => i % 2 === 0).map(([r, y]) => V3(sin(a) * (r + 0.004), y, cos(a) * (r + 0.004)));
    A.add(KIT.wire(pts, k === 3 || k === 4 ? 0.004 : 0.002, GLASS, k === 3 || k === 4 ? 0.9 : 0.35, 40, 3), null);
  }
  for (const yy of [yc - hh * 0.6, yc + hh * 0.6]) A.add(new THREE.TorusGeometry(bulbR(0.6) + 0.004, 0.0025, 4, 48), GLASS, 0.3, [0, yy, 0], [PI / 2, 0, 0]);
  // the sand above: a dimpled funnel, half the bulb full
  const lvlD = 0.5, lvl = yc + lvlD * hh, up = [[0.001, yc + 0.035]];
  for (let i = 1; i <= 8; i++) { const r = (bulbR(lvlD) - 0.008) * i / 8; up.push([r, yc + 0.035 + (lvl - yc - 0.035) * pow(i / 8, 0.55)]); }
  for (let i = 8; i >= 0; i--) { const d = lvlD * i / 8; up.push([bulbR(d) - 0.008, yc + d * hh]); }
  A.addThin(lathe(up, 32), v => [mix('#a8420a', '#ffae30', 0.3 + 0.7 * sst(yc, lvl, v.y) + 0.15 * n3(v.x * 80, v.y * 80, v.z * 80)), -(0.5 + 0.3 * sst(lvl - 0.08, lvl, v.y))], 0);
  // the sand below: a heap
  const yb = HG.y0, pk = yb + 0.36, lo = [[0.001, pk]];
  for (let i = 1; i <= 10; i++) { const u = i / 10, d = (yc - (pk - (pk - yb - 0.05) * pow(u, 0.75))) / hh, r = (bulbR(min(1, d)) - 0.008) * u; lo.push([r, pk - (pk - yb - 0.05) * pow(u, 0.75)]); }
  lo.push([bulbR(0.98) - 0.008, yb + 0.012], [0.001, yb + 0.012]);
  A.addThin(lathe(lo, 32), v => [mix('#a03c08', '#ffae30', 0.3 + 0.7 * sst(yb, pk, v.y) + 0.15 * n3(v.x * 80, v.y * 80, v.z * 80)), -(0.5 + 0.35 * sst(pk - 0.15, pk, v.y))], 0);
  // the falling thread of sand, and a few grains in the air
  A.add(new THREE.CylinderGeometry(0.0055, 0.004, yc + 0.035 - pk, 8), '#ffe0a0', 2.6, [0, (yc + pk) / 2, 0]);
  for (let k = 0; k < 14; k++) A.add(new THREE.OctahedronGeometry(0.004, 0), '#ffe8b0', 2.2, [(A.R() - 0.5) * 0.02, pk + A.R() * (yc - pk), (A.R() - 0.5) * 0.02]);
  // a glow of sand round the neck
  A.add(new THREE.SphereGeometry(0.028, 12, 8), '#ffc060', -1.3, [0, yc, 0], [0, 0, 0], [1, 0.8, 1]);
  return { yc };
}
function armillary(A, yc, yaw) {
  const C = [0, yc, 0], R = 1.12;
  // two meridian rings standing upright, a horizon ring, the turning ecliptic with its zodiac stars
  A.add(new THREE.TorusGeometry(R, 0.028, 8, 140), BR, -0.45, C, [0, yaw, 0]);
  A.add(new THREE.TorusGeometry(R + 0.04, 0.01, 5, 140), GOLD, -0.6, C, [0, yaw, 0]);
  A.add(new THREE.TorusGeometry(R - 0.03, 0.018, 6, 130), BR, -0.4, C, [0, yaw + PI / 2, 0]);
  A.add(new THREE.TorusGeometry(R - 0.05, 0.014, 6, 130), BR, -0.35, C, [0, yaw - PI / 4, 0]);
  A.add(new THREE.TorusGeometry(R + 0.02, 0.032, 8, 140), BR, -0.45, C, [PI / 2, 0, 0]);
  for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; A.add(new THREE.BoxGeometry(0.008, 0.01, k % 4 ? 0.04 : 0.08), '#ffe6a8', -0.8, [sin(a) * (R + 0.05), yc + 0.026, cos(a) * (R + 0.05)], [0, a, 0]); }
  KIT.movingPart(A, C, { axis: 'y', speed: 0.12 }, () => {
    A.add(new THREE.TorusGeometry(R - 0.07, 0.03, 6, 110), v => [mix('#8a6a2a', '#f0cc78', 0.5 + 0.4 * sin(atan2(v.x, v.z) * 24)), -0.6], 0, C, [PI / 2 - 0.41, yaw, 0]);
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, p = V3(cos(a) * (R - 0.07), 0, sin(a) * (R - 0.07)).applyAxisAngle(V3(1, 0, 0), -0.41).applyAxisAngle(V3(0, 1, 0), yaw); A.add(KIT.star5(0.028, 0.008, 5, 0.45), '#fff0c8', 1.4, [C[0] + p.x, C[1] + p.y, C[2] + p.z], [0, a, 0]); }
    // a tiny sun riding the ecliptic
    const p = V3(cos(1.1) * (R - 0.07), 0, sin(1.1) * (R - 0.07)).applyAxisAngle(V3(1, 0, 0), -0.41).applyAxisAngle(V3(0, 1, 0), yaw); A.add(new THREE.IcosahedronGeometry(0.045, 2), '#ffcf6a', 1.6, [p.x, yc + p.y, p.z]);
  });
  // two tropic rings, thin
  for (const sy of [-1, 1]) A.add(new THREE.TorusGeometry(R * 0.92, 0.008, 5, 96), BR, -0.3, [0, yc + sy * R * 0.39, 0], [PI / 2, 0, 0]);
  // arms from the base plate to the horizon ring
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + PI / 4; A.add(tube([V3(sin(a) * 0.5, 1.5, cos(a) * 0.5), V3(sin(a) * 0.8, 1.56, cos(a) * 0.8), V3(sin(a) * 1.05, 1.8, cos(a) * 1.05), V3(sin(a) * (R + 0.02), yc, cos(a) * (R + 0.02))], 0.02, 24, 6), DARKBR, -0.2); }
  // the pole through the top, with a star finial
  
}

// ------------------------------------------------------------------ the sand: dunes and drifts, glass shards
function dune(A, x, z, rx, rz, h, yaw = 0, y = 0) {
  const NR = 10, NA = 32, pos = [], idx = [], sd = x * 3.1 + z * 1.7;
  for (let i = 0; i <= NR; i++) for (let j = 0; j < NA; j++) {
    const q = i / NR, a = j / NA * TAU, wob = 1 + 0.16 * sin(a * 3 + sd) + 0.08 * sin(a * 5 + sd * 2), px = cos(a) * q * rx * wob, pz = sin(a) * q * rz * wob;
    const crest = 1 + 0.35 * sst(-0.2, 0.9, cos(a - 0.6)) * (1 - q);   // one side steeper, like a wind-built drift
    pos.push(px, i === NR ? -0.01 : h * pow(1 - q * q, 1.6) * crest * (1 + 0.15 * n3(px * 2 + sd, 0, pz * 2)), pz);
  }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * NA + j, b = i * NA + (j + 1) % NA, c = a + NA, d = b + NA; if (i === 0) { idx.push(a, d, c); } else idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  A.add(g.toNonIndexed(), v => mix(SAND[0], SAND[1], 0.5 + 0.22 * sin((v.x * 0.7 + v.z) * 24 + 3 * n3(v.x * 2, 0, v.z * 2)) * sst(0, 0.06, v.y) + 0.22 * n3(v.x * 3 + sd, v.y * 3, v.z * 3)), 0, [x, y, z], [0, yaw, 0]);
}
function shards(A, x, y, z, n = 5, s = 1, cols = ['#9ef0d8', '#b8d8ff', '#e8fff4'], lo = '#3a2e5a', glow = -0.35) {
  for (let k = 0; k < n; k++) {
    const h = (0.18 + A.R() * 0.42) * s * (k === 0 ? 1.5 : 1), a = A.R() * TAU, d = k === 0 ? 0 : 0.05 + A.R() * 0.12 * s;
    const g = warp(new THREE.OctahedronGeometry(1, 0), v => { v.x *= 0.05 * s * (1 + 0.4 * A.R()); v.z *= 0.04 * s; v.y = v.y > 0 ? v.y * h : v.y * 0.05; });
    const c = pick(A, cols); A.add(g, v => [mix(lo, c, 0.35 + 0.65 * sst(0, h, v.y)), glow], 0, [x + cos(a) * d, y, z + sin(a) * d], [(A.R() - 0.5) * 0.7, A.R() * 3, (A.R() - 0.5) * 0.7]);
  }
}

// ------------------------------------------------------------------ new pieces after Chris's painting
const RED = ['#3a0410', '#8c1226', '#b8243a'];
// a round brass-and-glass globe lantern: turned foot, a glowing glass globe held in two brass bands, a domed cap
// and finial. The flame inside is hidden by the glass but still hangs a candle light here.
function globeLantern(A, x, y, z, s = 1) {
  const r = 0.085 * s, gy = y + 0.075 * s + r * 0.92;
  A.add(lathe([[0.001, 0], [0.07 * s, 0], [0.075 * s, 0.014 * s], [0.05 * s, 0.03 * s], [0.032 * s, 0.05 * s], [0.06 * s, 0.068 * s], [0.045 * s, 0.08 * s], [0.001, 0.08 * s]], 16), BR, -0.3, [x, y, z]);
  A.add(new THREE.SphereGeometry(r, 18, 12), v => [mix('#c8641c', '#fff0c8', sst(-r, r * 0.9, v.y) * 0.8 + 0.2 * sst(r * 0.5, 0, hypot(v.x, v.z) - r * 0.6)), -1.5], 0, [x, gy, z]);
  A.add(new THREE.TorusGeometry(r * 1.01, 0.006 * s, 5, 24), BR, -0.35, [x, gy, z], [PI / 2, 0, 0]);
  A.add(new THREE.TorusGeometry(r * 1.01, 0.005 * s, 5, 24), BR, -0.35, [x, gy, z], [0, 0.6, 0]);
  A.add(new THREE.TorusGeometry(r * 1.01, 0.005 * s, 5, 24), BR, -0.35, [x, gy, z], [0, 0.6 + PI / 2, 0]);
  A.add(lathe([[0.001, 0], [0.05 * s, 0], [0.045 * s, 0.02 * s], [0.025 * s, 0.035 * s], [0.012 * s, 0.05 * s], [0.02 * s, 0.065 * s], [0.001, 0.09 * s]], 14), BR, -0.35, [x, gy + r * 0.88, z]);
  A.add(new THREE.TorusGeometry(0.014 * s, 0.003 * s, 4, 12), BR, -0.3, [x, gy + r * 0.88 + 0.1 * s, z]);
  A.add(KIT.wire([V3(x - r * 0.35, gy + r * 0.5, z + r * 0.86), V3(x - r * 0.5, gy + r * 0.1, z + r * 0.88), V3(x - r * 0.45, gy - r * 0.3, z + r * 0.86)], 0.0035 * s, '#fffaf0', 1.0, 6, 3), null);
  A.flames.push(KIT.flameGeo(x, gy - r * 0.2, z, 0.02));
  return [x, gy, z];
}
// a small block of the same rose stone, with a thin gold band
function stoneBlock(A, x, y, z, w, h, d = w, yaw = 0, seed = 1) {
  A.add(KIT.block(w, h, d, { bevel: 0.02, rough: 0.01, seed, seg: 0.07 }), v => mix(ROSE[0], ROSE[1], 0.62 + 0.2 * n3(v.x * 9 + seed, v.y * 9, v.z * 9)), 0, [x, y + h / 2, z], [0, yaw, 0]);
  A.add(new THREE.BoxGeometry(w + 0.004, 0.008, d + 0.004), GOLD, -0.6, [x, y + h - 0.03, z], [0, yaw, 0]);
  return y + h;
}
// a sheet F(u, v) -> V3 over a grid, double-sided (cloth)
function sheet(A, F, NU, NV, col, glow = 0) {
  const pos = [], idx = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const p = F(i / NU, j / NV); pos.push(p.x, p.y, p.z); }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  A.addThin(g.toNonIndexed(), col, glow);
}
const clothCol = (k = 18) => v => { const f = 0.5 + 0.5 * sin((v.x * 0.8 + v.z * 0.6) * k + 2 * n3(v.x * 3, v.y * 3, v.z * 3)); return mix(RED[0], mix(RED[1], RED[2], f * 0.6), 0.35 + 0.65 * f); };
// a deep red cloth swag hung from a to b: its top edge sags, its hem sags deeper; a gold hem and little brass bells
function swag(A, a, b, sag, drop, bells = 5) {
  const d = b.clone().sub(a), side = V3(-d.z, 0, d.x).normalize();
  const F = (u, v) => { const m = 4 * u * (1 - u), p = a.clone().lerp(b, u); p.y -= sag * m + drop * v * (0.35 + 0.65 * m);
    return p.add(side.clone().multiplyScalar((0.025 * sin(u * PI * 11) * (0.2 + v) + 0.06 * v * m))); };
  sheet(A, F, 40, 4, clothCol(22), 0.02);
  const hem = []; for (let i = 0; i <= 30; i++) hem.push(F(i / 30, 1).add(V3(0, -0.004, 0)));
  A.add(KIT.wire(hem, 0.005, '#d8aa4a', -0.5, 60, 4), null);
  for (let k = 0; k < bells; k++) { const p = F((k + 0.5) / bells, 1), L = 0.05 + 0.04 * (k % 2);
    A.add(KIT.wire([p, V3(p.x, p.y - L, p.z)], 0.0018, '#c89a40', -0.2, 2, 3), null);
    A.add(KIT.bellGeo(0.034), metalFn('#ecc060', '#6a4214'), -0.45, [p.x, p.y - L - 0.03, p.z]); }
  return F;
}
// the same red cloth hanging straight down from a pillar's cap to near the ground, bunched at the top
function drape(A, top, yaw, len, w = 0.3) {
  const ax = V3(cos(yaw), 0, -sin(yaw)), fw = V3(sin(yaw), 0, cos(yaw));
  sheet(A, (u, v) => { const y = top[1] - u * len, spread = w * (0.5 + 0.5 * u) * (v - 0.5), fold = 0.05 * sin(v * PI * 5 + u * 2) * (0.4 + u);
    return V3(top[0] + ax.x * spread + fw.x * (fold + 0.02 + 0.05 * u * u), y + 0.04 * sin(v * PI * 3) * (1 - u) * 0.5, top[2] + ax.z * spread + fw.z * (fold + 0.02 + 0.05 * u * u)); }, 20, 8, clothCol(26), 0.02);
}
// cloth laid on a step and spilling over its edges: path [[depth, y]...] along the face turned to angle `fa`, x0..x1 across
function laidCloth(A, fa, x0, x1, path) {
  const fw = V3(sin(fa), 0, cos(fa)), ac = V3(cos(fa), 0, -sin(fa));
  const L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const at = q => { const s2 = q * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < s2) i++; const u = (s2 - L[i - 1]) / (L[i] - L[i - 1] || 1); return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * u, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * u]; };
  sheet(A, (u, v) => { const [dd, y] = at(u), xx = x0 + (x1 - x0) * v, wr = 0.012 * sin(v * PI * 6 + u * 9) * sst(0.4, 1, u);
    return V3(fw.x * dd + ac.x * xx, y + 0.004 + max(0, wr), fw.z * dd + ac.z * xx); }, 30, 10,
    v => { const xx = v.x * ac.x + v.z * ac.z, e = min(abs(xx - x0), abs(xx - x1)); return e < 0.03 ? (e > 0.012 ? '#d8aa4a' : RED[1]) : clothCol(30)(v); }, 0.02);
}
// a big rolled scroll: dark blue paper, gold stars, brass end-knobs
function scroll(A, x, y, z, yaw, len = 0.46, r = 0.05) {
  A.add(new THREE.CylinderGeometry(r, r, len, 20), v => { const a = atan2(v.x, v.z); const st = n3(v.y * 60, a * 6, 1) > 0.78; return st ? ['#ffe6a0', 0.9] : [mix('#141c48', '#2a3a80', 0.5 + 0.5 * sin(a * 3)), 0.06]; }, 0, [x, y + r, z], [0, yaw, PI / 2]);
  const c = cos(yaw), sn = sin(yaw);
  for (const su of [-1, 1]) { const ex = x + su * (len / 2 + 0.012) * c, ez = z - su * (len / 2 + 0.012) * sn;
    A.add(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 10), BR, -0.3, [ex, y + r, ez], [0, yaw, PI / 2]);
    A.add(new THREE.SphereGeometry(0.022, 10, 8), BR, -0.35, [ex + su * 0.025 * c, y + r, ez - su * 0.025 * sn]); }
  A.add(new THREE.TorusGeometry(r + 0.002, 0.004, 4, 20), '#d8aa4a', -0.5, [x, y + r, z], [0, yaw + PI / 2, 0]);
}
// a loose brass astrolabe disc lying on a step, propped a little
function astroDisc(A, x, y, z, yaw, r = 0.13) {
  const rot = [-PI / 2 + 0.18, yaw, 0];
  A.add(new THREE.CylinderGeometry(r, r, 0.012, 36).rotateX(PI / 2), v => mix('#5a3a12', '#b88a40', 0.5 + 0.3 * n3(v.x * 40, v.y * 40, v.z * 40)), -0.25, [x, y + 0.02, z], rot);
  for (const [rr, t] of [[r, 0.008], [r * 0.78, 0.004], [r * 0.45, 0.004]]) A.add(new THREE.TorusGeometry(rr, t, 6, 36), BR, -0.5, [x, y + 0.024, z], rot);
  A.add(new THREE.BoxGeometry(r * 1.9, 0.012, 0.004), BR, -0.5, [x, y + 0.03, z], [-PI / 2 + 0.18, yaw, 0.7]);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; const p = V3(sin(a) * r * 0.62, cos(a) * r * 0.62, 0.006).applyEuler(new THREE.Euler(...rot)); A.add(new THREE.OctahedronGeometry(0.006, 0), '#ffe6a8', 0.9, [x + p.x, y + 0.024 + p.y, z + p.z]); }
}
// a shallow brass dish heaped with glowing sand
function sandDish(A, x, y, z, s = 1) {
  A.add(lathe([[0.001, 0], [0.05 * s, 0], [0.06 * s, 0.012 * s], [0.1 * s, 0.03 * s], [0.12 * s, 0.05 * s], [0.115 * s, 0.055 * s], [0.09 * s, 0.035 * s], [0.001, 0.03 * s]], 24), BR, -0.35, [x, y, z]);
  sandPile(A, x, y + 0.03 * s, z, 0.09 * s, 0.05 * s);
}
// a small desert shrub: twiggy dark stems with little purple flowers
function shrub(A, x, z, s = 1) {
  const R = A.R, n = 5 + ((R() * 4) | 0);
  for (let k = 0; k < n; k++) {
    const a = R() * TAU, h = (0.25 + R() * 0.35) * s, l = (0.12 + 0.2 * R()) * s, pts = [V3(x, -0.02, z), V3(x + cos(a) * l * 0.4, h * 0.5, z + sin(a) * l * 0.4), V3(x + cos(a) * l, h, z + sin(a) * l)];
    A.add(tube(pts, 0.008 * s, 6, 4), '#3a2a2e', 0);
    for (let j = 0; j < 7; j++) { const t = 0.4 + 0.6 * R(), q = pts[1].clone().lerp(pts[2], t).add(V3((R() - 0.5) * 0.1 * s, (R() - 0.3) * 0.08 * s, (R() - 0.5) * 0.1 * s));
      A.add(new THREE.OctahedronGeometry(0.014 * s * (0.7 + 0.6 * R()), 0), pick(A, ['#b85ad0', '#d88ae8', '#8a3ab0', '#f0b0f4']), 0.12, [q.x, q.y, q.z]); }
  }
}
const polar = (aDeg, r) => [sin(aDeg * DEG) * r, cos(aDeg * DEG) * r];

export function dress(A, M) {
  const fl = M.floorY, camAz = 18 * DEG, S0 = M.steps[0], S1 = M.steps[1], S2 = M.steps[2];
  const t0 = (S0.ap + S1.ap) / 2, t1 = (S1.ap + S2.ap) / 2;   // middle of the lowest and middle treads
  // ---------------------------------------------------------------- the hourglass and its armillary
  A.sec('hourglass');
  const { yc } = hourglass(A, M, camAz);
  armillary(A, yc, 30 * DEG);
  for (let k = 0; k < 50; k++) { const u = k / 50, a = u * TAU * 3.2 + A.R() * 0.4, r = 1.25 + 0.4 * A.R() + 0.2 * sin(u * 9), y = 1.5 + u * 2.1 + (A.R() - 0.5) * 0.2;
    A.add(new THREE.OctahedronGeometry(0.006 + 0.007 * A.R(), 0), A.R() < 0.75 ? '#ffc870' : '#e0c8ff', -(1.2 + A.R()), [sin(a) * r, y, cos(a) * r]); }

  // ---------------------------------------------------------------- the pillars: globe lamps on top, the red swags with bells
  A.sec('pillars');
  for (const [i, Pl] of M.pillars.entries()) {
    const sx = i ? 1 : -1, [lx, ly, lz] = Pl.lamp;
    globeLantern(A, lx, ly, lz, 2.0);
    const a = V3(...Pl.swag), b = V3(sx * 1.0, yc + 1.12 * 0.39 + 0.01, 0.26);
    swag(A, a, b, 0.36, 0.3, 6);
    drape(A, Pl.drape, Pl.yaw + (sx < 0 ? 0 : 0), 2.3, 0.26);
    // a few purple flowers creeping on the pillar's cap
    for (let k = 0; k < 6; k++) { const q = [lx + (A.R() - 0.5) * 0.5, ly - 0.08 - A.R() * 0.15, lz + 0.22 + A.R() * 0.08]; A.add(new THREE.OctahedronGeometry(0.016, 0), pick(A, ['#b85ad0', '#d88ae8', '#f0b0f4']), 0.15, q); }
  }

  // ---------------------------------------------------------------- the astrolabes on their stands, candles behind
  A.sec('astrolabes');
  for (const [x, y, z] of M.stands) astrolabe(A, x, y, z, -Math.sign(x) * 24 * DEG, 1.05);
  for (const sx of [-1, 1]) {
    candleCluster(A, ...((p) => [p[0] * (sx < 0 ? 1 : -1), fl, p[1]])(polar(-112, 1.32)), 4, KIT.WAX.plum, { spread: 0.1, hmin: 0.1, hmax: 0.3, r: 0.032, smoke: sx < 0 ? 1 : 0 });
  }

  // ---------------------------------------------------------------- the top floor: globe lanterns on blocks, flasks
  A.sec('floor');
  for (const sx of [-1, 1]) { const [x, z] = polar(sx * 40, 1.22), top = stoneBlock(A, x, fl, z, 0.2, 0.14, 0.2, sx * 0.4, 3 + sx); globeLantern(A, x, top, z, 1.15); }
  flask(A, 0.98, fl, 0.88, 'round', '#ffb040', 1.4); flask(A, 1.18, fl, 0.62, 'cone', '#ffc860', 0.9); flask(A, 0.78, fl, 1.08, 'vial', '#ffb040', 0.8);
  flask(A, 1.08, fl, 1.06, 'round', '#9a1024', 0.95);
  sandPile(A, 0.6, fl, 1.18, 0.07, 0.03);

  // ---------------------------------------------------------------- the middle and lowest treads
  A.sec('steps');
  // left: tall drip candles in two clusters, the ram skull lying on the lowest step with its dish of glowing sand
  { const [x, z] = polar(-38, t1); candleCluster(A, x, S1.y, z, 4, KIT.WAX.plum, { spread: 0.13, hmin: 0.12, hmax: 0.36, r: 0.036 }); }
  { const [x, z] = polar(-62, t1 + 0.02); candleCluster(A, x, S1.y, z, 3, KIT.WAX.lilac, { spread: 0.1, hmin: 0.1, hmax: 0.3, r: 0.034 }); }
  { const [x, z] = polar(-14, t1 + 0.04); candleCluster(A, x, S1.y, z, 3, KIT.WAX.plum, { spread: 0.08, hmin: 0.08, hmax: 0.2, r: 0.03 }); }
  { const [x, z] = polar(-36, t0 - 0.02); KIT.placeSkull(A, x, S0.y, z, 0.6, 0.75); }
  { const [x, z] = polar(-20, t0 + 0.05); sandDish(A, x, S0.y, z, 1.1); sandPile(A, x - 0.3, S0.y, z + 0.08, 0.06, 0.02); }
  // middle front: a loose brass astrolabe disc
  { const [x, z] = polar(6, t1 + 0.04); astroDisc(A, x, S1.y, z, -0.25, 0.13); }
  // right: the red cloth over the steps, the star map and the rolled scroll on it, flasks
  laidCloth(A, 36 * DEG, -0.3, 0.32, [[S2.ap + 0.06, S1.y + 0.002], [S1.ap - 0.01, S1.y + 0.002], [S1.ap + 0.025, S1.y - 0.04], [S1.ap + 0.03, S0.y + 0.002], [S0.ap - 0.02, S0.y + 0.002], [S0.ap + 0.02, S0.y - 0.06], [S0.ap + 0.03, S0.y - 0.24]]);
  { const fw = [sin(36 * DEG), cos(36 * DEG)], ac = [cos(36 * DEG), -sin(36 * DEG)], P = (d, u) => [fw[0] * d + ac[0] * u, fw[1] * d + ac[1] * u];
    { const [x, z] = P(t1 + 0.02, 0.02); scroll(A, x, S1.y + 0.006, z, 36 * DEG - 0.08, 0.5, 0.052); }
    { const [x, z] = P(t0 - 0.02, 0.0); starChart(A, x, S0.y + 0.006, z, 36 * DEG + 0.1); }
    { const [x, z] = P(t0, 0.46); flask(A, x, S0.y, z, 'round', '#ffb040', 1.0); }
    { const [x, z] = P(t1, -0.42); flask(A, x, S1.y, z, 'vial', '#ffc060', 0.9); flask(A, x + 0.1, S1.y, z + 0.06, 'cone', '#ffb040', 0.75); }
  }
  // globe lanterns on stone blocks at the platform's front corners and at the back, a flask beside one
  for (const a of [-70, 70, -128, 128]) { const [x, z] = polar(a, t0 + 0.02), top = stoneBlock(A, x, S0.y, z, 0.24, 0.22, 0.24, a * DEG, 9 + a); globeLantern(A, x, top, z, 1.35); }
  { const [x, z] = polar(-82, t0 + 0.02); flask(A, x, S0.y, z, 'round', '#ffb040', 0.9); }
  { const [x, z] = polar(84, t0); candleCluster(A, x, S0.y, z, 3, KIT.WAX.lilac, { spread: 0.08, hmin: 0.08, hmax: 0.22, r: 0.03 }); }
  for (const [a, rr] of [[-28, t0 + 0.1], [-52, t0 - 0.15], [30, t0 + 0.08], [12, t1 - 0.05]]) { const [x, z] = polar(a, rr); sandPile(A, x, a === 12 ? S1.y : S0.y, z, 0.05, 0.018); }

  // ---------------------------------------------------------------- the ground: flagstones, purple sand, shrubs and flowers
  A.sec('ground');
  for (let k = 0; k < 26; k++) {
    const a = (-80 + k * 160 / 25 + (A.R() - 0.5) * 4) * DEG, r = 3.05 + ((k * 7) % 3) * 0.42 + A.R() * 0.12, w = 0.34 + A.R() * 0.18, d = 0.3 + A.R() * 0.14;
    if (A.R() < 0.18) continue;
    A.add(KIT.block(w, 0.06, d, { bevel: 0.015, rough: 0.008, seed: k + 20, seg: 0.12 }), v => mix('#4e3040', '#9a6e7e', 0.5 + 0.25 * n3(v.x * 7 + k, 0, v.z * 7)), 0, [sin(a) * r, -0.012, cos(a) * r], [0, a + (A.R() - 0.5) * 0.3, 0]);
  }
  dune(A, -3.4, -1.6, 1.4, 0.9, 0.3, 0.4); dune(A, 3.5, -1.2, 1.2, 0.9, 0.26, -0.3); dune(A, 0.4, -3.6, 1.9, 0.8, 0.3, 0.1); dune(A, -3.8, 1.8, 0.9, 0.6, 0.16, 0.6); dune(A, 3.9, 2.0, 0.9, 0.6, 0.16, -0.6);
  for (const [a, r, s] of [[-62, 3.5, 1.2], [-100, 3.3, 1.0], [70, 3.6, 1.1], [105, 3.4, 1.3], [-140, 3.6, 1.2], [150, 3.7, 1.1], [-25, 4.3, 0.9], [30, 4.2, 0.8], [180, 3.9, 1.2]]) { const [x, z] = polar(a, r); shrub(A, x, z, s); }
  for (let k = 0; k < 9; k++) { const a = (k * 40 + 15) * DEG, r = 3.3 + A.R() * 1.2; A.add(KIT.rock(0.1 + A.R() * 0.12, 0.06 + A.R() * 0.07, 0.1 + A.R() * 0.1, k + 3), v => mix('#3e2636', '#9a6a80', 0.4 + 0.4 * n3(v.x * 8, v.y * 8, v.z * 8)), 0, [sin(a) * r, 0.02, cos(a) * r], [0, A.R() * 3, 0]); }
  for (let k = 0; k < 30; k++) { const a = A.R() * TAU, r = 2.95 + A.R() * 1.6; KIT.flower(A, sin(a) * r, 0, cos(a) * r, 0.05 + A.R() * 0.08, { col: pick(A, ['#c070e0', '#e0a0f0', '#a050c8', '#f4e8ff']), s: 0.8 + A.R() * 0.4 }); }
  // (no glass shards at the altar: in Chris's painting the crystal spires stand only far away on the horizon)
}
