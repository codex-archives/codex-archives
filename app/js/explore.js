/* Frise chronologique et carte de la Méditerranée : manuscrits, auteurs grecs, auteurs latins */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const getJSON = p => fetch('data/' + p).then(r => { if (!r.ok) throw new Error(p); return r.json(); });

// ------------------------------------------------------------------ données communes
const EVENTS = [
  [-776, 'Premiers jeux Olympiques', 'Jeux olympiques antiques'], [-753, 'Fondation légendaire de Rome', 'Fondation de Rome'], [-594, 'Réformes de Solon à Athènes', 'Solon'], [-586, 'Prise de Jérusalem par Babylone', 'Siège de Jérusalem (587/586 av. J.-C.)'],
  [-509, 'Début de la République romaine', 'République romaine'], [-490, 'Bataille de Marathon', 'Bataille de Marathon'], [-480, 'Salamine et les Thermopyles', 'Bataille de Salamine'], [-431, 'Début de la guerre du Péloponnèse', 'Guerre du Péloponnèse'],
  [-399, 'Mort de Socrate', 'Procès de Socrate'], [-387, 'Platon fonde l’Académie', 'Académie de Platon'], [-335, 'Aristote fonde le Lycée', 'Aristote'], [-331, 'Fondation d’Alexandrie', 'Alexandrie'], [-323, 'Mort d’Alexandre le Grand', 'Alexandre le Grand'],
  [-280, 'Bibliothèque d’Alexandrie (vers)', 'Bibliothèque d’Alexandrie'], [-264, 'Début des guerres puniques', 'Guerres puniques'], [-167, 'Révolte des Maccabées', 'Révolte des Maccabées'], [-146, 'Destruction de Carthage et de Corinthe', 'Troisième guerre punique'],
  [-63, 'Pompée prend Jérusalem', 'Siège de Jérusalem (63 av. J.-C.)'], [-44, 'Assassinat de César', 'Assassinat de Jules César'], [-27, 'Auguste, premier empereur', 'Auguste'], [-4, 'Naissance de Jésus (vers)', 'Nativité'], [30, 'Crucifixion de Jésus (vers)', 'Crucifixion'],
  [49, 'Assemblée de Jérusalem (Ac 15)', 'Concile de Jérusalem'], [64, 'Incendie de Rome, persécution de Néron', 'Grand incendie de Rome'], [70, 'Destruction du Temple de Jérusalem', 'Siège de Jérusalem (70)'], [79, 'Éruption du Vésuve', 'Éruption du Vésuve en 79'],
  [132, 'Révolte de Bar Kokhba', 'Révolte de Bar Kokhba'], [180, 'Mort de Marc Aurèle', 'Marc Aurèle'], [250, 'Persécution de Dèce', 'Persécution de Dèce'], [303, 'Grande persécution de Dioclétien', 'Persécution de Dioclétien'], [313, 'Édit de Milan', 'Édit de Milan'],
  [325, 'Concile de Nicée', 'Premier concile de Nicée'], [330, 'Fondation de Constantinople', 'Constantinople'], [380, 'Édit de Thessalonique', 'Édit de Thessalonique'], [381, 'Concile de Constantinople', 'Premier concile de Constantinople'], [410, 'Sac de Rome par Alaric', 'Sac de Rome (410)'],
  [431, 'Concile d’Éphèse', 'Concile d’Éphèse'], [451, 'Concile de Chalcédoine', 'Concile de Chalcédoine'], [476, 'Fin de l’Empire romain d’Occident', 'Déclin de l’Empire romain d’Occident'], [529, 'Fermeture de l’école d’Athènes', 'École néoplatonicienne d’Athènes'], [553, 'IIe concile de Constantinople', 'Deuxième concile de Constantinople'],
];
const REGIONS = [
  ['ATTIQUE', 38.15, 23.6], ['BÉOTIE', 38.5, 23.0], ['PÉLOPONNÈSE', 37.4, 22.2], ['MACÉDOINE', 40.9, 22.5], ['THRACE', 41.6, 25.8], ['IONIE', 38.3, 27.6],
  ['CARIE', 37.3, 28.3], ['LYCIE', 36.6, 29.8], ['PHRYGIE', 38.9, 30.5], ['BITHYNIE', 40.6, 30.6], ['PONT', 40.9, 36.5], ['GALATIE', 39.6, 33.0], ['CAPPADOCE', 38.6, 35.3],
  ['CILICIE', 37.0, 35.2], ['SYRIE', 35.2, 37.5], ['PHÉNICIE', 33.9, 35.7], ['JUDÉE', 31.6, 35.1], ['ARABIE', 30.5, 36.5], ['MÉSOPOTAMIE', 35.5, 42.5], ['ÉGYPTE', 28.0, 30.8],
  ['CYRÉNAÏQUE', 32.2, 21.8], ['AFRIQUE', 35.3, 9.6], ['NUMIDIE', 35.8, 6.5], ['MAURÉTANIE', 34.4, -2.5], ['HISPANIE', 40.2, -4.0], ['GAULE', 46.5, 2.5],
  ['ITALIE', 42.6, 12.9], ['SICILE', 37.5, 14.2], ['GRANDE-GRÈCE', 39.6, 16.6], ['DALMATIE', 44.0, 17.5], ['ÉPIRE', 39.5, 20.6], ['CRÈTE', 35.2, 24.9],
  ['CHYPRE', 35.0, 33.2], ['GERMANIE', 51.5, 10.5], ['BRETAGNE', 52.5, -1.5], ['DACIE', 45.8, 24.5], ['ARMÉNIE', 40.0, 43.5], ['ASIE', 39.0, 28.0],
  ['LUSITANIE', 39.5, -8.0], ['CALÉDONIE', 57.0, -4.3], ['HIBERNIE', 53.2, -8.0], ['PANNONIE', 46.8, 18.2], ['NORIQUE', 47.4, 14.0], ['RHÉTIE', 47.0, 10.4], ['MÉSIE', 43.4, 23.5],
  ['SARMATIE', 50.0, 31.0], ['SCYTHIE', 47.5, 40.0], ['COLCHIDE', 42.2, 42.0], ['IBÉRIE (Caucase)', 41.7, 44.8], ['MÉDIE', 35.0, 48.0], ['PERSE', 30.0, 53.0], ['PARTHIE', 36.5, 56.5],
  ['BACTRIANE', 36.8, 67.0], ['SOGDIANE', 40.0, 66.0], ['INDE', 27.0, 75.0], ['ARABIE HEUREUSE', 17.5, 46.0], ['NUBIE', 19.5, 32.5], ['ÉTHIOPIE', 12.5, 38.5], ['LIBYE', 28.5, 17.0], ['GÉTULIE', 30.5, 3.0], ['ASSYRIE', 36.5, 44.0], ['BABYLONIE', 32.2, 45.0],
];
const SEAS = [['Mare Nostrum (Méditerranée)', 34.6, 18.0], ['Pont-Euxin (mer Noire)', 43.2, 34.5], ['Mer Égée', 38.8, 25.0], ['Océan Atlantique', 42.0, -18.0], ['Mer Adriatique', 43.0, 15.3], ['Mer Tyrrhénienne', 40.0, 12.0], ['Mer Ionienne', 37.5, 19.0],
  ['Propontide', 40.7, 28.0], ['Palus Méotide', 46.0, 36.6], ['Mer Hyrcanienne (Caspienne)', 41.5, 50.8], ['Golfe Persique', 27.0, 51.0], ['Mer Rouge (mer Érythrée)', 21.0, 38.5], ['Océan Indien', 12.0, 62.0], ['Océan germanique', 56.0, 3.5]];
let DATA = null;
async function data() {
  if (DATA) return DATA;
  let [authors, mss, base, councils] = await Promise.all([getJSON('geo/authors.json'), getJSON('mss/index.json'), getJSON('geo/basemap.json'), getJSON('geo/councils.json').catch(() => [])]);
  const A = Object.entries(authors).map(([id, a]) => ({ id: +id, ...a, kind: a.lang === 'lat' ? 'lat' : 'grc' }));
  const M = Object.entries(mss).map(([id, m]) => ({ id, ...m, kind: 'mss', range: m.range || null, origin: msOrigin(id, m) }));
  const C = councils.map(c => ({ ...c, kind: 'conc', fr: `${/Latran/.test(c.place) ? 'Concile du ' : /^[AEIOUÉ]/.test(c.place) ? 'Concile d’' : 'Concile de '}${c.place} (${c.year})` }));
  DATA = { A, M, base, C };
  return DATA;
}
const siglum = id => id.startsWith('P') ? '𝔓' + id.slice(1) : ({ '01': 'א 01', '02': 'A 02', '03': 'B 03', '04': 'C 04', '05': 'D 05', '032': 'W 032', '029': 'T 029' })[id] || id;
const MS_WIKI = { '01': 'Codex Sinaiticus', '02': 'Codex Alexandrinus', '03': 'Codex Vaticanus', '04': 'Codex Ephraemi Rescriptus', '05': 'Codex Bezae', '032': 'Codex Washingtonianus', '029': 'Codex Borgianus' };
const msWiki = id => MS_WIKI[id] || (id.startsWith('P') ? 'Papyrus ' + id.slice(1) : 'Onciale ' + id);
function msOrigin(id, m) {
  const s = (m.places || []).map(p => `${p.inst} ${p.shelf}`).join(' ');
  if (id === '01') return { place: 'Monastère Sainte-Catherine du Sinaï (lieu de découverte)', lat: 28.56, lon: 33.98 };
  if (/Oxy/.test(s)) return { place: 'Oxyrhynque, Égypte (lieu de découverte)', lat: 28.54, lon: 30.65 };
  if (/Bodmer|Bodmeriana/.test(s)) return { place: 'Haute-Égypte, région de Dishna (papyrus Bodmer)', lat: 26.12, lon: 32.47 };
  if (/Chester Beatty/.test(s)) return { place: 'Égypte (papyrus Chester Beatty, lieu exact inconnu)', lat: 29.31, lon: 30.84 };
  if (/Mich/.test(s)) return { place: 'Égypte, Fayoum (papyrus du Michigan)', lat: 29.45, lon: 30.9 };
  if (id.startsWith('P')) return { place: 'Égypte (très probable, comme presque tous les papyrus)', lat: 28.9, lon: 30.9, approx: true };
  return null;
}
const yearLabel = y => y < 0 ? `${-y} av. J.-C.` : `${y}`;
const range = (s, e) => s == null ? '' : (s === e || e == null) ? yearLabel(s) : (s < 0 && e < 0) ? `${-s}–${-e} av. J.-C.` : `${yearLabel(s)} – ${yearLabel(e)}`;
const cent = y => y < 0 ? -Math.ceil(-y / 100) : Math.floor((y - 1) / 100) + 1;

// ------------------------------------------------------------------ fiche (frise et carte)
const wikiCache = {};
// la page notée ou rien : une recherche tombait parfois sur un autre sujet
async function wikiSummary(title, lang = 'fr') {
  if (!title) return null;
  title = title.replace(/’/g, "'");
  const key = `wiki3:${lang}:${title}`;
  if (wikiCache[key]) return wikiCache[key];
  try { const c = localStorage.getItem(key); if (c) return (wikiCache[key] = JSON.parse(c)); } catch (e) { /* rien */ }
  const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`, { signal: ctrl.signal });
    if (!r.ok) return r.status === 404 ? null : { offline: true };
    const j = await r.json();
    const out = { title: j.title, extract: j.extract, url: j.content_urls && j.content_urls.desktop && j.content_urls.desktop.page };
    if (!out.extract) return null;
    wikiCache[key] = out; try { localStorage.setItem(key, JSON.stringify(out)); } catch (e) { /* plein */ }
    return out;
  } catch (e) { return { offline: true }; } finally { clearTimeout(tm); }
}
async function wikiBlock(box, title, lang) {
  const el = $('.wiki', box); if (!el) return;
  if (!title) { el.innerHTML = ''; return; }
  window.Loader.show(el, '', 'sm');
  const w = await wikiSummary(title, lang);
  if (!w) { el.innerHTML = '<p class="muted">Pas de résumé Wikipédia trouvé.</p>'; return; }
  if (w.offline) { el.innerHTML = '<p class="muted">Résumé Wikipédia indisponible (pas de connexion internet). Il sera gardé sur ce PC dès la première consultation en ligne.</p>'; return; }
  if (!/^https:\/\/[a-z-]+\.wikipedia\.org\//.test(w.url || '')) w.url = 'https://fr.wikipedia.org/';
  el.innerHTML = `<div class="wiki-txt">${esc(w.extract)}</div><a class="ext-link" href="${esc(w.url)}" target="_blank" rel="noopener">${icon('external-link', 13)} Lire l’article « ${esc(w.title)} » sur Wikipédia</a><p class="muted small-note">Texte : Wikipédia, CC BY-SA 4.0</p>`;
}
function infoAuthor(box, a) {
  box.innerHTML = `<button class="info-x" title="Fermer">${icon('x', 16)}</button>
    <div class="info-kind ${a.kind}">${a.kind === 'lat' ? 'Auteur latin' : 'Auteur grec'}</div>
    <h3>${esc(a.fr)}</h3>
    <dl class="info-dl"><dt>Époque</dt><dd>${esc(range(a.s, a.e))}</dd>${a.place ? `<dt>Origine</dt><dd>${esc(a.place)} <span class="muted">· ${esc(a.region)}</span>${a.approx ? ' <span class="muted">(lieu approximatif)</span>' : ''}</dd>` : ''}</dl>
    <div class="info-works"></div><div class="wiki"></div>`;
  $('.info-x', box).onclick = () => { box.innerHTML = ''; box.classList.remove('open'); };
  box.classList.add('open');
  if (window.lib) window.lib.call('works', { author_id: a.id }).then(ws => {
    if (!ws || ws.error || !ws.length) return;
    $('.info-works', box).innerHTML = `<h4>${ws.length} œuvre${ws.length > 1 ? 's' : ''} dans la bibliothèque</h4>` + ws.slice(0, 30).map(w => `<button class="info-w" data-id="${w.id}">${icon('book-open', 14)} ${esc(w.title)}</button>`).join('') + (ws.length > 30 ? `<p class="muted">… et ${ws.length - 30} autres</p>` : '');
    $$('.info-w', box).forEach(b => b.onclick = () => window.LibUI.openWork(+b.dataset.id, 0));
  });
  wikiBlock(box, a.wiki, 'fr');
}
function infoMs(box, m) {
  const places = (m.places || []).map(p => `<li>${esc(p.inst)}, ${esc(p.city)} <span class="muted">(${esc(p.shelf)})</span></li>`).join('');
  box.innerHTML = `<button class="info-x" title="Fermer">${icon('x', 16)}</button>
    <div class="info-kind mss">Manuscrit du Nouveau Testament</div>
    <h3>${esc(siglum(m.id))}</h3>
    <dl class="info-dl"><dt>Date</dt><dd>${esc(m.date || '?')}</dd><dt>Versets conservés</dt><dd>${(m.n || 0).toLocaleString('fr-FR')}</dd>
    ${m.origin ? `<dt>Provenance</dt><dd>${esc(m.origin.place)}</dd>` : ''}</dl>
    <h4>Lieu de conservation</h4><ul class="info-places">${places}</ul>
    <div class="info-actions"><button class="ghost" id="info-open-ms">${icon('scroll-text', 14)} Ouvrir la fiche du manuscrit</button></div>
    <div class="wiki"></div>`;
  $('.info-x', box).onclick = () => { box.innerHTML = ''; box.classList.remove('open'); };
  $('#info-open-ms', box).onclick = () => window.TA.openMs(m.id);
  box.classList.add('open');
  wikiBlock(box, msWiki(m.id), 'fr');
}
function infoCouncil(box, c) {
  box.innerHTML = `<button class="info-x" title="Fermer">${icon('x', 16)}</button><div class="info-kind conc">Concile</div><h3>${esc(c.fr)}</h3>
    <dl class="info-dl"><dt>Année</dt><dd>${c.year}</dd><dt>Lieu</dt><dd>${esc(c.place)} <span class="muted">· ${esc(c.region)}</span></dd>${c.ecum ? `<dt>Rang</dt><dd>${c.ecum === 1 ? '1ᵉʳ' : c.ecum + 'ᵉ'} concile œcuménique</dd>` : ''}</dl>
    ${c.docs.length ? `<h4>Documents dans la bibliothèque</h4>${c.docs.map((d, i) => `<button class="info-w" data-a="${c.id}" data-i="${i}">${icon('landmark', 14)} ${esc(d)}</button>`).join('')}` : ''}
    <div class="wiki"></div>`;
  $('.info-x', box).onclick = () => { box.innerHTML = ''; box.classList.remove('open'); };
  box.classList.add('open');
  $$('.info-w[data-a]', box).forEach(b => b.onclick = () => window.lib && window.lib.call('works', { author_id: c.id, coll: 'councils' }).then(ws => { const w = ws && (ws.find(w => w.title === c.docs[+b.dataset.i]) || ws[0]); if (w) window.LibUI.openWork(w.id, 0); }));
  wikiBlock(box, c.wiki, 'fr');
}
function infoEvent(box, ev) {
  box.innerHTML = `<button class="info-x" title="Fermer">${icon('x', 16)}</button><div class="info-kind ev">Repère historique</div><h3>${esc(ev[1])}</h3><p>${esc(yearLabel(ev[0]))}</p><div class="wiki"></div>`;
  $('.info-x', box).onclick = () => { box.innerHTML = ''; box.classList.remove('open'); };
  box.classList.add('open');
  wikiBlock(box, ev[2], 'fr');
}

// ================================================================== FRISE
const TL = { ppy: 0.9, min: -850, max: 1550, fit: 900, built: false, layers: new Set(['mss', 'grc', 'lat', 'ev', 'conc']), filter: '' };
async function timeline() {
  const { A, M } = await data();
  const box = $('#tl');
  if (!TL.built) {
    TL.built = true;
    $$('#tl-layers input').forEach(i => i.onchange = () => { i.checked ? TL.layers.add(i.value) : TL.layers.delete(i.value); drawTL(); });
    let tm; $('#tl-filter').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { TL.filter = e.target.value; drawTL(); }, 200); };
    $('#tl-zin').innerHTML = icon('zoom-in', 16); $('#tl-zout').innerHTML = icon('zoom-out', 16);
    $('#tl-zin').onclick = () => zoomTL(1.5); $('#tl-zout').onclick = () => zoomTL(1 / 1.5);
    $('#tl-reset').onclick = () => { TL.ppy = Math.max(.3, (box.clientWidth - 40) / (TL.fit - TL.min)); drawTL(); box.scrollLeft = 0; };
    box.addEventListener('wheel', e => { if (!e.ctrlKey && Math.abs(e.deltaY) < Math.abs(e.deltaX) * 2 && !e.altKey) return; e.preventDefault(); zoomTL(e.deltaY < 0 ? 1.25 : 0.8, e.clientX); }, { passive: false });
    let drag = null;
    box.addEventListener('mousedown', e => { if (e.target.closest('.tl-item')) return; drag = { x: e.clientX, y: e.clientY, l: box.scrollLeft, t: box.scrollTop }; box.classList.add('drag'); });
    window.addEventListener('mousemove', e => { if (!drag) return; box.scrollLeft = drag.l - (e.clientX - drag.x); box.scrollTop = drag.t - (e.clientY - drag.y); });
    window.addEventListener('mouseup', () => { drag = null; box.classList.remove('drag'); });
    TL.ppy = Math.max(.3, (box.clientWidth - 40) / (TL.fit - TL.min));
    $('#tl-info').innerHTML = `<div class="info-help">${icon('calendar-range', 22)}<p>Clique sur un auteur, un manuscrit ou un repère pour voir sa fiche.</p><p class="muted">Molette + Ctrl (ou les boutons) pour zoomer, glisser pour se déplacer.</p></div>`;
  }
  drawTL();
}
function zoomTL(f, clientX) {
  const box = $('#tl'), r = box.getBoundingClientRect();
  const ax = clientX != null ? clientX - r.left : box.clientWidth / 2;
  const year = (box.scrollLeft + ax - 20) / TL.ppy + TL.min;
  TL.ppy = Math.min(30, Math.max(.3, TL.ppy * f));
  drawTL();
  box.scrollLeft = (year - TL.min) * TL.ppy + 20 - ax;
}
function drawTL() {
  const { A, M } = DATA;
  const box = $('#tl'), X = y => 20 + (y - TL.min) * TL.ppy, W = X(TL.max) + 220;
  const f = (window.Greek ? Greek.plain : s => s.toLowerCase())(TL.filter || '');
  const match = s => !f || (window.Greek ? Greek.plain(s) : s.toLowerCase()).includes(f);
  const sections = [];
  if (TL.layers.has('ev')) sections.push({ key: 'ev', title: 'Repères historiques', items: EVENTS.filter(e => match(e[1])).map(e => ({ s: e[0], e: e[0], label: e[1], ref: EVENTS.indexOf(e), kind: 'ev' })) });
  if (TL.layers.has('conc')) sections.push({ key: 'conc', title: 'Conciles', items: DATA.C.filter(c => match(c.fr)).map(c => ({ s: c.year, e: c.year, label: c.fr, ref: c.id, kind: 'conc' })) });
  if (TL.layers.has('mss')) sections.push({ key: 'mss', title: 'Manuscrits du Nouveau Testament', items: M.filter(m => m.range && match(siglum(m.id) + ' ' + (m.loc || ''))).sort((a, b) => a.range[0] - b.range[0]).map(m => ({ s: m.range[0], e: m.range[1], label: siglum(m.id), ref: m.id, kind: 'mss' })) });
  if (TL.layers.has('grc')) sections.push({ key: 'grc', title: 'Auteurs grecs', items: A.filter(a => a.kind === 'grc' && a.s != null && match(a.fr + ' ' + (a.place || ''))).sort((a, b) => a.s - b.s || a.e - b.e).map(a => ({ s: a.s, e: a.e ?? a.s, label: a.fr, ref: a.id, kind: 'grc' })) });
  if (TL.layers.has('lat')) sections.push({ key: 'lat', title: 'Auteurs latins', items: A.filter(a => a.kind === 'lat' && a.s != null && match(a.fr + ' ' + (a.place || ''))).sort((a, b) => a.s - b.s).map(a => ({ s: a.s, e: a.e ?? a.s, label: a.fr, ref: a.id, kind: 'lat' })) });
  // axe
  const step = [10, 25, 50, 100, 200, 500].find(st => st * TL.ppy >= 64) || 500;
  let axis = '';
  for (let y = Math.ceil(TL.min / step) * step; y <= TL.max; y += step) {
    const major = y % 100 === 0 || step >= 100;
    axis += `<div class="tl-tick ${major ? 'major' : ''}" style="left:${X(y)}px"><span>${y === 0 ? '1' : y < 0 ? -y + ' av.' : y}</span></div>`;
  }
  let html = `<div class="tl-inner" style="width:${W}px"><div class="tl-axis">${axis}</div><div class="tl-now" style="left:${X(1)}px" title="Début de l’ère chrétienne"></div>`;
  let top = 34;
  const RH = 24;
  for (const sec of sections) {
    const rows = [];
    for (const it of sec.items) {
      const x0 = X(it.s), x1 = Math.max(X(it.e), x0 + 6), lw = it.label.length * 7 + 12;
      const end = (it.kind === 'ev' || it.kind === 'conc' ? x0 + 12 : x1 + 5) + lw;
      let r = rows.findIndex(last => last + 6 < x0); if (r < 0) { rows.push(0); r = rows.length - 1; }
      rows[r] = end; it.x0 = x0; it.x1 = x1; it.row = r;
    }
    html += `<div class="tl-sec" style="top:${top}px;width:${W}px"><span class="tl-sec-t ${sec.key}">${esc(sec.title)} <small>${sec.items.length}</small></span></div>`;
    top += 26;
    for (const it of sec.items) {
      const y = top + it.row * RH;
      html += it.kind === 'ev'
         ? `<button class="tl-item ${it.kind}" data-k="${it.kind}" data-ref="${it.ref}" style="left:${it.x0 - 5}px;top:${y}px" title="${esc(yearLabel(it.s))}"><i></i><span>${esc(it.label)}</span></button>`
        : `<button class="tl-item ${it.kind}" data-k="${it.kind}" data-ref="${esc(it.ref)}" style="left:${it.x0}px;top:${y}px" title="${esc(it.label)} — ${esc(range(it.s, it.e))}"><i style="width:${it.x1 - it.x0}px"></i><span>${esc(it.label)}</span></button>`;
    }
    top += Math.max(1, rows.length) * RH + 14;
  }
  html += '</div>';
  box.innerHTML = html;
  $('.tl-inner', box).style.height = top + 'px';
  $$('.tl-item', box).forEach(b => b.onclick = () => {
    $$('.tl-item.sel', box).forEach(x => x.classList.remove('sel')); b.classList.add('sel');
    const info = $('#tl-info'), k = b.dataset.k, r = b.dataset.ref;
    if (k === 'ev') infoEvent(info, EVENTS[+r]);
    else if (k === 'conc') infoCouncil(info, DATA.C.find(c => c.id === +r));
    else if (k === 'mss') infoMs(info, DATA.M.find(m => m.id === r));
    else infoAuthor(info, DATA.A.find(a => a.id === +r));
  });
}

// ================================================================== CARTE
const MP = { built: false, k: 1, tx: 0, ty: 0, layers: new Set(['mss', 'grc', 'lat', 'conc', 'reg', 'cit']), filter: '', cent: '', msMode: 'kept' };
async function map() {
  const { base } = await data();
  if (!MP.built) {
    MP.built = true;
    const sel = $('#map-cent');
    for (let c = -8; c <= 9; c++) if (c) sel.add(new Option(c < 0 ? `${roman(-c)}e siècle av. J.-C.` : `${roman(c)}e siècle`, c));
    sel.onchange = () => { MP.cent = sel.value; drawMap(); };
    $$('#map-layers input').forEach(i => i.onchange = () => { i.checked ? MP.layers.add(i.value) : MP.layers.delete(i.value); drawMap(); });
    let tm; $('#map-filter').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { MP.filter = e.target.value; drawMap(); }, 200); };
    $('#map-zin').innerHTML = icon('zoom-in', 16); $('#map-zout').innerHTML = icon('zoom-out', 16);
    $('#map-zin').onclick = () => zoomMap(1.5); $('#map-zout').onclick = () => zoomMap(1 / 1.5);
    $('#map-reset').onclick = () => { fitMap(); applyMap(); };
    $('#map-layers').insertAdjacentHTML('beforeend', `<label class="chip-check">Manuscrits : <select id="map-msmode"><option value="kept">lieu de conservation</option><option value="origin">lieu de découverte (si connu)</option></select></label><span class="muted map-note" id="map-note"></span>`);
    $('#map-msmode').onchange = e => { MP.msMode = e.target.value; drawMap(); };
    const el = $('#map');
    el.innerHTML = `<svg id="map-svg" viewBox="0 0 ${el.clientWidth} ${el.clientHeight}"><defs></defs>
      <rect class="map-sea" width="100%" height="100%"/><g id="map-g"><path class="map-grat" d="${base.grat || ''}"/><path class="map-land" d="${base.land}"/>
      <g id="map-rivers">${Object.entries(base.rivers || {}).map(([n, d]) => `<path class="map-river" d="${d}"><title>${esc(n)}</title></path>`).join('')}</g>
      <g id="map-labels"></g><g id="map-marks"></g><g id="map-cities">${(base.cities || []).map(([n, x, y, r]) => `<g class="city r${r}" data-r="${r}"><circle cx="${x}" cy="${y}" r="2"/><text x="${x}" y="${y}">${esc(n)}</text></g>`).join('')}</g></g></svg>`;
    let wz = null;   // molette : les crans reçus pendant une image sont regroupés, un seul rendu par image
    el.addEventListener('wheel', e => { e.preventDefault(); const r = el.getBoundingClientRect(); const f = e.deltaY < 0 ? 1.2 : 1 / 1.2;
      if (wz) { wz.f *= f; wz.x = e.clientX - r.left; wz.y = e.clientY - r.top; return; }
      wz = { f, x: e.clientX - r.left, y: e.clientY - r.top }; requestAnimationFrame(() => { const z = wz; wz = null; zoomMap(z.f, z.x, z.y); }); }, { passive: false });
    let drag = null;
    el.addEventListener('mousedown', e => { if (e.target.closest('.mk')) return; drag = { x: e.clientX, y: e.clientY, tx: MP.tx, ty: MP.ty }; el.classList.add('drag'); });
    let pf = 0;      // glisser : seule la translation change, on ne recalcule pas la taille des repères (un rendu par image)
    window.addEventListener('mousemove', e => { if (!drag) return; MP.tx = drag.tx + e.clientX - drag.x; MP.ty = drag.ty + e.clientY - drag.y;
      if (!pf) pf = requestAnimationFrame(() => { pf = 0; const g = $('#map-g'); if (g) g.setAttribute('transform', `translate(${MP.tx},${MP.ty}) scale(${MP.k})`); }); });
    window.addEventListener('mouseup', () => { drag = null; el.classList.remove('drag'); });
    new ResizeObserver(() => { $('#map-svg').setAttribute('viewBox', `0 0 ${el.clientWidth} ${el.clientHeight}`); }).observe(el);
    fitMap();
    $('#map-info').innerHTML = `<div class="info-help">${icon('map-pinned', 22)}<p>Clique sur un point pour voir les auteurs ou les manuscrits de ce lieu, puis sur un nom pour sa fiche et son résumé Wikipédia.</p>
      <p class="legend-map"><span><i class="dot d-grc"></i> auteur grec</span><span><i class="dot d-lat"></i> auteur latin</span><span><i class="dot d-mss"></i> manuscrit</span><span><i class="dot d-conc"></i> concile</span></p><p class="muted">Molette pour zoomer, glisser pour se déplacer. La taille d’un point dépend du nombre d’entrées.</p></div>`;
  }
  drawMap();
}
function roman(n) { const m = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of m) while (n >= v) { s += r; n -= v; } return s; }
const proj = (lat, lon) => { const b = DATA.base; return [(lon - b.B.lon0) * b.K * b.C, (b.B.lat1 - lat) * b.K]; };
function fitMap() {
  const el = $('#map'), b = DATA.base;
  // cadrage initial : bassin méditerranéen
  const [x0, y0] = proj(46, -8), [x1, y1] = proj(27, 42);
  MP.k = Math.min(el.clientWidth / (x1 - x0), el.clientHeight / (y1 - y0));
  MP.tx = -x0 * MP.k + (el.clientWidth - (x1 - x0) * MP.k) / 2; MP.ty = -y0 * MP.k + (el.clientHeight - (y1 - y0) * MP.k) / 2;
}
function zoomMap(f, cx, cy) {
  const el = $('#map'); if (cx == null) { cx = el.clientWidth / 2; cy = el.clientHeight / 2; }
  const k2 = Math.min(40, Math.max(.1, MP.k * f)); f = k2 / MP.k;
  MP.tx = cx - (cx - MP.tx) * f; MP.ty = cy - (cy - MP.ty) * f; MP.k = k2; applyMap();
}
function applyMap() {
  const g = $('#map-g'); if (!g) return;
  g.setAttribute('transform', `translate(${MP.tx},${MP.ty}) scale(${MP.k})`);
  $$('.mk', g).forEach(m => { const r = +m.dataset.r; m.setAttribute('r', r / MP.k); m.setAttribute('stroke-width', 1.4 / MP.k); });
  $$('.map-lbl', g).forEach(t => { t.setAttribute('font-size', +t.dataset.fs / MP.k); if (t.classList.contains('reg')) t.style.display = MP.k < 1.1 && !t.classList.contains('big') ? 'none' : ''; });
  $$('.mk-lbl', g).forEach(t => { t.setAttribute('font-size', 11 / MP.k); t.style.display = MP.k > 1.6 ? '' : 'none'; });
  $('.map-land').setAttribute('stroke-width', .8 / MP.k);
  const gr = $('.map-grat'); if (gr) gr.setAttribute('stroke-width', .6 / MP.k);
  $$('.map-river').forEach(r => r.setAttribute('stroke-width', Math.max(.6, 1.6 / Math.sqrt(MP.k)) / MP.k * Math.min(2.2, MP.k)));
  const showCity = MP.layers.has('cit'); const rv = $('#map-rivers'); if (rv) rv.style.display = showCity ? '' : 'none';
  $$('#map-cities .city').forEach(c => {
    const r = +c.dataset.r; const on = showCity && (r === 1 || (r === 2 && MP.k > .75) || (r === 3 && MP.k > 1.5));
    c.style.display = on ? '' : 'none'; if (!on) return;
    const ci = c.firstChild, t = c.lastChild; ci.setAttribute('r', (r === 1 ? 3.2 : 2.4) / MP.k); ci.setAttribute('stroke-width', 1 / MP.k);
    t.setAttribute('font-size', (r === 1 ? 12.5 : 11) / MP.k); t.setAttribute('dx', 5 / MP.k); t.setAttribute('dy', -4 / MP.k);
  });
}
function drawMap() {
  const { A, M } = DATA;
  const f = MP.filter ? Greek.plain(MP.filter) : '';
  const match = s => !f || Greek.plain(s).includes(f);
  const inCent = (s, e) => { if (!MP.cent) return true; const c = +MP.cent; const cs = c < 0 ? c * 100 : (c - 1) * 100 + 1, ce = c < 0 ? (c + 1) * 100 - 1 : c * 100; return s != null && s <= ce && (e ?? s) >= cs; };
  const groups = new Map();
  const add = (key, lat, lon, name, item) => { if (!groups.has(key)) groups.set(key, { lat, lon, name, items: [] }); groups.get(key).items.push(item); };
  for (const a of A) {
    if (!a.lat || !MP.layers.has(a.kind) || !inCent(a.s, a.e) || !match(a.fr + ' ' + a.place + ' ' + a.region)) continue;
    add(`${a.kind}:${a.place}`, a.lat, a.lon, `${a.place} (${a.region})`, { kind: a.kind, ref: a.id, label: a.fr });
  }
  if (MP.layers.has('conc')) for (const c of DATA.C) {
    if (!inCent(c.year, c.year) || !match(c.fr + ' ' + c.region)) continue;
    add(`conc:${c.place}`, c.lat, c.lon, `${c.place} (${c.region})`, { kind: 'conc', ref: c.id, label: c.fr });
  }
  if (MP.layers.has('mss')) for (const m of M) {
    if (m.range && !inCent(m.range[0], m.range[1])) continue;
    if (MP.cent && !m.range) continue;
    if (!match(siglum(m.id) + ' ' + (m.loc || '') + ' ' + (m.origin ? m.origin.place : ''))) continue;
    if (MP.msMode === 'origin') { if (m.origin) add(`mss:${m.origin.place}`, m.origin.lat, m.origin.lon, m.origin.place, { kind: 'mss', ref: m.id, label: siglum(m.id) }); }
    else for (const p of m.places || []) if (p.geo) add(`mss:${p.city}`, p.geo[0], p.geo[1], `${p.city} — ${p.inst}`, { kind: 'mss', ref: m.id, label: siglum(m.id) });
  }
  const off = { grc: [-4, 0], lat: [4, 0], mss: [0, 5], conc: [0, -5] };
  let marks = '';
  const list = [...groups.values()].sort((a, b) => b.items.length - a.items.length);
  for (const [i, g] of list.entries()) {
    const [x, y] = proj(g.lat, g.lon), kind = g.items[0].kind, o = off[kind];
    const r = 4 + Math.sqrt(g.items.length) * 2.6;
    marks += `<circle class="mk ${kind}" data-g="${i}" data-r="${r}" cx="${x + o[0] / 2}" cy="${y + o[1] / 2}" r="${r}"><title>${esc(g.name)} : ${g.items.length}</title></circle>`;
    if (g.items.length >= 3 || MP.k > 3) marks += `<text class="mk-lbl" x="${x + o[0] / 2 + r / 2 + 2}" y="${y + o[1] / 2 - r / 2}">${esc(g.name.split(/[(—,]/)[0].trim())}</text>`;
  }
  $('#map-marks').innerHTML = marks;
  { const nm = M.length, np = M.filter(m => MP.msMode === 'origin' ? m.origin : (m.places || []).some(p => p.geo)).length, na = Object.values(DATA.A).filter(a => !a.lat).length; const nt = $('#map-note'); if (nt) nt.textContent = `${np} / ${nm} manuscrits localisés · ${na} auteurs ou textes sans lieu connu`; }
  let lbl = '';
  if (MP.layers.has('reg')) {
    const BIG = new Set(['GAULE', 'HISPANIE', 'GERMANIE', 'ITALIE', 'ÉGYPTE', 'ARABIE', 'SYRIE', 'PERSE', 'SARMATIE', 'SCYTHIE', 'LIBYE', 'BRETAGNE', 'ASIE', 'MÉSOPOTAMIE', 'INDE', 'ÉTHIOPIE', 'ARABIE HEUREUSE', 'DACIE', 'AFRIQUE', 'MAURÉTANIE']);
    REGIONS.forEach(([n, lat, lon]) => { const [x, y] = proj(lat, lon); lbl += `<text class="map-lbl reg${BIG.has(n) ? ' big' : ''}" data-fs="12" x="${x}" y="${y}" text-anchor="middle">${esc(n)}</text>`; });
    SEAS.forEach(([n, lat, lon]) => { const [x, y] = proj(lat, lon); lbl += `<text class="map-lbl sea" data-fs="15" x="${x}" y="${y}" text-anchor="middle">${esc(n)}</text>`; });
  }
  $('#map-labels').innerHTML = lbl;
  $$('#map-marks .mk').forEach(c => c.onclick = () => placePanel(list[+c.dataset.g]));
  applyMap();
}
function placePanel(g) {
  const box = $('#map-info');
  const lab = { conc: 'Conciles', grc: 'Auteurs grecs', lat: 'Auteurs latins', mss: MP.msMode === 'origin' ? 'Manuscrits trouvés ici' : 'Manuscrits conservés ici' };
  box.innerHTML = `<button class="info-x" title="Fermer">${icon('x', 16)}</button><div class="info-kind place">Lieu</div><h3>${esc(g.name)}</h3>
    <h4>${lab[g.items[0].kind]} (${g.items.length})</h4><div class="place-list">${g.items.map(it => `<button class="info-w" data-k="${it.kind}" data-ref="${esc(it.ref)}"><span class="dot d-${it.kind}"></span> ${esc(it.label)}</button>`).join('')}</div>
    <div class="place-detail"></div>`;
  box.classList.add('open');
  $('.info-x', box).onclick = () => { box.innerHTML = ''; box.classList.remove('open'); };
  $$('.place-list .info-w', box).forEach(b => b.onclick = () => {
    const d = $('.place-detail', box);
    if (b.dataset.k === 'mss') infoMs(d, DATA.M.find(m => m.id === b.dataset.ref)); else if (b.dataset.k === 'conc') infoCouncil(d, DATA.C.find(c => c.id === +b.dataset.ref)); else infoAuthor(d, DATA.A.find(a => a.id === +b.dataset.ref));
    $('.info-x', d).onclick = () => { d.innerHTML = ''; };
    d.scrollIntoView({ block: 'nearest' });
  });
}
window.Explore = { timeline, map, wikiSummary, msWiki: id => msWiki(id) };
})();
