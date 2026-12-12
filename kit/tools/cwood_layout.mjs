// Writes models/colossus_wood_layout.json: where everything on the Colossus Wood map stands (map coordinates: x east,
// z south, metres from the middle; y is height above the play area's lowest point, which is BASE m above the sea).
import fs from 'fs';
const CW = await import('../src/cwood.js');
const plan = CW.plan(), round = (v) => Math.round(v * 100) / 100;
const out = {
  place: 'The Colossus Wood — spot B of the Aethermoor map (atlas pixel 1092, 942; between Northwood and Dawnroost)', base_m_above_sea: CW.BASE,
  play_area: CW.PLAY, ground_extent: CW.EXTENT, ground_heights: 'src/cwood_data.js (every 10 m, from tools/make_cwood.py)',
  colossus: { x: CW.COL.x, z: CW.COL.z, y: round(CW.COL.y) }, corrupted_hexagon_m: CW.R_BLIGHT, old_growth_hexagon_m: CW.R_OLD,
  towns: CW.TOWNS.map((T) => ({ scene: T.key, name: T.name, x: T.x, z: T.z, y: round(T.y), turn_rad: round(T.rot) })),
  kit_altars: CW.KIT_ALTARS.map((A) => ({ piece: A.piece, x: A.x, z: A.z, y: round(A.y), turn_rad: round(A.rot) })),
  epic_altars: CW.EPIC_SPOTS.map((A) => ({ id: A.id, file: `props/epic/${String(A.id).padStart(2, '0')}-*.glb`, x: round(A.x), z: round(A.z), y: round(A.y), turn_rad: round(A.rot), where: A.why })),
  roads: CW.ROADS.map((R) => ({ name: R.name, width_m: R.w, points: R.pts.filter((p, i) => i % 3 === 0).map((p) => [round(p.x), round(p.y), round(p.z)]) })),
  river: { width_m: CW.RIVER_W, points: CW.RIVER.map((p) => [round(p.x), round(p.level), round(p.z)]) },
  pieces: plan.map((p) => ({ piece: p.piece, x: round(p.x), y: round(p.y), z: round(p.z), turn_rad: round(p.r), scale: round(p.s || 1) })),
};
fs.writeFileSync('export/colossus_wood_layout.json', JSON.stringify(out));
const n = {}; for (const p of plan) n[p.piece] = (n[p.piece] || 0) + 1;
console.log('pieces', plan.length, JSON.stringify(n), 'KB', Math.round(fs.statSync('export/colossus_wood_layout.json').size / 1024));
