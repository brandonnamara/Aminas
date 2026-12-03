# Aminas: Light & Shadow v1.0.0 — production release report

3 December 2026. Released with the project owner's written approval (Phase 24 — Final Production Release).

| | |
|---|---|
| **Production address** | **https://aminas-light-and-shadow.vercel.app** (public, no sign-in, `noindex, nofollow`) |
| Version | **v1.0.0** (title screen: "v1.0.0 · saves on this device only"), save schema **6** (unchanged) |
| Build ID | **`6e2f80f05471`**: channel `prod`, developer tools off, 210 files, 15.34 MB (9.58 MB gzip), unminified |
| Source | Commit **`b6c5169`**: branch **`release/v1.0.0`** on GitHub; tag `v1.0.0` made locally (see §6) |
| Built with | `node tools/build-release.js --channel prod --approved` from a clean checkout of `b6c5169` (rebuilt: identical output) |
| Vercel | Project `aminas-light-and-shadow`, deployment `dpl_C7H85wkg1ZNQc7cJCcjxmfEZGxuD` (11:31 UTC), static upload, `vercel.noindex.json` |
| Release candidate kept | Branch **`release/v1.0.0-rc.1`** (tag `v1.0.0-rc.1` locally) → commit `e1bd899` → build `a3248c65c720`, still live on https://aminas-testing.vercel.app |
| Old `main` kept | Branch **`backup/main-0fc9e368`** on GitHub (tag `main-pre-1.0.0` locally) |

**Not verified: anything on a physical iPhone or in Safari for the production build.** Everything below was checked
on a computer: Node, and headless Chromium emulating an iPhone (touch, landscape, iPhone user agent). The owner's two
iPhone 14 sessions were on the testing builds (sessions 01 and 02, `docs/IPHONE-FEEDBACK.md`).

## 1. Release candidate preserved

* The 3,787-check regression ran on commit **`e1bd899`** (06:31–08:32 UTC, `docs/audit24/regression-final.log`).
  Branch `release/v1.0.0-rc.1` (and the local tag) points there, and its build `a3248c65c720` is unchanged on the testing address.
* Between the candidate and v1.0.0 only **tests and documents** were added (`b6c5169`: two test files and the suite
  list). No game file changed. The production build differs from the candidate's in exactly four files: `src/data.js`
  (`D.VERSION` stamped `1.0.0` instead of `1.0.0-rc.1`), `build-info.js`, `asset-inventory.json` and `sw.js` (which
  record that stamp). All other 206 files are byte-identical (`docs/audit24/artifact-verify-1.0.0.txt`).

## 2. Save-field investigation: the Obsidian Reach level-cap record (`st.o19.cap`)

The one save field that changed during the live candidate update.

* **Purpose.** It is the last level cap the game has **told the player about**, so that "Level cap raised to N" is
  announced once (`O.capNotice`, `src/obsidian19b.js`). It is not the cap. The cap is `R.levelCap(st)`, worked out each
  time from the Island Bosses defeated: 40, then 50 after the Forest Crown, then 60 after the Forge Heart.
  `R.levelCap` never reads `st.o19.cap`. The only readers of the record are `capNotice` and the load repair.
* **Default.** Absent. A new save has `o19 = { seen: {} }`, and storing and loading do not add it.
* **When it is written.** About 1.2 s after the island is calm (no dialogue, scene or sheet open), and on the victory
  card of a cap-raising Island Boss. If the cap has risen above the record (or the record is absent and the cap is
  above 40), the notice is shown once and the record set. Otherwise the record is quietly set to the current cap. The
  load repair clamps a stored value into 40–60.
* **Effect on progression.** None. No level, XP, cap, feeding result, campaign record or Mastery depends on it. A
  record above the real cap (only possible by editing) skips one notice. A record below it shows the notice once more.
  XP is refused for an Amina above the cap, but no level is ever lowered (a pre-19B level-55 Amina under the 40 cap
  stays 55).
* **Legacy values.** Saves from before Phase 19B cannot contain it. The old top-level `capSeen` from the v45 preview
  is removed on load. Saves from 19B on hold 40, 50 or 60: meaningful only as "notice already shown".
* **What happened in the live update.** The installed testing save was a day-one save (cap 40, record absent). The
  check took its "before" copy within about 1.2 s of reaching the island, before that first quiet check had run. The
  check then wrote `{ cap: 40 }` with no notice. Reproduced exactly, in Node and in the browser. The code involved last
  changed in Phase 20C and is identical in the 23B closeout, rc.1 and v1.0.0. That identity is not the reason for the
  verdict: the tests below are.
* **Tests** (in the final regression):
  * `tests/save24-o19cap.test.js`: 20 checks. Schema-1, pre-19B, 19B-era and end-of-campaign saves; corrupt values
    (999, −5, "abc", 0, "55", null); and 24 boss-state × record combinations with 7 Aminas at levels 12–60. Store,
    load and the cap check change no level, XP, Mastery, cap or campaign record, and lower nothing. The loaded save is
    identical whatever the record held.
  * `tests/browser-o19cap24.test.js`: 6 checks. The live observation reproduced. A 19B-era save past both bosses is
    told "Level cap raised to 60" exactly once.
* **Verdict: no save defect.** Legitimate progression cannot be lost or reduced. No game code was changed.

The rc.1 → v1.0.0 update check now waits past that quiet-time write before taking its "before" copy, and it found the
save exactly as it was.

## 3. Version

* Source keeps `D.VERSION = '1.0.0-dev'`, so development and test builds stay identifiable. The production channel
  stamps `1.0.0` into the release output (Phase 24 mechanism, unchanged).
* The brief's command, `node tools/build-release.js`, run bare, makes a *test-channel* build. The production build is
  the same tool with `--channel prod --approved`, which the tool requires so that a release cannot be made by accident.
* Title screen: "v1.0.0 · saves on this device only". Settings: "v1.0.0 · save schema 6 · offline · no ads, no
  tracking · prod build 6e2f80f05471". Title screen, icons and identity are unchanged. Save schema stays 6.

## 4. The production artifact (`docs/audit24/artifact-verify-1.0.0.txt`: 14 passed, 0 failed)

Checked on the exact folder that was uploaded:
* version 1.0.0, channel prod, developer tools off, schema 6;
* all 210 files match their SHA-256 and size; the only file outside the inventory is the generated `sw.js`;
* no developer files. Two files were reviewed and kept: `src/ui-dev8.js` is the player-facing avatar and wallet
  interface named after its phase, and the vendored three.js README is its provenance notice;
* no secrets, keys, tokens, private paths or account names;
* no external dependency;
* three.js r170 is local, with its MIT licence;
* valid manifest and Home Screen tags;
* the service worker names the build and lists every file;
* unminified.

**Updates** (`docs/audit24/update-rc1-to-1.0.0-local.txt`: 11 passed, 0 failed). An installed rc.1 updates to v1.0.0
by downloading 2 files (46 KB) and copying 202. The save is exactly as it was. rc.1 is kept, the game opens offline,
and with v1.0.0's stored files damaged the kept rc.1 opens instead, with the save. There were no developer shortcuts.

## 5. Final regression

**One uninterrupted run on `b6c5169`: 109 suites, 3,813 passed, 0 failed** (09:09:55–11:27:18 UTC,
`docs/audit24/regression-final-1.0.0.log`). That is the candidate's 3,787 checks plus the 26 new save-field checks.
Nothing else ran alongside it, and no file was changed during it.

Runs before it, reported in full:
* A first run started at 09:00:54. It was **cut off by a workspace restart** after 8 suites, all passing
  (`regression-1.0.0-interrupted.log`).
* A restart at 09:09:43 was **stopped by me** after 6 suites, all passing. It had been started under a 2-hour limit
  that the run would have exceeded (`regression-1.0.0-stopped.log`).

There were no failures and no reruns of failed suites. Nothing changed between runs.

## 6. Repository

* Old `main` (`0fc9e368`, the "Aminas v0.5 Dev" page) is preserved on GitHub as branch `backup/main-0fc9e368`.
* Permanent references on GitHub: branch **`release/v1.0.0` → `b6c5169`** (the exact source of build `6e2f80f05471`)
  and branch **`release/v1.0.0-rc.1` → `e1bd899`**.
* **Git tags were created but could not be pushed.** This workspace's GitHub access accepts branch pushes but refuses
  tag pushes (HTTP 403, a policy refusal; not retried or worked around). The annotated tags `v1.0.0` (→ `b6c5169`),
  `v1.0.0-rc.1` (→ `e1bd899`) and `main-pre-1.0.0` (→ `0fc9e368`) exist in the workspace clone only. To create them on
  GitHub: Releases → *Draft a new release* → *Choose a tag* → type `v1.0.0` → target branch `release/v1.0.0` →
  publish (and the same for `v1.0.0-rc.1` with `release/v1.0.0-rc.1`, ticking *pre-release*). Or, from any clone:
  `git tag -a v1.0.0 b6c5169 -m "v1.0.0" && git push origin v1.0.0`.
* **Merge into `main`: held, at the owner's choice.** The repository is public and GitHub Pages publishes `main` at
  brandonnamara.github.io/Aminas. After a merge, that address would serve the source copy (developer tools on, no
  noindex). The owner chose to turn Pages off first. The merge follows when they confirm. It brings `main` to the
  release branch, whose game files are exactly those of tag `v1.0.0` (later commits are documents only).

## 7–8. Production deployment and verification (`docs/audit24/production-check-1.0.0.txt`: 30 passed, 0 failed)

Computer-based, on the live address:

**HTTP and files**
* HTTP → HTTPS (308), with HSTS.
* `X-Robots-Tag: noindex, nofollow` on the page and all 210 files.
* Serving build `6e2f80f05471`, v1.0.0, channel prod, developer tools off.
* All 210 files have the right SHA-256 and size.
* `sw.js` is never cached and is allowed scope `/`. The manifest and models have the right types. `nosniff` and
  `no-referrer` are set.
* 15 developer and private paths return 404.
* Public: 200 without credentials.

**In the game**
* Title screen in about 3 s with the v1.0.0 footer.
* No developer switch, build label or opening preview; developer flags in the address do nothing.
* Installation requirements: secure context, manifest (standalone, landscape, 4 icons served), Apple tags.
* The service worker's scope is the site root.
* Offline preparation: ready in about 14 s, 6.9 MB stored.
* New-player onboarding through the real screens: name entry, intro, first conversation, starter choice, island. On
  day one, the first dungeon asks for the Sunlit Hollow first (the opening task).
* The 3D island draws (74 draw calls, about 134,000 triangles).
* Save creation, and loading with Continue after a reload.
* A real first-dungeon battle (Enter → Enter the dungeon → Fight): drawn in 3D with both creatures, their animations,
  the arena and the move buttons.
* All 29 buildings use the same model for the catalogue picture and the Build Mode ghost (Hatchery, Berry Farm and
  Fire habitat imported; the rest voxel).
* Save export and import, with Undo available.
* Offline startup: the network off, the game opens from the service worker, continues the save and draws the 3D
  island.
* No request to any other site, and no page errors.

Screenshots: `docs/audit24/prod-island.jpg`, `prod-battle.jpg`, `prod-offline-island.jpg`.

The script needed three corrections before this result, all in the check itself
(`docs/audit24/production-check-attempt1-3.txt`):
* It tried to battle on a day-one save, where the first dungeon is correctly locked until the Sunlit Hollow is
  restored.
* It clicked the Dungeons sheet underneath the party picker.
* It used an effects-particle counter (zero between moves) as the battle measure.

Separately, it read the offline island's draw-call count before the first frame had been counted. The screenshot
taken at that moment shows the island drawn.

**Physical iPhone verification of the production build: not done.** That is for the owner (checklist below).

## 9. Testing → production save transfer (`docs/audit24/transfer-testing-to-production.txt`: 10 passed, 0 failed)

On the two real addresses, in one browser profile as one phone would have:

**The testing app**
* It held a full end-game save made with the game's own rules: campaign complete, 7 level-60 Aminas, Mastery,
  Starlight cosmetic worn, Elite and Duo records.
* It exported that save as a file.

**Production**
* It started with no save: storage is separate.
* It already had its own game, so its backup was exported first.
* Reading the file showed a preview and changed nothing.
* After confirming, the save matched the testing save **part for part**: Aminas, levels, XP, equipment, Mastery,
  cosmetics, buildings, currencies, campaign, trials, achievements and islands. It survived a reload, and its island
  opened in 3D.
* Undo last import brought the earlier production game back. Nothing was overwritten without a way back.

**Afterwards**
* The testing app still had its own save, unchanged.

Player steps: `docs/PLAYER-GUIDE.md` → *Moving your save from the testing app to the released game*.

## 10. Documentation

* `docs/PLAYER-GUIDE.md` covers:
  * the production address;
  * iPhone installation and the Home Screen app;
  * offline preparation;
  * graphics and Battery Saver;
  * backups;
  * transfer;
  * updates;
  * recovery ("If something goes wrong");
  * known limitations.
* `docs/RELEASE-NOTES-1.0.0.md` is the public notes. Neither document advertises an App Store app, online
  multiplayer or cloud saves.
* Both are also in the claude.ai project (`claude/player-guide.md`, `claude/release-notes-1.0.0.md`).

## 11. Rollback and recovery (`deploy/production/README.md`)

* **v1.0.0 has no earlier production deployment.** Its fallback is the candidate: build it from `release/v1.0.0-rc.1`
  (`--channel rc --approved --rc 1`) and deploy it to the production project. It has the same schema 6, so every
  v1.0.0 save opens in it.
* **Later releases:** Vercel → `aminas-light-and-shadow` → Deployments → "Promote to Production" on the previous one
  (or `vercel rollback`). Installed apps take it as an update. Confirm with `/build-info.js`.
* **Phones** keep the previous build until a new one has started, and fall back to it with the save. Updates and
  rollbacks never modify saves.
* **Newer-save protection:** an older build refuses a newer-schema save and never overwrites it. So a release that
  changes the schema must be fixed forward, or rolled back only to a build that reads that schema. Players' saves
  stay intact either way.
* **Testing installations** are untouched: separate project, separate address, still rc.1.

## 12. Known limitations

* The production build has had no physical iPhone or Safari testing yet.
* Device coverage overall: one iPhone 14, two 10-minute sessions, on testing builds. Long sessions, long-term
  battery and heat, and other iPhone models are unverified. Session 02's battery reading (36% → 33% in 10 minutes)
  is one measurement, not a battery-life figure.
* The game is a web app installed from Safari, not an App Store app.
* Saves are on the device only: no cloud backup or sync. iOS may clear web-app data when storage is short.
* Safari and the Home Screen app, and different addresses, have separate saves; moving one needs Export and Import.
* Short pauses are possible the first time a building model loads or a battle starts.
* Search engines are excluded (`noindex`) during the initial period, by choice.
* `main` is not yet merged (waiting for GitHub Pages to be turned off), and the Git tags are not on GitHub yet (§6).

No Critical or High defect is open.

## Recommended post-release monitoring

1. **The owner's iPhone check of production.** Install from https://aminas-light-and-shadow.vercel.app in Safari, then:
   * reach "Offline play: ready";
   * open in airplane mode;
   * import the testing save;
   * play 10 minutes;
   * confirm the footer reads v1.0.0.
2. **Save safety reports:** any lost progress, a failed import, or "newer version" refusals. Ask players to export
   regularly.
3. **First-load and offline readiness on slow mobile connections** (the core is about 5 MB plus about 1.8 MB for
   phones).
4. **Heat and battery in long sessions** (the optional extended checklist, section 33), and whether Battery Saver is
   enough.
5. **WebKit-specific issues:** Build Mode pictures (the 2D fallback is in place), memory on older iPhones, and audio
   after the app is backgrounded.
6. **Vercel:** deployment status and bandwidth on the Hobby plan; keep `noindex` until the owner decides otherwise.
7. **Update path:** the next release should be checked as an update from `6e2f80f05471` on an installed phone before
   it is promoted.
