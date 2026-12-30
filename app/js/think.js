/* Expérience de pensée : schémas interactifs (2D en SVG, 3D avec three.js) */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const D = () => window.THINK_DATA || [];
const T = { cur: null, mode: '3d', step: -1, ex: null, three: null, built: false };
try { Object.assign(T, JSON.parse(localStorage.getItem('ta-think') || '{}'), { three: null, built: false }); } catch (e) { /* rien */ }
const save = () => { try { localStorage.setItem('ta-think', JSON.stringify({ cur: T.cur, mode: T.mode })); } catch (e) { /* rien */ } };
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

// repère abstrait de l'actualisation : un disque plein qui grandit dans un cercle (puissance → acte), sans emoji
const acMark = f => `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" stroke-width="2" opacity=".5"/><circle cx="40" cy="40" r="${(3 + 29 * f).toFixed(1)}" fill="var(--accent)"/><circle cx="40" cy="40" r="${(3 + 29 * f).toFixed(1)}" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".6"/></svg>`;
function show() {
  if (!T.built) { T.built = true; renderSide(); }
  open(T.cur && D().find(x => x.id === T.cur) ? T.cur : D()[0].id);
}
function renderSide() {
  const groups = [...new Set(D().map(x => x.group))];
  $('#think-side').innerHTML = `<div class="think-head">${icon('brain', 22)}<div><b>Expérience de pensée</b><small>Philosophie, théologie et notions, à manipuler</small></div></div>` +
    groups.map(g => `<div class="think-grp">${esc(g)}</div>` + D().filter(x => x.group === g).map(x => `<button class="think-item" data-id="${x.id}">${icon(x.icon, 17)}<span>${esc(x.title)}</span></button>`).join('')).join('');
  $$('.think-item').forEach(b => b.onclick = () => open(b.dataset.id));
}
function open(id) {
  const ex = D().find(x => x.id === id); if (!ex) return;
  stop3d();
  T.cur = id; T.step = -1; T.ex = ex.exampleSets ? Object.keys(ex.exampleSets)[0] : null; save();
  $$('.think-item').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  panel(ex);
  draw(ex);
}
function draw(ex) {
  const st = $('#think-stage');
  const modes = ex.modes || [];
  const mode = ex.mode !== 'graph' ? ex.mode : (modes.includes(T.mode) ? T.mode : modes[0]);
  st.innerHTML = `<div class="think-bar">
      ${modes.length > 1 ? `<div class="seg small">${modes.map(m => `<button data-m="${m}" class="${m === mode ? 'on' : ''}">${m === '3d' ? icon('rotate-3d', 14) + ' Vue 3D' : icon('layers', 14) + ' Vue 2D'}</button>`).join('')}</div>` : ''}
      ${ex.exampleSets ? `<label class="think-lbl">Exemple <select id="th-ex">${Object.keys(ex.exampleSets).map(k => `<option ${k === T.ex ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></label>` : ''}
      ${mode === '3d' ? `<button class="ghost small-btn" id="th-rot">${icon('play', 13)} Rotation</button><button class="ghost small-btn" id="th-reset">Recentrer</button>` : ''}
      ${mode === '3d' && ex.layout === 'shells' ? `<div class="seg small" id="th-flow"><button data-f="down" class="on">Procession ↓</button><button data-f="up">Conversion ↑</button></div>` : ''}
    </div><div class="think-canvas" id="th-canvas"></div>`;
  $$('.think-bar [data-m]', st).forEach(b => b.onclick = () => { T.mode = b.dataset.m; save(); stop3d(); draw(ex); });
  const exs = $('#th-ex'); if (exs) exs.onchange = () => { T.ex = exs.value; draw(ex); panel(ex); };
  const box = $('#th-canvas');
  if (mode === '3d') { if (!draw3d(ex, box)) { T.mode = '2d'; draw(ex); } }
  else if (mode === '2d') draw2d(ex, box);
  else if (mode === 'cave') drawCave(ex, box);
  else if (mode === 'line') drawLine(ex, box);
  else if (mode === 'acte') drawActe(ex, box);
  else if (mode === 'stoic') drawStoic(ex, box);
}
// ------------------------------------------------------------------ panneau d'explication
function panel(ex) {
  const p = $('#think-panel');
  p.innerHTML = `<div class="tp-kind">${esc(ex.group)}</div><h2>${esc(ex.title)}</h2><p class="tp-intro">${esc(ex.intro)}</p>${refsHtml(ex.refs)}
    ${ex.source ? `<button class="ghost tp-src" id="tp-src">${icon('book-open', 15)} Lire le texte : ${esc(ex.source.label)}</button>` : ''}
    ${ex.steps ? `<div class="tp-steps"><div class="tp-steps-h"><b>Parcours guidé</b><span><button class="nav-btn" id="tp-prev">‹</button><span id="tp-n">${T.step + 1}/${ex.steps.length}</span><button class="nav-btn" id="tp-next">›</button></span></div><div id="tp-step" class="tp-step"><p class="muted">Clique sur › pour avancer pas à pas.</p></div></div>` : ''}
    <div id="tp-detail" class="tp-detail"><p class="muted">${icon('circle-help', 14)} Clique sur un élément du schéma pour en voir l’explication.</p></div>`;
  const src = $('#tp-src');
  if (src) src.onclick = async () => {
    if (!window.lib) return;
    const id = await window.lib.call('workByUrn', { urn: ex.source.urn });
    if (!id) return;
    const ord = await window.lib.call('findOrd', { id, ref: ex.source.ref });
    window.LibUI.openWork(id, Math.max(0, ord - 2), ord);
  };
  if (ex.steps) {
    const go = d => { T.step = Math.max(0, Math.min(ex.steps.length - 1, T.step + d)); const s = ex.steps[T.step];
      $('#tp-n').textContent = `${T.step + 1}/${ex.steps.length}`;
      $('#tp-step').innerHTML = `<h4>${esc(s.t)}</h4><p>${esc(s.d)}</p>${refsHtml(s.refs)}`; focus(s.focus || []); };
    $('#tp-prev').onclick = () => go(-1); $('#tp-next').onclick = () => go(1);
  }
}
function detail(title, gr, text, extra = '', refs = null) {
  $('#tp-detail').innerHTML = `<h3>${esc(title)}</h3>${gr ? `<div class="tp-gr greek">${esc(gr)}</div>` : ''}<p>${esc(text)}</p>${refsHtml(refs)}${extra}`;
}
let focusFn = () => {};
function focus(ids) { focusFn(ids); }
function nodeText(ex, n) {
  const v = ex.exampleSets && T.ex ? ex.exampleSets[T.ex][n.id] : null;
  return v ? `${n.label} — « ${v} »` : n.label;
}
// ------------------------------------------------------------------ 2D : graphe en SVG
function draw2d(ex, box) {
  const W = 1000, H = 640, X = x => 500 + x * 135, Y = y => 320 - y * 105;
  let g = '<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="var(--muted)"/></marker></defs>';
  (ex.planes || []).forEach(p => { g += `<rect x="20" y="${Y(p.y) - 62}" width="${W - 40}" height="124" rx="14" fill="${p.c}" fill-opacity=".07" stroke="${p.c}" stroke-opacity=".35" stroke-dasharray="6 5"/><text x="36" y="${Y(p.y) - 44}" class="th-plane" fill="${p.c}">${esc(p.label)}</text>`; });
  const N = Object.fromEntries(ex.nodes.map(n => [n.id, n]));
  (ex.edges || []).forEach(([a, b, l]) => {
    const A = N[a], B = N[b]; const x1 = X(A.x), y1 = Y(A.y), x2 = X(B.x), y2 = Y(B.y);
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, s = 62 / len;
    g += `<line class="th-edge" data-a="${a}" data-b="${b}" x1="${x1 + dx * s * .6}" y1="${y1 + dy * s * .4}" x2="${x2 - dx * s}" y2="${y2 - dy * s * .5}" marker-end="url(#arr)"/>`;
    if (l) g += `<text class="th-elbl" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 5}" text-anchor="middle">${esc(l)}</text>`;
  });
  ex.nodes.forEach(n => {
    const lbl = nodeText(ex, n), w = Math.max(120, Math.min(260, lbl.length * 7.2 + 30)), big = n.r && n.r >= .55;
    const f = `fill="${n.c || css('--accent')}" fill-opacity="${big ? .95 : .82}"`;
    const sh = { octa: `<path d="M0 -38L${w / 2 + 8} 0L0 38L${-w / 2 - 8} 0Z" ${f}/>`, cone: `<path d="M0 -40L${w / 2 + 6} 28L${-w / 2 - 6} 28Z" ${f}/>`, pyramid: `<path d="M0 -40L${w / 2 + 6} 28L${-w / 2 - 6} 28Z" ${f}/>`, tetra: `<path d="M0 -40L${w / 2 + 6} 28L${-w / 2 - 6} 28Z" ${f}/>`,
      icosa: `<path d="M${-w / 2} 0L${-w / 2 + 16} -28L${w / 2 - 16} -28L${w / 2} 0L${w / 2 - 16} 28L${-w / 2 + 16} 28Z" ${f}/>`, dodeca: `<path d="M${-w / 2} 0L${-w / 2 + 16} -28L${w / 2 - 16} -28L${w / 2} 0L${w / 2 - 16} 28L${-w / 2 + 16} 28Z" ${f}/>`,
      cube: `<rect x="${-w / 2}" y="-27" width="${w}" height="54" rx="2" ${f}/>`, sphere: `<ellipse rx="${w / 2 + 6}" ry="32" ${f}/>`, torus: `<ellipse rx="${w / 2 + 6}" ry="32" ${f}/>`, ring: `<ellipse rx="${w / 2 + 6}" ry="32" ${f}/>` }[n.shape] || `<rect x="${-w / 2}" y="-27" width="${w}" height="54" rx="12" ${f}/>`;
    g += `<g class="th-node" data-id="${n.id}" transform="translate(${X(n.x)},${Y(n.y)})">${sh}
      <text y="-3" text-anchor="middle" class="th-nl">${esc(lbl.length > 38 ? lbl.slice(0, 36) + '…' : lbl)}</text><text y="16" text-anchor="middle" class="th-ng">${esc(n.gr || '')}</text></g>`;
  });
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="th-svg">${g}</svg>`;
  $$('.th-node', box).forEach(el => el.onclick = () => { const n = N[el.dataset.id]; sel2d([n.id]); detail(nodeText(ex, n), n.gr, n.d, n.lvl ? `<p class="muted">${esc(n.lvl)}</p>` : '', n.refs); });
  const sel2d = ids => {
    $$('.th-node', box).forEach(el => el.classList.toggle('dim', ids.length && !ids.includes(el.dataset.id)));
    $$('.th-node', box).forEach(el => el.classList.toggle('hl', ids.includes(el.dataset.id)));
    $$('.th-edge', box).forEach(el => el.classList.toggle('hl', ids.includes(el.dataset.a) && ids.includes(el.dataset.b)));
  };
  focusFn = sel2d;
}
// ------------------------------------------------------------------ 3D (three.js)
function stop3d() {
  const t = T.three; if (!t) return;
  cancelAnimationFrame(t.raf); t.ro.disconnect(); t.renderer.dispose(); t.controls.dispose();
  T.three = null;
}
function geoFor(n) {
  const r = n.r || .32;
  switch (n.shape) {
    case 'cube': return new THREE.BoxGeometry(r * 1.6, r * 1.6, r * 1.6);
    case 'cone': return new THREE.ConeGeometry(r, r * 2, 32);
    case 'pyramid': return new THREE.ConeGeometry(r * 1.1, r * 1.9, 4);
    case 'tetra': return new THREE.TetrahedronGeometry(r * 1.25);
    case 'octa': return new THREE.OctahedronGeometry(r * 1.2);
    case 'dodeca': return new THREE.DodecahedronGeometry(r * 1.1);
    case 'icosa': return new THREE.IcosahedronGeometry(r * 1.15);
    case 'torus': return new THREE.TorusGeometry(r * .9, r * .32, 16, 48);
    case 'cylinder': return new THREE.CylinderGeometry(r * .8, r * .8, r * 1.8, 32);
    case 'knot': return new THREE.TorusKnotGeometry(r * .7, r * .22, 96, 12);
    case 'ring': return new THREE.TorusGeometry(r, r * .12, 12, 64);
    default: return new THREE.SphereGeometry(r, 40, 24);
  }
}
function refsHtml(refs) {
  if (!refs || !refs.length) return '';
  return `<div class="tp-refs">${icon('book-open', 14)} ${refs.map(r => { const p = window.TA && window.TA.parseRef(r); return p ? `<a href="#" data-r="${esc(r)}">${esc(r)}</a>` : `<span>${esc(r)}</span>`; }).join(' · ')}</div>`;
}
document.addEventListener('click', e => { const a = e.target.closest('#think-panel .tp-refs a'); if (!a) return; e.preventDefault(); const p = window.TA.parseRef(a.dataset.r); if (p) window.TA.goRef(p); });
function draw3d(ex, box) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return false; }
  const dark = document.documentElement.dataset.theme === 'dark';
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(45, 1, .1, 100); cam.position.set(0, 1.2, 9.5);
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  box.appendChild(renderer.domElement);
  const labels = document.createElement('div'); labels.className = 'th-labels'; box.appendChild(labels);
  scene.add(new THREE.AmbientLight(0xffffff, dark ? .55 : .75));
  const dl = new THREE.DirectionalLight(0xffffff, 1.1); dl.position.set(4, 6, 5); scene.add(dl);
  const controls = new OrbitControls(cam, renderer.domElement); controls.enableDamping = true; controls.target.set(0, .3, 0);
  controls.autoRotate = !!(window.Prefs && window.Prefs.get('rotate', false)); controls.autoRotateSpeed = .8;
  const meshes = [], lab = {};
  const N = Object.fromEntries(ex.nodes.map(n => [n.id, n]));
  ex.nodes.forEach(n => {
    const col = new THREE.Color(n.c || '#9a5b1e');
    const m = new THREE.Mesh(geoFor(n), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .25, roughness: .45, metalness: .1, transparent: true }));
    m.position.set(n.x, n.y, n.z || 0); m.userData = n; scene.add(m); meshes.push(m);
    const el = document.createElement('button'); el.className = 'th-l'; const exv = ex.exampleSets && T.ex ? ex.exampleSets[T.ex][n.id] : '';
    el.innerHTML = `<b>${esc(n.label)}</b><i>${esc(n.gr || '')}</i>${exv ? `<em>« ${esc(exv)} »</em>` : ''}`;
    el.onclick = () => pick(n); labels.appendChild(el); lab[n.id] = { el, m };
  });
  const lines = [];
  (ex.edges || []).forEach(([a, b]) => {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(N[a].x, N[a].y, N[a].z || 0), new THREE.Vector3(N[b].x, N[b].y, N[b].z || 0)]);
    const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: dark ? 0x8a8a8a : 0x7a7062, transparent: true, opacity: .7 }));
    l.userData = { a, b }; scene.add(l); lines.push(l);
  });
  (ex.planes || []).forEach(p => {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(4.4, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.c), transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = p.y - .02; scene.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.4, .015, 8, 120), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.c) })); ring.rotation.x = Math.PI / 2; ring.position.y = p.y; scene.add(ring);
    const el = document.createElement('div'); el.className = 'th-pl'; el.textContent = p.label; el.style.color = p.c; labels.appendChild(el);
    lab['plane:' + p.label] = { el, pos: new THREE.Vector3(-4.2, p.y, 0) };
  });
  // flux (procession / conversion) pour Plotin
  let flow = null, flowDir = 1;
  if (ex.layout === 'shells') {
    ex.nodes.forEach(n => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry((n.r || .4) * 2.4, .012, 8, 100), new THREE.MeshBasicMaterial({ color: new THREE.Color(n.c), transparent: true, opacity: .5 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = n.y; scene.add(ring);
    });
    const cnt = 380, pos = new Float32Array(cnt * 3), seed = [];
    for (let i = 0; i < cnt; i++) { seed.push([Math.random() * 6.2, Math.random() * Math.PI * 2, .2 + Math.random() * 1.4]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    flow = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xf2c14e, size: .06, transparent: true, opacity: .85 })); flow.userData.seed = seed; scene.add(flow);
    $$('#th-flow button').forEach(b => b.onclick = () => { flowDir = b.dataset.f === 'down' ? 1 : -1; $$('#th-flow button').forEach(x => x.classList.toggle('on', x === b)); });
  }
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  renderer.domElement.addEventListener('click', e => {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, cam); const hit = ray.intersectObjects(meshes)[0]; if (hit) pick(hit.object.userData);
  });
  let sel = [];
  function pick(n) { sel = [n.id]; apply(); detail(nodeText(ex, n), n.gr, n.d, n.lvl ? `<p class="muted">${esc(n.lvl)}</p>` : '', n.refs); }
  function apply() {
    meshes.forEach(m => { const on = !sel.length || sel.includes(m.userData.id); m.material.opacity = on ? 1 : .25; m.material.emissiveIntensity = sel.includes(m.userData.id) ? .8 : .25; m.scale.setScalar(sel.includes(m.userData.id) ? 1.25 : 1); });
    Object.entries(lab).forEach(([k, o]) => { if (o.m) o.el.classList.toggle('dim', sel.length && !sel.includes(k)); });
    lines.forEach(l => { l.material.opacity = !sel.length ? .7 : (sel.includes(l.userData.a) && sel.includes(l.userData.b)) ? 1 : .15; });
  }
  focusFn = ids => { sel = ids; apply(); };
  const rb = $('#th-rot'); rb.classList.toggle('on', controls.autoRotate);
  rb.onclick = () => { controls.autoRotate = !controls.autoRotate; rb.classList.toggle('on', controls.autoRotate); };
  $('#th-reset').onclick = () => { home(); sel = []; apply(); };
  const home = () => { const a = box.clientWidth / Math.max(1, box.clientHeight); cam.position.set(0, 1.4, 11.5 / Math.min(1, a * 1.05)); controls.target.set(0, .3, 0); };
  const resize = () => { const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(box); resize(); home();
  const v = new THREE.Vector3(); let t0 = performance.now();
  const loop = now => {
    const dt = Math.min(.05, (now - t0) / 1000); t0 = now;
    controls.update();
    if (flow) {
      const p = flow.geometry.attributes.position.array, sd = flow.userData.seed;
      for (let i = 0; i < sd.length; i++) {
        sd[i][0] = (sd[i][0] + dt * .9 * flowDir + 6.2) % 6.2; sd[i][1] += dt * .6;
        const y = 3 - sd[i][0], rad = sd[i][2] * (.35 + (3 - y) / 6.2 * .8);
        p[i * 3] = Math.cos(sd[i][1]) * rad; p[i * 3 + 1] = y; p[i * 3 + 2] = Math.sin(sd[i][1]) * rad;
      }
      flow.geometry.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, cam);
    const w = box.clientWidth, h = box.clientHeight;
    Object.values(lab).forEach(o => {
      v.copy(o.m ? o.m.position : o.pos); if (o.m) v.y -= (o.m.userData.r || .32) + .12;
      v.project(cam);
      o.el.style.transform = `translate(-50%, 0) translate(${(v.x + 1) / 2 * w}px, ${(1 - v.y) / 2 * h}px)`;
      o.el.style.display = v.z > 1 ? 'none' : '';
    });
    T.three.raf = requestAnimationFrame(loop);
  };
  T.three = { renderer, controls, ro, raf: 0 };
  T.three.raf = requestAnimationFrame(loop);
  return true;
}
// ------------------------------------------------------------------ la caverne (scène SVG)
function drawCave(ex, box) {
  box.innerHTML = `<svg viewBox="0 0 1000 600" class="th-svg cave">
    <defs><radialGradient id="fireg"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
      <radialGradient id="sung"><stop offset="0" stop-color="#fff2b0"/><stop offset=".5" stop-color="#ffd25a"/><stop offset="1" stop-color="#ffd25a" stop-opacity="0"/></radialGradient>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8d0ec"/><stop offset="1" stop-color="#e8f2f8"/></linearGradient></defs>
    <rect x="0" y="0" width="1000" height="600" fill="url(#sky)"/>
    <path d="M0,600 L0,170 C120,120 330,110 560,150 C640,165 700,120 760,80 L1000,80 L1000,600 Z" fill="#6e5a46"/>
    <path d="M40,560 L40,230 C150,190 380,185 560,215 C640,228 690,200 740,150 L860,150 L860,560 Z" fill="#2a221c"/>
    <g class="cv" data-p="soleil"><circle cx="900" cy="70" r="70" fill="url(#sung)"/><circle cx="900" cy="70" r="26" fill="#fff6c8"/></g>
    <g class="cv" data-p="montee"><path d="M560,470 C620,420 680,300 740,170 L860,150" fill="none" stroke="#c9a46a" stroke-width="10" stroke-dasharray="4 10" stroke-linecap="round"/><text x="700" y="330" class="cv-t">la montée</text></g>
    <g class="cv" data-p="feu"><circle cx="520" cy="420" r="90" fill="url(#fireg)"/><path d="M505,460 Q520,390 535,460 Q545,430 528,410 Q520,440 505,460Z" fill="#ff9b3a"/><text x="520" y="490" class="cv-t" text-anchor="middle">feu</text></g>
    <g class="cv" data-p="muret"><rect x="330" y="420" width="140" height="40" fill="#5a4838"/><text x="400" y="480" class="cv-t" text-anchor="middle">muret</text></g>
    <g class="cv" data-p="objets"><path d="M350,420 l12,-40 l12,40z M400,420 v-45 h22 v45z M450,420 c0,-30 30,-30 30,0z" fill="#d8c3a0"/><text x="410" y="365" class="cv-t" text-anchor="middle">objets portés</text></g>
    <g class="cv" data-p="ombres"><rect x="60" y="250" width="16" height="260" fill="#3a3027"/><path d="M90,330 l24,-80 l24,80z M150,330 v-90 h40 v90z M210,330 c0,-60 60,-60 60,0z" fill="#0d0a08" opacity=".9"/><text x="170" y="230" class="cv-t light" text-anchor="middle">ombres sur la paroi</text></g>
    <g class="cv" data-p="pris">${[0, 1, 2].map(i => `<g transform="translate(${170 + i * 55},450)"><circle cx="0" cy="-34" r="11" fill="#c8b49a"/><path d="M-12,-22 h24 v34 h-24z" fill="#8a7a66"/><path d="M-16,4 h32" stroke="#999" stroke-width="3" stroke-dasharray="3 3"/></g>`).join('')}<text x="225" y="490" class="cv-t light" text-anchor="middle">prisonniers enchaînés</text></g>
    <g class="cv" data-p="libere"><g transform="translate(470,370)"><circle cx="0" cy="-34" r="11" fill="#e8d4b0"/><path d="M-12,-22 h24 v34 h-24z" fill="#b59a74"/></g><text x="470" y="330" class="cv-t light" text-anchor="middle">le libéré</text></g>
    <g class="cv" data-p="retour"><path d="M820,200 C760,300 640,380 320,470" fill="none" stroke="#e6c27a" stroke-width="3" stroke-dasharray="8 8" marker-end="url(#arr2)"/><text x="610" y="400" class="cv-t light">le retour</text></g>
    <defs><marker id="arr2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0L10,5L0,10z" fill="#e6c27a"/></marker></defs>
  </svg>`;
  $$('.cv', box).forEach(g => g.onclick = () => { const p = ex.parts[g.dataset.p]; focusFn([g.dataset.p]); detail(p.label, p.gr, p.d); });
  focusFn = ids => $$('.cv', box).forEach(g => { g.classList.toggle('dim', ids.length && !ids.includes(g.dataset.p)); g.classList.toggle('hl', ids.includes(g.dataset.p)); });
}
// ------------------------------------------------------------------ la ligne divisée
function drawLine(ex, box) {
  const tot = ex.segs.reduce((a, s) => a + s.len, 0), H = 520, top = 40;
  let y = top + H, g = '';
  const cols = { eik: '#6b5a4a', pis: '#8a7a5a', dia: '#3f7a8c', noe: '#e3b23c' };
  ex.segs.forEach(s => {
    const h = s.len / tot * H; y -= h;
    g += `<g class="ln" data-id="${s.id}"><rect x="200" y="${y}" width="46" height="${h - 4}" rx="6" fill="${cols[s.id]}"/>
      <text x="270" y="${y + h / 2 - 8}" class="ln-t">${esc(s.label)} <tspan class="greek">${esc(s.gr)}</tspan></text>
      <text x="270" y="${y + h / 2 + 14}" class="ln-o">${esc(s.obj)}</text></g>`;
  });
  const split = top + H - (ex.segs[0].len + ex.segs[1].len) / tot * H;
  g += `<line x1="150" x2="900" y1="${split - 2}" y2="${split - 2}" class="ln-split"/><text x="40" y="${split - 14}" class="ln-w">INTELLIGIBLE</text><text x="40" y="${split + 26}" class="ln-w">VISIBLE</text>
    <text x="40" y="${top + 10}" class="ln-w small">↑ plus de clarté, plus de vérité</text><text x="40" y="${top + H}" class="ln-w small">↓ obscurité</text>
    <text x="760" y="${top + (split - top) / 2}" class="ln-b">ἐπιστήμη<tspan x="760" dy="18">science</tspan></text><text x="760" y="${split + (top + H - split) / 2}" class="ln-b">δόξα<tspan x="760" dy="18">opinion</tspan></text>`;
  box.innerHTML = `<svg viewBox="0 0 1000 620" class="th-svg">${g}</svg><p class="th-note">Les proportions sont celles du texte : A/B = C/D = (A+B)/(C+D). Platon laisse entendre que les deux segments du milieu sont égaux.</p>`;
  $$('.ln', box).forEach(el => el.onclick = () => { const s = ex.segs.find(x => x.id === el.dataset.id); focusFn([s.id]); detail(s.label, s.gr, s.d, `<p><b>Objets :</b> ${esc(s.obj)}</p><p class="muted">Monde ${s.world}</p>`); });
  focusFn = ids => $$('.ln', box).forEach(el => el.classList.toggle('dim', ids.length && !ids.includes(el.dataset.id)));
}
// ------------------------------------------------------------------ puissance et acte
function drawActe(ex, box) {
  let k = 0;
  const render = () => {
    const e = ex.examples[k];
    box.innerHTML = `<div class="ac"><div class="seg small">${ex.examples.map((x, i) => `<button data-i="${i}" class="${i === k ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>
      <div class="ac-stage"><div class="ac-ico" id="ac-ico">${acMark(0)}</div><div class="ac-name" id="ac-name">${esc(e.stages[0])}</div></div>
      <input type="range" min="0" max="${e.stages.length - 1}" value="0" step="0.01" id="ac-r" class="ac-range">
      <div class="ac-scale"><span>δύναμις · puissance</span><span>κίνησις · mouvement</span><span>ἐνέργεια · acte</span></div>
      <div class="ac-notes">${ex.notes.map((n, i) => `<button class="ac-note" data-i="${i}"><b>${esc(n.t)}</b><i class="greek">${esc(n.gr)}</i></button>`).join('')}</div></div>`;
    $$('.ac .seg button', box).forEach(b => b.onclick = () => { k = +b.dataset.i; render(); });
    const r = $('#ac-r', box);
    r.oninput = () => {
      const v = +r.value, i = Math.round(v), f = v / (e.stages.length - 1);
      $('#ac-ico', box).innerHTML = acMark(f); $('#ac-name', box).textContent = e.stages[i];
      $('#ac-ico', box).style.transform = `scale(${.6 + f * .9})`; $('#ac-ico', box).style.opacity = .45 + f * .55;
      const n = f < .05 ? 0 : f > .95 ? 2 : 1;
      detail(ex.notes[n].t, ex.notes[n].gr, ex.notes[n].d, `<p class="muted">${esc(e.name)} : ${esc(e.stages[i])} — ${Math.round(f * 100)} % actualisé</p>`);
    };
    $$('.ac-note', box).forEach(b => b.onclick = () => { const n = ex.notes[+b.dataset.i]; detail(n.t, n.gr, n.d); });
  };
  render(); focusFn = () => {};
}
// ------------------------------------------------------------------ ce qui dépend de nous (glisser-déposer)
function drawStoic(ex, box) {
  const cards = ex.cards.map((c, i) => ({ i, t: c[0], ok: c[1], d: c[2], at: 'pool' }));
  const render = () => {
    const col = where => cards.filter(c => c.at === where).map(c => `<div class="st-card ${c.res === true ? 'good' : c.res === false ? 'bad' : ''}" draggable="true" data-i="${c.i}">${esc(c.t)}</div>`).join('');
    box.innerHTML = `<div class="st"><div class="st-pool" data-z="pool"><h4>À classer</h4>${col('pool') || '<p class="muted">Toutes les cartes sont classées.</p>'}</div>
      <div class="st-zones"><div class="st-zone" data-z="1"><h4>${icon('circle-dot', 16)} Dépend de nous <small class="greek">τὰ ἐφ’ ἡμῖν</small></h4>${col('1')}</div>
      <div class="st-zone" data-z="0"><h4>${icon('globe', 16)} Ne dépend pas de nous <small class="greek">τὰ οὐκ ἐφ’ ἡμῖν</small></h4>${col('0')}</div></div>
      <div class="st-act"><button class="primary" id="st-check">Vérifier</button><button class="ghost" id="st-reset">Recommencer</button><span id="st-score"></span></div></div>`;
    $$('.st-card', box).forEach(el => {
      el.ondragstart = e => e.dataTransfer.setData('text', el.dataset.i);
      el.onclick = () => { const c = cards[+el.dataset.i]; detail(c.t, '', c.d); c.at = c.at === 'pool' ? '1' : c.at === '1' ? '0' : 'pool'; delete c.res; render(); };
    });
    $$('[data-z]', box).forEach(z => { z.ondragover = e => { e.preventDefault(); z.classList.add('over'); }; z.ondragleave = () => z.classList.remove('over');
      z.ondrop = e => { e.preventDefault(); const c = cards[+e.dataTransfer.getData('text')]; c.at = z.dataset.z; delete c.res; render(); }; });
    $('#st-check', box).onclick = () => { let ok = 0; cards.forEach(c => { if (c.at !== 'pool') { c.res = String(c.ok) === c.at; if (c.res) ok++; } }); render();
      $('#st-score', box).textContent = `${ok} / ${cards.length} bien placées`;
      detail('« Ne demande pas que les événements arrivent comme tu le veux »', '', 'Veuille qu’ils arrivent comme ils arrivent, et tu seras heureux (Manuel 8). Ce qui dépend de nous est libre par nature ; le reste est faible, esclave, étranger.'); };
    $('#st-reset', box).onclick = () => { cards.forEach(c => { c.at = 'pool'; delete c.res; }); render(); };
  };
  render(); focusFn = () => {};
}
window.Think = { show };
