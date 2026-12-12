// A09 · The Midnight Rookery (Northwood, creepy). A tall black slate obelisk with a ten-pointed star cut right through
// it, on a ten-sided plinth, standing over a low slab table (a capstone on two upright slabs, like an old dolmen), all
// on a two-step ten-sided dais. Dull copper inlay; claw marks gouged into the stone. The obelisk and dais are pal 0
// (black slate, its carvings glow a cold moon blue); the table is pal 1 (the same slate, its claw marks glow ember).
import { FX, nBlock, box, slab, plain, all, goldStar, moonBand, runeBand, goldLine, cutLine, grounded, ngonInside, at, DEG } from './shapes.js';
const { abs, hypot, max, min, sin, cos, atan2, sqrt, pow, floor, round, PI } = Math;

export const B = {
  dais: [{ R: 2.5, y0: -0.25, y1: 0.1 }, { R: 2.15, y0: 0.1, y1: 0.26 }],
  plinth: [{ R: 1.0, y0: 0.26, y1: 0.58 }, { R: 0.82, y0: 0.58, y1: 0.86 }], pz: -0.95,
  ob: { y0: 0.86, wb: 0.56, wt: 0.36, ys: 4.15, apex: 4.85, d: 0.46, star: { y: 3.3, R: 0.36, r: 0.17 } },
  table: { z: 0.5, w: 1.8, d: 0.86, y0: 0.7, y1: 0.9, legX: 0.6, legW: 0.2, legD: 0.62 },
};
const O = B.ob, T = B.table;

// ------------------------------------------------------------------ fields
// black slate: fine cleavage streaks along s, a little sheen of lighter grey
const slate = (seed, o = {}) => (f, ctx) => {
  FX.stone(f, ctx, { seed, tone: o.tone ?? 0.42, var: 0.6, grain: 0.15, rough: 0.0004, pits: 25, cracks: o.cracks ?? 0.6, wear: 1.0, moss: o.moss ?? 0.5, mossOpen: o.mossOpen ?? 0, margin: o.margin ?? 0.025, veins: 0, ...(o.st || {}) });
  const [x, y, z] = ctx.p, c = (o.vert ? ctx.s : ctx.t) + 0.02 * FX.fbm(x * 3 + seed, y * 3, z * 3, 2);
  const lam = sin(c * 210 + 3 * FX.fbm(x * 1.5, y * 1.5 + seed, z * 1.5, 2)); f.tone += 0.05 * lam; f.d += 0.00035 * pow(0.5 + 0.5 * lam, 6);
  // flaking: shallow shelves where a layer has split away
  const fl = FX.fbm(x * 6 + seed, y * 6, z * 6, 3); if (fl > 0.32) { const k = FX.sst(0.32, 0.36, fl); f.d += 0.0012 * k; f.tone += 0.05 * k; }
};
// claw marks: n gouges side by side, `len` long, along angle `ang` (radians in s-t), centred on (cx, cy); deeper in the middle
function claws(f, s, t, cx, cy, ang, len = 0.32, n = 4, gap = 0.032, glow = 0.8, w = 0.014) {
  const ca = cos(ang), sa = sin(ang), u = (s - cx) * ca + (t - cy) * sa, v = -(s - cx) * sa + (t - cy) * ca;
  if (abs(u) > len * 0.6 || abs(v) > gap * n) return;
  for (let k = 0; k < n; k++) {
    const off = (k - (n - 1) / 2) * gap + 0.006 * sin(u * 40 + k), L = len * (0.75 + 0.25 * sin(k * 2.1 + 1)), du = u - (k - 1.5) * 0.02;
    if (abs(du) > L / 2) continue; const e = 1 - pow(abs(du) / (L / 2), 2), ww = w * (0.35 + 0.65 * e);
    const d = abs(v - off); if (d < ww) { const q = d / ww, kk = sqrt(1 - q * q); f.d += 0.006 * e * kk; f.ink *= 1 - 0.6 * kk; f.tone += 0.12 * kk * e; f.glow = max(f.glow, glow * kk * e * e); f.moss *= 1 - kk; }
    // the stone torn up at the start of each stroke
    if (d < ww * 2.2 && du < -L / 2 + 0.03 && du > -L / 2 - 0.02) { f.d -= 0.0012; f.tone += 0.06; }
  }
}
// a raven with spread wings, in a unit square (head up), as a polygon
const RAVEN_R = [[0.08, 0.42], [0.28, 0.4], [0.55, 0.46], [0.8, 0.56], [1.0, 0.62], [0.92, 0.5], [0.96, 0.42], [0.84, 0.4], [0.86, 0.28], [0.72, 0.3], [0.72, 0.15], [0.56, 0.2], [0.53, 0.05], [0.36, 0.12], [0.2, 0.04], [0.14, -0.18], [0.24, -0.56], [0.09, -0.47], [0.0, -0.6]];
const RAVEN = [[0.0, 0.62], [0.05, 0.6], [0.07, 0.52], ...RAVEN_R, ...RAVEN_R.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [-0.07, 0.52], [-0.05, 0.6]];
const ravenD = (x, y, S) => FX.polyD(x / S, y / S, RAVEN) * S;

// the obelisk's outline (x, y): a tapering shaft and a pointed cap; the star cut through it
const OUT = [[-O.wb, O.y0], [O.wb, O.y0], [O.wt, O.ys], [O.wt + 0.04, O.ys + 0.02], [O.wt + 0.04, O.ys + 0.07], [0, O.apex], [-O.wt - 0.04, O.ys + 0.07], [-O.wt - 0.04, O.ys + 0.02], [-O.wt, O.ys]];
const STAR = FX.starPoly(0, O.star.y, O.star.R, O.star.r, 10, 0).reverse();
const halfW = y => O.wb + (O.wt - O.wb) * (y - O.y0) / (O.ys - O.y0);

export function charts() {
  const L = [];
  // ---- the dais: two ten-sided steps of black slate
  const D0 = B.dais[0], D1 = B.dais[1];
  const riser = v => all(slate(10 + v, { tone: 0.38, moss: 0.8 }), grounded(0, 0.16, 3 + v), (f, ctx) => { if (v === 0) claws(f, ctx.s, ctx.t, 0.7, 0.18, 0.15, 0.3, 3, 0.03, 0.5); });
  L.push(...nBlock({ n: 10, R: D0.R, y0: D0.y0, y1: D0.y1, side: riser, variants: 2, top: all(slate(14, { tone: 0.4, moss: 0.9, mossOpen: 0.35, margin: 0.02 })), topTo: D1.R, id: 'd0', tag: 'dais', dens: 0.75 }));
  const floor_ = (f, ctx) => {
    const { s, t } = ctx, r = hypot(s, t), an = atan2(s, -t);
    slate(21, { tone: 0.4, moss: 0.7, mossOpen: 0.2, margin: 0 })(f, ctx);
    for (const rr of [1.15, 1.7]) FX.joint(f, abs(r - rr), 0.004, 0.6, ctx.p);
    { const k = round(an / (36 * DEG)), da = an - k * 36 * DEG; if (r > 1.15) FX.joint(f, abs(sin(da) * r), 0.004, 0.55, ctx.p); }
    FX.inlay(f, abs(ngonInside(10, D1.R, s, t) - 0.09), 0.035, 0.3);
    FX.inlay(f, abs(r - 1.92), 0.018, 0.45); FX.engrave(f, abs(r - 1.86), 0.006, 0.0014, 0.4);
    FX.runes(f, (an + PI) * 1.78, r, 1.75, 0.07, 9, 0.06);
    // ten carved feathers round the ring, quill pointing in
    for (let k = 0; k < 10; k++) { const a = (k + 0.5) * 36 * DEG, cx = sin(a) * 1.43, cy = -cos(a) * 1.43, u = (s - cx) * sin(a) - (t - cy) * cos(a), w = (s - cx) * cos(a) + (t - cy) * sin(a);
      if (abs(u) < 0.2 && abs(w) < 0.08) { const half = 0.055 * sqrt(max(0, 1 - pow(u / 0.2, 2))) * (u < 0 ? 1 : 0.85); FX.carve(f, abs(w) - half, 0.0025, 0.45, 0.35); FX.engrave(f, abs(w), 0.004, 0.0012, 0.5); if (abs(w) < half) FX.engrave(f, abs(((u * 1.0 + abs(w) * 0.8) % 0.022) - 0.011), 0.003, 0.0008); } }
    // claw marks gouged across the floor
    claws(f, s, t, 0.95, -0.95, 0.6, 0.42, 4); claws(f, s, t, -1.25, -0.55, 2.4, 0.36, 4); claws(f, s, t, 1.35, 0.6, -0.4, 0.3, 3);
  };
  L.push(...nBlock({ n: 10, R: D1.R, y0: D1.y0, y1: D1.y1, side: v => all(slate(12 + v, { tone: 0.4 }), moonBand(0.025, 0.11, 4 + v, 0.15)), variants: 2, top: floor_, id: 'd1', tag: 'dais', dens: 0.8, topDens: 0.95, topSub: 4 }));

  // ---- the obelisk's ten-sided plinth
  const P0 = B.plinth[0], P1 = B.plinth[1], PP = at(0, 0, B.pz);
  L.push(...nBlock({ n: 10, R: P0.R, y0: P0.y0, y1: P0.y1, side: all(slate(30, { tone: 0.4 }), runeBand(0.1, 0.1, 5), goldLine(0.05, 0.01, 0.3), goldLine(0.26, 0.01, 0.3)), top: slate(31, { tone: 0.42, mossOpen: 0.4 }), topTo: P1.R, place: PP, id: 'pl0', tag: 'plinth', dens: 0.9 }));
  L.push(...nBlock({ n: 10, R: P1.R, y0: P1.y0, y1: P1.y1, side: v => all(slate(32 + v, { tone: 0.42 }), (f, ctx) => { const w = 2 * P1.R * sin(PI / 10); if (v) claws(f, ctx.s, ctx.t, w * 0.5, 0.14, 0.3, 0.22, 4, 0.026, 0.6, 0.011); else FX.carve(f, FX.starD(ctx.s - w / 2, ctx.t - 0.14, 0.08, 0.035, 10, 0), 0.003, 0.5, 0.7); }), variants: 2, top: slate(34, { tone: 0.44, mossOpen: 0.3 }), place: PP, id: 'pl1', tag: 'plinth', dens: 0.9 }));

  // ---- the obelisk: a slab cut to the tapering outline, the star right through it
  const obFront = (f, ctx) => {
    const { s, t } = ctx; slate(40, { tone: 0.4, vert: true, margin: 0.03, cracks: 0.8 })(f, ctx);
    const dOut = FX.polyD(s, t, OUT);
    FX.inlay(f, abs(dOut + 0.055), 0.014, 0.25); FX.engrave(f, abs(dOut + 0.085), 0.005, 0.0012, 0.2);
    // the star: a copper ring round the cut, rays fanning out, a ring of moons
    const sy = O.star.y, r = hypot(s, t - sy), an = atan2(s, t - sy);
    FX.inlay(f, abs(FX.starD(s, t - sy, O.star.R + 0.035, O.star.r + 0.03, 10, 0)), 0.016, 1);
    FX.engrave(f, abs(r - 0.47), 0.006, 0.0016, 0.8); FX.inlay(f, abs(r - 0.5), 0.012, 0.6);
    { const k = round(an / (18 * DEG)), da = an - k * 18 * DEG; if (r > 0.52 && r < (k % 2 ? 0.6 : 0.7) && abs(s) < halfW(t) - 0.07) FX.engrave(f, abs(sin(da) * r), 0.005, 0.0014, 0.7); }
    // a raven with spread wings under the star, copper-lined
    { const d = ravenD(s, t - 2.42, 0.36); FX.carve(f, d, 0.005, 0.6, 0.25); FX.inlay(f, abs(d + 0.012), 0.008, 0.5); }
    // two crescent moons by its wings, a rune column down the shaft
    for (const sx of [-1, 1]) { const cx = sx * 0.3, cy = 2.95, d = max(hypot(s - cx, t - cy) - 0.07, -(hypot(s - cx - sx * 0.035, t - cy) - 0.062)); FX.carve(f, d, 0.003, 0.5, 0.7); }
    if (t > 1.05 && t < 1.95) FX.runes(f, t, s + 0.05, 0, 0.1, 17, 0.085);
    moonBand(O.y0 + 0.08, 0.12, 6, 0.16)(f, ctx);
    // claw marks: something has climbed it
    claws(f, s, t, -0.3, 1.45, 1.25, 0.42, 4, 0.03, 0.6); claws(f, s, t, 0.28, 1.7, 1.9, 0.36, 4, 0.03, 0.6); claws(f, s, t, 0.15, 3.85, 1.1, 0.3, 3, 0.028, 0.5);
    // the cap: dull copper, beaten, with engraved chevrons
    if (t > O.ys + 0.02) { f.glow = 0; FX.engrave(f, abs(((t - abs(s) * 0.6) % 0.11) - 0.055), 0.01, 0.0016); FX.inlay(f, abs(((t - abs(s) * 0.6 + 0.055) % 0.11) - 0.055), 0.008, 0); FX.inlay(f, abs(t - O.ys - 0.045), 0.03, 0.4); }
    // copper plates where the iron hooks are set into the stone's edges
    for (const [hy] of [[3.0], [2.05]]) for (const sx of [-1, 1]) { const hx = sx * (halfW(hy) - 0.06); const d = max(abs(s - hx) - 0.04, abs(t - hy) - 0.06); if (d < 0) { f.metal = max(f.metal, 0.9); f.glow = 0; } }
  };
  const obSide = (f, ctx) => { slate(41, { tone: 0.38, margin: 0.02 })(f, ctx); };
  L.push(...slab({ outline: OUT, holes: [STAR], z0: -O.d / 2, z1: O.d / 2, front: obFront, back: (f, ctx) => { slate(42, { tone: 0.38, vert: true })(f, ctx); const sy = O.star.y; FX.inlay(f, abs(FX.starD(ctx.s, ctx.t - sy, O.star.R + 0.035, O.star.r + 0.03, 10, 0)), 0.016, 0.6); if (ctx.t > O.ys + 0.02) FX.inlay(f, abs(ctx.t - O.ys - 0.045), 0.03, 0); }, side: obSide, place: at(0, 0, B.pz), id: 'ob', tag: 'obelisk', dens: 1.15, sideDens: 0.75 }));

  // ---- the slab table: two upright slabs and a thick capstone (pal 1: its claw marks glow like embers)
  const legF = all(slate(50, { tone: 0.38, vert: true }), grounded(B.dais[1].y1, 0.12, 5));
  for (const sx of [-1, 1]) L.push(...box({ w: T.legW, d: T.legD, y0: B.dais[1].y1, y1: T.y0, front: all(legF, (f, ctx) => FX.carve(f, FX.starD(ctx.s - T.legW / 2, ctx.t - 0.22, 0.055, 0.024, 10, 0), 0.003, 0.5, 0.8)), side: all(legF, (f, ctx) => claws(f, ctx.s, ctx.t, T.legD / 2, 0.24, 1.6, 0.26, 3, 0.03, 0.8)), top: false, place: at(sx * T.legX, 0, T.z), id: 'leg' + (sx < 0 ? 'L' : 'R'), tag: 'table', pal: 1, dens: 0.9 }));
  const capTop = (f, ctx) => {
    const { s, t } = ctx; slate(55, { tone: 0.44, margin: 0.03, mossOpen: 0.15 })(f, ctx);
    goldStar(0, 0, 0.3, 0.15, { w: 0.014, glow: 0.4 })(f, ctx);
    FX.engrave(f, abs(max(abs(s) - (T.w / 2 - 0.07), abs(t) - (T.d / 2 - 0.07))), 0.006, 0.0014, 0.3);
    { const u = abs(s) - (T.w / 2 - 0.12), v = abs(t) - (T.d / 2 - 0.12); if ((u > -0.05 && u < 0.03 && abs(t) < T.d / 2 - 0.1) || (v > -0.05 && v < 0.03 && abs(s) < T.w / 2 - 0.1)) FX.runes(f, abs(t) > T.d / 2 - 0.17 ? s : t, abs(t) > T.d / 2 - 0.17 ? abs(t) - (T.d / 2 - 0.17) : abs(s) - (T.w / 2 - 0.17), 0, 0.05, 21, 0.045); }
    // the deep claw rakes across the table, glowing like embers when it is lit
    claws(f, s, t, -0.5, 0.12, 0.35, 0.5, 4, 0.036, 1.0, 0.016); claws(f, s, t, 0.55, -0.15, 2.7, 0.46, 4, 0.034, 1.0, 0.016); claws(f, s, t, 0.12, 0.3, -0.2, 0.34, 3, 0.03, 0.9);
  };
  const capFront = (f, ctx) => { slate(56, { tone: 0.42 })(f, ctx); const H = T.y1 - T.y0; for (let k = 0; k < 9; k++) { const cx = (k + 0.5) * T.w / 9; FX.carve(f, FX.starD(ctx.s - cx, ctx.t - H / 2, 0.045, 0.02, 10, 0), 0.0025, 0.5, 0.6); } claws(f, ctx.s, ctx.t, T.w * 0.78, H * 0.5, 0.1, 0.2, 3, 0.028, 0.9, 0.011); };
  L.push(...box({ w: T.w, d: T.d, y0: T.y0, y1: T.y1, front: capFront, side: slate(57, { tone: 0.4 }), top: capTop, under: slate(58, { tone: 0.3 }), place: at(0, 0, T.z), id: 'cap', tag: 'table', pal: 1, dens: 1.0, topDens: 1.35 }));
  return L;
}

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 2.4, HI_STEP = 0.0028;
export const META = {
  floorY: B.dais[1].y1, floorR: B.dais[1].R * cos(PI / 10) - 0.15, stepY: B.dais[0].y1, stepR: B.dais[0].R,
  plinth: { z: B.pz, y: B.plinth[1].y1, R: B.plinth[1].R, y0: B.plinth[0].y1, R0: B.plinth[0].R },
  ob: { z: B.pz, front: B.pz + O.d / 2, back: B.pz - O.d / 2, y0: O.y0, ys: O.ys, apex: O.apex, wb: O.wb, wt: O.wt, star: [0, O.star.y, B.pz], starR: O.star.R,
    hooks: [[-1, 3.0], [1, 3.0], [-1, 2.05], [1, 2.05]].map(([sx, y]) => [sx * (O.wb + (O.wt - O.wb) * (y - O.y0) / (O.ys - O.y0)), y]) },
  table: { y: T.y1, z: T.z, w: T.w, d: T.d, legX: T.legX },
  corners: Array.from({ length: 10 }, (_, k) => { const an = (18 + 36 * k) * DEG, R = B.dais[1].R - 0.3; return [sin(an) * R, B.dais[1].y1, cos(an) * R]; }),
};
