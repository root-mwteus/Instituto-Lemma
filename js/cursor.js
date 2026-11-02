(function () {
  if (!document.querySelector('link[rel="icon"]')) {
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/svg+xml';
    link.href = /\/pages\/(materias|provas)\//.test(window.location.pathname) ? '../../favicon.svg' : window.location.pathname.includes('/pages/') ? '../favicon.svg' : 'favicon.svg';
    document.head.appendChild(link);
  }

  if (window.matchMedia && !window.matchMedia('(pointer: fine)').matches) {
    return;
  }

  if (window.__lemmaPixelCursorInitialized) return;
  window.__lemmaPixelCursorInitialized = true;

  document.documentElement.classList.add('lemma-custom-cursor');

  const style = document.createElement('style');
  style.textContent = `
    html.lemma-custom-cursor,
    html.lemma-custom-cursor *,
    html.lemma-custom-cursor a,
    html.lemma-custom-cursor button,
    html.lemma-custom-cursor input,
    html.lemma-custom-cursor select,
    html.lemma-custom-cursor textarea,
    html.lemma-custom-cursor label {
      cursor: none !important;
    }
    #lemma-pixel-cursor-canvas {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      pointer-events: none;
      z-index: 99999;
    }
  `;
  document.head.appendChild(style);

  const canvas = document.createElement('canvas');
  canvas.id = 'lemma-pixel-cursor-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  function mountCanvas() {
    if (!document.body.contains(canvas)) {
      document.body.appendChild(canvas);
    }
  }

  if (document.body) {
    mountCanvas();
  } else {
    document.addEventListener('DOMContentLoaded', mountCanvas);
  }

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Cursor Pixel Ring Config (Compact & Crisp)
  const STEP = 3;          // 3px step (~22px ring diameter)
  const PIXEL = 2.0;       // 2x2px ring squares
  const INNER_PIXEL = 1.5; // 1.5x1.5px inner crosshair dots

  // Interactive Background Pixel Lattice Config
  const LATTICE_STEP = 8;  // Clean 8px world grid for background pixels
  const FIELD_RADIUS = 64; // Radius around cursor where background pixels react

  let targetX = -200;
  let targetY = -200;
  let ringX = -200;
  let ringY = -200;
  let velX = 0;
  let velY = 0;
  let prevX = -200;
  let prevY = -200;
  let currentScale = 1;
  let targetScale = 1;
  let isVisible = false;
  let isHovering = false;
  let isPressed = false;

  // Persistent trail memory on the background lattice (col,row -> energy)
  const activeLattice = new Map();
  // Expanding clean ripple waves on click or fast movement
  const ripples = [];

  // Precompute Cursor Ring & Inner Crosshair Cells
  const ringCells = [];
  const innerCells = [];
  const GRID_RADIUS = 5;

  for (let gy = -GRID_RADIUS; gy <= GRID_RADIUS; gy++) {
    for (let gx = -GRID_RADIUS; gx <= GRID_RADIUS; gx++) {
      const dist = Math.hypot(gx, gy);
      const seed1 = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
      const phase1 = (seed1 - Math.floor(seed1)) * Math.PI * 2;
      const seed2 = Math.cos(gx * 39.346 + gy * 11.135) * 23421.631;
      const phase2 = (seed2 - Math.floor(seed2)) * Math.PI * 2;

      if (dist >= 2.6 && dist <= 4.35) {
        const isOuterEdge = dist > 3.95;
        ringCells.push({
          gx,
          gy,
          dist,
          phase1,
          phase2,
          speed1: 2.0 + (phase1 / (Math.PI * 2)) * 2.2,
          speed2: 2.8 + (phase2 / (Math.PI * 2)) * 2.4,
          isOuterEdge,
          tone: (Math.abs(gx) + Math.abs(gy)) % 3, // 0: lavender, 1: purple, 2: deep violet
        });
      } else if (dist <= 1.45) {
        const isCenter = gx === 0 && gy === 0;
        const isCardinal = Math.abs(gx) + Math.abs(gy) === 1;
        innerCells.push({
          gx,
          gy,
          isCenter,
          isCardinal,
          phase1,
        });
      }
    }
  }

  function energizeLatticeAround(x, y, speed) {
    const cCol = Math.round(x / LATTICE_STEP);
    const cRow = Math.round(y / LATTICE_STEP);
    const radCells = Math.ceil(FIELD_RADIUS / LATTICE_STEP);
    const boost = Math.min(1, 0.18 + speed * 0.025);

    for (let dy = -radCells; dy <= radCells; dy++) {
      for (let dx = -radCells; dx <= radCells; dx++) {
        const col = cCol + dx;
        const row = cRow + dy;
        const cellX = col * LATTICE_STEP;
        const cellY = row * LATTICE_STEP;
        const dist = Math.hypot(cellX - x, cellY - y);

        if (dist > FIELD_RADIUS || dist < 10) continue;

        const falloff = Math.pow(1 - dist / FIELD_RADIUS, 2);
        const energy = falloff * boost;
        if (energy < 0.03) continue;

        const key = col + ',' + row;
        const existing = activeLattice.get(key);
        if (existing) {
          if (energy > existing.energy) existing.energy = energy;
          existing.vx += velX * falloff * 0.06;
          existing.vy += velY * falloff * 0.06;
        } else if (activeLattice.size < 450) {
          activeLattice.set(key, {
            col,
            row,
            x: cellX,
            y: cellY,
            ox: 0,
            oy: 0,
            vx: velX * falloff * 0.06,
            vy: velY * falloff * 0.06,
            energy,
            phase: ((col * 19 + row * 37) & 63) * 0.1,
          });
        }
      }
    }
  }

  window.addEventListener(
    'mousemove',
    (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!isVisible) {
        ringX = targetX;
        ringY = targetY;
        prevX = targetX;
        prevY = targetY;
        isVisible = true;
      }

      const dx = targetX - prevX;
      const dy = targetY - prevY;
      velX = dx;
      velY = dy;
      const speed = Math.hypot(dx, dy);

      energizeLatticeAround(targetX, targetY, speed);

      prevX = targetX;
      prevY = targetY;

      const el = e.target;
      if (el && el.closest) {
        isHovering = Boolean(
          el.closest('a, button, input, select, textarea, label, .card, [onclick]')
        );
      }
    },
    { passive: true }
  );

  window.addEventListener('mousedown', () => {
    isPressed = true;
    ripples.push({
      x: targetX,
      y: targetY,
      radius: 10,
      maxRadius: 72,
      alpha: 0.55,
    });
    energizeLatticeAround(targetX, targetY, 22);
  });

  window.addEventListener('mouseup', () => {
    isPressed = false;
  });

  document.addEventListener('mouseleave', () => {
    isVisible = false;
  });

  let lastTime = performance.now();

  function animate(now) {
    const dt = Math.min((now - lastTime) / 16.667, 2.5);
    lastTime = now;
    const t = now * 0.001;

    ctx.clearRect(0, 0, width, height);

    if (isVisible) {
      // Smooth exponential follow
      const followRate = 1 - Math.pow(1 - 0.4, dt);
      ringX += (targetX - ringX) * followRate;
      ringY += (targetY - ringY) * followRate;

      velX *= Math.pow(0.82, dt);
      velY *= Math.pow(0.82, dt);

      targetScale = isPressed ? 0.82 : isHovering ? 1.2 : 1.0;
      currentScale += (targetScale - currentScale) * (1 - Math.pow(1 - 0.22, dt));

      // Keep a subtle idle breathing field in the lattice right around the cursor
      energizeLatticeAround(ringX, ringY, 0.8);

      // 1. Update & render expanding click ripples on the pixel grid
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 2.6 * dt;
        rp.alpha *= Math.pow(0.91, dt);
        if (rp.alpha <= 0.02 || rp.radius >= rp.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }
        const cCol = Math.round(rp.x / LATTICE_STEP);
        const cRow = Math.round(rp.y / LATTICE_STEP);
        const span = Math.ceil(rp.radius / LATTICE_STEP) + 1;

        for (let dy = -span; dy <= span; dy++) {
          for (let dx = -span; dx <= span; dx++) {
            const px = (cCol + dx) * LATTICE_STEP;
            const py = (cRow + dy) * LATTICE_STEP;
            const d = Math.hypot(px - rp.x, py - rp.y);
            if (Math.abs(d - rp.radius) < LATTICE_STEP * 0.75) {
              ctx.fillStyle = `rgba(196, 181, 253, ${rp.alpha.toFixed(3)})`;
              ctx.fillRect(px - 1, py - 1, 2, 2);
            }
          }
        }
      }

      // 2. Render Interactive Background Pixel Lattice (elastic magnetic displacement + purple glow)
      activeLattice.forEach((node, key) => {
        node.energy -= 0.024 * dt;
        if (node.energy <= 0.01) {
          activeLattice.delete(key);
          return;
        }

        // Elastic spring physics: push away slightly from cursor, spring back to grid origin
        const dx = node.x - ringX;
        const dy = node.y - ringY;
        const dist = Math.hypot(dx, dy) || 1;

        if (dist < FIELD_RADIUS) {
          const push = Math.pow(1 - dist / FIELD_RADIUS, 2) * 1.8;
          node.vx += (dx / dist) * push * 0.18 * dt;
          node.vy += (dy / dist) * push * 0.18 * dt;
        }

        // Spring back to (0, 0) offset
        node.vx += -node.ox * 0.22 * dt;
        node.vy += -node.oy * 0.22 * dt;
        node.vx *= Math.pow(0.76, dt);
        node.vy *= Math.pow(0.76, dt);
        node.ox += node.vx * dt;
        node.oy += node.vy * dt;

        // Quantized/clean shimmer
        const shimmer = 0.7 + 0.3 * Math.sin(t * 4.2 + node.phase);
        const alpha = Math.min(0.58, node.energy * shimmer);

        // Alternate subtle purple & lavender tones across lattice nodes
        if ((node.col + node.row) % 2 === 0) {
          ctx.fillStyle = `rgba(168, 85, 247, ${alpha.toFixed(3)})`; // #a855f7
        } else {
          ctx.fillStyle = `rgba(196, 181, 253, ${(alpha * 0.85).toFixed(3)})`; // #c4b5fd
        }

        const size = node.energy > 0.32 ? 2.0 : 1.5;
        ctx.fillRect(
          node.x + node.ox - size * 0.5,
          node.y + node.oy - size * 0.5,
          size,
          size
        );
      });

      const stepScaled = STEP * currentScale;

      // 3. Render Outer Pixelated Ring in Signature Purple / Lavender Palette
      for (let i = 0; i < ringCells.length; i++) {
        const c = ringCells[i];
        const w1 = Math.sin(t * c.speed1 + c.phase1);
        const w2 = Math.cos(t * c.speed2 + c.phase2);
        const wave = (w1 + w2) * 0.5;

        if (c.isOuterEdge) {
          const satAlpha = Math.max(0, (wave - 0.22) * 0.78);
          if (satAlpha <= 0.02) continue;
          const px = ringX + c.gx * stepScaled - PIXEL * 0.5;
          const py = ringY + c.gy * stepScaled - PIXEL * 0.5;
          ctx.fillStyle = `rgba(168, 85, 247, ${satAlpha.toFixed(3)})`;
          ctx.fillRect(px, py, PIXEL, PIXEL);
        } else {
          const alpha = 0.28 + 0.68 * (0.5 + 0.5 * wave);
          if (alpha <= 0.12) continue;
          const px = ringX + c.gx * stepScaled - PIXEL * 0.5;
          const py = ringY + c.gy * stepScaled - PIXEL * 0.5;

          if (c.tone === 0) {
            // Soft Lavender (#d8b4fe)
            ctx.fillStyle = `rgba(216, 180, 254, ${alpha.toFixed(3)})`;
          } else if (c.tone === 1) {
            // Vibrant Purple (#a855f7)
            ctx.fillStyle = `rgba(168, 85, 247, ${alpha.toFixed(3)})`;
          } else {
            // Rich Violet (#c084fc)
            ctx.fillStyle = `rgba(192, 132, 252, ${alpha.toFixed(3)})`;
          }
          ctx.fillRect(px, py, PIXEL, PIXEL);
        }
      }

      // 4. Render Inner Crosshair in Bright Lilac-White
      const coreX = ringX + (targetX - ringX) * 0.65;
      const coreY = ringY + (targetY - ringY) * 0.65;

      for (let i = 0; i < innerCells.length; i++) {
        const c = innerCells[i];
        const pulse = 0.7 + 0.3 * Math.sin(t * 4.5 + c.phase1);
        const alpha = c.isCenter ? 0.96 : c.isCardinal ? 0.65 * pulse : 0.35 * pulse;
        const size = c.isCenter ? INNER_PIXEL + 0.4 : INNER_PIXEL;
        const px = coreX + c.gx * STEP - size * 0.5;
        const py = coreY + c.gy * STEP - size * 0.5;
        ctx.fillStyle = c.isCenter
          ? `rgba(243, 232, 255, ${alpha.toFixed(3)})`
          : `rgba(192, 132, 252, ${alpha.toFixed(3)})`;
        ctx.fillRect(px, py, size, size);
      }
    }

    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
})();
