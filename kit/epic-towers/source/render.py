# Proof pictures of an exported altar scene (tools/export.mjs), drawn off-screen with OpenGL (Mesa's software
# renderer, so it runs without a browser). It follows the game's own shaders closely: the baked stone (palette from
# the tone/metal/moss planes, the baked normal map, glow lines that light when lit), the kit's vertex colours with
# kindled glow, additive candle flames and violet smoke, the galaxy vessels, candle point lights, a moonlit or sunny
# sky, ACES tone mapping and a soft bloom. It is a stand-in for the real viewer, close but not identical.
#   xvfb-run -a python3 render.py <scene dir> <out.png> [--day] [--view far|close|<az>,<el>,<dist>] [--w 1400 --h 1000]
#   [--target x,y,z] (look at this point)  [--fov deg]  [--cut z] (section: hide all with world z > z, to see inside)
import sys, json, os, re, base64, io, math
import numpy as np
import moderngl
from PIL import Image

args = [a for a in sys.argv[1:] if not a.startswith('--')]
def opt(k, d=None):
    return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
SCN, OUTP = args[0], args[1]
DAY = '--day' in sys.argv
W, H = int(opt('--w', 1400)), int(opt('--h', 1000))
SS = int(opt('--ss', 2))
VIEW = opt('--view', 'close')
S = json.load(open(os.path.join(SCN, 'scene.json')))

def rd(name, k):
    return np.fromfile(os.path.join(SCN, name), np.float32).reshape(-1, k)

ctx = moderngl.create_standalone_context(require=330)
ctx.enable(moderngl.DEPTH_TEST)

# ------------------------------------------------------------------ baked stone planes
TEXC = {}
def baked_textures(path):
    if path in TEXC: return TEXC[path]
    src = open(path).read(); B = json.loads(src[src.index('BAKED = ') + 8: src.rindex(';')])
    def plane(k):
        b = B[k]; im = Image.open(io.BytesIO(base64.b64decode(b.split(',', 1)[1]))).convert('L')
        return im
    AW, AH = B['meta']['atlas']
    P = {k: np.asarray(plane(k).resize((AW, AH), Image.BILINEAR), np.float32) for k in ('nx', 'ny', 'glow', 'ao', 'tone', 'metal', 'moss')}
    x = P['nx'] / 127.5 - 1; y = P['ny'] / 127.5 - 1; z = np.sqrt(np.clip(1 - x * x - y * y, 0, 1))
    nrm = np.dstack([P['nx'], P['ny'], 127.5 + 127.5 * z, P['glow']]).clip(0, 255).astype(np.uint8)
    msk = np.dstack([P['ao'], P['tone'], P['metal'], P['moss']]).clip(0, 255).astype(np.uint8)
    def tex(a):
        t = ctx.texture((AW, AH), 4, np.ascontiguousarray(np.flipud(a)).tobytes()); t.build_mipmaps(); t.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR); t.anisotropy = 8.0; return t
    TEXC[path] = (tex(nrm), tex(msk)); return TEXC[path]

# ------------------------------------------------------------------ light set
box = np.array(S['box']); ctr = (box[0] + box[1]) / 2; ext = box[1] - box[0]; rad = float(np.linalg.norm(ext)) / 2
sky = S.get('sky') or {}
if DAY:
    HEMI = (np.array([0.6, 0.75, 1.0]) * 1.0, np.array([0.09, 0.12, 0.05]), 1.5)
    SUN = (np.array([1.0, 0.89, 0.75]), 3.0, np.array([-14, 30, 18], np.float32))
    FOG = (np.array([0.39, 0.53, 0.75]), 0.006); EXPO = 1.0; BLOOM = 0.15; LIT = S['meshes'] and 1.0
else:
    # three's colours are sRGB hex; these are their linear values
    def lin(h):
        h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
        return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    HEMI = (lin(sky.get('hemi', '#6a58c0')), lin(sky.get('ground', '#203a20')), sky.get('hemiI', 1.1))
    SUN = (lin(sky.get('moon', '#b4b8ff')), sky.get('moonI', 1.7), np.array([10, 20, 33.2], np.float32))
    FOG = (lin(sky.get('fog', '#2b2550')), float(sky.get('fogD', 0.012))); EXPO = 1.15; BLOOM = 0.34
if DAY:
    def lin(h):
        h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
        return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    HEMI = (lin('#cfe0ff'), lin('#5a6a40'), 1.5); SUN = (lin('#fff2dc'), 3.0, np.array([-14, 30, 18], np.float32)); FOG = (lin('#a8c0e0'), 0.006)
LIGHTS = [] if DAY else S['lights'][:24]

# ------------------------------------------------------------------ camera
def look_at(eye, tgt, up=(0, 1, 0)):
    f = tgt - eye; f = f / np.linalg.norm(f); s = np.cross(f, up); s /= np.linalg.norm(s); u = np.cross(s, f)
    M = np.eye(4, dtype=np.float32); M[0, :3] = s; M[1, :3] = u; M[2, :3] = -f; M[:3, 3] = -M[:3, :3] @ eye; return M
def persp(fov, asp, n, f):
    t = 1 / math.tan(math.radians(fov) / 2); M = np.zeros((4, 4), np.float32)
    M[0, 0] = t / asp; M[1, 1] = t; M[2, 2] = (f + n) / (n - f); M[2, 3] = 2 * f * n / (n - f); M[3, 2] = -1; return M
def ortho(l, r, b, t, n, f):
    M = np.eye(4, dtype=np.float32); M[0, 0] = 2 / (r - l); M[1, 1] = 2 / (t - b); M[2, 2] = -2 / (f - n); M[0, 3] = -(r + l) / (r - l); M[1, 3] = -(t + b) / (t - b); M[2, 3] = -(f + n) / (f - n); return M
V = S.get('view') or {}
tgt = np.array(V.get('target', [ctr[0], box[0][1] + ext[1] * 0.42, ctr[2]]), np.float32)
if opt('--target'): tgt = np.array([float(v) for v in opt('--target').split(',')], np.float32)
CUT = float(opt('--cut', 1e9))  # section: hide everything with world z greater than this
FOV = float(opt('--fov', V.get('fov', 45)))
if VIEW == 'close': az, el, dist = V.get('close', [20, 14, rad * 1.9])
elif VIEW == 'far': az, el, dist = V.get('far', [28, 22, rad * 3.4])
else: az, el, dist = [float(v) for v in VIEW.split(',')]
eye = tgt + dist * np.array([math.sin(math.radians(az)) * math.cos(math.radians(el)), math.sin(math.radians(el)), math.cos(math.radians(az)) * math.cos(math.radians(el))], np.float32)
VM = look_at(eye, tgt); PM = persp(FOV, W / H, 0.05, 400); VP = PM @ VM
# moon shadow camera around the altar
Ldir = SUN[2] / np.linalg.norm(SUN[2]); SR = max(rad * 1.3, 3)
LV = look_at(ctr + Ldir * 60, ctr, (0, 1, 0) if abs(Ldir[1]) < 0.95 else (0, 0, 1)); LP = ortho(-SR, SR, -SR, SR, 1, 140); LVP = LP @ LV

# ------------------------------------------------------------------ shaders
COMMON = '''
uniform vec3 uHemiSky, uHemiGround, uSunC, uSunD, uEye, uFogC; uniform float uHemiI, uSunI, uFogD, uLitAll; uniform float uCut;
uniform int uNL; uniform vec3 uLP[24]; uniform vec3 uLC[24]; uniform vec2 uLD[24];
uniform sampler2DShadow uShadow; uniform mat4 uLVP;
float shadowAt(vec3 p, vec3 n){ vec4 q = uLVP * vec4(p + n * 0.02, 1.0); vec3 s = q.xyz / q.w * 0.5 + 0.5; if (s.x<0.||s.x>1.||s.y<0.||s.y>1.) return 1.0;
  float sum = 0.; vec2 px = 1.0 / vec2(textureSize(uShadow, 0)); for (int i=-1;i<=1;i++) for (int j=-1;j<=1;j++) sum += texture(uShadow, vec3(s.xy + vec2(i,j)*px*1.2, s.z - 0.0015)); return sum / 9.; }
float distAtt(float d, float cutoff, float decay){ float a = 1.0 / max(pow(d, decay), 0.01); if (cutoff > 0.) { float r = d / cutoff; a *= pow(clamp(1.0 - r*r*r*r, 0., 1.), 2.); } return a; }
// GGX, as three does it, for the direct lights
float D_GGX(float a, float nh){ float a2=a*a; float d=nh*nh*(a2-1.)+1.; return 0.3183*a2/(d*d); }
float V_SG(float a, float nl, float nv){ float a2=a*a; float gv=nl*sqrt(a2+(1.-a2)*nv*nv); float gl=nv*sqrt(a2+(1.-a2)*nl*nl); return 0.5/max(gv+gl,1e-6); }
vec3 brdf(vec3 L, vec3 N, vec3 Vv, vec3 alb, float rough, float metal, vec3 rad){
  float nl = max(dot(N,L),0.); if (nl<=0.) return vec3(0.); vec3 Hh = normalize(L+Vv); float nh=max(dot(N,Hh),0.), nv=max(abs(dot(N,Vv)),1e-3), vh=max(dot(Vv,Hh),0.);
  vec3 F0 = mix(vec3(0.04), alb, metal); vec3 F = F0 + (1.-F0)*pow(1.-vh,5.); float a = max(rough*rough, 0.02);
  vec3 spec = F * D_GGX(a, nh) * V_SG(a, nl, nv); vec3 dif = alb * (1.-metal) * 0.3183;
  return (dif + spec) * rad * nl; }
vec3 lightAll(vec3 P, vec3 N, vec3 Vv, vec3 alb, float rough, float metal){
  vec3 c = mix(uHemiGround, uHemiSky, 0.5*N.y+0.5) * uHemiI * alb * (1.-metal) * 0.3183;
  c += brdf(uSunD, N, Vv, alb, rough, metal, uSunC * uSunI * shadowAt(P, N));
  for (int i=0;i<24;i++){ if (i>=uNL) break; vec3 d = uLP[i]-P; float l = length(d); c += brdf(d/l, N, Vv, alb, rough, metal, uLC[i] * uLD[i].x * distAtt(l, uLD[i].y, 1.6)); }
  return c; }
vec3 fogIt(vec3 c, vec3 P){ float d = length(P-uEye); float f = 1.0 - exp(-uFogD*uFogD*d*d); return mix(c, uFogC, f); }
'''
VS = '''#version 330
uniform mat4 uVP; in vec3 in_pos; in vec3 in_nrm; in vec2 in_uv; in vec4 in_aox; in vec3 in_col; in float in_glow;
out vec3 vP; out vec3 vN; out vec2 vUv; out vec4 vAox; out vec3 vCol; out float vGlow;
void main(){ vP=in_pos; vN=in_nrm; vUv=in_uv; vAox=in_aox; vCol=in_col; vGlow=in_glow; gl_Position=uVP*vec4(in_pos,1.); }'''
FS_STONE = '#version 330\n' + COMMON + '''
uniform sampler2D uN, uM; uniform vec3 uDark[12], uLight[12], uMetal[12], uMoss[12], uGlowC[12]; uniform float uGlowGain, uSelf, uLit;
in vec3 vP; in vec3 vN; in vec2 vUv; in vec4 vAox; out vec4 o;
void main(){ if (vP.z > uCut) discard;  int pi = int(vAox.z+0.5); vec4 M = texture(uM, vUv); vec4 Nt = texture(uN, vUv);
  float ao = M.r * mix(1.0, vAox.x/255., 0.85), tone=M.g, met=M.b, moss=M.a;
  vec3 c = mix(uDark[pi], uLight[pi], tone); c = mix(c, uMoss[pi]*(0.75+0.5*tone), moss*0.9); c = mix(c, uMetal[pi]*(0.8+0.4*tone), met); c *= mix(0.35,1.0,ao);
  vec3 Vv = normalize(uEye - vP); vec3 N = length(vN) > 1e-6 ? normalize(vN) : vec3(0.,1.,0.); if (!gl_FrontFacing) N = -N;
  vec3 q0 = dFdx(vP), q1 = dFdy(vP); vec2 s0 = dFdx(vUv), s1 = dFdy(vUv); vec3 q1p = cross(q1, N), q0p = cross(N, q0);
  vec3 T = q1p*s0.x + q0p*s1.x, B = q1p*s0.y + q0p*s1.y; float det = max(dot(T,T), dot(B,B)); float sc = det<1e-20?0.:inversesqrt(det);
  vec3 mapN = Nt.xyz*2.-1.; N = normalize(T*(mapN.x*sc) + B*(mapN.y*sc) + mapN.z*N);
  float rough = mix(vAox.y/255., 0.34, met) + 0.25*moss; float metal = 0.45*met;
  vec3 col = lightAll(vP, N, Vv, c, rough, metal);
  col += mix(uGlowC[pi], uMetal[pi]*1.25, met) * Nt.a * (0.06+uLit) * uGlowGain;
  col += (vec3(0.5,0.55,1.0)*pow(1.-clamp(abs(dot(N,Vv)),0.,1.),2.6)*0.18 + c*uSelf) * mix(0.4,1.0,ao);
  o = vec4(fogIt(col, vP), 1.); }'''
FS_KIT = '#version 330\n' + COMMON + '''
uniform float uLit, uSelfK, uRim, uRough; in vec3 vP; in vec3 vN; in vec3 vCol; in float vGlow; out vec4 o;
void main(){ if (vP.z > uCut) discard;  vec3 Vv = normalize(uEye - vP); vec3 N = length(vN) > 1e-6 ? normalize(vN) : vec3(0.,1.,0.); if (!gl_FrontFacing) N = -N;
  vec3 col = lightAll(vP, N, Vv, vCol, uRough, 0.);
  col += vCol * (vGlow >= 0. ? vGlow : -vGlow*(0.1+0.9*uLit));
  col += vec3(0.5,0.55,1.0)*pow(1.-clamp(abs(dot(N,Vv)),0.,1.),2.6)*uRim + vCol*uSelfK;
  o = vec4(fogIt(col, vP), 1.); }'''
FS_STD = '#version 330\n' + COMMON + '''
uniform vec3 uColor, uEmis; uniform float uSelfK, uRough, uUseCol; in vec3 vP; in vec3 vN; in vec3 vCol; out vec4 o;
void main(){ if (vP.z > uCut) discard;  vec3 Vv = normalize(uEye - vP); vec3 N = length(vN) > 1e-6 ? normalize(vN) : vec3(0.,1.,0.); if (!gl_FrontFacing) N = -N; vec3 a = uColor * mix(vec3(1.), vCol, uUseCol);
  vec3 col = lightAll(vP, N, Vv, a, uRough, 0.) + uEmis + a*uSelfK + vec3(0.5,0.55,1.0)*pow(1.-clamp(abs(dot(N,Vv)),0.,1.),2.8)*0.2*uSelfK*4.;
  o = vec4(fogIt(col, vP), 1.); }'''
VS_FLAME = '''#version 330
uniform mat4 uVP; uniform float uLit; in vec3 in_pos; in vec4 in_base; out float vH; out float vR;
void main(){ vec3 p = in_pos - in_base.xyz; vH = clamp(p.y/0.2,0.,1.); vR = length(p.xz)/0.03; gl_Position = uVP*vec4(in_base.xyz + p*uLit, 1.); }'''
FS_FLAME = '''#version 330
in float vH; in float vR; out vec4 o; void main(){ vec3 core=vec3(1.,0.95,0.85), edge=vec3(0.85,0.45,1.); vec3 c=mix(core,edge,smoothstep(0.15,0.8,vH)+vR*0.4); o=vec4(c*2.6,1.); }'''
VS_SMOKE = '''#version 330
uniform mat4 uVP; uniform vec3 uEye; in vec3 in_pos; in vec3 in_nrm; in vec2 in_uv; out float vU; out float vA;
void main(){ vU = in_uv.x; vA = abs(dot(normalize(in_nrm), normalize(uEye-in_pos))); gl_Position = uVP*vec4(in_pos,1.); }'''
FS_SMOKE = '''#version 330
uniform float uLit; in float vU; in float vA; out vec4 o;
void main(){ float a=smoothstep(0.,0.1,vU)*(1.-smoothstep(0.55,1.,vU))*(0.62+0.38*sin(vU*22.-1.))*pow(vA,1.6); o=vec4(mix(vec3(0.78,0.5,1.),vec3(0.42,0.24,0.9),vU)*a*0.46*uLit,1.); }'''
VS_GAL = '''#version 330
uniform mat4 uVP; uniform vec3 uEye; in vec3 in_pos; in vec3 in_nrm; in vec4 in_ctr; out vec3 vP; out vec3 vN; out vec3 vV;
void main(){ vP=(in_pos-in_ctr.xyz)/in_ctr.w; vN=in_nrm; vV=uEye-in_pos; gl_Position=uVP*vec4(in_pos,1.); }'''
FS_GAL = '''#version 330
in vec3 vP; in vec3 vN; in vec3 vV; out vec4 o; float uTime=1.3;
float h(vec3 p){ p=fract(p*0.3183+.1)*17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){ vec3 p=vP*9.; float a=atan(p.z,p.x)+uTime*0.15+length(p.xz)*0.4; vec3 q=vec3(cos(a),p.y*0.4,sin(a))*length(p.xz);
  float neb=n3(q*1.3)*0.6+n3(q*3.1)*0.3+n3(q*7.)*0.1; float arm=pow(0.5+0.5*sin(a*2.-length(p.xz)*1.5),3.);
  vec3 c=vec3(0.02,0.01,0.05)+mix(vec3(0.45,0.06,0.8),vec3(0.2,0.8,0.85),neb)*neb*arm*2.2+vec3(0.9,0.7,1.)*smoothstep(0.55,0.,length(p.xz))*0.25*arm;
  float st=step(0.975,h(floor(vP*90.)))*(0.6+0.4*sin(uTime*3.+h(floor(vP*90.))*40.)); c+=st*vec3(1.,0.95,1.)*1.8;
  float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),3.); c+=fr*vec3(0.55,0.35,1.)*0.45; o=vec4(c,1.); }'''
VS_SHADOW = '''#version 330
uniform mat4 uVP; in vec3 in_pos; out float vZ; void main(){ vZ = in_pos.z; gl_Position = uVP*vec4(in_pos,1.); }'''
FS_SHADOW = '''#version 330
uniform float uCut; in float vZ; void main(){ if (vZ > uCut) discard; }'''
VS_FS = '''#version 330
in vec2 in_xy; out vec2 vXY; void main(){ vXY = in_xy; gl_Position = vec4(in_xy, 0.9999, 1.); }'''
FS_SKY = '''#version 330
uniform mat4 uInvVP; uniform vec3 uEye; uniform float uDay; uniform vec3 uTop, uHor; in vec2 vXY; out vec4 o;
float h(vec3 p){ p = fract(p * 0.3183 + .1) * 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){ vec4 w = uInvVP * vec4(vXY, 1., 1.); vec3 vD = normalize(w.xyz / w.w - uEye); float y = max(vD.y, 0.);
  vec3 c = mix(uHor, uTop, pow(y, 0.55)); vec3 q = floor(vD * 420.); float s = step(0.996, h(q)) * smoothstep(0.02, 0.25, y); c += s * vec3(1.0, 0.95, 1.0) * (0.6 + 0.4 * h(q + 3.));
  vec3 md = normalize(vec3(0.25, 0.5, 0.83)); float m = dot(vD, md); c += vec3(0.9, 0.9, 1.0) * smoothstep(0.9993, 0.9996, m) * 1.6 + vec3(0.5, 0.45, 0.9) * pow(max(m, 0.), 60.) * 0.35;
  c = mix(c, mix(vec3(0.62, 0.72, 0.86), vec3(0.3, 0.48, 0.78), pow(y, 0.6)), uDay); o = vec4(c, 1.); }'''

def prog(vs, fs): return ctx.program(vertex_shader=vs, fragment_shader=fs)
P_STONE, P_KIT, P_STD = prog(VS, FS_STONE), prog(VS, FS_KIT), prog(VS, FS_STD)
P_FLAME, P_SMOKE, P_GAL, P_SHADOW, P_SKY = prog(VS_FLAME, FS_FLAME), prog(VS_SMOKE, FS_SMOKE), prog(VS_GAL, FS_GAL), prog(VS_SHADOW, FS_SHADOW), prog(VS_FS, FS_SKY)

def setu(p, k, v):
    if k in p:
        u = p[k]
        if isinstance(v, np.ndarray): u.write(v.astype(np.float32).tobytes())
        elif isinstance(v, (list, tuple)): u.value = tuple(v)
        else: u.value = v

# ------------------------------------------------------------------ meshes
def vbo_for(rec, names):
    parts, fmt, attrs = [], [], []
    n = rec['count']
    for a, key, k in names:
        if key and rec.get(key): arr = rd(rec[key], k)
        else: arr = np.zeros((n, k), np.float32)
        parts.append(arr)
    return ctx.buffer(np.hstack(parts).astype(np.float32).tobytes())

ground_r = max(6.0, rad * 2.2)
def ground_mesh():
    # a mossy, flowered night meadow (or the scene's own ground colour), a disc fading into the fog
    N = 220; xs = np.linspace(-ground_r * 5, ground_r * 5, N); X, Z = np.meshgrid(xs, xs)
    gy = float(sky.get('groundY', 0.0)); Y = np.full_like(X, gy - 0.004)
    rng = np.random.default_rng(3); nz = rng.random(X.shape)
    cA = lin(sky.get('dayGrass', '#5f8a3c')) if DAY else lin(sky.get('grass', '#3d6a30')); cB = lin(sky.get('dayGrass2', '#8a9a4a')) if DAY else lin(sky.get('grass2', '#5e4a78'))
    # soft patches rather than per-cell speckle
    k1 = np.sin(X * 0.9 + np.sin(Z * 0.7) * 1.7) * np.cos(Z * 0.8 - np.sin(X * 0.5) * 1.3); nz = 0.5 + 0.35 * k1 + 0.15 * nz
    col = cA[None, None, :] * (0.75 + 0.3 * nz[..., None]) * 0.8 + cB[None, None, :] * 0.2 * nz[..., None]
    tri = []
    for j in range(N - 1):
        for i in range(N - 1):
            a, b, c, d = j * N + i, j * N + i + 1, (j + 1) * N + i, (j + 1) * N + i + 1; tri += [a, c, b, b, c, d]
    tri = np.array(tri)
    P = np.dstack([X, Y, Z]).reshape(-1, 3)[tri]; C = col.reshape(-1, 3)[tri]
    Nn = np.tile([0, 1, 0], (len(tri), 1)).astype(np.float32)
    return P.astype(np.float32), Nn, C.astype(np.float32)

opaque, flames, smokes, gals = [], [], [], []
for rec in S['meshes']:
    k = rec['kind']
    if k == 'stone':
        tn, tm = baked_textures(rec['baked'])
        vb = vbo_for(rec, [('in_pos', 'pos', 3), ('in_nrm', 'nrm', 3), ('in_uv', 'uv', 2), ('in_aox', 'aox', 4)])
        va = ctx.vertex_array(P_STONE, [(vb, '3f 3f 2f 4f', 'in_pos', 'in_nrm', 'in_uv', 'in_aox')])
        opaque.append(('stone', va, rec, (tn, tm)))
    elif k in ('kit', 'skull', 'cloth', 'std'):
        if k == 'kit':
            vb = vbo_for(rec, [('in_pos', 'pos', 3), ('in_nrm', 'nrm', 3), ('in_col', 'col', 3), ('in_glow', 'glow', 1)])
            va = ctx.vertex_array(P_KIT, [(vb, '3f 3f 3f 1f', 'in_pos', 'in_nrm', 'in_col', 'in_glow')]); opaque.append(('kit', va, rec, None))
        else:
            vb = vbo_for(rec, [('in_pos', 'pos', 3), ('in_nrm', 'nrm', 3), ('in_col', 'col', 3)])
            va = ctx.vertex_array(P_STD, [(vb, '3f 3f 3f', 'in_pos', 'in_nrm', 'in_col')]); opaque.append((k, va, rec, None))
    elif k == 'flame':
        vb = vbo_for(rec, [('in_pos', 'pos', 3), ('in_base', 'base', 4)]); flames.append(ctx.vertex_array(P_FLAME, [(vb, '3f 4f', 'in_pos', 'in_base')]))
    elif k == 'smoke':
        vb = vbo_for(rec, [('in_pos', 'pos', 3), ('in_nrm', 'nrm', 3), ('in_uv', 'uv', 2)]); smokes.append(ctx.vertex_array(P_SMOKE, [(vb, '3f 3f 2f', 'in_pos', 'in_nrm', 'in_uv')]))
    elif k == 'galaxy':
        vb = vbo_for(rec, [('in_pos', 'pos', 3), ('in_nrm', 'nrm', 3), ('in_ctr', 'ctr', 4)]); gals.append(ctx.vertex_array(P_GAL, [(vb, '3f 3f 4f', 'in_pos', 'in_nrm', 'in_ctr')]))
if not sky.get('noGround'):
    gp, gn, gc = ground_mesh(); vb = ctx.buffer(np.hstack([gp, gn, gc]).astype(np.float32).tobytes())
    opaque.append(('ground', ctx.vertex_array(P_STD, [(vb, '3f 3f 3f', 'in_pos', 'in_nrm', 'in_col')]), {'color': [1, 1, 1], 'emissive': [0, 0, 0]}, None))

# ------------------------------------------------------------------ shadow pass
SM = 4096
shadow_tex = ctx.depth_texture((SM, SM)); shadow_tex.compare_func = '<='; shadow_tex.filter = (moderngl.LINEAR, moderngl.LINEAR)
sfbo = ctx.framebuffer(depth_attachment=shadow_tex); sfbo.use(); sfbo.clear(depth=1.0)
setu(P_SHADOW, 'uVP', LVP.T.copy()); setu(P_SHADOW, 'uCut', CUT)
for kind, va, rec, tx in opaque:
    if kind == 'ground': continue
    sva = ctx.vertex_array(P_SHADOW, [(va._buffers[0] if hasattr(va, '_buffers') else None, None)]) if False else None
# simpler: one position-only buffer per mesh for the shadow pass
spos = []
for rec in S['meshes']:
    if rec['kind'] in ('stone', 'kit', 'skull', 'cloth', 'std'):
        b = ctx.buffer(rd(rec['pos'], 3).tobytes()); spos.append(ctx.vertex_array(P_SHADOW, [(b, '3f', 'in_pos')]))
ctx.disable(moderngl.CULL_FACE)
for va in spos: va.render()

# ------------------------------------------------------------------ main pass (HDR)
RW, RH = W * SS, H * SS
col_t = ctx.texture((RW, RH), 4, dtype='f2'); dep = ctx.depth_renderbuffer((RW, RH)); fbo = ctx.framebuffer(color_attachments=[col_t], depth_attachment=dep)
fbo.use(); ctx.viewport = (0, 0, RW, RH); fbo.clear(0, 0, 0, 1, depth=1.0)
# sky
quad = ctx.buffer(np.array([-1, -1, 1, -1, -1, 1, 1, 1], np.float32).tobytes()); qva = ctx.vertex_array(P_SKY, [(quad, '2f', 'in_xy')])
setu(P_SKY, 'uInvVP', np.linalg.inv(VP).T.copy()); setu(P_SKY, 'uEye', tuple(eye)); setu(P_SKY, 'uDay', 1.0 if DAY else 0.0)
setu(P_SKY, 'uTop', tuple(lin(sky.get('top', '#08060f')))); setu(P_SKY, 'uHor', tuple(lin(sky.get('horizon', '#3b2c5a'))))
ctx.disable(moderngl.DEPTH_TEST); qva.render(moderngl.TRIANGLE_STRIP); ctx.enable(moderngl.DEPTH_TEST)

LITV = 1.0
def common(p):
    setu(p, 'uVP', VP.T.copy()); setu(p, 'uEye', tuple(eye)); setu(p, 'uHemiSky', tuple(HEMI[0])); setu(p, 'uHemiGround', tuple(HEMI[1])); setu(p, 'uHemiI', float(HEMI[2]))
    setu(p, 'uSunC', tuple(SUN[0])); setu(p, 'uSunI', float(SUN[1])); setu(p, 'uSunD', tuple(Ldir)); setu(p, 'uFogC', tuple(FOG[0])); setu(p, 'uFogD', float(FOG[1]))
    setu(p, 'uLVP', LVP.T.copy()); setu(p, 'uNL', len(LIGHTS)); setu(p, 'uCut', CUT)
    if LIGHTS:
        lp = np.zeros((24, 3), np.float32); lc = np.zeros((24, 3), np.float32); ld = np.zeros((24, 2), np.float32)
        for i, L in enumerate(LIGHTS): lp[i] = L['p']; lc[i] = L['c']; ld[i] = [L['i'], L['d']]
        setu(p, 'uLP', lp); setu(p, 'uLC', lc); setu(p, 'uLD', ld)
    if 'uShadow' in p: p['uShadow'].value = 7
    setu(p, 'uLit', LITV)
shadow_tex.use(7)
for p in (P_STONE, P_KIT, P_STD): common(p)
for kind, va, rec, tx in opaque:
    if kind == 'stone':
        tx[0].use(0); tx[1].use(1); P_STONE['uN'].value = 0; P_STONE['uM'].value = 1
        for nm, key in (('uDark', 0), ('uLight', 1), ('uMetal', 2), ('uMoss', 3), ('uGlowC', 4)): setu(P_STONE, nm, np.array(rec['pal'][key], np.float32))
        setu(P_STONE, 'uGlowGain', float(rec['glowGain'])); setu(P_STONE, 'uSelf', float(rec['self']))
    elif kind == 'kit':
        setu(P_KIT, 'uSelfK', float(rec.get('self', 0.2))); setu(P_KIT, 'uRim', 0.22); setu(P_KIT, 'uRough', 0.8)
    else:
        if kind == 'skull': c, e, s, uc = [1, 1, 1], [0, 0, 0], 0.24, 1.0 if rec.get('col') else 0.0
        elif kind == 'cloth': c, e, s, uc = list(np.array(rec.get('tint', [0.15, 0.01, 0.02])) * 1.0), [0, 0, 0], 0.16, 0.0
        elif kind == 'ground': c, e, s, uc = [1, 1, 1], [0, 0, 0], 0.2, 1.0
        else: c, e, s, uc = rec.get('color', [0.5, 0.5, 0.5]), rec.get('emissive', [0, 0, 0]), 0.15, 1.0 if rec.get('col') else 0.0
        setu(P_STD, 'uColor', tuple(c)); setu(P_STD, 'uEmis', tuple(e)); setu(P_STD, 'uSelfK', float(s)); setu(P_STD, 'uRough', 0.85); setu(P_STD, 'uUseCol', float(uc))
    va.render()
for va in gals:
    setu(P_GAL, 'uVP', VP.T.copy()); setu(P_GAL, 'uEye', tuple(eye)); va.render()
# additive: flames, smoke
ctx.enable(moderngl.BLEND); ctx.blend_func = (moderngl.ONE, moderngl.ONE); ctx.depth_mask = False
setu(P_FLAME, 'uVP', VP.T.copy()); setu(P_FLAME, 'uLit', LITV)
for va in flames: va.render()
setu(P_SMOKE, 'uVP', VP.T.copy()); setu(P_SMOKE, 'uEye', tuple(eye)); setu(P_SMOKE, 'uLit', LITV)
for va in smokes: va.render()
ctx.depth_mask = True; ctx.disable(moderngl.BLEND)

img = np.frombuffer(col_t.read(), np.float16).reshape(RH, RW, 4)[..., :3].astype(np.float32)
img = np.flipud(img)
if "--dbg" in sys.argv:
    bad = ~np.isfinite(img).all(-1); print("nonfinite", bad.sum(), "max", np.nanmax(np.where(np.isfinite(img), img, 0)), "over50", (img > 50).any(-1).sum())
img = np.nan_to_num(img, nan=0.0, posinf=0.0, neginf=0.0)
# down to the output size (supersampled edges)
img = img.reshape(H, SS, W, SS, 3).mean(axis=(1, 3))
# ------------------------------------------------------------------ bloom (like UnrealBloomPass: bright parts, blurred at several sizes)
def blur(a, r):
    if r < 1: return a
    k = np.exp(-0.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2); k /= k.sum()
    pad = len(k) // 2
    b = np.pad(a, ((0, 0), (pad, pad), (0, 0)), mode='edge'); a = sum(k[i] * b[:, i:i + a.shape[1]] for i in range(len(k)))
    b = np.pad(a, ((pad, pad), (0, 0), (0, 0)), mode='edge'); a = sum(k[i] * b[i:i + a.shape[0]] for i in range(len(k)))
    return a
lum = img @ np.array([0.2126, 0.7152, 0.0722]); bright = img * np.clip((lum - 1.1) / 0.3, 0, 1)[..., None]
bl = np.zeros_like(img); small = bright
for lvl, wgt in enumerate([1.0, 0.8, 0.6, 0.4, 0.2]):
    f = 2 ** (lvl + 1); hh, ww = (H // f) * f, (W // f) * f
    s = bright[:hh, :ww].reshape(hh // f, f, ww // f, f, 3).mean(axis=(1, 3)); s = blur(s, 2.0)
    big = np.dstack([np.asarray(Image.fromarray(np.ascontiguousarray(s[..., c], dtype=np.float32), 'F').resize((W, H), Image.BILINEAR)) for c in range(3)])
    bl += big * (wgt * 0.4 + (1 - wgt) * 0.4 * 0.6)
img = img + bl * BLOOM * 1.0
# ------------------------------------------------------------------ ACES filmic (three's), then sRGB
def aces(c):
    c = c * EXPO / 0.6
    m1 = np.array([[0.59719, 0.07600, 0.02840], [0.35458, 0.90834, 0.13383], [0.04823, 0.01566, 0.83777]])
    m2 = np.array([[1.60475, -0.10208, -0.00327], [-0.53108, 1.10813, -0.07276], [-0.07367, -0.00605, 1.07602]])
    c = c @ m1; a = c * (c + 0.0245786) - 0.000090537; b = c * (0.983729 * c + 0.4329510) + 0.238081; c = (a / b) @ m2
    return np.clip(c, 0, 1)
out = aces(img); out = np.where(out <= 0.0031308, out * 12.92, 1.055 * np.power(out, 1 / 2.4) - 0.055)
Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)).save(OUTP)
print('wrote', OUTP, W, 'x', H, 'view', VIEW, 'lights', len(LIGHTS))
