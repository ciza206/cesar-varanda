/* Nova Esperança: movimento da página (GSAP + ScrollTrigger), mockups, contagem decrescente e protótipo. */
(function () {
  "use strict";
  const html = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobileMQ = matchMedia("(max-width: 860px)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const N = window.NESP;

  /* ---------- ecrãs dos mockups + protótipo ---------- */
  const scrs = Array.from(document.querySelectorAll(".scr"));
  if (N) scrs.forEach((s, i) => { s.innerHTML = N.mock(i); });
  const appRoot = document.getElementById("app");
  const app = N && appRoot ? N.mountApp(appRoot) : null;

  /* ---------- desafios do protótipo ---------- */
  const quest = (k) => { const li = document.querySelector(`.quest [data-q="${k}"]`); if (li) li.classList.add("ok"); };
  if (app) Object.keys(app.done()).forEach(quest);
  document.addEventListener("nesp:done", (e) => quest(e.detail));
  document.addEventListener("nesp:reset", () => document.querySelectorAll(".quest li").forEach((li) => li.classList.remove("ok")));
  const rb = document.querySelector("[data-reset]");
  if (rb && app) rb.addEventListener("click", () => app.reset());

  /* ---------- contagem decrescente (um só relógio para tudo) ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const liveCd = document.querySelector("[data-cd-next]");
  function tick() {
    const now = Date.now();
    document.querySelectorAll("[data-cd]").forEach((el) => {
      let s = Math.max(0, Math.floor((+el.dataset.cd - now) / 1000));
      const v = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
      const bs = el.querySelectorAll("b");
      v.forEach((x, i) => { const t = pad(x); if (bs[i] && bs[i].textContent !== t) bs[i].textContent = t; });
    });
    if (liveCd && N) {
      const s = Math.max(0, Math.floor((N.nextService().at - now) / 1000));
      const v = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
      if (!liveCd.firstChild) liveCd.innerHTML = ["d", "h", "m", "s"].map((u) => `<span><b>00</b><small>${u}</small></span>`).join("");
      liveCd.querySelectorAll("b").forEach((b, i) => { const t = pad(v[i]); if (b.textContent !== t) b.textContent = t; });
    }
  }
  tick(); setInterval(tick, 1000);

  /* ---------- tamanho do telemóvel no palco ---------- */
  const stage = document.querySelector(".stage");
  let lastW = 0;
  function fitPhone() {
    if (!stage) return;
    const m = mobileMQ.matches;
    const vh = window.innerHeight, vw = window.innerWidth;
    const availH = m ? vh - 64 - 200 : vh * 0.84;
    const availW = m ? vw - 70 : stage.clientWidth - 60;
    const ps = Math.max(0.5, Math.min(1.08, availH / 630, availW / 306));
    stage.style.setProperty("--ps", ps.toFixed(3));
  }
  fitPhone();

  /* ---------- legenda no telemóvel (o texto do passo ativo aparece por baixo do ecrã) ---------- */
  const steps = Array.from(document.querySelectorAll(".step"));
  const dots = Array.from(document.querySelectorAll(".dots i"));
  let cap = null;
  if (stage) { cap = document.createElement("div"); cap.className = "cap"; cap.setAttribute("aria-hidden", "true"); stage.appendChild(cap); }
  let cur = -1;
  function setStep(i) {
    if (i === cur || i < 0) return;
    cur = i;
    scrs.forEach((s, k) => s.classList.toggle("on", k === i));
    steps.forEach((s, k) => s.classList.toggle("on", k === i));
    dots.forEach((d, k) => d.classList.toggle("on", k === i));
    if (cap) cap.innerHTML = `<div class="cap-in">${steps[i].innerHTML}</div>`;
    try { window.SFX && document.body.dataset.ready && SFX.play("tick"); } catch { /* ok */ }
  }
  setStep(0);
  setTimeout(() => { document.body.dataset.ready = "1"; }, 1500);

  /* ---------- cruz alternativa (sem WebGL): gira com a rolagem ---------- */
  const fb = document.querySelector(".fb-cross");
  const progress = document.querySelector(".progress i");
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const p = Math.min(1, Math.max(0, scrollY / max));
      if (progress) progress.style.transform = `scaleX(${p.toFixed(4)})`;
      if (fb && !html.classList.contains("gl-on")) fb.style.setProperty("--rot", (Math.sin(p * Math.PI * 4) * 60).toFixed(1) + "deg");
    });
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- GSAP ---------- */
  const G = window.gsap, ST = window.ScrollTrigger;
  if (!G || !ST) { steps.forEach((s, i) => s.addEventListener("click", () => setStep(i))); return; }
  G.registerPlugin(ST);
  ST.config({ ignoreMobileResize: true });

  // Lenis só no computador
  if (fine && !reduce && window.Lenis) {
    try {
      const lenis = new Lenis({ duration: 1.15, smoothWheel: true, syncTouch: false });
      lenis.on("scroll", ST.update);
      G.ticker.add((t) => lenis.raf(t * 1000));
      G.ticker.lagSmoothing(0);
      window.__lenis = lenis;
    } catch { /* segue sem Lenis */ }
  }

  // passos: qual ecrã está ativo
  const mm = G.matchMedia();
  mm.add({ m: "(max-width: 860px)", d: "(min-width: 861px)" }, (ctx) => {
    const m = ctx.conditions.m;
    const line = m ? 0.7 : 0.55, box = document.querySelector(".steps");
    const pick = () => {
      const y = innerHeight * line;
      let k = 0;
      steps.forEach((s, i) => { if (s.getBoundingClientRect().top <= y) k = i; });
      setStep(k);
    };
    if (box) ST.create({ trigger: box, start: `top ${line * 100}%`, end: `bottom ${line * 100}%`, onUpdate: pick, onToggle: pick, onRefresh: pick });
  });

  if (reduce) return;

  // hero: entrada
  G.from(".hero .ln > span", { yPercent: 115, duration: 1.4, ease: "expo.out", stagger: 0.12, delay: 0.55 });
  G.from(".hero-top, .cue", { opacity: 0, y: 14, duration: 1, delay: 1.1, stagger: 0.1 });
  // hero: ao rolar, o título afasta-se (parallax)
  G.to(".hero-t .l1", { xPercent: -8, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  G.to(".hero-t .l2", { xPercent: 6, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  G.to(".hero-foot, .hero-top", { opacity: 0, y: -30, ease: "none", scrollTrigger: { trigger: ".hero", start: "20% top", end: "70% top", scrub: true } });

  // títulos revelados por linhas
  G.utils.toArray("[data-lines]").forEach((el) => {
    G.from(el.querySelectorAll(".ln > span"), { yPercent: 115, rotate: 2.5, duration: 1.25, ease: "expo.out", stagger: 0.09,
      scrollTrigger: { trigger: el, start: "top 86%", once: true } });
  });
  G.utils.toArray("[data-fade], .verse-sec cite, .kicker").forEach((el) => {
    if (el.closest(".hero")) return;
    G.from(el, { opacity: 0, y: 26, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
  });

  // faixa que corre com a rolagem
  G.fromTo(".band-row", { xPercent: 0 }, { xPercent: -38, ease: "none", scrollTrigger: { trigger: ".band", start: "top bottom", end: "bottom top", scrub: 0.6 } });

  // telemóvel do palco: entra com leve rotação (só computador)
  mm.add("(min-width: 861px)", () => {
    G.from(".stage .phone-fit", { y: 120, rotate: 6, opacity: 0, ease: "power2.out", scrollTrigger: { trigger: ".feats-body", start: "top 95%", end: "top 35%", scrub: 0.8 } });
    G.from(".try-phone .phone", { y: 90, rotate: -5, ease: "power2.out", scrollTrigger: { trigger: ".try", start: "top 90%", end: "top 25%", scrub: 0.8 } });
  });

  addEventListener("resize", () => {
    const w = innerWidth;
    fitPhone();
    if (w !== lastW) { lastW = w; }
  }, { passive: true });
  lastW = innerWidth;
  addEventListener("load", () => ST.refresh());
})();
