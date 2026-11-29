# Phase 21C — Elite Endgame & Final Gameplay Refinement

Branch `p21c-elite-endgame`, from `ceffe30` (Phase 21B). Production `main` (`0fc9e368`) is untouched and nothing was
merged. The Phase 16A opening stays off by default. No physical iPhone was used: every number here comes from rule-level
simulation, Node tests or headless Chromium with software WebGL (SwiftShader).

## What was built

- **12 Elite trials.** Duo, Endurance and Tactical on the four Island Boss dungeons (The Heartwood, The Elder Root, The
  Cooling Forge, The Threshold). Every foe at a fixed level 60; separate records; 25 Starlight each, once.
- **The Waywarden's Tactical Trial, corrected.** No level restriction: in its trial the Waywarden stands at level 60,
  charges Root Crush and keeps its two barriers. The ordinary encounter is unchanged; old completions are kept.
- **Every Tactical Trial opens ready (all 40, and Elite).** The guardian is already charging when the battle starts,
  and a barrier guardian starts with its barrier up. The warning is on screen at once. No more holding back.
- **4 Ascended rematches.** The Heartwood Stag, The Forest Crown, The Forge Heart and The Two Keys, at level 60 and
  "relentless" (a warned charged move every second turn), each with a new tactic. Separate records; a title and 40
  Starlight on the first win.
- **Ascended look.** A prismatic edge glow and eight drifting motes in battle (still with Reduce Motion, gone on Battery
  Saver), a prismatic halo on the boss, gold-to-violet result card. Original models kept.
- **Prestige rewards.** Four Ascended titles, "Elite of the Four Isles" (title and emblem) for all 12 Elite trials,
  and the **Ascendant Light** aura for all four Ascended bosses (earned, never sold). No stats, no new currency.
- **Six side-mode achievements** (three Island Defence, three Hide & Seek), plus four Elite/Ascended ones.
- **Hub integration.** Elite progress on the hub card and the trial list (E marks), an Elite box on the four
  dungeons, Standard | Ascended tabs on the rematch screen, locked states, reward previews.
- **Touch.** Controls a quarter or more hidden under a list edge take direct hits only; scroll padding on the lists;
  dungeon list rows drawn at 44 px.
- **Repeat Elite runs pay Mastery at the approved 75% floor** (first attempts in full), so they do not outpace
  Survival.

New files: `src/elite21c.js` (rules, 26 KB), `src/ui-elite21c.js` (17.5 KB), `src/ui-elite21c.css` (3.5 KB),
`tests/elite21c.test.js`, `tests/browser-elite21c.test.js`, `tools/p21c-sim.js`, `tools/p21c-perf.js`,
`tools/p21c-heap.js`, `docs/audit21c/`. Small edits: `src/ui2.js` (exports the battle warning; Ascended halo),
`src/3d/runtime.js` (the `ascend` hue), `src/ui-endgame21b.js` (achievement filter, palette, one picker line),
`src/endgame21b.js` (one result line), `src/ui-touch21a.js` (list edges), `index.html` (three tags).

## 1. Setup and baseline

The approved 3,349-check Phase 21B regression (0 failed) is the baseline. Everything approved in 21A and 21B is kept:
the 120 trials, standard rematches, the hub, Mastery (20 ranks, Resonance Stars, the 75% floor), Survival XP, cosmetic
prices, the 1,200 existing Starlight, companion auras, touch improvements and the developer restrictions. No campaign
enemy configuration changed: the Elite and Ascended configurations are applied only for the length of a call, and a
test checks the campaign data byte-for-byte after Elite battles.

## 2. Endurance (the approved −40% rule)

Endurance keeps 21B's rule (no after-battle mending; the springs between sections restore half). It is explained
before entry in both pickers: "No health is restored after each win; only the springs between sections restore half.
Healing moves and synergies work as usual." Consistency, checked by tests:

- all ten battles of an Elite Endurance trial carry health exactly as the battle ended it (`elite21c` §3);
- The Two Keys' two stages are one battle, so health carries inside it, in the standard trial, Elite and Ascended
  (`elite21c` §2, §7; browser §2).

## 3. Elite trials

| | |
|---|---|
| Where | The four Island Boss dungeons: `heartwood`, `v_elderroot`, `o_forge`, `c_threshold` (12 objectives) |
| Entry | Campaign complete (the same gate as 21B's endgame); the dungeon cleared |
| Foes | Each battle's own foe, moves and mechanics, at **level 60**, Elite tier ×1.3 health and attack; a boss's health multiplier capped at 1.8 |
| Party | No level restriction or scaling: your levels never change the foes. Equipment allowed (restrictions proposed below) |
| Records | `e21.elite[dungeon][trial]`, separate from the standard trial's tick |
| Reward | 25 Starlight once per trial (300 in all); Mastery as usual |
| Indicators | "Elite" badge, Elite box, picker rules, "Elite …" on the battle line and the result card, E marks in the trial list |

**Future option (not built): equipment restrictions.** An "Elite: no rare gear" or "common gear only" modifier would be
a flag on the attempt checked at start (like Duo's party size), with its own record. The sims show it is not needed
for balance: the no-rare-gear profile does as well as the uncommon one.

## 4. Elite balance simulations

`tools/p21c-sim.js` (real rules, scripted agent; 4 fights × 2 seeds per cell; not real play; `docs/audit21c/sim.json`).
Profiles: newly 60 (no gear, moves Lv 1), experienced (uncommon gear, Lv 3), upgraded (epic gear, Lv 5), no rare gear,
imperfect play, two Aminas, defensive (Terraflora, Zeep, Acinus), basic attacks only, other elements (Zephyr, Umbrit,
Kairyu), and **one guard** (Terraflora, Lumifern, Emberix) and two **guard pairs** for Duo.

Success rate:

| Elite | newly 60 | experienced | upgraded | no rare | imperfect | basic | other elements | defensive | one guard | guard pairs |
|---|---|---|---|---|---|---|---|---|---|---|
| Heartwood Duo | 100 | 100 | 100 | – | – | – | – | 100 | 100 | 100 / 100 |
| Heartwood Endurance | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | – |
| Heartwood Tactical | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 100 | 100 | – |
| Elder Root Duo | 0 | 0 | 0 | – | – | – | – | 100 | 100 | 100 / 100 |
| Elder Root Endurance | 13 | 100 | 100 | 100 | 100 | 0 | 100 | 100 | 100 | – |
| Elder Root Tactical | 0 | 0 | 75 | 50 | 13 | 0 | 25 | 100 | 100 | – |
| Forge Duo | 100 | 100 | 100 | – | – | – | – | 0 | 0 | 0 / 100 |
| Forge Endurance | 63 | 100 | 100 | 100 | 100 | 25 | 100 | 100 | 100 | – |
| Forge Tactical | 0 | 13 | 13 | 13 | 13 | 0 | 13 | 100 | 88 | – |
| Threshold Duo | 0 | 100 | 100 | – | – | – | – | 100 | 100 | 100 / 100 |
| Threshold Endurance | 50 | 100 | 100 | 100 | 100 | 0 | 100 | 100 | 100 | – |
| Threshold Tactical | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 100 | 100 | – |

What it means:

- **Achievable with reasonable preparation, no rare Amina.** A team with **one guard Amina** completes 11 of 12 at
  88–100%. Every guard Amina (Terraflora, Sylvaneer, Acinus, Zeep) is common, found in the Sunlit Meadow or the Dusk
  Grove. No rare equipment is needed (the no-rare profile matches the uncommon one).
- **Composition matters, as intended.** Elder Root Duo fails for Lumifern + Cannonis and passes for any guard pair.
  Forge Duo fails for Terraflora pairs (Nature into the Forge's Fire) and passes for Zeep + Emberix. The pickers warn
  when a party has no answer.
- **Tactical needs an answer.** Trios without a guard, a resister, a soak or a stun fail, as in 21B. Not a regression.
- **Newly 60 with no gear struggles** on Endurance (13–63%) and some Duos: Elite is meant to need preparation.
- **No health inflation.** Elite health is ×1.3 (the Elite tier), the boss multiplier capped at 1.8. Largest unguarded
  charged hit in Elite: 62% of the target's health (Forge Tactical, other elements); for prepared teams usually 21–45%, up to 55% for newly-60 teams.
- **The 400-battle campaign is unchanged** (data check above; `campaign20d`, `celestial20c` and the rest pass).

## 5. The Waywarden's Tactical Trial

**What it had (investigated first).** Level 4, no charged move, two barriers (`mech: barrier`). 21B's objective was
"break both barriers with special moves". Any Amina above level 4 defeated it in one blow before a barrier went up, so
21B required a level-3–4 party (sims: 100% at levels 3–4, 0% at 5 and above).

**Choice.** Its existing mechanic alone cannot make a meaningful objective for a strong party, so it gets a
**trial-exclusive** configuration, used only in its Tactical Trial:

- level 60, health multiplier up to 1.5, **Root Crush** (an existing Earth charged move) and its own two barriers;
- it opens ready (Root Crush charging, the first barrier up);
- objective: "answer Root Crush once, break its barriers with special moves, then win."

Results: 100% for every profile, in 2–3.3 turns (sim), and a real level-60 guard fight on the battle engine meets it
with no holding back (`elite21c` §4). The ordinary Waywarden is unchanged (level 4, no charged move). A completion of
the 21B version stays recorded (tested on load). The level warning in the picker no longer appears.

## 6. Tactical integrity audit (all 40)

| Check | Result |
|---|---|
| Counters described correctly | Every requirement names real moves; resistances are read from the move's element (`E.resists`) |
| Guard priority | A slower guard still takes a faster guardian's charged hit guarded, and it counts (battle engine) |
| Soak counted only when effective | Only when it makes the guardian hold; a soak on a guardian that already held does not count |
| Stun counted only when effective | Only a stun that staggers it while charging; a stun outside a charge does not count |
| Switching | Switching in a resister answers; switching to a non-resister does not, and is reported unanswered |
| Failures communicated | The result card names the move that landed, the stage, or "fell before its charged move landed" |
| Defeated before its move | No credit; the card says so and now tells the player to answer on the first turn |

**The delay on early guardians, fixed without weakening the requirement.** In 21B a much stronger party had to hold
back (up to 24 held turns on some Starter guardians at level 60). Now every Tactical guardian **opens ready**: already
charging, its barrier up, the warning shown at once. The requirement is unchanged (it must still be answered). Sim, all
40 at level 60 with a guard team: **100% on all 40** (21B: 97%), **0.32 held turns per fight** (21B: 0.9; much worse
without a guard). Teams without an answer still fail (24%; 21B 29%), now mostly in one turn, with the reason shown.
No hidden failures: the attempt fails visibly the moment a move lands unanswered, as in 21B.

## 7. Ascended rematches

| Boss | New tactic | Health × (campaign) | Attack × |
|---|---|---|---|
| The Heartwood Stag | Element shifts every 2 turns (was 3); Prismfall cannot be resisted | 2.6 (2.2) | 2.5 (a second-stage form, weak at 60) |
| The Forest Crown | Three barriers (¾, ½, ¼), each announced | 1.9 (2.25) | 1.8 |
| The Forge Heart | Its barriers plus steam every 3rd turn (slows both sides) | 1.7 (1.75) | 1.8 |
| The Two Keys | Two barriers on each Key; the Shadow Key enters charging | 1.15 each (0.95) | 1.8 |

All at level 60 with the Ascended tier (×1.3 health). **Relentless:** after an Ascended boss releases its charged move
it charges again at once, so a warned charged move comes every second turn (a campaign guardian: every third).

- **Unlock:** after the campaign; a boss is open once beaten in the campaign. Selected on its own tab.
- **Records:** `e21.rmA`, separate from the standard rematch; best turns and health left.
- **Rewards:** first win 40 Starlight and a title; nothing else. No scene, no unlock, no item (the Keeper's Emblem is
  never given again), no campaign record change (tested).
- **Warnings:** every charged hit is announced a turn ahead (14 turns of relentless Forge Heart: every hit warned).
  Largest unguarded charged hit: 40–68% of the target's health; none defeats a full-health Amina from one hit.
- **The Two Keys:** one continuous battle, health carried, the Shadow Key entering charging; a Stage II defeat
  restarts the whole encounter (rule test and on screen).

**Balance (sim):** wins 100% for every profile except basic attacks on The Two Keys (13%). Health left for a newly-60
team: Heartwood 58%, Forest Crown 30%, Forge Heart 43%, Two Keys 28%; experienced 42–70%; a team with one guard 94–100%.
They are hard for unprepared teams and comfortable when the warnings are answered: strength through tactics.

## 8. Ascended look

CSS-only: `#battle.c21-ascended` adds an inset prismatic edge glow and eight drifting motes; the boss's halo uses the
new `ascend` hue (gold ↔ violet, `src/3d/runtime.js`). Original models are kept. Reduce Motion: the motes hold still.
Battery Saver: the motes are not drawn (browser §2). Cost: no extra draw calls (perf §13).

## 9. Reward overview

| Reward | For | Stats | Repeatable |
|---|---|---|---|
| 25 Starlight × 12 | Each Elite trial, once | – | No |
| 40 Starlight × 4 | Each Ascended boss, first win | – | No |
| Titles: Heartwood Ascendant, Crown of the Wilds, Forgeborn, Keeper of Both Doors | Each Ascended boss | None | No |
| Title and emblem: Elite of the Four Isles | All 12 Elite | None | No |
| Ascendant Light (aura) | All four Ascended | None | No (never sold; price 0, not in the shop list) |
| Achievements (10) | See §11 | None | Records only |

New one-time Starlight: **460** (300 + 160). With the existing 1,200: **1,660**, 51% of the unchanged shop (3,260).
No prices changed. The aura is shown in the shop as "Ascended ×4" until earned. Tests: prestige rewards change no
combat statistic; a forged title or aura without the record is removed on load.

## 10. Activity balance (Mastery XP per member per minute)

Sim at 4.5 s per turn, 12 s per battle, 30 s per attempt; a prepared team with one guard. 21B rows are 21B's sim
(rules unchanged for those activities).

| Activity | XP/min | Notes |
|---|---|---|
| Survival to wave 20 / 40 (21B) | 617 / 636 | The fastest repeatable activity, by design |
| Elite, first attempt | 235–840 | Heartwood Duo/Endurance highest (short fights) |
| **Elite, repeat** (75% floor) | **162–620** | Heartwood Duo/Endurance 620: on a par with Survival, not above Survival 40 |
| Ascended | 278–465 | First and repeat alike (no reward on repeats) |
| Standard rematches (21B) | 224–524 | |
| Standard trials (21B) | 99–469 | |
| Campaign replays (21B) | 68–203 | |

Before the repeat rule Elite Heartwood Duo reached 798–840 XP/min on repeats, well above Survival. With it, nothing
repeatable exceeds Survival 40; Heartwood Duo and Endurance sit within 1–3% of it. Failures: Elite Forge Duo 4 of 4
with this team (composition), Forge Tactical 1 of 4. **No farming:** all Starlight is one-time, and Mastery pays at most
the existing rates. **No daily caps** were added.

## 11. Side-mode achievements

| Achievement | Mode | Counts | Retroactive |
|---|---|---|---|
| Held the Line (5) | Island Defence | Defences held | From the save's defence log, once (only what the log shows) |
| Not One Fell (1) | Island Defence | A defence held with all three standing | From now (no reliable record) |
| Raider of the Isles (25) | Island Defence | Raids won | Yes: the raid counter kept since Phase 17D |
| Keen Eyes (3) | Hide & Seek | Full rounds won as the Seeker | From now |
| Unseen (3) | Hide & Seek | Full rounds survived as a hider | From now |
| Regular at the Hollow (15) | Hide & Seek | Full rounds played | From now |

Rounds that are skipped to their results or left early are marked and never count. Nothing is invented: the defence log
is capped in length, so an older save may show fewer held defences than it really had.

## 12. Save integrity

Tested (`elite21c` §10, browser §1): Elite records and Ascended records refused on saves that are not complete; forged
records (wrong dungeons, unknown trials, unknown bosses, a "first win" with no win) cleaned on load; titles and the aura
without the wins removed and taken off the Amina; an Elite attempt saved between battles kept and completable;
**closing mid-battle still voids an attempt**; **backgrounding mid-battle does not** (the battle continues, the attempt
stays valid); an Elite flag on a run outside the four dungeons voids that attempt; export/import keeps an Elite
attempt; Ascended records and titles survive export, import and repeated loading unchanged; achievements are recorded
on load; every reward is paid once (a battle resolved twice pays nothing).

## 13. Performance (Chromium + SwiftShader; not an iPhone)

**Against 21B** (`browser-celestial20c` with `PERF_OUT`, run on `ceffe30` and on 21C one after the other):
identical draw calls, triangles, geometries, textures and GPU memory on all four islands, all tiers and all four boss
battles; load and frame times within run-to-run noise (software rendering is 100–200 ms a frame in battle on both).
Files: `docs/audit21c/perf-compare-21b-rerun.json`, `perf-compare-21c.json`.

**What 21C adds** (`tools/p21c-perf.js`, `docs/audit21c/perf.json`):

| | Draw calls | Triangles | Notes |
|---|---|---|---|
| Standard rematch (Forge) | 36 | 25,978 | |
| Elite battle (Forge, battle 1) | 25 | 20,994 | an ordinary foe at level 60 |
| Ascended (Forge) | 35 | 25,976 | motes and edge glow are CSS, no draw calls |
| Two Keys Ascended, after Stage II | 35 | 30,818 | the Shadow Key's model added, as in the campaign |
| Island with the Ascendant Light | 30 | 109,686 | same as another aura; 6 / 4 / 0 motes by tier; 2D island too |

- Menus: the Elite dungeon screen, Ascended tab and trial list draw in 85–135 ms (median), like 21B's.
- Repeated sessions: 12 Ascended battles and 12 Elite attempts left 3D geometries, textures and page nodes where they
  were (nodes 2,412 before and after).
- Memory: `tools/p21c-heap.js`, 30 Ascended battles: 37 MB at the start, 46 MB after 10, **46 MB after 20 and 30**
  (the first battles fill model caches; no climb after). The long perf session rose from 37 to 90 MB with all its
  measurements; 21B's equivalent session rose from 37 to 104 MB.
- These are software-rendering figures. iPhone frame rate, battery and heat need the checklist (§17).

## 14. Touch

**The remaining controls under 44 px at list edges (from 21B).** Investigated: every one is a full-size control cut
off by the edge of a scrolling list (the "None" title chip, trial-list rows, dungeon rows). Fully shown, each measures
44 px or more. Real risk: a tap near the list edge being redirected to a control that is mostly out of sight.
Changes:

- a control a quarter or more hidden by a list edge takes **direct hits only** (no redirected taps); one whose centre
  is hidden was already not offered;
- `scroll-padding-block: 12px` on the lists, so a control scrolled into view stops clear of the edge;
- dungeon list rows are drawn at 44 px (were 42; the row at a list edge measured 42–43).

On the 21C screens at five iPhone sizes (183 controls): **no overlapping tap areas; every fully shown control 44 px or
more** (median 44); 16 cut by a list edge, 12 of them direct-hit only. 21B's screens report 7 controls under 44 px; the ones
checked (the title chip, trial and dungeon rows) are all cut off by a list edge. The risky-control protection is unchanged (Leave, Restart and the Ascended
"Again" need direct hits). File: `docs/audit21c/touch.json`.

## 15. Regression

Full run (`tests/run-all.js`, nothing else running, code fingerprinted unchanged from start to end, 94 minutes):
**89 suites, 3,458 passed, 2 failed.** The two failures were Phase 21A shop assertions that 21C changes on purpose:
the aura category now holds the earned, unpriced Ascendant Light. The test was updated to the 21C design without
loosening it, and that section was rerun: 20 passed, 0 failed. Every check now passes (3,460 = 21B's 3,349 + 75 + 36).
This is one full run plus one rerun section, not a single clean run. An earlier full run was abandoned after a
mid-run edit briefly broke `src/ui-elite21c.js`; it is not counted. Details: `docs/audit21c/regression.md`.

## 16. Developer tools audit

With `D.DEV_TOOLS = false` (browser §5): no test scenarios (the 21C ones are only added when `DEV_TOOLS` is on); a
level-60 party on an unfinished save cannot open Elite or Ascended; `R.C21` has no grant, unlock or developer
function; the Ascended tab offers nothing to challenge. 21B's audit (§21 of `PHASE21B.md`) still holds.

**What remains reachable in a release build.** Anyone can open the browser console and edit `localStorage` or call
the game's functions: this is a single-player, offline-first web game with no server, so there is **no server-grade
anti-cheat**. What the game does: rejects records a save could not have (§12) on load, pays every reward once, and
keeps developer shortcuts out of release builds. `R.M21._simOff` (21A, used by the sims) only lowers rewards.

**Release exclusion recommendations.**
1. Set `DEV_TOOLS = false`.
2. Drop `src/bench.js`, `src/voxel-proto15.js` and `src/voxel-proto15d.js` (about 93 KB).
3. Do not deploy `tests/`, `tools/`, `docs/` or `godot/` (3.9 MB): none is loaded by `index.html`.
4. Give `index.html` a real title ("Aminas: Light & Shadow"; it is still "Aminas UI 8").
5. Run the browser suite once on the release build.

## 17. iPhone checklist

`docs/IPHONE-CHECKLIST.md` is now v54 (the preview is v55) with sections 23–28 (Elite trials, Ascended rematches, prestige rewards,
side-mode achievements, touch on the new menus, extended combat with battery, temperature, safe areas, backgrounding
and saves), two new test scenarios, and 21B's "strong party" line updated.

## 18. Phase 22 handover: dependency audit

| Item | Finding |
|---|---|
| External JavaScript | **three.js 0.170.0** only, from `cdn.jsdelivr.net` as ES modules (`three`, `GLTFLoader`, `BufferGeometryUtils`, `+esm`), imported by `src/3d/*.js` on demand |
| Other external requests | None. No analytics, fonts, APIs or sockets. Browser test with every outside host refused: the only host asked for is `cdn.jsdelivr.net` |
| Fonts | System fonts only (`ui-rounded`, SF Pro Rounded, Nunito if installed, system-ui) |
| Images | 124 WebP (portraits, library), plus SVG generated in code |
| Audio | None as files: all sound is synthesised with Web Audio |
| Models | 177 `.vox` voxel models; 9 GLB (three buildings × full / lite / saver), fetched from `assets/models` |
| Runtime fetches | Only GLB models (`src/3d/modelslots.js`, with a `.json` fallback) and local scripts |
| Save storage | `localStorage`: `aminas-light-shadow-save-v1`, plus `-backup` and `-corrupt`; export/import as a code or file |
| Manifest | None. `index.html` has a viewport meta and `theme-color` only; no icons, no Home-Screen manifest |
| Deployment config | None in the repository (no Pages, Netlify or Vercel files) |
| Service worker | None (not built, as instructed) |
| Size | `index.html` 8 KB, `src/` 3.3 MB, `assets/` 15 MB (models 11 MB): about 17 MB deployable, before excluding developer files |

**What works offline today** (three.js unreachable, tested in the browser): the whole game on its 2D art. The 2D
island, 2D battles, the campaign, trials, Elite, rematches, Ascended, saves, export and import all work. Lost: the 3D
island and 3D battle creatures (they fall back to 2D without an error). Once loaded, a session keeps working without
the network until the page is reloaded.

## 19. Phase 22 recommendations

1. **Vendor three.js 0.170.0** (three, GLTFLoader, BufferGeometryUtils) into `src/vendor/` and point the imports there.
   It is the only network dependency.
2. **A web app manifest** with icons and `display: standalone`, landscape, and the existing theme colour.
3. **A versioned service worker** (Phase 22, not now): cache-first for `index.html`, `src/`, `assets/`, keyed to a
   release version; prompt for updates between sessions, never mid-battle (an update mid-attempt must not void it).
4. **Model tiers:** cache the lite and saver GLBs by default; fetch the 3 MB full models only on High.
5. **Storage:** `navigator.storage.persist()` on the Home-Screen app; remind players to export (Safari may clear site
   data after seven days without a visit).
6. **Release build** as in §16; then the browser suite offline (network blocked after first load).
7. **Device pass** with the checklist, especially Ascended back to back and Elite Endurance for battery and heat.

## 20. Final gameplay feature inventory (feature freeze)

- **Islands (4):** Sunlit Sanctuary, Verdant Wilds, Obsidian Reach, Celestial Crown; building, production, decoration,
  travel, 3D and 2D.
- **Campaign:** 40 dungeons, 400 battles, 40 guardians, 4 Island Bosses (The Two Keys a two-stage finale), story
  scenes, Journal, defeat guidance, completion.
- **Aminas:** 21 lines with evolution stages, levels to 60, moves and move levels, equipment (gear sets), the Hatchery
  and breeding, the Collection and Codex.
- **Combat:** elements, charged moves with warnings, guard, soak, stun, switch, barriers, prisms, fields, synergies,
  3D and 2D battle art.
- **Endgame:** Resonance Mastery (20 ranks, Resonance Stars), Starlight shop (cosmetics, titles, decorations, auras),
  120 advanced trials, 12 Elite trials, 4 standard and 4 Ascended rematches, the Endgame hub, island companion auras.
- **Side modes:** Survival, Island Defence (defence and raids), Hide & Seek.
- **Achievements:** the existing set, endgame (21B), Elite/Ascended and side modes (21C).
- **Systems:** local saves with backup, export/import, settings (quality tiers, Battery Saver, Reduce Motion, 3D on/off,
  sound), touch-area system, developer tools (off in release).

Not in scope and not built: new islands, species, evolution stages, level caps, stat Mastery, currencies,
monetisation, multiplayer changes, story, the service worker, deployment.

## Known limitations

- **No physical iPhone testing.** All figures come from simulation or software WebGL.
- **Elite Tactical needs a guard, resister, soak or stun**, as 21B's Tactical did; trios without one fail (now in one
  turn, with the reason shown).
- **Some Elite Duos need the right pair** (Elder Root: any guard pair; Forge: not Nature). The picker warns of missing
  answers but does not predict elemental weakness.
- **Ascended is comfortable for a team with a guard** (94–100% health left in the sim). Its difficulty lies in
  answering every warning, which the scripted agent does perfectly; real players will miss some.
- **Heartwood Elite repeats are on a par with Survival** for Mastery per minute (620 vs 617–636).
- **Held defences before 21C** are counted only as far as the capped defence log shows; flawless defences and Hide &
  Seek rounds count from 21C on.
- **Closing the game mid-battle voids an attempt**, including iOS closing a background tab. Backgrounding alone does not.
- **One `browser-celestial20c` check failed once** in the `PERF_OUT` run on 21C; that run's full output was not kept.
  The suite then passed 42 / 42 on its own and again in the final regression.
- **No anti-cheat beyond save checks**: the game runs entirely on the player's device.
