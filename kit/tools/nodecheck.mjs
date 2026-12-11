import { PIECES } from '/home/claude/kit/src/pieces.js';
import * as THREE from 'three';
const want = process.argv.slice(2);
for (const k of (want.length ? want : Object.keys(PIECES))) { const B = PIECES[k](); const bb = new THREE.Box3(); for (const g of Object.values(B.meshes)) { g.computeBoundingBox(); bb.union(g.boundingBox); }
  console.log(k.padEnd(22), String(B.tris).padStart(7), 'tris', 'x', bb.min.x.toFixed(1), bb.max.x.toFixed(1), 'y', bb.min.y.toFixed(1), bb.max.y.toFixed(1), 'z', bb.min.z.toFixed(1), bb.max.z.toFixed(1), Object.keys(B.meshes).join(',')); }
