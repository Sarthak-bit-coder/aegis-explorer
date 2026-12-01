// Page background: faint air streaks carried by a slow wind field. The cursor acts like a hovering rotor:
// air near it is pushed down and out (downwash) with a slight swirl. Navy/gray only, never the accent.
// Draws at most 30 fps, stops 5 s after the last pointer move (WCAG 2.2.2), pauses when the tab is hidden,
// and draws one still frame when the visitor prefers reduced motion.

const STILL = matchMedia('(prefers-reduced-motion: reduce)');
const COARSE = matchMedia('(pointer: coarse)');
const ROTOR = 170;   // px radius of the cursor's downwash
const IDLE = 5000;   // ms of motion after load or the last pointer move

/** Wind at (x, y, t): a steady drift plus the curl of a smooth sum-of-sines stream function, so the air never piles up. */
export function wind(x, y, t) {
  const a = 0.0042, b = 0.0031;
  // stream function psi = sin(a x + .3t) cos(b y) + .6 sin(b x - .2t + 1) sin(a y); velocity = (dpsi/dy, -dpsi/dx)
  const dPdy = -b * Math.sin(a * x + 0.3 * t) * Math.sin(b * y) + 0.6 * a * Math.sin(b * x - 0.2 * t + 1) * Math.cos(a * y);
  const dPdx = a * Math.cos(a * x + 0.3 * t) * Math.cos(b * y) + 0.6 * b * Math.cos(b * x - 0.2 * t + 1) * Math.sin(a * y);
  return [18 + 2600 * dPdy, -2600 * dPdx];
}

/** Rotor downwash at distance (dx, dy) from the cursor: down and outward, plus a little swirl. Zero outside ROTOR. */
export function downwash(dx, dy) {
  const d = Math.hypot(dx, dy);
  if (d >= ROTOR || d === 0) return [0, 0];
  const f = (1 - d / ROTOR) ** 2 * 220;
  return [(dx / d) * f * 0.7 - (dy / d) * f * 0.35, f * 0.8 + (dy / d) * f * 0.4 + (dx / d) * f * 0.35];
}

export function startBackground() {
  const c = document.createElement('canvas');
  c.className = 'bg-field';
  c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  const g = c.getContext('2d');
  let w = 0, h = 0, stroke = '#566072', alpha = 0.3, air = [];
  const mouse = { x: -1e4, y: -1e4 };

  const spawn = (p = {}) => Object.assign(p, { x: Math.random() * w, y: Math.random() * h, age: 0, life: 4 + Math.random() * 5 });
  function resize() {
    const dpr = Math.min(devicePixelRatio, 2);
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(document.documentElement);
    stroke = css.getPropertyValue('--field-color').trim() || stroke;
    alpha = +css.getPropertyValue('--field-alpha') || alpha;
    const n = Math.round(Math.min(160, (w * h) / (COARSE.matches ? 16000 : 9000)));
    air = Array.from({ length: n }, () => spawn());
    air.forEach((p) => { p.age = Math.random() * p.life; });
    step(0); draw();
  }

  function step(dt) {
    for (const p of air) {
      const [wx, wy] = wind(p.x, p.y, t);
      const [rx, ry] = downwash(p.x - mouse.x, p.y - mouse.y);
      p.vx = wx + rx; p.vy = wy + ry;
      p.x += p.vx * dt; p.y += p.vy * dt; p.age += dt;
      if (p.age > p.life || p.x < -20 || p.x > w + 20 || p.y < -20 || p.y > h + 20) spawn(p);
    }
  }
  function draw() {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = stroke; g.lineWidth = 1.1; g.lineCap = 'round';
    for (const p of air) {
      const fade = Math.min(1, p.age / 0.8, (p.life - p.age) / 0.8); // ease in and out so streaks never pop
      const sp = Math.hypot(p.vx, p.vy) || 1, len = Math.min(26, 6 + sp * 0.12);
      g.globalAlpha = alpha * Math.max(0, fade);
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - (p.vx / sp) * len, p.y - (p.vy / sp) * len); g.stroke();
    }
    g.globalAlpha = 1;
  }

  let t = 0, last = 0, wake = performance.now();
  function frame(now) {
    if (!document.hidden && !STILL.matches && now - wake < IDLE && now - last > 33) {
      const dt = Math.min(now - last, 100) / 1000; last = now; t += dt;
      step(dt); draw();
    } else if (now - last > 33) last = now;
    requestAnimationFrame(frame);
  }
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return; // touch: ambient air only
    mouse.x = e.clientX; mouse.y = e.clientY; wake = performance.now();
  }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
  addEventListener('resize', resize);
  addEventListener('themechange', () => setTimeout(resize));
  resize();
  requestAnimationFrame(frame);
}
