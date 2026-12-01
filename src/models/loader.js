// For each part id: use /models/<id>.glb, else .stl, else .obj; otherwise the procedural model in src/parts/<id>.js.
// See docs/CAD-IMPORT.md. The file list comes from the build (vite.config.js), so missing files are never fetched.
import * as THREE from 'three';
import files from 'virtual:aegis-models';
import { M } from '../engine/materials.js';

const builders = import.meta.glob('../parts/[!_]*.js'); // loaded on demand, one small chunk per part

export const hasBuilder = (id) => !!builders[`../parts/${id}.js`];

async function load(file) {
  const url = `${import.meta.env.BASE_URL}models/${file}`;
  const ext = file.split('.').pop().toLowerCase();
  if (ext === 'glb') {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    return (await new GLTFLoader().loadAsync(url)).scene;
  }
  if (ext === 'stl') {
    const { STLLoader } = await import('three/examples/jsm/loaders/STLLoader.js');
    return new THREE.Mesh(await new STLLoader().loadAsync(url));
  }
  const { OBJLoader } = await import('three/examples/jsm/loaders/OBJLoader.js');
  return new OBJLoader().loadAsync(url);
}

// Each model file is fetched and parsed once; every part that uses it gets its own copy.
const loaded = new Map();
const loadOnce = (file) => { if (!loaded.has(file)) loaded.set(file, load(file)); return loaded.get(file); };

// Give the browser a turn about every 50 ms of building, so the page paints and stays responsive.
let lastYield = 0;
async function breathe() {
  if (performance.now() - lastYield < 50) return;
  await new Promise((r) => setTimeout(r));
  lastYield = performance.now();
}

export async function buildPart(id, P) {
  const builder = builders[`../parts/${id}.js`]; // not `load`: that name is the model-file loader above
  if (!builder) throw new Error(`No procedural model for part "${id}"`);
  const mod = await builder();
  await mod.prepare?.(P); // e.g. load the cartridge part models a whole-cartridge part is made of
  await breathe();
  const group = mod.build(P);
  const file = ['glb', 'stl', 'obj'].map((x) => `${id}.${x}`).find((f) => files.includes(f));
  if (!file) return group;
  try {
    const cad = (await loadOnce(file)).clone(); // geometry is shared between copies; materials are set per copy below
    let mat = null;
    group.traverse((o) => { if (!mat && o.isMesh) mat = o.material; }); // the part's main material
    // Blender models name each material after the shared set (M.petg, M.brass...); map them back so selection, x-ray
    // and the weight estimates keep working. A CAD export with unknown materials gets the part's main material.
    cad.traverse((o) => { if (o.isMesh) { o.material = (Object.hasOwn(M, o.material?.name || '') && M[o.material.name]) || mat; if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); } });
    group.clear();
    group.add(cad);
  } catch (err) {
    console.warn(`CAD file ${file} failed to load; using the procedural model.`, err);
  }
  return group;
}
