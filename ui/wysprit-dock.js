// Wysprit Mod Menu: the light under the current step in the bottom dock. It glides from one step to the next.
(() => {
  'use strict';
  function start() {
    const route = document.getElementById('route');
    const ol = route && route.querySelector('ol');
    if (!ol) return;
    const ind = document.createElement('span');
    ind.className = 'wx-ind';
    ind.setAttribute('aria-hidden', 'true');
    route.prepend(ind);
    let first = true;
    const place = () => {
      const cur = ol.querySelector('.step.current');
      if (!cur) { ind.classList.remove('on'); return; }
      const r = route.getBoundingClientRect(), c = cur.getBoundingClientRect();
      if (first) { ind.style.transition = 'none'; }
      ind.style.width = c.width + 'px';
      ind.style.transform = `translateX(${c.left - r.left - route.clientLeft}px)`;
      ind.classList.add('on');
      if (first) { void ind.offsetWidth; ind.style.transition = ''; first = false; }
      if (cur.scrollIntoView && (c.left < r.left || c.right > r.right)) cur.scrollIntoView({inline: 'center', block: 'nearest', behavior: 'smooth'});
    };
    new MutationObserver(() => requestAnimationFrame(place)).observe(ol, {childList: true, subtree: true, attributes: true, attributeFilter: ['class']});
    ol.addEventListener('scroll', () => requestAnimationFrame(place), {passive: true});
    addEventListener('resize', () => requestAnimationFrame(place));
    document.fonts && document.fonts.ready.then(place);
    place();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

// The scene: the GTA VI picture of the current step (the one app.js puts in the masthead), full screen behind the page,
// slowly zooming, cross-fading when the step changes, with a light that follows the pointer.
(() => {
  'use strict';
  function start() {
    const art = document.querySelector('.mast-art');
    if (!art) return;
    const scene = document.createElement('div');
    scene.id = 'wx-scene';
    scene.setAttribute('aria-hidden', 'true');
    scene.innerHTML = '<img alt=""><img alt=""><span class="wx-scene-glow"></span><span class="wx-scene-shade"></span><span class="wx-scene-grain"></span>';
    document.body.prepend(scene);
    const [a, b] = scene.querySelectorAll('img');
    let front = a, shown = '';
    const sync = () => {
      const on = art.querySelector('.mast-img.is-on');
      const src = on && on.getAttribute('src');
      if (!src || src === shown) return;
      shown = src;
      const back = front === a ? b : a;
      back.style.objectPosition = on.style.objectPosition || '50% 50%';
      back.src = src;
      (back.decode ? back.decode() : Promise.resolve()).catch(() => {}).then(() => {
        if (shown !== src) return;
        back.classList.remove('on'); void back.offsetWidth;    // restart the slow zoom
        back.classList.add('on');
        front.classList.remove('on');
        front = back;
      });
    };
    new MutationObserver(sync).observe(art, {subtree: true, attributes: true, attributeFilter: ['class', 'src']});
    sync();
    const glow = scene.querySelector('.wx-scene-glow');
    addEventListener('pointermove', e => {
      glow.style.setProperty('--x', e.clientX + 'px');
      glow.style.setProperty('--y', e.clientY + 'px');
    }, {passive: true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

// Phones and small tablets: the app is made for a computer (it runs there, next to the PS5 on the home network), so a
// touch screen gets a page that says so instead of the app.
(() => {
  'use strict';
  function start() {
    const m = document.createElement('div');
    m.id = 'wx-mobile';
    m.setAttribute('data-no-i18n', '');
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-labelledby', 'wx-mobile-title');
    m.innerHTML = `<div class="wx-mobile-card">
        <button class="wx-mobile-logo" type="button" aria-label="Wysprit Mod Menu"><img src="art/wysprit-wordmark.svg" alt="" width="182" height="30" draggable="false"></button>
        <div class="wx-mobile-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg></div>
        <h1 id="wx-mobile-title">Disponible uniquement sur ordinateur</h1>
        <p>Wysprit Mod Menu s’utilise sur un Mac ou un PC Windows, branché au même réseau que ta PS5.</p>
        <p class="wx-mobile-sub">Ouvre cette page depuis ton ordinateur, ou télécharge l’appli :</p>
        <a class="btn primary" href="https://github.com/Calvin600k/wysprit-mod-menu/releases/latest" target="_blank" rel="noopener">Télécharger l’appli</a>
      </div>`;
    document.body.appendChild(m);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
