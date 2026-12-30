// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
// Langue de l'interface. Le français est la langue du code ; les autres langues sont dans lang/<code>/, fabriquées par outils/langues/traduire.mjs.
'use strict';
const fs = require('fs');
const path = require('path');
const LANGS = ['fr', 'en'];
const file = dir => path.join(dir, 'langue.json');
/** choix enregistré, ou null au tout premier lancement */
function saved(dir) { try { const l = JSON.parse(fs.readFileSync(file(dir), 'utf8')).lang; return LANGS.includes(l) ? l : null; } catch (e) { return null; } }
function save(dir, l) { if (!LANGS.includes(l)) return false; fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file(dir), JSON.stringify({ lang: l })); return true; }
/** français pour un système en français, anglais pour tous les autres */
const guess = loc => /^fr\b/i.test(String(loc || '')) ? 'fr' : 'en';
/** version traduite d'un fichier du programme si elle existe, sinon le fichier d'origine */
const pick = (root, lang) => f => { const t = path.join(root, 'lang', lang, f); return lang !== 'fr' && fs.existsSync(t) ? t : path.join(root, f); };
module.exports = { LANGS, saved, save, guess, pick };
