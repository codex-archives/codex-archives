/* Thèmes de Codex Archives : 11 ambiances, chacune en version claire et sombre, quatre ambiances antiques avec leur décor animé,
   palette d'accent limitée (pas de couleurs agressives), polices (Gentium, Cardo, SBL, Accordance, polices importées), taille du texte. */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const host = window.appHost || null;

// ------------------------------------------------------------------ les thèmes (clair et sombre pour chacun)
const THEMES = {
  classique: { label: 'Clair & Sombre', sub: 'Sobre, le thème d’origine', glyph: 'λόγος', light: {}, dark: {} },
  parchemin: { label: 'Parchemin', sub: 'Papier ancien, encre et cinabre', glyph: 'λόγος',
    light: { '--bg': '#d9cdb0', '--paper': '#efe4c8', '--paper2': '#e5d7b5', '--ink': '#2b2418', '--muted': '#6f6248', '--line': '#c8b892', '--greek': '#3d2b84', '--accent': '#8a2e1c', '--sel': '#f0d690', '--same': '#e6dcc2', '--red': '#9c1f12' },
    dark: { '--bg': '#1d1810', '--paper': '#2a2318', '--paper2': '#352c1e', '--ink': '#eadcb8', '--muted': '#a39378', '--line': '#4a3f2a', '--greek': '#b9a8f0', '--accent': '#d9795a', '--sel': '#5a4a1c', '--same': '#3a3220', '--red': '#ff8d78' } },
  byzance: { label: 'Byzance', sub: 'Pourpre, or et mosaïques', glyph: 'ΙΧ', deco: 'byzance',
    light: { '--bg': '#e8dde6', '--paper': '#faf4ea', '--paper2': '#f0e6ea', '--ink': '#2a1629', '--muted': '#7b6577', '--line': '#d6c3cf', '--greek': '#6b2a63', '--accent': '#a67410', '--sel': '#f1dd9a', '--same': '#ecdff0', '--red': '#b3382a', '--deco': '#a67410', '--deco2': '#6b2a63' },
    dark: { '--bg': '#1d0f1d', '--paper': '#2a1629', '--paper2': '#351c33', '--ink': '#f3e7d3', '--muted': '#b39b9a', '--line': '#4b2a47', '--greek': '#f0c868', '--accent': '#e6b040', '--sel': '#4d3a10', '--same': '#3a2440', '--red': '#ff8f7a', '--deco': '#e6b040', '--deco2': '#8c4a8a' } },
  etrusque: { label: 'Étrusque', sub: 'Vert profond et bronze', glyph: 'λόγος',
    light: { '--bg': '#dfe6dc', '--paper': '#f3f6f0', '--paper2': '#e6ece2', '--ink': '#1f2a20', '--muted': '#617060', '--line': '#c4d0c0', '--greek': '#1f5b3a', '--accent': '#8a6a1e', '--sel': '#e9e2a8', '--same': '#dceadc' },
    dark: { '--bg': '#121a14', '--paper': '#1a251d', '--paper2': '#223027', '--ink': '#e4ecdf', '--muted': '#93a592', '--line': '#2f4234', '--greek': '#8fd0a5', '--accent': '#d6b25a', '--sel': '#4a4520', '--same': '#25382b' } },
  notebook: { label: 'NoteBook', sub: 'Contraste élevé', glyph: 'λόγος',
    light: { '--bg': '#ffffff', '--paper': '#ffffff', '--paper2': '#f0f0f0', '--ink': '#000000', '--muted': '#333333', '--line': '#000000', '--greek': '#0019a8', '--accent': '#a33b00', '--sel': '#ffe600', '--same': '#c9e4ff', '--red': '#c00000' },
    dark: { '--bg': '#000000', '--paper': '#0b0b0b', '--paper2': '#171717', '--ink': '#ffffff', '--muted': '#d0d0d0', '--line': '#ffffff', '--greek': '#8fb4ff', '--accent': '#ffb36b', '--sel': '#5a5200', '--same': '#12304f', '--red': '#ff7a7a' } },
  hellenique: { label: 'Hellénique', sub: 'Marbre blanc, bleu de l’Égée', glyph: 'Ω', deco: 'hellenique',
    light: { '--bg': '#e3edf8', '--paper': '#fbfdff', '--paper2': '#eaf2fb', '--ink': '#13243b', '--muted': '#5d718d', '--line': '#c4d6ea', '--greek': '#1b4f94', '--accent': '#1e63b4', '--sel': '#d9eaff', '--same': '#dcebfb', '--red': '#a22b2b', '--deco': '#1e63b4', '--deco2': '#7fb0e6' },
    dark: { '--bg': '#0b1727', '--paper': '#112239', '--paper2': '#17304d', '--ink': '#e9f1fb', '--muted': '#8fa7c4', '--line': '#244265', '--greek': '#a8cdff', '--accent': '#69aaf0', '--sel': '#1f4373', '--same': '#16345a', '--red': '#ff9a8a', '--deco': '#69aaf0', '--deco2': '#3d6fa8' } },
  rome: { label: 'Rome', sub: 'Pourpre, or et bannières', glyph: 'SPQR', deco: 'rome',
    light: { '--bg': '#e8dcc6', '--paper': '#fbf5e9', '--paper2': '#f1e6d0', '--ink': '#2b1815', '--muted': '#7a5f55', '--line': '#d9c7a6', '--greek': '#7d1a1a', '--accent': '#a8231f', '--sel': '#f4dc9a', '--same': '#f0e1c4', '--red': '#a8231f', '--deco': '#a8231f', '--deco2': '#b8892b' },
    dark: { '--bg': '#1a0c0c', '--paper': '#271212', '--paper2': '#331919', '--ink': '#f4e8d2', '--muted': '#b69a8c', '--line': '#4a2323', '--greek': '#ecc96e', '--accent': '#d9a83a', '--sel': '#5a4412', '--same': '#3a1f1f', '--red': '#ff8d7a', '--deco': '#c0392b', '--deco2': '#d9a83a' } },
  babylonien: { label: 'Babylonien', sub: 'Porte d’Ishtar, bleu lapis et ocre', glyph: '𒀭', deco: 'babylone',
    light: { '--bg': '#ddd0ab', '--paper': '#f4ecd5', '--paper2': '#e9dfbf', '--ink': '#1c2740', '--muted': '#6b6650', '--line': '#cdbd8d', '--greek': '#17427f', '--accent': '#1d4f91', '--sel': '#efd68a', '--same': '#e4e0c4', '--red': '#9a2f1c', '--deco': '#1d4f91', '--deco2': '#b98a12' },
    dark: { '--bg': '#0a1a33', '--paper': '#0f2548', '--paper2': '#153060', '--ink': '#f2e8c6', '--muted': '#a4aec6', '--line': '#244680', '--greek': '#e6c25c', '--accent': '#e0b03c', '--sel': '#4a4010', '--same': '#163a70', '--red': '#ff9a7e', '--deco': '#2f6fc0', '--deco2': '#e0b03c' } },
  kemet: { label: 'Kemet', sub: 'Sable, turquoise et soleil d’Égypte', glyph: '☥', deco: 'kemet',
    light: { '--bg': '#eadcb8', '--paper': '#f9f1dc', '--paper2': '#f0e4c4', '--ink': '#2a2216', '--muted': '#7a6a48', '--line': '#d9c597', '--greek': '#17617c', '--accent': '#c0711e', '--sel': '#f4d995', '--same': '#e8e2c6', '--red': '#a8321f', '--deco': '#17617c', '--deco2': '#c0711e' },
    dark: { '--bg': '#101c26', '--paper': '#172733', '--paper2': '#1e3342', '--ink': '#f3e8cd', '--muted': '#a3b0ab', '--line': '#2a4455', '--greek': '#7cc7dc', '--accent': '#e5a24c', '--sel': '#4e3f17', '--same': '#1c3a4b', '--red': '#ff9a80', '--deco': '#3aa0b8', '--deco2': '#e5a24c' } },
  minoenne: { label: 'Minoenne', sub: 'Spirales, dauphins et linéaire B', glyph: '𐀀𐀁', deco: 'minoenne',
    light: { '--bg': '#efe6d4', '--paper': '#fcf8ef', '--paper2': '#f4ecda', '--ink': '#1f2a3a', '--muted': '#6b6f78', '--line': '#dccfb4', '--greek': '#245d8e', '--accent': '#b2432a', '--sel': '#f6d9b5', '--same': '#e3ecf4', '--red': '#b2432a', '--deco': '#b2432a', '--deco2': '#2d6a9f' },
    dark: { '--bg': '#0e2034', '--paper': '#142c46', '--paper2': '#1b3a5a', '--ink': '#f8f1e3', '--muted': '#a3b4c8', '--line': '#294d73', '--greek': '#9ccaf2', '--accent': '#e0775a', '--sel': '#5a3a1a', '--same': '#183a5c', '--red': '#ff9a82', '--deco': '#e0775a', '--deco2': '#5a9bd0' } },
  mycenienne: { label: 'Mycénienne', sub: 'Bronze, cornes de consécration et navires', glyph: '𐀃𐀄', deco: 'mycenienne',
    light: { '--bg': '#e2d4b6', '--paper': '#f6edd8', '--paper2': '#ecdfc0', '--ink': '#261c12', '--muted': '#7a6444', '--line': '#d2bf93', '--greek': '#1f4f80', '--accent': '#9a6428', '--sel': '#f1d489', '--same': '#e8dfc2', '--red': '#9c2b1e', '--deco': '#9a6428', '--deco2': '#9c2b1e' },
    dark: { '--bg': '#17110c', '--paper': '#221913', '--paper2': '#2d221a', '--ink': '#f2e3c6', '--muted': '#ac9b7e', '--line': '#473726', '--greek': '#e2b868', '--accent': '#cf9345', '--sel': '#5a4318', '--same': '#2a3441', '--red': '#ff8d74', '--deco': '#cf9345', '--deco2': '#c0502f' } },
};
// deux catégories : thèmes standard et thèmes antiques (ceux qui ont un décor)
const monde = () => document.body.classList.contains('mushaf'), cle = () => monde() ? 'themeMushaf' : 'theme';
const grids = (T, cls) => (monde() ? [['Mushaf', k => THEMES[k].monde], ['Standard', k => !THEMES[k].monde && !THEMES[k].deco]] : [['Standard', k => !THEMES[k].monde && !THEMES[k].deco], ['Antiques', k => !THEMES[k].monde && !!THEMES[k].deco]]).map(([t, f]) => `<h4 class="theme-cat">${t}</h4><div class="theme-grid${cls}">${Object.keys(THEMES).filter(f).map(k => cardHtml(k, T)).join('')}</div>`).join('');
const OLD = { clair: ['classique', 'light'], sombre: ['classique', 'dark'], sepia: ['parchemin', 'light'], parchemin: ['parchemin', 'light'], nuit: ['classique', 'dark'], byzance: ['byzance', 'dark'], foret: ['etrusque', 'light'], ardoise: ['classique', 'dark'], contraste: ['notebook', 'light'], marbre: ['classique', 'light'] };
const VAR_KEYS = [...new Set(Object.values(THEMES).flatMap(t => [...Object.keys(t.light), ...Object.keys(t.dark)]).concat(['--bg', '--paper', '--paper2', '--ink', '--muted', '--line', '--greek', '--accent', '--sel', '--same', '--red', '--mark', '--deco', '--deco2']))];

// ------------------------------------------------------------------ palette d'accent limitée : teinte fixe, saturation et clarté bornées
const HUES = [['Brique', 8], ['Terre', 24], ['Ocre', 38], ['Olive', 70], ['Sapin', 145], ['Sarcelle', 175], ['Acier', 205], ['Indigo', 230], ['Violet', 268], ['Prune', 312], ['Rose ancien', 342], ['Graphite', -1]];
const REDS = [['Cinabre', 8], ['Grenat', 350], ['Brique', 16], ['Corail', 4]];
const SELS = [['Miel', 44], ['Citron doux', 56], ['Menthe', 150], ['Ciel', 205], ['Lilas', 270], ['Rose', 340]];
const hsl = (h, s, l) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); };
const accentOf = (h, dark) => h < 0 ? (dark ? '#b7bcc4' : '#4b5059') : hsl(h, dark ? 52 : 46, dark ? 66 : 36);
const textOf = (h, dark) => h < 0 ? (dark ? '#c9ccd2' : '#3c4048') : hsl(h, dark ? 55 : 48, dark ? 72 : 30);
const redOf = (h, dark) => hsl(h, dark ? 70 : 62, dark ? 68 : 36);
const selOf = (h, dark) => hsl(h, dark ? 38 : 70, dark ? 26 : 84);

// ------------------------------------------------------------------ polices
const FONTS = {
  greek: {
    'Gentium Book Plus': "'Gentium Book Plus', 'Gentium Plus', serif",
    'Gentium Plus': "'Gentium Plus', 'Gentium Book Plus', serif",
    'Cardo': "'Cardo', 'Gentium Plus', serif",
    'SBL BibLit': "'SBL BibLit', 'SBL Greek', 'Gentium Plus', serif",
    'SBL Greek': "'SBL Greek', 'SBL BibLit', 'Gentium Plus', serif",
    'Accordance': "'Accordance Greek', 'Accordance', 'Gentium Plus', serif",
    'Palatino': "'Palatino Linotype', Palatino, serif", 'Times': "'Times New Roman', Times, serif", 'Cambria': 'Cambria, serif', 'Georgia': 'Georgia, serif',
  },
  ui: { 'IBM Plex Sans': "'IBM Plex Sans', 'Segoe UI', sans-serif", 'Segoe UI': "'Segoe UI', system-ui, sans-serif", 'Verdana': 'Verdana, sans-serif', 'Gentium Plus (serif)': "'Gentium Plus', serif" },
};
const NEEDS_INSTALL = { 'SBL BibLit': 'sbl-site.org', 'SBL Greek': 'sbl-site.org', 'Accordance': 'accordancebible.com' };
function userFonts() { return Prefs.get('userFonts', []); }
function loadUserFonts() {
  userFonts().forEach(f => {
    try {
      const ff = new FontFace(f.name, `url("${f.url}")`); ff.load().then(x => document.fonts.add(x)).catch(() => { /* police absente */ });
      FONTS.greek[f.name] = `'${f.name}', 'Gentium Plus', serif`;
    } catch (e) { /* rien */ }
  });
}

// ------------------------------------------------------------------ application
const mm = matchMedia('(prefers-color-scheme: dark)');
function cfg() {
  let T = Prefs.get(cle(), null);
  if (!T || typeof T !== 'object') T = { preset: monde() ? 'mushaf' : 'classique', mode: (window.TA && window.TA.S.theme === 'dark') ? 'dark' : 'light' };
  if (OLD[T.preset] && !THEMES[T.preset]) { const [p, m] = OLD[T.preset]; T = Object.assign({}, T, { preset: p, mode: T.mode || m }); delete T.lastDark; delete T.lastLight; Prefs.set(cle(), T); }
  if (!THEMES[T.preset]) T.preset = 'classique';
  if (!T.mode) T.mode = 'light';
  T.custom = {}; delete T.compact;
  return T;
}
const modeOf = T => T.mode === 'auto' ? (mm.matches ? 'dark' : 'light') : T.mode;
function apply() {
  const T = cfg(), th = THEMES[T.preset], mode = modeOf(T), dark = mode === 'dark', root = document.documentElement;
  VAR_KEYS.forEach(k => root.style.removeProperty(k));
  root.dataset.theme = mode;
  root.dataset.deco = th.deco && Prefs.get('themeDeco', true) ? th.deco : '';
  root.dataset.anim = Prefs.get('themeAnim', true) ? 'on' : 'off';
  Object.entries(dark ? th.dark : th.light).forEach(([k, v]) => root.style.setProperty(k, v));
  if (T.accentHue != null) { root.style.setProperty('--accent', accentOf(T.accentHue, dark)); if (!(th.deco)) root.style.setProperty('--deco', accentOf(T.accentHue, dark)); }
  if (T.greekHue != null) root.style.setProperty('--greek', textOf(T.greekHue, dark));
  if (T.redHue != null) root.style.setProperty('--red', redOf(T.redHue, dark));
  if (T.selHue != null) { root.style.setProperty('--sel', selOf(T.selHue, dark)); }
  // surlignages (mot sélectionné, recherche, mots proches) : toujours déduits des couleurs du thème, jamais en jaune fixe
  const base = dark ? 'var(--paper)' : 'var(--paper)';
  if (T.selHue == null) root.style.setProperty('--sel', `color-mix(in srgb, var(--accent) ${dark ? 30 : 26}%, ${base})`);
  root.style.setProperty('--mark', `color-mix(in srgb, var(--accent) ${dark ? 46 : 40}%, ${base})`);
  root.style.setProperty('--same', `color-mix(in srgb, var(--greek) ${dark ? 22 : 13}%, ${base})`);
  const gf = FONTS.greek[T.greekFont]; if (gf) root.style.setProperty('--serif', gf); else root.style.removeProperty('--serif');
  const uf = FONTS.ui[T.uiFont]; if (uf) root.style.setProperty('--sans', uf); else root.style.removeProperty('--sans');
  root.style.setProperty('--radius', (T.radius != null ? T.radius : 6) + 'px');
  const z = Prefs.get('fontScale', 1);
  if (host && host.zoom) { host.zoom(z); document.body.style.zoom = ''; } else document.body.style.zoom = z !== 1 ? z : '';
  root.style.setProperty('--greek-scale', Prefs.get('greekScale', 1));
  root.style.setProperty('--tr-scale', Prefs.get('trScale', 1));
  const tb = $('#theme-btn'); if (tb) tb.innerHTML = icon(dark ? 'moon' : 'sun', 17);
  if (window.TA && !monde()) { window.TA.S.theme = mode; window.TA.saveState(); }
  document.dispatchEvent(new CustomEvent('theme-applied', { detail: { mode, preset: T.preset } }));
}
function set(patch) { const T = cfg(); Object.assign(T, patch); Prefs.set(cle(), T); apply(); }
mm.addEventListener('change', () => { if (cfg().mode === 'auto') apply(); });

// ------------------------------------------------------------------ cartes de thèmes et palettes
function cardHtml(k, T) {
  const t = THEMES[k], dark = modeOf(T) === 'dark';
  const v = Object.assign({ '--bg': dark ? '#1b1c1f' : '#e8e6df', '--paper': dark ? '#24262a' : '#f7f5ef', '--ink': dark ? '#e9e6de' : '#23221e', '--greek': dark ? '#8fb4ff' : '#23519e', '--accent': dark ? '#e0a564' : '#9a5b1e' }, dark ? t.dark : t.light);
  return `<button class="theme-card${k === T.preset ? ' on' : ''}" data-k="${k}" ${t.deco ? `data-d="${t.deco}"` : ''} style="background:${v['--bg']};color:${v['--ink']};--tc-a:${v['--accent']};--tc-d:${v['--deco'] || v['--accent']};--tc-d2:${v['--deco2'] || v['--greek']}">
    <span class="tc-paper" style="background:${v['--paper']}"><b style="color:${v['--greek']}">${esc(t.glyph)}</b><i style="background:${v['--accent']}"></i></span><span class="tc-name">${esc(t.label)}</span><small>${esc(t.sub)}</small></button>`;
}
function swatches(list, fn, cur, attr) {
  const dark = modeOf(cfg()) === 'dark';
  return `<div class="sw-row">${list.map(([n, h]) => `<button class="sw${cur === h ? ' on' : ''}" data-${attr}="${h}" title="${n}" style="background:${fn(h, dark)}"></button>`).join('')}<button class="sw def${cur == null ? ' on' : ''}" data-${attr}="" title="Couleur du thème">∅</button></div>`;
}
const modeSeg = T => `<div class="seg small" data-seg="mode">${[['light', 'Clair'], ['dark', 'Sombre'], ['auto', 'Auto']].map(([m, l]) => `<button data-m="${m}"${T.mode === m ? ' class="on"' : ''}>${l}</button>`).join('')}</div>`;
function wirePalette(box, refresh) {
  $$('.theme-card', box).forEach(b => b.onclick = () => { set({ preset: b.dataset.k }); refresh(); });
  $$('[data-seg=mode] button', box).forEach(b => b.onclick = () => { set({ mode: b.dataset.m }); refresh(); });
  [['accent', 'accentHue'], ['greek', 'greekHue'], ['red', 'redHue'], ['sel', 'selHue']].forEach(([a, key]) => $$(`[data-${a}]`, box).forEach(b => b.onclick = () => { set({ [key]: b.dataset[a] === '' ? null : +b.dataset[a] }); refresh(); }));
}

// ------------------------------------------------------------------ fenêtre rapide des thèmes
const pop = document.createElement('div'); pop.className = 'theme-pop hidden'; pop.id = 'theme-pop'; document.body.appendChild(pop);
function renderPop() {
  const T = cfg();
  pop.innerHTML = `<div class="tp-head"><b>Thèmes</b>${modeSeg(T)}<button class="icon-btn tp-x" id="tp-x" title="Fermer">${icon('x', 15)}</button></div>
    ${grids(T, ' mini')}
    <div class="tp-row"><span>Accent</span>${swatches(HUES, accentOf, T.accentHue, 'accent')}</div>
    <div class="tp-foot"><label class="chk"><input type="checkbox" id="tp-deco"${Prefs.get('themeDeco', true) ? ' checked' : ''}> Décors</label><label class="chk"><input type="checkbox" id="tp-anim"${Prefs.get('themeAnim', true) ? ' checked' : ''}> Animations</label><button class="link" id="tp-more">Tous les réglages…</button></div>`;
  wirePalette(pop, renderPop);
  $('#tp-x').onclick = () => pop.classList.add('hidden');
  $('#tp-deco').onchange = e => { Prefs.set('themeDeco', e.target.checked); apply(); };
  $('#tp-anim').onchange = e => { Prefs.set('themeAnim', e.target.checked); apply(); };
  $('#tp-more').onclick = () => { pop.classList.add('hidden'); window.TA.showView('themes'); };
}
function togglePop(force) {
  const show = force != null ? force : pop.classList.contains('hidden');
  if (show) renderPop();
  pop.classList.toggle('hidden', !show);
}
document.addEventListener('mousedown', e => { if (!pop.classList.contains('hidden') && !pop.contains(e.target) && !e.target.closest('#palette-btn')) pop.classList.add('hidden'); });

// taille du texte de lecture : original (grec, latin) ET traduction, partout (NT, bibliothèque, Pères, conciles)
function bumpText(d) {
  const v = Math.min(1.8, Math.max(.8, Math.round((Prefs.get('greekScale', 1) + d) * 20) / 20));
  Prefs.set('greekScale', v); apply();
  const g = $('#th-gscale'); if (g) g.value = v; 
}
// boutons de l'en-tête : thèmes (fenêtre) et clair/sombre
const palBtn = document.createElement('button'); palBtn.className = 'icon-btn'; palBtn.id = 'palette-btn'; palBtn.title = 'Thèmes (fenêtre rapide)';
palBtn.innerHTML = icon('palette', 17); palBtn.onclick = () => togglePop();
setTimeout(() => {
  const btn = $('#theme-btn'); const nb = btn.cloneNode(true); btn.replaceWith(nb);
  const sz = document.createElement('div'); sz.className = 'hdr-size'; sz.title = 'Taille du texte de lecture (original et traduction)';
  sz.innerHTML = '<button aria-label="Réduire le texte">A−</button><button aria-label="Agrandir le texte">A+</button>';
  sz.children[0].onclick = () => bumpText(-.1); sz.children[1].onclick = () => bumpText(.1);
  nb.before(sz); nb.before(palBtn);
  nb.title = 'Clair / sombre';
  nb.onclick = () => { const T = cfg(); set({ mode: modeOf(T) === 'dark' ? 'light' : 'dark' }); if (!pop.classList.contains('hidden')) renderPop(); };
  loadUserFonts(); apply();
}, 0);

// ------------------------------------------------------------------ page « Thèmes »
function render() {
  const box = $('#themes'); if (!box) return;
  const T = cfg(), dark = modeOf(T) === 'dark';
  const gfonts = Object.keys(FONTS.greek);
  box.innerHTML = `<div class="set-wrap"><h2>Thèmes</h2><p class="muted">Chaque thème existe en version claire et sombre. ${monde() ? 'Les thèmes des pays ont leur propre décor, animé.' : 'Les thèmes antiques ont leur propre décor, animé.'} Tout s’applique tout de suite. Les menus sont aussi accessibles sans quitter ta page avec le bouton ${icon('palette', 14)} en haut.</p>
    <div class="tp-modebar"><span>Mode</span>${modeSeg(T)}</div>
    ${grids(T, '')}
    <div class="set-rows" style="margin-top:12px"><label class="chk"><input type="checkbox" id="th-deco"${Prefs.get('themeDeco', true) ? ' checked' : ''}> ${monde() ? 'Décors des thèmes (motifs, frises, paysages…)' : 'Décors des thèmes antiques (motifs, frises, colonnes…)'}</label>
      <label class="chk"><input type="checkbox" id="th-anim"${Prefs.get('themeAnim', true) ? ' checked' : ''}> Animations des thèmes</label></div>
    <h3>Couleurs</h3>
    <p class="muted">Une palette volontairement limitée : les couleurs sont choisies pour rester douces et lisibles, sans extrêmes ni éblouissement, en clair comme en sombre.</p>
    <div class="pal-grid">
      <div><span>Accent (boutons, liens)</span>${swatches(HUES, accentOf, T.accentHue, 'accent')}</div>
      <div>${monde() ? '<span>Texte arabe</span>' : '<span>Texte grec et latin</span>'}${swatches(HUES, textOf, T.greekHue, 'greek')}</div>
      ${monde() ? '' : `<div><span>Paroles de Jésus</span>${swatches(REDS, redOf, T.redHue, 'red')}</div>`}
      <div><span>Surlignage de la sélection</span>${swatches(SELS, selOf, T.selHue, 'sel')}</div>
    </div>
    <h3>Polices et tailles</h3>
    <div class="set-rows">
      <label>Police du grec et des textes <select id="th-gfont">${gfonts.map(f => `<option${f === (T.greekFont || 'Gentium Book Plus') ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select></label>
      <p class="muted font-note" id="th-fnote"></p>
      <label>Police de l’interface <select id="th-ufont">${Object.keys(FONTS.ui).map(f => `<option${f === (T.uiFont || 'IBM Plex Sans') ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select></label>
      <div class="font-import"><button class="ghost" id="th-fimp">${icon('plus', 14)} Importer une police (.ttf, .otf, .woff2)</button><span class="muted">Pour SBL BibLit, SBL Greek ou Accordance : installe-les sur Windows ou importe le fichier ici.</span></div>
      ${userFonts().length ? `<div class="uf-list">${userFonts().map((f, i) => `<span class="chip">${esc(f.name)} <button class="link" data-uf="${i}" title="Retirer">×</button></span>`).join('')}</div>` : ''}
      <label>Taille générale <input type="range" id="th-scale" min="0.8" max="1.4" step="0.05" value="${Prefs.get('fontScale', 1)}"><span>${Math.round(Prefs.get('fontScale', 1) * 100)} %</span></label>
      <label>${monde() ? 'Taille du texte arabe' : 'Taille du grec et du latin'} <input type="range" id="th-gscale" min="0.8" max="1.8" step="0.05" value="${Prefs.get('greekScale', 1)}"><span>${Math.round(Prefs.get('greekScale', 1) * 100)} %</span></label>
      <label>Taille des traductions <input type="range" id="th-tscale" min="0.8" max="1.8" step="0.05" value="${Prefs.get('trScale', 1)}"><span>${Math.round(Prefs.get('trScale', 1) * 100)} %</span></label>
      <label>Arrondi des coins <input type="range" id="th-radius" min="0" max="16" step="1" value="${T.radius ?? 6}"><span>${T.radius ?? 6} px</span></label>
    </div></div>`;
  wirePalette(box, render);
  const note = () => { const f = $('#th-gfont').value; $('#th-fnote').textContent = NEEDS_INSTALL[f] ? `« ${f} » n’est pas fournie avec le programme (licence) : télécharge-la sur ${NEEDS_INSTALL[f]} et installe-la, ou importe le fichier. Sans elle, Gentium Plus est utilisée à la place.` : ''; };
  $('#th-gfont').onchange = e => { set({ greekFont: e.target.value }); note(); }; note();
  $('#th-ufont').onchange = e => set({ uiFont: e.target.value });
  $('#th-deco').onchange = e => { Prefs.set('themeDeco', e.target.checked); apply(); };
  $('#th-anim').onchange = e => { Prefs.set('themeAnim', e.target.checked); apply(); };
  const rng = (id, key, fmt) => { const i = $(id); i.oninput = () => { i.nextElementSibling.textContent = fmt(+i.value); if (key) { Prefs.set(key, +i.value); apply(); } else set({ radius: +i.value }); }; };
  rng('#th-scale', 'fontScale', v => Math.round(v * 100) + ' %'); rng('#th-gscale', 'greekScale', v => Math.round(v * 100) + ' %'); rng('#th-tscale', 'trScale', v => Math.round(v * 100) + ' %'); rng('#th-radius', null, v => v + ' px');
  $('#th-fimp').onclick = async () => {
    const r = await window.Store.import('fonts', [{ name: 'Polices', extensions: ['ttf', 'otf', 'woff', 'woff2'] }]);
    if (!r || r.error || !r.length) return;
    const list = userFonts().slice();
    r.forEach(f => list.push({ name: f.name.replace(/\.[^.]+$/, ''), url: f.url }));
    Prefs.set('userFonts', list); loadUserFonts(); render();
  };
  $$('[data-uf]', box).forEach(b => b.onclick = () => { const list = userFonts().slice(); list.splice(+b.dataset.uf, 1); Prefs.set('userFonts', list); render(); });
}

window.Themes = { bumpText, apply, render, set, THEMES, FONTS, hsl, accentOf, togglePop };
window.applyTheme = apply;
document.addEventListener('view', e => { if (e.detail === 'themes') render(); });
})();
