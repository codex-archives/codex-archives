// Requêtes sur data/library.sqlite (bibliothèque grecque et latine)
const path = require('path');
const zlib = require('zlib');
let db = null;
let HASX = false;
let HASC = false;
let GEN = null;                 // dossier préparé au premier lancement (Bailly)
function setGen(d) { GEN = d; }
let NAMES = null;               // noms traduits des conciles, des catégories et des sources (interface dans une autre langue)
function setNames(m) { NAMES = m; }
let AUTEURS = {};               // noms d'auteurs affichés, par identifiant (data/geo/authors.json)
function setAuteurs(m) { AUTEURS = m || {}; }
const CHAMPS = ['name', 'author', 'title', 'label', 'note', 'source', 'license'];
function names(x, deep = 0) {
  if (!x || typeof x !== 'object' || deep > 3) return x;
  if (Array.isArray(x)) { x.forEach(y => names(y, deep + 1)); return x; }
  const a = x.author && AUTEURS[x.aid || x.author_id], nom = a && a.fr;
  if (NAMES) for (const k of CHAMPS) if (typeof x[k] === 'string' && Object.hasOwn(NAMES, x[k])) x[k] = NAMES[x[k]];
  if (nom) x.author = nom;
  for (const k of ['byWork', 'rows', 'work', 'hits']) if (x[k]) names(x[k], deep + 1);
  return x;
}
function locate(root, rel) {
  // programme emballé (app.asar) : les bases SQLite sont à côté, dans app.asar.unpacked
  return path.join(root.replace(/app\.asar(?=$|[\\/])/, 'app.asar.unpacked'), rel);
}
function open(root) {
  if (db) return db;
  const { DatabaseSync } = require('node:sqlite');
  db = new DatabaseSync(locate(root, 'data/library.sqlite'), { readOnly: true });
  const xp = locate(root, 'data/councils.sqlite');
  if (require('fs').existsSync(xp)) {
    db.exec(`ATTACH DATABASE '${xp.replace(/'/g, "''")}' AS x`);
    HASX = true;
    // base du corpus complémentaire (CSEL, First1KGreek, Open Patristics…) : fichier optionnel, trop volumineux pour la mise à jour en ligne
    const cp = locate(root, 'data/library_corpus.sqlite');
    if (require('fs').existsSync(cp)) { db.exec(`ATTACH DATABASE '${cp.replace(/'/g, "''")}' AS c`); HASC = true; }
    const U = t => `SELECT * FROM main.${t} UNION ALL SELECT * FROM x.${t}` + (HASC ? ` UNION ALL SELECT * FROM c.${t}` : '');
    const WM = `SELECT work_id, cat, coll, xen, xfr, note FROM x.wmeta` + (HASC ? ` UNION ALL SELECT work_id, cat, coll, xen, xfr, note FROM c.wmeta` : '');
    const SUP = db.prepare("SELECT 1 FROM x.sqlite_master WHERE name = 'wsup'").get() ? 'x.wsup' : '(SELECT NULL work_id, 0 en, 0 fr, NULL note)';
    db.exec(`CREATE TEMP VIEW v_authors AS ${U('authors')};
      CREATE TEMP VIEW v_works AS SELECT w.id, w.author_id, w.title, w.lang, w.urn, w.source, w.license, w.start, w."end", w.genre, w.ntok, w.npass, MAX(w.has_en, COALESCE(m.xen, 0), COALESCE(s.en, 0)) has_en, MAX(w.has_fr, COALESCE(m.xfr, 0), COALESCE(s.fr, 0)) has_fr, COALESCE(m.cat, 'other') cat, COALESCE(m.coll, '') coll, COALESCE(s.note, m.note) note FROM (${U('works')}) w LEFT JOIN (${WM}) m ON m.work_id = w.id LEFT JOIN ${SUP} s ON s.work_id = w.id;
      CREATE TEMP VIEW v_passages AS SELECT p.id, p.work_id, p.ord, COALESCE(m.ref, p.ref) ref, p.data, CASE WHEN m.passage_id IS NULL THEN p.tr_en ELSE m.en END tr_en, CASE WHEN m.passage_id IS NULL THEN p.tr_fr ELSE m.fr END tr_fr FROM (${U('passages')}) p LEFT JOIN x.pmap m ON m.passage_id = p.id;
      CREATE TEMP VIEW v_tr AS ${U('tr')};
      CREATE TEMP VIEW v_lemma_work AS ${U('lemma_work')};`);
  } else {
    db.exec(`CREATE TEMP VIEW v_authors AS SELECT * FROM main.authors;
      CREATE TEMP VIEW v_works AS SELECT *, 'other' cat, '' coll, NULL note FROM main.works;
      CREATE TEMP VIEW v_passages AS SELECT * FROM main.passages;
      CREATE TEMP VIEW v_tr AS SELECT * FROM main.tr;
      CREATE TEMP VIEW v_lemma_work AS SELECT * FROM main.lemma_work;`);
  }
  // lemmes et morphologie latins (LASLA, CC BY-NC-SA) : fichier séparé
  const lp = locate(root, 'data/lasla.sqlite'), bp = GEN && path.join(GEN, 'bailly.sqlite'), has = f => f && require('fs').existsSync(f), at = (f, n) => db.exec(`ATTACH DATABASE '${f.replace(/'/g, "''")}' AS ${n}`);
  if ((HASL = has(lp))) at(lp, 'la');
  if ((HASB = has(bp))) at(bp, 'ba');
  db.exec(`CREATE TEMP VIEW v_lemmas AS SELECT l.id, l.lemma, l.lang, l.lbare, ${HASB ? "CASE WHEN l.fr = '' THEN COALESCE((SELECT g.fr FROM ba.gloss g WHERE g.id = l.id), '') ELSE l.fr END" : 'l.fr'} fr, l.en, l.freq FROM main.lemmas l${HASL ? ' UNION ALL SELECT id, lemma, lang, lbare, fr, en, freq FROM la.lemmas' : ''}`);
  if (HASL) db.exec(`DROP VIEW v_lemma_work; CREATE TEMP VIEW v_lemma_work AS SELECT * FROM main.lemma_work${HASX ? ' UNION ALL SELECT * FROM x.lemma_work' : ''}${HASC ? ' UNION ALL SELECT * FROM c.lemma_work' : ''} UNION ALL SELECT * FROM la.lemma_work`);
  return db;
}
let HASL = false, HASB = false;
// texte latin : on remet sur chaque mot son lemme et son analyse d'après sa forme
const latMemo = new Map(); let latQ = null;
function lat(d, t, lang) {
  if (lang !== 'lat' || !HASL) return t;
  if (!latQ) latQ = d.prepare('SELECT f.l, m.m FROM la.forms f JOIN la.morph m ON m.id = f.m WHERE f.f = ?');
  for (const x of t) {
    if (x[1] || x[2] === 'u') continue;
    const k = bare(x[0]); let r = latMemo.get(k);
    if (r === undefined) { r = latQ.get(k) || null; latMemo.set(k, r); }
    if (r) { x[1] = r.l; x[2] = r.m; }
  }
  return t;
}
// identifiants de passages correspondant à une requête plein texte (base principale + base complémentaire)
const ftsIds = () => HASC ? '(SELECT rowid FROM main.pfts WHERE pfts MATCH ? UNION ALL SELECT rowid FROM x.pfts WHERE pfts MATCH ? UNION ALL SELECT rowid FROM c.pfts WHERE pfts MATCH ?)' : HASX ? '(SELECT rowid FROM main.pfts WHERE pfts MATCH ? UNION ALL SELECT rowid FROM x.pfts WHERE pfts MATCH ?)' : '(SELECT rowid FROM main.pfts WHERE pfts MATCH ?)';
const ftsArgs = m => HASC ? [m, m, m] : HASX ? [m, m] : [m];
const toks = blob => JSON.parse(zlib.inflateSync(Buffer.from(blob)).toString('utf8'));
const bare = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[ςϲ]/g, 'σ').replace(/v/g, 'u').replace(/j/g, 'i').replace(/[^\p{L}\p{N}]/gu, '');
const quote = t => '"' + t.replace(/"/g, '') + '"';
// les traductions de Perseus gardent des restes de balises géographiques : « [25.28,37.4] (Perseus)Delos », « (nation) », « EuropeHellas »
const cleanTr = t => (t || '').replace(/\s*\[-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?\]\s*/g, ' ').replace(/\s*\(Perseus\)[^\s,.;:]*/g, '')
  .replace(/\s*\((?:nation|region|region \(general\)|island|city|river|mountain|people|sea|bay|cape|island group|deme|town)\)/gi, '')
  .replace(/\s+(?:Europe|Asia|Africa)(?=[A-Z][a-z])\w+/g, '').replace(/ {2,}/g, ' ').replace(/ ([,.;:])/g, '$1').replace(/,\./g, '.');

function lemmaIds(d, q, lang) {
  const b = bare(q);
  const rows = d.prepare('SELECT id FROM v_lemmas WHERE lbare = ? AND (? = \'\' OR lang = ?)').all(b, lang || '', lang || '');
  return rows.map(r => r.id);
}
function ftsTerm(d, q, mode, lang, prefix) {
  if (mode === 'lemma') {
    const ids = lemmaIds(d, q, lang);
    if (!ids.length) return null;
    // latin : l'index ne contient que les formes, on cherche donc toutes les formes du lemme
    if (HASL && ids.every(i => i >= 130320)) {
      const fs = d.prepare(`SELECT f FROM la.forms WHERE l IN (${ids.join(',')})`).all().map(r => r.f);
      return fs.length ? { expr: '(' + fs.map(quote).join(' OR ') + ')', col: 'forms', ids, alts: fs.map(quote) } : null;
    }
    return { expr: '(' + ids.map(i => 'l' + i).join(' OR ') + ')', col: 'lemmas', ids };
  }
  const ws = q.trim().split(/\s+/).map(bare).filter(Boolean);
  if (!ws.length) return null;
  const expr = ws.length > 1 ? quote(ws.join(' ')) : (prefix ? quote(ws[0]) + '*' : quote(ws[0]));
  return { expr, col: 'forms', forms: ws };
}

let fdb = null;
function fathersDb(root) {
  if (fdb !== null) return fdb;
  const p = locate(root, 'data/fathers.sqlite');
  if (!require('fs').existsSync(p)) return (fdb = false);
  const { DatabaseSync } = require('node:sqlite');
  return (fdb = new DatabaseSync(p, { readOnly: true }));
}
let ROOT = '';
const ops = {
  fathers() { const f = fathersDb(ROOT); return f ? f.prepare('SELECT * FROM fathers ORDER BY COALESCE(year, 9999), name').all() : []; },
  fworks(d, { father_id }) { const f = fathersDb(ROOT); return f ? f.prepare('SELECT id, title, nparts, size, ai FROM works WHERE father_id = ? ORDER BY id').all(father_id) : []; },
  fpart(d, { work_id, ord = 0 }) {
    const f = fathersDb(ROOT); if (!f) return null;
    const parts = f.prepare('SELECT ord, title FROM parts WHERE work_id = ? ORDER BY ord').all(work_id);
    const p = f.prepare('SELECT html FROM parts WHERE work_id = ? AND ord = ?').get(work_id, ord);
    const w = f.prepare('SELECT w.*, fa.name father, fa.year, fa.wiki FROM works w JOIN fathers fa ON fa.id = w.father_id WHERE w.id = ?').get(work_id);
    return { work: w, parts, ord, html: p ? zlib.inflateSync(Buffer.from(p.html)).toString('utf8') : '' };
  },
  // ----- traduction automatique : listes et textes bruts (sans lemmes)
  untranslated(d, { lang }) {
    const col = lang === 'en' ? 'has_en' : 'has_fr';
    return d.prepare(`SELECT w.id, w.title, w.lang, w.ntok, w.coll, w.start, a.name author, a.id aid FROM v_works w JOIN v_authors a ON a.id = w.author_id WHERE w.${col} = 0 ORDER BY (w.coll = 'councils') DESC, COALESCE(w.start, 9999), w.id`).all();
  },
  plain(d, { id, from = 0, limit = 200 }) {
    const rows = d.prepare('SELECT ord, ref, data FROM v_passages WHERE work_id = ? AND ord >= ? ORDER BY ord LIMIT ?').all(id, from, limit);
    return rows.map(r => { let out = ''; toks(r.data).forEach(t => { const sp = t[2] === 'u' && /^[,.;:·\])»!?]/.test(t[0]) ? '' : ' '; out += (out ? sp : '') + t[0]; }); return { ord: r.ord, ref: r.ref, text: out }; });
  },
  ftodo(d, { start = 0 }) {
    const f = fathersDb(ROOT); if (!f) return [];
    return f.prepare('SELECT w.id, w.title, w.nparts, w.size, fa.name father, fa.year FROM works w JOIN fathers fa ON fa.id = w.father_id ORDER BY COALESCE(fa.year, 9999), w.id').all();
  },
  fparts(d, { work_id }) { const f = fathersDb(ROOT); return f ? f.prepare('SELECT ord, title FROM parts WHERE work_id = ? ORDER BY ord').all(work_id) : []; },
  fsearch(d, { q }) {
    const f = fathersDb(ROOT); if (!f || !q) return [];
    const like = '%' + q + '%';
    return f.prepare('SELECT w.id, w.title, fa.name father, fa.year, w.father_id FROM works w JOIN fathers fa ON fa.id = w.father_id WHERE w.title LIKE ? OR fa.name LIKE ? ORDER BY COALESCE(fa.year, 9999) LIMIT 200').all(like, like);
  },
  stats(d) {
    return d.prepare(`SELECT lang, COUNT(*) works, SUM(ntok) tokens, SUM(has_en) en, SUM(has_fr) fr, COUNT(DISTINCT author_id) authors FROM v_works WHERE coll = '' GROUP BY lang`).all();
  },
  cats(d, { coll = '' }) {
    if (!HASX) return [];
    return d.prepare(`SELECT c.id, c.label, c.icon, c.ord, COUNT(w.id) n FROM x.cats c LEFT JOIN v_works w ON w.cat = c.id AND w.coll = ? GROUP BY c.id ORDER BY c.ord`).all(coll);
  },
  authors(d, { lang, coll = '', cat = '' }) {
    return d.prepare(`SELECT a.id, a.name, a.lang, a.start, a."end", COUNT(w.id) nworks, SUM(w.ntok) ntok, group_concat(DISTINCT w.cat) cats, SUM(w.has_en) n_en, SUM(w.has_fr) n_fr
      FROM v_authors a JOIN v_works w ON w.author_id = a.id WHERE (? = '' OR a.lang = ?) AND w.coll = ? AND (? = '' OR w.cat = ?) GROUP BY a.id ORDER BY a.name`).all(lang || '', lang || '', coll, cat, cat);
  },
  works(d, { author_id, q, lang, coll = '', cat = '' }) {
    if (author_id) return d.prepare(`SELECT w.*, a.name author FROM v_works w JOIN v_authors a ON a.id=w.author_id WHERE author_id=? AND w.coll = ? AND (? = '' OR w.cat = ?) ORDER BY COALESCE(w.start, 0), title`).all(author_id, coll, cat, cat);
    const like = '%' + (q || '') + '%';
    return d.prepare(`SELECT w.*, a.name author FROM v_works w JOIN v_authors a ON a.id=w.author_id
      WHERE (? = '' OR w.lang = ?) AND (w.title LIKE ? OR a.name LIKE ?) ORDER BY a.name, w.title LIMIT 300`).all(lang || '', lang || '', like, like);
  },
  work(d, { id }) {
    const w = d.prepare(`SELECT w.*, a.name author FROM v_works w JOIN v_authors a ON a.id=w.author_id WHERE w.id=?`).get(id);
    // autre version originale disponible (ex. grec et latin ancien pour les conciles)
    if (w && HASX) { try { const r = d.prepare('SELECT lang, COUNT(*) n FROM x.alt WHERE work_id=? GROUP BY lang').get(id); if (r) { w.alt = r.lang; w.alt_n = r.n; } } catch (e) { /* base sans table alt */ } }
    return w;
  },
  toc(d, { id }) {
    const rows = d.prepare('SELECT ord, ref FROM v_passages WHERE work_id=? ORDER BY ord').all(id);
    const out = []; let last = null;
    for (const r of rows) { const top = String(r.ref).split('.')[0]; if (top !== last) { out.push({ top, ord: r.ord }); last = top; } }
    return { parts: out.length > 400 ? out.filter((_, i) => i % Math.ceil(out.length / 400) === 0) : out, total: rows.length };
  },
  passages(d, { id, from = 0, limit = 60, alt = false }) {
    const rows = d.prepare('SELECT id, ord, ref, data, tr_en, tr_fr FROM v_passages WHERE work_id=? AND ord>=? ORDER BY ord LIMIT ?').all(id, from, limit);
    let altBy = null;
    if (alt && HASX && rows.length) {
      try { altBy = {}; d.prepare(`SELECT passage_id, lang, data FROM x.alt WHERE passage_id IN (${rows.map(r => r.id).join(',')})`).all().forEach(a => { altBy[a.passage_id] = a; }); } catch (e) { altBy = null; }
    }
    if (HASX && rows.length) {
      const add = d.prepare(`SELECT passage_id, lang, tr_id FROM x.ptr WHERE passage_id IN (${rows.map(r => r.id).join(',')})`).all();
      const byP = {}; add.forEach(a => { (byP[a.passage_id] = byP[a.passage_id] || {})[a.lang] = a.tr_id; });
      rows.forEach(r => { const a = byP[r.id]; if (a) { if (!r.tr_fr && a.fr) r.tr_fr = a.fr; if (!r.tr_en && a.en) r.tr_en = a.en; } });
    }
    // les passages consécutifs qui partagent la même traduction : on ne la répète pas
    let prevEn = null, prevFr = null;
    if (from > 0) { const pr = d.prepare('SELECT tr_en, tr_fr FROM v_passages WHERE work_id=? AND ord<? ORDER BY ord DESC LIMIT 1').get(id, from); if (pr) { prevEn = pr.tr_en; prevFr = pr.tr_fr; } }
    rows.forEach(r => { r.en_cont = r.tr_en && r.tr_en === prevEn; r.fr_cont = r.tr_fr && r.tr_fr === prevFr; prevEn = r.tr_en; prevFr = r.tr_fr; });
    const trIds = [...new Set(rows.flatMap(r => [r.tr_en, r.tr_fr]).filter(Boolean))];
    const tr = {};
    if (trIds.length) d.prepare(`SELECT id, lang, ref, text FROM v_tr WHERE id IN (${trIds.join(',')})`).all().forEach(t => { t.text = cleanTr(t.text); tr[t.id] = t; });
    const lids = new Set(); const wlang = (d.prepare('SELECT lang FROM v_works WHERE id=?').get(id) || {}).lang;
    const out = rows.map(r => {
      const a = altBy && altBy[r.id];
      const t = lat(d, toks(a ? a.data : r.data), a ? a.lang : wlang); t.forEach(x => x[1] && lids.add(x[1]));
      const o = { id: r.id, ord: r.ord, ref: r.ref, toks: t, en: r.tr_en, fr: r.tr_fr, en_cont: r.en_cont, fr_cont: r.fr_cont };
      if (a) o.lang = a.lang; else if (altBy) o.noalt = true;
      return o;
    });
    return { rows: out, tr, lemmas: ops.lemmas(d, { ids: [...lids] }) };
  },
  trSearch(d, { q, mode = 'phrase', lang = '', limit = 200, offset = 0, coll = '' }) {
    const ws = (q || '').trim().replace(/^["«“]\s*|\s*["»”]$/g, '').split(/\s+/).filter(Boolean);
    if (!ws.length) return { total: 0, rows: [], byWork: [] };
    const where = mode === 'phrase' ? 't.text LIKE ?' : ws.map(() => 't.text LIKE ?').join(' AND ');
    const args = mode === 'phrase' ? ['%' + ws.join(' ') + '%'] : ws.map(w => '%' + w + '%');
    const base = `FROM v_tr t JOIN v_works w ON w.id = t.work_id JOIN v_authors a ON a.id = w.author_id WHERE ${where} AND (? = '' OR t.lang = ?) AND (? = '' OR w.coll = ?)`;
    const byWork = d.prepare(`SELECT w.id wid, w.title, a.name author, a.id aid, w.start, w.lang, w.cat, COUNT(*) n ${base} GROUP BY w.id ORDER BY n DESC`).all(...args, lang, lang, coll, coll);
    const rows = d.prepare(`SELECT t.id, t.work_id wid, t.lang tl, t.ref, t.text, w.title, w.lang, a.name author, a.id aid ${base} ORDER BY COALESCE(w.start, 9999), a.name, t.work_id, t.ord LIMIT ? OFFSET ?`).all(...args, lang, lang, coll, coll, limit, offset);
    rows.forEach(r => { r.text = cleanTr(r.text); });
    return { total: byWork.reduce((s, r) => s + r.n, 0), rows, byWork, words: ws };
  },
  workByUrn(d, { urn }) { const r = d.prepare('SELECT id FROM v_works WHERE urn=?').get(urn); return r ? r.id : 0; },
  findOrd(d, { id, ref }) {
    const r = d.prepare('SELECT ord FROM v_passages WHERE work_id=? AND (ref=? OR ref LIKE ?) ORDER BY ord LIMIT 1').get(id, ref, ref + '.%');
    return r ? r.ord : 0;
  },
  lemmas(d, { ids }) {
    if (!ids || !ids.length) return {};
    const out = {};
    for (let i = 0; i < ids.length; i += 500) {
      const chunk = ids.slice(i, i + 500).map(Number).filter(Number.isFinite);
      d.prepare(`SELECT id, lemma, lang, fr, en, freq FROM v_lemmas WHERE id IN (${chunk.join(',')})`).all().forEach(l => { out[l.id] = l; });
    }
    return out;
  },
  lemmaFind(d, { q, lang }) {
    const b = bare(q);
    if (!b) return [];
    if (/[Ͱ-Ͽἀ-῿]/.test(q) || lang === 'lat' && /^[a-z]+$/i.test(q) && false)
      return d.prepare(`SELECT id, lemma, lang, fr, en, freq FROM v_lemmas WHERE lbare LIKE ? AND (?='' OR lang=?) ORDER BY freq DESC LIMIT 60`).all(b + '%', lang || '', lang || '');
    const like = '%' + q.toLowerCase() + '%';
    return d.prepare(`SELECT id, lemma, lang, fr, en, freq FROM v_lemmas WHERE (lbare LIKE ? OR lower(fr) LIKE ? OR lower(en) LIKE ?) AND (?='' OR lang=?) AND freq > 0
      ORDER BY (lbare = ?) DESC, freq DESC LIMIT 60`).all(b + '%', like, like, lang || '', lang || '', b);
  },
  lemmaUsage(d, { id }) {
    const byWork = d.prepare(`SELECT lw.n, w.id wid, w.title, w.start, w."end", a.name author, a.id aid FROM v_lemma_work lw
      JOIN v_works w ON w.id = lw.work_id JOIN v_authors a ON a.id = w.author_id WHERE lw.lemma_id=? ORDER BY lw.n DESC`).all(id);
    return byWork;
  },
  dict(d, { kind, lemma }) {
    if (kind === 'bailly' && !HASB) return [];
    const rows = kind === 'bailly' ? d.prepare('SELECT head, html FROM ba.dict WHERE kbare=? LIMIT 6').all(bare(lemma)) : d.prepare('SELECT head, html FROM dict WHERE kind=? AND kbare=? LIMIT 6').all(kind, bare(lemma));
    const exact = rows.filter(r => r.head.normalize('NFC') === (lemma || '').normalize('NFC'));
    return (exact.length ? exact : rows).map(r => ({ head: r.head, html: kind === 'bailly' ? JSON.parse(r.html) : [r.html] }));
  },
  search(d, { q, mode = 'form', lang = '', prefix = false, terms, dist = 10, author = 0, work = 0, limit = 300, offset = 0, coll = '' }) {
    let match; const hl = { forms: [], lemmas: [] };
    if (terms && terms.length > 1) {
      const parts = terms.map(t => ftsTerm(d, t.q, t.mode, lang, prefix));
      if (parts.some(p => !p)) return { total: 0, rows: [], byWork: [] };
      // NEAR fonctionne dans une seule colonne : on ne mélange pas formes et lemmes
      const col = parts.every(p => p.col === 'lemmas') ? 'lemmas' : 'forms';
      if (parts.some(p => p.col !== col)) return { error: 'Pour la proximité, utilise que des formes ou que des lemmes.' };
      // NEAR n'accepte que des phrases : une combinaison par lemme possible
      const alts = parts.map(p => p.alts || (p.ids ? p.ids.map(i => 'l' + i) : [p.expr]));
      let combos = [[]];
      for (const a of alts) combos = combos.flatMap(c => a.map(x => c.concat(x))).slice(0, 6000);
      match = `${col}: (${combos.map(c => `NEAR(${c.join(' ')}, ${dist})`).join(' OR ')})`;
      parts.forEach(p => { if (p.ids) hl.lemmas.push(...p.ids); if (p.forms) hl.forms.push(...p.forms); });
    } else {
      const p = ftsTerm(d, q, mode, lang, prefix);
      if (!p) return { total: 0, rows: [], byWork: [] };
      match = `${p.col}: ${p.expr}`;
      if (p.ids) hl.lemmas.push(...p.ids); if (p.forms) hl.forms.push(...p.forms);
    }
    const where = `p.id IN ${ftsIds()} AND (? = '' OR w.lang = ?) AND (? = 0 OR w.author_id = ?) AND (? = 0 OR w.id = ?) AND (? = '' OR w.coll = ?)`;
    const args = [...ftsArgs(match), lang, lang, author, author, work, work, coll, coll];
    const byWork = d.prepare(`SELECT w.id wid, w.title, a.name author, a.id aid, w.start, w.lang, w.cat, COUNT(*) n FROM v_passages p JOIN v_works w ON w.id=p.work_id JOIN v_authors a ON a.id=w.author_id
      WHERE ${where} GROUP BY w.id ORDER BY n DESC`).all(...args);
    const total = byWork.reduce((s, r) => s + r.n, 0);
    const rows = d.prepare(`SELECT p.id, p.ord, p.ref, p.data, p.tr_en, w.id wid, w.title, w.lang, a.name author, a.id aid FROM v_passages p JOIN v_works w ON w.id=p.work_id JOIN v_authors a ON a.id=w.author_id
      WHERE ${where} ORDER BY COALESCE(w.start, 9999), a.name, w.id, p.ord LIMIT ? OFFSET ?`).all(...args, limit, offset)
      .map(r => ({ id: r.id, ord: r.ord, ref: r.ref, wid: r.wid, title: r.title, lang: r.lang, author: r.author, aid: r.aid, toks: lat(d, toks(r.data), r.lang), en: r.tr_en }));
    const trIds = [...new Set(rows.map(r => r.en).filter(Boolean))];
    const tr = {};
    if (trIds.length) d.prepare(`SELECT id, text FROM v_tr WHERE id IN (${trIds.join(',')})`).all().forEach(t => { tr[t.id] = cleanTr(t.text); });
    return { total, rows, byWork, tr, hl };
  },
};
// valeurs venant de la page : bornées, et du bon type
const NUM = { limit: [1, 2000], offset: [0, 1e7], dist: [0, 100], from: [0, 1e9], ord: [0, 1e9], start: [-1e5, 1e5] };
function clean(a) {
  const o = {}; if (!a || typeof a !== 'object') return o;
  for (const [k, v] of Object.entries(a)) {
    if (Object.hasOwn(NUM, k)) { const n = Math.round(Number(v)); if (Number.isFinite(n)) o[k] = Math.min(NUM[k][1], Math.max(NUM[k][0], n)); continue; }
    if (typeof v === 'string') o[k] = v.slice(0, 400);
    else if (k === 'terms' && Array.isArray(v)) o[k] = v.slice(0, 8).map(t => ({ q: String(t && t.q || '').slice(0, 200), mode: String(t && t.mode || 'form') }));
    else if (k === 'ids' && Array.isArray(v)) o[k] = v.slice(0, 50000);
    else if (typeof v === 'number' || typeof v === 'boolean') o[k] = v;
  }
  return o;
}
module.exports = { setGen, setNames, setAuteurs, 
  handle(root, op, args) {
    ROOT = root;
    const d = open(root);
    if (typeof op !== 'string' || !Object.hasOwn(ops, op)) throw new Error('opération inconnue : ' + op);
    return names(ops[op](d, clean(args)));
  }
};
