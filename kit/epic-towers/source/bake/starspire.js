// T02 · The Star-Reader's Spire (Frostcrown Peaks, wondrous). Pass 2: a real building you can walk into.
// A slender ten-sided frost-wizard's spire of pale blue-white stone, about 31 m to the armillary's star, on three
// ten-sided steps. Hollow walls 0.7 m thick at the foot thinning to 0.45 m at the observatory, every window and door a
// real hole with a stone reveal. Five floors 4.6 m apart (frost kitchen, library, bedchamber, scrying room,
// observatory) joined by one stone spiral stair round an oak-cored newel at the back of the tower: 21 risers of
// 0.219 m and 1.5 turns a floor, its own helical stone parapet with a glowing rune band, a stairwell hole in every
// floor with a stone guard ring round it, landings that open to the side of each room. Over the observatory the
// slate dome, its inside painted as the night sky. A pierced stone parapet round the balcony.
// The armillary, telescope, glass, doors, furniture and all the magic are in the dressing (altars/starspire.js).
import { FX, nBlock, plain, all, goldStar, moonBand, runeBand, goldLine, cutLine, grounded, face, strip, slab, box, lathe,
  at, rotY, DEG, ap, hs, ngonPts, IDENT, ringFace, sc } from './shapes.js';
const { abs, hypot, max, min, sin, cos, atan2, PI, floor, round, sqrt } = Math;
const sst = FX.sst, N = 10, TAU = PI * 2, C18 = cos(PI / N);

// ------------------------------------------------------------------ the plan (metres)
const FH = 4.6, LV = [0.66, 5.26, 9.86, 14.46, 19.06], SLAB = 0.3;   // floor-to-floor, walking levels of the five floors
// the stair: newel at (0, zc), treads from rn to ro, its parapet ro..rp, the floor holes at rp, the guard rings rp..rg
const ST = { zc: -0.85, rn: 0.12, ro: 1.15, rp: 1.22, rg: 1.3, T: 0.25, risers: 21, land: 50 * DEG, th0: -65 * DEG, turn: 540 * DEG };
ST.rise = FH / ST.risers; ST.D = (ST.turn - ST.land) / (ST.risers - 1);   // 0.219 m, 24.5 degrees a tread
ST.start = k => ST.th0 + k * ST.turn;                                       // angle where flight k (from floor k) starts
export const B = {
  steps: [{ R: 5.55, y0: -0.25, y1: 0.22 }, { R: 4.95, y0: 0.22, y1: 0.44 }, { R: 4.35, y0: 0.44, y1: 0.66 }],
  // storeys: outer corner radius, wall thickness, outer face from y0 to y1 (the string course or corbel above it),
  // windows (w wide, springs sp above the sill, apex hA above the sill, sill tb above the floor) on faces `wins`
  storeys: [
    { R: 3.5, wall: 0.7, y0: LV[0], y1: LV[1] - SLAB, win: { w: 0.56, sp: 1.75, hA: 2.3, tb: 1.0 }, wins: [1, 3, 7, 9], door: { w: 1.5, sp: 2.35, hA: 3.3 } },
    { R: 3.3, wall: 0.6, y0: LV[1], y1: LV[2] - SLAB, win: { w: 0.74, sp: 2.0, hA: 2.65, tb: 0.9 }, wins: [0, 2, 4, 6, 8] },
    { R: 3.1, wall: 0.55, y0: LV[2], y1: LV[3] - SLAB, win: { w: 0.72, sp: 1.95, hA: 2.6, tb: 0.9 }, wins: [1, 3, 5, 7, 9] },
    { R: 2.9, wall: 0.5, y0: LV[3], y1: LV[4] - 1.0, ceil: LV[4] - SLAB, win: { w: 0.64, sp: 1.85, hA: 2.4, tb: 0.85 }, wins: [0, 2, 4, 6, 8] },
  ],
  ledges: [{ R: 3.72, y0: LV[1] - SLAB, y1: LV[1] }, { R: 3.52, y0: LV[2] - SLAB, y1: LV[2] }, { R: 3.32, y0: LV[3] - SLAB, y1: LV[3] }],
  corbel: { R0: 2.9, R1: 3.85, y0: LV[4] - 1.0, y1: LV[4] - SLAB },
  balcony: { R: 4.05, y0: LV[4] - SLAB, y1: LV[4] },
  drum: { R: 2.75, wall: 0.45, y0: LV[4], y1: 22.16, win: { w: 0.5, sp: 1.05, hA: 1.5, tb: 0.95 }, wins: [1, 2, 3, 4, 5, 6, 7, 8, 9], door: { w: 1.1, sp: 1.75, hA: 2.45 } },
  cornice: { R: 3.0, y0: 22.16, y1: 22.46 },
  dome: { r0: 2.62, y0: 22.46, r1: 0.42, y1: 25.4 }, domeIn: { r0: 2.1, y0: 22.46, r1: 0.3, y1: 25.05 },
  ped: { R: 0.5, y0: 25.15, y1: 26.0 }, pedCap: { R: 0.66, y0: 26.0, y1: 26.2 },
  portal: { w: 2.5, h: 3.7, gable: 4.28, z0: -0.38, z1: 0.62 },
  par: { h: 1.0, d: 0.16 },
};
for (const S of [...B.storeys, B.drum]) { S.a = ap(S.R, N); S.h = hs(S.R, N); S.aIn = S.a - S.wall; S.RIn = S.aIn / C18; S.hIn = hs(S.RIn, N); }

// ------------------------------------------------------------------ outlines
// a pointed (lancet) arch outline, counter-clockwise, w wide, springing at sp, apex at hA, bottom on t = 0; centred on s = 0.
function lancet(w, sp, hA, step = 0.12) {
  const r = (w * w / 4 + (hA - sp) ** 2) / w, cx = w / 2 - r, th = atan2(hA - sp, -cx), pts = [];
  const seg = (a, b, n) => { for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  const nB = max(2, round(w / step)), nS = max(1, round(sp / step)), nA = max(4, round(r * th / step));
  seg([-w / 2, 0], [w / 2, 0], nB); seg([w / 2, 0], [w / 2, sp], nS);
  for (let i = 0; i < nA; i++) { const a = th * i / nA; pts.push([cx + r * cos(a), sp + r * sin(a)]); }
  for (let i = 0; i < nA; i++) { const a = th * (1 - i / nA); pts.push([-cx - r * cos(a), sp + r * sin(a)]); }
  seg([-w / 2, sp], [-w / 2, 0], nS);
  return pts;
}
const shift = (pts, ds, dt) => pts.map(([s, t]) => [s + ds, t + dt]);
const rots = ks => ks.map(k => rotY(k * 36 * DEG));
const copies = (list, mats) => { for (const c of list) c.inst = mats.flatMap(m => c.inst.map(i => m.clone().multiply(i))); return list; };
const area = P => { let A = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; } return A / 2; };
const ccw = P => (area(P) < 0 ? P.slice().reverse() : P);
const ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
// a door cut from the foot of a W x H face (centred at s = W / 2): the face's outline going round the opening
function doorFace(W, H, D) {
  const h = W / 2, door = lancet(D.w, D.sp, D.hA, 0.1).map(([s, t]) => [s + h, t]);
  const k0 = door.findIndex(([s, t]) => abs(t) < 1e-9 && abs(s - (h + D.w / 2)) < 1e-6), dl = [];
  for (let i = 0; i < door.length; i++) { const p = door[(k0 + i) % door.length]; if (p[1] > 1e-9 || i === 0) dl.push(p); }
  dl.push([h - D.w / 2, 0]);
  return { outer: [[0, 0], ...dl.reverse(), [W, 0], [W, H], [0, H]], open: dl.slice().reverse() };
}

// ------------------------------------------------------------------ carving helpers
function rime(f, ctx, amt, seed = 1) {
  if (amt <= 0) return;
  const [x, y, z] = ctx.p, n = FX.fbm(x * 3.1 + seed, y * 3.1, z * 3.1, 3) + 0.4 * FX.fbm(x * 13, y * 13 + seed, z * 13, 2);
  const m = amt * sst(0.05, 0.45, n + amt * 0.3); f.moss = max(f.moss, m); f.tone += 0.12 * m;
  const fern = FX.ridge(x * 9 + seed, y * 9 + 0.6 * FX.fbm(x * 2, y * 2, z * 2, 2), z * 9, 0.02); if (fern > 0) { f.d += 0.0008 * fern * amt; f.moss = max(f.moss, fern * amt); f.glow = max(f.glow, 0.2 * fern * amt); }
}
const upN = ctx => { const c = ctx.c; return c.frame ? c.frame.N[1] : c.Nat(ctx.s, ctx.t)[1]; };
const snowUp = (k = 1, seed = 3) => (f, ctx) => { const u = upN(ctx); if (u > 0.2) rime(f, ctx, k * sst(0.2, 0.7, u), seed); };
function constellation(f, s, t, pts, sz = 0.03, glow = 0.9) {
  for (let i = 0; i < pts.length; i++) {
    const [px, py, big] = pts[i]; FX.carve(f, FX.starD(s - px, t - py, sz * (big ? 1.5 : 1), sz * 0.42 * (big ? 1.5 : 1), 5, 0.2 * i), 0.0022, 0.45, glow);
    if (i) { const [qx, qy] = pts[i - 1]; FX.engrave(f, FX.segD(s, t, qx, qy, px, py), 0.004, 0.0009, glow * 0.6, 0.3); }
  }
}
const CONS = [
  [[-0.22, 0.0, 1], [-0.08, 0.12], [0.06, 0.06], [0.2, 0.2, 1], [0.12, 0.36]],
  [[-0.2, 0.3], [-0.1, 0.16, 1], [0.02, 0.2], [0.14, 0.04], [0.24, -0.04, 1]],
  [[-0.24, 0.1], [-0.12, 0.0], [0.0, 0.12, 1], [0.12, 0.0], [0.24, 0.1]],
];

// ------------------------------------------------------------------ outside walls
function wallField(seed, W, H, holes, v, o = {}) {
  const cs = W / 2;
  return (f, ctx) => {
    const { s, t } = ctx;
    plain(seed + v, { tone: 0.56, var: 0.55, pits: 40, course: 0.44, cuts: 0.58, cracks: 0.45, tool: { a: 0.9 + v * 0.6, pitch: 0.012, depth: 0.0007 }, moss: 1, margin: 0.028 })(f, ctx);
    const ec = min(s, W - s); FX.engrave(f, abs(ec - 0.11), 0.005, 0.0012, 0, 0.35);
    for (const hole of holes) {
      const d = FX.polyD(s, t, hole.pts);
      if (d < 0.36) {
        FX.relief(f, abs(d - 0.07) - 0.055, 0.004); FX.engrave(f, abs(d - 0.145), 0.008, 0.0018, 0, 0.5);
        FX.inlay(f, abs(d - 0.2), 0.012, 0.75);
        if (t > hole.tb + hole.sp) FX.runes(f, (atan2(t - hole.tb - hole.sp, s - cs) * 0.7), d, 0.24, 0.07, seed + 3 + v, 0.055);
        if (abs(t - hole.tb) < 0.05 && d < 0.12) rime(f, ctx, 0.9, seed);
      }
      const sy = hole.tb + hole.hA + 0.42;
      if (!o.noStar && sy + 0.2 < H - 0.42) goldStar(cs, sy, 0.15, 0.09, { w: 0.015, ring: true, glow: 0.9 })(f, ctx);
    }
    if (o.blank) { goldStar(cs, H * 0.5, 0.36, 0.2, { w: 0.02, ring: true, glow: 1 })(f, ctx); const c = CONS[(seed + v) % 3]; constellation(f, s - cs, t - H * 0.5 + 1.25, c, 0.028, 0.9); constellation(f, s - cs, t - H * 0.5 - 1.15, CONS[(seed + v + 1) % 3], 0.028, 0.9); }
    moonBand(H - 0.4, 0.22, seed + v, 0.3)(f, ctx);
    if (!o.noRunes) runeBand(0.3, 0.075, seed + 5 + v)(f, ctx);
    FX.inlay(f, abs(t - 0.14), 0.012, 0.6);
    if (v === 1 && !o.noCons && !o.blank) { const c = CONS[seed % 3], cy = H * 0.5 + 0.2; constellation(f, s - cs * 0.5 + 0.02, t - cy, c.map(([x, y, b]) => [x * 0.55, y, b]), 0.025, 0.85); }
    rime(f, ctx, 0.7 * sst(0.3, 0.0, t) + 0.35 * sst(H - 0.25, H, t) + 0.08, seed + 11 + v);
  };
}
// inside walls: dressed ashlar, a silver rune line at chair height, a moon frieze under the ceiling, frames round windows
function innerField(seed, W, H, holes, o = {}) {
  const cs = W / 2;
  return (f, ctx) => {
    const { s, t } = ctx;
    plain(seed, { tone: 0.6, var: 0.45, pits: 30, course: 0.4, cuts: 0.55, cracks: 0.3, tool: { a: 1.2, pitch: 0.012, depth: 0.0006 }, moss: 0.25, margin: 0.02, wear: 0.5 })(f, ctx);
    FX.engrave(f, abs(min(s, W - s) - 0.06), 0.005, 0.0012, 0, 0.4);
    for (const hole of holes) {
      const d = FX.polyD(s, t, hole.pts);
      if (d < 0.3) { FX.relief(f, abs(d - 0.06) - 0.045, 0.003); FX.inlay(f, abs(d - 0.15), 0.01, 0.9); }
    }
    runeBand(0.95, 0.07, seed + 2)(f, ctx); FX.inlay(f, abs(t - 0.9), 0.008, 0.9); FX.inlay(f, abs(t - 1.06), 0.008, 0.9);
    if (H > 2.5) moonBand(H - 0.34, 0.2, seed + 1, 0.3)(f, ctx);
    if (o.blank && H > 3) goldStar(cs, H - 0.95, 0.2, 0.12, { w: 0.014, ring: true, glow: 1 })(f, ctx);
    if (o.soot) { const k = sst(1.6, 0.4, abs(s - cs)) * sst(0.8, 2.6, t); f.tone -= 0.3 * k; f.ink *= 1 - 0.4 * k; }
    f.moss *= 0.3;
  };
}
// the wall of one storey: outside faces (window, blank, door), inside faces, window reveals through the wall, sills.
function storeyCharts(L, idp, S, seed, o = {}) {
  const H = S.y1 - S.y0, W = 2 * S.h, rect = [[0, 0], [W, 0], [W, H], [0, H]], edges = ['inner', 'edge', 'inner', 'edge'];
  const fr = { o: [-S.h, S.y0, S.a], U: [1, 0, 0], V: [0, 1, 0] };
  const win = S.win, wpts = shift(lancet(win.w, win.sp, win.hA), S.h, win.tb);
  const wk = S.wins.filter(k => !(o.door && k === 0)), bk = ALL.filter(k => !S.wins.includes(k) && !(o.door && k === 0));
  // outside: window faces in two carved variants, blank faces with a great star
  for (let v = 0; v < 2; v++) { const kv = wk.filter((k, i) => i % 2 === v); if (kv.length) L.push(...face({ id: idp + 'W' + v, tag: 'wall', outer: rect, edges, holes: [wpts], holeEdges: 'edge', frame: fr, field: wallField(seed, W, H, [{ pts: wpts, ...win }], v, o), sub: 0, dens: o.dens ?? 1, inst: rots(kv) })); }
  if (bk.length) L.push(...face({ id: idp + 'B', tag: 'wall', outer: rect, edges, frame: fr, field: wallField(seed + 3, W, H, [], 0, { ...o, blank: true }), sub: 0, dens: (o.dens ?? 1) * 0.85, inst: rots(bk) }));
  // inside: faces of the inner decagon, from this floor up to the ceiling
  const Hi = (S.ceil ?? S.y1) - S.y0 + (o.extraIn || 0), Wi = 2 * S.hIn, frI = { o: [S.hIn, S.y0, S.aIn], U: [-1, 0, 0], V: [0, 1, 0] };
  const rectI = [[0, 0], [Wi, 0], [Wi, Hi], [0, Hi]], wptsI = shift(lancet(win.w, win.sp, win.hA), S.hIn, win.tb);
  L.push(...face({ id: idp + 'IW', tag: 'inwall', outer: rectI, edges: ['inner', 'inner', 'inner', 'inner'], holes: [wptsI], holeEdges: 'edge', frame: frI, field: innerField(seed + 50, Wi, Hi, [{ pts: wptsI }]), sub: 0, dens: 0.42, pal: 3, inst: rots(wk) }));
  if (bk.length) L.push(...face({ id: idp + 'IB', tag: 'inwall', outer: rectI, edges: ['inner', 'inner', 'inner', 'inner'], frame: frI, field: innerField(seed + 51, Wi, Hi, [], { blank: true, soot: o.soot }), sub: 0, dens: 0.38, pal: 3, inst: rots(bk) }));
  // the reveal of every window, straight through the wall
  L.push(...reveal(idp + 'R', wpts, fr, S.wall, seed, rots(wk), o.dens));
  return { W, H, Wi, Hi, wk, bk, wpts };
}
// a strip following a hole outline (counter-clockwise, in the face's s, t) straight into the wall, depth D
function reveal(id, pts, frame, D, seed, inst, dens = 1, open = false) {
  const n = open ? pts.length - 1 : pts.length; let S = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; S += hypot(q[0] - p[0], q[1] - p[1]); }
  const P = (s, t) => { const u = min(n - 1e-6, max(0, s / S * n)), i = floor(u), fr = u - i, p = pts[i], q = pts[(i + 1) % pts.length], x = p[0] + (q[0] - p[0]) * fr, y = p[1] + (q[1] - p[1]) * fr;
    return [frame.o[0] + x, frame.o[1] + y, frame.o[2] - t]; };
  const field = (f, ctx) => {
    plain(seed + 40, { tone: 0.52, var: 0.5, pits: 30, margin: 0.02, cracks: 0.3, moss: 1, wear: 0.6 })(f, ctx);
    FX.joint(f, abs(ctx.s - round(ctx.s / 0.32) * 0.32), 0.004, 0.5, ctx.p);
    if (ctx.t < D * 0.55) snowUp(1.0, seed)(f, ctx); else f.moss *= 0.2;
    FX.inlay(f, abs(ctx.t - D * 0.5), 0.008, 0.5);
  };
  return strip({ id, tag: 'reveal', S, T: D, nu: n, nv: 1, P, field, edges: { s0: open ? 'edge' : 'seam', s1: open ? 'edge' : 'seam', t0: 'edge', t1: 'edge' }, dens: dens * 0.7, inst });
}
// a vertical band of stone along a path in plan ([[x, z], ...]), from yb(i, u) to yt(i, u); faces the side `toward`
// (a test point in plan that the first segment's face should look toward)
function band(id, pts, y0, y1, o = {}) {
  const n = pts.length - 1; let S = 0; const cum = [0]; for (let i = 0; i < n; i++) { S += hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); cum.push(S); }
  const T = 1, P = (s, t) => { let i = 0; while (i < n - 1 && cum[i + 1] < s) i++; const fr = min(1, max(0, (s - cum[i]) / ((cum[i + 1] - cum[i]) || 1))), x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * fr, z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * fr;
    const a = typeof y0 === 'function' ? y0(s / S) : y0, b = typeof y1 === 'function' ? y1(s / S) : y1; return [x, a + (b - a) * t, z]; };
  // which way does it face? dP/ds x dP/dt at the start
  const p0 = P(0, 0.5), p1 = P(min(S, 0.05), 0.5), tg = [p1[0] - p0[0], p1[2] - p0[2]], nrm = [-tg[1], tg[0]];   // (tx, tz) x up -> (-tz, tx)
  const flip = o.toward ? (nrm[0] * (o.toward[0] - p0[0]) + nrm[1] * (o.toward[1] - p0[2]) < 0) : false;
  // the strip's t is a 0..1 fraction; give the field metres
  const Hm = (typeof y1 === 'function' ? y1(0.5) : y1) - (typeof y0 === 'function' ? y0(0.5) : y0);
  const field = o.field ? (f, ctx) => o.field(f, { ...ctx, t: ctx.t * Hm }) : undefined;
  return strip({ id, tag: o.tag || 'stone', S, T, nu: o.nu || n, nv: o.nv || 1, P, flip, field, edges: o.edges || { s0: 'edge', s1: 'edge', t0: 'inner', t1: 'edge' }, dens: o.dens ?? 0.5, pal: o.pal || 0, inst: o.inst, place: o.place });
}
const arcPts = (r, a0, a1, n, zc = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [r * sin(a), zc + r * cos(a)]; });

// ------------------------------------------------------------------ floors
function flags(seed, o = {}) {      // flagstones, worn, a rune circle where asked
  return (f, ctx) => {
    plain(seed, { tone: 0.58, var: 0.6, pits: 30, cracks: 0.4, moss: 0.4, wear: 0.4, tool: { a: 0.3, pitch: 0.012, depth: 0.0005 } })(f, ctx);
    const [x, , z] = ctx.p, cell = 0.62, row = floor(z / cell), off = (row % 2) * 0.31 + 0.13 * FX.noise(row * 3.1, 1, seed);
    FX.joint(f, min(abs(z - round(z / cell) * cell), abs(x + off - round((x + off) / 0.78) * 0.78)), 0.004, 0.3, ctx.p);
    if (o.circle) { const [cx, cz, R] = o.circle, d = hypot(x - cx, z - cz);
      FX.inlay(f, abs(d - R), 0.02, 1); FX.inlay(f, abs(d - R * 0.82), 0.012, 1); FX.runes(f, atan2(x - cx, z - cz) * R * 0.91, d, R * 0.84, R * 0.14, seed + 5, R * 0.1);
      goldStar(0, 0, R * 0.6, R * 0.25, { w: 0.02, glow: 1 })(f, { ...ctx, s: x - cx, t: z - cz }); }
    if (o.star) { const [cx, cz, R] = o.star; goldStar(0, 0, R, R * 0.45, { w: 0.02, glow: 0.8, ring: true })(f, { ...ctx, s: x - cx, t: z - cz }); }
  };
}
function planks(seed, o = {}) {     // oak boards (palette 2): grain along the board, joints, pegs
  return (f, ctx) => {
    const [x, y, z] = ctx.p, bw = 0.19, u = o.alongZ ? x : z, v = o.alongZ ? z : x, b = floor(u / bw), sd = b * 7.7 + seed;
    FX.stone(f, ctx, { seed: seed + b, tone: 0.5 + 0.14 * FX.noise(b * 1.7, seed, 2), var: 0.25, grain: 0, rough: 0.0003, pits: 0, cracks: 0, wear: 0.3, moss: 0, veins: 0 });
    const g = FX.fbm(v * 1.2 + sd, u * 40, sd, 3), ring = sin((u * 60 + g * 6 + FX.fbm(v * 0.5, sd, 1, 2) * 3) * 2.2);
    f.tone += 0.08 * ring + 0.05 * FX.noise(v * 30, u * 300, sd); f.d += 0.0004 * (0.5 + 0.5 * ring);
    const j = abs(u - round(u / bw) * bw); if (j < 0.006) { f.d += 0.003 * (1 - j / 0.006); f.ink *= 0.6; f.tone -= 0.12; }
    const L = 2.4, e = (v + (b % 3) * 0.8) % L; if (abs(e) < 0.004 || abs(e - L) < 0.004) { f.d += 0.002; f.ink *= 0.7; }
    for (const q of [0.06, 0.13]) { const dd = hypot(u - (b * bw + q), ((v + (b % 3) * 0.8) % L + L) % L - 0.06); if (dd < 0.012) { f.metal = max(f.metal, 0.7); f.tone += 0.1; } }
    if (o.circle) { const [cx, cz, R] = o.circle, d = hypot(x - cx, z - cz); FX.inlay(f, abs(d - R), 0.022, 1); FX.inlay(f, abs(d - R * 0.86), 0.012, 1);
      FX.runes(f, atan2(x - cx, z - cz) * R * 0.93, d, R * 0.87, R * 0.1, seed + 5, R * 0.08); goldStar(0, 0, R * 0.62, R * 0.26, { w: 0.022, glow: 1, n: 10 })(f, { ...ctx, s: x - cx, t: z - cz }); }
    if (o.rug === false) return;
  };
}
// the floor at level i: top (with the stairwell hole), underside (the ceiling below), the hole's rim
function stairHole(i, r = ST.rp) {    // in plan (x, z): the annular sector the stair passes through, the long way round
  const a0 = ST.start(i), a1 = a0 + TAU - ST.land, n = 40;
  return [...arcPts(r, a0, a1, n, ST.zc), ...arcPts(ST.rn, a1, a0, 8, ST.zc)];
}
function floorCharts(L, i, field, pal, under, underPal, o = {}) {
  const y = LV[i], up = B.storeys[i] || B.drum, lo = B.storeys[i - 1], hole = i ? stairHole(i) : null;
  // top: the upper room's inner decagon (and a tongue through the door, if any)
  let top = ngonPts(N, up.RIn).map(([s, t]) => [s, t]);        // (s, t) = (x, -z)
  if (o.tongue) { const [w, z1] = o.tongue, k9 = top.length - 1; top = [...top.slice(0, k9 + 1), [-w / 2, -up.aIn], [-w / 2, -z1], [w / 2, -z1], [w / 2, -up.aIn]]; }
  top = ccw(top);
  const holeST = hole ? [ccw(hole.map(([x, z]) => [x, -z]))] : [];
  L.push(...face({ id: 'fl' + i + 'T', tag: 'floor', outer: top, edges: top.map(() => 'inner'), holes: holeST, holeEdges: 'edge', frame: { o: [0, y, 0], U: [1, 0, 0], V: [0, 0, -1] }, field, sub: 0, dens: o.dens ?? 0.3, pal }));
  if (!i) return;
  const und = ccw(ngonPts(N, lo.RIn).map(([s, t]) => [s, -t]));          // (s, t) = (x, z), facing down
  L.push(...face({ id: 'fl' + i + 'U', tag: 'ceiling', outer: und, edges: und.map(() => 'inner'), holes: [ccw(hole)], holeEdges: 'edge', frame: { o: [0, y - SLAB, 0], U: [1, 0, 0], V: [0, 0, 1] }, field: under, sub: 0, dens: 0.18, pal: underPal }));
  // the rim of the hole: a band all the way round it, looking into the hole
  const ring = [...hole, hole[0]];
  L.push(...band('fl' + i + 'H', ring, y - SLAB, y, { toward: [0, ST.zc], dens: 0.5, pal, field: plain(80 + i, { tone: 0.5, moss: 0 }), tag: 'floor' }));
}

// ------------------------------------------------------------------ the stair
const treadField = (f, ctx) => {
  const [x, , z] = ctx.p, r = hypot(x, z);
  plain(140, { tone: 0.62, var: 0.5, pits: 30, cracks: 0.3, moss: 0.2, wear: 1.2, tool: { a: 0.2, pitch: 0.011, depth: 0.0006 } })(f, ctx);
  // worn hollow along the walking line, a silver line on the nosing, a small star
  const wl = sst(0.35, 0.0, abs(r - 0.62)); f.d += 0.004 * wl * wl; f.tone += 0.06 * wl;
  const an = atan2(x, z); FX.inlay(f, abs(an * r - 0.05), 0.008, 0.7);
  goldStar(0, 0, 0.06, 0.028, { w: 0.008, glow: 0.9 })(f, { ...ctx, s: x - sin(ST.D / 2) * 0.95, t: z - cos(ST.D / 2) * 0.95 });
};
function treadCharts() {
  const out = [], a1 = ST.D + 1.5 * DEG, n = 5, T = ST.T, { rn, ro } = ST;
  // local: the tread spans angle 0..a1 round the newel at the origin, top at y = 0
  const wedge = [...arcPts(ro, 0, a1, n), ...arcPts(rn, a1, 0, 1)];
  const topST = ccw(wedge.map(([x, z]) => [x, -z])), botST = ccw(wedge.map(([x, z]) => [x, z]));
  out.push(...face({ id: 'trT', tag: 'stair', outer: topST, edges: topST.map(() => 'edge'), frame: { o: [0, 0, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: treadField, sub: 0, dens: 0.8 }));
  out.push(...face({ id: 'trU', tag: 'stair', outer: botST, edges: botST.map(() => 'edge'), frame: { o: [0, -T, 0], U: [1, 0, 0], V: [0, 0, 1] }, field: plain(141, { tone: 0.45, moss: 0 }), sub: 0, dens: 0.3 }));
  out.push(...face({ id: 'trR', tag: 'stair', outer: [[0, 0], [ro - rn, 0], [ro - rn, T], [0, T]], edges: ['inner', 'edge', 'edge', 'inner'], frame: { o: [0, -T, rn], U: [0, 0, 1], V: [0, 1, 0] },
    field: all(plain(142, { tone: 0.56, moss: 0.2, margin: 0.015 }), runeBand(0.07, 0.07, 143)), sub: 0, dens: 0.6 }));
  const mats = [];
  for (let k = 0; k < 4; k++) for (let j = 1; j < ST.risers; j++) mats.push(at(0, LV[k] + j * ST.rise, ST.zc).multiply(rotY(ST.start(k) + (j - 1) * ST.D)));
  return copies(out, mats);
}
// the helical parapet of one flight (built round the origin, flight starting at angle 0, floor at y = 0), the guard ring
// round a stairwell hole, the newel
const pitch = a => ST.rise * (1 + a / ST.D);
const PAR = { top: 0.92, bot: -0.6, A: ST.turn - ST.land };
function parapetCharts() {
  const out = [], A = PAR.A, n = 64, field = (f, ctx) => {
    plain(150, { tone: 0.58, var: 0.5, pits: 30, cracks: 0.3, moss: 0.2, margin: 0.015, wear: 0.6 })(f, ctx);
    const t = ctx.t; FX.joint(f, abs(ctx.s - round(ctx.s / 0.55) * 0.55), 0.004, 0.3, ctx.p);
    runeBand(1.2, 0.08, 151, 0.07)(f, ctx); FX.inlay(f, abs(t - 1.16), 0.008, 1); FX.inlay(f, abs(t - 1.35), 0.008, 1);
  };
  for (const [id, r, toward] of [['paO', ST.rp, 'out'], ['paI', ST.ro, 'in']]) {
    const pts = arcPts(r, 0, A, n), Ht = u => pitch(u * A) + PAR.top, Hb = u => pitch(u * A) + PAR.bot;
    const th = A * 0.5, tp = toward === 'out' ? [sin(0) * 9, cos(0) * 9] : [0, 0]; void th;
    out.push(...band(id, pts, Hb, Ht, { toward: tp, field, dens: id === 'paO' ? 0.55 : 0.45, tag: 'stair', nv: 1, nu: n }));
  }
  // the cap and the underside: strips across the parapet's thickness
  const S = A * (ST.ro + ST.rp) / 2;
  for (const [id, hf, down] of [['paC', PAR.top, false], ['paB', PAR.bot, true]]) {
    const P = (s, t) => { const a = s / S * A, r = ST.ro + (ST.rp - ST.ro) * t; return [r * sin(a), pitch(a) + hf, r * cos(a)]; };
    out.push(...strip({ id, tag: 'stair', S, T: ST.rp - ST.ro, nu: n, nv: 1, P, flip: !down, field: plain(152, { tone: down ? 0.45 : 0.62, moss: 0.3, wear: 1 }), edges: { s0: 'edge', s1: 'edge', t0: 'edge', t1: 'edge' }, dens: 0.4 }));
  }
  // the end faces of each parapet, at the landings
  // the end faces of each parapet, at the landings: radial U looks back along the stair (-tangent), -radial forward
  for (const [id, a, end] of [['paE0', 0, false], ['paE1', A, true]]) {
    const yb = pitch(a) + PAR.bot, yt = pitch(a) + PAR.top, d = [sin(a), 0, cos(a)], U = end ? d.map(v => -v) : d, r0 = end ? ST.rp : ST.ro;
    out.push(...face({ id, tag: 'stair', outer: [[0, 0], [ST.rp - ST.ro, 0], [ST.rp - ST.ro, yt - yb], [0, yt - yb]], frame: { o: [r0 * d[0], yb, r0 * d[2]], U, V: [0, 1, 0] }, field: plain(153, { tone: 0.58 }), sub: 0, dens: 0.4 }));
  }
  return copies(out, [0, 1, 2, 3].map(k => at(0, LV[k], ST.zc).multiply(rotY(ST.start(k)))));
}
function guardCharts() {
  const out = [], A = TAU - ST.land, n = 48, h = 1.0, field = (f, ctx) => {
    plain(160, { tone: 0.58, var: 0.5, pits: 30, moss: 0.2, margin: 0.015, wear: 0.6, course: 0.5, cuts: 0.6 })(f, ctx);
    FX.inlay(f, abs(ctx.t - 0.85), 0.01, 1); FX.inlay(f, abs(ctx.t - 0.12), 0.01, 0.8); moonBand(0.3, 0.3, 161, 0.42)(f, ctx);
  };
  // the ring stands on floor i and runs round the hole from the departing flight (angle 0) to the arriving one (A)
  out.push(...band('grO', arcPts(ST.rg, 0, A, n), 0, h, { toward: [0, 9], field, dens: 0.45, tag: 'guard' }));
  out.push(...band('grI', arcPts(ST.rp, 0, A, n), 0, h, { toward: [0, 0], field: plain(162, { tone: 0.52, moss: 0.2 }), dens: 0.3, tag: 'guard' }));
  const S = A * (ST.rp + ST.rg) / 2, P = (s, t) => { const a = s / S * A, r = ST.rp + (ST.rg - ST.rp) * t; return [r * sin(a), h, r * cos(a)]; };
  out.push(...strip({ id: 'grC', tag: 'guard', S, T: ST.rg - ST.rp, nu: n, nv: 1, P, flip: true, field: all(plain(163, { tone: 0.64, moss: 0.4 }), goldLine(0.04, 0.008, 0.9)), dens: 0.4, edges: { s0: 'edge', s1: 'edge', t0: 'edge', t1: 'edge' } }));
  for (const [id, a, end] of [['grE0', 0, false], ['grE1', A, true]]) {
    const d = [sin(a), 0, cos(a)], U = end ? d.map(v => -v) : d, r0 = end ? ST.rg : ST.rp, o0 = [r0 * d[0], 0, r0 * d[2]];
    out.push(...face({ id, tag: 'guard', outer: [[0, 0], [ST.rg - ST.rp, 0], [ST.rg - ST.rp, h], [0, h]], frame: { o: o0, U, V: [0, 1, 0] }, field: plain(164, { tone: 0.6 }), sub: 0, dens: 0.4 }));
  }
  return copies(out, [1, 2, 3, 4].map(i => at(0, LV[i], ST.zc).multiply(rotY(ST.start(i)))));
}
function newelCharts() {
  const prof = [[ST.rn + 0.05, 0], [ST.rn + 0.03, 0.08], [ST.rn, 0.16], [ST.rn, FH - 0.2], [ST.rn - 0.005, FH]];
  const field = (f, ctx) => { plain(170, { tone: 0.58, moss: 0.1, wear: 0.4 })(f, ctx); FX.inlay(f, abs(ctx.t - 1.6), 0.01, 1); runeBand(1.65, 0.07, 171)(f, ctx); FX.inlay(f, abs(ctx.t - 1.8), 0.01, 1); };
  const L = lathe({ profile: prof, seg: 6, field, id: 'nw', tag: 'stair', dens: 0.5, nu: 2, nv: 8, edges: { t0: 'inner', t1: 'seam' } });
  const top = lathe({ profile: [[ST.rn, 0], [ST.rn + 0.06, 0.08], [ST.rn + 0.06, 0.16], [0.08, 0.22], [0.001, 0.3]], seg: 6, field: plain(172, { tone: 0.6 }), id: 'nwT', tag: 'stair', dens: 0.6, nu: 2, nv: 6 });
  copies(top, [at(0, LV[4] + 1.0, ST.zc)]);
  const mats = [0, 1, 2, 3].map(k => at(0, LV[k], ST.zc)); mats.push(at(0, LV[4], ST.zc).multiply(sc(1, 1.0 / FH, 1)));
  return [...copies(L, mats), ...top];
}

export function charts() {
  const L = [], Sb = B.steps, S0 = B.storeys[0];
  // ---------------------------------------------------------------- the base: three ten-sided steps (rise 0.22)
  const riser = (seed, t0) => v => all(plain(seed + v, { tone: 0.55, var: 0.6, pits: 50, course: 0.3, cuts: 0.7, tool: { a: 0.8, pitch: 0.011, depth: 0.0007 }, moss: 0.9 }), grounded(0, 0.14, 3),
    (f, ctx) => rime(f, ctx, 0.55 * sst(0.12, 0.0, ctx.t) + 0.35 * sst(ctx.c.size[1] - 0.08, ctx.c.size[1], ctx.t), seed + v), t0 ? runeBand(t0, 0.06, seed + v) : moonBand(0.04, 0.13, seed + v, 0.22));
  const tread = (seed, R, Ri, star) => (f, ctx) => {
    plain(seed, { tone: 0.6, pits: 40, joint: 0.0035, moss: 1, mossOpen: 0.25, tool: { a: 0, pitch: 0.012, depth: 0.0008 } })(f, ctx);
    const dIn = ctx.t, dep = ap(R, N) - ap(Ri, N); rime(f, ctx, 0.4 + 0.55 * sst(dep * 0.45, dep, dIn), seed);
    FX.inlay(f, abs(dIn - 0.09), 0.014, 0.6);
    const cell = 0.62, j = abs(ctx.s - round(ctx.s / cell) * cell); if (dIn > 0.03) FX.joint(f, j, 0.0035, 1, ctx.p);
    if (star) { const W = 2 * hs(R, N); goldStar(W / 2, dep * 0.5, min(0.24, dep * 0.3), min(0.24, dep * 0.3) * 0.6, { w: 0.018, glow: 1 })(f, ctx); }
  };
  L.push(...nBlock({ n: N, R: Sb[0].R, y0: Sb[0].y0, y1: Sb[0].y1, side: riser(10, 0.3), variants: 2, top: tread(14, Sb[0].R, Sb[1].R, false), topTo: Sb[1].R, id: 'b0', tag: 'base', dens: 0.6, topDens: 0.55 }));
  L.push(...nBlock({ n: N, R: Sb[1].R, y0: Sb[1].y0, y1: Sb[1].y1, side: riser(16, 0), variants: 2, top: tread(18, Sb[1].R, Sb[2].R, false), topTo: Sb[2].R, id: 'b1', tag: 'base', dens: 0.6, topDens: 0.55 }));
  L.push(...nBlock({ n: N, R: Sb[2].R, y0: Sb[2].y0, y1: Sb[2].y1, side: riser(20, 0.1), variants: 2, top: tread(22, Sb[2].R, S0.R, true), topTo: S0.R, id: 'b2', tag: 'base', dens: 0.65, topDens: 0.65 }));

  // ---------------------------------------------------------------- four storeys, hollow, each set back over a snowy string course
  const SC = B.storeys.map((S, i) => storeyCharts(L, 's' + i, S, 30 + i * 7, { door: i === 0, soot: i === 0 }));
  // the door storey's front: outside face with the door cut from its foot, inside face likewise, the door's reveal
  { const S = S0, D = S.door, W = SC[0].W, H = SC[0].H, df = doorFace(W, H, D);
    L.push(...face({ id: 's0F', tag: 'wall', outer: df.outer, edges: df.outer.map((_, i) => i === df.outer.length - 2 ? 'inner' : 'edge'), frame: { o: [-S.h, S.y0, S.a], U: [1, 0, 0], V: [0, 1, 0] },
      field: wallField(51, W, H, [], 0, { noStar: true, noCons: true }), sub: 1, dens: 0.6 }));
    const Wi = SC[0].Wi, Hi = SC[0].Hi, di = doorFace(Wi, Hi, D);
    L.push(...face({ id: 's0IF', tag: 'inwall', outer: di.outer, edges: di.outer.map(() => 'inner'), frame: { o: [S.hIn, S.y0, S.aIn], U: [-1, 0, 0], V: [0, 1, 0] },
      field: innerField(52, Wi, Hi, [{ pts: lancet(D.w, D.sp, D.hA, 0.1).map(([s, t]) => [s + Wi / 2, t]) }]), sub: 0, dens: 0.4, pal: 3 }));
    // the passage through the wall behind the portal: from the portal's back (a + z0) in to the inside face
    const dep = S.wall + B.portal.z0, open = lancet(D.w, D.sp, D.hA, 0.1), k1 = open.findIndex(([s, t]) => abs(t) < 1e-9 && abs(s - D.w / 2) < 1e-6), op = [];
    for (let i = 0; i < open.length; i++) { const p = open[(k1 + i) % open.length]; if (p[1] > 1e-9 || i === 0) op.push(p); } op.push([-D.w / 2, 0]);
    L.push(...reveal('s0DR', op, { o: [0, S.y0, S.a + B.portal.z0] }, dep, 55, [IDENT], 0.8, true));
  }
  // string courses: a moulded band with a moon frieze, snow on top, rimed underneath
  B.ledges.forEach((Lg, i) => {
    const lo = B.storeys[i], hi = B.storeys[i + 1];
    L.push(...nBlock({ n: N, R: Lg.R, y0: Lg.y0, y1: Lg.y1, id: 'l' + i, tag: 'ledge', dens: 0.8, topDens: 0.7, variants: 1,
      side: all(plain(60 + i, { tone: 0.58, margin: 0.02, moss: 1 }), moonBand(0.04, Lg.y1 - Lg.y0 - 0.08, 3 + i, 0.24), (f, ctx) => rime(f, ctx, 0.5 * sst(Lg.y1 - Lg.y0 - 0.05, Lg.y1 - Lg.y0, ctx.t), 61 + i)),
      top: (f, ctx) => { plain(62 + i, { tone: 0.6, moss: 1, mossOpen: 0.5, joint: 0.003 })(f, ctx); rime(f, ctx, 0.85, 63 + i); FX.inlay(f, abs(ctx.t - 0.05), 0.012, 0.5); },
      topTo: hi.R, underTo: lo.R, under: (f, ctx) => { plain(64 + i, { tone: 0.38, moss: 1 })(f, ctx); rime(f, ctx, 0.3, 65 + i); } }));
  });

  // ---------------------------------------------------------------- the door portal: a gabled frame of stone round a tall pointed arch
  { const P = B.portal, S = S0, D = S.door, a = S.a, door = lancet(D.w, D.sp, D.hA, 0.1);
    const w = P.w / 2, outline = [[-w, 0], [w, 0], [w, P.h], [0, P.gable], [-w, P.h]];
    const front = (f, ctx) => {
      const s = ctx.s, t = ctx.t, d = FX.polyD(s, t, door);
      plain(70, { tone: 0.6, var: 0.5, pits: 36, cracks: 0.35, moss: 1, margin: 0.03, tool: { a: 1.57, pitch: 0.011, depth: 0.0007 } })(f, ctx);
      if (d < 0.34 && t > D.sp - 0.1) { const an = atan2(t - D.sp, s), q = an / PI * 11, j = abs(q - round(q)); FX.joint(f, j * 0.36, 0.004, 0.5, ctx.p);
        const cu = (floor(q) + 0.5) * PI / 11, ss = (an - cu) * (D.hA - D.sp + 0.2), tt = d - 0.17; FX.carve(f, FX.starD(ss, tt, 0.05, 0.022, 10, 0), 0.003, 0.5, 0.9); }
      else if (d < 0.34) { const j = abs(t - round(t / 0.42) * 0.42); FX.joint(f, j, 0.004, 0.5, ctx.p); FX.engrave(f, abs(d - 0.17), 0.006, 0.0014, 0.3); }
      FX.engrave(f, abs(d - 0.01), 0.008, 0.002, 0, 0.6); FX.inlay(f, abs(d - 0.34), 0.016, 0.8); FX.engrave(f, abs(d - 0.38), 0.006, 0.0014, 0.3);
      goldStar(0, P.h + 0.2, 0.25, 0.14, { w: 0.02, glow: 1 })(f, ctx);
      if (t > D.hA + 0.15 && t < P.h + 0.1) { constellation(f, s + 0.8, t - (D.hA - 0.1), CONS[0].map(([x, y, b]) => [x * 0.7, y * 0.7, b]), 0.022); constellation(f, s - 0.8, t - (D.hA - 0.1), CONS[1].map(([x, y, b]) => [x * 0.7, y * 0.7, b]), 0.022); }
      FX.inlay(f, abs(FX.polyD(s, t, outline) + 0.06), 0.014, 0.6);
      if (d > 0.42 && t < D.sp) { FX.runes(f, t, s, w - 0.28, 0.06, 77, 0.05); FX.runes(f, t, -s, w - 0.28, 0.06, 78, 0.05); }
      if (abs(abs(s) - (D.w / 2 + 0.5)) < 0.08 && t > 0.3 && t < D.sp) FX.frieze(f, t, abs(s) - (D.w / 2 + 0.42), 0.16, 4, 0.24);
      rime(f, ctx, 0.6 * sst(0.25, 0, t) + 0.12, 79);
    };
    const side = all(plain(72, { tone: 0.55, var: 0.5, pits: 30, moss: 1, margin: 0.02 }), snowUp(1.0, 73), (f, ctx) => FX.inlay(f, abs(ctx.t - (P.z1 - P.z0 - 0.08)), 0.01, 0.4));
    L.push(...slab({ outline, holes: [door], z0: a + P.z0, z1: a + P.z1, front, side, back: false, smooth: false, id: 'po', tag: 'portal', dens: 1.1, sideDens: 0.6, place: at(0, S.y0, 0) }));
  }

  // ---------------------------------------------------------------- the corbelled balcony, its floor, its pierced parapet
  { const C = B.corbel, Bc = B.balcony;
    const corb = v => (f, ctx) => {
      const Hs = ctx.c.size[1], u = ctx.t / Hs, x0 = ctx.s - hs(C.R0, N);
      plain(80 + v, { tone: 0.55, var: 0.5, pits: 36, moss: 1, cracks: 0.4, margin: 0.02 })(f, ctx);
      for (const k of [-1, 0, 1]) { const bx = x0 - k * 0.48 * (0.7 + 0.6 * u), sdf = max(abs(bx) - 0.1 - 0.04 * u, -ctx.t + 0.05);
        FX.relief(f, max(sdf, ctx.t - Hs + 0.05), 0.007); FX.engrave(f, abs(abs(bx) - 0.1 - 0.04 * u), 0.005, 0.0012, 0.0); FX.carve(f, FX.starD(bx, ctx.t - Hs * 0.55, 0.045, 0.02, 10, 0), 0.003, 0.5, 0.85); }
      FX.inlay(f, abs(ctx.t - (Hs - 0.08)), 0.012, 0.6); rime(f, ctx, 0.25 + 0.35 * sst(Hs - 0.2, Hs, ctx.t), 82 + v);
    };
    L.push(...nBlock({ n: N, R0: C.R0, R1: C.R1, y0: C.y0, y1: C.y1, side: corb, variants: 1, top: false, id: 'cb', tag: 'corbel', dens: 0.85 }));
    L.push(...nBlock({ n: N, R: Bc.R, y0: Bc.y0, y1: Bc.y1, id: 'bl', tag: 'balcony', dens: 0.8, topDens: 0.6,
      side: all(plain(84, { tone: 0.6, margin: 0.02, moss: 1 }), runeBand(0.08, 0.12, 85), (f, ctx) => rime(f, ctx, 0.4 * sst(0.25, 0.3, ctx.t), 86)),
      top: (f, ctx) => { plain(87, { tone: 0.6, moss: 1, mossOpen: 0.35, joint: 0.0035 })(f, ctx); const j = abs(ctx.s - round(ctx.s / 0.55) * 0.55); if (ctx.t > 0.03) FX.joint(f, j, 0.0035, 1, ctx.p);
        rime(f, ctx, 0.5 + 0.45 * sst(0.4, 1.0, ctx.t), 88); FX.inlay(f, abs(ctx.t - 0.3), 0.014, 0.7); },
      topTo: B.drum.R, underTo: C.R1, under: plain(89, { tone: 0.36, moss: 1 }) }));
    // pierced parapet: ten panels, each with three ten-pointed stars cut through it
    const Pp = B.par, aP = ap(Bc.R, N) - 0.14, side = 2 * hs(aP / C18, N), w = side / 2 + 0.02;
    const holes = [-0.72, 0, 0.72].map((x, i) => { const R = i === 1 ? 0.3 : 0.22, P = FX.starPoly(x, 0.5, R, R * 0.5, 10, 0); return ccw(P); });
    const pf = (f, ctx) => { plain(90, { tone: 0.6, var: 0.5, pits: 30, moss: 1, margin: 0.015 })(f, ctx);
      for (const h of holes) { const d = FX.polyD(ctx.s, ctx.t, h); if (d < 0.08) FX.inlay(f, abs(d - 0.035), 0.01, 0.9); }
      FX.inlay(f, abs(ctx.t - 0.9), 0.01, 0.7); FX.inlay(f, abs(ctx.t - 0.1), 0.01, 0.7); rime(f, ctx, 0.3 * sst(0.2, 0, ctx.t) + 0.5 * sst(0.9, 1.0, ctx.t), 91); };
    const panel = slab({ outline: [[-w, 0], [w, 0], [w, Pp.h], [-w, Pp.h]], holes, sub: 0, z0: -Pp.d / 2, z1: Pp.d / 2, front: pf, side: all(plain(92, { tone: 0.6, moss: 1 }), snowUp(1, 93)), smooth: false, id: 'pp', tag: 'parapet', dens: 0.7, sideDens: 0.4 });
    L.push(...copies(panel, ALL.map(k => rotY(k * 36 * DEG).multiply(at(0, Bc.y1, aP)))));
  }

  // ---------------------------------------------------------------- the observatory drum (its balcony door at the front)
  const Dr = B.drum, DS = storeyCharts(L, 'dr', Dr, 90, { door: true, noRunes: true, dens: 0.95, extraIn: 0.3 });
  { const D = Dr.door, W = DS.W, H = DS.H, df = doorFace(W, H, D);
    L.push(...face({ id: 'drF', tag: 'wall', outer: df.outer, edges: df.outer.map((_, i) => i === df.outer.length - 2 ? 'inner' : 'edge'), frame: { o: [-Dr.h, Dr.y0, Dr.a], U: [1, 0, 0], V: [0, 1, 0] },
      field: wallField(97, W, H, [{ pts: lancet(D.w, D.sp, D.hA, 0.1).map(([s, t]) => [s + W / 2, t]), tb: 0, sp: D.sp, hA: D.hA }], 0, { noRunes: true, noCons: true, noStar: true }), sub: 1, dens: 0.9 }));
    const Wi = DS.Wi, Hi = DS.Hi, di = doorFace(Wi, Hi, D);
    L.push(...face({ id: 'drIF', tag: 'inwall', outer: di.outer, edges: di.outer.map(() => 'inner'), frame: { o: [Dr.hIn, Dr.y0, Dr.aIn], U: [-1, 0, 0], V: [0, 1, 0] }, field: innerField(98, Wi, Hi, []), sub: 0, dens: 0.4, pal: 3 }));
    const open = lancet(D.w, D.sp, D.hA, 0.1), k1 = open.findIndex(([s, t]) => abs(t) < 1e-9 && abs(s - D.w / 2) < 1e-6), op = [];
    for (let i = 0; i < open.length; i++) { const p = open[(k1 + i) % open.length]; if (p[1] > 1e-9 || i === 0) op.push(p); } op.push([-D.w / 2, 0]);
    L.push(...reveal('drDR', op, { o: [0, Dr.y0, Dr.a] }, Dr.wall, 99, [IDENT], 0.8, true));
  }
  { const C = B.cornice;
    L.push(...nBlock({ n: N, R: C.R, y0: C.y0, y1: C.y1, id: 'cn', tag: 'cornice', dens: 0.8, topDens: 0.7,
      side: all(plain(100, { tone: 0.6, margin: 0.02, moss: 1 }), goldLine(0.15, 0.014, 0.8), cutLine(0.06), cutLine(0.24)),
      top: (f, ctx) => { plain(101, { tone: 0.6, moss: 1, mossOpen: 0.4 })(f, ctx); rime(f, ctx, 0.85, 102); }, topTo: B.dome.r0 / C18 * 0.99, underTo: Dr.R, under: plain(103, { tone: 0.38, moss: 1 }) }));
    // inside: a moulded ring where the drum's wall meets the painted dome
    const y = C.y1, Ro = Dr.RIn, Ri = (B.domeIn.r0 - 0.02) / C18, a = ap(Ro, N), h = hs(Ro, N), ai = ap(Ri, N), hi = hs(Ri, N);
    L.push(...ringFace({ n: N, R: Ro, Ri, y, down: true, field: all(plain(104, { tone: 0.55, moss: 0 }), goldLine(0.06, 0.01, 1)), id: 'icn', tag: 'ceiling', dens: 0.4, pal: 3 }));
    void a; void h; void ai; void hi;
  }
  // the dome: fish-scale slates in ten gores with a silver rib on every seam, snow lying on it; inside, the night sky
  { const Dm = B.dome, prof = [];
    for (let i = 0; i <= 14; i++) { const a = i / 14 * PI / 2; prof.push([Dm.r1 + (Dm.r0 - Dm.r1) * cos(a), Dm.y0 + (Dm.y1 - Dm.y0) * sin(a)]); }
    const Rref = Dm.r0, span = TAU / N, S = span * Rref;
    const cum = [0]; for (let i = 1; i < prof.length; i++) cum.push(cum[i - 1] + hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const rAt = t => { let i = 1; while (i < cum.length - 1 && cum[i] < t) i++; const u = (t - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * u; };
    const slate = (f, ctx) => {
      const { s, t } = ctx, r = rAt(t), hr = 0.2, row = floor(t / hr), v = t / hr - row, wReal = S * r / Rref, nc = max(2, round(wReal / 0.26)), cw = S / nc;
      FX.stone(f, ctx, { seed: 110, tone: 0.5, var: 0.6, grain: 0.3, rough: 0.0004, pits: 30, cracks: 0.2, wear: 0.6, moss: 1, veins: 0 });
      const off = (row % 2) * 0.5, q = s / cw + off, u = q - round(q), e = 0.5 * (1 - sqrt(max(0, 1 - 4 * u * u)));
      const dv = v - e; FX.engrave(f, abs(dv) * hr, 0.006, 0.002, 0, 0.6); f.d += 0.003 * (dv > 0 ? dv : 1 + dv); f.tone += 0.07 * ((row * 7 + round(q) * 3) % 5 - 2) / 2;
      FX.inlay(f, min(s, S - s), 0.05, 0.6); FX.inlay(f, abs(t - 0.1), 0.03, 0.6); FX.inlay(f, abs(t - (cum[cum.length - 1] - 0.08)), 0.025, 0.7);
      if (row % 3 === 1) FX.inlay(f, abs(FX.starD(s - S / 2, t - (row + 0.5) * hr, 0.06, 0.03, 10, 0)), 0.01, 0.8);
      const slope = 1 - (r - Dm.r1) / (Dm.r0 - Dm.r1); rime(f, ctx, 0.15 + 0.7 * sst(0.4, 0.9, slope) + 0.4 * sst(0.4, 0.0, t), 112);
    };
    L.push(...lathe({ profile: prof, seg: N, field: slate, id: 'dm', tag: 'dome', dens: 0.9, pal: 1, nu: 8, nv: 18, off: 0, edges: { t0: 'inner', t1: 'inner' } }));
    // inside: the same shape, smaller, looking in; painted night-blue with constellations of silver-gold stars that glow
    const Di = B.domeIn, pin = [];
    for (let i = 0; i <= 12; i++) { const a = i / 12 * PI / 2; pin.push([Di.r1 + (Di.r0 - Di.r1) * cos(a), Di.y0 + (Di.y1 - Di.y0) * sin(a)]); }
    const sky = (f, ctx) => {
      const [x, y, z] = ctx.p; FX.stone(f, ctx, { seed: 120, tone: 0.45, var: 0.5, rough: 0.0003, pits: 0, cracks: 0.2, wear: 0, moss: 0, veins: 0 });
      const c = FX.cells(x * 9, y * 9, z * 9); if (c[0] < 0.07) { const k = 1 - c[0] / 0.07; f.metal = max(f.metal, k); f.glow = max(f.glow, k * k); }
      const c2 = FX.cells(x * 2.2 + 5, y * 2.2, z * 2.2); if (c2[0] < 0.05) FX.carve(f, FX.starD((c2[0] - 0.02) * 3, 0, 0.05, 0.02, 10, 0) - 0.02, 0.002, 0.3, 1);
      const sl = min(ctx.s, (TAU / N) * Di.r0 - ctx.s); FX.inlay(f, sl, 0.02, 0.7);
      constellation(f, ctx.s - S * 0.5, ctx.t - 1.1, CONS[floor(abs(x * 3 + z * 7)) % 3].map(([a, b, c3]) => [a * 1.3, b * 1.3, c3]), 0.035, 1);
    };
    const Si = (TAU / N) * Di.r0, cumI = [0]; for (let i = 1; i < pin.length; i++) cumI.push(cumI[i - 1] + hypot(pin[i][0] - pin[i - 1][0], pin[i][1] - pin[i - 1][1]));
    const TI = cumI[cumI.length - 1], atI = t => { let i = 1; while (i < cumI.length - 1 && cumI[i] < t) i++; const u = (t - cumI[i - 1]) / ((cumI[i] - cumI[i - 1]) || 1); return [pin[i - 1][0] + (pin[i][0] - pin[i - 1][0]) * u, pin[i - 1][1] + (pin[i][1] - pin[i - 1][1]) * u]; };
    const PI_ = (s, t) => { const th = -PI / N + s / Di.r0, [r, y] = atI(min(TI, max(0, t))); return [r * sin(th), y, r * cos(th)]; };
    L.push(...strip({ id: 'di', tag: 'ceiling', S: Si, T: TI, nu: 8, nv: 14, P: PI_, flip: true, field: (f, ctx) => sky(f, { ...ctx, }), edges: { s0: 'seam', s1: 'seam', t0: 'inner', t1: 'inner' }, dens: 0.35, pal: 4, inst: ALL.map(k => rotY(k * 36 * DEG)) }));
  }
  { const P0 = B.ped, Pc = B.pedCap;
    L.push(...nBlock({ n: N, R0: P0.R + 0.06, R1: P0.R, y0: P0.y0, y1: P0.y1, id: 'pd', tag: 'pedestal', dens: 1.1, top: false,
      side: all(plain(120, { tone: 0.6, margin: 0.02, moss: 1 }), (f, ctx) => { FX.carve(f, FX.starD(ctx.s - ctx.c.size[0] / 2, ctx.t - 0.45, 0.07, 0.03, 10, 0), 0.003, 0.5, 1); }, goldLine(0.12, 0.012, 0.8), (f, ctx) => rime(f, ctx, 0.5 * sst(0.25, 0, ctx.t), 121)) }));
    L.push(...nBlock({ n: N, R: Pc.R, y0: Pc.y0, y1: Pc.y1, id: 'pc', tag: 'pedestal', dens: 1.1, topDens: 1.1,
      side: all(plain(122, { tone: 0.6, moss: 1 }), goldLine(0.1, 0.012, 0.8)), top: (f, ctx) => { plain(123, { tone: 0.6, moss: 1 })(f, ctx); goldStar(0, 0, 0.5, 0.3, { w: 0.02, glow: 1 })(f, ctx); rime(f, ctx, 0.5, 124); },
      underTo: P0.R * 0.98, under: plain(125, { tone: 0.38, moss: 1 }) }));
  }

  // ---------------------------------------------------------------- floors
  const S1 = B.storeys;
  floorCharts(L, 0, flags(200, { circle: [0, 1.55, 0.75] }), 3, null, 0, { tongue: [S0.door.w, S0.a + B.portal.z0], dens: 0.32 });
  floorCharts(L, 1, planks(210), 2, planks(211), 2, { dens: 0.28 });
  floorCharts(L, 2, planks(220), 2, planks(221), 2, { dens: 0.28 });
  floorCharts(L, 3, planks(230, { circle: [0, 1.25, 0.95] }), 2, planks(231), 2, { dens: 0.34 });
  floorCharts(L, 4, flags(240, { star: [0, 1.3, 0.55] }), 3, plain(241, { tone: 0.5, moss: 0, course: 0.6, cuts: 0.8 }), 3, { tongue: [Dr.door.w, Dr.a], dens: 0.3 });
  void S1;

  // ---------------------------------------------------------------- the stair: treads, parapets, guard rings, newel
  L.push(...treadCharts(), ...parapetCharts(), ...guardCharts(), ...newelCharts());

  // ---------------------------------------------------------------- outside window sills, pinnacles
  const sillList = (id, S, win, ks) => {
    const list = box({ w: win.w + 0.26, d: 0.22, y0: -0.13, y1: 0, id, tag: 'sill', dens: 0.8, sub: 0, topSub: 0,
      front: all(plain(130, { tone: 0.58, margin: 0.015, moss: 1 }), cutLine(0.06, 0.005, 0.001)), top: (f, ctx) => { plain(131, { tone: 0.6, moss: 1, mossOpen: 0.6 })(f, ctx); rime(f, ctx, 0.95, 132); }, under: plain(133, { tone: 0.38, moss: 1 }) });
    return copies(list, ks.map(k => rotY(k * 36 * DEG).multiply(at(0, S.y0 + win.tb - 0.012, S.a + 0.07))));
  };
  B.storeys.forEach((S, i) => L.push(...sillList('si' + i, S, S.win, S.wins.filter(k => !(i === 0 && k === 0)))));
  L.push(...sillList('sid', Dr, Dr.win, Dr.wins));
  { const Bc = B.balcony, y = Bc.y1, pr = ap(Bc.R, N) / C18 - 0.2, list = [];
    list.push(...nBlock({ n: 4, R: 0.26, y0: y, y1: y + 0.25, id: 'pnb', tag: 'pinnacle', dens: 1.0, side: all(plain(140, { tone: 0.58, margin: 0.015, moss: 1 }), cutLine(0.12)), top: (f, ctx) => { plain(141, { tone: 0.6, moss: 1 })(f, ctx); rime(f, ctx, 0.9, 142); }, topTo: 0.19 }));
    list.push(...nBlock({ n: 4, R: 0.19, y0: y + 0.25, y1: y + 1.55, id: 'pns', tag: 'pinnacle', dens: 1.0, top: false, side: all(plain(143, { tone: 0.58, margin: 0.012, moss: 1 }), (f, ctx) => { FX.carve(f, FX.starD(ctx.s - ctx.c.size[0] / 2, ctx.t - 0.9, 0.06, 0.026, 10, 0), 0.003, 0.5, 1); FX.engrave(f, abs(ctx.s - ctx.c.size[0] / 2), 0.006, 0.0012, 0.5); rime(f, ctx, 0.3 * sst(0.2, 0, ctx.t) + 0.1, 144); }) }));
    list.push(...nBlock({ n: 4, R: 0.25, y0: y + 1.55, y1: y + 1.67, id: 'pnc', tag: 'pinnacle', dens: 1.0, side: plain(145, { tone: 0.6, moss: 1 }), top: (f, ctx) => { plain(146, { tone: 0.6, moss: 1 })(f, ctx); rime(f, ctx, 0.9, 147); }, topTo: 0.17, underTo: 0.19, under: plain(148, { tone: 0.38 }) }));
    list.push(...nBlock({ n: 4, R0: 0.17, R1: 0.012, y0: y + 1.67, y1: y + 2.85, id: 'pnp', tag: 'pinnacle', dens: 1.0, top: false, side: all(plain(149, { tone: 0.58, moss: 1 }), (f, ctx) => { for (let k = 1; k < 5; k++) FX.relief(f, abs(ctx.t - k * 0.22) - 0.012, 0.004); FX.inlay(f, abs(ctx.s - ctx.c.size[0] / 2), 0.008, 0.6); snowUp(0.8, 150)(f, ctx); }) }));
    L.push(...copies(list, [0, 2, 4, 6, 8].map(k => rotY((18 + 36 * k) * DEG).multiply(at(0, 0, pr)).multiply(rotY(PI / 4)))));
  }
  return L;
}

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 2.4, HI_STEP = 0.02;
const st = S => ({ R: S.R, a: S.a, h: S.h, aIn: S.aIn, RIn: S.RIn, hIn: S.hIn, wall: S.wall, y0: S.y0, y1: S.y1, win: S.win, wins: S.wins, door: S.door || null });
export const META = {
  levels: LV, FH, slab: SLAB,
  stair: { zc: ST.zc, rn: ST.rn, ro: ST.ro, rp: ST.rp, rg: ST.rg, rise: ST.rise, D: ST.D, risers: ST.risers, land: ST.land, th0: ST.th0, turn: ST.turn, T: ST.T, parTop: PAR.top },
  steps: B.steps.map(t => ({ R: t.R, y: t.y1, y0: t.y0, a: ap(t.R, N) })),
  storeys: B.storeys.map(st), drum: st(B.drum),
  ledges: B.ledges.map(l => ({ R: l.R, y0: l.y0, y1: l.y1, a: ap(l.R, N) })),
  corbel: B.corbel, balcony: { ...B.balcony, a: ap(B.balcony.R, N) }, par: { ...B.par, a: ap(B.balcony.R, N) - 0.14 },
  pinnacles: [0, 2, 4, 6, 8].map(k => (18 + 36 * k)), pinR: ap(B.balcony.R, N) / C18 - 0.2, cornice: B.cornice, dome: B.dome, domeIn: B.domeIn, ped: B.ped, pedCap: B.pedCap,
  portal: B.portal,
  lancets: {
    win: B.storeys.map(S => lancet(S.win.w, S.win.sp, S.win.hA)), door: lancet(B.storeys[0].door.w, B.storeys[0].door.sp, B.storeys[0].door.hA, 0.1),
    dwin: lancet(B.drum.win.w, B.drum.win.sp, B.drum.win.hA), ddoor: lancet(B.drum.door.w, B.drum.door.sp, B.drum.door.hA, 0.1),
  },
};
