// Fit and clearance sweep, run in a browser by scripts/fit-check.mjs (the part models need a canvas for labels).
// Steps every mechanism through the eight swap steps and reports parts whose bounding boxes overlap.
// It is a bounding-box check, not CAD interference: rotated parts get loose boxes, so treat hits as "look here".
import * as THREE from 'three';
import { buildDockScene } from '../src/views/dockScene.js';
import { M } from '../src/engine/materials.js';

const WIRES = new Set(Object.entries(M).filter(([k]) => /^wire/.test(k)).map(([, v]) => v)); // cables flex and are not rigid parts

// Contacts that are meant to happen (a part sitting in, on or around another).
const ALLOW = [
  ['lift-carriage', 'load-cell'], ['lift-carriage', 'load-cell-mount'], ['load-cell', 'load-cell-mount'],
  ['lift-carriage', 'lead-screw'], ['lift-carriage', 'smooth-rods'], ['carousel-disc', 'slot-cups'], ['carousel-disc', 'turntable'],
  ['cartridge', 'slot-cups'], ['cartridge', 'carousel-disc'], ['cartridge', 'lift-carriage'], ['cartridge', 'load-cell'],
  ['arm', 'arm-servos'], ['arm', 'deck'], ['arm', 'funnel'], ['release-pin', 'release-pin-holder'],
  ['arm', 'x10'],                                   // the arms close on the drone's legs to centre it
  ['release-pin', 'cartridge'], ['release-pin', 'x10-bracket'], // the pin enters the catch window
  ['lift-carriage', 'limit-switches'],              // the carriage presses the bottom end stop
  ['cartridge', 'x10-bracket'], ['cartridge', 'funnel'], // a loaded cartridge latches under the bracket, inside the funnel ring
  ['carousel-disc', 'carousel-motor'],              // the motor shaft sits in the disc hub
];
// Parts that run across the whole dock have boxes as big as the dock, so a box test says nothing about them.
const SPANS = new Set(['wiring', 'cable-clips', 'corner-brackets', 'deck-posts', 'base', 'deck', 'x10-approx']);
const allowed = (a, b) => ALLOW.some(([x, y]) => (a.startsWith(x) && b.startsWith(y)) || (a.startsWith(y) && b.startsWith(x)));

export async function sweep(samples = 6) {
  const v = { content: new THREE.Group(), loaded() {} };
  const D = await buildDockScene(v);
  const up = D.liftMax, turn = -D.step, read = 148;
  const states = [
    { arms: 1, lift: 0, pin: 0, turn: 0, used: 'adapter', next: 1 },
    { arms: 0, lift: 0, pin: 0, turn: 0, used: 'adapter', next: 1 },
    { arms: 0, lift: up, pin: 1, turn: 0, used: 'adapter', next: 1 },
    { arms: 0, lift: 0, pin: 0, turn: 0, used: 'lift', next: 1 },
    { arms: 0, lift: 0, pin: 0, turn, used: 0, next: 1 },
    { arms: 0, lift: read, pin: 0, turn, used: 0, next: 'lift' },
    { arms: 0, lift: up, pin: 0, turn, used: 0, next: 'lift' },
    { arms: 1, lift: 0, pin: 0, turn, used: 0, next: 'adapter' },
  ];
  const named = [...Object.entries(D.objs).map(([id, o]) => [id, o])];
  let arm = 0;
  v.content.children.forEach((o) => {
    if (named.some(([, x]) => x === o)) return;
    if (o === D.used) named.push(['cartridge-used', o]);
    else if (o === D.next) named.push(['cartridge-next', o]);
    else if (o.children.some((c) => c === D.objs['carousel-disc'])) return; // the carousel pivot; its parts are checked one by one
    else named.push([`arm-${arm++}`, o]);
  });
  for (let i = named.length - 1; i >= 0; i--) if (SPANS.has(named[i][0])) named.splice(i, 1);
  const moving = new Set(['lift-carriage', 'load-cell', 'load-cell-mount', 'release-pin', 'carousel-disc', 'slot-cups', 'cartridge-used', 'cartridge-next']);
  named.forEach(([id]) => { if (id.startsWith('arm-')) moving.add(id); });
  const hits = new Map();
  const box = (o) => { // rigid meshes only: a wire along a part would stretch its box
    const b = new THREE.Box3();
    o.traverse((m) => { if (m.isMesh && !WIRES.has(m.material)) b.union(new THREE.Box3().setFromObject(m)); });
    return (b.isEmpty() ? new THREE.Box3().setFromObject(o) : b).expandByScalar(-0.5); // half a millimetre of touching is fine
  };
  for (let s = 0; s < states.length; s++) {
    const a = states[s], b = states[(s + 1) % states.length];
    for (let k = 0; k < samples; k++) {
      // The swap view glides the numbers (arms, lift, pin, turn) and jumps where each cartridge sits straight to the next step's place.
      const t = k / samples, mix = (x, y) => (typeof x === 'number' && typeof y === 'number' ? x + (y - x) * t : y);
      D.apply(Object.fromEntries(Object.keys(a).map((key) => [key, mix(a[key], b[key])])));
      v.content.updateMatrixWorld(true);
      const boxes = named.map(([id, o]) => [id, box(o)]);
      for (const [ia, ba] of boxes) {
        if (!moving.has(ia)) continue;
        for (const [ib, bb] of boxes) {
          if (ia === ib || allowed(ia, ib) || (moving.has(ib) && ib < ia) || !ba.intersectsBox(bb)) continue;
          const o = ba.clone().intersect(bb).getSize(new THREE.Vector3());
          const key = [ia, ib].sort().join(' x ');
          const depth = Math.min(o.x, o.y, o.z);
          const prev = hits.get(key);
          if (!prev || depth > prev.depth) hits.set(key, { pair: key, depth: +depth.toFixed(1), step: s + 1 });
        }
      }
    }
  }
  return [...hits.values()].sort((x, y) => y.depth - x.depth);
}
