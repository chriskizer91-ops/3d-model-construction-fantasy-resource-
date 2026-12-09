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
function rubblePile(K, x, z, n, spread, r, mat = 'rubble') {
  for (let i = 0; i < n; i++) {
    const s = 0.35 + r() * 0.5, a = r() * 6.28, d = Math.sqrt(r()) * spread;
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5));
    m.setPosition(x + Math.cos(a) * d, s * 0.35, z + Math.sin(a) * d);
    K.add(i % 3 ? mat : 'dressed', box(s * 1.3, s * 0.8, s), m);
  }
  const mound = new THREE.IcosahedronGeometry(1, 1); mound.scale(spread * 0.9, 0.45, spread * 0.8);
  K.add(mat, mound, M(x, 0, z));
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
function ringWall(K, R, Ri, N, ys, opening, mats = {}) {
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
  K.add(mats.out || 'stone', g(o), null, { cyl: [0, 0, R] }); K.add(mats.in || 'stoneIn', g(n), null, { cyl: [0, 0, Ri] }); K.add(mats.cap || 'dressed', g(cap));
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

export const PIECES = {
  wall_4m: () => wallStraight(4), wall_8m: () => wallStraight(8), wall_broken_8m: () => wallStraight(8, { ruin: true }),
  wall_16m: () => wallStraight(16, { stairs: [2.4], buttress: true }),
  wall_24m: () => wallStraight(24, { stairs: [3.0], posterns: [19], buttress: true }),
  wall_32m: () => wallStraight(32, { stairs: [4.0], posterns: [24], buttress: true }),
  wall_ruin_24m: () => wallStraight(24, { name: 'wall_ruin_24m', breaches: [{ c: 6.5, w: 3.2 }, { c: 17.5, w: 4.5 }], buttress: true, seed: 97 }),
  wall_end_ruin: () => wallStraight(4, { name: 'wall_end_ruin', endRuin: true, seed: 71 }),
  wall_corner: wallCorner,
  hut_round: hutRound, hut_long: () => hutLong(), hut_ruin: () => hutLong({ ruin: true }), tower: () => tower(), tower_corner: () => tower({ name: 'tower_corner', walk: [90, 180], ground: 135 }),
  tower_ruin: () => tower({ name: 'tower_corner_ruin', walk: [90, 180], ground: 135, ruin: true }), gate_block: gateBlock, keep_great_hall: keepHall, prop_banner: bannerProp,
};
