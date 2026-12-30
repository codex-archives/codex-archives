/* Écran de chargement : le titre « CODΞX Archives » s’anime comme au survol du logo, puis s’efface très vite. */
(() => {
  const s = document.getElementById('splash'); if (!s || !window.LOGO) { if (s) s.remove(); return; }
  s.innerHTML = '<div class="sp-in">' + window.LOGO.title('inside play') + '<div class="sp-line"></div><div class="sp-ver"></div></div>';
  const t0 = performance.now(); let done = false;
  try { if (window.appHost && window.appHost.about) window.appHost.about().then(a => { const v = s.querySelector('.sp-ver'); if (v && a) v.textContent = 'version ' + a.version; }); } catch (e) { /* rien */ }
  const hide = () => { if (done) return; done = true; s.classList.add('out'); setTimeout(() => s.remove(), 320); };
  const ready = () => setTimeout(hide, Math.max(950, 1550 - (performance.now() - t0)));
  if (document.readyState === 'complete') ready(); else window.addEventListener('load', ready);
  setTimeout(hide, 3100);
})();
