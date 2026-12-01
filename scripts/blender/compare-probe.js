// Runs in the browser: for each part with a Blender model, compares its bounding box with the code model's.
import * as THREE from 'three';
import files from 'virtual:aegis-models';
import { P } from '/src/params.js';
import { buildPart } from '/src/models/loader.js';

export async function compare() {
  const out = [];
  for (const f of files.filter((x) => x.endsWith('.glb'))) {
    const id = f.slice(0, -4);
    const code = (await import(`/src/parts/${id}.js`)).build(P);
    const model = await buildPart(id, P);
    const [a, b] = [code, model].map((o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); });
    const err = Math.max(...['x', 'y', 'z'].flatMap((k) => [Math.abs(a.min[k] - b.min[k]), Math.abs(a.max[k] - b.max[k])]));
    const fromFile = model.children.length === 1 && !model.children[0].isMesh; // the loader swapped in the file's scene
    out.push({ id, err: +err.toFixed(2), fromFile });
  }
  return out;
}
