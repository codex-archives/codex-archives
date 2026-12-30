// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
/* Nettoyage de tout texte HTML venu de l'extérieur (documents importés, notes collées, flux).
   safeHtml  : document importé. Rien d'actif, aucun appel vers Internet, aucune mise en page qui sort de son cadre.
   safeNote  : note personnelle. Même chose, mais les classes de l'éditeur et les images collées sont gardées. */
'use strict';
(() => {
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** texte brut d’un fragment HTML : DOMParser n’exécute rien et ne charge aucune image (contrairement à innerHTML sur un div) */
window.htmlText = html => { const d = new DOMParser().parseFromString(String(html || ''), 'text/html'); return d.body ? d.body.textContent || '' : ''; };
const NO_TAG = ['style', 'form', 'input', 'button', 'textarea', 'select', 'option', 'iframe', 'frame', 'frameset', 'object', 'embed', 'link', 'meta', 'base', 'script', 'template', 'math', 'video', 'audio', 'source', 'track', 'picture', 'dialog', 'marquee', 'canvas', 'map', 'area', 'use', 'foreignobject', 'animate', 'set', 'feimage'];
const NO_ATTR = ['srcset', 'ping', 'formaction', 'action', 'xlink:href', 'background', 'poster', 'usemap', 'contenteditable', 'tabindex', 'accesskey', 'autofocus', 'popover', 'popovertarget', 'download', 'slot', 'is'];
const URI = /^(?:https?:|mailto:|blob:|data:image\/(?:png|jpe?g|gif|webp|bmp|avif);|#)/i;
// seules les propriétés de texte sont gardées : pas de position, pas d'adresse, pas de taille qui déborde
const CSS_OK = /^(?:color|background-color|text-(?:align(?:-last)?|decoration(?:-(?:line|style|color))?|indent|transform)|font(?:-(?:family|size|style|weight|variant(?:-[a-z-]+)?|stretch))?|line-height|letter-spacing|vertical-align|white-space(?:-collapse)?|list-style-type|direction|border(?:-(?:top|right|bottom|left))?(?:-(?:width|style|color))?|border-collapse|text-wrap(?:-mode)?)$/;
// seuls styles du programme permis dans une note : sans cette liste, un texte collé pourrait imiter une fenêtre
const NOTE_CLASS = new Set(['ed-verse', 'vref', 'ed-table', 'ed-img']);
const probe = document.createElement('i');
function style(v) {
  probe.removeAttribute('style'); probe.style.cssText = String(v).slice(0, 4000); const out = [];
  for (const p of probe.style) { const x = probe.style.getPropertyValue(p); if (CSS_OK.test(p) && !/url|image|\(\s*["']|\\|expression|var\(|attr\(/i.test(x)) out.push(`${p}: ${x}`); }
  return out.join('; ');
}
function make(note) {
  if (!window.DOMPurify) return null;
  const P = window.DOMPurify(window);
  P.addHook('uponSanitizeAttribute', (n, d) => {
    const a = d.attrName, t = n.nodeName.toLowerCase();
    if (a === 'style') { d.attrValue = style(d.attrValue); if (!d.attrValue) d.keepAttr = false; return; }
    if (note && (a === 'id' || a === 'name')) { d.keepAttr = false; return; }                                     // une note ne porte aucun identifiant du programme
    if (a === 'id' || a === 'name') { d.attrValue = d.attrValue.replace(/^(?:user-content-)+/, ''); return; }     // jamais préfixé deux fois
    if (a === 'class') { d.attrValue = note ? d.attrValue.split(/\s+/).filter(c => NOTE_CLASS.has(c)).join(' ') : ''; if (!d.attrValue) d.keepAttr = false; return; }
    if (a.startsWith('data-') && !(note && a === 'data-ref' && /^[\w.]{1,30}$/.test(d.attrValue))) { d.keepAttr = false; return; }
    if (a === 'src' || a === 'href') {
      const v = d.attrValue.trim(), own = /^(?:blob:|data:image\/)/i.test(v);
      if (!URI.test(v)) { d.keepAttr = false; return; }
      if (t === 'a') { if (own) d.keepAttr = false; } else if (!own && !(note && t === 'img' && /^https:/i.test(v))) d.keepAttr = false;
      return;
    }
    if (/url\s*\(\s*(?!["']?#)/i.test(d.attrValue)) d.keepAttr = false;
  });
  P.addHook('afterSanitizeAttributes', n => {
    const t = n.nodeName.toLowerCase();
    if (t === 'img' && !n.getAttribute('src')) { const s = n.ownerDocument.createElement('i'); s.textContent = n.getAttribute('alt') ? `[image : ${n.getAttribute('alt')}]` : '[image non chargée]'; n.replaceWith(s); return; }
    if (t === 'a' && /^https?:/i.test(n.getAttribute('href') || '')) { n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener noreferrer'); if (!note) try { n.setAttribute('title', 'Ouvre ' + new URL(n.getAttribute('href')).hostname + ' dans ton navigateur'); } catch (e) { n.removeAttribute('href'); } }
  });
  return P;
}
// DOMPurify applique cette règle à presque tous les attributs ; les adresses (src, href) sont contrôlées plus strictement au-dessus
const OPT = { FORBID_TAGS: NO_TAG, FORBID_ATTR: NO_ATTR, ALLOW_UNKNOWN_PROTOCOLS: false, ALLOW_ARIA_ATTR: false, ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|blob):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i, ADD_ATTR: ['target'] };
let doc = null, nte = null;
window.safeHtml = html => { doc = doc || make(false); return doc ? doc.sanitize(String(html || ''), Object.assign({}, OPT, { SANITIZE_NAMED_PROPS: true })) : esc(window.htmlText(html)); };
window.safeNote = html => { nte = nte || make(true); return nte ? nte.sanitize(String(html || ''), OPT) : esc(window.htmlText(html)); };
/** adresse d'image https prête à être placée dans un style, sans rien qui puisse en sortir */
window.cssUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' && !x.username ? x.href.replace(/["'()\\\s<>;]/g, c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')) : ''; } catch (e) { return ''; } };
/** archives (Word, EPUB) : on vérifie la taille annoncée avant de décompresser */
window.checkZip = zip => { let n = 0, s = 0; zip.forEach((p, f) => { n++; s += (f._data && f._data.uncompressedSize) || 0; }); if (n > 20000 || s > 300 * 1048576) throw new Error('fichier refusé : une fois décompressé, il serait beaucoup trop gros'); return zip; };
})();
