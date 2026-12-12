// Builds the ten-altar viewer as ONE self-contained HTML file (everything inlined, no other files).
// Run from game/ after build.mjs has written registry.js:  node src/epic/viewer/build_single.mjs [out.html]
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
const HERE = path.dirname(new URL(import.meta.url).pathname);
const OUT = process.argv[2] || '/mnt/project-files/epic-altars/ten-epic-altars.html';
const noGlob = { name: 'no-glob', setup(b) { b.onLoad({ filter: /epic[\\/]altars10\.js$/ }, a => ({ loader: 'js', contents: fs.readFileSync(a.path, 'utf8').replace(/import\(`\.\/(baked|altars)\/\$\{key\}\.js`\)/g, "Promise.reject(new Error('use the registry'))") })); } };
const r = await esbuild.build({ entryPoints: [path.join(HERE, 'main.js')], bundle: true, splitting: false, format: 'esm', minify: true, target: 'es2020',
  legalComments: 'none', write: false, plugins: [noGlob], logLevel: 'warning' });
let js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const html = fs.readFileSync(path.join(HERE, 'index.html'), 'utf8');
const tag = '<script type="module" src="./main.js"></script>';
if (!html.includes(tag)) throw new Error('script tag not found');
fs.writeFileSync(OUT, html.replace(tag, () => '<script type="module">\n' + js + '\n</script>'));
console.log((fs.statSync(OUT).size / 1048576).toFixed(1), 'MB ->', OUT);
