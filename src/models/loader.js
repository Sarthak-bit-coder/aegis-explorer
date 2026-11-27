// For each part id: use /models/<id>.glb, else .stl, else .obj; otherwise the procedural model in src/parts/<id>.js.
// See docs/CAD-IMPORT.md. The file list comes from the build (vite.config.js), so missing files are never fetched.
import * as THREE from 'three';
import files from 'virtual:aegis-models';

const builders = import.meta.glob('../parts/[!_]*.js', { eager: true });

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

export async function buildPart(id, P) {
  const mod = builders[`../parts/${id}.js`];
  if (!mod) throw new Error(`No procedural model for part "${id}"`);
  const group = mod.build(P);
  const file = ['glb', 'stl', 'obj'].map((x) => `${id}.${x}`).find((f) => files.includes(f));
  if (!file) return group;
  try {
    const cad = await load(file);
    let mat = null;
    group.traverse((o) => { if (!mat && o.isMesh) mat = o.material; }); // the part's main material
    cad.traverse((o) => { if (o.isMesh) { o.material = mat; if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); } });
    group.clear();
    group.add(cad);
  } catch (err) {
    console.warn(`CAD file ${file} failed to load; using the procedural model.`, err);
  }
  return group;
}
