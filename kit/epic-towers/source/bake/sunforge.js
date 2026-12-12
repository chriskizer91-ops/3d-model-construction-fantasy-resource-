// T04 · The Sunforge Spire (Red Mesas, fierce and grand), pass 2: a real building you can walk into. A wizard's tower
// hewn from a red sandstone butte: four square battered tiers, each narrower than the one below, the lowest still the
// raw butte, the stone more finely dressed as it climbs; a turquoise mosaic sun-sigil on the faces, mosaic bands under
// every terrace, an overhanging crown with a parapet round the roof where the great fire burns.
// Inside (all stone charts, so the walker collides with them): hollow walls 0.4-0.8 m thick with real window and door
// holes (stone reveals, sills, round heads), a floor per storey (flagstones or oak planks) with a timber ceiling under
// it, and the Sun Stair: one stone spiral round a central newel from the forge hall to the roof (rise 0.215 m, 16 steps
// a turn, 0.91 m clear, a stone balustrade on its outer edge), with a landing at every floor, the floors holed over it
// and a balustrade round each hole. Outside, a stair with a parapet climbs the right face of the butte to the library's
// terrace door. Rooms: the Sunforge (forge hall), the library of sun-scrolls, the bedchamber, the star room, the roof.
import { FX, nBlock, prismSides, ringFace, face, slab, box, strip, lathe, plain, grounded, ngonInside, at, rotY, DEG, IDENT, THREE } from './shapes.js';
const { abs, hypot, max, min, sin, cos, atan2, round, floor, PI, SQRT2, sqrt } = Math;
const sst = FX.sst;

// ------------------------------------------------------------------ the building's numbers
const RISE = 0.215, DA = 22.5 * DEG, SLAB = 0.3;
export const FL = [0.4, 4.7, 9.0, 12.87, 18.46];          // ground floor, library, bedchamber, star room, roof
// tiers: outer half-width at the foot (hw0) and top (hw1), y range, inner half-width a (the room)
const tier = (hw0, hw1, y0, y1, a) => ({ hw0, hw1, R: hw0 * SQRT2, R1: hw1 * SQRT2, y0, y1, a });
const T = [tier(5.0, 4.75, 0, FL[1], 3.95), tier(4.0, 3.8, FL[1], FL[2], 3.2), tier(3.25, 3.1, FL[2], FL[3], 2.6), tier(2.6, 2.5, FL[3], FL[4] - 1.3, 2.1)];
const CR = { hw: 2.9, y0: T[3].y1, roof: FL[4], y1: FL[4] + 1.0, a: 2.6 };
const CEIL = [FL[1] - SLAB, FL[2] - SLAB, FL[3] - SLAB, FL[4] - SLAB];   // the ceiling of each room
// the Sun Stair: a spiral round a newel at (cx, cz). Angles from +z toward +x. One flight per storey, n risers each,
// starting at angle s; a landing of L degrees at the top of each flight (part of the floor).
const SP = { cx: -0.75, cz: -0.75, r0: 0.22, rr: 1.13, r1: 1.25, rh: 1.3, rg: 1.44, th: 0.28, rail: 0.95, n: [20, 20, 18, 26], s0: 80 * DEG, L: [90, 60, 60, 90].map(d => d * DEG) };
const spiral = (() => {
  const treads = [], land = []; let s = SP.s0;
  SP.n.forEach((n, k) => {
    for (let i = 1; i < n; i++) treads.push({ a: s + (i - 1) * DA, h: FL[k] + i * RISE, k });
    const tin = s + (n - 1) * DA; land.push({ tin, tout: tin + SP.L[k], y: FL[k + 1] }); s = tin + SP.L[k];
  });
  return { treads, land };
})();
const SPt = (a, r) => [SP.cx + r * sin(a), SP.cz + r * cos(a)];
// the window and door openings of each tier, face by face (k: 0 front +z, 1 right +x, 2 back, 3 left), in the front
// face's frame (x along it); yb sill (or threshold), yt the top of the round head, ww half-width
const W = (x, yb, yt, ww, door = false) => ({ x, yb, yt, ww, door });
const OPEN = [
  { 0: [W(0, FL[0], 3.95, 0.9, true)], 1: [], 2: [W(-2.2, 1.4, 3.6, 0.32), W(2.2, 1.4, 3.6, 0.32)], 3: [W(-2.2, 1.4, 3.6, 0.32), W(2.2, 1.4, 3.6, 0.32)] },
  { 0: [W(-2.1, 5.6, 7.75, 0.32), W(2.1, 5.6, 7.75, 0.32)], 1: [W(-2.1, 5.6, 7.75, 0.32), W(2.18, FL[1], FL[1] + 2.6, 0.55, true)], 2: [W(-2.1, 5.6, 7.75, 0.32), W(2.1, 5.6, 7.75, 0.32)], 3: [W(-2.1, 5.6, 7.75, 0.32), W(2.1, 5.6, 7.75, 0.32)] },
  { 0: [W(-1.45, 9.9, 11.8, 0.3), W(1.45, 9.9, 11.8, 0.3)], 1: [W(-1.45, 9.9, 11.8, 0.3), W(1.45, 9.9, 11.8, 0.3)], 2: [W(-1.45, 9.9, 11.8, 0.3), W(1.45, 9.9, 11.8, 0.3)], 3: [W(-1.45, 9.9, 11.8, 0.3), W(1.45, 9.9, 11.8, 0.3)] },
  { 0: [W(0, 13.8, 16.45, 0.34)], 1: [W(0, 13.8, 16.45, 0.34)], 2: [W(0, 13.8, 16.45, 0.34)], 3: [W(0, 13.8, 16.45, 0.34)] },
];
const PO = { hw: 2.0, z0: T[0].a, z1: 5.55, top: [5.3, 5.9, 6.4], door: { hw: 0.9, sill: FL[0], spring: 3.05 }, disc: { y: 4.85, R: 0.52, Rr: 0.88 } };
const DR = PO.door;
// the outside stair up the right face of the butte to the library's terrace door
const FA = { n: 22, rise: FL[1] / 22, run: 0.28, land: 1.2, u0: 4.3, inn: 0.45, out: 0.95, par: 0.25 };
FA.Lt = FA.land + (FA.n - 1) * FA.run; FA.Ht = FA.n * FA.rise; FA.z0 = T[0].hw0 - FA.inn; FA.z1 = T[0].hw0 + FA.out;
const faPlace = at(0, 0, FA.u0).multiply(rotY(PI / 2));    // local x (uphill) -> world -z, local z (out) -> world +x


// ------------------------------------------------------------------ carving helpers (from pass 1, after the Sun Shrine)
const hash = n => { const h = sin(n * 12.9898 + 4.1) * 43758.5453; return h - floor(h); };
// slant height of a tier's wall, and where a point (s, t) of the front face lands in the world
const slant = ti => hypot(ti.y1 - ti.y0, ti.hw0 - ti.hw1);
const facePt = (ti, s, t) => { const L = slant(ti); return [-ti.hw0 + s, ti.y0 + t * (ti.y1 - ti.y0) / L, ti.hw0 + t * (ti.hw1 - ti.hw0) / L]; };

// ------------------------------------------------------------------ carving helpers (after the Sun Shrine)
// a mosaic strip of small turquoise tiles along a distance field: sdist to its middle line, w its width, u along it
function mosaic(f, sdist, w, u, pitch = 0.04, glow = 0.55, rows = 2) {
  const dist = abs(sdist); if (dist > w / 2 + 0.004) return;
  FX.inlay(f, dist, w, glow);
  if (dist > w / 2) return;
  const row = rows === 2 ? (sdist > 0 ? 1 : 0) : 0, q = u / pitch + row * 0.5, k = floor(q), fr = q - k;
  const gs = min(fr, 1 - fr) * pitch, gt = rows === 2 ? abs(sdist) : 9, g = min(gs, gt);
  if (g < 0.003) { f.metal *= 0.18; f.d += 0.0012; f.ink *= 0.65; f.glow *= 0.25; }
  f.tone += 0.3 * (hash(k * 1.7 + row * 7.3) - 0.5);
  f.d -= 0.0004 * min(1, g / 0.008);
}
// the sun-sigil: a mosaic ring of radius RR and inside it the ten-pointed star outlined in mosaic, its heart dark red
function sigil(cs, ct, RR) {
  const wR = max(0.04, RR * 0.1), Rs = RR - wR - 0.05, rs = Rs * 0.52, wS = max(0.03, RR * 0.06);
  return (f, ctx) => {
    const x = ctx.s - cs, y = ctx.t - ct, rr = hypot(x, y); if (rr > RR + 0.3) return;
    const a = atan2(x, y), sd = FX.starD(x, y, Rs, rs, 10, 0);
    if (rr < RR - wR) { f.d += 0.003 * sst(RR - wR, RR - wR - 0.015, rr); f.tone += 0.04; }
    if (sd < 0) { const k = sst(0, -0.015, sd); f.tone -= 0.22 * k; f.d -= 0.0025 * k; }
    FX.engrave(f, abs(rr - RR - 0.008), 0.008, 0.002, 0, 0.6); FX.engrave(f, abs(rr - (RR - wR) + 0.008), 0.008, 0.002, 0, 0.6);
    mosaic(f, rr - (RR - wR / 2), wR, a * rr, 0.04, 0.6);
    mosaic(f, sd, wS, a * (Rs + rs) * 0.5, 0.032, 0.7, 1);
    FX.engrave(f, abs(sd - wS / 2 - 0.008), 0.007, 0.0016, 0, 0.5);
    // sun rays cut round the ring
    if (rr > RR + 0.03 && rr < RR + 0.26) { const k = round(a / (18 * DEG)), da = a - k * 18 * DEG, len = k % 2 ? 0.15 : 0.25; if (rr < RR + len) FX.engrave(f, abs(sin(da) * rr), 0.014 * (1 - (rr - RR) / (len + 0.05)), 0.0022, 0.25); }
  };
}
// signed distance to an arched window slot: half-width ww, from tb up to the crown tt (round head)
function winD(x, y, ww, tb, tt) { const yc = tt - ww; return y > yc ? hypot(x, y - yc) - ww : max(abs(x) - ww, tb - y); }
// a window: a deep dark slot (the lit pane is dressing), a chamfered reveal, a turquoise mosaic frame and a sill
function windowF(cs, tb, tt, ww) {
  return (f, ctx) => {
    const x = ctx.s - cs, y = ctx.t; if (abs(x) > ww + 0.3 || y < tb - 0.3 || y > tt + 0.3) return;
    const d = winD(x, y, ww, tb, tt);
    if (d < 0) { f.d += 0.014 * sst(0, -0.03, d); f.ink *= 1 - 0.85 * sst(0, -0.02, d); f.tone -= 0.3; f.moss = 0; }
    else if (d < 0.07) { f.d += 0.006 * (1 - d / 0.07); f.ink *= 1 - 0.3 * (1 - d / 0.07); }
    mosaic(f, d - 0.1, 0.05, atan2(x, y - (tt - ww)) * (ww + 0.1) + (y < tt - ww ? y * 3 : 0), 0.034, 0.6, 1);
    FX.engrave(f, abs(d - 0.135), 0.008, 0.0016, 0, 0.5);
    // the sill: a projecting ledge stone
    if (abs(x) < ww + 0.16 && y > tb - 0.16 && y < tb - 0.02) { f.d -= 0.004; f.tone += 0.05; }
  };
}
// dark desert varnish streaking down from ledges
const varnish = (seed, k = 1) => (f, ctx) => { const [x, y, z] = ctx.p, n = FX.fbm((x + z) * 2.6 + seed, y * 0.22, seed, 3); f.tone -= 0.14 * k * sst(0.05, 0.42, n); f.ink *= 1 - 0.08 * k * sst(0.1, 0.5, n); };
// soot above the windows and the braziers
const soot = (cs, t0, w) => (f, ctx) => { const x = ctx.s - cs, y = ctx.t - t0; if (y < 0 || y > 1.4 || abs(x) > w * 1.6) return; const k = sst(1.4, 0, y) * sst(w * 1.6, w * 0.3, abs(x)) * (0.6 + 0.4 * FX.fbm(ctx.s * 6, ctx.t * 3, 3, 2)); f.tone -= 0.25 * k; };

// the raw butte: horizontal sandstone layers, each its own shade, bedding grooves between them, soft layers eaten back
// into honeycomb pits, fine laminations, vertical fracture joints, varnish streaks
function strata(f, ctx, seed = 1) {
  const [x, y, z] = ctx.p;
  FX.stone(f, ctx, { seed, tone: 0.47, var: 1.15, grain: 0.6, rough: 0.0012, pits: 9, cracks: 1.4, wear: 0, moss: 0.5, veins: 0 });
  const w = 0.32 * FX.fbm(x * 0.22 + seed, z * 0.22, y * 0.08, 2) + 0.05 * FX.fbm(x * 2.1, y * 2.1, z * 2.1, 2);
  const q = (y + w) / 0.36, k = floor(q), fr = q - k, h = hash(k + seed * 3.1);
  // each layer its own shade: deep red, rust, and now and then a pale cream band
  f.tone += 0.42 * (h - 0.5) + 0.1 * sin(q * 0.9) + (hash(k * 2.3 + 1) > 0.82 ? 0.3 : 0);
  // cross-bedding: fine slanting laminae inside a layer
  const cb = sin((x * 0.8 + z * 0.8) * 9 * (0.6 + h) + fr * 26 + k); f.d += 0.0012 * sst(0.6, 1, cb); f.tone -= 0.04 * sst(0.6, 1, cb);
  // the layers stand out or are eaten back by different amounts
  f.d += 0.006 * (hash(k * 5.1 + 2) - 0.5);
  const g = sst(0.12, 0, fr); f.d += 0.008 * g; f.ink *= 1 - 0.55 * g; f.tone -= 0.1 * g;
  const lip = sst(0.86, 1, fr); f.d -= 0.002 * lip; f.tone += 0.06 * lip;
  if (h < 0.32) {    // a soft layer: recessed, honeycombed
    f.d += 0.004; const c = FX.cells(x * 7 + k, y * 7, z * 7); if (c[0] < 0.4) { const kk = 1 - c[0] / 0.4; f.d += 0.006 * kk * kk; f.ink *= 1 - 0.4 * kk; f.tone -= 0.08 * kk; }
  }
  f.d += 0.0009 * (0.5 + 0.5 * sin(q * 2 * PI * 7 + 3 * FX.noise(x * 3, y * 3, z * 3)));
  const vj = FX.ridge(x * 0.5 + z * 0.5 + seed, y * 0.12, 3.3, 0.025) * sst(0.0, 0.3, FX.fbm(y * 0.8, x * 0.3, 7, 2));
  if (vj > 0) { f.d += 0.009 * vj; f.ink *= 1 - 0.6 * vj; f.tone -= 0.1 * vj; }
  varnish(seed + 2, 1.1)(f, ctx);
}
// dressed ashlar in courses of height ch, stones about cl long, a drafted margin and tool marks
function ashlar(f, ctx, seed, ch, cl, o = {}) {
  FX.stone(f, ctx, { seed, tone: 0.52, var: 0.9, grain: 0.5, rough: 0.0007, pits: 26, margin: 0.035, cracks: 0.9, wear: 1.3, moss: 0.35, tool: { a: 0.3 + seed, pitch: 0.014, depth: 0.0007 }, ...o });
  const row = floor(ctx.t / ch), jt = abs(ctx.t - round(ctx.t / ch) * ch); if (ctx.t > 0.03) FX.joint(f, jt, 0.006, 0.4, ctx.p);
  const off = hash(row + seed) * cl, L = cl * (0.8 + 0.4 * hash(row * 3 + seed)), js = abs(ctx.s + off - round((ctx.s + off) / L) * L); FX.joint(f, js, 0.006, 0.4, ctx.p);
  // each stone its own shade
  f.tone += 0.07 * (hash(row * 13 + round((ctx.s + off) / L) * 7 + seed) - 0.5);
}


// ------------------------------------------------------------------ geometry helpers
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return a.map(v => v / l); };
// a flat polygon from its corners in the world, facing `want`
function polyW(o) {
  const P = o.pts, N = [0, 0, 0];
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; N[0] += (a[1] - b[1]) * (a[2] + b[2]); N[1] += (a[2] - b[2]) * (a[0] + b[0]); N[2] += (a[0] - b[0]) * (a[1] + b[1]); }
  let n = nrm(N); if (o.want && dot(n, o.want) < 0) n = n.map(v => -v);
  const U = nrm(sub3(P[1], P[0])), V = crs(n, U);
  return face({ ...o, outer: P.map(p => { const d = sub3(p, P[0]); return [dot(d, U), dot(d, V)]; }), frame: { o: P[0], U, V } });
}
// an opening with a round head, as [x, y] points (counter-clockwise), and the same as a notch up from its threshold
function archPts(w, n = 12) { const ys = w.yt - w.ww, P = [[w.x - w.ww, w.yb], [w.x + w.ww, w.yb]]; for (let i = 0; i <= n; i++) { const a = i / n * PI; P.push([w.x + w.ww * cos(a), ys + w.ww * sin(a)]); } return P; }
function notchPts(w, n = 12) { const ys = w.yt - w.ww, P = [[w.x - w.ww, w.yb]]; for (let i = 0; i <= n; i++) { const a = PI - i / n * PI; P.push([w.x + w.ww * cos(a), ys + w.ww * sin(a)]); } P.push([w.x + w.ww, w.yb]); return P; }
const faceInst = ks => ks.map(k => rotY(k * PI / 2));
// a tier's battered outer face (the front one, turned to each face in ks) with its openings cut through
function outerFace(i, id, ops, field, ks, o = {}) {
  const ti = T[i], H = ti.y1 - ti.y0, L = hypot(H, ti.hw1 - ti.hw0), q = L / H, toST = ([x, y]) => [x + ti.hw0, (y - ti.y0) * q];
  const outer = [[0, 0]];
  for (const w of ops.filter(w => w.yb <= ti.y0 + 1e-6).sort((a, b) => a.x - b.x)) outer.push(...notchPts(w).map(toST));
  outer.push([2 * ti.hw0, 0], [ti.hw0 + ti.hw1, L], [ti.hw0 - ti.hw1, L]);
  const holes = ops.filter(w => w.yb > ti.y0 + 1e-6).map(w => archPts(w).map(toST));
  return face({ id, tag: 'tier' + i, outer, holes, holeEdges: 'edge', frame: { o: [-ti.hw0, ti.y0, ti.hw0], U: [1, 0, 0], V: [0, H / L, (ti.hw1 - ti.hw0) / L] }, field, inst: faceInst(ks), dens: o.dens ?? 0.9, sub: o.sub ?? 1, rough: o.rough });
}
// a room's inner wall (the front one, facing into the room, turned to each face in ks) from y0 to y1 at half-width a
function innerFace(a, y0, y1, id, ops, field, ks, o = {}) {
  const toST = ([x, y]) => [a - x, y - y0], outer = [[0, 0]];
  for (const w of ops.filter(w => w.yb <= y0 + 1e-6).sort((p, q) => q.x - p.x)) outer.push(...notchPts(w).map(toST).reverse());
  outer.push([2 * a, 0], [2 * a, y1 - y0], [0, y1 - y0]);
  const holes = ops.filter(w => w.yb > y0 + 1e-6).map(w => archPts(w).map(toST));
  return face({ id, tag: o.tag || 'inside', outer, holes, holeEdges: 'edge', edges: outer.map(() => 'inner'), frame: { o: [a, y0, a], U: [-1, 0, 0], V: [0, 1, 0] }, field, inst: faceInst(ks), dens: o.dens ?? 0.5, sub: o.sub ?? 1, pal: o.pal || 0, rough: o.rough ?? 0.7 });
}
// the reveal of an opening through tier i's wall (jambs, sill or threshold, round head), centred on x = 0; inst places it
function reveal(i, id, w, inst, field, o = {}) {
  const ti = T[i], a = ti.a, oz = y => ti.hw0 + (ti.hw1 - ti.hw0) * (y - ti.y0) / (ti.y1 - ti.y0), ys = w.yt - w.ww, x0 = -w.ww, x1 = w.ww, dens = o.dens ?? 0.7, L = [];
  const c = { tag: 'reveal', field, inst, dens, sub: 0, rough: 0.6, pal: o.pal || 0 };
  L.push(...polyW({ ...c, id: id + 'jl', pts: [[x0, w.yb, a], [x0, w.yb, oz(w.yb)], [x0, ys, oz(ys)], [x0, ys, a]], want: [1, 0, 0] }));
  L.push(...polyW({ ...c, id: id + 'jr', pts: [[x1, w.yb, a], [x1, w.yb, oz(w.yb)], [x1, ys, oz(ys)], [x1, ys, a]], want: [-1, 0, 0] }));
  L.push(...polyW({ ...c, id: id + 'sl', pts: [[x0, w.yb, a], [x1, w.yb, a], [x1, w.yb, oz(w.yb)], [x0, w.yb, oz(w.yb)]], want: [0, 1, 0], field: o.sill || field }));
  const D = oz(ys) - a;
  L.push(...strip({ ...c, id: id + 'hd', S: PI * w.ww, T: D, nu: 10, nv: 1, P: (s, t) => { const th = PI - s / w.ww, x = w.ww * cos(th), y = ys + w.ww * sin(th); return [x, y, a + (t / D) * (oz(y) - a)]; } }));
  return L;
}
// the hole over the stair at floor k (1..4): the circle less the landing, as world [x, z] points
function holeXZ(k, r = SP.rh, n = 28) {
  const ld = spiral.land[k - 1], a0 = ld.tout, a1 = ld.tin + 2 * PI, P = [[SP.cx, SP.cz]];
  for (let i = 0; i <= n; i++) P.push(SPt(a0 + (a1 - a0) * i / n, r));
  return P;
}
// a floor's top (facing up) or a ceiling (facing down): a square of half-width A at y, holed over the stair at floor k
function slabFace(id, A, y, k, down, field, o = {}) {
  const outer = [[-A, -A], [A, -A], [A, A], [-A, A]], holes = k ? [holeXZ(k).map(([x, z]) => [x, down ? z : -z])] : [];
  return face({ id, tag: o.tag || 'floor', outer, holes, holeEdges: 'edge', edges: outer.map(() => 'inner'), frame: down ? { o: [0, y, 0], U: [1, 0, 0], V: [0, 0, 1] } : { o: [0, y, 0], U: [1, 0, 0], V: [0, 0, -1] }, field, dens: o.dens ?? 0.5, sub: o.sub ?? 2, pal: o.pal || 0, rough: o.rough ?? 0.7 });
}
// the edge of the hole through the slab at floor k
function holeRim(k, id, field, pal = 0) {
  const ld = spiral.land[k - 1], y1 = FL[k], y0 = y1 - SLAB, a0 = ld.tout, a1 = ld.tin + 2 * PI, L = [], C = [SP.cx, SP.cz];
  L.push(...strip({ id: id + 'a', tag: 'floor', S: (a1 - a0) * SP.rh, T: SLAB, nu: 24, nv: 1, flip: true, P: (s, t) => { const p = SPt(a0 + s / SP.rh, SP.rh); return [p[0], y0 + t, p[1]]; }, field, dens: 0.4, pal }));
  const e0 = SPt(a0, SP.rh), e1 = SPt(ld.tin, SP.rh);
  L.push(...polyW({ id: id + 'b', tag: 'floor', pts: [[C[0], y0, C[1]], [e0[0], y0, e0[1]], [e0[0], y1, e0[1]], [C[0], y1, C[1]]], want: [cos(a0), 0, -sin(a0)], field, dens: 0.4, sub: 0, pal }));
  L.push(...polyW({ id: id + 'c', tag: 'floor', pts: [[C[0], y0, C[1]], [e1[0], y0, e1[1]], [e1[0], y1, e1[1]], [C[0], y1, C[1]]], want: [-cos(ld.tin), 0, sin(ld.tin)], field, dens: 0.4, sub: 0, pal }));
  return L;
}
// a stone balustrade round the hole at floor k, from angle a0 to a1 (radians, forward)
function holeRail(k, id, a0, a1, field) {
  const y0 = FL[k], H = 1.0, ri = SP.rh, ro = SP.rg, S = (a1 - a0) * ro, L = [], nu = max(6, round((a1 - a0) / (12 * DEG)));
  const P = (a, r, y) => { const p = SPt(a, r); return [p[0], y, p[1]]; };
  L.push(...strip({ id: id + 'o', tag: 'rail', S, T: H, nu, nv: 1, P: (s, t) => P(a0 + s / ro, ro, y0 + t), field, dens: 0.55 }));
  L.push(...strip({ id: id + 'i', tag: 'rail', S, T: H, nu, nv: 1, flip: true, P: (s, t) => P(a0 + s / ro, ri, y0 + t), field, dens: 0.45 }));
  L.push(...strip({ id: id + 't', tag: 'rail', S, T: ro - ri, nu, nv: 1, P: (s, t) => P(a0 + s / ro, ro - t, y0 + H), field, dens: 0.55 }));
  for (const [a, sg, nm] of [[a0, -1, 'e'], [a1, 1, 'f']]) L.push(...polyW({ id: id + nm, tag: 'rail', pts: [P(a, ri, y0), P(a, ro, y0), P(a, ro, y0 + H), P(a, ri, y0 + H)], want: [sg * cos(a), 0, -sg * sin(a)], field, dens: 0.5, sub: 0 }));
  return L;
}

// ------------------------------------------------------------------ more carving
// the frame round a real opening: a chamfered arris, a turquoise mosaic band and a cut line round it, the sill stone
function openFrame(cs, tb, tt, ww, sill = true, mos = true) {
  return (f, ctx) => {
    const x = ctx.s - cs, y = ctx.t; if (abs(x) > ww + 0.3 || y < tb - 0.3 || y > tt + 0.3) return;
    const d = winD(x, y, ww, tb, tt); if (d < 0) return;
    if (d < 0.06) { f.d += 0.006 * (1 - d / 0.06); f.ink *= 1 - 0.3 * (1 - d / 0.06); f.moss = 0; }
    if (mos) { mosaic(f, d - 0.1, 0.05, atan2(x, y - (tt - ww)) * (ww + 0.1) + (y < tt - ww ? y * 3 : 0), 0.034, 0.6, 1); FX.engrave(f, abs(d - 0.135), 0.008, 0.0016, 0, 0.5); }
    else FX.engrave(f, abs(d - 0.08), 0.01, 0.002, 0, 0.5);
    if (sill && abs(x) < ww + 0.16 && y > tb - 0.16 && y < tb - 0.02) { f.d -= 0.004; f.tone += 0.05; }
  };
}
// each tier's outer face: the raw butte low down, dressed ashlar above, sigils, the openings' frames, terrace mosaic
const SIGS = (i, ops) => {
  const c = T[i].hw0;
  if (i === 0) return ops.length && !ops[0].door ? [[c, 2.4, 0.75]] : [];
  if (i === 1) return [[c, 2.75, ops.some(w => w.door) ? 0.7 : 0.78]];
  if (i === 2) return [[c, 2.0, 0.62]];
  return [];
};
function outerWall(i, ops) {
  const ti = T[i], H = ti.y1 - ti.y0, L = hypot(H, ti.hw1 - ti.hw0), q = L / H, sig = SIGS(i, ops);
  const win = ops.map(w => [w.x + ti.hw0, (w.yb - ti.y0) * q, (w.yt - ti.y0) * q, w.ww, w.door]);
  return (f, ctx) => {
    const { s, t } = ctx;
    const edge = i === 0 ? L - 0.42 : i === 1 ? 1.1 + 0.5 * FX.fbm(s * 0.9, 3.1, 1, 2) + 0.25 * sin(s * 1.7) : -1;
    if (t < edge + 0.12 * FX.fbm(s * 4, t, 2, 2)) { strata(f, ctx, 3 + i); if (t > edge - 0.25) f.d -= 0.003 * sst(edge - 0.25, edge, t); }
    else {
      const ch = i <= 1 ? 0.58 : i === 2 ? 0.46 : 0.38, cl = i <= 1 ? 1.25 : i === 2 ? 1.0 : 0.8;
      const near = win.some(([c, tb, tt, ww]) => abs(s - c) < ww + 0.2 && t > tb - 0.2 && t < tt + 0.2) || sig.some(([c, ct, RR]) => hypot(s - c, t - ct) < RR + 0.05);
      if (near) FX.stone(f, ctx, { seed: 20 + i, tone: 0.54, var: 0.8, grain: 0.5, rough: 0.0006, pits: 26, cracks: 0.5, wear: 1, moss: 0.3 });
      else ashlar(f, ctx, 20 + i, ch, cl);
      f.d += 0.002; varnish(30 + i, 0.6)(f, ctx);
      if (i >= 2) FX.runes(f, s, t, 0.25, 0.14, 5 + i, 0.11);
      if (i === 3) { if (t > L - 0.55 && t < L - 0.15) FX.frieze(f, s, t - (L - 0.55), 0.4, 7, 0.5); }
    }
    for (const [c, ct, RR] of sig) sigil(c, ct, RR)(f, ctx);
    for (const [c, tb, tt, ww, door] of win) { if (!door) soot(c, tt, ww)(f, ctx); openFrame(c, tb, tt, ww, !door)(f, ctx); }
    if (i < 3) { const tb = L - 0.16; FX.engrave(f, abs(t - (tb - 0.05)), 0.008, 0.0018, 0); FX.engrave(f, abs(t - (tb + 0.05)), 0.008, 0.0018, 0); mosaic(f, t - tb, 0.06, s, 0.05, 0.55, 2); }
    if (i === 0) grounded(0, 0.5, 3)(f, ctx);
  };
}
const terraceField = i => (f, ctx) => {
  if (i === 0) { strata(f, ctx, 11); f.d *= 0.6; } else plain(40 + i, { tone: 0.56, pits: 26, moss: 0.4, mossOpen: 0.15, cracks: 0.9, wear: 1.3, tool: { a: 0, pitch: 0.015, depth: 0.0006 } })(f, ctx);
  const pitch = 0.7; FX.joint(f, abs(ctx.t - round(ctx.t / pitch) * pitch), 0.005, 0.4, ctx.p);
  const off = (floor(ctx.t / pitch) % 2) * 0.5; FX.joint(f, abs(ctx.s / 0.9 + off - round(ctx.s / 0.9 + off)) * 0.9, 0.005, 0.4, ctx.p);
  FX.engrave(f, abs(ctx.t - 0.09), 0.008, 0.0016, 0); mosaic(f, ctx.t - 0.16, 0.04, ctx.s, 0.04, 0.45, 1);
};
// inside walls. ops in the inner face's own (s, t): s = a - x, t = y - y0
const innerOps = (a, y0, ops) => ops.map(w => [a - w.x, w.yb - y0, w.yt - y0, w.ww, w.door]);
// the forge hall: big sooty ashlar, a rune band that glows, the openings chamfered
function forgeWall(a, y0, ops) {
  const O = innerOps(a, y0, ops);
  return (f, ctx) => {
    ashlar(f, ctx, 210, 0.52, 1.15, { moss: 0.05, tone: 0.5 });
    f.tone -= 0.28 * sst(1.6, 3.9, ctx.t) * (0.6 + 0.4 * FX.fbm(ctx.s * 1.3, ctx.t * 0.7, 4, 2));
    if (ctx.t > 2.62 && ctx.t < 2.98) FX.runes(f, ctx.s, ctx.t, 2.66, 0.26, 12, 0.2);
    FX.engrave(f, abs(ctx.t - 2.6), 0.012, 0.002, 0); FX.engrave(f, abs(ctx.t - 3.04), 0.012, 0.002, 0);
    for (const [c, tb, tt, ww, door] of O) openFrame(c, tb, tt, ww, !door, false)(f, ctx);
    grounded(0, 0.25, 8)(f, ctx);
  };
}
// limewashed plaster (palette 2) with a painted turquoise-and-gold frieze, a dado line, painted borders round openings
function plasterWall(a, y0, h, ops, seed) {
  const O = innerOps(a, y0, ops);
  return (f, ctx) => {
    FX.stone(f, ctx, { seed, tone: 0.62, var: 0.45, grain: 0.15, rough: 0.0004, pits: 0, cracks: 0.35, wear: 0.4, moss: 0, veins: 0 });
    f.tone -= 0.12 * sst(0.35, 0, ctx.t);                         // scuffed low down
    f.tone -= 0.1 * sst(h - 1.2, h, ctx.t);                        // candle-smoke under the ceiling
    FX.inlay(f, abs(ctx.t - 0.95), 0.03, 0.15);
    const fb = h - 0.62; FX.inlay(f, abs(ctx.t - fb), 0.022, 0.2); FX.inlay(f, abs(ctx.t - (fb + 0.36)), 0.022, 0.2);
    if (ctx.t > fb && ctx.t < fb + 0.36) {   // a row of painted suns between the lines
      const u = ((ctx.s / 0.6) % 1 + 1) % 1 * 0.6 - 0.3, v = ctx.t - fb - 0.18, r = hypot(u, v);
      if (r < 0.07) FX.inlay(f, 0, 1, 0.35); else if (r < 0.14) { const an = atan2(u, v); if (abs(sin(an * 6)) > 0.8) FX.inlay(f, 0, 1, 0.2); }
    }
    for (const [c, tb, tt, ww] of O) { const d = winD(ctx.s - c, ctx.t, ww, tb, tt); if (d >= 0 && d < 0.2) { FX.inlay(f, abs(d - 0.11), 0.05, 0.25); f.d += 0.004 * sst(0.05, 0, d); } }
  };
}
// the star room: lapis plaster (palette 3) sown with gilded stars and constellation lines that glow
function starPaint(f, ctx, k = 0.32) {
  const { s, t } = ctx, cs = floor(s / k), ct = floor(t / k);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const a = cs + i, b = ct + j, h1 = hash(a * 7.1 + b * 13.3), h2 = hash(a * 3.7 + b * 5.9 + 1), h3 = hash(a * 1.3 + b * 2.9 + 2);
    const px = (a + 0.15 + 0.7 * h1) * k, py = (b + 0.15 + 0.7 * h2) * k, r = h3 > 0.93 ? 0.03 : 0.008 + 0.01 * h3, d = hypot(s - px, t - py);
    if (h3 > 0.93) { const sd = FX.starD(s - px, t - py, r * 1.6, r * 0.5, 5, 0); if (sd < 0) FX.inlay(f, 0, 1, 0.9); }
    else if (d < r) FX.inlay(f, 0, 1, 0.7);
    // a faint line to the next star along when both are bright enough
    if (h3 > 0.6 && i === 0 && j === 0) { const a2 = a + 1, h4 = hash(a2 * 7.1 + b * 13.3), h5 = hash(a2 * 3.7 + b * 5.9 + 1), qx = (a2 + 0.15 + 0.7 * h4) * k, qy = (b + 0.15 + 0.7 * h5) * k; FX.inlay(f, FX.segD(s, t, px, py, qx, qy), 0.004, 0.35); }
  }
}
function starWall(a, y0, h, ops) {
  const O = innerOps(a, y0, ops);
  return (f, ctx) => {
    FX.stone(f, ctx, { seed: 330, tone: 0.42, var: 0.6, grain: 0.1, rough: 0.0004, pits: 0, cracks: 0.25, wear: 0.3, moss: 0, veins: 0 });
    starPaint(f, ctx);
    FX.inlay(f, abs(ctx.t - 0.9), 0.04, 0.5); FX.inlay(f, abs(ctx.t - (h - 0.3)), 0.04, 0.5);
    if (ctx.t > 0.95 && ctx.t < 1.25) FX.runes(f, ctx.s, ctx.t, 1.0, 0.2, 31, 0.15);
    for (const [c, tb, tt, ww] of O) { const d = winD(ctx.s - c, ctx.t, ww, tb, tt); if (d >= 0 && d < 0.2) FX.inlay(f, abs(d - 0.1), 0.045, 0.6); }
  };
}
// oak planks (palette 1), along s or t, w wide, with butt joints, grain and nail heads
function planks(seed, along = 's', w = 0.2, o = {}) {
  return (f, ctx) => {
    const u = along === 's' ? ctx.s : ctx.t, v = along === 's' ? ctx.t : ctx.s, row = floor(v / w), fr = v / w - row;
    const L = 2.4 + 1.2 * hash(row * 3.3 + seed), off = hash(row * 7.7 + seed) * L, q = (u + off) / L, k = floor(q), uf = (q - k) * L;
    const h = hash(row * 13.1 + k * 5.3 + seed);
    f.tone = 0.45 + 0.3 * (h - 0.5) + 0.12 * FX.fbm(u * 0.7 + h * 9, v * 14, seed, 3) + 0.08 * sin(v * 90 + 6 * FX.fbm(u * 2, v * 3, 2, 2));
    f.d = 0.0004 * (0.5 + 0.5 * FX.fbm(u * 3, v * 60, seed, 2)); f.ink = 1; f.metal = 0; f.glow = 0; f.moss = 0;
    const jg = min(fr, 1 - fr) * w; if (jg < 0.006) { f.d += 0.003 * (1 - jg / 0.006); f.ink *= 0.5; f.tone -= 0.15; }
    const bj = min(uf, L - uf); if (bj < 0.005) { f.d += 0.0025; f.ink *= 0.6; }
    for (const nu of [0.07, L - 0.07]) { const dd = hypot(uf - nu, (fr - 0.5) * w); if (dd < 0.008) { f.metal = max(f.metal, sst(0.008, 0.005, dd)); f.d -= 0.0005; } }
    f.tone -= (o.wear ?? 0.08) * (FX.fbm(ctx.p[0] * 0.6, ctx.p[2] * 0.6, 3, 2) > 0.2 ? 1 : 0);
  };
}
// flagstones: big irregular slabs with mortar joints and worn tops, a turquoise line every few slabs
function flags(seed, sz = 0.75, o = {}) {
  return (f, ctx) => {
    FX.stone(f, ctx, { seed, tone: o.tone ?? 0.52, var: 0.8, grain: 0.4, rough: 0.0005, pits: 26, cracks: 0.6, wear: 1.4, moss: o.moss ?? 0.1, veins: 0 });
    const row = floor(ctx.t / sz), off = hash(row + seed) * sz, L = sz * (0.9 + 0.5 * hash(row * 3 + seed));
    FX.joint(f, abs(ctx.t - round(ctx.t / sz) * sz), 0.006, o.moss ?? 0.1, ctx.p);
    FX.joint(f, abs(ctx.s + off - round((ctx.s + off) / L) * L), 0.006, o.moss ?? 0.1, ctx.p);
    f.tone += 0.08 * (hash(row * 11 + round((ctx.s + off) / L) * 5 + seed) - 0.5);
  };
}
// the Sun Stair: worn sandstone treads with a turquoise strip at the nosing, rails of small ashlar, the newel banded
const treadF = (f, ctx) => { plain(150, { tone: 0.56, pits: 26, moss: 0.05, wear: 2.2, cracks: 0.6, tool: { a: 1.1, pitch: 0.013, depth: 0.0006 } })(f, ctx); f.tone += 0.08 * sst(0.25, 0.05, abs(hypot(ctx.p[0] - SP.cx, ctx.p[2] - SP.cz) - 0.7)); mosaic(f, ctx.s - 0.07, 0.03, -ctx.t, 0.035, 0.45, 1); };
const riserF = (f, ctx) => { plain(151, { tone: 0.5, pits: 26, moss: 0.05, wear: 1.2, cracks: 0.5 })(f, ctx); FX.engrave(f, abs(ctx.t - 0.06), 0.008, 0.0016, 0); };
const underF = (f, ctx) => { plain(152, { tone: 0.42, pits: 20, moss: 0, wear: 0.6, cracks: 0.5 })(f, ctx); };
const railO = (f, ctx) => { ashlar(f, ctx, 153, 0.3, 0.42, { moss: 0.05 }); FX.inlay(f, abs(ctx.t - (ctx.t > 0.5 ? 1.08 : 0.3)), 0.02, 0.35); };
const railI = (f, ctx) => { plain(154, { tone: 0.52, pits: 26, moss: 0, wear: 1.6, cracks: 0.5 })(f, ctx); FX.engrave(f, abs(ctx.t - 0.75), 0.01, 0.0015, 0); };
const railTop = (f, ctx) => { plain(155, { tone: 0.6, pits: 26, moss: 0, wear: 2.5, cracks: 0.4 })(f, ctx); };
const newelF = (f, ctx) => {
  plain(156, { tone: 0.55, pits: 26, moss: 0.05, wear: 1.6, cracks: 0.5, tool: { a: 0.2, pitch: 0.012, depth: 0.0005 } })(f, ctx);
  const y = ctx.p[1], q = ((y - 1.4) % 1.7 + 1.7) % 1.7;
  if (q < 0.22) FX.runes(f, ctx.s, q, 0.03, 0.16, 157 + floor((y - 1.4) / 1.7), 0.12);
  FX.inlay(f, abs(q - 0.25), 0.014, 0.6); FX.inlay(f, abs(q - 0.0), 0.014, 0.6);
};
const revealF = (f, ctx) => { plain(160, { tone: 0.52, pits: 26, moss: 0.1, wear: 1.2, cracks: 0.5 })(f, ctx); };
const thresholdF = (f, ctx) => { plain(161, { tone: 0.6, pits: 26, moss: 0.05, wear: 2.6, cracks: 0.5 })(f, ctx); mosaic(f, ctx.t - 0.18, 0.04, ctx.s, 0.04, 0.5, 1); };
const ceilF = seed => planks(seed, 's', 0.22, { wear: 0 });
const roofF = (f, ctx) => {
  flags(170, 0.7, { tone: 0.5, moss: 0 })(f, ctx);
  const r = hypot(ctx.s, ctx.t); f.tone -= 0.25 * sst(2.2, 0.6, r);   // scorched under the fire
  FX.inlay(f, abs(FX.starD(ctx.s, ctx.t, 1.9, 1.1, 10, 0)), 0.04, 0.5);
};

// ------------------------------------------------------------------ the Sun Stair (one tread block, its rail piece, reused for every step)
function sunStair() {
  const L = [], de = DA + 1.2 * DEG, { r0, rr, r1, th, rail } = SP, inst = spiral.treads.map(q => at(SP.cx, q.h, SP.cz).multiply(rotY(q.a)));
  const arc = (r, a0, a1, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [r * sin(a), r * cos(a)]; });
  const c = { tag: 'stair', inst, sub: 0 };
  L.push(...face({ ...c, id: 'spT', outer: [...arc(rr, 0, de), ...arc(r0, de, 0, 2)].map(([x, z]) => [x, -z]), frame: { o: [0, 0, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: treadF, dens: 0.95, rough: 0.5 }));
  L.push(...face({ ...c, id: 'spU', outer: [...arc(r1, 0, de), ...arc(r0, de, 0, 2)], frame: { o: [0, -th, 0], U: [1, 0, 0], V: [0, 0, 1] }, field: underF, dens: 0.45 }));
  L.push(...polyW({ ...c, id: 'spF', pts: [[0, -th, r0], [0, -th, r1], [0, 0, r1], [0, 0, r0]], want: [-1, 0, 0], field: riserF, dens: 0.8 }));
  const cs = cos(de), sn = sin(de);
  L.push(...polyW({ ...c, id: 'spB', pts: [[r0 * sn, -th, r0 * cs], [r1 * sn, -th, r1 * cs], [r1 * sn, 0, r1 * cs], [r0 * sn, 0, r0 * cs]], want: [cs, 0, -sn], field: underF, dens: 0.4 }));
  const top = a => rail + RISE * a / DA, Tt = th + rail + RISE;
  L.push(...strip({ ...c, id: 'spO', S: r1 * de, T: Tt, nu: 4, nv: 2, P: (s, t) => { const a = s / r1, y = -th + t / Tt * (th + top(a)); return [r1 * sin(a), y, r1 * cos(a)]; }, field: railO, dens: 0.75 }));
  L.push(...strip({ ...c, id: 'spI', S: rr * de, T: rail + RISE, nu: 4, nv: 2, flip: true, P: (s, t) => { const a = s / rr, y = t / (rail + RISE) * top(a); return [rr * sin(a), y, rr * cos(a)]; }, field: railI, dens: 0.6 }));
  L.push(...strip({ ...c, id: 'spR', S: r1 * de, T: r1 - rr, nu: 4, nv: 1, P: (s, t) => { const a = s / r1; return [(r1 - t) * sin(a), top(a), (r1 - t) * cos(a)]; }, field: railTop, dens: 0.6 }));
  // the newel: a moulded foot, a shaft in five equal pieces (one chart, five copies, so the atlas packs well), a capped top
  const y0n = FL[0] + 0.46, y1n = FL[4] + 0.6, Hs = (y1n - y0n) / 5;
  L.push(...lathe({ id: 'spNb', tag: 'stair', profile: [[0.36, FL[0]], [0.36, FL[0] + 0.22], [0.26, FL[0] + 0.36], [r0, y0n]], seg: 8, nu: 2, nv: 4, field: newelF, place: at(SP.cx, 0, SP.cz), dens: 0.75 }));
  L.push(...copies(lathe({ id: 'spN', tag: 'stair', profile: [[r0, 0], [r0, Hs]], seg: 8, nu: 2, nv: 8, field: newelF, place: at(SP.cx, 0, SP.cz), dens: 0.75, edges: { t0: 'inner', t1: 'inner' } }), [0, 1, 2, 3, 4].map(k => at(0, y0n + k * Hs, 0))));
  L.push(...lathe({ id: 'spNc', tag: 'stair', profile: [[r0, y1n], [r0, FL[4] + 0.78], [0.28, FL[4] + 0.86], [0.28, FL[4] + 1.04], [0.001, FL[4] + 1.1]], seg: 8, nu: 2, nv: 6, field: newelF, place: at(SP.cx, 0, SP.cz), dens: 0.75 }));
  return L;
}
// ------------------------------------------------------------------ the outside stair: treads and risers reused, a
// parapet along its open side, a rail across the landing's end and a cheek wall on the terrace
function outsideStair() {
  const { n, rise, run, land, Lt, Ht, z0, z1, par } = FA, zt = z1 - par, Wd = zt - z0, xl = (n - 1) * run, place = faPlace, L = [], up = { U: [1, 0, 0], V: [0, 0, -1] };
  const parF = (f, ctx) => { ashlar(f, ctx, 100, 0.44, 0.95, { margin: 0.03 }); varnish(102, 0.8)(f, ctx); grounded(0, 0.4, 7)(f, ctx); };
  const capF = (f, ctx) => { plain(103, { tone: 0.58, pits: 24, moss: 0.2, wear: 1.8, cracks: 0.6 })(f, ctx); mosaic(f, ctx.t - par / 2, 0.04, ctx.s, 0.04, 0.5, 1); };
  const tread = (f, ctx) => { plain(110, { tone: 0.58, pits: 24, moss: 0.3, mossOpen: 0.15, wear: 2.0, cracks: 0.7, tool: { a: 1.3, pitch: 0.014, depth: 0.0006 } })(f, ctx); FX.engrave(f, abs(ctx.s - 0.05), 0.008, 0.0014, 0); };
  const riser = (f, ctx) => plain(120, { tone: 0.5, pits: 24, moss: 0.3, wear: 1.4, cracks: 0.6 })(f, ctx);
  L.push(...slab({ outline: [[0, 0], [Lt, 0], [Lt, Ht + 1.0], [xl, Ht + 1.0], [0, rise + 0.95]], z0: zt, z1, front: parF, side: capF, id: 'fap', tag: 'stair', place, dens: 0.75, sideDens: 0.6 }));
  L.push(...face({ id: 'faT', tag: 'stair', outer: [[0, 0], [run, 0], [run, Wd], [0, Wd]], frame: { o: [0, 0, zt], ...up }, field: tread, place, inst: Array.from({ length: n - 1 }, (_, i) => at(i * run, (i + 1) * rise, 0)), dens: 0.95, sub: 0 }));
  L.push(...face({ id: 'faR', tag: 'stair', outer: [[0, 0], [Wd, 0], [Wd, rise], [0, rise]], frame: { o: [0, 0, z0], U: [0, 0, 1], V: [0, 1, 0] }, field: riser, place, inst: Array.from({ length: n }, (_, i) => at(i * run, i * rise, 0)), dens: 0.85, sub: 0 }));
  L.push(...face({ id: 'faL', tag: 'stair', outer: [[0, 0], [land, 0], [land, Wd], [0, Wd]], frame: { o: [xl, Ht, zt], ...up }, field: tread, place, dens: 0.8, sub: 1 }));
  L.push(...face({ id: 'faE', tag: 'stair', outer: [[0, 0], [Wd, 0], [Wd, Ht], [0, Ht]], frame: { o: [Lt, 0, zt], U: [0, 0, -1], V: [0, 1, 0] }, field: parF, place, dens: 0.6 }));
  const zw = T[1].hw0;    // the library's wall, behind the terrace
  L.push(...box({ w: 0.25, d: z1 - zw, y0: Ht, y1: Ht + 1.0, front: parF, top: capF, id: 'fae', tag: 'stair', place: place.clone().multiply(at(Lt - 0.125, 0, (zw + z1) / 2)), dens: 0.6 }));
  L.push(...box({ w: 0.25, d: z0 - zw + 0.05, y0: Ht, y1: Ht + 1.0, front: parF, top: capF, id: 'fac', tag: 'stair', place: place.clone().multiply(at(xl - 0.125, 0, (zw + z0 + 0.05) / 2)), dens: 0.6 }));
  return L;
}

const copies = (list, mats) => { for (const c of list) c.inst = mats.flatMap(m => c.inst.map(i => m.clone().multiply(i))); return list; };
const groupFaces = O => { const g = new Map(); for (const k of [0, 1, 2, 3]) { const key = JSON.stringify(O[k]); if (!g.has(key)) g.set(key, []); g.get(key).push(k); } return [...g.values()]; };

export function charts() {
  const L = [];
  // ---------------------------------------------------------------- the four tiers: outer faces with their openings, terrace tops
  T.forEach((ti, i) => {
    groupFaces(OPEN[i]).forEach((ks, g) => { const ops = OPEN[i][ks[0]]; L.push(...outerFace(i, 'o' + i + g, ops, outerWall(i, ops), ks, { dens: [0.62, 0.8, 0.9, 1.0][i] })); });
    if (i < 3) L.push(...ringFace({ n: 4, R: ti.R1, Ri: T[i + 1].R, y: ti.y1, field: terraceField(i), id: 'tr' + i, tag: 'tier' + i, dens: 0.7 }));
  });
  // ---------------------------------------------------------------- the rooms' inside walls
  const inner = [
    { y0: FL[0], y1: CEIL[0], f: (a, y0, h, ops) => forgeWall(a, y0, ops), pal: 0, dens: 0.5 },
    { y0: FL[1], y1: CEIL[1], f: (a, y0, h, ops) => plasterWall(a, y0, h, ops, 220), pal: 2, dens: 0.42 },
    { y0: FL[2], y1: CEIL[2], f: (a, y0, h, ops) => plasterWall(a, y0, h, ops, 230), pal: 2, dens: 0.42 },
    { y0: FL[3], y1: CEIL[3], f: (a, y0, h, ops) => starWall(a, y0, h, ops), pal: 3, dens: 0.5 },
  ];
  inner.forEach((r, i) => groupFaces(OPEN[i]).forEach((ks, g) => { const ops = OPEN[i][ks[0]]; L.push(...innerFace(T[i].a, r.y0, r.y1, 'i' + i + g, ops, r.f(T[i].a, r.y0, r.y1 - r.y0, ops), ks, { pal: r.pal, dens: r.dens })); }));
  // ---------------------------------------------------------------- the openings' reveals (one set per kind, reused)
  T.forEach((ti, i) => {
    const kinds = new Map();
    for (const k of [0, 1, 2, 3]) for (const w of OPEN[i][k]) { if (i === 0 && w.door) continue; const key = [w.yb, w.yt, w.ww, w.door].join(); if (!kinds.has(key)) kinds.set(key, { w, inst: [] }); kinds.get(key).inst.push(rotY(k * PI / 2).multiply(at(w.x, 0, 0))); }
    let g = 0; for (const { w, inst } of kinds.values()) L.push(...reveal(i, 'rv' + i + (g++), w, inst, revealF, { sill: w.door ? thresholdF : revealF, dens: w.door ? 0.8 : 0.6 }));
  });
  // ---------------------------------------------------------------- floors and ceilings, holed over the stair, with balustrades
  L.push(...slabFace('fl0', T[0].a, FL[0], 0, false, flags(180, 0.8, { tone: 0.5 }), { dens: 0.5, sub: 3 }));
  const floorF = [null, planks(181, 's', 0.2), planks(182, 't', 0.18), (f, ctx) => { flags(183, 0.6, { tone: 0.46, moss: 0 })(f, ctx); const x = ctx.s - 0.95, y = ctx.t + 0.95; FX.inlay(f, abs(FX.starD(x, y, 0.85, 0.42, 10, 0)), 0.035, 0.9); FX.inlay(f, abs(hypot(x, y) - 0.95), 0.03, 0.8); FX.inlay(f, abs(hypot(x, y) - 1.02), 0.012, 0.6); }, roofF];
  const floorPal = [0, 1, 1, 0, 0];
  for (let k = 1; k <= 4; k++) {
    L.push(...slabFace('ce' + k, T[k - 1].a, CEIL[k - 1], k, true, ceilF(190 + k), { pal: 1, dens: 0.32, tag: 'ceiling' }));
    L.push(...slabFace('fl' + k, k < 4 ? T[k].a : CR.a, FL[k], k, false, floorF[k], { pal: floorPal[k], dens: k === 4 ? 0.6 : 0.5, sub: 2 }));
    L.push(...holeRim(k, 'hr' + k, ceilF(200 + k), 1));
    const ld = spiral.land[k - 1], a0 = k < 4 ? ld.tout + 40 * DEG : ld.tout, a1 = ld.tin + 2 * PI - 30 * DEG;
    L.push(...holeRail(k, 'hl' + k, a0, a1, railO));
  }
  L.push(...sunStair());
  // ---------------------------------------------------------------- corner buttresses on the upper tiers (one block a tier, four copies)
  for (let i = 1; i < 4; i++) {
    const ti = T[i], w = [0.95, 0.8, 0.66][i - 1], h1 = ti.y1 - ti.y0 - 0.32;
    const bf = (f, ctx) => { ashlar(f, ctx, 60 + i, 0.46, 0.9, { margin: 0.03 }); varnish(62 + i, 0.8)(f, ctx); FX.inlay(f, abs(ctx.t - (h1 - 0.12)), 0.03, 0.5); };
    const bt = (f, ctx) => plain(65 + i, { tone: 0.55, moss: 0.4, mossOpen: 0.2 })(f, ctx);
    const list = box({ w, d: w, y0: 0, y1: h1, front: bf, top: bt, id: 'bu' + i, tag: 'buttress', dens: 0.8 });
    const c = ti.hw0 - 0.08;
    L.push(...copies(list, [0, 1, 2, 3].map(k => rotY(k * PI / 2).multiply(at(c, ti.y0, c)).multiply(rotY(PI / 4)))));
  }
  // ---------------------------------------------------------------- the crown: an overhanging block with a sun-ray frieze, its parapet round the roof
  {
    const Hc = CR.y1 - CR.y0, R = CR.hw * SQRT2;
    const side = (f, ctx) => {
      ashlar(f, ctx, 70, Hc / 3, 0.9, { margin: 0.03 });
      const cs = ((ctx.s % 1.45) + 1.45) % 1.45 - 0.725, y = ctx.t - 0.42, r = hypot(cs, y);
      if (y > 0 && r < 0.7) { const a = atan2(cs, y), k = round(a / (20 * DEG)); FX.carve(f, abs(sin(a - k * 20 * DEG) * r) - 0.025 * (1 - r / 0.7), 0.004, 0.5, 0.3); }
      if (y > -0.01) FX.carve(f, r - 0.15, 0.005, 0.4, 0); mosaic(f, r - 0.19, 0.035, atan2(cs, y) * 0.19, 0.03, 0.7, 1);
      mosaic(f, ctx.t - 0.25, 0.05, ctx.s, 0.05, 0.6, 2); FX.engrave(f, abs(ctx.t - 1.3), 0.012, 0.002, 0); mosaic(f, ctx.t - 1.42, 0.05, ctx.s, 0.05, 0.6, 2);
      FX.runes(f, ctx.s, ctx.t, 1.6, 0.28, 77, 0.2);
    };
    const cap = (f, ctx) => { plain(74, { tone: 0.58, pits: 26, moss: 0.1, wear: 1.6, cracks: 0.5 })(f, ctx); mosaic(f, ctx.t - 0.15, 0.04, ctx.s, 0.04, 0.5, 1); };
    const under = (f, ctx) => { plain(76, { tone: 0.32, moss: 0.2 })(f, ctx); const k = round(ctx.s / 0.45); FX.joint(f, abs(ctx.s - k * 0.45), 0.008, 0, ctx.p); f.tone -= 0.12; };
    L.push(...nBlock({ n: 4, R, y0: CR.y0, y1: CR.y1, side, top: cap, topTo: CR.a * SQRT2, underTo: T[3].R1, under, id: 'cr', tag: 'crown', dens: 0.9, topDens: 0.7 }));
    L.push(...innerFace(CR.a, CR.roof, CR.y1, 'pi', [], (f, ctx) => { ashlar(f, ctx, 78, 0.5, 0.9, { moss: 0.1 }); f.tone -= 0.2 * sst(0.0, 1.0, ctx.t) * 0; FX.inlay(f, abs(ctx.t - 0.7), 0.03, 0.6); }, [0, 1, 2, 3], { dens: 0.55, tag: 'crown' }));
  }
  // ---------------------------------------------------------------- the portal, the front door and the carved sun-disc
  {
    const hw = PO.hw, [y1, y2, y3] = PO.top, dw = DR.hw;
    const outline = [[-hw, 0], [hw, 0], [hw, y1], [1.4, y1], [1.4, y2], [0.8, y2], [0.8, y3], [-0.8, y3], [-0.8, y2], [-1.4, y2], [-1.4, y1], [-hw, y1]];
    const door = [[-dw, DR.sill], [dw, DR.sill], [dw, DR.spring]];
    for (let k = 1; k < 16; k++) { const a = k / 16 * PI; door.push([cos(a) * dw, DR.spring + sin(a) * dw]); }
    door.push([-dw, DR.spring]);
    const D = PO.disc;
    const front = (f, ctx) => {
      const x = ctx.s, y = ctx.t, ra = hypot(x, y - DR.spring), rd = hypot(x, y - D.y);
      const inVou = (y > DR.spring && ra < dw + 0.42) || (y <= DR.spring && abs(x) < dw + 0.42), inDisc = rd < D.Rr + 0.08;
      if (!inVou && !inDisc) { ashlar(f, ctx, 90, 0.5, 1.1, {}); grounded(0, 0.35, 5)(f, ctx); varnish(91, 0.7)(f, ctx); }
      else FX.stone(f, ctx, { seed: 92, tone: 0.55, var: 0.8, grain: 0.5, rough: 0.0006, pits: 26, cracks: 0.5, wear: 1, moss: 0.25 });
      if (inVou) {
        if (y > DR.spring) { const a = atan2(x, y - DR.spring), q = (a + PI / 2) / PI * 9, j = abs(q - round(q)) * PI / 9 * ra; FX.joint(f, j, 0.007, 0.3, ctx.p); if (abs(q - 4.5) < 0.5) f.tone += 0.05; }
        else { const j = abs(y - round(y / 0.55) * 0.55); FX.joint(f, j, 0.007, 0.3, ctx.p); }
        const od = y > DR.spring ? ra - dw : abs(x) - dw; FX.engrave(f, abs(od - 0.06), 0.01, 0.002, 0); mosaic(f, od - 0.34, 0.06, y > DR.spring ? atan2(x, y - DR.spring) * (dw + 0.34) : y, 0.045, 0.6, 2);
      }
      if (inDisc) {
        const a = atan2(x, y - D.y), sr = FX.starD(x, y - D.y, D.Rr, D.R * 0.9, 16, 0), sr2 = FX.starD(x, y - D.y, D.Rr * 0.82, D.R * 0.9, 16, PI / 16);
        FX.relief(f, min(sr, sr2), 0.012); if (min(sr, sr2) < 0) { f.tone += 0.06; FX.engrave(f, abs(sin(a * 8) * rd), 0.006, 0.0012, 0.2); }
        FX.relief(f, rd - D.R - 0.04, 0.01); sigil(0, D.y, D.R)(f, ctx); FX.relief(f, rd - 0.1, 0.018);
      }
      if (y > y1 - 0.4 && !inDisc) FX.runes(f, x, y, y1 - 0.34, 0.2, 9, 0.15);
    };
    const side = (f, ctx) => { ashlar(f, ctx, 94, 0.5, 1.0); varnish(95, 0.6)(f, ctx); };
    const pl = slab({ outline, holes: [door], z0: PO.z0, z1: PO.z1, back: false, front, side, id: 'po', tag: 'portal', dens: 0.95, sideDens: 0.55 });
    for (const c of pl) if (/^poE1_/.test(c.id)) c.field = (f, ctx) => { plain(96, { tone: 0.42, moss: 0.1, cracks: 0.4 })(f, ctx); f.tone -= 0.1 * sst(0, 1.6, ctx.t); };
    L.push(...pl);
    const st = (f, ctx) => plain(97, { tone: 0.55, pits: 28, moss: 0.4, mossOpen: 0.2, wear: 1.6, cracks: 0.8 })(f, ctx);
    L.push(...box({ w: 3.3, d: 0.9, y0: -0.1, y1: DR.sill / 2, front: st, id: 'ps1', tag: 'portal', place: at(0, 0, PO.z1 + 0.45), dens: 0.85 }));
    L.push(...box({ w: 2.6, d: 0.45, y0: -0.1, y1: DR.sill, front: st, id: 'ps2', tag: 'portal', place: at(0, 0, PO.z1 + 0.225), dens: 0.85 }));
    // the front path: big flags from the steps out to the forecourt
    L.push(...box({ w: 2.4, d: 1.5, y0: -0.2, y1: 0.05, front: st, top: flags(98, 0.6, { moss: 0.5 }), id: 'pth', tag: 'portal', place: at(0, 0, PO.z1 + 0.9 + 0.75), dens: 0.7 }));
  }
  L.push(...outsideStair());
  for (const c of L) if (c.rough === undefined) c.rough = /^o0/.test(c.id) ? 0.62 : 0.55;
  return L;
}

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 3.2, HI_STEP = 0.014;
const winsOut = [];
T.forEach((ti, i) => { for (const k of [0, 1, 2, 3]) for (const w of OPEN[i][k]) winsOut.push({ tier: i, k, x: w.x, yb: w.yb, yt: w.yt, ww: w.ww, door: w.door, a: ti.a, z0: ti.hw0 + (ti.hw1 - ti.hw0) * (w.yb - ti.y0) / (ti.y1 - ti.y0), z1: ti.hw0 + (ti.hw1 - ti.hw0) * (w.yt - ti.y0) / (ti.y1 - ti.y0) }); });
export const META = {
  H: 26, FL, CEIL, SLAB, RISE,
  tiers: T.map(t => ({ hw0: t.hw0, hw1: t.hw1, y0: t.y0, y1: t.y1, a: t.a, L: hypot(t.y1 - t.y0, t.hw0 - t.hw1) })),
  crown: CR, openings: winsOut,
  spiral: { cx: SP.cx, cz: SP.cz, r0: SP.r0, rr: SP.rr, r1: SP.r1, rh: SP.rh, rg: SP.rg, rail: SP.rail, da: DA, treads: spiral.treads.map(q => [q.a, q.h]), land: spiral.land.map(l => [l.tin, l.tout, l.y]) },
  portal: { hw: PO.hw, z0: PO.z0, z1: PO.z1, top: PO.top, door: DR, disc: PO.disc },
  fa: { n: FA.n, rise: FA.rise, run: FA.run, land: FA.land, Lt: FA.Lt, Ht: FA.Ht, u0: FA.u0, z0: FA.z0, z1: FA.z1, par: FA.par },
};
void IDENT; void ngonInside; void prismSides; void sqrt; void THREE;
