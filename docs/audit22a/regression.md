# Phase 22A regression

All runs used `node tests/run-all.js` with nothing else running, in Chromium with SwiftShader (software WebGL). None of
it ran on an iPhone.

## Baseline (untouched 21C code, before any game file changed)

97 minutes: **89 suites, 3,458 passed, 2 failed.**

- `polish19d`: "no other script registers a worker". This was caused by this phase. The new file
  `src/offline22a.js` was already in `src/` while the baseline ran, and that check scans the folder. The check is
  updated (see below).
- `browser-stability16c`: "no page elements pile up" (+97 against an allowance of 50). The island was still
  building when the first count was taken. It passed twice on its own, and again in the final run (20 / 0).

## Final (Phase 22A code)

101 minutes: **92 suites, 3,515 passed, 2 failed.** The code fingerprint (every `src/`, vendor, tool and icon file,
`index.html` and the manifest) was the same at the start and the end.

| Suite | Final run | Cause | Change after the run |
|---|---|---|---|
| `browser-env4` | 9 / 1: "architecture keeps full detail on High and Balanced" | Timing, made visible by this phase. With three.js local, the 3D island appears before one building model has arrived; that model adds 3,111 triangles about 3 s later on software GL. With the CDN in 21C it was always there first. The test read High after a fixed 2.3 s, so it sometimes caught the island before the model, then Balanced after it. Alone it failed 1 in 3 on 22A and 0 in 4 on 21C | **Test only**: it now waits until the building triangle count has held still for 2 s before reading High. The assertion (High equals Balanced, over 20,000) is unchanged. Rerun 5 times: **10 / 0 each** |
| `browser-onboard16` | 68 / 1: "the callout goes away as soon as the player acts" | Timing under load. The attack was tapped after a fixed pause, while the battle could still be busy, so the tap did nothing. Alone it passed 3 of 3 | **Test only**: it now waits until the battle accepts input before tapping. The check is unchanged (callout hidden 300 ms after acting). Rerun twice: **69 / 0 each** |

**After the reruns, every check passes: 3,517 in all.** No game code changed after the final run; only these two test
files did. This is a full run plus reruns of the two affected suites, not a single clean run.

New suites in the final run: `release22a` (16 / 0), `browser-offline22a` sections 1–4 (22 / 0) and sections 5–7
(19 / 0).

Earlier tests updated in this phase, without loosening them:
- `polish19d`: a worker may be registered only by `src/offline22a.js`, and only in a generated build.
- `browser-elite21c` §6: three.js is made unreachable by refusing its local files. No outside host may be contacted
  at all.

The 21C `browser-celestial20c` failure did not recur: it passed in the baseline, in two performance captures and in the
final run (42 / 0).
