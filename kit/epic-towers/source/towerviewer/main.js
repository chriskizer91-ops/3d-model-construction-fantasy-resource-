// The epic towers, one at a time, in a small night (or day) clearing. Built by build.mjs, which also writes
// registry.js: which altars exist yet, each one's stone and dressing loaded only when it is picked.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { KIT, kitMaterials } from '../../altars.js';
import { epicAltar } from '../altars10.js';
import { ALTARS } from './registry.js'; // the towers
import { Walker } from './walk.js';
import { towerCollider, towerSpots } from './walkspots.js';
import { cutTower } from './cut.js';

const $ = q => document.querySelector(q);
const { sin, cos, PI, min, max, hypot } = Math, DEG = PI / 180;
const PHONE = matchMedia('(pointer: coarse)').matches || innerWidth < 640;
const stage = $('#stage');
const size = () => [stage.clientWidth || innerWidth, stage.clientHeight || innerHeight];

// ------------------------------------------------------------------ renderer, light (as the game's altar test page)
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(min(devicePixelRatio, PHONE ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.localClippingEnabled = true;   // the Cut: only the tower's own materials get the plane (the ground and sky never do)
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1400);
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, maxPolarAngle: 1.52, minDistance: 1.2, maxDistance: 160 });
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.34, 0.4, 1.1); composer.addPass(bloom); composer.addPass(new OutputPass());
const MOON = new THREE.Vector3(0.25, 0.5, 0.83).normalize();
const hemi = new THREE.HemisphereLight('#6a58c0', '#203a20', 1.1); scene.add(hemi);
const moon = new THREE.DirectionalLight('#b4b8ff', 1.7); moon.castShadow = true;
moon.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048);
Object.assign(moon.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 260 }); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.02;
scene.add(moon, moon.target);
scene.fog = new THREE.FogExp2('#2b2550', 0.012);

function resize() {
  const [w, h] = size(); renderer.setSize(w, h); composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', () => { resize(); frame(false); });

// ------------------------------------------------------------------ sky and ground (coloured by each altar's LOOK.sky)
const skyU = { uDay: { value: 0 }, uTop: { value: new THREE.Color('#08060f') }, uHor: { value: new THREE.Color('#3b2c5a') } };
scene.add(new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uDay; uniform vec3 uTop, uHor; varying vec3 vD; float h(vec3 p){ p = fract(p * 0.3183 + .1) * 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    void main(){ float y = max(vD.y, 0.); vec3 c = mix(uHor, uTop, pow(y, 0.55));
      vec3 q = floor(vD * 420.); float s = step(0.996, h(q)) * smoothstep(0.02, 0.25, y); c += s * vec3(1.0, 0.95, 1.0) * (0.6 + 0.4 * h(q + 3.)) * (1. - uDay);
      vec3 md = normalize(vec3(0.25, 0.5, 0.83)); float m = dot(vD, md); c += (vec3(0.9, 0.9, 1.0) * smoothstep(0.9993, 0.9996, m) * 1.6 + vec3(0.5, 0.45, 0.9) * pow(max(m, 0.), 60.) * 0.35) * (1. - uDay);
      c = mix(c, mix(vec3(0.62, 0.72, 0.86), vec3(0.3, 0.48, 0.78), pow(y, 0.6)), uDay);
      gl_FragColor = vec4(c, 1.); }` })));
const GN = PHONE ? 120 : 180, ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 520, GN, GN).rotateX(-PI / 2), null);
{ const p = ground.geometry.attributes.position; ground.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3), 3));
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = hypot(x, z); p.setY(i, -0.004 + KIT.sst(45, 200, r) * (6 + 6 * KIT.n3(x * 0.02, 3, z * 0.02))); }
  ground.geometry.computeVertexNormals();
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  gm.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * 0.2;\n#include <opaque_fragment>'); };
  ground.material = gm; ground.receiveShadow = true; scene.add(ground); }
// grass blades round the clearing, kept off the altar's own footprint
const blades = (() => {
  const N = PHONE ? 14000 : 36000, pos = new Float32Array(N * 9), base = new Float32Array(N * 2); let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < N; i++) { const a = rnd() * PI * 2, r = 6.5 + Math.pow(rnd(), 0.8) * 34, x = cos(a) * r, z = sin(a) * r, h = 0.06 + rnd() * 0.17, w = 0.014 + rnd() * 0.016, an = rnd() * PI * 2, lx = cos(an) * w, lz = sin(an) * w, b = (rnd() - 0.5) * 0.12;
    pos.set([x - lx, 0, z - lz, x + lx, 0, z + lz, x + b, h, z + b * 0.6], i * 9); base[i * 2] = rnd(); base[i * 2 + 1] = rnd(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 9), 3)); g.computeVertexNormals(); g.userData.rnd = base;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m); return m;
})();
function colourGround(a, b, day) {
  const A = new THREE.Color(a), B = new THREE.Color(b), c = new THREE.Color();
  { const g = ground.geometry, p = g.attributes.position, col = g.attributes.color;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), m = 0.5 + 0.5 * KIT.n3(x * 0.9, 4, z * 0.9), k = 0.5 + 0.5 * KIT.n3(x * 0.3, 9, z * 0.3);
      c.copy(A).multiplyScalar(0.8 + 0.3 * m).lerp(B, 0.3 * k); col.setXYZ(i, c.r, c.g, c.b); } col.needsUpdate = true; }
  { const g = blades.geometry, col = g.attributes.color, R = g.userData.rnd, n = col.count / 3;
    for (let i = 0; i < n; i++) { const top = c.copy(R[i * 2] < 0.2 ? B : A).lerp(new THREE.Color(day ? '#e8f0a0' : '#ffffff'), 0.35), bt = top.clone().multiplyScalar(0.45);
      col.setXYZ(i * 3, bt.r, bt.g, bt.b); col.setXYZ(i * 3 + 1, bt.r, bt.g, bt.b); col.setXYZ(i * 3 + 2, top.r, top.g, top.b); } col.needsUpdate = true; }
}

// ------------------------------------------------------------------ the altars
const lit = { value: 1 }, mats = kitMaterials(lit);
const ui = { key: null, day: false, far: false, cur: null, loading: 0 };
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + ' million' : n >= 1000 ? Math.round(n / 1000) + ',000' : String(n);

function applyLook() {
  const a = ui.cur, S = (a && a.sky) || {}, day = ui.day;
  hemi.color.set(day ? '#cfe0ff' : S.hemi || '#6a58c0'); hemi.groundColor.set(day ? '#5a6a40' : S.ground || '#203a20'); hemi.intensity = day ? 1.5 : S.hemiI ?? 1.1;
  moon.color.set(day ? '#fff2dc' : S.moon || '#b4b8ff'); moon.intensity = day ? 3.0 : S.moonI ?? 1.7;
  if (day) moon.position.set(-14, 30, 18).multiplyScalar(2.2); else moon.position.copy(MOON).multiplyScalar(90);
  scene.fog.color.set(day ? '#a8c0e0' : S.fog || '#2b2550'); scene.fog.density = day ? 0.003 : S.fogD ?? 0.006;
  skyU.uDay.value = day ? 1 : 0; skyU.uTop.value.set(S.top || '#08060f'); skyU.uHor.value.set(S.horizon || '#3b2c5a');
  renderer.toneMappingExposure = day ? 1.0 : 1.15; bloom.strength = day ? 0.15 : 0.34;
  colourGround(day ? S.dayGrass || '#5f8a3c' : S.grass || '#3d6a30', day ? S.dayGrass2 || '#8a9a4a' : S.grass2 || '#5e4a78', day);
  // candles and glows stay lit by day, as at the game's altars; only their lights are hidden in the sun
  if (a) a.grp.traverse(o => { if (o.isPointLight) o.visible = !day; });
}
function frameView(far) {
  const a = ui.cur; if (!a) return;
  const V = a.view || {}, box = new THREE.Box3().setFromObject(a.stone), c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2;
  const tgt = new THREE.Vector3(...(V.target || [c.x, box.min.y + (box.max.y - box.min.y) * 0.42, c.z]));
  let [az, el, dist] = (far ? V.far : V.close) || (far ? [28, 22, r * 3.4] : [20, 14, r * 1.9]);
  camera.fov = V.fov || 45;
  // the views are framed for a 4:3 picture: on a tall phone screen, step back so the width still fits
  const asp = camera.aspect, k = asp < 4 / 3 ? Math.pow((4 / 3) / asp, 0.8) : 1; dist *= k;
  controls.target.copy(tgt);
  camera.position.copy(tgt).add(new THREE.Vector3(sin(az * DEG) * cos(el * DEG), sin(el * DEG), cos(az * DEG) * cos(el * DEG)).multiplyScalar(dist));
  camera.updateProjectionMatrix(); controls.update();
}
function dispose(a) {
  scene.remove(a.grp);
  a.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  const T = a.stone.material.userData.tex; a.stone.material.dispose(); if (T) { T.normal.dispose(); T.mask.dispose(); }
}
async function show(key) {
  const reg = ALTARS.find(x => x.key === key); if (!reg || !reg.load) return;
  ui.key = key; paintBar(); const my = ++ui.loading; $('#info').textContent = 'Loading ' + reg.name + '…';
  try {
    const [Bm, D] = await Promise.all([reg.load.B(), reg.load.D()]); if (my !== ui.loading) return;
    const api = epicAltar(key, { B: Bm.BAKED, D, lit, mats });
    if (ui.cur) dispose(ui.cur);
    ui.cur = api; scene.add(api.grp); walk.col = null;   // a new tower: its walk collider is built afresh
    { const bx = new THREE.Box3().setFromObject(api.stone), s = bx.getSize(new THREE.Vector3()).length() * 0.62, C = moon.shadow.camera; Object.assign(C, { left: -s, right: s, top: s, bottom: -s }); C.updateProjectionMatrix(); }
    applyLook(); paintInfo();
    { const bx = new THREE.Box3().setFromObject(api.stone); ui.centre = bx.getCenter(new THREE.Vector3()); }
    applyCut();
    if (walk.on) enterWalk(); else frameView(ui.far);
    location.hash = key;
  } catch (e) { console.error(e); $('#info').textContent = 'This tower could not be loaded.'; }
}

// ------------------------------------------------------------------ the bar
function paintBar() {
  const list = $('#altars'); list.textContent = '';
  for (const a of ALTARS) {
    const b = document.createElement('button'); b.className = 'chip' + (a.key === ui.key ? ' on' : '') + (a.load ? '' : ' soon');
    b.innerHTML = `<b>${a.n}</b><span>${a.short}</span>`; b.title = a.name + (a.load ? '' : ' (coming)');
    if (a.load) b.onclick = () => show(a.key); else b.disabled = true;
    list.appendChild(b);
  }
  const on = list.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  $('#day').textContent = ui.day ? 'Day' : 'Night'; $('#day').classList.toggle('alt', ui.day);
  $('#far').textContent = ui.far ? 'Far' : 'Close'; $('#far').classList.toggle('alt', ui.far);
}
function paintInfo() {
  const a = ui.cur, L = a.look;
  $('#info').innerHTML = `<b>${L.name}</b> · ${L.kind ? L.kind + ' · ' : ''}${L.land}<br><small>${L.height ? 'About ' + L.height + ' m tall · ' : ''}game model ${fmt(a.tris)} triangles · carved from ${fmt(a.hiTris)}</small>`;
}
$('#day').onclick = () => { ui.day = !ui.day; paintBar(); applyLook(); };
$('#far').onclick = () => { ui.far = !ui.far; paintBar(); frameView(ui.far); };

// ------------------------------------------------------------------ walk in: first person, a 2 m person on the tower's own stone
// The collider is the tower's stone game model (in world space) + its LOOK.walk.solid boxes + this clearing's ground,
// built when you first walk a tower and again whenever the tower changes. The chips teleport you: Outside, then each floor.
const walk = { on: false, cut: false, col: null, spots: [], at: 0 };
const walker = new Walker(camera, renderer.domElement, null);
function enterWalk() {
  const a = ui.cur; if (!a) return;
  if (!walk.col) { walk.col = towerCollider(a, ground); walk.spots = towerSpots(a, walk.col); }
  walker.setCollider(walk.col); walker.home = walk.spots[0].at;
  walk.on = walker.on = true; controls.enabled = false;
  camera.fov = 70; camera.near = 0.05; camera.far = 900; camera.updateProjectionMatrix();
  goSpot(0); paintWalk();
}
function leaveWalk() {
  walk.on = walker.on = false; walker.joy.x = walker.joy.y = 0; walker.keys = {}; controls.enabled = true;
  camera.near = 0.1; camera.far = 1400; frameView(ui.far); paintWalk();
}
function goSpot(i) { const S = walk.spots[i]; if (!S) return; walk.at = i; walker.place(...S.at); paintFloors(); }
function stepWalk(dt) {
  walker.update(dt);
  // the clearing ends: keep to the meadow (the ground mesh is 520 m across)
  const p = walker.p, r = hypot(p.x, p.z), R = 220; if (r > R) { p.x *= R / r; p.z *= R / r; }
}
function paintFloors() {
  const box = $('#floors'); box.textContent = '';
  walk.spots.forEach((S, i) => { const b = document.createElement('button'); b.className = 'fl' + (i === walk.at ? ' on' : ''); b.textContent = S.name; b.onclick = () => goSpot(i); box.appendChild(b); });
  const on = box.querySelector('.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function paintWalk() {
  document.body.classList.toggle('walking', walk.on);
  $('#walk').textContent = walk.on ? 'Back' : 'Walk in';
  if (walk.on) { paintFloors(); const h = $('#hint'); h.classList.add('show'); clearTimeout(walk.hintT); walk.hintT = setTimeout(() => h.classList.remove('show'), 4500); }
}
$('#walk').onclick = () => (walk.on ? leaveWalk() : enterWalk());
addEventListener('keydown', e => { if (e.code === 'Escape' && walk.on) leaveWalk(); });
// the joystick: push to walk, push past its rim to run
{ const joy = $('#joy'), knob = joy.querySelector('i'); let jid = null;
  const setJ = e => { const r = joy.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const m = hypot(x, y); walker.joyRun = m > 1.15; if (m > 1) { x /= m; y /= m; } walker.joy.x = x; walker.joy.y = -y; knob.style.transform = `translate(${x * 32}px,${y * 32}px)`; };
  joy.addEventListener('pointerdown', e => { jid = e.pointerId; joy.setPointerCapture(e.pointerId); setJ(e); e.stopPropagation(); e.preventDefault(); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === jid) setJ(e); });
  const jend = e => { if (e.pointerId !== jid) return; jid = null; walker.joy.x = walker.joy.y = 0; walker.joyRun = false; knob.style.transform = ''; };
  joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend); }

// ------------------------------------------------------------------ the Cut: an architect's section through the tower
// A vertical plane through the tower's middle, facing you: everything of the tower on your side of it is not drawn, so
// every floor and stair shows at once. Only the tower's materials get the plane. The stone and kit materials are
// MeshStandardMaterials (onBeforeCompile keeps three's clipping chunks); the flame, smoke and galaxy ShaderMaterials
// get clipping: true and the clipping chunks added (cut.js).
const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), cutList = [cutPlane];
function applyCut() {
  const a = ui.cur; if (!a) return;
  cutTower(a.grp, walk.cut ? cutList : null);
  $('#cut').classList.toggle('alt', walk.cut);
}
const _d = new THREE.Vector3();
function aimCut() {
  if (!walk.cut || !ui.centre) return;
  // from you towards the tower's middle, level; standing near the middle (in walk), the way you're looking
  _d.subVectors(ui.centre, camera.position); _d.y = 0;
  if (walk.on && _d.length() < 1.5) { camera.getWorldDirection(_d); _d.y = 0; }
  if (_d.lengthSq() < 1e-6) _d.set(0, 0, -1);
  cutPlane.setFromNormalAndCoplanarPoint(_d.normalize(), ui.centre);
}
$('#cut').onclick = () => { walk.cut = !walk.cut; applyCut(); aimCut(); };

// ------------------------------------------------------------------ go
let last = performance.now(), t = 0;
function frame(loop = true) {
  const now = performance.now(), dt = min(0.05, (now - last) / 1000); last = now; t += dt;
  if (walk.on) stepWalk(dt); else controls.update();
  if (ui.cur) ui.cur.update(dt, t);
  aimCut(); composer.render(); if (loop) requestAnimationFrame(frame);
}
resize(); applyLook(); paintBar();
{ const want = location.hash.slice(1), first = ALTARS.find(a => a.key === want && a.load) || ALTARS.find(a => a.load); if (first) show(first.key); else $('#info').textContent = 'No towers built yet.'; }
requestAnimationFrame(frame);
