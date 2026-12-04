# Aminas: Light & Shadow — development handover

Written 4 December 2026, when development was paused, for the move to a MacBook Pro (M5, 24 GB, 1 TB). Setting up the
Mac is in [`MACBOOK-SETUP.md`](MACBOOK-SETUP.md).

**State at the pause:**
* v1.0.0 is released and live.
* Phase 24 is complete. The only remaining items are owner actions: GitHub Pages, the `main` merge, Git tags, and the
  iPhone check of production.
* Phase 25 has not started.
* The gameplay feature freeze is still in force.
* Nothing is uncommitted or unpushed.

## 1. Latest verified commit

| What | Commit | GitHub reference |
|---|---|---|
| **Latest commit, the working branch** | this handover's commit on `p24-release-candidate` (its parent is `b1ff98c`) | `p24-release-candidate` |
| **Production source** (v1.0.0, build `6e2f80f05471`) | `b6c5169f2a14483cb17add1c49be64d1b5b7f299` | `release/v1.0.0` |
| Release candidate (v1.0.0-rc.1, build `a3248c65c720`) | `e1bd8997cf26f30cc817008d10869bf084f2a65e` | `release/v1.0.0-rc.1` |
| Old `main` (the "Aminas v0.5 Dev" page) | `0fc9e368c84b7fc71c991fae68cddb9a791ba458` | `main`, and `backup/main-0fc9e368` |

* **Game files:** the commits after `b6c5169` change documents, deployment notes and check scripts only. Not one game
  file (`src/`, `assets/`, `icons/`, `index.html`, `manifest.webmanifest`, `tools/`) changed after the verified build.
  Verify it with: `git diff --stat release/v1.0.0 p24-release-candidate -- src assets icons index.html manifest.webmanifest tools`
  (prints nothing).
* **Repository:** github.com/brandonnamara/Aminas (public). Clone it as `https://github.com/brandonnamara/Aminas.git`.
  The old lowercase address redirects to it.

## 2. Production release

| | |
|---|---|
| Address | **https://aminas-light-and-shadow.vercel.app**: public, no sign-in, `X-Robots-Tag: noindex, nofollow` |
| Serving | v1.0.0, channel `prod`, build `6e2f80f05471`, save schema 6 (checked 4 Dec 2026, 01:40 UTC) |
| Vercel project | `aminas-light-and-shadow` (account `brandonnamara-5237`), deployment `dpl_C7H85wkg1ZNQc7cJCcjxmfEZGxuD` |
| How it is deployed | **Manual CLI upload of a built folder.** The project is not connected to Git, so a push never deploys |
| Verified | 30/30 computer checks, plus 10/10 for the testing → production save transfer (`docs/RELEASE-1.0.0.md` §7–9) |
| Not verified | **Production on a physical iPhone or in Safari.** The owner's check is checklist section 34 |

## 3. Testing deployment

| | |
|---|---|
| Address | **https://aminas-testing.vercel.app** (keep this address: the owner's installed testing app and saves depend on it) |
| Serving | v1.0.0-rc.1, channel `rc`, build `a3248c65c720` (checked 4 Dec 2026), `noindex, nofollow`, public |
| Vercel project | `aminas-testing`, also a manual CLI upload with no Git connection |
| Physical iPhone results | Sessions 01 and 02 on an iPhone 14, recorded in `docs/IPHONE-FEEDBACK.md` |

Both projects upload a folder laid out the same way:
* `site/`: the build output;
* `vercel.json`: a copy of `deploy/production/vercel.noindex.json` (the testing config is identical to it);
* `.vercelignore`: a copy of `deploy/production/.vercelignore`.

The `vercel.json` in the repository root is an older Git-build variant. Neither project uses it.

## 4. Branches

All 48 local branches are on GitHub at the same commits, checked one by one. GitHub has 55 branches; the extra 7 (env1…env4, dev8) are older ones that were never checked out here. No branch is to be deleted.

| Branch | Purpose |
|---|---|
| **`p24-release-candidate`** | **Current working branch**: v1.0.0 plus the release and handover documents. Resume here |
| `release/v1.0.0` | Permanent pointer to the exact production source. Do not commit to it |
| `release/v1.0.0-rc.1` | Permanent pointer to the release candidate. Do not commit to it |
| `main` | Old one-commit "Aminas v0.5 Dev" page, served by GitHub Pages. **Merge pending (§7)** |
| `backup/main-0fc9e368` | Safety copy of the old `main` |
| `p23b-device-feedback-01`, `p23a-full-optimisation`, `p22b-offline-completion`, `p22a-offline-foundation` | Phases 23B, 23A, 22B and 22A, all contained in `p24-release-candidate` |
| `p21a`…`p21c`, `p20a`…`p20d`, `p19a`…`p19d`, `p18a`…`p18d` | Resonance Mastery and endgame (21), Celestial Crown (20), Obsidian Reach (19), Verdant Wilds (18) |
| `p17a`…`p17d`, `p16a`…`p16c`, `p15-monsters`, `p15b`…`p15d`, `p14-world`, `p13-core`, `p13a-progression` | Phases 13–17: progression, world and Tripo models, monster polish, onboarding and UI, gameplay depth |
| `hs-redesign`, `hs12c-controls`, `ui12a-raid-preview` | Hide & Seek and Island Defence (Phase 12) |
| `ui5-prismatic`, `ui6-combat`, `ui7-arena`, `ui7-perf`, `ui7-perf-fix`, `ui8-monsters`, `ui8b-roster` | UI phases 5–8 |
| `env1-voxel-island`, `env1.1-refine`, `env1.2-polish`, `env2-art-library`, `env3-mobile`, `env4-visual`, `dev8-living-pixel` | Environment phases and the v0.8 era (only on GitHub; not needed locally) |

The phases build on each other, so `p24-release-candidate` contains all the phase work from 13 onwards. Every phase
has its report in `docs/PHASE*.md`, and copies are in the claude.ai project as `claude/phase*-CHANGES.md`.

## 5. Uncommitted or unpushed changes

**None.** At the pause:
* `git status` was clean;
* there was no stash;
* every branch matched its GitHub copy.

The Git tags are the one exception. `v1.0.0` (→ `b6c5169`), `v1.0.0-rc.1` (→ `e1bd899`) and `main-pre-1.0.0`
(→ `0fc9e368`) were created in the cloud workspace, but GitHub refused tag pushes from there (HTTP 403, an access
policy). The `release/` branches stand in for them. Create the tags from the Mac (MACBOOK-SETUP §8).

**Things that stayed in the cloud workspace and are not needed:**
* Build outputs (`dist/`, which `.gitignore` excludes). They rebuild byte for byte from `release/v1.0.0`.
* The Vercel project links (`.vercel/`). Recreate them with `vercel link`.
* The workspace copy of the Vercel CLI.
* Scratch screenshots.

**Scripts copied into the repository for this handover:**
* `deploy/scripts/` (the testing deployment checks);
* `docs/audit24/scripts/update-local-rc1.js` and `update-live-rc1.js`.

## 6. Final automated regression

* **Release run:** **109 suites, 3,813 passed, 0 failed**, one uninterrupted run on `b6c5169`, 3 December 2026,
  09:09:55–11:27:18 UTC. Log: `docs/audit24/regression-final-1.0.0.log`.
* **Earlier attempts, kept on record:** one was cut off by a workspace restart, and one I stopped myself.
  `docs/RELEASE-1.0.0.md` §5 has the details.
* **Release candidate:** 107 suites, 3,787 passed, 0 failed, on `e1bd899` (`docs/audit24/regression-final.log`).
* **Platform:** all of these ran on Linux in headless Chromium with software WebGL (SwiftShader). **None ran on macOS.**
  The first run on the Mac is a new baseline: report any difference, and do not loosen a check to make it pass.

## 7. Outstanding release requirements and known defects

**Owner actions still open:**
1. **Turn off GitHub Pages** (repository Settings → Pages). It still publishes `main` at
   brandonnamara.github.io/Aminas. It was still on at the pause.
2. **Merge the release into `main`**, but only after step 1. Note that `main` is a single commit with **no history
   in common** with the release branch, so a normal merge is impossible. Choose one of:
   * (a) point `main` at the release, replacing its one file. The old `main` is safe in `backup/main-0fc9e368`:
     `git push --force-with-lease origin p24-release-candidate:main`
   * (b) merge with `--allow-unrelated-histories`, resolving the clash in `index.html` in favour of the release.

   (a) is cleaner. It is the owner's decision, and it must be explicitly approved, because it rewrites `main`.
3. **Create the Git tags on GitHub** (MACBOOK-SETUP §8).
4. **Check production on an iPhone:** `docs/IPHONE-CHECKLIST.md` section 34. Install, go offline, import the testing
   save, play 10 minutes.
5. Optional: the extended battery and heat session (checklist section 33).

**Defects:** no open Critical or High defect, and none of any severity is known to be unresolved.

**Known limitations** (`docs/RELEASE-1.0.0.md` §12):
* Only one iPhone 14 has been tested, for two 10-minute sessions.
* Saves are on the device only; there is no cloud save.
* It is a web app, not an App Store app.
* Brief pauses happen the first time a model loads.
* `noindex` is on by choice.

## 8. Toolchain versions

| Tool | Version used | Needed for |
|---|---|---|
| Node.js | **22.23.4** (use the latest Node 22 LTS) | build, tests, every tool. No version below 18 (scripts use `fetch`) |
| npm | **10.9.9** (comes with Node 22) | installing the developer tools |
| Playwright | **1.63.0**, with its Chromium build 1243 | all browser tests and check scripts |
| Vercel CLI | **68.2.0** | deploying (testing and production) |
| Python 3 + Pillow | 12.3.0 | only some old sheet tools (`tools/*.py`); optional |
| @gltf-transform/core, /functions, /extensions; meshoptimizer; sharp | gltf-transform 4.x (exact version used in Phase 14 not recorded); sharp 0.35.4 | only for preparing new `.glb` models (§16); optional |
| Godot | 4.3-stable | only the old asset-validation project in `godot/`; not needed |

**The game itself has no build-time dependencies.**
* There is no `package.json`, bundler or minifier.
* three.js r170 is vendored in `src/vendor/three-0.170.0/`.

## 9. Development dependencies

Only Playwright with its Chromium (tests) and the Vercel CLI (deploys) are needed. Install them **outside** the
repository, so the repository stays without a `package.json`. The tests find Playwright through `NODE_PATH`. Commands
are in MACBOOK-SETUP §3.

## 10–13. Commands

Commands are run from the repository folder. MACBOOK-SETUP has the full first-time sequence.

```sh
# 10. install (once): developer tools outside the repo
mkdir -p ~/Developer/aminas-devtools && cd ~/Developer/aminas-devtools
npm init -y >/dev/null && npm install playwright@1.63.0 vercel@68.2.0
npx playwright install chromium
export NODE_PATH="$HOME/Developer/aminas-devtools/node_modules"   # put this in ~/.zshrc

# 11. development server: the source tree as it is (developer tools ON, no offline/service worker)
node -e "require('./tests/server')().then(s => console.log(s.url))"     # prints http://localhost:<port>/
#     or a fixed port: python3 -m http.server 8000   →   http://localhost:8000/
#     release-like local build with offline support (service workers work on localhost):
node tools/build-release.js --dev            # → dist-dev/ (developer tools on, all files)
node tools/build-release.js                  # → dist/     (test channel, developer tools off)
cd dist && python3 -m http.server 8001       # → http://localhost:8001/

# 12. automated regression (about 2 h 20 min in the cloud; the M5 should be faster)
node tests/run-all.js 2>&1 | tee ~/aminas-regression.log
#     one suite:                 node tests/save24.test.js
#     resume after interruption: FROM=browser-v06.test.js node tests/run-all.js
#     a section of a long suite: ONLY=2 node tests/browser-buildmodels23b.test.js
#     total:  grep -oE "[0-9]+ passed, [0-9]+ failed" ~/aminas-regression.log | awk '{p+=$1;f+=$3} END {print p" passed, "f" failed"}'
#     then:   git checkout -- docs/ui/screens15d/status-chips.png     (a test rewrites this screenshot)

# 13. builds
node tools/build-release.js --channel test --out /tmp/aminas-test                 # testing address
node tools/build-release.js --channel rc --approved --rc 2 --out /tmp/aminas-rc   # needs owner approval
node tools/build-release.js --channel prod --approved --out /tmp/aminas-prod      # needs owner approval
#     each prints the build id and "valid"; rebuilding the same commit gives the same id
```

Before deploying anything, follow `deploy/production/README.md`:
* the full regression on the exact commit;
* a build;
* checking the folder;
* upload with `vercel deploy --prod` from the upload folder;
* `deploy/scripts/verify.js` (or `docs/audit24/scripts/prod-check.js`) against the live address.

Production and RC builds need the owner's explicit approval each time. **No deployment was made during the pause.**

## 14. Environment variables (names only)

* **The game:** none. It reads no environment variables and holds no keys or secrets.
* **Developer tools:**
  * `NODE_PATH`: where Playwright is installed (required for the tests).
  * `PLAYWRIGHT_BROWSERS_PATH`: optional, only if Chromium is kept somewhere non-standard.
  * `HTTPS_PROXY`: optional, used by the check scripts only when set.
  * `OUT_DIR`: optional, where the check scripts write screenshots.
  * `OLD_DIST` / `NEW_DIST`: the two builds compared by `update-local-100.js`.
* **Test-runner switches:** `FROM`, `TO`, `ONLY`. Measurement tools also read `QUICK`, `SEEDS`, `PROFILES`, `N`,
  `MODE` and other names; each is explained at the top of its script.
* **Vercel:** sign in with `vercel login` (browser) and nothing else. Only CI would use `VERCEL_TOKEN`,
  `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`, and there is no CI. Never commit a token, and never paste one into a chat.

## 15. Artwork and 3D asset inventory

**In GitHub (complete for building and running the game):**

| Where | What | Origin |
|---|---|---|
| `src/3d/voxbuild.js`, `voxstyle.js`, `voxmesh.js`, `island3d.js`, `arenas.js` | Every island, building, tree, prop, arena and effect, **built in code from voxels** | Original, project-owned (`docs/ASSET_REGISTER.md`) |
| `src/3d/creature3d.js`, `roster.js`, `src/voxel-*.js` | All 63 species' voxel models and animations | Original, sculpted in code |
| `assets/models/` (9 files, 11 MB) | **Hatchery, Berry Farm, Fire habitat** from the owner's Tripo account, each in full, `-lite` and `-saver` sizes | Owner's Tripo models, optimised in Phase 14 |
| `assets/portraits/` (64 WebP) | Creature portraits used by the game | Rendered from the voxel models |
| `assets/portraits15/` (60 WebP) | Phase 15 prototype portraits, developer builds only (not in releases) | Rendered from the prototype models |
| `assets/library/` | Environment voxel library: 177 `.vox` source models in 8 groups plus `manifest.json`. The glTF exports are regenerable, `.gitignore` excludes them, and `tools/export-library.js` rebuilds them | Original |
| `icons/` | App icons, Apple touch icon, maskable icons, SVG sources | Original |
| `src/vendor/three-0.170.0/` | three.js r170, MIT licence included | Third party (only third-party code) |
| `docs/art-bible/` | Art bible, asset-library notes, architecture standards, island identities, and reference renders | Original |
| `docs/ui/`, `docs/audit*/` | Review screenshots, recordings and audits from every phase (most of the repository's 1 GB) | Documentation only |
| `godot/` | Phase 3 Godot asset-validation project | Tooling only; not used by the game |

**Not in GitHub (transfer separately if needed):**
* **The claude.ai project "Aminas Game":** 90 uploaded files.
  * The owner's concept art, monster cards and reference screenshots (PNG, JPEG, WebP).
  * Three early creature GLBs (`ignivor_stylized_dragon.glb`, `cannonis_3d_creature.glb`,
    `acinus_stylized_creature.glb`), which the game does not use.
  * Three early prototype ZIPs (`aminas_milestone1.zip`, `aminas_island_hub_upgrade.zip`,
    `aminas_custom_island_quest_navigation.zip`).

  None of these is needed to run or build the game. Download them from the project if they are wanted locally. Its
  `claude/*.md` docs mirror reports that are already in `docs/`.
* **The owner's Tripo account:**
  * The **original high-resolution exports** of the three buildings (about 940,000–980,000 triangles, 3 × 4096²
    textures).
  * The other Tripo models catalogued in `claude/phase14-tripo-CHANGES.md`.
  * The male and female Hide & Seek seeker models, which Tripo could not export.

  Only the optimised versions are in the repository. Re-optimising needs the originals from Tripo. Rules: never
  alter, delete or overwrite Tripo models; use only models the owner confirms are Aminas assets.

## 16. Asset and model workflows

* **Voxel models (nearly everything):** edited in code in `src/3d/voxbuild.js` (buildings and nature) and the creature
  modules. The rules are in `docs/VOXEL_STYLE_GUIDE.md` and `docs/art-bible/`. Every model must still pass
  `tests/` and the size and draw-call budgets in `docs/PHASE23A.md`.
* **Imported `.glb` buildings** (`tools/optimize-model.mjs`, Phase 14):
  * Each building ships three files: full (`--tris 96000 --color 2048 --normal 1024`), `-lite`
    (`--tris 10000 --color 1024 --normal 512`) and `-saver` (about half of lite, `--color 512 --normal 256`).
  * The tool drops the metal/roughness texture, makes textures WebP and stores positions compactly
    (KHR_mesh_quantization), so the game needs no decoder.
  * It is an ES module, so copy it into the developer-tools folder before running it (MACBOOK-SETUP §6).
  * `tools/remove-component.mjs` removes a separate shell (used once, to remove the figure from the Fire habitat).
  * Register a new model in `D.BUILDING_MODELS`. The release builder puts the files into the right offline pack by
    name.
* **GLB → voxel (`tools/voxelize-glb.js`):** turns a mesh into a game voxel model. Phase 15 test only; no shipped
  model uses it.
* **Portraits:** `tools/voxel-bake.js` and `tools/roster15-portraits.js` render the portraits from the voxel models in
  headless Chromium.
* **Blender / Blockbench (new on the Mac):** not yet part of the pipeline. A model made in either would be exported
  as `.glb` and go through `optimize-model.mjs` like the Tripo files. Any new artwork or asset needs the owner's
  approval: the feature freeze is still in force.
* **Approval rule:** new artwork, species, buildings or models need the owner's approval, concept-first. Never
  recreate approved monster designs or Tripo models from screenshots.

## 17. Safari and physical iPhone debugging

* **On the Mac, enable the Safari developer tools:** Safari → Settings → Advanced → "Show features for web
  developers".
* **On the iPhone, enable Web Inspector:** Settings → Apps → Safari → Advanced → **Web Inspector** on.
* **Connecting:** connect by cable (or the same Wi-Fi after first pairing). In Mac Safari, use **Develop → [iPhone] →**
  the page. A Home Screen app appears there too.
* **What you can inspect:** the console, network, storage, service workers and caches (Storage tab), and the timeline
  (memory and frame rate).
* **Offline and service workers need HTTPS** on the iPhone. A phone opening `http://<mac-ip>:8000` gets the game but
  **no offline support and no service worker**: only `localhost` counts as secure, and that only on the Mac itself.
  So test offline, install and update behaviour on the testing address (a deploy) or on the Mac's own Safari at
  `localhost`.
* **Mac Safari is not the iPhone:** it shows WebKit behaviour, but not iPhone memory limits, heat, battery, touch or
  the Home Screen app. Physical results go in `docs/IPHONE-FEEDBACK.md`, separately from automated ones, and are never
  claimed without the owner's session.
* **Playwright can also run WebKit** (`npx playwright install webkit`), but the regression has only ever run on
  Chromium. A WebKit run would be a new, separate measurement.
* **In-game diagnostics:**
  * **Settings** shows the version, save schema, channel and build ID.
  * **Developer panel:** in developer builds (the source tree and `--dev` builds), tap the version in Settings seven
    times. It has save snapshot and restore, shortcuts, and performance figures. Release and test builds have
    `D.DEV_TOOLS = false` and no developer panel.
* The owner's checklists are in `docs/IPHONE-CHECKLIST.md` (sections 30–34).

## 18. Save backup and recovery

* **Saves are stored per address and per app.**
  * The localhost addresses, the testing address and the production address each have their own storage.
  * On an iPhone, Safari and the Home Screen app are separate.
  * Development never touches the owner's real saves unless a save is imported deliberately.
* **Player tools** (Settings):
  * **Export save file**: a JSON file, also usable as a backup.
  * **Backup code** and **Restore**.
  * **Import save file**: previews first, keeps the replaced save for **Undo last import**, and refuses a save from a
    newer schema without overwriting it.
* **Developer panel**: snapshot and **Restore my save** before testing on a real save.
* **Schema 6.** Older saves (schema 1–5) migrate forward on load. Any schema change needs:
  * a migration in `src/state.js`;
  * tests like `tests/save24.test.js`;
  * a rollback plan, because older builds refuse newer saves.
* **The owner's real saves:**
  * the installed testing app (aminas-testing);
  * production, once installed.

  Ask for an export before any session that could touch them. Never alter or reset them.
* **Recovery for players** is in `docs/PLAYER-GUIDE.md`, "If something goes wrong". Deployment rollback is in
  `deploy/production/README.md`.

## 19. Recommended macOS configuration

See MACBOOK-SETUP. In short:
* Xcode Command Line Tools, Homebrew, Node 22 LTS (via `nvm` or Homebrew), Git, the GitHub CLI and VS Code.
* The developer tools folder outside the repository, with `NODE_PATH` in `~/.zshrc`.
* Safari's developer features turned on.
* **Store the repository outside iCloud-synced folders** (not Desktop or Documents when "Desktop & Documents Folders"
  syncing is on). Sync and the tests' file churn don't mix.
* Exclude the repository from Spotlight if indexing slows runs.
* Keep the Mac awake for long regression runs (`caffeinate -dimsu node tests/run-all.js`).

## 20. Resuming without repeating work

**Done; do not redo:**
* every phase through 24;
* the v1.0.0 build, its regression, deployment and verification;
* the investigation of the Obsidian Reach level-cap save field (no defect);
* the testing → production transfer check.

**First session on the Mac:**
1. Follow MACBOOK-SETUP to install, clone and run the tools.
2. `git checkout p24-release-candidate`. Confirm `node tools/build-release.js --channel prod --approved --out /tmp/x`
   prints build **`6e2f80f05471`**. If it does, the Mac reproduces the release exactly. Don't deploy it.
3. Run the full regression once and record the Mac baseline. Compare it with 3,813/0, and report any failure as it
   is.
4. Deal with the owner actions in §7 as the owner decides: Pages, `main`, tags, and the iPhone check of production.

**Rules that still stand:**
* feature freeze;
* feature branches only;
* stop after each phase;
* no production deployment or `main` change without explicit approval;
* keep both Vercel addresses as they are;
* never claim iPhone results;
* report every failure;
* never weaken a test;
* no new artwork, species, modes, currencies or balance changes without approval.

**Phase 25** has not been defined or started. It needs the owner's brief. Start a new branch for it from
`p24-release-candidate` (`git checkout -b p25-<name>`).

**Where things are:**
* the release report: `docs/RELEASE-1.0.0.md`;
* the Phase 24 report: `docs/PHASE24.md`;
* every earlier phase: `docs/PHASE*.md`;
* the iPhone results: `docs/IPHONE-FEEDBACK.md`;
* the claude.ai project "Aminas Game" holds copies of the reports and the owner's uploaded art.
