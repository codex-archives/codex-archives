// Petite fenêtre montrée une seule fois, pendant la préparation du dictionnaire au premier lancement.
'use strict';
const { BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const prepare = require('./bailly.js');
module.exports = async function firstLaunch(ctx) {
  const dicts = path.join(ctx.root, 'dictionnaires');
  if (!fs.existsSync(path.join(dicts, 'bailly2020', 'Bailly2020-grc-fra.idx'))) return () => {};
  if (prepare.ready(ctx.gen)) return () => {};
  const w = new BrowserWindow({ width: 520, height: 250, frame: false, resizable: false, backgroundColor: '#0b0e2b', show: false, icon: path.join(ctx.root, 'assets', 'icon.ico'), title: 'Codex Archives', webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } });
  w.once('ready-to-show', () => w.show());
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;height:100vh;display:flex;flex-direction:column;justify-content:center;padding:0 44px;background:#0b0e2b;color:#f6efde;font:15px/1.5 Georgia,serif;user-select:none}h1{font-size:21px;font-weight:400;margin:0 0 4px}p{margin:0;color:#b9b4a6}.b{height:4px;background:#262b56;border-radius:2px;margin:22px 0 10px;overflow:hidden}i{display:block;height:100%;width:2%;background:#e0ac4a;transition:width .25s}</style><h1>First launch</h1><p>The Bailly dictionary (Greek-French) is being prepared on this PC. Only once.</p><div class="b"><i id="i"></i></div><p id="t"></p>`;
  await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html)).catch(() => {});
  const progress = (f, t) => { if (!w.isDestroyed()) w.webContents.executeJavaScript(`document.getElementById('i').style.width='${Math.round(f * 100)}%';document.getElementById('t').textContent=${JSON.stringify(t)}`).catch(() => {}); };
  try { await prepare({ root: ctx.root, dicts, out: ctx.gen, progress }); }
  catch (e) { try { fs.mkdirSync(ctx.gen, { recursive: true }); fs.writeFileSync(path.join(ctx.gen, 'erreur.txt'), String(e && e.stack || e)); } catch (e2) { /* rien */ } }
  return () => { if (!w.isDestroyed()) w.destroy(); };
};
