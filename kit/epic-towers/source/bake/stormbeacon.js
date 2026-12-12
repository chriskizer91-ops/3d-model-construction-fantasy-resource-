// T05 · The Stormwall Beacon (The Stormwall, mournful). Pass 2: a real lighthouse you can walk into.
// A tall tapering ten-sided tower of storm-grey stone on a ten-sided rock terrace. Its walls are hollow and thick
// (0.72 m at the foot, drawing in with the taper), with real door and window holes framed in carved stone. Five
// storeys, each a room on its own floor: the brine kitchen (flagstones), the library of tides, the bedchamber, the
// storm-scrying room (a stone floor with a carved rune circle) and the orrery workshop; then the lantern room on the
// tower's top, ringed by a corbelled gallery. A stone stair winds round the OUTSIDE (rise 0.2 m, 19 steps a flight,
// a 36-degree landing with a door into each floor), behind a stone parapet, up onto the gallery. A whitewashed
// keeper's cottage with a slate roof leans on the tower's front: its arched front door is the way in, and an inner
// door leads on into the tower.
// Palettes: 0 storm-grey stone with verdigris inlay, 1 sea-green copper (cornice, dome), 2 dark wet slate,
// 3 oak (plank floors, ceilings), 4 lime-washed stone (inside the walls).
// Texel sharing: one storey of wall is drawn once per kind of face (plain, anchor, emblem, window, door) outside and
// inside, and copied up the tower scaled in by Q each storey; floors are one ten-sided wedge copied ten times; the
// stair is one tread, one landing, and one flight of parapet and soffit, copied up storey by storey.
import { FX, poly, grid, nBlock, prismSides, ringFace, box, slab, lathe, plain, all, goldStar, moonBand, runeBand, goldLine, grounded, at, rotY, rotX, rotZ, mirX, sc, DEG, IDENT } from './shapes.js';
const { abs, hypot, max, min, sin, cos, tan, atan2, sqrt, pow, floor, round, PI } = Math;
const sst = FX.sst;

// ------------------------------------------------------------------ the measures (metres)
const YB = 0.45, HS = 4.0, NS = 5, R0 = 3.2, Q = 0.95, TH = 0.72, YT = YB + NS * HS;   // YT: the gallery and lantern floor
const C18 = cos(PI / 10), S18 = sin(PI / 10), T18 = tan(PI / 10), SEG = 36 * DEG;
const FL = Array.from({ length: NS + 1 }, (_, j) => YB + j * HS);                    // floor levels (FL[5] = YT)
// the taper: geometric storey to storey, straight within a storey (so one storey's charts serve all five)
const kAt = y => { const v = max(0, y - YB), j = min(NS - 1, floor(v / HS)), u = (v - j * HS) / HS; return y >= YT ? pow(Q, NS) * (1 + (Q - 1) * (y - YT) / HS) : pow(Q, j) * (1 + (Q - 1) * u); };
const Rc = y => R0 * kAt(y), Ap = y => Rc(y) * C18;
// the stair: per storey a 36-degree landing, then 19 steps of 0.2 m over 108 degrees (so 144 degrees a storey)
const ST = { rise: 0.2, nf: 19, th0: 18 * DEG, land: 36 * DEG, fl: 108 * DEG, rin: 0.93 * R0, rpi: R0 + 1.25, rout: R0 + 1.49 };
ST.dth = ST.fl / ST.nf; ST.per = ST.land + ST.fl;
const landC = j => ST.th0 + j * ST.per + ST.land / 2;                                 // landing j's middle (j = 1..4; 5 = the gallery)
// every tread: its top, its angle (middle) and scale
const TREADS = []; for (let j = 0; j < NS; j++) for (let i = 0; i < ST.nf; i++) { const top = FL[j] + ST.rise * (i + 1), th = ST.th0 + j * ST.per + ST.land + (i + 0.5) * ST.dth; TREADS.push({ top, th, k: kAt(top), j, i }); }
// the stair's top at angle th (any turn), or null where there is no stair
function stairTops(th) {
  const out = [];
  for (let turn = -1; turn <= 3; turn++) {
    const a = th + turn * 2 * PI - ST.th0; if (a < 0) continue; const j = floor(a / ST.per); if (j > NS) continue; const p = a - j * ST.per;
    if (j === NS) { if (p < ST.land) out.push(YT); continue; }
    if (p < ST.land) { if (j > 0) out.push(FL[j]); } else out.push(FL[j] + ST.rise * (floor((p - ST.land) / ST.dth) + 1));
  }
  return out;
}
const DOORF = { 0: 0, 1: round(landC(1) / SEG) % 10, 2: round(landC(2) / SEG) % 10, 3: round(landC(3) / SEG) % 10, 4: round(landC(4) / SEG) % 10 }; // storey -> door face
// openings, in a face's own (u across from its middle, v up from its storey's floor)
const WIN = { w: 0.4, sill: 0.95, spring: 2.2, c: 0.2 }, DOOR = { w: 0.7, spring: 2.3, c: 0.3 };
const archTop = o => o.spring + sqrt((o.w + o.c) ** 2 - o.c * o.c);
function archPath(o, n = 9) { // left jamb foot -> up -> over the pointed arch -> right jamb foot (clockwise seen from outside)
  const rho = o.w + o.c, apex = archTop(o), pts = [[-o.w, o.v0 ?? 0], [-o.w, o.spring]];
  for (let i = 1; i < n; i++) { const x = -o.w + o.w * i / n, dx = x - o.c; pts.push([x, o.spring + sqrt(max(0, rho * rho - dx * dx))]); }
  pts.push([0, apex]);
  for (let i = n - 1; i >= 1; i--) { const x = o.w - o.w * i / n, dx = -x - o.c; pts.push([x, o.spring + sqrt(max(0, rho * rho - dx * dx))]); }
  pts.push([o.w, o.spring], [o.w, o.v0 ?? 0]); return pts;
}
function archD(o, u, v) { // signed distance to an arched opening (negative inside)
  const rect = max(abs(u) - o.w, (o.v0 ?? -9) - v, v - o.spring); let a = 9; if (v > o.spring - 0.01) a = max(hypot(abs(u) + o.c, v - o.spring) - (o.w + o.c), o.spring - v);
  return min(rect, a);
}
const winPath = () => { const p = archPath({ ...WIN, v0: WIN.sill }); return p.slice(0, -1).concat([[WIN.w, WIN.sill]]); }; // closed loop
const doorPath = () => archPath({ ...DOOR, v0: 0 });

// which faces of which storey hold what (worked out once; the dressing gets the list)
const KIND = [], WINDOWS = [], DOORS = [];
{
  for (let j = 0; j < NS; j++) {
    KIND.push([]);
    for (let k = 0; k < 10; k++) {
      let kind = (k + j) % 3 === 0 ? 'b' : 'a';
      if (k === DOORF[j]) kind = 'door';
      else if (j === 1 && k === 0) kind = 'emb';
      else if (!(j === 0 && (k === 9 || k === 1))) {   // the cottage covers faces 9 and 1 at the foot
        const sill = FL[j] + WIN.sill, top = FL[j] + archTop(WIN); let ok = true;
        for (const dth of [-15, 0, 15]) for (const ys of stairTops(k * SEG + dth * DEG)) if (!(ys <= sill - 0.85 || ys - 0.8 >= top + 0.15)) ok = false;
        if (ok) kind = 'win';
      }
      KIND[j].push(kind);
    }
    // keep at most three windows a storey, spread round
    const w = KIND[j].map((k, i) => k === 'win' ? i : -1).filter(i => i >= 0);
    const keep = w.length <= 3 ? w : [w[0], w[floor(w.length / 2)], w[w.length - 1]];
    for (const i of w) if (!keep.includes(i)) KIND[j][i] = (i + j) % 3 === 0 ? 'b' : 'a';
    for (let k = 0; k < 10; k++) {
      const m = pow(Q, j), th = k * SEG;
      if (KIND[j][k] === 'win') WINDOWS.push({ j, k, th, m, y0: FL[j] + WIN.sill, spring: FL[j] + WIN.spring, top: FL[j] + archTop(WIN), w: WIN.w, c: WIN.c, ao: Ap(FL[j] + 1.6), ai: Ap(FL[j] + 1.6) - TH * kAt(FL[j] + 1.6) });
      if (KIND[j][k] === 'door') DOORS.push({ j, k, th, m, y0: FL[j], spring: FL[j] + DOOR.spring, top: FL[j] + archTop(DOOR), w: DOOR.w, c: DOOR.c, ao: Ap(FL[j] + 1.2), ai: Ap(FL[j] + 1.2) - TH * kAt(FL[j] + 1.2) });
    }
  }
}
const copies = (list, mats) => { for (const c of list) c.inst = mats.flatMap(m => c.inst.map(i => m.clone().multiply(i))); return list; };
const ccw = pts => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? pts.slice().reverse() : pts; };
const storeyM = (j, k) => at(0, j * HS, 0).multiply(rotY(k * SEG)).multiply(sc(pow(Q, j), 1, pow(Q, j)));

// ------------------------------------------------------------------ fields
// rain streaks and salt bloom running down a face (s along, t up), and lichen
const weather = (seed, amt = 1) => (f, ctx) => {
  const n = FX.fbm(ctx.s * 4.2 + seed, ctx.t * 0.32, seed * 0.7, 3), k = sst(0.05, 0.45, n) * amt;
  f.tone -= 0.1 * k; f.ink *= 1 - 0.12 * k;
  const salt = sst(0.35, 0.6, FX.fbm(ctx.s * 9, ctx.t * 1.4 + seed, 2, 2)) * amt; f.tone += 0.07 * salt;
  const lich = sst(0.32, 0.55, FX.fbm(ctx.p[0] * 3 + seed, ctx.p[1] * 3, ctx.p[2] * 3, 3)); f.moss = max(f.moss, 0.45 * lich * amt);
};
// barnacles and wet weed creeping up from y0 (model metres)
const seaFoot = (y0, hgt, seed = 1) => (f, ctx) => {
  const g = sst(hgt, 0, ctx.p[1] - y0); if (g <= 0) return; const [x, y, z] = ctx.p;
  const c = FX.cells(x * 30 + seed, y * 30, z * 30); if (c[0] < 0.22 * g) { const k = 1 - c[0] / (0.22 * g); f.d -= 0.0022 * k * k; f.tone += 0.25 * k; f.moss *= 1 - k; if (k > 0.6) { f.d += 0.0015; f.ink *= 0.7; } }
  f.moss = max(f.moss, g * 0.95 * sst(-0.2, 0.25, FX.fbm(x * 5, y * 9, z * 5 + seed, 3))); f.tone -= 0.12 * g;
};
// a running wave (Vitruvian scroll) in raised relief, from t0 up h, period P along s; its outline glows a little
const waveRelief = (t0, h, P = h * 2.4, glow = 0.45) => (f, ctx) => {
  const v = ctx.t - t0; if (v < -0.012 || v > h + 0.012) return;
  const u = ((ctx.s % P) + P) % P, cx = 0.6 * P, cy = 0.52 * h, R = 0.3 * h, k = min(1, u / cx);
  const base = 0.2 * h + (cy + R * 0.9 - 0.2 * h) * pow(k, 2.4) * (u < cx ? 1 : 0);
  const r = hypot(u - cx, v - cy), r2 = hypot(u - cx + P, v - cy);
  let sdf = min(v - base, r - R, r2 - R); sdf = max(sdf, 0.08 * h - v);
  FX.relief(f, sdf, 0.007); if (sdf < 0) { f.tone += 0.05; f.moss *= 0.6; } else f.ink *= 0.85;
  FX.engrave(f, abs(sdf), 0.007, 0.0012, glow * 0.6);
  for (const [rr, uu] of [[r, u - cx], [r2, u - cx + P]]) if (rr < R * 0.95) { const an = atan2(v - cy, uu), q = (an + PI) / (2 * PI); FX.engrave(f, abs(rr - R * (0.2 + 0.72 * q)), 0.007, 0.0022, glow); }
  FX.engrave(f, abs(v - 0.03 * h), 0.006, 0.0012, 0.2); FX.engrave(f, abs(v - 0.97 * h), 0.006, 0.0012, 0.2);
};
// a carved anchor: distance to its strokes, S tall, centred at 0, 0
function anchorD(x, y, S) {
  const k = S, sg = (ax, ay, bx, by) => FX.segD(x, y, ax * k, ay * k, bx * k, by * k);
  let d = min(sg(0, -0.42, 0, 0.36), sg(-0.2, 0.28, 0.2, 0.28));
  d = min(d, abs(hypot(x, y - 0.44 * k) - 0.07 * k));
  const r = hypot(x, y + 0.12 * k), an = atan2(x, -(y + 0.12 * k)); if (abs(an) < 1.25) d = min(d, abs(r - 0.33 * k));
  for (const sx of [-1, 1]) { const tx = sx * sin(1.25) * 0.33 * k, ty = -0.12 * k - cos(1.25) * 0.33 * k; d = min(d, FX.segD(x, y, tx, ty, tx + sx * 0.02 * k, ty + 0.13 * k), FX.segD(x, y, tx, ty, tx - sx * 0.08 * k, ty + 0.06 * k)); }
  return d;
}
// a lightning bolt: distance to a zig-zag from (0, H/2) down to (0, -H/2)
function boltD(x, y, H) { const p = [[0.05, 0.5], [-0.12, 0.08], [0.06, 0.1], [-0.1, -0.5]].map(([a, b]) => [a * H, b * H]); let d = 9; for (let i = 0; i < 3; i++) d = min(d, FX.segD(x, y, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1])); return d; }
// storm-grey ashlar
const ashlar = (seed, o = {}) => all(plain(seed, { tone: o.tone ?? 0.47, var: 0.85, course: o.course ?? 0.5, cuts: o.cuts ?? 0.78, pits: 45, cracks: 0.85, moss: 0.8, margin: 0, tool: { a: 0.9, pitch: 0.014, depth: 0.0009 } }), weather(seed, o.wet ?? 1));
// a carved stone frame round an arched opening o (distance d from its edge outward): a chamfer, a roll moulding,
// voussoir joints round the arch, a keystone with a copper star, and a projecting sill under a window
function frameF(f, u, v, o, isWin) {
  const d = archD(o, u, v); if (d > 0.36) return;
  if (d < 0.05) { f.d += 0.004 * (1 - d / 0.05); f.ink *= 0.85; }
  FX.relief(f, abs(d - 0.12) - 0.04, 0.005); FX.engrave(f, abs(d - 0.2), 0.006, 0.0016, 0.45); FX.engrave(f, abs(d - 0.27), 0.005, 0.0012, 0);
  if (d < 0.3) { f.tone += 0.05; f.moss *= 0.5; }
  if (v > o.spring) { const a = atan2(v - o.spring, u), j = abs(sin(a * 7.5)) * (d + 0.3); if (d > 0.02 && d < 0.3) FX.joint(f, j, 0.004, 0.5, [u, v, 0]); }
  else if (d > 0.02 && d < 0.3) { const m = ((v % 0.42) + 0.42) % 0.42; FX.joint(f, min(m, 0.42 - m), 0.004, 0.5, [u, v, 0]); }
  const at_ = archTop(o); FX.relief(f, max(abs(u) - 0.11, abs(v - at_ - 0.15) - 0.15), 0.006);
  goldStar(0, at_ + 0.15, 0.07, 0.03, { w: 0.008, glow: 1 })(f, { ...{}, s: u, t: v, p: [u, v, 0] });
  if (isWin) { FX.relief(f, max(abs(u) - o.w - 0.16, abs(v - o.v0 + 0.08) - 0.07), 0.008); if (v < o.v0 - 0.15 && v > o.v0 - 1.0 && abs(u) < o.w) f.tone += 0.08 * sst(0.4, 0.7, FX.fbm(u * 30, v * 2, 3, 2)); }
}

// ------------------------------------------------------------------ one storey of wall: one face (k = 0, at +z), outside and inside
const a0 = R0 * C18, a1 = R0 * Q * C18, h0 = a0 * T18, h1 = a1 * T18, Lo = hypot(HS, a1 - a0);
const a0i = a0 - TH, a1i = a1 - TH * Q, h0i = a0i * T18, h1i = a1i * T18, Li = hypot(HS, a1i - a0i);
const zO = v => a0 + (a1 - a0) * v / HS, zI = v => a0i + (a1i - a0i) * v / HS;
const outerF = (kind, seed) => (f, ctx) => {
  ashlar(seed)(f, ctx);
  const u = ctx.s - h0, v = ctx.t;
  waveRelief(0.3, 0.4, 1.0, 0.45)(f, ctx); FX.engrave(f, abs(v - (HS - 0.24)), 0.008, 0.0016, 0.25);
  if (kind === 'win') frameF(f, u, v, { ...WIN, v0: WIN.sill }, true);
  if (kind === 'door') { frameF(f, u, v, { ...DOOR, v0: 0 }, false); runeBand(archTop(DOOR) + 0.38, 0.1, 17)(f, { ...ctx, s: u + 3, t: v }); }
  if (kind === 'emb') {
    const cy = 2.0, r = hypot(u, v - cy);
    goldStar(0, cy, 0.42, 0.2, { w: 0.022, glow: 1, ring: true })(f, { ...ctx, s: u, t: v });
    if (r > 0.56 && r < 0.68) { const an = atan2(v - cy, u); FX.engrave(f, abs(r - 0.62 - 0.03 * sin(an * 10)), 0.008, 0.002, 0.6); }
    for (const sx of [-1, 1]) FX.engrave(f, boltD(u - sx * 0.62, v - cy, 0.5), 0.012, 0.0025, 1.0);
    runeBand(cy + 0.8, 0.1, 7)(f, ctx); runeBand(cy - 0.92, 0.1, 9)(f, ctx);
    FX.inlay(f, abs(v - (cy + 0.74)), 0.012, 0.6); FX.inlay(f, abs(v - (cy - 0.96)), 0.012, 0.6);
  }
  if (kind === 'b') { const d = anchorD(u, v - 2.1, 0.75); FX.engrave(f, d, 0.02, 0.003, 0.15); FX.engrave(f, abs(d - 0.03), 0.004, 0.001, 0); }
};
// inside: lime-washed stone, a painted sea-green wave frieze at the dado and under the ceiling, worn low down
const innerF = (kind, seed) => (f, ctx) => {
  plain(seed, { tone: 0.62, var: 0.5, course: 0.5, cuts: 0.45, pits: 25, cracks: 0.5, moss: 0.25, margin: 0, tool: { a: 0.6, pitch: 0.016, depth: 0.0006 } })(f, ctx);
  const u = ctx.s - h0i, v = ctx.t;
  f.tone -= 0.08 * sst(0.6, 0.0, v) * sst(0.3, 0.7, FX.fbm(ctx.s * 3, v * 4, seed, 2)); // scuffed skirting
  FX.inlay(f, abs(v - 0.9), 0.012, 0.25); waveRelief(3.15, 0.26, 0.7, 0.8)(f, ctx); FX.inlay(f, abs(v - 3.48), 0.01, 0.3);
  if (kind === 'iwin') { const d = archD({ ...WIN, v0: WIN.sill }, u, v); if (d < 0.2) { FX.engrave(f, abs(d - 0.1), 0.006, 0.0014, 0.6); f.tone += 0.05; } }
  if (kind === 'idoor') { const d = archD({ ...DOOR, v0: 0 }, u, v); if (d < 0.22) { FX.engrave(f, abs(d - 0.12), 0.007, 0.0016, 0.7); f.tone -= 0.05; } }
};
const holeWallsF = seed => all(plain(seed, { tone: 0.5, var: 0.6, pits: 30, cracks: 0.5, moss: 0.5, mossOpen: 0.4, cuts: 0.3, course: 0.42 }), (f, ctx) => { f.tone += 0.06 * sst(0.25, 0.0, ctx.t); });
function wallCharts(kind) {
  const L = [], out = [[0, 0], [2 * h0, 0], [h0 + h1, Lo], [h0 - h1, Lo]], inn = [[0, 0], [2 * h0i, 0], [h0i + h1i, Li], [h0i - h1i, Li]];
  const sO = Lo / HS, sI = Li / HS;
  const holesO = [], holesI = []; let outerO = out, outerI = inn, eO = ['inner', 'seam', 'seam', 'seam'], eI = eO;
  const fo = { o: [-h0, YB, a0], U: [1, 0, 0], V: [0, HS / Lo, (a1 - a0) / Lo] }, fi = { o: [h0i, YB, a0i], U: [-1, 0, 0], V: [0, HS / Li, (a1i - a0i) / Li] };
  if (kind === 'win') { const w = winPath(); holesO.push(ccw(w.map(([u, v]) => [h0 + u, v * sO]))); holesI.push(ccw(w.map(([u, v]) => [h0i + u, v * sI]))); }
  if (kind === 'door') {
    const d = doorPath();
    outerO = [[0, 0], ...d.map(([u, v]) => [h0 + u, v * sO]), [2 * h0, 0], [h0 + h1, Lo], [h0 - h1, Lo]];
    outerI = [[0, 0], ...d.map(([u, v]) => [h0i + u, v * sI]), [2 * h0i, 0], [h0i + h1i, Li], [h0i - h1i, Li]];
    eO = outerO.map((_, i) => i === 0 || i === d.length ? 'inner' : (i < d.length ? 'edge' : 'seam')); eI = eO;
  }
  const ik = kind === 'win' ? 'iwin' : kind === 'door' ? 'idoor' : 'ia';
  L.push(poly({ id: 'wo_' + kind, tag: 'tower', outer: outerO, holes: holesO, holeEdges: 'edge', edges: eO, frame: fo, field: outerF(kind, 30 + 'abwed'.indexOf(kind[0]) * 3), sub: 1, dens: kind === 'a' ? 0.95 : 1.0, inst: [] }));
  if (kind === 'a' || kind === 'win' || kind === 'door') L.push(poly({ id: 'wi_' + ik, tag: 'inside', outer: outerI, holes: holesI, holeEdges: 'edge', edges: eI, frame: fi, field: innerF(ik, 60 + ik.length), sub: 1, dens: 0.5, pal: 4, inst: [] }));
  // the opening's own walls, through the thickness: a strip round its edge, outside face to inside face
  const path = kind === 'win' ? winPath().concat([winPath()[0]]) : kind === 'door' ? doorPath() : null;
  if (path) {
    const seg = [], cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const S = cum[cum.length - 1];
    const P = (s, t) => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const q = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), u = path[i - 1][0] + (path[i][0] - path[i - 1][0]) * q, v = path[i - 1][1] + (path[i][1] - path[i - 1][1]) * q; const z = zO(v) + (zI(v) - zO(v)) * t / TH; return [u, YB + v, z]; };
    L.push(grid({ id: 'wr_' + kind, tag: 'tower', S, T: TH, nu: path.length - 1, nv: 1, P, flip: kind === 'door', field: holeWallsF(70 + kind.length), edges: { s0: kind === 'door' ? 'inner' : 'seam', s1: kind === 'door' ? 'inner' : 'seam', t0: 'edge', t1: 'edge' }, dens: 0.75, inst: [] }));
  }
  return L;
}

// ------------------------------------------------------------------ floors: a ten-sided wedge, copied ten times round
const wedge = R => ccw([[0, 0], [R * S18, -R * C18], [-R * S18, -R * C18]]);
const plankF = seed => (f, ctx) => {
  const { s, t } = ctx, row = floor(-t / 0.19), v = (-t / 0.19) - row;
  FX.stone(f, ctx, { seed, tone: 0.5, var: 0.35, grain: 0.0, rough: 0.0003, pits: 0, cracks: 0.1, wear: 0.4, moss: 0, veins: 0 });
  f.tone += 0.18 * (FX.fbm(s * 1.2 + row * 7.3, -t * 40, seed, 3) - 0.5) + 0.1 * FX.noise(row * 3.7, seed, 1);   // grain along the board
  if (v < 0.035 || v > 0.965) { f.d += 0.0025; f.ink *= 0.55; f.tone -= 0.12; }
  const L = 1.6, off = (row * 0.61) % L, bj = abs(((s + off) % L + L) % L - L / 2) - L / 2; if (bj > -0.006) { f.d += 0.002; f.ink *= 0.6; }
  for (const vv of [0.3, 0.7]) { const nx = ((s + off) % L + L) % L; for (const nn of [0.04, L - 0.04]) if (hypot(nx - nn, (v - vv) * 0.19) < 0.007) { f.metal = max(f.metal, 0.7); f.d -= 0.0006; } }
  f.tone -= 0.1 * sst(0.0, 1.2, hypot(s, t) < 1.4 ? 1.4 - hypot(s, t) : 0); // worn paler/darker near the middle
};
const flagF = (seed, sigil) => (f, ctx) => {
  const { s, t } = ctx, r = hypot(s, t), an = atan2(s, -t);
  FX.stone(f, ctx, { seed, tone: 0.5, var: 0.7, grain: 0.3, rough: 0.0005, pits: 35, cracks: 0.7, wear: 1, joint: 0.004, moss: 0.35, mossOpen: 0.15 });
  for (const rr of [0.95, 1.75]) FX.joint(f, abs(r - rr), 0.004, 0.4, ctx.p);
  if (r > 0.95) FX.joint(f, abs(an) * r, 0.004, 0.4, ctx.p); if (r > 1.75) FX.joint(f, abs(abs(an) - 9 * DEG) * r, 0.004, 0.4, ctx.p);
  if (sigil) {
    // a rune circle cut into the floor: two rings of runes, a ten-pointed star, sea-green glow
    for (const rr of [0.55, 0.62, 1.3, 1.42]) FX.engrave(f, abs(r - rr), 0.008, 0.0022, 1.0);
    if (r > 1.31 && r < 1.41) FX.runes(f, an * 1.36, r, 1.31, 0.1, seed, 0.07);
    FX.engrave(f, FX.starD(s, t, 1.25, 0.62, 10, 0), 0.01, 0.0025, 0.9);
    if (abs(an) < 4 * DEG && r > 1.5 && r < 1.7) FX.carve(f, hypot(s, -t - 1.6 * C18) - 0.05, 0.003, 0.6, 1.0);
  } else {
    // a compass rose of copper inlay under the kitchen's feet
    FX.inlay(f, abs(r - 0.6), 0.012, 0.35); FX.inlay(f, FX.starD(s, t, 0.58, 0.16, 10, 0) < 0 ? 9 : abs(FX.starD(s, t, 0.58, 0.16, 10, 0)), 0.008, 0.3);
  }
};
const ceilF = seed => (f, ctx) => { plankF(seed)(f, ctx); f.tone -= 0.12; f.ink *= 0.9; };

// ------------------------------------------------------------------ the slate roof field (s down the slope, t along)
const slateF = seed => (f, ctx) => {
  const { s, t } = ctx, [x, y, z] = ctx.p;
  FX.stone(f, ctx, { seed, tone: 0.42, var: 0.6, grain: 0.2, rough: 0.0004, pits: 0, cracks: 0.3, wear: 0.6, moss: 0.9 });
  const rowH = 0.2, sl = s + 2, row = floor(sl / rowH), v = (sl - row * rowH) / rowH, off = (row % 2) * 0.14, w = 0.28;
  const cu = t + off + 0.02 * sin(row * 7.1), j = abs(cu - round(cu / w) * w);
  f.d -= 0.005 * v; if (v > 0.93) { f.d += 0.004; f.ink *= 0.55; f.tone -= 0.1; }
  if (j < 0.006) { f.d += 0.002; f.ink *= 0.7; }
  f.tone += 0.08 * FX.noise(row * 3.1 + seed, round(cu / w) * 5.3, 1);
  if (FX.noise(row * 1.7, round(cu / w) * 2.9, 7) > 0.55 && v > 0.7 && j < 0.08) { f.d += 0.003; f.tone -= 0.12; }
  f.moss = max(f.moss, 0.9 * sst(0.25, 0.55, FX.fbm(x * 3, y * 3 + seed, z * 3, 3)));
};

export function charts() {
  const L = [];
  // ---------------------------------------------------------------- the rock terrace: ten sides of sea-battered stone
  const TR = { R: 5.6, y0: -0.6 };
  const riser = v => all(plain(10 + v, { tone: 0.44, var: 1.0, pits: 50, cracks: 1.2, course: 0.36, cuts: 0.9, tool: { a: 0.4, pitch: 0.016, depth: 0.0012 }, moss: 0.95 }), seaFoot(TR.y0, 0.75, 3 + v), waveRelief(0.58, 0.36, 0.9, 0.4));
  const tread = (f, ctx) => {
    plain(14, { tone: 0.46, pits: 40, moss: 1, mossOpen: 0.45, cracks: 1.0, tool: { a: 0, pitch: 0.016, depth: 0.0009 } })(f, ctx);
    FX.inlay(f, abs(ctx.t - 0.14), 0.026, 0.55);
    const cell = 0.62, j = abs(ctx.s - round(ctx.s / cell) * cell); if (ctx.t > 0.24) FX.joint(f, j, 0.004, 0.9, ctx.p);
    FX.joint(f, abs(ctx.t - 0.24), 0.004, 0.8, ctx.p); FX.joint(f, abs(ctx.t - 1.3), 0.004, 0.8, ctx.p);
    const sl = 2 * TR.R * sin(PI / 10); goldStar(sl / 2, 0.62, 0.15, 0.065, { w: 0.014, glow: 1 })(f, ctx);
    f.tone -= 0.07 * sst(1.2, 2.2, ctx.t);
  };
  L.push(...nBlock({ n: 10, R: TR.R, y0: TR.y0, y1: YB, side: riser, variants: 2, top: tread, topTo: R0 - 0.04, id: 'ter', tag: 'terrace', dens: 0.7, topDens: 0.7 }));
  // three steps up to the terrace in front of the cottage door
  for (let i = 0; i < 3; i++) L.push(...box({ w: 2.3 - i * 0.1, d: 0.3 * (3 - i) + 0.05, y0: -0.1, y1: 0.15 * (i + 1), front: all(plain(124 + i, { tone: 0.48, moss: 0.9, margin: 0.02 }), seaFoot(-0.1, 0.12, 4)), top: all(plain(127, { tone: 0.5, moss: 0.9, mossOpen: 0.3 }), goldLine(0.06, 0.012, 0.4)), place: at(0, 0, TR.R * C18 + (0.3 * (3 - i) + 0.05) / 2 - 0.05), id: 'fst' + i, tag: 'terrace', dens: 0.8 }));

  // ---------------------------------------------------------------- the battered foot of the tower (not where the cottage is)
  L.push(...prismSides({ n: 10, R0: R0 + 0.26, R1: R0 * (1 + (Q - 1) * 0.65 / HS) + 0.005, y0: YB, y1: YB + 0.65, field: all(ashlar(20, { course: 0.32 }), seaFoot(YB, 0.45, 5), goldLine(0.5, 0.014, 0.5)), id: 'foot', tag: 'tower', dens: 0.9, only: [2, 3, 4, 5, 6, 7, 8] }));

  // ---------------------------------------------------------------- five storeys of wall
  const kinds = ['a', 'b', 'win', 'emb', 'door'], wc = {};
  for (const k of kinds) wc[k] = wallCharts(k);
  const innerOf = { a: 'a', b: 'a', emb: 'a', win: 'win', door: 'door' };
  for (let j = 0; j < NS; j++) for (let k = 0; k < 10; k++) {
    const kind = KIND[j][k], m = storeyM(j, k);
    wc[kind][0].inst.push(m);
    const ik = innerOf[kind]; wc[ik].find(c => c.id.startsWith('wi_')).inst.push(m);
    const rv = wc[kind].find(c => c.id.startsWith('wr_')); if (rv) rv.inst.push(m);
  }
  for (const k of kinds) for (const c of wc[k]) if (c.inst.length) L.push(c);

  // ---------------------------------------------------------------- string courses at every floor (with gaps where the stair lands)
  const bandFace = (y, Rr, id, field) => { const a = Rr * C18, h = a * T18; return [poly({ id, tag: 'tower', outer: [[0, 0], [2 * h, 0], [2 * h, 0.32], [0, 0.32]], edges: ['edge', 'seam', 'edge', 'seam'], frame: { o: [-h, y - 0.15, a], U: [1, 0, 0], V: [0, 1, 0] }, field, dens: 0.9, inst: [] }), poly({ id: id + 't', tag: 'tower', outer: [[0, 0], [2 * h, 0], [2 * h - 0.15 * T18, 0.15], [0.15 * T18, 0.15]], edges: ['edge', 'seam', 'inner', 'seam'], frame: { o: [-h, y + 0.17, a], U: [1, 0, 0], V: [0, 0, -1] }, field: plain(43, { tone: 0.5, moss: 1, mossOpen: 0.5 }), dens: 0.5, inst: [] }), poly({ id: id + 'u', tag: 'tower', outer: [[0.15 * T18, 0], [2 * h - 0.15 * T18, 0], [2 * h, 0.15], [0, 0.15]], edges: ['inner', 'seam', 'edge', 'seam'], frame: { o: [-h, y - 0.15, a - 0.15], U: [1, 0, 0], V: [0, 0, 1] }, field: plain(44, { tone: 0.35 }), dens: 0.3, inst: [] })]; };
  const band = bandFace(YB, R0 + 0.15 / C18, 'band', all(plain(40, { tone: 0.5, pits: 40, moss: 0.8, mossOpen: 0.3 }), waveRelief(0.03, 0.26, 0.7, 0.6)));
  for (let j = 1; j < NS; j++) { const dk = DOORF[j]; for (let k = 0; k < 10; k++) if (k !== dk && k !== (dk + 9) % 10) for (const c of band) c.inst.push(storeyM(j, k)); }
  L.push(...band);

  // ---------------------------------------------------------------- floors and ceilings inside
  const wedgeChart = (id, R, y, field, dens, pal, down = false) => poly({ id, tag: 'floors', outer: down ? ccw(wedge(R).map(([s, t]) => [s, -t])) : wedge(R), edges: ['seam', 'edge', 'seam'], frame: down ? { o: [0, y, 0], U: [1, 0, 0], V: [0, 0, 1] } : { o: [0, y, 0], U: [1, 0, 0], V: [0, 0, -1] }, field, dens, pal, sub: 1, inst: [] });
  const ring10 = (j, y = 0) => Array.from({ length: 10 }, (_, k) => at(0, y, 0).multiply(rotY(k * SEG)).multiply(sc(pow(Q, j), 1, pow(Q, j))));
  const fl0 = wedgeChart('fl0', R0 - 0.02, YB, flagF(150, false), 0.55, 0); fl0.inst = ring10(0); L.push(fl0);
  const flp = wedgeChart('flp', R0 - 0.02, YB, plankF(152), 0.5, 3); flp.inst = [1, 2, 4].flatMap(j => ring10(j, j * HS)); L.push(flp);
  const fl3 = wedgeChart('fl3', R0 - 0.02, YB, flagF(154, true), 0.6, 0); fl3.inst = ring10(3, 3 * HS); L.push(fl3);
  // ceilings: oak boards under every floor (and under the tower's top), hidden in the wall at their edge
  const Ric = (R0 - TH / C18) + 0.1, ceil = wedgeChart('ceil', Ric, YB + HS - 0.3, ceilF(156), 0.3, 3, true); ceil.inst = [0, 1, 2, 3, 4].flatMap(j => ring10(j, j * HS).map(m => m.multiply(sc(1 + (Q - 1) * (HS - 0.3) / HS, 1, 1 + (Q - 1) * (HS - 0.3) / HS)))); L.push(ceil);
  // the tower's top: the lantern-room floor and the roof round it (stone), with a rune ring
  const capF = all(flagF(158, false), (f, ctx) => { const r = hypot(ctx.s, ctx.t); FX.inlay(f, abs(r - 1.98), 0.014, 0.6); f.moss = max(f.moss, 0.4 * sst(1.9, 2.3, r)); });
  const tcap = wedgeChart('tcap', R0 - 0.02, YB, capF, 0.5, 0); tcap.inst = ring10(5, 5 * HS); L.push(tcap);

  // ---------------------------------------------------------------- the stair: treads, landings, parapet and soffit
  const treadF = (f, ctx) => {
    plain(50, { tone: 0.5, pits: 40, cracks: 0.6, moss: 0.8, mossOpen: 0.25, tool: { a: 0.3, pitch: 0.013, depth: 0.0008 } })(f, ctx);
    const r = hypot(ctx.s, ctx.t), wl = (ST.rin + ST.rpi) / 2 + 0.15; f.d += 0.0025 * sst(0.5, 0.0, abs(r - wl)); f.tone -= 0.06 * sst(0.4, 0, abs(r - wl));
    FX.inlay(f, ctx.ed.edge < 0.2 && r > ST.rin + 0.25 && r < ST.rpi - 0.05 ? abs(ctx.ed.edge - 0.05) : 9, 0.016, 0.35);
  };
  const stepSide = all(plain(52, { tone: 0.46, pits: 40, cracks: 0.7, moss: 0.9, margin: 0.015 }), weather(53, 0.7));
  const wedgeOut = (a, r0, r1) => { const pts = []; for (let i = 0; i <= 4; i++) { const q = -a / 2 + a * i / 4; pts.push([r1 * sin(q), -r1 * cos(q)]); } for (let i = 4; i >= 0; i--) { const q = -a / 2 + a * i / 4; pts.push([r0 * sin(q), -r0 * cos(q)]); } return ccw(pts); };
  const stepL = slab({ outline: wedgeOut(ST.dth * 1.06, ST.rin, ST.rpi + 0.1), z0: -(ST.rise + 0.16), z1: 0, back: false, sub: 0, front: treadF, side: stepSide, place: rotX(-PI / 2), id: 'st', tag: 'stair', dens: 0.85, sideDens: 0.7 });
  L.push(...copies(stepL, TREADS.map(t => at(0, t.top, 0).multiply(rotY(t.th)).multiply(sc(t.k, 1, t.k)))));
  const landF = (f, ctx) => { treadF(f, ctx); const r = hypot(ctx.s, ctx.t), an = atan2(ctx.s, -ctx.t); FX.joint(f, abs(an) * r, 0.004, 0.6, ctx.p); goldStar(0, -(ST.rin + ST.rpi) / 2, 0.22, 0.1, { w: 0.014, glow: 1, ring: true })(f, ctx); };
  const landL = slab({ outline: wedgeOut(ST.land, ST.rin, ST.rpi + 0.1), z0: -0.5, z1: 0, back: false, sub: 1, front: landF, side: stepSide, place: rotX(-PI / 2), id: 'ld', tag: 'stair', dens: 0.8, sideDens: 0.6 });
  L.push(...copies(landL, [1, 2, 3, 4].map(j => at(0, FL[j] - 0.004, 0).multiply(rotY(landC(j))).multiply(sc(pow(Q, j), 1, pow(Q, j))))));
  // the parapet and soffit: one landing's worth and one flight's worth, copied storey by storey
  const hFl = phi => phi <= ST.land ? 0 : HS * (phi - ST.land) / ST.fl;
  const helix = (rB, yOff, phi0, phi1) => (s, t, S) => { const phi = phi0 + (phi1 - phi0) * s / S, y = YB + hFl(phi) + yOff(t), r = rB(t) * (1 + (Q - 1) * (y - YB) / HS), th = ST.th0 + phi; return [r * sin(th), y, r * cos(th)]; };
  const parOF = (f, ctx) => { plain(60, { tone: 0.48, pits: 45, cracks: 0.8, moss: 0.9, course: 0.42, cuts: 0.85 })(f, ctx); weather(61, 0.8)(f, ctx); waveRelief(0.5, 0.4, 0.95, 0.55)(f, ctx); FX.inlay(f, abs(ctx.t - 0.08), 0.014, 0.5); goldStar(1.0, 1.25, 0.07, 0.03, { w: 0.009, glow: 1 })(f, { ...ctx, s: ((ctx.s % 2) + 2) % 2 }); };
  const parIF = all(plain(62, { tone: 0.5, pits: 40, cracks: 0.6, moss: 0.8, mossOpen: 0.3, course: 0.5, cuts: 0.7 }), weather(63, 0.5), (f, ctx) => FX.engrave(f, abs(ctx.t - 1.05), 0.006, 0.0014, 0.35));
  const capF2 = all(plain(64, { tone: 0.55, moss: 1, mossOpen: 0.6, cuts: 0.6 }), (f, ctx) => FX.inlay(f, abs(ctx.t - 0.12), 0.012, 0.6));
  const sofF = all(plain(66, { tone: 0.36, pits: 40, cracks: 0.6, moss: 0.6 }), (f, ctx) => FX.joint(f, abs(ctx.s - round(ctx.s / 0.5) * 0.5), 0.004, 0.7, ctx.p));
  const PH = 1.05, PB = 0.75, PW = ST.rout - ST.rpi;
  for (const [nm, phi0, phi1, nu, js] of [['L', 0, ST.land, 6, [1, 2, 3, 4]], ['F', ST.land, ST.per, 18, [0, 1, 2, 3, 4]]]) {
    const S = ST.rout * (phi1 - phi0), Si = ST.rpi * (phi1 - phi0), Ss = ((ST.rin + ST.rout) / 2) * (phi1 - phi0);
    const mats = js.map(j => at(0, j * HS, 0).multiply(rotY(j * ST.per)).multiply(sc(pow(Q, j), 1, pow(Q, j))));
    const mk = (id, SS, T, P, field, flip, dens, edges) => grid({ id, tag: 'stair', S: SS, T, nu, nv: 1, P: (s, t) => P(s, t, SS), flip, field, edges, dens, inst: mats });
    L.push(mk('po' + nm, S, PH + PB, helix(() => ST.rout, t => PH - t, phi0, phi1), parOF, true, 0.85, { s0: 'seam', s1: 'seam', t0: 'edge', t1: 'edge' }));
    L.push(mk('pi' + nm, Si, PH + 0.3, helix(() => ST.rpi, t => -0.3 + t, phi0, phi1), parIF, true, 0.6, { s0: 'seam', s1: 'seam', t0: 'inner', t1: 'edge' }));
    L.push(mk('pc' + nm, Si, PW, helix(t => ST.rpi + t, () => PH, phi0, phi1), capF2, true, 0.7, { s0: 'seam', s1: 'seam', t0: 'edge', t1: 'edge' }));
    L.push(mk('so' + nm, Ss, ST.rout - ST.rin + 0.05, helix(t => ST.rin - 0.05 + t, () => -PB, phi0, phi1), sofF, false, 0.35, { s0: 'seam', s1: 'seam', t0: 'inner', t1: 'edge' }));
  }
  // the stair's foot: a newel block on the terrace, a carved copper star and a wave on its face
  L.push(...box({ w: 0.5, d: 0.5, y0: YB, y1: YB + 1.3, front: all(plain(68, { tone: 0.5, margin: 0.02, moss: 0.8 }), goldStar(0.25, 0.9, 0.11, 0.05, { w: 0.01, glow: 1 }), waveRelief(0.2, 0.24, 0.5, 0.5)), top: plain(69, { tone: 0.52, moss: 1, mossOpen: 0.5 }), place: rotY(ST.th0 + ST.land - 2 * DEG).multiply(at(0, 0, ST.rout - 0.2)), id: 'newel', tag: 'stair', dens: 0.9 }));

  // ---------------------------------------------------------------- the gallery: corbels, floor, parapet (faces 1..7), the roof walk's guard (8, 9, 0)
  const k5 = pow(Q, NS), apT = Ap(YT), apG = ST.rout * k5, RG = apG / C18, gy0 = YT - 0.4;
  const gFaces = [1, 2, 3, 4, 5, 6, 7], gM = gFaces.map(k => rotY(k * SEG));
  const trap = (r0, r1) => [[-r0 * T18, -r0], [r0 * T18, -r0], [r1 * T18, -r1], [-r1 * T18, -r1]].map(([x, z]) => [x, z]); // (s, t) = (x, -z) with z = r
  const gfF = (f, ctx) => {
    const { s, t } = ctx, r = -t;
    FX.stone(f, ctx, { seed: 70, tone: 0.48, var: 0.7, grain: 0.3, rough: 0.0005, pits: 40, cracks: 0.8, wear: 1, joint: 0.004, moss: 0.9, mossOpen: 0.3 });
    FX.joint(f, abs(r - (apT + apG) / 2), 0.004, 0.8, ctx.p); FX.joint(f, abs(s - round(s / 0.55) * 0.55), 0.004, 0.8, ctx.p);
    FX.inlay(f, abs(r - (apG - 0.45)), 0.016, 0.6); f.tone -= 0.08 * sst(apT + 0.4, apT, r);
  };
  L.push(poly({ id: 'gfl', tag: 'gallery', outer: ccw(trap(apT - 0.06, apG)), edges: ['seam', 'seam', 'seam', 'seam'], frame: { o: [0, YT, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: gfF, dens: 0.7, sub: 1, inst: gM }));
  L.push(poly({ id: 'gfu', tag: 'gallery', outer: ccw(trap(apT - 0.06, apG).map(([s, t]) => [s, -t])), edges: ['seam', 'seam', 'seam', 'seam'], frame: { o: [0, gy0, 0], U: [1, 0, 0], V: [0, 0, 1] }, field: plain(71, { tone: 0.34, moss: 0.6 }), dens: 0.3, sub: 1, inst: gM }));
  // a straight parapet along a ten-gon side at apothem ap (outer face), from y0 to y1, w thick
  const parapet = (id, ap, y0, y1, w, fieldO, faces, tag = 'gallery') => {
    const h = ap * T18, hI = (ap - w) * T18, mats = faces.map(k => rotY(k * SEG));
    return [
      poly({ id: id + 'o', tag, outer: [[0, 0], [2 * h, 0], [2 * h, y1 - y0], [0, y1 - y0]], edges: ['edge', 'seam', 'edge', 'seam'], frame: { o: [-h, y0, ap], U: [1, 0, 0], V: [0, 1, 0] }, field: fieldO, dens: 0.9, inst: mats }),
      poly({ id: id + 'i', tag, outer: [[0, 0], [2 * hI, 0], [2 * hI, y1 - YT], [0, y1 - YT]], edges: ['inner', 'seam', 'edge', 'seam'], frame: { o: [hI, YT, ap - w], U: [-1, 0, 0], V: [0, 1, 0] }, field: all(plain(76, { tone: 0.46, moss: 0.9, cuts: 0.6 }), weather(77, 0.6)), dens: 0.55, inst: mats }),
      poly({ id: id + 'c', tag, outer: ccw(trap(ap - w - 0.03, ap + 0.04)), edges: ['edge', 'seam', 'edge', 'seam'], frame: { o: [0, y1, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: all(plain(78, { tone: 0.54, moss: 1, mossOpen: 0.6 }), (f, ctx) => FX.inlay(f, abs(-ctx.t - (ap - w / 2)), 0.012, 0.6)), dens: 0.7, sub: 1, inst: mats }),
    ];
  };
  const parF = (f, ctx) => {
    plain(74, { tone: 0.5, pits: 40, moss: 0.85, margin: 0.02, cuts: 0.6 })(f, ctx); weather(75, 0.8)(f, ctx);
    const sm = apG * T18; goldStar(sm, 0.9, 0.17, 0.08, { w: 0.014, glow: 1, ring: true })(f, ctx);
    for (const dx of [-0.65, 0.65]) { const d = anchorD(ctx.s - sm - dx, ctx.t - 0.9, 0.42); FX.engrave(f, d, 0.016, 0.0025, 0.35); }
    moonBand(0.06, 0.24, 3, 0.3)(f, ctx); FX.engrave(f, abs(ctx.t - 1.36), 0.007, 0.0016, 0.3);
  };
  L.push(...parapet('gp', apG, gy0, YT + 1.05, 0.22, parF, gFaces));
  L.push(...parapet('rp', apT, YT - 0.02, YT + 1.05, 0.24, all(ashlar(79), (f, ctx) => goldStar(apT * T18, 0.6, 0.1, 0.045, { w: 0.01, glow: 1 })(f, ctx)), [8, 9, 0], 'gallery'));
  // the guard across the gallery's end where it looks down onto the stair, and end piers
  { const r0 = apT - 0.05, r1 = RG - 0.05; L.push(...box({ w: 0.26, d: r1 - r0, y0: gy0, y1: YT + 1.05, front: all(plain(80, { tone: 0.5, moss: 0.8, margin: 0.02 }), weather(81, 0.6)), top: plain(82, { tone: 0.54, moss: 1, mossOpen: 0.6 }), place: rotY(270 * DEG).multiply(at(0, 0, (r0 + r1) / 2)), id: 'gend', tag: 'gallery', dens: 0.7 })); }
  const pier = box({ w: 0.38, d: 0.38, y0: gy0, y1: YT + 1.4, front: all(plain(83, { tone: 0.5, margin: 0.02, moss: 0.8 }), goldStar(0.19, 1.45, 0.08, 0.035, { w: 0.01, glow: 1 })), top: plain(84, { tone: 0.54, moss: 1, mossOpen: 0.6 }), id: 'pier', tag: 'gallery', dens: 0.8 });
  L.push(...copies(pier, [rotY(18 * DEG).multiply(at(0, 0, RG - 0.18)), rotY(270 * DEG).multiply(at(0, 0, RG - 0.18))]));
  // corbels: two under every gallery face
  const corb = ccw([[apT - 0.2, 0], [apT + 0.1, 0], [apT + 0.35, 0.14], [apT + 0.62, 0.34], [apT + 0.95, 0.5], [apG - 0.02, 0.62], [apG - 0.02, 0.8], [apT - 0.2, 0.8]]);
  const corbF = all(plain(85, { tone: 0.5, pits: 40, moss: 0.8, margin: 0.015 }), weather(86, 0.6), (f, ctx) => goldStar(apT + 0.7, 0.62, 0.05, 0.022, { w: 0.008, glow: 1 })(f, ctx));
  const corbL = slab({ outline: corb, z0: -0.13, z1: 0.13, front: corbF, side: plain(87, { tone: 0.46, moss: 0.8 }), place: at(0, gy0 - 0.8, 0).multiply(rotY(-PI / 2)), id: 'corb', tag: 'gallery', dens: 0.8, sideDens: 0.6 });
  L.push(...copies(corbL, gFaces.flatMap(k => [rotY(k * SEG - 9 * DEG), rotY(k * SEG + 9 * DEG)])));
  // a rune band under the corbels (only where the stair is not)
  const band2 = bandFace(YT - 1.35, Rc(YT - 1.35) / R0 * (R0 + 0.12 / C18) , 'bnd2', all(plain(41, { tone: 0.5, pits: 40, moss: 0.8, mossOpen: 0.3 }), runeBand(0.08, 0.15, 5)));
  for (const c of band2) { c.inst = [1, 2, 3, 4, 5, 6, 7].map(k => rotY(k * SEG)); L.push(c); }

  // ---------------------------------------------------------------- the lantern room: a low stone wall with a door, copper cornice, dome
  const RL = 1.95, LW = 0.26, ld1 = YT + 0.95, lc0 = ld1 + 2.5, lc1 = lc0 + 0.26, aL = RL * C18, aLi = aL - LW;
  const drumO = (f, ctx) => { plain(90, { tone: 0.5, pits: 40, moss: 0.8, margin: 0.02 })(f, ctx); moonBand(0.22, 0.42, 4, 0.6)(f, ctx); goldLine(0.1, 0.012, 0.6)(f, ctx); };
  const lfaces = [0, 2, 3, 4, 5, 6, 7, 8, 9], lM = lfaces.map(k => rotY(k * SEG));
  L.push(poly({ id: 'ldo', tag: 'lantern', outer: [[0, 0], [2 * aL * T18, 0], [2 * aL * T18, 0.95], [0, 0.95]], edges: ['inner', 'seam', 'edge', 'seam'], frame: { o: [-aL * T18, YT, aL], U: [1, 0, 0], V: [0, 1, 0] }, field: drumO, dens: 0.9, inst: lM }));
  L.push(poly({ id: 'ldi', tag: 'lantern', outer: [[0, 0], [2 * aLi * T18, 0], [2 * aLi * T18, 0.95], [0, 0.95]], edges: ['inner', 'seam', 'edge', 'seam'], frame: { o: [aLi * T18, YT, aLi], U: [-1, 0, 0], V: [0, 1, 0] }, field: all(plain(91, { tone: 0.55, moss: 0.3, margin: 0.02 }), goldLine(0.8, 0.012, 0.8)), dens: 0.5, inst: lM }));
  L.push(poly({ id: 'ldt', tag: 'lantern', outer: ccw(trap(aLi, aL + 0.02)), edges: ['edge', 'seam', 'edge', 'seam'], frame: { o: [0, ld1, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: plain(93, { tone: 0.5, moss: 0.4 }), dens: 0.5, sub: 1, inst: lM }));
  // the door gap's two jamb ends (face 1 is open): the end of face 0's wall at 18 degrees, the start of face 2's at 54
  for (const [nm, a, sgn] of [['l', 18 * DEG, 1], ['r', 54 * DEG, -1]]) {
    const ro = RL, ri = RL - LW / C18, ox = [ro * sin(a), ro * cos(a)], ix = [ri * sin(a), ri * cos(a)], L_ = hypot(ox[0] - ix[0], ox[1] - ix[1]);
    const fr = sgn > 0 ? { o: [ox[0], YT, ox[1]], U: [(ix[0] - ox[0]) / L_, 0, (ix[1] - ox[1]) / L_], V: [0, 1, 0] } : { o: [ix[0], YT, ix[1]], U: [(ox[0] - ix[0]) / L_, 0, (ox[1] - ix[1]) / L_], V: [0, 1, 0] };
    L.push(poly({ id: 'ldj' + nm, tag: 'lantern', outer: [[0, 0], [L_, 0], [L_, 0.95], [0, 0.95]], edges: ['edge', 'edge', 'edge', 'edge'], frame: fr, field: plain(94, { tone: 0.5, moss: 0.5 }), dens: 0.6 }));
  }
  L.push(...nBlock({ n: 10, R: RL + 0.16, y0: lc0, y1: lc1, side: all(plain(95, { tone: 0.55, pits: 20, cracks: 0.2, moss: 0.6, margin: 0.01 }), (f, ctx) => { for (const k of [0.05, 0.2]) FX.engrave(f, abs(ctx.t - k), 0.006, 0.0014, 0.3); const sx = ctx.s - round(ctx.s / 0.12) * 0.12; if (ctx.t > 0.08 && ctx.t < 0.17) FX.relief(f, hypot(sx, ctx.t - 0.125) - 0.016, 0.003); }), top: plain(96, { tone: 0.5, moss: 0.6 }), topTo: RL - 0.08, underTo: RL - 0.1, under: plain(97, { tone: 0.35 }), pal: 1, id: 'corn', tag: 'lantern', dens: 0.9 }));
  // the lantern's ceiling: a copper sky with a ten-pointed star (seen from inside)
  const lceil = poly({ id: 'lceil', tag: 'lantern', outer: ccw(wedge(RL - 0.08).map(([s, t]) => [s, -t])), edges: ['seam', 'edge', 'seam'], frame: { o: [0, lc0 - 0.005, 0], U: [1, 0, 0], V: [0, 0, 1] }, field: all(plain(98, { tone: 0.45, moss: 0.3 }), (f, ctx) => { const r = hypot(ctx.s, ctx.t); FX.engrave(f, FX.starD(ctx.s, ctx.t, 1.5, 0.7, 10, 0), 0.012, 0.002, 1.0); FX.inlay(f, abs(r - 0.45), 0.014, 0.8); }), dens: 0.5, pal: 1, sub: 1, inst: Array.from({ length: 10 }, (_, k) => rotY(k * SEG)) });
  L.push(lceil);
  const DR = RL - 0.08, dp = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI / 2; dp.push([DR * cos(a) * (1 - 0.12 * sin(a * 2)), lc1 + 1.95 * sin(a) * (1 + 0.08 * (1 - cos(a)))]); } dp[dp.length - 1][0] = 0.001;
  const domeF = (f, ctx) => {
    const [x, y, z] = ctx.p, sw = DR * 2 * PI / 10, e = min(ctx.s, sw - ctx.s);
    FX.stone(f, ctx, { seed: 98, tone: 0.55, var: 0.5, grain: 0, rough: 0.00035, pits: 0, cracks: 0, wear: 0.3, moss: 0.8, veins: 0 });
    f.tone += 0.15 * (FX.fbm(x * 2, y * 1.2, z * 2, 3));
    const drip = sst(0.2, 0.55, FX.fbm(ctx.s * 9, y * 0.8, 4, 3)); f.tone += 0.12 * drip; f.moss = max(f.moss, 0.55 * drip * sst(0.6, 0.0, ctx.t / 2.6));
    if (e < 0.05) { const k = sst(0.05, 0.02, e); f.d -= 0.006 * k; f.metal = max(f.metal, 0.6 * k); f.tone += 0.05 * k; }
    const lap = ctx.t - round(ctx.t / 0.42) * 0.42; if (abs(lap) < 0.006) { f.d += 0.0015; f.ink *= 0.8; }
    if (abs(e - 0.08) < 0.012) { const q = ctx.t - round(ctx.t / 0.09) * 0.09; if (abs(q) < 0.012) f.d -= 0.002 * sst(0.012, 0.004, hypot(e - 0.08, q)); }
    if (ctx.t < 0.5) FX.inlay(f, abs(ctx.t - 0.22), 0.02, 0.7);
  };
  L.push(...lathe({ profile: dp, seg: 10, nu: 4, nv: 14, field: domeF, pal: 1, id: 'dome', tag: 'lantern', dens: 0.9, edges: { t0: 'inner', t1: 'edge' } }));

  // ---------------------------------------------------------------- the keeper's cottage: whitewashed stone, a slate roof
  const C = COT, CE = YB + C.eave, CR = YB + C.ridge, [dw, dsp, dtop] = C.door;
  const lime = seed => all(plain(seed, { tone: 0.66, var: 0.55, pits: 30, cracks: 0.7, course: 0.32, cuts: 0.55, moss: 0.8, margin: 0 }), weather(seed, 0.9), grounded(YB, 0.35, seed));
  const limeIn = seed => all(plain(seed, { tone: 0.7, var: 0.4, pits: 20, cracks: 0.4, course: 0.32, cuts: 0.35, moss: 0.2, margin: 0 }), (f, ctx) => { FX.inlay(f, abs(ctx.p[1] - YB - 1.0), 0.01, 0.25); });
  const doorPts = [[-dw, YB], [-dw, YB + dsp]];
  for (let i = 1; i < 8; i++) { const a = (i / 8) * PI / 2; doorPts.push([-dw * cos(a) * (1 - 0.15 * sin(a)), YB + dsp + (dtop - dsp) * pow(sin(a), 0.9)]); }
  doorPts.push([0, YB + dtop]); for (let i = 7; i >= 1; i--) { const a = (i / 8) * PI / 2; doorPts.push([dw * cos(a) * (1 - 0.15 * sin(a)), YB + dsp + (dtop - dsp) * pow(sin(a), 0.9)]); }
  doorPts.push([dw, YB + dsp], [dw, YB]);
  // the gable: the door is a notch in its outline (so the threshold is open)
  const gable = [[-C.w, YB], ...doorPts, [C.w, YB], [C.w, CE], [0, CR], [-C.w, CE]];
  const doorPoly = ccw(doorPts);
  const gableF = (f, ctx) => {
    lime(100)(f, ctx); const { s, t } = ctx, dd = t < YB + 0.02 ? 9 : FX.polyD(s, t, doorPoly);
    if (dd < 0.26 && dd > -0.01) { const k = sst(0.26, 0.22, dd); f.tone -= 0.2 * k; FX.engrave(f, abs(dd - 0.24), 0.007, 0.0018, 0.2); FX.engrave(f, abs(dd - 0.07), 0.006, 0.0014, 0.35); if (t > YB + dsp) { const a = atan2(t - YB - dsp, s), j = abs(sin(a * 6.5)) * dd; if (dd > 0.02) FX.joint(f, j, 0.004, 0.4, ctx.p); } }
    goldStar(0, CR - 0.62, 0.2, 0.09, { w: 0.016, glow: 1, ring: true })(f, ctx);
    if (abs(s) < 1.4) runeBand(CE - 0.3, 0.12, 13)(f, ctx);
    FX.inlay(f, min(anchorD(s + 1.3, t - YB - 1.9, 0.5), anchorD(s - 1.3, t - YB - 1.9, 0.5)), 0.02, 0.6);
  };
  L.push(...slab({ outline: gable, z0: C.zf - C.th, z1: C.zf, back: limeIn(101), front: gableF, side: plain(102, { tone: 0.6, moss: 0.6 }), id: 'gab', tag: 'cottage', dens: 0.9, sideDens: 0.8 }));
  // side walls with a window each (the left is the right's mirror); they run back into the tower
  const wz0 = C.zf - C.th, wz1 = C.zb, winS = [-C.win[1], -C.win[0]], winY = [YB + C.winY[0], YB + C.winY[1]];
  const sideOut = ccw([[-wz0, YB], [-wz1, YB], [-wz1, CE], [-wz0, CE]]), winHole = ccw([[winS[0], winY[0]], [winS[1], winY[0]], [winS[1], winY[1]], [winS[0], winY[1]]]);
  const sideF = (f, ctx) => { lime(104)(f, ctx); const { s, t } = ctx, x = s - (winS[0] + winS[1]) / 2; FX.relief(f, max(abs(x) - 0.48, abs(t - winY[0] + 0.06) - 0.06), 0.008); FX.relief(f, max(abs(x) - 0.45, abs(t - winY[1] - 0.12) - 0.1), 0.006); };
  L.push(...copies(slab({ outline: sideOut, holes: [winHole], z0: C.w - C.th, z1: C.w, back: limeIn(105), front: sideF, side: plain(106, { tone: 0.6, moss: 0.6 }), place: rotY(PI / 2), id: 'csd', tag: 'cottage', dens: 0.9, sideDens: 0.8 }), [IDENT, mirX]));
  // the roof: two slate planes and a ridge
  const al = atan2(C.ridge - C.eave, C.w), run = C.w + 0.28, Lr = run / cos(al), rz0 = C.zb + 0.05, rz1 = C.zf + 0.32, rd = rz1 - rz0;
  const roof = box({ w: Lr, d: rd, y0: 0, y1: 0.13, front: plain(110, { tone: 0.4, moss: 0.7 }), side: plain(111, { tone: 0.38, moss: 0.7 }), top: slateF(112), under: all(plain(113, { tone: 0.45 }), (f, ctx) => FX.joint(f, abs(ctx.s - round(ctx.s / 0.3) * 0.3), 0.006, 0.2, ctx.p)), pal: 2, id: 'roof', tag: 'cottage', dens: 0.9, topDens: 0.9 });
  const xm = run / 2, ym = CR - xm * Math.tan(al) + 0.01;
  L.push(...copies(roof, [at(xm, ym, (rz0 + rz1) / 2).multiply(rotZ(-al)), mirX.clone().multiply(at(xm, ym, (rz0 + rz1) / 2).multiply(rotZ(-al)))]));
  L.push(...box({ w: 0.24, d: rd + 0.02, y0: -0.12, y1: 0.12, front: plain(114, { tone: 0.35 }), side: plain(115, { tone: 0.38, moss: 0.9, mossOpen: 0.5 }), top: plain(116, { tone: 0.4, moss: 0.9, mossOpen: 0.4 }), pal: 2, place: at(0, CR + 0.14, (rz0 + rz1) / 2).multiply(rotZ(PI / 4)), id: 'ridge', tag: 'cottage', dens: 0.8 }));
  // the chimney breast in the cottage's back right corner (a little hearth), its stack up through the roof
  const ch = C.chim;
  const chF = all(plain(118, { tone: 0.5, course: 0.22, cuts: 0.3, moss: 0.6 }), (f, ctx) => { f.tone -= 0.25 * sst(0.4, 1.2, ctx.t - (ch.y1 - YB - 1.2)) * sst(0.2, 0.6, FX.fbm(ctx.s * 8, ctx.t * 3, 5, 2)); });
  L.push(...box({ w: ch.w, d: ch.d, y0: YB, y1: ch.y1, front: chF, top: false, place: at(ch.x, 0, ch.z), id: 'chim', tag: 'cottage', dens: 0.8 }));
  L.push(...box({ w: ch.w + 0.16, d: ch.d + 0.16, y0: ch.y1, y1: ch.y1 + 0.14, front: plain(119, { tone: 0.48, moss: 0.6 }), top: (f, ctx) => { plain(120, { tone: 0.2 })(f, ctx); if (abs(ctx.s) < 0.18 && abs(ctx.t) < 0.18) { f.tone = 0.02; f.d += 0.02; f.ink = 0.1; } }, under: plain(121, { tone: 0.3 }), place: at(ch.x, 0, ch.z), id: 'chimc', tag: 'cottage', dens: 0.8 }));
  return L;
}

// the cottage's measures (also for the dressing)
const COT = { w: 1.9, zf: 5.15, zb: 2.3, th: 0.3, eave: 3.4, ridge: 5.3, door: [0.72, 2.75, 3.35], win: [3.55, 4.35], winY: [1.0, 2.1], chim: { x: 1.2, z: 3.45, w: 0.62, d: 0.5, y1: YB + 6.3 } };

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 3.2, HI_STEP = 0.014;
export const META = {
  YB, HS, NS, R0, Q, TH, YT, FL, C18, T18, terraceR: 5.6,
  kind: KIND, windows: WINDOWS, doors: DOORS,
  stair: { rise: ST.rise, nf: ST.nf, th0: ST.th0, land: ST.land, fl: ST.fl, dth: ST.dth, per: ST.per, rin: ST.rin, rpi: ST.rpi, rout: ST.rout, treads: TREADS.map(t => [t.top, t.th, t.k]), landC: [1, 2, 3, 4, 5].map(landC) },
  gal: { faces: [1, 2, 3, 4, 5, 6, 7], apT: R0 * pow(Q, NS) * C18, apG: ST.rout * pow(Q, NS), y: YT, y0: YT - 0.4, par: 1.05, parW: 0.22 },
  lan: { R: 1.95, wall: 0.26, y0: YT, ld1: YT + 0.95, lc0: YT + 0.95 + 2.5, lc1: YT + 0.95 + 2.5 + 0.26, domeTop: YT + 0.95 + 2.5 + 0.26 + 1.95 * 1.08 },
  cot: { w: COT.w, zf: COT.zf, zb: COT.zb, th: COT.th, eave: YB + COT.eave, ridge: YB + COT.ridge, door: { w: COT.door[0], y0: YB, spring: YB + COT.door[1], top: YB + COT.door[2] }, win: { z0: COT.win[0], z1: COT.win[1], y0: YB + COT.winY[0], y1: YB + COT.winY[1] }, chim: COT.chim },
  // inside: the room's inner apothem at a floor (for placing furniture against the walls)
  inAp: FL.map(y => (R0 * C18 - TH) * kAt(y + 0.01)),
};
