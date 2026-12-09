# Flip normals that point into the surface (rays that hit a stone from inside), then
# re-export the LOD with MikkTSpace tangents so every engine reads the map the same way.
import sys, os, numpy as np, bpy
name, outdir = sys.argv[1], sys.argv[2]
png = os.path.join(outdir, f'{name}_normal.png')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(outdir, f'{name}.glb'))
im = bpy.data.images.load(png)
px = np.array(im.pixels[:], dtype=np.float32).reshape(-1, 4)
n = px[:, :3] * 2 - 1
bad = n[:, 2] < 0.0
n[bad] = -n[bad]
# gently limit very steep normals (bake noise at grazing hits)
n[:, 2] = np.maximum(n[:, 2], 0.15); n /= np.linalg.norm(n, axis=1, keepdims=True)
px[:, :3] = n * 0.5 + 0.5
print('flipped', int(bad.sum()), 'of', len(bad), 'texels')
im.pixels[:] = px.ravel()
im.filepath_raw = png; im.file_format = 'PNG'; im.save()
# swap the image used by the material's normal map node
for m in bpy.data.materials:
    if not m.use_nodes: continue
    for nd in m.node_tree.nodes:
        if nd.type == 'NORMAL_MAP':
            src = nd.inputs['Color'].links[0].from_node
            old = src.image; src.image = im; im.colorspace_settings.name = 'Non-Color'
            print('replaced', old.name if old else None)
bpy.ops.export_scene.gltf(filepath=os.path.join(outdir, f'{name}.glb'), export_format='GLB', export_image_format='JPEG', export_jpeg_quality=90, export_tangents=True, export_yup=True)
print('exported', os.path.getsize(os.path.join(outdir, f'{name}.glb')) // 1024, 'KB')
