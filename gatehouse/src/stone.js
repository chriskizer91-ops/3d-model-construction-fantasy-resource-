// Stone pieces: one function lays a single dressed stone. Its face is chiselled
// (pillowed, pitted, a chipped corner now and then), its arrises are bevelled, and its
// sides and back are real so a stone reads correctly when the wall around it is gone.
import * as THREE from 'three';
import { fbm, noise3, hex, mix3, clamp, smooth } from './util.js';

const PAL = {
  mauve: hex(0x6a5466), lilac: hex(0x625672), warm: hex(0x6e5c5e), cool: hex(0x56526a), pale: hex(0x7e6e80),
  lichen: hex(0xa88a3e), lichen2: hex(0xc49d4a), moss: hex(0x56662a), mossDark: hex(0x34401c),
  damp: hex(0x2c2230), core: hex(0x2e2629), mortar: hex(0x4a4038),
};
export { PAL };
const BASES = [PAL.mauve, PAL.lilac, PAL.warm, PAL.cool, PAL.pale, PAL.mauve];

// Colour of stone at a world point. seed picks the block's own tone; edge darkens arrises.
export function stoneColor(x, y, z, ny, seed, edge, opts = {}) {
  const b0 = BASES[Math.floor(seed * BASES.length) % BASES.length];
  const b1 = BASES[Math.floor(seed * 17.3) % BASES.length];
  let c = mix3(b0, b1, (seed * 7.1) % 1 * 0.5);
  const m = fbm(x * 1.9, y * 1.9, z * 1.9, 4);                // mottling
  const sp = noise3(x * 23, y * 23, z * 23);                   // grain speckle
  const k = 1 + m * 0.5 + sp * 0.12 + (seed - 0.5) * 0.22;
  c = [c[0] * k, c[1] * k, c[2] * k];
  // ochre/gold lichen: speckled rosettes, clustered by a slow field, more on upward faces
  const field = fbm(x * 0.6 + 11, y * 0.6, z * 0.6 - 4, 3) + ny * 0.15 + (opts.lichen || 0);
  const dots = noise3(x * 9.5 + 3, y * 9.5, z * 9.5 - 1) + 0.5 * noise3(x * 21, y * 21 + 7, z * 21);
  const lt = smooth(0.15, 0.45, dots + field * 1.4) ;
  c = mix3(c, mix3(PAL.lichen, PAL.lichen2, smooth(-0.3, 0.3, sp)), lt * 0.7);
  // moss: in small patches, on top faces, low on the wall
  const mossN = fbm(x * 2.6 - 7, y * 1.8 + 3, z * 2.6, 3);
  const mossT = clamp(smooth(0.22, 0.4, mossN + ny * 0.22 + (y < 2.0 ? (2.0 - y) * 0.15 : 0) + (opts.moss || 0)), 0, 1);
  c = mix3(c, mix3(PAL.moss, PAL.mossDark, smooth(-0.2, 0.3, sp + m)), mossT * 0.75);
  // damp darkening near the foot
  if (y < 1.2) c = mix3(c, PAL.damp, (1.2 - Math.max(y, 0)) * 0.25);
  const e = (edge ? (opts.edgeDark || 0.55) : 1) * (opts.shade || 1);
  return [c[0] * e, c[1] * e, c[2] * e];
}

// ---------------------------------------------------------------------------
// Generic dressed block in a local frame.
//   L(a, b, c) -> [x,y,z]: a along the face (0..A), b up the face (0..Bh), c outward (+ = proud)
//   The face sits at c = 0 and the back at c = -depth.
// opts: nu, nv, bevel, pillow, rough, chip, seed, colorFn, sideRough (for rubble)
// Every stone also leaves a collision box (its 8 corners), so walk mode collides with real stones.
export const COLLIDE = [];
export function addHexa(pts) { COLLIDE.push(pts); }
const _v = new THREE.Vector3();
export function addBlock(B, L, A, Bh, depth, o) {
  if (!(A > 0.06) || !(Bh > 0.04) || !(depth > 0.01)) return;   // slivers are not stones
  const nu = o.nu || 9, nv = o.nv || 6;
  const bev = Math.min(o.bevel ?? 0.025, A * 0.3, Bh * 0.3);
  const eu = bev / A, ev = bev / Bh;
  const U = [0, eu], V = [0, ev];
  for (let i = 1; i < nu - 3; i++) U.push(eu + (1 - 2 * eu) * i / (nu - 3));
  U.push(1 - eu, 1);
  for (let j = 1; j < nv - 3; j++) V.push(ev + (1 - 2 * ev) * j / (nv - 3));
  V.push(1 - ev, 1);
  const NU = U.length, NV = V.length;
  const seed = o.seed;
  const pil = o.pillow ?? 0.018, rough = o.rough ?? 0.010;
  // chipped corner: a shallow scoop at one corner
  const chip = o.chip ? { u: seed > 0.5 ? 0.08 : 0.92, v: (seed * 13) % 1 > 0.5 ? 0.1 : 0.9, r: 0.22 + 0.15 * ((seed * 7) % 1), d: 0.03 + 0.03 * ((seed * 3) % 1) } : null;
  const xf = o.matrix || null;
  const P = (a, b, c) => { const p = L(a, b, c); if (xf) { _v.set(p[0], p[1], p[2]).applyMatrix4(xf); return [_v.x, _v.y, _v.z]; } return p; };
  if (!o.noCollide) addHexa([P(0, 0, -depth), P(A, 0, -depth), P(A, Bh, -depth), P(0, Bh, -depth), P(0, 0, 0), P(A, 0, 0), P(A, Bh, 0), P(0, Bh, 0)]);
  const colorFn = o.colorFn || ((p, ny, edge) => stoneColor(p[0], p[1], p[2], ny, seed, edge, o.colorOpts || {}));
  // face grid
  const pts = [], cols = [];
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const u = U[i], v = V[j];
    const edge = i === 0 || i === NU - 1 || j === 0 || j === NV - 1;
    const p0 = L(u * A, v * Bh, 0);
    let c = edge ? -bev : 0;
    if (!edge) {
      c += pil * Math.pow(Math.sin(Math.PI * u) * Math.sin(Math.PI * v), 0.6);
      c += rough * fbm(p0[0] * 3.3 + seed * 50, p0[1] * 3.3, p0[2] * 3.3, 3);
      c += rough * 0.6 * noise3(p0[0] * 11, p0[1] * 11, p0[2] * 11 + seed * 9);
      if (chip) { const du = (u - chip.u) * A, dv = (v - chip.v) * Bh; const dd = Math.sqrt(du * du + dv * dv) / chip.r; if (dd < 1) c -= chip.d * (1 - dd * dd); }
    } else c += rough * 0.4 * noise3(p0[0] * 7, p0[1] * 7, p0[2] * 7);
    const p = P(u * A, v * Bh, c);
    pts.push(p);
    cols.push(colorFn(p, o.upNy ?? 0, edge || (chip && Math.hypot((u - chip.u) * A, (v - chip.v) * Bh) < chip.r * 0.8)));
  }
  const base = B.addVerts(pts, cols);
  const flip = o.flip || false;
  for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NU - 1; i++) {
    const a = base + j * NU + i, b = a + 1, c = a + NU + 1, d = a + NU;
    if (!flip) B.quad(a, b, c, d); else B.quad(a, d, c, b);
  }
  // perimeter (CCW seen from the face)
  const ring = [];
  for (let i = 0; i < NU - 1; i++) ring.push([i, 0]);
  for (let j = 0; j < NV - 1; j++) ring.push([NU - 1, j]);
  for (let i = NU - 1; i > 0; i--) ring.push([i, NV - 1]);
  for (let j = NV - 1; j > 0; j--) ring.push([0, j]);
  const sr = o.sideRough || 0;
  const fr = [], bk = [], fc = [], bc = [];
  for (const [i, j] of ring) {
    const p = pts[j * NU + i]; fr.push(p);
    const u = U[i], v = V[j];
    let jitter = 0;
    if (sr) { const q = L(u * A, v * Bh, -depth); jitter = sr * noise3(q[0] * 5 + seed, q[1] * 5, q[2] * 5); }
    const q = P(u * A, v * Bh, -depth + jitter);
    bk.push(q);
    const sc = colorFn(p, 0, true); fc.push(sc);
    bc.push(colorFn(q, 0, true).map((x) => x * 0.8));
  }
  const fb = B.addVerts(fr, fc), bb = B.addVerts(bk, bc);
  const n = ring.length;
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n;
    if (!flip) B.quad(fb + k, bb + k, bb + k1, fb + k1); else B.quad(fb + k, fb + k1, bb + k1, bb + k);
  }
  // back: fan from centroid
  let cx = 0, cy = 0, cz = 0; for (const q of bk) { cx += q[0]; cy += q[1]; cz += q[2]; }
  const cb = B.addVerts([[cx / n, cy / n, cz / n]], [bc[0]]);
  for (let k = 0; k < n; k++) { const k1 = (k + 1) % n; if (!flip) B.tri(cb, bb + k1, bb + k); else B.tri(cb, bb + k, bb + k1); }
  B.pieces++;
}

// Local frame for a stone on a curved (battered) wall face.
//  side +1 = outside face (faces away from the axis), -1 = inside face.
export function curvedFrame(th0, y0, rFace, side, rRef) {
  // a is arc length measured at rRef; outward c is along +side*radial
  const sgn = side > 0 ? 1 : -1;
  return (a, b, c) => {
    const th = th0 + sgn * a / rRef;     // inside faces run the other way so the face is still CCW
    const y = y0 + b;
    const r = rFace(y) + side * c;
    return [r * Math.sin(th), y, r * Math.cos(th)];
  };
}

// Flat frame from a matrix (for rubble, sills, treads, slabs)
export function boxFrame(m, A, Bh, D) {
  // local box centred at the origin; face at +z
  const v = new THREE.Vector3();
  return (a, b, c) => { v.set(a - A / 2, b - Bh / 2, D / 2 + c).applyMatrix4(m); return [v.x, v.y, v.z]; };
}

// A whole rough block (all six faces dressed) built from six addBlock faces would be heavy;
// instead: a rounded, noise-displaced box for rubble and fallen stones.
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const rbCache = new Map();
export function rubbleGeo(seg = 2) {
  if (!rbCache.has(seg)) rbCache.set(seg, new RoundedBoxGeometry(1, 1, 1, seg, 0.06));
  return rbCache.get(seg);
}
export function addRubble(B, m, sx, sy, sz, seed, opts = {}) {
  opts = { ...opts, colorOpts: { lichen: -0.3, ...(opts.colorOpts || {}) } };
  const g = rubbleGeo(opts.seg || 2);
  const pos = g.attributes.position, nrm = g.attributes.normal;
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  const pts = [], cols = [];
  const bevel = 0.06;
  if (!opts.noCollide) { const c = []; for (const [x, y, z] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) { const q = new THREE.Vector3(x * sx / 2, y * sy / 2, z * sz / 2).applyMatrix4(m); c.push([q.x, q.y, q.z]); } addHexa(c); }
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i); n.fromBufferAttribute(nrm, i);
    // scale the box but keep bevel radius in metres
    const ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z);
    const s = (val, size) => Math.sign(val) * (Math.max(0, Math.abs(val) - 0.44) / 0.06 * bevel + Math.min(Math.abs(val), 0.44) / 0.44 * (size / 2 - bevel));
    const p = new THREE.Vector3(s(v.x, sx), s(v.y, sy), s(v.z, sz));
    const disp = (opts.lumpy || 0.05) * fbm(p.x * 2.2 + seed * 31, p.y * 2.2, p.z * 2.2, 3) + 0.016 * noise3(p.x * 9, p.y * 9, p.z * 9 + seed);
    p.addScaledVector(n, disp - (opts.broken && n.y > 0.5 ? 0.05 * Math.abs(noise3(p.x * 4, seed, p.z * 4)) : 0));
    p.applyMatrix4(m);
    const wn = n.clone().applyMatrix3(nm).normalize();
    const edge = (ax > 0.45 ? 1 : 0) + (ay > 0.45 ? 1 : 0) + (az > 0.45 ? 1 : 0) >= 2;
    pts.push([p.x, p.y, p.z]);
    cols.push(stoneColor(p.x, p.y, p.z, wn.y, seed, edge, opts.colorOpts || { moss: 0.12, lichen: 0.05 }));
  }
  const base = B.addVerts(pts, cols);
  if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) B.tri(base + ix[i], base + ix[i + 1], base + ix[i + 2]); }
  else for (let i = 0; i < pos.count; i += 3) B.tri(base + i, base + i + 1, base + i + 2);
  B.pieces++;
}
