// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
// Notes de mise à jour : liste dans les Paramètres, et un message une seule fois après chaque mise à jour.
'use strict';
(() => {
const NOTES = [
  ['1.0.8', '2 January 2027', ['Mushaf: the whole Quran, 114 surahs, with a translation alongside and search', 'Language: a drop-down menu with flags', 'Themes: the Light, Dark and Auto buttons are repaired', 'Narrow window: the top bar no longer overflows', 'Release notes inside the program', 'Improved content']],
  ['1.0.7', '1 January 2027', ['The Mushaf button shows on the home page at every launch']],
  ['1.0.6', '1 January 2027', ['Mushaf: a separate world for the Quran, with seven animated themes', 'Improved content']],
  ['1.0.5', '31 December 2026', ['Guided tour on first launch', 'Updates always automatic']],
  ['1.0.4', '31 December 2026', ['Authors and works: interlinear view by default', 'The translation stands beside its whole group of verses']],
  ['1.0.3', '30 December 2026', ['Wikipedia summaries: the right page, or none', 'Improved content']],
  ['1.0.2', '30 December 2026', ['Automatic updates', 'Improved content']],
  ['1.0.1', '30 December 2026', ['Improved content']],
  ['1.0.0', '30 December 2026', ['First version']]
];
const CLE = 'ta-notes', V = NOTES[0][0];
window.notesMaj = () => NOTES.map(([v, d, n], i) => `<details${i ? '' : ' open'}><summary><b>${v}</b> <span class="muted">${d}</span></summary><ul>${n.map(x => `<li>${x}</li>`).join('')}</ul></details>`).join('');
addEventListener('load', () => {
  let montrer = false; try { montrer = !!localStorage.getItem('ta-visite') && localStorage.getItem(CLE) !== V; localStorage.setItem(CLE, V); } catch (e) { /* rien */ }   // première installation : la visite suffit
  if (montrer) setTimeout(() => {
    if (document.querySelector('.upd-bar')) return;
    const bar = document.createElement('div'); bar.className = 'upd-bar'; bar.innerHTML = `<span>${icon('download', 15)} Codex Archives ${V} is installed.</span><button data-a="voir">See what’s new</button><button class="ghost" data-a="x">Close</button>`; document.body.appendChild(bar);
    bar.onclick = ev => { const b = ev.target.closest('[data-a]'); if (!b) return; bar.remove(); if (b.dataset.a === 'voir') { window.TA.showView('settings'); const s = document.getElementById('notes-maj'); if (s) s.scrollIntoView({ block: 'start' }); } };
  }, 3400);
});
})();
