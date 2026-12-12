// T03 · The Moonmere Tower (Mirrormere, witch; dreamy and eerie). Pass 2: a real building you can walk into.
// A pale sea-green ten-sided tower on a small rock island in a ring of still water held by a low worn kerb. The lower
// half is a real three-storey house with hollow stone walls (0.7 / 0.6 / 0.5 m thick) and an open moon terrace on top:
//   ground floor (y 0.95)  the potion kitchen: flagstone floor with a silver sigil, a chimney breast and hearth,
//   first floor  (y 4.95)  the library: plank floor, a door out to a little balcony over the front door,
//   second floor (y 8.95)  the bedchamber and scrying room: plank floor, three round moon windows on the front,
//   roof         (y 12.95) the moon terrace: stone flags with a rune circle, a 1 m parapet, under the held moon.
// Every window and door is a hole through the wall with a stone reveal; every floor is a deck on radial oak joists
// into a turned oak centre column (a hub), the joists on stone corbels. A stone wall stair climbs round the inside of
// the wall, 18 risers of 0.222 m and half a turn (140 degrees) per storey, through a railed stairwell hole in each
// floor; a turned timber rail on balusters guards its open side. The UPPER half has come apart and floats: a stone
// ring, six broken wall fragments round the held moon (dressing), an upper ring, and a floating cap with a slate cone
// and a silver crescent-moon crown.
// Palettes: 0 sea-green stone with silver inlay, 1 blue-grey slate, 2 dark wet rock, 3 oak timber, 4 lime plaster.
import { FX, THREE, nBlock, ngonFace, ringFace, box, lathe, strip, slab, face, arch, plain, all, runeBand, cutLine, grounded, ap, hs, at, rotY, rotX, rotZ, DEG } from './shapes.js';
const { abs, hypot, max, min, sin, cos, tan, atan2, sqrt, acos, PI, round, floor, ceil } = Math;
const TAU = 2 * PI, sst = FX.sst;

// ------------------------------------------------------------------ dimensions (metres)
export const FL = [0.95, 4.95, 8.95, 12.95];             // walking floors: kitchen, library, bedchamber, moon terrace
const STH = 4.0, RISE = STH / 18, NT = 17, DEL = 140 / NT * DEG;   // storey, riser, treads a flight, tread angle
const AI = 2.35, AO = [3.05, 2.95, 2.85, 2.85];          // inner apothem (all storeys); outer apothem per storey, parapet
const SR0 = 1.33, SR1 = 2.42;                            // the stair's inner and outer radius (walking line 1.875)
const S0 = 36 * DEG, ADV = 144 * DEG;                    // first flight starts at 36 deg; each next flight 144 deg on
const DECK = 0.06, JD = 0.24;                            // plank deck and joist depth (ceiling clear 3.70)
const HA = S0 + 7 * DEL - 1.5 * DEG, HB = S0 + 17 * DEL; // the stairwell hole over flight 1, in floor 2's frame
const YI = 0.6;                                          // the island's top (the path to the door)
export const B = {
  kerb: { Ro: 6.5, Ri: 6.0, y: 0.38 }, water: 0.2,
  isle: { R0: 5.0, Rt: 4.25, y: YI },
  plinth: { A: 3.4, y0: 0.45, y1: FL[0] },
  moon: { y: 18.45, r: 2.0 },
  ringA: { Ro: 3.0, Ri: 2.35, h: 0.62, y: 15.8, tilt: 0.07 },
  ringB: { R: 3.4, ang: [62, 118, 172, 226, 282, 330], dy: [0.9, -0.5, 1.1, -0.7, 0.6, -0.9] },
  ringC: { Ro: 3.05, Ri: 2.45, h: 0.5, y: 21.45, tilt: -0.09 },
  cap: { R: 2.0, y0: 22.8, y1: 23.65, eR: 2.35, eY: 23.85, tip: 25.65, keel: 21.2 },
  crown: { y: 26.2, R: 0.8, r: 0.68, c: 0.34, th: 0.16 },
};
// holes: pointed arches (half width, bottom, springing, arc centres off the middle) and a round moon window
const WIN = { hw: 0.34, b: 0.9, sp: 2.1, c: 0.14 }, DOOR = { hw: 0.72, b: 0, sp: 2.4, c: 0.25 }, BDOOR = { hw: 0.55, b: 0, sp: 1.95, c: 0.2 };
const OCU = { r: 0.33, cy: 3.0 }, FIRE = { hw: 0.5, b: 0, sp: 0.55, c: 0.18 };
const R10 = a => a / cos(PI / 10), hsA = a => a * tan(PI / 10);
const wallR = (A, th) => { const k = round(th / (PI / 5)); return A / cos(th - k * PI / 5); };
const copies = (list, mats) => { for (const c of list) c.inst = mats.flatMap(m => c.inst.map(i => m.clone().multiply(i))); return list; };
const v3 = (m, x, y, z) => { const p = new THREE.Vector3(x, y, z).applyMatrix4(m); return [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)]; };
const ccw = pts => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? pts.slice().reverse() : pts; };
const MK = k => at(0, k * STH, 0).multiply(rotY(k * ADV));   // floor 1's (or flight 1's) frame -> storey k's
const archTop = h => h.sp + sqrt((h.hw + h.c) ** 2 - h.c * h.c);

// ------------------------------------------------------------------ paths round the holes
// a pointed arch's outline, counter-clockwise round the opening, points about `step` apart (corners kept). closed:
// with the sill; open (a door): from the right foot up, over and down to the left foot.
function archPath(h, closed, step = 0.13) {
  const { hw, b, sp, c } = h, rho = hw + c, a1 = acos(c / rho), out = [];
  const seg = (p, q) => { const n = max(1, ceil(hypot(q[0] - p[0], q[1] - p[1]) / step)); for (let i = 0; i < n; i++) out.push([p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]); };
  if (closed) seg([-hw, b], [hw, b]);
  seg([hw, b], [hw, sp]);
  const na = max(3, ceil(rho * a1 / step));
  for (let i = 0; i < na; i++) { const a = a1 * i / na; out.push([-c + rho * cos(a), sp + rho * sin(a)]); }
  for (let i = 0; i < na; i++) { const a = PI - a1 + a1 * i / na; out.push([c + rho * cos(a), sp + rho * sin(a)]); }
  seg([-hw, sp], [-hw, b]);
  if (!closed) out.push([-hw, b]);
  return out;
}
const circlePath = (r, cy, n = 20) => Array.from({ length: n }, (_, k) => { const a = -PI / 2 + k / n * TAU; return [r * cos(a), cy + r * sin(a)]; });
// a point along a polyline by index (u in 0..n-1 segments); closed paths wrap
function along(pts, u, closed) { const n = pts.length, m = closed ? n : n - 1; u = max(0, min(m - 1e-9, u)); const i = floor(u), f = u - i, p = pts[i], q = pts[(i + 1) % n]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; }
const pathLen = (pts, closed) => { let L = 0; const m = closed ? pts.length : pts.length - 1; for (let i = 0; i < m; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; L += hypot(q[0] - p[0], q[1] - p[1]); } return L; };
// signed distance to an arch opening (< 0 inside)
function archD(x, y, h) {
  const { hw, b, sp, c } = h, rho = hw + c, rect = max(abs(x) - hw, b - y, y - sp), lens = max(hypot(x - c, y - sp) - rho, hypot(x + c, y - sp) - rho, sp - y);
  return min(rect, lens);
}
const holeD = (x, y, h) => (h.r ? hypot(x, y - h.cy) - h.r : archD(x, y, h));

// ------------------------------------------------------------------ one wall side with its hole, turned to `sides`
// The outer face (looking out), the inner face (looking in) and the reveal round the hole (looking into the opening).
// o: { A0, A1, y0, H, hole, door, sides, id, out(x, t), inn(x, t), rev, pal, palIn, dens, densIn }
function wallSide(o) {
  const hO = hsA(o.A0), hI = hsA(o.A1), H = o.H, L = [], ins = o.sides.map(k => rotY(k * 36 * DEG)), tag = o.tag || 'wall';
  const rect = h => [[0, 0], [2 * h, 0], [2 * h, H], [0, H]];
  let oOut = rect(hO), oIn = rect(hI), eO = ['inner', 'edge', 'edge', 'edge'], eI = ['inner', 'inner', 'edge', 'inner'], hO_ = [], hI_ = [], path = null, closed = true;
  if (o.hole) {
    closed = !o.door; path = o.hole.r ? circlePath(o.hole.r, o.hole.cy) : archPath(o.hole, closed);
    if (closed) { hO_ = [path.map(([x, y]) => [x + hO, y])]; hI_ = [path.map(([x, y]) => [hI - x, y]).reverse()]; }
    else {
      const rev = path.slice().reverse(), P = path.length;
      oOut = [[0, 0], ...rev.map(([x, y]) => [x + hO, y]), [2 * hO, 0], [2 * hO, H], [0, H]];
      oIn = [[0, 0], ...path.map(([x, y]) => [hI - x, y]), [2 * hI, 0], [2 * hI, H], [0, H]];
      eO = ['inner', ...Array(P - 1).fill('edge'), 'inner', 'edge', 'edge', 'edge']; eI = ['inner', ...Array(P - 1).fill('edge'), 'inner', 'inner', 'edge', 'inner'];
    }
  }
  L.push(...face({ id: o.id + 'o', tag, outer: oOut, holes: hO_, holeEdges: 'edge', edges: eO, frame: { o: [-hO, o.y0, o.A0], U: [1, 0, 0], V: [0, 1, 0] },
    field: (f, ctx) => o.out(f, ctx, ctx.s - hO, ctx.t), dens: o.dens ?? 1, pal: o.pal || 0, inst: ins, sub: o.sub ?? 1 }));
  L.push(...face({ id: o.id + 'i', tag, outer: oIn, holes: hI_, holeEdges: 'edge', edges: eI, frame: { o: [hI, o.y0, o.A1], U: [-1, 0, 0], V: [0, 1, 0] },
    field: (f, ctx) => o.inn(f, ctx, hI - ctx.s, ctx.t), dens: o.densIn ?? 0.4, pal: o.palIn ?? o.pal ?? 0, inst: ins, sub: o.sub ?? 1 }));
  if (path) {
    const n = closed ? path.length : path.length - 1, S = pathLen(path, closed), T = o.A0 - o.A1;
    L.push(...strip({ id: o.id + 'r', tag, S, T, nu: n, nv: 1, P: (s, t) => { const [x, y] = along(path, s / S * n, closed); return [x, o.y0 + y, o.A0 - t]; },
      field: o.rev, edges: closed ? { s0: 'seam', s1: 'seam', t0: 'edge', t1: 'edge' } : { s0: 'inner', s1: 'inner', t0: 'edge', t1: 'edge' }, dens: o.densRev ?? 0.7, pal: o.pal || 0, inst: ins }));
  }
  return L;
}
// a strip swept round the y axis between two angles: prof [[r, y], ...] counter-clockwise in (r, y) (outside going
// up, like lathe), yAt(th) lifts it (a helical rail); s runs round at radius rRef, t along the profile by segment.
function arcStrip(o) {
  const pr = o.prof, closed = !!o.closed, n = closed ? pr.length : pr.length - 1, T = pathLen(pr, closed), rRef = o.rRef ?? pr[0][0], S = (o.th1 - o.th0) * rRef;
  return strip({ id: o.id, tag: o.tag || 'wood', S, T, nu: o.nu ?? max(4, ceil(S / 0.3)), nv: n, P: (s, t) => { const th = o.th0 + s / rRef, [r, y] = along(pr, t / T * n, closed); return [r * sin(th), y + (o.yAt ? o.yAt(th) : 0), r * cos(th)]; },
    field: o.field, edges: o.edges || { s0: 'edge', s1: 'edge', t0: closed ? 'seam' : 'edge', t1: closed ? 'seam' : 'edge' }, dens: o.dens ?? 0.5, pal: o.pal ?? 3, inst: o.inst });
}

// ------------------------------------------------------------------ carving helpers (moons, as in pass 1)
function moonLit(x, y, r, f, waxing) {
  const dd = hypot(x, y) - r; if (f > 0.98) return dd; if (f < 0.02) return 1;
  const q = sqrt(max(0, r * r - y * y)), xt = (1 - 2 * f) * q, xs = waxing ? x : -x;
  return max(dd, (xt - xs) * 0.8);
}
function moonDisc(f, x, y, r, ph, waxing, glow = 0.8) {
  const disc = hypot(x, y) - r;
  if (disc < 0) { FX.carve(f, disc, 0.003, 0.5, 0); const lit = moonLit(x, y, r, ph, waxing); if (lit < 0) { f.d -= 0.0024 * sst(0, -0.004, lit); f.metal = max(f.metal, sst(0.0005, -0.0015, lit)); f.glow = max(f.glow, glow * sst(0.0005, -0.003, lit)); } }
  FX.inlay(f, abs(disc - r * 0.16 - 0.004), 0.005, 0.55);
}
function phaseBand(f, s, t, tc, r, step, s0 = 0, glow = 0.8) {
  const j = round((s - s0) / step), x = s - s0 - j * step, y = t - tc, ph = 0.5 + 0.5 * cos(j * 0.7), waxing = sin(j * 0.7) < 0;
  if (abs(y) < r * 1.6) moonDisc(f, x, y, r, ph, waxing, glow);
  const xm = x - (x > 0 ? 1 : -1) * step * 0.5; FX.carve(f, FX.starD(xm, y, r * 0.3, r * 0.13, 5, 0), 0.0018, 0.4, 0.7);
  FX.inlay(f, abs(y - r * 1.55), 0.006, 0.55); FX.inlay(f, abs(y + r * 1.55), 0.006, 0.55);
}
const crescentD = (x, y, R, k = 0.045) => max(hypot(x, y) - R, -(hypot(x, y - k) - R * 0.9));
function silverCrescent(f, x, y, R, glow = 0.7) { const cr = crescentD(x, y, R); FX.relief(f, cr, 0.004); f.metal = max(f.metal, 0.9 * sst(0.001, -0.002, cr)); f.glow = max(f.glow, glow * sst(0.001, -0.003, cr)); }
// a moulded stone frame round a hole: a raised band with a silver line, a crescent hood over the top
function holeFrame(f, x, t, h, o = {}) {
  const d = holeD(x, t, h), fr = o.frame ?? 0.1;
  if (d > -0.01 && d < fr + 0.03) { FX.relief(f, d - fr, 0.012); FX.engrave(f, abs(d - fr), 0.008, 0.002, 0); FX.inlay(f, abs(d - fr * 0.5), 0.007, o.glow ?? 0.6); f.moss *= 0.5; }
  if (o.hood !== false) { const ay = h.r ? h.cy + h.r + fr + 0.17 : archTop(h) + fr + 0.17; silverCrescent(f, x, t - ay, 0.09); }
}
// worn sea-green ashlar: courses, staggered joints, moss in the joints, damp streaks
const ashlar = (seed, o = {}) => (f, ctx) => {
  FX.stone(f, ctx, { seed, tone: 0.56, var: 0.55, grain: 0.35, rough: 0.0005, pits: 34, margin: 0.018, cracks: 0.55, wear: 0.9, moss: 0.75, mossOpen: 0.12, tool: { a: 0.5 + seed * 0.3, pitch: 0.012, depth: 0.0006 }, ...o });
  const cH = o.courseH ?? 0.46, cW = o.cutW ?? 0.78, t = ctx.t + (o.t0 || 0), s = ctx.s, row = floor(t / cH), off = (row % 2) * cW * 0.5;
  FX.joint(f, abs(t - round(t / cH) * cH), 0.004, 0.7, ctx.p);
  FX.joint(f, abs(s + off - round((s + off) / cW) * cW), 0.004, 0.6, ctx.p);
  const st = FX.fbm(s * 9 + seed, t * 0.7, seed, 2); f.tone -= 0.05 * sst(0.2, 0.6, st);
};
// lime plaster over the upper floors' inside walls: smooth, hairline cracks, a little uneven
const plaster = seed => (f, ctx) => {
  FX.stone(f, ctx, { seed, tone: 0.66, var: 0.3, grain: 0.08, rough: 0.0003, pits: 10, cracks: 0.35, wear: 0.5, moss: 0, veins: 0 });
  f.d += 0.0009 * FX.fbm(ctx.p[0] * 2.5, ctx.p[1] * 2.5, ctx.p[2] * 2.5 + seed, 3);
};
// oak: grain along axis `ax` of the chart's own point, boards across `bw` (0 = one piece)
const oak = (seed, ax = 1, bw = 0, len = 0) => (f, ctx) => {
  const p = ctx.p, a = p[ax], b = ax === 1 ? atan2(p[0], p[2]) * 0.4 : p[(ax + 1) % 3] + p[(ax + 2) % 3] * 0.7;
  let board = 0, u = b; if (bw) { const bb = ax === 1 ? b : (ax === 0 ? p[2] : p[0]); board = floor(bb / bw); u = bb - board * bw; }
  const g = FX.fbm(a * 1.3 + board * 7.1 + seed, b * 20, board * 1.7, 3), ring = sin(b * 75 + g * 9 + board * 2.3);
  f.tone = 0.46 + 0.13 * g + 0.05 * ring + 0.07 * sin(board * 2.71 + seed); f.d = 0.0004 * (0.5 + 0.5 * ring) + 0.0005 * (0.5 + 0.5 * FX.fbm(p[0] * 30, p[1] * 30, p[2] * 30, 2));
  if (bw) { FX.joint(f, min(u, bw - u), 0.0035, 0, p); if (len) { const e = a + ((board * 0.618) % 1) * len, ej = abs(e - round(e / len) * len); FX.joint(f, ej, 0.003, 0, p); if (ej < 0.06 && abs(u - bw / 2) > bw * 0.25 && abs(u - bw / 2) < bw * 0.32) f.metal = max(f.metal, 0.5 * sst(0.012, 0.006, hypot(ej - 0.035, abs(u - bw / 2) - bw * 0.285))); } }
  if (ctx.ed.edge < 0.01) f.tone += 0.05 * (1 - ctx.ed.edge / 0.01);
};
// slate shingles (the floating cap's cone)
const slate = (seed, pitch = 0.22, cut = 0.26) => (f, ctx) => {
  FX.stone(f, ctx, { seed, tone: 0.42, var: 0.6, grain: 0.4, rough: 0.0005, pits: 40, cracks: 0.3, wear: 0.5, moss: 0.6, mossOpen: 0.18, veins: 0 });
  const t = ctx.t, s = ctx.s, row = floor(t / pitch), v = t - row * pitch, off = (row % 2) * cut * 0.5, j = round((s + off) / cut), u = s + off - j * cut;
  f.d += 0.009 * (v / pitch) - 0.002; f.tone += 0.08 * (1 - v / pitch) + 0.06 * sin(j * 3.1 + row * 1.7);
  FX.joint(f, abs(u), 0.005, 0.4, ctx.p); FX.joint(f, v, 0.004, 0.4, ctx.p);
  if (v > pitch * 0.82) { const tip = hypot(u, (v - pitch * 0.82) * 2) - cut * 0.5; if (tip > 0) f.d += 0.004; }
  if (((row * 7 + j * 3) % 11) === 0 && abs(u) < cut * 0.35 && v > pitch * 0.2 && v < pitch * 0.8) { const cr = max(hypot(u, v - pitch * 0.5) - 0.06, -(hypot(u - 0.025, v - pitch * 0.5 - 0.01) - 0.055)); f.metal = max(f.metal, sst(0.001, -0.002, cr)); f.glow = max(f.glow, 0.6 * sst(0.001, -0.002, cr)); }
};
const rock = seed => (f, ctx) => {
  FX.stone(f, ctx, { seed, tone: 0.42, var: 1.1, grain: 0.5, rough: 0.0022, pits: 18, cracks: 1.4, wear: 0, moss: 1, mossOpen: 0.4, veins: 0.6 });
  const [x, y, z] = ctx.p, n = FX.fbm(x * 1.4 + seed, y * 2.6, z * 1.4, 4);
  f.d += 0.012 * sst(-0.2, 0.5, n) + 0.006 * FX.fbm(x * 6, y * 6, z * 6 + seed, 3);
  const wl = sst(0.12, 0.0, abs(y - B.water - 0.04)); f.tone -= 0.18 * sst(B.water + 0.15, B.water - 0.05, y); f.moss = max(f.moss, 0.9 * wl);
  if (y > B.water + 0.3) f.moss = max(f.moss, 0.7 * sst(0.0, 0.5, FX.fbm(x * 3, y * 3 + seed, z * 3, 3)));
};

export function charts() {
  const L = [];
  // ================================================================== the pool's kerb: a low worn ring with moons
  const K = B.kerb, kSeg = 20, kS = TAU * K.Ro / kSeg;
  const kerbF = (f, ctx) => {
    FX.stone(f, ctx, { seed: 3, tone: 0.5, var: 0.6, grain: 0.3, rough: 0.0006, pits: 30, cracks: 0.8, wear: 1.3, moss: 0.9, mossOpen: 0.35 });
    const [, y, ] = ctx.p, r = hypot(ctx.p[0], ctx.p[2]);
    if (r > K.Ro - 0.01) { phaseBand(f, ctx.s, ctx.t, 0.2, 0.06, kS / 3, kS / 6, 0.45); f.moss = max(f.moss, 0.8 * sst(0.12, 0, y)); }
    else if (y > K.y - 0.005) { FX.inlay(f, abs(r - (K.Ri + K.Ro) / 2), 0.008, 0.4); FX.joint(f, abs(ctx.s - round(ctx.s / (kS / 2)) * (kS / 2)), 0.004, 0.8, ctx.p); }
    else { f.moss = max(f.moss, 0.8); f.tone -= 0.15; }
    FX.joint(f, abs(ctx.s - round(ctx.s / kS) * kS), 0.004, 0.8, ctx.p);
  };
  L.push(...lathe({ profile: [[K.Ro, 0], [K.Ro, K.y], [K.Ri, K.y], [K.Ri, B.water - 0.06]], seg: kSeg, nu: 3, field: kerbF, id: 'kerb', tag: 'pool', dens: 0.4, edges: { t0: 'inner', t1: 'inner' } }));

  // ================================================================== the island: wet rock, five lobes round, flagged top
  const I = B.isle, iSeg = 5, span = TAU / iSeg, yb = B.water - 0.3;
  const rIs = (th, t) => {
    const lob = 0.22 * sin(th * iSeg) + 0.1 * sin(th * iSeg * 2 + 1.3) + 0.06 * sin(th * iSeg * 3 + 0.4);
    const base = I.R0 + lob - (I.R0 - I.Rt) * (t ** 1.3) - 0.08 * sin(t * 9 + th * 10) * t;
    return t > 0.94 ? I.Rt + (base - I.Rt) * (1 - (t - 0.94) / 0.06) : base;
  };
  const yIs = t => yb + (I.y - yb) * (t < 0.94 ? t / 0.94 * 0.97 : 0.97 + 0.03 * (t - 0.94) / 0.06);
  L.push(...strip({ S: span * I.R0, T: 1.3, nu: 22, nv: 7, P: (s, t) => { const th = -span / 2 + s / I.R0, u = t / 1.3, r = rIs(th, u); return [r * sin(th), yIs(u), r * cos(th)]; },
    field: rock(11), id: 'isle', tag: 'isle', dens: 0.4, pal: 2, inst: Array.from({ length: iSeg }, (_, k) => rotY(k * span)), edges: { s0: 'seam', s1: 'seam', t0: 'inner', t1: 'edge' } }));
  const PL = B.plinth, rPl = R10(PL.A);
  const flags = (f, ctx) => {
    FX.stone(f, ctx, { seed: 21, tone: 0.5, var: 0.6, grain: 0.3, rough: 0.0005, pits: 30, cracks: 0.8, wear: 1, moss: 1, mossOpen: 0.4 });
    const r = hypot(ctx.p[0], ctx.p[2]), an = atan2(ctx.p[0], ctx.p[2]);
    FX.joint(f, abs(r - 3.9), 0.004, 0.9, ctx.p);
    const n = r > 3.9 ? 44 : 34, q = an / TAU * n + (r > 3.9 ? 0.5 : 0), d = abs(q - round(q)) * TAU / n * r; FX.joint(f, d, 0.004, 0.9, ctx.p);
    f.moss = max(f.moss, 0.7 * sst(3.95, 4.2, r));
  };
  L.push(...lathe({ profile: [[I.Rt, I.y], [rPl - 0.02, I.y]], seg: 10, nu: 6, field: flags, id: 'flags', tag: 'isle', dens: 0.45, edges: { t0: 'edge', t1: 'inner' } }));

  // ================================================================== the plinth (a moon band all round) and the steps
  const pW = 2 * hsA(PL.A);
  L.push(...nBlock({ n: 10, R: rPl, y0: PL.y0, y1: PL.y1, id: 'pl', tag: 'tower', dens: 0.9, topDens: 0.7, topTo: R10(AO[0]),
    side: all(plain(30, { tone: 0.55, margin: 0.02, moss: 0.9, cracks: 0.6 }), (f, ctx) => { phaseBand(f, ctx.s, ctx.t, 0.25, 0.07, pW / 4, pW / 8, 0.85); }, grounded(YI, 0.14, 4)),
    top: plain(31, { tone: 0.6, moss: 1, mossOpen: 0.3, margin: 0.015 }) }));
  L.push(...box({ w: 2.4, d: 0.55, y0: YI - 0.15, y1: YI + RISE * 0.79, front: all(plain(32, { tone: 0.55, margin: 0.02, moss: 0.9 }), cutLine(0.2, 0.006, 0.0014, 0.3)),
    top: (f, ctx) => { plain(33, { tone: 0.6, moss: 1, mossOpen: 0.2 })(f, ctx); FX.inlay(f, abs(ctx.t + 0.18), 0.008, 0.6); }, place: at(0, 0, PL.A + 0.27), id: 'stp', tag: 'tower', dens: 0.9 }));

  // ================================================================== the walls: three storeys and the parapet
  const winOut = (seed, sto) => (f, ctx, x, t) => { ashlar(seed, { courseH: 0.44 + sto * 0.02 })(f, ctx); holeFrame(f, x, t, WIN); FX.runes(f, ctx.s + sto, t, STH - 0.34, 0.12, seed, 0.09); };
  const panel = (f, x, t, H) => { // a tall carved panel: a crescent cradling a ten-pointed star in silver, two half moons
    const pc = t - H * 0.52, pnl = max(abs(x) - 0.42, abs(pc) - 1.05);
    FX.engrave(f, abs(pnl), 0.008, 0.002, 0.2); FX.inlay(f, abs(pnl + 0.03), 0.006, 0.5);
    const cr = max(hypot(x, pc - 0.25) - 0.26, -(hypot(x, pc - 0.36) - 0.23)); FX.relief(f, cr, 0.006); f.metal = max(f.metal, sst(0.001, -0.002, cr)); f.glow = max(f.glow, 0.7 * sst(0.001, -0.003, cr));
    const sd = FX.starD(x, pc + 0.04, 0.12, 0.06, 10, 0); FX.carve(f, sd, 0.004, 0.4, 0.9); f.metal = max(f.metal, 0.8 * sst(0.001, -0.003, sd + 0.006));
    for (const k of [-1, 1]) moonDisc(f, x, pc + k * 0.62, 0.1, 0.5, k < 0, 0.7);
  };
  const solidOut = (seed, sto) => (f, ctx, x, t) => { ashlar(seed, { courseH: 0.44 + sto * 0.02 })(f, ctx); panel(f, x, t, STH); FX.runes(f, ctx.s + sto, t, STH - 0.34, 0.12, seed, 0.09); if (sto === 0) grounded(FL[0], 0.25, 5)(f, ctx); };
  const reveal = seed => (f, ctx) => { FX.stone(f, ctx, { seed, tone: 0.6, var: 0.5, grain: 0.3, rough: 0.0005, pits: 26, margin: 0.015, cracks: 0.4, wear: 1.0, moss: 0.35 }); FX.joint(f, abs(ctx.s - round(ctx.s / 0.36) * 0.36), 0.004, 0.4, ctx.p); };
  // inside: the kitchen's bare stone, sooty up high and over the hearth; the upper rooms' lime plaster with a silver
  // star frieze under the ceiling and a painted moon-phase dado
  const innStone = (seed, soot = 0) => (f, ctx, x, t) => { ashlar(seed, { courseH: 0.5, cutW: 0.9, moss: 0.25, mossOpen: 0.02, cracks: 0.4 })(f, ctx); f.tone -= 0.06 + 0.18 * sst(2.6, 3.9, t); if (soot) f.tone -= 0.4 * sst(0.75, 0.2, abs(x)) * sst(4.0, 0.6, t); };
  const innPlaster = (seed, h) => (f, ctx, x, t) => {
    plaster(seed)(f, ctx);
    if (t > STH - 0.62 && t < STH - 0.32) { const st = 0.27, j = round(ctx.s / st), sx = ctx.s - j * st, sy = t - (STH - 0.47); FX.carve(f, FX.starD(sx, sy, 0.07, 0.03, j % 3 ? 5 : 10, 0), 0.0012, 0.2, 0.6); f.metal = max(f.metal, 0.7 * sst(0.001, -0.003, FX.starD(sx, sy, 0.07, 0.03, j % 3 ? 5 : 10, 0))); }
    FX.inlay(f, abs(t - (STH - 0.66)), 0.006, 0.4); FX.inlay(f, abs(t - 0.95), 0.008, 0.3);
    if (t < 0.95) f.tone -= 0.12;   // a darker limewash dado
    if (h) { const d = holeD(x, t, h); if (d > 0 && d < 0.09) { f.tone -= 0.08; FX.inlay(f, abs(d - 0.06), 0.005, 0.5); } }
  };
  const doorOut = (f, ctx, x, t) => {
    ashlar(45)(f, ctx); grounded(FL[0], 0.25, 6)(f, ctx);
    const top = archTop(DOOR) + 0.28;   // the arch band's crown
    moonDisc(f, x, t - (top + 0.28), 0.14, 0.999, true, 1.0);
    for (const sx of [-1, 1]) silverCrescent(f, x - sx * 0.4, t - (top + 0.28), 0.1, 0.8);
    if (t > top + 0.5 && t < top + 0.62) FX.runes(f, x + 0.7, t, top + 0.5, 0.1, 9, 0.07);
  };
  const bdoorOut = (f, ctx, x, t) => { ashlar(47, { courseH: 0.46 })(f, ctx); holeFrame(f, x, t, BDOOR, { frame: 0.12, glow: 0.8 }); FX.runes(f, ctx.s + 1, t, STH - 0.34, 0.12, 47, 0.09); };
  const ocuOut = (f, ctx, x, t) => { ashlar(77, { courseH: 0.48 })(f, ctx); holeFrame(f, x, t, OCU, { frame: 0.11, glow: 0.9, hood: false });
    const a = atan2(x, t - OCU.cy), d = hypot(x, t - OCU.cy); if (d > OCU.r + 0.13 && d < OCU.r + 0.33) { const j = round(a / (TAU / 12)), cx = sin(j * TAU / 12) * (OCU.r + 0.23), cy = cos(j * TAU / 12) * (OCU.r + 0.23); moonDisc(f, x - cx, t - OCU.cy - cy, 0.065, 0.5 + 0.5 * cos(j * TAU / 12), j > 0, 0.9); }
    FX.runes(f, ctx.s + 2, t, STH - 0.34, 0.12, 77, 0.09); };
  const SW = (A0, y0, H, k, hole, door, sides, id, out, inn, palIn, o = {}) => L.push(...wallSide({ A0, A1: AI, y0, H, hole, door, sides, id, out, inn, rev: reveal(60 + k), pal: 0, palIn, ...o }));
  // storey 1: the kitchen. Door at side 0, windows at 7, 8, 9, the hearth wall at 6
  SW(AO[0], FL[0], STH, 0, DOOR, true, [0], 'w1d', doorOut, innStone(50), 0, { dens: 1.1, densIn: 0.45 });
  SW(AO[0], FL[0], STH, 0, WIN, false, [7, 8, 9], 'w1w', winOut(51, 0), (f, ctx, x, t) => { innStone(52)(f, ctx, x, t); FX.inlay(f, abs(holeD(x, t, WIN) - 0.06), 0.006, 0.5); }, 0);
  SW(AO[0], FL[0], STH, 0, null, false, [1, 2, 3, 4, 5], 'w1s', solidOut(53, 0), innStone(54), 0);
  SW(AO[0], FL[0], STH, 0, null, false, [6], 'w1h', solidOut(55, 0), innStone(56, 1), 0, { densIn: 0.45 });
  // storey 2: the library. Balcony door at side 0, windows at 1, 3, 4, 9
  SW(AO[1], FL[1], STH, 1, BDOOR, true, [0], 'w2d', bdoorOut, innPlaster(70, BDOOR), 4, { dens: 1.0 });
  SW(AO[1], FL[1], STH, 1, WIN, false, [1, 3, 4, 9], 'w2w', winOut(71, 1), innPlaster(72, WIN), 4);
  SW(AO[1], FL[1], STH, 1, null, false, [2, 5, 6, 7, 8], 'w2s', solidOut(73, 1), innPlaster(74), 4);
  // storey 3: the bedchamber. Round moon windows at 9, 0, 1 (over the stair's foot), windows at 3, 4, 6, 7, 8
  SW(AO[2], FL[2], STH, 2, OCU, false, [9, 0, 1], 'w3o', ocuOut, innPlaster(75, OCU), 4);
  SW(AO[2], FL[2], STH, 2, WIN, false, [3, 4, 6, 7, 8], 'w3w', winOut(76, 2), innPlaster(78, WIN), 4);
  SW(AO[2], FL[2], STH, 2, null, false, [2, 5], 'w3s', solidOut(79, 2), innPlaster(80), 4);
  // the parapet round the moon terrace (1 m), its cap, and broken merlons above
  SW(AO[3], FL[3], 1.0, 3, null, false, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 'wp', (f, ctx, x, t) => { ashlar(81, { courseH: 0.5, moss: 1, mossOpen: 0.2 })(f, ctx); phaseBand(f, ctx.s, t, 0.5, 0.07, hsA(AO[3]) / 2, hsA(AO[3]) / 4, 0.85); },
    (f, ctx) => { ashlar(82, { courseH: 0.5, moss: 1, mossOpen: 0.25 })(f, ctx); }, 0, { dens: 0.8, densIn: 0.45 });
  L.push(...ringFace({ n: 10, R: R10(AO[3]), Ri: R10(AI), y: FL[3] + 1.0, id: 'wpT', tag: 'wall', dens: 0.6, field: (f, ctx) => { plain(83, { tone: 0.6, moss: 1, mossOpen: 0.5, margin: 0.015 })(f, ctx); FX.inlay(f, abs(ctx.t - 0.25), 0.01, 0.8); } }));
  const mer = (h, k) => slab({ outline: [[-0.47, 0], [0.47, 0], [0.47, h * 0.62], [0.3, h * 0.66], [0.21, h * 0.93], [0.02, h], [-0.12, h * 0.8], [-0.29, h * 0.84], [-0.47, h * (0.5 + 0.15 * k)]], z0: -0.22, z1: 0.22,
    front: all(ashlar(84 + k, { courseH: 0.3, cutW: 0.95, moss: 1, mossOpen: 0.3 }), (f, ctx) => { f.tone -= 0.12 * sst(h * 0.5, h, ctx.t); }),
    side: plain(87 + k, { tone: 0.5, moss: 1, mossOpen: 0.7, cracks: 1.5, rough: 0.003, wear: 0 }), id: 'mr' + k, tag: 'tower', dens: 0.7, sideDens: 0.45 });
  const mH = [0.7, 1.05, 0.45], mR = (AO[3] + AI) / 2;
  for (let k = 0; k < 3; k++) L.push(...copies(mer(mH[k], k), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(i => i % 3 === k && i !== 3).map(i => rotY(i * 36 * DEG).multiply(at(0, FL[3] + 1.0, mR)).multiply(rotZ((i % 2 ? 1 : -1) * 0.04)))));
  // bands between the storeys (just under each floor) and a moon cornice under the parapet
  const band = (Alow, Aup, y1, seed, kind) => {
    const A = Alow + 0.13, W = 2 * hsA(A), H = 0.3;
    const side = all(plain(seed, { tone: 0.62, margin: 0.014, moss: 0.6, cracks: 0.4 }), cutLine(0.03, 0.006, 0.0015, 0.3), cutLine(H - 0.03, 0.006, 0.0015, 0.3),
      kind === 'moon' ? (f, ctx) => phaseBand(f, ctx.s, ctx.t, H / 2, 0.065, W / 4, W / 8, 0.8) : runeBand(0.08, H - 0.16, seed, 0.09));
    return nBlock({ n: 10, R: R10(A), y0: y1 - H, y1, side, top: plain(seed + 1, { tone: 0.6, moss: 1, mossOpen: 0.45 }), topTo: R10(Aup), underTo: R10(Alow), under: plain(seed + 2, { tone: 0.4, moss: 0.5 }), id: 'b' + seed, tag: 'tower', dens: 0.9, topDens: 0.5 });
  };
  L.push(...band(AO[0], AO[1], FL[1] - 0.02, 90, 'rune'));
  L.push(...band(AO[1], AO[2], FL[2] - 0.02, 92, 'moon'));
  L.push(...band(AO[2] + 0.02, AO[3], FL[3] - 0.02, 94, 'rune'));

  // ================================================================== the front door's portal: a pointed arch band on jambs
  const D = DOOR, dz = AO[0] + 0.15, dW = 0.28, dD = 0.3, spring = FL[0] + D.sp;
  const da = arch({ span: D.hw, c: D.c, spring, w: dW, d: dD, z: dz, id: 'dar', tag: 'door', dens: 1.2,
    front: (f, ctx) => { FX.stone(f, ctx, { seed: 50, tone: 0.6, var: 0.5, grain: 0.3, rough: 0.0004, pits: 24, margin: 0.02, cracks: 0.4, wear: 0.8, moss: 0.5 }); const S = da.S_mid, u = ctx.s / S, q = u * 7, j = abs(q - round(q)) * S / 7; FX.joint(f, j, 0.004, 0.5, ctx.p);
      const cu = (floor(q) + 0.5) / 7, du = (u - cu) * S, dv = ctx.t - dW / 2; if (floor(q) < 7) moonDisc(f, du, dv, 0.065, 0.5 + 0.5 * cos(floor(q) * 0.9), floor(q) % 2 === 0, 0.9);
      FX.inlay(f, abs(ctx.t - 0.035), 0.007, 0.7); FX.engrave(f, abs(ctx.t - (dW - 0.03)), 0.006, 0.0014, 0.3); },
    under: (f, ctx) => { plain(51, { tone: 0.5, moss: 0.4, margin: 0.01 })(f, ctx); FX.inlay(f, abs(ctx.t - dD / 2), 0.01, 0.8); } });
  L.push(...da.charts);
  const jamb = (f, ctx) => { plain(52, { tone: 0.58, margin: 0.018, moss: 0.8, cracks: 0.5 })(f, ctx); grounded(FL[0], 0.2, 7)(f, ctx); FX.inlay(f, abs(ctx.s - 0.14), 0.008, 0.6); FX.runes(f, ctx.t, 0.14 - ctx.s + 0.1, 0.1, 0.09, 4, 0.08); };
  L.push(...copies(box({ w: dW, d: dD, y0: FL[0], y1: spring, front: jamb, top: false, id: 'jb', tag: 'door', dens: 0.9 }), [at(-(D.hw + dW / 2), 0, dz), at(D.hw + dW / 2, 0, dz)]));
  // thresholds through the walls: the front door's and the balcony door's
  // face() needs the outline counter-clockwise as seen from above: (s, t) = (x, z) seen along U x V = -y, so flip it
  const thrUp = (hw, A0, y, id, seed) => { return face({ id, tag: 'floor', outer: [[-hw, -(A0 + 0.0)], [hw, -(A0 + 0.0)], [hw, -(AI - 0.04)], [-hw, -(AI - 0.04)]], frame: { o: [0, y + 0.004, 0], U: [1, 0, 0], V: [0, 0, -1] }, sub: 1, dens: 0.7,
    field: (f, ctx) => { FX.stone(f, ctx, { seed, tone: 0.6, var: 0.5, pits: 24, margin: 0.015, cracks: 0.5, wear: 1.4, moss: 0.4 }); f.d += 0.004 * sst(0.4, 0, abs(ctx.s)); const zz = -ctx.t; FX.inlay(f, abs(zz - (A0 + AI) / 2), 0.012, 0.9); FX.runes(f, ctx.s + 3, zz, (A0 + AI) / 2 + 0.03, 0.1, seed, 0.08); } }); };
  L.push(...thrUp(DOOR.hw + 0.02, AO[0] + 0.3, FL[0], 'thr1', 57), ...thrUp(BDOOR.hw + 0.02, AO[1], FL[1], 'thr2', 58));

  // ================================================================== the balcony over the front door (library)
  const bA = AO[1], bD = 1.25, bW = 2.4, bY = FL[1];
  L.push(...box({ w: bW, d: bD, y0: bY - 0.24, y1: bY, place: at(0, 0, bA - 0.02 + bD / 2), id: 'bal', tag: 'balcony', dens: 0.7,
    front: all(plain(100, { tone: 0.6, margin: 0.015, moss: 0.6 }), runeBand(0.06, 0.12, 100, 0.08)),
    top: (f, ctx) => { FX.stone(f, ctx, { seed: 101, tone: 0.56, var: 0.6, pits: 28, cracks: 0.8, wear: 1, moss: 1, mossOpen: 0.35 }); FX.joint(f, abs(ctx.s - round(ctx.s / 0.6) * 0.6), 0.004, 0.8, ctx.p); FX.joint(f, abs(ctx.t - round(ctx.t / 0.62) * 0.62), 0.004, 0.8, ctx.p); silverCrescent(f, ctx.s, ctx.t + 0.05, 0.16, 0.8); },
    under: plain(102, { tone: 0.42, moss: 0.5 }) }));
  const corbel = slab({ outline: ccw([[0, 0], [0.95, 0], [0.82, -0.14], [0.55, -0.24], [0.3, -0.48], [0.12, -0.7], [0, -0.74]]), z0: -0.11, z1: 0.11, smooth: false,
    front: all(plain(103, { tone: 0.58, margin: 0.012, moss: 0.7 }), (f, ctx) => moonDisc(f, ctx.s - 0.3, ctx.t + 0.22, 0.07, 0.999, true, 0.9)), side: plain(104, { tone: 0.55, moss: 0.6 }), id: 'bco', tag: 'balcony', dens: 0.8, sideDens: 0.5 });
  L.push(...copies(corbel, [-0.85, 0, 0.85].map(x => at(x, bY - 0.24, bA - 0.02).multiply(rotY(-PI / 2)))));
  // the balustrade: pierced with round moons, a silver line on its coping
  const pierce = (x, y) => circlePath(0.14, 0, 10).map(([a, b]) => [x + a, y + b]);
  const balF = (f, ctx) => { plain(105, { tone: 0.6, margin: 0.016, moss: 0.7, cracks: 0.5 })(f, ctx); FX.inlay(f, abs(ctx.t - 0.93), 0.008, 0.8); FX.engrave(f, abs(ctx.t - 0.12), 0.006, 0.0015, 0.3); };
  L.push(...slab({ outline: [[-bW / 2, 0], [bW / 2, 0], [bW / 2, 1.0], [-bW / 2, 1.0]], holes: [-0.75, 0, 0.75].map(x => pierce(x, 0.5)), z0: -0.07, z1: 0.07, front: balF, side: plain(106, { tone: 0.55, moss: 0.6 }), smooth: false, sub: 1,
    place: at(0, bY, bA - 0.02 + bD - 0.07), id: 'bbf', tag: 'balcony', dens: 0.7, sideDens: 0.45 }));
  L.push(...copies(slab({ outline: [[0, 0], [bD - 0.14, 0], [bD - 0.14, 1.0], [0, 1.0]], holes: [pierce((bD - 0.14) / 2, 0.5)], z0: -0.07, z1: 0.07, front: balF, side: plain(107, { tone: 0.55, moss: 0.6 }), smooth: false, sub: 1, id: 'bbs', tag: 'balcony', dens: 0.7, sideDens: 0.45 }),
    [-1, 1].map(sx => at(sx * (bW / 2 - 0.07), bY, bA - 0.02).multiply(rotY(-PI / 2)))));

  // ================================================================== floors
  // the kitchen floor: big worn flags with a silver sigil round the column (two rings, runes, a ten-pointed star)
  L.push(...ngonFace({ n: 10, R: R10(AI) + 0.01, y: FL[0], id: 'f1', tag: 'floor', dens: 0.55, sub: 2, field: (f, ctx) => {
    FX.stone(f, ctx, { seed: 120, tone: 0.5, var: 0.7, grain: 0.3, rough: 0.0006, pits: 30, cracks: 0.9, wear: 0.4, moss: 0.35, mossOpen: 0.06 });
    const s = ctx.s, t = ctx.t, r = hypot(s, t), a = atan2(s, t), row = floor(t / 0.62), off = (row % 3) * 0.23;
    FX.joint(f, abs(t - round(t / 0.62) * 0.62), 0.005, 0.3, ctx.p); FX.joint(f, abs(s + off - round((s + off) / 0.7) * 0.7), 0.005, 0.3, ctx.p);
    f.d += 0.003 * sst(1.4, 0.4, abs(r - 1.2));   // a path worn round the column
    FX.inlay(f, abs(r - 1.15), 0.022, 1.0); FX.inlay(f, abs(r - 0.92), 0.01, 0.9); FX.runes(f, a * 1.03, r, 0.95, 0.17, 12, 0.11);
    const sd = FX.starD(s, t, 0.85, 0.5, 10, 0); FX.inlay(f, abs(sd), 0.012, 0.9);
    const j = round(a / (TAU / 10)), cx = sin(j * TAU / 10) * 1.32, cy = cos(j * TAU / 10) * 1.32; if (hypot(s - cx, t - cy) < 0.1) moonDisc(f, s - cx, t - cy, 0.075, 0.5 + 0.5 * cos(j * 0.63), j % 2 === 0, 1.0);
  } }));
  // the decks of floors 2, 3 and the roof: the 10-gon less the stairwell hole, 6 cm planks on radial joists
  const holePts = (rin, step = 6 * DEG) => {
    const pts = [], wallPt = th => { const r = wallR(AI, th) + 0.005; return [r * sin(th), r * cos(th)]; };
    pts.push(wallPt(HB));
    for (let k = 0; k < 20; k++) { const c = (18 + 36 * k) * DEG; if (c > HB && c < HA + TAU) pts.push(wallPt(c)); }
    pts.push(wallPt(HA + TAU));
    const na = ceil((HB - HA) / step); for (let i = 0; i <= na; i++) { const th = HA + (HB - HA) * i / na; pts.push([rin * sin(th), rin * cos(th)]); }
    return pts;
  };
  const deckXZ = holePts(SR0);
  const deckTop = (id, field, inst, pal, dens) => face({ id, tag: 'floor', outer: ccw(deckXZ.map(([x, z]) => [x, -z])), frame: { o: [0, FL[1], 0], U: [1, 0, 0], V: [0, 0, -1] }, field, sub: 2, dens, pal, inst, edges: deckXZ.map(() => 'inner') });
  const planks = (seed, bw = 0.17) => (f, ctx) => {
    oak(seed, 0, bw, 2.1)(f, ctx); const r = hypot(ctx.p[0], ctx.p[2]);
    f.tone -= 0.1 * sst(1.6, 0.6, abs(r - 1.1)) * 0;   // (kept even)
    f.d += 0.0015 * sst(0.5, 0.0, abs(r - 0.9));       // feet have worn a soft path round the column
  };
  L.push(...deckTop('dk', planks(130), [MK(0), MK(1)], 3, 0.42));
  L.push(...deckTop('dkr', (f, ctx) => {   // the moon terrace: worn flags, a silver rune circle and star round the middle
    FX.stone(f, ctx, { seed: 132, tone: 0.55, var: 0.6, pits: 26, cracks: 1, wear: 1, moss: 1, mossOpen: 0.45 });
    const s = ctx.s, t = ctx.t, r = hypot(s, t), a = atan2(s, t), ring = floor(r / 0.55), q = a / TAU * (6 + ring * 6);
    FX.joint(f, abs(r - round(r / 0.55) * 0.55), 0.005, 0.9, ctx.p); FX.joint(f, abs(q - round(q)) * TAU / (6 + ring * 6) * r, 0.005, 0.9, ctx.p);
    FX.inlay(f, abs(r - 1.22), 0.03, 1); FX.inlay(f, abs(r - 0.98), 0.012, 0.9); FX.runes(f, a * 1.1, r, 1.01, 0.17, 12, 0.12);
    const sd = FX.starD(s, t, 0.9, 0.55, 10, 0); FX.inlay(f, abs(sd), 0.02, 1); moonDisc(f, s, t, 0.22, 0.999, true, 1.0);
  }, [MK(2)], 0, 0.5));
  // the decks' undersides (the ceilings below), the curved trimmer round the hole, joists, trimmers, stubs, corbels
  const decks = [MK(0), MK(1), MK(2)];
  L.push(...face({ id: 'dku', tag: 'floor', outer: ccw(deckXZ.map(([x, z]) => [x, z])), frame: { o: [0, FL[1] - DECK, 0], U: [1, 0, 0], V: [0, 0, 1] }, field: oak(134, 0, 0.17, 2.1), sub: 2, dens: 0.3, pal: 3, inst: decks, edges: deckXZ.map(() => 'inner') }));
  L.push(...arcStrip({ id: 'trm', th0: HA, th1: HB, prof: [[SR0 - 0.12, FL[1] - DECK], [SR0 - 0.12, FL[1] - DECK - JD], [SR0, FL[1] - DECK - JD], [SR0, FL[1]]], rRef: SR0, field: oak(135, 1), inst: decks, dens: 0.4 }));
  const joist = (Lr, id) => box({ w: 0.12, d: Lr, y0: -JD, y1: 0, top: false, front: oak(136, 2), side: oak(137, 2), under: oak(138, 2), id, tag: 'floor', dens: 0.35, pal: 3, sub: 0 });
  const jFull = [], jStub = [], corb = [], jR0 = 0.24;
  for (let j = 0; j < 20; j++) {
    const ph = (9 + 18 * j) * DEG, phn = ph < HA - 0.3 * DEG ? ph + TAU : ph; void phn;
    const inHole = ph > HA && ph < HB;
    if (inHole) jStub.push(rotY(ph).multiply(at(0, FL[1] - DECK, (jR0 + SR0 - 0.12) / 2)));
    else { jFull.push(rotY(ph).multiply(at(0, FL[1] - DECK, (jR0 + wallR(AI, ph) + 0.05) / 2))); corb.push(rotY(ph).multiply(at(0, FL[1] - DECK - JD, wallR(AI, ph) - 0.13))); }
  }
  for (const [th, sx] of [[HA, -1], [HB, 1]]) { jFull.push(rotY(th).multiply(at(sx * 0.06, FL[1] - DECK, (jR0 + wallR(AI, th) + 0.05) / 2))); corb.push(rotY(th).multiply(at(sx * 0.06, FL[1] - DECK - JD, wallR(AI, th) - 0.13))); }
  const lenFull = AI + 0.05 - jR0 + 0.14;   // long enough to reach into the wall at the corners
  L.push(...copies(joist(lenFull, 'jf'), decks.flatMap(m => jFull.map(j => m.clone().multiply(j)))));
  L.push(...copies(joist(SR0 - 0.12 - jR0, 'js'), decks.flatMap(m => jStub.map(j => m.clone().multiply(j)))));
  L.push(...copies(box({ w: 0.17, d: 0.26, y0: -0.26, y1: 0, top: false, front: (f, ctx) => { plain(139, { tone: 0.58, margin: 0.012, moss: 0.3 })(f, ctx); silverCrescent(f, ctx.s - 0.085, ctx.t - 0.13, 0.04, 0.6); }, side: plain(140, { tone: 0.55 }), under: plain(141, { tone: 0.45 }), id: 'cb', tag: 'floor', dens: 0.55, sub: 0 }),
    decks.flatMap(m => corb.map(j => m.clone().multiply(j)))));
  // the turned oak centre column of each storey (the kitchen's in stone) with its flared capital: the joists' hub
  const colH = STH - DECK - JD, colProf = [[0.26, 0], [0.26, 0.08], [0.21, 0.16], [0.19, 0.35], [0.2, colH - 0.55], [0.23, colH - 0.42], [0.21, colH - 0.36], [0.3, colH - 0.16], [0.36, colH - 0.04], [0.36, colH], [0.2, colH]];
  const colF = (f, ctx) => { oak(142, 1)(f, ctx); const y = ctx.p[1], a = atan2(ctx.p[0], ctx.p[2]); if (y > 0.5 && y < colH - 0.6) { const st = TAU / 6, k = round(a / st), dx = (a - k * st) * 0.2, y2 = y - k * 0.09, j = round(y2 / 0.54), dy = y2 - j * 0.54, n = k + 3 + j * 6; moonDisc(f, dx, dy, 0.055, 0.5 + 0.5 * cos(n * 0.7), sin(n * 0.7) < 0, 0.7); }
    FX.inlay(f, abs(y - (colH - 0.42)), 0.012, 0.8); FX.inlay(f, abs(y - 0.16), 0.01, 0.6); };
  const col = lathe({ profile: colProf, seg: 8, nu: 2, nv: 10, field: colF, id: 'col', tag: 'floor', dens: 0.5, pal: 3, edges: { t0: 'inner', t1: 'inner' } });
  for (const c of col) c.inst = [{ m: at(0, FL[0], 0), pal: 0 }, { m: at(0, FL[1], 0), pal: 3 }, { m: at(0, FL[2], 0), pal: 3 }].flatMap(I => c.inst.map(i => ({ m: I.m.clone().multiply(i), pal: I.pal })));
  L.push(...col);

  // ================================================================== the wall stair: 3 flights x 17 treads, half a turn each
  const TH = RISE + 0.07, tPts = [[SR0, 0], [SR1, 0], [SR1, DEL / 2], [SR1, DEL], [SR0, DEL]].map(([r, a]) => [r * sin(a), r * cos(a)]);
  const treadTop = (f, ctx) => {
    FX.stone(f, ctx, { seed: 150, tone: 0.58, var: 0.55, grain: 0.3, rough: 0.0005, pits: 26, margin: 0.012, cracks: 0.5, wear: 1.4, moss: 0.25, mossOpen: 0.04 });
    const x = ctx.s, z = -ctx.t, r = hypot(x, z); f.d += 0.004 * sst(0.45, 0, abs(r - 1.88)); f.tone += 0.07 * sst(0.45, 0, abs(r - 1.88));
    const u = x - 0.075, v = z - 1.88; silverCrescent(f, u, v, 0.05, 0.9); FX.inlay(f, abs(x - 0.02), 0.006, 0.5);
  };
  const tSide = plain(151, { tone: 0.52, margin: 0.012, moss: 0.2, cracks: 0.5 });
  const treadParts = [
    ...face({ id: 'trT', tag: 'stair', outer: ccw(tPts.map(([x, z]) => [x, -z])), frame: { o: [0, 0, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: treadTop, sub: 0, dens: 0.75, edges: ['edge', 'inner', 'inner', 'edge', 'edge'] }),
    ...face({ id: 'trU', tag: 'stair', outer: ccw(tPts.map(([x, z]) => [x, z])), frame: { o: [0, -TH, 0], U: [1, 0, 0], V: [0, 0, 1] }, field: tSide, sub: 0, dens: 0.35 }),
    ...face({ id: 'trF', tag: 'stair', outer: [[0, 0], [SR1 - SR0, 0], [SR1 - SR0, TH], [0, TH]], frame: { o: [0, -TH, SR0], U: [0, 0, 1], V: [0, 1, 0] }, field: all(tSide, (f, ctx) => FX.runes(f, ctx.s, ctx.t, TH - 0.15, 0.09, 152, 0.08)), sub: 0, dens: 0.55, edges: ['inner', 'inner', 'edge', 'edge'] }),
    ...face({ id: 'trB', tag: 'stair', outer: [[0, 0], [SR1 - SR0, 0], [SR1 - SR0, TH], [0, TH]], frame: { o: [SR1 * sin(DEL), -TH, SR1 * cos(DEL)], U: [-sin(DEL), 0, -cos(DEL)], V: [0, 1, 0] }, field: tSide, sub: 0, dens: 0.35 }),
    ...strip({ id: 'trI', tag: 'stair', S: SR0 * DEL, T: TH, nu: 2, nv: 1, flip: true, P: (s, t) => [SR0 * sin(s / SR0), -TH + t, SR0 * cos(s / SR0)], field: tSide, dens: 0.45 }),
  ];
  const flights = [MK(0), MK(1), MK(2)], treadM = [];
  for (const m of flights) for (let j = 0; j < NT; j++) treadM.push(m.clone().multiply(at(0, FL[0] + (j + 1) * RISE, 0)).multiply(rotY(S0 + j * DEL)));
  for (const c of treadParts) c.inst = treadM.slice();
  L.push(...treadParts);
  // the stair's rail: a turned oak handrail on square balusters, one per tread from the third
  const railLine = th => FL[0] + RISE * ((th - S0) / DEL + 0.5) + 0.95;
  const railProf = (rc, y0, y1, w = 0.05) => [[rc + w, y0], [rc + w, y1], [rc - w, y1], [rc - w, y0]];
  L.push(...arcStrip({ id: 'srl', th0: S0 + 2 * DEL, th1: S0 + NT * DEL, prof: railProf(1.42, -0.045, 0.045), closed: true, rRef: 1.42, yAt: railLine, field: oak(153, 0), inst: flights, nu: 22, dens: 0.4 }));
  const bal = box({ w: 0.07, d: 0.07, y0: 0, y1: 0.95, top: false, front: oak(154, 1), side: oak(155, 1), id: 'bls', tag: 'wood', dens: 0.4, pal: 3, sub: 0 });
  const balM = [];
  for (const m of flights) for (let j = 2; j < NT; j++) { const th = S0 + (j + 0.5) * DEL; balM.push(m.clone().multiply(rotY(th)).multiply(at(0, FL[0] + (j + 1) * RISE, 1.42))); }
  // the stairwell holes' guard rails on floors 2, 3 and the roof: along the hole's inner edge and its far end
  const hRail = arcStrip({ id: 'hrl', th0: HA - 0.03, th1: HB, prof: railProf(1.27, FL[1] + 0.9, FL[1] + 1.0), closed: true, rRef: 1.27, field: oak(156, 0), inst: decks, nu: 10, dens: 0.4 });
  L.push(...hRail);
  const rEnd = wallR(AI, HA) + 0.03, rLen = rEnd - 1.22;
  L.push(...copies(box({ w: 0.1, d: rLen, y0: 0.9, y1: 1.0, front: oak(157, 2), side: oak(158, 2), under: oak(159, 2), id: 'hrr', tag: 'wood', dens: 0.4, pal: 3, sub: 0 }), decks.map(m => m.clone().multiply(rotY(HA)).multiply(at(-0.06, FL[1], 1.22 + rLen / 2)))));
  const nArc = ceil((HB - HA) * 1.27 / 0.3);
  for (const m of decks) {
    for (let i = 0; i <= nArc; i++) { const th = HA + (HB - HA - 0.02) * i / nArc; balM.push(m.clone().multiply(rotY(th)).multiply(at(0, FL[1], 1.27))); }
    for (const r of [1.62, 1.95, 2.25]) balM.push(m.clone().multiply(rotY(HA)).multiply(at(-0.06, FL[1], r)));
  }
  L.push(...copies(bal, balM));

  // ================================================================== the kitchen hearth: a chimney breast with an arched fire hole
  const HTH = 6 * 36 * DEG, bh = STH - DECK - JD;
  L.push(...slab({ outline: [[-0.75, 0], ...archPath(FIRE, false).reverse(), [0.75, 0], [0.75, bh], [-0.75, bh]].filter((p, i, a) => i === 0 || hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6), z0: -0.28, z1: 0.28, smooth: false,
    front: (f, ctx) => { ashlar(160, { courseH: 0.38, cutW: 0.5 })(f, ctx); const x = ctx.s, t = ctx.t; f.tone -= 0.45 * sst(0.9, 0.1, abs(x)) * sst(2.6, 1.1, t) * sst(1.0, 1.25, t + 0.6) + 0.25 * sst(0.25, -0.05, archD(x, t, FIRE));
      if (t > 2.0 && t < 3.3) { panel(f, x * 1.4, t - 0.6, 3.2); } FX.inlay(f, abs(archD(x, t, FIRE) - 0.08), 0.01, 0.8); },
    side: (f, ctx) => { plain(161, { tone: 0.4, margin: 0.012, moss: 0 })(f, ctx); f.tone -= 0.35 * sst(1.5, 0.3, ctx.p[1]) * sst(0.8, 0.2, abs(ctx.p[0])); }, id: 'hth', tag: 'hearth', dens: 0.6, sideDens: 0.45,
    place: rotY(HTH + PI).multiply(at(0, FL[0], -(AI - 0.27))) }));
  // a hearth stone in front and an oak mantel beam
  L.push(...box({ w: 1.8, d: 0.5, y0: FL[0] - 0.02, y1: FL[0] + 0.07, front: plain(162, { tone: 0.42, margin: 0.012 }), top: (f, ctx) => { plain(163, { tone: 0.4, margin: 0.015, wear: 1.5 })(f, ctx); f.tone -= 0.2 * sst(0.4, 0, ctx.t + 0.25); }, place: rotY(HTH + PI).multiply(at(0, 0, -(AI - 0.55 - 0.25))), id: 'hst', tag: 'hearth', dens: 0.6 }));
  L.push(...box({ w: 1.75, d: 0.3, y0: 0, y1: 0.24, front: oak(164, 0), side: oak(165, 2), top: oak(166, 0), under: oak(167, 0), place: rotY(HTH + PI).multiply(at(0, FL[0] + 1.45, -(AI - 0.55 - 0.13))), id: 'mtl', tag: 'hearth', dens: 0.5, pal: 3 }));

  // ================================================================== slender stepped buttresses at four corners
  const bOut = [[0, YI - 0.1], [1.15, YI - 0.1], [1.15, 4.3], [0.9, 4.9], [0.9, 8.4], [0.62, 8.9], [0.62, 12.3], [0.3, 12.9], [0, 12.9]], BT = 0.42;
  const buttF = (f, ctx) => { ashlar(140, { courseH: 0.4, cutW: 2.0, moss: 0.9 })(f, ctx); grounded(YI, 0.3, 9)(f, ctx); FX.inlay(f, abs(ctx.s - 0.08), 0.008, 0.5); };
  const buttS = (f, ctx) => { plain(141, { tone: 0.6, margin: 0.015, moss: 0.8, mossOpen: 0.2, cracks: 0.6 })(f, ctx); FX.inlay(f, abs(ctx.t - BT / 2), 0.012, 0.7); };
  L.push(...copies(slab({ outline: bOut, z0: -BT / 2, z1: BT / 2, front: buttF, side: buttS, id: 'bt', tag: 'tower', dens: 0.45, sideDens: 0.6 }),
    [54, -54, 126, -126].map(d => rotY(d * DEG - PI / 2).multiply(at(2.95, 0, 0)))));

  // ================================================================== the floating half (as in pass 1, lifted a little)
  const ringBand = (o, id, seed) => {
    const { Ro, Ri, h } = o, seg = 10, kS = TAU * Ro / seg;
    const F = (f, ctx) => {
      FX.stone(f, ctx, { seed, tone: 0.6, var: 0.6, grain: 0.35, rough: 0.0006, pits: 30, cracks: 0.9, wear: 1.2, moss: 0.6, mossOpen: 0.3 });
      const t = ctx.t, s = ctx.s;
      if (t < h) phaseBand(f, s, t, h / 2, 0.09, kS / 3, kS / 6, 0.95);
      else if (t < h + (Ro - Ri)) { FX.inlay(f, abs(t - h - (Ro - Ri) / 2), 0.012, 0.8); FX.joint(f, abs(s - round(s / (kS / 2)) * (kS / 2)), 0.004, 0.8, ctx.p); }
      else if (t < 2 * h + (Ro - Ri)) FX.runes(f, s, t, h + (Ro - Ri) + 0.15, h - 0.3, seed, 0.1);
      else { f.tone -= 0.12; FX.inlay(f, abs(t - (2 * h + 1.5 * (Ro - Ri))), 0.01, 0.9); }
      FX.joint(f, abs(s - round(s / kS) * kS), 0.004, 0.7, ctx.p);
    };
    return lathe({ profile: [[Ro, -h / 2], [Ro, h / 2], [Ri, h / 2], [Ri, -h / 2], [Ro, -h / 2]], seg, nu: 5, field: F, id, tag: 'float', dens: 0.75, edges: { t0: 'edge', t1: 'edge' } });
  };
  const RA = B.ringA, RC = B.ringC;
  const mA = at(0, RA.y, 0).multiply(rotX(RA.tilt)).multiply(rotZ(-0.05)), mC = at(0, RC.y, 0).multiply(rotX(RC.tilt)).multiply(rotZ(0.08));
  L.push(...copies(ringBand(RA, 'ra', 90), [mA]));
  L.push(...copies(ringBand(RC, 'rc', 96), [mC]));
  const anchorsA = [], anchorsC = [];
  for (let k = 0; k < 10; k++) { const th = (k + 0.5) * 36 * DEG, rr = (RA.Ro + RA.Ri) / 2; anchorsA.push(v3(mA, sin(th) * rr, -RA.h / 2, cos(th) * rr)); }
  for (let k = 0; k < 10; k++) { const th = k * 36 * DEG, rr = (RC.Ro + RC.Ri) / 2; anchorsC.push(v3(mC, sin(th) * rr, -RC.h / 2, cos(th) * rr)); }
  const RB = B.ringB, mB = [], anchorsB = [];
  const lancetC = (f, x, t, hood, glow) => { const h = { hw: 0.26, b: 0.75, sp: 1.65, c: 0.11 }; holeFrame(f, x, t, h, { frame: 0.08, glow, hood }); const d = archD(x, t, h); if (d < 0) { FX.carve(f, d, 0.05, 0.92, 0); f.tone -= 0.2; f.moss = 0; } };
  const frag = k => {
    const w = 1.6, h = 2.6;
    const pts = k === 0
      ? [[-w / 2, -h / 2 + 0.2], [-0.3, -h / 2], [0.1, -h / 2 + 0.3], [w / 2, -h / 2 + 0.05], [w / 2, h / 2 - 0.45], [0.35, h / 2 - 0.1], [0.05, h / 2 - 0.5], [-0.3, h / 2], [-w / 2, h / 2 - 0.25]]
      : [[-w / 2 + 0.1, -h / 2], [0.2, -h / 2 + 0.18], [w / 2, -h / 2 + 0.4], [w / 2 - 0.05, h / 2 - 0.15], [0.15, h / 2], [-0.25, h / 2 - 0.4], [-w / 2, h / 2 - 0.15], [-w / 2 - 0.05, -h / 2 + 0.5]];
    const fr = (f, ctx) => { ashlar(100 + k, { courseH: 0.42, cutW: 0.7, moss: 0.8 })(f, { ...ctx, t: ctx.t + h / 2, s: ctx.s + w / 2 }); lancetC(f, ctx.s, ctx.t + h / 2, true, 0.7); f.tone += 0.06 * sst(0.08, 0, ctx.ed.edge); };
    return slab({ outline: pts, z0: -0.27, z1: 0.27, front: fr, back: (f, ctx) => { ashlar(110 + k, { courseH: 0.42, cutW: 0.7 })(f, ctx); lancetC(f, ctx.s, ctx.t + h / 2, false, 0.5); },
      side: plain(115 + k, { tone: 0.5, rough: 0.0025, cracks: 1.5, wear: 0, moss: 0.7, mossOpen: 0.3 }), id: 'fb' + k, tag: 'float', dens: 0.75, sideDens: 0.4 });
  };
  RB.ang.forEach((deg, k) => {
    const th = deg * DEG, y = B.moon.y + RB.dy[k];
    const m = rotY(th).multiply(at(0, y, RB.R + 0.15 * sin(k * 1.9))).multiply(rotX(-0.16 + 0.06 * cos(k * 1.3))).multiply(rotZ(0.16 * sin(k * 2.7 + 1)));
    mB.push(m); anchorsB.push(v3(m, -0.45, -1.2, 0), v3(m, 0.5, -1.1, 0));
  });
  L.push(...copies(frag(0), mB.filter((_, k) => k % 2 === 0)));
  L.push(...copies(frag(1), mB.filter((_, k) => k % 2 === 1)));
  const mD = [];
  for (let k = 0; k < 9; k++) {
    const th = (k * 40 + 20 + 9 * sin(k * 3.1)) * DEG, r = 4.0 + 0.3 * sin(k * 2.2), y = 15.4 + ((k * 0.618) % 1) * 7.2;
    if (abs(((th / DEG + 540) % 360) - 180 - 25) < 14) continue;
    mD.push(rotY(th).multiply(at(0, y, r)).multiply(rotX(0.5 * sin(k * 1.7))).multiply(rotY(0.8 * k)).multiply(rotZ(0.4 * cos(k * 2.3))));
  }
  L.push(...copies(box({ w: 0.72, d: 0.5, y0: -0.28, y1: 0.28, front: (f, ctx) => { FX.stone(f, ctx, { seed: 120, tone: 0.62, var: 0.6, pits: 30, margin: 0.02, cracks: 0.9, wear: 1.6, moss: 0.5 }); moonDisc(f, ctx.s - 0.36, ctx.t - 0.28, 0.1, 0.5, true, 0.9); },
    side: plain(121, { tone: 0.55, cracks: 0.8, wear: 1.6 }), top: plain(122, { tone: 0.6, moss: 1, mossOpen: 0.5, wear: 1.6 }), under: plain(123, { tone: 0.45, cracks: 1.2, rough: 0.002 }), id: 'rd', tag: 'float', dens: 0.8 }), mD));
  const C = B.cap;
  const keel = (f, ctx) => { rock(130)(f, ctx); const r = hypot(ctx.p[0], ctx.p[2]); f.tone += 0.12; FX.inlay(f, abs(ctx.p[1] - (C.y0 - 0.25)), 0.012, 0.9 * sst(1.4, 1.7, r)); };
  L.push(...lathe({ profile: [[0.06, C.keel], [0.42, C.keel + 0.35], [0.95, C.keel + 0.75], [1.45, C.keel + 1.1], [1.82, C.y0 - 0.22], [C.R, C.y0]], seg: 5, nu: 6, field: keel, id: 'keel', tag: 'cap', dens: 0.5, pal: 2, edges: { t0: 'edge', t1: 'inner' } }));
  const cW = 2 * hs(C.R, 10);
  L.push(...nBlock({ n: 10, R: C.R, y0: C.y0, y1: C.y1, top: false, id: 'cd', tag: 'cap', dens: 0.8,
    side: (f, ctx) => { ashlar(132, { courseH: 0.42 })(f, ctx); const x = ctx.s - cW / 2, t = ctx.t; moonDisc(f, x, t - 0.45, 0.17, 0.5 + 0.5 * cos(ctx.p[0] * 3 + ctx.p[2]), ctx.p[0] > 0, 1.0); } }));
  L.push(...nBlock({ n: 10, R: C.eR, y0: C.y1, y1: C.eY, topTo: 2.2, underTo: C.R, id: 'ce', tag: 'cap', dens: 0.8, topDens: 0.4,
    side: all(plain(134, { tone: 0.62, margin: 0.012, moss: 0.5 }), runeBand(0.05, 0.1, 134, 0.08)), top: plain(135, { tone: 0.55, moss: 1, mossOpen: 0.4 }), under: plain(136, { tone: 0.4 }) }));
  L.push(...lathe({ profile: [[2.2, C.eY], [1.55, C.eY + 0.62], [0.9, C.eY + 1.18], [0.42, C.eY + 1.55], [0.12, C.tip]], seg: 10, nu: 4, field: slate(140), id: 'roof', tag: 'cap', dens: 0.8, pal: 1, edges: { t0: 'inner', t1: 'edge' } }));
  L.push(...lathe({ profile: [[0.16, C.tip - 0.1], [0.2, C.tip + 0.02], [0.11, C.tip + 0.1], [0.09, C.tip + 0.18], [0.15, C.tip + 0.24], [0.07, C.tip + 0.3]], seg: 8, nu: 4, field: (f, ctx) => { plain(141, { tone: 0.6 })(f, ctx); f.metal = max(f.metal, 0.9); f.glow = max(f.glow, 0.3); }, id: 'fin', tag: 'cap', dens: 1.0 }));
  const Cr = B.crown, yI = (Cr.R ** 2 - Cr.r ** 2 + Cr.c ** 2) / (2 * Cr.c), xI = sqrt(Cr.R ** 2 - yI ** 2), thO = atan2(yI, xI), thI = atan2(yI - Cr.c, xI), pts = [];
  for (let i = 0; i <= 28; i++) { const a = PI - thO + i / 28 * (PI + 2 * thO); pts.push([Cr.R * cos(a), Cr.R * sin(a)]); }
  for (let i = 1; i < 20; i++) { const a = thI - i / 20 * (PI + 2 * thI); pts.push([Cr.r * cos(a), Cr.c + Cr.r * sin(a)]); }
  const crownF = (f, ctx) => {
    FX.stone(f, ctx, { seed: 150, tone: 0.62, var: 0.4, pits: 16, margin: 0.015, cracks: 0.2, wear: 0.6, moss: 0.1 });
    const x = ctx.s, y = ctx.t, ro = hypot(x, y) - Cr.R, ri = hypot(x, y - Cr.c) - Cr.r, inside = max(ro, -ri);
    f.metal = max(f.metal, 0.85 * sst(-0.02, -0.04, inside)); f.glow = max(f.glow, 0.35 * sst(-0.02, -0.04, inside));
    FX.engrave(f, abs(inside + 0.03), 0.008, 0.002, 0.8);
    const a = atan2(y, x), j = round((a + PI / 2) / 0.32), cx = cos(-PI / 2 + j * 0.32) * (Cr.R - 0.095), cy = sin(-PI / 2 + j * 0.32) * (Cr.R - 0.095);
    if (hypot(x - cx, y - cy) < 0.06) { const ph = 0.5 + 0.5 * cos(j * 0.8); const lit = moonLit(x - cx, y - cy, 0.045, ph, j > 0); FX.carve(f, hypot(x - cx, y - cy) - 0.045, 0.003, 0.6, 0); if (lit < 0) { f.glow = max(f.glow, 1.0); f.metal = 1; } }
  };
  L.push(...slab({ outline: pts, z0: -Cr.th / 2, z1: Cr.th / 2, front: crownF, side: (f, ctx) => { plain(151, { tone: 0.6 })(f, ctx); f.metal = max(f.metal, 0.7); f.glow = max(f.glow, 0.2); }, smooth: true, place: at(0, Cr.y, 0), id: 'crown', tag: 'cap', dens: 1.2, sideDens: 0.6 }));

  META_.anchorsA = anchorsA; META_.anchorsB = anchorsB; META_.anchorsC = anchorsC;
  META_.blocksB = mB.map(m => v3(m, 0, 0, 0)); META_.matB = mB.map(m => m.elements.map(v => +v.toFixed(5)));
  return L;
}

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 1.9, HI_STEP = 0.016;
const META_ = {};
const side = k => k * 36 * DEG;
export const META = Object.assign(META_, {
  water: B.water, kerbRi: B.kerb.Ri, kerbRo: B.kerb.Ro, kerbY: B.kerb.y, isleR0: B.isle.R0, isleRt: B.isle.Rt, isleY: YI,
  FL, STH, RISE, NT, DEL, AI, AO, SR0, SR1, S0, ADV, HA, HB, DECK, JD,
  plinth: B.plinth, door: { ...DOOR, A0: AO[0], y: FL[0] }, bdoor: { ...BDOOR, A0: AO[1], y: FL[1] }, balcony: { A: AO[1], d: 1.25, w: 2.4, y: FL[1] },
  win: WIN, ocu: OCU, fire: FIRE, hearth: { th: 6 * 36 * DEG, front: AI - 0.55, y: FL[0], mantel: FL[0] + 1.45 + 0.24 },
  moon: B.moon, ringA: B.ringA, ringC: B.ringC, cap: B.cap, crown: B.crown,
  // windows: [angle (rad), outer apothem, inner apothem, floor y, kind]
  windows: [
    ...[7, 8, 9].map(k => [side(k), AO[0], AI, FL[0], 'win']),
    ...[1, 3, 4, 9].map(k => [side(k), AO[1], AI, FL[1], 'win']),
    ...[9, 0, 1].map(k => [side(k), AO[2], AI, FL[2], 'ocu']),
    ...[3, 4, 6, 7, 8].map(k => [side(k), AO[2], AI, FL[2], 'win']),
  ],
  butt: [54, -54, 126, -126].map(d => [d * DEG, 2.95 + 0.3, 12.9]), height: 26.9,
});
