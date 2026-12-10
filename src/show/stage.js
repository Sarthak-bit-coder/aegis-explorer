// The 3D stage behind both homepages, turned by scrolling: the dock (company page) or one module that comes apart (Aegis page). It draws only while something is changing and on screen.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const BASE = import.meta.env.BASE_URL, loader = new GLTFLoader(), cache = new Map();
const get = (id) => { if (!cache.has(id)) { const p = loader.loadAsync(`${BASE}show/${id}.glb`).then((g) => g.scene.children[0]); p.catch(() => cache.delete(id)); cache.set(id, p); } return cache.get(id); };
const POUCH = [0x2f6fd6, 0x2a9d5c, 0xf2a516], FITS = { x10: 'module-std', m4td: 'module-light' };

/** One pose per chapter. az/el: camera angles in degrees. at: point looked at (mm). w/h: how much must stay in view. side: 1 leaves room for text on the left (below, on phones). tight: more text, so a smaller model on phones. */
export const POSES = [
  { az: 32, el: 13, at: [-20, 335, 0], w: 900, h: 830, side: 1, lift: 1 },
  { az: -24, el: 9, at: [-20, 335, 0], w: 900, h: 830, side: 1, lift: 0 },
  { az: -66, el: 6, at: [-10, 335, 0], w: 960, h: 830, side: 1, lift: 1 },
  { az: -205, el: 14, at: [0, 385, 0], w: 980, h: 1000, side: 1, tight: 1, lift: 1 },
  { az: -328, el: 10, at: [-20, 330, 0], w: 1000, h: 900, side: 0, lift: 1 },
];
/** The Aegis page. open: 0 closed, 1 pulled apart. light: 0 the deep pouch, 1 the shallow one. */
const MODULE_POSES = [
  { az: 34, el: 14, at: [0, -14, 0], w: 250, h: 215, side: 1, open: 0 },
  { az: -20, el: 8, at: [0, -24, 0], w: 260, h: 470, side: 1, open: 1 },
  { az: -158, el: 24, at: [0, 4, 0], w: 235, h: 250, side: 1, open: 1 },
  { az: -330, el: 12, at: [0, -14, 0], w: 250, h: 215, side: 1, tight: 1, open: 0 },
  { az: -412, el: 8, at: [0, -14, 0], w: 260, h: 230, side: 0, open: 0 },
];
const WIDE = { guardian: { w: 2.3, h: 1.5, up: 90 } };
const lerp = (a, b, k) => a + (b - a) * k, rad = Math.PI / 180;

function acrylic(root) {
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xd9ecff, roughness: .03, metalness: 0, transparent: true, opacity: .13, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.6, depthWrite: false, side: THREE.DoubleSide });
  const edge = new THREE.MeshStandardMaterial({ color: 0xcdeaff, emissive: 0x8fd0ff, emissiveIntensity: .35, transparent: true, opacity: .75, roughness: .2, depthWrite: false });
  root.traverse((o) => { if (!o.isMesh) return; const n = o.material.name; if (n === 'acrylic') { o.material = glass; o.renderOrder = 3; } else if (n === 'acrylicEdge') { o.material = edge; o.renderOrder = 4; } else o.castShadow = o.receiveShadow = true; });
}
function floor(OFFSET) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), f = g.createRadialGradient(256, 256, 20, 256, 256, 256);
  f.addColorStop(0, 'rgba(96,116,150,.62)'); f.addColorStop(.45, 'rgba(48,60,84,.34)'); f.addColorStop(1, 'rgba(8,11,18,0)'); g.fillStyle = f; g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1500, 64), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  // A soft patch right under the dock. Real cast shadows of the frame and propellers looked like stray branches on the floor.
  const c2 = document.createElement('canvas'); c2.width = c2.height = 256; const q = c2.getContext('2d'); q.filter = 'blur(22px)'; q.fillStyle = 'rgba(2,4,9,.9)'; q.fillRect(58, 58, 140, 140);
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(1000, 860), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c2), transparent: true, depthWrite: false }));
  glow.rotation.x = patch.rotation.x = -Math.PI / 2; glow.position.y = -3; patch.position.set(OFFSET, -1.5, 0); patch.renderOrder = 1; const r = new THREE.Group(); r.name = 'floor'; r.add(glow, patch); return r;
}

export async function createStage(host, { still = false, alphaOnly = false, keep = false, subject = 'dock' } = {}) {
  const poses = subject === 'dock' ? POSES : MODULE_POSES, size = subject === 'dock' ? 1 : .28; // size: the module is small, so light and floor shrink with it
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: keep });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement; canvas.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 50, 20000), pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .62; pm.dispose();
  const key = new THREE.DirectionalLight(0xfff4e8, 2.6); key.position.set(700, 1500, 900); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.normalBias = 1.2; key.shadow.bias = -.0005;
  Object.assign(key.shadow.camera, { left: -900 * size, right: 900 * size, top: 900 * size, bottom: -900 * size, near: 100, far: 4000 });
  const rim = new THREE.DirectionalLight(0x9fc4ff, 2.2); rim.position.set(-900, 700, -1100);
  const warm = new THREE.DirectionalLight(0xff8a4d, .7); warm.position.set(-1000, 200, 700);
  scene.add(key, rim, warm);

  const shade = (m) => m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const at = await (subject === 'dock' ? dockSubject : moduleSubject)({ scene, shade, alphaOnly });

  const now = { az: poses[0].az, el: 0, x: 0, y: 0, z: 0, w: 0, h: 0, side: 1, tight: 0, lift: 1, zoomW: 1, zoomH: 1, up: 0, fly: 1, yaw: 0, open: 0, light: 0 }, goal = { ...now, fly: 0 };
  let W = 0, H = 0, showing = true, running = false, last = 0, first = true, dead = false, slow = 0, lite = false;

  function pose(p) { // p: 0 at the first chapter, 1 at the second, and so on
    const n = poses.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(p))), f = Math.min(1, Math.max(0, p - i)), k = f * f * (3 - 2 * f), a = poses[i], b = poses[i + 1];
    for (const q of ['el', 'w', 'h', 'side', 'lift', 'tight', 'open']) goal[q] = lerp(a[q] || 0, b[q] || 0, k);
    goal.az = lerp(a.az, b.az, lerp(f, k, .5)); [goal.x, goal.y, goal.z] = a.at.map((v, j) => lerp(v, b.at[j], k));
    wake();
  }
  function apply() {
    const s = now, wide = W / H > .95, zw = s.zoomW, zh = s.zoomH;
    const t = Math.tan(camera.fov * rad / 2), room = wide ? lerp(.92, .62, s.side) : .94, tall = wide ? .8 : lerp(.8, .47, s.side) - .13 * s.tight;
    const dist = Math.max(s.h * zh / (2 * t * tall), s.w * zw / (2 * t * (W / H) * room)), az = (s.az + s.yaw) * rad, el = s.el * rad;
    const c = new THREE.Vector3(s.x, s.y + s.up, s.z);
    camera.position.set(c.x + Math.sin(az) * Math.cos(el) * dist, c.y + Math.sin(el) * dist, c.z + Math.cos(az) * Math.cos(el) * dist); camera.lookAt(c);
    // Text sits on the left on wide screens and below on phones, so the model is centred in the space that is left.
    camera.setViewOffset(W, H, wide ? -W * .175 * s.side : 0, wide ? -H * .03 : H * (lerp(-.02, .2, s.side) + .07 * s.tight), W, H);
    at.apply(s);
  }
  const RATE = { fly: 5.5, yaw: 9 };
  function frame(t) {
    if (!running || dead) return;
    const gap = last ? t - last : 16, dt = Math.min(.25, gap / 1000); last = t;
    // A slow graphics chip gets fewer pixels and no shadows instead of a stutter.
    slow = gap > 45 ? slow + 1 : Math.max(0, slow - 1); if (slow > 8 && !lite) { lite = true; renderer.shadowMap.enabled = false; scene.traverse((o) => { if (o.isMesh) o.material.needsUpdate = true; }); resize(); } let moving = false;
    for (const k in now) { const d = goal[k] - now[k]; if (Math.abs(d) < (k === 'fly' || k === 'lift' || k === 'side' || k === 'open' || k === 'light' || k.length === 1 && 'rgb'.includes(k) || k.startsWith('zoom') ? .0008 : .02)) { now[k] = goal[k]; continue; } moving = true; now[k] += still || first ? d : d * (1 - Math.exp(-dt * (RATE[k] || 6.5))); }
    first = false;
    if (at.step?.(now, goal, canvas)) moving = true;
    apply(); renderer.render(scene, camera); canvas.dataset.frames = +(canvas.dataset.frames || 0) + 1;
    if (moving && showing) requestAnimationFrame(frame); else { running = false; last = 0; canvas.dataset.active = '0'; }
  }
  function wake() { if (!running && showing && W && !dead) { running = true; last = 0; canvas.dataset.active = '1'; requestAnimationFrame(frame); } }
  function resize() { W = host.clientWidth; H = host.clientHeight; if (!W || !H) return; renderer.setPixelRatio(lite ? Math.min(1, devicePixelRatio) : Math.min(devicePixelRatio, W < 700 ? 1.75 : 2)); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); wake(); }
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([e]) => { showing = e.isIntersecting && !document.hidden; wake(); }).observe(host);
  document.addEventListener('visibilitychange', () => { showing = !document.hidden && host.getBoundingClientRect().bottom > 0 && host.getBoundingClientRect().top < innerHeight; wake(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; host.classList.remove('live'); }); // the picture underneath comes back
  // Drag sideways to turn it by hand; up and down still scrolls the page.
  let grab = null;
  canvas.addEventListener('pointerdown', (e) => { grab = [e.clientX, goal.yaw]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (grab) { goal.yaw = grab[1] - (e.clientX - grab[0]) * .35; wake(); } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { grab = null; });

  const ctl = { now, goal, wake, still, canvas, gone: () => dead };
  await at.start?.(ctl); host.append(canvas); resize();
  return { pose, setDrone: (id) => at.setDrone(id, ctl), setModule: (colour, light) => at.setModule(colour, light, ctl), turn: (d) => { goal.yaw += d; wake(); }, canvas, renderer };
}

/** The dock with a drone on top. */
async function dockSubject({ scene, shade, alphaOnly }) {
  const [dock, mod] = await Promise.all([get('dock'), get('module-std')]), D = dock.userData;
  acrylic(dock); scene.add(dock); if (!alphaOnly) scene.add(floor(D.offsetX));
  const part = (n) => dock.getObjectByName(n), lift = part('lift'), car = part('carousel'), liftY = lift.position.y;
  shade(mod);
  const colour = (src, hex) => { const c = src.clone(); c.traverse((o) => { if (o.isMesh && o.material.name === 'pouch') { o.material = o.material.clone(); o.material.color.setHex(hex); } }); return c; };
  D.slots.forEach(([x, z, ry], i) => { const c = colour(mod, POUCH[i]); c.position.set(x, D.slotY, z); c.rotation.set(0, ry, 0); car.add(c); });
  const held = new THREE.Group(); held.rotation.y = Math.PI / 2; held.add(mod.clone()); scene.add(held);
  const sky = new THREE.Group(); scene.add(sky); // the drone on show
  const spin = []; let drone = null, wanted = null, ask = 0;
  const me = {
    apply(s) {
      const up = drone && !FITS[drone] ? 0 : s.lift;
      lift.position.y = liftY + up * D.liftMax; held.position.y = lerp(D.slotY, D.loadedY, up);
      sky.position.y = D.bellyY + (FITS[drone] ? 0 : drone === 'guardian' ? 330 : 110) + s.fly * 420; sky.scale.setScalar(Math.max(.001, 1 - s.fly * .25)); sky.visible = s.fly < .98;
      for (const p of spin) p.rotation.y += p.userData.dir * s.fly * 1.1;
    },
    /** Swaps the drone while it is out of sight. True if it did. */
    step(now, goal, canvas) {
      if (!wanted || now.fly <= .97) return false;
      const { id, model, cart } = wanted; wanted = null; drone = id; sky.clear(); spin.length = 0; sky.add(model); held.clear(); held.add(cart || mod.clone());
      if (id === 'm4td') held.children[0].traverse((o) => { if (o.isMesh && o.material.name === 'pouch') o.material.color.setHex(POUCH[0]); });
      model.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; if (o.name.startsWith('prop')) spin.push(o); });
      const z = WIDE[id] || { w: 1, h: 1, up: 0 }; Object.assign(goal, { fly: 0, zoomW: z.w, zoomH: z.h, up: z.up }); canvas.dataset.drone = id;
      return true;
    },
    async setDrone(id, { now, goal, wake, still, gone }) {
      const mine = ++ask, [model, cart] = await Promise.all([get(id), FITS[id] ? get(FITS[id]) : null]); if (mine !== ask || gone()) return; // a later choice wins
      shade(model); wanted = { id, model, cart: cart?.clone() }; if (still || !drone) now.fly = 1; goal.fly = 1; wake();
    },
    start: (ctl) => me.setDrone('x10', ctl),
  };
  return me;
}

/** One module. Scrolling pulls it apart; picking an emergency changes the pouch colour and depth. */
async function moduleSubject({ scene, shade, alphaOnly }) {
  const mod = await get('module-open'), D = mod.userData, part = (n) => mod.getObjectByName(n), pouch = part('pouch');
  shade(mod); scene.add(mod); const parts = Object.keys(D.lift).map((n) => [part(n), part(n).position.y, D.lift[n]]), [deep, shallow] = [part('frameS'), part('frameL')];
  if (!alphaOnly) { const f = floor(0); f.scale.setScalar(.28); f.position.y = -95; f.name = 'floor'; scene.add(f); }
  const cloth = [], ground = scene.getObjectByName('floor'), PICK = new THREE.Color();
  pouch.traverse((o) => { if (o.isMesh && o.material.name === 'pouch') { o.material = o.material.clone(); cloth.push(o.material); } });
  return {
    apply(s) {
      for (const [o, y, mm] of parts) o.position.y = y + mm * s.open;
      pouch.scale.y = lerp(1, D.light, s.light); pouch.position.y += (D.pouchLightY - D.pouchY) * s.light;
      deep.visible = s.light < .5; shallow.visible = !deep.visible;
      if (ground) ground.position.y = -84 - 190 * s.open;
      for (const m of cloth) m.color.setRGB(s.r, s.g, s.b);
    },
    start({ now, goal }) { PICK.set(0xd33325); for (const k of ['r', 'g', 'b']) now[k] = goal[k] = PICK[k]; },
    setModule(colour, light, { goal, wake }) { PICK.set(colour); for (const k of ['r', 'g', 'b']) goal[k] = PICK[k]; goal.light = light ? 1 : 0; wake(); },
  };
}
