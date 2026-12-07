// Turns a manifold solid into a triangle mesh, a binary STL and the numbers the checks and the site need.
// Z up, millimetres. No DOM, so Node tests and the browser share it.

/** {pos: Float32Array (3 per vertex), tri: Uint32Array (3 per triangle)} from a Manifold. */
export function toMesh(m) {
  const g = m.getMesh();
  const n = g.numProp, pos = new Float32Array((g.vertProperties.length / n) * 3);
  for (let i = 0, v = 0; i < g.vertProperties.length; i += n, v += 3) { pos[v] = g.vertProperties[i]; pos[v + 1] = g.vertProperties[i + 1]; pos[v + 2] = g.vertProperties[i + 2]; }
  return { pos, tri: Uint32Array.from(g.triVerts) };
}

/** Apply a 4x4-free pose: rotate degrees about X, Y, Z (in that order) then drop onto z=0 and centre on x/y if centre is true. */
export function seatOnBed(m, rotate = [0, 0, 0], centre = true) {
  let r = m.rotate(rotate);
  const b = r.boundingBox();
  const dx = centre ? -(b.min[0] + b.max[0]) / 2 : -b.min[0], dy = centre ? -(b.min[1] + b.max[1]) / 2 : -b.min[1];
  return r.translate([dx, dy, -b.min[2]]);
}

/** Binary STL. The 80-byte header carries the file name and the "untested" label. */
export function toStl(mesh, header = 'Aegis Explorer | UNTESTED until a print is confirmed') {
  const { pos, tri } = mesh, nT = tri.length / 3;
  const buf = new ArrayBuffer(84 + nT * 50), dv = new DataView(buf);
  for (let i = 0; i < 80; i++) dv.setUint8(i, i < header.length ? header.charCodeAt(i) & 0x7f : 32);
  dv.setUint32(80, nT, true);
  let o = 84;
  for (let t = 0; t < nT; t++) {
    const a = tri[t * 3] * 3, b = tri[t * 3 + 1] * 3, c = tri[t * 3 + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const v of [nx, ny, nz, pos[a], pos[a + 1], pos[a + 2], pos[b], pos[b + 1], pos[b + 2], pos[c], pos[c + 1], pos[c + 2]]) { dv.setFloat32(o, v, true); o += 4; }
    dv.setUint16(o, 0, true); o += 2;
  }
  return new Uint8Array(buf);
}

/** Read a binary STL back into a mesh (vertices welded), for the round-trip check. */
export function fromStl(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), nT = dv.getUint32(80, true);
  const map = new Map(), pos = [], tri = new Uint32Array(nT * 3);
  for (let t = 0; t < nT; t++) for (let k = 0; k < 3; k++) {
    const o = 84 + t * 50 + 12 + k * 12, x = dv.getFloat32(o, true), y = dv.getFloat32(o + 4, true), z = dv.getFloat32(o + 8, true);
    const key = `${x},${y},${z}`;
    let i = map.get(key);
    if (i === undefined) { i = pos.length / 3; map.set(key, i); pos.push(x, y, z); }
    tri[t * 3 + k] = i;
  }
  return { pos: Float32Array.from(pos), tri };
}

/** Everything a slicer and the checks care about. */
export function analyse(mesh) {
  const { pos, tri } = mesh, nT = tri.length / 3;
  let vol = 0, area = 0, degenerate = 0;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const edges = new Map();
  const P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  for (let t = 0; t < nT; t++) {
    const [a, b, c] = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]], A = P(a), B = P(b), C = P(c);
    for (const p of [A, B, C]) for (let k = 0; k < 3; k++) { if (p[k] < min[k]) min[k] = p[k]; if (p[k] > max[k]) max[k] = p[k]; }
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, ar = Math.hypot(cx, cy, cz) / 2;
    area += ar; if (ar < 1e-4) degenerate++;
    vol += (A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0])) / 6;
    for (const [p, q] of [[a, b], [b, c], [c, a]]) { // directed edge counts: a closed, consistently oriented mesh pairs each p->q with one q->p
      const k = p < q ? `${p}_${q}` : `${q}_${p}`, e = edges.get(k) || [0, 0];
      e[p < q ? 0 : 1]++; edges.set(k, e);
    }
  }
  let open = 0, nonManifold = 0, flipped = 0;
  for (const [f, r] of edges.values()) { if (f + r !== 2) { if (f + r === 1) open++; else nonManifold++; } else if (f !== 1) flipped++; }
  // shells: union-find over triangles' vertices
  const par = new Int32Array(pos.length / 3).map((_, i) => i), find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  for (let t = 0; t < nT; t++) { par[find(tri[t * 3])] = find(tri[t * 3 + 1]); par[find(tri[t * 3 + 1])] = find(tri[t * 3 + 2]); }
  const shells = new Set(); for (let t = 0; t < nT; t++) shells.add(find(tri[t * 3]));
  return { triangles: nT, volume: vol, area, degenerate, open, nonManifold, flipped, shells: shells.size, min, max, size: max.map((v, i) => v - min[i]) };
}

/** Mass estimate in grams: all-solid, and at an infill fraction with a solid outer shell of shellT mm. */
export function massG(volumeMm3, areaMm2, density, infill, shellT) {
  const shell = Math.min(volumeMm3, areaMm2 * shellT), solid = (shell + (volumeMm3 - shell) * infill) / 1000;
  return { g100: (volumeMm3 / 1000) * density, g: solid * density };
}

/** Thinnest wall by ray sampling: from the centroid of up to `samples` triangles, step just inside and fire a ray along the
 *  inward normal; the distance to the next surface is the local wall thickness. Returns {min, at} (mm). */
export function minWall(mesh, samples = 1500, seed = 7) {
  const { pos, tri } = mesh, nT = tri.length / 3;
  const T = new Float64Array(nT * 9); const N = new Float64Array(nT * 3), A = new Float64Array(nT);
  for (let t = 0; t < nT; t++) {
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) T[t * 9 + k * 3 + j] = pos[tri[t * 3 + k] * 3 + j];
    const o = t * 9, ux = T[o + 3] - T[o], uy = T[o + 4] - T[o + 1], uz = T[o + 5] - T[o + 2], vx = T[o + 6] - T[o], vy = T[o + 7] - T[o + 1], vz = T[o + 8] - T[o + 2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, l = Math.hypot(cx, cy, cz) || 1;
    N[t * 3] = cx / l; N[t * 3 + 1] = cy / l; N[t * 3 + 2] = cz / l; A[t] = l / 2;
  }
  let s = seed; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const idx = []; for (let t = 0; t < nT; t++) if (A[t] > 0.5) idx.push(t);
  let best = Infinity, at = null;
  for (let n = 0; n < Math.min(samples, idx.length); n++) {
    const t = idx[Math.floor(rnd() * idx.length)], o = t * 9;
    const p = [(T[o] + T[o + 3] + T[o + 6]) / 3, (T[o + 1] + T[o + 4] + T[o + 7]) / 3, (T[o + 2] + T[o + 5] + T[o + 8]) / 3];
    const d = [-N[t * 3], -N[t * 3 + 1], -N[t * 3 + 2]];
    const org = [p[0] + d[0] * 1e-3, p[1] + d[1] * 1e-3, p[2] + d[2] * 1e-3];
    let hit = Infinity;
    for (let u = 0; u < nT; u++) {
      if (u === t) continue;
      const q = u * 9, e1x = T[q + 3] - T[q], e1y = T[q + 4] - T[q + 1], e1z = T[q + 5] - T[q + 2], e2x = T[q + 6] - T[q], e2y = T[q + 7] - T[q + 1], e2z = T[q + 8] - T[q + 2];
      const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-12) continue;
      const inv = 1 / det, tx = org[0] - T[q], ty = org[1] - T[q + 1], tz = org[2] - T[q + 2], uu = (tx * px + ty * py + tz * pz) * inv;
      if (uu < 0 || uu > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, vv = (d[0] * qx + d[1] * qy + d[2] * qz) * inv;
      if (vv < 0 || uu + vv > 1) continue;
      const dist = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (dist > 1e-4 && dist < hit) hit = dist;
    }
    if (hit < best) { best = hit; at = p; }
  }
  return { min: best, at };
}
