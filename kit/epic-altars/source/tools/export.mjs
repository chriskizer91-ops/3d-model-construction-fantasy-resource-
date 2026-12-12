// Writes an altar scene (every mesh in world space, its kind of material, and its lights) for tools/render.py.
//   node src/epic/tools/export.mjs <out dir> <what>      what: epic:<key> | lesser:<region> | great:<region>
import './stubs.mjs';
import fs from 'fs';
import * as THREE from 'three';
const [OUT, WHAT] = process.argv.slice(2);
const [kind, key] = WHAT.split(':');
let api, baked;
if (kind === 'epic') { const m = await import('../altars10.js'); api = await m.makeEpic(key, { lit: { value: 1 } }); baked = m.bakedPath(key); }
else { const m = await import('../../altars2/models.js'); api = (kind === 'great' ? m.greatAltar : m.lesserAltar)({ region: key, lit: { value: 1 } }); baked = new URL(`../../altars2/baked/${kind}.js`, import.meta.url).pathname; }
api.lit.value = 1; for (let i = 0; i < 3; i++) api.update(0.016, 1.3 + i * 0.016);
api.grp.updateMatrixWorld(true);
fs.mkdirSync(OUT, { recursive: true });
const lin = c => [c.r, c.g, c.b], meshes = [], lights = [];
let n = 0;
const W = (name, arr) => { fs.writeFileSync(`${OUT}/${name}`, Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength)); return name; };
api.grp.traverse(o => {
  if (o.isPointLight && o.visible) { const p = new THREE.Vector3(); o.getWorldPosition(p); lights.push({ p: [p.x, p.y, p.z], c: lin(o.color), i: o.intensity, d: o.distance, decay: o.decay }); }
  if (!o.isMesh || !o.visible) return;
  let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (!vis) return;
  const g0 = o.geometry, mat = o.material, g = g0.index ? g0.toNonIndexed() : g0.clone();
  g.applyMatrix4(o.matrixWorld);
  const A = g.attributes, id = 'm' + (n++), rec = { id, count: A.position.count, side: mat.side === THREE.DoubleSide ? 2 : 0 };
  const key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  rec.pos = W(id + '.pos', new Float32Array(A.position.array));
  if (A.normal) { const nn = new Float32Array(A.normal.count * 3); for (let i = 0; i < A.normal.count; i++) { nn[i * 3] = A.normal.getX(i); nn[i * 3 + 1] = A.normal.getY(i); nn[i * 3 + 2] = A.normal.getZ(i); } rec.nrm = W(id + '.nrm', nn); }
  const f32 = (a, k) => { const out = new Float32Array(a.count * k); for (let i = 0; i < a.count; i++) for (let j = 0; j < k; j++) out[i * k + j] = a.getComponent(i, j); return out; };
  if (A.uv) rec.uv = W(id + '.uv', f32(A.uv, 2));
  if (mat.userData && mat.userData.U && mat.userData.U.uDark) {
    const U = mat.userData.U; rec.kind = 'stone'; rec.baked = o.userData.baked || baked; rec.aox = W(id + '.aox', f32(A.aox, 4));
    rec.pal = ['uDark', 'uLight', 'uMetal', 'uMoss', 'uGlowC'].map(k => U[k].value.map(lin)); rec.glowGain = U.uGlowGain.value; rec.self = U.uSelf.value; rec.lit = U.uLit.value; rec.wet = U.uWet.value;
  } else if (A.base) { rec.kind = 'flame'; rec.base = W(id + '.base', f32(A.base, 4)); }
  else if (A.ctr) { rec.kind = 'galaxy'; rec.ctr = W(id + '.ctr', f32(A.ctr, 4)); }
  else if (mat.isShaderMaterial && mat.blending === THREE.AdditiveBlending) { rec.kind = 'smoke'; }
  else if (key.startsWith('altarSkull')) { rec.kind = 'skull'; if (A.color) rec.col = W(id + '.col', f32(A.color, 3)); }
  else if (key === 'altarCloth2') { rec.kind = 'cloth'; rec.tint = lin(new THREE.Color('#6e1428')); if (A.edge) rec.edge = W(id + '.edge', f32(A.edge, 1)); }
  else if (A.color && A.glow) { rec.kind = 'kit'; rec.col = W(id + '.col', f32(A.color, 3)); rec.glow = W(id + '.glow', f32(A.glow, 1)); rec.self = mat.userData.self ?? 0.2; }
  else { rec.kind = 'std'; rec.color = mat.color ? lin(mat.color) : [0.5, 0.5, 0.5]; rec.emissive = mat.emissive ? lin(mat.emissive).map(v => v * (mat.emissiveIntensity || 0)) : [0, 0, 0]; if (A.color && mat.vertexColors) rec.col = W(id + '.col', f32(A.color, 3)); rec.map = !!mat.map; rec.opacity = mat.transparent ? mat.opacity : 1; }
  if (o.userData.cloth) rec.tint = o.userData.cloth;
  meshes.push(rec);
});
const box = new THREE.Box3().setFromObject(api.grp);
fs.writeFileSync(`${OUT}/scene.json`, JSON.stringify({ what: WHAT, meshes, lights, box: [box.min.toArray(), box.max.toArray()], meta: api.meta || null, view: api.view || null, sky: api.sky || null, tris: api.tris }));
console.log('exported', meshes.length, 'meshes,', lights.length, 'lights,', api.tris, 'triangles ->', OUT);
