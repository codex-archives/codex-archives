// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
// Vérification faite à chaque lancement, en arrière-plan :
//   1. les fichiers du programme sont-ils complets et intacts ? (empreintes calculées à la fabrication, dans empreintes.json)
//   2. le moteur Electron est-il à jour ? (liste publique des versions, sur registry.npmjs.org)
// Elle repère un fichier abîmé, manquant ou changé par erreur. Elle ne remplace pas une signature : quelqu'un qui
// modifierait le programme exprès pourrait aussi modifier la liste des empreintes.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const BIG = 8 * 1048576, WEEK = 7 * 864e5;
const hash = f => new Promise((ok, ko) => { const h = crypto.createHash('sha256'); fs.createReadStream(f, { highWaterMark: 1048576 }).on('data', c => h.update(c)).on('end', () => ok(h.digest('hex'))).on('error', ko); });

/** root : dossier resources/app · exe : chemin du programme · memo : fichier où sont notées les vérifications des gros fichiers */
async function files({ root, exe, memo, now = Date.now() }) {
  let L; try { L = JSON.parse(fs.readFileSync(path.join(root, 'empreintes.json'), 'utf8')).files; } catch (e) { return { state: 'absent', bad: [], n: 0 }; }
  const base = path.dirname(exe); let seen = {}; try { seen = JSON.parse(fs.readFileSync(memo, 'utf8')) || {}; } catch (e) { /* premier contrôle */ }
  const bad = [], next = {}; let n = 0, read = 0;
  for (const [name, [size, sum]] of Object.entries(L)) {
    const f = name === '*exe*' ? exe : name.startsWith('app/') ? path.join(root, name.slice(4)) : path.join(base, name), label = name === '*exe*' ? path.basename(exe) : name;
    let st; try { st = fs.statSync(f); } catch (e) { if (!name.startsWith('locales/')) bad.push(label + ' (manquant)'); continue; }       // les langues sont facultatives
    n++; if (st.size !== size) { bad.push(label); continue; }
    // gros fichiers : relus en entier s'ils ont bougé, sinon une fois par semaine
    const m = seen[name]; if (size > BIG && m && m.sum === sum && m.mtime === st.mtimeMs && now - m.at < WEEK && now >= m.at) { next[name] = m; continue; }
    try { read += size; if (await hash(f) !== sum) { bad.push(label); continue; } } catch (e) { bad.push(label + ' (illisible)'); continue; }
    if (size > BIG) next[name] = { sum, mtime: st.mtimeMs, at: now };
  }
  try { fs.mkdirSync(path.dirname(memo), { recursive: true }); fs.writeFileSync(memo, JSON.stringify(next)); } catch (e) { /* sans gravité */ }
  return { state: bad.length ? 'abime' : 'ok', bad, n, read };
}
const nums = v => /^\d+\.\d+\.\d+$/.test(v || '') ? v.split('.').map(Number) : null;
/** tags : { latest, '45-x-y': … } — compare avec la dernière version corrigée de la même branche */
function engine(cur, tags) {
  const c = nums(cur), l = nums(tags && tags.latest); if (!c || !l) return { state: 'inconnu', cur };
  const b = nums(tags[`${c[0]}-x-y`]) || c; const late = b[1] > c[1] || (b[1] === c[1] && b[2] > c[2]);
  if (l[0] - c[0] >= 3) return { state: 'ancien', cur, next: l.join('.') };                  // Electron ne corrige que les trois dernières branches
  return late ? { state: 'retard', cur, next: b.join('.') } : { state: 'ok', cur };
}
async function engineNow(fetch, cur) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 10000);
  try { const r = await fetch('https://registry.npmjs.org/-/package/electron/dist-tags', { signal: c.signal, credentials: 'omit', headers: { Accept: 'application/json' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return engine(cur, JSON.parse((await r.text()).slice(0, 200000))); }
  catch (e) { return { state: 'horsligne', cur }; } finally { clearTimeout(t); }
}
module.exports = { files, engine, engineNow };
