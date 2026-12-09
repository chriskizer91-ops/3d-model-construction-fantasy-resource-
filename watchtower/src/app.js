// Viewer: builds the tower from the plan, lights it like the reference sheets,
// lets you step through the build stages and export the model for a game engine.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Yard } from './util.js';
import { buildWalls } from './walls.js';
import { buildDressings } from './dressings.js';
import { buildInside } from './inside.js';
import { buildGround } from './ground.js';
import { buildPlants } from './plants.js';

// baked game versions are stored as assets of the published page
const LOD_URL = { LOD40k: '/_blob/b05538d8fbcc775ef0ff7cd8c023d0ad', LOD10k: '/_blob/1a04d8be162e802f1a23aefff460a599' };

export const STAGES = [
  { n: 1, name: 'Footing', note: 'Ring footing of rough stone, 1 m below grade.' },
  { n: 2, name: 'Walls', note: 'Plinth course, then ashlar courses: outer face, inner face, rubble core between.' },
  { n: 3, name: 'Dressings', note: 'Door, arrow slits, shrine niche, carved bronze-stone bands, merlons.' },
  { n: 4, name: 'Inside', note: 'Flagstone floor with the moon inlay, spiral stair keyed into the wall, shelf alcove, timber floors.' },
  { n: 5, name: 'Ruin', note: 'Centuries later: the left side has fallen, the stones lie where they landed.' },
  { n: 6, name: 'Overgrown', note: 'Ivy, moss, flowers and the two blossom trees.' },
];

const MATS = {
  stone: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 }),
  core: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }),
  bronze: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.55 }),
  wood: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }),
  iron: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.8 }),
  earth: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }),
  plant: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide }),
  bark: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }),
  glowWarm: () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.1, 0.35), side: THREE.DoubleSide, toneMapped: false }),
  glowViolet: () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.9, 3.2), side: THREE.DoubleSide, toneMapped: false, transparent: true, opacity: 0.92, depthWrite: false }),
  inlay: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3, emissive: new THREE.Color(0.35, 0.33, 0.45) }),
};

export function makeTower() {
  const Y = new Yard();
  const t0 = performance.now();
  buildWalls(Y);
  buildDressings(Y);
  buildInside(Y);
  buildGround(Y);
  buildPlants(Y);
  const root = new THREE.Group(); root.name = 'BrokenWatchtower';
  const mats = {};
  const parts = [];
  let tris = 0;
  for (const B of Y.b.values()) {
    if (!B.idx.length) continue;
    const mat = mats[B.material] || (mats[B.material] = MATS[B.material]());
    const g = B.build();
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = `${B.name}${B.lost ? '_intactOnly' : ''}`;
    mesh.userData = { stage: B.stage, lost: B.lost, pieces: B.pieces };
    const glow = B.material.startsWith('glow');
    mesh.castShadow = !glow && B.material !== 'core'; mesh.receiveShadow = !glow;
    root.add(mesh); parts.push(mesh);
    tris += g.index.count / 3;
  }
  for (const I of Y.instanced) {
    const mat = mats[I.material] || (mats[I.material] = MATS[I.material]());
    const im = new THREE.InstancedMesh(I.geo, mat, I.matrices.length);
    im.name = I.name;
    I.matrices.forEach((m, i) => im.setMatrixAt(i, m));
    if (I.colors) { I.colors.forEach((c, i) => im.setColorAt(i, new THREE.Color(c[0], c[1], c[2]))); }
    im.userData = { stage: I.stage, lost: !!I.lost, pieces: I.matrices.length };
    im.castShadow = I.castShadow !== false; im.receiveShadow = true;
    im.computeBoundingSphere();
    root.add(im); parts.push(im);
    tris += (I.geo.index ? I.geo.index.count : I.geo.attributes.position.count) / 3 * I.matrices.length;
  }
  return { root, parts, counts: Y.counts, tris, ms: performance.now() - t0, lights: Y.lights || [] };
}

// ---------------------------------------------------------------------------
const VIEWS = {
  front: { p: [0, 13.5, 50], t: [0, 9.6, 0], fov: 28 },
  rear: { p: [0, 13.5, -50], t: [0, 9.6, 0], fov: 28 },
  left: { p: [-50, 13.5, 0], t: [0, 9.6, 0], fov: 28 },
  right: { p: [50, 13.5, 0], t: [0, 9.6, 0], fov: 28 },
  three: { p: [-30, 20, 34], t: [0, 8.5, 0], fov: 30 },
  inside: { p: [0.7, 1.95, 1.45], t: [-0.3, 2.4, -2.6], fov: 74 },
  breach: { p: [-16, 6.5, -4], t: [0, 7, 0], fov: 40 },
};

export function startViewer(el) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(el.clientWidth, el.clientHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x21081f);
  scene.fog = new THREE.Fog(0x21081f, 52, 82);
  const camera = new THREE.PerspectiveCamera(28, el.clientWidth / el.clientHeight, 0.1, 400);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.53; controls.minDistance = 1; controls.maxDistance = 120;

  // light: warm key from front-left-high, violet sky fill, cool rim from behind
  scene.add(new THREE.HemisphereLight(0x8a70b8, 0x24161a, 0.72));
  const key = new THREE.DirectionalLight(0xf6dccc, 2.7);
  key.position.set(-18, 30, 24); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); const sc = key.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 24; sc.bottom = -4; sc.near = 5; sc.far = 90;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.target.position.set(0, 9, 0);
  scene.add(key, key.target);
  // the key light travels with the camera (up and to its left), like the reference sheets
  const keyOff = new THREE.Vector3();
  function placeKey() {
    const fwd = new THREE.Vector3().subVectors(controls.target, camera.position).setY(0).normalize();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    keyOff.copy(fwd).multiplyScalar(-24).addScaledVector(right, -16).setY(30);
    key.position.copy(keyOff); key.target.position.set(0, 9, 0);
    rim.position.copy(fwd).multiplyScalar(26).addScaledVector(right, 18).setY(18);
    fill.position.copy(fwd).multiplyScalar(-10).addScaledVector(right, 26).setY(8);
  }
  const rim = new THREE.DirectionalLight(0xb48cff, 1.0); rim.position.set(20, 18, -26); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffc9a0, 0.45); fill.position.set(26, 8, 10); scene.add(fill);

  const T = makeTower();
  scene.add(T.root);
  for (const L of T.lights) scene.add(L);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(el.clientWidth, el.clientHeight), 0.55, 0.5, 0.92);
  composer.addPass(bloom); composer.addPass(new OutputPass());

  let stage = 6;
  function setStage(n) {
    stage = n;
    for (const m of T.parts) {
      const s = m.userData.stage;
      m.visible = s <= n && (m.userData.lost ? n < 5 : true);
      if (m.userData.ruinOnly) m.visible = m.visible && n >= 5;
    }
    for (const L of T.lights) L.visible = n >= 3;
    dirty = 3;
  }
  // ruin-only things (rubble) are tagged stage 5 already
  function setView(name) {
    const v = VIEWS[name]; if (!v) return;
    camera.fov = v.fov; controls.target.set(...v.t);
    // on a tall narrow screen pull back so the whole tower fits
    const k = name === 'inside' ? 1 : Math.max(1, 0.72 / camera.aspect);
    scene.fog.near = name === 'inside' ? 200 : 52 * k; scene.fog.far = name === 'inside' ? 300 : 82 * k;
    camera.position.set(v.t[0] + (v.p[0] - v.t[0]) * k, v.t[1] + (v.p[1] - v.t[1]) * k, v.t[2] + (v.p[2] - v.t[2]) * k);
    camera.near = name === 'inside' ? 0.05 : 0.5; 
    camera.updateProjectionMatrix(); controls.update(); dirty = 3;
  }
  let dirty = 3;
  controls.addEventListener('change', () => { dirty = 2; });
  function resize() {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = 2;
  }
  window.addEventListener('resize', resize);
  function frame() { requestAnimationFrame(frame); controls.update(); if (dirty > 0) { placeKey(); composer.render(); dirty--; } }
  setStage(6); setView('three'); frame();

  function exportGLB(onDone) {
    const ex = new GLTFExporter();
    const vis = T.parts.filter((m) => m.visible);
    const g = new THREE.Group(); g.name = 'BrokenWatchtower_stage' + stage;
    const hold = vis.map((m) => [m, m.parent]);
    for (const [m] of hold) g.add(m);
    ex.parse(g, (buf) => { for (const [m, p] of hold) p.add(m); onDone(buf); }, (e) => { for (const [m, p] of hold) p.add(m); console.error(e); }, { binary: true });
  }
  // baked game versions (low-poly + textures), loaded on demand from files beside the page
  const lods = {}, loading = {}; let lodOn = null, want = 'full';
  function setDetail(which, onInfo) {
    want = which;
    if (lodOn) lodOn.visible = false; lodOn = null;
    if (which === 'full') { setStage(stage); onInfo && onInfo(null); dirty = 3; return; }
    for (const m of T.parts) m.visible = false;
    for (const L of T.lights) L.visible = true;
    const show = (g) => { if (want !== which) return; if (lodOn) lodOn.visible = false; lodOn = g; g.visible = true; dirty = 3; onInfo && onInfo(g.userData.info); };
    if (lods[which]) return show(lods[which]);
    onInfo && onInfo('loading');
    if (!loading[which]) loading[which] = new Promise((res, rej) => new GLTFLoader().load(LOD_URL[which], (gl) => {
      const g = gl.scene; let tris = 0, tex = 0;
      g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
        const mt = o.material; if (mt.map) { tex = mt.map.image.width; mt.map.anisotropy = 8; } mt.side = THREE.DoubleSide; mt.emissiveIntensity = 1.6; } });
      g.userData.info = { tris, tex }; g.visible = false;
      lods[which] = g; scene.add(g); res(g);
    }, undefined, rej));
    loading[which].then(show, (e) => { console.error(e); if (want === which) onInfo && onInfo('error'); });
  }
  return { renderer, scene, camera, controls, T, setStage, setView, exportGLB, setDetail, render: () => { controls.update(); placeKey(); composer.render(); }, get stage() { return stage; } };
}
