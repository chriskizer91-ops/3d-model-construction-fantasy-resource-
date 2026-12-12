// The Cut: an architect's section. cutTower(grp, planes) gives every material under grp the clipping planes (or takes
// them away with null). Needs renderer.localClippingEnabled = true. Only the tower's own materials get the planes, so the
// ground, grass and sky are never cut.
// The stone (altars2/stone.js) and the kit's solid, thin, painted and skull materials are MeshStandardMaterials whose
// onBeforeCompile only swaps other chunks, so three's own clipping chunks stay in them. The flame, smoke and galaxy
// materials are plain ShaderMaterials, which three only clips with clipping: true and the clipping chunks in their
// code, so those are added here (once per material).
const MAIN = /void\s+main\s*\(\s*\)\s*\{/;
export function clipShaderSource(sh) {
  if (!MAIN.test(sh.vertexShader) || !MAIN.test(sh.fragmentShader) || /clipping_planes/.test(sh.fragmentShader)) return false;
  const v = sh.vertexShader, end = v.lastIndexOf('}');
  // the view-space position from gl_Position (these shaders keep no mvPosition of their own)
  sh.vertexShader = '#include <clipping_planes_pars_vertex>\n' + v.slice(0, end) +
    '\n#if NUM_CLIPPING_PLANES > 0\n{ vec4 cvP = inverse(projectionMatrix) * gl_Position; vClipPosition = -cvP.xyz / cvP.w; }\n#endif\n' + v.slice(end);
  sh.fragmentShader = '#include <clipping_planes_pars_fragment>\n' + sh.fragmentShader.replace(MAIN, '$&\n#include <clipping_planes_fragment>\n');
  return true;
}
export function clipShaderMaterial(m) {
  if (m.userData.clipPatched) return; m.userData.clipPatched = true; m.clipping = true;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); clipShaderSource(sh); };
  m.needsUpdate = true;
}
export function cutTower(grp, planes) {
  grp.traverse(o => {
    if (!o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m.isShaderMaterial && !m.isRawShaderMaterial) clipShaderMaterial(m);   // (a raw shader is left uncut)
      m.clippingPlanes = planes && planes.length ? planes : null; m.clipShadows = true;
    }
  });
}
