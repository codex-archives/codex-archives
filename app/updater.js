// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
// Le programme regarde si une nouvelle version est parue sur GitHub et propose d’ouvrir la page.
// Il ne télécharge et n’installe jamais rien tout seul.
'use strict';
const fs = require('fs');
const path = require('path');
const { net, app } = require('electron');
const REPO = 'codex-archives/codex-archives';
const PAGE = `https://github.com/${REPO}/releases/latest`;
const num = v => String(v || '').replace(/^v/i, '').split(/[.-]/).slice(0, 3).map(x => parseInt(x, 10) || 0);
const newer = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
module.exports = function createUpdater(ctx, emit = () => {}) {
  const file = path.join(app.getPath('userData'), 'maj.json');
  let cfg = { auto: true }; try { cfg = Object.assign(cfg, JSON.parse(fs.readFileSync(file, 'utf8'))); } catch (e) { /* premier lancement */ }
  const version = JSON.parse(fs.readFileSync(path.join(ctx.root, 'package.json'), 'utf8')).version;
  let st = { state: 'idle', msg: 'Version ' + version + '.' };
  const set = s => { st = s; emit(st); return st; };
  async function check() {
    const c = new AbortController(); const t = setTimeout(() => c.abort(), 10000);
    try {
      const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { signal: c.signal, headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'CodexArchives' } });
      if (r.status === 404) return set({ state: 'idle', msg: 'Aucune version publiée pour l’instant.' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const tag = String((await r.json()).tag_name || '').slice(0, 40);
      return newer(tag, version) ? set({ state: 'available', version: tag.replace(/[^\w.-]/g, ''), page: PAGE, msg: `Version ${tag.replace(/[^\w.-]/g, '')} disponible (tu as la ${version}).` }) : set({ state: 'uptodate', msg: `Tu as la dernière version (${version}).` });
    } catch (e) { return set({ state: 'offline', msg: 'Impossible de vérifier : pas de connexion à GitHub.' }); }
    finally { clearTimeout(t); }
  }
  return { auto: () => cfg.auto !== false, check, status: () => st, getConfig: () => ({ notify: true, auto: cfg.auto !== false, page: PAGE }),
    setConfig: a => { cfg.auto = a.auto !== false; try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify({ auto: cfg.auto })); } catch (e) { /* rien */ } return { notify: true, auto: cfg.auto }; }, test: check };
};
module.exports.newer = newer;
