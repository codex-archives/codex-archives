/* Bibliothèque privée : PDF, Word (.docx), EPUB, texte, Markdown, HTML.
   Les fichiers sont copiés dans le dossier de l'application ; le texte est indexé pour la recherche,
   les références bibliques du texte deviennent des liens vers le Nouveau Testament (comme les « livres personnels » de Logos). */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const D = { docs: [], cur: null, q: '', view: 'grid' };
const TYPE = { pdf: ['PDF', 'file-text'], docx: ['Word', 'file-type'], epub: ['EPUB', 'book-copy'], txt: ['Texte', 'notepad-text'], md: ['Markdown', 'notepad-text'], html: ['HTML', 'file-text'], htm: ['HTML', 'file-text'] };
const extOf = n => (n.split('.').pop() || '').toLowerCase();
const fmtSize = b => b > 1e6 ? (b / 1e6).toFixed(1) + ' Mo' : Math.max(1, Math.round(b / 1e3)) + ' ko';
const scriptCache = {};
const loadScript = src => scriptCache[src] || (scriptCache[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }));
let pdfjs = null;
async function getPdf() { if (!pdfjs) { pdfjs = await import('../vendor/pdfjs/pdf.min.js'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.js', location.href).href; } return pdfjs; }

// ------------------------------------------------------------ références bibliques -> liens
let refRe = null;
function refRegex() {
  if (refRe) return refRe;
  const B = window.TA.BOOKS(); const names = new Set();
  B.forEach(b => [b.ab, b.fr, b.en].concat(b.alt || []).forEach(n => n && names.add(n)));
  ['Matt', 'Mk', 'Mc', 'Lk', 'Lc', 'Jn', 'Jean', 'Act', 'Ac', 'Rom', 'Rm', '1 Cor', '2 Cor', 'Gal', 'Ga', 'Eph', 'Ep', 'Phil', 'Ph', 'Col', '1 Th', '2 Th', '1 Thess', '2 Thess', '1 Tim', '2 Tim', '1 Tm', '2 Tm', 'Tit', 'Tt', 'Philem', 'Phm', 'Heb', 'He', 'Hé', 'Jas', 'Jc', '1 Pet', '2 Pet', '1 P', '2 P', '1 Jn', '2 Jn', '3 Jn', 'Jude', 'Jud', 'Rev', 'Ap', 'Apoc'].forEach(n => names.add(n));
  const alt = [...names].sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s?')).join('|');
  refRe = new RegExp(`(^|[^\\p{L}])((?:${alt})\\.?\\s?(\\d{1,3})[:.,]\\s?(\\d{1,3})(?:\\s?[-–]\\s?\\d{1,3})?)`, 'gu');
  return refRe;
}
function linkRefs(root) {
  const re = refRegex(); const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const nodes = [];
  while (walker.nextNode()) { const n = walker.currentNode; if (n.parentElement.closest('a, script, style')) continue; re.lastIndex = 0; if (re.test(n.nodeValue)) nodes.push(n); }
  nodes.forEach(n => {
    const frag = document.createDocumentFragment(); let last = 0; const s = n.nodeValue; re.lastIndex = 0; let m;
    while ((m = re.exec(s))) {
      const start = m.index + m[1].length; const r = window.TA.parseRef(m[2].replace(/\.(?=\s?\d)/, ' '));
      if (!r) continue;
      frag.appendChild(document.createTextNode(s.slice(last, start)));
      const a = document.createElement('a'); a.className = 'vref'; a.href = '#'; a.dataset.ref = `${r.b}.${r.c}.${r.v || 1}`; a.textContent = m[2]; a.title = 'Ouvrir dans le Nouveau Testament';
      frag.appendChild(a); last = start + m[2].length;
    }
    frag.appendChild(document.createTextNode(s.slice(last))); n.replaceWith(frag);
  });
}
window.linkBibleRefs = root => linkRefs(root);
document.addEventListener('click', e => { const a = e.target.closest('#pv-doc a[href^="#"]:not(.vref)'); if (!a) return; e.preventDefault(); let k = a.getAttribute('href').slice(1); try { k = decodeURIComponent(k); } catch (x) { /* tel quel */ } const t = k && document.querySelector(`#pv-doc [id="${CSS.escape('user-content-' + k)}"], #pv-doc [name="${CSS.escape('user-content-' + k)}"]`); if (t) t.scrollIntoView({ block: 'start' }); });
document.addEventListener('click', e => { const a = e.target.closest('#priv-app a.vref, #fa-app a.vref'); if (!a) return; e.preventDefault(); const [b, c, v] = a.dataset.ref.split('.').map(Number); window.TA.goRef({ b, c, v }); });

// ------------------------------------------------------------ chargement et indexation
async function loadDocs() { D.docs = (await window.Valide.all('private', window.Valide.doc)).sort((a, b) => b.added - a.added); }
const sanitize = html => window.safeHtml(html);
const mdToHtml = md => window.mdToHtml(md);
// traduction française à la demande d'une page de texte d'un document privé ; gardée localement, pour ton usage personnel
function frButtons(doc, d) {   // traductions déjà enregistrées sur ce PC : affichage seulement
  $$('.pv-tpage', doc).forEach(pg => {
    const i = +pg.dataset.sec, box = $('.pv-frbox', pg);
    Store.get('privfr', `${d.id}-${i}`).then(c => { if (c) box.innerHTML = `<p class="muted">Traduction automatique, à vérifier sur l’original :</p>` + c.t.split(/\n{2,}/).map(x => `<p>${esc(x)}</p>`).join(''); });
  });
}
async function fetchBuf(url) { const r = await fetch(url); return r.arrayBuffer(); }
async function fetchText(url) { const r = await fetch(url); return r.text(); }
async function epubLoad(url) {
  await loadScript('vendor/jszip.min.js');
  const zip = window.checkZip(await JSZip.loadAsync(await fetchBuf(url)));
  const cont = await zip.file('META-INF/container.xml').async('string');
  const opfPath = cont.match(/full-path="([^"]+)"/)[1]; const base = opfPath.includes('/') ? opfPath.replace(/[^/]+$/, '') : '';
  const opf = new DOMParser().parseFromString(await zip.file(opfPath).async('string'), 'application/xml');
  const items = Object.create(null); $$('manifest > item', opf).forEach(i => { items[i.getAttribute('id')] = { href: i.getAttribute('href'), type: i.getAttribute('media-type') }; });
  const title = (opf.getElementsByTagName('dc:title')[0] || {}).textContent || '';
  const creator = (opf.getElementsByTagName('dc:creator')[0] || {}).textContent || '';
  const chapters = [];
  for (const ref of $$('spine > itemref', opf)) {
    const it = items[ref.getAttribute('idref')]; if (!it) continue;
    const path = decodeURIComponent(base + it.href); const f = zip.file(path); if (!f) continue;
    const doc = new DOMParser().parseFromString(await f.async('string'), 'application/xhtml+xml');
    const body = doc.body || doc.getElementsByTagName('body')[0]; if (!body) continue;
    // images de l'EPUB -> adresses blob
    for (const img of [...body.querySelectorAll('img, image')]) {
      const src = img.getAttribute('src') || img.getAttribute('xlink:href') || img.getAttribute('href'); if (!src) continue;
      const p = new URL(src, 'http://x/' + path).pathname.slice(1); const g = zip.file(decodeURIComponent(p));
      if (g) { const blob = await g.async('blob'); const u = URL.createObjectURL(blob); img.setAttribute('src', u); if (img.tagName.toLowerCase() === 'image') img.setAttribute('href', u); }
    }
    const h = body.querySelector('h1, h2, h3, title'); const label = (h && h.textContent.trim()) || (doc.querySelector('title') || {}).textContent || `Chapitre ${chapters.length + 1}`;
    chapters.push({ label: label.slice(0, 90), html: sanitize(body.innerHTML), text: body.textContent || '' });
  }
  return { title, creator, chapters };
}
async function extract(doc) {
  const t = doc.type;
  if (t === 'pdf') {
    const pdf = await (await getPdf()).getDocument({ url: doc.url, isEvalSupported: false }).promise; const secs = [];
    const meta = await pdf.getMetadata().catch(() => null);
    for (let i = 1; i <= pdf.numPages; i++) { const tc = await (await pdf.getPage(i)).getTextContent(); secs.push({ label: `Page ${i}`, text: tc.items.map(x => x.str + (x.hasEOL ? '\n' : ' ')).join('').replace(/\s+\n/g, '\n') }); }
    return { title: (meta && meta.info && meta.info.Title) || '', author: (meta && meta.info && meta.info.Author) || '', sections: secs, pages: pdf.numPages };
  }
  if (t === 'docx') {
    await loadScript('vendor/jszip.min.js'); await loadScript('vendor/mammoth.browser.min.js');
    const buf = await fetchBuf(doc.url); window.checkZip(await JSZip.loadAsync(buf));
    const r = await mammoth.convertToHtml({ arrayBuffer: buf }, { styleMap: ["p[style-name='Title'] => h1:fresh", "p[style-name='Titre'] => h1:fresh", "p[style-name='Heading 1'] => h1:fresh", "p[style-name='Titre 1'] => h1:fresh", "p[style-name='Heading 2'] => h2:fresh", "p[style-name='Titre 2'] => h2:fresh", "p[style-name='Heading 3'] => h3:fresh", "p[style-name='Titre 3'] => h3:fresh", "p[style-name='Quote'] => blockquote:fresh", "p[style-name='Citation'] => blockquote:fresh"] });
    const h = sanitize(r.value); return { html: h, sections: splitSections(h) };
  }
  if (t === 'epub') { const e = await epubLoad(doc.url); return { title: e.title, author: e.creator, sections: e.chapters.map(c => ({ label: c.label, text: c.text })) }; }
  if (doc.size > 40 * 1048576) throw new Error('fichier texte trop gros (40 Mo au maximum)');
  const raw = await fetchText(doc.url);
  const html = t === 'md' ? mdToHtml(raw) : (t === 'html' || t === 'htm') ? sanitize(raw) : `<pre class="priv-pre">${esc(raw)}</pre>`;
  return { html, sections: splitSections(html) };
}
function splitSections(html) {
  const d = new DOMParser().parseFromString(String(html || ''), 'text/html').body; const out = []; let cur = { label: 'Début', text: '' };
  [...d.childNodes].forEach(n => { if (/^H[1-3]$/.test(n.nodeName)) { if (cur.text.trim() || cur.label !== 'Début') out.push(cur); cur = { label: n.textContent.trim().slice(0, 90), text: '' }; } else cur.text += (n.textContent || '') + '\n'; });
  if (cur.text.trim() || cur.label !== 'Début' || !out.length) out.push(cur);
  return out;
}
async function importDocs() {
  const files = await Store.import('private', [{ name: 'Documents', extensions: ['pdf', 'docx', 'epub', 'txt', 'md', 'html', 'htm'] }]);
  if (!files || !files.length) return;
  const st = $('.pv-status');
  for (const f of files) {
    const doc = { id: f.id, name: f.name, file: f.file, url: f.url, size: f.size, type: extOf(f.name), added: Date.now(), title: f.name.replace(/\.[^.]+$/, ''), tags: [], author: '' };
    if (st) st.textContent = `Indexation de « ${doc.title} »…`;
    try { const x = await extract(doc); doc.sections = x.sections; if (x.title) doc.title = x.title; if (x.author) doc.author = x.author; if (x.html) doc.html = x.html; doc.pages = x.pages || 0; }
    catch (e) { doc.sections = []; doc.error = String(e.message || e); }
    await Store.put('private', doc.id, doc); D.docs.unshift(doc);
  }
  if (st) st.textContent = `${files.length} document${files.length > 1 ? 's' : ''} ajouté${files.length > 1 ? 's' : ''}.`;
  renderList();
}

// ------------------------------------------------------------ interface
async function show() {
  const box = $('#priv-app');
  if (!box.dataset.ready) {
    box.dataset.ready = 1;
    box.innerHTML = `<div class="pv-head"><div><h2>Bibliothèque privée</h2><p class="muted">Tes livres et documents (PDF, Word, EPUB, texte). Ils restent sur ce PC ; les références bibliques deviennent des liens vers le NT.</p></div>
      <div class="pv-actions"><input class="pv-q" placeholder="Rechercher dans tous mes documents…"><button class="primary pv-import">${icon('upload', 16)} Ajouter des documents</button></div></div>
      <div class="pv-status muted"></div><div class="pv-body"></div>`;
    $('.pv-import', box).onclick = importDocs;
    let t = null; $('.pv-q', box).oninput = e => { clearTimeout(t); t = setTimeout(() => { D.q = e.target.value.trim(); D.q ? renderSearch() : renderList(); }, 250); };
    await loadDocs();
  }
  if (!D.cur) renderList();
}
function renderList() {
  D.cur = null;
  const body = $('.pv-body', $('#priv-app'));
  if (!D.docs.length) { body.innerHTML = `<div class="nt-empty">${icon('folder-lock', 44)}<p>Aucun document pour l’instant. Clique sur « Ajouter des documents » pour importer des PDF, des fichiers Word, des EPUB ou des textes.</p></div>`; return; }
  body.innerHTML = `<div class="pv-grid">${D.docs.map(d => { const [lab, ic] = TYPE[d.type] || ['Fichier', 'file-text']; return `<div class="pv-card" data-id="${esc(d.id)}"><div class="pv-ic t-${esc(d.type)}">${icon(ic, 30)}<span>${lab}</span></div><div class="pv-meta"><b>${esc(d.title)}</b>${d.author ? `<span>${esc(d.author)}</span>` : ''}<small>${fmtSize(d.size)}${d.pages ? ` · ${d.pages} pages` : d.sections ? ` · ${d.sections.length} sections` : ''} · ajouté le ${new Date(d.added).toLocaleDateString('fr-FR')}</small>${d.error ? `<small class="bad">Lecture partielle : ${esc(d.error)}</small>` : ''}</div><div class="pv-tools"><button class="link" data-act="ren" title="Renommer">${icon('pencil', 14)}</button><button class="link" data-act="del" title="Supprimer">${icon('trash-2', 14)}</button></div></div>`; }).join('')}</div>`;
  $$('.pv-card', body).forEach(c => c.onclick = async e => {
    const d = D.docs.find(x => x.id === c.dataset.id); const act = e.target.closest('[data-act]');
    if (act && act.dataset.act === 'del') { e.stopPropagation(); if (Prefs.get('confirmDelete', true) && !confirm(`Retirer « ${d.title} » de la bibliothèque privée ?`)) return; await Store.del('private', d.id, d.file); D.docs = D.docs.filter(x => x !== d); renderList(); return; }
    if (act && act.dataset.act === 'ren') { e.stopPropagation(); const n = await Ask.prompt('Titre du document :', d.title); if (n) { d.title = n; await Store.put('private', d.id, d); renderList(); } return; }
    openDoc(d);
  });
}
function renderSearch() {
  const body = $('.pv-body', $('#priv-app')); const q = D.q.toLowerCase(); const res = [];
  D.docs.forEach(d => (d.sections || []).forEach((s, i) => { const t = s.text.toLowerCase(); let k = t.indexOf(q), n = 0; while (k >= 0 && n < 3) { res.push({ d, i, s, k }); n++; k = t.indexOf(q, k + q.length); } }));
  body.innerHTML = `<p class="res-sum">${res.length} résultat${res.length > 1 ? 's' : ''} pour « ${esc(D.q)} »</p>` + res.slice(0, 400).map((r, j) => { const a = Math.max(0, r.k - 90); const snip = r.s.text.slice(a, r.k + q.length + 120); const hl = esc(snip).replace(new RegExp(esc(D.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => `<mark>${m}</mark>`); return `<div class="hit pv-hit" data-j="${j}"><button class="ref">${esc(r.s.label)}</button><div class="hit-src"><b>${esc(r.d.title)}</b></div><div class="hit-t">…${hl}…</div></div>`; }).join('');
  $$('.pv-hit', body).forEach(h => h.onclick = () => { const r = res[+h.dataset.j]; openDoc(r.d, r.i, D.q); });
}
async function openDoc(d, sec = 0, hl = '') {
  D.cur = d;
  const body = $('.pv-body', $('#priv-app'));
  body.innerHTML = `<div class="pv-reader"><aside class="pv-toc"><button class="ghost pv-back">${icon('arrow-left', 15)} Tous mes documents</button><h3>${esc(d.title)}</h3><div class="pv-toc-list">${(d.sections || []).map((s, i) => `<button data-i="${i}">${esc(s.label)}</button>`).join('')}</div></aside>
    <div class="pv-main"><div class="pv-bar">${d.type === 'pdf' ? `<div class="seg small"><button data-m="page" class="on">Pages</button><button data-m="text">Texte (liens bibliques)</button></div><button class="ghost" data-z="-">${icon('zoom-out', 15)}</button><button class="ghost" data-z="+">${icon('zoom-in', 15)}</button>` : ''}<button class="ghost pv-note">${icon('notebook-pen', 15)} Note avec la sélection</button></div><div class="pv-doc" id="pv-doc"></div></div></div>`;
  $('.pv-back', body).onclick = () => { D.q ? renderSearch() : renderList(); };
  $('.pv-note', body).onclick = () => { const s = String(getSelection() || '').trim(); window.Notes.newFor(`${d.title}`, `<blockquote>${esc(s || '')}</blockquote><p>— <i>${esc(d.title)}</i></p><p><br></p>`); };
  const doc = $('#pv-doc');
  const goSec = i => { const t = $(`[data-sec="${i}"]`, doc); if (t) t.scrollIntoView({ block: 'start' }); };
  $$('.pv-toc-list button', body).forEach(b => b.onclick = () => goSec(b.dataset.i));
  window.Loader.show(doc, 'Ouverture', 'sm');
  try {
    if (d.type === 'pdf') {
      let mode = 'page', scale = 1.3;
      const pdf = await (await getPdf()).getDocument({ url: d.url, isEvalSupported: false }).promise;
      const renderPages = () => {
        doc.innerHTML = Array.from({ length: pdf.numPages }, (_, i) => `<div class="pv-page" data-sec="${i}" data-p="${i + 1}"><span class="pv-pno">${i + 1}</span></div>`).join('');
        const io = new IntersectionObserver(ents => ents.forEach(async en => {
          if (!en.isIntersecting || en.target.dataset.done) return; en.target.dataset.done = 1;
          const page = await pdf.getPage(+en.target.dataset.p); const vp = page.getViewport({ scale });
          const c = document.createElement('canvas'); const r = devicePixelRatio || 1; c.width = vp.width * r; c.height = vp.height * r; c.style.width = vp.width + 'px';
          en.target.style.minHeight = ''; en.target.appendChild(c);
          await page.render({ canvasContext: c.getContext('2d'), viewport: vp, transform: r !== 1 ? [r, 0, 0, r, 0, 0] : null }).promise;
        }), { root: doc, rootMargin: '600px' });
        $$('.pv-page', doc).forEach(p => { p.style.minHeight = (1100 * scale / 1.3) + 'px'; io.observe(p); });
      };
      const renderText = () => { doc.innerHTML = (d.sections || []).map((s, i) => `<div class="pv-tpage" data-sec="${i}"><h4>${esc(s.label)}</h4><p>${esc(s.text).replace(/\n{2,}/g, '</p><p>').replace(/\n/g, ' ')}</p><div class="pv-frbox"></div></div>`).join(''); linkRefs(doc); highlight(doc, hl); frButtons(doc, d); };
      $$('[data-m]', body).forEach(b => b.onclick = () => { mode = b.dataset.m; $$('[data-m]', body).forEach(x => x.classList.toggle('on', x === b)); mode === 'page' ? renderPages() : renderText(); });
      $$('[data-z]', body).forEach(b => b.onclick = () => { scale = Math.max(.6, Math.min(3, scale + (b.dataset.z === '+' ? .2 : -.2))); if (mode === 'page') renderPages(); });
      if (hl) { mode = 'text'; $$('[data-m]', body).forEach(x => x.classList.toggle('on', x.dataset.m === 'text')); renderText(); } else renderPages();
    } else if (d.type === 'epub') {
      const e = await epubLoad(d.url);
      doc.innerHTML = `<div class="pv-html">${e.chapters.map((c, i) => `<section data-sec="${i}">${c.html}</section>`).join('<hr>')}</div>`;
      linkRefs(doc); highlight(doc, hl);
    } else {
      let html = d.html;
      if (!html) { const x = await extract(d); html = x.html; }
      html = sanitize(html);   // y compris les documents importés avant ce correctif
      const wrap = document.createElement('div'); wrap.innerHTML = html;
      const secs = splitSections(html); const off = secs[0] && secs[0].label === 'Début' ? 1 : 0; let k = 0;
      if (off && wrap.firstElementChild) wrap.firstElementChild.dataset.sec = 0;
      [...wrap.children].forEach(n => { if (/^H[1-3]$/.test(n.nodeName)) n.dataset.sec = off + k++; });
      doc.innerHTML = `<div class="pv-html">${wrap.innerHTML}</div>`;
      linkRefs(doc); highlight(doc, hl);
    }
    if (sec) setTimeout(() => goSec(sec), 120);
  } catch (e) { doc.innerHTML = `<p class="bad pad">Impossible d’ouvrir ce document : ${esc(e.message || e)}</p>`; }
}
function highlight(root, q) {
  if (!q) return;
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const ns = [];
  while (w.nextNode()) if (re.test(w.currentNode.nodeValue)) ns.push(w.currentNode);
  ns.forEach(n => { const s = document.createElement('span'); s.innerHTML = esc(n.nodeValue).replace(re, m => `<mark>${m}</mark>`); n.replaceWith(s); });
  const f = $('mark', root); if (f) setTimeout(() => f.scrollIntoView({ block: 'center' }), 200);
}
document.addEventListener('view', e => { if (e.detail === 'private') show(); });
})();
