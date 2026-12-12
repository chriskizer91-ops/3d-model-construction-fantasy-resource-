// Stone shapes for the ten epic altars' bakes (node only), built on the Eleven Altars bake (../../altars2/bake).
// Each maker returns charts (flat polygons or curved strips, each with its own carving field) for a list; the bake
// turns them into the very detailed model, the light game model and the baked planes.
// Conventions: y is up, the altar's front faces +z. A regular n-sided shape has a flat side facing +z, so its
// corners sit at angles (180 / n + k * 360 / n) degrees from +z toward +x. R is the corner radius.
// Every field gets ctx.s, ctx.t (metres on the chart), ctx.p (the point on the chart's first copy), ctx.ed (distances
// to its edges). Use FX.* (stonefx) inside fields: stone, engrave, inlay, carve, relief, frieze, runes, joint.
import * as THREE from 'three';
import { poly, grid, rotY, at, DEG, IDENT } from '../../altars2/bake/charts.js';
import * as FX from '../../altars2/bake/stonefx.js';
export { poly, grid, rotY, at, DEG, IDENT, FX, THREE };
const { abs, min, max, hypot, cos, sin, acos, atan2, PI, floor, sqrt } = Math;

export const ap = (R, n) => R * cos(PI / n);   // apothem: centre to the middle of a side
export const hs = (R, n) => R * sin(PI / n);   // half a side
export const mirX = new THREE.Matrix4().makeScale(-1, 1, 1);
export const mirZ = new THREE.Matrix4().makeScale(1, 1, -1);
export const sc = (x, y = x, z = x) => new THREE.Matrix4().makeScale(x, y, z);
export const rotX = a => new THREE.Matrix4().makeRotationX(a);
export const rotZ = a => new THREE.Matrix4().makeRotationZ(a);
// place: where a whole shape goes (a Matrix4), applied in front of each of its own copies
const put = (place, list) => list.map(m => (place ? place.clone().multiply(m) : m));
const around = (n, off = 0) => Array.from({ length: n }, (_, k) => rotY(off + k * 2 * PI / n));

// ------------------------------------------------------------------ ready-made fields
// plain dressed stone. o: stonefx options plus { course: joint every this many metres up the face, cuts: vertical
// joints every this many metres along it }
export function plain(seed, o = {}) {
  return (f, ctx) => {
    FX.stone(f, ctx, { seed, tone: 0.45, var: 0.7, grain: 0.45, rough: 0.0006, pits: 40, margin: 0.026, cracks: 0.7, wear: 1.0, moss: 0.7, ...o });
    if (o.course) { const j = abs(ctx.t - Math.round(ctx.t / o.course) * o.course); if (ctx.t > 0.02) FX.joint(f, j, 0.004, 0.55, ctx.p); }
    if (o.cuts) { const off = (floor(ctx.t / (o.course || 99)) % 2) * o.cuts * 0.5, j = abs(ctx.s + off - Math.round((ctx.s + off) / o.cuts) * o.cuts); FX.joint(f, j, 0.004, 0.5, ctx.p); }
  };
}
// a field made of several: each fn(f, ctx) runs in turn
export const all = (...fns) => (f, ctx) => { for (const fn of fns) if (fn) fn(f, ctx); };
// the ten-pointed star in gold, with the engraved line inside it, centred at (cs, ct) on the chart. R outer, r inner.
export function goldStar(cs, ct, R, r = R * 0.6, o = {}) {
  return (f, ctx) => {
    const sd = FX.starD(ctx.s - cs, ctx.t - ct, R, r, o.n || 10, o.rot ?? 0);
    FX.inlay(f, abs(sd), o.w ?? max(0.012, R * 0.035), o.glow ?? 1);
    FX.engrave(f, abs(sd + (o.inset ?? R * 0.07)), 0.005, 0.0012, 0.6);
    if (o.ring) { const d = hypot(ctx.s - cs, ctx.t - ct); FX.engrave(f, abs(d - R * 1.12), 0.006, 0.0014, 0.8); FX.inlay(f, abs(d - R * 1.22), o.w ?? 0.012, 0.7); }
  };
}
// a frieze of moon phases along a band from t0 to t0 + H (s runs along it)
export const moonBand = (t0, H, seed = 1, step) => (f, ctx) => { if (ctx.t > t0 - 0.004 && ctx.t < t0 + H + 0.004) FX.frieze(f, ctx.s, ctx.t - t0, H, seed, step || H * 1.4); };
export const runeBand = (t0, h, seed = 1, pitch) => (f, ctx) => FX.runes(f, ctx.s, ctx.t, t0, h, seed, pitch || h * 0.65);
// gold line across the face at t
export const goldLine = (t, w = 0.014, glow = 0.7) => (f, ctx) => FX.inlay(f, abs(ctx.t - t), w, glow);
export const cutLine = (t, w = 0.006, depth = 0.0014, glow = 0) => (f, ctx) => FX.engrave(f, abs(ctx.t - t), w, depth, glow);
// earth and moss creeping up from the ground (y metres in the model)
export const grounded = (y0 = 0, hgt = 0.14, seed = 1) => (f, ctx) => { const g = FX.sst(hgt, -0.04, ctx.p[1] - y0); if (g <= 0) return; f.moss = max(f.moss, g * FX.sst(-0.3, 0.3, FX.fbm(ctx.s * 4, ctx.t * 4, seed, 3))); f.tone -= 0.12 * g; f.ink *= 1 - 0.3 * g; };

// ------------------------------------------------------------------ prisms and blocks
// The sides of a regular n-sided prism, tapering from R0 at y0 to R1 at y1. One chart (or `variants` alternating
// charts) turned round n times. field(v) -> the field for variant v. s runs 0..side length along the bottom,
// t 0..slant height. o: { n, R0, R1, y0, y1, field, variants, off (turn in radians), dens, tag, pal, place, id, edges, sub, rough, only: [side indices] }
export function prismSides(o) {
  const { n, y0, y1 } = o, R0 = o.R0 ?? o.R, R1 = o.R1 ?? o.R, a0 = ap(R0, n), a1 = ap(R1, n), h0 = hs(R0, n), h1 = hs(R1, n), H = y1 - y0, L = hypot(H, a1 - a0);
  const V = [0, H / L, (a1 - a0) / L], frame = { o: [-h0, y0, a0], U: [1, 0, 0], V };
  const outer = [[0, 0], [2 * h0, 0], [h0 + h1, L], [h0 - h1, L]], vars = o.variants || 1, out = [];
  const rots = around(n, o.off || 0).map((m, k) => ({ m, k })).filter(({ k }) => !o.only || o.only.includes(k));
  for (let v = 0; v < vars; v++) {
    const inst = put(o.place, rots.filter(({ k }) => k % vars === v).map(({ m }) => m));
    if (!inst.length) continue;
    out.push(poly({ id: (o.id || 'side') + v, tag: o.tag || 'stone', outer, edges: o.edges || ['inner', 'edge', 'edge', 'edge'], frame, field: typeof o.field === 'function' && o.field.length <= 1 ? o.field(v) : o.field, sub: o.sub ?? 1, dens: o.dens ?? 0.9, rough: o.rough, pal: o.pal || 0, inst }));
  }
  return out;
}
// The flat ring on top of (up) or under (down) a step from an n-gon of R to an n-gon of Ri, at height y.
// s runs along the outer side, t inward from it (up) or outward to it (down).
export function ringFace(o) {
  const { n, R, Ri, y } = o, a = ap(R, n), h = hs(R, n), ai = ap(Ri, n), hi = hs(Ri, n), dep = a - ai, L = 2 * h, dx = h - hi, down = !!o.down;
  const outer = down ? [[dx, 0], [L - dx, 0], [L, dep], [0, dep]] : [[0, 0], [L, 0], [L - dx, dep], [dx, dep]];
  const frame = down ? { o: [-h, y, ai], U: [1, 0, 0], V: [0, 0, 1] } : { o: [-h, y, a], U: [1, 0, 0], V: [0, 0, -1] };
  return [poly({ id: o.id || 'ring', tag: o.tag || 'stone', outer, edges: down ? ['inner', 'seam', 'edge', 'seam'] : ['edge', 'seam', 'inner', 'seam'], frame, field: o.field, sub: o.sub ?? 1, dens: o.dens ?? 0.8, rough: o.rough, pal: o.pal || 0, inst: put(o.place, around(n, o.off || 0)) })];
}
// A whole n-gon face at height y, one chart (so a star or a picture can run across it). (s, t) = (x, -z) facing up,
// (x, z) facing down; the middle is (0, 0).
export function ngonFace(o) {
  const { n, R, y } = o, off = o.off || 0, down = !!o.down;
  let outer = Array.from({ length: n }, (_, k) => { const an = off + PI / n + k * 2 * PI / n; return [sin(an) * R, (down ? 1 : -1) * cos(an) * R]; });
  let area = 0; for (let i = 0; i < n; i++) { const [x0, y0] = outer[i], [x1, y1] = outer[(i + 1) % n]; area += x0 * y1 - x1 * y0; } if (area < 0) outer = outer.reverse();
  const frame = down ? { o: [0, y, 0], U: [1, 0, 0], V: [0, 0, 1] } : { o: [0, y, 0], U: [1, 0, 0], V: [0, 0, -1] };
  return [poly({ id: o.id || 'top', tag: o.tag || 'stone', outer, holes: o.holes || [], holeEdges: 'inner', edges: outer.map(() => o.edge || 'edge'), frame, field: o.field, sub: o.sub ?? 3, dens: o.dens ?? 1.1, rough: o.rough ?? 0.6, pal: o.pal || 0, inst: put(o.place, [IDENT]) })];
}
// An n-sided block: its sides, and its top (a whole face, or a ring down to `topTo` when something stands on it),
// and its underside ring when `underTo` is given (an overhang). fields: { side, top, under } (side may be (v) => field).
export function nBlock(o) {
  const n = o.n, list = [];
  list.push(...prismSides({ ...o, id: (o.id || 'blk') + 'S', field: o.side }));
  const Rt = o.R1 ?? o.R;
  if (o.top !== false) {
    if (o.topTo) list.push(...ringFace({ n, R: Rt, Ri: o.topTo, y: o.y1, field: o.top, place: o.place, off: o.off, tag: o.tag, pal: o.pal, id: (o.id || 'blk') + 'T', dens: o.topDens }));
    else list.push(...ngonFace({ n, R: Rt, y: o.y1, field: o.top, place: o.place, off: o.off, tag: o.tag, pal: o.pal, id: (o.id || 'blk') + 'T', dens: o.topDens, sub: o.topSub }));
  }
  if (o.underTo) list.push(...ringFace({ n, R: o.R0 ?? o.R, Ri: o.underTo, y: o.y0, down: true, field: o.under || o.top, place: o.place, off: o.off, tag: o.tag, pal: o.pal, id: (o.id || 'blk') + 'U', dens: 0.3 }));
  return list;
}
// A stack of n-sided steps: [{ R, y0, y1, field?, top? }, ...] bottom first; each top is a ring to the next step
// (the last a whole face, unless lastTop === false).
export function steps(o) {
  const list = [], T = o.tiers;
  T.forEach((s, i) => {
    const nxt = T[i + 1];
    list.push(...nBlock({ n: o.n, R: s.R, R1: s.R1, y0: s.y0, y1: s.y1, side: s.side || o.side, top: s.top || o.top, topTo: nxt ? nxt.R : (o.lastTo || 0), off: o.off, place: o.place, tag: o.tag, pal: o.pal, id: (o.id || 'step') + i, dens: s.dens ?? o.dens, topDens: s.topDens ?? o.topDens, variants: s.variants ?? o.variants, top_: 0, ...(i === T.length - 1 && o.lastTop === false ? { top: false } : {}) }));
  });
  return list;
}
// A box w (x) by d (z) from y0 to y1, centred at the origin (then place). fields: { front, side, back, top, under }.
// Front and back share a chart unless `back` is given; left and right share one. s runs along the face, t up.
export function box(o) {
  const { w, d, y0, y1 } = o, H = y1 - y0, list = [], id = o.id || 'box', tag = o.tag || 'stone', P = o.place, pal = o.pal || 0, dens = o.dens ?? 0.9;
  const face = (nm, W, fr, inst, field, edges) => list.push(poly({ id: id + nm, tag, outer: [[0, 0], [W, 0], [W, H], [0, H]], edges: edges || ['inner', 'edge', 'edge', 'edge'], frame: fr, field, sub: o.sub ?? 1, dens, rough: o.rough, pal, inst: put(P, inst) }));
  const fz = { o: [-w / 2, y0, d / 2], U: [1, 0, 0], V: [0, 1, 0] }, fx = { o: [w / 2, y0, d / 2], U: [0, 0, -1], V: [0, 1, 0] };
  const turn = rotY(PI);
  if (o.back) { face('F', w, fz, [IDENT], o.front); face('B', w, fz, [turn], o.back); } else face('F', w, fz, [IDENT, turn], o.front);
  face('X', d, fx, [IDENT, turn], o.side || o.front);
  if (o.top !== false) list.push(poly({ id: id + 'T', tag, outer: [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], edges: ['edge', 'edge', 'edge', 'edge'], frame: { o: [0, y1, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: o.top || o.front, sub: o.topSub ?? 2, dens: o.topDens ?? dens, rough: o.rough, pal, inst: put(P, [IDENT]) }));
  if (o.under) list.push(poly({ id: id + 'U', tag, outer: [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], edges: ['edge', 'edge', 'edge', 'edge'], frame: { o: [0, y0, 0], U: [1, 0, 0], V: [0, 0, 1] }, field: o.under, sub: 1, dens: 0.3, rough: o.rough, pal, inst: put(P, [IDENT]) }));
  return list;
}

// ------------------------------------------------------------------ turned shapes (lathe): columns, bowls, basins, urns
// profile: [[r, y], ...] from the bottom up, outside first; it may go over a rim and down the inside of a bowl.
// The strip wraps round `seg` times (one chart copied), each copy covering 360 / seg degrees. s runs round (in metres
// at the widest radius), t along the profile. o: { profile, seg, nu, field, place, id, tag, dens, pal, edges }
export function lathe(o) {
  const pr = o.profile, seg = o.seg || 8, Rref = max(...pr.map(p => p[0])), span = 2 * PI / seg, S = span * Rref;
  const cum = [0]; for (let i = 1; i < pr.length; i++) cum.push(cum[i - 1] + hypot(pr[i][0] - pr[i - 1][0], pr[i][1] - pr[i - 1][1]));
  const T = cum[cum.length - 1];
  const at_ = t => { let i = 1; while (i < cum.length - 1 && cum[i] < t) i++; const u = (t - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [pr[i - 1][0] + (pr[i][0] - pr[i - 1][0]) * u, pr[i - 1][1] + (pr[i][1] - pr[i - 1][1]) * u]; };
  const P = (s, t) => { const th = -span / 2 + s / Rref, [r, y] = at_(min(T, max(0, t))); return [r * sin(th), y, r * cos(th)]; };
  return [grid({ id: o.id || 'lathe', tag: o.tag || 'stone', S, T, nu: o.nu || 6, nv: o.nv || max(2, (pr.length - 1) * 2), P, field: o.field, edges: { s0: 'seam', s1: 'seam', t0: o.edges?.t0 || 'inner', t1: o.edges?.t1 || 'edge' }, dens: o.dens ?? 0.8, rough: o.rough, pal: o.pal || 0, inst: put(o.place, around(seg, o.off || 0)) })];
}
// a round column (with a slight swell) from y0 to y1, radius r, as a lathe; base and capital are separate shapes
export function column(o) {
  const { r, y0, y1 } = o, H = y1 - y0, swell = o.swell ?? 0.04, N = 8, prof = [];
  for (let i = 0; i <= N; i++) { const u = i / N; prof.push([r * (1 + swell * sin(u * PI)) * (1 - (o.taper ?? 0.08) * u), y0 + H * u]); }
  return lathe({ ...o, profile: prof, nv: N * 2, edges: { t0: 'inner', t1: 'inner' } });
}

// ------------------------------------------------------------------ arches
// A stone arch band in the x-y plane, built from its left half and mirrored: the clear opening is 2 * span wide,
// springs at y = spring, the band is w wide (radially) and d deep (z), its middle at z = z. pointed: c (0 = round,
// bigger = sharper; the two arcs' centres sit c off the middle). Fields: front (s along the band in metres, t across
// it from the inside edge), under (s along, t through the depth), over. Returns { charts, top (apex y), pt(u, t) }.
export function arch(o) {
  const A = { span: o.span, c: o.c ?? 0, spring: o.spring, w: o.w, d: o.d, z: o.z ?? 0 }, rho = A.span + A.c;
  const thEnd = t => acos(min(1, -A.c / (rho + t)));
  const pt = (u, t) => { const th = PI - u * (PI - thEnd(t)); return [A.c + (rho + t) * cos(th), A.spring + (rho + t) * sin(th)]; };
  const S_mid = (rho + A.w / 2) * (PI - thEnd(A.w / 2)), S_in = rho * (PI - thEnd(0)), S_out = (rho + A.w) * (PI - thEnd(A.w));
  const z0 = A.z + A.d / 2, tag = o.tag || 'arch', P = o.place;
  const fP = (s, t) => { const [x, y] = pt(s / S_mid, t); return [x, y, z0]; };
  const iP = (s, t) => { const [x, y] = pt(s / S_in, 0); return [x, y, z0 - t]; };
  const oP = (s, t) => { const [x, y] = pt(s / S_out, A.w); return [x, y, z0 - t]; };
  const mirZa = at(0, 0, A.z).multiply(mirZ).multiply(at(0, 0, -A.z));
  const half = o.half ? [IDENT] : [IDENT, mirX];
  const front = put(P, o.half ? [IDENT, mirZa] : [IDENT, mirX, mirZa, mirZa.clone().multiply(mirX)]);
  const charts = [
    grid({ id: (o.id || 'arch') + 'F', tag, S: S_mid, T: A.w, nu: o.nu || 24, nv: 2, P: fP, field: o.front, edges: { s0: 'inner', s1: 'seam', t0: 'edge', t1: 'edge' }, dens: o.dens ?? 0.8, pal: o.pal || 0, inst: front }),
    grid({ id: (o.id || 'arch') + 'I', tag, S: S_in, T: A.d, nu: o.nu || 24, nv: 2, P: iP, flip: true, field: o.under || o.front, edges: { s0: 'inner', s1: 'seam', t0: 'edge', t1: 'edge' }, dens: (o.dens ?? 0.8) * 0.7, pal: o.pal || 0, inst: put(P, half) }),
    grid({ id: (o.id || 'arch') + 'O', tag, S: S_out, T: A.d, nu: o.nu || 24, nv: 2, P: oP, field: o.over || o.front, edges: { s0: 'inner', s1: 'seam', t0: 'edge', t1: 'edge' }, dens: (o.dens ?? 0.8) * 0.6, pal: o.pal || 0, inst: put(P, half) }),
  ];
  return { charts, top: pt(1, A.w)[1], inTop: pt(1, 0)[1], pt, S_mid, S_in, S_out };
}
// voussoir joints and a carved star in each stone of an arch band's front (u = s / S_mid)
export function archFront(seed, S_mid, w, vous = 7, o = {}) {
  return (f, ctx) => {
    FX.stone(f, ctx, { seed, tone: 0.52, var: 0.8, grain: 0.5, rough: 0.0006, pits: 40, margin: 0.03, cracks: 0.8, wear: 1.1, moss: 0.6, ...(o.stone || {}) });
    const u = ctx.s / S_mid, q = u * vous, j = abs(q - Math.round(q)) * S_mid / vous; FX.joint(f, j, 0.0045, 0.5, ctx.p);
    const cu = (floor(q) + 0.5) / vous, du = (u - cu) * S_mid, dv = ctx.t - w / 2;
    if (o.star !== false && floor(q) < vous) FX.carve(f, FX.starD(du, dv, w * 0.23, w * 0.1, o.points || 10, 0), 0.004, 0.5, 0.75);
    FX.engrave(f, abs(ctx.t - 0.05), 0.006, 0.0014, 0.4); FX.engrave(f, abs(ctx.t - (w - 0.05)), 0.006, 0.0014, 0.4);
  };
}
// a square pillar under an arch: base block, shaft, capital (each a box), centred at the origin then placed
export function pillar(o) {
  const { bw, pw, cw, y0, yb, yc, y1 } = o, list = [], P = o.place, id = o.id || 'pil';
  list.push(...box({ w: bw, d: bw, y0, y1: yb, front: o.base, top: o.ledge, place: P, id: id + 'b', tag: o.tag, pal: o.pal, dens: 0.7 }));
  list.push(...box({ w: pw, d: pw, y0: yb, y1: yc, front: o.shaft, top: false, place: P, id: id + 's', tag: o.tag, pal: o.pal, dens: 0.7 }));
  list.push(...box({ w: cw, d: cw, y0: yc, y1, front: o.cap, top: o.ledge, under: o.ledge, place: P, id: id + 'c', tag: o.tag, pal: o.pal, dens: 0.7 }));
  return list;
}

// ------------------------------------------------------------------ free faces
// any flat polygon: outer [[s, t]] counter-clockwise, frame { o, U, V }; looks along U x V
export function face(o) {
  return [poly({ id: o.id || 'face', tag: o.tag || 'stone', outer: o.outer, holes: o.holes || [], holeEdges: o.holeEdges || 'inner', edges: o.edges || o.outer.map(() => 'edge'), frame: o.frame, field: o.field, sub: o.sub ?? 2, dens: o.dens ?? 0.9, rough: o.rough, pal: o.pal || 0, inst: put(o.place, o.inst || [IDENT]) })];
}
// any curved strip: P(s, t) -> [x, y, z]
export function strip(o) {
  return [grid({ id: o.id || 'strip', tag: o.tag || 'stone', S: o.S, T: o.T, nu: o.nu || 12, nv: o.nv || 4, P: o.P, flip: !!o.flip, field: o.field, edges: o.edges, dens: o.dens ?? 0.8, rough: o.rough, pal: o.pal || 0, inst: put(o.place, o.inst || [IDENT]) })];
}
// a regular polygon's corner points (for holes, etc.) in a face's (s, t)
export const ngonPts = (n, R, cs = 0, ct = 0, off = 0) => Array.from({ length: n }, (_, k) => { const a = off + PI / n + k * 2 * PI / n; return [cs + sin(a) * R, ct - cos(a) * R]; });
export const circlePts = (r, cs = 0, ct = 0, n = 32) => Array.from({ length: n }, (_, k) => { const a = k / n * 2 * PI; return [cs + cos(a) * r, ct + sin(a) * r]; });
// distance to the nearest side of a regular n-gon (positive inside), in a face's (s, t) with the shape centred at 0
export const ngonInside = (n, R, s, t, off = 0) => { const a = ap(R, n); let d = 9; for (let k = 0; k < n; k++) { const an = off + k * 2 * PI / n; d = min(d, a - (s * sin(an) + (-t) * cos(an))); } return d; };

// ------------------------------------------------------------------ slabs cut to any outline
// A slab whose face is any outline (counter-clockwise [[x, y], ...] in the x-y plane), from z0 to z1. The front
// looks +z (and the back -z, a mirror of the front unless back === false or a back field is given), the edges run
// round it: as one smooth strip (smooth: true, for curves) or a face per side (for straight-sided outlines).
// holes: outlines cut right through (their walls look into the hole). Fields: front, back, side (s along the edge,
// t through the slab from z0). o: { outline, holes, z0, z1, front, back, side, place, smooth, id, tag, pal, dens }
export function slab(o) {
  const { outline, z0, z1 } = o, holes = o.holes || [], id = o.id || 'slab', tag = o.tag || 'stone', P = o.place, pal = o.pal || 0, D = z1 - z0, list = [];
  list.push(poly({ id: id + 'F', tag, outer: outline, holes, holeEdges: 'edge', edges: outline.map(() => 'edge'), frame: { o: [0, 0, z1], U: [1, 0, 0], V: [0, 1, 0] }, field: o.front, sub: o.sub ?? 2, dens: o.dens ?? 0.9, rough: o.rough, pal, inst: put(P, [IDENT]) }));
  if (o.back !== false) {
    const zc = (z0 + z1) / 2, mz = at(0, 0, zc).multiply(mirZ).multiply(at(0, 0, -zc));
    if (typeof o.back === 'function') list.push(poly({ id: id + 'B', tag, outer: outline, holes, holeEdges: 'edge', edges: outline.map(() => 'edge'), frame: { o: [0, 0, z1], U: [1, 0, 0], V: [0, 1, 0] }, field: o.back, sub: o.sub ?? 2, dens: (o.dens ?? 0.9) * 0.6, rough: o.rough, pal, inst: put(P, [mz]) }));
    else list[0].inst.push(...put(P, [mz]));
  }
  const rim = (pts, hole, k) => {
    const n = pts.length, seg = []; let S = 0;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], L = hypot(b[0] - a[0], b[1] - a[1]); seg.push([a, b, S, L]); S += L; }
    if (o.smooth) {
      const Pf = (s, t) => { s = ((s % S) + S) % S; let q = seg.find(g => s <= g[2] + g[3]) || seg[n - 1]; const u = (s - q[2]) / (q[3] || 1); return [q[0][0] + (q[1][0] - q[0][0]) * u, q[0][1] + (q[1][1] - q[0][1]) * u, z0 + t]; };
      list.push(grid({ id: id + 'R' + k, tag, S, T: D, nu: max(8, n), nv: 1, P: Pf, flip: hole, field: o.side || o.front, edges: { s0: 'seam', s1: 'seam', t0: 'edge', t1: 'edge' }, dens: o.sideDens ?? 0.7, rough: o.rough, pal, inst: put(P, [IDENT]) }));
    } else {
      seg.forEach(([a, b, , L], i) => {
        const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
        // the face's U runs along the edge, V is +z; U x V points out of the outline (into the hole for a hole)
        const fr = hole ? { o: [b[0], b[1], z0], U: [-dx, -dy, 0], V: [0, 0, 1] } : { o: [a[0], a[1], z0], U: [dx, dy, 0], V: [0, 0, 1] };
        list.push(poly({ id: id + 'E' + k + '_' + i, tag, outer: [[0, 0], [L, 0], [L, D], [0, D]], edges: ['edge', 'edge', 'edge', 'edge'], frame: fr, field: o.side || o.front, sub: 1, dens: o.sideDens ?? 0.7, rough: o.rough, pal, inst: put(P, [IDENT]) }));
      });
    }
  };
  rim(outline, false, 0); holes.forEach((h, i) => rim(h, true, i + 1));
  return list;
}
// a heart outline (counter-clockwise), point down, about `size` across, centred on (cx, cy)
export function heartPts(size, cx = 0, cy = 0, n = 48) {
  const pts = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; const x = 16 * sin(a) ** 3, y = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a); pts.push([cx + x / 34 * size, cy + (y + 2) / 34 * size]); }
  let A = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; } return A < 0 ? pts.reverse() : pts;
}
// signed distance to a heart (negative inside), the same outline as heartPts(size) centred on (0, 0)
const HEART1 = heartPts(1, 0, 0, 64);
export function heartD(x, y, size) { if (abs(x) > size || abs(y) > size) return hypot(x, y) - size * 0.3; return FX.polyD(x / size, y / size, HEART1) * size; }
