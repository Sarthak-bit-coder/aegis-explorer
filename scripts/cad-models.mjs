// Turns the CAD assembly (cad/out/glb/aegis-full-assembly.glb, millimetres, floor at y = 0) into one model per website part in
// public/models, with the site's own material names, and writes src/data/cad.json: where each part sits and where a module sits
// when it is latched or waiting in a cup. Run: npm run cad. Nothing here changes a shape.
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const SRC = 'cad/out/glb/aegis-full-assembly.glb', OUT = 'public/models';
const CAROUSEL = [-137, 0, 0]; // the disc turns about this line, so its parts keep their origin there

// site part id -> [home, CAD parts]. A name ending in * takes every CAD part that starts with it.
const DOCK = {
  base: [[-40, 0, 0], 'base'], deck: [[0, 380, 0], 'deck'], 'deck-posts': [[0, 20, 0], 'post0 post1 post2 post3'], 'corner-brackets': [[0, 20, 0], 'corner*'],
  'lift-motor': [[110, 20, 0], 'lift-motor'], 'lift-motor-bracket': [[110, 20, 0], 'lift-motor-bracket'], 'rod-holders': [[110, 20, 0], 'rod-foot* rod-top*'], 'smooth-rods': [[110, 20, 0], 'rod-a rod-b'],
  'limit-switches': [[110, 20, 0], 'switch-* stop-*'], 'lift-carriage': [[0, 0, 0], 'carriage nut-bracket lead-nut bearing-a* bearing-b*'], 'load-cell': [[0, 0, 0], 'load-cell hx711 tape-hx711'], 'load-cell-mount': [[0, 0, 0], 'platform'],
  'carousel-motor-bracket': [CAROUSEL, 'cage'], 'carousel-motor': [CAROUSEL, 'carousel-motor'], 'turntable-bearing': [CAROUSEL, 'bearing-low bearing-high'], 'carousel-disc': [CAROUSEL, 'disc hub'], 'slot-cups': [CAROUSEL, 'cup* charge-post* pogo*'], 'carousel-index': [[0, 0, 0], 'index-*'],
  'controller-tray': [[205, 20, 0], 'elec-tray'], controller: [[205, 20, 0], 'controller perfboard'], 'driver-boards': [[205, 20, 0], 'driver*'], buck: [[205, 20, 0], 'buck'], 'power-jack': [[205, 20, 0], 'dc-jack'], 'cable-clips': [[0, 20, 0], 'clip*'],
  'nfc-mount': [[0, 380, 0], 'nfc-bracket'], 'nfc-reader': [[0, 380, 0], 'nfc-reader'], 'release-pin-holder': [[0, 386, 0], 'release-post'], 'release-pin': [[0, 478, -79], 'release-servo release-finger'], funnel: [[0, 386, 0], 'guide*'],
  'enclosure-panels': [[0, 20, 0], 'panel-back panel-foot* panel-button*'], 'front-door': [[0, 20, 0], 'panel-front'],
  'adapter-plate': [[0, 0, 0], 'leg* foot* latch-core latch-spring'], 'latch-slide': [[0, 0, 0], 'latch-slide'], 'drone-saddle': [[0, 0, 0], 'saddle-x10 pad*'], 'm4td-saddle': [[0, -386, 0], 'saddle-m4td'], 'any-saddle': [[0, -386, 0], 'saddle-any'],
};
// The Drone page shows the same mount standing on the floor, 386 mm (the top of the deck) lower: site part id -> the model it reuses.
const REUSE = { 'drone-plate': 'adapter-plate', 'drone-slide': 'latch-slide', 'x10-saddle': 'drone-saddle' };
const CART = { 'cart-shell-lower': 'mod-tub', 'cart-shell-upper': 'mod-lid', 'cart-cradle': 'mod-frame', 'cart-hook': 'mod-latch', 'cart-servo': 'mod-servo', 'cart-lipo': 'mod-lipo tape-lipo', 'cart-charger': 'mod-charger tape-charger',
  'cart-esp32': 'mod-esp32 tape-esp32', 'cart-switch': 'mod-switch', 'cart-nfc-tag': 'mod-tag', 'cart-leds': 'mod-led*', pouch: 'mod-pouch' };
// Colours in the assembly -> the site's shared materials, then the parts that need their own look.
const BY_COLOUR = { '205,170,120': 'ply', '190,150,100': 'ply', '225,228,232': 'pla', '60,105,190': 'petg', '150,156,163': 'steel', '205,165,70': 'brass', '45,47,52': 'chip', '35,120,70': 'pcb', '40,90,200': 'servoBlue', '190,220,235': 'acrylic', '200,60,50': 'ledRed', '60,170,80': 'ledGreen' };
const OWN = [[/^panel-back/, 'panel'], [/^(latch-slide|release-finger|mod-latch)/, 'petgRed'], [/^mod-pouch/, 'silicone'], [/^mod-tag/, 'white'], [/^(tape|pad)/, 'rubber'], [/^mod-lipo/, 'foil'], [/^(hx711)/, 'pcb'], [/^(lift|carousel)-motor$/, 'aluDark'], [/^elec-tray/, 'pla']];

const boxOf = (geos) => { const b = new THREE.Box3(); for (const g of geos) { g.computeBoundingBox(); b.union(g.boundingBox); } return b; };
const bytes = readFileSync(SRC), jsonLen = bytes.readUInt32LE(12), doc = JSON.parse(bytes.subarray(20, 20 + jsonLen)), bin = bytes.subarray(28 + jsonLen);
const read = (i) => {
  const a = doc.accessors[i], v = doc.bufferViews[a.bufferView], T = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], n = a.count * (a.type === 'VEC3' ? 3 : 1);
  const at = (v.byteOffset || 0) + (a.byteOffset || 0); return new T(bin.buffer.slice(bin.byteOffset + at, bin.byteOffset + at + n * T.BYTES_PER_ELEMENT));
};
const nodes = new Map(doc.nodes.filter((n) => n.mesh !== undefined).map((n) => {
  const prim = doc.meshes[n.mesh].primitives[0], geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(read(prim.attributes.POSITION), 3)); geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(read(prim.indices)), 1));
  const m = new THREE.Matrix4(); if (n.matrix) m.fromArray(n.matrix); else if (n.translation) m.makeTranslation(...n.translation); geo.applyMatrix4(m);
  const colour = doc.materials[prim.material]?.pbrMetallicRoughness.baseColorFactor.slice(0, 3).map((c) => Math.round(c * 255)).join(',');
  return [n.name, { geo, mat: OWN.find(([re]) => re.test(n.name))?.[1] || BY_COLOUR[colour] || 'steel' }];
}));
// The 4TD's saddle and the universal one are not in the assembly. Their print files lie the same way as the X10's, so they go in its place.
for (const [file, node] of [['saddle-dji-matrice-4td', 'saddle-m4td'], ['saddle-universal', 'saddle-any']]) {
  const s = readFileSync(`cad/out/stl/${file}.stl`), n = s.readUInt32LE(80), v = new Float32Array(n * 9), at = new THREE.Vector3();
  for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) v[i * 9 + k] = s.readFloatLE(84 + i * 50 + 12 + k * 4);
  boxOf([nodes.get('saddle-x10').geo]).getCenter(at);
  const raw = new THREE.BufferGeometry(); raw.setAttribute('position', new THREE.BufferAttribute(v, 3)); raw.applyMatrix4(new THREE.Matrix4().set(0, 1, 0, 0, 0, 0, -1, 0, -1, 0, 0, 0, 0, 0, 0, 1));
  const c = boxOf([raw]).getCenter(new THREE.Vector3()); raw.translate(at.x - c.x, at.y - c.y, at.z - c.z); nodes.set(node, { geo: mergeVertices(raw, 1e-3), mat: 'petg' });
}
const names = [...nodes.keys()], pick = (list, suffix = '') => list.split(' ').flatMap((s) => { const hit = names.filter((n) => (s.endsWith('*') ? n.startsWith(s.slice(0, -1)) : n === s + suffix) && n.endsWith(suffix)); if (!hit.length) throw new Error(`no CAD part ${s}${suffix}`); return hit; });

/** The screws are one mesh in the assembly: split it into single screws. */
const screws = (() => {
  const g = mergeVertices(nodes.get('screws').geo, 1e-3), ix = g.index.array, up = Array.from({ length: g.attributes.position.count }, (_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < ix.length; i += 3) { up[root(ix[i])] = root(ix[i + 1]); up[root(ix[i + 1])] = root(ix[i + 2]); }
  const by = new Map(); for (let i = 0; i < ix.length; i += 3) { const r = root(ix[i]); if (!by.has(r)) by.set(r, []); by.get(r).push(ix[i], ix[i + 1], ix[i + 2]); }
  return [...by.values()].map((t) => { const s = new THREE.BufferGeometry(); s.setAttribute('position', g.attributes.position); s.setIndex(t); const flat = mergeVertices(s.toNonIndexed(), 1e-3); return { geo: flat, at: boxOf([flat]).getCenter(new THREE.Vector3()) }; });
})();
/** A screw belongs to the smallest part whose box (grown 4 mm) holds its middle. */
function claim(groups) {
  const boxes = Object.entries(groups).map(([id, list]) => list.map((n) => { const b = boxOf([nodes.get(n).geo]).expandByScalar(4), s = b.getSize(new THREE.Vector3()); return { id, b, v: s.x * s.y * s.z }; })).flat().sort((a, b) => a.v - b.v), out = {};
  for (const s of screws) { if (s.used) continue; const hit = boxes.find((x) => x.b.containsPoint(s.at)); if (hit) { (out[hit.id] ||= []).push(s.geo); s.used = true; } }
  return out;
}

function write(id, list, extra, place) {
  const by = new Map(), put = (mat, geo) => { if (!by.has(mat)) by.set(mat, []); by.get(mat).push(toCreasedNormals(geo.clone().applyMatrix4(place), 0.6)); };
  for (const n of list) put(nodes.get(n).mat, nodes.get(n).geo);
  for (const g of extra || []) put('steel', g);
  const json = { asset: { version: '2.0', generator: 'aegis cad-models' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: id, children: [...by.keys()].map((_, i) => i + 1) }, ...[...by.keys()].map((m, i) => ({ name: m, mesh: i }))], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }] }, parts = [];
  let at = 0; const push = (arr, target, acc) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - b.length % 4) % 4; json.bufferViews.push({ buffer: 0, byteOffset: at, byteLength: b.length, target }); json.accessors.push({ bufferView: json.bufferViews.length - 1, ...acc }); parts.push(b, Buffer.alloc(pad)); at += b.length + pad; return json.accessors.length - 1; };
  for (const [mat, geos] of by) {
    const g = mergeVertices(mergeGeometries(geos), 1e-3), p = g.attributes.position, b = boxOf([g]), n = p.count;
    const pos = push(p.array, 34962, { componentType: 5126, count: n, type: 'VEC3', min: b.min.toArray(), max: b.max.toArray() }), nor = push(g.attributes.normal.array, 34962, { componentType: 5126, count: n, type: 'VEC3' });
    const ix = n < 65536 ? Uint16Array.from(g.index.array) : Uint32Array.from(g.index.array), ind = push(ix, 34963, { componentType: n < 65536 ? 5123 : 5125, count: ix.length, type: 'SCALAR' });
    json.materials.push({ name: mat }); json.meshes.push({ primitives: [{ attributes: { POSITION: pos, NORMAL: nor }, indices: ind, material: json.materials.length - 1 }] });
  }
  json.buffers[0].byteLength = at; let head = Buffer.from(JSON.stringify(json)); head = Buffer.concat([head, Buffer.alloc((4 - head.length % 4) % 4, 32)]);
  const h = Buffer.alloc(20), c = Buffer.alloc(8); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + head.length + at, 8); h.writeUInt32LE(head.length, 12); h.write('JSON', 16); c.writeUInt32LE(at, 0); c.write('BIN\0', 4);
  writeFileSync(`${OUT}/${id}.glb`, Buffer.concat([h, head, c, ...parts])); return 28 + head.length + at;
}

// A module's own frame: origin 30 mm above the tub's floor, long side along x. The assembly has it latched (turned) and in four cups.
const frameOf = (suffix) => {
  const c = boxOf([nodes.get(`mod-tub${suffix}`).geo]), lid = nodes.get(`mod-lid${suffix}`), lipo = boxOf([nodes.get(`mod-lipo${suffix}`).geo]).getCenter(new THREE.Vector3()), tub = c.getCenter(new THREE.Vector3());
  return { at: [tub.x, c.min.y + 30, tub.z], toLipo: Math.atan2(-(lipo.z - tub.z), lipo.x - tub.x), lid };
};
// The two brass screws through the tub floor are the charge contacts: a part of their own.
const contacts = (list) => { const is = (g) => { const c = boxOf([g.clone().applyMatrix4(inv)]).getCenter(new THREE.Vector3()); return Math.abs(c.x - 60.4) < 1 && Math.abs(Math.abs(c.z) - 12) < 1; }; const hit = list.filter(is); for (const g of hit) list.splice(list.indexOf(g), 1); return hit; };
const round = (a) => a.map((x) => +x.toFixed(2)), lipoLocal = Math.atan2(-17.2, 29), latched = frameOf('-drone'), turn = (f) => { const a = f.toLipo - lipoLocal; return +Math.atan2(Math.sin(a), Math.cos(a)).toFixed(4); };
const cad = { _about: 'Written by scripts/cad-models.mjs from cad/out. Millimetres, floor at y = 0.', homes: {}, files: REUSE, module: { latched: { at: round(latched.at), turn: turn(latched) }, cups: [1, 2, 3, 4].map((i) => { const f = frameOf(`-cup${i}`); return { slot: i, at: round(f.at), turn: turn(f) }; }) } };
let total = 0;
const inv = new THREE.Matrix4().makeTranslation(...latched.at).multiply(new THREE.Matrix4().makeRotationY(turn(latched))).invert();
const cart = Object.fromEntries(Object.entries(CART).map(([id, l]) => [id, pick(l.replaceAll('mod-led*', 'mod-led0 mod-led1'), '-drone')])), dock = Object.fromEntries(Object.entries(DOCK).map(([id, [, l]]) => [id, pick(l)]));
const cartScrews = claim(cart); claim(Object.fromEntries([1, 2, 3, 4].map((i) => [i, pick('mod-tub mod-lid mod-frame', `-cup${i}`)])));
const dockScrews = claim(dock);
for (const [id, list] of Object.entries(cart)) { cad.homes[id] = [0, 0, 0]; if (id === 'cart-cradle') { nodes.set('contacts', { geo: mergeGeometries(contacts(cartScrews[id])), mat: 'brass' }); cad.homes['cart-pogo-pads'] = [0, 0, 0]; total += write('cart-pogo-pads', ['contacts'], [], inv); } total += write(id, list, cartScrews[id], inv); }
for (const [id, list] of Object.entries(dock)) { const home = DOCK[id][0]; cad.homes[id] = home; total += write(id, list, dockScrews[id], new THREE.Matrix4().makeTranslation(...(/^(m4td|any)-saddle$/.test(id) ? [0, 0, 0] : home.map((x) => -x)))); }
for (const id of Object.keys(REUSE)) cad.homes[id] = [0, -386, 0];
writeFileSync('src/data/cad.json', JSON.stringify(cad, null, 1) + '\n');
console.log(`${Object.keys(cad.homes).length} models, ${(total / 1e6).toFixed(2)} MB; screws without a part: ${screws.filter((s) => !s.used).length} of ${screws.length}`); console.log(JSON.stringify(cad.module));
const used = new Set([...Object.values(dock), ...Object.values(cart)].flat()); console.log('CAD parts in no model:', names.filter((n) => !used.has(n) && !['screws', 'contacts'].includes(n) && !/-cup\d$/.test(n)).join(' ') || 'none');

// The print list: the slicer's own grams and times from cad/out/print.json, with the site's ids. file -> [id, goes in, 3D parts].
const PRINTS = {
  'corner-bracket': ['p-corners', 'Dock', 'corner-brackets'], 'end-stop-post-bottom': ['p-stop-bottom', 'Dock', 'limit-switches'], 'end-stop-post-top': ['p-stop-top', 'Dock', 'limit-switches'], 'lift-motor-bracket': ['p-lift-bracket', 'Dock', 'lift-motor-bracket'],
  'rod-clamp-bottom': ['p-rod-bottom', 'Dock', 'rod-holders'], 'rod-clamp-top': ['p-rod-top', 'Dock', 'rod-holders'], 'lead-nut-bracket': ['p-nut-bracket', 'Dock', 'lift-carriage'], 'lift-carriage': ['p-carriage', 'Dock', 'lift-carriage'], 'lift-platform': ['p-platform', 'Dock', 'load-cell-mount'],
  'nfc-reader-bracket': ['p-nfc', 'Dock', 'nfc-mount'], 'carousel-hub': ['p-hub', 'Dock', 'carousel-disc'], 'carousel-index-post': ['p-index-post', 'Dock', 'carousel-index'], 'carousel-stand': ['p-stand', 'Dock', 'carousel-motor-bracket'], 'index-plunger': ['p-plunger', 'Dock', 'carousel-index'], 'index-pull-knob': ['p-knob', 'Dock', 'carousel-index'],
  'carousel-cup': ['p-cups', 'Dock', 'slot-cups'], 'carousel-disc': ['p-disc', 'Dock', 'carousel-disc'], 'charge-post': ['p-charge-post', 'Dock', 'slot-cups'], 'cable-clip': ['p-clips', 'Dock', 'cable-clips'], 'electronics-tray': ['p-elec-tray', 'Dock', 'controller-tray'], 'landing-corner-guide': ['p-guides', 'Dock', 'funnel'],
  'release-finger': ['p-finger', 'Dock', 'release-pin'], 'release-servo-post': ['p-release-post', 'Dock', 'release-pin-holder'], 'panel-foot-3-mm': ['p-foot-3', 'Dock', 'front-door'], 'panel-foot-6-mm': ['p-foot-6', 'Dock', 'enclosure-panels'], 'panel-turn-button-3-mm': ['p-button-3', 'Dock', 'front-door'], 'panel-turn-button-6-mm': ['p-button-6', 'Dock', 'enclosure-panels'],
  'module-lid': ['p-lid', 'Cartridge', 'cart-shell-upper'], 'module-tub': ['p-tub', 'Cartridge', 'cart-shell-lower'], 'pouch-frame': ['p-cradle', 'Cartridge', 'cart-cradle'], 'pouch-latch-arm': ['p-hook', 'Cartridge', 'cart-hook'],
  'lite-module-basket': ['p-lite-basket', 'Cartridge', ''],
  'drone-mount-latch-core': ['p-mount-core', 'Drone', 'adapter-plate drone-plate'], 'latch-slide': ['p-latch-slide', 'Drone', 'latch-slide drone-slide'], 'mount-foot': ['p-mount-foot', 'Drone', 'adapter-plate drone-plate'],
  'saddle-skydio-x10': ['p-saddle-x10', 'Drone', 'drone-saddle x10-saddle'], 'saddle-dji-matrice-4td': ['p-saddle-m4td', 'Drone', 'm4td-saddle'], 'saddle-universal': ['p-saddle-any', 'Drone', 'any-saddle'],
};
const STRONG = /^(lift-carriage|module-lid|drone-mount-latch-core|latch-slide)$/; // 4 walls and 40 % infill, see cad/PRINT-LIST.md
const printed = JSON.parse(readFileSync('cad/out/print.json', 'utf8')).map((p) => {
  const file = p.file.replace('.stl', ''), [id, goesIn, meshes] = PRINTS[file] || (() => { throw new Error(`print file ${file} has no site id`); })();
  return { id, name: p.name, goesIn, qty: p.qty, material: p.mat, grams: p.slice.grams, time: p.slice.time, size: p.size, longest: Math.max(...p.size), wave: p.step, support: p.support, ...(STRONG.test(file) && { strong: true }), ...(/4td|universal/.test(file) && { optional: true }), file, meshIds: meshes.split(' ').filter(Boolean) };
}).sort((a, b) => a.wave - b.wave);
writeFileSync('src/data/prints.json', JSON.stringify(printed, null, 2) + '\n');
const weigh = (m) => Math.round(printed.filter((p) => p.material === m).reduce((n, p) => n + p.qty * p.grams, 0)); console.log(`${printed.length} print files, ${weigh('PLA')} g PLA, ${weigh('PETG')} g PETG`);
