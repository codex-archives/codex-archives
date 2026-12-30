/* Traductions de la bibliothèque déjà enregistrées sur ce PC.
   Lecture seule : le programme n'utilise plus de clé API et ne traduit plus rien lui-même. */
(() => {
const maps = {};
async function getMap(wid, lang) { const k = `${wid}-${lang}`; if (!maps[k]) maps[k] = (window.Store && await window.Store.get('libtr', k)) || {}; return maps[k]; }
window.LibTr = { getMap };
})();
