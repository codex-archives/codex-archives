// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
// Mise à jour automatique, en deux temps :
//   1. preparer : lit la liste signée de la nouvelle version, puis prend dans le zip publié les seuls fichiers qui ont changé ;
//   2. poser : au lancement suivant, avant d'ouvrir quoi que ce soit, échange les fichiers. Si un échange rate, tout est remis comme avant.
// Rien n'est posé sans la signature de la liste et l'empreinte exacte de chaque fichier. Les notes et documents sont ailleurs (%APPDATA%).
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { pipeline } = require('stream/promises');
const CLE = '-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAfvLzOsFqZW50GKuNDKStj94tazf5CgwWPi4/jiboEjA=\n-----END PUBLIC KEY-----';
const LISTE = 'app/empreintes.json', DERNIER = 'app/package.json';      // package.json porte le numéro de version : échangé en dernier
const num = v => String(v || '').replace(/^v/i, '').split(/[.-]/).slice(0, 3).map(x => parseInt(x, 10) || 0);
const newer = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const json = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const la = f => fs.existsSync(f), enleve = f => fs.rmSync(f, { recursive: true, force: true });
const non = m => Object.assign(new Error(m), { definitif: true });       // inutile de réessayer : on proposera la page

/** emplacements : exe = le programme, son dossier = base, et le dossier de travail de la mise à jour */
function lieux(exe) { const base = path.dirname(exe), d = path.join(base, 'maj-en-cours'); return { base, d, neuf: path.join(d, 'neuf'), ancien: path.join(d, 'ancien'), pret: path.join(d, 'pret.json'), rate: path.join(d, 'echec.json') }; }
const range = f => f === '*exe*' ? '_programme.exe' : f;
function cible(exe, f) {
  if (f === '*exe*') return exe;
  const base = path.dirname(exe), p = path.join(base, f.startsWith('app/') ? 'resources/' + f : f), r = path.relative(base, p);
  if (!r || r.startsWith('..') || path.isAbsolute(r) || /[:\0]/.test(f)) throw non('chemin refusé : ' + f);
  return p;
}
const dansZip = f => 'Codex-Archives/' + (f === '*exe*' ? 'CodexArchives.exe' : f.startsWith('app/') ? 'resources/' + f : f);
const signee = (liste, sig) => { try { return crypto.verify(null, liste, module.exports.CLE, sig); } catch (e) { return false; } };

/** table des matières du zip, lue à distance : nom -> { de, a, csize, size, method } */
async function table(morceau, taille) {
  const fin = await morceau(Math.max(0, taille - 65557), taille); let i = fin.length - 22; while (i >= 0 && fin.readUInt32LE(i) !== 0x06054b50) i--;
  if (i < 0) throw non('zip illisible');
  const lon = fin.readUInt32LE(i + 12), de = fin.readUInt32LE(i + 16); if (de === 0xffffffff || de + lon > taille) throw non('zip illisible');
  const b = await morceau(de, de + lon), T = new Map(), debuts = [de];
  for (let p = 0; p + 46 <= b.length && b.readUInt32LE(p) === 0x02014b50;) {
    const n = b.readUInt16LE(p + 28), e = { method: b.readUInt16LE(p + 10), csize: b.readUInt32LE(p + 20), size: b.readUInt32LE(p + 24), de: b.readUInt32LE(p + 42) };
    T.set(b.toString('utf8', p + 46, p + 46 + n), e); debuts.push(e.de); p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  debuts.sort((x, y) => x - y); for (const e of T.values()) e.a = debuts.find(x => x > e.de);
  return T;
}

/** sort un fichier du morceau de zip reçu et contrôle son empreinte */
async function deballe(part, sortie, e, [taille, somme]) {
  const t = Buffer.alloc(30), h = fs.openSync(part, 'r'); try { fs.readSync(h, t, 0, 30, 0); } finally { fs.closeSync(h); }
  const de = 30 + t.readUInt16LE(26) + t.readUInt16LE(28), sha = crypto.createHash('sha256'); let n = 0;
  if (t.readUInt32LE(0) !== 0x04034b50 || (e.method !== 8 && e.method !== 0)) throw non('zip illisible');
  const controle = async function* (src) { for await (const b of src) { n += b.length; if (n > taille) throw non('fichier trop gros'); sha.update(b); yield b; } };
  const lit = fs.createReadStream(part, { start: de, end: de + e.csize - 1, highWaterMark: 1 << 20 });
  try { await pipeline(...(e.method === 8 ? [lit, zlib.createInflateRaw()] : [lit]), controle, fs.createWriteStream(sortie)); }
  catch (x) { if (/^Z_/.test(x.code)) x.definitif = true; throw x; }
  if (n !== taille || sha.digest('hex') !== somme) throw non('empreinte fausse');
}

/** fetch : celui d'Electron · url(nom) : adresse d'un fichier de la version · signal : pour arrêter · progres(0..100) */
async function preparer({ exe, version, fetch, url, signal, progres = () => {} }) {
  const L = lieux(exe), zip = url(`Codex-Archives-${version}-windows.zip`);
  if ((json(L.rate) || {}).version === version) throw non('déjà ratée');
  if ((json(L.pret) || {}).version === version) return true;
  // coupe une connexion muette depuis une minute ; ce qui est déjà reçu sert à la reprise
  const demande = async (u, headers, lit) => {
    const c = new AbortController(), stop = () => c.abort(); let t; const vivant = () => { clearTimeout(t); t = setTimeout(stop, 60000); };
    if (signal) { if (signal.aborted) throw new Error('arrêté'); signal.addEventListener('abort', stop); } vivant();
    try { const r = await fetch(u, { headers, signal: c.signal, credentials: 'omit', cache: 'no-store' }); if (r.status === 404) throw non('absent : ' + u); return await lit(r, vivant); }
    finally { clearTimeout(t); if (signal) signal.removeEventListener('abort', stop); }
  };
  const petit = u => demande(u, {}, async r => { if (!r.ok) throw new Error('HTTP ' + r.status); return Buffer.from(await r.arrayBuffer()); });
  const [liste, sig] = await Promise.all([petit(url('empreintes.json')), petit(url('empreintes.json.sig'))]);
  if (!signee(liste, sig)) throw non('signature fausse');
  const N = JSON.parse(liste), A = json(cible(exe, LISTE)); if (N.version !== version || !A) throw non('liste inattendue');

  if ((json(path.join(L.d, 'version.json')) || {}).version !== version) enleve(L.d);
  fs.mkdirSync(L.neuf, { recursive: true }); fs.writeFileSync(path.join(L.d, 'version.json'), JSON.stringify({ version }));
  const taille = await demande(zip, { Range: 'bytes=0-0' }, async r => { const m = /\/(\d+)$/.exec(r.headers.get('content-range') || ''); if (r.status !== 206 || !m) throw non('zip non lisible par morceaux'); await r.arrayBuffer(); return +m[1]; });
  const morceau = (de, a) => demande(zip, { Range: `bytes=${de}-${a - 1}` }, async r => { if (r.status !== 206) throw new Error('HTTP ' + r.status); return Buffer.from(await r.arrayBuffer()); });
  const T = await table(morceau, taille), prendre = [];
  for (const [f, s] of Object.entries(N.files)) {
    const c = cible(exe, f), v = A.files[f]; let ici = -1; try { ici = fs.statSync(c).size; } catch (e) { /* absent */ }
    if (v && v[1] === s[1] && ici === s[0]) continue;
    if (f.startsWith('locales/') && (ici < 0 || !T.has(dansZip(f)))) continue;                                   // langues du moteur, facultatives
    const e = T.get(dansZip(f)); if (!e || !(e.a > e.de)) throw non('absent du zip : ' + f); prendre.push([f, s, e]);
  }
  const place = fs.statfsSync(L.d); if (place.bavail * place.bsize < prendre.reduce((n, [, s, e]) => n + s[0] + e.csize, 50 << 20)) throw non('disque plein');

  const total = prendre.reduce((n, [, , e]) => n + e.a - e.de, 1); let recu = 0;
  for (const [f, s, e] of prendre) {
    const out = path.join(L.neuf, range(f)), part = out + '.part', voulu = e.a - e.de; fs.mkdirSync(path.dirname(out), { recursive: true });
    if (!la(out)) {
      let deja = la(part) ? fs.statSync(part).size : 0; if (deja > voulu) { enleve(part); deja = 0; } recu += deja;
      if (deja < voulu) await demande(zip, { Range: `bytes=${e.de + deja}-${e.a - 1}` }, async (r, vivant) => {
        if (r.status !== 206) throw new Error('HTTP ' + r.status);
        await pipeline(r.body, async function* (src) { for await (const b of src) { vivant(); recu += b.length; progres(Math.floor(recu / total * 100)); yield b; } }, fs.createWriteStream(part, { flags: 'a' }));
      });
      if (fs.statSync(part).size !== voulu) throw new Error('reçu en partie');
      try { await deballe(part, out + '.tmp', e, s); } catch (x) { if (x.definitif) enleve(part); throw x; }
      fs.renameSync(out + '.tmp', out); enleve(part);
    } else recu += voulu;
  }
  const l = path.join(L.neuf, LISTE); fs.mkdirSync(path.dirname(l), { recursive: true }); fs.writeFileSync(l, liste);
  const files = [...prendre.map(x => x[0]).filter(f => f !== DERNIER), LISTE, DERNIER].filter(f => la(path.join(L.neuf, range(f))));
  if (!files.includes(DERNIER)) throw non('numéro de version inchangé');
  if (signal && signal.aborted) throw new Error('arrêté');
  fs.writeFileSync(L.pret + '.tmp', JSON.stringify({ version, files, ajouts: files.filter(f => !la(cible(exe, f))), retirer: Object.keys(A.files).filter(f => !N.files[f]) })); fs.renameSync(L.pret + '.tmp', L.pret);
  return true;
}

// un antivirus peut tenir un fichier un instant : on insiste deux secondes
function bouge(a, b) {
  fs.mkdirSync(path.dirname(b), { recursive: true });
  for (let i = 0; ; i++) try { return fs.renameSync(a, b); } catch (e) { if (i >= 20 || !/^(EPERM|EACCES|EBUSY)$/.test(e.code)) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); }
}
/** à appeler au tout début du programme. Rend true si une version vient d'être posée : il faut alors relancer. */
function poser({ exe, version }) {
  const L = lieux(exe), P = json(L.pret); if (!P) return false;
  if (!newer(P.version, version) || ![P.files, P.ajouts, P.retirer].every(Array.isArray)) { try { enleve(L.d); } catch (e) { /* une autre fois */ } return false; }
  const places = f => [cible(exe, f), path.join(L.neuf, range(f)), path.join(L.ancien, range(f))];
  try {
    for (const f of P.files) { const [a, n, v] = places(f); if (!la(n) && !la(v) && !(P.ajouts.includes(f) && la(a))) throw new Error('manque ' + f); }      // rien n'est touché avant ce contrôle
    for (const f of P.retirer) { const [a, , v] = places(f); if (la(a)) bouge(a, v); }
    for (const f of P.files) { const [a, n, v] = places(f); if (!la(n)) continue; if (la(a) && !la(v)) bouge(a, v); bouge(n, a); }
  } catch (e) {
    for (const f of [...P.files, ...P.retirer]) try { const [a, n, v] = places(f); if (la(v)) { if (la(a)) bouge(a, n); bouge(v, a); } else if (P.ajouts.includes(f) && !la(n)) bouge(a, n); } catch (x) { /* on remet tout ce qu'on peut */ }
    try { enleve(L.pret); enleve(L.neuf); fs.writeFileSync(L.rate, JSON.stringify({ version: P.version, erreur: String(e && e.message || e) })); } catch (x) { /* rien */ }
    return false;
  }
  try { enleve(L.pret); } catch (e) { /* ménage au prochain lancement */ }
  return true;
}
/** la nouvelle version marche, ou l'utilisateur ne veut plus de mise à jour : on fait le ménage */
const menage = exe => { try { enleve(lieux(exe).d); } catch (e) { /* une autre fois */ } };
module.exports = { CLE, newer, preparer, poser, menage, lieux, cible };
