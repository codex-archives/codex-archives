// Cœur de Codex Archives : fenêtre, protocole app://, bibliothèque, stockage local, mises à jour, réseau. Les règles de sécurité sont dans garde.js.
const { app, BrowserWindow, WebContentsView, protocol, net, shell, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const crypto = require('crypto');

module.exports = function start(ctx) {
  const library = require(ctx.pick('library.js'));
  library.setGen(ctx.gen);
  try { library.setAuteurs(JSON.parse(fs.readFileSync(ctx.pick('data/geo/authors.json'), 'utf8'))); } catch (e) { /* noms de la base */ }
  if (ctx.lang !== 'fr') { try { library.setNames(JSON.parse(fs.readFileSync(path.join(ctx.root, 'lang', ctx.lang, 'data', 'base.json'), 'utf8'))); } catch (e) { /* noms d'origine */ } }
  const createUpdater = require(ctx.pick('updater.js'));
  const safeGet = require(ctx.pick('safeget.js'));
  const G = require(ctx.pick('garde.js'));

  protocol.registerSchemesAsPrivileged([
    { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }
  ]);
  const C = require(ctx.pick('controle.js'));
  let win = null, ctl = null;
  const STORE = () => path.join(app.getPath('userData'), 'store');
  const safe = G.safeName;
  const inside = (base, f) => { const r = path.relative(base, f); return !!r && !r.startsWith('..') && !path.isAbsolute(r); };
  function nsDir(ns) { const d = path.join(STORE(), safe(ns)); fs.mkdirSync(d, { recursive: true }); return d; }
  const send = (ch, data) => { try { if (win && !win.isDestroyed()) win.webContents.send(ch, data); } catch (e) { /* rien */ } };
  const updater = createUpdater(ctx, st => send('update-status', st));

  const controle = () => ctl || (ctl = new Promise(r => setTimeout(r, 4000)).then(async () => {
    const [files, engine] = await Promise.all([C.files({ root: ctx.root, exe: process.execPath, memo: path.join(app.getPath('userData'), 'controle.json') }), updater.auto() ? C.engineNow((u, o) => net.fetch(u, o), process.versions.electron) : { state: 'coupe', cur: process.versions.electron }]);
    return { files, engine };
  }).catch(() => ({ files: { state: 'absent', bad: [] }, engine: { state: 'inconnu', cur: process.versions.electron } })));

  function createWindow() {
    win = new BrowserWindow({
      width: 1400, height: 900, minWidth: 900, minHeight: 600,
      title: 'Codex Archives', backgroundColor: '#0b0e2b', autoHideMenuBar: true, icon: path.join(ctx.root, 'assets', 'icon.ico'), show: false,
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, webviewTag: false, navigateOnDragDrop: false, spellcheck: true, devTools: !app.isPackaged, preload: ctx.pick('preload.js') }
    });
    win.once('ready-to-show', () => win.show());
    win.loadURL('app://local/index.html');
    // la fenêtre n'affiche que la page du programme ; les liens vont dans le navigateur, en http(s) seulement
    const outside = url => { const u = G.webUrl(url); if (u) shell.openExternal(u).catch(() => {}); };
    win.webContents.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
    win.webContents.on('will-navigate', (e, url) => { if (G.isPage(url)) return; e.preventDefault(); outside(url); });
    win.webContents.on('will-frame-navigate', e => { if (!e.isMainFrame && !/^about:(blank|srcdoc)$/.test(e.url)) e.preventDefault(); });
    win.webContents.on('will-redirect', (e, url) => { if (!G.isPage(url)) e.preventDefault(); });
    // boutons « précédent / suivant » de la souris (Windows)
    win.on('app-command', (e, cmd) => {
      if (cmd === 'browser-backward') win.webContents.send('nav', -1);
      if (cmd === 'browser-forward') win.webContents.send('nav', 1);
    });
    // vérification des mises à jour quelques secondes après le démarrage, puis toutes les 30 minutes (chaque minute si la connexion a manqué)
    win.webContents.once('did-finish-load', () => { if (updater.auto()) { setTimeout(() => updater.check(), 2500); let mn = 0; setInterval(() => { mn++; if (updater.auto() && (mn % 30 === 0 || updater.status().state === 'offline')) updater.check(); }, 60 * 1000); } });
  }

  // un appel de la page n'est traité que s'il vient bien de la page du programme
  const handle = (ch, fn) => ipcMain.handle(ch, (e, ...a) => { if (!G.trusted(e, win)) throw new Error('appel refusé'); return fn(e, ...a); });

  // ancienne clé d'API (fonction retirée) : le fichier qui la gardait est effacé au démarrage
  const purgeSecrets = () => { try { fs.unlinkSync(path.join(app.getPath('userData'), 'secrets.json')); } catch (e) { /* déjà absent */ } };

  app.whenReady().then(() => ctx.gate || true).then(ok => {
    if (ok === false) { app.quit(); return; }
    const root = ctx.root; purgeSecrets();
    const { session } = require('electron');
    const allowMain = new Set(['clipboard-sanitized-write', 'fullscreen']);
    const perm = (ses, main) => {
      ses.setPermissionRequestHandler((wc, p, cb) => cb(!!main && allowMain.has(p) && wc === (win && win.webContents)));
      ses.setPermissionCheckHandler((wc, p) => !!main && allowMain.has(p));
      ses.on('will-download', ev => ev.preventDefault());
      ses.setDevicePermissionHandler(() => false);
    };
    perm(session.defaultSession, true); perm(session.fromPartition('persist:viewer'), false);
    app.on('web-contents-created', (ev, wc) => { wc.on('will-attach-webview', e => e.preventDefault()); wc.setWindowOpenHandler(() => ({ action: 'deny' })); });
    protocol.handle('app', async req => {
      const no = (s, t) => new Response(t, { status: s, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' } });
      try {
        const u = new URL(req.url); if (u.host !== 'local' || !/^(GET|HEAD)$/.test(req.method)) return no(403, 'interdit');
        let rel; try { rel = decodeURIComponent(u.pathname).replace(/^\/+/, ''); } catch (e) { return no(400, 'adresse invalide'); }
        if (/[\0:]/.test(rel)) return no(400, 'adresse invalide');
        rel = path.posix.normalize(rel.replace(/\\/g, '/')); const user = rel.startsWith('user/'); let file = null;
        const at = (base, r) => { const f = path.normalize(path.join(base, r)); return inside(base, f) && fs.existsSync(f) && fs.statSync(f).isFile() && inside(fs.realpathSync(base), fs.realpathSync(f)) ? f : null; };
        if (user) file = at(STORE(), rel.slice(5));
        else {
          if (rel.startsWith('data/') && fs.existsSync(path.join(ctx.gen, 'pret.json'))) file = at(ctx.gen, rel);   // dictionnaire préparé au premier lancement
          if (!file && ctx.lang !== 'fr') file = at(path.join(root, 'lang', ctx.lang), rel);   // fichier traduit
          if (!file) file = at(root, rel);
        }
        if (!file) return no(rel.startsWith('..') ? 403 : 404, 'introuvable');
        const r = await net.fetch(pathToFileURL(file).toString(), { bypassCustomProtocolHandlers: true });
        return new Response(r.body, { status: r.status, headers: G.headersFor(rel, r.headers.get('content-type')) });
      } catch (e) { return no(500, 'erreur'); }
    });
    handle('lib', (e, op, args) => {
      try { return library.handle(root, op, args); } catch (err) { return { error: String(err && err.message || err) }; }
    });

    // ----- langue : on enregistre le choix et on relance le programme
    handle('langue', (e, l) => { if (l === ctx.lang || !ctx.saveLang(l)) return false; app.relaunch(); setTimeout(() => app.quit(), 100); return true; });

    // ----- mises à jour
    handle('about', () => {
      const rd = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
      const pk = rd(path.join(root, 'package.json')) || {};
      const fsz = f => { try { return fs.statSync(path.join(root, 'data', f)).size; } catch (e) { return 0; } };
      return { version: pk.version || app.getVersion(), name: pk.productName || 'Codex Archives', electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node, v8: process.versions.v8, platform: process.platform + ' ' + process.arch, exe: process.execPath,
        data: { library: fsz('library.sqlite'), fathers: fsz('fathers.sqlite'), councils: fsz('councils.sqlite'), corpus: fsz('library_corpus.sqlite'), lasla: fsz('lasla.sqlite') } };
    });
    handle('update', async (e, op, a = {}) => {
      if (op === 'check') return updater.check();
      if (op === 'controle') return controle();
      if (op === 'status') return updater.status();
      if (op === 'config') return updater.getConfig();
      if (op === 'poser') { if (updater.status().state !== 'ready') return false; app.relaunch(); setTimeout(() => app.quit(), 100); return true; }
      if (op === 'test') return updater.test();
      if (op === 'set') return updater.setConfig(a);
      return null;
    });

    // ----- réseau : lecture de pages et de flux (actualités, YouVersion…), sans les limites CORS du navigateur
    handle('net', async (e, url, opts = {}) => {
      try {
        const hd = {}; for (const [k, v] of Object.entries(opts.headers || {})) if (/^(accept|accept-language|range)$/i.test(k)) hd[k] = String(v).slice(0, 200);
        return await safeGet(net, url, { headers: hd, timeout: Math.min(Number(opts.timeout) || 15000, 60000), max: Math.min(Number(opts.max) || 3_000_000, 20_000_000) });
      } catch (err) { return { error: String(err && err.message || err) }; }
    });

    // ----- visionneuse intégrée (images de manuscrits : NTVMR, CSNTM…) : une vue web posée sur un emplacement de la page
    let viewer = null;
    const VIEWER_HOSTS = /^(?:[a-z0-9-]+\.)*(ntvmr\.uni-muenster\.de|csntm\.org|digi\.vatlib\.it|bl\.uk|gallica\.bnf\.fr|digital\.bodleian\.ox\.ac\.uk|cudl\.lib\.cam\.ac\.uk|papyri\.info|iiif\.io|wikimedia\.org|wikipedia\.org)$/i;

    // Le site du NTVMR est montré en entier, avec ses menus et son logo ; on ouvre seulement la première page du manuscrit.
    const NTVMR_JS = `(async () => {
      for (let i = 0; i < 60; i++) {
        const cat = document.querySelector('iframe[src*=catalog2026]'); const cw = cat && cat.contentWindow;
        const rows = cw && cw.document ? cw.document.querySelectorAll('.witnessRow[id^=page]') : [];
        if (rows.length) {
          if (!/pageID=/.test(location.search) && cw.catalog && cw.catalog.selectPage) { const m = /page(\\d+)_(\\d+)/.exec(rows[0].id); if (m) cw.catalog.selectPage(+m[1], +m[2]); }
          break;
        }
        await new Promise(r => setTimeout(r, 400));
      }
      return true;
    })()`;
    const NTVMR_PAGE_JS = dir => `(() => {
      const cat = document.querySelector('iframe[src*=catalog2026]'); const cw = cat && cat.contentWindow; if (!cw) return null;
      const rows = [...cw.document.querySelectorAll('.witnessRow[id^=page]')]; if (!rows.length) return null;
      const cur = new URLSearchParams(location.search).get('pageID');
      let i = rows.findIndex(r => new RegExp('_' + cur + '$').test(r.id)); if (i < 0) i = 0;
      const j = Math.min(rows.length - 1, Math.max(0, i + (${dir})));
      const m = /page(\\d+)_(\\d+)/.exec(rows[j].id); if (m) cw.catalog.selectPage(+m[1], +m[2]);
      return { i: j + 1, n: rows.length, label: (rows[j].querySelector('.rowPrimary') || {}).textContent || '' };
    })()`;
    const closeViewer = () => { if (viewer) { try { win.contentView.removeChildView(viewer); viewer.webContents.close(); } catch (e) { /* rien */ } viewer = null; } };
    handle('viewer', (e, op, a = {}) => {
      try {
        if (op === 'close') { closeViewer(); return true; }
        const b = a.bounds && { x: Math.round(a.bounds.x), y: Math.round(a.bounds.y), width: Math.max(10, Math.round(a.bounds.width)), height: Math.max(10, Math.round(a.bounds.height)) };
        if (op === 'bounds') { if (viewer && b) viewer.setBounds(b); return !!viewer; }
        if (op === 'snap') {   // pour dessiner par-dessus : on fige la page en image et on masque la vue native (qui recouvre toujours l’interface)
          if (!viewer) return null;
          return viewer.webContents.capturePage().then(img => { try { viewer.setVisible(false); } catch (e) { /* rien */ } return img.toDataURL(); }).catch(() => { try { viewer.setVisible(false); } catch (e) { /* rien */ } return null; });
        }
        if (op === 'show') { if (viewer) { try { viewer.setVisible(true); } catch (e) { /* rien */ } } return !!viewer; }
        if (op === 'status') {   // images restreintes par l’institution détentrice (message « Image Unavailable » du NTVMR)
          if (!viewer) return null;
          return viewer.webContents.executeJavaScript(`(() => { const t = d => { try { return d.body ? d.body.innerText : ''; } catch (e) { return ''; } }; let s = t(document); document.querySelectorAll('iframe').forEach(f => { try { s += ' ' + t(f.contentDocument); } catch (e) { /* rien */ } }); return { restricted: /Image Unavailable|asked the INTF to restrict/i.test(s) }; })()`).catch(() => null);
        }
        if (op === 'page') { return viewer ? viewer.webContents.executeJavaScript(NTVMR_PAGE_JS(a.dir < 0 ? -1 : 1)).catch(() => null) : null; }
        if (op === 'open') {
          const u = new URL(a.url); if (u.protocol !== 'https:' || !VIEWER_HOSTS.test(u.hostname)) return { error: 'Adresse non autorisée dans la visionneuse.' };
          closeViewer();
          viewer = new WebContentsView({ webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, devTools: !app.isPackaged, partition: 'persist:viewer' } });
          const wc = viewer.webContents; const isNt = /(^|\.)ntvmr\.uni-muenster\.de$/i.test(u.hostname);
          wc.setWindowOpenHandler(() => ({ action: 'deny' }));
          const stay = (ev, to) => { try { const t = new URL(to); if (t.protocol !== 'https:' || !VIEWER_HOSTS.test(t.hostname)) ev.preventDefault(); } catch (e) { ev.preventDefault(); } };
          wc.on('will-navigate', stay); wc.on('will-redirect', stay);
          if (isNt) {
            wc.once('did-finish-load', () => { wc.executeJavaScript(NTVMR_JS).catch(() => {}); });
          }
          // la vue native cache la page tant que le manuscrit n’est pas prêt : on voit alors l’écran de chargement de la page
          const v0 = viewer; let shown = false;
          const reveal = () => { if (shown || viewer !== v0) return; shown = true; try { if (v0.setVisible) v0.setVisible(true); } catch (e) { /* rien */ } };
          try { if (v0.setVisible) v0.setVisible(false); } catch (e) { /* rien */ }
          const t0 = Date.now();
          wc.once('did-finish-load', () => setTimeout(reveal, isNt ? Math.max(0, 3500 - (Date.now() - t0)) : 300));
          wc.on('did-fail-load', () => reveal());
          setTimeout(reveal, 14000);
          win.contentView.addChildView(viewer); if (b) viewer.setBounds(b); wc.loadURL(u.href);
          return true;
        }
      } catch (err) { return { error: String(err && err.message || err) }; }
      return null;
    });
    // ----- stockage local : notes, tableaux, bibliothèque privée, polices importées
    handle('store', async (e, op, a = {}) => {
      try {
        if (op === 'list') {
          const d = nsDir(a.ns);
          return fs.readdirSync(d).filter(f => f.endsWith('.json')).map(f => { const st = fs.statSync(path.join(d, f)); return { id: f.slice(0, -5), mtime: st.mtimeMs, size: st.size }; });
        }
        if (op === 'get') { const f = path.join(nsDir(a.ns), safe(a.id) + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; }
        if (op === 'put') { const f = path.join(nsDir(a.ns), safe(a.id) + '.json'); const js = JSON.stringify(a.data ?? null); if (js.length > 400e6) return { error: 'trop volumineux' }; fs.writeFileSync(f + '.tmp', js); fs.renameSync(f + '.tmp', f); return true; }
        if (op === 'del') { const f = path.join(nsDir(a.ns), safe(a.id) + '.json'); if (fs.existsSync(f)) fs.unlinkSync(f); if (a.file) { const g = path.join(nsDir(a.ns), safe(a.file)); if (fs.existsSync(g)) fs.unlinkSync(g); } return true; }
        if (op === 'import') {
          const kind = Object.hasOwn(G.IMPORT, a.ns) && G.IMPORT[a.ns]; if (!kind) return { error: 'import refusé' };
          const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'], filters: [kind] });
          if (r.canceled) return [];
          const d = nsDir(a.ns), out = [], bad = [];
          for (const p of r.filePaths) {
            const st = fs.statSync(p), why = G.canImport(a.ns, p, st); if (why) { bad.push(path.basename(p) + ' : ' + why); continue; }
            const id = crypto.randomUUID(), file = id + path.extname(p).toLowerCase(); fs.copyFileSync(p, path.join(d, file));
            out.push({ id, name: path.basename(p), file, size: st.size, url: `app://local/user/${safe(a.ns)}/${file}` });
          }
          if (bad.length) dialog.showMessageBox(win, { type: 'warning', title: 'Codex Archives', message: 'Fichier non importé', detail: bad.join('\n') });
          return out;
        }
        if (op === 'saveAs') {
          const x = G.exportName(a.name); if (!x) return { error: 'type de fichier refusé' };
          const r = await dialog.showSaveDialog(win, { defaultPath: x.name, filters: x.filters });
          if (r.canceled || !r.filePath) return false;
          const to = path.extname(r.filePath).toLowerCase() === '.' + x.ext ? r.filePath : r.filePath + '.' + x.ext;
          fs.writeFileSync(to, a.base64 ? Buffer.from(String(a.data), 'base64') : String(a.data));
          return to;
        }
      } catch (err) { return { error: String(err && err.message || err) }; }
      return null;
    });
    Menu.setApplicationMenu(null);
    require(ctx.pick('prep.js'))(ctx).then(done => { createWindow(); win.once('show', done); setTimeout(done, 8000); });
  });
  app.on('window-all-closed', () => app.quit());
};
