/* Coquille de l'application : préférences, stockage local, historique, recherche dans la page (Ctrl+F),
   raccourcis clavier modifiables, paramètres, thèmes, et annotation à main levée sur l'interface. */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const host = window.appHost || null;

// ================================================================== préférences
const PREF_DEF = {
  startView: 'home', rotate: false, libMode: 'inter', libTrl: 'en', libGl: 'en',
  ntMode: 'inter', ntTr: 'BSB', ntGl: 'en', firstLang: 'en', inkKeep: false, confirmDelete: true, mapLayers: null, fontScale: 1, greekScale: 1, lineH: 1.55,
};
const P = Object.assign({}, PREF_DEF);
try { Object.assign(P, window.Valide.prefs(JSON.parse(localStorage.getItem('ta-prefs') || '{}'), PREF_DEF)); } catch (e) { /* rien */ }
const Prefs = {
  get: (k, d) => (P[k] === undefined ? d : P[k]),
  set: (k, v) => { P[k] = v; try { localStorage.setItem('ta-prefs', JSON.stringify(P)); } catch (e) { /* rien */ } document.dispatchEvent(new CustomEvent('prefs', { detail: { k, v } })); },
  all: () => P,
};
window.Prefs = Prefs;

// ================================================================== stockage (fichiers JSON dans le dossier utilisateur ; localStorage hors Electron)
const memFiles = {};
const Store = host ? {
  list: ns => host.store('list', { ns }),
  get: (ns, id) => host.store('get', { ns, id }),
  put: (ns, id, data) => host.store('put', { ns, id, data }),
  del: (ns, id, file) => host.store('del', { ns, id, file }),
  import: (ns, filters) => host.store('import', { ns, filters }),
  saveAs: (name, data, base64, filters) => host.store('saveAs', { name, data, base64, filters }),
} : {
  async list(ns) { return Object.keys(localStorage).filter(k => k.startsWith(`st:${ns}:`)).map(k => ({ id: k.split(':').slice(2).join(':'), mtime: 0, size: localStorage[k].length })); },
  async get(ns, id) { try { return JSON.parse(localStorage.getItem(`st:${ns}:${id}`)); } catch (e) { return null; } },
  async put(ns, id, data) { localStorage.setItem(`st:${ns}:${id}`, JSON.stringify(data)); return true; },
  async del(ns, id) { localStorage.removeItem(`st:${ns}:${id}`); return true; },
  import(ns, filters) {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.multiple = true;
      if (filters) i.accept = filters.flatMap(f => f.extensions.map(x => '.' + x)).join(',');
      i.onchange = () => res([...i.files].map(f => { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); const url = URL.createObjectURL(f); memFiles[id] = url; return { id, name: f.name, file: id + '.' + f.name.split('.').pop().toLowerCase(), size: f.size, url }; }));
      i.click();
    });
  },
  async saveAs(name, data, base64) {
    const blob = base64 ? new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))]) : new Blob([data]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); return name;
  },
};
window.Store = Store;
window.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ================================================================== historique : boutons, souris
const top = $('.top');
const navBox = document.createElement('div'); navBox.className = 'nav-arrows';
navBox.innerHTML = `<button class="icon-btn" id="nav-back" title="Previous page (Alt+←, mouse “back” button)">${icon('arrow-left', 17)}</button><button class="icon-btn" id="nav-fwd" title="Next page (Alt+→)">${icon('arrow-right', 17)}</button>`;
top.insertBefore(navBox, top.firstChild);
$('#nav-back').onclick = () => window.TA.navGo(-1);
$('#nav-fwd').onclick = () => window.TA.navGo(1);
const navState = () => { $('#nav-back').disabled = !window.TA.canNav(-1); $('#nav-fwd').disabled = !window.TA.canNav(1); };
document.addEventListener('nav-change', navState); setTimeout(navState, 800);
document.addEventListener('mouseup', e => { if (e.button === 3) { e.preventDefault(); window.TA.navGo(-1); } if (e.button === 4) { e.preventDefault(); window.TA.navGo(1); } });
if (host) host.onNav(d => window.TA.navGo(d));

// boutons « dessiner » et « paramètres » dans l'en-tête
const tools = document.createElement('div'); tools.className = 'top-tools';
tools.innerHTML = `<button class="icon-btn" id="ink-btn" title="Write and draw on the interface">${icon('pen-tool', 17)}</button>`;
$('#theme-btn').before(tools);

// ================================================================== raccourcis clavier
const ACTIONS = {
  back: ['Previous page', () => window.TA.navGo(-1)],
  forward: ['Next page', () => window.TA.navGo(1)],
  goto: ['Go to a reference', () => { const i = $('#goto-input'); i.focus(); i.select(); }],
  prevChapter: ['Previous chapter (NT)', () => window.TA.S.view === 'read' && window.TA.stepChapter(-1)],
  nextChapter: ['Next chapter (NT)', () => window.TA.S.view === 'read' && window.TA.stepChapter(1)],
  home: ['Home', () => window.TA.showView('home')],
  read: ['Read the NT', () => window.TA.showView('read')],
  search: ['Search the NT', () => window.TA.showView('search', { corpus: 'nt' })],
  library: ['Library', () => window.TA.showView('lib', { coll: '' })],
  notes: ['Notes', () => window.TA.showView('notes')],
  board: ['Board', () => window.TA.showView('board')],
  ink: ['Draw on the interface', () => window.Ink && window.Ink.toggle()],
  sidebar: ['Collapse / open the menu', () => $('#side-collapse').click()],
  theme: ['Light / dark', () => $('#theme-btn').click()],
  settings: ['Settings', () => window.TA.showView('settings')],
  modeInter: ['NT: interlinear', () => modeSet('inter')],
  modePar: ['NT: parallel', () => modeSet('par')],
};
function modeSet(m) { const b = $(`#mode-seg button[data-mode="${m}"]`); if (b) b.click(); }
const KEY_DEF = { back: 'Alt+ArrowLeft', forward: 'Alt+ArrowRight', goto: 'Ctrl+G', prevChapter: 'Ctrl+ArrowLeft', nextChapter: 'Ctrl+ArrowRight',
  home: 'Alt+H', read: 'Alt+L', search: 'Ctrl+Shift+F', library: 'Alt+B', notes: 'Alt+N', board: 'Alt+T', ink: 'Alt+D', sidebar: 'Ctrl+B', theme: 'Alt+M', settings: 'Ctrl+,', modeInter: 'Alt+I', modePar: 'Alt+P' };
const keys = () => Object.assign({}, KEY_DEF, Prefs.get('keys', {}));
const comboOf = e => {
  if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return '';
  const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
  return [e.ctrlKey || e.metaKey ? 'Ctrl' : '', e.altKey ? 'Alt' : '', e.shiftKey && e.key.length > 1 || e.shiftKey && /[A-Z]/.test(k) && e.ctrlKey ? 'Shift' : '', k].filter(Boolean).join('+');
};
const prettyKey = c => (c || '—').replace('ArrowLeft', '←').replace('ArrowRight', '→').replace('ArrowUp', '↑').replace('ArrowDown', '↓').replace('Ctrl', 'Ctrl').replace(/\+/g, ' + ');
let recording = null;
document.addEventListener('keydown', e => {
  if (recording) {
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Escape') { recording.done(null); return; }
    const c = comboOf(e); if (c) recording.done(c); return;
  }
  const c = comboOf(e); if (!c) return;
  const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
  if (typing && !/Ctrl|Alt/.test(c)) return;
  if (typing && (c === 'Ctrl+ArrowLeft' || c === 'Ctrl+ArrowRight' || c === 'Ctrl+B' && document.activeElement.isContentEditable)) return;
  const K = keys();
  const act = Object.keys(K).find(a => K[a] === c);
  if (act && ACTIONS[act]) { e.preventDefault(); ACTIONS[act][1](); }
}, true);

// ================================================================== paramètres
function renderSettings() {
  const box = $('#settings'); if (!box) return;
  const S = window.TA.S; const K = keys();
  const TR = window.TA.TRANSLATIONS;
  const sel = (id, opts, val) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const chk = (id, val, label) => `<label class="chk"><input type="checkbox" id="${id}"${val ? ' checked' : ''}> ${label}</label>`;
  box.innerHTML = `<div class="set-wrap"><h2>Settings</h2>
  <section class="set-sec"><h3>${icon('house', 16)} General</h3><div class="set-rows">
    <label>Program language <button type="button" class="ghost" id="p-lang" aria-haspopup="menu" aria-expanded="false">${window.LangueUI.bouton(true)}</button></label>
    <label>Guided tour <button type="button" class="ghost" id="p-tour">Show again</button></label>
    <label>At startup, open ${sel('p-start', [['home', 'the home page'], ['read', 'the New Testament'], ['lib', 'the library'], ['last', 'the last page opened']], Prefs.get('startView'))}</label>
    <label>Preferred language for translations and titles ${sel('p-first', [['fr', 'French first'], ['en', 'English first']], Prefs.get('firstLang'))}</label>
    ${chk('p-confirm', Prefs.get('confirmDelete'), 'Ask for confirmation before deleting a note, a board or a document')}
  </div></section>
  <section class="set-sec"><h3>${icon('book-open', 16)} New Testament</h3><div class="set-rows">
    <label>Display ${sel('p-ntmode', [['inter', 'interlinear'], ['par', 'parallel'], ['greek', 'Greek only'], ['tr', 'translation only']], S.mode)}</label>
    <label>Translation ${sel('p-nttr', TR.map(t => [t[0], ({ fr: 'FR · ', en: 'EN · ', la: 'LA · ' })[t[2]] + t[1]]), S.trc)}</label>
    <label>Gloss line of the interlinear ${sel('p-ntgl', [['fr', 'French'], ['en', 'English']], S.gl)}</label>
    <label>Pronunciation shown ${sel('p-phon', Object.entries(Greek.PHON_SYS), S.phon || 'sbl')}</label>
    <label>Language of pericope titles ${sel('p-hl', [['auto', 'same as translation'], ['fr', 'French'], ['en', 'English']], S.headLang || 'auto')}</label>
    ${chk('p-heads', S.heads !== false, 'Pericope titles')} ${chk('p-red', S.red !== false, 'Words of Jesus in red')}
    ${chk('p-notes', S.notes !== false, 'Footnotes')} ${chk('p-ap', S.apMarks !== false, 'Critical apparatus marks')} ${chk('p-otq', S.otq !== false, 'OT quotations in bold')}
    ${chk('p-pat', S.pat !== false, 'Commentaries of the Fathers')} ${chk('p-xref', S.xref !== false, 'Cross-references')}
    ${chk('p-hover', S.hoverLink !== false, 'Link Greek and translation on hover')}
    ${chk('p-translit', S.translit, 'Pronunciation line in the interlinear')} ${chk('p-morph', S.morph, 'Morphology in the interlinear')}
  </div></section>
  <section class="set-sec"><h3>${icon('library-big', 16)} Library</h3><div class="set-rows">
    <label>Display ${sel('p-libmode', [['par', 'parallel'], ['inter', 'interlinear'], ['orig', 'original text only']], (window.LibUI && window.LibUI.mode()) || Prefs.get('libMode'))}</label>
    <label>Translation ${sel('p-libtrl', [['fr', 'French first'], ['en', 'English first']], Prefs.get('libTrl'))}</label>
    <label>Gloss line ${sel('p-libgl', [['fr', 'French'], ['en', 'English']], Prefs.get('libGl'))}</label>
  </div></section>
  <section class="set-sec"><h3>${icon('scroll-text', 16)} Hovering over words and references</h3><div class="set-rows">
    ${chk('p-morphhov', Prefs.get('morphHover', true), 'Morphology when hovering over a word (Greek / Latin / parallel text): form, lemma, meaning, analysis')}
  </div></section>
  <section class="set-sec"><h3>${icon('brain', 16)} Thought experiment</h3><div class="set-rows">
    ${chk('p-rot', Prefs.get('rotate'), 'Automatic rotation of the 3D diagrams')}
  </div></section>

  <section class="set-sec" id="upd-sec"><h3>${icon('download', 16)} Updates</h3><div class="set-rows">
    <p class="muted" id="upd-msg">${window.appHost ? 'Loading…' : 'Automatic updates only work in the installed program (not in the browser).'}</p>
  </div></section>
  <section class="set-sec" id="notes-maj"><h3>${icon('newspaper', 16)} Release notes</h3><div class="set-rows">${window.notesMaj()}</div></section>
  <section class="set-sec" id="about-sec"><h3>${icon('info', 16)} About and versions</h3><div class="set-rows"><dl class="about-grid" id="about-body"><dt>Loading…</dt><dd></dd></dl><button type="button" class="ghost" id="p-about">See all sources and licenses</button></div></section>
  <section class="set-sec"><h3>${icon('pen-tool', 16)} Drawing on the interface</h3><div class="set-rows">
    ${chk('p-inkkeep', Prefs.get('inkKeep'), 'Keep the drawings when changing page')}
  </div></section>
  <section class="set-sec"><h3>${icon('keyboard', 16)} Keyboard shortcuts</h3><p class="muted">Click a shortcut, then type the new combination (Esc to cancel).</p>
    <table class="keys">${Object.entries(ACTIONS).map(([a, [l]]) => `<tr><td>${esc(l)}</td><td><button class="key-btn" data-a="${a}">${esc(prettyKey(K[a]))}</button></td><td>${K[a] !== KEY_DEF[a] ? `<button class="link" data-reset="${a}">default</button>` : ''}</td></tr>`).join('')}</table>
    <p class="muted">Mouse “back / forward” buttons: previous / next page.</p>
  </section>
  <section class="set-sec"><h3>${icon('save', 16)} Data</h3><div class="set-rows">
    <button class="ghost" id="p-export">Export my notes, boards and settings</button>
    <button class="ghost" id="p-reset">Reset all settings</button>
  </div></section></div>`;
  const on = (id, f) => { const e = $('#' + id); if (e) e.onchange = () => f(e.type === 'checkbox' ? e.checked : e.value); };
  on('p-start', v => Prefs.set('startView', v)); on('p-first', v => { Prefs.set('firstLang', v); Prefs.set('libTrl', v); });
  on('p-confirm', v => Prefs.set('confirmDelete', v));
  const pt = $('#p-tour'); if (pt) pt.onclick = () => window.Visite && window.Visite.start();
  const nt = (k, v) => { S[k] = v; window.TA.saveState(); window.TA.renderReader(); };
  on('p-ntmode', v => nt('mode', v)); on('p-nttr', v => nt('trc', v)); on('p-ntgl', v => nt('gl', v)); on('p-phon', v => nt('phon', v)); on('p-hl', v => nt('headLang', v));
  [['p-heads', 'heads'], ['p-red', 'red'], ['p-notes', 'notes'], ['p-ap', 'apMarks'], ['p-otq', 'otq'], ['p-pat', 'pat'], ['p-xref', 'xref'], ['p-hover', 'hoverLink'], ['p-translit', 'translit'], ['p-morph', 'morph']].forEach(([id, k]) => on(id, v => nt(k, v)));
  on('p-libmode', v => { Prefs.set('libMode', v); window.LibUI && window.LibUI.setPref && window.LibUI.setPref('mode', v); });
  on('p-libtrl', v => { Prefs.set('libTrl', v); window.LibUI && window.LibUI.setPref && window.LibUI.setPref('trl', v); });
  on('p-libgl', v => { Prefs.set('libGl', v); window.LibUI && window.LibUI.setPref && window.LibUI.setPref('gl', v); });
  initUpdateUI(); initAbout(); $('#p-about').onclick = () => window.TA.showView('about');
    on('p-morphhov', v => Prefs.set('morphHover', v));
  on('p-rot', v => Prefs.set('rotate', v)); on('p-inkkeep', v => Prefs.set('inkKeep', v));
  $$('.key-btn', box).forEach(b => b.onclick = () => {
    b.textContent = 'Type the combination…'; b.classList.add('rec');
    recording = { done: c => { recording = null; if (c) { const m = Prefs.get('keys', {}); Object.keys(m).forEach(a => { if (m[a] === c) delete m[a]; }); m[b.dataset.a] = c; Prefs.set('keys', m); } renderSettings(); } };
  });
  $$('[data-reset]', box).forEach(b => b.onclick = () => { const m = Prefs.get('keys', {}); delete m[b.dataset.reset]; Prefs.set('keys', m); renderSettings(); });
  $('#p-export').onclick = async () => {
    const out = { prefs: Prefs.all(), state: window.TA.S, notes: [], boards: [] };
    for (const ns of ['notes', 'boards']) for (const f of await Store.list(ns)) out[ns].push(await Store.get(ns, f.id));
    await Store.saveAs('textes-antiques-sauvegarde.json', JSON.stringify(out, null, 1), false, [{ name: 'JSON', extensions: ['json'] }]);
  };
  $('#p-reset').onclick = () => { if (!confirm('Reset all settings (notes and boards are kept)?')) return; localStorage.removeItem('ta-prefs'); localStorage.removeItem('ta-state'); localStorage.removeItem('ta-lib'); location.reload(); };
}
document.addEventListener('view', e => { if (e.detail === 'settings') renderSettings(); if (e.detail === 'themes' && window.Themes) window.Themes.render(); });

})();

/* Boîtes de dialogue intégrées : Electron ne gère pas window.prompt(), on les remplace par une vraie fenêtre. */
window.Ask = {
  prompt(msg, def = '') {
    return new Promise(res => {
      const ov = document.createElement('div'); ov.className = 'ask-ov';
      ov.innerHTML = `<form class="ask-box"><label>${String(msg).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}<input type="text" class="ask-in"></label><div class="ask-btns"><button type="button" class="ghost" data-x="0">Cancel</button><button type="submit">OK</button></div></form>`;
      document.body.appendChild(ov); const inp = ov.querySelector('input'); inp.value = def; setTimeout(() => { inp.focus(); inp.select(); }, 0);
      const done = v => { ov.remove(); res(v); };
      ov.querySelector('form').onsubmit = e => { e.preventDefault(); done(inp.value); };
      ov.querySelector('[data-x]').onclick = () => done(null);
      ov.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } });
      ov.addEventListener('mousedown', e => { if (e.target === ov) done(null); });
    });
  },
  choose(msg, options) {
    return new Promise(res => {
      const ov = document.createElement('div'); ov.className = 'ask-ov';
      ov.innerHTML = `<div class="ask-box"><p>${msg}</p><div class="ask-btns col">${options.map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join('')}<button type="button" class="ghost" data-k="">Cancel</button></div></div>`;
      document.body.appendChild(ov);
      ov.onclick = e => { const b = e.target.closest('[data-k]'); if (b) { ov.remove(); res(b.dataset.k || null); } else if (e.target === ov) { ov.remove(); res(null); } };
    });
  },
};

// ------------------------------------------------------------ mises à jour (GitHub) : réglages et bannière
const UPD_TXT = { idle: 'Up to date.', checking: 'Checking for updates…', downloading: 'Downloading updates…', ready: 'Update installed.', uptodate: 'You have the latest version.', auth: '', error: '' };
function updLine(st) {
  if (!st) return '';
  const base = st.msg || UPD_TXT[st.state] || '';
  return `${base}${st.build ? ` (version ${st.build})` : ''}`;
}
async function initAbout() {
  const b = document.getElementById('about-body'); if (!b) return;
  const fmtD = m => m ? new Date(m * 60000).toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' }) : '—';
  const mo = n => n ? (n / 1048576 >= 1024 ? (n / 1073741824).toFixed(2) + ' GB' : Math.round(n / 1048576) + ' MB') : '—';
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rows = [];
  if (!window.appHost || !window.appHost.about) { b.innerHTML = '<dt>Version</dt><dd>browser (outside the program)</dd>'; return; }
  let a = null; try { a = await window.appHost.about(); } catch (e) { /* rien */ }
  if (!a) { b.innerHTML = '<dt>Version</dt><dd>indisponible</dd>'; return; }
  rows.push(['Codex Archives', 'version ' + a.version]);
  rows.push(['Electron', a.electron]); rows.push(['Chromium', a.chrome]); rows.push(['Node.js', a.node]); rows.push(['V8', a.v8]); rows.push(['System', a.platform]);
  rows.push(['Library', mo(a.data.library)]); rows.push(['Patristic Encyclopedia', mo(a.data.fathers)]); rows.push(['Councils and additions', mo(a.data.councils)]); rows.push(['Additional corpus (CSEL, First1K)', a.data.corpus ? mo(a.data.corpus) : 'absent']);
  rows.push(['Program', a.exe]);
  b.innerHTML = rows.map(r => '<dt>' + esc(r[0]) + '</dt><dd>' + esc(String(r[1])) + '</dd>').join('');
}
// résultat du contrôle fait à chaque lancement (controle.js)
function ctlLine(c) {
  if (!c) return ''; const f = c.files, e = c.engine;
  const a = f.state === 'ok' ? `Program files intact (${f.n.toLocaleString('en-US')} checked).` : f.state === 'abime' ? `Damaged or incomplete files: ${f.bad.slice(0, 5).join(', ')}${f.bad.length > 5 ? ` and ${f.bad.length - 5} more` : ''}. Download the program again.` : 'Files not checked (program started from source).';
  const b = { ok: `Electron engine ${e.cur} up to date.`, retard: `Electron engine ${e.cur}: the fixed version ${e.next} exists. It will come with the next version of Codex Archives.`, ancien: `Electron engine ${e.cur}: this version is no longer maintained. Get the latest version of Codex Archives.`, horsligne: `Electron engine ${e.cur}, not checked: no connection.`, coupe: `Electron engine ${e.cur}, not checked: online checks are turned off.` }[e.state] || `Electron engine ${e.cur}, not checked.`;
  return a + ' ' + b;
}
if (window.appHost && window.appHost.update) window.appHost.update('controle').then(c => {
  if (!c || c.files.state !== 'abime') return;
  const bar = document.createElement('div'); bar.className = 'upd-bar'; bar.innerHTML = `<span>${icon('download', 15)} Some Codex Archives files are damaged or missing. Download the program again; your notes and documents will be kept.</span><button data-a="page">Download page</button><button class="ghost" data-a="x">Close</button>`; document.body.appendChild(bar);
  bar.onclick = async ev => { const b = ev.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'page') window.open((await window.appHost.update('config')).page); bar.remove(); };
}).catch(() => {});
async function initUpdateUI() {
  const H = window.appHost; if (!H || !H.update) return; const $q = id => document.getElementById(id); if (!$q('upd-msg')) return;
  const cfg = await H.update('config'); const m = $q('upd-msg'); while (m.nextElementSibling && !/^H\d$/.test(m.nextElementSibling.tagName)) m.nextElementSibling.remove();
  const box = document.createElement('div'); box.innerHTML = '<p><button id="p-updnow">Check now</button> <button id="p-updpage" class="ghost">Download page</button></p><p class="muted" id="ctl-msg">Checking the program…</p>'; m.after(box); H.update('controle').then(c => { const p = $q('ctl-msg'); if (p) p.textContent = ctlLine(c); });
  m.textContent = updLine(await H.update('status'));
  $q('p-updnow').onclick = async () => { m.textContent = 'Checking…'; m.textContent = updLine(await H.update('check')); };
  $q('p-updpage').onclick = () => window.open(cfg.page);
}
(function updBanner() {
  const H = window.appHost; if (!H || !H.onUpdate) return;
  let bar = null;
  H.onUpdate(st => {
    const s = document.getElementById('upd-msg'); if (s) s.textContent = updLine(st);
    if (st && st.state === 'ready') {
      if (bar) bar.remove(); bar = document.createElement('div'); bar.className = 'upd-bar'; bar.innerHTML = `<span>${icon('download', 15)} Codex Archives ${st.version} is ready. It will be installed at the next launch.</span><button id="ub-page">Restart now</button><button class="ghost" id="ub-x">Later</button>`; document.body.appendChild(bar);
      document.getElementById('ub-page').onclick = () => H.update('poser'); document.getElementById('ub-x').onclick = () => bar.remove();
    } else if (st && st.state === 'available' && !bar) {
      bar = document.createElement('div'); bar.className = 'upd-bar'; bar.innerHTML = `<span>${icon('download', 15)} Codex Archives ${st.version} is available.</span><button id="ub-page">See the page</button><button class="ghost" id="ub-x">Later</button>`; document.body.appendChild(bar);
      document.getElementById('ub-page').onclick = () => { window.open(st.page); bar.remove(); }; document.getElementById('ub-x').onclick = () => bar.remove();
    }
  });
})();

/* Rendu Markdown léger (titres, listes, tableaux, citations, code, liens, gras/italique) — partagé par la bibliothèque personnelle et les notes. */
// HTML venu de l’extérieur : nettoyé par js/propre.js avant tout affichage
window.mdToHtml = function (md) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const inl = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*\*(.+?)\*\*\*/g, '<b><i>$1</i></b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^\w*])\*(?!\s)(.+?)\*(?!\w)/g, '$1<i>$2</i>').replace(/(^|[^\w_])_(?!\s)(.+?)_(?!\w)/g, '$1<i>$2</i>').replace(/~~(.+?)~~/g, '<s>$1</s>')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  const L = String(md).replace(/\r\n?/g, '\n').replace(/^---\n[\s\S]*?\n---\n/, '').split('\n'); const out = []; let i = 0;
  while (i < L.length) {
    const l = L[i];
    if (/^```/.test(l)) { const b = []; i++; while (i < L.length && !/^```/.test(L[i])) b.push(L[i++]); i++; out.push(`<pre><code>${esc(b.join('\n'))}</code></pre>`); continue; }
    let m;
    if ((m = /^(#{1,6})\s+(.*?)\s*#*$/.exec(l))) { out.push(`<h${m[1].length}>${inl(m[2])}</h${m[1].length}>`); i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (/^>\s?/.test(l)) { const b = []; while (i < L.length && /^>\s?/.test(L[i])) b.push(L[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${inl(b.join(' '))}</blockquote>`); continue; }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) { const ord = /^\s*\d/.test(l), b = []; while (i < L.length && /^\s*([-*+]|\d+[.)])\s+/.test(L[i])) b.push(`<li>${inl(L[i++].replace(/^\s*([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?/, ''))}</li>`); out.push(`<${ord ? 'ol' : 'ul'}>${b.join('')}</${ord ? 'ol' : 'ul'}>`); continue; }
    if (/^\|.*\|\s*$/.test(l) && /^\|?\s*:?-{2,}/.test(L[i + 1] || '')) {
      const row = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => inl(c.trim())); const h = row(l); i += 2; const rows = [];
      while (i < L.length && /^\|.*\|\s*$/.test(L[i])) rows.push(row(L[i++]));
      out.push(`<table><tr>${h.map(c => `<th>${c}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`); continue;
    }
    if (!l.trim()) { i++; continue; }
    const b = []; while (i < L.length && L[i].trim() && !/^(#{1,6}\s|```|>|\s*([-*+]|\d+[.)])\s)/.test(L[i])) b.push(L[i++]);
    out.push(`<p>${inl(b.join('\n')).replace(/\n/g, '<br>')}</p>`);
  }
  return out.join('\n');
};
