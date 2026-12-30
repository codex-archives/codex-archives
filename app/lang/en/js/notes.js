/* Notes : carnets, étiquettes, recherche, éditeur de texte riche (façon traitement de texte), versets insérés et liés. */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fl = f => f === 'Général' ? 'General' : f;
const N = { notes: [], folders: ['Général'], folder: '', tag: '', q: '', sort: 'updated', cur: null, dirty: false, timer: null };
const fmtDate = t => new Date(t).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
const textOf = html => window.htmlText(html);

async function loadAll() {
  N.notes = await window.Valide.all('notes', window.Valide.note);
  const meta = window.Valide.folders(await Store.get('notes-meta', 'folders'));
  if (meta) N.folders = meta.includes('Général') ? meta : ['Général', ...meta];
  N.notes.forEach(n => { if (n.folder && !N.folders.includes(n.folder)) N.folders.push(n.folder); });
}
const saveFolders = () => Store.put('notes-meta', 'folders', N.folders);

async function show() {
  const box = $('#notes-app');
  if (!box.dataset.ready) { box.dataset.ready = 1; build(box); await loadAll(); }
  renderSide(); renderList();
  if (!N.cur && N.notes.length) openNote(sorted()[0].id);
  else if (!N.notes.length) editorEmpty();
}
function build(box) {
  box.innerHTML = `
  <aside class="nt-side">
    <button class="primary nt-new">${icon('plus', 16)} New note</button>
    <button class="ghost nt-imp" title="Import one or more Markdown (.md) or text files as notes">${icon('upload', 15)} Import .md</button>
    <button class="ghost nt-graph" title="See your notes and their links as a graph (2D or 3D)">${icon('network', 15)} 2D / 3D graph</button>
    <input class="nt-q" placeholder="Search the notes…">
    <div class="nt-sec">Notebooks <button class="link nt-addf" title="New notebook">${icon('folder-plus', 15)}</button></div>
    <div class="nt-folders"></div>
    <div class="nt-sec">Tags</div>
    <div class="nt-tags"></div>
  </aside>
  <div class="nt-listcol">
    <div class="nt-listhead"><span class="nt-count"></span><select class="nt-sort"><option value="updated">Recently edited</option><option value="created">Recently created</option><option value="title">Title</option></select></div>
    <div class="nt-list"></div>
  </div>
  <div class="nt-editor"></div>`;
  $('.nt-new', box).onclick = () => newNote();
  $('.nt-imp', box).onclick = async () => {
    const files = await Store.import('mdimport', [{ name: 'Markdown and text', extensions: ['md', 'markdown', 'txt'] }]); if (!files || !files.length) return;
    for (const f of files) {
      const raw = await (await fetch(f.url)).text(); const t = (/^#\s+(.+)$/m.exec(raw) || [])[1] || f.name.replace(/\.[^.]+$/, '');
      const n = { id: uid(), title: t.trim(), html: window.mdToHtml(raw) || '<p><br></p>', folder: N.folder || 'Général', tags: [], created: Date.now(), updated: Date.now() };
      N.notes.push(n); await Store.put('notes', n.id, n); await Store.del('mdimport', f.id, f.file);
    }
    renderSide(); renderList(); openNote(N.notes[N.notes.length - 1].id, true);
  };
  $('.nt-graph', box).onclick = () => { if (window.NoteGraph) window.NoteGraph.open(box, sorted(), id => openNote(id)); };
  $('.nt-q', box).oninput = e => { N.q = e.target.value; renderList(); };
  $('.nt-sort', box).onchange = e => { N.sort = e.target.value; renderList(); };
  $('.nt-addf', box).onclick = async () => { const n = await Ask.prompt('Name of the new notebook:'); if (n && !N.folders.includes(n)) { N.folders.push(n); saveFolders(); renderSide(); } };
}
function renderSide() {
  const box = $('#notes-app');
  const cnt = f => N.notes.filter(n => !f || n.folder === f).length;
  $('.nt-folders', box).innerHTML = [['', 'All notes']].concat(N.folders.map(f => [f, fl(f)])).map(([k, l]) =>
    `<div class="nt-f${N.folder === k ? ' on' : ''}" data-f="${esc(k)}">${icon(k ? 'book-marked' : 'notebook-pen', 15)}<span>${esc(l)}</span><small>${cnt(k)}</small>${k && k !== 'Général' ? `<button class="link nt-delf" title="Delete the notebook">${icon('x', 13)}</button>` : ''}</div>`).join('');
  $$('.nt-f', box).forEach(x => x.onclick = e => {
    if (e.target.closest('.nt-delf')) { if (!confirm(`Delete the notebook “${x.dataset.f}”? Its notes will go to “General”.`)) return; N.notes.filter(n => n.folder === x.dataset.f).forEach(n => { n.folder = 'Général'; Store.put('notes', n.id, n); }); N.folders = N.folders.filter(f => f !== x.dataset.f); saveFolders(); N.folder = ''; renderSide(); renderList(); return; }
    N.folder = N.folder === x.dataset.f && x.dataset.f ? '' : x.dataset.f; renderSide(); renderList();
  });
  const tags = [...new Set(N.notes.flatMap(n => n.tags || []))].sort();
  $('.nt-tags', box).innerHTML = tags.length ? tags.map(t => `<button class="nt-tag${N.tag === t ? ' on' : ''}" data-t="${esc(t)}">#${esc(t)}</button>`).join('') : '<span class="muted">None</span>';
  $$('.nt-tag', box).forEach(x => x.onclick = () => { N.tag = N.tag === x.dataset.t ? '' : x.dataset.t; renderSide(); renderList(); });
}
function sorted() {
  const q = N.q.trim().toLowerCase();
  return N.notes.filter(n => (!N.folder || n.folder === N.folder) && (!N.tag || (n.tags || []).includes(N.tag)) && (!q || (n.title + ' ' + textOf(n.html)).toLowerCase().includes(q)))
    .sort((a, b) => N.sort === 'title' ? (a.title || '').localeCompare(b.title || '') : (b[N.sort] || 0) - (a[N.sort] || 0));
}
function renderList() {
  const box = $('#notes-app'); const L = sorted();
  $('.nt-count', box).textContent = `${L.length} note${L.length > 1 ? 's' : ''}`;
  $('.nt-list', box).innerHTML = L.map(n => `<div class="nt-item${N.cur && N.cur.id === n.id ? ' on' : ''}" data-id="${n.id}"><b>${esc(n.title || 'Untitled')}</b><p>${esc(textOf(n.html).slice(0, 110))}</p><small>${fmtDate(n.updated)} · ${esc(fl(n.folder || 'Général'))}${(n.tags || []).map(t => ' #' + esc(t)).join('')}</small></div>`).join('') || '<p class="muted pad">No notes here.</p>';
  $$('.nt-item', box).forEach(x => x.onclick = () => openNote(x.dataset.id));
}
async function newNote(extra = {}) {
  await flush();
  const n = Object.assign({ id: uid(), title: '', html: '<p><br></p>', folder: N.folder || 'Général', tags: [], created: Date.now(), updated: Date.now() }, extra);
  N.notes.push(n); await Store.put('notes', n.id, n);
  renderSide(); renderList(); openNote(n.id, true);
}
function editorEmpty() { $('.nt-editor', $('#notes-app')).innerHTML = `<div class="nt-empty">${icon('notebook-pen', 40)}<p>Create your first note: ideas, exegesis outlines, classes…</p></div>`; }

const FONTS = ['Gentium Book Plus', 'IBM Plex Sans', 'Georgia', 'Times New Roman', 'Arial', 'Verdana', 'Courier New'];
function toolbar() {
  const b = (cmd, ic, t, val) => `<button data-cmd="${cmd}"${val ? ` data-val="${esc(val)}"` : ''} title="${t}">${icon(ic, 16)}</button>`;
  return `<div class="ed-bar">
    ${b('undo', 'undo-2', 'Undo (Ctrl+Z)')}${b('redo', 'redo-2', 'Redo (Ctrl+Y)')}<span class="sep"></span>
    <select data-block title="Paragraph style"><option value="p">Normal</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="blockquote">Quote</option><option value="pre">Code</option></select>
    <select data-font title="Font">${FONTS.map(f => `<option>${f}</option>`).join('')}</select>
    <select data-size title="Size"><option value="2">Small</option><option value="3" selected>Normal</option><option value="4">Large</option><option value="5">Very large</option><option value="6">Huge</option></select><span class="sep"></span>
    ${b('bold', 'bold', 'Bold (Ctrl+B)')}${b('italic', 'italic', 'Italic (Ctrl+I)')}${b('underline', 'underline', 'Underline (Ctrl+U)')}${b('strikeThrough', 'strikethrough', 'Strikethrough')}
    <label class="ed-color" title="Text color">A<input type="color" data-color="foreColor" value="#b3261e"></label>
    <label class="ed-color hl" title="Highlight">${icon('highlighter', 15)}<input type="color" data-color="hiliteColor" value="#ffe066"></label><span class="sep"></span>
    ${b('justifyLeft', 'align-left', 'Align left')}${b('justifyCenter', 'align-center', 'Center')}
    ${b('insertUnorderedList', 'list', 'Bulleted list')}${b('insertOrderedList', 'list-ordered', 'Numbered list')}${b('indent', 'chevron-right', 'Increase indent')}${b('outdent', 'chevron-left', 'Decrease indent')}<span class="sep"></span>
    ${b('link', 'link-2', 'Link')}${b('table', 'table', 'Board')}${b('image', 'image', 'Image')}${b('verse', 'book-open', 'Insert an NT verse')}${b('greek', 'languages', 'Greek keyboard')}${b('insertHorizontalRule', 'minus', 'Horizontal line')}${b('removeFormat', 'eraser', 'Clear formatting')}
    <span class="sep"></span>${b('export', 'download', 'Export (Word, HTML, text)')}${b('print', 'file-text', 'Print / PDF')}${b('delete', 'trash-2', 'Delete the note')}
  </div>`;
}
function openNote(id, focusTitle) {
  flush();
  const n = N.notes.find(x => x.id === id); if (!n) return;
  N.cur = n; renderList();
  const E = $('.nt-editor', $('#notes-app'));
  E.innerHTML = `${toolbar()}
    <div class="ed-meta"><input class="ed-title" placeholder="Note title" value="${esc(n.title)}">
      <select class="ed-folder">${N.folders.map(f => `<option value="${esc(f)}"${f === n.folder ? ' selected' : ''}>${esc(fl(f))}</option>`).join('')}</select>
      <input class="ed-tags" placeholder="tags, separated by commas" value="${esc((n.tags || []).join(', '))}"></div>
    <div class="ed-kbdwrap hidden"><div class="ed-gline"><input class="ed-gin greek" placeholder="Type or compose the Greek here, then “Insert”" data-kbd><button class="ghost ed-gins">Insert into the note</button></div><div class="kbd ed-kbd"></div></div>
    <div class="ed-page"><div class="ed-doc" contenteditable="true" spellcheck="true">${window.safeNote(n.html)}</div></div>
    <div class="ed-status"><span class="ed-words"></span><span class="ed-saved muted"></span></div>`;
  const doc = $('.ed-doc', E);
  try { document.execCommand('styleWithCSS', false, true); } catch (e) { /* rien */ }
  const changed = () => { N.dirty = true; $('.ed-saved', E).textContent = 'Editing…'; clearTimeout(N.timer); N.timer = setTimeout(flush, 800); words(); };
  const words = () => { const t = doc.innerText.trim(); $('.ed-words', E).textContent = `${t ? t.split(/\s+/).length : 0} words · ${t.length} characters`; };
  words();
  // collage : nettoyé avant d’entrer dans la note
  let inside = false; doc.addEventListener('dragstart', () => { inside = true; }); doc.addEventListener('dragend', () => { inside = false; });
  doc.addEventListener('drop', e => {
    const t = e.dataTransfer; if (inside || !t) { inside = false; return; } e.preventDefault();
    const h = t.getData('text/html'), x = t.getData('text/plain'); if (!h && !x) return;
    const rg = document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY); doc.focus();
    if (rg && doc.contains(rg.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(rg); }
    document.execCommand(h ? 'insertHTML' : 'insertText', false, h ? window.safeNote(h) : x);
  });
  doc.addEventListener('paste', e => { const h = e.clipboardData && e.clipboardData.getData('text/html'); if (!h || [...e.clipboardData.files].length) return; e.preventDefault(); document.execCommand('insertHTML', false, window.safeNote(h)); });
  doc.addEventListener('input', changed);
  $('.ed-title', E).oninput = changed; $('.ed-folder', E).onchange = changed; $('.ed-tags', E).onchange = changed;
  doc.addEventListener('click', e => { const a = e.target.closest('a.vref'); if (a && (e.ctrlKey || !doc.matches(':focus') || true)) { const [b, c, v] = a.dataset.ref.split('.').map(Number); if (e.ctrlKey || e.metaKey || a.dataset.ref) { e.preventDefault(); window.TA.goRef({ b, c, v }); } } });
  let savedRange = null;
  doc.addEventListener('blur', () => { const s = getSelection(); if (s.rangeCount) savedRange = s.getRangeAt(0).cloneRange(); });
  Greek.buildKeyboard($('.ed-kbd', E), () => $('.ed-gin', E));
  $('.ed-gins', E).onclick = () => { const t = $('.ed-gin', E).value; if (!t) return; doc.focus(); if (savedRange) { const s = getSelection(); s.removeAllRanges(); s.addRange(savedRange); } document.execCommand('insertText', false, t); $('.ed-gin', E).value = ''; changed(); };
  $$('[data-cmd]', E).forEach(btn => btn.onmousedown = e => { e.preventDefault(); cmd(btn.dataset.cmd, doc); changed(); });
  $('[data-block]', E).onchange = e => { doc.focus(); document.execCommand('formatBlock', false, e.target.value); changed(); };
  $('[data-font]', E).onchange = e => { doc.focus(); document.execCommand('fontName', false, e.target.value); changed(); };
  $('[data-size]', E).onchange = e => { doc.focus(); document.execCommand('fontSize', false, e.target.value); changed(); };
  $$('[data-color]', E).forEach(i => i.oninput = () => { doc.focus(); document.execCommand(i.dataset.color, false, i.value); changed(); });
  if (focusTitle) $('.ed-title', E).focus();
}
async function cmd(c, doc) {
  doc.focus();
  if (c === 'link') { const rg = keepSel(); const u = await Ask.prompt('Link address, or Bible reference (e.g. Jn 3:16):'); if (!u) return; backSel(rg); const r = window.TA.parseRef(u); if (r) insertHtml(`<a class="vref" data-ref="${r.b}.${r.c}.${r.v || 1}" href="#">${esc(u)}</a>&nbsp;`); else document.execCommand('createLink', false, u); return; }
  if (c === 'table') { const rg = keepSel(); const r = +(await Ask.prompt('Number of rows?', '3')) || 0, k = +(await Ask.prompt('Number of columns?', '3')) || 0; if (!r || !k) return; backSel(rg); insertHtml(`<table class="ed-table">${Array.from({ length: r }, (_, i) => `<tr>${Array.from({ length: k }, () => i ? '<td><br></td>' : '<th><br></th>').join('')}</tr>`).join('')}</table><p><br></p>`); return; }
  if (c === 'image') { const f = await pickImage(); if (f) insertHtml(`<img src="${f}" class="ed-img">`); return; }
  if (c === 'verse') { await insertVerse(); return; }
  if (c === 'greek') { $('.ed-kbdwrap').classList.toggle('hidden'); return; }
  if (c === 'export') return exportNote();
  if (c === 'print') return printNote();
  if (c === 'delete') return deleteNote();
  document.execCommand(c, false, null);
}
function insertHtml(h) { document.execCommand('insertHTML', false, h); }
// l'insertion se fait après une boîte de dialogue : on mémorise la sélection avant, on la rétablit après
const keepSel = () => { const s = getSelection(); return s.rangeCount ? s.getRangeAt(0).cloneRange() : null; };
const backSel = r => { const d = $('.ed-doc'); if (d) d.focus(); if (r) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); } };
function pickImage() { return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => { const f = i.files[0]; if (!f) return res(null); const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); }; i.click(); }); }
async function insertVerse() {
  const rg = keepSel(); const q = await Ask.prompt('Reference (e.g. Jn 1:1-5):'); if (!q) return;
  const r = window.TA.parseRef(q); if (!r) { alert('Reference not recognized.'); return; }
  const S = window.TA.S; const tr = await window.TA.trBook(S.trc, r.b); const ch = tr[r.c] || {};
  const v1 = r.v || 1, v2 = r.v2 || (r.v ? r.v : Object.keys(ch).length);
  const txt = Array.from({ length: v2 - v1 + 1 }, (_, i) => v1 + i).filter(v => ch[v]).map(v => `<sup>${v}</sup>${esc(ch[v])}`).join(' ');
  const label = window.TA.refLabel(r.b, r.c, v1) + (v2 !== v1 ? '-' + v2 : '');
  backSel(rg); insertHtml(`<blockquote class="ed-verse">${txt} <a class="vref" data-ref="${r.b}.${r.c}.${v1}" href="#">(${esc(label)}, ${esc(S.trc)})</a></blockquote><p><br></p>`);
}
async function flush() {
  clearTimeout(N.timer);
  const n = N.cur; const E = $('.nt-editor', $('#notes-app'));
  if (!n || !N.dirty || !E || !$('.ed-doc', E)) return;
  n.title = $('.ed-title', E).value.trim(); n.html = $('.ed-doc', E).innerHTML; n.folder = $('.ed-folder', E).value;
  n.tags = $('.ed-tags', E).value.split(',').map(x => x.trim()).filter(Boolean); n.updated = Date.now();
  N.dirty = false; await Store.put('notes', n.id, n);
  const s = $('.ed-saved', E); if (s) s.textContent = 'Saved';
  renderList(); renderSide();
}
async function deleteNote() {
  const n = N.cur; if (!n) return;
  if (Prefs.get('confirmDelete', true) && !confirm(`Delete the note “${n.title || 'Untitled'}”?`)) return;
  await Store.del('notes', n.id); N.notes = N.notes.filter(x => x !== n); N.cur = null; N.dirty = false;
  renderSide(); renderList(); const L = sorted(); if (L.length) openNote(L[0].id); else editorEmpty();
}
function noteDoc(n) { return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(n.title)}</title><style>body{font-family:'Gentium Book Plus',Georgia,serif;max-width:760px;margin:40px auto;line-height:1.55} blockquote{border-left:3px solid #9a5b1e;margin:10px 0;padding:4px 14px;color:#333} table{border-collapse:collapse} td,th{border:1px solid #999;padding:4px 8px} img{max-width:100%}</style></head><body><h1>${esc(n.title)}</h1>${window.safeNote(n.html)}</body></html>`; }
async function exportNote() {
  await flush(); const n = N.cur; if (!n) return;
  const kind = await Ask.choose('Export format for the note:', [['1', 'Word (.doc)'], ['2', 'Web page (.html)'], ['3', 'Text (.txt)']]); if (!kind) return;
  const base = (n.title || 'note').replace(/[^\w\- àâçéèêëîïôûùüÿœ]/gi, '_');
  if (kind === '3') return Store.saveAs(base + '.txt', n.title + '\n\n' + textOf(n.html), false, [{ name: 'Text', extensions: ['txt'] }]);
  if (kind === '2') return Store.saveAs(base + '.html', noteDoc(n), false, [{ name: 'Web page', extensions: ['html'] }]);
  return Store.saveAs(base + '.doc', noteDoc(n).replace('<html>', '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">'), false, [{ name: 'Word', extensions: ['doc'] }]);
}
async function printNote() {
  await flush(); const n = N.cur; if (!n) return;
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0'; document.body.appendChild(f);
  f.srcdoc = noteDoc(n); f.onload = () => { f.contentWindow.print(); setTimeout(() => f.remove(), 1000); };
}
document.addEventListener('view', e => { if (e.detail === 'notes') show(); else flush(); });
window.Notes = { show, newFor: async (title, html) => { window.TA.showView('notes'); await show(); newNote({ title, html }); } };
})();
