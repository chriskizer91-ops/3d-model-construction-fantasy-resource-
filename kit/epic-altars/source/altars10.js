// The ten epic altars. Each one is two files: bake/<key>.js (the stone, baked into baked/<key>.js) and altars/<key>.js
// (its LOOK: palette, lights, sky, camera; and dress(A, meta): the things set on and round it, built with the altar kit).
//   const api = await makeEpic('bower', { lit })   ->  { grp, lit, tris, stoneTris, hiTris, meta, look, update(dt, t), ready }
import * as THREE from 'three';
import { kitMaterials, pieceGeometry, pieceInstance, animateSpins } from '../altars.js';
import { stoneGeometry, stoneMaterial, stoneTextures } from '../altars2/stone.js';

export const LIST = ['bower', 'mirror', 'bells', 'hourglass', 'sunshrine', 'reaping', 'frost', 'wreck', 'rookery', 'fen'];
const { sin, min, max } = Math;
const triCount = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

export async function loadBaked(key) { return (await import(`./baked/${key}.js`)).BAKED; }
export async function loadDress(key) { return import(`./altars/${key}.js`); }
export function bakedPath(key) { return new URL(`./baked/${key}.js`, import.meta.url).pathname; }
export async function makeEpic(key, o = {}) { const [B, D] = await Promise.all([loadBaked(key), loadDress(key)]); return epicAltar(key, { ...o, B, D }); }

// a light for each bunch of candle flames, so a dressed altar lights its own stone (as the game's altars do)
function candleLights(grp, flames, n = 3, color = '#ffc6e0', dist = 6, cell = 1.2) {
  const cells = new Map(); for (const p of flames) { const k = Math.round(p[0] / cell) + ',' + Math.round(p[1] / cell) + ',' + Math.round(p[2] / cell); let c = cells.get(k); if (!c) cells.set(k, c = { x: 0, y: 0, z: 0, n: 0 }); c.x += p[0]; c.y += p[1]; c.z += p[2]; c.n++; }
  return [...cells.values()].sort((a, b) => b.n - a.n).slice(0, n).map(c => { const l = new THREE.PointLight(color, 0, dist, 1.6); l.position.set(c.x / c.n, c.y / c.n + 0.15, c.z / c.n); l.userData.n = c.n; grp.add(l); return l; });
}
function flicker(lights, lit, t, k = 1) { lights.forEach((l, i) => { l.intensity = lit * k * min(4, 1.1 + l.userData.n * 0.45) * (0.92 + 0.05 * sin(t * 9 + i * 2) + 0.03 * sin(t * 17 + i)); }); }

export function epicAltar(key, o) {
  const { B, D } = o, L = D.LOOK, lit = o.lit || { value: 1 }, M = o.mats || kitMaterials(lit), meta = B.meta.META || {};
  const grp = new THREE.Group(); grp.name = 'epic altar · ' + L.name;
  const g = stoneGeometry(B, 'main'), mat = stoneMaterial(B, L.pals || L.pal, { lit, glowGain: L.glowGain ?? 0.9, self: L.self ?? 0.22, wet: L.wet ?? 0 });
  const stone = new THREE.Mesh(g, mat); stone.castShadow = stone.receiveShadow = true; stone.userData.baked = bakedPath(key); grp.add(stone);
  const G = pieceGeometry(A => D.dress(A, meta, B), L.seed || 7), inst = pieceInstance(G, M); grp.add(inst.grp);
  const cd = L.candle || {}, candles = candleLights(grp, G.lights, cd.n ?? 4, cd.color || '#ffc6e0', cd.dist ?? 6, cd.cell ?? 1.2);
  const extra = (L.lights || []).map(s => { const l = new THREE.PointLight(s.c, 0, s.d ?? 6, s.decay ?? 1.6); l.position.set(...s.p); l.userData = { i: s.i ?? 1, flick: s.flick ?? 0.05, ph: Math.random() * 6 }; grp.add(l); return l; });
  const api = {
    key, name: L.name, look: L, grp, lit, mats: M, meta, stone, props: inst, extra,
    tris: triCount(g) + G.tris, stoneTris: triCount(g), propTris: G.tris, hiTris: (B.meta.hiTris || {}).main || 0, atlas: B.meta.atlas,
    view: L.view, sky: L.sky, ready: stoneTextures(B).ready, surfaces: [stone, ...inst.surfaces],
    update(dt, t) {
      M.skull.userData.glow.value = 0.3 + lit.value * 2.2; M.painted.emissiveIntensity = 0.16 + 0.5 * lit.value;
      flicker(candles, lit.value, t, cd.k ?? 0.6);
      for (const l of extra) l.intensity = lit.value * l.userData.i * (1 + l.userData.flick * sin(t * 7 + l.userData.ph) + l.userData.flick * 0.5 * sin(t * 13 + l.userData.ph * 2));
      animateSpins(inst.spins, dt, lit.value); if (D.animate) D.animate(api, dt, t);
    },
  };
  return api;
}
