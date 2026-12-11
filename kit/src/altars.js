// THE EPIC ALTARS — Eleven Altars' altars grown to the size of this world (Chris: "same family, bigger").
//   altar_great  — a town's great altar: a 39 m star-floor dais, the central altar, two 26 m pillars banded with moons
//                  joined by a pointed arch 49 m high, threads and bells strung between them, candles and lamps.
//   altar_dome   — the other town's altar, after "the greatest": ten coloured ribs rising from the star floor to an
//                  open crown ring 31 m up, gold spikes on the ring, a great lantern hung over the altar.
//   altar_grove  — an old great altar swallowed by a giant oak: pillars broken and fallen, its roots over the floor.
//   altar_blight — the same old altar where the corruption is deepest: a corrupted giant, crystal breaking the floor,
//                  magenta veins in the star, glowing mushrooms, the candles burning purple.
// Every piece has a near and a far version. Everything you can walk on is built for a 2 m person (0.25 m steps).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit, box, archRing } from './kitgeo.js';
import { tube, rng, V3, colourBark, GIANTS } from './giants.js';
import { BLIGHT } from './blight.js';
import { TAU, VA, FA, at, deca, strip, starPts, dais, starFloor, faceFrame, moonRow, candle, candles, lamp, basin, centralAltar, pillar, medallion, thread, shard } from './altarbits.js';

const NOCOLL = new Set(['rune', 'runeWitch', 'glow', 'ivy', 'glowWitch', 'glowMush', 'glowBlight', 'gills', 'blossom', 'blossomCore', 'leaves', 'canopy', 'shroomCap', 'flesh']);
const posOnly = (g) => { const h = new THREE.BufferGeometry(); h.setAttribute('position', (g.index ? g.toNonIndexed() : g).attributes.position.clone()); return h; };

// ---- a town's great altar -------------------------------------------------------------------------------------------
function altarGreat(near) {
  const K = new Kit('altar_great'), r = rng(2101), R = 16;
  const top = dais(K, R, 4, 1.1);
  starFloor(K, R, top, near);
  // the two pillars and the great pointed arch between them
  const px = 11.5, pz = -2, w = 3.2, H = 24;
  for (const sx of [-1, 1]) pillar(K, sx * px, pz, top, w, H, near, { band: 15 });
  const spring = top + H + 1.05, span = 2 * px - w;
  archRing(K, new THREE.Matrix4().makeTranslation(0, 0, pz + w / 2), 0, span, spring, w, w, 0.06, true);
  const mid = spring + (span * 0.866 + (span + 2 * w) * 0.866) / 2;
  medallion(K, new THREE.Matrix4().makeTranslation(0, mid, pz + w / 2 + 0.06), 1.9, near);
  medallion(K, new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, mid, pz - w / 2), 1.9, near);
  // threads and bells strung between the pillars
  const x0 = -px + w / 2, x1 = px - w / 2;
  [[9.5, 3.4, 'enamel', 0.5], [12.2, 2.4, 'gold', -0.4], [20.5, 4.6, 'enamel', 0.1], [22, 3.2, 'gold', -0.6]].forEach(([y, sag, m, dz]) => thread(K, V3(x0, top + y, pz + dz), V3(x1, top + y + 0.4, pz + dz), sag, m, near));
  // the altar, its basin and candles
  const at0 = centralAltar(K, 0, 0, top, 2.8, 0.85, near);
  basin(K, 0, at0, 0, 0.6, near);
  if (near) {
    for (let i = 0; i < 16; i++) { const a = r() * TAU, d = 1.05 + r() * 1.45; candle(K, Math.sin(a) * d, at0, Math.cos(a) * d, 0.06 + r() * 0.07, 0.25 + r() * 0.55, near); }
    for (let k = 0; k < 10; k++) { const [x, z] = at(FA(k) + 0.3, 3.15); candles(K, x, top + 0.32, z, 3, 0.35, 1.2, r, near); }
    for (let k = 0; k < 10; k++) { const [x, z] = at(VA(k), R * 0.78); candles(K, x, top, z, 4, 0.7, 1.5, r, near); }
  }
  for (let k = 0; k < 10; k++) { const [x, z] = at(VA(k), R - 1.0); lamp(K, x, top, z, 4.2, 1.8, near); }
  const B = K.finish(2101);
  B.snaps = [{ at: [0, 0, 0], facing: [0, 0, 1], kind: `centre of the great altar: floor ${top.toFixed(2)} m up, the dais ${(2 * (R + 3 * 1.1)).toFixed(0)} m across at its foot; the arch faces +z` }];
  return B;
}

// ---- the domed altar ------------------------------------------------------------------------------------------------
function altarDome(near) {
  const K = new Kit('altar_dome'), r = rng(2201), R = 17;
  const top = dais(K, R, 4, 1.1);
  starFloor(K, R, top, near, { Ro: R * 0.74 });
  const Rr = 14.6, S = top + 15, apex = top + 30, re = 3.0;
  const cnt = (m) => (K.parts[m] || []).reduce((s, g) => s + g.attributes.position.count, 0), tints = [];
  const PAL = [[1.2, 1.12, 0.95], [1.38, 0.7, 0.66], [0.64, 0.84, 1.5], [0.5, 0.46, 0.62], [1.0, 1.02, 1.1]];
  for (let k = 0; k < 10; k++) {
    const a = VA(k), rad = V3(Math.sin(a), 0, Math.cos(a)), tan = V3(Math.cos(a), 0, -Math.sin(a)), P = [];
    for (let y = top + 1.6; y < S; y += 1.6) P.push(rad.clone().multiplyScalar(Rr).setY(y));
    for (let i = 0; i <= (near ? 22 : 10); i++) { const t = i / (near ? 22 : 10), rho = re + 0.6 + (Rr - re - 0.6) * Math.cos(t * Math.PI / 2);
      P.push(rad.clone().multiplyScalar(rho).setY(S + (apex - S) * Math.sin(t * Math.PI / 2))); }
    const n0 = cnt('dressed');
    K.add('dressed', box(2.8, 1.8, 2.6), new THREE.Matrix4().makeRotationY(a).setPosition(rad.x * Rr, top + 0.9, rad.z * Rr));
    for (let i = 0; i < P.length - 1; i++) {
      const d = P[i + 1].clone().sub(P[i]), L = d.length(), Y = d.normalize(), Z = new THREE.Vector3().crossVectors(tan, Y);
      const m = new THREE.Matrix4().makeBasis(tan, Y, Z).setPosition(P[i].clone().add(P[i + 1]).multiplyScalar(0.5));
      K.add('dressed', box(1.8, L * 1.08, 1.5), m);
      if (near && i % 2 === 0 && P[i].y > top + 4) {   // gold stars on the rib's inner face
        const inward = Z.dot(rad) > 0 ? Z.clone().negate() : Z.clone(), Ys = new THREE.Vector3().crossVectors(inward, tan);
        const fm = new THREE.Matrix4().makeBasis(tan, Ys, inward).setPosition(P[i].clone().add(P[i + 1]).multiplyScalar(0.5).addScaledVector(inward, 0.76));
        const sh = new THREE.Shape(), sp = starPts(0.34, 0.14, 5, 0); sh.moveTo(sp[0][0], sp[0][1]); for (const p of sp.slice(1)) sh.lineTo(p[0], p[1]);
        K.add('gold', new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), fm);
      }
    }
    tints.push([n0, cnt('dressed'), PAL[k % PAL.length]]);
    if (near) { const [x, z] = at(a, Rr - 2.2); candles(K, x, top, z, 4, 0.6, 1.4, r, near); }
  }
  // the ring beam at the springing, banded with moons on its outer faces
  for (let k = 0; k < 10; k++) { const A = at(VA(k), Rr), Bp = at(VA(k + 1), Rr);
    strip(K, 'dressed', A, Bp, S - 1.7, 1.3, 1.7);
    const [nx, nz] = at(FA(k + 1), 1), mx = (A[0] + Bp[0]) / 2, mz = (A[1] + Bp[1]) / 2;
    moonRow(K, V3(mx + nx * 0.65, S - 0.85, mz + nz * 0.65), [nx, nz], [nz, -nx], 5, 1.5, 0.42, 'dressed', near); }
  // the crown ring, its gold spikes, the lantern hung from it
  K.add('dressed', new THREE.TorusGeometry(re, 0.95, near ? 10 : 6, near ? 40 : 20).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(0, apex, 0));
  K.add('gold', new THREE.TorusGeometry(re, 0.2, 5, near ? 40 : 20).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(0, apex + 0.92, 0));
  for (let k = 0; k < 10; k++) { const [x, z] = at(VA(k), re); K.add('gold', new THREE.ConeGeometry(0.34, 2.8, 6), new THREE.Matrix4().makeTranslation(x, apex + 0.9 + 1.4, z)); }
  const ly = top + 13;
  for (let k = 0; k < 3; k++) { const [x, z] = at(k * TAU / 3, re - 0.2); thread(K, V3(x, apex - 0.9, z), V3(0, ly + 1.6, 0), 0, 'iron', near, false); }
  K.add('iron', new THREE.LatheGeometry([[0.001, 1.9], [0.5, 1.75], [0.9, 1.3], [1.0, 0.4], [0.75, -0.2], [0.3, -0.55], [0.001, -0.6]].map(([u, v]) => new THREE.Vector2(u, v)), near ? 12 : 8), new THREE.Matrix4().makeTranslation(0, ly, 0));
  K.add('glow', new THREE.SphereGeometry(0.82, near ? 14 : 8, near ? 10 : 6), new THREE.Matrix4().makeTranslation(0, ly + 0.55, 0));
  K.add('gold', new THREE.TorusGeometry(1.02, 0.08, 4, 16).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(0, ly + 0.4, 0));
  // the altar
  const at0 = centralAltar(K, 0, 0, top, 2.5, 0.85, near);
  basin(K, 0, at0, 0, 0.55, near);
  if (near) for (let i = 0; i < 14; i++) { const a = r() * TAU, d = 0.95 + r() * 1.25; candle(K, Math.sin(a) * d, at0, Math.cos(a) * d, 0.06 + r() * 0.07, 0.25 + r() * 0.55, near); }
  for (let k = 0; k < 10; k++) { const [x, z] = at(FA(k), R - 0.9); lamp(K, x, top, z, 3.6, 1.6, near); }
  const B = K.finish(2201), col = B.meshes.dressed.attributes.color;
  for (const [a, b, t] of tints) for (let i = a; i < b; i++) col.setXYZ(i, col.getX(i) * t[0], col.getY(i) * t[1], col.getZ(i) * t[2]);
  B.snaps = [{ at: [0, 0, 0], facing: [0, 1, 0], kind: `centre of the domed altar: floor ${top.toFixed(2)} m up, the crown ring ${apex.toFixed(1)} m up, ten ribs ${(2 * Rr).toFixed(0)} m across` }];
  return B;
}

// ---- the old altar swallowed by a giant tree (living or corrupted) --------------------------------------------------
function ruinAltar(K, r, near, blight) {
  const R = 12, top = dais(K, R, 3, 1.0);
  starFloor(K, R, top, near, { ring: blight ? 'runeWitch' : 'rune' });
  const at0 = centralAltar(K, 0, 0, top, 2.2, 0.8, near);
  basin(K, 0, at0, 0, 0.5, near, blight ? 'glowWitch' : 'glowMush');
  // the pillars: one broken high, one broken low, its drums fallen across the floor
  pillar(K, -8.5, -1.5, top, 3.0, 16, near, { band: 9.5, broken: 13.2, rnd: r });
  pillar(K, 8.5, -1.5, top, 3.0, 16, near, { band: 9.5, broken: 4.6, rnd: r });
  for (const [x, y, z, ry] of [[-5.8, top, 6.2, 0.9], [13.2, 0, 5.0, -0.3], [-13.8, 0, -1.5, 1.2]]) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.PI / 2, ry, (r() - 0.5) * 0.12)); m.setPosition(x, y + 1.5, z);
    K.add('stone', box(3.0, 2.3, 3.0), m); }
  for (let i = 0; i < (near ? 26 : 10); i++) { const a = r() * TAU, d = 4 + r() * 12, s = 0.3 + r() * 0.7, [x, z] = at(a, d);
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)); m.setPosition(x, (d < R ? top : 0) + s * 0.3, z);
    K.add('rubble', box(s * 1.3, s, s), m); }
  // ivy down the broken pillar and the dais
  if (near) for (const [x, z, y, h] of [[-9.6, 0.05, top + 12.8, 8], [-7.6, 0.05, top + 12.2, 6.5], [-8.5, 0.05, top + 9, 4], [7.6, 0.05, top + 4.4, 3.5], [9.4, 0.05, top + 4.2, 3]]) {
    const u0 = r() < 0.5 ? 0 : 0.5; K.card('ivy', [[x - 0.7, y - h, z], [x + 0.7, y - h, z], [x + 0.7, y, z], [x - 0.7, y, z]], [[u0, 0], [u0 + 0.5, 0], [u0 + 0.5, 1], [u0, 1]]); }
  // the candles: old stubs, a few still burning; where the corruption is, all of them burn purple
  const fl = blight ? 'glowWitch' : 'glow';
  if (near) { for (let i = 0; i < 12; i++) { const a = r() * TAU, d = 0.9 + r() * 1.1; if (blight || r() < 0.4) candle(K, Math.sin(a) * d, at0, Math.cos(a) * d, 0.06 + r() * 0.06, 0.1 + r() * 0.3, near, fl);
      else K.add('flesh', new THREE.CylinderGeometry(0.08, 0.09, 0.12, 8), new THREE.Matrix4().makeTranslation(Math.sin(a) * d, at0 + 0.06, Math.cos(a) * d)); }
    for (let k = 0; k < 10; k++) { const [x, z] = at(VA(k), R * 0.76); candles(K, x, top, z, 3, 0.6, 1.3, r, near, fl, blight ? 1 : 0.3); } }
  return { R, top };
}
// roots from the tree behind, over the steps and across the floor
function roots(K, r, near, tz, tR, R, top, blight) {
  const out = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 10 - 0.5) * 2.6 + (r() - 0.5) * 0.15, s = V3(Math.sin(a) * tR * 0.7, 3.4, tz + Math.cos(a) * tR * 0.7);
    const far = i % 4 === 1, tg = far ? V3(Math.sign(a || 1) * (13 + r() * 5), -0.2, -4 + r() * 14) : (() => { let p; do { p = V3((r() - 0.5) * 2 * (R - 2), top + 0.03, -R * 0.85 + r() * R * 1.5); } while (Math.hypot(p.x, p.z) < 3.8 || Math.hypot(p.x, p.z) > R - 1.2); return p; })();
    const d = tg.clone().sub(s).setY(0), L = d.length(); d.normalize();
    const edge = (f) => { const p = s.clone().addScaledVector(d, L * f); return p; };
    const P1 = edge(0.22).setY(2.2), P2 = edge(0.42); P2.y = Math.hypot(P2.x, P2.z) < R + 2.2 ? top + 0.45 : 1.0;
    const P3 = edge(0.7); P3.y = Math.hypot(P3.x, P3.z) < R ? top + 0.2 : 0.15;
    const pts = new THREE.CatmullRomCurve3([s, P1, P2, P3, tg]).getPoints(near ? 26 : 9);
    const rr = [2.3, 1.5, 0.9, 0.5, 0.18], P = pts.map((p, j) => { const t = j / (pts.length - 1) * 4, k = Math.min(3, Math.floor(t)); return { p, r: rr[k] + (rr[k + 1] - rr[k]) * (t - k) }; });
    for (const q of P) { const fl = Math.hypot(q.p.x, q.p.z) < R + 0.3 ? top : 0; if (q.p.y < fl + q.r * 0.45 && q.p.z > tz + tR) q.p.y = fl + q.r * 0.45; }
    tube(K, 'bark', P, near ? 9 : 5, { rRef: 1 }); out.push(P);
    if (blight) tube(K, 'glowBlight', P.slice(0, -2).map((q) => ({ p: q.p.clone().add(V3(0, q.r * 0.86, 0)), r: 0.06 + q.r * 0.04 })), 4, { rRef: 0.1 });
  }
  return out;
}
function forestAltar(name, near, blight) {
  const K = new Kit(name), r = rng(blight ? 2401 : 2301);
  const { R, top } = ruinAltar(K, r, near, blight);
  const tz = -(R + 3.5), tR = 7.5;   // the giant's trunk grows through the back of the dais
  roots(K, r, near, tz, tR, R, top, blight);
  if (blight) {
    // crystal breaking up through the floor and the steps
    const spots = [[-6, 4.5], [7, -6.5], [-10.5, -5], [5.8, 8.6], [11, 3], [-3, -9.5], [15, 11], [-15, 8]];
    spots.forEach(([x, z], c) => { const inside = Math.hypot(x, z) < R, y = inside ? top - 0.4 : -0.5, out = V3(x, 0, z).normalize();
      for (let i = 0; i < (near ? 6 : 3); i++) { const dir = V3((r() - 0.5) * 0.9, 1, (r() - 0.5) * 0.9).addScaledVector(out, 0.35);
        shard(K, V3(x + (r() - 0.5) * 1.4, y, z + (r() - 0.5) * 1.4), dir, (i ? 2 + r() * 4 : 5 + r() * 4) * (inside ? 1 : 1.4), (0.3 + r() * 0.55) * (inside ? 1 : 1.3), near); }
      if (inside) for (let j = 0; j < 3; j++) { let p = [x, z], a = r() * TAU;   // magenta cracks running out from it
        for (let s = 0; s < 5; s++) { a += (r() - 0.5) * 1.1; const q = [p[0] + Math.sin(a) * (1 + r()), p[1] + Math.cos(a) * (1 + r())]; if (Math.hypot(q[0], q[1]) > R - 1) break; strip(K, 'glowBlight', p, q, top, 0.11, 0.035); p = q; } } });
    const P = starPts(R * 0.84, R * 0.5); for (let i = 0; i < 20; i += 3) strip(K, 'glowBlight', P[i], P[(i + 1) % 20], top + 0.07, 0.1, 0.03);
    if (near) for (let i = 0; i < 60; i++) { const a = r() * TAU, d = Math.sqrt(r()) * (R - 1), s = 0.7 + r() * 0.9, ro = r() * TAU, [x, z] = at(a, d), u0 = r() < 0.5 ? 0 : 0.5, y = top + 0.03;
      const c = (q) => [x + Math.sin(ro + q) * s, y, z + Math.cos(ro + q) * s];
      K.card('blossom', [c(0), c(Math.PI / 2), c(Math.PI), c(Math.PI * 1.5)], [[u0, 0.5], [u0 + 0.5, 0.5], [u0 + 0.5, 1], [u0, 1]]); }
    for (const [x, z, h, rc] of [[-12.5, 4, 2.4, 1.6], [-13.4, 6.2, 1.4, 1.0], [12.8, -3, 3.0, 2.0], [14.2, -1, 1.6, 1.1], [5, -13.8, 2.2, 1.5], [-6, -13.6, 1.8, 1.2]]) {
      K.add('flesh', new THREE.CylinderGeometry(rc * 0.16, rc * 0.24, h, near ? 8 : 5), new THREE.Matrix4().makeTranslation(x, h / 2, z));
      K.add('shroomCap', new THREE.SphereGeometry(rc, near ? 14 : 7, near ? 6 : 3, 0, TAU, 0, Math.PI / 2).scale(1, 0.5, 1), new THREE.Matrix4().makeTranslation(x, h, z));
      K.add('gills', new THREE.CylinderGeometry(rc * 0.97, rc * 0.2, 0.1, near ? 14 : 7), new THREE.Matrix4().makeTranslation(x, h - 0.04, z)); }
  }
  const B = K.finish(blight ? 2401 : 2301);
  if (B.meshes.bark) colourBark(B.meshes.bark, blight ? 'blight' : 'oak');
  const coll = Object.entries(B.meshes).filter(([m]) => !NOCOLL.has(m)).map(([, g]) => posOnly(g));
  // the giant: grown from behind the dais, 1.25 times its usual size
  const T = blight ? BLIGHT.blight_weeping(near) : GIANTS.giant_oak_wide(near), sc = 1.25;
  const m = new THREE.Matrix4().compose(V3(0, 0, tz), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), blight ? 2.2 : 0.6), V3(sc, sc, sc));
  for (const [mat, g] of Object.entries(T.meshes)) { const g2 = g.clone().applyMatrix4(m); B.meshes[mat] = B.meshes[mat] ? mergeGeometries([B.meshes[mat], g2]) : g2; }
  B.tris += T.tris;
  if (near) { if (T.collide) coll.push(posOnly(T.collide.clone().applyMatrix4(m))); B.collide = mergeGeometries(coll); B.climbable = true; }
  B.snaps = [{ at: [0, 0, 0], facing: [0, 0, 1], kind: `centre of the old altar (floor ${top.toFixed(2)} m up, dais ${(2 * (R + 2)).toFixed(0)} m across); the giant stands behind it, ${(-tz).toFixed(1)} m toward -z` }];
  return B;
}

export const ALTARS = {
  altar_great: altarGreat,
  altar_dome: altarDome,
  altar_grove: (n) => forestAltar('altar_grove', n, false),
  altar_blight: (n) => forestAltar('altar_blight', n, true),
};
export const ALTAR_PIECES = {};
for (const [k, f] of Object.entries(ALTARS)) { ALTAR_PIECES[k] = () => { const B = f(true); B.name = k; return B; }; ALTAR_PIECES[k + '_far'] = () => { const B = f(false); B.name = k + '_far'; return B; }; }
