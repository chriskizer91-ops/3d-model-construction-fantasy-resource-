// A07 · The Frostcrown Oracle (Frostcrown Peaks, lonely and cold). A ten-sided ice-blue altar like a flaring chalice on a
// three-step dais, in a ring of five tall frosted pillars (the crown of icicles that floats above them is ice, in the
// dressing). Frosted blue-white stone with silver inlay: six-armed snowflakes, moon friezes, runes, a great silver star
// on the top step, rime (the palette's "moss", here white frost) in every joint and creeping over the treads.
import { FX, nBlock, steps, plain, all, goldStar, moonBand, runeBand, goldLine, cutLine, grounded, ngonInside, at, rotY, DEG } from './shapes.js';
const { abs, hypot, max, min, sin, cos, atan2, PI, floor, round } = Math;
const sst = FX.sst;

export const B = {
  dais: [{ R: 2.85, y0: -0.3, y1: 0.14 }, { R: 1.85, y0: 0.14, y1: 0.34 }, { R: 1.45, y0: 0.34, y1: 0.54 }],
  plinth: { R: 0.92, y0: 0.54, y1: 0.68 }, body: { R0: 0.52, R1: 0.76, y0: 0.68, y1: 1.2 }, top: { R: 0.98, y0: 1.2, y1: 1.32 },
  pillar: { R: 2.36, ang: [36, 108, 180, 252, 324], base: [0.14, 0.44, 0.3], shaft: [0.44, 3.36, 0.21, 0.18], cap: [3.36, 3.58, 0.18, 0.32], abacus: [3.58, 3.7, 0.35] },
};

// ---- carving helpers
// a six-armed snowflake: arms with side branches; returns the distance to its strokes (in the face's metres)
function flakeD(x, y, R) {
  const a = atan2(x, y), sec = PI / 3, k = round(a / sec), a0 = k * sec, ca = cos(a0), sa = sin(a0);
  const u = x * ca - y * sa, v = x * sa + y * ca; // v along the arm, u across it
  let d = FX.segD(u, v, 0, 0, 0, R);
  for (const t of [0.35, 0.6, 0.8]) { const L = R * (0.42 - t * 0.3); d = min(d, FX.segD(abs(u), v, 0, R * t, L * 0.7, R * t + L * 0.7)); }
  return d;
}
// hoarfrost: feathery white rime and fine frost-fern lines, densest where `amt` says
function rime(f, ctx, amt, seed = 1) {
  if (amt <= 0) return;
  const [x, y, z] = ctx.p, n = FX.fbm(x * 3.1 + seed, y * 3.1, z * 3.1, 3) + 0.4 * FX.fbm(x * 13, y * 13 + seed, z * 13, 2);
  const m = amt * sst(0.05, 0.45, n + amt * 0.3); f.moss = max(f.moss, m); f.tone += 0.12 * m;
  const fern = FX.ridge(x * 9 + seed, y * 9 + 0.6 * FX.fbm(x * 2, y * 2, z * 2, 2), z * 9, 0.02); if (fern > 0) { f.d += 0.0008 * fern * amt; f.moss = max(f.moss, fern * amt); f.glow = max(f.glow, 0.25 * fern * amt); }
}
const copies = (list, mats) => { for (const c of list) c.inst = mats.flatMap(m => c.inst.map(i => m.clone().multiply(i))); return list; };

export function charts() {
  const L = [], D = B.dais;
  // ---------------------------------------------------------------- the dais: three ten-sided steps
  const riser = (seed, t0) => v => all(plain(seed + v, { tone: 0.55, var: 0.6, pits: 50, course: 0.22, cuts: 0.58, tool: { a: 0.8, pitch: 0.011, depth: 0.0007 }, moss: 0.9 }), grounded(0, 0.12, 3),
    (f, ctx) => rime(f, ctx, 0.55 * sst(0.1, 0.0, ctx.t) + 0.3 * sst(0.1, 0.18, ctx.t), seed + v), t0 ? runeBand(t0, 0.06, seed + v) : null);
  const tread = (seed, R, Ri) => (f, ctx) => {
    plain(seed, { tone: 0.6, pits: 40, joint: 0.0035, moss: 1, mossOpen: 0.25, tool: { a: 0, pitch: 0.012, depth: 0.0008 } })(f, ctx);
    const dIn = ctx.t, dep = R * cos(PI / 10) - Ri * cos(PI / 10); rime(f, ctx, 0.35 + 0.55 * sst(dep * 0.5, dep, dIn), seed); // drifts against the next riser
    FX.inlay(f, abs(dIn - 0.08), 0.014, 0.6);
    const cell = 0.5, j = abs(ctx.s - round(ctx.s / cell) * cell); if (dIn > 0.03) FX.joint(f, j, 0.0035, 1, ctx.p);
  };
  L.push(...nBlock({ n: 10, R: D[0].R, y0: D[0].y0, y1: D[0].y1, side: riser(10, 0.25), variants: 2, top: tread(14, D[0].R, D[1].R), topTo: D[1].R, id: 'd0', tag: 'dais', dens: 0.7, topDens: 0.8 }));
  L.push(...nBlock({ n: 10, R: D[1].R, y0: D[1].y0, y1: D[1].y1, side: riser(16, 0), variants: 2, top: tread(18, D[1].R, D[2].R), topTo: D[2].R, id: 'd1', tag: 'dais', dens: 0.8, topDens: 0.85 }));
  const floor = (f, ctx) => {
    const { s, t } = ctx, r = hypot(s, t), a = atan2(s, -t);
    FX.stone(f, ctx, { seed: 21, tone: 0.5, var: 0.6, grain: 0.35, rough: 0.00035, pits: 26, cracks: 0.7, wear: 1, joint: 0.0035, moss: 1, mossOpen: 0.2 });
    for (const rr of [0.98]) FX.joint(f, abs(r - rr), 0.0035, 1, ctx.p);
    { const k = round(a / (36 * DEG)), da = a - k * 36 * DEG; if (r > 0.98) FX.joint(f, abs(sin(da) * r), 0.0035, 1, ctx.p); }
    // the great star in silver, a ring of snowflakes round it, the step's border inlaid
    const sd = FX.starD(s, t, 1.32, 0.86, 10, 18 * DEG);
    FX.engrave(f, abs(sd + 0.06), 0.006, 0.0014, 0.6); FX.inlay(f, abs(sd), 0.045, 0.8);
    FX.inlay(f, abs(ngonInside(10, D[2].R, s, t) - 0.06), 0.03, 0.6);
    for (let k = 0; k < 10; k++) { const an = k * 36 * DEG, cx = sin(an) * 1.07, cy = -cos(an) * 1.07; const d = flakeD(s - cx, t - cy, 0.075); FX.engrave(f, d, 0.009, 0.0016, 0.9); }
    rime(f, ctx, 0.25 + 0.6 * sst(1.1, 1.38, r), 7);
    if (r < 0.92) { f.glow = 0; f.metal *= 0.3; }
  };
  L.push(...nBlock({ n: 10, R: D[2].R, y0: D[2].y0, y1: D[2].y1, side: v => all(plain(20 + v, { tone: 0.55, pits: 40, margin: 0.03, moss: 0.9 }), moonBand(0.03, 0.14, 5 + v, 0.21), (f, ctx) => rime(f, ctx, 0.4 * sst(0.06, 0.0, ctx.t), 3)), variants: 2, top: floor, id: 'd2', tag: 'dais', dens: 0.85, topDens: 1.0, topSub: 4 }));

  // ---------------------------------------------------------------- the oracle table: plinth, a flaring chalice body, the top
  const P0 = B.plinth, Bd = B.body, T = B.top;
  L.push(...nBlock({ n: 10, R: P0.R, y0: P0.y0, y1: P0.y1, side: all(plain(30, { tone: 0.52, margin: 0.02, moss: 1 }), cutLine(0.07, 0.006, 0.0014, 0.5)), top: (f, ctx) => { plain(31, { tone: 0.58, moss: 1, mossOpen: 0.4, joint: 0.003 })(f, ctx); rime(f, ctx, 0.6, 9); }, topTo: Bd.R0, id: 'tp', tag: 'table', dens: 0.9 }));
  const bodyF = v => (f, ctx) => {
    const H = hypot(Bd.y1 - Bd.y0, Bd.R1 - Bd.R0), wt = 2 * (Bd.R0 + (Bd.R1 - Bd.R0) * ctx.t / H) * sin(PI / 10), w0 = 2 * Bd.R0 * sin(PI / 10), cs = w0 / 2 + 0, ct = H * 0.47;
    plain(32 + v, { tone: 0.5, var: 0.55, pits: 30, margin: 0.02, cracks: 0.5, moss: 1 })(f, ctx);
    void wt;
    // the face widens upward: centre the emblem on the face's middle line, which leans as it widens
    const mid = w0 / 2 + (ctx.t / H) * 0; const x = ctx.s - mid, y = ctx.t - ct;
    FX.inlay(f, abs(ctx.t - 0.05), 0.012, 0.6); FX.engrave(f, abs(ctx.t - (H - 0.06)), 0.005, 0.0012, 0.4);
    if (v === 0) { const d = flakeD(x, y, 0.15); FX.engrave(f, d, 0.014, 0.003, 1); FX.inlay(f, max(0, abs(hypot(x, y) - 0.19)), 0.01, 0.7); }
    else { const c = max(hypot(x, y) - 0.12, -(hypot(x - 0.05, y + 0.02) - 0.1)); FX.carve(f, c, 0.005, 0.55, 0.9); FX.inlay(f, abs(c + 0.008), 0.006, 0.8); for (const k of [-1, 0, 1]) FX.carve(f, FX.starD(x + 0.06 + k * 0.0, y - 0.0 + k * 0.07, 0.022, 0.009, 5, 0), 0.002, 0.4, 1); }
    FX.runes(f, ctx.s, ctx.t, H - 0.15, 0.05, 3 + v, 0.04);
    rime(f, ctx, 0.5 * sst(0.12, 0.0, ctx.t) + 0.35 * sst(H - 0.1, H, ctx.t), 11 + v);
  };
  L.push(...nBlock({ n: 10, R0: Bd.R0, R1: Bd.R1, y0: Bd.y0, y1: Bd.y1, side: bodyF, variants: 2, top: false, id: 'tb', tag: 'table', dens: 1.3 }));
  const topF = (f, ctx) => {
    const { s, t } = ctx, r = hypot(s, t);
    FX.stone(f, ctx, { seed: 45, tone: 0.5, var: 0.5, grain: 0.35, rough: 0.0003, pits: 22, cracks: 0.4, wear: 1.0, moss: 1, mossOpen: 0.15 });
    goldStar(0, 0, 0.62, 0.4, { w: 0.024, ring: true })(f, ctx);
    FX.inlay(f, abs(ngonInside(10, T.R, s, t) - 0.045), 0.018, 0.7);
    { const d = flakeD(s, t, 0.2); FX.engrave(f, d, 0.012, 0.0022, 1); }
    rime(f, ctx, 0.3 + 0.5 * sst(0.1, 0.0, ngonInside(10, T.R, s, t)), 13);
  };
  L.push(...nBlock({ n: 10, R: T.R, y0: T.y0, y1: T.y1, side: all(plain(40, { tone: 0.52, moss: 1 }), goldLine(0.06, 0.012, 0.7), (f, ctx) => rime(f, ctx, 0.5 * sst(0.07, 0.12, ctx.t), 15)), top: topF, underTo: Bd.R1, under: plain(41, { tone: 0.32, moss: 1 }), id: 'tt', tag: 'table', dens: 1.0, topDens: 1.4, topSub: 3 }));

  // ---------------------------------------------------------------- five tall frosted pillars (one stone, five copies)
  const Pi = B.pillar, [b0, b1, bR] = Pi.base, [s0, s1, sR0, sR1] = Pi.shaft, [c0, c1, cR0, cR1] = Pi.cap, [a0, a1, aR] = Pi.abacus;
  const list = [];
  list.push(...nBlock({ n: 10, R: bR, y0: b0, y1: b1, side: all(plain(50, { tone: 0.52, margin: 0.02, moss: 1 }), grounded(b0, 0.1, 3), cutLine(0.22, 0.006, 0.0014, 0.4), (f, ctx) => rime(f, ctx, 0.6 * sst(0.1, 0.0, ctx.t), 17)),
    top: (f, ctx) => { plain(51, { tone: 0.58, moss: 1, mossOpen: 0.5 })(f, ctx); rime(f, ctx, 0.7, 19); }, topTo: sR0, id: 'pb', tag: 'pillar', dens: 0.8 }));
  const shaftF = v => (f, ctx) => {
    const H = s1 - s0, w = 2 * sR0 * sin(PI / 10), x = ctx.s - w / 2;
    plain(52 + v, { tone: 0.52, var: 0.6, pits: 40, course: 0.48, cuts: 0, tool: { a: 1.2 + v, pitch: 0.012, depth: 0.0007 }, moss: 1, cracks: 0.7 })(f, ctx);
    if (v === 0) { FX.inlay(f, abs(x), 0.01, 0.55); FX.carve(f, FX.starD(x, ctx.t - (H - 0.35), 0.05, 0.022, 10, 0), 0.003, 0.5, 1); }
    else { FX.runes(f, ctx.t, -x + 0.5, 0.5 - 0.03, 0.06, 5, 0.05); const d = flakeD(x, ctx.t - 0.7, 0.04); FX.engrave(f, d, 0.006, 0.0012, 0.8); }
    rime(f, ctx, 0.75 * sst(0.5, 0.0, ctx.t) + 0.6 * sst(H - 0.7, H, ctx.t) + 0.15, 21 + v);
  };
  list.push(...nBlock({ n: 10, R0: sR0, R1: sR1, y0: s0, y1: s1, side: shaftF, variants: 2, top: false, id: 'ps', tag: 'pillar', dens: 0.85 }));
  list.push(...nBlock({ n: 10, R0: cR0, R1: cR1, y0: c0, y1: c1, side: all(plain(56, { tone: 0.55, moss: 1 }), moonBand(0.02, 0.12, 3, 0.13), (f, ctx) => rime(f, ctx, 0.35, 23)), top: false, id: 'pc', tag: 'pillar', dens: 0.85 }));
  list.push(...nBlock({ n: 10, R: aR, y0: a0, y1: a1, side: all(plain(57, { tone: 0.55, moss: 1 }), goldLine(0.06, 0.012, 0.8)), top: (f, ctx) => { plain(58, { tone: 0.6, moss: 1, mossOpen: 0.6 })(f, ctx); rime(f, ctx, 0.9, 25); FX.inlay(f, abs(hypot(ctx.s, ctx.t) - 0.18), 0.014, 0.8); },
    underTo: cR1 * 0.98, under: plain(59, { tone: 0.35, moss: 1 }), id: 'pa', tag: 'pillar', dens: 0.85, topDens: 0.9 }));
  L.push(...copies(list, Pi.ang.map(a => rotY(a * DEG).multiply(at(0, 0, Pi.R)))));
  return L;
}

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 2.4, HI_STEP = 0.0028;
export const META = {
  steps: B.dais.map(t => ({ R: t.R, y: t.y1, y0: t.y0 })),
  floorY: B.dais[2].y1, floorR: B.dais[2].R * cos(PI / 10) - 0.12, topY: B.top.y1, topR: B.top.R * cos(PI / 10) - 0.05,
  plinthY: B.plinth.y1,
  pillars: B.pillar.ang.map(a => [sin(a * DEG) * B.pillar.R, B.pillar.abacus[1], cos(a * DEG) * B.pillar.R, a]),
  pillarCapY: B.pillar.cap[0], pillarR: B.pillar.R,
  corners: Array.from({ length: 10 }, (_, k) => { const an = (18 + 36 * k) * DEG; return [sin(an), cos(an)]; }),
};
