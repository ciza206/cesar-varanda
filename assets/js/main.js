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

  // ---------- conteúdo: uma cena por habilidade ----------
  const PREVIEW = {
    "art-video": `<div class="pv-video"><div class="shot"></div><div class="tl"><div><b style="flex:2"></b><b style="flex:3"></b><b style="flex:1.5"></b><b style="flex:2.5"></b></div><div><b style="flex:1"></b><b style="flex:4"></b><b style="flex:2"></b></div><div><b style="flex:6"></b><b style="flex:2"></b></div></div><i class="head"></i></div>`,
    "art-home": `<div class="pv-home"><div class="before"><i><span class="lbl">ANTES</span></i><i></i><i></i></div><div class="after"><span class="lbl">DEPOIS</span></div></div>`,
    "art-web": `<div class="pv-web"><div class="page">${'<div class="blk">Café Varanda</div><div class="blk">Alfama</div><div class="blk">Terraço · Lisboa</div>'.repeat(2)}</div></div>`,
    "art-app": `<div class="pv-app"><div class="phone"><b></b><i></i><i></i><i></i><i></i><u></u></div></div>`,
    "art-ai": `<div class="pv-ai"><div class="desk" style="left:8%;top:16%"><span>PESQUISA</span></div><div class="desk" style="left:40%;top:16%"><span>VÍDEO</span></div><div class="desk" style="left:72%;top:16%;width:20%"><span>VENDAS</span></div><div class="desk" style="left:24%;top:56%"><span>SITES</span></div><div class="desk" style="left:58%;top:56%"><span>FAZ-TUDO</span></div><i class="bot" style="left:20%;top:40%"></i><i class="bot" style="left:52%;top:42%"></i><i class="bot" style="left:70%;top:78%"></i><span class="status">● 3 agentes a trabalhar · modo demonstração</span></div>`,
    "art-3d": `<div class="pv-3d"><div class="tower"><i class="face"></i><i class="face"></i><i class="face"></i><i class="face"></i></div><span class="tag">7.º andar · disponível</span></div>`,
    "art-sell": `<div class="pv-sell"><div class="step"><em>01</em>Ouvir</div><div class="step"><em>02</em>Entender a necessidade</div><div class="step"><em>03</em>Propor valor</div><div class="step"><em>04</em>Fechar</div></div>`,
  };
  const DOMAIN = { "art-video": "showreel · césar varanda", "art-home": "antes → depois", "art-web": "cafevaranda.pt (demo)", "art-app": "app da igreja (demo)", "art-ai": "escritório de agentes (demo)", "art-3d": "miradouro residences (demo)", "art-sell": "comunicação · negociação · fecho" };
  // ---------- vitrine (bento): os 7 trabalhos de uma vez, com imagens reais ----------
  const ICON = { "art-video": "🎬", "art-home": "🏠", "art-web": "🌐", "art-app": "📱", "art-ai": "🤖", "art-3d": "🏢", "art-sell": "🤝" };
  const SHOT = { "art-web": "assets/work/cafe.webp", "art-3d": "assets/work/tour.webp", "art-ai": "assets/work/hub.webp", "art-sell": "assets/work/vendas.webp", "art-app": "assets/work/app.webp", "art-home": "assets/work/imobiliaria.webp" };
  const ORDER = ["art-3d", "art-web", "art-video", "art-app", "art-ai", "art-home", "art-sell"]; // o mais impressionante primeiro
  const LABEL = { "art-video": "Vídeo", "art-home": "Imobiliário", "art-web": "Sites", "art-app": "Apps", "art-ai": "IA", "art-3d": "3D", "art-sell": "Vendas" };
  const bento = document.querySelector(".bento");
  const chipsBox = document.querySelector(".menu-chips");
  ORDER.forEach((art, k) => {
    const s = SKILLS.find((x) => x.art === art);
    if (chipsBox) {
      const c = document.createElement("a");
      const skillOnly = art === "art-sell"; // vendas: é uma habilidade, sem página de demonstração
      c.className = "mchip" + (skillOnly ? " skill" : ""); c.href = skillOnly ? "#cartao-vendas" : s.href; c.style.setProperty("--c", s.a); if (!skillOnly) c.dataset.sfx = "enter";
      c.innerHTML = `<span>${ICON[art]}</span>${LABEL[art]}`;
      chipsBox.appendChild(c);
    }
    if (!bento) return;
    const skillOnly = art === "art-sell";
    const t = document.createElement(skillOnly ? "div" : "a");
    t.className = `tile t${k + 1}` + (skillOnly ? " skill" : "");
    if (skillOnly) t.id = "cartao-vendas"; else { t.href = s.href; t.dataset.sfx = "enter"; }
    t.style.setProperty("--a", s.a); t.style.setProperty("--b", s.b);
    const media = art === "art-video"
      ? `<video class="tm" muted loop playsinline preload="none" poster="video/showreel-poster.webp" data-src="video/showreel.mp4"></video>`
      : skillOnly ? `<div class="tm pv">${PREVIEW[art]}</div>`
      : SHOT[art] ? `<img class="tm" src="${SHOT[art]}" alt="" loading="lazy" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'tm pv',innerHTML:this.dataset.pv}))" data-pv='${PREVIEW[art].replace(/'/g, "&#39;")}'>`
      : `<div class="tm pv">${PREVIEW[art]}</div>`;
    t.innerHTML = `<div class="tm-wrap">${media}</div><span class="t-shade"></span>
      <span class="t-top"><span class="t-n"></span><span class="t-tag">${ICON[art]} ${s.tag}</span></span>
      <span class="t-bot"><b class="t-t">${s.t} <span class="serif">${s.t2}</span></b><span class="t-d">${s.d}</span>${skillOnly ? `<span class="t-go skill-k">Habilidade · Inteligência emocional</span>` : `<span class="t-go">Ver demonstração <i>${ARROW}</i></span>`}</span>`;
    bento.appendChild(t);
  });
  // o vídeo do showreel só carrega quando o cartão aparece
  document.querySelectorAll(".tile video[data-src]").forEach((v) => new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; v.src = v.dataset.src; v.play().catch(() => {}); o.disconnect(); }, { rootMargin: "200px" }).observe(v));

  // ---------- aviso rápido e copiar e-mail ----------
  const toastEl = document.querySelector(".toast");
  let toastT;
  const toast = (msg) => { if (!toastEl) return; toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), 2200); };
  document.querySelectorAll(".copy-mail").forEach((b) => b.addEventListener("click", async () => {
    const mail = b.dataset.mail;
    try { await navigator.clipboard.writeText(mail); toast("E-mail copiado ✓"); } catch { location.href = "mailto:" + mail; }
  }));

  // ---------- transição de entrada: a janela cresce até encher o ecrã ----------
  function go(href, fromEl) {
    const sk = SKILLS.find((k) => k.href === href) || SKILLS[0];
    try { sessionStorage.setItem("cv-enter", JSON.stringify({ a: sk.a, b: sk.b, dark: !!sk.dark, t: sk.t, t2: sk.t2, n: sk.n })); } catch { /* ok */ }
    if (!window.gsap || reduce) { location.href = href; return; }
    const r = (fromEl || document.body).getBoundingClientRect();
    const layer = document.createElement("div");
    layer.className = "zoom-layer" + (sk.dark ? " dark" : "");
    layer.style.background = `radial-gradient(120% 90% at 80% 10%, ${sk.b}, transparent 60%), linear-gradient(140deg, ${sk.a}, ${sk.b})`;
    layer.innerHTML = `<div class="zl-txt"><span class="zl-k">A entrar · ${sk.n} / 07</span><span class="zl-t">${sk.t} <span class="serif">${sk.t2}</span></span></div>`;
    Object.assign(layer.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", borderRadius: "22px" });
    document.body.appendChild(layer);
    lenis?.stop();
    gsap.timeline({ onComplete: () => { location.href = href; } })
      .to(layer, { left: 0, top: 0, width: innerWidth, height: innerHeight, borderRadius: 0, duration: .95, ease: "expo.inOut" })
      .fromTo(layer.querySelector(".zl-txt"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .5, ease: "power3.out" }, "-=.35")
      .to({}, { duration: .25 });
  }
  // voltar do histórico: tira a camada que tinha ficado
  addEventListener("pageshow", (e) => { if (e.persisted) { document.querySelectorAll(".zoom-layer").forEach((x) => x.remove()); lenis?.start(); } });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a.tile, .mchip:not(.skill)");
    if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    go(a.getAttribute("href"), a);
  });

  if (!hasGsap) { document.body.classList.remove("is-loading"); document.querySelector(".loader")?.remove(); return; }
  gsap.registerPlugin(ScrollTrigger);
  // telemóvel: a barra de endereço a aparecer/desaparecer não deve recalcular tudo (era a causa dos "saltos")
  ScrollTrigger.config({ ignoreMobileResize: true });
  const lite = !fine || innerWidth < 860; // modo leve: telemóvel e tablet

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
      .add(() => { loader.remove(); window.SFX?.play("chime"); });
  });

  // ---------- nome vivo: letras que respiram e reagem ao rato/dedo ----------
  const nameWords = document.querySelectorAll(".ht-word");
  const letters = [];
  nameWords.forEach((w, wi) => {
    const txt = w.textContent; w.textContent = "";
    [...txt].forEach((ch) => { const sp = document.createElement("span"); sp.className = "ch"; sp.textContent = ch; sp.style.setProperty("--i", letters.length); w.appendChild(sp); letters.push({ el: sp, wi, i: letters.length, prox: 0 }); });
  });
  if (!reduce && !lite) {
    const ptr = { x: -9999, y: -9999 };
    const hero = document.querySelector(".hero-panel");
    hero.addEventListener("pointermove", (e) => { ptr.x = e.clientX; ptr.y = e.clientY; });
    hero.addEventListener("pointerleave", () => { ptr.x = ptr.y = -9999; });
    let boxes = [], lastMeasure = 0;
    gsap.ticker.add((t) => {
      if (scrollY > innerHeight) return; // fora do ecrã: não gasta
      const now = performance.now();
      if (now - lastMeasure > 500) { boxes = letters.map((l) => l.el.getBoundingClientRect()); lastMeasure = now; }
      letters.forEach((l, k) => {
        const b = boxes[k]; if (!b) return;
        const d = Math.hypot(ptr.x - (b.left + b.width / 2), ptr.y - (b.top + b.height / 2));
        const target = Math.max(0, 1 - d / 260);
        l.prox += (target - l.prox) * 0.12;
        if (l.wi === 0) {
          const wave = Math.sin(t * 1.6 + k * 0.8);
          const wdth = 112 + wave * 9 + l.prox * 12;
          const wght = 780 + wave * 70 + l.prox * 120;
          l.el.style.fontVariationSettings = `"wdth" ${wdth.toFixed(1)}, "wght" ${wght.toFixed(0)}`;
          l.el.style.transform = `translateY(${(-l.prox * 10).toFixed(2)}%)`;
        } else {
          const fl = Math.sin(t * 1.1 + k * 0.65) * 3.2;
          l.el.style.transform = `translateY(${(fl - l.prox * 12).toFixed(2)}%) rotate(${(Math.sin(t * 0.9 + k) * 1.2 - l.prox * 4).toFixed(2)}deg)`;
        }
      });
    });
  }

  // ---------- hero: parallax ao sair ----------
  gsap.to(".hero-photo", { yPercent: 12, ease: "none", scrollTrigger: { trigger: ".hero-panel", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero-copy", { yPercent: -18, opacity: .2, ease: "none", scrollTrigger: { trigger: ".hero-panel", start: "center center", end: "bottom top", scrub: true } });
  gsap.from(".hero-steps li", { y: 30, opacity: 0, stagger: .1, duration: .9, ease: "power3.out", scrollTrigger: { trigger: ".hero-steps", start: "top 92%" } });

  // ---------- faixa que acelera com a rolagem ----------
  const track = document.querySelector(".mq-track");
  if (track && !reduce) {
    const loop = gsap.to(track, { xPercent: -50, duration: 28, ease: "none", repeat: -1 });
    let dir = 1;
    if (!lite) ScrollTrigger.create({
      onUpdate: (self) => {
        const v = self.getVelocity();
        if (v) dir = v > 0 ? 1 : -1;
        gsap.to(loop, { timeScale: dir * (1 + Math.min(Math.abs(v) / 600, 5)), duration: .3, overwrite: true });
        gsap.to(track, { skewX: gsap.utils.clamp(-8, 8, -v / 300), duration: .4, overwrite: "auto" });
      },
    });
    if (!lite) ScrollTrigger.addEventListener("scrollEnd", () => { gsap.to(loop, { timeScale: dir, duration: 1 }); gsap.to(track, { skewX: 0, duration: .8 }); });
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

  // ---------- vitrine: cartões entram em cascata ----------
  gsap.from(".tile", { y: 70, opacity: 0, duration: 1.1, stagger: .08, ease: "expo.out", scrollTrigger: { trigger: ".bento", start: "top 85%" } });
  gsap.from(".mchip", { y: 16, opacity: 0, duration: .7, stagger: .05, ease: "power3.out", delay: reduce ? 0 : 3.2 });
  // reflexo que segue o rato nos cartões (computador)
  if (fine) document.querySelectorAll(".tile").forEach((t) => t.addEventListener("pointermove", (e) => { const r = t.getBoundingClientRect(); t.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%"); t.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%"); }));

  // ---------- cenas: a seguinte sobe por cima, a anterior afunda e escurece ----------
  const scenes = gsap.utils.toArray(".scene");
  const liveIO = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("live", e.isIntersecting)), { threshold: 0.15 });
  scenes.forEach((sc) => liveIO.observe(sc));
  gsap.set(".scene-card", { transformPerspective: 1400 });
  scenes.forEach((sc, i) => {
    const card = sc.querySelector(".scene-card");
    // título e texto entram quando a cena chega
    const words = splitWords(sc.querySelector(".sc-title"));
    gsap.from(words, { yPercent: 115, duration: 1.1, stagger: .05, ease: "expo.out", scrollTrigger: { trigger: sc, start: "top 60%" } });
    gsap.from(sc.querySelectorAll(".sc-desc, .sc-enter, .sc-top"), { y: 24, opacity: 0, duration: .9, stagger: .08, ease: "power3.out", scrollTrigger: { trigger: sc, start: "top 55%" } });
    gsap.from(sc.querySelector(".sc-win"), { y: 80, rotateX: 18, opacity: 0, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: sc, start: "top 65%" } });
    gsap.from(sc.querySelector(".sc-num"), { xPercent: -30, opacity: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: sc, start: "top 60%" } });
    ScrollTrigger.create({ trigger: sc, start: "top 70%", onEnter: () => window.SFX?.play("whoosh"), onEnterBack: () => window.SFX?.play("whoosh") });
    if (i === scenes.length - 1 || reduce) return;
    // enquanto a próxima sobe, esta encolhe, inclina e escurece
    if (!lite) gsap.to(card, { scale: .9, rotateX: 4, yPercent: -2, ease: "none", scrollTrigger: { trigger: scenes[i + 1], start: "top bottom", end: "top top", scrub: true } });
    gsap.to(sc.querySelector(".scene-shade"), { opacity: .55, ease: "none", scrollTrigger: { trigger: scenes[i + 1], start: "top bottom", end: "top top", scrub: true } });
  });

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
      const onCard = e.target.closest(".tile");
      const card = onCard;
      cur.classList.toggle("on-card", !!onCard);
      lbl.textContent = onCard ? "Entrar" : "";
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
