# Phase 21A — Resonance Mastery, Starlight & Cosmetic Progression

Branch `p21a-resonance-mastery`, from the Phase 20D commit `1cb0e26`. Production `main` is untouched at `0fc9e368`, and
the Phase 16A opening stays off. No advanced challenges, islands, species, level caps, stat-based Mastery, real-money
purchases, multiplayer changes or offline worker were started. **No physical iPhone was used.**

Preview: https://claude.ai/artifact/ShbtpoFoauudCMFtMCfogK (v52). Review page:
https://claude.ai/artifact/4oXxf8QEPF4czyhCYEQYDs.

Every result below comes from one of three sources:

- **Simulated (rule level).** `tools/p21a-sim.js` runs the real game data with the scripted tactical agent.
- **Automated browser.** Headless Chromium with software WebGL, at iPhone landscape sizes.
- **Physical device.** Not done. `docs/IPHONE-CHECKLIST.md` (sections 13–16 are new) is ready for the project owner.

## What was built

| Part | What it does | Files |
|---|---|---|
| Resonance Mastery | Opens when the campaign is complete. A level-60 Amina's battle XP fills its own Mastery bar instead of being thrown away | `src/mastery21a.js` |
| Starlight | An account-wide currency for cosmetics only, earned with each Mastery rank | `src/mastery21a.js` |
| The Mastery screen | Three tabs: the level-60 Aminas and their ranks; the Starlight shop; the prestige ladder and how to earn | `src/ui-mastery21a.js`, `.css` |
| The cosmetic collection | 5 auras, 6 colour appearances, 6 island decorations, 4 titles with emblems | `src/mastery21a.js`, `src/3d/runtime.js`, `src/3d/library/starlight.js`, `src/island-art.js` |
| Profile and collection | A Mastery tab in the profile, the title under the player's name, a rank mark on collection cards and Amina pages | `src/ui-mastery21a.js` |
| Equipment guidance | A "Recommended" tag per slot in the Forge, and a note on the result card when new gear fits the party | `src/ui-forge.js`, `src/ui-mastery21a.js` |
| Touch areas | A tap just outside a small control goes to it, up to 44 × 44 px, never into a neighbour's area | `src/ui-touch21a.js` |
| Regression investigation | Four 20D failures explained; two test corrections, one wait added in the game, one diagnostic hook | see section 14 |
| Test scenarios | "Mastery just opened", "ranks 4 / 6 / 11 with 900 Starlight", "every cosmetic owned" | `src/ui-campaign20d.js` |

**Unchanged:**

- combat numbers, enemy strength, the XP formula below level 60, the level cap (60);
- rewards, quests, buildings' production, the map, every existing save field's meaning;
- every existing achievement (five Mastery achievements were added).

## 1. Resonance Mastery demonstration

1. **The unlock.** The first clear of The Two Keys already set `st.c20.mastery = 'eligible'` (Phase 20C). Older saves
   that cleared it before the flag existed are recognised by the 20C load repair. On the next island visit after the
   completion card, a one-time sheet explains Mastery:
   - ranks per Amina, then Resonance Stars;
   - Starlight for the sanctuary;
   - looks only, with no stats and no conversion;
   - how to earn it, and that nothing earlier counts.

   It is recorded the moment it shows, and never shows again (checked after a reload).
2. **Earning.** In a won battle, each level-60 Amina's XP, after the existing overlevel scale, goes to its Mastery. The
   result card says so for each one (for example "+79 Mastery · Mastery rank 5!"). When a rank is reached, a Starlight banner
   appears. Survival wave cards show the same.
3. **The Mastery screen** opens from:
   - the announcement;
   - the Collection (**✦ Mastery**);
   - the profile (**Mastery** tab);
   - an Amina's page (**Style**).

   Levels read "Lv 60" in a plain pill; ranks read "✦ 11" in a star mark with the Amina's prestige frame. The two are
   never shown in the same form.

Screenshots: `docs/audit21a/shots/m21-announce.jpg`, `m21-aminas.jpg`, `m21-victory.jpg`, `m21-detail.jpg`.

## 2. Mastery progression formula

**Rank cost.** Rank *r* (1 to 20) costs `4,816 × (1 + 0.15 × (r − 1))` Mastery XP:

- rank 1 costs the XP of level 60 itself (4,816);
- rank 20 costs 18,542;
- all twenty cost 233,576.

**After rank 20.** Every 18,542 Mastery XP is a **Resonance Star**, without end.

**Mastery XP** is exactly the battle XP the Amina would have received below the cap: the battle's XP (`20 + 6 × foe
level`, ×1.5 for a guardian), halved if it fainted, times the 17C overlevel scale. The scale is 100% for foes up to two
levels below, 75% / 50% for three or four below, and 25% for five or more below.

An Amina that reaches 60 in a battle carries only the overflow past level 60 into Mastery.

**Starlight per rank:** 20 (ranks 1–5), 30 (6–10), 40 (11–15), 50 (16–20); 30 per Resonance Star. Twenty ranks are 700
Starlight per Amina.

**Prestige marks per Amina (free):**

| Rank | Mark |
|---|---|
| 1 | A star with the rank |
| 5 | The Resonant frame (bronze) |
| 10 | The Attuned frame (silver) |
| 15 | The Radiant frame (gold) |
| 20 | The Ascendant frame (prismatic) |
| Resonance Stars | Counted on the mark ("✦20 +3") |

**Wearing.** Auras need Mastery rank 3 on the wearer, and colour appearances rank 5. This makes a worn cosmetic a sign
of that Amina's bond, not something bought for a new Amina.

**Duplicates of a species.** Mastery belongs to each Amina (its `uid`), not to the species. Two Kairyu III progress
separately. Evolution keeps the uid, so an Amina that evolves at 60 keeps its Mastery (tested). An Amina with a rank
cannot be released by mistake: the release check now lists "mastery", like a favourite.

**Save.**

- Each Amina: `inst.m21 = { r, x, s, t }` (rank, XP into the next step, stars, lifetime Mastery XP) and
  `inst.cos = { aura, hue }`.
- The save: `st.m21 = { sl, earned, spent, own, title, seen, log }`.
- Older saves gain these fields only through play after the unlock. Nothing is granted on load.

## 3. The three structures compared (`tools/p21a-sim.js`, `docs/audit21a/sim.json`)

**Method.**

- A completed four-island save (the 20D "upgraded" profile: three Aminas at level 60, best gear, moves Lv 5).
- Every XP-paying activity, replayed with the tactical agent: two seeds × three repetitions.
- Time counts 4.5 s per turn, as in every campaign simulation since 17C, plus 12 s per battle and 30 s per run for
  entry and result screens.

| Activity (from a completed save) | Mastery XP per Amina | Battles | Minutes | XP per minute |
|---|---|---|---|---|
| Survival, to wave 40 | 8,331 | 40 | 12.9 | **646** |
| Survival, to wave 20 | 4,131 | 20 | 6.6 | 626 |
| The Two Keys again (battle 10 only) | 570 | 1 | 1.2 | 475 |
| Celestial Crown: the last three dungeons | 5,027 | 30 | 15.7 | 320 |
| Celestial guardians again | 2,332 | 9 | 10.7 | 218 |
| Every Celestial dungeon | 11,088 | 100 | 55.2 | 201 |
| Every Obsidian dungeon | 7,128 | 100 | 48.6 | 147 |
| Every Verdant dungeon | 5,003 | 100 | 35.5 | 141 |
| Obsidian guardians again | 980 | 9 | 9.1 | 108 |
| Every Starter Island dungeon | 2,209 | 100 | 32.5 | **68** |
| Starter Island guardians again | 305 | 9 | 7.0 | 44 |

**No Mastery from:** Island Defence raids, PvP practice, Hide & Seek, Explore, feeding (refused at 60), the developer
panel, the showcase's practice battles. None of them pays battle XP.

**Hours of play to each rank, per Amina:**

- "varied": a full round of all four islands' dungeons and Island Bosses plus Survival to wave 20, at 9,969 XP an hour;
- "casual": the last three Celestial dungeons, with 30% of the time spent elsewhere, at 13,440 an hour;
- "best": Survival only, at 38,760 an hour.

| Structure | Rank 1 | Rank 5 | Rank 10 | Rank 20 | Rank 50 | After the last rank |
|---|---|---|---|---|---|---|
| A. Finite: 20 flat ranks (the 20A draft) | 0.5 h | 2.4 h | 4.8 h | **9.7 h** | — | nothing |
| B. Long: 50 ranks, +4% each, a cosmetic every 5 | 0.5 h | 2.6 h | 5.7 h | 13.3 h | **47.8 h** | nothing |
| **C. Chosen: 20 ranks, +15% each, then Resonance Stars** | 0.5 h | 3.1 h | 8.1 h | **23.4 h** | — | a star every 1.9 h, without end |

**Why C.**

- **A runs out too soon.** A Survival player reaches the last rank in 2.5 hours.
- **B's late ranks are a grind.** Ranks 30 to 50 take 25 more hours, with little between milestones.
- **C keeps the early ranks quick** (rank 5 in an evening), makes rank 20 a real long-term goal (about 23 hours of
  varied play), and never stops paying: each Resonance Star still gives Starlight.
- **Low-level farming is the slowest way.** The Starter Island's dungeons pay a tenth of Survival's rate per minute.
  The 17C overlevel scale already does this, and no new limit was needed.
- **No daily limits.** No clock or timer is involved anywhere.

## 4. Starlight economy simulation

**Starlight earned by one party of three, all starting at rank 0:**

| Hours | Varied play | Casual play |
|---|---|---|
| 1 | 60 (rank 1) | 120 (rank 2) |
| 2 | 180 | 240 |
| 5 | 480 | 570 |
| 10 | 870 | 1,230 |
| 20 | 1,800 | 2,190 |
| 40 | 2,820 | 3,540 |

**Prices:**

| Category | Items | Prices | Total |
|---|---|---|---|
| Titles | 4 | 60–200 | 500 |
| Island decorations | 6 | 80–220 | 820 |
| Auras | 5 | 150–260 | 960 |
| Colour appearances | 6 | 140–200 | 980 |
| **All** | **21** | | **3,260** |

**Pace:**

- **The first purchase** (a 60-Starlight title) comes after about half an hour of casual play.
- **A first aura** comes after about two to three hours.
- **The whole collection** takes about 35 hours of casual or 48 of varied play with one party. It comes sooner when
  fresh level-60 Aminas are brought in, because early ranks are cheaper. That gives players a reason to bring other
  Aminas to Mastery.

**Rules:**

- **No conversion.** Starlight never turns into gold, gems, food or essence, and nothing sells it.
- **No paid randomness.** There is no premium currency and every item is a direct purchase.

## 5. Cosmetic shop demonstration

The **Starlight shop** tab:

- the balance and collection count at the top;
- four category chips with owned counts ("Auras 1/5");
- a grid of items, each with a preview swatch and its price, or **Owned / worn by 2 / placed 3 / Equipped**, or a lock
  with the rank it needs.

**One item** opens a sheet:

- a live 3D preview on the highest-ranked Amina for auras and colours (drag to turn), or a picture;
- the description, the price and the balance.

**Buying:**

- the confirmation reads "Buy Prismatic Choir? … for ✦ 260. You have ✦ 900; ✦ 640 will be left.";
- one confirm only;
- the rules refuse a purchase whose price or balance changed meanwhile, and anything owned already.

**Too little Starlight.** The button is dimmed. The sheet says "You need 210 more Starlight. Win battles with level-60
Aminas to earn more." Tapping anyway buys nothing.

**Wearing.**

- **Choose who wears it** lists the level-60 Aminas. Those below the rank needed are shown with why.
- **Wear** and **Remove** are free, any number of times.
- Each Amina's **Style** sheet has an aura row and a colour row, with a live preview.

**Starlight is shown in two places:** the Mastery screen header (balance and rank summary) and the profile.

Screenshots: `m21-shop.jpg`, `m21-item-preview.jpg`, `m21-confirm.jpg`, `m21-short.jpg`, `m21-style-preview.jpg`.

## 6. The original cosmetic collection

**Auras.** These use the battle's existing pixel-aura system (one instanced mesh), smaller and fainter than a boss's:

| Aura | Price | Look |
|---|---|---|
| Celestial Drift | 180 | Pale gold and sky-cyan |
| Solar Crown | 150 | Sun-gold |
| Lunar Hush | 150 | Moon-silver and lavender |
| Prismatic Choir | 260 | Every colour, in order |
| Quiet Void | 220 | Deep violet cubes, darker than the night |

**Colour appearances.** These change only an Amina's neutral voxels (whites, creams, greys), and lift or deepen the
rest without moving their hue. Its element colours stay readable, its silhouette is untouched, and no new species is
made:

| Appearance | Price | Change |
|---|---|---|
| Gilded Trim | 200 | Pale details to soft gold |
| Moonsilver | 160 | Silver-lavender |
| Frostglass | 160 | Ice-blue |
| Rose Gold | 180 | Rose gold |
| Starlit | 140 | A little brighter, with a faint starlight glow |
| Duskglass | 140 | Deeper, richer colours |

**Island decorations.** These are in the Celestial family of moonstone, brass, amethyst and the Keepers' gold and
violet:

| Decoration | Footprint | Price |
|---|---|---|
| Star-Lamp | 1 × 1 | 80 |
| Amethyst Garden | 1 × 1 | 100 |
| Moonstone Bench | 2 × 1 | 120 |
| Keepers' Banner | 1 × 1 | 140 |
| Lens Arch | 2 × 1 | 160 |
| Little Orrery | 2 × 2 | 220 |

**Titles and emblems:**

| Title | Price | Requirement |
|---|---|---|
| Friend of Kind Souls | 60 | — |
| Wayfinder of the Four Isles | 90 | — |
| Keeper of the Quiet Door | 150 | — |
| Resonant | 200 | An Amina at Mastery rank 10 |

## 7. Cosmetic rendering

All checked in the browser (`tests/browser-mastery21a.test.js`, section 3):

- **In battle.** The lead's aura is 14 motes, in one instanced mesh, on the battle's own frame loop.
  - Its colour appearance gives that Amina its own colour buffers (2 for Kairyu III). Geometry, every other buffer and
    the template stay shared.
  - **A switch** to an Amina that wears nothing removes both at once. The colour buffers are released.
  - **Readability.** The aura sits under the targeting marks and move effects, at 75% opacity.
- **Reduce Motion.** The aura is placed once and holds still (0 animation ticks).
- **Battery saver.** The aura uses 8 motes instead of 14.
- **A hidden page.** The battle loop stops, as before, so the aura does too.
- **2D fallback.**
  - Battles run on the 2D stage.
  - Previews show the portrait with a still ring in the aura's two colours and a gentle filter for the colour
    appearance (`m21-style-2d.jpg`).
- **Resource clean-up.**
  - Eight battles with cosmetics on and off: battle geometries 8 → 10 after the first four (the cache filling), then 10
    after four more.
  - Twenty-four cosmetic changes in the live preview: 13 geometries, 4 textures, before and after.
- **Preview cost.** The live preview's frame interval was p50 16.7 / p95 33.4 ms without cosmetics and p50 16.7 / p95 33.3 ms with an aura and a colour appearance (software WebGL, relative only).

## 8. Island decoration demonstration

**Placing.**

- A decoration is a **reusable design**. Buying it unlocks it for good.
- Place up to **4 of each design on each island**, free, from the Build menu's **Decor** tab or the item sheet's
  **Place one**.
- They move, rotate and store like any decoration. The existing collision and footprint rules apply.
- They produce nothing and give no bonus.

**Duplication and resources.**

- Placing costs nothing, so there is nothing to duplicate.
- On load, a decoration whose design the save does not own is **stored, not deleted**, and so is any beyond four on
  one island.
- Starter Island, the Verdant Wilds, Obsidian Reach and the Celestial Crown all accept every design (tested). Each has
  its 3D model and its 2D drawing.

**Draw calls.** Each design costs at most two draw calls (its solid and its glow batch), like every decoration. Further
copies share the batch and cost none. Measured: starter 77 → 89 with the six designs → 89 with four of each (24 decorations); verdant 85 → 97 with the six designs → 97 with four of each (24 decorations); obsidian 68 → 80 with the six designs → 80 with four of each (24 decorations); celestial 44 → 56 with the six designs → 56 with four of each (24 decorations).

Screenshots: `m21-decor-starter.jpg`, `-verdant`, `-obsidian`, `-celestial`, and `m21-decor-2d.jpg`.

## 9. Player profile integration

**The Mastery tab** in the profile shows:

- best Mastery rank;
- Aminas with Mastery;
- mastered (rank 5+);
- Ascendant (rank 20);
- Resonance Stars;
- Starlight (balance and total earned);
- cosmetics owned (of 21);
- Mastery achievements (of 5).

It also has a title selector, and the line "Player Rank, Amina levels and Mastery are separate: Mastery never changes
the other two".

**Elsewhere:**

- **Under the name:** the chosen title, with its emblem.
- **Achievements:** First Resonance (rank 1), Attuned (rank 10), Ascendant (rank 20), A Whole Chorus (five Aminas at
  rank 5), Collector of Light (ten cosmetics). They are listed in the Achievements tab and the Mastery screen's Rewards
  tab. The other 19 are unchanged.

## 10. Touch-target before-and-after comparison

**Why the earlier approach could not work.** The game's buttons, chips and tabs are cut-crystal shapes (`clip-path`),
and buttons clip their own light sweep (`overflow: hidden`). A browser never hit-tests outside a clip, so 20D's
invisible-margin trick cannot enlarge them.

**What 21A does instead.** It adds **touch slop**, as mobile toolkits do:

- every control in the active layer (the top sheet or scene, or the HUD) has an effective area grown towards 44 × 44
  px;
- the area is clipped to the list it scrolls in;
- any two areas that would overlap are cut back to meet halfway across the gap;
- a tap that hits a control directly always goes to it;
- a tap on nothing tappable goes to the one control whose area contains it;
- a tap on the island itself is never taken by a HUD control more than 8 px away.

Nothing else changes how anything looks.

**Measured** at five iPhone landscape sizes (568×320 to 932×430) on eleven screens: the island HUD, dungeon selection,
the party picker, equipment, the collection, the profile, the Mastery screen, the shop, a shop item, the style sheet and
the Build menu:

| Control | Count measured | Drawn box: smallest / median | Effective area: smallest / 10th percentile / median |
|---|---|---|---|
| Close buttons (×) | 39 | 29 / 34 px | 44 / 44 / **44 px** |
| Tabs | 62 | 22 / 27 px | 42 / 44 / **44 px** |
| Filter and category chips | 62 | 22 / 26 px | 25 / 39 / **44 px** |
| Small sheet buttons | 31 | 29 / 34 px | 28 / 44 / **44 px** |
| Sheet buttons | 66 | 30 / 35 px | 39 / 44 / **44 px** |
| Other controls (cards, list rows, HUD) | 301 | 15 / 38 px | 25 / 37 / 44 px |

"Smallest" is the smaller of width and height.

**Two areas overlapping: none,** on any of the 55 screen and size combinations.

**What stays under 44 px.** A few controls stay under 44 px where neighbours are closer than that allows:

- 12 Collection filter chips on the smallest phones (several rows of 22 px chips);
- a few shop tabs and chips and profile title chips on the 568 × 320 screen.

The chip rows now have 18 px between rows: the one visible layout change, a little more air between rows of chips. Across the five sizes,
the chips' median effective area is now 44 px, from a drawn 26 px.

**Real taps:**

- a tap 4 px below a 26 px profile tab, where the browser alone hits nothing, opens that tab;
- a tap 3 px above a category chip selects it;
- a tap in the middle of the island is never redirected.

**Safe areas** cannot be simulated in Playwright. They are in the iPhone checklist (section 13).

## 11. Save compatibility report

All at rule level (`tests/mastery21a.test.js`):

| Save | Result |
|---|---|
| New save | No Mastery record; not eligible; no announcement |
| Before campaign completion, Aminas at 60 | Nothing added; XP at the cap still discarded exactly as in 20D |
| Completed in 20D (no Mastery fields) | Eligible on load; starts at rank 0; nothing retroactive |
| Completed before the 20C flag existed | Recognised by the 20C repair, then as above |
| A forged flag without the clear | Removed on load, with any Mastery or Starlight it claims |
| Level-60 Aminas, duplicates of a species | Mastery per Amina; duplicates separate |
| Legacy island ownership and buildings | Untouched by the Mastery repair |
| Ranks, Starlight, owned cosmetics, what each Amina wears | Identical after export → import, twice, and after repeated loading |
| Placed decorations | Kept; stored (not deleted) if their design is not owned or one island has more than four |
| Interrupted reward presentation | The Mastery from a win is in the save with the battle result, before the card is drawn |
| Impossible values | Clamped: rank ≤ 20; progress below the next step; spent ≤ earned; balance ≤ earned − spent; unknown cosmetics and wrong slots removed |

No existing player data is removed by any of this. The only deletion is of Mastery or Starlight that a save cannot have
earned.

## 12. Exploit prevention report

| Route | Protection | Tested |
|---|---|---|
| Duplicate rewards after reloading | Mastery is paid inside the battle's own resolution, which advances the run; a reloaded save continues at the next battle | ✓ |
| Incomplete battles | An unfinished battle cannot be resolved (`invalid`), so it pays nothing | ✓ |
| Abandoned encounters | Leaving a run pays nothing | ✓ |
| A defeat | Pays no Mastery | ✓ |
| Developer shortcuts | Mastery is paid only while a won battle is being paid. The panel's level button, feeding and direct XP pay none. Test scenarios are marked `flags.dev`, and **Restore my save** discards them. The panel exists only in the development build (`D.DEV_TOOLS`) | ✓ |
| Repeated first-clear rewards | Mastery rides on battle XP only; a Threshold replay still gives one Keeper's Emblem | ✓ |
| Clock manipulation | Nothing depends on time: no daily limits, no timers (tested with the clock far back and far forward) | ✓ |
| Currency duplication through migration | Nothing is granted on load. The balance can never exceed earned − spent, and spent can never exceed earned | ✓ |
| Practice battles | PvP practice, raids, Hide & Seek and the showcase pay no battle XP, so no Mastery | ✓ (PvP practice) |
| Feeding | Refused at 60; feeding up to 60 leaves no Mastery overflow | ✓ |
| Low-level farming | The 17C overlevel scale (25% for foes five or more levels below) applies first: the Starter Island pays 68 XP a minute against Survival's 646 | simulated |
| Price changes | The confirmation sends the price it showed; a different price is refused | ✓ |
| Releasing a mastered Amina | Refused (its Mastery could not be brought back) | ✓ |

**Which activities award Mastery and Starlight:** won dungeon battles (first runs, replays, guardian and Island Boss
replays), and won Survival waves. Nothing else does.

## 13. Equipment guidance improvements

- **Forge.** In the Forge's equipment list, the free item that would add most to the selected Amina in each slot is
  tagged **★ Recommended**. It is a hint only: nothing is equipped for the player.
- **The result card.** After a win that brings equipment, the card says when it fits a party member's empty slot or
  would be better than what it wears, in the form "<item> fits <Amina>: its empty charm slot. Equip it at the Old
  Forge when you are ready."
- **Already in place from 20D:** the party picker's level-gap line (unworn gear and food on hand) and the defeat
  screen's advice.
- **Unchanged:** enemy strength, XP and caps.

## 14. Outstanding regression investigation

The 20D full run had seven failures in four checks. Each was investigated until its cause was shown.

### Reduce Motion boss card (browser-intro14) — cause shown, test corrected

- **Reproduced** under CPU load (two busy cores): 3 of 4 runs failed, against 1 of 7 without load in 20D.
- **What the diagnostics showed.** In every failure the card had been shown and had already ended when the test looked.
  The test sampled it once, 0.9 s after the 3D stage mounted. With Reduce Motion the card lasts 1.6 s from the battle's
  opening (Phase 18D's design). Under load the stage took longer than 0.7 s to mount, so the single sample came after
  the card's end.
- **The game behaved as designed.** The camera never moved, and the card had no animation.
- **The correction.** The check now records from the moment the battle opens, on every frame (as the 18D boss-intro
  check already did). It asserts the same three things: the card appears and names the boss; it has no animation; the
  camera never moves, before or after the stage mounts.

### Celestial Crown page-node count (browser-celestial20b, and 19B, 18B, 20D) — cause shown, test corrected

- **A census of every element** across five runs found all the difference in one place: the HUD's Amina card (`#comp`).
  For example, +24 rects of an element icon, an evolve badge of 70 rects, or −14 rects.
- **The cause.** The card turns to the next Amina every 3 s, and Aminas' cards differ in size. The count depended on
  which one was showing at each reading. This is why it also failed on the 20C code.
- **The correction.** The card is pinned to one Amina for both readings, in each round-trip check. The check itself (no
  change in geometries, textures or nodes) is unchanged. The 20D geometry suite's node check, loosened in 20D to
  "growth only", is back to its strict form (±3).

### Ivy Archive under heavy load (browser-verdant18b) — cause shown, condition-based wait

- **The failure.** The tap landed on the island beside the archive.
- **The cause.** The test waited until the tap area's position read the same twice, 150 ms apart. Under load the camera
  move's frames can be further apart than that, so two equal readings happened while the camera was still travelling.
- **In the game:** `UI.panning`, the number of camera moves still under way.
- **In the test.** It now waits until the camera has settled, the area has stopped moving, and the point it will tap
  really hits the area. The tap and what it must open are unchanged.

### Intermittent extra geometry (verdant18b, campaign20d) — cause shown, test corrected

The cause was found in three steps.

1. **The first reading was sometimes too early.** A trace of every geometry the renderer uploads (an opt-in hook in
   `src/3d/island3d.js`, on only when a test sets `window.__geoTrace`) found it in 3 of 6 runs. The reading was taken
   while an imported model was still arriving: 134 geometries and 2 textures, then 135 and 4 for good. Both readings
   now wait until the island's counts have held still for about a second.
2. **What had been on screen decided the count.** three.js uploads a geometry the first time it is drawn, and objects
   outside the view are not drawn. A diagnostic, `A.VoxIsland.uploadAll()`, draws everything once with frustum culling
   off. On 12 arrivals, it raised settled readings of 134 or 135 to 138 or 139. Both readings now call it first, so they
   count everything the scene holds, seen or not.
3. **The last geometry was not in the Verdant scene at all.** With that, the check failed consistently: 138 → 139 in
   three runs out of three. A snapshot of the scene's own geometries at both readings showed the same 219, with the same
   owners. The extra one was one of the **Starter Island's** models, kept in the session's model cache (by design, so
   islands reload quickly). It was first drawn when one of the quick round trips happened to show it.

**It is not a leak.** A third reading, added after six more trips, never changed (139 → 139, three runs).

**The correction.** The warm-up now draws all of the Starter Island once (`uploadAll()`) before travelling on. The
Verdant check then passed 4 runs out of 4 (139 → 139 → 139).

**What is unchanged.** The assertion is the same, and stricter now: it counts everything, and has a third reading. The
Obsidian and Celestial round-trip checks use the same strict readings and pass (173 → 173, 140 → 140). The 20D
four-island round's "+1/+2" was this same first-draw effect: never growth on a third run.

## 15. Performance comparison

**Method.** The 20C/20D harness (`tests/browser-celestial20c.test.js`, written to `docs/audit21a/perf.json`):
headless Chromium with SwiftShader software WebGL at 844×390, the same island order and settings. It is compared with
`docs/audit20d/perf.json`. A save without Mastery cosmetics draws exactly what 20D drew.

| Island | Draw calls | Triangles | Geometries | GPU memory (est.) | Heap | Load | Camera pan p50 / p95 |
|---|---|---|---|---|---|---|---|
| Starter | 77 → 77 | 145,853 → 145,853 | 136 → 136 | 34.7 → 34.7 MB | 119 → 120 MB | 3.0 → 3.2 s | 667/717 → 700/850 ms |
| Verdant Wilds | 85 → 85 | 152,204 → 152,204 | 232 → 232 | 47.5 → 47.5 MB | 125 → 110 MB | 4.2 → 4.0 s | 617/717 → 550/767 ms |
| Obsidian Reach | 68 → 68 | 117,770 → 117,770 | 271 → 271 | 41.9 → 41.9 MB | 126 → 108 MB | 2.3 → 2.5 s | 533/567 → 500/717 ms |
| Celestial Crown | 44 → 44 | 116,756 → 116,756 | 298 → 298 | 42.6 → 42.6 MB | 149 → 148 MB | 2.7 → 2.6 s | 533/600 → 467/667 ms |

| Battle (boss, per island) | Load 20D → 21A | Draw calls | Triangles | Frame p50 / p95 (ms) |
|---|---|---|---|---|
| Starter (Heartwood) | 2.6 → 3.4 s | 35 → 35 | 25,354 → 25,354 | 117/133 → 117/150 |
| Verdant (Elder Root) | 2.6 → 2.8 s | 35 → 35 | 27,590 → 27,590 | 117/133 → 117/150 |
| Obsidian (Forge Heart) | 2.9 → 2.6 s | 36 → 36 | 25,978 → 25,978 | 117/267 → 117/150 |
| Celestial (The Two Keys) | 3.0 → 2.5 s | 35 → 35 | 26,642 → 26,642 | 167/300 → 133/167 |

**Other measures:**

- **Quality tiers on the Crown** (High, Balanced, Saver): 26 calls each, triangles identical.
- **The Two Keys' stage change:** 5.7 → 5.5 s.
- **A four-island round:** 2.6 → 2.8 s per island.
- **The twelve-battle session:** geometries 36 → 36 and textures 3 → 3, as in 20D.

**What the cosmetics add, when worn or placed** (`tests/browser-mastery21a.test.js`):

- **An aura in battle:** one instanced mesh (14 motes, 8 in Battery saver), one draw call.
- **A colour appearance:** the wearer's own colour buffers (2 for Kairyu III), no new draw calls; released on a switch
  or when the battle ends.
- **Repeated battles with cosmetics on and off:** battle geometries 8 → 10 → 10 (a cache filling once).
- **Repeated cosmetic changes in the preview:** 13 geometries and 4 textures throughout (no leak).
- **Island decorations:** up to two draw calls per design on an island (section 8).

**The 2D fallback.** It was checked for behaviour (battles and previews work with 3D off, and the decorations draw in
2D), not timed. The harness has no 2D frame measurement, and the 2D views add nothing per frame.

**Reading these numbers.** Draw calls, triangles, geometries and GPU memory are identical on every island and battle.
The time figures move both ways by similar amounts, run to run, on a shared machine. Software rendering puts all the
work on the CPU, so these figures compare runs with one another and do not predict an iPhone's GPU, battery or
temperature.

## 16. Full automated regression

**Full run.** `node tests/run-all.js`: 80 suite results, including the new `mastery21a` rule suite and the 21A
browser suite in three parts. The run was interrupted once when the cloud machine restarted. It was resumed from the
next suite (`FROM=`, added to the runner for this), so every suite ran once.

**Result:** 3,141 checks passed and 2 failed.

- **browser-dev8.** The profile's tabs check failed because 21A had added a Mastery tab for every player. Fixed: the tab
  now appears only once Mastery is open, so a profile is exactly as before until then. Rerun: 42 / 42.
- **browser-verdant18b, the round-trip geometry count.** Investigated to the end (section 14) and corrected. Rerun: 23 /
  23, four times.

**Reruns of everything touched afterwards:**

| Suite | Runs | Result |
|---|---|---|
| browser-verdant18b | 4 | 23 / 23 each |
| browser-obsidian19b | 1 | 25 / 25 |
| browser-celestial20b | 1 | 29 / 29 |
| browser-intro14 | 1 | 12 / 12 (the calm card recorded from the opening) |
| browser-campaign20d, geometry part | 1 | 8 / 8, nodes 0 on the third run (strict again) |
| browser-mastery21a, all six parts | 1 | all pass (20 + 14 + 9 in the full run; touch part 6 / 6 after the chip spacing) |
| mastery21a (rule level) | several | 81 / 81 |

**Diagnostics.** After the full run, only test-only methods were added to the island renderer: `uploadAll`,
`modelCache`, `sceneGeoRefs`, `sceneGeos` and `geoOwner`. None runs unless a test calls it.

**Results by source:**

- **Rule level:** all suites pass, including the 81 new Mastery checks.
- **Browser:** as above.
- **Device:** none.

## 17. Physical iPhone testing

`docs/IPHONE-CHECKLIST.md` is updated for the v52 preview. It has three new test scenarios and four new sections:

- **13. Touch areas:** taps just outside controls, never the wrong neighbour, island taps, close buttons, safe areas.
- **14. Mastery and the shop:**
  - the announcement, the screens, earning, buying, too little Starlight;
  - wearing, in battle, Reduce Motion, Battery Saver, 3D off;
  - titles.
- **15. Island decorations:** placing, moving, storing on all four islands; the limit; no bonus.
- **16. 21A battery, temperature and a long session:** the shop and previews, battles with an aura, backgrounding after
  a rank-up, export and import.

Physical-device results will be recorded separately when they are supplied. None has been run.

## 18. Known limitations

- **No physical iPhone testing.** Frame times come from software WebGL. Battery, temperature, safe-area insets and touch
  feel are untested.
- **Survival is the fastest way to Mastery.** It is about three times faster than Celestial dungeons, because its foes
  are at the party's level. This follows from the existing XP rules; nothing new was added to change it. Watch it on
  devices before considering any change.
- **Some tap areas stay under 44 px.** Some areas cannot reach 44 px without overlapping a neighbour: about a tenth of
  tabs and chips on the smallest phone stop at 37–40 px. The audit lists them.
- **Colour appearances on textured models.** Imported (GLB) creature models have no vertex colours, so they get a
  gentle material tint instead of the neutral-voxel recolour. The current roster's battle creatures are voxel models.
- **Auras on the island.** Auras show in battle and in previews, not on Aminas walking on the island. That would mean
  per-creature effects on the island renderer.
- **Each decoration design costs two draw calls** on an island where it stands, like every other decoration.
- **Mastery cannot move between Aminas.** It stays with the Amina that earned it, including through evolution.

## 19. Phase 21B recommendations

1. **Run the iPhone checklist first**, especially sections 13–16: touch slop, safe areas, auras in battle on a real GPU,
   and battery.
2. **Advanced challenges** (approved in 20A, reserved): the measured margins (30% team health left at the recommended
   level in 20D) leave room for optional harder replays that pay Mastery XP at full rate.
3. **Survival's pace.** If device play confirms Survival dominates, consider a gentle per-run Mastery taper after wave
   20, rather than any daily cap.
4. **Counter coverage.** Give every line an answer to a charged move, or a universal Brace action (from 20D).
5. **Auras on the island companion** (one instanced mesh), and per-species alternative palettes if the owner approves
   specific designs.
6. **Production build.** Set `D.DEV_TOOLS = false` for any release build, so the test scenarios and the developer panel
   cannot be reached.
