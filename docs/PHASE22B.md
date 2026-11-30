# Phase 22B — Offline completion, safe updates and a testing deployment

This phase is on branch `p22b-offline-completion`, branched from `1f7baf0` (Phase 22A). Production `main` (`0fc9e368`)
is untouched and nothing was merged. The Phase 16A opening stays off. No gameplay, content, balance, price, currency
or progression changed. **No physical iPhone was used, and nothing was published.** Every result below comes from
Node or from Chromium (Playwright) on `http://localhost` with software WebGL, or from the claude.ai development
preview in Chrome on a Linux computer. None of it is Safari, and none of it is an iPhone.

## What was built

| | |
|---|---|
| Detail packs | The release build splits the game into a **core** (code, three.js, portraits, icons: 200 files, 4.98 MB) and three model packs: **Standard detail** (`-lite`, 1.79 MB), **High detail** (full, 7.66 MB) and **Battery Saver detail** (`-saver`, 0.88 MB) |
| What a device downloads | Phones and tablets: core + Standard detail (6.78 MB). A computer at High: core + High detail. Battery Saver on and online: its small pack too. "Keep every detail level offline" (Settings): all three |
| Service worker | `tools/sw-template.js`: core and packs in separate caches; unchanged files copied from the working version instead of downloaded; every file checked by SHA-256; the previous version kept as a fallback; never takes over by itself |
| Updates | Found on launch, on reconnecting and every 30 minutes; downloaded beside the working version; "Update ready" in Settings with **Restart to update** and **Later**; activated only from a safe moment in a single window |
| Saves | A save from a newer version is left exactly where it is (it used to be treated as damaged). Settings says whether the save belongs to Safari or the Home Screen app, with a "Moving your save" guide; a quiet export reminder after 14 days |
| Device clock | The game's clock holds at the latest time it has seen when the device clock goes back (up to 72 hours); the daily gem exchange never comes back on an earlier day |
| Build channels | `dev`, `test` (default release), `rc` and `prod` (both refused without `--approved`) |
| Vercel | `vercel.json` for a **separate** testing project. Not deployed: it waits for the project owner's approval |
| Tests | `release22b` (32 checks), `browser-offline22b` (55 checks in 5 sections), `browser-offlineplay22b` (34 checks in 4 sections) |

Files changed in the game: `src/offline22a.js` and `.css` (completed), new `src/save22b.js` and `src/clock22b.js`,
`src/3d/modelslots.js` (one line: asks the offline module for the best stored model file), `src/essence.js` (the
exchange's day), `src/ui.js` (one sentence of the save text), `index.html` (the two new scripts).

## 1. Baseline (before any change)

The full regression on `1f7baf0`, before any file was changed, in one uninterrupted run with nothing else running:
**92 suites, 3,517 passed, 0 failed, 100 minutes.** No source file was edited while it ran; the Phase 22B code was
written in a separate folder and copied in afterwards.

## 2. Preview v56, verified in a real browser

The development preview (v56, claude.ai) was opened in Chrome on a Linux computer (Intel UHD 630). It is a
**development build inside claude.ai**: service workers are not allowed there, so it can never prepare offline play,
and its Settings correctly say "Development build". This was not bypassed.

| Checked | Result |
|---|---|
| three.js | Loaded from the game's own files (the published code contains no CDN address; the 3D scenes rendered) |
| Sunlit island in 3D | Rendered. 59 fps at rest, 35–42 while panning, 59 with Battery Saver |
| Heartwood battle in 3D | Rendered. Auto 44 fps, High 54.6, Balanced 48.5, Battery Saver 29–30 (capped). "Save untouched" |
| Islands 2–4, building models, 2D fallback | **Not checked in the preview**: the preview's save is a near-empty test save; reaching the other islands needs developer scenarios that replace it, and the preview serves model files under a different name. These are covered by the Chromium tests (`browser-offlineplay22b` §1 draws all four islands offline; `browser-offline22a` §3 the 2D island) |
| Network and console inside the preview | Not visible to the browser tools (the game runs in a sandboxed frame) |

## 3. Download size

Phase 22A downloaded every file to every device: 15.30 MB. Phase 22B downloads only what the device uses.

| | Files | Uncompressed | gzip | Brotli |
|---|---|---|---|---|
| Core | 200 | 4.98 MB | 2.39 MB | — |
| Standard detail (phones) | 3 | 1.79 MB | — | — |
| High detail (computers) | 3 | 7.66 MB | — | — |
| Battery Saver detail | 3 | 0.88 MB | — | — |
| **A phone's download** | 203 | **6.78 MB** | **3.83 MB** | **3.48 MB** |
| Everything | 212 | 15.32 MB | 9.58 MB | — |

The 6 MB target was a target, not a limit. Over the network a phone now transfers about **3.5–3.8 MB** (Vercel
compresses text files; models and portraits are already compressed). Stored on the phone it is **6.8 MB**, against
**15.4 MB** in Phase 22A (Chromium's `navigator.storage.estimate`; Safari may count differently).

Not done, deliberately: minifying the game's code (2.58 MB of the core) would save about 1 MB stored but very little
transferred (code compresses well already), and would mean the shipped code differs from the code the 95 test suites
exercise. Recommended for Phase 23A with its own verification. No model, texture or portrait was reduced.

## 4. Quality packs

- **Which pack.** Touch devices use Standard detail at every quality setting (as in 22A). Computers use High detail at
  High, Standard at Balanced. Battery Saver uses its own models when that pack is stored.
- **Offline, a pack that is not stored.** The island uses the closest stored model (Standard, then Battery Saver, then
  High), so automatic performance protection keeps working offline. With no pack at all the island draws its
  built-in buildings (as when a model fails in 22A).
- **High detail chosen offline without its pack (computers).** The setting stays where it was and a message says why:
  "High detail is not stored for offline play yet, so the game stays on Balanced detail. Download it in Settings when you are online."
- **Integrity and versions.** A pack belongs to one build (`aminas-pack-<build>-<pack>`), every file is checked, and a
  pack whose check fails is discarded alone: the core stays ready. A pack is never mixed with another build's core.
- **Readiness in Settings.** "Core game ready offline"; each pack "Ready offline", "Downloading… n of m files", "Not
  downloaded (size)" with **Download**, "Waiting to download" or "Download failed"; "Keep every detail level offline (8.5 MB
  more)"; storage used, and whether the browser marked it persistent.

Screens: `docs/audit22b/p22b-settings-offline.jpg`, `p22b-update-ready.jpg`.

## 5. Updates

| State | What the player sees |
|---|---|
| Downloading | "Update downloading", n of m files; "The current version keeps working" |
| Ready | "Update ready" with **Restart to update** and **Later** |
| Failed | "Update could not be prepared" (with "the device is short of storage" when that is the cause); tried again after 1, 5 and 15 minutes; the working version is untouched |
| Refused | The reason: finish the dungeon or trial, close the open window, close the other Aminas windows |

Rules, each covered by `browser-offline22b` §2–§3:
- The new version is downloaded into its own caches; files that did not change are **copied from the working
  version** (an update that changed four code files downloaded 5 files and 0.3 MB, and copied 198).
- An incomplete or failed version is deleted and never served.
- **Restart to update** works only on the title screen or the island, with no dungeon or trial run, no battle, no
  scene playing and no window open but Settings, after the save is written, and only when this is the only game
  window. The service worker checks the window count itself. Nothing is ever forced.
- **Later** leaves it waiting; it is used the next time the game starts with no other game window open.
- After an update the previous version is kept. If the new version's files are later found damaged, the previous one
  opens instead — only if it uses the same save schema. A third version removes the oldest.
- A first visit has no controlling worker (browsers do not hand a page to a worker it did not load from). There the
  browser activates an update at once; the running page keeps its code, and **Restart to update** simply restarts.

## 6. Update recovery (Chromium, `browser-offline22b` §3)

| Scenario | Result |
|---|---|
| Server error (500) on a changed file | Update fails, nothing kept, working version opens offline with the save and the 3D island |
| A corrupted file | Same |
| A missing file (404) | Same |
| Connection lost mid-update | Same |
| Storage full (Chromium quota override) | Same, and the message says the device is short of storage |
| Browser closed while preparing, then reopened | Preparation starts again and completes |
| New version's stored files damaged, offline | The kept previous version (same schema) opens, with the save |
| Two game windows | Restart refused: "Close the other Aminas windows or tabs first" |
| Reopening an older cached version | Never happens by itself; the fallback above is the only case, and it requires the same save schema |

**Browser limits.** If iOS removes the site's data (storage pressure, the user clearing it, deleting the Home Screen
icon), the offline copy and the save in that context are gone, and nothing in a web app can recover them; the save
export is the only protection. A first launch with no connection cannot start at all.

## 7. Storage and cleanup

- Only caches named `aminas-app-*` and `aminas-pack-*` are ever deleted, and only those of builds other than the
  current one and the previous one. `aminas-meta` (a 1 KB record), other sites' caches and every save are untouched.
- Growth is bounded: at most two versions are kept.
- Measured (Chromium): one version 6.9 MB on a phone; while an update is prepared beside it 13.7 MB; bytes actually
  stored with two versions after a second update 13.6 MB. (Chromium's estimate keeps reporting freed space for a
  while: 20.5 MB.)
- Once offline play is ready, the game asks the browser once to keep its storage (`navigator.storage.persist()`).
  Browsers decide silently; nothing promises iOS keeps the data.

## 8. Saves across versions

- The save schema stays 6; no migration was needed.
- **Newer saves.** Until now, a save written by a newer version (higher schema) was treated as damaged by an older
  version: moved aside, then replaced by the backup. Now the older version does not open it, does not save over it,
  does not move it, and says so on the title screen (`p22b-newer-save.jpg`). Continue and New Game explain instead of
  starting. Importing a save file still works.
- Tested through a failed, an interrupted and a successful update with seven saves: a new campaign, a finished
  campaign, Mastery and Resonance Stars, Starlight and cosmetics, buildings, trial records, Elite and Ascended
  records, achievements (`browser-offline22b` §4). Each loads and saves unchanged.

## 9. Safari and the Home Screen app

On iPhone they keep separate storage. The game now:
- says in Settings which one this save belongs to and when it was last exported;
- explains, under **Moving your save**, how to export in one and import in the other (`p22b-moving-save.jpg`);
- no longer says that adding to the Home Screen keeps the save safe from clearing; it says iOS can still remove
  website data when space runs short;
- shows a one-line export tip on the title screen when a game past the opening has not been exported for 14 days.
  No pop-ups.

Simulated with two separate Chromium storages (`browser-offline22b` §5): export in one, import in the other and
back; the file is checked before anything changes; damaged, cut-short and edited files are refused; overwrite asks
for confirmation and keeps the replaced save for Undo. No cloud save or synchronisation was added.

## 10. Offline gameplay

Every check is a browser interaction with the network off (`browser-offlineplay22b`). Where a battle is ended
quickly by setting the foe's health to zero, the test says so; Survival waves are won by a real attack on a foe left
at 1 HP.

| System | Offline |
|---|---|
| Opening from the offline copy | ✓ |
| The four islands in 3D | ✓ |
| Campaign battle, the dungeon's guardian, The Two Keys | ✓ |
| Exploration, collection, feeding, evolution, breeding, hatching | ✓ |
| Crafting, move upgrade, building | ✓ |
| Daily tasks, the Codex | ✓ |
| Starlight shop, buying and wearing a cosmetic | ✓ |
| Advanced trial (with Mastery XP), Elite trial, standard and Ascended rematch | ✓ |
| Survival | ✓ |
| Island Defence (local opponent), Hide & Seek round (computer players) | ✓ |
| Save export and its check | ✓ |

**Extended session** (about 5 minutes of play, offline): 12 island transitions, 36 battles, 3 dungeons cleared, 10
Survival waves, 3 purchases, 3 day changes, the game backgrounded and brought back, closed and reopened 3 times;
the save intact each time; no page errors; the game requested nothing from the server. From the end of the first
round to the end: page elements +59, island geometries +2, JavaScript heap +11 to +14 MB across runs (after garbage
collection). The heap growth is within the test's limit but is not explained; it is listed under limitations.

Chromium's offline emulation does not cover the browser's own check for `/sw.js` on reload; those requests are the
browser's, and are excluded and counted separately.

## 11. Device clock

| Timer | Protection |
|---|---|
| Daily tasks | Never go back a day (17D, unchanged) |
| Moon Shrine moonlight | Its day never comes back (17C, unchanged) |
| Eggs (hatching, breeding) | Never further away than the longest incubation (unchanged) |
| Habitat and building production | **New:** the game's clock holds at the latest time seen; turning the clock forward, collecting, turning it back and forward again pays nothing twice |
| Daily gem exchange | **Fixed:** it reset on any change of date, including backwards and time-zone moves westward; now a new allowance needs a later day |
| Rare encounters, offline accrual, daily limits | Follow the same clock |

Tests: normal time, clock forward (pays, as a local game cannot tell it from real time), clock back (held), more
than 72 hours back (accepted as a real correction, so a phone with a wrong date is not held for days), the same save
opened in London, Tokyo and New York (never held: the clock counts milliseconds, which time zones do not change), the
2026 daylight-saving changes, and going back online.

Limits: moving the clock forward cannot be detected without a server. Crossing time zones westward can mean waiting
for the next local day for the gem exchange or daily tasks; nothing is taken away.

## 12. Reconnecting

Reconnecting mid-battle in an Elite trial (`browser-offlineplay22b` §4): the battle and the trial carry on exactly
where they were; resources, Mastery, cosmetics, Elite records and buildings unchanged; an update found on
reconnecting downloads and waits, and a reload does not activate it.

## 13. Release build

`node tools/build-release.js` writes `dist/`: `index.html`, `build-info.js` (build id, core size, packs, save schema,
version, channel), `asset-inventory.json` (every file with SHA-256, size, gzip size and pack), `sw.js`, the manifest
and icons, the three.js licence. `DEV_TOOLS` is false; the prototype roster and benchmark are left out; there is no
external dependency and every path is relative. `tools/validate-release.js` runs after every build and checks the
inventory, hashes, packs, channel, schema and that no game module imports from the network.

Options: `--channel dev|test|rc|prod`, `--approved` (required for rc and prod), `--out`, and for tests only `--salt`
and `--touch`.

## 14. Version strategy

| Channel | Made by | Footer |
|---|---|---|
| dev | `--dev`, the preview | "v0.7.0-dev · provisional title · … · dev build …" |
| test | default release build (the Vercel testing deployment) | "… · test build xxxxxxxx" |
| rc | `--channel rc --approved` | "… · rc build …" |
| prod | `--channel prod --approved` | "… · prod build …" |

The version stays `0.7.0-dev` and the title stays provisional. No commercial version was assigned.

## 15. Vercel testing deployment — prepared, **not published**

`vercel.json` (in the repository root):
- build command `node tools/build-release.js --channel test`, output `dist`, no framework, no install step;
- `sw.js`, `index.html`, `build-info.js` and the inventory are never cached by the browser; `sw.js` is served as
  JavaScript with `Service-Worker-Allowed: /`; models as `model/gltf-binary`; the manifest as
  `application/manifest+json`;
- every response says `noindex, nofollow`, `nosniff` and `no-referrer`.

**What the project owner would do, once approved:**
1. In Vercel, **Add New → Project**, import `brandonnamara/Aminas`. Create a **new** project (for example
   `aminas-test-<random>`); do not reuse an existing project.
2. Settings → Git → **Production Branch: `p22b-offline-completion`**. Every push to that branch then updates the same
   stable address (`https://<project>.vercel.app`), which is what an installed-app update test needs. Preview
   addresses change with every deployment and are not valid for that test.
3. Leave the framework as "Other"; `vercel.json` supplies the rest.

**Access protection.** Vercel Authentication requires a Vercel sign-in. An iPhone Home Screen app has its own
storage, separate from Safari, so it would need to sign in itself, and an expired sign-in would block the background
update checks. Password Protection is a paid add-on. Neither is recommended for this test. The practical choice is
an unguessable project name with `noindex`, treating the address as **public**: anyone who has it can open the game.
There is nothing private in it (no accounts, no server, saves stay on the device).

The Vercel connector in this workspace is read-only and was not used to create anything.

## 16. Installed-app update test (waits for hosting)

Once the address exists: install build 1 on the iPhone, prepare offline play, then push a second build to the same
branch. The app should show "Update downloading", then "Update ready"; Later keeps build 1; Restart to update
switches; the save is unchanged; offline still works. See the iPhone checklist, section 30.

## 17. Performance against 22A

Chromium + SwiftShader on localhost as a phone; `docs/audit22b/perf.json` (`node tools/p22b-perf.js <22A worktree>`).

| | 22A | 22B |
|---|---|---|
| Phone download | 15.30 MB (9.57 gzip) | 6.78 MB (3.83 gzip) |
| Served on a cold first load (page, island, offline copy) | 18.8 MB | 10.5 MB |
| Stored for offline play (one version) | 15.4 MB | 6.9 MB |
| Cold load: title / 3D island | 427 / 2,372 ms | 399 / 2,197 ms |
| Offline copy ready after the island | 8.4 s | 9.3 s |
| Cached load: title / island | 315 / 1,202 ms | 309 / 1,199 ms |
| Offline load: title / island | 737 / 1,578 ms | 806 / 1,565 ms |
| An update with one changed file: downloaded | 15.3 MB | 0.1 MB |
| Other detail packs on request | — | 8.5 MB in 0.3 s (localhost) |
| Island transitions, median / max | 2,648 / 4,960 ms | 2,579 / 5,273 ms |
| After 10 transitions: draw calls, triangles | 77, 143,901 | 77, 143,901 |
| Geometries, textures, page elements, heap | 164, 4, 2,752, 51.3 MB | 164, 4, 2,732, 51.5 MB |
| Frames in 20 s at rest | 1,122 | 1,077 |

22A's update time is not given: its page has no update state for the tool to wait on. Battle frame rates were
measured in the preview (section 2), not here. The rendering figures are identical, as expected: no renderer changed.

## 18. Regression

Final: **95 suites, 3,638 passed, 0 failed, one uninterrupted run of 104 minutes** on `78aad7a`. The first
final run (`0c9484f`) had one suite crash on a test timing fault (an update requested before the page had registered
its service worker); the test now waits for the registration, and the whole regression was run again. Details and
every changed test: `docs/audit22b/regression.md`.

## 19. iPhone checklist

`docs/IPHONE-CHECKLIST.md`, section 30 (12 steps). The owner does the physical testing; no iPhone result is claimed.

## Known limitations

- Nothing here ran in Safari or on an iPhone. Safari's storage, service-worker and Home Screen behaviour can differ.
- The claude.ai preview cannot test offline play, installation or updates at all.
- iOS can remove a web app's data; the save export is the only protection, and the game says so.
- A first launch with no connection cannot start.
- Forward clock changes cannot be detected.
- The heap grows by 11–14 MB over the extended offline session (after garbage collection, no growth in page
  elements or geometries). Not explained yet.
- The game's code is not minified (section 3).
- No hosting exists yet; the installed-app update test (section 16) has not been done.

## Recommendations for Phase 23A

1. Owner approval of the Vercel testing project, then the installed-app update test on an iPhone (checklist §30).
2. iPhone results for sections 29 and 30 before any further offline work.
3. Investigate the extended-session heap growth with a heap snapshot comparison.
4. Optional code minification with a dedicated test pass on the minified build.
5. Decide whether the export reminder interval (14 days) suits real play.
6. Only after the above: release-candidate planning (channel `rc`), which needs the owner's approval.
