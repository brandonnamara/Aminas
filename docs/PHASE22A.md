# Phase 22A — Local asset bundling and offline architecture

This phase is on branch `p22a-offline-foundation`, branched from `c88399f` (Phase 21C). Production `main`
(`0fc9e368`) is untouched and nothing was merged. The Phase 16A opening stays off. The gameplay feature freeze held:
no rule, balance, reward, price or content changed. No physical iPhone was used. Every result below comes from Node
or from headless Chromium on `http://localhost` with software WebGL. It is not Safari and not an iPhone.

## What was built

| | |
|---|---|
| Local three.js | `src/vendor/three-0.170.0/`: the exact version, its MIT licence and a provenance note. No CDN is involved |
| Manifest and icons | `manifest.webmanifest`; original icons in `icons/` (192 and 512 "any", 192 and 512 maskable, 180 Apple, 32 favicon, plus SVG sources); Apple home-screen tags; the real page title |
| Release build | `node tools/build-release.js` writes `dist/` with `D.DEV_TOOLS = false` and developer-only files left out. It also writes a hashed inventory and `sw.js`, then validates the result |
| Validation | `node tools/validate-release.js dist` (runs automatically after every build) |
| Service worker | `tools/sw-template.js`, generated into `dist/sw.js`. Each build gets its own cache; every file's SHA-256 is checked before it is kept; a failed install keeps nothing; a new build never takes over by itself |
| Readiness indicator | `src/offline22a.js` and `.css`: an "Offline play" row in Settings and a small pill on the title screen; one quiet toast, never during a battle |
| Tests | `tests/release22a.test.js` (16 checks) and `tests/browser-offline22a.test.js` (39 checks) |
| Measurements | `tools/p22a-perf.js` (loading, offline copy, island transitions); `docs/audit22a/` |

Files changed in the game: `src/3d/{island3d,runtime,creature3d,voxmesh,arenas,modelslots,hideseek3d}.js` (the 10
three.js import paths only) and `index.html` (title, manifest, icons, Apple tags, the offline module).

Tests changed, without loosening them:
- `tests/polish19d.test.js`: a worker may now be registered, but only the generated one, and only in a build.
- `tests/browser-elite21c.test.js` §6: three.js is made unreachable by refusing its local files. That section now
  also requires that no outside host is contacted at all.

## 1. Baseline

The full regression on the untouched 21C code, run before any game file changed, took 97 minutes:
**89 suites, 3,458 passed, 2 failed.**

- `polish19d`, "no other script registers a worker". This was caused by this phase, not by 21C. I had already added
  the new file `src/offline22a.js` to the folder, and that check scans every file in `src/`. The check is now
  updated (see above).
- `browser-stability16c`, "no page elements pile up". The page grew by 97 elements against an allowance of 50. The
  baseline log shows the island had not finished building when the first count was taken (77 island geometries
  against the usual 79). Run on its own it passed twice (20/0) with no growth. It is timing-dependent under load.

## 2. Dependency inventory (what normal play loads)

| Resource | Source | Version | Size (gzip) | Licence | How it loads |
|---|---|---|---|---|---|
| three.js core | `src/vendor/three-0.170.0/build/three.module.min.js`, from npm `three@0.170.0` | 0.170.0 (r170) | 675 KB (168 KB) | MIT | ES module, imported by `src/3d/*.js` |
| GLTFLoader | `…/examples/jsm/loaders/GLTFLoader.js` | 0.170.0 | 108 KB (23 KB) | MIT | ES module; import line rewritten to a relative path |
| BufferGeometryUtils | `…/examples/jsm/utils/BufferGeometryUtils.js` | 0.170.0 | 31 KB (7 KB) | MIT | ES module; import line rewritten |
| Game code | `src/*.js` (classic scripts), `src/3d/*.js` (modules) | build id | 2.56 MB (0.83 MB) | the project's | `<script>` tags; `import()` of `src/3d/runtime.js`, `island3d.js`, `hideseek3d.js` |
| Stylesheets | `src/*.css` (17) | | 0.30 MB (0.08 MB) | the project's | `<link>` |
| Fonts | none shipped | | | | system fonts only (`ui-rounded`, SF Pro Rounded, system-ui) |
| Images | `assets/portraits/*.webp` (64) | | 1.21 MB | the project's | `<image href>` built from the species id |
| Textures | none as files | | | | generated in code (canvas and vertex colours) |
| Audio | none as files | | | | synthesised with Web Audio; a tiny inline `data:` WAV unlocks iOS audio |
| Models | `assets/models/*.glb` (3 buildings × full, lite, saver) | | 10.34 MB (7.18 MB) | the project's | `fetch()` in `src/3d/modelslots.js`, by quality tier |
| App icons | `icons/*.png`, `manifest.webmanifest` | | 82 KB | the project's (new, original) | `<link rel="icon">`, `apple-touch-icon`, the manifest |
| Voxel creature models | in code (`src/voxel-species*.js`) | | | | built at run time |

**External requests:** none. The release build was played in Chromium with every non-localhost host refused: zero
refused requests, with the 3D island and a 3D battle both drawing. **Three.js was the only external runtime
dependency, and it is now local.**

**Development-only, not shipped in a release:**
- The Phase 15 prototype roster (`src/voxel-proto15.js`, `voxel-proto15d.js`, `voxel-roster15-species.js`,
  `voxel-roster15.js`) and its portraits (`assets/portraits15/`, 1.3 MB). These only switch on in developer builds.
- `src/bench.js`.
- `assets/library/*.vox`: the source models for the in-code library, used only by `tools/library.html`.
- `tools/`, `tests/`, `docs/`, `godot/`.
- `tools/library.html` and `tools/voxelize-glb.js` still load three.js from a CDN. They are developer pages and are
  never shipped.

`assets/creatures/*.glb` is named in `src/3d/runtime.js` but does not exist. Every species is a voxel model, so it is
never requested: the browser test records no 404 at all while loading, drawing the 3D island and playing a 3D battle.

## 3. Asset organisation

The existing paths are kept (no stable code moved). They already separate the parts:

| Kind | Where |
|---|---|
| Application code | `src/` (classic scripts), `src/3d/` (modules) |
| Third-party libraries | `src/vendor/three-0.170.0/` (with LICENSE and README) |
| Images | `assets/portraits/` |
| Models | `assets/models/` |
| Application icons | `icons/` (PNG plus SVG sources) and `manifest.webmanifest` |
| Audio | none (synthesised) |
| Development resources | `tools/`, `tests/`, `assets/library/`, `assets/portraits15/`, the five developer-only scripts |
| Documentation | `docs/` |

The release inventory (`docs/audit22a/asset-inventory-release.json`, regenerated by every build) lists each file's
path, SHA-256, size, gzip size and group. There are no duplicate files: every hash is unique. The models are the
largest group, as three quality tiers of three buildings. They are not duplicates, but only one tier is used on a
given device (see Phase 22B, "model tiers").

## 4. Local three.js

- Exactly 0.170.0, from the npm package. The core file is byte-identical: SHA-256 `08fd7545…`. `README.md` records
  every hash.
- The two `examples/` files differ by one line each: `from 'three'` becomes a relative path. No import map is needed,
  because import maps require iOS 16.4. Every module shares one three.js instance, as with the CDN's `+esm` builds.
- Rendering is unchanged. The 21C and 22A captures (`browser-celestial20c`, run one after the other) match on all 44
  resource figures: draw calls, triangles, geometries, textures and GPU memory, on four islands, twelve quality tiers
  and the boss battles. Frame times are within run-to-run noise.
- The 2D fallback still works: with three.js's files refused, the island and an Elite battle run on 2D art
  (`browser-elite21c` §6). Quality settings, model caching and clean-up are unchanged (`browser-stability16c` passes).

## 5. Manifest, icons and launch

The manifest:
- `name` "Aminas: Light & Shadow", `short_name` "Aminas".
- `id`, `start_url` and `scope` are all `./`.
- `display` is `standalone` and `orientation` is `landscape`.
- `theme_color` and `background_color` are `#12102e`, the title screen's night sky.
- It has icons for both "any" and "maskable".

**The icon** is new and original, taken from the title screen: the night sky, the half-violet, half-gold moon, the
island and the sea. In the maskable version the art is scaled to 80%, so the moon and island sit inside the safe
zone.

**Apple tags:** `apple-touch-icon` (180 px), `apple-mobile-web-app-capable`, `apple-mobile-web-app-title` "Aminas",
and status bar `black-translucent`. The page title is now "Aminas: Light & Shadow"; it was "Aminas UI 8". iOS does not
honour every manifest property. In particular it may ignore the `orientation` hint, so the existing "Please rotate"
screen stays as the portrait fallback, which the test checks.

**Tested in Chromium:**
- The manifest loads and its four icons and the Apple icon decode at their stated sizes.
- The title screen is the existing one, with a one-line status under the menu.
- Portrait shows the "Please rotate" screen.

**Needs a device:** installation, the standalone window, how the icon is presented, and real safe-area insets
(checklist §29). There is no new opening sequence, and Phase 16A stays off.

## 6. Service worker

| Rule | How |
|---|---|
| Scope | The folder `sw.js` is served from (`./`). It answers only same-origin GET requests for files in the inventory, plus the start page. Every other request goes to the network untouched |
| Versioned caches | `aminas-app-<build id>`. A developer build's id begins `dev-`, so its cache can never take a release's name |
| Generated inventory | `tools/build-release.js` follows the page, the 3D module graph (static and dynamic imports) and the asset folders. The list is inlined into `sw.js` |
| Only required files | 207 files in a release. Developer files, documentation, tests and external resources are never cached |
| Safe install failure | Each file is fetched fresh, bypassing the HTTP cache. Its size and SHA-256 are checked. Any failure deletes this build's cache and fails the install; a working build stays in charge |
| Ready only when verified | A marker is written after every file has passed. The page checks the marker, the build id, the file count and the keys before showing "ready" |
| No activation mid-play | The worker never calls `skipWaiting` on install and never claims pages. A new build waits until every window of the game is closed. `activate-now` exists for Phase 22B, but nothing sends it yet |
| Saves | Saves are in `localStorage`, which the worker never reads or writes. Export and import happen inside the page (Blob, share sheet, file input, codes), so the worker never sees them |

## 7. Cache versioning

- **Build identity.** The build id is the first 12 hex characters of a SHA-256 over every file's path and hash. Any
  change to any file makes a new build.
- **No mixing.** A page controlled by build N gets every inventory file from build N's cache. Because the hash check
  happens at install, a server that is half-updated (some files from another build) makes the install fail instead of
  storing a mixture. File names are not content-hashed: the content check gives the same guarantee without moving
  stable code. Phase 22B can add hashed names if a CDN with long cache lifetimes is used.
- **The previous build stays until the new one is ready.** The browser test shows this. A new build that fails leaves
  the old cache untouched and leaves no second cache. A new build that succeeds is stored beside the old one ("update
  prepared"). It takes over only when every window has closed; the old cache is deleted on activation, and the save
  is kept.
- **Cleanup.** On activation, delete `aminas-app-*` caches other than the current one, and nothing else. No other
  cache name, no `localStorage`, no IndexedDB.
- **Unknown legacy workers.** Phase 19D's notes mention an early flat build whose `sw.js` may still be registered on
  old devices. The new `sw.js` at the same address replaces it as an ordinary update. Its unknown caches are left
  alone; Phase 22B can remove them by name if the old names are found.

## 8. Save storage audit

| | |
|---|---|
| Technology | `localStorage`, synchronous, same origin |
| Keys | `aminas-light-shadow-save-v1` (the save); `-backup` (the previous good save, written before every save); `-corrupt` (a damaged save kept aside); `-before-import` (undo for the last import); `-v<N>` (a copy kept when an older schema is migrated). Developer and settings extras: `aminas.saverlog`, `aminas.onboard16`, `aminas.p20d.backup`, `aminas.proto15`, `aminas.bench*` |
| Schema | Version 6 (`S.SCHEMA`). Versioned migrations run step by step (`S.MIGRATIONS`). A save from a newer version is refused, not overwritten |
| Recovery | If the main slot is damaged on load, the backup is used and the damaged copy is kept. The last import can be undone |
| Export and import | A JSON file with a checksum (16B), or an `AMINAS1:` code. On iPhone the file goes to the share sheet, elsewhere it downloads. Import checks everything before confirming. Both work offline (browser test) |
| Automatic saving | After actions (109 call sites), when the page is hidden, on `pagehide` and on `beforeunload` |
| Size | New game 2.3 KB; a late-game save (complete campaign, all endgame) 9.4 KB; `F.MAX_BYTES` rejects files over 4 MB |
| Persistence | `navigator.storage.persist()` is requested at start (`src/main.js`, unchanged) |

**Isolation, tested:**
- Preparing the offline copy, reopening offline, a failed update, a prepared update and the switch to a new build all
  leave the save unchanged.
- Its content is identical; only `lastSaved` (the save time) changes, because the game re-saves when a page closes.
- No cache operation can reach `localStorage`.

**Browser versus installed app on iPhone:**
- A web app added to the Home Screen keeps its own storage, separate from Safari's. **A save made in Safari does not
  appear in the Home Screen app.** Move it with Export and Import. The checklist covers this.
- WebKit's 7-day cap on script-written storage applies to sites in Safari. Home Screen web apps have their own
  days-of-use counter
  ([WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/),
  [WebKit tracking prevention](https://webkit.org/tracking-prevention/)).
- Since iOS 17 an origin's quota is about 60% of the disk, and Home Screen apps get the same quota
  ([MDN](https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria),
  [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/)). The offline copy uses 15.4 MB
  (Chromium's estimate).
- Data can still be removed: by the user, by "Offload" or deleting the app, or under storage pressure. Permanent
  storage is not guaranteed under every condition. Export remains the safeguard.

## 9. Offline readiness indicator

| State | Shown |
|---|---|
| `download` | "Downloading the game": the first launch, before preparation starts |
| `preparing` | "Preparing offline play", with "n of N files checked" |
| `ready` | "Offline play ready": only after the marker, build id, count and keys are verified |
| `failed` | "Offline preparation failed". The game works online and tries again when the connection returns, or at the next launch |
| `offline` | "No network connection", while offline play is not yet prepared |
| `unsupported` | "Offline play not available here": no HTTPS, or a browser or preview that cannot run a service worker |
| `update` | "Offline play ready · update prepared", used at the next launch |
| `dev` | "Development build": developer pages cache nothing |

It appears as a row in Settings (above "Your save") and as a small pill on the title screen. One toast, "Offline play
is ready", appears the first time in a session. It is held back during battles, the title screen and scenes.
Screenshots: `docs/audit22a/p22-title.jpg`, `p22-settings.jpg`, `p22-portrait.jpg`.

## 10. First launch and failure scenarios (Chromium, `browser-offline22a` §2, §5 and §6)

| Scenario | Result |
|---|---|
| Stable connection | Download, then preparing (with counts), then ready: 207 files plus the marker in one cache |
| Slow connection (80 ms per file) | Completes (8 s locally) |
| Connection lost mid-preparation | Stops at "failed" or "offline" and keeps no partial copy. When the connection returns, it starts again and completes |
| Nothing cached and no connection | The browser shows its own offline error. A web app cannot start before its files have arrived, and nothing pretends otherwise |
| Reopening after preparation, offline | The game opens from its copy (no request reaches the server), finds the save and draws the 3D island |
| A file served wrong (hash) | Fails cleanly, keeps nothing, the game keeps working online |
| A missing file (404) | Fails cleanly |
| A broken update beside a working build | The working build stays in charge and still opens offline with the save |

## 11. Offline gameplay smoke (`browser-offline22a` §3 and §4)

With the network off after preparation:
- startup, save loading, and the 3D island from the cached three.js;
- the 2D island with 3D off;
- an Elite dungeon opened, a battle won, Mastery XP paid;
- an Amina added to the collection;
- a building placed;
- the Starlight shop opened;
- a save file made and read back.

These ran on the developer build, which uses the same code and service worker but has test scenarios. Section 1 ran
the release build with every outside host blocked. Full offline coverage is Phase 22B's.

## 12. Online and offline feature matrix

| System | Class | Notes |
|---|---|---|
| Campaign, exploration, story | Fully local | |
| Breeding, hatching (Hatchery) | Fully local | Timers use the device clock |
| Equipment, Forge | Fully local | |
| Island construction and decoration | Fully local | Build timers use the device clock |
| Quests and seasonal events ("daily" tasks) | Fully local | Seasons follow the device date |
| Mastery, Starlight shop, cosmetics, auras | Fully local | |
| Advanced, Elite and Tactical trials, rematches, Ascended | Fully local | |
| Survival | Fully local | |
| Island Defence (defence and raids) | Fully local | Opponents are generated on the device; there is no matchmaking |
| Hide & Seek | Fully local | The other players are computer-controlled |
| Achievements, profile, titles | Fully local | |
| Save export and import | Local, with optional sharing | On iPhone the file goes to the share sheet |
| Installing the app, offline preparation, updates | Needs the network once | Downloads the files; after that, local |
| Developer panel, test scenarios, benchmark, Phase 15 prototypes, `?dev18`, `?scene=`, `?p15`, `?p16` | Development only | Removed or inert in release builds (tested) |

There is **no network-dependent gameplay** and no online or matchmaking feature. Nothing simulates online
availability while disconnected.

## 13. Development and release builds

| | Development (repository, preview) | Release (`dist/`) |
|---|---|---|
| `D.DEV_TOOLS` | true | **false** (the build changes it in the copy only; the source is untouched, which is tested) |
| Developer-only files | present | left out (5 scripts, 60 portraits); their `<script>` tags are removed |
| Service worker | none (indicator says "Development build") | `sw.js` and the build's caches |
| Build id | `dev-…` with `--dev` | 12 hex characters |

Tested on the release build:
- There are no test scenarios, no `A.Proto15` and no `A.Bench`.
- `?dev18`, `?scene=livingpixel`, `?p15=1` and `?p16=1` do nothing.
- Eight taps on the version line open no developer panel.
- The existing Phase 21B restrictions also apply: progression shortcuts, reward grants, cosmetic unlocks and
  diagnostics are only reachable through the developer panel, which a release build does not have.

These are client-side restrictions on the player's own device. **They are not server-grade anti-cheat:** anyone can
edit `localStorage` or run code in the console.

`node tools/build-release.js --dev` makes a developer build with the same worker for testing. The development preview
on claude.ai cannot run service workers at all (see limitations), so its caches can never mix with a release's.

## 14. Build and validation (reproducible)

```
node tools/build-release.js          # dist/: release build, then validation
node tools/build-release.js --dev    # dist-dev/: developer build with the same worker
node tools/validate-release.js dist  # validation alone (exit code 1 lists every problem)
node tests/release22a.test.js        # builds both into a temporary folder and checks them
```

Validation checks:
- every file exists, with its size and SHA-256;
- every `<script>` and `<link>` and every module import resolves;
- no network address remains in code, CSS or HTML;
- every portrait is present;
- the manifest is valid and its icons match their stated pixel sizes;
- the Apple tags and the page title are present;
- `sw.js` parses and carries exactly this inventory and build id, never skips waiting on install and never claims
  pages;
- the three.js licence and revision are correct;
- `DEV_TOOLS` is false and the developer-only files are absent;
- no `tests/`, `tools/`, `docs/` or `godot/` folders are included.

A file changed after the build is caught (tested). `dist/` is ignored by git, so the build command is the source of
truth.

## 15. Size and performance (Chromium and SwiftShader, localhost; not an iPhone)

**Size**

| | |
|---|---|
| Release build (offline copy) | 207 files, 15.30 MB; 9.57 MB compressed with gzip |
| Of which: models | 10.34 MB (68%) |
| three.js (core, loader, utilities) | 0.80 MB; 0.19 MB gzip |
| Storage used once prepared | 15.4 MB (`navigator.storage.estimate`) |
| Development build (all files) | 272 files, 16.56 MB |

**Loading**, from `tools/p22a-perf.js` (two runs agree within about 10%):

| | 21C (three.js from the CDN) | 22A release |
|---|---|---|
| First launch: title screen | 475–519 ms | 520–549 ms |
| First launch: 3D island | 2.26–2.33 s | 2.67–2.80 s (the offline copy downloads at the same time) |
| Data on first launch | 3.7 MB (models fetched only as needed) | 18.9 MB in all, including the full offline copy |
| Offline preparation | n/a | ready about 6.3 s after the island appears |
| Later launch: title screen | 5.0–5.9 s † | 283–311 ms, from the offline copy |
| Later launch: 3D island | 5.8–6.8 s † | 1.24–1.49 s |

† In this sandbox the CDN round trip through the proxy dominated 21C's later launches. A real network differs; the
point is that 22A no longer depends on it.

**Rendering and memory**
- 21C and 22A match on all 44 resource figures (section 4).
- Ten island transitions on each build: medians 2.39 s and 2.24 s. Draw calls 77 on both, triangles 143,901 on both,
  heap 51.2 MB and 51.3 MB afterwards.

**Service worker overhead**
- Installing it downloads the whole copy once: about 15 MB raw, or 9.6 MB where the server compresses with gzip.
- Hashing on a phone will be slower than here.
- After that, files come from the cache. A worker that is not in charge does nothing.

The 3D figures above are from software rendering. Frame rate, battery and heat on an iPhone need the checklist.

## 16. Regression

The final full run took 101 minutes, with nothing else running and the code unchanged from start to end: **92 suites,
3,515 passed, 2 failed.**

- **`browser-env4`** failed because of timing, which this phase made visible. With three.js local, the island now
  appears before one building model arrives (3,111 triangles, about 3 s later in software rendering), so a fixed wait
  could read too early.
- **`browser-onboard16`** failed because of timing under load: a tap arrived while the battle was still busy.

Both tests now wait for a condition instead of a fixed time. Their assertions are unchanged and they pass on rerun
(5 of 5 and 2 of 2). Every check now passes (3,517). This is one full run plus reruns of two suites; only test files
changed after the run. Details: `docs/audit22a/regression.md`.

## 17. iPhone checklist

`docs/IPHONE-CHECKLIST.md` has new section 29. It covers serving the release build, adding it to the Home Screen,
preparing offline play, airplane mode, 3D, saves, returning online, battery, temperature and storage. It is kept
separate from the automated results above.

## 18. Phase 22B plan

| Topic | Plan |
|---|---|
| Safe updates | Keep this phase's install (verify everything, keep nothing on failure). Add a check on launch and when the network returns: `reg.update()` |
| Update notice | When a new build is waiting, show "Update ready" in Settings and on the title screen only. Never show it during a battle, scene, trial run or Hide & Seek round |
| Deferred activation | "Update now" posts `activate-now` only from the title screen or the island, and only with no run, battle or import in progress. The page saves first, then reloads on `controllerchange` |
| Interrupted downloads | Done: install fails and keeps nothing. Add a retry with back-off (1, 5, 15 minutes) while the game is open |
| Failed update recovery | Done: the working build stays. Add a counter; after three failures, show "Update could not be prepared" with a Retry button |
| Previous-build recovery | Keep the previous build's cache until the new one has launched successfully once (a "launched" marker), then delete it. Offer "Use the previous version" if the new one cannot reach the title screen |
| Comprehensive offline testing | Every mode offline for long sessions: the campaign, all trials, Survival, Defence, Hide & Seek, the Hatchery and Forge, saves, export and import, with Chromium offline emulation plus the device checklist |
| Long offline sessions | Test 2 hours of play and repeated launches with no network |
| Offline save persistence | Reopen after a forced quit, after a device restart, and after a week offline |
| Reconnection | `online` triggers an update check only. Saves never depend on the network |
| Clock manipulation | Hatchery and build timers and seasonal dates use the device clock, and offline nothing can check them. Phase 22B should record the furthest time seen and refuse to finish timers when the clock jumps backwards. A forward jump stays possible: this is single-player, with no anti-cheat |
| Storage limits | Show `navigator.storage.estimate()` in Settings. Handle `QuotaExceededError` on save (keep the backup and warn). Remind players to export when the save is older than N days |
| Cache corruption | On launch, check the marker; if files are missing, delete the build's cache and prepare again. Never delete the save |
| Model tiers | Cache the lite and saver models by default and fetch the 7 MB full models only on High. Offline preparation would drop to about 6 MB |
| Hosting | Serve the release from HTTPS with `sw.js` set to `Cache-Control: no-cache` and gzip or Brotli. This needs your approval: deployment is out of scope here |
| No background sync or cloud saves | None without approval |

## Known limitations

- **No physical iPhone testing.** Every result is from Chromium. Safari's service-worker and storage behaviour must be
  checked on the device.
- **The development preview on claude.ai cannot run a service worker or be installed with its own manifest.** It runs
  inside claude.ai's sandbox, where Add to Home Screen saves a claude.ai page. On the preview, Settings shows
  "Development build". Testing the installable offline app on an iPhone needs the release build served from an HTTPS
  address. Choosing and approving that host is your decision.
- **First launch downloads about 15 MB** (9.6 MB with gzip) so that offline play is possible, against 3.7 MB before.
- **A save made in Safari is not visible to the Home Screen app.** Export from Safari and import into the app.
- **Timing-sensitive tests.** `browser-stability16c` failed once in the baseline and passed in the final run.
  `browser-env4` and `browser-onboard16` failed once in the final run; both now wait for a condition. See
  `regression.md`.
- **A building model can appear a moment after the island.** Its model now arrives after the island is drawn, where
  before the slower CDN meant it was usually ready first. That was about 3 s in software rendering; it is expected to
  be shorter on a device.
- **The 21C `browser-celestial20c` failure has not recurred.** It passed in the baseline, twice in the performance
  captures and in the final regression.
- **The title-screen footer still reads "v0.7.0-dev · provisional title".** That is the game's version text and was
  not changed under the freeze.
- **Not anti-cheat:** release restrictions are client-side.
