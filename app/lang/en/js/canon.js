/* Formation du Nouveau Testament : rédaction des livres, premiers manuscrits, listes canoniques (IIe–XVIe s.),  */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const AB = k => ({"Mc":"Mk","Lc":"Lk","Ac":"Acts","Rm":"Rom","1 Co":"1 Cor","2 Co":"2 Cor","Ga":"Gal","Ep":"Eph","Ph":"Phil","1 Th":"1 Thess","2 Th":"2 Thess","1 Tm":"1 Tim","2 Tm":"2 Tim","Tt":"Titus","Phm":"Phlm","Hé":"Heb","Jc":"Jas","1 P":"1 Pet","2 P":"2 Pet","Jud":"Jude","Ap":"Rev","Sg":"Wis"})[k] || k;
const BOOKS = [
  ['Mt', 'Matthew', 'G', 80, 90], ['Mc', 'Mark', 'G', 65, 73], ['Lc', 'Luke', 'G', 80, 90], ['Jn', 'John', 'G', 90, 110], ['Ac', 'Acts', 'A', 80, 90],
  ['Rm', 'Romans', 'P', 56, 57], ['1 Co', '1 Corinthians', 'P', 53, 54], ['2 Co', '2 Corinthians', 'P', 55, 56], ['Ga', 'Galatians', 'P', 48, 55], ['Ep', 'Ephesians', 'D', 80, 90],
  ['Ph', 'Philippians', 'P', 54, 62], ['Col', 'Colossians', 'D', 62, 80], ['1 Th', '1 Thessalonians', 'P', 50, 51], ['2 Th', '2 Thessalonians', 'D', 51, 80],
  ['1 Tm', '1 Timothy', 'T', 90, 130], ['2 Tm', '2 Timothy', 'T', 90, 130], ['Tt', 'Titus', 'T', 90, 130], ['Phm', 'Philemon', 'P', 54, 62], ['Hé', 'Hebrews', 'H', 60, 95],
  ['Jc', 'James', 'C', 50, 100], ['1 P', '1 Peter', 'C', 70, 90], ['2 P', '2 Peter', 'C', 100, 150], ['1 Jn', '1 John', 'C', 90, 110], ['2 Jn', '2 John', 'C', 90, 110], ['3 Jn', '3 John', 'C', 90, 110], ['Jud', 'Jude', 'C', 50, 100], ['Ap', 'Revelation', 'R', 81, 96],
];
const TRAD = { Mt: '50–70', Mc: '50–65', Lc: '60–62', Jn: '85–95', Ac: '62', Ep: '60–62', Col: '60–62', '2 Th': '51', '1 Tm': '62–64', '2 Tm': '64–67', Tt: '62–64', Hé: 'before 70', Jc: '45–62', '1 P': '62–64', '2 P': '64–67', Jud: '65–80', Ap: '95 (or 68–70)' };
const GROUP = { G: ['Gospels', '#c2410c'], A: ['Acts', '#a16207'], P: ['Paul (undisputed letters)', '#1d4ed8'], D: ['Paul (disputed letters)', '#4f46e5'], T: ['Pastoral Epistles', '#7c3aed'], H: ['Hebrews', '#0f766e'], C: ['Catholic Epistles', '#15803d'], R: ['Revelation', '#be123c'] };
const EXTRA = [['Herm', 'Shepherd of Hermas'], ['Barn', 'Epistle of Barnabas'], ['Did', 'Didache'], ['1 Cl', '1 Clement'], ['2 Cl', '2 Clement'], ['ApP', 'Apocalypse of Peter'], ['APl', 'Acts of Paul'], ['Sg', 'Wisdom of Solomon'], ['Laod', 'Epistle to the Laodiceans']];
const ST = { a: ['received as Scripture', '#2f9e44'], d: ['disputed / doubtful', '#f08c00'], u: ['useful, read but outside the canon', '#4dabf7'], r: ['rejected or apocryphal', '#e03131'], '-': ['absent or not mentioned', 'transparent'], '?': ['gap in the manuscript or text', '#adb5bd'] };
// Ordre des colonnes : 27 livres puis livres « limites ». Chaîne de 36 codes.
const ALL = BOOKS.map(b => b[0]).concat(EXTRA.map(e => e[0]));
const W = (codes, extra = {}) => { const o = {}; ALL.forEach((k, i) => { o[k] = codes[i] || '-'; }); Object.assign(o, extra); return o; };
const A27 = 'aaaaaaaaaaaaaaaaaaaaaaaaaaa';
const WIT = [
  { id: 'marcion', y: 144, name: 'Marcion', place: 'Rome', kind: 'list', s: W('--a--aaaaaaaaaa----a---------', { Ep: 'a', Laod: 'a' }), note: 'First known “canon”: a single Gospel (Luke, revised) and ten letters of Paul (Ephesians under the title “to the Laodiceans”). He rejects the Old Testament; his list pushes the Churches to define their own.' },
  { id: 'irenee', y: 180, name: 'Irenaeus of Lyons', place: 'Lyons', kind: 'citations', s: W('aaaaaaaaaaaaaaaaa-d-a--aa--a', { Herm: 'a' }), note: '“Against Heresies”: the four Gospels, and only four; Acts; thirteen letters of Paul (Philemon is not quoted); 1 Peter, 1–2 John, Revelation. He quotes the Shepherd of Hermas as Scripture.' },
  { id: 'muratori', y: 190, name: 'Muratorian Fragment', place: 'Rome (?)', kind: 'list', s: W('?aaaaaaaaaaaaaaaaa----aa-aa', { Sg: 'a', ApP: 'd', Herm: 'u', Laod: 'r' }), note: 'Latin list mutilated at the beginning (Matthew is missing; Mark is attested only by the end of a sentence). Dated to the end of the 2nd c. by most, to the 4th c. by some. Receives Jude, two letters of John, Wisdom; the Apocalypse of Peter is disputed; Hermas may be read privately but not in church; rejects the letters “to the Laodiceans” and “to the Alexandrians”.' },
  { id: 'origene', y: 240, name: 'Origen', place: 'Alexandria / Caesarea', kind: 'citations', raw: 'aaaaaaaaaaaaaaaaaaadadaddda', extra: { Herm: 'u', Barn: 'u' }, note: 'According to Eusebius (HE VI.25): four Gospels, Acts, Paul (Hebrews received, though of its author “God alone knows”), 1 Peter, 1 John, Revelation. 2 Peter, 2–3 John, James and Jude are disputed. He holds Hermas and Barnabas in high esteem.' },
  { id: 'eusebe', y: 325, name: 'Eusebius of Caesarea', place: 'Caesarea', kind: 'list', raw: 'aaaaaaaaaaaaaaaaaaadadaddddd', extra: { APl: 'r', Herm: 'r', ApP: 'r', Barn: 'r', Did: 'r' }, note: 'Ecclesiastical History III.25: books “received by all” (homologoumena), “disputed but known” (James, Jude, 2 Peter, 2–3 John), “spurious” (Acts of Paul, Hermas, Apocalypse of Peter, Barnabas, Didache). The Revelation of John is placed, depending on opinion, among the received or the spurious. Eusebius adds a fourth category, heretical writings (gospels of Peter, Thomas and Matthias; acts of Andrew and John), to be rejected. Hebrews is received as Paul’s, with the remark that the Church of Rome disputes it.', link: ['Eusebius, HE III.25 — NTCanon.org (texts and analysis)', 'http://ntcanon.org/Eusebius.shtml'] },
  { id: 'vaticanus', y: 340, name: 'Codex Vaticanus (B 03)', place: 'Egypt (?) — Vatican Library', kind: 'manuscript', raw: 'aaaaaaaaaaaaaa???a?aaaaaaa?', extra: {}, note: 'Complete Greek Bible of the 4th c. The New Testament breaks off at Hebrews 9:14: 1–2 Timothy, Titus, Philemon and Revelation were lost with the last quires. The Catholic Epistles follow Acts.', fixHe: 'a' },
  { id: 'cyrille', y: 350, name: 'Cyril of Jerusalem', place: 'Jerusalem', kind: 'list', raw: 'aaaaaaaaaaaaaaaaaaaaaaaaaa-', extra: {}, note: 'Catecheses IV.36: twenty-six books, without Revelation. “Let all the rest be put aside in a secondary rank.”' },
  { id: 'sinaiticus', y: 350, name: 'Codex Sinaiticus (א 01)', place: 'Sinai — British Library', kind: 'manuscript', raw: A27, extra: { Barn: 'a', Herm: 'a' }, note: 'The oldest complete New Testament preserved. It also contains the Epistle of Barnabas and part of the Shepherd of Hermas, copied after Revelation.' },
  { id: 'laodicee', y: 363, name: 'Council of Laodicea (canon 60)', place: 'Laodicea in Phrygia', kind: 'council', raw: 'aaaaaaaaaaaaaaaaaaaaaaaaaa-', extra: {}, note: 'Twenty-six books, without Revelation. Canon 60 is missing from several ancient witnesses: its authenticity is disputed.' },
  { id: 'athanase', y: 367, name: 'Athanasius, 39th Festal Letter', place: 'Alexandria', kind: 'list', raw: A27, extra: { Did: 'u', Herm: 'u', Sg: 'u' }, note: 'First list to give exactly our twenty-seven books. The Didache, the Shepherd and Wisdom are “to be read” to catechumens, outside the canon.' },
  { id: 'rome', y: 382, name: 'Council of Rome (Damasus)', place: 'Rome', kind: 'council', raw: A27, extra: {}, note: 'List of the twenty-seven books attributed to a Roman synod under Damasus; it is transmitted by the “Gelasian Decree”, whose attribution is disputed.' },
  { id: 'nazianze', y: 390, name: 'Gregory of Nazianzus', place: 'Cappadocia', kind: 'list', raw: 'aaaaaaaaaaaaaaaaaaaaaaaaaa-', extra: {}, note: 'Poem on the books of Scripture: twenty-six books, without Revelation.' },
  { id: 'hippone', y: 397, name: 'Hippo (393) and Carthage (397)', place: 'Roman Africa', kind: 'council', raw: A27, extra: {}, note: 'The African councils, with Augustine, settle on the twenty-seven books for reading in church (“fourteen letters of Paul”, Hebrews included).' },
  { id: 'amphiloque', y: 394, name: 'Amphilochius of Iconium', place: 'Lycaonia', kind: 'list', raw: 'aaaaaaaaaaaaaaaaaaaaadaddddd', extra: {}, note: 'Iambics for Seleucus: he receives Hebrews despite those who call it spurious; 2 Peter, 2–3 John and Jude are disputed; “most” refuse Revelation.' },
  { id: 'alexandrinus', y: 430, name: 'Codex Alexandrinus (A 02)', place: 'Constantinople (?) — British Library', kind: 'manuscript', raw: A27, extra: { '1 Cl': 'a', '2 Cl': 'a' }, note: 'Twenty-seven books, followed by 1 and 2 Clement. A few pages are missing (beginning of Matthew, part of John and of 2 Corinthians).' },
  { id: 'peshitta', y: 450, name: 'Syriac Peshitta', place: 'Edessa / Syria', kind: 'version', raw: 'aaaaaaaaaaaaaaaaaaaaa-a----', extra: {}, note: 'Official Syriac version: twenty-two books. 2 Peter, 2–3 John, Jude and Revelation are not included (they were added in the Philoxenian and Harklean versions).' },
  { id: 'claromontanus', y: 550, name: 'List in Codex Claromontanus', place: 'West (list perhaps from the 4th c.)', kind: 'list', raw: 'aaaaaaaaa-a----aaaa-aaaaaaa', extra: { Barn: 'd', Herm: 'd', APl: 'd', ApP: 'd' }, note: 'Stichometric list inserted in a Greek-Latin manuscript. Philippians, 1–2 Thessalonians and Hebrews are missing (probably an omission by the copyist); Barnabas, Hermas, the Acts of Paul and the Apocalypse of Peter are added, marked with a stroke.' },
  { id: 'luther', y: 1522, name: 'Luther, September Testament', place: 'Wittenberg', kind: 'edition', raw: 'aaaaaaaaaaaaaaaaaadad aaaaadd'.replace(/ /g, ''), extra: {}, note: 'All twenty-seven books are translated, but Hebrews, James, Jude and Revelation are placed at the end, unnumbered, as having less authority.' },
  { id: 'trente', y: 1546, name: 'Council of Trent', place: 'Trent', kind: 'council', raw: A27, extra: {}, note: 'Dogmatic definition of the twenty-seven books for the Catholic Church. The Churches of the Reformation keep the same list; the Ethiopian Church keeps a broader canon (35 books in the NT).' },
];
// les témoins décrits avec « raw » : 27 lettres pour les livres + compléments
WIT.forEach(w => { if (w.raw) w.s = W(w.raw, w.extra); if (w.fixHe) w.s['Hé'] = w.fixHe; });
// Luther : Hé, Jc, Jud, Ap à part
Object.assign(WIT.find(w => w.id === 'luther').s, { 'Hé': 'd', Jc: 'd', Jud: 'd', Ap: 'd', '1 P': 'a', '2 P': 'a', '1 Jn': 'a', '2 Jn': 'a', '3 Jn': 'a' });
// Origène : Hé reçue, Jc d, 1P a, 2P d, 1Jn a, 2-3Jn d, Jud d, Ap a
Object.assign(WIT.find(w => w.id === 'origene').s, { 'Hé': 'a', Jc: 'd', '1 P': 'a', '2 P': 'd', '1 Jn': 'a', '2 Jn': 'd', '3 Jn': 'd', Jud: 'd', Ap: 'a' });
Object.assign(WIT.find(w => w.id === 'eusebe').s, { 'Hé': 'a', Jc: 'd', '1 P': 'a', '2 P': 'd', '1 Jn': 'a', '2 Jn': 'd', '3 Jn': 'd', Jud: 'd', Ap: 'd' });
Object.assign(WIT.find(w => w.id === 'amphiloque').s, { 'Hé': 'a', Jc: 'a', '1 P': 'a', '2 P': 'd', '1 Jn': 'a', '2 Jn': 'd', '3 Jn': 'd', Jud: 'd', Ap: 'd' });
Object.assign(WIT.find(w => w.id === 'peshitta').s, { 'Hé': 'a', Jc: 'a', '1 P': 'a', '2 P': '-', '1 Jn': 'a', '2 Jn': '-', '3 Jn': '-', Jud: '-', Ap: '-' });
Object.assign(WIT.find(w => w.id === 'irenee').s, { Phm: '-', 'Hé': 'd', Jc: '-', '1 P': 'a', '2 P': '-', '1 Jn': 'a', '2 Jn': 'a', '3 Jn': '-', Jud: '-', Ap: 'a' });
Object.assign(WIT.find(w => w.id === 'muratori').s, { Mt: '?', 'Hé': '-', Jc: '-', '1 P': '-', '2 P': '-', '1 Jn': 'a', '2 Jn': 'a', '3 Jn': '-', Jud: 'a', Ap: 'a' });
Object.assign(WIT.find(w => w.id === 'marcion').s, { Mt: '-', Mc: '-', Lc: 'a', Jn: '-', Ac: '-', Rm: 'a', '1 Co': 'a', '2 Co': 'a', Ga: 'a', Ep: 'a', Ph: 'a', Col: 'a', '1 Th': 'a', '2 Th': 'a', '1 Tm': '-', '2 Tm': '-', Tt: '-', Phm: 'a', 'Hé': '-', Jc: '-', '1 P': '-', '2 P': '-', '1 Jn': '-', '2 Jn': '-', '3 Jn': '-', Jud: '-', Ap: '-' });
Object.assign(WIT.find(w => w.id === 'claromontanus').s, { Ph: '-', '1 Th': '-', '2 Th': '-', 'Hé': '-' });
Object.assign(WIT.find(w => w.id === 'vaticanus').s, { '1 Tm': '?', '2 Tm': '?', Tt: '?', Phm: '?', Ap: '?', 'Hé': 'a' });
WIT.sort((a, b) => a.y - b.y);

const C = { tab: 'matrix', extra: true, hl: null, mss: null };
const cent = y => y < 0 ? `${-y} BC` : y;
async function earliest() {
  if (C.mss) return C.mss;
  try {
    const idx = await (await fetch('data/mss/index.json')).json(); const out = {};
    const num = d => { if (!d) return 9999; const m = d.match(/^(\d+)(?:st|nd|rd|th)/); if (m) return (+m[1] - 1) * 100 + 50; const n = d.match(/\d{2,4}/g); return n ? n.map(Number).reduce((a, b) => a + b, 0) / n.length : 9999; };
    for (const [id, m] of Object.entries(idx)) (m.books || []).forEach(b => { const k = BOOKS[b - 40] && BOOKS[b - 40][0]; const y = num(m.date); if (k && (!out[k] || y < out[k].y)) out[k] = { id, y, date: m.date }; });
    C.mss = out;
  } catch (e) { C.mss = {}; }
  return C.mss;
}

async function show() {
  const box = $('#canon-app');
  if (!box.dataset.ready) {
    box.dataset.ready = 1;
    box.innerHTML = `<div class="cn-head"><div><h2>Formation of the New Testament</h2><p class="muted">When the books were written, when they appear in the manuscripts, and how the Churches received them, from the 2nd to the 16th century.</p></div>
      <div class="seg cn-tabs"><button data-t="matrix" class="on">${icon('grid-3x3', 15)} Table of lists</button><button data-t="time">${icon('calendar-range', 15)} Composition and manuscripts</button><button data-t="flow">${icon('git-branch', 15)} Reception curve</button></div></div>
      <div class="cn-legend"></div><div class="cn-body"></div><aside class="cn-info hidden"></aside>`;
    $$('.cn-tabs button', box).forEach(b => b.onclick = () => { C.tab = b.dataset.t; $$('.cn-tabs button', box).forEach(x => x.classList.toggle('on', x === b)); render(); });
  }
  render();
}
function legend() {
  $('.cn-legend').innerHTML = (C.tab === 'time' ? Object.values(GROUP).map(([l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join('') + '<span><i class="ms"></i>earliest extant manuscript</span>'
    : Object.entries(ST).filter(([k]) => k !== '-').map(([k, [l, c]]) => `<span><i style="background:${c}"></i>${l}</span>`).join('') + `<label><input type="checkbox" id="cn-extra"${C.extra ? ' checked' : ''}> “borderline” books (Hermas, Barnabas…)</label>`);
  const x = $('#cn-extra'); if (x) x.onchange = () => { C.extra = x.checked; render(); };
}
function info(html) { const i = $('.cn-info'); i.innerHTML = `<button class="icon-btn cn-x">${icon('x', 16)}</button>` + html; i.classList.remove('hidden'); $('.cn-x', i).onclick = () => i.classList.add('hidden'); }
function witInfo(w) {
  const n = k => BOOKS.filter(b => w.s[b[0]] === k).map(b => AB(b[0]));
  info(`<h3>${esc(w.name)}</h3><p class="muted">${w.y} · ${esc(w.place)} · ${esc(w.kind)}</p><p>${esc(w.note)}</p>${w.link ? `<p><a href="${esc(w.link[1])}" target="_blank" rel="noopener">${esc(w.link[0])} ↗</a></p>` : ''}
    <p><b>${n('a').length}</b> books received out of 27${n('d').length ? ` · disputed: ${n('d').join(', ')}` : ''}${n('-').length ? ` · absent: ${n('-').join(', ')}` : ''}${n('?').length ? ` · lacuna: ${n('?').join(', ')}` : ''}</p>
    ${EXTRA.filter(e => w.s[e[0]] && w.s[e[0]] !== '-').map(e => `<p class="cn-ex"><i style="background:${ST[w.s[e[0]]][1]}"></i>${esc(e[1])}: ${ST[w.s[e[0]]][0]}</p>`).join('')}`);
}
async function bookInfo(k) {
  const b = BOOKS.find(x => x[0] === k); const ms = (await earliest())[k];
  const acc = WIT.filter(w => w.s[k] === 'a').map(w => w.name), dis = WIT.filter(w => w.s[k] === 'd').map(w => w.name);
  info(`<h3>${esc(b[1])}</h3><p class="muted">${GROUP[b[2]][0]}</p><p><b>Composition</b>: around ${b[3]}–${b[4]} (common critical dating)${TRAD[k] ? `; traditional dating: ${TRAD[k]}` : ''}.</p>
    ${ms ? `<p><b>Earliest manuscript</b> preserved here: <a href="#" class="cn-ms" data-id="${ms.id}">${ms.id.startsWith('P') ? '𝔓' + ms.id.slice(1) : ms.id}</a> (${esc(ms.date)})</p>` : ''}
    <p><b>Received</b> by: ${acc.map(esc).join(', ') || '—'}</p>${dis.length ? `<p><b>Disputed</b> by: ${dis.map(esc).join(', ')}</p>` : ''}
    <button class="ghost cn-read">Read ${esc(b[1])}</button>`);
  const m = $('.cn-ms'); if (m) m.onclick = e => { e.preventDefault(); window.TA.openMs(m.dataset.id); };
  $('.cn-read').onclick = () => window.TA.goRef({ b: 40 + BOOKS.indexOf(b), c: 1 });
}
function render() {
  legend(); const body = $('.cn-body'); stop3d();
  if (C.tab === 'matrix') {
    const cols = BOOKS.map(b => [b[0], b[1]]).concat(C.extra ? EXTRA : []);
    body.innerHTML = `<div class="cn-mx-wrap"><table class="cn-mx"><thead><tr><th class="cn-w">Witness</th><th>Date</th>${cols.map(([k, l], i) => `<th class="cn-b${i >= 27 ? ' ex' : ''}" data-k="${esc(k)}" title="${esc(l)}"><span>${esc(AB(k))}</span></th>`).join('')}<th>Total</th></tr></thead>
      <tbody>${WIT.map(w => `<tr data-id="${w.id}"><th class="cn-w">${esc(w.name)}</th><td class="cn-y">${w.y}</td>${cols.map(([k]) => { const s = w.s[k] || '-'; return `<td class="st-${s === '-' ? 'n' : s === '?' ? 'q' : s}" title="${esc(w.name)} — ${esc(AB(k))}: ${ST[s][0]}" data-k="${esc(k)}"></td>`; }).join('')}<td class="cn-tot">${BOOKS.filter(b => w.s[b[0]] === 'a').length}</td></tr>`).join('')}</tbody></table></div>
      <p class="muted cn-note">Click a row for details about a witness, or a column for a book. Dates are approximate; the date or authenticity of several lists (Muratori, Laodicea, Rome) is disputed.</p>`;
    $$('tbody tr', body).forEach(tr => tr.onclick = e => { const td = e.target.closest('td[data-k]'); if (td && e.altKey) return bookInfo(td.dataset.k); witInfo(WIT.find(w => w.id === tr.dataset.id)); $$('tbody tr', body).forEach(x => x.classList.toggle('on', x === tr)); });
    $$('th.cn-b', body).forEach(th => th.onclick = () => { if (BOOKS.find(b => b[0] === th.dataset.k)) bookInfo(th.dataset.k); $$('.cn-mx [data-k]', body).forEach(x => x.classList.toggle('col-on', x.dataset.k === th.dataset.k)); });
  } else if (C.tab === 'time') timeline(body);
  else flow(body);
}
async function timeline(body) {
  const ms = await earliest(); const x0 = 30, x1 = 400, W = 1000, L = 150, R = 40, rowH = 24;
  const X = y => L + (y - x0) / (x1 - x0) * (W - L - R);
  const ticks = []; for (let y = 50; y <= 400; y += 25) ticks.push(y);
  const H = 40 + BOOKS.length * rowH + 30;
  body.innerHTML = `<div class="cn-svg-wrap"><svg viewBox="0 0 ${W} ${H}" class="cn-time">
    ${ticks.map(y => `<line x1="${X(y)}" x2="${X(y)}" y1="26" y2="${H - 20}" class="tick${y % 100 ? '' : ' major'}"/><text x="${X(y)}" y="18" text-anchor="middle">${y}</text>`).join('')}
    ${[[70, 'Fall of Jerusalem'], [144, 'Marcion'], [325, 'Nicaea'], [367, 'Athanasius']].map(([y, l]) => `<line x1="${X(y)}" x2="${X(y)}" y1="26" y2="${H - 20}" class="evt"/><text x="${X(y) + 3}" y="${H - 8}" class="evt-t">${l}</text>`).join('')}
    ${BOOKS.map((b, i) => { const y = 36 + i * rowH; const m = ms[b[0]]; const c = GROUP[b[2]][1];
      return `<g class="cn-row" data-k="${esc(b[0])}"><text x="${L - 10}" y="${y + 12}" text-anchor="end">${esc(b[1])}</text>
      <rect x="${X(b[3])}" y="${y + 2}" width="${Math.max(4, X(b[4]) - X(b[3]))}" height="${rowH - 8}" rx="4" fill="${c}" opacity=".85"><title>${esc(b[1])}: composed around ${b[3]}–${b[4]}</title></rect>
      ${m && m.y < x1 ? `<line x1="${X(b[4])}" x2="${X(m.y)}" y1="${y + 8}" y2="${y + 8}" class="gap"/><circle cx="${X(m.y)}" cy="${y + 8}" r="5.5" class="ms-dot"><title>${m.id.startsWith('P') ? '𝔓' + m.id.slice(1) : m.id} — ${esc(m.date)}</title></circle><text x="${X(m.y) + 9}" y="${y + 12}" class="ms-t">${m.id.startsWith('P') ? '𝔓' + m.id.slice(1) : m.id}</text>` : ''}</g>`; }).join('')}
  </svg></div><p class="muted cn-note">Bars: period of composition according to the most common critical dating (traditional datings, often earlier, are given in the book’s record). Dots: earliest extant manuscript among those in the Manuscripts section. Click a book.</p>`;
  $$('.cn-row', body).forEach(g => g.onclick = () => bookInfo(g.dataset.k));
}
function flow(body) {
  // nombre de témoins qui reçoivent chaque livre, cumulé dans le temps
  const W = 1000, H = 420, L = 60, R = 30, T = 20, Bm = 40; const y0 = 100, y1 = 600;
  const X = y => L + (y - y0) / (y1 - y0) * (W - L - R);
  const wits = WIT.filter(w => w.y <= y1);
  const series = BOOKS.map(b => ({ b, pts: wits.map((w, i) => { const seen = wits.slice(0, i + 1); const acc = seen.filter(x => x.s[b[0]] === 'a').length / seen.length; return [w.y, acc]; }) }));
  const Y = v => T + (1 - v) * (H - T - Bm);
  body.innerHTML = `<div class="cn-svg-wrap"><svg viewBox="0 0 ${W} ${H}" class="cn-flow">
    ${[0, .25, .5, .75, 1].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="tick"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v * 100}%</text>`).join('')}
    ${wits.map(w => `<line x1="${X(w.y)}" x2="${X(w.y)}" y1="${T}" y2="${H - Bm}" class="tick"/><text x="${X(w.y)}" y="${H - Bm + 14}" text-anchor="middle" class="w-t">${w.y}</text>`).join('')}
    ${series.map(s => `<path d="${s.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]) + ' ' + Y(p[1])).join('')}" class="fl" data-k="${esc(s.b[0])}" stroke="${GROUP[s.b[2]][1]}"><title>${esc(s.b[1])}</title></path>`).join('')}
  </svg><div class="cn-chips">${BOOKS.map(b => `<button data-k="${esc(b[0])}" style="--c:${GROUP[b[2]][1]}">${esc(AB(b[0]))}</button>`).join('')}</div></div>
  <p class="muted cn-note">Share of the witnesses (lists, manuscripts, councils) that receive each book as Scripture, cumulated from the 2nd to the 6th c. The Gospels and Paul are received very early; 2 Peter, 2–3 John, Jude, James and Revelation rise more slowly. Hover over or click a book.</p>`;
  const hl = k => { $$('.fl', body).forEach(p => p.classList.toggle('dim', k && p.dataset.k !== k)); $$('.cn-chips button', body).forEach(b => b.classList.toggle('on', b.dataset.k === k)); };
  $$('.cn-chips button', body).forEach(b => { b.onmouseenter = () => hl(b.dataset.k); b.onmouseleave = () => hl(null); b.onclick = () => bookInfo(b.dataset.k); });
  $$('.fl', body).forEach(p => { p.onmouseenter = () => hl(p.dataset.k); p.onmouseleave = () => hl(null); p.onclick = () => bookInfo(p.dataset.k); });
}
function stop3d() {}
document.addEventListener('view', e => { if (e.detail === 'canon') show(); else stop3d(); });
