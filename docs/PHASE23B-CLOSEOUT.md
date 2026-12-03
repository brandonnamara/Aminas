# Phase 23B — Engineering closeout

Branch `p23b-device-feedback-01`. Production `main` is untouched at `0fc9e368`. The testing address stays
https://aminas-testing.vercel.app. No new artwork, gameplay content, balance change or system was added. Phase 24 has
not started.

Everything below is automated (Chromium on a computer). **Nothing here was tested on an iPhone or in Safari.**

## 1. Habitats in the second row of the catalogue screenshot

**Finding: the row-2 pictures in the 23B "after" screenshot were a defect, not the approved models.** The Aerie, Forge
and Starwell habitat pictures there were the old 2D drawings (the same as the "before" picture):
* Catalogue pictures that took longer than 8 s to render fell back to the 2D drawing.
* The screenshot was taken with software rendering at 2×, where the second batch of pictures took longer than that.
* A slow or busy phone could hit the same fallback.

**Fixed.**
* A picture now waits for its 3D model for as long as the 3D island is drawing.
* The 2D drawing stands in only if the 3D island stops (another screen or a lost graphics context).
* If a browser will not copy the 3D canvas (a Safari risk that cannot be checked here), the picture is read back from
  the drawing buffer instead of coming out empty.
* New checks:
  * `browser-buildmodels23b` part 3: on the slow 2× screen, all 9 habitat pictures are 3D and none fell back.
  * `browser-moveres23b`: the read-back path gives a painted picture.

**The models themselves are the intended ones.**
* Eight of the nine habitats use the voxel habitat set (`B.habitat` in `src/3d/voxbuild.js`). It is one cottage plan "so
  they read as a set", each with its own roof, walls and silhouette feature:
  * Grove: a tree
  * Tidepool: a water tower
  * Burrow: a turf mound
  * Sunbeam: a light tower
  * Moonlit: a crooked spire
  * Aerie: a windmill
  * Forge: a forge chimney and anvil
  * Starwell: star shards
* The Ember (Fire) habitat is the imported Tripo model (Phase 14).
* Rendered side by side, the Aerie, Forge and Starwell habitats are distinct cottages.

**No approved replacement asset was overlooked.**
* Phase 14 and 15 recorded exactly three approved Tripo building models: Hatchery (`voxel_fortress`), Farm
  (`voxel_farm_house`) and Fire habitat (`stylized_character`, figure removed). All three are in use.
* The other exported Tripo models are creatures, characters or uncertain, and none was approved as a habitat.
* The project files do contain one **habitat concept sheet**, `B2574944-143E-4651-BAFA-754CC6092B20.png`: twelve
  floating-island habitats (Fire, Water, Nature, Electric, Earth, Plant, Metal, Light, Shadow, Cosmic, Legendary,
  Mythic). It is 2D concept art, not a 3D asset. No document records it as approved, and building it would be new
  artwork. **It is your decision whether that sheet should become the habitats' direction in a later phase.**

## 2. Touch targets

**Not done in 23B.** The 23B brief I worked from did not include the touch-target changes, so the 23B report rightly
had no results. They are done now.

Measured with `tools/p23a-ui-audit.js`:
* Four iPhone landscape sizes, 12 screens each.
* Effective tap areas from the game's 21A touch system: a near-miss goes to the nearest control, and purchases need a
  direct hit.
* Data: `docs/audit23b/ui-audit-before.json` and `ui-audit-after.json`. Screenshots: `docs/audit23b/ui/`.

| | Before | After |
|---|---|---|
| Tap areas measured | 483 | 467 |
| Under 44 px | 96 | 33 |
| Under 32 px | 7 | 1 |
| Sideways scrolling, controls in unsafe strips, controls off-screen | 0, 0, 0 | 0, 0, 0 |

Changes, all in `src/ui-touch23b.css` (sizes only; no control moved, renamed or changed behaviour):

| Control | Before | After |
|---|---|---|
| Creature details: Hop, Attack, Ouch, Cheer, Special (the 5 under 32 px were Ouch and Special) | 27–37 px tall | 44 px |
| Settings switch rows, including "3D voxel island" (32 px on the 13 mini) | 32–43 px | 44 px |
| Collection: All / Befriended / Missing, No. / Level / Element / A–Z | 37–42 px | 44 × 44 px |
| Collection element chips (All, Light, Dark …) | "All" 40 px wide | 44 px wide |
| Amina picker arrows beside the island portrait | 37–40 px wide | 44 × 44 px |
| Forge: Craft (direct hit) | 41 px on the 13 mini | 44 px |

The 7 under 32 px before: Ouch at all four sizes, Special on the 13 mini, the "3D voxel island" switch on the 13 mini,
and one dungeon row on the Pro Max (below).

What is left (33 areas):
* **26 are within about one pixel of 44** ("43 × 44", "44 × 44" after rounding). These are the HUD Settings and Ask
  The Entity buttons on the SE and 13 mini, Zoom on the Pro Max, Leave the battle, one dungeon row, and Bag, Close and
  Milestones in the Collection. Their size comes from the rem scale. They are not crowded.
* **The other 7 are rows cut off by the edge of a scrolling list at the moment of measuring.** Scrolling shows each one
  whole, at 44 px or more:
  * dungeon rows (28 and 33 px visible; the rows themselves are 44 px since 21C);
  * the lower creature-details buttons;
  * the last Settings row.

  The one area still under 32 px is such a dungeon row on the Pro Max.

`tests/browser-touch23b.test.js` checks every changed control is at least 44 px on the iPhone SE size.

## 3. Optional adaptive-resolution setting

**Not done in 23B. Added now:** Settings → "Smoother camera movement" (with the note "on devices that need it, the
island is drawn slightly softer while it moves and sharp again when it stops").
* It is on by default.
* Turning it off keeps full resolution while moving.
* The choice is saved in `settings.moveRes`. The field is written only when the player changes it, so older saves
  load unchanged (save schema 6 as before).
* Switching it off during a movement restores full resolution at once.

## 4. Adaptive resolution: restore, flicker, resources, touch

`tests/browser-moveres23b.test.js` (software WebGL at 2×, 560 × 260; 15 checks):
* **After camera movement:**
  * One movement changes the resolution exactly twice (1120 → 784 → 1120 pixels wide).
  * After it stops, the island is at full selected resolution, with no change at all over the next 3 s.
  * After 12 more movements, the island is back at full resolution after every one.
* **After building placement:**
  * Dragging the ghost draws at 1.4×.
  * Dropping it returns to 2× with exactly two changes.
  * The building lands where the ghost was.
* **No resource growth over 13 movements:** geometries 121 → 121, textures 4 → 4, shader programs 24 → 24.
* **Touch coordinates:**
  * Probed at 1.4× and at 2× with the camera unchanged.
  * All 28 points of a 7 × 4 grid map to the same island position and reach the same control or building.
  * The 3D-model cover lookup the tap code uses agrees at all 28 points.
  * The test accepts a difference only on a model outline, since the cover mask is drawn at the current resolution.
* **Setting:** shown on by default; off keeps full resolution through a movement; on again works.

**One flicker case was found and fixed.** When frames are more than 160 ms apart, the island could return to full
resolution between two frames of the same movement (seen as 1120 → 784 → 1120 → 784 → 1120). The rest delay is now
three frame intervals on such a device (at most 2 s), and 160 ms otherwise.

## 5. WebKit and Safari findings

**No WebKit engine is available in this workspace.** Playwright's WebKit is not installed, and installing browsers is
excluded, so nothing ran in WebKit. These are findings from reading the code and from WebKit's published support, not
from tests:

| Area | Finding | Risk |
|---|---|---|
| WebGL | three.js r170 needs WebGL 2: iOS 15 or later. The 2D island and 2D creatures are the fallback without it | Low for an iPhone 14 (iOS 16+) |
| Lost graphics context | iOS drops WebGL contexts under memory pressure; handled since 16C (rebuild or 2D) | Known, handled; needs a long phone session to observe |
| Build Mode pictures (new in 23B) | They copy the 3D canvas within the same frame (`drawImage` of a WebGL canvas without `preserveDrawingBuffer`). Safari should allow this, but it is unverified | Medium until seen on the phone. If the copy is empty, the pixels are now read back instead (tested by simulation in Chromium) |
| CSS | `:has()` (iOS 15.4+) is used for decoration and one title-screen notice. `color-mix()` (iOS 16.2+) is one onboarding glow, with no effect when missing. `aspect-ratio`, `inset` and flex `gap` are fine on iOS 15+ | Low |
| Storage | Home Screen apps keep their own storage, separate from Safari. Script-written storage in Safari tabs can be cleared after 7 days unused. iOS can clear app data under storage pressure. Covered in game since 22A/22B (export guidance) | Platform limit |
| Service worker | Supported in Home Screen apps. Update timing on iOS (when the app checks) is unverified; the in-game "Restart to update" is the control | Needs the phone (checklist 32.1) |
| Audio | Web Audio starts after a first tap (already handled) | Low |
| Pointer and touch | Pointer Events on iOS 13+; the tap slop is coordinate-based and independent of the 3D resolution (section 4) | Low |
| Long Animation Frames | Used only by the measuring tools, never by the game | None |

**What only the phone can settle:**
* the Build Mode pictures and ghosts;
* updates of the installed app;
* context loss over a long session;
* panning smoothness with the setting on and off.

These are checklist section 32.

## 6. Regression and testing deployment

**Full regression on `2e7c696`:**
* 105 suites (the 103 of 23B plus `browser-moveres23b` and `browser-touch23b`), 3,744 passed, **1 failed**, about
  118 minutes, with nothing else running.
* Two earlier starts were cut off by workspace restarts and are not counted. Their partial logs were set aside.
* Log: `docs/audit23b/regression-closeout.log`.

**The failure:** `browser-polish16b`, "closing fades a copy for 150 ms with no ids or actions, then removes it". It is
a timing check:
* The faded copy of a closed panel is removed by a 160 ms timer.
* The test looks 300 ms later.
* In software rendering, a long island frame can hold the timer past that.

Run alone afterwards, it failed 1 time in 6 and passed 5. A debug run of the passing case showed the copy had no ids or
actions and was gone on time. That code was not touched in this phase. It passed in both clean 23B runs (2 and 3). The
check was **not** relaxed. It remains a known intermittent timing failure, and I have not shown whether this phase
made it more frequent. Treat it as **unresolved**.

**Deployed** to https://aminas-testing.vercel.app (same origin), build `7d0f813d9d9f` from `2e7c696`:
* All 210 files match the inventory.
* Developer paths return 404 and `noindex` is present.
* Offline is ready (core and lite), and the 3D island draws offline.
* No requests go to other sites and there are no errors (`docs/audit23b/live-check-closeout.json`).

**Update check** (persistent phone profile in headless Chromium, not Safari):
* The installed final 23B build (`6777d7701f3e`) updated with 6 files downloaded and 198 copied.
* The save was exactly as it was across Restart to update.
* The previous build was kept, and the closeout opens offline.
* Result: 6/6 (`docs/audit23b/update-closeout-live.txt`).

## 7. Second physical iPhone session

**Awaiting your results.** When you send them, they will be recorded exactly as given in `docs/IPHONE-FEEDBACK.md`
(session 02), kept separate from automated results, and any reproducible release-blocking defect will be fixed. The
form is `docs/IPHONE-FEEDBACK.md`, and the steps are checklist section 32 (updated for this closeout).

## 8. Phase 24 plan

`docs/PHASE24-PLAN.md`: plan only. Nothing in it has been implemented or deployed.
