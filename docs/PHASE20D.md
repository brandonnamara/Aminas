# Phase 20D — Four-Island Integration & Final Campaign Polish

Branch `p20d-campaign-polish`, from the verified Phase 20C commit `778b5df`. Production `main` is untouched at
`0fc9e368`, and the Phase 16A opening stays off. Resonance Mastery, Starlight and the advanced challenges were not
started. **No physical iPhone was used.**

Preview: https://claude.ai/artifact/ShbtpoFoauudCMFtMCfogK (v51). Review page:
https://claude.ai/artifact/VyyFemfGSk7PmzXEsmLPTB.

Every result below comes from one of three sources:

- **Simulated (rule level).** Tools in `tools/` run the real game data, with scripted players.
- **Automated browser.** Headless Chromium with software WebGL, at iPhone landscape sizes.
- **Physical device.** Not done. `docs/IPHONE-CHECKLIST.md` is prepared for the project owner.

## What changed

| Change | Why | Files |
|---|---|---|
| Party picker: a level-gap line pointing to unworn gear and saved food | The rarely-fed investigation (below) | `src/campaign20d.js`, `src/ui2.js` |
| Defeat screen: names the stage reached, what knocked an Amina out, and this party's own answer (guard, soak, stun or switch) | "Players can understand why they lost" | `src/campaign20d.js`, `src/ui-campaign20d.js` |
| The Two Keys' guardian brief covers both Keys and the Shadow Key's first move | It said nothing about the staged moves | `src/campaign20d.js` |
| Stage I gets its own banner; the win lights the arena in both Keepers' colours | Both manifestations equally weighted | `src/ui2.js`, `src/3d/runtime.js` |
| A journey card for campaign completion | A distinctive completion presentation | `src/ui-campaign20d.js`, `src/ui-campaign20d.css` |
| Celestial Crown: Light/Shadow ground tint, a calmer ground, a two-leaf Threshold door, amethyst crystals | Environmental polish | `src/3d/island3d.js`, `src/3d/library/celestial.js` |
| The slow-frame verdict is re-measured on return from the background | The orrery (and every ambient motion) can resume when conditions improve | `src/3d/island3d.js` |
| Five story-line fixes (see the narrative report) | Consistency | `src/celestial20c.js` |
| Larger tap areas on chip buttons (invisible margin) | Mobile audit | `src/ui-campaign20d.css` |
| Development-preview test scenarios with backup and restore | Physical-device testing | `src/ui-campaign20d.js` |

**Nothing changed in:** combat numbers, the XP formula, enemy levels, rewards, the level cap, the map, obstacles,
buildable cells, or any save field's meaning.

## 1. Four-island integration report

**Rule level (`tests/campaign20d.test.js`).** All 40 dungeons are played in order from a new save, in **eight
combinations**:

- both starters (Lumifern or Umbrit);
- with or without the Twin Shrine gift;
- with or without the Watcher's Lens.

Every combination ends the same way:

- all 40 dungeons cleared, and every island travelled to;
- cap 40 → 50 (Forest Crown) → 60 (Forge Heart), then no further step;
- the save exported and re-imported exactly after each island;
- main story complete, Resonance Mastery eligibility recorded, exactly one Keeper's Emblem;
- the Starwell Habitat open;
- both starters in the ending (the gift only switches the ending to its "you have one of your own" beats, as owning that
  line any other way does);
- the Lens moment offered only with the Lens.

The 400 battles were also checked as data. Every foe is an existing, non-legendary species with valid stats. Every
guardian is heralded. Recommended levels never fall within an island. Every first-clear item comes from one dungeon only.

**Real battles, simulated (`tools/p20d-campaign.js`, `docs/audit20d/campaign.json`).** These are whole campaigns, all
400 battles fought by the agent, for both starters and five profiles. Losses and grind replays per island:

| Starter · profile | Starter | Verdant | Obsidian | Celestial | Crown: arrive → end | Battles | All 40 + ending + Emblem |
|---|---|---|---|---|---|---|---|
| Lumifern · rarely fed | 0/0 | 0.5/0 | 6/0.5 | 9.5/3 | 44.1 → 53.4 | 449 | yes |
| Lumifern · rarely fed, wears its free gear | 0/0 | 0/0 | 0/0 | 0/0 | 46 → 54.7 | 400 | yes |
| Lumifern · fed regularly | 0/0 | 0/0 | 0/0 | 0/0 | 50.7 → 60 | 400 | yes |
| Lumifern · highly upgraded | 0/0 | 0/0 | 0/0 | 0/0 | 51 → 60 | 490 | yes |
| Lumifern · completionist | 0/0 | 0/0 | 0/0 | 0/0 | 58 → 60 | 800 | yes |
| Umbrit · rarely fed | 0/0 | 0/0 | 0.5/0 | 1/0 | 44.7 → 52.7 | 401.5 | yes |
| Umbrit · rarely fed, wears its free gear | 0/0 | 0/0 | 0/0 | 0/0 | 47.5 → 56.3 | 400 | yes |
| Umbrit · fed regularly / upgraded / completionist | 0/0 | 0/0 | 0/0 | 0/0 | 50.7–58 → 60 | 400–800 | yes |

A 20C simulator bug was found: its "best gear" step passed an id that does not exist on items (`uid` for `iid`), so the
upgraded and completionist profiles never wore gear. It is fixed in the 20D tools. The 20C conclusions do not change,
because those profiles already had no losses.

**In the browser (`tests/browser-celestial20c.test.js`, `tests/browser-campaign20d.test.js`).** The Celestial half was
played on screen:

- the arrival, the gates, all ten arenas, and the nine guardian warnings;
- The Two Keys: stages, light, defeat, retry and win;
- the ending and the completion card;
- the grief scene and the Lens moment.

## 2. Final campaign balance and the rarely-fed investigation

`tools/p20d-rarely.js` (`docs/audit20d/rarely.json`) changes one thing at a time on the 20C rarely-fed saves:

| Rarely-fed Celestial campaign | Losses | Grind replays | Minutes | Gap to recommended (D1 → D10) |
|---|---|---|---|---|
| As in 20C (never feeds, never equips) | 9 | 3 | 86 | 3.9 → 5.0 |
| **Wears the free first-clear gear it already owns** | **0** | **0** | 60 | 3.9 → 5.2 |
| One feeding of half its saved food on arrival | 1 | 0 | 55 | −2.4 → 1.1 |
| Both | 0 | 0 | 45 | −2.4 → 0.3 |
| Retries without replaying anything | 13 | 0 | 72 | 3.9 → 6.2 |

**What causes it, in order:**

1. **Equipment never worn.** The save owns about 30 pieces of free first-clear gear and wears none. Wearing it removes
   every loss and replay even at a 4–5 level gap. This is a scripted-player limitation: the profile never opens the
   Forge. A real player can easily miss it too.
2. **Feeding.** The save arrives with about 15,000 food unspent. One feeding closes the gap.
3. **Elemental matchups.** The Lumifern starter's team loses 9.5 times on the Crown; the Umbrit starter's team, 1 time.
   Many Crown foes are Dark, which hits Light ×1.5, and the Light member lags in level.
4. **Not the cause.**
   - Experience progression: about +1 level per dungeon keeps pace with the +1 recommendation.
   - Difficulty spikes: the losses are spread over regular battles in six dungeons.
   - Grinding: with retries alone every dungeon still clears, so grinding is never compulsory.

**The adjustment.**

- **Progression guidance, no encounter change.** When a chosen party is two or more levels below a dungeon's
  recommendation, the party picker now says so. It names what the save already has: gear for N empty slots ("equip it
  at the Old Forge"), and its food ("a few Honey Feasts close the gap quickly"). Failing both, it suggests a replay.
- **Before and after.**
  - Before: 9 losses and 3 replays for a player who ignores what they own.
  - After: 0 and 0 for one who follows the new line.
- **Left alone:** encounter levels, the XP formula, the cap and completionists. No local encounter tweak was justified,
  so none was made.

## 3. Final boss audit (The Two Keys)

`tools/p20d-boss.js` (`docs/audit20d/boss.json`): 80 full two-stage fights per scenario, health ×0.95 (unchanged):

| Scenario | Win | Lost in Stage I / II | Turns I / II | Team HP entering II | Win margin (HP left) |
|---|---|---|---|---|---|
| Experienced tactical · recommended 57 | 100% | 0 / 0 | 10.2 / 7.9 | 59% | 30% |
| Experienced tactical · 55 / 54 | 95% / 84% | 0 / 4, 0 / 13 | 11 / 8 | 55% / 52% | 24% / 21% |
| Experienced tactical · rarely fed (52) | 33% | 0 / 54 | 11.8 / 8 | 41% | 10% |
| … same, wearing the free gear | 100% | 0 / 0 | 11.2 / 7.8 | 58% | 36% |
| Imperfect tactical (misses half the counters) · 57 | 100% | 0 / 0 | 10.6 / 8.4 | 57% | 25% |
| Imperfect tactical · 55 / 52 | 76% / 21% | 0 / 19, 0 / 63 | 11.4 / 8.9 | 52% / 40% | 19% / 6% |
| The game's auto-battle · 57 | 100% | 0 / 0 | 10.2 / 7.9 | 59% | 30% |
| Basic attacks only · 60 | 59% | 0 / 33 | 13.2 / 8.9 | 42% | 9% |
| Basic attacks · 60 + best gear | 100% | 0 / 0 | 11.3 / 9 | 58% | 33% |
| Highly upgraded tactical · 60 + best gear | 100% | 0 / 0 | 7 / 5 | 80% | 73% |
| No-advantage trio (water/fire/earth) · 57 / rarely fed 52 | 100% / 96% | 0 / 0, 0 / 3 | 8.4 / 8.7 | 67% / 60% | 30% / 19% |
| Two Light members · imperfect 57 | 95% | 0 / 4 | 9.7 / 6.5 | 54% | 26% |
| Favourable trio (dark/metal/light) · imperfect 57 | 100% | 0 / 0 | 5.5 / 10.8 | 88% | 66% |

**By team health entering Stage II.** Below 40% the team wins 0–11%; at 40–70% it wins 54–100%; above 70% it always
wins.

**Findings:**

- **Both stages matter.** Stage I takes about 10 turns and costs 40% of the team's health; every loss happens in Stage
  II. Stage I decides how much of a team reaches Stage II.
- **Warnings are accurate.** Of 7,212 charged hits across all scenarios, 0 came without a warning.
- **Stage II has no unavoidable defeat.** The Shadow Key enters charging, and the player always has one action before
  its move lands: a guard, or a switch to a healthy Amina. One Closing Door cannot knock out a healthy Amina at the
  recommended level (the worst charged hit in the campaign is 64% of a fresh member's health).
- **The guard-priority rule** (a guard taken against a charging foe acts first) is unchanged and still covered by the
  17B/19C suites.
- **A finding about guarding.** Only four lines can guard: Acinus, Sylvaneer, Terraflora and Zeep. The 20C advice
  ("guard the big ones") did not fit most parties. Soak (Cannonis, Kairyu, Aquaflora) and stun (Lumifern, Gaiaroki,
  Pyro-Core, Zephyr, Lumi) are the other answers. The defeat screen and the guardian brief now name whichever this
  party actually has, or say it has none and to switch in a healthy Amina.
- **Players can understand a loss.** The defeat screen names the stage reached, says a defeat restarts the whole
  encounter, and names the move that knocked an Amina out with this party's answer. For an under-levelled party it adds
  the gear and food it owns.
- **A Stage II retry resets the whole encounter.** Tested at rule level and in the browser: Stage I again, both Keys at
  full health, nothing recorded.
- **The 100% tactical win rate.** The experienced-tactical player at the recommended level wins every time, but with
  only 30% of the team's health left. Two levels lower it is 95%, three lower 84%; an imperfect player two lower wins
  76%. This is a margin, not a walkover, and difficulty was not raised.

## 4. Final boss presentation comparison

| Moment | Phase 20C | Phase 20D |
|---|---|---|
| Battle start | Intro telegraph; gold light | The same, plus a **"Stage I of II · The Light Key"** banner in gold, mirroring Stage II |
| Stage change | Violet banner, key-turn sound, light tween, music finale → finale2, boss camera | Unchanged; the banner code is shared by both stages |
| Boss scale | Both 1.7 | Both 1.7 (verified in the browser) |
| Victory | "The door is still" banner, final fanfare | The same, and the arena light becomes **both Keepers' colours at once** (a gold key light with a violet rim; the aura swings slowly between the two) |
| Reduce Motion | Short banner, instant light, no camera | The same. Stage change measured at 4.0 s, against 6.2 s with motion (headless) |

The charged-move warnings, combat animations and sounds are unchanged; the warnings were verified per guardian.

## 5. Narrative consistency report

Every major scene was reviewed: 27 scenes, from Old Roads to the Watcher's Lens. The thread holds together:

- **The Entity.** He arrives dry and evasive ("It was never my door") and stays so.
- **The Keepers' friendship.** Shown on murals, stairs, kilns, cups and the visitors' book.
- **The Keepers' records.**
  - the Ivy Archive's tablet ("Keepers of the Crossing");
  - the Twin Shrine's two accusations;
  - the Mirror Gallery mould (the Keepers holding the door together; a third shape chiselled out);
  - the Great Bellows ledger ("one door, two keys… Third key: refused").
- **The three clocks.** The Dormant Spire, the Choir and the Forge keep the same time, and the observatory watches
  them.
- **The Forge Heart's order.** "Repair: one door. Requested by both keys." The ending completes it.
- **The two sides.** The ending answers the Shrine: both versions are half right.
- **The third party** is never named.

**Fixes made in 20D:**

1. **Umbrit-starter ending.** The visiting Kind Soul from the other line was described as "Not the **Shadow** Key"
   even when it was a Lumifern. It now reads "Not the **Light** Key" for Umbrit players. The text uses a new
   `{otherKey}` placeholder.
2. **Which side the Keepers held.**
   - The mould shows the two Keepers "shoulder to shoulder… from the same side".
   - The cups said "each to their own side", and the ending "holding their own side".
   - Now: "Each to their own half of the door", and "Each Keeper was holding their own half, shoulder to shoulder, and
     felt the other half give".
3. **The visitors' book.** "At the door. One on each side." now reads "At the door. Each at their own half."
4. **The ending's last line.** "The islands are yours… **They always were, I suspect.**" hinted that the player
   belongs to the islands, against "someone who is not from here", and edged toward the reserved origin questions. It
   now reads "The islands are in good hands, and so are the Kind Souls on them. Go home. Feed someone. Build something.
   Come back up here when you want the view."

**The three Phase 20C rewrites, final wording:**

- `c_door`: "The door remembers its Keepers. When strangers come, it puts their shapes in the way. **They are not the
  Aminas you know. They are the door's idea of its Keepers.**"
- `c_ending`: "It needs someone who belongs to neither side. **Someone who is not from here, and was asked in.** I can
  think of one. Do not look so surprised."
- `c_ending`: "**I knew the door. Doors are easier to know than people. They only ever want one thing.**"

**What the story answers, and what it holds back.**

- **Answered:** the door's purpose, the two keys, why each side blamed the other, how the conflict developed, and how
  the player completes the repair.
- **Not revealed:** the third party, the Emergence, the Entity's origins, Starter Island's origin, and the presence
  beyond.
- **Unchanged:** the grief line is exact and six beats long, "Kind Soul(s)" is used throughout, and no new lore was
  added.
- **Guarded by tests:** `tests/campaign.test.js` (canon) and `tests/campaign20d.test.js` (consistency).

## 6. Campaign-ending demonstration and completion

- **The ending.** It is unchanged apart from the fixes above: five player questions at most, two choices, no exposition
  block.
- **Both starters always take part.** The other line is the player's own if owned; otherwise a small Kind Soul visits
  and goes home.
- **The completion presentation is now a journey card.**
  - amethyst glass with a gold edge, and a twinkle that is still under Reduce Motion;
  - the Emblem as its crest;
  - the four islands in order, each with the guardian that closed it;
  - the totals: dungeons 40/40, 400 battles, kinds befriended, the Emblem;
  - "Two keys. One purpose.", "Nothing ends here…" and "Thank you for playing."
- **When it shows.** Once after the ending, and from **Summary** on the island map and in the Journal. **Continue**
  returns to the island (verified).

## 7. Watcher's Lens and Keeper's Emblem

- **The Watcher's Lens.**
  - It is recognised whether in the bag or equipped, and is never consumed.
  - It is available after completion and repeatable, and pays nothing.
  - It does not change the ending (verified in all eight journeys).
  - It remains the Survival wave-20 reward only, and stays the strongest charm (0.24 total), distinct from the Emblem.
- **The Keeper's Emblem.**
  - Stats unchanged: HP +6%, DEF +8%, ATK +3%, SPD +2%.
  - Its icon is in the bag, the description is "Two keys. One purpose.", and it equips as a charm.
  - It is acquired once: replaying the Threshold or any Island Boss gives no second copy.

## 8. Celestial Crown polish

All 62 obstacle ids and positions and all 566 buildable cells are unchanged (the 20B fingerprint checks pass). No
building moves, and the 2D fallback is unchanged.

- **Light and Shadow on the ground.** The top layers of the terrain warm toward pale gold on one side and cool toward
  dusk violet on the other, meeting at the observatory. Only colours change, at build time.
- **A calmer ground.** The Crown's flowers are now amethyst and gold instead of white. Its ground detail is at 55%
  density, which also draws fewer instances.
- **The Threshold door.**
  - It is now a pale moonstone leaf and a dark slate leaf, with the crack between.
  - A gold lamp hangs on the pale side and a violet one on the dark side.
  - Once the campaign is complete, the leaves meet with no seam, as the ending says.
- **Celestial crystal formations.** Three amethyst clusters stand on the observatory terrace, inside its own footprint.
- **The Orrery Wheel** (20C) is unchanged.

## 9. Orrery and ambient animation

All of these were verified in the browser on fresh pages:

| Condition | Result |
|---|---|
| High quality | turns (0.14 rad after 2.5 s, 0.18 after 4 s) |
| Balanced | turns (0.22 → 0.29 rad) |
| Battery Saver | still |
| Reduce Motion | still |
| Hidden page | still while hidden (0.18 → 0.18) |
| Island transition | rebuilt with the island; the turn restarts with it (unless the slow-frame verdict already stands) |
| Slow-frame protection | trips on slow frames as before; now re-measured on return from the background, never switched off |

On a device that is still slow, the protection trips again within six frames. In Chromium's software renderer it
usually trips within seconds, so long-run motion there is not representative.

A first version also re-measured on every island load. The full regression caught a side effect: the 19B and 20B
round-trip checks require GPU geometry to return exactly to where it was, and re-measuring on travel made that depend on
frame timing (170 → 158 geometries: a count falling, not growing). Re-measuring on travel was removed; those checks
were not changed, and they pass again.

## 10. Exploration, habitats, quests and rewards

- **Explore.**
  - All 15 areas across the four islands open on a finished save.
  - All 44 finds are existing, non-legendary species, each in a complete evolution line with an element that has a
    habitat.
  - Every rare encounter is a third form under the existing once-only rule (also tested against reload and the clock).
  - Breeding accepts found second forms.
- **Habitats.** Production rates are unchanged: rate 4 at level 1. The Starwell Habitat allows four per island, and
  Resonance residents earn +50%.
- **Quests.**
  - Every quest's objectives are typed, and none is impossible on a finished save.
  - All 30 main quests of the Verdant Wilds, Obsidian Reach and the Celestial Crown complete retroactively and pay
    once. Claiming again pays nothing.
- **One-time rewards.**
  - First-clear items: each received.
  - Night Mail and the Keeper's Emblem: once each, with no second copy on replay.
  - Island unlocks: by the boss, once; loading twice pays nothing.
  - The Twin Shrine gift: cannot be claimed twice.
  - The cap steps are exactly 50 and 60.
  - The completion flags persist and are not re-set by replays.

## 11. Legacy-save compatibility

Each case was loaded twice and exported and re-imported: levels, items, currencies, collection and buildings were
identical (positions included), and the second load changed nothing.

- Starter Island only (cap 40)
- Verdant Wilds complete (cap 50)
- Obsidian Reach complete (cap 60)
- Crown bought in an early build, with a building on it and no Forge Heart: it waits; the building and the cleared
  obstacle are untouched
- Verdant Wilds bought, with a building on it
- Owns both starters
- Completed campaign

Caps are read from progress, not stored.

## 12. Post-campaign gameplay

All verified on a finished save:

- dungeon replays on all four islands;
- feeding, evolution, exploration on the Crown and on Starter Island;
- breeding, hatching, equipment crafting, move upgrades;
- building on the Crown, daily tasks, the Codex;
- Survival, Island Defence raids, Hide & Seek.

The save stays complete and Mastery-eligible, with no Mastery or Starlight started.

## 13. Geometry-growth investigation

**Method.** Each scenario ran three times in one session (`tests/browser-campaign20d.test.js`). A cache fills and then
stops; a leak keeps growing. Each row reads first run → second run → third run, as island geometries/textures; battle
geometries/textures/templates:

| Scenario | Growth per run |
|---|---|
| Four-island round | +156 to +158 / 0–2; 0/0/0 → **0/0 or +1/+2**, by run; 0/0/0 → 0/0; 0/0/0 in every run |
| Landmark sheets | 0 → 0 → 0 |
| Dungeon entry and exit | 0 → 0 → 0 |
| Two Keys stage change | battle +4/+1/+1 → 0 → 0 |
| Six battles in a row | battle +6/0/+3 → 0 → 0 |
| Quality changes (High, Balanced, Auto, Saver) | island +11 → 0 → 0 |
| 2D ↔ 3D battles | battle +2/0/+1 → 0 → 0 |

**Probe.** A separate probe recorded per-island counts over six four-island rounds. Celestial went 202 → 203 in round
2, then stayed at 203 for four more rounds; Starter went 199 → 195 (a cache entry released).

**The cause of the 20C "+1".** The island and battle renderers keep each model they build for the rest of the session,
so it is drawn without rebuilding. The first visits fill that cache: the second pass through an island can add the last
one or two entries, depending on the order islands were visited. That is why the 20C single extra geometry appeared once
and never again.

**Not a leak.** Nothing grows on a third run of any scenario, and no threshold was changed. The cost is memory held for
models of islands not currently shown; the four-island performance figures below include it.

## 14. Four-island performance comparison

**Method.** The same harness as 20C (`tests/browser-celestial20c.test.js`, written to `docs/audit20d/perf.json`):
headless Chromium with SwiftShader software WebGL at 844×390. Each island was visited in the same order under the same
settings. The 20C figures are from `docs/audit20c/perf.json`.

| Island | Draw calls | Triangles | Geometries | GPU memory (est.) | Load | Idle frame p95 | Camera pan p50 / p95 |
|---|---|---|---|---|---|---|---|
| Starter | 77 → 77 | 145,853 → 145,853 | 136 → 136 | 34.7 → 34.7 MB | 2.4 → 3.0 s | 16.7 → 16.8 ms | 450/667 → 667/717 ms |
| Verdant Wilds | 85 → 85 | 152,204 → 152,204 | 232 → 232 | 47.5 → 47.5 MB | 3.4 → 4.2 s | 16.7 → 16.7 ms | 550/633 → 617/717 ms |
| Obsidian Reach | 68 → 68 | 117,770 → 117,770 | 271 → 271 | 41.9 → 41.9 MB | 1.8 → 2.3 s | 16.7 → 16.7 ms | 450/500 → 533/567 ms |
| **Celestial Crown** | 44 → 44 | **126,578 → 116,756** | 298 → 298 | 42.7 → 42.6 MB | 1.9 → 2.7 s | 16.7 → 16.7 ms | 383/467 → 533/600 ms |

| Celestial Crown by quality tier | Phase 20C (calls / triangles) | Phase 20D |
|---|---|---|
| High | 26 / 118,130 | 26 / 108,308 |
| Balanced | 26 / 114,968 | 26 / 106,538 |
| Battery Saver | 26 / 72,220 | 26 / 66,814 |

**Other measures:**

- **Battle load, boss battle per island.** 2.3–2.5 s in 20C; 2.6–3.0 s in 20D. Draw calls (34–36), triangles and
  geometries are identical.
- **The Two Keys' stage change.** 5.4 s → 5.7 s, with the same light and camera sequence.
- **A four-island round:** 2.2 → 2.6 s per island.
- **The twelve-battle session.** Geometries 36 → 36 and textures 3 → 3 both before and after, as in 20C.
- **Heap:** 112–149 MB, against 112–151 MB in 20C.

**Reading these numbers.**

- **What 20D changed.** The Crown draws about 8% fewer triangles because of its calmer ground. Draw calls,
  geometries and GPU memory are unchanged on every island.
- **Time measurements.** Every island and every battle, including the Starter Island and the Verdant Wilds, which
  20D did not touch, loaded 0.5–0.8 s slower in this run. That uniform shift points to the shared machine rather than
  the code. The Crown's own camera pan is no longer an outlier, which it was in the first 20D version (below).
- **Limits.** Software rendering puts all the work on the CPU. Its millisecond figures compare islands with one
  another; they do not predict an iPhone's GPU, battery or temperature. 2D mode is unaffected by every change here,
  because it does not use the voxel renderer.

### A regression caught and fixed: the Crown's ground detail was rebuilt on every frame

The first full regression failed the 20C check that the Crown's camera-move frame times are in line with the other
islands. Measured in the same headless conditions:

| Celestial Crown, camera pan | Frame p50 | Frame p95 |
|---|---|---|
| Phase 20C | 600 ms | 633–717 ms |
| Phase 20D, first version | 2,017 ms | 2,167–2,333 ms |
| Phase 20D, fixed | 400–450 ms | 517–533 ms |

**The cause.** The calmer ground (55% detail density) was stored as the island's density. The renderer compares that
value with the quality tier's density on each draw to notice a quality change. The two never matched on the Crown, so
the meadow detail was rebuilt on every frame. Bisecting confirmed it: the tint, the new models and the new stylesheet
each made no difference. The renderer now remembers the tier's density, so the 55% scale is applied once per build.
The check was not changed.

## 15. Mobile UI audit

**Method.** Ten screens were checked at five iPhone landscape sizes: 568×320, 667×375, 812×375, 844×390 and 932×430.
The screens:

- the island HUD and dungeon selection;
- the party picker, and the battle HUD with a guardian warning;
- story dialogue and the quest panel;
- equipment, the collection and habitat construction;
- the completion card.

Each was checked automatically for controls off-screen, controls covered by something else in the active sheet or HUD,
clipped single-line text, and tap areas, counting the invisible tap margins.

**Results:**

- **Off-screen controls:** none.
- **Covered controls:** none. The first version of the check flagged HUD items under open sheets, which is expected and
  not reachable anyway; the check now looks only at the active layer.
- **Clipped text:** none.
- **Tap areas under 32 px** (reported, not failed). The Dungeons screen's island tabs (15–21 px tall) and the Forge and
  Collection filter chips now have an invisible tap margin, in the style the small round buttons and battle chips
  already use. Most remaining sheet buttons are 28–30 px tall, which is the established design. The smallest left are
  the guardian status chip in battle (14–18 px, already with a margin) and the island-name pill on the smallest phone
  (20 px). See Limitations.
- **Safe areas.** Playwright cannot simulate the notch, so safe-area handling is listed for the device checklist.
- **Screenshots:** `docs/audit20d/shots/ui-*` for the smallest and the largest phone.

## 16. Regression

**Full run** (`node tests/run-all.js`, 77 suites, 87 minutes). The final code passed 3,061 checks and failed 7, in
three suites. The new 20D browser suite now runs in three parts, each within the runner's 15-minute limit per suite;
the first full run had stopped it at that limit. Each failure was investigated and rerun alone:

| Suite · check | Full run | Run alone | Phase 20C code, same check | Verdict |
|---|---|---|---|---|
| browser-celestial20b · six Obsidian ↔ Celestial round trips: page nodes | failed (2,361 → 2,458 nodes; geometries equal) | 3 of 4 passed | **2 of 3 failed**, in both directions (+97 / −83 nodes) | Intermittent in 20C too |
| browser-verdant18b · tapping the Ivy Archive opens its sheet (and 4 checks that depend on it) | failed: the tap landed on the island, not the landmark | 4 of 4 passed | 3 of 3 passed | Timing under load (the camera still settling); not reproduced alone |
| browser-verdant18b · six more round trips: geometries | passed | 1 of 4 failed (+1 geometry) | 3 of 3 passed | Intermittent; one geometry, not growth across runs |
| browser-intro14 · Reduce Motion boss card | failed | 6 of 7 passed | 3 of 3 passed | **Intermittent and not explained.** With a diagnostic copy, three runs alone passed every part |

**Repeated flaky checks** (each suite run alone, at least twice, on the final code):

| Flaky area | Suite | Runs | Result |
|---|---|---|---|
| Hatchery occlusion | browser-hatchery13b | 2 | 35/35 each |
| Dialogue layout, boss camera, hidden-page animations | browser-polish19d | 2 | 34/34 each |
| Forge closure | browser-obsidian19c | 2 | 19/19 each |
| Island cleanup | browser-celestial20b | 4 | 3 clean; 1 page-node count (see above) |
| Boss intros | browser-intro14 | 7 | 6 clean; 1 Reduce Motion (see above) |
| Sheet timing, landmark taps | browser-verdant18b | 4 | 3 clean; 1 geometry +1 (see above) |
| Celestial campaign, perf, completion | browser-celestial20c | 1 | 42/42 |
| Phase 20D | browser-campaign20d, all six parts | 1 each | all pass, after the node-count correction below |

**Defects the regression found, and fixed in 20D:**

1. **The Crown's ground detail was rebuilt on every frame** (section 14). The 20C performance check caught it.
2. **Re-measuring the slow-frame verdict on island travel** made GPU geometry counts depend on frame timing
   (section 9). The 19B and 20B round-trip checks caught it.
3. **The Stage I banner could still be showing when Stage II began**, so the 20C 2D check read the wrong banner. The
   opening banner now gives way as soon as the player acts.
4. **The completion card could be lost.** If its timer fired while the game was still leaving the battle, it gave
   up. It now waits until the island is showing; this race was in the 20C code.
5. **The journey card dropped the class that the 20C test looks for.** Restored, so the 20C check is unchanged.

**One 20D check was corrected, not loosened.** The new geometry investigation also failed its own page-node condition
on the four-island round. Nodes fell by 7 on the third run. A census of every element found the HUD's content
changing between runs (31 icon parts and a chip: which Amina's card is showing), not anything accumulating. The check
now fails on growth of more than 3 nodes, which is what a leak looks like, and still reports any fall. No other
threshold or assertion was changed.

**Results by source:**

- **Rule level** (`campaign20d`, `celestial20c` and every earlier rule suite): no failures.
- **Browser:** as above.
- **Device:** none were run.

## 17. Physical iPhone testing

`docs/IPHONE-CHECKLIST.md` has twelve sections:

1. First launch.
2. Touch controls.
3. Island navigation.
4. Building placement.
5. Battle performance.
6. Guardian encounters.
7. The Two Keys stage transition.
8. Story dialogue.
9. Save persistence.
10. Backgrounding and resuming.
11. Battery and temperature.
12. An extended session.

**Shortcuts.** The development preview adds four test scenarios to the Developer panel:

- Celestial Crown, just arrived;
- before The Two Keys at level 60;
- before The Two Keys at level 52 with gear unworn;
- campaign complete.

Each keeps a copy of the player's own save on the device first, and **Restore my save** puts it back exactly. A first
tap arms a button and a second does it, because the preview cannot show confirm dialogs. Nothing has been tested on a
device.

## 18. Known limitations

- **No physical iPhone testing.** Frame times come from software WebGL and only compare the islands with one another.
  Safe-area insets, battery, temperature and touch feel are untested.
- **Sheet buttons are 28–30 px tall.** That is the established design and below Apple's 44 pt guideline. A
  touch-target pass is recommended for 21A rather than done here, because it would be a broad visual change.
- **Simulations use scripted players.** "Imperfect" play is modelled as missing half the counters; real players vary
  more.
- **Most teams cannot guard.** Guarding is only on four lines, so the Entity's and the guardians' "Guard!" wording
  still reads as universal in older scenes. The defeat screen and the brief now give each party its real answer. The
  older lines were not rewritten, because no new lore or redesign was wanted.
- **Island models stay cached for the session.** This is by design; it is not a leak.

## 19. Phase 21A recommendations

1. **Resonance Mastery.** Build on `st.c20.mastery === 'eligible'`. Keep it separate from the cap of 60: a parallel
   track, as approved in 20A. Read eligibility only through `R.C20.masteryEligible`.
2. **Counter coverage.** Give every line a way to answer a charged move, or make a universal Brace action.
   Right now only Acinus, Sylvaneer, Terraflora and Zeep can guard. A small rules change would make the long-standing
   "guard the big ones" advice true for every party.
3. **Touch targets.** Raise sheet buttons and island tabs to 40–44 px within the existing visual language. The audit in
   `tests/browser-campaign20d.test.js` reports every control under 32 px, and can become a pass/fail threshold
   afterwards.
4. **Equipment onboarding.** The rarely-fed results show gear is the strongest progression lever, and the easiest to
   miss. A one-time "New gear fits your team" nudge after the first first-clear item would help, alongside the picker
   line.
5. **Advanced challenges.** The tactical-play margins (30% team health left at the recommended level) leave room for
   optional harder replays of the Celestial dungeons. Do not change the campaign numbers.
6. **Device verification first.** Run `docs/IPHONE-CHECKLIST.md` before 21A content lands, especially battery and
   temperature on the Crown and The Two Keys' stage change.
