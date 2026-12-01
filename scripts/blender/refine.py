# Blender refinement pass (run headless by scripts/models.mjs):
#   blender -b --factory-startup --python refine.py -- <in_dir> <out_dir> <hero_ids_comma_separated> <done_file>
# For every raw part .glb: smooth shading by angle, weighted normals, and on hero parts a small edge bevel.
# Geometry, origin and units stay as exported (millimetres, Y-up), so the part lands exactly where the code model was.
import bpy, sys, os, math, json

argv = sys.argv[sys.argv.index('--') + 1:]
in_dir, out_dir, heroes, done = argv[0], argv[1], set(filter(None, argv[2].split(','))), argv[3]
os.makedirs(out_dir, exist_ok=True)
report = {}

for name in sorted(f for f in os.listdir(in_dir) if f.endswith('.glb')):
    pid = name[:-4]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(in_dir, name))
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    tris = 0
    for o in meshes:
        bpy.context.view_layer.objects.active = o
        for s in bpy.context.selected_objects: s.select_set(False)
        o.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.remove_doubles(threshold=0.01)          # exporter splits vertices per face; weld them so bevels and normals see edges
        bpy.ops.object.mode_set(mode='OBJECT')
        if pid in heroes:
            bev = o.modifiers.new('bevel', 'BEVEL')
            bev.width = 0.4; bev.segments = 2; bev.limit_method = 'ANGLE'; bev.angle_limit = math.radians(50)
            bev.harden_normals = True
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
        wn = o.modifiers.new('weighted', 'WEIGHTED_NORMAL'); wn.keep_sharp = True
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out_dir, name), export_format='GLB', export_yup=True,
                              export_apply=True, export_materials='EXPORT', export_normals=True, export_texcoords=False)
    report[pid] = {'tris': tris, 'hero': pid in heroes}

open(done, 'w').write(json.dumps(report))
