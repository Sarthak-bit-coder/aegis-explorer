import * as THREE from 'three';

const std = (color, roughness, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

function plywoodTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#c9a274';
  g.fillRect(0, 0, 512, 512);
  // Soft wavy grain lines: a few hundred strokes with varying tone.
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * 512, amp = 2 + Math.random() * 6, f = 0.006 + Math.random() * 0.01;
    g.strokeStyle = `rgba(${110 + Math.random() * 40},${70 + Math.random() * 30},${35 + Math.random() * 20},${0.08 + Math.random() * 0.18})`;
    g.lineWidth = 0.6 + Math.random() * 2.2;
    g.beginPath();
    for (let x = 0; x <= 512; x += 8) g.lineTo(x, y + Math.sin(x * f + i) * amp);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// Shared library. Parts reuse these instances so meshes can be merged per material.
export const M = {
  petg: std(0x1d2024, 0.42),            // black PETG
  petgRed: std(0xd8261c, 0.38),         // red PETG (catch)
  pla: std(0xe9e8e3, 0.62),             // white PLA
  plaGray: std(0x7d848b, 0.6),          // gray PLA
  alu: std(0xa9b1b8, 0.32, 0.9),        // anodized aluminum
  aluDark: std(0x2b2f34, 0.38, 0.75),   // black anodized (stepper bodies)
  steel: std(0xd0d4d8, 0.22, 1),        // rods, screws, washers
  brass: std(0xc9a14f, 0.28, 1),        // heat-set inserts, pogo pads
  copper: std(0xb8733d, 0.35, 1),
  ply: std(0xffffff, 0.78, 0, { map: plywoodTexture() }),
  panel: std(0xffffff, 0.78),            // enclosure sides and back: plywood on the bench, clear in the display finish
  acrylic: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transmission: 0.92, thickness: 3, ior: 1.49, transparent: true }),
  pcb: std(0x17663a, 0.45),
  pcbBlue: std(0x1f4f9e, 0.45),
  pcbBlack: std(0x16181b, 0.45),
  chip: std(0x101113, 0.35, 0.2),
  silicone: std(0xd33325, 0.78),        // red silicone / pouch fabric
  rubber: std(0x141517, 0.9),
  servoBlue: std(0x24315e, 0.5),
  white: std(0xf4f4f2, 0.5),
  foil: std(0xbfc4c9, 0.35, 0.6),       // LiPo pouch
  wireRed: std(0xc62a1f, 0.5),
  wireBlack: std(0x1a1a1a, 0.5),
  wireYellow: std(0xe2b322, 0.5),
  wireOrange: std(0xe8771a, 0.5),
  wireBlue: std(0x2f6fd6, 0.5),
  wireGreen: std(0x2a9d5c, 0.5),
  orange: std(0xf06a12, 0.55),          // flotation dummy (printed)
  glass: std(0x0b0d10, 0.08, 0.2),       // phone screen
  ledRed: std(0xff3b2f, 0.3, 0, { emissive: 0xff2a1a, emissiveIntensity: 0.9 }),
  ledGreen: std(0x37d46b, 0.3, 0, { emissive: 0x1ec95a, emissiveIntensity: 0.6 }),
};

M.panel.map = M.ply.map;

// Two finishes for the same dock. "display" is the homepage look: dark metal frame and clear acrylic panels.
// Bench is what the parts list builds: plywood. It is the starting value, so prints, renders and exports never change.
const CLEAR = { color: 0xdff1ff, map: null, roughness: 0.04, opacity: 0.16, transparent: true, depthWrite: false, transmission: 0 };
const DISPLAY = [[M.ply, { color: 0x242932, map: null, roughness: 0.46, metalness: 0.55 }], [M.panel, CLEAR], [M.acrylic, CLEAR]]
  .map(([m, look]) => [m, look, { ...Object.fromEntries(Object.keys(look).filter((k) => k in m).map((k) => [k, m[k]])), color: m.color.getHex() }]);
export function setFinish(display) {
  for (const [m, look, bench] of DISPLAY) {
    for (const [k, val] of Object.entries(display ? look : bench)) { if (k === 'color') m.color.set(val); else if (k in m) m[k] = val; }
    m.needsUpdate = true;
  }
}

// Printed label sticker: a canvas texture with the module name.
export function labelMaterial(lines, { w = 512, h = 256, accent = '#e8251a' } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#f7f7f5'; g.fillRect(0, 0, w, h);
  g.fillStyle = accent; g.fillRect(0, 0, w, h * 0.2);
  g.fillStyle = '#fff'; g.font = `700 ${h * 0.12}px Inter, sans-serif`; g.textBaseline = 'middle';
  g.fillText('AEGIS', w * 0.05, h * 0.1);
  g.fillStyle = '#16181b';
  lines.forEach((l, i) => { g.font = `${i ? 500 : 700} ${h * (i ? 0.11 : 0.16)}px Inter, sans-serif`; g.fillText(l, w * 0.05, h * (0.38 + i * 0.2)); });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 });
}
