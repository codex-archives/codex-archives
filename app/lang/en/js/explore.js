/* Frise chronologique et carte de la Méditerranée : manuscrits, auteurs grecs, auteurs latins */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const getJSON = p => fetch('data/' + p).then(r => { if (!r.ok) throw new Error(p); return r.json(); });

// ------------------------------------------------------------------ données communes
const EVENTS = [
  [-776, 'First Olympic Games', 'Ancient Olympic Games'], [-753, 'Legendary founding of Rome', 'Founding of Rome'], [-594, 'Solon’s reforms in Athens', 'Solon'], [-586, 'Babylon captures Jerusalem', 'Siege of Jerusalem (587 BC)'],
  [-509, 'Beginning of the Roman Republic', 'Roman Republic'], [-490, 'Battle of Marathon', 'Battle of Marathon'], [-480, 'Salamis and Thermopylae', 'Battle of Salamis'], [-431, 'Start of the Peloponnesian War', 'Peloponnesian War'],
  [-399, 'Death of Socrates', 'Trial of Socrates'], [-387, 'Plato founds the Academy', 'Platonic Academy'], [-335, 'Aristotle founds the Lyceum', 'Aristotle'], [-331, 'Founding of Alexandria', 'Alexandria'], [-323, 'Death of Alexander the Great', 'Alexander the Great'],
  [-280, 'Library of Alexandria (c.)', 'Library of Alexandria'], [-264, 'Start of the Punic Wars', 'Punic Wars'], [-167, 'Maccabean Revolt', 'Maccabean Revolt'], [-146, 'Destruction of Carthage and Corinth', 'Third Punic War'],
  [-63, 'Pompey takes Jerusalem', 'Siege of Jerusalem (63 BC)'], [-44, 'Assassination of Caesar', 'Assassination of Julius Caesar'], [-27, 'Augustus, first emperor', 'Augustus'], [-4, 'Birth of Jesus (c.)', 'Nativity of Jesus'], [30, 'Crucifixion of Jesus (c.)', 'Crucifixion of Jesus'],
  [49, 'Council of Jerusalem (Acts 15)', 'Council of Jerusalem'], [64, 'Fire of Rome, Nero’s persecution', 'Great Fire of Rome'], [70, 'Destruction of the Temple in Jerusalem', 'Siege of Jerusalem (70 CE)'], [79, 'Eruption of Vesuvius', 'Eruption of Mount Vesuvius in 79 AD'],
  [132, 'Bar Kokhba Revolt', 'Bar Kokhba Revolt'], [180, 'Death of Marcus Aurelius', 'Marcus Aurelius'], [250, 'Persecution under Decius', 'Decian persecution'], [303, 'Great Persecution under Diocletian', 'Diocletianic Persecution'], [313, 'Edict of Milan', 'Edict of Milan'],
  [325, 'Council of Nicaea', 'First Council of Nicaea'], [330, 'Founding of Constantinople', 'Constantinople'], [380, 'Edict of Thessalonica', 'Edict of Thessalonica'], [381, 'Council of Constantinople', 'First Council of Constantinople'], [410, 'Sack of Rome by Alaric', 'Sack of Rome (410)'],
  [431, 'Council of Ephesus', 'Council of Ephesus'], [451, 'Council of Chalcedon', 'Council of Chalcedon'], [476, 'End of the Western Roman Empire', 'Fall of the Western Roman Empire'], [529, 'Closing of the school of Athens', 'Platonic Academy'], [553, 'Second Council of Constantinople', 'Second Council of Constantinople'],
];
const REGIONS = [
  ['ATTICA', 38.15, 23.6], ['BOEOTIA', 38.5, 23.0], ['PELOPONNESE', 37.4, 22.2], ['MACEDONIA', 40.9, 22.5], ['THRACE', 41.6, 25.8], ['IONIA', 38.3, 27.6],
  ['CARIA', 37.3, 28.3], ['LYCIA', 36.6, 29.8], ['PHRYGIA', 38.9, 30.5], ['BITHYNIA', 40.6, 30.6], ['PONTUS', 40.9, 36.5], ['GALATIA', 39.6, 33.0], ['CAPPADOCIA', 38.6, 35.3],
  ['CILICIA', 37.0, 35.2], ['SYRIA', 35.2, 37.5], ['PHOENICIA', 33.9, 35.7], ['JUDEA', 31.6, 35.1], ['ARABIA', 30.5, 36.5], ['MESOPOTAMIA', 35.5, 42.5], ['EGYPT', 28.0, 30.8],
  ['CYRENAICA', 32.2, 21.8], ['AFRICA', 35.3, 9.6], ['NUMIDIA', 35.8, 6.5], ['MAURETANIA', 34.4, -2.5], ['HISPANIA', 40.2, -4.0], ['GAUL', 46.5, 2.5],
  ['ITALY', 42.6, 12.9], ['SICILY', 37.5, 14.2], ['MAGNA GRAECIA', 39.6, 16.6], ['DALMATIA', 44.0, 17.5], ['EPIRUS', 39.5, 20.6], ['CRETE', 35.2, 24.9],
  ['CYPRUS', 35.0, 33.2], ['GERMANIA', 51.5, 10.5], ['BRITANNIA', 52.5, -1.5], ['DACIA', 45.8, 24.5], ['ARMENIA', 40.0, 43.5], ['ASIA', 39.0, 28.0],
  ['LUSITANIA', 39.5, -8.0], ['CALEDONIA', 57.0, -4.3], ['HIBERNIA', 53.2, -8.0], ['PANNONIA', 46.8, 18.2], ['NORICUM', 47.4, 14.0], ['RAETIA', 47.0, 10.4], ['MOESIA', 43.4, 23.5],
  ['SARMATIA', 50.0, 31.0], ['SCYTHIA', 47.5, 40.0], ['COLCHIS', 42.2, 42.0], ['IBERIA (Caucasus)', 41.7, 44.8], ['MEDIA', 35.0, 48.0], ['PERSIA', 30.0, 53.0], ['PARTHIA', 36.5, 56.5],
  ['BACTRIA', 36.8, 67.0], ['SOGDIANA', 40.0, 66.0], ['INDIA', 27.0, 75.0], ['ARABIA FELIX', 17.5, 46.0], ['NUBIA', 19.5, 32.5], ['ETHIOPIA', 12.5, 38.5], ['LIBYA', 28.5, 17.0], ['GAETULIA', 30.5, 3.0], ['ASSYRIA', 36.5, 44.0], ['BABYLONIA', 32.2, 45.0],
];
const SEAS = [['Mare Nostrum (Mediterranean)', 34.6, 18.0], ['Pontus Euxinus (Black Sea)', 43.2, 34.5], ['Aegean Sea', 38.8, 25.0], ['Atlantic Ocean', 42.0, -18.0], ['Adriatic Sea', 43.0, 15.3], ['Tyrrhenian Sea', 40.0, 12.0], ['Ionian Sea', 37.5, 19.0],
  ['Propontis', 40.7, 28.0], ['Maeotian Swamp (Sea of Azov)', 46.0, 36.6], ['Hyrcanian Sea (Caspian)', 41.5, 50.8], ['Persian Gulf', 27.0, 51.0], ['Red Sea (Erythraean Sea)', 21.0, 38.5], ['Indian Ocean', 12.0, 62.0], ['Germanic Ocean', 56.0, 3.5]];
let DATA = null;
async function data() {
  if (DATA) return DATA;
  let [authors, mss, base, councils] = await Promise.all([getJSON('geo/authors.json'), getJSON('mss/index.json'), getJSON('geo/basemap.json'), getJSON('geo/councils.json').catch(() => [])]);
  const A = Object.entries(authors).map(([id, a]) => ({ id: +id, ...a, kind: a.lang === 'lat' ? 'lat' : 'grc' }));
  const M = Object.entries(mss).map(([id, m]) => ({ id, ...m, kind: 'mss', range: m.range || null, origin: msOrigin(id, m) }));
  const C = councils.map(c => ({ ...c, kind: 'conc', fr: `Council of ${c.place} (${c.year})` }));
  DATA = { A, M, base, C };
  return DATA;
}
const siglum = id => id.startsWith('P') ? '𝔓' + id.slice(1) : ({ '01': 'א 01', '02': 'A 02', '03': 'B 03', '04': 'C 04', '05': 'D 05', '032': 'W 032', '029': 'T 029' })[id] || id;
const MS_WIKI = { '01': 'Codex Sinaiticus', '02': 'Codex Alexandrinus', '03': 'Codex Vaticanus', '04': 'Codex Ephraemi Rescriptus', '05': 'Codex Bezae', '032': 'Codex Washingtonianus', '029': 'Codex Borgianus' };
const msWiki = id => MS_WIKI[id] || (id.startsWith('P') ? 'Papyrus ' + id.slice(1) : 'Uncial ' + id);
function msOrigin(id, m) {
  const s = (m.places || []).map(p => `${p.inst} ${p.shelf}`).join(' ');
  if (id === '01') return { place: 'Saint Catherine’s Monastery, Sinai (place of discovery)', lat: 28.56, lon: 33.98 };
  if (/Oxy/.test(s)) return { place: 'Oxyrhynchus, Egypt (place of discovery)', lat: 28.54, lon: 30.65 };
  if (/Bodmer|Bodmeriana/.test(s)) return { place: 'Upper Egypt, Dishna area (Bodmer papyri)', lat: 26.12, lon: 32.47 };
  if (/Chester Beatty/.test(s)) return { place: 'Egypt (Chester Beatty papyri, exact place unknown)', lat: 29.31, lon: 30.84 };
  if (/Mich/.test(s)) return { place: 'Egypt, Fayum (Michigan papyri)', lat: 29.45, lon: 30.9 };
  if (id.startsWith('P')) return { place: 'Egypt (very likely, as for almost all papyri)', lat: 28.9, lon: 30.9, approx: true };
  return null;
}
const yearLabel = y => y < 0 ? `${-y} BC` : `${y}`;
const range = (s, e) => s == null ? '' : (s === e || e == null) ? yearLabel(s) : (s < 0 && e < 0) ? `${-s}–${-e} BC` : `${yearLabel(s)} – ${yearLabel(e)}`;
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
  if (!w) { el.innerHTML = '<p class="muted">No Wikipedia summary found.</p>'; return; }
  if (w.offline) { el.innerHTML = '<p class="muted">Wikipedia summary unavailable (no internet connection). It will be kept on this PC from the first time you view it online.</p>'; return; }
  if (!/^https:\/\/[a-z-]+\.wikipedia\.org\//.test(w.url || '')) w.url = 'https://fr.wikipedia.org/';
  el.innerHTML = `<div class="wiki-txt">${esc(w.extract)}</div><a class="ext-link" href="${esc(w.url)}" target="_blank" rel="noopener">${icon('external-link', 13)} Read the article “${esc(w.title)}” on Wikipedia</a><p class="muted small-note">Text: Wikipedia, CC BY-SA 4.0</p>`;
}
function infoAuthor(box, a) {
  box.innerHTML = `<button class="info-x" title="Close">${icon('x', 16)}</button>
    <div class="info-kind ${a.kind}">${a.kind === 'lat' ? 'Latin author' : 'Greek author'}</div>
    <h3>${esc(a.fr)}</h3>
    <dl class="info-dl"><dt>Period</dt><dd>${esc(range(a.s, a.e))}</dd>${a.place ? `<dt>Origin</dt><dd>${esc(a.place)} <span class="muted">· ${esc(a.region)}</span>${a.approx ? ' <span class="muted">(approximate place)</span>' : ''}</dd>` : ''}</dl>
    <div class="info-works"></div><div class="wiki"></div>`;
  $('.info-x', box).onclick = () => { box.innerHTML = ''; box.classList.remove('open'); };
  box.classList.add('open');
  if (window.lib) window.lib.call('works', { author_id: a.id }).then(ws => {
    if (!ws || ws.error || !ws.length) return;
    $('.info-works', box).innerHTML = `<h4>${ws.length} work${ws.length > 1 ? 's' : ''} in the library</h4>` + ws.slice(0, 30).map(w => `<button class="info-w" data-id="${w.id}">${icon('book-open', 14)} ${esc(w.title)}</button>`).join('') + (ws.length > 30 ? `<p class="muted">… and ${ws.length - 30} more</p>` : '');
    $$('.info-w', box).forEach(b => b.onclick = () => window.LibUI.openWork(+b.dataset.id, 0));
  });
  wikiBlock(box, a.wiki, 'en');
}
function infoMs(box, m) {
  const places = (m.places || []).map(p => `<li>${esc(p.inst)}, ${esc(p.city)} <span class="muted">(${esc(p.shelf)})</span></li>`).join('');
  box.innerHTML = `<button class="info-x" title="Close">${icon('x', 16)}</button>
    <div class="info-kind mss">New Testament manuscript</div>
    <h3>${esc(siglum(m.id))}</h3>
    <dl class="info-dl"><dt>Date</dt><dd>${esc(m.date || '?')}</dd><dt>Extant verses</dt><dd>${(m.n || 0).toLocaleString('en-US')}</dd>
    ${m.origin ? `<dt>Provenance</dt><dd>${esc(m.origin.place)}</dd>` : ''}</dl>
    <h4>Place of conservation</h4><ul class="info-places">${places}</ul>
    <div class="info-actions"><button class="ghost" id="info-open-ms">${icon('scroll-text', 14)} Open the manuscript record</button></div>
    <div class="wiki"></div>`;
  $('.info-x', box).onclick = () => { box.innerHTML = ''; box.classList.remove('open'); };
  $('#info-open-ms', box).onclick = () => window.TA.openMs(m.id);
  box.classList.add('open');
  wikiBlock(box, msWiki(m.id), 'en');
}
function infoCouncil(box, c) {
  box.innerHTML = `<button class="info-x" title="Close">${icon('x', 16)}</button><div class="info-kind conc">Council</div><h3>${esc(c.fr)}</h3>
    <dl class="info-dl"><dt>Year</dt><dd>${c.year}</dd><dt>Place</dt><dd>${esc(c.place)} <span class="muted">· ${esc(c.region)}</span></dd>${c.ecum ? `<dt>Rank</dt><dd>${c.ecum === 1 ? '1st' : roman(c.ecum)} ecumenical council</dd>` : ''}</dl>
    ${c.docs.length ? `<h4>Documents in the library</h4>${c.docs.map((d, i) => `<button class="info-w" data-a="${c.id}" data-i="${i}">${icon('landmark', 14)} ${esc(d)}</button>`).join('')}` : ''}
    <div class="wiki"></div>`;
  $('.info-x', box).onclick = () => { box.innerHTML = ''; box.classList.remove('open'); };
  box.classList.add('open');
  $$('.info-w[data-a]', box).forEach(b => b.onclick = () => window.lib && window.lib.call('works', { author_id: c.id, coll: 'councils' }).then(ws => { const w = ws && (ws.find(w => w.title === c.docs[+b.dataset.i]) || ws[0]); if (w) window.LibUI.openWork(w.id, 0); }));
  wikiBlock(box, c.wiki, 'en');
}
function infoEvent(box, ev) {
  box.innerHTML = `<button class="info-x" title="Close">${icon('x', 16)}</button><div class="info-kind ev">Historical landmark</div><h3>${esc(ev[1])}</h3><p>${esc(yearLabel(ev[0]))}</p><div class="wiki"></div>`;
  $('.info-x', box).onclick = () => { box.innerHTML = ''; box.classList.remove('open'); };
  box.classList.add('open');
  wikiBlock(box, ev[2], 'en');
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
    $('#tl-info').innerHTML = `<div class="info-help">${icon('calendar-range', 22)}<p>Click an author, a manuscript or a landmark to see its record.</p><p class="muted">Wheel + Ctrl (or the buttons) to zoom, drag to move around.</p></div>`;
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
  if (TL.layers.has('ev')) sections.push({ key: 'ev', title: 'Historical landmarks', items: EVENTS.filter(e => match(e[1])).map(e => ({ s: e[0], e: e[0], label: e[1], ref: EVENTS.indexOf(e), kind: 'ev' })) });
  if (TL.layers.has('conc')) sections.push({ key: 'conc', title: 'Councils', items: DATA.C.filter(c => match(c.fr)).map(c => ({ s: c.year, e: c.year, label: c.fr, ref: c.id, kind: 'conc' })) });
  if (TL.layers.has('mss')) sections.push({ key: 'mss', title: 'Manuscripts of the New Testament', items: M.filter(m => m.range && match(siglum(m.id) + ' ' + (m.loc || ''))).sort((a, b) => a.range[0] - b.range[0]).map(m => ({ s: m.range[0], e: m.range[1], label: siglum(m.id), ref: m.id, kind: 'mss' })) });
  if (TL.layers.has('grc')) sections.push({ key: 'grc', title: 'Greek authors', items: A.filter(a => a.kind === 'grc' && a.s != null && match(a.fr + ' ' + (a.place || ''))).sort((a, b) => a.s - b.s || a.e - b.e).map(a => ({ s: a.s, e: a.e ?? a.s, label: a.fr, ref: a.id, kind: 'grc' })) });
  if (TL.layers.has('lat')) sections.push({ key: 'lat', title: 'Latin authors', items: A.filter(a => a.kind === 'lat' && a.s != null && match(a.fr + ' ' + (a.place || ''))).sort((a, b) => a.s - b.s).map(a => ({ s: a.s, e: a.e ?? a.s, label: a.fr, ref: a.id, kind: 'lat' })) });
  // axe
  const step = [10, 25, 50, 100, 200, 500].find(st => st * TL.ppy >= 64) || 500;
  let axis = '';
  for (let y = Math.ceil(TL.min / step) * step; y <= TL.max; y += step) {
    const major = y % 100 === 0 || step >= 100;
    axis += `<div class="tl-tick ${major ? 'major' : ''}" style="left:${X(y)}px"><span>${y === 0 ? '1' : y < 0 ? -y + ' BC' : y}</span></div>`;
  }
  let html = `<div class="tl-inner" style="width:${W}px"><div class="tl-axis">${axis}</div><div class="tl-now" style="left:${X(1)}px" title="Beginning of the Christian era"></div>`;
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
    for (let c = -8; c <= 9; c++) if (c) sel.add(new Option(c < 0 ? `${roman(-c)} century BC` : `${roman(c)} century`, c));
    sel.onchange = () => { MP.cent = sel.value; drawMap(); };
    $$('#map-layers input').forEach(i => i.onchange = () => { i.checked ? MP.layers.add(i.value) : MP.layers.delete(i.value); drawMap(); });
    let tm; $('#map-filter').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { MP.filter = e.target.value; drawMap(); }, 200); };
    $('#map-zin').innerHTML = icon('zoom-in', 16); $('#map-zout').innerHTML = icon('zoom-out', 16);
    $('#map-zin').onclick = () => zoomMap(1.5); $('#map-zout').onclick = () => zoomMap(1 / 1.5);
    $('#map-reset').onclick = () => { fitMap(); applyMap(); };
    $('#map-layers').insertAdjacentHTML('beforeend', `<label class="chip-check">Manuscripts: <select id="map-msmode"><option value="kept">place of conservation</option><option value="origin">place of discovery (if known)</option></select></label><span class="muted map-note" id="map-note"></span>`);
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
    $('#map-info').innerHTML = `<div class="info-help">${icon('map-pinned', 22)}<p>Click a dot to see the authors or manuscripts of that place, then a name for its record and Wikipedia summary.</p>
      <p class="legend-map"><span><i class="dot d-grc"></i> Greek author</span><span><i class="dot d-lat"></i> Latin author</span><span><i class="dot d-mss"></i> manuscript</span><span><i class="dot d-conc"></i> council</span></p><p class="muted">Wheel to zoom, drag to move around. The size of a dot depends on the number of entries.</p></div>`;
  }
  drawMap();
}
function roman(n) { return n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); }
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
    marks += `<circle class="mk ${kind}" data-g="${i}" data-r="${r}" cx="${x + o[0] / 2}" cy="${y + o[1] / 2}" r="${r}"><title>${esc(g.name)}: ${g.items.length}</title></circle>`;
    if (g.items.length >= 3 || MP.k > 3) marks += `<text class="mk-lbl" x="${x + o[0] / 2 + r / 2 + 2}" y="${y + o[1] / 2 - r / 2}">${esc(g.name.split(/[(—,]/)[0].trim())}</text>`;
  }
  $('#map-marks').innerHTML = marks;
  { const nm = M.length, np = M.filter(m => MP.msMode === 'origin' ? m.origin : (m.places || []).some(p => p.geo)).length, na = Object.values(DATA.A).filter(a => !a.lat).length; const nt = $('#map-note'); if (nt) nt.textContent = `${np} / ${nm} manuscripts located · ${na} authors or texts with no known place`; }
  let lbl = '';
  if (MP.layers.has('reg')) {
    const BIG = new Set(['GAUL', 'HISPANIA', 'GERMANIA', 'ITALY', 'EGYPT', 'ARABIA', 'SYRIA', 'PERSIA', 'SARMATIA', 'SCYTHIA', 'LIBYA', 'BRITANNIA', 'ASIA', 'MESOPOTAMIA', 'INDIA', 'ETHIOPIA', 'ARABIA FELIX', 'DACIA', 'AFRICA', 'MAURETANIA']);
    REGIONS.forEach(([n, lat, lon]) => { const [x, y] = proj(lat, lon); lbl += `<text class="map-lbl reg${BIG.has(n) ? ' big' : ''}" data-fs="12" x="${x}" y="${y}" text-anchor="middle">${esc(n)}</text>`; });
    SEAS.forEach(([n, lat, lon]) => { const [x, y] = proj(lat, lon); lbl += `<text class="map-lbl sea" data-fs="15" x="${x}" y="${y}" text-anchor="middle">${esc(n)}</text>`; });
  }
  $('#map-labels').innerHTML = lbl;
  $$('#map-marks .mk').forEach(c => c.onclick = () => placePanel(list[+c.dataset.g]));
  applyMap();
}
function placePanel(g) {
  const box = $('#map-info');
  const lab = { conc: 'Councils', grc: 'Greek authors', lat: 'Latin authors', mss: MP.msMode === 'origin' ? 'Manuscripts found here' : 'Manuscripts kept here' };
  box.innerHTML = `<button class="info-x" title="Close">${icon('x', 16)}</button><div class="info-kind place">Place</div><h3>${esc(g.name)}</h3>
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
