import { THREE, part, add, rbox, finish, M } from './_kit.js';
import { layout } from './_dock.js';

function screenTexture() {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 400;
  const g = c.getContext('2d');
  g.fillStyle = '#0d1014'; g.fillRect(0, 0, 640, 400);
  g.fillStyle = '#e8251a'; g.fillRect(0, 0, 640, 56);
  g.fillStyle = '#fff'; g.font = '700 32px Inter, sans-serif'; g.fillText('AEGIS DOCK · STATION 4', 24, 40);
  g.fillStyle = '#4fd07e'; g.font = '700 64px Inter, sans-serif'; g.fillText('READY', 24, 150);
  g.fillStyle = '#eef0f2'; g.font = '500 30px Inter, sans-serif';
  ['Aboard: NAL-02 (sample)', 'Passport OK · 152 g · 90%', 'Slots: 3 charging, 1 empty', 'Demo screen, fictional data'].forEach((t, i) => g.fillText(t, 24, 220 + i * 44));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55, roughness: 0.2 });
}

// Optional 5 inch status display on a printed stand at the deck's front edge.
export function build(P) {
  const L = layout(P);
  const g = part([120, L.deckTop, P.deck.w / 2 - 28]);
  add(g, rbox(128, 82, 12, 3), M.pcbBlack, [0, 58, 0], [-0.35, 0, 0]);
  add(g, new THREE.PlaneGeometry(112, 68), screenTexture(), [0, 58 + 2, 6.4], [-0.35, 0, 0]);
  add(g, rbox(60, 20, 30, 3), M.petg, [0, 10, -8]);
  add(g, rbox(16, 30, 10, 2), M.petg, [0, 26, -6], [-0.35, 0, 0]);
  return finish(g);
}
