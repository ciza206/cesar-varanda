/* Fumaça líquida em brasa (WebGL, shader próprio).
   Ruído com "domain warping" + reação ao rato/dedo + grão. Pausa fora do ecrã e com a aba escondida.
   Sem WebGL ou com "reduzir movimento": um quadro parado (ou só o gradiente do CSS). */
(function () {
  const canvas = document.querySelector(".hero-gl");
  if (!canvas) return;
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power", preserveDrawingBuffer: false });
  if (!gl) { canvas.style.background = "radial-gradient(80% 70% at 30% 30%, rgba(var(--ember-rgb),.35), transparent 60%), var(--gl-deep, #f4fbfd)"; return; }

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 760px)").matches;

  const vert = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
  const frag = `
precision mediump float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse; uniform float uHover;
uniform float uLight; uniform vec3 cDeep; uniform vec3 cBurnt; uniform vec3 cMain; uniform vec3 cHi; uniform vec3 cAcc1; uniform vec3 cAcc2;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++){ v += a * noise(p); p = r * p * 2.02 + 0.03; a *= 0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes.xy;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes.xy) / uRes.y;
  float t = uTime * 0.045;
  vec2 m = (uMouse - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float d = length(p - m);
  p += (p - m) * 0.18 * uHover * exp(-d * 2.2);           // o cursor "empurra" a fumaça
  vec2 q = vec2(fbm(p * 1.6 + vec2(0.0, t)), fbm(p * 1.6 + vec2(5.2, -t)));
  vec2 r = vec2(fbm(p * 1.4 + 3.6 * q + vec2(1.7, 9.2) + t * 1.4), fbm(p * 1.4 + 3.6 * q + vec2(8.3, 2.8) - t));
  float f = fbm(p * 1.2 + 4.0 * r);
  vec3 deep = cDeep;
  vec3 ember = cMain;
  vec3 burnt = cBurnt;
  vec3 cream = cHi;
  vec3 col = mix(deep, burnt, smoothstep(0.25, 0.75, f));
  col = mix(col, ember, smoothstep(0.55, 0.95, f * (0.75 + 0.6 * r.x)));
  col = mix(col, cream, smoothstep(0.86, 1.08, f + 0.25 * q.y) * 0.55);
  vec3 pink = cAcc1;
  vec3 violet = cAcc2;
  col = mix(col, pink, smoothstep(0.55, 0.85, q.x * 1.25 - r.y * 0.35) * 0.42);   // veios rosa-choque
  col = mix(col, violet, smoothstep(0.62, 0.95, r.y * 1.2 - f * 0.3) * 0.32);     // e um toque violeta
  col += ember * 0.18 * uHover * exp(-d * 3.5);            // brilho onde o cursor está
  float vg = smoothstep(1.25, 0.1, length((uv - vec2(0.42, 0.5)) * vec2(1.2, 1.0)));
  // paleta escura: as bordas escurecem; paleta clara (ciano): as bordas clareiam para o branco, sem cinzento
  col = mix(col * (0.55 + 0.65 * vg), mix(col, cHi, (1.0 - vg) * 0.55), uLight);
  float g = hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5;  // grão
  col += g * mix(0.06, 0.018, uLight);
  gl_FragColor = vec4(col, 1.0);
}`;

  function shader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.style.background = "var(--gl-deep, #f4fbfd)"; return; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  // cores da paleta ativa (variáveis --gl-* do CSS)
  function setColors() {
    const cs = getComputedStyle(document.documentElement);
    ["Deep", "Burnt", "Main", "Hi", "Acc1", "Acc2"].forEach((k) => {
      const hex = cs.getPropertyValue("--gl-" + k.toLowerCase()).trim() || "#000000";
      const n = parseInt(hex.slice(1), 16);
      gl.uniform3f(gl.getUniformLocation(prog, "c" + k), (n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255);
      if (k === "Deep") gl.uniform1f(gl.getUniformLocation(prog, "uLight"), ((n >> 16 & 255) + (n >> 8 & 255) + (n & 255)) / 765 > 0.5 ? 1 : 0); // fundo claro?
    });
  }
  setColors();
  window.addEventListener("palette", () => { setColors(); if (reduce) gl.drawArrays(gl.TRIANGLES, 0, 3); });
  const uRes = gl.getUniformLocation(prog, "uRes"), uTime = gl.getUniformLocation(prog, "uTime"), uMouse = gl.getUniformLocation(prog, "uMouse"), uHover = gl.getUniformLocation(prog, "uHover");

  // resolução reduzida: a fumaça é suave, não precisa de pixels cheios (poupa bateria no telemóvel)
  const scale = small ? 0.42 : 0.6;
  function resize() {
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.max(2, Math.round(r.width * scale));
    canvas.height = Math.max(2, Math.round(r.height * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
  }
  resize();
  // só redimensiona quando a largura muda (no telemóvel a barra de endereço muda a altura ao rolar e
  // redimensionar apagava o desenho → piscar)
  let lastW = innerWidth;
  addEventListener("resize", () => { if (Math.abs(innerWidth - lastW) < 2) return; lastW = innerWidth; resize(); });

  const mouse = { x: 0.62, y: 0.55, tx: 0.62, ty: 0.55, h: 0, th: 0 };
  const panel = canvas.parentElement;
  panel.addEventListener("pointermove", (e) => {
    const r = panel.getBoundingClientRect();
    mouse.tx = (e.clientX - r.left) / r.width; mouse.ty = 1 - (e.clientY - r.top) / r.height; mouse.th = 1;
  });
  panel.addEventListener("pointerleave", () => { mouse.th = 0; });

  let visible = true, running = false, t0 = performance.now(), last = 0;
  function frame(now) {
    if (!visible || document.hidden) { running = false; return; }
    running = true;
    requestAnimationFrame(frame);
    if (small && now - last < 33) return; // ~30 fps no telemóvel
    last = now;
    mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06; mouse.h += (mouse.th - mouse.h) * 0.04;
    gl.uniform1f(uTime, (now - t0) / 1000 + 40.0);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.uniform1f(uHover, mouse.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  if (reduce) { gl.uniform1f(uTime, 42.0); gl.uniform2f(uMouse, .6, .5); gl.uniform1f(uHover, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); return; }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !running) requestAnimationFrame(frame); }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible && !running) requestAnimationFrame(frame); });
  requestAnimationFrame(frame);
})();
