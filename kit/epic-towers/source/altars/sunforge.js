// T04 · The Sunforge Spire, pass 2: the dressing of the walk-in tower (bake/sunforge.js holds the stone).
// Outside: the great fire burning in a copper basket carried on four copper legs over the roof, the slowly turning
// crown of copper sun-rays round it, floating rune stones orbiting the fire, copper fins on the buttresses, glazed
// windows lit from inside, the copper-bound front door standing ajar, braziers up the outside stair, chains, banners,
// glowing purple foxglove round the door, in window boxes and climbing the butte, raw turquoise, talus and agaves.
// Inside, floor by floor: the Sunforge (a great hearth, a crucible of sun-fire, anvil, bellows, quench trough,
// a bubbling cauldron, tool racks), the library of sun-scrolls (shelves, reading desk, floating books and candles,
// a star map), the bedchamber (bed, chest, washstand, the phoenix familiar's perch), the star room (a turning
// orrery round a little sun, star charts, a brass telescope, a scrying bowl of fire), and the roof under the fire.
// Timber floors show their joists and beams; wisps drift through every room; rune stones float in every room.
import { KIT, V3, THREE, tube, lathe, ell, warp, TAU, DEG, metalFn, mix, n3, sst, pick, WAX, BRASS, candleCluster, dishCandle } from '../dress/common.js';
const { sin, cos, PI, hypot, abs, max, min, pow, atan2, floor, sqrt } = Math;


const COPPER = v => mix('#4a1a0a', '#e0844a', 0.5 + 0.3 * sin(v.y * 9 + v.x * 5) * 0.5 + 0.3 * n3(v.x * 6, v.y * 6, v.z * 6));
const verdi = (v, k = 1) => mix(COPPER(v), '#2e8a74', k * 0.8 * sst(0.3, 0.8, 0.5 + 0.5 * n3(v.x * 3.1, v.y * 1.3, v.z * 3.1) + 0.25 * n3(v.x * 14, v.y * 2, v.z * 14)));
const IRONC = v => mix('#0e0a0a', '#3e302a', 0.4 + 0.3 * n3(v.x * 40, v.y * 40, v.z * 40));
const TURQ = ['#2ab8a8', '#5ae0cc', '#1a8a90'], CLAY = ['#8a3a1c', '#c8703a'];
const C = c => (typeof c === 'string' ? KIT.C(c) : c);
function addM(A, g, col, glow, M, thin = false) { (thin ? A.addThin : A.add).call(A, g, col, glow); g.applyMatrix4(M); return g; }
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, order = 'YXZ') => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, order)), V3(1, 1, 1));
// turn a point about y by k quarter turns (the four faces)
const turn = (p, k) => { const a = k * PI / 2, c = cos(a), s = sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };

// ------------------------------------------------------------------ fire (after the Sun Shrine)
function tongue(A, x, y, z, h, r, lean = [0, 0], ph = 0, hot = 1) {
  const g = lathe([[0.0005, 0], [r * 0.7, h * 0.08], [r, h * 0.22], [r * 0.75, h * 0.5], [r * 0.35, h * 0.78], [0.0005, h]], 10, ph);
  warp(g, v => { const u = v.y / h; v.x += lean[0] * u * u + sin(u * 5 + ph) * r * 0.3 * u; v.z += lean[1] * u * u + cos(u * 4 + ph) * r * 0.3 * u; });
  A.add(g, v => { const u = max(0, v.y / h); return [u < 0.3 ? mix('#fff2c0', '#ffb030', u / 0.3) : mix('#ff8a18', '#c82a08', (u - 0.3) / 0.7), -(1.5 + 0.8 * hot) * (1 - 0.35 * u)]; }, 0, [x, y, z]);
}
function embers(A, x, y, z, r, n = 24, hot = 1, s = 1) {
  for (let k = 0; k < n; k++) {
    const a = A.R() * TAU, d = r * sqrt(A.R()), q = (0.025 + 0.03 * A.R()) * s, hc = A.R();
    A.add(KIT.rock(q, q * 0.7, q * 0.9, k + 7, 2.4, 0.25, 7, 5), v => [hc < 0.25 ? '#1a0c08' : mix('#8a1808', '#ffa030', hc * 0.8 + 0.2 * n3(v.x * 90, v.y * 90, v.z * 90)), hc < 0.25 ? 0 : -(0.8 + 1.2 * hot * hc)], 0, [x + cos(a) * d, y + q * 0.4 + (1 - d / r) * 0.04 * s, z + sin(a) * d], [A.R() * 3, A.R() * 3, 0]);
  }
}
function sparks(A, x, y, z, n, H, spread, s = 1) {
  for (let k = 0; k < n; k++) { const u = pow(A.R(), 0.7), a = A.R() * TAU, d = spread * u * (0.3 + 0.7 * A.R()); A.add(new THREE.OctahedronGeometry((0.008 + 0.012 * (1 - u) * A.R()) * s, 0), mix('#ffe080', '#ff5a10', u), -2.2, [x + cos(a) * d, y + u * H, z + sin(a) * d], [0, 0, 0], [1, 1.8, 1]); }
}
// the great cresset: a riveted copper drum and a basket of curving copper-and-iron ribs, each rib ending in a spike,
// heaped with coals; a roaring fire rising three metres. s scales it (1 = the shrine's brazier)
function cresset(A, x, y, z, s) {
  const S = p => p.map(([r, h]) => [r * s, h * s]);
  A.add(lathe(S([[0.001, 0], [0.5, 0], [0.5, 0.03], [0.44, 0.05], [0.42, 0.2], [0.47, 0.22], [0.47, 0.26], [0.3, 0.28], [0.3, 0.32], [0.001, 0.32]]), 48), v => verdi(v, 0.6), -0.1, [x, y, z]);
  for (const yy of [0.075, 0.175]) A.add(new THREE.TorusGeometry(0.44 * s, 0.016 * s, 5, 56), COPPER, -0.2, [x, y + yy * s, z], [PI / 2, 0, 0]);
  for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; for (const yy of [0.075, 0.175]) A.add(new THREE.IcosahedronGeometry(0.016 * s, 0), '#e8a060', -0.15, [x + cos(a) * 0.455 * s, y + yy * s, z + sin(a) * 0.455 * s]); }
  const yb = y + 0.3 * s, rb = 0.3 * s, rt = 0.66 * s, ht = 0.62 * s, nr = 20;
  for (let k = 0; k < nr; k++) {
    const a = k / nr * TAU, pts = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10, r = rb + (rt - rb) * sin(u * PI / 2) - 0.06 * s * sst(0.75, 1, u), h = ht * (0.15 + 0.85 * u) + 0.16 * s * sst(0.8, 1, u); pts.push(V3(x + cos(a) * r, yb + h * (i ? 1 : 0), z + sin(a) * r)); }
    A.add(tube(pts, u => 0.028 * s * (1 - 0.75 * sst(0.85, 1, u)), 20, 4), k % 2 ? IRONC : COPPER, 0);
  }
  A.add(new THREE.TorusGeometry(0.43 * s, 0.022 * s, 5, 56), IRONC, 0, [x, yb + 0.16 * s, z], [PI / 2, 0, 0], [1, 1, 1.6]);
  A.add(lathe(S([[0.612, 0], [0.64, 0], [0.652, 0.1], [0.624, 0.1], [0.612, 0]]), 72), v => verdi(v, 0.4), -0.1, [x, yb + ht * 0.78, z]);
  for (let k = 0; k < 32; k++) { const a = k / 32 * TAU; A.add(new THREE.IcosahedronGeometry(0.016 * s, 0), '#e8a060', -0.15, [x + cos(a) * 0.655 * s, yb + ht * 0.78 + 0.05 * s, z + sin(a) * 0.655 * s]); }
  A.add(lathe(S([[0.001, 0], [0.3, 0], [0.42, 0.12], [0.4, 0.13], [0.001, 0.06]]), 40), IRONC, 0, [x, yb, z]);
  A.add(lathe(S([[0.3, 0.02], [0.4, 0.12], [0.56, 0.36], [0.46, 0.48], [0.2, 0.56], [0.001, 0.6]]), 48), v => [mix('#5a0e04', '#ffa030', 0.45 + 0.55 * n3(v.x * 12, v.y * 12, v.z * 12)), -1.6], 0, [x, yb, z]);
  embers(A, x, yb + 0.48 * s, z, 0.45 * s, 60, 1.1, s);
  const yf = yb + 0.5 * s;
  tongue(A, x, yf, z, 4.4, 0.62, [0.1, -0.05], 0.3, 1.5);
  tongue(A, x + 0.2, yf, z + 0.08, 3.4, 0.46, [-0.2, 0.08], 2.2, 1.4);
  tongue(A, x - 0.24, yf, z - 0.06, 3.6, 0.44, [0.16, 0.04], 4.1, 1.4);
  tongue(A, x + 0.05, yf, z - 0.25, 3.0, 0.4, [0.0, 0.2], 5.3, 1.4);
  for (let k = 0; k < 18; k++) { const a = k / 18 * TAU + A.R() * 0.4, d = 0.35 + 0.4 * A.R(), h = 1.2 + 1.5 * A.R(); tongue(A, x + cos(a) * d, yf - 0.06, z + sin(a) * d, h, 0.18 + 0.12 * A.R(), [cos(a) * 0.25, sin(a) * 0.25], k * 1.7, 0.9); }
  sparks(A, x, yf + 1.2, z, 220, 5.5, 2.2, 2);
  A.smokes.push(KIT.smokeGeo(x + 0.1, yf + 3.0, z, A.R, 5.5, 0.32), KIT.smokeGeo(x - 0.2, yf + 2.6, z + 0.1, A.R, 4.5, 0.24));
  for (let k = 0; k < 6; k++) A.flames.push(KIT.flameGeo(x + cos(k) * 0.3, yf + 0.5, z + sin(k) * 0.3, 0.02));
}
// a copper brazier on three legs: a fluted bowl with a rolled rim, coals, a fire. h: height of the bowl's rim
function brazier(A, x, y, z, s = 1, h = 0.7) {
  const rb = 0.17 * s, top = y + h;
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.4, p0 = V3(x + cos(a) * rb * 1.5, y, z + sin(a) * rb * 1.5), p1 = V3(x + cos(a) * rb * 1.1, y + h * 0.5, z + sin(a) * rb * 1.1), p2 = V3(x + cos(a) * rb * 0.7, top - 0.08 * s, z + sin(a) * rb * 0.7);
    A.add(tube([p0, p1, p2], 0.014 * s, 8, 4), IRONC, 0); A.add(new THREE.SphereGeometry(0.022 * s, 6, 4), COPPER, -0.1, [p0.x, y + 0.015, p0.z]); }
  A.add(new THREE.TorusGeometry(rb * 0.85, 0.01 * s, 4, 18), IRONC, 0, [x, y + h * 0.45, z], [PI / 2, 0, 0]);
  const bowl = lathe([[0.001, -0.1 * s], [0.08 * s, -0.095 * s], [0.16 * s, -0.04 * s], [rb, 0.01 * s], [rb + 0.02 * s, 0.022 * s], [rb - 0.01 * s, 0.02 * s], [0.12 * s, -0.03 * s], [0.001, -0.06 * s]], 20);
  warp(bowl, v => { const a = atan2(v.z, v.x), k = 1 + 0.05 * sst(-0.08 * s, 0, v.y) * cos(a * 10); v.x *= k; v.z *= k; });
  A.add(bowl, v => verdi(v, 0.35), -0.15, [x, top, z]);
  embers(A, x, top - 0.02 * s, z, rb * 0.8, 9, 1.1, s * 0.9);
  tongue(A, x, top, z, 0.42 * s, 0.075 * s, [0.02, -0.01], x + z, 1.1);
  tongue(A, x + 0.05 * s, top, z + 0.03 * s, 0.3 * s, 0.05 * s, [-0.03, 0.02], x * 3 + z, 1.0);
  tongue(A, x - 0.05 * s, top, z - 0.02 * s, 0.33 * s, 0.05 * s, [0.03, 0.02], x + z * 3, 1.0);
  sparks(A, x, top + 0.2 * s, z, 14, 0.9 * s, 0.2 * s, s);
  A.flames.push(KIT.flameGeo(x, top + 0.05, z, 0.02), KIT.flameGeo(x, top + 0.05, z, 0.02));
}
// ------------------------------------------------------------------ copper work
// a copper fin bolted to a buttress's outer edge, in the diagonal plane: root along the buttress from y0 up, curving
// out to `out` and up to a spike `spike` above y1; rivets along the root, a turquoise boss
function fin(A, cx, cz, ang, y0, y1, out, spike) {
  // a stepped blade (the tower's own outline), narrowing in three steps to a long spike above the terrace
  const H = y1 - y0, sh = new THREE.Shape();
  const P = [[out * 0.45, 0], [out, 0.45], [out, H * 0.34], [out * 0.78, H * 0.38], [out * 0.78, H * 0.64], [out * 0.56, H * 0.68], [out * 0.56, H * 0.9], [out * 0.34, H * 0.94], [0.05, H + spike], [0, H + spike * 0.5]];
  sh.moveTo(0, 0); for (const [a, b] of P) sh.lineTo(a, b); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, -0.02);
  const M = M4(cx, y0, cz, 0, ang, 0);
  addM(A, g, v => [verdi(v, 1.0), -0.05], 0, M);
  // a raised edge strip along the outer steps, rivets along the root, turquoise bosses
  addM(A, tube(P.slice(1, 9).map(([a, b]) => V3(a - 0.025, b, 0)), 0.016, 40, 4), COPPER, -0.1, M);
  for (let k = 0; k < 10; k++) { const yy = 0.3 + k * (H - 0.4) / 9; for (const zz of [-0.035, 0.035]) addM(A, new THREE.IcosahedronGeometry(0.016, 0), '#e09060', -0.08, M.clone().multiply(new THREE.Matrix4().makeTranslation(0.06, yy, zz))); }
  for (const [u, v] of [[0.6, 0.2], [0.42, 0.52], [0.3, 0.8]]) for (const zz of [-0.04, 0.04]) addM(A, new THREE.IcosahedronGeometry(0.055, 1), v2 => [mix(TURQ[1], '#1a3a30', 0.4 * sst(0.4, 0.6, abs(n3(v2.x * 90, v2.y * 90, v2.z * 90)))), -0.7], 0, M.clone().multiply(new THREE.Matrix4().makeTranslation(out * u, H * v, zz)));
}
// a ray of the crown: a long tapering copper blade (straight, or wavy like a flame), facing outward. In the ray's own
// frame: up its length (y), across (x), thickness (z)
function rayBlade(L, W, wavy) {
  const sh = new THREE.Shape(), N = 18, side = [];
  for (let i = 0; i <= N; i++) { const u = i / N, w = W * (1 - u) * (1 - 0.15 * u) * (u < 0.06 ? 0.6 + u / 0.06 * 0.4 : 1), c = wavy ? W * 0.55 * sin(u * PI * 3.2) * (1 - u) : 0; side.push([c, u * L, w / 2]); }
  sh.moveTo(side[0][0] - side[0][2], 0); for (const [c, y, w] of side) sh.lineTo(c - w, y); for (let i = N; i >= 0; i--) { const [c, y, w] = side[i]; sh.lineTo(c + w, y); } sh.closePath();
  return new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, -0.025);
}
// a chain of links along the points pts (a swag or a drop): torus links, every other one turned a quarter
function chain(A, pts, link = 0.1, r = 0.012) {
  let acc = 0, k = 0; const q = new THREE.Quaternion(), X = V3(1, 0, 0);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = b.clone().sub(a), L = d.length(); d.normalize();
    while (acc < L) {
      const p = a.clone().addScaledVector(d, acc + link * 0.5);
      q.setFromUnitVectors(X, d); const roll = new THREE.Quaternion().setFromAxisAngle(d, k % 2 ? PI / 2 : 0);
      const M = new THREE.Matrix4().compose(p, roll.multiply(q), V3(1, 1, 1));
      addM(A, new THREE.TorusGeometry(link * 0.42, r, 3, 8).scale(1.25, 0.7, 1), COPPER, -0.08, M);
      acc += link; k++;
    }
    acc -= L;
  }
}
const sag = (a, b, s, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = a.clone().lerp(b, t); p.y -= s * 4 * t * (1 - t); return p; });
// a hanging fire-basket: a cage of copper ribs with a fire, on a chain
function fireBasket(A, x, y, z, s = 1) {
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, pts = []; for (let i = 0; i <= 6; i++) { const u = i / 6, r = 0.16 * s * sin(u * PI) + 0.03 * s; pts.push(V3(x + cos(a) * r, y - u * 0.36 * s, z + sin(a) * r)); } A.add(tube(pts, 0.009 * s, 12, 3), COPPER, -0.1); }
  A.add(new THREE.TorusGeometry(0.06 * s, 0.01 * s, 4, 12), COPPER, -0.1, [x, y, z], [PI / 2, 0, 0]);
  A.add(new THREE.SphereGeometry(0.11 * s, 10, 6, 0, TAU, PI / 2, PI / 2), v => [mix('#6a1004', '#ffa030', 0.5 + 0.5 * n3(v.x * 40, v.y * 40, v.z * 40)), -1.4], 0, [x, y - 0.2 * s, z]);
  tongue(A, x, y - 0.24 * s, z, 0.32 * s, 0.07 * s, [0, 0], x + z, 1.1); tongue(A, x + 0.04 * s, y - 0.24 * s, z, 0.22 * s, 0.05 * s, [0.02, 0], x * 2, 1);
  A.flames.push(KIT.flameGeo(x, y - 0.15, z, 0.02));
}
// ------------------------------------------------------------------ cloth (after the Sun Shrine's runners)
// a banner lying on a tread and falling over its edge down the battered wall below it. In the face's own frame (x
// along the face, +z outward), then turned by yaw. wall: { y0, y1, hw0, hw1 }
function drape(A, o) {
  const { x, yaw = 0, wall, back = 0.3, drop, w = 0.6, cols = ['#5a0812', '#9a1622'], gold = '#e0b050' } = o, top = wall.y1, edge = wall.hw1;
  const cr = 0.03, L = back + PI / 2 * cr + drop, nu = 18, nv = Math.ceil(L / 0.06), g = new THREE.PlaneGeometry(w, L, nu, nv);
  const pos = g.attributes.position, c = new Float32Array(pos.count * 3), gl = new Float32Array(pos.count), Rm = new THREE.Matrix4().makeRotationY(yaw), v = V3();
  const wz = y => (y < wall.y0 ? wall.hw0 : wall.hw0 + (wall.hw1 - wall.hw0) * (y - wall.y0) / (wall.y1 - wall.y0));
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), t = L / 2 - pos.getY(i), e = abs(px) / (w / 2); let y, z;
    if (t < back) { y = top + 0.008 + 0.003 * sin(px * 31 + t * 9); z = edge - back + t; }
    else if (t < back + PI / 2 * cr) { const a = (t - back) / cr; y = top + 0.008 - cr + cos(a) * cr; z = edge + sin(a) * cr; }
    else { const h = t - back - PI / 2 * cr; y = top + 0.008 - cr - h; z = Math.max(wz(y), edge) * 0 + wz(y) + cr * 0.6 + 0.02 * sin(px * 21 + 1) * sst(0, 0.4, h / drop) * sst(0.4, 1, e) + 0.05 * sst(0.5, 1, h / drop) * (0.5 + 0.5 * sin(px * 9 + h)); }
    const hem = t > L - 0.001 ? -0.14 * (1 - abs(px) / (w / 2)) : 0;   // a pointed hem
    v.set(x + px, y + hem, z).applyMatrix4(Rm); pos.setXYZ(i, v.x, v.y, v.z);
    // a gold border, a thin flame line inside it, and down the middle gold suns (a ring with rays) on deep red
    const ty = t - back, lx = abs(px), cy = ((ty / 0.9) % 1 + 1) % 1 * 0.9 - 0.45, rr = hypot(px, cy);
    let k = mix(cols[0], cols[1], 0.5 + 0.2 * sin(px * 60 + t * 30) + 0.25 * n3(px * 9, t * 9, 1)), gg = 0;
    if (e > 0.92) k = C('#3a0408');
    else if (e > 0.8) { k = C(gold); gg = 0.2; }
    else if (e > 0.72) k = C('#d8401e');
    else if (ty > 0.1) {
      const an = atan2(px, cy), ray = abs(sin(an * 6)) > 0.75 && rr < w * 0.3 && rr > w * 0.19;
      if (abs(rr - w * 0.14) < w * 0.025 || ray) { k = C(gold); gg = 0.2; } else if (rr < w * 0.09) { k = C('#f07a28'); gg = 0.15; }
      else if (abs(cy) > 0.4 && lx < w * 0.25) { k = C(gold); gg = 0.1; }
    }
    c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; gl[i] = gg;
  }
  g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('glow', new THREE.BufferAttribute(gl, 1)); A.thin.push(g);
  // a gold tassel at the point
  const yH = top + 0.008 - cr - drop - 0.14, zH = wz(yH) + cr * 0.6 + 0.05;
  const p = V3(x, yH, zH).applyMatrix4(Rm); A.add(new THREE.ConeGeometry(0.035, 0.16, 6), gold, 0.15, [p.x, p.y - 0.08, p.z], [PI, 0, 0]);
}
// a woven rug lying on a floor at y: stepped diamonds and zigzag bands in red, ochre, black and turquoise, fringed
function rug(A, x, y, z, w, d, yaw = 0, seed = 1) {
  const g = new THREE.PlaneGeometry(w, d, Math.ceil(w / 0.03), Math.ceil(d / 0.03)).rotateX(-PI / 2);
  warp(g, v => { v.y = 0.008 + 0.006 * n3(v.x * 3 + seed, 0, v.z * 3) * sst(0.1, 0.4, abs(v.x) / w + abs(v.z) / d); });
  A.addThin(g, v => {
    const u = abs(v.x) / (w / 2), q = abs(v.z) / (d / 2);
    if (u > 0.92 || q > 0.94) return '#2a0a08';
    if (u > 0.84 || q > 0.88) return '#d89040';
    const zz = ((v.x * 7 + seed) % 1 + 1) % 1, band = abs(q - 0.7) < 0.08 && abs(((v.x * 6) % 1 + 1) % 1 - 0.5) * 2 > (q - 0.62) / 0.16;
    if (band) return '#1a1010';
    const m = abs(v.x) / (w * 0.3) + abs(v.z) / (d * 0.3), st = floor(m * 4) % 2;
    if (m < 1.1) return [st ? '#e8b050' : '#2ab0a0', 0.05][0];
    void zz; return mix('#8a1418', '#b02a1c', 0.5 + 0.3 * n3(v.x * 20, 0, v.z * 20));
  }, 0, [x, y, z], [0, yaw, 0]);
  for (let k = 0; k < Math.floor(w / 0.05); k++) for (const sd of [-1, 1]) { const px = -w / 2 + (k + 0.5) * 0.05, a = V3(px - 0.008, 0.01, sd * d / 2), b = V3(px + 0.008, 0.01, sd * d / 2), c = V3(px, 0.008, sd * (d / 2 + 0.07)); for (const p of [a, b, c]) p.applyAxisAngle(V3(0, 1, 0), yaw).add(V3(x, y, z)); A.soup.tri(a, b, c, '#e8d0a0', 0); }
}
// ------------------------------------------------------------------ small things
function turquoise(A, x, y, z, n = 7, s = 1) {
  for (let k = 0; k < n; k++) { const a = A.R() * TAU, d = 0.08 * s * sqrt(A.R()), r = (0.022 + 0.022 * A.R()) * s; A.add(warp(new THREE.IcosahedronGeometry(r, 1), v => { v.y *= 0.7; v.x *= 1 + 0.25 * n3(v.x * 90, v.y * 90, 1); }), v => [mix(pick(A, TURQ), '#1e2a22', 0.55 * sst(0.45, 0.6, abs(n3(v.x * 160, v.y * 160, v.z * 160)))), -0.4], 0, [x + cos(a) * d, y + r * 0.55 + (k > n / 2 ? r * 0.7 : 0), z + sin(a) * d], [A.R() * 3, A.R() * 3, 0]); }
}
// a cluster of raw turquoise crystals growing from a lump of red rock: six-sided points glowing teal at their tips
function crystals(A, x, y, z, s = 1, n = 7) {
  A.add(KIT.rock(0.22 * s, 0.12 * s, 0.2 * s, x * 3 + z, 2.6, 0.22), v => mix('#3a0e0a', '#9a3a26', 0.4 + 0.3 * n3(v.x * 8, v.y * 8, v.z * 8)), 0, [x, y + 0.04 * s, z]);
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU + A.R(), tilt = 0.15 + 0.55 * A.R() * (k ? 1 : 0.2), L = (0.25 + 0.35 * A.R()) * s * (k ? 1 : 1.5), r = (0.035 + 0.025 * A.R()) * s * (k ? 1 : 1.4);
    const g = lathe([[r, 0], [r, L * 0.78], [0.002, L]], 6);
    A.add(g, v => [mix('#1a6a70', '#7af0dc', sst(0.1, 1, v.y / L)), -(0.3 + 1.1 * sst(0.4, 1, v.y / L))], 0, [x + cos(a) * 0.06 * s, y + 0.06 * s, z + sin(a) * 0.06 * s], [sin(a) * tilt, 0, -cos(a) * tilt]);
  }
}
function paintedPot(A, x, y, z, s = 1, kind = 0) {
  const prof = (kind ? [[0.001, 0], [0.07, 0.004], [0.14, 0.06], [0.16, 0.13], [0.13, 0.2], [0.09, 0.23], [0.1, 0.26], [0.085, 0.262], [0.075, 0.22], [0.001, 0.2]] : [[0.001, 0], [0.06, 0.003], [0.15, 0.08], [0.17, 0.16], [0.14, 0.26], [0.08, 0.31], [0.085, 0.34], [0.07, 0.342], [0.065, 0.3], [0.001, 0.28]]).map(([r, h]) => [r * s, h * s]);
  const H = prof[prof.length - 4][1], ph = A.R() * 6, DK = '#2a120a', OC = '#dc9c50';
  A.add(lathe(prof, 28), v => {
    const u = v.y / H, a = atan2(v.x, v.z) + ph, clay = mix('#8a3816', '#d0743a', 0.45 + 0.35 * n3(v.x * 40, v.y * 40, v.z * 40));
    if (u > 0.92 || u < 0.08) return '#6a2810';
    if (abs(u - 0.36) < 0.015 || abs(u - 0.68) < 0.015) return OC;
    if (u > 0.37 && u < 0.67) { const fr = ((a / TAU * (kind ? 7 : 9)) % 1 + 1) % 1, uu = (u - 0.37) / 0.3, tri = fr < 0.5 ? fr * 2 : 2 - fr * 2; if (abs(uu - tri) < 0.1) return OC; return DK; }
    return clay;
  }, 0, [x, y, z]);
}
// an agave: a rosette of stiff grey-green leaves with dark tips
function agave(A, x, y, z, s = 1) {
  const n = 16;
  for (let k = 0; k < n; k++) {
    const a = k * 2.4, tilt = 0.25 + 0.9 * (k / n), L = (0.55 - 0.2 * (k / n)) * s, g = new THREE.ConeGeometry(0.06 * s, L, 4).translate(0, L / 2, 0).scale(1, 1, 0.35);
    A.add(g, v => mix('#3a5a48', '#8aa890', 0.3 + 0.5 * sst(0, L, v.y)) , 0, [x, y, z], [sin(a) * tilt * 0 + tilt, a, 0]);
  }
  void n3;
}
// the lit window: a warm pane in the slot and a copper grille over it, on the face k (quarter turns)

// ------------------------------------------------------------------ pass 2: timber, furniture, magic
const OAK = v => mix('#2a1408', '#7a4a22', 0.42 + 0.28 * n3(v.x * 2.2 + v.z * 2.2, v.y * 26, 1.7) + 0.1 * sin((v.x + v.z) * 40 + v.y * 3));
const OAKD = v => mix('#160a04', '#4a2a12', 0.45 + 0.3 * n3(v.x * 2.2 + v.z * 2.2, v.y * 26, 3.1));
const SAND = v => mix('#3a0e0a', '#b04a30', 0.42 + 0.3 * n3(v.x * 5, v.y * 5, v.z * 5) + 0.1 * sin(v.y * 30));
const IRONK = v => mix('#08080a', '#2e2a2c', 0.4 + 0.4 * n3(v.x * 30, v.y * 30, v.z * 30));
// a box by its bottom centre
const bx = (A, w, h, d, col, x, y, z, ry = 0, glow = 0) => A.add(new THREE.BoxGeometry(w, h, d), col, glow, [x, y + h / 2, z], [0, ry, 0]);
// a box between two points (a beam, a joist, a bar), w wide and h deep, its long axis from a to b
function beam(A, a, b, w, h, col, glow = 0) {
  const d = b.clone().sub(a), L = d.length(), m = a.clone().add(b).multiplyScalar(0.5), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d.normalize());
  const g = new THREE.BoxGeometry(w, h, L); A.add(g, col, glow); g.applyMatrix4(new THREE.Matrix4().compose(m, q, V3(1, 1, 1)));
}
// the parts of the line a-b (in x, z) that stay outside the circle round (cx, cz) of radius R
function outside(ax, az, bx_, bz, cx, cz, R) {
  const dx = bx_ - ax, dz = bz - az, A2 = dx * dx + dz * dz, B = 2 * ((ax - cx) * dx + (az - cz) * dz), C = (ax - cx) ** 2 + (az - cz) ** 2 - R * R, D = B * B - 4 * A2 * C;
  if (D <= 0) return [[0, 1]];
  const t0 = (-B - sqrt(D)) / (2 * A2), t1 = (-B + sqrt(D)) / (2 * A2), out = [];
  if (t0 > 0) out.push([0, min(1, t0)]); if (t1 < 1) out.push([max(0, t1), 1]); return out.filter(([a, b]) => b - a > 0.02);
}
// the timber ceiling's frame under a floor: two oak beams on stone corbels, joists across them, a ring trimmer round
// the stair well. a: the room's half-width, yc: the ceiling, S: the stair (from META)
function framing(A, a, yc, S, beams = 2) {
  const R = S.rh + 0.1, jh = 0.16, bh = 0.3, yj = yc - jh / 2, yb = yc - jh - bh / 2;
  for (let z = -a + 0.28; z < a - 0.1; z += 0.55) for (const [t0, t1] of outside(-a, z, a, z, S.cx, S.cz, R)) beam(A, V3(-a + 2 * a * t0, yj, z), V3(-a + 2 * a * t1, yj, z), 0.09, jh, OAK);
  const xs = beams === 2 ? [a * 0.5, -a * 0.82] : [a * 0.5];
  for (const x of xs) {
    for (const [t0, t1] of outside(x, -a, x, a, S.cx, S.cz, R)) beam(A, V3(x, yb, -a + 2 * a * t0), V3(x, yb, -a + 2 * a * t1), 0.24, bh, OAKD);
    for (const sz of [-1, 1]) if (hypot(x - S.cx, sz * a - S.cz) > R + 0.2) { A.add(KIT.block(0.3, 0.32, 0.36, { bevel: 0.03, seg: 0.1, rough: 0.01, seed: x * 7 + sz }), SAND, 0, [x, yc - jh - bh - 0.16, sz * (a - 0.18)]); A.add(KIT.block(0.26, 0.2, 0.22, { bevel: 0.03, seg: 0.1, rough: 0.01, seed: x * 3 + sz }), SAND, 0, [x, yc - jh - bh - 0.42, sz * (a - 0.11)]); }
  }
  for (let k = 0; k < 16; k++) { const a0 = k / 16 * TAU, a1 = (k + 1) / 16 * TAU; beam(A, V3(S.cx + sin(a0) * R, yj, S.cz + cos(a0) * R), V3(S.cx + sin(a1) * R, yj, S.cz + cos(a1) * R), 0.12, jh * 1.2, OAKD); }
}
// a glowing purple foxglove: a rosette of leaves and n spikes hung with violet bells that glow
function foxglove(A, x, y, z, h = 0.9, n = 3, s = 1) {
  for (let k = 0; k < 5; k++) { const a = k * 2.4 + A.R(), L = (0.22 + 0.1 * A.R()) * s, g = new THREE.ConeGeometry(0.06 * s, L, 4).translate(0, L / 2, 0).scale(1, 1, 0.3).rotateX(1.2 + 0.2 * A.R()).rotateY(a); A.add(g, v => mix('#1e3a1a', '#5a8a3a', 0.3 + 0.5 * n3(v.x * 30, v.y * 30, v.z * 30)), 0, [x, y + 0.02, z]); }
  for (let j = 0; j < n; j++) {
    const a = j / n * TAU + A.R(), lean = 0.05 + 0.08 * A.R(), H = h * s * (0.7 + 0.3 * A.R()), bx0 = x + cos(a) * 0.04 * s, bz0 = z + sin(a) * 0.04 * s;
    const P = u => V3(bx0 + cos(a) * lean * H * u * u, y + H * u, bz0 + sin(a) * lean * H * u * u);
    A.add(tube([P(0), P(0.35), P(0.7), P(1)], 0.007 * s, 8, 4), '#3a5a2a', 0);
    const nb = 9;
    for (let i = 0; i < nb; i++) {
      const u = 0.42 + 0.56 * i / nb, p = P(u), r = 0.018 * s * (1.25 - 0.6 * i / nb), L = r * 2.6, ya = i * 2.1 + a;
      const g = lathe([[0.001, 0], [r * 0.55, L * 0.12], [r, L * 0.7], [r * 1.25, L]], 5).rotateX(PI * 0.72).rotateY(ya);
      A.add(g, v => { const q = v.y; return [mix('#5a1490', '#e2a0ff', 0.4 + 0.4 * sst(-L, 0, q) + 0.2 * n3(v.x * 400, v.y * 400, v.z * 400)), 0.55]; }, 0, [p.x + cos(ya) * 0.012 * s, p.y, p.z + sin(ya) * 0.012 * s]);
    }
    A.add(new THREE.OctahedronGeometry(0.008 * s, 0), '#e8c0ff', 0.9, P(1.0).toArray());
  }
}
// a clay pot of foxglove
function foxPot(A, x, y, z, s = 1, h = 0.8) { paintedPot(A, x, y, z, s * 1.1, (x * 7 + z) % 2 > 1 ? 1 : 0); foxglove(A, x, y + 0.24 * s, z, h, 3, s * 0.8); }
// a floating rune stone: a rough slab of sandstone with a rune cut through both faces, glowing; M places it
const RUNES = [[[0, -1, 0, 1], [0, 0.2, 0.6, 0.8], [0, -0.2, -0.6, 0.3]], [[-0.4, -1, -0.4, 1], [0.4, -1, 0.4, 1], [-0.4, 0, 0.4, 0.5]], [[0, -1, 0, 1], [0, 1, 0.6, 0.4], [0.6, 0.4, 0, -0.2]], [[-0.5, 1, 0.5, -1], [0.5, 1, -0.5, -1], [0, -1, 0, 1]], [[0, -1, 0, 1], [0, 0.6, -0.6, 0.1], [0, 0.6, 0.6, 0.1], [0, -0.3, 0.5, -0.8]], [[-0.5, -1, 0, 1], [0, 1, 0.5, -1], [-0.3, -0.1, 0.3, -0.1]]];
function runeStone(A, M, s = 1, k = 0, glowCol = '#5af0dc') {
  const w = 0.3 * s, h = 0.46 * s, d = 0.14 * s;
  addM(A, KIT.block(w, h, d, { bevel: 0.03 * s, seg: 0.08 * s, rough: 0.02 * s, seed: k + 3 }), v => mix('#3a0e0a', '#c05a3a', 0.4 + 0.3 * n3(v.x * 9, v.y * 9, v.z * 9) + 0.15 * sin(v.y * 60)), 0, M);
  for (const sd of [-1, 1]) for (const [x0, y0, x1, y1] of RUNES[floor(abs(k)) % RUNES.length]) {
    const a = V3(x0 * w * 0.32, y0 * h * 0.34, sd * (d / 2 + 0.003)), b = V3(x1 * w * 0.32, y1 * h * 0.34, sd * (d / 2 + 0.003)), dd = b.clone().sub(a), L = dd.length();
    const g = new THREE.BoxGeometry(0.016 * s, L + 0.012 * s, 0.006).applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dd.normalize()), V3(1, 1, 1)));
    addM(A, g, glowCol, 1.6, M);
  }
}
// a ring of rune stones orbiting a centre (a moving part), each tilted and at its own height
function runeRing(A, c, r, n, s, speed, glowCol, seed = 0) {
  KIT.movingPart(A, c, { axis: 'y', speed }, () => {
    for (let k = 0; k < n; k++) { const a = k / n * TAU + seed, y = c[1] + 0.25 * sin(k * 2.3 + seed) * s * 2; runeStone(A, M4(c[0] + sin(a) * r, y, c[2] + cos(a) * r, 0.25 * sin(k * 1.7), a + PI / 2, 0.2 * cos(k * 1.3)), s, k + seed, glowCol); }
  });
}
// drifting wisps: small bright motes in a slow turning cloud
function wisps(A, c, r, h, n, cols = ['#ffd27a', '#7af0dc', '#e0a0ff'], speed = 0.12) {
  KIT.movingPart(A, c, { axis: 'y', speed }, () => {
    for (let k = 0; k < n; k++) { const a = A.R() * TAU, d = r * sqrt(A.R()), q = 0.012 + 0.016 * A.R(); A.add(new THREE.IcosahedronGeometry(q, 0), pick(A, cols), 2.0, [c[0] + sin(a) * d, c[1] + (A.R() - 0.5) * h, c[2] + cos(a) * d]); }
  });
}
// an open book: two page blocks in a shallow V, leather boards, the pages glowing a little
function openBook(A, M, s = 1, col = '#6a1a12', glow = 0.4) {
  for (const sd of [-1, 1]) {
    const R = new THREE.Matrix4().makeRotationZ(sd * 0.18), T0 = new THREE.Matrix4().makeTranslation(sd * 0.075 * s, 0, 0);
    addM(A, new THREE.BoxGeometry(0.15 * s, 0.006 * s, 0.21 * s), col, 0, M.clone().multiply(R).multiply(T0));
    addM(A, new THREE.BoxGeometry(0.14 * s, 0.014 * s, 0.2 * s), v => [mix('#d8c49a', '#fff0c8', 0.5 + 0.3 * sin(v.z * 300)), glow], 0, M.clone().multiply(R).multiply(T0).multiply(new THREE.Matrix4().makeTranslation(0, 0.01 * s, 0)));
  }
}
// a row of books on a shelf from x0 to x1 (along the shelf's own x), at y, depth d; M places the shelf
const BOOKC = ['#5a0e12', '#8a2418', '#1e3a2a', '#14284a', '#5a3a12', '#2a1a2a', '#7a5a2a', '#3a0a1a', '#1a4a4a'];
function books(A, M, x0, x1, y, d, hmax, seed) {
  let x = x0, k = 0;
  while (x < x1 - 0.03) {
    const w = 0.025 + 0.035 * A.R(), h = hmax * (0.6 + 0.4 * A.R()), lean = A.R() < 0.08 ? 0.25 : 0, col = BOOKC[(seed + k++ * 7 + floor(A.R() * 3)) % BOOKC.length];
    if (A.R() < 0.06) { x += 0.06; continue; }
    addM(A, new THREE.BoxGeometry(w, h, d * (0.75 + 0.2 * A.R())), v => mix(col, '#d0a050', abs(v.y - h * 0.3) < 0.006 || abs(v.y - h * 0.7) < 0.006 ? 0.6 : 0), 0, M.clone().multiply(M4(x + w / 2, y + h / 2, 0, 0, 0, lean)));
    x += w + 0.002;
  }
}
// a tall bookcase (its back to the wall, facing +z in its own frame), w wide, h tall, with books
function bookcase(A, M, w, h, d = 0.34, shelves = 6, seed = 1) {
  const P = (g, x, y, z) => addM(A, g, OAKD, 0, M.clone().multiply(M4(x, y, z)));
  P(new THREE.BoxGeometry(w, h, 0.03), 0, h / 2, -d / 2 + 0.015);
  for (const sx of [-1, 1]) P(new THREE.BoxGeometry(0.05, h, d), sx * (w / 2 - 0.025), h / 2, 0);
  P(new THREE.BoxGeometry(w + 0.08, 0.08, d + 0.05), 0, h + 0.04, 0.01);
  for (let i = 0; i < shelves; i++) { const y = 0.08 + i * (h - 0.1) / shelves; P(new THREE.BoxGeometry(w - 0.1, 0.03, d - 0.02), 0, y, 0); if (i < shelves) books(A, M, -w / 2 + 0.06, w / 2 - 0.06, y + 0.015, d - 0.06, (h - 0.1) / shelves - 0.06, seed + i); }
}
// a table: a top on four legs (x by z), its top at h
function table(A, x, y, z, w, d, h, ry = 0, col = OAK) {
  const M = M4(x, y, z, 0, ry, 0);
  addM(A, new THREE.BoxGeometry(w, 0.06, d), col, 0, M.clone().multiply(M4(0, h - 0.03, 0)));
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) addM(A, new THREE.BoxGeometry(0.07, h - 0.06, 0.07), OAKD, 0, M.clone().multiply(M4(sx * (w / 2 - 0.06), (h - 0.06) / 2, sz * (d / 2 - 0.06))));
  addM(A, new THREE.BoxGeometry(w - 0.14, 0.05, 0.04), OAKD, 0, M.clone().multiply(M4(0, 0.18, d / 2 - 0.06)));
  addM(A, new THREE.BoxGeometry(w - 0.14, 0.05, 0.04), OAKD, 0, M.clone().multiply(M4(0, 0.18, -d / 2 + 0.06)));
}
function chair(A, x, y, z, ry = 0) {
  const M = M4(x, y, z, 0, ry, 0);
  addM(A, new THREE.BoxGeometry(0.46, 0.05, 0.44), OAK, 0, M.clone().multiply(M4(0, 0.46, 0)));
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) addM(A, new THREE.BoxGeometry(0.05, 0.46, 0.05), OAKD, 0, M.clone().multiply(M4(sx * 0.19, 0.23, sz * 0.18)));
  for (const sx of [-1, 1]) addM(A, new THREE.BoxGeometry(0.05, 0.62, 0.05), OAKD, 0, M.clone().multiply(M4(sx * 0.19, 0.78, -0.18)));
  addM(A, new THREE.BoxGeometry(0.42, 0.3, 0.03), v => mix('#6a1418', '#b03020', 0.5 + 0.3 * n3(v.x * 30, v.y * 30, 1)), 0, M.clone().multiply(M4(0, 0.86, -0.18)));
  addM(A, new THREE.BoxGeometry(0.42, 0.05, 0.4), v => mix('#6a1418', '#b03020', 0.5 + 0.3 * n3(v.x * 30, 1, v.z * 30)), 0, M.clone().multiply(M4(0, 0.5, 0.01)));
}
// a window's dressing: a copper lattice (open, so you see out) and a glowing amber fanlight of glass under a copper
// sun tracery in the round head; set in the wall's middle. w from META.openings
function windowDress(A, w, box = false) {
  const zm = (w.a + (w.z0 + w.z1) / 2) / 2, ys = w.yt - w.ww, M = M4(0, 0, 0, 0, w.k * PI / 2, 0).multiply(M4(w.x, 0, zm));
  const sh = new THREE.Shape(); sh.absarc(0, 0, w.ww * 0.98, 0, PI, false); sh.lineTo(w.ww * 0.98, 0);
  addM(A, new THREE.ShapeGeometry(sh, 10), v => [mix('#ff8a20', '#ffe090', 0.3 + 0.5 * sst(0, w.ww, hypot(v.x, v.y)) * 0 + 0.4 * n3(v.x * 30, v.y * 30, 1)), 1.3], 0, M.clone().multiply(M4(0, ys, 0)), true);
  for (let k = 0; k <= 6; k++) { const a = k / 6 * PI; addM(A, tube([V3(0, ys, 0.02), V3(cos(a) * w.ww * 0.95, ys + sin(a) * w.ww * 0.95, 0.02)], 0.009, 2, 4), COPPER, -0.1, M); }
  addM(A, new THREE.TorusGeometry(w.ww * 0.35, 0.012, 4, 16, PI), COPPER, -0.1, M.clone().multiply(M4(0, ys, 0.02)));
  addM(A, new THREE.BoxGeometry(w.ww * 2, 0.03, 0.03), COPPER, -0.1, M.clone().multiply(M4(0, ys, 0.02)));
  // the lattice: diamonds of thin copper came
  const H = ys - w.yb, n = Math.max(2, Math.round(H / 0.32));
  for (let i = -n; i <= n; i++) for (const sg of [-1, 1]) {
    const pts = []; for (let j = 0; j <= 8; j++) { const t = j / 8, y = w.yb + t * H, x = sg * ((y - w.yb) / H * H * 0.5 - i * 0.16) ; if (abs(x) <= w.ww) pts.push(V3(x, y, 0)); }
    if (pts.length > 1) addM(A, tube(pts, 0.006, pts.length * 2, 3), COPPER, -0.05, M);
  }
  for (const sx of [-1, 1]) addM(A, new THREE.BoxGeometry(0.03, H, 0.04), COPPER, -0.1, M.clone().multiply(M4(sx * w.ww, w.yb + H / 2, 0)));
  if (box) {   // a window box of foxglove on the outside sill
    const zo = w.z0 + 0.18, Mo = M4(0, 0, 0, 0, w.k * PI / 2, 0).multiply(M4(w.x, 0, zo));
    addM(A, new THREE.BoxGeometry(w.ww * 2 + 0.3, 0.22, 0.3), OAKD, 0, Mo.clone().multiply(M4(0, w.yb - 0.14, 0)));
    for (const sx of [-0.5, 0.5]) { const p = V3(sx * w.ww, w.yb - 0.03, 0).applyMatrix4(Mo); foxglove(A, p.x, p.y, p.z, 0.55, 2, 0.7); }
  }
}
// a door leaf of oak planks with copper straps, studs and a sun boss; hinge at the origin, the leaf along +x (w wide, h
// tall to its square top), M places and swings it
function leaf(A, M, w, h, sun = true) {
  addM(A, new THREE.BoxGeometry(w, h, 0.08), v => { const pl = abs(((v.x / 0.15) % 1 + 1) % 1 - 0.5) > 0.46; return mix('#1e0c06', '#5a2c14', pl ? 0.05 : 0.35 + 0.3 * n3(v.x * 30, v.y * 3, 1) + 0.15 * sin(v.y * 90 + v.x * 20)); }, 0, M.clone().multiply(M4(w / 2, h / 2, 0)));
  for (const yy of [0.3, h * 0.5, h - 0.3]) { addM(A, new THREE.BoxGeometry(w - 0.06, 0.07, 0.1), v => verdi(v, 0.5), -0.1, M.clone().multiply(M4(w / 2, yy, 0))); for (let k = 0; k < 6; k++) for (const sz of [-1, 1]) addM(A, new THREE.SphereGeometry(0.018, 6, 4), '#f0b070', -0.1, M.clone().multiply(M4(0.08 + k * (w - 0.16) / 5, yy, sz * 0.055))); }
  if (sun) for (const sz of [-1, 1]) { addM(A, new THREE.CylinderGeometry(0.12, 0.12, 0.02, 20).rotateX(PI / 2), COPPER, -0.15, M.clone().multiply(M4(w - 0.3, h * 0.55, sz * 0.05))); addM(A, new THREE.TorusGeometry(0.075, 0.012, 5, 16), '#f0a060', -0.15, M.clone().multiply(M4(w - 0.3, h * 0.55 - 0.12, sz * 0.065))); }
}
// a log stump, a barrel, a coil of rope (small furniture)
function barrel(A, x, y, z, s = 1) { A.add(lathe([[0.001, 0], [0.22, 0], [0.26, 0.15], [0.27, 0.3], [0.26, 0.45], [0.22, 0.6], [0.001, 0.6]].map(([r, h]) => [r * s, h * s]), 16), OAK, 0, [x, y, z]); for (const h of [0.08, 0.52]) A.add(new THREE.TorusGeometry(0.235 * s, 0.012, 4, 20), IRONC, 0, [x, y + h * s, z], [PI / 2, 0, 0]); }

// ------------------------------------------------------------------ the rooms
const GLASS = ['#7af0dc', '#e0a0ff', '#ffd27a', '#ff7a4a', '#9ad0ff'];
function bottle(A, x, y, z, s = 1, col = '#7af0dc') {
  const k = A.R() < 0.5;
  const prof = (k ? [[0.001, 0], [0.04, 0], [0.045, 0.06], [0.015, 0.1], [0.012, 0.14], [0.016, 0.15], [0.001, 0.15]] : [[0.001, 0], [0.03, 0], [0.034, 0.12], [0.012, 0.15], [0.012, 0.18], [0.015, 0.19], [0.001, 0.19]]).map(([r, h]) => [r * s, h * s]);
  A.add(lathe(prof, 10), v => [mix(col, '#ffffff', 0.15 * sst(0.1 * s, 0.15 * s, v.y)), v.y < 0.09 * s ? 1.0 : 0.25], 0, [x, y, z]);
  A.add(new THREE.CylinderGeometry(0.011 * s, 0.009 * s, 0.025 * s, 6), '#6a4020', 0, [x, y + (k ? 0.16 : 0.2) * s, z]);
}
// a bundle of drying herbs hanging from a beam (some glow faintly)
function herbs(A, x, y, z, glow = false) {
  A.add(tube([V3(x, y, z), V3(x, y - 0.18, z)], 0.004, 2, 3), '#8a6a40', 0);
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, L = 0.22 + 0.1 * A.R(), g = new THREE.ConeGeometry(0.025, L, 4).translate(0, -L / 2, 0).rotateX(0.25 * cos(a)).rotateZ(0.25 * sin(a));
    A.add(g, v => glow ? [mix('#4a8a3a', '#c0ff9a', 0.5 + 0.4 * n3(v.x * 50, v.y * 50, v.z * 50)), 0.35] : mix('#4a5a2a', '#8a9a5a', 0.5 + 0.4 * n3(v.x * 50, v.y * 50, v.z * 50)), 0, [x, y - 0.17, z]); }
}
function anvil(A, x, y, z, ry) {
  const M = M4(x, y, z, 0, ry, 0);
  addM(A, lathe([[0.001, 0], [0.3, 0], [0.28, 0.08], [0.25, 0.5], [0.27, 0.56], [0.001, 0.56]], 12), v => mix('#2a1608', '#6a4422', 0.4 + 0.3 * n3(v.x * 20, v.y * 3, v.z * 20)), 0, M);
  const I = v => mix('#0c0c10', '#4a4852', 0.35 + 0.35 * n3(v.x * 40, v.y * 40, v.z * 40) + 0.2 * sst(0.85, 0.9, v.y));
  addM(A, new THREE.BoxGeometry(0.3, 0.1, 0.22), I, 0, M.clone().multiply(M4(0, 0.61, 0)));
  addM(A, new THREE.BoxGeometry(0.16, 0.16, 0.14), I, 0, M.clone().multiply(M4(0, 0.74, 0)));
  addM(A, new THREE.BoxGeometry(0.46, 0.09, 0.16), I, 0, M.clone().multiply(M4(0, 0.865, 0)));
  addM(A, new THREE.ConeGeometry(0.06, 0.3, 8).rotateZ(-PI / 2).scale(1, 0.75, 1), I, 0, M.clone().multiply(M4(0.38, 0.87, 0)));
  // a hammer on it and a bar of sun-gold cooling (still glowing at one end)
  addM(A, new THREE.BoxGeometry(0.05, 0.05, 0.32), OAKD, 0, M.clone().multiply(M4(-0.05, 0.93, 0.05, 0, 0.4, 0)));
  addM(A, new THREE.BoxGeometry(0.06, 0.06, 0.12), I, 0, M.clone().multiply(M4(-0.12, 0.94, 0.2, 0, 0.4, 0)));
  addM(A, new THREE.BoxGeometry(0.3, 0.025, 0.04), v => [mix('#a04010', '#ffe080', sst(-0.15, 0.15, v.x)), 1.2 * sst(-0.1, 0.15, v.x)], 0, M.clone().multiply(M4(0.05, 0.925, -0.04, 0, -0.2, 0)));
}
function cauldron(A, x, y, z, s = 1, brew = '#7aff6a') {
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; A.add(tube([V3(x + cos(a) * 0.5 * s, y, z + sin(a) * 0.5 * s), V3(x + cos(a) * 0.38 * s, y + 0.5 * s, z + sin(a) * 0.38 * s), V3(x + cos(a) * 0.3 * s, y + 0.62 * s, z + sin(a) * 0.3 * s)], 0.02 * s, 8, 4), IRONK, 0); }
  // the fire under it
  embers(A, x, y + 0.02, z, 0.22 * s, 14, 1.1, s);
  tongue(A, x, y + 0.05, z, 0.35 * s, 0.1 * s, [0, 0], x + z, 1.1); tongue(A, x + 0.08 * s, y + 0.05, z - 0.05 * s, 0.25 * s, 0.07 * s, [0.03, 0], x * 2 + z, 1);
  A.flames.push(KIT.flameGeo(x, y + 0.2, z, 0.02));
  const yb = y + 0.3 * s;
  A.add(lathe([[0.001, 0], [0.2, 0.01], [0.36, 0.12], [0.42, 0.3], [0.4, 0.46], [0.34, 0.54], [0.37, 0.57], [0.36, 0.6], [0.32, 0.56], [0.36, 0.46], [0.37, 0.3], [0.001, 0.3]].map(([r, h]) => [r * s, h * s]), 24), IRONK, 0, [x, yb, z]);
  // the brew: a glowing surface with bubbles breaking it
  A.add(new THREE.CircleGeometry(0.355 * s, 24).rotateX(-PI / 2), v => [mix(brew, '#ffffff', 0.25 * sst(0.5, 0.9, n3(v.x * 30, 1, v.z * 30))), 1.5], 0, [x, yb + 0.5 * s, z]);
  for (let k = 0; k < 14; k++) { const a = A.R() * TAU, d = 0.28 * s * sqrt(A.R()), r = (0.02 + 0.04 * A.R()) * s; A.add(new THREE.SphereGeometry(r, 8, 5, 0, TAU, 0, PI / 2), v => [mix(brew, '#e0fff0', 0.4), 1.4], 0, [x + cos(a) * d, yb + 0.5 * s, z + sin(a) * d]); }
  for (let k = 0; k < 6; k++) A.add(new THREE.IcosahedronGeometry(0.015 * s, 0), brew, 2, [x + (A.R() - 0.5) * 0.4 * s, yb + (0.7 + A.R() * 0.6) * s, z + (A.R() - 0.5) * 0.4 * s]);
  A.smokes.push(KIT.smokeGeo(x, yb + 0.6 * s, z, A.R, 1.4, 0.2));
  // two handles
  for (const sd of [-1, 1]) A.add(new THREE.TorusGeometry(0.07 * s, 0.012 * s, 4, 10, PI), IRONK, 0, [x + sd * 0.42 * s, yb + 0.48 * s, z], [0, PI / 2, 0]);
}
// a four-poster bed: head at -z in its own frame, w wide, L long
function bed(A, M, w = 1.5, L = 2.1) {
  const P = (g, col, x, y, z, glow = 0) => addM(A, g, col, glow, M.clone().multiply(M4(x, y, z)));
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) P(lathe([[0.001, 0], [0.06, 0], [0.06, 0.1], [0.045, 0.14], [0.05, 0.6], [0.035, 0.7], [0.04, 2.1], [0.06, 2.15], [0.001, 2.2]], 10), OAKD, sx * (w / 2 - 0.05), 0, sz * (L / 2 - 0.05));
  P(new THREE.BoxGeometry(w - 0.08, 0.2, L - 0.08), OAK, 0, 0.35, 0);
  P(new THREE.BoxGeometry(w - 0.12, 0.2, L - 0.12), v => mix('#d8c8a8', '#f0e8d0', 0.5 + 0.3 * n3(v.x * 20, v.y * 20, v.z * 20)), 0, 0.55, 0);
  // the coverlet: deep red with gold suns
  P(new THREE.BoxGeometry(w - 0.06, 0.06, L * 0.66), v => { const u = ((v.x * 3) % 1 + 1) % 1 - 0.5, q = ((v.z * 3) % 1 + 1) % 1 - 0.5, r = hypot(u, q); return r < 0.12 ? '#e0a040' : abs(r - 0.2) < 0.02 ? '#c08030' : mix('#5a0a14', '#902030', 0.5 + 0.3 * n3(v.x * 15, v.y * 15, v.z * 15)); }, 0, 0.66, L * 0.15);
  for (const sx of [-1, 1]) P(ell(0.24, 0.07, 0.15, 12, 8), '#f0e0c0', sx * w * 0.22, 0.72, -L / 2 + 0.28);
  P(new THREE.BoxGeometry(w - 0.1, 0.65, 0.06), v => mix('#2a1206', '#6a3a1a', 0.4 + 0.3 * n3(v.x * 8, v.y * 30, 1)), 0, 0.78, -L / 2 + 0.05);
  P(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 20).rotateX(PI / 2), COPPER, 0, 0.85, -L / 2 + 0.1, -0.1);
  // the canopy rails and a canopy of night-blue cloth sown with stars
  for (const sz of [-1, 1]) P(new THREE.BoxGeometry(w, 0.07, 0.07), OAKD, 0, 2.12, sz * (L / 2 - 0.05));
  for (const sx of [-1, 1]) P(new THREE.BoxGeometry(0.07, 0.07, L), OAKD, sx * (w / 2 - 0.05), 2.12, 0);
  const cl = v => { const h = abs(sin(v.x * 91.3 + v.z * 47.1 + v.y * 13.7) * 4375.5) % 1; return h > 0.985 ? ['#ffe090', 0.9] : mix('#0a0e30', '#2a3470', 0.4 + 0.3 * n3(v.x * 10, v.y * 10, v.z * 10)); };
  const cg = new THREE.PlaneGeometry(w, L, 12, 16).rotateX(-PI / 2); warp(cg, v => { v.y = -0.08 * (1 - (2 * v.x / w) ** 2) * (1 - (2 * v.z / L) ** 2); });
  addM(A, cg, cl, 0, M.clone().multiply(M4(0, 2.14, 0)), true);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const g = new THREE.PlaneGeometry(0.4, 1.9, 6, 12); warp(g, v => { v.z = 0.05 * sin(v.x * 18 + v.y * 2); v.x *= 0.6 + 0.4 * sst(-0.95, 0.9, v.y); }); addM(A, g, cl, 0, M.clone().multiply(M4(sx * (w / 2 - 0.05), 1.15, sz * (L / 2 - 0.25), 0, PI / 2, 0)), true); }
}
// the phoenix familiar on its copper perch
function phoenix(A, x, y, z, ry) {
  A.add(tube([V3(x, y, z), V3(x, y + 1.3, z)], 0.025, 2, 6), COPPER, 0);
  A.add(lathe([[0.001, 0], [0.22, 0], [0.2, 0.04], [0.001, 0.05]], 14), COPPER, 0, [x, y, z]);
  const yp = y + 1.3, M = M4(x, yp, z, 0, ry, 0);
  addM(A, new THREE.BoxGeometry(0.5, 0.03, 0.03), COPPER, 0, M);
  const F = (v, a = 0.4) => [mix('#c02008', '#ffd060', 0.3 + 0.5 * sst(-0.1, 0.25, v.y) + 0.2 * n3(v.x * 40, v.y * 40, v.z * 40)), 1.1 + a];
  addM(A, ell(0.08, 0.13, 0.09, 12, 8), F, 0, M.clone().multiply(M4(0, 0.13, 0, -0.3, 0, 0)));
  addM(A, ell(0.055, 0.06, 0.06, 10, 7), F, 0, M.clone().multiply(M4(0, 0.27, 0.05)));
  addM(A, new THREE.ConeGeometry(0.018, 0.06, 5).rotateX(PI / 2 + 0.4), '#e0a020', 0.4, M.clone().multiply(M4(0, 0.26, 0.12)));
  for (const sd of [-1, 1]) addM(A, new THREE.SphereGeometry(0.012, 6, 4), '#200808', 0, M.clone().multiply(M4(sd * 0.035, 0.29, 0.095)));
  // a crest of flame-feathers, wings half open, a long tail of plumes
  for (let k = 0; k < 5; k++) addM(A, new THREE.ConeGeometry(0.012, 0.12, 4).translate(0, 0.06, 0), F, 0, M.clone().multiply(M4(0, 0.31, 0.02 - k * 0.02, -0.5 - k * 0.15, 0, 0)));
  for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) addM(A, new THREE.ConeGeometry(0.035, 0.32 - k * 0.03, 4).translate(0, 0.16, 0).scale(1, 1, 0.3), F, 0, M.clone().multiply(M4(sd * 0.07, 0.16, -0.02 - k * 0.02, -0.6 - k * 0.08, 0, sd * (1.1 + k * 0.12))));
  for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.12, L = 0.55 + 0.15 * cos(a * 4), P0 = V3(0, 0.05, -0.08), pts = [0, 0.3, 0.6, 1].map(u => V3(sin(a) * L * u, -0.25 * u * L, -0.08 - L * u * 0.9).add(P0)); addM(A, tube(pts, u => 0.012 * (1 - 0.5 * u), 8, 3), F, 0, M); addM(A, new THREE.IcosahedronGeometry(0.02, 0), '#ffe080', 1.8, M.clone().multiply(M4(pts[3].x, pts[3].y, pts[3].z))); }
  for (let k = 0; k < 10; k++) A.add(new THREE.IcosahedronGeometry(0.008 + 0.006 * A.R(), 0), '#ffc060', 2, [x + (A.R() - 0.5) * 0.4, yp + 0.1 + A.R() * 0.6, z + (A.R() - 0.5) * 0.4]);
}
// the orrery: a little sun on a brass column, planets on arms at their own speeds, rings of a tilted armillary
function orrery(A, x, y, z, s = 1) {
  A.add(lathe([[0.001, 0], [0.26, 0], [0.24, 0.05], [0.1, 0.1], [0.06, 0.4], [0.05, 1.2], [0.08, 1.25], [0.001, 1.3]].map(([r, h]) => [r * s, h * s]), 16), BRASS2, 0, [x, y, z]);
  const c = [x, y + 1.55 * s, z];
  A.add(new THREE.IcosahedronGeometry(0.13 * s, 2), v => [mix('#ff9020', '#fff0a0', 0.5 + 0.5 * n3(v.x * 40, v.y * 40, v.z * 40)), 2.2], 0, c);
  A.add(tube([V3(x, y + 1.3 * s, z), V3(x, c[1] - 0.12 * s, z)], 0.012 * s, 2, 4), BRASS2, 0);
  const PL = [[0.28, '#c8a080', 0.035, 0.9], [0.42, '#e0c070', 0.05, 0.55], [0.58, '#4a8ad0', 0.055, 0.35], [0.72, '#c04a2a', 0.045, 0.25], [0.95, '#d8b080', 0.09, 0.12]];
  PL.forEach(([r, col, pr, sp], k) => KIT.movingPart(A, c, { axis: 'y', speed: sp, ph: k * 1.3 }, () => {
    const a = k * 1.9, px = c[0] + sin(a) * r * s, pz = c[2] + cos(a) * r * s, py = c[1] - 0.02 * k * s;
    A.add(tube([V3(c[0], py, c[2]), V3(px, py, pz)], 0.006 * s, 2, 3), BRASS2, 0);
    A.add(tube([V3(px, py, pz), V3(px, py + 0.0, pz)], 0.006, 1, 3), BRASS2, 0);
    A.add(new THREE.IcosahedronGeometry(pr * s, 2), v => [mix(col, '#ffffff', 0.15 * n3(v.x * 90, v.y * 90, v.z * 90)), 0.35], 0, [px, py, pz]);
    if (k === 4) A.add(new THREE.TorusGeometry(pr * 1.7 * s, 0.008 * s, 3, 24), '#f0d8a0', 0.3, [px, py, pz], [PI / 2 + 0.4, 0, 0]);
    if (k === 2) A.add(new THREE.IcosahedronGeometry(0.018 * s, 1), '#e8e8f0', 0.5, [px + 0.1 * s, py + 0.02, pz]);
  }));
  // the armillary rings, turning slowly the other way
  KIT.movingPart(A, c, { axis: 'y', speed: -0.08 }, () => {
    for (const [rx, rz] of [[PI / 2, 0], [PI / 2 + 0.41, 0], [0, 0]]) A.add(new THREE.TorusGeometry(1.08 * s, 0.012 * s, 4, 64), BRASS2, 0.15, c, [rx, 0, rz]);
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; A.add(new THREE.OctahedronGeometry(0.025 * s, 0), '#ffd27a', 1.2, [c[0] + sin(a) * 1.08 * s, c[1], c[2] + cos(a) * 1.08 * s]); }
  });
}
const BRASS2 = v => mix('#5a3a10', '#f0c060', 0.55 + 0.35 * sin(v.y * 40 + v.x * 20));
// a star chart: a sheet of dark paper with gold stars joined in constellations, lying on (or hung from) M
function starChart(A, M, w, h, seed = 1, glow = 0.5) {
  addM(A, new THREE.PlaneGeometry(w, h), v => mix('#141a40', '#26306a', 0.5 + 0.3 * n3(v.x * 6 + seed, v.y * 6, 1)), 0, M, true);
  const pts = []; for (let k = 0; k < 26; k++) pts.push(V3((hash2(seed * 31 + k) - 0.5) * w * 0.86, (hash2(seed * 17 + k * 3) - 0.5) * h * 0.86, 0.004));
  for (const p of pts) addM(A, new THREE.OctahedronGeometry(0.008 + 0.012 * hash2(p.x * 9 + p.y), 0).scale(1, 1, 0.3), '#ffe0a0', glow * 2.5, M.clone().multiply(M4(p.x, p.y, p.z)));
  for (let k = 0; k < 14; k++) { const a = pts[k], b = pts[k + 1 + (k % 3)]; addM(A, tube([a, b], 0.0025, 1, 3), '#d0a050', glow, M); }
  addM(A, new THREE.RingGeometry(min(w, h) * 0.3, min(w, h) * 0.31, 48), '#d0a050', glow, M.clone().multiply(M4(0, 0, 0.003)), true);
}
const hash2 = n => { const h = sin(n * 12.9898 + 78.233) * 43758.5453; return h - floor(h); };
// a glowing sigil on a floor: rings, a star, runes between the rings (a thin sheet, glowing)
function floorSigil(A, x, y, z, R, col = '#ffb040', glow = 0.9) {
  const ring = (r, w) => A.addThin(new THREE.RingGeometry(r - w, r, 96).rotateX(-PI / 2), col, glow, [x, y + 0.006, z]);
  ring(R, 0.03); ring(R * 0.86, 0.015); ring(R * 0.42, 0.02);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, b = (k + 3) / 8 * TAU, p = V3(x + sin(a) * R * 0.84, y + 0.009, z + cos(a) * R * 0.84), q = V3(x + sin(b) * R * 0.84, y + 0.009, z + cos(b) * R * 0.84); const d = q.clone().sub(p), L = d.length(); A.addThin(new THREE.PlaneGeometry(0.018, L).rotateX(-PI / 2).rotateY(atan2(d.x, d.z)), col, glow, p.clone().add(q).multiplyScalar(0.5).toArray()); }
  for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, r = R * 0.93, g = new THREE.PlaneGeometry(0.012, 0.05).rotateX(-PI / 2).rotateY(a + (k % 3) * 0.6); A.addThin(g, col, glow, [x + sin(a) * r, y + 0.008, z + cos(a) * r]); }
}
// a crescent moon (hanging or floating), glowing pale
function moon(A, x, y, z, R, ry = 0, glow = 1.2) { A.add(KIT.crescent(R, 0.04 * R / 0.2, 0.01), v => [mix('#d8d0f8', '#fff8e0', 0.5 + 0.3 * n3(v.x * 30, v.y * 30, 1)), glow], 0, [x, y, z], [0, ry, 0]); }
function starMote(A, x, y, z, R, ry = 0, glow = 1.4) { A.add(KIT.star5(R, 0.012, 5, 0.45), '#ffe090', glow, [x, y, z], [0, ry, 0]); }
// floating books circling slowly round a centre, open, some with their pages lifting
function floatingBooks(A, c, r, n, speed) {
  KIT.movingPart(A, c, { axis: 'y', speed }, () => {
    for (let k = 0; k < n; k++) { const a = k / n * TAU, y = c[1] + 0.35 * sin(k * 2.1); openBook(A, M4(c[0] + sin(a) * r, y, c[2] + cos(a) * r, 0.2 * sin(k), a, 0.15 * cos(k * 1.3)), 0.9, pick(A, BOOKC), 0.6); }
  });
}
function floatingCandles(A, c, r, n, h, keep = () => true) {
  for (let k = 0; k < n; k++) { const a = A.R() * TAU, d = r * sqrt(A.R()); if (!keep(c[0] + sin(a) * d, c[2] + cos(a) * d)) continue; KIT.candle(A, c[0] + sin(a) * d, c[1] + (A.R() - 0.5) * h, c[2] + cos(a) * d, 0.08 + 0.08 * A.R(), 0.02, WAX.bone, { drips: 2 }); }
}

export function dress(A, M) {
  const T = M.tiers, CR = M.crown, PO = M.portal, D = PO.door, S = M.spiral, FL = M.FL, CE = M.CEIL, FA = M.fa;
  const offStair = (x, z, m = 0.25) => hypot(x - S.cx, z - S.cz) > S.rg + m;

  // ================================================================ the great fire over the roof
  A.sec('cresset');
  const yB = FL[4] + 2.2;                 // the basket's foot: 2.2 m over the roof, so the roof walk has its headroom
  cresset(A, 0, yB, 0, 1.6);
  // four copper legs rise straight from the parapet's corners and reach in to carry it
  for (let k = 0; k < 4; k++) {
    const p = turn([CR.a + 0.15, 0, CR.a + 0.15], k), q = turn([0.62, 0, 0.62], k), m = turn([1.9, 0, 1.9], k);
    const pts = [V3(p[0], CR.y1, p[2]), V3(p[0], CR.y1 + 1.0, p[2]), V3(p[0] * 0.92, yB + 0.05, p[2] * 0.92), V3(m[0], yB + 0.2, m[2]), V3(q[0], yB + 0.12, q[2])];
    A.add(tube(pts, 0.07, 40, 8), v => verdi(v, 0.7), -0.05);
    A.add(lathe([[0.001, 0], [0.16, 0], [0.14, 0.08], [0.09, 0.12], [0.001, 0.12]], 12), COPPER, -0.1, [p[0], CR.y1, p[2]]);
    for (const u of [0.3, 0.7]) { const r = pts[0].clone().lerp(pts[1], u); A.add(new THREE.TorusGeometry(0.085, 0.02, 4, 12), COPPER, -0.1, r.toArray(), [PI / 2, 0, 0]); }
    A.add(new THREE.IcosahedronGeometry(0.11, 1), v => [mix(TURQ[1], '#143a34', 0.4 * sst(0.4, 0.6, abs(n3(v.x * 60, v.y * 60, v.z * 60)))), -0.7], 0, pts[2].toArray());
  }
  A.add(new THREE.TorusGeometry(0.9, 0.05, 6, 48), v => verdi(v, 0.5), -0.1, [0, yB + 0.14, 0], [PI / 2, 0, 0]);
  A.sec('rays');
  KIT.movingPart(A, [0, yB, 0], { axis: 'y', speed: 0.06 }, () => {
    const y0 = yB + 0.55, r0 = 1.55, n = 20, tilt = 26 * DEG;
    for (let k = 0; k < n; k++) {
      const a = (k + 0.5) / n * TAU, long = k % 2 === 0, L = long ? 5.4 : 3.6, W = long ? 0.8 : 0.56;
      const Mr = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, y0, r0)).multiply(new THREE.Matrix4().makeRotationX(tilt * (long ? 1 : 1.25)));
      addM(A, rayBlade(L, W, !long), v => [mix(verdi(v, 0.35), C('#ffc080'), 0.25 * sst(L * 0.6, L, v.y)), -(0.25 + 0.4 * sst(0, L, v.y))], 0, Mr);
      if (long) addM(A, new THREE.IcosahedronGeometry(0.1, 1), v => [mix(TURQ[1], '#143a34', 0.4 * sst(0.4, 0.6, abs(n3(v.x * 60, v.y * 60, v.z * 60)))), -0.7], 0, Mr.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.5, 0.06)));
    }
    A.add(new THREE.TorusGeometry(r0, 0.06, 6, 96), v => verdi(v, 0.5), -0.15, [0, y0 + 0.15, 0], [PI / 2, 0, 0]);
    const yh = y0 + 2.2 * cos(tilt), rh = r0 + 2.2 * sin(tilt);
    A.add(new THREE.TorusGeometry(rh, 0.05, 6, 120), v => verdi(v, 0.4), -0.2, [0, yh, 0], [PI / 2, 0, 0]);
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; A.add(new THREE.IcosahedronGeometry(0.05, 0), '#f0b070', -0.2, [sin(a) * rh, yh, cos(a) * rh]); }
  });
  // great rune stones circling the fire, and a wider ring of them round the tower's waist
  A.sec('runestones');
  runeRing(A, [0, yB + 3.0, 0], 4.3, 8, 2.2, 0.05, '#5af0dc', 0.3);
  runeRing(A, [0, 14.6, 0], 5.3, 10, 1.5, -0.035, '#5af0dc', 1.1);
  wisps(A, [0, yB + 2.0, 0], 5.5, 4, 60, ['#ffd27a', '#ffb060', '#7af0dc'], 0.09);

  // ================================================================ copper fins on the buttresses
  A.sec('fins');
  const BW = [0.95, 0.8, 0.66];
  for (let i = 1; i < 4; i++) {
    const ti = T[i], c = ti.hw0 - 0.08, e = BW[i - 1] / 2, out = [1.0, 0.85, 0.7][i - 1], spike = [1.2, 1.1, 1.4][i - 1];
    for (let k = 0; k < 4; k++) { const p = turn([c + e, 0, c + e], k); fin(A, p[0], p[2], -PI / 4 + k * PI / 2, ti.y0 + 0.1, ti.y1 - 0.4, out * 0.75, spike); }
  }

  // ================================================================ windows: copper lattice, glowing fanlights; window boxes of foxglove
  A.sec('windows');
  for (const w of M.openings) if (!w.door) windowDress(A, w, w.tier === 1);

  // ================================================================ the doors
  A.sec('doors');
  { // the front door: two copper-bound leaves standing open into the forge, a glowing sun fanlight in the head
    const hgt = D.spring - D.sill, zh = T[0].a + 0.06;
    leaf(A, M4(-D.hw + 0.04, D.sill, zh, 0, 1.25, 0), D.hw - 0.04, hgt);
    leaf(A, M4(D.hw - 0.04, D.sill, zh, 0, PI - 1.0, 0), D.hw - 0.04, hgt);
    const sh = new THREE.Shape(); sh.absarc(0, 0, D.hw, 0, PI, false); sh.lineTo(D.hw, 0);
    addM(A, new THREE.ShapeGeometry(sh, 16), v => [mix('#ff8020', '#ffe080', 0.4 + 0.4 * n3(v.x * 20, v.y * 20, 1)), 1.4], 0, M4(0, D.spring, T[0].a + 0.3), true);
    for (let k = 0; k <= 8; k++) { const a = k / 8 * PI; A.add(tube([V3(0, D.spring, T[0].a + 0.32), V3(cos(a) * D.hw, D.spring + sin(a) * D.hw, T[0].a + 0.32)], 0.012, 2, 4), COPPER, -0.1); }
    A.add(new THREE.TorusGeometry(D.hw * 0.4, 0.016, 4, 20, PI), COPPER, -0.1, [0, D.spring, T[0].a + 0.32]);
    A.add(new THREE.BoxGeometry(D.hw * 2, 0.05, 0.05), COPPER, -0.1, [0, D.spring, T[0].a + 0.32]);
    // the sun-disc's copper rims on the portal
    A.add(new THREE.TorusGeometry(PO.disc.R + 0.04, 0.025, 6, 64), COPPER, -0.35, [0, PO.disc.y, PO.z1 + 0.012]);
    A.add(new THREE.TorusGeometry(PO.disc.Rr + 0.03, 0.018, 6, 72), v => verdi(v, 0.4), -0.25, [0, PO.disc.y, PO.z1 + 0.006]);
  }
  { // the terrace door into the library (right face of the library tier): one leaf ajar
    const w = M.openings.find(o => o.door && o.tier === 1), zc = -w.x, x0 = T[1].a + 0.06, spring = w.yt - w.ww;
    leaf(A, M4(x0, w.yb, zc - w.ww + 0.03, 0, -PI / 2 - 0.95, 0), 2 * w.ww - 0.06, spring - w.yb, false);
    const sh = new THREE.Shape(); sh.absarc(0, 0, w.ww, 0, PI, false); sh.lineTo(w.ww, 0);
    addM(A, new THREE.ShapeGeometry(sh, 12), v => [mix('#ff8020', '#ffe080', 0.4 + 0.4 * n3(v.x * 20, v.y * 20, 1)), 1.3], 0, M4(T[1].a + 0.2, spring, zc, 0, PI / 2, 0), true);
    for (let k = 0; k <= 6; k++) { const a = k / 6 * PI; A.add(tube([V3(T[1].a + 0.22, spring, zc), V3(T[1].a + 0.22, spring + sin(a) * w.ww, zc - cos(a) * w.ww)], 0.01, 2, 4), COPPER, -0.1); }
  }

  // ================================================================ the forecourt and the outside stair
  A.sec('forecourt');
  for (const sx of [-1, 1]) {
    brazier(A, sx * 2.55, 0, 5.75, 1.8, 1.05);
    crystals(A, sx * 2.0, 0, 6.7, 1.0, 7);
    turquoise(A, sx * 3.3, 0, 5.8, 8, 1.8);
    foxPot(A, sx * 1.45, 0.2, 6.2, 1.2, 1.0);
    foxglove(A, sx * 3.0, 0, 6.3, 1.1, 4, 1.2); foxglove(A, sx * 2.2, 0, 6.9, 0.9, 3, 1.0); foxglove(A, sx * 3.7, 0, 6.6, 1.0, 3, 1.1);
  }
  rug(A, 0, D.sill, T[0].a + 0.9, 1.4, 1.1, 0, 2);
  wisps(A, [0, 1.6, 6.5], 2.6, 2.4, 40, ['#e0a0ff', '#c080ff', '#ffd27a'], 0.15);
  // the balcony on the portal's top
  brazier(A, 0, PO.top[2], PO.z1 - 0.35, 1.5, 0.8);
  foxPot(A, -1.2, PO.top[2], PO.z1 - 0.4, 1.0); foxPot(A, 1.2, PO.top[2], PO.z1 - 0.4, 1.0);
  A.sec('outsideStair');
  { // braziers on the parapet up the stair, and at its foot and on its landing
    const xl = (FA.n - 1) * FA.run, zc = FA.z1 - FA.par / 2;
    const parTop = u => FA.rise + 0.95 + (u / xl) * (FA.Ht + 1.0 - FA.rise - 0.95);
    for (const u of [1.2, 2.9, 4.6]) brazier(A, zc, parTop(u), FA.u0 - u, 0.6, 0.35);
    brazier(A, zc + 0.3, 0, FA.u0 + 0.6, 1.3, 0.95);
    foxglove(A, zc + 0.6, 0, FA.u0 + 0.2, 1.0, 4, 1.1); crystals(A, zc + 0.7, 0, FA.u0 + 1.1, 0.8, 5);
    const lz = FA.u0 - FA.Lt + FA.land / 2;
    rug(A, (FA.z0 + FA.z1 - FA.par) / 2, FA.Ht, lz, 0.9, FA.land * 0.8, PI / 2, 7);
    foxPot(A, FA.z1 - FA.par - 0.25, FA.Ht, FA.u0 - FA.Lt + 0.3, 1.1);
    brazier(A, zc, FA.Ht + 1.0, FA.u0 - FA.Lt + 0.15, 0.8, 0.45);
  }

  // ================================================================ chains swagged along the tiers, banners
  A.sec('swags');
  for (let i = 2; i < 3; i++) {
    const ti = T[i], c = ti.hw0 - 0.08 + BW[i - 1] / 2, y = ti.y1 - 0.5, zz = ti.hw0 + (ti.hw1 - ti.hw0) * (y - ti.y0) / (ti.y1 - ti.y0) + 0.12;
    for (let k = 0; k < 4; k++) {
      const a = V3(...turn([-c + 0.25, y, zz], k)), b = V3(...turn([c - 0.25, y, zz], k)), mid = V3(...turn([0, y, zz], k));
      chain(A, sag(a, mid, 0.45, 14), 0.11, 0.011); chain(A, sag(mid, b, 0.45, 14), 0.11, 0.011);
      A.add(new THREE.CylinderGeometry(0.13, 0.13, 0.025, 20).rotateX(PI / 2), COPPER, -0.25, mid.toArray(), [0, k * PI / 2, 0]);
      A.add(new THREE.IcosahedronGeometry(0.045, 1), TURQ[1], -0.6, turn([0, y, zz + 0.02], k));
    }
  }
  A.sec('banners');
  const Wl = i => ({ y0: T[i].y0, y1: T[i].y1, hw0: T[i].hw0, hw1: T[i].hw1 });
  const crownWall = { y0: CR.y0 - 6, y1: CR.y1, hw0: CR.hw, hw1: CR.hw };
  for (let k = 0; k < 4; k++) {
    const yaw = k * PI / 2;
    for (const sx of [-1, 1]) drape(A, { x: sx * 1.45, yaw, wall: crownWall, drop: 3.6, w: 0.56, back: 0.3 });
    drape(A, { x: 0, yaw, wall: Wl(1), drop: 2.6, w: 0.6 });
  }

  // ================================================================ the terraces
  A.sec('terraces');
  for (let i = 0; i < 3; i++) {
    const y = T[i].y1, mid = (T[i].hw1 + T[i + 1].hw0) / 2;
    for (let k = 0; k < 4; k++) {
      if (i === 0 && k === 1) continue;          // the outside stair's landing
      for (const x of [-T[i].hw1 * 0.6, T[i].hw1 * 0.6]) {
        if (i === 0 && k === 0 && abs(x) < 2.3) continue;
        const p = turn([x, y, mid], k), r = (k + i + (x > 0 ? 1 : 0)) % 3;
        if (r === 0) foxPot(A, p[0], p[1], p[2], 1.2, 0.9);
        else if (r === 1) { crystals(A, p[0], p[1], p[2], 0.8, 6); foxglove(A, p[0] + 0.25, p[1], p[2] + 0.2, 0.7, 2, 0.8); }
        else { paintedPot(A, p[0], p[1], p[2], 1.3, k % 2); turquoise(A, p[0] + 0.25, p[1], p[2] + 0.1, 6, 1.3); }
      }
    }
  }

  // ================================================================ the ground: red rock, talus, agaves, wild foxglove
  A.sec('ground');
  const F0 = T[0].hw0;
  A.add(warp(new THREE.PlaneGeometry(15.6, 15.6, 52, 52).rotateX(-PI / 2), v => { v.y = 0.005 + 0.02 * n3(v.x * 0.8, 0, v.z * 0.8) * sst(4.9, 5.8, max(abs(v.x), abs(v.z))); }),
    v => { const c = abs(n3(v.x * 1.4, 3, v.z * 1.4)) < 0.03 || abs(n3(v.x * 0.7 + 4, 7, v.z * 0.7)) < 0.025; return mix('#3a0e0a', '#a43e2a', c ? 0.05 : 0.35 + 0.3 * n3(v.x * 2, 1, v.z * 2) + 0.15 * n3(v.x * 9, 2, v.z * 9)); }, 0);
  for (let k = 0; k < 46; k++) {
    const side = k % 4, u = -F0 + 0.4 + A.R() * (2 * F0 - 0.8), out = F0 + 0.15 + A.R() * 0.3, p = turn([u, 0, out], side);
    if (side === 0 && abs(u) < 4.0) continue;
    if (side === 1 && u > -4.8 && u < 3.2) continue;
    const s = 0.18 + A.R() * 0.3;
    A.add(KIT.block(s * 2.2, s * 1.1, s * 1.6, { bevel: 0.03, seg: 0.12, rough: 0.04, seed: k + 5 }), v => mix('#2a0806', '#8e3424', 0.3 + 0.25 * sin(v.y * 20) + 0.3 * n3(v.x * 5, v.y * 5, v.z * 5)), 0, [p[0], s * 0.4, p[2]], [(A.R() - 0.5) * 0.5, A.R() * 3, (A.R() - 0.5) * 0.5]);
  }
  const band = (v, y0) => { const q = (v.y + y0) / 0.36, h = Math.abs(Math.sin(Math.floor(q) * 12.9898) * 43758.5453) % 1; return mix('#2a0806', h > 0.82 ? '#b86a4a' : '#8e3424', 0.3 + 0.35 * h + 0.2 * n3(v.x * 4, v.y * 9, v.z * 4) - 0.25 * (Math.abs(((v.y + y0) / 0.36) % 1 - 0.5) > 0.44 ? 1 : 0)); };
  for (let k = 0; k < 4; k++) {
    if (k === 0) continue;                      // the outside stair's foot is at that corner
    for (const [d, y, w, h, dd, tx, tz] of [[5.05, 0.45, 1.5, 0.9, 1.1, 0.12, -0.18], [4.9, 1.2, 1.0, 0.6, 0.8, -0.2, 0.15], [5.5, 0.25, 0.7, 0.5, 0.6, 0.3, 0.2]]) {
      const p = turn([d + (A.R() - 0.5) * 0.2, 0, d + (A.R() - 0.5) * 0.2], k);
      A.add(KIT.block(w, h, dd, { bevel: 0.05, seg: 0.16, rough: 0.06, seed: k * 7 + y * 5 }), v => band(v, y + p[0]), 0, [p[0], y, p[2]], [tx, A.R() * 1.2 + k * 0.4, tz]);
    }
  }
  for (const [x, z, s] of [[-4.3, 6.3, 1.0], [5.8, -5.4, 0.95], [-6.2, -4.0, 1.05], [-6.3, 3.2, 0.9], [-2.8, -6.2, 0.9]]) agave(A, x, 0, z, s);
  for (const [x, z, h] of [[-4.6, 5.6, 1.1], [-5.6, 1.5, 0.9], [-5.7, -2.2, 1.0], [-1.0, -5.7, 0.9], [2.5, -5.6, 1.0], [6.4, 0.2, 0.8], [4.4, 6.0, 1.0], [-6.6, 5.8, 0.8]]) foxglove(A, x, 0, z, h, 3 + (A.R() < 0.5 ? 1 : 0), 1.1);
  wisps(A, [0, 1.2, 0], 7.2, 2.2, 70, ['#e0a0ff', '#c080ff', '#ffd27a', '#7af0dc'], 0.05);

  // ================================================================ inside: ceilings' timber frames
  A.sec('framing');
  framing(A, T[0].a, CE[0], S, 2); framing(A, T[1].a, CE[1], S, 2); framing(A, T[2].a, CE[2], S, 1); framing(A, T[3].a, CE[3], S, 1);

  // ================================================================ the Sunforge (ground floor)
  A.sec('forge');
  {
    const y = FL[0], a = T[0].a;
    // the hearth: a stone block against the right wall, a bed of coals, the sun crucible, a copper hood up to the ceiling
    A.add(KIT.block(1.2, 0.9, 2.3, { bevel: 0.04, seg: 0.15, rough: 0.02, seed: 7 }), SAND, 0, [a - 0.6, y + 0.45, -0.5]);
    A.add(new THREE.BoxGeometry(0.9, 0.06, 2.0), v => [mix('#5a0e04', '#ffa030', 0.4 + 0.6 * n3(v.x * 14, v.y * 14, v.z * 14)), -1.5], 0, [a - 0.6, y + 0.92, -0.5]);
    embers(A, a - 0.6, y + 0.95, -0.5, 0.6, 50, 1.2, 1);
    for (const [dz, h] of [[-0.9, 0.5], [-0.3, 0.7], [0.2, 0.55], [-1.3, 0.4]]) tongue(A, a - 0.6 + (A.R() - 0.5) * 0.3, y + 0.95, -0.5 + dz * 0.6, h, 0.12, [-0.05, 0], dz * 3, 1.3);
    A.flames.push(KIT.flameGeo(a - 0.6, y + 1.1, -0.5, 0.02));
    // the crucible of sun-fire: a clay pot of molten gold, glowing
    A.add(lathe([[0.001, 0], [0.14, 0], [0.18, 0.12], [0.17, 0.26], [0.19, 0.28], [0.16, 0.28], [0.001, 0.24]], 18), v => mix('#4a1a0a', '#a05030', 0.5 + 0.3 * n3(v.x * 30, v.y * 30, v.z * 30)), 0, [a - 0.65, y + 0.95, -0.85]);
    A.add(new THREE.CircleGeometry(0.16, 18).rotateX(-PI / 2), v => [mix('#ffb020', '#fff4b0', 0.5 + 0.5 * n3(v.x * 60, 0, v.z * 60)), 2.2], 0, [a - 0.65, y + 1.2, -0.85]);
    sparks(A, a - 0.6, y + 1.3, -0.6, 40, 1.6, 0.4, 1);
    // the hood
    const hood = new THREE.CylinderGeometry(0.42, 1.0, CE[0] - 0.15 - (y + 1.9), 4, 1, true).rotateY(PI / 4).scale(0.68 / 0.707, 1, 1.25 / 0.707);
    A.add(hood, v => verdi(v, 0.5), -0.05, [a - 0.62, (y + 1.9 + CE[0] - 0.15) / 2, -0.5]);
    A.add(new THREE.BoxGeometry(1.42, 0.08, 2.55), COPPER, -0.1, [a - 0.65, y + 1.9, -0.5]);
    for (let k = 0; k < 9; k++) A.add(new THREE.IcosahedronGeometry(0.025, 0), '#f0b070', -0.1, [a - 1.37, y + 1.9, -1.7 + k * 0.3]);
    A.add(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 24).rotateZ(PI / 2), COPPER, -0.3, [a - 1.12, y + 2.5, -0.5]);
    A.add(new THREE.TorusGeometry(0.15, 0.018, 4, 24), '#ffd080', -0.6, [a - 1.13, y + 2.5, -0.5], [0, PI / 2, 0]);
    // bellows beside it
    { const Mb = M4(a - 1.5, y + 0.7, 1.0, 0, -PI / 2, -0.2), g = new THREE.CylinderGeometry(0.05, 0.3, 0.7, 4, 1).rotateY(PI / 4).scale(1, 1, 0.4).rotateZ(PI / 2);
      addM(A, g, v => mix('#2a1208', '#6a3a1a', 0.4 + 0.3 * n3(v.x * 30, v.y * 30, v.z * 30)), 0, Mb); addM(A, new THREE.CylinderGeometry(0.02, 0.025, 0.4, 8).rotateZ(PI / 2), COPPER, 0, Mb.clone().multiply(M4(-0.5, 0, 0)));
      for (const sd of [-1, 1]) addM(A, new THREE.BoxGeometry(0.75, 0.025, 0.5), OAK, 0, Mb.clone().multiply(M4(0.05, sd * 0.13, 0, 0, 0, -sd * 0.25))); }
    // the anvil, the quench trough, the cauldron
    anvil(A, 1.5, y, -0.2, 0.3);
    A.add(KIT.block(0.75, 0.6, 1.4, { bevel: 0.03, seg: 0.12, rough: 0.015, seed: 11 }), SAND, 0, [a - 0.45, y + 0.3, 1.8]);
    A.add(new THREE.BoxGeometry(0.55, 0.02, 1.2), v => [mix('#0a3a40', '#4ad0c0', 0.4 + 0.4 * n3(v.x * 20, 0, v.z * 20)), 0.4], 0, [a - 0.45, y + 0.55, 1.8]);
    cauldron(A, 2.55, y, -2.85, 1.1, '#9aff5a');
    // the tool rack on the back wall
    A.add(new THREE.BoxGeometry(1.7, 0.08, 0.06), OAKD, 0, [0.7, y + 1.9, -a + 0.05]);
    for (let k = 0; k < 7; k++) { const x = 0.0 + k * 0.23, L = 0.5 + 0.25 * A.R(); A.add(new THREE.BoxGeometry(0.03, L, 0.03), OAKD, 0, [x, y + 1.9 - L / 2, -a + 0.1]); A.add(k % 2 ? new THREE.BoxGeometry(0.1, 0.06, 0.06) : new THREE.BoxGeometry(0.03, 0.12, 0.05), IRONK, 0, [x, y + 1.9 - L, -a + 0.1]); }
    // the workbench on the left wall: bottles, a mortar, a book, candles; a shelf of glowing jars over it
    table(A, -a + 0.4, y, 0.2, 0.7, 2.2, 0.9, 0);
    for (let k = 0; k < 7; k++) bottle(A, -a + 0.3 + 0.1 * (k % 2), y + 0.9, -0.6 + k * 0.2, 1.2, GLASS[k % 5]);
    openBook(A, M4(-a + 0.45, y + 0.93, 0.9, 0, PI / 2, 0), 1, '#5a1a10', 0.5);
    candleCluster(A, -a + 0.35, y + 0.9, 1.15, 3, WAX.bone);
    A.add(new THREE.BoxGeometry(0.25, 0.03, 1.9), OAKD, 0, [-a + 0.14, y + 1.75, 0.2]);
    for (let k = 0; k < 8; k++) bottle(A, -a + 0.14, y + 1.765, -0.6 + k * 0.23, 1.0 + 0.4 * A.R(), GLASS[(k + 2) % 5]);
    // barrels by the door, a coal heap
    barrel(A, -a + 0.4, y, a - 0.45, 1.0); barrel(A, -a + 0.95, y, a - 0.35, 0.9); barrel(A, -a + 0.4, y, a - 1.05, 0.85);
    for (let k = 0; k < 20; k++) A.add(new THREE.IcosahedronGeometry(0.06 + 0.04 * A.R(), 0), '#0c0a0a', 0, [a - 0.5 + (A.R() - 0.5) * 0.5, y + 0.04 + 0.05 * A.R(), -2.0 + (A.R() - 0.5) * 0.4]);
    // the sigil on the floor, rune stones floating over it, herbs drying on the beam
    floorSigil(A, 1.25, y, 2.1, 0.95, '#ffb040', 0.9);
    runeRing(A, [1.25, y + 1.9, 2.1], 0.75, 5, 0.6, 0.18, '#ffb040', 0.7);
    for (let k = 0; k < 6; k++) herbs(A, a * 0.5 - 0.1, CE[0] - 0.46, -2.6 + k * 0.5 + (k > 2 ? 1.0 : 0), k % 2 === 0);
    rug(A, -0.6, y, 2.4, 1.2, 0.9, 0, 3);
    foxPot(A, -2.2, y, -a + 0.35, 1.1, 0.8); foxPot(A, 2.2 + 0.5, y, a - 0.35, 1.1, 0.8);
    wisps(A, [0.8, y + 2.0, 0.6], 2.8, 2.4, 30, ['#ffd27a', '#ffb060'], 0.2);
  }

  // ================================================================ the library of sun-scrolls (first floor)
  A.sec('library');
  {
    const y = FL[1], a = T[1].a, hb = 2.5;
    bookcase(A, M4(-a + 0.19, y, 0, 0, PI / 2, 0), 3.1, hb, 0.34, 6, 1);
    bookcase(A, M4(0, y, a - 0.19, 0, PI, 0), 3.1, hb, 0.34, 6, 3);
    bookcase(A, M4(a - 0.19, y, 0.1, 0, -PI / 2, 0), 2.9, hb, 0.34, 6, 5);
    table(A, 1.5, y, -0.8, 1.2, 0.8, 0.78, 0, OAK);
    openBook(A, M4(1.45, y + 0.8, -0.75, 0, PI, 0), 1.3, '#6a1a12', 0.6);
    candleCluster(A, 1.95, y + 0.78, -1.0, 3, WAX.bone);
    bottle(A, 1.0, y + 0.78, -1.05, 0.9, '#7a5aff');
    chair(A, 1.5, y, -0.05, PI);
    // a lectern with a great book glowing open, a globe of the heavens
    A.add(lathe([[0.001, 0], [0.22, 0], [0.18, 0.06], [0.06, 0.12], [0.05, 1.0], [0.08, 1.05], [0.001, 1.05]], 12), OAKD, 0, [0.5, y, 2.25]);
    openBook(A, M4(0.5, y + 1.12, 2.25, -0.45, PI, 0), 1.6, '#3a1a4a', 1.0);
    A.add(new THREE.BoxGeometry(0.5, 0.04, 0.4), OAK, 0, [0.5, y + 1.07, 2.25], [-0.45, 0, 0]);
    A.add(lathe([[0.001, 0], [0.18, 0], [0.1, 0.06], [0.04, 0.5], [0.001, 0.5]], 12), BRASS2, 0, [2.35, y, -2.5]);
    A.add(new THREE.SphereGeometry(0.28, 24, 16), v => { const h = abs(sin(v.x * 913 + v.y * 471 + v.z * 137) * 437.5) % 1; return h > 0.98 ? ['#ffe090', 1.2] : mix('#101a50', '#2a3a8a', 0.5); }, 0, [2.35, y + 0.82, -2.5]);
    A.add(new THREE.TorusGeometry(0.32, 0.012, 4, 40), BRASS2, 0.1, [2.35, y + 0.82, -2.5], [0.4, 0, 0]);
    // a star map on the back wall and a crescent moon in the window recess
    starChart(A, M4(0.7, y + 2.3, -a + 0.03), 2.0, 1.4, 4, 0.6);
    rug(A, 1.2, y, 0.6, 2.0, 1.4, 0.1, 9);
    floatingBooks(A, [1.3, y + 2.5, 1.0], 0.9, 7, 0.12);
    floatingCandles(A, [1.0, y + 3.0, 0.6], 1.6, 12, 0.6, offStair);
    for (const [x, z] of [[2.7, 2.7], [-2.7, 2.7]]) foxPot(A, x, y, z, 1.1, 0.8);
    runeRing(A, [1.3, y + 1.7, 1.0], 1.1, 4, 0.45, 0.1, '#ffd27a', 2.0);
    wisps(A, [0.5, y + 2.0, 0.5], 2.4, 2.4, 26, ['#ffd27a', '#e0a0ff'], 0.18);
  }

  // ================================================================ the bedchamber (second floor)
  A.sec('bedchamber');
  {
    const y = FL[2], a = T[2].a;
    bed(A, M4(1.75, y, -1.5, 0, 0, 0), 1.5, 2.1);
    // the chest at its foot, a nightstand with a candle, the wardrobe, the washstand
    A.add(new THREE.BoxGeometry(1.1, 0.5, 0.5), v => mix('#2a1206', '#7a4422', 0.4 + 0.3 * n3(v.x * 8, v.y * 30, v.z * 8)), 0, [1.75, y + 0.25, -0.2]);
    for (const dx of [-0.4, 0, 0.4]) A.add(new THREE.BoxGeometry(0.05, 0.52, 0.52), COPPER, -0.1, [1.75 + dx, y + 0.26, -0.2]);
    A.add(new THREE.BoxGeometry(0.4, 0.55, 0.4), OAK, 0, [0.7, y + 0.275, -2.3]);
    candleCluster(A, 0.7, y + 0.55, -2.3, 2, WAX.bone);
    A.add(new THREE.BoxGeometry(1.4, 2.0, 0.5), v => mix('#2a1206', '#6a3a1a', 0.4 + 0.3 * n3(v.x * 8, v.y * 30, v.z * 8)), 0, [0, y + 1.0, a - 0.3]);
    for (const sx of [-1, 1]) { A.add(new THREE.BoxGeometry(0.66, 1.8, 0.02), OAKD, 0, [sx * 0.35, y + 1.02, a - 0.56]); moon(A, sx * 0.35, y + 1.4, a - 0.58, 0.12, PI, 0.6); }
    A.add(new THREE.BoxGeometry(1.5, 0.08, 0.56), OAKD, 0, [0, y + 2.04, a - 0.3]);
    table(A, 2.2, y, 2.2, 0.6, 0.6, 0.8, 0, OAK);
    A.add(lathe([[0.001, 0], [0.2, 0.02], [0.23, 0.12], [0.2, 0.12], [0.001, 0.05]], 20), v => mix('#c8b8a0', '#f0e8e0', 0.5), 0, [2.2, y + 0.8, 2.2]);
    A.add(new THREE.CircleGeometry(0.19, 20).rotateX(-PI / 2), ['#4ad0c0', 0.3], 0, [2.2, y + 0.9, 2.2]);
    // the phoenix on its perch, a rug, a hanging moon, rune stones and wisps
    phoenix(A, -1.85, y, 1.85, PI * 0.75);
    rug(A, 0.9, y, 0.9, 1.2, 1.6, 0.3, 12);
    moon(A, 1.0, y + 2.9, 0.9, 0.3, 0.5, 1.3);
    A.add(tube([V3(1.0, CE[2] - 0.2, 0.9), V3(1.0, y + 3.2, 0.9)], 0.006, 2, 3), BRASS2, 0);
    for (let k = 0; k < 12; k++) { const xx = -0.5 + A.R() * 3.0, zz = -0.5 + A.R() * 3.0, yy = y + 2.4 + A.R() * 0.9, rr = 0.05 + 0.04 * A.R(), ro = A.R() * 3; if (offStair(xx, zz, 0.1)) starMote(A, xx, yy, zz, rr, ro, 1.4); }
    foxPot(A, -2.25, y, 0.4, 1.0, 0.8); foxPot(A, 2.25, y, 0.6, 1.0, 0.8);
    runeRing(A, [1.1, y + 2.0, 1.0], 0.9, 4, 0.4, -0.12, '#e0a0ff', 3.0);
    wisps(A, [0.6, y + 1.8, 0.6], 2.0, 2.0, 22, ['#e0a0ff', '#ffd27a'], 0.15);
  }

  // ================================================================ the star room (third floor)
  A.sec('starroom');
  {
    const y = FL[3], a = T[3].a;
    orrery(A, 1.2, y, 1.2, 0.78);
    // the chart table with star charts spread on it, dividers, a candle
    table(A, 1.5, y, -1.25, 0.9, 1.0, 0.85, 0, OAKD);
    starChart(A, M4(1.45, y + 0.865, -1.2, -PI / 2, 0, 0.2), 0.7, 0.55, 7, 0.6);
    starChart(A, M4(1.6, y + 0.87, -1.45, -PI / 2, 0, -0.3), 0.5, 0.4, 8, 0.6);
    dishCandle(A, 1.85, y + 0.85, -0.9, 0.1, WAX.bone);
    // the brass telescope on its tripod, aimed out of the front window at the sky
    { const p = V3(-0.25, y + 1.25, 1.35); for (let k = 0; k < 3; k++) { const ang = k / 3 * TAU + 0.3; A.add(tube([p, V3(p.x + sin(ang) * 0.45, y, p.z + cos(ang) * 0.45)], 0.015, 2, 4), OAKD, 0); }
      const Mt = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(0.05, 0.75, 0.66).normalize()), V3(1, 1, 1));
      addM(A, lathe([[0.001, -0.5], [0.05, -0.5], [0.05, -0.1], [0.065, -0.05], [0.065, 0.45], [0.075, 0.5], [0.06, 0.5], [0.001, 0.48]], 14), BRASS2, 0.05, Mt);
      addM(A, new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), BRASS2, 0, Mt.clone().multiply(M4(0, -0.56, 0))); }
    // the scrying bowl of violet fire
    A.add(lathe([[0.001, 0], [0.2, 0], [0.12, 0.08], [0.08, 0.7], [0.3, 0.85], [0.32, 0.92], [0.28, 0.92], [0.001, 0.8]], 18), SAND, 0, [-1.45, y, 1.45]);
    A.add(new THREE.CircleGeometry(0.28, 20).rotateX(-PI / 2), ['#a060ff', 1.6], 0, [-1.45, y + 0.88, 1.45]);
    for (let k = 0; k < 4; k++) tongue(A, -1.45 + (A.R() - 0.5) * 0.25, y + 0.88, 1.45 + (A.R() - 0.5) * 0.25, 0.3 + 0.2 * A.R(), 0.06, [0, 0], k * 2.1, 1.0);
    for (let k = 0; k < 14; k++) A.add(new THREE.IcosahedronGeometry(0.012, 0), '#d0a0ff', 2, [-1.45 + (A.R() - 0.5) * 0.5, y + 1.0 + A.R() * 0.9, 1.45 + (A.R() - 0.5) * 0.5]);
    // a great moon and stars hung under the ceiling, floating candles, rune stones
    moon(A, 0.6, y + 3.9, 0.6, 0.45, 0.8, 1.4);
    for (let k = 0; k < 16; k++) { const xx = -1.8 + A.R() * 3.6, zz = -1.8 + A.R() * 3.6; if (!offStair(xx, zz, 0.1)) continue; starMote(A, xx, y + 3.3 + A.R() * 1.4, zz, 0.06 + 0.06 * A.R(), A.R() * 3, 1.5); }
    floatingCandles(A, [1.0, y + 2.9, 0.4], 1.0, 9, 0.5, offStair);
    rug(A, 0.9, y, 0.3, 1.0, 1.2, 0.2, 14);
    runeRing(A, [1.2, y + 2.6, 1.2], 0.9, 4, 0.4, 0.15, '#ffd27a', 4.0);
    foxPot(A, 1.8, y, 1.85, 1.0, 0.8);
    wisps(A, [0.8, y + 2.3, 0.8], 1.6, 3.0, 26, ['#ffd27a', '#9ad0ff', '#e0a0ff'], 0.2);
  }

  // ================================================================ the roof under the fire
  A.sec('roof');
  {
    const y = FL[4], a = CR.a;
    for (const [x, z] of [[2.15, 2.15], [-2.15, 2.15], [2.15, -2.15]]) { A.add(new THREE.BoxGeometry(0.7, 0.45, 0.7), SAND, 0, [x, y + 0.225, z]); A.add(new THREE.BoxGeometry(0.62, 0.02, 0.62), '#3a2014', 0, [x, y + 0.45, z]); foxglove(A, x, y + 0.45, z, 0.9, 4, 1.0); }
    crystals(A, -2.25, y, 1.0, 0.7, 6); turquoise(A, 2.1, y, 0.2, 6, 1.2);
    floorSigil(A, 0.9, y, 0.9, 0.6, '#5af0dc', 0.7);
    void a;
  }
  void ell; void hypot; void pow; void dishCandle;
}


export const LOOK = {
  name: 'The Sunforge Spire', kind: 'Wizard', height: 26, land: 'Red Mesas', mood: 'Fierce and grand', seed: 404,
  pals: [
    { dark: '#2c0a08', light: '#c45a3c', metal: '#38c8b4', moss: '#3a1e18', glow: '#46e6d0' },   // red sandstone, turquoise inlay
    { dark: '#1a0a04', light: '#9a6434', metal: '#e0844a', moss: '#2a1408', glow: '#ff9a40' },   // oak planks and beams, copper nails
    { dark: '#6a3e26', light: '#f2d6a8', metal: '#24b0a0', moss: '#3a2418', glow: '#ffb050' },   // warm lime plaster, turquoise and gold paint
    { dark: '#060a26', light: '#34448e', metal: '#f0b848', moss: '#101030', glow: '#ffd27a' },   // lapis plaster sown with gilded stars
  ],
  glowGain: 0.85, self: 0.12, wet: 0.2,
  candle: { color: '#ffa050', n: 4, dist: 6, k: 0.5, cell: 1.6 },
  lights: [
    { p: [0, 22.4, 0], c: '#ff5e14', i: 7.0, d: 34, flick: 0.18 },      // the great fire over the roof
    { p: [3.0, 1.9, -0.5], c: '#ff6a20', i: 3.0, d: 10, flick: 0.15 },  // the forge hearth
    { p: [1.2, 7.4, 0.4], c: '#ffb060', i: 1.8, d: 8, flick: 0.08 },    // the library's floating candles
    { p: [1.0, 11.5, 0.6], c: '#ff9a50', i: 1.6, d: 7, flick: 0.08 },   // the bedchamber
    { p: [1.2, 14.2, 1.2], c: '#ffd070', i: 2.0, d: 8, flick: 0.05 },   // the orrery's little sun in the star room
    { p: [0, 3.4, 7.4], c: '#ff9a50', i: 2.2, d: 10, flick: 0.12 },     // the door and its braziers
  ],
  sky: { hemi: '#4c3a84', ground: '#2a0c10', hemiI: 0.95, moon: '#a898e8', moonI: 1.2, fog: '#1e1030', fogD: 0.0045, top: '#06040e', horizon: '#3e2052', grass: '#6a1c14', grass2: '#4a1830', dayGrass: '#8a3a26', dayGrass2: '#a8583a' },
  view: { target: [0, 11.7, 0], close: [20, 6, 34], far: [30, 12, 54.6], fov: 45 },
  walk: {
    start: [0, 0.05, 7.6, 0],
    floors: [
      { name: 'The Sunforge (forge hall)', at: [1.0, 0.4, 2.6, -0.57] },
      { name: 'Library of sun-scrolls', at: [1.7, 4.7, 1.7, 0.55] },
      { name: 'Bedchamber', at: [0.4, 9.0, 1.4, -0.42] },
      { name: 'Star room', at: [1.6, 12.87, 0.0, 2.5] },
      { name: 'Roof under the fire', at: [1.4, 18.46, 1.5, 0.75] },
    ],
    solid: [
      [2.75, 0.4, -1.65, 3.95, 1.35, 0.65], [1.2, 0.4, -0.5, 1.8, 1.3, 0.1], [3.1, 0.4, 1.1, 3.95, 1.0, 2.5], [-3.95, 0.4, -0.9, -3.2, 1.3, 1.3], [2.0, 0.4, -3.4, 3.1, 1.3, -2.3], [-3.95, 0.4, 2.6, -2.7, 1.0, 3.95], [2.1, 0.4, 0.7, 2.8, 1.1, 1.3],
      [0.9, 4.7, -1.2, 2.1, 5.5, -0.4], [-3.2, 4.7, -1.55, -2.86, 7.2, 1.55], [-1.55, 4.7, 2.86, 1.55, 7.2, 3.2], [2.86, 4.7, -1.35, 3.2, 7.2, 1.55], [0.3, 4.7, 2.05, 0.7, 5.85, 2.45], [2.05, 4.7, -2.8, 2.65, 5.8, -2.2],
      [1.0, 9.0, -2.55, 2.5, 11.2, -0.45], [1.2, 9.0, -0.45, 2.3, 9.5, 0.05], [0.5, 9.0, -2.5, 0.9, 9.6, -2.1], [-0.7, 9.0, 2.05, 0.7, 11.1, 2.6], [1.9, 9.0, 1.9, 2.5, 10.0, 2.5], [-2.0, 9.0, 1.7, -1.7, 10.6, 2.0],
      [1.0, 12.87, 1.0, 1.4, 14.2, 1.4], [1.05, 12.87, -1.75, 1.95, 13.72, -0.75], [-1.75, 12.87, 1.15, -1.15, 13.8, 1.75], [-0.7, 12.87, 0.9, 0.2, 14.0, 1.8],
      [1.8, 18.46, 1.8, 2.5, 18.91, 2.5], [-2.5, 18.46, 1.8, -1.8, 18.91, 2.5], [1.8, 18.46, -2.5, 2.5, 18.91, -1.8],
    ],
  },
};
