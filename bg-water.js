// Built with the assistance of Gemini (Google AI)

(() => {
  // --- Easy settings to tweak ---
  const PIXEL_SIZE = 8;      
  const FLOW_SPEED = 0.08;   
  const WAVE_SPEED = 0.08;  
  const DAMPING = 0.975;     
  const RIPPLE_FORCE = 0.42; 
  
  const canvas = document.createElement("canvas");
  canvas.id = "bg-water";
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    zIndex: "0",
    pointerEvents: "none",
    imageRendering: "pixelated",
    display: "block"
  });
  document.body.prepend(canvas);

  const ctx = canvas.getContext("2d", { alpha: false });

  // Palette sampled from your reference image (dark teal -> deep blue -> bright cyan)
  const stops = [
    [0.00, [2, 20, 26]],
    [0.24, [0, 68, 124]],
    [0.56, [0, 98, 162]],
    [0.78, [0, 168, 194]],
    [0.91, [0, 228, 214]],
    [1.00, [130, 255, 246]]
  ];

  const lut = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let s0 = stops[0], s1 = stops[stops.length - 1];
    for (let j = 0; j < stops.length - 1; j++) {
      if (t >= stops[j][0] && t <= stops[j + 1][0]) {
        s0 = stops[j];
        s1 = stops[j + 1];
        break;
      }
    }
    const f = (t - s0[0]) / Math.max(0.0001, s1[0] - s0[0]);
    lut[i * 3]     = (s0[1][0] + (s1[1][0] - s0[1][0]) * f) | 0;
    lut[i * 3 + 1] = (s0[1][1] + (s1[1][1] - s0[1][1]) * f) | 0;
    lut[i * 3 + 2] = (s0[1][2] + (s1[1][2] - s0[1][2]) * f) | 0;
  }

  // Lightweight 2D value noise
  const perm = new Uint8Array(512);
  const rand = new Float32Array(256);
  let seed = 1337;
  for (let i = 0; i < 256; i++) {
    seed = (seed * 16807) % 2147483647;
    perm[i] = i;
    rand[i] = (seed - 1) / 2147483646;
  }
  for (let i = 255; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    const tmp = perm[i];
    perm[i] = perm[j];
    perm[j] = tmp;
  }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];

  function noise2D(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);

    const X = xi & 255;
    const Y = yi & 255;
    const aa = rand[perm[perm[X] + Y]];
    const ba = rand[perm[perm[X + 1] + Y]];
    const ab = rand[perm[perm[X] + Y + 1]];
    const bb = rand[perm[perm[X + 1] + Y + 1]];

    const x1 = aa + u * (ba - aa);
    const x2 = ab + u * (bb - ab);
    return x1 + v * (x2 - x1);
  }

  let cols = 0, rows = 0;
  let prev, curr, nextBuf, imgData, pixels;

  function resize() {
    cols = Math.max(32, Math.ceil(window.innerWidth / PIXEL_SIZE));
    rows = Math.max(32, Math.ceil(window.innerHeight / PIXEL_SIZE));
    canvas.width = cols;
    canvas.height = rows;
    prev = new Float32Array(cols * rows);
    curr = new Float32Array(cols * rows);
    nextBuf = new Float32Array(cols * rows);
    imgData = ctx.createImageData(cols, rows);
    pixels = imgData.data;
  }

  // Soft 5x5 radial brush so ripples swell smoothly instead of spiking single pixels
  function disturb(gx, gy, force) {
    const cx = gx | 0;
    const cy = gy | 0;
    for (let dy = -2; dy <= 2; dy++) {
      const y = cy + dy;
      if (y <= 1 || y >= rows - 2) continue;
      for (let dx = -2; dx <= 2; dx++) {
        const x = cx + dx;
        if (x <= 1 || x >= cols - 2) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 > 5) continue;
        const falloff = Math.exp(-d2 * 0.45);
        const idx = y * cols + x;
        curr[idx] = Math.max(-1.8, Math.min(1.8, curr[idx] + force * falloff));
      }
    }
  }

  let lastX = null, lastY = null;
  function onMove(e) {
    const gx = (e.clientX / window.innerWidth) * cols;
    const gy = (e.clientY / window.innerHeight) * rows;

    if (lastX === null) {
      disturb(gx, gy, RIPPLE_FORCE);
    } else {
      const dx = gx - lastX;
      const dy = gy - lastY;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 0.5));
      for (let s = 1; s <= steps; s++) {
        disturb(lastX + (dx * s) / steps, lastY + (dy * s) / steps, RIPPLE_FORCE * 0.5);
      }
    }
    lastX = gx;
    lastY = gy;
  }

  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", (e) => {
    const gx = (e.clientX / window.innerWidth) * cols;
    const gy = (e.clientY / window.innerHeight) * rows;
    disturb(gx, gy, RIPPLE_FORCE * 1.8);
  }, { passive: true });
  window.addEventListener("pointerleave", () => { lastX = lastY = null; });
  window.addEventListener("resize", resize);

  resize();

  let t = 0;
  let lastTime = performance.now();
  let accumulator = 0;
  const STEP_MS = 1000 / 30; // Fixed 30Hz wave step so 60Hz/120Hz screens feel identical

  function stepWave() {
    for (let y = 1; y < rows - 1; y++) {
      const rowOffset = y * cols;
      for (let x = 1; x < cols - 1; x++) {
        const i = rowOffset + x;
        const laplacian =
          curr[i - 1] + curr[i + 1] + curr[i - cols] + curr[i + cols] - 4 * curr[i];
        const next = (2 * curr[i] - prev[i] + WAVE_SPEED * laplacian) * DAMPING;
        nextBuf[i] = Math.max(-1.8, Math.min(1.8, next));
      }
    }
    const temp = prev;
    prev = curr;
    curr = nextBuf;
    nextBuf = temp;
  }

  function render(now) {
    const dt = Math.min(50, now - lastTime);
    lastTime = now;

    t += (dt * 0.001) * FLOW_SPEED;
    accumulator += dt;

    while (accumulator >= STEP_MS) {
      stepWave();
      accumulator -= STEP_MS;
    }

    for (let y = 0; y < rows; y++) {
      const ny = y * 0.028;
      const rowOffset = y * cols;
      for (let x = 0; x < cols; x++) {
        const nx = x * 0.028;
        const i = rowOffset + x;

        const n1 = noise2D(nx + t * 1.1, ny - t * 0.7);
        const n2 = noise2D(nx * 2.1 - t * 1.4 + n1 * 1.8, ny * 2.1 + t * 0.9 + n1 * 1.8);
        let value = n1 * 0.45 + n2 * 0.55;

        // Soften ripple brightness so it glides smoothly instead of flashing
        value = Math.pow(value, 1.35) * 0.92 + curr[i] * 0.16;

        const cIdx = Math.max(0, Math.min(255, (value * 255) | 0)) * 3;
        const pIdx = i * 4;
        pixels[pIdx]     = lut[cIdx];
        pixels[pIdx + 1] = lut[cIdx + 1];
        pixels[pIdx + 2] = lut[cIdx + 2];
        pixels[pIdx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
