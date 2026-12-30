/* Bibliothèque grecque et latine (GLAUx, Perseus) : navigation, lecture, recherche, lexique */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const call = (op, args) => window.lib.call(op, args).then(r => { if (r && r.error) throw new Error(r.error); return r; });
const HAS = !!window.lib;

const L = { ov: { fr: {}, en: {} }, lang: '', filter: '', sort: 'name', wid: 0, work: null, from: 0, mode: 'inter', gl: 'fr', trl: 'fr', orig: '', coll: '', cat: '', lemmas: {}, rows: [], tr: {}, authors: [], cats: [] };
// « vue » et non plus « mode » : l'ancien choix gardé valait « parallèle » chez tous, l'interlinéaire devient le choix d'origine
try { const s = JSON.parse(localStorage.getItem('ta-lib') || '{}'); s.mode = s.vue; Object.assign(L, window.Valide.state(s, L), { rows: [], tr: {}, lemmas: {}, authors: [], cats: [], coll: '', cat: '' }); } catch (e) { /* rien */ }
const save = () => { try { localStorage.setItem('ta-lib', JSON.stringify({ lang: L.lang, sort: L.sort, wid: L.wid, from: L.from, vue: L.mode, gl: L.gl, trl: L.trl, orig: L.orig })); } catch (e) { /* rien */ } };

const dateLabel = (s, e) => {
  const f = y => y == null ? '' : y < 0 ? `${-y} av. J.-C.` : `${y}`;
  if (s == null && e == null) return '';
  if (s === e || e == null) return f(s);
  if (s < 0 && e < 0) return `${-s}–${-e} av. J.-C.`;
  return `${f(s)} – ${f(e)}`;
};
const centuryOf = y => y == null ? null : y < 0 ? -Math.ceil(-y / 100) : Math.floor((y - 1) / 100) + 1;
const centLabel = c => c == null ? '?' : c < 0 ? `${roman(-c)}e s. av.` : `${roman(c)}e s.`;
function roman(n) { const m = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of m) while (n >= v) { s += r; n -= v; } return s; }
let AFR = {}; fetch('data/geo/authors.json').then(r => r.ok ? r.json() : {}).then(j => { AFR = j || {}; }).catch(() => {});
const authorName = a => (AFR[a.id] && AFR[a.id].fr) || a.name;
const morphShort = (t, lang) => lang === 'lat' ? Greek.udShort(t) : Greek.agdtShort(t);
const morphLong = (t, lang) => lang === 'lat' ? Greek.udFr(t) : Greek.agdtFr(t);

// ------------------------------------------------------------------ liste des auteurs
let statsCache = null;
async function stats() { if (!HAS) return null; if (!statsCache) { const st = await call('stats'); statsCache = { authors: st.reduce((a, x) => a + x.authors, 0), works: st.reduce((a, x) => a + x.works, 0), tokens: st.reduce((a, x) => a + x.tokens, 0), raw: st }; } return statsCache; }
async function show(coll) {
  if (!HAS) {
    $('#lib-welcome').innerHTML = `<h2>Bibliothèque</h2><p>La bibliothèque grecque et latine fonctionne dans le programme installé (elle s’appuie sur une base de données locale).</p>`;
    return;
  }
  const changed = coll !== undefined && coll !== L.coll;
  if (coll !== undefined) L.coll = coll || '';
  if (changed) { L.cat = ''; L.authors = []; L.work = null; L.filter = ''; const fi = $('#lib-filter'); if (fi) fi.value = ''; }
  if (changed || (!L.authors.length && !$('#lib-welcome'))) { $('#lib-reader').innerHTML = '<div class="lib-welcome" id="lib-welcome"></div>'; $('#lib-toolbar').classList.add('hidden'); }
  if (!L.authors.length) {
    const [st, authors, cats] = await Promise.all([stats(), call('authors', { coll: L.coll, cat: L.cat }), call('cats', { coll: L.coll })]);
    L.authors = authors; L.cats = cats;
    const g = st.raw.find(s => s.lang === 'grc') || {}, l = st.raw.find(s => s.lang === 'lat') || {};
  $('#lib-stats').textContent = L.coll === 'councils' ? `${authors.length} conciles` : `${g.works || 0} œuvres grecques (${((g.tokens || 0) / 1e6).toFixed(1)} M mots), ${l.works || 0} œuvres latines (${((l.tokens || 0) / 1e6).toFixed(1)} M mots).`;
    renderCats();
    $('#lib-welcome').innerHTML = L.coll === 'councils' ? `<div class="lib-hero">${icon('landmark', 34)}<h2>Conciles</h2>
      <p>Symboles de foi, canons, lettres synodales et définitions des conciles anciens, dont les sept conciles œcuméniques, de Nicée I (325) à Nicée II (787), dans leur langue d’origine (grec, ou latin quand c’est la version ancienne conservée), avec traduction française et anglaise en parallèle et en interlinéaire.</p>
      <p class="muted">Choisis un concile à gauche (classés par date). Les traductions marquées « traduction automatique » ont été faites pour ce programme quand aucune traduction libre n’existait.</p></div>`
      : `<div class="lib-hero">${icon('library-big', 34)}<h2>Bibliothèque grecque et latine</h2>
      <p>${authors.length} auteurs. Choisis une catégorie ou un auteur à gauche, ou cherche un mot dans tout le corpus avec <b>Recherche dans la bibliothèque</b>.</p>
      <div class="lib-cat-grid">${L.cats.filter(c => c.n).map(c => `<button class="lib-cat-card" data-cat="${c.id}">${icon(c.icon, 22)}<b>${esc(c.label)}</b><small>${c.n} œuvres</small></button>`).join('')}</div>
      <p class="muted">Textes grecs : GLAUx (lemmes et morphologie en contexte). Textes latins : Perseus (lemmes d’après LASLA). Traductions : Perseus (anglais) et traductions libres ajoutées.</p></div>`;
    $$('.lib-cat-card').forEach(b => b.onclick = () => setCat(b.dataset.cat));
  }
  $('#lib-cats').classList.toggle('hidden', L.coll === 'councils');
  renderAuthors();
  if (coll === undefined && L.coll === '' && L.wid && L.wid < 1000000 && !L.work) openWork(L.wid, L.from);
}
function renderCats() {
  const box = $('#lib-cats'); if (!box) return;
  box.innerHTML = `<button class="cat-chip ${L.cat ? '' : 'on'}" data-cat="">${icon('layers', 15)}<span>Toutes</span></button>` +
    L.cats.filter(c => c.n && c.id !== 'council').map(c => `<button class="cat-chip ${L.cat === c.id ? 'on' : ''}" data-cat="${c.id}" title="${esc(c.label)} (${c.n})">${icon(c.icon, 15)}<span>${esc(c.label)}</span></button>`).join('');
  $$('.cat-chip', box).forEach(b => b.onclick = () => setCat(b.dataset.cat));
}
async function setCat(cat) {
  L.cat = cat; L.authors = await call('authors', { coll: L.coll, cat: L.cat }); renderCats(); renderAuthors();
}
const catIcon = id => { const c = L.cats.find(x => x.id === id); return c ? `<span class="cat-ico" title="${esc(c.label)}">${icon(c.icon, 14)}</span>` : ''; };
function renderAuthors() {
  const f = Greek.plain(L.filter);
  let list = L.authors.filter(a => (!L.lang || a.lang === L.lang) && (!f || Greek.plain(a.name + ' ' + authorName(a)).includes(f)));
  if (L.coll === 'councils' && L.sort === 'name') list.sort((a, b) => (a.start ?? 9999) - (b.start ?? 9999));
  else if (L.sort === 'date') list.sort((a, b) => (a.start ?? 9999) - (b.start ?? 9999));
  else if (L.sort === 'size') list.sort((a, b) => b.ntok - a.ntok);
  else list.sort((a, b) => authorName(a).localeCompare(authorName(b)));
  const box = $('#lib-authors');
  box.innerHTML = list.slice(0, 600).map(a => `<div class="lib-author" data-id="${a.id}">
      <button class="lib-a"><span class="lang-tag ${a.lang}">${a.lang === 'grc' ? 'GR' : 'LA'}</span><span class="nm">${esc(authorName(a))}</span><span class="a-cats">${(a.cats || '').split(',').slice(0, 3).map(catIcon).join('')}</span><small>${[esc(dateLabel(a.start, a.end)), a.nworks > 1 && `${a.nworks} ${L.coll === 'councils' ? 'documents' : 'œuvres'}`, a.n_fr && 'FR', a.n_en && 'EN'].filter(Boolean).join(' · ')}</small></button>
      <div class="lib-works"></div></div>`).join('') + (list.length > 600 ? `<p class="muted">… ${list.length - 600} de plus : affine le filtre.</p>` : '');
  $$('.lib-a', box).forEach(b => b.onclick = async () => {
    const wrap = b.parentElement, works = $('.lib-works', wrap);
    if (wrap.classList.toggle('open') && !works.innerHTML) {
      const ws = await call('works', { author_id: +wrap.dataset.id, coll: L.coll, cat: L.cat });
      works.innerHTML = ws.map(w => `<button class="lib-w" data-id="${w.id}">${catIcon(w.cat)}${esc(w.title)}<small>${w.ntok >= 1000 ? (w.ntok / 1000).toFixed(w.ntok > 9999 ? 0 : 1) + ' k' : w.ntok} mots${w.has_fr ? ' · FR' : ''}${w.has_en ? ' · EN' : ''}</small></button>`).join('');
      $$('.lib-w', works).forEach(x => x.onclick = () => openWork(+x.dataset.id, 0));
    }
  });
  // œuvres qui correspondent au filtre (titres)
  if (f.length >= 3 && L.coll === '') call('works', { q: L.filter, lang: L.lang }).then(ws => {
    const hits = ws.filter(w => Greek.plain(w.title).includes(f)).slice(0, 40);
    if (hits.length) box.insertAdjacentHTML('beforeend', `<div class="lib-hits"><h4>Œuvres</h4>${hits.map(w => `<button class="lib-w" data-id="${w.id}">${esc(w.title)}<small>${esc(authorName({ id: w.author_id, name: w.author }))}</small></button>`).join('')}</div>`);
    $$('.lib-hits .lib-w', box).forEach(x => x.onclick = () => openWork(+x.dataset.id, 0));
  });
}

// ------------------------------------------------------------------ lecture d'une œuvre
async function openWork(id, from = 0, focusOrd = null) {
  L.wid = id; L.from = from; save(); setTimeout(() => window.TA && window.TA.navPush && window.TA.navPush(), 400);
  window.TA.showView('lib', { coll: id >= 1000000 ? 'councils' : '' });
  const [work, toc] = await Promise.all([call('work', { id }), call('toc', { id })]);
  L.work = work; L.ov = { fr: {}, en: {} };
  if (window.LibTr) { L.ov.fr = await window.LibTr.getMap(work.id, 'fr'); L.ov.en = await window.LibTr.getMap(work.id, 'en'); }
  $('#lib-toolbar').classList.remove('hidden');
  $('#lib-title').innerHTML = `${catIcon(work.cat)}<b>${esc(authorName({ id: work.author_id, name: work.author }))}</b>, <i>${esc(work.title)}</i> <small>${esc(dateLabel(work.start, work.end))} · ${work.lang === 'grc' ? 'grec' : 'latin'}${work.alt ? (work.alt === 'grc' ? ' et grec' : ' et latin ancien') : ''}${work.has_fr ? ' · traduction française' : ''}${work.has_en ? ' · traduction anglaise' : ''}${hasTr('fr') || hasTr('en') ? '' : ' · sans traduction'}</small>`;
  $('#lib-title').insertAdjacentHTML('beforeend', `<small class="lib-src">${esc([work.source, work.license, work.note].filter(Boolean).join(' · '))}</small>`);
  L.trl = L.want || (window.Prefs && window.Prefs.get('libTrl', L.trl)) || L.trl;       // on repart du choix de l'utilisateur, pas de l'œuvre précédente
  if (!work.has_fr && work.has_en && L.trl === 'fr') L.trl = 'en';
  if (!work.has_en && work.has_fr && L.trl === 'en') L.trl = 'fr';
  const sel = $('#lib-toc');
  sel.innerHTML = toc.parts.map(p => `<option value="${p.ord}">${esc(p.top)}</option>`).join('');
  const cur = [...toc.parts].reverse().find(p => p.ord <= from); if (cur) sel.value = cur.ord;
  L.total = toc.total;
  syncLibControls();
  await loadChunk(from, false, focusOrd);
}
// traductions réellement disponibles pour l'œuvre ouverte ; sans traduction, le mode parallèle n'a pas de sens et le texte s'affiche seul
const hasTr = l => !!(L.work && (L.work['has_' + l] || Object.keys((L.ov && L.ov[l]) || {}).length));
const mode = () => (L.mode === 'par' && !hasTr('fr') && !hasTr('en') ? 'orig' : L.mode);
function syncLibControls() {
  const nTr = hasTr('fr') + hasTr('en');
  $$('#lib-mode button').forEach(b => b.classList.toggle('on', b.dataset.mode === mode()));
  $('#lib-mode button[data-mode="par"]').classList.toggle('hidden', !!L.work && !nTr);
  $$('#lib-gl button').forEach(b => b.classList.toggle('on', b.dataset.gl === L.gl));
  $('#lib-gl').classList.toggle('hidden', L.mode !== 'inter');
  $$('#lib-trl button').forEach(b => { b.classList.toggle('on', b.dataset.trl === L.trl); b.disabled = false; });
  $('#lib-trl').classList.toggle('hidden', mode() === 'orig' || nTr < 2);
  const w = L.work, og = $('#lib-orig');
  if (og) {
    og.classList.toggle('hidden', !(w && w.alt));
    if (w && w.alt) {
      const nm = l => l === 'grc' ? 'Grec' : 'Latin';
      const [bm, ba] = $$('#lib-orig button'); bm.dataset.orig = w.lang; ba.dataset.orig = w.alt;
      bm.textContent = nm(w.lang); ba.textContent = nm(w.alt) + (w.alt_n < (L.total || 0) ? ' (partiel)' : '');
      bm.title = w.lang === 'grc' ? 'Texte grec original' : 'Version latine'; ba.title = w.alt === 'grc' ? 'Texte grec original, conservé pour une partie seulement' : 'Version latine ancienne des actes';
      bm.classList.toggle('on', !useAlt()); ba.classList.toggle('on', useAlt());
    }
  }
}
// préférence de version originale (« grc » ou « lat ») : par défaut, la version principale du document
const useAlt = () => !!(L.work && L.work.alt && L.orig === L.work.alt);
// les passages sans traduction sont simplement affichés sans
function trBar() { const bar = $('#lib-trbar'); if (bar) bar.classList.add('hidden'); }
async function loadChunk(from, append, focusOrd) {
  const res = await call('passages', { id: L.wid, from, limit: 80, alt: useAlt() });
  if (!append) { L.rows = []; L.tr = {}; L.lemmas = {}; }
  L.rows.push(...res.rows); Object.assign(L.tr, res.tr); Object.assign(L.lemmas, res.lemmas);
  L.from = from; save();
  renderReader();
  if (focusOrd != null) {
    const t = $(`#lp${focusOrd}`);
    if (t) { t.scrollIntoView({ block: 'center' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 2200); }
  } else if (!append) $('#lib-reader').scrollTop = 0;
}
function wordHtml(t, pi, wi, lang) {
  if (t[2] === 'u') return `<span class="pu">${esc(t[0])}</span>`;
  return `<span class="lw" data-p="${pi}" data-w="${wi}" data-l="${t[1] || ''}">${esc(t[0])}</span>`;
}
function lineHtml(row, pi, lang) {
  let out = '';
  row.toks.forEach((t, wi) => {
    const sp = t[2] === 'u' && /^[,.;:·\])»!?]/.test(t[0]) ? '' : ' ';
    out += (out ? sp : '') + wordHtml(t, pi, wi, lang);
  });
  return out;
}
const ovTr = r => { const o = L.ov[L.trl] && L.ov[L.trl][r.ord]; return o ? { ref: r.ref, text: o, src: 'traduction automatique' } : null; };
const rowLang = r => r.lang || L.work.lang;
const rowCls = r => rowLang(r) === 'grc' ? 'greek' : 'latin';
const noAlt = r => r.noalt ? `<span class="lnoalt" title="Ce passage n’est conservé que dans l’autre version">${L.work.alt === 'grc' ? 'grec non conservé — latin' : 'latin absent — grec'}</span>` : '';
const trId = r => r[L.trl] || (ovTr(r) ? null : r[L.trl === 'fr' ? 'en' : 'fr']);
const trTag = tr => (tr.lang && tr.lang !== L.trl ? `<span class="trlabel">${tr.lang.toUpperCase()}</span> ` : '');
function renderReader() {
  if (!L.work) return;                                   // œuvre encore en chargement
  const lang = L.work.lang, R = $('#lib-reader');
  const cls = lang === 'grc' ? 'greek' : 'latin';
  let html = '';
  let lastTr = null;
  if (mode() === 'orig') {
    html = `<div class="lib-prose">` + L.rows.map((r, pi) => `<div class="lp ${rowCls(r)}" id="lp${r.ord}"><span class="lref">${esc(r.ref)}</span>${noAlt(r)}<span class="ltxt">${lineHtml(r, pi, rowLang(r))}</span></div>`).join('') + '</div>';
  } else if (mode() === 'par') {
    // une phrase traduite couvre souvent plusieurs vers : elle est mise en face de tout son groupe, sans case vide
    const grp = [];
    L.rows.forEach((r, pi) => { const tid = trId(r), g = grp[grp.length - 1]; if (tid && g && g.tid === tid) g.rows.push([r, pi]); else grp.push({ tid, rows: [[r, pi]] }); });
    html = `<div class="lib-par">` + grp.map(({ tid, rows }) => {
      const tr = tid ? (tid !== lastTr ? L.tr[tid] : null) : ovTr(rows[0][0]); if (tid) lastTr = tid;
      return `<div class="lp-row"><div>${rows.map(([r, pi]) => `<div class="${rowCls(r)}" id="lp${r.ord}"><span class="lref">${esc(r.ref)}</span>${noAlt(r)}${lineHtml(r, pi, rowLang(r))}</div>`).join('')}</div><div class="trans">${tr ? `<span class="lref">${esc(tr.ref)}</span>${trTag(tr)}${esc(tr.text)}${tr.src ? `<span class="tr-src">${esc(tr.src)}</span>` : ''}` : ''}</div></div>`;
    }).join('') + '</div>';
  } else {
    html = `<div class="inter">` + L.rows.map((r, pi) => {
      const blocks = r.toks.map((t, wi) => {
        if (t[2] === 'u') return '';
        const lem = L.lemmas[t[1]] || {};
        const g = (L.gl === 'fr' ? lem.fr : lem.en) || '';
        const punct = (r.toks[wi + 1] && r.toks[wi + 1][2] === 'u') ? r.toks[wi + 1][0] : '';
        return `<span class="ib lb" data-p="${pi}" data-w="${wi}" data-l="${t[1] || ''}"><span class="ig ${rowCls(r)}">${esc(t[0])}${esc(punct)}</span>` +
          `<span class="isense${g ? '' : ' empty'}">${esc(g || '—')}</span>` +
          (rowLang(r) === 'grc' ? `<span class="itr">${esc(Greek.translit(t[0]))}</span>` : '') +
          `<span class="im" title="${esc(morphLong(t[2], rowLang(r)))}">${esc(morphShort(t[2], rowLang(r)))}</span></span>`;
      }).join('');
      // la phrase traduite vient après le dernier vers qu'elle couvre
      const tid = trId(r), fin = !tid || !L.rows[pi + 1] || trId(L.rows[pi + 1]) !== tid;
      const tr = !fin ? null : tid ? (tid !== lastTr ? L.tr[tid] : null) : ovTr(r); if (fin && tid) lastTr = tid;
      return `<div class="iverse" id="lp${r.ord}"><span class="vn">${esc(r.ref)}</span>${noAlt(r)}<div class="iwords">${blocks}</div>${tr ? `<div class="ivtr"><span class="trlabel">${(tr.lang || L.trl).toUpperCase()}</span> ${esc(tr.text)}</div>` : ''}</div>`;
    }).join('') + '</div>';
  }
  const end = L.rows.length ? L.rows[L.rows.length - 1].ord + 1 : 0;
  html += `<div class="ch-nav">${L.from > 0 ? '<button class="ghost" data-go="prev">‹ Passages précédents</button>' : '<span></span>'}${end < L.total ? '<button class="ghost" data-go="more">Suite ›</button>' : ''}</div>`;
  R.innerHTML = html;
  trBar();
  $$('.ch-nav button', R).forEach(b => b.onclick = () => b.dataset.go === 'more' ? loadChunk(end, true) : loadChunk(Math.max(0, L.from - 80), false));
}
// infobulle de survol (morphologie) : utilisée par hover.js
window.libWordTip = el => {
  const src = el.closest('#results') ? (window._libHits || []) : L.rows; const row = src[+el.dataset.p]; if (!row) return null;
  const t = row.toks[+el.dataset.w]; if (!t) return null;
  const lang = row.lang || (L.work && L.work.lang) || 'grc';
  const lem = (L.lemmas[t[1]] || (window._libLemmas || {})[t[1]]) || {};
  const gl = (L.gl === 'en' ? lem.en : lem.fr) || lem.fr || lem.en || '';
  const ml = t[2] && t[2] !== 'u' ? morphLong(t[2], lang) : '';
  return `<div class="ht-g ${lang === 'grc' ? 'greek' : 'latin'}">${esc(t[0])}</div><div class="ht-l">${esc(lem.lemma || '')}${lang === 'grc' ? ' · ' + esc(Greek.translit(t[0])) : ''}</div>` +
    (gl ? `<div class="ht-s">${esc(gl)}</div>` : '') + (ml ? `<div class="ht-m">${esc(morphShort(t[2], lang))} — ${esc(ml)}</div>` : '') +
    (lem.freq ? `<div class="ht-f">${lem.freq.toLocaleString('fr-FR')} occurrences</div>` : '');
};
document.addEventListener('click', e => {
  const w = e.target.closest('#lib-reader .lw, #lib-reader .lb, #results .lw');
  if (!w) return;
  const src = w.closest('#results') ? (window._libHits || []) : L.rows;
  const row = src[+w.dataset.p]; if (!row) return;
  const t = row.toks[+w.dataset.w];
  $$('#lib-reader .sel, #lib-reader .same-l').forEach(x => x.classList.remove('sel', 'same-l'));
  w.classList.add('sel');
  if (t[1]) $$(`#lib-reader [data-l="${t[1]}"]`).forEach(x => x !== w && x.classList.add('same-l'));
  const lang = row.lang || (L.work && L.work.lang) || 'grc';
  const lem = (L.lemmas[t[1]] || (window._libLemmas || {})[t[1]]) || null;
  openPanel(t, lem, lang, `${row.author ? row.author + ', ' : ''}${row.ref}`);
});

// ------------------------------------------------------------------ fiche du mot
async function dictHtml(kind, lemma) {
  const rows = await call('dict', { kind, lemma });
  if (!rows.length) return `<p class="muted">Pas d’article ${({ bailly: 'Bailly', lsj: 'LSJ', ls: 'Lewis & Short' })[kind]} pour ${esc(lemma)}.</p>`;
  if (kind === 'bailly') return rows.map(r => window.BaillyView(r.head, r.html)).join('');
  return rows.map(r => r.html.map(h => `<div class="dict ${kind}">${kind === 'bailly' ? `<div class="hw">${esc(r.head)}</div>` : ''}${h}</div>`).join('<hr>')).join('<hr>');
}
async function openPanel(t, lem, lang, where) {
  const P = $('#word-panel'), B = $('#wp-body');
  P.classList.remove('hidden'); document.body.classList.add('panel-open');
  if (!lem && t[1]) lem = (await call('lemmas', { ids: [t[1]] }))[t[1]];
  lem = lem || {};
  const kinds = lang === 'grc' ? [['bailly', 'Bailly'], ['lsj', 'LSJ']] : [['ls', 'Lewis & Short']];
  B.innerHTML = `<div class="wp-form ${lang === 'grc' ? 'greek' : 'latin'}">${esc(t[0])}</div>
    <div class="wp-tr">${lang === 'grc' ? esc(Greek.translit(t[0])) + ' · ' : ''}<span class="muted">${esc(where || '')}</span></div>
    <dl class="wp-dl">
      <dt>Lemme</dt><dd class="greek">${esc(lem.lemma || '—')}</dd>
      <dt>Sens FR</dt><dd>${esc(lem.fr || '—')}</dd>
      <dt>Sens EN</dt><dd>${esc(lem.en || '—')}</dd>
      <dt>Morphologie</dt><dd><code>${esc(morphShort(t[2], lang))}</code><br>${esc(morphLong(t[2], lang))}</dd>
      <dt>Fréquence</dt><dd>${lem.freq ? lem.freq.toLocaleString('fr-FR') + ' fois dans la bibliothèque' : '—'}</dd>
    </dl>
    <div class="wp-actions">${lem.id ? `<button class="ghost" data-act="occ">Toutes les occurrences</button><button class="ghost" data-act="lex">Usage dans la bibliothèque</button>` : ''}</div>
    <div class="seg small wp-tabs">${kinds.map(([k, l], i) => `<button data-d="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div>
    <div class="dict-body" id="wp-dict"></div>`;
  $$('.wp-actions button', B).forEach(b => b.onclick = () => {
    window.TA.closePanel();
    if (b.dataset.act === 'occ') { $('#s-corpus').value = lang; syncCorpus(); $('#q1').value = lem.lemma; $('#q-type').value = 'lemma'; window.TA.showView('search'); search(); }
    else { window.TA.showView('lex'); lexOpen(lem); }
  });
  const showD = async k => { $$('.wp-tabs button', B).forEach(b => b.classList.toggle('on', b.dataset.d === k)); $('#wp-dict').innerHTML = lem.lemma ? await dictHtml(k, lem.lemma) : '<p class="muted">Lemme inconnu.</p>'; };
  $$('.wp-tabs button', B).forEach(b => b.onclick = () => showD(b.dataset.d));
  showD(kinds[0][0]);
}

// ------------------------------------------------------------------ recherche dans la bibliothèque
function syncCorpus() {
  const c = $('#s-corpus').value;
  $$('.nt-only').forEach(x => x.classList.toggle('hidden', c !== 'nt'));
  ['phon', 'peri'].forEach(v => { const o = $(`#q-type option[value="${v}"]`); if (o) o.disabled = c !== 'nt'; });
  if (c !== 'nt' && ['phon', 'peri'].includes($('#q-type').value)) $('#q-type').value = 'form';
  const nt = c === 'nt';
  $('#search-title').textContent = nt ? 'Recherche dans le Nouveau Testament' : 'Recherche dans la bibliothèque grecque et latine';
  $('#search-sub').textContent = nt ? 'Texte grec du Nouveau Testament (27 livres), ses lemmes et ses traductions françaises et anglaises.' : 'Tous les auteurs grecs et latins de la bibliothèque, y compris les conciles.';
  $('#corpus-lbl').classList.toggle('hidden', nt);
  $$('#s-corpus option').forEach(o => { o.hidden = nt ? o.value !== 'nt' : o.value === 'nt'; });
  $('#q1').placeholder = nt ? 'Mot grec ou latin, lemme, « logos », phrase française, anglaise ou latine…' : 'Mot grec ou latin, lemme, ou phrase française / anglaise (traductions)';
  if ($('#top-title') && window.TA && document.querySelector('#view-search.on')) $('#top-title').textContent = $('#search-title').textContent;
}
let lastQuery = null;
async function search(offset = 0) {
  const out = $('#results'), side = $('#results-side');
  if (!HAS) { out.innerHTML = '<p class="muted pad">La recherche dans la bibliothèque fonctionne dans le programme installé.</p>'; return; }
  const c = $('#s-corpus').value; const lang = c === 'lib' ? '' : c;
  const kind = $('#search-kind .on').dataset.kind;
  const prefix = $('#s-prefix').checked;
  let args;
  if (kind === 'simple' && ['trans', 'phrase'].includes($('#q-type').value)) return trSearch(0);
  if (kind === 'simple') {
    const q = $('#q1').value.trim(); if (!q) return;
    args = { q, mode: $('#q-type').value === 'lemma' ? 'lemma' : 'form', lang, prefix };
  } else {
    const terms = [['#p1', '#p1t'], ['#p2', '#p2t'], ['#p3', '#p3t']].map(([a, b]) => ({ q: $(a).value.trim(), mode: $(b).value === 'lemma' ? 'lemma' : 'form' })).filter(t => t.q);
    if (terms.length < 2) { out.innerHTML = '<p class="muted pad">Indique au moins deux termes.</p>'; return; }
    args = { terms, dist: +$('#p-dist').value || 10, lang, prefix };
  }
  if (offset === 0) { lastQuery = { args, filter: null }; }
  window.Loader.show(out, 'Recherche dans la bibliothèque', 'sm');
  const res = await call('search', Object.assign({}, lastQuery.args, { work: lastQuery.filter || 0, offset, limit: 200 }));
  if (res.error) { out.innerHTML = `<p class="muted pad">${esc(res.error)}</p>`; return; }
  if (offset === 0 && !lastQuery.filter) lastQuery.byWork = res.byWork;
  const byWork = lastQuery.byWork || res.byWork;
  const max = Math.max(1, ...byWork.map(w => w.n));
  // regroupement par auteur
  const byAuthor = {}; byWork.forEach(w => { (byAuthor[w.author] = byAuthor[w.author] || { n: 0, works: [] }); byAuthor[w.author].n += w.n; byAuthor[w.author].works.push(w); });
  side.innerHTML = `<h3>Par auteur et œuvre</h3><button class="stat-row ${lastQuery.filter ? '' : 'on'}" data-w=""><span>Tout</span><b>${byWork.reduce((s, w) => s + w.n, 0)}</b></button>` +
    Object.entries(byAuthor).sort((a, b) => b[1].n - a[1].n).slice(0, 80).map(([a, v]) => `<div class="stat-group"><div class="stat-author">${esc(a)} <b>${v.n}</b></div>` +
      v.works.slice(0, 12).map(w => `<button class="stat-row ${lastQuery.filter === w.wid ? 'on' : ''}" data-w="${w.wid}"><span>${esc(w.title)}</span><i style="width:${(w.n / max * 100).toFixed(0)}%"></i><b>${w.n}</b></button>`).join('') + '</div>').join('');
  $$('.stat-row', side).forEach(b => b.onclick = () => { lastQuery.filter = b.dataset.w ? +b.dataset.w : null; search(0); });
  const hl = res.hl; const hlForms = new Set(hl.forms); const hlLem = new Set(hl.lemmas);
  const lemIds = [...new Set(res.rows.flatMap(r => r.toks.map(t => t[1]).filter(Boolean)))];
  window._libLemmas = Object.assign(window._libLemmas || {}, await call('lemmas', { ids: lemIds.slice(0, 3000) }));
  if (offset === 0) window._libHits = [];
  const base = window._libHits.length;
  window._libHits.push(...res.rows);
  const html = res.rows.map((r, k) => {
    const pi = base + k;
    const txt = r.toks.map((t, wi) => {
      if (t[2] === 'u') return esc(t[0]);
      const b = Greek.bare(t[0]).replace(/v/g, 'u').replace(/j/g, 'i');
      const hit = hlLem.has(t[1]) || hlForms.has(b) || (prefix && [...hlForms].some(f => b.startsWith(f)));
      const span = `<span class="lw" data-p="${pi}" data-w="${wi}">${esc(t[0])}</span>`;
      return ' ' + (hit ? `<mark>${span}</mark>` : span);
    }).join('').trim();
    return `<div class="hit"><button class="ref lib-ref" data-w="${r.wid}" data-o="${r.ord}">${esc(r.ref)}</button><div class="hit-src"><b>${esc(r.author)}</b>, <i>${esc(r.title)}</i></div><div class="hit-g ${r.lang === 'grc' ? 'greek' : 'latin'}">${txt}</div>${r.en && res.tr[r.en] ? `<div class="hit-t">${esc(res.tr[r.en].slice(0, 400))}${res.tr[r.en].length > 400 ? '…' : ''}</div>` : ''}</div>`;
  }).join('');
  const shownTotal = lastQuery.filter ? (byWork.find(w => w.wid === lastQuery.filter) || {}).n || 0 : res.total;
  const label = args => args.terms ? args.terms.map(t => t.q).join(' + ') : args.q;
  const head = `<div class="sum">${esc(label(lastQuery.args))} — ${shownTotal.toLocaleString('fr-FR')} passage${shownTotal > 1 ? 's' : ''} dans ${byWork.length} œuvre${byWork.length > 1 ? 's' : ''}</div>`;
  if (offset === 0) { out.innerHTML = head + (byWork.length && !lastQuery.filter ? '<div class="charts-box" id="lib-charts"></div>' : '') + (html || '<p class="muted pad">Aucun résultat.</p>'); libCharts(byWork); }
  else { $('#lib-more')?.remove(); out.insertAdjacentHTML('beforeend', html); }
  if (offset + res.rows.length < shownTotal) {
    out.insertAdjacentHTML('beforeend', `<button class="ghost more" id="lib-more">Afficher la suite</button>`);
    $('#lib-more').onclick = () => search(offset + res.rows.length);
  }
  $$('.lib-ref', out).forEach(b => b.onclick = () => openWork(+b.dataset.w, Math.max(0, +b.dataset.o - 5), +b.dataset.o));
}

// recherche de mots ou de phrases dans les traductions françaises et anglaises de la bibliothèque
let lastTr = null;
async function trSearch(offset = 0) {
  const out = $('#results'), side = $('#results-side');
  const q = $('#q1').value.trim(); if (!q) return;
  if (offset === 0) lastTr = { q, mode: $('#q-type').value, filter: null };
  window.Loader.show(out, 'Recherche dans les traductions', 'sm');
  const res = await call('trSearch', { q: lastTr.q, mode: lastTr.mode, offset, limit: 200 });
  const byWork = res.byWork;
  side.innerHTML = `<h3>Par œuvre</h3>` + byWork.slice(0, 120).map(w => `<button class="stat-row" data-w="${w.wid}"><span>${esc(w.author)} — ${esc(w.title)}</span><b>${w.n}</b></button>`).join('');
  const re = new RegExp(res.words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(lastTr.mode === 'phrase' ? '\\s+' : '|'), 'gi');
  const html = res.rows.map(r => { const i = Math.max(0, r.text.search(re) - 160); const snip = (i ? '…' : '') + r.text.slice(i, i + 520) + (r.text.length > i + 520 ? '…' : '');
    return `<div class="hit"><button class="ref tr-ref" data-w="${r.wid}" data-ref="${esc(r.ref)}">${esc(r.ref)}</button><div class="hit-src"><b>${esc(r.author)}</b>, <i>${esc(r.title)}</i> <span class="muted">· traduction ${r.tl === 'fr' ? 'française' : 'anglaise'}</span></div><div class="hit-t">${esc(snip).replace(re, m => `<mark>${m}</mark>`)}</div></div>`; }).join('');
  const head = `<div class="sum">${lastTr.mode === 'phrase' ? 'Phrase' : 'Mots'} « ${esc(lastTr.q)} » dans les traductions — ${res.total.toLocaleString('fr-FR')} passage${res.total > 1 ? 's' : ''} dans ${byWork.length} œuvre${byWork.length > 1 ? 's' : ''}</div>`;
  if (offset === 0) out.innerHTML = head + (html || '<p class="muted pad">Aucun résultat.</p>'); else { $('#lib-more')?.remove(); out.insertAdjacentHTML('beforeend', html); }
  if (offset + res.rows.length < res.total) { out.insertAdjacentHTML('beforeend', `<button class="ghost more" id="lib-more">Afficher la suite</button>`); $('#lib-more').onclick = () => trSearch(offset + res.rows.length); }
  const go = async (wid, ref) => { const ord = await call('findOrd', { id: wid, ref }); openWork(wid, Math.max(0, ord - 3), ord); };
  $$('.tr-ref', out).forEach(b => b.onclick = () => go(+b.dataset.w, b.dataset.ref));
  $$('.stat-row', side).forEach(b => b.onclick = () => { const w = byWork.find(x => x.wid === +b.dataset.w); if (w) $$('.tr-ref', out).filter(x => +x.dataset.w === w.wid)[0]?.scrollIntoView({ block: 'center' }); });
}
let libChart = 'cent';
function libCharts(byWork) {
  const box = $('#lib-charts'); if (!box) return;
  const kinds = [['cent', 'chart-line', 'Par siècle'], ['auth', 'users', 'Par auteur'], ['cat', 'chart-pie', 'Par genre'], ['lang', 'languages', 'Grec / latin']];
  let html = '';
  if (libChart === 'cent') {
    const m = {}; byWork.forEach(w => { const c = centuryOf(w.start); if (c != null) m[c] = (m[c] || 0) + w.n; });
    const keys = Object.keys(m).map(Number).sort((a, b) => a - b);
    const all = []; if (keys.length) for (let c = keys[0]; c <= keys[keys.length - 1]; c++) if (c !== 0) all.push(c);
    html = Charts.line(all.map(c => ({ label: centLabel(c).replace(' av.', ' av'), value: m[c] || 0, key: c }))) + '<p class="ch-note">Nombre de passages trouvés par siècle (date de l’auteur).</p>';
  } else if (libChart === 'auth') {
    const a = {}; byWork.forEach(w => { a[w.aid] = a[w.aid] || { label: authorName({ id: w.aid, name: w.author }), value: 0, key: w.aid }; a[w.aid].value += w.n; });
    html = Charts.hbars(Object.values(a).sort((x, y) => y.value - x.value).slice(0, 20));
  } else if (libChart === 'cat') {
    const m = {}; byWork.forEach(w => { m[w.cat] = (m[w.cat] || 0) + w.n; });
    html = Charts.donut(Object.entries(m).sort((x, y) => y[1] - x[1]).map(([k, v], i) => ({ label: (L.cats.find(c => c.id === k) || { label: k }).label, value: v, color: Charts.PAL[i % 10] })), { center: byWork.reduce((s, w) => s + w.n, 0).toLocaleString('fr-FR') });
  } else {
    const g = byWork.filter(w => w.lang === 'grc').reduce((s, w) => s + w.n, 0), l = byWork.filter(w => w.lang === 'lat').reduce((s, w) => s + w.n, 0);
    html = Charts.donut([{ label: 'Grec', value: g }, { label: 'Latin', value: l, color: Charts.PAL[1] }].filter(x => x.value), { center: (g + l).toLocaleString('fr-FR') });
  }
  box.innerHTML = `<div class="charts-head"><div class="seg small">${kinds.map(([k, ic, l]) => `<button data-k="${k}" class="${libChart === k ? 'on' : ''}">${icon(ic, 14)} ${l}</button>`).join('')}</div></div><div class="charts-body">${html}</div>`;
  $$('.charts-head button', box).forEach(b => b.onclick = () => { libChart = b.dataset.k; libCharts(byWork); });
}
// ------------------------------------------------------------------ lexique : usage dans la bibliothèque
async function lexSuggest(q) {
  if (!HAS || !q) return '';
  const rows = await call('lemmaFind', { q });
  if (!rows.length) return '';
  setTimeout(() => $$('#lex-suggest .chip.lib').forEach(b => b.onclick = () => lexOpen(rows.find(r => r.id === +b.dataset.id))), 0);
  return `<div class="sugg-title">Bibliothèque grecque et latine</div>` + rows.map(r => `<button class="chip lib" data-id="${r.id}"><span class="lang-tag ${r.lang}">${r.lang === 'grc' ? 'GR' : 'LA'}</span><span class="${r.lang === 'grc' ? 'greek' : 'latin'}">${esc(r.lemma)}</span><small>${esc(r.fr || r.en || '')}</small><em>${r.freq}</em></button>`).join('');
}
async function lexOpen(lem) {
  if (!lem) return;
  window.TA.showView('lex');
  const E = $('#lex-entry');
  const kinds = lem.lang === 'grc' ? [['bailly', 'Bailly 2020 (grec-français)'], ['lsj', 'LSJ (grec-anglais)']] : [['ls', 'Lewis & Short (latin-anglais)']];
  E.innerHTML = `<div class="lex-head"><h2 class="${lem.lang === 'grc' ? 'greek' : 'latin'}">${esc(lem.lemma)}</h2><div><b>${esc(lem.fr || '—')}</b> · <span class="muted">${esc(lem.en || '')}</span></div>
    <div class="muted">${(lem.freq || 0).toLocaleString('fr-FR')} occurrences dans la bibliothèque ${lem.lang === 'grc' ? 'grecque' : 'latine'}</div>
    <div class="lex-actions"><button class="ghost" id="lexl-occ">Voir les occurrences</button></div></div>
    <div id="lexl-usage" class="lex-stats"><p class="muted">Calcul de l’usage…</p></div>
    <div class="lex-cols">${kinds.map(([k, l]) => `<div><h3>${l}</h3><div data-k="${k}"></div></div>`).join('')}</div>`;
  $('#lexl-occ').onclick = () => { $('#s-corpus').value = lem.lang; syncCorpus(); $('#q1').value = lem.lemma; $('#q-type').value = 'lemma'; window.TA.showView('search'); search(); };
  kinds.forEach(async ([k]) => { $(`.lex-cols [data-k="${k}"]`).innerHTML = await dictHtml(k, lem.lemma); });
  const usage = await call('lemmaUsage', { id: lem.id });
  const byA = {}; const byC = {};
  usage.forEach(u => { byA[u.author] = (byA[u.author] || 0) + u.n; const c = centuryOf(u.start); byC[c] = (byC[c] || 0) + u.n; });
  const aTop = Object.entries(byA).sort((a, b) => b[1] - a[1]).slice(0, 25);
  const maxA = Math.max(1, ...aTop.map(x => x[1]));
  const cents = Object.keys(byC).filter(c => c !== 'null').map(Number).sort((a, b) => a - b);
  const maxC = Math.max(1, ...Object.values(byC));
  $('#lexl-usage').innerHTML = `<h3>Usage par siècle</h3><div class="bars">${cents.map(c => `<div class="bar" title="${centLabel(c)} : ${byC[c]}"><i style="height:${(byC[c] / maxC * 100).toFixed(0)}%"></i><span>${centLabel(c).replace(' s.', '').replace(' av.', '↓')}</span></div>`).join('')}</div>
    <h3 style="margin-top:14px">Auteurs qui l’emploient le plus</h3><div class="auth-bars">${aTop.map(([a, n]) => `<div class="stat-row"><span>${esc(a)}</span><i style="width:${(n / maxA * 100).toFixed(0)}%"></i><b>${n}</b></div>`).join('')}</div>
    <p class="muted">${usage.length} œuvres l’emploient.</p>`;
}

// ------------------------------------------------------------------ branchements
function init() {
  $$('#lib-lang button').forEach(b => b.onclick = () => { L.lang = b.dataset.l; $$('#lib-lang button').forEach(x => x.classList.toggle('on', x === b)); save(); renderAuthors(); });
  $$('#lib-lang button').forEach(x => x.classList.toggle('on', x.dataset.l === L.lang));
  let tm; $('#lib-filter').addEventListener('input', e => { clearTimeout(tm); tm = setTimeout(() => { L.filter = e.target.value; renderAuthors(); }, 200); });
  $('#lib-sort').value = L.sort; $('#lib-sort').onchange = e => { L.sort = e.target.value; save(); renderAuthors(); };
  $$('#lib-mode button').forEach(b => b.onclick = () => { L.mode = b.dataset.mode; save(); syncLibControls(); renderReader(); });
  $$('#lib-gl button').forEach(b => b.onclick = () => { L.gl = b.dataset.gl; save(); syncLibControls(); renderReader(); });
  $$('#lib-trl button').forEach(b => b.onclick = () => { L.want = L.trl = b.dataset.trl; save(); syncLibControls(); renderReader(); });
  $$('#lib-orig button').forEach(b => b.onclick = () => { const was = useAlt(); L.orig = b.dataset.orig; save(); syncLibControls(); if (L.work && was !== useAlt()) loadChunk(L.from, false); });
  $('#lib-toc').onchange = e => loadChunk(+e.target.value, false);
  $('#s-corpus').onchange = syncCorpus; syncCorpus();
}
window.LibUI = { setPref: (k, v) => { L[k] = v; save(); if (L.work) { renderReader(); } }, mode: () => L.mode, where: () => (L.work ? { wid: L.wid, from: L.from } : null),  show, search, lexSuggest, lexOpen, openWork, stats, coll: () => L.coll, available: HAS };
init();
})();
