// Dictionnaire Bailly 2020 : livré dans son fichier d’origine, sans aucune modification (dossier dictionnaires/bailly2020, CC BY-NC-ND 4.0).
// Au premier lancement, ce module lit ce fichier et prépare SUR CE PC, dans le dossier de données de l’utilisateur :
//   - bailly.sqlite : les articles rangés pour la recherche, et le premier sens de chaque lemme de la bibliothèque
//   - data/lemmas.json, data/ntx/latlex.json, data/dict/bailly/*.json : la même chose pour le Nouveau Testament
// Rien de ce qui est préparé ici n’est jamais envoyé ni redistribué.
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const VERSION = 3;
const nfc = s => s.normalize('NFC');
const bare = s => (s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[ςϲ]/g, 'σ').replace(/v/g, 'u').replace(/j/g, 'i').replace(/[^\p{L}\p{N}_]/gu, '');
const strip = (s, set) => { let a = 0, b = s.length; while (a < b && set.includes(s[a])) a++; while (b > a && set.includes(s[b - 1])) b--; return s.slice(a, b); };
const lstrip = (s, set) => { let a = 0; while (a < s.length && set.includes(s[a])) a++; return s.slice(a); };
const isUp = s => { const c = [...(s || '')][0] || ''; return c !== c.toLowerCase() && c === c.toUpperCase() || /^\p{Lu}/u.test(c); };
const longest = l => l.reduce((m, x) => (x.length > m.length ? x : m), l[0]);

/** premier sens d’un article : le premier morceau de texte hors balises qui ressemble à du français */
function firstSense(html) {
  const s = html.replace(/<br\s*\/?>/g, ' | '); let depth = 0, cur = ''; const plain = [];
  for (const tok of s.split(/(<[^>]+>)/)) {
    if (tok.startsWith('<')) { depth = tok.startsWith('</') ? Math.max(0, depth - 1) : depth + 1; if (cur) { plain.push(cur); cur = ''; } continue; }
    if (depth === 0) cur += tok; else if (cur) { plain.push(cur); cur = ''; }
  }
  if (cur) plain.push(cur);
  for (const seg of plain) for (let part of seg.split(/[\u0370-\u03ff\u1f00-\u1fff]+/)) {
    part = lstrip(part.replace(/\|/g, ' '), ' ,.;:•\u00a0').split(/[,;:([]/)[0];
    part = strip(part.replace(/\s+/g, ' ').trim(), ' .-–—)«»"“”');
    if (/[a-zà-ÿ]{2}/.test(part) && !/^[A-ZÉ. 0-9]+$/.test(part)) return part;
  }
  return '';
}

function read(dir) {
  const idx = fs.readFileSync(path.join(dir, 'Bailly2020-grc-fra.idx')), data = zlib.gunzipSync(fs.readFileSync(path.join(dir, 'Bailly2020-grc-fra.dict.dz')));
  const heads = new Map(); let i = 0;
  while (i < idx.length) {
    const z = idx.indexOf(0, i); const off = idx.readUInt32BE(z + 1), sz = idx.readUInt32BE(z + 5);
    const w = nfc(idx.toString('utf8', i, z)).replace(/\s*[¹²³⁴⁵⁶⁷⁸⁹⁰]+$/, '').trim(); i = z + 9;
    if (!heads.has(w)) heads.set(w, []); heads.get(w).push([off, sz]);
  }
  for (const [w, l] of heads) heads.set(w, l.map(([o, n]) => data.toString('utf8', o, o + n)));
  return heads;
}

/** vrai si le dictionnaire de ce PC a été préparé par cette version */
const ready = out => { try { return JSON.parse(fs.readFileSync(path.join(out, 'pret.json'), 'utf8')).version === VERSION && fs.existsSync(path.join(out, 'bailly.sqlite')); } catch (e) { return false; } };

/** root : dossier du programme · out : dossier de données · progress(fraction, texte) */
module.exports = async function prepare({ root, dicts, out, progress = () => {} }) {
  const mark = path.join(out, 'pret.json');
  if (ready(out)) return { ready: true, fresh: false };
  const src = path.join(dicts, 'bailly2020');
  const breathe = () => new Promise(r => setImmediate(r));
  const J = f => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));
  const W = (f, o) => { const p = path.join(out, 'data', f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(o)); };
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  progress(0.02, 'Lecture du dictionnaire Bailly'); await breathe();
  const B = read(src); const byBare = new Map();
  for (const w of B.keys()) { const b = bare(w); if (!byBare.has(b)) byBare.set(b, []); byBare.get(b).push(w); }
  const own = J('gloses_fr.json');          // sens courts du Nouveau Testament rédigés pour ce programme : ils passent avant (ceux de la bibliothèque sont dans library.sqlite)
  progress(0.12, 'Classement des articles'); await breathe();
  // ---- bibliothèque
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(path.join(out, 'bailly.sqlite'));
  db.exec('PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF; CREATE TABLE dict(kbare TEXT, head TEXT, html TEXT); CREATE TABLE gloss(id INTEGER PRIMARY KEY, fr TEXT); BEGIN');
  const ins = db.prepare('INSERT INTO dict VALUES (?,?,?)'); let n = 0;
  for (const [w, l] of B) { ins.run(bare(w), w, JSON.stringify(l)); if (++n % 6000 === 0) { progress(0.12 + 0.33 * n / B.size, 'Classement des articles'); await breathe(); } }
  db.exec('CREATE INDEX dict_k ON dict(kbare)');
  const lib = new DatabaseSync(path.join(dicts, '..', 'data', 'library.sqlite').replace(/app\.asar(?=[\\/])/, 'app.asar.unpacked'), { readOnly: true });
  const rows = lib.prepare("SELECT id, lemma FROM lemmas WHERE lang = 'grc'").all(); lib.close();
  const pickMain = (lem, hits) => { let main = longest(hits); if (isUp(lem)) { const named = hits.filter(h => isUp(firstSense(h))); if (named.length) main = longest(named); } return main; };
  const ig = db.prepare('INSERT INTO gloss VALUES (?,?)'); n = 0;
  for (const r of rows) {
    if (++n % 4000 === 0) { progress(0.45 + 0.4 * n / rows.length, 'Premier sens de chaque mot'); await breathe(); }
    const hits = B.get(r.lemma) || (byBare.get(bare(r.lemma)) || []).flatMap(w => B.get(w));
    if (hits.length) { const g = firstSense(pickMain(r.lemma, hits)); if (g) ig.run(r.id, g); }
  }
  db.exec('COMMIT'); db.close();
  // ---- Nouveau Testament
  progress(0.88, 'Nouveau Testament'); await breathe();
  const lookup = lemma => {
    for (let part of [lemma, ...lemma.split(/[,(]/).map(x => x.trim()).filter(Boolean)]) {
      part = part.replace(/\)/g, ''); let hits = B.get(part) || [];
      if (!hits.length) {
        const up = isUp(part), key = w => (isUp(w) !== up ? 2 : 0) + (w !== part ? 1 : 0);
        const cands = [...(byBare.get(bare(part)) || [])].sort((a, b) => key(a) - key(b)); const same = cands.filter(w => isUp(w) === up);
        hits = (same.length ? same : cands).flatMap(w => B.get(w));
      }
      if (hits.length) return hits;
    }
    return [];
  };
  const gloss = (lemma, depth = 0) => {
    const hits = lookup(lemma); if (!hits.length) return '';
    const main = pickMain(lemma, hits); const g = firstSense(main);
    if (!g || g === 'v' || g === 'c') { const m = main.match(/<i>\s*(?:v|c)\.?\s*<\/i>\.?\s*([\u0370-\u03ff\u1f00-\u1fff]+)/); if (m && depth < 2) return gloss(nfc(m[1]), depth + 1); }
    return g;
  };
  const L = J('lemmas.json'), shards = {};
  for (const lem of Object.keys(L)) {
    const hits = lookup(lem); L[lem][0] = own[lem] || gloss(lem) || (isUp(lem) ? L[lem][1].split('/')[0] : '');
    if (hits.length) { const s = bare(lem).slice(0, 1) || '_'; (shards[s] = shards[s] || {})[lem] = hits; }
  }
  W('lemmas.json', L);
  const X = J('ntx/latlex.json'); for (const k in X) { const g = L[X[k][2]]; if (g && g[0]) X[k][0] = g[0]; } W('ntx/latlex.json', X);
  for (const s in shards) W(`dict/bailly/${s}.json`, shards[s]);
  fs.writeFileSync(mark, JSON.stringify({ version: VERSION, date: new Date().toISOString() }));
  progress(1, 'Prêt'); return { ready: true, fresh: true };
};
module.exports.ready = ready;
