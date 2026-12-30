// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
// Le programme regarde si une nouvelle version est parue sur GitHub, la télécharge et l’installe au redémarrage (voir maj.js).
// Si ce n’est pas possible, ou si l’utilisateur a décoché l’option, il propose seulement d’ouvrir la page.
'use strict';
const fs = require('fs');
const path = require('path');
const { net, app } = require('electron');
const REPO = 'codex-archives/codex-archives';
const PAGE = `https://github.com/${REPO}/releases/latest`;
module.exports = function createUpdater(ctx, emit = () => {}) {
  const M = require(ctx.pick('maj.js')), newer = M.newer;
  const file = path.join(app.getPath('userData'), 'maj.json');
  let cfg = { auto: true }; try { cfg = Object.assign(cfg, JSON.parse(fs.readFileSync(file, 'utf8'))); } catch (e) { /* premier lancement */ }
  const version = JSON.parse(fs.readFileSync(path.join(ctx.root, 'package.json'), 'utf8')).version;
  let st = { state: 'idle', msg: 'Version ' + version + '.' };
  const set = s => { st = s; emit(st); return st; };
  // « pas-de-maj » : fichier vide à poser à côté du programme quand on travaille sur son code
  const seule = app.isPackaged && !fs.existsSync(path.join(path.dirname(process.execPath), 'pas-de-maj'));
  let arret = null;
  async function prepare(version, dispo) {
    const c = arret = new AbortController(); let vu = -1;
    const progres = p => { if (p !== vu) { vu = p; set({ state: 'downloading', version, msg: `Téléchargement de la version ${version} : ${p} %.` }); } }; progres(0);
    try {
      await M.preparer({ exe: process.execPath, version, fetch: (u, o) => net.fetch(u, o), url: f => `https://github.com/${REPO}/releases/download/v${version}/${f}`, signal: c.signal, progres });
      set({ state: 'ready', version, msg: `La version ${version} est prête. Elle s’installera au prochain lancement.` });
    } catch (e) { if (!cfg.auto) M.menage(process.execPath); if (!cfg.auto || e.definitif || /^(ENOSPC|EPERM|EACCES|EROFS)$/.test(e.code)) dispo(); else set({ state: 'offline', msg: 'Téléchargement interrompu. Il reprendra tout seul.' }); }
    finally { arret = null; }
  }
  async function check() {
    if (arret || st.state === 'ready') return st;
    const c = new AbortController(); const t = setTimeout(() => c.abort(), 10000);
    try {
      const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { signal: c.signal, headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'CodexArchives' } });
      if (r.status === 404) return set({ state: 'idle', msg: 'Aucune version publiée pour l’instant.' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const tag = String((await r.json()).tag_name || '').slice(0, 40);
      if (!newer(tag, version)) { M.menage(process.execPath); return set({ state: 'uptodate', msg: `Tu as la dernière version (${version}).` }); }
      const dispo = () => set({ state: 'available', version: tag.replace(/[^\w.-]/g, ''), page: PAGE, msg: `Version ${tag.replace(/[^\w.-]/g, '')} disponible (tu as la ${version}).` });
      if (!cfg.auto || !seule) return dispo();
      prepare(tag.replace(/^v|[^\w.-]/g, ''), dispo); return st;
    } catch (e) { return set({ state: 'offline', msg: 'Impossible de vérifier : pas de connexion à GitHub.' }); }
    finally { clearTimeout(t); }
  }
  return { auto: () => cfg.auto !== false, check, status: () => st, getConfig: () => ({ notify: true, auto: cfg.auto !== false, page: PAGE }),
    setConfig: a => { cfg.auto = a.auto !== false; if (!cfg.auto) { if (arret) arret.abort(); else { M.menage(process.execPath); st = { state: 'idle', msg: 'Version ' + version + '.' }; } } try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify({ auto: cfg.auto })); } catch (e) { /* rien */ } return { notify: true, auto: cfg.auto }; }, test: check };
};
