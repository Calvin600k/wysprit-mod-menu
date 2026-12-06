// Wysprit Mod Menu: the admin panel (ten quick clicks on the logo, then the admin code), the developer mode and the
// send history notice. The code is checked by the engine (engine/wysprit.py), which gives a token for 12 hours.
(() => {
  'use strict';
  const CLICKS = 10, WINDOW_MS = 4000;
  const TOKEN_KEY = 'wysprit-admin-token', DEV_KEY = 'wysprit-dev';
  const STEPS = [['connect', 'Connecter'], ['signin', 'GarlicSaves'], ['pair', 'Associer'],
                 ['download', 'Télécharger'], ['edit', 'Modifier'], ['send', 'Renvoyer']];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const nf = new Intl.NumberFormat('fr-FR');
  const df = new Intl.DateTimeFormat('fr-FR', {dateStyle: 'short', timeStyle: 'short'});
  const icon = id => `<svg class="icon" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  let hits = [], tab = 'overview', history = null, histFilter = {q: '', status: 'all', tests: false}, lastState = {};

  const token = () => sessionStorage.getItem(TOKEN_KEY) || '';
  async function api(path, opts = {}) {
    const r = await fetch(path, {cache: 'no-store', ...opts,
      headers: {'Content-Type': 'application/json', 'X-Wysprit-Admin': token(), ...(opts.headers || {})}});
    const j = await r.json().catch(() => ({}));
    if (r.status === 403 && j.error === 'locked') { sessionStorage.removeItem(TOKEN_KEY); throw new Error('locked'); }
    if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status);
    return j;
  }
  const post = (path, body) => api(path, {method: 'POST', body: JSON.stringify(body || {})});

  // ---------------------------------------------------------------- the dialog
  function dialog() {
    let d = document.getElementById('wx');
    if (d) return d;
    d = document.createElement('dialog');
    d.id = 'wx';
    d.className = 'wx';
    d.setAttribute('aria-label', 'Admin Wysprit');
    d.setAttribute('data-no-i18n', '');
    document.body.appendChild(d);
    d.addEventListener('click', onClick);
    d.addEventListener('submit', onSubmit);
    d.addEventListener('input', e => {
      if (e.target.matches('[data-hf]')) {
        const k = e.target.dataset.hf;
        histFilter[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        drawHistoryRows();
      }
    });
    d.addEventListener('cancel', () => {});
    return d;
  }

  let openedAt = 0;
  function open() {
    openedAt = Date.now();
    const d = dialog();
    if (token()) renderPanel(); else renderGate();
    if (!d.open) d.showModal();
  }

  function renderGate(msg) {
    const d = dialog();
    d.classList.add('wx--gate');
    d.innerHTML = `<form class="wx-gate" data-form="unlock">
        <img src="art/wysprit-icon.svg" alt="" width="44" height="44">
        <h2>Accès administrateur</h2>
        <p>Entre le code admin de Wysprit Mod Menu.</p>
        <input class="wx-code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="WYS-XXXXXXXX" aria-label="Code admin" required>
        <p class="wx-err" role="alert">${msg ? esc(msg) : ''}</p>
        <div class="wx-gate-row"><button class="btn quiet small" type="button" data-wx="close">Annuler</button>
          <button class="btn primary small" type="submit">Déverrouiller</button></div>
      </form>`;
    setTimeout(() => d.querySelector('.wx-code')?.focus(), 30);
  }

  async function onSubmit(e) {
    e.preventDefault();
    const f = e.target;
    if (f.dataset.form !== 'unlock') return;
    const btn = f.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = 'Vérification…';
    try {
      const r = await post('/api/wysprit/unlock', {code: f.code.value});
      if (r.ok) { sessionStorage.setItem(TOKEN_KEY, r.token); tab = 'overview'; renderPanel(); return; }
      renderGate(r.error === 'locked' ? `Trop d’essais. Réessaie dans ${r.wait} s.` : 'Code incorrect.');
    } catch (err) { renderGate('Erreur : ' + err.message); }
  }

  // ---------------------------------------------------------------- the panel
  const TABS = [['overview', 'Vue d’ensemble', 'gauge'], ['history', 'Historique des envois', 'data'],
                ['dev', 'Développeur', 'key'], ['settings', 'Réglages', 'info']];

  async function renderPanel() {
    const d = dialog();
    d.classList.remove('wx--gate');
    try { lastState = await (await fetch('/api/state', {cache: 'no-store'})).json(); } catch { lastState = {}; }
    d.innerHTML = `<div class="wx-shell">
        <aside class="wx-side">
          <div class="wx-brand"><img src="art/wysprit-icon.svg" alt="" width="28" height="28"><div><b>Admin</b><small>Wysprit Mod Menu ${esc(lastState.version || '')}</small></div></div>
          <nav class="wx-nav">${TABS.map(([id, name, ic]) => `<button type="button" data-tab="${id}" aria-current="${id === tab}">${icon(ic)}${name}</button>`).join('')}</nav>
          <div class="wx-side-foot">
            <span class="wx-devflag ${devOn() ? 'on' : ''}">${devOn() ? 'Mode développeur actif' : 'Mode normal'}</span>
            <button class="btn quiet small" type="button" data-wx="lock">${icon('key')}Verrouiller</button>
          </div>
        </aside>
        <section class="wx-main">
          <header class="wx-head"><h2>${TABS.find(t => t[0] === tab)[1]}</h2><button class="wx-x" type="button" data-wx="close" aria-label="Fermer">✕</button></header>
          <div class="wx-body" id="wx-body"></div>
        </section>
      </div>`;
    ({overview: drawOverview, history: drawHistory, dev: drawDev, settings: drawSettings})[tab]();
  }

  const body = () => document.getElementById('wx-body');
  const yes = v => v ? '<span class="wx-badge ok">oui</span>' : '<span class="wx-badge">non</span>';

  function drawOverview() {
    const st = lastState, g = st.garlic || {};
    body().innerHTML = `
      <div class="wx-kpis">
        <div class="wx-kpi"><span>Téléchargements</span><b id="wx-dl">…</b><small>toutes versions, GitHub</small></div>
        <div class="wx-kpi"><span>Envois enregistrés</span><b id="wx-sends">…</b><small>historique Supabase</small></div>
        <div class="wx-kpi"><span>Installations actives</span><b id="wx-installs">…</b><small>ayant envoyé au moins une fois</small></div>
        <div class="wx-kpi"><span>Taux de réussite</span><b id="wx-rate">…</b><small>envois réussis</small></div>
      </div>
      <div class="wx-grid2">
        <div class="wx-card"><h3>Cet ordinateur</h3><dl class="wx-dl">
          <dt>PS5</dt><dd>${st.console ? esc(st.console.host || '') + ' · associée ' + yes(st.paired) : 'aucune'}</dd>
          <dt>GarlicSaves</dt><dd>${yes(g.signedIn)}${g.username ? ' · ' + esc(g.username) : ''}</dd>
          <dt>Sauvegarde ouverte</dt><dd>${st.slots && st.slots.length ? esc(st.slots.length + ' fichier(s)') : 'aucune'}</dd>
          <dt>Tâche</dt><dd>${st.job && st.job.status !== 'idle' ? esc((st.job.kind || '') + ' · ' + st.job.status) : 'aucune'}</dd>
          <dt>Version</dt><dd>${esc(st.version || '?')}${st.update && st.update.latest ? ' · dernière ' + esc(st.update.latest) : ''}</dd>
        </dl></div>
        <div class="wx-card"><h3>Téléchargements par version</h3><div id="wx-rel" class="wx-mute">Chargement…</div>
          <button class="btn small" type="button" data-wx="stats">Actualiser</button></div>
      </div>`;
    loadStats(false);
    loadHistory().then(drawKpis).catch(() => drawKpis());
  }

  async function loadStats(fresh) {
    try {
      const s = await api('/api/wysprit/admin/stats' + (fresh ? '?fresh=1' : ''));
      const el = document.getElementById('wx-dl'), rel = document.getElementById('wx-rel');
      if (!s.ok) { if (rel) rel.textContent = 'GitHub ne répond pas : ' + s.error; if (el) el.textContent = '—'; return; }
      if (el) el.textContent = nf.format(s.total);
      if (rel) rel.innerHTML = s.releases.length ? `<table class="wx-table"><tbody>${s.releases.map(r =>
        `<tr><td><b>${esc(r.tag)}</b></td><td class="wx-mute">${esc((r.published || '').slice(0, 10))}</td><td class="num">${nf.format(r.downloads)}</td></tr>`).join('')}</tbody></table>`
        : 'Aucune version publiée.';
    } catch (e) { if (e.message === 'locked') renderGate('Session expirée : entre le code à nouveau.'); }
  }

  async function loadHistory() {
    const r = await api('/api/wysprit/admin/history?limit=1000');
    history = r.ok ? r.rows : null;
    if (!r.ok) throw new Error(r.error);
    return history;
  }

  function drawKpis() {
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    if (!history) { ['wx-sends', 'wx-installs', 'wx-rate'].forEach(id => set(id, '—')); return; }
    const real = history.filter(r => !r.test);
    set('wx-sends', nf.format(real.length));
    set('wx-installs', nf.format(new Set(real.map(r => r.install_id)).size));
    set('wx-rate', real.length ? Math.round(100 * real.filter(r => r.status === 'ok').length / real.length) + ' %' : '—');
  }

  async function drawHistory() {
    body().innerHTML = `
      <div class="wx-toolbar">
        <input type="search" data-hf="q" value="${esc(histFilter.q)}" placeholder="Rechercher (version, système, modification, erreur…)" aria-label="Rechercher">
        <select data-hf="status" aria-label="Résultat"><option value="all">Tous</option><option value="ok">Réussis</option><option value="error">Échoués</option></select>
        <label class="wx-check"><input type="checkbox" data-hf="tests" ${histFilter.tests ? 'checked' : ''}> Tests</label>
        <button class="btn small" type="button" data-wx="reload-history">Actualiser</button>
      </div>
      <div id="wx-hist"><p class="wx-mute">Chargement de l’historique…</p></div>`;
    body().querySelector('[data-hf=status]').value = histFilter.status;
    try { await loadHistory(); drawHistoryRows(); }
    catch (e) {
      const box = document.getElementById('wx-hist');
      if (e.message === 'locked') return renderGate('Session expirée : entre le code à nouveau.');
      box.innerHTML = e.message === 'history_not_set_up'
        ? `<div class="wx-empty"><b>Historique pas encore branché</b><p>Ajoute l’adresse et la clé publique de ton projet Supabase dans Réglages, puis exécute le script SQL fourni.</p><button class="btn small primary" type="button" data-tab="settings">Ouvrir les réglages</button></div>`
        : `<div class="wx-empty"><b>Impossible de lire l’historique</b><p>${esc(e.message)}</p></div>`;
    }
  }

  function drawHistoryRows() {
    const box = document.getElementById('wx-hist');
    if (!box || !history) return;
    const q = histFilter.q.trim().toLowerCase();
    const rows = history.filter(r => (histFilter.tests || !r.test) && (histFilter.status === 'all' || r.status === histFilter.status)
      && (!q || JSON.stringify(r).toLowerCase().includes(q)));
    if (!rows.length) { box.innerHTML = '<div class="wx-empty"><b>Aucun envoi</b><p>Rien ne correspond à ces filtres pour l’instant.</p></div>'; return; }
    box.innerHTML = `<p class="wx-mute">${nf.format(rows.length)} envoi(s)</p><div class="wx-tablewrap"><table class="wx-table wx-hist">
      <thead><tr><th>Date</th><th>Résultat</th><th>Installation</th><th>Version</th><th>Système</th><th class="num">Saves</th><th>Modifications</th></tr></thead>
      <tbody>${rows.map(r => {
        const ch = Array.isArray(r.changes) ? r.changes : [];
        return `<tr>
          <td>${esc(df.format(new Date(r.created_at)))}</td>
          <td>${r.status === 'ok' ? '<span class="wx-badge ok">envoyé</span>' : `<span class="wx-badge bad">échec</span> <small class="wx-mute">${esc(r.error_code || '')}</small>`}${r.test ? ' <span class="wx-badge">test</span>' : ''}</td>
          <td><code title="${esc(r.install_id)}">${esc(String(r.install_id).slice(0, 8))}</code></td>
          <td>${esc(r.app_version)}</td><td>${esc(r.os || '')}</td><td class="num">${esc(r.saves)}</td>
          <td>${ch.length ? `<details><summary>${ch.length} modification(s)</summary><ul>${ch.map(c =>
            `<li><b>${esc(c.label)}</b>${c.from || c.to ? ` <span class="wx-mute">${esc(c.from)} → ${esc(c.to)}</span>` : ''}</li>`).join('')}</ul></details>` : '<span class="wx-mute">—</span>'}</td>
        </tr>`; }).join('')}</tbody></table></div>`;
  }

  function drawDev() {
    const st = lastState;
    body().innerHTML = `
      <div class="wx-card wx-devcard">
        <div><h3>Mode développeur</h3><p class="wx-mute">Affiche une barre DEV sur l’appli, avec l’état en direct et des raccourcis. Reste actif sur cet ordinateur jusqu’à ce que tu le coupes.</p></div>
        <button class="btn ${devOn() ? '' : 'primary'} small" type="button" data-wx="dev-toggle">${devOn() ? 'Désactiver' : 'Activer le mode développeur'}</button>
      </div>
      <div class="wx-grid2">
        <div class="wx-card"><h3>Tester sans PS5</h3>
          <p class="wx-mute">Ouvre une sauvegarde de démonstration (fabriquée pour les tests, sans données du jeu) : l’éditeur s’ouvre sans PS5 ni GarlicSaves.</p>
          <div class="wx-row"><button class="btn small primary" type="button" data-wx="demo">${icon('download')}Ouvrir la save de démo</button>
            <label class="btn small file-btn">Ouvrir un fichier…<input type="file" data-local-open hidden></label></div></div>
        <div class="wx-card"><h3>Tester l’historique</h3>
          <p class="wx-mute">Ajoute une ligne « test » dans l’historique Supabase, avec les modifications de la save ouverte.</p>
          <div class="wx-row"><button class="btn small" type="button" data-wx="test-send">Simuler un envoi</button><span id="wx-test-msg" class="wx-mute"></span></div></div>
      </div>
      <div class="wx-card"><h3>Aller à une étape</h3>
        <div class="wx-row">${STEPS.map(([id, n]) => `<button class="btn small" type="button" data-act="go" data-view="${id}">${esc(n)}</button>`).join('')}
          <button class="btn small" type="button" data-act="go" data-view="help">Aide</button><button class="btn small" type="button" data-act="go" data-view="credits">Crédits</button></div></div>
      <div class="wx-card"><h3>État brut <small class="wx-mute">/api/state</small></h3>
        <div class="wx-row"><button class="btn small" type="button" data-wx="copy">${icon('copy')}Copier le diagnostic</button><button class="btn small" type="button" data-wx="reload">Recharger la page</button></div>
        <pre class="wx-pre">${esc(JSON.stringify(trim(st), null, 2))}</pre></div>`;
  }

  function trim(st) {
    const s = {...st};
    delete s.titles; delete s.xboxCloud;
    if (s.slots) s.slots = s.slots.map(x => ({file: x.file, subtitle: x.subtitle, modified: x.modified, changes: (x.changes || []).length}));
    return s;
  }

  async function drawSettings() {
    let ws = {};
    try { ws = await api('/api/wysprit/settings'); } catch { /* shown as off */ }
    body().innerHTML = `
      <div class="wx-card"><h3>Historique des envois</h3>
        <dl class="wx-dl"><dt>Supabase</dt><dd>${ws.historyReady ? '<span class="wx-badge ok">branché</span>' : '<span class="wx-badge bad">pas configuré</span>'}</dd>
        <dt>Cet ordinateur partage</dt><dd>${yes(ws.shareHistory)}</dd></dl>
        <p class="wx-mute">Chaque renvoi vers une PS5 ajoute une ligne : date, version, système, résultat, nombre de saves et modifications, avec un identifiant d’installation aléatoire. Jamais de pseudo, de compte PSN, d’adresse ou de console. Les utilisateurs voient un avis et peuvent couper le partage.</p>
        <p class="wx-mute">Pour brancher Supabase : exécute <code>supabase/migrations/…_wysprit_sends.sql</code> puis <code>supabase/admin_code.sql</code> avec ton code, et ajoute dans GitHub (Settings › Secrets › Actions) <code>WYSPRIT_SUPABASE_URL</code> et <code>WYSPRIT_SUPABASE_KEY</code> (la clé publique « anon » ou « publishable »). Les prochaines versions envoient alors l’historique.</p></div>
      <div class="wx-card"><h3>Session admin</h3><p class="wx-mute">Le déverrouillage dure 12 heures dans cette fenêtre. Fermer l’appli ou cliquer sur Verrouiller le coupe.</p>
        <button class="btn small" type="button" data-wx="lock">${icon('key')}Verrouiller maintenant</button></div>`;
  }

  // ---------------------------------------------------------------- actions
  async function onClick(e) {
    const d = dialog();
    if (e.target === d) {      // a tap outside the panel closes it, but not the taps that just opened it
      if (Date.now() - openedAt > 700 && !matchMedia('(pointer: coarse)').matches) d.close();
      return;
    }
    if (e.target.closest('[data-act="go"]')) { d.close(); return; }   // the app's own handler takes it on the page
    const t = e.target.closest('[data-tab]');
    if (t) { tab = t.dataset.tab; renderPanel(); return; }
    const b = e.target.closest('[data-wx]');
    if (!b) return;
    const a = b.dataset.wx;
    try {
      if (a === 'close') d.close();
      if (a === 'lock') { await post('/api/wysprit/lock').catch(() => {}); sessionStorage.removeItem(TOKEN_KEY); d.close(); }
      if (a === 'stats') loadStats(true);
      if (a === 'reload') location.reload();
      if (a === 'reload-history') drawHistory();
      if (a === 'dev-toggle') { setDev(!devOn()); renderPanel(); }
      if (a === 'copy') copyDiag(b);
      if (a === 'demo') {
        b.disabled = true;
        await post('/api/wysprit/dev/demo');
        d.close();
        location.reload();
      }
      if (a === 'test-send') {
        const r = await post('/api/wysprit/dev/test-send');
        const m = document.getElementById('wx-test-msg');
        if (m) m.textContent = r.ready ? 'Ligne test envoyée : regarde l’historique dans quelques secondes.' : 'Supabase n’est pas configuré.';
      }
    } catch (err) {
      if (err.message === 'locked') renderGate('Session expirée : entre le code à nouveau.');
      else alert('Erreur : ' + err.message);
    }
  }

  async function copyDiag(btn) {
    const st = lastState || {}, g = st.garlic || {};
    const diag = {app: 'Wysprit Mod Menu', version: st.version, console: !!st.console, paired: st.paired, garlicSignedIn: !!g.signedIn,
                  slots: (st.slots || []).length, job: st.job && st.job.status, userAgent: navigator.userAgent, at: new Date().toISOString()};
    try { await navigator.clipboard.writeText(JSON.stringify(diag, null, 2)); btn.textContent = 'Copié'; }
    catch { btn.textContent = 'Copie impossible'; }
  }

  // ---------------------------------------------------------------- developer mode: a DEV bar on the app
  const devOn = () => localStorage.getItem(DEV_KEY) === '1';
  function setDev(on) {
    if (on) localStorage.setItem(DEV_KEY, '1'); else localStorage.removeItem(DEV_KEY);
    drawDevBar();
  }
  let devTimer = null;
  function drawDevBar() {
    let bar = document.getElementById('wx-devbar');
    document.documentElement.classList.toggle('wysprit-dev', devOn());
    if (!devOn()) { bar?.remove(); clearInterval(devTimer); devTimer = null; return; }
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'wx-devbar';
      bar.setAttribute('data-no-i18n', '');
      document.body.appendChild(bar);
      bar.addEventListener('click', e => { if (e.target.closest('[data-devbar=open]')) { tab = 'dev'; open(); } });
    }
    const tick = async () => {
      let st = {};
      try { st = await (await fetch('/api/state', {cache: 'no-store'})).json(); } catch { /* engine down */ }
      bar.innerHTML = `<span class="wx-devtag">DEV</span>
        <span>v${esc(st.version || '?')}</span><span>PS5 ${st.console ? '●' : '○'}</span><span>Garlic ${st.garlic && st.garlic.signedIn ? '●' : '○'}</span>
        <span>Saves ${(st.slots || []).length}</span><span>Job ${esc(st.job ? st.job.status : '?')}</span>
        <button type="button" data-devbar="open">Outils</button>`;
    };
    tick();
    if (!devTimer) devTimer = setInterval(tick, 3000);
  }

  // ---------------------------------------------------------------- the send history notice, for every user
  async function notice() {
    let ws;
    try { ws = await (await fetch('/api/wysprit/settings', {cache: 'no-store'})).json(); } catch { return; }
    if (!ws.historyReady || ws.noticeSeen) return;
    const n = document.createElement('div');
    n.className = 'wx-notice';
    n.setAttribute('role', 'dialog');
    n.setAttribute('aria-label', 'Historique des envois');
    n.setAttribute('data-no-i18n', '');
    n.innerHTML = `<b>Statistiques d’envoi anonymes</b>
      <p>Pour améliorer l’appli, chaque renvoi vers ta PS5 enregistre la date, la version, ton système, le résultat et les modifications faites. Jamais ton pseudo, ton compte PSN ou ton adresse.</p>
      <div class="wx-row"><button class="btn small quiet" type="button" data-n="off">Ne pas partager</button><button class="btn small primary" type="button" data-n="ok">D’accord</button></div>`;
    document.body.appendChild(n);
    n.addEventListener('click', async e => {
      const b = e.target.closest('[data-n]');
      if (!b) return;
      await fetch('/api/wysprit/settings', {method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({noticeSeen: true, shareHistory: b.dataset.n === 'ok'})}).catch(() => {});
      n.remove();
    });
  }

  // ---------------------------------------------------------------- ten clicks on the logo
  document.addEventListener('click', e => {
    const brand = e.target.closest('.mast .brand, .wx-mobile-logo');   // the masthead logo, or the one on the phone screen
    if (!brand) return;
    e.preventDefault();
    const now = Date.now();
    hits = hits.filter(t => now - t < WINDOW_MS).concat(now);
    if (hits.length >= CLICKS) { hits = []; open(); }
  }, true);

  const start = () => { drawDevBar(); notice(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
