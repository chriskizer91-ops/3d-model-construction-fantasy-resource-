// A10 · The Drowned Lamp of the Fen (Bogmire Fen, the creepiest). An old ten-sided altar half-sunk in black fen water
// and leaning hard to one side, its drowned star dais tipped the other way so only one broken edge breaks the surface.
// Behind it a leaning standing stone with a round "lamp window" cut through it (the drowned lamp hangs in it), a fallen
// column drum lying in the water to the right, a broken column stump at the back left and three sunk stepping stones
// leading in from the front. Peat-brown stone, tarnished bronze inlay, sickly green glowing runes, a weeping eye.
// Water level is WL (world y). Every chart that crosses it gets a real waterline (stain, scum line, slime below), so
// charts that would otherwise be shared round a shape are split (variants / one-copy lathes) where the tilt matters.
import { FX, nBlock, ngonFace, slab, lathe, box, plain, all, goldStar, moonBand, ngonInside, circlePts, at, rotY, rotZ, rotX, DEG, THREE } from './shapes.js';
const { abs, hypot, max, min, sin, cos, PI, atan2, sqrt, pow } = Math;

export const WL = 0.04;   // the black water's surface (world y); the bog ground round the pool is at 0
// where each piece stands, and how it leans
const M_ALT = at(0.05, 0, -0.05).multiply(rotZ(-0.19)).multiply(rotX(0.085));      // the altar: leans right and a little forward
const M_DAIS = at(0.05, 0, 0.05).multiply(rotZ(-0.085)).multiply(rotX(0.055));      // the drowned dais: its front-left edge breaks the water
const M_STELE = at(-1.12, 0, -1.55).multiply(rotY(0.32)).multiply(rotZ(0.11)).multiply(rotX(-0.13));  // the lamp stone: leans back and left
const M_DRUM = at(2.25, 0.03, -0.35).multiply(rotY(0.55)).multiply(rotZ(PI / 2 - 0.05)); // a fallen column drum, half under
const M_STUMP = at(-2.05, 0, -0.75).multiply(rotZ(0.09)).multiply(rotX(-0.07));     // a broken column stump
const STEPS = [[0.15, 2.62, 0.62, 0.44, 0.1, -0.06, 0.05, 0.12], [-0.38, 3.22, 0.56, 0.42, 0.06, 0.08, -0.06, -0.2], [0.2, 3.82, 0.6, 0.46, 0.03, -0.05, -0.08, 0.15]];
const M_STEP = STEPS.map(([x, z, , , top, rx, rz, ry]) => at(x, WL + top - 0.22, z).multiply(rotY(ry)).multiply(rotZ(rz)).multiply(rotX(rx)));

export const B = {
  dais: { R: 2.15, y0: -0.4, y1: -0.04 },
  body: { R: 0.74, y0: -0.62, y1: 0.8 }, top: { R: 0.98, y0: 0.8, y1: 0.97 },
  stele: { w: 0.46, y0: -0.5, d: 0.15, win: { y: 1.86, r: 0.2 } },
  drum: { r: 0.27, h: 0.74 }, stump: { r: 0.25, y0: -0.5, y1: 0.98 },
};

// ------------------------------------------------------------------ helpers of this altar's own
const wpt = (M, p) => { const e = M.elements; return [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]]; };
const wy = (M, p) => { const e = M.elements; return e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13]; };
const S = FX.sst;
// the waterline: drowned stone below (dark, slick, weed), a pale crust of scum at the surface, a wet stain and moss
// creeping up above it, and dark streaks where the fen water has run down
const wet = (M, o = {}) => (f, ctx) => {
  const P = ctx.p, [x, y, z] = wpt(M, P), n = FX.fbm(x * 3.1, y * 2.2 + 3, z * 3.1, 3), n2 = FX.fbm(x * 9, y * 9, z * 9 + 5, 2), d = y - WL + 0.05 * n;
  if (d < 0) { const k = S(0, -0.12, d); f.tone -= 0.26 * k + 0.05; f.ink *= 1 - 0.25 * k; f.moss = max(f.moss, (0.55 + 0.35 * n2) * k); f.d += 0.0008 * k * (0.5 + 0.5 * n2); return; }
  const scum = S(0.035, 0.004, d) * (0.6 + 0.4 * n2); f.tone += 0.16 * scum; f.moss = max(f.moss, 0.35 * scum);
  const stain = S(0.42 + 0.15 * n, 0.0, d); f.tone -= 0.2 * stain * (1 - scum); f.ink *= 1 - 0.18 * stain;
  f.moss = max(f.moss, (o.moss ?? 0.9) * S(0.3 + 0.12 * n2, 0.02, d) * S(-0.15, 0.35, n2 + 0.2));
  if (o.streak !== 0) { const k = FX.noise(ctx.s * 26 + 3, 0.3, 7.1) + 0.5 * FX.noise(ctx.s * 61, 0.7, 2); f.tone -= 0.07 * S(0.25, 0.75, k) * S(1.4, 0.2, d); }
};
// an almond eye (two arcs), with an iris and a goat's slit pupil: sdf < 0 inside the eye
const eyeD = (x, y, a, b) => { const R = (a * a + b * b) / (2 * b), c = R - b; return max(hypot(x, y - c) - R, hypot(x, y + c) - R); };
// a long wandering crack, as a polyline (s, t) points, glowing faintly green inside
const crackD = (s, t, pts) => { let d = 9; for (let i = 1; i < pts.length; i++) d = min(d, FX.segD(s, t, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return d; };
const crack = (pts, w = 0.009, glow = 0.55) => (f, ctx) => { const d = crackD(ctx.s, ctx.t, pts); if (d < w * 3) { const k = S(w, 0, d); f.d += 0.006 * k; f.ink *= 1 - 0.6 * k; f.tone -= 0.12 * S(w * 3, 0, d); f.glow = max(f.glow, glow * S(w * 0.6, 0, d)); f.moss = max(f.moss, 0.5 * S(w * 2.6, w, d)); } };
// a vertical column of runes (runes along t), centred on s = cs
const runeCol = (cs, h, seed, t0 = -9, t1 = 9) => (f, ctx) => { if (ctx.t > t0 && ctx.t < t1) FX.runes(f, ctx.t, ctx.s - cs + h / 2, 0, h, seed, h * 0.68); };

export function charts() {
  const L = [];
  // ---- the drowned dais: one ten-sided step, its top a single face with a drowned bronze star and a ring of moons
  const D = B.dais;
  const dSide = v => all(plain(10 + v, { tone: 0.44, pits: 40, cracks: 0.9, moss: 0.9, tool: { a: 0.9, pitch: 0.012, depth: 0.0007 } }), moonBand(0.08, 0.16, 5 + v, 0.23), wet(M_DAIS.clone().multiply(rotY(v * 36 * DEG))));
  L.push(...nBlock({ n: 10, R: D.R, y0: D.y0, y1: D.y1, side: dSide, variants: 10, top: false, place: M_DAIS, id: 'ds', tag: 'dais', dens: 0.75 }));
  const daisTop = (f, ctx) => {
    const { s, t } = ctx, r = hypot(s, t);
    FX.stone(f, ctx, { seed: 21, tone: 0.42, var: 0.7, grain: 0.35, rough: 0.0005, pits: 30, cracks: 1.1, wear: 1.2, joint: 0.004, moss: 0.9, mossOpen: 0.45 });
    for (const rr of [0.95, 1.55]) FX.joint(f, abs(r - rr), 0.004, 0.7, ctx.p);
    { const an = atan2(s, -t), k = Math.round(an / (36 * DEG)), da = an - k * 36 * DEG; if (r > 0.95) FX.joint(f, abs(sin(da) * r), 0.004, 0.7, ctx.p); }
    const sd = FX.starD(s, t, 1.72, 1.0, 10, 18 * DEG);
    FX.engrave(f, abs(sd + 0.07), 0.006, 0.0014, 0.4); FX.inlay(f, abs(sd), 0.045, 0.5);
    FX.engrave(f, abs(r - 1.84), 0.008, 0.0016, 0.7); FX.inlay(f, abs(ngonInside(10, D.R, s, t) - 0.09), 0.05, 0.4);
    for (let k = 0; k < 20; k++) { const an = (k + 0.5) * 18 * DEG, cx = sin(an) * 1.84, cy = -cos(an) * 1.84, du = s - cx, dv = t - cy; const ph = k % 4;
      const sdf = ph === 0 ? hypot(du, dv) - 0.05 : ph === 2 ? FX.starD(du, dv, 0.05, 0.022, 5, 0) : max(hypot(du, dv) - 0.05, -(hypot(du - (ph === 1 ? 0.028 : -0.028), dv) - 0.046)); FX.carve(f, sdf, 0.0022, 0.45, 0.7); }
    crack([[-2.0, 0.3], [-1.5, 0.42], [-1.1, 0.2], [-0.7, 0.35], [-0.2, 0.1]], 0.01, 0.4)(f, ctx);
    wet(M_DAIS, { streak: 0, moss: 1 })(f, ctx);
  };
  L.push(...ngonFace({ n: 10, R: D.R, y: D.y1, field: daisTop, place: M_DAIS, tag: 'dais', id: 'dT', dens: 0.7, sub: 3 }));

  // ---- the altar: a ten-sided body (a weeping eye on the front, moons and stars round the others, a green rune band),
  // an overhanging top slab with a cracked bronze star. Every side its own chart, so its waterline is true.
  const Bd = B.body, T = B.top, H = Bd.y1 - Bd.y0, w = 2 * Bd.R * sin(PI / 10);
  const bodyF = v => (f, ctx) => {
    const { s, t } = ctx, cs = s - w / 2;
    plain(32 + v, { tone: 0.5, var: 0.75, pits: 34, margin: 0.025, cracks: 0.9, moss: 0.8, wear: 1.3 })(f, ctx);
    FX.engrave(f, abs(t - (H - 0.05)), 0.006, 0.0014); FX.inlay(f, abs(t - (H - 0.2)), 0.012, 0.45);
    FX.runes(f, s, t, H - 0.165, 0.09, 3 + v, 0.06);
    FX.engrave(f, abs(t - (H - 0.215)), 0.005, 0.0012);
    if (v === 0) {      // the weeping eye
      const ey = H - 0.44, e = eyeD(cs, t - ey, 0.17, 0.085), ir = hypot(cs, t - ey) - 0.062, pu = hypot(cs / 0.042, (t - ey) / 0.016) - 1;
      FX.carve(f, e, 0.006, 0.55, 0.25); FX.inlay(f, abs(e + 0.008), 0.008, 0.6); FX.relief(f, ir, 0.004); FX.engrave(f, abs(ir), 0.006, 0.0016, 0.9); FX.carve(f, pu * 0.016, 0.005, 0.85, 1.0);
      for (const [x0, k] of [[-0.07, 1], [0.0, 1.4], [0.07, 0.9]]) { const tt = ey - 0.07 - t; if (tt > 0 && tt < 0.5 * k) { const xx = x0 + 0.012 * sin(tt * 26 + x0 * 40), d = abs(cs - xx); FX.engrave(f, d, 0.009 * (1 - tt / (0.6 * k)), 0.002, 0.85); } }
      // lashes, a star above it
      for (let k = -3; k <= 3; k++) { const a = k * 0.32, x0 = sin(a) * 0.15, y0 = ey + cos(a) * 0.06 + 0.035; FX.engrave(f, FX.segD(cs, t, x0, y0, x0 * 1.25, y0 + 0.045), 0.006, 0.0014, 0.4); }
    } else if (v % 2) { const cy = H - 0.48, d = max(hypot(cs, t - cy) - 0.1, -(hypot(cs - 0.05, t - cy - 0.01) - 0.088)); FX.carve(f, d, 0.005, 0.5, 0.5); FX.inlay(f, abs(hypot(cs, t - cy) - 0.14), 0.008, 0.35); }
    else { const cy = H - 0.48; FX.carve(f, FX.starD(cs, t - cy, 0.11, 0.05, 10, 0), 0.005, 0.5, 0.6); FX.engrave(f, abs(hypot(cs, t - cy) - 0.14), 0.006, 0.0014, 0.3); }
    if (v === 3 || v === 7) crack([[0.02, 0.2], [0.12, 0.55], [0.08, 0.8], [0.2, 1.05], [0.15, 1.2]], 0.007, 0.45)(f, ctx);
    wet(M_ALT.clone().multiply(rotY(v * 36 * DEG)))(f, ctx);
  };
  L.push(...nBlock({ n: 10, R: Bd.R, y0: Bd.y0, y1: Bd.y1, side: bodyF, variants: 10, top: false, place: M_ALT, id: 'tb', tag: 'table', dens: 1.3 }));
  const topF = (f, ctx) => {
    const { s, t } = ctx, r = hypot(s, t);
    FX.stone(f, ctx, { seed: 45, tone: 0.4, var: 0.6, grain: 0.35, rough: 0.0004, pits: 26, cracks: 0.7, wear: 1.3, moss: 0.8, mossOpen: 0.3 });
    goldStar(0, 0, 0.7, 0.42, { w: 0.03, glow: 0.3, ring: true })(f, ctx);
    FX.inlay(f, abs(ngonInside(10, T.R, s, t) - 0.055), 0.022, 0.35);
    FX.engrave(f, abs(r - 0.2), 0.007, 0.0016, 0.9);
    for (let k = 0; k < 10; k++) { const an = k * 36 * DEG, cx = sin(an) * 0.33, cy = -cos(an) * 0.33; FX.carve(f, hypot(s - cx, t - cy) - 0.022, 0.003, 0.5, 0.8); }
    crack([[-0.98, -0.1], [-0.7, -0.02], [-0.45, -0.16], [-0.18, -0.08], [0.05, -0.22], [0.3, -0.15], [0.55, -0.35], [0.8, -0.3]], 0.008, 0.6)(f, ctx);
    wet(M_ALT, { streak: 0, moss: 0.6 })(f, ctx);
  };
  L.push(...nBlock({ n: 10, R: T.R, y0: T.y0, y1: T.y1, side: v => all(plain(40 + v, { tone: 0.46, wear: 1.4, cracks: 0.6 }), FX.inlay ? (f, ctx) => FX.inlay(f, abs(ctx.t - 0.085), 0.012, 0.4) : null, wet(M_ALT.clone().multiply(rotY(v * 36 * DEG)), { streak: 0 })), variants: 5,
    top: topF, underTo: Bd.R, under: plain(41, { tone: 0.3, moss: 1, mossOpen: 0.4 }), place: M_ALT, id: 'tt', tag: 'table', dens: 1.1, topDens: 1.45, topSub: 3 }));

  // ---- the lamp stone: a leaning stele with a round window cut through it (the drowned lamp hangs in it)
  const St = B.stele, wy0 = St.win.y, outline = [[-St.w, St.y0], [St.w, St.y0], [St.w * 0.95, 1.6], [St.w * 0.88, 2.0], [St.w * 0.66, 2.3], [St.w * 0.36, 2.46], [0.05, 2.43], [-0.07, 2.52], [-St.w * 0.4, 2.44], [-St.w * 0.72, 2.24], [-St.w * 0.9, 1.98], [-St.w * 0.97, 1.6]];
  const steleF = (f, ctx) => {
    const { s, t } = ctx, rw = hypot(s, t - wy0);
    FX.stone(f, ctx, { seed: 70, tone: 0.5, var: 0.8, grain: 0.4, pits: 36, wear: 1.5, margin: 0.035, cracks: 1.0, moss: 0.9, mossOpen: 0.25 });
    FX.inlay(f, abs(rw - St.win.r - 0.045), 0.022, 0.6); FX.engrave(f, abs(rw - St.win.r - 0.085), 0.006, 0.0016, 0.6);
    for (let k = 0; k < 20; k++) { const a = k * 18 * DEG, r0 = St.win.r + 0.11, r1 = St.win.r + (k % 2 ? 0.17 : 0.24); FX.engrave(f, FX.segD(s, t, sin(a) * r0, wy0 + cos(a) * r0, sin(a) * r1, wy0 + cos(a) * r1), 0.007, 0.0016, 0.5); }
    goldStar(0, 1.18, 0.17, 0.08, { w: 0.014, glow: 0.7, ring: true })(f, ctx);
    runeCol(0, 0.075, 9, 0.25, 0.92)(f, ctx);
    FX.inlay(f, abs(t - 0.2), 0.012, 0.3);
    if (t > 0.02 && t < 0.18) FX.frieze(f, s + 2, t - 0.02, 0.16, 4, 0.2);
    for (const sx of [-1, 1]) runeCol(sx * 0.31, 0.06, 4 + sx, 0.35, 1.4)(f, ctx);
    crack([[0.46, 0.9], [0.3, 1.05], [0.32, 1.3], [0.2, 1.5], [0.21, 1.62]], 0.008, 0.5)(f, ctx);
    wet(M_STELE)(f, ctx);
  };
  L.push(...slab({ outline, holes: [circlePts(St.win.r, 0, wy0, 40)], z0: -St.d, z1: St.d, front: steleF, side: all(plain(72, { tone: 0.46, wear: 1.4, cracks: 0.8, moss: 0.9 }), wet(M_STELE, { streak: 0 })), place: M_STELE, id: 'st', tag: 'stele', dens: 1.15, sideDens: 0.75 }));

  // ---- a fallen column drum lying in the water, and a broken stump behind (each one chart round, so the waterline holds)
  const fl = (seed, r, M, flutes = 12) => (f, ctx) => {
    plain(seed, { tone: 0.48, var: 0.8, pits: 34, cracks: 1.0, wear: 1.4, moss: 0.9, margin: 0 })(f, ctx);
    const per = 2 * PI * r / flutes, q = ctx.s / per, d = abs(q - Math.round(q)) * per; FX.engrave(f, d, per * 0.55, 0.004, 0, 0.3);
    wet(M)(f, ctx);
  };
  { const { r, h } = B.drum, pr = [[0.001, -h], [r * 0.96, -h], [r, -h + 0.03], [r * 1.03, 0], [r, h - 0.03], [r * 0.96, h], [0.001, h]];
    L.push(...lathe({ profile: pr, seg: 1, nu: 22, nv: 10, field: fl(80, r, M_DRUM), place: M_DRUM, id: 'drum', tag: 'ruin', dens: 0.8, edges: { t0: 'edge', t1: 'edge' } })); }
  { const { r, y0, y1 } = B.stump, pr = [[0.001, y0], [r * 1.15, y0], [r * 1.15, 0.12], [r * 1.05, 0.16], [r, 0.2], [r * 0.97, y1 - 0.02], [r * 0.9, y1], [0.001, y1 + 0.01]];
    L.push(...lathe({ profile: pr, seg: 1, nu: 20, nv: 12, field: fl(84, r, M_STUMP), place: M_STUMP, id: 'stump', tag: 'ruin', dens: 0.75, edges: { t0: 'edge', t1: 'edge' } })); }

  // ---- three stepping stones, sunk to their shoulders, leading in from the front
  STEPS.forEach(([, , sw, sd], i) => {
    const M = M_STEP[i], fld = all(plain(90 + i, { tone: 0.46, var: 0.6, pits: 34, cracks: 1.0, wear: 1.6, moss: 0.6, mossOpen: 0.2 }), wet(M, { moss: 0.4 }));
    L.push(...box({ w: sw, d: sd, y0: 0, y1: 0.22, front: fld, top: all(plain(94 + i, { tone: 0.5, var: 0.6, pits: 30, cracks: 0.8, wear: 1.6, moss: 0.5, mossOpen: 0.15, tool: { a: 0.4, pitch: 0.012, depth: 0.0008 } }), wet(M, { streak: 0, moss: 0.3 })), place: M, id: 'step' + i, tag: 'steps', dens: 0.85 }));
  });
  return L;
}

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 2.4, HI_STEP = 0.0028;
// what the dressing needs: the pieces' matrices (so things can be set on the tilted stone), sizes and spots
export const META = {
  WL, mAlt: M_ALT.toArray(), mDais: M_DAIS.toArray(), mStele: M_STELE.toArray(), mDrum: M_DRUM.toArray(), mStump: M_STUMP.toArray(), mSteps: M_STEP.map(m => m.toArray()),
  steps: STEPS.map(([x, z, w, d]) => ({ x, z, w, d })),
  body: B.body, top: B.top, dais: B.dais, stele: B.stele, drum: B.drum, stump: B.stump,
};
