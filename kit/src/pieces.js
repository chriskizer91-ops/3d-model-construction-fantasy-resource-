// THE RUIN KIT — every piece built from a plan on a 1 m grid with shared standard heights,
// so they snap together like bricks: walls join towers at the wall-walk doors, a gatehouse is
// tower + gate block + tower, corners turn the wall, the keep stands in the bailey.
import * as THREE from 'three';
import { Kit, wallSlab, archRing, column, pointedPts, roundPts, rectPts, M, box, D2R } from './kitgeo.js';

export const STD = {
  walk: 9.0,          // wall-walk height everywhere
  thick: 2.4,         // curtain wall thickness
  parapet: 1.2, merlonH: 1.0, merlonW: 0.95, crenel: 0.65,
  towerR: 4.0, towerRin: 2.55, towerRoof: 13.5, towerTop: 15.9,
  gateW: 8.0, gateD: 6.0, passage: 4.6, gateSpring: 4.0,
  door: { w: 1.25, h: 3.2 },      // fits a 2 m person
};
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- shared bits ------------------------------------------------------------------------------
function merlons(K, frame, len, y0, thick, skip = () => false) {
  const pitch = STD.merlonW + STD.crenel, n = Math.floor((len - 0.2) / pitch);
  const start = (len - n * pitch + STD.crenel) / 2;
  for (let i = 0; i < n; i++) {
    const u = start + i * pitch + STD.merlonW / 2; if (skip(u)) continue;
    K.add('dressed', box(STD.merlonW, STD.merlonH, thick), new THREE.Matrix4().makeTranslation(u, y0 + STD.merlonH / 2, 0).premultiply(frame));
    K.add('dressed', box(STD.merlonW + 0.08, 0.12, thick + 0.08), new THREE.Matrix4().makeTranslation(u, y0 + STD.merlonH + 0.06, 0).premultiply(frame));
  }
}
function ivyCard(K, p, n, w, h, r) {
  // a hanging strip of ivy flat on a wall: p = top centre, n = outward normal
  const t = new THREE.Vector3(n.z, 0, -n.x);
  const o = p.clone().addScaledVector(n, 0.05);
  const u0 = Math.floor(r() * 2) * 0.5;
  K.card('ivy', [o.clone().addScaledVector(t, -w / 2).add(new THREE.Vector3(0, -h, 0)), o.clone().addScaledVector(t, w / 2).add(new THREE.Vector3(0, -h, 0)), o.clone().addScaledVector(t, w / 2), o.clone().addScaledVector(t, -w / 2)].map((v) => [v.x, v.y, v.z]),
    [[u0, 0], [u0 + 0.5, 0], [u0 + 0.5, 1], [u0, 1]]);
}
function rubblePile(K, x, z, n, spread, r, mat = 'rubble', frame = null) {
  for (let i = 0; i < n; i++) {
    const s = 0.35 + r() * 0.5, a = r() * 6.28, d = Math.sqrt(r()) * spread;
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5));
    m.setPosition(x + Math.cos(a) * d, s * 0.35, z + Math.sin(a) * d);
    if (frame) m.premultiply(frame);
    K.add(i % 3 ? mat : 'dressed', box(s * 1.3, s * 0.8, s), m);
  }
  const mound = new THREE.IcosahedronGeometry(1, 1); mound.scale(spread * 0.9, 0.45, spread * 0.8);
  const mm = M(x, 0, z); if (frame) mm.premultiply(frame);
  K.add(mat, mound, mm);
}

// ---- WALLS -------------------------------------------------------------------------------------
// local frame: runs along +x from 0 to len, outside faces +z, centred on z = 0
export function wallStraight(len = 8, opts = {}) {
  // opts: ruin (one breach, old 8 m piece) · breaches [{c, w}] · stairs [u0] · posterns [u] · buttress · name · endRuin
  const K = new Kit(opts.name || (opts.ruin ? `wall_broken_${len}m` : `wall_${len}m`));
  const r = rng(opts.seed || len * 7 + (opts.ruin ? 3 : 0));
  const T = STD.thick, H = STD.walk;
  let breaches = opts.breaches || [];
  if (opts.ruin) breaches = [{ c: len * (0.4 + r() * 0.2), w: len * 0.5 }];
  const ph = r() * 10;
  const ruined = breaches.length > 0 || opts.endRuin;
  let top = H;
  if (ruined) {
    top = (u) => {
      let h = H;
      for (const b of breaches) { const d = Math.abs(u - b.c) / b.w; h = Math.min(h, 2.0 + (H - 2) * Math.pow(Math.min(1, Math.max(0, (d - 0.12) / 0.75)), 1.3)); }
      if (opts.endRuin) h = Math.min(h, H - (H - 1.4) * Math.pow(Math.min(1, u / len), 0.7) + 1.1 * Math.sin(u * 2.1 + ph) * Math.min(1, u / 1.2) - 0.8 * Math.max(0, Math.sin(u * 5.3 + ph * 2)));   // falls away to a ragged stump
      return Math.min(H, h + 0.35 * Math.sin(u * 3.7 + ph) + 0.2 * Math.sin(u * 9.1 + ph * 2));
    };
  }
  const posterns = opts.posterns || [];
  const holes = posterns.map((u) => pointedPts(u, 1.25, -0.01, 2.05, 6));
  wallSlab(K, new THREE.Matrix4(), len, T, top, holes, { top: ruined ? 'rubble' : 'flag' });
  // small doors through the wall: dressed arch rings on both faces, an old door leaf standing open
  for (const u of posterns) {
    archRing(K, new THREE.Matrix4().makeTranslation(0, 0, T / 2), u, 1.25, 2.05, 0.24, 0.22, 0.06);
    archRing(K, new THREE.Matrix4().makeRotationY(Math.PI).setPosition(2 * u, 0, -T / 2), u, 1.25, 2.05, 0.24, 0.22, 0.06);
    K.add('wood', box(1.15, 2.4, 0.08), new THREE.Matrix4().makeRotationY(1.25).setPosition(u - 0.62 + 0.57 * Math.cos(1.25), 1.2, -T / 2 - 0.57 * Math.sin(1.25)));
  }
  // outer parapet with merlons where the wall still stands full height
  const pf = new THREE.Matrix4().makeTranslation(0, 0, T / 2 - 0.3);
  const full = (u) => !ruined || top(u) >= H - 0.05;
  const segs = []; let s0 = null;
  for (let u = 0; u <= len + 0.01; u += 0.25) { const f = u <= len && full(u); if (f && s0 === null) s0 = u; if (!f && s0 !== null) { segs.push([s0, u - 0.25]); s0 = null; } }
  if (s0 !== null) segs.push([s0, len]);
  for (const [a, b] of segs) if (b - a > 0.6) {
    const f = new THREE.Matrix4().makeTranslation(a, 0, 0).premultiply(pf);
    wallSlab(K, f, b - a, 0.6, H + STD.parapet, [], { top: 'dressed', base: H });
    merlons(K, f, b - a, H + STD.parapet, 0.6);
    K.add('dressed', box(b - a, 0.25, 0.2), M((a + b) / 2, H - 0.4, T / 2 + 0.08));     // string course
  }
  // buttresses on the outside every 8 m (not at ends, doors or breaches)
  if (opts.buttress) for (let u = 4; u < len - 1.5; u += 8) {
    if (posterns.some((p) => Math.abs(p - u) < 2) || (ruined && top(u) < H - 0.5)) continue;
    K.add('stone', box(1.2, 4.6, 1.1), M(u, 2.3, T / 2 + 0.55), 'box');
    K.add('stone', box(0.95, 2.6, 0.62), M(u, 5.9, T / 2 + 0.31));
    K.add('dressed', box(1.3, 0.2, 1.2), new THREE.Matrix4().makeRotationX(0.62).setPosition(u, 4.75, T / 2 + 0.6));
    K.add('dressed', box(1.05, 0.2, 0.72), new THREE.Matrix4().makeRotationX(0.75).setPosition(u, 7.35, T / 2 + 0.3));
  }
  // stone stairs up the inside face to the wall walk: 36 steps of 0.25 m, 0.3 m deep, 1.2 m wide
  for (const u0 of opts.stairs || []) {
    const rise = H / 36, run = 0.3, sh = new THREE.Shape(); sh.moveTo(u0, 0);
    for (let i = 0; i < 36; i++) { sh.lineTo(u0 + i * run, (i + 1) * rise); sh.lineTo(u0 + (i + 1) * run, (i + 1) * rise); }
    sh.lineTo(u0 + 36 * run, 0); sh.lineTo(u0, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false }); g.translate(0, 0, -T / 2 - 1.21);
    splitByFacing(K, g, (n) => (n.y > 0.7 ? 'dressed' : 'stone'));
  }
  if (ruined) for (const b of breaches) { rubblePile(K, b.c, T / 2 + 1.4, Math.round(b.w * 3.5), Math.min(2.6, b.w * 0.45), r); rubblePile(K, b.c, -T / 2 - 1.3, Math.round(b.w * 2.5), Math.min(2.2, b.w * 0.38), r); }
  if (opts.endRuin) rubblePile(K, len - 0.4, 0, 14, 2.0, r);
  for (let i = 0; i < Math.round(len / 4); i++) {
    const u = 0.8 + r() * (len - 1.6), h = ruined ? Math.min(top(u), H) : H + STD.parapet;
    if (posterns.some((p) => Math.abs(p - u) < 1.2) || h < 2.5) continue;
    ivyCard(K, new THREE.Vector3(u, h, T / 2), new THREE.Vector3(0, 0, 1), 1.2 + r() * 0.8, Math.min(h - 0.3, 3 + r() * 4), r);
  }
  K.snaps.push({ at: [0, 0, 0], facing: [-1, 0, 0] });
  if (!opts.endRuin) K.snaps.push({ at: [len, 0, 0], facing: [1, 0, 0] });
  for (const u of posterns) K.snaps.push({ at: [u, 0, -T / 2], facing: [0, 0, -1], kind: 'door' });
  return K.finish(opts.seed || len);
}
function splitByFacing(K, g, pick) {
  const ng = g.index ? g.toNonIndexed() : g, pos = ng.attributes.position, b = {};
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    A.fromBufferAttribute(pos, i); B.fromBufferAttribute(pos, i + 1); C.fromBufferAttribute(pos, i + 2);
    n.subVectors(B, A).cross(e.subVectors(C, A)).normalize(); const m = pick(n);
    (b[m] || (b[m] = [])).push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z);
  }
  for (const [m, arr] of Object.entries(b)) { const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); K.add(m, h); }
}

// ---- HUTS ------------------------------------------------------------------------------------------
// a round wall built in slices (like the tower), openings cut on the inside face so a 2 m person fits
function ringWall(K, R, Ri, N, ys, opening, mats = {}, xf = null) {
  const P = (i, y, rad) => { const th = (i / N * 360 - 180) * D2R; return new THREE.Vector3(rad * Math.sin(th), y, rad * Math.cos(th)); };
  const cell = (i, j) => { if (j < 0 || j >= ys.length - 1) return false; i = (i + N) % N; return !opening((i + 0.5) / N * 360 - 180, (ys[j] + ys[j + 1]) / 2); };
  const quad = (arr, a, b, c, d) => arr.push(a, b, c, a, c, d);
  const o = [], n = [], cap = [];
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < N; i++) {
    if (!cell(i, j)) continue;
    const y0 = ys[j], y1 = ys[j + 1];
    const o00 = P(i, y0, R), o10 = P(i + 1, y0, R), o11 = P(i + 1, y1, R), o01 = P(i, y1, R), i00 = P(i, y0, Ri), i10 = P(i + 1, y0, Ri), i11 = P(i + 1, y1, Ri), i01 = P(i, y1, Ri);
    quad(o, o00, o10, o11, o01); quad(n, i00, i01, i11, i10);
    if (!cell(i, j + 1)) quad(cap, o01, o11, i11, i01);
    if (j > 0 && !cell(i, j - 1)) quad(cap, o00, i00, i10, o10);
    if (!cell(i - 1, j)) quad(cap, o00, o01, i01, i00);
    if (!cell(i + 1, j)) quad(cap, o10, i10, i11, o11);
  }
  const g = (arr) => new THREE.BufferGeometry().setFromPoints(arr);
  K.add(mats.out || 'stone', g(o), xf, { cyl: [0, 0, R] }); K.add(mats.in || 'stoneIn', g(n), xf, { cyl: [0, 0, Ri] }); K.add(mats.cap || 'dressed', g(cap), xf);
}
function hearth(K, x, z, r) {
  for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; K.add('rubble', box(0.26, 0.18, 0.2), new THREE.Matrix4().makeRotationY(-a).setPosition(x + 0.48 * Math.cos(a), 0.09, z + 0.48 * Math.sin(a))); }
  K.add('glow', new THREE.CircleGeometry(0.34, 10).rotateX(-Math.PI / 2), M(x, 0.04, z));
  K.add('beam', box(0.7, 0.09, 0.09), new THREE.Matrix4().makeRotationY(0.5).setPosition(x, 0.1, z));
}
const halfOpenFor = (w, Ri, N) => { const step = 360 / N; return Math.max(1, Math.floor((w / 2) / Ri / D2R / step + 0.5)) * step; };

// round stone hut with a thatched cone roof. Door faces +z. 6.6 m across at the eaves.
export function hutRound(opts = {}) {
  const K = new Kit('hut_round'); const r = rng(41);
  const R = 2.8, Ri = 2.3, N = 48, STEP = 360 / N, ys = [0, 0.5, 1.0, 1.65, 2.3, 2.95];
  const DOOR = halfOpenFor(1.1, Ri, N), WINS = [120 + STEP / 2, -105 - STEP / 2];
  const near = (t, a, h) => Math.abs(((t - a + 540) % 360) - 180) < h;
  ringWall(K, R, Ri, N, ys, (th, y) => (y < 2.3 && near(th, 0, DOOR)) || (y > 1.0 && y < 1.65 && WINS.some((a) => near(th, a, STEP / 2 + 0.01))));
  // lintel over the door, window glow inside
  const dw = 2 * R * Math.sin(DOOR * D2R);
  K.add('beam', box(dw + 0.5, 0.24, 0.62), M(0, 2.42, (R + Ri) / 2));
  for (const a of WINS) { const q = a * D2R; K.add('glow', new THREE.PlaneGeometry(0.4, 0.55), new THREE.Matrix4().makeRotationY(q + Math.PI).setPosition((Ri + 0.02) * Math.sin(q), 1.32, (Ri + 0.02) * Math.cos(q))); }
  // thatch: cone from 3.3 m at 2.3 m up to the peak at 6.6 m, a thick rolled eave
  K.add('thatch', new THREE.ConeGeometry(3.3, 4.3, 28, 3, true), M(0, 2.3 + 2.15, 0));
  K.add('thatch', new THREE.CylinderGeometry(3.28, 3.38, 0.28, 28, 1, true), M(0, 2.24, 0));
  K.add('thatch', new THREE.ConeGeometry(0.32, 0.5, 8), M(0, 6.78, 0));
  // rafters seen from inside, a floor, the hearth, the door standing open
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, len = Math.hypot(3.0, 4.0); K.add('beam', box(0.12, len, 0.12), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, -a, 0.64)).premultiply(new THREE.Matrix4()).setPosition(1.5 * Math.cos(a), 2.3 + 2.0, 1.5 * Math.sin(a))); }
  K.add('flag', new THREE.CircleGeometry(Ri + 0.02, 24).rotateX(-Math.PI / 2), M(0, 0.02, 0));
  hearth(K, 0, -0.4, r);
  K.add('wood', box(1.0, 2.2, 0.07), new THREE.Matrix4().makeRotationY(1.2).setPosition(-dw / 2 + 0.5 * Math.cos(1.2) + 0.05, 1.1, Ri + 0.15 - 0.5 * Math.sin(1.2)));
  for (let k = 0; k < 3; k++) { const a = (r() * 300 + 30) * D2R; ivyCard(K, new THREE.Vector3(R * Math.sin(a), 2.5, R * Math.cos(a)), new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), 1.0, 1.8 + r(), r); }
  K.snaps.push({ at: [0, 0, R], facing: [0, 0, 1], kind: 'door' });
  return K.finish(41);
}

// long stone cottage, 8 m × 5 m, thatched gable roof, chimney. Door on the +z long side.
// opts.ruin: roofless, walls broken down, beams fallen, rubble inside.
export function hutLong(opts = {}) {
  const ruin = !!opts.ruin; const K = new Kit(ruin ? 'hut_ruin' : 'hut_long'); const r = rng(ruin ? 63 : 53);
  const L = 8, Wd = 5, t = 0.6, eave = 2.9, pitch = 51 * D2R, ridge = eave + (Wd / 2) * Math.tan(pitch);
  const ph = r() * 9;
  const broken = (base, amp) => (u) => Math.max(0.6, base - amp * (0.5 + 0.5 * Math.sin(u * 0.75 + ph)) - 0.35 * Math.sin(u * 1.9 + ph * 2) - 0.25 * Math.max(0, Math.sin(u * 3.3 + ph * 3)));
  const door = rectPts(L / 2 - 0.6, 1.1, -0.01, 2.2), winF = rectPts(L / 2 + 1.9, 0.7, 1.0, 1.8), winB = [rectPts(2.2, 0.7, 1.0, 1.8), rectPts(L - 2.2, 0.7, 1.0, 1.8)];
  const front = new THREE.Matrix4().makeTranslation(-L / 2, 0, Wd / 2 - t / 2);
  const back = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(L / 2, 0, -Wd / 2 + t / 2);
  wallSlab(K, front, L, t, ruin ? broken(2.6, 1.4) : eave, [door, winF], { top: ruin ? 'rubble' : 'dressed' });
  wallSlab(K, back, L, t, ruin ? broken(2.2, 1.2) : eave, winB, { top: ruin ? 'rubble' : 'dressed' });
  // gable ends between the long walls (inside length 3.8 m); the roof underside meets them
  const gIn = Wd - 2 * t, gEnd = eave + t * Math.tan(pitch);
  for (const sx of [-1, 1]) {
    const f = new THREE.Matrix4().makeRotationY(sx > 0 ? Math.PI / 2 : -Math.PI / 2).setPosition(sx * (L / 2 - t / 2), 0, sx > 0 ? gIn / 2 : -gIn / 2);
    if (ruin) wallSlab(K, f, gIn, t, broken(sx > 0 ? 3.4 : 1.8, 1.0), [], { top: 'rubble' });
    else slabGable(K, f, gIn, t, sx > 0 ? [] : [rectPts(gIn / 2, 0.5, 3.4, 4.1)], gEnd, ridge);
  }
  // corner quoins: paler dressed stones up the four corners
  for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) for (let y = 0.15; y < (ruin ? 1.6 : eave - 0.1); y += 0.55) {
    const alt = Math.round(y / 0.55) % 2; K.add('dressed', box(alt ? 0.62 : 0.34, 0.26, alt ? 0.34 : 0.62), M(x * (L / 2 - (alt ? 0.29 : 0.15) + 0.02), y + 0.13, z * (Wd / 2 - (alt ? 0.15 : 0.29) + 0.02)));
  }
  // lintels
  K.add('beam', box(1.6, 0.22, t + 0.1), M(L / 2 - 0.6 - L / 2, 2.32, Wd / 2 - t / 2));
  K.add('flag', new THREE.PlaneGeometry(L - 2 * t, Wd - 2 * t).rotateX(-Math.PI / 2), M(0, 0.02, 0));
  if (!ruin) {
    // thatch: two thick slopes overhanging 0.6 m, a ridge roll
    const over = 0.6, slope = (Wd / 2 + over) / Math.cos(pitch);
    // each slope: a 0.4 m thick slab whose underside runs from the ridge down past the wall to the eave
    for (const sz of [-1, 1]) {
      const cy = ridge - (Wd / 2 + over) / 2 * Math.tan(pitch), cz = sz * (Wd / 2 + over) / 2;
      K.add('thatch', box(L + 1.0, 0.4, slope), new THREE.Matrix4().makeRotationX(sz * pitch).setPosition(0, cy + 0.2 * Math.cos(pitch), cz + sz * 0.2 * Math.sin(pitch)));
    }
    K.add('thatch', new THREE.CylinderGeometry(0.3, 0.3, L + 1.0, 10).rotateZ(Math.PI / 2), M(0, ridge + 0.42, 0));
    // chimney through the east gable, door standing open, a hearth and a table inside, window glow
    K.add('stone', box(1.0, ridge + 1.4, 1.0), M(L / 2 - 0.3, (ridge + 1.4) / 2, 0));
    K.add('dressed', box(1.2, 0.18, 1.2), M(L / 2 - 0.3, ridge + 1.45, 0));
    hearth(K, L / 2 - 1.3, 0, r);
    K.add('wood', box(1.0, 2.1, 0.07), new THREE.Matrix4().makeRotationY(1.3).setPosition(-0.6 - 0.55 + 0.5 * Math.cos(1.3), 1.05, Wd / 2 - t - 0.5 * Math.sin(1.3)));
    K.add('wood', box(1.6, 0.08, 0.8), M(-1.8, 0.78, -0.6)); for (const [dx, dz] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]]) K.add('beam', box(0.08, 0.76, 0.08), M(-1.8 + dx, 0.38, -0.6 + dz));
    for (const [x, z, ry] of [[1.9, Wd / 2 - t - 0.02, Math.PI], [-1.8, -Wd / 2 + t + 0.02, 0], [1.8, -Wd / 2 + t + 0.02, 0]]) K.add('glow', new THREE.PlaneGeometry(0.55, 0.7), M(x, 1.4, z, ry));
  } else {
    // fallen roof timbers and rubble, nature taking it back
    K.add('beam', box(5.6, 0.26, 0.26), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, 0.35, 0.33)).setPosition(-0.6, 1.0, 0.3));
    K.add('beam', box(4.2, 0.22, 0.22), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.1, -0.6, -0.12)).setPosition(1.6, 0.35, -0.8));
    rubblePile(K, 2.2, 0.6, 14, 1.4, r); rubblePile(K, L / 2 + 0.9, -1.0, 9, 1.0, r); rubblePile(K, -1.0, Wd / 2 + 0.9, 8, 1.0, r);
  }
  for (let k = 0; k < (ruin ? 6 : 3); k++) { const u = -L / 2 + 0.8 + r() * (L - 1.6), sz = r() < 0.5 ? 1 : -1; ivyCard(K, new THREE.Vector3(u, ruin ? 1.6 : eave - 0.1, sz * Wd / 2), new THREE.Vector3(0, 0, sz), 1.0 + r() * 0.6, 1.4 + r(), r); }
  K.snaps.push({ at: [-0.6, 0, Wd / 2], facing: [0, 0, 1], kind: 'door' });
  return K.finish(ruin ? 63 : 53);
}

// a square corner pier that turns the wall 90°: walls join on −x and +z... (its faces are 2.4 m)
export function wallCorner() {
  const K = new Kit('wall_corner');
  const T = STD.thick, H = STD.walk;
  wallSlab(K, new THREE.Matrix4().makeTranslation(-T / 2, 0, 0), T, T, H, [], { top: 'flag' });
  // parapets on the two outer sides
  const f1 = new THREE.Matrix4().makeTranslation(-T / 2, 0, T / 2 - 0.3);
  wallSlab(K, f1, T, 0.6, H + STD.parapet, [], { top: 'dressed', base: H }); merlons(K, f1, T, H + STD.parapet, 0.6);
  const f2 = new THREE.Matrix4().makeRotationY(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(T / 2 - 0.3, 0, T / 2));
  wallSlab(K, f2, T, 0.6, H + STD.parapet, [], { top: 'dressed', base: H }); merlons(K, f2, T, H + STD.parapet, 0.6);
  K.snaps.push({ at: [-T / 2, 0, 0], facing: [-1, 0, 0] }, { at: [0, 0, -T / 2], facing: [0, 0, -1] });
  return K.finish(11);
}

// ---- ROUND TOWER -----------------------------------------------------------------------------
// centre at the origin. Doors: ground floor at θ=180° (toward the bailey, −z); wall-walk doors at
// θ=±90° (±x) at 9 m, where walls or a gate block join. Stair to a timber floor at 9 m and on to the roof.
export function tower(opts = {}) {
  const walkDoors = opts.walk || [90, -90], ground = opts.ground ?? 180;
  const K = new Kit(opts.name || (opts.ruin ? 'tower_ruin' : 'tower'));
  const angOK = (a, gap) => [...walkDoors, ground].every((d) => Math.abs(((a - d + 540) % 360) - 180) > gap);
  const r = rng(opts.ruin ? 91 : 19);
  const R = STD.towerR, Ri = STD.towerRin, H = STD.walk;
  const Rf = (y) => R + 0.45 * Math.exp(-Math.max(0, y) / 0.9);
  const WIN_LO = [0, 135, -135, 45, -45, 90, -90, 180].filter((a) => angOK(a, 40)).slice(0, 3);
  const WIN_HI = [0, 45, -45, 180, 135, -135].filter((a) => angOK(a, 35)).slice(0, 4);
  const N = 64, STEP = 360 / N;
  // openings are sized on the INSIDE face (the narrow end of a round wall's splayed reveal)
  const halfOpen = (w) => Math.max(1, Math.floor((w / 2) / Ri / D2R / STEP + 0.5)) * STEP;
  const DOOR_HALF = halfOpen(STD.door.w + 0.1), WALK_HALF = halfOpen(1.2), WIN_HALF = STEP / 2 + 0.01;
  const ys = [0, 0.6, 1.4, STD.door.h, 4.7, 6.3, 7.6, H, H + 2.6, 12.2, STD.towerRoof, STD.towerRoof + 1.1, STD.towerTop, STD.towerTop + 1.2];
  const top = (th) => {
    if (!opts.ruin) return 99;
    const t = ((th + 540) % 360) - 180, n = Math.sin(th * 0.31) * 0.6 + Math.sin(th * 0.13 + 2) * 0.5;
    const tb = ((th - ground - 180 + 540) % 360) - 180;
    if (tb > -70 && tb < 60) return STD.towerRoof - 6.5 + 7.5 * Math.pow(Math.min(1, Math.abs(tb + 5) / 65), 1.4) + n;
    return STD.towerTop + 1.2 + n;
  };
  const opening = (th, y) => {
    const t = ((th + 540) % 360) - 180;
    const near = (a, half) => Math.abs(((t - a + 540) % 360) - 180) < half;
    if (y < STD.door.h && near(ground, DOOR_HALF)) return 'door';
    if (y > H && y < H + 2.6 && walkDoors.some((a) => near(a, WALK_HALF))) return 'door';
    if (y > 4.7 && y < 6.3 && WIN_LO.some((a) => near(a + STEP / 2, WIN_HALF))) return 'win';
    if (y > 9.6 && y < 12.2 && WIN_HI.some((a) => near(a + STEP / 2, WIN_HALF))) return 'win';
    if (y > STD.towerTop - 0.01) { const pitch = 360 / 26; if (((th + 180) % pitch) / pitch > 0.62) return 'crenel'; }
    return null;
  };
  const cell = (i, j) => {
    if (j < 0 || j >= ys.length - 1) return false;
    i = (i + N) % N; const th = (i + 0.5) / N * 360 - 180, ym = (ys[j] + ys[j + 1]) / 2;
    if (ys[j + 1] > top(th) + 0.05) return false;
    return !opening(th, ym);
  };
  const P = (i, y, rad) => { const th = (i / N * 360 - 180) * D2R; return new THREE.Vector3(rad * Math.sin(th), y, rad * Math.cos(th)); };
  const quad = (arr, a, b, c, d) => arr.push(a, b, c, a, c, d);
  const outA = [], inA = [], capA = [], topA = [];
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < N; i++) {
    if (!cell(i, j)) continue;
    const y0 = ys[j], y1 = ys[j + 1];
    const o00 = P(i, y0, Rf(y0)), o10 = P(i + 1, y0, Rf(y0)), o11 = P(i + 1, y1, Rf(y1)), o01 = P(i, y1, Rf(y1));
    const i00 = P(i, y0, Ri), i10 = P(i + 1, y0, Ri), i11 = P(i + 1, y1, Ri), i01 = P(i, y1, Ri);
    quad(outA, o00, o10, o11, o01); quad(inA, i00, i01, i11, i10);
    if (!cell(i, j + 1)) quad(j + 1 < ys.length - 1 && !opening((i + 0.5) / N * 360 - 180, (ys[j + 1] + ys[j + 2]) / 2) ? topA : topA, o01, o11, i11, i01);
    if (j > 0 && !cell(i, j - 1)) quad(capA, o00, i00, i10, o10);
    if (!cell(i - 1, j)) quad(capA, o00, o01, i01, i00);
    if (!cell(i + 1, j)) quad(capA, o10, i10, i11, o11);
  }
  const toG = (arr) => { const g = new THREE.BufferGeometry(); g.setFromPoints(arr); return g; };
  K.add('stone', toG(outA), null, { cyl: [0, 0, R] });
  K.add('stoneIn', toG(inA), null, { cyl: [0, 0, Ri] });
  if (capA.length) K.add('dressed', toG(capA));
  if (topA.length) K.add(opts.ruin ? 'rubble' : 'dressed', toG(topA));
  // string courses and a corbel table under the parapet
  // string courses: a moulded band that stops at doorways (it used to run straight across them)
  for (const y of [1.4, H - 0.3]) {
    const band = [], ro = Rf(y) + 0.12, ri = Rf(y) - 0.05, h = 0.26;
    for (let i = 0; i < N; i++) {
      const th = (i + 0.5) / N * 360 - 180; if (opening(th, y + h / 2) || y + h > top(th)) continue;
      const a0 = P(i, y, ro), a1 = P(i + 1, y, ro), b0 = P(i, y + h, ro), b1 = P(i + 1, y + h, ro), c0 = P(i, y + h, ri), c1 = P(i + 1, y + h, ri), d0 = P(i, y, ri), d1 = P(i + 1, y, ri);
      quad(band, a0, a1, b1, b0); quad(band, b0, b1, c1, c0); quad(band, d0, d1, a1, a0);
      if (opening(th - STEP, y + h / 2)) quad(band, a0, b0, c0, d0);
      if (opening(th + STEP, y + h / 2)) quad(band, a1, d1, c1, b1);
    }
    K.add('dressed', toG(band), null, { cyl: [0, 0, R] });
  }
  for (let k = 0; k < 30; k++) {
    const th = (k + 0.5) * 360 / 30 - 180; if (STD.towerRoof + 0.2 > top(th)) continue;
    const a = th * D2R;
    for (let s = 0; s < 3; s++) K.add('dressed', box(0.34, 0.24, 0.28 + s * 0.1), new THREE.Matrix4().makeRotationY(a).setPosition((R + 0.1 + s * 0.05) * Math.sin(a), STD.towerRoof - 0.6 + s * 0.24, (R + 0.1 + s * 0.05) * Math.cos(a)));
  }
  // dressed arch heads over the doors, sills under the windows, warm light in the windows
  const chord = (half) => 2 * R * Math.sin(half * D2R);
  for (const [th, y0, w, sp] of [[ground, 0, chord(DOOR_HALF), STD.door.h - chord(DOOR_HALF) * 0.866], ...walkDoors.map((a) => [a, H, chord(WALK_HALF), H + 2.6 - chord(WALK_HALF) * 0.866])]) {
    const a = th * D2R, f = new THREE.Matrix4().makeRotationY(a).setPosition((R + 0.01) * Math.sin(a), 0, (R + 0.01) * Math.cos(a));
    archRing(K, f, 0, w, sp, 0.28, 0.25, 0.08);
  }
  // wall stubs at the wall-walk doors: a joint the curtain wall or gate block butts into (seals the round-to-flat gap)
  for (const a of walkDoors) {
    const q = a * D2R, r0 = R - 0.5, r1 = R + 0.32;
    const f = new THREE.Matrix4().makeRotationY(q + Math.PI / 2).setPosition(((r0 + r1) / 2) * Math.sin(q), 0, ((r0 + r1) / 2) * Math.cos(q));
    // u runs radially outward... use a box split by facing: sides stone, end dressed, top flag
    K.add('stone', box(r1 - r0, H + 0.02, 2.52), new THREE.Matrix4().makeTranslation(0, (H + 0.02) / 2, 0).premultiply(f));
  }
  for (const [th, y0] of [...WIN_LO.map((a) => [a, 4.7]), ...WIN_HI.map((a) => [a, 9.6])]) {
    if (y0 + 1.6 > top(th)) continue;
    const a = (th + STEP / 2) * D2R;
    K.add('dressed', box(0.8, 0.14, 0.35), new THREE.Matrix4().makeRotationY(a).setPosition((R + 0.05) * Math.sin(a), y0 - 0.07, (R + 0.05) * Math.cos(a)));
    const gl = new THREE.PlaneGeometry(0.5, 1.5); K.add('glow', gl, new THREE.Matrix4().makeRotationY(a).setPosition((R - 0.45) * Math.sin(a), y0 + 0.78, (R - 0.45) * Math.cos(a)));
  }
  // floors: flagstones at the bottom, a timber floor at the wall-walk, the roof platform
  K.add('flag', new THREE.CircleGeometry(Ri + 0.05, 32).rotateX(-Math.PI / 2), M(0, 0.15, 0));
  // spiral stair: 35 treads to the timber floor at 9 m, 18 more to the roof
  const rise = 0.25, dth = -12.5; const treads = [];
  let th = ground - 30, y = 0.15; const lostFrom = opts.ruin ? 26 : 999;
  for (let i = 0; i < 53; i++) {
    if (i >= lostFrom) break;
    y += rise * (i < 35 ? (H - 0.15) / (35 * rise) : (STD.towerRoof - H) / (18 * rise));
    const a = (th + dth / 2) * D2R, w = 1.05;
    // a wedge tread: thin cylinder sector, inner part cut by scaling
    const tread = new THREE.BoxGeometry(w + 0.25, 0.3, (Ri - 0.5) * Math.abs(dth) * D2R + 0.06);
    K.add('dressed', tread, new THREE.Matrix4().makeRotationY(a - Math.PI / 2).setPosition((Ri - w / 2 + 0.1) * Math.sin(a), y - 0.15, (Ri - w / 2 + 0.1) * Math.cos(a)));
    treads.push({ th, y }); th += dth;
  }
  const holeNear = (tt, yFloor) => treads.some((s) => yFloor - s.y < 2.3 && yFloor - s.y > -0.01 && Math.abs(((tt - s.th + 540) % 360) - 180) < 16);
  const floorAt = (yF, mat, partial) => {
    const n = 24;
    for (let k = 0; k < n; k++) {
      const a0 = k / n * 360 - 180, a1 = (k + 1) / n * 360 - 180, am = (a0 + a1) / 2;
      if (partial && r() < 0.45) continue;
      for (const [r0, r1] of [[0, 1.4], [1.4, Ri + 0.05]]) {
        if (r0 > 0.5 && holeNear(am, yF)) continue;
        const S = Math.sin, C = Math.cos, q0 = a0 * D2R, q1 = a1 * D2R;
        const sh = new THREE.Shape(); sh.moveTo(r0 * S(q0), r0 * C(q0)); sh.lineTo(r1 * S(q0), r1 * C(q0)); sh.lineTo(r1 * S(q1), r1 * C(q1)); sh.lineTo(r0 * S(q1), r0 * C(q1));
        const g = new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: false }); g.rotateX(Math.PI / 2);
        K.add(mat, g, M(0, yF, 0));
      }
    }
  };
  floorAt(H, 'wood', opts.ruin);
  if (!opts.ruin) floorAt(STD.towerRoof, 'flag', false);
  if (opts.ruin) { const a = (ground + 160) * D2R; rubblePile(K, 6.2 * Math.sin(a), 6.2 * Math.cos(a), 16, 2.4, r); }
  // ivy
  for (let k = 0; k < 7; k++) { const a = (r() * 360 - 180) * D2R; const h = Math.min(top(a / D2R), STD.towerTop) - 0.2; ivyCard(K, new THREE.Vector3(Rf(h) * Math.sin(a), h, Rf(h) * Math.cos(a)), new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), 1.4 + r(), 4 + r() * 6, r); }
  for (const a of walkDoors) K.snaps.push({ at: [+(R * Math.sin(a * D2R)).toFixed(3), H, +(R * Math.cos(a * D2R)).toFixed(3)], facing: [+Math.sin(a * D2R).toFixed(3), 0, +Math.cos(a * D2R).toFixed(3)], kind: 'wall-walk door' });
  return K.finish(opts.ruin ? 5 : 3);
}

// ---- GATE BLOCK ----------------------------------------------------------------------------------
// centre at the origin, passage along z (front +z). Fits between two towers at x = ±(4 + 4).
export function gateBlock() {
  const K = new Kit('gate_block');
  const W = STD.gateW, D = STD.gateD, H = STD.walk, P = STD.passage, sp = STD.gateSpring, skin = 1.2;
  const hole = pointedPts(W / 2, P, -0.01, sp, 10);
  for (const s of [1, -1]) {
    // front and back skins with the gate arch: frame maps u (0..W) → x, outside → ±z
    const f = s > 0 ? new THREE.Matrix4().makeTranslation(-W / 2, 0, D / 2 - skin / 2) : new THREE.Matrix4().makeRotationY(Math.PI).setPosition(W / 2, 0, -D / 2 + skin / 2);
    wallSlab(K, f, W, skin, H, [hole], { top: 'flag' });
    // two orders of dressed voussoirs and colonnettes at the jambs
    archRing(K, f.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, skin / 2)), W / 2, P, sp, 0.36, 0.3, 0.1);
    archRing(K, f.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, skin / 2 + 0.1)), W / 2, P + 0.72, sp, 0.24, 0.2, 0.08);
    for (const x of [-P / 2 - 0.2, P / 2 + 0.2]) column(K, M(x, 0, s * (D / 2 + 0.1)), 0.13, sp);
    // parapet and merlons along the face
    const pf = f.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, skin / 2 - 0.3));
    wallSlab(K, pf, W, 0.6, H + STD.parapet, [], { top: 'dressed', base: H }); merlons(K, pf, W, H + STD.parapet, 0.6);
    // a few slits above the arch
    for (const u of [-1.6, 0, 1.6]) K.add('glow', new THREE.PlaneGeometry(0.16, 0.9), M(u, 8.0, s * (D / 2 + 0.02), s > 0 ? 0 : Math.PI));
  }
  // passage walls (between the skins) and the solid ends, up to the spring
  for (const sx of [-1, 1]) {
    const f = new THREE.Matrix4().makeRotationY(sx > 0 ? Math.PI / 2 : -Math.PI / 2).setPosition(sx * (P / 2 + (W / 2 - P / 2) / 2), 0, sx > 0 ? D / 2 - skin : -D / 2 + skin);
    wallSlab(K, f, D - 2 * skin, W / 2 - P / 2, sp, [], {});
    // the block's flanks above the passage walls up to the walk (mostly hidden by the towers)
    const g = new THREE.Matrix4().makeRotationY(sx > 0 ? Math.PI / 2 : -Math.PI / 2).setPosition(sx * (W / 2 - 0.3), 0, sx > 0 ? D / 2 - skin : -D / 2 + skin);
    wallSlab(K, g, D - 2 * skin, 0.6, H, [], { base: sp });
    // clustered pilasters carrying the vault ribs
    for (const z of [-0.7, 0.7]) column(K, M(sx * (P / 2 - 0.15), 0, z), 0.12, sp);
  }
  // pointed vault over the passage, in strips (stone inside), and two transverse ribs
  const n = 10, h = P / 2, pts = [];
  for (let k = 0; k <= n; k++) { const a = Math.PI - (Math.PI / 3) * k / n; pts.push([h + P * Math.cos(a), sp + P * Math.sin(a)]); }
  for (let k = n - 1; k >= 0; k--) { const a = (Math.PI / 3) * k / n; pts.push([-h + P * Math.cos(a), sp + P * Math.sin(a)]); }
  const vault = [];
  const z0 = -D / 2 + skin - 0.01, z1 = D / 2 - skin + 0.01;
  for (let k = 0; k < pts.length - 1; k++) {
    const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
    vault.push(new THREE.Vector3(x0, y0, z1), new THREE.Vector3(x1, y1, z1), new THREE.Vector3(x1, y1, z0), new THREE.Vector3(x0, y0, z1), new THREE.Vector3(x1, y1, z0), new THREE.Vector3(x0, y0, z0));
  }
  const vg = new THREE.BufferGeometry().setFromPoints(vault); K.add('stoneIn', vg);
  // fill between vault and walk, closing the top (the walk itself)
  K.add('flag', box(W, 0.3, D), M(0, H - 0.15, 0));
  for (const z of [-0.7, 0.7]) archRing(K, new THREE.Matrix4().setPosition(0, 0, z + 0.15), 0, P - 0.3, sp, 0.25, 0.3, 0);
  // floor of the passage
  K.add('flag', new THREE.PlaneGeometry(P, D).rotateX(-Math.PI / 2), M(0, 0.01, 0));
  // the portcullis, raised: oak bars, iron straps, spikes
  const pz = D / 2 - 0.55, bottom = 2.9;
  for (let x = -P / 2 + 0.25; x <= P / 2 - 0.2; x += 0.42) {
    const ax = Math.abs(x), topY = sp + Math.sqrt(Math.max(0, P * P - (ax + h) ** 2)) - 0.05; if (topY < bottom + 0.3) continue;
    K.add('wood', box(0.11, topY - bottom, 0.11), M(x, (topY + bottom) / 2, pz));
    K.add('iron', new THREE.ConeGeometry(0.06, 0.32, 6).rotateX(Math.PI), M(x, bottom - 0.16, pz));
  }
  for (let y = bottom + 0.25; y < sp + 3.6; y += 0.42) {
    const dy = y - sp; const hw = y <= sp ? P / 2 : Math.sqrt(Math.max(0, P * P - dy * dy)) - h; if (hw < 0.3) continue;
    K.add('wood', box(hw * 2 - 0.1, 0.1, 0.1), M(0, y, pz + 0.1));
    K.add('iron', box(hw * 2 - 0.1, 0.04, 0.02), M(0, y, pz + 0.16));
  }
  K.snaps.push({ at: [-W / 2, H, 0], facing: [-1, 0, 0], kind: 'tower' }, { at: [W / 2, H, 0], facing: [1, 0, 0], kind: 'tower' });
  return K.finish(21);
}

// ---- KEEP: the great hall ------------------------------------------------------------------------
// centre at the origin, entry at +z. Inside: fireplace with the crest (left), tall windows (right),
// a dais with steps under three windows at the back, a timber roof half fallen in.
export function keepHall() {
  const K = new Kit('keep_great_hall');
  const r = rng(77);
  const X = 7, Z = 12, T = 1.4, H = 11, ridge = 17.5;
  const gable = (len) => [[0, H], [len / 2, ridge], [len, H]];
  const wallTop = (len, isGable) => (isGable ? (u) => (u < len / 2 ? H + (ridge - H) * u / (len / 2) : H + (ridge - H) * (len - u) / (len / 2)) : H);
  // front (+z): entry arch and two windows; back (−z): three windows over the dais
  const front = new THREE.Matrix4().makeTranslation(-X, 0, Z - T / 2);
  const back = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(X, 0, -Z + T / 2);
  const left = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(-X + T / 2, 0, -Z + T);
  const right = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(X - T / 2, 0, Z - T);
  const smoothGable = (len) => { return { fn: (u) => (u < len / 2 ? H + (ridge - H) * u / (len / 2) : H + (ridge - H) * (len - u) / (len / 2)) }; };
  slabGable(K, front, 2 * X, T, [pointedPts(X, 2.6, -0.01, 3.4, 8), pointedPts(X - 4.2, 1.5, 3.2, 7.0, 6), pointedPts(X + 4.2, 1.5, 3.2, 7.0, 6)], H, ridge);
  slabGable(K, back, 2 * X, T, [pointedPts(X, 2.6, 3.8, 9.2, 8), pointedPts(X - 3.8, 1.6, 3.8, 7.6, 6), pointedPts(X + 3.8, 1.6, 3.8, 7.6, 6)], H, ridge);
  wallSlab(K, left, 2 * Z - 2 * T, T, H, [pointedPts(3.2, 1.6, 3.4, 7.4, 6), pointedPts(2 * Z - 2 * T - 3.2, 1.6, 3.4, 7.4, 6)], { top: 'rubble' });
  wallSlab(K, right, 2 * Z - 2 * T, T, H, [pointedPts(4.2, 1.8, 3.2, 7.8, 6), pointedPts(Z - T, 1.8, 3.2, 7.8, 6), pointedPts(2 * Z - 2 * T - 4.2, 1.8, 3.2, 7.8, 6)], { top: 'rubble' });
  // arch rings round every opening (outside and in), mullions in the tall windows
  const ring = (frame, cx, w, sp, inside) => archRing(K, frame.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, inside ? -T / 2 - 0.06 : T / 2)), cx, w, sp, 0.22, 0.2, 0.06);
  for (const [fr, list] of [[front, [[X, 2.6, 3.4], [X - 4.2, 1.5, 7.0], [X + 4.2, 1.5, 7.0]]], [back, [[X, 2.6, 9.2], [X - 3.8, 1.6, 7.6], [X + 3.8, 1.6, 7.6]]],
    [left, [[3.2, 1.6, 7.4], [2 * Z - 2 * T - 3.2, 1.6, 7.4]]], [right, [[4.2, 1.8, 7.8], [Z - T, 1.8, 7.8], [2 * Z - 2 * T - 4.2, 1.8, 7.8]]]]) {
    for (const [cx, w, sp] of list) { ring(fr, cx, w, sp, false); if (w > 1.55) { const mul = new THREE.Matrix4().makeTranslation(cx, 0, 0).premultiply(fr); K.add('dressed', box(0.14, sp - 3.2, 0.25), new THREE.Matrix4().makeTranslation(0, 3.2 + (sp - 3.2) / 2, 0).premultiply(mul)); } }
  }
  // entry: colonnettes either side
  for (const x of [-1.55, 1.55]) column(K, M(x, 0, Z + 0.1), 0.14, 3.4);
  // pilasters between the bays inside, carrying the roof trusses
  const bays = [-9.6, -4.8, 0, 4.8, 9.6];
  for (const z of bays) for (const sx of [-1, 1]) K.add('dressed', box(0.6, 9.6, 0.7), M(sx * (X - T - 0.3), 4.8, z));
  // fireplace on the left wall: chimney breast, hearth, dark firebox, the crest above
  K.add('stoneIn', box(0.9, 8.5, 4.2), M(-X + T + 0.45, 4.25, 0));
  K.add('dressed', box(1.3, 0.35, 4.6), M(-X + T + 0.6, 3.3, 0));
  K.add('rubble', box(1.4, 0.2, 3.4), M(-X + T + 0.7, 0.1, 0));
  K.add('iron', new THREE.PlaneGeometry(2.6, 2.4).rotateY(Math.PI / 2), M(-X + T + 0.92, 1.4, 0));
  // dais with steps under the back windows
  for (let s = 0; s < 6; s++) K.add('dressed', box(10 - s * 0.2, 0.2, 3.4 - s * 0.35), M(0, 0.1 + s * 0.2, -Z + T + 1.7 - s * 0.17));
  // floor
  K.add('flag', new THREE.PlaneGeometry(2 * X - 2 * T, 2 * Z - 2 * T).rotateX(-Math.PI / 2), M(0, 0.01, 0));
  // roof: trusses on every bay; planks over the front half only (the back has fallen in)
  for (const [i, z] of bays.entries()) {
    const broken = i === 1;
    K.add('beam', box(2 * X - 2 * T + 0.4, 0.4, 0.35), M(0, H - 0.3, z));
    for (const s of [-1, 1]) {
      if (broken && s > 0) continue;
      const len = Math.hypot(X - T + 0.3, ridge - H + 0.6), ang = Math.atan2(ridge - H, X - T);
      K.add('beam', box(len, 0.35, 0.3), new THREE.Matrix4().makeRotationZ(-s * ang).setPosition(s * (X - T) / 2, H + (ridge - H) / 2 - 0.1, z));
    }
    if (!broken) K.add('beam', box(4.2, 0.28, 0.28), M(0, H + (ridge - H) * 0.62, z));
  }
  K.add('beam', box(0.35, 0.4, 2 * Z - 0.4), M(0, ridge - 0.25, 0));
  for (const s of [-1, 1]) {
    const ang = Math.atan2(ridge - H, X), len = Math.hypot(X, ridge - H);
    for (let z = 2; z < Z - 0.2; z += 0.6) { if (r() < 0.12) continue; K.add('wood', box(len, 0.08, 0.55), new THREE.Matrix4().makeRotationZ(-s * ang).setPosition(s * X / 2, H + (ridge - H) / 2 + 0.35, z + 0.3)); }
  }
  // banners and ivy inside
  for (const [x, z, ry] of [[-X + T + 0.05, -6, Math.PI / 2], [X - T - 0.05, 2.4, -Math.PI / 2]]) bannerCard(K, x, 8.6, z, ry, 1.5, 3.6);
  for (let k = 0; k < 14; k++) { const sx = r() < 0.5 ? -1 : 1, z = (r() - 0.5) * 2 * (Z - 2); ivyCard(K, new THREE.Vector3(sx * (X - T - 0.02), H - 0.2, z), new THREE.Vector3(-sx, 0, 0), 1.2 + r(), 3 + r() * 5, r); }
  for (let k = 0; k < 10; k++) { const sx = r() < 0.5 ? -1 : 1, z = (r() - 0.5) * 2 * (Z - 2); ivyCard(K, new THREE.Vector3(sx * X, H - 0.2, z), new THREE.Vector3(sx, 0, 0), 1.2 + r(), 3 + r() * 6, r); }
  K.snaps.push({ at: [0, 0, Z], facing: [0, 0, 1], kind: 'entry' });
  return K.finish(31);
}
function slabGable(K, frame, len, T, holes, H, ridge) {
  // a gable wall: like wallSlab but with a smooth triangular top (ground-level openings become notches)
  const notches = holes.filter((h) => Math.min(...h.map((p) => p[1])) <= 0.02); holes = holes.filter((h) => !notches.includes(h));
  const sh = new THREE.Shape(); sh.moveTo(0, 0);
  for (const h of notches) { sh.lineTo(h[0][0], 0); for (const p of h.slice(2).reverse()) sh.lineTo(p[0], p[1]); sh.lineTo(h[1][0], 0); }
  sh.lineTo(len, 0); sh.lineTo(len, H); sh.lineTo(len / 2, ridge); sh.lineTo(0, H); sh.lineTo(0, 0);
  for (const h of holes) { const p = new THREE.Path(); p.moveTo(h[0][0], h[0][1]); for (let i = 1; i < h.length; i++) p.lineTo(h[i][0], h[i][1]); sh.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }); g.translate(0, 0, -T / 2); g.applyMatrix4(frame);
  const ng = g.toNonIndexed(); const pos = ng.attributes.position; const out = new THREE.Vector3(0, 0, 1).transformDirection(frame);
  const b = { stone: [], stoneIn: [], dressed: [] }; const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) { A.fromBufferAttribute(pos, i); B.fromBufferAttribute(pos, i + 1); C.fromBufferAttribute(pos, i + 2); n.subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A)).normalize(); const d = n.dot(out); (d > 0.9 ? b.stone : d < -0.9 ? b.stoneIn : b.dressed).push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z); }
  for (const [m, arr] of Object.entries(b)) if (arr.length) { const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); K.add(m, h); }
}
export function bannerCard(K, x, yTop, z, ry, w, h) {
  const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, yTop, z);
  const nu = 6, nv = 12; const P = [], U = [];
  const pt = (u, v) => new THREE.Vector3((u - 0.5) * w, -v * h, 0.18 + 0.05 * Math.sin(u * 9 + v * 4) * v).applyMatrix4(m);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const q = [[i / nu, j / nv], [(i + 1) / nu, j / nv], [(i + 1) / nu, (j + 1) / nv], [i / nu, (j + 1) / nv]];
    for (const k of [0, 3, 2, 0, 2, 1]) { const p = pt(...q[k]); P.push(p.x, p.y, p.z); U.push(q[k][0], 1 - q[k][1]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  K.addRaw('banner', g);
}

// ---- PROPS -----------------------------------------------------------------------------------------
export function bannerProp() { const K = new Kit('prop_banner'); bannerCard(K, 0, 0, 0, 0, 1.7, 4.4); K.add('gold', new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8).rotateZ(Math.PI / 2), M(0, 0.05, 0.2)); return K.finish(); }

// ---- WALLS THAT FOLLOW THE GROUND -----------------------------------------------------------------
// A slab from any outline (u along the wall, y up), split by facing like wallSlab.
function outlineSlab(K, frame, pts, thick, mats = {}) {
  const outM = mats.out || 'stone', inM = mats.in || 'stoneIn', sideM = mats.side || 'dressed', topM = mats.top || 'flag';
  const q = pts.filter((p, i) => i === 0 || Math.abs(p[0] - pts[i - 1][0]) > 1e-4 || Math.abs(p[1] - pts[i - 1][1]) > 1e-4);
  const sh = new THREE.Shape(); sh.moveTo(q[0][0], q[0][1]); for (const p of q.slice(1)) sh.lineTo(p[0], p[1]);
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false }); g.translate(0, 0, -thick / 2); g.applyMatrix4(frame);
  const outN = new THREE.Vector3(0, 0, 1).transformDirection(frame);
  splitByFacing(K, g, (n) => { const d = n.dot(outN); return d > 0.9 ? outM : d < -0.9 ? inM : n.y > 0.7 ? topM : sideM; });
}
// One straight stretch whose wall walk climbs `rise` metres over `len`, in walkable steps (≤ 0.27 m).
// Local frame: starts at u = 0 on the ground, wall walk at 9 m above the ground at each end.
// base: how far down the footing goes (local y), so uneven ground never shows a gap.
function stepSegment(K, frame, len, rise, base, opts = {}) {
  const H = STD.walk, T = STD.thick, r = opts.r || rng(5);
  const n = Math.abs(rise) < 0.12 ? 1 : Math.max(2, Math.ceil(Math.abs(rise) / 0.25) + 1), tread = len / n;
  const stepTop = (u) => { const k = Math.min(n - 1, Math.max(0, Math.floor(u / tread))); return n === 1 ? H + rise / 2 : H + rise * k / (n - 1); };
  let treads = [];
  if (!opts.ruin) for (let k = 0; k < n; k++) treads.push([k * tread, (k + 1) * tread, stepTop((k + 0.5) * tread), true]);
  else {
    const c = len * (0.4 + r() * 0.2), w = len * 0.42, ph = r() * 9;
    const g = (u) => rise * u / len;
    for (let u = 0; u < len - 1e-6; u += 0.5) {
      const u1 = Math.min(len, u + 0.5), um = (u + u1) / 2, full = stepTop(um), d = Math.abs(um - c) / w;
      const br = g(um) + 0.45 + (H - 0.45) * Math.pow(Math.min(1, Math.max(0, (d - 0.12) / 0.75)), 1.3) + 0.3 * Math.sin(um * 3.1 + ph);
      const h = br >= full ? full : Math.max(g(um) + 0.42, Math.round(br / 0.42) * 0.42);
      const last = treads[treads.length - 1];
      if (last && Math.abs(last[2] - h) < 1e-6) last[1] = u1; else treads.push([u, u1, h, h === full]);
    }
    const at = frame.clone().multiply(new THREE.Matrix4().makeTranslation(0, g(c), 0));
    rubblePile(K, c, T / 2 + 1.5, 16, 2.2, r, 'rubble', at); rubblePile(K, c, -T / 2 - 1.4, 12, 1.9, r, 'rubble', at);
  }
  const pts = [[0, base], [len, base]];
  for (let i = treads.length - 1; i >= 0; i--) { const [u0, u1, h] = treads[i]; pts.push([u1, h], [u0, h]); }
  pts.push([0, base]);
  outlineSlab(K, frame, pts, T, { top: opts.ruin ? 'rubble' : 'flag' });
  // stepped parapet on the outside, battlements on top of it
  const pf = frame.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, T / 2 - 0.3));
  for (const [u0, u1, h, full] of treads) if (full && u1 - u0 > 0.2) outlineSlab(K, pf, [[u0, h], [u1, h], [u1, h + STD.parapet], [u0, h + STD.parapet], [u0, h]], 0.6, { top: 'dressed' });
  const hAt = (u) => { for (const t of treads) if (u >= t[0] - 1e-6 && u <= t[1] + 1e-6) return t; return treads[treads.length - 1]; };
  for (let u = 0.9; u < len - 0.5; u += STD.merlonW + STD.crenel) {
    const a = hAt(u - 0.47), b = hAt(u + 0.47); if (!a[3] || !b[3]) continue;
    const lo = Math.min(a[2], b[2]) + STD.parapet, hi = Math.max(a[2], b[2]) + STD.parapet + STD.merlonH;
    K.add('dressed', box(STD.merlonW, hi - lo, 0.6), new THREE.Matrix4().makeTranslation(u, (lo + hi) / 2, T / 2 - 0.3).premultiply(frame));
  }
  // ivy hanging down the outside
  for (let i = 0; i < Math.round(len / 6); i++) {
    const u = 0.8 + r() * (len - 1.6), t = hAt(u), h = t[2] + (t[3] ? STD.parapet : 0);
    const p = new THREE.Vector3(u, h, T / 2).applyMatrix4(frame), nrm = new THREE.Vector3(0, 0, 1).transformDirection(frame);
    if (h - rise * u / len > 2.5) ivyCard(K, p, nrm, 1.2 + r() * 0.8, Math.min(h - rise * u / len - 0.5, 3 + r() * 4), r);
  }
}
// Build a whole wall along points on the ground: [{x, z, y (ground height), tower (true = a tower stands here)}].
// Every stretch climbs or drops with the ground; round piers fill the joints; towers are placed separately.
export function wallRun(points, opts = {}) {
  const K = new Kit(opts.name || 'wall_run'); const r = rng(opts.seed || 13);
  const ground = opts.ground || (() => 0), H = STD.walk, TR = STD.towerR - 0.1;
  const towers = [];
  for (let i = 0; i < points.length - 1; i++) {
    const A = points[i], B = points[i + 1];
    const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const t0 = A.tower ? TR : 0, t1 = B.tower ? TR : 0, len = L - t0 - t1, rise = B.y - A.y;
    const sx = A.x + ux * t0, sz = A.z + uz * t0;
    let lo = Math.min(A.y, B.y); for (let s = 0; s <= L; s += 2) lo = Math.min(lo, ground(A.x + ux * s, A.z + uz * s));
    const frame = new THREE.Matrix4().makeRotationY(Math.atan2(-dz, dx)).setPosition(sx, A.y, sz);
    stepSegment(K, frame, len, rise, lo - A.y - 2.2, { ruin: (opts.ruins || []).includes(i), r });
  }
  for (const [i, P] of points.entries()) {
    if (P.tower) {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
      towers.push({ x: P.x, y: P.y, z: P.z, r: Math.atan2(-(b.z - a.z), b.x - a.x) }); continue;
    }
    let lo = P.y; for (const [ox, oz] of [[1.8, 0], [-1.8, 0], [0, 1.8], [0, -1.8]]) lo = Math.min(lo, ground(P.x + ox, P.z + oz));
    const top = P.y + H + 0.02, bot = lo - 2.2;
    K.add('stone', new THREE.CylinderGeometry(1.62, 1.85, top - bot, 14, 1, true), M(P.x, (top + bot) / 2, P.z), { cyl: [P.x, P.z, 1.7] });
    K.add('flag', new THREE.CircleGeometry(1.62, 14).rotateX(-Math.PI / 2), M(P.x, top, P.z));
    K.add('dressed', new THREE.CylinderGeometry(1.74, 1.74, 0.24, 14, 1, true), M(P.x, P.y + H - 0.35, P.z));
  }
  const out = K.finish(opts.seed || 13); out.towers = towers; return out;
}
// Lego versions: fixed slopes you can chain on a hillside (turn one round to go downhill)
export function wallSlope(len, rise) {
  const K = new Kit(`wall_slope_${len}m_up${rise}m`);
  stepSegment(K, new THREE.Matrix4(), len, rise, Math.min(0, rise) - 2.2, { r: rng(len * 3 + rise) });
  // the ground line it expects, as a dark footing strip just below
  K.snaps.push({ at: [0, 0, 0], facing: [-1, 0, 0] }, { at: [len, rise, 0], facing: [1, 0, 0] });
  return K.finish(len + rise);
}
export function wallPier() {
  const K = new Kit('wall_joint_pier'); const top = STD.walk + 0.02, bot = -2.2;
  K.add('stone', new THREE.CylinderGeometry(1.62, 1.85, top - bot, 14, 1, true), M(0, (top + bot) / 2, 0), { cyl: [0, 0, 1.7] });
  K.add('flag', new THREE.CircleGeometry(1.62, 14).rotateX(-Math.PI / 2), M(0, top, 0));
  K.add('dressed', new THREE.CylinderGeometry(1.74, 1.74, 0.24, 14, 1, true), M(0, STD.walk - 0.35, 0));
  K.snaps.push({ at: [0, 0, 0], facing: [0, 1, 0], kind: 'joint between two wall stretches at any angle' });
  return K.finish(17);
}
// a battered stone footing that goes under a tower standing on uneven ground
export function towerFooting() {
  const K = new Kit('tower_footing');
  K.add('stone', new THREE.CylinderGeometry(4.45, 4.95, 4.2, 48, 1, true), M(0, -2.1, 0), { cyl: [0, 0, 4.6] });
  K.snaps.push({ at: [0, 0, 0], facing: [0, 1, 0], kind: 'tower sits on top' });
  return K.finish(19);
}

// ---- TREES ------------------------------------------------------------------------------------------
function limb(K, mat, a, b, r0, r1, seg = 6) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1, true); g.translate(0, L / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  K.add(mat, g, new THREE.Matrix4().compose(a, q, new THREE.Vector3(1, 1, 1)));
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function treeOak() {
  const K = new Kit('tree_oak'); const r = rng(101);
  limb(K, 'beam', V3(0, -0.3, 0), V3(0.2, 4.0, 0.1), 0.48, 0.3, 8);
  for (const [x, y, z] of [[1.8, 5.4, 0.6], [-1.6, 5.2, -0.4], [0.4, 5.8, -1.7], [-0.3, 6.2, 1.5]]) limb(K, 'beam', V3(0.2, 3.6, 0.1), V3(x, y, z), 0.22, 0.09, 5);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * 6.283 + r(), d = i === 0 ? 0 : 1.6 + r() * 0.8, rad = i === 0 ? 2.6 : 1.7 + r() * 0.7;
    const g = new THREE.IcosahedronGeometry(rad, 1); g.scale(1, 0.78, 1);
    K.add('foliage', g, M(Math.cos(a) * d, 6.0 + (i === 0 ? 0.8 : r() * 1.2 - 0.4), Math.sin(a) * d));
  }
  K.snaps.push({ at: [0, 0, 0], facing: [0, 1, 0], kind: 'trunk base (sink 0.3 m into the ground)' });
  return K.finish(101);
}
export function treePine() {
  const K = new Kit('tree_pine');
  limb(K, 'beam', V3(0, -0.3, 0), V3(0, 9.5, 0), 0.36, 0.08, 7);
  for (let i = 0; i < 5; i++) { const y = 2.2 + i * 1.6, rad = 2.9 - i * 0.5; K.add('needles', new THREE.ConeGeometry(rad, 2.8, 11), M(0, y + 1.4, 0, i * 0.7)); }
  return K.finish(103);
}
export function treeDead() {
  const K = new Kit('tree_dead'); const r = rng(107);
  // a twisted trunk in bent sections, forking branches, everything dark and bare
  let p = V3(0, -0.3, 0); const pts = [p];
  for (let i = 0; i < 5; i++) { p = p.clone().add(V3(Math.sin(i * 1.7) * 0.5, 1.3, Math.cos(i * 1.3) * 0.4)); pts.push(p); }
  for (let i = 0; i < pts.length - 1; i++) limb(K, 'beam', pts[i], pts[i + 1], 0.46 - i * 0.07, 0.4 - i * 0.07, 7);
  const grow = (a, dir, len, rad, depth) => {
    const b = a.clone().addScaledVector(dir, len); limb(K, 'beam', a, b, rad, rad * 0.6, 5);
    if (depth > 0) for (let k = 0; k < 2; k++) { const d2 = dir.clone().add(V3(r() - 0.5, r() * 0.3, r() - 0.5).multiplyScalar(1.3)).normalize(); grow(b, d2, len * 0.65, rad * 0.6, depth - 1); }
  };
  for (let i = 2; i < pts.length; i++) for (let k = 0; k < 2; k++) { const a = r() * 6.283; grow(pts[i], V3(Math.cos(a), 0.55 + r() * 0.4, Math.sin(a)).normalize(), 1.8 + r(), 0.16, 2); }
  return K.finish(107);
}

// far versions of the ordinary trees, for a whole map seen from afar: the same size and colours, a tenth the triangles
export function treeOakFar() {
  const K = new Kit('tree_oak_far'); const r = rng(101);
  limb(K, 'beam', V3(0, -0.3, 0), V3(0.2, 4.6, 0.1), 0.48, 0.26, 4);
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + r(), d = i === 0 ? 0.3 : 1.7, g = new THREE.IcosahedronGeometry(i === 0 ? 2.8 : 2.1, 0); g.scale(1, 0.78, 1); K.add('foliage', g, M(Math.cos(a) * d, 6.2 + i * 0.2, Math.sin(a) * d)); }
  return K.finish(101);
}
export function treePineFar() {
  const K = new Kit('tree_pine_far');
  limb(K, 'beam', V3(0, -0.3, 0), V3(0, 9.0, 0), 0.36, 0.1, 4);
  K.add('needles', new THREE.ConeGeometry(2.9, 5.2, 6), M(0, 4.6, 0)); K.add('needles', new THREE.ConeGeometry(1.9, 4.2, 6), M(0, 8.0, 0, 0.5));
  return K.finish(103);
}
export function treeDeadFar() {
  const K = new Kit('tree_dead_far'); const r = rng(107);
  let p = V3(0, -0.3, 0); const pts = [p];
  for (let i = 0; i < 5; i++) { p = p.clone().add(V3(Math.sin(i * 1.7) * 0.5, 1.3, Math.cos(i * 1.3) * 0.4)); pts.push(p); }
  limb(K, 'beam', pts[0], pts[3], 0.46, 0.3, 4); limb(K, 'beam', pts[3], pts[5], 0.3, 0.14, 4);
  for (let i = 2; i < pts.length; i++) { const a = r() * 6.283; limb(K, 'beam', pts[i], pts[i].clone().add(V3(Math.cos(a) * 2.2, 1.6, Math.sin(a) * 2.2)), 0.14, 0.05, 3); }
  return K.finish(107);
}

// ---- THE LONELY FARMER'S HOMESTEAD ------------------------------------------------------------------
// plank cottage on a stone footing, thatched roof, porch, woodshed with a log pile, well, haystack,
// a split-rail fence round the garden, a scarecrow. Cottage door faces +z. About 22 × 18 m.
export function hutFarm() {
  const K = new Kit('hut_farm'); const r = rng(211);
  const L = 7, Wd = 5, t = 0.3, eave = 2.7, pitch = 48 * D2R, ridge = eave + (Wd / 2) * Math.tan(pitch);
  const front = new THREE.Matrix4().makeTranslation(-L / 2, 0, Wd / 2 - t / 2), back = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(L / 2, 0, -Wd / 2 + t / 2);
  const planks = { out: 'wood', in: 'wood', side: 'beam', top: 'beam' };
  wallSlab(K, front, L, t, eave, [rectPts(L / 2 - 1.2, 1.1, -0.01, 2.2), rectPts(L / 2 + 1.5, 0.8, 1.0, 1.75)], planks);
  wallSlab(K, back, L, t, eave, [rectPts(L / 2, 0.8, 1.0, 1.75)], planks);
  const gIn = Wd - 2 * t, gEnd = eave + t * Math.tan(pitch);
  for (const sx of [-1, 1]) slabGableMats(K, new THREE.Matrix4().makeRotationY(sx > 0 ? Math.PI / 2 : -Math.PI / 2).setPosition(sx * (L / 2 - t / 2), 0, sx > 0 ? gIn / 2 : -gIn / 2), gIn, t, [], gEnd, ridge, 'wood');
  // stone footing course and timber corner posts
  for (const sz of [-1, 1]) for (const [a, b] of sz > 0 ? [[-L / 2, -1.85], [-0.65, L / 2]] : [[-L / 2, L / 2]]) K.add('stone', box(b - a, 0.38, t + 0.16), M((a + b) / 2, 0.19, sz * (Wd / 2 - t / 2)));
  for (const sx of [-1, 1]) K.add('stone', box(t + 0.16, 0.38, Wd), M(sx * (L / 2 - t / 2), 0.19, 0));
  for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) K.add('beam', box(0.22, eave, 0.22), M(x * (L / 2 - 0.08), eave / 2, z * (Wd / 2 - 0.08)));
  K.add('beam', box(L + 0.1, 0.2, 0.24), M(0, eave - 0.1, Wd / 2 - 0.1)); K.add('beam', box(L + 0.1, 0.2, 0.24), M(0, eave - 0.1, -Wd / 2 + 0.1));
  // thatched roof
  const over = 0.55, slope = (Wd / 2 + over) / Math.cos(pitch);
  for (const sz of [-1, 1]) { const cy = ridge - (Wd / 2 + over) / 2 * Math.tan(pitch), cz = sz * (Wd / 2 + over) / 2; K.add('thatch', box(L + 0.9, 0.38, slope), new THREE.Matrix4().makeRotationX(sz * pitch).setPosition(0, cy + 0.19 * Math.cos(pitch), cz + sz * 0.19 * Math.sin(pitch))); }
  K.add('thatch', new THREE.CylinderGeometry(0.28, 0.28, L + 0.9, 10).rotateZ(Math.PI / 2), M(0, ridge + 0.38, 0));
  // stone chimney up the west gable
  K.add('stone', box(1.1, ridge + 1.3, 0.8), M(-L / 2 - 0.4, (ridge + 1.3) / 2, -0.4));
  K.add('dressed', box(1.25, 0.16, 0.95), M(-L / 2 - 0.4, ridge + 1.36, -0.4));
  // porch over the door: two posts, a plank roof
  for (const x of [-2.6, -0.1]) K.add('beam', box(0.16, 2.3, 0.16), M(x, 1.15, Wd / 2 + 1.5));
  K.add('beam', box(3.0, 0.16, 0.16), M(-1.35, 2.3, Wd / 2 + 1.5));
  K.add('wood', box(3.4, 0.1, 1.9), new THREE.Matrix4().makeRotationX(0.2).setPosition(-1.35, 2.48, Wd / 2 + 0.85));
  K.add('wood', box(1.0, 2.1, 0.06), new THREE.Matrix4().makeRotationY(1.25).setPosition(-1.75 + 0.5 * Math.cos(1.25), 1.05, Wd / 2 - t - 0.5 * Math.sin(1.25)));
  for (const [x, z, ry] of [[1.5 - 0 + 0.5, Wd / 2 - t - 0.02, Math.PI], [0, -Wd / 2 + t + 0.02, 0]]) K.add('glow', new THREE.PlaneGeometry(0.6, 0.6), M(x, 1.38, z, ry));
  K.add('flag', new THREE.PlaneGeometry(L - 2 * t, Wd - 2 * t).rotateX(-Math.PI / 2), M(0, 0.02, 0));
  hearth(K, -L / 2 + 1.2, -0.4, r);
  // a tie beam across the room over the table, and a short chain down to the lantern hook
  K.add('beam', box(0.2, 0.22, Wd - 2 * t + 0.02), M(1.6, eave - 0.2, 0));
  K.add('iron', box(0.025, eave - 0.31 - 2.25, 0.025), M(1.6, (eave - 0.31 + 2.25) / 2, -1.2 + 0.0));
  K.add('iron', box(0.03, 0.03, 1.2), M(1.6, eave - 0.32, -0.6));
  K.add('wood', box(1.4, 0.08, 0.7), M(1.6, 0.78, -1.2)); for (const [dx, dz] of [[-0.6, -0.27], [0.6, -0.27], [-0.6, 0.27], [0.6, 0.27]]) K.add('beam', box(0.07, 0.76, 0.07), M(1.6 + dx, 0.38, -1.2 + dz));
  // woodshed lean-to on the east gable with a stacked log pile
  for (const z of [-2.0, 2.0]) K.add('beam', box(0.16, 2.0, 0.16), M(L / 2 + 2.0, 1.0, z));
  K.add('wood', box(2.4, 0.1, 4.8), new THREE.Matrix4().makeRotationZ(-0.22).setPosition(L / 2 + 1.05, 2.25, 0));
  for (let row = 0; row < 5; row++) for (let k = 0; k < 11 - row; k++) {
    const g = new THREE.CylinderGeometry(0.14, 0.14, 0.9, 7); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2);
    K.add('beam', g, M(L / 2 + 1.1 + (r() - 0.5) * 0.06, 0.14 + row * 0.25, -1.6 + k * 0.29 + row * 0.145));
  }
  // the garden: split-rail fence (posts every 2.4 m, two rails), a gate gap toward the house
  const fx0 = -2, fx1 = 9.2, fz0 = 6.4, fz1 = 13.6, posts = [];
  for (let x = fx0; x <= fx1 + 0.01; x += (fx1 - fx0) / 5) posts.push([x, fz0], [x, fz1]);
  for (let z = fz0 + (fz1 - fz0) / 3; z < fz1 - 0.1; z += (fz1 - fz0) / 3) posts.push([fx0, z], [fx1, z]);
  for (const [x, z] of posts) K.add('beam', box(0.15, 1.35, 0.15), new THREE.Matrix4().makeRotationY(r() * 0.3).setPosition(x, 0.6, z));
  const rail = (x0, z0, x1, z1) => { for (const y of [0.55, 1.05]) { const L2 = Math.hypot(x1 - x0, z1 - z0); K.add('beam', box(L2 + 0.25, 0.1, 0.08), new THREE.Matrix4().makeRotationY(Math.atan2(-(z1 - z0), x1 - x0)).setPosition((x0 + x1) / 2, y + (r() - 0.5) * 0.06, (z0 + z1) / 2)); } };
  const sx = (fx1 - fx0) / 5;
  for (let i = 0; i < 5; i++) { if (i !== 1) rail(fx0 + i * sx, fz0, fx0 + (i + 1) * sx, fz0); rail(fx0 + i * sx, fz1, fx0 + (i + 1) * sx, fz1); }
  for (const x of [fx0, fx1]) rail(x, fz0, x, fz1);
  // crops in rows, a scarecrow watching them
  for (let row = 0; row < 5; row++) for (let k = 0; k < 13; k++) {
    const g = new THREE.IcosahedronGeometry(0.16 + r() * 0.06, 1); g.scale(1, 0.7, 1); K.add('needles', g, M(fx0 + 0.9 + k * 0.78, 0.1, fz0 + 1.2 + row * 1.25));
  }
  const scx = 5.4, scz = 10.4;
  K.add('beam', box(0.12, 2.4, 0.12), M(scx, 1.2, scz)); K.add('beam', box(1.8, 0.1, 0.1), M(scx, 1.7, scz));
  K.add('wood', box(0.7, 0.8, 0.3), M(scx, 1.45, scz)); K.add('thatch', new THREE.SphereGeometry(0.26, 8, 6), M(scx, 2.25, scz));
  K.add('beam', new THREE.ConeGeometry(0.42, 0.5, 10), M(scx, 2.6, scz)); K.add('thatch', new THREE.ConeGeometry(0.14, 0.4, 6).rotateZ(Math.PI / 2), M(scx - 0.95, 1.7, scz));
  // the well: a stone ring, two posts, a little roof, a bucket on the crank
  ringWall(K, 0.95, 0.7, 14, [0, 0.85], () => false, { out: 'stone', in: 'stoneIn', cap: 'dressed' }, M(-5.6, 0, 6.2));
  for (const x of [-0.85, 0.85]) K.add('beam', box(0.13, 2.2, 0.13), M(-5.6 + x, 1.1, 6.2));
  K.add('beam', new THREE.CylinderGeometry(0.06, 0.06, 1.9, 6).rotateZ(Math.PI / 2), M(-5.6, 1.65, 6.2));
  K.add('wood', new THREE.CylinderGeometry(0.17, 0.14, 0.32, 8), M(-5.6, 1.15, 6.2));
  for (const sz of [-1, 1]) K.add('thatch', box(2.2, 0.12, 0.9), new THREE.Matrix4().makeRotationX(sz * 0.7).setPosition(-5.6, 2.45, 6.2 + sz * 0.32));
  K.add('glow', new THREE.CircleGeometry(0.6, 12).rotateX(-Math.PI / 2), M(-5.6, -0.5, 6.2));   // dark water catches the light
  // haystack and a few stepping stones
  K.add('thatch', new THREE.CylinderGeometry(1.5, 1.7, 1.6, 14), M(-7.4, 0.8, -3.6)); K.add('thatch', new THREE.ConeGeometry(1.55, 1.7, 14), M(-7.4, 2.45, -3.6));
  for (let k = 0; k < 6; k++) K.add('flag', box(0.75, 0.08, 0.6), M(-1.2 + (r() - 0.5) * 0.3, 0.04, 3.5 + k * 0.62, r()));
  K.snaps.push({ at: [-1.2, 0, Wd / 2], facing: [0, 0, 1], kind: 'door' }, { at: [1.6, 2.25, -1.2], facing: [0, -1, 0], kind: 'lantern hook: hang the Faire Lantern (n1-p3) here by its hang point' });
  return K.finish(211);
}
function slabGableMats(K, frame, len, T, holes, H, ridge, mat) {
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(len, 0); sh.lineTo(len, H); sh.lineTo(len / 2, ridge); sh.lineTo(0, H); sh.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }); g.translate(0, 0, -T / 2); g.applyMatrix4(frame);
  splitByFacing(K, g, (n) => (Math.abs(n.y) > 0.7 ? 'beam' : mat));
}

// ---- THE WITCH'S HUT -----------------------------------------------------------------------------------
// crooked plank walls leaning on a stone plinth, a tall bent roof shaped like a witch's hat with a crimson
// band and gold buckle, a crooked chimney, violet windows, a cauldron of green brew, lanterns on crooked
// posts, a ring of glowing mushrooms, charms hanging from the brim. Door faces +z.
export function hutWitch() {
  const K = new Kit('hut_witch'); const r = rng(313);
  const F = 0.8, R = 2.7, Ri = 2.35, N = 20, STEP = 360 / N, top = F + 3.1, lean = 0.085;
  K.add('stone', new THREE.CylinderGeometry(3.25, 3.6, F, 16), M(0, F / 2, 0));
  K.add('flag', new THREE.CircleGeometry(3.25, 16).rotateX(-Math.PI / 2), M(0, F + 0.005, 0));
  for (let s = 0; s < 3; s++) K.add('stone', box(1.6 - s * 0.1, F - s * 0.27, 0.42), M(0, (F - s * 0.27) / 2, 3.45 + 0.4 * (s + 1) - 0.2));
  const shear = new THREE.Matrix4().set(1, lean, 0, -lean * 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  const DOOR = halfOpenFor(1.2, Ri, N), near = (t, a, h) => Math.abs(((t - a + 540) % 360) - 180) < h, WIN = [126 + STEP / 2, -108 - STEP / 2];
  ringWall(K, R, Ri, N, [F, F + 0.6, F + 1.5, F + 2.4, top], (th, y) => (y < F + 2.4 && near(th, 0, DOOR)) || (y > F + 1.5 && y < F + 2.4 && WIN.some((a) => near(th, a, STEP / 2 + 0.01))), { out: 'wood', in: 'wood', cap: 'beam' }, shear);
  K.add('beam', box(2 * R * Math.sin(DOOR * D2R) + 0.4, 0.26, 0.5), new THREE.Matrix4().makeTranslation(0, F + 2.52, (R + Ri) / 2).premultiply(shear));
  for (const a of WIN) { const q = a * D2R; K.add('glowWitch', new THREE.PlaneGeometry(0.5, 0.7), new THREE.Matrix4().makeRotationY(q + Math.PI).setPosition((Ri + 0.02) * Math.sin(q), F + 1.95, (Ri + 0.02) * Math.cos(q)).premultiply(shear)); }
  // the hat: rings up a bent spine, the tip curling over, a wide drooping brim
  const cx0 = lean * top, NS = 18, NR = 16, ring = [];
  for (let j = 0; j <= NR; j++) {
    const t = j / NR, y = top - 0.15 + 6.8 * (t - 0.42 * t ** 4), x = cx0 + 3.4 * t ** 3, rad = 3.0 * (1 - t) ** 1.25 + 0.05;
    const row = []; for (let i = 0; i <= NS; i++) { const a = i / NS * 6.283; row.push(V3(x + rad * Math.cos(a), y - (t > 0.75 ? (t - 0.75) * 2.4 * Math.cos(a) * 0.0 : 0) + 0.05 * Math.sin(a * 3 + j), rad * Math.sin(a))); }
    ring.push(row);
  }
  const quads = (rows, out, flip) => { for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < rows[j].length - 1; i++) { const a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i + 1], d = rows[j + 1][i]; if (flip) out.push(a, c, b, a, d, c); else out.push(a, b, c, a, c, d); } };
  const hat = [], hatIn = []; quads(ring, hat, true); quads(ring, hatIn, false);
  K.add('beam', new THREE.BufferGeometry().setFromPoints(hat)); K.add('beam', new THREE.BufferGeometry().setFromPoints(hatIn));
  const brimIn = [], brimOut = []; for (let i = 0; i <= NS * 2; i++) { const a = i / (NS * 2) * 6.283; brimIn.push(V3(cx0 + 2.9 * Math.cos(a), top - 0.1, 2.9 * Math.sin(a))); brimOut.push(V3(cx0 + 4.15 * Math.cos(a), top - 0.55 + 0.16 * Math.sin(a * 5), 4.15 * Math.sin(a))); }
  const brim = [], brimU = []; quads([brimIn, brimOut], brim, true); quads([brimIn, brimOut], brimU, false);
  K.add('beam', new THREE.BufferGeometry().setFromPoints(brim)); K.add('beam', new THREE.BufferGeometry().setFromPoints(brimU));
  // crimson band with a gold buckle facing the door, like the red witch's hat
  const bandRows = [0.06, 0.13].map((t) => { const y = top - 0.15 + 6.8 * (t - 0.42 * t ** 4), x = cx0 + 3.4 * t ** 3, rad = (3.0 * (1 - t) ** 1.25 + 0.04) * 1.03; const row = []; for (let i = 0; i <= NS; i++) { const a = i / NS * 6.283; row.push(V3(x + rad * Math.cos(a), y, rad * Math.sin(a))); } return row; });
  const band = []; quads(bandRows, band, true); K.add('enamel', new THREE.BufferGeometry().setFromPoints(band));
  for (const [w, h, dx, dy] of [[0.56, 0.08, 0, 0.24], [0.56, 0.08, 0, -0.24], [0.08, 0.56, 0.24, 0], [0.08, 0.56, -0.24, 0], [0.06, 0.5, 0, 0]]) K.add('gold', box(w, h, 0.07), M(cx0 + dx, top + 0.5 + dy, 2.76 + 0.04));
  // crooked chimney poking through the hat
  let cp = V3(-1.5, top - 0.6, -1.1);
  for (let k = 0; k < 5; k++) { const nxt = cp.clone().add(V3(-0.12 + Math.sin(k) * 0.12, 1.0, 0.1 * Math.cos(k * 2))); K.add('stone', box(0.75 - k * 0.05, 1.05, 0.75 - k * 0.05), new THREE.Matrix4().makeRotationY(k * 0.25).setPosition((cp.x + nxt.x) / 2, (cp.y + nxt.y) / 2, (cp.z + nxt.z) / 2)); cp = nxt; }
  K.add('glowWitch', new THREE.CircleGeometry(0.22, 8).rotateX(-Math.PI / 2), M(cp.x, cp.y - 0.4, cp.z));
  // charms hanging from the brim
  for (let k = 0; k < 7; k++) { const a = (k / 7 * 300 + 40) * D2R, x = cx0 + 3.9 * Math.cos(a), z = 3.9 * Math.sin(a), y0 = top - 0.5, len = 0.6 + r() * 0.7; K.add('iron', box(0.015, len, 0.015), M(x, y0 - len / 2, z)); K.add(k % 2 ? 'glowWitch' : 'dressed', k % 2 ? new THREE.OctahedronGeometry(0.1) : box(0.06, 0.22, 0.06), M(x, y0 - len - 0.08, z, r() * 3)); }
  // inside: a door ajar, shelves of bottles, a table, a broom
  K.add('wood', box(1.05, 2.3, 0.07), new THREE.Matrix4().makeRotationY(1.1).setPosition(-0.55 + 0.52 * Math.cos(1.1), F + 1.15, Ri + 0.12 - 0.52 * Math.sin(1.1)));
  K.add('beam', box(1.6, 0.06, 0.35), M(0.2, F + 1.3, -2.1)); K.add('beam', box(1.6, 0.06, 0.35), M(0.2, F + 1.85, -2.1));
  for (let k = 0; k < 9; k++) K.add(k % 3 ? 'glowBrew' : 'glowWitch', new THREE.CylinderGeometry(0.05, 0.07, 0.22, 6), M(-0.45 + k * 0.16, F + (k < 5 ? 1.44 : 1.99), -2.1));
  K.add('wood', box(1.1, 0.07, 0.7), M(-1.0, F + 0.75, -0.6)); for (const [dx, dz] of [[-0.45, -0.27], [0.45, -0.27], [-0.45, 0.27], [0.45, 0.27]]) K.add('beam', box(0.06, 0.74, 0.06), M(-1.0 + dx, F + 0.37, -0.6 + dz));
  K.add('beam', box(0.05, 1.5, 0.05), new THREE.Matrix4().makeRotationZ(0.25).setPosition(1.35, F + 0.75, 1.7)); K.add('thatch', new THREE.ConeGeometry(0.16, 0.45, 8), new THREE.Matrix4().makeRotationZ(0.25).setPosition(1.52, F + 0.12, 1.7));
  // the cauldron on its fire
  const cz = 5.4, cxx = 2.6;
  const pot = new THREE.SphereGeometry(0.72, 14, 8, 0, 6.283, Math.PI / 2, Math.PI / 2); K.add('iron', pot, M(cxx, 1.05, cz));
  K.add('iron', new THREE.TorusGeometry(0.72, 0.06, 6, 16).rotateX(Math.PI / 2), M(cxx, 1.05, cz));
  K.add('glowBrew', new THREE.CircleGeometry(0.68, 14).rotateX(-Math.PI / 2), M(cxx, 0.98, cz));
  for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283; limb(K, 'iron', V3(cxx + 0.95 * Math.cos(a), 0, cz + 0.95 * Math.sin(a)), V3(cxx + 0.55 * Math.cos(a), 1.0, cz + 0.55 * Math.sin(a)), 0.04, 0.035, 4); }
  for (let k = 0; k < 4; k++) K.add('beam', box(0.9, 0.12, 0.12), M(cxx, 0.08, cz, k * 0.8));
  K.add('glow', new THREE.ConeGeometry(0.3, 0.45, 7), M(cxx, 0.3, cz));
  // lanterns on crooked posts along the path, a ring of glowing mushrooms
  for (const [x, z, tilt] of [[-1.6, 6.2, 0.18], [1.4, 9.0, -0.2], [-1.9, 11.6, 0.15]]) {
    const top2 = V3(x + Math.sin(tilt) * 2.4, 2.4, z); limb(K, 'beam', V3(x, -0.2, z), top2, 0.09, 0.06, 5);
    K.add('beam', box(0.7, 0.06, 0.06), M(top2.x + 0.3, 2.35, z)); K.add('iron', box(0.015, 0.35, 0.015), M(top2.x + 0.6, 2.15, z));
    K.add('glowWitch', box(0.2, 0.28, 0.2), M(top2.x + 0.6, 1.85, z));
  }
  for (let k = 0; k < 11; k++) {
    const a = k / 11 * 6.283 + r() * 0.2, x = -5.0 + 2.6 * Math.cos(a), z = 2.4 + 2.6 * Math.sin(a), h = 0.25 + r() * 0.35, cr = 0.18 + r() * 0.16;
    K.add('dressed', new THREE.CylinderGeometry(cr * 0.35, cr * 0.45, h, 6), M(x, h / 2, z));
    K.add('glowMush', new THREE.SphereGeometry(cr, 10, 5, 0, 6.283, 0, Math.PI / 2), M(x, h - 0.02, z));
  }
  for (let k = 0; k < 4; k++) { const a = r() * 6.283; ivyCard(K, V3(R * Math.cos(a) + lean * top, top - 0.2, R * Math.sin(a)), V3(Math.cos(a), 0, Math.sin(a)), 0.9, 2.0, r); }
  K.snaps.push({ at: [0, F, R], facing: [0, 0, 1], kind: 'door (up three steps)' });
  return K.finish(313);
}

import { GIANT_PIECES } from './giants.js';
import { BLIGHT_PIECES } from './blight.js';
import { ALTAR_PIECES } from './altars.js';
export const PIECES = {
  ...GIANT_PIECES, ...BLIGHT_PIECES, ...ALTAR_PIECES,
  wall_4m: () => wallStraight(4), wall_8m: () => wallStraight(8), wall_broken_8m: () => wallStraight(8, { ruin: true }),
  wall_16m: () => wallStraight(16, { stairs: [2.4], buttress: true }),
  wall_24m: () => wallStraight(24, { stairs: [3.0], posterns: [19], buttress: true }),
  wall_32m: () => wallStraight(32, { stairs: [4.0], posterns: [24], buttress: true }),
  wall_ruin_24m: () => wallStraight(24, { name: 'wall_ruin_24m', breaches: [{ c: 6.5, w: 3.2 }, { c: 17.5, w: 4.5 }], buttress: true, seed: 97 }),
  wall_end_ruin: () => wallStraight(4, { name: 'wall_end_ruin', endRuin: true, seed: 71 }),
  wall_corner: wallCorner,
  hut_round: hutRound, hut_long: () => hutLong(), hut_ruin: () => hutLong({ ruin: true }),
  hut_farm: hutFarm, hut_witch: hutWitch, tree_oak: treeOak, tree_pine: treePine, tree_dead: treeDead, tree_oak_far: treeOakFar, tree_pine_far: treePineFar, tree_dead_far: treeDeadFar,
  wall_slope_16m_up2m: () => wallSlope(16, 2), wall_slope_16m_up4m: () => wallSlope(16, 4), wall_joint_pier: wallPier, tower_footing: towerFooting, tower: () => tower(), tower_corner: () => tower({ name: 'tower_corner', walk: [90, 180], ground: 135 }),
  tower_ruin: () => tower({ name: 'tower_corner_ruin', walk: [90, 180], ground: 135, ruin: true }), gate_block: gateBlock, keep_great_hall: keepHall, prop_banner: bannerProp,
};
