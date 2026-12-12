// T06 · The Hag's Tower of Bogmire (Bogmire Fen, the creepiest of the six towers), pass 2: a real building.
// A crooked tower of peat-brown rubble: five storeys stacked badly, each a different size, each twisted about its own
// axis and leaning the other way from the one below (the walls are sheared, so the floors inside stay level, the way
// a builder would shim them), two of them jettied out over the storey beneath. It stands on a drowned ten-sided
// footing in black water. A sagging witch's hat of scalloped slates with a bent tip crowns it, two hanging turrets
// with their own hats cling to it, and a chimney bent like a crooked finger climbs the back.
// Inside it is hollow and walkable: 0.5-0.7 m walls with real window and door openings (stone reveals and sills),
// level floors (flagstones on the ground floor, planks above on joists), one stone stair that climbs along the inside
// of the wall from floor to floor (a quarter-to-half turn a storey, each flight on its own masonry with a stone
// parapet), stairwell holes with stone guard rails, and in the garret the hat's boarded cone rising to a hub.
// Rooms: potion kitchen (ground), library, bedchamber, scrying room, herb garret under the hat.
// Every storey is an affine frame (META.st[i].m): the dressing puts windows, furniture and magic in them.
import { FX, nBlock, face, strip, lathe, box, plain, all, moonBand, runeBand, ngonFace, ap, hs, at, rotY, rotX, rotZ, sc, DEG, THREE } from './shapes.js';
const { abs, hypot, max, min, sin, cos, PI, atan2, sqrt, pow, floor, round } = Math;
const S = FX.sst;
// run a carving but keep only a part of the glow it would add (the bands are tarnished bronze, not lamps)
const dim = (fn, k = 0.25) => (f, ctx) => { const g0 = f.glow; fn(f, ctx); f.glow = g0 + (f.glow - g0) * k; };

export const WL = 0.04;          // the black water's surface
export const Y0 = 0.45;          // the footing's top: the ground floor
export const FT = 0.3;           // a floor's thickness (planks on joists), top to ceiling
const N = 10, SIDE = 2 * PI / N, CF = cos(PI / N);
const shear = (kx, kz) => new THREE.Matrix4().set(1, kx, 0, 0, 0, 1, 0, 0, 0, kz, 1, 0, 0, 0, 0, 1);
// the storeys: R = outer corner radius, ai = inner apothem (the room), H = floor to floor (top storey: wall height),
// k = lean (x and z shift per metre up), tw = twist about y, jog = extra shift of its foot off the one below's top
export const ST = [
  { R: 3.45, ai: 2.6, H: 3.9, k: [-0.05, 0.012], tw: 0, jog: [0, 0] },
  { R: 3.85, ai: 3.05, H: 3.6, k: [0.058, -0.015], tw: 0.24, jog: [0.1, 0.02] },
  { R: 3.15, ai: 2.4, H: 3.5, k: [-0.06, 0.02], tw: -0.18, jog: [-0.08, 0.0] },
  { R: 3.65, ai: 2.85, H: 3.5, k: [0.055, -0.012], tw: 0.32, jog: [0.1, -0.02] },
  { R: 2.95, ai: 2.3, H: 2.75, k: [-0.05, 0.015], tw: -0.1, jog: [-0.06, 0.03] },
];
const NS = ST.length, TOP = NS - 1;
ST.forEach((s, i) => { s.ao = s.R * CF; s.sink = i > 0 && s.R > ST[i - 1].R ? 0.45 : 0.25; });
// floors and frames
{ let F = Y0, cx = 0, cz = 0; ST.forEach((s, i) => { cx += s.jog[0]; cz += s.jog[1]; s.F = F; s.c = [cx, cz]; s.M = at(cx, F, cz).multiply(shear(s.k[0], s.k[1])).multiply(rotY(s.tw)); cx += s.k[0] * s.H; cz += s.k[1] * s.H; F += s.H; }); }
const MS = ST.map(s => s.M);
const inv = m => m.clone().invert();
const xf = (M, p) => new THREE.Vector3(...p).applyMatrix4(M).toArray();
// distance from a frame's own centre, along local angle phi, to a room's inner wall (room j, its polygon carried
// into frame i at height y): for keeping the stair inside both rooms
function roomReach(i, j, phi, y) {
  const Mi = MS[i], Mj = inv(MS[j]), dir = [sin(phi), cos(phi)];
  let lo = 0, hi = 6;
  const inside = r => { const p = xf(Mj, xf(Mi, [dir[0] * r, y, dir[1] * r])), s = ST[j]; let d = 9; for (let k = 0; k < N; k++) { const a = k * SIDE; d = min(d, s.ai - (p[0] * sin(a) + p[2] * cos(a))); } return d > 0; };
  for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; if (inside(m)) lo = m; else hi = m; }
  return lo;
}

// ------------------------------------------------------------------ the stair: one flight a storey along the wall
// world angles (from +z toward +x), measured where each flight starts; each flight is in its storey's own frame
export const PH = 0.95, PTW = 0.13, SD = 0.5, RUN = 0.265;   // parapet height and thickness, stair depth under the nosing, run
const FL = [];
{
  let phiW = 150 * DEG;
  for (let i = 0; i < NS - 1; i++) {
    const s = ST[i], n = round(s.H / 0.205), rise = s.H / n;
    // the band's outer radius: inside this room everywhere, inside the room above where the hole is
    let rOut = 9; for (let a = 0; a <= 1; a += 0.05) { const ph = phiW - s.tw + a * 3.4; rOut = min(rOut, roomReach(i, i, ph, 0) - 0.06); }
    rOut = min(rOut, ...Array.from({ length: 21 }, (_, q) => roomReach(i, i + 1, phiW - s.tw + 1.0 + q * 0.12, s.H) - 0.06));
    const rIn = rOut - 0.95, rW = rIn + 0.5, dA = RUN / rW, phi0 = phiW - s.tw, phiA = phi0 + (n - 1) * dA;
    let kh = 0; while ((kh + 1) * rise <= s.H - FT - 2.15) kh++;
    FL.push({ i, n, rise, rIn, rOut, rW, dA, phi0, phiA, phiH: phi0 + kh * dA, kh });
    phiW = phiA + s.tw + 0.95 / rW;  // a landing of about a metre, then the next flight
  }
}
// a point of flight f's band (r, local angle) carried into storey j's frame, at the height of the top of the flight
const bandIn = (f, j, r, ph, y) => xf(inv(MS[j]).multiply(MS[f.i]), [sin(ph) * r, y, cos(ph) * r]);
// the stairwell hole of flight f, as a polygon in another frame's (x, z): [r from the rail to the band's outside]
function holePts(f, j, y) {
  const a1 = f.rIn - PTW - 0.01, nA = 18, out = [], h0 = f.phiH - 0.4 * f.dA;   // the hole opens a little before the first tread that needs it: the slab's edge is chamfered
  for (let q = 0; q <= nA; q++) { const ph = h0 + (f.phiA - h0) * q / nA, p = bandIn(f, j, f.rOut, ph, y); out.push([p[0], p[2]]); }
  for (let q = nA; q >= 0; q--) { const ph = h0 + (f.phiA - h0) * q / nA, p = bandIn(f, j, a1, ph, y); out.push([p[0], p[2]]); }
  return out;
}

// ------------------------------------------------------------------ windows (one kind or two a storey) and the door
// sides: which of the ten sides hold one; w, h: the opening; sill: above the floor; ds: off the side's middle;
// rot: how crooked it is (radians); kind: 'lancet' or 'round'
export const WIN = [
  [{ sides: [1, 8, 9], w: 0.72, h: 1.45, sill: 0.95, ds: 0.05, rot: 0.04 }, { sides: [5], w: 0.6, h: 0.6, sill: 2.45, ds: -0.1, rot: 0, kind: 'round' }],
  [{ sides: [0, 5, 7, 9], w: 0.74, h: 1.5, sill: 0.95, ds: -0.08, rot: -0.05 }],
  [{ sides: [0, 3, 6, 8], w: 0.66, h: 1.4, sill: 0.95, ds: 0.06, rot: 0.05 }, { sides: [4], w: 0.5, h: 0.5, sill: 1.7, ds: 0, rot: 0, kind: 'round' }],
  [{ sides: [0, 4, 6, 9], w: 0.7, h: 1.4, sill: 0.9, ds: -0.06, rot: -0.06 }],
  [{ sides: [0, 3, 6, 8], w: 0.6, h: 1.2, sill: 0.85, ds: 0.04, rot: 0.05 }],
];
export const DOOR = { w: 1.5, h: 3.15 };
// a window's opening as points in its side's (x across, y up from the floor), crooked by rot about the sill's middle
function winPts(W, n = 12) {
  let pts;
  if (W.kind === 'round') { pts = []; for (let q = 0; q < 28; q++) { const a = q / 28 * 2 * PI; pts.push([W.ds + cos(a) * W.h / 2, W.sill + W.h / 2 + sin(a) * W.h / 2]); } }
  else pts = lancetPts(W.w, W.h, 0, 0, n).map(([x, y]) => { const [u, v] = rot2(x, y, W.rot || 0); return [W.ds + u, W.sill + v]; });
  return pts;
}
// ------------------------------------------------------------------ small helpers
const h1 = n => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x); };
const h2 = (a, b) => h1(a * 17.13 + b * 31.7);
const wpt = (M, p) => { const e = M.elements; return [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]]; };
const rot2 = (x, y, a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
// a pointed lancet: x across, y up from the sill (0) to the apex (h); sdf < 0 inside
function lancetD(x, y, w, h) {
  const hw = w / 2, R = w * 0.9, c = R - hw, spring = h - sqrt(R * R - c * c);
  const rect = max(abs(x) - hw, -y, y - spring), arch = max(hypot(x + c, y - spring) - R, hypot(x - c, y - spring) - R, spring - y);
  return min(rect, arch);
}
// the lancet's outline as points (counter-clockwise), for a hole
function lancetPts(w, h, cx = 0, y0 = 0, n = 14) {
  const hw = w / 2, R = w * 0.9, c = R - hw, spring = h - sqrt(R * R - c * c), a1 = atan2(h - spring, c);
  const pts = [[cx - hw, y0], [cx + hw, y0]];
  // right arc: centred (-c, spring), from angle 0 up to the apex
  for (let i = 0; i <= n; i++) { const a = a1 * i / n; pts.push([cx - c + R * cos(a), y0 + spring + R * sin(a)]); }
  // left arc: centred (+c, spring), from the apex down to angle PI
  for (let i = 1; i <= n; i++) { const a = (PI - a1) + (a1) * i / n; pts.push([cx + c + R * cos(a), y0 + spring + R * sin(a)]); }
  return pts;
}
// an almond eye (two arcs): sdf < 0 inside
const eyeD = (x, y, a, b) => { const R = (a * a + b * b) / (2 * b), c = R - b; return max(hypot(x, y - c) - R, hypot(x, y + c) - R); };
const crackD = (s, t, pts) => { let d = 9; for (let i = 1; i < pts.length; i++) d = min(d, FX.segD(s, t, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return d; };
// a wandering crack that seeps sickly green light
const crack = (pts, w = 0.01, glow = 0.6) => (f, ctx) => { const d = crackD(ctx.s, ctx.t, pts); if (d < w * 3) { const k = S(w, 0, d); f.d += 0.008 * k; f.ink *= 1 - 0.7 * k; f.tone -= 0.12 * S(w * 3, 0, d); f.glow = max(f.glow, glow * S(w * 0.7, 0, d)); f.moss = max(f.moss, 0.6 * S(w * 2.8, w, d)); } };
// badly laid rubble: wavy courses of different heights, stones of different lengths, wide mossy mortar, each stone
// its own tone and pillowed proud of the joints
function rubble(f, ctx, seed, o = {}) {
  const ch = o.ch || 0.34, t = ctx.t + 0.07 * FX.noise(ctx.s * 0.55 + seed, seed * 0.3, 1.7) + (o.lean || 0) * ctx.s, ci = floor(t / ch), u = t / ch - ci;
  const hc = h1(ci * 3.1 + seed), len = 0.42 + 0.48 * hc, off = hc * 7.3 + seed;
  const q = (ctx.s + off) / len + 0.18 * FX.noise(t * 2.2, ci * 0.7, seed), si = floor(q), uu = q - si, hs_ = h2(ci + seed, si);
  // some courses are two thin courses in one stone's height
  const split = hs_ > 0.72 ? abs(u - 0.5) * ch : 9;
  const dt = min(u, 1 - u) * ch, ds = min(uu, 1 - uu) * len * (0.8 + 0.4 * hs_), d = min(dt, ds, split);
  FX.joint(f, d, o.jw || 0.012, o.moss ?? 0.85, ctx.p);
  f.tone += (hs_ - 0.5) * 0.16 + (h2(si, ci * 1.7) > 0.86 ? -0.1 : 0);
  f.d += 0.007 * S(0.07, 0.0, d) + 0.0025 * S(0.2, 0.0, d);
  if (hs_ > 0.93) f.d += 0.004 * S(0.03, 0.12, d);          // a spalled, hollow stone
}
// damp creeping up from the water, a dark scum line and wet moss
const damp = (M, top = 1.4) => (f, ctx) => {
  const [x, y, z] = wpt(M, ctx.p), n = FX.fbm(x * 2.1, y * 1.6 + 3, z * 2.1, 3), d = y - WL + 0.06 * n;
  if (d < 0) { const k = S(0, -0.12, d); f.tone -= 0.26 * k + 0.05; f.ink *= 1 - 0.25 * k; f.moss = max(f.moss, 0.7 * k); return; }
  const scum = S(0.04, 0.004, d); f.tone += 0.14 * scum; f.moss = max(f.moss, 0.35 * scum);
  const stain = S(top + 0.3 * n, 0.0, d); f.tone -= 0.2 * stain; f.ink *= 1 - 0.15 * stain;
  f.moss = max(f.moss, 0.85 * S(top * 0.6 + 0.2 * n, 0.05, d) * S(-0.2, 0.3, FX.fbm(x * 7, y * 7, z * 7, 2) + 0.15));
};
// dark weeping streaks running down a face from above (soot and fen water)
const weep = (seed, k = 1) => (f, ctx) => { const n = FX.noise(ctx.s * 9 + seed, 0.3, seed) + 0.5 * FX.noise(ctx.s * 27, 1.1, seed * 2); f.tone -= 0.08 * k * S(0.15, 0.75, n) * (0.6 + 0.4 * FX.noise(ctx.s * 3, ctx.t * 0.8, seed)); };
// a window carved in the face: a dark lancet (or round) opening in a surround of voussoirs, a bronze line round it,
// a sill; it is tipped a little, as everything here is
function window_(f, ctx, W) {
  const [x, y] = rot2(ctx.s - W.s, ctx.t - W.t, -(W.rot || 0));
  const sd = W.kind === 'round' ? hypot(x, y - W.h / 2) - W.h / 2 : lancetD(x, y, W.w, W.h);
  if (sd > 0.32) return;
  const band = 0.15;
  if (sd < band + 0.02 && sd > -0.004) {
    // the surround: dressed stones, smoother than the rubble, with radiating joints
    f.d *= 0.4; f.tone += 0.05; FX.relief(f, sd - band, 0.007);
    const a = atan2(x, y - (W.kind === 'round' ? W.h / 2 : W.h * 0.55)), q = a / (PI / (W.kind === 'round' ? 6 : 4.5)), j = abs(q - Math.round(q)) * hypot(x, y - W.h * 0.5);
    if (sd > 0.01) FX.joint(f, j, 0.006, 0.6, ctx.p);
    FX.engrave(f, abs(sd - band + 0.025), 0.006, 0.0015, 0.2);
  }
  FX.inlay(f, abs(sd - band - 0.035), 0.016, 0.08);
  // a little bronze star at the apex of the lancets
  if (W.kind !== 'round') FX.carve(f, FX.starD(x, y - W.h - band - 0.12, 0.07, 0.03, 10, 0), 0.003, 0.5, 0.6);
  // the sill: a projecting slab under the opening
  if (y < 0.02 && y > -0.13 && abs(x) < W.w / 2 + 0.2) { const e = min(0.02 - y, y + 0.13, W.w / 2 + 0.2 - abs(x)); FX.relief(f, -e, 0.01); f.tone += 0.05; }
  // the opening itself: deep and dark
  if (!W.hole) { FX.carve(f, sd, 0.03, 0.97, 0); if (sd < 0) { f.tone -= 0.25; f.moss = 0; f.metal = 0; } }
  // stains run down from the sill
  if (y < -0.1 && abs(x) < W.w * 0.6) { const n = FX.noise(x * 30, 0.2, W.t), k = S(-1.6, -0.1, y) * S(W.w * 0.6, 0, abs(x)); f.tone -= 0.12 * k * S(-0.2, 0.6, n); f.moss = max(f.moss, 0.3 * k * S(0.2, 0.8, n)); }
}


// a cornice: a projecting band at a storey's top, a moon frieze on its face
const corF = (seed, k) => all(plain(seed, { tone: 0.46, var: 0.6, pits: 30, margin: 0.02, cracks: 0.7, wear: 1.6, moss: 0.9 }), dim(moonBand(0.06, 0.2, seed, 0.26), 0.08), (f, ctx) => FX.inlay(f, abs(ctx.t - 0.3), 0.012, 0.05), k ? crack([[0.2, 0.0], [0.35, 0.15], [0.3, 0.34]], 0.007, 0.5) : null);
const ledgeF = seed => all(plain(seed, { tone: 0.42, var: 0.6, pits: 30, cracks: 0.9, wear: 1.2, moss: 1, mossOpen: 0.55 }), (f, ctx) => { FX.joint(f, abs(ctx.s - Math.round(ctx.s / 0.6) * 0.6), 0.006, 0.9, ctx.p); f.tone -= 0.06; });
const underF = seed => all(plain(seed, { tone: 0.3, var: 0.6, moss: 1, mossOpen: 0.6, cracks: 1 }), (f, ctx) => { f.tone -= 0.08; });

// scalloped slates for the witch's hats. r(t): the roof's radius at t (so the slates stay the same size as the cone
// narrows), Rref: the radius s was measured at. Some slates are slipped or gone, moss grows in the laps.
const slates = (seed, r, Rref, o = {}) => (f, ctx) => {
  FX.stone(f, ctx, { seed, tone: 0.4, var: 0.5, grain: 0.3, rough: 0.0005, pits: 20, cracks: 0.3, wear: 0.6, moss: 0.9, mossOpen: 0.25, veins: 0 });
  const rh = o.row || 0.19, t = ctx.t - (o.t0 || 0); if (t < 0) return;
  const row = floor(t / rh), rr = max(0.05, r(ctx.t)), sw = (o.sw || 0.24) * Rref / rr, q = ctx.s / sw + (row % 2) * 0.5 + 0.1 * FX.noise(row, 0.3, seed), si = floor(q), uu = q - si;
  // the scalloped lower edge of each slate: its bottom is rounded, so the row's edge dips between slates
  const scal = 0.055 * (1 - pow(sin(uu * PI), 0.6)), u = (t - row * rh - scal) / rh;
  const hs_ = h2(row + seed, si);
  if (u < 0) { f.d += 0.012; f.ink *= 0.5; f.tone -= 0.15; }                      // the shadowed lap under the slate's edge
  else { f.d += 0.009 * u; f.tone += (hs_ - 0.5) * 0.18 - 0.05 * u; }
  const jd = min(uu, 1 - uu) * sw; if (jd < 0.008) { f.d += 0.006 * S(0.008, 0.0, jd); f.ink *= 1 - 0.4 * S(0.008, 0, jd); }
  f.moss = max(f.moss, 0.9 * S(0.12, 0.0, u) * S(-0.1, 0.4, FX.fbm(ctx.p[0] * 5, ctx.p[1] * 5, ctx.p[2] * 5, 2) + 0.1 * (row % 3)));
  if (hs_ > 0.965 && u > 0) { f.d += 0.02; f.ink *= 0.15; f.tone -= 0.3; f.moss = 0; }  // a slate gone: the dark hole beneath
  else if (hs_ < 0.04) { f.d -= 0.006 * (1 - u); f.tone += 0.08; }                    // a slipped slate, standing proud
  if (o.band != null && abs(ctx.t - o.band) < 0.07) { f.d = 0.001; f.tone = 0.38; FX.inlay(f, abs(ctx.t - o.band), 0.05, 0.12); FX.engrave(f, abs(ctx.t - o.band), 0.006, 0.0015, 0.6); }
};
// a witch's hat: the brim (with its underside) and a sagging cone, as a turned shape (one tenth, turned ten times);
// returns its charts and the cone's top (radius, height) for the bent tip
function hatLathe(id, R, Hc, rT, M, seed, o = {}) {
  const prof = [[R * 0.7, 0.05], [R * 0.9, -0.06], [R, -0.24], [R * 1.005, -0.17], [R * 0.95, 0.0]];
  const N = 10; for (let i = 1; i <= N; i++) { const u = i / N, r = rT + (R * 0.95 - rT) * pow(1 - u, 1.75), y = Hc * u - 0.22 * sin(PI * u) * (1 - u * 0.3); prof.push([r, y]); }
  const cum = [0]; for (let i = 1; i < prof.length; i++) cum.push(cum[i - 1] + hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const rAt = t => { let i = 1; while (i < cum.length - 1 && cum[i] < t) i++; const u = (t - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * u; };
  const t0 = cum[4], fld = all(slates(seed, rAt, R, { t0, band: o.band != null ? t0 + o.band : null, row: o.row, sw: o.sw }), (f, ctx) => { if (ctx.t < t0) { FX.stone(f, ctx, { seed: seed + 1, tone: 0.3, var: 0.5, moss: 1, mossOpen: 0.5, cracks: 0.6 }); f.tone -= 0.1; FX.joint(f, abs(ctx.t - cum[2]), 0.006, 1, ctx.p); } });
  return lathe({ profile: prof, seg: 10, nu: o.nu ?? 4, nv: o.nv ?? prof.length * 2, field: fld, place: M, id, tag: 'roof', dens: o.dens ?? 0.8, pal: 1, edges: { t0: 'edge', t1: 'seam' } });
}
// the bent tip of a hat: a narrowing cone from rT that leans over, droops and ends in a point
function hatTip(id, rT, tipH, bend, y0, M, seed, dens = 0.8) {
  const N = 40, spine = [], fr = [];
  const C = u => [bend * u * u, y0 + tipH * u - bend * 0.35 * pow(u, 3), 0];
  for (let i = 0; i <= N; i++) spine.push(C(i / N));
  let L = 0; const cum = [0]; for (let i = 1; i <= N; i++) { L += hypot(spine[i][0] - spine[i - 1][0], spine[i][1] - spine[i - 1][1]); cum.push(L); }
  for (let i = 0; i <= N; i++) { const a = spine[max(0, i - 1)], b = spine[min(N, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = hypot(tx, ty); fr.push([ty / l, -tx / l]); } // the in-plane normal
  const Sx = 2 * PI * rT;
  const P = (s, t) => {
    const u = min(1, max(0, t / L)), fi = u * N, i = min(N - 1, floor(fi)), k = fi - i, c = [spine[i][0] + (spine[i + 1][0] - spine[i][0]) * k, spine[i][1] + (spine[i + 1][1] - spine[i][1]) * k], n = [fr[i][0] + (fr[i + 1][0] - fr[i][0]) * k, fr[i][1] + (fr[i + 1][1] - fr[i][1]) * k];
    const r = rT * pow(1 - u, 1.15) + 0.004, th = s / rT;  // th = 0 faces +z
    return [c[0] + n[0] * r * sin(th), c[1] + n[1] * r * sin(th), r * cos(th)];
  };
  const rAt = t => rT * pow(1 - min(1, t / L), 1.15) + 0.01;
  return strip({ id, tag: 'roof', S: Sx, T: L, nu: 16, nv: 14, P, field: slates(seed, rAt, rT, { row: 0.15, sw: 0.2 }), edges: { s0: 'seam', s1: 'seam', t0: 'seam', t1: 'edge' }, dens, pal: 1, place: M });
}


// ------------------------------------------------------------------ fields of the inside
// limewashed rubble for the rooms' walls (palette 3): pale, greenish, flaking, damp and sooty toward the top
const innerF = (i, seed) => (f, ctx) => {
  FX.stone(f, ctx, { seed, tone: 0.5, var: 0.5, grain: 0.2, rough: 0.0005, pits: 18, cracks: 0.5, wear: 0.8, moss: 0.4, mossOpen: 0.1, margin: 0 });
  rubble(f, ctx, seed, { ch: 0.32, jw: 0.009, moss: 0.25 }); f.d *= 0.45;
  const fl = FX.fbm(ctx.p[0] * 2.3 + seed, ctx.p[1] * 2.3, ctx.p[2] * 2.3, 3); if (fl > 0.25) { f.tone -= 0.12 * S(0.25, 0.4, fl); f.d += 0.002 * S(0.25, 0.32, fl); }
  f.tone -= 0.1 * S(0.4, -0.05, ctx.t) + 0.12 * S(2.0, 3.4, ctx.t);
  f.moss = max(f.moss, 0.5 * S(0.35, 0.0, ctx.t) * S(-0.1, 0.3, FX.fbm(ctx.p[0] * 6, ctx.p[1] * 6, ctx.p[2] * 6, 2)));
  if (abs(ctx.t - 1.75) < 0.16) dim(moonBand(1.62, 0.22, seed, 0.3), 0.6)(f, ctx);
};
// planks (palette 2): boards along s, butt joints, nail heads, knots, a few boards gone dark with rot
const planks = (seed, o = {}) => (f, ctx) => {
  const bw = o.bw || 0.19, t = ctx.t + 13.7, bi = floor(t / bw), u = t / bw - bi, hb = h1(bi * 1.7 + seed), L = 1.6 + 2.2 * hb, q = (ctx.s + hb * 7.1 + 20) / L, si = floor(q), uu = q - si;
  FX.stone(f, { ...ctx, p: [ctx.s * 0.25 + bi * 3.3, ctx.t * 6, seed] }, { seed: seed + bi, tone: 0.42 + (hb - 0.5) * 0.2, var: 0.55, grain: 1.2, rough: 0.0004, pits: 0, cracks: 0.2, wear: 0.6, moss: 0, margin: 0, veins: 0 });
  const g = FX.noise(ctx.s * 1.2 + bi * 5, u * 9, seed) + 0.5 * FX.noise(ctx.s * 4.1, u * 23 + bi, seed * 2); f.tone += 0.07 * g; f.d += 0.0006 * (0.5 + 0.5 * g);
  const kn = hypot((uu - 0.4) * L * 3.5, (u - 0.5) * bw * 9); if (h2(bi, si) > 0.6 && kn < 0.25) { f.tone -= 0.18 * S(0.25, 0.05, kn); f.d += 0.001 * S(0.25, 0, kn); }
  const dj = min(u, 1 - u) * bw, db = min(uu, 1 - uu) * L, d = min(dj, db);
  if (d < 0.006) { const k = S(0.006, 0.0, d); f.d += 0.004 * k; f.ink *= 1 - 0.75 * k; f.tone -= 0.15 * k; }
  for (const nu of [0.04, 0.96]) { const nd = hypot((uu - nu) * L, (u - 0.5) * bw); if (nd < 0.009) { f.metal = max(f.metal, 0.35 * S(0.009, 0.004, nd)); f.tone -= 0.2; f.d -= 0.0004; } }
  if (o.worn) { const w = o.worn(ctx); f.tone += 0.12 * w; f.d *= 1 - 0.5 * w; }
  if (h2(bi + 3, si * 2 + seed) > 0.9) { f.tone -= 0.14; f.moss = max(f.moss, 0.25); }
  if (o.soot) f.tone -= o.soot * S(-0.2, 0.6, FX.fbm(ctx.p[0] * 0.8, ctx.p[1], ctx.p[2] * 0.8, 2));
};
// the ground floor's flagstones, with a glowing rune circle let into them where the witch works
const flagF = (f, ctx) => {
  FX.stone(f, ctx, { seed: 210, tone: 0.42, var: 0.7, grain: 0.3, rough: 0.0007, pits: 26, cracks: 0.9, wear: 1.2, moss: 0.9, mossOpen: 0.2, margin: 0, tool: { a: 0.3, pitch: 0.014, depth: 0.0006 } });
  const c = FX.cells(ctx.s * 1.45 + 3, ctx.t * 1.45, 1.7), d = (c[1] - c[0]) / 1.45;
  FX.joint(f, d * 0.5, 0.009, 0.85, ctx.p);
  const cx = -0.35, cy = -0.55, r = hypot(ctx.s - cx, ctx.t - cy), a = atan2(ctx.s - cx, ctx.t - cy);
  if (r < 1.25) { f.d *= 1 - 0.6 * S(1.25, 1.0, r); f.tone += 0.04; }
  for (const rr of [0.82, 1.12]) FX.inlay(f, abs(r - rr), 0.016, 0.85);
  if (r > 0.86 && r < 1.08) FX.runes(f, a * 0.97, r, 0.9, 0.15, 211, 0.11);
  if (r < 0.8) { const sd = FX.starD(ctx.s - cx, ctx.t - cy, 0.72, 0.36, 10, 0.1); FX.inlay(f, abs(sd), 0.012, 0.9); }
};
// a worn stone tread: dished along the walking line, moss in the back corner
const treadF = seed => (f, ctx) => {
  FX.stone(f, ctx, { seed, tone: 0.5, var: 0.6, grain: 0.4, rough: 0.0006, pits: 30, cracks: 0.6, wear: 2.2, moss: 0.5, mossOpen: 0.15, margin: 0.02, tool: { a: 0, pitch: 0.012, depth: 0.0007 } });
  const w = S(0.45, 0.0, abs(ctx.t - 0.5)); f.d += 0.006 * w; f.tone += 0.06 * w;
  f.moss = max(f.moss, 0.6 * S(0.12, 0.0, ctx.t) + 0.5 * S(0.8, 0.95, ctx.t));
};
const stairStone = (seed, o = {}) => all(plain(seed, { tone: 0.44, var: 0.7, pits: 30, cracks: 0.8, wear: 1.4, moss: 0.7, mossOpen: 0.2, margin: 0, ...o }), (f, ctx) => rubble(f, ctx, seed, { ch: 0.28, jw: 0.009, moss: 0.6 }));
const copeF = seed => all(plain(seed, { tone: 0.52, var: 0.6, pits: 30, cracks: 0.6, wear: 2.0, moss: 0.6, mossOpen: 0.3, margin: 0.015 }), (f, ctx) => { FX.joint(f, abs(ctx.s - round(ctx.s / 0.7) * 0.7), 0.006, 0.6, ctx.p); });
const revealF = seed => all(plain(seed, { tone: 0.44, pits: 30, wear: 1.6, cracks: 0.8, moss: 0.9, mossOpen: 0.25, margin: 0 }), (f, ctx) => { const j = abs(ctx.s - round(ctx.s / 0.42) * 0.42); FX.joint(f, j, 0.007, 0.7, ctx.p); f.tone -= 0.05; });
const coneF = seed => all(planks(seed, { bw: 0.17 }), (f, ctx) => { f.tone -= 0.1 + 0.15 * S(1.5, 4, ctx.t); });

// a curved strip round the frame's y axis: angle from ph0 to ph1, radius r(u, t), height y(u, t) (u, t from 0 to 1);
// look(phi): which way it should face (it is flipped to suit)
function helix(o) {
  const { id, ph0, ph1, place, field, look } = o, nu = o.nu || 24, nv = o.nv || 1, Rr = o.rRef || 1.5, S_ = (ph1 - ph0) * Rr, T = o.T || 1;
  const P = (s, t) => { const ph = ph0 + s / Rr, r = o.r(s / S_, t / T), y = o.y(s / S_, t / T); return [sin(ph) * r, y, cos(ph) * r]; };
  const p0 = P(S_ * 0.5, T * 0.5), pa = P(S_ * 0.5 + 1e-3, T * 0.5), pb = P(S_ * 0.5, T * 0.5 + 1e-3);
  const n = [(pa[1] - p0[1]) * (pb[2] - p0[2]) - (pa[2] - p0[2]) * (pb[1] - p0[1]), (pa[2] - p0[2]) * (pb[0] - p0[0]) - (pa[0] - p0[0]) * (pb[2] - p0[2]), (pa[0] - p0[0]) * (pb[1] - p0[1]) - (pa[1] - p0[1]) * (pb[0] - p0[0])];
  const lk = look((ph0 + ph1) / 2), flip = n[0] * lk[0] + n[1] * lk[1] + n[2] * lk[2] < 0;
  return strip({ id, tag: o.tag || 'stair', S: S_, T, nu, nv, P, flip, field, edges: o.edges || { s0: 'edge', s1: 'edge', t0: 'edge', t1: 'edge' }, dens: o.dens ?? 0.6, pal: o.pal || 0, place, inst: o.inst })[0];
}
const outward = ph => [sin(ph), 0, cos(ph)], inward = ph => [-sin(ph), 0, -cos(ph)], UP = () => [0, 1, 0], DOWN = () => [0, -1, 0];

export function charts() {
  const L = [];
  // ---------------------------------------------------------------- the drowned footing, the step up to it, the jetty's deck
  const FR = 3.78;
  L.push(...nBlock({ n: 10, R: FR, y0: -0.7, y1: Y0, side: v => all(plain(10 + v, { tone: 0.44, var: 0.8, pits: 40, cracks: 1.0, wear: 1.6, moss: 0.9, margin: 0 }), (f, ctx) => rubble(f, ctx, 10 + v, { ch: 0.42, jw: 0.014 }), dim(runeBand(0.83, 0.12, 10 + v), 0.4), damp(new THREE.Matrix4(), 0.9)),
    variants: 2, top: (f, ctx) => {
      plain(15, { tone: 0.46, var: 0.7, pits: 34, cracks: 1.0, wear: 1.4, moss: 1, mossOpen: 0.5, tool: { a: 0.5, pitch: 0.013, depth: 0.0008 } })(f, ctx);
      FX.joint(f, abs(ctx.s - round(ctx.s / 0.58) * 0.58), 0.008, 1, ctx.p); FX.inlay(f, abs(ctx.t - 0.1), 0.018, 0.1);
    }, topTo: 2.98 / CF, id: 'ft', tag: 'base', dens: 0.7, topDens: 0.8 }));
  L.push(...box({ w: 2.1, d: 0.62, y0: -0.4, y1: 0.33, front: all(plain(19, { tone: 0.46, pits: 36, cracks: 1, wear: 2, moss: 0.9, mossOpen: 0.3 }), damp(new THREE.Matrix4(), 0.4)), top: plain(18, { tone: 0.5, pits: 30, wear: 2, cracks: 1, moss: 0.8, mossOpen: 0.4, tool: { a: 0, pitch: 0.012, depth: 0.0008 } }), place: at(0.05, 0, ap(FR, 10) + 0.26).multiply(rotY(0.04)), id: 'step', tag: 'base', dens: 0.8 }));
  L.push(...box({ w: 3.3, d: 1.3, y0: 0.12, y1: 0.24, front: planks(230), side: planks(231), top: planks(232, { bw: 0.2 }), place: at(0.12, 0, ap(FR, 10) + 0.57 + 1.65).multiply(rotY(PI / 2 + 0.03)), id: 'jetty', tag: 'base', dens: 0.6, pal: 2 }));

  // ---------------------------------------------------------------- the storeys' walls: outside, inside, the openings through them
  ST.forEach((st, i) => {
    const M = st.M, h0 = hs(st.R, N), hi = st.ai * Math.tan(PI / N), top = i === TOP, Hw = top ? st.H : st.H - 0.25, y0 = -st.sink, Hf = Hw - y0;
    const wins = WIN[i], used = new Set(wins.flatMap(w => w.sides)); if (i === 0) used.add(0);
    const plainSides = Array.from({ length: N }, (_, k) => k).filter(k => !used.has(k));
    const sideInst = ks => ks.map(k => M.clone().multiply(rotY(k * SIDE)));
    const outFrame = { o: [-h0, y0, st.ao], U: [1, 0, 0], V: [0, 1, 0] };
    const inTop = top ? st.H + 0.35 : st.H - FT + 0.02, inFrame = { o: [hi, -0.02, st.ai], U: [-1, 0, 0], V: [0, 1, 0] }, inOuter = [[0, 0], [2 * hi, 0], [2 * hi, inTop + 0.02], [0, inTop + 0.02]];
    const outer = [[0, 0], [2 * h0, 0], [2 * h0, Hf], [0, Hf]], wd = i < 2 ? 1.0 : 0.92;
    L.push(...face({ id: 's' + i + 'p', tag: 'storey' + i, outer, frame: outFrame, field: wallF(i, 0, []), inst: sideInst(plainSides), sub: 1, dens: wd, edges: ['inner', 'edge', 'edge', 'edge'] }));
    L.push(...face({ id: 'i' + i + 'p', tag: 'storey' + i, outer: inOuter, frame: inFrame, field: innerF(i, 300 + i), inst: sideInst(plainSides), sub: 1, dens: 0.42, pal: 3, edges: ['inner', 'inner', 'inner', 'inner'] }));
    wins.forEach((W, wi) => {
      const pts = winPts(W), Wf = { ...W, s: h0 + W.ds, t: -y0 + W.sill, hole: true };
      L.push(...face({ id: 's' + i + 'w' + wi, tag: 'storey' + i, outer, holes: [pts.map(([x, y]) => [x + h0, y - y0])], frame: outFrame, field: wallF(i, 1 + wi, [Wf]), inst: sideInst(W.sides), sub: 1, dens: wd, edges: ['inner', 'edge', 'edge', 'edge'] }));
      L.push(...face({ id: 'i' + i + 'w' + wi, tag: 'storey' + i, outer: inOuter, holes: [pts.map(([x, y]) => [hi - x, y + 0.02])], frame: inFrame, field: innerF(i, 310 + i + wi), inst: sideInst(W.sides), sub: 1, dens: 0.42, pal: 3, edges: ['inner', 'inner', 'inner', 'inner'] }));
      L.push(reveal('r' + i + 'w' + wi, pts, st.ao, st.ai, sideInst(W.sides), 'storey' + i, 320 + i * 3 + wi));
    });
    if (i === 0) { // the front door
      const dpts = lancetPts(DOOR.w, DOOR.h, 0, 0.012, 16);
      L.push(...face({ id: 'door', tag: 'storey0', outer, holes: [dpts.map(([x, y]) => [x + h0, y - y0])], frame: outFrame, field: doorF(st, h0, y0), inst: sideInst([0]), sub: 2, dens: 1.2, edges: ['inner', 'edge', 'edge', 'edge'] }));
      L.push(...face({ id: 'doorIn', tag: 'storey0', outer: inOuter, holes: [dpts.map(([x, y]) => [hi - x, y + 0.02])], frame: inFrame, field: innerF(0, 330), inst: sideInst([0]), sub: 1, dens: 0.42, pal: 3, edges: ['inner', 'inner', 'inner', 'inner'] }));
      L.push(reveal('rDoor', dpts, st.ao, st.ai, sideInst([0]), 'storey0', 331, 0.8));
    }
    if (i > 0 && st.R > ST[i - 1].R) L.push(...nBlock({ n: N, R: st.R + 0.005, y0: y0 + 0.001, y1: y0 + 0.05, side: underF(30 + i), top: false, underTo: ST[i - 1].R + 0.06, under: underF(32 + i), place: M, id: 'u' + i, tag: 'storey' + i, dens: 0.5 }));
    const nxt = ST[i + 1], inA = top ? st.ai + 0.05 : (nxt.R < st.R ? nxt.ai + 0.18 : st.ai + 0.05);
    L.push(...nBlock({ n: N, R: st.R + 0.2, y0: Hw - 0.37, y1: Hw, side: v => corF(40 + i * 3 + v, v), variants: 2, top: ledgeF(50 + i), topTo: inA / CF, underTo: st.R - 0.02, under: underF(60 + i), place: M, id: 'c' + i, tag: 'storey' + i, dens: 0.8, topDens: 0.5 }));
  });

  // ---------------------------------------------------------------- floors and ceilings
  ST.forEach((st, i) => {
    const Rf = (st.ai + 0.12) / CF, poly = Array.from({ length: N }, (_, k) => { const a = PI / N + k * SIDE; return [sin(a) * Rf, cos(a) * Rf]; });
    const below = FL.find(f => f.i === i - 1), here = FL.find(f => f.i === i);
    const hole = below ? holePts(below, i, ST[i - 1].H).map(([x, z]) => [x, -z]) : null;
    L.push(...face({ id: 'fl' + i, tag: 'floor' + i, outer: poly.map(([x, z]) => [x, -z]), holes: hole ? [hole] : [], frame: { o: [0, 0, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: i === 0 ? flagF : planks(240 + i), place: st.M, sub: 2, dens: i === 0 ? 0.6 : 0.42, pal: i === 0 ? 0 : 2, edges: poly.map(() => 'inner') }));
    if (i < TOP) {
      const ch = holePts(here, i, st.H - FT);
      L.push(...face({ id: 'ce' + i, tag: 'floor' + i, outer: poly, holes: [ch], frame: { o: [0, st.H - FT, 0], U: [1, 0, 0], V: [0, 0, 1] }, field: planks(250 + i, { bw: 0.21, soot: 0.12 }), place: st.M, sub: 2, dens: 0.3, pal: 2, edges: poly.map(() => 'inner') }));
    }
  });

  // ---------------------------------------------------------------- the stair: a flight in each storey, climbing along the wall
  FL.forEach((f, fi) => {
    const M = ST[f.i].M, { n, rise, rIn, rOut, rW, dA, phi0, phiA, phiH } = f, Hs = ST[f.i].H, W = rOut - rIn, a0 = rIn - PTW;
    const nose = u => rise + u * (Hs - rise), soff = u => max(0, nose(u) - SD);
    const inst = k => M.clone().multiply(rotY(k * dA)).multiply(at(0, k * rise, 0));
    const tr = Array.from({ length: n - 1 }, (_, k) => inst(k)), rs = Array.from({ length: n }, (_, k) => inst(k));
    L.push(helix({ id: 'tr' + fi, ph0: phi0, ph1: phi0 + dA, rRef: rW, nu: 3, nv: 2, T: W, r: (u, t) => rIn + W * t, y: () => rise, look: UP, field: treadF(400 + fi), inst: tr, dens: 0.9 }));
    L.push(...face({ id: 'ri' + fi, tag: 'stair', outer: [[0, 0], [W, 0], [W, rise], [0, rise]], frame: { o: [sin(phi0) * rIn, 0, cos(phi0) * rIn], U: [sin(phi0), 0, cos(phi0)], V: [0, 1, 0] }, field: stairStone(410 + fi), inst: rs, sub: 1, dens: 0.7, edges: ['inner', 'inner', 'edge', 'inner'] }));
    L.push(helix({ id: 'te' + fi, ph0: phi0, ph1: phi0 + dA, rRef: rOut, nu: 3, nv: 1, r: () => rOut, y: (u, t) => rise * u + (rise - rise * u) * t, look: outward, field: stairStone(415 + fi), inst: tr, dens: 0.6 }));
    const nu = 4 * n;
    L.push(helix({ id: 'pr' + fi, ph0: phi0, ph1: phiA, rRef: a0, nu, nv: 2, r: () => a0, y: (u, t) => soff(u) + (nose(u) + PH - soff(u)) * t, look: inward, field: stairStone(420 + fi), place: M }));
    L.push(helix({ id: 'ps' + fi, ph0: phi0, ph1: phiA, rRef: rIn, nu, nv: 1, r: () => rIn, y: (u, t) => nose(u) - rise + (PH + rise) * t, look: outward, field: stairStone(425 + fi), place: M }));
    L.push(helix({ id: 'pt' + fi, ph0: phi0, ph1: phiA, rRef: rIn, nu, nv: 1, T: PTW, r: (u, t) => a0 + PTW * t, y: u => nose(u) + PH, look: UP, field: copeF(430 + fi), place: M, dens: 0.8 }));
    const uS = (SD - rise) / (Hs - rise), phS = phi0 + uS * (phiA - phi0), soffU = u => uS + u * (1 - uS);
    L.push(helix({ id: 'so' + fi, ph0: phS, ph1: phiA, rRef: rOut, nu: 3 * n, nv: 2, T: rOut - a0, r: (u, t) => a0 + (rOut - a0) * t, y: u => soff(soffU(u)), look: DOWN, field: stairStone(435 + fi), place: M, dens: 0.45 }));
    L.push(helix({ id: 'po' + fi, ph0: phi0, ph1: phiA, rRef: rOut, nu, nv: 1, r: () => rOut, y: (u, t) => soff(u) + (max(soff(u), nose(u) - rise) - soff(u)) * t, look: outward, field: stairStone(440 + fi), place: M, dens: 0.45 }));
    L.push(...face({ id: 'pc' + fi, tag: 'stair', outer: [[0, 0], [PTW, 0], [PTW, rise + PH], [0, rise + PH]], frame: { o: [sin(phi0) * a0, 0, cos(phi0) * a0], U: [sin(phi0), 0, cos(phi0)], V: [0, 1, 0] }, field: copeF(445 + fi), place: M, dens: 0.7 }));
    L.push(...face({ id: 'pe' + fi, tag: 'stair', outer: [[0, Hs - SD], [rOut - a0, Hs - SD], [rOut - a0, Hs], [rOut - rIn, Hs], [rOut - rIn, Hs + PH], [0, Hs + PH]].map(([s, t]) => [rOut - a0 - s, t]), frame: { o: [sin(phiA) * rOut, 0, cos(phiA) * rOut], U: [-sin(phiA), 0, -cos(phiA)], V: [0, 1, 0] }, field: copeF(450 + fi), place: M, dens: 0.7 }));
    // the stairwell in the floor above: a stone rail round its room side and its low end, the floor's edge along the wall side
    const b0 = rIn - 2 * PTW - 0.01, b1 = rIn - PTW - 0.01, yb = Hs - FT, yt = Hs + PH, nh = 2 * (n - f.kh);
    L.push(helix({ id: 'hr' + fi, ph0: phiH, ph1: phiA, rRef: b0, nu: nh, nv: 2, r: () => b0, y: (u, t) => yb + (yt - yb) * t, look: inward, field: stairStone(455 + fi), place: M }));
    L.push(helix({ id: 'hs' + fi, ph0: phiH, ph1: phiA, rRef: b1, nu: nh, nv: 2, r: () => b1, y: (u, t) => yb + (yt - yb) * t, look: outward, field: stairStone(460 + fi), place: M }));
    L.push(helix({ id: 'ht' + fi, ph0: phiH, ph1: phiA, rRef: b0, nu: nh, nv: 1, T: PTW, r: (u, t) => b0 + PTW * t, y: () => yt, look: UP, field: copeF(465 + fi), place: M, dens: 0.8 }));
    L.push(helix({ id: 'hw' + fi, ph0: phiH, ph1: phiA, rRef: rOut, nu: nh, nv: 1, T: FT, r: () => rOut, y: (u, t) => yb + FT * t, look: inward, field: planks(470 + fi), place: M, pal: 2, dens: 0.4 }));
    const rEnd = min(roomReach(f.i, f.i + 1, phiH, Hs), roomReach(f.i, f.i, phiH, Hs)) + 0.06;
    L.push(...box({ w: PTW, d: rEnd - b0, y0: yb, y1: yt, front: stairStone(475 + fi), side: stairStone(476 + fi), top: copeF(477 + fi), place: M.clone().multiply(rotY(phiH)).multiply(at(-PTW / 2, 0, (b0 + rEnd) / 2)), id: 'he' + fi, tag: 'stair', dens: 0.6 }));
    L.push(...face({ id: 'hc' + fi, tag: 'stair', outer: [[0, yb], [PTW, yb], [PTW, yt], [0, yt]], frame: { o: [sin(phiA) * b1, 0, cos(phiA) * b1], U: [-sin(phiA), 0, -cos(phiA)], V: [0, 1, 0] }, field: copeF(478 + fi), place: M, dens: 0.6 }));
  });

  // ---------------------------------------------------------------- the two hanging turrets: corbelled cones, a short storey, a hat
  {
    const T = TUR[0], R = T.R, H = T.H;
    const turF = v => all(plain(120 + v, { tone: 0.44, var: 0.8, pits: 30, cracks: 0.9, wear: 1.5, moss: 0.85, margin: 0 }), (f, ctx) => rubble(f, ctx, 120 + v, { ch: 0.27 }), weep(121 + v),
      v === 0 ? (f, ctx) => window_(f, ctx, { s: hs(R, 10), t: 0.85, w: 0.34, h: 0.78, rot: 0.06 }) : null, (f, ctx) => { const tb = H - 0.3; FX.inlay(f, abs(ctx.t - tb), 0.012, 0.06); });
    const inT = list => list.map(c => (c.inst = M_TUR.flatMap(m => c.inst.map(q => m.clone().multiply(q))), c));
    const tside = (v, ks) => face({ id: 'tu' + v, tag: 'turret', outer: [[0, 0], [2 * hs(R, 10), 0], [2 * hs(R, 10), H], [0, H]], frame: { o: [-hs(R, 10), 0, ap(R, 10)], U: [1, 0, 0], V: [0, 1, 0] }, field: turF(v), inst: ks.map(k => rotY(k * SIDE)), dens: 0.9, edges: ['edge', 'edge', 'edge', 'edge'] });
    L.push(...inT(tside(0, [0])), ...inT(tside(1, [1, 2, 3, 4, 5, 6, 7, 8, 9])));
    const cprof = [[0.05, -1.7], [0.22, -1.6], [0.3, -1.42], [0.48, -1.3], [0.55, -1.05], [0.72, -0.92], [0.78, -0.62], [0.92, -0.5], [0.96, -0.2], [R * 1.06, -0.1], [R * 1.06, 0.06], [R * 0.9, 0.08]];
    L.push(...inT(lathe({ profile: cprof, seg: 10, nu: 3, nv: 12, field: all(plain(130, { tone: 0.42, pits: 30, cracks: 0.8, wear: 1.6, moss: 1, mossOpen: 0.3 }), (f, ctx) => { f.tone -= 0.05; FX.runes(f, ctx.s, ctx.t, 1.62, 0.09, 13, 0.07); }), place: null, id: 'tc', tag: 'turret', dens: 0.8, edges: { t0: 'edge', t1: 'inner' } })));
    L.push(...inT(nBlock({ n: 10, R: R + 0.12, y0: H - 0.2, y1: H + 0.02, side: corF(134, 0), top: ledgeF(135), topTo: 0.5, underTo: R - 0.02, under: underF(136), id: 'tk', tag: 'turret', dens: 0.6 })));
    L.push(...hatLathe('th', THAT.R, THAT.Hc, THAT.rT, null, 140, { row: 0.16, sw: 0.2, dens: 0.85, nu: 3, nv: 16 }).map(c => (c.inst = M_THAT.flatMap(m => c.inst.map(q => m.clone().multiply(q))), c)));
    TUR.forEach((t, k) => L.push(...hatTip('tt' + k, THAT.rT, THAT.tipH, t.bend, THAT.Hc, M_THAT[k], 150 + k, 0.9)));
  }

  // ---------------------------------------------------------------- the great hat, and inside it the boarded cone up to a hub
  L.push(...hatLathe('hat', HAT.R, HAT.Hc, HAT.rT, M_HAT, 160, { band: 0.55 }));
  L.push(...hatTip('hatTip', HAT.rT, HAT.tipH, HAT.bend, HAT.Hc, M_HAT, 165, 0.85));
  {
    const ri = ST[TOP].ai + 0.02, rt = HAT.rT - 0.12, Hc = HAT.Hc - 0.18, prof = [];
    for (let q = 10; q >= 0; q--) { const u = q / 10; prof.push([rt + (ri - rt) * pow(1 - u, 1.55), -0.06 + Hc * u - 0.2 * sin(PI * u) * (1 - u * 0.3)]); }
    L.push(...lathe({ profile: prof, seg: 10, nu: 3, nv: 14, field: coneF(170), place: M_HAT, id: 'cone', tag: 'roof', dens: 0.4, pal: 2, edges: { t0: 'inner', t1: 'inner' } }));
    L.push(...ngonFace({ n: 10, R: rt / CF + 0.02, y: prof[0][1] + 0.002, down: true, field: coneF(171), place: M_HAT, id: 'hub', tag: 'roof', dens: 0.5, pal: 2 }));
  }

  // ---------------------------------------------------------------- the crooked-finger chimney
  {
    const curve = new THREE.CatmullRomCurve3(CH.spine.map(p => new THREE.Vector3(...p)), false, 'centripetal'), Nn = 80, Lc = curve.getLength();
    const fr = curve.computeFrenetFrames(Nn, false), pts = curve.getSpacedPoints(Nn);
    const rad = u => CH.r * (1 + 0.34 * Math.exp(-pow((u - 0.45) / 0.06, 2)) + 0.3 * Math.exp(-pow((u - 0.73) / 0.05, 2)) - 0.12 * S(0.5, 0.62, u) * S(0.7, 0.62, u) - 0.3 * S(0.78, 1, u) + 0.14 * S(0.12, 0.0, u));
    const sq = th => 1 / pow(pow(abs(cos(th)), 3) + pow(abs(sin(th)), 3), 1 / 3);
    const Sx = 2 * PI * CH.r;
    const P = (s, t) => {
      const u = min(1, max(0, t / Lc)), fi = u * Nn, i = min(Nn - 1, floor(fi)), k = fi - i, L3 = (a, b) => a.clone().lerp(b, k);
      const c = L3(pts[i], pts[i + 1]), nn = L3(fr.normals[i], fr.normals[i + 1]).normalize(), b = L3(fr.binormals[i], fr.binormals[i + 1]).normalize(), th = s / CH.r, r = rad(u) * sq(th);
      return [c.x + (nn.x * cos(th) + b.x * sin(th)) * r, c.y + (nn.y * cos(th) + b.y * sin(th)) * r, c.z + (nn.z * cos(th) + b.z * sin(th)) * r];
    };
    const p0 = P(0.3, Lc * 0.3), pa = P(0.3 + 1e-3, Lc * 0.3), pb = P(0.3, Lc * 0.3 + 1e-3), cc = curve.getPointAt(0.3), nn = [(pa[1] - p0[1]) * (pb[2] - p0[2]) - (pa[2] - p0[2]) * (pb[1] - p0[1]), (pa[2] - p0[2]) * (pb[0] - p0[0]) - (pa[0] - p0[0]) * (pb[2] - p0[2]), (pa[0] - p0[0]) * (pb[1] - p0[1]) - (pa[1] - p0[1]) * (pb[0] - p0[0])];
    const flip = nn[0] * (p0[0] - cc.x) + nn[1] * (p0[1] - cc.y) + nn[2] * (p0[2] - cc.z) < 0;
    const chF = (f, ctx) => {
      FX.stone(f, ctx, { seed: 170, tone: 0.42, var: 0.8, grain: 0.4, rough: 0.0008, pits: 30, cracks: 0.9, wear: 1.2, moss: 0.8, margin: 0 });
      const ch = 0.26, ci = floor(ctx.t / ch), u = ctx.t / ch - ci, len = 0.5, q = (ctx.s + (ci % 2) * len * 0.5) / len, uu = q - floor(q), d = min(min(u, 1 - u) * ch, min(uu, 1 - uu) * len);
      FX.joint(f, d, 0.011, 0.8, ctx.p); f.tone += (h2(ci, floor(q)) - 0.5) * 0.16; f.d += 0.006 * S(0.06, 0, d);
      for (const uk of [0.45, 0.72]) { const tk = uk * Lc; for (const o of [-0.09, 0, 0.09]) FX.engrave(f, abs(ctx.t - tk - o + 0.03 * sin(ctx.s * 4)), 0.016, 0.004, 0.0); }
      f.tone -= 0.22 * S(0.6, 1.0, ctx.t / Lc); FX.inlay(f, abs(ctx.t - 0.55), 0.02, 0.1); FX.runes(f, ctx.s, ctx.t, 0.65, 0.12, 17, 0.09);
      crack([[0.4, 1.2], [0.55, 1.9], [0.45, 2.6], [0.6, 3.3]], 0.01, 0.6)(f, ctx);
    };
    L.push(...strip({ id: 'chim', tag: 'chimney', S: Sx * 1.02, T: Lc, nu: 12, nv: 40, P, flip, field: chF, edges: { s0: 'seam', s1: 'seam', t0: 'inner', t1: 'edge' }, dens: 0.62, place: M_CH }));
    const fp = CH.spine[0];
    L.push(...lathe({ profile: [[0.05, -1.4], [0.2, -1.25], [0.32, -0.95], [0.4, -0.6], [0.5, -0.4], [0.56, -0.05], [0.5, 0.05]], seg: 10, nu: 3, nv: 12, field: all(plain(175, { tone: 0.42, pits: 30, cracks: 0.8, moss: 1, mossOpen: 0.3 }), (f, ctx) => { f.tone -= 0.06; }), place: M_CH.clone().multiply(at(fp[0], fp[1] + 0.1, fp[2])), id: 'chc', tag: 'chimney', dens: 0.7 }));
  }
  return L;
}
// the reveal: the wall's thickness round an opening, from the outside face (z = ao) to the inside face (z = ai)
function reveal(id, pts, ao_, ai_, inst, tag, seed, dens = 0.55) {
  const P0 = pts.concat([pts[0]]), cum = [0]; for (let q = 1; q < P0.length; q++) cum.push(cum[q - 1] + hypot(P0[q][0] - P0[q - 1][0], P0[q][1] - P0[q - 1][1]));
  const Ls = cum[cum.length - 1], D = ao_ - ai_ + 0.04;
  const P = (s, t) => { let q = 1; while (q < cum.length - 1 && cum[q] < s) q++; const u = (s - cum[q - 1]) / ((cum[q] - cum[q - 1]) || 1); return [P0[q - 1][0] + (P0[q][0] - P0[q - 1][0]) * u, P0[q - 1][1] + (P0[q][1] - P0[q - 1][1]) * u, ao_ + 0.02 - t]; };
  // it must look into the opening, toward the opening's middle
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const sm = cum[1] * 0.5, p0 = P(sm, D / 2), pa = P(sm + 1e-3, D / 2), pb = P(sm, D / 2 + 1e-3);
  const nx = (pa[1] - p0[1]) * (pb[2] - p0[2]) - (pa[2] - p0[2]) * (pb[1] - p0[1]), ny = (pa[2] - p0[2]) * (pb[0] - p0[0]) - (pa[0] - p0[0]) * (pb[2] - p0[2]);
  const flip = nx * (cx - p0[0]) + ny * (cy - p0[1]) < 0;
  return strip({ id, tag, S: Ls, T: D, nu: P0.length - 1, nv: 1, P, flip, field: revealF(seed), edges: { s0: 'seam', s1: 'seam', t0: 'edge', t1: 'edge' }, dens, inst })[0];
}
// the front door's outside face: big voussoirs and jambs, a weeping eye above, runes, damp
function doorF(st, h0, y0) {
  const DW = DOOR.w, DH = DOOR.h;
  return (f, ctx) => {
    const x = ctx.s - h0, y = ctx.t + y0, sd = lancetD(x, y, DW, DH);
    FX.stone(f, ctx, { seed: 77, tone: 0.44, var: 0.8, grain: 0.4, rough: 0.0008, pits: 32, cracks: 0.9, wear: 1.4, moss: 0.85, mossOpen: 0.2, margin: 0 });
    const band = 0.24;
    if (sd < band) { f.d *= 0.4; f.tone += 0.06; FX.relief(f, sd - band, 0.009);
      if (y > DH * 0.6) { const a = atan2(x, y - 2.1), q = a / (PI / 7), j = abs(q - round(q)) * hypot(x, y - 2.1); FX.joint(f, j, 0.008, 0.7, ctx.p); }
      else { const j = abs(((y + 0.1) % 0.55) - 0.275); FX.joint(f, 0.275 - j, 0.008, 0.7, ctx.p); }
      FX.runes(f, y, abs(x) - DW / 2, 0.06, 0.12, 7 + (x > 0 ? 1 : 0), 0.09);
    } else rubble(f, { ...ctx, s: x + 1.3 }, 77);
    FX.inlay(f, abs(sd - band - 0.04), 0.018, 0.15);
    const ey = DH + 0.42, e = eyeD(x, y - ey, 0.36, 0.15), ir = hypot(x, y - ey) - 0.12;
    FX.carve(f, e, 0.008, 0.6, 0.2); FX.inlay(f, abs(e + 0.012), 0.012, 0.6); FX.relief(f, ir, 0.006); FX.engrave(f, abs(ir), 0.008, 0.002, 0.9);
    FX.carve(f, hypot(x / 0.04, (y - ey) / 0.09) - 1, 0.008, 0.9, 1.0);
    for (let k = -4; k <= 4; k++) { const a = k * 0.3, xx = sin(a) * 0.34, yy = ey + cos(a) * 0.1 + 0.06; FX.engrave(f, FX.segD(x, y, xx, yy, xx * 1.2, yy + 0.1), 0.008, 0.0016, 0.3); }
    for (const [x0, k] of [[-0.12, 1], [0.03, 1.4], [0.15, 0.8]]) { const tt = ey - 0.11 - y; if (tt > 0 && tt < 0.5 * k) { const xx = x0 + 0.02 * sin(tt * 18 + x0 * 30), d = abs(x - xx); FX.engrave(f, d, 0.014 * (1 - tt / (0.6 * k)), 0.0025, 0.9); } }
    crack([[0.62 + h0, 0.3 - y0], [0.75 + h0, 0.8 - y0], [0.68 + h0, 1.3 - y0], [0.86 + h0, 1.9 - y0]], 0.009, 0.5)(f, ctx);
    damp(MS[0].clone().multiply(at(0, 0, st.ao)), 1.7)(f, ctx);
    weep(78, 0.8)(f, ctx);
  };
}
// one storey's outside face: rubble, a bronze band and runes under the cornice, moons low down, cracks, damp, soot;
// wins: the window surrounds carved round its openings
function wallF(i, v, wins) {
  const st = ST[i], top = i === TOP, Hf = (top ? st.H : st.H - 0.25) + st.sink, h0 = hs(st.R, N), seed = 100 + i * 10 + v;
  const cracks = [[[0.3, 0.4], [0.5, 1.0], [0.42, 1.6], [0.62, 2.2], [0.55, 2.7]], [[1.4, 0.9], [1.25, 1.5], [1.35, 2.0], [1.2, 2.8], [1.3, 3.3]], [[0.9, 2.6], [0.7, 3.0], [0.8, 3.4]]][(i + v) % 3];
  return (f, ctx) => {
    FX.stone(f, ctx, { seed, tone: 0.44, var: 0.8, grain: 0.4, rough: 0.0008, pits: 32, cracks: 0.9, wear: 1.4, moss: 0.85, mossOpen: 0.22, margin: 0 });
    rubble(f, ctx, seed, { lean: (v - 1) * 0.02 });
    const tb = Hf - 0.62; if (ctx.t > tb - 0.08 && ctx.t < tb + 0.2) { f.d *= 0.3; f.tone += 0.04; FX.inlay(f, abs(ctx.t - tb), 0.014, 0.06); dim((f, ctx) => FX.runes(f, ctx.s, ctx.t, tb + 0.04, 0.1, seed, 0.075), 0.3)(f, ctx); FX.inlay(f, abs(ctx.t - tb - 0.17), 0.01, 0.05); }
    if (i === 0 || i === 2) dim(moonBand(st.sink + 0.18, 0.2, seed, 0.3), 0.3)(f, ctx);
    weep(seed, 0.9)(f, ctx);
    for (const W of wins) window_(f, ctx, W);
    if (!wins.length || i % 2) crack(cracks.map(([s, t]) => [s * h0, t]), 0.009, 0.5)(f, ctx);
    if (i === 0) damp(MS[0].clone(), 1.7)(f, ctx);
    if (i >= 3) { const k = S(Hf * 0.4, Hf, ctx.t) * S(-0.2, 0.5, FX.fbm(ctx.p[0] * 1.3, ctx.p[1] * 1.3, ctx.p[2] * 1.3, 2)); f.tone -= 0.12 * k; }
  };
}

// ------------------------------------------------------------------ the hat, the turrets, the chimney (frames)
const HAT = { R: 3.5, Hc: 3.2, rT: 0.62, tipH: 2.0, bend: 1.3 };
const M_HAT = MS[TOP].clone().multiply(at(0, ST[TOP].H + 0.02, 0)).multiply(rotY(0.25));
const TUR = [
  { st: 1, ang: 104, d: 4.08, y: 1.5, lean: 0.06, s: 0.95, H: 2.5, R: 0.98, hat: [0.12, -0.08], bend: 0.6 },
  { st: 3, ang: -65, d: 3.66, y: 1.25, lean: 0.11, s: 0.78, H: 2.5, R: 0.98, hat: [-0.14, 0.1], bend: -0.55 },
];
const M_TUR = TUR.map(t => { const a = t.ang * DEG - ST[t.st].tw; return MS[t.st].clone().multiply(at(sin(a) * t.d, t.y, cos(a) * t.d)).multiply(rotY(a)).multiply(rotX(t.lean)).multiply(sc(t.s)); });
const M_THAT = TUR.map((t, k) => M_TUR[k].clone().multiply(at(0, t.H + 0.02, 0)).multiply(rotZ(t.hat[0])).multiply(rotX(t.hat[1])));
const THAT = { R: 1.32, Hc: 1.9, rT: 0.3, tipH: 1.05 };
// the crooked-finger chimney climbs the back right of the fourth storey (its flue comes up inside the wall from the
// kitchen hearth below)
const CH = { st: 3, spine: [[105, 3.86, -0.2], [104, 3.95, 2.2], [102, 4.02, 4.6], [98, 3.92, 6.5], [90, 3.4, 8.1], [80, 2.62, 9.0], [70, 2.0, 9.15], [62, 1.6, 8.9]].map(([a, r, y]) => [sin(a * DEG - ST[3].tw) * r, y, cos(a * DEG - ST[3].tw) * r]), r: 0.4 };
const M_CH = MS[CH.st];

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 3.0, HI_STEP = 0.014;
export const META = {
  WL, Y0, FT, FR: 3.78, PH, PTW,
  st: ST.map(s => ({ R: s.R, ao: s.ao, ai: s.ai, H: s.H, F: s.F, tw: s.tw, sink: s.sink, k: s.k, c: s.c, m: s.M.toArray() })),
  win: WIN, door: DOOR,
  fl: FL.map(f => ({ ...f })),
  tur: TUR.map((t, k) => ({ R: t.R, H: t.H, s: t.s, st: t.st, m: M_TUR[k].toArray(), mHat: M_THAT[k].toArray(), bend: t.bend })), that: THAT,
  hat: { m: M_HAT.toArray(), R: HAT.R, Hc: HAT.Hc, rT: HAT.rT, tipH: HAT.tipH, bend: HAT.bend },
  ch: { m: M_CH.toArray(), spine: CH.spine, r: CH.r },
};
