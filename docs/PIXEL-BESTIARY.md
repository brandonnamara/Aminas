# Pixel Bestiary: model refinement, element rework and the Uncommon breeding roster

Branch `claude/pixel-bestiary-refine`, built on `codex/aminas-actions` (`d6d0661`). **Nothing was deployed**, and `main`
and both Vercel addresses are untouched. No iPhone result is claimed: every check below ran on a computer.

## Which build this is based on

The newest source on GitHub is `codex/aminas-actions` (17 December). It does not contain some features the brief lists:
Invasion Events, IVs, EVs and 25 Natures, a level cap of 100 (this build's cap is 60), Awakened stages, the Resource
Obelisk, equipment crates, transit assignments, ruin expeditions, Iridescent summoning, or a Pentric model. If a newer
build exists, the work here moves across as separate files: the sculpts, `src/roster-uncommon.js`, the animation engine,
the portraits and the voices.

## Completed

| | Families | Models |
|---|---|---|
| Existing families, re-sculpted | 21 | 63 |
| Pentric, the first Electric Amina (found at Wind Bluff) | 1 | 3 |
| New Uncommon families, bred only | 84 | 252 |
| **Total** | **106** | **318** |

New families by first element: Light 8, Dark 9, Water 9, Grass 8, Fire 6, Air 9, Metal 9, Ground 9, Electric 9,
Iridescent 8. Pictures: `docs/bestiary/`.

Every form has its own voxel model with jointed parts, twelve animations (idle, blink, move, ready, attack, special,
two hits, heal, guard, victory, faint), a portrait baked from that model, a voice, staged battle moves and a Codex entry.

## What changed

* **Models.** Angular pixel faces: a cut eye socket, heavy brow, small hard-edged eye and a snout of the species' own
  shape. Blocks are shaded one by one in the material, which costs no triangles. Third forms stand taller and gain
  anatomy. Neither starter has wings in its first form.
* **Elements.** The names shown are Light, Dark, Water, Grass, Fire, Metal, Ground, Electric, Air and Iridescent. The ids
  inside saves did not change (`nature`, `earth`, `wind` and `resonance` still sit behind four of those names).
* **Breeding.** The first element leads. A pair that can produce several families lets the player choose the egg; with
  nothing chosen it lays the egg it always did. No odds, costs, hatch times or parent-order rules were added.
* **Electric.** Element, essence, moves, sound and the Dynamo Habitat.
* **Battles.** The outline around the active creature is drawn from a light shell, not from a second copy of the creature.
* **Codex.** Portraits load as they scroll into view, because there are now 318 of them.

## Decisions to confirm

1. "Wings must not appear on either starter's first evolution" was taken as form I, because the approved picture shows
   wings on forms II and III.
2. "Emberfix" is the existing Emberix; its name was kept.
3. In defence only the first element counts (`D.TYPING.defence` in `src/roster.js` changes this).
4. Terraflora is now Ground but keeps its Leaf Guard move.
5. Codex milestones and quests still count the first 21 families only, so nobody's progress moved backwards.

## Checks

* Browser suites (Chromium): all 57 suites, run as 73 parts on commit `b334c51`. 71 parts passed. The other two:
  * `mastery21a` found that the Codex element filters had lost part of their touch area. Fixed in `9f8b0bd`; that suite
    and `touch23b` were run again and pass.
  * `library` could not load three.js, because the cloud computer blocks `cdn.jsdelivr.net`. The original code fails there
    in the same way. With the same three.js version served from npm it passes, 11 of 11.
* Tests that pinned the old roster (63 forms, old element names, old breeding totals) now pin the new one. One offline
  update test had a timing fault that the larger download exposed; it now waits until every update attempt has ended.
* Node suites: 42 of 42 pass.
* All 318 models pass the model validator. The largest is Lumifern III at 19,586 triangles, against a budget of 20,000.
* Saves: disposable saves only. An older save keeps every Amina, level, recipe and egg, and the save format is unchanged.
* Seen by eye in the running game at 844 × 390: island, Dynamo Habitat, Codex, Hatchery, detail viewer and battles.

Cost on a computer with software graphics, Balanced quality. These are counts, not iPhone frame rates:

| | Before | Now |
|---|---|---|
| Draw calls in a battle | 22 to 23 | 22 to 23 |
| Triangles in a battle (five pairs) | 14,358 to 23,274 | 24,494 to 50,278 |
| Script memory after five battles | 44 MB | 57 MB |
| Release download, core files | 5.0 MB (2.4 MB compressed) | 9.4 MB (6.3 MB compressed) |

The heaviest battle is Lumifern III against Umbrit III.

## Remaining

* The iPhone playtest: frame rate, heat, and the two starter third forms fighting each other.
* The features listed at the top that are not in this source.
* Optional polish: Cannonis's speckled legs, Shellfin's busy outline, and Kairyu's and Pyrokai's slightly dog-like faces.

## Playing it

```bash
node tools/build-release.js
```

```bash
cd dist && python3 -m http.server 8001
```

Then open `http://localhost:8001/`. This address has its own storage, so existing saves are not touched.

## For the next developer

* `tools/bestiary-shots.js` renders models, `tools/bestiary-bake.js` bakes portraits, and `tools/pin-models.js` pins the
  approved sculpts in `tests/fixtures/bestiary-models.json`. Run the last two only after a deliberate sculpt change.
* `tests/uncommon24.test.js` and `tests/browser-uncommon24.test.js` cover the new roster.
