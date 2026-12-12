// A04 · The Hourglass Reliquary (Glass Desert, mysterious). A three-step ten-sided dais of wet rose-pink stone with
// thin gold lines on every step edge and a great gold ten-pointed star inlaid in the top floor round the pedestal, a
// ten-sided drum pedestal carved with gold hourglasses and eyes that holds the brass hourglass, two small plinths for
// the astrolabes, and two square stone pillars behind, each carved with a small gold star (a globe lamp sits on top).
import { FX, nBlock, steps, ngonFace, box, plain, all, goldStar, moonBand, runeBand, goldLine, cutLine, grounded, ngonInside, circlePts, at, rotZ, rotY, DEG } from './shapes.js';
const { abs, hypot, max, min, sin, cos, atan2, PI, round } = Math;

export const B = {
  tiers: [{ R: 2.8, y0: -0.3, y1: 0.12 }, { R: 2.22, y0: 0.12, y1: 0.34 }, { R: 1.66, y0: 0.34, y1: 0.56 }],
  plinth: { R: 0.86, y0: 0.56, y1: 0.68 }, drum: { R: 0.66, R1: 0.6, y0: 0.68, y1: 1.26 }, cap: { R: 0.84, y0: 1.26, y1: 1.4 },
  stand: { R: 0.27, y0: 0.56, y1: 1.02, x: 1.3, z: 0.1, capR: 0.33, capY: 1.1 },
  // square pillars: a base block, a tall shaft, a moulded cap and a small top plinth for the lamp
  pillar: { x: 2.12, z: -0.62, yaw: 10 * DEG, bw: 0.66, by: 0.5, pw: 0.5, py: 2.62, cw: 0.64, cy: 2.8, tw: 0.42, ty: 2.9 },
};
const T = B.tiers, PL = B.pillar;

// an hourglass emblem: two triangles meeting at a neck (signed distance, negative inside), h tall, w wide
function hourglassD(x, y, w, h) {
  const top = FX.polyD(x, y, [[-w / 2, h / 2], [0, 0.01], [w / 2, h / 2]]), bot = FX.polyD(x, y, [[-w / 2, -h / 2], [w / 2, -h / 2], [0, -0.01]]);
  return min(top, bot);
}
// an eye (almond) with a round pupil
const eyeD = (x, y, w, h) => max(hypot(x, y - (-(w * w / 4 - h * h) / (2 * h))) - (w * w / 4 + h * h) / (2 * h), hypot(x, y + (-(w * w / 4 - h * h) / (2 * h))) - (w * w / 4 + h * h) / (2 * h));

export function charts() {
  const L = [];
  // ---- the dais: three ten-sided steps of warm sandstone, sand drifted into the joints
  const riser = (seed, moon) => v => all(plain(seed + v, { tone: 0.52, var: 0.8, pits: 34, tool: { a: 0.3 + v, pitch: 0.013, depth: 0.0008 }, cuts: 0.58, course: 0.5, moss: 0.6, cracks: 0.9 }), grounded(0, 0.16, 3), moon ? moonBand(0.04, 0.12, 4 + v, 0.19) : null);
  // treads: big flags (joints across and along), a thin gold line just in from the front edge
  const tread = (seed, edgeT) => (f, ctx) => {
    plain(seed, { tone: 0.56, pits: 30, joint: 0.0035, moss: 0.55, mossOpen: 0.2, cracks: 0.8, tool: { a: 0, pitch: 0.013, depth: 0.0007 } })(f, ctx);
    const j = abs(ctx.s - round(ctx.s / 0.55) * 0.55); FX.joint(f, j, 0.004, 0.5, ctx.p);
    if (edgeT) FX.inlay(f, abs(ctx.t - edgeT), 0.009, 0.7);
  };
  L.push(...nBlock({ n: 10, R: T[0].R, y0: T[0].y0, y1: T[0].y1, side: v => all(riser(10, false)(v), goldLine(0.39, 0.008, 0.6), cutLine(0.05)), variants: 2, top: (f, ctx) => { tread(14, 0.06)(f, ctx); FX.joint(f, abs(ctx.t - 0.28), 0.004, 0.5, ctx.p); }, topTo: T[1].R, id: 'd0', tag: 'dais', dens: 0.7 }));
  L.push(...nBlock({ n: 10, R: T[1].R, y0: T[1].y0, y1: T[1].y1, side: (v => all(riser(16, true)(v), goldLine(0.19, 0.009, 0.6))), variants: 2, top: tread(18, 0.06), topTo: T[2].R, id: 'd1', tag: 'dais', dens: 0.78 }));
  // the top floor: wet flags, and a great gold ten-pointed star round the pedestal's foot, a ring and a gold border
  const floor = (f, ctx) => {
    const { s, t } = ctx, r = hypot(s, t), an = atan2(s, -t);
    FX.stone(f, ctx, { seed: 21, tone: 0.52, var: 0.7, grain: 0.35, rough: 0.0004, pits: 26, cracks: 0.7, wear: 1, joint: 0.0035, moss: 0.4, mossOpen: 0.1 * FX.sst(1.3, 1.55, r) });
    // flag joints: rings and spokes, so the star lies over a paved floor
    for (const rr of [0.98, 1.3]) FX.joint(f, abs(r - rr), 0.0035, 0.45, ctx.p);
    { const k = round(an / (36 * DEG)), da = an - k * 36 * DEG; if (r > 0.9) FX.joint(f, abs(sin(da) * r), 0.0035, 0.45, ctx.p); }
    // the star: a broad gold outline with a fine engraved line inside, its points reaching almost to the edge
    const sd = FX.starD(s, t, 1.46, 0.98, 10, 0);
    FX.inlay(f, abs(sd), 0.024, 1.0); FX.engrave(f, abs(sd + 0.06), 0.006, 0.0014, 0.7);
    if (sd < 0) f.tone += 0.05;
    FX.inlay(f, abs(r - 0.93), 0.016, 0.8);
    // a small gold star at each outer point
    { const k = round(an / (36 * DEG)), a2 = k * 36 * DEG, cx = sin(a2) * 1.22, cy = -cos(a2) * 1.22; const d = FX.starD(s - cx, t - cy, 0.05, 0.022, 5, -a2); if (d < 0.012) FX.inlay(f, max(0, d + 0.006), 0.012, 1.1); }
    FX.inlay(f, abs(ngonInside(10, T[2].R, s, t) - 0.06), 0.014, 0.8);
  };
  L.push(...nBlock({ n: 10, R: T[2].R, y0: T[2].y0, y1: T[2].y1, side: v => all(plain(22 + v, { tone: 0.5, pits: 30, margin: 0.025 }), runeBand(0.06, 0.1, 9 + v), cutLine(0.03), goldLine(0.205, 0.008, 0.6)), variants: 2, top: floor, id: 'd2', tag: 'dais', dens: 0.85, topDens: 1.1, topSub: 4 }));

  // ---- the pedestal: plinth, a drum carved with hourglasses and stars, a capital that overhangs
  const P0 = B.plinth, D = B.drum, C = B.cap;
  L.push(...nBlock({ n: 10, R: P0.R, y0: P0.y0, y1: P0.y1, side: all(plain(30, { tone: 0.48, margin: 0.02 }), goldLine(0.06, 0.012, 0.6)), top: plain(31, { tone: 0.52, mossOpen: 0.15, joint: 0.003 }), topTo: D.R, id: 'pp', tag: 'ped', dens: 0.9 }));
  const drumF = v => (f, ctx) => {
    const H = hypot(D.y1 - D.y0, (D.R - D.R1) * cos(PI / 10)), w = 2 * D.R * sin(PI / 10), cx = ctx.s - w / 2, cy = ctx.t - H * 0.5;
    plain(32 + v, { tone: 0.54, var: 0.6, pits: 26, margin: 0.022, cracks: 0.5 })(f, ctx);
    FX.engrave(f, abs(ctx.t - 0.05), 0.005, 0.0012); FX.engrave(f, abs(ctx.t - (H - 0.05)), 0.005, 0.0012);
    if (v === 0) { const d = hourglassD(cx, cy, 0.2, 0.32); FX.carve(f, d, 0.004, 0.5, 0.6); FX.inlay(f, abs(d + 0.012), 0.007, 1); FX.inlay(f, abs(cy - 0.17), 0.012, 0.9); FX.inlay(f, abs(cy + 0.17), 0.012, 0.9); }
    else { const d = eyeD(cx, cy, 0.24, 0.07); FX.carve(f, d, 0.004, 0.55, 0.5); FX.inlay(f, abs(d), 0.008, 0.9); FX.inlay(f, max(0, hypot(cx, cy) - 0.03), 0.01, 1.2); goldStar(w / 2, H * 0.5 + 0.17, 0.05, 0.022, { w: 0.008 })(f, ctx); goldStar(w / 2, H * 0.5 - 0.17, 0.05, 0.022, { w: 0.008 })(f, ctx); }
  };
  L.push(...nBlock({ n: 10, R: D.R, R1: D.R1, y0: D.y0, y1: D.y1, side: drumF, variants: 2, top: false, id: 'pd', tag: 'ped', dens: 1.3 }));
  const capTop = (f, ctx) => {
    const { s, t } = ctx, r = hypot(s, t);
    FX.stone(f, ctx, { seed: 45, tone: 0.5, var: 0.5, grain: 0.35, rough: 0.0003, pits: 22, cracks: 0.3, wear: 1.0, moss: 0.2 });
    goldStar(0, 0, 0.74, 0.5, { w: 0.022 })(f, ctx);
    FX.inlay(f, abs(ngonInside(10, C.R, s, t) - 0.04), 0.016); FX.engrave(f, abs(r - 0.6), 0.006, 0.0014, 0.8);
  };
  L.push(...nBlock({ n: 10, R: C.R, y0: C.y0, y1: C.y1, side: all(plain(40, { tone: 0.52 }), moonBand(0.015, 0.11, 6, 0.15)), top: capTop, underTo: D.R1, under: plain(41, { tone: 0.36 }), id: 'pc', tag: 'ped', dens: 1.0, topDens: 1.2, topSub: 3 }));

  // ---- the astrolabe stands: two little ten-sided plinths on the top step
  const S = B.stand;
  for (const sx of [-1, 1]) {
    const pl = at(sx * S.x, 0, S.z);
    L.push(...nBlock({ n: 10, R: S.R, y0: S.y0, y1: S.y1, side: all(plain(50, { tone: 0.5, margin: 0.015 }), runeBand(0.1, 0.07, 11), goldLine(0.32, 0.01, 0.6)), top: false, id: 'st' + (sx < 0 ? 'L' : 'R'), tag: 'stand', dens: 0.9, place: pl }));
    L.push(...nBlock({ n: 10, R: S.capR, y0: S.y1, y1: S.capY, side: plain(52, { tone: 0.52 }), top: (f, ctx) => { plain(53, { tone: 0.55, wear: 1 })(f, ctx); goldStar(0, 0, 0.2, 0.12, { w: 0.012 })(f, ctx); }, underTo: S.R, under: plain(54, { tone: 0.36 }), id: 'sc' + (sx < 0 ? 'L' : 'R'), tag: 'stand', dens: 0.9, place: pl }));
  }

  // ---- two square pillars behind, standing on the lowest step: base block, shaft of coursed blocks with a drafted
  // border and a small gold star near the top, a moulded cap and a little top plinth for the globe lamp
  const shaftF = (f, ctx) => {
    const { s: x, t: y } = ctx, w = PL.pw, H = PL.py - PL.by;
    plain(80, { tone: 0.52, var: 0.8, pits: 30, cracks: 1.0, wear: 1.3, margin: 0.028, moss: 0.35, course: 0.42 })(f, ctx);
    FX.engrave(f, abs(abs(x - w / 2) - (w / 2 - 0.05)), 0.006, 0.0014, 0.25);
    if (y > H - 0.08) FX.engrave(f, abs(y - (H - 0.05)), 0.006, 0.0014, 0.25);
    goldStar(w / 2, H - 0.48, 0.12, 0.05, { w: 0.01, glow: 1.2 })(f, ctx);
    FX.inlay(f, abs(x - w / 2) + max(0, abs(y - (H - 1.0)) - 0.3) * 4, 0.006, 0.6);
    grounded(0, 0.3, 5)(f, ctx);
  };
  const baseF = all(plain(84, { tone: 0.5, wear: 1.2, cracks: 1, margin: 0.03 }), goldLine(PL.by - 0.06, 0.008, 0.6), grounded(0, 0.3, 6));
  const capF = all(plain(86, { tone: 0.54, margin: 0.015 }), goldLine(0.05, 0.008, 0.7), cutLine(0.11));
  const ledge = plain(88, { tone: 0.55, wear: 1 });
  for (const sx of [-1, 1]) {
    const pl = at(sx * PL.x, 0, PL.z).multiply(rotY(-sx * PL.yaw)), id = sx < 0 ? 'L' : 'R';
    L.push(...box({ w: PL.bw, d: PL.bw, y0: -0.05, y1: PL.by, front: baseF, top: ledge, place: pl, id: 'pb' + id, tag: 'pillar', dens: 0.6 }));
    L.push(...box({ w: PL.pw, d: PL.pw, y0: PL.by, y1: PL.py, front: (f, ctx) => shaftF(f, { ...ctx, t: ctx.t }), top: false, place: pl, id: 'ps' + id, tag: 'pillar', dens: 0.62 }));
    L.push(...box({ w: PL.cw, d: PL.cw, y0: PL.py, y1: PL.cy, front: capF, top: ledge, under: plain(87, { tone: 0.34 }), place: pl, id: 'pc' + id, tag: 'pillar', dens: 0.7 }));
    L.push(...box({ w: PL.tw, d: PL.tw, y0: PL.cy, y1: PL.ty, front: all(plain(89, { tone: 0.52 }), goldLine(0.05, 0.006, 0.7)), top: ledge, place: pl, id: 'pt' + id, tag: 'pillar', dens: 0.7 }));
  }
  // wet, glossy treads and step faces (the painting's stone shines after rain)
  for (const c of L) if (c.tag === 'dais') c.rough = /T/.test(c.id) ? 0.28 : 0.42; else c.rough = 0.55;
  return L;
}

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 2.4, HI_STEP = 0.0028;
export const META = {
  floorY: T[2].y1, floorR: T[2].R * cos(PI / 10) - 0.12, capY: B.cap.y1, capR: B.cap.R * cos(PI / 10) - 0.04, drumR: B.drum.R,
  hgY0: B.cap.y1, stands: [-1, 1].map(sx => [sx * B.stand.x, B.stand.capY, B.stand.z]),
  steps: T.map(t => ({ R: t.R, y: t.y1, ap: t.R * cos(PI / 10) })),
  corners: Array.from({ length: 10 }, (_, k) => { const an = (18 + 36 * k) * DEG, R = T[2].R - 0.25; return [sin(an) * R, T[2].y1, cos(an) * R]; }),
  // each pillar: its lamp spot on top, the front-inner corner of its cap (for the cloth swag), and its yaw
  pillars: [-1, 1].map(sx => { const yaw = -sx * PL.yaw, c = cos(yaw), s = sin(yaw), P = (u, w) => [sx * PL.x + u * c + w * s, PL.z - u * s + w * c];
    const [lx, lz] = P(0, 0), [fx, fz] = P(-sx * PL.cw * 0.35, PL.cw / 2 + 0.02), [ox, oz] = P(sx * (PL.pw / 2 + 0.02), PL.pw / 2 + 0.02);
    return { lamp: [lx, PL.ty, lz], swag: [fx, PL.py + 0.06, fz], drape: [ox, PL.py, oz], yaw, w: PL.pw }; }),
};
