# Phase 21B — Advanced Challenges & Endgame Content

Branch `p21b-endgame-challenges`, from `p21a-resonance-mastery` at `668b67d`. Production `main` stays at `0fc9e368`; the
Phase 16A opening is still off by default. Nothing here was tested on an iPhone: every result is a rule-level
simulation or headless Chromium with software WebGL.

**Sources**
- Rules: `src/endgame21b.js`.
- Interface: `src/ui-endgame21b.js` and `.css`.
- Release guard: `src/release21b.js`.
- Simulation: `tools/p21b-sim.js`, output in `docs/audit21b/sim.json`.
- Performance: `tools/p21b-perf.js`, output in `docs/audit21b/perf.json`.
- Tests: `tests/endgame21b.test.js` and `tests/browser-endgame21b.test.js`.

## What was built

- **Advanced trials.** Duo, Endurance and Tactical on all 40 dungeons, 120 objectives in all. They open after the
  campaign. Each is an ordinary replay, chosen before entry, with:
  - its rules shown before entry;
  - live eligibility on the battle screen;
  - failures explained on the result card;
  - leave and restart;
  - one-time Starlight.
- **Island Boss rematches.** The Heartwood Stag, the Forest Crown, the Forge Heart and The Two Keys, as single
  battles, unchanged from the campaign. No story, unlocks or unique items. Each keeps a personal record and pays
  Starlight for its first win.
- **The Endgame hub ("Beyond the Door").** A third card in **Battle**, shown once the campaign is complete, linking to:
  - Mastery and the Starlight shop;
  - advanced trials and rematches;
  - Survival, Island Defence and Hide & Seek;
  - the Codex and the endgame achievements.
- **Island companion auras.** An Amina wearing a Starlight aura shows a small one on the island too, behind it, by
  quality tier. The 2D island shows it as well.
- **Endgame achievements.** Thirteen, in the existing framework, recorded retroactively. They pay nothing. There are
  also five award titles.
- **Touch follow-up.** More room around the smallest controls. Redirected taps no longer reach purchases,
  confirmations or destructive buttons.
- **Release guard.** With `D.DEV_TOOLS = false`, every developer entry point is closed.

**Kept exactly as approved in 21A:**
- level cap 60;
- per-Amina Mastery: 20 ranks, the same formula, then repeatable Resonance Stars;
- shared Starlight, cosmetic only, with all 21 prices unchanged;
- auras from Mastery rank 3, colour appearances from rank 5;
- permanent ownership, free wearing and removal;
- reusable decoration designs, four per design per island.

No stat bonus was added anywhere.

---

## 1. Development preparation and baseline

- **Docs reviewed.**
  - 20A §10: the "Ascendant" tier plan.
  - 20D §3: the Two Keys audit, and §12 on post-campaign play.
  - 21A §18–19: limitations and recommendations.
- **Baseline.** A full regression of the 21A code (`668b67d`) ran in a separate worktree (`/tmp/p21b/base`), so
  development could continue. Results are in §20.

## 2. Approved Mastery decisions

All preserved; see "What was built". The only new Mastery rule is the gentler overlevel taper inside trials and
rematches (§11). It changes Mastery XP only, never ordinary levels or stats.

## 3. The advanced trial framework

- **Unlock.** After the main campaign (the 21A eligibility). Every dungeon is already cleared at that point.
- **The base challenges are untouched.** Flawless, One element and Answer the guardian still work as before, and
  still count during a trial attempt.
- **Two separate boxes.** On a cleared dungeon the screen shows **Optional challenges** (standard) and **Advanced
  trials** (crown icon) apart.
- **Entry.** **Begin** opens the party picker with the trial's rules. For Tactical it also shows:
  - the guardian's objective;
  - which answers this party has (guard / soak / stun / switch);
  - a warning when it has none, or only an unreliable one.
- **One trial per attempt.**
- **Tracking.**
  - `st.run.e21` records the trial, the party, the battles won and whether the attempt is still eligible.
  - The battle screen shows a line such as "Duo Trial · 3 of 10 won" or "Tactical Trial · Answered 1". The encounter
    card names the trial.
- **Failure.** The result card names the reason: "The party was defeated…", "Focal Ray landed unanswered.", "A battle
  was interrupted…". It offers **Try the trial again**. A Tactical failure mid-fight shows at once; the fight can still
  be finished.
- **Abandon and restart.** Leaving the dungeon ends the attempt. **Restart the attempt** begins the same trial with the
  same party from its first battle.
- **Save compatibility.** See §10.
- **No duplicate first rewards.** `st.e21.done[dungeon][trial]` is checked before paying.
- **Enemies are never scaled.**

## 4. Duo Trial

- **Rule.** At most two Aminas, all ten battles from battle 1, combat unchanged.
- **Before entry.** The picker holds two at most, and `R.E21.canStart` refuses three.
- **During the attempt.** Nothing can add an Amina, since a run's party is fixed. A save edited to three is voided on
  load.
- **Completion.** Only when every battle 1–10 is recorded as won in this attempt. A shortcut that skips battles, such
  as the developer panel's "next fight", never completes it.

**Achievability** (12 attempts per dungeon and pair):

| Pair (level 60) | Pre-Obsidian dungeons | Obsidian | Celestial | The Two Keys |
|---|---|---|---|---|
| Lumifern + Cannonis, best gear, moves Lv 5 | 100% | 100% | 100% | 100% |
| Lumifern + Cannonis, no gear, moves Lv 1 | — | 100% | 100% except The Quiet Dome 63% | 88% |
| Terraflora + Zeep (guards), no gear | — | 100% except Bellows 50% | 100% except Dome 88% | 100% |
| Kairyu + Gaiaroki, no gear | — | 100% | 100% | 100% |

**The Two Keys with two:**
- 100% with gear;
- 88% with no gear and Lv 1 moves (the one loss came at battle 10);
- 100% with imperfect play.

A prepared pair of common Aminas clears every dungeon. Nothing rare is needed.

## 5. Endurance Trial

**Healing audit.** Every way health returns:

| Kind | What exists | In the Endurance Trial |
|---|---|---|
| Optional healing outside combat | Only leaving a dungeon and coming back (health resets). On a replay, leaving ends the run. | Leaving ends the attempt. |
| Consumable healing | None. Snacks and Feasts give XP only (and are refused at 60); there are no potions. | Nothing to restrict. |
| Automatic recovery | **After-battle mending:** +40% after each won battle (`partyAfterWin`). | **Waived.** This is the trial. |
| Healing moves | `heal` moves (Hum), `drain` moves (Sun Sprout, Worldroot, Eclipse Fang). | Allowed. |
| Passive recovery | Regen status; the Twilight Pact synergy. | Allowed. |
| Mandatory, game-controlled | The spring at each section end (+50%); a fainted Amina gets up at 20% after a won battle. | Kept. |

**Why the after-battle mending.** The audit found no optional between-battle healing. A "no optional healing" trial
would therefore be an ordinary replay. The brief prefers restricting recovery between battles and keeping combat
abilities, so the trial waives the automatic +40% and keeps everything else. **This is a judgement call to confirm.**

**What ends it** (the full list):
- a defeat;
- leaving the dungeon;
- a battle interrupted by closing the game.

No combat action can fail it, so it has no hidden conditions.

**Achievability.** 100% on all 40 dungeons with a level-60 trio. The lowest party health reached was 67–70%, on The
Hour Clerk, the Bell Loft and The Two Keys. No species or item is needed; it was also 100% at the recommended level
+2 (§7).

## 6. Tactical Trial

**Rule.** Fight the guardian (battle 10). Answer every charged move it lands, at least one, none unanswered, and meet
the guardian's own objective.

**What counts as an answer.** Answers are counted from the battle engine's own events:

| Answer | Counted when |
|---|---|
| Guard | the guard takes the charged hit |
| Soak | it makes the guardian hold its charge |
| Stun | it staggers the guardian while it charges |
| Switch | the Amina switched in resists the move |

- Switching cannot answer moves that can't be resisted, or Wind (a 17B rule); the picker says so.
- Defeating the guardian while it charges is **not** an answer (tested).

**Encounter objectives:**
- Barrier guardians (Forest Crown, Forge Heart, Hour Clerk): break each barrier with a special move. The game
  announces each barrier a turn ahead.
- The Two Keys: answer each Key.
- Echo guardians: an unanswered move would ring an echo; none unanswered covers it.

**How it differs from Answer the guardian.** The standard challenge needs one answer, and other charged moves may
land. The advanced one needs **every** charged move answered, plus the mechanic objective. A long Celestial fight has
2–4 charged moves, so it means answering all of them.

**Why not "answer twice".** A two-answer version was tried first and rejected. A level-60 party defeats every
pre-Celestial guardian on turn 1 or 2, so two answers would mean stalling for 5–6 turns. One answer needs a turn or two
of holding back at most: the simulated player averaged 0.9 holds per fight, at most 6.1. The picker suggests this for
a much stronger party.

**Achievability** (12 attempts per dungeon):
- A common guard team (Terraflora, Zeep, Lumifern) clears 38 of 40 at 100%. The Hour Clerk is 88% (one Hour Seal
  missed). The Waywarden is 0% at level 60 (below).
- The balanced trio without a guard (Lumifern / Cannonis / Emberix) averages 29%: soak and stun are chances, and it
  often has no resister. The picker warns about exactly this.
- A team with a resister is 38–100% where switching applies.

**The Waywarden (The Forgotten Road) is the incompatible case.**
- **The problem.** It has no charged move, so its objective is "break both barriers with special moves". It has 82
  health at level 4, and anything above level 4 defeats it in one blow before it raises a barrier. The simulation shows
  100% at party level 3–4 and 0% from level 5 up.
- **What the game does.** The objective is possible with a newly hatched Amina fed to level 3–4, so it stays. The
  picker says so plainly, with a red warning when the chosen party is above level 4.
- **Proposed alternative, for approval.** A gentler version, for example "win while its barrier is up, with a single
  Amina of level 10 or lower", or dropping this one objective (119 in all).

## 7. Challenge availability matrix

`docs/audit21b/sim.json` → `matrix`. Success rates over 12 attempts per cell:
- Duo / Endurance: the level-60 profile (party health low point in brackets);
- Tactical: three teams. Guard = Terraflora, Zeep and Lumifern; Switch = a team with a resister (— where the move
  cannot be resisted); Trio = Lumifern, Cannonis and Emberix, with no guard.
- Starlight is paid once per trial.

| Dungeon | Island | Rec. | Guardian | Duo | Endurance | Tactical (guard) | Tactical (switch) | Tactical (trio) | Starlight |
|---|---|---|---|---|---|---|---|---|---|
| The Forgotten Road | Starter | 4 | The Waywarden | 100% | 100% (100%) | 0% | — | 0% | 3 |
| The Gathering Hall | Starter | 5 | The Lamplighter | 100% | 100% (100%) | 100% | — | 0% | 3 |
| The Overgrown Reliquary | Starter | 6 | Rootbound Sentinel | 100% | 100% (100%) | 100% | 100% | 100% | 3 |
| The Drowned Steps | Starter | 8 | The Tidewarden | 100% | 100% (100%) | 100% | — | 0% | 3 |
| The Cold Kiln | Starter | 10 | The Kiln Mother | 100% | 100% (100%) | 100% | 100% | 100% | 3 |
| The Hollow Veil | Starter | 12 | Keeper of Unsaid Things | 100% | 100% (100%) | 100% | — | 0% | 3 |
| The Lantern Orchard | Starter | 14 | The Orchard Keeper | 100% | 100% (100%) | 100% | — | 0% | 3 |
| The Windworn Stair | Starter | 16 | The Weathervane | 100% | 100% (100%) | 100% | — | 0% | 3 |
| The Resonance Scar | Starter | 18 | The Echo at the Centre | 100% | 100% (100%) | 100% | — | 0% | 3 |
| The Heartwood | Starter | 20 | The Heartwood Stag | 100% | 100% (100%) | 100% | — | 0% | 3 |
| The Mossgate Steps | Verdant | 22 | The Moss Bastion | 100% | 100% (100%) | 100% | 100% | 0% | 6 |
| The Drowned Aqueduct | Verdant | 24 | The Sluice Warden | 100% | 100% (100%) | 100% | — | 0% | 6 |
| Spore Hollow | Verdant | 25 | The Spore Mother | 100% | 100% (100%) | 100% | 100% | 100% | 6 |
| The Ivy Archive | Verdant | 27 | The Archivist | 100% | 100% (97%) | 100% | 75% | 100% | 6 |
| The Glowworm Terraces | Verdant | 28 | The Lantern Wyrm | 100% | 100% (100%) | 100% | 100% | 100% | 6 |
| The Twin Shrine | Verdant | 30 | The Dawn Warden | 100% | 100% (100%) | 100% | — | 0% | 6 |
| The Canopy Walk | Verdant | 31 | The Canopy Squall | 100% | 100% (100%) | 100% | — | 0% | 6 |
| The Moonwell | Verdant | 33 | The Moonwell Serpent | 100% | 100% (100%) | 100% | — | 0% | 6 |
| The Choir of Roots | Verdant | 34 | The Third Voice | 100% | 100% (100%) | 100% | — | 0% | 6 |
| The Elder Root | Verdant | 36 | The Forest Crown | 100% | 100% (100%) | 100% | 0% | 100% | 6 |
| The Cinder Steps | Obsidian | 38 | The Cinder Warden | 100% | 100% (92%) | 100% | 38% | 100% | 10 |
| The Glasswick Kilns | Obsidian | 39 | The Glassblower | 100% | 100% (99%) | 100% | 38% | 100% | 10 |
| The Basalt Rookery | Obsidian | 40 | The Rookery Matriarch | 100% | 100% (99%) | 100% | 100% | 100% | 10 |
| The Quench Pools | Obsidian | 41 | The Quenchwarden | 100% | 100% (95%) | 100% | — | 0% | 10 |
| The Deep Seams | Obsidian | 42 | The Lamp-Eater | 100% | 100% (90%) | 100% | — | 0% | 10 |
| The Mirror Gallery | Obsidian | 43 | The Dusk Warden | 100% | 100% (99%) | 100% | — | 0% | 10 |
| The Magenta Hollows | Obsidian | 44 | The Lantern Below | 100% | 100% (77%) | 100% | — | 0% | 10 |
| The Charred Orchard | Obsidian | 45 | The Ashbloom | 100% | 100% (88%) | 100% | 75% | 100% | 10 |
| The Great Bellows | Obsidian | 46 | The Bellows Wind | 100% | 100% (82%) | 100% | — | 0% | 10 |
| The Heart of the Forge | Obsidian | 47 | The Forge Heart | 100% | 100% (70%) | 100% | 63% | 88% | 10 |
| Cloudstair Landing | Celestial | 48 | The Stair Warden | 100% | 100% (84%) | 100% | — | 0% | 16 |
| Starfall Terrace | Celestial | 49 | The Shard Gardener | 100% | 100% (89%) | 100% | — | 0% | 16 |
| The Orrery Wheel | Celestial | 50 | The Orrery Keeper | 100% | 100% (70%) | 100% | 38% | 38% | 16 |
| Cloud Sea Cistern | Celestial | 51 | The Mist Serpent | 100% | 100% (89%) | 100% | — | 0% | 16 |
| The Lens Gallery | Celestial | 52 | The Focal Lantern | 100% | 100% (71%) | 100% | — | 0% | 16 |
| The Hall of Two Doors | Celestial | 53 | The Dusk Steward | 100% | 100% (81%) | 100% | — | 0% | 16 |
| The Chart Room | Celestial | 54 | The Hour Clerk | 100% | 100% (68%) | 88% | 38% | 38% | 16 |
| The Bell Loft | Celestial | 55 | The Cracked Bell | 100% | 100% (69%) | 100% | — | 0% | 16 |
| The Shadowed Dome | Celestial | 56 | The Night Curator | 100% | 100% (76%) | 100% | — | 0% | 16 |
| The Threshold | Celestial | 57 | The Two Keys | 100% | 100% (69%) | 100% | — | 0% | 16 |

**Summary**
- **Available.** All 120 objectives can be started and every one can be achieved. The Waywarden's needs a level-3–4
  party (§6).
- **Easy at level 60.** Duo and Endurance are 100% everywhere. This follows from "do not scale enemies": every dungeon
  was tuned for a first campaign at its recommended level. Even at the recommended level +2, with best gear, they stay
  100%; Tactical with the guard team is 95% there.
- **Proposal, not built.** An optional "At the Line" eligibility (party at most recommended +2, no gear), as 20A
  suggested, would make Duo and Endurance real challenges. It needs your approval.

## 8. Advanced challenge rewards

| Reward | Amount | Repeatable? |
|---|---|---|
| Trial Starlight, once per dungeon and trial | Starter 3, Verdant 6, Obsidian 10, Celestial 16 (1,050 for all 120) | No |
| First rematch win | 20 / 30 / 40 / 60 (150 for all four) | No |
| Mastery in every trial attempt and rematch | overlevel taper floor 75% for level-60 Aminas (§11) | Yes (modest) |
| Award titles | Pairbound (all 40 Duo), The Unmended (all 40 Endurance), The Answer (all 40 Tactical), Ascendant of the Trials (all 120), Undaunted (all four rematches) | Once |
| Achievements | 13 (§15) | Records only |

- **Constraints met.** No stats, no gold, gems, food or essence from trials, no conversion, no daily element, and first
  clears can't be farmed.
- **Effect on the 3,260-Starlight shop.** All one-time trial and rematch Starlight together is 1,200, 37% of the shop.
  Finishing every trial once takes about 20.6 hours of play, at the simulated success rates and attempt lengths.
  Prices are unchanged.

## 9. Island Boss rematches

- **Where.** Endgame hub → **Island Boss rematches**. A card per boss shows:
  - the portrait, island and level, and the recommended level;
  - its charged moves and mechanic;
  - a tactical summary that names the guard / soak / stun / switch answers;
  - the personal record: wins, losses, best turns and health left, and "won with two".
- **The battle.** One battle with the boss's campaign spec and environment, so the charged-move warnings work as in the
  campaign. The Two Keys keep both stages in one battle, with the finale music. A defeat in either stage means a retry
  starts the whole encounter (tested).
- **Nothing from the campaign is repeated.** No story scene, no completion or unlock, no island-boss record, no
  dungeon clear count, no items. Night Mail and the Keeper's Emblem are never given again (tested).
- **Rewards.** A boss battle's gold and food, plus XP: Mastery with the 75% taper floor. The first win against each pays
  Starlight once.
- **Recording.** Only a finished battle is recorded, once (a second resolve is refused). Leaving pays and records
  nothing.

## 10. Boss rematch balance

From `sim.json` → `rematch`: 24 fights per row, unchanged campaign configurations. Each cell is win rate, average turns
and party health left on a win.

| Team | Heartwood Stag (24) | Forest Crown (39) | Forge Heart (50) | The Two Keys (60) |
|---|---|---|---|---|
| Balanced trio, 60, best gear, moves 5 | 100% · 1 · 100% | 100% · 4.1 · 100% | 100% · 14.5 · 76% | 100% · 7.5 · 82% |
| Balanced trio, 60, no gear, moves 1 | 100% · 1 · 100% | 100% · 7 · 92% | 100% · 16.3 · 61% | 100% · 14.3 · 42% |
| Guard trio (Terraflora, Zeep, Acinus) | 100% · 1 · 100% | 100% · 5 · 100% | 100% · 9.5 · 99% | 100% · 13 · 90% |
| Swift trio (Zephyr, Umbrit, Kairyu) | 100% · 1 · 100% | 100% · 3 · 96% | 100% · 13.2 · 65% | 100% · 11.1 · 65% |
| Two Aminas, geared | 100% · 1 · 100% | 100% · 4.1 · 100% | 100% · 14.5 · 66% | 100% · 7.5 · 75% |
| Two Aminas, no gear, moves 1 | 100% · 1 · 100% | 100% · 7 · 89% | 100% · 16.3 · 44% | 100% · 14.3 · 18% |
| Imperfect play, no gear | 100% · 1 · 100% | 100% · 7.1 · 92% | 100% · 16.6 · 61% | 100% · 15.5 · 37% |
| Basic attacks only, no gear | 100% · 2 · 99% | 100% · 11.2 · 73% | 100% · 25.1 · 42% | **17%** · 18.5 · 10% |
| Basic attacks only, best gear | 100% · 1 · 100% | 100% · 6 · 92% | 100% · 14.6 · 63% | 100% · 14.6 · 51% |

**What this shows**
- Only The Two Keys still asks anything of a level-60 party: tactics or gear.
- The Forge Heart is a long fight, but never lost.
- The Heartwood Stag and the Forest Crown fall in one to seven turns.

The campaign configurations were not changed.

**Proposal for approval (not built): "Resonant" rematch variants.** The same four bosses at level 60 with the Celestial
foe tier (×1.3 health, ×1.18 attack), each with its own mechanics, offered alongside the normal rematch. They would pay
the same Starlight once more and get an achievement. That would give the first three bosses a reason to be replayed.

## 11. Endgame activity balance

`sim.json` → `economy`: Mastery XP per level-60 member per minute, through the real pay-out. Ranks per hour use the
average rank cost; Starlight per hour is for a party of three (two for Duo).

| Activity | XP / min | Ranks / h | Starlight / h | Losses |
|---|---|---|---|---|
| Replay every Starter dungeon | 68 | 0.35 | 37 | 0 |
| Replay every Verdant dungeon | 142 | 0.73 | 77 | 0 |
| Replay every Obsidian dungeon | 150 | 0.77 | 81 | 0 |
| Replay every Celestial dungeon | 203 | 1.04 | 110 | 0 |
| **Survival to wave 20 / 40** | **617 / 636** | 3.17 / 3.27 | 333 / 343 | 0 |
| Duo attempts, Starter / Verdant / Obsidian / Celestial | 202 / 423 / 442 / 464 | 1.0–2.4 | 73–167 | 0 |
| Endurance attempts, same islands | 202 / 423 / 442 / 469 | 1.0–2.4 | 109–253 | 0 |
| Tactical attempts (guardian only), same islands | 99 / 152 / 242 / 217 | 0.5–1.2 | 53–131 | 6–10 failed |
| Rematch: Heartwood / Forest Crown / Forge Heart / Two Keys | 304 / 343 / 224 / 524 | 1.2–2.7 | 121–283 | 0 |

**Why Survival is three times faster.**
- Celestial foes are levels 45–60. A level-60 party gets 31% of their XP on average under the 17C overlevel taper
  (25% for a foe five or more levels below).
- Survival foes are at the party's level from wave 5, so they pay 100%, and the fights are short.

Nothing about Survival is wrong, and it was not changed.

**What was applied (modest).** In trial attempts and rematches, the taper never goes below 75% for a level-60 Amina.
This affects Mastery only: ordinary XP below 60 is exactly as in any replay (tested). Celestial trials go from 203 to
about 465 XP/min. Survival stays the fastest single activity, but varied endgame play is no longer a third of it.

**What was not applied (for approval).**
1. **No taper at all in trials and rematches.** Celestial trials would reach about 610 XP/min (Survival's level) and
   the Forge Heart rematch about 300.
2. **A gentle per-run Mastery taper in Survival after wave 20.** This only matters if device play confirms it
   dominates.

No daily caps were added.

**Repetitive farming.**
- Every repeatable reward is Mastery XP at or below Survival's rate. Starlight from trials and rematches is one-time.
- The fastest repeatable trial loop (Endurance on the Celestial Crown) is 76% of Survival's rate.

## 12. Endgame hub

- **Entry.** **Battle** → **Endgame**, a third card that appears only once the campaign is complete. There is also a
  link in the profile's Mastery tab.
- **Contents.** A summary row (Starlight, trials, rematches, best rank) and nine entries, all reusing existing screens.
  Only the trials list, the rematches and the endgame achievements are new.
- **No new island.**
- **Locked before completion.** `UI.endgame()` refuses (tested).

## 13. Island companion auras

**How they're drawn.** Island creatures are an SVG layer, in 3D and 2D alike, so the aura is a few pixel motes in that
layer:
- drawn behind the creature, so the silhouette is unchanged;
- animated by one shared CSS keyframe, with no per-frame script, no emitter and no WebGL;
- read from the 21A records (`M.worn`), so it shows only on an Amina that owns the aura and has rank 3 or more.

| Setting | Motes |
|---|---|
| High | 6 |
| Balanced | 4 |
| Battery Saver | 0 (a faint glow at the feet) |
| Reduce Motion | still |

They pause with the island (rest, a menu over it, a hidden tab), through the existing perf classes. They also show on
the 2D island.

**Cost.** The 3D island's draw calls are identical with and without auras. See §19 for the DOM nodes and frame times.

## 14. Cosmetic integration audit

All 21 cosmetics were checked in `tests/endgame21b.test.js` §10:
- **Prices** are exactly the 21A prices (3,260 in all), and each is bought once at its price.
- **Ownership is permanent.** Buying again is refused; ownership survives battles, trips and save/load.
- **Wearing.** Auras from rank 3, colours from rank 5 (rank 3 cannot wear a colour). Wearing, changing and removing
  are free.
- **Profile titles.** Shop titles and award titles both work.
- **Decorations.** Four per design per island, a fifth refused. Collision: no placing on an occupied cell.
- **Transitions.** A battle and a trip to another island change nothing owned, worn or placed.
- **No effect on play.** `R.partyFighter` stats and moves are identical with and without cosmetics, and decorations
  produce nothing.

The 21A browser tests (auras in battle, Reduce Motion, Saver, 2D, clean-up) also pass in the 21B regression.

## 15. Endgame achievements

Thirteen were added to `D.ACHIEVEMENTS` (marked `e21`). The 24 earlier ones are unchanged.

| ID | Name | Goal |
|---|---|---|
| e21_bonded | Bonded | Mastery rank 5 |
| e21_star | First Star | a Resonance Star |
| e21_stars10 | Constellation | 10 Resonance Stars |
| e21_ascend3 | Three Ascendants | three Aminas at rank 20 |
| e21_wardrobe | Every Light | all 21 shop cosmetics |
| e21_codex | The Whole Codex | every obtainable species |
| e21_lines | Every Family | every evolution line |
| e21_trial1 / trial30 / trial120 | Beyond the Door / Seasoned Challenger / Every Trial | 1 / 30 / 120 trials |
| e21_rm1 / rm4 | Old Rivals / Undaunted | 1 / 4 rematch wins |
| e21_keys2 | Two Against Two | The Two Keys rematch with two Aminas |

With 21A's ranks 1, 10 and 20, "five at rank 5" and "ten cosmetics", this covers every item the brief lists.

- **Retroactive.** The framework records already-met achievements quietly on load (tested on a save with ranks,
  trials and a rematch).
- **No duplicates.** Achievements carry no reward; titles are recorded once.
- **No new currency.**
- **Test change.** In `tests/mastery21a.test.js`, "24 achievements" now counts the ones without the `e21` mark. Its
  claim, that 21A added five and none earlier changed, is unchanged.

## 16. Side modes after the campaign

| Mode | After the campaign | Endgame relevance |
|---|---|---|
| Survival | Opens and runs (tested); also in the hub | The fastest Mastery activity (§11) |
| Island Defence | A team of three can be fielded (tested); in the hub | No battle XP, so no Mastery. Gold and daily tasks only |
| Hide & Seek | Rules loaded, opens from the hub (browser test) | No rewards beyond its own |

**Proposal (not built):** a few cosmetic achievements for them, such as "win 25 raids" or "be the last hider 10 times",
using their existing counters. They would add reasons to play without changing the modes.

## 17. Mobile accessibility follow-up

**The 21A 37–40 px controls.** The fixes are spacing only; the controls keep their crystal shapes and sizes:

| Control | Fix |
|---|---|
| Mastery tabs and shop categories | more room between their rows (22 px and 18 px) |
| Collection filters | 8 px of room above the first row |
| Dungeon screen's stacked buttons and list rows | 14 px and 6 px gaps |
| Island chips on phones up to 440 px tall | 16 px row gap and a 28 px minimum height |

**Result, from the 21A touch audit re-run on 21B:**
- tabs: minimum effective area 37 → **44** px;
- buttons, chips and tabs: 10th percentile **44** px;
- controls under 44 px: 9 → 5.

All five left are controls half-hidden under a list's edge, such as the profile's "None" title chip before scrolling.
Only their visible part counts, by design.

**New menus at five sizes.**
- No overlapping areas, and median effective size 44 px.
- None of the new 21B controls is under 44 px.
- 12 older controls on those screens still are: rows partly under a list edge, the "None" chip, and older dungeon-list
  rows.

**Redirected taps.** These need a direct hit (`UI.tapRisky`) and are never reached by a tap just outside them:
- purchase confirmations;
- every confirmation dialog's "yes";
- buy, craft, merge, evolve, upgrade and hatch-now;
- release and reset;
- leaving a dungeon, leaving a battle and restarting a trial;
- claims and raids.

They still count when areas are worked out, so no neighbour grows into them. Real taps beside the purchase and
confirmation buttons were tested: nothing happens.

## 18. Save integrity and exploit prevention

| Case | Behaviour | Test |
|---|---|---|
| New campaign save | No `st.e21`; trials and rematches refused (locked) | ✓ |
| Completed campaign save | Everything open; nothing granted on load | ✓ |
| Existing Mastery, Stars, Starlight, cosmetics | Untouched by 21B; trial Starlight adds to `earned` and the balance (the 21A repair stays consistent) | ✓ |
| Placed decorations | Unchanged through battles, trips, save/load | ✓ |
| Trial in progress, saved between battles | Still eligible after load; completes | ✓ |
| Battle interrupted (saved mid-fight, reloaded) | Attempt void, says why; the run continues as a replay | ✓ (rules and browser) |
| Party edited in the save (Duo with three) | Attempt void on load | ✓ |
| Shortcut skips battles (developer "next fight") | Never completes a trial | ✓ |
| Leaving or abandoning | Attempt ends; nothing paid | ✓ |
| Rematch left unfinished | Nothing recorded or paid | ✓ |
| Rematch resolved twice | Refused | ✓ |
| Forged records (unknown dungeons or trials, titles not earned, impossible totals) | Cleaned on load | ✓ |
| Trial records in a save that is not complete | Removed on load | ✓ |
| Export / import with a trial in progress | Kept; repeated loading changes nothing further | ✓ |

**What can't be prevented.** Re-importing an older exported save can undo a lost attempt. This is the same for every
offline game with save files, and rewards stay one-time either way.

**Developer shortcuts.**
- "Next dungeon: go to its boss" cannot complete a trial.
- The scenario buttons build test saves marked `flags.dev`, and exist only in the developer build.

No existing player data is removed: the repair only drops 21B records that cannot be valid.

## 19. Performance and stability

Chromium + SwiftShader (software WebGL), 844×390, DPR 2, on the same machine with nothing else running, one commit
after the other. **Not an iPhone**: compare rows with each other, never with a device.

**Against 21A.** `tests/browser-celestial20c.test.js` with `PERF_OUT`, run on `668b67d` and on the final 21B tree.

| Island or battle | Draw calls | Triangles | Geometries | Textures | Graphics memory | Load (ms) 21A → 21B |
|---|---|---|---|---|---|---|
| Starter Island | 77 = 77 | 145,853 = | 136 = | 4 = | 34.66 MB = | 3,010 → 2,959 |
| Verdant Wilds | 85 = 85 | 152,204 = | 232 = | 4 = | 47.5 MB = | 3,760 → 4,364 |
| Obsidian Reach | 68 = 68 | 117,770 = | 271 = | 4 = | 41.9 MB = | 2,322 → 2,411 |
| Celestial Crown | 44 = 44 | 116,756 = | 298 = | 4 = | 42.57 MB = | 2,223 → 2,326 |
| Heartwood boss battle | 35 = 35 | 25,354 = | 52 = | 7 = | — | 3,273 → 3,250 |
| Forest Crown battle | 35 = | 27,590 = | 55 = | 7 = | — | 3,659 → 3,151 |
| Forge Heart battle | 36 = | 25,978 = | 59 = | 7 = | — | 3,672 → 3,237 |
| The Two Keys battle | 35 = | 26,642 = | 58 = | 7 = | — | 3,330 → 3,398 |

- **Quality tiers.** Calls and triangles are identical at every tier on every island.
- **Frame times.** Idle p95 is 16.7–16.8 ms on both commits.
- **Transitions and battles.** Four four-island round trips grow no geometries, textures or nodes on either commit. An
  extended 12-battle session: geometries 36 → 36, textures 3 → 3, on both.
- **The Two Keys stage change.** 5,963 → 5,995 ms.
- **Load times.** The changes in both directions (±600 ms) are run-to-run noise.

**What 21B adds** (`tools/p21b-perf.js`, `docs/audit21b/perf.json`):

| Measurement | Result |
|---|---|
| Island auras: draw calls and triangles, with vs without (Balanced, Saver, 2D) | Identical (28 / 28, 22 / 22, 26 / 26) |
| Island auras: High | The first reading after loading is higher whichever comes first (with auras first: 42 then 27 without; without first: 41 then 27 with). An ordering effect of the first measurement, not the auras. |
| Island auras: page nodes | +2 to +8 (one SVG group per wearer: a glow and up to 6 motes) |
| Island auras: frame times | Idle p50 16.7 ms, p95 16.7–16.8 ms with and without, at every tier. Camera pans within run-to-run variation. |
| Endgame menus, call → drawn (median of 5) | Hub 91 ms, trials 107 ms, dungeon with trials 95 ms, rematches 86 ms, achievements 102 ms, Starlight shop 87 ms |
| 12 rematches through the battle screen (all four bosses) | Load median 1.6 s. Battle resources after: 35 calls, 12 geometries, 2 textures, 4 cached templates. Page nodes back to the island's count. |
| 12 trial attempts (start, battle, leave) | Load median 1.5 s. Geometries 12 → 18 and templates 4 → 6: the battle model cache keeping new species, by design. Nodes unchanged. |
| 16 island trips with auras worn | Round 1 fills the 21A model cache (geometries 55 → 201, textures 2 → 4). Rounds 2–4 add nothing (201 → 201, 4 → 4, nodes 2,444 → 2,444). Heap after a forced garbage collection: 102 → 104 MB. |
| Long session (everything above in sequence) | Nodes 2,526 → 2,444. Heap 37 → 104 MB after garbage collection, almost all of it the four islands' cached models (it stays at 102–104 MB from round 1 on). No page errors. |
| 2D island with auras | Same frame times; +8 nodes |

The model cache and resource clean-up behave as in 21A. No device performance is claimed.

## 20. Regression

**Baseline (21A code, `668b67d`, before any 21B work).** One full run in a separate worktree: **3,191 passed, 2
failed** across 81 suite runs.

The two failures:
- `browser-intro14`: "left alone, the introduction ends by itself". The timing itself, 2,354 ms, was within the
  limit; the card had not yet been cleared away when it was read.
- `browser-hideseek12c`: "a short tap still turns the Seeker", read one frame after the tap.

Both ran while the simulator and browser checks were also running on this 2-core machine. **Both passed when re-run
alone on the same 21A code** (12/12 and 58/58). Each read its result after a fixed wait.

**Test corrections in 21B (assertions unchanged).**
- Both checks now wait for their condition, with a 3-second limit, before reading.
- `tests/mastery21a.test.js`: its achievement count now counts the 21A-era achievements (those without the `e21`
  mark). Its claim, that 21A added five and none earlier changed, is the same.

**Final regression (the final 21B code).** One uninterrupted `node tests/run-all.js` run, with nothing else on the
machine: **3,349 passed, 0 failed** across 85 suite runs.
- This includes the new suites: `endgame21b.test.js` (100 checks) and `browser-endgame21b.test.js` in three parts
  (25 + 18 + 13).
- No code changed after it started. Only these documents, the review page and the preview were made afterwards.

**One intermittent failure during development, then passing.** The 21A touch suite's tab-tap check failed once while
the baseline and the simulator were running. It passed 6/6 on the re-run, and again in the final regression.

## 21. Release security preparation

**Developer-only features, and what `D.DEV_TOOLS = false` does:**

| Feature | Reached by | With DEV_TOOLS off |
|---|---|---|
| Developer testing panel | 7 taps on the version line (Settings) | Closed (was already gated; the act is now a no-op too) |
| Resource, level, rank, egg, timer and production grants; dungeon shortcuts | panel buttons (`dev`) | No-op |
| Monster showcase, sound check, living-pixel scene | panel buttons | No-op |
| Test scenarios (20D, 21A, 21B) and Restore my save | panel | `UI.devScenarios` removed; acts no-op |
| Performance test (island and battle benchmarks) | Settings | Hidden and disabled |
| `?scene=livingpixel` | URL | Now gated (was open) |
| `?dev18` (planned-guardian notes) | URL | Now gated (was open) |
| `?p15`, `?p16` prototypes and the 16A opening | URL or localStorage | Already gated |
| Celestial preview unlock | developer code path | Already gated |
| `window.__geoTrace`, `__terrainMode`, `__spriteMode` | set by a test before load | Inert unless set; nothing in the game sets them |

All of this was verified in the browser with `DEV_TOOLS` switched off at load (`browser-endgame21b` §6).

**Excluding developer code entirely.**
- These files can be left out of a production build: `src/bench.js`, `src/voxel-proto15.js` and
  `src/voxel-proto15d.js`. Together they are about 93 KB.
- Everything that uses them checks they exist first (`A.Bench`, `A.Proto15`).
- These files mix player features with developer code and must stay; their developer parts are gated at run time:
  - `src/ui-campaign20d.js`: defeat and completion UI, plus the scenarios;
  - `src/ui.js`: Settings, plus the panel;
  - `src/voxel-showcase.js`: its move data is used by battles.
- Recommended build step: set `DEV_TOOLS = false`, drop the three files' script tags, and run the browser suite once.

Not deployed.

## 22. Physical iPhone testing

`docs/IPHONE-CHECKLIST.md` is now v53, with new sections 17–22:
- the Endgame hub;
- advanced trials (including closing the game mid-battle);
- rematches;
- companion auras;
- touch accuracy (including "never a purchase by accident");
- a long session with battery, temperature, backgrounding and save persistence.

The project owner is responsible for physical testing. No physical-device results exist yet; they will be recorded
separately from the automated results above.

## 23. Scope

Not implemented, as instructed:
- new islands, new species, a level cap above 60, stat-based Mastery or real-money purchases;
- multiplayer changes, offline or service-worker work, and production deployment.

## Known limitations

- **No physical iPhone testing.** All numbers come from simulation or software WebGL.
- **Duo and Endurance are easy at level 60.** The enemies are unscaled, as instructed; "At the Line" is proposed (§7).
- **The Waywarden's Tactical Trial needs a level-3–4 party.** An alternative is proposed (§6).
- **The Tactical Trial needs an answer.** A party without a guard, a resister, a soak or a stun cannot meet it. The
  picker warns before entry, and soak and stun are chances.
- **A much stronger party has to hold back.** About a turn or two on early guardians, until the first charge.
- **A reload mid-battle voids a trial.** This includes a crash or iOS closing the tab. Backgrounding does not.
- **Re-importing an old save can undo a lost attempt.** Rewards stay one-time.
- **Island auras are SVG motes**, not the 3D battle aura. They are intentionally simpler.
- **Survival stays the fastest Mastery activity.** By design for now; the options are in §11.

## Phase 22 offline recommendations

Phase 22 is not started. These recommendations build on 20A §11.

1. **Vendor three.js.** It is the only network dependency the game needs to run.
2. **A versioned service worker.** Cache-first for `index.html`, `src/`, `assets/` and models, with the version tied
   to `D.VERSION`. Updates prompt and never swap mid-session.
3. **Keep saves in localStorage, plus export/import.**
   - Saves stay in localStorage; the 21B data is a small addition.
   - Ask for persistent storage (`navigator.storage.persist()`) on the Home-Screen app.
   - Remind the player to export, since Safari can clear storage for sites not used for seven days.
4. **Offline-safe developer guard.** The release build should ship with the §21 exclusions, so nothing developer-only
   is cached.
5. **Tests.** Run the browser suite offline: block the network after the first load. Then check what happens when the
   cache version changes during a trial attempt; the save format is unaffected.
