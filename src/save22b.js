/* Aminas — Phase 22B: saves across versions and across Safari / the Home Screen app.
   1. A save written by a newer version of the game (a higher save schema) is never treated as damaged by an older
      version: Phase 21C and earlier moved such a save aside and fell back to the backup slot, so an older cached
      version could have offered a new game over it. Now an older version leaves the save exactly where it is, refuses
      to save over it, and says so on the title screen. (The schema is unchanged in 22B: this protects future updates
      and the "previous version" the service worker keeps.)
   2. Safari and an iPhone Home Screen app keep separate storage. The Settings "Your save" text says which one this is
      and how to move a save between them (export, then import), and the Add to Home Screen help no longer suggests
      that installing carries the save across.
   3. A quiet reminder to export: the date of the last export is shown in Settings, and a one-line note appears on the
      title screen when a game with progress has not been exported for 14 days. No pop-ups. */
(function (root) {
  'use strict';
  const A = root.A, D = A.Data, S = A.State, UI = A.UI, doc = root.document;
  const LAST = 'aminas.lastExport';
  const ls = () => { try { return root.localStorage || null; } catch (e) { return null; } };

  /* ---- 1. newer saves ---- */
  const load0 = S.load, save0 = S.save;
  S.load = function () {
    const store = ls(); let raw = null; try { raw = store && store.getItem(D.SAVE_KEY); } catch (e) { /* load0 reports it */ }
    let v = null; try { v = raw ? +JSON.parse(raw).schema : null; } catch (e) { v = null; }
    if (v && v > S.SCHEMA) {
      S.blockedBy = v; S.state = S.fresh();
      S.status = { loaded: false, recovered: false, migratedFrom: null, lastSaveOk: false, lastError: 'newer-save', newer: v };
      return false;
    }
    S.blockedBy = null; return load0.apply(this, arguments);
  };
  S.save = function () {
    if (S.blockedBy) { S.status.lastSaveOk = false; S.status.lastError = 'newer-save'; return false; }
    return save0.apply(this, arguments);
  };
  // an import replaces the save on purpose (with its own undo copy), so it lifts the protection
  if (A.SaveFile && A.SaveFile.apply) { const ap0 = A.SaveFile.apply; A.SaveFile.apply = function () { const was = S.blockedBy; S.blockedBy = null; const r = ap0.apply(this, arguments); if (!r || !r.ok) S.blockedBy = was; return r; }; }

  /* ---- 2 and 3. where the save lives, moving it, exporting ---- */
  const standalone = () => { try { return !!(root.navigator.standalone || (root.matchMedia && root.matchMedia('(display-mode: standalone)').matches)); } catch (e) { return false; } };
  const iOS = () => /iPhone|iPad|iPod/.test((root.navigator && root.navigator.userAgent) || '');
  A.Saves22 = {
    standalone, lastExport: () => { const s = ls(); const t = s ? +s.getItem(LAST) : 0; return t > 0 ? t : null; },
    markExport: () => { const s = ls(); try { if (s) s.setItem(LAST, String(Date.now())); } catch (e) { /* not essential */ } },
    // a game worth protecting (past the opening) that has not been exported for 14 days
    due: () => { const st = S.state; if (!st || !st.starter || (st.rank | 0) < 2) return false; const t = A.Saves22.lastExport(); return !t || Date.now() - t > 14 * 864e5; },
    where: () => (standalone() ? 'the Home Screen app' : iOS() ? 'Safari' : 'this browser'),
  };
  if (!UI || !doc) return;
  if (UI.sfExport) { const ex0 = UI.sfExport; UI.sfExport = async function () { const r = await ex0.apply(this, arguments); if (UI.sfLast && UI.sfLast.how !== 'failed' && !(r && r.ok === false)) A.Saves22.markExport(); return r; }; }
  const when = (t) => new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  if (UI.settings) { const s0 = UI.settings; UI.settings = function () { const ov = s0.apply(this, arguments);
    const sec = ov && [...ov.querySelectorAll('.section-t')].find((x) => /Your save/.test(x.textContent));
    if (sec && !ov.querySelector('.sv22')) {
      const t = A.Saves22.lastExport();
      sec.nextElementSibling.insertAdjacentHTML('afterend', '<div class="sv22"><p class="muted" style="font-size:.78rem;margin:.2rem 0">This save belongs to <b>' + A.Saves22.where() + '</b>. ' +
        (iOS() ? 'On iPhone, Safari and the Home Screen app keep <b>separate</b> saves: adding Aminas to the Home Screen does not bring your Safari save with it. ' : '') +
        'Last exported: <b>' + (t ? when(t) : 'never') + '</b>.</p><button class="btn small ghost" data-act="sv22Move">Moving your save</button></div>');
    }
    return ov; }; }
  UI.act('sv22Move', () => UI.modal(UI.sheet('Moving your save', '<ol class="steps">' +
    '<li>Where your progress is now (Safari or the Home Screen app), open <b>Settings → Export save file</b>. On iPhone choose <b>Save to Files</b>.</li>' +
    '<li>Open the other one (the Home Screen app, or Safari), then <b>Settings → Import save file</b> and pick that file.</li>' +
    '<li>The game checks the file and shows what is in it. Nothing changes until you confirm; the save it replaces is kept for <b>Undo last import</b>.</li></ol>' +
    '<p class="muted">The two never share or copy saves by themselves, and nothing is sent anywhere. Keep a recent export: if the phone clears website data, the export is the only copy.</p>',
    '<button class="btn gold" data-act="close">OK</button>', 'narrow sv22-move')));
  if (UI.acts && UI.acts.installHelp) UI.acts.installHelp = () => UI.modal(UI.sheet('Add to Home Screen (iPhone)', '<ol class="steps"><li>Open the game\'s https address in <b>Safari</b> (not inside another app).</li>' +
    '<li>Tap <b>Share</b> (the square with an arrow), then <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open <b>Aminas</b> from your Home Screen. It opens full screen.</li>' +
    '<li>Wait until Settings shows <b>Core game ready offline</b> before playing without a connection.</li></ol>' +
    '<p class="muted"><b>Your Safari save does not move by itself.</b> Export it here first, then import it in the Home Screen app (Settings → Moving your save).</p>', '<button class="btn gold" data-act="close">OK</button>', 'narrow'));
  // with a newer save kept safe, Continue and New Game explain instead of starting anything that could not be saved
  ['continue', 'newgame'].forEach((k) => { if (UI.acts && UI.acts[k]) { const f0 = UI.acts[k]; UI.acts[k] = function () { if (S.blockedBy) { UI.toast('Your save is from a newer version of Aminas, so this version leaves it untouched. Reopen the game while online to update.', 'w'); return; } return f0.apply(this, arguments); }; } });
  if (UI.showTitle) { const t0 = UI.showTitle; UI.showTitle = function () { const r = t0.apply(this, arguments); const host = doc.querySelector('.title-wrap');
    if (host && S.status && S.status.lastError === 'newer-save' && !host.querySelector('.sv22-newer')) host.insertAdjacentHTML('afterbegin', '<div class="banner warn sv22-newer">This save was made by a newer version of Aminas (save version ' + S.status.newer + '). This version will not open or change it. Reopen the game while online to get the newer version.</div>');
    else if (host && A.Saves22.due() && !host.querySelector('.sv22-due')) host.insertAdjacentHTML('beforeend', '<p class="sv22-due muted">Tip: export your save now and then (Settings → Export save file). It is the only copy if the phone clears website data.</p>');
    return r; }; }
})(typeof window !== 'undefined' ? window : globalThis);
