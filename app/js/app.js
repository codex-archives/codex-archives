/* Codex Archives — phase 1 : Nouveau Testament */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const el = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); Object.assign(e, attrs); if (html) e.innerHTML = html; return e; };

// ================================================================== données
const cache = new Map();
function load(path) {
  if (!cache.has(path)) cache.set(path, fetch('data/' + path).then(r => { if (!r.ok) throw new Error(path); return r.json(); }));
  return cache.get(path);
}
const EDITIONS = [
  ['OGNT', 'Texte de base OGNT (proche NA28)'], ['SBL', 'SBLGNT (2010)'], ['SR', 'Restauration statistique (CNTR)'],
  ['WH', 'Westcott-Hort (1881)'], ['RP', 'Robinson-Pierpont (byzantin)'], ['ST', 'Stephanus (1550)'], ['KJTR', 'Texte reçu de la King James'],
];
const TRANSLATIONS = [
  ['LSG', 'Segond 1910', 'fr'], ['DBY', 'Darby', 'fr'], ['CRA', 'Crampon 1923', 'fr'], ['MAR', 'Martin 1744', 'fr'],
  ['SYN', 'Synodale 1921', 'fr'], ['STA', 'Stapfer 1889', 'fr'], ['OLT', 'Oltramare 1874', 'fr'],
  ['KJV', 'King James (1611/1769)', 'en'], ['ASV', 'American Standard (1901)', 'en'], ['BSB', 'Berean — alignée mot à mot, notes', 'en'],
  ['WEB', 'World English Bible — notes', 'en'], ['VUL', 'Vulgate clémentine', 'la'],
];
const edName = id => (EDITIONS.find(e => e[0] === id) || [id, id])[1];
const trName = id => (TRANSLATIONS.find(e => e[0] === id) || [id, id])[1];
let BOOKS = [], LEMMAS = {}, FORMS = {};
const bookByNum = n => BOOKS.find(b => b.n === +n);

/** texte d'une traduction pour un livre : {c:{v:texte}} */
async function trBook(code, b) {
  if (code !== 'BSB') return load(`tr/${code}/${b}.json`);
  const key = `bsbtxt/${b}`;
  if (!cache.has(key)) cache.set(key, load(`align/BSB/${b}.json`).then(al => {
    const out = {};
    for (const c in al) { out[c] = {}; for (const v in al[c]) out[c][v] = al[c][v].map(x => cleanEn(x[1])).filter(Boolean).join(' ').replace(/\s+([,.;:!?])/g, '$1'); }
    return out;
  }));
  return cache.get(key);
}
function cleanEn(s) {
  return (s || '').split(/\s+/).filter(t => t !== '-' && t !== 'vvv' && t !== '—').join(' ').replace(/[[\]{}]/g, '').trim();
}

/** mots d'un verset pour une édition : [{g, tr, m, lemma, en, pre, post, i}] */
async function edVerseWords(ed, b, c) {
  if (ed === 'OGNT') {
    const d = await load(`ognt/${b}.json`);
    const ch = d[c] || {}; const out = {};
    for (const v in ch) out[v] = ch[v].map((w, i) => ({ g: w[0], tr: w[1], m: w[2], lemma: w[3], en: cleanEn(w[4]), pre: w[5], post: w[6], i }));
    return out;
  }
  if (ed === 'VULG') {
    const key = `vulg/${b}/${c}`;
    if (!cache.has(key)) cache.set(key, (async () => {
      const [d, og, lex] = await Promise.all([load(`ed/VULG/${b}.json`), load(`ognt/${b}.json`), load('ntx/latlex.json')]);
      const ch = d[c] || {}, oc = og[c] || {}, out = {};
      for (const v in ch) out[v] = ch[v].map((t, i) => {
        const gw = t[3] >= 0 ? (oc[v] || [])[t[3]] : null; const lx = lex[t[1]] || ['', '', ''];
        return { g: t[0], tr: '', m: t[2], lemma: t[1], lat: true, gi: t[3], glem: gw ? gw[3] : lx[2], fr: gw ? (lemmaInfo(gw[3])[0] || lx[0]) : lx[0], en: gw ? cleanEn(gw[4]) : lx[1], pre: '', post: (t[4] || ' ').trim(), i };
      });
      return out;
    })());
    return cache.get(key);
  }
  const d = await load(`ed/${ed}/${b}.json`);
  const ch = d[c] || {}; const out = {};
  for (const v in ch) out[v] = tokenize(ch[v]);
  return out;
}
function tokenize(text) {
  return (text || '').split(/\s+/).filter(Boolean).map((tok, i) => {
    const m = tok.match(/^([^\p{L}]*)(.*?)([^\p{L}]*)$/u);
    const g = m[2]; const f = FORMS[Greek.bare(g)] || [];
    return { g, pre: m[1], post: m[3], tr: Greek.translit(g), lemma: f[0] || '', m: f[1] || '', en: cleanEn(f[2] || ''), i };
  });
}
const lemmaInfo = l => LEMMAS[l] || ['', '', 0, 0, 0];
function gloss(w, lang) {
  if (w.lat) return (lang === 'en' ? w.en : w.fr) || '';
  if (lang === 'en') return (w.en || lemmaInfo(w.lemma)[1] || '').replace(/[,.;:·!?]+$/, '');
  return lemmaInfo(w.lemma)[0] || '';
}

// ================================================================== références
function normName(s) { return Greek.plain(s).replace(/[^a-z0-9]/g, ''); }
function parseRef(q) {
  q = (q || '').trim(); if (!q) return null;
  const m = q.match(/^\s*([1-3]?\s*[^\d\s:.,]+(?:\s+[^\d\s:.,]+)?)\s*(\d+)?(?:\s*[:.,\s]\s*(\d+))?(?:\s*[-–]\s*(\d+))?\s*$/u);
  if (!m) return null;
  const name = normName(m[1]);
  if (!name) return null;
  let best = null;
  for (const b of BOOKS) {
    const cands = [b.ab, b.fr, b.en].concat(b.alt || []).map(normName);
    if (cands.includes(name)) { best = b; break; }
    if (!best && cands.some(c => c.startsWith(name) && name.length >= 2)) best = b;
  }
  if (!best) return null;
  const c = Math.min(+(m[2] || 1), best.ch.length);
  return { b: best.n, c, v: m[3] ? +m[3] : null, v2: m[4] ? +m[4] : null };
}
const refLabel = (b, c, v) => `${bookByNum(b).ab} ${c}${v ? ':' + v : ''}`;
const vkey = (b, c, v) => String(b).padStart(2, '0') + String(c).padStart(3, '0') + String(v).padStart(3, '0');
const unkey = k => ({ b: +k.slice(0, 2), c: +k.slice(2, 5), v: +k.slice(5) });

// ================================================================== état
const S = {
  view: 'read', b: 43, c: 1, ed: 'OGNT', trc: 'LSG', mode: 'inter', gl: 'fr',
  translit: true, morph: true, vtr: true, theme: 'light',
};
function saveState() { try { localStorage.setItem('ta-state', JSON.stringify(S)); } catch (e) { /* stockage indisponible */ } }
function loadState() { try { Object.assign(S, window.Valide.state(JSON.parse(localStorage.getItem('ta-state') || '{}'), S)); } catch (e) { /* rien */ } }

// ================================================================== vues
const VIEW_TITLES = { news: 'Actualités bible et archéologie', home: 'Accueil', read: 'Nouveau Testament', variants: 'Variantes du Nouveau Testament', mss: 'Manuscrits du Nouveau Testament',
  search: 'Recherche', lib: 'Bibliothèque', lex: 'Lexique', timeline: 'Frise chronologique', map: 'Carte du monde antique', think: 'Expérience de pensée', about: 'Sources et licences',
  settings: 'Paramètres', themes: 'Thèmes', notes: 'Notes', board: 'Tableau', private: 'Bibliothèque privée', canon: 'Formation du Nouveau Testament', fathers: 'Encyclopédie Patristique' };
// ------------------------------------------------------------ historique de navigation (page précédente / suivante)
const NAV = { stack: [], idx: -1, lock: false, t: null };
function navSnap() {
  const lib = window.LibUI && window.LibUI.where ? window.LibUI.where() : null;
  return { view: S.view, b: S.b, c: S.c, V: { b: V.b, c: V.c, v: V.v }, coll: window.LibUI && window.LibUI.coll ? window.LibUI.coll() : '', lib, corpus: $('#s-corpus') ? $('#s-corpus').value : 'nt', ms: S.view === 'mss' ? (window._curMs || null) : null };
}
function navPush() {
  if (NAV.lock) return;
  clearTimeout(NAV.t);
  NAV.t = setTimeout(() => {
    const s = navSnap(), cur = NAV.stack[NAV.idx];
    if (cur && JSON.stringify(cur) === JSON.stringify(s)) return;
    NAV.stack = NAV.stack.slice(0, NAV.idx + 1); NAV.stack.push(s);
    if (NAV.stack.length > 300) NAV.stack.shift();
    NAV.idx = NAV.stack.length - 1;
    document.dispatchEvent(new CustomEvent('nav-change'));
  }, 120);
}
async function navGo(d) {
  const i = NAV.idx + d; if (i < 0 || i >= NAV.stack.length) return;
  NAV.idx = i; const s = NAV.stack[i]; NAV.lock = true;
  try {
    if (s.view === 'read') { S.b = s.b; S.c = s.c; showView('read'); await renderReader(); }
    else if (s.view === 'variants') { Object.assign(V, s.V); showView('variants'); }
    else if (s.view === 'lib' && s.lib && s.lib.wid && window.LibUI) { showView('lib', { coll: s.coll }); await window.LibUI.openWork(s.lib.wid, s.lib.from); }
    else if (s.view === 'search') showView('search', { corpus: s.corpus });
    else if (s.view === 'mss' && s.ms) { showView('mss'); openMs(s.ms); }
    else showView(s.view, { coll: s.coll });
  } finally { setTimeout(() => { NAV.lock = false; }, 200); document.dispatchEvent(new CustomEvent('nav-change')); }
}
function showView(v, opt = {}) {
  S.view = v; saveState(); navPush();
  if (v === 'search' && opt.corpus) { const sc = $('#s-corpus'); sc.value = opt.corpus; sc.dispatchEvent(new Event('change')); }
  const corpusNow = $('#s-corpus').value === 'nt' ? 'nt' : 'lib';
  const coll = opt.coll !== undefined ? opt.coll : (window.LibUI && window.LibUI.coll ? window.LibUI.coll() : '');
  $$('#tabs button, .side-foot button[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v
    && (v !== 'search' || b.dataset.corpus === corpusNow) && (v !== 'lib' || (b.dataset.coll || '') === (coll || ''))));
  $$('.view').forEach(s => s.classList.toggle('on', s.id === 'view-' + v));
  let title = VIEW_TITLES[v] || '';
  if (v === 'search') title = corpusNow === 'nt' ? 'Recherche dans le Nouveau Testament' : 'Recherche dans la bibliothèque';
  if (v === 'lib' && coll === 'councils') title = 'Conciles';
  $('#top-title').innerHTML = esc(title);
  document.body.classList.toggle('full-view', ['timeline', 'map', 'think', 'board', 'notes', 'private', 'canon', 'fathers'].includes(v));
  document.dispatchEvent(new CustomEvent('view', { detail: v }));
  if (v === 'home') renderHome();
  if (v === 'mss') renderMss();
  if (v === 'variants') renderCollation();
  if (v === 'about') renderAbout();
  if (v === 'lib' && window.LibUI) window.LibUI.show(opt.coll);
  if (v === 'timeline' && window.Explore) window.Explore.timeline();
  if (v === 'map' && window.Explore) window.Explore.map();
  if (v === 'think' && window.Think) window.Think.show();
  window.scrollTo(0, 0);
}
// ================================================================== ACCUEIL
const FEATURES = [
  { v: 'read', ico: 'book-open', t: 'Nouveau Testament', d: 'Le texte grec en interlinéaire, en parallèle ou seul, avec 7 éditions grecques et 10 traductions françaises et anglaises.', big: true },
  { v: 'lib', ico: 'library-big', t: 'Bibliothèque', d: 'Des centaines d’auteurs grecs et latins, lisibles en texte original, en parallèle et en interlinéaire.', big: true, stat: 'lib' },
  { v: 'mss', ico: 'scroll-text', t: 'Manuscrits', d: 'Papyrus et onciales du Nouveau Testament : date, lieu de conservation, images en ligne et texte transcrit.' },
  { v: 'variants', ico: 'git-compare-arrows', t: 'Variantes', d: 'Collation mot à mot des éditions et des manuscrits, apparat du SBLGNT et apparats des éditions.' },
  { v: 'search', corpus: 'nt', ico: 'search', t: 'Recherche dans le NT', d: 'Formes, lemmes, expressions exactes, mots proches les uns des autres, texte des traductions — avec graphiques.' },
  { v: 'lex', ico: 'languages', t: 'Lexique', d: 'Bailly, LSJ, Lewis & Short, et l’usage de chaque mot dans le NT et dans toute la bibliothèque.' },
  { v: 'lib', coll: 'councils', ico: 'landmark', t: 'Conciles', d: 'Symboles de foi, canons et lettres synodales des premiers conciles, texte original et traductions.' },
  { v: 'timeline', ico: 'calendar-range', t: 'Frise chronologique', d: 'Manuscrits, auteurs grecs et latins et grands repères historiques sur une même frise interactive.' },
  { v: 'map', ico: 'map', t: 'Carte', d: 'La Méditerranée antique : d’où viennent les auteurs, où sont conservés les manuscrits.' },
  { v: 'think', ico: 'brain', t: 'Expérience de pensée', d: 'Les grandes notions de la philosophie et de la théologie (Platon, Aristote, la Trinité, les christologies, l’atomisme…) en schémas 2D et 3D.' },
  { v: 'canon', ico: 'layers', t: 'Formation du NT', d: 'Rédaction des livres, premiers manuscrits et listes canoniques de Marcion au concile de Trente, en tableau, en courbes et en 3D.' },
  { v: 'fathers', ico: 'church', t: 'Encyclopédie Patristique', d: 'Plus de 370 auteurs chrétiens anciens en traduction anglaise, et leurs commentaires verset par verset dans la lecture du NT.' },
  { v: 'notes', ico: 'notebook-pen', t: 'Notes', d: 'Un traitement de texte pour tes études : carnets, étiquettes, versets insérés et liés, export Word.' },
  { v: 'board', ico: 'presentation', t: 'Tableau', d: 'Un tableau blanc pour tes cours : formes, flèches, post-it, dessin, et une scène 3D.' },
  { v: 'private', ico: 'folder-lock', t: 'Bibliothèque privée', d: 'Tes PDF, fichiers Word et EPUB, consultables et cherchables, avec les références bibliques liées.' },
];
async function renderHome() {
  const box = $('#home'); if (box.dataset.done) return; box.dataset.done = '1';
  const bk = bookByNum(S.b);
  const card = f => `<button class="feat ${f.big ? 'big' : ''}" data-v="${f.v}" ${f.corpus ? `data-corpus="${f.corpus}"` : ''} ${f.coll ? `data-coll="${f.coll}"` : ''}>
      <span class="feat-ico">${icon(f.ico, f.big ? 30 : 24)}</span><span class="feat-t">${esc(f.t)}</span><span class="feat-d">${esc(f.d)}</span>
      ${f.stat ? `<span class="feat-stat" id="stat-${f.stat}"></span>` : ''}<span class="feat-go">${icon('arrow-right', 16)}</span></button>`;
  box.innerHTML = `
    <section class="hero">
      <div class="hero-txt"><h1 class="sr-only">Codex Archives</h1>
        <p>Le Nouveau Testament grec, ses manuscrits et ses variantes, et une bibliothèque d’auteurs grecs et latins — le tout sur ce PC.</p>
        <form class="hero-go" id="hero-go" autocomplete="off">${icon('search', 18)}<input id="hero-q" placeholder="Une référence (Jn 1:1), un mot grec (λόγος) ou un auteur (Platon)…" spellcheck="false"><button class="primary">Aller</button></form>
        <p class="hero-resume">Reprendre : <button class="linkish" id="hero-resume">${esc(bk ? bk.fr : '')} ${S.c}</button></p>
      </div>
      <div class="hero-art">${window.LOGO ? `<div class="logo-lock">${window.LOGO.fig}</div>` : ''}</div>
    </section>
    <section class="feats">${FEATURES.map(card).join('')}</section>
    <section class="home-sources"><h2>${icon('info', 18)} Sources</h2>
      <p class="muted">OpenGNT, MorphGNT/SBLGNT, CNTR (éditions critiques et transcriptions des manuscrits), STEP Bible (TAGNT), GLAUx, Perseus Digital Library, LASLA, Bailly 2020 (Gérard Gréco), LSJ, Lewis & Short, Wikipédia, NTVMR (Münster), CSNTM, traductions libres de droits.</p>
      <button class="ghost" id="home-about">Voir toutes les sources et licences</button></section>`;
  $$('.feat', box).forEach(b => b.onclick = () => showView(b.dataset.v, { corpus: b.dataset.corpus, coll: b.dataset.coll }));
  $('#hero-resume').onclick = () => { if (window.NTCover) window.NTCover.skip(); showView('read'); };
  $('#home-about').onclick = () => showView('about');
  $('#hero-go').onsubmit = e => {
    e.preventDefault(); const q = $('#hero-q').value.trim(); if (!q) return;
    const r = parseRef(q);
    if (r && goRef(r)) return;
    if (Greek.isGreek(q)) { showView('search', { corpus: 'nt' }); $('#q1').value = q; $('#q-type').value = 'lemma'; runSearch(); return; }
    showView('lib', { coll: '' }); const f = $('#lib-filter'); if (f) { f.value = q; f.dispatchEvent(new Event('input')); }
  };
  if (window.LibUI && window.LibUI.available) {
    try { const st = await window.LibUI.stats(); if (st) $('#stat-lib').textContent = `${st.authors} auteurs · ${st.works} œuvres · ${(st.tokens / 1e6).toFixed(1)} millions de mots`; } catch (e) { /* hors programme */ }
  }
}

// ================================================================== LECTURE
function fillSelect(sel, items, val) {
  sel.innerHTML = items.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
  if (val !== undefined) sel.value = val;
}
function syncReaderControls() {
  fillSelect($('#sel-book'), BOOKS.map(b => [b.n, b.fr]), S.b);
  fillSelect($('#sel-ch'), bookByNum(S.b).ch.map((_, i) => [i + 1, 'Chapitre ' + (i + 1)]), S.c);
  $('#sel-ed').value = S.ed; $('#sel-tr').value = S.trc;
  $$('#mode-seg button').forEach(x => x.classList.toggle('on', x.dataset.mode === S.mode));
  $$('#gloss-seg button').forEach(x => x.classList.toggle('on', x.dataset.gl === S.gl));
  $('#gloss-seg').classList.toggle('hidden', S.mode !== 'inter');
  $('#inter-opts').classList.toggle('hidden', S.mode !== 'inter');
  $('#opt-apcol').checked = !!S.apCol; $('#opt-translit').checked = S.translit; $('#opt-morph').checked = S.morph; $('#opt-vtr').checked = S.vtr;
}
let readToken = 0;
// ------------------------------------------------------------ données d'enrichissement (titres, paroles de Jésus, notes, renvois, Pères)
const optLoad = p => load(p).catch(() => ({}));
async function gzJson(path) {
  if (cache.has(path)) return cache.get(path);
  const p = fetch('data/' + path).then(async r => {
    if (!r.ok) return {};
    const ds = r.body.pipeThrough(new DecompressionStream('gzip'));
    return JSON.parse(await new Response(ds).text());
  }).catch(() => ({}));
  cache.set(path, p); return p;
}
const trLang = code => (TRANSLATIONS.find(t => t[0] === code) || [])[2] || 'fr';
const headLang = () => S.headLang && S.headLang !== 'auto' ? S.headLang : (trLang(S.trc) === 'en' ? 'en' : 'fr');
const STOP = new Set('le la les l de du des d un une et a à au aux en dans par pour sur que qui ne pas se sa son ses ce cette il elle ils elles est sont the a an of to and in on for that is was be by with as at it he his him they them their from not this'.split(' '));
const normW = s => Greek.plain(s).replace(/[^a-z0-9']/g, '');
const stemOf = w => w.length <= 4 ? w : w.slice(0, Math.max(4, Math.min(6, w.length - 2)));
const LEMFR = { 'γίνομαι': 'fai deven arriv nait becom came mad happen', 'ποιέω': 'fai fait mak made do did', 'λέγω': 'di parl dit say said spok tell', 'εἰμί': 'etai ser fut soi wer been', 'ἔχω': 'avoi poss tenu hav had', 'ἔρχομαι': 'ven vien all arriv com came went', 'λαμβάνω': 'pren recev took tak receiv', 'ὁράω': 'voi vu vit see saw seen', 'βλέπω': 'voi regard see look', 'ἀκούω': 'entend ecout hear heard', 'γινώσκω': 'conn sav know knew', 'οἶδα': 'sav conn know knew', 'πιστεύω': 'croi foi believ', 'ἀγαπάω': 'aim amou lov', 'πατήρ': 'per fathe', 'υἱός': 'fil son', 'θεός': 'die god', 'ἄνθρωπος': 'hom gens man men peopl', 'κύριος': 'seign maitr lord', 'λόγος': 'paro verb mot disc word', 'ἡμέρα': 'jour day', 'χείρ': 'main hand', 'ὀφθαλμός': 'oeil yeux eye', 'πνεῦμα': 'espri souff spirit', 'ψυχή': 'ame vie soul life', 'ζωή': 'vie life', 'φῶς': 'lum light', 'κόσμος': 'mond world', 'ἀλήθεια': 'veri truth', 'αὐτός': 'lui elle eux il ils him her them it his', 'ἐγώ': 'je moi me mon ma mes i my', 'σύ': 'tu toi te ton ta tes you your', 'ἡμεῖς': 'nous we us our', 'ὑμεῖς': 'vous you your' };
function glossStems(w) {
  const g = [gloss(w, 'fr'), gloss(w, 'en'), w.lat ? '' : lemmaInfo(w.lemma)[1], w.lat ? '' : (LEMFR[w.lemma] || '')].join(' ');
  return [...new Set(g.split(/[\s,;/()\[\]–-]+/).map(normW).filter(x => x.length > 2 && !STOP.has(x)).map(stemOf))];
}
const stemMatch = (stems, word) => { const n = normW(word); if (n.length < 3 || STOP.has(n)) return false; return stems.some(s => n.startsWith(s) || (n.length >= 4 && s.startsWith(n))); };
// étendue des paroles de Jésus dans une suite de mots (fractions du WEB, recalées sur la ponctuation qui ouvre un discours)
function redSpan(n, fr, isOpen) {
  if (!fr) return null;
  let [s, e] = fr; if (s <= 0.02 && e >= 0.98) return [0, n];
  let i0 = Math.round(s * n), i1 = Math.round(e * n);
  if (s > 0.02) { for (let d = 0; d <= Math.max(3, n * 0.25); d++) { if (isOpen(i0 - d)) { i0 = i0 - d; break; } if (isOpen(i0 + d)) { i0 = i0 + d; break; } } }
  if (e >= 0.98) i1 = n;
  return [Math.max(0, i0), Math.min(n, Math.max(i1, i0 + 1))];
}
// citations de l'AT : plages de mots (indices OGNT) -> plages de l'édition affichée, par appariement des formes
function otRanges(X, ws, v) {
  const rg = X.otq && X.otq[v]; if (!rg || S.otq === false || S.ed === 'VULG') return [];
  if (S.ed === 'OGNT') return rg;
  const og = X.og && X.og[v]; if (!og) return [];
  const wb = ws.map(w => Greek.bare(w.g)), out = [];
  for (const [a, z] of rg) {
    const Q = og.slice(a, z).map(w => Greek.bare(w[0])).filter(Boolean); if (!Q.length) continue;
    let best = -1, bs = 0;
    for (let p = 0; p < wb.length; p++) {
      if (wb[p] !== Q[0]) continue;
      let m = 0, j = p; for (const q of Q) { for (let d = 0; d < 3 && j + d < wb.length; d++) if (wb[j + d] === q) { m++; j = j + d + 1; break; } }
      if (m > bs) { bs = m; best = p; }
    }
    if (best < 0 || bs < Math.max(1, Math.ceil(Q.length * .6))) continue;
    let e = best, j = best; for (const q of Q) { for (let d = 0; d < 3 && j + d < wb.length; d++) if (wb[j + d] === q) { e = j + d; j = j + d + 1; break; } }
    out.push([best, e + 1]);
  }
  return out;
}
function wordsHtml(text, v, red, cls = 'tw') {
  const toks = (text || '').split(/(\s+)/);
  const ws = toks.filter(t => t.trim());
  const span = red ? redSpan(ws.length, red, i => i > 0 && i < ws.length && /[:«“"]$/.test(ws[i - 1]) || /^[«“"]/.test(ws[i] || '')) : null;
  let k = -1;
  return toks.map(t => { if (!t.trim()) return t; k++; const r = span && k >= span[0] && k < span[1]; return `<span class="${cls}${r ? ' wj' : ''}" data-v="${v}" data-k="${k}">${esc(t)}</span>`; }).join('');
}
// texte de l'Ancien Testament pour les renvois : dans la langue de la traduction choisie (Martin, Darby, Crampon ou Synodale ; Segond 1910 n'ayant pas d'AT libre ici, on prend Martin), sinon World English Bible
const OT_FR_SRC = { MAR: 'Martin 1744', DBY: 'Darby', CRA: 'Crampon 1923', SYN: 'Synodale 1921 (Psaumes)' };
async function otSource() {
  if (trLang(S.trc) === 'fr') { const k = OT_FR_SRC[S.trc] ? S.trc : 'MAR'; const [fr, web] = await Promise.all([optLoad(`ntx/otfr/${k}.json`), optLoad('ntx/ot_web.json')]); return [new Proxy(fr, { get: (o, p) => o[p] || web[p] }), OT_FR_SRC[k] + (OT_FR_SRC[S.trc] ? '' : ' (AT)')]; }
  return [await optLoad('ntx/ot_web.json'), 'World English Bible'];
}
async function readExtras(b, c) {
  const [head, wj, xref, patIdx, otqAll] = await Promise.all([optLoad(`ntx/head/${b}.json`), optLoad(`ntx/wj/${b}.json`), optLoad(`ntx/xref/${b}.json`), optLoad(`pat/${b}/index.json`), optLoad(`ntx/otq/${b}.json`)]);
  const otq = otqAll[c] || {}; let og = {};
  if (Object.keys(otq).length && S.ed !== 'OGNT' && S.ed !== 'VULG') { try { og = (await load(`ognt/${b}.json`))[c] || {}; } catch (e) { og = {}; } }
  const notes = ['BSB', 'WEB'].includes(S.trc) ? ((await optLoad(`ntx/notes/${S.trc}/${b}.json`))[c] || {}) : {};
  const pidx = patIdx[c] || {};
  // un commentaire couvrant v1-v2 compte pour chaque verset de l'intervalle : l'index ne connaît que le début, suffisant pour la pastille
  return { head: head[c] || {}, wj: wj[c] || {}, xref: xref[c] || {}, notes, pat: pidx, otq, og };
}
const READ_EDITIONS = () => [...EDITIONS, ['VULG', 'Vulgate latine (Jérôme, annotée)']];
async function renderReader(focusV) {
  syncReaderControls(); saveState();
  const tok = ++readToken;
  const [words, tr, X] = await Promise.all([edVerseWords(S.ed, S.b, S.c), trBook(S.trc, S.b), readExtras(S.b, S.c)]);
  const apc = ((await apparatus(S.b))[S.c]) || {};
  const align = (S.ed === 'OGNT' && S.trc === 'BSB') ? (await load(`align/BSB/${S.b}.json`))[S.c] || {} : null;
  if (tok !== readToken) return;
  const trc = tr[S.c] || {};
  const book = bookByNum(S.b);
  const R = $('#reader');
  const isLat = S.ed === 'VULG';
  const mode = S.apCol && (S.mode === 'greek' || S.mode === 'tr') ? 'par' : S.mode;
  R.className = 'reader mode-' + mode + (S.apCol ? ' ap-side' : '') + (S.translit ? '' : ' no-tr') + (S.morph ? '' : ' no-morph') + (S.red === false ? ' no-red' : '') + (S.naSigns === false ? ' no-nsg' : '') + (S.otq === false ? ' no-otq' : '') + (isLat ? ' lat-ed' : '');
  const verses = Object.keys(words).length ? Object.keys(words) : Object.keys(trc);
  verses.sort((a, b) => a - b);
  const head = `<h1 class="ch-title"><span>${esc(book.fr)} ${S.c}</span><small>${esc((READ_EDITIONS().find(e => e[0] === S.ed) || [])[1] || S.ed)} · ${esc(trName(S.trc))}</small></h1>`;
  const hl = headLang();
  const peri = v => {
    const h = X.head[v]; if (!h || S.heads === false) return '';
    const titles = (h[hl] || h.fr || h.en || []);
    return `<div class="peri">${titles.map((t, i) => `<h3${i ? ' class="sub"' : ''}>${esc(t)}</h3>`).join('')}${h.par && h.par.length ? `<div class="peri-par">${h.par.map(([l, r]) => r ? `<a href="#" data-ref="${r}">${esc(l)}</a>` : `<span>${esc(l)}</span>`).join(' ; ')}</div>` : ''}</div>`;
  };
  const gRed = (ws, v) => S.red === false ? null : redSpan(ws.length, X.wj[v], i => i > 0 && /[·:;,]/.test((ws[i - 1] || {}).post || '') || /^\p{Lu}/u.test((ws[i] || {}).g || '') && i > 0);
  const wordSpan = (w, v, red) => `<span class="w${red ? ' wj' : ''}" data-v="${v}" data-i="${w.i}" data-l="${esc(w.lemma)}">${esc(w.g)}</span>`;
  const nsg = (z, v) => !z ? '' : (z.match(/[^\d]\d?/gu) || []).map(g => `<sup class="nsg" data-v="${v}" data-k="${esc(g)}">${esc(g)}</sup>`).join('');
  const greekLine = (ws, v) => {
    const sp = gRed(ws, v), ot = otRanges(X, ws, v); let h = '';
    ws.forEach((w, k) => {
      const o = ot.find(r => k === r[0]); if (o) h += `<span class="otq${o[1] - o[0] >= 8 && o[0] > 2 ? ' otq-blk' : ''}" title="Citation de l’Ancien Testament">`;
      h += (k ? ' ' : '') + nsg(w.sa, v) + esc(w.pre) + wordSpan(w, v, sp && k >= sp[0] && k < sp[1]) + esc(w.post) + nsg(w.sb, v);
      if (ot.some(r => k === r[1] - 1)) h += '</span>';
    });
    return h;
  };
  let noteN = 0; const noteList = [];
  const fnMarks = v => (S.notes === false ? [] : (X.notes[v] || [])).map(t => { noteN++; const l = noteLetter(noteN); noteList.push([l, v, t]); return `<sup class="fn" data-fn="${l}" title="${esc(t)}">${l}</sup>`; }).join('');
  const trText = (v) => {
    if (align && align[v]) return align[v].map(([i, t]) => { const c = cleanEn(t); return c ? `<span class="aw tw" data-v="${v}" data-i="${i}">${esc(c)}</span>` : ''; }).filter(Boolean).join(' ') + fnMarks(v);
    return wordsHtml(trc[v] || '', v, S.red === false ? null : X.wj[v]) + fnMarks(v);
  };
  const marks = v => {
    let m = '';
    const ap = apc[v] || [];
    if (S.apMarks !== false && ap.some(apSignificant)) m += `<button class="vm vm-ap" data-v="${v}" data-tab="ap" title="Variantes : voir l’apparat critique">◆</button>`;
    const np = X.pat[v]; if (S.pat !== false && np) m += `<button class="vm vm-pat" data-v="${v}" data-tab="pat" title="${np} commentaire${np > 1 ? 's' : ''} des Pères">${icon('scroll', 12)}${np}</button>`;
    const nx = (X.xref[v] || []).length; if (S.xref !== false && nx) m += `<button class="vm vm-x" data-v="${v}" data-tab="x" title="${nx} renvoi${nx > 1 ? 's' : ''}">${icon('link', 12)}</button>`;
    return m;
  };
  const vn = v => `<span class="vtools"><button class="vn" data-v="${v}" title="Apparat, Pères, renvois, notes">${v}</button>${marks(v)}</span>`;
  const pronOf = w => w.lat ? '' : (S.phon && S.phon !== 'sbl' ? Greek.pron(w.g, S.phon) : w.tr);
  let html = head;
  if (mode === 'greek') {
    html += `<div class="prose ${isLat ? 'latin' : 'greek'}">` + verses.map(v => `${peri(v)}<span class="vref" id="v${v}">${vn(v)}</span> ${greekLine(words[v] || [], v)}`).join(' ') + '</div>';
  } else if (mode === 'tr') {
    html += '<div class="prose trans">' + verses.map(v => `${peri(v)}<span class="vref" id="v${v}">${vn(v)}</span> ${trText(v)}`).join(' ') + '</div>';
  } else if (mode === 'par') {
    html += '<div class="par">' + verses.map(v => `${peri(v)}<div class="par-row" id="v${v}" data-v="${v}"><div class="${isLat ? 'latin' : 'greek'}">${vn(v)} ${greekLine(words[v] || [], v)}</div><div class="trans"><span class="vnum">${v}</span> ${trText(v)}</div></div>`).join('') + '</div>';
  } else {
    html += '<div class="inter">' + verses.map(v => {
      const ws = words[v] || []; const sp = gRed(ws, v); const otr = otRanges(X, ws, v);
      const blocks = ws.map((w, k) => {
        const g = gloss(w, S.gl); const red = sp && k >= sp[0] && k < sp[1];
        const mc = w.lat ? Greek.latMorphShort(w.m) : w.m, mt = w.lat ? Greek.latMorphFr(w.m) : Greek.morphFr(w.m);
        return `<span class="ib${red ? ' wj' : ''}${otr.some(r => k >= r[0] && k < r[1]) ? ' otq' : ''}" data-v="${v}" data-i="${w.i}" data-l="${esc(w.lemma)}">` +
          `<span class="ig${w.lat ? ' latin' : ''}">${nsg(w.sa, v)}${esc(w.pre)}<span class="w" data-v="${v}" data-i="${w.i}" data-l="${esc(w.lemma)}">${esc(w.g)}</span>${esc(w.post)}${nsg(w.sb, v)}</span>` +
          `<span class="isense${g ? '' : ' empty'}">${esc(g || '—')}</span>` +
          `<span class="itr">${esc(pronOf(w))}</span>` +
          `<span class="im" title="${esc(mt)}">${esc(mc)}</span></span>`;
      }).join('');
      return `${peri(v)}<div class="iverse" id="v${v}" data-v="${v}">${vn(v)}<div class="iwords">${blocks}</div>` +
        (S.vtr ? `<div class="ivtr"><span class="trlabel">${esc(S.trc)}</span> ${trText(v)}</div>` : '') + '</div>';
    }).join('') + '</div>';
  }
  if (noteList.length) html += `<div class="footnotes"><h4>Notes de bas de page (${esc(trName(S.trc))})</h4>${noteList.map(([l, v, t]) => `<p><sup>${l}</sup> <a href="#" data-goto-v="${v}">${S.c}:${v}</a> ${esc(t)}</p>`).join('')}</div>`;
  html += `<div class="ch-nav"><button class="ghost" data-go="prev">‹ Chapitre précédent</button><button class="ghost" data-go="next">Chapitre suivant ›</button></div>`;
  R.innerHTML = html; R.dataset.stamp = ++stampN; alnCache.clear();
  if (S.apCol) fillApSide(R, apc);
  $$('.ch-nav button', R).forEach(b => b.onclick = () => stepChapter(b.dataset.go === 'next' ? 1 : -1));
  $$('.peri-par a', R).forEach(a => a.onclick = e => { e.preventDefault(); const [b, c, v] = a.dataset.ref.split('.').map(Number); goRef({ b, c, v }); });
  $$('[data-goto-v]', R).forEach(a => a.onclick = e => { e.preventDefault(); focusVerse(a.dataset.gotoV); });
  if (focusV) requestAnimationFrame(() => focusVerse(focusV));
  else $('.reader-wrap').scrollTop = 0;
  if (S.view === 'read') navPush();
}
// apparat critique affiché à côté du texte (colonne de droite), chargé verset par verset à l'approche de l'écran
function fillApSide(R, apc) {
  const rows = $$('.par-row, .iverse', R); const tok = readToken;
  const io = new IntersectionObserver(async es => {
    for (const en of es) {
      if (!en.isIntersecting) continue; io.unobserve(en.target); const v = en.target.dataset.v;
      const col = $('.ap-col', en.target); if (!col) continue;
      if (!(apc[v] || []).some(apSignificant)) { col.innerHTML = '<span class="muted">Pas de variante notable.</span>'; continue; }
      const html = await apparatusTabs(S.b, S.c, +v); if (tok !== readToken) return; col.innerHTML = html;
      $$('.ap-tabs button', col).forEach(x => x.onclick = () => { S.apTab = x.dataset.t; saveState(); $$('.ap-tabs button', col).forEach(y => y.classList.toggle('on', y === x)); $$('.ap-pane', col).forEach(p => p.classList.toggle('hidden', p.dataset.t !== x.dataset.t)); });
    }
  }, { root: $('.reader-wrap'), rootMargin: '300px' });
  rows.forEach(r => { const a = document.createElement('aside'); a.className = 'ap-col'; a.innerHTML = '<span class="muted">…</span>'; r.appendChild(a); io.observe(r); });
}
const noteLetter = n => { let s = ''; n--; do { s = String.fromCharCode(97 + n % 26) + s; n = Math.floor(n / 26) - 1; } while (n >= 0); return s; };
function focusVerse(v) {
  const R = $('#reader'); const t = $('#v' + v, R); if (!t) return;
  $$('.vfocus', R).forEach(x => x.classList.remove('vfocus'));
  t.scrollIntoView({ block: 'center' }); t.classList.add('vfocus', 'flash'); setTimeout(() => t.classList.remove('flash'), 2200);
}
// survol : relie les mots grecs/latins et la traduction. Alignement exact pour la BSB ; ailleurs, alignement calculé une fois par verset :
// ancres (sens du lemme retrouvé dans la traduction, dans l’ordre) puis remplissage proportionnel des intervalles, de sorte que CHAQUE mot soit encadré.
let stampN = 0, hlList = [];
const alnCache = new Map(); // verset -> { stamp, g2t, t2g, tws, gEls }
function clearHl() { for (let i = 0; i < hlList.length; i++) hlList[i].classList.remove('hl-link'); hlList = []; }
function setHl(el) { if (el && !el.classList.contains('hl-link')) { el.classList.add('hl-link'); hlList.push(el); } }
const FN_G = /^(T-|CONJ|PREP|PRT|COND|INJ|P-|D-|R-|C-|K-|I-|X-|Q-|S-|F-)/, FN_L = /^(ADP|CCONJ|SCONJ|DET|PRON|PART|AUX)/;
const isFnW = w => w && w.m ? (w.lat ? FN_L.test(w.m) : FN_G.test(w.m)) : false;
const FN_T = new Set((Array.from(STOP).join(' ') + ' avec chez sans sous vers entre comme mais ou où donc car ni si dont lui leur leurs nous vous je tu me te moi toi y ceci cela ça ont été sont fut soit ait aux par sur dans pour with from into upon but or so if was were are been had has have will shall would i you we us them my your our its who whom whose which what then there when while').split(' '));
const W_ = x => new Set(x.split(' '));
const CAT_T = { P: W_('de du des à a au aux en dans par pour sur sous avec chez sans vers entre contre devant après apres jusque of to in on by for with from into upon at'), A: W_('le la les l un une the an'), C: W_('et mais ou car donc ni que si and but or nor if that'), R: W_('il elle ils elles lui leur leurs eux nous vous je tu me te moi toi se ce cela ceci qui dont où he she it they him her them his their we you i us my your our who which what this these those whom whose') };
const catT = t => { const n = normW(t); for (const k in CAT_T) if (CAT_T[k].has(n)) return k; return null; };
const catG = w => { const m = w && w.m || ''; if (w && w.lat) return /^ADP/.test(m) ? 'P' : /^(CCONJ|SCONJ)/.test(m) ? 'C' : /^(PRON|DET)/.test(m) ? 'R' : null; return /^T-/.test(m) ? 'A' : /^(CONJ|COND)/.test(m) ? 'C' : /^PREP/.test(m) ? 'P' : /^[PDRCKIXQSF]-/.test(m) ? 'R' : null; };
const isFnT = t => { const n = normW(t); return n.length < 3 || FN_T.has(n); };
// associe deux groupes de mots d'un même type : 1↔1 si même nombre, sinon par blocs seulement si l'écart reste raisonnable
function pairGroup(G, T, g2t, t2g) {
  if (!G.length || !T.length) return;
  const lo = Math.min(G.length, T.length), hi = Math.max(G.length, T.length);
  if (hi > lo * 2) return;
  G.forEach((gi, p) => { const a = Math.floor(p * T.length / G.length), b = Math.max(a + 1, Math.ceil((p + 1) * T.length / G.length)); for (let q = a; q < b && q < T.length; q++) { g2t[gi].push(T[q]); t2g[T[q]].push(gi); } });
}
function computeAlign(ws, tws) {
  const k = ws.length, m = tws.length, g2t = Array.from({ length: k }, () => []), t2g = Array.from({ length: m }, () => []);
  if (!k || !m) return { g2t, t2g };
  const used = new Array(m).fill(false), anchor = new Array(k).fill(-1);
  const toks = tws.map(x => x.textContent);
  let last = -1;
  for (let i = 0; i < k; i++) {
    const st = ws[i]._st || (ws[i]._st = glossStems(ws[i])); if (!st.length) continue;
    const exp = (i + .5) * m / k; let best = -1, bd = 1e9;
    for (let j = 0; j < m; j++) { if (used[j] || !stemMatch(st, toks[j])) continue; const d = Math.abs(j - exp) + (j > last ? 0 : m * .6); if (d < bd) { bd = d; best = j; } }
    if (best >= 0) { anchor[i] = best; used[best] = true; if (best > last) last = best; }
  }
  // on ne garde que les ancres croissantes (plus longue sous-suite croissante approchée)
  const keep = []; let lastJ = -1;
  for (let i = 0; i < k; i++) if (anchor[i] >= 0) { if (anchor[i] > lastJ) { keep.push(i); lastJ = anchor[i]; } else anchor[i] = -1; }
  const gAnch = [-1, ...keep, k], tOf = i => i < 0 ? -1 : i >= k ? m : anchor[i];
  for (let a = 0; a < gAnch.length - 1; a++) {
    const g0 = gAnch[a], g1 = gAnch[a + 1], t0 = tOf(g0), t1 = tOf(g1);
    if (g0 >= 0) { g2t[g0].push(t0); t2g[t0].push(g0); }
    const gs = [], ts = []; for (let i = g0 + 1; i < g1; i++) gs.push(i); for (let j = t0 + 1; j < t1; j++) if (!used[j]) ts.push(j);
    if (!gs.length || !ts.length) continue;   // rien en face : on n'encadre pas au hasard
    // contenu ↔ contenu, mots-outils ↔ mots-outils : un article n'est plus relié à un nom
    const gC = gs.filter(i => !isFnW(ws[i])), gF = gs.filter(i => isFnW(ws[i]));
    const tC = ts.filter(j => !isFnT(toks[j]));
    pairGroup(gC, tC, g2t, t2g);
    for (const cat of ['P', 'A', 'C', 'R']) pairGroup(gF.filter(i => catG(ws[i]) === cat), ts.filter(j => catT(toks[j]) === cat), g2t, t2g);
  }
  return { g2t, t2g };
}
async function verseAlign(v) {
  const R = $('#reader'); const stamp = R.dataset.stamp; const hit = alnCache.get(v);
  if (hit && hit.stamp === stamp) return hit;
  const words = await edVerseWords(S.ed, S.b, S.c); const ws = words[v] || [];
  const tws = $$(`.tw[data-v="${v}"]:not(.aw)`, R);
  const A = computeAlign(ws, tws); const gEls = ws.map(w => $$(`.w[data-v="${v}"][data-i="${w.i}"], .ib[data-v="${v}"][data-i="${w.i}"]`, R));
  const out = { stamp, ws, tws, gEls, ...A, idx: new Map(ws.map((w, i) => [String(w.i), i])) }; alnCache.set(v, out); return out;
}
let hoverRaf = 0, lastHover = null;
document.addEventListener('mouseover', e => {
  if (S.hoverLink === false) return;
  const R = $('#reader'); if (!R || !R.contains(e.target)) return;
  const g = e.target.closest('#reader .w, #reader .ib'), t = e.target.closest('#reader .tw');
  const el = g || t; if (!el) return;
  if (el === lastHover) return; lastHover = el;
  cancelAnimationFrame(hoverRaf);
  hoverRaf = requestAnimationFrame(async () => {
    clearHl(); const v = el.dataset.v; if (v == null) return;
    if (t && t.classList.contains('aw')) { setHl(t); $$(`.w[data-v="${v}"][data-i="${t.dataset.i}"], .ib[data-v="${v}"][data-i="${t.dataset.i}"]`, R).forEach(setHl); return; }
    if (g) {
      setHl(g);
      const aws = $$(`.aw[data-v="${v}"][data-i="${g.dataset.i}"]`, R); if (aws.length) { aws.forEach(setHl); return; }
      const A = await verseAlign(v); if (lastHover !== el) return; const gi = A.idx.get(g.dataset.i); if (gi == null) return;
      A.g2t[gi].forEach(j => setHl(A.tws[j]));
    } else {
      setHl(t); const A = await verseAlign(v); if (lastHover !== el) return; const j = A.tws.indexOf(t); if (j < 0) return;
      A.t2g[j].forEach(gi => { A.gEls[gi].forEach(setHl); A.g2t[gi].forEach(jj => setHl(A.tws[jj])); });
    }
  });
});
document.addEventListener('mouseout', e => { const R = $('#reader'); if (R && R.contains(e.target) && !R.contains(e.relatedTarget)) { lastHover = null; clearHl(); } });
// ------------------------------------------------------------ panneau du verset : apparat, Pères, renvois, notes
const OT_FR = { GEN: 'Gn', EXO: 'Ex', LEV: 'Lv', NUM: 'Nb', DEU: 'Dt', JOS: 'Jos', JDG: 'Jg', RUT: 'Rt', '1SA': '1 S', '2SA': '2 S', '1KI': '1 R', '2KI': '2 R', '1CH': '1 Ch', '2CH': '2 Ch', EZR: 'Esd', NEH: 'Né', EST: 'Est', JOB: 'Jb', PSA: 'Ps', PRO: 'Pr', ECC: 'Qo', SNG: 'Ct', ISA: 'Es', JER: 'Jr', LAM: 'Lm', EZK: 'Ez', DAN: 'Dn', HOS: 'Os', JOL: 'Jl', AMO: 'Am', OBA: 'Ab', JON: 'Jon', MIC: 'Mi', NAM: 'Na', HAB: 'Ha', ZEP: 'So', HAG: 'Ag', ZEC: 'Za', MAL: 'Ml' };
async function openVersePanel(v, tab = 'ap') {
  const b = S.b, c = S.c;
  const P = $('#word-panel'), B = $('#wp-body'); P.dataset.kind = 'verse';
  P.classList.remove('hidden'); document.body.classList.add('panel-open');
  const [X, pat] = await Promise.all([readExtras(b, c), gzJson(`pat/${b}/${c}.json.gz`)]);
  const pats = [];
  for (const sv in pat) for (const e of pat[sv]) if (+sv <= +v && +v <= (e[2] || +sv)) pats.push([+sv, e]);
  const xr = X.xref[v] || [], nt = X.notes[v] || [];
  const tabs = [['ap', 'Apparat critique', ''], ['pat', 'Pères', pats.length], ['x', 'Renvois', xr.length], ['n', 'Notes', nt.length]];
  B.innerHTML = `<div class="vp-headrow"><div class="wp-form vp-title">${esc(refLabel(b, c, v))}</div><button class="ghost small-btn" id="vp-note">${icon('notebook-pen', 14)} Note sur ce verset</button></div>
    <div class="seg small vp-tabs">${tabs.map(([k, l, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${esc(l)}${n ? ` <span class="ap-n">${n}</span>` : ''}</button>`).join('')}</div>
    <div id="vp-body" class="vp-body"></div>`;
  const show = async t => {
    $$('.vp-tabs button', B).forEach(x => x.classList.toggle('on', x.dataset.t === t));
    const box = $('#vp-body');
    if (t === 'ap') {
      window.Loader.show(box, '', 'sm');
      box.innerHTML = await apparatusTabs(b, c, +v) + `<p class="vp-more"><a href="#" id="vp-coll">Comparer les manuscrits mot à mot ›</a></p>`;
      $$('.ap-tabs button', box).forEach(x => x.onclick = () => { S.apTab = x.dataset.t; saveState(); $$('.ap-tabs button', box).forEach(y => y.classList.toggle('on', y === x)); $$('.ap-pane', box).forEach(p => p.classList.toggle('hidden', p.dataset.t !== x.dataset.t)); });
      $('#vp-coll').onclick = e => { e.preventDefault(); closePanel(); Object.assign(V, { b, c, v: +v }); showView('variants'); };
    } else if (t === 'pat') {
      const fathers = [...new Set(pats.map(p => p[1][0]))];
      box.innerHTML = pats.length ? `<div class="pat-filter"><select id="pat-f"><option value="">Tous les Pères (${fathers.length})</option>${fathers.map(f => `<option>${esc(f)}</option>`).join('')}</select></div><div id="pat-list"></div><p class="ap-note">Textes anglais du domaine public (ANF, NPNF, Catena Aurea…) rassemblés par Historical Christian Faith.</p>` : '<p class="muted">Pas de commentaire des Pères pour ce verset.</p>';
      const draw = () => {
        const f = $('#pat-f') ? $('#pat-f').value : '';
        $('#pat-list').innerHTML = pats.filter(p => !f || p[1][0] === f).map(([sv, [fa, yr, v2, q, src, extra]]) => {
          const long = q.length > 900;
          return `<div class="pat-ent"><div class="pat-h"><b>${esc(fa)}</b>${extra ? ` <span class="muted">${esc(extra)}</span>` : ''}${yr ? ` <span class="pat-y">${yr < 0 ? -yr + ' av. J.-C.' : yr}</span>` : ''}<span class="pat-ref">${c}:${sv}${v2 && v2 !== sv ? '-' + v2 : ''}</span></div>${src ? `<div class="pat-src">${esc(src)}</div>` : ''}<div class="pat-q${long ? ' clip' : ''}">${esc(q).replace(/\n\n+/g, '</p><p>').replace(/^/, '<p>')}</p></div>${long ? '<button class="link pat-more">Lire la suite</button>' : ''}</div>`;
        }).join('');
        $$('.pat-more', box).forEach(x => x.onclick = () => { x.previousElementSibling.classList.remove('clip'); x.remove(); });
      };
      if (pats.length) { draw(); $('#pat-f').onchange = draw; }
    } else if (t === 'x') {
      if (!xr.length) { box.innerHTML = '<p class="muted">Pas de renvoi pour ce verset.</p>'; return; }
      const [ot, otLab] = xr.some(r => !/^\d/.test(r)) ? await otSource() : [{}, ''];
      const rows = await Promise.all(xr.map(async r => {
        const p = r.split('.');
        if (/^\d/.test(p[0])) { const [rb, rc, rv] = p.map(Number); const t = ((await trBook(S.trc, rb))[rc] || {})[rv] || ''; return `<li><a href="#" data-ref="${r}">${esc(refLabel(rb, rc, rv))}</a> <span>${esc(t)}</span></li>`; }
        return `<li><b>${esc((OT_FR[p[0]] || p[0]) + ' ' + p[1] + ':' + p[2])}</b> <span class="muted">${esc(ot[r] || '')}</span></li>`;
      }));
      box.innerHTML = `<ul class="xref-list">${rows.join('')}</ul><p class="ap-note">Renvois du <i>Treasury of Scripture Knowledge</i> (domaine public). Aperçu de l’Ancien Testament : ${esc(otLab)}.</p>`;
      $$('a[data-ref]', box).forEach(a => a.onclick = e => { e.preventDefault(); const [rb, rc, rv] = a.dataset.ref.split('.').map(Number); goRef({ b: rb, c: rc, v: rv }); });
    } else {
      box.innerHTML = nt.length ? `<ul class="xref-list">${nt.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="ap-note">Notes de la ${esc(trName(S.trc))}.</p>` : `<p class="muted">Pas de note de bas de page pour ce verset dans cette traduction. Les notes existent pour la Berean (BSB) et la World English Bible (WEB).</p>`;
    }
  };
  $$('.vp-tabs button', B).forEach(x => x.onclick = () => show(x.dataset.t));
  $('#vp-note').onclick = async () => {
    const t = ((await trBook(S.trc, b))[c] || {})[v] || '';
    closePanel();
    window.Notes && window.Notes.newFor(`Note — ${refLabel(b, c, v)}`, `<blockquote class="ed-verse"><sup>${v}</sup>${esc(t)} <a class="vref" data-ref="${b}.${c}.${v}" href="#">(${esc(refLabel(b, c, v))}, ${esc(S.trc)})</a></blockquote><p><br></p>`);
  };
  show(tab);
}
document.addEventListener('click', e => {
  const m = e.target.closest('#reader .vm, #reader .vn');
  if (!m) return;
  e.stopPropagation();
  openVersePanel(m.dataset.v, m.dataset.tab || 'ap');
}, true);
function stepChapter(d) {
  let i = BOOKS.findIndex(b => b.n === S.b), c = S.c + d;
  if (c < 1) { if (i === 0) return; i--; c = BOOKS[i].ch.length; }
  else if (c > BOOKS[i].ch.length) { if (i === BOOKS.length - 1) return; i++; c = 1; }
  S.b = BOOKS[i].n; S.c = c; renderReader();
}
function goRef(r, opts = {}) {
  if (window.NTCover) window.NTCover.skip();
  if (!r) return false;
  S.b = r.b; S.c = r.c; showView('read'); renderReader(r.v); return true;
}
// recherche de péricopes (titres) pour la barre « Aller à »
let periIndex = null;
async function pericopes() {
  if (periIndex) return periIndex;
  const out = [];
  await Promise.all(BOOKS.map(async bk => { const h = await optLoad(`ntx/head/${bk.n}.json`); for (const c in h) for (const v in h[c]) (h[c][v].fr || []).forEach((t, i) => out.push({ b: bk.n, c: +c, v: +v, fr: t, en: (h[c][v].en || [])[i] || '' })); }));
  out.sort((a, b) => vkey(a.b, a.c, a.v).localeCompare(vkey(b.b, b.c, b.v)));
  return (periIndex = out);
}

// clic sur un mot -> fiche + surlignage
document.addEventListener('click', async e => {
  const aw = e.target.closest('.aw');
  if (aw) { if (aw.classList.contains('on')) { clearSel(true); return; } selectWord(aw.dataset.v, aw.dataset.i, null, true); return; }
  const w = e.target.closest('#reader .w, #reader .ib');
  if (!w) {
    // un clic dans le vide du texte désélectionne
    if (e.target.closest('#reader') && !e.target.closest('a, button, input, select, .vm, .vn, .vtools, .fnm, .rf, .peri-t, .ref-chip') && $('#reader .sel')) clearSel(true);
    return;
  }
  if (w.classList.contains('sel')) { clearSel(true); return; }   // re-cliquer sur le mot sélectionné le désélectionne
  selectWord(w.dataset.v, w.dataset.i, w.dataset.l);
});
// retire la sélection (mot surligné, mots de même lemme) et ferme la fiche du mot
function clearSel(closeToo) {
  $$('#reader .sel, #reader .same-l, #reader .aw.on').forEach(x => x.classList.remove('sel', 'same-l', 'on'));
  if (closeToo && $('#word-panel').dataset.kind === 'word') closePanel();
}
async function selectWord(v, i, lemma, fromTr) {
  const R = $('#reader');
  $$('.sel, .same-l, .aw.on', R).forEach(x => x.classList.remove('sel', 'same-l', 'on'));
  $$(`.w[data-v="${v}"][data-i="${i}"], .ib[data-v="${v}"][data-i="${i}"]`, R).forEach(x => x.classList.add('sel'));
  $$(`.aw[data-v="${v}"][data-i="${i}"]`, R).forEach(x => x.classList.add('on'));
  const words = await edVerseWords(S.ed, S.b, S.c);
  const w = (words[v] || [])[+i];
  if (!w) return;
  if (w.lemma) $$(`.w[data-l="${CSS.escape(w.lemma)}"], .ib[data-l="${CSS.escape(w.lemma)}"]`, R).forEach(x => { if (!x.classList.contains('sel')) x.classList.add('same-l'); });
  openWordPanel(w, `${refLabel(S.b, S.c, v)}`);
}

// ================================================================== fiche du mot / dictionnaires
function shardOf(lemma) { const b = Greek.bare(lemma); return b ? b[0] : '_'; }
async function dictEntry(kind, lemma) {
  try { const d = await load(`dict/${kind}/${shardOf(lemma)}.json`); return d[lemma] || null; } catch (e) { return null; }
}
async function openWordPanel(w, where) {
  const P = $('#word-panel'), B = $('#wp-body'); P.dataset.kind = 'word';
  P.classList.remove('hidden'); document.body.classList.add('panel-open');
  if (w.lat) {
    B.innerHTML = `<div class="wp-form latin">${esc(w.g)}</div><div class="wp-tr">${where ? `<span class="muted">${esc(where)}</span>` : ''}</div>
      <dl class="wp-dl"><dt>Lemme</dt><dd class="latin">${esc(w.lemma || '—')}</dd><dt>Sens</dt><dd>${esc(w.fr || '—')}${w.en ? ` <span class="muted">(${esc(w.en)})</span>` : ''}</dd>
      <dt>Morphologie</dt><dd><code>${esc(Greek.latMorphShort(w.m) || '—')}</code><br>${esc(Greek.latMorphFr(w.m))}</dd>
      <dt>Mot grec traduit</dt><dd class="greek">${w.glem ? `<a href="#" id="wp-glem">${esc(w.glem)}</a>` : '—'}</dd></dl>
      <h4 class="wp-h">Lewis &amp; Short</h4><div class="dict-body" id="wp-dict">${window.Loader.html('', 'sm')}</div>
      <p class="ap-note">Vulgate de Jérôme annotée par le projet PROIEL (Oslo) et alignée mot à mot sur le grec ; les versets absents de PROIEL viennent de la Vulgate clémentine.</p>`;
    const gl = $('#wp-glem'); if (gl) gl.onclick = e => { e.preventDefault(); closePanel(); showView('lex'); openLemma(w.glem); };
    try {
      const rows = window.lib ? await window.lib.call('dict', { kind: 'ls', lemma: w.lemma }) : [];
      $('#wp-dict').innerHTML = rows && rows.length ? rows.map(r => r.html.join('<hr>')).join('<hr>') : '<p class="muted">Pas d’article Lewis &amp; Short pour ce lemme.</p>';
    } catch (e) { $('#wp-dict').innerHTML = '<p class="muted">Dictionnaire indisponible.</p>'; }
    return;
  }
  const li = lemmaInfo(w.lemma);
  B.innerHTML = `
    <div class="wp-form">${esc(w.g)}</div>
    <div class="wp-tr">${esc(w.tr)}${where ? ` · <span class="muted">${esc(where)}</span>` : ''}</div>
    <dl class="wp-dl">
      <dt>Lemme</dt><dd class="greek">${esc(w.lemma || '—')}</dd>
      <dt>Sens (français)</dt><dd>${esc(li[0] || '—')}</dd>
      <dt>Sens (anglais)</dt><dd>${esc(w.en || li[1] || '—')}</dd>
      <dt>Morphologie</dt><dd><code>${esc(w.m || '—')}</code><br>${esc(Greek.morphFr(w.m))}</dd>
      <dt>Fréquence</dt><dd>${li[4] ? li[4] + ' fois dans le NT' : '—'}</dd>
    </dl>
    <div class="wp-actions">
      ${w.lemma ? `<button class="ghost" data-act="search">Toutes les occurrences</button><button class="ghost" data-act="lex">Ouvrir au lexique</button>` : ''}
    </div>
    <div class="seg small wp-tabs"><button data-d="bailly" class="on">Bailly</button><button data-d="lsj">LSJ</button></div>
    <div class="dict-body" id="wp-dict"></div>`;
  $$('.wp-actions button', B).forEach(b => b.onclick = () => {
    closePanel();
    if (b.dataset.act === 'search') { $('#q1').value = w.lemma; $('#q-type').value = 'lemma'; showView('search'); runSearch(); }
    else { showView('lex'); openLemma(w.lemma); }
  });
  const showDict = async kind => {
    $$('.wp-tabs button', B).forEach(b => b.classList.toggle('on', b.dataset.d === kind));
    $('#wp-dict').innerHTML = await dictHtml(kind, w.lemma);
  };
  $$('.wp-tabs button', B).forEach(b => b.onclick = () => showDict(b.dataset.d));
  showDict('bailly');
}
async function dictHtml(kind, lemma) {
  if (!lemma) return '<p class="muted">Pas de lemme connu pour ce mot.</p>';
  const d = await dictEntry(kind, lemma);
  if (!d) return `<p class="muted">Pas d’article ${kind === 'lsj' ? 'LSJ' : 'Bailly'} pour ${esc(lemma)}.</p>`;
  if (kind === 'bailly') return window.BaillyView(lemma, d);
  return `<div class="dict lsj">${d}</div>`;
}
const closePanel = () => { $('#word-panel').classList.add('hidden'); document.body.classList.remove('panel-open'); };
$('#wp-close').onclick = closePanel;

// ================================================================== RECHERCHE
const corpusCache = new Map();
async function corpus(ed) {
  if (corpusCache.has(ed)) return corpusCache.get(ed);
  const p = (async () => {
    const toks = [];
    for (const bk of BOOKS) {
      const b = bk.n;
      if (ed === 'VULG') {
        const d = await load(`ed/VULG/${b}.json`);
        for (const c in d) for (const v in d[c]) d[c][v].forEach((w, i) => toks.push({ b, c: +c, v: +v, i, g: w[0], bare: Greek.bare(w[0]), lemma: w[1] }));
      } else if (ed === 'OGNT') {
        const d = await load(`ognt/${b}.json`);
        for (const c in d) for (const v in d[c]) d[c][v].forEach((w, i) => toks.push({ b, c: +c, v: +v, i, g: w[0], bare: Greek.bare(w[0]), lemma: w[3] }));
      } else {
        const d = await load(`ed/${ed}/${b}.json`);
        for (const c in d) for (const v in d[c]) tokenize(d[c][v]).forEach(w => toks.push({ b, c: +c, v: +v, i: w.i, g: w.g, bare: Greek.bare(w.g), lemma: w.lemma }));
      }
    }
    toks.forEach(t => { t.lbare = Greek.bare(t.lemma); });
    return toks;
  })();
  corpusCache.set(ed, p);
  return p;
}
function lemmaCandidates(q) {
  if (Greek.isGreek(q)) {
    const b = Greek.bare(q);
    const direct = Object.keys(LEMMAS).filter(l => Greek.bare(l) === b || l.split(/,\s*/).some(p => Greek.bare(p) === b));
    if (direct.length) return direct;
    const f = FORMS[b]; return f ? [f[0]] : [];
  }
  const p = Greek.plain(q).trim();
  if (!p) return [];
  const re = new RegExp('(^|[^a-z])' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)');
  return Object.keys(LEMMAS).filter(l => re.test(Greek.plain(LEMMAS[l][0])) || re.test(Greek.plain(LEMMAS[l][1])));
}
function termMatcher(q, type, exact, prefix) {
  if (type === 'lemma') {
    const set = new Set(lemmaCandidates(q).map(Greek.bare));
    return { test: t => set.has(t.lbare), label: [...set].length ? lemmaCandidates(q).join(', ') : q };
  }
  const key = exact ? Greek.exact(q) : Greek.bare(q);
  return { test: t => { const v = exact ? Greek.exact(t.g) : t.bare; return prefix ? v.startsWith(key) : v === key; }, label: q };
}
const phonCache = new Map();
async function phonIndex(ed) {
  if (phonCache.has(ed)) return phonCache.get(ed);
  const toks = await corpus(ed); const map = new Map(); const done = new Set();
  for (const t of toks) {
    if (done.has(t.bare)) continue; done.add(t.bare);
    const systems = ed === 'VULG' ? [t.g] : ['sbl', 'erasme', 'koine', 'moderne'].map(s => Greek.pron(t.g, s));
    for (const p of systems) { const k = Greek.phonKey(p); if (!map.has(k)) map.set(k, new Set()); map.get(k).add(t.bare); }
  }
  phonCache.set(ed, map); return map;
}
function lev(a, b) {
  const m = a.length, n = b.length; let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[n];
}
let lastResults = null;
async function runSearch() {
  if ($('#s-corpus').value !== 'nt' && window.LibUI) return window.LibUI.search();
  const out = $('#results'), side = $('#results-side');
  const ed = $('#s-ed').value, trc = $('#s-tr').value;
  const exact = $('#s-exact').checked, prefix = $('#s-prefix').checked;
  const kind = $('#search-kind .on').dataset.kind;
  window.Loader.show(out, 'Recherche', 'sm'); side.innerHTML = '';
  let hits = []; let summary = '';
  if (kind === 'simple') {
    const q = $('#q1').value.trim(); const type = $('#q-type').value;
    if (!q) { out.innerHTML = ''; return; }
    if (type === 'peri') {
      const P = await pericopes(); const qq = Greek.plain(q);
      const found = P.filter(p => Greek.plain(p.fr).includes(qq) || Greek.plain(p.en).includes(qq));
      out.innerHTML = `<p class="res-sum">${found.length} péricope${found.length > 1 ? 's' : ''} pour « ${esc(q)} »</p>` + found.map(p => `<div class="hit peri-hit"><button class="ref" data-b="${p.b}" data-c="${p.c}" data-v="${p.v}">${esc(refLabel(p.b, p.c, p.v))}</button><div><b>${esc(p.fr)}</b><div class="muted">${esc(p.en)}</div></div></div>`).join('');
      $$('.peri-hit .ref', out).forEach(x => x.onclick = () => goRef({ b: +x.dataset.b, c: +x.dataset.c, v: +x.dataset.v }));
      return;
    }
    if (type === 'phrase') {
      const needle = Greek.plain(q).replace(/^["«“]\s*|\s*["»”]$/g, '').replace(/\s+/g, ' ');
      for (const bk of BOOKS) {
        const d = await trBook(trc, bk.n);
        for (const c in d) for (const v in d[c]) if (Greek.plain(d[c][v]).replace(/\s+/g, ' ').includes(needle)) hits.push({ b: bk.n, c: +c, v: +v, idx: [], trWords: needle.split(' ') });
      }
      summary = `Phrase « ${esc(q)} » dans ${esc(trName(trc))} — ${hits.length} verset${hits.length > 1 ? 's' : ''}`;
    } else if (type === 'phon') {
      const toks = await corpus(ed);
      const key = Greek.phonKey(q);
      const map = await phonIndex(ed);
      let forms = map.get(key) || new Set();
      if (!forms.size) { for (const [k, f] of map) if (k.startsWith(key) && key.length >= 3) f.forEach(x => forms.add(x)); }
      if (!forms.size) { for (const [k, f] of map) if (Math.abs(k.length - key.length) <= 2 && lev(k, key) <= (key.length >= 6 ? 2 : 1)) f.forEach(x => forms.add(x)); }
      const seen = new Map();
      toks.forEach(t => { if (!forms.has(t.bare)) return; const id = vkey(t.b, t.c, t.v); if (!seen.has(id)) { const h = { b: t.b, c: t.c, v: t.v, idx: [], forms: [] }; seen.set(id, h); hits.push(h); } seen.get(id).idx.push(t.i + ':' + t.v); seen.get(id).forms.push(t.g.replace(/[^\p{L}]/gu, '')); });
      summary = `Phonétique « ${esc(q)} » → ${[...forms].slice(0, 12).map(esc).join(', ')}${forms.size > 12 ? '…' : ''} — ${hits.reduce((a, h) => a + h.idx.length, 0)} occurrence(s)`;
    } else if (type === 'trans') {
      const words = Greek.plain(q).split(/\s+/).filter(Boolean);
      for (const bk of BOOKS) {
        const d = await trBook(trc, bk.n);
        for (const c in d) for (const v in d[c]) {
          const t = Greek.plain(d[c][v]);
          if (words.every(wd => prefix ? new RegExp('(^|[^a-z])' + wd).test(t) : new RegExp('(^|[^a-z])' + wd + '([^a-z]|$)').test(t))) hits.push({ b: bk.n, c: +c, v: +v, idx: [], trWords: words });
        }
      }
      summary = `« ${esc(q)} » dans ${esc(trName(trc))} — ${hits.length} verset${hits.length > 1 ? 's' : ''}`;
    } else {
      const toks = await corpus(ed);
      const parts = type === 'lemma' ? [q] : q.split(/\s+/);
      const ms = parts.map(p => termMatcher(p, type, exact, prefix));
      const seen = new Map();
      for (let k = 0; k <= toks.length - ms.length; k++) {
        if (!ms.every((m, j) => m.test(toks[k + j]))) continue;
        const t = toks[k]; const id = vkey(t.b, t.c, t.v);
        if (!seen.has(id)) { const h = { b: t.b, c: t.c, v: t.v, idx: [] }; seen.set(id, h); hits.push(h); }
        for (let j = 0; j < ms.length; j++) seen.get(id).idx.push(toks[k + j].i + ':' + toks[k + j].v);
        (seen.get(id).forms = seen.get(id).forms || []).push(ms.map((_, j) => toks[k + j].g.replace(/[^\p{L}\s]/gu, '')).join(' '));
      }
      const occ = [...seen.values()].reduce((a, h) => a + h.idx.length / ms.length, 0);
      summary = `${type === 'lemma' ? 'Lemme' : 'Forme'} ${esc(ms.map(m => m.label).join(' '))} — ${occ} occurrence${occ > 1 ? 's' : ''} dans ${esc(edName(ed))}`;
    }
  } else {
    const terms = [['#p1', '#p1t'], ['#p2', '#p2t'], ['#p3', '#p3t']].map(([a, b]) => [$(a).value.trim(), $(b).value]).filter(x => x[0]);
    if (terms.length < 2) { out.innerHTML = '<p class="muted pad">Indique au moins deux termes.</p>'; return; }
    const dist = Math.max(1, +$('#p-dist').value || 15);
    const toks = await corpus(ed);
    const ms = terms.map(([q, t]) => termMatcher(q, t, exact, prefix));
    const pos = ms.map(m => { const a = []; toks.forEach((t, k) => m.test(t) && a.push(k)); return a; });
    const seen = new Map();
    for (const k of pos[0]) {
      const others = pos.slice(1).map(arr => arr.find(x => Math.abs(x - k) <= dist && x !== k));
      if (others.some(x => x === undefined)) continue;
      for (const x of [k, ...others]) {
        const t = toks[x]; const id = vkey(t.b, t.c, t.v);
        if (!seen.has(id)) { const h = { b: t.b, c: t.c, v: t.v, idx: [] }; seen.set(id, h); hits.push(h); }
        seen.get(id).idx.push(t.i + ':' + t.v);
      }
      (seen.get(vkey(toks[k].b, toks[k].c, toks[k].v)).forms = seen.get(vkey(toks[k].b, toks[k].c, toks[k].v)).forms || []).push(toks[k].g.replace(/[^\p{L}]/gu, ''));
    }
    hits.sort((a, b) => vkey(a.b, a.c, a.v).localeCompare(vkey(b.b, b.c, b.v)));
    summary = `${esc(ms.map(m => m.label).join(' + '))} à moins de ${dist} mots — ${hits.length} passage${hits.length > 1 ? 's' : ''}`;
  }
  lastResults = { hits, ed, trc, summary, filter: null, shown: 200 };
  renderResults();
}
async function renderResults() {
  const { hits, ed, trc, summary, filter } = lastResults;
  const out = $('#results'), side = $('#results-side');
  // statistiques par livre
  const counts = {}; hits.forEach(h => counts[h.b] = (counts[h.b] || 0) + 1);
  const max = Math.max(1, ...Object.values(counts));
  side.innerHTML = `<h3>Par livre</h3><button class="stat-row ${filter ? '' : 'on'}" data-b=""><span>Tous</span><b>${hits.length}</b></button>` +
    BOOKS.filter(b => counts[b.n]).map(b => `<button class="stat-row ${filter === b.n ? 'on' : ''}" data-b="${b.n}"><span>${esc(b.fr)}</span><i style="width:${(counts[b.n] / max * 100).toFixed(0)}%"></i><b>${counts[b.n]}</b></button>`).join('');
  $$('.stat-row', side).forEach(b => b.onclick = () => { lastResults.filter = b.dataset.b ? +b.dataset.b : null; lastResults.shown = 200; renderResults(); });
  const list = filter ? hits.filter(h => h.b === filter) : hits;
  const shown = list.slice(0, lastResults.shown);
  const rows = [];
  for (const h of shown) {
    const [ws, tr] = await Promise.all([edVerseWords(ed, h.b, h.c), trBook(trc, h.b)]);
    const set = new Set(h.idx.map(x => x.split(':')[0]));
    const g = (ws[h.v] || []).map(w => esc(w.pre) + (set.has(String(w.i)) ? `<mark>${esc(w.g)}</mark>` : esc(w.g)) + esc(w.post)).join(' ');
    let t = esc((tr[h.c] || {})[h.v] || '');
    if (h.trWords) h.trWords.forEach(wd => { t = t.replace(new RegExp('(^|[^\\p{L}])(' + accentRe(wd) + '\\p{L}*)', 'giu'), '$1<mark>$2</mark>'); });
    rows.push(`<div class="hit"><button class="ref" data-k="${vkey(h.b, h.c, h.v)}">${esc(refLabel(h.b, h.c, h.v))}</button><div class="hit-g greek">${g}</div><div class="hit-t">${t}</div></div>`);
  }
  out.innerHTML = `<div class="sum">${summary}</div>` + (hits.length ? `<div class="charts-box" id="charts-box"></div>` : '') + (rows.join('') || '<p class="muted pad">Aucun résultat.</p>') +
    (list.length > shown.length ? `<button class="ghost more" id="more">Afficher la suite (${list.length - shown.length} restants)</button>` : '');
  $$('.hit .ref', out).forEach(b => b.onclick = () => goRef(unkey(b.dataset.k)));
  const more = $('#more', out); if (more) more.onclick = () => { lastResults.shown += 200; renderResults(); };
  if (hits.length) renderCharts();
}
// ------------------------------------------------------------------ graphiques des résultats
const NT_GROUPS = [['Évangiles', b => b <= 43], ['Actes', b => b === 44], ['Paul', b => b >= 45 && b <= 57], ['Hébreux', b => b === 58], ['Épîtres catholiques', b => b >= 59 && b <= 65], ['Apocalypse', b => b === 66]];
let bookSizes = null;
async function getBookSizes(ed) {
  if (bookSizes && bookSizes.ed === ed) return bookSizes.n;
  const toks = await corpus(ed); const n = {}; toks.forEach(t => { n[t.b] = (n[t.b] || 0) + 1; });
  bookSizes = { ed, n }; return n;
}
async function renderCharts() {
  const box = $('#charts-box'); if (!box) return;
  const { hits, ed } = lastResults;
  const kinds = [['books', 'chart-column', 'Par livre'], ['dens', 'chart-line', 'Fréquence relative'], ['heat', 'grid-3x3', 'Par chapitre'], ['groups', 'chart-pie', 'Par corpus'], ['forms', 'layers', 'Formes trouvées']];
  const avail = kinds.filter(k => k[0] !== 'forms' || hits.some(h => h.forms));
  if (!avail.find(k => k[0] === S.chart)) S.chart = 'books';
  const occ = h => (h.forms ? h.forms.length : 1);
  const per = {}; hits.forEach(h => { per[h.b] = (per[h.b] || 0) + occ(h); });
  const goBook = k => { lastResults.filter = +k; lastResults.shown = 200; renderResults(); };
  let html = '', click = null;
  if (S.chart === 'books') {
    html = Charts.bars(BOOKS.map(b => ({ label: b.ab, title: b.fr, value: per[b.n] || 0, key: b.n })), { onClick: 1 }); click = goBook;
  } else if (S.chart === 'dens') {
    const n = await getBookSizes(ed);
    html = Charts.line(BOOKS.map(b => ({ label: b.ab, value: (per[b.n] || 0) / (n[b.n] || 1) * 1000, key: b.n })), { unit: ' ‰', onClick: 1 }) +
      '<p class="ch-note">Occurrences pour 1 000 mots de chaque livre : utile pour comparer des livres de tailles très différentes.</p>'; click = goBook;
  } else if (S.chart === 'heat') {
    const m = {}; hits.forEach(h => { const k = h.b + ':' + h.c; m[k] = (m[k] || 0) + occ(h); });
    html = Charts.heat(BOOKS.map(b => ({ label: b.fr, cells: b.ch.map((_, i) => ({ label: 'ch. ' + (i + 1), value: m[b.n + ':' + (i + 1)] || 0, key: b.n + ':' + (i + 1) })) })), { onClick: 1 }) +
      '<p class="ch-note">Chaque case est un chapitre ; plus elle est foncée, plus il y a d’occurrences. Clique pour ouvrir le chapitre.</p>';
    click = k => { const [b, c] = k.split(':').map(Number); goRef({ b, c }); };
  } else if (S.chart === 'groups') {
    html = Charts.donut(NT_GROUPS.map(([l, f], i) => ({ label: l, value: hits.filter(h => f(h.b)).reduce((a, h) => a + occ(h), 0), color: Charts.PAL[i] })).filter(x => x.value), { center: hits.reduce((a, h) => a + occ(h), 0) + ' occ.' });
  } else if (S.chart === 'forms') {
    const f = {}; hits.forEach(h => (h.forms || []).forEach(x => { f[x] = (f[x] || 0) + 1; }));
    const items = Object.entries(f).sort((a, b) => b[1] - a[1]);
    const top = items.slice(0, 9).map(([l, v]) => ({ label: l, value: v }));
    if (items.length > 9) top.push({ label: 'autres formes', value: items.slice(9).reduce((a, x) => a + x[1], 0), color: '#9a9a9a' });
    html = `<div class="ch-two">${Charts.donut(top, { center: items.length + ' formes' })}${Charts.hbars(items.slice(0, 20).map(([l, v]) => ({ label: l, value: v })))}</div>`;
  }
  box.innerHTML = `<div class="charts-head"><div class="seg small">${avail.map(([k, ic, l]) => `<button data-k="${k}" class="${S.chart === k ? 'on' : ''}">${icon(ic, 14)} ${l}</button>`).join('')}</div>
    <button class="ghost small-btn" id="charts-hide">${S.chartsHidden ? 'Afficher les graphiques' : 'Masquer'}</button></div>${S.chartsHidden ? '' : `<div class="charts-body">${html}</div>`}`;
  $$('.charts-head .seg button', box).forEach(b => b.onclick = () => { S.chart = b.dataset.k; S.chartsHidden = false; saveState(); renderCharts(); });
  $('#charts-hide').onclick = () => { S.chartsHidden = !S.chartsHidden; saveState(); renderCharts(); };
  if (click && !S.chartsHidden) Charts.bind(box, click);
}
function accentRe(w) {
  const groups = { a: 'aàâä', e: 'eéèêë', i: 'iîï', o: 'oôö', u: 'uùûü', c: 'cç', y: 'yÿ' };
  return [...w].map(ch => groups[ch] ? '[' + groups[ch] + ']' : ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('');
}

// ================================================================== VARIANTES (collation)
const V = { b: 43, c: 1, v: 1, base: 'SR' };
function parseMsTokens(text) {
  return (text || '').split(/\s+/).filter(Boolean).map(raw => {
    const sup = /^\+?~/.test(raw) || raw.startsWith('~');
    const ns = raw.includes('=');
    const num = raw.includes('$');
    const letters = raw.replace(/[~+=$]/g, '');
    let disp = ''; const chars = [...letters];
    for (let k = 0; k < chars.length; k++) {
      const ch = chars[k];
      if (ch === '^' || ch === '%') continue;
      const nx = chars[k + 1];
      if (nx === '^') disp += `<i class="lost">${esc(ch)}</i>`;
      else if (nx === '%') disp += `<u class="dmg">${esc(ch)}</u>`;
      else disp += esc(ch);
    }
    return { f: Greek.bare(letters.replace(/[\^%]/g, '')), disp, ns, sup, num };
  }).filter(t => t.f);
}
function edTokens(text) { return (text || '').split(/\s+/).map(t => ({ f: Greek.bare(t), disp: esc(t.replace(/[^\p{L}\p{M}]/gu, '')) })).filter(t => t.f); }
const tokEq = (a, b) => a.f === b.f || (a.ns && Greek.nsMatch(a.f, b.f)) || (b.ns && Greek.nsMatch(b.f, a.f));
function align(base, wit) {
  const n = base.length, m = wit.length;
  const L = Array.from({ length: n + 1 }, () => new Int16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    L[i][j] = tokEq(base[i], wit[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const pairs = []; let i = 0, j = 0;
  while (i < n && j < m) {
    if (tokEq(base[i], wit[j])) { pairs.push([i, j]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  // cellules : pour chaque mot de référence, le mot aligné ; insertions avant chaque position
  const cell = new Array(n).fill(null), ins = Array.from({ length: n + 1 }, () => []);
  let pi = 0, pj = 0;
  const flush = (ei, ej) => {
    const gb = []; for (let x = pi; x < ei; x++) gb.push(x);
    const gw = []; for (let y = pj; y < ej; y++) gw.push(y);
    const k = Math.min(gb.length, gw.length);
    for (let z = 0; z < k; z++) cell[gb[z]] = { t: wit[gw[z]], kind: 'diff' };
    for (let z = k; z < gw.length; z++) ins[ei].push(wit[gw[z]]);
  };
  for (const [a, b] of pairs) { flush(a, b); cell[a] = { t: wit[b], kind: 'same' }; pi = a + 1; pj = b + 1; }
  flush(n, m);
  return { cell, ins };
}
async function renderCollation() {
  navPush();
  fillSelect($('#v-book'), BOOKS.map(b => [b.n, b.fr]), V.b);
  const bk = bookByNum(V.b);
  fillSelect($('#v-ch'), bk.ch.map((_, i) => [i + 1, 'Ch. ' + (i + 1)]), V.c);
  fillSelect($('#v-vs'), Array.from({ length: bk.ch[V.c - 1] }, (_, i) => [i + 1, 'v. ' + (i + 1)]), V.v);
  fillSelect($('#v-base'), EDITIONS.map(e => [e[0], e[1]]), V.base);
  const k = vkey(V.b, V.c, V.v);
  const [vmss, mindex] = await Promise.all([load('mss/verses.json'), load('mss/index.json')]);
  const eds = await Promise.all(EDITIONS.map(async ([id]) => [id, ((await load(`ed/${id}/${V.b}.json`))[V.c] || {})[V.v] || '']));
  const base = edTokens(eds.find(e => e[0] === V.base)[1]);
  const wits = eds.filter(e => e[0] !== V.base).map(([id, t]) => ({ id, label: id, sub: edName(id), toks: edTokens(t), ed: true }));
  const ids = (vmss[k] || []).slice().sort((a, b) => centuryOf(mindex[a]) - centuryOf(mindex[b]) || gaSort(a) - gaSort(b));
  for (const id of ids) {
    const d = await load(`mss/${id}.json`);
    wits.push({ id, label: siglum(id), sub: mindex[id]?.date || '', toks: parseMsTokens(d[k]) });
  }
  const al = wits.map(w => ({ w, a: align(base, w.toks) }));
  const insCols = base.map((_, i) => al.some(x => x.a.ins[i].length)).concat([al.some(x => x.a.ins[base.length].length)]);
  const onlyDiff = $('#v-only-diff').checked;
  let head = '<tr><th class="wl">Témoin</th>';
  base.forEach((t, i) => { if (insCols[i]) head += '<th class="insc"></th>'; head += `<th>${i + 1}</th>`; });
  if (insCols[base.length]) head += '<th class="insc"></th>';
  head += '</tr>';
  let rows = `<tr class="base-row"><td class="wl"><b>${esc(V.base)}</b><small>${esc(edName(V.base))}</small></td>`;
  base.forEach((t, i) => { if (insCols[i]) rows += '<td class="insc"></td>'; rows += `<td>${t.disp}</td>`; });
  if (insCols[base.length]) rows += '<td class="insc"></td>';
  rows += '</tr>';
  for (const { w, a } of al) {
    const covered = w.toks.length > 0;
    rows += `<tr class="${w.ed ? 'ed-row' : 'ms-row'}"><td class="wl">${w.ed ? `<b>${esc(w.label)}</b>` : `<button class="ms-link" data-id="${esc(w.id)}">${esc(w.label)}</button>`}<small>${esc(w.sub)}</small></td>`;
    const tokHtml = t => `<span class="${t.ns ? 'ns' : ''} ${t.sup ? 'sup' : ''}">${t.disp}</span>`;
    base.forEach((bt, i) => {
      if (insCols[i]) rows += `<td class="insc ${a.ins[i].length ? 'ins' : ''}">${a.ins[i].map(tokHtml).join(' ')}</td>`;
      const c = a.cell[i];
      if (!covered) rows += '<td class="na"></td>';
      else if (!c) rows += '<td class="om">–</td>';
      else rows += `<td class="${c.kind === 'same' ? (onlyDiff ? 'same faint' : 'same') : 'diff'}">${tokHtml(c.t)}</td>`;
    });
    if (insCols[base.length]) rows += `<td class="insc ${a.ins[base.length].length ? 'ins' : ''}">${a.ins[base.length].map(tokHtml).join(' ')}</td>`;
    rows += '</tr>';
  }
  const appHtml = await apparatusTabs(V.b, V.c, V.v);
  $('#collation').innerHTML = appHtml + `<h2 class="v-title">${esc(bk.fr)} ${V.c}:${V.v} <small>${ids.length} manuscrit${ids.length > 1 ? 's' : ''} anciens · ${EDITIONS.length} éditions</small></h2>
    <div class="coll-scroll"><table class="coll"><thead>${head}</thead><tbody>${rows}</tbody></table></div>
    <p class="muted small-note">Manuscrits antérieurs à 400 transcrits par le CNTR. Les lettres en gris sont restituées dans une lacune ; les mots soulignés en pointillé sont des nomina sacra (abréviations sacrées).</p>`;
  $$('.ms-link', $('#collation')).forEach(b => b.onclick = () => { showView('mss'); openMs(b.dataset.id); });
  $$('.ap-tabs button', $('#collation')).forEach(b => b.onclick = () => { S.apTab = b.dataset.t; saveState();
    $$('.ap-tabs button', $('#collation')).forEach(x => x.classList.toggle('on', x === b));
    $$('.ap-pane', $('#collation')).forEach(p => p.classList.toggle('hidden', p.dataset.t !== b.dataset.t)); });
}
// ---------- apparats libres : SBLGNT, texte byzantin / majoritaire, Texte reçu
async function apLoad(kind, b) { try { return await load(`apparat/${kind}/${b}.json`); } catch (e) { return null; } }
const SBL_SIG = { WH: 'Westcott-Hort 1881', WHmarg: 'Westcott-Hort, marge', Treg: 'Tregelles 1857-1879', Tregmarg: 'Tregelles, marge', NA28: 'Nestle-Aland 28', NA27: 'Nestle-Aland 27', RP: 'Robinson-Pierpont 2005 (byzantin)', NIV: 'texte grec sous-jacent à la NIV (2011)', Holmes: 'choix de M. Holmes (éditeur du SBLGNT)' };
const sig = (list, map) => list.map(x => `<abbr title="${esc(map[x] || x)}">${esc(x)}</abbr>`).join(' ');
async function sblHtml(b, c, v) {
  const d = await apLoad('sbl', b); const e = ((d || {})[c] || {})[v] || [];
  if (!e.length) return { n: 0, html: '<p class="muted">Le SBLGNT ne signale aucune divergence entre les éditions qu’il compare pour ce verset.</p>' };
  return { n: e.length, html: `<ul class="ap-list">${e.map(([lem, ls, rds]) => `<li><span class="greek ap-lem">${esc(lem)}</span> ${sig(ls, SBL_SIG)} <span class="ap-sep">]</span> ${rds.map(([r, rs]) => `<span class="greek">${esc(r === '–' ? '— (omis)' : r)}</span> ${sig(rs, SBL_SIG)}`).join(' <span class="ap-sep">;</span> ')}</li>`).join('')}</ul>
    <p class="ap-note">Le texte retenu par le SBLGNT est à gauche du crochet ; les éditions qui lisent autrement suivent. « + » = ajout, « – » = omission. Source : apparat du SBLGNT (Society of Biblical Literature, Logos), licence CC BY 4.0.</p>` };
}
async function byzHtml(b, c, v) {
  const d = await apLoad('byz', b); if (!d) return { n: 0, html: '' };
  const sp = ((d.split || {})[c] || {})[v] || [], na = ((d.na || {})[c] || {})[v] || [], an = ((d.ant || {})[c] || {})[v] || [];
  const n = sp.length + na.length + an.length;
  let h = '';
  if (sp.length) h += `<h4>Tradition byzantine divisée</h4><ul class="ap-list">${sp.map(([a, z]) => `<li><span class="greek ap-lem">${esc(a)}</span> <abbr title="Robinson-Pierpont 2018">RP</abbr> <span class="ap-sep">]</span> <span class="greek">${esc(z === '-' ? '— (omis)' : z)}</span> <span class="muted">autre partie des manuscrits byzantins</span></li>`).join('')}</ul>`;
  if (na.length) h += `<h4>Texte majoritaire et texte critique</h4><ul class="ap-list">${na.map(([a, z, k]) => `<li><span class="greek ap-lem">${esc(a)}</span> <abbr title="Robinson-Pierpont 2018 (texte byzantin)">Byz</abbr> <span class="ap-sep">]</span> <span class="greek">${esc(z === '-' ? '— (omis)' : z)}</span> <abbr title="${k === 'NA27' ? 'Nestle-Aland 27 seulement' : k === 'NA28' ? 'Nestle-Aland 28 seulement' : k === 'ECM' ? 'Editio Critica Maior' : 'Nestle-Aland 27/28'}">${esc(k === 'NA' ? 'NA' : k)}</abbr></li>`).join('')}</ul>`;
  if (an.length) h += `<h4>Texte patriarcal (Antoniades 1904)</h4><ul class="ap-list">${an.map(([a, z]) => `<li><span class="greek ap-lem">${esc(a)}</span> <abbr title="Robinson-Pierpont 2018">RP</abbr> <span class="ap-sep">]</span> <span class="greek">${esc(z === '–' ? '— (omis)' : z)}</span> <abbr title="Texte de l’Église orthodoxe, Patriarcat de Constantinople, 1904">Ant</abbr></li>`).join('')}</ul>`;
  if (!h) h = '<p class="muted">Ici le texte byzantin (majoritaire) est unanime et identique au texte critique.</p>';
  return { n, html: h + '<p class="ap-note">Le texte majoritaire (ou byzantin) est le texte de la grande majorité des manuscrits grecs, surtout médiévaux. Source : Robinson-Pierpont 2018 et Antoniades 1904 (domaine public, byztxt).</p>' };
}
async function trHtml(b, c, v) {
  const d = await apLoad('tr', b); const e = ((d || {})[c] || {})[v] || [];
  if (!e.length) return { n: 0, html: '<p class="muted">Les trois grandes éditions du Texte reçu (Stephanus 1550, Elzevir 1624, Scrivener 1894) ont ici le même texte (hors nu éphelcystique).</p>' };
  return { n: e.length, html: `<table class="ap-tr"><thead><tr><th>Stephanus 1550</th><th>Elzevir 1624</th><th>Scrivener 1894</th></tr></thead><tbody>${e.map(u => `<tr>${['st', 'elz', 'scr'].map(k => `<td class="greek ${Greek.bare(u[k]) !== Greek.bare(u.st) ? 'diff' : ''}">${esc(u[k] === '–' ? '— (omis)' : u[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p class="ap-note">Le Texte reçu (Textus Receptus) est le texte grec imprimé de la Renaissance, base de la King James et de la Bible de Genève. Elzevir est donné sans accents (édition numérique de M. Robinson). Les cases colorées diffèrent de Stephanus.</p>` };
}
async function apparatusTabs(b, c, v) {
  const [sbl, byz, tr] = await Promise.all([sblHtml(b, c, v), byzHtml(b, c, v), trHtml(b, c, v)]);
  const ed = await apparatusHtml(b, c, v);
  const tabs = [];
  tabs.push(['sbl', 'SBLGNT', `<div class="apparatus">${sbl.html}</div>`, sbl.n]);
  tabs.push(['byz', 'Texte majoritaire', `<div class="apparatus">${byz.html}</div>`, byz.n]);
  tabs.push(['tr', 'Texte reçu', `<div class="apparatus">${tr.html}</div>`, tr.n]);
  tabs.push(['ed', 'Éditions (STEP)', ed, (ed.match(/<li/g) || []).length]);
  const cur = tabs.find(t => t[0] === S.apTab) ? S.apTab : tabs[0][0];
  return `<div class="ap-tabs">${tabs.map(([k, l, , n]) => `<button data-t="${k}" class="${k === cur ? 'on' : ''}">${esc(l)}${n ? ` <span class="ap-n">${n}</span>` : ''}</button>`).join('')}</div>` +
    tabs.map(([k, , h]) => `<div class="ap-pane ${k === cur ? '' : 'hidden'}" data-t="${k}">${h}</div>`).join('');
}
const apSignificant = e => /\([A-Z]+\)/.test(e.t) || (/^[A-Z]+$/.test(e.t) && e.t !== 'NKO');
const ED_LABEL = { NA28: 'NA28', NA27: 'NA27', Tyn: 'Tyndale House', SBL: 'SBLGNT', WH: 'Westcott-Hort', Treg: 'Tregelles', TR: 'Texte reçu (Scrivener)', Byz: 'Byzantin (RP)' };
const edList = s => (s || '').split('+').filter(Boolean).map(x => `<abbr title="${esc(ED_LABEL[x] || x)}">${esc(x)}</abbr>`).join(' ');
async function apparatus(b) { try { return await load(`apparat/tagnt/${b}.json`); } catch (e) { return {}; } }
async function apparatusHtml(b, c, v) {
  const ap = ((await apparatus(b))[c] || {})[v] || [];
  const rows = ap.filter(e => e.t !== 'NKO' || e.mv).map(e => {
    const minor = !apSignificant(e);
    let alt = '';
    if (e.mv) {
      const m = e.mv.split(/\s*;\s*(?=\S)/).map(x => {
        const mm = x.match(/^(.*?)\s*\((?:[Tt])=([^)]*)\)\s*(.*?)\s*-\s*\S+\s+in:\s*(.*)$/);
        return mm ? `<span class="greek">${esc(mm[1])}</span> <i>${esc(mm[2])}</i> « ${esc(mm[3])} » dans ${edList(mm[4])}` : esc(x);
      }).join('<br>');
      alt = `<div class="ap-alt">Autre leçon : ${m}</div>`;
    }
    return `<li class="${minor ? 'minor' : 'major'}"><span class="ap-pos">mot ${e.i}</span> <span class="greek">${esc(e.g)}</span> <span class="muted">« ${esc(e.en)} »</span> — présent dans ${edList(e.ed)}${alt}</li>`;
  });
  const spell = ap.filter(e => e.sv && e.t === 'NKO').map(e => `<span class="greek">${esc(e.g)}</span> : ${esc(e.sv.replace(/\s*;\s*$/, '')).replace(/\+?([A-Za-z0-9]+(?:\+[A-Za-z0-9]+)*):/g, (m0, eds) => edList(eds) + ' :')}`);
  if (!rows.length && !spell.length) return `<div class="apparatus"><h3>Apparat des éditions</h3><p class="muted">Toutes les éditions (NA28, NA27, Tyndale, SBL, WH, Tregelles, TR, byzantin) ont le même texte ici.</p></div>`;
  return `<div class="apparatus"><h3>Apparat des éditions <small>NA28, NA27, Tyndale House, SBLGNT, Westcott-Hort, Tregelles, Texte reçu, byzantin — données STEP Bible</small></h3>
    ${rows.length ? `<ul>${rows.join('')}</ul>` : '<p class="muted">Pas de différence de sens entre les éditions.</p>'}
    ${spell.length ? `<details><summary>Différences d’orthographe (${spell.length})</summary><p>${spell.join('<br>')}</p></details>` : ''}</div>`;
}
function stepVerse(d) {
  let bi = BOOKS.findIndex(b => b.n === V.b), c = V.c, v = V.v + d;
  if (v < 1) { c--; if (c < 1) { if (bi === 0) return; bi--; c = BOOKS[bi].ch.length; } v = BOOKS[bi].ch[c - 1]; }
  else if (v > BOOKS[bi].ch[c - 1]) { c++; v = 1; if (c > BOOKS[bi].ch.length) { if (bi === BOOKS.length - 1) return; bi++; c = 1; } }
  V.b = BOOKS[bi].n; V.c = c; V.v = v; renderCollation();
}

// ================================================================== MANUSCRITS
const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12, XIII: 13, XIV: 14, XV: 15, XVI: 16 };
function centuryOf(m) {
  if (!m || !m.date) return 9;
  const d = m.date;
  const r = d.match(/^([IVX]+)e/); if (r) { const r2 = d.match(/[-–]([IVX]+)e/); return r2 ? (ROMAN[r[1]] + ROMAN[r2[1]]) / 2 : ROMAN[r[1]]; }
  if (!/\d/.test(d)) return 9;
  const n = d.replace('~', '').split('-').map(Number);
  const mid = n.length > 1 ? (n[0] + n[1]) / 2 : n[0];
  return Math.floor((mid - 1) / 100) + 1;
}
const centLabel = c => { const r = Math.round(c); return r >= 1 && r <= 16 ? (r === 1 ? 'Ier' : Object.keys(ROMAN).find(k => ROMAN[k] === r) + 'e') : '?'; };
const gaSort = id => id.startsWith('P') ? +id.slice(1) : id === 'O23' ? 99999 : 1000 + parseInt(id, 10);
const siglum = id => id.startsWith('P') ? '𝔓' + id.slice(1) : id;
const UNCIAL_NAME = { '01': 'א', '02': 'A', '03': 'B', '04': 'C', '05': 'D', '029': 'T', '032': 'W' };
function contentCodes(books) {
  const s = new Set();
  books.forEach(b => { if (b <= 43) s.add('G'); else if (b === 44 || (b >= 59 && b <= 65)) s.add('A'); else if (b <= 58) s.add('P'); else s.add('R'); });
  return ['G', 'A', 'P', 'R'].filter(x => s.has(x));
}
const csntmUrl = id => `https://manuscripts.csntm.org/manuscript/View/GA_${id}`;
const ntvmrUrl = id => { const n = id.startsWith('P') ? 10000 + +id.slice(1) : /^\d+$/.test(id) ? 20000 + +id : null; return n ? `https://ntvmr.uni-muenster.de/manuscript-workspace?docID=${n}` : null; };
let mssFilterKeys = null;
async function renderMss() {
  const idx = await load('mss/index.json');
  const sel = $('#m-cent');
  if (sel.options.length === 1) {
    const cs = [...new Set(Object.values(idx).map(m => Math.round(centuryOf(m))))].filter(c => c < 9).sort((a, b) => a - b);
    cs.forEach(c => sel.add(new Option(centLabel(c) + ' siècle', c)));
  }
  const kind = $('#m-kind').value, content = $('#m-content').value, cent = $('#m-cent').value, sort = $('#m-sort').value;
  let ids = Object.keys(idx).filter(id => {
    const m = idx[id];
    if (kind === 'P' && !id.startsWith('P')) return false;
    if (kind === 'U' && id.startsWith('P')) return false;
    if (content && !contentCodes(m.books).includes(content)) return false;
    if (cent && Math.round(centuryOf(m)) !== +cent) return false;
    if (mssFilterKeys && !mssFilterKeys.ids.has(id)) return false;
    return true;
  });
  ids.sort((a, b) => sort === 'date' ? centuryOf(idx[a]) - centuryOf(idx[b]) || gaSort(a) - gaSort(b)
    : sort === 'size' ? idx[b].n - idx[a].n : gaSort(a) - gaSort(b));
  $('#mss-note').innerHTML = mssFilterKeys ? `${ids.length} manuscrit${ids.length > 1 ? 's' : ''} contiennent <b>${esc(mssFilterKeys.label)}</b>.` : `${ids.length} manuscrits grecs antérieurs à l’an 400 (transcriptions du CNTR).`;
  $('#mss-grid').innerHTML = ids.map(id => {
    const m = idx[id]; const c = Math.round(centuryOf(m));
    return `<button class="ms-card c${c}" data-id="${esc(id)}">
      <span class="band">${centLabel(c)} siècle</span>
      <span class="sig">${esc(siglum(id))}${UNCIAL_NAME[id] ? `<small>${esc(UNCIAL_NAME[id])}</small>` : ''}</span>
      <span class="date">${esc(m.date || 'date inconnue')}</span>
      <span class="codes">${contentCodes(m.books).map(x => `<i class="cc">${x}</i>`).join('')}</span>
      <span class="books">${esc(m.books.map(b => bookByNum(b).ab).join(', '))}</span>
      <span class="meter"><i style="width:${Math.min(100, Math.log10(m.n + 1) / 4 * 100).toFixed(0)}%"></i></span>
      <span class="nv">${m.n} verset${m.n > 1 ? 's' : ''}</span>
    </button>`;
  }).join('');
  $$('.ms-card').forEach(b => b.onclick = () => openMs(b.dataset.id));
}
async function openMs(id) {
  window._curMs = id; navPush();
  const idx = await load('mss/index.json'); const m = idx[id]; const d = await load(`mss/${id}.json`);
  const keys = Object.keys(d).sort();
  const byCh = {}; keys.forEach(k => { const r = unkey(k); const ck = r.b + ':' + r.c; (byCh[ck] = byCh[ck] || []).push(k); });
  const chKeys = Object.keys(byCh);
  const D = $('#ms-detail'); D.classList.remove('hidden');
  const nt = ntvmrUrl(id);
  D.innerHTML = `<button class="close" id="ms-close">×</button>
    <div class="ms-head c${Math.round(centuryOf(m))}"><span class="sig">${esc(siglum(id))}</span>
      <div><div class="ms-date">${esc(m.date || '')} ${m.date && !/s\.$/.test(m.date) ? '(apr. J.-C.)' : ''}</div><div class="ms-loc">${esc(m.loc || '')}</div>
      <div class="ms-links">${nt && window.appHost && window.appHost.viewer ? `<button class="ghost" data-view-url="${nt}">Voir le manuscrit ici</button>` : ''}${nt ? `<a href="${nt}" target="_blank" rel="noopener">Fiche et images NTVMR (Münster) ↗</a>` : ''}${m.csntm === 'ok' || m.csntm === 'partiel' ? `<a href="${csntmUrl(id)}" target="_blank" rel="noopener">Images CSNTM${m.csntm === 'partiel' ? ' (en partie)' : ''} ↗</a>` : ''}</div></div></div>
    <p class="muted">${m.n} versets conservés · ${esc(m.books.map(b => bookByNum(b).fr).join(', '))}</p>
    ${m.places && m.places.length ? `<table class="src ms-places"><tr><th>Conservé à</th><th>Ville</th><th>Cote</th></tr>${m.places.map(p => `<tr><td>${esc(p.inst)}</td><td>${esc(p.city)}${p.country && p.country !== '?' ? ', ' + esc(p.country) : ''}</td><td>${esc(p.shelf)}</td></tr>`).join('')}</table>` : ''}
    <p class="muted small-note">Date et lieu : listes de Wikipédia (papyrus et onciales du Nouveau Testament), CC BY-SA 4.0.${m.csntm === 'partiel' ? ' Le CSNTM ne publie que le feuillet de la Chester Beatty Library ; les pages Bodmer sont sur le NTVMR.' : ''}${m.csntm === 'non' || m.csntm === 'faux' ? ' Pas de page CSNTM pour ce manuscrit.' : ''}</p>
    <label>Passage <select id="ms-ch">${chKeys.map(ck => { const [b, c] = ck.split(':'); return `<option value="${ck}">${esc(bookByNum(b).fr)} ${c} (${byCh[ck].length} v.)</option>`; }).join('')}</select></label>
    <div id="ms-text" class="ms-text"></div>`;
  $('#ms-close').onclick = () => D.classList.add('hidden');
  const show = ck => {
    $('#ms-text').innerHTML = byCh[ck].map(k => { const r = unkey(k); return `<div class="ms-v"><button class="ref" data-k="${k}">${r.c}:${r.v}</button><span class="greek">${parseMsTokens(d[k]).map(t => `<span class="${t.ns ? 'ns' : ''} ${t.sup ? 'sup' : ''}">${t.disp}</span>`).join(' ')}</span></div>`; }).join('');
    $$('#ms-text .ref').forEach(b => b.onclick = () => { const r = unkey(b.dataset.k); Object.assign(V, r); showView('variants'); });
  };
  $('#ms-ch').onchange = e => show(e.target.value);
  if (mssFilterKeys) { const hit = chKeys.find(ck => byCh[ck].some(k => mssFilterKeys.keys.has(k))); if (hit) $('#ms-ch').value = hit; }
  show($('#ms-ch').value);
  D.scrollIntoView({ block: 'start' });
  const vb = $('[data-view-url]', D); if (vb) vb.onclick = () => window.MsViewer && window.MsViewer.open(vb.dataset.viewUrl, D);
}

// ================================================================== LEXIQUE
async function lexSuggest() {
  const q = $('#lex-q').value.trim(); const box = $('#lex-suggest');
  if (!q) { box.innerHTML = ''; return; }
  let list;
  if (Greek.isGreek(q)) {
    const b = Greek.bare(q);
    list = Object.keys(LEMMAS).filter(l => Greek.bare(l).startsWith(b));
    const f = FORMS[b]; if (f && !list.includes(f[0])) list.unshift(f[0]);
  } else list = lemmaCandidates(q);
  list.sort((a, b) => LEMMAS[b][4] - LEMMAS[a][4]);
  const nt = list.slice(0, 40).map(l => `<button class="chip nt" data-l="${esc(l)}"><span class="greek">${esc(l)}</span><small>${esc(LEMMAS[l][0] || LEMMAS[l][1])}</small><em>${LEMMAS[l][4]}</em></button>`).join('');
  const libHtml = window.LibUI && window.LibUI.available ? await window.LibUI.lexSuggest(q) : '';
  if ($('#lex-q').value.trim() !== q) return;
  box.innerHTML = (nt ? `<div class="sugg-title">Nouveau Testament</div>${nt}` : '') + libHtml || '<p class="muted">Aucun lemme trouvé.</p>';
  $$('.chip.nt', box).forEach(b => b.onclick = () => openLemma(b.dataset.l));
}
async function openLemma(l) {
  $('#lex-q').value = l; $('#lex-suggest').innerHTML = '';
  const li = lemmaInfo(l);
  const E = $('#lex-entry');
  E.innerHTML = `<div class="lex-head"><h2 class="greek">${esc(l)}</h2><div><b>${esc(li[0] || '—')}</b> · <span class="muted">${esc(li[1] || '')}</span></div>
    <div class="muted">${li[4]} occurrence${li[4] > 1 ? 's' : ''} dans le Nouveau Testament</div>
    <div class="lex-actions"><button class="ghost" id="lex-occ">Voir les occurrences</button></div></div>
    <div id="lex-stats" class="lex-stats"></div>
    <div class="lex-cols"><div><h3>Bailly 2020 (grec-français)</h3>${await dictHtml('bailly', l)}</div><div><h3>LSJ (grec-anglais)</h3>${await dictHtml('lsj', l)}</div></div>`;
  $('#lex-occ').onclick = () => { $('#q1').value = l; $('#q-type').value = 'lemma'; showView('search'); runSearch(); };
  const toks = await corpus('OGNT');
  const lb = Greek.bare(l); const counts = {};
  toks.forEach(t => { if (t.lbare === lb) counts[t.b] = (counts[t.b] || 0) + 1; });
  const max = Math.max(1, ...Object.values(counts));
  $('#lex-stats').innerHTML = '<h3>Répartition par livre</h3><div class="bars">' + BOOKS.map(b => `<div class="bar" title="${esc(b.fr)} : ${counts[b.n] || 0}"><i style="height:${((counts[b.n] || 0) / max * 100).toFixed(0)}%"></i><span>${esc(b.ab)}</span></div>`).join('') + '</div>';
}

// ================================================================== SOURCES
function renderAbout() {
  $('#about').innerHTML = `
  <h2>Sources et licences</h2>
  <p>Toutes les données sont installées sur ce PC et fonctionnent sans internet. Internet ne sert que pour les liens vers les images des manuscrits, TLG Lexica, les résumés Wikipédia (carte et frise), gardés sur ce PC après la première consultation. Tes notes, tableaux et documents privés sont enregistrés dans le dossier de l’application sur ce PC.</p>
  <table class="src">
  <tr><th>Contenu</th><th>Source</th><th>Licence</th></tr>
  <tr><td>Texte de base, morphologie, translittération, gloses anglaises</td><td>Open Greek New Testament (Eliran Wong), Berean Interlinear Bible</td><td>CC BY-SA 4.0</td></tr>
  <tr><td>SBLGNT et sa morphologie</td><td>Society of Biblical Literature, Logos ; MorphGNT</td><td>CC BY 4.0 / CC BY-SA</td></tr>
  <tr><td>Restauration statistique, Westcott-Hort, Robinson-Pierpont, Stephanus 1550, KJTR, transcriptions des manuscrits</td><td>Alan Bunning, Center for New Testament Restoration</td><td>CC BY-SA 4.0</td></tr>
  <tr><td>Dictionnaire grec-français</td><td>Bailly 2020 — Gérard Gréco, André Charbonnet, Mark De Wilde, Bernard Maréchal ; format StarDict par André Charbonnet. Fichier d’origine livré sans modification ; articles et premiers sens préparés sur ce PC au premier lancement</td><td>CC BY-NC-ND 4.0</td></tr>
  <tr><td>Dictionnaire grec-anglais</td><td>Liddell-Scott-Jones, Perseus Digital Library (Tufts)</td><td>CC BY-SA</td></tr>
  <tr><td>Traductions françaises</td><td>Segond 1910, Darby, Crampon 1923, Martin 1744, Synodale 1921, Stapfer 1889, Oltramare 1874</td><td>Domaine public</td></tr>
  <tr><td>Traductions anglaises</td><td>King James, American Standard Version, Berean Standard Bible, World English Bible</td><td>Domaine public</td></tr>
  <tr><td>Titres de péricopes, notes de bas de page, renvois parallèles</td><td>Berean Standard Bible et World English Bible (open-bibles, J. M. Bullock) ; titres français traduits automatiquement</td><td>Domaine public</td></tr>
  <tr><td>Paroles de Jésus (lettres rouges)</td><td>Balises de la World English Bible, reportées sur les autres textes par position</td><td>Domaine public</td></tr>
  <tr><td>Références croisées</td><td><i>Treasury of Scripture Knowledge</i> (domaine public), mis en fichiers par MetaV et bible-cross-reference-json</td><td>GPL 2.0 (fichiers)</td></tr>
  <tr><td>Vulgate annotée (lemmes, morphologie, alignement sur le grec)</td><td>Projet PROIEL (université d’Oslo) ; Vulgate clémentine pour les versets manquants</td><td>CC BY-NC-SA 4.0 / domaine public</td></tr>
  <tr><td>Écrits des Pères de l’Église</td><td>Historical Christian Faith, Writings-Database (ANF, NPNF, Catena Aurea, textes de R. Pearse et autres traducteurs). Quelques traductions ne sont dans le domaine public que d’après le droit américain ; la <i>Vie de saint Nicolas</i> de Michel l’Archimandrite (ch. 1–11) est © St Nicholas Center ; l’<i>Histoire d’Arménie</i> de Jean V Draskhanakerttsi est © 1987 K. H. Maksoudian, copie et diffusion libres ; la <i>Lettre à Basile de Chypre</i> de Sévère Sebokht est de D. Knister et S. N. Yeager</td><td>Domaine public selon la source ; CC BY-NC-ND 4.0 pour la <i>Vie de saint Nicolas</i> ; CC BY 4.0 pour la <i>Lettre à Basile de Chypre</i></td></tr>
  <tr><td>Commentaires des Pères verset par verset</td><td>Historical Christian Faith, Commentaries-Database : seulement les extraits qui renvoient à la bibliothèque ci-dessus. Les autres, dont des auteurs modernes encore sous droits, ne sont pas inclus ; quand c’était possible, un passage du même Père sur le même verset, pris dans cette bibliothèque, les remplace</td><td>Domaine public selon la source</td></tr>
  <tr><td>Lecteur PDF, Word et EPUB de la bibliothèque privée</td><td>pdf.js (Mozilla), mammoth.js, JSZip</td><td>Apache 2.0 / BSD / MIT</td></tr>
  <tr><td>Nettoyage sécurisé du HTML importé</td><td>DOMPurify (Cure53)</td><td>Apache 2.0 / MPL 2.0</td></tr>
  <tr><td>Fond de carte</td><td>Natural Earth 1:50m ; fleuves et villes antiques placés à la main</td><td>Domaine public</td></tr>
  <tr><td>Apparat du SBLGNT</td><td>Society of Biblical Literature, Logos Bible Software</td><td>CC BY 4.0</td></tr>
  <tr><td>Texte byzantin et ses variantes, Elzevir 1624, Antoniades 1904</td><td>Maurice A. Robinson, byztxt (Robinson-Pierpont 2018)</td><td>Domaine public</td></tr>
  <tr><td>Conciles : textes grecs et latins, traductions anglaises</td><td>Fourth Century Christianity (Wisconsin Lutheran College), d’après A. Hahn, <i>Bibliothek der Symbole</i> (1897), NPNF</td><td>Textes : domaine public · traductions anglaises : CC BY-NC-SA 4.0</td></tr>
  <tr><td>Sept conciles œcuméniques (325–787) : canons grecs</td><td><i>Pedalion</i> (Nicodème l’Hagiorite et Agapios, Leipzig 1800), via Wikisource grec et le projet Ember</td><td>Domaine public</td></tr>
  <tr><td>Sept conciles œcuméniques : versions latines anciennes (Éphèse, Tome de Léon, Constantinople II et III, Nicée II)</td><td><i>Conciliorum Oecumenicorum Decreta</i> (Bologne 1962), via Wikisource latin et le projet Ember</td><td>Domaine public (texte ancien)</td></tr>
  <tr><td>Conciles : définitions grecques de Constantinople II, III et Nicée II</td><td>Bibleox, <i>Πράξεις τῶν Οἰκουμενικῶν Συνόδων</i> (texte traditionnel des actes, Mansi)</td><td>Texte ancien (domaine public)</td></tr>
  <tr><td>Conciles : lettres de Cyrille à Nestorius en grec</td><td><i>Acta Conciliorum Oecumenicorum</i> I.1.1, éd. E. Schwartz (1927), via Fourth Century Christianity</td><td>Domaine public</td></tr>
  <tr><td>Conciles : lettres et définition de Chalcédoine en grec</td><td>Socrate, Théodoret et Évagre, <i>Histoires ecclésiastiques</i> (éd. Hussey/Bright, Schulze, Bidez–Parmentier), First1KGreek</td><td>CC BY-SA 4.0</td></tr>
  <tr><td>Conciles : traductions anglaises</td><td>H. R. Percival, NPNF2 14 (1900) ; C. L. Feltoe, NPNF2 12 (1895) pour le Tome de Léon</td><td>Domaine public</td></tr>
  <tr><td>Conciles : traductions françaises des sept conciles œcuméniques</td><td>Traduction automatique faite pour ce programme, à relire</td><td>—</td></tr>
  <tr><td>Traductions françaises des conciles et de la Didachè</td><td>Traduction automatique, à relire</td><td>—</td></tr>
  <tr><td>Traductions supplémentaires de la bibliothèque</td><td>Perseus, First1KGreek et Open Greek and Latin (CC BY-SA 4.0) ; Projet Gutenberg, volumes numérisés d’Internet Archive et volumes Loeb du domaine public américain, lus par OCR. Le traducteur est indiqué en tête de chaque œuvre ; la mise en face est souvent automatique.</td><td>CC BY-SA 4.0 · domaine public</td></tr>
  <tr><td>Fond de carte</td><td>Natural Earth (via world-atlas)</td><td>Domaine public</td></tr>
  <tr><td>Icônes · moteur 3D</td><td>Lucide · three.js</td><td>ISC · MIT</td></tr>
  <tr><td>Dates, lieux et cotes des manuscrits</td><td>Wikipédia en anglais, <i>List of New Testament papyri</i> et <i>List of New Testament uncials</i> (noms de lieux en français et coordonnées : ce programme)</td><td>CC BY-SA 4.0</td></tr>
  <tr><td>Apparat des éditions (NA28, NA27, Tyndale, SBL, WH, Tregelles, TR, byzantin)</td><td>STEP Bible — Translators Amalgamated Greek NT (Tyndale House)</td><td>CC BY 4.0</td></tr>
  <tr><td>Bibliothèque grecque : textes, lemmes, morphologie</td><td>GLAUx (Alek Keersmaekers), à partir de Perseus, First1K, Wikisource… Les textes à licence restrictive ou inconnue ne sont pas inclus</td><td>CC BY-SA 3.0 / 4.0, CC BY 4.0</td></tr>
  <tr><td>Bibliothèque latine</td><td>Perseus canonical-latinLit ; Corpus Scriptorum Ecclesiasticorum Latinorum (Open Greek and Latin)</td><td>CC BY-SA 4.0</td></tr>
  <tr><td>Lemmes et morphologie latins (fichier séparé lasla.sqlite)</td><td>LASLA (Université de Liège) via LiLa ; réduit à une analyse par forme</td><td>CC BY-NC-SA 4.0</td></tr>
  <tr><td>Dictionnaire latin-anglais</td><td>Lewis & Short, Perseus Digital Library</td><td>CC BY-SA</td></tr>
  <tr><td>Résumés des auteurs et des manuscrits</td><td>Wikipédia, chargés à la demande, avec lien vers l’article</td><td>CC BY-SA 4.0</td></tr>
  <tr><td>Coran : texte arabe</td><td><a href="https://tanzil.net" target="_blank" rel="noopener">Tanzil Project</a>, Uthmani 1.1, sans changement (lecture de Hafs d’après ‘Âsim) ; mot à mot et fiches de la sourate 1 rédigés pour ce programme, à relire</td><td>CC BY 3.0</td></tr>
  <tr><td>Coran : traductions</td><td>Kazimirski (1869), Wikisource en français ; Rodwell (1861), Projet Gutenberg</td><td>Domaine public</td></tr>
  <tr><td>Coran : lectures canoniques</td><td><i>qiraat</i>, QuranGallery (brouillon), résumées et traduites</td><td>CC BY 4.0</td></tr>
  <tr><td>Commentaire d’Ibn Kathîr et hadiths : texte arabe</td><td>Wikisource en arabe, extraits ; traduction automatique, à relire</td><td>CC BY-SA 4.0</td></tr>
  <tr><td>Coran : images des feuillets</td><td>The Metropolitan Museum of Art ; Cleveland Museum of Art, chargées à la demande</td><td>CC0</td></tr>
  <tr><td>Polices</td><td>Gentium, Cardo, IBM Plex Sans, Noto (licences dans le dossier fonts/licences)</td><td>SIL Open Font License 1.1</td></tr>
  </table>
  <p>Code du programme : licence publique générale GNU, version 3 ou ultérieure (GPL-3.0-or-later). Chaque source de données garde sa propre licence.</p>
  <p class="muted">Programme gratuit. Les données CC BY-NC-SA et CC BY-NC-ND ne peuvent pas être vendues.</p>
  <h3>À savoir</h3>
  <ul>
  <li>La ligne « Sens FR » donne un sens court rédigé pour ce programme ou, à défaut, le premier sens du dictionnaire Bailly, calculé sur ce PC. Elle ne tient pas compte du contexte. La ligne « Sens EN » vient de l’interlinéaire Berean et tient compte du contexte.</li>
  <li>Pour les éditions autres que le texte de base, le lemme et la morphologie sont retrouvés d’après la forme du mot : une forme ambiguë peut être mal analysée.</li>
  <li>Le Nestle-Aland 28, la Segond 21, la Bible du Semeur et la Nouvelle Édition de Genève sont sous droits et ne sont pas inclus.</li>
  <li>Les liens vers les images CSNTM sont construits d’après le numéro du manuscrit ; certains peuvent ne pas aboutir.</li>
  </ul>`;
}

// ================================================================== initialisation
async function init() {
  loadState();
  [BOOKS, LEMMAS, FORMS] = await Promise.all([load('books.json'), load('lemmas.json'), load('forms.json'), new Promise(r => document.addEventListener('DOMContentLoaded', r))]);   // la première page attend tous les scripts : ils écoutent l'événement « view »
  fillSelect($('#sel-ed'), READ_EDITIONS(), S.ed); fillSelect($('#s-ed'), READ_EDITIONS(), 'OGNT');
  const trOpts = TRANSLATIONS.map(t => [t[0], ({ fr: 'FR · ', en: 'EN · ', la: 'LA · ' })[t[2]] + t[1]]);
  fillSelect($('#sel-tr'), trOpts, S.trc); fillSelect($('#s-tr'), trOpts, 'LSG');
  if (!bookByNum(S.b)) { S.b = 43; S.c = 1; }
  // lecture
  $('#sel-book').onchange = e => { S.b = +e.target.value; S.c = 1; renderReader(); };
  $('#sel-ch').onchange = e => { S.c = +e.target.value; renderReader(); };
  $('#sel-ed').onchange = e => { S.ed = e.target.value; renderReader(); };
  $('#sel-tr').onchange = e => { S.trc = e.target.value; renderReader(); };
  $('#prev-ch').onclick = () => stepChapter(-1); $('#next-ch').onclick = () => stepChapter(1);
  $$('#mode-seg button').forEach(b => b.onclick = () => { S.mode = b.dataset.mode; renderReader(); });
  $$('#gloss-seg button').forEach(b => b.onclick = () => { S.gl = b.dataset.gl; renderReader(); });
  $('#opt-translit').onchange = e => { S.translit = e.target.checked; renderReader(); };
  $('#opt-morph').onchange = e => { S.morph = e.target.checked; renderReader(); };
  $('#opt-apcol').onchange = e => { S.apCol = e.target.checked; renderReader(); };
  $('#opt-vtr').onchange = e => { S.vtr = e.target.checked; renderReader(); };
  $('#read-opts-btn').onclick = e => { e.stopPropagation(); $('#read-opts').classList.toggle('hidden'); };
  document.addEventListener('click', e => { if (!e.target.closest('#read-opts, #read-opts-btn')) $('#read-opts').classList.add('hidden'); });
  $$('#read-opts [data-opt]').forEach(i => { i.checked = S[i.dataset.opt] !== false; i.onchange = () => { S[i.dataset.opt] = i.checked; renderReader(); }; });
  $$('#read-opts [data-opt-sel]').forEach(i => { i.value = S[i.dataset.optSel] || i.options[0].value; i.onchange = () => { S[i.dataset.optSel] = i.value; renderReader(); }; });
  // « Aller à » : référence, ou titre de péricope
  const gi = $('#goto-input'); const gl = el('div', { className: 'goto-list hidden', id: 'goto-list' }); $('#goto').appendChild(gl);
  gi.addEventListener('input', async () => {
    const q = gi.value.trim(); if (q.length < 3 || parseRef(q)) { gl.classList.add('hidden'); return; }
    const P = await pericopes(); const qq = Greek.plain(q);
    const f = P.filter(p => Greek.plain(p.fr).includes(qq) || Greek.plain(p.en).includes(qq)).slice(0, 10);
    gl.innerHTML = f.map(p => `<button type="button" data-b="${p.b}" data-c="${p.c}" data-v="${p.v}"><b>${esc(refLabel(p.b, p.c, p.v))}</b> ${esc(p.fr)}</button>`).join('') || '<div class="muted">Aucune péricope</div>';
    gl.classList.remove('hidden');
    $$('button', gl).forEach(x => x.onmousedown = ev => { ev.preventDefault(); gl.classList.add('hidden'); gi.value = ''; goRef({ b: +x.dataset.b, c: +x.dataset.c, v: +x.dataset.v }); });
  });
  gi.addEventListener('blur', () => setTimeout(() => gl.classList.add('hidden'), 150));
  // navigation
  $$('[data-ico]').forEach(b => { if (!b.title) b.title = b.textContent.trim(); b.insertAdjacentHTML('afterbegin', icon(b.dataset.ico, 18)); });
  $$('#tabs button, .side-foot button[data-view]').forEach(b => b.onclick = () => showView(b.dataset.view, { corpus: b.dataset.corpus, coll: b.dataset.coll }));
  $('#side-collapse').onclick = () => { S.side = !S.side; document.body.classList.toggle('side-min', !!S.side); saveState(); };
  document.body.classList.toggle('side-min', !!S.side);
  $('#goto').onsubmit = e => { e.preventDefault(); const r = parseRef($('#goto-input').value); if (!goRef(r)) { $('#goto-input').classList.add('bad'); setTimeout(() => $('#goto-input').classList.remove('bad'), 900); } else { $('#goto-input').value = ''; if (r.v) { Object.assign(V, { b: r.b, c: r.c, v: r.v }); } } };
  // recherche
  $$('#search-kind button').forEach(b => b.onclick = () => {
    $$('#search-kind button').forEach(x => x.classList.toggle('on', x === b));
    $('#simple-row').classList.toggle('hidden', b.dataset.kind !== 'simple');
    $('#prox-row').classList.toggle('hidden', b.dataset.kind !== 'prox');
  });
  $('#search-form').onsubmit = e => { e.preventDefault(); runSearch(); };
  let lastInput = $('#q1');
  $$('[data-kbd]').forEach(i => i.addEventListener('focus', () => { lastInput = i; }));
  Greek.buildKeyboard($('#kbd'), () => lastInput);
  Greek.buildKeyboard($('#lex-kbd'), () => $('#lex-q'));
  $('#kbd-toggle').onclick = () => $('#kbd').classList.toggle('hidden');
  $('#lex-kbd-toggle').onclick = () => $('#lex-kbd').classList.toggle('hidden');
  // variantes
  $('#v-book').onchange = e => { V.b = +e.target.value; V.c = 1; V.v = 1; renderCollation(); };
  $('#v-ch').onchange = e => { V.c = +e.target.value; V.v = 1; renderCollation(); };
  $('#v-vs').onchange = e => { V.v = +e.target.value; renderCollation(); };
  $('#v-base').onchange = e => { V.base = e.target.value; renderCollation(); };
  $('#v-only-diff').onchange = renderCollation;
  $('#v-prev').onclick = () => stepVerse(-1); $('#v-next').onclick = () => stepVerse(1);
  // manuscrits
  ['#m-kind', '#m-content', '#m-cent', '#m-sort'].forEach(s => $(s).onchange = renderMss);
  $('#m-verse-form').onsubmit = async e => {
    e.preventDefault();
    const r = parseRef($('#m-verse').value); if (!r) return;
    const vm = await load('mss/verses.json'); const bk = bookByNum(r.b);
    const vs = r.v ? Array.from({ length: (r.v2 || r.v) - r.v + 1 }, (_, i) => r.v + i) : Array.from({ length: bk.ch[r.c - 1] }, (_, i) => i + 1);
    const keys = new Set(vs.map(v => vkey(r.b, r.c, v)));
    const ids = new Set(); keys.forEach(k => (vm[k] || []).forEach(id => ids.add(id)));
    mssFilterKeys = { ids, keys, label: `${bk.fr} ${r.c}${r.v ? ':' + r.v + (r.v2 ? '-' + r.v2 : '') : ''}` };
    renderMss();
  };
  $('#m-clear').onclick = () => { mssFilterKeys = null; $('#m-verse').value = ''; renderMss(); };
  // lexique
  $('#lex-q').addEventListener('input', lexSuggest);
  $('#lex-form').onsubmit = e => { e.preventDefault(); lexSuggest(); };
  // clavier : Échap ferme la fiche
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { clearSel(); closePanel(); }

  });
  const sv = window.Prefs ? window.Prefs.get('startView', 'home') : 'home';
  const last = S.view;
  renderReader();
  showView(sv === 'last' ? (last || 'home') : sv);
}
window.TA = { wordInfo: async (v, i) => { const w = ((await edVerseWords(S.ed, S.b, S.c))[v] || [])[+i]; if (!w) return null; return { w, gloss: gloss(w, S.gl), morph: w.lat ? Greek.latMorphFr(w.m) : Greek.morphFr(w.m), lemma: w.lemma, pron: w.lat ? '' : w.tr }; }, verseText: async (b, c, v, tr) => ((await trBook(tr || S.trc, b))[c] || {})[v] || '', otText: async key => (await otSource())[0][key] || '', otLabel: async () => (await otSource())[1], OT_FR, stepChapter: d => stepChapter(d), navGo: d => navGo(d), navPush: () => navPush(), canNav: d => { const i = NAV.idx + d; return i >= 0 && i < NAV.stack.length; }, S, saveState: () => saveState(), renderReader: () => renderReader(), openVersePanel: (v, t) => openVersePanel(v, t), pericopes: () => pericopes(), trBook: (c, b) => trBook(c, b), refLabel: (b, c, v) => refLabel(b, c, v), TRANSLATIONS, showView: (v, o) => showView(v, o), goRef: r => goRef(r), parseRef: q => parseRef(q), openMs: id => { showView('mss'); openMs(id); }, BOOKS: () => BOOKS, setVariant: (b, c, v) => { Object.assign(V, { b, c, v }); showView('variants'); }, esc, load, closePanel: () => closePanel(), lemmaCandidates: q => lemmaCandidates(q), openLemmaNT: l => openLemma(l) };
init().catch(err => { document.body.insertAdjacentHTML('afterbegin', `<p class="fatal">Erreur au démarrage : ${esc(err.message)}</p>`); console.error(err); });
})();
