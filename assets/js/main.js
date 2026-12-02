/* César Varanda: animações do site principal (GSAP + ScrollTrigger + Lenis). */
(function () {
  const SKILLS = [
    { n: "01", tag: "Vídeo", t: "Editor de vídeo", t2: "& videomaker", d: "Edição, ritmo e cor: vídeos que prendem nos primeiros segundos.", href: "video/", art: "art-video" },
    { n: "02", tag: "Imobiliário", t: "Vídeos automáticos", t2: "para imobiliárias", d: "Fotos de um imóvel transformadas num vídeo com transições, pronto para o anúncio.", href: "imobiliaria-video/", art: "art-home" },
    { n: "03", tag: "Web", t: "Sites com", t2: "motion", d: "Sites com animação de scroll ao nível de estúdio. Demonstração: Café Varanda, Alfama.", href: "cafe-varanda/", art: "art-web", fg: "#1b120c" },
    { n: "04", tag: "Apps", t: "Aplicações", t2: "à medida", d: "Protótipo clicável: app de igreja com cultos, presença, oração e ministérios.", href: "app-igreja/", art: "art-app" },
    { n: "05", tag: "IA", t: "Escritórios de", t2: "agentes de IA", d: "Uma equipa de agentes de IA num escritório virtual. Demonstração segura, só para ver.", href: "hub-agentes/", art: "art-ai" },
    { n: "06", tag: "3D", t: "Tour virtual", t2: "imobiliário", d: "Escolher o andar e a fração, ver a disponibilidade e passear lá dentro.", href: "tour-3d/", art: "art-3d" },
    { n: "07", tag: "Vendas", t: "Vendedor", t2: "com empatia", d: "Comunicação, negociação e fecho, com inteligência emocional.", href: "vendas/", art: "art-sell" },
  ];
  const ARROW = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGsap = !!window.gsap;
  if (!hasGsap) document.documentElement.classList.add("no-js");

  // ---------- conteúdo: anel e índice ----------
  const ring = document.querySelector(".ring");
  const index = document.querySelector(".skill-index");
  SKILLS.forEach((s) => {
    if (ring) {
      const card = document.createElement("div");
      card.className = "r-card";
      card.innerHTML = `<a href="${s.href}" style="${s.fg ? `--fg:${s.fg}` : ""}" draggable="false" tabindex="-1">
        <span class="art ${s.art}"></span><span class="num">${s.n}</span><span class="holo"></span>
        <span class="top"><span>${s.n} / 07</span><span>${s.tag}</span></span>
        <span class="bot"><h3>${s.t} <span class="serif">${s.t2}</span></h3><p>${s.d}</p><span class="go">Abrir demonstração ${ARROW}</span></span></a>`;
      ring.appendChild(card);
    }
    if (index) {
      const li = document.createElement("li");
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

  // ---------- anel 3D das habilidades ----------
  const stage = document.querySelector(".ring-stage");
  const cards = [...document.querySelectorAll(".r-card")];
  if (stage && cards.length) {
    const N = cards.length, step = 360 / N;
    let cw = 0, ch = 0, R = 0;
    function layout() {
      const w = stage.clientWidth;
      cw = Math.round(Math.min(330, Math.max(230, w * (w < 700 ? .66 : .24))));
      ch = Math.round(cw * 1.32);
      R = Math.round((cw / 2) / Math.tan(Math.PI / N) * 1.18);
      stage.style.setProperty("--cw", cw + "px"); stage.style.setProperty("--ch", ch + "px");
      stage.style.minHeight = Math.round(ch * 1.35) + "px";
      cards.forEach((c, i) => { c.style.transform = `rotateY(${i * step}deg) translateZ(${R}px)`; });
    }
    layout(); addEventListener("resize", layout);

    const st = { rot: 0, vel: 0, scrollRot: 0, drag: false, lastX: 0, moved: 0 };
    const tiltX = -7;
    function render() {
      const total = st.rot + st.scrollRot;
      ring.style.transform = `translateZ(${-R}px) rotateX(${tiltX}deg) rotateY(${total}deg)`;
      cards.forEach((c, i) => {
        let a = ((i * step + total) % 360 + 540) % 360 - 180; // -180..180, 0 = de frente
        const f = Math.max(0, 1 - Math.abs(a) / 110);
        c.style.opacity = String(.25 + .75 * f);
        c.style.filter = f > .92 ? "none" : `brightness(${.45 + .55 * f})`;
        c.style.zIndex = String(Math.round(f * 100));
        c.querySelector(".holo").style.setProperty("--hp", `${50 + a * .8}%`);
        c.firstElementChild.tabIndex = -1;
      });
    }
    // solto: a inércia acaba e o anel "encaixa" no cartão mais próximo; parado, avança sozinho a cada 3,5 s
    let idleSince = performance.now(), target = null;
    gsap.ticker.add(() => {
      const now = performance.now();
      if (st.drag) { target = null; idleSince = now; }
      else if (Math.abs(st.vel) > .08) { st.rot += st.vel; st.vel *= .93; idleSince = now; target = null; }
      else {
        st.vel = 0;
        if (st.scrollRot !== st.lastScroll) { st.lastScroll = st.scrollRot; target = null; idleSince = now; }
        if (target === null) target = Math.round((st.rot + st.scrollRot) / step) * step - st.scrollRot;
        if (!reduce && now - idleSince > 3500 && !st.hover) { target -= step; idleSince = now; }
        st.rot += (target - st.rot) * .08;
      }
      render();
    });
    stage.addEventListener("pointerenter", () => { st.hover = true; });
    stage.addEventListener("pointerleave", () => { st.hover = false; });

    // arrastar: escuta na janela (sem "capturar" o ponteiro, para o toque no cartão continuar a abrir)
    stage.addEventListener("pointerdown", (e) => { st.drag = true; st.lastX = e.clientX; st.moved = 0; st.vel = 0; stage.classList.add("dragging"); });
    addEventListener("pointermove", (e) => {
      if (!st.drag) return;
      const dx = e.clientX - st.lastX; st.lastX = e.clientX; st.moved += Math.abs(dx);
      const k = 360 / (Math.PI * R * 1.1);
      st.rot += dx * k; st.vel = dx * k;
    });
    const end = () => { st.drag = false; stage.classList.remove("dragging"); };
    addEventListener("pointerup", end); addEventListener("pointercancel", end);
    stage.addEventListener("click", (e) => {
      const a = e.target.closest(".r-card a");
      e.preventDefault();
      if (!a || st.moved > 8) return;
      go(a.getAttribute("href"));
    }, true);

    // computador: a rolagem também gira o anel (secção fixa enquanto gira)
    mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
      const t = ScrollTrigger.create({ trigger: ".skills-pin", start: "top top", end: "+=" + Math.round(innerHeight * 1.6), pin: true, scrub: true, onUpdate: (self) => { st.scrollRot = -self.progress * 360 * (N - 1) / N; } });
      return () => t.kill();
    });
    // reflexo holográfico que segue o rato
    cards.forEach((c) => c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
      c.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
    }));
    gsap.from(stage, { opacity: 0, y: 80, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: stage, start: "top 85%" } });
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
      const card = e.target.closest(".r-card, .ring-stage");
      cur.classList.toggle("on-card", !!e.target.closest(".r-card"));
      lbl.textContent = e.target.closest(".r-card") ? "Abrir" : "";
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
