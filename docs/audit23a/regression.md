# Phase 23A regression

All runs: `node tests/run-all.js`, one suite at a time, nothing else running, no file edited during a run. Chromium
(Playwright) with software WebGL on localhost, and Node. Not Safari, not an iPhone.

| Run | Commit | Suites | Passed | Failed | Time | Notes |
|---|---|---|---|---|---|---|
| Baseline | `78aad7a` (22B) | 95 | 3,638 | 0 | 104 min | The Phase 22B final run, used as the verified baseline as the brief allows |
| Final run 1 | `51e0d13` | 99 | 3,679 | **1** | 108 min | `browser-memory23a` §1: island geometries 195 → 200 between two identical passes. The island's content was identical (same 64 items, same triangle counts); three.js uploads a geometry the first time the camera sees it, so the count depended on where the camera had been |
| Fix | `29f35ee` | | | | | Test-only: the memory test uploads every island geometry before a sample (the 21A `uploadAll` diagnostic), so samples are comparable; a geometry created and never disposed still counts. Section 1 then passed twice on its own (202 → 202 both times) |
| Final run 2 | `29f35ee` | — | — | — | — | **Interrupted** after 66 result lines (all passing) when the workspace restarted. Not counted |
| **Final run 3** | **`29f35ee`** | **99** | **3,680** | **0** | **117 min** | **One uninterrupted run, every suite passed, exit code 0** |

New suites: `release23a` (10 checks, the exact generated output), `browser-memory23a` (§1 36 battles twice, §2 100
battles, §3–5 hidden page, Reduce Motion, side modes, reopening; 8 + 7 + 17 checks).

`browser-memory23a` §3 was also run against the unchanged 22B code: its hidden-page checks fail there (the production
refresh ran while hidden; no catch-up on return), so they do test the 23A change.

No existing suite was changed in this phase.

Before publishing, the real 22B release was updated to the real 23A release on one origin
(`update-22b-to-23a-local.txt`: 9/9), and after publishing on the testing address itself
(`update-22b-to-23a-live.txt`: 7/7).
