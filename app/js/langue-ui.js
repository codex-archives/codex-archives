// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
// Bouton de langue (menu et paramètres). Changer de langue relance le programme ; les notes sont enregistrées avant.
'use strict';
(() => {
const CUR = document.documentElement.lang === 'en' ? 'en' : 'fr', NAMES = [['fr', 'Français'], ['en', 'English']];
const TRAD = { fr: 'LSG', en: 'BSB' };                     // traduction du NT montrée d'abord dans chaque langue
const H = window.appHost;
async function change(l) {
  if (l === CUR || !H || !H.langue) return;
  const S = window.TA.S, P = window.Prefs, t = window.TA.TRANSLATIONS.find(x => x[0] === S.trc);
  if (!t || t[2] === CUR) S.trc = TRAD[l];                 // une traduction choisie dans une autre langue est gardée
  S.gl = l; window.TA.saveState(); P.set('firstLang', l); P.set('libTrl', l); P.set('libGl', l);
  try { const o = JSON.parse(localStorage.getItem('ta-lib') || '{}'); o.gl = l; o.trl = l; localStorage.setItem('ta-lib', JSON.stringify(o)); } catch (e) { /* rien */ }
  await new Promise(r => setTimeout(r, 1800));             // laisse finir l'enregistrement automatique des notes et des tableaux
  await H.langue(l);
}
function open() {
  const o = document.createElement('div'); o.className = 'ask-ov'; const from = document.activeElement;
  o.innerHTML = `<div class="ask-box lang-box" role="dialog" aria-modal="true" aria-labelledby="lang-t"><h3 id="lang-t">Langue du programme</h3>
    <div class="lang-list">${NAMES.map(([k, n]) => `<button type="button" class="${k === CUR ? 'on' : 'ghost'}" data-l="${k}" lang="${k}" aria-pressed="${k === CUR}">${n}</button>`).join('')}</div>
    <p class="muted" id="lang-m">Le programme se relance pour changer de langue. Tes notes et tes réglages sont gardés.</p>
    <div class="ask-btns"><button type="button" class="ghost" data-x>Fermer</button></div></div>`;
  const fin = () => { o.remove(); document.removeEventListener('keydown', esc, true); if (from && from.focus) from.focus(); };
  const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); fin(); } }; document.addEventListener('keydown', esc, true);
  document.body.append(o); o.addEventListener('mousedown', e => { if (e.target === o) fin(); }); o.querySelector('[data-x]').onclick = fin; o.querySelector('.on').focus();
  o.querySelectorAll('[data-l]').forEach(b => b.onclick = () => {
    if (b.dataset.l === CUR) return fin();
    if (!H || !H.langue) { o.querySelector('#lang-m').textContent = 'Disponible uniquement dans le programme installé.'; return; }
    o.querySelectorAll('button').forEach(x => { x.disabled = true; }); o.querySelector('#lang-m').textContent = 'Le programme se relance…'; change(b.dataset.l);
  });
}
document.addEventListener('click', e => { if (e.target.closest('#lang-btn, #p-lang')) open(); });
})();
