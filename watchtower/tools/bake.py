# Bake the full-detail tower onto a low-poly shell with Blender (Cycles, selected-to-active).
# usage: python bake.py <high.glb> <low.obj> <name> <texsize> <outdir>
import sys, os, time, math
import bpy

high_path, low_path, name, size, outdir = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), sys.argv[5]
os.makedirs(outdir, exist_ok=True)
t0 = time.time()
def log(*a): print(f'[{time.time()-t0:6.1f}s]', *a, flush=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = 1
sc.render.threads_mode = 'FIXED'; sc.render.threads = os.cpu_count() or 2

# ---- high ------------------------------------------------------------------------
bpy.ops.import_scene.gltf(filepath=high_path)
high = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in list(high):
    if o.name.startswith('footing'):
        bpy.data.objects.remove(o, do_unlink=True); high.remove(o)
log('high objects', len(high), 'tris', sum(len(o.data.polygons) for o in high))

GLOW = {'slitGlow': (1.0, 0.55, 0.22), 'flame': (0.75, 0.38, 1.0)}
def glow_of(o):
    for k, c in GLOW.items():
        if o.name.startswith(k): return c
    return None

def emission_mat(nm, color_attr=None, rgb=None, strength=1.0):
    m = bpy.data.materials.new(nm); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = strength
    if color_attr:
        ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = color_attr
        nt.links.new(ca.outputs['Color'], em.inputs['Color'])
    else:
        em.inputs['Color'].default_value = (*rgb, 1)
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m

def set_high_mode(mode):
    # mode 'albedo': every surface emits its own colour; 'glow': only the lights emit
    for o in high:
        g = glow_of(o)
        attr = o.data.color_attributes[0].name if len(o.data.color_attributes) else None
        if mode == 'albedo':
            m = emission_mat(f'{o.name}_alb', rgb=g) if g else emission_mat(f'{o.name}_alb', color_attr=attr, rgb=(0.5, 0.5, 0.5))
        else:
            m = emission_mat(f'{o.name}_glow', rgb=g) if g else emission_mat(f'{o.name}_dark', rgb=(0, 0, 0))
        o.data.materials.clear(); o.data.materials.append(m)

# ---- low -------------------------------------------------------------------------
bpy.ops.wm.obj_import(filepath=low_path)
lows = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o not in high]
# unwrap each part on its own, then weight its texture share: walls get the most detail
WEIGHT = {'wall': 1.0, 'door': 1.3, 'stair': 1.0, 'timbers': 0.8, 'trees': 0.75, 'ground': 0.5}
for o in lows:
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.001, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    # smart_project normalises each object's UVs; restore true size (UV area ∝ surface area) then weight
    me = o.data; uv = me.uv_layers.active.data
    area3 = sum(p.area for p in me.polygons)
    import mathutils
    def uvarea(p):
        pts = [uv[li].uv for li in p.loop_indices]; a = 0.0
        for k in range(1, len(pts) - 1): a += abs((pts[k] - pts[0]).cross(pts[k + 1] - pts[0])) / 2
        return a
    area2 = sum(uvarea(p) for p in me.polygons) or 1
    w = next((v for k, v in WEIGHT.items() if o.name.startswith(k)), 1.0)
    k = math.sqrt(area3 / area2) * w * 0.02
    for d in uv: d.uv = d.uv * k
    log('uv', o.name, 'scale', round(k, 4))
bpy.ops.object.select_all(action='DESELECT')
for o in lows: o.select_set(True)
bpy.context.view_layer.objects.active = lows[0]
if len(lows) > 1: bpy.ops.object.join()
low = bpy.context.view_layer.objects.active
low.name = name; low.data.name = name
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=0.0005)
bpy.ops.mesh.normals_make_consistent(inside=False) if False else None
bpy.ops.uv.pack_islands(margin=0.0012, rotate=True, scale=True)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
log('low', name, 'tris', sum(len(p.vertices) - 2 for p in low.data.polygons))

# target images and the final material
def img(nm, colorspace, alpha=False):
    im = bpy.data.images.new(nm, size, size, alpha=alpha, float_buffer=False)
    im.colorspace_settings.name = colorspace
    return im
alb, emi, nrm = img(f'{name}_basecolor', 'sRGB'), img(f'{name}_emissive', 'sRGB'), img(f'{name}_normal', 'Non-Color')
mat = bpy.data.materials.new(f'{name}_mat'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
bsdf.inputs['Roughness'].default_value = 0.88
def tex(im):
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; return n
ta, te, tn = tex(alb), tex(emi), tex(nrm)
nmap = nt.nodes.new('ShaderNodeNormalMap')
nt.links.new(ta.outputs['Color'], bsdf.inputs['Base Color'])
nt.links.new(te.outputs['Color'], bsdf.inputs['Emission Color'])
bsdf.inputs['Emission Strength'].default_value = 1.0
nt.links.new(tn.outputs['Color'], nmap.inputs['Color'])
nt.links.new(nmap.outputs['Normal'], bsdf.inputs['Normal'])
low.data.materials.clear(); low.data.materials.append(mat)

def bake(kind, node, **kw):
    for n in nt.nodes: n.select = False
    node.select = True; nt.nodes.active = node
    bpy.ops.object.select_all(action='DESELECT')
    for o in high: o.select_set(True)
    low.select_set(True); bpy.context.view_layer.objects.active = low
    b = sc.render.bake
    b.use_selected_to_active = True; b.cage_extrusion = 0.26; b.max_ray_distance = 1.5; b.margin = 6; b.margin_type = 'EXTEND'
    log('baking', kind, node.image.name)
    bpy.ops.object.bake(type=kind, **kw)
    node.image.filepath_raw = os.path.join(outdir, node.image.name + '.png'); node.image.file_format = 'PNG'; node.image.save()
    log('  saved', node.image.filepath_raw)

set_high_mode('albedo'); bake('EMIT', ta)
set_high_mode('glow'); bake('EMIT', te)
bake('NORMAL', tn, normal_space='TANGENT')

# ---- export the low model alone ---------------------------------------------------
for o in high: bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.object.select_all(action='DESELECT'); low.select_set(True)
glb = os.path.join(outdir, f'{name}.glb')
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=90, export_yup=True, export_apply=True)
log('exported', glb, os.path.getsize(glb) // 1024, 'KB')
