# Timecheck · Train bridge

Practise removing and refitting the **left screw on the bridge**. The other
screw stays fixed. The round dish to the left of the holder is the parts tray.

## Run locally

Use Node 22 (tested on 22.20.0), npm and a desktop WebGL 2 browser. From the
repository root run

```sh
npm --prefix bench ci
npm --prefix bench start
```

Open the printed loopback URL. Each start chooses an available port. Stop with
Ctrl+C. The installed app runs offline and keeps work only in this tab. A
reload starts over. If the bridge fails to open, check that
`bench/public/models/study.glb` is present and WebGL 2 is enabled, then reload. No Python or database setup is needed.

## Mouse controls

* Fine starts ready to use. Click Stock to compare its thicker edge. Try
  lowering it over the slot, then release and click Dress stock to thin it.
  The bars in the tool buttons show the two edge profiles.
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
* The screw stops rising after two revolutions. Select Tweezers and
  left-click the head. The tips close and spring back if it is still captive.
  Once it's free, move the mouse to carry it. No need to hold a button.
* Left-click again to put it down. The ring under the screw marks where
  the shaft will land. Gold lets you park it inside the tray or just beside
  the hole. Red means there isn't room there and you keep your grip.
  Turquoise returns it to the hole. Zoom out if the tray is out of view.
* Retrieve it by clicking the parked head. Return it over the hole, click
  when the ring turns turquoise, then select a fitting blade. Line it up
  again, hold right and wheel down to seat the screw. Release and repeat
  with another tray position.
* Undo, Escape, switching tools or leaving the window for another app
  during a lift returns the screw to its pickup point.
* Click Overhead or Oblique and − or + for inspection. Undo backs out one
  scratch, continuous engagement or completed move. It preserves blade
  angle, tool choice and dressing.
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
npm --prefix bench run capture
```

The browser test starts and stops its own loopback server. It uses Playwright
mouse and keyboard input in 1280 × 720, 1440 × 900 and 1680 × 945 Chromium with software WebGL available.
It reads a detached observation of the work and compares pixels in the PNGs
under `bench/frames/`. The browser test does not measure physical wheel feel.
Capture records two uninterrupted 1280 × 720 WebMs and stills under
`bench/frames/capture/`. Watch `cycle.webm` for removal, tray placement and
refit, then `recovery.webm` for a slip, inspection, undo and clean retry.
Playwright sends grouped wheel deltas for short recordings. Timing depends
on the renderer. Each run replaces the named recordings.

Three.js loads the original Blender study and renders the tools. Playwright drives Chromium and
pngjs reads screenshots. No runtime CDN or downloaded artwork is used.

## Twenty cycles with a physical mouse

Record `git rev-parse HEAD`, browser, mouse and wheel type, and the run
command above. Try twenty removal and refit cycles at your own pace. Vary
the tray position. Pause halfway, change view, try lifting, then reverse a
turn. Inspect and undo a slip. Try tightening beside the hole. Check that
you can recover the same screw each time and the other screw stays put.

Which actions still require judgment? Where do the controls or camera get
in the way? Would you keep going? This is a feel check for the operator.
The exercise cannot teach tool pressure or certify repair skills.

## Registration and assumptions

The [PRD](../docs/PRD.md) identifies the ETA 6497-1 technical communication
[revision 13](https://portal.eta.ch/en/technicaldocuments/index/pdf/id/1631/#page=12)
as the reference. See page 1 for context, pages 3–4 for the parts list and
pages 12–13 for train bridge 16 Var and the pair of 902 Var screws. Left and
right here describe the local study orientation. See the [editable study](art/README.md)
for the selected left screw, source pages, measured registration, Blender
generation, export and render commands. All dimensions, placements, materials and
behaviours below are modelling assumptions.

* `mechanics.js` owns dimensions in mm. Y points up. The working origin is
  the seat at (0, 0, 0), slot along X. The landmark sits at X 2.55, Z −0.8.
  The footprint is a closed spline through X,Z control points. The bridge
  seat is at 0, deck at 0.08, hole radius 0.38, head radius 0.9 and height
  0.32. The loader converts GLB metres to mm. The tests compare the shared
  dimensions with `public/models/study.json` and probe the loaded surfaces.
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
* Stock starts at 0.30 thick. Dressing brings it to 0.14 and persists until
  reset. The same thickness scales the 3D edge and determines slot contact.
* The holder plate at −0.85 has clearance holes under both shafts. The tray centre is X −4, Z 0,
  with inner radius 1.65 and floor −1.06. The whole head must fit within
  the tray. A click within the head radius grips a fully loose screw.
  The tweezers carry it upright with the shaft end 0.18 above the seated
  head level. A parked screw balances on its 0.98 shaft. This simplifies
  handling by omitting tipping, rolling and collisions.
* The shaft can re-enter within 0.24 of the hole centre. A miss out to
  0.65 rests on the bridge. Only a screw in the hole responds to the
  driver. Unsupported drops are ignored. Camera projection targets the top
  of the screw for pickup and the supporting plane for placement. The
  ring shows that plane even through the head. The 170 ms lift, drop and
  contact motions illustrate the change. Input takes effect immediately.
