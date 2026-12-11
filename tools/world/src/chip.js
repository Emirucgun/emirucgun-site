// The chip: a package on a board, a lid that lifts, a silicon die with nine blocks,
// traces with light running along them, and the parts of each block that react to the demos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BLOCKS, DIE, STORY_TRACES, trace, roundedPath } from './floorplan.js';

const rand = (() => { let a = 11; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

/* ---------- textures drawn on canvases ---------- */

function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// The surface of a block: a die-shot pattern in the block's colour, and its name in the corner.
function blockTextures(b) {
  const S = 512;
  const pattern = (g, lit) => {
    const col = new THREE.Color(b.hue);
    const dark = col.clone().multiplyScalar(.16), mid = col.clone().multiplyScalar(lit ? 1 : .55);
    g.fillStyle = lit ? '#000' : `#${dark.getHexString()}`;
    g.fillRect(0, 0, S, S);
    g.strokeStyle = g.fillStyle = `#${mid.getHexString()}`;
    if (b.id === 'cache' || b.id === 'isa') {
      // memory: a regular grid of cells
      for (let x = 24; x < S - 24; x += 12) for (let y = 70; y < S - 24; y += 12) { g.globalAlpha = lit ? (rand() < .25 ? .9 : .08) : .35 + rand() * .3; g.fillRect(x, y, 9, 9); }
    } else if (b.id === 'core') {
      // logic: dense standard cells in rows, with a few macros
      for (let y = 70; y < S - 20; y += 10) for (let x = 20; x < S - 20;) { const w = 4 + rand() * 18; g.globalAlpha = lit ? (rand() < .12 ? 1 : .05) : .25 + rand() * .5; g.fillRect(x, y, w, 7); x += w + 2; }
      g.globalAlpha = 1; g.lineWidth = 3; g.strokeRect(150, 170, 210, 210);
    } else {
      // mixed: blocks of logic and some long wires
      for (let i = 0; i < 70; i++) { const x = 20 + rand() * (S - 120), y = 70 + rand() * (S - 160); g.globalAlpha = lit ? (rand() < .2 ? .9 : .06) : .2 + rand() * .45; g.fillRect(x, y, 10 + rand() * 90, 6 + rand() * 40); }
      g.globalAlpha = lit ? .8 : .6; g.lineWidth = 2;
      for (let i = 0; i < 14; i++) { const y = 70 + rand() * (S - 100); g.beginPath(); g.moveTo(20, y); g.lineTo(S - 20, y); g.stroke(); }
    }
    g.globalAlpha = 1;
    // frame and name, like the labels on a floorplan
    g.lineWidth = 4; g.strokeStyle = lit ? `#${col.getHexString()}` : `#${col.clone().multiplyScalar(.8).getHexString()}`;
    g.strokeRect(6, 6, S - 12, S - 12);
    g.fillStyle = lit ? '#fff' : '#e9edf3';
    g.font = `700 38px ${MONO}`; g.fillText(b.label[0], 24, 52);
    g.font = `500 26px ${MONO}`; g.globalAlpha = .75; g.fillText(b.label[1], 24, 88);
    g.globalAlpha = 1;
  };
  return { map: canvas(S, S, (g) => pattern(g, false)), emissive: canvas(S, S, (g) => pattern(g, true)) };
}

function lidTexture() {
  return canvas(1024, 1024, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#2b2f36'); grad.addColorStop(1, '#16181d');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,255,255,${rand() * .025})`; g.fillRect(rand() * w, rand() * h, 2, 2); }
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 3; g.strokeRect(40, 40, w - 80, h - 80);
    g.beginPath(); g.arc(110, 110, 22, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill();
    g.fillStyle = '#d7dbe2';
    g.font = `800 230px -apple-system, Inter, sans-serif`; g.textAlign = 'center';
    g.fillText('EU-1', w / 2, h / 2 + 40);
    g.font = `600 46px ${MONO}`; g.fillStyle = '#9aa1ad';
    g.fillText('EMIR UÇGUN', w / 2, h / 2 + 140);
    g.font = `500 34px ${MONO}`; g.fillStyle = '#6f7682';
    g.fillText('iOS · SWIFT · TORINO 2026', w / 2, h / 2 + 200);
  });
}

function boardTexture() {
  const t = canvas(1024, 1024, (g, w, h) => {
    g.fillStyle = '#0b1016'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,150,190,.10)'; g.lineWidth = 3;
    for (let i = 0; i < 70; i++) {
      let x = rand() * w, y = rand() * h;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { if (rand() < .5) x += (rand() - .5) * 400; else y += (rand() - .5) * 400; g.lineTo(x, y); }
      g.stroke();
      g.fillStyle = 'rgba(200,170,110,.16)'; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}

/* ---------- traces with light running along them ---------- */

const traceMaterial = (color, speed, spacing, glow) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { time: { value: 0 }, color: { value: new THREE.Color(color) }, speed: { value: speed }, spacing: { value: spacing }, glow: { value: glow }, boost: { value: 0 } },
  vertexShader: 'attribute float along; varying float vA; void main(){ vA = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform float time; uniform vec3 color; uniform float speed; uniform float spacing; uniform float glow; uniform float boost; varying float vA;
    void main(){
      float p = fract((vA - time * speed) / spacing);
      float pulse = smoothstep(.0, .06, p) * (1. - smoothstep(.06, .22, p));
      vec3 base = color * .22;
      gl_FragColor = vec4(base + color * pulse * (glow + boost), .55 + pulse * .45);
    }`,
});

function ribbon(path, width, y) {
  const pos = [], along = [], idx = [];
  path.pts.forEach((p, i) => {
    const a = path.pts[Math.max(0, i - 1)], b = path.pts[Math.min(path.pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    for (const s of [-1, 1]) { pos.push(p[0] - dz * s * width / 2, y, p[1] + dx * s * width / 2); along.push(path.d[i]); }
    if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('along', new THREE.Float32BufferAttribute(along, 1));
  g.setIndex(idx);
  return g;
}

/* ============================================================
   Build
   ============================================================ */
export function buildChip(scene, env) {
  const root = new THREE.Group();
  scene.add(root);
  const updaters = [];
  const clickables = [];

  // the board
  const board = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: .8, metalness: .2 }));
  board.rotation.x = -Math.PI / 2; board.position.y = -4.2; board.receiveShadow = true;
  root.add(board);

  // the package: a dark substrate, gold legs on four sides
  const pkg = new THREE.Mesh(new THREE.BoxGeometry(150, 4, 150), new THREE.MeshStandardMaterial({ color: '#15181e', roughness: .55, metalness: .3 }));
  pkg.position.y = -2.2; pkg.receiveShadow = true; pkg.castShadow = true;
  root.add(pkg);
  const gold = new THREE.MeshStandardMaterial({ color: '#d9a94e', roughness: .28, metalness: 1, envMapIntensity: 1.2 });
  const legGeo = new THREE.BoxGeometry(2.2, .9, 9).translate(0, 0, 4.5);
  const legs = new THREE.InstancedMesh(legGeo, gold, 4 * 26);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  let li = 0;
  for (let side = 0; side < 4; side++) for (let i = 0; i < 26; i++) {
    const t = -62 + i * (124 / 25);
    q.setFromAxisAngle(up, side * Math.PI / 2);
    const p = new THREE.Vector3(t, -3.6, 75).applyQuaternion(q);
    m4.compose(p, q, new THREE.Vector3(1, 1, 1));
    legs.setMatrixAt(li++, m4);
  }
  root.add(legs);

  // the die cavity and the die
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(DIE + 18, .6, DIE + 18), new THREE.MeshStandardMaterial({ color: '#b98a3c', roughness: .35, metalness: 1 }));
  cavity.position.y = -.1;
  root.add(cavity);
  const die = new THREE.Mesh(new THREE.BoxGeometry(DIE, 1.2, DIE), new THREE.MeshPhysicalMaterial({
    color: '#14161f', roughness: .32, metalness: .65, iridescence: 1, iridescenceIOR: 1.6, envMapIntensity: 1.1,
  }));
  die.position.y = .6; die.receiveShadow = true;
  root.add(die);
  const top = 1.2;

  // bond wires, from pads on the die's edge to the package
  const wires = [];
  for (let side = 0; side < 4; side++) for (let i = 0; i < 18; i++) {
    const t = -46 + i * (92 / 17);
    q.setFromAxisAngle(up, side * Math.PI / 2);
    const a = new THREE.Vector3(t, top, DIE / 2 - 2).applyQuaternion(q);
    const b = new THREE.Vector3(t * 1.12, -.1, DIE / 2 + 8).applyQuaternion(q);
    const c = a.clone().lerp(b, .35).add(new THREE.Vector3(0, 4, 0));
    wires.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, c, b), 10, .14, 4));
    wires.push(new THREE.BoxGeometry(1.4, .3, 1.4).translate(a.x, a.y + .1, a.z));
  }
  root.add(new THREE.Mesh(mergeGeometries(wires), gold));

  // decorative traces across the die (thin, slow) and the story traces (wider, brighter)
  const deco = [];
  for (let i = 0; i < 46; i++) {
    let x = (rand() - .5) * (DIE - 10), z = (rand() - .5) * (DIE - 10);
    const corners = [[x, z]];
    for (let k = 0; k < 3; k++) { if (k % 2) x = Math.max(-48, Math.min(48, x + (rand() - .5) * 60)); else z = Math.max(-48, Math.min(48, z + (rand() - .5) * 60)); corners.push([x, z]); }
    deco.push(ribbon(roundedPath(corners, 3), .45, top + .02));
  }
  const decoMat = traceMaterial('#c98b4a', 9, 26, 2.2);
  root.add(new THREE.Mesh(mergeGeometries(deco), decoMat));
  const storyMats = [];
  for (const t of STORY_TRACES) {
    const mat = traceMaterial('#ffb766', 16, 18, 3.5);
    storyMats.push(mat);
    for (const off of [-1.1, 0, 1.1]) {
      const path = { ...t.path, pts: t.path.pts.map(([x, z], i) => {
        const a = t.path.pts[Math.max(0, i - 1)], b = t.path.pts[Math.min(t.path.pts.length - 1, i + 1)];
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
        return [x - dz / l * off, z + dx / l * off];
      }) };
      root.add(new THREE.Mesh(ribbon(path, .55, top + .04), mat));
    }
  }
  updaters.push((dt, now) => { const s = now / 1000; decoMat.uniforms.time.value = s; storyMats.forEach((m) => (m.uniforms.time.value = s)); });

  // the blocks
  const blocks = {};
  for (const b of BLOCKS) {
    const tex = blockTextures(b);
    const mat = new THREE.MeshStandardMaterial({ map: tex.map, emissiveMap: tex.emissive, emissive: new THREE.Color('#ffffff'), emissiveIntensity: .25, roughness: .45, metalness: .35 });
    const side = new THREE.MeshStandardMaterial({ color: new THREE.Color(b.hue).multiplyScalar(.25), roughness: .4, metalness: .6 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, 1.6, b.d), [side, side, mat, side, side, side]);
    mesh.position.set(b.x, top + .8, b.z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData.block = b.id;
    root.add(mesh);
    clickables.push(mesh);
    const deck = new THREE.Group();          // the moving parts on top of the block; they rise with it
    root.add(deck);
    blocks[b.id] = { mesh, mat, glow: .25, lift: 0, b, deck };
  }
  const surface = top + 1.6;

  // ---------- per-block life ----------
  let deck = root;
  const add = (obj) => { deck.add(obj); return obj; };
  const basic = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });

  // AUDIO DSP: a spectrum of 24 bars driven by the White Noise demo
  deck = blocks.audio.deck;
  {
    const b = blocks.audio.b;
    const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(.6, 1, .6).translate(0, .5, 0), basic('#ffb27a'), 24);
    add(bars);
    updaters.push((dt, now, st) => {
      for (let i = 0; i < 24; i++) {
        const idle = .25 + .2 * Math.sin(now / 500 + i * .6);
        const h = st.audioOn ? .2 + st.levels[i] * 9 : idle;
        m4.makeScale(1, h, 1).setPosition(b.x - 8.6 + i * .75, surface, b.z + 6);
        bars.setMatrixAt(i, m4);
      }
      bars.instanceMatrix.needsUpdate = true;
    });
  }
  // PITCH UNIT: ten reeds, the one being played lights up (and shows blow or draw)
  deck = blocks.pitch.deck;
  {
    const b = blocks.pitch.b;
    const reeds = [];
    for (let i = 0; i < 10; i++) {
      const m = add(new THREE.Mesh(new THREE.BoxGeometry(1.6, .5, 4), basic('#5a4a1c')));
      m.position.set(b.x - 10.8 + i * 2.4, surface + .25, b.z + 5);
      reeds.push(m);
    }
    updaters.push((dt, now, st) => {
      reeds.forEach((m, i) => {
        const on = st.hole === i;
        m.material.color.set(on ? (st.blow ? '#ffe28a' : '#7ad7ff') : (st.tunerOn ? '#6b5a22' : '#4a3d17'));
        m.scale.y += ((on ? 3 : 1) - m.scale.y) * .25;
      });
    });
  }
  // LANGUAGE ENGINE: a grid of cells; a wave runs through it while Ghosted types
  deck = blocks.llm.deck;
  {
    const b = blocks.llm.b;
    const n = 9 * 6;
    const cells = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, .3, 1.4), basic('#ffffff'), n);
    add(cells);
    const c = new THREE.Color();
    updaters.push((dt, now, st) => {
      const active = now - st.tokenAt < 400;
      for (let i = 0; i < n; i++) {
        const x = i % 9, z = Math.floor(i / 9);
        const wave = Math.sin(now / (active ? 90 : 700) - x * .9 - z * .5);
        const v = active ? Math.max(0, wave) : .15 + .1 * wave;
        m4.makeTranslation(b.x - 7.2 + x * 1.8, surface + .15 + v * .8, b.z - 1 + z * 1.8);
        cells.setMatrixAt(i, m4);
        cells.setColorAt(i, c.set('#d16bff').multiplyScalar(.25 + v * 2.2));
      }
      cells.instanceMatrix.needsUpdate = true; cells.instanceColor.needsUpdate = true;
    });
  }
  // SECURE ENCLAVE: a fence around the block; data packets fly out and bounce back
  deck = blocks.enclave.deck;
  {
    const b = blocks.enclave.b;
    const ring = add(new THREE.Mesh(new THREE.TorusGeometry(15.5, .18, 6, 64), basic('#3ddc84')));
    ring.rotation.x = Math.PI / 2; ring.position.set(b.x, surface + .4, b.z);
    const pool = Array.from({ length: 24 }, () => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(.9, .9, .9), basic('#b8ffd6'))); m.visible = false; return m; });
    let next = 0;
    const live = [];
    updaters.push((dt, now, st) => {
      while (st.packets.length) {
        st.packets.shift();
        for (let k = 0; k < 4; k++) { const m = pool[next++ % pool.length]; m.visible = true; live.push({ m, a: rand() * Math.PI * 2, t: 0 }); }
      }
      if (rand() < .01) { const m = pool[next++ % pool.length]; m.visible = true; live.push({ m, a: rand() * Math.PI * 2, t: 0 }); }
      ring.material.color.set('#3ddc84').multiplyScalar(1 + Math.max(0, 1 - (live.length ? 0 : 1)) * .2 + .4 * Math.sin(now / 300) ** 2);
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i];
        p.t += dt;
        const r = 15 * (p.t < .5 ? p.t / .5 : 1 - (p.t - .5) / .5);           // out to the fence, then back
        p.m.position.set(b.x + Math.cos(p.a) * r, surface + 1 + Math.sin(p.t * Math.PI) * 2, b.z + Math.sin(p.a) * r);
        if (p.t >= 1) { p.m.visible = false; live.splice(i, 1); }
      }
    });
  }
  // L2 CACHE: cells that fill in while you read about what I learned
  deck = blocks.cache.deck;
  {
    const b = blocks.cache.b;
    const n = 8 * 6;
    const cells = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, .4, 1.8), basic('#ffffff'), n);
    add(cells);
    const c = new THREE.Color();
    updaters.push((dt, now, st, story) => {
      const fill = story.focus === 'cache' ? Math.min(1, (now - story.since) / 2200) : story.visited.has('cache') ? 1 : 0;
      for (let i = 0; i < n; i++) {
        const on = i / n < fill;
        m4.makeTranslation(b.x - 7.7 + (i % 8) * 2.2, surface + .2, b.z - 1 + Math.floor(i / 8) * 2.2);
        cells.setMatrixAt(i, m4);
        cells.setColorAt(i, c.set('#2bb3a3').multiplyScalar(on ? 1.6 + .5 * Math.sin(now / 200 + i) : .2));
      }
      cells.instanceMatrix.needsUpdate = true; cells.instanceColor.needsUpdate = true;
    });
  }
  // CORE: a heartbeat
  deck = blocks.core.deck;
  {
    const b = blocks.core.b;
    const heart = add(new THREE.Mesh(new THREE.BoxGeometry(9, .5, 9), basic('#8f84ff')));
    heart.position.set(b.x, surface + .25, b.z + 3);
    updaters.push((dt, now) => {
      const beat = Math.max(0, Math.sin(now / 160)) ** 8 + Math.max(0, Math.sin(now / 160 - .9)) ** 8 * .6;
      heart.material.color.set('#6d5cff').multiplyScalar(.8 + beat * 2.2);
      heart.scale.y = 1 + beat * 1.5;
    });
  }
  // LOG PORT: lines of output scrolling past
  deck = blocks.log.deck;
  {
    const b = blocks.log.b;
    const n = 7;
    const lines = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .25, .8), basic('#ff9fb4'), n);
    add(lines);
    const lens = Array.from({ length: n }, () => 6 + rand() * 14);
    updaters.push((dt, now) => {
      const shift = (now / 900) % 1;
      for (let i = 0; i < n; i++) {
        const z = b.z + 9 - ((i + shift) / n) * 16;
        m4.makeScale(lens[(i + Math.floor(now / 900)) % n], 1, 1).setPosition(b.x - 11 + lens[(i + Math.floor(now / 900)) % n] / 2, surface + .15, z);
        lines.setMatrixAt(i, m4);
      }
      lines.instanceMatrix.needsUpdate = true;
    });
  }
  // INSTRUCTION SET: opcodes lighting up in turn
  deck = blocks.isa.deck;
  {
    const b = blocks.isa.b;
    const n = 12;
    const ops = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, .35, 1.4), basic('#ffffff'), n);
    add(ops);
    const c = new THREE.Color();
    updaters.push((dt, now) => {
      const k = Math.floor(now / 180) % n;
      for (let i = 0; i < n; i++) {
        m4.makeTranslation(b.x - 7.5 + (i % 4) * 5, surface + .2, b.z - 1 + Math.floor(i / 4) * 3.4);
        ops.setMatrixAt(i, m4);
        ops.setColorAt(i, c.set('#4ea8ff').multiplyScalar(i === k ? 2.6 : .3));
      }
      ops.instanceMatrix.needsUpdate = true; ops.instanceColor.needsUpdate = true;
    });
  }

  deck = root;

  // the clock crystal, on the package: it ticks once a second
  const crystal = new THREE.Group();
  const can = new THREE.Mesh(new THREE.CapsuleGeometry(2.4, 7, 4, 12), new THREE.MeshStandardMaterial({ color: '#c9ced6', metalness: 1, roughness: .2 }));
  can.rotation.z = Math.PI / 2;
  crystal.add(can);
  const tick = new THREE.Mesh(new THREE.SphereGeometry(.7, 10, 8), basic('#ffffff'));
  tick.position.set(0, 2.6, 0);
  crystal.add(tick);
  crystal.position.set(62, 2.4, -66);
  root.add(crystal);
  updaters.push((dt, now) => { const f = 1 - (now % 1000) / 1000; tick.material.color.setScalar(.3 + f ** 4 * 3); });

  // the lid, which lifts off as the story starts
  const lidMat = [new THREE.MeshStandardMaterial({ color: '#1c1f25', metalness: .8, roughness: .35, transparent: true }), null, null, null, null, null];
  const lidTop = new THREE.MeshStandardMaterial({ map: lidTexture(), metalness: .7, roughness: .38, transparent: true });
  const lid = new THREE.Mesh(new THREE.BoxGeometry(126, 4, 126), [lidMat[0], lidMat[0], lidTop, lidMat[0], lidMat[0], lidMat[0]]);
  lid.position.y = 4;
  lid.castShadow = true;
  root.add(lid);

  // the signal: a spark that travels the story traces
  const spark = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(.7, 16, 12), basic('#fff3d6'));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffb766', transparent: true, opacity: .22, toneMapped: false, depthWrite: false }));
  spark.add(core, halo);
  const sparkLight = new THREE.PointLight('#ffb766', 0, 40, 1.6);
  spark.add(sparkLight);
  root.add(spark);

  return {
    blocks, clickables, lid, lidMats: [lidMat[0], lidTop], spark, sparkLight, storyMats, surface,
    update(dt, now, st, story) { updaters.forEach((u) => u(dt, now, st, story)); },
  };
}

export { trace };
