// What a tower gives the walker: its collider (the stone game model in world space + its solid furniture boxes + the
// clearing's ground) and its places to stand (Outside, then each floor), from LOOK.walk when the tower has one:
//   walk: { start: [x,y,z,yaw], floors: [{ name, at: [x,y,z,yaw] }, ...], solid: [[x0,y0,z0,x1,y1,z1], ...] }
// Without a walk block you start on the +z side, a few metres in front of the door, facing the tower.
import * as THREE from 'three';
import { makeCollider, dropY } from './walk.js';

const yawOf = m => { const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().extractRotation(m), 'YXZ'); return e.y; };
const face = (sx, sz, tx, tz) => Math.atan2(-(tx - sx), -(tz - sz));

// api: what epicAltar returns (api.grp, api.stone, api.look). ground: the clearing's ground mesh (or a geometry), optional.
export function towerCollider(api, ground) {
  api.grp.updateMatrixWorld(true);
  const parts = [], W = (api.look && api.look.walk) || {};
  api.stone.updateMatrixWorld(true);
  parts.push({ geo: api.stone.geometry, matrix: api.stone.matrixWorld });
  if (ground) { if (ground.isMesh) { ground.updateMatrixWorld(true); parts.push({ geo: ground.geometry, matrix: ground.matrixWorld }); } else parts.push(ground); }
  const boxes = Array.isArray(W.solid) ? W.solid.filter(b => Array.isArray(b) && b.length === 6 && b.every(Number.isFinite)) : [];
  return makeCollider(parts, boxes, { boxMatrix: api.grp.matrixWorld, plane: ground ? null : { size: 120, y: -0.02 } });
}

// [{ name, at: [x,y,z,yaw] }] in world space: 'Outside' first, then each floor the tower names
export function towerSpots(api, col) {
  const m = api.grp.matrixWorld, rot = yawOf(m), W = (api.look && api.look.walk) || {};
  const at = s => { const v = new THREE.Vector3(s[0], s[1], s[2]).applyMatrix4(m); return [v.x, v.y, v.z, (s[3] || 0) + rot]; };
  const ok = s => Array.isArray(s) && s.length >= 3 && s.slice(0, 3).every(Number.isFinite);
  let start;
  if (ok(W.start)) start = at(W.start);
  else {
    // in front of the door: the +z side of the stone, 4 m out, on whatever ground is there, facing the tower's middle
    const box = new THREE.Box3().setFromObject(api.stone), c = box.getCenter(new THREE.Vector3());
    const x = c.x, z = box.max.z + 4, y = dropY(col, x, box.max.y + 5, z);
    start = [x, isFinite(y) ? y : 0, z, face(x, z, c.x, c.z)];
  }
  const spots = [{ name: 'Outside', at: start }];
  for (const f of Array.isArray(W.floors) ? W.floors : []) if (f && ok(f.at)) spots.push({ name: String(f.name || 'Floor ' + spots.length), at: at(f.at) });
  return spots;
}
