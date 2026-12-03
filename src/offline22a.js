/* Aminas — offline play (page side). Phase 22A foundation, completed in Phase 22B.
   A release build (tools/build-release.js) defines window.AMINAS_BUILD = { id, files, bytes, packs, schema, version,
   channel } and ships sw.js. This module:
     - registers the service worker and reports the core game's state (dev, unsupported, download, preparing, ready,
       failed, offline), shown as "ready" only after this page has checked the build's cache itself;
     - asks for the graphics-quality packs this device uses (phones and tablets: "lite" at every setting; computers:
       "full" at High, "lite" at Balanced; "saver" whenever Battery Saver is on), or every pack when the player keeps
       all of them; reports each pack;
     - offline, gives the island the best model file that is stored when the wanted one is not (A.Offline.modelFile,
       used by src/3d/modelslots.js), so automatic performance protection keeps working without a missing pack, and
       keeps a computer on its current detail level, with an explanation, if High detail is chosen but not stored;
     - finds updates (on launch, on reconnecting, every 30 minutes), shows them downloading and ready, and activates one
       only when the player asks from a safe moment (title or island, no dungeon or trial run, no sheet but Settings,
       the save written) and this is the only game window. "Later" leaves it waiting; it is used at the next launch
       after every game window has closed, as in Phase 22A. Nothing is ever forced.
   It never touches player saves: they are in localStorage; caches are separate. */
(function (root) {
  'use strict';
  const A = root.A || (root.A = {}), B = root.AMINAS_BUILD || null, nav = root.navigator || {}, doc = root.document;
  const PREFIX = 'aminas-app-', PACK = 'aminas-pack-', MARK = '__aminas/ready.json', PREF = 'aminas.offline';
  const PACK_NAME = { lite: 'Standard detail', full: 'High detail (computers)', saver: 'Battery Saver detail' };
  const O = (A.Offline = { state: 'download', done: 0, total: B ? B.files : 0, why: '', build: B ? B.id : null, packs: {}, update: null, listeners: [] });
  const set = (s, extra) => { const was = O.state; Object.assign(O, extra || {}); O.state = s; O.emit(was); };
  O.emit = (was) => O.listeners.forEach((f) => { try { f(O, was); } catch (e) { /* a listener's failure is not ours */ } });
  O.on = (f) => { O.listeners.push(f); };
  const prefs = () => { try { return JSON.parse(root.localStorage.getItem(PREF) || '{}') || {}; } catch (e) { return {}; } };
  const savePrefs = (p) => { try { root.localStorage.setItem(PREF, JSON.stringify(p)); } catch (e) { /* not essential */ } };
  O.keepAll = () => !!prefs().all;
  const mb = (n) => (n / 1048576).toFixed(n < 1048576 ? 2 : 1) + ' MB';
  const online = () => nav.onLine !== false;
  if (B && B.packs) Object.keys(B.packs).forEach((p) => { O.packs[p] = { state: 'absent', done: 0, total: B.packs[p].files, bytes: B.packs[p].bytes }; });

  /* ---------------- what this device uses ---------------- */
  const TOUCH = !!(root.matchMedia && root.matchMedia('(pointer: coarse)').matches);
  const P = () => A.Perf || {};
  const saverOn = () => !!(P().saver && P().saver());
  O.packOf = (file) => (!file ? null : /-lite\.glb$/.test(file) ? 'lite' : /-saver\.glb$/.test(file) ? 'saver' : /\.glb$/.test(file) ? 'full' : null);
  O.needed = function () {
    const need = new Set([TOUCH || (P().tier && P().tier().id !== 'high') ? 'lite' : 'full']);
    if (saverOn()) need.add('saver');
    if (O.keepAll()) Object.keys(O.packs).forEach((p) => need.add(p));
    return [...need].filter((p) => O.packs[p]);
  };
  const packReady = (p) => !!(O.packs[p] && O.packs[p].state === 'ready');
  // Offline, a wanted model whose pack is not stored is replaced by the closest stored one; online nothing changes.
  O.modelFile = function (slot, file) {
    if (!B || online() || !O.packOf(file) || packReady(O.packOf(file))) return file;
    const order = [slot.lite, slot.saver, slot.url].filter(Boolean);
    for (const f of order) if (packReady(O.packOf(f))) return f;
    return file;   // nothing stored: the model fails to load and the island uses its built-in building
  };

  /* ---------------- checking the caches ourselves ---------------- */
  const has = async (name, files) => { try { if (!(await root.caches.has(name))) return false; const c = await root.caches.open(name), m = await c.match(new URL(MARK, O.scope || root.location.href).href);
    if (!m) return false; const j = await m.json(); return j.build === B.id && j.files === files; } catch (e) { return false; } };
  O.verify = async function () {
    if (!B || !root.caches) return false;
    if (!(await has(PREFIX + B.id, B.files))) return false;
    try { const keys = await (await root.caches.open(PREFIX + B.id)).keys(); return keys.length >= B.files + 1; } catch (e) { return false; }
  };
  O.verifyPacks = async function () {
    if (!B || !root.caches) return;
    for (const p of Object.keys(O.packs)) { const ok = await has(PACK + B.id + '-' + p, O.packs[p].total); if (ok) O.packs[p].state = 'ready'; else if (O.packs[p].state === 'ready') O.packs[p].state = 'absent'; }
    O.emit(O.state);
  };
  const check = async () => { if (await O.verify()) { await O.verifyPacks(); set('ready', { done: O.total }); return true; } return false; };
  const offlineOr = (s, extra) => set(!online() ? 'offline' : s, extra);
  const toSW = (msg) => { const sw = nav.serviceWorker, t = sw && (sw.controller || (O.reg && O.reg.active)); if (t) t.postMessage(msg); return !!t; };
  O.requestPacks = function (want) {
    want = (want || O.needed()).filter((p) => O.packs[p] && O.packs[p].state !== 'ready' && O.packs[p].state !== 'downloading');
    if (!want.length || O.state !== 'ready' || !online()) return false;
    want.forEach((p) => { O.packs[p].state = 'queued'; }); O.emit(O.state);
    return toSW({ t: 'packs', want });
  };
  O.setKeepAll = function (on) { const p = prefs(); p.all = !!on; savePrefs(p); if (on) O.requestPacks(Object.keys(O.packs)); O.emit(O.state); };

  /* ---------------- updates ---------------- */
  O.safe = function () {
    const UI = A.UI, st = A.State && A.State.state;
    if (!UI || ['title', 'island'].indexOf(UI.screen) < 0) return { ok: false, why: 'Finish the current activity and return to your island or the title screen first.' };
    if (st && st.run) return { ok: false, why: 'Finish or leave your current dungeon or trial first: an update never interrupts one.' };
    if (UI.busy || (UI.queue && UI.queue.length)) return { ok: false, why: 'Wait for the current scene or message to finish.' };
    const ovs = doc.querySelectorAll('#modal-root .overlay'); if (ovs.length > 1 || (ovs.length === 1 && !ovs[0].querySelector('.of22-slot'))) return { ok: false, why: 'Close any open window (shop, Forge, Hatchery…) first.' };
    return { ok: true };
  };
  O.applyUpdate = function () {
    const w = O.reg && O.reg.waiting, act = !w && O.update && O.update.activated; if ((!w && !act) || !O.update || O.update.state !== 'ready') return { ok: false, why: 'No update is ready.' };
    const s = O.safe(); if (!s.ok) return s;
    if (A.State && A.State.state && A.State.state.starter && A.State.save) { A.State.save(); if (A.State.status && A.State.status.lastSaveOk === false) return { ok: false, why: 'The game could not save just now, so the update waits. Try again in a moment.' }; }
    O.update.state = 'activating'; O.emit(O.state);
    if (act) { setTimeout(() => root.location.reload(), 300); return { ok: true }; }   // already in charge: a restart is all it takes
    w.postMessage({ t: 'activate-now', build: O.update.build });
    return { ok: true };
  };
  O.later = function () { if (O.update) { O.update.deferred = true; O.emit(O.state); } };
  let retry = 0;
  const findUpdate = () => { if (O.reg && online() && O.state !== 'download') O.reg.update().catch(() => {}); };

  if (!B) { set('dev'); }
  else if (!nav.serviceWorker || !root.isSecureContext || !root.caches) { set('unsupported', { why: !root.isSecureContext ? 'insecure' : 'api' }); }
  else {
    const sw = nav.serviceWorker;
    sw.addEventListener('message', (e) => {
      const d = e.data || {};
      if (d.build && d.build !== B.id) {   // another build: an update preparing beside this one
        const u = (O.update = O.update && (O.update.build === d.build || O.update.build == null) ? Object.assign(O.update, { build: d.build }) : { build: d.build, state: 'downloading', done: 0, total: 0 });
        if (d.t === 'update-start' || d.t === 'install-start') u.state = 'downloading';
        else if (d.t === 'progress') { u.state = 'downloading'; u.done = d.done; u.total = d.total; u.what = d.what; }
        else if (d.t === 'ready') { u.state = 'ready'; u.reused = d.reused; u.fetched = d.fetched; u.bytes = d.bytes; retry = 0; }
        else if (d.t === 'failed') { u.state = 'failed'; u.why = d.why; u.quota = d.quota; const wait = [60e3, 300e3, 900e3][Math.min(retry++, 2)]; setTimeout(findUpdate, wait); }
        else if (d.t === 'activating') { u.state = 'activating'; if (!sw.controller) setTimeout(() => root.location.reload(), 300); }   // a page opened before offline play was ready has no controller to change
        else if (d.t === 'activated') { u.state = 'ready'; u.activated = true; }   // this page had no controller, so the browser activated it at once; this page keeps running until it restarts
        else if (d.t === 'status') { if (u.state !== 'activating') u.state = d.core ? 'ready' : 'downloading'; }   // a waiting build found at launch says who it is
        else if (d.t === 'activate-refused') { u.state = 'ready'; u.refused = d.why === 'windows' ? 'Close the other Aminas windows or tabs first, then try again.' : d.why; }
        O.emit(O.state); return;
      }
      if (d.t === 'progress' && d.what === 'core') { if (O.state !== 'ready' && O.state !== 'failed' && O.state !== 'offline') set('preparing', { done: d.done, total: d.total }); }
      else if (d.t === 'progress' && O.packs[d.what]) { const p = O.packs[d.what]; if (p.state !== 'failed') { p.state = 'downloading'; p.done = d.done; } O.emit(O.state); }
      else if (d.t === 'ready') check().then((ok) => { if (!ok) set('failed', { why: 'verify' }); else O.requestPacks(); });
      else if (d.t === 'failed') offlineOr('failed', { why: d.why || 'install', quota: d.quota });
      else if (d.t === 'pack-start' && O.packs[d.pack]) { O.packs[d.pack].state = 'downloading'; O.packs[d.pack].done = 0; O.emit(O.state); }
      else if (d.t === 'pack-ready' && O.packs[d.pack]) O.verifyPacks();
      else if (d.t === 'pack-failed' && O.packs[d.pack]) { O.packs[d.pack].state = 'failed'; O.packs[d.pack].why = d.why; O.emit(O.state); }
    });
    sw.addEventListener('controllerchange', () => { if (O.update && O.update.state === 'activating') root.location.reload(); });
    const boot = async () => {
      try {
        const reg = await sw.register('sw.js', { scope: './', updateViaCache: 'none' }); O.scope = reg.scope; O.reg = reg;
        const watch = (x) => x && x.addEventListener('statechange', () => {
          const isUpdate = !!reg.active && x !== reg.active && O.state === 'ready';
          if (x.state === 'redundant' && !isUpdate && O.state !== 'ready') offlineOr('failed', { why: O.why || 'install' });
          if (x.state === 'redundant' && isUpdate && O.update && O.update.state === 'downloading') { O.update.state = 'failed'; O.emit(O.state); }
          if (x.state === 'installed' || x.state === 'activated') { if (!isUpdate) check().then((ok) => ok && O.requestPacks()); else if (reg.waiting) { O.update = Object.assign(O.update || {}, { state: 'ready' }); O.emit(O.state); } }
        });
        reg.addEventListener('updatefound', () => { const x = reg.installing; if (reg.active && O.state === 'ready') { O.update = { build: null, state: 'downloading', done: 0, total: 0 }; O.emit(O.state); } else if (O.state !== 'ready') set('preparing', { done: 0 }); watch(x); });
        if (await check()) {
          if (reg.waiting) { O.update = { build: null, state: 'ready' }; O.emit(O.state); try { reg.waiting.postMessage({ t: 'status' }); } catch (e) { /* asked again on the next check */ } }
          toSW({ t: 'launched' }); O.requestPacks();
        } else {
          if (reg.installing) { set('preparing'); watch(reg.installing); }
          else if (!reg.active && !reg.waiting) offlineOr('download');
          else if (!(await check())) offlineOr('failed', { why: 'incomplete' });
        }
        setTimeout(findUpdate, 15000); setInterval(() => { if (!doc.hidden) findUpdate(); }, 30 * 60e3);
      } catch (e) { offlineOr('failed', { why: 'register' }); }
    };
    if (doc && doc.readyState === 'complete') boot(); else root.addEventListener('load', boot);
    root.addEventListener('online', () => {
      if (O.state === 'offline' || O.state === 'failed') { set('download'); boot().catch(() => offlineOr('failed', { why: 'retry' })); }
      else if (O.state === 'ready') { findUpdate(); O.requestPacks(); }
    });
    root.addEventListener('offline', () => { if (O.state !== 'ready') set('offline'); else O.emit(O.state); });
    // Battery Saver switched on while online: fetch its (small) pack in the background
    setInterval(() => { if (O.state === 'ready' && online() && saverOn() && O.packs.saver && O.packs.saver.state === 'absent') O.requestPacks(['saver']); }, 20000);
  }

  /* ---------------- text ---------------- */
  O.text = function () {
    switch (O.state) {
      case 'dev': return ['Development build', 'Offline caching is off in development builds.'];
      case 'unsupported': return ['Offline play not available here', O.why === 'insecure' ? 'It needs the game to be opened from its secure (https) address.' : 'This browser or preview cannot keep an offline copy.'];
      case 'download': return ['Downloading the game', 'Keep the game open with a connection; offline play is prepared next.'];
      case 'preparing': return ['Preparing offline play', O.total ? O.done + ' of ' + O.total + ' core files checked' : 'Checking the game’s files…'];
      case 'ready': return ['Core game ready offline', 'Every core file of this version is stored and checked. Saves stay on this device.'];
      case 'failed': return ['Offline preparation failed', O.quota ? 'This device is short of storage. Free some space; the game keeps working online.' : 'The game works online as usual and will try again when it can.'];
      case 'offline': return ['No network connection', 'Offline play is not prepared yet: keep this page open to keep playing.'];
      default: return ['', ''];
    }
  };
  O.packText = function (p) {
    const k = O.packs[p]; if (!k) return '';
    return k.state === 'ready' ? 'Ready offline' : k.state === 'downloading' ? 'Downloading… ' + k.done + ' of ' + k.total + ' files' : k.state === 'queued' ? 'Waiting to download' : k.state === 'failed' ? 'Download failed' : 'Not downloaded (' + mb(k.bytes) + ')';
  };
  O.updateText = function () {
    const u = O.update; if (!u || u.state === 'failed' && !u.why) return null;
    if (u.state === 'downloading') return ['Update downloading', u.total ? u.done + ' of ' + u.total + ' files (' + (u.what === 'core' ? 'core game' : PACK_NAME[u.what] || u.what) + '). The current version keeps working.' : 'The current version keeps working.'];
    if (u.state === 'ready') return ['Update ready', u.refused || 'Restart the game to use it, now or later. It never starts during a battle or trial; otherwise it is used the next time you open the game.'];
    if (u.state === 'activating') return ['Updating…', 'Your game is saved. Restarting on the new version.'];
    if (u.state === 'failed') return ['Update could not be prepared', (u.quota ? 'This device is short of storage. ' : '') + 'The current version keeps working; it will try again later.'];
    return null;
  };

  /* ---------------- UI (Settings section, title pill, one quiet toast) ---------------- */
  const UI = A.UI; if (!UI || !doc) return;
  const tone = (s) => (s === 'ready' ? 'ok' : s === 'failed' || s === 'offline' ? 'bad' : 'wait');
  const row = (state, t, extra) => '<div class="of22-row of22-' + tone(state) + '" data-of22="' + state + '"><b>' + t[0] + '</b><small>' + t[1] + '</small>' + (extra || '') + '</div>';
  const usesP = () => O.needed();
  O.html = function (compact) {
    let h = row(O.state, O.text());
    const ut = O.updateText();
    if (ut) h += row(O.update.state === 'ready' ? 'ready' : O.update.state === 'failed' ? 'failed' : 'wait', ut, compact ? '' : (O.update.state === 'ready' ? '<div class="of22-acts"><button class="btn small gold" data-act="of22Update">Restart to update</button><button class="btn small ghost" data-act="of22Later">Later</button></div>' : ''));
    if (compact || !B || O.state === 'dev' || O.state === 'unsupported') return h;
    const uses = usesP(), all = Object.keys(O.packs), allReady = all.every(packReady), rest = all.filter((p) => !packReady(p)).reduce((n, p) => n + O.packs[p].bytes, 0);
    h += '<div class="of22-packs" role="list">' + all.map((p) => '<div class="of22-pack" role="listitem" data-pack="' + p + '" data-state="' + O.packs[p].state + '"><span>' + PACK_NAME[p] + (uses.indexOf(p) >= 0 ? ' <i>this device</i>' : '') + '</span><small>' + O.packText(p) + '</small>' +
      (O.state === 'ready' && online() && O.packs[p].state !== 'ready' && O.packs[p].state !== 'downloading' && O.packs[p].state !== 'queued' ? '<button class="btn small" data-act="of22Pack" data-pack="' + p + '">Download</button>' : '') + '</div>').join('') + '</div>';
    h += '<div class="toggle of22-all"><span>Keep every detail level offline' + (allReady ? '<small class="muted"> (all stored)</small>' : '<small class="muted"> (' + mb(rest) + ' more)</small>') + '</span><button class="sw ' + (O.keepAll() ? 'on' : '') + '" data-act="of22All" role="switch" aria-checked="' + O.keepAll() + '" aria-label="Keep every detail level offline"><i></i></button></div>';
    if (O.storage) h += '<p class="muted of22-store">Stored for offline play: ' + mb(O.storage.usage) + (O.storage.persisted != null ? ' · storage ' + (O.storage.persisted ? 'marked persistent' : 'not marked persistent (the browser may clear it under pressure)') : '') + '</p>';
    return h;
  };
  const paint = () => doc.querySelectorAll('.of22-slot').forEach((el) => { el.innerHTML = O.html(el.classList.contains('of22-title')); });
  O.on(paint);
  O.refreshStorage = async function () { try { const e = nav.storage && nav.storage.estimate ? await nav.storage.estimate() : null; const p = nav.storage && nav.storage.persisted ? await nav.storage.persisted() : null; O.storage = e ? { usage: e.usage, quota: e.quota, persisted: p } : null; paint(); } catch (e) { /* optional */ } };
  // once offline play is ready, ask the browser (once per device) to keep this site's storage. Browsers decide silently
  // (Safari and Chrome usually without asking); a "no" changes nothing, and nothing here promises iOS keeps the data.
  O.on((o, was) => { if (o.state !== 'ready' || was === 'ready' || !nav.storage || !nav.storage.persist) return;
    let asked = null; try { asked = root.localStorage.getItem('aminas.persistAsked'); } catch (e) { /* */ } if (asked) return;
    try { root.localStorage.setItem('aminas.persistAsked', String(Date.now())); } catch (e) { /* */ }
    nav.storage.persisted().then((p) => p || nav.storage.persist()).then(() => O.refreshStorage()).catch(() => {}); });
  UI.act('of22Pack', (el) => { if (!online()) { UI.toast('Connect to the internet to download this detail level.', 'n'); return; } O.requestPacks([el.dataset.pack]); });
  UI.act('of22All', () => { O.setKeepAll(!O.keepAll()); paint(); });
  UI.act('of22Update', () => { const r = O.applyUpdate(); if (!r.ok) { UI.toast(r.why, 'n'); if (O.update) { O.update.refused = r.why; paint(); } } });
  UI.act('of22Later', () => { O.later(); UI.toast('The update will be used the next time you open the game.', 'n'); });
  if (UI.settings) { const s0 = UI.settings; UI.settings = function () { const ov = s0.apply(this, arguments);
    const sec = ov && [...ov.querySelectorAll('.section-t')].find((x) => /Your save/.test(x.textContent));
    if (sec && !ov.querySelector('.of22-slot')) { sec.insertAdjacentHTML('beforebegin', '<div class="section-t">Offline play</div><div class="of22-slot">' + O.html(false) + '</div>'); O.refreshStorage(); }
    // version line: development builds keep their label; testing builds add the channel and the build id
    const v = ov && ov.querySelector('[data-act="verTap"]'); if (v && B && !v.dataset.of22) { v.dataset.of22 = 1; v.insertAdjacentText('beforeend', ' · ' + B.channel + ' build ' + B.id); }
    return ov; }; }
  if (UI.showTitle) { const t0 = UI.showTitle; UI.showTitle = function () { const r = t0.apply(this, arguments); const host = doc.querySelector('.title-wrap');
    if (host && !host.querySelector('.of22-title') && B) host.insertAdjacentHTML('beforeend', '<div class="of22-title of22-slot">' + O.html(true) + '</div>');
    // Phase 24: the title screen names the build only on development and testing builds; a release candidate or the
    // release shows just its version there (the build id stays in Settings, beside the version)
    const foot = doc.querySelector('.title-foot'); if (foot && B && !foot.dataset.of22 && (B.channel === 'dev' || B.channel === 'test')) { foot.dataset.of22 = 1; foot.insertAdjacentText('beforeend', ' · ' + B.channel + ' build ' + B.id.slice(0, 8)); }
    return r; }; }
  // offline, a computer keeps its current detail level when High detail is not stored, and says why
  const guard = (wantHigh) => { if (!B || online() || TOUCH || !wantHigh || packReady('full')) return true; UI.toast('High detail is not stored for offline play yet, so the game stays on Balanced detail. Download it in Settings when you are online.', 'n'); return false; };
  if (UI.acts && UI.acts.setSeg) { const g0 = UI.acts.setSeg; UI.acts.setSeg = function (el) { if (el && el.dataset && el.dataset.k === 'quality' && !guard(el.dataset.v === 'high' || el.dataset.v === 'auto')) return; return g0.apply(this, arguments); }; }
  // one quiet toast when offline play first becomes ready in this session; never in a battle, on the title or in a scene
  let told = false;
  O.on((o, was) => { if (told || o.state !== 'ready' || was === 'ready') return; const tell = () => { if (told) return; if (UI.screen === 'battle' || UI.screen === 'title' || UI.screen === 'intro' || UI.busy) { setTimeout(tell, 4000); return; } told = true; UI.toast && UI.toast('Offline play is ready', 'good'); }; tell(); });
})(typeof window !== 'undefined' ? window : globalThis);
