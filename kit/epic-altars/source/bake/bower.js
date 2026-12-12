// A01 · The Lovers' Bower (Home Isle, romantic), after Chris's painting: a wide, low ten-sided table of rose-lilac
// marble trimmed in gold on every edge, a great gold ten-pointed star across its top, standing almost on the wet
// flagstones; behind it ONE round arch on two pillars, and at its crown two carved stone forearms reach in from each
// side, their hands closing round a gold-rimmed heart with a star in it.
import { FX, nBlock, ngonFace, arch, archFront, pillar, plain, all, goldStar, moonBand, goldLine, cutLine, grounded, slab, strip, heartPts, heartD, ngonInside, at, mirX, DEG, IDENT } from './shapes.js';
const { abs, hypot, max, min, sin, cos, PI, sqrt } = Math;
const sst = FX.sst;

export const B = {
  floor: { R: 3.05, y0: -0.3, y1: 0.03 },
  tz: 0.16,                                               // the table stands a little in front of the arch
  foot: { R: 1.42, y0: 0.0, y1: 0.1 }, body: { R: 1.34, y0: 0.1, y1: 0.72 }, top: { R: 1.5, y0: 0.72, y1: 0.88 },
  arbor: { span: 1.66, w: 0.36, d: 0.4, z: -0.86, c: 0, base: [0.0, 0.5], shaft: [0.5, 1.7], cap: [1.7, 1.86], bw: 0.62, pw: 0.42, cw: 0.58 },
  heart: { y: 3.84, s: 0.7 },
};
const A = B.arbor, PX = A.span + A.w / 2, TZ = B.tz, SIDE = R => 2 * R * sin(PI / 10);
const HZ0 = A.z - A.d / 2 - 0.03, HZ1 = A.z + A.d / 2 + 0.05;   // the heart stone stands proud of the arch, front and back

// ------------------------------------------------------------------ a stone tube along a smooth path (arms, fingers)
// pts: [[x, y, z], ...]; rad(u) -> [r across (in the x-y plane), r deep (z)]; the ends close to a point.
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], k: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  cr: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], n: a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
function spline(pts, N = 40) {
  const P = [pts[0], ...pts, pts[pts.length - 1]], out = [];
  for (let i = 1; i < P.length - 2; i++) for (let j = 0; j < (i === P.length - 3 ? N + 1 : N); j++) {
    const t = j / N, p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2], t2 = t * t, t3 = t2 * t;
    out.push([0, 1, 2].map(k => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
  }
  const L = [0]; for (let i = 1; i < out.length; i++) L.push(L[i - 1] + hypot(...V.sub(out[i], out[i - 1])));
  return { pts: out, L, S: L[L.length - 1] };
}
function tubeChart(id, pts, rad, o = {}) {
  const sp = spline(pts), S = sp.S, rmax = o.rmax || 0.1, T = 2 * PI * rmax, cap0 = o.cap0 ?? 0.04, cap1 = o.cap1 ?? 0.04;
  const at_ = s => { let i = 1; while (i < sp.L.length - 1 && sp.L[i] < s) i++; const u = (s - sp.L[i - 1]) / ((sp.L[i] - sp.L[i - 1]) || 1); return [V.add(sp.pts[i - 1], V.k(V.sub(sp.pts[i], sp.pts[i - 1]), u)), V.n(V.sub(sp.pts[i], sp.pts[i - 1]))]; };
  const P = (s, t) => {
    s = min(S, max(0, s)); const [c, Tn] = at_(s), N = V.n(V.cr([0, 0, 1], Tn)), Bn = V.cr(Tn, N), th = t / T * 2 * PI, [rx, rz] = rad(s / S);
    const close = (cap0 > 0 ? sqrt(max(0, min(1, s / (cap0 * S)))) : 1) * (cap1 > 0 ? sqrt(max(0, min(1, (S - s) / (cap1 * S)))) : 1);
    return V.add(c, V.add(V.k(N, cos(th) * rx * close), V.k(Bn, -sin(th) * rz * close)));
  };
  return strip({ id, tag: o.tag || 'arbor', S, T, nu: o.nu || 14, nv: o.nv || 8, P, field: o.field, edges: { s0: 'edge', s1: 'edge', t0: 'seam', t1: 'seam' }, dens: o.dens ?? 1.2, pal: o.pal ?? 1, inst: o.inst });
}

// ------------------------------------------------------------------ fields
const marble = (seed, o = {}) => plain(seed, { tone: 0.5, var: 0.55, grain: 0.25, rough: 0.0003, pits: 18, cracks: 0.55, veins: 2.2, wear: 0.8, moss: 0.35, margin: 0.015, ...o });
// gold trim along the outside corners of a prism side (s along; L the side's length)
const goldEdges = (L, w = 0.012) => (f, ctx) => FX.inlay(f, max(0, min(ctx.s, L - ctx.s) - 0.004), w, 0.5);
// wet flagstones: irregular slabs with dark mossy joints and darker wet patches
const flags = (f, ctx) => {
  const { s, t } = ctx, r = hypot(s, t);
  FX.stone(f, ctx, { seed: 91, tone: 0.4, var: 0.8, grain: 0.3, rough: 0.0005, pits: 30, cracks: 0.5, wear: 0.6, moss: 0.8, mossOpen: 0.15, veins: 0 });
  const c = FX.cells(s * 2.1 + 3.3, t * 2.1, 0.37), j = c[1] - c[0];
  FX.joint(f, j * 0.48, 0.006, 0.9, ctx.p);
  const wet = sst(0.1, 0.35, FX.fbm(s * 0.8 + 5, t * 0.8, 1.7, 3)); f.tone -= 0.1 * wet;
  // a worn gold ring and ten small inlaid stars round the table, half lost in the flags
  FX.inlay(f, abs(r - 2.5), 0.012, 0.3);
  for (let k = 0; k < 10; k++) { const an = (18 + 36 * k) * DEG, cx = sin(an) * 2.7, cy = -cos(an) * 2.7; FX.carve(f, FX.starD(s - cx, t - cy, 0.07, 0.03, 10, 0), 0.002, 0.4, 0.6); }
};

export function charts() {
  const L = [];
  // ---- the flagstone floor: one low ten-sided pavement, wet and mossy
  L.push(...nBlock({ n: 10, R: B.floor.R, y0: B.floor.y0, y1: B.floor.y1, side: all(plain(80, { tone: 0.34, moss: 1 }), grounded(0, 0.2, 4)), top: false, id: 'fl', tag: 'floor', dens: 0.5, pal: 2, place: at(0, 0, -0.1) }));
  L.push(...ngonFace({ n: 10, R: B.floor.R, y: B.floor.y1, field: flags, id: 'flT', tag: 'floor', dens: 0.75, sub: 4, rough: 0.32, pal: 2, place: at(0, 0, -0.1) }));

  // ---- the table: a wide, low ten-sided block of rose-lilac marble, gold on every edge, the star on top
  const F = B.foot, Bd = B.body, T = B.top, tp = at(0, 0, TZ);
  L.push(...nBlock({ n: 10, R: F.R, y0: F.y0, y1: F.y1, side: all(marble(30, { tone: 0.4 }), goldLine(F.y1 - F.y0 - 0.012, 0.01, 0.5), grounded(0, 0.08, 2)), top: marble(31, { tone: 0.46 }), topTo: Bd.R, id: 'tf', tag: 'table', dens: 0.9, place: tp }));
  const bodyF = v => (f, ctx) => {
    const H = Bd.y1 - Bd.y0, Ls = SIDE(Bd.R);
    marble(32 + v, { tone: 0.5, var: 0.6 })(f, ctx);
    goldEdges(Ls, 0.011)(f, ctx);
    // a faint engraved panel, and a small carved heart or star in the middle of every side
    const ps = min(ctx.s - 0.07, Ls - 0.07 - ctx.s), pt = min(ctx.t - 0.07, H - 0.07 - ctx.t); FX.engrave(f, abs(min(ps, pt)), 0.004, 0.001, 0.3);
    if (v === 0) { const d = heartD(ctx.s - Ls / 2, ctx.t - H * 0.5, 0.16); FX.carve(f, d, 0.003, 0.35, 0.6); FX.inlay(f, abs(d + 0.01), 0.005, 0.8); }
    else FX.carve(f, FX.starD(ctx.s - Ls / 2, ctx.t - H * 0.5, 0.08, 0.035, 10, 0), 0.003, 0.4, 0.6);
    grounded(0, 0.1, 5 + v)(f, ctx);
  };
  L.push(...nBlock({ n: 10, R: Bd.R, y0: Bd.y0, y1: Bd.y1, side: bodyF, variants: 2, top: false, id: 'tb', tag: 'table', dens: 1.15, place: tp }));
  const topF = (f, ctx) => {
    const { s, t } = ctx;
    FX.stone(f, ctx, { seed: 45, tone: 0.48, var: 0.75, grain: 0.25, rough: 0.00025, pits: 14, cracks: 0.45, veins: 2.4, wear: 0.9, moss: 0.1 });
    if (FX.starD(s, t, 1.06, 0.68, 10, 0) < 0) f.tone -= 0.1;                 // the star's field a shade deeper
    goldStar(0, 0, 1.06, 0.68, { w: 0.034, glow: 1, inset: 0.06 })(f, ctx);
    FX.inlay(f, abs(ngonInside(10, 0.68, s, t)), 0.01, 0.7);                   // the ten-gon joining its inner corners
    FX.inlay(f, max(0, ngonInside(10, T.R, s, t) - 0.02), 0.013, 0.5);          // the gold trim round the top's edge
    FX.engrave(f, abs(ngonInside(10, T.R, s, t) - 0.07), 0.004, 0.001, 0.3);
  };
  const slabSide = v => (f, ctx) => { const H = T.y1 - T.y0, Ls = SIDE(T.R); marble(40 + v, { tone: 0.52, margin: 0.01 })(f, ctx); FX.inlay(f, abs(ctx.t - (H - 0.012)), 0.01, 0.5); FX.inlay(f, abs(ctx.t - 0.012), 0.01, 0.5); goldEdges(Ls, 0.01)(f, ctx); };
  L.push(...nBlock({ n: 10, R: T.R, y0: T.y0, y1: T.y1, side: slabSide, variants: 2, top: topF, underTo: Bd.R, under: marble(41, { tone: 0.3 }), id: 'tt', tag: 'table', dens: 1.1, topDens: 1.5, topSub: 4, place: tp }));

  // ---- the arbor: two pillars on square bases and one round arch
  const ar0 = arch({ span: A.span, c: A.c, spring: A.cap[1], w: A.w, d: A.d, z: A.z });
  const ar = arch({ span: A.span, c: A.c, spring: A.cap[1], w: A.w, d: A.d, z: A.z, id: 'ar', dens: 0.85, pal: 1, front: all(archFront(60, ar0.S_mid, A.w, 7, { star: false, stone: { tone: 0.56, veins: 1.2 } }), (f, ctx) => { const q = ctx.s / ar0.S_mid * 7, cu = (Math.floor(q) + 0.5) / 7; if (Math.floor(q) % 2 === 0) FX.carve(f, FX.starD((ctx.s / ar0.S_mid - cu) * ar0.S_mid, ctx.t - A.w / 2, A.w * 0.16, A.w * 0.07, 10, 0), 0.0025, 0.4, 0.15); }), under: plain(62, { tone: 0.42, moss: 0.4, veins: 1 }), over: plain(63, { tone: 0.5, mossOpen: 0.5, moss: 1 }) });
  L.push(...ar.charts);
  const ashlar = (seed, course = 0.44) => v => plain(seed + v, { tone: 0.52, course, cuts: 0, veins: 1.2, tool: { a: 0.7 + v, pitch: 0.012, depth: 0.0007 } });
  for (const sx of [-1, 1]) {
    L.push(...pillar({ bw: A.bw, pw: A.pw, cw: A.cw, y0: A.base[0], yb: A.base[1], yc: A.cap[0], y1: A.cap[1], place: at(sx * PX, 0, A.z), id: 'p' + (sx < 0 ? 'L' : 'R'), pal: 1,
      base: all(plain(50, { tone: 0.5, veins: 1 }), cutLine(0.42, 0.016, 0.004), cutLine(0.47), grounded(0, 0.18, 7)), shaft: (f, ctx) => { ashlar(52)(0)(f, ctx); FX.carve(f, FX.starD(ctx.s - A.pw / 2, ctx.t - 0.6, 0.06, 0.028, 10, 0), 0.003, 0.45, 0.8); },
      cap: all(plain(55, { tone: 0.52 }), moonBand(0.02, 0.12, 3, 0.125)), ledge: plain(57, { tone: 0.5, mossOpen: 0.4 }), tag: 'arbor' }));
  }

  // ---- the crown: two forearms along the arch's top, hands closing round a heart (left side built, right mirrored)
  const H = B.heart, HS = H.s, hp = (a, k = 1, z = 0) => { const x = 16 * sin(a) ** 3, y = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a); return [x / 34 * HS * k, H.y + (y + 2) / 34 * HS * k, z]; };
  const arcP = (u, r, z) => { const th = PI - u * PI / 2; return [r * cos(th), A.cap[1] + r * sin(th), z]; };
  const skin = seed => (f, ctx) => FX.stone(f, ctx, { seed, tone: 0.62, var: 0.45, grain: 0.2, rough: 0.0003, pits: 12, cracks: 0.25, veins: 1, wear: 0.5, moss: 0.3 });
  const zF = A.z + A.d / 2, rA = A.span + A.w * 0.6, zArm = zF - 0.035, palm = hp(1.5 * PI, 1.42, zF + 0.0);
  const mir = [IDENT, mirX];
  // the forearm: lying on the arch's face from its shoulder up, then lifting off it to the wrist
  const wrist = [palm[0] - 0.13, palm[1] - 0.13, zF - 0.01];
  const armPts = [arcP(0.3, rA, zArm - 0.03), arcP(0.4, rA, zArm), arcP(0.5, rA + 0.01, zArm), arcP(0.6, rA + 0.03, zArm + 0.005), [wrist[0] - 0.12, wrist[1] - 0.12, zArm + 0.01], wrist, [palm[0] - 0.02, palm[1] - 0.02, zF - 0.01]];
  const ARM_S = spline(armPts).S;
  L.push(...tubeChart('armL', armPts, u => { const r = 0.105 + 0.015 * u - 0.04 * sst(0.62, 0.8, u); return [r, r * 0.9]; }, { rmax: 0.12, nu: 24, nv: 10, cap0: 0.05, cap1: 0, inst: mir,
    field: (f, ctx) => { skin(81)(f, ctx); const S = ctx.s; FX.inlay(f, abs(S - (ARM_S - 0.36)), 0.014, 0.7); FX.inlay(f, abs(S - (ARM_S - 0.3)), 0.006, 0.7); FX.engrave(f, abs(S - 0.12), 0.01, 0.002, 0); } }));
  // the back of the hand: a flat, rounded plate beside the heart
  L.push(...tubeChart('palmL', [[palm[0] - 0.05, palm[1] - 0.12, zF], [palm[0], palm[1], zF + 0.005], [palm[0] + 0.04, palm[1] + 0.09, zF]], u => [0.085 * (1 - 0.15 * u), 0.055], { rmax: 0.09, nu: 10, nv: 10, cap0: 0.22, cap1: 0.3, inst: mir, field: skin(82) }));
  // four fingers curling over the heart's lobe, side by side, the first reaching the notch to meet the other hand's
  const fing = [[1.975, 1.1, 0.034], [1.9, 1.22, 0.036], [1.83, 1.33, 0.034], [1.76, 1.43, 0.029]];
  fing.forEach(([aEnd, k, r], i) => {
    const z = zF + 0.025 - 0.012 * i, a0 = 1.555, P = [[palm[0] + 0.03 + 0.012 * i, palm[1] + 0.03 + 0.03 * i, z - 0.01]];
    for (let j = 0; j <= 6; j++) { const a = (a0 + (aEnd - a0) * j / 6) * PI; P.push(hp(a, k, z)); }
    L.push(...tubeChart('fg' + i, P, u => [r * (1 - 0.22 * u + 0.08 * sst(0.25, 0.32, u) * sst(0.4, 0.33, u)), r * (1 - 0.2 * u)], { rmax: 0.04, nu: 16, nv: 6, cap0: 0.02, cap1: 0.07, dens: 1.3, inst: mir, field: skin(83 + i) }));
  });
  // the thumb, down the heart's lower edge to meet the other thumb at its point
  { const z = zF + 0.03, P = [[palm[0] + 0.02, palm[1] - 0.07, z - 0.01]]; for (let j = 0; j <= 6; j++) P.push(hp((1.44 - 0.42 * j / 6) * PI, 1.12, z));
    L.push(...tubeChart('thumbL', P, u => [0.04 * (1 - 0.2 * u), 0.036], { rmax: 0.04, nu: 16, nv: 6, cap0: 0.03, cap1: 0.07, dens: 1.3, inst: mir, field: skin(88) })); }
  // the heart itself: a heart stone, gold-rimmed, its middle sunk and a pink star carved into it that glows
  L.push(...slab({ outline: heartPts(HS, 0, H.y), z0: HZ0, z1: HZ1, smooth: true, id: 'heart', tag: 'arbor', dens: 1.4, sideDens: 0.9, pal: 1,
    front: (f, ctx) => { FX.stone(f, ctx, { seed: 70, tone: 0.5, var: 0.5, grain: 0.3, pits: 20, wear: 1, margin: 0.02, cracks: 0.2 }); const d = heartD(ctx.s, ctx.t - H.y, HS);
      FX.inlay(f, abs(d + 0.025), 0.022, 1); FX.carve(f, d + 0.055, 0.008, 0.85, 0); FX.carve(f, FX.starD(ctx.s, ctx.t - H.y + 0.02, 0.15, 0.06, 8, 0), 0.004, 0.2, 1.6); },
    side: all(plain(71, { tone: 0.5, wear: 1 }), (f, ctx) => FX.inlay(f, abs(ctx.t - (HZ1 - HZ0) + 0.02), 0.012, 0.8)) }));
  return L;
}

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 2.4, HI_STEP = 0.0028;
const ARCH = arch({ span: A.span, c: A.c, spring: A.cap[1], w: A.w, d: A.d, z: A.z });
export const META = {
  floorY: B.floor.y1, tz: TZ, topY: B.top.y1, topR: B.top.R, topAp: B.top.R * cos(PI / 10), bodyR: B.body.R,
  arbor: { x: PX, z: A.z, d: A.d, w: A.w, span: A.span, spring: A.cap[1], top: ARCH.top, inTop: ARCH.inTop, capY: A.cap[1], baseY: A.base[1], bw: A.bw, cw: A.cw },
  heart: { y: B.heart.y, s: B.heart.s, zF: HZ1, zB: HZ0 },
  // the table top's ten corners [x, z], going round from the front right
  corners: Array.from({ length: 10 }, (_, k) => { const an = (18 + 36 * k) * DEG; return [sin(an) * B.top.R, cos(an) * B.top.R + TZ]; }),
  // the arch's middle line and outer edge (left half): u 0..1 from the left springing to the apex
  archPts: Array.from({ length: 21 }, (_, i) => { const [x, y] = ARCH.pt(i / 20, A.w / 2); return [x, y]; }),
  archOut: Array.from({ length: 21 }, (_, i) => { const [x, y] = ARCH.pt(i / 20, A.w); return [x, y]; }),
};
