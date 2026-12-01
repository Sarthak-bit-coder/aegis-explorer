// Runs in the browser (served by Vite): builds each part from its procedural model and exports it as a binary glTF
// in the part's own coordinates, with every material named after its key in the shared material set (M.*).
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { P } from '/src/params.js';
import { M } from '/src/engine/materials.js';

const names = new Map(Object.entries(M).map(([k, m]) => [m, k]));

export async function exportPart(id) {
  const mod = await import(`/src/parts/${id}.js`);
  const g = mod.build(P);
  // Parts with moving children (propellers, per-module pouches) keep their procedural model.
  if (g.children.some((c) => !c.isMesh)) return { id, skipped: 'has moving children' };
  const home = g.position.clone();
  g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
  const unnamed = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    const key = names.get(o.material);
    if (key) { o.material = o.material.clone(); o.material.name = key; } else unnamed.push(o.material.name || o.material.type);
  });
  // Labels and other one-off materials (canvas text, tinted copies) would be lost in the round trip; keep the code model.
  if (unnamed.length) return { id, skipped: `uses its own material (${unnamed.join(', ')})` };
  const buf = await new GLTFExporter().parseAsync(g, { binary: true });
  let s = ''; const b = new Uint8Array(buf);
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return { id, glb: btoa(s), home: home.toArray(), unnamed };
}
