// Interactive page background: faint dotted flight paths between waypoints that drift slowly and
// bend away from the cursor. Draws at most 30 fps, settles 5 s after the last pointer move, pauses when hidden, and is drawn once
// (no motion) when the visitor prefers reduced motion.

const PATHS = 7;
const BEND = 140;        // px radius of the cursor's influence
const STILL = matchMedia('(prefers-reduced-motion: reduce)');

export function startBackground() {
  const c = document.createElement('canvas');
  c.className = 'bg-field';
  c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  const g = c.getContext('2d');
  let w = 0, h = 0, dpr = 1, paths = [], stroke = '#566072', alpha = 0.32;
  const mouse = { x: -9999, y: -9999 };

  const rand = (a, b) => a + Math.random() * (b - a);
  function seed() {
    paths = Array.from({ length: PATHS }, () => {
      const pts = Array.from({ length: 4 }, (_, i) => ({ x: (i / 3) * w * 1.2 - w * 0.1, y: rand(0.1, 0.9) * h, p: rand(0, 6.28), s: rand(0.15, 0.4) }));
      return { pts, off: rand(0, 20), speed: rand(6, 14) };
    });
  }
  function resize() {
    dpr = Math.min(devicePixelRatio, 2);
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(document.documentElement);
    stroke = (css.getPropertyValue('--field-color') || css.getPropertyValue('--accent')).trim() || stroke; // flight paths use the quiet field color
    alpha = +css.getPropertyValue('--field-alpha') || alpha;
    seed();
    draw(0);
  }
  // Points within BEND of the cursor are pushed away along the line from the cursor.
  const push = (x, y) => {
    const dx = x - mouse.x, dy = y - mouse.y, d = Math.hypot(dx, dy);
    if (d > BEND || d === 0) return [x, y];
    const f = (1 - d / BEND) ** 2 * 36;
    return [x + (dx / d) * f, y + (dy / d) * f];
  };

  function draw(t) {
    g.clearRect(0, 0, w, h);
    g.lineWidth = 1.2;
    for (const p of paths) {
      const pts = p.pts.map((q) => push(q.x, q.y + Math.sin(t * q.s + q.p) * 26));
      g.strokeStyle = stroke; g.globalAlpha = alpha;
      g.setLineDash([2, 7]); g.lineDashOffset = -t * p.speed - p.off;
      g.beginPath(); g.moveTo(...pts[0]);
      for (let i = 1; i < pts.length - 1; i++) {
        const [mx, my] = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
        g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      g.lineTo(...pts[pts.length - 1]); g.stroke();
      g.setLineDash([]); g.globalAlpha = alpha + 0.13; g.fillStyle = stroke;
      for (const [x, y] of pts.slice(1, -1)) {                         // waypoints
        const near = Math.hypot(x - mouse.x, y - mouse.y) < BEND;
        g.beginPath(); g.arc(x, y, near ? 3.2 : 2, 0, 7); g.fill();
        if (near) { g.globalAlpha = 0.25; g.beginPath(); g.arc(x, y, 9, 0, 7); g.stroke(); g.globalAlpha = alpha + 0.13; }
      }
    }
    g.globalAlpha = 1;
  }

  // Drifts for 5 s after load and after each pointer move, then holds still (WCAG 2.2.2: no motion over 5 s on its own).
  let last = 0, t = 0, wake = performance.now();
  function frame(now) {
    if (!document.hidden && !STILL.matches && now - wake < 5000 && now - last > 33) { t += Math.min(now - last, 100) / 1000; last = now; draw(t); }
    requestAnimationFrame(frame);
  }
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; wake = performance.now(); if (STILL.matches) draw(t); }, { passive: true });
  addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
  addEventListener('resize', resize);
  addEventListener('themechange', () => setTimeout(resize));
  resize();
  requestAnimationFrame(frame);
}
