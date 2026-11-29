# Phase 21C final regression

Run: `node tests/run-all.js` on the final 21C code, with nothing else running. Started after the last code change;
the code was fingerprinted at the start and checked unchanged at the end. Duration 5,618 s (about 94 minutes).
Chromium + SwiftShader (software WebGL); not an iPhone.

**Result: 89 suites, 3,458 passed, 2 failed (one suite section).**

| Suite | Result |
|---|---|
| 88 suites and sections | all passed (0 failed) |
| `browser-mastery21a.test.js?12` | 18 passed, **2 failed** |

**The two failures.** Both are Phase 21A assertions about the Starlight shop that 21C changed on purpose. The aura
category now has six items: the five priced auras and the earned **Ascendant Light**, which has no price. The
assertions expected "Auras 0/5" and five priced tiles. The test was updated to the 21C design without loosening it.
It now requires the five sold auras to show a price and a swatch, and the Ascendant Light to show a swatch, no price
and "Ascended ×4". The affected section was rerun: **`browser-mastery21a?12` 20 passed, 0 failed**. No game code
changed after the run.

With that rerun, every check passes: 3,460 (Phase 21B's 3,349, plus 75 in `elite21c` and 36 in
`browser-elite21c`). This is a full run plus one rerun section, not a single clean run.

**An earlier run was abandoned.** During a first full run, a one-line edit to `src/ui-elite21c.js` (the Ascended tab
label) briefly left a syntax error in that file. `browser-dev8` and `browser-env1` reported "Invalid regular expression
flags" page errors. The run was stopped and the edit fixed. `browser-elite21c` passed (34 / 0), and the final run
above was started from scratch. That aborted run is not counted.

New suites:
- `elite21c` (75): rules: Elite availability, fixed level-60 configurations, completion and records, the Waywarden,
  opening ready, the counter audit on the battle engine, Ascended, side achievements, Mastery, saves.
- `browser-elite21c` (36 in run-all's three sections; 34 when run whole with its own error check): Elite UI,
  backgrounding vs closing, Ascended UI and the Two Keys on screen, Reduce Motion and Battery Saver, the Ascendant
  Light, touch at five sizes, developer tools off, offline.
