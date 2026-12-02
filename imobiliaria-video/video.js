// Demonstração 02: das fotos ao vídeo. Revela as fotos, "monta" o vídeo e mostra-o no telemóvel.
// Só se animam transform e opacity; nada preso ao scroll de forma contínua (sem scrub), para não travar o dedo.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gsap = window.gsap, ST = window.ScrollTrigger;
  document.documentElement.classList.add("js");

  const video = $(".vid"), render = $(".render"), pct = $(".r-pct"), bar = $(".r-bar i");
  const stage = $(".stage"), flyers = $(".flyers"), phone = $(".phone");
  const steps = $$(".proc li");
  const sndBtn = $(".snd"), fsBtn = $(".fs"), againBtn = $(".again");
  const sfx = (n) => { try { window.SFX?.play(n); } catch { /* sem som */ } };

  // ---------------------------------------------------------------- vídeo (carregado só quando se aproxima)
  let loaded = false, ready = false, inView = false;
  function loadVideo() {
    if (loaded) return; loaded = true;
    video.src = video.dataset.src;
    video.preload = "auto";
    video.load();
  }
  function tryPlay() { const p = video.play(); if (p && p.catch) p.catch(() => { /* bloqueado: fica o poster, um toque inicia */ }); }
  if (!reduce) video.autoplay = true;
  new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) loadVideo(); }), { rootMargin: "900px 0px" }).observe(stage);
  new IntersectionObserver((es) => es.forEach((e) => {
    inView = e.isIntersecting;
    if (!ready) return;
    if (inView) tryPlay(); else video.pause();
  }), { threshold: 0.15 }).observe(phone);

  // tocar no ecrã: reproduz / pausa
  $(".screen").addEventListener("click", () => { if (!ready) return; if (video.paused) tryPlay(); else video.pause(); });

  // som
  function setSoundUI() {
    const on = !video.muted;
    sndBtn.setAttribute("aria-pressed", String(on));
    sndBtn.querySelector("span").textContent = on ? "Som ligado" : "Ativar som";
    sndBtn.setAttribute("aria-label", on ? "Desligar o som do vídeo" : "Ativar o som do vídeo");
  }
  sndBtn.addEventListener("click", () => {
    loadVideo();
    video.muted = !video.muted;
    if (!video.muted && video.paused) tryPlay();
    setSoundUI();
  });
  setSoundUI();

  // ecrã inteiro (no iPhone usa o leitor nativo)
  fsBtn.setAttribute("aria-label", "Ver o vídeo em ecrã inteiro");
  fsBtn.addEventListener("click", () => {
    loadVideo();
    if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
    else if (video.webkitRequestFullscreen) video.webkitRequestFullscreen();
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    tryPlay();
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
  gsap.from(".fan", { y: 60, opacity: 0, duration: 1.1, ease: "power3.out", stagger: 0.1, delay: 0.7 });
  gsap.from(".fan-phone", { x: 40, opacity: 0, duration: 1.2, ease: "power3.out", delay: 1.0 });

  // ---------------------------------------------------------------- 2. antes: fotos em cascata
  const tiles = $$(".ph");
  gsap.set(tiles, { opacity: 0, y: 46, scale: 0.94, rotation: (i) => (i % 2 ? 2.5 : -2.5) });
  ST.batch(tiles, {
    start: "top 92%", once: true,
    onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.9, ease: "power3.out", stagger: 0.09, overwrite: true }),
  });
  $$(".sec-head, .after-txt").forEach((el) => gsap.from(el.children, { y: 30, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.07,
    scrollTrigger: { trigger: el, start: "top 86%", once: true } }));

  // ---------------------------------------------------------------- 3. montagem: as fotos voam para o telemóvel
  const srcs = tiles.map((t) => t.querySelector("img").getAttribute("src"));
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
    ready = false; video.pause();
    const pos = scatter(), state = { p: 0 };
    steps.forEach((s) => s.classList.remove("on"));
    gsap.set(render, { opacity: 1, display: "grid" });
    gsap.set(bar, { scaleX: 0 }); pct.textContent = "0%";
    gsap.set(flys, { x: (i) => pos[i].x, y: (i) => pos[i].y, rotation: (i) => pos[i].r, scale: 0.7, opacity: 0 });

    tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.to(flys, { opacity: 1, scale: 1, duration: 0.5, stagger: 0.06 })
      .add(() => sfx("whoosh"), "+=0.1")
      .to(flys, { x: 0, y: 0, rotation: 0, scale: 0.32, duration: 0.75, ease: "power3.in", stagger: 0.16 }, "<")
      .to(flys, { opacity: 0, duration: 0.18, ease: "none", stagger: 0.16 }, "<0.6")
      .to(phone, { scale: 1.025, duration: 0.12, yoyo: true, repeat: 1, ease: "power1.out" }, "<0.05")
      .to(state, { p: 100, duration: 3.2, ease: "power1.inOut",
        onUpdate: () => {
          const p = Math.round(state.p);
          pct.textContent = p + "%";
          bar.style.transform = `scaleX(${state.p / 100})`;
          steps.forEach((s, i) => s.classList.toggle("on", p >= i * 22 + 4));
        } }, 0.5)
      .add(() => {
        ready = true;
        try { video.currentTime = 0; } catch { /* ainda sem dados */ }
        if (inView) tryPlay();
        sfx("chime");
      })
      .to(render, { opacity: 0, duration: 0.7, ease: "power2.out" })
      .set(render, { display: "none" });
  }

  ST.create({ trigger: stage, start: "top 72%", once: true, onEnter: () => { loadVideo(); run(); } });
  againBtn.addEventListener("click", () => { sfx("click"); run(); });

  // ---------------------------------------------------------------- 4/5. passos e CTA
  gsap.from(".step", { y: 50, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.12,
    scrollTrigger: { trigger: ".steps", start: "top 85%", once: true } });
  gsap.from(".cta-in > *", { y: 30, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08,
    scrollTrigger: { trigger: ".cta", start: "top 80%", once: true } });
})();
