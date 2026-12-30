/* Formation du Nouveau Testament : rédaction des livres, premiers manuscrits, listes canoniques (IIe–XVIe s.),  */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const BOOKS = [
  ['Mt', 'Matthieu', 'G', 80, 90], ['Mc', 'Marc', 'G', 65, 73], ['Lc', 'Luc', 'G', 80, 90], ['Jn', 'Jean', 'G', 90, 110], ['Ac', 'Actes', 'A', 80, 90],
  ['Rm', 'Romains', 'P', 56, 57], ['1 Co', '1 Corinthiens', 'P', 53, 54], ['2 Co', '2 Corinthiens', 'P', 55, 56], ['Ga', 'Galates', 'P', 48, 55], ['Ep', 'Éphésiens', 'D', 80, 90],
  ['Ph', 'Philippiens', 'P', 54, 62], ['Col', 'Colossiens', 'D', 62, 80], ['1 Th', '1 Thessaloniciens', 'P', 50, 51], ['2 Th', '2 Thessaloniciens', 'D', 51, 80],
  ['1 Tm', '1 Timothée', 'T', 90, 130], ['2 Tm', '2 Timothée', 'T', 90, 130], ['Tt', 'Tite', 'T', 90, 130], ['Phm', 'Philémon', 'P', 54, 62], ['Hé', 'Hébreux', 'H', 60, 95],
  ['Jc', 'Jacques', 'C', 50, 100], ['1 P', '1 Pierre', 'C', 70, 90], ['2 P', '2 Pierre', 'C', 100, 150], ['1 Jn', '1 Jean', 'C', 90, 110], ['2 Jn', '2 Jean', 'C', 90, 110], ['3 Jn', '3 Jean', 'C', 90, 110], ['Jud', 'Jude', 'C', 50, 100], ['Ap', 'Apocalypse', 'R', 81, 96],
];
const TRAD = { Mt: '50–70', Mc: '50–65', Lc: '60–62', Jn: '85–95', Ac: '62', Ep: '60–62', Col: '60–62', '2 Th': '51', '1 Tm': '62–64', '2 Tm': '64–67', Tt: '62–64', Hé: 'avant 70', Jc: '45–62', '1 P': '62–64', '2 P': '64–67', Jud: '65–80', Ap: '95 (ou 68–70)' };
const GROUP = { G: ['Évangiles', '#c2410c'], A: ['Actes', '#a16207'], P: ['Paul (lettres incontestées)', '#1d4ed8'], D: ['Paul (lettres discutées)', '#4f46e5'], T: ['Pastorales', '#7c3aed'], H: ['Hébreux', '#0f766e'], C: ['Épîtres catholiques', '#15803d'], R: ['Apocalypse', '#be123c'] };
const EXTRA = [['Herm', 'Pasteur d’Hermas'], ['Barn', 'Épître de Barnabé'], ['Did', 'Didachè'], ['1 Cl', '1 Clément'], ['2 Cl', '2 Clément'], ['ApP', 'Apocalypse de Pierre'], ['APl', 'Actes de Paul'], ['Sg', 'Sagesse de Salomon'], ['Laod', 'Épître aux Laodicéens']];
const ST = { a: ['reçu comme Écriture', '#2f9e44'], d: ['discuté / douteux', '#f08c00'], u: ['utile, lu mais hors canon', '#4dabf7'], r: ['rejeté ou apocryphe', '#e03131'], '-': ['absent ou non mentionné', 'transparent'], '?': ['lacune du manuscrit ou du texte', '#adb5bd'] };
// Ordre des colonnes : 27 livres puis livres « limites ». Chaîne de 36 codes.
const ALL = BOOKS.map(b => b[0]).concat(EXTRA.map(e => e[0]));
const W = (codes, extra = {}) => { const o = {}; ALL.forEach((k, i) => { o[k] = codes[i] || '-'; }); Object.assign(o, extra); return o; };
const A27 = 'aaaaaaaaaaaaaaaaaaaaaaaaaaa';
const WIT = [
  { id: 'marcion', y: 144, name: 'Marcion', place: 'Rome', kind: 'liste', s: W('--a--aaaaaaaaaa----a---------', { Ep: 'a', Laod: 'a' }), note: 'Premier « canon » connu : un seul Évangile (Luc, révisé) et dix lettres de Paul (Éphésiens sous le titre « aux Laodicéens »). Il rejette l’Ancien Testament ; sa liste pousse les Églises à préciser la leur.' },
  { id: 'irenee', y: 180, name: 'Irénée de Lyon', place: 'Lyon', kind: 'citations', s: W('aaaaaaaaaaaaaaaaa-d-a--aa--a', { Herm: 'a' }), note: '« Contre les hérésies » : les quatre Évangiles, et quatre seulement ; Actes ; treize lettres de Paul (Philémon n’est pas citée) ; 1 Pierre, 1–2 Jean, Apocalypse. Il cite le Pasteur d’Hermas comme Écriture.' },
  { id: 'muratori', y: 190, name: 'Fragment de Muratori', place: 'Rome (?)', kind: 'liste', s: W('?aaaaaaaaaaaaaaaaa----aa-aa', { Sg: 'a', ApP: 'd', Herm: 'u', Laod: 'r' }), note: 'Liste latine mutilée au début (Matthieu manque ; Marc n’est attesté que par la fin d’une phrase). Datée de la fin du IIe s. par la plupart, du IVe s. par certains. Reçoit Jude, deux lettres de Jean, la Sagesse ; l’Apocalypse de Pierre est discutée ; Hermas peut être lu en privé mais pas à l’Église ; rejette les lettres « aux Laodicéens » et « aux Alexandrins ».' },
  { id: 'origene', y: 240, name: 'Origène', place: 'Alexandrie / Césarée', kind: 'citations', raw: 'aaaaaaaaaaaaaaaaaaadadaddda', extra: { Herm: 'u', Barn: 'u' }, note: 'D’après Eusèbe (HE VI,25) : quatre Évangiles, Actes, Paul (Hébreux reçue, l’auteur « Dieu seul le sait »), 1 Pierre, 1 Jean, Apocalypse. 2 Pierre, 2–3 Jean, Jacques et Jude sont discutés. Il tient Hermas et Barnabé en haute estime.' },
  { id: 'eusebe', y: 325, name: 'Eusèbe de Césarée', place: 'Césarée', kind: 'liste', raw: 'aaaaaaaaaaaaaaaaaaadadaddddd', extra: { APl: 'r', Herm: 'r', ApP: 'r', Barn: 'r', Did: 'r' }, note: 'Histoire ecclésiastique III,25 : livres « reçus par tous » (homologoumènes), « contestés mais connus » (Jacques, Jude, 2 Pierre, 2–3 Jean), « inauthentiques » (Actes de Paul, Hermas, Apocalypse de Pierre, Barnabé, Didachè). L’Apocalypse de Jean est rangée, selon les avis, parmi les reçus ou les inauthentiques. Eusèbe ajoute une quatrième catégorie, les écrits hérétiques (évangiles de Pierre, de Thomas, de Matthias ; actes d’André et de Jean), à rejeter. Les Hébreux sont reçus comme de Paul, en notant que l’Église de Rome les conteste.', link: ['Eusèbe, HE III,25 — NTCanon.org (textes et analyse)', 'http://ntcanon.org/Eusebius.shtml'] },
  { id: 'vaticanus', y: 340, name: 'Codex Vaticanus (B 03)', place: 'Égypte (?) — Bibliothèque vaticane', kind: 'manuscrit', raw: 'aaaaaaaaaaaaaa???a?aaaaaaa?', extra: {}, note: 'Bible grecque complète du IVe s. Le Nouveau Testament s’interrompt en Hébreux 9,14 : 1–2 Timothée, Tite, Philémon et l’Apocalypse sont perdus avec les derniers cahiers. Les épîtres catholiques suivent les Actes.', fixHe: 'a' },
  { id: 'cyrille', y: 350, name: 'Cyrille de Jérusalem', place: 'Jérusalem', kind: 'liste', raw: 'aaaaaaaaaaaaaaaaaaaaaaaaaa-', extra: {}, note: 'Catéchèses IV,36 : vingt-six livres, sans l’Apocalypse. « Tout le reste, mets-le au second rang. »' },
  { id: 'sinaiticus', y: 350, name: 'Codex Sinaiticus (א 01)', place: 'Sinaï — British Library', kind: 'manuscrit', raw: A27, extra: { Barn: 'a', Herm: 'a' }, note: 'Le plus ancien Nouveau Testament complet conservé. Il contient en plus l’Épître de Barnabé et une partie du Pasteur d’Hermas, copiés à la suite de l’Apocalypse.' },
  { id: 'laodicee', y: 363, name: 'Concile de Laodicée (canon 60)', place: 'Laodicée de Phrygie', kind: 'concile', raw: 'aaaaaaaaaaaaaaaaaaaaaaaaaa-', extra: {}, note: 'Vingt-six livres, sans l’Apocalypse. Le canon 60 manque dans plusieurs témoins anciens : son authenticité est discutée.' },
  { id: 'athanase', y: 367, name: 'Athanase, 39e lettre festale', place: 'Alexandrie', kind: 'liste', raw: A27, extra: { Did: 'u', Herm: 'u', Sg: 'u' }, note: 'Première liste qui donne exactement nos vingt-sept livres. La Didachè, le Pasteur et la Sagesse sont « à lire » aux catéchumènes, hors du canon.' },
  { id: 'rome', y: 382, name: 'Concile de Rome (Damase)', place: 'Rome', kind: 'concile', raw: A27, extra: {}, note: 'Liste des vingt-sept livres attribuée à un synode romain sous Damase ; elle est transmise par le « Décret de Gélase », dont l’attribution est discutée.' },
  { id: 'nazianze', y: 390, name: 'Grégoire de Nazianze', place: 'Cappadoce', kind: 'liste', raw: 'aaaaaaaaaaaaaaaaaaaaaaaaaa-', extra: {}, note: 'Poème sur les livres de l’Écriture : vingt-six livres, sans l’Apocalypse.' },
  { id: 'hippone', y: 397, name: 'Hippone (393) et Carthage (397)', place: 'Afrique romaine', kind: 'concile', raw: A27, extra: {}, note: 'Les conciles africains, avec Augustin, arrêtent les vingt-sept livres pour la lecture à l’Église (« quatorze lettres de Paul », Hébreux comprise).' },
  { id: 'amphiloque', y: 394, name: 'Amphiloque d’Iconium', place: 'Lycaonie', kind: 'liste', raw: 'aaaaaaaaaaaaaaaaaaaaadaddddd', extra: {}, note: 'Iambes à Séleucos : il reçoit Hébreux malgré ceux qui la disent inauthentique ; 2 Pierre, 2–3 Jean et Jude sont discutés ; « la plupart » refusent l’Apocalypse.' },
  { id: 'alexandrinus', y: 430, name: 'Codex Alexandrinus (A 02)', place: 'Constantinople (?) — British Library', kind: 'manuscrit', raw: A27, extra: { '1 Cl': 'a', '2 Cl': 'a' }, note: 'Vingt-sept livres, suivis de 1 et 2 Clément. Quelques pages manquent (début de Matthieu, une partie de Jean et de 2 Corinthiens).' },
  { id: 'peshitta', y: 450, name: 'Peshitta syriaque', place: 'Édesse / Syrie', kind: 'version', raw: 'aaaaaaaaaaaaaaaaaaaaa-a----', extra: {}, note: 'Version syriaque officielle : vingt-deux livres. 2 Pierre, 2–3 Jean, Jude et l’Apocalypse n’y figurent pas (ils seront ajoutés dans la version philoxénienne et harkléenne).' },
  { id: 'claromontanus', y: 550, name: 'Liste du Codex Claromontanus', place: 'Occident (liste peut-être du IVe s.)', kind: 'liste', raw: 'aaaaaaaaa-a----aaaa-aaaaaaa', extra: { Barn: 'd', Herm: 'd', APl: 'd', ApP: 'd' }, note: 'Liste stichométrique insérée dans un manuscrit gréco-latin. Philippiens, 1–2 Thessaloniciens et Hébreux manquent (sans doute une omission du copiste) ; Barnabé, Hermas, les Actes de Paul et l’Apocalypse de Pierre sont ajoutés, marqués d’un trait.' },
  { id: 'luther', y: 1522, name: 'Luther, Nouveau Testament de septembre', place: 'Wittenberg', kind: 'édition', raw: 'aaaaaaaaaaaaaaaaaadad aaaaadd'.replace(/ /g, ''), extra: {}, note: 'Les vingt-sept livres sont traduits, mais Hébreux, Jacques, Jude et l’Apocalypse sont placés à la fin, sans numéro, comme de moindre autorité.' },
  { id: 'trente', y: 1546, name: 'Concile de Trente', place: 'Trente', kind: 'concile', raw: A27, extra: {}, note: 'Définition dogmatique des vingt-sept livres pour l’Église catholique. Les Églises de la Réforme gardent la même liste ; l’Église éthiopienne garde un canon plus large (35 livres du NT).' },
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
const cent = y => y < 0 ? `${-y} av.` : y;
async function earliest() {
  if (C.mss) return C.mss;
  try {
    const idx = await (await fetch('data/mss/index.json')).json(); const out = {};
    const num = d => { if (!d) return 9999; const r = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9 }; const m = d.match(/^([IVX]+)e/); if (m) return (r[m[1]] - 1) * 100 + 50; const n = d.match(/\d{2,4}/g); return n ? n.map(Number).reduce((a, b) => a + b, 0) / n.length : 9999; };
    for (const [id, m] of Object.entries(idx)) (m.books || []).forEach(b => { const k = BOOKS[b - 40] && BOOKS[b - 40][0]; const y = num(m.date); if (k && (!out[k] || y < out[k].y)) out[k] = { id, y, date: m.date }; });
    C.mss = out;
  } catch (e) { C.mss = {}; }
  return C.mss;
}

async function show() {
  const box = $('#canon-app');
  if (!box.dataset.ready) {
    box.dataset.ready = 1;
    box.innerHTML = `<div class="cn-head"><div><h2>Formation du Nouveau Testament</h2><p class="muted">Quand les livres ont été écrits, quand ils apparaissent dans les manuscrits, et comment les Églises les ont reçus, du IIe au XVIe siècle.</p></div>
      <div class="seg cn-tabs"><button data-t="matrix" class="on">${icon('grid-3x3', 15)} Tableau des listes</button><button data-t="time">${icon('calendar-range', 15)} Rédaction et manuscrits</button><button data-t="flow">${icon('git-branch', 15)} Courbe de réception</button></div></div>
      <div class="cn-legend"></div><div class="cn-body"></div><aside class="cn-info hidden"></aside>`;
    $$('.cn-tabs button', box).forEach(b => b.onclick = () => { C.tab = b.dataset.t; $$('.cn-tabs button', box).forEach(x => x.classList.toggle('on', x === b)); render(); });
  }
  render();
}
function legend() {
  $('.cn-legend').innerHTML = (C.tab === 'time' ? Object.values(GROUP).map(([l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join('') + '<span><i class="ms"></i>plus ancien manuscrit conservé</span>'
    : Object.entries(ST).filter(([k]) => k !== '-').map(([k, [l, c]]) => `<span><i style="background:${c}"></i>${l}</span>`).join('') + `<label><input type="checkbox" id="cn-extra"${C.extra ? ' checked' : ''}> livres « limites » (Hermas, Barnabé…)</label>`);
  const x = $('#cn-extra'); if (x) x.onchange = () => { C.extra = x.checked; render(); };
}
function info(html) { const i = $('.cn-info'); i.innerHTML = `<button class="icon-btn cn-x">${icon('x', 16)}</button>` + html; i.classList.remove('hidden'); $('.cn-x', i).onclick = () => i.classList.add('hidden'); }
function witInfo(w) {
  const n = k => BOOKS.filter(b => w.s[b[0]] === k).map(b => b[0]);
  info(`<h3>${esc(w.name)}</h3><p class="muted">${w.y} · ${esc(w.place)} · ${esc(w.kind)}</p><p>${esc(w.note)}</p>${w.link ? `<p><a href="${esc(w.link[1])}" target="_blank" rel="noopener">${esc(w.link[0])} ↗</a></p>` : ''}
    <p><b>${n('a').length}</b> livres reçus sur 27${n('d').length ? ` · discutés : ${n('d').join(', ')}` : ''}${n('-').length ? ` · absents : ${n('-').join(', ')}` : ''}${n('?').length ? ` · lacune : ${n('?').join(', ')}` : ''}</p>
    ${EXTRA.filter(e => w.s[e[0]] && w.s[e[0]] !== '-').map(e => `<p class="cn-ex"><i style="background:${ST[w.s[e[0]]][1]}"></i>${esc(e[1])} : ${ST[w.s[e[0]]][0]}</p>`).join('')}`);
}
async function bookInfo(k) {
  const b = BOOKS.find(x => x[0] === k); const ms = (await earliest())[k];
  const acc = WIT.filter(w => w.s[k] === 'a').map(w => w.name), dis = WIT.filter(w => w.s[k] === 'd').map(w => w.name);
  info(`<h3>${esc(b[1])}</h3><p class="muted">${GROUP[b[2]][0]}</p><p><b>Rédaction</b> : vers ${b[3]}–${b[4]} (datation critique courante)${TRAD[k] ? ` ; datation traditionnelle : ${TRAD[k]}` : ''}.</p>
    ${ms ? `<p><b>Plus ancien manuscrit</b> conservé ici : <a href="#" class="cn-ms" data-id="${ms.id}">${ms.id.startsWith('P') ? '𝔓' + ms.id.slice(1) : ms.id}</a> (${esc(ms.date)})</p>` : ''}
    <p><b>Reçu</b> par : ${acc.map(esc).join(', ') || '—'}</p>${dis.length ? `<p><b>Discuté</b> par : ${dis.map(esc).join(', ')}</p>` : ''}
    <button class="ghost cn-read">Lire ${esc(b[1])}</button>`);
  const m = $('.cn-ms'); if (m) m.onclick = e => { e.preventDefault(); window.TA.openMs(m.dataset.id); };
  $('.cn-read').onclick = () => window.TA.goRef({ b: 40 + BOOKS.indexOf(b), c: 1 });
}
function render() {
  legend(); const body = $('.cn-body'); stop3d();
  if (C.tab === 'matrix') {
    const cols = BOOKS.map(b => [b[0], b[1]]).concat(C.extra ? EXTRA : []);
    body.innerHTML = `<div class="cn-mx-wrap"><table class="cn-mx"><thead><tr><th class="cn-w">Témoin</th><th>Date</th>${cols.map(([k, l], i) => `<th class="cn-b${i >= 27 ? ' ex' : ''}" data-k="${esc(k)}" title="${esc(l)}"><span>${esc(k)}</span></th>`).join('')}<th>Total</th></tr></thead>
      <tbody>${WIT.map(w => `<tr data-id="${w.id}"><th class="cn-w">${esc(w.name)}</th><td class="cn-y">${w.y}</td>${cols.map(([k]) => { const s = w.s[k] || '-'; return `<td class="st-${s === '-' ? 'n' : s === '?' ? 'q' : s}" title="${esc(w.name)} — ${esc(k)} : ${ST[s][0]}" data-k="${esc(k)}"></td>`; }).join('')}<td class="cn-tot">${BOOKS.filter(b => w.s[b[0]] === 'a').length}</td></tr>`).join('')}</tbody></table></div>
      <p class="muted cn-note">Clique sur une ligne pour le détail d’un témoin, sur une colonne pour un livre. Les dates sont approximatives ; plusieurs listes (Muratori, Laodicée, Rome) ont une date ou une authenticité discutées.</p>`;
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
    ${[[70, 'Prise de Jérusalem'], [144, 'Marcion'], [325, 'Nicée'], [367, 'Athanase']].map(([y, l]) => `<line x1="${X(y)}" x2="${X(y)}" y1="26" y2="${H - 20}" class="evt"/><text x="${X(y) + 3}" y="${H - 8}" class="evt-t">${l}</text>`).join('')}
    ${BOOKS.map((b, i) => { const y = 36 + i * rowH; const m = ms[b[0]]; const c = GROUP[b[2]][1];
      return `<g class="cn-row" data-k="${esc(b[0])}"><text x="${L - 10}" y="${y + 12}" text-anchor="end">${esc(b[1])}</text>
      <rect x="${X(b[3])}" y="${y + 2}" width="${Math.max(4, X(b[4]) - X(b[3]))}" height="${rowH - 8}" rx="4" fill="${c}" opacity=".85"><title>${esc(b[1])} : rédaction vers ${b[3]}–${b[4]}</title></rect>
      ${m && m.y < x1 ? `<line x1="${X(b[4])}" x2="${X(m.y)}" y1="${y + 8}" y2="${y + 8}" class="gap"/><circle cx="${X(m.y)}" cy="${y + 8}" r="5.5" class="ms-dot"><title>${m.id.startsWith('P') ? '𝔓' + m.id.slice(1) : m.id} — ${esc(m.date)}</title></circle><text x="${X(m.y) + 9}" y="${y + 12}" class="ms-t">${m.id.startsWith('P') ? '𝔓' + m.id.slice(1) : m.id}</text>` : ''}</g>`; }).join('')}
  </svg></div><p class="muted cn-note">Barres : période de rédaction selon la datation critique la plus courante (les datations traditionnelles, souvent plus anciennes, sont données dans la fiche du livre). Points : plus ancien manuscrit conservé parmi ceux de la section Manuscrits. Clique sur un livre.</p>`;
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
    ${[0, .25, .5, .75, 1].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="tick"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v * 100} %</text>`).join('')}
    ${wits.map(w => `<line x1="${X(w.y)}" x2="${X(w.y)}" y1="${T}" y2="${H - Bm}" class="tick"/><text x="${X(w.y)}" y="${H - Bm + 14}" text-anchor="middle" class="w-t">${w.y}</text>`).join('')}
    ${series.map(s => `<path d="${s.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]) + ' ' + Y(p[1])).join('')}" class="fl" data-k="${esc(s.b[0])}" stroke="${GROUP[s.b[2]][1]}"><title>${esc(s.b[1])}</title></path>`).join('')}
  </svg><div class="cn-chips">${BOOKS.map(b => `<button data-k="${esc(b[0])}" style="--c:${GROUP[b[2]][1]}">${esc(b[0])}</button>`).join('')}</div></div>
  <p class="muted cn-note">Part des témoins (listes, manuscrits, conciles) qui reçoivent chaque livre comme Écriture, en cumulant du IIe au VIe s. Les Évangiles et Paul sont reçus très tôt ; 2 Pierre, 2–3 Jean, Jude, Jacques et l’Apocalypse montent plus lentement. Survole ou clique sur un livre.</p>`;
  const hl = k => { $$('.fl', body).forEach(p => p.classList.toggle('dim', k && p.dataset.k !== k)); $$('.cn-chips button', body).forEach(b => b.classList.toggle('on', b.dataset.k === k)); };
  $$('.cn-chips button', body).forEach(b => { b.onmouseenter = () => hl(b.dataset.k); b.onmouseleave = () => hl(null); b.onclick = () => bookInfo(b.dataset.k); });
  $$('.fl', body).forEach(p => { p.onmouseenter = () => hl(p.dataset.k); p.onmouseleave = () => hl(null); p.onclick = () => bookInfo(p.dataset.k); });
}
function stop3d() {}
document.addEventListener('view', e => { if (e.detail === 'canon') show(); else stop3d(); });
