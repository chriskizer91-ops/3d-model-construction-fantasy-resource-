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
import { FAIRE_LANTERN } from './props_data.js';

// material key → texture files in the pack
const MAT = {
  stone: { t: 'stone_wall', rough: 0.95 }, stoneIn: { t: 'stone_wall_inside', rough: 0.95 }, dressed: { t: 'stone_wall', rough: 0.85, tint: [1.42, 1.36, 1.38] },
  flag: { t: 'flagstones', rough: 0.95 }, rubble: { t: 'rubble', rough: 1 }, wood: { t: 'wood_planks', rough: 0.85 }, beam: { t: 'wood_beam', rough: 0.85 },
  iron: { t: 'iron', rough: 0.55, metal: 0.7 }, ground: { t: 'ground_moss', rough: 1 }, thatch: { t: 'thatch', rough: 1, double: true },
  ivy: { map: 'ivy_cards', alpha: true }, banner: { map: 'banner', alpha: true },
  gold: { color: 0xc9a35a, rough: 0.4, metal: 0.8 }, glow: { glow: true }, enamel: { color: 0x7a1030, rough: 0.3 },
  foliage: { t: 'ground_moss', rough: 0.9, double: true }, needles: { t: 'ground_moss', rough: 0.95 },
  glowWitch: { glowFixed: [2.2, 0.75, 2.9] }, glowBrew: { glowFixed: [0.9, 2.8, 1.1] }, glowMush: { glowFixed: [0.7, 2.4, 2.9] },
};
const NOSHADOW = new Set(['glow', 'ivy', 'glowWitch', 'glowBrew', 'glowMush']);
const NOCOLLIDE = new Set(['glow', 'ivy', 'banner', 'glowWitch', 'glowBrew', 'glowMush', 'foliage', 'needles']);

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
    if (d.glowFixed) { out[k] = new THREE.MeshBasicMaterial({ color: new THREE.Color(...d.glowFixed), side: THREE.DoubleSide, toneMapped: false }); continue; }
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: d.rough ?? 0.9, metalness: d.metal || 0 });
    m.userData.baseRough = m.roughness;
    if (d.t) { img(d.t + '_color'); m.map = canvasTex(d.t + '_color', aniso, false); m.normalMap = loadTex(d.t + '_normal', false, aniso); m.normalScale.set(1.1, 1.1); }
    if (d.map) { img(d.map); m.map = canvasTex(d.map, aniso, true); m.alphaTest = 0.45; m.side = THREE.DoubleSide; }
    if (d.color) m.color.set(d.color);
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
  front: { p: [0, 12, 64], t: [0, 7, -10], fov: 34 },
  bird: { p: [0, 92, 8], t: [0, 0, -20], fov: 38 },
  bailey: { p: [14, 16, -4], t: [-4, 5, -24], fov: 50, inside: true },
  vthree: { p: [-80, 58, 60], t: [0, 0, -20], fov: 36 },
  wthree: { p: [-200, 105, 215], t: [0, 4, 0], fov: 38 }, wwall: { p: [-70, 34, 46], t: [-22, 14, 0], fov: 44, inside: true },
  wfarm: { p: [FARM.x + 22, groundAt(FARM.x, FARM.z) + 14, FARM.z + 26], t: [FARM.x + 2, groundAt(FARM.x, FARM.z) + 2, FARM.z + 3], fov: 46, inside: true },
  wwitch: { p: [WITCH.x - 8, groundAt(WITCH.x, WITCH.z) + 8.5, WITCH.z - 21], t: [WITCH.x - 0.5, groundAt(WITCH.x, WITCH.z) + 4.2, WITCH.z], fov: 50, inside: true }, vfront: { p: [0, 16, 82], t: [0, 6, -16], fov: 34 },
  vlane: { p: [4, 6.5, -6], t: [-3, 2, -26], fov: 62, inside: true }, vbird: { p: [0, 120, 4], t: [0, 0, -20], fov: 40 }, vhuts: { p: [3, 17, 0], t: [-18, 1, -24], fov: 50, inside: true },
  gate: { p: [-22, 14, 26], t: [0, 7, 0], fov: 34 },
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
    const tgt = wide ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(0, 0, -20), d = wide ? 260 : keyVec.length(), e = wide ? 128 : 46;
    key.target.position.copy(tgt); key.position.copy(tgt).addScaledVector(keyVec.clone().normalize(), d);
    const sc = key.shadow.camera; sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.near = wide ? 60 : 10; sc.far = wide ? 520 : 220; sc.updateProjectionMatrix();
    key.shadow.normalBias = wide ? 0.12 : 0.05;
  }
  async function applyPreset(k) {
    const P = PRESETS[k]; if (!P) return; presetKey = k;
    paintSky(P); scene.fog.color.set(P.fog);
    hemi.color.set(P.hemi[0]); hemi.groundColor.set(P.hemi[1]); hemi.intensity = P.hemi[2];
    key.color.set(P.key[0]); key.intensity = P.key[1]; keyVec.set(...P.key[2]); placeKey(current === 'wilds' && !shelf.visible); rim.color.set(P.rim[0]); rim.intensity = P.rim[1];
    renderer.toneMappingExposure = P.exposure; mats.glow.color.setRGB(...P.glow);
    await Promise.all(Object.values(IMG).map((v) => v.ready));
    for (const [mk, m] of Object.entries(mats)) {
      if (!m.map || !m.map.userData.canvas) continue;
      const g = P.grade ? P.grade[mk] : null; regrade(m.map, g);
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
  function buildScene(name, plan, extras = []) {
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
        if (!NOCOLLIDE.has(mat)) for (const m of mtx) geos.push(g.clone().applyMatrix4(m));
      }
    }
    // one-off meshes (a wall built along the ground, the ground itself): drawn as they are
    for (const E of extras) for (const [mat, g] of Object.entries(E.meshes)) {
      const m = new THREE.Mesh(g, mats[mat]); m.name = `${E.name}__${mat}`; m.castShadow = !NOSHADOW.has(mat) && !E.noShadow; m.receiveShadow = mat !== 'glow'; grp.add(m);
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (!NOCOLLIDE.has(mat)) geos.push(g.index ? g.toNonIndexed() : g);
    }
    return { grp, plan, tris, extras, collider: makeCollider(geos), used: Object.fromEntries(Object.entries(byPiece).map(([k, l]) => [k, l.length])) };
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
  const SCENES = { castle: buildScene('Castle', castlePlan()), village: buildScene('Village', villagePlan()), wilds: buildScene('Wilds', wildsPlan(run.towers), [terrain, run]) };
  const castle = SCENES.castle.grp;
  // a lane of flagstones from the gate to the back of the village
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 30).rotateX(-Math.PI / 2), road.material);
  { const uv = lane.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3.2 / 3, uv.getY(i) * 30 / 3);
    lane.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).fill(0.72), 3)); }
  lane.position.set(0, 0.011, -22); lane.receiveShadow = true; SCENES.village.grp.add(lane);
  let current = 'castle';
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
      const glow = new THREE.PointLight(0xffd99a, 9, 10, 2); glow.position.set(0, -0.257, 0); lan.add(glow);
      parent.add(lan); dirty = 3;
    });
  }
  for (const S of Object.values(SCENES)) for (const p of S.plan) if (p.piece === 'hut_farm') hangLantern(S.grp, new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y || 0, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.r), new THREE.Vector3(1, 1, 1)));
  // ---- the shelf: one piece at a time, on its own
  const shelf = new THREE.Group(); shelf.visible = false; scene.add(shelf);
  function showPiece(name) {
    shelf.clear(); const B = built[name];
    for (const [mat, g] of Object.entries(B.meshes)) { const m = new THREE.Mesh(g, mats[mat]); m.castShadow = !NOSHADOW.has(mat); m.receiveShadow = true; shelf.add(m); }
    if (name === 'hut_farm') hangLantern(shelf, new THREE.Matrix4());
    const bb = new THREE.Box3().setFromObject(shelf), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3());
    const rad = s.length() / 2, d = rad / Math.sin((34 / 2) * Math.PI / 180) / Math.min(1, camera.aspect) * 0.95;
    controls.target.copy(c); camera.fov = 34; camera.position.set(c.x - d * 0.6, c.y + d * 0.38, c.z + d * 0.7);
    camera.updateProjectionMatrix(); controls.update(); scene.fog.near = d * 1.5; scene.fog.far = d * 4; dirty = 3;
    return { tris: B.tris, size: s, snaps: B.snaps };
  }
  function setMode(m) {
    if (SCENES[m]) { current = m; walker.bvh = SCENES[m].collider.bvh; }
    for (const [k, S] of Object.entries(SCENES)) S.grp.visible = k === m;
    road.visible = yard.visible = m === 'castle' || m === 'village'; shelf.visible = m === 'shelf';
    ground.position.y = m === 'wilds' ? -0.06 : 0; placeKey(m === 'wilds'); dirty = 3;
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
  function setWalk(on, spot = 'road') {
    walking = on; walker.on = on; controls.enabled = !on;
    if (on) { setMode(current); scene.fog.near = 60; scene.fog.far = 170; camera.fov = 72; camera.near = 0.05; camera.updateProjectionMatrix(); const S = SPOTS[spot]; walker.place(S[0], S[1], S[2], S[3]); }
    else setView(current === 'village' ? 'vthree' : current === 'wilds' ? 'wthree' : 'three');
    dirty = 3;
  }
  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (walking) { walker.update(dt); composer.render(); return; }
    controls.update(); if (dirty > 0) { composer.render(); dirty--; }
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
      if (!im.isInstancedMesh) continue; const k = im.name.split('__')[1]; const j = new THREE.InstancedMesh(im.geometry, pm(k), im.count); j.name = im.name; for (let i = 0; i < im.count; i++) { const m = new THREE.Matrix4(); im.getMatrixAt(i, m); j.setMatrixAt(i, m); } c.add(j); }
    return c; };
    out.castle = await glb(instGroup(SCENES.castle, 'RuinKit_Castle'));
    out.village = await glb(instGroup(SCENES.village, 'RuinKit_Village'));
    out.wilds = await glb(instGroup(SCENES.wilds, 'RuinKit_Wilds'));
    out.wildsLayout = { pieces: SCENES.wilds.plan.map((p) => ({ piece: p.piece, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), rotY_deg: Math.round(p.r / D), scale: +(p.s || 1).toFixed(2) })),
      wall_run_points: wallPoints().map((p) => ({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), tower: !!p.tower })), ruined_stretches: [6, 11] };
    out.villageLayout = villagePlan().map((p) => ({ piece: p.piece, x: p.x, y: 0, z: p.z, rotY_deg: Math.round(p.r / D) }));
    out.layout = castlePlan().map((p) => ({ piece: p.piece, x: p.x, y: 0, z: p.z, rotY_deg: Math.round(p.r / D) }));
    out.snaps = Object.fromEntries(Object.entries(built).map(([k, B]) => [k, B.snaps]));
    return out;
  }
  const sceneStats = (k) => ({ tris: SCENES[k].tris, copies: SCENES[k].plan.length, kinds: Object.keys(SCENES[k].used).length, used: SCENES[k].used });
  const stats = { buildMs, sceneTris: SCENES.castle.tris, copies: SCENES.castle.plan.length, pieces: Object.fromEntries(Object.entries(built).map(([k, B]) => [k, B.tris])), scene: sceneStats };
  return {
    renderer, scene, camera, controls, built, stats, exportAll, run, groundAt, wallPoints, FARM, WITCH, applyPreset, ready, PRESETS, get preset() { return presetKey; }, get current() { return current; }, setView, setMode, showPiece, setWalk, walker, collider,
    get walking() { return walking; }, render: () => { if (walking) walker.update(0.016); else controls.update(); composer.render(); },
  };
}
