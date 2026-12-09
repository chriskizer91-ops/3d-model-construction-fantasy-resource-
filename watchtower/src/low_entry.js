import { makeTower } from './app.js';
import { buildLow, toOBJ } from './lowpoly.js';
import fs from 'fs';
makeTower();
const LODS = {
  lod40k: { N: 144, rowStep: 1, moundRings: 26, moundSeg: 128, moundBlur: 1, floorSeg: 48, treeDepth: 3, pathStep: 4, tubeSides: 5, bigCluster: 0.62 },
  lod10k: { N: 56, rowStep: 2, moundRings: 11, moundSeg: 56, moundBlur: 2, floorSeg: 24, treeDepth: 1, pathStep: 6, tubeSides: 4, bigCluster: 9 },
};
for (const [k, o] of Object.entries(LODS)) {
  const ms = buildLow(o);
  fs.writeFileSync(`out/${k}.obj`, toOBJ(ms));
  console.log(k, ms.map((m) => `${m.name}:${m.tris}`).join(' '), 'total', ms.reduce((s, m) => s + m.tris, 0));
}
