// Miradouro Residences: tour imobiliário em 3D (Three.js). Marca fictícia, dados de exemplo.
// Exterior: edifício de luxo ao pôr do sol, reflexos reais do céu no vidro, sombras suaves.
// Escolher piso → frações (disponível / reservada / vendida) → entrar → visita às divisões.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Sky } from "three/addons/objects/Sky.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

const $ = (s) => document.querySelector(s);
const gsap = window.gsap;
const mobile = matchMedia("(max-width: 860px)").matches || matchMedia("(pointer: coarse)").matches;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const bootBar = $(".boot-bar i");
const setBoot = (p) => { bootBar.style.width = `${Math.round(p * 100)}%`; };

// ---------------------------------------------------------------- dados (fictícios)
const FLOORS = 14, LOBBY = 6.2, FH = 3.45, W = 30, D = 19, BAL = 2.4;
const yOf = (f) => LOBBY + (f - 1) * FH; // piso f começa aqui
const eur = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const STATUS = { av: "Disponível", re: "Reservada", so: "Vendida" };
function hash(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
const UNITS = [];
for (let f = 1; f <= FLOORS; f++) {
  if (f >= 13) {
    const area = f === 13 ? 238 : 256;
    UNITS.push({ f, id: `${f}`, q: [0, 1, 2, 3], typ: "T4 Penthouse", area, view: "360° · rio e castelo", price: Math.round(area * (11800 + (f - 13) * 600) / 1000) * 1000, st: f === 13 ? "re" : "av" });
    continue;
  }
  const defs = [
    { k: "A", q: [0], typ: "T2", area: 96, view: "Frente rio · poente" },
    { k: "B", q: [1], typ: "T3", area: 134, view: "Frente rio · nascente" },
    { k: "C", q: [2], typ: "T1", area: 64, view: "Jardim interior" },
    { k: "D", q: [3], typ: "T2", area: 92, view: "Castelo de São Jorge" },
  ];
  defs.forEach((d, i) => {
    const r = hash(f * 10 + i);
    const st = r < 0.42 ? "so" : r < 0.6 ? "re" : "av";
    const perM2 = 7600 + f * 140 + (d.q[0] < 2 ? 900 : 0);
    UNITS.push({ f, id: `${f}${d.k}`, q: d.q, typ: d.typ, area: d.area, view: d.view, price: Math.round(d.area * perM2 / 1000) * 1000, st });
  });
}

// ---------------------------------------------------------------- renderer
const canvas = $(".gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.68;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const pmrem = new THREE.PMREMGenerator(renderer);

const camera = new THREE.PerspectiveCamera(mobile ? 50 : 38, innerWidth / innerHeight, 2, 5000); // near 2 m: evita tremuras no chão (z-fighting)
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.06;

// sol ao fim da tarde (o mesmo para exterior e interior)
const SUN_EL = 6.5, SUN_AZ = 32;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - SUN_EL), THREE.MathUtils.degToRad(SUN_AZ));

function makeSky() {
  const sky = new Sky(); sky.scale.setScalar(4500); sky.isSky = true;
  const u = sky.material.uniforms;
  u.turbidity.value = 7.5; u.rayleigh.value = 2.4; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.88;
  u.sunPosition.value.copy(sunDir);
  return sky;
}
// mapa de reflexos provisório (céu procedural) até a foto 360 carregar
const envScene = new THREE.Scene(); envScene.add(makeSky());
const envMap = pmrem.fromScene(envScene, 0.02).texture;

// ---------------------------------------------------------------- texturas reais (tex/)
const manager = new THREE.LoadingManager();
const texReady = new Promise((r) => { manager.onLoad = r; setTimeout(r, 12000); });
manager.onProgress = (_u, done, total) => setBoot(0.55 + 0.3 * (done / total));
const loader = new THREE.TextureLoader(manager);
const maxAniso = renderer.capabilities.getMaxAnisotropy();
function T(name, rx = 1, ry = rx) {
  const t = loader.load(`tex/${name}.webp`);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry); t.anisotropy = Math.min(maxAniso, mobile ? 4 : 8);
  return t;
}
// céu 360 (foto) → fundo + reflexos no vidro
const skyTex = loader.load("tex/ceu.jpg", (t) => {
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const env = pmrem.fromEquirectangular(t).texture;
  for (const sc of [ext, int]) {
    sc.background = t; sc.environment = env;
    sc.backgroundRotation.y = sc.environmentRotation.y = SKY_ROT;
    sc.traverse((o) => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; ms.forEach((m) => { if ("envMap" in m && m.envMap === envMap) { m.envMap = env; m.needsUpdate = true; } }); });
    sc.children.filter((o) => o.isSky).forEach((o) => sc.remove(o));
  }
  window.__ENV = env;
  if (typeof kick === "function") kick();
});
void skyTex;
// rotação do céu para o sol da foto coincidir com a luz do sol da cena
const SKY_ROT = Math.atan2(sunDir.z, sunDir.x) + Math.PI * (2 * 0.333 - 1);

// ---------------------------------------------------------------- texturas procedimentais
function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  return t;
}
const paving = T("calcada", 34); void (() => {
  g.fillStyle = "#cfc3b0"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 128) {
    const o = (y / 64) % 2 ? 64 : 0; const v = 190 + Math.random() * 30;
    g.fillStyle = `rgb(${v + 12},${v + 4},${v - 10})`; g.fillRect(x + o + 1, y + 1, 126, 62);
  }
});
const oak = T("soalho", 4); void (() => {
  const pw = 128;
  for (let x = 0; x < w; x += pw) for (let y = -Math.random() * 400; y < h; y += 380 + Math.random() * 300) {
    const v = Math.random() * 18;
    const grad = g.createLinearGradient(x, 0, x + pw, 0);
    grad.addColorStop(0, `rgb(${178 + v},${132 + v},${92 + v})`); grad.addColorStop(1, `rgb(${168 + v},${122 + v},${84 + v})`);
    g.fillStyle = grad; g.fillRect(x, y, pw, 700);
    g.strokeStyle = "rgba(60,35,15,.25)"; g.lineWidth = 2; g.strokeRect(x, y, pw, 700);
    for (let k = 0; k < 18; k++) { g.strokeStyle = `rgba(90,55,25,${Math.random() * 0.08})`; g.beginPath(); const xx = x + Math.random() * pw; g.moveTo(xx, y); g.bezierCurveTo(xx + 6, y + 200, xx - 6, y + 400, xx + 3, y + 700); g.stroke(); }
  }
});
const marble = T("marmore", 1); void (() => {
  g.fillStyle = "#f1eee9"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = `rgba(120,115,110,${0.08 + Math.random() * 0.18})`; g.lineWidth = 0.6 + Math.random() * 2.2;
    g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y);
    while (y < h) { x += (Math.random() - 0.5) * 60; y += 30 + Math.random() * 50; g.lineTo(x, y); }
    g.stroke();
  }
});
const rugTex = T("tapete", 2); void (() => {
  g.fillStyle = "#c9b9a2"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = Math.random() * 40; g.fillStyle = `rgba(${150 + v},${132 + v},${110 + v},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  g.strokeStyle = "rgba(90,70,50,.35)"; g.lineWidth = 10; g.strokeRect(30, 30, w - 60, h - 60);
});

const asphalt = T("asfalto", 200); void (() => {
  g.fillStyle = "#4a4743"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) { const v = 55 + Math.random() * 40; g.fillStyle = `rgba(${v},${v - 2},${v - 5},.55)`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
});
const grassTex = T("relva", 3); void (() => {
  g.fillStyle = "#4f6334"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 30000; i++) { const v = Math.random(); g.fillStyle = v > .5 ? "rgba(98,124,62,.6)" : "rgba(52,70,32,.6)"; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 3); }
});
// "quarto" visto através do vidro: parede quente, quadro, cortina
const roomWallLit = canvasTex(256, 128, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#f7dcb4"); gr.addColorStop(1, "#b88a5c"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(60,40,25,.55)"; g.fillRect(w * .1, h * .3, w * .22, h * .3);
  g.fillStyle = "rgba(255,245,225,.5)"; g.fillRect(w * .72, 0, w * .2, h);
});
const roomWallDim = canvasTex(256, 128, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#6d6358"); gr.addColorStop(1, "#3c352f"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(20,16,12,.5)"; g.fillRect(w * .55, h * .25, w * .25, h * .35);
});
const facadeTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
  for (let y = 18; y < h - 10; y += 40) for (let x = 14; x < w - 10; x += 34) {
    g.fillStyle = Math.random() > 0.85 ? "#e9b27a" : "#5b636b"; g.fillRect(x, y, 16, 24);
    g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(x - 2, y + 24, 20, 3);
  }
}, [1, 1]);

// ---------------------------------------------------------------- materiais
const M = {
  stone: new THREE.MeshStandardMaterial({ map: T("pedra", 2), color: 0xffffff, roughness: 0.7, envMap, envMapIntensity: 0.6 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0x8b8378, roughness: 0.8, envMap, envMapIntensity: 0.4 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x0e161c, metalness: 0.35, roughness: 0.02, envMap, envMapIntensity: 1.8, clearcoat: 1, clearcoatRoughness: 0.02, reflectivity: 1, transparent: true, opacity: 0.6 }),
  bronze: new THREE.MeshStandardMaterial({ color: 0x7b5d41, metalness: 1, roughness: 0.32, envMap, envMapIntensity: 1 }),
  rail: new THREE.MeshPhysicalMaterial({ color: 0xbfd6dd, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.22, envMap, envMapIntensity: 1.4, depthWrite: false }),
  paving: new THREE.MeshStandardMaterial({ map: paving, roughness: 0.85, envMap, envMapIntensity: 0.3 }),
  grass: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x3d5228, roughness: 0.9, flatShading: true }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 1 }),
  water: new THREE.MeshPhysicalMaterial({ color: 0x24404d, metalness: 0.1, roughness: 0.06, envMap, envMapIntensity: 1.5, clearcoat: 1 }),
  pool: new THREE.MeshPhysicalMaterial({ color: 0x2fa3b8, roughness: 0.05, envMap, envMapIntensity: 1.2, clearcoat: 1 }),
  city: new THREE.MeshStandardMaterial({ color: 0xffffff, map: facadeTex, roughness: 0.85, envMap, envMapIntensity: 0.45 }),
  facades: ["fachada-amarela", "fachada-rosa", "fachada-azulejo"].map((n) => new THREE.MeshStandardMaterial({ map: T(n, 1), roughness: 0.82, envMap, envMapIntensity: 0.4 })),
  roof: new THREE.MeshStandardMaterial({ map: T("telhado", 3), roughness: 0.9 }),
  ground: new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.95, envMap, envMapIntensity: 0.25 }),
  lane: new THREE.MeshStandardMaterial({ color: 0xece6da, roughness: 0.8 }),
  lamp: new THREE.MeshStandardMaterial({ color: 0x1a1a1c, emissive: 0xffc27a, emissiveIntensity: 4 }),
  roomLit: [0, 1, 2, 3, 4, 5].map((i) => i === 2 ? new THREE.MeshStandardMaterial({ color: 0xfff2dc, emissive: 0xffd59a, emissiveIntensity: 1.6, side: THREE.BackSide })
    : i === 3 ? new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: 0.7, side: THREE.BackSide })
    : new THREE.MeshStandardMaterial({ map: roomWallLit, emissive: 0xffc58a, emissiveIntensity: 0.35, emissiveMap: roomWallLit, roughness: 0.9, side: THREE.BackSide })),
  roomDim: [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshStandardMaterial({ map: i < 2 || i > 3 ? roomWallDim : null, color: i === 2 ? 0x5a544d : i === 3 ? 0x4a3c30 : 0xffffff, roughness: 0.95, side: THREE.BackSide })),
};

// ---------------------------------------------------------------- cena exterior
const ext = new THREE.Scene();
ext.environment = envMap;
ext.add(makeSky());
ext.fog = new THREE.FogExp2(0xcf9a86, 0.0026);
const sun = new THREE.DirectionalLight(0xffcf9e, 3.2);
sun.position.copy(sunDir).multiplyScalar(160);
sun.castShadow = true;
sun.shadow.mapSize.set(mobile ? 1024 : 4096, mobile ? 1024 : 4096);
Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 72, bottom: -36, near: 20, far: 380 });
sun.shadow.radius = 3;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
ext.add(sun, sun.target);
ext.add(new THREE.HemisphereLight(0xffe2c4, 0x4a3a2e, 0.55));

const box = (w, h, d, mat, x = 0, y = 0, z = 0, parent = ext, cast = true) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
};

// chão, praça, relvado, espelho de água, rio
const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), M.ground); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ext.add(ground);
const plaza = new THREE.Mesh(new THREE.PlaneGeometry(110, 90), M.paving); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.02, 8); plaza.receiveShadow = true; ext.add(plaza);
[[-38, 30, 22, 26], [38, 30, 22, 26], [-38, -24, 22, 22], [38, -24, 22, 22]].forEach(([x, z, w, d]) => box(w, 0.4, d, M.grass, x, 0.2, z, ext, false));
box(24, 0.25, 6, M.stone, 0, 0.12, 26, ext, false);
const pool = new THREE.Mesh(new THREE.PlaneGeometry(23, 5), M.water); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.27, 26); ext.add(pool);
const river = new THREE.Mesh(new THREE.PlaneGeometry(3000, 900), M.water); river.rotation.x = -Math.PI / 2; river.position.set(0, 0.05, 620); ext.add(river);

// árvores (copas facetadas)
const treeGeo = new THREE.IcosahedronGeometry(1, 2), trunkGeo = new THREE.CylinderGeometry(0.16, 0.3, 3.2, 8);
{ const pos = treeGeo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = 1 + 0.18 * Math.sin(v.x * 5.1) * Math.cos(v.y * 4.3) + 0.12 * Math.sin(v.z * 6.7); v.multiplyScalar(n); pos.setXYZ(i, v.x, v.y, v.z); }
  treeGeo.computeVertexNormals(); }
const LEAVES = [0x3d5228, 0x4c6230, 0x35481f, 0x56692e].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
function tree(x, z, s = 1) {
  const t = new THREE.Group();
  const tr = new THREE.Mesh(trunkGeo, M.trunk); tr.position.y = 1.5; tr.castShadow = true; t.add(tr);
  const lm = LEAVES[(Math.random() * LEAVES.length) | 0];
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(treeGeo, lm); c.scale.setScalar(1.6 + Math.random() * 0.8); c.position.set((Math.random() - 0.5) * 1.4, 3.6 + i * 0.9, (Math.random() - 0.5) * 1.4); c.castShadow = true; t.add(c); }
  t.position.set(x, 0, z); t.scale.setScalar(s); ext.add(t);
}
for (let i = 0; i < 9; i++) { tree(-48 + i * 12, 46, 1.1); }
// faixas da avenida à frente e das ruas laterais
box(110, 0.18, 2.2, M.stone, 0, 0.09, 54.5, ext, false); // lancil/passeio
// candeeiros da praça (brilham com o bloom)
[[-26, 30], [26, 30], [-50, 52], [-25, 52], [0, 52], [25, 52], [50, 52], [-50, -30], [50, -30]].forEach(([x, z]) => {
  box(0.18, 4.2, 0.18, M.trunk, x, 2.1, z, ext);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), M.lamp); head.position.set(x, 4.35, z); ext.add(head);
});
[[-40, 25], [-34, 36], [40, 25], [34, 36], [-40, -20], [-34, -30], [40, -20], [34, -30], [-46, 5], [46, 5]].forEach(([x, z]) => tree(x, z, 1 + Math.random() * 0.3));

// cidade de Lisboa: fachadas pastel com janelas, telhados cor de telha
const LISBOA = [0xf3e6cf, 0xe9d3a8, 0xf0c9b6, 0xf7f2ea, 0xd9c7a7, 0xe8b9a0, 0xcfd8d6];
function city(parent, N, place) {
  const g = new THREE.BoxGeometry(1, 1, 1);
  const per = Math.ceil(N / 3);
  M.facades.forEach((fm) => {
    const inst = new THREE.InstancedMesh(g, [fm, fm, M.roof, M.roof, fm, fm], per);
    const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (let k = 0; k < per; k++) {
      const r = place(p, s); if (!r) { k--; continue; }
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.random() - 0.5) * 0.3);
      inst.setMatrixAt(k, mm.compose(p, q, s));
    }
    inst.castShadow = false; inst.receiveShadow = true; parent.add(inst);
  });
  void LISBOA;
}
// ---- bairro em quarteirões com ruas (ruas a cada 48 m: 36 m de quarteirão + 12 m de rua)
const P = 48, HALF = 18;
const streetsX = [-66, 66], streetsZ = [66, -74];
for (let k = 1; k <= 9; k++) { streetsX.push(66 + k * P, -66 - k * P); streetsZ.push(-74 - k * P); }
streetsZ.push(66 + P); // uma rua entre o lote e o rio
const lots = [], blocks = [];
const xs = [...streetsX].sort((a, b) => a - b), zs = [...streetsZ].sort((a, b) => a - b);
for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
  const x0 = xs[i] + 6, x1 = xs[i + 1] - 6, z0 = zs[j] + 6, z1 = zs[j + 1] - 6;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (x0 >= -66 && x1 <= 66 && z0 >= -74 && z1 <= 66) continue;   // o lote do Miradouro
  if (Math.hypot(cx, cz) > 560 || z1 > 150) continue;             // longe demais / rio
  blocks.push([cx, cz, x1 - x0, z1 - z0]);
  // lotes: 2×2 prédios encostados, alturas variadas (bairro lisboeta)
  const w = (x1 - x0 - 4) / 2, d = (z1 - z0 - 4) / 2;
  for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    if (Math.random() < 0.08) continue; // um ou outro pátio
    const near = Math.hypot(cx, cz) < 150;
    const h = near ? 7 + Math.random() * 6 : 9 + Math.random() * 14;
    lots.push([cx + ox * (w / 2 + 0.4), h / 2, cz + oz * (d / 2 + 0.4), w - 0.8 + Math.random() * 0.6, h, d - 0.8 + Math.random() * 0.6]);
  }
}
let lotI = 0;
city(ext, lots.length, (p, sc) => { const l = lots[lotI++ % lots.length]; p.set(l[0], l[1] + 0.25, l[2]); sc.set(l[3], l[4], l[5]); return true; });
// passeios em pedra à volta de cada quarteirão
{
  const g = new THREE.BoxGeometry(1, 1, 1);
  const swTex = T("calcada", 7); const sw = new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.85, envMap, envMapIntensity: 0.25 });
  const side = new THREE.InstancedMesh(g, sw, blocks.length);
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), pp = new THREE.Vector3(), ss = new THREE.Vector3();
  blocks.forEach(([cx, cz, w, d], i) => side.setMatrixAt(i, mm.compose(pp.set(cx, 0.12, cz), q, ss.set(w + 3, 0.24, d + 3))));
  side.receiveShadow = true; ext.add(side);
  // marcas tracejadas ao centro das ruas (até 420 m)
  const dashes = [];
  for (const x of streetsX) for (let z = -520; z <= 140; z += 9) if (Math.abs(x) < 420 && !(Math.abs(x) <= 66 && z > -74 && z < 66 && false)) dashes.push([x, z, 0.3, 4.5]);
  for (const z of streetsZ) for (let x = -520; x <= 520; x += 9) if (Math.abs(z) < 420) dashes.push([x, z, 4.5, 0.3]);
  const dm = new THREE.InstancedMesh(g, M.lane, dashes.length);
  dashes.forEach(([x, z, w, d], i) => dm.setMatrixAt(i, mm.compose(pp.set(x, 0.035, z), q, ss.set(w, 0.03, d))));
  ext.add(dm);
}
// arbustos reais (Poly Haven) junto à entrada
new GLTFLoader(manager).load("models/shrub_02/shrub_02_1k.gltf", (g) => {
  [[-14, 31], [-9, 31], [9, 31], [14, 31], [-17, 12], [17, 12], [-17, -2], [17, -2]].forEach(([x, z], i) => {
    const o = g.scene.clone(true); o.position.set(x, 0.05, z); o.rotation.y = i * 1.7; o.scale.setScalar(0.9 + (i % 3) * 0.15);
    o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); ext.add(o);
  });
});
// árvores de rua junto ao lote (as mais próximas da câmara)
for (const x of [-60, 60]) for (let z = -66; z <= 60; z += 14) tree(x + (x > 0 ? 3 : -3), z, 0.9);
for (let x = -54; x <= 54; x += 14) tree(x, 60 + 3, 0.9);
// margem do outro lado do rio
let farI = 0;
city(ext, 140, (p, sc) => { const h = 6 + Math.random() * 12; p.set(-1300 + (farI++) * 19 + Math.random() * 8, h / 2, 1090 + Math.random() * 60); sc.set(14, h, 14); return true; });

// ---------------------------------------------------------------- o edifício
const building = new THREE.Group(); ext.add(building);
const pickables = []; // vidro de cada fração (para tocar no edifício)
const glassByFloor = {}; // f -> [mesh por quadrante]
const Q = [[-1, 1], [1, 1], [-1, -1], [1, -1]]; // A frente-esq, B frente-dir, C trás-esq, D trás-dir

// embasamento: lobby em pé-direito duplo, pilares de pedra, pala
box(W + 1, 0.6, D + 1, M.stone, 0, 0.3, 0, building);
box(W - 3, LOBBY - 0.6, D - 3, M.glass, 0, LOBBY / 2, 0, building);
{ const lobbyRoom = new THREE.Mesh(new THREE.BoxGeometry(W - 4, LOBBY - 0.9, D - 4), M.roomLit); lobbyRoom.position.set(0, LOBBY / 2, 0); building.add(lobbyRoom); }
for (let i = -3; i <= 3; i++) { box(1, LOBBY - 0.6, 1, M.stone, i * 4.6, LOBBY / 2, D / 2 - 0.6, building); box(1, LOBBY - 0.6, 1, M.stone, i * 4.6, LOBBY / 2, -D / 2 + 0.6, building); }
box(16, 0.5, 6, M.stone, 0, LOBBY - 1.2, D / 2 + 2.6, building);
box(0.25, LOBBY - 1.4, 0.25, M.bronze, -7.5, (LOBBY - 1.4) / 2, D / 2 + 5.3, building);
box(0.25, LOBBY - 1.4, 0.25, M.bronze, 7.5, (LOBBY - 1.4) / 2, D / 2 + 5.3, building);

const mullionGeo = new THREE.BoxGeometry(0.12, FH - 0.35, 0.22);
const mullions = new THREE.InstancedMesh(mullionGeo, M.bronze, FLOORS * 70);
let mi = 0; const m4 = new THREE.Matrix4();
const glassGeoQ = new THREE.BoxGeometry(W / 2 - 0.4, FH - 0.38, D / 2 - 0.4);
const railFront = new THREE.BoxGeometry(W + 0.2, 1.1, 0.05);

for (let f = 1; f <= FLOORS; f++) {
  const y = yOf(f);
  const pent = f >= 13;
  const inset = pent ? (f === 14 ? 3.2 : 1.4) : 0; // penthouses recuados
  // laje de pedra com varandas à frente e atrás
  box(W + 0.6 - inset * 2, 0.36, D + BAL * 2 - inset * 2, M.stone, 0, y, 0, building);
  glassByFloor[f] = [];
  Q.forEach(([sx, sz], qi) => {
    const gm = new THREE.Mesh(new THREE.BoxGeometry(W / 2 - 0.4 - inset, FH - 0.38, D / 2 - 0.4 - inset), M.glass.clone());
    gm.position.set(sx * (W / 4 - inset / 2), y + 0.18 + (FH - 0.38) / 2, sz * (D / 4 - inset / 2));
    gm.castShadow = true; gm.receiveShadow = true;
    gm.userData = { f, q: qi };
    const lit = hash(f * 7 + qi) > 0.55;
    const room = new THREE.Mesh(new THREE.BoxGeometry(W / 2 - 1.2 - inset, FH - 0.6, D / 2 - 1.2 - inset), lit ? M.roomLit : M.roomDim);
    room.position.copy(gm.position); room.renderOrder = -1; building.add(room);
    // algumas casas com luz acesa (fim de tarde)
    if (lit) { gm.material.emissive = new THREE.Color(0xffb36b); gm.material.emissiveIntensity = 0.04; }
    gm.userData.baseEmissive = gm.material.emissive.clone(); gm.userData.baseEI = gm.material.emissiveIntensity;
    building.add(gm); glassByFloor[f].push(gm); pickables.push(gm);
  });
  // caixilhos de bronze nas fachadas
  const hx = W / 2 - 0.25 - inset, hz = D / 2 - 0.25 - inset, yc = y + 0.18 + (FH - 0.35) / 2;
  for (let x = -hx; x <= hx + 0.01; x += 2.15) { m4.makeTranslation(x, yc, hz); mullions.setMatrixAt(mi++, m4); m4.makeTranslation(x, yc, -hz); mullions.setMatrixAt(mi++, m4); }
  for (let z = -hz + 2.15; z < hz; z += 2.15) { m4.makeRotationY(Math.PI / 2).setPosition(hx, yc, z); mullions.setMatrixAt(mi++, m4); m4.makeRotationY(Math.PI / 2).setPosition(-hx, yc, z); mullions.setMatrixAt(mi++, m4); }
  // guarda-corpos de vidro nas varandas
  if (!pent || f === 13) {
    const zEdge = D / 2 + BAL - 0.1 - inset;
    [zEdge, -zEdge].forEach((z) => { const r = new THREE.Mesh(railFront, M.rail); r.scale.x = (W - inset * 2) / (W + 0.2); r.position.set(0, y + 0.18 + 0.55, z); building.add(r); });
  }
}
mullions.count = mi; mullions.castShadow = true; building.add(mullions);
// pilastras de pedra nos cantos, a toda a altura
const H = yOf(FLOORS) + FH;
[[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => box(1.1, yOf(13) - LOBBY + 0.4, 1.1, M.stone, sx * (W / 2 + 0.1), LOBBY + (yOf(13) - LOBBY) / 2, sz * (D / 2 + 0.1), building));
// cobertura: laje, piscina, pérgola
const roofY = yOf(FLOORS) + FH;
box(W - 6, 0.5, D - 6, M.stone, 0, roofY, 0, building);
const roofPool = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 4), M.pool); roofPool.position.set(-5, roofY + 0.35, 2.5); building.add(roofPool);
for (let i = 0; i < 9; i++) box(0.25, 0.25, 8, M.bronze, 3 + i * 1.1, roofY + 3, -1, building);
box(0.3, 3, 0.3, M.bronze, 3, roofY + 1.5, -5, building); box(0.3, 3, 0.3, M.bronze, 12, roofY + 1.5, -5, building);
box(0.3, 3, 0.3, M.bronze, 3, roofY + 1.5, 3, building); box(0.3, 3, 0.3, M.bronze, 12, roofY + 1.5, 3, building);
setBoot(0.55);

// ---------------------------------------------------------------- destaque de pisos e frações
const COLORS = { av: new THREE.Color(0x34d399), re: new THREE.Color(0xf5b942), so: new THREE.Color(0xf0626a) };
let selFloor = null, selUnit = null;
function paintFloors() {
  if (typeof kick === "function") kick();
  for (let f = 1; f <= FLOORS; f++) glassByFloor[f].forEach((gm, qi) => {
    const mat = gm.material;
    if (f === selFloor) {
      const u = UNITS.find((x) => x.f === f && x.q.includes(qi));
      const isSel = selUnit && u === selUnit;
      mat.emissive.copy(COLORS[u.st]); mat.emissiveIntensity = isSel ? 0.9 : 0.38;
    } else { mat.emissive.copy(gm.userData.baseEmissive); mat.emissiveIntensity = gm.userData.baseEI; }
  });
}

// ---------------------------------------------------------------- câmara exterior
const EXT_TARGET = new THREE.Vector3(0, H * 0.45, 0);
function extCameraDefaults() {
  controls.minDistance = mobile ? 70 : 60; controls.maxDistance = mobile ? 180 : 165;
  controls.maxPolarAngle = THREE.MathUtils.degToRad(86); controls.minPolarAngle = THREE.MathUtils.degToRad(35);
  controls.enablePan = false; controls.enableZoom = true; controls.rotateSpeed = 0.6;
  controls.autoRotate = !reduce; controls.autoRotateSpeed = 0.35;
}
if (mobile) camera.position.set(100, 50, 145); else camera.position.set(82, 36, 128);
controls.target.copy(EXT_TARGET);
extCameraDefaults();
controls.addEventListener("start", () => { controls.autoRotate = false; $(".hint").style.opacity = "0"; });

function flyTo(pos, target, dur = 1.6) {
  gsap?.killTweensOf(camera.position); gsap?.killTweensOf(controls.target);
  if (!gsap || reduce) { camera.position.copy(pos); controls.target.copy(target); return; }
  gsap.to(camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: dur, ease: "power3.inOut" });
  gsap.to(controls.target, { x: target.x, y: target.y, z: target.z, duration: dur, ease: "power3.inOut" });
}

// ---------------------------------------------------------------- interface: elevador → etiquetas na fachada → cartão com planta → Entrar
const liftTrack = $(".lift-track"), liftN = $(".lift-n"), liftFree = $(".lift-free");
const tagsBox = $(".tags"), sheet = $(".sheet"), enterBtn = $(".enter"), welcome = $(".welcome");
const floorName = (f) => (f >= 13 ? `Penthouse ${f - 12}` : `Piso ${f}`);
const unitName = (u) => (u.f >= 13 ? `PH${u.f - 12}` : u.id);
const STC = { av: "#34d399", re: "#f5b942", so: "#f0626a" };
const freeOn = (f) => UNITS.filter((u) => u.f === f && u.st === "av").length;

// elevador: um botão por piso, de cima para baixo; arrastar o dedo muda de piso
for (let f = FLOORS; f >= 1; f--) {
  const b = document.createElement("button");
  const free = freeOn(f);
  b.type = "button"; b.className = "lf" + (free ? "" : " none"); b.dataset.f = f; b.setAttribute("role", "option");
  b.setAttribute("aria-label", `${floorName(f)}, ${free ? free + " disponíveis" : "esgotado"}`);
  b.innerHTML = `<i class="free-dot"></i><span class="tick"></span><span class="num">${f >= 13 ? "PH" + (f - 12) : String(f).padStart(2, "0")}</span>`;
  liftTrack.appendChild(b);
}
let liftDrag = false, lastDragF = null;
const floorAt = (y) => { const el = document.elementFromPoint(liftTrack.getBoundingClientRect().left + 20, y)?.closest(".lf"); return el ? +el.dataset.f : null; };
liftTrack.addEventListener("pointerdown", (e) => { liftDrag = true; liftTrack.setPointerCapture(e.pointerId); const f = floorAt(e.clientY); if (f) { lastDragF = f; selectFloor(f); } });
liftTrack.addEventListener("pointermove", (e) => { if (!liftDrag) return; const f = floorAt(e.clientY); if (f && f !== lastDragF) { lastDragF = f; selectFloor(f, true); window.SFX?.play("tick"); } });
const liftUp = () => { liftDrag = false; lastDragF = null; };
liftTrack.addEventListener("pointerup", liftUp); liftTrack.addEventListener("pointercancel", liftUp);

// etiquetas na fachada (posição 3D de cada apartamento → ecrã)
let tags = [];
function anchorOf(u) {
  const y = yOf(u.f) + FH * 0.62;
  if (u.f >= 13) return { p: new THREE.Vector3(0, y, D / 2 + 1), n: new THREE.Vector3(0, 0, 1) };
  const [sx, sz] = Q[u.q[0]];
  return { p: new THREE.Vector3(sx * W / 4, y, sz * (D / 2 + BAL)), n: new THREE.Vector3(0, 0, sz) };
}
function buildTags(f) {
  tagsBox.innerHTML = ""; tags = [];
  UNITS.filter((u) => u.f === f).forEach((u) => {
    const el = document.createElement("button");
    el.type = "button"; el.className = "tag" + (u.st === "so" ? " sold" : "");
    el.innerHTML = `<i style="background:${STC[u.st]}"></i>${unitName(u)} · ${u.typ.split(" ")[0]} <small>${STATUS[u.st]}</small>`;
    el.addEventListener("click", () => selectUnit(u));
    tagsBox.appendChild(el);
    tags.push({ u, el, ...anchorOf(u) });
  });
}
const _v = new THREE.Vector3(), _c = new THREE.Vector3();
function updateTags() {
  if (mode !== "ext" || !tags.length) return;
  for (const t of tags) {
    _v.copy(t.p).project(camera);
    _c.copy(camera.position).sub(t.p);
    // só o lado do prédio virado para a câmara (com folga, para não piscar quando está de lado)
    const facing = t.u.f >= 13 || _c.normalize().dot(t.n) > 0.18;
    const off = _v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.05;
    t.el.classList.toggle("hide", !facing || off);
    t.el.classList.toggle("sel", t.u === selUnit);
    t.x = ((_v.x + 1) / 2) * innerWidth; t.y = ((1 - _v.y) / 2) * innerHeight;
  }
  // etiquetas que se tocam: a mais distante sobe uma linha
  const vis = tags.filter((t) => !t.el.classList.contains("hide")).sort((a, b) => a.x - b.x);
  vis.forEach((t, i) => { t.dy = 0; for (let j = 0; j < i; j++) { const o = vis[j]; if (Math.abs(o.x - t.x) < (mobile ? 74 : 110) && Math.abs((o.y - o.dy) - (t.y - t.dy)) < 30) t.dy = o.dy + 32; } });
  for (const t of tags) t.el.style.transform = `translate(${t.x}px, ${t.y - (t.dy || 0)}px) translate(-50%, calc(-100% - 10px))`;
}

// planta do piso em SVG: 4 apartamentos (ou o penthouse inteiro), varandas à frente e atrás
function planSVG(f, sel) {
  const us = UNITS.filter((u) => u.f === f);
  const ph = f >= 13;
  const cell = (x, y, w, h, u) => {
    const on = u === sel;
    return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.2" fill="${on ? "rgba(227,192,141,.9)" : STC[u.st] + "33"}" stroke="${on ? "#e3c08d" : STC[u.st]}" stroke-width="${on ? 0.8 : 0.4}"/>
      <text x="${x + w / 2}" y="${y + h / 2 + 1.6}" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="4.2" fill="${on ? "#1a120b" : "#f4ecd8"}">${ph ? "PH" + (f - 12) : u.id}</text>
      ${ph ? "" : `<line x1="${x + w * 0.55}" y1="${y + 1}" x2="${x + w * 0.55}" y2="${y + h - 1}" stroke="${on ? "#1a120b55" : "#f4ecd822"}" stroke-width=".3"/>`}</g>`;
  };
  let inner = "";
  if (ph) inner = cell(4, 6, 52, 28, us[0]);
  else {
    const by = { 0: [4, 6], 1: [31, 6], 2: [4, 21], 3: [31, 21] };
    us.forEach((u) => { const [x, y] = by[u.q[0]]; inner += cell(x, y, 25, 13, u); });
  }
  return `<svg viewBox="0 0 60 40" aria-hidden="true">
    <rect x="2" y="2" width="56" height="3" rx="1" fill="#f4ecd810"/><rect x="2" y="35" width="56" height="3" rx="1" fill="#f4ecd810"/>
    <text x="30" y="4.4" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="1.9" fill="#f4ecd866">VARANDA · FRENTE RIO</text>
    ${inner}</svg>`;
}

function renderSheet() {
  const f = selFloor, u = selUnit;
  const us = UNITS.filter((x) => x.f === f);
  const chips = $(".sh-chips"); chips.innerHTML = "";
  us.forEach((x) => {
    const c = document.createElement("button");
    c.type = "button"; c.className = "chip-u"; c.setAttribute("role", "tab"); c.setAttribute("aria-selected", String(x === u));
    c.innerHTML = `<i style="background:${STC[x.st]}"></i>${unitName(x)}`;
    c.addEventListener("click", () => selectUnit(x));
    chips.appendChild(c);
  });
  $(".sh-plan").innerHTML = planSVG(f, u);
  if (!u) {
    const free = freeOn(f);
    $(".sh-k").textContent = floorName(f);
    $(".sh-t").innerHTML = `${free ? free : "Nenhum"} <span class="serif">disponíve${free === 1 ? "l" : "is"}</span>`;
    $(".sh-d").textContent = "Toque numa etiqueta no edifício ou num apartamento acima.";
    $(".sh-p").innerHTML = "";
    enterBtn.disabled = true; enterBtn.querySelector("b").textContent = "Escolha";
    return;
  }
  $(".sh-k").textContent = `${floorName(f)} · apartamento ${unitName(u)}`;
  $(".sh-t").innerHTML = `${u.typ} <span class="serif">${u.area} m²</span>`;
  $(".sh-d").textContent = u.view;
  $(".sh-p").innerHTML = `${u.st === "so" ? "" : eur.format(u.price)}<small class="st-badge-${u.st}">${STATUS[u.st]}</small>`;
  enterBtn.disabled = u.st === "so";
  enterBtn.querySelector("b").textContent = u.st === "so" ? "Vendido" : "Entrar";
  if (gsap && !reduce) gsap.fromTo(".sh-t, .sh-d, .sh-p", { opacity: 0, y: 8 }, { opacity: 1, y: 0, stagger: .05, duration: .4, ease: "power3.out" });
}
enterBtn.addEventListener("click", () => selUnit && selUnit.st !== "so" && enterUnit(selUnit));

function selectFloor(f, quick) {
  if (selFloor === f && !quick) return;
  selFloor = f; selUnit = null;
  liftTrack.querySelectorAll(".lf").forEach((b) => b.setAttribute("aria-selected", String(+b.dataset.f === f)));
  liftN.textContent = f >= 13 ? "PH" + (f - 12) : String(f).padStart(2, "0");
  const free = freeOn(f); liftFree.textContent = free ? `${free} livre${free > 1 ? "s" : ""}` : "Esgotado";
  welcome.classList.add("gone");
  sheet.hidden = false;
  buildTags(f); renderSheet(); paintFloors();
  controls.autoRotate = false;
  const y = yOf(f) + FH / 2;
  const dir = camera.position.clone().sub(controls.target).setY(0).normalize();
  const dist = mobile ? 118 : 84;
  // o piso fica um pouco acima do centro (o cartão ocupa a parte de baixo)
  const side = mobile ? new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(7) : new THREE.Vector3();
  flyTo(new THREE.Vector3(dir.x * dist, y + 6, dir.z * dist).add(side), new THREE.Vector3(0, y - (mobile ? 13 : 7), 0).add(side), quick ? 0.8 : 1.4);
  if (!quick) window.SFX?.play("select");
}
function selectUnit(u) {
  selUnit = u;
  renderSheet(); paintFloors();
  window.SFX?.play("click");
  // a câmara vira-se para o lado do apartamento
  const [sx, sz] = Q[u.q[0]];
  const y = yOf(u.f) + FH / 2;
  const angle = Math.atan2(sx * 0.9, sz);
  const dist = mobile ? 110 : 76;
  flyTo(new THREE.Vector3(Math.sin(angle) * dist, y + 6, Math.cos(angle) * dist), new THREE.Vector3(sx * 4, y - (mobile ? 12 : 6), sz * 3), 1.3);
}

// tocar no edifício
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let downAt = null;
canvas.addEventListener("pointerdown", (e) => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener("pointerup", (e) => {
  if (mode !== "ext" || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(pickables, false)[0];
  if (!hit) return;
  const { f, q } = hit.object.userData;
  if (f !== selFloor) selectFloor(f, true);
  const u = UNITS.find((x) => x.f === f && x.q.includes(q));
  if (u) selectUnit(u);
});

// ================================================================ INTERIOR
const int = new THREE.Scene();
int.environment = envMap;
int.add(makeSky());
if (window.__ENV) { /* já carregado */ }
let interiorBuilt = false;
const VIEWS = {
  sala: { pos: [3.2, 1.6, -2.6], look: [-1.5, 1.1, 2.8] },
  cozinha: { pos: [-6.0, 1.62, 1.2], look: [-2.6, 0.95, -3.4] },
  quarto: { pos: [7.0, 1.6, 2.9], look: [8.6, 0.55, -3.6] },
  varanda: { pos: [-0.5, 1.6, 4.2], look: [-3, 1.0, 60] },
};
// ---- vida no apartamento: poeira na luz, cortinados e plantas a mexer
const LIFE = { curtains: [], plants: [], dust: null };
function makeDust() {
  const N = mobile ? 260 : 600, pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = -6 + Math.random() * 17; pos[i * 3 + 1] = 0.2 + Math.random() * 2.7; pos[i * 3 + 2] = -3.5 + Math.random() * 8; seed[i] = Math.random() * 100; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float seed; uniform float uTime; uniform float uPx; varying float vA;
      void main(){ vec3 p = position; float t = uTime * 0.08 + seed;
        p.x += sin(t * 1.3) * 0.25; p.y += sin(t * 0.7) * 0.18; p.z += cos(t * 1.1) * 0.22;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = (2.0 + fract(seed) * 2.5) * uPx * (3.0 / -mv.z);
        vA = 0.35 + 0.35 * sin(uTime * 0.9 + seed * 7.0); }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(1.0, 0.86, 0.62, vA * (1.0 - d * 2.0) * 0.55); }`,
  });
  LIFE.dust = new THREE.Points(g, m); LIFE.dust.frustumCulled = false; return LIFE.dust;
}
function animateLife(t) {
  if (LIFE.dust) LIFE.dust.material.uniforms.uTime.value = t;
  LIFE.curtains.forEach((c, i) => { c.rotation.z = Math.sin(t * 0.6 + i * 0.9) * 0.018; c.rotation.x = Math.sin(t * 0.45 + i) * 0.012; });
  LIFE.plants.forEach((o, i) => { o.rotation.z = Math.sin(t * 0.8 + i * 2.1) * 0.012; });
}

function buildInterior() {
  if (interiorBuilt) return; interiorBuilt = true;
  const sunI = new THREE.DirectionalLight(0xffcf9e, 4.2);
  sunI.position.set(sunDir.x * 30, sunDir.y * 30 + 6, Math.abs(sunDir.z) * 30 + 10);
  sunI.target.position.set(0, 0, 0);
  sunI.castShadow = true; sunI.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(sunI.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 1, far: 80 });
  sunI.shadow.bias = -0.0003; sunI.shadow.normalBias = 0.03;
  int.add(sunI, sunI.target);
  int.add(new THREE.HemisphereLight(0xfff1e0, 0x6b5440, 0.9));

  const wall = new THREE.MeshStandardMaterial({ map: T("estuque", 2), roughness: 0.92 });
  const ceil = new THREE.MeshStandardMaterial({ color: 0xfaf8f4, roughness: 1 });
  const wood = new THREE.MeshPhysicalMaterial({ map: oak, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 0.6 });
  const walnut = new THREE.MeshStandardMaterial({ map: T("nogueira", 1), roughness: 0.45 });
  const green = new THREE.MeshStandardMaterial({ color: 0x2f4a3c, roughness: 0.55 });
  const marbleM = new THREE.MeshPhysicalMaterial({ map: marble, roughness: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.1 });
  const linen = new THREE.MeshStandardMaterial({ map: T("linho", 3), roughness: 0.95 });
  const terracotta = new THREE.MeshStandardMaterial({ color: 0xb8683f, roughness: 0.9 });
  const black = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, metalness: 0.6, roughness: 0.4 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc89b5a, metalness: 1, roughness: 0.25 });
  const rug = new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 });
  const frame = new THREE.MeshStandardMaterial({ color: 0x2a2622, metalness: 0.7, roughness: 0.35 });
  const winGlass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transmission: 1, thickness: 0.02, transparent: true, opacity: 0.12, depthWrite: false });
  const B = (w, h, d, mat, x, y, z, rb = 0) => {
    const g = rb ? new RoundedBoxGeometry(w, h, d, 3, rb) : new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; int.add(m); return m;
  };
  const HH = 3.1;
  // pavimento, teto, paredes (planta aberta sala+cozinha, quarto à direita)
  B(20, 0.1, 9.4, wood, 1.5, -0.05, 0);
  B(20, 0.1, 9.4, ceil, 1.5, HH + 0.05, 0).castShadow = false;
  B(0.2, HH, 9.4, wall, -6.6, HH / 2, 0);
  B(0.2, HH, 9.4, wall, 11.6, HH / 2, 0);
  B(18.4, HH, 0.2, wall, 2.5, HH / 2, -4.6);
  // parede do quarto com porta
  B(0.15, HH, 5.2, wall, 4.6, HH / 2, -2.0); B(0.15, HH, 1.6, wall, 4.6, HH / 2, 3.9); B(0.15, 0.8, 2.2, wall, 4.6, HH - 0.4, 0.75);
  // janela de chão ao teto (fachada) com caixilhos finos
  for (let x = -6.5; x <= 11.5; x += 2.25) B(0.06, HH, 0.12, frame, x, HH / 2, 4.6);
  B(18.2, 0.08, 0.14, frame, 2.5, 0.04, 4.6); B(18.2, 0.12, 0.14, frame, 2.5, HH - 0.06, 4.6);
  const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(18.2, HH), winGlass); glassPane.position.set(2.5, HH / 2, 4.62); glassPane.rotation.y = Math.PI; int.add(glassPane);
  // varanda lá fora
  B(18.4, 0.2, 2.6, new THREE.MeshStandardMaterial({ color: 0xe2dbd0, roughness: 0.8 }), 2.5, -0.1, 5.95);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(18.4, 1.1, 0.04), new THREE.MeshPhysicalMaterial({ color: 0xcfe3e8, transparent: true, opacity: 0.18, roughness: 0, depthWrite: false }));
  rail.position.set(2.5, 0.55, 7.2); int.add(rail);
  B(18.4, 0.05, 0.08, brass, 2.5, 1.1, 7.2);
  // vista: cidade e rio lá em baixo (o piso 7 fica ~28 m acima da rua)
  const below = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ map: T("calcada", 400), color: 0x9a8a78, roughness: 1 })); below.rotation.x = -Math.PI / 2; below.position.y = -28; int.add(below);
  const riv = new THREE.Mesh(new THREE.PlaneGeometry(4000, 1200), M.water); riv.rotation.x = -Math.PI / 2; riv.position.set(0, -27.9, 800); int.add(riv);
  city(int, mobile ? 260 : 420, (p, s) => {
    const x = (Math.random() - 0.5) * 1000, z = 55 + Math.random() * 560;
    const far = z > 160;
    if (far && Math.random() > 0.2) return false;
    const h = 6 + Math.random() * 14;
    p.set(x, -28 + h / 2, far ? 1050 + Math.random() * 40 : z); s.set(9 + Math.random() * 12, h, 9 + Math.random() * 12); return true;
  });
  int.fog = new THREE.FogExp2(0xc99484, 0.0016);
  // SALA: sofá, mesa de centro em mármore, tapete, poltrona, candeeiro, quadro, planta
  B(4.2, 0.02, 3, rug, -1.4, 0.011, 1.2).castShadow = false;
  B(0.04, 1.6, 0.04, brass, -3.6, 0.8, -0.9); const shade = B(0.5, 0.35, 0.5, new THREE.MeshStandardMaterial({ color: 0xf6eadb, emissive: 0xffd9a8, emissiveIntensity: 0.7 }), -3.6, 1.65, -0.9);
  shade.castShadow = false;
  B(1.5, 1.5, 0.04, new THREE.MeshStandardMaterial({ map: T("quadro1"), roughness: 0.85 }), 1.15, 1.8, -4.47); B(1.1, 1.1, 0.04, new THREE.MeshStandardMaterial({ map: T("quadro2"), roughness: 0.85 }), 3.15, 1.65, -4.47);
  [[1.15, 1.8, 1.5, 1.5], [3.15, 1.65, 1.1, 1.1]].forEach(([x, y, w, h]) => { B(w + 0.06, h + 0.06, 0.03, frame, x, y, -4.485); });
  // COZINHA: móveis em verde-escuro, ilha em mármore, bancos, pendentes
  B(5.2, 0.9, 0.65, green, -3.8, 0.45, -4.15); B(5.2, 0.05, 0.7, marbleM, -3.8, 0.92, -4.15);
  B(5.2, 0.9, 0.38, green, -3.8, 2.3, -4.3); B(1.2, 0.5, 0.02, black, -3.0, 1.35, -4.48);
  B(2.8, 0.88, 1.0, walnut, -3.6, 0.44, -1.9); B(3.0, 0.06, 1.15, marbleM, -3.6, 0.91, -1.9, 0.02);
  [-4.4, -3.6, -2.8].forEach((x) => { B(0.01, 0.9, 0.01, black, x, HH - 0.45, -1.9); const l = B(0.28, 0.2, 0.28, new THREE.MeshStandardMaterial({ color: 0x1b1b1d, emissive: 0xffc98a, emissiveIntensity: 0.4, metalness: 0.5, roughness: 0.4 }), x, HH - 0.95, -1.9, 0.06); l.castShadow = false; });
  // mesa de jantar
  B(2.2, 0.06, 1.0, walnut, -4.6, 0.76, 2.2, 0.02); B(0.08, 0.74, 0.08, black, -5.5, 0.37, 2.2); B(0.08, 0.74, 0.08, black, -3.7, 0.37, 2.2);
  // QUARTO: cama, cabeceira, mesas de cabeceira, candeeiros, banco
  B(2.0, 0.42, 2.2, linen, 8.6, 0.3, -2.9, 0.1); B(2.1, 0.14, 2.25, new THREE.MeshStandardMaterial({ color: 0xece5da, roughness: 1 }), 8.6, 0.58, -2.75, 0.07);
  B(2.6, 1.3, 0.12, walnut, 8.6, 0.85, -4.45); B(0.7, 0.22, 0.45, new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 1 }), 8.1, 0.74, -3.75, 0.1); B(0.7, 0.22, 0.45, new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 1 }), 9.1, 0.74, -3.75, 0.1);
  B(0.5, 0.5, 0.42, walnut, 7.1, 0.25, -4.1, 0.03); B(0.5, 0.5, 0.42, walnut, 10.1, 0.25, -4.1, 0.03);
  [7.1, 10.1].forEach((x) => { const l = B(0.22, 0.3, 0.22, new THREE.MeshStandardMaterial({ color: 0xf6eadb, emissive: 0xffd9a8, emissiveIntensity: 0.6 }), x, 0.7, -4.1, 0.08); l.castShadow = false; });
  B(2.4, 0.02, 1.6, rug, 8.6, 0.011, -1.2).castShadow = false;

  // ================= acabamentos e mobiliário de luxo =================
  const white = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.6 });
  const glow = (c, i = 1.2) => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: c, emissiveIntensity: i });
  const ceramic = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, clearcoat: 0.6 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, metalness: 0.9, roughness: 0.3 });
  const glassBlack = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0e, roughness: 0.08, clearcoat: 1, metalness: 0.2 });
  const mirror = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.04, envMapIntensity: 1.2 });
  const sheer = new THREE.MeshStandardMaterial({ map: T("linho", 2, 4), color: 0xffffff, transparent: true, opacity: 0.55, roughness: 1, side: THREE.DoubleSide, depthWrite: false });
  const cyl = (r, h, mat, x, y, z, seg = 24) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; int.add(m); return m; };
  const sph = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; int.add(m); return m; };

  // rodapés brancos
  B(18.2, 0.1, 0.03, white, 2.5, 0.05, -4.48); B(0.03, 0.1, 9.2, white, -6.48, 0.05, 0); B(0.03, 0.1, 9.2, white, 11.48, 0.05, 0);
  B(0.03, 0.1, 5.2, white, 4.52, 0.05, -2.0); B(0.03, 0.1, 5.2, white, 4.68, 0.05, -2.0);
  // teto: sanca com luz indireta (faixa luminosa) e focos embutidos
  B(10.8, 0.04, 0.06, glow(0xffd9a8, 1.6), -1.0, HH - 0.12, -4.4).castShadow = false;
  B(6.6, 0.04, 0.06, glow(0xffd9a8, 1.6), 8.1, HH - 0.12, -4.4).castShadow = false;
  [[-4.5, 0.8], [-2.0, 0.8], [0.5, 0.8], [-4.5, -2.6], [0.5, -2.6], [2.8, 2.0], [7.0, 0.5], [10.0, 0.5]].forEach(([x, z]) => { const d = cyl(0.07, 0.02, glow(0xfff0d8, 2.2), x, HH - 0.005, z, 16); d.castShadow = false; });
  // cortinados de linho junto à janela
  [-6.25, 4.25, 4.95, 11.25].forEach((x) => {
    for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, HH - 0.12, 10, 1, true), sheer); c.position.set(x + (k - 1.5) * 0.11, (HH - 0.12) / 2, 4.42 - (k % 2) * 0.05); int.add(c); LIFE.curtains.push(c); }
  });
  B(18.2, 0.04, 0.04, steel, 2.5, HH - 0.08, 4.42);

  // ---- SALA
  // ---- COZINHA
  // frente da bancada em mármore (salpicos), placa, forno, lava-loiça e torneira, puxadores
  B(5.2, 1.05, 0.03, marbleM, -3.8, 1.47, -4.47);
  B(0.75, 0.01, 0.5, glassBlack, -2.4, 0.955, -4.15); [-2.6, -2.2].forEach((x) => [-4.25, -4.05].forEach((z) => cyl(0.08, 0.004, steel, x, 0.962, z, 20)));
  B(0.7, 0.55, 0.02, glassBlack, -2.4, 0.5, -3.81); B(0.5, 0.02, 0.02, brass, -2.4, 0.72, -3.79);
  B(0.6, 0.02, 0.42, steel, -4.9, 0.94, -4.15);
  { const t = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 8, 20, Math.PI), brass); t.position.set(-4.9, 1.1, -4.35); t.rotation.y = Math.PI / 2; int.add(t); cyl(0.012, 0.16, brass, -4.9, 1.02, -4.35, 8); }
  [-5.9, -5.0, -4.1, -3.2, -1.6].forEach((x) => B(0.02, 0.02, 0.35, brass, x, 0.8, -3.8));
  // frigorífico e coluna encastrados (painéis em nogueira)
  B(0.9, 2.3, 0.62, walnut, -0.65, 1.15, -4.18, 0.01); B(0.02, 0.9, 0.02, brass, -0.3, 1.35, -3.86);
  // prateleira com frascos
  B(1.6, 0.04, 0.26, walnut, -5.3, 1.95, -4.35);
  [0xe9dfd2, 0xc9b9a2, 0x2f4a3c, 0xe3c08d].forEach((c, i) => cyl(0.06, 0.16 + (i % 2) * 0.06, ceramic(c), -5.9 + i * 0.38, 2.06 + (i % 2) * 0.03, -4.35, 16));
  // fruteira e tábua na ilha
  sph(0.18, ceramic(0xe9dfd2), -4.3, 0.97, -1.9, 1, 0.35, 1);
  [[-4.35, -1.85, 0xd8762f], [-4.22, -1.95, 0xe3a03a], [-4.4, -1.98, 0xb83a2e]].forEach(([x, z, c]) => sph(0.06, ceramic(c), x, 1.03, z));
  B(0.5, 0.025, 0.3, walnut, -2.9, 0.955, -1.8, 0.01);

  cyl(0.07, 0.3, ceramic(0x2f4a3c), -4.6, 0.94, 2.2, 18);
  { const p = new THREE.PointLight(0xffc98a, 2.2, 4, 2); p.position.set(-4.6, HH - 1.5, 2.2); int.add(p); }

  // ---- QUARTO: roupeiro, espelho, manta, quadro, banco
  B(0.6, 2.6, 3.2, walnut, 11.25, 1.3, -0.4, 0.01);
  [-1.6, -0.8, 0.0, 0.8].forEach((z) => B(0.02, 2.4, 0.01, black, 10.94, 1.3, z));
  [-1.2, -0.4, 0.4].forEach((z) => B(0.02, 0.5, 0.02, brass, 10.93, 1.2, z));
  B(0.04, 1.8, 0.7, mirror, 4.72, 1.15, 2.6); B(0.05, 1.86, 0.76, brass, 4.71, 1.15, 2.6);
  B(2.12, 0.04, 0.8, new THREE.MeshStandardMaterial({ color: 0xb8683f, roughness: 1 }), 8.6, 0.67, -2.05, 0.01);
  B(1.2, 0.8, 0.03, new THREE.MeshStandardMaterial({ map: T("quadro2"), roughness: 0.85 }), 8.6, 2.15, -4.38); B(1.26, 0.86, 0.02, frame, 8.6, 2.15, -4.4);

  // ================= mobiliário real (modelos 3D Poly Haven, CC0) =================
  const gl = new GLTFLoader(manager);
  const cache = {};
  function model(name, x, z, { y = 0, rot = 0, scale = 1, onTop = false } = {}) {
    (cache[name] ??= new Promise((res) => gl.load(`models/${name}/${name}_1k.gltf`, (g) => res(g.scene), undefined, () => res(null)))).then((src) => {
      if (!src) return;
      const o = src.clone(true);
      o.scale.setScalar(scale); o.rotation.y = rot;
      o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) m.material.envMapIntensity = 0.8; } });
      const bb = new THREE.Box3().setFromObject(o);
      o.position.set(x - (bb.min.x + bb.max.x) / 2, y - bb.min.y, z - (bb.min.z + bb.max.z) / 2);
      int.add(o); kick?.();
      if (/calathea|potted_plant/.test(name)) LIFE.plants.push(o);
    });
  }
  // SALA
  model("sofa_03", -1.4, -0.75);
  model("modern_coffee_table_01", -1.4, 0.75, { rot: Math.PI / 2 });
  model("potted_plant_04", -1.75, 0.75, { y: 0.39, scale: 1.4 });
  model("mid_century_lounge_chair", 1.15, 1.65, { rot: -2.3 });
  model("side_table_01", 0.55, -0.75);
  model("ceramic_vase_03", 0.55, -0.75, { y: 0.55 });
  model("modern_wooden_cabinet", 2.1, -4.22);
  model("ceramic_vase_01", 1.25, -4.22, { y: 0.68 });
  model("ceramic_vase_03", 1.55, -4.2, { y: 0.68, scale: 0.8 });
  model("calathea_orbifolia_01", 3.7, 3.7, { scale: 1.9 });
  model("calathea_orbifolia_01", -6.0, 3.8, { scale: 2.4, rot: 1.2 });
  // COZINHA: bancos altos na ilha
  [-4.5, -3.6, -2.7].forEach((x) => model("bar_chair_round_01", x, -1.0, { rot: Math.PI }));
  // JANTAR: cadeiras e candeeiro suspenso
  [[-5.2, 1.45, 0], [-4.0, 1.45, 0], [-5.2, 2.95, Math.PI], [-4.0, 2.95, Math.PI]].forEach(([x, z, r]) => model("dining_chair_02", x, z, { rot: r }));
  model("modern_ceiling_lamp_01", -4.6, 2.2, { y: HH - 0.95 });
  // QUARTO
  model("Ottoman_01", 8.6, -1.35);
  model("calathea_orbifolia_01", 5.4, -4.0, { scale: 1.6 });
  if (!reduce) int.add(makeDust());
  // luz quente interior (lâmpadas escondidas no teto)
  [[-1.5, 0], [-4, -2], [8.5, -2]].forEach(([x, z]) => { const p = new THREE.PointLight(0xffd2a0, 3.5, 7, 2); p.position.set(x, HH - 0.3, z); int.add(p); });
}

// ---------------------------------------------------------------- modos
let mode = "ext";
const intPanel = $(".dock");
const savedExt = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
function lookFrom(v) {
  const pos = new THREE.Vector3(...v.pos), look = new THREE.Vector3(...v.look);
  const dir = look.clone().sub(pos).normalize();
  return { pos, target: pos.clone().add(dir.multiplyScalar(0.15)) };
}
// ---- PLANTA: vista de cima com o nome de cada divisão (toque para ir lá)
const ROOMS = [
  { id: "sala", name: "Sala de estar", dim: "6,0 × 5,0 m", p: [-1.2, 0, 0.9] },
  { id: "cozinha", name: "Cozinha", dim: "5,2 × 3,0 m", p: [-3.8, 0, -2.6] },
  { id: "sala", name: "Jantar", dim: "3,0 × 2,5 m", p: [-4.6, 0, 2.3] },
  { id: "quarto", name: "Quarto", dim: "7,0 × 9,2 m", p: [8.2, 0, -0.6] },
  { id: "varanda", name: "Varanda", dim: "18 × 2,6 m", p: [2.5, 0, 5.95] },
];
let planMode = false, hiddenTop = [];
const planBox = document.createElement("div"); planBox.className = "plan-tags"; planBox.hidden = true; document.body.appendChild(planBox);
const planCard = document.createElement("div"); planCard.className = "plan-card"; planCard.hidden = true;
planCard.innerHTML = `<span class="mono">Planta</span><b class="pc-t"></b><small>Toque numa divisão para entrar nela</small>`; document.body.appendChild(planCard);
ROOMS.forEach((r) => {
  const b = document.createElement("button"); b.type = "button"; b.className = "plan-tag";
  b.innerHTML = `<b>${r.name}</b><small>${r.dim}</small>`;
  b.addEventListener("click", () => setRoom(r.id)); r.el = b; planBox.appendChild(b);
});
function enterPlan() {
  planMode = true; kick();
  intPanel.querySelectorAll(".room").forEach((b) => b.setAttribute("aria-selected", String(b.hasAttribute("data-plan"))));
  // esconde tudo o que está acima de 1,9 m (teto, luzes, pendentes, móveis altos de parede)
  hiddenTop = [];
  int.traverse((o) => {
    if (!o.isMesh || !o.visible || o === LIFE.dust) return;
    const bb = new THREE.Box3().setFromObject(o);
    if (bb.min.y > 1.9 && bb.max.y < 3.4) { o.visible = false; hiddenTop.push(o); }
  });
  const portrait = innerHeight > innerWidth;
  const ex = portrait ? 12.6 : 19.2, ey = portrait ? 19.2 : 12.6; // largura e altura no ecrã (m)
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const d = Math.max(ey / 2 / t, ex / 2 / (t * camera.aspect)) * (portrait ? 1.08 : 1.3);
  const center = new THREE.Vector3(2.5, 0, portrait ? 1.3 : 2.4);
  camera.up.set(portrait ? 1 : 0, 0, portrait ? 0 : -1);
  const to = center.clone().add(new THREE.Vector3(0, d, 0.001));
  $(".h-txt").textContent = "Planta do apartamento";
  planCard.querySelector(".pc-t").textContent = $(".unit-t").textContent;
  if (!gsap || reduce) { camera.position.copy(to); camera.lookAt(center); }
  else gsap.to(camera.position, { x: to.x, y: to.y, z: to.z, duration: 1.4, ease: "power3.inOut", onUpdate: () => camera.lookAt(center), onComplete: () => camera.lookAt(center) });
  setTimeout(() => { planBox.hidden = false; }, reduce ? 0 : 900);
  document.body.classList.add("in-plan");
  window.SFX?.play("whoosh");
}
function leavePlan() {
  if (!planMode) return;
  planMode = false; planBox.hidden = true; planCard.hidden = true; document.body.classList.remove("in-plan");
  hiddenTop.forEach((o) => { o.visible = true; }); hiddenTop = [];
  camera.up.set(0, 1, 0);
  $(".h-txt").textContent = "Arraste para olhar à volta";
}
const _pv = new THREE.Vector3();
function updatePlanTags() {
  if (!planMode || planBox.hidden) return;
  ROOMS.forEach((r) => { _pv.set(...r.p).project(camera); r.el.style.transform = `translate(${(_pv.x + 1) / 2 * innerWidth}px, ${(1 - _pv.y) / 2 * innerHeight}px) translate(-50%, -50%)`; });
}

function setRoom(name, instant) {
  leavePlan();
  const v = lookFrom(VIEWS[name]);
  intPanel.querySelectorAll(".room").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.room === name)));
  gsap?.killTweensOf(camera.position); gsap?.killTweensOf(controls.target);
  if (instant || !gsap || reduce) { camera.position.copy(v.pos); controls.target.copy(v.target); return; }
  // atravessa a casa a andar: posição e olhar juntos
  gsap.to(camera.position, { x: v.pos.x, y: v.pos.y, z: v.pos.z, duration: 1.6, ease: "power2.inOut" });
  gsap.to(controls.target, { x: v.target.x, y: v.target.y, z: v.target.z, duration: 1.6, ease: "power2.inOut" });
}
function fade(cb) {
  kick();
  const veil = document.createElement("div");
  Object.assign(veil.style, { position: "fixed", inset: "0", zIndex: "40", background: "#0a0a0b", opacity: "0", pointerEvents: "none" });
  document.body.appendChild(veil);
  const ins = veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduce ? 1 : 550, fill: "forwards", easing: "ease-in" });
  ins.onfinish = () => { cb(); veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduce ? 1 : 750, fill: "forwards", easing: "ease-out" }).onfinish = () => veil.remove(); };
}
function enterUnit(u) {
  welcome.classList.add("gone");
  window.SFX?.play("enter");
  const label = u.f >= 13 ? `Penthouse ${u.f - 12}` : `Fração ${u.id}`;
  $(".unit-k").textContent = `${label} · piso ${u.f}`;
  $(".unit-t").textContent = `${u.typ} · ${u.area} m² · ${u.view}`;
  // zoom até à fachada antes de entrar
  const [sx, sz] = Q[u.q[0]];
  const y = yOf(u.f) + FH / 2;
  flyTo(new THREE.Vector3(sx * 9, y + 0.5, sz * (D / 2 + 14)), new THREE.Vector3(sx * 7, y, sz * D / 2), 1.1);
  setTimeout(() => fade(() => {
    savedExt.pos.copy(camera.position); savedExt.target.copy(controls.target);
    buildInterior();
    mode = "int";
    sheet.hidden = true; $(".lift").hidden = true; tagsBox.hidden = true; intPanel.hidden = false;
    $(".step-lbl").textContent = "Interior";
    $(".h-txt").textContent = "Arraste para olhar à volta";
    $(".hint").style.opacity = "1";
    renderer.toneMappingExposure = 0.78;
    controls.autoRotate = false; controls.enableZoom = false; controls.enablePan = false;
    controls.minDistance = 0.15; controls.maxDistance = 0.15; controls.rotateSpeed = -0.35;
    controls.minPolarAngle = THREE.MathUtils.degToRad(55); controls.maxPolarAngle = THREE.MathUtils.degToRad(115);
    camera.fov = mobile ? 70 : 62; camera.near = 0.05; camera.far = 3000; camera.updateProjectionMatrix();
    setRoom("sala", true);
  }), reduce ? 0 : 900);
}
function exitUnit() {
  fade(() => {
    leavePlan();
    mode = "ext";
    intPanel.hidden = true; sheet.hidden = false; $(".lift").hidden = false; tagsBox.hidden = false;
    $(".step-lbl").textContent = "Exterior";
    $(".h-txt").textContent = "Arraste para girar · toque num apartamento";
    renderer.toneMappingExposure = 0.68;
    camera.fov = mobile ? 50 : 38; camera.near = 2; camera.far = 5000; camera.updateProjectionMatrix();
    extCameraDefaults(); controls.autoRotate = false;
    camera.position.copy(savedExt.pos); controls.target.copy(savedExt.target);
    const dir = camera.position.clone().sub(controls.target).normalize();
    camera.position.copy(controls.target).add(dir.multiplyScalar(mobile ? 95 : 80));
  });
}
intPanel.querySelectorAll(".room[data-room]").forEach((b) => b.addEventListener("click", () => setRoom(b.dataset.room)));
intPanel.querySelector("[data-plan]")?.addEventListener("click", enterPlan);
$(".int-exit").addEventListener("click", exitUnit);

// ---------------------------------------------------------------- pós-processamento (qualidade de imagem)
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(ext, camera);
composer.addPass(renderPass);
let gtao = null;
if (!mobile) {
  gtao = new GTAOPass(ext, camera, innerWidth, innerHeight);
  gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.2, scale: 1.1 });
  gtao.blendIntensity = 0.85;
  composer.addPass(gtao);
}
// desfoque radial: o edifício (centro) fica nítido e o cenário à volta desfoca (estilo maquete/tilt-shift)
const RadialBlur = {
  uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) }, uCenter: { value: new THREE.Vector2(0.5, 0.5) }, uR0: { value: 0.22 }, uR1: { value: 0.62 }, uAmt: { value: mobile ? 7 : 9 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uRes; uniform vec2 uCenter; uniform float uR0; uniform float uR1; uniform float uAmt; varying vec2 vUv;
    void main(){
      vec2 asp = vec2(uRes.x / uRes.y, 1.0);
      float d = length((vUv - uCenter) * asp * (uRes.y > uRes.x ? vec2(1.0, 0.5) : vec2(0.8, 1.0)));
      float m = smoothstep(uR0, uR1, d);
      vec4 c = texture2D(tDiffuse, vUv);
      if (m < 0.01) { gl_FragColor = c; return; }
      vec2 px = uAmt * m / uRes;
      vec4 acc = c * 0.2;
      acc += texture2D(tDiffuse, vUv + px * vec2( 1.0,  0.0)) * 0.1;
      acc += texture2D(tDiffuse, vUv + px * vec2(-1.0,  0.0)) * 0.1;
      acc += texture2D(tDiffuse, vUv + px * vec2( 0.0,  1.0)) * 0.1;
      acc += texture2D(tDiffuse, vUv + px * vec2( 0.0, -1.0)) * 0.1;
      acc += texture2D(tDiffuse, vUv + px * vec2( 0.7,  0.7) * 2.0) * 0.1;
      acc += texture2D(tDiffuse, vUv + px * vec2(-0.7,  0.7) * 2.0) * 0.1;
      acc += texture2D(tDiffuse, vUv + px * vec2( 0.7, -0.7) * 2.0) * 0.1;
      acc += texture2D(tDiffuse, vUv + px * vec2(-0.7, -0.7) * 2.0) * 0.1;
      gl_FragColor = acc;
    }`,
};
const blurPass = new ShaderPass(RadialBlur);
composer.addPass(blurPass);
const bokeh = null;
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.32, 0.55, 0.9);
if (mobile) bloom.resolution.set(innerWidth / 2, innerHeight / 2);
composer.addPass(bloom);
composer.addPass(new OutputPass());
if (!mobile) composer.addPass(new SMAAPass(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio()));
const _bc = new THREE.Vector3();
function setScene(sc) {
  renderPass.scene = sc; if (gtao) gtao.scene = sc;
  blurPass.enabled = sc === ext;
  if (sc === ext) { // centro do desfoque segue o edifício no ecrã
    _bc.copy(controls.target).project(camera);
    blurPass.uniforms.uCenter.value.set((_bc.x + 1) / 2, (_bc.y + 1) / 2);
  }
  void bokeh;
}

// ---------------------------------------------------------------- ciclo
function resize() { kick(); blurPass.uniforms.uRes.value.set(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); }
addEventListener("resize", resize);
let running = true;
document.addEventListener("visibilitychange", () => { running = !document.hidden; if (running) requestAnimationFrame(loop); });
let lastCam = "", idle = 0, lastLife = 0;
function kick() { idle = 0; lastCam = ""; }
function loop() {
  if (!running) return;
  requestAnimationFrame(loop);
  const now = performance.now();
  const moved = planMode ? false : controls.update();
  const sig = camera.position.toArray().map((v) => v.toFixed(3)).join() + controls.target.toArray().map((v) => v.toFixed(3)).join();
  const alive = mode === "int" && !reduce && !planMode;
  if (sig === lastCam && !moved && !alive) { if (++idle > 3) return; } else idle = 0;
  if (alive && mobile && now - lastLife < 33) return;
  lastLife = now;
  if (mode === "int") animateLife(now / 1000);
  updatePlanTags();
  lastCam = sig;
  updateTags();
  setScene(mode === "ext" ? ext : int);
  composer.render();
}
setBoot(0.85);
// compila os shaders antes de mostrar (evita o "solavanco" do primeiro quadro)
texReady.then(() => { renderer.compile(ext, camera); requestAnimationFrame(start); });
function start() {
  setBoot(1);
  loop();
  setTimeout(() => $(".boot").classList.add("done"), 350);
  // entrada cinematográfica: a câmara aproxima-se do edifício
  if (gsap && !reduce) gsap.from(camera.position, { x: 200, y: 120, z: 330, duration: 3.2, ease: "power3.out" });
}
window.__tour = { int, camera, controls, selectFloor, enterUnit: (id) => enterUnit(UNITS.find((u) => u.id === id)), setRoom, exitUnit, UNITS };
