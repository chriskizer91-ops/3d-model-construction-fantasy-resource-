import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); document.body.appendChild(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping;
const s = new THREE.Scene(); s.background = new THREE.Color(0x2a1030);
s.add(new THREE.HemisphereLight(0xb2a6dc, 0x2a2622, 1.2)); const k = new THREE.DirectionalLight(0xf4e8f2, 2.6); k.position.set(-40, 60, 50); s.add(k);
const cam = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.5, 900);
const file = new URLSearchParams(location.search).get('f');
new GLTFLoader().load(file, (g) => {
  s.add(g.scene); const bb = new THREE.Box3().setFromObject(g.scene), c = bb.getCenter(new THREE.Vector3()), d = bb.getSize(new THREE.Vector3()).length();
  cam.position.set(c.x - d * 0.55, c.y + d * 0.42, c.z + d * 0.7); cam.lookAt(c); r.render(s, cam);
  let tris = 0; g.scene.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.count || 1); });
  window.__done = { tris: Math.round(tris), maps: (() => { let n = 0; g.scene.traverse((o) => { if (o.material && o.material.map) n++; }); return n; })() };
}, undefined, (e) => { window.__done = { error: String(e) }; });
