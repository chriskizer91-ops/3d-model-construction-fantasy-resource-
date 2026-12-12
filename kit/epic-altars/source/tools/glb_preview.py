# Opens a GLB the way a plain 3D app would (base colour x vertex colour, normal map, glow) and saves a daylight picture,
# to check what to_glb.py wrote.   python3 src/epic/tools/glb_preview.py <in.glb> <out.png> [az deg] [el deg]
import io, json, struct, sys
import numpy as np, moderngl
from PIL import Image
GLB, PNG = sys.argv[1], sys.argv[2]; AZ = float(sys.argv[3]) if len(sys.argv) > 3 else 35; EL = float(sys.argv[4]) if len(sys.argv) > 4 else 22
d = open(GLB, 'rb').read(); jl = struct.unpack('<I', d[12:16])[0]; G = json.loads(d[20:20 + jl]); B = d[20 + jl + 8:]
def view(i): v = G['bufferViews'][i]; o = v.get('byteOffset', 0); return B[o:o + v['byteLength']]
def acc(i):
    a = G['accessors'][i]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    return np.frombuffer(view(a['bufferView']), np.float32 if a['componentType'] == 5126 else np.uint32).reshape(-1, n) if n > 1 else np.frombuffer(view(a['bufferView']), np.uint32)
W, H = 1200, 900
ctx = moderngl.create_standalone_context(require=330); ctx.enable(moderngl.DEPTH_TEST)
fbo = ctx.framebuffer([ctx.renderbuffer((W, H), 4, samples=4)], ctx.depth_renderbuffer((W, H), samples=4))
out = ctx.framebuffer([ctx.renderbuffer((W, H), 4)])
lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
TX = {}
def tex(i, srgb):
    if i is None: return None
    if (i, srgb) in TX: return TX[(i, srgb)]
    im = np.asarray(Image.open(io.BytesIO(view(G['images'][G['textures'][i]['source']]['bufferView']))).convert('RGB'), np.float32) / 255
    if srgb: im = lin(im)
    t = ctx.texture((im.shape[1], im.shape[0]), 3, np.ascontiguousarray(im.astype('f4')).tobytes(), dtype='f4'); t.build_mipmaps(); t.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR)
    TX[(i, srgb)] = t; return t
prog = ctx.program(vertex_shader='''#version 330
uniform mat4 uVP; in vec3 p; in vec3 n; in vec2 uv; in vec4 c; out vec3 vP; out vec3 vN; out vec2 vUv; out vec4 vC;
void main(){ vP=p; vN=n; vUv=uv; vC=c; gl_Position=uVP*vec4(p,1.); }''', fragment_shader='''#version 330
uniform sampler2D tB, tN, tE; uniform int hasB, hasN, hasE; uniform vec4 fB; uniform vec3 fE; uniform float sE; uniform vec3 uEye;
in vec3 vP; in vec3 vN; in vec2 vUv; in vec4 vC; out vec4 o;
void main(){ vec3 a = fB.rgb * vC.rgb; if (hasB==1) a *= texture(tB, vUv).rgb; vec3 N = normalize(vN); if (!gl_FrontFacing) N=-N;
  if (hasN==1){ vec3 q0=dFdx(vP), q1=dFdy(vP); vec2 s0=dFdx(vUv), s1=dFdy(vUv); vec3 T=normalize(q0*s1.y-q1*s0.y), Bt=N;
    T = normalize(q0*s1.y - q1*s0.y); Bt = normalize(-q0*s1.x + q1*s0.x); vec3 m = texture(tN, vUv).xyz*2.-1.; N = normalize(T*m.x + Bt*m.y + N*m.z); }
  vec3 L = normalize(vec3(-0.45,0.8,0.4)); float d = max(dot(N,L),0.); vec3 col = a*(vec3(1.0,0.95,0.88)*d*2.2 + mix(vec3(0.25,0.27,0.2), vec3(0.55,0.62,0.8), N.y*0.5+0.5)*0.9);
  vec3 e = fE*sE; if (hasE==1) e *= texture(tE, vUv).rgb; col += e; col = col/(1.+col); o = vec4(pow(col, vec3(1./2.2)), 1.); }''')
mn = np.array([1e9] * 3); mx = -mn
draws = []
for pr in G['meshes'][0]['primitives']:
    A = pr['attributes']; P = acc(A['POSITION']); Nn = acc(A['NORMAL']); n = len(P)
    UV = acc(A['TEXCOORD_0']) if 'TEXCOORD_0' in A else np.zeros((n, 2), np.float32)
    C = acc(A['COLOR_0']) if 'COLOR_0' in A else np.ones((n, 3), np.float32)
    if C.shape[1] == 3: C = np.hstack([C, np.ones((n, 1), np.float32)])
    mn = np.minimum(mn, P.min(0)); mx = np.maximum(mx, P.max(0))
    vb = ctx.buffer(np.hstack([P, Nn, UV, C]).astype('f4').tobytes()); ib = ctx.buffer(acc(pr['indices']).astype('u4').tobytes())
    draws.append((ctx.vertex_array(prog, [(vb, '3f 3f 2f 4f', 'p', 'n', 'uv', 'c')], ib), G['materials'][pr['material']]))
ctr = (mn + mx) / 2; r = np.linalg.norm(mx - mn) / 2
if len(sys.argv) > 5: r = float(sys.argv[5]); ctr = np.array([0, 1.5, 0])
az, el = np.radians(AZ), np.radians(EL); eye = ctr + r * 2.3 * np.array([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)])
f = (ctr - eye) / np.linalg.norm(ctr - eye); s = np.cross(f, [0, 1, 0]); s /= np.linalg.norm(s); u = np.cross(s, f)
V = np.eye(4); V[0, :3], V[1, :3], V[2, :3] = s, u, -f; V[:3, 3] = -V[:3, :3] @ eye
fy = 1 / np.tan(np.radians(36) / 2); nr, fr = 0.05, r * 10; Pm = np.zeros((4, 4)); Pm[0, 0] = fy * H / W; Pm[1, 1] = fy; Pm[2, 2] = (fr + nr) / (nr - fr); Pm[2, 3] = 2 * fr * nr / (nr - fr); Pm[3, 2] = -1
prog['uVP'].write((Pm @ V).T.astype('f4').tobytes()); pass
fbo.use(); ctx.clear(0.72, 0.8, 0.9)
for va, m in draws:
    pb = m.get('pbrMetallicRoughness', {}); bt = tex(pb.get('baseColorTexture', {}).get('index'), True); nt = tex(m.get('normalTexture', {}).get('index'), False); et = tex(m.get('emissiveTexture', {}).get('index'), True)
    for nm, t, unit in (('tB', bt, 0), ('tN', nt, 1), ('tE', et, 2)):
        prog['has' + nm[1]].value = int(t is not None); prog[nm].value = unit
        if t: t.use(unit)
    prog['fB'].value = tuple(pb.get('baseColorFactor', [1, 1, 1, 1])); prog['fE'].value = tuple(m.get('emissiveFactor', [0, 0, 0]))
    prog['sE'].value = m.get('extensions', {}).get('KHR_materials_emissive_strength', {}).get('emissiveStrength', 1.0)
    ctx.disable(moderngl.CULL_FACE); va.render()
ctx.copy_framebuffer(out, fbo)
Image.frombytes('RGBA', (W, H), out.read(components=4)).transpose(Image.FLIP_TOP_BOTTOM).convert('RGB').save(PNG); print('saved', PNG)
