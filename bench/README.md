# Timecheck · Train bridge

Practice turning the **left screw**. The second screw stays fixed. This first
study stops at a loose screw over its hole. It does not include pickup, storage
or tool preparation.

## Run locally

Use Node 22 (tested on 22.20.0), npm and a desktop WebGL 2 browser. From the
repository root run

```sh
npm --prefix bench ci
npm --prefix bench start
```

Open the printed loopback URL. Each start chooses an available port. Stop with
Ctrl+C. The installed app runs offline and keeps work only in this tab. A
reload starts over. No Python or database setup is needed.

## Mouse controls

* Move over the canvas to aim. In Oblique the small gold ring under the raised
  edge shows where it will land. Move away to inspect the metal.
* Roll the wheel with the blade raised to match the slot. Either end can lead.
* Hold the right button to lower and steady the blade. A turquoise edge sits
  in the slot. An orange-red edge rests on the head. Release to lift without
  turning if the fit looks wrong.
* While holding, wheel up (negative browser delta) to loosen counterclockwise,
  down to tighten. At either stop, reverse to come back. Release at any point
  and press again to resume. A slip kicks the blade out. Release, move back
  over the head and press again for another try.
* Click Overhead or Oblique and − or + for inspection. Undo backs out one
  scratch or one continuous engagement. It leaves the blade angle alone.
  Reset restores the starting work and tool and clears undo. Help opens a
  short reminder. Dismiss it with Escape or click outside.

Try a few clean clicks, lift, rotate across the slot and try a turn. Inspect
the scratch from both views. Undo, match the slot and finish loosening.

## Checks

Install Chromium for the pinned Playwright version once. A Linux host also
needs Chromium's usual system libraries. From the repository root run

```sh
(cd bench && npx playwright install chromium)
npm --prefix bench test
npm --prefix bench run test:e2e
```

The browser test starts and stops its own loopback server. It uses Playwright
mouse and keyboard input in 1280 × 720 Chromium with software WebGL available.
It reads a detached observation of the work and compares pixels in the PNGs
under `bench/frames/`. The browser test does not measure physical wheel feel.
Three.js supplies the renderer and geometry. Playwright drives Chromium and
pngjs reads screenshots. No runtime CDN or downloaded artwork is used.

## Registration and assumptions

The [PRD](../docs/PRD.md) identifies the ETA 6497-1 technical communication
[revision 13](https://portal.eta.ch/en/technicaldocuments/index/pdf/id/1631/#page=12)
as the reference. See page 1 for context, pages 3–4 for the parts list and
pages 12–13 for train bridge 16 Var and the pair of 902 Var screws. Left and
right here describe the local study orientation. This grey prototype uses
original placeholder shapes. All dimensions, placements, materials and
behaviours below are modelling assumptions.

* `mechanics.js` owns dimensions in mm. Y points up. The working origin is
  the seat at (0, 0, 0), slot along X. The landmark sits at X 2.55, Z −0.8.
  The footprint is a closed spline through X,Z control points. The bridge
  surface is at 0, hole radius 0.38, head radius 0.9 and height 0.32. A dark
  seat indicates the recess. The shaft rings suggest threads.
* Slot width 0.22, floor 0.15 above the seat. The tip spans 1.46 × 0.14.
  A centre within 0.10 can steady into place if the projected thickness
  fits, the edge spans 65–95% of the diameter and thickness fills at least
  half the gap. Outside the head, the tip centre misses. A bad turn on the
  head scores the nearby flat surface. The scratch is a fixed tapered shape
  with a bright lip, mirrored by quadrant. Identical strikes can overlap.
* Each 100 vertical pixels, three lines or one page gives 15°. Pitch is
  0.32 per revolution, travel 0.64 (choose a whole number of steps).
  `Bench` derives angle and lift from one count. `parts.js` creates local
  geometry, and `viewer.js` applies poses, including the tip pivot at the
  cutting edge. The translucent upper tool and colour changes aid inspection.
  No pressure, torque or real damage threshold is inferred.
