// A02 · The Moonmere Mirror (Mirrormere, dreamy), v2 after Chris's painting. A wide ROUND scrying basin of still,
// star-filled water, its wall standing straight up from the top of three round steps, on a round paved terrace.
// Round the top of the basin's wall runs a band of the moon's phases in silver (full at the front); on its front a
// plaque with the game's ten-pointed star in gold inside a gold ring; silver leafy vines carved either side and all the
// way round. Behind it, nine slender SQUARE pillars stand in a half ring on the terrace (plinths, long carved panels,
// capitals); their silver crescent moons, the red and gold threads with bells and the hanging cloths are dressing.
import { FX, lathe, strip, slab, pillar, plain, all, cutLine, grounded, at, rotY, DEG } from './shapes.js';
const { abs, hypot, max, min, sin, cos, atan2, sqrt, PI, round } = Math;
const TAU = 2 * PI;

export const B = {
  apron: { R: 3.95, y: 0.06 },
  steps: [{ R: 3.06, y0: 0.06, y1: 0.24 }, { R: 2.73, y0: 0.24, y1: 0.42 }, { R: 2.4, y0: 0.42, y1: 0.6 }],
  wall: { R: 2.05, y0: 0.6, y1: 1.38 },
  rim: { R: 2.15, y0: 1.38, y1: 1.46, ri: 1.85, water: 1.39 },
  plaque: { w: 0.66, h: 0.44, yc: 0.335 },
  pil: { r: 3.38, n: 9, step: 26 * DEG, bw: 0.56, pw: 0.28, cw: 0.44, yb: 0.72, yc: 3.08, y1: 3.28 },
};
const WL = B.wall, RM = B.rim, PL = B.pil;
const multi = (list, places) => { for (const c of list) c.inst = places.flatMap(P => c.inst.map(m => P.clone().multiply(m))); return list; };
// the pillars' angles (from +z toward +x): a half ring round the back, the outer two a little in front of the middle
export const pilAngles = () => Array.from({ length: PL.n }, (_, k) => PI + (k - (PL.n - 1) / 2) * PL.step);
const pilPlaces = () => pilAngles().map(a => at(sin(a) * PL.r, 0, cos(a) * PL.r).multiply(rotY(a)));

// a moon at phase: lit fraction f (0 new .. 1 full), waxing (lit on the right) or waning; sdf of the lit part
function moonLit(x, y, r, f, waxing) {
  const dd = hypot(x, y) - r; if (f > 0.98) return dd; if (f < 0.02) return 1;
  const q = sqrt(max(0, r * r - y * y)), xt = (1 - 2 * f) * q, xs = waxing ? x : -x;
  return max(dd, (xt - xs) * 0.8);
}
// an ellipse's rough signed distance (a leaf), centred at (x, y), long axis a at angle th, half-width b
function leafD(x, y, a, b, th) { const c = cos(th), s = sin(th), u = x * c + y * s, v = -x * s + y * c, k = hypot(u / a, v / b); return (k - 1) * min(a, b); }
// a silver leafy vine running along x (stem wavy about y = 0, amplitude A, wavelength L), leaves on alternate sides
function vineD(x, y, A, L, leafLen) {
  const k = TAU / L, yy = A * sin(k * x), slope = A * k * cos(k * x), dStem = abs(y - yy) / sqrt(1 + slope * slope);
  let leaf = 9;
  for (const off of [0, 0.5]) {
    const j = round(x / L - off), up = off === 0 ? 1 : -1;
    for (const dx of [0.1, 0.3]) {
      const xc = (j + off) * L + L * dx, yc = A * sin(k * xc), sl = atan2(A * k * cos(k * xc), 1), th = sl + up * (dx < 0.2 ? 0.9 : 0.6), ll = leafLen * (dx < 0.2 ? 1 : 0.75);
      const cx = xc + cos(th) * ll * 0.95, cy = yc + sin(th) * ll * 0.95;
      leaf = min(leaf, leafD(x - cx, y - cy, ll, ll * 0.4, th));
    }
  }
  return { stem: dStem, leaf };
}
function vineCarve(f, x, y, A, L, leafLen, glow = 0.35) {
  const v = vineD(x, y, A, L, leafLen);
  FX.relief(f, v.stem - 0.004, 0.0025); FX.inlay(f, v.stem, 0.007, glow);
  if (v.leaf < 0.004) { FX.relief(f, v.leaf, 0.003); f.metal = max(f.metal, 0.9 * FX.sst(0.001, -0.002, v.leaf)); f.glow = max(f.glow, glow * 0.6 * FX.sst(0.001, -0.003, v.leaf)); FX.engrave(f, abs(v.leaf + 0.005), 0.0025, 0.0006, 0); }
}

export function charts() {
  const L = [];
  // ---- the terrace: a ring of worn flagstones under the pillars, with a low edge
  const AP = B.apron, S0 = B.steps[0];
  const flags = (seed, rings) => (f, ctx) => {
    FX.stone(f, ctx, { seed, tone: 0.5, var: 0.6, grain: 0.3, rough: 0.0004, pits: 30, cracks: 0.7, wear: 1, moss: 0.8, mossOpen: 0.3 });
    const r = hypot(ctx.p[0], ctx.p[2]), an = atan2(ctx.p[0], ctx.p[2]);
    for (const rr of rings) FX.joint(f, abs(r - rr), 0.0035, 0.7, ctx.p);
    const band = rings.filter(rr => rr < r).length, n = 64 + band * 16, ph = band * 0.37, q = an / TAU * n + ph, d = abs(q - round(q)) * TAU / n * r;
    FX.joint(f, d, 0.0035, 0.7, ctx.p);
  };
  L.push(...lathe({ profile: [[AP.R, 0], [AP.R, AP.y]], seg: 16, nu: 6, field: all(plain(2, { tone: 0.45, margin: 0.012, cuts: 0.55 }), grounded(0, 0.08, 2)), id: 'apS', tag: 'dais', dens: 0.35, edges: { t0: 'inner', t1: 'edge' } }));
  L.push(...lathe({ profile: [[AP.R, AP.y], [S0.R, AP.y]], seg: 16, nu: 6, field: flags(3, [3.6]), id: 'apT', tag: 'dais', dens: 0.6, edges: { t0: 'edge', t1: 'inner' } }));

  // ---- three round steps: plain risers with a ruled line, flagstone treads
  B.steps.forEach((S, i) => {
    const Rn = i < 2 ? B.steps[i + 1].R : WL.R, H = S.y1 - S.y0;
    const riser = all(plain(10 + i, { tone: 0.52, pits: 44, cuts: 0.62, margin: 0.016, cracks: 0.6, tool: { a: 0.9, pitch: 0.011, depth: 0.0006 } }), cutLine(H - 0.025, 0.005, 0.0012), i === 0 ? grounded(S.y0, 0.1, 3) : null);
    L.push(...lathe({ profile: [[S.R, S.y0], [S.R, S.y1]], seg: 16, nu: 6, field: riser, id: 'st' + i, tag: 'dais', dens: 0.85, edges: { t0: 'inner', t1: 'edge' } }));
    const rings = i === 2 ? [2.22] : [(S.R + Rn) / 2];
    const tread = all(flags(14 + i, rings), (f, ctx) => { const r = hypot(ctx.p[0], ctx.p[2]); FX.engrave(f, abs(r - (S.R - 0.04)), 0.005, 0.0012, 0); });
    L.push(...lathe({ profile: [[S.R, S.y1], [Rn, S.y1]], seg: 16, nu: 6, field: tread, id: 'tr' + i, tag: 'dais', dens: 0.85, edges: { t0: 'edge', t1: 'inner' } }));
  });

  // ---- the basin's wall: ten pieces round. Silver vines below, the moon band above, ruled lines and a base moulding
  const H = WL.y1 - WL.y0, Sb = TAU * WL.R / 10, MB0 = H - 0.2, MBH = 0.15, NM = 50;
  const wallF = k => (f, ctx) => {
    FX.stone(f, ctx, { seed: 60 + k, tone: 0.56, var: 0.55, grain: 0.3, rough: 0.0003, pits: 22, cracks: 0.45, wear: 0.8, moss: 0.35 });
    const s = ctx.s, t = ctx.t; let th = s / WL.R; th = ((th + PI) % TAU + TAU) % TAU - PI;
    // the base moulding and ruled lines
    FX.engrave(f, abs(t - 0.06), 0.008, 0.0018); FX.engrave(f, abs(t - 0.09), 0.004, 0.001);
    FX.inlay(f, abs(t - (MB0 - 0.012)), 0.007, 0.6); FX.inlay(f, abs(t - (MB0 + MBH + 0.012)), 0.007, 0.6); FX.engrave(f, abs(t - (H - 0.012)), 0.006, 0.0014);
    // the moon band: fifty moons round, full at the front, new at the back
    { const j = round(th / (TAU / NM)), x = (th - j * TAU / NM) * WL.R, y = t - (MB0 + MBH / 2), r = 0.052, jj = ((j % NM) + NM) % NM;
      const ph = 0.5 + 0.5 * cos(jj / NM * TAU * 5), waxing = sin(jj / NM * TAU * 5) < 0;
      const disc = hypot(x, y) - r;
      if (disc < 0) { FX.carve(f, disc, 0.0022, 0.45, 0); const lit = moonLit(x, y, r, ph, waxing); if (lit < 0) { f.d -= 0.0018 * FX.sst(0, -0.003, lit); f.metal = max(f.metal, FX.sst(0.0005, -0.0015, lit)); f.glow = max(f.glow, 0.9 * FX.sst(0.0005, -0.002, lit)); } }
      FX.inlay(f, abs(disc - 0.009), 0.0045, 0.6);
      const xm = x - (x > 0 ? 1 : -1) * TAU / NM * WL.R * 0.5; FX.carve(f, FX.starD(xm, y, 0.012, 0.005, 5, 0), 0.0015, 0.4, 0.7); }
    // the lower field: dressed blocks, and a silver vine running round (on the front it parts round the plaque)
    { const cuts = abs(s - round(s / (Sb / 2)) * (Sb / 2)); if (t > 0.12 && t < MB0 - 0.03) FX.joint(f, cuts, 0.003, 0.4, ctx.p); }
    if (t > 0.13 && t < MB0 - 0.04) {
      const yc = (0.13 + MB0 - 0.04) / 2, x = th * WL.R, front = abs(th) < 0.5;
      if (!(front && abs(x) < B.plaque.w / 2 + 0.03)) {
        if (front) { const sx = abs(x) - B.plaque.w / 2 - 0.02; vineCarve(f, sx, t - yc, 0.07 * FX.sst(0, 0.15, sx), 0.42, 0.065, 0.45); }
        else vineCarve(f, x, t - yc, 0.06, 0.44, 0.055, 0.3);
      }
    }
    f.moss = max(f.moss, 0.5 * FX.sst(0.1, 0.0, t) * FX.sst(-0.2, 0.3, FX.fbm(s * 5, t * 5, 3, 2)));
  };
  for (let k = 0; k < 10; k++) {
    const s0 = (k - 0.5) * Sb, fk = wallF(k);
    L.push(...strip({ S: Sb, T: H, nu: 8, nv: 2, P: (s, t) => { const th = (s0 + s) / WL.R; return [WL.R * sin(th), WL.y0 + t, WL.R * cos(th)]; }, field: (f, ctx) => fk(f, { ...ctx, s: ctx.s + s0 }), id: 'wl' + k, tag: 'basin', dens: k === 0 || k === 1 || k === 9 ? 1.3 : 1.0, edges: { s0: 'seam', s1: 'seam', t0: 'inner', t1: 'inner' } }));
  }
  // the front plaque: the ten-pointed star in gold in a gold ring (its own palette: gold metal)
  { const PQ = B.plaque, w = PQ.w / 2, h = PQ.h / 2, zc = sqrt(WL.R * WL.R - w * w), c = 0.05;
    const outline = [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]];
    const plaqF = (f, ctx, x, y) => {
      FX.stone(f, ctx, { seed: 70, tone: 0.5, var: 0.5, grain: 0.3, rough: 0.0003, pits: 18, cracks: 0.25, wear: 0.7, moss: 0.15, margin: 0.02 });
      const box = max(abs(x) - (w - 0.045), abs(y) - (h - 0.045));
      FX.carve(f, box, 0.006, 0.4, 0); FX.engrave(f, abs(box + 0.012), 0.005, 0.0012, 0.3);
      const sd = FX.starD(x, y, 0.165, 0.1, 10, 0);
      FX.relief(f, sd, 0.004); FX.inlay(f, abs(sd), 0.016, 1.0); FX.engrave(f, abs(sd + 0.022), 0.004, 0.001, 0.5);
      const rr = hypot(x, y); FX.inlay(f, abs(rr - 0.185), 0.008, 0.7); FX.engrave(f, abs(rr - 0.2), 0.004, 0.001, 0.4);
      for (const [cx, cy] of [[-w + 0.075, h - 0.075], [w - 0.075, h - 0.075], [-w + 0.075, -h + 0.075], [w - 0.075, -h + 0.075]]) FX.carve(f, FX.starD(x - cx, y - cy, 0.025, 0.011, 5, 0), 0.002, 0.4, 0.6);
    };
    const fr = (f, ctx) => plaqF(f, ctx, ctx.s, ctx.t);
    L.push(...slab({ outline, z0: -0.08, z1: 0.0, front: fr, back: false, side: plain(71, { tone: 0.48, margin: 0.005 }), place: at(0, WL.y0 + PQ.yc, zc + 0.06), id: 'pq', tag: 'basin', dens: 1.6, pal: 1 }));
  }
  // the rim: a broad flat ring with silver lines and small stars, its outer edge, its underside, and the inner wall
  const rimF = (f, ctx) => {
    FX.stone(f, ctx, { seed: 64, tone: 0.6, var: 0.45, grain: 0.3, rough: 0.0003, pits: 20, cracks: 0.3, wear: 1.2, moss: 0.2, mossOpen: 0.1 });
    const r = hypot(ctx.p[0], ctx.p[2]), an = atan2(ctx.p[0], ctx.p[2]);
    FX.inlay(f, abs(r - (RM.ri + 0.035)), 0.008, 0.7); FX.engrave(f, abs(r - (RM.R - 0.03)), 0.005, 0.0012, 0.3);
    const q = an / TAU * 30, j = round(q), x = (q - j) * TAU / 30 * r, y = r - (RM.R + RM.ri) / 2 - 0.01;
    FX.carve(f, FX.starD(x, y, 0.028, 0.012, 10, 0), 0.002, 0.4, 0.8);
  };
  L.push(...lathe({ profile: [[RM.R, RM.y1], [RM.ri, RM.y1]], seg: 10, nu: 8, field: rimF, id: 'rmT', tag: 'basin', dens: 1.2, edges: { t0: 'edge', t1: 'edge' } }));
  L.push(...lathe({ profile: [[RM.R, RM.y0], [RM.R, RM.y1]], seg: 10, nu: 8, field: all(plain(65, { tone: 0.56, margin: 0.008 }), cutLine(0.04, 0.004, 0.001, 0.3)), id: 'rmE', tag: 'basin', dens: 1.0, edges: { t0: 'edge', t1: 'edge' } }));
  L.push(...lathe({ profile: [[WL.R, RM.y0], [RM.R, RM.y0]], seg: 10, nu: 8, field: plain(66, { tone: 0.4 }), id: 'rmU', tag: 'basin', dens: 0.3, edges: { t0: 'inner', t1: 'edge' } }));
  L.push(...lathe({ profile: [[RM.ri, RM.y1], [RM.ri, RM.water - 0.04]], seg: 10, nu: 8, field: (f, ctx) => { plain(67, { tone: 0.42, moss: 0.6, mossOpen: 0.3, wear: 0.4 })(f, ctx); f.moss = max(f.moss, 0.6 * FX.sst(0.04, 0.07, ctx.t)); }, id: 'rmI', tag: 'basin', dens: 0.6, edges: { t0: 'edge', t1: 'inner' } }));

  // ---- nine square pillars: a moulded plinth, a long shaft with a carved panel of lozenges, a capital
  const Hb = PL.yb - B.apron.y, Hs = PL.yc - PL.yb, Hc = PL.y1 - PL.yc;
  const baseF = (f, ctx) => {
    plain(80, { tone: 0.5, margin: 0.014, cracks: 0.6, moss: 0.8 })(f, ctx);
    const t = ctx.t, x = ctx.s - PL.bw / 2;
    FX.engrave(f, abs(t - 0.08), 0.01, 0.0022); FX.engrave(f, abs(t - (Hb - 0.06)), 0.008, 0.0018); FX.inlay(f, abs(t - (Hb - 0.035)), 0.006, 0.5);
    const pd = max(abs(x) - 0.17, abs(t - Hb * 0.48) - 0.16); FX.carve(f, pd, 0.005, 0.4, 0); FX.engrave(f, abs(pd + 0.012), 0.004, 0.001, 0.3);
    const y = t - Hb * 0.48, cr = max(hypot(x, y) - 0.075, -(hypot(x - 0.03, y + 0.012) - 0.066)); FX.relief(f, cr, 0.004); f.metal = max(f.metal, FX.sst(0.001, -0.002, cr) * 0.9); f.glow = max(f.glow, 0.5 * FX.sst(0.001, -0.002, cr));
    grounded(B.apron.y, 0.12, 4)(f, ctx);
  };
  const shaftF = (f, ctx) => {
    plain(82, { tone: 0.56, var: 0.5, pits: 26, margin: 0.012, cracks: 0.5, moss: 0.5 })(f, ctx);
    const x = ctx.s - PL.pw / 2, t = ctx.t;
    const panel = max(abs(x) - (PL.pw / 2 - 0.04), abs(t - Hs / 2) - (Hs / 2 - 0.09));
    FX.engrave(f, abs(panel), 0.006, 0.0016, 0); FX.inlay(f, abs(panel + 0.014), 0.004, 0.4);
    if (panel < -0.02) {
      const P_ = 0.16, j = round((t - 0.09) / P_), y = t - 0.09 - j * P_, dz = abs(x) / 0.085 + abs(y) / (P_ * 0.5) - 1;
      FX.relief(f, dz * 0.04, 0.0035); FX.engrave(f, abs(dz) * 0.04, 0.004, 0.0012, 0.3);
      const st = FX.starD(x, y, 0.026, 0.011, 10, 0); FX.carve(f, st, 0.0018, 0.4, 0.15); f.metal = max(f.metal, 0.8 * FX.sst(0.001, -0.002, st + 0.004));
    }
  };
  const capF = (f, ctx) => {
    plain(84, { tone: 0.55, margin: 0.01, moss: 0.4 })(f, ctx);
    const t = ctx.t, x = ctx.s - PL.cw / 2;
    FX.engrave(f, abs(t - 0.035), 0.008, 0.0018); FX.inlay(f, abs(t - (Hc - 0.035)), 0.006, 0.6);
    const y = t - Hc * 0.5; for (const cx of [-0.13, 0, 0.13]) FX.carve(f, FX.starD(x - cx, y, 0.028, 0.012, 10, 0), 0.002, 0.4, 0.6);
  };
  const ledge = plain(86, { tone: 0.55, mossOpen: 0.3, moss: 0.6 });
  multi(pillar({ bw: PL.bw, pw: PL.pw, cw: PL.cw, y0: B.apron.y, yb: PL.yb, yc: PL.yc, y1: PL.y1, base: baseF, shaft: shaftF, cap: capF, ledge, id: 'pi', tag: 'cols' }), pilPlaces()).forEach(c => L.push(c));
  return L;
}

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 2.4, HI_STEP = 0.0028;
export const META = {
  apronY: B.apron.y, apronR: B.apron.R,
  floorY: B.steps[2].y1, floorR: B.steps[2].R,
  steps: B.steps.map((t, i) => ({ R: t.R, y: t.y1, Rin: i < 2 ? B.steps[i + 1].R : WL.R })),
  wallR: WL.R, wallY0: WL.y0, wallY1: WL.y1,
  rimY: RM.y1, rimR: RM.R, rimIn: RM.ri, waterY: RM.water, waterR: RM.ri - 0.005,
  plaque: { ...B.plaque, z: sqrt(WL.R * WL.R - B.plaque.w * B.plaque.w / 4) + 0.06 },
  cols: pilAngles().map(a => [sin(a) * PL.r, PL.y1, cos(a) * PL.r, a]),
  colTop: PL.y1, colBase: PL.yb, colCap: PL.yc, colBW: PL.bw, colPW: PL.pw, colCW: PL.cw, colR: PL.r,
};
