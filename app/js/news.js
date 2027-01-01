/* Actualités bible et archéologie (flux RSS, modifiables). */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DEF_FEEDS = [
  ['Bible Archaeology Report', 'https://biblearchaeologyreport.com/feed/'],
  ['Biblical Archaeology Society', 'https://www.biblicalarchaeology.org/feed/'],
  ['Archaeology Magazine', 'https://www.archaeology.org/feed'],
  ['Times of Israel — Archéologie', 'https://www.thetimesofisrael.com/topic/archaeology/feed/'],
  ['Archéologie biblique (FR) — Google Actualités', 'https://news.google.com/rss/search?q=arch%C3%A9ologie+biblique&hl=fr&gl=FR&ceid=FR:fr'],
  ['Bible et archéologie (EN) — Google News', 'https://news.google.com/rss/search?q=biblical+archaeology&hl=en&gl=US&ceid=US:en'],
];
const get = () => { try { const f = JSON.parse(localStorage.getItem('ta-feeds')).filter(x => Array.isArray(x) && typeof x[0] === 'string' && /^https:\/\//.test(x[1])).slice(0, 60).map(x => [x[0].slice(0, 120), String(x[1]).slice(0, 2000)]); return f.length ? f : DEF_FEEDS; } catch (e) { return DEF_FEEDS; } };
const put = f => { try { localStorage.setItem('ta-feeds', JSON.stringify(f)); } catch (e) { /* rien */ } };
const strip = h => window.htmlText(h).replace(/\s+/g, ' ').trim();
const N = { items: [], errs: [], q: '', src: '', loaded: 0 };
function thumb(i) {
  const m = i.getElementsByTagNameNS('*', 'content')[0] || i.getElementsByTagNameNS('*', 'thumbnail')[0]; if (m && /^https:/.test(m.getAttribute('url') || '')) return m.getAttribute('url');
  const en = i.querySelector('enclosure[type^="image"]'); if (en && /^https:/.test(en.getAttribute('url') || '')) return en.getAttribute('url');
  const enc = i.getElementsByTagNameNS('*', 'encoded')[0]; const html = (enc && enc.textContent) || i.querySelector('description, summary, content')?.textContent || '';
  const g = /<img[^>]+src=["'](https:[^"'()\\\s]+)["']/i.exec(html); return g ? g[1] : '';
}
async function load(url) {
  const H = window.appHost; if (!H || !H.net) throw new Error('Disponible uniquement dans le programme installé.');
  const r = await H.net(url); if (r.error) throw new Error(r.error); if (!r.ok) throw new Error('HTTP ' + r.status);
  const x = new DOMParser().parseFromString(r.text, 'text/xml'); if (x.querySelector('parsererror')) throw new Error('Flux illisible');
  return [...x.querySelectorAll('item, entry')].slice(0, 30).map(i => {
    const t = i.querySelector('title')?.textContent || '', l = i.querySelector('link'); const link = l ? (l.getAttribute('href') || l.textContent) : '';
    const dt = i.querySelector('pubDate, updated, published')?.textContent || ''; const ds = strip(i.querySelector('description, summary')?.textContent || '');
    return { title: strip(t), link: link.trim(), date: dt ? new Date(dt) : null, desc: ds.slice(0, 320), img: window.cssUrl(thumb(i)) };
  }).filter(a => a.title && /^https?:/.test(a.link));
}
const when = d => { if (!d || isNaN(d)) return ''; const days = Math.floor((Date.now() - d) / 864e5); return days < 1 ? 'Aujourd’hui' : days === 1 ? 'Hier' : days < 7 ? `Il y a ${days} jours` : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); };
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function paint() {
  const q = norm(N.q).split(/\s+/).filter(Boolean);
  const list = N.items.filter(a => (!N.src || a.src === N.src) && q.every(w => norm(a.title + ' ' + a.desc + ' ' + a.src).includes(w)));
  const card = (a, big) => `<a class="nw-card${big ? ' big' : ''}" href="${esc(a.link)}" target="_blank" rel="noopener">${a.img ? `<span class="nw-img" style="background-image:url('${window.cssUrl(a.img)}')"></span>` : `<span class="nw-img none">${esc(a.src.slice(0, 1))}</span>`}<span class="nw-body"><span class="nw-meta"><b>${esc(a.src)}</b>${when(a.date) ? ' · ' + when(a.date) : ''}</span><span class="nw-t">${esc(a.title)}</span>${a.desc ? `<span class="nw-d">${esc(a.desc)}</span>` : ''}</span></a>`;
  $('#nw-count').textContent = list.length ? `${list.length} article${list.length > 1 ? 's' : ''}` : '';
  $('#nw-list').innerHTML = list.length ? `<div class="nw-hero">${list.slice(0, 2).map(a => card(a, true)).join('')}</div><div class="nw-grid">${list.slice(2).map(a => card(a)).join('')}</div>` : `<p class="muted nw-empty">${N.loaded ? 'Aucun article ne correspond.' : 'Chargement…'}</p>`;
}
async function render(force) {
  const box = $('#news-app'); if (!box) return; const feeds = get();
  box.innerHTML = `<div class="nw-top"><div><h2>Actualités</h2><p class="muted">Bible, archéologie et monde antique, depuis des sources que tu choisis.</p></div><div class="nw-tools"><label class="nw-search">${icon('search', 16)}<input id="nw-q" placeholder="Chercher dans les articles…" value="${esc(N.q)}"></label><button class="ghost" id="nw-refresh">${icon('refresh-cw', 15)} Actualiser</button><button class="ghost" id="nw-edit">Sources</button></div></div>
    <div class="nw-chips" id="nw-chips"></div><div class="nw-sub"><span id="nw-count" class="muted"></span></div><div id="nw-list">${window.Loader.html('Chargement des actualités')}</div><div id="nw-ed" class="nw-ed hidden"></div>`;
  $('#nw-q').oninput = e => { N.q = e.target.value; paint(); };
  $('#nw-refresh').onclick = () => render(true);
  $('#nw-edit').onclick = () => { const ed = $('#nw-ed'); ed.classList.toggle('hidden'); ed.innerHTML = `<p class="muted">Une source par ligne : <code>Nom | adresse du flux RSS (https)</code></p><textarea id="nw-ta" rows="7">${esc(get().map(f => f.join(' | ')).join('\n'))}</textarea><div class="row"><button id="nw-save">Enregistrer</button><button class="ghost" id="nw-reset">Sources d’origine</button></div>`;
    $('#nw-save').onclick = () => { put($('#nw-ta').value.split('\n').map(l => l.split('|').map(x => x.trim())).filter(a => a.length === 2 && /^https:/.test(a[1]))); N.loaded = 0; render(true); };
    $('#nw-reset').onclick = () => { put(DEF_FEEDS); N.loaded = 0; render(true); }; };
  if (N.loaded && !force && Date.now() - N.loaded < 600000) { chips(); paint(); return; }
  N.items = []; N.errs = []; N.loaded = 0; paint();
  const res = await Promise.allSettled(feeds.map(async ([name, url]) => (await load(url)).map(a => Object.assign(a, { src: name }))));
  const seen = new Set();
  N.items = res.flatMap(r => r.status === 'fulfilled' ? r.value : []).sort((a, b) => (b.date || 0) - (a.date || 0)).filter(a => !seen.has(a.title) && seen.add(a.title));
  N.errs = res.map((r, i) => r.status === 'rejected' ? `${feeds[i][0]} : ${r.reason.message}` : null).filter(Boolean); N.loaded = Date.now();
  chips(); paint();
  if (N.errs.length) $('#nw-list').insertAdjacentHTML('beforeend', `<details class="nw-err"><summary>${N.errs.length} source(s) injoignable(s)</summary>${N.errs.map(e => `<div>${esc(e)}</div>`).join('')}</details>`);
}
function chips() {
  const srcs = [...new Set(N.items.map(a => a.src))]; const c = $('#nw-chips'); if (!c) return;
  c.innerHTML = [['', 'Tout']].concat(srcs.map(s => [s, s])).map(([v, l]) => `<button class="nw-chip${N.src === v ? ' on' : ''}" data-s="${esc(v)}">${esc(l)}</button>`).join('');
  c.onclick = e => { const b = e.target.closest('.nw-chip'); if (!b) return; N.src = b.dataset.s; chips(); paint(); };
}
document.addEventListener('view', e => { if (e.detail === 'news') render(); });
})();

// ---- visionneuse de manuscrits intégrée (le programme installé pose une vue web sur l'emplacement réservé ; hors programme, lien externe)
(() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const H = window.appHost; let panel = null, ro = null, tick = null, snapOn = false;
  const zoom = () => { try { return Prefs.get('fontScale', 1) || 1; } catch (e) { return 1; } };
  function bounds() { const r = panel.querySelector('.mv-slot').getBoundingClientRect(), z = zoom(); return { x: r.left * z, y: r.top * z, width: r.width * z, height: r.height * z }; }
  function close() { snapOn = false; if (panel) { panel.remove(); panel = null; } if (ro) ro.disconnect(); window.removeEventListener('resize', sync); if (H && H.viewer) H.viewer('close'); }
  function sync() { if (panel && H) H.viewer('bounds', { bounds: bounds() }); }
  window.MsViewer = {
    async open(url, host) {
      if (!H || !H.viewer) return window.open(url, '_blank'); close();
      panel = document.createElement('div'); panel.className = 'mv-panel';
      panel.innerHTML = `<div class="mv-bar"><b>${esc((host && host.titre) || 'Manuscrit — NTVMR (Münster)')}</b><span class="muted" id="mv-info">Connexion Internet requise</span><button class="ghost" id="mv-prev" title="Page précédente">‹ Page</button><button class="ghost" id="mv-next" title="Page suivante">Page ›</button><button class="ghost" id="mv-ext">Ouvrir dans le navigateur ↗</button><button id="mv-close">Fermer</button></div><div class="mv-slot"></div>`;
      document.querySelector('.view.on').appendChild(panel); if (host && host.titre) panel.querySelectorAll('#mv-prev, #mv-next').forEach(b => b.remove());
      panel.querySelector('#mv-close').onclick = close;
      const go = async d => { const r = await H.viewer('page', { dir: d }); const inf = panel && panel.querySelector('#mv-info'); if (inf && r) inf.textContent = `Page ${r.i} / ${r.n}`; };
      if (!(host && host.titre)) { panel.querySelector('#mv-prev').onclick = () => go(-1); panel.querySelector('#mv-next').onclick = () => go(1); } panel.querySelector('#mv-ext').onclick = () => window.open(url, '_blank');
      await new Promise(r => requestAnimationFrame(r));
      if (window.Loader) window.Loader.show(panel.querySelector('.mv-slot'), 'Chargement du manuscrit');
      const res = await H.viewer('open', { url, bounds: bounds() }); if (res && res.error) { panel.querySelector('.mv-slot').textContent = res.error; return; }
      ro = new ResizeObserver(sync); ro.observe(panel.querySelector('.mv-slot')); window.addEventListener('resize', sync);
    }, close,
  };
  document.addEventListener('view', e => { if (!['mss', 'mu-mss'].includes(e.detail)) close(); });
  // stylo / dessin : la vue native du manuscrit passe toujours par-dessus l’interface → on la remplace par une photo de la page tant que le dessin est actif

  document.addEventListener('ink-active', async e => {
    if (!panel || !H || !H.viewer) return;
    const slot = panel.querySelector('.mv-slot');
    if (e.detail && !snapOn) {
      snapOn = true; const url = await H.viewer('snap');
      if (!panel || !snapOn) return;
      if (url) { const im = document.createElement('img'); im.className = 'mv-snap'; im.src = url; slot.appendChild(im); }
    } else if (!e.detail && snapOn) {
      snapOn = false; const im = panel.querySelector('.mv-snap'); if (im) im.remove(); await H.viewer('show');
    }
  });
  // l’état est suivi pour signaler les images que l’institution détentrice ne laisse pas afficher
  setInterval(async () => {
    if (!panel || !H || !H.viewer || snapOn) return;
    const st = await H.viewer('status').catch(() => null); const inf = panel && panel.querySelector('#mv-info');
    if (!st || !inf) return;
    if (st.restricted) { inf.textContent = 'Image non affichable : l’institution détentrice en restreint l’accès (demande d’accès : expertaccess@uni-muenster.de). Essaie « Page › » ou un autre manuscrit.'; inf.classList.add('mv-warn'); }
    else if (inf.classList.contains('mv-warn')) { inf.classList.remove('mv-warn'); inf.textContent = ''; }
  }, 2500);
})();
