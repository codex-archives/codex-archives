/* Zone de chargement : le même titre animé que l'écran de démarrage (sans la version), rejoué en boucle tant que la zone est affichée. */
(() => {
  const L = window.Loader = {
    html(txt, size) {
      if (!window.LOGO) return `<p class="muted pad">${txt || 'Chargement…'}</p>`;
      return `<div class="ld ${size || ''}"><div class="ld-in">${window.LOGO.title('inside play')}<div class="ld-line"></div>${txt ? `<div class="ld-txt">${txt}</div>` : ''}</div></div>`;
    },
    /** remplace le contenu de `el` par l'animation et la rejoue en boucle jusqu'à ce que l'élément disparaisse */
    show(el, txt, size) {
      if (!el) return; el.innerHTML = L.html(txt, size);
      const t = el.querySelector('.ld .lt'); if (!t) return;
      const iv = setInterval(() => { if (!t.isConnected) { clearInterval(iv); return; } t.classList.remove('play'); void t.offsetWidth; t.classList.add('play'); const ln = el.querySelector('.ld-line'); if (ln) { ln.style.animation = 'none'; void ln.offsetWidth; ln.style.animation = ''; } }, 2300);
    },
  };
})();
