// Wysprit Mod Menu: the hidden admin menu. Ten quick clicks on the logo open it.
// It only reads what this computer's app already knows (/api/state) and the public download counts of the GitHub
// releases (/api/wysprit/stats). It is a shortcut, not a lock: anyone who clicks ten times sees it.
(() => {
  'use strict';
  const CLICKS = 10, WINDOW_MS = 4000;
  const STEPS = [['connect', 'Connecter'], ['signin', 'Connexion GarlicSaves'], ['pair', 'Associer'],
                 ['download', 'Télécharger'], ['edit', 'Modifier'], ['send', 'Renvoyer']];
  let hits = [];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const nf = new Intl.NumberFormat('fr-FR');
  const yes = v => v ? '<b class="wa-ok">oui</b>' : '<b class="wa-no">non</b>';

  async function getJSON(path) {
    const r = await fetch(path, {cache: 'no-store'});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  function dialog() {
    let d = document.getElementById('wysprit-admin');
    if (d) return d;
    d = document.createElement('dialog');
    d.id = 'wysprit-admin';
    d.className = 'wa';
    d.setAttribute('aria-labelledby', 'wa-title');
    d.setAttribute('data-no-i18n', '');
    document.body.appendChild(d);
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-wa]');
      if (!b) { if (e.target === d) d.close(); return; }
      const a = b.dataset.wa;
      if (a === 'close') d.close();
      if (a === 'stats') loadStats(true);
      if (a === 'refresh') render();
      if (a === 'copy') copyDiag(b);
      if (a === 'reload') location.reload();
    });
    // a step or view button of the app: close first so the app's own click handler takes it on the page
    d.addEventListener('click', e => { if (e.target.closest('[data-act="go"]')) d.close(); }, true);
    return d;
  }

  async function loadStats(fresh) {
    const box = document.getElementById('wa-stats');
    if (!box) return;
    box.innerHTML = '<p class="wa-mute">Chargement des chiffres GitHub…</p>';
    try {
      const s = await getJSON('/api/wysprit/stats' + (fresh ? '?fresh=1' : ''));
      if (!s.ok) { box.innerHTML = `<p class="wa-no">GitHub ne répond pas : ${esc(s.error)}</p>`; return; }
      const rows = s.releases.map(r => `<tr><th>${esc(r.tag)}</th><td>${esc((r.published || '').slice(0, 10))}</td><td class="wa-num">${nf.format(r.downloads)}</td></tr>`
        + r.assets.map(a => `<tr class="wa-sub"><td colspan="2">${esc(a.name)}</td><td class="wa-num">${nf.format(a.count)}</td></tr>`).join('')).join('');
      box.innerHTML = `<div class="wa-big"><span class="wa-num">${nf.format(s.total)}</span> téléchargements au total</div>
        <table class="wa-table"><tbody>${rows || '<tr><td>Aucune version publiée.</td></tr>'}</tbody></table>
        <p class="wa-mute">Source : la page Releases de ${esc(s.repo)} sur GitHub. Ce sont des téléchargements, pas des personnes : quelqu’un qui télécharge deux fois compte deux fois. L’appli n’envoie rien sur ses utilisateurs.</p>`;
    } catch (e) {
      box.innerHTML = `<p class="wa-no">Impossible de lire les chiffres : ${esc(e.message)}</p>`;
    }
  }

  let lastState = null;
  async function render() {
    const d = dialog();
    let st = {};
    try { st = await getJSON('/api/state'); } catch { /* shown as unknown below */ }
    lastState = st;
    const g = st.garlic || {};
    const steps = STEPS.map(([id, name]) => `<button class="btn small" type="button" data-act="go" data-view="${id}">${esc(name)}</button>`).join('');
    d.innerHTML = `
      <div class="wa-head"><h2 id="wa-title">Menu admin</h2><span class="wa-tag">Wysprit Mod Menu ${esc(st.version || '')}</span>
        <button class="btn small" type="button" data-wa="close" aria-label="Fermer">✕</button></div>
      <section><h3>Statistiques</h3><div id="wa-stats"></div>
        <div class="wa-row"><button class="btn small" type="button" data-wa="stats">Actualiser les chiffres</button></div></section>
      <section><h3>État de l’appli</h3><dl class="wa-dl">
        <dt>PS5</dt><dd>${st.console ? esc(st.console.host || st.console.ip || JSON.stringify(st.console)) : 'aucune'}${st.console ? ' · associée : ' + yes(st.paired) : ''}</dd>
        <dt>GarlicSaves</dt><dd>connecté : ${yes(g.signedIn)}${g.username ? ' · compte ' + esc(g.username) : ''}</dd>
        <dt>Sauvegarde ouverte</dt><dd>${st.slots && st.slots.length ? esc(st.slots.length + ' fichier(s)') + (st.platform ? ' · ' + esc(st.platform) : '') : 'aucune'}</dd>
        <dt>Tâche</dt><dd>${st.job ? esc(st.job.status || '') + (st.job.kind ? ' · ' + esc(st.job.kind) : '') : 'aucune'}</dd>
        <dt>Mises à jour</dt><dd>${st.update && st.update.latest ? 'dernière : ' + esc(st.update.latest) : 'pas d’info'}</dd>
      </dl><div class="wa-row"><button class="btn small" type="button" data-wa="refresh">Rafraîchir</button>
        <button class="btn small" type="button" data-wa="copy">Copier le diagnostic</button>
        <button class="btn small" type="button" data-wa="reload">Recharger la page</button></div></section>
      <section><h3>Tester sans se connecter</h3>
        <p class="wa-mute">Ouvre une sauvegarde déjà déchiffrée depuis cet ordinateur : l’éditeur s’ouvre sans PS5 ni GarlicSaves. Pour la renvoyer sur une PS5, il faudra quand même se connecter.</p>
        <div class="wa-row"><label class="btn small primary file-btn">Ouvrir une sauvegarde<input type="file" data-local-open hidden></label></div>
        <p class="wa-mute">Aller directement à une étape (celles qui ne sont pas prêtes restent grisées dans la barre) :</p>
        <div class="wa-row">${steps}<button class="btn small" type="button" data-act="go" data-view="help">Aide</button><button class="btn small" type="button" data-act="go" data-view="credits">Crédits</button></div></section>`;
    if (!d.open) d.showModal();
    loadStats(false);
  }

  async function copyDiag(btn) {
    const st = lastState || {};
    const g = st.garlic || {};
    const diag = {app: 'Wysprit Mod Menu', version: st.version, platform: st.platform, console: !!st.console, paired: st.paired,
                  garlicSignedIn: !!g.signedIn, slots: (st.slots || []).length, job: st.job && st.job.status,
                  userAgent: navigator.userAgent, at: new Date().toISOString()};
    try { await navigator.clipboard.writeText(JSON.stringify(diag, null, 2)); btn.textContent = 'Copié'; }
    catch { btn.textContent = 'Copie impossible'; }
    setTimeout(() => { btn.textContent = 'Copier le diagnostic'; }, 1800);
  }

  document.addEventListener('click', e => {
    const brand = e.target.closest('.mast .brand');
    if (!brand) return;
    e.preventDefault();                       // the logo no longer reloads the page: it counts clicks
    const now = Date.now();
    hits = hits.filter(t => now - t < WINDOW_MS).concat(now);
    if (hits.length >= CLICKS) { hits = []; render(); }
  }, true);
})();
