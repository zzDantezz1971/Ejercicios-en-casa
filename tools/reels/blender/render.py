# Renderitza en Fit (fit.glb + cam.json de exporta.cjs) amb Blender Cycles: llum d'estudi, vores de llum blava i lila,
# ombra suau a terra i fons transparent. Ús: python render.py <carpeta> [mostres] [amplada]
import bpy, json, math, sys, os
from mathutils import Vector

d = sys.argv[1]; samples = int(sys.argv[2]) if len(sys.argv) > 2 else 96; W = int(sys.argv[3]) if len(sys.argv) > 3 else 900
cam = json.load(open(os.path.join(d, 'cam.json')))
KEY = float(os.environ.get('KEY', '1')); RIM = float(os.environ.get('RIM', '1'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(d, 'fit.glb'))
S = 0.01
conv = lambda v: Vector((v[0] * S, -v[2] * S, v[1] * S))
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in objs:
    o.scale = (S, S, S); o.location = o.location * S
    for p in o.data.polygons: p.use_smooth = True
bpy.context.view_layer.update()
pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
zmin = min(p.z for p in pts); cx = sum(p.x for p in pts) / len(pts); cy = sum(p.y for p in pts) / len(pts)

# materials: es manté el color; pell amb subsuperfície, roba mat amb una mica de brillantor, metalls que reflecteixen
def lum(c): return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
for m in bpy.data.materials:
    m.surface_render_method = 'DITHERED'
    if not m.use_nodes: continue
    b = m.node_tree.nodes.get('Principled BSDF')
    if not b: continue
    if b.inputs['Alpha'].default_value > 0.9: b.inputs['Alpha'].default_value = 1.0
    col = b.inputs['Base Color'].default_value; met = b.inputs['Metallic'].default_value
    r, g, bl = col[0], col[1], col[2]
    skin = r > g > bl and r > 0.35 and (r - bl) > 0.25 and met < 0.5
    if met > 0.5:
        b.inputs['Roughness'].default_value = 0.22
    elif skin:
        b.inputs['Roughness'].default_value = 0.42
        b.inputs['Subsurface Weight'].default_value = 0.12
        b.inputs['Subsurface Radius'].default_value = (1.0, 0.35, 0.2)
        b.inputs['Subsurface Scale'].default_value = 0.02
    elif lum(col) < 0.03:  # ulleres i negres: brillants
        b.inputs['Roughness'].default_value = 0.12; b.inputs['Coat Weight'].default_value = 1.0
    else:
        b.inputs['Roughness'].default_value = 0.55
        b.inputs['Sheen Weight'].default_value = 0.35
        b.inputs['Coat Weight'].default_value = 0.08

scene = bpy.context.scene
# càmera com la de l'app
c = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', c); scene.collection.objects.link(co); scene.camera = co
co.location = conv(cam['pos']); tgt = conv(cam['target'])
co.rotation_euler = (tgt - co.location).to_track_quat('-Z', 'Y').to_euler()
c.sensor_fit = 'VERTICAL'; c.angle_y = math.radians(cam['fov'])
scene.render.resolution_x = W; scene.render.resolution_y = round(W / cam['aspect'])
c.clip_start = 0.1; c.clip_end = 100

# terra que només rep l'ombra
bpy.ops.mesh.primitive_plane_add(size=30, location=(cx, cy, zmin)); fl = bpy.context.object; fl.is_shadow_catcher = True

def area(name, loc, energy, color, size, look=None):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = energy; l.color = color; l.size = size; l.shape = 'DISK'
    o = bpy.data.objects.new(name, l); scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = ((look or Vector((cx, cy, zmin + 1.0))) - o.location).to_track_quat('-Z', 'Y').to_euler()
camdir = (co.location - Vector((cx, cy, co.location.z))).normalized(); side = camdir.cross(Vector((0, 0, 1))).normalized()
mid = Vector((cx, cy, zmin + 1.0))
area('key', mid + camdir * 3 - side * 2.2 + Vector((0, 0, 2.2)), KEY * 260, (1, 0.96, 0.9), 2.5)
area('fill', mid + camdir * 3.5 + side * 2.5 + Vector((0, 0, 0.6)), KEY * 70, (0.85, 0.9, 1), 3)
area('rimB', mid - camdir * 2.5 + side * 2.0 + Vector((0, 0, 1.2)), RIM * 520, (0.35, 0.55, 1), 1.2)
area('rimL', mid - camdir * 2.5 - side * 2.0 + Vector((0, 0, 1.0)), RIM * 420, (0.7, 0.4, 1), 1.2)
area('top', mid + Vector((0, 0, 3.5)), KEY * 90, (1, 1, 1), 2)

w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.07, 0.16, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6

scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = os.environ.get('LOOK', 'AgX - Punchy')
scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = os.path.join(d, 'fit.png')
bpy.ops.render.render(write_still=True)
print('OK', scene.render.filepath)
