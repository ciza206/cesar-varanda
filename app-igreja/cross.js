/* Cruz 3D de fundo: ouro escovado, feixes de luz e partículas. Gira com a rolagem da página.
   Leve no telemóvel: pixelRatio <= 1.5, sem sombras, sem bloom; só desenha quando algo muda; pausa com a aba oculta. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const html = document.documentElement;
const canvas = document.querySelector("canvas.gl");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobileMQ = matchMedia("(max-width: 860px)");
const lowPower = matchMedia("(max-width: 860px), (hover: none)").matches;

function hasWebGL() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

if (canvas && hasWebGL()) {
  try { init(); } catch (err) { html.classList.remove("gl-on"); html.classList.add("gl-fail"); }
} else html.classList.add("gl-fail");

function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(DPR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const BG = new THREE.Color("#050814");
  const scene = new THREE.Scene();
  scene.background = BG;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  camera.position.set(0, 0, 12);

  /* ---------- textura de metal escovado (riscos finos, gerados em canvas) ---------- */
  function brushed(rot) {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#8a8a8a"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const y = Math.random() * 256, v = (90 + Math.random() * 120) | 0;
      g.fillStyle = `rgba(${v},${v},${v},${0.18 + Math.random() * 0.32})`;
      g.fillRect(Math.random() * -60, y, 256 + 120, 0.5 + Math.random() * 1.1);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.center.set(0.5, 0.5); t.rotation = rot;
    return t;
  }
  const goldProps = { color: new THREE.Color("#f0c27a"), metalness: 1, roughness: 0.46, clearcoat: 0.3, clearcoatRoughness: 0.12, envMapIntensity: 1.35 };
  const matV = new THREE.MeshPhysicalMaterial({ ...goldProps, roughnessMap: brushed(Math.PI / 2) });
  const matH = new THREE.MeshPhysicalMaterial({ ...goldProps, roughnessMap: brushed(0) });

  /* ---------- a cruz (latina): haste 3.3, braço 2.0, cruzamento a ~1/4 do topo ---------- */
  const W = 0.34, H = 3.3, ARM = 2.0, YC = 0.72;
  const cross = new THREE.Group();
  const seg = lowPower ? 3 : 5;
  const vBeam = new THREE.Mesh(new RoundedBoxGeometry(W, H, W, seg, 0.05), matV);
  const hBeam = new THREE.Mesh(new RoundedBoxGeometry(ARM, W, W, seg, 0.05), matH);
  hBeam.position.y = YC;
  cross.add(vBeam, hBeam);
  // filete de luz embutido (frente e verso): dá a sensação de "luz interior"
  const inlayMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.25, 0.8), toneMapped: false });
  for (const z of [W / 2 + 0.004, -W / 2 - 0.004]) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.026, H - 0.5, 0.006), inlayMat); a.position.z = z;
    const b = new THREE.Mesh(new THREE.BoxGeometry(ARM - 0.5, 0.026, 0.006), inlayMat); b.position.set(0, YC, z);
    cross.add(a, b);
  }
  const pivot = new THREE.Group(); // posição/escala por secção
  pivot.add(cross);
  scene.add(pivot);

  /* ---------- luzes ---------- */
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 4, 6); scene.add(key);
  const rimA = new THREE.PointLight(0xffc080, 40, 0, 2); rimA.position.set(-3.2, 1.5, -2.2); scene.add(rimA);
  const rimB = new THREE.PointLight(0xffc080, 30, 0, 2); rimB.position.set(3.2, -1.2, -2); scene.add(rimB);
  const front = new THREE.PointLight(0xffffff, 6, 0, 2); front.position.set(0, 0.6, 4); scene.add(front);

  /* ---------- feixes de luz (planos aditivos a partir do cruzamento) ---------- */
  const rays = (() => {
    const N = lowPower ? 16 : 24, pos = [], uv = [], k = [], idx = [];
    for (let i = 0; i < N; i++) {
      const ang = (i / N) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const w = 0.12 + Math.random() * 0.5, len = 5 + Math.random() * 5;
      const c = Math.cos(ang), s = Math.sin(ang), base = pos.length / 3;
      const pts = [[-w / 2, 0], [w / 2, 0], [-w * 1.8, len], [w * 1.8, len]];
      const uvs = [[0, 0], [1, 0], [0, 1], [1, 1]];
      const seed = Math.random() * 6.28, amp = 0.35 + Math.random() * 0.65;
      pts.forEach(([x, y], j) => { pos.push(x * c - y * s, x * s + y * c, 0); uv.push(...uvs[j]); k.push(seed, amp); });
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("aK", new THREE.Float32BufferAttribute(k, 2));
    g.setIndex(idx);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color() }, uI: { value: 1 }, uTime: { value: 0 } },
      vertexShader: `attribute vec2 aK; varying vec2 vUv; varying float vA; uniform float uTime;
        void main(){ vUv = uv; vA = aK.y * (0.55 + 0.45 * sin(uTime * 0.6 + aK.x)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uI; varying vec2 vUv; varying float vA;
        void main(){ float along = smoothstep(0.0, 0.12, vUv.y) * pow(1.0 - vUv.y, 1.8);
          float edge = pow(1.0 - abs(vUv.x - 0.5) * 2.0, 2.4);
          gl_FragColor = vec4(uColor * along * edge * vA * uI * 0.22, 1.0); }`,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(0, YC, -1.6);
    return mesh;
  })();
  pivot.add(rays);

  /* ---------- halo suave atrás da cruz ---------- */
  const glowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color() }, uI: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uI; varying vec2 vUv;
      void main(){ float d = length(vUv - 0.5) * 2.0; float g = exp(-d * d * 5.0) * 0.55 + exp(-d * 14.0) * 0.5;
        gl_FragColor = vec4(uColor * g * uI * 0.5, 1.0); }`,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), glowMat);
  glow.position.set(0, YC * 0.6, -2.2);
  pivot.add(glow);

  /* ---------- partículas de luz/poeira (movimento todo no shader) ---------- */
  const PN = lowPower ? 240 : 650;
  const pp = new Float32Array(PN * 3), ps = new Float32Array(PN * 2);
  for (let i = 0; i < PN; i++) {
    pp[i * 3] = (Math.random() - 0.5) * 16; pp[i * 3 + 1] = (Math.random() - 0.5) * 10; pp[i * 3 + 2] = -5 + Math.random() * 8;
    ps[i * 2] = Math.random() * 6.28; ps[i * 2 + 1] = 0.4 + Math.random();
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  pg.setAttribute("aS", new THREE.BufferAttribute(ps, 2));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color() }, uPx: { value: DPR }, uScroll: { value: 0 } },
    vertexShader: `attribute vec2 aS; uniform float uTime; uniform float uPx; uniform float uScroll; varying float vT;
      void main(){ vec3 p = position;
        p.y = mod(p.y + uTime * 0.12 * aS.y + uScroll * 3.0 * aS.y + 5.0, 10.0) - 5.0;
        p.x += sin(uTime * 0.3 + aS.x) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vT = 0.55 + 0.45 * sin(uTime * 1.3 + aS.x * 3.0);
        gl_PointSize = (2.0 + aS.y * 3.2) * uPx * (9.0 / -mv.z);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; varying float vT;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); a *= a;
        gl_FragColor = vec4(uColor * a * vT * 0.9, 1.0); }`,
  });
  const points = new THREE.Points(pg, pMat);
  scene.add(points);

  /* ---------- pós-processamento (só computador): bloom suave ---------- */
  let composer = null, bloom = null;
  if (!lowPower) {
    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.5, 0.86);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  /* ---------- tamanho ---------- */
  let W0 = 0, H0 = 0, visH = 1, visW = 1;
  function resize(force) {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    if (!force && w === W0 && Math.abs(h - H0) < 120) return false; // ignora a barra do navegador no telemóvel
    W0 = w; H0 = h;
    renderer.setSize(w, h, false);
    if (composer) { composer.setPixelRatio(DPR); composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2); }
    camera.aspect = w / h; camera.updateProjectionMatrix();
    visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    visW = visH * camera.aspect;
    return true;
  }
  resize(true);

  /* ---------- estados por secção (lidos do HTML: data-cross / data-cross-m) ---------- */
  let keys = [];
  const col = (hex) => new THREE.Color(hex);
  function readKeys() {
    const m = mobileMQ.matches, vh = innerHeight;
    keys = Array.from(document.querySelectorAll("[data-cross]")).map((el) => {
      let d = {};
      try { d = JSON.parse((m && el.dataset.crossM) || el.dataset.cross); } catch { /* ok */ }
      const r = el.getBoundingClientRect(), top = r.top + scrollY, h = r.height;
      let a = top - vh * 0.45, b = top + h - vh * 0.75;
      if (b < a) a = b = (a + b) / 2;
      return { a, b, x: d.x || 0, y: d.y || 0, s: d.s || 1, r: d.r ?? 1, d: d.d ?? 1, c: col(d.c || "#ffcf8a") };
    });
    if (keys.length) keys[0].a = -1e9;
  }
  readKeys();

  const ss = (t) => t * t * (3 - 2 * t);
  const tgt = { x: 0, y: 0, s: 1, r: 1, d: 1, c: new THREE.Color(), rot: 0 };
  function target() {
    const y = scrollY;
    let k0 = keys[0], k1 = keys[0], t = 0;
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (y <= k.b || i === keys.length - 1) {
        if (y >= k.a || i === 0) { k0 = k1 = k; t = 0; }
        else { k0 = keys[i - 1]; k1 = k; t = ss(Math.min(1, Math.max(0, (y - k0.b) / Math.max(1, k.a - k0.b)))); }
        break;
      }
    }
    for (const p of ["x", "y", "s", "r", "d"]) tgt[p] = k0[p] + (k1[p] - k0[p]) * t;
    tgt.c.copy(k0.c).lerp(k1.c, t);
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    tgt.p = Math.min(1, Math.max(0, y / max));
    tgt.rot = tgt.p * Math.PI * 4; // duas voltas ao longo da página
  }
  target();
  const curS = { x: tgt.x, y: tgt.y, s: tgt.s, r: tgt.r, d: tgt.d, c: tgt.c.clone(), rot: tgt.rot, p: tgt.p };

  function baseScale() {
    // cruz com ~56% da altura visível, sem passar de ~78% da largura
    return Math.min((visH * 0.56) / H, (visW * 0.78) / ARM);
  }

  /* ---------- ciclo de desenho (só quando algo muda) ---------- */
  const clock = new THREE.Clock();
  let raf = 0, last = performance.now(), acc = 0, time = 0, dirty = true;
  const ambientStep = reduce ? Infinity : lowPower ? 1 / 30 : 1 / 60;
  const tmpC = new THREE.Color();

  function apply() {
    const bs = baseScale() * curS.s;
    pivot.position.set(curS.x * visW, curS.y * visH, 0);
    pivot.scale.setScalar(bs);
    const sway = reduce ? 0 : Math.sin(time * 0.5) * 0.04;
    cross.rotation.set(0.06 + Math.sin(time * 0.35) * 0.03 * (reduce ? 0 : 1), curS.rot - 0.5, sway);
    cross.position.y = reduce ? 0 : Math.sin(time * 0.8) * 0.06;
    rays.rotation.z = time * 0.025 + curS.rot * 0.08;
    tmpC.copy(curS.c);
    rays.material.uniforms.uColor.value.copy(tmpC);
    rays.material.uniforms.uI.value = curS.r * curS.d;
    rays.material.uniforms.uTime.value = time;
    glowMat.uniforms.uColor.value.copy(tmpC);
    glowMat.uniforms.uI.value = curS.d;
    pMat.uniforms.uColor.value.copy(tmpC).lerp(new THREE.Color(1, 1, 1), 0.35);
    pMat.uniforms.uTime.value = time;
    pMat.uniforms.uScroll.value = curS.p;
    rimA.color.copy(tmpC); rimB.color.copy(tmpC);
    rimA.intensity = 40 * curS.d; rimB.intensity = 30 * curS.d;
    key.intensity = 1.6 * (0.6 + 0.4 * curS.d);
    front.intensity = 6 * curS.d;
    scene.environmentIntensity = 0.55 + 0.45 * curS.d;
    const di = Math.min(1, curS.d); inlayMat.color.setRGB(1.3 * di, 1.02 * di, 0.66 * di);
    if (bloom) bloom.strength = 0.22 + 0.16 * Math.min(1.2, curS.r * curS.d);
  }
  function draw() { if (composer) composer.render(); else renderer.render(scene, camera); }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.06, (now - last) / 1000); last = now;
    target();
    const f = 1 - Math.exp(-dt * (reduce ? 20 : 4.5));
    let moving = false;
    for (const p of ["x", "y", "s", "r", "d", "rot", "p"]) {
      const d = tgt[p] - curS[p];
      if (Math.abs(d) > 1e-4) { curS[p] += d * f; moving = true; } else curS[p] = tgt[p];
    }
    if (Math.abs(curS.c.r - tgt.c.r) + Math.abs(curS.c.g - tgt.c.g) + Math.abs(curS.c.b - tgt.c.b) > 1e-3) { curS.c.lerp(tgt.c, f); moving = true; }
    acc += dt;
    if (!moving && !dirty && acc < ambientStep) return;
    acc = 0; dirty = false;
    time = reduce ? 0 : clock.getElapsedTime();
    apply();
    draw();
    frames++;
  }
  let frames = 0;
  window.__cross = { frames: () => frames };

  function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

  let rT;
  addEventListener("resize", () => {
    clearTimeout(rT);
    rT = setTimeout(() => { if (resize(false)) dirty = true; readKeys(); dirty = true; }, 120);
  }, { passive: true });
  addEventListener("load", () => { readKeys(); dirty = true; });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { readKeys(); dirty = true; });
  if (window.ScrollTrigger) window.ScrollTrigger.addEventListener("refresh", () => { readKeys(); dirty = true; });

  apply(); draw();
  html.classList.add("gl-on");
  start();
}
