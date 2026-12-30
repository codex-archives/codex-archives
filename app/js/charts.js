/* Petits graphiques SVG sans bibliothèque externe : barres, barres horizontales, carte de chaleur, anneau, courbe */
'use strict';
(() => {
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PAL = ['#9a5b1e', '#39678a', '#4d7a55', '#6a5a8e', '#a98a2a', '#7a3b1d', '#3f8f8a', '#a14d6b', '#5d6b2f', '#7a7a7a'];
const fmt = n => (Math.round(n * 10) / 10).toLocaleString('fr-FR');

/** barres verticales : items [{label, value, key, title}] */
function bars(items, { height = 220, unit = '', onClick } = {}) {
  const W = Math.max(420, items.length * 26), H = height, pad = { l: 36, r: 8, t: 12, b: 70 };
  const max = Math.max(1e-9, ...items.map(i => i.value));
  const bw = (W - pad.l - pad.r) / Math.max(1, items.length);
  const ticks = niceTicks(max);
  let g = ticks.map(t => { const y = pad.t + (H - pad.t - pad.b) * (1 - t / ticks[ticks.length - 1]); return `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y}" y2="${y}" class="ch-grid"/><text x="${pad.l - 5}" y="${y + 3}" class="ch-ax" text-anchor="end">${fmt(t)}</text>`; }).join('');
  const top = ticks[ticks.length - 1];
  items.forEach((it, i) => {
    const h = (H - pad.t - pad.b) * it.value / top, x = pad.l + i * bw, y = H - pad.b - h;
    g += `<g class="ch-bar${onClick ? ' click' : ''}" data-key="${esc(it.key ?? i)}"><title>${esc(it.title || it.label)} : ${fmt(it.value)}${unit}</title>
      <rect x="${x + bw * .15}" y="${y}" width="${bw * .7}" height="${Math.max(0, h)}" rx="2" fill="${it.color || PAL[0]}"/>
      <text x="${x + bw / 2}" y="${H - pad.b + 8}" class="ch-lbl" transform="rotate(55 ${x + bw / 2} ${H - pad.b + 8})">${esc(it.label)}</text></g>`;
  });
  return wrap(`<svg viewBox="0 0 ${W} ${H}" class="chart" style="min-width:${Math.min(W, 900)}px">${g}</svg>`, onClick);
}
/** barres horizontales */
function hbars(items, { unit = '', onClick, max: mx } = {}) {
  const max = mx || Math.max(1e-9, ...items.map(i => i.value));
  return `<div class="ch-hbars">${items.map((it, i) => `<button class="ch-hrow${onClick ? ' click' : ''}" data-key="${esc(it.key ?? i)}" title="${esc(it.title || it.label)}">
    <span class="ch-hl">${esc(it.label)}</span><span class="ch-ht"><i style="width:${(it.value / max * 100).toFixed(1)}%;background:${it.color || PAL[0]}"></i></span><b>${fmt(it.value)}${unit}</b></button>`).join('')}</div>`;
}
/** carte de chaleur : rows [{label, key, cells:[{label, value, key}]}] */
function heat(rows, { onClick, unit = '' } = {}) {
  const max = Math.max(1e-9, ...rows.flatMap(r => r.cells.map(c => c.value)));
  const maxCols = Math.max(...rows.map(r => r.cells.length));
  const cs = 13, gap = 2, lw = 110, W = lw + maxCols * (cs + gap) + 10, H = rows.length * (cs + gap) + 24;
  let g = '';
  rows.forEach((r, ri) => {
    const y = 18 + ri * (cs + gap);
    g += `<text x="${lw - 6}" y="${y + cs - 3}" class="ch-ax" text-anchor="end">${esc(r.label)}</text>`;
    r.cells.forEach((c, ci) => {
      const x = lw + ci * (cs + gap), a = c.value ? .18 + .82 * Math.sqrt(c.value / max) : 0;
      g += `<rect x="${x}" y="${y}" width="${cs}" height="${cs}" rx="2" class="ch-cell${c.value && onClick ? ' click' : ''}" data-key="${esc(c.key)}" style="fill:${c.value ? `rgba(154,91,30,${a.toFixed(2)})` : 'var(--paper2)'}"><title>${esc(r.label)} ${esc(c.label)} : ${fmt(c.value)}${unit}</title></rect>`;
    });
  });
  for (let c = 0; c < maxCols; c += 5) g += `<text x="${lw + c * (cs + gap) + cs / 2}" y="12" class="ch-ax" text-anchor="middle">${c + 1}</text>`;
  return wrap(`<svg viewBox="0 0 ${W} ${H}" class="chart" style="min-width:${Math.min(W, 1000)}px">${g}</svg>`, onClick);
}
/** anneau : items [{label, value, color}] */
function donut(items, { size = 210, center = '', onClick } = {}) {
  const tot = items.reduce((a, i) => a + i.value, 0) || 1, R = size / 2 - 6, r = R * .58, cx = size / 2, cy = size / 2;
  let a0 = -Math.PI / 2, g = '';
  items.forEach((it, i) => {
    const a1 = a0 + 2 * Math.PI * it.value / tot, large = a1 - a0 > Math.PI ? 1 : 0, col = it.color || PAL[i % PAL.length];
    const p = (rad, a) => `${cx + rad * Math.cos(a)},${cy + rad * Math.sin(a)}`;
    const d = items.length === 1 ? `M${cx - R},${cy}A${R},${R} 0 1 1 ${cx + R},${cy}A${R},${R} 0 1 1 ${cx - R},${cy}M${cx - r},${cy}A${r},${r} 0 1 0 ${cx + r},${cy}A${r},${r} 0 1 0 ${cx - r},${cy}Z`
      : `M${p(R, a0)}A${R},${R} 0 ${large} 1 ${p(R, a1)}L${p(r, a1)}A${r},${r} 0 ${large} 0 ${p(r, a0)}Z`;
    g += `<path d="${d}" fill="${col}" class="ch-seg${onClick ? ' click' : ''}" data-key="${esc(it.key ?? i)}"><title>${esc(it.label)} : ${fmt(it.value)} (${fmt(it.value / tot * 100)} %)</title></path>`;
    a0 = a1;
  });
  g += `<text x="${cx}" y="${cy + 6}" text-anchor="middle" class="ch-center">${esc(center)}</text>`;
  const legend = items.map((it, i) => `<span class="ch-leg"><i style="background:${it.color || PAL[i % PAL.length]}"></i>${esc(it.label)} <b>${fmt(it.value)}</b> <small>${fmt(it.value / tot * 100)} %</small></span>`).join('');
  return wrap(`<div class="ch-donut"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" class="chart">${g}</svg><div class="ch-legend">${legend}</div></div>`, onClick);
}
/** courbe (aire) : points [{label, value, key}] */
function line(points, { height = 200, unit = '', onClick } = {}) {
  const W = Math.max(480, points.length * 34), H = height, pad = { l: 36, r: 10, t: 12, b: 46 };
  const ticks = niceTicks(Math.max(1e-9, ...points.map(p => p.value))), top = ticks[ticks.length - 1];
  const x = i => pad.l + (W - pad.l - pad.r) * (points.length > 1 ? i / (points.length - 1) : .5);
  const y = v => pad.t + (H - pad.t - pad.b) * (1 - v / top);
  let g = ticks.map(t => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(t)}" y2="${y(t)}" class="ch-grid"/><text x="${pad.l - 5}" y="${y(t) + 3}" class="ch-ax" text-anchor="end">${fmt(t)}</text>`).join('');
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join('');
  g += `<path d="${path}L${x(points.length - 1)},${y(0)}L${x(0)},${y(0)}Z" class="ch-area"/><path d="${path}" class="ch-line"/>`;
  points.forEach((p, i) => { g += `<g class="ch-pt${onClick ? ' click' : ''}" data-key="${esc(p.key ?? i)}"><circle cx="${x(i)}" cy="${y(p.value)}" r="4"><title>${esc(p.label)} : ${fmt(p.value)}${unit}</title></circle><text x="${x(i)}" y="${H - pad.b + 16}" class="ch-lbl" text-anchor="middle">${esc(p.label)}</text></g>`; });
  return wrap(`<svg viewBox="0 0 ${W} ${H}" class="chart" style="min-width:${Math.min(W, 900)}px">${g}</svg>`, onClick);
}
function niceTicks(max) {
  const step0 = max / 4, mag = 10 ** Math.floor(Math.log10(step0)), n = step0 / mag;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
  const out = []; for (let v = 0; v <= max + step * .999; v += step) out.push(+v.toPrecision(6));
  return out.length > 1 ? out : [0, max];
}
function wrap(html, onClick) { return `<div class="ch-scroll">${html}</div>`; }
/** branche les clics d'un conteneur */
function bind(box, onClick) {
  if (!onClick) return;
  box.querySelectorAll('[data-key].click').forEach(el => el.addEventListener('click', () => onClick(el.dataset.key)));
}
window.Charts = { bars, hbars, heat, donut, line, bind, PAL };
})();
