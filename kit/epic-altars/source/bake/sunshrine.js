// A05 · The Sun Shrine of the Mesas (Red Mesas, fierce and grand). After Chris's painting: a low square plinth and three
// wide stepped tiers of deep maroon sandstone, worn, wet and glossy. Every tier face carries a big carved emblem: a ring
// of turquoise mosaic with a ten-pointed star inside it, the star outlined in turquoise and its middle left dark red
// stone. A thin turquoise mosaic band runs along the top of every tier. The summit is bare stone: the iron brazier and
// the copper sun disc that stand on it are dressing (altars/sunshrine.js).
import { FX, nBlock, plain, grounded, DEG } from './shapes.js';
const { abs, hypot, max, min, sin, atan2, round, floor, SQRT2 } = Math;

// half-widths (hw) at the foot and the top of each tier's wall; R is the corner radius nBlock wants
const tier = (hw0, hw1, y0, y1) => ({ hw0, hw1, R: hw0 * SQRT2, R1: hw1 * SQRT2, y0, y1 });
export const B = {
  plinth: tier(2.8, 2.76, -0.14, 0.2),
  tiers: [tier(2.2, 2.15, 0.2, 1.0), tier(1.5, 1.46, 1.0, 1.7), tier(0.88, 0.85, 1.7, 2.3)],
};
const T = B.tiers, PL = B.plinth;

// a mosaic strip of small turquoise tiles along a distance field: sdist to its middle line (signed: two rows of tiles
// either side of 0), w its width, u the position along it in metres, pitch the tile length
function mosaic(f, sdist, w, u, pitch = 0.026, glow = 0.5, rows = 2) {
  const dist = abs(sdist); if (dist > w / 2 + 0.004) return;
  FX.inlay(f, dist, w, glow);
  if (dist > w / 2) return;
  const row = rows === 2 ? (sdist > 0 ? 1 : 0) : 0, q = u / pitch + row * 0.5, k = floor(q), fr = q - k;
  const gs = min(fr, 1 - fr) * pitch, gt = rows === 2 ? abs(sdist) : 9, g = min(gs, gt);
  if (g < 0.0024) { f.metal *= 0.18; f.d += 0.0011; f.ink *= 0.65; f.glow *= 0.25; }
  // each tile its own shade, a touch domed
  const h = sin(k * 12.9898 + row * 78.233) * 43758.5453; f.tone += 0.3 * ((h - floor(h)) - 0.5);
  f.d -= 0.0004 * min(1, g / 0.006);
}
// the emblem: a mosaic ring of radius RR and inside it the ten-pointed star outlined in mosaic, its middle dark red
function emblem(cs, ct, RR) {
  const wR = max(0.03, RR * 0.105), Rs = RR - wR - 0.035, rs = Rs * 0.52, wS = max(0.022, RR * 0.062);
  return (f, ctx) => {
    const x = ctx.s - cs, y = ctx.t - ct, rr = hypot(x, y); if (rr > RR + 0.05) return;
    const a = atan2(x, y), sd = FX.starD(x, y, Rs, rs, 10, 0);
    // the field inside the ring sunk a little and smoothed; the star's heart darker red, raised back up
    if (rr < RR - wR) { f.d += 0.0025 * FX.sst(RR - wR, RR - wR - 0.01, rr); f.tone += 0.04; }
    if (sd < 0) { const k = FX.sst(0, -0.012, sd); f.tone -= 0.2 * k; f.d -= 0.0022 * k; f.ink *= 1 - 0.15 * k; }
    // dark cut lines either side of the ring
    FX.engrave(f, abs(rr - RR - 0.006), 0.006, 0.0018, 0, 0.6); FX.engrave(f, abs(rr - (RR - wR) + 0.006), 0.006, 0.0018, 0, 0.6);
    mosaic(f, rr - (RR - wR / 2), wR, a * rr, 0.03, 0.55);
    mosaic(f, sd, wS, a * (Rs + rs) * 0.5, 0.024, 0.6, 1);
    FX.engrave(f, abs(sd - wS / 2 - 0.006), 0.005, 0.0014, 0, 0.5);
  };
}
// wet streaks running down the stone from each tread: darker, smoother bands
const streaks = seed => (f, ctx) => { const n = FX.fbm(ctx.p[0] * 9 + ctx.p[2] * 9 + seed, ctx.p[1] * 0.9, seed, 2); f.tone -= 0.09 * FX.sst(0.05, 0.4, n); };
// flagstone joints on a tread, from the world point (x, z)
const flags = pitch => (f, ctx) => {
  const [x, , z] = ctx.p, off = (floor(z / pitch) % 2) * pitch * 0.5;
  FX.joint(f, abs(z - round(z / pitch) * pitch), 0.004, 0.3, ctx.p);
  FX.joint(f, abs(x + off - round((x + off) / (pitch * 1.4)) * pitch * 1.4), 0.004, 0.3, ctx.p);
};

export function charts() {
  const L = [];
  // ---- the low plinth: big blocks, flagstones on its tread
  {
    const H = PL.y1 - PL.y0;
    const side = (f, ctx) => { FX.stone(f, ctx, { seed: 5, tone: 0.44, var: 0.9, grain: 0.5, rough: 0.0007, pits: 34, margin: 0.03, cracks: 1, wear: 1.4, moss: 0.4 });
      const off = 0.45, js = abs(ctx.s + off - round((ctx.s + off) / 0.9) * 0.9); FX.joint(f, js, 0.005, 0.4, ctx.p); FX.joint(f, abs(ctx.t - H * 0.55), 0.004, 0.3, ctx.p);
      grounded(-0.14, 0.16, 3)(f, ctx); streaks(5)(f, ctx); };
    const top = (f, ctx) => { plain(6, { tone: 0.5, pits: 30, moss: 0.4, mossOpen: 0.12, cracks: 1, wear: 1.3 })(f, ctx); flags(0.62)(f, ctx);
      const ed = PL.hw1 - max(abs(ctx.p[0]), abs(ctx.p[2])); FX.engrave(f, abs(ed - 0.05), 0.006, 0.0014, 0); };
    L.push(...nBlock({ n: 4, R: PL.R, R1: PL.R1, y0: PL.y0, y1: PL.y1, side, top, topTo: T[0].R, id: 'pl', tag: 'plinth', dens: 0.7, topDens: 0.62 }));
  }
  // ---- the three tiers: battered ashlar walls, the emblem on every face, a mosaic band up top
  T.forEach((ti, i) => {
    const H = hypot(ti.y1 - ti.y0, ti.hw0 - ti.hw1), w = 2 * ti.hw0, nxt = T[i + 1], RR = min(0.42, H * 0.45), ct = H * 0.455;
    const wall = (f, ctx) => {
      const cs = w / 2, inE = hypot(ctx.s - cs, ctx.t - ct) < RR + 0.06;
      FX.stone(f, ctx, { seed: 10 + i, tone: 0.5, var: 1.0, grain: 0.55, rough: 0.0007, pits: 34, margin: 0.03, cracks: 1.0, wear: 1.4, moss: 0.35, tool: { a: 0.25 + i, pitch: 0.013, depth: 0.0006 } });
      // big ashlar courses, broken round the emblem
      if (!inE && ctx.t < H - 0.12) {
        const course = H / 3, row = floor(ctx.t / course), jt = abs(ctx.t - round(ctx.t / course) * course); if (ctx.t > 0.03) FX.joint(f, jt, 0.0045, 0.35, ctx.p);
        const off = (row % 2) * 0.45, js = abs(ctx.s + off - round((ctx.s + off) / 0.9) * 0.9); FX.joint(f, js, 0.0045, 0.35, ctx.p);
      }
      emblem(cs, ct, RR)(f, ctx);
      // the turquoise band along the top: a cut line, a row of tiles, a cut line
      const tb = H - 0.075; FX.engrave(f, abs(ctx.t - (tb - 0.024)), 0.005, 0.0014, 0); FX.engrave(f, abs(ctx.t - (tb + 0.024)), 0.005, 0.0014, 0);
      mosaic(f, ctx.t - tb, 0.03, ctx.s, 0.034, 0.5, 1);
      streaks(20 + i)(f, ctx);
    };
    const tread = (f, ctx) => { plain(30 + i, { tone: 0.54, pits: 30, moss: 0.35, mossOpen: 0.12, cracks: 0.9, wear: 1.3, tool: { a: 0, pitch: 0.014, depth: 0.0006 } })(f, ctx); flags(0.55)(f, ctx); };
    if (nxt) L.push(...nBlock({ n: 4, R: ti.R, R1: ti.R1, y0: ti.y0, y1: ti.y1, side: wall, top: tread, topTo: nxt.R, id: 't' + i, tag: 'tier' + i, dens: 0.8 + i * 0.08, topDens: 0.7 }));
    else {
      // the summit: a scorched circle where the brazier stands, sun rays engraved round it, a turquoise border
      const top = (f, ctx) => {
        const { s, t } = ctx, r = hypot(s, t), a = atan2(s, t);
        FX.stone(f, ctx, { seed: 40, tone: 0.52, var: 0.8, grain: 0.45, rough: 0.0005, pits: 26, cracks: 0.7, wear: 1.2, joint: 0.0035, moss: 0.2 });
        f.tone -= 0.25 * FX.sst(0.62, 0.4, r);
        FX.engrave(f, abs(r - 0.6), 0.01, 0.0018, 0);
        if (r > 0.62) { const k = round(a / (15 * DEG)); FX.engrave(f, abs(sin(a - k * 15 * DEG) * r), 0.008, 0.0016, 0); }
        const ed = ti.hw1 - max(abs(s), abs(t)); mosaic(f, ed - 0.07, 0.03, abs(s) > abs(t) ? t : s, 0.03, 0.5, 1);
      };
      L.push(...nBlock({ n: 4, R: ti.R, R1: ti.R1, y0: ti.y0, y1: ti.y1, side: wall, top, id: 't' + i, tag: 'tier' + i, dens: 1.0, topDens: 0.85, topSub: 3 }));
    }
  });
  // wet stone: glossy everywhere, the treads more so
  for (const c of L) c.rough = /T$/.test(c.id) ? 0.3 : 0.4;
  return L;
}

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 2.6, HI_STEP = 0.0028;
export const META = {
  plinth: { hw: PL.hw1, y: PL.y1, foot: PL.hw0 },
  tiers: T.map(t => ({ hw: t.hw1, y: t.y1, foot: t.hw0, y0: t.y0 })),
  top: T[2].y1,
};
