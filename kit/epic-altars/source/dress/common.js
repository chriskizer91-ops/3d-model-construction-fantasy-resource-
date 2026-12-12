// Small things shared by the ten epic altars, built with the altar kit (src/altars.js) so they share its look and its
// candle, smoke and galaxy shaders. Every function takes A (the Build being filled) first; positions are metres.
import * as THREE from 'three';
import { KIT } from '../../altars.js';
import { V3, tube, lathe, ell, warp } from '../../kit.js';
import * as P from '../../altars2/props.js';
export { KIT, P, THREE, V3, tube, lathe, ell, warp };

const { sin, cos, PI, abs, min, max, hypot, atan2, sqrt } = Math;
export const TAU = PI * 2, DEG = PI / 180;
export const { mix, n3, sst, IRON, GOLD, BRASS, SILVER, WAX, LEAF, MOSS, CAP } = KIT;
// a metal that catches the light in bands (as the game's brass does); lo is its dark
export const metalFn = (metal, lo = '#4a3014', f = 60) => v => mix(lo, metal, 0.55 + 0.35 * sin(v.y * f + v.x * 20));
export const R2 = (A, a, b) => a + (b - a) * A.R();
export const pick = (A, list) => list[(A.R() * list.length) | 0];

// ------------------------------------------------------------------ candles
// a bunch of n candles round (x, z) on a surface at y: heights hmin..hmax, the tallest towards the middle
export function candleCluster(A, x, y, z, n = 5, wax = WAX.lilac, o = {}) {
  const spread = o.spread ?? 0.12, hmin = o.hmin ?? 0.08, hmax = o.hmax ?? 0.3, rr = o.r ?? 0.026, out = [];
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + A.R() * 0.6, d = k === 0 ? 0 : spread * sqrt(k / n) * (0.8 + 0.3 * A.R()), t = 1 - d / (spread * 1.1 + 1e-6);
    const h = hmin + (hmax - hmin) * (0.35 + 0.65 * t) * (0.75 + 0.35 * A.R()), r = rr * (0.8 + 0.5 * A.R()) * (0.8 + 0.5 * h / hmax);
    out.push(KIT.candle(A, x + cos(a) * d, y, z + sin(a) * d, h, r, Array.isArray(wax[0]) ? pick(A, wax) : wax, { drips: 3 + ((A.R() * 6) | 0), smoke: o.smoke && k === 0 ? o.smoke : 0 }));
  }
  return out;
}
// a candle in a small dish (for steps and ledges)
export function dishCandle(A, x, y, z, h = 0.1, wax = WAX.bone, metal = BRASS) {
  A.add(lathe([[0.001, 0], [0.05, 0], [0.058, 0.012], [0.052, 0.016], [0.035, 0.008], [0.001, 0.008]], 16), metalFn(metal), -0.15, [x, y, z]);
  return KIT.candle(A, x, y + 0.008, z, h, 0.022, wax, { drips: 4 });
}
// a floating candle on a little wax disc (for water)
export function floatCandle(A, x, y, z, h = 0.05, wax = WAX.bone) {
  A.add(ell(0.045, 0.012, 0.045, 12, 6), mix(wax[0], wax[1], 0.6), 0, [x, y, z]);
  return KIT.candle(A, x, y + 0.006, z, h, 0.02, wax, { drips: 2 });
}

// ------------------------------------------------------------------ flowers
// a rose: a bud and curled petals in rings. col: [deep, pale]
export function rose(A, x, y, z, s = 1, col = ['#8a0e2a', '#e8587a'], glow = 0.08) {
  const c0 = col[0], c1 = col[1];
  A.add(ell(0.018 * s, 0.024 * s, 0.018 * s, 10, 8), c0, glow, [x, y + 0.02 * s, z]);
  for (let ring = 0; ring < 3; ring++) {
    const np = 4 + ring, rr = (0.012 + ring * 0.012) * s, h = (0.03 - ring * 0.006) * s, ph = A.R() * TAU;
    for (let k = 0; k < np; k++) {
      const a = ph + k / np * TAU, g = new THREE.SphereGeometry(1, 8, 6, 0, PI, 0, PI).scale(0.02 * s * (1 + ring * 0.35), h, 0.006 * s);
      A.add(g, mix(c0, c1, 0.25 + ring * 0.3), glow, [x + cos(a) * rr, y + 0.018 * s, z + sin(a) * rr], [-0.25 - ring * 0.35, -a + PI / 2, 0]);
    }
  }
}
export function roseLeaves(A, x, y, z, s = 1, n = 4) {
  for (let k = 0; k < n; k++) { const a = A.R() * TAU, L = 0.06 * s, p = V3(x, y, z), e = V3(x + cos(a) * L, y - 0.01 * s, z + sin(a) * L), sx = -sin(a) * 0.022 * s, sz = cos(a) * 0.022 * s, m = p.clone().lerp(e, 0.5);
    A.soup.quad(p, V3(m.x + sx, m.y + 0.008 * s, m.z + sz), e, V3(m.x - sx, m.y + 0.008 * s, m.z - sz), mix(LEAF[0], LEAF[1], A.R() * 0.6)); }
}
// a little rose bush: stems with roses and leaves
export function roseBush(A, x, y, z, s = 1, cols = [['#8a0e2a', '#e8587a'], ['#b02a52', '#f4a6c0'], ['#d86a90', '#fbd8e4']]) {
  const n = 4 + ((A.R() * 3) | 0);
  for (let k = 0; k < n; k++) {
    const a = A.R() * TAU, h = (0.25 + A.R() * 0.35) * s, lx = cos(a) * (0.05 + 0.12 * A.R()) * s, lz = sin(a) * (0.05 + 0.12 * A.R()) * s;
    const pts = [V3(x, y - 0.02, z), V3(x + lx * 0.5, y + h * 0.55, z + lz * 0.5), V3(x + lx, y + h, z + lz)];
    KIT.bough(A, pts, u => 0.008 * s * (1 - u * 0.6), k + 9, 8, 4, { pal: ['#24301c', '#4a5a30', '#6a7a40'] });
    rose(A, pts[2].x, pts[2].y, pts[2].z, s * (0.8 + A.R() * 0.5), pick(A, cols));
    roseLeaves(A, pts[1].x, pts[1].y, pts[1].z, s, 3);
  }
}
// a hanging spray of wisteria from point `top`: florets on a drooping cone, pale at the top and deep at the tip
export function wisteria(A, top, len = 0.5, s = 1, cols = ['#e8d8f8', '#b892e0', '#7a52b8'], glow = 0.12) {
  const n = (40 * len / 0.5) | 0, sway = (A.R() - 0.5) * 0.08;
  for (let i = 0; i < n; i++) {
    const u = i / n, a = A.R() * TAU, rr = (0.055 * (1 - u) * (0.6 + 0.4 * sin(u * PI + 0.3)) + 0.008) * s * (0.6 + 0.5 * A.R());
    const p = V3(top.x + cos(a) * rr + sway * u * u, top.y - u * len, top.z + sin(a) * rr);
    A.add(new THREE.OctahedronGeometry(0.012 * s * (1.1 - 0.5 * u) * (0.7 + 0.5 * A.R()), 0), u < 0.5 ? mix(cols[0], cols[1], u * 2) : mix(cols[1], cols[2], (u - 0.5) * 2), glow, [p.x, p.y, p.z], [A.R() * 3, A.R() * 3, 0], [1, 0.6, 1]);
  }
  A.add(KIT.wire([top, V3(top.x, top.y - len * 0.6, top.z)], 0.0025, '#3a4a2a', 0, 4, 3), null);
}
// petals scattered on a surface at y round (cx, cz) within r
export function petals(A, cx, y, cz, r, n = 30, cols = ['#d83a64', '#f08aa8', '#fbd0dc'], keep = null) {
  for (let k = 0; k < n; k++) {
    const a = A.R() * TAU, d = r * sqrt(A.R()), x = cx + cos(a) * d, z = cz + sin(a) * d; if (keep && !keep(x, z)) continue;
    const g = new THREE.CircleGeometry(0.018 + 0.01 * A.R(), 7, 0, PI * 1.3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.006 * hypot(p.getX(i), p.getY(i)) / 0.02);
    g.computeVertexNormals(); A.addThin(g, pick(A, cols), 0.05, [x, y + 0.003, z], [-PI / 2 + (A.R() - 0.5) * 0.4, A.R() * TAU, 0]);
  }
}
// a ring of small flowers on the ground round the altar, kept outside `r0`
export function flowerRing(A, r0, r1, n, cols, keep = null) {
  for (let i = 0; i < n; i++) { const a = A.R() * TAU, d = r0 + (r1 - r0) * sqrt(A.R()), x = cos(a) * d, z = sin(a) * d; if (keep && !keep(x, z)) continue;
    KIT.flower(A, x, 0, z, 0.08 + A.R() * 0.18, { col: pick(A, cols), s: 0.9 + A.R() * 0.6 }); }
}

// ------------------------------------------------------------------ vessels and table things
// a footed goblet, its foot at (x, y, z); s 1 = about 19 cm tall. lean: tip it (radians) towards yaw
export function goblet(A, x, y, z, s = 1, metal = GOLD, o = {}) {
  const P_ = l => l.map(([a, b]) => [a * s, b * s]), mf = metalFn(metal, o.lo || '#5a3410', 90), rot = [o.lean || 0, o.yaw || 0, 0];
  A.add(lathe(P_([[0.001, 0], [0.042, 0], [0.045, 0.006], [0.02, 0.016], [0.009, 0.03], [0.008, 0.08], [0.012, 0.09], [0.008, 0.1], [0.03, 0.11], [0.045, 0.14], [0.05, 0.19], [0.046, 0.19], [0.041, 0.145], [0.025, 0.118], [0.001, 0.115]]), 24), mf, -0.25, [x, y, z], rot);
  if (o.wine) A.add(new THREE.CircleGeometry(0.043 * s, 20).rotateX(-PI / 2).translate(0, 0.165 * s, 0), o.wine, 0.15, [x, y, z], rot);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; A.add(new THREE.OctahedronGeometry(0.006 * s, 0), o.gem || '#c8203a', 0.4, [x + cos(a) * 0.036 * s, y + 0.155 * s, z + sin(a) * 0.036 * s]); }
}
// a folded letter on a surface, sealed with red wax and tied with a ribbon
export function letter(A, x, y, z, yaw = 0, o = {}) {
  const w = o.w ?? 0.16, d = o.d ?? 0.11, paper = o.paper || '#efe2c8', rib = o.ribbon || '#a8102c';
  const g = new THREE.PlaneGeometry(w, d, 6, 4).rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.004 * sin(p.getX(i) * 30) + 0.002 * (A.R() - 0.5));
  A.addThin(g, v => [mix(paper, '#c8b48a', 0.3 * sst(w * 0.3, w * 0.5, abs(v.x))), 0.05], 0, [x, y + 0.004, z], [0, yaw, 0]);
  A.add(new THREE.BoxGeometry(w * 1.04, 0.003, 0.012), rib, 0.06, [x, y + 0.008, z], [0, yaw, 0]);
  A.add(new THREE.BoxGeometry(0.012, 0.003, d * 1.04), rib, 0.06, [x, y + 0.008, z], [0, yaw, 0]);
  A.add(new THREE.CylinderGeometry(0.016, 0.017, 0.006, 14), '#8a0a1e', 0.1, [x, y + 0.012, z]);
  A.add(KIT.wire([V3(x, y + 0.01, z), V3(x + cos(yaw) * 0.05, y + 0.005, z - sin(yaw) * 0.05 + 0.04), V3(x + cos(yaw) * 0.1, y + 0.002, z - sin(yaw) * 0.1 + 0.05)], 0.003, rib, 0.06, 8, 3), null);
}
// a heart in glass full of stars (the galaxy shader), standing on a small gold foot; s 1 = about 30 cm across
export function heartGalaxy(A, x, y, z, s = 1, foot = GOLD) {
  const sh = new THREE.Shape(), k = 0.3 * s / 34, N = 60;
  for (let i = 0; i <= N; i++) { const a = i / N * TAU, hx = 16 * sin(a) ** 3, hy = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a); if (i === 0) sh.moveTo(hx * k, hy * k); else sh.lineTo(hx * k, hy * k); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.07 * s, bevelEnabled: true, bevelThickness: 0.03 * s, bevelSize: 0.025 * s, bevelSegments: 4, curveSegments: 4 });
  g.translate(0, 0, -0.035 * s); g.computeBoundingBox(); const lift = -g.boundingBox.min.y + 0.05 * s; g.translate(x, y + lift, z);
  A.galaxy(g, [x, y + lift + 0.02 * s, z], 0.17 * s);
  A.add(lathe([[0.001, 0], [0.07 * s, 0], [0.075 * s, 0.012 * s], [0.03 * s, 0.03 * s], [0.02 * s, 0.05 * s], [0.035 * s, 0.06 * s], [0.001, 0.062 * s]], 24), metalFn(foot), -0.3, [x, y, z]);
  // a thin gold rim round the heart's edge
  const rim = []; for (let i = 0; i <= N; i++) { const a = i / N * TAU, hx = 16 * sin(a) ** 3, hy = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a); rim.push(V3(x + hx * k * 1.08, y + lift + hy * k * 1.08, z)); }
  A.add(KIT.wire(rim, 0.006 * s, foot, -0.5, 120, 5), null);
  return y + lift;
}
// two interlinked rings, tied with red and gold thread (a lover's knot), lying on a surface
export function loversKnot(A, x, y, z, s = 1, metal = BRASS) {
  const mf = metalFn(metal, '#5a3a10', 80);
  A.add(new THREE.TorusGeometry(0.05 * s, 0.007 * s, 8, 32), mf, -0.3, [x - 0.03 * s, y + 0.045 * s, z], [0.3, 0.4, 0]);
  A.add(new THREE.TorusGeometry(0.05 * s, 0.007 * s, 8, 32), mf, -0.3, [x + 0.03 * s, y + 0.045 * s, z], [0.3, 0.4 + PI / 2, 0]);
  for (const [c, off] of [['#a8182c', 0], ['#d8aa4a', 1]]) { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, a = u * TAU * 2 + off; pts.push(V3(x + (u - 0.5) * 0.2 * s + 0.01 * cos(a), y + 0.008 + 0.012 * s * (1 + sin(a)), z + 0.02 * s * sin(a * 1.5))); } A.add(KIT.wire(pts, 0.0028, c, off ? -0.4 : 0.1, 60, 3), null); }
}
// a glass orb lantern hanging on a wire from `top`, a small warm light inside it (as a glowing ball)
export function hangingOrb(A, top, drop = 0.3, r = 0.04, col = '#ffc8e0', metal = BRASS) {
  const b = V3(top.x, top.y - drop, top.z);
  A.add(KIT.wire([top, b], 0.0018, metal, -0.2, 3, 3), null);
  A.add(lathe([[0.001, 0.018], [0.016, 0.018], [0.014, 0.008], [0.001, 0]], 10), metalFn(metal), -0.3, [b.x, b.y - 0.018, b.z]);
  A.add(new THREE.IcosahedronGeometry(r, 2), col, 1.4, [b.x, b.y - 0.018 - r, b.z]);
  return [b.x, b.y - 0.018 - r, b.z];
}
// a lantern standing on the ground or a step (the game's brass lantern on its iron post), as in props.js
export const lantern = (A, x, y, z, s = 1, metal = BRASS) => P.lantern(A, x, y, z, s, metal);
// a winding vine along points, with leaves
export function vine(A, pts, r = 0.012, leaves = 30, seed = 1, cols = LEAF) {
  const g = KIT.bough(A, pts, u => r * (1 - u * 0.5), seed, 40, 5, { pal: ['#2a3420', '#4e5a34', '#6e7a48'], ridges: 2 });
  KIT.leavesAlong(A, g.userData.curve, leaves, 0.07, cols); return g.userData.curve;
}
