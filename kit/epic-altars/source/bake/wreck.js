// A08 · The Wrecklight Shrine (The Stormwall, mournful). A cliff-edge altar made from the broken bow of a ship, set
// into a storm-grey sea wall: the bow's deck is the altar table, its stem post rises in front and snaps off, a mast
// stump climbs behind with a yard across it (the sea-glass lantern hangs from it), two stone mooring bollards stand at
// the front of a two-step ten-sided ledge. The ship's timber is pal 1 (bleached driftwood, copper-sheathed below the
// waterline); the stone is pal 0 (storm grey with weathered pale-green copper inlay).
import { FX, poly, nBlock, ngonFace, box, lathe, slab, strip, plain, all, goldStar, moonBand, runeBand, goldLine, cutLine, grounded, ngonInside, at, rotY, rotX, mirX, DEG } from './shapes.js';
const { abs, hypot, max, min, sin, cos, atan2, sqrt, pow, floor, round, PI } = Math;

export const B = {
  dais: [{ R: 2.6, y0: -0.3, y1: 0.14 }, { R: 2.2, y0: 0.14, y1: 0.34 }],
  hull: { z0: -1.05, y0: 0.34, y1: 1.02, hw: 0.86 },
  mast: { z: -0.62, top: 4.7, yard: 4.15 },
  wall: { z: -1.38, d: 0.7, w: 1.5, y1: 2.6, wing: { x: 1.12, w: 0.8, d: 0.5, z: -1.26, y1: 1.85 } },
  bollard: [1.5, 0.95],
};
const H = B.hull, HH = H.y1 - H.y0;
// the bow's shape: zf(tau) = how far forward the hull reaches at height fraction tau (the bow rakes forward),
// hw(v) the half width at the deck, kw(v) at the keel, v = 0 at the wall .. 1 at the bow
const zf = tau => 0.98 + 0.5 * pow(max(0, tau), 1.4);
const hw = v => H.hw * pow(max(0, 1 - pow(v, 2.4)), 0.5);
const kw = v => 0.12 * (1 - v) + 0.03;
// the bulwark rising above the deck toward the bow (the ship's sheer)
const hb = v => 0.07 + 0.32 * pow(max(0, v), 2.0), BT = 0.05;
const flare = tau => pow(sin(tau * PI / 2), 0.75);
export const hullPt = (v, tau) => { v = min(1, max(0, v)); tau = min(1, max(0, tau)); const g = flare(tau); return [kw(v) * (1 - g) + hw(v) * g, H.y0 + tau * HH, H.z0 + v * (zf(tau) - H.z0)]; };

// ------------------------------------------------------------------ fields
// weathered timber: grain lines along `a` (metres), planks `pw` wide across it with butt joints, copper nails
function wood(seed, o = {}) {
  return (f, ctx) => {
    const a = o.along === 's' ? ctx.s : ctx.t, c = o.along === 's' ? ctx.t : ctx.s, [x, y, z] = ctx.p;
    FX.stone(f, ctx, { seed, tone: o.tone ?? 0.52, var: 0.45, grain: 0, rough: 0.0004, pits: 0, cracks: 0.25, wear: 1.4, moss: o.moss ?? 0.35, veins: 0, margin: 0 });
    const wv = FX.fbm(a * 1.3 + seed, c * 6, seed * 0.7, 3), grain = sin((c + 0.035 * wv + 0.01 * sin(a * 3 + seed)) * 140);
    f.d += 0.0007 * pow(0.5 + 0.5 * grain, 5) + 0.0005 * (0.5 + 0.5 * FX.fbm(a * 9, c * 40 + seed, 1, 2)); f.tone += 0.06 * grain - 0.05 * pow(abs(wv), 2);
    // weather checks: long thin splits along the grain
    const chk = FX.ridge(a * 0.6 + seed, c * 26, seed, 0.02) * FX.sst(0.1, 0.4, FX.fbm(a * 2, c * 3 + seed, 4, 2)); if (chk > 0) { f.d += 0.003 * chk; f.ink *= 1 - 0.5 * chk; }
    if (o.pw) {
      const pw = o.pw, row = floor(c / pw), jc = abs(c - round(c / pw) * pw); FX.joint(f, jc, 0.0045, 0.4, ctx.p);
      const L = o.butt ?? 1.3, off = ((row * 0.37) % 1) * L, ja = abs(((a + off) % L + L) % L - L / 2) - L / 2 + 0.0; const jb = abs(ja); FX.joint(f, jb, 0.004, 0.3, ctx.p);
      // a pair of copper nails at every butt and along each plank
      const cc = (row + 0.5) * pw, na = a + off, k = round(na / (L / 3)) * (L / 3);
      for (const dc of [-0.25, 0.25]) { const d = hypot(na - k, c - cc - dc * pw); FX.inlay(f, d, 0.014, 0.15); }
      f.tone += 0.05 * (((row * 7919) % 5) / 5 - 0.4);
    }
  };
}
// a carved anchor (ring, stock, shank, arms with flukes): distance to its strokes, size S tall, centred at 0, 0
function anchorD(x, y, S) {
  const k = S / 1, sg = (ax, ay, bx, by) => FX.segD(x, y, ax * k, ay * k, bx * k, by * k);
  let d = min(sg(0, -0.42, 0, 0.36), sg(-0.2, 0.28, 0.2, 0.28));
  d = min(d, abs(hypot(x, y - 0.44 * k) - 0.07 * k));
  const r = hypot(x, y + 0.12 * k), an = atan2(x, -(y + 0.12 * k)); if (abs(an) < 1.25) d = min(d, abs(r - 0.33 * k));
  for (const sx of [-1, 1]) { const tx = sx * sin(1.25) * 0.33 * k, ty = -0.12 * k - cos(1.25) * 0.33 * k; d = min(d, FX.segD(x, y, tx, ty, tx + sx * 0.02 * k, ty + 0.13 * k), FX.segD(x, y, tx, ty, tx - sx * 0.08 * k, ty + 0.06 * k)); }
  return d;
}
// a wave band: three rolling lines and curling crests, from t0 up h, s along
const waveBand = (t0, h, seed = 1, glow = 0.35) => (f, ctx) => {
  const { s, t } = ctx; if (t < t0 - 0.01 || t > t0 + h + 0.01) return; const u = (t - t0) / h, P = h * 2.2;
  for (const [k, ph] of [[0.25, 0], [0.5, 1.3], [0.75, 2.4]]) FX.engrave(f, abs(t - t0 - h * (k + 0.09 * sin(s / P * 2 * PI + ph + seed))), 0.005, 0.0014, glow * 0.4);
  const i = floor(s / P), cx = (i + 0.5) * P, cy = t0 + h * 0.5, r = hypot(s - cx, t - cy), an = atan2(t - cy, s - cx);
  const sp = abs(r - h * 0.08 * (1 + ((an + PI) / (2 * PI)) * 2.2)); if (r < h * 0.3) FX.engrave(f, sp, 0.006, 0.0018, glow);
  FX.engrave(f, abs(u - 0.02) * h, 0.005, 0.0012); FX.engrave(f, abs(u - 0.98) * h, 0.005, 0.0012);
};
// barnacles and wet weed creeping up from y0 (model metres)
const seaFoot = (y0, hgt, seed = 1) => (f, ctx) => {
  const g = FX.sst(hgt, 0, ctx.p[1] - y0); if (g <= 0) return; const [x, y, z] = ctx.p;
  const c = FX.cells(x * 34 + seed, y * 34, z * 34); if (c[0] < 0.22 * g) { const k = 1 - c[0] / (0.22 * g); f.d -= 0.0022 * k * k; f.tone += 0.25 * k; f.moss *= 1 - k; if (k > 0.6) { f.d += 0.0015; f.ink *= 0.7; } }
  f.moss = max(f.moss, g * 0.9 * FX.sst(-0.2, 0.25, FX.fbm(x * 5, y * 9, z * 5 + seed, 3))); f.tone -= 0.1 * g;
};

export function charts() {
  const L = [];
  // ---- the ledge: two ten-sided steps of storm-battered rock
  const D0 = B.dais[0], D1 = B.dais[1];
  const riser = v => all(plain(10 + v, { tone: 0.46, var: 0.9, pits: 60, cracks: 1.1, tool: { a: 0.4, pitch: 0.016, depth: 0.0011 }, cuts: 0.72, moss: 0.9 }), seaFoot(0, 0.22, 3 + v));
  const tread = plain(14, { tone: 0.5, pits: 55, joint: 0.004, moss: 0.9, mossOpen: 0.4, cracks: 0.9, tool: { a: 0, pitch: 0.014, depth: 0.0009 } });
  L.push(...nBlock({ n: 10, R: D0.R, y0: D0.y0, y1: D0.y1, side: riser, variants: 2, top: tread, topTo: D1.R, id: 'd0', tag: 'dais', dens: 0.75 }));
  const floor_ = (f, ctx) => {
    const { s, t } = ctx, r = hypot(s, t), an = atan2(s, -t);
    FX.stone(f, ctx, { seed: 21, tone: 0.44, var: 0.7, grain: 0.3, rough: 0.0005, pits: 40, cracks: 0.9, wear: 1, joint: 0.004, moss: 0.7, mossOpen: 0.22 });
    for (const rr of [0.95, 1.5]) FX.joint(f, abs(r - rr), 0.004, 0.6, ctx.p);
    { const k = round(an / (18 * DEG)), da = an - k * 18 * DEG; if (r > 0.95) FX.joint(f, abs(sin(da) * r), 0.004, 0.55, ctx.p); }
    // the compass ring: copper rim, ten copper stars, a rolling wave engraved between
    FX.inlay(f, abs(ngonInside(10, D1.R, s, t) - 0.1), 0.05, 0.5);
    FX.inlay(f, abs(r - 1.92), 0.022, 0.6); FX.engrave(f, abs(r - 1.86), 0.006, 0.0014, 0.4);
    FX.engrave(f, abs(r - 1.68 - 0.05 * sin(an * 20)), 0.007, 0.0016, 0.5); FX.engrave(f, abs(r - 1.6 - 0.04 * sin(an * 20 + 1.6)), 0.005, 0.0012, 0.3);
    for (let k = 0; k < 10; k++) { const a = (k + 0.5) * 36 * DEG, cx = sin(a) * 1.77, cy = -cos(a) * 1.77; FX.inlay(f, abs(FX.starD(s - cx, t - cy, 0.075, 0.032, 10, -a)), 0.012, 0.9); }
    // a puddle-dark wet sheen near the middle
    f.tone -= 0.06 * FX.sst(1.4, 0.6, r);
  };
  L.push(...nBlock({ n: 10, R: D1.R, y0: D1.y0, y1: D1.y1, side: v => all(plain(12 + v, { tone: 0.5, pits: 45, margin: 0.03, moss: 0.7 }), waveBand(0.035, 0.13, 2 + v)), variants: 2, top: floor_, id: 'd1', tag: 'dais', dens: 0.8, topDens: 0.9, topSub: 4 }));

  // ---- the sea wall the bow is set into: a tall middle pier and two lower wings, each with a cap
  const W = B.wall, Wg = W.wing;
  const ashlar = (seed, extra) => all(plain(seed, { tone: 0.5, var: 0.85, course: 0.32, cuts: 0.52, pits: 50, cracks: 0.9, moss: 0.8, tool: { a: 0.8, pitch: 0.014, depth: 0.0009 } }), seaFoot(D1.y1, 0.3, seed), extra);
  const pierFront = (f, ctx) => {
    ashlar(30)(f, ctx); const w = W.w, h = W.y1 - D1.y1;
    runeBand(h - 0.42, 0.11, 4)(f, ctx); goldLine(h - 0.47, 0.012, 0.5)(f, ctx); goldLine(h - 0.27, 0.012, 0.5)(f, ctx);
    for (const sx of [-1, 1]) { const cx = w / 2 + sx * 0.5, cy = h - 0.8; goldStar(cx, cy, 0.17, 0.08, { w: 0.016, glow: 0.9, ring: true })(f, ctx); }
    // a weeping eye of the sea: tear-lines running down from the stars
    for (const sx of [-1, 1]) { const cx = w / 2 + sx * 0.5; if (ctx.t < h - 1.05 && ctx.t > h - 1.75) FX.engrave(f, abs(ctx.s - cx - 0.01 * sin(ctx.t * 30)), 0.006, 0.0014, 0.4); }
  };
  L.push(...box({ w: W.w, d: W.d, y0: D1.y1, y1: W.y1, front: pierFront, side: ashlar(31), back: ashlar(32), top: false, place: at(0, 0, W.z), id: 'wp', tag: 'wall', dens: 0.85 }));
  L.push(...box({ w: W.w + 0.16, d: W.d + 0.14, y0: W.y1, y1: W.y1 + 0.17, front: all(plain(33, { tone: 0.52, margin: 0.02 }), waveBand(0.02, 0.13, 5)), side: plain(34, { tone: 0.5 }), top: plain(35, { tone: 0.52, mossOpen: 0.6, moss: 1 }), under: plain(36, { tone: 0.35 }), place: at(0, 0, W.z), id: 'wc', tag: 'wall', dens: 0.8 }));
  const wingFront = (f, ctx) => {
    ashlar(40)(f, ctx); const h = Wg.y1 - D1.y1, d = anchorD(ctx.s - Wg.w / 2, ctx.t - h * 0.55, 0.62);
    FX.inlay(f, d, 0.03, 0.85); FX.engrave(f, abs(d - 0.026), 0.005, 0.0012, 0.3);
  };
  for (const sx of [-1, 1]) {
    const P = at(sx * Wg.x, 0, Wg.z), id = sx < 0 ? 'L' : 'R';
    L.push(...box({ w: Wg.w, d: Wg.d, y0: D1.y1, y1: Wg.y1, front: wingFront, side: ashlar(42), back: ashlar(43), top: false, place: P, id: 'ww' + id, tag: 'wall', dens: 0.8 }));
    L.push(...box({ w: Wg.w + 0.12, d: Wg.d + 0.12, y0: Wg.y1, y1: Wg.y1 + 0.13, front: all(plain(44, { tone: 0.52 }), moonBand(0.015, 0.1, 3, 0.13)), side: plain(45, { tone: 0.5 }), top: plain(46, { tone: 0.52, mossOpen: 0.6, moss: 1 }), under: plain(47, { tone: 0.35 }), place: P, id: 'wwc' + id, tag: 'wall', dens: 0.8 }));
  }

  // ---- the bow: two planked sides (copper-sheathed below the waterline), the deck (the altar's table), the stem
  const SS = 2.4, TT = 0.92;
  const sideF = (f, ctx) => {
    const tau = ctx.t / TT, v = ctx.s / SS;
    wood(50, { along: 's', pw: 0.105, tone: 0.5, moss: 0.3 })(f, ctx);
    // copper sheathing up to the waterline: overlapping plates with nail rows, green with age
    const wl = 0.3 + 0.05 * sin(v * 6);
    if (tau < wl) { const ps = 0.2, pt = 0.11, row = floor(ctx.t / pt), ss = ctx.s + (row % 2) * ps / 2; const js = abs(ss - round(ss / ps) * ps), jt = abs(ctx.t - round(ctx.t / pt) * pt);
      const k = FX.sst(wl, wl - 0.02, tau); f.metal = max(f.metal, k * 0.18); f.moss = max(f.moss, k * (0.7 + 0.3 * FX.fbm(ctx.s * 8, ctx.t * 8, 3, 2))); f.tone += 0.15 * k; f.glow = 0; f.d = f.d * (1 - k) + k * (0.0003 + 0.0006 * FX.fbm(ctx.s * 30, ctx.t * 30, 2, 2));
      if (min(js, jt) < 0.004) { f.d += 0.0016 * k; f.ink *= 1 - 0.4 * k; }
      if (min(js, jt) < 0.012 && FX.noise(ctx.s * 90, ctx.t * 90, 1) > 0.2) f.d -= 0.0008 * k; }
    seaFoot(H.y0, 0.16, 5)(f, ctx);
    // a rubbing strake (raised band) and a carved cable line under the gunwale
    { const tb = 0.8 * TT, d = abs(ctx.t - tb) - 0.025; FX.relief(f, d, 0.006); FX.engrave(f, abs(ctx.t - (TT - 0.035)), 0.006, 0.0016, 0.5); }
    // the hawse hole near the bow (the anchor chain runs out of it) with a copper ring round it
    { const hs = 0.8 * SS, ht = 0.62 * TT, d = hypot(ctx.s - hs, ctx.t - ht); FX.carve(f, d - 0.045, 0.012, 0.9); FX.inlay(f, abs(d - 0.062), 0.02, 0.6); }
    // a copper ten-pointed star on each bow
    goldStar(0.58 * SS, 0.62 * TT, 0.09, 0.04, { w: 0.012, glow: 1 })(f, ctx);
    // a carved name, worn away: a run of rune strokes
    if (v > 0.18 && v < 0.5) runeBand(0.66 * TT, 0.07, 8, 0.05)(f, ctx);
  };
  L.push(...strip({ id: 'hs', tag: 'hull', S: SS, T: TT, nu: 18, nv: 5, flip: true, pal: 1, dens: 1.0,
    P: (s, t) => hullPt(min(1, s / SS), min(1, t / TT)), field: sideF, edges: { s0: 'inner', s1: 'edge', t0: 'inner', t1: 'edge' }, inst: [rotY(0), mirX] }));
  // the bulwark: an outer face carrying on from the side, an inner face and a cap rail, rising to the bow
  const bw = (v, tau, inset) => { const p = hullPt(v, 1), g = 1 + 0.06 * tau; return [(p[0] - inset) * g, H.y1 + tau * hb(v), p[2] - inset * 0.8 * v * v]; };
  const bulF = (f, ctx) => { wood(55, { along: 's', pw: 0.07, tone: 0.54, moss: 0.25 })(f, ctx); FX.engrave(f, abs(ctx.t - 0.025), 0.006, 0.0014, 0.4); };
  L.push(...strip({ id: 'bo', tag: 'hull', S: SS, T: 0.2, nu: 16, nv: 2, flip: true, pal: 1, dens: 1.0, P: (s, t) => bw(min(1, s / SS), min(1, t / 0.2), 0), field: bulF, edges: { s0: 'inner', s1: 'edge', t0: 'seam', t1: 'edge' }, inst: [rotY(0), mirX] }));
  L.push(...strip({ id: 'bi', tag: 'hull', S: SS, T: 0.2, nu: 16, nv: 2, flip: false, pal: 1, dens: 0.8, P: (s, t) => bw(min(1, s / SS), min(1, t / 0.2), BT), field: wood(56, { along: 's', pw: 0.07, tone: 0.5, moss: 0.4 }), edges: { s0: 'inner', s1: 'edge', t0: 'inner', t1: 'edge' }, inst: [rotY(0), mirX] }));
  L.push(...strip({ id: 'bc', tag: 'hull', S: SS, T: BT, nu: 16, nv: 1, flip: true, pal: 1, dens: 0.8, P: (s, t) => { const a = bw(min(1, s / SS), 1, 0), b = bw(min(1, s / SS), 1, BT), u = min(1, t / BT); return [a[0] + (b[0] - a[0]) * u, a[1] + 0.012 * sin(u * PI), a[2] + (b[2] - a[2]) * u]; }, field: all(wood(57, { along: 's', tone: 0.58 }), goldLine(BT / 2, 0.012, 0.4)), edges: { s0: 'inner', s1: 'edge', t0: 'edge', t1: 'edge' }, inst: [rotY(0), mirX] }));
  // the deck: planks fore and aft, the copper compass rose, a ring of runes
  const deckPts = []; const NV = 22;
  for (let i = 0; i <= NV; i++) { const v = 1 - i / NV, p = hullPt(v, 1); deckPts.push([p[0], -p[2]]); }
  for (let i = 0; i <= NV; i++) { const v = i / NV, p = hullPt(v, 1); if (i > 0) deckPts.push([-p[0], -p[2]]); }
  const deckPts2 = deckPts.filter((p, i, a) => i === 0 || hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4);
  let ar = 0; for (let i = 0; i < deckPts2.length; i++) { const p = deckPts2[i], q = deckPts2[(i + 1) % deckPts2.length]; ar += p[0] * q[1] - q[0] * p[1]; } if (ar < 0) deckPts2.reverse();
  const RC = [0, -0.2];   // the compass rose's centre (s, t) = (x, -z)
  const deckF = (f, ctx) => {
    const { s, t } = ctx; wood(60, { along: 't', pw: 0.11, butt: 1.2, tone: 0.56, moss: 0.25 })(f, ctx);
    const r = hypot(s - RC[0], t - RC[1]);
    goldStar(RC[0], RC[1], 0.42, 0.2, { w: 0.02, glow: 1, rot: 0 })(f, ctx);
    FX.inlay(f, abs(r - 0.5), 0.016, 0.7); FX.engrave(f, abs(r - 0.56), 0.006, 0.0014, 0.5);
    { const an = atan2(s - RC[0], t - RC[1]), k = round(an / (9 * DEG)), da = an - k * 9 * DEG; if (r > 0.5 && r < 0.56 + (k % 2 ? 0 : 0.04)) FX.engrave(f, abs(sin(da) * r), 0.004, 0.0012, 0.3); }
    FX.runes(f, (atan2(s - RC[0], t - RC[1]) + PI) * 0.64, r, 0.6, 0.06, 6, 0.05);
    FX.carve(f, r - 0.04, 0.003, 0.4, 0.8);
    // salt stain and wet dark round the edges
    f.tone -= 0.08 * FX.sst(0.2, 0.0, ctx.ed.edge);
  };
  L.push(poly({ id: 'deck', tag: 'hull', outer: deckPts2, edges: deckPts2.map(() => 'edge'), frame: { o: [0, H.y1, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: deckF, pal: 1, dens: 1.35, sub: 3 }));
  // the stem post: up the bow, past the deck, snapped off; copper bands and a star
  const stemC = []; for (let i = 0; i <= 10; i++) { const tau = i / 10; stemC.push([zf(tau) + 0.035, H.y0 + tau * HH]); }
  for (const [z, y] of [[1.62, 1.28], [1.7, 1.52], [1.74, 1.76], [1.72, 1.98], [1.64, 2.14]]) stemC.push([z, y]);
  const off = (pts, d) => pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = hypot(tx, ty) || 1; return [p[0] - ty / l * d, p[1] + tx / l * d]; });
  const sOut = off(stemC, 0.12), sIn = off(stemC, -0.11);
  const top = stemC[stemC.length - 1], jag = [[top[0] + 0.05, top[1] + 0.13], [top[0] + 0.01, top[1] + 0.07], [top[0] - 0.02, top[1] + 0.09], [top[0] - 0.06, top[1] + 0.0], [top[0] - 0.09, top[1] - 0.04]];
  // outline: up the outer edge, the broken top (splinters), down the inner edge
  let stemPts = [...sIn.slice(0, 1), ...sOut, ...jag.slice().reverse(), ...sIn.slice(1).reverse()];
  stemPts = stemPts.filter((p, i, a) => i === 0 || hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4);
  let a2 = 0; for (let i = 0; i < stemPts.length; i++) { const p = stemPts[i], q = stemPts[(i + 1) % stemPts.length]; a2 += p[0] * q[1] - q[0] * p[1]; } if (a2 < 0) stemPts.reverse();
  const stemF = (f, ctx) => {
    wood(70, { along: 's', tone: 0.55, moss: 0.2 })(f, ctx); seaFoot(H.y0, 0.2, 7)(f, ctx);
    for (const yb of [0.72, 1.25, 1.62]) if (abs(ctx.t - yb) < 0.04) { const k = FX.sst(0.04, 0.03, abs(ctx.t - yb)); f.metal = max(f.metal, k); f.d = f.d * (1 - k) + 0.0002; if (abs(abs(ctx.t - yb) - 0.028) < 0.004) f.d += 0.001; }
    const c = stemC[12]; goldStar(c[0], c[1] + 0.0, 0.065, 0.03, { w: 0.01, glow: 1 })(f, ctx);
  };
  L.push(...slab({ outline: stemPts, z0: -0.11, z1: 0.11, smooth: true, place: rotY(-PI / 2), id: 'stem', tag: 'hull', pal: 1, dens: 1.3, sideDens: 0.9, front: stemF, side: wood(72, { along: 's', tone: 0.5 }) }));

  // the bowsprit's stump, jutting up and out of the stem, snapped short
  L.push(...lathe({ profile: [[0.1, 0], [0.098, 0.3], [0.09, 0.62], [0.085, 0.7], [0.05, 0.74], [0.07, 0.78], [0.02, 0.84], [0.001, 0.86]], seg: 6, nu: 3, field: all(wood(75, { along: 't', tone: 0.52 }), (f, ctx) => { if (abs(ctx.t - 0.2) < 0.035) { f.metal = max(f.metal, FX.sst(0.035, 0.028, abs(ctx.t - 0.2))); } }), place: at(0, 1.42, 1.62).multiply(rotX(1.08)), id: 'sprit', tag: 'hull', pal: 1, dens: 1.0 }));
  // ---- the mast stump, its collar, the yard across it
  const M = B.mast, mprof = [[0.2, H.y1 - 0.02], [0.198, 1.4], [0.19, 2.4], [0.178, 3.4], [0.168, 4.35], [0.18, 4.37], [0.184, 4.52], [0.15, M.top], [0.07, M.top + 0.03], [0.001, M.top + 0.035]];
  const mastF = (f, ctx) => {
    wood(80, { along: 't', tone: 0.5, moss: 0.25 })(f, ctx); const y = ctx.p[1];
    for (const yb of [1.35, 2.2, 3.05, 3.95]) { const d = abs(y - yb); if (d < 0.05) { const k = FX.sst(0.05, 0.04, d); f.metal = max(f.metal, k); f.glow = max(f.glow, 0.25 * k); f.d = f.d * (1 - k) + 0.0002 * k; if (abs(d - 0.035) < 0.004) f.d += 0.0012; } }
    if (y > 2.4 && y < 2.95) { FX.runes(f, ctx.s, y, 2.45, 0.09, 11, 0.06); FX.runes(f, ctx.s + 0.03, y, 2.62, 0.09, 12, 0.06); }
    if (y > 1.5 && y < 1.9) goldStar(0.06, 1.7, 0.07, 0.03, { w: 0.01 })(f, { ...ctx, t: y });
  };
  L.push(...lathe({ profile: mprof, seg: 8, field: mastF, place: at(0, 0, M.z), id: 'mast', tag: 'mast', pal: 1, dens: 1.0, nv: 18, nu: 4 }));
  L.push(...lathe({ profile: [[0.34, H.y1], [0.33, H.y1 + 0.05], [0.27, H.y1 + 0.1], [0.22, H.y1 + 0.11], [0.2, H.y1 + 0.1]], seg: 8, field: all(plain(85, { tone: 0.5, moss: 0.5, mossOpen: 0.4 }), goldLine(0.03, 0.01, 0.5)), place: at(0, 0, M.z), id: 'collar', tag: 'mast', dens: 0.9 }));
  L.push(...box({ w: 2.0, d: 0.14, y0: M.yard, y1: M.yard + 0.12, front: wood(90, { along: 's', tone: 0.5 }), side: wood(91, { along: 's', tone: 0.48 }), under: wood(92, { along: 's', tone: 0.4 }), place: at(0, 0, M.z + 0.2), id: 'yard', tag: 'mast', pal: 1, dens: 0.9 }));

  // ---- two mooring bollards at the front of the ledge
  const bprof = [[0.2, D1.y1], [0.2, D1.y1 + 0.08], [0.14, D1.y1 + 0.15], [0.12, D1.y1 + 0.36], [0.15, D1.y1 + 0.4], [0.19, D1.y1 + 0.46], [0.19, D1.y1 + 0.52], [0.13, D1.y1 + 0.56], [0.001, D1.y1 + 0.57]];
  for (const sx of [-1, 1]) L.push(...lathe({ profile: bprof, seg: 8, nu: 3, field: all(plain(95, { tone: 0.5, pits: 60, cracks: 0.9, moss: 0.8, mossOpen: 0.3 }), seaFoot(D1.y1, 0.12, 9), goldLine(0.47, 0.014, 0.6)), place: at(sx * B.bollard[0], 0, B.bollard[1]), id: 'bol' + (sx < 0 ? 'L' : 'R'), tag: 'bollard', dens: 0.9 }));
  return L;
}


export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 2.4, HI_STEP = 0.0028;
export const META = {
  floorY: B.dais[1].y1, floorR: B.dais[1].R * cos(PI / 10) - 0.15, stepY: B.dais[0].y1, stepR: B.dais[0].R,
  deckY: H.y1, hull: { z0: H.z0, hw: H.hw, zTip: zf(1) },
  deckEdge: Array.from({ length: 13 }, (_, i) => { const v = i / 12, p = hullPt(v, 1); return [p[0], p[2]]; }),
  hawse: (() => { const p = hullPt(0.8, 0.62); return [p[0], p[1], p[2]]; })(),
  rose: [0, H.y1, 0.2],
  mast: { z: B.mast.z, top: B.mast.top, yard: B.mast.yard + 0.12, yardZ: B.mast.z + 0.2, yardX: 1.0 },
  stemTop: [0, 2.25, 1.65],
  wall: { z: B.wall.z + B.wall.d / 2, top: B.wall.y1 + 0.17, w: B.wall.w, wingX: B.wall.wing.x, wingTop: B.wall.wing.y1 + 0.13, wingZ: B.wall.wing.z + B.wall.wing.d / 2 },
  bollards: [[-B.bollard[0], B.dais[1].y1 + 0.57, B.bollard[1]], [B.bollard[0], B.dais[1].y1 + 0.57, B.bollard[1]]],
  corners: Array.from({ length: 10 }, (_, k) => { const an = (18 + 36 * k) * DEG, R = B.dais[1].R - 0.3; return [sin(an) * R, B.dais[1].y1, cos(an) * R]; }),
};
