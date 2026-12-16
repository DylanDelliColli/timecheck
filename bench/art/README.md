# Train bridge study

The learner handles the **left 902 Var** in the exploded view on page 12 of
[ETA CT 6497-1 FDE 482160 revision 13, 15 April 2025](https://portal.eta.ch/en/technicaldocuments/index/pdf/id/1631/#page=12).
Follow its guide line to the left end of 16 Var. The opposite fastener stays
in the upper right of our overhead view. The working slot starts horizontal.

* Page 1 gives movement views, 36.60 mm diameter and 4.50 mm height.
  The model is a local study and omits the rest of the movement.
* Pages 3–4 contain the parts list and its continuation. Page 3 identifies
  16 as the jewelled train wheel bridge and 902 as the screw for position 16.
* Pages 12–13 show the base assembly and order, with two screws over the
  bridge and wheels below. Three ruby bearings and brass wheels suggest this
  layering. The wheels are static landmarks with simplified teeth and staffs.

All meshes are original. The compact bridge outline, bearing layout, wheel
sizes, colours, finishes and all local dimensions are **modelling assumptions**.
The assembly views do not specify cutting clearances, engagement or damage.
This study does not simulate pressure, a meshing train or a tapped plate.

## Registration

Load `bench/public/models/study.glb` in metres, Y up. Convert to millimetres
once, including translations. Keep the named nodes' pivots. The working head
and helical shaft form one mesh with two materials. Rotate and lift
`WorkingScrew` around +Y from (0, 0, 0). The slot runs along X.
`FixedScrew` sits at (2.55, 0, −0.8), turned −0.58 radians.
`Bridge` has a through bore under each screw. Its recessed seat is at 0
(the mechanics surface), its deck at +0.08 and underside at −0.46.
Wheel geometry stays above −0.85. The 0.98 shaft extends into the holder
region. Allow clearance there. The tray has the region left of X = −2.15.

`study.json` uses millimetres. It includes the mechanics inputs (planar pairs
are X,Z) and measured values (triples are X,Y,Z, bounds are min and max).
The 0.90 radius head rises 0.32 from the seat. The slot is 0.22 across with
floor at 0.15. The edge is 1.46 × 0.14, leaving 0.04 each side when centred.
The 0.354 thread radius clears the 0.38 bore. Visible pitch is 0.32 and the
bench allows 0.64 travel. Adjust shared assumptions in `bench/mechanics.js`
and machining details in `study.py`. Check changed fits and update tests.

## Reproduce from the repository root

Use Node (tested with 22) and Blender 5.3.1 at
`/snap/blender/current/blender`. No add-ons or external artwork are required.

```sh
bash bench/art/check.sh
bash bench/art/render.sh
```

The first command builds under ignored `bench/frames/art/`, reopens
`study.blend` and imports both generated and committed GLBs. For intentional
asset updates, `bash bench/art/check.sh --publish` replaces the two local
files in `bench/public/models/` and checks them. In Blender one unit is
one mm, Z up. Select ReferenceBlade to move the cutting edge and its tapered
child together. The tool is omitted from the GLB for the procedural driver.

The second command also renders overhead and oblique clean/slip PNG pairs
in that output directory. Both show one full turn of lift. The clean blade
rests on the floor. The slipped blade is raised and offset to expose a
tapered score on the far land. The translucent upper blade, lighting, field
of view, scratch shape and offset are illustrative. These plates test
readability independently of browser input.
