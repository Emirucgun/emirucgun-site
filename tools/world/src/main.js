// emirucgun.com — the site is a chip.
// The page is an ordinary scrolling document: one <section> per block of the chip.
// This module draws the chip behind it and ties the camera to the scroll: as you scroll,
// the lid lifts, and a spark runs along the traces from block to block, the camera following it.
// Without WebGL, or in "Quick read" mode, none of this runs and the page reads top to bottom.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BLOCKS, STORY, STORY_TRACES, blockById, blockBySection, sample } from './floorplan.js';
import { buildChip } from './chip.js';
import { initDemos, state } from './demos.js';

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const store = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FIXED = new URLSearchParams(location.search).has('fixedstep') ? 1000 / 30 : 0;   // tests on slow software renderers

initDemos();

const canvas = $('#world');
let started = false, running = false;
let renderer, composer, bloom, scene, camera, chip;

function webgl() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch { return false; }
}

/* ---------- mode: the chip, or the plain page ---------- */
function setMode(mode) {
  const isRead = mode === 'read';
  root.classList.toggle('read', isRead);
  root.classList.toggle('world', !isRead);
  $('#readBtn')?.setAttribute('aria-pressed', String(isRead));
  if (!isRead && !started) boot();
  running = !isRead;
  if (running) requestAnimationFrame(frame);
}
$('#readBtn')?.addEventListener('click', () => {
  const next = root.classList.contains('read') ? 'world' : 'read';
  const here = sections()[Math.round(story.s)];
  store('mode', next);
  setMode(next);
  here?.scrollIntoView();
});

/* ---------- the story: which section is on screen, and how far between two of them ---------- */
const story = { s: 0, focus: 'package', since: 0, visited: new Set() };
const sections = () => STORY.map((id) => document.getElementById(id === 'package' ? 'start' : blockById[id].section));

function readScroll() {
  const els = sections();
  const vh = innerHeight;
  const y = scrollY + vh;                // the bottom of the viewport
  // a section's ride starts when its top enters the screen and ends when it is near the top
  // (35% down on desktop; on phones 10%, so the chip has the screen before the card slides up)
  const arrive = innerWidth < 900 ? .1 : .35;
  let s = 0;
  for (let i = 1; i < els.length; i++) {
    const top = els[i].getBoundingClientRect().top + scrollY;
    const local = (y - top) / (vh * (1 - arrive));
    if (local <= 0) break;
    s = i - 1 + Math.min(1, local);
    if (local < 1) break;
  }
  return s;
}

/* ---------- camera ---------- */
const VIEW_PACKAGE = { x: 0, z: 0, r: 215, polar: .62, az: .6 };
const view = (id) => (id === 'package' ? VIEW_PACKAGE : { x: blockById[id].x, z: blockById[id].z, r: id === 'io' ? 86 : 80, polar: .74, az: .48 });
const ease = (t) => (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const cam = { x: 0, z: 0, r: 215, polar: .62, az: .6 };
const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
let viewShift = { x: 0, y: 0 };

function resize() {
  const w = innerWidth, h = innerHeight;
  const mobile = w < 900;
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  bloom.resolution.set(w / 2, h / 2);
  camera.aspect = w / h;
  camera.fov = mobile ? 42 : 32;
  // keep the chip clear of the text: to the right of the card on desktop, above it on phones
  const card = $('.stop .card');
  viewShift = mobile ? { x: 0, y: h * .14 } : { x: -Math.min(260, (card?.getBoundingClientRect().width || 460) / 2 + 20), y: 0 };
  camera.setViewOffset(w, h, viewShift.x, viewShift.y, w, h);
  camera.updateProjectionMatrix();
}

/* ---------- boot ---------- */
function boot() {
  started = true;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070b');
  scene.fog = new THREE.FogExp2('#05070b', .0026);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .55;

  camera = new THREE.PerspectiveCamera(32, 1, 1, 2000);

  scene.add(new THREE.HemisphereLight('#9fb4ff', '#1a120a', .45));
  const key = new THREE.DirectionalLight('#fff0dc', 2.2);
  key.position.set(-80, 160, 90);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 20, far: 400 });
  key.shadow.bias = -.0005;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#5f7bff', 1.1);
  rim.position.set(120, 60, -140);
  scene.add(rim);

  chip = buildChip(scene);

  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), .8, .55, .82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  resize();
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden && root.classList.contains('world');
    if (running) requestAnimationFrame(frame);
  });
  bindPointer();

  story.s = readScroll();
  Object.assign(cam, interpolate(story.s));
  root.classList.add('ready');
}

/* ---------- pointer: a little parallax, hover and tap on the blocks ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let hovered = null;
function blockAt(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(chip.clickables, false)[0];
  return hit ? hit.object.userData.block : null;
}
function bindPointer() {
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1; }
  }, { passive: true });
  // the canvas sits behind the page; listen on the page and ignore clicks that land on content
  let down = null;
  addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { passive: true });
  addEventListener('pointerup', (e) => {
    if (!down || !root.classList.contains('world') || e.target.closest('a,button,input,label,summary,.card,.bar,.rail')) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || performance.now() - down.t > 600) return;
    const id = blockAt(e);
    if (id) goTo(id);
  });
  let last = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !root.classList.contains('world')) return;
    const now = performance.now();
    if (now - last < 50) return;
    last = now;
    const over = e.target === canvas || e.target === document.body || e.target.classList.contains('stop');
    hovered = over ? blockAt(e) : null;
    document.body.style.cursor = hovered ? 'pointer' : '';
  }, { passive: true });
}
function goTo(id) {
  const el = document.getElementById(blockById[id].section);
  el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
}

/* ---------- where the camera and the spark are, for a story position s ---------- */
function interpolate(s) {
  const k = Math.min(STORY.length - 2, Math.floor(s));
  const f = ease(s - k);
  const A = view(STORY[k]), B = view(STORY[k + 1]);
  let x, z;
  if (k === 0) { x = A.x + (B.x - A.x) * f; z = A.z + (B.z - A.z) * f; }
  else { const p = sample(STORY_TRACES[k - 1].path, f * STORY_TRACES[k - 1].path.length); x = p.x; z = p.z; }
  const swoop = k === 0 ? 0 : Math.sin(f * Math.PI) * 16;      // pull back a little between blocks
  return { x, z, r: A.r + (B.r - A.r) * f + swoop, polar: A.polar + (B.polar - A.polar) * f, az: A.az + (B.az - A.az) * f };
}

/* ---------- the loop ---------- */
let last = performance.now();
let clock = 0;
const rail = $$('.rail a');
function frame(t) {
  if (!running) return;
  const dt = FIXED ? FIXED / 1000 : Math.min(.05, (t - last) / 1000);
  last = t;
  clock += FIXED || (dt * 1000);
  const now = FIXED ? clock : t;

  // follow the scroll, smoothly
  const target = readScroll();
  story.s += (target - story.s) * (1 - Math.exp(-dt * (reduced ? 30 : 7)));
  const want = interpolate(story.s);
  const k = 1 - Math.exp(-dt * 10);
  for (const key of ['x', 'z', 'r', 'polar', 'az']) cam[key] += (want[key] - cam[key]) * k;
  pointer.sx += (pointer.x - pointer.sx) * (1 - Math.exp(-dt * 3));
  pointer.sy += (pointer.y - pointer.sy) * (1 - Math.exp(-dt * 3));
  const az = cam.az + (reduced ? 0 : pointer.sx * .14), polar = cam.polar + (reduced ? 0 : pointer.sy * .06);
  camera.position.set(cam.x + cam.r * Math.sin(polar) * Math.sin(az), cam.r * Math.cos(polar), cam.z + cam.r * Math.sin(polar) * Math.cos(az));
  camera.lookAt(cam.x, 0, cam.z);

  // the lid lifts off on the way from the package to the core
  const open = Math.min(1, story.s * 1.3);
  chip.lid.position.y = 4 + ease(open) * 120;
  chip.lid.rotation.x = -open * .35;
  chip.lid.rotation.z = open * .18;
  chip.lidMats.forEach((m) => (m.opacity = 1 - Math.max(0, open - .45) / .55));
  chip.lid.visible = open < 1;

  // the spark: at the core once the lid is open, then along the traces
  const kk = Math.floor(story.s), f = ease(story.s - kk);
  if (kk >= 1 && kk - 1 < STORY_TRACES.length) {
    const p = sample(STORY_TRACES[kk - 1].path, f * STORY_TRACES[kk - 1].path.length);
    chip.spark.position.set(p.x, chip.surface + 2.2, p.z);
  } else {
    const b = blockById[kk >= STORY.length - 1 ? STORY[STORY.length - 1] : 'core'];
    chip.spark.position.set(b.x, chip.surface + 2.2, b.z);
  }
  const moving = Math.abs(target - story.s) > .003;
  chip.spark.visible = open > .6;
  chip.spark.scale.setScalar(1 + Math.sin(now / 120) * .12 + (moving ? .3 : 0));
  chip.sparkLight.intensity = chip.spark.visible ? 30 : 0;
  chip.storyMats.forEach((m, i) => { m.uniforms.boost.value = i === kk - 1 && moving ? 6 : 0; });

  // the block in focus glows and lifts; the one under the mouse lifts a little
  const focus = STORY[Math.round(story.s)];
  if (focus !== story.focus) { story.focus = focus; story.since = now; story.visited.add(focus); }
  for (const [id, b] of Object.entries(chip.blocks)) {
    const on = id === focus;
    b.glow += ((on ? 1.25 : .22) - b.glow) * k;
    b.lift += ((on ? 1.2 : hovered === id ? .6 : 0) - b.lift) * k;
    b.mat.emissiveIntensity = b.glow;
    b.mesh.position.y = chip.surface - .8 + b.lift;
    b.deck.position.y = b.lift;
  }
  chip.update(dt, now, state, story);

  // the rail of section dots
  const idx = Math.round(story.s);
  rail.forEach((a, i) => a.toggleAttribute('aria-current', i === idx));
  root.style.setProperty('--progress', (story.s / (STORY.length - 1)).toFixed(4));

  composer.render();
  requestAnimationFrame(frame);
}

/* ---------- start ---------- */
if (!webgl()) { root.classList.add('no-webgl'); setMode('read'); }
else setMode(root.classList.contains('read') ? 'read' : 'world');
