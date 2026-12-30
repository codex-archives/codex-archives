// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
/* Contrôle de ce que le programme relit sur le disque (notes, tableaux, documents, réglages).
   Un fichier abîmé ou trafiqué est ignoré sans toucher aux autres, et aucune valeur bizarre n'arrive dans la page. */
'use strict';
(() => {
const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (v, d, a = -1e6, b = 1e6) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const txt = (v, n = 500) => (typeof v === 'string' ? v.slice(0, n) : '');
const ID = /^[\w-]{1,80}$/, COLOR = /^(?:#[0-9a-f]{3,8}|[a-z]{3,20}|(?:rgb|hsl)a?\([\d.,%/ ]{1,40}\)|var\(--[\w-]{1,30}\))$/i, IMG = /^(?:data:image\/(?:png|jpe?g|gif|webp|bmp|avif|svg\+xml)[;,][^"'<>\s]*|blob:[^"'<>\s]{1,200})$/i;
const MOT = /^[\p{L}\p{M}\p{N} ._+:,;()/|’←→-]{0,80}$/u;
let bad = 0;
const lost = () => { bad++; return null; };
/** réglages : nombres, oui/non et mots simples ; tout le reste est oublié */
function simple(x, deep = 0) {
  if (x === null || typeof x === 'boolean') return x;
  if (typeof x === 'number') return Number.isFinite(x) ? x : undefined;
  if (typeof x === 'string') return MOT.test(x) ? x : undefined;
  if (deep > 3) return undefined;
  if (Array.isArray(x)) return x.slice(0, 200).map(y => simple(y, deep + 1)).filter(y => y !== undefined);
  if (typeof x !== 'object') return undefined;
  const o = {}; for (const k of Object.keys(x).slice(0, 200)) { if (!/^[\w-]{1,40}$/.test(k) || k === '__proto__') continue; const v = simple(x[k], deep + 1); if (v !== undefined) o[k] = v; }
  return o;
}
const RANGE = { fontScale: [.5, 2], greekScale: [.5, 3], trScale: [.5, 3], lineH: [1, 3] };
function prefs(x, def = {}) {
  if (!obj(x)) return {};
  const o = simple(x);
  for (const k in RANGE) if (k in o) { if (typeof o[k] === 'number') o[k] = num(o[k], 1, ...RANGE[k]); else delete o[k]; }
  for (const k in def) if (def[k] !== null && k in o && typeof o[k] !== typeof def[k]) delete o[k];
  for (const k of ['themes', 'theme', 'keys']) if (k in o && !obj(o[k])) delete o[k];
  if (obj(x.keys)) { o.keys = {}; for (const [k, v] of Object.entries(x.keys)) if (/^\w{1,30}$/.test(k) && typeof v === 'string' && v.length < 40 && !/\s/.test(v)) o.keys[k] = v; }
  o.userFonts = (Array.isArray(x.userFonts) ? x.userFonts : []).filter(f => obj(f) && /^app:\/\/local\/user\/fonts\/[\w.-]+$/.test(f.url)).slice(0, 60).map(f => ({ name: txt(f.name, 80).replace(/["'\\<>{};]/g, ' ').trim() || 'Police', url: f.url }));
  return o;
}
const state = (x, def = {}) => { const o = obj(x) ? simple(x) : {}; for (const k in def) if (k in o && typeof o[k] !== typeof def[k]) delete o[k]; return o; };
function note(n, id, t = 0) {
  if (!obj(n) || typeof n.html !== 'string') return lost();
  return Object.assign({}, n, { id, title: txt(n.title), html: n.html, folder: txt(n.folder, 80) || 'Général', tags: (Array.isArray(n.tags) ? n.tags : []).filter(x => typeof x === 'string').slice(0, 100).map(x => x.slice(0, 80)), created: num(n.created, t, 0, 1e14), updated: num(n.updated, t, 0, 1e14) });
}
const folders = x => { const l = (Array.isArray(x) ? x : []).filter(f => typeof f === 'string' && f).map(f => f.slice(0, 80)); return l.length ? [...new Set(l)] : null; };
function item(it) {
  if (!obj(it) || typeof it.type !== 'string' || !/^[a-z]{2,12}$/.test(it.type)) return null;
  const o = { type: it.type, id: ID.test(it.id) ? it.id : 'i' + Math.random().toString(36).slice(2, 10) };
  for (const [k, v] of Object.entries(it)) {
    if (k === 'type' || k === 'id' || !/^[a-zA-Z]\w{0,20}$/.test(k)) continue;
    if (typeof v === 'number') o[k] = num(v, 0); else if (typeof v === 'boolean') o[k] = v;
    else if (k === 'text') o[k] = txt(v, 20000);
    else if (k === 'src') { if (typeof v === 'string' && IMG.test(v)) o[k] = v; }
    else if (k === 'dash') { if (/^[\d ,.]{0,30}$/.test(v)) o[k] = v; }
    else if (k === 'pts') { if (Array.isArray(v)) o[k] = v.filter(p => Array.isArray(p) && p.length >= 2).map(p => [num(p[0], 0), num(p[1], 0)]); }
    else if (k === 'pos') { if (Array.isArray(v) && v.length === 3) o[k] = v.map(p => num(p, 0, -1000, 1000)); }
    else if (typeof v === 'string' && (COLOR.test(v) || ID.test(v))) o[k] = v;
  }
  return o;
}
function board(b, id, t = 0) {
  if (!obj(b) || !Array.isArray(b.items)) return lost();
  const list = x => (Array.isArray(x) ? x : []).slice(0, 20000).map(item).filter(Boolean); const v = obj(b.view) ? b.view : {};
  const box = i => i.type === 'connector' || (['line', 'arrow', 'pen'].includes(i.type) ? i.pts && i.pts.length >= (i.type === 'pen' ? 1 : 2) : ['x', 'y', 'w', 'h'].every(k => typeof i[k] === 'number') && (i.type !== 'image' || i.src));
  return { id, title: txt(b.title) || 'Sans titre', mode: b.mode === '3d' ? '3d' : '2d', items: list(b.items).filter(box), items3d: list(b.items3d).filter(i => i.pos || i.type === 'link'), view: { x: num(v.x, 0), y: num(v.y, 0), k: num(v.k, 1, .02, 50) }, updated: num(b.updated, t, 0, 1e14) };
}
function doc(d, id, t = 0) {
  if (!obj(d) || typeof d.file !== 'string' || !/^[\w-]{1,80}\.[a-z0-9]{1,8}$/i.test(d.file)) return lost();
  return Object.assign({}, d, { id, title: txt(d.title) || d.file, author: txt(d.author), type: /^[a-z0-9]{1,8}$/.test(d.type) ? d.type : 'txt', size: num(d.size, 0, 0, 1e12), pages: num(d.pages, 0, 0, 1e7), added: num(d.added, t, 0, 1e14), url: 'app://local/user/private/' + d.file, note: txt(d.note) });
}
/** relit un dossier entier ; les fichiers illisibles sont comptés, jamais effacés */
async function all(ns, check) { const L = await window.Store.list(ns); if (!Array.isArray(L)) return []; return (await Promise.all(L.map(async f => { try { return check(await window.Store.get(ns, f.id), f.id, f.mtime || 0); } catch (e) { return lost(); } }))).filter(Boolean); }
window.Valide = { prefs, state, note, folders, board, item, doc, all, perdus: () => bad };
})();
