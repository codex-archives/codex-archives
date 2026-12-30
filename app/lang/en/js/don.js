// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
// Bouton « Soutenir le projet ». Un don ne débloque rien : le programme est le même pour tout le monde.
'use strict';
(() => {
const LIEN = '';          // adresse de la page de dons (https://…), à remplir avant la publication
const ok = /^https:\/\//.test(LIEN);
const b = document.getElementById('don-btn'); if (!b) return;
if (!ok) return b.remove();          // pas de page de dons : pas de bouton
b.onclick = () => {
  const o = document.createElement('div'); o.className = 'ask-ov';
  o.innerHTML = `<div class="ask-box don-box" role="dialog" aria-modal="true" aria-labelledby="don-t"><h3 id="don-t">Support Codex Archives</h3>
    <p>Codex Archives is free and will stay free. A donation helps keep the project going. It unlocks nothing: everything is already open.</p>
    ${ok ? `<p class="muted">The button opens ${new URL(LIEN).hostname} in your browser. The payment is made there, never inside the program.</p>` : '<p class="muted">The donation page is not open yet.</p>'}
    <div class="ask-btns"><button type="button" class="ghost" data-x>Close</button><button type="button" data-d ${ok ? '' : 'disabled'}>Donate</button></div></div>`;
  document.body.append(o); const fin = () => { o.remove(); document.removeEventListener('keydown', esc, true); b.focus(); };
  const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); fin(); } }; document.addEventListener('keydown', esc, true);
  o.addEventListener('mousedown', e => { if (e.target === o) fin(); }); o.querySelector('[data-x]').onclick = fin; o.querySelector('[data-x]').focus();
  o.querySelector('[data-d]').onclick = () => { if (ok) window.open(LIEN); fin(); };
};
})();
