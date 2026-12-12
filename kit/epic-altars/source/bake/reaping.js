// A06 · The Reaping Hearth (Harvest Downs, warm turning uneasy). A pale chalk-stone hearth altar: a great millstone
// laid as a table on a squat ten-sided base, its eye sunk into a stone fire-hollow; a ten-sided threshing floor paved in
// rings of setts with brass wheat ears raying out like a sun; a second millstone standing on edge behind it in a stone
// cradle, a brass "harvest sun" round its eye; four mushroom-capped staddle stones round the floor.
import { FX, nBlock, lathe, slab, box, plain, all, moonBand, runeBand, goldLine, cutLine, grounded, circlePts, ngonInside, at, rotY, DEG } from './shapes.js';
const { abs, hypot, max, min, sin, cos, atan2, PI, floor, round } = Math;

export const B = {
  floor: { R: 2.65, y0: -0.3, y1: 0.16 },
  foot: { R: 1.02, y0: 0.16, y1: 0.27 },
  base: { R0: 0.9, R1: 0.78, y0: 0.27, y1: 0.71 },
  mill: { R: 1.28, yU: 0.71, yT: 0.98, eye: 0.44, yH: 0.81 },
  sun: { R: 1.15, y: 1.66, z: -1.52, th: 0.28 },
  cradle: { w: 1.56, d: 0.62, y0: 0.16, y1: 0.62 },
  staddle: { R: 2.12, ang: [52, -52, 132, -132], y1: 0.6 },
};
const M = B.mill;

// ---- small carving helpers (all in a face's own metres)
const fillMetal = (f, sdf, glow = 0.6) => FX.inlay(f, max(0, sdf + 0.01), 0.02, glow);
const ellD = (x, y, a, b) => (hypot(x / a, y / b) - 1) * min(a, b);
// a wheat ear along +y from (0,0), `len` long: stalk, then grains alternating either side, and whiskers (awns)
function wheatD(x, y, len) {
  const stalk = FX.segD(x, y, 0, 0, 0, len * 0.98);
  let grains = 9;
  const g0 = len * 0.42, gn = 7, gs = (len * 0.98 - g0) / gn;
  for (let k = 0; k < gn; k++) for (const sd of [-1, 1]) {
    const cy = g0 + (k + (sd > 0 ? 0.5 : 0)) * gs, cx = sd * len * 0.045, a = sd * 0.5;
    const qx = (x - cx) * cos(a) - (y - cy) * sin(a), qy = (x - cx) * sin(a) + (y - cy) * cos(a);
    grains = min(grains, ellD(qx, qy, len * 0.035, len * 0.075));
  }
  let awns = 9; for (let k = 2; k < gn; k++) for (const sd of [-1, 1]) { const cy = g0 + (k + (sd > 0 ? 0.5 : 0)) * gs, cx = sd * len * 0.06; awns = min(awns, FX.segD(x, y, cx, cy, cx + sd * len * 0.16, cy + len * 0.2)); }
  return { stalk, grains, awns };
}
function wheatCarve(f, x, y, len, metal = true, glow = 0.5) {
  const w = wheatD(x, y, len);
  if (metal) { FX.inlay(f, w.stalk, len * 0.022, glow); fillMetal(f, w.grains, glow); }
  else { FX.engrave(f, w.stalk, len * 0.025, 0.0016, 0); FX.carve(f, w.grains, 0.003, 0.5, 0); }
  FX.engrave(f, w.awns, len * 0.012, 0.0009, metal ? glow * 0.6 : 0, 0.3);
}
// a sickle: a crescent blade with a short handle, the blade opening up and to the right
function sickleD(x, y, s) {
  const c = hypot(x, y) - s, c2 = hypot(x - s * 0.28, y + s * 0.1) - s * 0.9, blade = max(c, -c2, -(y + s * 0.15));
  const handle = FX.segD(x, y, -s * 0.95, -s * 0.18, -s * 0.95, -s * 0.9) - s * 0.07;
  return min(blade, handle);
}
// millstone dress: ten "harps" of furrows, each harp's furrows parallel to its master furrow, which runs off the
// centre (tangent to a small draft circle). x, y on the face, the eye at (0, 0); r0..r1 the dressed band
function millDress(f, x, y, r0, r1, o = {}) {
  const r = hypot(x, y); if (r < r0 || r > r1) return;
  const draft = o.draft ?? 0.14, pitch = o.pitch ?? 0.085, a = atan2(x, y), sec = 2 * PI / 10, k = floor(a / sec), a0 = k * sec;
  // into the harp's frame: the master furrow runs along +v from the draft circle, its perpendicular u
  const ca = cos(a0), sa = sin(a0), u = x * ca - y * sa, v = x * sa + y * ca, q = u + draft; // q: distance from the master furrow's line
  if (q < 0) return;
  const i = floor(q / pitch), fq = q - i * pitch, w = pitch * 0.36;
  if (fq < w) { const k2 = fq / w; f.d += (o.depth ?? 0.004) * (1 - k2) * sst(r0, r0 + 0.04, r) * sst(r1, r1 - 0.03, r); f.ink *= 1 - 0.35 * (1 - k2); f.tone -= 0.05 * (1 - k2); }
  else { const st = abs(((v * 60) % 1 + 1) % 1 - 0.5); if (st < 0.12) { f.d += 0.0005; f.ink *= 0.93; } } // fine cracking on the lands
  void v;
}
const sst = FX.sst;
// copies of a whole shape: every chart's instances, repeated under each matrix
const copies = (list, mats) => { for (const c of list) c.inst = mats.flatMap(m => c.inst.map(i => m.clone().multiply(i))); return list; };

export function charts() {
  const L = [];
  // ---------------------------------------------------------------- the threshing floor
  const F = B.floor;
  const floor_ = (f, ctx) => {
    const { s, t } = ctx, r = hypot(s, t), a = atan2(s, -t);
    FX.stone(f, ctx, { seed: 21, tone: 0.56, var: 0.65, grain: 0.3, rough: 0.0004, pits: 28, cracks: 0.7, wear: 1, moss: 0.45, mossOpen: 0.18 * sst(1.9, 2.5, r) });
    // rings of setts
    if (r > 1.0 && r < 2.28) {
      const rw = 0.19, ri = floor((r - 1.0) / rw), rr = r - 1.0 - ri * rw, rc = 1.0 + (ri + 0.5) * rw;
      FX.joint(f, min(rr, rw - rr), 0.004, 0.55, ctx.p);
      const cell = 0.22, along = a * rc + (ri % 2) * cell * 0.5, j = abs(along - round(along / cell) * cell);
      FX.joint(f, j, 0.004, 0.5, ctx.p);
      // each sett a touch domed and its own tone
      const id = ri * 131 + round(along / cell); f.tone += 0.05 * sin(id * 12.9898) ; f.d += 0.0012 * sst(0, 0.03, min(rr, rw - rr, j));
    }
    // brass: a ring, the floor's ten-sided border, and ten wheat ears raying out between the rings
    FX.inlay(f, abs(r - 0.98), 0.03, 0.7);
    FX.inlay(f, abs(r - 2.3), 0.028, 0.7);
    FX.inlay(f, abs(ngonInside(10, F.R, s, t) - 0.07), 0.04, 0.6);
    { const sec = 2 * PI / 10, k = round(a / sec), a0 = k * sec, ca = cos(a0), sa = sin(a0); // into the ray's frame
      const x = s * ca + t * sa, y = -(-s * sa + t * ca); // y outward along the ray, x across it
      wheatCarve(f, x, y - 1.18, 0.95, true, 0.55);
      // between the rays: a small ten-pointed star
      const a1 = (k + 0.5) * sec, cx = sin(a1) * 1.95, cy = -cos(a1) * 1.95; FX.carve(f, FX.starD(s - cx, t - cy, 0.07, 0.03, 10, 0), 0.003, 0.5, 0.6);
    }
    // the harvest moons round the rim
    if (r > 2.33 && r < 2.52) FX.frieze(f, a * 2.42, r - 2.35, 0.16, 7, 0.2);
    if (r < 0.95) { f.glow = 0; f.metal *= 0.3; }
  };
  L.push(...nBlock({ n: 10, R: F.R, y0: F.y0, y1: F.y1, side: v => all(plain(10 + v, { tone: 0.6, var: 0.6, pits: 50, course: 0.23, cuts: 0.62, tool: { a: 0.9, pitch: 0.011, depth: 0.0007 }, moss: 0.6 }), grounded(0, 0.16, 3 + v), runeBand(0.33, 0.07, 4 + v)),
    variants: 2, top: floor_, id: 'fl', tag: 'floor', dens: 0.7, topDens: 0.85, topSub: 4 }));

  // ---------------------------------------------------------------- the squat base and its foot
  const Fo = B.foot, Ba = B.base;
  L.push(...nBlock({ n: 10, R: Fo.R, y0: Fo.y0, y1: Fo.y1, side: all(plain(30, { tone: 0.58, margin: 0.02 }), cutLine(0.055)), top: plain(31, { tone: 0.6, mossOpen: 0.2, joint: 0.003 }), topTo: Ba.R0, id: 'ft', tag: 'table', dens: 0.9 }));
  const baseF = v => (f, ctx) => {
    const H = Ba.y1 - Ba.y0, w = 2 * Ba.R0 * sin(PI / 10), cx = w / 2 + (ctx.t / H) * 0, cy = H * 0.44;
    plain(32 + v, { tone: 0.6, var: 0.55, pits: 30, margin: 0.02, cracks: 0.5 })(f, ctx);
    FX.engrave(f, abs(ctx.t - 0.05), 0.005, 0.0012); FX.inlay(f, abs(ctx.t - (H - 0.05)), 0.012, 0.5);
    if (v === 0) { // a bound sheaf: ears fanned out over a tied band
      for (const an of [-0.32, -0.16, 0, 0.16, 0.32]) { const x = ctx.s - cx, y = ctx.t - (cy - 0.15), ca = cos(an), sa = sin(an); wheatCarve(f, x * ca - y * sa, x * sa + y * ca, 0.3, false); }
      FX.inlay(f, max(abs(ctx.s - cx) - 0.05, abs(ctx.t - (cy - 0.05)) - 0.012), 0.012, 0.6);
    } else { // a sickle moon over a ten-pointed star
      const d = sickleD(ctx.s - cx, ctx.t - cy - 0.02, 0.12); FX.carve(f, d, 0.005, 0.55, 0.4); FX.inlay(f, abs(d + 0.008), 0.006, 0.6);
      FX.carve(f, FX.starD(ctx.s - cx - 0.02, ctx.t - cy + 0.11, 0.045, 0.02, 10, 0), 0.003, 0.5, 0.7);
    }
    FX.runes(f, ctx.s, ctx.t, H - 0.14, 0.05, 3 + v, 0.04);
  };
  L.push(...nBlock({ n: 10, R0: Ba.R0, R1: Ba.R1, y0: Ba.y0, y1: Ba.y1, side: baseF, variants: 2, top: false, id: 'tb', tag: 'table', dens: 1.25 }));

  // ---------------------------------------------------------------- the millstone table
  const SEG = 10, R = M.R;
  // its rim: a band of harvest moons between brass lines
  L.push(...lathe({ profile: [[R, M.yU + 0.03], [R, M.yT]], seg: SEG, nv: 2, id: 'mS', tag: 'table', dens: 1.3, edges: { t0: 'edge', t1: 'edge' },
    field: all(plain(40, { tone: 0.6, var: 0.6, pits: 40, cracks: 0.5, margin: 0 }), goldLine(0.035, 0.012, 0.6), goldLine(0.215, 0.012, 0.6), moonBand(0.06, 0.13, 6, 0.2)) }));
  // its underside, a small chamfer up to the rim
  L.push(...lathe({ profile: [[0.74, M.yU], [R - 0.05, M.yU], [R, M.yU + 0.03]], seg: SEG, nv: 2, id: 'mU', tag: 'table', dens: 0.35, edges: { t0: 'inner', t1: 'edge' }, field: plain(41, { tone: 0.42 }) }));
  // its top: the dressed grinding face, a brass ring at the rim, a brass ten-pointed star round the eye, soot near the fire
  const topF = (f, ctx) => {
    const [x, , z] = ctx.p, r = hypot(x, z);
    FX.stone(f, ctx, { seed: 45, tone: 0.6, var: 0.55, grain: 0.35, rough: 0.0003, pits: 22, cracks: 0.45, wear: 1.0, moss: 0.2 });
    millDress(f, x, -z, 0.74, 1.15);
    FX.inlay(f, abs(r - 1.2), 0.022, 0.6);
    const sd = FX.starD(x, -z, 0.71, 0.5, 10, PI / 10); FX.inlay(f, abs(sd), 0.022, 0.8); FX.engrave(f, abs(sd + 0.04), 0.005, 0.0012, 0.4);
    const soot = sst(0.62, 0.45, r) * (0.75 + 0.25 * FX.fbm(x * 9, z * 9, 3, 2)); f.tone -= 0.32 * soot; f.ink *= 1 - 0.2 * soot;
  };
  L.push(...lathe({ profile: [[R, M.yT], [M.eye, M.yT]], seg: SEG, nv: 4, id: 'mT', tag: 'table', dens: 1.25, edges: { t0: 'edge', t1: 'edge' }, field: topF }));
  // the fire-hollow: a stone bowl sunk through the eye, black with soot, its bed of ash glowing when the altar is lit
  const hollowF = (f, ctx) => {
    const [x, y, z] = ctx.p, r = hypot(x, z);
    FX.stone(f, ctx, { seed: 47, tone: 0.3, var: 0.6, pits: 50, cracks: 1.0, wear: 0.6, moss: 0 });
    f.tone -= 0.18 * sst(0.95, 0.85, y);
    const n = FX.fbm(x * 14, z * 14, 5, 3); if (y < M.yH + 0.03) { f.glow = max(f.glow, 0.85 * sst(-0.1, 0.4, n) * sst(0.36, 0.1, r)); f.tone += 0.1 * sst(0.1, 0.5, n); }
    FX.engrave(f, abs(r - 0.3), 0.01, 0.002, 0.5);
  };
  L.push(...lathe({ profile: [[M.eye, M.yT], [M.eye - 0.03, M.yT - 0.025], [0.38, 0.9], [0.33, 0.845], [0.26, M.yH + 0.004], [0.001, M.yH]], seg: SEG, nv: 8, id: 'mH', tag: 'table', dens: 1.0, edges: { t0: 'edge', t1: 'seam' }, field: hollowF }));

  // ---------------------------------------------------------------- the sun-stone: a millstone on edge, in a cradle
  const S = B.sun, Cr = B.cradle, z1 = S.z + S.th / 2, z0 = S.z - S.th / 2;
  const sunF = (f, ctx) => {
    const x = ctx.s, y = ctx.t - S.y, r = hypot(x, y);
    FX.stone(f, ctx, { seed: 60, tone: 0.6, var: 0.6, grain: 0.35, rough: 0.0004, pits: 26, cracks: 0.6, wear: 1.2, moss: 0.4, mossOpen: 0.15 * sst(-0.4, -1.0, y) });
    millDress(f, x, y, 0.72, 0.98, { pitch: 0.08 });
    FX.inlay(f, abs(r - 1.0), 0.024, 0.7); FX.inlay(f, abs(r - 0.7), 0.018, 0.7);
    if (r > 1.02 && r < 1.13) FX.frieze(f, atan2(x, y) * 1.07, r - 1.025, 0.1, 9, 0.17);
    // the harvest sun: a great ten-pointed star round the eye, its rays wheat ears
    const sd = FX.starD(x, y, 0.62, 0.36, 10, 0); FX.inlay(f, abs(sd), 0.03, 1.0); FX.carve(f, sd, 0.004, 0.25, 0); FX.engrave(f, abs(sd + 0.06), 0.006, 0.0014, 0.8);
    if (r < 0.62 && r > 0.25) { const sec = 2 * PI / 10, a = atan2(x, y), k = round(a / sec), a0 = k * sec, ca = cos(a0), sa = sin(a0); wheatCarve(f, x * ca - y * sa, x * sa + y * ca - 0.27, 0.3, true, 0.9); }
    FX.inlay(f, abs(r - 0.21), 0.02, 0.9);
  };
  L.push(...slab({ outline: circlePts(S.R, 0, S.y, 72), holes: [circlePts(0.16, 0, S.y, 24)], z0, z1, smooth: true, sub: 1, id: 'sun', tag: 'sun', dens: 1.05, sideDens: 0.8, front: sunF,
    side: all(plain(62, { tone: 0.56, wear: 1.2, margin: 0 }), (f, ctx) => { if (ctx.s > 0) FX.engrave(f, abs(ctx.t - S.th / 2), 0.008, 0.0016, 0); }) }));
  // the cradle it stands in
  const cradleF = (f, ctx) => {
    plain(64, { tone: 0.56, var: 0.6, margin: 0.025, cracks: 0.6, moss: 0.7 })(f, ctx); grounded(0.16, 0.12, 5)(f, ctx);
    FX.engrave(f, abs(ctx.t - 0.05), 0.005, 0.0012); FX.inlay(f, abs(ctx.t - (Cr.y1 - Cr.y0 - 0.05)), 0.012, 0.5);
    if (ctx.s > 0.2 && ctx.s < Cr.w - 0.2) FX.runes(f, ctx.s, ctx.t, 0.12, 0.08, 11, 0.07);
    FX.carve(f, FX.starD(ctx.s - 0.1, ctx.t - 0.23, 0.05, 0.022, 10, 0), 0.003, 0.5, 0.6); FX.carve(f, FX.starD(ctx.s - (Cr.w - 0.1), ctx.t - 0.23, 0.05, 0.022, 10, 0), 0.003, 0.5, 0.6);
  };
  L.push(...box({ w: Cr.w, d: Cr.d, y0: Cr.y0, y1: Cr.y1, front: cradleF, side: plain(65, { tone: 0.56, margin: 0.025 }), top: plain(66, { tone: 0.58, mossOpen: 0.5, moss: 0.8 }), place: at(0, 0, S.z), id: 'cr', tag: 'sun', dens: 0.85 }));

  // ---------------------------------------------------------------- four staddle stones (the mushroom stones granaries stand on)
  const St = B.staddle, mats = St.ang.map(a => rotY(a * DEG).multiply(at(0, 0, St.R)));
  const post = nBlock({ n: 10, R0: 0.17, R1: 0.11, y0: F.y1, y1: St.y1, side: all(plain(70, { tone: 0.58, pits: 50, cracks: 0.6, margin: 0.01 }), grounded(F.y1, 0.1, 7), cutLine(0.3, 0.005, 0.0012, 0.3)), top: false, id: 'stP', tag: 'staddle', dens: 0.8 });
  const cap = lathe({ profile: [[0.07, St.y1], [0.3, St.y1 + 0.015], [0.33, St.y1 + 0.05], [0.31, St.y1 + 0.09], [0.22, St.y1 + 0.125], [0.001, St.y1 + 0.135]], seg: 10, nv: 6, id: 'stC', tag: 'staddle', dens: 0.8, edges: { t0: 'inner', t1: 'seam' },
    field: (f, ctx) => { plain(72, { tone: 0.6, pits: 40, cracks: 0.6, moss: 0.9, mossOpen: 0.35, margin: 0 })(f, ctx); const [x, y, z] = ctx.p; if (y > St.y1 + 0.1) FX.inlay(f, abs(hypot(x, z) - 0.16), 0.012, 0.6); } });
  L.push(...copies([...post, ...cap], mats));
  return L;
}

export const SIZE = [2048, 2048], GROUND = 0, AO_FAR = 2.4, HI_STEP = 0.0028;
export const META = {
  floorY: B.floor.y1, floorR: B.floor.R * cos(PI / 10) - 0.12,
  topY: B.mill.yT, topR: B.mill.R, eye: B.mill.eye, hearthY: B.mill.yH,
  footY: B.foot.y1, footR: B.foot.R,
  sun: { ...B.sun }, cradle: { ...B.cradle, z: B.sun.z },
  staddles: B.staddle.ang.map(a => [sin(a * DEG) * B.staddle.R, B.staddle.y1 + 0.135, cos(a * DEG) * B.staddle.R]),
  corners: Array.from({ length: 10 }, (_, k) => { const an = (18 + 36 * k) * DEG, R = B.floor.R - 0.32; return [sin(an) * R, B.floor.y1, cos(an) * R]; }),
};
