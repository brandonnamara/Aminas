# Physical iPhone test checklist (Phase 20D)

This is for the project owner, on a real iPhone. None of it has been done by Claude: every result so far comes from
automated simulation or from headless Chromium with software WebGL. Please note the device, the iOS version and the
browser (Safari, or added to the Home Screen) with your results.

**Before you start**

1. Open the development preview (Aminas UI 8, v51) in Safari, in **landscape**.
2. Export your save first: **Settings → Export save file**. Keep the file.
3. Charge to about 80%, unplug, and note the battery percentage and the time.

**Shortcuts for testing** are in the **Developer panel** (**Settings**, then tap the version number seven times), under
**Phase 20D test scenarios**:

- How the buttons work:
  - Each button keeps a copy of your current save on the phone, then loads a ready-made save.
  - Tap once to arm a button, then tap again within four seconds.
- The scenarios:
  - **Celestial Crown, just arrived (Lv 50).**
  - **Before The Two Keys (Lv 60).** Enter the Threshold; the guardian is next.
  - **Before The Two Keys (Lv 52, gear unworn).** This one is for the new guidance and the defeat explanation.
  - **Campaign complete.** The completion card shows on arrival.
- **Restore my save** puts your own save back exactly. Use it when you have finished.

Mark each line ✓ (fine), ✗ (problem: say what happened) or – (not tested).

## 1. First launch

- [ ] **New game.** On a cleared Safari (or a private tab), the title screen appears within a few seconds.
- [ ] **Starting play.** You can pick a starter and reach the island without a stall.
- [ ] **Your own save.** Reopening the preview with your own save goes straight to your island, with nothing missing:
  levels, buildings, gold, food, gems, items.
- [ ] **Landscape.** Rotating the phone keeps the game in landscape.
- [ ] **Edges.** Nothing sits under the notch or the home indicator.

## 2. Touch controls

- [ ] **Buttons.** Every button responds to one tap, including the small ones (the Entity, Settings, the arrows on
  the companion card).
- [ ] **Sheets.** A sheet never closes from the same tap that opened it (the 400 ms tap lock).
- [ ] **Long press and scrolling.** These work where expected: the Collection, the quest list, the bag.
- [ ] **Battle buttons.** No accidental double actions.

## 3. Island navigation

- [ ] **Camera.** Pan, pinch-zoom and double-tap focus are smooth on all four islands.
- [ ] **Travel.** Travel between islands from the Map (Starter → Verdant → Obsidian → Celestial). Note how long each
  takes.
- [ ] **The Celestial Crown's ground.** It shifts from warm gold on one side to violet on the other.
- [ ] **The observatory.** The door has a pale leaf and a dark leaf, and there are amethyst crystals on the terrace.
- [ ] **The Orrery Wheel.** After its dungeon is cleared, it turns slowly.
- [ ] **Reduce Motion.** With **Reduce motion** on (in Settings), the wheel is still.

## 4. Building placement

- [ ] **Placing.** Place, move, rotate and store a building on each island.
- [ ] **The Starwell Habitat.** It is offered after the Bell Loft (Dungeon 8). A fifth one on the same island is
  refused.
- [ ] **No accidental placement.** Dragging the camera never places a building by accident.

## 5. Battle performance

- [ ] **High.** Play three Celestial battles on **High** quality. Note any stutter during attacks and the boss camera.
- [ ] **Balanced and Battery Saver.** Repeat on each. Battery Saver should be visibly simpler, and smooth.
- [ ] **2D battles.** Turn off **3D creatures** in Settings; battles use the 2D backdrops.

## 6. Guardian encounters

- [ ] **Warnings.** For two or three guardians, the warning appears a turn before the charged move.
- [ ] **Guarding.** Guarding takes most of the hit.
- [ ] **The warning text.** It is readable and not cut off.

## 7. The Two Keys (use "Before The Two Keys (Lv 60)")

- [ ] **The Threshold.** On the first entry, "The Threshold" scene plays before the party picker.
- [ ] **The encounter card.** It shows both Keys, and says a defeat starts the encounter again.
- [ ] **Stage I.** A gold banner reads **"Stage I of II · The Light Key"**, and the arena is gold.
- [ ] **Stage II:**
  - a violet banner reads **"Stage II of II · The Shadow Key"**;
  - the light turns violet and the music changes;
  - the same team carries on.
- [ ] **The transition is smooth:** no freeze or black frame.
- [ ] **The win:** **"The door is still"**, with gold and violet light together. Then the ending plays.
- [ ] **A Stage II defeat** (try "Lv 52, gear unworn"):
  - the defeat screen says which stage you reached, that the encounter restarts, and what knocked an Amina out;
  - **Try again** starts at Stage I.
- [ ] **The guidance.** With "Lv 52, gear unworn", the party picker says the team is below the recommendation, and
  points to the unworn gear and the food.

## 8. Story dialogue

- [ ] **Readable at every text size.** Text is readable at each setting (**Aa** button). Nothing is cut off at the
  largest size.
- [ ] **Auto and Skip** work.
- [ ] **The Keepers' Door (the ending).** Both starters appear. The player's choices answer:
  - why the Keepers blamed each other;
  - what the door was for.
- [ ] **The empty mount scene** shows "I left that here. I meant to come back."
- [ ] **The completion card** (after the ending, or the "Campaign complete" scenario):
  - it shows four islands, 40/40, 400 battles and the Emblem;
  - **Continue** goes back to the island.

## 9. Save persistence

- [ ] **Closing during a dungeon.** Close Safari completely in the middle of a dungeon, then reopen. The dungeon
  continues from the same battle.
- [ ] **Closing during The Two Keys.** Close Safari during Stage II, then reopen. The Threshold waits at battle 10, at
  Stage I.
- [ ] **Export and import.** Export, then import the file. Levels, buildings, items, currencies and Codex are
  unchanged.

## 10. Backgrounding and resuming

- [ ] **Leaving.** Switch to another app for 30 seconds during a battle, and again on the island.
- [ ] **Coming back.** The game resumes where it was, with no audio left playing in the background.
- [ ] **Locking.** Lock the phone for a minute and unlock. Note any reload or black screen.

## 11. Battery and temperature

- [ ] **Battery.** After 30 minutes of mixed play on Balanced, note the battery drop (percent) and the time.
- [ ] **Temperature.** Note how warm the phone is: cool, warm, or hot to hold.
- [ ] **Battery Saver.** Repeat 15 minutes on Battery Saver and compare.

## 12. Extended session

- [ ] **One hour of play.** Play for an hour: several islands, ten or more battles, building, a story scene.
- [ ] **Stability.** Note any slowdown that grows over time, any crash or reload, and whether memory warnings appear.

## When you have finished

Use **Restore my save** in the Developer panel, then check that your own island is back. You also have the exported
file from the start. Send the marked list with any screenshots.
