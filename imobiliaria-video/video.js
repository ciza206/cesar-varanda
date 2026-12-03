// Demonstração 02: dos vídeos brutos ao anúncio. Clipes brutos a correr, "montagem" e o Reel no telemóvel.
// Só se animam transform e opacity; nada preso ao scroll de forma contínua (sem scrub), para não travar o dedo.
// Os vídeos só carregam perto do ecrã e pausam fora dele, para poupar bateria e dados no telemóvel.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gsap = window.gsap, ST = window.ScrollTrigger;
  document.documentElement.classList.add("js");
  const sfx = (n) => { try { window.SFX?.play(n); } catch { /* sem som */ } };
  const play = (v) => { const p = v.play(); if (p && p.catch) p.catch(() => { /* bloqueado: fica o poster */ }); };
  const load = (v) => { if (v.dataset.on) return; v.dataset.on = "1"; v.src = v.dataset.src; v.preload = "auto"; v.load(); };

  // ---------------------------------------------------------------- vídeos "ambiente" (pré-visualização + clipes brutos)
  // carregam ao aproximar-se e tocam só quando visíveis
  const ambient = [$(".hm-vid"), ...$$(".ph video")];
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { load(e.target); near.unobserve(e.target); } }), { rootMargin: "400px 0px" });
  const vis = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target, li = v.closest(".ph");
    if (e.isIntersecting && !reduce) { load(v); play(v); li && li.classList.add("on"); }
    else { v.pause(); li && li.classList.remove("on"); }
  }), { threshold: 0.25 });
  ambient.forEach((v) => { near.observe(v); vis.observe(v); });
  if (reduce) ambient.forEach((v) => { v.controls = v.classList.contains("hm-vid"); });

  // ---------------------------------------------------------------- Reel no telemóvel
  const video = $(".vid"), render = $(".render"), pct = $(".r-pct"), bar = $(".r-bar i"), prog = $(".prog i");
  const stage = $(".stage"), flyers = $(".flyers"), phone = $(".phone");
  const steps = $$(".proc li");
  const playBtn = $(".play"), fsBtn = $(".fs"), againBtn = $(".again");
  let ready = false, inView = false, userPaused = false;

  if (!reduce) video.autoplay = true;
  new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) load(video); }), { rootMargin: "900px 0px" }).observe(stage);
  new IntersectionObserver((es) => es.forEach((e) => {
    inView = e.isIntersecting;
    if (!ready) return;
    if (inView && !userPaused) play(video); else video.pause();
  }), { threshold: 0.15 }).observe(phone);

  function syncPlayUI() {
    const paused = video.paused;
    playBtn.classList.toggle("paused", paused);
    playBtn.querySelector("span").textContent = paused ? "Reproduzir" : "Pausar";
    playBtn.setAttribute("aria-label", paused ? "Reproduzir o vídeo" : "Pausar o vídeo");
  }
  video.addEventListener("play", syncPlayUI);
  video.addEventListener("pause", syncPlayUI);
  syncPlayUI();
  function toggle() {
    if (!ready) return;
    sfx("click");
    if (video.paused) { userPaused = false; play(video); } else { userPaused = true; video.pause(); }
  }
  playBtn.addEventListener("click", toggle);
  $(".screen").addEventListener("click", toggle);

  // barra de progresso: lê o tempo do vídeo só enquanto toca (transform, sem layout)
  let raf = 0;
  function tick() {
    if (video.duration) prog.style.transform = `scaleX(${video.currentTime / video.duration})`;
    raf = video.paused ? 0 : requestAnimationFrame(tick);
  }
  video.addEventListener("play", () => { if (!raf) raf = requestAnimationFrame(tick); });

  fsBtn.setAttribute("aria-label", "Ver o vídeo em ecrã inteiro");
  fsBtn.addEventListener("click", () => {
    load(video);
    if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
    else if (video.webkitRequestFullscreen) video.webkitRequestFullscreen();
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    play(video);
  });

  // ---------------------------------------------------------------- sem animação (movimento reduzido ou sem GSAP)
  if (!gsap || reduce) {
    render.style.display = "none";
    steps.forEach((s) => s.classList.add("on"));
    video.controls = true; ready = true;
    againBtn.hidden = true;
    return;
  }

  ST && gsap.registerPlugin(ST);
  ST && ST.config({ ignoreMobileResize: true });

  // ---------------------------------------------------------------- 1. abertura
  gsap.from(".h1 .ln > span", { yPercent: 110, duration: 1.1, ease: "power4.out", stagger: 0.09, delay: 0.35 });
  gsap.from(".hero .chip, .lead, .hero-cta", { y: 24, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.6 });
  gsap.fromTo(".hm-frame", { y: 60, opacity: 0, scale: 0.94, rotation: -1.5 }, { y: 0, opacity: 1, scale: 1, rotation: 0, duration: 1.3, ease: "expo.out", delay: 0.65 });
  gsap.from(".hm-cap", { opacity: 0, y: 10, duration: 0.8, ease: "power3.out", delay: 1.1 });

  // ---------------------------------------------------------------- 2. antes: clipes em cascata
  const tiles = $$(".ph");
  gsap.set(tiles, { opacity: 0, y: 46, scale: 0.94, rotation: (i) => (i % 2 ? 2.5 : -2.5) });
  ST.batch(tiles, {
    start: "top 92%", once: true,
    onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, overwrite: true }),
  });
  $$(".sec-head, .after-txt").forEach((el) => gsap.from(el.children, { y: 30, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.07,
    scrollTrigger: { trigger: el, start: "top 86%", once: true } }));

  // ---------------------------------------------------------------- 3. montagem: os clipes voam para o telemóvel
  const srcs = tiles.map((t) => t.querySelector("video").getAttribute("poster"));
  const flys = srcs.map((s) => { const im = new Image(); im.src = s; im.alt = ""; im.className = "fly"; im.decoding = "async"; flyers.appendChild(im); return im; });
  let tl = null;

  function scatter() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const rx = Math.min(w * 0.5, 460), ry = Math.min(h * 0.36, 300);
    return flys.map((_, i) => {
      const a = -Math.PI / 2 + (i / flys.length) * Math.PI * 2 + 0.3;
      return { x: Math.cos(a) * rx * 0.82, y: Math.sin(a) * ry, r: (i % 2 ? 1 : -1) * (6 + (i % 3) * 4) };
    });
  }

  function run() {
    if (tl) tl.kill();
    ready = false; userPaused = false; video.pause();
    const pos = scatter(), state = { p: 0 };
    steps.forEach((s) => s.classList.remove("on"));
    gsap.set(render, { opacity: 1, display: "grid" });
    gsap.set(bar, { scaleX: 0 }); pct.textContent = "0%";
    gsap.set(flys, { x: (i) => pos[i].x, y: (i) => pos[i].y, rotation: (i) => pos[i].r, scale: 0.7, opacity: 0 });

    tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.to(flys, { opacity: 1, scale: 1, duration: 0.5, stagger: 0.06 })
      .add(() => sfx("whoosh"), "+=0.1")
      .to(flys, { x: 0, y: 0, rotation: 0, scale: 0.32, duration: 0.75, ease: "power3.in", stagger: 0.14 }, "<")
      .to(flys, { opacity: 0, duration: 0.18, ease: "none", stagger: 0.14 }, "<0.6")
      .to(phone, { scale: 1.025, duration: 0.12, yoyo: true, repeat: 1, ease: "power1.out" }, "<0.05")
      .to(state, { p: 100, duration: 3, ease: "power1.inOut",
        onUpdate: () => {
          const p = Math.round(state.p);
          pct.textContent = p + "%";
          bar.style.transform = `scaleX(${state.p / 100})`;
          steps.forEach((s, i) => s.classList.toggle("on", p >= i * 22 + 4));
        } }, 0.5)
      .add(() => {
        ready = true;
        try { video.currentTime = 0; } catch { /* ainda sem dados */ }
        if (inView) play(video);
        sfx("chime");
      })
      .to(render, { opacity: 0, duration: 0.7, ease: "power2.out" })
      .set(render, { display: "none" });
  }

  ST.create({ trigger: stage, start: "top 72%", once: true, onEnter: () => { load(video); run(); } });
  againBtn.addEventListener("click", () => { sfx("click"); run(); });

  // ---------------------------------------------------------------- 4/5. passos e CTA
  gsap.from(".step", { y: 50, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.12,
    scrollTrigger: { trigger: ".steps", start: "top 85%", once: true } });
  gsap.from(".cta-in > *", { y: 30, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08,
    scrollTrigger: { trigger: ".cta", start: "top 80%", once: true } });
})();
