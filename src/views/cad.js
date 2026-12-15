import { cadUrl, fileUrl, zipUrl } from '../models/downloads.js';
import { head, section, table } from '../ui/page.js';

// The CAD as drawn in build123d and exported by the CAD thread (cad/out). Real = the geometry; nothing here has been printed, built or weighed.
const STEP = [
  ['aegis-full-assembly.step.zip', 'Whole assembly (zipped STEP)', '2.7 MB', 'Dock, carousel, lift, modules and mount in one file'],
  ['aegis-dock.step', 'Dock', '12 MB', 'Base, deck, lift, carousel and electronics tray'],
  ['aegis-module.step', 'One module', '2.4 MB', 'The tub, lid, pouch frame, latch and studs'],
  ['aegis-drone-mount-x10.step', 'Drone mount, Skydio X10 saddle', '1.6 MB', 'Latch core, slide, feet and saddle'],
  ['saddle-x10.step', 'Saddle, Skydio X10', '0.3 MB', ''], ['saddle-m4td.step', 'Saddle, Matrice 4', '0.3 MB', ''], ['saddle-any.step', 'Saddle, universal', '0.5 MB', 'For a drone with a flat belly'],
];
const link = (url, text) => (url ? `<a href="${url}" download>${text}</a>` : `${text} (not in this build)`);
let stop = null;

export function mount(root) {
  const glb = cadUrl('aegis-full-assembly.glb');
  root.innerHTML = `${head('Real CAD', 'The dock, carousel, lift and drone mount as solid models. Turn it, zoom it, and download the files to open in Onshape, Fusion or Blender.')}
    <div class="cad-stage" id="cad-stage" tabindex="0" role="img" aria-label="3D model of the whole Aegis assembly. Drag to turn it, scroll to zoom."><p class="muted" id="cad-note">${glb ? 'Loading the model (4 MB)' : 'The model file is not in this build.'}</p></div>
    <p class="small muted">Real: this is the drawn CAD, exported by the CAD thread. Not real yet: nothing has been printed, built, weighed or flown, and the weights are estimates. The CAD was last exported on Dec 12; later parts-list edits are not drawn.</p>
    ${section('Download the CAD', `${table(['File', 'Size', 'What is in it'], STEP.map(([f, name, size, what]) => [link(cadUrl(f), name), size, what]), 'STEP files')}
      <p><a class="btn primary" href="${zipUrl}" download>Print files, every STL and cutting file (.zip)</a> ${glb ? link(glb, 'Whole assembly as one GLB (4 MB)') : ''}</p>
      <p class="small muted">STEP opens in any CAD program. The STL files are already turned the right way up: see <a href="#print">Print</a> for each one. ${fileUrl('hole-table.csv') ? '' : ''}Hardware licence CERN-OHL-P.</p>`)}`;
}

export async function show() {
  const url = cadUrl('aegis-full-assembly.glb'), host = document.getElementById('cad-stage');
  if (!url || !host || stop) return;
  const [THREE, { OrbitControls }, { GLTFLoader }] = await Promise.all([import('three'), import('three/examples/jsm/controls/OrbitControls.js'), import('three/examples/jsm/loaders/GLTFLoader.js')]);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 1, 20000);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); host.append(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x888899, 1.6)); const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(300, 600, 400); scene.add(sun);
  const controls = new OrbitControls(cam, renderer.domElement); controls.enableDamping = true;
  const fit = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(fit); ro.observe(host); fit();
  let raf = 0, live = true; const tick = () => { if (!live) return; controls.update(); renderer.render(scene, cam); raf = requestAnimationFrame(tick); };
  stop = () => { live = false; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); renderer.domElement.remove(); stop = null; };
  try {
    const { scene: model } = await new GLTFLoader().loadAsync(url);
    if (!live) return;
    scene.add(model); const box = new THREE.Box3().setFromObject(model), c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length();
    controls.target.copy(c); cam.position.copy(c).add(new THREE.Vector3(0.9, 0.6, 1.2).multiplyScalar(r * 0.9)); cam.far = r * 10; cam.updateProjectionMatrix();
    document.getElementById('cad-note')?.remove(); tick();
  } catch { if (host.isConnected) host.insertAdjacentHTML('afterbegin', '<p class="muted" role="alert">The model did not load. Download the STEP file instead.</p>'); }
}
export function hide() { stop?.(); }
