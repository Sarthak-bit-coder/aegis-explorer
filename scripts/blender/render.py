# Renders one scene .glb to a transparent picture with a soft ground shadow (run headless by scripts/render.mjs):
#   blender -b --factory-startup --python render.py -- <in.glb> <out.png> <shot_json> <done_file>
# shot: { "dir": [x, y, z] camera direction (Blender Z-up), "lens": mm, "w": px, "h": px, "samples": n, "fill": 0..1 }
import bpy, sys, json, math, traceback
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

src, out, shot, done = sys.argv[sys.argv.index('--') + 1:]
shot = json.loads(shot)
# name -> roughness, metallic override. Colours come from the site's own materials.
LOOK = {'petg': (.42, 0), 'petgRed': (.4, 0), 'pla': (.5, 0), 'plaGray': (.5, 0), 'orange': (.45, 0), 'steel': (.25, 1), 'alu': (.35, 1), 'brass': (.3, 1), 'copper': (.3, 1)}


def area(name, loc, size, power, target):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = power; d.size = size
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (target - loc).to_track_quat('-Z', 'Y').to_euler()


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    sc = bpy.context.scene
    meshes = [o for o in sc.objects if o.type == 'MESH']
    # Millimetres to decimetres-ish: one empty parent scales the lot so light falloff is sane.
    root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
    for o in sc.objects:
        if o.parent is None and o is not root: o.parent = root
    root.scale = (.01,) * 3
    bpy.context.view_layer.update()
    for m in bpy.data.materials:
        b = m.node_tree and next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        k = m.name.split('.')[0]
        if b and k in LOOK: b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value = LOOK[k]
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    lo = Vector(min(p[i] for p in pts) for i in range(3)); hi = Vector(max(p[i] for p in pts) for i in range(3))
    mid, r = (lo + hi) / 2, (hi - lo).length / 2

    bpy.ops.mesh.primitive_plane_add(size=r * 40, location=(mid.x, mid.y, lo.z - .002 * r))
    floor = bpy.context.active_object; dark = shot.get('dark')
    if dark:
        fm = bpy.data.materials.new('floor'); fm.use_nodes = True
        fb = next(n for n in fm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        fb.inputs['Base Color'].default_value = (.012, .016, .026, 1); fb.inputs['Roughness'].default_value = .32
        floor.data.materials.append(fm)
    else: floor.is_shadow_catcher = True
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value = (.82, .88, 1, 1); bg.inputs[1].default_value = .55
    if dark: bg.inputs[0].default_value = (.010, .015, .028, 1); bg.inputs[1].default_value = 1
    e = r * r
    if dark:
        area('key', mid + Vector((-2.2, -.9, 2.2)) * r, 1.1 * r, 46 * e, mid)
        area('rim', mid + Vector((1.5, 2.3, 1.5)) * r, 1.4 * r, 90 * e, mid)
        area('rim2', mid + Vector((-2.2, 2.0, .9)) * r, 1.0 * r, 45 * e, mid)
        area('fill', mid + Vector((1.2, -2.8, .7)) * r, 2.6 * r, 9 * e, mid)
    else:
        area('key', mid + Vector((-1.6, -1.9, 2.6)) * r, 1.6 * r, 62 * e, mid)
        area('fill', mid + Vector((2.6, -1.2, 1.1)) * r, 2.4 * r, 18 * e, mid)
        area('rim', mid + Vector((.8, 2.6, 1.9)) * r, 1.2 * r, 46 * e, mid)

    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = shot['lens']; cam.data.clip_end = 1000
    sc.render.resolution_x, sc.render.resolution_y = shot['w'], shot['h']
    d = Vector(shot['dir']).normalized()
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    # Nearest distance at which every bounding corner is inside the frame, then centre what is seen.
    dist, centre = r * 8, mid.copy()
    for _ in range(40):
        cam.location = centre + d * dist
        bpy.context.view_layer.update()
        uv = [world_to_camera_view(sc, cam, p) for p in pts]
        u0, u1, v0, v1 = min(p.x for p in uv), max(p.x for p in uv), min(p.y for p in uv), max(p.y for p in uv)
        dist *= max(u1 - u0, v1 - v0) / min(shot['fill'], .95)
        frame = 36 / shot['lens'] * dist
        asp = shot['h'] / shot['w']
        centre += cam.matrix_world.to_3x3() @ Vector((((u0 + u1) / 2 - .5) * frame, ((v0 + v1) / 2 - .5) * frame * asp, 0))

    if shot['fill'] > .95: cam.location = centre + Vector((0, 0, shot.get('lift', 0) * r)) + d * dist * .95 / shot['fill']  # closer than the whole subject
    cam.data.shift_x = shot.get('shiftX', 0)  # leaves room for words beside the subject
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = shot['samples']; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
    sc.render.film_transparent = not dark
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.exposure = shot.get('exposure', 0)
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)


err = None
try: main()
except Exception: err = traceback.format_exc()
json.dump({'error': err}, open(done, 'w'))
