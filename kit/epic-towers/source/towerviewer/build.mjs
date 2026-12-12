// Builds the ten-altar viewer into /mnt/project-files/epic-altars/build/viewer/ (index.html, main.js, one chunk per
// altar's stone and dressing, loaded only when picked). Run from game/:  node src/epic/viewer/build.mjs [out dir]
// An altar is shown once both src/epic/baked/<key>.js and src/epic/altars/<key>.js exist; the rest show as "coming".
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
const HERE = path.dirname(new URL(import.meta.url).pathname), EPIC = path.join(HERE, '..');
const OUT = process.argv[2] || '/mnt/project-files/epic-towers/build/viewer';
const PLAN = '/mnt/project-files/epic-towers/plan/towers.json';
const KEYS = JSON.parse(fs.readFileSync('/mnt/project-files/epic-towers/plan/towers.json','utf8')).map(t => t.key);
const plan = fs.existsSync(PLAN) ? JSON.parse(fs.readFileSync(PLAN, 'utf8')) : [];
const short = name => name.replace(/^The /, '');
const rows = KEYS.map((key, i) => {
  const p = plan.find(x => x.key === key) || {}, built = fs.existsSync(path.join(EPIC, 'baked', key + '.js')) && fs.existsSync(path.join(EPIC, 'altars', key + '.js'));
  return { key, n: i + 1, name: p.name || key, short: short(p.name || key), land: p.land || '', mood: p.mood || '', kind: p.kind || '', built };
});
// registry.js: the list, with loaders only for the altars that exist
const reg = '// Written by build.mjs: which epic altars exist, each loaded only when picked.\nexport const ALTARS = [\n' + rows.map(r =>
  `  { key: ${JSON.stringify(r.key)}, n: ${r.n}, name: ${JSON.stringify(r.name)}, short: ${JSON.stringify(r.short)}, land: ${JSON.stringify(r.land)}, mood: ${JSON.stringify(r.mood)}, load: ${r.built ? `{ B: () => import('../baked/${r.key}.js'), D: () => import('../altars/${r.key}.js') }` : 'null'} },`).join('\n') + '\n];\n';
fs.writeFileSync(path.join(HERE, 'registry.js'), reg);
// altars10.js's own loaders import any file in baked/ and altars/ by pattern; the viewer uses the registry instead, so
// those are cut out here (a half-written altar elsewhere in the folder can then never break the build)
const noGlob = { name: 'no-glob', setup(b) { b.onLoad({ filter: /epic[\\/]altars10\.js$/ }, a => ({ loader: 'js', contents: fs.readFileSync(a.path, 'utf8').replace(/import\(`\.\/(baked|altars)\/\$\{key\}\.js`\)/g, "Promise.reject(new Error('use the registry'))") })); } };
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const r = await esbuild.build({ entryPoints: { main: path.join(HERE, 'main.js') }, bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2020', legalComments: 'none',
  outdir: OUT, chunkNames: 'chunks/[name]-[hash]', metafile: true, plugins: [noGlob], logLevel: 'warning' });
fs.copyFileSync(path.join(HERE, 'index.html'), path.join(OUT, 'index.html'));
const out = Object.entries(r.metafile.outputs).map(([f, o]) => [path.relative(OUT, f), o.bytes, o.entryPoint || '', Object.keys(o.inputs).filter(k => /epic\/(baked|altars)\//.test(k)).map(k => path.basename(path.dirname(k)) + '/' + path.basename(k))]);
console.log('towers built:', rows.filter(r => r.built).map(r => r.key).join(', ') || 'none');
for (const [f, b, e, ins] of out) console.log((b / 1024).toFixed(0).padStart(7), 'KB ', f, e ? '(entry)' : '', ins.join(' '));
