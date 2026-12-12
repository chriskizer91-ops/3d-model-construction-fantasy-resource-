// WALK MODE for the tower viewer: first person, as a 2 m tall person (eyes at 1.86 m, shoulders 0.64 m wide).
// Adapted from the Ruin Kit's walker (ruinkit/kit/src/walk.js). You bump into the tower's real stone (walls, floors,
// stair treads), climb steps up to 0.5 m, can't fit where a person can't (headroom 2 m), and fall if you step off.
//   const col = makeCollider([{ geo, matrix }, ...], boxes)   boxes: [[x0,y0,z0,x1,y1,z1], ...] (big furniture)
//   const w = new Walker(camera, canvas, col); w.on = true; w.place(x, y, z, yaw); each frame: w.update(dt)
// yaw is radians about +y; at yaw 0 you look along -z (you look along (-sin yaw, 0, -cos yaw)).
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

export const PERSON = { height: 2.0, eye: 1.86, radius: 0.32, step: 0.5 };

// the 12 triangles of an axis-aligned box (its corners passed through matrix m, if given)
function boxTris(b, m, out) {
  const [x0, y0, z0, x1, y1, z1] = [Math.min(b[0], b[3]), Math.min(b[1], b[4]), Math.min(b[2], b[5]), Math.max(b[0], b[3]), Math.max(b[1], b[4]), Math.max(b[2], b[5])];
  const C = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]].map(p => { const v = new THREE.Vector3(...p); if (m) v.applyMatrix4(m); return v; });
  const F = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [3, 7, 6], [3, 6, 2], [0, 4, 7], [0, 7, 3], [1, 2, 6], [1, 6, 5]];
  for (const f of F) for (const i of f) out.push(C[i].x, C[i].y, C[i].z);
}

// One triangle soup in world space, with a BVH over it. parts: BufferGeometry, or { geo, matrix } (indexed or not;
// only positions are read). boxes: solid furniture boxes. o.plane: also lay a flat ground square of that half-size at y.
export function makeCollider(parts, boxes = [], o = {}) {
  let n = 0;
  const list = parts.filter(Boolean).map(p => (p.isBufferGeometry ? { geo: p, matrix: null } : p));
  for (const { geo } of list) n += geo.index ? geo.index.count : geo.attributes.position.count;
  const extra = []; for (const b of boxes || []) boxTris(b, o.boxMatrix || null, extra);
  if (o.plane) { const S = o.plane.size, y = o.plane.y ?? -0.02; for (const v of [[-S, y, -S], [S, y, S], [S, y, -S], [-S, y, -S], [-S, y, S], [S, y, S]]) extra.push(...v); }
  const pos = new Float32Array(n * 3 + extra.length), v = new THREE.Vector3();
  let k = 0;
  for (const { geo, matrix } of list) {
    const P = geo.attributes.position, I = geo.index, cnt = I ? I.count : P.count;
    for (let i = 0; i < cnt; i++) {
      v.fromBufferAttribute(P, I ? I.getX(i) : i); if (matrix) v.applyMatrix4(matrix);
      pos[k++] = v.x; pos[k++] = v.y; pos[k++] = v.z;
    }
  }
  pos.set(extra, k);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return { bvh: new MeshBVH(g), tris: pos.length / 9, geometry: g };
}

// the height of the first surface straight below (x, fromY, z), or -Infinity
export function dropY(col, x, fromY, z) {
  const hit = col.bvh.raycastFirst(new THREE.Ray(new THREE.Vector3(x, fromY, z), new THREE.Vector3(0, -1, 0)), THREE.DoubleSide);
  return hit ? hit.point.y : -Infinity;
}

export class Walker {
  constructor(camera, dom, collider) {
    this.cam = camera; this.dom = dom; this.setCollider(collider);
    this.p = new THREE.Vector3(0, 0, 15); this.yaw = 0; this.pitch = 0.05; this.vy = 0;
    this.keys = {}; this.joy = { x: 0, y: 0 }; this.joyRun = false; this.on = false;
    this.radius = PERSON.radius; this.eye = PERSON.eye; this.step = PERSON.step; this.person = PERSON.height;
    this.home = null;   // where to go back to if you ever fall out of the world
    this._ray = new THREE.Ray(); this._seg = new THREE.Line3(); this._box = new THREE.Box3();
    this._tp = new THREE.Vector3(); this._cp = new THREE.Vector3();
    const W = typeof window !== 'undefined' ? window : null; if (!W || !dom) return;
    W.addEventListener('keydown', (e) => { if (!this.on) return; this.keys[e.code] = true; if (/Arrow|Space/.test(e.code)) e.preventDefault(); });
    W.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    W.addEventListener('blur', () => { this.keys = {}; });
    // drag to look (mouse, or any finger on the picture; the joystick is its own element, so its finger never looks)
    let look = null;
    dom.addEventListener('pointerdown', (e) => { if (!this.on) return; look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    W.addEventListener('pointermove', (e) => {
      if (!look || e.pointerId !== look.id || !this.on) return;
      const k = e.pointerType === 'touch' ? 0.006 : 0.0045;
      this.yaw -= (e.clientX - look.x) * k; this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - (e.clientY - look.y) * k));
      look.x = e.clientX; look.y = e.clientY;
    });
    const end = (e) => { if (look && e.pointerId === look.id) look = null; };
    W.addEventListener('pointerup', end); W.addEventListener('pointercancel', end);
  }
  setCollider(c) { this.col = c || null; this.bvh = c ? c.bvh : null; }
  place(x, y, z, yaw) { this.p.set(x, y, z); this.yaw = yaw; this.pitch = 0.04; this.vy = 0; this.update(0); }
  groundAt(x, y, z) {
    // highest surface under the feet within one step up (5 rays across the footprint)
    if (!this.bvh) return -Infinity;
    let best = -Infinity; const r = this.radius * 0.6;
    for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
      this._ray.origin.set(x + dx, y + this.step, z + dz); this._ray.direction.set(0, -1, 0);
      const hit = this.bvh.raycastFirst(this._ray, THREE.DoubleSide);
      if (hit && hit.point.y > best) best = hit.point.y;
    }
    return best;
  }
  headroom(x, y, z) {
    // room above the feet: from just over step height straight up to the first stone
    if (!this.bvh) return 99;
    this._ray.origin.set(x, y + this.step + 0.01, z); this._ray.direction.set(0, 1, 0);
    const hit = this.bvh.raycastFirst(this._ray, THREE.DoubleSide);
    return hit ? hit.point.y - y : 99;
  }
  push(x, y, z) {
    // capsule from just above step height to the top of the head; push it out of any stone (sideways only)
    if (!this.bvh) return [x, z];
    const s = this._seg, R = this.radius;
    s.start.set(x, y + this.step + R * 0.5, z); s.end.set(x, y + this.person - R, z);
    const box = this._box;
    for (let it = 0; it < 3; it++) {
      box.makeEmpty(); box.expandByPoint(s.start); box.expandByPoint(s.end); box.min.addScalar(-R); box.max.addScalar(R);
      let moved = false;
      this.bvh.shapecast({
        intersectsBounds: (b) => b.intersectsBox(box),
        intersectsTriangle: (tri) => {
          const d = tri.closestPointToSegment(s, this._tp, this._cp);
          if (d < R) {
            const dir = this._cp.sub(this._tp); dir.y = 0; const L = dir.length();
            if (L < 1e-6) return; dir.multiplyScalar((R - d) / L);
            s.start.add(dir); s.end.add(dir); moved = true;
          }
        },
      });
      if (!moved) break;
    }
    return [s.start.x, s.start.z];
  }
  update(dt) {
    const run = this.keys.ShiftLeft || this.keys.ShiftRight || this.joyRun;
    const speed = run ? 3.4 : 1.6;
    let fx = 0, fz = 0;
    if (this.on) {
      if (this.keys.KeyW || this.keys.ArrowUp) fz += 1;
      if (this.keys.KeyS || this.keys.ArrowDown) fz -= 1;
      if (this.keys.KeyA) fx -= 1;
      if (this.keys.KeyD) fx += 1;
      if (this.keys.ArrowLeft) this.yaw += 1.8 * dt;
      if (this.keys.ArrowRight) this.yaw -= 1.8 * dt;
      fx += this.joy.x; fz += this.joy.y;
    }
    const m = Math.hypot(fx, fz); if (m > 1) { fx /= m; fz /= m; }
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const dx = (-sin * fz + cos * fx) * speed * dt, dz = (-cos * fz - sin * fx) * speed * dt;
    const p = this.p;
    this.blocked = false;
    if (dx || dz) {
      let [nx, nz] = this.push(p.x + dx, p.y, p.z + dz);
      // a step up is fine, a wall is not; and the head must fit
      const g = this.groundAt(nx, p.y, nz);
      if (g > p.y + this.step + 0.01 || this.headroom(nx, Math.max(g, p.y), nz) < this.person + 0.02) { nx = p.x; nz = p.z; this.blocked = true; }
      p.x = nx; p.z = nz;
    }
    const g = this.groundAt(p.x, p.y, p.z);
    if (g > p.y - 0.02) { p.y += (g - p.y) * Math.min(1, dt * 14 + (dt === 0 ? 1 : 0)); this.vy = 0; }
    else { this.vy -= 9.8 * dt; p.y = Math.max(g, p.y + this.vy * dt); if (p.y === g) this.vy = 0; }
    if (!isFinite(p.y) || p.y < -20) { if (this.home) { p.set(this.home[0], this.home[1], this.home[2]); this.yaw = this.home[3] ?? this.yaw; } else p.set(0, 0, 15); this.vy = 0; }
    // gentle head bob while moving
    this.bob = (this.bob || 0) + (m > 0.1 ? dt * speed * 3.2 : 0);
    const eyeY = p.y + this.eye + (m > 0.1 ? Math.sin(this.bob) * 0.025 : 0);
    if (this.cam) { this.cam.position.set(p.x, eyeY, p.z); this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); }
  }
}
