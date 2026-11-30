# Phase 22B regression

All runs: `node tests/run-all.js`, one suite at a time, nothing else running, no file edited during a run.
Chromium (Playwright) with software WebGL on localhost, and Node. Not Safari, not an iPhone.

| Run | Commit | Suites | Passed | Failed | Time | Notes |
|---|---|---|---|---|---|---|
| Baseline, before any change | `1f7baf0` (22A) | 92 | 3,517 | 0 | 100 min | Uninterrupted. The 22B code was written in a separate folder and copied in afterwards |
| Final run 1 | `0c9484f` | 95 | 3,619 | 0 checks, **1 suite crashed** | 107 min | `browser-offline22a` (sections 5–7) asked for an update straight after an offline reload, before the page had registered its service worker: `Cannot read properties of undefined (reading 'update')`. A test timing fault; no application code involved |
| Fix | `78aad7a` | | | | | Test-only: the three offline suites now wait for the registration before asking for an update (condition-based). The two offline suites were run again on their own (22A twice: 39/0 each; 22B: 55/0) |
| **Final run 2** | **`78aad7a`** | **95** | **3,638** | **0** | **104 min** | **One uninterrupted run, every suite passed, exit code 0** |

New suites: `release22b` (32), `browser-offline22b` (55), `browser-offlineplay22b` (34).

Changed suites (to the 22B cache layout, without loosening):
- `release22a`: the service-worker cleanup check now describes core and pack caches and the kept previous build.
- `browser-offline22a`: the save comparison also ignores `clock` (the latest time the save has seen, written on
  every save, like `lastSaved`); cache checks expect the core, the phone's detail pack and the 1 KB `aminas-meta`
  record; the missing-file case uses a portrait (a phone no longer downloads the High-detail model it used); the update
  build changes `ui.js` (unchanged files are now copied, not downloaded, so a fault on an unchanged file is never
  fetched); after an update the previous build is expected to remain; "Offline play ready" became "Core game ready
  offline"; the browser's own `/sw.js` update check, which Chromium's offline emulation does not block, is excluded
  from "no request reached the server" and the rest still counted.
