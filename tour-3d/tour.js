// Miradouro Residences: tour imobiliário em 3D (Three.js). Marca fictícia, dados de exemplo.
// Exterior: edifício de luxo ao pôr do sol, reflexos reais do céu no vidro, sombras suaves.
// Escolher piso → frações (disponível / reservada / vendida) → entrar → visita às divisões.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Sky } from "three/addons/objects/Sky.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";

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
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.68;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const pmrem = new THREE.PMREMGenerator(renderer);

const camera = new THREE.PerspectiveCamera(mobile ? 50 : 38, innerWidth / innerHeight, 0.1, 6000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.06;

// sol ao fim da tarde (o mesmo para exterior e interior)
const SUN_EL = 6.5, SUN_AZ = 32;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - SUN_EL), THREE.MathUtils.degToRad(SUN_AZ));

function makeSky() {
  const sky = new Sky(); sky.scale.setScalar(4500);
  const u = sky.material.uniforms;
  u.turbidity.value = 7.5; u.rayleigh.value = 2.4; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.88;
  u.sunPosition.value.copy(sunDir);
  return sky;
}
// mapa de reflexos a partir do próprio céu (é isto que dá o vidro realista)
const envScene = new THREE.Scene(); envScene.add(makeSky());
const envMap = pmrem.fromScene(envScene, 0.02).texture;

// ---------------------------------------------------------------- texturas procedimentais
function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  return t;
}
const paving = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#cfc3b0"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 128) {
    const o = (y / 64) % 2 ? 64 : 0; const v = 190 + Math.random() * 30;
    g.fillStyle = `rgb(${v + 12},${v + 4},${v - 10})`; g.fillRect(x + o + 1, y + 1, 126, 62);
  }
}, [26, 26]);
const oak = canvasTex(1024, 1024, (g, w, h) => {
  const pw = 128;
  for (let x = 0; x < w; x += pw) for (let y = -Math.random() * 400; y < h; y += 380 + Math.random() * 300) {
    const v = Math.random() * 18;
    const grad = g.createLinearGradient(x, 0, x + pw, 0);
    grad.addColorStop(0, `rgb(${178 + v},${132 + v},${92 + v})`); grad.addColorStop(1, `rgb(${168 + v},${122 + v},${84 + v})`);
    g.fillStyle = grad; g.fillRect(x, y, pw, 700);
    g.strokeStyle = "rgba(60,35,15,.25)"; g.lineWidth = 2; g.strokeRect(x, y, pw, 700);
    for (let k = 0; k < 18; k++) { g.strokeStyle = `rgba(90,55,25,${Math.random() * 0.08})`; g.beginPath(); const xx = x + Math.random() * pw; g.moveTo(xx, y); g.bezierCurveTo(xx + 6, y + 200, xx - 6, y + 400, xx + 3, y + 700); g.stroke(); }
  }
}, [3, 3]);
const marble = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = "#f1eee9"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = `rgba(120,115,110,${0.08 + Math.random() * 0.18})`; g.lineWidth = 0.6 + Math.random() * 2.2;
    g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y);
    while (y < h) { x += (Math.random() - 0.5) * 60; y += 30 + Math.random() * 50; g.lineTo(x, y); }
    g.stroke();
  }
});
const rugTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#c9b9a2"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = Math.random() * 40; g.fillStyle = `rgba(${150 + v},${132 + v},${110 + v},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  g.strokeStyle = "rgba(90,70,50,.35)"; g.lineWidth = 10; g.strokeRect(30, 30, w - 60, h - 60);
});

const asphalt = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#4a4743"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) { const v = 55 + Math.random() * 40; g.fillStyle = `rgba(${v},${v - 2},${v - 5},.55)`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
}, [180, 180]);
const grassTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#4f6334"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 30000; i++) { const v = Math.random(); g.fillStyle = v > .5 ? "rgba(98,124,62,.6)" : "rgba(52,70,32,.6)"; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 3); }
}, [4, 4]);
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
  stone: new THREE.MeshStandardMaterial({ color: 0xe8e1d6, roughness: 0.72, envMap, envMapIntensity: 0.6 }),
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
  roof: new THREE.MeshStandardMaterial({ color: 0xb4583a, roughness: 0.9 }),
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
ext.fog = new THREE.FogExp2(0xd6a77f, 0.0016);
const sun = new THREE.DirectionalLight(0xffcf9e, 3.2);
sun.position.copy(sunDir).multiplyScalar(160);
sun.castShadow = true;
sun.shadow.mapSize.set(mobile ? 2048 : 4096, mobile ? 2048 : 4096);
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
for (let x = -300; x <= 300; x += 9) box(4.5, 0.03, 0.3, M.lane, x, 0.03, 66, ext, false);
for (let z = -200; z <= 52; z += 9) { box(0.3, 0.03, 4.5, M.lane, 66, 0.03, z, ext, false); box(0.3, 0.03, 4.5, M.lane, -66, 0.03, z, ext, false); }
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
  const inst = new THREE.InstancedMesh(g, [M.city, M.city, M.roof, M.roof, M.city, M.city], N);
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  for (let k = 0; k < N; k++) {
    const r = place(p, s); if (!r) { k--; continue; }
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.random() - 0.5) * 0.3);
    inst.setMatrixAt(k, mm.compose(p, q, s));
    inst.setColorAt(k, c.setHex(LISBOA[(Math.random() * LISBOA.length) | 0]));
  }
  inst.castShadow = false; inst.receiveShadow = true; parent.add(inst); return inst;
}
city(ext, mobile ? 220 : 420, (p, s) => {
  const a = Math.random() * Math.PI * 2, r = 195 + Math.random() * 480;
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  if (z > 150 && z < 1080) return false; // o rio fica livre
  const h = 7 + Math.random() * (r < 300 ? 16 : 12);
  p.set(x, h / 2, z); s.set(9 + Math.random() * 14, h, 9 + Math.random() * 14); return true;
});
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
  if (!gsap || reduce) { camera.position.copy(pos); controls.target.copy(target); return; }
  gsap.to(camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: dur, ease: "power3.inOut" });
  gsap.to(controls.target, { x: target.x, y: target.y, z: target.z, duration: dur, ease: "power3.inOut" });
}

// ---------------------------------------------------------------- interface: passos 1 (piso) → 2 (fração) → 3 (visita)
const floorList = $(".floor-list"), unitList = $(".unit-list"), visitBtn = $(".visit");
const views = { 1: $(".v-floors"), 2: $(".v-units"), 3: $(".v-visit") };
function showStep(n) {
  Object.entries(views).forEach(([k, el]) => { el.hidden = +k !== n; });
  document.querySelectorAll(".steps li").forEach((li) => { const k = +li.dataset.step; li.classList.toggle("on", k === n); li.classList.toggle("done", k < n); });
  if (gsap && !reduce) gsap.fromTo(views[n], { opacity: 0, x: 16 }, { opacity: 1, x: 0, duration: .45, ease: "power3.out" });
}
const floorName = (f) => (f >= 13 ? `Penthouse ${f - 12}` : `Piso ${f}`);
const unitName = (u) => (u.f >= 13 ? `PH${u.f - 12}` : u.id);
for (let f = FLOORS; f >= 1; f--) {
  const us = UNITS.filter((u) => u.f === f);
  const free = us.filter((u) => u.st === "av").length;
  const typs = [...new Set(us.map((u) => u.typ.split(" ")[0]))].join(" · ");
  const b = document.createElement("button");
  b.type = "button"; b.className = "fl"; b.dataset.f = f; b.setAttribute("role", "option");
  b.innerHTML = `<span class="n${f >= 13 ? " ph" : ""}">${f >= 13 ? "PH" + (f - 12) : f}</span>
    <span class="t"><b>${floorName(f)}</b><small>${us.map((u) => `<i style="background:#${COLORS[u.st].getHexString()}"></i>`).join("")}</small></span>
    <span class="free${free ? "" : " none"}">${free ? `${free} livre${free > 1 ? "s" : ""}` : "Esgotado"}</span>`;
  b.setAttribute("aria-label", `${floorName(f)}: ${typs}. ${free} disponíveis`);
  b.addEventListener("click", () => selectFloor(f));
  floorList.appendChild(b);
}
$(".v-units .v-back").addEventListener("click", () => {
  selFloor = null; selUnit = null; paintFloors(); showStep(1);
  flyTo(new THREE.Vector3(mobile ? 100 : 82, mobile ? 50 : 36, mobile ? 145 : 128), EXT_TARGET.clone(), 1.4);
});
visitBtn.addEventListener("click", () => selUnit && selUnit.st !== "so" && enterUnit(selUnit));

function selectFloor(f, fromModel) {
  selFloor = f; selUnit = null;
  floorList.querySelectorAll(".fl").forEach((b) => b.setAttribute("aria-selected", String(+b.dataset.f === f)));
  $(".u-floor-t").innerHTML = f >= 13 ? `Penthouse <span class="serif">${f - 12}</span>` : `Piso <span class="serif">${f}</span>`;
  unitList.innerHTML = "";
  UNITS.filter((u) => u.f === f).forEach((u) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "unit" + (u.st === "so" ? " sold" : ""); b.setAttribute("role", "option");
    b.innerHTML = `<span class="u-id">${unitName(u)}</span><span class="u-t">${u.typ} · ${u.area} m²</span><span class="u-p">${u.st === "so" ? "—" : eur.format(u.price)}<small class="badge-${u.st}">● ${STATUS[u.st]}</small></span><span class="u-m">${u.view}</span>`;
    b.addEventListener("click", () => selectUnit(u, b));
    unitList.appendChild(b);
  });
  visitBtn.disabled = true; $(".visit-t").textContent = "Escolha uma fração";
  showStep(2);
  paintFloors();
  controls.autoRotate = false;
  const y = yOf(f) + FH / 2;
  const dir = camera.position.clone().sub(controls.target).setY(0).normalize();
  const dist = mobile ? 128 : 82;
  // no telemóvel o painel ocupa a metade de baixo: o andar fica na metade de cima
  flyTo(new THREE.Vector3(dir.x * dist, y + (mobile ? 2 : 10), dir.z * dist), new THREE.Vector3(0, y - (mobile ? 17 : 0), 0), fromModel ? 1.1 : 1.5);
  window.SFX?.play("select");
}
function selectUnit(u, btn) {
  selUnit = u;
  unitList.querySelectorAll(".unit").forEach((x) => x.classList.toggle("sel", x === btn));
  visitBtn.disabled = u.st === "so";
  $(".visit-t").textContent = u.st === "so" ? `${unitName(u)} já está vendida` : `Visitar o apartamento ${unitName(u)}`;
  paintFloors();
  // câmara vira-se para o lado da fração
  const qi = u.q[0], [sx, sz] = Q[qi];
  const y = yOf(u.f) + FH / 2;
  const angle = Math.atan2(sx * 0.9, sz);
  const dist = mobile ? 120 : 74;
  flyTo(new THREE.Vector3(Math.sin(angle) * dist, y + (mobile ? 2 : 8), Math.cos(angle) * dist), new THREE.Vector3(sx * 4, y - (mobile ? 16 : 0), sz * 3), 1.3);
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
  const btn = [...unitList.querySelectorAll(".unit")][UNITS.filter((x) => x.f === f).indexOf(u)];
  if (u && btn) selectUnit(u, btn);
});

// ================================================================ INTERIOR
const int = new THREE.Scene();
int.environment = envMap;
int.add(makeSky());
let interiorBuilt = false;
const VIEWS = {
  sala: { pos: [3.2, 1.6, -2.6], look: [-1.5, 1.1, 2.8] },
  cozinha: { pos: [-6.0, 1.62, 1.2], look: [-2.6, 0.95, -3.4] },
  quarto: { pos: [7.0, 1.6, 2.9], look: [8.6, 0.55, -3.6] },
  varanda: { pos: [-0.5, 1.6, 4.2], look: [-3, 1.0, 60] },
};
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

  const wall = new THREE.MeshStandardMaterial({ color: 0xf2ede6, roughness: 0.92 });
  const ceil = new THREE.MeshStandardMaterial({ color: 0xfaf8f4, roughness: 1 });
  const wood = new THREE.MeshStandardMaterial({ map: oak, roughness: 0.55, envMapIntensity: 0.5 });
  const walnut = new THREE.MeshStandardMaterial({ color: 0x5b3b25, roughness: 0.5 });
  const green = new THREE.MeshStandardMaterial({ color: 0x2f4a3c, roughness: 0.55 });
  const marbleM = new THREE.MeshPhysicalMaterial({ map: marble, roughness: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.1 });
  const linen = new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.95 });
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
  const below = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 1 })); below.rotation.x = -Math.PI / 2; below.position.y = -28; int.add(below);
  const riv = new THREE.Mesh(new THREE.PlaneGeometry(4000, 1200), M.water); riv.rotation.x = -Math.PI / 2; riv.position.set(0, -27.9, 620); int.add(riv);
  city(int, mobile ? 260 : 420, (p, s) => {
    const x = (Math.random() - 0.5) * 1000, z = 55 + Math.random() * 560;
    const far = z > 160;
    if (far && Math.random() > 0.2) return false;
    const h = 6 + Math.random() * 14;
    p.set(x, -28 + h / 2, far ? 1050 + Math.random() * 40 : z); s.set(9 + Math.random() * 12, h, 9 + Math.random() * 12); return true;
  });
  int.fog = new THREE.FogExp2(0xe6c8a8, 0.0022);
  // SALA: sofá, mesa de centro em mármore, tapete, poltrona, candeeiro, quadro, planta
  B(4.2, 0.02, 3, rug, -1.4, 0.011, 1.2).castShadow = false;
  B(3.4, 0.45, 1.05, linen, -1.4, 0.32, -0.55, 0.12); B(3.4, 0.55, 0.28, linen, -1.4, 0.75, -1.0, 0.12);
  B(0.28, 0.6, 1.05, linen, -3.0, 0.45, -0.55, 0.12); B(0.28, 0.6, 1.05, linen, 0.2, 0.45, -0.55, 0.12);
  B(1.6, 0.06, 0.9, marbleM, -1.4, 0.42, 0.75, 0.02); B(0.08, 0.38, 0.08, black, -2.0, 0.2, 0.4); B(0.08, 0.38, 0.08, black, -0.8, 0.2, 0.4); B(0.08, 0.38, 0.08, black, -2.0, 0.2, 1.1); B(0.08, 0.38, 0.08, black, -0.8, 0.2, 1.1);
  B(0.95, 0.42, 0.9, terracotta, 1.0, 0.36, 1.8, 0.14); B(0.95, 0.5, 0.22, terracotta, 1.0, 0.75, 2.2, 0.1);
  B(0.04, 1.6, 0.04, brass, -3.6, 0.8, -0.9); const shade = B(0.5, 0.35, 0.5, new THREE.MeshStandardMaterial({ color: 0xf6eadb, emissive: 0xffd9a8, emissiveIntensity: 0.7 }), -3.6, 1.65, -0.9);
  shade.castShadow = false;
  B(1.9, 1.2, 0.04, new THREE.MeshStandardMaterial({ color: 0xd88a5a, roughness: 0.9 }), -1.4, 1.75, -4.48); B(1.6, 0.9, 0.05, new THREE.MeshStandardMaterial({ color: 0x2f4a6a, roughness: 0.9 }), -1.2, 1.7, -4.46);
  const pot = B(0.45, 0.55, 0.45, terracotta, 3.6, 0.27, 3.6, 0.1); void pot;
  for (let i = 0; i < 6; i++) { const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28 + Math.random() * 0.12, 0), M.leaf); lf.position.set(3.6 + (Math.random() - 0.5) * 0.5, 0.8 + i * 0.18, 3.6 + (Math.random() - 0.5) * 0.5); lf.castShadow = true; int.add(lf); }
  // COZINHA: móveis em verde-escuro, ilha em mármore, bancos, pendentes
  B(5.2, 0.9, 0.65, green, -3.8, 0.45, -4.15); B(5.2, 0.05, 0.7, marbleM, -3.8, 0.92, -4.15);
  B(5.2, 0.9, 0.38, green, -3.8, 2.3, -4.3); B(1.2, 0.5, 0.02, black, -3.0, 1.35, -4.48);
  B(2.8, 0.88, 1.0, walnut, -3.6, 0.44, -1.9); B(3.0, 0.06, 1.15, marbleM, -3.6, 0.91, -1.9, 0.02);
  [-4.6, -3.6, -2.6].forEach((x) => { B(0.42, 0.06, 0.42, walnut, x, 0.7, -1.05, 0.03); B(0.05, 0.68, 0.05, black, x, 0.34, -1.05); });
  [-4.4, -3.6, -2.8].forEach((x) => { B(0.01, 0.9, 0.01, black, x, HH - 0.45, -1.9); const l = B(0.28, 0.2, 0.28, new THREE.MeshStandardMaterial({ color: 0x1b1b1d, emissive: 0xffc98a, emissiveIntensity: 0.4, metalness: 0.5, roughness: 0.4 }), x, HH - 0.95, -1.9, 0.06); l.castShadow = false; });
  // mesa de jantar
  B(2.2, 0.06, 1.0, walnut, -4.6, 0.76, 2.2, 0.02); B(0.08, 0.74, 0.08, black, -5.5, 0.37, 2.2); B(0.08, 0.74, 0.08, black, -3.7, 0.37, 2.2);
  [[-5.2, 1.5], [-4.0, 1.5], [-5.2, 2.9], [-4.0, 2.9]].forEach(([x, z]) => B(0.44, 0.06, 0.44, linen, x, 0.47, z, 0.03));
  // QUARTO: cama, cabeceira, mesas de cabeceira, candeeiros, banco
  B(2.0, 0.42, 2.2, linen, 8.6, 0.3, -2.9, 0.1); B(2.1, 0.14, 2.25, new THREE.MeshStandardMaterial({ color: 0xece5da, roughness: 1 }), 8.6, 0.58, -2.75, 0.07);
  B(2.6, 1.3, 0.12, walnut, 8.6, 0.85, -4.45); B(0.7, 0.22, 0.45, new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 1 }), 8.1, 0.74, -3.75, 0.1); B(0.7, 0.22, 0.45, new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 1 }), 9.1, 0.74, -3.75, 0.1);
  B(0.5, 0.5, 0.42, walnut, 7.1, 0.25, -4.1, 0.03); B(0.5, 0.5, 0.42, walnut, 10.1, 0.25, -4.1, 0.03);
  [7.1, 10.1].forEach((x) => { const l = B(0.22, 0.3, 0.22, new THREE.MeshStandardMaterial({ color: 0xf6eadb, emissive: 0xffd9a8, emissiveIntensity: 0.6 }), x, 0.7, -4.1, 0.08); l.castShadow = false; });
  B(1.4, 0.42, 0.45, terracotta, 8.6, 0.21, -1.4, 0.08);
  B(2.4, 0.02, 1.6, rug, 8.6, 0.011, -1.2).castShadow = false;
  // luz quente interior (lâmpadas escondidas no teto)
  [[-1.5, 0], [-4, -2], [8.5, -2]].forEach(([x, z]) => { const p = new THREE.PointLight(0xffd2a0, 3.5, 7, 2); p.position.set(x, HH - 0.3, z); int.add(p); });
}

// ---------------------------------------------------------------- modos
let mode = "ext";
const intPanel = $(".v-visit");
const savedExt = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
function lookFrom(v) {
  const pos = new THREE.Vector3(...v.pos), look = new THREE.Vector3(...v.look);
  const dir = look.clone().sub(pos).normalize();
  return { pos, target: pos.clone().add(dir.multiplyScalar(0.15)) };
}
function setRoom(name, instant) {
  const v = lookFrom(VIEWS[name]);
  intPanel.querySelectorAll(".room").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.room === name)));
  if (instant || !gsap || reduce) { camera.position.copy(v.pos); controls.target.copy(v.target); return; }
  // atravessa a casa a andar: posição e olhar juntos
  gsap.to(camera.position, { x: v.pos.x, y: v.pos.y, z: v.pos.z, duration: 1.6, ease: "power2.inOut" });
  gsap.to(controls.target, { x: v.target.x, y: v.target.y, z: v.target.z, duration: 1.6, ease: "power2.inOut" });
}
function fade(cb) {
  const veil = document.createElement("div");
  Object.assign(veil.style, { position: "fixed", inset: "0", zIndex: "40", background: "#0a0a0b", opacity: "0", pointerEvents: "none" });
  document.body.appendChild(veil);
  const ins = veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduce ? 1 : 550, fill: "forwards", easing: "ease-in" });
  ins.onfinish = () => { cb(); veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduce ? 1 : 750, fill: "forwards", easing: "ease-out" }).onfinish = () => veil.remove(); };
}
function enterUnit(u) {
  window.SFX?.play("enter");
  const label = u.f >= 13 ? `Penthouse ${u.f - 12}` : `Fração ${u.id}`;
  $(".unit-k").textContent = `${label} · piso ${u.f}`;
  $(".unit-t").innerHTML = `${u.typ} · <span class="serif">${u.area} m²</span>`;
  $(".unit-d").textContent = `${u.view}. ${u.st === "so" ? "" : eur.format(u.price) + " · "}${STATUS[u.st]}. Arraste para olhar à volta.`;
  // zoom até à fachada antes de entrar
  const [sx, sz] = Q[u.q[0]];
  const y = yOf(u.f) + FH / 2;
  flyTo(new THREE.Vector3(sx * 9, y + 0.5, sz * (D / 2 + 14)), new THREE.Vector3(sx * 7, y, sz * D / 2), 1.1);
  setTimeout(() => fade(() => {
    savedExt.pos.copy(camera.position); savedExt.target.copy(controls.target);
    buildInterior();
    mode = "int";
    showStep(3);
    $(".step-lbl").textContent = "Interior";
    $(".h-txt").textContent = "Arraste para olhar à volta";
    $(".hint").style.opacity = "1";
    renderer.toneMappingExposure = 0.78;
    controls.autoRotate = false; controls.enableZoom = false; controls.enablePan = false;
    controls.minDistance = 0.15; controls.maxDistance = 0.15; controls.rotateSpeed = -0.35;
    controls.minPolarAngle = THREE.MathUtils.degToRad(55); controls.maxPolarAngle = THREE.MathUtils.degToRad(115);
    camera.fov = mobile ? 70 : 62; camera.updateProjectionMatrix();
    setRoom("sala", true);
  }), reduce ? 0 : 900);
}
function exitUnit() {
  fade(() => {
    mode = "ext";
    showStep(2);
    $(".step-lbl").textContent = "Exterior";
    $(".h-txt").textContent = "Arraste para girar · toque num andar";
    renderer.toneMappingExposure = 0.68;
    camera.fov = mobile ? 50 : 38; camera.updateProjectionMatrix();
    extCameraDefaults(); controls.autoRotate = false;
    camera.position.copy(savedExt.pos); controls.target.copy(savedExt.target);
    const dir = camera.position.clone().sub(controls.target).normalize();
    camera.position.copy(controls.target).add(dir.multiplyScalar(mobile ? 95 : 80));
  });
}
intPanel.querySelectorAll(".room").forEach((b) => b.addEventListener("click", () => setRoom(b.dataset.room)));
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
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.32, 0.55, 0.9);
if (mobile) bloom.resolution.set(innerWidth / 2, innerHeight / 2);
composer.addPass(bloom);
composer.addPass(new OutputPass());
if (!mobile) composer.addPass(new SMAAPass(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio()));
function setScene(sc) { renderPass.scene = sc; if (gtao) gtao.scene = sc; }

// ---------------------------------------------------------------- ciclo
function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); }
addEventListener("resize", resize);
let running = true;
document.addEventListener("visibilitychange", () => { running = !document.hidden; if (running) requestAnimationFrame(loop); });
function loop() {
  if (!running) return;
  requestAnimationFrame(loop);
  controls.update();
  setScene(mode === "ext" ? ext : int);
  composer.render();
}
setBoot(0.85);
// compila os shaders antes de mostrar (evita o "solavanco" do primeiro quadro)
renderer.compile(ext, camera);
requestAnimationFrame(() => {
  setBoot(1);
  loop();
  setTimeout(() => $(".boot").classList.add("done"), 350);
  // entrada cinematográfica: a câmara aproxima-se do edifício
  if (gsap && !reduce) gsap.from(camera.position, { x: 200, y: 120, z: 330, duration: 3.2, ease: "power3.out" });
});
window.__tour = { camera, controls, selectFloor, enterUnit: (id) => enterUnit(UNITS.find((u) => u.id === id)), setRoom, exitUnit, UNITS };
