/* Café Varanda: animações (GSAP + ScrollTrigger). Só transform/opacity e stroke-dashoffset em SVG pequenos. */
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sfx = (n) => { try { window.SFX?.play(n); } catch { /* ok */ } };
  const hasGsap = !!(window.gsap && window.ScrollTrigger);

  /* ---------- cabeçalho: fundo ao rolar, esconde ao descer ---------- */
  const nav = $(".nav");
  let lastY = scrollY;
  const onScrollNav = () => {
    const y = scrollY;
    nav.classList.toggle("solid", y > 40);
    nav.classList.toggle("hide", y > 500 && y > lastY + 4);
    if (y < lastY - 4 || y < 500) nav.classList.remove("hide");
    lastY = y;
  };
  addEventListener("scroll", onScrollNav, { passive: true });
  onScrollNav();

  /* ---------- horário: aberto agora? (hora de Lisboa) ---------- */
  (function hours() {
    const el = $("[data-open]"), box = $(".open-now");
    try {
      const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
      const get = (t) => parts.find((p) => p.type === t)?.value;
      const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
      const mins = +get("hour") * 60 + +get("minute");
      const weekend = day === 0 || day === 6;
      const [o, c] = weekend ? [9 * 60, 20 * 60] : [8 * 60, 19 * 60];
      const open = mins >= o && mins < c;
      box.classList.toggle("is-open", open);
      el.textContent = open ? `Aberto agora · fecha às ${c / 60}:00` : `Fechado agora · abre às ${(mins >= c ? (day === 5 || day === 6 ? 9 : 8) : o / 60)}:00`;
      $$(".hours [data-days]").forEach((d) => { if (d.dataset.days.split(",").map(Number).includes(day)) d.classList.add("today"); });
    } catch { el.textContent = "Seg–Sex 8:00–19:00 · Sáb–Dom 9:00–20:00"; }
  })();

  /* ---------- terraço: no telemóvel enquadra menos céu ---------- */
  const sceneSvg = $(".scene svg");
  const frame = () => sceneSvg.setAttribute("viewBox", innerWidth < 641 ? "0 260 1440 540" : "0 0 1440 800");
  frame(); addEventListener("resize", frame);

  /* ---------- ementa: filtro ---------- */
  const cards = $$(".card");
  let filtering = false;
  $$(".f-btn").forEach((b) => b.addEventListener("click", () => {
    if (filtering || b.getAttribute("aria-pressed") === "true") return;
    $$(".f-btn").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const f = b.dataset.f;
    const show = cards.filter((c) => f === "all" || c.dataset.cat === f);
    if (!hasGsap || reduce) { cards.forEach((c) => (c.hidden = !show.includes(c))); window.ScrollTrigger?.refresh(); return; }
    filtering = true;
    const visible = cards.filter((c) => !c.hidden);
    gsap.to(visible, { opacity: 0, y: 14, scale: .97, duration: .22, stagger: .015, ease: "power2.in", onComplete() {
      cards.forEach((c) => (c.hidden = !show.includes(c)));
      gsap.fromTo(show, { opacity: 0, y: 28, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .6, stagger: .05, ease: "expo.out", clearProps: "transform", onComplete() { filtering = false; } });
      ScrollTrigger.refresh();
    } });
  }));

  /* ---------- reserva ---------- */
  (function booking() {
    const form = $(".form"), done = $(".done"), out = $("#f-pess"), date = $("#f-data"), hora = $("#f-hora");
    const pad = (n) => String(n).padStart(2, "0");
    const t = new Date(); const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    date.min = iso(t);
    const max = new Date(t); max.setDate(max.getDate() + 60); date.max = iso(max);
    for (let m = 8 * 60; m <= 19 * 60; m += 30) { const o = document.createElement("option"); o.value = o.textContent = `${Math.floor(m / 60)}:${pad(m % 60)}`; hora.append(o); }
    let n = 2;
    $$(".stepper button").forEach((b) => b.addEventListener("click", () => {
      n = Math.min(8, Math.max(1, n + +b.dataset.step)); out.textContent = n;
      if (hasGsap && !reduce) gsap.fromTo(out, { y: +b.dataset.step * -10, opacity: 0 }, { y: 0, opacity: 1, duration: .35, ease: "back.out(3)" });
    }));
    const setErr = (input, msg) => { const f = input.closest(".field"); f.classList.toggle("bad", !!msg); f.querySelector(".err").textContent = msg || ""; };
    $$("input, select", form).forEach((i) => i.addEventListener("input", () => setErr(i, "")));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const nome = $("#f-nome"); let ok = true, first = null;
      if (nome.value.trim().length < 2) { setErr(nome, "Escreva o seu nome."); ok = false; first ??= nome; }
      if (!date.value) { setErr(date, "Escolha um dia."); ok = false; first ??= date; }
      else if (date.value < date.min) { setErr(date, "Escolha a partir de hoje."); ok = false; first ??= date; }
      if (!hora.value) { setErr(hora, "Escolha a hora."); ok = false; first ??= hora; }
      if (!ok) { first.focus(); if (hasGsap && !reduce) gsap.fromTo(form.querySelectorAll(".field.bad"), { x: -8 }, { x: 0, duration: .5, ease: "elastic.out(1.2,.3)" }); sfx("tick"); return; }
      const btn = $(".submit"); btn.classList.add("loading"); $(".s-lbl", btn).textContent = "A enviar";
      const zona = form.querySelector("input[name=zona]:checked").value;
      const d = new Date(date.value + "T12:00:00");
      const dia = d.toLocaleDateString("pt-PT", { weekday: "long", day: "numeric", month: "long" });
      setTimeout(() => {
        btn.classList.remove("loading"); $(".s-lbl", btn).textContent = "Pedir reserva";
        $(".d-sum").textContent = `${n} ${n === 1 ? "pessoa" : "pessoas"} · ${dia} · ${hora.value} · ${zona}`;
        done.hidden = false; done.focus({ preventScroll: true });
        if (hasGsap && !reduce) {
          const tl = gsap.timeline();
          tl.fromTo(done, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: .6, ease: "expo.out" })
            .to(".d-ring", { strokeDashoffset: 0, duration: .7, ease: "power2.out" }, "-=.3")
            .to(".d-check", { strokeDashoffset: 0, duration: .45, ease: "power3.out" }, "-=.25")
            .from(done.querySelectorAll("h3, .d-sum, .d-note, .d-again"), { y: 20, opacity: 0, stagger: .08, duration: .6, ease: "expo.out" }, "-=.4")
            .add(confetti, "-=.7");
        } else $$(".d-ring, .d-check").forEach((x) => (x.style.strokeDashoffset = 0));
      }, 750);
    });
    function confetti() {
      const box = $(".confetti"); box.innerHTML = "";
      const cols = ["#c0583a", "#1f4e8c", "#d9a441", "#2b1a10"];
      for (let i = 0; i < 26; i++) {
        const p = document.createElement("i"); p.style.background = cols[i % 4]; if (i % 3 === 0) p.style.borderRadius = "50%";
        box.append(p);
        const a = Math.random() * Math.PI * 2, r = 120 + Math.random() * 180;
        gsap.fromTo(p, { x: 0, y: 0, rotation: 0, opacity: 1, scale: .6 + Math.random() * .8 },
          { x: Math.cos(a) * r, y: Math.sin(a) * r * .7 + 160, rotation: Math.random() * 540, opacity: 0, duration: 1.4 + Math.random() * .6, ease: "power3.out" });
      }
    }
    $(".d-again").addEventListener("click", () => {
      const reset = () => { done.hidden = true; form.reset(); n = 2; out.textContent = n; $$(".d-ring, .d-check").forEach((x) => (x.style.strokeDashoffset = "")); $("#f-nome").focus({ preventScroll: true }); };
      if (hasGsap && !reduce) gsap.to(done, { opacity: 0, duration: .35, onComplete() { gsap.set(done, { clearProps: "opacity,transform" }); gsap.set(".d-ring, .d-check", { clearProps: "strokeDashoffset" }); reset(); } });
      else reset();
    });
  })();

  if (!hasGsap) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- scroll suave (só computador) ---------- */
  let lenis = null;
  if (window.Lenis && fine && !reduce) {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true, syncTouch: false });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  // âncoras internas
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href"); const el = id === "#topo" ? document.body : $(id);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(id === "#topo" ? 0 : el, { offset: -60, duration: 1.4 });
    else (id === "#topo" ? scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }) : el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }));
  });

  /* ---------- cursor e botões magnéticos (computador) ---------- */
  if (fine && !reduce) {
    const cur = $(".cursor"), dot = $(".c-dot"), ring = $(".c-ring"), lbl = $(".c-ring b");
    const dx = gsap.quickTo(dot, "x", { duration: .12, ease: "power3" }), dy = gsap.quickTo(dot, "y", { duration: .12, ease: "power3" });
    const rx = gsap.quickTo(ring, "x", { duration: .5, ease: "power3" }), ry = gsap.quickTo(ring, "y", { duration: .5, ease: "power3" });
    addEventListener("pointermove", (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); cur.classList.remove("hidden"); }, { passive: true });
    document.addEventListener("pointerleave", () => cur.classList.add("hidden"));
    addEventListener("pointerdown", () => cur.classList.add("is-down")); addEventListener("pointerup", () => cur.classList.remove("is-down"));
    document.addEventListener("pointerover", (e) => {
      const lab = e.target.closest("[data-cursor]");
      const hov = e.target.closest("a, button, label, input, select");
      cur.classList.toggle("is-label", !!lab); lbl.textContent = lab ? lab.dataset.cursor : "";
      cur.classList.toggle("is-hover", !lab && !!hov);
    });
    $$("[data-magnet]").forEach((el) => {
      const xTo = gsap.quickTo(el, "x", { duration: .6, ease: "elastic.out(1,.4)" }), yTo = gsap.quickTo(el, "y", { duration: .6, ease: "elastic.out(1,.4)" });
      el.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * .25); yTo((e.clientY - r.top - r.height / 2) * .35); });
      el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
    });
  }

  if (reduce) {
    gsap.set(".p-svg path, .p-svg circle, .m-streets path", { strokeDashoffset: 0 });
    return;
  }

  /* ---------- hero: entrada ---------- */
  $$("[data-split]").forEach((w) => {
    w.innerHTML = [...w.textContent].map((c) => `<span class="ch">${c}</span>`).join("");
  });
  const intro = gsap.timeline({ delay: .25, defaults: { ease: "expo.out" } });
  intro.from(".h-title .w-sans .ch", { yPercent: 115, rotate: 8, duration: 1.2, stagger: .05 })
    .from(".h-title .w-serif .ch", { yPercent: 115, rotate: -6, duration: 1.3, stagger: .045 }, "-=1")
    .from(".kicker, .lede, .cta-row > *", { y: 24, opacity: 0, duration: 1, stagger: .08 }, "-=1")
    .from(".sun-disc", { scale: .4, opacity: 0, duration: 1.6 }, 0.1)
    .from(".cup", { y: 80, rotate: -8, opacity: 0, duration: 1.4 }, .25)
    .from(".tile-badge", { scale: 0, rotate: -40, duration: 1.2, ease: "back.out(1.6)" }, .55)
    .from(".nata", { x: -60, y: 30, rotate: -30, opacity: 0, duration: 1.2 }, .7)
    .from(".skyline", { yPercent: 60, duration: 1.4 }, .2);

  // hero: parallax ao rolar
  const heroTl = gsap.timeline({ scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  heroTl.to(".h-title .w-sans", { xPercent: -8, ease: "none" }, 0)
    .to(".h-title .w-serif", { xPercent: 6, ease: "none" }, 0)
    .to(".cup", { yPercent: -14, rotate: 4, ease: "none" }, 0)
    .to(".sun-disc", { yPercent: 18, scale: 1.08, ease: "none" }, 0)
    .to(".tile-badge", { yPercent: -50, rotate: 30, ease: "none" }, 0)
    .to(".nata", { yPercent: -60, rotate: 12, ease: "none" }, 0);

  /* ---------- manifesto: palavra a palavra ---------- */
  const mf = $("[data-words]");
  (function splitWords(node) {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) frag.append(t);
          else { const s = document.createElement("span"); s.className = "w"; s.textContent = t; frag.append(s); }
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) splitWords(n);
    });
  })(mf);
  gsap.fromTo(mf.querySelectorAll(".w"), { opacity: .12, y: 6 }, { opacity: 1, y: 0, stagger: .1, ease: "none",
    scrollTrigger: { trigger: mf, start: "top 80%", end: "bottom 45%", scrub: .6 } });
  gsap.from(".mf-foot > *", { opacity: 0, y: 16, stagger: .06, duration: .8, ease: "expo.out", scrollTrigger: { trigger: ".mf-foot", start: "top 92%" } });

  /* ---------- títulos de secção ---------- */
  $$(".sec-head, .t-head, .v-info, .b-copy").forEach((h) => {
    gsap.from(h.children, { y: 40, opacity: 0, duration: 1.1, stagger: .08, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 82%" } });
  });

  /* ---------- ementa: cascata ---------- */
  gsap.set(cards, { opacity: 0, y: 50, rotate: 1.5 });
  ScrollTrigger.batch(cards, { start: "top 92%", once: true,
    onEnter: (els) => gsap.to(els.filter((e) => !e.hidden), { opacity: 1, y: 0, rotate: 0, duration: .9, stagger: .07, ease: "expo.out", overwrite: true, clearProps: "transform" }) });
  gsap.from(".f-btn", { y: 20, opacity: 0, stagger: .05, duration: .7, ease: "expo.out", scrollTrigger: { trigger: ".filters", start: "top 90%" } });

  /* ---------- processo: horizontal (computador) / vertical (telemóvel) ---------- */
  const mm = gsap.matchMedia();
  const proc = $(".process"), track = $(".p-track");
  const steps = $$(".p-step");
  mm.add("(min-width: 900px) and (min-height: 560px)", () => {
    proc.classList.add("is-h");
    const dist = () => track.scrollWidth - innerWidth;
    const tween = gsap.to(track, { x: () => -dist(), ease: "none",
      scrollTrigger: { trigger: proc, start: "top top", end: () => "+=" + dist(), pin: true, scrub: .8, invalidateOnRefresh: true, anticipatePin: 1 } });
    gsap.to(".p-progress i", { scaleX: 1, ease: "none", scrollTrigger: { trigger: proc, start: "top top", end: () => "+=" + dist(), scrub: true } });
    steps.forEach((s) => {
      const st = { trigger: s, containerAnimation: tween, start: "left 85%", end: "center 55%", scrub: true };
      gsap.fromTo(s.querySelectorAll(".p-svg path, .p-svg circle"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: .08, ease: "none", scrollTrigger: st });
      gsap.fromTo(s.querySelector(".p-blob"), { scale: .4, rotate: -40 }, { scale: 1, rotate: 0, ease: "none", scrollTrigger: { ...st } });
      gsap.from(s.querySelectorAll(".p-txt > *"), { y: 40, opacity: 0, stagger: .08, ease: "none", scrollTrigger: { trigger: s, containerAnimation: tween, start: "left 75%", end: "left 35%", scrub: true } });
    });
    return () => { proc.classList.remove("is-h"); gsap.set(track, { clearProps: "transform" }); };
  });
  mm.add("(max-width: 899px), (max-height: 559px)", () => {
    steps.forEach((s) => {
      gsap.fromTo(s.querySelectorAll(".p-svg path, .p-svg circle"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: .08, ease: "none",
        scrollTrigger: { trigger: s, start: "top 80%", end: "center 50%", scrub: .5 } });
      gsap.fromTo(s.querySelector(".p-blob"), { scale: .4, rotate: -40 }, { scale: 1, rotate: 0, ease: "none", scrollTrigger: { trigger: s, start: "top 85%", end: "center 55%", scrub: .5 } });
      gsap.from(s.querySelectorAll(".p-txt > *"), { y: 30, opacity: 0, stagger: .08, duration: .9, ease: "expo.out", scrollTrigger: { trigger: s.querySelector(".p-txt"), start: "top 88%" } });
    });
  });

  /* ---------- terraço: camadas em parallax + elétrico ---------- */
  const sc = { trigger: ".scene", start: "top bottom", end: "bottom top", scrub: .6, invalidateOnRefresh: true };
  const tt = gsap.timeline({ scrollTrigger: sc, defaults: { ease: "none" } });
  const k = () => (innerWidth < 641 ? .5 : 1);
  [[".l-sun", 140, -40], [".l-far", 40, -10], [".l-back", 70, -20], [".l-mid", 110, -30], [".l-street", 120, -30], [".l-front", 150, -50]]
    .forEach(([sel, a, b]) => tt.fromTo(sel, { y: () => a * k() }, { y: () => b * k() }, 0));
  tt.fromTo(".l-cloud", { x: -60, y: 40 }, { x: 80, y: -10 }, 0);
  let rang = false;
  gsap.fromTo(".tram", { x: -320 }, { x: 1520, ease: "none", scrollTrigger: { trigger: ".scene", start: "top 85%", end: "bottom 15%", scrub: 1.2,
    onUpdate(self) { if (!rang && self.progress > .45) { rang = true; sfx("chime"); } } } });
  gsap.to(".bell", { rotate: 18, yoyo: true, repeat: -1, duration: .18, transformOrigin: "50% 0", repeatDelay: 1.6 });

  /* ---------- mapa: ruas desenham-se ---------- */
  gsap.fromTo(".m-streets path", { strokeDashoffset: 1, strokeDasharray: 1 }, { strokeDashoffset: 0, duration: 1.6, stagger: .15, ease: "power2.inOut", scrollTrigger: { trigger: ".map", start: "top 80%" } });
  gsap.from(".m-pin", { y: -60, opacity: 0, duration: 1, ease: "bounce.out", delay: .6, scrollTrigger: { trigger: ".map", start: "top 80%" } });
  gsap.from(".v-map", { y: 60, rotate: 4, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".v-map", start: "top 88%" } });

  /* ---------- reserva + rodapé ---------- */
  gsap.from(".b-card", { y: 80, rotate: 2, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".b-card", start: "top 88%" } });
  gsap.from(".f-big", { yPercent: 40, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".f-big", start: "top 95%" } });

  addEventListener("load", () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
