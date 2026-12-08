# Blender refinement pass (run headless by scripts/models.mjs):
#   blender -b --factory-startup --python refine.py -- <in_dir> <out_dir> <hero_ids> <done_file> <stl_dir> <ownership_json>
# For every raw part .glb (plus its <id>.holes.json written by the exporter):
#   1. weld the exporter's split vertices,
#   2. cut the drilled holes (M3 clearance holes for screws, 4 mm holes for heat-set inserts) out of the printed bodies,
#   3. bevel printed edges (0.4 mm on hero parts, 0.25 mm on the other printed parts), smooth-shade, weight the normals,
#   4. write the .glb (with an ownership notice) and a binary .stl for printing.
# Geometry, origin and units stay as exported (millimetres), so the part lands exactly where the code model was.
import bpy, sys, os, math, json
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
in_dir, out_dir, heroes, done, stl_dir, own_path = argv[0], argv[1], set(filter(None, argv[2].split(','))), argv[3], argv[4], argv[5]
os.makedirs(out_dir, exist_ok=True); os.makedirs(stl_dir, exist_ok=True)
own = json.load(open(own_path))
notice = f"{own['owner']}. {own['notice']}"
PRINTED = ('petg', 'petgRed', 'pla', 'plaGray', 'orange')   # material keys of printed plastic (src/engine/materials.js)
report = {}


def mat_key(o):
    m = o.active_material.name if o.active_material else ''
    return m.split('.')[0]


def select_only(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


def cutter_for(h):
    """A cylinder for one hole, in Blender's Z-up world (glTF is Y-up: (x, y, z) becomes (x, -z, y))."""
    z = lambda v: Vector((v[0], -v[2], v[1]))
    p, a = z(h['p']), z(h['a']).normalized()
    centre = p + a * ((h['above'] - h['below']) / 2)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=h['d'] / 2, depth=h['below'] + h['above'], location=centre)
    c = bpy.context.active_object
    c.rotation_mode = 'QUATERNION'
    c.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(a)
    return c


def process(name):
    pid = name[:-4]
    holes_file = os.path.join(in_dir, pid + '.holes.json')
    holes = json.load(open(holes_file)) if os.path.exists(holes_file) else []
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(in_dir, name))
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    # World == local from here on, so the cutters line up with the meshes.
    select_only(meshes)
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    printed = [o for o in meshes if mat_key(o) in PRINTED]
    for o in meshes:
        select_only([o])
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.remove_doubles(threshold=0.01)          # exporter splits vertices per face; weld them so bevels and normals see edges
        bpy.ops.object.mode_set(mode='OBJECT')

    cut = 0
    if holes and printed:
        for o in printed:
            lo = Vector(o.bound_box[0]); hi = Vector(o.bound_box[6])
            z = lambda v: Vector((v[0], -v[2], v[1]))            # glTF Y-up to Blender Z-up
            mine = [h for h in holes if all(lo[i] - 1 <= z(h['p'])[i] <= hi[i] + 1 for i in range(3))]
            if not mine: continue
            cutters = [cutter_for(h) for h in mine]
            select_only(cutters)
            if len(cutters) > 1: bpy.ops.object.join()
            tool = bpy.context.active_object
            before = len(o.data.polygons)
            select_only([o])
            bm = o.modifiers.new('holes', 'BOOLEAN')
            bm.operation = 'DIFFERENCE'; bm.solver = 'EXACT'; bm.object = tool; bm.use_self = True
            try:
                bpy.ops.object.modifier_apply(modifier=bm.name)
                if len(o.data.polygons) != before: cut += len(mine)
            except RuntimeError as e:
                print(f'{pid}: boolean failed on {o.name}: {e}')
            bpy.data.objects.remove(tool, do_unlink=True)

    tris = 0
    for o in meshes:
        if o.name not in bpy.data.objects: continue
        select_only([o])
        if mat_key(o) in PRINTED:
            hero = pid in heroes
            bev = o.modifiers.new('bevel', 'BEVEL')
            bev.width = 0.4 if hero else 0.25; bev.segments = 2 if hero else 1
            bev.limit_method = 'ANGLE'; bev.angle_limit = math.radians(50); bev.harden_normals = True
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
        wn = o.modifiers.new('weighted', 'WEIGHTED_NORMAL'); wn.keep_sharp = True
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)

    if not os.path.exists(os.path.join(in_dir, pid + '.stlonly')):   # moving parts keep their code model on the site
        bpy.ops.export_scene.gltf(filepath=os.path.join(out_dir, name), export_format='GLB', export_yup=True,
                                  export_apply=True, export_materials='EXPORT', export_normals=True, export_texcoords=False,
                                  export_copyright=notice)

    # STL for printing: the printed plastic only when the part has any (no screw heads or inserts), else the whole part.
    live = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    keep = [o for o in live if mat_key(o) in PRINTED] or live
    select_only(keep)
    stl_path = os.path.join(stl_dir, pid + '.stl')
    bpy.ops.wm.stl_export(filepath=stl_path, export_selected_objects=True, apply_modifiers=True, global_scale=1.0)
    with open(stl_path, 'r+b') as f:                          # binary STL: the first 80 bytes are a free-text header
        f.write(f"{own['owner']} | {pid} | {own['notice']}".encode('ascii', 'replace')[:80].ljust(80, b' '))
    report[pid] = {'tris': tris, 'hero': pid in heroes, 'holes': cut, 'stl': len(keep), 'stlOnly': os.path.exists(os.path.join(in_dir, pid + '.stlonly'))}

import traceback
for name in sorted(f for f in os.listdir(in_dir) if f.endswith('.glb')):
    try:
        process(name)
    except Exception:                                         # one bad part must not stop the rest; models.mjs reports it
        report[name[:-4]] = {'error': traceback.format_exc()[-600:], 'tris': 0, 'hero': False, 'holes': 0, 'stl': 0, 'stlOnly': True}
        with open(os.path.join(stl_dir, '_blender-errors.txt'), 'a') as ef:
            ef.write(name + '\n' + traceback.format_exc() + '\n')

with open(os.path.join(stl_dir, 'OWNERSHIP.txt'), 'w') as f:
    f.write(f"{notice}\nContact: {own['contact']}\n\nOne STL per part, in the part's own coordinates (each part sits at its own origin, not in its assembly position).\n"
            "Printed parts hold only the printed plastic, with their screw and insert holes cut. Bought parts hold the whole model.\n"
            "Generated by `npm run models`; do not edit by hand.\n")
open(done, 'w').write(json.dumps(report))
