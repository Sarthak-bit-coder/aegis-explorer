// Runs in the browser (served by Vite): builds each part from its procedural model and exports it as a binary glTF
// in the part's own coordinates, with every material named after its key in the shared material set (M.*).
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { P } from '/src/params.js';
import { M } from '/src/engine/materials.js';

const names = new Map(Object.entries(M).map(([k, m]) => [m, k]));

export async function exportPart(id) {
  const mod = await import(`/src/parts/${id}.js`);
  const g = mod.build(P);
  // Parts with moving children (arms, propellers, per-module pouches) keep their procedural model on the site, but still get
  // an STL: the children are flattened into one raw model and refine.py writes only the .stl for it (stlOnly).
  let stlOnly = g.children.some((c) => !c.isMesh);
  const home = g.position.clone();
  g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
  let holes = g.userData.holes || [];
  if (stlOnly) { // the root was not finished, so gather the holes each finished child recorded, in the root's coordinates
    holes = [];
    g.children.forEach((c) => (c.userData.holes || []).forEach((h) => {
      const p = new THREE.Vector3(...h.p).applyMatrix4(c.matrixWorld), a = new THREE.Vector3(...h.a).transformDirection(c.matrixWorld);
      holes.push({ ...h, p: p.toArray(), a: a.toArray() });
    }));
  }
  const unnamed = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    const key = names.get(o.material);
    if (key) { o.material = o.material.clone(); o.material.name = key; } else unnamed.push(o.material.name || o.material.type);
  });
  // Labels and other one-off materials (canvas text, tinted copies) would be lost in the round trip, so the site keeps the
  // code model for these parts; they still get an STL (refine.py exports the printed plastic, or the whole part if it has none).
  if (unnamed.length) stlOnly = true;
  const buf = await new GLTFExporter().parseAsync(g, { binary: true });
  let s = ''; const b = new Uint8Array(buf);
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return { id, glb: btoa(s), home: home.toArray(), unnamed, holes, stlOnly };
}
