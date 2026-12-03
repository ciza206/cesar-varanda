/* Tour realista em vídeo.
   Cada divisão tem um clip "idle" em loop; ir para uma divisão vizinha toca o clip de transição (câmara a andar de A para B)
   e, no fim, troca sem costura para o idle do destino. Dois <video> empilhados: o próximo só aparece quando já tem imagem,
   por isso nunca há ecrã preto. Divisões não vizinhas: encadeia até 2 transições (caminho mais curto, BFS); mais longe,
   "dip" para branco. Tudo é descrito em media/tour.json (ver media/LEIA-ME.md).
   É o modo "Explorar livremente": só arranca quando o filme.js o pede (TourLivre.start); antes disso não carrega nada. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touchOnly = matchMedia("(hover: none)").matches;
  const lowMem = !!(navigator.deviceMemory && navigator.deviceMemory <= 2);
  const SD = innerWidth < 900 || lowMem; // ficheiros -sd (960×540) em ecrãs pequenos ou com pouca memória
  const iOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const useBlob = !iOS; // no iOS o vídeo a partir de blob é instável: aquece só a cache HTTP
  const BASE = "media/";
  const editMode = new URLSearchParams(location.search).has("editar");
  const sfx = (n) => { try { window.SFX?.play(n); } catch { /* sem som */ } };
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const raf2 = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const active = () => document.documentElement.classList.contains("m-livre");

  const stage = $(".stage"), frame = $(".frame"), still = $(".still"), hsLayer = $(".hs"), dipEl = $(".dip");
  const card = $(".card"), dock = $(".dock"), boot = $(".boot");
  const V = [...document.querySelectorAll(".v")];

  let M = null; const rooms = {}; let order = []; const adj = {}; const trans = {};
  let cur = null, busy = false, queued = null, front = 0;

  // ---------------------------------------------------------------- caminhos dos ficheiros
  const sdPath = (p) => (SD && M.sd !== false ? p.replace(/(\.[a-z0-9]+)$/i, "-sd$1") : p);
  const url = (p) => (p ? BASE + sdPath(p) : null);
  const tUrl = (a, b) => url(trans[`${a}>${b}`]);

  // ---------------------------------------------------------------- pré-carregamento (fetch → blob, com orçamento de memória)
  const blobs = new Map(), pending = new Map(), missing = new Set();
  const budget = SD ? 80e6 : 450e6; let used = 0;
  function load(u, onProg) {
    if (!u) return Promise.resolve(null);
    if (blobs.has(u)) return Promise.resolve(blobs.get(u));
    if (missing.has(u)) return Promise.resolve(null);
    if (pending.has(u)) return pending.get(u);
    const p = (async () => {
      try {
        const r = await fetch(u);
        if (!r.ok) throw new Error(r.status);
        const total = +r.headers.get("content-length") || 0;
        const parts = []; let got = 0;
        if (r.body?.getReader) {
          const rd = r.body.getReader();
          for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProg?.(got, total); }
        } else { parts.push(new Uint8Array(await r.arrayBuffer())); got = parts[0].length; onProg?.(got, got); }
        if (!useBlob || used + got > budget) return u; // fica na cache do navegador
        used += got;
        const o = URL.createObjectURL(new Blob(parts, { type: r.headers.get("content-type") || "" }));
        blobs.set(u, o); return o;
      } catch { missing.add(u); return null; } finally { pending.delete(u); }
    })();
    pending.set(u, p); return p;
  }
  const src = (u) => blobs.get(u) || u;
  // fila de fundo: o que está mais perto da divisão atual primeiro
  let queue = [], qOn = false;
  function prefetchAround(id) {
    const dist = bfsAll(id), list = [];
    Object.keys(dist).sort((a, b) => dist[a] - dist[b]).forEach((r) => {
      (adj[r] || []).forEach((n) => { if (dist[n] >= dist[r]) list.push(tUrl(r, n)); });
      list.push(url(rooms[r].idle), url(rooms[r].still));
      (adj[r] || []).forEach((n) => { if (dist[n] < dist[r]) list.push(tUrl(r, n)); });
    });
    const uniq = [...new Set(list.filter(Boolean))];
    queue = [...uniq, ...queue.filter((u) => !uniq.includes(u))];
    if (!qOn) runQueue();
  }
  async function runQueue() {
    qOn = true;
    while (queue.length) { const u = queue.shift(); if (!blobs.has(u) && !missing.has(u)) await load(u); }
    qOn = false;
  }

  // ---------------------------------------------------------------- grafo
  function bfsAll(a) { const d = { [a]: 0 }, q = [a]; while (q.length) { const x = q.shift(); (adj[x] || []).forEach((n) => { if (!(n in d)) { d[n] = d[x] + 1; q.push(n); } }); } return d; }
  function path(a, b) {
    const prev = { [a]: null }, q = [a];
    while (q.length) { const x = q.shift(); if (x === b) break; (adj[x] || []).forEach((n) => { if (!(n in prev)) { prev[n] = x; q.push(n); } }); }
    if (!(b in prev)) return null;
    const p = []; for (let x = b; x != null; x = prev[x]) p.unshift(x); return p;
  }

  // ---------------------------------------------------------------- enquadramento (16:9 a cobrir o ecrã, centrado nos hotspots)
  let FR = { w: 0, h: 0 };
  // foco horizontal: o grupo de portas que cabe no ecrã (ex.: telemóvel ao alto vê ~26% da largura), puxado um pouco para o centro
  const focusX = (id) => {
    const r = rooms[id]; if (typeof r.foco === "number") return r.foco;
    const xs = (r.hotspots || []).map((h) => h.x).sort((a, b) => a - b); if (!xs.length) return 50;
    const win = Math.min(100, (innerWidth / FR.w) * 100) - 8;
    let best = [xs[0], xs[0]], n = 0;
    xs.forEach((a) => { const inn = xs.filter((x) => x >= a && x <= a + win); const c2 = (a + inn[inn.length - 1]) / 2; if (inn.length > n || (inn.length === n && Math.abs(c2 - 50) < Math.abs((best[0] + best[1]) / 2 - 50))) { n = inn.length; best = [a, inn[inn.length - 1]]; } });
    const c = (best[0] + best[1]) / 2;
    return c + (50 - c) * 0.35;
  };
  const panX = (id) => { const vw = innerWidth; return Math.min(0, Math.max(vw - FR.w, vw / 2 - (focusX(id) / 100) * FR.w)); };
  function setPan(id, secs = 0) {
    if (!id) return;
    const x = panX(id), y = (innerHeight - FR.h) / 2;
    frame.classList.toggle("pan", secs > 0);
    frame.style.setProperty("--pan", `${secs}s`);
    frame.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  }
  function layout() {
    const vw = innerWidth, vh = innerHeight;
    FR = vw / vh > 16 / 9 ? { w: vw, h: (vw * 9) / 16 } : { w: (vh * 16) / 9, h: vh };
    frame.style.width = `${FR.w}px`; frame.style.height = `${FR.h}px`;
    setPan(cur, 0); placeHotspots();
  }
  // hotspots fora do ecrã (telemóvel ao alto) encostam à margem, para continuarem tocáveis
  function placeHotspots() {
    if (!cur) return;
    const x0 = panX(cur), vw = innerWidth, m = 30;
    hsLayer.querySelectorAll(".hp").forEach((b) => {
      const sx = x0 + (parseFloat(b.style.left) / 100) * FR.w;
      const dx = sx < m ? m - sx : sx > vw - m ? vw - m - sx : 0;
      b.style.setProperty("--dx", `${dx.toFixed(1)}px`);
      b.classList.toggle("flip", sx + dx > vw * 0.62);
    });
  }

  // ---------------------------------------------------------------- vídeos
  function firstFrame(v, playing) {
    return new Promise((res) => {
      let done = false; const ok = (val = true) => { if (!done) { done = true; res(val); } };
      v.addEventListener("error", () => ok(false), { once: true });
      if (playing && v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => ok());
      else if (playing) v.addEventListener("playing", () => raf2().then(() => ok()), { once: true });
      else if (v.readyState >= 2) raf2().then(() => ok());
      else v.addEventListener("loadeddata", () => raf2().then(() => ok()), { once: true });
      setTimeout(() => ok(v.readyState >= 2), 4000); // nunca fica preso
    });
  }
  async function loadInto(v, u, { loop = false, play = true } = {}) {
    if (!u || missing.has(u)) return false;
    v.loop = loop;
    const s = src(u);
    if (v.dataset.u !== u || v.error) { v.dataset.u = u; v.src = s; }
    else { try { v.currentTime = 0; } catch { /* ok */ } }
    const doPlay = play && !reduce;
    const ready = firstFrame(v, doPlay);
    if (doPlay) { const p = v.play(); if (p?.catch) p.catch(() => { /* bloqueado (modo poupança): fica o still por baixo */ }); }
    else v.pause();
    return ready;
  }
  // o vídeo novo entra por cima e funde; o de baixo só se esconde no fim (sem buraco nem flash)
  function bringFront(v, ms) {
    const old = V[front]; front = V.indexOf(v);
    if (old === v) { v.style.transition = "none"; v.classList.add("on"); return wait(0); }
    v.style.zIndex = 2; old.style.zIndex = 1;
    v.style.transition = ms ? `opacity ${ms}ms ease` : "none";
    v.classList.add("on");
    return wait(ms + 40).then(() => {
      if (V[front] === old) return;
      old.style.transition = "none"; old.classList.remove("on"); old.pause();
    });
  }
  function ended(v) {
    return new Promise((res) => {
      let done = false; const ok = () => { if (!done) { done = true; v.removeEventListener("timeupdate", tu); res(); } };
      const tu = () => { if (v.duration && v.currentTime >= v.duration - 0.03) ok(); };
      v.addEventListener("ended", ok, { once: true }); v.addEventListener("timeupdate", tu);
      const d = isFinite(v.duration) ? v.duration : 8;
      setTimeout(ok, (d / (v.playbackRate || 1)) * 1000 + 1500);
    });
  }

  // ---------------------------------------------------------------- navegação
  async function go(to) {
    if (!rooms[to] || to === cur) return;
    if (busy) { queued = to; return; }
    busy = true; document.body.classList.add("moving");
    markDock(to); hideCard();
    const p = path(cur, to);
    const hops = p ? p.length - 1 : Infinity;
    const clips = !reduce && hops <= 2 && p.slice(1).every((r, i) => trans[`${p[i]}>${r}`] && !missing.has(tUrl(p[i], r)));
    load(url(rooms[to].idle)); // começa já a carregar o destino
    let ok = false;
    if (clips) {
      sfx("whoosh");
      ok = true;
      for (let i = 1; i < p.length; i++) {
        const back = V[1 - front];
        const loaded = await loadInto(back, tUrl(p[i - 1], p[i]));
        if (!loaded) { ok = false; break; }
        back.playbackRate = hops > 1 ? 1.25 : 1;
        bringFront(back, i === 1 ? 240 : 80);
        const d = isFinite(back.duration) ? back.duration / back.playbackRate : 3;
        setPan(p[i], Math.max(0.4, d - 0.2));
        await ended(back);
      }
      if (ok) {
        const back = V[1 - front];
        const got = await loadInto(back, url(rooms[to].idle), { loop: true });
        setStill(to);
        if (got) await bringFront(back, 420);
      }
    }
    if (!ok) await dip(to);
    arrive(to);
    busy = false; document.body.classList.remove("moving");
    if (queued) { const q = queued; queued = null; if (q !== cur) go(q); }
  }
  // "dip" cinematográfico para branco (ou só dissolve, com movimento reduzido)
  async function dip(to) {
    if (!reduce) sfx("whoosh");
    const back = V[1 - front];
    if (reduce) {
      const got = await loadInto(back, url(rooms[to].idle), { loop: true, play: false });
      setStill(to); setPan(to, 0);
      if (got) await bringFront(back, 650); else { V[front].classList.remove("on"); }
      return;
    }
    const fadeIn = dipEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: "cubic-bezier(.7,0,.84,0)", fill: "forwards" }).finished;
    const [got] = await Promise.all([loadInto(back, url(rooms[to].idle), { loop: true }), fadeIn]);
    setStill(to); setPan(to, 0);
    if (got) await bringFront(back, 0); else { V[front].classList.remove("on"); V[front].pause(); }
    await raf2();
    await dipEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: "cubic-bezier(.16,1,.3,1)", fill: "forwards" }).finished;
  }
  function setStill(id) { const u = url(rooms[id].still); if (u) still.src = src(u); }
  function arrive(id) {
    cur = id;
    markDock(id); renderHotspots(id); setPan(id, 0); showCard(id);
    try { history.replaceState(null, "", `#${id}`); } catch { /* ok */ }
    prefetchAround(id);
  }
  const step = (d) => { const base = queued || cur; const i = order.indexOf(base); go(order[(i + d + order.length) % order.length]); };

  // ---------------------------------------------------------------- interface
  function renderHotspots(id) {
    hsLayer.textContent = "";
    (rooms[id].hotspots || []).forEach((h, i) => {
      const r = rooms[h.to]; if (!r) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "hp"; b.style.left = `${h.x}%`; b.style.top = `${h.y}%`; b.style.setProperty("--i", i);
      b.setAttribute("aria-label", `Ir para: ${r.nome}`);
      b.innerHTML = `<i class="hp-d" aria-hidden="true"></i><span class="hp-l" aria-hidden="true">${esc(r.nome)}</span>`;
      b.addEventListener("click", () => {
        if (touchOnly) { b.classList.add("show"); setTimeout(() => go(h.to), 320); } else go(h.to);
      });
      hsLayer.appendChild(b);
    });
    placeHotspots();
  }
  let cardT = 0;
  function showCard(id) {
    const r = rooms[id];
    $(".card-t").textContent = r.nome;
    $(".card-m").textContent = [r.m2 ? `${r.m2} m²` : "", r.linha || ""].filter(Boolean).join(" · ");
    card.classList.remove("in", "out"); void card.offsetWidth; card.classList.add("in");
    clearTimeout(cardT); cardT = setTimeout(() => { card.classList.remove("in"); card.classList.add("out"); }, 3400);
  }
  function hideCard() { if (card.classList.contains("in")) { clearTimeout(cardT); card.classList.remove("in"); card.classList.add("out"); } }
  function markDock(id) { dock.querySelectorAll(".dk").forEach((b) => b.setAttribute("aria-current", String(b.dataset.id === id))); }

  const ICONS = {
    entrada: '<path d="M6 20V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15M4 20h16"/><circle cx="14.6" cy="12.4" r=".7"/>',
    sala: '<path d="M5 10V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2"/><path d="M4 18v-2m16 2v-2M3.5 12.5a1.5 1.5 0 0 1 3 0V14h11v-1.5a1.5 1.5 0 0 1 3 0V16h-17z"/>',
    cozinha: '<path d="M5 10h14v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M3 10h2m14 0h2M9.5 6.5c0-1 1-1 1-2.5m3 2.5c0-1 1-1 1-2.5"/>',
    quarto: '<path d="M3 19V6m0 7h18v6m0-6a3 3 0 0 0-3-3h-7v3"/><circle cx="7" cy="10.5" r="1.6"/>',
    varanda: '<path d="M3 17h18M6 20h12M7.5 17a4.5 4.5 0 0 1 9 0M12 7v2M6.3 10.3l1.4 1.4m10-1.4-1.4 1.4"/>',
    banho: '<path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M6.5 12V6.5a2 2 0 0 1 3.8-.9M7 19l-1 2m11-2 1 2"/>',
    escritorio: '<path d="M4 9h16M6 9v10m12-10v10M9 9V6h6v3"/>',
    outro: '<rect x="4.5" y="4.5" width="15" height="15" rx="2"/><path d="M4.5 12H12v7.5"/>',
  };
  function buildDock() {
    dock.innerHTML = order.map((id) => {
      const r = rooms[id];
      return `<button type="button" class="dk" data-id="${esc(id)}" aria-label="${esc(r.nome)}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[r.icone] || ICONS[id] || ICONS.outro}</svg><span>${esc(r.curto || r.nome)}</span></button>`;
    }).join("");
    dock.addEventListener("click", (e) => { const b = e.target.closest(".dk"); if (b) go(b.dataset.id); });
  }

  // gestos: deslizar = divisão seguinte / anterior; setas no teclado
  let t0 = null;
  stage.addEventListener("touchstart", (e) => { const t = e.touches[0]; t0 = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, t: performance.now() } : null; }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (!t0 || !cur || !active()) return; const t = e.changedTouches[0];
    const dx = t.clientX - t0.x, dy = t.clientY - t0.y, dt = performance.now() - t0.t; t0 = null;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 800) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  addEventListener("keydown", (e) => {
    if (!cur || !active() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  });
  addEventListener("resize", () => { if (M) layout(); });
  addEventListener("hashchange", () => { const id = location.hash.slice(1); if (active() && rooms[id] && id !== cur) go(id); });
  document.addEventListener("visibilitychange", () => { const v = V[front]; if (document.hidden || !active()) v.pause(); else if (!reduce && v.loop && v.paused) v.play().catch(() => {}); });

  // modo editar (?editar): clique no vídeo → coordenadas em % para o tour.json
  function setupEdit() {
    document.body.classList.add("editing");
    const toast = document.createElement("div"); toast.className = "ed-toast"; toast.textContent = "Modo editar · clique numa porta para obter x / y";
    stage.appendChild(toast);
    frame.addEventListener("click", (e) => {
      if (e.target.closest(".hp")) return;
      const r = frame.getBoundingClientRect();
      const x = +(((e.clientX - r.left) / r.width) * 100).toFixed(1), y = +(((e.clientY - r.top) / r.height) * 100).toFixed(1);
      const txt = `{ "to": "?", "x": ${x}, "y": ${y} }`;
      toast.textContent = `${cur}: ${txt}`;
      navigator.clipboard?.writeText(txt).catch(() => {});
      hsLayer.querySelectorAll(".ed-pin").forEach((p) => p.remove());
      const pin = document.createElement("i"); pin.className = "ed-pin"; pin.style.left = `${x}%`; pin.style.top = `${y}%`; hsLayer.appendChild(pin);
    });
  }

  // ---------------------------------------------------------------- arranque
  const bootBar = $(".boot-bar i"), bootPc = $(".boot-pc");
  function bootFail(msg) { boot.classList.add("err"); bootPc.textContent = msg; }
  async function init(manifest) {
    M = manifest;
    if (!M) {
      try { M = await (await fetch(`${BASE}tour.json`, { cache: "no-cache" })).json(); }
      catch { bootFail("Falta o ficheiro media/tour.json"); return; }
    }
    (M.rooms || []).forEach((r) => { rooms[r.id] = r; adj[r.id] = []; });
    order = (M.ordem || M.rooms.map((r) => r.id)).filter((id) => rooms[id]);
    const link = (a, b, s) => { if (!rooms[a] || !rooms[b]) return; trans[`${a}>${b}`] = s; if (!adj[a].includes(b)) adj[a].push(b); };
    (M.transitions || []).forEach((t) => link(t.from, t.to, t.src));
    if (M.reversoAuto !== false) (M.transitions || []).forEach((t) => { if (!trans[`${t.to}>${t.from}`]) link(t.to, t.from, t.src.replace(/[^/]+(\.[a-z0-9]+)$/i, `${t.to}-${t.from}$1`)); });
    if (M.placeholder) $(".badge").hidden = false;
    buildDock(); layout();
    const hashId = location.hash.slice(1);
    const start = rooms[hashId] ? hashId : rooms[M.start] ? M.start : order[0];

    // progresso real: still + idle da 1.ª divisão + as transições que saem dela
    const need = [url(rooms[start].still), url(rooms[start].idle), ...(reduce ? [] : (adj[start] || []).map((n) => tUrl(start, n)))].filter(Boolean);
    const prog = need.map(() => ({ got: 0, total: 0 }));
    const paint = () => {
      const tot = prog.reduce((s, p) => s + (p.total || Math.max(p.got, 400e3)), 0), got = prog.reduce((s, p) => s + p.got, 0);
      const k = tot ? Math.min(1, got / tot) : 0;
      bootBar.style.transform = `scaleX(${k})`; bootPc.textContent = `${Math.round(k * 100)}%`;
    };
    await Promise.all(need.map((u, i) => load(u, (g, t) => { prog[i].got = g; prog[i].total = t; paint(); }).then(() => { prog[i].got = prog[i].total = prog[i].total || prog[i].got || 1; paint(); })));
    setStill(start);
    cur = null;
    const okIdle = await loadInto(V[0], url(rooms[start].idle), { loop: true, play: !reduce });
    if (okIdle) await bringFront(V[0], 0);
    if (editMode) setupEdit();
    await wait(reduce ? 0 : 250);
    boot.classList.add("done");
    arrive(start);
    if (!active()) { pause(); try { history.replaceState(null, "", location.pathname + location.search); } catch { /* ok */ } } // voltou ao filme enquanto carregava
  }
  function pause() { V.forEach((v) => v.pause()); }
  function resume() {
    layout();
    const v = V[front]; if (!reduce && v.loop && v.paused && v.classList.contains("on")) v.play().catch(() => {});
    if (cur) { try { history.replaceState(null, "", `#${cur}`); } catch { /* ok */ } showCard(cur); }
  }
  let started = false;
  window.TourLivre = { start: (m) => { if (started) { resume(); return; } started = true; init(m); }, pause, resume };
  window.__tourReal = { go, get cur() { return cur; }, get busy() { return busy; }, V, rooms, blobs, missing, get front() { return front; }, SD };
})();
