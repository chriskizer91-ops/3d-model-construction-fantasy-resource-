// T01 · The Rosewild Tower (Home Isle, a witch's tower, romantic and cosy). Pass 2: a real building you can walk into.
// A round, slightly crooked tower of pale rose-lilac stone, wider at the base, four storeys that each lean a little their
// own way (each storey is sheared, so its walls lean but its floor stays level; the belt courses hide the steps), under
// a tall bent witch's-hat roof of plum fish-scale slate whose tip curls over.
// Inside: hollow walls (1.4 m thick at the foot, 0.4 m under the eave), every door and window a real hole through the
// wall with deep reveals, three timber floors on joists and a flagged ground floor, one stair that climbs round the inside
// of the wall (19 risers of 0.205 m a storey, 0.31 m going on the walking line, a stone balustrade on its open side,
// a stairwell in each floor above it with a stone parapet). Rooms: potion kitchen, herb room with a walk-in glass
// greenhouse, library with a balcony, star room / bedchamber under the hat (its boarded underside seen from inside).
// The glass, wood, plants, furniture and magic are in the dressing (altars/rosewild.js).
import { FX, THREE, lathe, strip, slab, plain, all, moonBand, goldLine, grounded, heartD, at, rotY, rotX, rotZ, DEG, IDENT, poly, grid } from './shapes.js';
const { abs, hypot, max, min, sin, cos, PI, floor, round, sqrt, atan2, asin, ceil } = Math;
const sst = FX.sst, TAU = 2 * PI;
const copies = (list, mats) => { for (const c of list) c.inst = mats.flatMap(m => c.inst.map(i => m.clone().multiply(i))); return list; };
const hash = (a, b) => { const x = sin(a * 127.1 + b * 311.7) * 43758.5453; return x - floor(x); };
const shear = (sx, sz) => new THREE.Matrix4().set(1, sx, 0, 0, 0, 1, 0, 0, 0, sz, 1, 0, 0, 0, 0, 1);
const ccw = P => { let A = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; } return A < 0 ? P.slice().reverse() : P; };
// turn a curved chart so it looks along want(p) (p its middle point)
const orient = (c, want) => { const s = c.S / 2, t = c.T / 2, p = c.P(s, t), n = c.Nat(s, t), w = want(p); if (n[0] * w[0] + n[1] * w[1] + n[2] * w[2] < 0) c.flip = !c.flip; return c; };

// ------------------------------------------------------------------ the building's numbers
const PL = { y0: -0.3, y1: 0.22, y2: 0.45, RA: 4.62, RB: 4.38 };      // the round plinth: two tiers (the door's steps)
export const RI = 2.6;                                                  // the rooms' inside radius, every storey
// storeys: height, outside radius bottom -> top, shear (lean), the turn of its three wall thirds, and its one special opening
const ST = [
  { h: 3.9, R0: 4.0, R1: 3.72, sh: [0, 0], tw: 0, sp: [0, 'D'] },
  { h: 3.9, R0: 3.62, R1: 3.42, sh: [0.03, -0.012], tw: 60, sp: [60, 'G'] },
  { h: 3.9, R0: 3.36, R1: 3.18, sh: [-0.02, 0.026], tw: 0, sp: [240, 'B'] },
  { h: 3.4, R0: 3.12, R1: 2.98, sh: [0.034, 0.012], tw: 60, sp: [300, 'B'] },
];
// the stair: riser, the angle one tread turns (0.31 m going on the 2.1 m walking line), treads a flight, where each flight starts
export const RISE = 3.9 / 19, DTH = 0.31 / 2.1, NT = 18, FL = [90, 270, 90];
const TR = { r0: 1.5, r1: 2.64, th: 0.28, rb: 1.51, bt: 0.12 };      // tread from r0 to r1 (into the wall), balustrade centre radius, thickness
const WELL = { rIn: 1.45, from: 6 };                                  // stairwell: inner radius; it opens over tread `from` + 1
const thS = k => (FL[k] * DEG + WELL.from * DTH - 0.03), thE = k => FL[k] * DEG + NT * DTH;   // the well in floor k+1, in storey k+1's frame
// openings: a rectangular hole through the wall (u across, y up from the storey's floor), stone frames over the outside
const OP = { D: { w: 1.6, y0: 0, y1: 3.42 }, G: { w: 1.1, y0: 0, y1: 2.4 }, B: { w: 1.1, y0: 0, y1: 2.4 }, W: { w: 1.0, y0: 1.0, y1: 2.95 } };
const BULGE = 0.035;
const Rof = (k, y) => { const s = ST[k], u = min(1, max(0, y / s.h)); return s.R0 + (s.R1 - s.R0) * u + BULGE * sin(u * PI) + (k === 0 ? 0.16 * (1 - u) ** 4 : 0); };
const slope = k => (ST[k].R0 - ST[k].R1) / ST[k].h;
// each storey's frame: its floor's centre, sheared so the walls lean and the floors stay level
const MS = []; { let b = new THREE.Vector3(0, PL.y2, 0);
  for (const s of ST) { const m = at(b.x, b.y, b.z).multiply(shear(...s.sh)); MS.push(m); b = new THREE.Vector3(0, s.h, 0).applyMatrix4(m); } }
const OPEN = []; ST.forEach((s, k) => { for (let j = 0; j < 3; j++) { const a = (s.tw + j * 120) % 360; OPEN.push({ k, a, kind: a === s.sp[0] ? s.sp[1] : 'W' }); } });
const MR = MS[3].clone().multiply(at(0, ST[3].h, 0)).multiply(rotZ(2.5 * DEG));   // the roof's base frame
// the roof (pass-1 hat, grown to the wider tower): brim and lower hat as a lathe, then the bent, curling top as one strip
const RS = 1.22, ROOF = [[2.3, 0.0], [3.2, 0.02], [3.42, 0.14], [3.34, 0.26], [2.9, 0.42], [2.35, 0.74], [1.9, 1.2], [1.56, 1.85], [1.34, 2.7], [1.2, 3.7]].map(([r, y]) => [r * RS, y * (y > 0.3 ? 1.08 : 1)]);
const TIP = { y: ROOF[ROOF.length - 1][1], r0: ROOF[ROOF.length - 1][0], L: 6.2, dir: [-0.96, 0, 0.28] };
const LIN = [[2.63, -0.35], [2.63, 0.32], [2.52, 0.6], [2.16, 1.25], [1.78, 1.95], [1.52, 2.85], [1.34, 3.82]];   // the boarded underside, seen from the star room
const tipAng = u => 0.12 * u + 0.55 * u * u + 1.75 * u ** 5;
const tipR = u => TIP.r0 * (1 - u) ** 1.05 * (1 + 0.06 * sin(u * PI)) + 0.012;
const TIPC = (() => { const N = 200, out = [[0, TIP.y, 0]], d = TIP.dir; let p = [0, TIP.y, 0];
  for (let i = 1; i <= N; i++) { const a = tipAng((i - 0.5) / N), ds = TIP.L / N; p = [p[0] + d[0] * sin(a) * ds, p[1] + cos(a) * ds, p[2] + d[2] * sin(a) * ds]; out.push(p); } return out; })();
const DOOR = { w: 1.6, spring: 2.62, wo: 2.7, so: 3.35, z0: 3.5, z1: 4.32, leaf: 3.0 };
const GREEN = { k: 1, a: 60, r: 1.5, hc: 0.75, out: 0.78 };          // the walk-in glass greenhouse off the herb room
const GD = () => Rof(1, 1.0) + GREEN.out;
const BALC = [[2, 240], [3, 300]];                                     // balconies: [storey, azimuth]
const BR = 1.3;                                                        // balcony floor radius (from the wall's face)
const balM = ([k, a]) => MS[k].clone().multiply(rotY(a * DEG)).multiply(at(0, 0, Rof(k, 0.0) - 0.02));
const greenM = () => MS[1].clone().multiply(rotY(GREEN.a * DEG)).multiply(at(0, 0, GD()));

// ------------------------------------------------------------------ outlines
function archPts(w, y0, ys, n = 18) {     // a round-headed opening, counter-clockwise
  const P = [[-w / 2, y0], [w / 2, y0], [w / 2, ys]]; for (let i = 1; i < n; i++) { const a = i / n * PI; P.push([cos(a) * w / 2, ys + sin(a) * w / 2]); } P.push([-w / 2, ys]); return P;
}
const archD = (x, y, w, y0, ys) => y < ys ? max(abs(x) - w / 2, y0 - y) : max(hypot(x, y - ys) - w / 2, y0 - y);
const circ = (r, n = 40, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + cos(i / n * TAU) * r, cy + sin(i / n * TAU) * r]);

// ------------------------------------------------------------------ fields
const stoneO = { tone: 0.55, var: 0.6, grain: 0.3, rough: 0.0005, pits: 28, margin: 0, cracks: 0.5, wear: 0.9, moss: 0.8, veins: 0.6 };
// ashlar round the tower: courses (t) of blocks (s); S and H chosen so the pattern meets itself at the chart's seams
function ashlar(seed, S, H, o = {}) {
  const nc = max(1, round(H / (o.ch || 0.46))), ch = H / nc, nb = max(1, round(S / (o.bl || 0.78))), bl = S / nb;
  return (f, ctx) => {
    FX.stone(f, ctx, { seed, ...stoneO, ...(o.st || {}), tool: { a: 0.6 + seed * 0.3, pitch: 0.012, depth: 0.0006 } });
    const { s, t } = ctx, row = floor(t / ch), off = (row % 2) * 0.5 * bl, q = (s + off) / bl, k = floor(q);
    const dt = min(t - row * ch, (row + 1) * ch - t), ds = min(q - k, k + 1 - q) * bl, j = min(dt, ds);
    FX.joint(f, j, o.jw || 0.0065, o.inside ? 0.2 : 0.9, ctx.p);
    const hv = hash(row + seed, ((k % nb) + nb) % nb); f.tone += (hv - 0.5) * 0.12; if (hv > 0.86) f.tone -= 0.06;
    f.d -= 0.0014 * sst(0.01, 0.07, j);
    if (o.ground) grounded(0, 0.5, seed)(f, ctx);
    if (o.inside) { f.moss = 0; f.tone = 0.62 + (f.tone - 0.55) * 0.5; return; }   // limewashed inside: pale, no moss
    const lich = FX.fbm(ctx.p[0] * 1.7 + seed, ctx.p[1] * 1.7, ctx.p[2] * 1.7, 3);
    f.moss = max(f.moss, 0.6 * sst(0.25, 0.55, lich) * (o.mossy ?? 0.6));
  };
}
function plinthF(seed, S) {
  const nb = max(1, round(S / 1.0)), bl = S / nb;
  return (f, ctx) => {
    FX.stone(f, ctx, { seed, ...stoneO, tone: 0.42, moss: 1, mossOpen: 0.3, pits: 40 });
    const { s, t } = ctx; const q = s / bl, j = min(q - floor(q), floor(q) + 1 - q) * bl;
    FX.joint(f, j, 0.007, 1, ctx.p); grounded(0, 0.35, seed)(f, ctx);
    for (const tj of [0.5, 0.78, 1.02]) FX.joint(f, abs(t - tj), 0.006, 1, ctx.p);
  };
}
function beltF(seed, tf0, tf1, kind) {
  return (f, ctx) => {
    FX.stone(f, ctx, { seed, ...stoneO, tone: 0.6, moss: 0.9, mossOpen: 0.15, margin: 0.01 });
    const { t } = ctx, H = tf1 - tf0;
    if (t > tf0 && t < tf1) {
      if (kind === 'moon') moonBand(tf0 + H * 0.2, H * 0.6, seed, H * 0.85)(f, ctx);
      else if (kind === 'rune') { FX.runes(f, ctx.s, t, tf0 + H * 0.22, H * 0.56, seed, H * 0.5); }
      else { const p = 0.3, k = round(ctx.s / p); FX.carve(f, FX.starD(ctx.s - k * p, t - (tf0 + tf1) / 2, H * 0.3, H * 0.13, 10, 0), 0.003, 0.4, 0.5); }
    }
    FX.inlay(f, abs(t - tf0 - 0.012), 0.01, 0.6); FX.inlay(f, abs(t - tf1 + 0.012), 0.01, 0.6);
    if (t > tf1 + 0.02) f.moss = max(f.moss, 0.8 * sst(0.1, 0.45, FX.fbm(ctx.p[0] * 3, ctx.p[1] * 3 + seed, ctx.p[2] * 3, 3)));
  };
}
function slateF(seed, rAt, span, S, o = {}) {
  const ch = o.ch || 0.2, sw = o.sw || 0.27;
  return (f, ctx) => {
    const { s, t } = ctx;
    if (o.under != null && t < o.under) {
      FX.stone(f, ctx, { seed: seed + 7, tone: 0.3, var: 0.5, grain: 0.4, rough: 0.0005, pits: 10, margin: 0, cracks: 0.2, wear: 0.4, moss: 0.4, veins: 0 });
      const rp = S / max(1, round(S / 0.45)), d = abs(s - round(s / rp) * rp); FX.engrave(f, d, 0.02, 0.004, 0, 0.6); return;
    }
    const tt = t - (o.under || 0), row = floor(tt / ch), r = rAt(t), n = max(3, round(r * span / sw)), phi = s / S;
    const off = (row % 2) * 0.5, q = phi * n + off, k = floor(q), fx = (q - k - 0.5) * (S / n) * (r * span / S), fy = tt - row * ch;
    FX.stone(f, ctx, { seed, tone: 0.48, var: 0.45, grain: 0.35, rough: 0.0004, pits: 14, margin: 0, cracks: 0.25, wear: 0.5, moss: 0.9, veins: 0 });
    const w2 = (r * span / n) * 0.5, cy = w2 * 1.0, inside = fy < cy ? hypot(fx, fy - cy) - w2 : abs(fx) - w2;
    FX.engrave(f, abs(inside), 0.006, 0.0022, 0, 0.6);
    f.d += 0.0035 * (fy / ch);
    const hv = hash(row * 7 + seed, ((k % n) + n) % n); f.tone += (hv - 0.5) * 0.18; if (hv > 0.93) f.tone += 0.12;
    if (inside > 0 && fy < cy) { f.tone -= 0.1; f.d += 0.003; }
    f.moss = max(f.moss, 0.7 * sst(0.3, 0.6, FX.fbm(ctx.p[0] * 1.3 + seed, ctx.p[1] * 1.3, ctx.p[2] * 1.3, 3)) * (o.moss ?? 0.5));
    if (o.gold) FX.inlay(f, abs(t - o.gold), 0.012, 0.8);
  };
}
const woodO = { tone: 0.5, var: 0.5, grain: 0.9, rough: 0.0004, pits: 0, margin: 0, cracks: 0.1, wear: 0.3, moss: 0, veins: 0 };
// a ring of glowing runes (a witch's casting circle) round (cx, cy), between radius r0 and r0 + h
function runeRing(f, x, y, cx, cy, r0, h, seed, glow = 0.9) {
  const dx = x - cx, dy = y - cy, r = hypot(dx, dy);
  if (r < r0 - 0.06 || r > r0 + h + 0.06) return;
  const a = atan2(dx, dy), Rm = r0 + h / 2, n = round(TAU * Rm / (h * 0.75)), pitch = TAU * Rm / n, u = ((a + PI) * Rm) % (TAU * Rm);
  const g0 = f.glow; FX.runes(f, u, r, r0 + h * 0.12, h * 0.76, seed, pitch); f.glow = max(g0, (f.glow - g0) > 0 ? glow * (f.glow - g0) / 0.35 : 0);
  FX.inlay(f, abs(r - r0 + 0.02), 0.012, glow * 0.8); FX.inlay(f, abs(r - r0 - h - 0.02), 0.012, glow * 0.8);
}
// oak plank floor (t across the boards), with nails, wear and, optionally, a casting circle in the middle
function plankF(seed, o = {}) {
  const bw = 0.17;
  return (f, ctx) => {
    const x = ctx.s, y = ctx.t, row = floor(y / bw), off = hash(row, seed) * 1.7, L = 1.9 + hash(row + 3, seed) * 0.9, q = (x + off) / L, k = floor(q);
    FX.stone(f, ctx, { seed: seed + row * 3 + k, ...woodO, tool: { a: 0, pitch: 0.004, depth: 0.0003 } });
    const hv = hash(row * 13 + k, seed); f.tone += (hv - 0.5) * 0.22;
    const dj = min(y - row * bw, (row + 1) * bw - y), de = min(q - k, k + 1 - q) * L;
    FX.engrave(f, dj, 0.005, 0.0022, 0, 0.7); FX.engrave(f, de, 0.004, 0.002, 0, 0.7);
    const lx = ((x + off) % L + L) % L, ly = y - row * bw; for (const nx of [0.06, L - 0.06]) for (const ny of [0.045, bw - 0.045]) { const d = hypot(lx - nx, ly - ny); if (d < 0.008) { f.metal = max(f.metal, 0.35); f.tone -= 0.2; } }
    f.tone += 0.08 * sst(1.4, 0.3, hypot(x, y));                    // worn paler where feet go
    if (o.circle) { runeRing(f, x, y, 0, 0, 0.92, 0.2, seed + 5, 0.95); FX.inlay(f, abs(hypot(x, y) - 0.5), 0.01, 0.8);
      const sd = FX.starD(x, y, 0.42, 0.18, 5, PI); FX.inlay(f, abs(sd), 0.009, 0.9); }
    if (o.star) { const sd = FX.starD(x, y, 1.05, 0.48, 10, 0); FX.inlay(f, abs(sd), 0.016, 1.0); FX.inlay(f, abs(hypot(x, y) - 1.18), 0.014, 0.8); runeRing(f, x, y, 0, 0, 1.24, 0.22, seed + 9, 0.9);
      moonRing(f, x, y, 0.62, 0.11); }
  };
}
function moonRing(f, x, y, R, r) {   // eight moon phases round a circle
  const a = atan2(x, y), k = round(a / (TAU / 8)), ca = k * TAU / 8, cx = sin(ca) * R, cy = cos(ca) * R, d = hypot(x - cx, y - cy) - r;
  if (d > 0.03) return; const ph = (k + 8) % 8, sh = (ph - 4) / 4 * r * 1.8, d2 = hypot(x - cx - sh, y - cy) - r;
  FX.inlay(f, abs(d), 0.008, 0.8); if (d < 0 && d2 > 0) { f.metal = max(f.metal, 0.9); f.glow = max(f.glow, 0.9); }
}
// big worn flagstones (the ground floor and the greenhouse), with a glowing sigil
function flagF(seed, o = {}) {
  return (f, ctx) => {
    FX.stone(f, ctx, { seed, ...stoneO, tone: 0.5, pits: 30, moss: 0.4, margin: 0 });
    const c = FX.cells(ctx.s * (o.k || 1.6) + seed, ctx.t * (o.k || 1.6), 0.3); FX.joint(f, (c[1] - c[0]) * 0.3, 0.008, 0.6, ctx.p);
    f.tone += 0.07 * sst(1.6, 0.4, hypot(ctx.s - (o.wx || 0), ctx.t - (o.wy || 0)));
    if (o.sigil) { const [cx, cy] = o.sigil; runeRing(f, ctx.s, ctx.t, cx, cy, 1.05, 0.22, seed + 3, 1.0); FX.inlay(f, abs(hypot(ctx.s - cx, ctx.t - cy) - 0.78), 0.012, 0.9);
      const sd = FX.starD(ctx.s - cx, ctx.t - cy, 0.74, 0.3, 10, 0); FX.inlay(f, abs(sd), 0.011, 0.9); }
    if (o.rose) { const r = hypot(ctx.s, ctx.t), a = atan2(ctx.s, ctx.t), pet = r - 0.42 * (0.7 + 0.3 * cos(5 * a)); FX.inlay(f, abs(pet), 0.012, 0.6); FX.inlay(f, abs(r - 0.16), 0.01, 0.6); FX.inlay(f, abs(r - 0.9), 0.012, 0.5); }
  };
}
const treadF = (f, ctx) => {    // a worn stone tread: a dished middle, a gold line near the nosing, a little rose at the wall end
  FX.stone(f, ctx, { seed: 120, ...stoneO, tone: 0.52, moss: 0.2, margin: 0.012, pits: 24 });
  const r = hypot(ctx.s, ctx.t); f.d += 0.003 * sst(0.45, 0.05, abs(r - 2.05)); f.tone += 0.06 * sst(0.4, 0.05, abs(r - 2.05));
  const a = atan2(ctx.s, -ctx.t); FX.inlay(f, abs(a * r - 0.035), 0.008, 0.55);
  const cx = sin(DTH * 0.5) * 2.48, cy = -cos(DTH * 0.5) * 2.48, dr = hypot(ctx.s - cx, ctx.t - cy), ra = atan2(ctx.s - cx, ctx.t - cy);
  if (dr < 0.09) FX.engrave(f, abs(dr - 0.05 * (0.75 + 0.25 * cos(5 * ra))), 0.006, 0.0016, 0.5);
};
const plainS = (seed, o = {}) => (f, ctx) => { FX.stone(f, ctx, { seed, ...stoneO, ...o }); FX.joint(f, abs(ctx.t - round(ctx.t / 0.46) * 0.46), 0.005, 0.5, ctx.p); };

// ------------------------------------------------------------------ helpers for the curved walls
const SPAN = TAU / 3, HALF = SPAN / 2;
// a piece of a round wall between angles f0(y)..f1(y) and heights ya..yb at radius R(y); its field sees true (s, t):
// s = metres round the wall from the third's start at radius Rref, t = height
function gridW(id, tag, f0, f1, ya, yb, R, out, field, o = {}) {
  const ym = (ya + yb) / 2, S = max(0.05, (f1(ym) - f0(ym)) * R(ym)), T = yb - ya;
  const nu = max(1, ceil(S / (o.du || 0.45))), nv = max(1, ceil(T / (o.dv || 1.0)));
  const P = (s, t) => { const y = ya + min(T, max(0, t)), u = s / S, a = f0(y) + u * (f1(y) - f0(y)), r = R(y); return [r * sin(a), y, r * cos(a)]; };
  const c = grid({ id, tag, S, T, nu, nv, P, field, edges: o.edges || { s0: 'seam', s1: 'seam', t0: 'seam', t1: 'seam' }, dens: o.dens ?? 1, pal: o.pal || 0 });
  return orient(c, p => out ? [p[0], 0, p[2]] : [-p[0], 0, -p[2]]);
}
const onWall = (fld, Rref) => (f, ctx) => { const s0 = ctx.s, t0 = ctx.t, p = ctx.p; ctx.s = (atan2(p[0], p[2]) + HALF) * Rref; ctx.t = p[1]; fld(f, ctx); ctx.s = s0; ctx.t = t0; };
const K = v => () => v;
// one third of a storey's wall (outside, inside and the reveals of its opening, if any)
function wallThird(k, kind) {
  const s = ST[k], Ro = y => Rof(k, y), Rr = Rof(k, s.h * 0.5), L = [], id = 'w' + k + (kind || 'P');
  const fo = onWall(ashlar(10 + k, SPAN * Rr, s.h, { ground: k === 0, mossy: 0.7 - k * 0.12 }), Rr);
  const fi = onWall(ashlar(20 + k, SPAN * RI, s.h, { inside: true, ch: 0.42, bl: 0.7 }), RI);
  const dvo = k === 0 ? 0.6 : 1.0, oo = { dens: 1.0, dv: dvo, du: 0.42 }, io = { dens: 0.55, pal: 4, du: 0.5, dv: 1.3 };
  if (!kind) { L.push(gridW(id + 'o', 'wall', K(-HALF), K(HALF), 0, s.h, Ro, true, fo, oo), gridW(id + 'i', 'inwall', K(-HALF), K(HALF), 0, s.h, K(RI), false, fi, io)); return L; }
  const O = OP[kind], hw = O.w / 2, ao = y => asin(hw / Ro(y)), ai = asin(hw / RI);
  L.push(gridW(id + 'oL', 'wall', K(-HALF), y => -ao(y), 0, s.h, Ro, true, fo, oo), gridW(id + 'oR', 'wall', y => ao(y), K(HALF), 0, s.h, Ro, true, fo, oo));
  if (O.y0 > 0.01) L.push(gridW(id + 'oB', 'wall', y => -ao(y), y => ao(y), 0, O.y0, Ro, true, fo, oo));
  L.push(gridW(id + 'oT', 'wall', y => -ao(y), y => ao(y), O.y1, s.h, Ro, true, fo, oo));
  L.push(gridW(id + 'iL', 'inwall', K(-HALF), K(-ai), 0, s.h, K(RI), false, fi, io), gridW(id + 'iR', 'inwall', K(ai), K(HALF), 0, s.h, K(RI), false, fi, io));
  if (O.y0 > 0.01) L.push(gridW(id + 'iB', 'inwall', K(-ai), K(ai), 0, O.y0, K(RI), false, fi, io));
  L.push(gridW(id + 'iT', 'inwall', K(-ai), K(ai), O.y1, s.h, K(RI), false, fi, io));
  // the reveals: sill (or threshold), head, two jambs, from the inside face to the outside face
  const zi = x => sqrt(RI * RI - x * x), zo = (x, y) => sqrt(Ro(y) ** 2 - x * x), D = zo(0, (O.y0 + O.y1) / 2) - zi(0);
  const rf = (f, ctx) => { FX.stone(f, ctx, { seed: 130 + k, ...stoneO, tone: 0.58, moss: 0.3, margin: 0.015 }); FX.joint(f, abs(ctx.t - D * 0.5), 0.005, 0.3, ctx.p); };
  const sillF = (f, ctx) => { rf(f, ctx); if (kind !== 'W') { f.tone -= 0.05; f.d += 0.002 * sst(0.4, 0.1, abs(ctx.s - hw)); } };
  const mk = (nm, S, P, want, nu, field) => orient(grid({ id: id + nm, tag: 'reveal', S, T: D, nu, nv: 1, P, field, edges: { s0: 'inner', s1: 'inner', t0: 'edge', t1: 'edge' }, dens: 0.7, pal: 0 }), want);
  const flat = y => (s, t) => { const x = -hw + s, a = zi(x), b = zo(x, y); return [x, y, a + (b - a) * min(1, max(0, t / D))]; };
  const jamb = x => (s, t) => { const y = O.y0 + s, a = zi(x), b = zo(x, y); return [x, y, a + (b - a) * min(1, max(0, t / D))]; };
  L.push(mk('S', O.w, flat(O.y0), () => [0, 1, 0], max(2, ceil(O.w / 0.4)), sillF), mk('H', O.w, flat(O.y1), () => [0, -1, 0], max(2, ceil(O.w / 0.4)), rf));
  L.push(mk('L', O.y1 - O.y0, jamb(-hw), () => [1, 0, 0], 2, rf), mk('R', O.y1 - O.y0, jamb(hw), () => [-1, 0, 0], 2, rf));
  return L;
}
// a wall standing along a centre line C(u) (u 0..1, [x, z]), from yb(u) to yt(u), th thick: both sides, the top, the ends
function wallAlong(id, tag, C, Lc, yb, yt, th, field, o = {}) {
  const e = 1e-3, tan = u => { const a = C(max(0, u - e)), b = C(min(1, u + e)), dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  const nrm = u => { const t = tan(u); return [t[1], -t[0]]; };
  const Hm = max(...[0, 0.25, 0.5, 0.75, 1].map(u => yt(u) - yb(u))), nu = max(1, ceil(Lc / (o.du || 0.35))), L = [], dens = o.dens ?? 0.7, pal = o.pal || 0;
  for (const sg of [1, -1]) {
    const P = (s, t) => { const u = min(1, max(0, s / Lc)), c = C(u), n = nrm(u), y0 = yb(u), y1 = yt(u); return [c[0] + sg * n[0] * th / 2, y0 + (y1 - y0) * min(1, max(0, t / Hm)), c[1] + sg * n[1] * th / 2]; };
    L.push(orient(grid({ id: id + (sg > 0 ? 'A' : 'B'), tag, S: Lc, T: Hm, nu, nv: o.nv || 1, P, field, edges: { s0: 'edge', s1: 'edge', t0: 'inner', t1: 'edge' }, dens, pal }), () => { const n = nrm(0.5); return [sg * n[0], 0, sg * n[1]]; }));
  }
  const PT = (s, t) => { const u = min(1, max(0, s / Lc)), c = C(u), n = nrm(u), y = yt(u); return [c[0] + n[0] * (t - th / 2), y, c[1] + n[1] * (t - th / 2)]; };
  L.push(orient(grid({ id: id + 'T', tag, S: Lc, T: th, nu, nv: 1, P: PT, field: o.top || field, edges: { s0: 'edge', s1: 'edge', t0: 'edge', t1: 'edge' }, dens, pal: o.topPal ?? pal }), () => [0, 1, 0]));
  for (const [end, u] of [['0', 0], ['1', 1]]) { if (o.ends === false || (o.ends && !o.ends.includes(u))) continue;
    const c = C(u), n = nrm(u), y0 = yb(u), y1 = yt(u), t = tan(u), H = max(0.02, y1 - y0);
    const P = (s, tt) => [c[0] + n[0] * (s - th / 2), y0 + min(H, max(0, tt)), c[1] + n[1] * (s - th / 2)];
    L.push(orient(grid({ id: id + 'E' + end, tag, S: th, T: H, nu: 1, nv: 1, P, field, edges: { s0: 'edge', s1: 'edge', t0: 'inner', t1: 'edge' }, dens, pal }), () => u ? [t[0], 0, t[1]] : [-t[0], 0, -t[1]])); }
  return L;
}
// a turned surface that looks inward (the roof's boarded underside), from a profile [[r, y]...]
function latheIn(id, tag, prof, seg, field, o = {}) {
  const span = TAU / seg, Rref = max(...prof.map(p => p[0])), S = span * Rref, cum = [0];
  for (let i = 1; i < prof.length; i++) cum.push(cum[i - 1] + hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const T = cum[cum.length - 1], at_ = t => { let i = 1; while (i < cum.length - 1 && cum[i] < t) i++; const u = (t - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * u, prof[i - 1][1] + (prof[i][1] - prof[i - 1][1]) * u]; };
  const P = (s, t) => { const th = -span / 2 + s / Rref, [r, y] = at_(min(T, max(0, t))); return [r * sin(th), y, r * cos(th)]; };
  const c = grid({ id, tag, S, T, nu: o.nu || 6, nv: o.nv || (prof.length - 1) * 2, P, field, edges: { s0: 'seam', s1: 'seam', t0: 'inner', t1: 'inner' }, dens: o.dens ?? 0.4, pal: o.pal || 0, inst: Array.from({ length: seg }, (_, k) => rotY(k * span)) });
  orient(c, p => [-p[0], 0, -p[2]]); return c;
}
// the plan of a floor with its stairwell cut out: outer arc (under the walls) then the well's edge
function floorPts(ts, te, rIn = WELL.rIn, rOut = RI + 0.06, down = false) {
  const P = [], E = [], a1 = ts + TAU, n = ceil((a1 - te) / (5 * DEG)), m = ceil((te - ts) / (5 * DEG)), z = down ? 1 : -1;
  for (let i = 0; i <= n; i++) { const a = te + (a1 - te) * i / n; P.push([rOut * sin(a), z * rOut * cos(a)]); E.push(i < n ? 'inner' : 'edge'); }
  for (let i = 0; i <= m; i++) { const a = ts + (te - ts) * i / m; P.push([rIn * sin(a), z * rIn * cos(a)]); E.push('edge'); }
  let A = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; }
  if (A < 0) { const Q = P.slice().reverse(), F = []; for (let i = 0; i < Q.length; i++) F.push(E[(P.length - 2 - i + P.length) % P.length]); return [Q, F]; }
  return [P, E];
}

export function charts() {
  const L = [];
  // ---------------------------------------------------------------- the plinth: two round tiers (the steps to the door)
  { const R0 = Rof(0, 0), prof = [[PL.RA + 0.05, PL.y0], [PL.RA, PL.y1 - 0.04], [PL.RA - 0.04, PL.y1], [PL.RB + 0.02, PL.y1], [PL.RB, PL.y1 + 0.02], [PL.RB, PL.y2 - 0.03], [PL.RB - 0.03, PL.y2], [R0 - 0.02, PL.y2]];
    const seg = 6, S = 2 * PI / seg * (PL.RA + 0.05);
    L.push(...lathe({ profile: prof, seg, nu: 7, id: 'pl', tag: 'plinth', dens: 0.6, pal: 2, field: plinthF(5, S), edges: { t0: 'inner', t1: 'inner' } })); }
  // the path of flags up to the door
  L.push(poly({ id: 'path', tag: 'path', outer: [[-0.95, -6.0], [0.95, -6.0], [0.95, -4.55], [-0.95, -4.55]], frame: { o: [0, 0.03, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: flagF(140, { k: 2.2 }), sub: 1, dens: 0.6, pal: 2,
    edges: ['edge', 'edge', 'inner', 'edge'] }));
  { const pe = [[-0.95, 0], [0.95, 0], [0.95, 0.03], [-0.95, 0.03]];   // the path's front kerb
    L.push(poly({ id: 'pathK', tag: 'path', outer: pe, frame: { o: [0, 0, 6.0], U: [1, 0, 0], V: [0, 1, 0] }, field: plainS(141), dens: 0.5, pal: 2 })); }

  // ---------------------------------------------------------------- the walls: three thirds a storey, one with the storey's special opening
  ST.forEach((s, k) => {
    const sp = OPEN.filter(o => o.k === k && o.kind !== 'W'), ws = OPEN.filter(o => o.k === k && o.kind === 'W');
    for (const o of sp) L.push(...copies(wallThird(k, o.kind), [MS[k].clone().multiply(rotY(o.a * DEG))]));
    if (ws.length) L.push(...copies(wallThird(k, 'W'), ws.map(o => MS[k].clone().multiply(rotY(o.a * DEG)))));
  });
  // ---------------------------------------------------------------- floors: flags on the ground, oak planks above (with the stairwell cut out)
  L.push(poly({ id: 'f0', tag: 'floor', outer: ccw(circ(RI + 0.06, 48).map(([x, y]) => [x, y])), frame: { o: [0, 0, 0], U: [1, 0, 0], V: [0, 0, -1] }, edges: Array(48).fill('inner'), field: flagF(150, { sigil: [-0.5, -0.05], k: 1.4 }), sub: 1, dens: 0.75, pal: 2, inst: [MS[0]] }));
  { const ts = thS(0), te = thE(0), [P, E] = floorPts(ts, te), [Pd, Ed] = floorPts(ts, te, WELL.rIn, RI + 0.06, true);
    const top = o => ({ tag: 'floor', outer: P, edges: E, frame: { o: [0, 0, 0], U: [1, 0, 0], V: [0, 0, -1] }, sub: 1, dens: 0.72, pal: 3, ...o });
    L.push(poly(top({ id: 'f12', field: plankF(160, { circle: true }), inst: [MS[1], MS[2].clone().multiply(rotY(PI))] })));
    L.push(poly(top({ id: 'f3', field: plankF(170, { star: true }), inst: [MS[3]] })));
    L.push(poly({ id: 'fU', tag: 'ceiling', outer: Pd, edges: Ed, frame: { o: [0, -0.08, 0], U: [1, 0, 0], V: [0, 0, 1] }, field: plankF(180), sub: 1, dens: 0.38, pal: 3, inst: [MS[1], MS[2].clone().multiply(rotY(PI)), MS[3]] }));
    // the well's cut edges, and the stone parapet that guards it (round its inner edge and across its near end)
    const rim = [], pf = (f, ctx) => { FX.stone(f, ctx, { seed: 190, ...stoneO, tone: 0.6, moss: 0.1, margin: 0.012 }); FX.inlay(f, abs(ctx.t - 0.92), 0.012, 0.7); runeRingStrip(f, ctx); };
    const arc = u => [WELL.rIn * sin(ts + (te - ts) * u), WELL.rIn * cos(ts + (te - ts) * u)];
    rim.push(...wallAlong('wr', 'floor', arc, WELL.rIn * (te - ts), K(-0.08), K(0), 0.001, plankF(181), { ends: false, dens: 0.35, pal: 3 }).filter(c => c.id === 'wrB'));
    const radE = u => { const r = WELL.rIn + (RI - WELL.rIn) * u; return [r * sin(ts), r * cos(ts)]; };
    rim.push(...wallAlong('ws', 'floor', radE, RI - WELL.rIn, K(-0.08), K(0), 0.001, plankF(182), { ends: false, dens: 0.35, pal: 3 }).filter(c => c.id === 'wsA'));
    const rp = WELL.rIn - 0.07, parc = u => { const a = ts - 0.07 / rp + (te - ts + 0.07 / rp) * u; return [rp * sin(a), rp * cos(a)]; };
    rim.push(...wallAlong('rp', 'rail', parc, rp * (te - ts + 0.07 / rp), K(0), K(1.0), 0.14, pf, { dens: 0.55, ends: [1] }));
    const rad = u => { const r = WELL.rIn - 0.14 + (RI + 0.02 - WELL.rIn + 0.14) * u, tn = [cos(ts), -sin(ts)]; return [r * sin(ts) - 0.07 * tn[0], r * cos(ts) - 0.07 * tn[1]]; };
    rim.push(...wallAlong('rq', 'rail', rad, RI + 0.02 - WELL.rIn + 0.14, K(0), K(1.0), 0.14, pf, { dens: 0.55, ends: false }));
    L.push(...copies(rim, [MS[1], MS[2].clone().multiply(rotY(PI)), MS[3]]));
  }

  // ---------------------------------------------------------------- the stair: cantilevered stone treads round the wall, a balustrade on the open side
  { const D = DTH, r0 = TR.r0, r1 = TR.r1, th = TR.th, wedge = (down) => { const P = [], z = down ? 1 : -1; for (let i = 0; i <= 2; i++) { const a = D * i / 2; P.push([r0 * sin(a), z * r0 * cos(a)]); } for (let i = 4; i >= 0; i--) { const a = D * i / 4; P.push([r1 * sin(a), z * r1 * cos(a)]); } return ccw(P); };
    const tr = [
      poly({ id: 'stT', tag: 'stair', outer: wedge(false), frame: { o: [0, 0, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: treadF, sub: 1, dens: 0.85, pal: 0 }),
      poly({ id: 'stF', tag: 'stair', outer: [[0, 0], [r1 - r0, 0], [r1 - r0, th], [0, th]], frame: { o: [0, -th, r0], U: [0, 0, 1], V: [0, 1, 0] }, field: all(plainS(121, { tone: 0.5, margin: 0.01 }), goldLine(th - 0.02, 0.008, 0.5)), sub: 0, dens: 0.8, pal: 0 }),
      poly({ id: 'stB', tag: 'stair', outer: [[0, 0], [r1 - r0, 0], [r1 - r0, th], [0, th]], frame: { o: [r1 * sin(D), -th, r1 * cos(D)], U: [-sin(D), 0, -cos(D)], V: [0, 1, 0] }, field: plainS(122, { tone: 0.46 }), sub: 0, dens: 0.35, pal: 0 }),
      poly({ id: 'stU', tag: 'stair', outer: wedge(true), frame: { o: [0, -th, 0], U: [1, 0, 0], V: [0, 0, 1] }, field: plainS(123, { tone: 0.44 }), sub: 0, dens: 0.35, pal: 0 }),
    ];
    const ins = [], rs = [];
    for (let k = 0; k < 3; k++) { for (let i = 1; i <= NT; i++) ins.push(MS[k].clone().multiply(rotY(FL[k] * DEG + (i - 1) * D)).multiply(at(0, i * RISE, 0)));
      rs.push(MS[k].clone().multiply(rotY(FL[k] * DEG + NT * D)).multiply(at(0, (NT + 1) * RISE, 0))); }
    for (const c of tr) c.inst = ins.map(m => m.clone());
    tr[1].inst.push(...rs);
    L.push(...tr);
    // the balustrade: a stone wall rising with the stair on its open side, a gold-lined coping, a rune band
    const rb = TR.rb, a0 = 0, a1 = NT * D + 0.04, nos = u => (a0 + (a1 - a0) * u) / D * RISE;
    const bf = (f, ctx) => { FX.stone(f, ctx, { seed: 200, ...stoneO, tone: 0.6, moss: 0.05, margin: 0.01 }); const top = ctx.T0 ?? 0; void top; };
    const bal = wallAlong('bal', 'rail', u => { const a = a0 + (a1 - a0) * u; return [rb * sin(a), rb * cos(a)]; }, rb * (a1 - a0), u => max(0, nos(u) - 0.5), u => nos(u) + 1.0, TR.bt,
      (f, ctx) => { FX.stone(f, ctx, { seed: 200, ...stoneO, tone: 0.6, moss: 0.05, margin: 0.01 }); const p = ctx.p, a = atan2(p[0], p[2]), ny = a / D * RISE, h = p[1] - ny;
        FX.joint(f, abs(h - 0.2 - round((h - 0.2) / 0.6) * 0.6), 0.005, 0.1, p); FX.inlay(f, abs(h - 0.9), 0.012, 0.7); if (h > 0.45 && h < 0.75) FX.runes(f, a * rb, h, 0.5, 0.2, 7, 0.14); },
      { dens: 0.6, nv: 2, du: 0.3 });
    void bf; L.push(...copies(bal, [0, 1, 2].map(k => MS[k].clone().multiply(rotY(FL[k] * DEG)))));
  }

  // ---------------------------------------------------------------- belt courses (just under each upper floor) and the eave
  for (let k = 0; k < 3; k++) {
    const R = (Rof(k, ST[k].h) + Rof(k + 1, 0)) / 2 + 0.02, prof = [[R - 0.06, -0.24], [R + 0.1, -0.2], [R + 0.16, -0.14], [R + 0.16, 0.12], [R + 0.13, 0.15], [R + 0.03, 0.24], [R - 0.08, 0.26]].map(([r, y]) => [r, y - 0.28]);
    const cum = [0]; for (let i = 1; i < prof.length; i++) cum.push(cum[i - 1] + hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    L.push(...lathe({ profile: prof, seg: 4, nu: 9, id: 'b' + k, tag: 'belt', dens: 0.9, place: MS[k + 1], field: beltF(30 + k, cum[2], cum[3], ['moon', 'rune', 'star'][k]) }));
  }
  { const s = ST[3], R = s.R1, prof = [[R - 0.04, s.h - 0.62], [R + 0.06, s.h - 0.55], [R + 0.12, s.h - 0.42], [R + 0.2, s.h - 0.3], [R + 0.22, s.h - 0.16], [R + 0.3, s.h - 0.1], [R + 0.32, s.h + 0.02]];
    const cum = [0]; for (let i = 1; i < prof.length; i++) cum.push(cum[i - 1] + hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const S = 2 * PI / 4 * (R + 0.32), nb = round(S / 0.36), bl = S / nb;
    L.push(...lathe({ profile: prof, seg: 4, nu: 8, id: 'ev', tag: 'eave', dens: 0.9, place: MS[3], field: (f, ctx) => {
      FX.stone(f, ctx, { seed: 40, ...stoneO, tone: 0.58, moss: 0.7 });
      const q = ctx.s / bl, x = (q - round(q)) * bl, tt = ctx.t;
      const br = max(abs(x) - 0.07, -(tt - cum[1]), tt - cum[5]); FX.relief(f, br, 0.004); FX.engrave(f, abs(br), 0.005, 0.002, 0, 0.5);
      const xb = (q - floor(q) - 0.5) * bl; FX.inlay(f, hypot(xb, tt - cum[3]) - 0.018, 0.004, 0.7);
      FX.inlay(f, abs(tt - cum[5] - 0.02), 0.01, 0.6);
    } }));
  }
  // ---------------------------------------------------------------- the roof: brim and lower hat (6 turns), the bent top, and its boarded underside
  { const seg = 6, span = 2 * PI / seg, Rref = max(...ROOF.map(p => p[0])), S = span * Rref;
    const cum = [0]; for (let i = 1; i < ROOF.length; i++) cum.push(cum[i - 1] + hypot(ROOF[i][0] - ROOF[i - 1][0], ROOF[i][1] - ROOF[i - 1][1]));
    const rAt = t => { let i = 1; while (i < cum.length - 1 && cum[i] < t) i++; const u = (t - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return ROOF[i - 1][0] + (ROOF[i][0] - ROOF[i - 1][0]) * u; };
    L.push(...lathe({ profile: ROOF, seg, nu: 8, nv: 18, id: 'rf', tag: 'roof', dens: 0.7, pal: 1, place: MR, field: slateF(50, rAt, span, S, { under: cum[1], gold: cum[2] + 0.04, moss: 0.6 }) }));
  }
  { const T = TIP.L, r0 = TIP.r0, S = 2 * PI * r0, N = TIPC.length - 1, d = TIP.dir, A = [-d[2], 0, d[0]];
    const cAt = u => { const x = u * N, i = min(N - 1, floor(x)), w = x - i, p = TIPC[i], q = TIPC[i + 1]; return [p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w, p[2] + (q[2] - p[2]) * w]; };
    const P = (s, t) => { const u = min(1, max(0, t / T)), c = cAt(u), a = tipAng(u), Tn = [d[0] * sin(a), cos(a), d[2] * sin(a)];
      const B = [A[1] * Tn[2] - A[2] * Tn[1], A[2] * Tn[0] - A[0] * Tn[2], A[0] * Tn[1] - A[1] * Tn[0]], ph = s / S * 2 * PI, r = tipR(u);
      return [c[0] + r * (sin(ph) * A[0] + cos(ph) * B[0]), c[1] + r * (sin(ph) * A[1] + cos(ph) * B[1]), c[2] + r * (sin(ph) * A[2] + cos(ph) * B[2])]; };
    L.push(...strip({ id: 'tip', tag: 'roof', S, T, nu: 28, nv: 30, P, place: MR, dens: 0.5, pal: 1, edges: { s0: 'seam', s1: 'seam', t0: 'inner', t1: 'edge' }, field: slateF(60, t => tipR(min(1, max(0, t / T))), 2 * PI, S, { moss: 0.35, ch: 0.17, sw: 0.24 }) }));
  }
  { const lf = (f, ctx) => { FX.stone(f, ctx, { seed: 210, ...woodO, grain: 0.7 }); const bw = 0.16, q = ctx.t / bw; FX.engrave(f, abs(q - round(q)) * bw, 0.005, 0.002, 0, 0.6); };
    const li = latheIn('lin', 'lining', LIN, 8, lf, { dens: 0.32, pal: 3, nu: 4 }); li.inst = li.inst.map(m => MR.clone().multiply(m)); L.push(li);
    const top = LIN[LIN.length - 1];
    L.push(poly({ id: 'linD', tag: 'lining', outer: ccw(circ(top[0] + 0.02, 24)), frame: { o: [0, top[1], 0], U: [1, 0, 0], V: [0, 0, 1] }, field: (f, ctx) => { FX.stone(f, ctx, { seed: 211, ...woodO }); FX.inlay(f, abs(FX.starD(ctx.s, ctx.t, 0.9, 0.4, 10, 0)), 0.02, 1.0); FX.inlay(f, abs(hypot(ctx.s, ctx.t) - 1.05), 0.016, 0.8); }, sub: 1, dens: 0.4, pal: 3, inst: [MR] }));
  }

  // ---------------------------------------------------------------- the front door's portal (round arch, rose voussoirs, the gold star keystone)
  { const D = DOOR, outer = archPts(D.wo, 0, D.so, 24), hole = archPts(D.w, 0, D.spring, 24);
    const rIn = D.w / 2, rOut = D.wo / 2;
    const front = (f, ctx) => {
      const { s: x, t: y } = ctx; FX.stone(f, ctx, { seed: 70, ...stoneO, tone: 0.62, moss: 0.6, margin: 0.015 });
      const r = hypot(x, y - D.spring), a = atan2(x, y - D.spring);
      if (y > D.spring - 0.02) {
        const nv = 9, k = round((a / PI + 0.5) * nv), da = (a / PI + 0.5) * nv - k; FX.joint(f, abs(da) * PI / nv * r, 0.006, 0.7, ctx.p);
        FX.inlay(f, abs(r - (rIn + 0.08)), 0.011, 0.8); FX.inlay(f, abs(r - (rOut - 0.08)), 0.011, 0.6);
        const ca = ((floor((a / PI + 0.5) * nv) + 0.5) / nv - 0.5) * PI, cx = sin(ca) * (rIn + rOut) / 2, cy = D.spring + cos(ca) * (rIn + rOut) / 2;
        const rd = hypot(x - cx, y - cy), ra = atan2(x - cx, y - cy), petal = rd - 0.085 * (0.75 + 0.25 * cos(5 * ra));
        if (floor((a / PI + 0.5) * nv) % 2 === 0) { FX.relief(f, petal, 0.004); FX.engrave(f, abs(rd - 0.035), 0.004, 0.0015, 0.5); FX.engrave(f, abs(petal), 0.004, 0.0015, 0.2); }
        else FX.carve(f, FX.starD(x - cx, y - cy, 0.08, 0.035, 10, 0), 0.003, 0.4, 0.6);
      } else {
        FX.joint(f, abs(y - round(y / 0.44) * 0.44), 0.006, 0.8, ctx.p);
        const xc = (abs(x) - (rIn + rOut) / 2), vine = abs(xc - 0.07 * sin(y * 6.5)); FX.engrave(f, vine, 0.006, 0.0018, 0.2);
        const lk = round(y / 0.32), ly = y - lk * 0.32, lx = xc - 0.07 * sin(lk * 0.32 * 6.5) - (lk % 2 ? 0.07 : -0.07);
        FX.relief(f, hypot(lx * 1.4, ly) - 0.045, 0.003);
        grounded(0, 0.35, 3)(f, ctx);
      }
      FX.inlay(f, abs(archD(x, y, D.wo, 0, D.so) + 0.035), 0.012, 0.6);
    };
    L.push(...slab({ outline: outer, holes: [hole], z0: D.z0, z1: D.z1, smooth: true, sub: 1, id: 'door', tag: 'door', dens: 1.15, sideDens: 0.8, place: MS[0], front,
      side: (f, ctx) => { FX.stone(f, ctx, { seed: 74, ...stoneO, tone: 0.5, moss: 0.6 }); FX.inlay(f, abs(ctx.t - (D.z1 - D.z0) + 0.03), 0.008, 0.5); } }));
    const ky = D.so + rOut - 0.1, kp = [[-0.36, ky - 0.12], [0.36, ky - 0.12], [0.3, ky + 0.62], [-0.3, ky + 0.62]];
    L.push(...slab({ outline: kp, z0: D.z1 - 0.3, z1: D.z1 + 0.08, back: false, id: 'key', tag: 'door', dens: 1.5, place: MS[0],
      front: (f, ctx) => { FX.stone(f, ctx, { seed: 77, ...stoneO, tone: 0.64, moss: 0.4, margin: 0.02 }); const cy = ky + 0.27;
        const sd = FX.starD(ctx.s, ctx.t - cy, 0.24, 0.12, 10, 0); FX.carve(f, sd + 0.012, 0.003, 0.3, 0); FX.inlay(f, abs(sd), 0.02, 1.2);
        FX.carve(f, heartD(ctx.s, ctx.t - cy - 0.01, 0.09), 0.003, 0.4, 1.4); },
      side: plain(78, { ...stoneO, tone: 0.55 }) }));
  }
  // ---------------------------------------------------------------- arched stone frames over the windows and the balcony doors
  const FT = { W: { wo: 1.5, so: 1.45, wh: 1.0, sh: 1.45, sill: true }, T: { wo: 1.62, so: 1.85, wh: 1.1, sh: 1.85, sill: false } };
  const frameM = o => { const O = OP[o.kind]; return MS[o.k].clone().multiply(rotY(o.a * DEG)).multiply(at(0, O.y0, Rof(o.k, O.y0) - 0.02)).multiply(rotX(-Math.atan(slope(o.k)))); };
  for (const ty of ['W', 'T']) {
    const T = FT[ty], outer = archPts(T.wo, 0, T.so, 12), hole = archPts(T.wh, 0, T.sh, 12), rOut = T.wo / 2;
    const front = (f, ctx) => {
      const { s: x, t: y } = ctx; FX.stone(f, ctx, { seed: 80, ...stoneO, tone: 0.64, moss: 0.5, margin: 0.012 });
      const dIn = archD(x, y, T.wh, 0, T.sh), dOut = archD(x, y, T.wo, 0, T.so);
      FX.inlay(f, abs(dIn - 0.045), 0.008, 0.7); FX.engrave(f, abs(dOut + 0.04), 0.005, 0.0014, 0.3);
      if (y > T.sh) { const a = atan2(x, y - T.sh), nv = 5, q = (a / PI + 0.5) * nv; FX.joint(f, abs(q - round(q)) * PI / nv * hypot(x, y - T.sh), 0.005, 0.6, ctx.p); }
      else FX.joint(f, abs(y - round(y / 0.5) * 0.5), 0.005, 0.6, ctx.p);
      FX.inlay(f, abs(FX.starD(x, y - (T.so + rOut * 0.78), 0.07, 0.03, 10, 0)), 0.006, 1.0);
    };
    const list = slab({ outline: outer, holes: [hole], z0: -0.14, z1: 0.18, smooth: true, sub: 1, id: 'wf' + ty, tag: 'window', dens: 1.2, sideDens: 0.8, front,
      side: (f, ctx) => { FX.stone(f, ctx, { seed: 84, ...stoneO, tone: 0.5, moss: 0.5 }); } });
    if (T.sill) list.push(...slab({ outline: [[-T.wo / 2 - 0.08, -0.12], [T.wo / 2 + 0.08, -0.12], [T.wo / 2 + 0.08, 0.02], [-T.wo / 2 - 0.08, 0.02]], z0: -0.14, z1: 0.26, back: false, sub: 1, id: 'ws' + ty, tag: 'window', dens: 1.1,
      front: all(plain(86, { ...stoneO, tone: 0.58 }), goldLine(0.07, 0.008, 0.5)) }));
    L.push(...copies(list, OPEN.filter(o => (ty === 'W') === (o.kind === 'W') && o.kind !== 'D').map(frameM)));
  }
  // ---------------------------------------------------------------- balconies: corbelled bowls, a flagged floor, a stone parapet
  { const s = 1.22, prof = [[0.02, -1.15], [0.22, -1.05], [0.5, -0.82], [0.78, -0.5], [0.95, -0.24], [1.0, -0.13], [1.05, -0.1], [1.06, 0.0]].map(([r, y]) => [r * s, y * s + 0.03]);
    const cum = [0]; for (let i = 1; i < prof.length; i++) cum.push(cum[i - 1] + hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const list = lathe({ profile: prof, seg: 8, nu: 4, id: 'bc', tag: 'balcony', dens: 0.9, field: (f, ctx) => {
      FX.stone(f, ctx, { seed: 90, ...stoneO, tone: 0.56, moss: 0.8 }); const t = ctx.t;
      for (const c of [0.42, 0.85, 1.28]) FX.joint(f, abs(t - c), 0.006, 0.8, ctx.p);
      FX.inlay(f, abs(t - (cum[6] - 0.02)), 0.01, 0.7); moonBand(cum[4] + 0.02, 0.14, 7, 0.18)(f, ctx);
    } });
    list[0].inst = [0, 1, 2, 6, 7].map(i => list[0].inst[i]);
    list.push(poly({ id: 'bfl', tag: 'balcony', outer: ccw(Array.from({ length: 29 }, (_, i) => { const b = (-102 + 204 * i / 28) * DEG; return [BR * sin(b), -BR * cos(b)]; })), frame: { o: [0, 0, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: flagF(92, { rose: true, k: 2.4 }), sub: 1, dens: 0.8 }));
    const pr = BR - 0.08, b0 = -100 * DEG, b1 = 100 * DEG, pc = u => { const b = b0 + (b1 - b0) * u; return [pr * sin(b), pr * cos(b)]; };
    list.push(...wallAlong('bp', 'balcony', pc, pr * (b1 - b0), K(0), K(1.02), 0.15, (f, ctx) => { FX.stone(f, ctx, { seed: 93, ...stoneO, tone: 0.6, moss: 0.6, margin: 0.01 }); const h = ctx.p[1];
      FX.joint(f, abs(h - 0.5), 0.005, 0.7, ctx.p); FX.inlay(f, abs(h - 0.9), 0.01, 0.6);
      const a = atan2(ctx.p[0], ctx.p[2]) * pr, q = a / 0.32, dq = (q - round(q)) * 0.32; if (h > 0.55 && h < 0.85) FX.carve(f, hypot(dq, h - 0.7) - 0.09 * (0.75 + 0.25 * cos(5 * atan2(dq, h - 0.7))), 0.006, 0.6, 0.35); },
      { dens: 0.6, du: 0.3 }));
    L.push(...copies(list, BALC.map(balM)));
  }
  // ---------------------------------------------------------------- the greenhouse: a deep corbel, a flagged floor and a ring of stone planters under the glass
  { const G = GREEN, prof = [[0.03, -1.9], [0.2, -1.75], [0.36, -1.4], [0.5, -0.9], [0.66, -0.45], [0.86, -0.15], [0.98, -0.04], [1.0, 0.0]].map(([r, y]) => [r * 1.34, y * 1.25 + 0.03]);
    const list = lathe({ profile: prof, seg: 4, nu: 7, id: 'gc', tag: 'green', dens: 0.85, field: (f, ctx) => {
      FX.stone(f, ctx, { seed: 95, ...stoneO, tone: 0.58, moss: 0.8 }); const t = ctx.t;
      for (const c of [0.6, 1.2, 1.8]) FX.joint(f, abs(t - c), 0.006, 0.8, ctx.p);
      FX.runes(f, ctx.s, t, 2.0, 0.12, 9, 0.08); FX.inlay(f, abs(t - 2.38), 0.012, 0.8); FX.inlay(f, abs(t - 2.2), 0.008, 0.6);
    } });
    const fr = sqrt(G.r * G.r - G.hc * G.hc) + 0.02;
    list.push(poly({ id: 'gfl', tag: 'green', outer: ccw(circ(fr, 36)), frame: { o: [0, 0, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: flagF(96, { rose: true, k: 2.6 }), sub: 1, dens: 0.8 }));
    const pr = fr - 0.12, b0 = -132 * DEG, b1 = 132 * DEG, pc = u => { const b = b0 + (b1 - b0) * u; return [pr * sin(b), pr * cos(b)]; };
    const soil = (f, ctx) => { FX.stone(f, ctx, { seed: 97, tone: 0.18, var: 0.6, grain: 0.8, rough: 0.0012, pits: 60, margin: 0, cracks: 0, wear: 0, moss: 0.9, veins: 0 }); f.moss = max(f.moss, 0.5 * sst(0.0, 0.5, FX.fbm(ctx.p[0] * 9, 0, ctx.p[2] * 9, 3))); };
    list.push(...wallAlong('gp', 'green', pc, pr * (b1 - b0), K(0), K(0.78), 0.22, (f, ctx) => { FX.stone(f, ctx, { seed: 98, ...stoneO, tone: 0.6, moss: 0.7 }); FX.inlay(f, abs(ctx.p[1] - 0.7), 0.01, 0.6); moonBand(0.3, 0.16, 5, 0.22)(f, { ...ctx, t: ctx.p[1], s: atan2(ctx.p[0], ctx.p[2]) * pr }); },
      { dens: 0.6, du: 0.3, top: soil, topPal: 2 }));
    L.push(...copies(list, [greenM()]));
  }
  return L;
}
// a band of runes along a parapet's face (by height)
function runeRingStrip(f, ctx) { const h = ctx.p[1]; if (h > 0.6 && h < 0.82) FX.runes(f, ctx.s, h, 0.62, 0.18, 3, 0.13); }

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 3.0, HI_STEP = 0.02;
const M16 = m => m.elements.map(v => +v.toFixed(5));
const HTOP = (() => { const p = TIPC[TIPC.length - 1]; return new THREE.Vector3(...p).applyMatrix4(MR); })();
export const META = {
  RI, RISE, DTH, NT, FL, TR, WELL: { ...WELL, ts: [0, 1, 2].map(thS), te: [0, 1, 2].map(thE) },
  plinth: { y1: PL.y1, y2: PL.y2, RA: PL.RA, RB: PL.RB },
  storeys: ST.map((s, k) => ({ m: M16(MS[k]), h: s.h, R0: s.R0, R1: s.R1, sh: s.sh, prof: Array.from({ length: 9 }, (_, i) => +Rof(k, s.h * i / 8).toFixed(4)) })),
  roof: { m: M16(MR), prof: ROOF, lin: LIN, tip: TIPC.filter((_, i) => i % 10 === 0), tipEnd: TIPC[TIPC.length - 1], tipR: Array.from({ length: 21 }, (_, i) => +tipR(i / 20).toFixed(4)), top: [HTOP.x, HTOP.y, HTOP.z] },
  open: OPEN.map(o => ({ ...o, ...OP[o.kind], R: Rof(o.k, OP[o.kind].y0), slope: slope(o.k) })),
  balc: BALC.map(b => ({ m: M16(balM(b)), k: b[0], a: b[1], R: BR })),
  green: { m: M16(greenM()), r: GREEN.r, hc: GREEN.hc, a: GREEN.a, D: GD() },
  door: { m: M16(MS[0]), ...DOOR },
};
