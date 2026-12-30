/* Graphe des notes (2D / 3D) : liens [[titre]], étiquettes et carnets, disposition par forces. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const textOf = html => window.htmlText(html);
const PAL = ['#1c7ed6', '#2f8a5a', '#c9a227', '#e8590c', '#7048e8', '#e64980', '#0c8599', '#9c36b5'];

function buildGraph(notes) {
  const nodes = [], edges = [], byTitle = new Map(), key = s => (s || '').trim().toLowerCase();
  const folders = [...new Set(notes.map(n => n.folder || 'Général'))];
  notes.forEach(n => { const o = { id: 'n' + n.id, note: n, label: n.title || 'Sans titre', kind: 'note', c: PAL[folders.indexOf(n.folder || 'Général') % PAL.length], r: 1 }; nodes.push(o); byTitle.set(key(n.title), o); });
  const tagNode = {};
  notes.forEach(n => {
    const me = nodes.find(x => x.note === n);
    (n.tags || []).forEach(t => { if (!tagNode[t]) { tagNode[t] = { id: 't' + t, label: '#' + t, kind: 'tag', c: '#9a8f7e', r: .7 }; nodes.push(tagNode[t]); } edges.push([me, tagNode[t], 'tag']); });
    const txt = textOf(n.html); const re = /\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g; let m;
    while ((m = re.exec(txt))) { const t = byTitle.get(key(m[1])); if (t && t !== me) edges.push([me, t, 'link']); }
  });
  // doublons d'arêtes
  const seen = new Set(); const E = edges.filter(([a, b, k]) => { const s = [a.id, b.id].sort().join('|') + k; if (seen.has(s)) return false; seen.add(s); return true; });
  return { nodes, edges: E };
}
function layout(g, dim) {
  const n = g.nodes.length; g.nodes.forEach((o, i) => { const a = i * 2.399963, r = 2 + Math.sqrt(i) * 1.1; o.p = [Math.cos(a) * r, Math.sin(a) * r, dim === 3 ? (Math.random() - .5) * r : 0]; o.v = [0, 0, 0]; });
  const iters = n > 400 ? 120 : 260;
  for (let it = 0; it < iters; it++) {
    const cool = 1 - it / iters;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = g.nodes[i], b = g.nodes[j]; let dx = a.p[0] - b.p[0], dy = a.p[1] - b.p[1], dz = a.p[2] - b.p[2]; let d2 = dx * dx + dy * dy + dz * dz + .05; if (d2 > 400) continue;
      const f = 2.2 / d2, d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d;
      a.v[0] += dx * f; a.v[1] += dy * f; a.v[2] += dz * f; b.v[0] -= dx * f; b.v[1] -= dy * f; b.v[2] -= dz * f;
    }
    g.edges.forEach(([a, b, k]) => {
      let dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], dz = b.p[2] - a.p[2]; const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + .01; const rest = k === 'link' ? 2.2 : 2.8; const f = (d - rest) * .08;
      dx /= d; dy /= d; dz /= d; a.v[0] += dx * f; a.v[1] += dy * f; a.v[2] += dz * f; b.v[0] -= dx * f; b.v[1] -= dy * f; b.v[2] -= dz * f;
    });
    g.nodes.forEach(o => { for (let k = 0; k < 3; k++) { o.v[k] -= o.p[k] * .012; o.p[k] += Math.max(-.6, Math.min(.6, o.v[k])) * cool * .9; o.v[k] *= .55; } if (dim !== 3) o.p[2] = 0; });
  }
  let cx = 0, cy = 0, cz = 0; g.nodes.forEach(o => { cx += o.p[0]; cy += o.p[1]; cz += o.p[2]; }); cx /= n || 1; cy /= n || 1; cz /= n || 1;
  g.nodes.forEach(o => { o.p[0] -= cx; o.p[1] -= cy; o.p[2] -= cz; });
}
let cur = null;
function close() { if (!cur) return; cancelAnimationFrame(cur.raf); cur.ro && cur.ro.disconnect(); try { cur.renderer && cur.renderer.dispose(); } catch (e) { /* rien */ } cur.el.remove(); cur = null; }
function open(host, notes, onOpen) {
  close();
  const el = document.createElement('div'); el.className = 'ng-ov';
  el.innerHTML = `<div class="ng-bar"><b>Graphe des notes</b><span class="muted ng-info"></span><div class="seg small"><button data-m="3d" class="on">3D</button><button data-m="2d">2D</button></div><button class="ghost" id="ng-rot">Rotation</button><button id="ng-close">Fermer</button></div><div class="ng-box"></div><div class="ng-leg muted">Liens [[titre]] · étiquettes # · couleur = carnet · clic = ouvrir la note</div>`;
  host.appendChild(el); cur = { el, raf: 0 };
  const box = el.querySelector('.ng-box'); const g = buildGraph(notes);
  const links = g.edges.filter(e => e[2] === 'link').length;
  el.querySelector('.ng-info').textContent = `${notes.length} notes · ${links} liens · ${g.nodes.filter(n => n.kind === 'tag').length} étiquettes`;
  el.querySelector('#ng-close').onclick = close;
  const draw = mode => {
    cancelAnimationFrame(cur.raf); cur.ro && cur.ro.disconnect(); if (cur.renderer) { cur.renderer.dispose(); cur.renderer = null; } box.innerHTML = '';
    el.querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
    layout(g, mode === '3d' ? 3 : 2);
    if (!notes.length) { box.innerHTML = '<p class="muted" style="padding:24px">Aucune note à afficher.</p>'; return; }
    if (mode === '3d') { try { draw3d(box, g, onOpen); return; } catch (e) { mode = '2d'; layout(g, 2); } }
    draw2d(box, g, onOpen);
  };
  el.querySelectorAll('.seg button').forEach(b => b.onclick = () => draw(b.dataset.m));
  draw('3d');
}
function draw2d(box, g, onOpen) {
  const W = 1000, H = 700; let s = 1, tx = W / 2, ty = H / 2; const k = 38;
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="ng-svg"><g id="ng-g"></g></svg>`; const svg = box.firstChild, G = svg.querySelector('#ng-g');
  G.innerHTML = g.edges.map(([a, b, kd]) => `<line x1="${a.p[0] * k}" y1="${a.p[1] * k}" x2="${b.p[0] * k}" y2="${b.p[1] * k}" class="ng-e ${kd}"/>`).join('') +
    g.nodes.map((o, i) => `<g class="ng-n ${o.kind}" data-i="${i}" transform="translate(${o.p[0] * k},${o.p[1] * k})"><circle r="${6 + o.r * 5}" fill="${o.c}"/><text y="${-10 - o.r * 5}" text-anchor="middle">${esc(o.label.slice(0, 28))}</text></g>`).join('');
  const apply = () => G.setAttribute('transform', `translate(${tx},${ty}) scale(${s})`); apply();
  svg.addEventListener('wheel', e => { e.preventDefault(); s = Math.max(.2, Math.min(5, s * (e.deltaY < 0 ? 1.12 : .89))); apply(); }, { passive: false });
  let drag = null; svg.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, tx, ty, moved: false }; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', e => { if (!drag) return; const r = svg.getBoundingClientRect(), f = W / r.width; if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 3) drag.moved = true; tx = drag.tx + (e.clientX - drag.x) * f; ty = drag.ty + (e.clientY - drag.y) * f; apply(); });
  svg.addEventListener('pointerup', e => { const d = drag; drag = null; if (d && !d.moved) { const n = e.target.closest('.ng-n.note'); if (n) { onOpen(g.nodes[+n.dataset.i].note.id); close(); } } });
  cur.ro = null;
}
function draw3d(box, g, onOpen) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); cur.renderer = renderer;
  const dark = document.documentElement.dataset.theme === 'dark';
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 400);
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); box.appendChild(renderer.domElement);
  const labels = document.createElement('div'); labels.className = 'th-labels'; box.appendChild(labels);
  scene.add(new THREE.AmbientLight(0xffffff, dark ? .6 : .8)); const dl = new THREE.DirectionalLight(0xffffff, 1); dl.position.set(5, 8, 6); scene.add(dl);
  const controls = new OrbitControls(cam, renderer.domElement); controls.enableDamping = true; controls.autoRotate = false; controls.autoRotateSpeed = .8;
  let R = 8; g.nodes.forEach(o => { R = Math.max(R, Math.hypot(...o.p)); });
  const meshes = [];
  g.nodes.forEach(o => {
    const col = new THREE.Color(o.c); const m = new THREE.Mesh(new THREE.SphereGeometry(.28 * o.r + .12, 24, 16), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .25, roughness: .5 }));
    m.position.set(...o.p); m.userData = o; scene.add(m); meshes.push(m);
    const l = document.createElement('div'); l.className = 'th-l ng-l' + (o.kind === 'tag' ? ' tag' : ''); l.textContent = o.label.slice(0, 30); labels.appendChild(l); o.el = l;
  });
  g.edges.forEach(([a, b, kd]) => { const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a.p), new THREE.Vector3(...b.p)]); scene.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: kd === 'link' ? (dark ? 0xd8c27a : 0x8a5a1e) : (dark ? 0x777777 : 0xaaa090), transparent: true, opacity: kd === 'link' ? .85 : .45 }))); });
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  renderer.domElement.addEventListener('click', e => { const r = renderer.domElement.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, cam); const hit = ray.intersectObjects(meshes)[0]; if (hit && hit.object.userData.note) { onOpen(hit.object.userData.note.id); close(); } });
  const rb = cur.el.querySelector('#ng-rot'); rb.onclick = () => { controls.autoRotate = !controls.autoRotate; rb.classList.toggle('on', controls.autoRotate); };
  const resize = () => { const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); };
  cur.ro = new ResizeObserver(resize); cur.ro.observe(box); resize(); cam.position.set(0, R * .35, R * 1.9); controls.target.set(0, 0, 0);
  const v = new THREE.Vector3();
  const loop = () => {
    controls.update(); renderer.render(cam && scene, cam); const w = box.clientWidth, h = box.clientHeight;
    g.nodes.forEach(o => { v.set(...o.p); v.y -= .35; v.project(cam); o.el.style.transform = `translate(-50%, 0) translate(${(v.x + 1) / 2 * w}px, ${(1 - v.y) / 2 * h}px)`; o.el.style.display = v.z > 1 ? 'none' : ''; });
    cur.raf = requestAnimationFrame(loop);
  };
  cur.raf = requestAnimationFrame(loop);
}
window.NoteGraph = { open, close };
