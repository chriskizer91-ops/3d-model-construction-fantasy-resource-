# Turns an exported altar scene (tools/export.mjs) into one standard GLB that any 3D app or engine can open.
#   python3 src/epic/tools/to_glb.py <scene dir> <out.glb> [texture size, default 2048]
# What goes in: the stone game model with its baked colour, normal, roughness/metal and glow textures (colour worked
# out from the stone palette exactly as the game's shader does); every prop with its vertex colours; candle flames, glowing
# bits and the star-galaxy as glowing materials; the candle lights as glTF point lights. Smoke is left out (it is a
# see-through moving effect in the game). Y is up, 1 unit is 1 metre.
import base64, io, json, os, struct, sys
import numpy as np
from PIL import Image
SCN, OUT = sys.argv[1], sys.argv[2]
TS = int(sys.argv[3]) if len(sys.argv) > 3 else 2048
S = json.load(open(os.path.join(SCN, 'scene.json')))
rd = lambda name, k: np.fromfile(os.path.join(SCN, name), np.float32).reshape(-1, k)
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.clip(c, 0.0031308, None), 1 / 2.4) - 0.055)

bin_parts, views, accessors, meshes, materials, textures, images, nodes = [], [], [], [], [], [], [], []
def blob(b, target=None):
    off = sum(len(x) for x in bin_parts); pad = (-len(b)) % 4; bin_parts.append(b + b'\0' * pad)
    v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(b)}
    if target: v['target'] = target
    views.append(v); return len(views) - 1
def acc(a, typ, target=34962, minmax=False):
    a = np.ascontiguousarray(a); ct = 5126 if a.dtype == np.float32 else 5125
    rec = {'bufferView': blob(a.tobytes(), target), 'componentType': ct, 'count': len(a), 'type': typ}
    if minmax: rec['min'] = a.min(0).tolist(); rec['max'] = a.max(0).tolist()
    accessors.append(rec); return len(accessors) - 1
def img(arr, q=86):
    im = Image.fromarray(np.clip(arr * 255 + 0.5, 0, 255).astype(np.uint8)); bio = io.BytesIO()
    im.save(bio, 'JPEG', quality=q, subsampling=0); images.append({'bufferView': blob(bio.getvalue()), 'mimeType': 'image/jpeg'})
    textures.append({'source': len(images) - 1, 'sampler': 0}); return len(textures) - 1
def mat(m):
    materials.append(m); return len(materials) - 1
def prim(pos, nrm, mat_i, uv=None, col=None, idx=None):
    """Indexed primitive from triangle-soup arrays (identical vertices merged)."""
    cols = [pos, nrm] + ([uv] if uv is not None else []) + ([col] if col is not None else [])
    allv = np.concatenate([c.astype(np.float32) for c in cols], 1)
    q = np.round(allv * 1e5).astype(np.int64)
    _, first, inv = np.unique(q, axis=0, return_index=True, return_inverse=True)
    V = allv[first]; inv = inv.reshape(-1).astype(np.uint32)
    o = 0; attrs = {}
    attrs['POSITION'] = acc(V[:, 0:3], 'VEC3', minmax=True); o = 3
    n = V[:, 3:6]; ln = np.linalg.norm(n, axis=1, keepdims=True); n = np.where(ln > 1e-6, n / np.maximum(ln, 1e-9), [0, 1, 0]).astype(np.float32)
    attrs['NORMAL'] = acc(n, 'VEC3'); o = 6
    if uv is not None: attrs['TEXCOORD_0'] = acc(V[:, o:o + 2], 'VEC2'); o += 2
    if col is not None: attrs['COLOR_0'] = acc(np.clip(V[:, o:o + col.shape[1]], 0, 1), 'VEC3' if col.shape[1] == 3 else 'VEC4')
    return {'attributes': attrs, 'indices': acc(inv, 'SCALAR', 34963), 'material': mat_i}

def emis(c, name, extra=None):
    c = np.asarray(c, float); s = float(max(c.max(), 1e-6)); m = {'name': name, 'pbrMetallicRoughness': {'baseColorFactor': [0, 0, 0, 1], 'metallicFactor': 0, 'roughnessFactor': 1},
        'emissiveFactor': (c / max(s, 1.0)).tolist()}
    if s > 1: m['extensions'] = {'KHR_materials_emissive_strength': {'emissiveStrength': s}}
    if extra: m.update(extra)
    return mat(m)

prims = []
for rec in S['meshes']:
    k = rec['kind']; P = rd(rec['pos'], 3); N = rd(rec['nrm'], 3) if rec.get('nrm') else np.tile([0, 1, 0], (len(P), 1)).astype(np.float32)
    ds = rec.get('side') == 2
    if k == 'stone':
        src = open(rec['baked']).read(); B = json.loads(src[src.index('BAKED = ') + 8: src.rindex(';')])
        pl = lambda key: np.asarray(Image.open(io.BytesIO(base64.b64decode(B[key].split(',', 1)[1]))).convert('L').resize((TS, TS), Image.BILINEAR), np.float32) / 255
        T = {key: pl(key) for key in ('nx', 'ny', 'glow', 'ao', 'tone', 'metal', 'moss')}
        nx, ny = T['nx'] * 2 - 1, T['ny'] * 2 - 1; nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1))
        tn = img(np.dstack([T['nx'], T['ny'], nz * 0.5 + 0.5]), 90)
        met, moss, tone, ao = T['metal'], T['moss'], T['tone'], T['ao']
        rough = np.clip(np.where(True, 0.82, 0) * (1 - met) + 0.34 * met + 0.25 * moss, 0, 1)
        tmr = img(np.dstack([np.ones_like(met), rough, 0.45 * met]))
        U = rd(rec['uv'], 2).copy(); U[:, 1] = 1 - U[:, 1]
        A = rd(rec['aox'], 4); pis = np.round(A[:, 2]).astype(int)
        vao = 0.35 + 0.65 * (1 - 0.85 + 0.85 * A[:, 0:1] / 255)
        for pi in sorted(set(pis[0::3].tolist())):
            dark, light, metal, mossc, glowc = (np.array(rec['pal'][j][pi], np.float32) for j in range(5))
            t3 = tone[..., None]
            c = dark + (light - dark) * t3
            c = c + (mossc * (0.75 + 0.5 * t3) - c) * (moss[..., None] * 0.9)
            c = c + (metal * (0.8 + 0.4 * t3) - c) * met[..., None]
            c = c * (0.35 + 0.65 * ao[..., None])
            e = (glowc + (metal * 1.25 - glowc) * met[..., None]) * T['glow'][..., None] * 1.06 * rec['glowGain'] + c * rec['self'] * 0.5
            es = float(max(e.max(), 1e-6)); tb = img(srgb(np.clip(c, 0, 1))); te = img(srgb(np.clip(e / max(es, 1), 0, 1)))
            m = {'name': f'stone{pi}', 'pbrMetallicRoughness': {'baseColorTexture': {'index': tb}, 'metallicRoughnessTexture': {'index': tmr}, 'metallicFactor': 1, 'roughnessFactor': 1},
                 'normalTexture': {'index': tn}, 'emissiveTexture': {'index': te}, 'emissiveFactor': [1, 1, 1]}
            if es > 1: m['extensions'] = {'KHR_materials_emissive_strength': {'emissiveStrength': es}}
            sel = np.repeat((pis[0::3] == pi), 3)
            prims.append(prim(P[sel], N[sel], mat(m), U[sel], np.repeat(vao[sel], 3, 1)))
    elif k in ('kit', 'skull', 'cloth', 'std'):
        if k == 'cloth': C = np.tile(rec['tint'], (len(P), 1)).astype(np.float32); G = np.zeros(len(P), np.float32)
        elif k == 'std':
            C = rd(rec['col'], 3) * np.array(rec['color'], np.float32) if rec.get('col') else np.tile(rec['color'], (len(P), 1)).astype(np.float32)
            G = np.zeros(len(P), np.float32)
        else:
            C = rd(rec['col'], 3); G = np.abs(rd(rec['glow'], 1)[:, 0]) if rec.get('glow') else np.zeros(len(P), np.float32)
        selfk = rec.get('self', 0.2) if k == 'kit' else 0.0
        tg = G.reshape(-1, 3).max(1)                       # strongest glow on each triangle
        lowc = np.clip(C * (1 + np.minimum(G, 0.3)[:, None] + selfk), 0, 1)  # a little self light baked into the colour
        base = {'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0, 'roughnessFactor': 0.75}, 'name': k}
        if ds: base['doubleSided'] = True
        if k == 'std':
            op = rec.get('opacity', 1); base['pbrMetallicRoughness']['baseColorFactor'][3] = op
            if op < 1: base['alphaMode'] = 'BLEND'
            if max(rec['emissive']) > 0: base['emissiveFactor'] = np.clip(rec['emissive'], 0, 1).tolist()
        dim = tg < 0.3; sel = np.repeat(dim, 3)
        if sel.any(): prims.append(prim(P[sel], N[sel], mat(base), None, srgb(lowc[sel]) if False else lowc[sel]))
        if (~dim).any():                                    # glowing triangles: grouped by their glow colour
            ti = np.where(~dim)[0]; ec = (C.reshape(-1, 3, 3)[ti] * G.reshape(-1, 3)[ti][..., None]).mean(1)
            q = np.floor(np.clip(ec, 0, 3) / np.array([0.25, 0.25, 0.25])).astype(int); keys, inv = np.unique(q, axis=0, return_inverse=True)
            for gi in range(len(keys)):
                tt = ti[inv.reshape(-1) == gi]; sel = (tt[:, None] * 3 + np.arange(3)).reshape(-1)
                e = ec[inv.reshape(-1) == gi].mean(0); mi = dict(base, name=k + '-glow')
                s = float(max(e.max(), 1e-6)); mi['emissiveFactor'] = (e / max(s, 1)).tolist()
                if s > 1: mi['extensions'] = {'KHR_materials_emissive_strength': {'emissiveStrength': s}}
                prims.append(prim(P[sel], N[sel], mat(mi), None, lowc[sel]))
    elif k == 'flame':
        prims.append(prim(P, N, emis([2.4, 1.9, 2.3], 'flame', {'doubleSided': True})))
    elif k == 'galaxy':
        prims.append(prim(P, N, emis([0.55, 0.18, 0.95], 'galaxy')))
    # smoke: left out

meshes.append({'name': 'altar', 'primitives': prims}); nodes.append({'name': os.path.splitext(os.path.basename(OUT))[0], 'mesh': 0, 'children': []})
lights = []
for i, L in enumerate(S['lights']):
    lights.append({'type': 'point', 'color': [float(x) for x in L['c']], 'intensity': float(L['i']), 'range': float(L['d']) if L['d'] else None})
    if lights[-1]['range'] is None: del lights[-1]['range']
    nodes.append({'name': f'light{i}', 'translation': [float(x) for x in L['p']], 'extensions': {'KHR_lights_punctual': {'light': i}}}); nodes[0]['children'].append(len(nodes) - 1)
binb = b''.join(bin_parts)
used = ['KHR_lights_punctual'] + (['KHR_materials_emissive_strength'] if any('extensions' in m for m in materials) else [])
G = {'asset': {'version': '2.0', 'generator': 'epic altars to_glb.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': nodes, 'meshes': meshes,
     'materials': materials, 'textures': textures, 'images': images, 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
     'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(binb)}], 'extensionsUsed': used,
     'extensions': {'KHR_lights_punctual': {'lights': lights}}}
if not textures: del G['textures'], G['images'], G['samplers']
js = json.dumps(G, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4)
with open(OUT, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(binb)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js); f.write(struct.pack('<II', len(binb), 0x004E4942)); f.write(binb)
tris = sum(accessors[p['indices']]['count'] for p in prims) // 3
print(f'{OUT}: {os.path.getsize(OUT) / 1048576:.1f} MB, {tris} triangles, {len(prims)} parts, {len(materials)} materials, {len(lights)} lights')
