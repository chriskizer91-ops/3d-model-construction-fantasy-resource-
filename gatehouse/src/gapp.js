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
import { buildMasonry } from './gwalls.js';
import { buildDetails } from './gdetails.js';
import { makeCollider, Walker } from './walk.js';
import { G } from './gplan.js';

const MATS = {
  stone: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 }),
  core: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }),
  bronze: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.55 }),
  wood: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }),
  iron: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.8 }),
  earth: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }),
  plant: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide }),
  bark: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }),
  cloth: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide }),
  enamel: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1, emissive: new THREE.Color(0.05, 0.0, 0.012) }),
  glowWarm: () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.1, 0.35), side: THREE.DoubleSide, toneMapped: false }),
  glowViolet: () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.9, 3.2), side: THREE.DoubleSide, toneMapped: false, transparent: true, opacity: 0.92, depthWrite: false }),
  inlay: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3, emissive: new THREE.Color(0.35, 0.33, 0.45) }),
};

export function makeTower() {
  const Y = new Yard();
  const t0 = performance.now();
  buildMasonry(Y);
  buildDetails(Y);
  const root = new THREE.Group(); root.name = 'CastleGatehouse';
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
  front: { p: [0, 9, 52], t: [0, 7.4, 0], fov: 30 },
  rear: { p: [0, 9, -52], t: [0, 7.4, 0], fov: 30 },
  left: { p: [-52, 9, 0], t: [-3, 7.4, 0], fov: 30 },
  right: { p: [52, 9, 0], t: [3, 7.4, 0], fov: 30 },
  three: { p: [-26, 17, 36], t: [0, 6.5, 0], fov: 32 },
  passage: { p: [0, 1.86, 9.5], t: [0, 4.2, -2], fov: 70 },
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
  controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.55; controls.minDistance = 1; controls.maxDistance = 120;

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
  function setStage(n) { stage = n; dirty = 3; }
  // ruin-only things (rubble) are tagged stage 5 already
  function setView(name) {
    const v = VIEWS[name]; if (!v) return;
    camera.fov = v.fov; controls.target.set(...v.t);
    // on a tall narrow screen pull back so the whole tower fits
    const k = name === 'passage' ? 1 : Math.max(1, 0.85 / camera.aspect);
    scene.fog.near = name === 'passage' ? 200 : 55 * k; scene.fog.far = name === 'passage' ? 300 : 90 * k;
    camera.position.set(v.t[0] + (v.p[0] - v.t[0]) * k, v.t[1] + (v.p[1] - v.t[1]) * k, v.t[2] + (v.p[2] - v.t[2]) * k);
    camera.near = name === 'passage' ? 0.05 : 0.5; 
    camera.updateProjectionMatrix(); controls.update(); dirty = 3;
  }
  let dirty = 3;
  controls.addEventListener('change', () => { dirty = 2; });
  function resize() {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = 2;
  }
  window.addEventListener('resize', resize);
  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (walking) { walker.update(dt); key.position.set(-18, 30, 24); key.target.position.set(0, 6, 0); composer.render(); return; }
    controls.update(); if (dirty > 0) { placeKey(); composer.render(); dirty--; }
  }

  function exportGLB(onDone) {
    const ex = new GLTFExporter();
    const vis = T.parts.filter((m) => m.visible);
    const g = new THREE.Group(); g.name = 'CastleGatehouse';
    const hold = vis.map((m) => [m, m.parent]);
    for (const [m] of hold) g.add(m);
    ex.parse(g, (buf) => { for (const [m, p] of hold) p.add(m); onDone(buf); }, (e) => { for (const [m, p] of hold) p.add(m); console.error(e); }, { binary: true });
  }
  // ---- walk mode --------------------------------------------------------------------
  const collider = makeCollider();
  const walker = new Walker(camera, renderer.domElement, collider);
  let walking = false, last = performance.now();
  function setWalk(on, spot = 'road') {
    walking = on; walker.on = on; controls.enabled = !on;
    if (on) {
      camera.fov = 72; camera.near = 0.05; camera.updateProjectionMatrix(); scene.fog.near = 60; scene.fog.far = 140;
      const S = { road: [0, 0, 16, 0], tower: [G.TX * -1 + 0.6, G.floor, 0.4, -Math.PI / 2], roof: [-G.TX + 0.9, G.roof, 1.0, 0.4] }[spot];
      walker.place(S[0], S[1], S[2], S[3]);
    } else { setView('three'); }
    dirty = 3;
  }
  setView('three'); frame();
  return { renderer, scene, camera, controls, T, setStage, setView, exportGLB, setWalk, walker, collider, get walking() { return walking; }, render: () => { if (walking) walker.update(0.016); else { controls.update(); placeKey(); } composer.render(); }, get stage() { return stage; } };
}
