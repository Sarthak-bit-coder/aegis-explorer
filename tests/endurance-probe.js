// Mechanism endurance run, in a browser (run by scripts/endurance.mjs): drives the dock through the eight swap steps
// `cycles` times and checks that every moving part returns to exactly where it started (no drift), that the carousel stays
// within 0 to 288 degrees, and how long each cycle's pose updates take.
import * as THREE from 'three';
import { buildDockScene } from '../src/views/dockScene.js';

export async function endurance(cycles = 300, samples = 4) {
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
  const pose = () => { v.content.updateMatrixWorld(true); const out = []; v.content.traverse((o) => { if (o.isMesh) out.push(...o.matrixWorld.elements); }); return out; };
  D.apply(states[0]);
  const start = pose();
  let maxTurnDeg = 0, worstDrift = 0;
  const times = [];
  for (let c = 0; c < cycles; c++) {
    const t0 = performance.now();
    for (let s = 0; s < states.length; s++) {
      const a = states[s], b = states[(s + 1) % states.length];
      for (let k = 0; k < samples; k++) {
        const t = k / samples, mix = (x, y) => (typeof x === 'number' && typeof y === 'number' ? x + (y - x) * t : t < 0.5 ? x : y);
        const st = Object.fromEntries(Object.keys(a).map((key) => [key, mix(a[key], b[key])]));
        maxTurnDeg = Math.max(maxTurnDeg, Math.abs(st.turn) * 180 / Math.PI);
        D.apply(st);
      }
    }
    D.apply(states[0]);
    const now = pose();
    worstDrift = Math.max(worstDrift, ...now.map((x, i) => Math.abs(x - start[i])));
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  return { cycles, steps: cycles * states.length, maxTurnDeg: +maxTurnDeg.toFixed(1), worstDriftMm: +worstDrift.toFixed(6),
    msPerCycle: { median: +times[times.length >> 1].toFixed(2), worst: +times[times.length - 1].toFixed(2) } };
}
