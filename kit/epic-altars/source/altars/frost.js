// A07 · The Frostcrown Oracle (Frostcrown Peaks). Lonely and cold: pale blue candle flames, glittering ice, a cold white
// glow from the crown. The stone (bake/frost.js): a three-step dais, a flaring ten-sided oracle table, five tall frosted
// pillars. Here: the great spiky crown of icicles floating above, icicles hanging from the table and the pillars, snow
// drifted on the steps, ice candles, a hoarfrost bell on a silver yoke, a frost scythe laid across the top, an astrolabe
// bangle, frozen white flowers, ice crystals growing out of the snow, drifting snow, and one set of footprints leading in.
import { KIT, P, V3, THREE, tube, lathe, ell, warp, TAU, DEG, WAX, SILVER, metalFn, mix, n3, sst, candleCluster, dishCandle, R2, pick } from '../dress/common.js';
const { sin, cos, PI, hypot, abs, atan2, sqrt, min, max } = Math;

export const LOOK = {
  name: 'The Frostcrown Oracle', land: 'Frostcrown Peaks', mood: 'Lonely and cold', seed: 71,
  pal: { dark: '#24385c', light: '#cadcf2', metal: '#e8f0fa', moss: '#f4f9ff', glow: '#9ed2ff' },
  glowGain: 0.95, self: 0.24,
  candle: { color: '#94c4ff', n: 5, dist: 6, k: 0.42 },
  lights: [
    { p: [0, 4.2, 0], c: '#dcecff', i: 2.4, d: 7.5, flick: 0.04 },        // the crown's cold white glow
    { p: [0, 1.75, 0.1], c: '#86c0ff', i: 0.9, d: 3.8, flick: 0.06 },     // the frost scythe and bell on the table
  ],
  sky: { hemi: '#6a8cc8', hemiI: 0.62, ground: '#141a28', moon: '#c8dcff', moonI: 1.2, fog: '#2a3c5c', top: '#02050c', horizon: '#2a4268', grass: '#8ea6cc', grass2: '#7890b8', dayGrass: '#e4ecf6', dayGrass2: '#c4d2e6' },
  view: { target: [0, 2.05, 0], close: [5, 13, 10.6], far: [24, 16, 15.5], fov: 40 },
};

// ------------------------------------------------------------------ colours
const ICE = v => mix('#7eaedc', '#f0f8ff', 0.45 + 0.35 * n3(v.x * 20, v.y * 20, v.z * 20) + 0.2 * sin(v.y * 90));
const ICE_WAX = ['#5a88b8', '#e4f2ff'];
const snowFn = (v, n) => mix('#9cb2d0', '#f6faff', 0.35 + 0.65 * max(0, n.y) + 0.08 * n3(v.x * 30, v.y * 30, v.z * 30));
const frostWood = v => mix('#4a5664', '#b8c8d8', 0.4 + 0.3 * n3(v.x * 5, v.y * 40, v.z * 5) + 0.3 * sst(0.3, 0.8, n3(v.x * 30, v.y * 30, v.z * 30)));
const sparkle = (base, hi = '#ffffff') => v => { const k = n3(v.x * 140, v.y * 140, v.z * 140); return k > 0.55 ? [hi, 0.6] : [base(v), 0.05]; };

// ------------------------------------------------------------------ ice things
// an icicle hanging from (x, y, z): a tapering, slightly knobbled cone
function icicle(A, x, y, z, L, r, glow = 0.35) {
  const g = warp(new THREE.ConeGeometry(r, L, 6, 4).rotateX(PI), v => { const k = 1 + 0.18 * sin(v.y * 60 + x * 9); v.x *= k; v.z *= k; });
  A.add(g, ICE, glow, [x, y - L / 2, z]);
}
// a hexagonal ice crystal growing from (x, y, z), tilted by (ax, az)
function crystal(A, x, y, z, h, r, ax = 0, az = 0, glow = 0.4) {
  const g = new THREE.CylinderGeometry(r, r * 1.05, h, 6, 1); g.translate(0, h / 2, 0);
  const tip = new THREE.ConeGeometry(r, r * 2.2, 6); tip.translate(0, h + r * 1.1, 0);
  for (const q of [g, tip]) A.add(q, v => [mix('#6a9ad0', '#eaf6ff', 0.3 + 0.7 * v.y / (h + r * 2)), glow * (0.5 + 0.5 * v.y / (h + r * 2))], 0, [x, y, z], [ax, A.R() * TAU, az]);
}
function crystalCluster(A, x, y, z, n = 5, s = 1) {
  for (let k = 0; k < n; k++) { const a = A.R() * TAU, d = A.R() * 0.08 * s, h = (0.12 + 0.35 * A.R()) * s * (k ? 1 : 1.5); crystal(A, x + cos(a) * d, y - 0.02, z + sin(a) * d, h, (0.025 + 0.02 * A.R()) * s, cos(a) * (0.2 + 0.4 * A.R()) * (k ? 1 : 0.2), sin(a) * (0.2 + 0.4 * A.R()) * (k ? 1 : 0.2)); }
}
// a drift of snow: a soft flattened mound, its long axis along `yaw`
function drift(A, x, y, z, L, H, W, yaw = 0, o = {}) {
  const g = new THREE.PlaneGeometry(2, 2, 18, 12).rotateX(-PI / 2), p = g.attributes.position, sd = x * 3.7 + z * 1.3, edge = o.edge || '#7f96bf';
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), w = p.getZ(i), r = hypot(u, w * (1 + 0.25 * n3(u * 2 + sd, 1, 2))) * (1 + 0.18 * n3(u * 1.6 + sd, w * 1.6, 5));
    let f = Math.pow(max(0, 1 - r * r), 1.6) * (1 + (o.lean || 0) * w) * (0.85 + 0.25 * n3(u * 2.5, w * 2.5 + sd, 9));
    p.setXYZ(i, u * L, r > 1 ? -0.012 : H * max(0, f) - (o.edge ? 0 : H * 0.12), w * W);
  }
  g.computeVertexNormals();
  A.add(g, (v, n) => mix(edge, mix('#b8cae4', '#f2f7ff', max(0, n.y) * 0.8 + 0.2), sst(0, H * 0.35, v.y)), 0.03, [x, y, z], [0, yaw, 0]);
}
// a frozen white flower: the kit's flower in white, rimed, with a few ice beads
function frozenFlower(A, x, y, z, h, s = 1) {
  KIT.flower(A, x, y, z, h, { col: pick(A, ['#f4f8ff', '#e4eeff', '#dce8f8']), s: s * (1 + A.R() * 0.4) });
  for (let k = 0; k < 2; k++) A.add(new THREE.OctahedronGeometry(0.008 * s, 0), '#eaf6ff', 0.6, [x + (A.R() - 0.5) * 0.05, y + h * (0.3 + 0.6 * A.R()), z + (A.R() - 0.5) * 0.05]);
}
function frozenPatch(A, x, y, z, n, r, s = 1) { for (let k = 0; k < n; k++) { const a = A.R() * TAU, d = r * sqrt(A.R()); frozenFlower(A, x + cos(a) * d, y, z + sin(a) * d, 0.06 + 0.12 * A.R(), s); } }
// a scythe blade as flat sheets in the local x-y plane (heel h, tip t, bulge b), then placed by matrix M
function bladeGeos(h, t, b, w) {
  const N = 26, pts = [], nrm = [], C = [(h[0] + t[0]) / 2, (h[1] + t[1]) / 2], dx = t[0] - h[0], dy = t[1] - h[1], L = hypot(dx, dy), px = -dy / L, py = dx / L, K = [C[0] + px * b * 2, C[1] + py * b * 2];
  for (let i = 0; i <= N; i++) { const u = i / N, a = (1 - u) * (1 - u), bb = 2 * u * (1 - u), c = u * u; pts.push([a * h[0] + bb * K[0] + c * t[0], a * h[1] + bb * K[1] + c * t[1]]);
    const tx = 2 * (1 - u) * (K[0] - h[0]) + 2 * u * (t[0] - K[0]), ty = 2 * (1 - u) * (K[1] - h[1]) + 2 * u * (t[1] - K[1]), tl = hypot(tx, ty); nrm.push([-ty / tl, tx / tl]); }
  const strip = (f0, f1) => { const pos = [];
    for (let i = 0; i < N; i++) { const q = [i, i + 1].map(j => { const ww = w * Math.pow(1 - j / N, 0.75) + 0.003, p = pts[j], n = nrm[j]; return [[p[0] + n[0] * ww * f0, p[1] + n[1] * ww * f0], [p[0] + n[0] * ww * f1, p[1] + n[1] * ww * f1]]; });
      const [a0, a1] = q[0], [b0, b1] = q[1]; pos.push(a0[0], a0[1], 0, b0[0], b0[1], 0, b1[0], b1[1], 0, a0[0], a0[1], 0, b1[0], b1[1], 0, a1[0], a1[1], 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };
  return { back: strip(0.3, -0.35), edge: strip(-0.35, -0.8) };
}

export function dress(A, M) {
  const top = M.topY, fl = M.floorY, S = M.steps;
  // ---------------------------------------------------------------- the crown of icicles, floating above
  A.sec('crown');
  { const cy = 4.45, R = 1.2, s0 = A.solid.length, t0 = A.thin.length;
    A.add(new THREE.TorusGeometry(R, 0.055, 8, 80), sparkle(ICE), 0, [0, cy, 0], [PI / 2, 0, 0]);
    A.add(new THREE.TorusGeometry(R + 0.07, 0.018, 5, 80), metalFn(SILVER, '#5a6478', 40), -0.6, [0, cy + 0.06, 0], [PI / 2, 0, 0]);
    A.add(new THREE.TorusGeometry(R - 0.07, 0.018, 5, 80), metalFn(SILVER, '#5a6478', 40), -0.6, [0, cy - 0.06, 0], [PI / 2, 0, 0]);
    // tall spikes up, like a crown's points: ten great ones and smaller between
    for (let k = 0; k < 30; k++) {
      const a = k / 30 * TAU, big = k % 3 === 0, h = big ? 0.75 + 0.2 * A.R() : 0.25 + 0.25 * A.R(), r = big ? 0.07 : 0.04, x = sin(a) * R, z = cos(a) * R;
      const g = warp(new THREE.ConeGeometry(r, h, 6, 3), v => { const q = 1 + 0.12 * sin(v.y * 40 + k); v.x *= q; v.z *= q; });
      A.add(g, v => [mix('#8ab8e8', '#ffffff', 0.35 + 0.65 * sst(-h / 2, h / 2, v.y)), 0.5 + 0.7 * sst(-h / 2, h / 2, v.y)], 0, [x, cy + h / 2 + 0.03, z], [(A.R() - 0.5) * 0.15 + sin(0) * 0, 0, 0]);
    }
    // icicles hanging down, long and many
    for (let k = 0; k < 44; k++) { const a = (k + A.R() * 0.6) / 44 * TAU, rr = R + (A.R() - 0.5) * 0.08; icicle(A, sin(a) * rr, cy - 0.03, cos(a) * rr, 0.18 + 0.55 * A.R() * A.R() + (k % 4 === 0 ? 0.35 : 0), 0.02 + 0.02 * A.R(), 0.45); }
    // shards and motes of ice turning round it
    for (let k = 0; k < 26; k++) { const a = A.R() * TAU, rr = R * (0.55 + 0.75 * A.R()), y = cy + (A.R() - 0.5) * 0.9; A.add(new THREE.OctahedronGeometry(0.02 + 0.035 * A.R(), 0), '#e4f2ff', 0.9, [sin(a) * rr, y, cos(a) * rr], [A.R() * 3, A.R() * 3, 0], [0.6, 1.6, 0.6]); }
    // a heart of light at its middle: a faceted ice star
    A.add(new THREE.IcosahedronGeometry(0.13, 0), '#f4faff', 1.6, [0, cy + 0.02, 0]);
    for (let k = 0; k < 6; k++) { const g = new THREE.ConeGeometry(0.035, 0.36, 5); A.add(g, '#dff0ff', 1.1, [0, cy + 0.02, 0], [k < 2 ? 0 : PI / 2, 0, k * PI / 3 + (k < 2 ? k * PI : 0)]); }
    // the whole crown hangs a little askew, as if it had stopped turning
    const tilt = new THREE.Matrix4().makeTranslation(0, cy, 0).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.09, 0.2, -0.06))).multiply(new THREE.Matrix4().makeTranslation(0, -cy, 0));
    for (const g of A.solid.slice(s0)) g.applyMatrix4(tilt); for (const g of A.thin.slice(t0)) g.applyMatrix4(tilt);
  }

  // ---------------------------------------------------------------- on the table
  A.sec('table');
  // the frost scythe laid across the top: a pale rimed snath, a blade of ice
  { const y = top + 0.02, Mx = new THREE.Matrix4().makeRotationX(-PI / 2), Mr = new THREE.Matrix4().makeRotationY(0.35), Mt = new THREE.Matrix4().makeTranslation(0, y + 0.004, 0.05), Mall = Mt.multiply(Mr).multiply(Mx);
    const sn = [V3(-0.82, y + 0.02, 0.0), V3(-0.3, y + 0.03, 0.04), V3(0.25, y + 0.03, 0.03), V3(0.72, y + 0.03, -0.04)].map(p => p.applyMatrix4(new THREE.Matrix4().makeRotationY(0.35)).add(V3(0, 0, 0.05)));
    A.add(tube(sn, 0.019, 30, 6), frostWood, 0);
    for (const u of [0.35, 0.7]) { const p = new THREE.CatmullRomCurve3(sn).getPointAt(u); A.add(tube([p, V3(p.x - 0.02, p.y + 0.06, p.z + 0.07), V3(p.x - 0.03, p.y + 0.1, p.z + 0.13)], 0.012, 4, 5), frostWood, 0); }
    const bl = bladeGeos([0.72, 0.04], [-0.1, 0.42], -0.12, 0.13);
    bl.back.applyMatrix4(Mall); bl.edge.applyMatrix4(Mall);
    A.addThin(bl.back, v => mix('#122e58', '#3a78c0', 0.45 + 0.45 * n3(v.x * 25, v.y * 25, v.z * 25)), 0.25);
    A.addThin(bl.edge, v => mix('#8ad0ff', '#e8f8ff', 0.5 + 0.5 * n3(v.x * 40, 2, v.z * 40)), 1.1);
    const ferr = sn[3]; A.add(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 8), metalFn(SILVER, '#4a5468', 50), -0.4, [ferr.x, ferr.y, ferr.z], [0, 0, PI / 2]);
  }
  // the hoarfrost bell, hung from a silver yoke at the back of the table
  { const bz = -0.52, yh = top + 0.72, mf = metalFn(SILVER, '#4a5468', 50);
    for (const sd of [-1, 1]) { A.add(lathe([[0.04, 0], [0.045, 0.02], [0.018, 0.04], [0.014, 0.68], [0.022, 0.7], [0.001, 0.72]], 10), mf, -0.3, [sd * 0.24, top, bz]); }
    A.add(tube([V3(-0.26, yh - 0.03, bz), V3(0, yh + 0.06, bz), V3(0.26, yh - 0.03, bz)], 0.012, 12, 6), mf, -0.4);
    A.add(new THREE.TorusGeometry(0.025, 0.006, 4, 12), mf, -0.3, [0, yh + 0.02, bz]);
    const g = KIT.bellGeo(0.22); A.add(g, sparkle(v => mix('#4e6a98', '#e0ecfa', 0.4 + 0.4 * sin(v.y * 40) * 0.5 + 0.3 * n3(v.x * 30, v.y * 30, v.z * 30))), 0, [0, yh - 0.29, bz]);
    A.add(new THREE.SphereGeometry(0.034, 10, 8), '#dfefff', 0.6, [0, yh - 0.3, bz]);
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; icicle(A, sin(a) * 0.13, yh - 0.295, bz + cos(a) * 0.13, 0.04 + 0.1 * A.R(), 0.007, 0.5); }
  }
  // the astrolabe bangle: a silver band, its rings set at angles, a blue stone
  { const x = 0.48, z = 0.42, y = top + 0.012, mf = metalFn('#dfe6f2', '#4a5468', 70);
    A.add(new THREE.TorusGeometry(0.075, 0.012, 8, 40), mf, -0.5, [x, y + 0.01, z], [PI / 2, 0, 0], [1, 1, 0.8]);
    A.add(new THREE.TorusGeometry(0.06, 0.004, 5, 36), mf, -0.6, [x, y + 0.035, z], [PI / 2 - 0.6, 0.4, 0]);
    A.add(new THREE.TorusGeometry(0.05, 0.004, 5, 36), mf, -0.6, [x, y + 0.035, z], [PI / 2 + 0.7, -0.3, 0.4]);
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; A.add(new THREE.BoxGeometry(0.004, 0.022, 0.004), mf, -0.4, [x + cos(a) * 0.082, y + 0.012, z + sin(a) * 0.082]); }
    A.add(new THREE.OctahedronGeometry(0.016, 0), '#4ab0ff', 0.9, [x, y + 0.035, z]); }
  // frozen white flowers in a silver cup, a few laid on the stone
  { const x = -0.5, z = -0.1; A.add(lathe([[0.001, 0], [0.05, 0], [0.055, 0.01], [0.02, 0.03], [0.015, 0.09], [0.06, 0.13], [0.07, 0.17], [0.062, 0.17], [0.001, 0.13]], 20), metalFn(SILVER, '#4a5468', 60), -0.4, [x, top, z]);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; frozenFlower(A, x + cos(a) * 0.03, top + 0.14, z + sin(a) * 0.03, 0.06 + 0.1 * A.R(), 1.3); } }
  for (const [x, z, a] of [[-0.25, 0.55, 0.4], [0.12, 0.66, -0.9], [-0.68, 0.3, 2]]) { KIT.flower(A, x, top + 0.01, z, 0.0, { col: '#f0f6ff', s: 1.6, tilt: 1.2 }); A.soup.quad(V3(x, top + 0.006, z), V3(x + cos(a) * 0.08, top + 0.006, z + sin(a) * 0.08), V3(x + cos(a) * 0.16, top + 0.007, z + sin(a) * 0.16), V3(x + cos(a) * 0.08 + 0.004, top + 0.006, z + sin(a) * 0.08), '#5a7a6a'); }
  // ice candles burning blue
  candleCluster(A, -0.62, top, -0.42, 4, ICE_WAX, { spread: 0.11, hmin: 0.08, hmax: 0.34, smoke: 1.6 });
  candleCluster(A, 0.66, top, -0.3, 3, [ICE_WAX, WAX.bone], { spread: 0.09, hmin: 0.07, hmax: 0.26 });
  candleCluster(A, 0.05, top, 0.68, 2, ICE_WAX, { spread: 0.05, hmin: 0.05, hmax: 0.12 });
  // snow lying at the table's corners, icicles hanging from its rim
  for (let k = 0; k < 10; k++) { const an = (18 + 36 * k) * DEG, R = 0.98; if (k % 2 === 0) drift(A, sin(an) * R * 0.84, top, cos(an) * R * 0.84, 0.16, 0.035, 0.1, an, { edge: '#a8bcd8' });
    for (let j = 0; j < 4; j++) { const b = an + (j / 4 - 0.4) * 36 * DEG, fi = Math.round(b / (36 * DEG)), rr = 0.985 * R * cos(PI / 10) / cos(b - fi * 36 * DEG); icicle(A, sin(b) * rr, top - 0.12, cos(b) * rr, 0.05 + 0.16 * A.R() * A.R(), 0.01 + 0.008 * A.R(), 0.3); } }

  // ---------------------------------------------------------------- the dais: snow drifted on the steps, candles, crystals
  A.sec('dais');
  // drifts lie against each riser, deepest at the back
  for (let i = 0; i < 2; i++) {
    const Ro = S[i].R, Ri = S[i + 1].R, y = S[i].y, mid = (Ro * cos(PI / 10) + Ri * cos(PI / 10)) / 2;
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU + A.R() * 0.2, back = 0.5 + 0.5 * -cos(a); if (A.R() < 0.25 * (1 - back)) continue; const r = Ri * cos(PI / 10) + 0.12 + 0.05 * A.R();
      drift(A, sin(a) * r, y, cos(a) * r, 0.32 + 0.22 * A.R(), 0.03 + 0.06 * back, 0.13 + 0.04 * A.R(), a, { lean: -0.6, edge: '#9cb0cc' }); }
    void mid;
  }
  // snow at the table's foot, rime on the top step
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.2; drift(A, sin(a) * 1.0, fl, cos(a) * 1.0, 0.3, 0.05, 0.14, a, { lean: -0.6, edge: '#9cb0cc' }); }
  // ice candles on the steps
  for (let k = -5; k <= 5; k++) { if (A.R() < 0.2) continue; const a = k * 12 * DEG + (A.R() - 0.5) * 0.06, r = S[0].R * cos(PI / 10) - 0.18; dishCandle(A, sin(a) * r, S[0].y, cos(a) * r, 0.05 + A.R() * 0.09, A.R() < 0.6 ? ICE_WAX : WAX.bone, SILVER); }
  for (const k of [0, 9, 4, 5]) { const [sx, cz] = M.corners[k], r = S[2].R - 0.25; candleCluster(A, sx * r, fl, cz * r, 3, ICE_WAX, { spread: 0.08, hmin: 0.07, hmax: 0.3 }); }
  for (const k of [1, 8]) { const [sx, cz] = M.corners[k], r = S[1].R - 0.18; crystalCluster(A, sx * r, S[1].y, cz * r, 5, 0.9); frozenPatch(A, sx * r * 0.95, S[1].y, cz * r * 0.95 + 0.1, 4, 0.08, 0.9); }
  // an astrolabe on its stand at the back of the top step, rimed over
  P.TOUCH.astrolabes(A, [[0.0, fl, -1.12, 0.3]]);
  // ---------------------------------------------------------------- the pillars: snow caps, icicles, snow at their feet
  A.sec('pillars');
  for (const [x, y, z, a] of M.pillars) {
    drift(A, x, y + 0.005, z, 0.36, 0.08, 0.36, A.R(), { edge: '#c8d6ea' });
    const ar = a * DEG, R = 0.35;
    for (let k = 0; k < 14; k++) { const b = k / 14 * TAU + A.R() * 0.2, rr = R * 0.95; icicle(A, x + sin(b) * rr, y - 0.11, z + cos(b) * rr, 0.08 + 0.32 * A.R() * A.R(), 0.012 + 0.01 * A.R(), 0.35); }
    drift(A, x * 1.02, S[0].y, z * 1.02, 0.5, 0.09, 0.36, ar, { edge: '#9cb0cc' });
    crystalCluster(A, x * 1.12, 0, z * 1.12, 4, 1.0);
    // a small ice candle in the snow at the foot of each
    const fx = x * 0.84, fz = z * 0.84; KIT.candle(A, fx, S[0].y, fz, 0.1 + 0.08 * A.R(), 0.024, ICE_WAX, { drips: 4 });
    void ar;
  }

  // ---------------------------------------------------------------- the snowfield round it
  A.sec('ground');
  // drifts and rimed rocks
  for (const [a, r, L] of [[40, 3.4, 0.7], [-35, 3.6, 0.8], [100, 3.3, 0.9], [-100, 3.5, 0.9], [150, 3.6, 1.1], [-160, 3.4, 1.0], [200, 4.6, 1.2], [70, 4.8, 0.9], [-70, 5.0, 1.0]]) drift(A, sin(a * DEG) * r, 0, cos(a * DEG) * r, L * 1.5, 0.14 + 0.08 * A.R(), L * 0.7, a * DEG + (A.R() - 0.5) * 0.6);
  for (const [a, r, s] of [[125, 3.9, 0.5], [-130, 4.2, 0.6], [60, 4.3, 0.35], [-60, 3.8, 0.3]]) { const x = sin(a * DEG) * r, z = cos(a * DEG) * r;
    A.add(KIT.rock(s, s * 0.6, s * 0.8, a), (v, n) => n.y > 0.45 ? mix('#c8d8ec', '#f4f8ff', n.y) : mix('#2a3448', '#6a7890', 0.5 + 0.5 * n3(v.x * 4, v.y * 4, v.z * 4)), 0, [x, s * 0.3, z]);
    crystalCluster(A, x + 0.4, 0, z + 0.2, 3, 0.8); }
  // frozen flowers poking out of the snow, and grey frozen grass
  for (let k = 0; k < 18; k++) { const a = A.R() * TAU, d = 3.1 + 2.0 * sqrt(A.R()); frozenPatch(A, sin(a) * d, 0, cos(a) * d, 2 + ((A.R() * 3) | 0), 0.12, 1.0); }
  for (let k = 0; k < 700; k++) { const a = A.R() * TAU, d = 3.0 + 3.0 * sqrt(A.R()), x = sin(a) * d, z = cos(a) * d, h = 0.05 + 0.12 * A.R(), lx = (A.R() - 0.5) * 0.05; A.soup.tri(V3(x - 0.004, 0, z), V3(x + 0.004, 0, z), V3(x + lx, h, z + lx), mix('#4a5a6a', '#a8b8c8', A.R())); }
  // one set of footprints, coming in from the dark and up to the steps
  for (let k = 0; k < 18; k++) { const u = k / 17, x = 0.35 + 1.6 * sin(u * 1.3 + 0.4) * (1 - u) + (k % 2 ? 0.1 : -0.1), z = 3.05 + u * 4.4 - 0.0, yaw = -0.25 * (1 - u);
    A.addThin(new THREE.CircleGeometry(0.07, 10).scale(0.75, 1.3, 1), '#56688a', 0, [x, 0.004, z], [-PI / 2, 0, yaw]); }
  // snow drifting through the air, glittering
  for (let k = 0; k < 420; k++) { const a = A.R() * TAU, d = 0.6 + 4.6 * sqrt(A.R()), x = sin(a) * d, z = cos(a) * d, y = 0.3 + 4.8 * A.R(), s = 0.006 + 0.01 * A.R();
    A.soup.tri(V3(x - s, y, z), V3(x + s, y + s * 0.3, z + s * 0.4), V3(x, y + s * 1.4, z - s * 0.3), '#f4faff', 0.45 + 0.5 * A.R()); }
}
