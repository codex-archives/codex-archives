/* Pères de l'Église : traductions anglaises du domaine public (ANF, NPNF, textes de R. Pearse…), par auteur et par œuvre. */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const call = (op, a) => window.lib ? window.lib.call(op, a) : Promise.resolve(null);
const F = { list: [], fid: 0, wid: 0, ord: 0, q: '', cat: '' };
try { Object.assign(F, JSON.parse(localStorage.getItem('ta-fathers') || '{}'), { list: [] }); } catch (e) { /* rien */ }
const save = () => { try { localStorage.setItem('ta-fathers', JSON.stringify({ fid: F.fid, wid: F.wid, ord: F.ord })); } catch (e) { /* rien */ } };
const cent = y => y == null ? 'Date inconnue' : y <= 100 ? 'Ier siècle' : `${roman(Math.floor((y - 1) / 100) + 1)}e siècle`;
function roman(n) { const m = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of m) while (n >= v) { s += r; n -= v; } return s; }
const CAT_FR = { 'Western & Medieval Theology': 'Occident et Moyen Âge', 'Eastern & Byzantine Theology': 'Orient et Byzance', 'Apostolic Fathers': 'Pères apostoliques', 'Ante-Nicene Fathers': 'Pères anténicéens', 'Early Christian Literature': 'Littérature chrétienne ancienne' };

async function show() {
  const box = $('#fa-app');
  if (!window.lib) { box.innerHTML = '<p class="pad muted">L’Encyclopédie Patristique s’ouvre dans le programme installé.</p>'; return; }
  if (!box.dataset.ready) {
    box.dataset.ready = 1;
    box.innerHTML = `<aside class="fa-side"><div class="fa-head">${icon('church', 20)}<div><b>Encyclopédie Patristique</b><small>Textes anglais</small></div></div>
      <input class="fa-q" placeholder="Auteur ou œuvre…"><select class="fa-cat"><option value="">Toutes les traditions</option></select><div class="fa-list"></div></aside>
      <div class="fa-works"></div><div class="fa-reader"><div class="fa-welcome"></div></div>`;
    F.list = await call('fathers') || [];
    const cats = [...new Set(F.list.map(f => f.cat).filter(Boolean))].sort();
    $('.fa-cat', box).innerHTML += cats.map(c => `<option value="${esc(c)}">${esc(CAT_FR[c] || c)}</option>`).join('');
    $('.fa-cat', box).onchange = e => { F.cat = e.target.value; renderList(); };
    let t; $('.fa-q', box).oninput = e => { clearTimeout(t); t = setTimeout(() => { F.q = e.target.value.trim(); renderList(); }, 200); };
    $('.fa-welcome', box).innerHTML = `<h2>Encyclopédie Patristique</h2><p>${F.list.length} auteurs, ${F.list.reduce((a, f) => a + f.nworks, 0)} œuvres, en traduction anglaise libre de diffusion : <i>Ante-Nicene Fathers</i>, <i>Nicene and Post-Nicene Fathers</i>, et les textes réunis par Roger Pearse.</p>
      <p class="muted">Les références bibliques du texte s’ouvrent dans le Nouveau Testament. Quelques traductions récentes sont automatiques : elles sont signalées. Les commentaires des Pères verset par verset sont aussi dans « Lire le NT » (clic sur un numéro de verset).</p>`;
    renderList();
    if (F.wid) openWork(F.wid, F.ord, F.fid);
  }
}
function renderList() {
  const q = F.q.toLowerCase();
  const L = F.list.filter(f => (!F.cat || f.cat === F.cat) && (!q || f.name.toLowerCase().includes(q)));
  let last = null, h = '';
  for (const f of L) { const c = cent(f.year); if (c !== last) { h += `<div class="fa-cent">${c}</div>`; last = c; } h += `<button class="fa-f${f.id === F.fid ? ' on' : ''}" data-id="${f.id}"><span>${esc(f.name)}</span><small>${f.year ?? ''} · ${f.nworks}</small></button>`; }
  $('.fa-list').innerHTML = h || '<p class="muted pad">Aucun auteur.</p>';
  $$('.fa-f').forEach(b => b.onclick = () => openFather(+b.dataset.id));
  if (q.length > 2) searchWorks(q);
}
async function searchWorks(q) {
  const r = await call('fsearch', { q }) || [];
  if (!r.length || F.q.toLowerCase() !== q) return;
  $('.fa-works').innerHTML = `<h3>Œuvres trouvées</h3>` + r.map(w => `<button class="fa-w" data-id="${w.id}" data-f="${w.father_id}"><b>${esc(w.title)}</b><small>${esc(w.father)}</small></button>`).join('');
  $$('.fa-w').forEach(b => b.onclick = () => openWork(+b.dataset.id, 0, +b.dataset.f));
}
async function openFather(id) {
  F.fid = id; save(); $$('.fa-f').forEach(b => b.classList.toggle('on', +b.dataset.id === id));
  const f = F.list.find(x => x.id === id); const ws = await call('fworks', { father_id: id }) || [];
  const lib = window.lib ? await window.lib.call('works', { q: f.name.split(/\s+(of|the)\s+/i)[0] }) : [];
  $('.fa-works').innerHTML = `<h3>${esc(f.name)}</h3><p class="muted fa-meta">${f.year ? `vers ${f.year}` : ''}${f.cat ? ` · ${esc(CAT_FR[f.cat] || f.cat)}` : ''}${f.wiki ? ` · <a href="${esc(f.wiki)}" target="_blank" rel="noopener">Wikipédia ↗</a>` : ''}</p>
    ${ws.map(w => `<button class="fa-w${w.id === F.wid ? ' on' : ''}" data-id="${w.id}"><b>${esc(w.title)}</b><small>${w.nparts > 1 ? w.nparts + ' parties · ' : ''}${Math.max(1, Math.round(w.size / 6000))} p.${w.ai ? ' · traduction automatique' : ''}</small></button>`).join('')}
    ${lib && lib.length ? `<h4>Textes originaux dans la bibliothèque</h4>${lib.slice(0, 20).map(w => `<button class="fa-w fa-orig" data-lib="${w.id}"><b>${esc(w.title)}</b><small>${esc(w.author)} · ${w.lang === 'grc' ? 'grec' : 'latin'}</small></button>`).join('')}` : ''}`;
  $$('.fa-w[data-id]').forEach(b => b.onclick = () => openWork(+b.dataset.id, 0, id));
  $$('.fa-orig').forEach(b => b.onclick = () => window.LibUI.openWork(+b.dataset.lib, 0));
}
async function openWork(wid, ord = 0, fid) {
  F.wid = wid; F.ord = ord; if (fid) F.fid = fid; save();
  const r = await call('fpart', { work_id: wid, ord }); if (!r) return;
  if (fid && !$('.fa-works .fa-w.on, .fa-works h3')) openFather(fid);
  $$('.fa-w').forEach(b => b.classList.toggle('on', +b.dataset.id === wid));
  const R = $('.fa-reader');
  const nav = r.parts.length > 1 ? `<div class="fa-nav"><button class="ghost" data-d="-1" ${ord <= 0 ? 'disabled' : ''}>‹</button><select class="fa-parts">${r.parts.map(p => `<option value="${p.ord}"${p.ord === ord ? ' selected' : ''}>${esc(p.title)}</option>`).join('')}</select><button class="ghost" data-d="1" ${ord >= r.parts.length - 1 ? 'disabled' : ''}>›</button></div>` : '';
  R.innerHTML = `<div class="fa-top"><div><div class="fa-by">${esc(r.work.father)}${r.work.year ? ` · ${r.work.year}` : ''}</div><h2>${esc(r.work.title)}</h2>${r.work.ai ? '<p class="fa-ai">Traduction anglaise automatique, signalée par sa source.</p>' : ''}</div>${nav}</div>
    <div class="fa-text">${r.html}</div>${nav ? `<div class="fa-bottom">${nav}</div>` : ''}`;
  const T = $('.fa-text', R);
  $$('a[href^="http"]', T).forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
  $$('a[href^="#"]', T).forEach(a => a.onclick = e => { e.preventDefault(); const id = CSS.escape(a.getAttribute('href').slice(1)); const t = T.querySelector(`[id="${id}"], [name="${id}"]`); if (t) t.scrollIntoView({ block: 'center' }); });
  if (window.linkBibleRefs) window.linkBibleRefs(T);
  $$('.fa-parts', R).forEach(s => s.onchange = () => openWork(wid, +s.value));
  $$('.fa-nav [data-d]', R).forEach(b => b.onclick = () => openWork(wid, ord + +b.dataset.d));
  R.scrollTop = 0;
  setupFr(R, T, wid, ord);
}
// ---- traduction française déjà enregistrée sur ce PC : affichage seulement
async function setupFr(R, T, wid, ord) {
  const top = $('.fa-top > div', R); if (!top) return;
  const cached = await window.Store.get('fathersfr', `${wid}-${ord}`); if (!cached) return;
  const orig = T.innerHTML; const bar = document.createElement('div'); bar.className = 'fa-frbar'; top.appendChild(bar);
  const show = () => { T.innerHTML = cached.map(p => `<p>${esc(p)}</p>`).join(''); T.dataset.fr = 1; if (window.linkBibleRefs) window.linkBibleRefs(T); };
  const paint = () => { bar.innerHTML = `<span class="fa-ai">Traduction française automatique — à vérifier sur l’original.</span> <button class="ghost" id="fr-tgl">${T.dataset.fr ? 'Voir l’anglais' : 'Voir le français'}</button>`;
    $('#fr-tgl', bar).onclick = () => { if (T.dataset.fr) { T.innerHTML = orig; delete T.dataset.fr; } else show(); paint(); }; };
  show(); paint();
}
document.addEventListener('view', e => { if (e.detail === 'fathers') show(); });
window.Fathers = { show, openWork };
})();
