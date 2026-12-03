# Phase 24 — Final release candidate (v1.0.0-rc.1)

Branch `p24-release-candidate`, created from `p23b-device-feedback-01` at `bd323a0`. Production `main` is untouched
at `0fc9e368`. Nothing was merged and no production deployment was created. The Phase 16A opening stays off. No
gameplay, content, balance, artwork or system was added.

Physical-device results are yours (section 2). Everything else is automated (Chromium or Node on a computer), and
**nothing was tested by me on an iPhone or in Safari.**

## 1. Phase 23B closeout (final)

| Question | Answer |
|---|---|
| The three cottage-style habitats | **Intentional.** Aerie, Forge and Starwell use the voxel habitat set, like five other habitats. Each has its own feature: a windmill, a chimney and anvil, star shards. The Ember Habitat is the Tripo model. The cottages in the 23B screenshot's second row were the old 2D drawings shown by a timeout fallback. That was fixed in the closeout: pictures now wait for the 3D model. No approved replacement asset exists. The project's habitat concept sheet is 2D concept art that no document records as approved, and building it would be new artwork |
| The 7 touch targets under 32 px | **Corrected** in the closeout: 7 → 1. The one left is a dungeon row cut off by a scrolling list's edge when measured; the row itself is 44 px |
| The 96 controls under 44 px | **Reviewed and reduced to 33.** 26 are within about a pixel of 44. The other 7 are rows cut off by a scrolling edge when measured, and are 44 px when scrolled into view (`docs/PHASE23B-CLOSEOUT.md` §2) |
| The optional adaptive-resolution setting | **Implemented:** Settings → "Smoother camera movement", on by default |
| Full resolution after movement | **Verified (automated).** The resolution changes exactly twice per movement, with none at rest, the same after building placement, no resource growth over 13 movements, and identical touch coordinates. Your session 02 reports smoother camera movement and smooth dragging |
| Safari / WebKit concerns | No WebKit engine is available here, so these come from reading the code. **Remaining:** none known to be broken. Session 02 found all tested models correct on your iPhone, which suggests Safari copies the 3D canvas for the Build Mode pictures; if it did not, the game reads the pixels back instead. Not seen on a phone yet: lost graphics context over a long session, and iOS clearing storage. These are platform behaviours with handling in place |

Release-blocking defects confirmed before the candidate: none open. The two closeout items are both resolved:
* The catalogue's 2D fallback was fixed in the closeout.
* The intermittent panel-fade test failure is resolved in section 7.

## 2. Physical-device acceptance

Your two sessions, as reported (`docs/IPHONE-FEEDBACK.md`):

| | Session 01 (23A build) | Session 02 (a 23B build; see below) |
|---|---|---|
| Device, quality, length | iPhone 14, High, 10 min | iPhone 14, High, 10 min |
| Smoothness | occasional frame drops | camera smoother than the previous build; building dragging smooth |
| Building models | outdated in Build Mode (fixed in 23B) | all tested models correct |
| Temperature | normal | normal |
| Battery | 98% at the end (start not recorded) | 36% → 33%: **3 percentage points in 10 minutes** |
| Offline | working | working |
| Installed app update | — | successful; existing save preserved |
| Other issues | — | none reported |

What this establishes: on one iPhone 14, two 10-minute sessions at High ran without reported defects, with normal
temperature. No battery life is worked out from the 3-point reading.

What it does not establish:
* sessions longer than 10 minutes;
* other iPhone models or iOS versions;
* long-term thermal behaviour;
* storage eviction;
* lost graphics contexts.

The build was not named in session 02. The testing address served `6777d7701f3e` until about 03:00 UTC on 3 December
and `7d0f813d9d9f` (the closeout) after that. The candidate has not been on a phone yet. Checklist section 33 is the
update to it, and the optional extended session.

## 3. Release candidate

| | |
|---|---|
| Version | **v1.0.0-rc.1** |
| Build | `a3248c65c720` from commit `e1bd899`, `node tools/build-release.js --channel rc --approved --rc 1` |
| Save schema | 6, unchanged since Phase 22A |
| Files | 210 files, 16.1 MB (10.1 MB compressed); a phone stores the core and the lite pack |

How the version is stamped:
* The source keeps `1.0.0-dev`, so development and testing builds keep their development identifier.
* The build stamps `1.0.0-rc.<n>` on a release candidate (`--rc n` is required) and `1.0.0` on the release.

Labels:
* The title screen of the candidate reads **"v1.0.0-rc.1 · saves on this device only"**. The words "provisional
  title" are gone from every build.
* The build label shows on the title screen only in development and testing builds.
* Settings keeps the diagnostics: version, save schema and "rc build <id>".

The title screen, icons, visual identity and opening are unchanged.

## 4. Gameplay inventory (counted from the game's data and rules)

`tools/p24-inventory.js`, output in `docs/audit24/inventory.json`:

| Scope item | Expected | Counted | Source |
|---|---|---|---|
| Campaign islands | 4 | **4**: Sunlit Sanctuary, Verdant Wilds, Obsidian Reach, Celestial Crown | `D.ISLANDS`, `D.CAMPAIGN` |
| Campaign dungeons | 40 | **40** (10 per island, all playable) | `D.DUNGEONS` |
| Campaign battles | 400 | **400** (10 per dungeon) | dungeon battle lists |
| Obtainable species | 63 | **63** of 63 defined: 21 lines × 3 forms, 6 legendary; the 28 retired species convert on load | `R.obtainable`, `R.Codex` |
| Standard advanced trials | 120 | **120**: Duo, Endurance and Tactical × 40 dungeons | `D.E21.trials` |
| Elite Trials | 12 | **12**: the three trials on the four Island Boss dungeons, at level 60 | `D.C21.elite` |
| Standard Island Boss rematches | 4 | **4**: Heartwood, Elderroot, Forge Heart, The Two Keys | `D.E21.rematch` |
| Ascended Rematches | 4 | **4**: the same bosses at level 60 | `D.C21.asc` |
| Resonance Mastery ranks | 20 | **20** | `D.M21.ranks` |
| Repeatable Resonance Stars | yes | **yes**: every 18,542 Mastery XP after rank 20, without end, 30 Starlight each | `D.M21` |
| Starlight cosmetics | existing | **22**: 6 auras, 6 colour appearances, 6 island decorations, 4 titles (award-only ones included) | `D.COSMETICS` |
| Breeding and hatching | yes | **yes** | `D.BREED`, `R.Hatch` |
| Island construction | yes | **29 building types** | `D.BUILDINGS` |
| Equipment and crafting | yes | **yes**: 4 gear tiers; the Forge | `D.GEAR_TIERS`, `R.Forge` |
| Exploration | yes | **15 areas** | `D.AREAS` |
| Survival | yes | **yes** | `D.SURVIVAL`, `R.Survival` |
| Island Defence | yes | **yes** (offline; `online: false`) | `D.PVP`, `R.PvP` |
| Hide & Seek | yes | **yes** (computer players) | `D.HIDESEEK`, `R.HideSeek` |
| Achievements | yes | **47** | `D.ACHIEVEMENTS` |
| Campaign ending and post-campaign | yes | **yes**: the ending (`C20.complete`), Mastery opens after it, level cap 60 | `R.C20` |

All match the expected release scope. Rules, rewards, progression and balance are untouched in Phase 24: no file under
`src/` changed except the version string (`data.js`), the title footer (`ui.js`) and the title-screen build label
(`offline22a.js`).

## 5. Visual and accessibility audit (evidence)

| Item | Evidence | Result |
|---|---|---|
| All 29 building types; catalogue pictures; placement and movement previews | `browser-buildmodels23b` part 1 | picture and ghost use the island's model and file for every type |
| Building upgrade panels | buildmodels part 1 | voxel pictures change at levels 1–3; imported models keep one design; the panel shows the 3D model |
| Hide & Seek disguises | buildmodels part 3 and `browser-hideseek` / `12c` | genuine buildings and disguises share the imported model |
| Graphics-quality variants | buildmodels part 2 | High full, Balanced lite, Battery Saver saver; picture, ghost and island the same file |
| Offline model availability | `release23b`, `release24`, `browser-offline22a/22b` | all 9 model files in their packs; the island draws offline |
| 2D fallback | buildmodels part 2 | the 2D island and Build Mode use the 2D drawings together |
| Landscape, safe areas, touch | 23B closeout audit (four iPhone sizes, simulated safe areas), `browser-touch23b` | no sideways scrolling, nothing in unsafe strips or off screen; changed controls ≥ 44 px |
| Reduced Motion | `browser-memory23a` §3, `browser-polish16b` and others | honoured (no long-running motion; the close fade is skipped) |
| Adaptive movement resolution | `browser-moveres23b` (15 checks) | restores after movement and placement; no flicker, no growth; touch unchanged |

Approved artwork unchanged. No asset was commissioned or added.

## 6. Release-build validation (the exact candidate output)

`tests/release24.test.js` builds the candidate and the release (24 checks), and `tools/validate-release.js` runs on
every build:

| Requirement | Result |
|---|---|
| Developer tools disabled | `D.DEV_TOOLS = false`. In the running candidate: no developer shortcuts, no Phase 15 prototypes |
| No development shortcuts, prototypes or benchmark | The benchmark, prototype roster and prototype portraits are left out. Two modules stay because the battle runtime imports them statically: `src/3d/proto15.js` and `src/3d/roster15.js`, which supply hit accents and hit material. Their prototype features run only behind the developer switch, which a release cannot turn on |
| No secrets or private information | No key, token or credential patterns. No `.env`, package, tool, test or doc files |
| No external runtime dependencies | No script, style, import or fetch from another site. three.js r170 is local |
| Manifest and icons | "Aminas: Light & Shadow", short name "Aminas", standalone, landscape, start and scope `./`, 4 icons that ship. Apple touch icon and Home Screen tags present |
| Service worker | Served at the root (scope `/`), with versioned caches named for the build |
| Asset hashes | Every file matches the inventory's SHA-256 and size. Nothing outside the inventory except the three generated files |
| Licence notices | three.js MIT licence ships with the library. It is the only third-party code (the vendor folder holds only three.js) |
| Version identifiers | Candidate v1.0.0-rc.1 everywhere (build info, game, inventory). Release build v1.0.0. Testing 1.0.0-dev. Schema 6 |
| Offline compatibility | Core plus the lite, saver and full packs (3 models each). See section 8 |
| Unminified architecture | Kept |

## 7. Automated regression (final)

**One uninterrupted final run on `e1bd899`, the commit the candidate is built from: 107 suites, 3,787 passed,
0 failed.**
* It started at 06:31 UTC on 3 December and finished at 08:32, about 121 minutes.
* Nothing else was running, and no source changed during the run.
* Log: `docs/audit24/regression-final.log`.
* Against the Phase 23B baseline (103 suites, 3,723 checks), it adds four suites: `browser-moveres23b`,
  `browser-touch23b`, `release24` and `save24`. It covers the exact candidate output: `release24` builds the candidate
  and the release, and the deployed candidate has the same build id, `a3248c65c720`, because builds are deterministic.

Earlier attempts, not counted:
* A first start on `adeebbc` was cut off by a workspace restart after 17 suites.
* A second start on `adeebbc` was stopped by me at suite 93. `release22b` had failed because its approved
  release-candidate build did not pass the newly required `--rc` number. That test was updated (`e1bd899`) and the
  run restarted from the beginning.

Logs: `/home/claude/p24` (workspace only).

Changes in Phase 24 since the 23B closeout run (`2e7c696`), all listed:

| Change | Kind |
|---|---|
| Version scheme (`data.js`, `build-release.js`, `validate-release.js`) and labels (`ui.js`, `offline22a.js`) | release configuration |
| `browser-polish16b`: the panel-fade check waits up to 2 s for the copy to be removed, instead of looking once at 300 ms. The assertion is unchanged: a copy, with no ids or actions, that is then removed. Standalone it had failed 1 time in 6, and once in the closeout run. The panel's 160 ms removal timer was held by a busy software-rendered page | test wait (condition-based) |
| `release22b`: its approved release-candidate build now passes `--rc 1`, which rc builds require | test updated for the new rule |
| `release23a` / `release23b`: the expected development version is `1.0.0-dev` (was `0.7.0-dev`) | test updated for the new version |
| New `release24` (24 checks), `save24` (18 checks) | new tests |
| `tools/p24-inventory.js`, `deploy/production/`, docs | no game code |

## 8. Save compatibility and transfer

`tests/save24.test.js` (18 checks) uses a complete end-game save: all 40 dungeons, the ending, level-60 Aminas,
Resonance Mastery, Starlight, a cosmetic bought and worn, an advanced trial, an Elite trial, and achievements. It
covers:
* **Storing and loading** loses or changes nothing. The first load only adds defaults (empty gear slots, the default
  avatar look) and achievements already earned. A second store and load changes nothing at all.
* **The repair pass** run on every load changes nothing in a valid end-game save.
* **Export and import into a fresh copy of the game** gives identical progression, collection, equipment, buildings,
  currencies, Mastery, cosmetics, trial records, achievements and campaign. This is how a save moves to the
  production address.
* **Older saves:** schema 1 (v0.1) still migrates through every step to 6 (also `migration-v06`: schema 2 with
  everything kept).
* **Newer saves:** a save from a newer game is refused by both load and import, never downgraded or overwritten.

Transfer guide: `docs/PLAYER-GUIDE.md` (*Moving your save*). The testing address and the production address have
separate storage, so a testing save moves only by **Export save file → Import save file**. Safari and the Home Screen
app are separate in the same way. Nothing is reset, overwritten or migrated automatically. Import shows the file's
contents and waits for confirmation, and keeps the replaced save for **Undo last import**.

## 9. Offline and update verification

| Item | Evidence |
|---|---|
| Initial online installation, offline preparation, quality packs | `browser-offline22a` (39 checks), `browser-offline22b` (46 checks); live check after deployment |
| Offline startup, local three.js rendering | offline22a/22b, `release23b`; live check (the 3D island draws offline) |
| Incremental updates, manual Restart to update | offline22b §2; live update check below |
| Previous-version recovery, interrupted-update recovery | offline22b §3 (connection lost, server error, corrupted file, missing file, storage full, browser closed) |
| Save preservation, newer-save protection | offline22b §4, `save24` |
| Cache cleanup | offline22b (old caches removed; one previous build kept) |
| On the testing origin | See below |

**On the testing origin.** Deployed to https://aminas-testing.vercel.app: build `a3248c65c720`, v1.0.0-rc.1, channel `rc`.
* All 210 files match. Developer paths return 404, and `noindex` is present (testing).
* Offline is ready (core and lite), and the 3D island draws offline.
* There are no requests to other sites and no errors (`docs/audit24/live-check-rc1.json`).

**Local update check, 23B (`6777d7701f3e`) → candidate:** 9 of 9 passed (`docs/audit24/update-23b-to-rc1-local.txt`).
* Only the 8 changed files were downloaded, and 196 were copied.
* The new version was prepared beside the working one.
* After Restart to update, the save was exactly as it was.
* The candidate is channel rc, with no developer shortcuts.
* It opens offline.
* With the candidate's stored files damaged, the kept 23B build opens with the save.

**Live update check, the persistent phone profile on the testing origin (closeout `7d0f813d9d9f` → candidate):**
* It opened from its offline copy.
* The update was prepared in 4.3 s: 4 files downloaded (the 4 that changed), 200 copied.
* After Restart to update, it was on v1.0.0-rc.1, and the previous build was kept.
* It opens and draws offline, with no page errors.

The script reported two failures:
* "Files downloaded ≤ 3" was my wrong expectation: 4 files changed.
* **"The save exactly as it was" reported one changed field, `o19`.** The save now holds `o19: { seen: {}, cap: 40 }`.
  The Obsidian Reach code writes the level-cap record (`o19.cap`, 40 = the base cap) when it is missing. The file
  that does this is identical in the closeout and the candidate, so this is the game filling in a derived default
  after the restart, not something the update changed. Nothing was lost. I could not see the value before the
  restart, though, because the script keeps only the list of changed fields. The local check, which compares whole
  saves, found no change at all. Logged in `docs/audit24/update-closeout-to-rc1-live.txt`.

**Your installed app** updates to the candidate the usual way: open it with a connection, wait for **Update ready**,
then tap **Restart to update** (checklist 33.1).

## 10. Performance acceptance

The 23A/23B optimisation work is unchanged in Phase 24, and no memory or rendering investigation was reopened. Your
session 02 confirmed smoother camera movement, smooth building dragging and normal temperature in 10 minutes at High.
Extended battery and thermal performance remain **unverified**. The optional extended-session checklist is checklist
section 33. Two short sessions on one iPhone do not establish long-term stability across all iPhones.

## 11. Production deployment configuration (prepared, not deployed)

`deploy/production/` (see its README):
* `vercel.json`: the tested testing headers without `noindex`, for a public launch.
* `vercel.noindex.json`: the same with `noindex`, for a private launch.
* `.vercelignore`.

What it provides:
* static upload of the validated output, with no build on Vercel;
* `sw.js` never cached, with `Service-Worker-Allowed: /`;
* `index.html`, build info, inventory and manifest never cached;
* correct types for the manifest and the models;
* `nosniff` and `no-referrer`;
* HTTPS and HSTS by Vercel.

Name: `aminas-light-and-shadow` appears free. Its `.vercel.app` address answered `DEPLOYMENT_NOT_FOUND` on
3 December; this is confirmed only when the project is created. `aminas.vercel.app` belongs to someone else. Nothing
was created. The testing project and its address are unchanged.

## 12. Rollback and recovery

`deploy/production/README.md` § Rollback:
* Promote the previous Vercel deployment (dashboard or `vercel rollback`), and installed apps take it as an update.
* Every installed copy keeps the previous build and falls back to it if a new one fails to start.
* Saves are never touched by updates or rollbacks.
* The schema stays 6, so any kept build reads the save.
* The steps: stop, roll back, confirm the build id, record, fix, new candidate, regression, redeploy.

## 13. Player documentation and release notes

* `docs/PLAYER-GUIDE.md` covers:
  * installing on iPhone and adding to the Home Screen;
  * offline preparation;
  * graphics and Battery Saver;
  * export, import and backup code;
  * moving a testing save to production;
  * updates and failed-update recovery;
  * local-storage limits;
  * the modes, all on the phone.

  It makes no claim of multiplayer, cloud saves or App Store availability.
* `docs/RELEASE-NOTES-1.0.0.md` is player-facing and covers:
  * the campaign;
  * Amina collection and evolution;
  * island development;
  * equipment and progression;
  * endgame challenges;
  * Resonance Mastery;
  * cosmetics;
  * side modes;
  * offline play.

  It contains no development history.

## 14. Known limitations

* **Storage:** progress is stored on the device only. There are no accounts and no cloud saves, and iOS can clear a web
  app's data under storage pressure, so export from time to time.
* **Moving saves:** saves do not move between addresses, or between Safari and the Home Screen app, without export and
  import.
* **First run:** the first visit needs a connection, and offline is ready after about 7 MB.
* **Pauses and panning:**
  * There can be short pauses the first time each building model loads and as a battle starts.
  * Panning can drop frames on weaker devices. "Smoother camera movement" lowers the resolution only while moving.
* **Visual fallbacks:**
  * The 2D island (3D off, or no WebGL 2) uses the older 2D building drawings.
  * Habitats other than the Ember Habitat use the voxel cottage set. The habitat concept sheet is not implemented.
* **Placeholders:** Hide & Seek seekers use placeholder models.
* **Device coverage:** tested by the owner on one iPhone 14, in two 10-minute sessions. Other models, long sessions,
  and long-term battery and thermal behaviour are unverified.
* **Safari:** no automated Safari or WebKit testing was possible in this workspace.

## 15. Release-blocker register

**Resolved defects**

| Defect | Severity | Resolved in |
|---|---|---|
| Build Mode showed retired building designs | High | 23B (confirmed on the phone, session 02) |
| Catalogue pictures fell back to 2D drawings when slow | Medium | 23B closeout |
| Moving resolution could restore between frames of one movement (flicker on very slow frames) | Low | 23B closeout |
| 7 tap areas under 32 px, 96 under 44 px | Medium (accessibility) | 23B closeout (1 and 33 left, explained) |
| Memory test sampled mid model load (test race) | Test only | 23B |
| Panel-fade test looked once at 300 ms (intermittent) | Test only | Phase 24 (condition-based wait) |
| "Provisional title" and development labels on the title screen | Release blocker (labelling) | Phase 24 |

**Outstanding defects:** **none known.** No Critical or High defect is open.

**Observation, explained but not proven:** in the live update check, one save field (`o19`, the Obsidian Reach
level-cap record) differed across the restart. It now holds the default (`cap: 40`), written by unchanged game code.
The whole-save local check found no change. Severity: none known (no data lost). See §9.

**Platform limitations (not defects):**
* iOS storage eviction;
* separate storage per address and between Safari and the Home Screen app;
* WebGL contexts lost under memory pressure (handled);
* no WebGL 2 means the 2D game.

**Verification status**

| Status | Covered |
|---|---|
| **Automated** (Chromium/Node, software rendering) | Full regression (section 7), release output, save compatibility, offline and updates, Build Mode models, touch sizes, moving resolution, live testing address |
| **Genuine physical-device** (owner, iPhone 14) | Sessions 01 and 02: models correct, camera and dragging smooth, normal temperature, offline working, update successful with the save kept, 36% → 33% battery in 10 min |
| **Unverified device scenarios** | The rc update on the phone (checklist 33.1), sessions over 10 minutes, other iPhone models and iOS versions, long-term battery and heat, storage eviction, context loss in long sessions, Safari tabs (versus the Home Screen app), very old devices without WebGL 2 |

## 16. Production release approval request

The release candidate is validated and deployed to the testing address. **It is ready for your production decision.**
To proceed I need your explicit approval of:

1. **Production release** of v1.0.0 (the release build from the same commit as the accepted candidate).
2. **The production address:** the Vercel project `aminas-light-and-shadow` (if Vercel grants the name), or a custom
   domain.
3. **Search indexing:** public (`vercel.json`) or not listed (`vercel.noindex.json`).
4. **Optional, before release:** your check of the rc update on the iPhone (checklist 33.1), and the extended session
   if you want it.
5. **Whether `main` should be updated at release.** Today it holds the v0.5 placeholder page on GitHub Pages.
   Options: leave it, replace it with a link to the production address, or merge the release. Each is a separate
   approved step.

Until then: no production project, no merge into `main`, and the testing address stays as it is.
