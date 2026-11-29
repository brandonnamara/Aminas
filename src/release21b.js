/* Aminas — Phase 21B: release guard. Loaded last. In a build with D.DEV_TOOLS = false, every developer-only entry point
   is closed, whatever reaches it (a stale button, a crafted element, a remembered localStorage switch):
   - the Developer testing panel (seven taps on the version line) and everything in it: resource and level grants, the
     dungeon shortcuts, the monster showcase, the sound check, the living-pixel scene, the 20D/21A/21B test scenarios
     and "Restore my save";
   - the Settings "Performance test" (island and battle benchmarks): a diagnostic, hidden and disabled;
   - the URL switches ?scene=livingpixel and ?dev18 (gated where they are read), ?p15 / ?p16 (already gated);
   - UI.devScenarios (removed), so no test save can be built.
   The rules need no change: nothing in them grants progression on its own. Test-only window flags (__geoTrace,
   __terrainMode, __spriteMode) do nothing unless a test sets them before load. docs/PHASE21B.md §21 lists them all. */
(function (root) {
  'use strict';
  const A = root.A, D = A && A.Data, UI = A && A.UI;
  if (!D || !UI || !UI.acts) return;
  D.DEV_ACTS = ['dev', 't20d', 't20dRestore', 'showcase', 'soundCheck', 'lpScene', 'p15Toggle', 'benchAsk', 'benchRun', 'benchBattle', 'benchBattleLast', 'benchLast', 'benchCopy', 'verTap'];
  if (D.DEV_TOOLS) return;
  D.DEV_ACTS.forEach((k) => { if (UI.acts[k]) UI.acts[k] = () => {}; });
  UI.devPanel = () => {}; UI.devScenarios = null; if (UI.livingPixelScene) UI.livingPixelScene = () => {};
  if (A.Bench) { A.Bench.run = A.Bench.runBattle = () => Promise.resolve({ error: 'Not available in this build.' }); }
  const mark = () => { if (root.document && document.body) document.body.classList.add('release'); };
  if (root.document) { if (document.body) mark(); else document.addEventListener('DOMContentLoaded', mark); }
})(typeof window !== 'undefined' ? window : globalThis);
