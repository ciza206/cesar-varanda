/* Filme em scroll (modo por omissão).
   O visitante desce a página e um filme feito de capítulos (clips curtos do Flow/Veo) avança fotograma a fotograma:
   exterior da torre → sala → luzes acendem → suite → vista de cima → torre. Cada capítulo foi convertido pelo
   media/preparar.sh numa sequência de imagens (WebP, ~12 fps) que aqui se desenha num <canvas> em "cover",
   com suavização (lerp) entre a posição do scroll e o fotograma mostrado. Sem bibliotecas.
   Também é o controlador dos modos: "Explorar livremente" troca para o leitor livre (tour.js) e volta. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BASE = "media/";
  const params = new URLSearchParams(location.search);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad4 = (n) => String(n).padStart(4, "0");
  const sfx = (n) => { try { window.SFX?.play(n); } catch { /* sem som */ } };

  const boot = $(".boot"), bootBar = $(".boot-bar i"), bootPc = $(".boot-pc");
  const sec = $(".filme"), sticky = $(".f-sticky"), cv = $(".f-cv"), ctx = cv.getContext("2d", { alpha: false });
  const tag = $(".f-tag"), tagT = $(".f-tag-t"), line = $(".f-line i"), intro = $(".f-intro"), endCard = $(".f-end"), veil = $(".f-veil");
  const tgBtn = $(".mode-tg");

  let M = null;            // tour.json
  let CH = [];             // capítulos: { id, label, src, n, imgs[], state[] (0 nada, 1 a carregar, 2 ok, 3 falhou) }
  let EXT = "webp";
  let SET = "h";           // "h" = 16:9 (1280 px) · "v" = recorte vertical 9:16 (720 px de altura) para telemóveis ao alto
  let mode = "filme";

  // ---------------------------------------------------------------- sequências de imagens
  const pickSet = () => (innerWidth / innerHeight < 0.82 ? "v" : "h");
  const frameUrl = (c, i) => `${BASE}${CH[c].src.replace(/\/$/, "")}/${SET}/${pad4(i + 1)}.${EXT}`;
  const stillOf = (c) => (typeof CH[c].still === "number" ? clamp(CH[c].still, 0, CH[c].n - 1) : CH[c].n - 1);

  const MAXQ = 6; let inflight = 0, focusC = 0, gen = 0;
  const onLoaded = new Set(); // callbacks de progresso (arranque)
  function loadFrame(c, i) {
    const ch = CH[c]; ch.state[i] = 1; inflight++;
    const g = gen, img = new Image();
    img.decoding = "async";
    const done = (ok) => {
      inflight--;
      if (g !== gen) { pump(); return; } // trocou de conjunto (rodou o ecrã) entretanto
      ch.state[i] = ok ? 2 : 3; if (ok) ch.imgs[i] = img;
      onLoaded.forEach((f) => f());
      if (ok && c === shown.c) needDraw = true;
      pump();
    };
    img.onload = () => { (img.decode ? img.decode() : Promise.resolve()).then(() => done(true), () => done(true)); };
    img.onerror = () => done(false);
    img.src = frameUrl(c, i);
  }
  // ordem: capítulo atual primeiro, depois os seguintes/anteriores; dentro de cada um, do grosso para o fino
  // (1 em cada 8, depois 1 em 4, 2, todos) para o capítulo inteiro ficar "navegável" depressa
  function nextJob() {
    const order = [];
    for (let d = 0; d < CH.length; d++) { if (focusC + d < CH.length) order.push(focusC + d); if (d && focusC - d >= 0) order.push(focusC - d); }
    for (const c of order) {
      const ch = CH[c];
      if (reduce) { const s = stillOf(c); if (!ch.state[s]) return [c, s]; continue; }
      for (const st of [8, 4, 2, 1]) for (let i = 0; i < ch.n; i += st) if (!ch.state[i]) return [c, i];
      if (!ch.state[ch.n - 1]) return [c, ch.n - 1];
    }
    return null;
  }
  function pump() {
    while (inflight < MAXQ) { const j = nextJob(); if (!j) return; loadFrame(j[0], j[1]); }
  }
  // fotograma carregado mais próximo do pedido (nunca ecrã vazio)
  function nearest(c, i) {
    const ch = CH[c]; if (!ch) return null;
    for (let d = 0; d < ch.n; d++) {
      if (ch.imgs[i - d]) return ch.imgs[i - d];
      if (ch.imgs[i + d]) return ch.imgs[i + d];
    }
    return null;
  }

  // ---------------------------------------------------------------- canvas (cover, DPR)
  let CW = 0, CHh = 0;
  function sizeCanvas() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(sticky.clientWidth * dpr), h = Math.round(sticky.clientHeight * dpr);
    if (w === CW && h === CHh) return;
    CW = cv.width = w; CHh = cv.height = h; needDraw = true;
  }
  function cover(img, a = 1) {
    const iw = img.naturalWidth, ih = img.naturalHeight; if (!iw || !ih) return;
    const k = Math.max(CW / iw, CHh / ih), w = iw * k, h = ih * k;
    ctx.globalAlpha = a; ctx.drawImage(img, (CW - w) / 2, (CHh - h) / 2, w, h); ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- scroll → posição no filme
  // a secção tem 120 vh por capítulo + o fim; G = capítulo + fração (0 … CH.length)
  const PER = 1.2, END = 0.7;
  let target = 0, cur = 0, endK = 0, endCur = 0, needDraw = true, lastImg = null;
  const shown = { c: -1, i: -1 };
  function readScroll() {
    const vh = sticky.clientHeight || innerHeight;
    const y = clamp(scrollY - sec.offsetTop, 0, Infinity);
    const film = CH.length * PER * vh;
    const g = clamp(y / film, 0, 1) * CH.length;
    target = reduce ? Math.min(CH.length - 1, Math.floor(g + 0.0001)) + 0.999 : g;
    endK = clamp((y - film) / (END * vh), 0, 1);
    line.style.transform = `scaleX(${clamp(y / (film + END * vh), 0, 1).toFixed(4)})`;
    root.classList.toggle("f-moved", y > 8);
  }
  const posOf = (G) => { const c = Math.min(CH.length - 1, Math.floor(G)); return { c, t: clamp(G - c, 0, 1) }; };

  // movimento reduzido: um still por capítulo, com dissolve
  let fade = null; // { from, to, t0 }

  let raf = 0, last = 0;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    // lerp com tempo (igual a 60 ou 120 Hz)
    const k = 1 - Math.exp(-dt * 7.5);
    cur += (target - cur) * k; if (reduce || Math.abs(target - cur) < 0.0004) cur = target;
    endCur += (endK - endCur) * (1 - Math.exp(-dt * 9)); if (Math.abs(endK - endCur) < 0.001) endCur = endK;

    const { c, t } = posOf(cur);
    if (c !== focusC) { focusC = c; pump(); }
    const i = reduce ? stillOf(c) : Math.round(t * (CH[c].n - 1));
    let img = CH[c].imgs[i] || nearest(c, i) || lastImg;
    if (reduce && img && lastImg && img !== lastImg && !fade) fade = { from: lastImg, to: img, t0: now };
    if (c !== shown.c || i !== shown.i || img !== lastImg || needDraw || fade) {
      if (img) {
        if (fade) {
          const a = clamp((now - fade.t0) / 650, 0, 1);
          cover(fade.from); cover(fade.to, a * a * (3 - 2 * a));
          if (a >= 1) { lastImg = fade.to; fade = null; }
        } else { cover(img); lastImg = img; }
        needDraw = false;
      }
      if (c !== shown.c) setLabel(c);
      shown.c = c; shown.i = i;
    }
    // intro (marca) some-se com o primeiro scroll; o fim escurece o filme e mostra o cartão
    intro.style.opacity = String(clamp(1 - cur / 0.22, 0, 1));
    veil.style.opacity = (endCur * 0.72).toFixed(3);
    endCard.style.setProperty("--k", endCur.toFixed(3));
    endCard.classList.toggle("on", endCur > 0.5);
    endCard.classList.toggle("vis", endCur > 0.01);
    tag.classList.toggle("gone", endCur > 0.15 || cur < 0.08);
  }

  let labT = 0;
  function setLabel(c) {
    const txt = CH[c].label || "";
    cv.setAttribute("aria-label", `Filme do apartamento: ${txt}`);
    if (tagT.textContent === txt) return;
    clearTimeout(labT);
    tag.classList.add("swap");
    labT = setTimeout(() => { tagT.textContent = txt; tag.classList.remove("swap"); }, tagT.textContent ? 320 : 0);
  }

  // ---------------------------------------------------------------- arranque do filme
  function bootProgress(k) { bootBar.style.transform = `scaleX(${k})`; bootPc.textContent = `${Math.round(k * 100)}%`; }
  async function startFilm(info) {
    const caps = (info && info.capitulos) || {};
    EXT = (info && info.ext) || "webp";
    CH = (M.filme || []).map((c) => ({ ...c, n: +(c.frames || caps[c.id]?.frames || 0) })).filter((c) => c.id && c.src && c.n > 0);
    if (!CH.length) return false;
    CH.forEach((c) => { c.imgs = new Array(c.n); c.state = new Array(c.n).fill(0); });
    sec.style.setProperty("--n", CH.length);
    sec.hidden = false;
    SET = pickSet();
    sizeCanvas();
    if (M.placeholder) $(".f-badge").hidden = false;
    // progresso real: o 1.º capítulo inteiro (ou, com movimento reduzido, um still por capítulo)
    const need = reduce ? CH.map((ch, c) => [c, stillOf(c)]) : [...Array(CH[0].n)].map((_, i) => [0, i]);
    await new Promise((res) => {
      const check = () => {
        const got = need.filter(([c, i]) => CH[c].state[i] >= 2).length;
        bootProgress(got / need.length);
        if (got >= need.length) { onLoaded.delete(check); res(); }
      };
      onLoaded.add(check); pump(); check();
    });
    readScroll(); cur = target;
    raf = requestAnimationFrame(tick);
    return true;
  }

  addEventListener("scroll", () => { if (mode === "filme") readScroll(); }, { passive: true });
  addEventListener("resize", () => {
    if (mode !== "filme" || !CH.length) return;
    sizeCanvas();
    const s = pickSet();
    if (s !== SET) { // rodou o telemóvel: troca de conjunto de imagens, mantém a posição
      SET = s; gen++; inflight = 0; lastImg = null;
      CH.forEach((c) => { c.imgs = new Array(c.n); c.state = new Array(c.n).fill(0); });
      pump();
    }
    readScroll(); needDraw = true;
  });

  // ---------------------------------------------------------------- modos: filme ↔ explorar livremente
  let savedY = 0, freeStarted = false;
  function setMode(m, { first = false } = {}) {
    if (m === mode && !first) return;
    mode = m;
    root.classList.toggle("m-filme", m === "filme");
    root.classList.toggle("m-livre", m === "livre");
    tgBtn.setAttribute("aria-label", m === "livre" ? "Ver o filme" : "Explorar livremente, divisão a divisão");
    tgBtn.querySelector(".tg-l").textContent = m === "livre" ? "Ver o filme" : "Explorar livremente";
    tgBtn.querySelector(".tg-s").textContent = m === "livre" ? "Filme" : "Explorar";
    if (m === "livre") {
      cancelAnimationFrame(raf); raf = 0;
      if (!freeStarted) {
        freeStarted = true;
        boot.classList.remove("done", "err"); bootProgress(0);
        window.TourLivre?.start(M);
      } else window.TourLivre?.resume();
    } else {
      window.TourLivre?.pause();
      try { history.replaceState(null, "", location.pathname + location.search); } catch { /* ok */ }
      if (!CH.length && !first) lateFilm(); // abriu no modo livre (#sala, ?editar): o filme só carrega agora
      else if (CH.length && !raf) { last = 0; needDraw = true; requestAnimationFrame(() => { scrollTo(0, savedY); readScroll(); cur = target; raf = requestAnimationFrame(tick); }); }
    }
  }
  tgBtn.addEventListener("click", () => {
    if (mode === "filme") { savedY = scrollY; setMode("livre"); scrollTo(0, 0); } else setMode("filme");
    sfx("whoosh");
  });

  async function loadInfo() {
    try { const r = await fetch(`${BASE}filme/filme.json`, { cache: "no-cache" }); if (r.ok) return await r.json(); } catch { /* sem índice */ }
    return null;
  }
  async function lateFilm() {
    boot.classList.remove("done", "err"); bootProgress(0);
    const ok = await startFilm(await loadInfo());
    if (!ok) { setMode("livre"); tgBtn.hidden = true; }
    boot.classList.add("done");
  }

  async function init() {
    try { M = await (await fetch(`${BASE}tour.json`, { cache: "no-cache" })).json(); }
    catch { boot.classList.add("err"); bootPc.textContent = "Falta o ficheiro media/tour.json"; return; }
    const roomIds = (M.rooms || []).map((r) => r.id);
    const h = location.hash.slice(1);
    const wantFree = params.has("editar") || params.has("livre") || h === "livre" || roomIds.includes(h);
    if (wantFree) { tgBtn.hidden = !(M.filme || []).length; setMode("livre", { first: true }); return; }
    const ok = await startFilm((M.filme || []).every((c) => c.frames) ? null : await loadInfo());
    if (!ok) { tgBtn.hidden = true; setMode("livre", { first: true }); return; } // sem filme: abre o leitor livre
    setMode("filme", { first: true });
    setTimeout(() => boot.classList.add("done"), reduce ? 0 : 200);
  }
  init();
  window.__filme = { get CH() { return CH; }, get cur() { return cur; }, get target() { return target; }, get mode() { return mode; }, get set() { return SET; }, get shown() { return { ...shown }; } };
})();
