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
  o.innerHTML = `<div class="ask-box don-box" role="dialog" aria-modal="true" aria-labelledby="don-t"><h3 id="don-t">Soutenir Codex Archives</h3>
    <p>Codex Archives est gratuit et le restera. Un don aide à continuer le projet. Il ne débloque rien : tout est déjà ouvert.</p>
    ${ok ? `<p class="muted">Le bouton ouvre ${new URL(LIEN).hostname} dans ton navigateur. Le paiement se fait là-bas, jamais dans le programme.</p>` : '<p class="muted">La page de dons n’est pas encore ouverte.</p>'}
    <div class="ask-btns"><button type="button" class="ghost" data-x>Fermer</button><button type="button" data-d ${ok ? '' : 'disabled'}>Faire un don</button></div></div>`;
  document.body.append(o); const fin = () => { o.remove(); document.removeEventListener('keydown', esc, true); b.focus(); };
  const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); fin(); } }; document.addEventListener('keydown', esc, true);
  o.addEventListener('mousedown', e => { if (e.target === o) fin(); }); o.querySelector('[data-x]').onclick = fin; o.querySelector('[data-x]').focus();
  o.querySelector('[data-d]').onclick = () => { if (ok) window.open(LIEN); fin(); };
};
})();
