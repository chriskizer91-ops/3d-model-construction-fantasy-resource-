// A03 · The Bell of Vows (the Heartwood, tender and solemn), after Chris's painting: an OPEN six-sided Gothic gazebo
// of weathered purple-grey stone and old gold. Six clustered pillars, each rising into a pier and a tall pinnacle; a
// pointed arch on every side with pierced tracery in its head (three foils, a quatrefoil and two trefoils); above
// each arch a gable pierced with a quatrefoil; a cornice; a ribbed, swelling six-sided roof. Inside, the altar: a
// big ten-sided platform of dark stone with a gold blind arcade, a gold rim and a gold ten-pointed star on its top,
// all on a low ten-sided dais. The bell, its chain and rope, the roots, the trees and everything else are dressing.
import * as THREE from 'three';
import { FX, nBlock, prismSides, box, arch, slab, plain, all, goldStar, moonBand, runeBand, goldLine, cutLine, grounded, ngonInside, ngonFace, at, rotY, DEG } from './shapes.js';
const { abs, hypot, max, min, sin, cos, atan2, sqrt, pow, PI, floor, round, acos } = Math;

export const B = {
  dais: [{ R: 2.86, y0: -0.3, y1: 0.12 }, { R: 2.56, y0: 0.12, y1: 0.28 }],
  Rc: 2.0,                                   // the pillars' corner radius (a hexagon, a flat side facing +z)
  base: [0.28, 0.62], bw: 0.5, cap: [2.06, 2.2], cw: 0.46, pier: 0.34,
  w: 0.2, d: 0.24, c: 0.32,                   // the arch band
  eave: 3.52, ch: 0.16, gable: 0.78,         // cornice from eave to eave + ch; gables rise `gable` above it
  roof: [[2.2, 0], [1.2, 0.62], [0.07, 1.55]],   // [corner radius, height above the cornice top]
  pin: [0.5, 1.4],                           // pinnacle block height, spire top (above the eave)
  table: { plinth: { R: 1.46, y0: 0.28, y1: 0.4 }, body: { R: 1.3, y0: 0.4, y1: 0.93 }, top: { R: 1.44, y0: 0.93, y1: 1.03 } },
};
const RC = B.Rc, A6 = RC * cos(PI / 6), HSIDE = RC / 2, SPAN = HSIDE - B.pier / 2, SPRING = B.cap[1];
const EAVE = B.eave, CTOP = B.eave + B.ch, GTOP = CTOP + B.gable;
const multi = (list, places) => { for (const c of list) c.inst = places.flatMap(P => c.inst.map(m => P.clone().multiply(m))); return list; };
const SIDES = Array.from({ length: 6 }, (_, k) => rotY(k * PI / 3));
const CANG = Array.from({ length: 6 }, (_, k) => PI / 6 + k * PI / 3);
const CORNERS = CANG.map(a => at(sin(a) * RC, 0, cos(a) * RC).multiply(rotY(a)));

// an oak leaf, lying along +u from (0, 0), length L, half-width W: signed distance (negative inside)
export function oakD(u, v, L, W, lobes = 3.5) {
  if (u < -0.01 || u > L + 0.01) return hypot(min(abs(u), abs(u - L)), v) + 0.002;
  const q = max(0, min(1, u / L)), w = W * pow(sin(PI * min(1, q * 1.08 + 0.04)), 0.7) * (0.82 + 0.18 * cos(q * lobes * 2 * PI));
  return abs(v) - w;
}
// a bell's outline: signed distance, mouth at y = 0, height h
function bellD(x, y, h) {
  const q = y / h; if (q < 0) return max(-y, abs(x) - h * 0.44);
  if (q > 0.84) return hypot(x, y - 0.84 * h) - 0.2 * h;
  const r = h * (0.2 + 0.24 * pow(1 - q, 4) + 0.02 * (q < 0.06 ? 1 : 0)); return abs(x) - r;
}
// an n-foil (three = trefoil, four = quatrefoil): n circles of radius r, d from the middle. Signed distance, and outline.
const foilD = (x, y, n, d, r, rot = 0) => { let m = 9; for (let k = 0; k < n; k++) { const a = rot + k * 2 * PI / n; m = min(m, hypot(x - d * sin(a), y - d * cos(a)) - r); } return m; };
function foilPts(n, d, r, cx, cy, rot = 0, N = 40) {
  const P = [];
  for (let i = 0; i < N; i++) {
    const th = i / N * 2 * PI; let best = 0;
    for (let k = 0; k < n; k++) { const ph = rot + k * 2 * PI / n, dx = d * sin(ph), dy = d * cos(ph), ux = sin(th), uy = cos(th), b = dx * ux + dy * uy, cc = dx * dx + dy * dy - r * r, disc = b * b - cc; if (disc >= 0) best = max(best, b + sqrt(disc)); }
    P.push([cx + sin(th) * best, cy + cos(th) * best]);
  }
  // th from +y turning towards +x runs clockwise; turn it round
  return P.reverse();
}
// a pointed (lancet) arch: inside below `sp` between +-hw, and under two arcs of radius hw + c above; signed distance
function lancetD(x, y, hw, sp, c) { const yy = y - sp; if (yy < 0) return max(abs(x) - hw, -y); const rho = hw + c; return max(hypot(x - c, yy) - rho, hypot(x + c, yy) - rho); }

export function charts() {
  const L = [];
  // ---- the dais: a low ten-sided step and the floor step, mossy, a moon-phase frieze and runes on the risers
  const riser = v => all(plain(10 + v, { tone: 0.46, pits: 50, tool: { a: 0.9, pitch: 0.011, depth: 0.0007 }, cuts: 0.55, moss: 1.0 }), moonBand(0.1, 0.16, 3 + v), goldLine(0.33, 0.01, 0.5), grounded(0, 0.2, 3));
  const tread = plain(14, { tone: 0.5, pits: 50, joint: 0.0035, moss: 1.0, mossOpen: 0.55, tool: { a: 0, pitch: 0.012, depth: 0.0008 } });
  L.push(...nBlock({ n: 10, R: B.dais[0].R, y0: B.dais[0].y0, y1: B.dais[0].y1, side: riser, variants: 2, top: tread, topTo: B.dais[1].R, id: 'd0', tag: 'dais', dens: 0.7 }));
  const floor_ = (f, ctx) => {
    const s = ctx.p[0], t = -ctx.p[2], r = hypot(s, t), an = atan2(s, -t);   // the ring is one wedge turned ten times: work in model x, -z
    FX.stone(f, ctx, { seed: 21, tone: 0.45, var: 0.6, grain: 0.35, rough: 0.00035, pits: 26, cracks: 0.6, wear: 1, joint: 0.0035, moss: 0.9, mossOpen: 0.5 * FX.sst(1.6, 2.4, r) + 0.1 });
    // flagstones in rings round the platform, cut by radial joints
    for (const rr of [1.62, 2.05]) FX.joint(f, abs(r - rr), 0.0035, 0.6, ctx.p);
    { const k = round(an / (18 * DEG)), da = an - k * 18 * DEG; if (r > 1.5) FX.joint(f, abs(sin(da) * r), 0.0035, 0.5, ctx.p); }
    // old gold: a ring of carved acorns and oak leaves between the pillars, a gold line round the edge
    for (let k = 0; k < 20; k++) { const a = (k + 0.5) * 18 * DEG, cx = sin(a) * 1.83, cy = -cos(a) * 1.83, x = s - cx, y = t - cy, ca = cos(a), sa = sin(a), u = x * sa - y * ca, v = x * ca + y * sa;
      if (k % 2) FX.carve(f, oakD(u + 0.07, v, 0.14, 0.04), 0.002, 0.45, 0.5); else { FX.carve(f, hypot(u, v * 1.2) - 0.024, 0.0022, 0.45, 0.5); FX.carve(f, hypot(u + 0.02, v) - 0.026, 0.0015, 0.35, 0); } }
    FX.inlay(f, abs(ngonInside(10, B.dais[1].R, s, t) - 0.08), 0.022, 0.6);
  };
  L.push(...nBlock({ n: 10, R: B.dais[1].R, y0: B.dais[1].y0, y1: B.dais[1].y1, side: v => all(plain(12 + v, { tone: 0.46, pits: 40, margin: 0.03, moss: 0.9 }), runeBand(0.05, 0.07, 5 + v)), variants: 2, top: floor_, topTo: B.table.plinth.R, id: 'd1', tag: 'dais', dens: 0.8, topDens: 1.0 }));

  // ---- the altar: plinth, a body with a gold blind arcade (a bell and an oak leaf in turn), the top with the star
  const T = B.table;
  L.push(...nBlock({ n: 10, R: T.plinth.R, y0: T.plinth.y0, y1: T.plinth.y1, side: all(plain(30, { tone: 0.4, margin: 0.02, moss: 0.9 }), goldLine(0.09, 0.008, 0.4)), top: plain(31, { tone: 0.44, mossOpen: 0.3, moss: 0.8 }), topTo: T.body.R, id: 'tp', tag: 'table', dens: 0.9 }));
  const bodyF = v => (f, ctx) => {
    const H = T.body.y1 - T.body.y0, w = 2 * T.body.R * sin(PI / 10), x = ctx.s - w / 2, y = ctx.t;
    plain(32 + v, { tone: 0.36, var: 0.55, pits: 30, margin: 0.02, cracks: 0.4, moss: 0.7 })(f, ctx);
    FX.inlay(f, abs(y - 0.04), 0.008, 0.5); FX.inlay(f, abs(y - (H - 0.035)), 0.01, 0.7);
    // the blind lancet: a gold outline, a sunk panel, a trefoil in its head
    const ld = lancetD(x, y, w * 0.34, 0.3, 0.1); FX.carve(f, ld + 0.012, 0.005, 0.22, 0); FX.inlay(f, abs(ld), 0.009, 0.8);
    const fd = foilD(x, y - 0.38, 3, 0.03, 0.028); FX.carve(f, fd, 0.004, 0.5, 0.2); FX.inlay(f, abs(fd + 0.004), 0.004, 0.8);
    if (v === 0) { const d = bellD(x, y - 0.1, 0.17); FX.relief(f, d, 0.004); FX.inlay(f, abs(d), 0.004, 0.7); }
    else { const a = 0.35, yy = y - 0.18, u = x * sin(a) + yy * cos(a), vv = x * cos(a) - yy * sin(a); const d = oakD(u + 0.09, vv, 0.18, 0.05); FX.relief(f, d, 0.004); FX.inlay(f, abs(d), 0.004, 0.7); }
    // little gold quatrefoils between the arches, at the corners
    for (const cx of [-w / 2, w / 2]) FX.inlay(f, abs(foilD(x - cx, y - 0.4, 4, 0.016, 0.016)), 0.004, 0.6);
  };
  L.push(...nBlock({ n: 10, R: T.body.R, y0: T.body.y0, y1: T.body.y1, side: bodyF, variants: 2, top: false, id: 'tb', tag: 'table', dens: 1.25 }));
  const topF = (f, ctx) => {
    const { s, t } = ctx, r = hypot(s, t);
    FX.stone(f, ctx, { seed: 45, tone: 0.36, var: 0.5, grain: 0.35, rough: 0.0003, pits: 22, cracks: 0.35, wear: 1.0, moss: 0.25 });
    goldStar(0, 0, 0.98, 0.58, { w: 0.026 })(f, ctx);
    FX.inlay(f, abs(ngonInside(10, T.top.R, s, t) - 0.05), 0.02);
    FX.inlay(f, abs(r - 0.36), 0.008, 0.6); FX.engrave(f, abs(r - 0.4), 0.004, 0.001, 0.3);
    // two rings, linked: the vow, at the star's heart
    FX.engrave(f, abs(hypot(s - 0.06, t) - 0.1), 0.01, 0.002, 1); FX.engrave(f, abs(hypot(s + 0.06, t) - 0.1), 0.01, 0.002, 1);
  };
  L.push(...nBlock({ n: 10, R: T.top.R, y0: T.top.y0, y1: T.top.y1, side: all(plain(40, { tone: 0.4 }), goldLine(0.05, 0.012), goldLine(0.085, 0.005, 0.4)), top: topF, underTo: T.body.R, under: plain(41, { tone: 0.3 }), id: 'tt', tag: 'table', dens: 1.0, topDens: 1.2, topSub: 3 }));

  // ---- six clustered pillars: a base, a core shaft with four colonettes, an oak-leaf capital; then a pier to the eave
  const baseF = all(plain(50, { tone: 0.46, moss: 1.0 }), cutLine(0.22, 0.016, 0.004), goldLine(0.28, 0.008, 0.5), grounded(0.3, 0.12, 4));
  L.push(...multi(box({ w: B.bw, d: B.bw, y0: B.base[0], y1: B.base[1], front: baseF, top: plain(57, { tone: 0.48, mossOpen: 0.5, moss: 1 }), id: 'pb', tag: 'pillar', dens: 0.7 }), CORNERS));
  const coreF = (f, ctx) => { plain(52, { tone: 0.5, course: 0.4, tool: { a: 0.7, pitch: 0.012, depth: 0.0007 }, moss: 0.7 })(f, ctx); FX.inlay(f, abs(ctx.t - 0.6), 0.006, 0.4); };
  L.push(...multi(prismSides({ n: 8, R: 0.17, y0: B.base[1], y1: B.cap[0], field: coreF, id: 'pc', tag: 'pillar', dens: 0.7 }), CORNERS));
  const colF = (f, ctx) => { plain(53, { tone: 0.52, moss: 0.6, margin: 0.004 })(f, ctx); FX.inlay(f, abs(ctx.t - 0.03), 0.006, 0.5); FX.inlay(f, abs(ctx.t - (B.cap[0] - B.base[1] - 0.03)), 0.006, 0.5); };
  const cols = []; for (const [x, z] of [[0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]]) cols.push(at(x, 0, z));
  L.push(...multi(multi(prismSides({ n: 6, R: 0.065, y0: B.base[1], y1: B.cap[0], field: colF, id: 'pk', tag: 'pillar', dens: 0.7 }), cols), CORNERS));
  const capF = (f, ctx) => {
    plain(55, { tone: 0.5, moss: 0.6 })(f, ctx);
    for (let k = 0; k < 3; k++) { const cx = B.cw * (k + 0.5) / 3, x = ctx.s - cx, y = ctx.t - 0.07, a = PI / 2 + (k - 1) * 0.45; const u = x * cos(a) + y * sin(a), v = -x * sin(a) + y * cos(a); FX.relief(f, oakD(u + 0.055, v, 0.11, 0.032), 0.004); FX.inlay(f, abs(oakD(u + 0.055, v, 0.11, 0.032)), 0.003, 0.6); }
    FX.inlay(f, abs(ctx.t - (B.cap[1] - B.cap[0] - 0.015)), 0.008, 0.7);
  };
  L.push(...multi(box({ w: B.cw, d: B.cw, y0: B.cap[0], y1: B.cap[1], front: capF, top: false, under: plain(56, { tone: 0.42 }), id: 'pa', tag: 'pillar', dens: 0.7 }), CORNERS));
  // the pier above the capital, up to the cornice: a niche with a lancet head on each face, a gold line
  const pierF = (f, ctx) => { plain(58, { tone: 0.5, course: 0.34, moss: 0.7 })(f, ctx); const x = ctx.s - B.pier / 2, y = ctx.t; const ld = lancetD(x, y, 0.06, 0.95, 0.03); FX.carve(f, max(ld, 0.25 - y), 0.006, 0.6, 0.2); FX.inlay(f, abs(max(ld, 0.25 - y)), 0.004, 0.5); };
  L.push(...multi(box({ w: B.pier, d: B.pier, y0: B.cap[1], y1: EAVE + 0.02, front: pierF, top: false, id: 'pr', tag: 'pillar', dens: 0.75 }), CORNERS));

  // ---- the six pointed arches, with pierced tracery in each head
  const A0 = arch({ span: SPAN, c: B.c, spring: SPRING, w: B.w, d: B.d, z: A6 });
  const archF = (seed) => (f, ctx) => {
    const S = A0.S_mid;
    FX.stone(f, ctx, { seed, tone: 0.5, var: 0.8, grain: 0.5, rough: 0.0006, pits: 40, margin: 0.02, cracks: 0.8, wear: 1.1, moss: 0.8 });
    const u = ctx.s / S, n = 7, q = u * n, j = abs(q - round(q)) * S / n; FX.joint(f, j, 0.0045, 0.6, ctx.p);
    const cu = (floor(q) + 0.5) / n, du = (u - cu) * S, dv = ctx.t - B.w / 2;
    if (floor(q) % 2 === 0) FX.carve(f, oakD(du + 0.06, dv, 0.12, 0.04), 0.004, 0.5, 0.25); else FX.carve(f, foilD(du, dv, 4, 0.022, 0.022), 0.004, 0.5, 0.4);
    FX.inlay(f, abs(ctx.t - 0.03), 0.009, 0.7); FX.engrave(f, abs(ctx.t - (B.w - 0.035)), 0.006, 0.0014, 0.3);
  };
  const ar = arch({ span: SPAN, c: B.c, spring: SPRING, w: B.w, d: B.d, z: A6, id: 'ar', dens: 0.85, nu: 12, front: archF(60), under: plain(62, { tone: 0.42, moss: 0.6 }), over: plain(63, { tone: 0.4 }) });
  ar.charts[2].dens = 0.1;   // the extrados is buried in the spandrel wall
  L.push(...multi(ar.charts, SIDES));
  // tracery: a pierced slab in the arch's head, three foils hanging along its lower edge
  const sp = SPRING, rho = SPAN + B.c, yb = sp + 0.7, thb = PI - Math.asin((yb - sp) / rho), xb = B.c + rho * cos(thb);   // xb < 0
  const head = []; { const th1 = acos(-B.c / rho); for (let i = 0; i <= 9; i++) { const th = thb + (th1 - thb) * i / 9; head.push([B.c + rho * cos(th), sp + rho * sin(th)]); } }
  const lobes = []; { const xs = [xb, xb * 0.36, -xb * 0.36, -xb]; for (let l = 0; l < 3; l++) { const xa = xs[l], xe = xs[l + 1], hh = l === 1 ? 0.08 : 0.09; for (let i = (l ? 1 : 0); i <= 6; i++) { const q = i / 6; lobes.push([xa + (xe - xa) * q, yb + hh * pow(sin(PI * q), 0.75) + (l === 1 ? 0.03 * (1 - abs(2 * q - 1)) : 0)]); } } }
  // outline: up the right side, over the apex, down the left, then the lobed lower edge back to the right
  const trOut = [...head.map(([x, y]) => [-x, y]), ...head.slice(0, -1).reverse(), ...lobes.slice(1, -1)];
  const QC = [0, yb + 0.25], TL = [xb * 0.5, yb + 0.16], TR = [-xb * 0.5, yb + 0.16];
  const trHoles = [foilPts(4, 0.036, 0.038, QC[0], QC[1], PI / 4, 24), foilPts(3, 0.022, 0.024, TL[0], TL[1], 0, 15), foilPts(3, 0.022, 0.024, TR[0], TR[1], 0, 15)];
  const traceryF = (f, ctx) => {
    const { s, t } = ctx;
    plain(66, { tone: 0.52, var: 0.6, margin: 0.01, moss: 0.4, cracks: 0.4 })(f, ctx);
    const q = foilD(s - QC[0], t - QC[1], 4, 0.036, 0.038, PI / 4), a = foilD(s - TL[0], t - TL[1], 3, 0.022, 0.024), b = foilD(s - TR[0], t - TR[1], 3, 0.022, 0.024);
    FX.inlay(f, abs(q - 0.012), 0.006, 0.8); FX.inlay(f, abs(min(a, b) - 0.01), 0.005, 0.7);
    FX.engrave(f, abs(foilD(s - QC[0], t - QC[1], 4, 0.045, 0.05, PI / 4)), 0.005, 0.0012, 0.3);
  };
  L.push(...multi(slab({ outline: trOut, holes: trHoles, z0: A6 - 0.05, z1: A6 + 0.05, smooth: true, id: 'tr', tag: 'arch', dens: 1.0, sideDens: 0.3, sub: 0, front: traceryF, side: plain(67, { tone: 0.45 }) }), SIDES));

  // ---- the spandrel wall and gable over each arch: from the arch's back up past the cornice to a point, a
  // quatrefoil pierced through the gable, blind trefoils in the spandrels, crockets carved up its edges
  const HS = HSIDE - 0.08, ext = []; for (let i = 0; i <= 12; i++) { const [x, y] = A0.pt(i / 12, B.w - 0.012); if (x > -HS) ext.push([x, y]); }
  const y0e = ext[0][1], outline = [[-HS, y0e], ...ext, ...ext.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [HS, y0e], [HS, CTOP], [0, GTOP], [-HS, CTOP]];
  const GQ = [0, CTOP + 0.3], gHole = foilPts(4, 0.085, 0.09, GQ[0], GQ[1], PI / 4, 28);
  const gableF = (back) => (f, ctx) => {
    const { s, t } = ctx;
    plain(70 + back, { tone: back ? 0.42 : 0.5, course: 0.3, cuts: 0.42, moss: 0.7 })(f, ctx);
    if (back) return;
    // the gable: a gold line along its raking edges, carved crockets (little leaves) climbing them, the quatrefoil rimmed in gold
    const rk = (abs(s) / HS + (t - CTOP) / B.gable) - 1, edgeD = -rk * B.gable / 1.25;
    if (t > CTOP) { FX.inlay(f, abs(edgeD - 0.035), 0.008, 0.7); const k = round((t - CTOP) / 0.12); for (let j = -1; j <= 1; j += 2) { const ty = CTOP + k * 0.12, tx = j * HS * (1 - (ty - CTOP) / B.gable) - j * 0.06; FX.relief(f, hypot(s - tx, t - ty) - 0.026, 0.004); FX.engrave(f, abs(hypot(s - tx, t - ty) - 0.026), 0.003, 0.001, 0.3); } }
    const q = foilD(s - GQ[0], t - GQ[1], 4, 0.085, 0.09, PI / 4); FX.inlay(f, abs(q - 0.016), 0.008, 0.8); FX.engrave(f, abs(q - 0.05), 0.005, 0.0012, 0.3);
    FX.inlay(f, abs(hypot(s - GQ[0], t - GQ[1]) - 0.25), 0.007, 0.6);
    // blind trefoils in the spandrels, gold-rimmed, and a gold band under the cornice
    for (const sx of [-1, 1]) { const cx = sx * 0.7, cy = SPRING + 1.06, fd = foilD(s - cx, t - cy, 3, 0.038, 0.038); FX.carve(f, fd, 0.005, 0.5, 0.15); FX.inlay(f, abs(fd + 0.008), 0.005, 0.8); FX.inlay(f, abs(hypot(s - cx, t - cy) - 0.1), 0.006, 0.6); }
    FX.runes(f, s + 3, t, EAVE - 0.11, 0.06, 7, 0.05); FX.inlay(f, abs(t - (EAVE - 0.135)), 0.007, 0.6);
  };
  L.push(...multi(slab({ outline, holes: [gHole], z0: A6 - 0.1, z1: A6 + 0.1, smooth: true, id: 'sp', tag: 'canopy', dens: 0.95, sideDens: 0.25, sub: 0, front: gableF(0), back: gableF(1), side: plain(76, { tone: 0.45 }) }), SIDES));

  // ---- the cornice, the vaulted ceiling (gold ribs and the star), the ribbed roof
  const RCOR = (A6 + 0.09) / cos(PI / 6);
  const cornF = (f, ctx) => { plain(80, { tone: 0.52, moss: 0.7, margin: 0.015 })(f, ctx); FX.inlay(f, abs(ctx.t - 0.03), 0.009, 0.7); for (let k = 0; k < 14; k++) { const cx = (k + 0.5) * RCOR / 14; FX.carve(f, foilD(ctx.s - cx, ctx.t - 0.095, 4, 0.016, 0.016, PI / 4), 0.003, 0.5, 0.3); } };
  L.push(...prismSides({ n: 6, R: RCOR, y0: EAVE, y1: CTOP, field: cornF, id: 'co', tag: 'canopy', dens: 0.9 }));
  const ceilF = (f, ctx) => {
    plain(81, { tone: 0.34, moss: 0.25 })(f, ctx); const { s, t } = ctx, r = hypot(s, t);
    goldStar(0, 0, 0.62, 0.36, { w: 0.02, glow: 0.8 })(f, ctx);
    // six ribs to the corners and six to the arch apexes, a ring rib: gold-edged
    for (let k = 0; k < 12; k++) { const a = k * PI / 6, d = abs(-s * cos(a) + t * sin(a)), along = s * sin(a) + t * cos(a); if (along > 0.3) { FX.relief(f, d - 0.03, 0.006); FX.inlay(f, abs(d - 0.03), 0.006, 0.5); } }
    FX.relief(f, abs(r - 0.95) - 0.03, 0.005); FX.inlay(f, abs(abs(r - 0.95) - 0.03), 0.006, 0.5);
  };
  L.push(...ngonFace({ n: 6, R: RCOR, y: EAVE, down: true, field: ceilF, id: 'cl', tag: 'canopy', dens: 0.8, sub: 2 }));
  const R_ = B.roof, roofF = (tier) => (f, ctx) => {
    plain(86 + tier, { tone: 0.46, moss: 0.8, mossOpen: 0.4, wear: 0.7 })(f, ctx);
    const { s, t } = ctx, R0 = R_[tier][0], R1 = R_[tier + 1][0], h0 = R0 * sin(PI / 6), h1 = R1 * sin(PI / 6), Lh = hypot(R_[tier + 1][1] - R_[tier][1], (R0 - R1) * cos(PI / 6));
    const q = t / Lh, half = h0 * (1 - q) + h1 * q, x = s - h0;
    // stone tiles in rows, offset every other row, round-ended
    const rh = 0.085, row = floor(t / rh), off = (row % 2) * 0.5, sw = 0.11, k = round(x / sw - off), cx = (k + off) * sw, cy = (row + 1) * rh;
    const d = hypot(x - cx, (t - cy) * 0.85) - sw * 0.55; FX.engrave(f, abs(d), 0.006, 0.0018, 0, 0.5); if (d < 0) f.tone += 0.05 * ((row + k) % 3 === 0 ? 1 : 0);
    // a gold band along the bottom, gold lines beside the ribs
    if (tier === 0) FX.inlay(f, abs(t - 0.04), 0.01, 0.6);
    FX.inlay(f, abs(abs(x) - half + 0.06), 0.008, 0.6);
  };
  for (let i = 0; i < 2; i++) L.push(...prismSides({ n: 6, R0: R_[i][0], R1: R_[i + 1][0], y0: CTOP + R_[i][1], y1: CTOP + R_[i + 1][1], field: roofF(i), id: 'rf' + i, tag: 'roof', dens: 0.85 }));
  // ribs along the six hips: square stone bars, laid on the roof, gold-lined
  const ribF = (f, ctx) => { plain(92, { tone: 0.56, moss: 0.5 })(f, ctx); FX.inlay(f, abs(ctx.s - 0.04), 0.006, 0.6); const k = round(ctx.t / 0.16); FX.carve(f, hypot(ctx.s - 0.04, ctx.t - k * 0.16) - 0.012, 0.002, 0.5, 0.4); };
  for (let i = 0; i < 2; i++) {
    const p0 = new THREE.Vector3(0, CTOP + R_[i][1], R_[i][0]), p1 = new THREE.Vector3(0, CTOP + R_[i + 1][1], R_[i + 1][0]), dir = p1.clone().sub(p0), Lr = dir.length(); dir.normalize();
    const nrm = new THREE.Vector3(0, -dir.z, dir.y); if (nrm.y < 0) nrm.multiplyScalar(-1);
    const X = new THREE.Vector3().crossVectors(dir, nrm).normalize(), m = new THREE.Matrix4().makeBasis(X, dir, nrm); m.setPosition(p0.clone().addScaledVector(nrm, 0.03));
    const places = CANG.map(a => rotY(a).multiply(m));
    L.push(...multi(box({ w: 0.08, d: 0.08, y0: -0.04, y1: Lr + 0.02, front: ribF, side: ribF, top: false, id: 'rb' + i, tag: 'roof', dens: 0.8 }), places));
  }
  // ---- the pinnacles over the six pillars: a block with a lancet on each face, then a spire with crockets
  const pinF = (f, ctx) => { plain(88, { tone: 0.5, moss: 0.6 })(f, ctx); FX.inlay(f, abs(ctx.t - 0.04), 0.007, 0.6); const w = 2 * 0.22 * sin(PI / 4), ld = lancetD(ctx.s - w / 2, ctx.t, 0.045, 0.28, 0.02); FX.carve(f, max(ld, 0.1 - ctx.t), 0.006, 0.6, 0.3); FX.inlay(f, abs(max(ld, 0.1 - ctx.t)), 0.004, 0.6); };
  const PB = EAVE + B.pin[0];
  L.push(...multi(nBlock({ n: 4, R: 0.22, y0: EAVE, y1: PB, side: pinF, top: plain(89, { tone: 0.5, mossOpen: 0.6, moss: 1 }), topTo: 0.17, id: 'pn0', tag: 'spire', dens: 0.9 }), CORNERS));
  const spF = (f, ctx) => { plain(90, { tone: 0.52, moss: 0.5 })(f, ctx); const k = round(ctx.t / 0.13), hl = B.pin[1] - B.pin[0], w = 2 * 0.17 * sin(PI / 4); for (const side of [0, 1]) { const ex = side ? w / 2 + (w / 2) * (1 - ctx.t / hl) : w / 2 - (w / 2) * (1 - ctx.t / hl); FX.relief(f, hypot(ctx.s - ex, ctx.t - k * 0.13) - 0.022, 0.004); } FX.inlay(f, abs(ctx.s - w / 2), 0.004, 0.4); };
  L.push(...multi(prismSides({ n: 4, R0: 0.17, R1: 0.012, y0: PB, y1: EAVE + B.pin[1], field: spF, id: 'pn1', tag: 'spire', dens: 0.9 }), CORNERS));
  return L;
}

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 2.4, HI_STEP = 0.0028;
const AR = arch({ span: SPAN, c: B.c, spring: SPRING, w: B.w, d: B.d, z: A6 });
export const META = {
  floorY: B.dais[1].y1, floorR: B.dais[1].R * cos(PI / 10) - 0.15, topY: B.table.top.y1, topR: B.table.top.R * cos(PI / 10) - 0.06,
  bodyR: B.table.body.R, plinthR: B.table.plinth.R, stepR: B.dais.map(t => t.R), stepY: B.dais.map(t => t.y1),
  Rc: RC, A6, spring: SPRING, capY: B.cap[0], archTop: AR.top, archIn: AR.inTop, span: SPAN, d: B.d, eave: EAVE, ceil: EAVE, ctop: CTOP, gableTop: GTOP,
  roofTop: CTOP + B.roof[2][1], pinTop: EAVE + B.pin[1], pinBase: EAVE + B.pin[0], baseY: B.base[1],
  corners: CANG.map(a => [sin(a) * RC, cos(a) * RC]), cang: CANG,
  archPts: Array.from({ length: 21 }, (_, i) => { const [x, y] = AR.pt(i / 20, 0); return [x, y]; }),
};
