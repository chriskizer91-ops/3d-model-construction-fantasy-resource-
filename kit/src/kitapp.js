// KIT VIEWER — builds every piece once, then places copies (instances) to make a castle.
// One small texture pack is shared by every piece; each copy costs only a position.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { PIECES, STD, wallRun } from './pieces.js';
import { ground as groundAt, wallPoints, wildsPlan, FARM, WITCH } from './wilds.js';
import { makeCollider, Walker } from './walk.js';
import { TEX } from './tex_data.js';
import PRESETS from '../tools/presets.json';
export { PRESETS };
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FAIRE_LANTERN, SIGNAL_LANTERN, FOXFIRE_LANTERN } from './props_data.js';
import * as RU from './ruins.js';
import * as FO from './forest.js';
import * as BW from './blightwood.js';
import * as CO from './colossus.js';
import * as WM from './world.js';
import * as CW from './cwood.js';
import { EPIC } from './epic_data.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MeshBVH } from 'three-mesh-bvh';
// the altars laid out to be seen and walked: the two town altars in front, the two forest altars behind
const ALT = { SIZE: 440, great: { x: -70, z: 60 }, dome: { x: 70, z: 60 }, grove: { x: -78, z: -40 }, blight: { x: 78, z: -40 } };
ALT.plan = [{ piece: 'altar_great', x: ALT.great.x, z: ALT.great.z, r: 0 }, { piece: 'altar_dome', x: ALT.dome.x, z: ALT.dome.z, r: 0 },
  { piece: 'altar_grove', x: ALT.grove.x, z: ALT.grove.z, r: 0 }, { piece: 'altar_blight', x: ALT.blight.x, z: ALT.blight.z, r: 0 },
  { piece: 'giant_redwood', x: -150, z: -20, r: 1 }, { piece: 'giant_dead_oak', x: -20, z: -112, r: 2 }, { piece: 'giant_sequoia', x: -150, z: -120, r: 0.4 },
  { piece: 'blight_giant', x: 150, z: -15, r: 1.3 }, { piece: 'giant_mushroom', x: 22, z: -100, r: 0.2 }, { piece: 'blight_crystals', x: 145, z: -115, r: 2.1 }];

// material key → texture files in the pack
const MAT = {
  stone: { t: 'stone_wall', rough: 0.95 }, stoneIn: { t: 'stone_wall_inside', rough: 0.95 }, dressed: { t: 'stone_wall', rough: 0.85, tint: [1.42, 1.36, 1.38] },
  flag: { t: 'flagstones', rough: 0.95 }, rubble: { t: 'rubble', rough: 1 }, wood: { t: 'wood_planks', rough: 0.85 }, beam: { t: 'wood_beam', rough: 0.85 },
  iron: { t: 'iron', rough: 0.55, metal: 0.7 }, ground: { t: 'ground_moss', rough: 1 }, thatch: { t: 'thatch', rough: 1, double: true },
  ivy: { map: 'ivy_cards', alpha: true }, banner: { map: 'banner', alpha: true },
  gold: { color: 0xc9a35a, rough: 0.4, metal: 0.8 }, glow: { glow: true }, enamel: { color: 0x7a1030, rough: 0.3 },
  foliage: { t: 'ground_moss', rough: 0.9, double: true }, needles: { t: 'ground_moss', rough: 0.95 },
  bark: { t: 'bark', rough: 0.95, double: true }, leaves: { map: 'leaf_cards', alpha: true }, canopy: { t: 'ground_moss', rough: 0.9 },
  // the corruption: its own colours in every preset (like the banner), glowing
  blossom: { map: 'blossom_cards', alpha: true, glowMap: 0.42 }, blossomCore: { color: 0x3a1048, rough: 0.95, emissive: [0.05, 0.0, 0.07] },
  glowBlight: { glowFixed: [1.6, 0.16, 1.4] }, gills: { glowFixed: [0.95, 0.32, 1.9], vc: true },
  crystal: { color: 0xc060e0, rough: 0.18, metal: 0.15, emissive: [0.55, 0.05, 0.6] },
  shroomCap: { color: 0x8a3aa8, rough: 0.55, double: true }, vine: { color: 0x3e2c4a, rough: 0.8 }, flesh: { color: 0xe4d4ee, rough: 0.8, double: true },
  glowWitch: { glowFixed: [2.2, 0.75, 2.9] }, glowBrew: { glowFixed: [0.9, 2.8, 1.1] }, glowMush: { glowFixed: [0.7, 2.4, 2.9] }, rune: { glowFixed: [0.13, 0.42, 0.55] }, runeWitch: { glowFixed: [0.5, 0.14, 0.62] },
};
const NOSHADOW = new Set(['rune', 'runeWitch', 'glow', 'ivy', 'glowWitch', 'glowBrew', 'glowMush', 'glowBlight', 'gills']);
const NOCOLLIDE = new Set(['rune', 'runeWitch', 'glow', 'ivy', 'banner', 'glowWitch', 'glowBrew', 'glowMush', 'foliage', 'needles', 'leaves', 'canopy', 'blossom', 'blossomCore', 'glowBlight', 'gills', 'shroomCap', 'vine']);
// the giants' leafy cores take the giants' leaf colour in every preset (not the orchard trees' blossom)
const GRADE_ALIAS = { canopy: 'leaves' };

// ---- textures: colour maps live in canvases so a colour preset can regrade them on the device ----
// grading: keep a share `sat` of the texture's own colour variation, then scale it so its average
// colour lands on the preset's target colour. Normal maps never change.
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const IMG = {};
function img(name) { if (!IMG[name]) { const im = new Image(); im.src = TEX[name]; IMG[name] = { im, ready: im.decode().catch(() => {}) }; } return IMG[name]; }
function canvasTex(srcName, aniso, clamp) {
  const c = document.createElement('canvas'); c.width = c.height = 4;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  t.wrapS = t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.userData = { src: srcName, canvas: c, orig: null, mean: null };
  return t;
}
function regrade(t, g) {
  const U = t.userData, im = IMG[U.src].im;
  if (!U.orig) {
    const c = U.canvas; c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0); U.orig = x.getImageData(0, 0, c.width, c.height);
    t.dispose();   // the 4 px placeholder was already sent to the graphics card: drop it so the full-size image replaces it
    const d = U.orig.data; const m = [0, 0, 0]; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; n++; }
    U.mean = m.map((v) => v / Math.max(1, n));
  }
  const x = U.canvas.getContext('2d'), out = new ImageData(new Uint8ClampedArray(U.orig.data), U.orig.width, U.orig.height), d = out.data;
  if (g && Array.isArray(g)) {
    const T = hex(g[0]), sat = g[1], M = U.mean, ml = 0.299 * M[0] + 0.587 * M[1] + 0.114 * M[2];
    const k = [0, 1, 2].map((i) => T[i] / Math.max(1, ml + (M[i] - ml) * sat));
    for (let i = 0; i < d.length; i += 4) { const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; for (let j = 0; j < 3; j++) d[i + j] = (l + (d[i + j] - l) * sat) * k[j]; }
  } else if (g && g.leaf) {
    // ivy sheet: leaves and wisteria flowers graded separately (a flower pixel is bluer than it is green)
    const L = hex(g.leaf), F = hex(g.flower), sum = { l: [0, 0, 0, 0], f: [0, 0, 0, 0] };
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const b = d[i + 2] > d[i + 1] + 10 ? sum.f : sum.l; b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++; }
    const kl = [0, 1, 2].map((j) => L[j] / Math.max(1, sum.l[j] / Math.max(1, sum.l[3]))), kf = [0, 1, 2].map((j) => F[j] / Math.max(1, sum.f[j] / Math.max(1, sum.f[3])));
    for (let i = 0; i < d.length; i += 4) { const k = d[i + 2] > d[i + 1] + 10 ? kf : kl; for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * k[j]; }
  }
  x.putImageData(out, 0, 0); t.needsUpdate = true;
}
function loadTex(name, srgb, aniso) {
  const t = new THREE.TextureLoader().load(TEX[name]);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function makeMaterials(aniso) {
  const out = {};
  for (const [k, d] of Object.entries(MAT)) {
    if (d.glow) { out[k] = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.15, 0.4), side: THREE.DoubleSide, toneMapped: false }); continue; }
    if (d.glowFixed) { out[k] = new THREE.MeshBasicMaterial({ color: new THREE.Color(...d.glowFixed), side: THREE.DoubleSide, toneMapped: false, vertexColors: !!d.vc }); continue; }
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: d.rough ?? 0.9, metalness: d.metal || 0 });
    m.userData.baseRough = m.roughness;
    if (d.t) { img(d.t + '_color'); m.map = canvasTex(d.t + '_color', aniso, false); m.normalMap = loadTex(d.t + '_normal', false, aniso); m.normalScale.set(1.1, 1.1); }
    if (d.map) { img(d.map); m.map = canvasTex(d.map, aniso, true); m.alphaTest = 0.45; m.side = THREE.DoubleSide; }
    if (d.color) m.color.set(d.color);
    if (d.emissive) m.emissive.setRGB(...d.emissive);
    if (d.glowMap) { m.emissive.setRGB(d.glowMap, d.glowMap, d.glowMap); m.emissiveMap = m.map; }
    m.userData.tint = d.tint || null;
    if (d.double) m.side = THREE.DoubleSide;
    out[k] = m;
  }
  return out;
}

// ---- the demo castle, laid out on the 1 m grid ---------------------------------------------------
// front wall at z = 0 (outside +z), gatehouse in the middle, corner towers at x = ±24, back at z = −40.
const D = Math.PI / 180;
export function castlePlan() {
  const P = [];
  const put = (piece, x, z, rotDeg = 0) => P.push({ piece, x, z, r: rotDeg * D });
  // gatehouse = tower + gate block + tower
  put('gate_block', 0, 0); put('tower', -8, 0); put('tower', 8, 0);
  // corners (the corner tower turns its two doors to face the walls)
  put('tower_corner', -24, 0, 0); put('tower_corner', 24, 0, 90); put('tower_corner', -24, -40, -90); put('tower_ruin', 24, -40, 180);
  // front walls: tower faces at x = ±20 and ±12
  put('wall_8m', -20, 0); put('wall_8m', 12, 0);
  // side walls run along z; outside faces outward
  const sideL = ['wall_8m', 'wall_broken_8m', 'wall_8m', 'wall_8m'], sideR = ['wall_8m', 'wall_8m', 'wall_broken_8m', 'wall_8m'];
  for (let i = 0; i < 4; i++) { put(sideL[i], -24, -36 + i * 8, -90); put(sideR[i], 24, -4 - i * 8, 90); }
  // back wall runs from x = 20 to −20, outside −z
  const back = ['wall_8m', 'wall_8m', 'wall_broken_8m', 'wall_8m', 'wall_8m'];
  for (let i = 0; i < 5; i++) put(back[i], 20 - i * 8, -40, 180);
  put('keep_great_hall', 0, -24);
  return P;
}

// the walled village: same gatehouse at the origin, long wall runs, huts along a lane.
// corner towers at x = ±40, z = 0 / −40; huts inside.
export function villagePlan() {
  const P = [], put = (piece, x, z, rotDeg = 0) => P.push({ piece, x, z, r: rotDeg * D });
  put('gate_block', 0, 0); put('tower', -8, 0); put('tower', 8, 0);
  put('tower_corner', -40, 0, 0); put('tower_corner', 40, 0, 90); put('tower_corner', -40, -40, -90); put('tower_ruin', 40, -40, 180);
  put('wall_24m', -36, 0); put('wall_24m', 12, 0);                                   // front: 24 m runs either side of the gate
  put('wall_32m', -40, -36, -90);                                                    // west side: one 32 m run
  put('wall_ruin_24m', 40, -4, 90); put('wall_8m', 40, -28, 90);                     // east side: a long breached run, then 8 m
  put('wall_32m', 36, -40, 180); put('wall_16m', 4, -40, 180); put('wall_24m', -12, -40, 180);   // back: 32 + 16 + 24 = 72 m
  // huts: doors face the lane that runs from the gate to the back wall
  put('hut_long', -13, -12, 90); put('hut_round', -24, -12, 90); put('hut_round', -14, -22, 90); put('hut_long', -26, -24, 90);
  put('hut_ruin', -13, -31, 90); put('hut_round', -30, -33, 45);
  put('hut_round', 13, -11, -90); put('hut_long', 14, -21, -90); put('hut_round', 13, -31, -90); put('hut_ruin', 26, -13, -90);
  put('hut_long', 27, -27, -90); put('hut_round', 33, -12, -90);
  return P;
}

const VIEWS = {
  three: { p: [-66, 50, 46], t: [2, 0, -20], fov: 34 },
  wo_three: { p: [-120, 600, 800], t: [0, 0, -160], fov: 40 }, wo_bird: { p: [0, 1450, 120], t: [0, 0, -70], fov: 50 },
  wo_cross: { p: [-10, 30, 90], t: [-40, 70, -390], fov: 52 }, wo_east: { p: [700, 260, 300], t: [400, 0, -120], fov: 42 }, wo_west: { p: [-720, 240, 320], t: [-440, 0, -80], fov: 42 },
  front: { p: [0, 12, 64], t: [0, 7, -10], fov: 34 },
  bird: { p: [0, 92, 8], t: [0, 0, -20], fov: 38 },
  bailey: { p: [14, 16, -4], t: [-4, 5, -24], fov: 50, inside: true },
  vthree: { p: [-80, 58, 60], t: [0, 0, -20], fov: 36 },
  wthree: { p: [-200, 105, 215], t: [0, 4, 0], fov: 38 }, wwall: { p: [-70, 34, 46], t: [-22, 14, 0], fov: 44, inside: true },
  wfarm: { p: [FARM.x + 22, groundAt(FARM.x, FARM.z) + 14, FARM.z + 26], t: [FARM.x + 2, groundAt(FARM.x, FARM.z) + 2, FARM.z + 3], fov: 46, inside: true },
  wwitch: { p: [WITCH.x - 8, groundAt(WITCH.x, WITCH.z) + 8.5, WITCH.z - 21], t: [WITCH.x - 0.5, groundAt(WITCH.x, WITCH.z) + 4.2, WITCH.z], fov: 50, inside: true }, vfront: { p: [0, 16, 82], t: [0, 6, -16], fov: 34 },
  vlane: { p: [4, 6.5, -6], t: [-3, 2, -26], fov: 62, inside: true }, vbird: { p: [0, 120, 4], t: [0, 0, -20], fov: 40 }, vhuts: { p: [3, 17, 0], t: [-18, 1, -24], fov: 50, inside: true },
  gate: { p: [-22, 14, 26], t: [0, 7, 0], fov: 34 },
  // the Fallen Crown (ruined hill-city)
  rthree: { p: [-150, 92, 170], t: [0, 12, 0], fov: 38 }, rbird: { p: [0, 250, 30], t: [0, 0, 0], fov: 40 },
  rgate: { p: [-30, 9, 124], t: [0, 14, 40], fov: 46, inside: true },
  rtree: { p: [4, 15, 41], t: [RU.TREE.x + 2, 30, RU.TREE.z - 2], fov: 60, inside: true },
  rcrown: { p: [44, 40, 52], t: [0, 20, 0], fov: 42, inside: true },
  rtown: { p: [-58, 14, 30], t: [-20, 4, 58], fov: 56, inside: true },
  // the Old Growth (giant trees)
  fthree: { p: [-250, 150, 290], t: [0, 25, 0], fov: 38 }, fbird: { p: [0, 470, 60], t: [0, 0, 0], fov: 42 },
  fpath: { p: [FO.pathX(203), FO.ground(FO.pathX(203), 203) + 2.6, 203], t: [FO.pathX(170), FO.ground(FO.pathX(170), 170) + 16, 170], fov: 60, inside: true },
  felder: { p: [FO.ELDER.x + 22, FO.ground(FO.ELDER.x + 22, FO.ELDER.z + 24) + 1.9, FO.ELDER.z + 24], t: [FO.ELDER.x, 48, FO.ELDER.z], fov: 72, inside: true },
  fclear: { p: [30, FO.ground(30, 68) + 14, 68], t: [FO.ELDER.x, 52, FO.ELDER.z], fov: 66, inside: true },
  cthree: { p: [-330, 170, 360], t: [0, 80, -20], fov: 40 }, cbird: { p: [0, 620, 80], t: [0, 0, 0], fov: 44 },
  cpath: { p: [CO.pathX(272), CO.ground(CO.pathX(272), 272) + 2.6, 272], t: [CO.HEART.x, 110, CO.HEART.z], fov: 58, inside: true },
  cnear: { p: [CO.pathX(110) - 6, CO.ground(CO.pathX(110), 110) + 3, 110], t: [CO.HEART.x, 95, CO.HEART.z], fov: 70, inside: true },
  cfoot: { p: [CO.pathX(62) + 4, CO.ground(CO.pathX(62), 62) + 2, 62], t: [CO.HEART.x, 70, CO.HEART.z], fov: 78, inside: true },
  cside: { p: [260, 60, 60], t: [CO.HEART.x, 95, CO.HEART.z], fov: 50, inside: true },
  cvines: { p: [-70, 34, 100], t: [CO.HEART.x, 66, CO.HEART.z], fov: 62, inside: true },
  athree: { p: [-150, 78, 178], t: [0, 8, 0], fov: 42 },
  cw_three: { p: [-1650, 1250, 1900], t: [0, 60, 0], fov: 40 }, cw_bird: { p: [0, 3300, 260], t: [0, 0, 0], fov: 46 },
  cw_col: { p: [700, 230, 560], t: [100, 120, -120], fov: 46, inside: true }, cw_westv: { p: [-640, 210, -40], t: [-930, 100, -430], fov: 46, inside: true },
  cw_eastv: { p: [600, 150, 330], t: [905, 90, 40], fov: 46, inside: true }, cw_riverv: { p: [-260, 110, 760], t: [300, 30, 560], fov: 50, inside: true }, abird: { p: [0, 430, 40], t: [0, 0, 0], fov: 44 },
  agreat: { p: [ALT.great.x + 10, 6, ALT.great.z + 50], t: [ALT.great.x, 22, ALT.great.z - 2], fov: 60, inside: true },
  adome: { p: [ALT.dome.x - 8, 5, ALT.dome.z + 36], t: [ALT.dome.x, 15, ALT.dome.z], fov: 62, inside: true },
  ainside: { p: [ALT.dome.x + 2, 2.8, ALT.dome.z + 9], t: [ALT.dome.x, 22, ALT.dome.z - 6], fov: 78, inside: true },
  agrove: { p: [ALT.grove.x + 20, 6, ALT.grove.z + 36], t: [ALT.grove.x, 14, ALT.grove.z - 10], fov: 62, inside: true },
  ablight: { p: [ALT.blight.x - 20, 6, ALT.blight.z + 36], t: [ALT.blight.x, 14, ALT.blight.z - 10], fov: 62, inside: true },
  bthree: { p: [-240, 140, 280], t: [0, 20, -10], fov: 38 }, bbird: { p: [0, 470, 60], t: [0, 0, 0], fov: 42 },
  bpath: { p: [BW.pathX(203), BW.ground(BW.pathX(203), 203) + 2.6, 203], t: [BW.pathX(165), BW.ground(BW.pathX(165), 165) + 16, 165], fov: 60, inside: true },
  bdeep: { p: [BW.pathX(70) + 3, BW.ground(BW.pathX(70), 70) + 3, 70], t: [BW.HEART.x, 26, BW.HEART.z], fov: 64, inside: true },
  bheart: { p: [BW.HEART.x - 70, 92, BW.HEART.z + 105], t: [BW.HEART.x, 30, BW.HEART.z], fov: 52, inside: true },
  bunder: { p: [BW.HEART.x + 9, BW.ground(BW.HEART.x + 9, BW.HEART.z + 20) + 2, BW.HEART.z + 20], t: [BW.HEART.x - 4, 38, BW.HEART.z - 6], fov: 80, inside: true },
  fsnag: { p: [FO.SNAG.x - 26, FO.ground(FO.SNAG.x - 26, FO.SNAG.z + 14) + 6, FO.SNAG.z + 14], t: [FO.SNAG.x, FO.ground(FO.SNAG.x, FO.SNAG.z) + 14, FO.SNAG.z], fov: 55, inside: true },
};

export function startViewer(el) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(el.clientWidth, el.clientHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const sky = 0x2a1030; scene.background = new THREE.Color(sky); scene.fog = new THREE.Fog(sky, 90, 190);
  const camera = new THREE.PerspectiveCamera(34, el.clientWidth / el.clientHeight, 0.3, 600);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.49; controls.minDistance = 3; controls.maxDistance = 480;

  scene.add(new THREE.HemisphereLight(0xb2a6dc, 0x2a2622, 1.05));
  const key = new THREE.DirectionalLight(0xf4e8f2, 2.7); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); const sc = key.shadow.camera; sc.left = -46; sc.right = 46; sc.top = 46; sc.bottom = -46; sc.near = 10; sc.far = 220;
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05;
  key.position.set(-40, 62, 46); key.target.position.set(0, 0, -20); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xb48cff, 0.9); rim.position.set(40, 30, -70); scene.add(rim);

  const mats = makeMaterials(renderer.capabilities.getMaxAnisotropy());
  const hemi = scene.children.find((o) => o.isHemisphereLight);
  // sky: a painted gradient (with stars at night) behind everything
  const skyCanvas = document.createElement('canvas'); skyCanvas.width = 1024; skyCanvas.height = 512;
  const skyTex = new THREE.CanvasTexture(skyCanvas); skyTex.colorSpace = THREE.SRGBColorSpace;
  function paintSky(P) {
    const x = skyCanvas.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, P.sky[0]); g.addColorStop(0.55, P.sky[1]); g.addColorStop(1, P.sky[2]); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
    if (P.stars) { let a = 7; const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 420; i++) { const y = Math.pow(rnd(), 1.6) * 380, r = rnd() < 0.06 ? 1.6 : 0.8; x.fillStyle = `rgba(255,250,240,${0.35 + 0.6 * rnd() * (1 - y / 420)})`; x.beginPath(); x.arc(rnd() * 1024, y, r, 0, 6.283); x.fill(); } }
    skyTex.needsUpdate = true; scene.background = skyTex;
  }
  let presetKey = 'dusk';
  // the sun/moon keeps its direction; how far it stands and how much ground its shadows cover depends on the scene
  const keyVec = new THREE.Vector3(-40, 62, 46);
  function placeKey(wide) {
    if ((current === 'world' && world.visible) || (current === 'cwood' && cw.grp.visible)) { const f = walking ? walker.p : controls.target; followKey(f.x, f.z, true); return; }
    const tgt = wide ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(0, 0, -20), d = wide ? 260 : keyVec.length(), e = wide ? 128 : 46;
    key.target.position.copy(tgt); key.position.copy(tgt).addScaledVector(keyVec.clone().normalize(), d);
    const sc = key.shadow.camera; sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.near = wide ? 60 : 10; sc.far = wide ? 520 : 220; sc.updateProjectionMatrix();
    key.shadow.normalBias = wide ? 0.12 : 0.05;
  }
  async function applyPreset(k) {
    const P = PRESETS[k]; if (!P) return; presetKey = k;
    paintSky(P); scene.fog.color.set(P.fog);
    hemi.color.set(P.hemi[0]); hemi.groundColor.set(P.hemi[1]); hemi.intensity = P.hemi[2];
    key.color.set(P.key[0]); key.intensity = P.key[1]; keyVec.set(...P.key[2]); placeKey((current === 'wilds' || current === 'ruins' || current === 'forest' || current === 'blight' || current === 'colossus' || current === 'altars') && !shelf.visible); rim.color.set(P.rim[0]); rim.intensity = P.rim[1];
    renderer.toneMappingExposure = P.exposure; mats.glow.color.setRGB(...P.glow);
    await Promise.all(Object.values(IMG).map((v) => v.ready));
    for (const [mk, m] of Object.entries(mats)) {
      if (!m.map || !m.map.userData.canvas) continue;
      const g = P.grade ? (P.grade[mk] ?? P.grade[GRADE_ALIAS[mk]]) : null; regrade(m.map, g);
      if (m.userData.tint) { if (g) m.color.setRGB(1, 1, 1); else m.color.setRGB(...m.userData.tint); }
      m.roughness = (P.rough && P.rough[mk]) ?? m.userData.baseRough;
    }
    // the ground and road planes carry their own copies of the moss and flagstone materials
    for (const o of [ground, road]) o.material.roughness = mats[o === ground ? 'ground' : 'flag'].roughness;
    try { localStorage.setItem('ruinkit.preset', k); } catch (e) {}
    dirty = 3;
  }
  // build each piece once
  const t0 = performance.now();
  const built = {}; for (const [k, f] of Object.entries(PIECES)) built[k] = f();
  const buildMs = performance.now() - t0;

  // ground: a mossy field with a worn road to the gate
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), mats.ground.clone());
  { const uv = ground.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 400, uv.getY(i) * 400);
    const col = new Float32Array(uv.count * 3).fill(1.0); ground.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  ground.receiveShadow = true; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(5, 40).rotateX(-Math.PI / 2), mats.flag.clone());
  { const uv = road.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5 / 3, uv.getY(i) * 40 / 3);
    road.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).fill(0.85), 3)); }
  road.position.set(0, 0.012, 22); road.receiveShadow = true; scene.add(road);
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(5, 9).rotateX(-Math.PI / 2), road.material);
  { const uv = yard.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5 / 3, uv.getY(i) * 9 / 3);
    yard.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).fill(0.8), 3)); }
  yard.position.set(0, 0.012, -7.5); yard.receiveShadow = true; scene.add(yard);

  // ---- scenes: one InstancedMesh per (piece, material); copies share geometry and textures
  const hsh = (x, z) => { const s = Math.sin(x * 12.9 + z * 78.2) * 43758.5; return s - Math.floor(s); };
  function buildScene(name, plan, extras = [], opts = {}) {
    const grp = new THREE.Group(); grp.name = name; grp.visible = false; scene.add(grp);
    const byPiece = {}; for (const p of plan) (byPiece[p.piece] || (byPiece[p.piece] = [])).push(p);
    const geos = []; let tris = 0;
    for (const [pn, list] of Object.entries(byPiece)) {
      const B = built[pn];
      const mtx = list.map((p) => new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y || 0, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.r), new THREE.Vector3(p.s || 1, p.s || 1, p.s || 1)));
      for (const [mat, g] of Object.entries(B.meshes)) {
        const im = new THREE.InstancedMesh(g, mats[mat], list.length); im.name = `${pn}__${mat}`;
        mtx.forEach((m, i) => { im.setMatrixAt(i, m); const t = 0.92 + 0.12 * hsh(list[i].x, list[i].z); im.setColorAt(i, new THREE.Color(t, t, t * 0.98)); });
        im.castShadow = !NOSHADOW.has(mat); im.receiveShadow = mat !== 'glow';
        im.computeBoundingSphere(); grp.add(im);
        tris += g.attributes.position.count / 3 * list.length;
        if (!opts.noCollider && !NOCOLLIDE.has(mat) && !B.collide) for (const m of mtx) geos.push(g.clone().applyMatrix4(m));
      }
      if (B.collide && !opts.noCollider) for (const m of mtx) { const c = B.collide.clone().applyMatrix4(m); c.userData.noClimb = !B.climbable; geos.push(c); }   // giants: only their low collision shell
    }
    // one-off meshes (a wall built along the ground, the ground itself): drawn as they are
    for (const E of extras) for (const [mat, g] of Object.entries(E.meshes)) {
      const m = new THREE.Mesh(g, mats[mat]); m.name = `${E.name}__${mat}`; m.castShadow = !NOSHADOW.has(mat) && !E.noShadow; m.receiveShadow = mat !== 'glow'; grp.add(m);
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (!NOCOLLIDE.has(mat)) geos.push(g.index ? g.toNonIndexed() : g);
    }
    return { grp, plan, tris, extras, collider: opts.noCollider ? null : makeCollider(geos), used: Object.fromEntries(Object.entries(byPiece).map(([k, l]) => [k, l.length])) };
  }
  // the wilds: a height-field ground, a wall built along it, towers, huts and woods standing on it
  const terrain = (() => {
    const g = new THREE.PlaneGeometry(320, 320, 160, 160); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundAt(x, z)); uv.setXY(i, x / 4, -z / 4); }
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); g.computeVertexNormals();
    return { name: 'terrain', meshes: { ground: g }, noShadow: true };
  })();
  const run = wallRun(wallPoints(), { name: 'wall_run_hills', ground: groundAt, ruins: [6, 11], seed: 29 });
  // ---- the Fallen Crown: ground, three wall rings, the terrace levels, paved streets
  const colourOf = (g, v = 1) => { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(v), 3)); return g; };
  const metreUV = (g, tile) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / tile; uv[i * 2 + 1] = -p.getZ(i) / tile; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
  const ruinsTerrain = (() => {
    const g = new THREE.PlaneGeometry(360, 360, 180, 180); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, RU.ground(p.getX(i), p.getZ(i)));
    metreUV(g, 4); colourOf(g); g.computeVertexNormals();
    return { name: 'ruins_ground', meshes: { ground: g }, noShadow: true };
  })();
  const outerRun = wallRun(RU.outerPoints(), { name: 'ruins_outer_wall', ground: () => 0, ruins: RU.OUTER.ruins, seed: 53 });
  const tier1Run = wallRun(RU.tierPoints(RU.TIER1, 0), { name: 'ruins_terrace_wall_1', ground: () => 0, seed: 61 });
  const tier2Run = wallRun(RU.tierPoints(RU.TIER2, RU.TIER1.y), { name: 'ruins_terrace_wall_2', ground: () => RU.TIER1.y, seed: 67 });
  const terraces = (() => {
    const shape = (pts) => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const o1 = RU.terraceOutline(RU.TIER1), o2 = RU.terraceOutline(RU.TIER2);
    const s1 = shape(o1); s1.holes.push(new THREE.Path(o2.map(([x, z]) => new THREE.Vector2(x, -z))));
    const g1 = new THREE.ShapeGeometry(s1).rotateX(-Math.PI / 2).translate(0, RU.TIER1.y - 0.02, 0);
    const g2 = new THREE.ShapeGeometry(shape(o2)).rotateX(-Math.PI / 2).translate(0, RU.TIER2.y - 0.02, 0);
    // streets: the lower ring, the main street from the gate, the terrace ring, the road south
    const ring = (a, b, y) => new THREE.RingGeometry(a, b, 120, 1).rotateX(-Math.PI / 2).translate(0, y, 0);
    const main = new THREE.PlaneGeometry(4.2, 22).rotateX(-Math.PI / 2).translate(0, 0.04, 61);
    const road = (() => { const P = RU.roadPath(), pos = [], idx = [];
      P.forEach((q, i) => { const n = P[Math.min(P.length - 1, i + 1)], m = P[Math.max(0, i - 1)], dx = n.x - m.x, dz = n.z - m.z, L = Math.hypot(dx, dz), nx = -dz / L * 2.6, nz = dx / L * 2.6;
        for (const s of [1, -1]) { const x = q.x + nx * s, z = q.z + nz * s; pos.push(x, RU.ground(x, z) + 0.12, z); }
        if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); } return g.toNonIndexed(); })();
    const paved = [ring(58.5, 62.5, 0.02), main, ring(29.5, 33.5, RU.TIER1.y + 0.02), road].map((g) => colourOf(metreUV(g.index ? g.toNonIndexed() : g, 3), 0.88));
    const ni = (g) => (g.index ? g.toNonIndexed() : g); const grass = colourOf(metreUV(ni(g1), 4)), crown = colourOf(metreUV(ni(g2), 3), 0.92);
    const merge = (list) => { const out = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) { const n = list.reduce((a, g) => a + g.attributes[k].array.length, 0), arr = new Float32Array(n); let o = 0; for (const g of list) { arr.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(arr, list[0].attributes[k].itemSize)); } return out; };
    return { name: 'ruins_terraces_and_streets', meshes: { ground: grass, flag: merge([crown, ...paved]) } };
  })();
  const ruinsPlanList = RU.ruinsPlan(outerRun.towers.slice(1, -1));
  // ---- the Corrupted Old Growth: dark ground going near-black toward the heart, glowing veins spreading from it,
  // a half-swallowed path, and drifting motes of light
  const corruptLand = (M, tag) => {
  const terrain = (() => {
    const g = new THREE.PlaneGeometry(M.SIZE, M.SIZE, M.SIZE / 2, M.SIZE / 2); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), cu = M.corruption(x, z); p.setY(i, M.ground(x, z));
      col.set([0.82 - 0.66 * cu, 0.82 - 0.74 * cu, 0.82 - 0.6 * cu], i * 3); }
    metreUV(g, 4); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    return { name: tag + '_floor', meshes: { ground: g }, noShadow: true };
  })();
  const veins = (() => { const pos = [];
    for (const V of M.groundVeins()) for (let i = 0; i < V.length - 1; i++) {
      const a = V[i], b = V[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      const q = (P, s, w) => [P.x + nx * w * s, M.ground(P.x + nx * w * s, P.z + nz * w * s) + 0.08, P.z + nz * w * s];
      const A1 = q(a, -1, a.w), A2 = q(a, 1, a.w), B1 = q(b, -1, b.w), B2 = q(b, 1, b.w); pos.push(...A1, ...B1, ...A2, ...A2, ...B1, ...B2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    return { name: tag + '_ground_veins', meshes: { glowBlight: g }, noShadow: true }; })();
  const path = (() => { const P = M.pathPoints(), pos = [], idx = [];
    P.forEach((q, i) => { const n = P[Math.min(P.length - 1, i + 1)], m = P[Math.max(0, i - 1)], dx = n.x - m.x, dz = n.z - m.z, L = Math.hypot(dx, dz), nx = -dz / L * 1.6, nz = dx / L * 1.6;
      for (const s of [1, -1]) { const x = q.x + nx * s, z = q.z + nz * s; pos.push(x, M.ground(x, z) + 0.1, z); }
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
    const ng = metreUV(g.toNonIndexed(), 3), c = new Float32Array(ng.attributes.position.count * 3);
    for (let i = 0; i < c.length / 3; i++) { const cu = M.corruption(ng.attributes.position.getX(i), ng.attributes.position.getZ(i)); c.set([0.7 - 0.45 * cu, 0.7 - 0.55 * cu, 0.7 - 0.4 * cu], i * 3); }
    ng.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return { name: tag + '_path', meshes: { flag: ng } }; })();
  return [terrain, veins, path]; };
  // ---- the Old Growth: forest floor and the old flagstone path
  const forestTerrain = (() => {
    const g = new THREE.PlaneGeometry(FO.SIZE, FO.SIZE, FO.SIZE / 2, FO.SIZE / 2); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, FO.ground(p.getX(i), p.getZ(i)));
    metreUV(g, 4); colourOf(g, 0.82); g.computeVertexNormals();
    return { name: 'forest_floor', meshes: { ground: g }, noShadow: true };
  })();
  const forestPath = (() => { const P = FO.pathPoints(), pos = [], idx = [];
    P.forEach((q, i) => { const n = P[Math.min(P.length - 1, i + 1)], m = P[Math.max(0, i - 1)], dx = n.x - m.x, dz = n.z - m.z, L = Math.hypot(dx, dz), nx = -dz / L * 1.6, nz = dx / L * 1.6;
      for (const s of [1, -1]) { const x = q.x + nx * s, z = q.z + nz * s; pos.push(x, FO.ground(x, z) + 0.1, z); }
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
    return { name: 'forest_path', meshes: { flag: colourOf(metreUV(g.toNonIndexed(), 3), 0.7) } }; })();
  const SCENES = { castle: buildScene('Castle', castlePlan()), village: buildScene('Village', villagePlan()), wilds: buildScene('Wilds', wildsPlan(run.towers), [terrain, run]),
    ruins: buildScene('Ruins', ruinsPlanList, [ruinsTerrain, outerRun, tier1Run, tier2Run, terraces]),
    forest: buildScene('Old Growth', FO.forestPlan(), [forestTerrain, forestPath]),
    blight: buildScene('Corrupted Old Growth', BW.blightPlan(), corruptLand(BW, 'blight')),
    colossus: buildScene('The Colossus', CO.blightPlan(), corruptLand(CO, 'colossus')),
    altars: buildScene('The Altars', ALT.plan, [(() => {   // a flat meadow to stand them on, darkened round the corrupted one
      const g = new THREE.PlaneGeometry(ALT.SIZE, ALT.SIZE, ALT.SIZE / 4, ALT.SIZE / 4); g.rotateX(-Math.PI / 2); metreUV(g, 4); colourOf(g, 0.82);
      const p = g.attributes.position, c = g.attributes.color;
      for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) - ALT.blight.x, p.getZ(i) - ALT.blight.z), t = Math.max(0, Math.min(1, (70 - d) / 40));
        c.setXYZ(i, c.getX(i) * (1 - 0.72 * t), c.getY(i) * (1 - 0.86 * t), c.getZ(i) * (1 - 0.6 * t)); }
      g.computeVertexNormals(); return { name: 'altar_meadow', meshes: { ground: g }, noShadow: true }; })()]) };
  // drifting motes of light over the corruption, thickest near the heart (one draw for all of them)
  const addMotes = (S, M, n) => { const r = (() => { let a = 5; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })(), pos = [], col = [], cols = [[2.4, 0.35, 2.1], [1.6, 0.5, 2.6], [0.6, 2.0, 2.6]];
    for (let k = 0; k < n; k++) { const x = (r() * 2 - 1) * (M.HALF - 5), z = (r() * 2 - 1) * (M.HALF - 5); if (r() > M.corruption(x, z) * 0.95 + 0.05) continue;
      pos.push(x, M.ground(x, z) + 0.4 + Math.pow(r(), 1.6) * 16, z); col.push(...cols[k % 7 === 0 ? 2 : k % 2]); }
    const gc = document.createElement('canvas'); gc.width = gc.height = 32; const gx = gc.getContext('2d'), gr = gx.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 32, 32);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const motes = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.45, map: new THREE.CanvasTexture(gc), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    motes.name = 'motes'; S.grp.add(motes); S.motes = pos.length / 3; };
  addMotes(SCENES.blight, BW, 2600); addMotes(SCENES.colossus, CO, 4200);
  // ---- near and far: every giant has a light far version. Giants within 160 m of the camera are drawn in
  // full; the rest use their far version. Re-sorted whenever the camera has moved 4 m.
  // opts.all: every piece swaps by distance (pieces with no far version keep their shape, but cast no shadow when far);
  // opts.farNoShadow: far copies cast no shadow (on a map, shadows are drawn only round you)
  function setupLOD(S, NEAR = 160, opts = {}) {
    const kinds = {}; for (const p of S.plan) if ((built[p.piece + '_far'] && (opts.all || !p.piece.startsWith('tree_'))) || opts.all) (kinds[p.piece] || (kinds[p.piece] = [])).push(p);
    const L = Object.entries(kinds).map(([pn, list]) => {
      const mtx = list.map((p) => new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y || 0, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.r), new THREE.Vector3(p.s || 1, p.s || 1, p.s || 1)));
      const nearMeshes = S.grp.children.filter((o) => o.isInstancedMesh && o.name.startsWith(pn + '__'));
      const FB = built[pn + '_far'] || built[pn];
      const farMeshes = Object.entries(FB.meshes).map(([mat, g]) => { const im = new THREE.InstancedMesh(g, mats[mat], list.length); im.name = `${pn}_far__${mat}`; im.castShadow = !NOSHADOW.has(mat) && !opts.farNoShadow; im.receiveShadow = true; S.grp.add(im); return im; });
      for (const m of [...nearMeshes, ...farMeshes]) m.frustumCulled = false;
      return { pn, list, mtx, nearMeshes, farMeshes };
    });
    let lastPos = null;
    S.lod = (cam, force) => {
      if (!force && lastPos && lastPos.distanceTo(cam) < 4) return; lastPos = cam.clone(); const st = { near: 0, far: 0, nearTris: 0, farTris: 0 };
      for (const K of L) { let a = 0, b = 0;
        K.list.forEach((p, i) => { const near = (opts.d3 ? Math.hypot(p.x - cam.x, p.z - cam.z, (p.y || 0) - cam.y) : Math.hypot(p.x - cam.x, p.z - cam.z)) < NEAR; for (const m of near ? K.nearMeshes : K.farMeshes) m.setMatrixAt(near ? a : b, K.mtx[i]); if (near) a++; else b++; });
        for (const m of K.nearMeshes) { m.count = a; m.instanceMatrix.needsUpdate = true; } for (const m of K.farMeshes) { m.count = b; m.instanceMatrix.needsUpdate = true; }
        st.near += a; st.far += b; st.nearTris += a * built[K.pn].tris; st.farTris += b * (built[K.pn + '_far'] || built[K.pn]).tris; }
      S.lodState = st; if (!force) dirty = Math.max(dirty, 2);
    };
    S.lod(new THREE.Vector3(0, 0, 0), true);
  }
  setupLOD(SCENES.forest); setupLOD(SCENES.blight, 120); setupLOD(SCENES.colossus, 260); setupLOD(SCENES.altars, 170);   // the Colossus's crown is 260 m across: keep it whole from anywhere in its valley   // the corrupted giants are heavier (their blossom), so they swap sooner
  const castle = SCENES.castle.grp;
  // a lane of flagstones from the gate to the back of the village
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 30).rotateX(-Math.PI / 2), road.material);
  { const uv = lane.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3.2 / 3, uv.getY(i) * 30 / 3);
    lane.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).fill(0.72), 3)); }
  lane.position.set(0, 0.011, -22); lane.receiveShadow = true; SCENES.village.grp.add(lane);
  let current = 'castle';
  // ---- THE MAP: the scenes set down together on one land, joined by the King's Road, with the ten epic altars beside it
  const REG = Object.fromEntries(WM.REGIONS.map((R) => [R.key, R]));
  const world = new THREE.Group(); world.name = 'The Map'; world.visible = false; scene.add(world);
  SCENES.between = buildScene('Between the lands', WM.betweenPlan());
  const worldTerrain = (() => {
    const [x0, x1, z0, z1] = WM.EXTENT, C = 6, nx = Math.round((x1 - x0) / C), nz = Math.round((z1 - z0) / C), W = nx + 1;
    const pos = new Float32Array(W * (nz + 1) * 3), col = new Float32Array(W * (nz + 1) * 3), uv = new Float32Array(W * (nz + 1) * 2), deep = new Int8Array(W * (nz + 1));
    const own = WM.REGIONS.filter((R) => R.own);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * C, z = z0 + j * C, k = j * W + i, B = WM.groundTint(x, z);
      pos.set([x, B.h, z], k * 3); col.set(B.t, k * 3); uv.set([x / 4, -z / 4], k * 2);
      own.forEach((R, ri) => { const [lx, lz] = WM.toLocal(R, x, z), [a, b, c, d] = R.rect; if (lx > a + 5 && lx < b - 5 && lz > c + 5 && lz < d - 5) deep[k] = ri + 1; });
    }
    const idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
      if (deep[a] && deep[a] === deep[b] && deep[a] === deep[c] && deep[a] === deep[d]) continue;   // under a scene's own ground
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mats.ground); m.name = 'map_ground__ground'; m.receiveShadow = true; world.add(m);
    return { mesh: m, tris: idx.length / 3, bvh: new MeshBVH(g.clone()) };
  })();
  // the King's Road and its lanes: flagstone strips laid on the ground
  const roadMat = mats.flag.clone(); roadMat.polygonOffset = true; roadMat.polygonOffsetFactor = -2; roadMat.polygonOffsetUnits = -4;
  const strip = (P, w) => { const pos = [];
    const L = P.map((q, i) => { const n = P[Math.min(P.length - 1, i + 1)], m = P[Math.max(0, i - 1)], dx = n.x - m.x, dz = n.z - m.z, l = Math.hypot(dx, dz) || 1;
      return [-1, 1].map((s) => { const x = q.x - dz / l * w / 2 * s, z = q.z + dx / l * w / 2 * s; return [x, WM.ground(x, z) + 0.1, z]; }); });
    for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, d] = L[i + 1]; pos.push(...a, ...b, ...c, ...c, ...b, ...d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; } g.computeVertexNormals(); }
    return colourOf(metreUV(g, 3), 0.85); };
  const worldRoads = (() => {
    const list = [], main = []; for (let x = WM.ROAD_X[0]; x <= WM.ROAD_X[1]; x += 4) main.push({ x, z: WM.roadZ(x) }); list.push(strip(main, 4.4));
    for (const L of WM.LANES) { const P = [], z0 = WM.roadZ(L.x), n = Math.max(2, Math.ceil(Math.abs(L.z - z0) / 3)); for (let i = 0; i <= n; i++) P.push({ x: L.x, z: z0 + (L.z - z0) * i / n }); list.push(strip(P, 3.2)); }
    // a stone pad round each epic altar
    for (const A of WM.EPIC_SPOTS) { const g = new THREE.CircleGeometry(8.5, 40).rotateX(-Math.PI / 2).translate(A.x, A.y + 0.06, A.z); list.push(colourOf(metreUV(g.toNonIndexed(), 3), 0.8)); }
    const merged = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) { const arr = new Float32Array(list.reduce((a, g) => a + g.attributes[k].array.length, 0)); let o = 0; for (const g of list) { arr.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } merged.setAttribute(k, new THREE.BufferAttribute(arr, list[0].attributes[k].itemSize)); }
    const m = new THREE.Mesh(merged, roadMat); m.name = 'map_roads__flag'; m.receiveShadow = true; world.add(m); return { mesh: m, tris: merged.attributes.position.count / 3 };
  })();
  // the castle keeps its yard inside the gate
  { const yd = yard.clone(); yd.position.set(...(() => { const [x, z] = WM.toWorld(REG.castle, 0, -7.5); return [x, 0.012, z]; })()); yd.rotation.y = REG.castle.rot; world.add(yd); }
  // colliders on the map: each scene's own (turned and moved), the map's ground, and each altar once it has loaded
  const worldParts = WM.REGIONS.map((R) => ({ key: R.key, bvh: SCENES[R.key].collider.bvh, noClimb: SCENES[R.key].collider.noClimb, x: R.x, z: R.z, c: R.c, s: R.s, box: WM.worldBox(R, 2) }));
  worldParts.push({ key: 'between', bvh: SCENES.between.collider.bvh, noClimb: SCENES.between.collider.noClimb, x: 0, z: 0, c: 1, s: 0, box: WM.EXTENT });
  worldParts.push({ key: 'ground', bvh: worldTerrain.bvh, noClimb: null, x: 0, z: 0, c: 1, s: 0, box: WM.EXTENT });
  // ---- the ten epic altars: kept packed until you come near (each is ~100,000 triangles and eight textures),
  // and put away again when you walk far off. A soft light marks each one from afar.
  const gltf = new GLTFLoader(); gltf.setMeshoptDecoder(MeshoptDecoder);
  const unb64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const parseEpic = (id) => new Promise((res, rej) => { const E = EPIC.find((e) => e.id === id); gltf.parse(unb64(E.b64), '', (g) => {
    const lights = []; g.scene.traverse((o) => { if (o.isLight) lights.push(o); if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); for (const l of lights) l.parent.remove(l);
    let tris = 0; g.scene.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); g.scene.userData.tris = tris; res(g.scene); }, rej); });
  const disposeTree = (root) => root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [].concat(o.material)) { for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose(); } });
  function soupBVH(root) {
    root.updateMatrixWorld(true); let n = 0; root.traverse((o) => { if (o.isMesh) n += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; });
    const out = new Float32Array(n * 3), v = new THREE.Vector3(); let k = 0;
    root.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position, ix = o.geometry.index, c = ix ? ix.count : p.count;
      for (let i = 0; i < c; i++) { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld); out[k++] = v.x; out[k++] = v.y; out[k++] = v.z; } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); return new MeshBVH(g);
  }
  const beaconTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,240,220,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const epics = WM.EPIC_SPOTS.map((A) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: beaconTex, color: 0xffc98a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    sp.position.set(A.x, A.y + 5, A.z); sp.scale.set(14, 14, 1); world.add(sp);
    return { ...A, name: EPIC.find((e) => e.id === A.id).name, obj: null, loading: false, part: null, beacon: sp };
  });
  let epicBusy = false;
  function loadEpic(E) {
    if (E.obj || E.loading || epicBusy) return; E.loading = epicBusy = true;
    parseEpic(E.id).then((o) => {
      const G = E.grp || world, Ps = E.parts || worldParts;
      E.loading = epicBusy = false; if (!G.visible) { disposeTree(o); return; }
      o.position.set(E.x, E.y + 0.06, E.z); o.rotation.y = E.rot; G.add(o); E.obj = o; E.tris = o.userData.tris;
      E.part = { key: 'epic' + E.id, bvh: soupBVH(o), noClimb: null, x: 0, z: 0, c: 1, s: 0, box: [E.x - 9, E.x + 9, E.z - 9, E.z + 9] }; Ps.push(E.part);
      E.beacon.visible = false; shadowsStale = true; dirty = 3;
    }).catch((e) => { E.loading = epicBusy = false; E.failed = true; console.warn('altar', E.id, e); });
  }
  function unloadEpic(E) {
    if (!E.obj) return; (E.grp || world).remove(E.obj); disposeTree(E.obj); E.obj = null; E.beacon.visible = true;
    const Ps = E.parts || worldParts, i = Ps.indexOf(E.part); if (i >= 0) Ps.splice(i, 1); E.part = null; shadowsStale = true; dirty = 3;
  }
  // the sun follows you on the map, so shadows are sharp where you are (they're redrawn only when something changes)
  let keyAt = null, shadowsStale = true;
  function followKey(fx, fz, force) {
    const sx = Math.round(fx / 24) * 24, sz = Math.round(fz / 24) * 24;
    if (!force && keyAt && keyAt[0] === sx && keyAt[1] === sz) return; keyAt = [sx, sz];
    const near = walking, e = near ? 96 : 240, tgt = new THREE.Vector3(sx, (current === 'cwood' ? CW.ground : WM.ground)(sx, sz), sz);
    key.target.position.copy(tgt); key.position.copy(tgt).addScaledVector(keyVec.clone().normalize(), 420);
    const sc = key.shadow.camera; sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.near = 150; sc.far = 760; sc.updateProjectionMatrix();
    key.shadow.normalBias = near ? 0.1 : 0.2; key.target.updateMatrixWorld(); shadowsStale = true;
  }
  const tmpV = new THREE.Vector3();
  function worldTick() {
    const cam = camera.position, f = walking ? walker.p : controls.target;
    for (const R of WM.REGIONS) {
      const S = SCENES[R.key], d = WM.distToRegion(R, cam.x, cam.z), vis = !walking || d < 760;
      if (S.grp.visible !== vis) { S.grp.visible = vis; shadowsStale = true; dirty = Math.max(dirty, 2); }
      if (!vis) continue; const [lx, lz] = WM.toLocal(R, cam.x, cam.z); tmpV.set(lx, cam.y, lz);
      if (S.lod) { const before = S.lodState; S.lod(tmpV); if (S.lodState !== before) shadowsStale = true; }
      if (R.key === 'ruins') { const near = tmpV.distanceTo(treeMid) < 80; for (const o of S.grp.children) if (o.isInstancedMesh && o.name.startsWith('lantern_')) o.visible = near; }
    }
    // altars: open the nearest one not yet open within 180 m; put away any past 270 m (and keep at most three open: each holds eight textures)
    const ds = epics.map((E) => ({ E, d: Math.hypot(E.x - f.x, E.z - f.z) })).sort((a, b) => a.d - b.d);
    for (const { E, d } of ds) if (d > 270) unloadEpic(E);
    ds.filter(({ E }) => E.obj).slice(3).forEach(({ E }) => unloadEpic(E));
    const next = ds.find(({ E, d }, i) => i < 3 && d < 180 && !E.obj && !E.failed); if (next) loadEpic(next.E);
    followKey(f.x, f.z, false);
    if (shadowsStale) { renderer.shadowMap.needsUpdate = true; shadowsStale = false; }
  }
  function worldSpot(spot) {
    if (spot === 'w_cross') { const x = -40, z = WM.roadZ(-40) + 3; return [x, WM.ground(x, z) + 0.3, z, Math.atan2(-(-50 - x), -(-200 - z))]; }
    if (spot.startsWith('w_alt')) { const E = epics.find((e) => e.id === +spot.slice(5)); const fx = Math.sin(E.rot), fz = Math.cos(E.rot), x = E.x + fx * 15, z = E.z + fz * 15;
      return [x, WM.ground(x, z) + 0.3, z, Math.atan2(-(E.x - x), -(E.z - z))]; }
    const [, rk, sk] = spot.split(':'), R = REG[rk], L = SPOTS[sk]; if (!R || !L) return null;
    const [x, z] = WM.toWorld(R, L[0], L[2]); return [x, Math.max(L[1], WM.ground(x, z)) + 0.3, z, L[3] + R.rot];
  }

  // ---- THE COLOSSUS WOOD: the whole map at spot B of the Aethermoor map (src/cwood.js). Built the first time you open it.
  const cw = { grp: new THREE.Group(), built: false, parts: [], tiles: new Map(), epics: [] };
  cw.grp.name = 'The Colossus Wood'; cw.grp.visible = false; scene.add(cw.grp);
  const CWT = Object.fromEntries(CW.TOWNS.map((T) => [T.key, T]));
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x23394a, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.86, vertexColors: true });
  function ensureCwood() {
    if (cw.built) return; cw.built = true; const t0 = performance.now();
    // the ground: every 6 m over 3.4 x 2.8 km (under the Fallen Crown its own ground is used)
    { const [x0, x1, z0, z1] = CW.EXTENT, C = 6, nx = Math.round((x1 - x0) / C), nz = Math.round((z1 - z0) / C), W = nx + 1;
      const pos = new Float32Array(W * (nz + 1) * 3), col = new Float32Array(W * (nz + 1) * 3), uv = new Float32Array(W * (nz + 1) * 2), deep = new Uint8Array(W * (nz + 1));
      const own = CW.TOWNS.filter((T) => T.own);
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const x = x0 + i * C, z = z0 + j * C, k = j * W + i; pos.set([x, CW.ground(x, z), z], k * 3); col.set(CW.tint(x, z), k * 3); uv.set([x / 4, -z / 4], k * 2);
        for (const T of own) { const [lx, lz] = CW.toLocal(T, x, z), [a, b, c, d] = T.rect; if (lx > a + 5 && lx < b - 5 && lz > c + 5 && lz < d - 5) deep[k] = 1; }
      }
      const idx = new Uint32Array(nx * nz * 6); let n = 0;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (deep[a] && deep[b] && deep[c] && deep[d]) continue; idx[n++] = a; idx[n++] = c; idx[n++] = b; idx[n++] = b; idx[n++] = c; idx[n++] = d; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx.slice(0, n), 1)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mats.ground); m.name = 'cw_ground__ground'; m.receiveShadow = true; cw.grp.add(m);
      cw.groundTris = n / 3; cw.parts.push({ key: 'ground', bvh: new MeshBVH(g.clone()), noClimb: null, x: 0, z: 0, c: 1, s: 0, box: CW.EXTENT }); }
    // the river: a sheet of water along its line, at its level, darker where it runs through the corruption
    { const P = CW.RIVER, pos = [], colr = [], hw = CW.RIVER_W / 2 + 4;
      const L = P.map((p) => [-1, 1].map((s) => [p.x + p.nx * hw * s, p.level, p.z + p.nz * hw * s]));
      for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, d] = L[i + 1]; pos.push(...a, ...c, ...b, ...b, ...c, ...d);
        for (const q of [a, c, b, b, c, d]) { const cu = CW.corruption(q[0], q[2]); colr.push(1 + 0.9 * cu, 1 - 0.35 * cu, 1 + 0.5 * cu); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; } g.computeVertexNormals(); }
      const m = new THREE.Mesh(g, waterMat); m.name = 'cw_river__water'; m.receiveShadow = true; cw.grp.add(m); }
    // the roads: flagstone strips laid on the ground
    { const list = [];
      for (const R of CW.ROADS) { const pos = [], w = R.w;
        const L = R.pts.map((q, i) => { const nn = R.pts[Math.min(R.pts.length - 1, i + 1)], mm = R.pts[Math.max(0, i - 1)], dx = nn.x - mm.x, dz = nn.z - mm.z, l = Math.hypot(dx, dz) || 1;
          return [-1, 1].map((s) => { const x = q.x - dz / l * w / 2 * s, z = q.z + dx / l * w / 2 * s; return [x, CW.ground(x, z) + 0.1, z]; }); });
        for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, d] = L[i + 1]; pos.push(...a, ...b, ...c, ...c, ...b, ...d); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
        if (g.attributes.normal.getY(0) < 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; } g.computeVertexNormals(); }
        list.push(colourOf(metreUV(g, 3), 0.85)); }
      for (const A of CW.EPIC_SPOTS) { if (A.id === 10) continue; const g = new THREE.CircleGeometry(8.5, 40).rotateX(-Math.PI / 2).translate(A.x, A.y + 0.06, A.z); list.push(colourOf(metreUV(g.toNonIndexed(), 3), 0.8)); }
      const merged = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) { const arr = new Float32Array(list.reduce((a, g) => a + g.attributes[k].array.length, 0)); let o = 0; for (const g of list) { arr.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } merged.setAttribute(k, new THREE.BufferAttribute(arr, k === 'uv' ? 2 : 3)); }
      const m = new THREE.Mesh(merged, roadMat); m.name = 'cw_roads__flag'; m.receiveShadow = true; cw.grp.add(m); cw.roadTris = merged.attributes.position.count / 3; }
    // the castle keeps its yard inside the gate
    { const T = CWT.castle, yd = yard.clone(), [x, z] = CW.toWorld(T, 0, -7.5); yd.position.set(x, T.y + 0.012, z); yd.rotation.y = T.rot; cw.grp.add(yd); }
    // the forest, the Colossus and the kit's altars: one instanced scene (far giants drawn light)
    const S = SCENES.cwood = buildScene('The Colossus Wood: forest', CW.plan(), [], { noCollider: true }); setupLOD(S, 220, { all: true, farNoShadow: true, d3: true });
    // walking: the towns' own colliders (moved, turned and raised to their level), the ground, and the forest in tiles built as you come near
    for (const T of CW.TOWNS) cw.parts.push({ key: T.key, bvh: SCENES[T.key].collider.bvh, noClimb: SCENES[T.key].collider.noClimb, x: T.x, z: T.z, y: T.y, c: T.c, s: T.s, box: CW.townBox(T, 2) });
    cw.big = S.plan.filter((p) => p.piece === 'blight_colossus' || p.piece.startsWith('altar_'));
    cw.small = S.plan.filter((p) => !cw.big.includes(p));
    // the ten epic altars, opened as you come near
    cw.epics = CW.EPIC_SPOTS.map((A) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: beaconTex, color: 0xffc98a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      sp.position.set(A.x, A.y + 5, A.z); sp.scale.set(14, 14, 1); cw.grp.add(sp);
      return { ...A, name: EPIC.find((e) => e.id === A.id).name, obj: null, loading: false, part: null, beacon: sp, grp: cw.grp, parts: cw.parts };
    });
    cw.buildMs = Math.round(performance.now() - t0);
  }
  // one piece's walking shape, placed
  const shapeOf = (p) => { const B = built[p.piece], m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y || 0, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.r), new THREE.Vector3(p.s || 1, p.s || 1, p.s || 1));
    const gs = B.collide ? [B.collide] : Object.entries(B.meshes).filter(([mat]) => !NOCOLLIDE.has(mat)).map(([, g]) => g);
    return gs.map((g) => { const h = new THREE.BufferGeometry(); h.setAttribute('position', (g.index ? g.toNonIndexed() : g).attributes.position.clone()); h.applyMatrix4(m); if (B.collide) h.userData.noClimb = !B.climbable; return h; }); };
  const TILE = 160;
  function cwTile(i, j) {   // the forest's walking shapes in one 160 m square, built once
    const k = i * 1000 + j; if (cw.tiles.has(k)) return; const x0 = i * TILE, z0 = j * TILE, geos = [];
    for (const p of cw.small) if (p.x >= x0 - 40 && p.x < x0 + TILE + 40 && p.z >= z0 - 40 && p.z < z0 + TILE + 40 && Math.floor(p.x / TILE) === i && Math.floor(p.z / TILE) === j) geos.push(...shapeOf(p));
    const part = geos.length ? (() => { const c = makeCollider(geos); return { key: 'tile' + k, bvh: c.bvh, noClimb: c.noClimb, x: 0, z: 0, c: 1, s: 0, box: [x0 - 45, x0 + TILE + 45, z0 - 45, z0 + TILE + 45] }; })() : null;
    cw.tiles.set(k, part); if (part) cw.parts.push(part);
  }
  function cwBig() { if (cw.bigDone) return; cw.bigDone = true;   // the Colossus and the altars: each its own walking shape
    for (const p of cw.big) { const c = makeCollider(shapeOf(p)), r = p.piece === 'blight_colossus' ? 150 : 45; cw.parts.push({ key: p.piece, bvh: c.bvh, noClimb: c.noClimb, x: 0, z: 0, c: 1, s: 0, box: [p.x - r, p.x + r, p.z - r, p.z + r] }); } }
  function cwNear(x, z) { cwBig(); const i0 = Math.floor(x / TILE), j0 = Math.floor(z / TILE); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) cwTile(i0 + a, j0 + b); }
  function cwTick() {
    const cam = camera.position, f = walking ? walker.p : controls.target, S = SCENES.cwood;
    if (S && S.lod) { const before = S.lodState; S.lod(cam); if (S.lodState !== before) shadowsStale = true; }
    for (const T of CW.TOWNS) { const G = SCENES[T.key]; if (!G || !G.lod) continue; const [lx, lz] = CW.toLocal(T, cam.x, cam.z); tmpV.set(lx, cam.y - T.y, lz); G.lod(tmpV); }
    { const T = CWT.ruins, [lx, lz] = CW.toLocal(T, cam.x, cam.z), near = Math.hypot(lx - treeMid.x, lz - treeMid.z) < 80; for (const o of SCENES.ruins.grp.children) if (o.isInstancedMesh && o.name.startsWith('lantern_')) o.visible = near; }
    if (walking && !walker.fly) cwNear(walker.p.x, walker.p.z);
    const ds = cw.epics.map((E) => ({ E, d: Math.hypot(E.x - f.x, E.z - f.z) })).sort((a, b) => a.d - b.d);
    for (const { E, d } of ds) if (d > 270) unloadEpic(E);
    ds.filter(({ E }) => E.obj).slice(3).forEach(({ E }) => unloadEpic(E));
    const next = ds.find(({ E, d }, i) => i < 3 && d < 180 && !E.obj && !E.failed); if (next) loadEpic(next.E);
    followKey(f.x, f.z, false);
    if (shadowsStale) { renderer.shadowMap.needsUpdate = true; shadowsStale = false; }
  }
  function cwSpot(spot) {
    if (spot.startsWith('cw_alt')) { const E = cw.epics.find((e) => e.id === +spot.slice(6)), fx = Math.sin(E.rot), fz = Math.cos(E.rot), x = E.x + fx * 15, z = E.z + fz * 15;
      return [x, CW.ground(x, z) + 0.3, z, Math.atan2(-(E.x - x), -(E.z - z))]; }
    if (spot.startsWith('cw_kit')) { const A = CW.KIT_ALTARS[+spot.slice(6)], d = A.piece === 'altar_great' || A.piece === 'altar_dome' ? 30 : 28, x = A.x + Math.sin(A.rot) * d, z = A.z + Math.cos(A.rot) * d;
      return [x, CW.ground(x, z) + 0.3, z, Math.atan2(-(A.x - x), -(A.z - z))]; }
    if (spot === 'cw_crown' || spot === 'cw_stair') { const C = CW.COL, Bc = built.blight_colossus, S = Bc.stair;
      if (spot === 'cw_stair') { const a = S[0], b = S[8]; return [C.x + a[0] + (a[0] - b[0]) * 0.4, C.y + a[1] - 0.25, C.z + a[2] + (a[2] - b[2]) * 0.4, face(a[0], a[2], b[0], b[2])]; }
      const Cr = Bc.crown, px = C.x + Cr.x + Cr.out[0] * 4.6, pz = C.z + Cr.z + Cr.out[1] * 4.6; return [px, C.y + Cr.y + 0.05, pz, face(px, pz, px + Cr.out[0], pz + Cr.out[1])]; }
    if (spot.startsWith('cw:')) { const [, tk, sk] = spot.split(':'), T = CWT[tk], L = SPOTS[sk]; const [x, z] = CW.toWorld(T, L[0], L[2]); return [x, T.y + L[1] + 0.3, z, L[3] + T.rot]; }
    const P = CW.spots()[spot]; if (!P) return null; return [P[0], P[1] + 0.3, P[2], face(P[0], P[2], P[3], P[4])];
  }
  const pointLights = [];
  // ---- real props from his item repo: the Faire Lantern lights the farm cottage
  // (its hang point is its origin; its globe's middle is 0.257 m below that)
  const HOOK = new THREE.Vector3(1.6, 2.25, -1.2);
  const lanternReady = new Promise((res) => {
    const bin = Uint8Array.from(atob(FAIRE_LANTERN), (c) => c.charCodeAt(0)).buffer;
    new GLTFLoader().parse(bin, '', (g) => res(g.scene), () => res(null));
  });
  function hangLantern(parent, hutMatrix) {
    lanternReady.then((L) => {
      if (!L) return;
      const lan = L.clone(true); lan.position.copy(HOOK).applyMatrix4(hutMatrix); lan.quaternion.setFromRotationMatrix(hutMatrix);
      lan.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
      const glow = new THREE.PointLight(0xffd99a, 9, 10, 2); glow.position.set(0, -0.257, 0); lan.add(glow); pointLights.push(glow); glow.visible = current !== 'world';
      parent.add(lan); dirty = 3;
    });
  }
  // ---- the Lantern Tree: his three lanterns hung under the giant dead tree's branches.
  // Each lantern kind is drawn as instances (one draw per part, however many hang); every third one carries a real light.
  const LANTERN_KINDS = [
    { b64: FAIRE_LANTERN, hang: [0, 0, 0], glow: [0, -0.2567, 0], color: 0xfef2ae },
    { b64: SIGNAL_LANTERN, hang: [0.0019, 0.3537, 0], glow: [0, 0.1125, 0], color: 0xef94f8 },
    { b64: FOXFIRE_LANTERN, hang: [0, 0, 0], glow: [0.0019, -0.1895, 0], color: 0x9fee6e },
  ];
  const parseGLB = (b64) => new Promise((res) => { const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer; new GLTFLoader().parse(bin, '', (g) => res(g.scene), () => res(null)); });
  const treeM = new THREE.Matrix4().compose(new THREE.Vector3(RU.TREE.x, RU.TREE.y, RU.TREE.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), RU.TREE.r), new THREE.Vector3(RU.TREE.s, RU.TREE.s, RU.TREE.s));
  const hangs = (() => {
    const g = built.tree_dead.meshes.beam, pos = g.attributes.position, nor = g.attributes.normal, cand = [], v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(treeM);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(treeM); n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
      const up = v.y - RU.TREE.y, out = Math.hypot(v.x - RU.TREE.x, v.z - RU.TREE.z);
      if (n.y < -0.6 && up > 16 && up < 50 && out > 6) cand.push(v.clone());
    }
    let a = 99; const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
    const pick = []; for (const c of cand) { if (pick.length >= 30) break; if (pick.every((q) => q.distanceTo(c) > 3.4)) pick.push(c); }
    return pick;
  })();
  const lanternTree = { count: hangs.length, lights: 0, tris: 0 }, halo = { pos: [], col: [] };
  // near and far: the full lanterns (12,000+ triangles each) are drawn only when the camera is within 80 m of the tree;
  // from further away only their glow shows
  const treeMid = new THREE.Vector3(RU.TREE.x, RU.TREE.y + 30, RU.TREE.z);
  const lanternLod = () => { if (current === 'world') { worldTick(); return; } if (current === 'cwood') { cwTick(); return; } if (SCENES[current] && SCENES[current].lod) SCENES[current].lod(camera.position); if (current !== 'ruins') return; const near = camera.position.distanceTo(treeMid) < 80;
    for (const o of SCENES.ruins.grp.children) if (o.isInstancedMesh && o.name.startsWith('lantern_')) o.visible = near; };
  Promise.all(LANTERN_KINDS.map((k) => parseGLB(k.b64))).then((scenes) => {
    LANTERN_KINDS.forEach((K, ki) => {
      const L = scenes[ki]; if (!L) return; L.updateMatrixWorld(true);
      const mine = hangs.map((h, i) => ({ h, i })).filter(({ i }) => i % 3 === ki);
      const mats = mine.map(({ h, i }) => new THREE.Matrix4().makeTranslation(h.x, h.y - 0.04, h.z).multiply(new THREE.Matrix4().makeRotationY(i * 2.39)).multiply(new THREE.Matrix4().makeTranslation(-K.hang[0], -K.hang[1], -K.hang[2])));
      L.traverse((o) => { if (!o.isMesh) return;
        const im = new THREE.InstancedMesh(o.geometry, o.material, mats.length); im.name = `lantern_${ki}`;
        mats.forEach((m, j) => im.setMatrixAt(j, m.clone().multiply(o.matrixWorld)));
        im.computeBoundingSphere(); SCENES.ruins.grp.add(im); lanternTree.tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * mats.length; });
      mine.forEach(({ i }, j) => { const g0 = new THREE.Vector3(...K.glow).applyMatrix4(mats[j]); halo.pos.push(g0.x, g0.y, g0.z); const c = new THREE.Color(K.color); halo.col.push(c.r * 2.2, c.g * 2.2, c.b * 2.2); });
      mine.forEach(({ i }, j) => { if (i % 2) return; const gl = new THREE.Vector3(...K.glow).applyMatrix4(mats[j]); const pl = new THREE.PointLight(K.color, 26, 15, 2); pl.position.copy(gl); SCENES.ruins.grp.add(pl); pointLights.push(pl); pl.visible = current !== 'world'; lanternTree.lights++; });
    });
    // a soft glow round every lantern, so the tree reads as lit from across the valley (one draw for all of them)
    const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d'), gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(halo.pos, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(halo.col, 3));
    const hp = new THREE.Points(hg, new THREE.PointsMaterial({ size: 3.0, map: new THREE.CanvasTexture(gc), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    hp.name = 'lantern_halos'; SCENES.ruins.grp.add(hp);
    SCENES.ruins.tris += lanternTree.tris; window.__lodReady = true; dirty = 3;
  });
  window.__waitLod = true;
  for (const S of Object.values(SCENES)) for (const p of S.plan) if (p.piece === 'hut_farm') hangLantern(S.grp, new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y || 0, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.r), new THREE.Vector3(1, 1, 1)));
  // ---- the shelf: one piece at a time, on its own
  const shelf = new THREE.Group(); shelf.visible = false; scene.add(shelf);
  function showPiece(name) {
    shelf.clear(); if (shelfEpic) { disposeTree(shelfEpic); shelfEpic = null; } const B = built[name];
    for (const [mat, g] of Object.entries(B.meshes)) { const m = new THREE.Mesh(g, mats[mat]); m.castShadow = !NOSHADOW.has(mat); m.receiveShadow = true; shelf.add(m); }
    if (name === 'hut_farm') hangLantern(shelf, new THREE.Matrix4());
    const bb = new THREE.Box3().setFromObject(shelf), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3());
    const rad = s.length() / 2, d = rad / Math.sin((34 / 2) * Math.PI / 180) / Math.min(1, camera.aspect) * 0.95;
    controls.target.copy(c); camera.fov = 34; camera.position.set(c.x - d * 0.6, c.y + d * 0.38, c.z + d * 0.7);
    camera.updateProjectionMatrix(); controls.update(); scene.fog.near = d * 1.5; scene.fog.far = d * 4; dirty = 3;
    return { tris: B.tris, size: s, snaps: B.snaps };
  }
  function setMode(m) {
    const inWorld = m === 'world', inCw = m === 'cwood', map = inWorld || inCw;
    if (inCw) ensureCwood();
    walker.bounds = null; walker.flyFloor = null;
    if (inWorld) { current = 'world'; walker.world = worldParts; walker.home = worldSpot('w_cross').slice(0, 3); walker.flyFloor = WM.ground; }
    else if (inCw) { current = 'cwood'; walker.world = cw.parts; walker.home = cwSpot('cw_foot').slice(0, 3); walker.flyFloor = CW.ground; walker.bounds = [CW.PLAY[0] - 250, CW.PLAY[1] + 250, CW.PLAY[2] - 250, CW.PLAY[3] + 250]; }
    else { walker.world = null; walker.home = null; walker.fly = false; if (SCENES[m]) { current = m; walker.bvh = SCENES[m].collider.bvh; walker.noClimb = SCENES[m].collider.noClimb; } }
    for (const [k, S] of Object.entries(SCENES)) { const R = inWorld && REG[k], T = inCw && CWT[k]; S.grp.position.set(R ? R.x : T ? T.x : 0, T ? T.y : 0, R ? R.z : T ? T.z : 0); S.grp.rotation.y = R ? R.rot : T ? T.rot : 0;
      S.grp.visible = inWorld ? !!R || k === 'between' : inCw ? !!T || k === 'cwood' : k === m; }
    world.visible = inWorld; cw.grp.visible = inCw; ground.visible = !map; for (const L of pointLights) L.visible = !map;
    if (!inWorld) for (const E of epics) unloadEpic(E);
    if (!inCw) for (const E of cw.epics) unloadEpic(E);
    renderer.shadowMap.autoUpdate = !map; renderer.shadowMap.needsUpdate = true; keyAt = null;
    camera.far = inWorld ? 3200 : inCw ? 7000 : 600; camera.updateProjectionMatrix(); controls.maxDistance = inWorld ? 2400 : inCw ? 4600 : 480;
    road.visible = yard.visible = m === 'castle' || m === 'village'; shelf.visible = m === 'shelf';
    const big = m === 'wilds' || m === 'ruins' || m === 'forest' || m === 'blight' || m === 'colossus' || m === 'altars'; ground.position.y = big ? -0.06 : 0; placeKey(big); dirty = 3;
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(el.clientWidth, el.clientHeight), 0.45, 0.5, 0.92));
  composer.addPass(new OutputPass());

  let dirty = 3;
  controls.addEventListener('change', () => { dirty = 2; });
  function setView(name) {
    const v = VIEWS[name]; if (!v) return;
    camera.fov = v.fov; controls.target.set(...v.t);
    const k = v.inside ? 1 : Math.pow(Math.max(1, 0.9 / camera.aspect), 0.75);
    camera.position.set(v.t[0] + (v.p[0] - v.t[0]) * k, v.t[1] + (v.p[1] - v.t[1]) * k, v.t[2] + (v.p[2] - v.t[2]) * k);
    const dist = Math.max(60, camera.position.distanceTo(controls.target)); scene.fog.near = dist * 1.1; scene.fog.far = dist * 3.2;
    camera.near = 0.3; camera.updateProjectionMatrix(); controls.update(); dirty = 3;
  }
  function resize() { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = 2; }
  window.addEventListener('resize', resize);

  // ---- walk mode
  const collider = SCENES.castle.collider;
  const walker = new Walker(camera, renderer.domElement, collider);
  let walking = false, last = performance.now();
  let SPOTS = {
    road: [0, 0, 22, 0], bailey: [-6, 0, -6, 0.5], keep: [0, 0, -14, 0],
    tower: [-8, 0.15, -1.2, Math.PI], wall: [-16, STD.walk, 0, -Math.PI / 2],
    lane: [0, 0, -8, 0], hut: [-8.6, 0, -11.4, Math.PI / 2], stair: [-34.4, 0, -1.8, -Math.PI / 2], vwall: [-20, STD.walk, 0, Math.PI / 2],
  };
  const loc = (F, lx, lz) => { const a = F.rot * Math.PI / 180; return [F.x + lx * Math.cos(a) + lz * Math.sin(a), F.z - lx * Math.sin(a) + lz * Math.cos(a)]; };
  const face = (sx, sz, tx, tz) => Math.atan2(-(tx - sx), -(tz - sz));
  { const [dx, dz] = loc(FARM, -1.2, 2.6), [sx, sz] = loc(FARM, 1.5, 12.5); SPOTS.farm = [sx, groundAt(sx, sz), sz, face(sx, sz, dx, dz)]; }
  { const [dx, dz] = loc(WITCH, 0, 3), [sx, sz] = loc(WITCH, 2.5, 13); SPOTS.witch = [sx, groundAt(sx, sz), sz, face(sx, sz, dx, dz)]; }
  { const pts = wallPoints(), A = pts[6], B = pts[7]; SPOTS.hillwall = [A.x + 0.3, A.y + STD.walk + 0.1, A.z, face(A.x, A.z, B.x, B.z)]; }
  { const t = run.towers[1], gx = t.x + 7 * Math.sin(t.r + Math.PI), gz = t.z + 7 * Math.cos(t.r + Math.PI); SPOTS.htower = [gx, groundAt(gx, gz), gz, face(gx, gz, t.x, t.z)]; }
  { const pts = wallPoints(), P = pts[3]; SPOTS.woods = [P.x + 4, groundAt(P.x + 4, P.z - 24), P.z - 24, face(P.x + 4, P.z - 24, P.x, P.z)]; }
  { const f = (x, y, z, tx, tz) => [x, y, z, face(x, z, tx, tz)];
    SPOTS.rgate = f(0, RU.ground(0, 96), 96, 0, 60); SPOTS.rtown = f(-52, 0, 30, -60, 6); SPOTS.rstair = f(0, 0, 56, 0, 40);
    for (const [k, [x, z, tx, tz]] of Object.entries(FO.SPOTS)) SPOTS[k] = f(x, FO.ground(x, z), z, tx, tz);
    for (const [k, [x, z, tx, tz]] of Object.entries(BW.SPOTS)) SPOTS[k] = f(x, BW.ground(x, z), z, tx, tz);
    for (const [k, [x, z, tx, tz]] of Object.entries(CO.SPOTS)) SPOTS[k] = f(x, CO.ground(x, z), z, tx, tz);
    for (const k of ['great', 'dome', 'grove', 'blight']) { const A = ALT[k]; SPOTS['a' + k] = f(A.x, 0, A.z + 28, A.x, A.z); }
    SPOTS.rterrace = f(-12, RU.TIER1.y, 29, 20, 26); SPOTS.rtree = f(24, RU.TIER1.y, -6, RU.TREE.x, RU.TREE.z); SPOTS.rcrown = f(0, RU.TIER2.y, 17, 0, 0); }
  function stairSpot(spot) {   // the Colossus stair vine: its foot, and its top landing looking out over the valley
    if (spot !== 'cstair' && spot !== 'ctop' && spot !== 'ccrown') return null;
    const C = SCENES.colossus.plan[0], S = built.blight_colossus.stair.map(([x, y, z]) => [x + C.x, y + C.y, z + C.z]);
    if (spot === 'cstair') { const a = S[0], b = S[8]; return [a[0] + (a[0] - b[0]) * 0.4, a[1] - 0.25, a[2] + (a[2] - b[2]) * 0.4, face(a[0], a[2], b[0], b[2])]; }
    const Cr = built.blight_colossus.crown, cx = Cr.x + C.x, cz = Cr.z + C.z, cy = Cr.y + C.y, t = S[S.length - 1];
    if (spot === 'ctop') return [t[0], t[1] + 0.05, t[2], face(t[0], t[2], cx, cz)];   // arriving: facing the crown altar
    const px = cx + Cr.out[0] * 4.6, pz = cz + Cr.out[1] * 4.6; return [px, cy + 0.05, pz, face(px, pz, px + Cr.out[0], pz + Cr.out[1])];   // before the altar, looking out over the valley
  }
  function setWalk(on, spot = 'road') {
    walking = on; walker.on = on; controls.enabled = !on;
    if (on) { setMode(current); const C = current === 'cwood', W = current === 'world' || C; scene.fog.near = W ? 150 : 60; scene.fog.far = C ? 1100 : W ? 820 : 170; camera.fov = 72; camera.near = W ? 0.12 : 0.05; camera.updateProjectionMatrix();
      const S = (C ? cwSpot(spot) : current === 'world' ? worldSpot(spot) : null) || stairSpot(spot) || SPOTS[spot]; if (C && !walker.fly) cwNear(S[0], S[2]); walker.place(S[0], S[1], S[2], S[3]); keyAt = null; }
    else setView(current === 'village' ? 'vthree' : current === 'wilds' ? 'wthree' : current === 'ruins' ? 'rthree' : current === 'forest' ? 'fthree' : current === 'blight' ? 'bthree' : current === 'colossus' ? 'cthree' : current === 'altars' ? 'athree' : current === 'world' ? 'wo_three' : current === 'cwood' ? 'cw_three' : 'three');
    dirty = 3;
  }
  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (walking) { walker.update(dt); lanternLod(); composer.render(); return; }
    controls.update(); if (dirty > 0) { lanternLod(); composer.render(); dirty--; }
  }
  setMode('castle'); setView('three'); frame();
  let saved = 'dusk'; try { saved = localStorage.getItem('ruinkit.preset') || 'dusk'; } catch (e) {}
  const ready = applyPreset(PRESETS[saved] ? saved : 'dusk');
  // ---- export: geometry-only files (textures are wired to the shared pack afterwards, in Python)
  const plainMat = {}; const pm = (k) => plainMat[k] || (plainMat[k] = Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true }), { name: k }));
  const toB64 = (buf) => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const glb = (obj) => new Promise((res, rej) => new GLTFExporter().parse(obj, (b) => res(toB64(b)), rej, { binary: true }));
  function pieceGroup(name) { const g = new THREE.Group(); g.name = name; for (const [mat, geo] of Object.entries(built[name].meshes)) { const m = new THREE.Mesh(geo, pm(mat)); m.name = `${name}_${mat}`; g.add(m); } return g; }
  async function exportAll() {
    const out = { pieces: {} };
    for (const k of Object.keys(built)) out.pieces[k] = await glb(pieceGroup(k));
    // every piece side by side, 4 m apart
    const row = new THREE.Group(); row.name = 'RuinKit_AllPieces'; let x = 0;
    for (const k of Object.keys(built)) { const g = pieceGroup(k); const bb = new THREE.Box3().setFromObject(g); g.position.x = x - bb.min.x; x += bb.max.x - bb.min.x + 4; row.add(g); }
    out.all = await glb(row);
    // the castle: one instanced mesh per piece+material (EXT_mesh_gpu_instancing)
    const instGroup = (S, nm) => { const c = new THREE.Group(); c.name = nm;
    for (const im of S.grp.children) {
      if (im.isMesh && !im.isInstancedMesh) { const k = im.name.split('__')[1]; const j = new THREE.Mesh(im.geometry, pm(k)); j.name = im.name; c.add(j); continue; }
      if (!im.isInstancedMesh || im.name.startsWith('lantern_')) continue; const k = im.name.split('__')[1]; const j = new THREE.InstancedMesh(im.geometry, pm(k), im.count); j.name = im.name; for (let i = 0; i < im.count; i++) { const m = new THREE.Matrix4(); im.getMatrixAt(i, m); j.setMatrixAt(i, m); } c.add(j); }
    return c; };
    out.castle = await glb(instGroup(SCENES.castle, 'RuinKit_Castle'));
    out.village = await glb(instGroup(SCENES.village, 'RuinKit_Village'));
    out.wilds = await glb(instGroup(SCENES.wilds, 'RuinKit_Wilds'));
    out.ruins = await glb(instGroup(SCENES.ruins, 'RuinKit_FallenCrown'));
    // the forest as seen from the clearing: giants within 160 m in full, the rest as their far versions
    SCENES.forest.lod(new THREE.Vector3(FO.CLEARING.x, 0, FO.CLEARING.z), true);
    out.forest = await glb(instGroup(SCENES.forest, 'RuinKit_OldGrowth'));
    SCENES.blight.lod(new THREE.Vector3(BW.HEART.x, 0, BW.HEART.z), true);
    out.blight = await glb(instGroup(SCENES.blight, 'RuinKit_CorruptedOldGrowth'));
    SCENES.colossus.lod(new THREE.Vector3(CO.HEART.x, 0, CO.HEART.z + 120), true);
    SCENES.altars.lod(new THREE.Vector3(0, 0, 0), true);
    out.altars = await glb(instGroup(SCENES.altars, 'RuinKit_Altars'));
    out.altarsLayout = { near_far_switch_m: 170, altars: { great: ALT.great, dome: ALT.dome, grove: ALT.grove, blight: ALT.blight }, pieces: SCENES.altars.plan.map((p) => ({ piece: p.piece, far_version: built[p.piece + '_far'] ? p.piece + '_far' : null, x: p.x, y: p.y || 0, z: p.z, turn_rad: p.r })),
      crown_altar_on_the_colossus: built.blight_colossus.crown };
    out.colossus = await glb(instGroup(SCENES.colossus, 'RuinKit_Colossus'));
    out.colossusLayout = { near_far_switch_m: 260, colossus: CO.HEART, pieces: SCENES.colossus.plan.map((p) => ({ piece: p.piece, far_version: built[p.piece + '_far'] ? p.piece + '_far' : null, x: +p.x.toFixed(2), y: +(p.y || 0).toFixed(2), z: +p.z.toFixed(2), rotY_deg: Math.round(p.r / D), scale: +(p.s || 1).toFixed(2) })),
      path: CO.pathPoints().map((q) => ({ x: +q.x.toFixed(2), z: +q.z.toFixed(2) })), ground_veins: CO.groundVeins().map((V) => V.map((q) => [+q.x.toFixed(1), +q.z.toFixed(1), +q.w.toFixed(2)])) };
    out.blightLayout = { near_far_switch_m: 120, heart: BW.HEART, pieces: SCENES.blight.plan.map((p) => ({ piece: p.piece, far_version: built[p.piece + '_far'] ? p.piece + '_far' : null, x: +p.x.toFixed(2), y: +(p.y || 0).toFixed(2), z: +p.z.toFixed(2), rotY_deg: Math.round(p.r / D), scale: +(p.s || 1).toFixed(2) })),
      path: BW.pathPoints().map((q) => ({ x: +q.x.toFixed(2), z: +q.z.toFixed(2) })), ground_veins: BW.groundVeins().map((V) => V.map((q) => [+q.x.toFixed(1), +q.z.toFixed(1), +q.w.toFixed(2)])) };
    out.forestLayout = { near_far_switch_m: 160, pieces: SCENES.forest.plan.map((p) => ({ piece: p.piece, far_version: built[p.piece + '_far'] ? p.piece + '_far' : null, x: +p.x.toFixed(2), y: +(p.y || 0).toFixed(2), z: +p.z.toFixed(2), rotY_deg: Math.round(p.r / D), scale: +(p.s || 1).toFixed(2) })),
      path: FO.pathPoints().map((q) => ({ x: +q.x.toFixed(2), z: +q.z.toFixed(2) })) };
    out.ruinsLayout = { pieces: SCENES.ruins.plan.map((p) => ({ piece: p.piece, x: +p.x.toFixed(2), y: +(p.y || 0).toFixed(2), z: +p.z.toFixed(2), rotY_deg: Math.round(p.r / D), scale: +(p.s || 1).toFixed(2) })),
      lanterns: hangs.map((h, i) => ({ kind: ['n1-p3-faire-lantern', 'u1-p3-signal-lantern', 'u5-p3-foxfire-lantern'][i % 3], hang: [+h.x.toFixed(3), +(h.y - 0.04).toFixed(3), +h.z.toFixed(3)], rotY_deg: Math.round(i * 2.39 / D) % 360, light: i % 2 === 0 })) };
    out.wildsLayout = { pieces: SCENES.wilds.plan.map((p) => ({ piece: p.piece, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), rotY_deg: Math.round(p.r / D), scale: +(p.s || 1).toFixed(2) })),
      wall_run_points: wallPoints().map((p) => ({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), tower: !!p.tower })), ruined_stretches: [6, 11] };
    out.villageLayout = villagePlan().map((p) => ({ piece: p.piece, x: p.x, y: 0, z: p.z, rotY_deg: Math.round(p.r / D) }));
    out.layout = castlePlan().map((p) => ({ piece: p.piece, x: p.x, y: 0, z: p.z, rotY_deg: Math.round(p.r / D) }));
    out.snaps = Object.fromEntries(Object.entries(built).map(([k, B]) => [k, B.snaps]));
    return out;
  }
  const sceneStats = (k) => {
    if (k === 'cwood') { ensureCwood(); const S = SCENES.cwood, used = { ...S.used }; let copies = S.plan.length;
      for (const T of CW.TOWNS) { const G = SCENES[T.key]; copies += G.plan.length; for (const [p, n] of Object.entries(G.used)) used[p] = (used[p] || 0) + n; }
      const open = cw.epics.filter((E) => E.obj); return { tris: S.tris, copies, kinds: Object.keys(used).length, used, mapGround: cw.groundTris, roads: cw.roadTris, lod: S.lodState, altarsOpen: open.map((E) => E.name), altarTris: open.reduce((a, E) => a + E.tris, 0), buildMs: cw.buildMs, tiles: cw.tiles.size }; }
    if (k !== 'world') return { tris: SCENES[k].tris, copies: SCENES[k].plan.length, kinds: Object.keys(SCENES[k].used).length, used: SCENES[k].used };
    const used = {}; let tris = worldTerrain.tris + worldRoads.tris, copies = 0;
    for (const R of [...WM.REGIONS, { key: 'between' }]) { const S = SCENES[R.key]; tris += S.tris; copies += S.plan.length; for (const [p, n] of Object.entries(S.used)) used[p] = (used[p] || 0) + n; }
    const open = epics.filter((E) => E.obj); return { tris, copies, kinds: Object.keys(used).length, used, mapGround: worldTerrain.tris, roads: worldRoads.tris, altarsOpen: open.map((E) => E.name), altarTris: open.reduce((a, E) => a + E.tris, 0) };
  };
  // one epic altar on the shelf
  let shelfEpic = null;
  async function showEpic(id) {
    shelf.clear(); if (shelfEpic) { disposeTree(shelfEpic); shelfEpic = null; }
    const o = await parseEpic(id); if (!shelf.visible) { disposeTree(o); return null; } shelfEpic = o; shelf.add(o);
    const bb = new THREE.Box3().setFromObject(shelf), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3());
    const rad = s.length() / 2, d = rad / Math.sin((34 / 2) * Math.PI / 180) / Math.min(1, camera.aspect) * 0.95;
    controls.target.copy(c); camera.fov = 34; camera.position.set(c.x - d * 0.6, c.y + d * 0.38, c.z + d * 0.7);
    camera.updateProjectionMatrix(); controls.update(); scene.fog.near = d * 1.5; scene.fog.far = d * 4; dirty = 3;
    return { tris: o.userData.tris, size: s, name: EPIC.find((e) => e.id === id).name };
  }
  const stats = { lanternTree, buildMs, sceneTris: SCENES.castle.tris, copies: SCENES.castle.plan.length, pieces: Object.fromEntries(Object.entries(built).map(([k, B]) => [k, B.tris])), scene: sceneStats };
  return {
    THREE, RU, FO, BW, CO, ALT, WM, CW, cw, cwTick, cwSpot, cwNear, ensureCwood, setFly: (on) => { walker.fly = on; if (!on) walker.vy = 0; dirty = 3; }, SCENES, epics, worldParts, showEpic, EPIC_NAMES: EPIC.map((e) => [e.id, e.name]), loadEpic, unloadEpic, mats, shelf, renderer, scene, camera, controls, built, stats, exportAll, run, groundAt, wallPoints, FARM, WITCH, applyPreset, ready, PRESETS, get preset() { return presetKey; }, get current() { return current; }, setView, setMode, showPiece, setWalk, walker, collider,
    get walking() { return walking; }, render: () => { if (walking) walker.update(0.016); else controls.update(); lanternLod(); composer.render(); },
  };
}
