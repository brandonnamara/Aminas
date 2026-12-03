# Physical iPhone test checklist (Phase 22A; earlier sections kept)

This is for the project owner, on a real iPhone. None of it has been done by Claude: every result so far comes from
automated simulation or from headless Chromium with software WebGL. Please note the device, the iOS version and the
browser (Safari, or added to the Home Screen) with your results.

**Before you start**

1. Open the development preview ("Aminas: Light & Shadow", v56) in Safari, in **landscape**.
2. Export your save first: **Settings → Export save file**. Keep the file.
3. Charge to about 80%, unplug, and note the battery percentage and the time.

**Shortcuts for testing** are in the **Developer panel** (**Settings**, then tap the version number seven times), under
**Phase 20D and 21A test scenarios** (the 21B and 21C ones are listed there too):

- How the buttons work:
  - Each button keeps a copy of your current save on the phone, then loads a ready-made save.
  - Tap once to arm a button, then tap again within four seconds.
- The scenarios:
  - **Celestial Crown, just arrived (Lv 50).**
  - **Before The Two Keys (Lv 60).** Enter the Threshold; the guardian is next.
  - **Before The Two Keys (Lv 52, gear unworn).** This one is for the new guidance and the defeat explanation.
  - **Campaign complete.** The completion card shows on arrival.
  - **Mastery just opened (Lv 60, rank 0).** The Mastery announcement shows on arrival.
  - **Mastery ranks 4 / 6 / 11, 900 Starlight.** For the shop, wearing cosmetics and battles with an aura.
  - **Every cosmetic owned (one Amina rank 20).** For decorations, titles and every aura and colour.
  - **21B: Endgame hub, some trials done.** For the Endgame hub, advanced trials and rematches.
  - **21B: Companion wears an aura (rank 11).** For auras on the island.
  - **21C: Elite and Ascended (some done).** For Elite trials and Ascended rematches (one Elite trial and one Ascended
    boss already won).
  - **21C: Ascendant Light earned (all four Ascended).** For the award aura.
  - Test saves are marked as such; Starlight earned in them stays in them.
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

## 13. Touch areas (Phase 21A)

Taps that land just outside a small control now go to it, up to about 44 × 44 points, but never to a neighbour.

- [ ] **Sheet buttons.** Tap just above or below small buttons (the Collection filters, the profile tabs, the Forge's
  Equip and Remove). They respond.
- [ ] **Never the wrong one.** Two buttons close together never swap: a tap between them goes to the nearer one.
- [ ] **The island.** Tapping a building near the edge of the screen still selects the building, not a HUD button.
- [ ] **Close buttons.** The round × closes a sheet with a tap slightly outside its circle.
- [ ] **Safe areas.** On a phone with a notch or Dynamic Island, nothing tappable sits under it in landscape, on the
  island, in battle, in the shop and in the Mastery screen.

## 14. Resonance Mastery and the Starlight shop (Phase 21A)

Use "Mastery just opened" first, then "Mastery ranks 4 / 6 / 11, 900 Starlight".

- [ ] **The announcement.** It explains Mastery in a few lines and shows once. **Later** closes it; it does not come
  back.
- [ ] **The Mastery screen.** It opens from the announcement, the Collection (**✦ Mastery**), the profile (**Mastery**
  tab) and an Amina's page (**Style**). Levels read "Lv 60" and ranks "✦ 11": never confused.
- [ ] **Earning.** Win a Celestial battle with level-60 Aminas. The result card shows a Mastery line for each; when a
  rank is reached, a Starlight banner.
- [ ] **The shop.**
  - Four categories with owned counts.
  - Each item shows its price.
  - Opening an aura or a colour shows a 3D preview you can turn with a finger.
- [ ] **Buying.** The confirmation names the item, the price and what will be left. After buying, the item says
  **Owned**.
- [ ] **Too little Starlight.** The buy button is dimmed and says how much more is needed.
- [ ] **Wearing.** Put an aura and a colour on an Amina at rank 5 or more. Remove them and put them back: no charge.
- [ ] **In battle.**
  - The aura and the colour show on that Amina.
  - Switching to another Amina removes them; switching back brings them back.
  - Targeting rings and move effects stay clear.
- [ ] **Reduce Motion.** The aura is still (no rising motes).
- [ ] **Battery Saver.** The aura is thinner.
- [ ] **3D creatures off.** Battles still work. The style preview shows a still ring of the aura's colours.
- [ ] **Titles.** In the profile's Mastery tab, choose a title; it shows under your name with its emblem.

## 15. Island decorations (Phase 21A; use "Every cosmetic owned")

- [ ] **The Build menu.** The six Starlight decorations are in **Decor**, free, up to four of each per island.
- [ ] **Placing.** Place, move, rotate and store each one on all four islands. A fifth of the same kind on one island
  is refused.
- [ ] **Looks and size.** Each sits well on every island, at the right scale, with no flicker.
- [ ] **No bonus.** None of them produces anything.

## 16. Phase 21A: battery, temperature and a long session

- [ ] **Shop and previews.** Spend 10 minutes in the shop and style sheets, turning previews. Note the battery drop and
  how warm the phone gets.
- [ ] **Battles with an aura.** Play 30 minutes of Survival or Celestial battles with an aura worn. Compare the battery
  and temperature with section 11.
- [ ] **Backgrounding.** Background the game on the result card after a rank-up, then come back. The rank and Starlight
  are kept (also after closing Safari completely).
- [ ] **Save.** Export, then import. Ranks, Starlight, owned cosmetics, what each Amina wears and placed decorations
  are unchanged.

## 17. The Endgame hub (Phase 21B; use "21B: Endgame hub, some trials done")

- [ ] **Where it is.** **Battle** shows a third card, **Endgame**. On a save before the end of the story there is no
  such card.
- [ ] **The hub.** It shows Starlight, trials done (21 / 120), rematches won (1 / 4) and the best Mastery rank. Each of
  the nine entries opens its screen: Mastery, the Starlight shop, advanced trials, rematches, Survival, Island
  Defence, Hide & Seek, the Codex and the endgame achievements.
- [ ] **Safe areas.** Nothing in the hub, the trial list or the rematch screen sits under the notch or the Dynamic
  Island, and the bottom buttons clear the home indicator.

## 18. Advanced trials (Phase 21B)

- [ ] **The list.** **Advanced trials** shows ten dungeons per island with three marks each. Tapping one opens its
  dungeon, with **Advanced trials** under the standard challenges.
- [ ] **Duo Trial.** **Begin** opens the party picker with room for two. A third Amina cannot be added. The rules show
  before entry. In battle, a line under the dungeon label reads "Duo Trial · 0 of 10 won".
- [ ] **Endurance Trial.** After each won battle, health is **not** restored (only the springs between sections help).
  The result card says "no after-battle mending".
- [ ] **Tactical Trial.** It starts at the guardian. The picker shows which answers your party has (guard, soak, stun,
  switch). Guard the charged move: the battle line counts it. Let one land unguarded: a message says the attempt is
  over and the fight can still be finished.
- [ ] **Completion.** Finishing a trial shows "… Trial complete" on the result card, with its Starlight. Doing it
  again pays no more Starlight.
- [ ] **Leaving and restarting.** Leave mid-attempt: the attempt ends. **Restart the attempt** starts it again from its
  first battle.
- [ ] **Closing the game mid-battle.** Start a trial battle, then close Safari completely and reopen. The dungeon
  screen says the attempt was interrupted and offers a restart. (This is on purpose: reloading cannot undo a lost
  fight.)
- [ ] **A strong party (changed in 21C).** With level-60 Aminas on a Starter guardian, the guardian opens ready: its
  warning is on screen at once. Answer it on your first turn. Is that clear, and is there no need to hold back?

## 19. Island Boss rematches (Phase 21B)

- [ ] **The screen.** Four bosses, each with its level, the recommended level, a tactics note and your record.
- [ ] **The Two Keys.** A rematch plays both stages in one battle, with its own music. No story scene plays and
  nothing unlocks. The result card shows the first win's Starlight once.
- [ ] **Again and Back.** **Again** starts a fresh encounter; **Back to rematches** returns to the list.
- [ ] **Leaving.** Leaving a rematch mid-fight records nothing.

## 20. Island companion auras (Phase 21B; use "21B: Companion wears an aura")

- [ ] **On the island.** The companion shows small rising motes in its aura's colours, behind it. Its shape is easy
  to read, and the motes never cover its face.
- [ ] **Only when worn.** Aminas without an aura show nothing. Remove the aura in the Mastery screen: it disappears
  from the island.
- [ ] **Quality.** High: six motes. Balanced: four. Battery Saver: no motes, only a faint glow at the feet.
- [ ] **Reduce Motion.** The motes hold still.
- [ ] **3D island off.** The aura still shows on the 2D island.
- [ ] **Smoothness.** Panning the island with two auras worn feels the same as without them.

## 21. Touch accuracy (Phase 21B)

- [ ] **Small phones.** On the smallest phone you have, the Mastery tabs, shop categories, Collection filters and the
  dungeon list's island chips each respond to a tap just outside them.
- [ ] **Never a purchase by accident.** Tap just outside **Buy** on a purchase confirmation, outside **Leave** or
  **Restart**, and outside the reset button in Settings. Nothing happens; only a direct tap works.

## 22. Phase 21B: a long session, battery and backgrounding

- [ ] **Extended Survival.** Play Survival for 30 minutes with an aura worn on the island and in battle. Note the
  battery drop and how warm the phone gets, and compare with sections 11 and 16.
- [ ] **Rematches back to back.** Play ten rematches in a row. The game stays smooth, with no slowdown by the tenth.
- [ ] **Backgrounding.** Background the game in the middle of a trial (between battles), then come back. The attempt
  is still eligible. Do the same during a battle and come back after a minute: the battle continues (backgrounding
  is not closing).
- [ ] **Save.** Export, then import. Trials completed, rematch records, titles, Starlight and worn cosmetics are
  unchanged.

## 23. Elite trials (Phase 21C; use "21C: Elite and Ascended (some done)")

- [ ] **Where they are.** Open the Heartwood from **Advanced trials** (or the dungeon list). Under the advanced trials
  there is an **Elite trials** box with three trials, one already ticked. Ordinary dungeons have no Elite box.
- [ ] **Before entry.** Each picker says every foe is at a fixed level 60, that your levels never change the foes and
  that equipment counts. Elite Endurance says no health is restored after each win. Elite Duo takes two Aminas only.
- [ ] **In battle.** The enemy shows **Lv 60** even on Starter dungeons. The line under the dungeon label begins with
  "Elite".
- [ ] **Elite Tactical opens ready.** The guardian's warning ("… next turn") is on screen as soon as the battle starts;
  answer it on your first turn. Is that clear, and does it feel fair?
- [ ] **Completion.** The result card says "Elite … complete" with 25 Starlight. Doing it again pays no Starlight, and
  the standard trial's tick is unaffected.
- [ ] **Difficulty.** Try one Elite trial with a team that has a guard (Terraflora, Sylvaneer, Acinus or Zeep) and one
  without. Note which you finished and how hard each felt.
- [ ] **Closing vs backgrounding.** Background the game mid-battle for a minute and come back: the attempt is still
  valid. Close Safari completely mid-battle and reopen: the attempt is marked interrupted.

## 24. Ascended rematches (Phase 21C)

- [ ] **The tabs.** **Rematches** opens on **Standard**; the **Ascended** tab shows four bosses with their own names,
  level 60, a tactics note, your record and the first-win reward.
- [ ] **The look.** An Ascended battle has a soft prismatic glow at the screen edges and a few drifting motes. The
  boss keeps its own model. Nothing covers the move buttons or the health bars.
- [ ] **Warnings.** Every charged move is announced a turn ahead ("… next turn"). None should defeat a full-health
  Amina that guards. Note any hit that seemed unfair.
- [ ] **The Two Keys, Ascended.** One battle with two stages: the Shadow Key steps in straight after the Light Key,
  your health carried over. Lose in Stage II, then **Try again**: it starts again from the Light Key.
- [ ] **Rewards.** The first win shows a title and 40 Starlight; **Again** and a second win show neither. No item, no
  story scene and nothing unlocks.
- [ ] **Reduce Motion and Battery Saver.** With Reduce Motion the motes hold still; on Battery Saver they are gone.

## 25. Prestige rewards (Phase 21C; use "21C: Ascendant Light earned (all four Ascended)")

- [ ] **The aura.** The Starlight shop lists the **Ascendant Light** as earned ("Ascended ×4" on a save without it),
  never with a price. On this save it can be worn like any aura (Mastery rank 3).
- [ ] **On the island and in battle.** The Amina wearing it shows gold-to-violet motes on the island and its aura in
  battle. Compare the smoothness with another aura.
- [ ] **Titles.** **Profile** lists the Ascended titles and "Elite of the Four Isles" only once earned.

## 26. Side-mode achievements (Phase 21C)

- [ ] **Island Defence.** The endgame achievements list three Island Defence achievements. A defence held raises the
  count by one.
- [ ] **Hide & Seek.** Play a full round to its end: it counts. Leave a round early, or skip to the results: it does not.

## 27. Touch on the new menus (Phase 21C)

- [ ] **Targets.** On the smallest phone you have, every button in the Elite box, the Elite pickers and the Ascended tab
  is easy to hit, and the two Rematch tabs respond to a tap just outside them.
- [ ] **List edges.** Scroll a list so a button is half under the bottom edge. Tapping just below the list does
  nothing; tapping the visible part of the button works.
- [ ] **Dungeon list rows.** They are a little taller than before (44 px). Do they still fit comfortably?

## 28. Phase 21C: extended combat, battery, temperature and saves

- [ ] **Ascended back to back.** Play all four Ascended bosses twice in a row (about 15 minutes). The game stays
  smooth, and the tenth battle loads as quickly as the first.
- [ ] **Elite Endurance.** Play one Elite Endurance trial through (about 8 minutes). Note battery drop and warmth, and
  compare with sections 11, 16 and 22.
- [ ] **Safe areas.** The Ascended edge glow and the Elite box clear the notch, the Dynamic Island and the home
  indicator.
- [ ] **Save.** Export, then import. Elite ticks, Ascended records, titles, the Ascendant Light and Starlight are
  unchanged.

## 29. Installed app and offline play (Phase 22A)

**What has and has not been tested.** Automated: in Chromium on a computer (not Safari, not an iPhone), the release
build prepares its offline copy, reopens with the network off, keeps saves through updates and refuses broken files.
Not tested: anything in this section on a real iPhone.

**Before you start.** The development preview on claude.ai **cannot** do this section. It runs inside claude.ai,
where service workers are not allowed and "Add to Home Screen" saves a claude.ai page (Settings there shows
"Development build"). You need the **release build** (`node tools/build-release.js`, folder `dist/`) served from an
**HTTPS** address you choose (for example a private GitHub Pages site or any static host). Serve `sw.js` with
`Cache-Control: no-cache`.

**A save in Safari is not shared with the Home Screen app.** Export your save in Safari first (**Settings → Export
save file**); you will import it into the app in step 4.

1. [ ] **Open in Safari.** Open the HTTPS address in Safari, in landscape. The tab title reads "Aminas: Light &
   Shadow". On the title screen a small pill reads "Downloading the game", then "Preparing offline play", then
   "Offline play ready". Note how long that takes on your connection.
2. [ ] **Add to Home Screen.** Tap Share, then **Add to Home Screen**. The icon is the night sky with the half-violet,
   half-gold moon; the name is "Aminas". Note whether the icon looks right (no white edges, nothing cut off).
3. [ ] **Open the installed app.** It opens without Safari's address bar, in landscape. The notch or Dynamic Island
   and the home indicator do not cover buttons, and the status bar does not cover the top of the title screen. Turn
   the phone to portrait: the "Please rotate" screen appears.
4. [ ] **Import your save** in the app (**Settings → Import save file**). Your progress appears.
5. [ ] **Complete offline preparation in the app.** Settings → **Offline play** reads "Offline play ready" (the app has
   its own storage, so it prepares again). Keep the app open, with a connection, until it does.
6. [ ] **Close the app completely** (swipe it away in the app switcher).
7. [ ] **Turn on Airplane Mode** (and Wi-Fi off).
8. [ ] **Reopen the app from the Home Screen.** It reaches the title screen. **Continue** loads your save.
9. [ ] **3D.** The 3D island draws (note whether a building's model appears a moment after the island, and how long
   it takes); enter a dungeon and play one battle in 3D. Switch 3D off in Settings: the 2D
   island works too.
10. [ ] **Saves offline.** Play for 10 minutes (a battle, a building, collect something). Close the app, reopen it
    (still offline): everything you did is there. Export a save file while offline.
11. [ ] **Back online.** Turn Airplane Mode off and reopen the app. Nothing changes and nothing is lost; Settings still
    reads "Offline play ready".
12. [ ] **Battery.** Note the battery before and after 30 minutes of offline play in the app; compare with sections 11,
    16, 22 and 28.
13. [ ] **Temperature.** Note whether the phone is cool, warm or hot after 30 minutes.
14. [ ] **Storage.** In iPhone Settings → General → iPhone Storage, note the space the app or Safari uses (about 15 MB
    for the game's files is expected, plus the save). Note it again after a week without opening the app, and check
    the save is still there.
15. [ ] **A failure you can cause.** Clear the app's data (delete the Home Screen icon), add it again, and turn on
    Airplane Mode **before** opening it. iOS cannot open a web app whose files never arrived: note exactly what it
    shows.

## 30. Detail packs, updates and moving your save (Phase 22B)

**What has and has not been tested.** Automated, in Chromium on a computer: everything below except the iPhone
itself. Not tested: any of it in Safari or on an iPhone. **This section needs the HTTPS testing address** (see
`docs/PHASE22B.md` §15). It does not exist until the project owner approves the Vercel project. The claude.ai preview
cannot do any of this section.

1. [ ] **Install from the testing address.** Open it in Safari, landscape. The footer reads "… · test build xxxxxxxx".
   Settings → Offline play reads **Core game ready offline**, and **Standard detail · this device · Ready offline**.
   Note how long that took and your connection. High detail and Battery Saver detail read "Not downloaded" with sizes.
2. [ ] **Move your save into Safari, then into the app.** Settings → Your save says the save belongs to **Safari**.
   Tap **Moving your save** and follow it: Export save file (Save to Files), Add to Home Screen, open the app,
   Settings → Import save file. The app shows what is in the file before anything changes; confirm. In the app,
   Settings now says the save belongs to **the Home Screen app**.
3. [ ] **Prepare the app.** In the app, wait for Core game ready offline and Standard detail ready (the app has its own
   storage). Note the storage line in Settings.
4. [ ] **Offline launch.** Close the app completely, Airplane Mode on, reopen. Title screen, Continue, the 3D island
   with its building models.
5. [ ] **Offline play, 20 minutes.** A dungeon battle, a building, feeding, the Starlight shop, a Survival wave, a
   trial battle. Close and reopen (still offline): everything is there.
6. [ ] **Battery Saver offline.** Turn on Battery Saver while offline. The island still draws its buildings (from
   Standard detail). Turn it off.
7. [ ] **An update arrives.** (The owner pushes a second build to the testing branch.) Online, open the app and wait.
   Settings shows **Update downloading**, then **Update ready** with **Restart to update** and **Later**. Note how
   long it took and how much data it used (Settings → Mobile Data, if you can see it).
8. [ ] **Later, and the safe moments.** Tap **Later**: the game carries on, on the old build (footer). Start a dungeon
   battle, then leave the battle screen for the island mid-dungeon (or open Settings during it if you can): Restart to update says to finish the current activity or dungeon first.
9. [ ] **Restart to update.** From the island, Settings → **Restart to update**. The game restarts on the new build
   (footer), your save exactly as it was. Airplane Mode on, close and reopen: the new build opens offline.
10. [ ] **An interrupted update.** (A third build.) When "Update downloading" appears, turn on Airplane Mode. Settings
    says the update could not be prepared; the game keeps working offline on the current build. Turn Airplane Mode
    off: it tries again later and becomes ready.
11. [ ] **The clock.** Settings → General → Date & Time: turn off Set Automatically, move the clock back 2 hours,
    reopen the game. Nothing is lost; timers wait. Set the clock back to automatic.
12. [ ] **A week later.** Without opening the app for a week, check the save is still there and offline play is still
    ready. Note the iPhone Storage figure for the app. Export a save file at the end.

## 31. Long sessions, background and the 23A update (Phase 23A)

**What has and has not been tested.** Automated, in Chromium on a computer: memory over 100 battles and over two
36-battle passes, background and Reduce Motion behaviour, side modes, reopening, the UI at four iPhone sizes with
simulated notches. Not tested: any of it on an iPhone. Use `docs/IPHONE-FEEDBACK.md` for each session.

1. [ ] **The 23A update arrives on your installed app.** Open the Home Screen app (installed in section 30 on build
   `a7a8c393`) with a connection. Settings shows **Update downloading**, then **Update ready**. Tap **Restart to
   update**. The footer shows the new test build; your save is exactly as it was.
2. [ ] **A long session (30 minutes or more).** Battles, dungeons, Survival, the islands, the shop. Note the battery
   before and after, whether the phone gets warm, and any slowdown late in the session compared with the start.
3. [ ] **Panning.** On each island, drag the camera around at Auto, then High, Balanced and Battery Saver. Is it
   smooth? Note which island and setting feel worst.
4. [ ] **Background and back.** Mid-battle, go to the Home Screen for a minute and come back: the battle is where you
   left it. On the island, leave the app in the background for 15 minutes, come back: production has caught up.
5. [ ] **Small controls.** In a creature's details, tap the sound buttons ("Ouch", "Special"); in Settings, the "3D
   voxel island" switch; in a dungeon list, a dungeon row. Note any that are hard to hit or hit the wrong thing.
6. [ ] **Notch and home bar.** In landscape both ways, check that nothing you need to tap is under the notch or
   Dynamic Island, or on the home bar, on: the island, battles, the shop, the endgame screen, Settings.
7. [ ] **Close and reopen** five times in a row (swipe the app away). It opens to the title screen each time, Continue
   works, nothing is lost.

## 32. Build Mode models, frame drops and the 23B update (Phase 23B)

**What has and has not been tested.** Automated, in Chromium on a computer: every building's catalogue picture and
ghost against the island's model at High, Balanced and Battery Saver, the 2D island, moving buildings, Hide and Seek,
and the moving resolution. Your 23A session (iPhone 14, 10 minutes, High) is recorded in docs/PHASE23B.md section 1.
Not tested: any of the below on an iPhone.

1. [ ] **The 23B update arrives on your installed app.** Open the Home Screen app with a connection. Settings shows
   **Update downloading**, then **Update ready**. Tap **Restart to update**. The footer shows the new test build; your
   save is exactly as it was.
2. [ ] **Build Mode pictures.** Build → Catalogue: the Berry Farm (Production) and every habitat (Habitats) look like
   the buildings on your island (the Farm with its red roof and windmill, the Ember Habitat as the lava fortress). A
   faint glow may show for a moment before each picture appears the first time.
3. [ ] **Moving.** Tap Build, then your Old Hatchery, your Farm and a habitat in turn: the see-through copy you drag is
   the same building, green on free ground and red on a blocked spot. Drop it, then Cancel: it goes back.
4. [ ] **Where the frame drops happen.** Play as in your first session (High). Each time you notice a drop, note what
   had just happened: the island first appearing, a battle starting or ending, opening Build Mode, picking up a
   building, panning, a menu.
5. [ ] **Panning.** Drag the island around quickly. It should feel smoother than in 23A; the island may look very
   slightly softer while it moves and sharp again as soon as it stops. Say if the change is visible or distracting.
6. [ ] **Battery.** Note the battery level at the **start** and the end of a 20–30 minute session, and whether the phone
   was charging.
7. [ ] **Temperature** after 20–30 minutes of play: cool, warm or hot, and when it started.
8. [ ] **Offline for longer.** In Airplane Mode, play for 15 minutes including Build Mode (the pictures and ghosts should
   still show the right models), close the app, reopen it offline.
9. [ ] **Touch sizes (closeout).** In a creature's details, tap Hop, Attack, Ouch, Cheer and Special; in Settings, flip
   each switch; in the Collection, tap the element chips and the sort buttons; on the island, the arrows beside the
   Amina portrait. Each should be easy to hit first time.
10. [ ] **Smoother camera movement (closeout).** Settings → "Smoother camera movement" is on. Pan quickly, then switch
   it off and pan again. Say which feels better and whether you see the island soften while it moves.

## 33. Release candidate and optional extended session (Phase 24)

**Release candidate (on the testing address):**
1. [ ] The installed app updates to **v1.0.0-rc.1** with Restart to update. The title screen shows "v1.0.0-rc.1 · saves
   on this device only" and no "provisional title". Settings shows the version, save schema 6 and "rc build <id>".
2. [ ] Your save is exactly as it was.

**Optional extended session.** Only if you want evidence beyond the 10-minute sessions; it is not required for the
release. Record what you see; nothing is estimated from it.
1. [ ] Note the battery level and the time, unplugged, screen brightness as usual.
2. [ ] Play 30–45 minutes at High: the island, a few battles, Build Mode, a side mode.
3. [ ] Note the battery level and the time at the end, whether the phone felt cool, warm or hot (and when it changed),
   and any slowdown, reload or crash.
4. [ ] If it got warm: 15 more minutes with Battery Saver on, and the same notes.
5. [ ] Optional: the same on another iPhone model, if one is available.

## 34. Production v1.0.0 (https://aminas-light-and-shadow.vercel.app)

Not yet done on an iPhone; everything so far on production was checked on a computer.
1. [ ] **Before anything:** in the testing app, Settings → Export save file → Save to Files.
2. [ ] Open https://aminas-light-and-shadow.vercel.app in Safari, Share → Add to Home Screen, open the new icon. It is a
   separate app from the testing one: both icons can stay.
3. [ ] The title screen reads "v1.0.0 · saves on this device only". Settings shows "prod build 6e2f80f05471".
4. [ ] Settings → Offline play reaches "ready". Then airplane mode, close the app fully, reopen: it starts and the 3D
   island draws.
5. [ ] Settings → Import save file → your testing export. Check the preview, confirm, and check your collection,
   island and progress. (Undo last import is there if anything looks wrong.)
6. [ ] Play about 10 minutes: island, Build Mode, a battle. Note temperature and anything odd.
7. [ ] Open the testing app: your testing save is still there, unchanged.

## When you have finished

Use **Restore my save** in the Developer panel, then check that your own island is back. You also have the exported
file from the start. Send the marked list with any screenshots. Physical-device results will be recorded separately from the
automated results.
