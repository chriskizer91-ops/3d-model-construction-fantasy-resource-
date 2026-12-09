// INSIDE — flagstone floor laid in rings with the moon inlay at the centre,
// a spiral stair of cantilevered treads keyed into the wall, the shelf alcove,
// beam pockets of the old timber floors and the timbers that fell from them.
import * as THREE from 'three';
import { rng, fbm, noise3, hex, mix3, clamp } from './util.js';
import { PLAN, D2R, outerR, innerR, SHELF, STAIR, stairY, stairTh, standingTop, wrapDeg } from './plan.js';
import { addBlock, addRubble, stoneColor } from './stone.js';
import { frame } from './dressings.js';
import { SOCKETS } from './walls.js';

const R = rng(4242);
export const BEAMS = [];
const V3 = THREE.Vector3;
const at = (F, x, y, d) => [F.t.x * x + F.n.x * d, y, F.t.z * x + F.n.z * d];
const mat = (F, x, y, d) => new THREE.Matrix4().makeBasis(F.t, F.u, F.n).setPosition(...at(F, x, y, d));
const flip = (F) => ({ t: F.t.clone().negate(), u: F.u, n: F.n.clone().negate() });

export function buildInside(Y) {
  // warm light low in the tower (the glow seen through the slits and the breach)
  const L1 = new THREE.PointLight(0xffb478, 3.6, 9, 1.5); L1.position.set(-0.6, 3.0, 0.2);
  const L2 = new THREE.PointLight(0xffb478, 2.8, 9, 1.5); L2.position.set(-0.3, 8.5, 0.3);
  (Y.lights || (Y.lights = [])).push(L1, L2);
  floor(Y);
  stair(Y);
  shelf(Y);
  sockets(Y);
}

function floor(Y) {
  const B = Y.get('floorFlags', 4, 'stone');
  const ri = innerR(0) + 0.06;            // flags run under the wall face a little
  const rings = [[0.0, 0.95, 1], [0.95, 1.55, 9], [1.55, 2.05, 13], [2.05, ri, 17]];
  const g = PLAN.joint;
  for (const [r0, r1, n] of rings) {
    if (r0 === 0) {
      // centre stone: one round slab (a 16-sided flag)
      const L = (a, b, c) => { const th = -a / 0.5; const r = 0.05 + b; return [r * Math.sin(th), PLAN.floorY + c, r * Math.cos(th)]; };
      addBlock(B, L, Math.PI * 2 * 0.5, r1 - 0.05 - g, 0.3, { seed: 0.4, nu: 33, nv: 6, bevel: 0.02, pillow: 0.004, rough: 0.006, colorOpts: { moss: -0.25, lichen: -0.4 } });
      continue;
    }
    const off = R() * 360;
    for (let k = 0; k < n; k++) {
      const a0 = off + (k + (R() - 0.5) * 0.25) * 360 / n, a1 = off + (k + 1 + (R() - 0.5) * 0.25) * 360 / n;
      const rm = (r0 + r1) / 2, gA = g / rm / D2R;
      const th1 = (Math.max(a0, a1) - gA) * D2R, span = (Math.abs(a1 - a0) - 2 * gA) * D2R;
      const L = (a, b, c) => { const th = th1 - a / rm; const r = r0 + g + b; return [r * Math.sin(th), PLAN.floorY + c, r * Math.cos(th)]; };
      const worn = R();
      addBlock(B, L, span * rm, r1 - r0 - 2 * g, 0.3, { seed: R(), nu: 9, nv: 5, bevel: 0.02, pillow: 0.006 + worn * 0.006, rough: 0.008, chip: worn > 0.7, colorOpts: { moss: -0.1 + (r1 > 2 ? 0.12 : 0), lichen: -0.35 } });
    }
  }
  Y.count('Floor flags', 1 + 9 + 13 + 17);
  // moon inlay: a ring, a crescent, stars — silver set into the stone
  const IN = Y.get('moonInlay', 4, 'inlay');
  const silver = (v) => { const k = 0.85 + 0.15 * noise3(v.x * 9, v.y, v.z * 9); return [0.82 * k, 0.8 * k, 0.9 * k]; };
  const flat = new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, PLAN.floorY + 0.006, 0);
  IN.addGeometry(new THREE.RingGeometry(1.42, 1.46, 96), flat, silver);
  IN.addGeometry(new THREE.RingGeometry(1.31, 1.33, 96), flat, silver);
  const cres = new THREE.Shape(); cres.absarc(0, 0, 0.46, 0.35, Math.PI * 2 - 0.35, false);
  const hole = new THREE.Path(); hole.absarc(0.17, 0, 0.38, Math.PI * 2 - 0.62, 0.62, true);
  cres.add(new THREE.Path()); // keep shape simple: outline built from two arcs below
  const cs = new THREE.Shape();
  const P = []; for (let i = 0; i <= 40; i++) { const a = 0.5 + (Math.PI * 2 - 1.0) * i / 40; P.push(new THREE.Vector2(Math.cos(a) * 0.46, Math.sin(a) * 0.46)); }
  for (let i = 0; i <= 40; i++) { const a = Math.PI * 2 - 0.86 - (Math.PI * 2 - 1.72) * i / 40; P.push(new THREE.Vector2(0.2 + Math.cos(a) * 0.36, Math.sin(a) * 0.36)); }
  cs.setFromPoints(P);
  IN.addGeometry(new THREE.ShapeGeometry(cs, 1), new THREE.Matrix4().makeRotationX(-Math.PI / 2).premultiply(new THREE.Matrix4().makeRotationY(0.5)).setPosition(-0.1, PLAN.floorY + 0.007, 0.05), silver);
  const star = (s) => { const sh = new THREE.Shape(); const pts = []; for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.18 : s; const a = i * Math.PI / 4; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); } sh.setFromPoints(pts); return new THREE.ShapeGeometry(sh); };
  for (let k = 0; k < 9; k++) {
    const a = k * 40 + R() * 12, r = k % 3 === 0 ? 1.44 : 0.7 + R() * 0.55, s = k % 3 === 0 ? 0.16 : 0.05 + R() * 0.05;
    IN.addGeometry(star(s), new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(r * Math.sin(a * D2R), PLAN.floorY + 0.008, r * Math.cos(a * D2R)), silver);
  }
  Y.count('Moon inlay pieces', 12);
}

function stair(Y) {
  const ri = innerR(0);
  for (let i = 0; i < STAIR.n; i++) {
    const lost = i >= STAIR.lostFrom;
    const B = Y.get('stairTreads', 4, 'stone', lost);
    const top = stairY(i);
    const thA = stairTh(i) * D2R, thB = (stairTh(i) + STAIR.dth) * D2R;    // dth is negative
    let width = STAIR.width;
    if (i === STAIR.lostFrom - 1) width = 0.62;  // the last tread snapped off
    if (i === STAIR.lostFrom - 2) width = 0.9;
    const rIn = ri - width, rOut = ri + STAIR.keyIn;
    const rm = ri - 0.55;
    const g = 0.012 / rm;
    // face = top of tread; a runs with decreasing θ so the face points up
    const th0 = Math.max(thA, thB) - g, span = Math.abs(thA - thB) - 2 * g + 0.002;
    // treads overlap the one below by a nosing; the tread is 0.36 thick
    const L = (a, b, c) => { const th = th0 - a / rm; const r = rIn + b; return [r * Math.sin(th), top + c, r * Math.cos(th)]; };
    const sd = R();
    addBlock(B, L, span * rm, rOut - rIn, 0.36, { seed: sd, nu: 9, nv: 7, bevel: 0.03, pillow: 0.006, rough: 0.012, chip: sd > 0.5, colorOpts: { moss: 0.05, lichen: -0.1 } });
    Y.count(lost ? 'Stair treads (fallen)' : 'Stair treads');
  }
}

function shelf(Y) {
  const F = flip(frame(SHELF.th));       // looking from inside, t to the right, n into the room
  const B = Y.get('shelfAlcove', 4, 'stone');
  const ri = innerR(0);
  const h = SHELF.w / 2;
  const o = [[-h, SHELF.y0], [h, SHELF.y0], [h, SHELF.spring]];
  for (let i = 1; i < 16; i++) { const a = Math.PI * i / 16; o.push([h * Math.cos(a), SHELF.spring + h * Math.sin(a)]); }
  o.push([-h, SHELF.spring]);
  // hollow, built inline (faces point into the recess)
  const steps = 4, depth = SHELF.depth, n = o.length, d0 = -ri + 0.005;
  const pts = [], cols = [];
  for (let s = 0; s <= steps; s++) for (const [x, y] of o) { const p = at(F, x, y, d0 - depth * s / steps); pts.push(p); cols.push(stoneColor(p[0], p[1], p[2], 0, 0.2, false, { moss: -0.1 }).map((v) => v * (1 - 0.3 * s / steps))); }
  const base = B.addVerts(pts, cols);
  for (let s = 0; s < steps; s++) for (let k = 0; k < n; k++) { const k1 = (k + 1) % n; B.quad(base + s * n + k, base + s * n + k1, base + (s + 1) * n + k1, base + (s + 1) * n + k); }
  const v2 = o.map(([x, y]) => new THREE.Vector2(x, y));
  const tris = THREE.ShapeUtils.triangulateShape(v2, []);
  const bp = o.map(([x, y]) => at(F, x, y, d0 - depth)); const bb = B.addVerts(bp, bp.map((p) => stoneColor(p[0], p[1], p[2], 0, 0.2, false, {}).map((v) => v * 0.7)));
  for (const [a, b, c] of tris) { const A = v2[a], Bv = v2[b], C = v2[c]; const cr = (Bv.x - A.x) * (C.y - A.y) - (Bv.y - A.y) * (C.x - A.x); if (cr > 0) B.tri(bb + a, bb + b, bb + c); else B.tri(bb + a, bb + c, bb + b); }
  B.pieces++;
  // arch ring of voussoirs round the alcove
  for (let i = 0; i < 13; i++) {
    const f0 = Math.PI * i / 13, f1 = Math.PI * (i + 1) / 13;
    const L = (a, b, c) => { const ph = f1 - 0.012 - (f1 - f0 - 0.024) * a; const rr = h + b; return at(F, rr * Math.cos(ph), SHELF.spring + rr * Math.sin(ph), -ri + 0.04 + c); };
    addBlock(B, L, 1, 0.3, 0.4, { seed: R(), nu: 7, nv: 5, bevel: 0.025, pillow: 0.01, rough: 0.01 });
  }
  // two stone shelves and a bench slab on two legs
  const d = -ri - depth / 2 + 0.02;
  for (const y of [SHELF.y0 + 2.05, SHELF.y0 + 2.8]) addRubble(B, mat(F, 0, y, d), SHELF.w - 0.04, 0.08, depth - 0.02, R(), { colorOpts: { moss: -0.1 } });
  addRubble(B, mat(F, 0, SHELF.y0 + 0.95, -ri + 0.05), SHELF.w + 0.5, 0.12, 0.75, R(), {});
  for (const s of [-1, 1]) addRubble(B, mat(F, s * (h - 0.05), SHELF.y0 + 0.44, -ri + 0.2), 0.22, 0.88, 0.32, R(), {});
  Y.count('Shelf alcove');
}

function sockets(Y) {
  const ri = innerR(0);
  const B = Y.get('beamPockets', 4, 'stone');
  const W = Y.get('timbers', 4, 'wood');
  const W2 = Y.get('timbersFloor', 4, 'wood', true);   // the floors as built (intact tower only)
  const wood = (v, k = 1) => { const g = fbm(v.x * 6, v.y * 0.7, v.z * 6, 3); const c = mix3(hex(0x5c4636), hex(0x857162), clamp(0.5 + g, 0, 1)); return [c[0] * k, c[1] * k, c[2] * k]; };
  for (const s of SOCKETS) {
    if (s.y1 + 0.1 > standingTop(s.th)) continue;
    const F = flip(frame(s.th));
    const o = [[-s.w / 2, s.y0], [s.w / 2, s.y0], [s.w / 2, s.y1], [-s.w / 2, s.y1]];
    const pts = [], cols = []; const d0 = -ri + 0.005;
    for (let k = 0; k <= 2; k++) for (const [x, y] of o) { const p = at(F, x, y, d0 - 0.36 * k / 2); pts.push(p); cols.push(stoneColor(p[0], p[1], p[2], 0, 0.1, true, {}).map((v) => v * (1 - 0.3 * k))); }
    const b = B.addVerts(pts, cols);
    for (let L = 0; L < 2; L++) for (let k = 0; k < 4; k++) { const k1 = (k + 1) % 4; B.quad(b + L * 4 + k, b + L * 4 + k1, b + (L + 1) * 4 + k1, b + (L + 1) * 4 + k); }
    B.tri(b + 8, b + 9, b + 10); B.tri(b + 8, b + 10, b + 11);
    B.pieces++;
    Y.count('Beam pockets');
  }
  // the floors as built: joists across the tower between opposite pockets (intact view only)
  for (const y of PLAN.floorSockets) {
    const angs = SOCKETS.filter((s) => s.y0 === y).map((s) => s.th);
    const a0 = angs[0];
    for (let k = -3; k <= 3; k++) {
      const off = k * 0.6; const F = frame(a0 + 90); const len = 2 * Math.sqrt(ri * ri - off * off) + 0.6;
      const m = new THREE.Matrix4().makeBasis(F.n, F.u, F.t.clone().negate()).setPosition(F.t.x * off, y + 0.15, F.t.z * off);
      W2.addGeometry(new THREE.BoxGeometry(len, 0.28, 0.24, 6, 1, 1), m, (v) => wood(v));
    }
    W2.pieces++;
  }
  // fallen timbers: two lie across the top, one leans from the stair to the floor, stubs in pockets
  const beam = (p0, p1, w, h, seed) => {
    const a = new V3(...p0), b = new V3(...p1); const len = a.distanceTo(b);
    BEAMS.push({ a: a.clone(), b: b.clone(), w, h, seed });
    const g = new THREE.BoxGeometry(len, h, w, Math.ceil(len * 4), 1, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const end = Math.abs(x) > len / 2 - 0.05;
      const sp = end ? 0.12 * noise3(pos.getY(i) * 20 + seed, pos.getZ(i) * 20, x) : 0;    // splintered ends
      pos.setX(i, x + sp * Math.sign(x));
      pos.setY(i, pos.getY(i) + 0.008 * noise3(x * 3, seed, 0));
    }
    g.computeVertexNormals();
    const dir = b.clone().sub(a).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new V3(1, 0, 0), dir);
    q.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), seed));
    const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new V3(1, 1, 1));
    W.addGeometry(g, m, (v) => wood(v, 0.9));
    Y.count('Fallen timbers');
  };
  const P = (th, r, y) => [r * Math.sin(th * D2R), y, r * Math.cos(th * D2R)];
  beam(P(150, ri + 0.25, 13.25), P(-20, ri - 0.1, 15.9), 0.26, 0.3, 0.2);
  beam(P(110, ri + 0.25, 13.25), P(-160, ri + 0.1, 15.2), 0.24, 0.28, 1.3);
  beam(P(70, ri + 0.3, 13.25), P(-110, ri - 0.2, 16.3), 0.22, 0.26, 2.2);
  for (const s of SOCKETS) if (R() < 0.35 && s.y1 + 0.1 < standingTop(s.th)) {
    const th = s.th; beam(P(th, ri + 0.3, s.y0 + 0.15), P(th + (R() - 0.5) * 6, ri - 0.35 - R() * 0.4, s.y0 + 0.12 - R() * 0.1), 0.22, 0.26, R());
  }
}
