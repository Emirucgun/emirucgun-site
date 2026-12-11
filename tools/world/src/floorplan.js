// The floorplan of the chip: where each block sits on the die, and the order the story visits them.
// One source for the 3D scene, the scroll story and the signal that travels between blocks.
// Units: the die is 104 × 104, centred on the origin; x to the right, z towards the viewer.

export const DIE = 104;

// section: the id of the <section> in the page that this block tells about.
// hue: the colour of the block's silicon (die shots shimmer in purples, teals and golds).
export const BLOCKS = [
  { id: 'core', section: 'about', x: 0, z: 0, w: 28, d: 28, hue: '#6d5cff', label: ['CORE', 'EU-1'] },
  { id: 'cache', section: 'experience', x: -34, z: 0, w: 24, d: 26, hue: '#2bb3a3', label: ['L2 CACHE', 'FLO · GDSC'] },
  { id: 'audio', section: 'white-noise', x: -34, z: -34, w: 24, d: 24, hue: '#ff8a3d', label: ['AUDIO DSP', 'WHITE NOISE'] },
  { id: 'pitch', section: 'harmonica-tuner', x: 0, z: -34, w: 28, d: 24, hue: '#f2c94c', label: ['PITCH UNIT', 'HARMONICA'] },
  { id: 'llm', section: 'ghosted', x: 34, z: -34, w: 24, d: 24, hue: '#d16bff', label: ['LANGUAGE ENGINE', 'GHOSTED'] },
  { id: 'enclave', section: 'subsafe', x: 34, z: 0, w: 24, d: 26, hue: '#3ddc84', label: ['SECURE ENCLAVE', 'SUBSAFE'] },
  { id: 'isa', section: 'toolkit', x: 34, z: 34, w: 24, d: 24, hue: '#4ea8ff', label: ['INSTRUCTION SET', 'TOOLKIT'] },
  { id: 'log', section: 'writing', x: 0, z: 34, w: 28, d: 24, hue: '#ff6b8b', label: ['LOG PORT', 'WRITING'] },
  { id: 'io', section: 'contact', x: -34, z: 34, w: 24, d: 24, hue: '#e6b85c', label: ['I/O', 'CONTACT'] },
];

export const blockById = Object.fromEntries(BLOCKS.map((b) => [b.id, b]));
export const blockBySection = Object.fromEntries(BLOCKS.map((b) => [b.section, b]));

// The story: the hero (the closed package), then the blocks in order.
// It snakes through the 3 × 3 grid, so consecutive blocks are always neighbours.
export const STORY = ['package', 'core', 'cache', 'audio', 'pitch', 'llm', 'enclave', 'isa', 'log', 'io'];

/* ---------- traces: the wires the signal runs along ---------- */

// A Manhattan route between two block centres through the channel between them, with rounded corners.
export function trace(a, b) {
  const A = blockById[a], B = blockById[b];
  const corners = [[A.x, A.z]];
  if (A.x !== B.x && A.z !== B.z) corners.push([B.x, A.z]);
  corners.push([B.x, B.z]);
  return roundedPath(corners, 6);
}

export function roundedPath(corners, radius = 6, steps = 10) {
  const pts = [];
  const push = (x, z) => {
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(last[0] - x, last[1] - z) > 1e-6) pts.push([x, z]);
  };
  push(...corners[0]);
  for (let i = 1; i < corners.length - 1; i++) {
    const [ax, az] = corners[i - 1], [bx, bz] = corners[i], [cx, cz] = corners[i + 1];
    const l1 = Math.hypot(bx - ax, bz - az), l2 = Math.hypot(cx - bx, cz - bz);
    const r = Math.min(radius, l1 / 2, l2 / 2);
    const p0 = [bx - (bx - ax) / l1 * r, bz - (bz - az) / l1 * r];
    const p2 = [bx + (cx - bx) / l2 * r, bz + (cz - bz) / l2 * r];
    push(...p0);
    for (let s = 1; s <= steps; s++) {
      const t = s / steps, u = 1 - t;
      push(u * u * p0[0] + 2 * u * t * bx + t * t * p2[0], u * u * p0[1] + 2 * u * t * bz + t * t * p2[1]);
    }
  }
  push(...corners[corners.length - 1]);
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, d, length: d[d.length - 1] };
}

export function sample(path, s) {
  const { pts, d } = path;
  s = Math.max(0, Math.min(path.length, s));
  let lo = 0, hi = d.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (d[mid] <= s) lo = mid; else hi = mid; }
  const seg = d[hi] - d[lo] || 1;
  const t = (s - d[lo]) / seg;
  const [ax, az] = pts[lo], [bx, bz] = pts[hi];
  return { x: ax + (bx - ax) * t, z: az + (bz - az) * t };
}

// The story's traces, block to block (the hero has none: the signal starts at the core).
export const STORY_TRACES = STORY.slice(2).map((id, i) => ({ from: STORY[i + 1], to: id, path: trace(STORY[i + 1], id) }));
