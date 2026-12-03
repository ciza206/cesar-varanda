/* Linhas topográficas vivas (canvas 2D, "marching squares" sobre um campo de ruído que respira).
   O cursor levanta um "monte" no relevo. Pausa fora do ecrã. */
(function () {
  const canvas = document.querySelector(".topo");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 760px)").matches;
  const CELL = small ? 18 : 16;
  const LEVELS = 11;
  let W = 0, H = 0, cols = 0, rows = 0, dpr = 1, field = new Float32Array(0);

  // ruído de valor simples (rápido e suficiente para relevo)
  const P = new Uint8Array(512);
  for (let i = 0; i < 256; i++) P[i] = i;
  for (let i = 255; i > 0; i--) { const j = (Math.sin(i * 91.7) * 43758.5453 % 1 + 1) % 1 * (i + 1) | 0; const t = P[i]; P[i] = P[j]; P[j] = t; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const fade = (t) => t * t * (3 - 2 * t);
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const a = P[(P[xi & 255] + yi) & 255] / 255, b = P[(P[(xi + 1) & 255] + yi) & 255] / 255;
    const c = P[(P[xi & 255] + yi + 1) & 255] / 255, d = P[(P[(xi + 1) & 255] + yi + 1) & 255] / 255;
    const u = fade(xf), v = fade(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = (x, y) => vnoise(x, y) * .55 + vnoise(x * 2.1 + 7, y * 2.1 + 3) * .28 + vnoise(x * 4.3 + 1, y * 4.3 + 9) * .17;

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / CELL) + 1; rows = Math.ceil(H / CELL) + 1;
    field = new Float32Array(cols * rows);
  }
  resize();
  // só redimensiona quando a largura muda (no telemóvel a barra de endereço muda a altura ao rolar e
  // redimensionar apagava o desenho → piscar)
  let lastW = innerWidth;
  addEventListener("resize", () => { if (Math.abs(innerWidth - lastW) < 2) return; lastW = innerWidth; resize(); });

  const m = { x: -999, y: -999, tx: -999, ty: -999 };
  canvas.parentElement.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); m.tx = e.clientX - r.left; m.ty = e.clientY - r.top; });
  canvas.parentElement.addEventListener("pointerleave", () => { m.tx = m.ty = -999; });

  // cores das linhas: lidas do CSS (--topo-line = "r,g,b" das linhas, --topo-hot = cor da linha destacada)
  let LINE = "11,27,43", HOT = "rgba(14,116,144,.5)";
  function readColors() {
    const cs = getComputedStyle(canvas);
    LINE = cs.getPropertyValue("--topo-line").trim() || LINE;
    HOT = cs.getPropertyValue("--topo-hot").trim() || HOT;
  }
  readColors();
  addEventListener("palette", readColors);

  function draw(t) {
    m.x += (m.tx - m.x) * .08; m.y += (m.ty - m.y) * .08;
    const s = 0.0042, z = t * 0.00006;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = i * CELL, y = j * CELL;
      let v = fbm(x * s + z, y * s - z * .7);
      const dx = x - m.x, dy = y - m.y;
      v += 0.22 * Math.exp(-(dx * dx + dy * dy) / 26000);
      field[j * cols + i] = v;
    }
    ctx.clearRect(0, 0, W, H);
    for (let L = 1; L <= LEVELS; L++) {
      const iso = 0.12 + L * 0.072;
      const hot = L === 7;
      ctx.beginPath();
      ctx.strokeStyle = hot ? HOT : `rgba(${LINE},${0.05 + (L % 3 === 0 ? .06 : 0)})`;
      ctx.lineWidth = hot ? 1.4 : 1;
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
        const a = field[j * cols + i], b = field[j * cols + i + 1], c = field[(j + 1) * cols + i + 1], d = field[(j + 1) * cols + i];
        let idx = 0;
        if (a > iso) idx |= 8; if (b > iso) idx |= 4; if (c > iso) idx |= 2; if (d > iso) idx |= 1;
        if (idx === 0 || idx === 15) continue;
        const x = i * CELL, y = j * CELL;
        const lerp = (p, q) => (iso - p) / (q - p || 1e-6);
        const top = [x + CELL * lerp(a, b), y], right = [x + CELL, y + CELL * lerp(b, c)];
        const bottom = [x + CELL * lerp(d, c), y + CELL], left = [x, y + CELL * lerp(a, d)];
        const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
        switch (idx) {
          case 1: case 14: seg(left, bottom); break;
          case 2: case 13: seg(bottom, right); break;
          case 3: case 12: seg(left, right); break;
          case 4: case 11: seg(top, right); break;
          case 5: seg(left, top); seg(bottom, right); break;
          case 6: case 9: seg(top, bottom); break;
          case 7: case 8: seg(left, top); break;
          case 10: seg(left, bottom); seg(top, right); break;
        }
      }
      ctx.stroke();
    }
  }

  if (reduce) { draw(0); return; }
  let visible = false, running = false, last = 0;
  function loop(now) {
    if (!visible || document.hidden) { running = false; return; }
    running = true; requestAnimationFrame(loop);
    if (now - last < (small ? 66 : 40)) return;
    last = now; draw(now);
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !running) requestAnimationFrame(loop); }, { rootMargin: "100px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible && !running) requestAnimationFrame(loop); });
})();
