"""Original train bridge study. Construct in millimetres, Z up."""

import json
from math import cos, sin, tau, pi
import bpy
from mathutils import Vector

STEPS = 64


def helix(pitch):
    return [
        (
            0.354 * cos(tau * i / STEPS),
            0.354 * sin(tau * i / STEPS),
            -0.89 + pitch * i / STEPS,
        )
        for i in range(int(0.80 * STEPS / pitch) + 1)
    ]


def finish(name, color, rough, metal=0.75):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.roughness = rough
    m.metallic = metal
    inputs = m.node_tree.nodes["Principled BSDF"].inputs
    inputs["Base Color"].default_value = m.diffuse_color
    inputs["Roughness"].default_value = rough
    inputs["Metallic"].default_value = metal
    return m


def active(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def apply(o, mod):
    active(o)
    bpy.ops.object.modifier_apply(modifier=mod.name)


def soften(o, r):
    mod = o.modifiers.new("Edge break", "BEVEL")
    mod.width = r
    mod.segments = 3
    mod.use_clamp_overlap = False
    apply(o, mod)
    for p in o.data.polygons:
        p.use_smooth = True
    apply(o, o.modifiers.new("Planes", "WEIGHTED_NORMAL"))
    return o


def mesh(name, points, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(points, [], faces)
    o = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(o)
    data.materials.append(mat)
    return o


def prism(name, outline, z0, z1, mat, scale=(1, 1)):
    n = len(outline)
    points = [(x, y, z0) for x, y in outline] + [
        (x * scale[0], y * scale[1], z1) for x, y in outline
    ]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return mesh(name, points, faces, mat)


def circle(r, n=96):
    return [(r * cos(tau * i / n), r * sin(tau * i / n)) for i in range(n)]


def disc(name, r, z0, z1, mat, xy=(0, 0)):
    o = prism(name, circle(r), z0, z1, mat)
    o.location.xy = xy
    return o


def subtract(o, cutter):
    mod = o.modifiers.new("Mill", "BOOLEAN")
    mod.object = cutter
    mod.operation = "DIFFERENCE"
    apply(o, mod)
    bpy.data.objects.remove(cutter, do_unlink=True)


def join(o, *parts):
    active(o)
    for p in parts:
        p.select_set(True)
    bpy.ops.object.join()
    return o


def screw(d, steel, shadow):
    o = disc("WorkingScrew", d["radius"], 0, d["head"], steel)
    half = d["slot"] / 2
    subtract(
        o,
        prism(
            "Slot",
            [(-1, -half), (1, -half), (1, half), (-1, half)],
            d["floor"],
            0.5,
            steel,
        ),
    )
    o.data.materials.append(shadow)
    for p in o.data.polygons:
        if (
            abs(p.center.y) <= half + 0.001
            and p.center.z >= d["floor"]
            and p.center.z < d["head"] - 0.001
        ):
            p.material_index = 1
    soften(o, 0.016)
    core = soften(disc("Arbor", 0.264, -d["shaft"], 0, steel), 0.025)
    points = []
    faces = []
    for x, y, z in helix(d["pitch"]):
        i = len(points)
        points.extend(
            [
                (x * 0.72, y * 0.72, z - 0.072),
                (x, y, z),
                (x * 0.72, y * 0.72, z + 0.072),
            ]
        )
        if i:
            for a in range(3):
                b = (a + 1) % 3
                faces.append((i - 3 + a, i + a, i + b, i - 3 + b))
    faces.extend([(0, 1, 2), (i + 2, i + 1, i)])
    ridge = mesh("Thread", points, faces, steel)
    return join(o, core, ridge)


def contour(footprint):
    pts = [Vector((x, -z)) for x, z in reversed(footprint)]
    curve = []
    for i in range(len(pts)):
        a, b, c, e = (pts[j % len(pts)] for j in range(i - 1, i + 3))
        for k in range(12):
            t = k / 12
            curve.append(
                (
                    2 * b
                    + (c - a) * t
                    + (2 * a - 5 * b + 4 * c - e) * t * t
                    + (-a + 3 * b - 3 * c + e) * t**3
                )
                / 2
            )
    return curve


def wheel(name, xy, r, z, teeth, gold):
    outline = []
    for i in range(teeth):
        for phase, radius in [(0, r - 0.075), (0.23, r), (0.52, r), (0.75, r - 0.075)]:
            a = tau * (i + phase) / teeth
            outline.append((radius * cos(a), radius * sin(a)))
    o = prism(name, outline, z, z + 0.062, gold)
    for i in range(5):
        sector = []
        for radius, steps in [(r - 0.17, range(17)), (0.19, reversed(range(17)))]:
            for j in steps:
                a = tau * i / 5 + 0.07 + (tau / 5 - 0.14) * j / 16
                sector.append((radius * cos(a), radius * sin(a)))
        subtract(o, prism("Window", sector, -1, 0, gold))
    soften(o, 0.009)
    o.location.xy = xy


def build(d, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 0.001
    scene.unit_settings.length_unit = "MILLIMETERS"
    steel = finish("Bright steel", (0.54, 0.63, 0.75), 0.285)
    shadow = finish("Cut steel", (0.045, 0.065, 0.09), 0.52)
    satin = finish("Satin nickel", (0.4, 0.395, 0.36), 0.425)
    gold = finish("Brass", (0.76, 0.40, 0.09), 0.31)
    ruby = finish("Corundum", (0.46, 0.009, 0.048), 0.2, 0.28)
    s = screw(d, steel, shadow)
    fixed = (d["fixed"][0], -d["fixed"][1])
    f = s.copy()
    f.data = s.data.copy()
    scene.collection.objects.link(f)
    f.name = "FixedScrew"
    f.location.xy = fixed
    f.rotation_euler.z = -0.58
    b = prism("Bridge", contour(d["footprint"]), -0.46, 0.08, satin)
    for xy in [(0, 0), fixed]:
        subtract(b, disc("Bore", d["hole"], -1, 0.3, satin, xy))
        subtract(b, disc("Seat", d["radius"] + 0.075, 0, 0.3, satin, xy))
    jewels = [(1.30, 0.22), (1.24, 1.14), (1.15, -0.675)]
    for i, xy in enumerate(jewels, 1):
        subtract(b, disc("Bearing", 0.192, -1, 0.3, satin, xy))
        subtract(b, disc("Sink", 0.244, 0.015, 0.3, satin, xy))
        soften(disc("Ruby" + str(i), 0.184, -0.43, 0.066, ruby, xy), 0.036)
        soften(disc("Pivot" + str(i), 0.057, 0.056, 0.083, steel, xy), 0.01)
        disc("Staff" + str(i), 0.09, -0.825, -0.42, steel, xy)
    b.data.materials.append(shadow)
    for p in b.data.polygons:
        if p.normal.z > 0.99 and p.center.z < 0.03:
            p.material_index = 1
    soften(b, 0.026)
    wheel("Wheel1", jewels[0], 0.76, -0.81, 42, gold)
    wheel("Wheel2", jewels[1], 0.8, -0.68, 44, gold)
    wheel("Wheel3", jewels[2], 0.80, -0.58, 44, gold)
    # Only the mechanism goes to glTF. Bake the mm to metre conversion once.
    for o in scene.objects:
        o.location *= 0.001
        for v in o.data.vertices:
            v.co *= 0.001
        o.data.update()
    bpy.ops.export_scene.gltf(
        filepath=str(out / "study.glb"), export_yup=True, export_format="GLB"
    )
    for o in scene.objects:
        o.location *= 1000
        for v in o.data.vertices:
            v.co *= 1000
        o.data.update()
    w, t = d["tip"]["width"] / 2, d["tip"]["thickness"] / 2
    rect = [(-w, -t), (w, -t), (w, t), (-w, t)]
    edge = finish("Bronze edge", (0.85, 0.35, 0.055), 0.34, 0.3)
    blade = prism("ReferenceBlade", rect, 0, 0.085, edge)
    blade.location.z = d["floor"]
    ghost = finish("Section", (0.9, 0.6, 0.22), 0.38, 0.2)
    ghost.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.2
    wedge = prism("Section", rect, 0.085, 0.945, ghost, (0.66, 3))
    wedge.parent = blade
    bpy.context.view_layer.update()

    # Measure the finished surfaces in runtime coordinates.
    def surface(obj, pos, axis=(0, 0, -1)):
        ok, p, _, _ = obj.ray_cast(pos, axis)
        assert ok
        return p

    lo, hi = b.bound_box[0], b.bound_box[6]
    measured = {
        "bridgeBounds": [[lo[0], lo[2], -hi[1]], [hi[0], hi[2], -lo[1]]],
        "screwHeight": s.dimensions.z,
        "edgeWidth": blade.dimensions.x,
        "edgeThickness": blade.dimensions.y,
        "radius": s.dimensions.x / 2,
        "head": surface(s, (0, 0.4, 1)).z,
        "floor": surface(s, (0, 0, 1)).z,
        "slot": 2 * surface(s, (0, 0, 0.23), (0, 1, 0)).y,
        "hole": surface(b, (0, 0, -0.2), (1, 0, 0)).x,
        "seat": surface(b, (0.65, 0, 1)).z,
        "fixed": [f.location.x, f.location.z, -f.location.y],
    }
    meta = {"units": "mm", "up": "Y", "dimensions": d, "measured": measured}
    (out / "study.json").write_text(json.dumps(meta, indent=2) + "\n")
    active(s)
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "study.blend"))
