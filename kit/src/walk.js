// WALK MODE — first person, as a 2 m tall person (eyes at 1.86 m, shoulders 0.64 m wide).
// Collision uses the box of every stone laid (walls, floors, stair treads, rubble), so you
// bump into real stonework, climb real steps (up to 0.5 m), and can't fit where a person can't.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const G = { person: 2.0, eye: 1.86, radius: 0.32 };

// collision against the kit's own low-poly meshes (every instance placed in the scene)
export function makeCollider(geos) {
  const parts = geos.map((g) => { const h = new THREE.BufferGeometry(); h.setAttribute('position', g.attributes.position); return h.index ? h : h; });
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3 + 18); let k = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, k); k += g.attributes.position.array.length; }
  const S = 80, y = -0.02; for (const v of [[-S, y, -S], [S, y, S], [S, y, -S], [-S, y, -S], [-S, y, S], [S, y, S]]) { pos[k++] = v[0]; pos[k++] = v[1]; pos[k++] = v[2]; }
  // giant trees' trunks are marked: their flared feet are too steep to climb (other surfaces keep the plain step rule)
  const noClimb = new Uint8Array(pos.length / 3); k = 0; for (const g0 of geos) { const c = g0.attributes.position.count; if (g0.userData && g0.userData.noClimb) noClimb.fill(1, k, k + c); k += c; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return { bvh: new MeshBVH(g), tris: pos.length / 9, noClimb };
}

export class Walker {
  constructor(camera, dom, collider) {
    this.cam = camera; this.dom = dom; this.bvh = collider.bvh; this.noClimb = collider.noClimb;
    this.p = new THREE.Vector3(0, 0, 15); this.yaw = 0; this.pitch = 0.05; this.vy = 0;
    this.keys = {}; this.joy = { x: 0, y: 0 }; this.on = false;
    this.radius = G.radius; this.eye = G.eye; this.step = 0.5;
    this._ray = new THREE.Ray(); this._seg = new THREE.Line3(); this._box = new THREE.Box3();
    this._tp = new THREE.Vector3(); this._cp = new THREE.Vector3();
    const kd = (e) => { if (!this.on) return; this.keys[e.code] = true; if (/Arrow|Space/.test(e.code)) e.preventDefault(); };
    const ku = (e) => { this.keys[e.code] = false; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    // drag to look (mouse or a finger that isn't on the joystick)
    let look = null;
    dom.addEventListener('pointerdown', (e) => { if (!this.on || e.target.closest && e.target.closest('#joy')) return; look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    window.addEventListener('pointermove', (e) => {
      if (!look || e.pointerId !== look.id) return;
      const k = e.pointerType === 'touch' ? 0.006 : 0.0045;
      this.yaw -= (e.clientX - look.x) * k; this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - (e.clientY - look.y) * k));
      look.x = e.clientX; look.y = e.clientY;
    });
    const end = (e) => { if (look && e.pointerId === look.id) look = null; };
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  }
  place(x, y, z, yaw) { this.p.set(x, y, z); this.yaw = yaw; this.pitch = 0.04; this.vy = 0; this.update(0); }
  groundAt(x, y, z) {
    // highest surface under the feet within one step up (5 rays across the footprint)
    let best = -Infinity;
    const r = this.radius * 0.6;
    for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
      this._ray.origin.set(x + dx, y + this.step, z + dz); this._ray.direction.set(0, -1, 0);
      const hit = this.bvh.raycastFirst(this._ray, THREE.DoubleSide);
      if (hit && hit.point.y > best) { best = hit.point.y; this._gn = hit.face ? Math.abs(hit.face.normal.y) : 1; this._nc = !!(hit.face && this.noClimb && this.noClimb[hit.face.a]); }
    }
    return best;
  }
  headroom(x, y, z) {
    this._ray.origin.set(x, y + this.step + 0.01, z); this._ray.direction.set(0, 1, 0);
    const hit = this.bvh.raycastFirst(this._ray, THREE.DoubleSide);
    return hit ? hit.point.y - y : 99;
  }
  push(x, y, z) {
    // capsule from just above step height to the top of the head; push it out of any stone
    const s = this._seg; s.start.set(x, y + this.step + this.radius * 0.5, z); s.end.set(x, y + G.person - this.radius, z);
    const box = this._box; box.makeEmpty(); box.expandByPoint(s.start); box.expandByPoint(s.end); box.min.addScalar(-this.radius); box.max.addScalar(this.radius);
    for (let it = 0; it < 3; it++) {
      let moved = false;
      this.bvh.shapecast({
        intersectsBounds: (b) => b.intersectsBox(box),
        intersectsTriangle: (tri) => {
          const d = tri.closestPointToSegment(s, this._tp, this._cp);
          if (d < this.radius) {
            const dir = this._cp.sub(this._tp); dir.y = 0; const L = dir.length();
            if (L < 1e-6) return; dir.multiplyScalar((this.radius - d) / L);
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
    if (this.keys.KeyW || this.keys.ArrowUp) fz += 1;
    if (this.keys.KeyS || this.keys.ArrowDown) fz -= 1;
    if (this.keys.KeyA) fx -= 1;
    if (this.keys.KeyD) fx += 1;
    if (this.keys.ArrowLeft) this.yaw += 1.8 * dt;
    if (this.keys.ArrowRight) this.yaw -= 1.8 * dt;
    fx += this.joy.x; fz += this.joy.y;
    const m = Math.hypot(fx, fz); if (m > 1) { fx /= m; fz /= m; }
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const dx = (-sin * fz + cos * fx) * speed * dt, dz = (-cos * fz - sin * fx) * speed * dt;
    const p = this.p;
    if (dx || dz) {
      let [nx, nz] = this.push(p.x + dx, p.y, p.z + dz);
      // a step up is fine, a wall is not; and the head must fit
      const g = this.groundAt(nx, p.y, nz);
      // ...and a slope steeper than about 55° (a tree's flared foot, a boulder's side) can't be climbed
      const steep = g > p.y + 0.04 && this._nc && this._gn < 0.57;
      if (steep || g > p.y + this.step + 0.01 || this.headroom(nx, Math.max(g, p.y), nz) < G.person + 0.02) { nx = p.x; nz = p.z; }
      p.x = nx; p.z = nz;
    }
    const g = this.groundAt(p.x, p.y, p.z);
    if (g > p.y - 0.02) { p.y += (g - p.y) * Math.min(1, dt * 14 + (dt === 0 ? 1 : 0)); this.vy = 0; }
    else { this.vy -= 9.8 * dt; p.y = Math.max(g, p.y + this.vy * dt); if (p.y === g) this.vy = 0; }
    if (!isFinite(p.y) || p.y < -5) p.set(0, 0, 15);
    // gentle head bob while moving
    this.bob = (this.bob || 0) + (m > 0.1 ? dt * speed * 3.2 : 0);
    const eyeY = p.y + this.eye + (m > 0.1 ? Math.sin(this.bob) * 0.025 : 0);
    this.cam.position.set(p.x, eyeY, p.z);
    this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
}
