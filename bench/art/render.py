"""Matched inspection plates. The blade is sectioned to reveal its edge."""

from pathlib import Path
import bpy
from mathutils import Vector

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 12
scene.cycles.use_denoising = True
scene.render.resolution_x = 960
scene.render.resolution_y = 700
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new("Tent")
scene.world.color = (0.32, 0.36, 0.42)
scene.view_settings.look = "AgX - Medium High Contrast"
out = Path(bpy.data.filepath).parent
target = Vector((1.15, 0.25, 0))


def aim(o, xyz):
    o.location = xyz
    o.rotation_euler = (target - o.location).to_track_quat("-Z", "Y").to_euler()


for pos, size, power in [
    ((-3, 2, 5), 5, 310),
    ((4, -4, 3), 3, 150),
    ((1, 4, 1), 2, 90),
]:
    bpy.ops.object.light_add(type="AREA")
    light = bpy.context.object
    light.data.energy = power
    light.data.shape = "RECTANGLE"
    light.data.size = size
    light.data.size_y = size * 0.45
    aim(light, pos)

bpy.ops.mesh.primitive_plane_add(size=50, location=(0, 0, -1))
mat = bpy.data.materials.new("Felt")
mat.diffuse_color = (0.015, 0.062, 0.056, 1)
mat.node_tree.nodes["Principled BSDF"].inputs[
    "Base Color"
].default_value = mat.diffuse_color
bpy.context.object.data.materials.append(mat)
bpy.ops.object.camera_add()
cam = scene.camera = bpy.context.object
cam.data.type = "ORTHO"
cam.data.ortho_scale = 6.25
blade = scene.objects["ReferenceBlade"]
scene.objects["Section"].visible_shadow = False
s = scene.objects["WorkingScrew"]
s.location.z = 0.32
blade.location.z += 0.32
for view, offset in [("overhead", (0, 0, 8)), ("oblique", (2, -7, 5))]:
    aim(cam, target + Vector(offset))
    for state in ("clean", "slip"):
        slip = state == "slip"
        blade.location.xy = (0.55, -0.62) if slip else (0, 0)
        blade.location.z = 0.76 if slip else 0.47
        blade.rotation_euler.z = -0.32 if slip else 0
        for i, (color, shift) in enumerate(
            [((0.96, 0.8, 0.52, 1), 0.019), ((0.023, 0.012, 0.006, 1), 0)]
        ):
            name = f"Score{i}"
            if name not in scene.objects:
                data = bpy.data.meshes.new(name)
                data.from_pydata(
                    [
                        (x + shift, y, 0.642 + i * 0.002)
                        for x, y in [
                            (0.12, 0.132),
                            (0.33, 0.24),
                            (0.55, 0.54),
                            (0.31, 0.35),
                            (0.11, 0.19),
                        ]
                    ],
                    [],
                    [(0, 1, 2, 3, 4)],
                )
                o = bpy.data.objects.new(name, data)
                scene.collection.objects.link(o)
                mat = bpy.data.materials.new(name)
                mat.diffuse_color = color
                mat.node_tree.nodes["Principled BSDF"].inputs[
                    "Base Color"
                ].default_value = color
                data.materials.append(mat)
            scene.objects[name].hide_render = not slip
        scene.render.filepath = str(out / f"{view}-{state}.png")
        bpy.ops.render.render(write_still=True)
