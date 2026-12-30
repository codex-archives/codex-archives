// Point d’entrée de Codex Archives. Données séparées de la version personnelle : les deux peuvent tourner côte à côte.
const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const L = require('./langue.js');
const M = require('./maj.js');
const option = app.isPackaged && require('./garde.js').badSwitch(app.commandLine);
if (option) { dialog.showErrorBox('Codex Archives', `Option de lancement refusée / Launch option refused : --${option}`); app.exit(1); }
const DIR = path.join(app.getPath('appData'), 'Codex Archives');
app.setPath('userData', DIR);
app.enableSandbox();                                   // toutes les pages tournent dans le bac à sable de Chromium
if (option) { /* le programme se ferme */ }
else if (!app.requestSingleInstanceLock()) app.quit();      // une seule fenêtre : deux copies écriraient dans les mêmes fichiers
else if (app.isPackaged && M.poser({ exe: process.execPath, version: require('./package.json').version })) { app.relaunch(); app.exit(0); }      // mise à jour prête : posée, puis relance
else {
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  const choix = L.saved(DIR), lang = choix || L.guess(Intl.DateTimeFormat().resolvedOptions().locale), pick = L.pick(__dirname, lang);
  // premier lancement : la langue de Windows, connue avec certitude une fois Electron prêt ; si elle diffère, on relance dans la bonne
  const gate = choix ? true : app.whenReady().then(() => {
    const vraie = L.guess(app.getPreferredSystemLanguages()[0] || app.getLocale()); try { L.save(DIR, vraie); } catch (e) { return true; }
    if (vraie === lang) return true; app.relaunch(); return false;
  });
  const ctx = { root: __dirname, lang, saveLang: l => L.save(DIR, l), pick, gate, gen: path.join(app.getPath('userData'), 'dictionnaire') };
  require(pick('core.js'))(ctx);
}
