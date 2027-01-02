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
  startView: 'home', rotate: false, libMode: 'inter', libTrl: 'fr', libGl: 'fr',
  ntMode: 'inter', ntTr: 'LSG', ntGl: 'fr', firstLang: 'fr', inkKeep: false, confirmDelete: true, mapLayers: null, fontScale: 1, greekScale: 1, lineH: 1.55,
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
navBox.innerHTML = `<button class="icon-btn" id="nav-back" title="Page précédente (Alt+←, bouton « précédent » de la souris)">${icon('arrow-left', 17)}</button><button class="icon-btn" id="nav-fwd" title="Page suivante (Alt+→)">${icon('arrow-right', 17)}</button>`;
top.insertBefore(navBox, top.firstChild);
$('#nav-back').onclick = () => window.TA.navGo(-1);
$('#nav-fwd').onclick = () => window.TA.navGo(1);
const navState = () => { $('#nav-back').disabled = !window.TA.canNav(-1); $('#nav-fwd').disabled = !window.TA.canNav(1); };
document.addEventListener('nav-change', navState); setTimeout(navState, 800);
document.addEventListener('mouseup', e => { if (e.button === 3) { e.preventDefault(); window.TA.navGo(-1); } if (e.button === 4) { e.preventDefault(); window.TA.navGo(1); } });
if (host) host.onNav(d => window.TA.navGo(d));

// boutons « dessiner » et « paramètres » dans l'en-tête
const tools = document.createElement('div'); tools.className = 'top-tools';
tools.innerHTML = `<button class="icon-btn" id="ink-btn" title="Écrire et dessiner sur l'interface">${icon('pen-tool', 17)}</button>`;
$('#theme-btn').before(tools);

// ================================================================== raccourcis clavier
const ACTIONS = {
  back: ['Page précédente', () => window.TA.navGo(-1)],
  forward: ['Page suivante', () => window.TA.navGo(1)],
  goto: ['Aller à une référence', () => { const i = $('#goto-input'); i.focus(); i.select(); }],
  prevChapter: ['Chapitre précédent (NT)', () => window.TA.S.view === 'read' && window.TA.stepChapter(-1)],
  nextChapter: ['Chapitre suivant (NT)', () => window.TA.S.view === 'read' && window.TA.stepChapter(1)],
  home: ['Accueil', () => window.TA.showView('home')],
  read: ['Lire le NT', () => window.TA.showView('read')],
  search: ['Recherche dans le NT', () => window.TA.showView('search', { corpus: 'nt' })],
  library: ['Bibliothèque', () => window.TA.showView('lib', { coll: '' })],
  notes: ['Notes', () => window.TA.showView('notes')],
  board: ['Tableau', () => window.TA.showView('board')],
  ink: ['Dessiner sur l’interface', () => window.Ink && window.Ink.toggle()],
  sidebar: ['Réduire / ouvrir le menu', () => $('#side-collapse').click()],
  theme: ['Clair / sombre', () => $('#theme-btn').click()],
  settings: ['Paramètres', () => window.TA.showView('settings')],
  modeInter: ['NT : interlinéaire', () => modeSet('inter')],
  modePar: ['NT : parallèle', () => modeSet('par')],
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
  box.innerHTML = `<div class="set-wrap"><h2>Paramètres</h2>
  <section class="set-sec"><h3>${icon('house', 16)} Général</h3><div class="set-rows">
    <label>Langue du programme <button type="button" class="ghost" id="p-lang" aria-haspopup="menu" aria-expanded="false">${window.LangueUI.bouton(true)}</button></label>
    <label>Visite guidée <button type="button" class="ghost" id="p-tour">Revoir</button></label>
    <label>Au démarrage, ouvrir ${sel('p-start', [['home', 'l’accueil'], ['read', 'le Nouveau Testament'], ['lib', 'la bibliothèque'], ['last', 'la dernière page ouverte']], Prefs.get('startView'))}</label>
    <label>Langue préférée pour les traductions et les titres ${sel('p-first', [['fr', 'français d’abord'], ['en', 'anglais d’abord']], Prefs.get('firstLang'))}</label>
    ${chk('p-confirm', Prefs.get('confirmDelete'), 'Demander confirmation avant de supprimer une note, un tableau ou un document')}
  </div></section>
  <section class="set-sec"><h3>${icon('book-open', 16)} Nouveau Testament</h3><div class="set-rows">
    <label>Affichage ${sel('p-ntmode', [['inter', 'interlinéaire'], ['par', 'parallèle'], ['greek', 'grec seul'], ['tr', 'traduction seule']], S.mode)}</label>
    <label>Traduction ${sel('p-nttr', TR.map(t => [t[0], ({ fr: 'FR · ', en: 'EN · ', la: 'LA · ' })[t[2]] + t[1]]), S.trc)}</label>
    <label>Ligne de sens de l’interlinéaire ${sel('p-ntgl', [['fr', 'français'], ['en', 'anglais']], S.gl)}</label>
    <label>Prononciation affichée ${sel('p-phon', Object.entries(Greek.PHON_SYS), S.phon || 'sbl')}</label>
    <label>Langue des titres de péricopes ${sel('p-hl', [['auto', 'selon la traduction'], ['fr', 'français'], ['en', 'anglais']], S.headLang || 'auto')}</label>
    ${chk('p-heads', S.heads !== false, 'Titres des péricopes')} ${chk('p-red', S.red !== false, 'Paroles de Jésus en rouge')}
    ${chk('p-notes', S.notes !== false, 'Notes de bas de page')} ${chk('p-ap', S.apMarks !== false, 'Marques d’apparat critique')} ${chk('p-otq', S.otq !== false, 'Citations de l’AT en gras')}
    ${chk('p-pat', S.pat !== false, 'Commentaires des Pères')} ${chk('p-xref', S.xref !== false, 'Renvois')}
    ${chk('p-hover', S.hoverLink !== false, 'Relier grec et traduction au survol')}
    ${chk('p-translit', S.translit, 'Ligne de prononciation dans l’interlinéaire')} ${chk('p-morph', S.morph, 'Morphologie dans l’interlinéaire')}
  </div></section>
  <section class="set-sec"><h3>${icon('library-big', 16)} Bibliothèque</h3><div class="set-rows">
    <label>Affichage ${sel('p-libmode', [['par', 'parallèle'], ['inter', 'interlinéaire'], ['orig', 'texte original seul']], (window.LibUI && window.LibUI.mode()) || Prefs.get('libMode'))}</label>
    <label>Traduction ${sel('p-libtrl', [['fr', 'français d’abord'], ['en', 'anglais d’abord']], Prefs.get('libTrl'))}</label>
    <label>Ligne de sens ${sel('p-libgl', [['fr', 'français'], ['en', 'anglais']], Prefs.get('libGl'))}</label>
  </div></section>
  <section class="set-sec"><h3>${icon('scroll-text', 16)} Survol des mots et des renvois</h3><div class="set-rows">
    ${chk('p-morphhov', Prefs.get('morphHover', true), 'Morphologie au survol d’un mot (texte grec / latin / parallèle) : forme, lemme, sens, analyse')}
  </div></section>
  <section class="set-sec"><h3>${icon('brain', 16)} Expérience de pensée</h3><div class="set-rows">
    ${chk('p-rot', Prefs.get('rotate'), 'Rotation automatique des schémas 3D')}
  </div></section>

  <section class="set-sec" id="upd-sec"><h3>${icon('download', 16)} Mises à jour</h3><div class="set-rows">
    <p class="muted" id="upd-msg">${window.appHost ? 'Chargement…' : 'Les mises à jour automatiques ne fonctionnent que dans le programme installé (pas dans le navigateur).'}</p>
  </div></section>
  <section class="set-sec" id="notes-maj"><h3>${icon('newspaper', 16)} Notes de mise à jour</h3><div class="set-rows">${window.notesMaj()}</div></section>
  <section class="set-sec" id="about-sec"><h3>${icon('info', 16)} À propos et versions</h3><div class="set-rows"><dl class="about-grid" id="about-body"><dt>Chargement…</dt><dd></dd></dl><button type="button" class="ghost" id="p-about">Voir toutes les sources et licences</button></div></section>
  <section class="set-sec"><h3>${icon('pen-tool', 16)} Dessin sur l’interface</h3><div class="set-rows">
    ${chk('p-inkkeep', Prefs.get('inkKeep'), 'Garder les dessins quand on change de page')}
  </div></section>
  <section class="set-sec"><h3>${icon('keyboard', 16)} Raccourcis clavier</h3><p class="muted">Clique sur un raccourci puis tape la nouvelle combinaison (Échap pour annuler).</p>
    <table class="keys">${Object.entries(ACTIONS).map(([a, [l]]) => `<tr><td>${esc(l)}</td><td><button class="key-btn" data-a="${a}">${esc(prettyKey(K[a]))}</button></td><td>${K[a] !== KEY_DEF[a] ? `<button class="link" data-reset="${a}">par défaut</button>` : ''}</td></tr>`).join('')}</table>
    <p class="muted">Boutons « précédent / suivant » de la souris : page précédente / suivante.</p>
  </section>
  <section class="set-sec"><h3>${icon('save', 16)} Données</h3><div class="set-rows">
    <button class="ghost" id="p-export">Exporter mes notes, tableaux et réglages</button>
    <button class="ghost" id="p-reset">Réinitialiser tous les réglages</button>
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
    b.textContent = 'Tape la combinaison…'; b.classList.add('rec');
    recording = { done: c => { recording = null; if (c) { const m = Prefs.get('keys', {}); Object.keys(m).forEach(a => { if (m[a] === c) delete m[a]; }); m[b.dataset.a] = c; Prefs.set('keys', m); } renderSettings(); } };
  });
  $$('[data-reset]', box).forEach(b => b.onclick = () => { const m = Prefs.get('keys', {}); delete m[b.dataset.reset]; Prefs.set('keys', m); renderSettings(); });
  $('#p-export').onclick = async () => {
    const out = { prefs: Prefs.all(), state: window.TA.S, notes: [], boards: [] };
    for (const ns of ['notes', 'boards']) for (const f of await Store.list(ns)) out[ns].push(await Store.get(ns, f.id));
    await Store.saveAs('textes-antiques-sauvegarde.json', JSON.stringify(out, null, 1), false, [{ name: 'JSON', extensions: ['json'] }]);
  };
  $('#p-reset').onclick = () => { if (!confirm('Réinitialiser tous les réglages (les notes et tableaux sont gardés) ?')) return; localStorage.removeItem('ta-prefs'); localStorage.removeItem('ta-state'); localStorage.removeItem('ta-lib'); location.reload(); };
}
document.addEventListener('view', e => { if (e.detail === 'settings') renderSettings(); if (e.detail === 'themes' && window.Themes) window.Themes.render(); });

})();

/* Boîtes de dialogue intégrées : Electron ne gère pas window.prompt(), on les remplace par une vraie fenêtre. */
window.Ask = {
  prompt(msg, def = '') {
    return new Promise(res => {
      const ov = document.createElement('div'); ov.className = 'ask-ov';
      ov.innerHTML = `<form class="ask-box"><label>${String(msg).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}<input type="text" class="ask-in"></label><div class="ask-btns"><button type="button" class="ghost" data-x="0">Annuler</button><button type="submit">OK</button></div></form>`;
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
      ov.innerHTML = `<div class="ask-box"><p>${msg}</p><div class="ask-btns col">${options.map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join('')}<button type="button" class="ghost" data-k="">Annuler</button></div></div>`;
      document.body.appendChild(ov);
      ov.onclick = e => { const b = e.target.closest('[data-k]'); if (b) { ov.remove(); res(b.dataset.k || null); } else if (e.target === ov) { ov.remove(); res(null); } };
    });
  },
};

// ------------------------------------------------------------ mises à jour (GitHub) : réglages et bannière
const UPD_TXT = { idle: 'À jour.', checking: 'Recherche de mises à jour…', downloading: 'Téléchargement des mises à jour…', ready: 'Mise à jour installée.', uptodate: 'Tu as la dernière version.', auth: '', error: '' };
function updLine(st) {
  if (!st) return '';
  const base = st.msg || UPD_TXT[st.state] || '';
  return `${base}${st.build ? ` (version ${st.build})` : ''}`;
}
async function initAbout() {
  const b = document.getElementById('about-body'); if (!b) return;
  const fmtD = m => m ? new Date(m * 60000).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }) : '—';
  const mo = n => n ? (n / 1048576 >= 1024 ? (n / 1073741824).toFixed(2) + ' Go' : Math.round(n / 1048576) + ' Mo') : '—';
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rows = [];
  if (!window.appHost || !window.appHost.about) { b.innerHTML = '<dt>Version</dt><dd>navigateur (hors programme)</dd>'; return; }
  let a = null; try { a = await window.appHost.about(); } catch (e) { /* rien */ }
  if (!a) { b.innerHTML = '<dt>Version</dt><dd>indisponible</dd>'; return; }
  rows.push(['Codex Archives', 'version ' + a.version]);
  rows.push(['Electron', a.electron]); rows.push(['Chromium', a.chrome]); rows.push(['Node.js', a.node]); rows.push(['V8', a.v8]); rows.push(['Système', a.platform]);
  rows.push(['Bibliothèque', mo(a.data.library)]); rows.push(['Encyclopédie Patristique', mo(a.data.fathers)]); rows.push(['Conciles et compléments', mo(a.data.councils)]); rows.push(['Corpus complémentaire (CSEL, First1K)', a.data.corpus ? mo(a.data.corpus) : 'absent']);
  rows.push(['Programme', a.exe]);
  b.innerHTML = rows.map(r => '<dt>' + esc(r[0]) + '</dt><dd>' + esc(String(r[1])) + '</dd>').join('');
}
// résultat du contrôle fait à chaque lancement (controle.js)
function ctlLine(c) {
  if (!c) return ''; const f = c.files, e = c.engine;
  const a = f.state === 'ok' ? `Fichiers du programme intacts (${f.n.toLocaleString('fr-FR')} vérifiés).` : f.state === 'abime' ? `Fichiers abîmés ou incomplets : ${f.bad.slice(0, 5).join(', ')}${f.bad.length > 5 ? ` et ${f.bad.length - 5} autres` : ''}. Télécharge à nouveau le programme.` : 'Fichiers non vérifiés (programme lancé depuis le code).';
  const b = { ok: `Moteur Electron ${e.cur} à jour.`, retard: `Moteur Electron ${e.cur} : la version corrigée ${e.next} existe. Elle arrivera avec la prochaine version de Codex Archives.`, ancien: `Moteur Electron ${e.cur} : cette version n’est plus suivie. Prends la dernière version de Codex Archives.`, horsligne: `Moteur Electron ${e.cur}, non vérifié : pas de connexion.`, coupe: `Moteur Electron ${e.cur}, non vérifié : les vérifications en ligne sont désactivées.` }[e.state] || `Moteur Electron ${e.cur}, non vérifié.`;
  return a + ' ' + b;
}
if (window.appHost && window.appHost.update) window.appHost.update('controle').then(c => {
  if (!c || c.files.state !== 'abime') return;
  const bar = document.createElement('div'); bar.className = 'upd-bar'; bar.innerHTML = `<span>${icon('download', 15)} Des fichiers de Codex Archives sont abîmés ou manquants. Télécharge à nouveau le programme ; tes notes et tes documents seront gardés.</span><button data-a="page">Page de téléchargement</button><button class="ghost" data-a="x">Fermer</button>`; document.body.appendChild(bar);
  bar.onclick = async ev => { const b = ev.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'page') window.open((await window.appHost.update('config')).page); bar.remove(); };
}).catch(() => {});
async function initUpdateUI() {
  const H = window.appHost; if (!H || !H.update) return; const $q = id => document.getElementById(id); if (!$q('upd-msg')) return;
  const cfg = await H.update('config'); const m = $q('upd-msg'); while (m.nextElementSibling && !/^H\d$/.test(m.nextElementSibling.tagName)) m.nextElementSibling.remove();
  const box = document.createElement('div'); box.innerHTML = '<p><button id="p-updnow">Vérifier maintenant</button> <button id="p-updpage" class="ghost">Page de téléchargement</button></p><p class="muted" id="ctl-msg">Vérification du programme…</p>'; m.after(box); H.update('controle').then(c => { const p = $q('ctl-msg'); if (p) p.textContent = ctlLine(c); });
  m.textContent = updLine(await H.update('status'));
  $q('p-updnow').onclick = async () => { m.textContent = 'Recherche…'; m.textContent = updLine(await H.update('check')); };
  $q('p-updpage').onclick = () => window.open(cfg.page);
}
(function updBanner() {
  const H = window.appHost; if (!H || !H.onUpdate) return;
  let bar = null;
  H.onUpdate(st => {
    const s = document.getElementById('upd-msg'); if (s) s.textContent = updLine(st);
    if (st && st.state === 'ready') {
      if (bar) bar.remove(); bar = document.createElement('div'); bar.className = 'upd-bar'; bar.innerHTML = `<span>${icon('download', 15)} Codex Archives ${st.version} est prête. Elle s’installera au prochain lancement.</span><button id="ub-page">Redémarrer maintenant</button><button class="ghost" id="ub-x">Plus tard</button>`; document.body.appendChild(bar);
      document.getElementById('ub-page').onclick = () => H.update('poser'); document.getElementById('ub-x').onclick = () => bar.remove();
    } else if (st && st.state === 'available' && !bar) {
      bar = document.createElement('div'); bar.className = 'upd-bar'; bar.innerHTML = `<span>${icon('download', 15)} Codex Archives ${st.version} est disponible.</span><button id="ub-page">Voir la page</button><button class="ghost" id="ub-x">Plus tard</button>`; document.body.appendChild(bar);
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
