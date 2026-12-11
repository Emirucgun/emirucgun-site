// emirucgun.com — a tram ride through a toy Torino.
// The page is plain HTML (one <section> per stop). This module adds the 3D city around it:
// the tram rides the rails between stops, the panel shows the section of the current stop.
// Without WebGL, or in "read" mode, none of this runs and the page reads top to bottom.
import * as THREE from 'three';
import { STOPS, TOUR, LINES, EDGE_PATHS, stopById, stopBySection, neighbours, route, sample } from './network.js';
import { createMaterials, buildCity } from './city.js';
import { createTram } from './tram.js';
import { setSound, bell, rolling } from './sound.js';

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const tr = root.lang.startsWith('tr');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

const canvas = $('#world');
let running = false, started = false;

function webgl() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch { return false; }
}

/* ============================================================
   Mode: the 3D city, or the plain page ("read")
   ============================================================ */
const readBtn = $('#readBtn');
function setMode(mode) {
  const isRead = mode === 'read';
  root.classList.toggle('read', isRead);
  root.classList.toggle('world', !isRead);
  readBtn?.setAttribute('aria-pressed', String(isRead));
  if (!isRead && !started) boot();
  running = !isRead;
  if (running) requestAnimationFrame(frame);
}
readBtn?.addEventListener('click', () => {
  const next = root.classList.contains('read') ? 'world' : 'read';
  store('mode', next);
  setMode(next);
  if (next === 'read') { const id = current && stopById[current].section; if (id) document.getElementById(id)?.scrollIntoView(); }
});


/* ============================================================
   The scene
   ============================================================ */
let renderer, scene, camera, mats, city, tram, sky, sun, hemi, clouds;
let current = 'portanuova';
let trip = null;           // { route, t, duration, to }
const labels = {};
let mapDot;

function boot() {
  started = true;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(34, 1, 1, 1400);

  // sky: a gradient dome
  sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 24, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 horizon; varying vec3 vP; void main(){ float h = smoothstep(-.05,.55,vP.y); gl_FragColor = vec4(mix(horizon, top, h), 1.); }',
    }));
  scene.add(sky);
  scene.fog = new THREE.Fog('#f3e6d2', 260, 720);

  hemi = new THREE.HemisphereLight('#d6ecff', '#d8c3a2', 1.15);
  scene.add(hemi);
  sun = new THREE.DirectionalLight('#fff0db', 2.3);
  sun.position.set(-90, 140, 70);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 100, bottom: -100, near: 10, far: 420 });
  sun.shadow.bias = -.0004;
  sun.shadow.normalBias = .4;
  scene.add(sun);

  mats = createMaterials();
  city = buildCity(scene, mats);
  tram = createTram();
  scene.add(tram.group);
  clouds = makeClouds();
  scene.add(clouds);

  buildLabels();
  buildMap();
  bindControls();
  applyTime(initialNight());
  resize();
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { running = !document.hidden && root.classList.contains('world'); if (running) requestAnimationFrame(frame); });

  // where the ride starts
  placeTramAt(current);
  rig.target.set(stopById[current].x, 0, stopById[current].z);
  rig.cur.target.copy(rig.target);
  if (!reduced) { rig.cur.radius = 330; rig.cur.polar = .3; rig.cur.az = 1.3; }
  arrive(current, true);
  if (innerWidth >= 900) { root.classList.add('map-open'); $('#mapBtn')?.setAttribute('aria-expanded', 'true'); }
  const fromHash = stopForHash(location.hash);
  if (fromHash && fromHash.id !== current) setTimeout(() => go(fromHash.id), reduced ? 0 : 1800);
  root.classList.add('ready');
}

function makeClouds() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true, transparent: true, opacity: .92 });
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Group();
    const n = 3 + (i % 3);
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(4 + Math.random() * 3, 0), mat);
      m.position.set(k * 5 - n * 2.5, Math.random() * 2, Math.random() * 4);
      c.add(m);
    }
    c.position.set(-200 + i * 50 + Math.random() * 30, 70 + Math.random() * 25, -110 + Math.random() * 200);
    c.userData.speed = 1.2 + Math.random() * 1.6;
    g.add(c);
  }
  return g;
}

/* ============================================================
   Day and night — by default, the time it is in Torino right now
   ============================================================ */
const nightBtn = $('#nightBtn');
let night = false;
function torinoHour() {
  return +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: 'numeric', hour12: false }).format(new Date());
}
function initialNight() {
  const saved = read('night');
  if (saved === '1' || saved === '0') return saved === '1';
  const h = torinoHour();
  return h < 7 || h >= 18;
}
function applyTime(isNight) {
  night = isNight;
  root.classList.toggle('night', night);
  nightBtn?.setAttribute('aria-pressed', String(night));
  if (!scene) return;
  const P = night
    ? { top: '#0a1230', horizon: '#2e2f55', fog: '#262a4a', hemiSky: '#6474b8', hemiGround: '#2a2433', hemi: .55, sun: '#9db4ff', sunI: .55, exp: 1.1, win: 1.15 }
    : { top: '#7fb6e6', horizon: '#f5e6cf', fog: '#f3e6d2', hemiSky: '#d6ecff', hemiGround: '#d8c3a2', hemi: 1.15, sun: '#fff0db', sunI: 2.3, exp: 1.05, win: 0 };
  sky.material.uniforms.top.value.set(P.top);
  sky.material.uniforms.horizon.value.set(P.horizon);
  scene.fog.color.set(P.fog);
  hemi.color.set(P.hemiSky); hemi.groundColor.set(P.hemiGround); hemi.intensity = P.hemi;
  sun.color.set(P.sun); sun.intensity = P.sunI;
  sun.position.set(night ? 80 : -90, night ? 120 : 140, night ? -60 : 70);
  renderer.toneMappingExposure = P.exp;
  mats.wall.emissiveIntensity = P.win;
  mats.lamp.color.set(night ? '#ffd88a' : '#5b6570');
  tram.lightMat.color.set(night ? '#fff2b8' : '#efe6d2');
  clouds.children.forEach((c) => c.children.forEach((m) => m.material.color.set(night ? '#4a5278' : '#ffffff')));
}
nightBtn?.addEventListener('click', () => { applyTime(!night); store('night', night ? '1' : '0'); });

/* ============================================================
   Sound — silent until asked
   ============================================================ */
const soundBtn = $('#soundBtn');
let soundOn = false;
soundBtn?.addEventListener('click', () => {
  soundOn = !soundOn;
  setSound(soundOn);
  soundBtn.setAttribute('aria-pressed', String(soundOn));
  if (soundOn) bell();
});

/* ============================================================
   Camera: follows the tram; drag to look around within limits, wheel or pinch to zoom
   ============================================================ */
const LIM = { az: [-.55, 1.85], polar: [.3, 1.05], radius: [40, 190] };
const rig = {
  target: new THREE.Vector3(),
  want: { az: .5, polar: .66, radius: 135 },
  cur: { az: .5, polar: .66, radius: 135, target: new THREE.Vector3() },
};
const clamp = (v, [a, b]) => Math.min(b, Math.max(a, v));
let panelW = 0;

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // keep the tram in the middle of what the panel leaves visible
  const panel = $('#panel');
  panelW = 0;
  if (w >= 900 && panel && !root.classList.contains('panel-hidden')) panelW = panel.getBoundingClientRect().width + 24;
  if (panelW) camera.setViewOffset(w, h, panelW / 2, 0, w, h); else camera.clearViewOffset();
  const mobileShift = w < 900 && !root.classList.contains('panel-hidden') ? h * .2 : 0;
  if (mobileShift) camera.setViewOffset(w, h, 0, mobileShift, w, h);
  camera.updateProjectionMatrix();
}

function bindControls() {
  let drag = null, moved = 0;
  const pointers = new Map();
  canvas.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY }; moved = 0;
  });
  canvas.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId);
    if (prev) {
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const before = Math.hypot(a.x - b.x, a.y - b.y);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const [c, d] = [...pointers.values()];
        const after = Math.hypot(c.x - d.x, c.y - d.y);
        rig.want.radius = clamp(rig.want.radius * before / (after || 1), LIM.radius);
        moved += 10;
        return;
      }
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved += Math.abs(dx) + Math.abs(dy);
      rig.want.az = clamp(rig.want.az - dx * .005, LIM.az);
      rig.want.polar = clamp(rig.want.polar - dy * .004, LIM.polar);
    } else hover(e);
  });
  const up = (e) => {
    pointers.delete(e.pointerId);
    if (drag && moved < 6 && e.type === 'pointerup') pick(e);
    if (!pointers.size) drag = null;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    rig.want.radius = clamp(rig.want.radius * Math.exp(e.deltaY * .0012), LIM.radius);
  }, { passive: false });

  addEventListener('keydown', (e) => {
    if (!root.classList.contains('world') || e.target.closest('input,textarea,select,[contenteditable]')) return;
    const i = TOUR.indexOf(current);
    if (e.key === 'ArrowRight') { go(TOUR[(i + 1) % TOUR.length]); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { go(TOUR[(i - 1 + TOUR.length) % TOUR.length]); e.preventDefault(); }
    else if (/^[1-7]$/.test(e.key) && !e.metaKey && !e.ctrlKey) go(TOUR[+e.key - 1]);
  });
}

// Clicking a landmark rides to its stop.
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hit(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(city.clickables, true);
  for (const h of hits) { let o = h.object; while (o && !o.userData.stop) o = o.parent; if (o) return o.userData.stop; }
  return null;
}
let hoverT = 0;
function hover(e) {
  const now = performance.now();
  if (now - hoverT < 60) return;
  hoverT = now;
  canvas.style.cursor = hit(e) ? 'pointer' : 'grab';
}
function pick(e) { const s = hit(e); if (s) go(s); }

/* ============================================================
   Riding
   ============================================================ */
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function placeTramAt(id) {
  const s = stopById[id];
  const e = EDGE_PATHS.find((p) => p.a === id || p.b === id);
  const p = sample(e.path, e.a === id ? 0 : e.path.length);
  setTram(s.x, s.z, e.a === id ? p.dx : -p.dx, e.a === id ? p.dz : -p.dz);
}
function setTram(x, z, dx, dz) {
  tram.group.position.set(x, 0, z);
  tram.group.rotation.y = Math.atan2(-dz, dx);
}

function go(to) {
  if (!stopById[to] || (to === current && !trip)) return;
  if (trip) return;                         // one ride at a time
  const r = route(current, to);
  if (!r) return;
  if (reduced) { placeTramAt(to); arrive(to); return; }
  trip = { r, t: 0, duration: Math.min(9, Math.max(2.6, r.path.length / 17)), to };
  departing(to, r.stops);
}

function departing(to, stops) {
  root.classList.add('riding');
  $('#display').textContent = (tr ? 'Sonraki durak: ' : 'Next stop: ') + stopById[stops[1]].name;
  $('#displayLine').style.background = LINES[lineOf(stops[0], stops[1])].color;
  $$('.stop').forEach((s) => s.classList.remove('active'));
  $('#panel').scrollTop = 0;
  updateMapActive(to);
}

function lineOf(a, b) {
  return EDGE_PATHS.find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a)).line;
}

function arrive(id, first = false) {
  current = id;
  trip = null;
  root.classList.remove('riding');
  const stop = stopById[id];
  $$('.stop').forEach((s) => s.classList.toggle('active', s.id === stop.section));
  $('#display').textContent = stop.name;
  const n = neighbours(id);
  $('#displayLine').style.background = LINES[n[0].line].color;
  // the next stops from here, as buttons
  $('#next').innerHTML = n.map((nb) => {
    const s = stopById[nb.id];
    const label = document.getElementById(s.section)?.dataset.label || '';
    return `<button type="button" data-go="${s.id}"><i style="background:${LINES[nb.line].color}"></i><span><b>${s.name}</b><small>${label}</small></span><span class="arrow" aria-hidden="true">→</span></button>`;
  }).join('');
  for (const [sid, ring] of Object.entries(city.markers)) ring.material.opacity = sid === id ? .9 : 0;
  Object.entries(labels).forEach(([sid, el]) => el.classList.toggle('here', sid === id));
  updateMapActive(id);
  const hash = `#${stop.section}`;
  if (!first && location.hash !== hash) history.replaceState(null, '', hash);
  if (!first) bell();
  if (!first) $('#panel').focus({ preventScroll: true });
  focusTarget();
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]');
  if (!b || !root.classList.contains('world')) return;
  e.preventDefault();
  go(b.dataset.go);
  if (b.closest('#map') && innerWidth < 900) root.classList.remove('map-open');
});
// in-page links to a section (#projects…) ride there instead of scrolling
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || !root.classList.contains('world')) return;
  const s = stopForHash(a.getAttribute('href'));
  if (s) { e.preventDefault(); if (s.id === current) focusTarget(); else go(s.id); }
});
addEventListener('hashchange', () => { const s = stopForHash(location.hash); if (s && root.classList.contains('world')) go(s.id); });

// "#ghosted" → the Mole stop, with that project open; "#profile" (an old link) → About
let pendingTarget = null;
function stopForHash(hash) {
  let id = decodeURIComponent((hash || '').replace(/^#/, ''));
  if (id === 'profile') id = 'about';
  const el = id && document.getElementById(id);
  const sec = el?.closest?.('.stop');
  if (!sec) return null;
  if (el !== sec) { pendingTarget = el; if (el.tagName === 'DETAILS') el.open = true; }
  return stopBySection[sec.id];
}
function focusTarget() {
  if (!pendingTarget) return;
  const el = pendingTarget; pendingTarget = null;
  requestAnimationFrame(() => el.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' }));
}

/* ============================================================
   Labels above the stops, and the map
   ============================================================ */
function buildLabels() {
  const box = $('#labels');
  for (const s of STOPS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'label';
    b.dataset.go = s.id;
    b.tabIndex = -1;
    const sec = document.getElementById(s.section);
    b.innerHTML = `<b>${s.name}</b><small>${sec?.dataset.label || ''}</small>`;
    box.appendChild(b);
    labels[s.id] = b;
  }
}
const v3 = new THREE.Vector3();
function placeLabels() {
  const w = innerWidth, h = innerHeight;
  for (const s of STOPS) {
    v3.set(s.x, 8.5, s.z).project(camera);
    const el = labels[s.id];
    const sy = (1 - v3.y) / 2 * h;
    const sx = (v3.x + 1) / 2 * w;
    const off = v3.z > 1 || sx < -40 || sx > w - panelW + 20 || sy < 90 || sy > h + 20;
    el.style.opacity = off ? 0 : '';
    el.style.transform = `translate(${(v3.x + 1) / 2 * w}px, ${(1 - v3.y) / 2 * h}px) translate(-50%, -100%)`;
  }
}

function buildMap() {
  const xs = STOPS.map((s) => s.x), zs = STOPS.map((s) => s.z);
  const pad = 16;
  const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad, minZ = Math.min(...zs) - pad, maxZ = Math.max(...zs) + pad;
  const lines = EDGE_PATHS.map((e) => `<polyline points="${e.path.pts.map(([x, z]) => `${x.toFixed(1)},${z.toFixed(1)}`).join(' ')}" stroke="${LINES[e.line].color}"/>`).join('');
  const dots = STOPS.map((s) => {
    const big = neighbours(s.id).length > 2;
    const sec = document.getElementById(s.section);
    const [dx, dy, anchor] = { n: [0, -12, 'middle'], s: [0, 11, 'middle'], e: [7, -1, 'start'], w: [-7, -1, 'end'] }[s.map || 'e'];
    return `<g class="mstop" data-go="${s.id}" role="button" tabindex="0" aria-label="${s.name} · ${sec?.dataset.label || ''}">
      <circle cx="${s.x}" cy="${s.z}" r="${big ? 4.4 : 3.4}"/>
      <text x="${s.x + dx}" y="${s.z + dy}" text-anchor="${anchor}">${s.name}</text>
      <text class="sub" x="${s.x + dx}" y="${s.z + dy + 6}" text-anchor="${anchor}">${sec?.dataset.label || ''}</text>
    </g>`;
  }).join('');
  $('#mapSvg').setAttribute('viewBox', `${minX} ${minZ} ${maxX - minX} ${maxZ - minZ + 8}`);
  $('#mapSvg').innerHTML = `<g class="mlines">${lines}</g>${dots}<circle id="mapTram" r="2.6"/>`;
  mapDot = $('#mapTram');
  $$('.mstop').forEach((g) => g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(g.dataset.go); } }));
}
function updateMapActive(id) { $$('.mstop').forEach((g) => g.classList.toggle('on', g.dataset.go === id)); }

$('#mapBtn')?.addEventListener('click', () => {
  const open = root.classList.toggle('map-open');
  $('#mapBtn').setAttribute('aria-expanded', String(open));
});
$('#panelToggle')?.addEventListener('click', () => {
  const hidden = root.classList.toggle('panel-hidden');
  $('#panelToggle').setAttribute('aria-expanded', String(!hidden));
  if (renderer) resize();
});

/* ============================================================
   The loop
   ============================================================ */
let last = performance.now();
// ?fixedstep: advance a fixed time per frame (for tests on slow, software-rendered browsers)
const FIXED = new URLSearchParams(location.search).has('fixedstep') ? .1 : 0;
function frame(now) {
  if (!running) return;
  const dt = FIXED || Math.min(.05, (now - last) / 1000);
  last = now;

  if (trip) {
    trip.t += dt / trip.duration;
    const k = ease(Math.min(1, trip.t));
    const p = sample(trip.r.path, k * trip.r.path.length);
    setTram(p.x, p.z, p.dx, p.dz);
    rolling(trip.t < 1 ? (1 - Math.abs(2 * trip.t - 1)) * 20 : 0);
    if (trip.t >= 1) arrive(trip.to);
  }
  tram.body.position.y = trip ? Math.sin(now / 90) * .03 : 0;

  // camera: ease towards the wanted angle and the tram
  rig.target.lerp(tram.group.position, 1 - Math.exp(-dt * (trip ? 6 : 3)));
  const k = 1 - Math.exp(-dt * (rig.cur.radius > 200 ? 1.4 : 4));
  rig.cur.az += (rig.want.az - rig.cur.az) * k;
  rig.cur.polar += (rig.want.polar - rig.cur.polar) * k;
  rig.cur.radius += (rig.want.radius - rig.cur.radius) * k;
  rig.cur.target.lerp(rig.target, k);
  const { az, polar, radius, target } = rig.cur;
  camera.position.set(
    target.x + radius * Math.sin(polar) * Math.sin(az),
    target.y + radius * Math.cos(polar),
    target.z + radius * Math.sin(polar) * Math.cos(az));
  camera.lookAt(target.x, target.y + 2, target.z);

  // life: clouds drift, the current stop's ring breathes
  for (const c of clouds.children) { c.position.x += c.userData.speed * dt; if (c.position.x > 260) c.position.x = -260; }
  const ring = city.markers[current];
  if (ring && !trip) ring.scale.setScalar(1 + Math.sin(now / 400) * .06);

  // the tram on the map
  if (mapDot) { mapDot.setAttribute('cx', tram.group.position.x.toFixed(1)); mapDot.setAttribute('cy', tram.group.position.z.toFixed(1)); }

  renderer.render(scene, camera);
  placeLabels();
  requestAnimationFrame(frame);
}

/* ---------- start: the 3D city if the device can draw it, the plain page otherwise ---------- */
if (!webgl()) {
  root.classList.add('no-webgl');
  setMode('read');
} else {
  setMode(read('mode') === 'read' ? 'read' : 'world');
}
