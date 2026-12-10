# Studio renders of each part (run headless by scripts/renders.mjs):
#   blender -b --factory-startup --python part_renders.py -- <glb_dir> <stl_dir> <out_dir> <done_file> [id,id,...]
# One three-quarter Cycles image per part (JPEG, 640 x 480), on a light studio floor with a soft key, a cool fill, a rim and a gentle world light.
# A part's .glb is used when there is one (it carries the materials); otherwise its .stl is drawn in neutral grey.
import bpy, sys, os, math, json
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
glb_dir, stl_dir, out_dir, done = argv[0], argv[1], argv[2], argv[3]
only = set(filter(None, argv[4].split(','))) if len(argv) > 4 else None
os.makedirs(out_dir, exist_ok=True)

ids = {f[:-4] for f in os.listdir(glb_dir) if f.endswith('.glb')} | {f[:-4] for f in os.listdir(stl_dir) if f.endswith('.stl')}
if only: ids &= only
report = {}


def setup_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = 640, 480
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 90
    sc.view_settings.view_transform = 'Filmic' if 'Filmic' in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items.keys() else 'AgX'
    world = bpy.data.worlds.new('studio'); sc.world = world; world.use_nodes = True
    bg = world.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.50, 0.53, 0.58, 1); bg.inputs[1].default_value = 0.8
    return sc


def import_part(pid):
    glb = os.path.join(glb_dir, pid + '.glb'); stl = os.path.join(stl_dir, pid + '.stl')
    before = set(bpy.data.objects)
    if os.path.exists(glb): bpy.ops.import_scene.gltf(filepath=glb)
    else:
        bpy.ops.wm.stl_import(filepath=stl)
        for o in set(bpy.data.objects) - before:
            m = bpy.data.materials.new('clay'); m.use_nodes = True
            m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.72, 0.74, 0.78, 1)
            m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.55
            o.data.materials.append(m)
    return [o for o in set(bpy.data.objects) - before if o.type == 'MESH']


def bounds(objs):
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


def sun(name, rot_deg, strength, angle, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, 'SUN'); d.energy = strength; d.angle = math.radians(angle); d.color = color
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o)
    o.rotation_euler = [math.radians(a) for a in rot_deg]
    return o


for pid in sorted(ids):
    try:
        sc = setup_scene()
        objs = import_part(pid)
        if not objs: continue
        lo, hi = bounds(objs); c = (lo + hi) / 2; ext = hi - lo; diag = max(ext.length, 1e-3)
        floor_z = lo.z - 0.002 * diag
        bpy.ops.mesh.primitive_plane_add(size=diag * 14, location=(c.x, c.y, floor_z))
        fm = bpy.data.materials.new('floor'); fm.use_nodes = True
        fb = fm.node_tree.nodes['Principled BSDF']; fb.inputs['Base Color'].default_value = (0.42, 0.44, 0.48, 1); fb.inputs['Roughness'].default_value = 0.8
        bpy.context.active_object.data.materials.append(fm)
        sun('key', (48, 8, 32), 3.2, 8); sun('fill', (62, -6, -120), 1.1, 20, (0.75, 0.84, 1.0)); sun('rim', (70, 0, 190), 2.2, 6)
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); sc.camera = cam
        cam.data.lens = 55; cam.data.clip_start = diag * 0.01; cam.data.clip_end = diag * 60
        dist = diag * 2.0
        az, el = math.radians(-38), math.radians(24)
        cam.location = c + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * dist
        look = (c - cam.location).to_track_quat('-Z', 'Y'); cam.rotation_euler = look.to_euler()
        sc.render.filepath = os.path.join(out_dir, pid + '.jpg')
        bpy.ops.render.render(write_still=True)
        report[pid] = {'source': 'glb' if os.path.exists(os.path.join(glb_dir, pid + '.glb')) else 'stl'}
    except Exception as e:
        report[pid] = {'error': str(e)[:200]}

open(done, 'w').write(json.dumps(report))
