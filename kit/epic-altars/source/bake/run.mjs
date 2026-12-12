// Bakes one altar's stone. Run through pack.py (it packs the result into src/epic/baked/<name>.js):
//   node src/epic/bake/run.mjs bower /tmp/epicbake/bower  [--quick] [--hi]
// --quick: a quarter of the texels (for trying things out)   --hi: also write the very detailed model (for proof pictures)
import fs from 'fs';
import { pack, bake, buildLo, vertexAO, buildHi, instOf } from '../../altars2/bake/charts.js';

const [name, OUT = '/tmp/epicbake/' + name] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const QUICK = process.argv.includes('--quick'), HI = process.argv.includes('--hi');
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
const D = await import(`./${name}.js`);
const SIZE = D.SIZE || [2048, 2048], K = QUICK ? 2 : 1, AW = SIZE[0] / K, AH = SIZE[1] / K;
fs.mkdirSync(OUT, { recursive: true });

const charts = D.charts(); log(charts.length, 'charts');
const dens = pack(charts, AW, AH, QUICK ? 4 : 6); log('packed:', dens.toFixed(0), 'texels a metre (', (1000 / dens).toFixed(1), 'mm each )');
const { planes, rasters, texels } = bake(charts, AW, AH); log('baked', texels, 'texels', (100 * texels / AW / AH).toFixed(0) + '% of the atlas');
for (const k in planes) fs.writeFileSync(`${OUT}/${k}.raw`, planes[k]);

const layouts = D.LAYOUTS || [null], meshes = {};
for (const L of layouts) {
  const lo = buildLo(charts, AW, AH, L); const ao = vertexAO(lo, { ground: D.GROUND ?? 0, rays: QUICK ? 24 : 64, far: D.AO_FAR || 2.5 });
  const n = lo.pos.length / 3, bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { bb[k] = Math.min(bb[k], lo.pos[i * 3 + k]); bb[k + 3] = Math.max(bb[k + 3], lo.pos[i * 3 + k]); }
  const P16 = new Uint16Array(n * 3), N8 = new Int8Array(n * 3), UV16 = new Uint16Array(n * 2), X8 = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { P16[i * 3 + k] = Math.round(65535 * (lo.pos[i * 3 + k] - bb[k]) / Math.max(1e-6, bb[k + 3] - bb[k])); N8[i * 3 + k] = Math.round(127 * lo.nrm[i * 3 + k]); }
    UV16[i * 2] = Math.round(65535 * lo.uv[i * 2]); UV16[i * 2 + 1] = Math.round(65535 * lo.uv[i * 2 + 1]);
    X8[i * 4] = Math.round(255 * Math.max(0, Math.min(1, ao[i]))); X8[i * 4 + 1] = Math.round(255 * lo.rough[i]); X8[i * 4 + 2] = lo.pal[i]; X8[i * 4 + 3] = 0;
  }
  const I = n < 65536 ? new Uint16Array(lo.idx) : new Uint32Array(lo.idx), tag = L || 'main';
  const W = (f, a) => fs.writeFileSync(`${OUT}/${tag}.${f}`, Buffer.from(a.buffer, a.byteOffset, a.byteLength));
  W('pos', P16); W('nrm', N8); W('uv', UV16); W('x', X8); W('idx', I);
  meshes[tag] = { verts: n, tris: lo.idx.length / 3, bbox: bb, index: n < 65536 ? 16 : 32, parts: lo.parts, ranges: lo.ranges };
  log('game model', tag, meshes[tag].tris, 'triangles,', n, 'corners', JSON.stringify(lo.parts));
}
// the very detailed model: its size always; the triangles themselves with --hi
const hiStep = D.HI_STEP || 0.004, hi = {};
for (const L of layouts) {
  const opt = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : null; };
  const tags = opt('hitags'), maxI = opt('himax');
  const tag = L || 'main', h = buildHi(charts, rasters, hiStep, { layout: L, write: HI && tag === (D.HI_LAYOUT || tag), filter: tags ? c => tags.split(',').includes(c.tag) : null, maxInst: maxI ? +maxI : 0 });
  hi[tag] = h.tris; log('detailed model', tag, h.tris.toLocaleString(), 'triangles at', hiStep * 1000, 'mm');
  if (h.pos) { fs.writeFileSync(`${OUT}/hi_pos.f32`, Buffer.from(h.pos.buffer)); fs.writeFileSync(`${OUT}/hi_idx.u32`, Buffer.from(h.idx.buffer)); log('wrote the detailed model', (h.pos.length / 3).toLocaleString(), 'corners'); }
}
const meta = { name, atlas: [AW, AH], density: dens, texels, meshes, hiTris: hi, hiStep, quick: QUICK, layouts: layouts.map(l => l || 'main'), META: D.META || null,
  charts: charts.map(c => ({ id: c.id, tag: c.tag, rect: c.rect, D: +c.D.toFixed(1), inst: layouts.map(l => instOf(c, l).length) })) };
fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify(meta));
log('done');
