// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
// Menu des langues (en-tête et paramètres). Changer de langue relance le programme ; les notes sont enregistrées avant.
'use strict';
(() => {
const CUR = document.documentElement.lang === 'en' ? 'en' : 'fr', NAMES = [['fr', 'Français'], ['en', 'English']];
const TRAD = { fr: 'LSG', en: 'BSB' };                     // traduction du NT montrée d'abord dans chaque langue
const H = window.appHost, B = '#lang-btn, #p-lang';
const DRAPEAU = {                                          // Windows n'affiche pas les émojis de drapeaux
  fr: '<svg class="drapeau" viewBox="0 0 3 2" aria-hidden="true"><path fill="#fff" d="M0 0h3v2H0z"/><path fill="#002654" d="M0 0h1v2H0z"/><path fill="#ce1126" d="M2 0h1v2H2z"/></svg>',
  en: '<svg class="drapeau" viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#012169" d="M0 0h60v30H0z"/><path stroke="#fff" stroke-width="6" d="M0 0l60 30M60 0L0 30"/><path stroke="#c8102e" stroke-width="4" style="clip-path:path(\'M30 15h30v15zv15H0zH0V0zV0h30z\')" d="M0 0l60 30M60 0L0 30"/><path stroke="#fff" stroke-width="10" d="M30 0v30M0 15h60"/><path stroke="#c8102e" stroke-width="6" d="M30 0v30M0 15h60"/></svg>',
};
async function change(l) {
  if (l === CUR || !H || !H.langue) return;
  const S = window.TA.S, P = window.Prefs, t = window.TA.TRANSLATIONS.find(x => x[0] === S.trc);
  if (!t || t[2] === CUR) S.trc = TRAD[l];                 // une traduction choisie dans une autre langue est gardée
  S.gl = l; window.TA.saveState(); P.set('firstLang', l); P.set('libTrl', l); P.set('libGl', l);
  try { const o = JSON.parse(localStorage.getItem('ta-lib') || '{}'); o.gl = l; o.trl = l; localStorage.setItem('ta-lib', JSON.stringify(o)); } catch (e) { /* rien */ }
  await new Promise(r => setTimeout(r, 1800));             // laisse finir l'enregistrement automatique des notes et des tableaux
  await H.langue(l);
}
let fermer = null;
function open(b) {
  const o = document.createElement('div'); o.className = 'lang-menu'; let pris = false;
  o.innerHTML = `<div role="menu" aria-label="Langue du programme">${NAMES.map(([k, n]) => `<button type="button" role="menuitemradio" data-l="${k}" lang="${k}" aria-checked="${k === CUR}">${DRAPEAU[k]}<span>${n}</span>${k === CUR ? icon('check', 16) : ''}</button>`).join('')}</div>
    <p class="muted" role="status">Le programme se relance pour changer de langue. Tes notes et tes réglages sont gardés.</p>`;
  document.body.append(o); b.setAttribute('aria-expanded', 'true');
  const r = b.getBoundingClientRect(), bas = r.bottom + 6;
  o.style.left = Math.max(8, Math.min(r.right - o.offsetWidth, innerWidth - o.offsetWidth - 8)) + 'px';
  o.style.top = (bas + o.offsetHeight > innerHeight - 8 ? Math.max(8, r.top - 6 - o.offsetHeight) : bas) + 'px';
  const L = [...o.querySelectorAll('button')], msg = o.querySelector('p');
  const dehors = e => { if (!o.contains(e.target) && !b.contains(e.target)) fermer(); }, bouge = () => fermer();
  const touche = e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(); b.focus(); } else if (e.key === 'Tab') fermer();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); L[(L.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : L.length - 1)) % L.length].focus(); }
  };
  fermer = () => {
    if (pris) return;                                      // la relance est lancée : le message reste
    o.remove(); b.setAttribute('aria-expanded', 'false'); fermer = null;
    document.removeEventListener('mousedown', dehors, true); document.removeEventListener('keydown', touche, true); document.removeEventListener('scroll', bouge, true); removeEventListener('resize', bouge);
  };
  document.addEventListener('mousedown', dehors, true); document.addEventListener('keydown', touche, true); document.addEventListener('scroll', bouge, true); addEventListener('resize', bouge);
  L.find(x => x.dataset.l === CUR).focus({ preventScroll: true });
  L.forEach(x => x.onclick = () => {
    if (x.dataset.l === CUR) { fermer(); b.focus(); return; }
    if (!H || !H.langue) { msg.textContent = 'Disponible uniquement dans le programme installé.'; return; }
    pris = true; L.forEach(y => { y.disabled = true; }); msg.textContent = 'Le programme se relance…'; change(x.dataset.l);
  });
}
const bouton = nom => DRAPEAU[CUR] + (nom ? `<span>${NAMES.find(x => x[0] === CUR)[1]}</span>` : '') + icon('chevron-down', 12);
window.LangueUI = { bouton };                              // le bouton des paramètres est écrit par shell.js
document.querySelector('#lang-btn').innerHTML = bouton();
document.addEventListener('click', e => { const b = e.target.closest(B); if (b) fermer ? fermer() : open(b); });
})();
