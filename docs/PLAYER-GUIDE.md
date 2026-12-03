# Aminas: Light & Shadow — player guide

**Play at: https://aminas-light-and-shadow.vercel.app**

Aminas is a web game you install from Safari to your iPhone's Home Screen. It is not in the App Store. It plays fully
offline once it is ready, and your progress is kept on your phone only.

## Installing on iPhone

1. Open **https://aminas-light-and-shadow.vercel.app** in **Safari** (not inside another app's browser).
2. Tap **Share** (the square with an arrow), then **Add to Home Screen**, then **Add**.
3. Open **Aminas** from your Home Screen. It opens full screen, in landscape.

Play from the Home Screen app. Safari and the Home Screen app keep **separate** saves, so a game started in a
Safari tab does not appear in the app by itself (see *Moving your save*).

Needs: an iPhone with a recent iOS and Safari, and a connection the first time. About 7 MB is stored on the phone.

## Getting ready for offline play

* The first time, the game needs a connection. It stores itself on the phone: the core game plus the detail level for
  your device.
* Settings → **Offline play** shows when it is ready. After that, the game starts and plays with no connection,
  including the 3D island and battles.
* Other detail levels can be downloaded there too, while you are online.
* Tip: after installing, open the game once on Wi-Fi and wait for **Offline play: ready** before going offline.

## Graphics and Battery Saver

Settings → graphics quality:
* **Auto** picks for your device.
* **High** gives the most detail.
* **Balanced** is lighter.
* **Battery Saver** uses lighter models and lower resolution to save power and heat. It is the one to use on long
  sessions or with a low battery.
* **Smoother camera movement** (on by default): on phones that need it, the island is drawn slightly softer while you
  pan and sharp again when you stop.
* **3D voxel island**: switch it off to use the 2D island, which is lighter still.

## Your save and backups

Your progress lives in this app on this phone. There is no account and no cloud save, and nothing is sent anywhere.

* **Export save file** (Settings): saves a copy to Files. Do this from time to time. If the phone clears the app's data
  (iOS can when storage runs low, or when the app is removed from the Home Screen), your export is the only copy.
* **Backup code**: a text version of the save you can keep somewhere safe and paste back with **Restore**.
* **Import save file** (Settings): loads an exported save. The game shows what is in the file and changes nothing until
  you confirm. The save it replaces is kept for **Undo last import**.

## Moving your save from the testing app to the released game

The testing app (aminas-testing.vercel.app) and the released game (aminas-light-and-shadow.vercel.app) are different
addresses, so they have **separate storage**. Your testing save does not appear in the released game by itself, and
nothing you do in one changes the other.

1. **In the testing app:** Settings → **Export save file** → **Save to Files**. Note the file name.
2. **Install the released game** from https://aminas-light-and-shadow.vercel.app (Share → Add to Home Screen).
3. **If you have already played the released game**, first export *its* save too (Settings → Export save file), so you
   have a backup of it. Importing replaces the save that is there.
4. **In the released game:** Settings → **Import save file**, pick the testing file, and check what it shows (your
   name, Aminas, islands, version). Only then confirm.
5. Check your collection, island and progress. If anything is wrong, **Undo last import** brings back the save that was
   there before.
6. Keep the testing app until you are happy. Its save stays where it is either way.

Saves from the testing builds import into version 1.0.0 unchanged. A save made by a newer version of the game will not
load into an older one, and the game never overwrites it.

## Updates

When a new version is out, Settings shows **Update downloading**, then **Update ready**. Tap **Restart to update**, or
choose **Later** and it is used the next time you open the game. Only the changed files are downloaded, and your save
is not touched.

## If something goes wrong

* **An update will not start:** the game keeps the previous version until the new one has started properly. If the
  new version fails, the previous one opens with your save. Try the update again later from Settings.
* **An update was interrupted** (connection lost): the game keeps playing the version it has and finishes the
  download next time.
* **The game says your save is from a newer version:** it is refusing to load it rather than damage it. Open the
  game's latest version (Restart to update, or open it online), or import a backup made by this version.
* **The game opens but looks wrong or stalls:** close the app fully (swipe it away), open it again. If that does not
  help, try Battery Saver or the 2D island in Settings.
* **The game shows a new game and your progress is gone:** check you opened the Home Screen app, not a Safari tab, and
  the right address. If iOS cleared the app's data, import your latest export.
* **Starting over cleanly:** export first. Removing the app from the Home Screen can delete its save.

## What you can play

All of it is single-player and on your phone:
* the campaign across four islands;
* befriending, raising, breeding, hatching and evolving Aminas;
* building your island;
* equipment and the Forge;
* exploration and Survival;
* the endgame trials and rematches;
* Resonance Mastery and Starlight cosmetics;
* achievements;
* **Island Defence** and **Hide & Seek**, played on this phone against the game's own Aminas and characters.

There is no online multiplayer, chat, account or cloud save.

## Known limitations

* A web app installed from Safari, not an App Store app.
* Saves are stored on this phone only: no cloud backup, no sync between devices. Export regularly.
* Safari and the Home Screen app, and different addresses, keep separate saves.
* iOS may clear stored data for web apps when the phone is short of storage.
* The first visit needs a connection; offline play is ready only after the first download completes.
* A short pause can happen the first time a building model loads or as a battle starts.
* Long sessions warm the phone and use battery like any 3D game; Battery Saver helps.
