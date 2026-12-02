# Phase 23B — Physical iPhone Feedback 01

Branch `p23b-device-feedback-01` (from Phase 23A, `b1e40ff`). Production `main` (`0fc9e368`) is untouched. The Phase 16A
opening stays off. Save schema 6 and version 0.7.0-dev are unchanged, so an installed copy takes this as a normal update.

Physical results and automated results are kept apart below. **Nothing in this report was tested on an iPhone by me.**
The only physical-device results are yours, recorded in section 1 as you gave them.

## 1. Your physical iPhone session (verified physical-device results)

| | |
|---|---|
| Device | iPhone 14 |
| Session length | 10 minutes |
| Graphics quality | High |
| Smoothness | Occasional frame drops |
| Temperature | Normal |
| Battery | 98% at the end. The starting level was not recorded, so **no battery use is worked out from this** |
| Offline | Offline gameplay worked |
| Defect reported | Build Mode showed outdated models of the Hatchery, Berry Farm and habitats |

Still to verify on the phone: extended offline play, battery use over a session with a recorded start level, long-session
temperature, and the installed app updating itself (now to 23B). See checklist section 32.

## 2. Build Mode showed retired designs: root cause

The island has drawn the approved models since Phase 14: the three imported Tripo models (Old Hatchery, Berry Farm,
Ember/Fire habitat), each with a full, a lite and a Battery-saver file, and the voxel models for every other building.
Build Mode never followed. Three of its views called the **2D drawing** of a building (`IA.building`, the art made
for the 2D island before the 3D island existed):

| View | Before 23B | Code |
|---|---|---|
| Catalogue pictures (Build → Production / Habitats / Decor) | 2D drawing | `UI.thumb` in `src/ui-world.js` |
| Building panel picture, Storage list, Starlight decor swatches | 2D drawing | `UI.thumb` (same function) |
| Placement and movement ghost | 2D drawing laid over the 3D scene; the building being moved was hidden from the 3D scene, so only the old drawing showed | `UI.renderGhost` in `src/ui-world.js`, `V.sync` in `src/vox-island.js` |

The 2D drawings of the Hatchery (a square fortress with an egg), the Farm (a fenced crop field) and the habitats (a
coloured cottage per element) are older than the approved models, which is what you saw. Nothing was cached or stale:
the files on your phone were the right ones; Build Mode simply did not use them. The same old drawing appears for
all habitats because the 2D habitat is one cottage recoloured, while the island's voxel habitats are each their own
design (and the Fire habitat is the imported model).

A second, separate renderer had the same kind of gap: **Hide and Seek** drew every building from its voxel model, so
the Hatchery, Farm and Fire habitat appeared there in their pre-Tripo voxel form.

Other places checked and found consistent: the island itself (all tiers), upgrade states (voxel models change by
level, the imported models have one design), ruins and building sites (voxel, by design), the offline model choice
(`A.Offline.modelFile` is used by the island and now by every Build Mode view, because they share the loader). Not
in use at runtime and not shipped: `godot/assets/` (an old prototype) and `assets/library/` (the reference voxel
library); the release test now checks they stay out. The developer-only "living pixel" reference scene keeps a 2D
building on purpose (it is the 2D reference); it is switched off in release builds.

## 3. The fix

* **One model path.** Build Mode now asks the 3D island for the building's model: the imported model at the current
  quality tier (full on desktop High, lite on Balanced and on touch screens, saver in Battery saver, or the offline
  substitute), and the voxel model otherwise or while the imported model loads or if it fails. This is exactly the
  island's rule, in the same function (`modelFor` in `src/3d/island3d.js`).
* **Ghost.** A translucent copy of that model stands in the 3D scene on the footprint, red-tinted on a blocked spot. The
  footprint outline, the drag area and the move hint stay. On the 3D island the footprint fill is lighter, so the
  ghost under it reads clearly.
* **Pictures.** Catalogue and panel pictures are rendered from the same models with the island's own renderer, light,
  colour grade and tone mapping (a corner of the island canvas, just before an island frame that is then redrawn whole;
  no second WebGL context). They are cached per type, level and model file; a soft placeholder shows for the few frames
  that takes.
* **2D island.** With the 3D island off (or WebGL unavailable) Build Mode uses the 2D drawings, matching the 2D island.
* **Hide and Seek** loads the imported models before a round and draws genuine buildings and disguises from them,
  still sharing geometry and material so a disguise is indistinguishable from the real building. A model that fails or
  is slow keeps its voxel form for the whole round.

Unchanged: building identifiers, existing buildings, coordinates, rotation, collision, footprints, upgrade levels,
production, costs, timers and the save format. No artwork was created; no model file changed (the release test checks
the nine shipped files are byte-identical to the source).

Before and after (same game, same view; top: Phase 23A, bottom: Phase 23B), in `docs/audit23b/screens/`:
`before-after-catalogue-habitat.jpg`, `before-after-catalogue-production.jpg`, `before-after-move-hatchery-close.jpg`,
`before-after-move-farm-close.jpg`, `before-after-move-hab_fire-close.jpg`, `before-after-panel-hatchery.jpg`,
`before-after-panel-farm.jpg`, `before-after-panel-hab_fire.jpg`; full screens `after-move-*.jpg`, `after-island.jpg`.
These are automated captures (Chromium, software WebGL), not iPhone screenshots.

## 4. Building-model audit (every type in the catalogue)

Touch screen at High (light model files), automated. "Island" is what the island draws; "Picture" and "Ghost" are what
Build Mode now draws. Data: `docs/audit23b/building-audit-touch-high.json`.

| Building | Type | Category | Island model | Picture | Ghost |
|---|---|---|---|---|---|
| Sunlit Hollow | hollow | story | voxel | voxel | voxel |
| Tide Gate | tidegate | story | voxel | voxel | voxel |
| Moon Shrine | moonshrine | story | voxel | voxel | voxel |
| Old Hatchery | hatchery | story | imported (hatchery-lite.glb) | glb | glb |
| Reliquary Gate | reliquarygate | story | voxel | voxel | voxel |
| Old Forge | forge | story | voxel | voxel | voxel |
| Berry Farm | farm | production | imported (farm-lite.glb) | glb | glb |
| Glimmer Mine | mine | production | voxel | voxel | voxel |
| Grove Habitat | hab_nature | habitat | voxel | voxel | voxel |
| Tidepool Habitat | hab_water | habitat | voxel | voxel | voxel |
| Burrow Habitat | hab_earth | habitat | voxel | voxel | voxel |
| Ember Habitat | hab_fire | habitat | imported (hab_fire-lite.glb) | glb | glb |
| Sunbeam Habitat | hab_light | habitat | voxel | voxel | voxel |
| Moonlit Habitat | hab_dark | habitat | voxel | voxel | voxel |
| Aerie Habitat | hab_wind | habitat | voxel | voxel | voxel |
| Forge Habitat | hab_metal | habitat | voxel | voxel | voxel |
| Starwell Habitat | hab_resonance | habitat | voxel | voxel | voxel |
| Glow Lantern | lantern | decor | voxel | voxel | voxel |
| Flower Bed | flowerbed | decor | voxel | voxel | voxel |
| Mossy Bench | bench | decor | voxel | voxel | voxel |
| Kind Soul Statue | statue | decor | voxel | voxel | voxel |
| Sun Fountain | fountain | decor | voxel | voxel | voxel |
| Duskfall Lantern | festlantern | decor | voxel | voxel | voxel |
| Star-Lamp | sl_starlamp | decor | voxel | voxel | voxel |
| Amethyst Garden | sl_crystals | decor | voxel | voxel | voxel |
| Moonstone Bench | sl_moonbench | decor | voxel | voxel | voxel |
| Keepers’ Banner | sl_banner | decor | voxel | voxel | voxel |
| Lens Arch | sl_lensarch | decor | voxel | voxel | voxel |
| Little Orrery | sl_orrery | decor | voxel | voxel | voxel |

Per tier (desktop, automated): High uses `hatchery.glb`, `farm.glb`, `hab_fire.glb`; Balanced the `-lite` files;
Battery saver the `-saver` files; in each case the picture, the ghost and the island use the same file. Touch screens
use the `-lite` files at High and Balanced (as since Phase 22B). All nine files are in the release inventory, in the
full, lite and saver offline packs. They have not changed since Phase 22B, so an installed copy already holds them;
the 23B update delivers the changed code through the normal update.

## 5. Frame drops: what we can and cannot say

Your session reported occasional drops at High. I cannot measure your iPhone, so I measured where frames drop on the
computer used in 23A (real Chrome, Intel UHD graphics, 1536×730 at 1.25×, live testing address), and I do **not**
assume the phone drops for the same reasons. Long Animation Frames are main-thread frames over 50 ms.
Data: `docs/audit23b/drops-23a.json` (real Chrome, 23A) and `drops-software-23a-vs-23b.json`; helper `docs/audit23b/drops-helper.js`.

| Moment | Real Chrome, 23A: worst frame / long frames (total) | Software, 23A: long frames (total) | Software, 23B: long frames (total) |
|---|---|---|---|
| Model loading (3 models) | 432.9 ms / 4 (899 ms) | 10 (16964 ms) | 10 (20670 ms) |
| Battle entry | 399.6 ms / 2 (485 ms) | 2 (540 ms) | 4 (2808 ms) |
| Battle exit | 183.2 ms / 1 (181 ms) | 2 (1735 ms) | 1 (687 ms) |
| Build: open catalogue | 133.2 ms / 1 (132 ms) | 0 (0 ms) | 10 (2181 ms) |
| Build: pick up the Farm | 149.8 ms / 2 (220 ms) | 1 (63 ms) | 0 (0 ms) |
| Build: drag the ghost 60 steps | 66.7 ms / 1 (56 ms) | 6 (4963 ms) | 22 (15489 ms) |
| Panning 5 s | 66.6 ms / 0 (0 ms) | 3 (1994 ms) | 3 (1880 ms) |

The real-Chrome column is Phase 23A on the live address. I could not take the matching 23B row in real Chrome:
the browser connection was unavailable after deployment. The two software columns run both builds under identical
conditions on this workspace, where all graphics work is done by the processor, so they are 10–50× slower than any
real device and noisy (the battle code did not change, yet its row moved). Data:
`docs/audit23b/drops-software-23a-vs-23b.json`.

Reading:
* **Model loading** costs the largest single frames: parsing a building model (three.js GLTF parse) and building the
  island take 180–410 ms frames, once per model per session (and again after a quality change). On a phone these
  are longer.
* **Battle entry** has one long frame (about 400 ms) while the battle scene is built; leaving rebuilds the island
  (about 180 ms).
* **Build Mode** before 23B: selecting a building re-rendered the island (about 130 ms frame); dragging was smooth.
  After 23B, two Build Mode moments cost more, by design. **Opening the catalogue** renders each 3D picture once
  (cached afterwards). **Dragging the ghost** redraws the 3D island at each step, much as panning does; in 23A only
  the 2D drawing moved. To limit this:
  * The ghost is re-tinted in place when it crosses a blocked spot (no new model).
  * Ghost drags count as movement for the moving resolution (section 6).

  Whether the drag feels as smooth as panning on your iPhone is checklist 32 item 3.
* **Panning** has no long main-thread frames at all: it is GPU-bound (23A finding), which is what adaptive resolution
  addresses.

These are one-off costs at transitions, consistent with "occasional" drops; which of them you felt needs the phone
(checklist 32 asks where the drops happened).

## 6. Adaptive resolution while the camera moves

Approved in 23A's recommendations. On a device that cannot pan at the page's frame rate at full resolution, the island
is drawn at 70% of its resolution (about half the pixels) while the camera moves, and returns to full resolution 160 ms
after it stops. A device that pans smoothly never leaves full resolution. The verdict comes from the first ten panning
frames at full resolution (median over 20 ms on a 60 fps page, or 1.2 frames when the page gets fewer), and is measured
again when the page returns from the background, when the quality tier changes and after every 15 gestures at the lower
resolution. Battery saver and 1× screens are unchanged (already at 1×). An iPhone 14 at High draws at 2× (the tier cap),
so while panning it would draw at 1.4×. The 2D layer (buttons, creatures, text) is not affected.

Automated (Chromium, software WebGL, 560×260 at 2×, `browser-buildmodels23b` part 3):
* At rest the island draws at 2×.
* Panning is judged slow (median 650–1850 ms a frame in software), so it draws at 1.4× while moving and returns to
  2× when the camera stops.
* With a frame budget the device meets, it stays at 2× throughout.
* With the lever off it never changes.

Not measured: the gain on a real GPU or on the iPhone. In 23A, Battery Saver (1× and lighter models) panned at 51 fps
against 39–40 fps at High on the test laptop, which suggests the lever is worthwhile, but that is not a measurement
of this change.

## 7. Tests

New: `tests/release23b.test.js` (11 checks on the generated release: the nine model files, packs and hashes; no other
model file; the 23B code; schema; a saved Farm loads unchanged) and `tests/browser-buildmodels23b.test.js` in three parts
(every catalogue type: picture and ghost use the island's model and file; placed buildings; upgrade levels; catalogue
and panel; moving four buildings; per tier High / Balanced / Battery saver; the 2D fallback; a blocked and a free move
and Cancel keep id, type, level, state, place, rotation and production; Hide and Seek; adaptive resolution).

**Full regression.** The final run was clean:

| Run | Code | Result |
|---|---|---|
| 1 | `cb28a38` | 103 suites, 3,721 passed, **2 failed** |
| 2 | `a68cc84` | 103 suites, 3,723 passed, 0 failed (137 min) |
| 3 (final) | `7d8d536` | 103 suites, 3,723 passed, 0 failed (about 140 min) |

Run 3 was uninterrupted, with nothing else running and no edits during it. The 99 suites of 23A plus the four new
ones. Logs: `docs/audit23b/regression-run1.log`, `-run2.log`, `-run3.log`.

The two failures in run 1:

1. **`browser-memory23a` part 1 (test race).** It sampled the end of pass 1 while the model of a Farm built during
   that pass was still loading, so its voxel stand-in was counted. Geometries and textures went 201/4 → 202/6. Run
   alone it passed (202/6 → 202/6). The test now waits for building models to finish loading before that sample. The
   check itself is unchanged.
2. **`browser-hideseek12c`: "a short tap on the island still turns the Seeker".** A tap only counts if it lasts under
   350 ms. Under the full run's load, a frame between the press and the release can be longer than that. It passed
   alone, in run 2 and in run 3. No code was changed for it.

   Hide and Seek now draws the full-detail imported models on a desktop at High, so its frames are heavier in
   software rendering, and this flake may be more likely there. Phones use the light models.

After run 2, measuring found that dragging the ghost redrew the island at each step. Two changes were made, and run 3
covers them:
* The ghost is re-tinted in place (no new model when crossing a blocked spot).
* Ghost drags drive the moving resolution.

## 8. Deployment

Deployed to **https://aminas-testing.vercel.app** (same project, same origin), build `6777d7701f3e` (channel test)
from `7d8d536`. Production `main` and any production deployment are untouched.

Live verification:
* All 209 files match the inventory's SHA-256 and size.
* Developer and private paths return 404.
* The `noindex, nofollow` header is present.
* Manifest, service worker, offline readiness (core and lite pack), the local three.js 3D island (online and offline)
  and the 2D fallback were checked.
* No external requests and no errors (`docs/audit23b/live-check.json`).

An earlier 23B deployment (`4f1289b79b6e`, from `cb28a38`) was live for a few hours; installs that took it update
to the final build normally.

Updates (Headless Chromium as a phone; not Safari, not an iPhone):
* **Local: the real 23A release updated to the final 23B release, 9/9.**
  * Only the 8 changed files were downloaded; 195 were copied.
  * The new version was prepared beside the working one.
  * After Restart to update, the save was exactly as it was.
  * There are no developer shortcuts.
  * It opens offline.
  * If the new copy is damaged, the kept 23A copy opens with the save.
  * File: `update-23a-to-23b-local.txt`.
* **Live: the persistent phone profile (installed earlier, with a save).**
  * First it went from 23A to the first 23B deployment. I ran the unchanged 23A script by mistake, so its id checks
    failed against the wrong expectations. What it observed was correct: 8 files downloaded, 195 copied, the save
    unchanged across Restart, and no errors. The note is in the file.
  * Then it went to the final build with a corrected script, 6/6: 2 files downloaded, 201 copied; the save unchanged;
    offline 3D works. File: `update-23a-to-23b-live.txt`.

## 9. Not done / needs you

* Phone checks in checklist section 32: Build Mode pictures and ghosts on the iPhone, where the frame drops happened,
  panning smoothness with the new moving resolution, a battery reading with a recorded starting level, a long session's
  temperature, extended offline play and the installed app's update to 23B.
* Phase 24 has not been started.
