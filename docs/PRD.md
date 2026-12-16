# Timecheck | Virtual watchmaking bench

**First experiment — remove and refit one ETA 6497-1 train bridge screw.**
Give a beginner enough control to learn why a tool fits, feel when it slips,
and try again without risking a real movement.

The operator chose this experiment and recoverable damage on 2026-12-16.
This revision proposes the details for review. The [direction log](direction.md)
records the decisions. The [chief handoff](#chief-handoff) explains how to start
alongside the existing database work.

## Who this is for

The first user watches restorations and wants to try watchmaking. Tools cost
money, fine motor control takes practice, and a first mistake can ruin a
movement. A video shows an expert's choices. At this bench the learner makes
them, sees the consequences and can repeat the operation at their own pace.

In a trial of The Bench, the operator could follow prompts while the game
picked the next part and put it away. The voiceover competed for attention
and reflections obscured the work from above. Timecheck should leave the
learner in charge of the tool and the parts, with a clear view of both.

## What the first session should feel like

The movement rests in a holder under diffuse bench light. The learner can see
the slot, choose a blade and turn it to match. A poor fit is visible before
the first turn. If the driver slips, a mark shows where it went. The learner
can inspect the mark, undo the slip, change the fit and try again.

Once the screw is free, it stays where it is until the learner picks it up.
They choose a place in the tray, inspect the empty hole, retrieve the same
screw and refit it. The satisfying moment is seeing it seat cleanly after a
deliberate correction. There is no clock, score or automatic next step.

## Required behaviour

| ID | Learner action | Observable result |
| --- | --- | --- |
| B1 | Inspect the work from overhead and at an angle. Zoom in and return to the tray. | The slot, blade edge, screw height and any damage remain readable. Moving the camera leaves the work undisturbed. |
| B2 | Choose a screwdriver, compare blade profiles and prepare the tip. | At least one poor fit and one good fit are visibly distinct. A simple dressing action changes the working tip and how it engages. A cosmetic tool swap alone fails this test. |
| B3 | Aim with the mouse, rotate the blade with the wheel and press the right button to engage. | Rotation while clear changes only blade orientation. Engagement gives visible feedback. A misaligned attempt preserves the error for the learner to correct. |
| B4 | Turn the wheel while engaged, stop partway, lift the tool and resume. | A clean turn changes screw angle and height together. Reversing reverses travel. Progress survives disengagement. The free screw remains at the hole. |
| B5 | Pick up the loose screw with tweezers and choose a spot in the tray. | A captive screw resists lifting. A loose screw moves with the tool and stays where released. The learner can retrieve it from either of at least two chosen positions. |
| B6 | Return the screw to the hole, engage the driver and tighten it. | A misplaced screw cannot tighten. A correctly placed screw can seat flush. After the driver lifts, the same screw is secure and the tray spot is empty. The learner can repeat immediately. |
| B7 | Attempt a turn with poor contact, inspect the consequence and undo it. | A reproducible slip loses engagement and leaves visible damage, such as a scratch on the bridge. Undo restores the state immediately before the slip, including earlier work. A clean retry succeeds. |

### Feedback and control

- Keep the geometry visible during mistakes. The blade slipping out and the
  mark it leaves should tell the story even with sound off. A short optional
  hint can explain what to inspect and why. Keep narration off by default.
- Let the learner ask for help or reset the exercise. Avoid mandatory prompts,
  numbered click targets, automatic sorting and automatic reassembly.
- Give the learner forgiving control over small targets. Assistance may steady
  a nearly aligned tool. It must preserve meaningful choices about blade fit,
  angle and placement. The same attempt should have a predictable result.
- Damage persists until undone or reset. There is no permanent loss, repair
  bill or forced restart. Undo must restore the actual mechanical state as
  well as the appearance of the part.

## Fidelity and sources

Use the [ETA 6497-1 technical communication, revision 13](https://portal.eta.ch/en/technicaldocuments/index/pdf/id/1631/#page=12).
Page 1 establishes the overall scale and views. Pages 3–4 identify parts.
Pages 12–13 show the train bridge (16 Var), its two screws (902 Var) and
the wheels beneath. Choose one screw and identify its location in the study.
Keep the adjacent screw and bridge visible as landmarks. Only the chosen
screw needs to operate.

Build an editable Blender study of the immediate work area. Prioritize the
silhouette of the blade in the slot, the seating surface, contact shadows and
readable highlights under magnification. Check the same view before and after
a slip. A polished surface that hides the slot from above fails the study.

For each consequential dimension or behaviour, record the source, revision
and page or label it as a modelling assumption. The assembly drawing alone
does not establish thread pitch, blade clearance or a damage threshold.
Use adjustable approximations where needed. Model original assets and link
to reference material. Keep unlicensed source artwork out of the repository.
This is practice for recognition and sequencing. It cannot teach real tool
pressure or certify repair skills.

## How we decide whether to continue

First run the complete exercise with the actual mouse controls and rendered
parts. A reviewer starting from a clean checkout should be able to do the
following from the run instructions alone.

1. Remove the screw, park it in a chosen location, recover it and seat it
   again without prompts. Repeat using another tray location.
2. Pause halfway out, move the camera and try to lift the captive screw.
   Confirm its progress is intact. Reverse a turn and continue.
3. Induce a slip after some successful turns. Inspect the damage overhead
   and obliquely. Undo, correct the fit and finish without resetting.
4. Try tightening off the hole. Verify that the working screw never
   disappears or duplicates, including after undo and reset. The adjacent
   screw stays in place.

Record the revision, run command, input device and results. Keep a short
capture of the clean cycle and the failed turn with recovery. Automated
checks should cover the state changes and exercise real input through the
viewer. A demonstration animation cannot establish that the controls work.

Then give the operator the bench for twenty cycles. Ask which actions still
require judgment, where the controls get in the way and whether they want
to keep going. Twenty cycles are a feel test, with no time target. If the
operator is following clicks or fighting the camera, revise this interaction
before expanding the movement.

## Chief handoff

1. **Start from the approved revision of this PRD.** The existing
   [database PRD](releases/v1-PRD.md) and [v1 brief](releases/v1.md)
   belong to `timecheck-wfn` on `release/v1`. That evaluation remains open.
   If the checkout is on that branch, read this PRD from the approved
   commit on `main`. Track the study separately, citing that commit and
   the operator's decisions. Preserve the database branch, evaluation
   evidence and release status.
2. **Start with the smallest playable task.** Use one grey bridge, a slotted
   screw and a driver to test B3, B4 and B7 together. Demonstrate a partial
   turn, a slip, undo and a successful retry using real input. This tells us
   whether the controls communicate contact before investing in finish work.
3. **Complete the round trip.** Add blade preparation, tweezers and tray
   placement. Test B1–B7 on one continuous bench. Bring the Blender study
   into the same interaction and check overhead readability again.
4. **Return with evidence.** Provide the runnable study, source notes,
   repeatable checks and the two captures for the operator's feel test.
   The operator decides whether to expand after trying it.

The suggested starting platform is a local desktop browser with a wheel
mouse and Blender-authored geometry. Reserve the wheel for tool rotation
while working and give zoom a separate gesture. The chief owns runtime,
input details, simulation method and test tooling. There is no dependency
on the catalogue build, a hosted service or a paid CAD subscription.

## Beyond the first screw

If the exercise holds up, the next question is whether the learner can lift
the bridge, organize the wheels and seat them again. Later possibilities
include on-demand explanations, synchronized exploded comparisons of two
movements and a shop simulation with customer jobs. Those decisions can wait
until the operator has tried the bench. This experiment covers one screw,
with the surrounding movement as context.
