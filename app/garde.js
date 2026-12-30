// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
// Règles de sécurité du processus principal, réunies ici pour être faciles à relire et à tester.
'use strict';
const path = require('path');
const PAGE = 'app://local/index.html';
/** seule page que la fenêtre principale a le droit d'afficher */
const isPage = url => { try { const u = new URL(url); return u.protocol === 'app:' && u.host === 'local' && u.pathname === '/index.html'; } catch (e) { return false; } };
/** adresse que l'on accepte d'ouvrir dans le navigateur, sinon '' */
const webUrl = url => { try { const u = new URL(url); return /^https?:$/.test(u.protocol) && !u.username && !u.password && u.hostname ? u.href : ''; } catch (e) { return ''; } };
/** un appel n'est accepté que s'il vient de la page du programme, pas d'un cadre ni d'une autre page */
const trusted = (e, win) => { try { const f = e.senderFrame; return !!(win && !win.isDestroyed() && e.sender === win.webContents && f && f === win.webContents.mainFrame && isPage(f.url)); } catch (x) { return false; } };
/** nom venant de la page : ni « . », ni « .. », ni nom caché, ni nom réservé par Windows (CON, NUL, COM1…) */
const safeName = s => {
  let v = String(s ?? '').replace(/[^\w\-. ]/g, '_').slice(0, 120).replace(/^[.\s]+/, '_').replace(/[.\s]+$/, '_');
  if (/^(con|prn|aux|nul|com\d|lpt\d|conin\$|conout\$)(\.|$)/i.test(v)) v = '_' + v;
  return v || '_';
};
// ce que l'on peut importer, dossier par dossier : la page ne choisit pas elle-même les types de fichiers
const MAX = 600 * 1048576;
const IMPORT = {
  private: { name: 'Documents', extensions: ['pdf', 'docx', 'epub', 'txt', 'md', 'html', 'htm'] },
  mdimport: { name: 'Markdown et texte', extensions: ['md', 'markdown', 'txt'] },
  fonts: { name: 'Polices', extensions: ['ttf', 'otf', 'woff', 'woff2'] },
};
const extOf = p => path.extname(String(p)).slice(1).toLowerCase();
const canImport = (ns, file, stat) => { const r = Object.hasOwn(IMPORT, ns) && IMPORT[ns]; if (!r || !r.extensions.includes(extOf(file))) return 'type de fichier refusé'; if (!stat.isFile()) return 'ce n’est pas un fichier'; if (stat.size > MAX) return 'fichier trop gros (600 Mo au maximum)'; return ''; };
const EXPORT = { txt: 'Texte', html: 'Page web', doc: 'Word', svg: 'SVG', png: 'Image PNG', json: 'JSON' };
/** nom proposé à l'enregistrement : jamais de dossier, jamais de type exécutable */
const exportName = name => {
  const base = String(name ?? '').split(/[\\/]/).pop().replace(/[\u0000-\u001f<>:"|?*]/g, '_').replace(/^[.\s]+/, '').slice(0, 150); const x = extOf(base);
  return Object.hasOwn(EXPORT, x) ? { name: base, filters: [{ name: EXPORT[x], extensions: [x] }], ext: x } : null;
};
// En-têtes des réponses app:// — un fichier importé n'est jamais traité comme une page du programme
const LOCKED = "default-src 'none'; sandbox";
const headersFor = (rel, type) => {
  const h = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' }; const user = rel.startsWith('user/'), x = extOf(rel);
  const active = /^(html?|xhtml|xht|shtml|mhtml?|svgz?|xml|xsl|js|mjs)$/.test(x) || /html|xml|script/i.test(type || '');
  if (user) { h['Content-Type'] = active ? 'text/plain; charset=utf-8' : (type || 'application/octet-stream'); h['Content-Security-Policy'] = LOCKED; }
  else { if (type) h['Content-Type'] = type; if (rel !== 'index.html' && /^(html?|xhtml|svg|xml)$/.test(x)) h['Content-Security-Policy'] = LOCKED + "; style-src 'unsafe-inline'"; }
  return h;
};
// options de lancement qui ouvriraient le programme à un autre (débogage à distance) ou couperaient ses protections
const SWITCHES = ['remote-debugging-port', 'remote-debugging-pipe', 'remote-debugging-address', 'no-sandbox', 'disable-web-security', 'disable-site-isolation-trials', 'load-extension', 'disable-extensions-except', 'js-flags', 'ignore-certificate-errors', 'ignore-certificate-errors-spki-list', 'allow-running-insecure-content', 'host-rules', 'host-resolver-rules', 'renderer-cmd-prefix', 'utility-cmd-prefix', 'gpu-launcher', 'browser-subprocess-path', 'user-data-dir', 'ssl-key-log-file', 'log-net-log'];
/** première option dangereuse trouvée, ou '' */
const badSwitch = line => SWITCHES.find(s => line.hasSwitch(s)) || '';
module.exports = { badSwitch, PAGE, isPage, webUrl, trusted, safeName, IMPORT, canImport, exportName, headersFor };
