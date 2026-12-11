// THE CORRUPTED OLD GROWTH — giant versions of what grows where the corruption is deepest in his games
// (Eleven Altars and Altars of Thariea): near-black purple wood, blossom that glows purple and pink, magenta veins
// of light (1.0, 0.12, 0.9) running up the trunks, magenta crystals breaking out of the ground, giant mushrooms with
// glowing gills. Every piece has a near and a far version, like the other giants.
import * as THREE from 'three';
import { Kit } from './kitgeo.js';
import { tube, limbPath, thin, segFor, leafCluster, flaredTrunk, finish, rng, vnoise, V3, collisionShell } from './giants.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ---- glowing cracks running up a trunk's surface (magenta light from inside the wood)
function veins(K, P, n, seed, near, maxUp = 0.75) {
  const top = P[P.length - 1].p.y;
  for (let k = 0; k < (near ? n : Math.ceil(n / 3)); k++) {
    const r = rng(seed * 13 + k); let th = r() * 6.283; const path = [], yEnd = top * (0.35 + maxUp * r());
    for (let i = 0; i < P.length && P[i].p.y < yEnd; i++) {
      if (P[i].p.y < -0.3) continue;
      const R = P[i].r * (P.prof ? P.prof(th, i) : 1) + 0.03;
      path.push({ p: V3(P[i].p.x + Math.cos(th) * R, P[i].p.y, P[i].p.z - Math.sin(th) * R), r: 0.13 * (1 - 0.5 * (P[i].p.y / yEnd)) });
      th += (r() - 0.5) * 0.35;
    }
    if (path.length > 2) tube(K, 'glowBlight', path, near ? 5 : 3, { capStart: false });
  }
}
// ---- magenta crystals breaking out of the ground: hexagonal shafts with pointed tips, leaning outward
function crystals(K, c, count, size, seed, near) {
  const r = rng(seed);
  for (let k = 0; k < count; k++) {
    const a = r() * 6.283, d = r() * size * 0.6, L = size * (0.5 + r() * 0.9), w = L * (0.11 + r() * 0.06);
    const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9));
    const shaft = new THREE.CylinderGeometry(w, w * 1.1, L, near ? 6 : 4, 1, false).translate(0, L / 2 - L * 0.12, 0);
    const tip = new THREE.ConeGeometry(w, L * 0.32, near ? 6 : 4).translate(0, L - L * 0.12 + L * 0.16, 0);
    const m = new THREE.Matrix4().compose(V3(c.x + Math.cos(a) * d, c.y, c.z + Math.sin(a) * d), lean, V3(1, 1, 1));
    K.add('crystal', shaft, m); K.add('crystal', tip, m);
  }
}
// ---- weeping strands of blossom hanging from a point (two crossed cards, the long column of the sheet)
function cascade(K, p, len, width, rot) {
  for (const q of [0, Math.PI / 2]) {
    const sx = Math.cos(rot + q) * width / 2, sz = Math.sin(rot + q) * width / 2;
    K.card('blossom', [[p.x - sx, p.y - len, p.z - sz], [p.x + sx, p.y - len, p.z + sz], [p.x + sx, p.y, p.z + sz], [p.x - sx, p.y, p.z - sz]], [[0.5, 0], [1, 0], [1, 1], [0.5, 1]]);
  }
}

// ---------------------------------------------------------------- the corrupted blossom giant (domed or weeping)
export function blightGiant(seed = 901, near = true, o = {}) {
  const K = new Kit(o.name || 'blight_giant'); const r = rng(seed);
  const H = o.forkH || 11, rBase = o.rBase || 2.3;
  const P = flaredTrunk(K, r, near, H + 2, rBase, rBase * 0.8, o.flare || 2.0, 5, o.lean || [0.06, -0.03], seed);
  const top = P[P.length - 1].p, rT = P[P.length - 1].r, tips = [];
  const weep = !!o.weeping, maxD = near ? 3 : 2;
  const grow = (a, dir, len, r0, depth, ls) => {
    const rr = rng(ls), steps = Math.max(3, 8 - depth * 2);
    // corrupted limbs twist; weeping ones arch up and then bow down
    const pull = V3(0, weep ? (depth === 0 ? 0.25 : -0.45) : (depth === 0 ? 0.3 : 0.45), 0);
    const path = limbPath(rr, a, dir, len, r0, r0 * 0.5, steps, pull, 1.7);
    if (near || r0 > 0.32) tube(K, 'bark', thin(path, near), segFor(r0, near), { rRef: 0.4 });
    if (depth >= maxD) { tips.push({ p: path[path.length - 1].p, depth }); return; }
    for (let k = 0; k < (depth === 0 ? 4 : 3); k++) {
      const t = 0.3 + 0.7 * (k + rr() * 0.6) / 3.6, at = path[Math.min(path.length - 1, Math.round(t * (path.length - 1)))];
      const az = rr() * 6.28, out = V3(Math.cos(az), 0, Math.sin(az));
      const d2 = dir.clone().multiplyScalar(0.55).add(out.multiplyScalar(0.8)).add(V3(0, (weep ? 0.05 : 0.25) + rr() * 0.3, 0)).normalize();
      grow(at.p, d2, len * (0.55 + rr() * 0.15), at.r * 0.72, depth + 1, ls * 5 + k + 1);
    }
    tips.push({ p: path[path.length - 1].p, depth, end: true });
  };
  const nL = o.limbs || 6, reach = o.reach || 18;
  for (let i = 0; i < nL; i++) {
    const az = (i / nL) * 6.28 + r() * 0.5, el = (o.el ? o.el[0] : 0.4) + r() * (o.el ? o.el[1] : 0.45);
    grow(top.clone().add(V3(0, -r() * 2.5, 0)), V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), reach * (0.85 + r() * 0.3), rT * 0.6, 0, seed * 100 + i);
  }
  const rl = rng(seed * 13 + 5);
  for (const t of tips) {
    if (t.end && t.depth < maxD - 1) continue;
    const R = near ? (t.depth >= 3 ? 2.6 + rl() * 1.0 : 3.4 + rl()) : (t.depth >= 2 ? 4.6 + rl() : 5.6 + rl());
    leafCluster(K, rl, t.p.clone().add(V3(0, weep ? 0 : R * 0.25, 0)), R, 'blossom', near, near ? 11 : 5);
    if (weep && (near ? rl() < 0.85 : rl() < 0.5)) cascade(K, t.p.clone().add(V3(0, -R * 0.2, 0)), (near ? 5 : 7) + rl() * 7, near ? 3.6 : 5.5, rl() * 6.28);
  }
  veins(K, P, o.veins || 8, seed, near);
  if (o.crystals) crystals(K, V3(0, -0.4, 0), near ? o.crystals : Math.ceil(o.crystals / 2), o.crystalSize || 9, seed + 77, near);
  K.snaps.push({ at: [0, 0, 0], facing: [0, 1, 0], kind: 'trunk base (the trunk runs 2 m below the ground)' });
  return finish(K, 'blight', near, seed, {});
}

// ---------------------------------------------------------------- a corrupted dead giant: black, split, glowing cracks, crystals
export function blightSnag(seed = 951, near = true) {
  const K = new Kit('blight_snag'); const r = rng(seed);
  const P = flaredTrunk(K, r, near, 22, 2.4, 1.5, 2.3, 6, [0.08, 0.04], seed);
  const top = P[P.length - 1].p;
  const grow = (a, dir, len, r0, depth, ls) => {
    const rr = rng(ls), broken = depth > 0 && rr() < 0.4, L = broken ? len * (0.35 + rr() * 0.3) : len;
    const path = limbPath(rr, a, dir, L, r0, r0 * (broken ? 0.8 : 0.4), Math.max(3, 7 - depth * 2), V3(0, 0.15, 0), 2.2);
    if (near || r0 > 0.35) tube(K, 'bark', thin(path, near), segFor(r0, near), { rRef: 0.4, capEnd: broken });
    if (broken || depth >= (near ? 3 : 2)) return;
    for (let k = 0; k < 2 + (rr() < 0.5 ? 1 : 0); k++) { const at = path[Math.min(path.length - 1, Math.round((0.5 + 0.5 * rr()) * (path.length - 1)))], az = rr() * 6.28;
      grow(at.p, dir.clone().multiplyScalar(0.5).add(V3(Math.cos(az), 0.25 + rr() * 0.4, Math.sin(az))).normalize(), len * 0.6, at.r * 0.7, depth + 1, ls * 5 + k + 1); }
  };
  for (let i = 0; i < 5; i++) { const az = i * 1.25 + r(), el = 0.3 + r() * 0.5; grow(top.clone().add(V3(0, -r() * 5, 0)), V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), 13 + r() * 6, 0.95, 0, seed * 100 + i); }
  tube(K, 'bark', limbPath(rng(seed + 9), top, V3(0.15, 1, 0.05), 6, P[P.length - 1].r * 0.85, P[P.length - 1].r * 0.6, 2, V3(0, 0, 0), 0.3), near ? 14 : 8, { rRef: 1.2, capEnd: true });
  veins(K, P, 14, seed, near, 1.0);
  crystals(K, V3(2.5, -0.4, 1.5), near ? 9 : 4, 7, seed + 3, near); crystals(K, V3(-3, -0.4, -2), near ? 6 : 3, 5, seed + 4, near);
  return finish(K, 'blightDead', near, seed, {});
}

// ---------------------------------------------------------------- giant mushrooms
// A pale stalk with a skirt, a purple cap with glowing cyan spots, and gills underneath that glow violet.
function shroom(K, base, H, Rc, lean, seed, near) {
  const r = rng(seed), seg = near ? 22 : 9, steps = near ? 14 : 5, P = [];
  for (let k = 0; k <= steps; k++) { const t = k / steps, y = -1 + (H + 1) * t;
    P.push({ p: V3(base.x + lean[0] * y * y / H, base.y + y, base.z + lean[1] * y * y / H), r: Rc * 0.15 * (1 - 0.3 * t) + Rc * 0.12 * Math.exp(-Math.max(0, y) / (H * 0.1)) }); }
  tube(K, 'flesh', P, seg, { capStart: false, prof: (th, i) => 1 + 0.06 * (vnoise(th * 3, i * 0.4, seed) - 0.5) });
  const topP = P[steps].p, ring = P[Math.round(steps * 0.72)];
  // the skirt (annulus) hanging from the stalk
  const skirt = new THREE.CylinderGeometry(ring.r * 1.05, ring.r * 2.3, H * 0.08, seg, 1, true).translate(0, -H * 0.04, 0);
  K.add('flesh', skirt, new THREE.Matrix4().makeTranslation(ring.p.x, ring.p.y, ring.p.z));
  // the cap: a lathe dome with a wavy rim, and the gills as its glowing underside
  const pts = [], n = near ? 16 : 6, thick = Rc * 0.5;
  for (let i = 0; i <= n; i++) { const t = i / n, a = t * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.01, Math.sin(a) * Rc), Math.cos(a) * thick)); }
  pts.push(new THREE.Vector2(Rc * 0.98, -thick * 0.12));
  const cap = new THREE.LatheGeometry(pts.reverse(), near ? 40 : 14), cp = cap.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), z = cp.getZ(i), d = Math.hypot(x, z) / Rc, th = Math.atan2(z, x); cp.setY(i, cp.getY(i) - d * d * Rc * 0.06 * (1 + Math.sin(th * 7 + seed))); }
  K.add('shroomCap', cap, new THREE.Matrix4().makeTranslation(topP.x, topP.y, topP.z));
  // the gills: many thin radial ridges (a ring of rings), glowing faint by the stalk and bright at the rim
  const gl = new THREE.RingGeometry(Rc * 0.12, Rc * 0.97, near ? 72 : 18, near ? 4 : 2).rotateX(Math.PI / 2), gp = gl.attributes.position;
  for (let i = 0; i < gp.count; i++) { const d = Math.hypot(gp.getX(i), gp.getZ(i)) / Rc; gp.setY(i, -thick * 0.1 + (1 - d) * thick * 0.25); }
  K.add('gills', gl, new THREE.Matrix4().makeTranslation(topP.x, topP.y, topP.z));
  // glowing spots on the cap
  for (let k = 0; k < (near ? 26 : 8); k++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.85, x = Math.cos(a) * d * Rc, z = Math.sin(a) * d * Rc;
    const y = Math.cos(Math.asin(Math.min(0.999, d))) * thick - d * d * Rc * 0.06 + 0.05, sp = new THREE.SphereGeometry(Rc * (0.03 + r() * 0.035), near ? 8 : 4, near ? 5 : 3).scale(1, 0.35, 1);
    K.add('glowMush', sp, new THREE.Matrix4().makeTranslation(topP.x + x, topP.y + y, topP.z + z)); }
  return topP;
}
export function giantShroom(seed = 971, near = true, o = {}) {
  const K = new Kit(o.name || 'giant_mushroom');
  const tops = []; for (const [i, s] of (o.caps || [[0, 0, 24, 13, 0.05, 0.02]]).entries()) tops.push({ p: shroom(K, V3(s[0], 0, s[1]), s[2], s[3], [s[4], s[5]], seed + i * 7, near), Rc: s[3] });
  if (o.crystals) crystals(K, V3(o.crystals[0], -0.3, o.crystals[1]), near ? 6 : 3, 5, seed + 50, near);
  K.snaps.push({ at: [0, 0, 0], facing: [0, 1, 0], kind: 'stalk base (stalks run 1 m below the ground)' });
  const B = finish(K, 'blight', near, seed, { collideMat: 'flesh', collideY: 6 });
  // gill colours: dark by the stalk, bright at the rim, every other ridge darker
  const g = B.meshes.gills, gp = g.attributes.position, gc = g.attributes.color;
  for (let t = 0; t < gp.count; t += 3) {
    let cx = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += gp.getX(t + k) / 3; cz += gp.getZ(t + k) / 3; }
    const T = tops.reduce((a, b) => (Math.hypot(cx - a.p.x, cz - a.p.z) < Math.hypot(cx - b.p.x, cz - b.p.z) ? a : b));
    let ang = Math.atan2(cz - T.p.z, cx - T.p.x); if (ang < 0) ang += 2 * Math.PI;
    const stripe = Math.floor(ang / (2 * Math.PI) * (near ? 72 : 18)) % 2 ? 0.55 : 1;
    for (let k = 0; k < 3; k++) { const i = t + k, d = Math.hypot(gp.getX(i) - T.p.x, gp.getZ(i) - T.p.z);
      const v = (0.12 + 0.88 * Math.pow(Math.min(1, d / T.Rc), 1.6)) * stripe; gc.setXYZ(i, v, v, v); }
  }
  return B;
}
// a cluster of crystal spires on its own
export function crystalSpires(seed = 991, near = true) {
  const K = new Kit('blight_crystals'); crystals(K, V3(0, -0.5, 0), near ? 14 : 6, 14, seed, near); crystals(K, V3(4, -0.4, 3), near ? 7 : 3, 6, seed + 1, near);
  return finish(K, 'blight', near, seed, { collideMat: 'crystal', collideY: 12 });
}

// ---------------------------------------------------------------- THE COLOSSUS
// One corrupted giant far bigger than anything else (about 200 m, two and a half times the Heart), standing on a
// mountain of magenta crystal that has burst up out of the ground. Its roots pour down over the crystal and
// into the earth; glowing veins run along them and up the trunk. The tree is the Heart's kind of tree grown three
// times over; the crystal mountain under it is built at its own true size.
const TOP_Y = 44;            // the crystal plateau the tree stands on
function shaft(K, base, dir, L, w, near) {
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize());
  const sides = near ? 6 : 4, body = new THREE.CylinderGeometry(w, w * 1.08, L, sides, 1).translate(0, L / 2, 0);
  const tip = new THREE.ConeGeometry(w, w * 2.6, sides).translate(0, L + w * 1.3, 0);
  const m = new THREE.Matrix4().compose(base, q, V3(1, 1, 1)); K.add('crystal', body, m); K.add('crystal', tip, m);
}
export function colossus(seed = 1001, near = true) {
  const K = new Kit('blight_colossus'); const r = rng(seed);
  // the heaved-up ground under the crystal: a black, cracked mound
  { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(Math.max(0.5, 46 * Math.pow(t, 0.8)), 26 * (1 - t * t) - 3)); }
    const g = new THREE.LatheGeometry(pts, near ? 40 : 16), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.18 * (vnoise(x * 0.08, y * 0.08, z * 0.08) - 0.5); p.setXYZ(i, x * k, y, z * k); }
    K.add('rubble', g); }
  // the crystal: a plateau of great shafts under the tree, a ring thrusting up and out, and shards breaking the ground round it
  for (let k = 0; k < 10; k++) { const a = r() * 6.28, d = r() * 11, L = TOP_Y - 2 + r() * 6, w = 5 + r() * 3.5;
    shaft(K, V3(Math.cos(a) * d, -4, Math.sin(a) * d), V3(Math.cos(a) * 0.12, 1, Math.sin(a) * 0.12), L, w, near); }
  for (let k = 0; k < (near ? 30 : 16); k++) { const a = k / 30 * 6.283 + r() * 0.3, d = 9 + r() * 20, el = (25 + r() * 35) * Math.PI / 180;
    const L = 24 + r() * 34 + (k % 7 === 0 ? 28 : 0), w = 2.6 + r() * 3.4;
    shaft(K, V3(Math.cos(a) * d, -3 + r() * 10, Math.sin(a) * d), V3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), L, w, near); }
  for (let k = 0; k < (near ? 44 : 16); k++) { const a = r() * 6.283, d = 30 + r() * 38, el = (30 + r() * 45) * Math.PI / 180;
    shaft(K, V3(Math.cos(a) * d, -2, Math.sin(a) * d), V3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), 5 + r() * 16, 0.9 + r() * 1.8, near); }
  // the roots: from the foot of the trunk out over the plateau, down the crystal, into the ground
  // like roots over a boulder: they leave the trunk heading out, drop steeply off the plateau, then sprawl along the ground
  for (let k = 0; k < (near ? 16 : 8); k++) {
    const rr = rng(seed * 7 + k), a = k / (near ? 16 : 8) * 6.283 + rr() * 0.25, P = [], reach = 52 + rr() * 16, r0 = 4.2 + rr() * 1.8;
    for (let s = 0; s <= 18; s++) { const t = s / 18, R = 8 + t * reach, y = (TOP_Y + 2) * Math.pow(1 - t, 2) - 3.5 * t;
      const wob = (vnoise(t * 3, k, 3) - 0.5) * 0.22; P.push({ p: V3(Math.cos(a + wob) * R, y + r0 * (1 - t) * 0.6, Math.sin(a + wob) * R), r: r0 * (1 - t * 0.72) }); }
    tube(K, 'bark', near ? P : P.filter((q, i) => i % 2 === 0), near ? 12 : 6, { rRef: 2, capStart: false });
    // a glowing vein along the top of each root
    tube(K, 'glowBlight', P.map((q) => ({ p: q.p.clone().add(V3(0, q.r * 0.92, 0)), r: 0.28 * (1 - 0.6 * P.indexOf(q) / P.length) })), near ? 5 : 3, { capStart: false });
  }
  const B = finish(K, 'blight', near, seed, { collideMat: 'crystal', collideY: TOP_Y + 6 });
  // the mound goes near-black and purple
  if (B.meshes.rubble) { const c = B.meshes.rubble.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 0.3, c.getY(i) * 0.2, c.getZ(i) * 0.36); }
  if (near) for (const mat of ['bark', 'rubble']) if (B.meshes[mat]) B.collide = mergeGeometries([B.collide, collisionShell(B.meshes[mat], TOP_Y + 6)].filter(Boolean));
  // the tree: the Heart's kind of tree, three times over, standing on the plateau
  const T = blightGiant(931, near, { name: 'blight_colossus', weeping: true, limbs: 9, reach: 30, forkH: 12, rBase: 3.4, flare: 1.6, el: [0.4, 0.45], veins: 22 });
  const m = new THREE.Matrix4().compose(V3(0, TOP_Y, 0), new THREE.Quaternion(), V3(3, 3, 3));
  for (const [mat, g] of Object.entries(T.meshes)) { const g2 = g.clone().applyMatrix4(m); B.meshes[mat] = B.meshes[mat] ? mergeGeometries([B.meshes[mat], g2]) : g2; }
  B.tris += T.tris; if (T.collide) B.collide = mergeGeometries([B.collide, T.collide.clone().applyMatrix4(m)].filter(Boolean));
  B.snaps = [{ at: [0, 0, 0], facing: [0, 1, 0], kind: 'centre of the crystal mountain (its shards reach about 70 m out)' }, { at: [0, TOP_Y, 0], facing: [0, 1, 0], kind: 'foot of the trunk, on the crystal plateau' }];
  return B;
}

export const BLIGHT = {
  blight_giant: (n) => blightGiant(901, n, { name: 'blight_giant' }),
  blight_weeping: (n) => blightGiant(911, n, { name: 'blight_weeping', weeping: true, limbs: 6, reach: 20, forkH: 10, el: [0.55, 0.35] }),
  blight_heart: (n) => blightGiant(921, n, { name: 'blight_heart', weeping: true, limbs: 8, reach: 30, forkH: 9, rBase: 3.6, flare: 3.4, el: [0.45, 0.4], veins: 18, crystals: 16, crystalSize: 16, lean: [0.03, 0.02] }),
  blight_snag: (n) => blightSnag(951, n),
  giant_mushroom: (n) => giantShroom(971, n, { name: 'giant_mushroom' }),
  giant_mushroom_cluster: (n) => giantShroom(981, n, { name: 'giant_mushroom_cluster', caps: [[0, 0, 18, 10, 0.06, 0.03], [8.5, 5, 11, 7, 0.3, 0.18], [-7, 4.5, 7, 4.8, -0.35, 0.22]], crystals: [1, -6] }),
  blight_crystals: (n) => crystalSpires(991, n),
  blight_colossus: (n) => colossus(1001, n),
};
export const BLIGHT_PIECES = {};
for (const [k, f] of Object.entries(BLIGHT)) { BLIGHT_PIECES[k] = () => { const B = f(true); B.name = k; return B; }; BLIGHT_PIECES[k + '_far'] = () => { const B = f(false); B.name = k + '_far'; return B; }; }
