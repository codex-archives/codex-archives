/* Tableau : tableau blanc façon draw.io (formes, connecteurs, texte, post-it, stylo) en 2D, et scène 3D (volumes, étiquettes, liens). */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NS = 'http://www.w3.org/2000/svg';
const B = { boards: [], cur: null, tool: 'select', sel: new Set(), hist: [], fut: [], grid: true, saveT: null };
const DEF = { stroke: '#2b2b2b', fill: '#ffffff', sw: 2, dash: '', opacity: 1, fontSize: 18, color: '#1d1d1d' };
let style = Object.assign({}, DEF);
const PALETTE = ['#ffffff', '#fff3bf', '#d3f9d8', '#d0ebff', '#ffe3e3', '#e5dbff', '#ffd8a8', '#e9ecef', '#2b2b2b', '#c92a2a', '#2b8a3e', '#1864ab', '#e67700', '#862e9c', '#0b7285', 'transparent'];
const SHAPES2D = [['select', 'mouse-pointer-2', 'Sélection (V)'], ['hand', 'hand', 'Déplacer la vue (H, ou clic du milieu)'], ['rect', 'square', 'Rectangle (R)'], ['ellipse', 'circle', 'Ellipse (O)'], ['diamond', 'diamond', 'Losange (D)'], ['triangle', 'triangle', 'Triangle'], ['hexagon', 'hexagon', 'Hexagone'], ['cylinder', 'cylinder', 'Cylindre'], ['note', 'sticky-note', 'Post-it (N)'], ['text', 'type', 'Texte (T)'], ['line', 'minus', 'Trait (L)'], ['arrow', 'arrow-up-right', 'Flèche (A)'], ['connector', 'spline', 'Connecteur entre deux formes (C)'], ['pen', 'pencil', 'Crayon (P)'], ['eraser', 'eraser', 'Gomme (E)'], ['image', 'image', 'Image']];
const KEYS = { v: 'select', h: 'hand', r: 'rect', o: 'ellipse', d: 'diamond', n: 'note', t: 'text', l: 'line', a: 'arrow', c: 'connector', p: 'pen', e: 'eraser' };

// ================================================================== stockage
async function loadBoards() { B.boards = (await window.Valide.all('boards', window.Valide.board)).sort((a, b) => b.updated - a.updated); }
function newBoard(title = 'Nouveau tableau') { const b = { id: uid(), title, mode: '2d', items: [], items3d: [], view: { x: 0, y: 0, k: 1 }, updated: Date.now() }; B.boards.unshift(b); return b; }
function save() { clearTimeout(B.saveT); B.saveT = setTimeout(() => { if (B.cur) { B.cur.updated = Date.now(); Store.put('boards', B.cur.id, B.cur); } }, 400); }
function snapshot() { B.hist.push(JSON.stringify({ items: B.cur.items, items3d: B.cur.items3d })); if (B.hist.length > 120) B.hist.shift(); B.fut = []; }
function undo() { if (!B.hist.length) return; B.fut.push(JSON.stringify({ items: B.cur.items, items3d: B.cur.items3d })); Object.assign(B.cur, JSON.parse(B.hist.pop())); B.sel.clear(); redraw(); save(); }
function redo() { if (!B.fut.length) return; B.hist.push(JSON.stringify({ items: B.cur.items, items3d: B.cur.items3d })); Object.assign(B.cur, JSON.parse(B.fut.pop())); B.sel.clear(); redraw(); save(); }
const redraw = () => B.cur.mode === '3d' ? D3.sync() : render2d();

// ================================================================== interface générale
async function show() {
  const box = $('#board-app');
  if (!box.dataset.ready) {
    box.dataset.ready = 1;
    await loadBoards();
    if (!B.boards.length) { const b = newBoard('Mon premier tableau'); Store.put('boards', b.id, b); }
    B.cur = B.boards[0];
    box.innerHTML = `
    <div class="bd-top">
      <select class="bd-list"></select>
      <button class="ghost" data-a="new" title="Nouveau tableau">${icon('plus', 15)}</button><button class="ghost" data-a="ren" title="Renommer">${icon('pencil', 15)}</button><button class="ghost" data-a="del" title="Supprimer ce tableau">${icon('trash-2', 15)}</button>
      <span class="sep"></span><div class="seg small bd-mode"><button data-m="2d">${icon('layers', 14)} 2D</button><button data-m="3d">${icon('box', 14)} 3D</button></div>
      <span class="sep"></span><button class="ghost" data-a="undo" title="Annuler (Ctrl+Z)">${icon('undo-2', 15)}</button><button class="ghost" data-a="redo" title="Rétablir (Ctrl+Y)">${icon('redo-2', 15)}</button>
      <button class="ghost" data-a="zout" title="Dézoomer">${icon('zoom-out', 15)}</button><span class="bd-zoom">100 %</span><button class="ghost" data-a="zin" title="Zoomer">${icon('zoom-in', 15)}</button><button class="ghost" data-a="fit" title="Tout voir">${icon('maximize', 15)}</button>
      <button class="ghost" data-a="grid" title="Grille">${icon('grid-3x3', 15)}</button>
      <span class="sep"></span><button class="ghost" data-a="png" title="Exporter en image PNG">${icon('download', 15)} PNG</button><button class="ghost" data-a="svg" title="Exporter en SVG (2D)">SVG</button><button class="ghost" data-a="impc" title="Importer une notion de « Expérience de pensée » dans ce tableau (modifiable)">${icon('brain', 15)} Notion</button><button class="ghost" data-a="impn" title="Insérer une de tes notes dans ce tableau">${icon('notebook-pen', 15)} Note</button><button class="ghost" data-a="clear" title="Tout effacer">${icon('eraser', 15)}</button>
    </div>
    <div class="bd-main"><div class="bd-tools"></div><div class="bd-stage"><svg class="bd-svg" tabindex="0"><defs>
      <pattern id="bd-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="var(--line)" stroke-width=".6"/></pattern>
      <marker id="bd-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>
      <rect class="bd-gridrect" x="-50000" y="-50000" width="100000" height="100000" fill="url(#bd-grid)"/><g class="bd-world"></g><g class="bd-ui"></g></svg>
      <div class="bd-3d hidden"></div><textarea class="bd-edit hidden"></textarea></div>
      <aside class="bd-props"></aside></div>`;
    $('.bd-list', box).onchange = e => { B.cur = B.boards.find(b => b.id === e.target.value); B.sel.clear(); B.hist = []; B.fut = []; setMode(B.cur.mode); };
    $$('.bd-top [data-a]', box).forEach(b => b.onclick = () => topAction(b.dataset.a));
    $$('.bd-mode button', box).forEach(b => b.onclick = () => { B.cur.mode = b.dataset.m; save(); setMode(b.dataset.m); });
    init2d();
  }
  fillList(); setMode(B.cur.mode);
}
function fillList() { const s = $('.bd-list'); s.innerHTML = B.boards.map(b => `<option value="${b.id}"${b === B.cur ? ' selected' : ''}>${esc(b.title)}</option>`).join(''); }
async function topAction(a) {
  if (a === 'new') { const t = await Ask.prompt('Titre du tableau :', 'Nouveau tableau'); if (!t) return; B.cur = newBoard(t); save(); fillList(); setMode('2d'); }
  if (a === 'ren') { const t = await Ask.prompt('Titre du tableau :', B.cur.title); if (t) { B.cur.title = t; save(); fillList(); } }
  if (a === 'del') { if (Prefs.get('confirmDelete', true) && !confirm(`Supprimer le tableau « ${B.cur.title} » ?`)) return; await Store.del('boards', B.cur.id); B.boards = B.boards.filter(b => b !== B.cur); if (!B.boards.length) newBoard('Nouveau tableau'); B.cur = B.boards[0]; save(); fillList(); setMode(B.cur.mode); }
  if (a === 'undo') undo(); if (a === 'redo') redo();
  if (a === 'grid') { B.grid = !B.grid; $('.bd-gridrect').style.display = B.grid ? '' : 'none'; if (D3.grid) D3.grid.visible = B.grid; }
  if (a === 'zin' || a === 'zout') { if (B.cur.mode === '3d') D3.zoom(a === 'zin' ? .8 : 1.25); else zoomAt(a === 'zin' ? 1.2 : 1 / 1.2); }
  if (a === 'fit') { if (B.cur.mode === '3d') D3.home(); else fit(); }
  if (a === 'clear') { if (!confirm('Tout effacer sur ce tableau ?')) return; snapshot(); if (B.cur.mode === '3d') B.cur.items3d = []; else B.cur.items = []; B.sel.clear(); redraw(); save(); }
  if (a === 'impc') return importConcept();
  if (a === 'impn') return importNote();
  if (a === 'png') exportPng(); if (a === 'svg') exportSvg();
}
// ------------------------------------------------------------ import de notions (Expérience de pensée) et de notes
const lighten = (hex, k = .8) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#ffffff'; const n = parseInt(m[1], 16); const f = v => Math.round(v + (255 - v) * k); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(v => v.toString(16).padStart(2, '0')).join(''); };
const wrapText = (t, n) => { const out = []; let l = ''; for (const w of String(t).split(/\s+/)) { if ((l + ' ' + w).trim().length > n) { out.push(l); l = w; } else l = (l + ' ' + w).trim(); } if (l) out.push(l); return out.join('\n'); };
async function importConcept() {
  if (B.cur.mode === '3d') { await Ask.choose('L’import de notions se fait dans un tableau 2D.', []); return; }
  const list = (window.THINK_DATA || []).filter(e => e.nodes && e.nodes.length);
  if (!list.length) return;
  const groups = {}; list.forEach(e => (groups[e.group] = groups[e.group] || []).push(e));
  const pick = await new Promise(res => {
    const ov = document.createElement('div'); ov.className = 'ask-ov';
    ov.innerHTML = `<div class="ask-box" style="max-height:80vh;overflow:auto"><b>Quelle notion importer ?</b>${Object.entries(groups).map(([g, es]) => `<div><small class="muted">${esc(g)}</small>${es.map(e => `<button type="button" class="ghost" style="display:block;width:100%;text-align:left" data-k="${esc(e.id)}">${esc(e.title)}</button>`).join('')}</div>`).join('')}<div class="ask-btns"><button type="button" class="ghost" data-k="">Annuler</button></div></div>`;
    document.body.appendChild(ov); ov.onclick = e => { const b = e.target.closest('[data-k]'); if (b) { ov.remove(); res(b.dataset.k || null); } else if (e.target === ov) { ov.remove(); res(null); } };
  });
  if (!pick) return; const E = list.find(e => e.id === pick); snapshot();
  const [cx, cy] = center(); const S = 150, ids = {};
  const x0 = Math.min(...E.nodes.map(n => n.x)), y0 = Math.min(...E.nodes.map(n => n.y)), x1 = Math.max(...E.nodes.map(n => n.x)), y1 = Math.max(...E.nodes.map(n => n.y));
  const base = it => Object.assign({ id: uid(), stroke: '#2b2b2b', fill: '#ffffff', sw: 2, dash: '', opacity: 1, fontSize: 15, color: '#1d1d1d', text: '' }, it);
  const title = base({ type: 'text', x: cx - 260, y: cy - (y1 - y0) * S / 2 - 120, w: 520, h: 34, fill: 'transparent', stroke: 'transparent', sw: 0, fontSize: 24, text: E.title, bold: true });
  B.cur.items.push(title);
  for (const n of E.nodes) {
    const it = base({ type: 'ellipse', x: cx + (n.x - (x0 + x1) / 2) * S - 70, y: cy + (n.y - (y0 + y1) / 2) * -S - 36, w: 140, h: 72, fill: lighten(n.c), stroke: n.c || '#2b2b2b', text: wrapText(n.label, 16) });
    ids[n.id] = it.id; B.cur.items.push(it);
  }
  for (const e of E.edges || []) if (ids[e[0]] && ids[e[1]]) B.cur.items.push(base({ type: 'connector', from: ids[e[0]], to: ids[e[1]], text: e[2] || '', fontSize: 13 }));
  B.sel.clear(); render2d(); fit(); save();
}
async function importNote() {
  const L = await Store.list('notes'); const notes = (await Promise.all(L.map(f => Store.get('notes', f.id)))).filter(Boolean).sort((a, b) => b.updated - a.updated);
  if (!notes.length) { await Ask.choose('Tu n’as pas encore de note.', []); return; }
  const k = await Ask.choose('Quelle note insérer dans le tableau ?', notes.slice(0, 30).map(n => [n.id, esc(n.title || 'Sans titre')]));
  if (!k) return; const n = notes.find(x => x.id === k); snapshot();
  const d = new DOMParser().parseFromString(n.html || '', 'text/html').body; const txt = (d.innerText || d.textContent || '').trim().replace(/\n{3,}/g, '\n\n');
  const [cx, cy] = center();
  B.cur.items.push({ id: uid(), type: 'note', x: cx - 150, y: cy - 110, w: 300, h: 220, fill: '#fff3bf', stroke: '#d9c27a', sw: 1, dash: '', opacity: 1, fontSize: 14, color: '#1d1d1d', text: (n.title ? n.title + '\n\n' : '') + wrapText(txt.slice(0, 600), 38) + (txt.length > 600 ? '…' : '') });
  B.sel.clear(); render2d(); save();
}
function setMode(m) {
  $$('.bd-mode button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  $('.bd-svg').classList.toggle('hidden', m === '3d'); $('.bd-3d').classList.toggle('hidden', m !== '3d');
  if (m === '3d') { D3.start(); toolbar3d(); } else { D3.stop(); toolbar2d(); render2d(); }
  props();
}

// ================================================================== 2D
let svg, world, ui;
const view = () => B.cur.view;
function applyView() { world.setAttribute('transform', `translate(${view().x} ${view().y}) scale(${view().k})`); ui.setAttribute('transform', world.getAttribute('transform')); $('.bd-gridrect').setAttribute('transform', world.getAttribute('transform')); $('.bd-zoom').textContent = Math.round(view().k * 100) + ' %'; }
const toWorld = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left - view().x) / view().k, (e.clientY - r.top - view().y) / view().k]; };
function zoomAt(f, cx, cy) { const r = svg.getBoundingClientRect(); cx = cx ?? r.width / 2; cy = cy ?? r.height / 2; const v = view(); const k = Math.max(.1, Math.min(6, v.k * f)); v.x = cx - (cx - v.x) * k / v.k; v.y = cy - (cy - v.y) * k / v.k; v.k = k; applyView(); save(); }
function fit() { const its = B.cur.items; if (!its.length) { Object.assign(view(), { x: 0, y: 0, k: 1 }); applyView(); return; } const bb = its.map(bbox); const x0 = Math.min(...bb.map(b => b[0])), y0 = Math.min(...bb.map(b => b[1])), x1 = Math.max(...bb.map(b => b[2])), y1 = Math.max(...bb.map(b => b[3])); const r = svg.getBoundingClientRect(); const k = Math.min(2, .9 * Math.min(r.width / (x1 - x0 || 1), r.height / (y1 - y0 || 1))); Object.assign(view(), { k, x: r.width / 2 - k * (x0 + x1) / 2, y: r.height / 2 - k * (y0 + y1) / 2 }); applyView(); save(); }
function bbox(it) {
  if (it.pts) { const xs = it.pts.map(p => p[0]), ys = it.pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
  if (it.type === 'connector') { const e = connEnds(it); return e ? [Math.min(e[0][0], e[1][0]), Math.min(e[0][1], e[1][1]), Math.max(e[0][0], e[1][0]), Math.max(e[0][1], e[1][1])] : [0, 0, 0, 0]; }
  return [it.x, it.y, it.x + it.w, it.y + it.h];
}
function toolbar2d() {
  const t = $('.bd-tools'); t.innerHTML = SHAPES2D.map(([k, ic, tt]) => `<button data-t="${k}" title="${tt}" class="${B.tool === k ? 'on' : ''}">${icon(ic, 18)}</button>`).join('');
  $$('button', t).forEach(b => b.onclick = () => setTool(b.dataset.t));
}
function setTool(t) {
  if (t === 'image') { pickImage(); return; }
  B.tool = t; $$('.bd-tools button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); svg.dataset.tool = t;
  if (t !== 'select') { B.sel.clear(); render2d(); props(); }
}
function pickImage() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
  i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => { snapshot(); const k = Math.min(1, 480 / img.width); const c = center(); const it = { id: uid(), type: 'image', src: r.result, x: c[0] - img.width * k / 2, y: c[1] - img.height * k / 2, w: img.width * k, h: img.height * k, opacity: 1 }; B.cur.items.push(it); B.sel = new Set([it.id]); render2d(); props(); save(); }; img.src = r.result; }; r.readAsDataURL(f); };
  i.click();
}
const center = () => { const r = svg.getBoundingClientRect(); return [(r.width / 2 - view().x) / view().k, (r.height / 2 - view().y) / view().k]; };
const shapeById = id => B.cur.items.find(i => i.id === id);
function connEnds(it) {
  const a = shapeById(it.from), b = shapeById(it.to); if (!a || !b) return null;
  const ca = [a.x + a.w / 2, a.y + a.h / 2], cb = [b.x + b.w / 2, b.y + b.h / 2];
  const clip = (s, from, to) => { const dx = to[0] - from[0], dy = to[1] - from[1]; const tx = dx ? (s.w / 2) / Math.abs(dx) : Infinity, ty = dy ? (s.h / 2) / Math.abs(dy) : Infinity; const t = Math.min(tx, ty, 1); return [from[0] + dx * t, from[1] + dy * t]; };
  return [clip(a, ca, cb), clip(b, cb, ca)];
}
function shapePath(it) {
  const { x, y, w, h } = it;
  switch (it.type) {
    case 'diamond': return `M${x + w / 2} ${y}L${x + w} ${y + h / 2}L${x + w / 2} ${y + h}L${x} ${y + h / 2}Z`;
    case 'triangle': return `M${x + w / 2} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`;
    case 'hexagon': return `M${x + w * .25} ${y}L${x + w * .75} ${y}L${x + w} ${y + h / 2}L${x + w * .75} ${y + h}L${x + w * .25} ${y + h}L${x} ${y + h / 2}Z`;
    case 'cylinder': { const ry = Math.min(h * .15, 18); return `M${x} ${y + ry}A${w / 2} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}A${w / 2} ${ry} 0 0 1 ${x} ${y + h - ry}Z M${x} ${y + ry}A${w / 2} ${ry} 0 0 0 ${x + w} ${y + ry}`; }
  }
  return '';
}
function itemSvg(it) {
  const st = `stroke="${it.stroke}" stroke-width="${it.sw}" fill="${it.fill}" opacity="${it.opacity ?? 1}"${it.dash ? ` stroke-dasharray="${it.dash}"` : ''}`;
  let g = '';
  switch (it.type) {
    case 'rect': g = `<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" rx="${it.rx || 6}" ${st}/>`; break;
    case 'ellipse': g = `<ellipse cx="${it.x + it.w / 2}" cy="${it.y + it.h / 2}" rx="${Math.abs(it.w / 2)}" ry="${Math.abs(it.h / 2)}" ${st}/>`; break;
    case 'diamond': case 'triangle': case 'hexagon': case 'cylinder': g = `<path d="${shapePath(it)}" ${st}/>`; break;
    case 'note': g = `<g opacity="${it.opacity ?? 1}"><rect x="${it.x + 3}" y="${it.y + 4}" width="${it.w}" height="${it.h}" fill="rgba(0,0,0,.12)"/><rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" fill="${it.fill}" stroke="${it.stroke}" stroke-width="${it.sw * .5}"/></g>`; break;
    case 'image': g = `<image href="${it.src}" x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" opacity="${it.opacity ?? 1}" preserveAspectRatio="none"/>`; break;
    case 'pen': g = `<path d="${smooth(it.pts)}" fill="none" stroke="${it.stroke}" stroke-width="${it.sw}" stroke-linecap="round" stroke-linejoin="round" opacity="${it.opacity ?? 1}"/>`; break;
    case 'line': case 'arrow': g = `<line x1="${it.pts[0][0]}" y1="${it.pts[0][1]}" x2="${it.pts[1][0]}" y2="${it.pts[1][1]}" stroke="${it.stroke}" stroke-width="${it.sw}"${it.dash ? ` stroke-dasharray="${it.dash}"` : ''}${it.type === 'arrow' ? ' marker-end="url(#bd-arr)"' : ''} opacity="${it.opacity ?? 1}"/>`; break;
    case 'connector': { const e = connEnds(it); if (!e) return ''; g = `<line x1="${e[0][0]}" y1="${e[0][1]}" x2="${e[1][0]}" y2="${e[1][1]}" stroke="${it.stroke}" stroke-width="${it.sw}"${it.dash ? ` stroke-dasharray="${it.dash}"` : ''} marker-end="url(#bd-arr)" opacity="${it.opacity ?? 1}"/>`; if (it.text) { const mx = (e[0][0] + e[1][0]) / 2, my = (e[0][1] + e[1][1]) / 2; g += `<text x="${mx}" y="${my - 6}" text-anchor="middle" font-size="${it.fontSize * .8}" fill="${it.color}" paint-order="stroke" stroke="var(--paper)" stroke-width="4">${esc(it.text)}</text>`; } return `<g data-id="${it.id}">${g}<line class="hit" x1="${e[0][0]}" y1="${e[0][1]}" x2="${e[1][0]}" y2="${e[1][1]}"/></g>`; }
  }
  if (it.text && !['line', 'arrow', 'pen', 'image'].includes(it.type)) {
    const lines = String(it.text).split('\n'); const fs = it.fontSize || 18; const cx = it.x + it.w / 2;
    const y0 = it.type === 'text' ? it.y + fs : it.y + it.h / 2 - (lines.length - 1) * fs * .6 + fs * .35;
    g += `<text x="${it.type === 'text' ? it.x : cx}" y="${y0}" text-anchor="${it.type === 'text' ? 'start' : 'middle'}" font-size="${fs}" fill="${it.color}" font-family="var(--serif)" font-weight="${it.bold ? 700 : 400}">${lines.map((l, i) => `<tspan x="${it.type === 'text' ? it.x : cx}" dy="${i ? fs * 1.2 : 0}">${esc(l)}</tspan>`).join('')}</text>`;
  }
  if (['line', 'arrow', 'pen'].includes(it.type)) g += `<path class="hit" d="${it.type === 'pen' ? smooth(it.pts) : `M${it.pts[0][0]} ${it.pts[0][1]}L${it.pts[1][0]} ${it.pts[1][1]}`}"/>`;
  return `<g data-id="${it.id}">${g}</g>`;
}
function smooth(p) { if (!p || !p.length) return ''; let d = `M${p[0][0]} ${p[0][1]}`; for (let i = 1; i < p.length; i++) { const m = [(p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2]; d += `Q${p[i - 1][0]} ${p[i - 1][1]} ${m[0]} ${m[1]}`; } return d + `L${p[p.length - 1][0]} ${p[p.length - 1][1]}`; }
function render2d() {
  if (!world || !B.cur) return;
  const its = B.cur.items;
  world.innerHTML = its.filter(i => i.type === 'connector').map(itemSvg).join('') + its.filter(i => i.type !== 'connector').map(itemSvg).join('');
  // poignées de sélection
  ui.innerHTML = [...B.sel].map(id => { const it = shapeById(id); if (!it) return ''; const b = bbox(it); const pad = 4 / view().k; return `<rect class="sel-box" x="${b[0] - pad}" y="${b[1] - pad}" width="${b[2] - b[0] + 2 * pad}" height="${b[3] - b[1] + 2 * pad}"/>` + (it.w !== undefined && !it.pts ? `<rect class="sel-h" data-h="${id}" x="${b[2] - 5 / view().k}" y="${b[3] - 5 / view().k}" width="${10 / view().k}" height="${10 / view().k}"/>` : ''); }).join('');
  applyView();
}
function hitItem(e) { const t = document.elementFromPoint(e.clientX, e.clientY) || e.target; const g = t.closest && t.closest('.bd-world [data-id]'); return g ? shapeById(g.dataset.id) : null; }
function init2d() {
  svg = $('.bd-svg'); world = $('.bd-world'); ui = $('.bd-ui');
  let drag = null;
  svg.addEventListener('wheel', e => { if (B.cur.mode !== '2d') return; e.preventDefault(); if (e.ctrlKey || e.metaKey || true) { const r = svg.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - r.left, e.clientY - r.top); } }, { passive: false });
  svg.addEventListener('pointerdown', e => {
    svg.focus(); const p = toWorld(e); const it = hitItem(e);
    if (e.button === 1 || B.tool === 'hand' || (e.button === 0 && e.altKey)) { drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, vx: view().x, vy: view().y }; svg.setPointerCapture(e.pointerId); return; }
    const h = e.target.closest('.sel-h');
    if (h) { const t = shapeById(h.dataset.h); snapshot(); drag = { kind: 'resize', it: t, p, w: t.w, h: t.h }; svg.setPointerCapture(e.pointerId); return; }
    if (B.tool === 'select') {
      if (it) { if (e.shiftKey) B.sel.has(it.id) ? B.sel.delete(it.id) : B.sel.add(it.id); else if (!B.sel.has(it.id)) B.sel = new Set([it.id]); snapshot(); drag = { kind: 'move', p, orig: [...B.sel].map(id => [id, JSON.parse(JSON.stringify(shapeById(id)))]) }; }
      else { if (!e.shiftKey) B.sel.clear(); drag = { kind: 'marquee', p }; }
      render2d(); props(); svg.setPointerCapture(e.pointerId); return;
    }
    if (B.tool === 'eraser') { snapshot(); drag = { kind: 'erase' }; if (it) removeItems([it.id]); svg.setPointerCapture(e.pointerId); return; }
    if (B.tool === 'connector') { if (it && it.w !== undefined && it.type !== 'connector') { drag = { kind: 'conn', from: it, p }; svg.setPointerCapture(e.pointerId); } return; }
    snapshot();
    const base = { id: uid(), stroke: style.stroke, fill: style.fill, sw: style.sw, dash: style.dash, opacity: style.opacity, fontSize: style.fontSize, color: style.color, text: '' };
    let n;
    if (B.tool === 'pen') n = Object.assign(base, { type: 'pen', pts: [p] });
    else if (B.tool === 'line' || B.tool === 'arrow') n = Object.assign(base, { type: B.tool, pts: [p, p] });
    else if (B.tool === 'text') { n = Object.assign(base, { type: 'text', x: p[0], y: p[1], w: 200, h: 30, fill: 'transparent', stroke: 'transparent', text: '' }); B.cur.items.push(n); B.sel = new Set([n.id]); render2d(); editText(n); setTool('select'); return; }
    else if (B.tool === 'note') n = Object.assign(base, { type: 'note', x: p[0], y: p[1], w: 0, h: 0, fill: style.fill === '#ffffff' ? '#fff3bf' : style.fill, stroke: '#d9c27a', sw: 1, fontSize: 16 });
    else n = Object.assign(base, { type: B.tool, x: p[0], y: p[1], w: 0, h: 0 });
    B.cur.items.push(n); drag = { kind: 'create', it: n, p }; svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return; const p = toWorld(e);
    if (drag.kind === 'pan') { view().x = drag.vx + e.clientX - drag.sx; view().y = drag.vy + e.clientY - drag.sy; applyView(); return; }
    if (drag.kind === 'move') { const dx = p[0] - drag.p[0], dy = p[1] - drag.p[1]; drag.orig.forEach(([id, o]) => { const it = shapeById(id); if (o.pts) it.pts = o.pts.map(q => [q[0] + dx, q[1] + dy]); else if (o.x !== undefined) { it.x = o.x + dx; it.y = o.y + dy; } }); render2d(); return; }
    if (drag.kind === 'resize') { drag.it.w = Math.max(10, drag.w + p[0] - drag.p[0]); drag.it.h = Math.max(10, drag.h + p[1] - drag.p[1]); render2d(); return; }
    if (drag.kind === 'erase') { const it = hitItem(e); if (it) removeItems([it.id]); return; }
    if (drag.kind === 'marquee') { const x0 = Math.min(p[0], drag.p[0]), y0 = Math.min(p[1], drag.p[1]); ui.innerHTML = `<rect class="marquee" x="${x0}" y="${y0}" width="${Math.abs(p[0] - drag.p[0])}" height="${Math.abs(p[1] - drag.p[1])}"/>`; drag.q = p; return; }
    if (drag.kind === 'conn') { ui.innerHTML = `<line class="conn-pre" x1="${drag.from.x + drag.from.w / 2}" y1="${drag.from.y + drag.from.h / 2}" x2="${p[0]}" y2="${p[1]}"/>`; return; }
    const it = drag.it;
    if (it.type === 'pen') it.pts.push(p);
    else if (it.pts) it.pts[1] = e.shiftKey ? snap45(it.pts[0], p) : p;
    else { let w = p[0] - drag.p[0], h = p[1] - drag.p[1]; if (e.shiftKey) { const m = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w || 1) * m; h = Math.sign(h || 1) * m; } it.x = Math.min(drag.p[0], drag.p[0] + w); it.y = Math.min(drag.p[1], drag.p[1] + h); it.w = Math.abs(w); it.h = Math.abs(h); }
    render2d();
  });
  svg.addEventListener('pointerup', e => {
    if (!drag) return; const d = drag; drag = null;
    if (d.kind === 'marquee' && d.q) { const x0 = Math.min(d.p[0], d.q[0]), y0 = Math.min(d.p[1], d.q[1]), x1 = Math.max(d.p[0], d.q[0]), y1 = Math.max(d.p[1], d.q[1]); B.cur.items.forEach(it => { const b = bbox(it); if (b[0] >= x0 && b[1] >= y0 && b[2] <= x1 && b[3] <= y1) B.sel.add(it.id); }); render2d(); props(); }
    if (d.kind === 'conn') { const it = hitItem(e); if (it && it !== d.from && it.w !== undefined && it.type !== 'connector') { snapshot(); B.cur.items.push({ id: uid(), type: 'connector', from: d.from.id, to: it.id, stroke: style.stroke, sw: style.sw, dash: style.dash, opacity: 1, fontSize: style.fontSize, color: style.color, text: '' }); } render2d(); }
    if (d.kind === 'create') {
      const it = d.it;
      if (!it.pts && (it.w < 6 || it.h < 6)) { const def = it.type === 'note' ? [160, 140] : it.type === 'ellipse' ? [140, 100] : [160, 90]; it.w = def[0]; it.h = def[1]; }
      if (it.pts && it.type !== 'pen' && Math.hypot(it.pts[1][0] - it.pts[0][0], it.pts[1][1] - it.pts[0][1]) < 4) it.pts[1] = [it.pts[0][0] + 140, it.pts[0][1]];
      B.sel = new Set([it.id]); render2d(); props();
      if (it.type === 'note') editText(it);
      if (it.type !== 'pen') setTool('select');
    }
    save(); render2d();
  });
  svg.addEventListener('dblclick', e => { const it = hitItem(e); if (it && !['pen', 'line', 'arrow', 'image'].includes(it.type)) editText(it); else if (!it) { snapshot(); const p = toWorld(e); const n = { id: uid(), type: 'text', x: p[0], y: p[1] - 18, w: 200, h: 30, fill: 'transparent', stroke: 'transparent', sw: 0, fontSize: style.fontSize, color: style.color, text: '', opacity: 1 }; B.cur.items.push(n); B.sel = new Set([n.id]); render2d(); editText(n); } });
  svg.addEventListener('keydown', e => {
    if (B.cur.mode !== '2d') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicate(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); B.sel = new Set(B.cur.items.map(i => i.id)); render2d(); props(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); snapshot(); removeItems([...B.sel]); return; }
    if (e.key === 'Escape') { B.sel.clear(); setTool('select'); render2d(); props(); return; }
    if (e.key.startsWith('Arrow') && B.sel.size) { e.preventDefault(); const s = e.shiftKey ? 10 : 1; const dx = e.key === 'ArrowLeft' ? -s : e.key === 'ArrowRight' ? s : 0, dy = e.key === 'ArrowUp' ? -s : e.key === 'ArrowDown' ? s : 0; B.sel.forEach(id => { const it = shapeById(id); if (it.pts) it.pts = it.pts.map(q => [q[0] + dx, q[1] + dy]); else if (it.x !== undefined) { it.x += dx; it.y += dy; } }); render2d(); save(); return; }
    if (!e.ctrlKey && !e.altKey && KEYS[e.key.toLowerCase()]) setTool(KEYS[e.key.toLowerCase()]);
  });
}
const snap45 = (a, p) => { const dx = p[0] - a[0], dy = p[1] - a[1]; const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4; const L = Math.hypot(dx, dy); return [a[0] + L * Math.cos(ang), a[1] + L * Math.sin(ang)]; };
function removeItems(ids) { const s = new Set(ids); B.cur.items = B.cur.items.filter(i => !s.has(i.id) && !(i.type === 'connector' && (s.has(i.from) || s.has(i.to)))); ids.forEach(id => B.sel.delete(id)); render2d(); props(); save(); }
function duplicate() { if (!B.sel.size) return; snapshot(); const map = {}; const copies = [...B.sel].map(id => { const c = JSON.parse(JSON.stringify(shapeById(id))); map[id] = c.id = uid(); if (c.pts) c.pts = c.pts.map(q => [q[0] + 24, q[1] + 24]); else if (c.x !== undefined) { c.x += 24; c.y += 24; } return c; }); copies.forEach(c => { if (c.type === 'connector') { c.from = map[c.from] || c.from; c.to = map[c.to] || c.to; } }); B.cur.items.push(...copies); B.sel = new Set(copies.map(c => c.id)); render2d(); props(); save(); }
function editText(it) {
  const ta = $('.bd-edit'); const r = svg.getBoundingClientRect(); const v = view();
  ta.classList.remove('hidden'); ta.value = it.text || '';
  const b = bbox(it);
  Object.assign(ta.style, { left: (b[0] * v.k + v.x) + 'px', top: (b[1] * v.k + v.y) + 'px', width: Math.max(160, (b[2] - b[0]) * v.k) + 'px', height: Math.max(40, (b[3] - b[1]) * v.k) + 'px', fontSize: (it.fontSize || 18) * v.k + 'px', textAlign: it.type === 'text' ? 'left' : 'center' });
  ta.focus(); ta.select();
  const done = () => { ta.classList.add('hidden'); ta.onblur = null; ta.onkeydown = null; it.text = ta.value; if (it.type === 'text') { if (!it.text.trim()) { removeItems([it.id]); return; } const lines = it.text.split('\n'); it.w = Math.max(40, Math.max(...lines.map(l => l.length)) * it.fontSize * .55); it.h = lines.length * it.fontSize * 1.25; } render2d(); save(); svg.focus(); };
  ta.onblur = done; ta.onkeydown = e => { if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); ta.blur(); } e.stopPropagation(); };
}
// ------------------------------------------------------------ panneau des propriétés
function props() {
  const P = $('.bd-props'); if (!P) return;
  if (B.cur.mode === '3d') { D3.props(P); return; }
  const its = [...B.sel].map(shapeById).filter(Boolean); const it = its[0] || style;
  const sw = (k, val) => `<div class="pal" data-k="${k}">${PALETTE.map(c => `<button style="background:${c === 'transparent' ? 'repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0/10px 10px' : c}" data-c="${c}" class="${val === c ? 'on' : ''}" title="${c}"></button>`).join('')}<input type="color" value="${/^#/.test(val) ? val : '#ffffff'}"></div>`;
  P.innerHTML = `<h4>${its.length ? `${its.length} élément${its.length > 1 ? 's' : ''} sélectionné${its.length > 1 ? 's' : ''}` : 'Style des prochaines formes'}</h4>
    <label>Contour</label>${sw('stroke', it.stroke)}
    <label>Remplissage</label>${sw('fill', it.fill)}
    <label>Couleur du texte</label>${sw('color', it.color)}
    <label>Épaisseur <input type="range" data-p="sw" min="0" max="16" step="1" value="${it.sw ?? 2}"></label>
    <label>Trait <select data-p="dash"><option value="">continu</option><option value="8 6"${it.dash === '8 6' ? ' selected' : ''}>tirets</option><option value="2 5"${it.dash === '2 5' ? ' selected' : ''}>pointillés</option></select></label>
    <label>Taille du texte <input type="range" data-p="fontSize" min="10" max="72" step="1" value="${it.fontSize ?? 18}"></label>
    <label>Opacité <input type="range" data-p="opacity" min="0.1" max="1" step="0.05" value="${it.opacity ?? 1}"></label>
    ${its.length ? `<div class="bd-btns"><button class="ghost" data-x="front">Premier plan</button><button class="ghost" data-x="back">Arrière-plan</button><button class="ghost" data-x="dup">Dupliquer</button><button class="ghost" data-x="bold">Gras</button><button class="ghost danger" data-x="del">Supprimer</button></div>` : ''}
    <p class="muted bd-help">Double-clic : écrire dans une forme ou poser un texte. Maj : formes régulières, sélection multiple. Molette : zoom ; clic du milieu ou Alt+glisser : déplacer la vue. Ctrl+D : dupliquer.</p>`;
  const apply = (k, v) => { if (its.length) { snapshot(); its.forEach(i => { i[k] = v; }); render2d(); save(); } else style[k] = v; };
  $$('.pal', P).forEach(pal => { $$('button', pal).forEach(b => b.onclick = () => { apply(pal.dataset.k, b.dataset.c); props(); }); $('input', pal).oninput = e => apply(pal.dataset.k, e.target.value); });
  $$('[data-p]', P).forEach(i => i.oninput = () => apply(i.dataset.p, i.tagName === 'SELECT' ? i.value : +i.value));
  $$('[data-x]', P).forEach(b => b.onclick = () => {
    const x = b.dataset.x; snapshot();
    if (x === 'del') return removeItems([...B.sel]);
    if (x === 'dup') return duplicate();
    if (x === 'bold') its.forEach(i => { i.bold = !i.bold; });
    if (x === 'front' || x === 'back') { const rest = B.cur.items.filter(i => !B.sel.has(i.id)); B.cur.items = x === 'front' ? rest.concat(its) : its.concat(rest); }
    render2d(); save();
  });
}
// ------------------------------------------------------------ export
function svgString() {
  const its = B.cur.items; const bb = its.length ? its.map(bbox) : [[0, 0, 400, 300]];
  const x0 = Math.min(...bb.map(b => b[0])) - 20, y0 = Math.min(...bb.map(b => b[1])) - 20, x1 = Math.max(...bb.map(b => b[2])) + 20, y1 = Math.max(...bb.map(b => b[3])) + 20;
  const cs = getComputedStyle(document.documentElement);
  const body = (its.filter(i => i.type === 'connector').map(itemSvg).join('') + its.filter(i => i.type !== 'connector').map(itemSvg).join('')).replace(/var\(--serif\)/g, cs.getPropertyValue('--serif').replace(/"/g, "'")).replace(/var\(--paper\)/g, '#fff').replace(/<[^>]*class="hit"[^>]*\/>/g, '');
  return { w: x1 - x0, h: y1 - y0, s: `<svg xmlns="${NS}" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" width="${x1 - x0}" height="${y1 - y0}"><defs><marker id="bd-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#2b2b2b"/></marker></defs><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#ffffff"/>${body}</svg>` };
}
async function exportSvg() { if (B.cur.mode === '3d') return alert('L’export SVG concerne le tableau 2D ; utilise PNG pour la 3D.'); await Store.saveAs((B.cur.title || 'tableau') + '.svg', svgString().s, false, [{ name: 'SVG', extensions: ['svg'] }]); }
async function exportPng() {
  let url;
  if (B.cur.mode === '3d') url = D3.png();
  else { const { s, w, h } = svgString(); const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); await img.decode(); const c = document.createElement('canvas'); const k = 2; c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); g.drawImage(img, 0, 0); url = c.toDataURL('image/png'); }
  await Store.saveAs((B.cur.title || 'tableau') + '.png', url.split(',')[1], true, [{ name: 'Image PNG', extensions: ['png'] }]);
}

// ================================================================== 3D
const SH3 = [['select', 'mouse-pointer-2', 'Sélectionner / déplacer (Maj : hauteur)'], ['orbit', 'orbit', 'Tourner autour de la scène'], ['cube', 'box', 'Cube'], ['sphere', 'circle', 'Sphère'], ['cylinder', 'cylinder', 'Cylindre'], ['cone', 'cone', 'Cône'], ['pyramid', 'pyramid', 'Pyramide'], ['torus', 'circle-dot', 'Tore (anneau)'], ['plane', 'square', 'Plaque'], ['label', 'type', 'Étiquette'], ['link', 'spline', 'Relier deux objets']];
const D3 = (() => {
  let renderer, scene, cam, ctl, raf = 0, objs = new Map(), grid = null, linkFrom = null, dragging = null; const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  const box = () => $('.bd-3d');
  function geo(t) {
    switch (t) {
      case 'sphere': return new THREE.SphereGeometry(.6, 40, 28);
      case 'cylinder': return new THREE.CylinderGeometry(.5, .5, 1.2, 40);
      case 'cone': return new THREE.ConeGeometry(.6, 1.3, 40);
      case 'pyramid': return new THREE.ConeGeometry(.75, 1.2, 4);
      case 'torus': return new THREE.TorusGeometry(.55, .18, 20, 60);
      case 'plane': return new THREE.BoxGeometry(1.6, .05, 1.1);
      default: return new THREE.BoxGeometry(1, 1, 1);
    }
  }
  function label(text, color = '#222') {
    const c = document.createElement('canvas'); const g = c.getContext('2d'); const fs = 64; g.font = `600 ${fs}px Gentium Book Plus, Georgia, serif`;
    const w = Math.max(64, g.measureText(text).width + 40); c.width = w; c.height = fs * 1.6; g.font = `600 ${fs}px Gentium Book Plus, Georgia, serif`;
    g.fillStyle = 'rgba(255,255,255,.88)'; g.beginPath(); g.roundRect(0, 0, w, c.height, 22); g.fill(); g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(text, 20, c.height / 2);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); sp.scale.set(w / c.height * .45, .45, 1); sp.renderOrder = 10; return sp;
  }
  function start() {
    const el = box(); if (!renderer) {
      try { renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); } catch (e) { el.innerHTML = '<p class="pad muted">La 3D n’est pas disponible sur cette machine (WebGL).</p>'; return; }
      renderer.setPixelRatio(devicePixelRatio); el.appendChild(renderer.domElement);
      scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(45, 1, .1, 500); cam.position.set(6, 5, 8);
      ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = true;
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, 1.6)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(5, 9, 6); scene.add(dl);
      grid = new THREE.GridHelper(30, 30, 0x999999, 0xcccccc); scene.add(grid);
      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', down); dom.addEventListener('pointermove', move); dom.addEventListener('pointerup', () => { if (dragging) { dragging = null; ctl.enabled = true; save(); } });
      dom.addEventListener('dblclick', async e => { const o = pick(e); if (!o) return; const it = item(o.userData.id); const t = await Ask.prompt('Étiquette :', it.text || ''); if (t !== null) { snapshot(); it.text = t; sync(); save(); } });
      new ResizeObserver(resize).observe(el);
    }
    scene.background = new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#f7f5ef');
    resize(); sync(); cancelAnimationFrame(raf); const loop = () => { raf = requestAnimationFrame(loop); ctl.update(); renderer.render(scene, cam); }; loop();
  }
  function stop() { cancelAnimationFrame(raf); }
  function resize() { if (!renderer) return; const el = box(); const w = el.clientWidth || 800, h = el.clientHeight || 500; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  const item = id => B.cur.items3d.find(i => i.id === id);
  function sync() {
    if (!scene) return;
    objs.forEach(o => { scene.remove(o); }); objs = new Map();
    B.cur.items3d.forEach(it => {
      let o;
      if (it.type === 'label') { o = label(it.text || 'Texte', it.color); o.position.set(...it.pos); }
      else if (it.type === 'link') {
        const a = item(it.from), b = item(it.to); if (!a || !b) return;
        const pa = new THREE.Vector3(...a.pos), pb = new THREE.Vector3(...b.pos); const dir = pb.clone().sub(pa); const len = dir.length();
        o = new THREE.ArrowHelper(dir.normalize(), pa, len, new THREE.Color(it.color || '#333'), .3, .18);
        if (it.text) { const l = label(it.text); l.position.copy(pa.clone().lerp(pb, .5)).add(new THREE.Vector3(0, .3, 0)); o.add(l); l.position.sub(pa); }
      } else {
        o = new THREE.Mesh(geo(it.type), new THREE.MeshStandardMaterial({ color: it.color, roughness: .5, metalness: .05, transparent: it.opacity < 1, opacity: it.opacity ?? 1 }));
        o.position.set(...it.pos); o.scale.setScalar(it.scale || 1); o.rotation.y = it.rotY || 0;
        if (it.text) { const l = label(it.text); l.position.set(0, .95, 0); l.scale.multiplyScalar(1 / (it.scale || 1)); o.add(l); }
        if (B.sel.has(it.id)) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry), new THREE.LineBasicMaterial({ color: 0xff8800 })); e.scale.setScalar(1.04); o.add(e); }
      }
      o.userData.id = it.id; scene.add(o); objs.set(it.id, o);
    });
  }
  function setNdc(e) { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); }
  function pick(e) { setNdc(e); ray.setFromCamera(ndc, cam); const hits = ray.intersectObjects([...objs.values()], true); if (!hits.length) return null; let o = hits[0].object; while (o && !o.userData.id) o = o.parent; return o; }
  function groundAt(e, y = 0) { setNdc(e); ray.setFromCamera(ndc, cam); const p = new THREE.Vector3(); return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), p) ? p : null; }
  async function down(e) {
    const t = B.tool3 || 'select';
    if (t === 'orbit') return;
    const o = pick(e);
    if (t === 'link') { if (!o) return; if (!linkFrom) { linkFrom = o.userData.id; B.sel = new Set([linkFrom]); sync(); } else if (o.userData.id !== linkFrom) { snapshot(); B.cur.items3d.push({ id: uid(), type: 'link', from: linkFrom, to: o.userData.id, color: '#333333', text: '' }); linkFrom = null; B.sel.clear(); sync(); save(); } return; }
    if (t === 'select') {
      if (o) { B.sel = new Set([o.userData.id]); const it = item(o.userData.id); if (it.pos) { snapshot(); dragging = { it, y: it.pos[1], sx: e.clientY }; ctl.enabled = false; } }
      else B.sel.clear();
      sync(); props(); return;
    }
    const p = groundAt(e); if (!p) return; snapshot();
    const it = { id: uid(), type: t, pos: [round(p.x), t === 'plane' ? .03 : t === 'label' ? 1 : .6, round(p.z)], color: t === 'label' ? '#222222' : PAL3[B.cur.items3d.length % PAL3.length], scale: 1, rotY: 0, opacity: 1, text: '' };
    if (t === 'label') { const s = await Ask.prompt('Texte de l’étiquette :'); if (!s) return; it.text = s; }
    B.cur.items3d.push(it); B.sel = new Set([it.id]); sync(); props(); save();
  }
  function move(e) {
    if (!dragging) return; const it = dragging.it;
    if (e.shiftKey) { it.pos[1] = Math.max(0, round(dragging.y + (dragging.sx - e.clientY) * .02)); }
    else { const p = groundAt(e, it.pos[1]); if (p) { it.pos[0] = round(p.x); it.pos[2] = round(p.z); } }
    const o = objs.get(it.id); if (o) o.position.set(...it.pos);
  }
  const round = v => Math.round(v * 4) / 4;
  function props3(P) {
    const it = item([...B.sel][0]);
    if (!it) { P.innerHTML = `<h4>Scène 3D</h4><p class="muted bd-help">Choisis un volume à gauche puis clique sur le sol pour le poser. Glisser un objet le déplace ; avec Maj, il monte ou descend. Double-clic : étiquette. « Relier » : clique sur deux objets.</p>`; return; }
    P.innerHTML = `<h4>${esc({ cube: 'Cube', sphere: 'Sphère', cylinder: 'Cylindre', cone: 'Cône', pyramid: 'Pyramide', torus: 'Tore', plane: 'Plaque', label: 'Étiquette', link: 'Lien' }[it.type] || it.type)}</h4>
      <label>Couleur</label><div class="pal">${PAL3.concat(['#222222', '#ffffff']).map(c => `<button style="background:${c}" data-c="${c}" class="${it.color === c ? 'on' : ''}"></button>`).join('')}<input type="color" value="${it.color || '#888888'}"></div>
      <label>Étiquette <input data-p="text" value="${esc(it.text || '')}"></label>
      ${it.pos && it.type !== 'label' ? `<label>Taille <input type="range" data-p="scale" min="0.2" max="4" step="0.05" value="${it.scale || 1}"></label><label>Rotation <input type="range" data-p="rotY" min="0" max="6.28" step="0.05" value="${it.rotY || 0}"></label><label>Opacité <input type="range" data-p="opacity" min="0.15" max="1" step="0.05" value="${it.opacity ?? 1}"></label><label>Hauteur <input type="range" data-p="y" min="0" max="8" step="0.25" value="${it.pos[1]}"></label>` : ''}
      <div class="bd-btns"><button class="ghost" data-x="dup">Dupliquer</button><button class="ghost danger" data-x="del">Supprimer</button></div>`;
    const ap = (k, v) => { if (k === 'y') it.pos[1] = v; else it[k] = v; sync(); save(); };
    $$('.pal button', P).forEach(b => b.onclick = () => { snapshot(); ap('color', b.dataset.c); props3(P); }); $('.pal input', P).oninput = e => ap('color', e.target.value);
    $$('[data-p]', P).forEach(i => { i.onfocus = snapshot; i.oninput = () => ap(i.dataset.p, i.type === 'range' ? +i.value : i.value); });
    $$('[data-x]', P).forEach(b => b.onclick = () => { snapshot(); if (b.dataset.x === 'del') { B.cur.items3d = B.cur.items3d.filter(i => i !== it && i.from !== it.id && i.to !== it.id); B.sel.clear(); } else { const c = JSON.parse(JSON.stringify(it)); c.id = uid(); if (c.pos) c.pos[0] += 1.5; B.cur.items3d.push(c); B.sel = new Set([c.id]); } sync(); props(); save(); });
  }
  return { start, stop, sync, props: props3, get grid() { return grid; }, zoom: f => { cam.position.multiplyScalar(f); }, home: () => { cam.position.set(6, 5, 8); ctl.target.set(0, 0, 0); }, png: () => { renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png'); }, del: () => { B.cur.items3d = B.cur.items3d.filter(i => !B.sel.has(i.id) && !B.sel.has(i.from) && !B.sel.has(i.to)); B.sel.clear(); sync(); props(); save(); } };
})();
const PAL3 = ['#4c6ef5', '#f59f00', '#37b24d', '#e03131', '#7048e8', '#1098ad', '#d6336c', '#868e96'];
function toolbar3d() {
  const t = $('.bd-tools'); B.tool3 = B.tool3 || 'select';
  t.innerHTML = SH3.map(([k, ic, tt]) => `<button data-t="${k}" title="${tt}" class="${B.tool3 === k ? 'on' : ''}">${icon(ic, 18)}</button>`).join('');
  $$('button', t).forEach(b => b.onclick = () => { B.tool3 = b.dataset.t; $$('button', t).forEach(x => x.classList.toggle('on', x === b)); });
}
document.addEventListener('keydown', e => {
  if (!B.cur || B.cur.mode !== '3d' || !$('#view-board').classList.contains('on') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.key === 'Delete') D3.del();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
});
document.addEventListener('view', e => { if (e.detail === 'board') show(); else D3.stop(); });
