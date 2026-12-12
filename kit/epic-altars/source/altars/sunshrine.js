// A05 · The Sun Shrine of the Mesas (Red Mesas). Fierce and grand, after Chris's painting: a wet maroon sandstone
// pyramid under a violet storm sky, a great iron brazier roaring orange on its summit and a carved copper sun disc
// leaning beside it. The stone (bake/sunshrine.js): a low plinth and three stepped tiers, a turquoise mosaic ring and
// ten-pointed star on every face, turquoise bands along the tier tops. Here: the brazier and its fire, the copper sun,
// red and gold cloth runners over the tier edges, red cords with brass bells swagged along every tier, clay oil lamps
// on every step, lilac drip candles, painted clay pots, lumps of turquoise, red-and-white feathers, a bowl of embers
// with incense smoke, and the wet red mesa rock with puddles and purple flowering shrubs round it.
import { KIT, P, V3, THREE, tube, lathe, ell, warp, TAU, DEG, metalFn, mix, n3, sst, candleCluster, pick } from '../dress/common.js';
const { sin, cos, PI, hypot, abs, max, min, pow, atan2, floor, sqrt } = Math;

export const LOOK = {
  name: 'The Sun Shrine of the Mesas', land: 'Red Mesas', mood: 'Fierce and grand', seed: 53,
  pals: [
    { dark: '#2a0709', light: '#ad4a40', metal: '#36c4b2', moss: '#4a2a22', glow: '#46e0cc' },   // wet maroon sandstone, turquoise mosaic
  ],
  glowGain: 0.75, self: 0.12, wet: 0.55,
  candle: { color: '#ff9a48', n: 8, dist: 4.5, k: 0.42 },
  lights: [
    { p: [0, 3.5, 0.2], c: '#ff641a', i: 3.8, d: 11, flick: 0.16 },    // the brazier
    { p: [0, 2.6, 2.7], c: '#ff8a3a', i: 2.0, d: 9, flick: 0.12 },     // its light thrown down the front
    { p: [-2.3, 0.9, 3.0], c: '#ff9a50', i: 0.9, d: 4, flick: 0.1 },   // the lamps and candles on the plinth
    { p: [2.3, 0.9, 3.0], c: '#ff9a50', i: 0.9, d: 4, flick: 0.1 },
    { p: [0, 0.8, 3.4], c: '#30d0c0', i: 0.55, d: 4.5, flick: 0 },    // teal off the turquoise
  ],
  sky: { hemi: '#4a3a82', ground: '#2a0c10', hemiI: 0.95, moon: '#a898e8', moonI: 1.15, fog: '#1c1030', top: '#06040e', horizon: '#3a2052', grass: '#6a1c14', grass2: '#4a1830', dayGrass: '#8a3a26', dayGrass2: '#a8583a' },
  view: { target: [0, 1.25, 0], close: [-4, 19, 9.4], far: [-14, 22, 13.6], fov: 40 },
};

const IRONC = v => mix('#0e0a0a', '#3e302a', 0.4 + 0.3 * n3(v.x * 40, v.y * 40, v.z * 40));
const COPPER = metalFn('#e8945a', '#5a2410', 70), BRASSC = metalFn('#e8c060', '#6a4214', 60);
const TURQ = ['#2ab8a8', '#5ae0cc', '#1a8a90'], CLAY = ['#8a3a1c', '#c8703a'];
const lerp = (a, b, u) => a + (b - a) * u;
// add a piece built in its own frame, then move it by the matrix M (colours are worked out in the piece's own frame)
function addM(A, g, col, glow, M, thin = false) { (thin ? A.addThin : A.add).call(A, g, col, glow); g.applyMatrix4(M); return g; }
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, order = 'YXZ') => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, order)), V3(1, 1, 1));

// ------------------------------------------------------------------ fire
// a tongue of flame: a twisting teardrop. h tall, r wide at its belly
function tongue(A, x, y, z, h, r, lean = [0, 0], ph = 0, hot = 1) {
  const g = lathe([[0.0005, 0], [r * 0.7, h * 0.08], [r, h * 0.22], [r * 0.75, h * 0.5], [r * 0.35, h * 0.78], [0.0005, h]], 10, ph);
  warp(g, v => { const u = v.y / h; v.x += lean[0] * u * u + sin(u * 5 + ph) * r * 0.3 * u; v.z += lean[1] * u * u + cos(u * 4 + ph) * r * 0.3 * u; });
  A.add(g, v => { const u = max(0, v.y / h); return [u < 0.3 ? mix('#fff2c0', '#ffb030', u / 0.3) : mix('#ff8a18', '#c82a08', (u - 0.3) / 0.7), -(1.5 + 0.8 * hot) * (1 - 0.35 * u)]; }, 0, [x, y, z]);
}
// a bed of embers in a round bowl of radius r at height y: glowing coals, some dark
function embers(A, x, y, z, r, n = 24, hot = 1) {
  for (let k = 0; k < n; k++) {
    const a = A.R() * TAU, d = r * sqrt(A.R()), s = 0.025 + 0.03 * A.R(), hotc = A.R();
    A.add(KIT.rock(s, s * 0.7, s * 0.9, k + 7, 2.4, 0.25, 7, 5), v => [hotc < 0.25 ? '#1a0c08' : mix('#8a1808', '#ffa030', hotc * 0.8 + 0.2 * n3(v.x * 90, v.y * 90, v.z * 90)), hotc < 0.25 ? 0 : -(0.8 + 1.2 * hot * hotc)], 0, [x + cos(a) * d, y + s * 0.4 + (1 - d / r) * 0.04, z + sin(a) * d], [A.R() * 3, A.R() * 3, 0]);
  }
}
// sparks: little glowing motes rising in a plume from (x, y, z)
function sparks(A, x, y, z, n, H, spread) {
  for (let k = 0; k < n; k++) { const u = pow(A.R(), 0.7), a = A.R() * TAU, d = spread * u * (0.3 + 0.7 * A.R()); A.add(new THREE.OctahedronGeometry(0.008 + 0.01 * (1 - u) * A.R(), 0), mix('#ffe080', '#ff5a10', u), -2.2, [x + cos(a) * d, y + u * H, z + sin(a) * d], [0, 0, 0], [1, 1.8, 1]); }
}
// the brazier: a riveted iron drum, and on it a great basket of curved iron ribs with a banded rim, each rib ending in
// a spike; inside, a heap of coals and a roaring fire rising high
function brazier(A, x, y, z) {
  // the drum
  A.add(lathe([[0.001, 0], [0.48, 0], [0.48, 0.03], [0.43, 0.05], [0.42, 0.2], [0.46, 0.22], [0.46, 0.26], [0.3, 0.28], [0.3, 0.32], [0.001, 0.32]], 40), IRONC, 0, [x, y, z]);
  for (const yy of [0.075, 0.175]) A.add(new THREE.TorusGeometry(0.43, 0.014, 5, 48), v => mix('#2a201c', '#6a5446', 0.5 + 0.5 * n3(v.x * 30, v.y * 30, 1)), 0, [x, y + yy, z], [PI / 2, 0, 0]);
  for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; for (const yy of [0.075, 0.175]) A.add(new THREE.IcosahedronGeometry(0.014, 0), '#5a4a40', 0, [x + cos(a) * 0.445, y + yy, z + sin(a) * 0.445]); }
  // the basket: 16 ribs curving out and up, flattened bars, each ending in a spike
  const yb = y + 0.3, rb = 0.3, rt = 0.66, ht = 0.62, nr = 16;
  for (let k = 0; k < nr; k++) {
    const a = k / nr * TAU, pts = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10, r = rb + (rt - rb) * sin(u * PI / 2) - 0.06 * sst(0.75, 1, u), h = ht * (0.15 + 0.85 * u) + 0.12 * sst(0.8, 1, u); pts.push(V3(x + cos(a) * r, yb + h * (i ? 1 : 0), z + sin(a) * r)); }
    const g = tube(pts, u => 0.026 * (1 - 0.75 * sst(0.85, 1, u)), 20, 4); A.add(g, IRONC, 0);
  }
  // bands: a low one, and the broad riveted rim
  A.add(new THREE.TorusGeometry(0.43, 0.02, 5, 56), IRONC, 0, [x, yb + 0.16, z], [PI / 2, 0, 0], [1, 1, 1.6]);
  A.add(lathe([[0.612, 0], [0.64, 0], [0.652, 0.1], [0.624, 0.1], [0.612, 0]], 64), v => mix('#1a1210', '#5a4436', 0.4 + 0.4 * n3(v.x * 25, v.y * 25, v.z * 25)), 0, [x, yb + ht * 0.78, z]);
  for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; A.add(new THREE.IcosahedronGeometry(0.015, 0), '#6a5648', 0, [x + cos(a) * 0.655, yb + ht * 0.78 + 0.05, z + sin(a) * 0.655]); }
  // the bowl inside and the coals heaped in it, glowing between the ribs
  A.add(lathe([[0.001, 0], [0.3, 0], [0.42, 0.12], [0.4, 0.13], [0.001, 0.06]], 40), IRONC, 0, [x, yb, z]);
  A.add(lathe([[0.3, 0.02], [0.4, 0.12], [0.56, 0.36], [0.46, 0.48], [0.2, 0.56], [0.001, 0.6]], 40), v => [mix('#5a0e04', '#ffa030', 0.45 + 0.55 * n3(v.x * 22, v.y * 22, v.z * 22)), -1.5], 0, [x, yb, z]);
  embers(A, x, yb + 0.48, z, 0.45, 40, 1.1);
  // the fire: a tall roaring heart and a ring of tongues
  const yf = yb + 0.5;
  tongue(A, x, yf, z, 1.55, 0.26, [0.06, -0.03], 0.3, 1.3);
  tongue(A, x + 0.12, yf, z + 0.05, 1.2, 0.2, [-0.12, 0.05], 2.2, 1.2);
  tongue(A, x - 0.14, yf, z - 0.04, 1.3, 0.2, [0.1, 0.02], 4.1, 1.2);
  for (let k = 0; k < 13; k++) { const a = k / 13 * TAU + A.R() * 0.4, d = 0.2 + 0.24 * A.R(), h = 0.5 + 0.6 * A.R(); tongue(A, x + cos(a) * d, yf - 0.04, z + sin(a) * d, h, 0.09 + 0.06 * A.R(), [cos(a) * 0.14, sin(a) * 0.14], k * 1.7, 0.9); }
  sparks(A, x, yf + 0.6, z, 80, 2.0, 0.8);
}
// a clay oil lamp: a round dish with a pinched spout and a flame at its tip. yaw points the spout
function oilLamp(A, x, y, z, yaw = 0, s = 1) {
  const c = cos(yaw), sn = sin(yaw);
  A.add(warp(ell(0.05 * s, 0.024 * s, 0.045 * s, 12, 6), v => { if (v.y < 0) v.y *= 0.45; if (v.x > 0) { v.x *= 1 + 0.45 * sst(0, 0.05 * s, v.x); v.z *= 1 - 0.45 * sst(0, 0.05 * s, v.x); } }), v => mix(CLAY[0], CLAY[1], 0.5 + 0.5 * n3(v.x * 60, v.y * 60, v.z * 60) + (abs(v.y - 0.013 * s) < 0.004 * s ? -0.5 : 0)), 0, [x, y + 0.011 * s, z], [0, yaw, 0]);
  A.add(new THREE.CircleGeometry(0.03 * s, 10).rotateX(-PI / 2), '#3a1a08', 0.15, [x, y + 0.032 * s, z]);
  const fx = x + c * 0.055 * s, fz = z - sn * 0.055 * s, fy = y + 0.03 * s;
  tongue(A, fx, fy, fz, 0.085 * s, 0.017 * s, [0, 0], x * 7 + z, 0.7);
  A.flames.push(KIT.flameGeo(fx, fy, fz, 0.02));   // invisible: only so the altar hangs a lamp light here
}
// a painted pot (olla): glossy orange-brown clay, a broad dark band with ochre triangles and zigzags, dark lines
function paintedPot(A, x, y, z, s = 1, kind = 0) {
  const prof = (kind ? [[0.001, 0], [0.07, 0.004], [0.14, 0.06], [0.16, 0.13], [0.13, 0.2], [0.09, 0.23], [0.1, 0.26], [0.085, 0.262], [0.075, 0.22], [0.001, 0.2]] : [[0.001, 0], [0.06, 0.003], [0.15, 0.08], [0.17, 0.16], [0.14, 0.26], [0.08, 0.31], [0.085, 0.34], [0.07, 0.342], [0.065, 0.3], [0.001, 0.28]]).map(([r, h]) => [r * s, h * s]);
  const H = prof[prof.length - 4][1], ph = A.R() * 6;
  const outN = prof.length - 3, fine = [];
  for (let i = 0; i < outN - 1; i++) for (let k = 0; k < 4; k++) { const u = k / 4, [r0, h0] = prof[i], [r1, h1] = prof[i + 1]; fine.push([r0 + (r1 - r0) * u, h0 + (h1 - h0) * u]); }
  fine.push(...prof.slice(outN - 1));
  const DK = '#2a120a', OC = '#dc9c50';
  A.add(lathe(fine, 34), v => {
    const u = v.y / H, a = atan2(v.x, v.z) + ph, clay = mix('#8a3816', '#d0743a', 0.45 + 0.35 * n3(v.x * 40, v.y * 40, v.z * 40) + 0.2 * (u - 0.5));
    if (u > 0.92 || u < 0.08) return mix('#5a2010', '#8a3a18', 0.5 + 0.5 * n3(v.x * 50, v.y * 50, 2));
    if (abs(u - 0.36) < 0.012 || abs(u - 0.68) < 0.012) return OC;
    if (abs(u - 0.33) < 0.014 || abs(u - 0.71) < 0.014 || abs(u - 0.86) < 0.012) return DK;
    if (u > 0.37 && u < 0.67) { const fr = ((a / TAU * (kind ? 7 : 9)) % 1 + 1) % 1, uu = (u - 0.37) / 0.3, tri = fr < 0.5 ? fr * 2 : 2 - fr * 2;
      if (abs(uu - tri) < 0.09) return OC; if (uu < tri * 0.7 && uu > tri * 0.3 && abs(fr - 0.5) < 0.1) return '#a83a1a'; return DK; }
    if (u > 0.74 && u < 0.84) { const fr = ((a / TAU * 22) % 1 + 1) % 1; if (fr < 0.35 && abs(u - 0.79) < 0.03) return DK; }
    return clay;
  }, 0, [x, y, z], [0, 0, 0]);
}
// a heap of turquoise lumps, veined with dark matrix
function turquoise(A, x, y, z, n = 7, s = 1) {
  for (let k = 0; k < n; k++) { const a = A.R() * TAU, d = 0.08 * s * sqrt(A.R()), r = (0.022 + 0.022 * A.R()) * s; A.add(warp(new THREE.IcosahedronGeometry(r, 1), v => { v.y *= 0.7; v.x *= 1 + 0.25 * n3(v.x * 90, v.y * 90, 1); v.z *= 1 + 0.2 * n3(2, v.y * 80, v.z * 80); }), v => [mix(pick(A, TURQ), '#1e2a22', 0.55 * sst(0.45, 0.6, abs(n3(v.x * 160, v.y * 160, v.z * 160)))), -0.4], 0, [x + cos(a) * d, y + r * 0.55 + (k > n / 2 ? r * 0.7 : 0), z + sin(a) * d], [A.R() * 3, A.R() * 3, 0]); }
}
// a big feather laid from p along dir (unit V3), length L: white vane, a dark bar, a red tip; roll turns it on its quill
function featherAlong(A, p, dir, L, roll = 0, cols = ['#f2ebe0', '#b82a1c', '#3a1a12']) {
  const W = L * 0.2, g = new THREE.PlaneGeometry(W, L, 2, 10), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const u = q.getY(i) / L + 0.5; q.setX(i, q.getX(i) * (0.35 + 0.65 * sst(0, 0.25, u)) * (1 - 0.7 * sst(0.7, 1, u))); q.setY(i, u * L); q.setZ(i, 0.025 * L * sin(u * 3) + 0.04 * L * abs(q.getX(i)) / W); }
  g.computeVertexNormals();
  const up = abs(dir.y) > 0.95 ? V3(1, 0, 0) : V3(0, 1, 0), side = V3().crossVectors(dir, up).normalize(), nrm = V3().crossVectors(side, dir).normalize();
  const M = new THREE.Matrix4().makeBasis(side, dir, nrm).premultiply(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)).multiply(new THREE.Matrix4().makeRotationY(roll));
  addM(A, g, v => { const u = v.y / L, x = v.x / W; return u > 0.72 ? mix(cols[1], '#e04a30', 0.5 + 0.5 * sin(v.y * 200)) : u > 0.62 ? cols[2] : mix(cols[0], '#c8b8a0', 0.35 + 0.35 * sin(v.y * 220 + x * 3)); }, 0, M, true);
  addM(A, tube([V3(0, -0.04, 0), V3(0, L * 0.85, 0.004 * L)], 0.004, 6, 4), '#ece0c8', 0, M);
}
// a little bundle of feathers: k feathers fanned from p along dir, tied with red cord and a turquoise bead
function featherBundle(A, p, dir, L, n = 4, spread = 0.18) {
  const d0 = dir.clone().normalize(), side = V3().crossVectors(d0, V3(0, 1, 0)).normalize();
  for (let k = 0; k < n; k++) { const t = n > 1 ? k / (n - 1) - 0.5 : 0, d = d0.clone().addScaledVector(side, t * spread * 2).normalize(); featherAlong(A, p.clone().addScaledVector(side, t * 0.03), d, L * (1 - 0.12 * abs(t) * 2), t * 0.6); }
  A.add(new THREE.TorusGeometry(0.028, 0.008, 5, 12), '#a8182c', 0.05, [p.x + d0.x * 0.05, p.y + d0.y * 0.05, p.z + d0.z * 0.05], [PI / 2 + 0.3, 0, 0]);
  A.add(new THREE.IcosahedronGeometry(0.022, 1), TURQ[1], -0.5, [p.x + d0.x * 0.02, p.y + d0.y * 0.02 + 0.02, p.z + d0.z * 0.02]);
}
// the copper sun disc, built facing +z in its own frame: a hammered disc with a rim, sixteen rays, a sun face
function sunDisc(A, M, R) {
  const hammer = v => mix('#6a2a12', '#f0a060', 0.45 + 0.25 * sin(hypot(v.x, v.y) * 80) + 0.2 * n3(v.x * 40, v.y * 40, 3));
  addM(A, new THREE.CylinderGeometry(R, R, 0.035, 64).rotateX(PI / 2), v => [hammer(v), -0.35], 0, M);
  addM(A, new THREE.TorusGeometry(R, 0.022, 6, 64), COPPER, -0.45, M);
  addM(A, new THREE.TorusGeometry(R * 0.9, 0.008, 4, 64).translate(0, 0, 0.018), COPPER, -0.45, M);
  // rays: a sixteen-pointed star of raised copper, long and short
  const st = new THREE.Shape(); for (let i = 0; i < 32; i++) { const a = i * PI / 16, r = i % 2 ? R * 0.42 : (i % 4 ? R * 0.74 : R * 0.84); st[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r); } st.closePath();
  addM(A, new THREE.ExtrudeGeometry(st, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 }).translate(0, 0, 0.012), v => [mix('#8a3a16', '#ffb070', 0.4 + 0.5 * hypot(v.x, v.y) / R), -0.5], 0, M);
  // the face: a domed boss, brows, eyes, nose, a mouth
  const r0 = R * 0.4;
  addM(A, warp(new THREE.SphereGeometry(r0, 28, 14, 0, TAU, 0, PI / 2).rotateX(PI / 2), v => { v.z *= 0.32; }).translate(0, 0, 0.032), v => [mix('#7a3014', '#ffb878', 0.5 + 0.4 * v.z / (r0 * 0.32) - 0.25 * sst(0.7, 1, hypot(v.x, v.y) / r0)), -0.55], 0, M);
  for (const sx of [-1, 1]) {
    addM(A, ell(r0 * 0.17, r0 * 0.08, r0 * 0.07, 10, 6), '#4a1a0a', 0, M.clone().multiply(new THREE.Matrix4().makeTranslation(sx * r0 * 0.36, r0 * 0.16, 0.032 + r0 * 0.28)));
    addM(A, tube([V3(sx * r0 * 0.6, r0 * 0.28, 0.032 + r0 * 0.24), V3(sx * r0 * 0.36, r0 * 0.38, 0.032 + r0 * 0.3), V3(sx * r0 * 0.1, r0 * 0.3, 0.032 + r0 * 0.31)], r0 * 0.035, 8, 4), COPPER, -0.4, M);
  }
  addM(A, ell(r0 * 0.09, r0 * 0.2, r0 * 0.08, 8, 6), '#c86a34', -0.4, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, -r0 * 0.04, 0.032 + r0 * 0.31)));
  addM(A, tube([V3(-r0 * 0.3, -r0 * 0.36, 0.032 + r0 * 0.25), V3(0, -r0 * 0.48, 0.032 + r0 * 0.27), V3(r0 * 0.3, -r0 * 0.36, 0.032 + r0 * 0.25)], r0 * 0.04, 10, 4), '#4a1a0a', 0, M);
}
// a cloth runner lying on a tread and falling over its edge down the battered wall below. In the face's own frame (x
// along the face, +z outward), then turned by yaw. wall: { y0, y1, hw0, hw1 } of the wall it hangs over.
function drape(A, o) {
  const { x, yaw = 0, wall, back = 0.24, drop, w = 0.4, cols = ['#5a0812', '#8e1622'], gold = '#d8a84a' } = o, top = wall.y1, edge = wall.hw1;
  const cr = 0.025, L = back + PI / 2 * cr + drop, nu = 22, nv = Math.ceil(L / 0.014), g = new THREE.PlaneGeometry(w, L, nu, nv);
  const pos = g.attributes.position, c = new Float32Array(pos.count * 3), gl = new Float32Array(pos.count), Rm = new THREE.Matrix4().makeRotationY(yaw), v = V3();
  const wz = y => wall.hw0 + (wall.hw1 - wall.hw0) * (y - wall.y0) / (wall.y1 - wall.y0);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), t = L / 2 - pos.getY(i), e = abs(px) / (w / 2); let y, z;
    if (t < back) { y = top + 0.007 + 0.003 * sin(px * 31 + t * 9); z = edge - back + t; }
    else if (t < back + PI / 2 * cr) { const a = (t - back) / cr; y = top + 0.007 - cr + cos(a) * cr; z = edge + sin(a) * cr; }
    else { const h = t - back - PI / 2 * cr; y = top + 0.007 - cr - h; z = wz(y) + cr * 0.6 + 0.012 * sin(px * 21 + 1) * sst(0, 0.4, h / drop) * sst(0.4, 1, e) + 0.03 * sst(0.5, 1, h / drop) * (0.5 + 0.5 * sin(px * 9)); }
    const hem = t > L - 0.001 ? -0.04 * abs(sin(px / w * PI * 4)) : 0;
    v.set(x + px, y + hem, z).applyMatrix4(Rm); pos.setXYZ(i, v.x, v.y, v.z);
    // pattern: a dark edge, a gold border, a thin flame-red line inside it, and down the middle a chain of gold
    // diamonds with flame-red hearts on the deep red ground
    const ty = t - back, lx = abs(px), ly = abs(((ty / 0.24) % 1 + 1) % 1 - 0.5) * 0.24, m = lx / (w * 0.3) + ly / 0.11;
    let k = mix(cols[0], cols[1], 0.5 + 0.2 * sin(px * 60 + t * 30) + 0.25 * n3(px * 9, t * 9, 1)), gg = 0;
    if (e > 0.92) k = C('#3a0408');
    else if (e > 0.76) { k = C(gold); gg = 0.18; }
    else if (e > 0.66) k = C('#c8341e');
    else if (ty > -0.05 && abs(m - 0.78) < 0.17) { k = C(gold); gg = 0.15; }
    else if (ty > -0.05 && m < 0.38) { k = C('#e05a24'); gg = 0.1; }
    if (t > L - 0.11 && t < L - 0.07) { k = C(gold); gg = 0.2; }
    c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; gl[i] = gg;
  }
  g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('glow', new THREE.BufferAttribute(gl, 1)); A.thin.push(g);
  // fringe along the hem
  const yH = top + 0.007 - cr - drop, zH = wz(yH) + cr * 0.6 + 0.03 * sst(0.5, 1, 1);
  for (let k = 0; k < 13; k++) { const px = -w / 2 + w * (k + 0.5) / 13, yy = yH - 0.04 * abs(sin(px / w * PI * 4)), zz = zH + 0.03 * (0.5 + 0.5 * sin(px * 9)) - 0.015;
    const a = V3(x + px - 0.007, yy, zz + 0.003).applyMatrix4(Rm), b = V3(x + px + 0.007, yy, zz + 0.003).applyMatrix4(Rm), d = V3(x + px, yy - 0.06, zz + 0.006).applyMatrix4(Rm); A.soup.tri(a, b, d, k % 2 ? gold : '#a8182c', 0.15); }
}
const C = c => (typeof c === 'string' ? KIT.C(c) : c);
// a brass bell hung on a short cord from p: a light turned bell (crown, waist, flared lip) and a clapper
function hangBell(A, p, L = 0.07, s = 0.045) {
  A.add(KIT.wire([p, V3(p.x, p.y - L, p.z)], 0.0028, '#a8182c', 0, 3, 3), null);
  A.add(lathe([[0.001, s * 1.25], [s * 0.3, s * 1.2], [s * 0.42, s * 0.95], [s * 0.45, s * 0.5], [s * 0.62, s * 0.12], [s * 0.72, 0], [s * 0.6, 0.002], [s * 0.4, s * 0.3], [s * 0.001, s * 1.0]], 12), BRASSC, -0.3, [p.x, p.y - L - s * 1.25, p.z]);
  A.add(new THREE.IcosahedronGeometry(s * 0.16, 0), '#6a4a1a', 0, [p.x, p.y - L - s * 1.2, p.z]);
  A.add(new THREE.IcosahedronGeometry(0.013, 0), BRASSC, -0.2, [p.x, p.y + 0.004, p.z]);
}
// cords with bells swagged along one face of a wall: pegs at local xs, at the height y; turned by yaw. A thick red
// rope, Kore's red and gold thread beside it, a bell at every peg and one at the low point of every swag
function swags(A, xs, wall, yaw, sag) {
  const Rm = new THREE.Matrix4().makeRotationY(yaw), y = wall.y1 - 0.14, wz = yy => wall.hw0 + (wall.hw1 - wall.hw0) * (yy - wall.y0) / (wall.y1 - wall.y0) + 0.035;
  const pts = xs.map(x => V3(x, y, wz(y)).applyMatrix4(Rm));
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], b = pts[k + 1], rope = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10, p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); rope.push(p); }
    A.add(tube(rope, 0.011, 20, 5), v => mix('#7a0c16', '#c02a2a', 0.5 + 0.5 * sin((v.x + v.z) * 160 + v.y * 160)), 0.04);
    P.threads(A, a.clone().add(V3(0, 0.012, 0)), b.clone().add(V3(0, 0.012, 0)), sag * 0.9, 0);
    hangBell(A, rope[5], 0.04 + 0.03 * A.R(), 0.042);
  }
  for (const p of pts) { A.add(new THREE.IcosahedronGeometry(0.02, 0), BRASSC, -0.2, [p.x, p.y, p.z]); hangBell(A, p, 0.06 + 0.03 * A.R(), 0.036); }
}

export function dress(A, M) {
  const T = M.tiers, PL = M.plinth, W = i => ({ y0: T[i].y0, y1: T[i].y, hw0: T[i].foot, hw1: T[i].hw });
  // ---------------------------------------------------------------- the summit: the brazier, the copper sun, the incense
  A.sec('summit');
  const ytop = T[2].y;
  brazier(A, 0, ytop, -0.05);
  {
    const R = 0.4, lean = -14 * DEG, yaw = 0.3, bx = -0.72, by = T[1].y, bz = 1.26;
    sunDisc(A, M4(bx - sin(lean) * 0 , by + R * cos(lean) + 0.01, bz + R * sin(lean), lean, yaw, 0), R);
    A.add(new THREE.BoxGeometry(0.3, 0.04, 0.08), '#3a1a10', 0, [bx, by + 0.02, bz + 0.03], [0, yaw, 0]);   // a wedge under its foot
  }
  // the incense bowl: a copper bowl of glowing embers on the right, a thin smoke rising
  { const x = 0.62, z = 0.42, y = ytop;
    A.add(lathe([[0.001, 0], [0.06, 0], [0.06, 0.03], [0.14, 0.06], [0.2, 0.13], [0.21, 0.15], [0.19, 0.15], [0.13, 0.09], [0.001, 0.08]], 30), COPPER, -0.2, [x, y, z]);
    embers(A, x, y + 0.1, z, 0.14, 14, 1.2); A.add(new THREE.CircleGeometry(0.16, 20).rotateX(-PI / 2), '#ff6a1a', -1.0, [x, y + 0.115, z]);
    A.smokes.push(KIT.smokeGeo(x, y + 0.16, z, A.R, 1.8, 0.05)); }
  // lilac candles and pots at the summit's corners, feathers in the pot at the back left
  candleCluster(A, -0.68, ytop, 0.62, 3, KIT.WAX.lilac, { spread: 0.09, hmin: 0.12, hmax: 0.3, r: 0.04 });
  candleCluster(A, 0.66, ytop, 0.7, 2, KIT.WAX.lilac, { spread: 0.07, hmin: 0.1, hmax: 0.24, r: 0.038 });
  paintedPot(A, -0.6, ytop, -0.42, 1.05, 0);
  featherBundle(A, V3(-0.6, ytop + 0.3, -0.42), V3(-0.3, 1, 0.25), 0.62, 3, 0.2);
  for (const [sx, sz] of [[-1, -1], [1, -1]]) oilLamp(A, sx * (T[2].hw - 0.14), ytop, sz * (T[2].hw - 0.14), atan2(-sz, sx), 1.4);

  // ---------------------------------------------------------------- cloth runners over the tier edges
  A.sec('cloth');
  for (const [i, x, w, dropK, yaw] of [[0, -1.42, 0.44, 0.72, 0], [0, 1.5, 0.44, 0.68, 0], [1, -1.0, 0.4, 0.7, 0], [1, 1.05, 0.4, 0.74, 0], [2, 0.6, 0.32, 0.66, 0],
    [0, 1.1, 0.44, 0.7, -PI / 2], [0, 1.1, 0.44, 0.7, PI / 2], [1, 0.8, 0.4, 0.72, -PI / 2], [1, 0.8, 0.4, 0.7, PI / 2], [2, 0.4, 0.3, 0.6, PI / 2], [0, 0.6, 0.44, 0.7, PI], [1, -0.5, 0.4, 0.7, PI]])
    drape(A, { x, yaw, wall: W(i), w, drop: (T[i].y - T[i].y0) * dropK, back: 0.2 + 0.06 * A.R() });

  // ---------------------------------------------------------------- red cords and brass bells along every tier
  A.sec('bells');
  for (const yaw of [0, PI / 2, -PI / 2, PI]) {
    swags(A, [-1.95, -1.3, -0.65, 0, 0.65, 1.3, 1.95], W(0), yaw, 0.12);
    swags(A, [-1.38, -0.7, 0, 0.7, 1.38], W(1), yaw, 0.1);
    swags(A, [-0.8, -0.27, 0.27, 0.8], W(2), yaw, 0.08);
  }

  // ---------------------------------------------------------------- the treads: oil lamps all round, candles, pots, turquoise, feathers
  A.sec('steps');
  const treads = [[PL.y, (PL.hw + T[0].foot) / 2 + 0.06, PL.hw, 9], [T[0].y, (T[0].hw + T[1].foot) / 2 + 0.05, T[0].hw, 7], [T[1].y, (T[1].hw + T[2].foot) / 2 + 0.05, T[1].hw, 5]];
  treads.forEach(([y, mid, half, n], ti) => {
    for (let side = 0; side < 4; side++) {
      const yaw = side * PI / 2;
      for (let k = 0; k < n; k++) {
        const u = -half * 0.86 + (k + 0.5) * 2 * half * 0.86 / n, x = u * cos(yaw) + mid * sin(yaw), z = -u * sin(yaw) + mid * cos(yaw);
        if (side === 0 && ti === 1 && abs(u) < 0.3) continue;    // the bowl of embers sits there
        if (side === 0 && ti === 2 && u < -0.4) continue;        // the sun disc stands there
        oilLamp(A, x, y, z, yaw - PI / 2, 1.5);
      }
    }
  });
  const y0 = PL.y, y1 = T[0].y, y2 = T[1].y, zP = (PL.hw + T[0].foot) / 2, z1 = (T[0].hw + T[1].foot) / 2, z2 = (T[1].hw + T[2].foot) / 2;
  // the plinth
  candleCluster(A, -2.4, y0, zP + 0.05, 4, KIT.WAX.lilac, { spread: 0.13, hmin: 0.12, hmax: 0.36, r: 0.042 });
  candleCluster(A, 2.35, y0, zP + 0.02, 3, KIT.WAX.lilac, { spread: 0.11, hmin: 0.12, hmax: 0.34, r: 0.042 });
  candleCluster(A, -2.45, y0, 1.2, 3, KIT.WAX.lilac, { spread: 0.1, hmin: 0.1, hmax: 0.3, r: 0.045 });
  paintedPot(A, -2.05, y0, zP - 0.1, 1.7, 0); paintedPot(A, -1.55, y0, zP + 0.12, 1.15, 1); paintedPot(A, 1.95, y0, zP - 0.05, 1.05, 1); paintedPot(A, 2.45, y0, -0.9, 1.3, 0);
  turquoise(A, -1.8, y0, zP + 0.22, 8, 1.8); turquoise(A, 1.75, y0, zP + 0.22, 7, 1.6); turquoise(A, -0.95, y0, zP + 0.25, 5, 1.4);
  featherBundle(A, V3(1.35, y0 + 0.06, zP + 0.08), V3(-0.85, 0.28, 0.12), 0.85, 4, 0.12);
  // tier one's tread
  candleCluster(A, -1.9, y1, z1, 3, KIT.WAX.lilac, { spread: 0.1, hmin: 0.12, hmax: 0.34, r: 0.04 });
  candleCluster(A, 1.6, y1, z1 + 0.04, 3, KIT.WAX.lilac, { spread: 0.1, hmin: 0.12, hmax: 0.32, r: 0.04 });
  paintedPot(A, -1.45, y1, z1 - 0.02, 1.2, 1); paintedPot(A, 1.95, y1, z1 - 0.05, 1.4, 0); paintedPot(A, 1.0, y1, z1 + 0.05, 0.95, 1);
  turquoise(A, -1.05, y1, z1 + 0.12, 7, 1.6); turquoise(A, 1.3, y1, z1 + 0.14, 6, 1.5);
  P.TOUCH.feathers(A, [[-0.55, y1, z1 + 0.05], [0.62, y1, z1 + 0.05]]);
  // the bowl of embers on the front of tier one's tread
  { const y = y1, z = z1;
    A.add(lathe([[0.001, 0], [0.1, 0], [0.18, 0.05], [0.24, 0.12], [0.25, 0.15], [0.23, 0.15], [0.17, 0.08], [0.001, 0.07]], 30), v => mix(CLAY[0], '#d89060', 0.4 + 0.3 * n3(v.x * 40, v.y * 40, v.z * 40) + (abs(v.y - 0.12) < 0.012 ? 0.5 : 0)), 0, [0, y, z]);
    embers(A, 0, y + 0.09, z, 0.18, 18, 1.1); tongue(A, 0, y + 0.1, z, 0.2, 0.05, [0.01, 0], 2, 0.8); tongue(A, 0.06, y + 0.1, z + 0.03, 0.13, 0.035, [0.02, 0.01], 4, 0.7);
    A.flames.push(KIT.flameGeo(0, y + 0.12, z, 0.02)); }
  // tier two's tread
  candleCluster(A, 0.5, y2, z2 + 0.02, 3, KIT.WAX.lilac, { spread: 0.08, hmin: 0.1, hmax: 0.26, r: 0.042 });
  candleCluster(A, -1.3, y2, z2 + 0.04, 2, KIT.WAX.lilac, { spread: 0.07, hmin: 0.1, hmax: 0.22, r: 0.04 });
  paintedPot(A, -1.22, y2, z2 - 0.2, 0.95, 0); paintedPot(A, 1.3, y2, z2 - 0.05, 1.0, 1);
  turquoise(A, 1.05, y2, z2 + 0.12, 5, 1.3);

  // ---------------------------------------------------------------- the ground: wet red rock, puddles, purple shrubs
  A.sec('ground');
  const F = PL.foot;
  // the mesa rock round the plinth: a ragged apron of dark red stone, cracked into slabs, wet
  A.add(warp(new THREE.RingGeometry(F - 0.05, 6.2, 96, 14).rotateX(-PI / 2), v => { const r = hypot(v.x, v.z), an = atan2(v.z, v.x), k = sst(F + 0.3, 6.2, r);
      const out = 1 - k * (0.22 + 0.12 * sin(an * 5 + 1) + 0.08 * sin(an * 11 + 2) + 0.05 * sin(an * 23)); v.x *= out; v.z *= out; v.y = 0.004 + 0.012 * n3(v.x * 2, 0, v.z * 2) * k; }),
    v => { const c = abs(n3(v.x * 2.2, 3, v.z * 2.2)) < 0.03 || abs(n3(v.x * 1.1 + 4, 7, v.z * 1.1)) < 0.025; return mix('#3a0e0a', '#a03c2a', c ? 0.05 : 0.35 + 0.35 * n3(v.x * 3, 1, v.z * 3) + 0.15 * n3(v.x * 11, 2, v.z * 11)); }, 0);
  for (const [x, z, rx, rz, a] of [[-1.2, F + 0.7, 0.7, 0.35, 0.2], [0.9, F + 0.9, 0.9, 0.4, -0.3], [-2.9, F + 0.4, 0.5, 0.3, 0.8], [2.7, F + 0.6, 0.6, 0.32, -0.6], [3.4, 0.4, 0.4, 0.7, 0], [-3.4, -0.5, 0.45, 0.8, 0.3], [0.2, F + 1.6, 0.5, 0.25, 0.1]]) {
    const g = warp(new THREE.CircleGeometry(1, 28).rotateX(-PI / 2), v => { const an = atan2(v.z, v.x), k = 1 + 0.25 * sin(an * 3 + x) + 0.12 * sin(an * 7 + z); v.x *= k; v.z *= k; });
    A.add(g, v => [mix('#140c1e', '#3a2a58', 0.3 + 0.4 * sst(0.2, 1, hypot(v.x, v.z)) + 0.2 * n3(v.x * 5, 0, v.z * 5)), 0.06], 0, [x, 0.022, z], [0, a, 0], [rx, 1, rz]);
  }
  for (let k = 0; k < 18; k++) { const a = (k * 21 + 8) * DEG, r = 3.6 + A.R() * 1.6; A.add(KIT.rock(0.14 + A.R() * 0.35, 0.08 + A.R() * 0.22, 0.12 + A.R() * 0.3, k + 9, 3, 0.18), v => mix('#2a0a0a', '#8a3022', 0.35 + 0.25 * sin(v.y * 30) * 0.5 + 0.3 * n3(v.x * 6, v.y * 6, v.z * 6)), 0, [sin(a) * r, 0.03, cos(a) * r], [0, A.R() * 3, 0]); }
  for (const [a, r, s] of [[-47, 4.2, 1.2], [46, 4.3, 1.1], [-75, 4.2, 1.3], [80, 4.0, 1.2], [140, 4.0, 1.1], [-150, 4.3, 1.2], [15, 4.6, 0.9], [-12, 4.8, 1.0]])
    P.lilacBush(A, sin(a * DEG) * r, 0, cos(a * DEG) * r, s, ['#9a62d0', '#b88ae8', '#7a42b0']);
  for (let k = 0; k < 40; k++) { const a = A.R() * TAU, r = 3.3 + A.R() * 2.0; KIT.flower(A, sin(a) * r, 0, cos(a) * r, 0.05 + A.R() * 0.14, { col: pick(A, ['#b07ae0', '#d0a0f0', '#8a52c0']), s: 0.8 + A.R() * 0.5 }); }
  void floor; void min; void lerp;
}
