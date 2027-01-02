// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
// Notes de mise à jour : liste dans les Paramètres, et un message une seule fois après chaque mise à jour.
'use strict';
(() => {
const NOTES = [
  ['1.0.8', '2 janvier 2027', ['Mushaf : le Coran entier, 114 sourates, avec une traduction en face et la recherche', 'Langue : un menu déroulant avec des drapeaux', 'Thèmes : les boutons Clair, Sombre et Auto sont réparés', 'Fenêtre étroite : la barre du haut ne déborde plus', 'Notes de mise à jour dans le programme', 'Amélioration des contenus']],
  ['1.0.7', '1er janvier 2027', ['Le bouton Mushaf s’affiche à l’accueil à chaque lancement']],
  ['1.0.6', '1er janvier 2027', ['Mushaf : un monde à part pour le Coran, avec sept thèmes animés', 'Amélioration des contenus']],
  ['1.0.5', '31 décembre 2026', ['Visite guidée au premier lancement', 'Mises à jour toujours automatiques']],
  ['1.0.4', '31 décembre 2026', ['Auteurs et œuvres : vue interlinéaire par défaut', 'La traduction se place en face de tout son groupe de vers']],
  ['1.0.3', '30 décembre 2026', ['Résumés Wikipédia : la bonne page, ou rien', 'Amélioration des contenus']],
  ['1.0.2', '30 décembre 2026', ['Mises à jour automatiques', 'Amélioration des contenus']],
  ['1.0.1', '30 décembre 2026', ['Amélioration des contenus']],
  ['1.0.0', '30 décembre 2026', ['Première version']]
];
const CLE = 'ta-notes', V = NOTES[0][0];
window.notesMaj = () => NOTES.map(([v, d, n], i) => `<details${i ? '' : ' open'}><summary><b>${v}</b> <span class="muted">${d}</span></summary><ul>${n.map(x => `<li>${x}</li>`).join('')}</ul></details>`).join('');
addEventListener('load', () => {
  let montrer = false; try { montrer = !!localStorage.getItem('ta-visite') && localStorage.getItem(CLE) !== V; localStorage.setItem(CLE, V); } catch (e) { /* rien */ }   // première installation : la visite suffit
  if (montrer) setTimeout(() => {
    if (document.querySelector('.upd-bar')) return;
    const bar = document.createElement('div'); bar.className = 'upd-bar'; bar.innerHTML = `<span>${icon('download', 15)} Codex Archives ${V} est installée.</span><button data-a="voir">Voir les nouveautés</button><button class="ghost" data-a="x">Fermer</button>`; document.body.appendChild(bar);
    bar.onclick = ev => { const b = ev.target.closest('[data-a]'); if (!b) return; bar.remove(); if (b.dataset.a === 'voir') { window.TA.showView('settings'); const s = document.getElementById('notes-maj'); if (s) s.scrollIntoView({ block: 'start' }); } };
  }, 3400);
});
})();
