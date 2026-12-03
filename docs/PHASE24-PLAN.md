# Phase 24 — Release-candidate plan (plan only)

**Status: superseded by `docs/PHASE24.md` (the release candidate is built and on the testing address). The production steps here are still awaiting approval.** Phase 24 starts only
after:
* physical-device acceptance (your second iPhone session, checklist section 32);
* any reproducible release-blocking defect from it is fixed;
* your explicit release approval.

Until then, production `main` stays at `0fc9e368` and the testing address stays https://aminas-testing.vercel.app.

The feature freeze holds throughout: no new artwork, content, balance changes or systems.

## 1. Version

| | Now | Proposed |
|---|---|---|
| Game version (`D.VERSION`, shown in Settings and on the title screen) | `0.7.0-dev` | `1.0.0-rc.1` for the candidate, then `1.0.0` for the release |
| Release channel (`build-release.js --channel`) | `test` | `rc` for the candidate, then `prod`; both refuse to build without `--approved` |
| Save schema | 6 | **6, unchanged.** No save migration is part of the release |
| Save-file format (export/import) | 1 | 1, unchanged |

Each candidate after the first gets the next number (`1.0.0-rc.2`, …). The final build is byte-identical to the
accepted candidate apart from the version string and channel.

## 2. Removing provisional labelling

* **Title screen footer:** "v0.7.0-dev · provisional title · saves on this device only" becomes "v1.0.0 · saves on
  this device only". This is the only place the words "provisional title" appear (`src/ui.js`, title screen).
* **Build label:** the footer and Settings add "· test build <id>" from the build channel. Proposed:
  * keep the build id;
  * show "rc" on candidates;
  * show only the version on `prod` (the id stays available after seven taps on the version line).
* **Page and app names:** already final: "Aminas: Light & Shadow", short name "Aminas".
* **Not changed (content, not labelling; your decision whether they matter for 1.0):** the code comments that call
  some creature forms "provisional designs". These are forms created in v0.7 where only the final form had supplied
  art. They are not shown to players as provisional.

## 3. Final release-build configuration

Already in place since 21B–23A and checked by the release tests:
* developer tools off; developer scenarios, URL switches, the benchmark and the prototype roster removed or inert;
* local three.js only, with no requests to other sites;
* offline packs: core, then lite / saver / full by device;
* `noindex` on the testing build.

To decide for production:

| Item | Testing build | Proposed for production |
|---|---|---|
| Channel | `test` | `prod` |
| `noindex` | yes (agreed) | **Your choice.** Keep it if the game should not appear in search results; remove it for a public launch |
| Minification | off (23A: 0.22–0.27 MB smaller, no measurable gain) | off |
| Header rules (`vercel.json`) | `sw.js` and `index.html` never cached; `nosniff`, `no-referrer` | same |
| Release size | 210 files, 16.1 MB (10.0 MB compressed); a phone stores core + lite | same |
| Phase 16A opening | off | off |

## 4. Production deployment strategy

What production is today:
* `main` (`0fc9e368`) holds a single `index.html` titled "Aminas v0.5 Dev".
* GitHub Pages serves it at https://brandonnamara.github.io/Aminas/.
* It refers to game files that are not on `main`, so it only shows the rotate/JavaScript notices. It is not a working
  game.

Options:

| | A. GitHub Pages from `main` | B. A separate Vercel production project (recommended) |
|---|---|---|
| Address | https://brandonnamara.github.io/Aminas/ (or a custom domain) | a new project, e.g. `aminas.vercel.app`, or a custom domain |
| How | merge the accepted release into `main`; Pages publishes it | deploy the accepted release build exactly as the testing builds are, to a new project |
| Headers | GitHub Pages cannot set custom headers: `sw.js` gets a 10-minute cache and there is no `noindex` header | the same `vercel.json` as testing (tested) |
| Same as tested | no (different host behaviour) | yes |
| `main` | changes at release | changes only when you choose to merge |

Recommendation: **B**.
* Production runs on the same, verified hosting as testing.
* The address should be chosen once and never changed, because saves and Home Screen installs belong to an address.
* If you want the GitHub Pages address to lead players there, replace `main`'s page with a short link page at
  release. That is a separate, approved step.
* A custom domain is better decided before launch than after.

Release steps:
1. Build the `rc` from the approved commit.
2. Run the full regression.
3. Deploy the `rc` to the **testing** address, so your installed app updates to it.
4. Acceptance on the iPhone (section 9).
5. Build `prod` from the same commit.
6. Create the production project.
7. Deploy.
8. Verify: hashes, 404s for developer files, manifest, service worker, offline, update.
9. Your sign-off.

## 5. Moving saves between testing and production

* Saves live in the browser's storage for one address. **The testing and production addresses never share saves.**
  Each Home Screen install is separate too.
* Moving a save uses the in-game export/import, which exists since 22A/22B ("Moving your save" in Settings; a save
  file or a backup code):
  1. In the **testing** app: Settings → Your save → export (save file or backup code).
  2. Install the production app from its address (Share → Add to Home Screen).
  3. In the **production** app: Settings → import the file or code.
  4. Check the collection, buildings and progress, then keep or delete the testing install.
* The save schema is unchanged (6), so a save exported from any 23A/23B/rc testing build imports into 1.0.0
  unchanged. A save from a newer build is never overwritten (22B).
* The production release notes and the in-game guide will say this plainly. No automatic transfer is possible without
  accounts or a server, which are out of scope.

## 6. Offline update compatibility

* **Testing address:** 23B → `rc` is a normal update. It downloads only the changed files, keeps the previous build
  for recovery and leaves the save untouched, the path tested in 22B, 23A and 23B.
* **Production address:** the first install is fresh. Later production updates use the same mechanism, through
  "Restart to update" in game.
* Unchanged model files are copied, not downloaded again.
* No schema change means any kept older build can still open the save.

## 7. Rollback and recovery

* **Hosting:** Vercel keeps every deployment. Roll back by promoting the previous production deployment (Vercel
  dashboard or `vercel rollback`), which takes seconds. Installed apps then see the previous build as the "update".
* **On the phone:**
  * Each install keeps the previous build. If the new one fails to start, the kept one opens with the save (tested
    in 22B and 23B).
  * Saves are never modified by an update or a rollback.
* **Saves:** the in-game export is the player's own backup. Recommend players export before major updates.
* **Procedure:**
  1. Stop announcing the release.
  2. Roll back the deployment.
  3. Confirm the address serves the previous build id.
  4. Record the defect.
  5. Fix it on a branch.
  6. New candidate.
  7. Regression.
  8. Redeploy.

## 8. Final known limitations (proposed list for the release notes)

* Progress is stored only on the device, in that browser or Home Screen app. There are no accounts and no cloud
  saves.
* iOS can clear a web app's data under storage pressure: export the save from time to time.
* Saves do not move between addresses or between Safari and the Home Screen app without export/import.
* The first visit needs a connection. Offline play becomes ready after the core download (about 7 MB on a phone, with its detail pack).
* The first time each building model loads, and when a battle starts, there can be a short pause.
* Panning can drop frames on weaker devices. "Smoother camera movement" (on by default) lowers the resolution only
  while moving.
* The 2D island (3D off or no WebGL) uses the older 2D building drawings.
* Habitats other than the Ember Habitat use the voxel cottage set; the habitat concept sheet is not implemented.
* Hide and Seek seekers use simple placeholder models.
* Tested on one iPhone model (iPhone 14) by the owner; other devices are untested.

## 9. Final acceptance checklist (for the `rc` on the testing address)

**Physical (you, iPhone):**
- [ ] Installed app updates to the `rc` with "Restart to update"; save unchanged
- [ ] 20–30 minute session at High with the starting battery recorded; temperature noted
- [ ] Frame drops: where they occur, and whether they are acceptable
- [ ] Build Mode: catalogue pictures, ghosts and placed buildings all show the approved designs
- [ ] Touch: creature-details buttons, Settings switches, Collection filters and picker arrows are easy to hit
- [ ] Panning with "Smoother camera movement" on and off
- [ ] 15 minutes offline (Airplane Mode), then close and reopen offline
- [ ] Export a save and import it again (file and backup code)
- [ ] Title screen shows v1.0.0-rc.1 with no "provisional title"

**Automated (me):**
- [ ] Full regression on the `rc` commit, uninterrupted, nothing else running
- [ ] Release tests on the exact `rc` output: no developer tools, no other-site requests, model files and packs, schema 6
- [ ] Update test from the 23B build to the `rc`; recovery test
- [ ] Live verification of the deployed address

**Release approval (you):**
- [ ] Production address chosen (section 4), `noindex` decision (section 3), release notes approved (section 10)
- [ ] Explicit approval to build `prod` and deploy production

## 10. Release notes (draft for your editing)

> **Aminas: Light & Shadow 1.0**
>
> * Care for and befriend Aminas on your floating island sanctuary.
> * Build habitats, farms and mines, and decorate your island.
> * Play the main story across four islands, ending at the Celestial Crown.
> * Clear dungeons with your team in turn-based 3D battles.
> * Breed, hatch and evolve your Aminas, craft equipment at the Forge, and grow your mastery.
> * Side modes: Island Defence and Hide and Seek.
>
> Aminas installs to your Home Screen and plays offline. There are no ads, no tracking and no purchases. Your
> progress is stored on this device only, so export your save from Settings to keep a copy or to move it to another
> device or address.
>
> Known limitations: see the list above.

The feature list is drawn from the approved phases. Please correct anything you would describe differently. No
numbers about content are included until you confirm them.
