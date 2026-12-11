import * as THREE from 'three';
import { reducedMotion } from './stage.js';

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const ACCENT = new THREE.Color(0xe8251a);

/**
 * Explode, drag-to-detach, select, hover, X-ray, edges and group hiding for one viewer.
 * defs: [{ id, name, group, object, explode: [x, y, z] }]; each object sits at its home position.
 */
export function createInteraction(v, defs, { onSelect = () => {} } = {}) {
  let draggable = false; // a drag turns the model; setPull(true) makes it pull the part out instead
  const parts = new Map();
  const host = v.canvas.parentElement;
  const tip = Object.assign(document.createElement('div'), { className: 'tip', hidden: true });
  host.append(tip);
  const leaderMat = new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.55 });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 });

  for (const d of defs) {
    d.object.traverse((o) => { if (o.isMesh) { o.userData.partId = d.id; o.userData.base = o.material; } });
    v.content.add(d.object);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), leaderMat);
    line.visible = false;
    line.frustumCulled = false;
    v.scene.add(line);
    parts.set(d.id, { ...d, home: d.object.position.clone(), vec: new THREE.Vector3(...d.explode), drag: new THREE.Vector3(), offset: new THREE.Vector3(), snap: null, line, see: false, intro: 0 });
  }

  let explode = 0, explodeTarget = 0, selected = null, hovered = null, xray = false, edges = false, clip = null;
  const snapDist = v.size * 0.1;

  // Material variants are cached per base material so shared materials are never mutated.
  const variants = new Map();
  function variant(base, kind) {
    const key = base.uuid + kind + (clip ? 'c' : '');
    if (!variants.has(key)) {
      const m = base.clone();
      if (clip) m.clippingPlanes = [clip];
      if (kind === 'ghost' || kind === 'xray') Object.assign(m, { transparent: true, opacity: kind === 'ghost' ? 0.08 : 0.22, depthWrite: false });
      if (kind === 'glow' || kind === 'hover') { m.emissive = ACCENT.clone(); m.emissiveIntensity = kind === 'glow' ? 0.4 : 0.18; }
      variants.set(key, m);
    }
    return variants.get(key);
  }
  function repaint() { variants.forEach((m) => m.dispose()); variants.clear(); paint(); } // after a change of finish
  function paint() {
    for (const p of parts.values()) {
      const kind = selected ? (p.id === selected ? 'glow' : 'ghost') : p.id === hovered ? 'hover' : xray || p.see ? 'xray' : null;
      p.object.traverse((o) => {
        if (!o.isMesh || !o.userData.base) return;
        o.material = kind || clip ? variant(o.userData.base, kind || 'base') : o.userData.base;
        o.castShadow = !kind || kind === 'glow' || kind === 'hover';
      });
    }
  }

  // Picking
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  function aim(e) {
    const r = v.canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, v.camera);
  }
  function pick(e) {
    aim(e);
    for (const h of ray.intersectObjects(v.content.children, true)) {
      const id = h.object.userData.partId;
      if (id && h.object.isMesh && shown(h.object)) return { part: parts.get(id), point: h.point };
    }
    return null;
  }
  // Closest point on the line (p0 + a*t) to the pointer ray; returns t.
  function along(p0, a) {
    const w = p0.clone().sub(ray.ray.origin), b = a.dot(ray.ray.direction);
    const den = 1 - b * b;
    return den < 1e-4 ? 0 : (b * ray.ray.direction.dot(w) - a.dot(w)) / den;
  }

  let down = null, drag = null;
  v.canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const hit = pick(e);
    down = { x: e.clientX, y: e.clientY, hit };
    if (!hit || !draggable) return;
    e.stopImmediatePropagation(); // a part was grabbed: keep OrbitControls out of this gesture
    v.canvas.setPointerCapture(e.pointerId);
    const p = hit.part;
    const axis = p.vec.lengthSq() ? p.vec.clone().normalize() : null;
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(v.camera.getWorldDirection(new THREE.Vector3()), hit.point);
    drag = { p, axis, plane, start: hit.point.clone(), from: p.drag.clone(), t0: axis ? along(hit.point, axis) : 0, moved: false };
    p.snap = null;
  }, { capture: true });

  v.canvas.addEventListener('pointermove', (e) => {
    if (drag) {
      if (!drag.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) return;
      drag.moved = true;
      tip.hidden = true;
      v.canvas.style.cursor = 'grabbing';
      aim(e);
      let delta;
      if (drag.axis) {
        const t = Math.max(along(drag.start, drag.axis) - drag.t0, -drag.from.dot(drag.axis) - v.size * 0.03);
        delta = drag.axis.clone().multiplyScalar(t);
      } else {
        const hit = ray.ray.intersectPlane(drag.plane, new THREE.Vector3());
        if (!hit) return;
        delta = hit.sub(drag.start);
      }
      drag.p.drag.copy(drag.from).add(delta);
      return;
    }
    if (e.buttons || e.pointerType === 'touch') return;
    const hit = pick(e);
    const id = hit ? hit.part.id : null;
    if (id !== hovered) { hovered = id; paint(); }
    v.canvas.style.cursor = id ? (draggable ? 'grab' : 'pointer') : '';
    tip.hidden = !id;
    if (id) {
      const r = host.getBoundingClientRect();
      tip.textContent = hit.part.name;
      tip.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 14}px)`;
    }
  });
  v.canvas.addEventListener('pointerleave', () => { tip.hidden = true; if (hovered) { hovered = null; paint(); } });

  v.canvas.addEventListener('pointerup', (e) => {
    if (drag) {
      const { p, moved } = drag;
      drag = null;
      v.canvas.style.cursor = '';
      if (!moved) select(p.id);
      else if (p.drag.length() < snapDist) p.snap = { from: p.drag.clone(), t: 0 };
    } else if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) {
      select(down.hit ? down.hit.part.id : null);
    }
    down = null;
  });

  v.onFrame((dt) => {
    if (explode !== explodeTarget) {
      const step = reducedMotion() ? 1 : dt * 1.4;
      explode = explode < explodeTarget ? Math.min(explodeTarget, explode + step) : Math.max(explodeTarget, explode - step);
    }
    const e = ease(explode);
    for (const p of parts.values()) {
      if (p.snap) {
        p.snap.t = reducedMotion() ? 1 : Math.min(1, p.snap.t + dt * 5);
        p.drag.copy(p.snap.from).multiplyScalar(1 - ease(p.snap.t));
        if (p.snap.t >= 1) { p.snap = null; p.drag.set(0, 0, 0); }
      }
      if (p.intro > 0) p.intro = reducedMotion() ? 0 : Math.max(0, p.intro - dt * 1.3);
      const seat = p.home.clone().add(p.offset).addScaledVector(p.vec, e + 1.2 * ease(p.intro));
      p.object.position.copy(seat).add(p.drag);
      const floating = p.drag.length() >= snapDist && !p.snap && p.object.visible;
      p.line.visible = floating;
      if (floating) {
        p.line.geometry.attributes.position.setXYZ(0, seat.x, seat.y, seat.z);
        p.line.geometry.attributes.position.setXYZ(1, p.object.position.x, p.object.position.y, p.object.position.z);
        p.line.geometry.attributes.position.needsUpdate = true;
      }
    }
  });

  function select(id, { focus = true } = {}) {
    selected = id && parts.has(id) ? id : null;
    paint();
    if (selected && focus) v.focus(parts.get(selected).object);
    onSelect(selected);
  }

  return {
    parts,
    select, repaint,
    get selected() { return selected; },
    setExplode(t) { explodeTarget = Math.max(0, Math.min(1, t)); },
    get explode() { return explode; },
    setPull(on) { draggable = on; },
    setXray(on) { xray = on; paint(); },
    setSeeThrough(ids, on) { for (const id of ids) if (parts.has(id)) parts.get(id).see = on; paint(); },
    setEdges(on) {
      edges = on;
      for (const p of parts.values()) p.object.traverse((o) => {
        if (!o.isMesh) return;
        if (on && !o.userData.edges) {
          o.userData.edges = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 35), edgeMat);
          o.add(o.userData.edges);
        }
        if (o.userData.edges) o.userData.edges.visible = on;
      });
    },
    setEdgeColor(hex) { edgeMat.color.set(hex); },
    setGroupVisible(group, on) {
      for (const p of parts.values()) if (p.group === group) p.object.visible = on;
      if (!on && selected && parts.get(selected).group === group) select(null);
    },
    resetAll() {
      explodeTarget = 0;
      for (const p of parts.values()) { p.object.visible = true; if (p.drag.lengthSq()) p.snap = { from: p.drag.clone(), t: 0 }; }
      select(null, { focus: false });
    },
    get edges() { return edges; },
    refresh: paint,
    /** Cross-section: a THREE.Plane (keeps the side its normal points to), or null to turn it off. */
    setClip(plane) { clip = plane; v.renderer.localClippingEnabled = !!plane; edgeMat.clippingPlanes = plane ? [plane] : null; paint(); },
    /** Build mode: show order[0..step]; the newest part flies in along its explode vector. */
    setBuild(order, step) {
      for (const p of parts.values()) {
        const i = order ? order.indexOf(p.id) : 0;
        p.object.visible = !order || (i >= 0 && i <= step);
        if (order && i === step) p.intro = 1;
      }
      select(null, { focus: false });
    },
  };
}
