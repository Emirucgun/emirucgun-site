// A toy Torino, built from boxes, cones and cylinders. Nothing here is loaded from a file.
// The centre of Torino is a grid of courtyard blocks; streets run every 20 units.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { EDGE_PATHS, STOPS, sample } from './network.js';

const X_STREETS = [-100, -80, -60, -40, -20, 0, 20, 40, 56];
const Z_STREETS = [-60, -40, -20, 0, 20, 40, 60];
const HALF_STREET = 4.2;

// Torino's façades: ochre, apricot, cream and the occasional brick.
const WALLS = ['#e8c07d', '#e3a96a', '#f0d5a8', '#dca06a', '#ead9bd', '#cf9566', '#f2e2c4', '#e6b98c', '#d8b48a'];
const ROOFS = ['#a9543b', '#b5613f', '#9c4a36', '#b8694a'];

const rand = mulberry32(7);
function mulberry32(a) {
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (a, b) => a + rand() * (b - a);

/* ---------- shared materials ---------- */

function windowTextures() {
  const size = 128;
  const make = (bg, win) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, size, size);
    g.fillStyle = win;
    const cols = 4, rows = 4, pad = 6;
    const cw = size / cols, rh = size / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      g.fillRect(i * cw + pad + 3, j * rh + pad, cw - 2 * pad - 6, rh - 2 * pad - 4);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return { map: make('#ffffff', '#8a7a6c'), emissive: make('#000000', '#ffffff') };
}

export function createMaterials() {
  const win = windowTextures();
  return {
    wall: new THREE.MeshLambertMaterial({ map: win.map, emissiveMap: win.emissive, emissive: new THREE.Color('#ffc46b'), emissiveIntensity: 0 }),
    plain: new THREE.MeshLambertMaterial({ color: '#ffffff' }),
    roof: new THREE.MeshLambertMaterial({ color: '#ffffff' }),
    stone: new THREE.MeshLambertMaterial({ color: '#efe6d6' }),
    dark: new THREE.MeshLambertMaterial({ color: '#4a3d34' }),
    slate: new THREE.MeshStandardMaterial({ color: '#7f8a93', roughness: .55, metalness: .25, flatShading: true }),
    leaf: new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }),
    trunk: new THREE.MeshLambertMaterial({ color: '#7a5a43' }),
    rail: new THREE.MeshStandardMaterial({ color: '#8c8f93', roughness: .35, metalness: .7 }),
    bed: new THREE.MeshLambertMaterial({ color: '#b9ab94' }),
    water: new THREE.MeshStandardMaterial({ color: '#4f8dbd', roughness: .15, metalness: .1, transparent: true, opacity: .92 }),
    lamp: new THREE.MeshBasicMaterial({ color: '#fff3d6' }),
    glass: new THREE.MeshStandardMaterial({ color: '#7fa7c4', roughness: .1, metalness: .5 }),
  };
}

/* ---------- helpers ---------- */

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, seg, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const lambert = (color, opts = {}) => new THREE.MeshLambertMaterial({ color, ...opts });

/* ---------- buildings: one instanced mesh for every wall, one for every roof ---------- */

class Blocks {
  constructor() { this.walls = []; this.roofs = []; this.columns = []; this.arcades = []; }
  // a building whose footprint is centred on (x, z)
  add(x, z, w, d, h, { portico = null, color = pick(WALLS) } = {}) {
    if (portico) {
      // the ground floor steps back behind a row of columns (Via Roma, Via Po)
      const ph = 2.8, inset = 1.6;
      const [nx, nz] = portico;                       // outward normal of the porticoed façade
      const gx = x - nx * inset / 2, gz = z - nz * inset / 2;
      this.arcades.push({ x: gx, z: gz, w: w - Math.abs(nx) * inset, d: d - Math.abs(nz) * inset, h: ph, y: 0 });
      this.walls.push({ x, z, w, d, h: h - ph, y: ph, color });
      const along = nx === 0 ? w : d;
      const n = Math.max(2, Math.round(along / 2.4));
      for (let i = 0; i <= n; i++) {
        const t = -along / 2 + 0.35 + (along - 0.7) * i / n;
        const cx = nx === 0 ? x + t : x + nx * (w / 2 - 0.35);
        const cz = nx === 0 ? z + nz * (d / 2 - 0.35) : z + t;
        this.columns.push({ x: cx, z: cz });
      }
    } else {
      this.walls.push({ x, z, w, d, h, y: 0, color });
    }
    this.roofs.push({ x, z, w: w + .5, d: d + .5, h: .55, y: h, color: pick(ROOFS) });
  }
  build(mats) {
    const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
    const group = new THREE.Group();
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    const inst = (list, mat, geom = unit) => {
      const mesh = new THREE.InstancedMesh(geom, mat, list.length);
      list.forEach((b, i) => {
        m4.makeScale(b.w ?? 1, b.h ?? 1, b.d ?? 1).setPosition(b.x, b.y ?? 0, b.z);
        mesh.setMatrixAt(i, m4);
        if (b.color) mesh.setColorAt(i, col.set(b.color));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    inst(this.walls, mats.wall);
    inst(this.roofs, mats.roof);
    inst(this.arcades, mats.dark);
    inst(this.columns.map((c) => ({ ...c, w: .45, h: 2.8, d: .45, color: '#efe1c6' })), mats.plain);
    return group;
  }
}

// A Torino courtyard block: buildings around the edge, a courtyard in the middle.
function courtyardBlock(B, x0, z0, x1, z1, opts = {}) {
  const { skip = [], low = false, portico = {} } = opts;
  const depth = 5.2;
  const H = () => (low ? between(4, 5.5) : between(5, 8));
  const runs = [
    { side: 'n', a: x0, b: x1, fixed: z0 + depth / 2, horizontal: true, normal: [0, -1] },
    { side: 's', a: x0, b: x1, fixed: z1 - depth / 2, horizontal: true, normal: [0, 1] },
    { side: 'w', a: z0 + depth, b: z1 - depth, fixed: x0 + depth / 2, horizontal: false, normal: [-1, 0] },
    { side: 'e', a: z0 + depth, b: z1 - depth, fixed: x1 - depth / 2, horizontal: false, normal: [1, 0] },
  ];
  for (const r of runs) {
    if (skip.includes(r.side)) continue;
    let p = r.a;
    while (r.b - p > 2.5) {
      let len = Math.min(between(4.5, 8.5), r.b - p);
      if (r.b - p - len < 3) len = r.b - p;           // do not leave a sliver
      const c = p + len / 2;
      const h = H();
      const opt = { portico: portico[r.side] ? r.normal : null };
      if (r.horizontal) B.add(c, r.fixed, len - .08, depth, h, opt);
      else B.add(r.fixed, c, depth, len - .08, h, opt);
      p += len;
    }
  }
}

/* ---------- trees ---------- */

class Trees {
  constructor() { this.list = []; }
  add(x, z, s = between(1.3, 2.1)) { this.list.push({ x, z, s }); }
  scatter(x0, z0, x1, z1, n, avoid = () => false) {
    for (let i = 0; i < n * 3 && n > 0; i++) {
      const x = between(x0, x1), z = between(z0, z1);
      if (avoid(x, z)) continue;
      this.add(x, z); n--;
    }
  }
  build(mats) {
    const g = new THREE.Group();
    const leafGeo = new THREE.IcosahedronGeometry(1, 0);
    const trunkGeo = new THREE.CylinderGeometry(.18, .25, 1, 5).translate(0, .5, 0);
    const leaves = new THREE.InstancedMesh(leafGeo, mats.leaf, this.list.length);
    const trunks = new THREE.InstancedMesh(trunkGeo, mats.trunk, this.list.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
    const greens = ['#7fae5a', '#6f9f4d', '#8dbb63', '#5f8f45', '#9cc06b'];
    this.list.forEach((t, i) => {
      q.setFromEuler(new THREE.Euler(0, rand() * 6, 0));
      m4.compose(new THREE.Vector3(t.x, 1.6 * t.s + .8, t.z), q, new THREE.Vector3(t.s, t.s * 1.25, t.s));
      leaves.setMatrixAt(i, m4);
      leaves.setColorAt(i, col.set(pick(greens)));
      m4.makeScale(1, 1.7 * t.s, 1).setPosition(t.x, 0, t.z);
      trunks.setMatrixAt(i, m4);
    });
    leaves.castShadow = trunks.castShadow = true;
    leaves.receiveShadow = true;
    g.add(leaves, trunks);
    return g;
  }
}

/* ---------- landmarks ---------- */

// Mole Antonelliana: a square temple, a tall square dome, a lantern and a needle spire.
function mole(mats) {
  const g = new THREE.Group();
  const cream = lambert('#efe4cf');
  g.add(box(12, 9, 12, cream));
  g.add(box(13, .7, 13, lambert('#d9c9ad'), 0, 9));
  // colonnade band
  const cols = new THREE.Group();
  for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) {
    cols.add(cyl(.32, .32, 3, 6, cream, i * 2.6, 9.7, s * 5.6));
    cols.add(cyl(.32, .32, 3, 6, cream, s * 5.6, 9.7, i * 2.6));
  }
  g.add(cols);
  g.add(box(12, .6, 12, lambert('#d9c9ad'), 0, 12.7));
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(.9, 6.4, 17, 4, 1), new THREE.MeshStandardMaterial({ color: '#b4bcc2', roughness: .5, metalness: .2, flatShading: true }));
  dome.rotation.y = Math.PI / 4;
  dome.position.y = 13.3 + 8.5;
  dome.castShadow = true;
  g.add(dome);
  g.add(box(2.6, 3.2, 2.6, cream, 0, 30));
  g.add(box(3, .4, 3, lambert('#d9c9ad'), 0, 33.2));
  const spire = new THREE.Mesh(new THREE.ConeGeometry(.75, 20, 8), lambert('#c9ccd0'));
  spire.position.y = 33.6 + 10;
  spire.castShadow = true;
  g.add(spire);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(.55), mats.lamp);
  star.position.y = 54;
  g.add(star);
  return g;
}

// Palazzo Madama: a baroque front on a medieval castle with round towers.
function palazzoMadama() {
  const g = new THREE.Group();
  const white = lambert('#f1ebe0'), brick = lambert('#b98764');
  g.add(box(14, 9, 7, white, 0, 0, 3));
  for (let i = -2; i <= 2; i++) g.add(cyl(.35, .35, 6, 8, white, i * 2.4, 1.6, 6.8));
  g.add(box(14.6, .8, 7.6, lambert('#ddd2c2'), 0, 9, 3));
  g.add(box(12, 8.5, 7, brick, 0, 0, -3.5));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(cyl(2, 2, 11, 10, brick, sx * 5.6, 0, -1.5 + sz * 3.6));
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2;
      g.add(box(.7, .9, .7, brick, sx * 5.6 + Math.cos(a) * 1.8, 11, -1.5 + sz * 3.6 + Math.sin(a) * 1.8));
    }
  }
  return g;
}

// Porta Nuova station: a long front of tall arches (facing the camera), a hall with a glass roof behind.
function portaNuova(mats) {
  const g = new THREE.Group();
  const stone = lambert('#e4c79e');
  g.add(box(30, 9, 6, stone, 0, 0, 2));
  g.add(box(31, .8, 7, lambert('#a9543b'), 0, 9, 2));
  for (let i = -3; i <= 3; i++) {
    g.add(box(2.6, 5.6, .4, mats.dark, i * 3.8, 0, 5.05));
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, .4, 14, 1, false, 0, Math.PI), mats.dark);
    top.rotation.x = Math.PI / 2; top.rotation.z = Math.PI / 2;
    top.position.set(i * 3.8, 5.6, 5.05);
    g.add(top);
  }
  g.add(box(28, 4.5, 5, lambert('#d9bb92'), 0, 0, -3.4));
  g.add(box(26, .4, 4.6, mats.glass, 0, 4.5, -3.4));
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.2, 24), lambert('#fbf6ea'));
  face.position.set(0, 7.4, 5.06);
  g.add(face);
  return g;
}

// Politecnico: a long modern block with a glass band.
function politecnico(mats) {
  const g = new THREE.Group();
  const white = lambert('#ecebe6');
  g.add(box(32, 3, 10, white));
  g.add(box(32.2, 2.2, 10.2, mats.glass, 0, 3));
  g.add(box(32, 3.4, 10, white, 0, 5.2));
  g.add(box(10, 3, 9, lambert('#2b4c7e'), -8, 8.6, 0));
  g.add(box(6, 14, 6, white, 12, 0, 0));
  g.add(box(6.2, 1, 6.2, mats.glass, 12, 14));
  return g;
}

// Castello del Valentino: four towers with steep French roofs, by the river.
function valentinoCastle(mats) {
  const g = new THREE.Group();
  const wall = lambert('#ead3ad');
  g.add(box(16, 7, 6, wall, 0, 0, -3));
  for (const s of [-1, 1]) g.add(box(5, 7, 10, wall, s * 5.5, 0, 3));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 7.2, z = sz * 4.6 + .8;
    g.add(box(4, 9, 4, wall, x, 0, z));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 6, 4), mats.slate);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(x, 12, z);
    roof.castShadow = true;
    g.add(roof);
  }
  const mid = new THREE.Mesh(new THREE.CylinderGeometry(1, 6.5, 4, 4), mats.slate);
  mid.rotation.y = Math.PI / 4; mid.scale.set(1.2, 1, .5); mid.position.set(0, 9, -3);
  g.add(mid);
  return g;
}

// Gran Madre di Dio: a round temple with a portico, across the river.
function granMadre() {
  const g = new THREE.Group();
  const white = lambert('#f0ebe2');
  g.add(box(16, 2, 14, lambert('#dcd3c4')));
  g.add(cyl(6, 6, 7, 20, white, 0, 2, 1));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lambert('#d8dde0'));
  dome.position.set(0, 9, 1); dome.castShadow = true;
  g.add(dome);
  for (let i = -2; i <= 2; i++) g.add(cyl(.4, .4, 6, 8, white, i * 1.9, 2, -6));
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0, 6, 2, 3, 1), white);
  ped.rotation.x = Math.PI / 2; ped.rotation.y = Math.PI / 2; ped.scale.set(1, .25, 1);
  ped.position.set(0, 9, -6); g.add(ped);
  g.add(box(10, .8, 2, white, 0, 8, -6));
  return g;
}

// Santuario della Consolata, across the square from the café.
function consolata(mats) {
  const g = new THREE.Group();
  const wall = lambert('#e7cfa9');
  g.add(box(9, 7, 11, wall));
  g.add(cyl(3, 3, 3, 12, wall, 0, 7, 0));
  const d = new THREE.Mesh(new THREE.SphereGeometry(3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mats.slate);
  d.position.y = 10; d.castShadow = true; g.add(d);
  g.add(box(2.4, 15, 2.4, lambert('#c98b63'), 5.4, 0, 4));
  return g;
}

// Caffè al Bicerin: a tiny corner café with a green awning.
function bicerin() {
  const g = new THREE.Group();
  g.add(box(6, 6.5, 6, lambert('#f1e2c4')));
  g.add(box(6.6, .5, 6.6, lambert('#a9543b'), 0, 6.5));
  g.add(box(5.4, 2.4, .2, lambert('#3d5a3a'), 0, 0, -3.05));
  const awning = box(6.2, .25, 1.8, lambert('#2f6b45'), 0, 2.9, -3.8);
  awning.rotation.x = -.35;
  g.add(awning);
  g.add(box(2.8, .9, .2, lambert('#f5e9cf'), 0, 4.1, -3.12));
  for (const s of [-1, 1]) {
    g.add(cyl(.5, .5, .1, 12, lambert('#ffffff'), s * 1.8, .9, -5.4));
    g.add(cyl(.08, .08, .9, 6, lambert('#3a3a3a'), s * 1.8, 0, -5.4));
  }
  return g;
}

// A tram stop: a canopy, a bench and a ring on the road that lights up for the current stop.
function shelter(color) {
  const g = new THREE.Group();
  const metal = lambert('#3f4a52');
  g.add(box(.18, 2.6, .18, metal, -1.6, 0, 0), box(.18, 2.6, .18, metal, 1.6, 0, 0));
  g.add(box(4, .18, 1.6, lambert(color), 0, 2.6, -.2));
  g.add(box(2.8, .45, .6, lambert('#d9c7a6'), 0, 0, -.2));
  g.add(box(.12, 3.4, .12, metal, 2.3, 0, .3));
  g.add(box(.9, .9, .12, lambert(color), 2.3, 3.4, .3));
  return g;
}

/* ---------- rails ---------- */

function ribbon(path, offset, width, y) {
  const pos = [], idx = [];
  path.pts.forEach((p, i) => {
    const a = path.pts[Math.max(0, i - 1)], b = path.pts[Math.min(path.pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const nx = -dz, nz = dx;
    for (const s of [-1, 1]) {
      const o = offset + s * width / 2;
      pos.push(p[0] + nx * o, y, p[1] + nz * o);
    }
    if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function rails(mats) {
  const g = new THREE.Group();
  const beds = [], steel = [];
  for (const e of EDGE_PATHS) {
    beds.push(ribbon(e.path, 0, 3.4, .04));
    steel.push(ribbon(e.path, -.72, .22, .12), ribbon(e.path, .72, .22, .12));
  }
  const bed = new THREE.Mesh(mergeGeometries(beds), mats.bed); bed.receiveShadow = true;
  const st = new THREE.Mesh(mergeGeometries(steel), mats.rail);
  g.add(bed, st);

  // overhead line: poles beside the track, a wire above it
  const poles = [];
  const wire = [];
  for (const e of EDGE_PATHS) {
    for (let s = 6; s < e.path.length - 3; s += 13) {
      const p = sample(e.path, s);
      poles.push({ x: p.x - p.dz * 2.4, z: p.z + p.dx * 2.4, ax: -p.dz, az: p.dx, x0: p.x, z0: p.z });
    }
    const pts = e.path.pts.map(([x, z]) => new THREE.Vector3(x, 5.9, z));
    wire.push(new THREE.BufferGeometry().setFromPoints(pts));
  }
  const poleGeo = new THREE.CylinderGeometry(.09, .11, 6.4, 5).translate(0, 3.2, 0);
  const pm = new THREE.InstancedMesh(poleGeo, lambert('#4b555c'), poles.length);
  const armGeo = new THREE.BoxGeometry(2.5, .08, .08).translate(-1.25, 0, 0);
  const am = new THREE.InstancedMesh(armGeo, lambert('#4b555c'), poles.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  poles.forEach((p, i) => {
    m4.makeTranslation(p.x, 0, p.z); pm.setMatrixAt(i, m4);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(p.az, -p.ax) + Math.PI);
    m4.compose(new THREE.Vector3(p.x, 6, p.z), q, new THREE.Vector3(1, 1, 1)); am.setMatrixAt(i, m4);
  });
  pm.castShadow = true;
  g.add(pm, am);
  const wireMat = new THREE.LineBasicMaterial({ color: '#3a3f44', transparent: true, opacity: .55 });
  wire.forEach((w) => g.add(new THREE.Line(w, wireMat)));
  return g;
}

/* ---------- the ground, the river, the hills, the Alps ---------- */

function ground(mats, B, T) {
  const g = new THREE.Group();
  // the diorama: a slab of street on a wooden base
  const base = box(224, 7, 150, lambert('#6e5240'), 4, -7.2, 0);
  base.castShadow = false;
  g.add(base);
  const street = new THREE.Mesh(new THREE.BoxGeometry(224, .2, 150), lambert('#cbbda6'));
  street.position.set(4, -.1, 0); street.receiveShadow = true;
  g.add(street);

  const pave = lambert('#e6dbc8'), grass = lambert('#a5c286'), piazza = lambert('#ebe2d1');
  const plate = (x0, z0, x1, z1, mat, y = .3) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y, z1 - z0), mat);
    m.position.set((x0 + x1) / 2, y / 2 - .05, (z0 + z1) / 2); m.receiveShadow = true;
    g.add(m);
  };

  const cells = [];
  for (let i = 0; i < X_STREETS.length - 1; i++) for (let j = 0; j < Z_STREETS.length - 1; j++) {
    cells.push([X_STREETS[i], Z_STREETS[j], X_STREETS[i + 1], Z_STREETS[j + 1]]);
  }
  const key = (x, z) => `${x},${z}`;
  const special = {
    // Piazza Castello: an open square with Palazzo Madama in the middle
    [key(-20, -40)]: 'piazza', [key(0, -40)]: 'piazza',
    [key(-20, -60)]: 'reale', [key(0, -60)]: 'skip',
    [key(20, -40)]: 'mole',
    [key(40, -40)]: 'vittorio',
    [key(-40, 20)]: 'carlofelice', [key(-20, 20)]: 'carlofelice',
    [key(-40, 40)]: 'station', [key(-20, 40)]: 'skip',
    [key(-80, 40)]: 'poli', [key(-60, 40)]: 'skip',
    [key(20, 20)]: 'park', [key(40, 20)]: 'park', [key(20, 40)]: 'park', [key(40, 40)]: 'park',
    [key(-60, -60)]: 'bicerin',
  };
  // porticoed streets: Via Roma (x = -20) and Via Po (z = -20, from Castello to the river)
  const porticoFor = (x0, z0, x1, z1) => {
    const p = {};
    if (x1 === -20 && z0 >= -20 && z1 <= 20) p.e = true;
    if (x0 === -20 && z0 >= -20 && z1 <= 20) p.w = true;
    if (z1 === -20 && x0 >= 0 && x1 <= 56) p.s = true;
    if (z0 === -20 && x0 >= 0 && x1 <= 56) p.n = true;
    return p;
  };

  for (const [X0, Z0, X1, Z1] of cells) {
    const x0 = X0 + HALF_STREET, z0 = Z0 + HALF_STREET, x1 = X1 - HALF_STREET, z1 = Z1 - HALF_STREET;
    const kind = special[key(X0, Z0)];
    if (kind === 'skip') continue;
    if (kind === 'piazza') { plate(X0 - HALF_STREET, z0, X1 + HALF_STREET, z1, piazza, .2); continue; }
    if (kind === 'park') { plate(x0, z0, x1, z1, grass); continue; }
    if (kind === 'carlofelice') {
      plate(x0, z0, x1, z1, grass);
      T.scatter(x0 + 1.5, z0 + 1.5, x1 - 1.5, z1 - 1.5, 9);
      continue;
    }
    if (kind === 'vittorio') { plate(x0, z0, x1, z1, piazza, .2); continue; }
    plate(x0, z0, x1, z1, pave);
    if (kind === 'mole') { courtyardBlock(B, x0, z0, x1, z1, { skip: ['s', 'e'], low: true }); continue; }
    if (kind === 'station' || kind === 'poli' || kind === 'reale') continue;
    if (kind === 'bicerin') { courtyardBlock(B, x0, z0, x1, z1, { skip: ['s', 'e'] }); continue; }
    courtyardBlock(B, x0, z0, x1, z1, { portico: porticoFor(X0, Z0, X1, Z1) });
    if (x1 - x0 > 16 && z1 - z0 > 16 && rand() > .4) T.add((x0 + x1) / 2, (z0 + z1) / 2, 1.6);
  }
  // wide plates for the three buildings that span two cells
  plate(-40 + HALF_STREET, 40 + HALF_STREET, 0 - HALF_STREET, 60 - HALF_STREET, pave);
  plate(-80 + HALF_STREET, 40 + HALF_STREET, -40 - HALF_STREET, 60 - HALF_STREET, pave);
  plate(-20 + HALF_STREET, -60 + HALF_STREET, 20 - HALF_STREET, -40 - HALF_STREET, pave);

  // Valentino: a park along the river
  T.scatter(23, 23, 59, 58, 46, (x, z) => (Math.abs(z - 40) < 3.6) || (x > 27 && x < 50 && z > 43 && z < 59) || x > 53.5);

  // the river Po and its banks
  const river = new THREE.Mesh(new THREE.BoxGeometry(18, .3, 150), mats.water);
  river.position.set(71, -.6, 0);
  g.add(river);
  const embank = lambert('#cdb79a');
  g.add(box(3, 1.4, 150, embank, 60.5, -1.2, 0));
  for (let z = -66; z <= 66; z += 5) g.add(box(.2, .8, 2.6, mats.dark, 62.05, -1.1, z));   // the Murazzi arches
  g.add(box(32, .3, 150, grass, 96, -.15, 0));   // the far bank
  g.add(box(3, 1.4, 150, embank, 81.5, -1.2, 0));
  // Ponte Vittorio Emanuele I, from Piazza Vittorio to the Gran Madre
  const bridge = box(22, 1, 6, lambert('#d6c4a6'), 71, -.2, -30);
  g.add(bridge);
  for (let i = -1; i <= 1; i++) g.add(box(1.4, 1.2, 6.4, lambert('#c8b493'), 71 + i * 6, -1.4, -30));
  // hills across the river
  const hill = (x, z, r, h, color) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), lambert(color, { flatShading: true }));
    m.scale.y = h / r; m.position.set(x, -.2, z); m.receiveShadow = true; g.add(m);
  };
  hill(104, -10, 22, 9, '#9bb87e');
  hill(100, 40, 18, 7, '#a7c088');
  T.scatter(86, -66, 112, 66, 55, (x, z) => Math.abs(z + 30) < 9 && x < 100);
  return g;
}

function backdrop() {
  const g = new THREE.Group();
  const rock = lambert('#8e9bab', { flatShading: true }), snow = lambert('#f4f6f8', { flatShading: true });
  const peaks = [];
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI * .95 + i / 25 * Math.PI * 1.1;           // an arc from the south-west round to the north
    const r = between(260, 330);
    peaks.push([Math.cos(a) * r - 40, Math.sin(a) * r - 40, between(34, 70), between(30, 55)]);
  }
  for (const [x, z, h, w] of peaks) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 5), rock);
    m.position.set(x, h / 2 - 12, z); m.rotation.y = rand() * 3;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(w * .36, h * .36, 5), snow);
    cap.position.set(x, h - 12 - h * .18 + .5, z); cap.rotation.y = m.rotation.y;
    g.add(m, cap);
  }
  // Superga on its hill to the east
  const hillM = new THREE.Mesh(new THREE.SphereGeometry(70, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), lambert('#8fae78', { flatShading: true }));
  hillM.scale.y = .45; hillM.position.set(230, -12, -20);
  g.add(hillM);
  const sup = new THREE.Group();
  sup.add(box(12, 6, 10, lambert('#efe3cc')));
  sup.add(cyl(3.4, 3.4, 4, 12, lambert('#efe3cc'), 0, 6, 0));
  const d = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lambert('#a7b2ae'));
  d.position.y = 10; sup.add(d);
  sup.position.set(222, 19, -20); sup.scale.setScalar(1.3);
  g.add(sup);
  return g;
}

/* ---------- street lamps (lit at night) ---------- */

function lamps(mats) {
  const spots = [];
  for (const x of X_STREETS.slice(1, -1)) for (let z = -50; z <= 50; z += 20) spots.push([x - 3.6, z + 10]);
  for (const z of Z_STREETS.slice(1, -1)) for (let x = -90; x <= 50; x += 20) spots.push([x + 10, z - 3.6]);
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(.06, .08, 3.4, 5).translate(0, 1.7, 0), lambert('#3c4349'), spots.length);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(.28, 8, 6), mats.lamp, spots.length);
  const m4 = new THREE.Matrix4();
  spots.forEach(([x, z], i) => {
    m4.makeTranslation(x, 0, z); post.setMatrixAt(i, m4);
    m4.makeTranslation(x, 3.5, z); head.setMatrixAt(i, m4);
  });
  const g = new THREE.Group();
  g.add(post, head);
  return { group: g, heads: head };
}

/* ---------- everything ---------- */

export function buildCity(scene, mats) {
  const B = new Blocks(), T = new Trees();
  scene.add(ground(mats, B, T));

  // landmarks; clicking one rides to its stop
  const clickables = [];
  const place = (obj, x, z, ry = 0, stop = null) => {
    obj.position.set(x, 0, z); obj.rotation.y = ry; scene.add(obj);
    if (stop) { obj.userData.stop = stop; clickables.push(obj); }
    return obj;
  };
  const moleObj = place(mole(mats), 30, -31, 0, 'mole');
  place(palazzoMadama(), 11, -31, Math.PI, 'castello');
  place(portaNuova(mats), -20, 51, 0, 'portanuova');
  place(politecnico(mats), -60, 51, 0, 'politecnico');
  place(valentinoCastle(mats), 38, 51, Math.PI, 'valentino');
  place(granMadre(), 92, -30, Math.PI / 2);
  place(consolata(mats), -53, -52, 0, 'bicerin');
  place(bicerin(), -44.6, -45.6, 0, 'bicerin');
  // Palazzo Reale closes the square to the north
  const reale = new THREE.Group();
  reale.add(box(30, 9, 6, lambert('#e9dcc7'), 0, 0, -2), box(6, 9, 12, lambert('#e9dcc7'), -12, 0, 3), box(6, 9, 12, lambert('#e9dcc7'), 12, 0, 3));
  reale.add(box(31, .7, 7, lambert('#a9543b'), 0, 9, -2));
  place(reale, 0, -50, 0, 'castello');

  scene.add(B.build(mats));
  scene.add(T.build(mats));
  scene.add(rails(mats));
  const lit = lamps(mats);
  scene.add(lit.group);
  scene.add(backdrop());

  // stops
  const markers = {};
  for (const s of STOPS) {
    const e = EDGE_PATHS.find((p) => p.a === s.id || p.b === s.id);
    const along = e.a === s.id ? 5 : e.path.length - 5;
    const p = sample(e.path, along);
    const sh = shelter(lineColor(s.id));
    sh.position.set(s.x - p.dz * 3.6, 0, s.z + p.dx * 3.6);
    sh.rotation.y = Math.atan2(p.dx, p.dz) + Math.PI / 2;
    sh.userData.stop = s.id; clickables.push(sh);
    scene.add(sh);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.4, 40), new THREE.MeshBasicMaterial({ color: lineColor(s.id), transparent: true, opacity: 0, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(s.x, .2, s.z);
    scene.add(ring);
    markers[s.id] = ring;
  }
  return { markers, lampHeads: lit.heads, moleObj, clickables };
}

import { LINES, EDGES } from './network.js';
function lineColor(stopId) {
  const e = EDGES.find((x) => x[0] === stopId || x[1] === stopId);
  return LINES[e[2]].color;
}
