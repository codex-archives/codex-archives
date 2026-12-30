/* Dessin et écriture à main levée par-dessus toute l'interface (comme dans Logos), pour les démonstrations.
   Les tracés sont gardés comme des objets (pas des pixels) : la gomme efface précisément ce qu'on touche, on peut déplacer,
   écrire du texte directement à l'endroit cliqué, et les flèches sont dessinées proprement. */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const COLORS = ['theme', '#d6453d', '#e08a2e', '#e6c34a', '#4a9a63', '#3b7fc4', '#7e5bb5', '#2a2a2a', '#f4f1ea'];
const TOOLS = [['select', 'move', 'Sélectionner et déplacer (Suppr pour effacer)'], ['pen', 'pencil', 'Stylo'], ['hl', 'highlighter', 'Surligneur'], ['line', 'minus', 'Trait'], ['arrow', 'arrow-up-right', 'Flèche'],
  ['rect', 'square', 'Rectangle'], ['ellipse', 'circle', 'Ellipse'], ['text', 'type', 'Texte : clique puis écris'], ['eraser', 'eraser', 'Gomme (efface ce qu’on touche)']];

// le calque et la barre sont attachés à <html> (pas à <body>) pour ne subir aucun zoom : le trait suit exactement le pointeur
const cv = document.createElement('canvas'); cv.className = 'ink-layer'; document.documentElement.appendChild(cv);
const bar = document.createElement('div'); bar.className = 'ink-bar hidden';
bar.innerHTML = TOOLS.map(([k, ic, t]) => `<button data-tool="${k}" title="${t}">${icon(ic, 17)}</button>`).join('') + '<span class="sep"></span>' +
  COLORS.map(c => `<button class="sw" data-color="${c}" style="background:${c === 'theme' ? 'var(--accent)' : c}" title="${c === 'theme' ? 'Couleur du thème' : 'Couleur'}"></button>`).join('') + '<span class="sep"></span>' +
  `<input type="range" id="ink-w" min="1" max="20" value="4" title="Épaisseur / taille du texte">` +
  `<button data-act="undo" title="Annuler (Ctrl+Z)">${icon('undo-2', 17)}</button><button data-act="redo" title="Rétablir (Ctrl+Y)">${icon('redo-2', 17)}</button>` +
  `<button data-act="clear" title="Tout effacer">${icon('trash-2', 17)}</button><button data-act="pass" title="Utiliser l’interface en laissant les dessins visibles">${icon('mouse-pointer-2', 17)}</button><button data-act="close" title="Fermer et effacer">${icon('x', 17)}</button>`;
document.documentElement.appendChild(bar);
const ctx = cv.getContext('2d');

let items = [], hist = [], fut = [], cur = null, tool = 'pen', color = COLORS[0], width = 4, active = false, sel = null, drag = null, textEd = null;
const snap = () => JSON.stringify(items);
function pushHist() { hist.push(snap()); if (hist.length > 80) hist.shift(); fut = []; }
const restore = s => { items = JSON.parse(s); sel = null; draw(); };
function resize() { const r = devicePixelRatio || 1; cv.width = Math.round(innerWidth * r); cv.height = Math.round(innerHeight * r); cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; ctx.setTransform(r, 0, 0, r, 0, 0); draw(); }
const pt = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * (innerWidth / b.width), (e.clientY - b.top) * (innerHeight / b.height)]; };
const fontOf = s => `600 ${12 + s.w * 2.4}px ${getComputedStyle(document.documentElement).getPropertyValue('--sans') || 'sans-serif'}`;

const col = c => c === 'theme' ? (getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#a8742a') : c;
function drawItem(s, hi) {
  s = Object.assign({}, s, { color: col(s.color) });
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = s.color; ctx.fillStyle = s.color; ctx.lineWidth = s.w;
  const p = s.pts, a = p[0], b = p[p.length - 1];
  if (s.tool === 'hl') { ctx.globalAlpha = .34; ctx.lineWidth = s.w * 4; ctx.lineCap = 'butt'; }
  if (s.tool === 'pen' || s.tool === 'hl') {
    ctx.beginPath();
    if (p.length === 1) { ctx.arc(a[0], a[1], ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.moveTo(a[0], a[1]); for (let i = 1; i < p.length - 1; i++) { const m = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; ctx.quadraticCurveTo(p[i][0], p[i][1], m[0], m[1]); } ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  } else if (s.tool === 'line') { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  else if (s.tool === 'arrow') {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); if (len < 2) { ctx.restore(); return; }
    const ang = Math.atan2(dy, dx), H = Math.min(len * .6, 12 + s.w * 3.2), half = .42;
    const bx = b[0] - Math.cos(ang) * H * .86, by = b[1] - Math.sin(ang) * H * .86;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(bx, by); ctx.stroke();                       // la hampe s'arrête à la base de la pointe
    ctx.beginPath(); ctx.moveTo(b[0], b[1]);
    ctx.lineTo(b[0] - H * Math.cos(ang - half), b[1] - H * Math.sin(ang - half));
    ctx.lineTo(b[0] - H * .72 * Math.cos(ang), b[1] - H * .72 * Math.sin(ang));                    // petit creux : pointe élégante
    ctx.lineTo(b[0] - H * Math.cos(ang + half), b[1] - H * Math.sin(ang + half)); ctx.closePath(); ctx.fill();
  }
  else if (s.tool === 'rect') { const r = Math.min(8, Math.abs(b[0] - a[0]) / 4, Math.abs(b[1] - a[1]) / 4); ctx.beginPath(); ctx.roundRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), r); ctx.stroke(); }
  else if (s.tool === 'ellipse') { ctx.beginPath(); ctx.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2 || .1, Math.abs(b[1] - a[1]) / 2 || .1, 0, 0, Math.PI * 2); ctx.stroke(); }
  else if (s.tool === 'text') {
    ctx.font = fontOf(s); ctx.textBaseline = 'top'; const lines = s.text.split('\n'), lh = (12 + s.w * 2.4) * 1.25;
    ctx.lineWidth = 4; ctx.strokeStyle = s.color === '#f4f1ea' ? '#222' : 'rgb(255 255 255 / .85)'; ctx.lineJoin = 'round';
    lines.forEach((l, i) => { ctx.strokeText(l, a[0], a[1] + i * lh); }); ctx.fillStyle = s.color; lines.forEach((l, i) => ctx.fillText(l, a[0], a[1] + i * lh));
  }
  ctx.restore();
  if (hi) { const b2 = bbox(s); ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = '#3b7fc4'; ctx.lineWidth = 1.3; ctx.strokeRect(b2[0] - 5, b2[1] - 5, b2[2] - b2[0] + 10, b2[3] - b2[1] + 10); ctx.restore(); }
}
function bbox(s) {
  if (s.tool === 'text') { ctx.save(); ctx.font = fontOf(s); const lines = s.text.split('\n'), lh = (12 + s.w * 2.4) * 1.25; const w = Math.max(...lines.map(l => ctx.measureText(l).width)); ctx.restore(); return [s.pts[0][0], s.pts[0][1], s.pts[0][0] + w, s.pts[0][1] + lh * lines.length]; }
  const xs = s.pts.map(q => q[0]), ys = s.pts.map(q => q[1]); const pad = s.tool === 'hl' ? s.w * 2 : s.w / 2;
  return [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
}
function draw() { ctx.clearRect(0, 0, innerWidth, innerHeight); items.forEach(s => drawItem(s, s === sel)); if (cur) drawItem(cur); }

// ---- détection précise sous le pointeur
const dSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy; let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy)); };
function hit(s, p, tol) {
  const q = s.pts, a = q[0], b = q[q.length - 1], k = tol + (s.tool === 'hl' ? s.w * 2 : s.w / 2);
  if (s.tool === 'text') { const bb = bbox(s); return p[0] >= bb[0] - 4 && p[0] <= bb[2] + 4 && p[1] >= bb[1] - 4 && p[1] <= bb[3] + 4; }
  if (s.tool === 'pen' || s.tool === 'hl') { if (q.length === 1) return Math.hypot(p[0] - a[0], p[1] - a[1]) <= k; for (let i = 1; i < q.length; i++) if (dSeg(p, q[i - 1], q[i]) <= k) return true; return false; }
  if (s.tool === 'line' || s.tool === 'arrow') return dSeg(p, a, b) <= k + (s.tool === 'arrow' ? 4 : 0);
  if (s.tool === 'rect') { const x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]), y1 = Math.min(a[1], b[1]), y2 = Math.max(a[1], b[1]); return [[[x1, y1], [x2, y1]], [[x2, y1], [x2, y2]], [[x2, y2], [x1, y2]], [[x1, y2], [x1, y1]]].some(([u, v]) => dSeg(p, u, v) <= k); }
  if (s.tool === 'ellipse') { const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, rx = Math.abs(b[0] - a[0]) / 2 || .1, ry = Math.abs(b[1] - a[1]) / 2 || .1; const d = Math.hypot((p[0] - cx) / rx, (p[1] - cy) / ry); return Math.abs(d - 1) * Math.min(rx, ry) <= k; }
  return false;
}
const topAt = (p, tol) => { for (let i = items.length - 1; i >= 0; i--) if (hit(items[i], p, tol)) return items[i]; return null; };

// ---- texte écrit directement sur l'interface
function editText(at, existing) {
  closeText(true);
  const el = document.createElement('div'); el.className = 'ink-text'; el.contentEditable = 'plaintext-only'; el.spellcheck = false;
  const w = existing ? existing.w : width; el.style.cssText = `left:${at[0]}px;top:${at[1]}px;font:${fontOf({ w })};color:${existing ? existing.color : color}`;
  el.dataset.ph = 'Écris ici…'; if (existing) el.textContent = existing.text;
  document.documentElement.appendChild(el); textEd = { el, at, existing, w, c: existing ? existing.color : color };
  if (existing) { items = items.filter(s => s !== existing); draw(); }
  setTimeout(() => { el.focus(); const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }, 0);
  el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); closeText(false); } if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); closeText(true); } });
  el.addEventListener('blur', () => setTimeout(() => closeText(true), 60));
}
function closeText(commit) {
  if (!textEd) return; const { el, at, existing, w, c } = textEd; textEd = null;
  const t = el.innerText.replace(/\n+$/, ''); el.remove();
  if (commit && t.trim()) { pushHist(); items.push({ tool: 'text', color: c, w, pts: [at], text: t }); }
  else if (existing && !commit) { items.push(existing); }
  draw();
}

// ---- pointeur
cv.style.touchAction = 'none';
cv.addEventListener('pointerdown', e => {
  if (!active || e.button !== 0) return; if (textEd) { closeText(true); return; }
  cv.setPointerCapture(e.pointerId); const p = pt(e);
  if (tool === 'eraser') { pushHist(); cur = { tool: 'eraser' }; eraseAt(p); return; }
  if (tool === 'select') { sel = topAt(p, 6); if (sel) { drag = { from: p, orig: JSON.stringify(sel.pts), moved: false }; } draw(); return; }
  if (tool === 'text') { const t = topAt(p, 4); if (t && t.tool === 'text') { editText(t.pts[0], t); return; } editText(p); return; }
  cur = { tool, color, w: width, pts: [p] };
  if (tool === 'pen' || tool === 'hl') cur.pts.push([p[0] + .01, p[1] + .01]);
});
cv.addEventListener('pointermove', e => {
  if (!active) return;
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; const list = evs.length ? evs : [e];
  for (const ev of list) {
    const p = pt(ev);
    if (cur && cur.tool === 'eraser') eraseAt(p);
    else if (cur) { if (cur.tool === 'pen' || cur.tool === 'hl') { const l = cur.pts[cur.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 1.2) cur.pts.push(p); } else cur.pts[1] = p; }
    else if (drag && sel) { const dx = p[0] - drag.from[0], dy = p[1] - drag.from[1]; if (!drag.moved) { if (Math.hypot(dx, dy) < 3) continue; pushHist(); drag.moved = true; } sel.pts = JSON.parse(drag.orig).map(q => [q[0] + dx, q[1] + dy]); }
  }
  if (cur || drag) draw();
  if (!cur && !drag && tool === 'eraser') { /* curseur */ }
});
function endPointer() {
  if (cur && cur.tool !== 'eraser') { if (cur.tool === 'rect' || cur.tool === 'ellipse' || cur.tool === 'line' || cur.tool === 'arrow') { if (cur.pts.length < 2) cur = null; } if (cur) { pushHist(); items.push(cur); } }
  cur = null; drag = null; draw();
}
cv.addEventListener('pointerup', endPointer); cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('dblclick', e => { if (!active) return; const p = pt(e), t = topAt(p, 4); if (t && t.tool === 'text') editText(t.pts[0], t); });
function eraseAt(p) { const n = items.length; const t = topAt(p, 9); if (t) { items = items.filter(s => s !== t); if (sel === t) sel = null; } if (items.length !== n) draw(); }

// ---- barre d'outils
function setTool(t) { tool = t; $$('[data-tool]', bar).forEach(b => b.classList.toggle('on', b.dataset.tool === t)); cv.style.cursor = t === 'eraser' ? 'cell' : t === 'text' ? 'text' : t === 'select' ? 'default' : 'crosshair'; if (t !== 'select') { sel = null; draw(); } }
function setColor(c) { color = c; $$('.sw', bar).forEach(b => b.classList.toggle('on', b.dataset.color === c)); if (sel && tool === 'select') { pushHist(); sel.color = c; draw(); } }
$$('[data-tool]', bar).forEach(b => b.onclick = () => { setTool(b.dataset.tool); setActive(true); });
$$('.sw', bar).forEach(b => b.onclick = () => setColor(b.dataset.color));
$('#ink-w', bar).oninput = e => { width = +e.target.value; if (sel && tool === 'select') { sel.w = width; draw(); } };
function undo() { if (!hist.length) return; fut.push(snap()); restore(hist.pop()); }
function redo() { if (!fut.length) return; hist.push(snap()); restore(fut.pop()); }
$$('[data-act]', bar).forEach(b => b.onclick = () => {
  const a = b.dataset.act;
  if (a === 'undo') undo(); if (a === 'redo') redo();
  if (a === 'clear') { if (items.length) { pushHist(); items = []; sel = null; draw(); } }
  if (a === 'pass') setActive(!active);
  if (a === 'close') { items = []; hist = []; fut = []; draw(); show(false); }
});
document.addEventListener('keydown', e => {
  if (bar.classList.contains('hidden') || textEd) return;
  if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 'z' && active) { e.preventDefault(); undo(); }
  if (e.ctrlKey && (e.key.toLowerCase() === 'y' || e.shiftKey && e.key.toLowerCase() === 'z') && active) { e.preventDefault(); redo(); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel && active && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { pushHist(); items = items.filter(s => s !== sel); sel = null; draw(); }
  if (e.key === 'Escape' && active) { if (sel) { sel = null; draw(); } else setActive(false); }
}, true);
function setActive(v) { active = v; document.dispatchEvent(new CustomEvent('ink-active', { detail: v })); cv.classList.toggle('on', v); $('[data-act="pass"]', bar).classList.toggle('on', !v); if (!v) closeText(true); }
function show(v) { bar.classList.toggle('hidden', !v); cv.classList.toggle('visible', v || items.length > 0); setActive(v); const b = $('#ink-btn'); if (b) b.classList.toggle('on', v); }
setTool('pen'); setColor(COLORS[0]); addEventListener('resize', resize); resize();
document.addEventListener('view', () => { if (!Prefs.get('inkKeep')) { items = []; hist = []; fut = []; draw(); cv.classList.toggle('visible', !bar.classList.contains('hidden')); } });
const ib = $('#ink-btn'); if (ib) ib.onclick = () => window.Ink.toggle();
window.Ink = { toggle: () => show(bar.classList.contains('hidden')), show };
})();
