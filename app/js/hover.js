/* Infobulles de survol : aperçu d'un verset cité (sans cliquer) et morphologie d'un mot (réglage « Morphologie au survol »). */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tip = document.createElement('div'); tip.className = 'hover-tip hidden'; document.body.appendChild(tip);
let timer = null, curEl = null, token = 0;
function place(el) {
  const r = el.getBoundingClientRect(); tip.classList.remove('hidden');
  const w = tip.offsetWidth, h = tip.offsetHeight;
  let x = Math.min(Math.max(8, r.left), innerWidth - w - 8), y = r.bottom + 8; if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 8);
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
const hide = () => { clearTimeout(timer); token++; curEl = null; tip.classList.add('hidden'); };
async function verseTip(el) {
  const ref = el.dataset.ref; if (!ref) return null; const p = ref.split('.'); const TA = window.TA;
  if (/^\d/.test(p[0])) {
    const [b, c, v] = p.map(Number); const t = await TA.verseText(b, c, v); if (!t) return null;
    return `<b>${esc(TA.refLabel(b, c, v))}</b> <span class="muted">${esc(TA.TRANSLATIONS.find(x => x[0] === TA.S.trc)?.[1] || '')}</span><p>${esc(t)}</p>`;
  }
  const t = await TA.otText(ref); if (!t) return null;
  return `<b>${esc((TA.OT_FR[p[0]] || p[0]) + ' ' + p[1] + ':' + p[2])}</b> <span class="muted">${esc(await TA.otLabel())}</span><p>${esc(t)}</p>`;
}
async function wordTip(el) {
  const TA = window.TA, info = await TA.wordInfo(el.dataset.v, el.dataset.i); if (!info) return null;
  const { w, gloss, morph, pron } = info;
  return `<div class="ht-g ${w.lat ? 'latin' : 'greek'}">${esc(w.g)}</div><div class="ht-l">${esc(w.lemma)}${pron ? ' · ' + esc(pron) : ''}</div>${gloss ? `<div class="ht-s">${esc(gloss)}</div>` : ''}<div class="ht-m">${esc(morph || '')}</div>`;
}
document.addEventListener('mouseover', e => {
  const t = e.target; if (!(t instanceof Element) || tip.contains(t)) return;
  let el = t.closest('a[data-ref], .ref-chip[data-ref], .xref-list a[data-ref], .tl-item[data-ref]'); let kind = 'verse';
  if (!el) { const sg = t.closest('#reader .nsg'); if (sg) { el = sg; kind = 'nsign'; } }
  if (!el && Prefs.get('morphHover', true)) {
    const w = t.closest('#reader .w'); if (w && !w.closest('.ib') && !document.querySelector('#reader.mode-inter')) { el = w; kind = 'word'; }
    else { const lw = t.closest('#lib-reader .lw, #results .lw'); if (lw && lw.dataset.w != null) { el = lw; kind = 'word'; } }
  }
  if (!el) { if (curEl && !curEl.contains(t)) hide(); return; }
  if (el === curEl) return; hide(); curEl = el; const my = ++token;
  timer = setTimeout(async () => {
    const html = kind === 'verse' ? await verseTip(el) : el.closest('#lib-reader, #results') ? (window.libWordTip && window.libWordTip(el)) : await wordTip(el);
    if (my !== token || !html) return; tip.className = 'hover-tip ' + kind; tip.innerHTML = html; place(el);
  }, kind === 'verse' ? 260 : 150);
});
document.addEventListener('mouseout', e => { if (curEl && !curEl.contains(e.relatedTarget)) hide(); });
document.addEventListener('scroll', hide, true); document.addEventListener('mousedown', hide, true);
})();

// boutons A− / A+ de la barre de lecture : taille de la traduction
(() => {
  const step = d => window.Themes && window.Themes.bumpText(d);
  const m = document.getElementById('tr-minus'), p = document.getElementById('tr-plus');
  if (m) m.onclick = () => step(-.1); if (p) p.onclick = () => step(.1);
})();
