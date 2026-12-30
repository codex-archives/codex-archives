/* Page de couverture du Nouveau Testament : on choisit le texte grec (une édition) ou une traduction, puis on entre dans la lecture. */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let pending = true;   // à l'ouverture de l'application, et à chaque clic sur « Lire le NT » dans le menu
document.addEventListener('click', e => { if (e.target.closest('button[data-view="read"]')) pending = true; }, true);
function close() { const c = $('#nt-cover'); if (c) c.remove(); }
function open() {
  if (!Prefs.get('ntCover', true)) return;
  const TA = window.TA; if (!TA || !$('#view-read')) return; close();
  const eds = [...$('#sel-ed').options].map(o => [o.value, o.textContent]);
  const trs = TA.TRANSLATIONS, S = TA.S;
  const card = (kind, id, t, sub) => `<button class="cv-card" data-k="${kind}" data-id="${esc(id)}"><b>${esc(t)}</b><small>${esc(sub || '')}</small></button>`;
  const lang = l => trs.filter(t => t[2] === l);
  const el = document.createElement('div'); el.id = 'nt-cover'; el.className = 'nt-cover';
  el.innerHTML = `<div class="cv-in"><div class="cv-ornament" aria-hidden="true"></div><h1>Nouveau Testament</h1><p class="cv-sub">Choisis ton texte de lecture</p>
    <h2 class="cv-h greek">Ἡ Καινὴ Διαθήκη — texte original</h2><div class="cv-grid">${eds.map(([v, l]) => card('ed', v, l.split(' (')[0], 'Grec · interlinéaire')).join('')}</div>
    <h2 class="cv-h">Traductions françaises</h2><div class="cv-grid">${lang('fr').map(t => card('tr', t[0], t[1], 'Français')).join('')}</div>
    <h2 class="cv-h">Anglais et latin</h2><div class="cv-grid">${[...lang('en'), ...lang('la')].map(t => card('tr', t[0], t[1], t[2] === 'la' ? 'Latin' : 'Anglais')).join('')}</div>
    <div class="cv-foot"><button class="ghost" id="cv-cont">Reprendre : ${esc(TA.refLabel(S.b, S.c))}</button><label><input type="checkbox" id="cv-never"> Ne plus afficher cette page</label></div></div>`;
  $('#view-read').appendChild(el);
  el.onclick = e => {
    const c = e.target.closest('.cv-card');
    if (c) { if (c.dataset.k === 'ed') { S.ed = c.dataset.id; S.mode = 'inter'; } else { S.trc = c.dataset.id; S.mode = 'tr'; } close(); TA.renderReader(); }
    if (e.target.id === 'cv-cont') close();
    if (e.target.id === 'cv-never') Prefs.set('ntCover', !e.target.checked);
  };
}
document.addEventListener('view', e => { if (e.detail === 'read' && pending) { pending = false; setTimeout(open, 0); } });
window.NTCover = { open, skip: () => { pending = false; close(); } };
})();
