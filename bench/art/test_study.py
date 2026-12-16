"""Run inside Blender. Probe both the authoring scene and the shipped meshes."""

import json
import struct
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import study

out = Path("bench/frames/art").resolve()
models = Path("bench/public/models")
d = json.loads((out / "input.json").read_text())


def close(actual, expected):
    assert abs(actual - expected) < 0.0001, (actual, expected)


def hit(obj, pos, direction=(0, 0, -1)):
    ok, point, _, _ = obj.ray_cast(Vector(pos), Vector(direction))
    assert ok, (obj.name, pos)
    return point


def probe(editable):
    objects = bpy.context.scene.objects
    s, b, f = [objects[k] for k in ("WorkingScrew", "Bridge", "FixedScrew")]
    assert all(o.parent is None for o in (s, b, f))
    close(s.location.length + s.rotation_euler.to_matrix().to_quaternion().angle, 0)
    close((f.location - Vector((d["fixed"][0], -d["fixed"][1], 0))).length, 0)
    close((f.dimensions - s.dimensions).length, 0)
    close(len([o for o in objects if o.name.startswith("WorkingScrew")]), 1)
    close(s.dimensions.x, 2 * d["radius"])
    head = hit(s, (0, 0.4, 1)).z
    close(head, d["head"])
    close(s.dimensions.z - head, d["shaft"])
    # A generator of the thread cylinder meets successive crests one pitch apart.
    crests = sorted(
        {
            round(v.co.z, 5)
            for v in s.data.vertices
            if v.co.z < 0 and abs(v.co.x - 0.354) < 0.00001 and abs(v.co.y) < 0.00001
        }
    )
    assert len(crests) >= 3
    for a, bottom in zip(crests[1:], crests):
        close(a - bottom, d["pitch"])
    floor = hit(s, (0.65, 0, 1)).z
    close(floor, d["floor"])
    for side in (-1, 1):
        close(hit(s, (0, 0, 0.23), (0, side, 0)).y * side, d["slot"] / 2)
        close(hit(b, (0, 0, -0.2), (side, 0, 0)).x * side, d["hole"])
    assert not b.ray_cast((0, 0, 1), (0, 0, -1))[0]
    close(hit(b, (0.65, 0, 1)).z, d["surface"])
    close(hit(b, (1.05, 0, 1)).z, 0.08)
    assert (
        len(
            {
                m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value
                for o in objects
                if o.type == "MESH"
                for m in o.data.materials
            }
        )
        >= 5
    )
    for i in range(1, 4):
        jewel = objects[f"Ruby{i}"]
        wheel = objects[f"Wheel{i}"]
        for screw in (s, f):
            distance = (jewel.location - screw.location).xy.length
            assert distance > 1.27, (i, distance)
            assert distance > wheel.dimensions.x / 2 + d["hole"]
        # Continuous metal beyond the bevel of each countersink.
        for x, y in study.circle(0.282, 32):
            close(hit(b, (jewel.location.x + x, jewel.location.y + y, 1)).z, 0.08)
    measured = json.loads((out / "study.json").read_text())["measured"]
    for key in ("slot", "head", "floor", "hole", "radius"):
        close(measured[key], d[key])
    close(measured["seat"], d["surface"])
    close(measured["screwHeight"], s.dimensions.z)
    close(measured["edgeWidth"], d["tip"]["width"])
    close(measured["edgeThickness"], d["tip"]["thickness"])
    close(
        (
            Vector(measured["fixed"])
            - Vector((f.location.x, f.location.z, -f.location.y))
        ).length,
        0,
    )
    lo, hi = b.bound_box[0], b.bound_box[6]
    for xyz, point in zip(
        measured["bridgeBounds"], [(lo[0], lo[2], -hi[1]), (hi[0], hi[2], -lo[1])]
    ):
        close((Vector(xyz) - Vector(point)).length, 0)
    if editable:
        blade = objects["ReferenceBlade"]
        close((blade.location - Vector((0, 0, floor))).length, 0)
        close(blade.dimensions.x, d["tip"]["width"])
        close(blade.dimensions.y, d["tip"]["thickness"])
        assert blade.dimensions.y < d["slot"]
    else:
        assert "ReferenceBlade" not in objects
    before = [o.matrix_world.copy() for o in (f, b)]
    s.location.z += d["travel"]
    bpy.context.view_layer.update()
    close(s.matrix_world.translation.z, d["travel"])
    assert before == [o.matrix_world for o in (f, b)]


thread = study.helix(d["pitch"])
close(thread[study.STEPS][2] - thread[0][2], d["pitch"])
assert max(Vector(p).xy.length for p in thread) < d["hole"]
study.build(d, out)
bpy.ops.wm.open_mainfile(filepath=str(out / "study.blend"))
probe(True)
if "--publish" in sys.argv:
    import shutil

    for filename in ("study.json", "study.glb"):
        shutil.copyfile(out / filename, models / filename)
for folder in (out, models):
    meta = json.loads((folder / "study.json").read_text())
    assert meta["units"] == "mm" and meta["up"] == "Y"
    binary = (folder / "study.glb").read_bytes()
    size = struct.unpack_from("<I", binary, 12)[0]
    gltf = json.loads(binary[20 : 20 + size])
    nodes = {node["name"]: node for node in gltf["nodes"]}
    assert len(nodes) == len(gltf["nodes"])
    assert (
        "rotation" not in nodes["WorkingScrew"]
        and "translation" not in nodes["WorkingScrew"]
    )
    fixed = Vector(nodes["FixedScrew"]["translation"]) * 1000
    close((fixed - Vector(meta["measured"]["fixed"])).length, 0)
    assert meta["dimensions"] == d
    assert meta["measured"] == json.loads((out / "study.json").read_text())["measured"]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str((folder / "study.glb").resolve()))
    for obj in bpy.context.scene.objects:
        obj.location *= 1000
        for v in obj.data.vertices:
            v.co *= 1000
        obj.data.update()
    bpy.context.view_layer.update()
    probe(False)
print("PASS editable scene, regenerated and published metre GLBs and registration")
