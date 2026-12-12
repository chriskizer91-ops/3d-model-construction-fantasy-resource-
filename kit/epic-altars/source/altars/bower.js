// A01 · The Lovers' Bower (Home Isle). Romantic: warm candlelight and brass lanterns under a violet night, a pink star
// in a gold-rimmed heart held up by two stone hands. After Chris's painting.
// The stone (bake/bower.js): wet flagstones, a wide low ten-sided marble table trimmed in gold with the great star on
// top, one round arch on two pillars, two forearms along its crown whose hands close round a heart.
// Here: a heart-shaped galaxy jar with a gold lid, two gold goblets, a sealed letter tied in red ribbon, one big red
// rose with a lilac sprig, lilac drip candles with wax running over the table's edge, petals; Kore's red-and-gold rope
// swagged across the arch and tied in a lovers' knot with brass bells; round brass lanterns; heavy purple wisteria on
// the arch's shoulders, red roses, lilac and small white star flowers round about.
import { KIT, P, V3, THREE, lathe, ell, TAU, DEG, WAX, GOLD, BRASS, mix, metalFn, candleCluster, rose, roseLeaves, roseBush, wisteria, petals, flowerRing, goblet, letter, vine, R2, pick } from '../dress/common.js';
const { sin, cos, PI, hypot, atan2, sqrt } = Math;

export const LOOK = {
  name: "The Lovers' Bower", land: 'Home Isle', mood: 'Romantic', seed: 11,
  pals: [
    { dark: '#3a1c36', light: '#cc96ba', metal: '#e4b45a', moss: '#5a6a40', glow: '#ff8cc8' },   // the table: rose-lilac marble
    { dark: '#46343f', light: '#dcc6cf', metal: '#e4b45a', moss: '#56663c', glow: '#ff6cb8' },   // the arch, the hands, the heart
    { dark: '#221c2a', light: '#8c7e94', metal: '#c8a050', moss: '#3e4a2c', glow: '#ffb0d0' },   // the wet flagstones
  ],
  glowGain: 1.0, self: 0.17, wet: 0.35,
  candle: { color: '#ffc2a0', n: 5, dist: 6, k: 0.42 },
  lights: [
    { p: [0, 3.84, -0.2], c: '#ff7cc8', i: 1.0, d: 3.2 },          // the star in the heart
    { p: [0.28, 1.25, 0.05], c: '#d890ff', i: 0.7, d: 2.6 },       // the galaxy jar
    { p: [-1.98, 2.3, -0.62], c: '#ffbf70', i: 1.0, d: 4, flick: 0.1 },   // the hanging lanterns
    { p: [1.98, 2.55, -0.62], c: '#ffbf70', i: 1.0, d: 4, flick: 0.1 },
  ],
  sky: { hemi: '#54408c', ground: '#221a2c', moon: '#c8b8ff', fog: '#3a2650', top: '#0c0820', horizon: '#56346c', grass: '#2a3424', grass2: '#46304e' },
  view: { target: [0, 1.72, -0.1], close: [3, 16, 7.4], far: [22, 17, 12.5], fov: 40 },
};

// ------------------------------------------------------------------ pieces of this altar's own
const LIL = mix(WAX.lilac[0], WAX.lilac[1], 0.62), LILP = mix(WAX.lilac[1], '#f4c8e4', 0.35);
// a heart-shaped glass jar full of stars, a gold collar and domed lid rising from its notch; s 1 = 30 cm across
function heartJar(A, x, y, z, s = 1) {
  const sh = new THREE.Shape(), k = 0.3 * s / 34, N = 64, pt = a => [16 * sin(a) ** 3 * k, (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) * k];
  for (let i = 0; i <= N; i++) { const [hx, hy] = pt(i / N * TAU); if (i === 0) sh.moveTo(hx, hy); else sh.lineTo(hx, hy); }
  const dep = 0.1 * s, g = new THREE.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: true, bevelThickness: 0.06 * s, bevelSize: 0.035 * s, bevelSegments: 6, curveSegments: 6 });
  g.translate(0, 0, -dep / 2); g.computeBoundingBox(); const lift = -g.boundingBox.min.y + 0.012 * s, cy = y + lift; g.translate(x, cy, z);
  A.galaxy(g, [x, cy + 0.01 * s, z], 0.16 * s);
  const mf = metalFn(GOLD, '#6a4010', 90);
  // a gold band round the heart's edge, a little cradle under its point
  const rim = []; for (let i = 0; i <= N; i++) { const [hx, hy] = pt(i / N * TAU); rim.push(V3(x + hx * 1.12, cy + hy * 1.12, z)); }
  A.add(KIT.wire(rim, 0.007 * s, GOLD, -0.5, 120, 5), null);
  A.add(lathe([[0.001, 0], [0.045 * s, 0], [0.05 * s, 0.008 * s], [0.03 * s, 0.018 * s], [0.02 * s, 0.03 * s], [0.001, 0.03 * s]], 20), mf, -0.3, [x, y, z]);
  // the collar and lid in the notch
  const ny = cy + 6.5 * k; s *= 1.15;
  A.add(lathe([[0.001, 0], [0.034 * s, 0], [0.04 * s, 0.012 * s], [0.03 * s, 0.03 * s], [0.042 * s, 0.038 * s], [0.05 * s, 0.05 * s], [0.046 * s, 0.07 * s], [0.03 * s, 0.09 * s], [0.012 * s, 0.1 * s], [0.016 * s, 0.11 * s], [0.012 * s, 0.125 * s], [0.001, 0.13 * s]], 24), mf, -0.35, [x, ny, z]);
  A.add(new THREE.TorusGeometry(0.046 * s, 0.006 * s, 6, 24).rotateX(PI / 2), mf, -0.4, [x, ny + 0.05 * s, z]);
  return [x, cy, z];
}
// a twisted rope of two strands (red and gold) along points
function rope(A, pts, r = 0.009, cols = ['#a8142a', '#e0b050'], seg = 120, turns = 30) {
  const c = new THREE.CatmullRomCurve3(pts), L = c.getLength(), n = seg;
  for (let k = 0; k < 2; k++) {
    const q = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, p = c.getPointAt(u), t = c.getTangentAt(u), a = V3(0, 0, 1).cross(t).normalize(), b = t.clone().cross(a), ph = u * turns * L + k * PI;
      q.push(p.clone().addScaledVector(a, cos(ph) * r * 0.85).addScaledVector(b, sin(ph) * r * 0.85));
    }
    A.add(KIT.wire(q, r * 0.75, cols[k], k ? -0.45 : 0.08, n, 5), null);
  }
}
// a brass bell on a short cord from p
function bell(A, p, L = 0.1, s = 0.045) {
  A.add(KIT.wire([p, V3(p.x, p.y - L, p.z)], 0.003, '#a8142a', 0.05, 3, 3), null);
  A.add(KIT.bellGeo(s), metalFn('#e8be62', '#6a4214'), -0.3, [p.x, p.y - L - s * 1.15, p.z]);
}
// a red tassel hanging from p
function tassel(A, p, L = 0.12) {
  A.add(new THREE.SphereGeometry(0.016, 8, 6), metalFn(GOLD), -0.3, [p.x, p.y - 0.016, p.z]);
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; A.add(KIT.wire([V3(p.x, p.y - 0.03, p.z), V3(p.x + cos(a) * 0.02, p.y - L, p.z + sin(a) * 0.02)], 0.003, '#a01428', 0.06, 2, 3), null); }
}
// a round brass lantern hanging on a chain from `top`: a glowing glass ball in a cage of brass bands
function hangLantern(A, top, drop = 0.4, s = 1) {
  const r = 0.1 * s, c = V3(top.x, top.y - drop - r - 0.05 * s, top.z), mf = metalFn(BRASS, '#5a3a10', 70);
  A.add(KIT.wire([top, V3(c.x, c.y + r + 0.05 * s, c.z)], 0.003, '#6a5020', -0.1, 4, 3), null);
  A.add(new THREE.TorusGeometry(0.016 * s, 0.004 * s, 5, 12), mf, -0.2, [c.x, c.y + r + 0.07 * s, c.z]);
  A.add(lathe([[0.001, 0.07 * s], [0.02 * s, 0.065 * s], [0.035 * s, 0.045 * s], [0.06 * s, 0.03 * s], [0.07 * s, 0.012 * s], [0.06 * s, 0], [0.001, 0]], 16), mf, -0.3, [c.x, c.y + r * 0.82, c.z]);
  A.add(lathe([[0.001, 0], [0.05 * s, 0.03 * s], [0.06 * s, 0.045 * s], [0.001, 0.05 * s]], 16), mf, -0.3, [c.x, c.y - r * 0.98 - 0.02 * s, c.z]);
  A.add(new THREE.ConeGeometry(0.012 * s, 0.05 * s, 8).rotateX(PI), mf, -0.3, [c.x, c.y - r - 0.05 * s, c.z]);
  for (let k = 0; k < 4; k++) A.add(new THREE.TorusGeometry(r * 1.02, 0.0045 * s, 5, 28), mf, -0.3, [c.x, c.y, c.z], [0, k * PI / 4, 0]);
  A.add(new THREE.TorusGeometry(r * 1.02, 0.005 * s, 5, 28).rotateX(PI / 2), mf, -0.3, [c.x, c.y, c.z]);
  A.add(new THREE.IcosahedronGeometry(r * 0.92, 2), '#ffd28a', 1.5, [c.x, c.y, c.z]);
  return c;
}
// lilac wax running from a candle's foot over the table's edge and down the side (side k faces 36k degrees from +z)
function waxSpill(A, M, k, off, n = 4, col = LIL) {
  const a = k * 36 * DEG, nx = sin(a), nz = cos(a), tx = cos(a), tz = -sin(a), ap = M.topAp, y = M.topY;
  const px = nx * ap + tx * off, pz = M.tz + nz * ap + tz * off;
  A.add(ell(0.09, 0.008, 0.06, 14, 6), col, 0.05, [px - nx * 0.05, y + 0.002, pz - nz * 0.05], [0, a, 0]);    // the pool on top
  A.add(ell(0.075, 0.016, 0.014, 12, 6), col, 0.05, [px + nx * 0.004, y - 0.004, pz + nz * 0.004], [0, a, 0]); // the roll over the edge
  for (let i = 0; i < n; i++) { const d = (i / (n - 1 || 1) - 0.5) * 0.12 + (A.R() - 0.5) * 0.02, L = 0.05 + A.R() * 0.2, w = 0.009 + A.R() * 0.006;
    A.add(ell(w, L / 2, w * 0.7, 8, 8), col, 0.05, [px + tx * d + nx * 0.007, y - L / 2 + 0.004, pz + tz * d + nz * 0.007], [0, a, 0]);
    A.add(ell(w * 1.2, w * 1.2, w, 8, 6), col, 0.05, [px + tx * d + nx * 0.008, y - L + 0.006, pz + tz * d + nz * 0.008]); }
}
// a sprig of lilac lying on a surface, from p0 to p1 (florets on a tapering cone)
function lilacSprig(A, p0, p1, r = 0.045, n = 70) {
  const cols = ['#c9a6e8', '#b48ed8', '#e2ccf4', '#9a72c8'];
  A.add(KIT.wire([p0.clone().lerp(p1, -0.35), p0], 0.004, '#3a4a2a', 0, 4, 3), null);
  for (let i = 0; i < n; i++) { const u = sqrt(A.R()), a = A.R() * TAU, rr = r * (1 - u * 0.8) * (0.6 + 0.5 * A.R()), p = p0.clone().lerp(p1, u);
    A.add(new THREE.OctahedronGeometry(0.011 * (1.1 - 0.4 * u), 0), pick(A, cols), 0.14, [p.x + cos(a) * rr * 0.3, p.y + r * 0.6 + sin(a) * rr * 0.6, p.z + cos(a) * rr], [A.R() * 3, A.R() * 3, 0], [1, 0.6, 1]); }
}
// a big red rose lying on its side, with its stem and leaves
function layRose(A, x, y, z, yaw, s = 2.4) {
  rose(A, x, y + 0.018 * s, z, s, ['#6a0618', '#d0304c'], 0.1);
  const e = V3(x + cos(yaw) * 0.3, y + 0.012, z - sin(yaw) * 0.3);
  A.add(KIT.wire([V3(x, y + 0.02, z), V3((x + e.x) / 2, y + 0.016, (z + e.z) / 2 + 0.02), e], 0.006, '#2e4420', 0, 12, 4), null);
  roseLeaves(A, x + cos(yaw) * 0.1, y + 0.02, z - sin(yaw) * 0.1, 1.9, 4);
  roseLeaves(A, x + cos(yaw) * 0.2, y + 0.016, z - sin(yaw) * 0.2, 1.5, 2);
}

export function dress(A, M) {
  const top = M.topY, tz = M.tz, ar = M.arbor, H = M.heart, zF = ar.z + ar.d / 2, T = (x, z) => [x, z + tz];
  // ---------------------------------------------------------------- on the table
  A.sec('table');
  { const [x, z] = T(0.26, -0.42); heartJar(A, x, top, z, 1.55); }
  { const [x, z] = T(-0.6, -0.22); goblet(A, x, top + 0.004, z, 1.85, GOLD, { wine: '#4a0614', gem: '#c8203a' }); }
  { const [x, z] = T(0.82, -0.3); goblet(A, x, top + 0.004, z, 1.85, GOLD, { wine: '#4a0614', gem: '#c8203a' }); }
  { const [x, z] = T(0.6, 0.42); letter(A, x, top + 0.002, z, -0.28, { w: 0.34, d: 0.22, ribbon: '#a8102c' }); }
  { const [x, z] = T(-0.66, 0.45); layRose(A, x, top, z, -0.35, 3.2); lilacSprig(A, V3(x + 0.16, top + 0.004, z + 0.02), V3(x + 0.38, top + 0.004, z + 0.12)); }
  // lilac drip candles: two bunches at the back, singles on the corners, two of them spilling over the edge
  { const [x, z] = T(-0.3, -0.66); candleCluster(A, x, top, z, 3, [WAX.lilac, [LIL, LILP]], { spread: 0.14, hmin: 0.12, hmax: 0.42, r: 0.056, smoke: 2.0 }); }
  { const [x, z] = T(0.66, -0.66); candleCluster(A, x, top, z, 3, [WAX.lilac, [LIL, LILP]], { spread: 0.13, hmin: 0.1, hmax: 0.34, r: 0.054 }); }
  { const [x, z] = T(-1.02, -0.02); KIT.candle(A, x, top, z, 0.24, 0.056, WAX.lilac, { drips: 7 }); }
  { const [x, z] = T(-0.72, 0.9); KIT.candle(A, x, top, z, 0.16, 0.058, [LIL, LILP], { drips: 8 }); waxSpill(A, M, -1, -0.12, 5); }
  { const [x, z] = T(1.08, 0.36); KIT.candle(A, x, top, z, 0.2, 0.056, WAX.lilac, { drips: 8 }); waxSpill(A, M, 2, 0.05, 4); }
  waxSpill(A, M, 4, -0.2, 3, LILP);
  petals(A, 0, top, tz, 1.25, 70, ['#b8142e', '#d83a5a', '#e8708c'], (x, z) => hypot(x, z - tz) < M.topAp - 0.06);

  // ---------------------------------------------------------------- the heart at the crown: its gold rim and pink star
  A.sec('crown');
  { const k = H.s / 34, rim = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU, x = 16 * sin(a) ** 3, y = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2; rim.push(V3(x * k * 0.9, H.y + y * k * 0.9, H.zF + 0.008)); }
    A.add(KIT.wire(rim, 0.013, GOLD, -0.6, 128, 6), null);
    A.add(KIT.star5(0.135, 0.03, 8, 0.4), '#ff9ad4', 2.2, [0, H.y - 0.01, H.zF + 0.012]);
    A.add(KIT.star5(0.2, 0.004, 8, 0.25), '#c83c98', 0.5, [0, H.y - 0.01, H.zF + 0.006]);
    A.add(new THREE.IcosahedronGeometry(0.035, 2), '#ffe0f0', 2.5, [0, H.y - 0.01, H.zF + 0.035]); }

  // ---------------------------------------------------------------- the arch: rope and lovers' knot, bells, lanterns, wisteria
  A.sec('arbor');
  const pts = M.archPts, out = M.archOut, inner = u => { const th = PI - u * PI / 2; return [ar.span * cos(th), ar.spring + ar.span * sin(th)]; };
  // Kore's red-and-gold rope from two brass rings under the arch, swagged down to a lovers' knot in the middle
  const ringU = 0.6, [rx, ry] = inner(ringU), rz = ar.z + 0.06, kY = ry - 0.5;
  for (const sx of [-1, 1]) {
    const rp = V3(sx * (Math.abs(rx) - 0.02), ry, rz);
    A.add(new THREE.TorusGeometry(0.05, 0.008, 6, 20), metalFn(GOLD), -0.35, [rp.x, ry - 0.05, rz]);
    const sw = []; for (let i = 0; i <= 10; i++) { const u = i / 10; sw.push(V3(rp.x * (1 - u) + sx * 0.1 * u, (ry - 0.09) * (1 - u) + kY * u - 0.14 * sin(u * PI), rz + 0.02 * u)); }
    rope(A, sw, 0.016);
    // a short drop at the ring, with a tassel and a bell
    rope(A, [V3(rp.x, ry - 0.09, rz), V3(rp.x - sx * 0.01, ry - 0.2, rz + 0.01), V3(rp.x - sx * 0.02, ry - 0.3, rz + 0.02)], 0.008, undefined, 30, 40);
    tassel(A, V3(rp.x - sx * 0.02, ry - 0.3, rz + 0.02), 0.13);
    bell(A, V3(rp.x + sx * 0.08, ry - 0.1, rz + 0.03), 0.14, 0.045);
    // the outer swag, looping from the ring out round the arch's shoulder
    const o = [V3(rp.x, ry - 0.07, rz + 0.1)]; for (let i = 1; i <= 8; i++) { const u = i / 8, [ox, oy] = inner(ringU - 0.32 * u); o.push(V3(sx * Math.abs(ox) * 0.98, oy - 0.25 * sin(u * PI), rz + 0.12)); }
    rope(A, o, 0.008, ['#a8142a', '#e0b050'], 90, 34);
  }
  // the lovers' knot: two rope rings through each other, two bells below it
  for (const sx of [-1, 1]) { const q = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU; q.push(V3(sx * 0.05 + cos(a) * 0.085, kY + sin(a) * 0.07, rz + 0.04 + sx * sin(a) * 0.03)); } rope(A, q, 0.015, sx < 0 ? ['#a8142a', '#e0b050'] : ['#e0b050', '#a8142a'], 70, 40); }
  bell(A, V3(-0.05, kY - 0.07, rz + 0.04), 0.13, 0.055);
  bell(A, V3(0.06, kY - 0.07, rz + 0.04), 0.2, 0.05);
  // round brass lanterns hanging from iron hooks on the arch's shoulders
  for (const [sx, u, drop] of [[-1, 0.28, 0.32], [1, 0.4, 0.22]]) {
    const [ox, oy] = out[Math.round(u * 20)], hx = sx * (Math.abs(ox) + 0.22), hk = V3(hx, oy + 0.06, ar.z);
    A.add(KIT.wire([V3(sx * Math.abs(ox) * 0.98, oy - 0.04, ar.z), V3(sx * (Math.abs(ox) + 0.12), oy + 0.1, ar.z), hk], 0.008, '#2a2230', 0, 10, 4), null);
    hangLantern(A, hk, drop, 1.25);
  }
  { const [ox, oy] = out[6], hk = V3(-Math.abs(ox) - 0.5, oy + 0.12, ar.z + 0.1); hangLantern(A, hk, 0.5, 1.05); A.add(KIT.wire([V3(-Math.abs(ox) * 0.99, oy, ar.z), V3(-Math.abs(ox) - 0.25, oy + 0.18, ar.z + 0.05), hk], 0.012, '#3a2c26', 0, 10, 4), null); }
  // heavy purple wisteria spilling over the arch's shoulders, front and back, and down inside
  const WC = [['#dcc4f2', '#9c6cd4', '#5c2c9a'], ['#d0b4ee', '#8a5ac8', '#4e2288'], ['#e4d0f6', '#a87ad8', '#6a3aaa']];
  for (const sx of [-1, 1]) {
    for (let i = 4; i <= 17; i++) {
      const u = i / 20, [ox, oy] = out[i], heavy = Math.exp(-(((u - (sx < 0 ? 0.45 : 0.5)) / 0.2) ** 2)), n = 1 + Math.round(2.6 * heavy + A.R());
      for (let k = 0; k < n; k++) {
        const side = A.R() < 0.75 ? 1 : -1, x = sx * (Math.abs(ox) + 0.04 + A.R() * 0.12), zz = ar.z + side * (ar.d / 2 + 0.02) * (0.4 + 0.6 * A.R()), len = 0.25 + (0.35 + 0.75 * heavy) * (0.5 + 0.6 * A.R());
        wisteria(A, V3(x, oy - 0.02, zz), len, 1.5 + 0.5 * heavy, pick(A, WC), 0.14);
      }
      // the heavy drape over the arch's face on its shoulders
      if (i >= 5 && i <= 14) { const [mx, my] = pts[i]; for (let k = 0; k < 1 + Math.round(2.2 * heavy); k++) wisteria(A, V3(sx * (Math.abs(mx) + (A.R() - 0.3) * 0.22), my + 0.1 + A.R() * 0.06, zF + 0.05 + A.R() * 0.06), 0.25 + 0.75 * heavy * (0.5 + 0.6 * A.R()), 1.8 + 0.4 * A.R(), pick(A, WC), 0.14); }
      if (i >= 8 && i <= 15 && A.R() < 0.7) { const [ix, iy] = inner(u); wisteria(A, V3(sx * Math.abs(ix) * 0.98, iy - 0.02, ar.z + (A.R() - 0.3) * 0.25), 0.2 + 0.4 * A.R() * heavy, 1.4, pick(A, WC), 0.14); }
    }
    for (let i = 5; i <= 15; i++) { const [ox, oy] = out[i], u = i / 20, heavy = Math.exp(-(((u - 0.48) / 0.2) ** 2));
      for (let k = 0; k < 26 * heavy + 6; k++) { const a = A.R() * TAU, rr = 0.06 + 0.16 * A.R(), c = V3(sx * (Math.abs(ox) + 0.02 + A.R() * 0.1), oy + 0.02 + rr * 0.5 * sin(a), ar.z + cos(a) * (ar.d / 2 + 0.06) * A.R() * 1.2), L = 0.07 + 0.05 * A.R(), b = A.R() * TAU, e = V3(c.x + cos(b) * L, c.y + (A.R() - 0.6) * L, c.z + sin(b) * L), m = c.clone().lerp(e, 0.5), w = 0.025;
        A.soup.quad(c, V3(m.x - sin(b) * w, m.y + 0.01, m.z + cos(b) * w), e, V3(m.x + sin(b) * w, m.y - 0.01, m.z - cos(b) * w), mix('#2c4424', '#6a8a40', A.R())); } }
    // a leafy wisteria vine along the arch's top and down the pillar
    const vp = [V3(sx * (ar.x + 0.24), 0.02, ar.z + 0.3), V3(sx * (ar.x + 0.2), 0.7, zF + 0.04), V3(sx * (ar.x + 0.24), 1.4, zF + 0.02), V3(sx * (ar.x + 0.3), ar.capY + 0.1, zF)];
    for (let i = 2; i < 17; i += 2) vp.push(V3(sx * Math.abs(out[i][0]) * 1.01, out[i][1] + 0.02, ar.z + (i % 4 ? 0.12 : -0.08)));
    vine(A, vp, 0.022, 160, sx > 0 ? 3 : 5);
    // red roses climbing the pillar
    KIT.briar(A, [V3(sx * (ar.x - 0.22), 0.0, zF + 0.06), V3(sx * (ar.x - 0.24), 0.8, zF + 0.04), V3(sx * (ar.x - 0.2), 1.5, zF + 0.05), V3(sx * (ar.x - 0.1), 2.0, zF + 0.04)], 0.016, 6, sx > 0 ? 2 : 4);
    for (let k = 0; k < 5; k++) rose(A, sx * (ar.x - 0.2 + (A.R() - 0.5) * 0.12), 0.5 + k * 0.32 + A.R() * 0.1, zF + 0.08, 1.4 + A.R() * 0.5, ['#7a0a1e', '#d0304c']);
  }

  // ---------------------------------------------------------------- round the table: flagstones and garden
  A.sec('ground');
  petals(A, 0, M.floorY, 1.0, 2.6, 90, ['#b8142e', '#d83a5a', '#e8708c'], (x, z) => hypot(x, z - tz) > M.topAp + 0.08);
  const WF = ['#f6f2ff', '#ece4fa', '#fff8f0', '#e8d8f4'];
  flowerRing(A, 3.0, 4.8, 60, WF);
  for (const [x, z, s] of [[-2.0, 1.5, 0.9], [2.1, 1.4, 0.9], [-2.5, 0.4, 1], [2.6, 0.2, 1]]) KIT.flower(A, x, M.floorY, z, 0.12, { col: pick(A, WF), s });
  // deep red rose bushes either side and lilac behind and in front
  const RED = [['#6a0618', '#c8203e'], ['#7a0a1e', '#d8304c'], ['#8a0e2a', '#e05070']];
  for (const [x, z, s] of [[-2.9, -0.4, 2.0], [-3.2, 0.9, 1.8], [2.95, -0.6, 1.9], [3.3, 0.7, 1.7], [-2.4, -1.6, 1.6], [2.5, -1.7, 1.6], [-2.6, -0.9, 1.7], [2.7, -1.1, 1.7]]) roseBush(A, x, 0, z, s, RED);
  for (const [x, z, s] of [[-3.4, -1.4, 1.5], [3.4, -1.3, 1.5], [-1.3, -2.4, 1.4], [1.4, -2.5, 1.4], [-3.6, 0.2, 1.1], [3.7, 0.1, 1.1]]) P.lilacBush(A, x, 0, z, s);
  // low beds of small lilac and white star flowers at the front corners
  for (const [cx, cz] of [[-2.6, 2.2], [2.7, 2.1], [-3.3, 1.3], [3.4, 1.2]]) for (let k = 0; k < 14; k++) { const a = A.R() * TAU, d = 0.45 * sqrt(A.R()); KIT.flower(A, cx + cos(a) * d, 0, cz + sin(a) * d, 0.1 + A.R() * 0.15, { col: pick(A, k % 3 ? WF : ['#c9a6e8', '#b48ed8']), s: 1 + A.R() * 0.5 }); }
  for (const [x, z] of [[-2.7, -2.4], [2.8, -2.3]]) P.lantern(A, x, 0, z, 1.4, BRASS);
  for (let k = 0; k < 4; k++) { const a = (k * 90 + 45) * DEG; KIT.fern(A, sin(a) * 3.3, 0, cos(a) * 3.3 - 0.3, 0.8); }
}
