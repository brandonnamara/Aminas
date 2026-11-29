/* Aminas — Phase 22A: offline play foundation (page side).
   A release build (tools/build-release.js) defines window.AMINAS_BUILD = { id, files, bytes } and ships sw.js. This
   module registers that service worker and reports one of these states, in Settings and on the title screen:
     dev         — a development build: no service worker, nothing cached (keeps dev caches out of release caches)
     unsupported — the browser or the page's context cannot run a service worker (no HTTPS, a sandboxed preview…)
     download    — first launch: the game's files are still arriving from the network
     preparing   — the service worker is downloading and checking the offline copy (n of N files)
     ready       — every file of THIS build is in its cache and passed its SHA-256 check (verified here again)
     failed      — preparing the offline copy failed; the game keeps working online and tries again later
     offline     — no network, and the offline copy is not ready (the game works only while this page stays open)
     update      — ready, and a newer build has been prepared; it is used the next time the game is opened
   It never activates a new build itself (Phase 22B decides when an update may take over), never touches player saves
   (they live in localStorage, which no cache operation reads or clears) and never shows "ready" before verification. */
(function (root) {
  'use strict';
  const A = root.A || (root.A = {}), B = root.AMINAS_BUILD || null, nav = root.navigator || {};
  const PREFIX = 'aminas-app-', MARK = '__aminas/ready.json';
  const O = (A.Offline = { state: 'download', done: 0, total: B ? B.files : 0, why: '', build: B ? B.id : null, listeners: [] });
  const set = (s, extra) => { const was = O.state; Object.assign(O, extra || {}); O.state = s; O.listeners.forEach((f) => { try { f(O, was); } catch (e) { /* a listener's failure is not ours */ } }); };
  O.on = (f) => { O.listeners.push(f); };

  // checks this build's cache: the marker written by sw.js after every file passed its hash check, and every key present
  O.verify = async function () {
    if (!B || !root.caches) return false;
    try {
      const name = PREFIX + B.id; if (!(await root.caches.has(name))) return false;
      const c = await root.caches.open(name), m = await c.match(new URL(MARK, O.scope || root.location.href).href); if (!m) return false;
      const j = await m.json(); if (j.build !== B.id || j.files !== B.files) return false;
      const keys = await c.keys(); return keys.length >= B.files + 1;
    } catch (e) { return false; }
  };
  const check = async () => { if (await O.verify()) { set(O.waiting ? 'update' : 'ready', { done: O.total }); return true; } return false; };
  const offlineOr = (s, extra) => set(nav.onLine === false ? 'offline' : s, extra);

  if (!B) { set('dev'); }
  else if (!nav.serviceWorker || !root.isSecureContext || !root.caches) { set('unsupported', { why: !root.isSecureContext ? 'insecure' : 'api' }); }
  else {
    const sw = nav.serviceWorker;
    sw.addEventListener('message', (e) => { const d = e.data || {}; if (d.build !== B.id) { if (d.t === 'ready' && d.build) { O.waiting = d.build; if (O.state === 'ready') set('update'); } return; }
      if (d.t === 'progress') { if (O.state !== 'ready' && O.state !== 'failed' && O.state !== 'offline') set('preparing', { done: d.done, total: d.total }); }
      else if (d.t === 'ready') check().then((ok) => { if (!ok) set('failed', { why: 'verify' }); });
      else if (d.t === 'failed') offlineOr('failed', { why: d.why || 'install' }); });
    const boot = async () => {
      try {
        const reg = await sw.register('sw.js', { scope: './', updateViaCache: 'none' }); O.scope = reg.scope; O.reg = reg;
        if (await check()) { if (reg.waiting) { O.waiting = 'next'; set('update'); } return; }
        const w = reg.installing || reg.waiting || reg.active;
        if (reg.installing) set('preparing');
        const watch = (x) => x && x.addEventListener('statechange', () => { if (x.state === 'redundant' && O.state !== 'ready') offlineOr('failed', { why: O.why || 'install' }); if (x.state === 'installed' || x.state === 'activated') check(); });
        watch(reg.installing); reg.addEventListener('updatefound', () => { if (O.state !== 'ready' && O.state !== 'update') set('preparing', { done: 0 }); watch(reg.installing); });
        if (!w) offlineOr('download');
        else if (!reg.installing) { if (!(await check())) offlineOr('failed', { why: 'incomplete' }); }
      } catch (e) { offlineOr('failed', { why: 'register' }); }
    };
    // after the page has loaded, so preparing the offline copy never competes with the first launch
    if (root.document && root.document.readyState === 'complete') boot(); else root.addEventListener('load', boot);
    // back online after a failed or interrupted preparation: try again (register() starts a fresh install when the
    // registration has no working version; update() covers the case where one is active)
    root.addEventListener('online', () => { if (O.state === 'offline' || O.state === 'failed') { set('download'); boot().then(() => (O.reg && O.reg.active && O.state !== 'ready' ? O.reg.update() : null)).catch(() => offlineOr('failed', { why: 'retry' })); } });
    root.addEventListener('offline', () => { if (O.state !== 'ready' && O.state !== 'update') set('offline'); });
  }

  /* ---------------- text and UI (the established Settings sheet and title footnote; one quiet toast) ---------------- */
  O.text = function () {
    switch (O.state) {
      case 'dev': return ['Development build', 'Offline caching is off in development builds.'];
      case 'unsupported': return ['Offline play not available here', O.why === 'insecure' ? 'It needs the game to be opened from its secure (https) address.' : 'This browser or preview cannot keep an offline copy.'];
      case 'download': return ['Downloading the game', 'Keep the game open with a connection; offline play is prepared next.'];
      case 'preparing': return ['Preparing offline play', O.total ? O.done + ' of ' + O.total + ' files checked' : 'Checking the game’s files…'];
      case 'ready': return ['Offline play ready', 'Every file of this version is stored and checked. Saves stay on this device.'];
      case 'update': return ['Offline play ready · update prepared', 'A newer version is stored and will be used the next time you open the game.'];
      case 'failed': return ['Offline preparation failed', 'The game works online as usual and will try again when it can.'];
      case 'offline': return ['No network connection', 'Offline play is not prepared yet: keep this page open to keep playing.'];
      default: return ['', ''];
    }
  };
  const UI = A.UI; if (!UI || !root.document) return;
  const tone = () => (O.state === 'ready' || O.state === 'update' ? 'ok' : O.state === 'failed' || O.state === 'offline' ? 'bad' : 'wait');
  const rowHtml = () => { const t = O.text(); return '<div class="of22-row of22-' + tone() + '" data-of22="' + O.state + '" role="status" aria-live="polite"><b>' + t[0] + '</b><small>' + t[1] + '</small></div>'; };
  const paint = () => { root.document.querySelectorAll('.of22-slot').forEach((el) => { el.innerHTML = rowHtml(); }); };
  O.on(paint);
  if (UI.settings) { const s0 = UI.settings; UI.settings = function () { const ov = s0.apply(this, arguments);
    const sec = ov && [...ov.querySelectorAll('.section-t')].find((x) => /Your save/.test(x.textContent));
    if (sec && !ov.querySelector('.of22-slot')) { sec.insertAdjacentHTML('beforebegin', '<div class="section-t">Offline play</div><div class="of22-slot">' + rowHtml() + '</div>'); }
    return ov; }; }
  if (UI.showTitle) { const t0 = UI.showTitle; UI.showTitle = function () { const r = t0.apply(this, arguments); const host = root.document.querySelector('.title-wrap');
    if (host && !host.querySelector('.of22-title') && B) host.insertAdjacentHTML('beforeend', '<div class="of22-title of22-slot">' + rowHtml() + '</div>'); return r; }; }
  // one quiet toast when offline play first becomes ready in this session; never in a battle, on the title or in a scene
  let told = false;
  O.on((o, was) => { if (told || o.state !== 'ready' || was === 'ready') return; const tell = () => { if (told) return; if (UI.screen === 'battle' || UI.screen === 'title' || UI.screen === 'intro' || UI.busy) { setTimeout(tell, 4000); return; } told = true; UI.toast && UI.toast('Offline play is ready', 'good'); }; tell(); });
})(typeof window !== 'undefined' ? window : globalThis);
