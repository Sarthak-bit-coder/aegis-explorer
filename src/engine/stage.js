import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function hasWebGL() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

const PRESETS = { '3D': [1, 0.62, 1.25], Front: [0, 0.08, 1], Side: [1, 0.08, 0], Top: [0, 1, 0.001] };

// Grid drawn in a shader so it fades out with distance instead of ending at a hard edge.
function fadingGrid(size) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { col: { value: new THREE.Color(0x888888) }, cell: { value: size / 20 }, fade: { value: size * 1.6 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 col; uniform float cell; uniform float fade; varying vec3 vW;
      float grid(float c){ vec2 p = vW.xz / c; vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p); return 1.0 - min(min(g.x, g.y), 1.0); }
      void main(){ float a = max(grid(cell) * 0.35, grid(cell * 5.0) * 0.7);
        a *= 1.0 - smoothstep(0.25, 1.0, length(vW.xz) / fade);
        if (a < 0.01) discard; gl_FragColor = vec4(col, a * 0.55); }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size * 4, size * 4), mat);
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = -1;
  return m;
}

/**
 * One WebGL view. `size` is the rough model size in mm; it scales lights, shadows and camera distance.
 */
export function createViewer(host, { size = 300, target = [0, 0, 0], floorY = 0, label = '3D model' } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoft is deprecated in this three version; shadow.radius softens
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  host.prepend(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  // Reflections are built after the page has painted: this step is slow on weak GPUs.
  setTimeout(() => { scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose(); });
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(32, 1, 1, Math.max(6000, size * 14));
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = size * 0.35;
  controls.maxDistance = size * 9;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.target.set(...target);
  const home = new THREE.Vector3(...target);
  const base = size * 2.4;
  let dist = base; // resize() moves it back on a narrow screen, so the sides are not cut off
  camera.position.copy(home).add(new THREE.Vector3(...PRESETS['3D']).normalize().multiplyScalar(dist));

  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(size * 0.8, size * 2.2, size * 1.1);
  key.target.position.copy(home);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: size * 6 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.6;
  key.shadow.radius = 6;
  scene.add(key, key.target);
  // Studio-style depth without extra shadow maps: a cool fill from the opposite side and a rim from behind that lifts edges.
  const fill = new THREE.DirectionalLight(0xbcd0ff, 0.55);
  fill.position.set(-size * 1.4, size * 0.9, size * 0.6);
  const rim = new THREE.DirectionalLight(0xffffff, 0.9);
  rim.position.set(-size * 0.4, size * 1.4, -size * 1.8);
  fill.target.position.copy(home); rim.target.position.copy(home);
  scene.add(fill, fill.target, rim, rim.target);

  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(size * 5, size * 5), new THREE.ShadowMaterial({ opacity: 0.22 }));
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = floorY;
  catcher.receiveShadow = true;
  const grid = fadingGrid(size);
  grid.position.y = floorY + 0.05;
  scene.add(catcher, grid);

  const content = new THREE.Group();
  scene.add(content);

  const paintTheme = () => {
    const dark = getComputedStyle(document.documentElement).colorScheme.includes('dark');
    grid.material.uniforms.col.value.set(dark ? 0x9aa3ab : 0x6b737b);
    catcher.material.opacity = dark ? 0.45 : 0.22;
  };
  addEventListener('themechange', paintTheme);
  paintTheme();

  let goal = null;
  function glide(pos, tgt) {
    if (reducedMotion()) { camera.position.copy(pos); controls.target.copy(tgt); goal = null; return; }
    goal = { pos: pos.clone(), tgt: tgt.clone() };
  }
  function preset(name) {
    glide(home.clone().add(new THREE.Vector3(...PRESETS[name]).normalize().multiplyScalar(dist)), home);
  }
  function focus(object) {
    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty()) return;
    const c = box.getCenter(new THREE.Vector3());
    const r = Math.max(box.getSize(new THREE.Vector3()).length(), size * 0.25);
    const dir = camera.position.clone().sub(controls.target).normalize();
    glide(c.clone().add(dir.multiplyScalar(Math.min(r * 2.2, dist))), c);
  }
  // Keep the view direction, move back from the model centre (used when exploding).
  function fit(scale = 1) {
    const dir = camera.position.clone().sub(controls.target).normalize();
    const tgt = home.clone().add(new THREE.Vector3(0, (scale - 1) * size * 0.4, 0));
    glide(tgt.clone().add(dir.multiplyScalar(dist * scale)), tgt);
  }
  function zoom(k) {
    const tgt = goal?.tgt || controls.target, off = (goal?.pos || camera.position).clone().sub(tgt);
    glide(off.setLength(THREE.MathUtils.clamp(off.length() * k, controls.minDistance, controls.maxDistance)).add(tgt), tgt);
  }
  controls.addEventListener('start', () => { goal = null; });

  const ticks = new Set();
  let running = false, last = 0;
  // Auto quality: if the average frame takes longer than ~33 ms (under 30 fps) for 2 s, turn off
  // shadows and render at 1x pixel ratio. Runs once per viewer; a note tells the viewer it happened.
  let slow = 0, sampled = 0, reduced = false;
  const badge = Object.assign(document.createElement('p'), { className: 'quality', hidden: true, textContent: 'Reduced detail for speed' });
  host.append(badge);
  function checkQuality(dt) {
    if (reduced || dt <= 0) return;
    sampled++;
    slow = dt > 1 / 30 ? slow + 1 : Math.max(0, slow - 2);
    if (sampled > 60 && slow > 120) {
      reduced = true;
      key.castShadow = false;
      catcher.visible = false;
      renderer.setPixelRatio(1);
      resize();
      badge.hidden = false;
    }
  }
  function frame(t) {
    if (!running) return;
    if (host.classList.contains('loading')) { requestAnimationFrame(frame); return; } // no drawing while parts build
    const dt = Math.min((t - (last || t)) / 1000, 0.05);
    last = t;
    if (goal) {
      const k = 1 - Math.pow(0.0015, dt);
      camera.position.lerp(goal.pos, k);
      controls.target.lerp(goal.tgt, k);
      if (camera.position.distanceTo(goal.pos) < 0.5) goal = null;
    }
    checkQuality(dt);
    for (const f of ticks) f(dt, t);
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const next = base * Math.max(1, (1.25 * h) / w);
    camera.position.sub(controls.target).multiplyScalar(next / dist).add(controls.target);
    if (goal) goal.pos.sub(goal.tgt).multiplyScalar(next / dist).add(goal.tgt);
    dist = next;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);

  host.classList.add('loading'); // CSS shows a note until the parts are built
  return {
    loaded: () => host.classList.remove('loading'),
    THREE, renderer, scene, camera, controls, content, canvas, size, home,
    preset, focus, glide, fit, zoom,
    onFrame: (f) => (ticks.add(f), () => ticks.delete(f)),
    start() { if (running) return; resize(); running = true; last = 0; requestAnimationFrame(frame); },
    stop() { running = false; },
  };
}

export const PRESET_NAMES = Object.keys(PRESETS);
