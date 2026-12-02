# Phase 23A — Full-game optimisation and release stability

Branch `p23a-full-optimisation`, from `803ece7` (Phase 22B). Production `main` is untouched at `0fc9e368`, nothing
was merged, and the Phase 16A opening stays off. The feature freeze held: no gameplay, balance, content, economy or
save-format change. **No iPhone was used.** Every figure comes from Node, Chromium (Playwright) with software WebGL on
localhost, or real Chrome on a ChromeOS computer with an Intel UHD Graphics (Comet Lake) GPU. None of it is Safari, and
none of it is an iPhone.

Baseline: the Phase 22B final regression, 95 suites, 3,638 passed, 0 failed (`78aad7a`).

## What changed in the game

Two changes, both to work the game did in the background:

| Change | Before | After |
|---|---|---|
| Island production refresh (every 15 s) | Recalculated production and redrew the island's building markers even while the page was hidden | Waits while the page is hidden. Production is worked out from time, so nothing is lost; one catch-up refresh when the page returns |
| Companion carousel (the bottom-left monster, every 0.5 s) | Could keep stepping while the page was hidden | Waits while the page is hidden |

Everything else this phase measured either already behaved well or would need visual changes that the brief rules
out without approval (sections 5 to 8). The offline architecture of 22A and 22B is unchanged.

## 1. Memory growth: root cause

The 22B report recorded the heap rising 11–14 MB over an extended offline session, unexplained. Heap snapshots
(Chrome DevTools Protocol, aggregated by constructor; `tools/p23a-heap.js`) and retainer paths
(`tools/p23a-retainers.js`) explain it. It has two parts, and neither is a leak in the game.

**1. Bounded caches filling once (about 20 MB).** The first battles load the 3D battle models, and visiting the islands
loads the island building models. Both are kept for reuse, one entry per species and one per building type, so their
size has a fixed ceiling. In the snapshots, typed-array buffers grew by about 20 MB in the first round, and island
geometries went from 44 to 193. After that neither grew again.

**2. The 22B test was holding memory itself.** In 22B's measurement, detached page elements rose with every Survival
session (2 → 38 → 69 → 105 → 138 over four sessions), and about 3,200 SVG rectangles were left behind per session.
The retainer paths ended at **"DevTools console" global handles**. Those were the ElementHandles Playwright returns
from `waitForSelector('#sv-next')`, which the test called after every wave and never released. Each handle kept a
Survival result card alive, and each card carries reward tiles drawn as pixel-art SVG, hence the rectangles. With
handle-free waits, detached elements stay at 6 for the whole session.

Also checked, all flat across the sessions: window and document listeners (53), interval timers (6), the save
(≈10 KB), WebGL contexts and canvases, audio (sound off in tests; the music timer stops when hidden), service-worker
messages (none during play), asset-pack loading (packs load once, at preparation).

## 2. Extended-session memory

| Session | Result |
|---|---|
| **100 Survival battles** with the island tour every 10 (heap study, `docs/audit23a/heap-100.json`) | After the first round the heap swings between 72 and 84 MB with **no trend**: +0.6 MB per round of ten battles, well inside the ±6 MB swing between samples. Detached elements 6, geometries 193, save 10 KB, all flat |
| **36 battles, played twice in one page** (`browser-memory23a` §1): a whole dungeon, Island Boss ×2, The Two Keys with its stage change ×2, Ascended rematches ×4, Survival waves, cosmetics, the shop, building, backgrounding ×3, all four islands | Pass 2 leaves everything where pass 1 left it: geometries 202 → 202 (counted after every island model is uploaded), textures 6 → 6, listeners and timers equal, detached 6 → 6, heap 77.8 → 78.0 MB (`docs/audit23a/memory-series.json`) |
| **100 battles** in four Survival runs (`browser-memory23a` §2) | From 25 to 100 battles: geometries, listeners, timers and detached elements level; heap +4.9 MB at the last sample, within the swing (47.9, 47.9, 44.1, 52.8 MB) |
| **Side modes**: four Hide & Seek rounds in 3D and four Island Defence tests (§4) | No canvases or WebGL contexts left behind, no context warnings, listeners and timers level, heap +1.1 MB |
| **Closing and reopening** five times (§5) | Memory returns to the first launch's level each time (32, then 28–29 MB); the save is intact every time |

Garbage collection was requested through DevTools before each sample, for measurement only. The game never forces one.

One finding needed care. Between the passes, island triangles doubled while the island's item list stayed the same.
The buildings placed at the end of pass 1 were still under construction and had finished by pass 2, and production
bubbles had appeared. The test now finishes construction and collects production before each end sample, so it
compares like with like.

## 3. Rendering, frame pacing and background work

**Work per state** (`tools/p23a-work.js`, software WebGL; the zeros are what matter):

| State | Frames/s | Draw calls/s |
|---|---|---|
| Title screen | 0 | 0 |
| Island at rest (after 20 s) | 0 | 0 |
| Island with a sheet open, Reduce Motion, or page hidden | 0 | 0 |
| Battle, page hidden | 0 | 0 |
| Battle waiting for the player | animates (idle creatures; capped at 30 fps in 3D) | — |

The island draws only when something changes. It stops its ambient tick for Reduce Motion, Battery Saver, a hidden
page, a covering sheet and slow devices. Battles stop entirely when hidden. Interval timers that keep firing while
hidden do no work (they check and return), except the two fixed above.

**Real GPU** (Chrome on Intel UHD Graphics, 1536×730 window, High; `docs/audit23a/gpu-22b.json`):

| Island | At rest | Panning | Draw calls | Triangles |
|---|---|---|---|---|
| Sunlit Sanctuary | 60 fps, 0 draws/s | 37 fps (slowest frames 50 ms) | 85 | 185,575 |
| Verdant Wilds | 60 fps | 44 fps | 83 | 151,754 |
| Obsidian Reach | 60 fps | 47 fps | 63 | 116,140 |
| Celestial Crown | 60 fps | 39 fps | 85 | 144,715 |

**Panning** is the one place frames are dropped on this hardware. No frame took longer than 50 ms on the main
thread (Long Animation Frame API), so it is not JavaScript, layout or style. It is GPU load: about 185,000 triangles at
1920×912. Battery Saver (lower resolution and lighter models) pans at 51 fps against 39 at High. The levers are
resolution and model detail. The game's automatic quality protection already steps down on devices that pan slowly.
Lowering them further would change how the islands look, which needs approval. **This is listed for iPhone testing**,
where the GPU and pixel count are different.

Shadows are redrawn only when the scene changes, not while panning. Off-screen animation (the Orrery Wheel, clouds,
motes) runs only on the ambient tick. Frustum culling, instancing (nature and detail are instanced meshes) and LOD
twins were already in place from earlier phases. Map dimensions, obstacles, collision and buildable areas are untouched.

## 4. Graphics-quality modes

On the same GPU and island (Sunlit, at rest):

| Mode | Canvas | Triangles | Draw calls | At rest |
|---|---|---|---|---|
| High | 1920×912 | 185,575 | 85 | 60 fps |
| Balanced | 1920×912 | 144,715 | 85 | 60 fps |
| Battery Saver | 1536×730 | 87,820 | 85 | 60 fps |

Panning: High 39.6 fps, Balanced 38.9, Battery Saver 51.3. Offline fallback for a missing detail pack (closest stored
model) and the offline quality guard are unchanged from 22B and still tested there. Manual selection is unchanged. No
large pack downloads without the player choosing it: a phone gets Standard detail only; High detail downloads only on
a computer set to High, or with "Keep every detail level offline".

## 5. Battles

Ordinary encounter on the real GPU: 60 fps on screen, the 3D scene at its 30 fps cap, 20 draw calls a frame,
13,396 triangles, loaded in 0.9 s. Guardians, Island Bosses, The Two Keys (both stages and the transition), Ascended
rematches, trials and Survival are exercised repeatedly in the memory tests with no growth. The boss encounters could
not be measured on the real GPU: the live address is a release build, and its test save had not unlocked them. Combat
formulas, warnings, guard priority, counters, difficulty, eligibility and rewards are unchanged.

## 6. Startup

Median of 5 runs, Chromium + SwiftShader as a phone on localhost (`docs/audit23a/startup.json`; compare the builds, not
real loading times):

| | 22B | 23A |
|---|---|---|
| First online launch → title | 251 ms | 246 ms |
| Cached online launch → title | 160 ms | 171 ms |
| Offline launch → title | 156 ms | 171 ms |
| Continue → 3D island ready | 787 ms | 763 ms |
| After 30 days away → title and island | 858 ms | 863 ms |
| Large save (300 Aminas, 27.5 KB): load / Continue → island | 2.0 / 666 ms | 1.5 / 709 ms |

No startup code changed, and nothing slow was found. A first measurement showed offline launches taking 2.4 s, but
that came from timing the launch straight after a running 3D island: the page's shutdown was being counted. Measured
from the same starting point, offline launch is as fast as a cached one. The title screen still appears only after the
game's systems have loaded.

## 7. Application size and minification

| Phone download (core + Standard detail) | Unminified (shipped) | Minified (trial) |
|---|---|---|
| Uncompressed (stored) | 6.78 MB | 5.67 MB (−16%) |
| gzip | 3.83 MB | 3.56 MB (−7%) |
| Brotli | 3.48 MB | 3.26 MB (−6%) |
| Time to title (median of 7) | 404 ms | 383 ms (within noise) |
| Script time at start | 19 ms | 18 ms |

terser 5.36 for JavaScript and lightningcss 1.28 for CSS, run on a copy of the exact release output.
**Not adopted.** Over the network it saves 0.22–0.27 MB, and startup doesn't measurably change. Adopting it would
mean shipping code that the 95 test suites do not run, and error reports from the iPhone would point at unreadable
code. As the brief allows, the unminified build is kept. There are no duplicate assets (every hash is unique); models
and portraits are already compressed formats; transfer compression is the host's (Vercel serves gzip and Brotli).

## 8. Saves

Each action writes the save once, plus its backup: about 20 KB in total, under 1 ms (`docs/audit23a/saves.json`).
That covers changing island, starting a dungeon, a battle turn, a win, finishing a dungeon, placing a building, buying
a cosmetic, equipping, and a daily reset. Idling writes nothing. Going to the background saves twice (once on hide,
once on page-hide), about 1 ms: a deliberate safety net, kept. No checkpoint was removed or delayed. Backup recovery
and newer-save protection are unchanged.

## 9. Offline caches

Unchanged from 22B and still tested there: the core and the device's pack per build; at most two builds kept (the
current one and the previous one, for recovery); others removed, and only the game's own caches; saves never touched.
Updates copy unchanged files from the working version instead of downloading them. Duplicate storage: each kept
build holds a complete copy (6.8 MB on a phone, 13.6 MB with two). A Cache Storage entry cannot be shared between
caches, and a fallback build that depends on another build's files would not be a safe fallback, so this is the price
of recovery and is kept.

## 10. Mobile UI

`tools/p23a-ui-audit.js`: landscape at four iPhone sizes, iPhone SE (667×375, no insets), 13 mini (812×375), 15
(852×393) and 15 Pro Max (932×430). The notch or Dynamic Island and the home indicator are simulated through the game's
own safe-area variables. 12 screens each: island HUD, building controls, dungeon list, endgame hub, collection,
creature details, equipment, cosmetic shop, settings, "Moving your save", battle HUD, dialogue.

- **No sideways scrolling** on any screen at any size.
- **No control in an unsafe strip** (notch side or home indicator). Cards that reach the bottom edge sit in scrolling
  lists and can be scrolled into view.
- **Tap sizes** (the effective areas from the 21A touch system, where a near-miss goes to the nearest control):
  of 483 areas, 96 are under 44 px where neighbours are close together, and 7 under 32 px. Those are the creature
  details' sound-preview buttons ("Ouch", "Special", 27–31 px tall), the "3D voxel island" toggle on the 13 mini
  (32 px), and one dungeon row on the Pro Max (28 px). Purchases, confirmations and resets still need a direct hit
  (21B).
- Screenshots: `docs/audit23a/ui/` (iPhone SE and 15 Pro Max).

No layout was changed: the remaining small targets are listed as release blockers (Medium) for a decision, since
enlarging them changes the interface.

## 11. Side modes

Hide & Seek and Island Defence repeated in one page (`browser-memory23a` §4): each round's 3D scene is created and
disposed, no canvases or contexts accumulate, listeners and timers stay level. Survival covered above. Rules, rewards
and achievements unchanged.

## 12. Release build

`node tools/build-release.js` is unchanged. `release23a` checks the exact output:
- two builds of the same source are identical (build `f1b86b64918d` at the 23A code commit);
- every file matches its hash, and the validator passes;
- schema 6 and version `0.7.0-dev`, as in 22B; channel `test`;
- developer tools are off; no benchmark, prototype roster, tests, tools, docs or Vercel settings are included;
- the three.js MIT licence is present; the manifest and its icons are valid;
- the 23A background-work changes are present; the code is unminified;
- a 22B-format save loads without migration.

The 22A and 22B release and offline suites (exact output: manifest, service worker, hashes, packs, updates,
recovery, offline play) still run in the regression.

## 13. Testing deployment and installed-app update

**https://aminas-testing.vercel.app now serves Phase 23A**: build `f1b86b64918d`, channel test, made from a clean
checkout of `29f35ee` and validated. Same Vercel project (`aminas-testing`) and same address as 22B, so installed apps
and their saves carry over. No other project was touched, and `main` is untouched.

Checks before publishing:
- final regression clean (section 14);
- the real 22B release updated to the real 23A release on one origin, locally
  (`docs/audit23a/update-22b-to-23a-local.txt`, 9/9);
- 3 files downloaded (136 KB: `build-info.js`, `ui-v07.js`, `ui-world.js`), 200 copied from 22B;
- the save exactly as it was; no developer shortcuts (channel test, developer tools off, no developer scenarios);
- 22B kept; offline on 23A; with 23A's stored files damaged, the kept 22B opened with the save.

Checks after publishing:
- all 209 files match the build's hashes; no developer or private path is served;
- `sw.js` is never cached; `noindex` on every response.

**Installed-app update on the real address** (`docs/audit23a/update-22b-to-23a-live.txt`, 7/7). A phone-emulated
Chromium profile installed the live 22B build, prepared offline play and made a save before any 23A code existed.
Reopened after the deployment:
- it opened 22B from its offline copy (375 ms to the title);
- it found the update and prepared it in 2.8 s (3 files downloaded, 200 copied);
- **Restart to update** moved it to 23A in 3.1 s with the save exactly as it was, and 22B was kept;
- offline afterwards, 23A opened and drew the 3D island.

This is Chromium, not Safari: **your iPhone install is the real test** (checklist §31, step 1).

## 14. Regression

**Final: 99 suites, 3,680 passed, 0 failed, one uninterrupted run of 117 minutes on `29f35ee`.**
- The first final run had one failure in the new memory test: the geometry count depended on where the camera had
  been. The test now uploads every geometry before a sample, and the whole regression was run again.
- A second run was cut short by a workspace restart and is not counted.

Details: `docs/audit23a/regression.md`.

## 15b. Phase 22B against Phase 23A

Same hardware, browser and test save for each pair.

| | 22B | 23A |
|---|---|---|
| Phone download (raw / gzip) | 6.78 / 3.83 MB | 6.78 / 3.83 MB (unminified kept) |
| Stored for offline play (phone) | 6.9 MB | 6.9 MB |
| An update with the 23A changes: downloaded | — | 136 KB (3 files) |
| Cold / cached / offline launch → title (software) | 251 / 160 / 156 ms | 246 / 171 / 171 ms |
| Continue → 3D island (software) | 787 ms | 763 ms |
| Islands at rest, real GPU (four islands) | 60 fps, 0 draws/s | 60 fps, 0 draws/s (one sample caught Verdant's arrival redraw) |
| Island panning, real GPU (Sunlit / Verdant / Obsidian / Celestial) | 37 / 44 / 47 / 39 fps | 36 / 42 / 47 / 37 fps |
| Draw calls, triangles (Sunlit) | 85, 185,575 | 85, 185,575 |
| Island load, real GPU (Sunlit, first) | 1.5 s | 1.3 s |
| Ordinary battle, real GPU: load / on screen / 3D scene | 0.92 s / 60 fps / 30 fps cap | 0.85 s / 60 fps / 30 fps cap |
| Battle draw calls/s, triangles | 604, 13,396 | 597, 13,396 |
| Background work while hidden (island) | production refresh every 15 s | none |
| Long sessions | (measurement was confounded by the test) | level: second 36-battle pass +0 geometries, −0.5 to −1.9 MB heap |

Panning varies by about ±5 fps between runs on this machine. No rendering code changed, so differences in the
rendering rows are run-to-run variation. GPU memory: the island reports its own (`gpuMem`); geometries and textures
are identical between the builds.

## 15. iPhone checklist and feedback form

`docs/IPHONE-CHECKLIST.md`, section 31, and `docs/IPHONE-FEEDBACK.md`. No physical results are claimed.

## 16. Release blockers

| # | Severity | Issue | Status | Needs iPhone |
|---|---|---|---|---|
| 1 | High | No physical-device results at all: performance, heat, battery, Safari storage, Home Screen install and updates are untested on an iPhone | Unverified | Yes |
| 2 | High | Island panning drops frames on an integrated GPU (37–47 fps, slowest frames 50 ms at High); GPU-bound | Confirmed on a computer; unknown on iPhone | Yes |
| 3 | Medium | iOS can delete a web app's data under storage pressure; only an exported save survives | Platform limit, documented in game | Yes (observe over weeks) |
| 4 | Medium | Seven tap areas under 32 px (sound-preview buttons in creature details, one settings toggle at one size, one dungeon row at one size) | Confirmed (Chromium) | Confirm by touch |
| 5 | Medium | 96 tap areas between 32 and 44 px where controls are close together | Confirmed (Chromium) | Confirm by touch |
| 6 | Low | Going to the background writes the save twice (≈1 ms) | Confirmed, harmless | No |
| 7 | Low | Each kept build stores a full copy (13.6 MB with two on a phone) | By design (recovery) | No |

No Critical issue (data loss, crash, inaccessible gameplay or broken update) was found.

## 17. Recommendations for Phase 23B

1. Your iPhone results (checklist §29–31, feedback form), then fix what they show.
2. Decide on panning: accept it, or approve a lower resolution while the camera moves (restored at rest) for devices
   that pan slowly.
3. Decide on the small tap targets: enlarge the creature details' sound-preview buttons and the two other rows.
4. Keep the build unminified unless network size becomes a concern on real connections.
5. Release-candidate planning (channel `rc`) only after the above, with your approval.
