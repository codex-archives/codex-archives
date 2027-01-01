// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
// Visite guidée : sept bulles au premier lancement, à revoir depuis les Paramètres.
'use strict';
(() => {
const ETAPES = [
  { menu: 'home', cible: '#side', titre: 'Le menu', texte: 'Tout est rangé ici : le Nouveau Testament, la bibliothèque, la carte, tes notes. Clique sur une ligne pour changer de page.' },
  { menu: 'home', cible: '#hero-go', titre: 'Chercher', texte: 'Tape une référence (Jn 1:1), un mot grec (λόγος) ou un auteur (Platon), puis Entrée.' },
  { menu: 'read', cible: '#nt-cover .cv-grid', repli: '#reader .w', titre: 'Lire le Nouveau Testament', texte: 'Choisis un texte : le grec ou une traduction. Ensuite, clique sur un mot grec : son sens, sa forme et le dictionnaire s’ouvrent.' },
  { menu: 'lib', cible: '#lib-mode', repli: '.lib-side', titre: 'Auteurs et œuvres', texte: 'Choisis un auteur, puis une œuvre. En haut, trois façons de lire : Texte, Parallèle ou Interlinéaire.' },
  { cible: ['#tabs [data-view="timeline"]', '#tabs [data-view="map"]'], titre: 'La frise et la carte', texte: 'Qui a vécu quand, et où. Clique sur un nom pour voir sa fiche.' },
  { cible: ['#tabs [data-view="notes"]', '#tabs [data-view="private"]'], titre: 'Tes notes', texte: 'Prends des notes, fais des tableaux, garde tes documents. Tout reste sur ton PC.' },
  { menu: 'home', cible: '#home .mu-porte', titre: 'Mushaf', texte: 'Le Coran a son propre monde. Clique sur Entrer : le menu, les pages et les thèmes changent. Pour revenir, le bouton est en bas du menu.' },
];
const MOTS = { passer: 'Passer', suivant: 'Suivant', terminer: 'Terminer' };
const CLE = 'ta-visite', dort = t => new Promise(r => setTimeout(r, t));
let ov = null, n = 0;
const vu = e => { if (!e) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };   // display:none donne une zone vide
const cadre = sels => { const r = [].concat(sels).map(s => document.querySelector(s)).filter(vu).map(e => e.getBoundingClientRect()); if (!r.length) return null;
  const x = Math.min(...r.map(b => b.left)), y = Math.min(...r.map(b => b.top)); return { x, y, w: Math.max(...r.map(b => b.right)) - x, h: Math.max(...r.map(b => b.bottom)) - y }; };
function place() {
  if (!ov) return; const c = ov._c, trou = ov.querySelector('.vis-trou'), b = ov.querySelector('.vis-bulle'), W = innerWidth, H = innerHeight, m = 6;
  if (c) { const x1 = Math.max(2, c.x - m), y1 = Math.max(2, c.y - m), x2 = Math.min(W - 2, c.x + c.w + m), y2 = Math.min(H - 2, c.y + c.h + m);   // toujours dans la fenêtre
    Object.assign(trou.style, { display: '', left: x1 + 'px', top: y1 + 'px', width: x2 - x1 + 'px', height: y2 - y1 + 'px' }); } else trou.style.display = 'none';
  const bw = b.offsetWidth, bh = b.offsetHeight; let x, y;
  if (!c) { x = (W - bw) / 2; y = (H - bh) / 2; }
  else if (c.x + c.w + 20 + bw < W) { x = c.x + c.w + 20; y = c.y; }          // à droite de la zone
  else if (c.y + c.h + 20 + bh < H) { x = c.x; y = c.y + c.h + 20; }          // dessous
  else { x = c.x; y = c.y - bh - 20; }                                       // dessus
  b.style.left = Math.max(12, Math.min(x, W - bw - 12)) + 'px'; b.style.top = Math.max(12, Math.min(y, H - bh - 12)) + 'px';
}
async function montre(i) {
  n = i; const e = ETAPES[i]; if (!ov) return; ov.classList.add('attente');   // pas d'ancienne bulle pendant que la page change
  if (e.menu) { const s = e.menu === 'lib' ? '#tabs [data-view="lib"][data-coll=""]' : `#tabs [data-view="${e.menu}"]`; const t = document.querySelector(s); if (t) t.click(); }
  let c = null; for (let k = 0; k < 30 && !(c = cadre(e.cible) || (k >= 4 && e.repli ? cadre(e.repli) : null)); k++) await dort(100);   // la page peut mettre un peu de temps à s'afficher
  if (!ov || n !== i) return;
  [].concat(e.cible).forEach(s => { const x = document.querySelector(s); if (vu(x)) x.scrollIntoView({ block: 'nearest' }); }); if (c) c = cadre(e.cible) || cadre(e.repli);   // zone entière à l'écran
  ov._c = c; const b = ov.querySelector('.vis-bulle'), fin = i === ETAPES.length - 1;
  b.innerHTML = `<div class="vis-num">${i + 1} / ${ETAPES.length}</div><h3 id="vis-t">${e.titre}</h3><p>${e.texte}</p><div class="ask-btns">${fin ? '' : `<button class="ghost" data-a="passer">${MOTS.passer}</button>`}<button class="primary" data-a="suite">${fin ? MOTS.terminer : MOTS.suivant}</button></div>`;
  place(); ov.classList.remove('attente'); b.querySelector('[data-a="suite"]').focus();
}
function ferme() { if (!ov) return; ov.remove(); ov = null; removeEventListener('resize', place); document.removeEventListener('keydown', touche, true); const t = document.querySelector('#tabs [data-view="home"]'); if (t) t.click(); }
function touche(ev) { if (!ov) return; if (ev.key === 'Escape') ferme(); else if (ev.key === 'Enter' || ev.key === 'ArrowRight') suite(); else return; ev.preventDefault(); ev.stopPropagation(); }
const suite = () => n < ETAPES.length - 1 ? montre(n + 1) : ferme();
function start() {
  if (ov) return; try { localStorage.setItem(CLE, '1'); } catch (e) { /* rien */ }
  ov = document.createElement('div'); ov.className = 'vis-ov'; ov.innerHTML = '<div class="vis-trou"></div><div class="vis-bulle" role="dialog" aria-modal="true" aria-labelledby="vis-t"></div>';
  ov.addEventListener('click', ev => { const a = ev.target.closest('[data-a]'); if (a) { a.dataset.a === 'suite' ? suite() : ferme(); return; }
    const p = n === ETAPES.length - 1 && document.querySelector('#home .mu-porte'), r = p && p.getBoundingClientRect();      // dernière bulle : le bouton éclairé marche
    if (r && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) { ferme(); p.click(); } });
  document.body.appendChild(ov); addEventListener('resize', place); document.addEventListener('keydown', touche, true); montre(0);
}
window.Visite = { start };
// première fois seulement, après l'écran d'ouverture
addEventListener('load', () => { let deja = true; try { deja = !!localStorage.getItem(CLE); } catch (e) { /* rien */ } if (!deja) setTimeout(start, 3400); });
})();
