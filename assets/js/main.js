/* César Varanda: animações do site principal (GSAP + ScrollTrigger + Lenis). */
(function () {
  const SKILLS = [
    { n: "01", tag: "Vídeo", t: "Editor de vídeo", t2: "& videomaker", d: "Edição, ritmo e cor: vídeos que prendem nos primeiros segundos.", href: "video/", art: "art-video", a: "#ff6a3d", b: "#ff2e63" },
    { n: "02", tag: "Imobiliário", t: "Vídeos automáticos", t2: "para imobiliárias", d: "Fotos de um imóvel transformadas num vídeo com transições, pronto para o anúncio.", href: "imobiliaria-video/", art: "art-home", a: "#ffb21e", b: "#ff5f1f" },
    { n: "03", tag: "Web", t: "Sites com", t2: "motion", d: "Sites com animação de scroll ao nível de estúdio. Demonstração: Café Varanda, em Alfama.", href: "cafe-varanda/", art: "art-web", a: "#ff3d8b", b: "#8b3dff" },
    { n: "04", tag: "Apps", t: "Aplicações", t2: "à medida", d: "Protótipo clicável: app de igreja com cultos, presença, pedidos de oração e ministérios.", href: "app-igreja/", art: "art-app", a: "#2f6bff", b: "#22d3ee" },
    { n: "05", tag: "IA", t: "Escritórios de", t2: "agentes de IA", d: "Uma equipa de agentes de IA num escritório virtual. Demonstração segura: só para ver.", href: "hub-agentes/", art: "art-ai", a: "#3dff9a", b: "#00b894", dark: true },
    { n: "06", tag: "3D", t: "Tour virtual", t2: "imobiliário", d: "Escolher o andar e a fração, ver a disponibilidade e passear lá dentro.", href: "tour-3d/", art: "art-3d", a: "#9b5cff", b: "#ec4899" },
    { n: "07", tag: "Vendas", t: "Vendedor", t2: "com empatia", d: "Comunicação, negociação e fecho, com inteligência emocional.", href: "vendas/", art: "art-sell", a: "#ffe03d", b: "#ff8a1f", dark: true },
  ];
  const ARROW = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGsap = !!window.gsap;
  if (!hasGsap) document.documentElement.classList.add("no-js");

  // ---------- conteúdo: carrossel e índice ----------
  const cfTrack = document.querySelector(".cf-track");
  const index = document.querySelector(".skill-index");
  const dotsBox = document.querySelector(".cf-dots");
  SKILLS.forEach((s, i) => {
    if (cfTrack) {
      const card = document.createElement("div");
      card.className = "cf-card" + (s.dark ? " dark" : "");
      card.style.setProperty("--a", s.a); card.style.setProperty("--b", s.b);
      card.innerHTML = `<a href="${s.href}" draggable="false" tabindex="-1" aria-hidden="true">
        <span class="art ${s.art}"></span><span class="num">${s.n}</span><span class="holo"></span>
        <span class="top"><span>${s.n} / 07</span><span>${s.tag}</span></span>
        <span class="bot"><h3>${s.t} <span class="serif">${s.t2}</span></h3></span></a>`;
      cfTrack.appendChild(card);
    }
    if (dotsBox) {
      const d = document.createElement("button");
      d.type = "button"; d.className = "cf-dot"; d.setAttribute("role", "tab"); d.setAttribute("aria-label", `${s.n}: ${s.t} ${s.t2}`);
      d.innerHTML = "<i></i>"; dotsBox.appendChild(d);
    }
    if (index) {
      const li = document.createElement("li");
      li.style.setProperty("--c", s.a);
      li.innerHTML = `<a href="${s.href}"><span class="si-n">${s.n}</span><span class="si-t">${s.t} ${s.t2}<small>${s.d}</small></span><span class="si-arr">${ARROW}</span></a>`;
      index.appendChild(li);
    }
  });

  // ---------- aviso rápido e copiar e-mail ----------
  const toastEl = document.querySelector(".toast");
  let toastT;
  const toast = (msg) => { if (!toastEl) return; toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), 2200); };
  document.querySelectorAll(".copy-mail").forEach((b) => b.addEventListener("click", async () => {
    const mail = b.dataset.mail;
    try { await navigator.clipboard.writeText(mail); toast("E-mail copiado ✓"); } catch { location.href = "mailto:" + mail; }
  }));

  // ---------- transição de página para as demonstrações ----------
  const veil = document.createElement("div");
  veil.className = "veil";
  veil.innerHTML = '<span class="mono">A abrir demonstração</span>';
  Object.assign(veil.style, { position: "fixed", inset: "0", zIndex: "98", background: "#ff6a3d", color: "#0a0a0b", display: "grid", placeItems: "center", transform: "translateY(100%)", pointerEvents: "none" });
  document.body.appendChild(veil);
  function go(href) {
    if (!hasGsap || reduce) { location.href = href; return; }
    gsap.to(veil, { y: 0, duration: .7, ease: "expo.inOut", onComplete: () => { location.href = href; } });
  }
  addEventListener("pageshow", () => { if (hasGsap) gsap.set(veil, { y: "100%" }); });
  document.querySelectorAll(".skill-index a").forEach((a) => a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(a.getAttribute("href")); }));

  if (!hasGsap) { document.body.classList.remove("is-loading"); document.querySelector(".loader")?.remove(); return; }
  gsap.registerPlugin(ScrollTrigger);

  // ---------- rolagem suave ----------
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true, syncTouch: false });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href"); const el = document.querySelector(id);
    if (!el) return; e.preventDefault();
    if (lenis) lenis.scrollTo(el, { offset: id === "#topo" ? 0 : -20, duration: 1.4 }); else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }));

  // ---------- dividir títulos em palavras ----------
  function splitWords(el) {
    const walk = (node) => {
      [...node.childNodes].forEach((ch) => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement("span"); w.className = "w";
            const i = document.createElement("span"); i.textContent = part; w.appendChild(i); frag.appendChild(w);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1 && !ch.classList.contains("w")) walk(ch);
      });
    };
    walk(el);
    return el.querySelectorAll(".w > span");
  }

  // ---------- abertura ----------
  const loader = document.querySelector(".loader");
  const num = document.querySelector(".lc-num");
  const bar = document.querySelector(".loader-bar i");
  const heroWords = document.querySelectorAll(".ht-word");
  const heroReveal = document.querySelectorAll(".hero [data-reveal]");
  const photo = document.querySelector(".hero-photo");
  gsap.set(heroWords, { yPercent: 110 });
  gsap.set(heroReveal, { y: 24, opacity: 0 });
  gsap.set(photo, { clipPath: "inset(100% 0% 0% 0%)", scale: 1.08, transformOrigin: "50% 100%" });
  gsap.set(".hero-meta", { opacity: 0 });
  gsap.set(".loader-name > span", { yPercent: 0 });

  const ready = Promise.all([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => { const img = document.querySelector(".hero-photo img"); if (!img || img.complete) r(); else { img.onload = img.onerror = r; } }),
    new Promise((r) => setTimeout(r, reduce ? 0 : 1300)),
  ]);
  const counter = { v: 0 };
  const countTw = gsap.to(counter, { v: 92, duration: reduce ? .01 : 1.6, ease: "power2.out", onUpdate: () => { num.textContent = String(Math.round(counter.v)).padStart(3, "0"); bar.style.transform = `scaleX(${counter.v / 100})`; } });
  ready.then(() => {
    countTw.kill();
    gsap.timeline()
      .to(counter, { v: 100, duration: .35, ease: "power1.out", onUpdate: () => { num.textContent = String(Math.round(counter.v)).padStart(3, "0"); bar.style.transform = `scaleX(${counter.v / 100})`; } })
      .to(".loader-name > span", { yPercent: -120, opacity: 0, duration: .6, stagger: .06, ease: "power3.in" }, "+=.1")
      .to(loader, { clipPath: "inset(0 0 100% 0)", duration: 1, ease: "expo.inOut" }, "-=.25")
      .add(() => { document.body.classList.remove("is-loading"); lenis?.start(); }, "-=.6")
      .to(heroWords, { yPercent: 0, duration: 1.25, stagger: .09, ease: "expo.out" }, "-=.55")
      .to(photo, { clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 1.5, ease: "expo.out" }, "<.05")
      .to(heroReveal, { y: 0, opacity: 1, duration: 1, stagger: .08, ease: "power3.out" }, "<.25")
      .to(".hero-meta", { opacity: 1, duration: .8 }, "<.2")
      .add(() => loader.remove());
  });

  // ---------- hero: parallax ao sair ----------
  gsap.to(".hero-photo", { yPercent: 12, ease: "none", scrollTrigger: { trigger: ".hero-panel", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero-copy", { yPercent: -18, opacity: .2, ease: "none", scrollTrigger: { trigger: ".hero-panel", start: "center center", end: "bottom top", scrub: true } });
  gsap.from(".hero-steps li", { y: 30, opacity: 0, stagger: .1, duration: .9, ease: "power3.out", scrollTrigger: { trigger: ".hero-steps", start: "top 92%" } });

  // ---------- faixa que acelera com a rolagem ----------
  const track = document.querySelector(".mq-track");
  if (track && !reduce) {
    const loop = gsap.to(track, { xPercent: -50, duration: 28, ease: "none", repeat: -1 });
    let dir = 1;
    ScrollTrigger.create({
      onUpdate: (self) => {
        const v = self.getVelocity();
        if (v) dir = v > 0 ? 1 : -1;
        gsap.to(loop, { timeScale: dir * (1 + Math.min(Math.abs(v) / 600, 5)), duration: .3, overwrite: true });
        gsap.to(track, { skewX: gsap.utils.clamp(-8, 8, -v / 300), duration: .4, overwrite: "auto" });
      },
    });
    ScrollTrigger.addEventListener("scrollEnd", () => { gsap.to(loop, { timeScale: dir, duration: 1 }); gsap.to(track, { skewX: 0, duration: .8 }); });
  }

  // ---------- títulos palavra a palavra ----------
  document.querySelectorAll("[data-split]").forEach((el) => {
    const words = splitWords(el);
    gsap.from(words, { yPercent: 115, duration: 1.1, stagger: .05, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 85%" } });
  });

  // frase do percurso: as palavras acendem com a rolagem
  document.querySelectorAll("[data-words]").forEach((el) => {
    const walk = (node) => [...node.childNodes].forEach((ch) => {
      if (ch.nodeType === 3) {
        const frag = document.createDocumentFragment();
        ch.textContent.split(/(\s+)/).forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p)); else { const s = document.createElement("span"); s.className = "wd"; s.textContent = p; frag.appendChild(s); } });
        ch.replaceWith(frag);
      } else if (ch.nodeType === 1 && !ch.classList.contains("wd")) walk(ch);
    });
    walk(el);
    gsap.to(el.querySelectorAll(".wd"), { opacity: 1, stagger: .1, ease: "none", scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 45%", scrub: true } });
  });

  // revelações simples
  gsap.utils.toArray("[data-reveal]").filter((el) => !el.closest(".hero")).forEach((el) => {
    gsap.from(el, { y: 30, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%" } });
  });

  // ---------- colunas inclinadas ----------
  const mm = gsap.matchMedia();
  [[".tc-a", -22], [".tc-b", 10], [".tc-c", -34]].forEach(([sel, end], i) => {
    gsap.fromTo(sel, { yPercent: i === 1 ? -16 : 4 }, { yPercent: end, ease: "none", scrollTrigger: { trigger: ".tilt-cols", start: "top bottom", end: "bottom top", scrub: .6 } });
  });

  // ---------- contacto ----------
  gsap.from(".ct-line > span", { yPercent: 110, duration: 1.2, stagger: .1, ease: "expo.out", scrollTrigger: { trigger: ".contact-title", start: "top 85%" } });

  // ---------- navegação: some ao descer, volta ao subir ----------
  const nav = document.querySelector(".nav");
  ScrollTrigger.create({ start: 80, end: "max", onUpdate: (self) => { nav.classList.toggle("scrolled", self.scroll() > 80); nav.classList.toggle("hide", self.direction === 1 && self.scroll() > 600); } });

  // ---------- carrossel das habilidades (coverflow) ----------
  const scene = document.querySelector(".cf-scene");
  const cf = document.querySelector(".cf");
  const cards = [...document.querySelectorAll(".cf-card")];
  if (scene && cf && cards.length) {
    const N = cards.length;
    const titleEl = scene.querySelector(".cf-title"), descEl = scene.querySelector(".cf-desc");
    const nEl = scene.querySelector(".cf-n"), tagEl = scene.querySelector(".cf-tag");
    const openBtn = scene.querySelector(".cf-open"), bigNum = scene.querySelector(".cf-bignum");
    const dots = [...scene.querySelectorAll(".cf-dot")];
    const AUTOPLAY = 4.2;
    let pos = 0;          // posição contínua (fração = arrastando)
    let active = -1;
    const st = { drag: false, x0: 0, p0: 0, moved: 0 };
    const wrapIdx = (i) => ((i % N) + N) % N;
    const rel = (i) => { let d = i - pos; d = ((d % N) + N) % N; if (d > N / 2) d -= N; return d; }; // -N/2..N/2

    function layout() {
      const narrow = innerWidth < 760;
      const gap = narrow ? .62 : .78; // distância entre cartões em "larguras de cartão"
      cards.forEach((c, i) => {
        const d = rel(i), ad = Math.abs(d);
        const w = c.offsetWidth;
        const x = d * w * gap * (1 - Math.min(ad, 3) * .06);
        const rot = gsap.utils.clamp(-55, 55, -d * 38);
        const z = -ad * (narrow ? 160 : 220);
        const sc = 1 - Math.min(ad, 3) * .08;
        c.style.transform = `translate3d(${x}px,0,${z}px) rotateY(${rot}deg) scale(${sc})`;
        c.style.opacity = String(ad > 2.6 ? 0 : 1 - Math.max(0, ad - 1) * .45);
        c.style.zIndex = String(100 - Math.round(ad * 10));
        c.style.filter = ad < .5 ? "none" : `brightness(${1 - Math.min(ad, 2) * .28}) saturate(${1 - Math.min(ad, 2) * .15})`;
        c.querySelector(".holo").style.setProperty("--hp", `${30 + d * 40}%`);
        c.style.pointerEvents = ad > 2.6 ? "none" : "auto";
      });
    }

    // texto do cartão ativo entra palavra a palavra
    function setInfo(i) {
      const s = SKILLS[i];
      scene.style.setProperty("--c1", s.a); scene.style.setProperty("--c2", s.b);
      nEl.textContent = s.n; tagEl.textContent = s.tag; bigNum.textContent = s.n;
      titleEl.innerHTML = `${s.t} <span class="serif">${s.t2}</span>`;
      descEl.textContent = s.d;
      openBtn.setAttribute("href", s.href);
      openBtn.style.color = s.dark ? "#0a0a0b" : "#0a0a0b";
      dots.forEach((d, k) => { d.setAttribute("aria-selected", String(k === i)); d.classList.toggle("done", k < i); gsap.set(d.querySelector("i"), { scaleX: k < i ? 1 : 0 }); });
      if (!reduce) {
        const words = splitWords(titleEl);
        gsap.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: .9, stagger: .05, ease: "expo.out" });
        gsap.fromTo(descEl, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .7, delay: .15, ease: "power3.out" });
        gsap.fromTo(bigNum, { yPercent: 12, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, ease: "expo.out" });
      }
    }

    // passa sozinho; a barrinha do ponto ativo enche
    let auto = null, inView = false, paused = false, posTw = null;
    function startAuto() {
      auto?.kill();
      if (reduce || !inView || paused) return;
      const bar = dots[active]?.querySelector("i");
      auto = gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: AUTOPLAY, ease: "none", onComplete: () => goTo(active + 1) });
    }
    function goTo(i, instant) {
      const target = Math.round(pos + rel(wrapIdx(i))); // caminho mais curto até ao cartão
      const idx = wrapIdx(i);
      if (idx !== active) { active = idx; setInfo(idx); }
      posTw?.kill();
      const o = { v: pos };
      posTw = gsap.to(o, { v: target, duration: instant || reduce ? 0 : 1.1, ease: "expo.out", onUpdate: () => { pos = o.v; layout(); } });
      startAuto();
    }

    scene.querySelector(".cf-next").addEventListener("click", () => goTo(active + 1));
    scene.querySelector(".cf-prev").addEventListener("click", () => goTo(active - 1));
    dots.forEach((d, k) => d.addEventListener("click", () => goTo(k)));
    openBtn.addEventListener("click", (e) => { e.preventDefault(); go(openBtn.getAttribute("href")); });
    cf.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") goTo(active + 1); if (e.key === "ArrowLeft") goTo(active - 1); });
    cf.tabIndex = 0;

    // arrastar / deslizar com o dedo
    cf.addEventListener("pointerdown", (e) => { st.drag = true; st.x0 = e.clientX; st.p0 = pos; st.moved = 0; cf.classList.add("dragging"); auto?.pause(); posTw?.kill(); });
    addEventListener("pointermove", (e) => {
      if (!st.drag) return;
      const dx = e.clientX - st.x0; st.moved = Math.max(st.moved, Math.abs(dx));
      pos = st.p0 - dx / (cards[0].offsetWidth * .8); layout();
      const near = wrapIdx(Math.round(pos)); if (near !== active) { active = near; setInfo(near); }
    });
    addEventListener("pointerup", () => {
      if (!st.drag) return; st.drag = false; cf.classList.remove("dragging");
      const dx = pos - st.p0; // um "empurrão" curto também passa de cartão
      const goal = Math.abs(dx) > .15 && Math.abs(dx) < .5 ? Math.round(st.p0) + Math.sign(dx) : Math.round(pos);
      goTo(goal);
    });
    // toque num cartão: o do meio abre, os do lado vêm para o meio
    cf.addEventListener("click", (e) => {
      const card = e.target.closest(".cf-card"); e.preventDefault();
      if (!card || st.moved > 8) return;
      const i = cards.indexOf(card);
      if (i === active) go(SKILLS[i].href); else goTo(i);
    }, true);
    cards.forEach((c) => c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
      c.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
    }));
    scene.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { paused = true; auto?.pause(); } });
    scene.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { paused = false; auto ? auto.resume() : startAuto(); } });
    ScrollTrigger.create({ trigger: scene, start: "top 70%", end: "bottom 20%", onToggle: (self) => { inView = self.isActive; if (inView) { auto ? auto.resume() : startAuto(); } else auto?.pause(); } });
    addEventListener("resize", layout);
    goTo(0, true);
    // entrada: os cartões abrem em leque
    if (!reduce) gsap.from(cards, { opacity: 0, y: 120, rotateZ: (i) => (i - 3) * 4, duration: 1.3, stagger: .06, ease: "expo.out", scrollTrigger: { trigger: cf, start: "top 85%" } });
  }

  // ---------- cursor e botões magnéticos (só computador) ----------
  if (fine && !reduce) {
    document.body.classList.add("has-cursor");
    const cur = document.querySelector(".cursor");
    const lbl = document.createElement("span"); lbl.className = "c-lbl"; lbl.textContent = "Abrir"; cur.appendChild(lbl);
    const xTo = gsap.quickTo(cur, "x", { duration: .35, ease: "power3" }), yTo = gsap.quickTo(cur, "y", { duration: .35, ease: "power3" });
    gsap.set(cur, { opacity: 0 });
    let shown = false;
    addEventListener("pointermove", (e) => { if (!shown) { shown = true; gsap.set(cur, { x: e.clientX, y: e.clientY }); gsap.to(cur, { opacity: 1, duration: .3 }); } xTo(e.clientX); yTo(e.clientY); });
    document.addEventListener("pointerleave", () => { shown = false; gsap.to(cur, { opacity: 0, duration: .2 }); });
    document.addEventListener("pointerover", (e) => {
      const onCard = e.target.closest(".cf-card");
      const card = onCard || e.target.closest(".cf");
      cur.classList.toggle("on-card", !!onCard);
      lbl.textContent = onCard ? (cards.indexOf(onCard) === active ? "Abrir" : "Ver") : "";
      cur.classList.toggle("on-link", !card && !!e.target.closest("a, button"));
    });
    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      const mx = gsap.quickTo(el, "x", { duration: .6, ease: "elastic.out(1, .45)" }), my = gsap.quickTo(el, "y", { duration: .6, ease: "elastic.out(1, .45)" });
      el.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * .28); my((e.clientY - r.top - r.height / 2) * .38); });
      el.addEventListener("pointerleave", () => { mx(0); my(0); });
    });
  }

  addEventListener("load", () => ScrollTrigger.refresh());
})();
