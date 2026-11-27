import * as THREE from 'three';

/** HTML labels pinned to parts, and dimension lines with mm readouts. */
export function createOverlays(v, interaction) {
  const host = v.canvas.parentElement;
  const layer = Object.assign(document.createElement('div'), { className: 'overlay' });
  layer.setAttribute('aria-hidden', 'true');
  host.append(layer);
  const labels = [], dims = [];
  const dimGroup = new THREE.Group();
  dimGroup.visible = false;
  v.scene.add(dimGroup);
  const dimMat = new THREE.LineBasicMaterial({ color: 0xe8251a });
  let showLabels = false, showDims = false;
  const tmp = new THREE.Vector3();

  // Label anchor: top-centre of the part's bounding box, kept relative to the part's position.
  for (const p of interaction.parts.values()) {
    if (!p.label) continue;
    const box = new THREE.Box3().setFromObject(p.object);
    const anchor = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2).sub(p.object.position);
    const el = Object.assign(document.createElement('div'), { className: 'lbl', textContent: p.label === true ? p.name : p.label });
    layer.append(el);
    labels.push({ p, anchor, el });
  }

  function addDim(a, b, text, tick = [0, 1, 0]) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), T = new THREE.Vector3(...tick).multiplyScalar(v.size * 0.02);
    const pts = [A.clone().add(T), A.clone().sub(T), A, B, B.clone().add(T), B.clone().sub(T)];
    const geo = new THREE.BufferGeometry().setFromPoints([pts[0], pts[1], pts[2], pts[3], pts[4], pts[5]]);
    dimGroup.add(new THREE.LineSegments(geo, dimMat));
    const el = Object.assign(document.createElement('div'), { className: 'dimtag', textContent: text });
    layer.append(el);
    dims.push({ mid: A.clone().add(B).multiplyScalar(0.5), el });
  }

  function place(el, world) {
    tmp.copy(world).project(v.camera);
    const off = tmp.z > 1 || Math.abs(tmp.x) > 1.1 || Math.abs(tmp.y) > 1.1;
    el.style.visibility = off ? 'hidden' : '';
    if (!off) el.style.transform = `translate(${((tmp.x + 1) / 2) * host.clientWidth}px, ${((1 - tmp.y) / 2) * host.clientHeight}px)`;
  }

  v.onFrame(() => {
    const assembled = interaction.explode < 0.01;
    dimGroup.visible = showDims && assembled;
    for (const d of dims) { d.el.hidden = !dimGroup.visible; if (dimGroup.visible) place(d.el, d.mid); }
    for (const l of labels) {
      l.el.hidden = !showLabels || !l.p.object.visible;
      if (!l.el.hidden) place(l.el, tmp.copy(l.p.object.position).add(l.anchor).clone());
    }
  });

  return {
    addDim,
    setLabels(on) { showLabels = on; },
    setDims(on) { showDims = on; },
  };
}
