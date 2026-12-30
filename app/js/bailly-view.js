// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
/* Mise en page des articles du Bailly 2020 (© G. Gréco, A. Charbonnet, M. De Wilde, B. Maréchal, CC BY-NC-ND 4.0).
   Le texte n'est jamais changé : on habille seulement, à l'affichage, ce que contient le fichier d'origine. */
'use strict';
(() => {
const ROMAN = /^X{0,3}(?:IX|IV|V?I{1,3}|V)$|^X{1,3}$/;
const GR = /[\u0370-\u03ff\u1f00-\u1fff]/, GRUN = /([\u0370-\u03ff\u1f00-\u1fff][\u0370-\u03ff\u1f00-\u1fff\u0300-\u036f'’ʹ]*(?:[ ,]+[\u0370-\u03ff\u1f00-\u1fff][\u0370-\u03ff\u1f00-\u1fff\u0300-\u036f'’ʹ]*)*)/g;
const REF = /((?:[A-ZÉÈÎ]\.[ \u00a0])?[A-ZÉÈÊÎÔ][A-ZÉÈÊÎÔ]+\.)/g;
const mk = (t, c) => { const e = document.createElement(t); if (c) e.className = c; return e; };

/** coupe une suite de nœuds aux <br>, même quand le <br> est à l'intérieur d'un <b> */
function lines(nodes) {
  let out = [[]];
  for (const n of nodes) {
    if (n.nodeName === 'BR') { out.push([]); continue; }
    if (n.nodeType === 1 && n.querySelector('br')) {
      lines([...n.childNodes]).forEach((l, i) => { if (i) out.push([]); if (l.length) { const c = n.cloneNode(false); c.append(...l); out[out.length - 1].push(c); } });
    } else out[out.length - 1].push(n);
  }
  return out;
}
/** numéro de sens en tête de ligne (A, I, 1…) : retiré du premier texte et rendu à part */
function label(line) {
  const f = line[0]; if (!f || f.nodeName !== 'B') return null;
  const w = document.createTreeWalker(f, NodeFilter.SHOW_TEXT); let t = w.nextNode(); while (t && !t.data.trim()) t = w.nextNode(); if (!t) return null;
  const m = t.data.match(/^[\s\u00a0]*([A-H]|[IVX]+|\d{1,2})(?=$|[\s\u00a0])/); if (!m) return null;
  const s = m[1], lv = /^\d/.test(s) ? 2 : ROMAN.test(s) ? 1 : /^[A-H]$/.test(s) ? 0 : -1; if (lv < 0) return null;
  t.data = t.data.slice(m[0].length); return { s, lv };
}
/** habille les textes : grec, auteurs cités, références chiffrées */
function dress(root) {
  root.querySelectorAll('font').forEach(f => { const s = mk('span', /brown/i.test(f.getAttribute('color') || '') ? 'bl-q' : 'bl-f'); s.append(...f.childNodes); f.replaceWith(s); });
  root.querySelectorAll('[style]').forEach(e => e.removeAttribute('style'));
  root.querySelectorAll('i').forEach(i => { if (/\d/.test(i.textContent) && !GR.test(i.textContent)) i.className = 'bl-r'; });
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const ts = []; while (w.nextNode()) ts.push(w.currentNode);
  for (const t of ts) {
    const s = t.data; if (!GR.test(s) && !REF.test(s)) { REF.lastIndex = 0; continue; } REF.lastIndex = 0;
    const fr = document.createDocumentFragment();
    s.split(GRUN).forEach((p, i) => {
      if (i % 2) { const g = mk('span', 'bl-g'); g.textContent = p; fr.append(g); return; }
      p.split(REF).forEach((q, j) => { if (!q) return; if (j % 2) { const r = mk('span', 'bl-a'); r.textContent = q; fr.append(r); } else fr.append(q); });
    });
    t.replaceWith(fr);
  }
}
/** le sens lui-même : le français placé avant la première citation (grec, auteur ou référence) */
function sense(box) {
  const s = mk('span', 'bl-s'), rest = mk('span', 'bl-rest'); let into = s, seen = false;
  for (const n of [...box.childNodes]) {
    if (into === s && n.nodeType === 1 && (/bl-[gar]\b/.test(n.className) || n.querySelector('.bl-g,.bl-r,.bl-a'))) into = rest;
    if (into === s && n.nodeType === 3 && n.data.includes(' ;') && n.data.indexOf(' ;') < n.data.length - 3) { const k = n.data.indexOf(' ;') + 2; s.append(n.data.slice(0, k)); rest.append(n.data.slice(k)); n.remove(); into = rest; seen = true; continue; }
    if (into === s && n.nodeType === 3 && /[a-zà-ÿ]{2}/.test(n.data)) seen = true;
    into.append(n);
  }
  if (!seen) { const a = mk('span', 'bl-rest bl-clamp'); a.append(...s.childNodes, ...rest.childNodes); box.append(a); return; }
  box.append(s); if (rest.childNodes.length) box.append(rest);
}
function article(head, html) {
  const tpl = document.createElement('template'); tpl.innerHTML = html;
  const art = mk('article', 'dict bailly bl'); const top = mk('div', 'bl-top'); const h = mk('span', 'hw'); h.textContent = head; top.append(h); art.append(top);
  const body = mk('div', 'bl-body'); const main = [], tail = [];
  for (const n of [...tpl.content.childNodes]) (n.nodeName === 'P' || tail.length ? tail : main).push(n);
  let nsens = 0;
  lines(main).forEach((l, i) => {
    if (!l.some(n => n.textContent.trim())) return;
    const lb = label(l); const box = mk('div', 'bl-l'); const t = mk('div', 'bl-t'); t.append(...l);
    const len = t.textContent.trim().length;
    if (i === 0 && !lb && len < 90) { const g = mk('span', 'bl-gram'); g.append(...t.childNodes); dress(g); top.append(g); return; }
    dress(t);
    if (lb) { nsens++; box.classList.add('n' + lb.lv); const n = mk('span', 'bl-n'); n.textContent = lb.s; box.append(n); sense(t); }
    box.append(t); body.append(box);
  });
  art.append(body);
  let grp = null;
  for (const n of tail) {
    const p = mk('div', 'bl-note'); if (n.nodeName !== 'P') { if (!n.textContent.trim()) continue; if (grp) { grp.append(n); continue; } p.append(n); } else { const blue = /blue/.test(n.getAttribute('style') || ''); p.classList.add(blue ? 'et' : 'fo'); p.append(...n.childNodes); }
    dress(p); art.append(p); grp = p;
  }
  // article long : on montre d'abord le plan des sens, un bouton ouvre tout
  if (nsens >= 4 && art.textContent.length > 1400) { art.classList.add('bl-short'); const b = mk('button', 'bl-more ghost'); b.type = 'button'; b.textContent = 'Voir les exemples et les références'; body.after(b); }
  return art.outerHTML;
}
document.addEventListener('click', e => { const b = e.target.closest('.bl-more'); if (!b) return; const s = b.closest('.bl').classList.toggle('bl-short'); b.textContent = s ? 'Voir les exemples et les références' : 'Montrer seulement les sens'; });
window.BaillyView = (head, htmls) => htmls.map(h => { try { return article(head, h); } catch (e) { return `<div class="dict bailly"><div class="hw"></div>${h}</div>`; } }).join('') + '<p class="bl-src">Bailly 2020, © G. Gréco, A. Charbonnet, M. De Wilde, B. Maréchal. CC BY-NC-ND 4.0</p>';
})();
