// The tram network: stops, lines and the rails between them.
// One source for the 3D city, the map and the navigation buttons.
// Coordinates are world units on the ground plane: x to the east, z to the south.
// Rails follow the street grid of the centre of Torino (streets every 20 units).

export const LINES = {
  1: { color: '#e8731c' },   // the loop: Porta Nuova, Castello, Mole, the river, Valentino
  2: { color: '#2f6fd6' },   // Porta Nuova – Politecnico
  3: { color: '#239a68' },   // Castello – Bicerin
};

// section: the id of the <section> in the page that this stop opens
export const STOPS = [
  { id: 'portanuova', map: 's', section: 'start', x: -20, z: 40, name: 'Porta Nuova' },
  { id: 'politecnico', map: 's', section: 'about', x: -60, z: 40, name: 'Politecnico' },
  { id: 'castello', map: 's', section: 'experience', x: 0, z: -20, name: 'Piazza Castello' },
  { id: 'mole', map: 'n', section: 'projects', x: 40, z: -20, name: 'Mole Antonelliana' },
  { id: 'murazzi', map: 'w', section: 'writing', x: 56, z: 2, name: 'Murazzi del Po' },
  { id: 'valentino', map: 'w', section: 'toolkit', x: 56, z: 30, name: 'Valentino' },
  { id: 'bicerin', map: 'n', section: 'contact', x: -40, z: -40, name: 'Caffè al Bicerin' },
];

// The order of a guided ride (the ← → keys and the "next stop" button follow it).
export const TOUR = ['portanuova', 'politecnico', 'castello', 'mole', 'murazzi', 'valentino', 'bicerin'];

// [from, to, line, corner points between them]
export const EDGES = [
  ['portanuova', 'castello', 1, [[-20, 40], [-20, -20], [0, -20]]],
  ['castello', 'mole', 1, [[0, -20], [40, -20]]],
  ['mole', 'murazzi', 1, [[40, -20], [56, -20], [56, 2]]],
  ['murazzi', 'valentino', 1, [[56, 2], [56, 30]]],
  ['valentino', 'portanuova', 1, [[56, 30], [56, 40], [-20, 40]]],
  ['portanuova', 'politecnico', 2, [[-20, 40], [-60, 40]]],
  ['castello', 'bicerin', 3, [[0, -20], [0, -40], [-40, -40]]],
];

export const stopById = Object.fromEntries(STOPS.map((s) => [s.id, s]));
export const stopBySection = Object.fromEntries(STOPS.map((s) => [s.section, s]));

/* ---------- paths ---------- */

// A polyline with rounded corners, sampled into points with their distance along the path.
export function roundedPath(corners, radius = 7, steps = 10) {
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
  return withLengths(pts);
}

function withLengths(pts) {
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, d, length: d[d.length - 1] };
}

// Point and direction at distance s along a sampled path.
export function sample(path, s) {
  const { pts, d } = path;
  s = Math.max(0, Math.min(path.length, s));
  let lo = 0, hi = d.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (d[mid] <= s) lo = mid; else hi = mid; }
  const seg = d[hi] - d[lo] || 1;
  const t = (s - d[lo]) / seg;
  const [ax, az] = pts[lo], [bx, bz] = pts[hi];
  return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / seg, dz: (bz - az) / seg };
}

// Every edge, sampled once, in both directions.
export const EDGE_PATHS = EDGES.map(([a, b, line, corners]) => ({ a, b, line, path: roundedPath(corners) }));

function edgePath(from, to) {
  for (const e of EDGE_PATHS) {
    if (e.a === from && e.b === to) return e.path;
    if (e.a === to && e.b === from) return withLengths([...e.path.pts].reverse());
  }
  return null;
}

export function neighbours(id) {
  return EDGE_PATHS.flatMap((e) => (e.a === id ? [{ id: e.b, line: e.line }] : e.b === id ? [{ id: e.a, line: e.line }] : []));
}

// Shortest route (by rail length) from one stop to another, as one continuous path.
export function route(from, to) {
  if (from === to) return null;
  const dist = { [from]: 0 }, prev = {}, todo = new Set(STOPS.map((s) => s.id));
  while (todo.size) {
    let u = null;
    for (const id of todo) if (dist[id] !== undefined && (u === null || dist[id] < dist[u])) u = id;
    if (u === null || u === to) break;
    todo.delete(u);
    for (const e of EDGE_PATHS) {
      const v = e.a === u ? e.b : e.b === u ? e.a : null;
      if (!v || !todo.has(v)) continue;
      const alt = dist[u] + e.path.length;
      if (dist[v] === undefined || alt < dist[v]) { dist[v] = alt; prev[v] = u; }
    }
  }
  const stops = [to];
  while (stops[0] !== from) { if (!prev[stops[0]]) return null; stops.unshift(prev[stops[0]]); }
  const pts = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const p = edgePath(stops[i], stops[i + 1]).pts;
    pts.push(...(i ? p.slice(1) : p));
  }
  return { stops, path: withLengths(pts) };
}
