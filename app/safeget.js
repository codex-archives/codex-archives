// Copyright (C) 2026 les auteurs de Codex Archives. Licence : GPL-3.0-or-later (voir LICENSE).
// Lecture réseau : https seulement, aucune adresse locale ou privée (écrite telle quelle OU trouvée par le DNS),
// et chaque redirection est revérifiée avant d'être suivie. Le certificat du site est toujours contrôlé par Chromium.
'use strict';
const dns = require('dns').promises;
const HOST_BAD = /^(?:localhost|.*\.(?:local|localhost|internal|intranet|lan|home|corp|private|home\.arpa))$|\[/i;
const v4Bad = p => p.length !== 4 || p.some(n => !(n >= 0 && n <= 255)) || p[0] === 0 || p[0] === 10 || p[0] === 127 || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || (p[0] === 169 && p[1] === 254)
  || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) || (p[0] === 192 && p[1] === 0 && (p[2] === 0 || p[2] === 2)) || (p[0] === 198 && (p[1] === 18 || p[1] === 19)) || (p[0] === 198 && p[1] === 51 && p[2] === 100) || (p[0] === 203 && p[1] === 0 && p[2] === 113) || p[0] >= 224;
/** adresse IPv6 écrite en huit nombres, ou null si elle est mal formée */
function six(ip) {
  ip = ip.split('%')[0]; const m = /^(.*:)(\d+\.\d+\.\d+\.\d+)$/.exec(ip);
  if (m) { const q = m[2].split('.').map(Number); if (q.some(n => n > 255)) return null; ip = m[1] + ((q[0] << 8) | q[1]).toString(16) + ':' + ((q[2] << 8) | q[3]).toString(16); }
  const s = ip.split('::'); if (s.length > 2) return null; const h = x => (x ? x.split(':') : []); const a = h(s[0]), b = s.length === 2 ? h(s[1]) : [];
  const all = s.length === 2 ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a;
  return all.length === 8 && all.every(x => /^[0-9a-f]{1,4}$/i.test(x)) ? all.map(x => parseInt(x, 16)) : null;
}
/** vrai pour toute adresse qui n'est pas une adresse publique d'Internet */
const privIp = raw => {
  const ip = String(raw).toLowerCase();
  if (!ip.includes(':')) return v4Bad(/^\d+\.\d+\.\d+\.\d+$/.test(ip) ? ip.split('.').map(Number) : []);
  const w = six(ip); if (!w) return true;
  const v4 = (x, y) => v4Bad([x >> 8, x & 255, y >> 8, y & 255]);
  if (w.slice(0, 5).every(x => x === 0) && w[5] === 0xffff) return v4(w[6], w[7]);     // adresse IPv4 écrite en IPv6
  if (w[0] === 0x64 && w[1] === 0xff9b) return w.slice(2, 6).some(x => x) || v4(w[6], w[7]);
  if (w[0] === 0x2002) return v4(w[1], w[2]);
  return w[0] < 0x2000 || w[0] > 0x3fff || (w[0] === 0x2001 && (w[1] < 0x200 || w[1] === 0xdb8));   // seul 2000::/3 est public
};
async function allowed(u, lookup) {
  if (u.protocol !== 'https:') return 'https requis';
  if (u.username || u.password) return 'adresse refusée';
  const h = u.hostname.replace(/\.+$/, '');
  if (!h || HOST_BAD.test(h) || !h.includes('.')) return 'adresse locale refusée';
  if (/^[\d.]+$/.test(h)) return privIp(h) ? 'adresse locale refusée' : '';
  let addrs; try { addrs = await (lookup || dns.lookup)(h, { all: true }); } catch (e) { return 'adresse introuvable'; }
  return !addrs.length || addrs.some(a => privIp(a.address)) ? 'adresse locale refusée' : '';
}
// net : le module « net » d'Electron. opts : { headers, timeout, max, lookup }
module.exports = async function safeGet(net, url, opts = {}) {
  let u; try { u = new URL(String(url).slice(0, 4000)); } catch (e) { return { error: 'adresse invalide' }; }
  const max = opts.max || 3_000_000, timeout = opts.timeout || 15000;
  const hd = Object.assign({ 'User-Agent': 'Mozilla/5.0 CodexArchives', 'Accept': '*/*' }, opts.headers || {});
  const t0 = Date.now();
  for (let hop = 0; hop <= 5; hop++) {
    const why = await allowed(u, opts.lookup); if (why) return { error: why };
    const left = timeout - (Date.now() - t0); if (left <= 0) return { error: 'délai dépassé' };
    const r = await new Promise(res => {
      let done = false; const fin = v => { if (!done) { done = true; clearTimeout(tm); res(v); } };
      const rq = net.request({ url: u.href, method: 'GET', redirect: 'manual', credentials: 'omit', headers: hd });
      const stop = () => { try { rq.abort(); } catch (e) { /* rien */ } };
      const tm = setTimeout(() => { fin({ error: 'délai dépassé' }); stop(); }, left);
      rq.on('redirect', (st, m, loc) => { fin({ redirect: loc }); stop(); });
      rq.on('response', resp => {
        const ch = []; let n = 0; const end = () => fin({ status: resp.statusCode, text: Buffer.concat(ch).toString('utf8').slice(0, max) });
        resp.on('data', c => { if (done) return; ch.push(c); n += c.length; if (n >= max) { end(); stop(); } });     // trop long : on coupe la connexion
        resp.on('end', end);
        resp.on('error', e => fin({ error: String(e && e.message || e) }));
      });
      rq.on('error', e => fin({ error: String(e && e.message || e) }));
      rq.end();
    });
    if (r.redirect) { try { u = new URL(r.redirect, u); } catch (e) { return { error: 'redirection invalide' }; } continue; }
    if (r.error) return { error: r.error };
    return { ok: r.status >= 200 && r.status < 300, status: r.status, text: r.text, url: u.href };
  }
  return { error: 'trop de redirections' };
};
module.exports.privIp = privIp; module.exports.allowed = allowed;
