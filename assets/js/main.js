/* César Varanda: site principal.
   Abertura animada · histórias em ecrã inteiro ("Ver o meu trabalho em 1 minuto") · "O que eu faço" com
   pré-visualizações em vídeo · transição para as demonstrações · animações de rolagem (GSAP + ScrollTrigger + Lenis). */
(function () {
  const WA = "https://wa.me/5591988799224?text=" + encodeURIComponent("Olá César, vi o seu portfólio.");
  const WA_SELL = "https://wa.me/5591988799224?text=" + encodeURIComponent("Olá César, vi o seu portfólio e gostava de falar sobre vendas.");
  // os serviços, pela ordem das histórias. v = nome do clipe em assets/previews/<v>-p.mp4 (vertical) e <v>-l.mp4 (horizontal).
  const S = [
    { id: "tour", tag: "Tour virtual 3D", short: "Tour 3D", proj: "Miradouro Residences", href: "tour-3d/", v: "tour",
      t: 'Mostro um prédio <span class="serif">antes de estar construído.</span>',
      d: "O cliente escolhe o andar, vê que apartamentos estão livres e passeia lá dentro, no telemóvel ou no computador." },
    { id: "web", tag: "Sites com motion", short: "Sites", proj: "Café Varanda", href: "cafe-varanda/", v: "cafe",
      t: 'Faço sites que fazem as pessoas <span class="serif">parar de rolar.</span>',
      d: "Animação que acompanha o dedo, carregamento rápido e um botão claro para reservar. Exemplo: o Café Varanda, em Alfama." },
    { id: "app", tag: "Aplicações", short: "Apps", proj: "Nova Esperança", href: "app-igreja/", v: "igreja",
      t: 'Crio aplicações que <span class="serif">qualquer pessoa sabe usar.</span>',
      d: "Protótipo de uma app para uma igreja: cultos, pedidos de oração, grupos e avisos, tudo na palma da mão." },
    { id: "ia", tag: "Agentes de IA", short: "IA", proj: "Hub de Agentes", href: "hub-agentes/", v: "hub",
      t: 'Monto uma equipa de IA <span class="serif">que trabalha por si.</span>',
      d: "Um escritório virtual onde cada agente tem uma função. Pede-se uma tarefa por mensagem, como no WhatsApp. Demonstração segura." },
    { id: "video", tag: "Edição de vídeo", short: "Vídeo", proj: "Showreel", href: "video/", v: "video",
      t: 'Edito vídeos que prendem <span class="serif">nos primeiros segundos.</span>',
      d: "Corte, ritmo, cor e legendas para redes sociais e anúncios. Veja o meu showreel." },
    { id: "imob", tag: "Vídeos para imobiliárias", short: "Imobiliária", proj: "Do bruto ao Reel", href: "imobiliaria-video/", v: "imobiliaria",
      t: 'Transformo os vídeos de uma casa <span class="serif">num Reel pronto a publicar.</span>',
      d: "Os clipes soltos do imóvel viram um Reel com cortes no ritmo, cor tratada e títulos animados, pronto para o anúncio." },
    { id: "sell", tag: "Vendas com empatia", short: "Vendas", skill: true,
      t: 'Sei ouvir, entender <span class="serif">e fechar uma venda.</span>',
      d: "Tenho formação em Inteligência Emocional: primeiro percebo o que a pessoa precisa, depois mostro o valor e conduzo a conversa até ao sim." },
  ];
  const DEMOS = S.filter((s) => !s.skill);
  const ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  const SELL = `<div class="sell" aria-hidden="true"><div class="s"><em>01</em>Ouvir<small>com atenção</small></div><div class="s"><em>02</em>Entender<small>a necessidade</small></div><div class="s"><em>03</em>Propor valor<small>sem pressão</small></div><div class="s"><em>04</em>Fechar<small>com confiança</small></div></div>`;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const narrow = matchMedia("(max-width: 860px)").matches;
  const hasGsap = !!window.gsap;
  const sfx = (n) => window.SFX?.play(n);
  const $ = (s, r = document) => r.querySelector(s);
  if (!hasGsap) document.documentElement.classList.add("no-js");
  const poster = (s, o = "p") => s.v ? `assets/previews/${s.v}-${o}.webp` : s.img;
  const clip = (s, o = "p") => s.v ? `assets/previews/${s.v}-${o}.mp4` : null;

  // ---------- círculos (destaques) por baixo do hero ----------
  const row = $(".bubbles-row");
  if (row) {
    row.insertAdjacentHTML("beforebegin", '<span class="bubbles-k mono">Toque num círculo para ver <i>●</i></span>');
    S.forEach((s, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "bubble"; b.dataset.stories = i; b.dataset.sfx = "select";
      b.innerHTML = `<span class="bb-ring">${s.skill ? '<span class="bb-fill" aria-hidden="true">🤝</span>' : `<img src="${poster(s)}" alt="" width="160" height="160" loading="lazy" decoding="async">`}</span><span>${s.short}</span>`;
      b.setAttribute("aria-label", `Ver: ${s.tag}`);
      row.appendChild(b);
    });
  }

  // ---------- O que eu faço: cartões com pré-visualização em vídeo ----------
  const list = $(".services");
  const orient = narrow ? "p" : "l";
  if (list) S.forEach((s, i) => {
    const li = document.createElement("li");
    const n = String(i + 1).padStart(2, "0");
    const media = s.skill ? SELL
      : s.v ? `<video muted loop playsinline preload="none" poster="${poster(s, orient)}" data-src="${clip(s, orient)}"></video>`
      : `<img class="kb" src="${s.img}" alt="" loading="lazy" decoding="async">`;
    const inner = `<div class="svc-copy">
        <span class="svc-k mono"><span class="n">${n}</span>${s.tag}</span>
        <h3 class="svc-t">${s.t}</h3>
        <p class="svc-d">${s.d}</p>
        ${s.skill ? `<span class="svc-skill-k">Habilidade, sem demonstração · <a href="${WA_SELL}" target="_blank" rel="noopener">Falar comigo</a></span>` : `<span class="svc-go">Ver exemplo ao vivo <span class="arr">${ARROW}</span></span>`}
      </div>
      <div class="svc-media">${s.skill ? "" : '<span class="svc-live"><i></i>Pré-visualização</span><span class="svc-tap">Tocar para abrir</span>'}${media}</div>`;
    li.innerHTML = s.skill ? `<div class="svc skill">${inner}</div>` : `<a class="svc" href="${s.href}" data-sfx="enter" aria-label="${s.tag}: ver exemplo ao vivo">${inner}</a>`;
    list.appendChild(li);
  });

  // vídeos e animações dos cartões: só correm quando estão à vista
  let storiesOpen = false;
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const m = e.target; m._vis = e.isIntersecting;
    const v = m.querySelector("video");
    m.classList.toggle("paused-anim", !e.isIntersecting);
    if (!v) return;
    if (e.isIntersecting && !storiesOpen) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
  }), { rootMargin: "80px 0px" });
  document.querySelectorAll(".svc-media").forEach((m) => io.observe(m));
  const cardVideos = (play) => document.querySelectorAll(".svc-media").forEach((m) => { const v = m.querySelector("video"); if (!v) return; if (play && m._vis) v.play().catch(() => {}); else v.pause(); });

  // ---------- aviso rápido e copiar e-mail ----------
  const toastEl = $(".toast");
  let toastT;
  const toast = (msg) => { if (!toastEl) return; toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), 2200); };
  document.querySelectorAll(".copy-mail").forEach((b) => b.addEventListener("click", async () => {
    const mail = b.dataset.mail;
    try { await navigator.clipboard.writeText(mail); toast("E-mail copiado ✓"); } catch { location.href = "mailto:" + mail; }
  }));

  // ---------- transição para as demonstrações: cortina dourada + nome do projeto + barra ----------
  const veil = $(".veil");
  let lenis = null;
  function go(href) {
    const s = DEMOS.find((x) => x.href === href) || { tag: "Demonstração", proj: "" };
    const n = DEMOS.indexOf(s) + 1;
    try { sessionStorage.setItem("cv-enter", JSON.stringify({ t: s.tag, p: s.proj, n, of: DEMOS.length })); } catch { /* ok */ }
    if (!hasGsap || reduce || !veil) { location.href = href; return; }
    lenis?.stop();
    veil.hidden = false;
    $(".veil-k", veil).textContent = `A abrir · ${String(n).padStart(2, "0")} / ${String(DEMOS.length).padStart(2, "0")}`;
    $(".veil-t", veil).innerHTML = `${s.tag}<span class="serif">${s.proj}</span>`;
    const num = $(".veil-n", veil), bar = $(".veil-bar i", veil), c = { v: 0 };
    const content = veil.querySelectorAll(".veil-k, .veil-t, .veil-bar, .veil-n");
    gsap.timeline({ onComplete: () => { location.href = href; } })
      .set(content, { opacity: 0, y: 24 })
      .fromTo(".veil-gold", { y: 0, yPercent: 101 }, { yPercent: 0, duration: .55, ease: "power4.inOut" })
      .fromTo(".veil-ink", { y: 0, yPercent: 101 }, { yPercent: 0, duration: .6, ease: "power4.inOut" }, .1)
      .to(content, { opacity: 1, y: 0, duration: .45, stagger: .05, ease: "power3.out" }, .45)
      .to(c, { v: 100, duration: .7, ease: "power2.inOut", onUpdate: () => { bar.style.transform = `scaleX(${c.v / 100})`; num.textContent = String(Math.round(c.v)).padStart(3, "0") + "%"; } }, .5);
  }
  addEventListener("pageshow", (e) => { if (!e.persisted) return; if (veil) veil.hidden = true; if (!storiesOpen) lenis?.start(); });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a.svc, a[data-go]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(a.getAttribute("href"));
  });

  // ================================================================
  // HISTÓRIAS: ecrã inteiro, como no Instagram/WhatsApp
  // ================================================================
  const ST = $(".stories");
  const stories = (() => {
    if (!ST) return { open() {} };
    const frame = $(".st-frame", ST), media = $(".st-media", ST), body = $(".st-body", ST), barsBox = $(".st-bars", ST), hint = $(".st-hint", ST);
    const DUR = 6500;
    barsBox.innerHTML = S.map(() => "<span><i></i></span>").join("");
    const bars = [...barsBox.querySelectorAll("i")];
    let i = 0, t = 0, last = 0, raf = 0, held = false, hintOn = false, pushed = false, opener = null;
    const seen = new Set();
    const paused = () => held || hintOn || document.hidden;
    const paintBars = () => bars.forEach((b, k) => { b.style.transform = `scaleX(${k < i ? 1 : k > i ? 0 : Math.min(1, t / DUR)})`; });

    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(64, now - (last || now)); last = now;
      ST.classList.toggle("paused", held);
      if (paused()) return;
      t += dt;
      bars[i].style.transform = `scaleX(${Math.min(1, t / DUR)})`;
      if (t >= DUR) next(true);
    }
    function render(k, dir) {
      const s = S[k];
      $(".st-tag", ST).textContent = s.tag;
      // fundo: vídeo em movimento (ou imagem / animação da habilidade)
      const old = [...media.children];
      let el;
      if (s.skill) { media.insertAdjacentHTML("beforeend", SELL); el = media.lastElementChild; }
      else if (s.v) {
        el = document.createElement("video");
        Object.assign(el, { muted: true, loop: true, playsInline: true, autoplay: true, preload: "auto", poster: poster(s) });
        el.setAttribute("muted", ""); el.setAttribute("playsinline", "");
        el.src = clip(s); media.appendChild(el); el.play().catch(() => {});
      } else { el = new Image(); el.src = s.img; el.alt = ""; el.className = "kb"; media.appendChild(el); }
      if (hasGsap && !reduce && old.length) {
        gsap.fromTo(el, { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: .55, ease: "power3.out", onComplete: () => old.forEach((o) => { o.pause?.(); o.removeAttribute?.("src"); o.remove(); }) });
      } else old.forEach((o) => { o.pause?.(); o.remove(); });
      // texto + botão
      const n = `${String(k + 1).padStart(2, "0")} / ${String(S.length).padStart(2, "0")}`;
      body.innerHTML = `<span class="sb-k mono"><span class="n">${n}</span>${s.tag}</span>
        <h2 class="sb-t">${s.t}</h2>
        <p class="sb-d">${s.d}</p>
        ${s.skill ? `<span class="sb-skill">Habilidade · Inteligência emocional</span><a class="sb-go ghost" href="${WA_SELL}" target="_blank" rel="noopener">Falar comigo no WhatsApp <span class="arr">${ARROW}</span></a>`
          : `<a class="sb-go" href="${s.href}" data-go data-sfx="enter">Ver o exemplo ao vivo <span class="arr">${ARROW}</span></a>`}`;
      if (hasGsap && !reduce) gsap.from(body.children, { y: dir < 0 ? -16 : 22, opacity: 0, duration: .55, stagger: .06, ease: "power3.out" });
      $(".st-prev", ST).disabled = k === 0;
      // pré-carrega o seguinte
      const nx = S[k + 1]; if (nx && !nx.skill) { const im = new Image(); im.src = poster(nx); }
      seen.add(k); document.querySelectorAll(`.bubble[data-stories="${k}"]`).forEach((b) => b.classList.add("seen"));
    }
    function show(k, dir = 1) {
      i = Math.max(0, Math.min(S.length - 1, k)); t = 0; paintBars(); render(i, dir);
    }
    function next(auto) { if (i < S.length - 1) { show(i + 1, 1); sfx(auto ? "tick" : "whoosh"); } else close(); }
    function prev() { if (i > 0) { show(i - 1, -1); sfx("whoosh"); } else { t = 0; paintBars(); } }

    function open(k = 0, from) {
      opener = from || document.activeElement;
      if (storiesOpen) { show(k); return; }
      storiesOpen = true;
      ST.hidden = false;
      document.documentElement.classList.add("st-vlock");
      lenis?.stop(); cardVideos(false);
      try { history.pushState({ stories: 1 }, "", "#historias"); pushed = true; } catch { pushed = false; }
      show(k);
      last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
      if (hasGsap && !reduce) {
        gsap.fromTo(".st-backdrop", { opacity: 0 }, { opacity: 1, duration: .35 });
        gsap.fromTo(frame, { y: 40, scale: .94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .55, ease: "expo.out" });
      }
      $(".st-close", ST).focus({ preventScroll: true });
      let shown = false; try { shown = localStorage.getItem("cv-st-hint") === "1"; } catch { /* ok */ }
      if (!shown) {
        hintOn = true; try { localStorage.setItem("cv-st-hint", "1"); } catch { /* ok */ }
        if (hasGsap) gsap.to(hint, { opacity: 1, duration: .35, delay: .35 }); else hint.style.opacity = 1;
        setTimeout(hideHint, 2600);
      }
    }
    function hideHint() { if (!hintOn) return; hintOn = false; last = 0; if (hasGsap) gsap.to(hint, { opacity: 0, duration: .3 }); else hint.style.opacity = 0; }
    function close(fromPop) {
      if (!storiesOpen) return;
      storiesOpen = false; held = false; hideHint();
      cancelAnimationFrame(raf);
      const done = () => {
        ST.hidden = true; frame.style.transform = "";
        media.querySelectorAll("video").forEach((v) => { v.pause(); v.removeAttribute("src"); v.load(); });
        media.innerHTML = "";
        document.documentElement.classList.remove("st-vlock");
        lenis?.start(); cardVideos(true);
        opener?.focus?.({ preventScroll: true });
      };
      if (hasGsap && !reduce) {
        gsap.to(".st-backdrop", { opacity: 0, duration: .3 });
        gsap.to(frame, { y: 60, scale: .94, opacity: 0, duration: .35, ease: "power3.in", onComplete: done });
      } else done();
      sfx("whoosh");
      if (pushed && !fromPop) { pushed = false; history.back(); }
      pushed = false;
    }
    addEventListener("popstate", () => { if (storiesOpen) { pushed = false; close(true); } });
    if (location.hash === "#historias") history.replaceState(null, "", location.pathname + location.search);

    // gestos: toque (esq./dir.), manter = pausa, deslizar para baixo = fechar, deslizar para o lado = mudar
    let p0 = null, holdT = 0, drag = "";
    frame.addEventListener("pointerdown", (e) => {
      if (e.target.closest("a, button") || e.button > 0) return;
      p0 = { x: e.clientX, y: e.clientY, t: performance.now() }; drag = "";
      frame.setPointerCapture?.(e.pointerId);
      clearTimeout(holdT); holdT = setTimeout(() => { held = true; }, 200);
    });
    frame.addEventListener("pointermove", (e) => {
      if (!p0) return;
      const dx = e.clientX - p0.x, dy = e.clientY - p0.y;
      if (!drag && Math.hypot(dx, dy) > 10) { drag = Math.abs(dy) > Math.abs(dx) ? "y" : "x"; clearTimeout(holdT); held = true; }
      if (drag === "y" && dy > 0) frame.style.transform = `translateY(${dy * .9}px) scale(${1 - Math.min(dy, 400) / 2200})`;
    });
    const end = (e, cancel) => {
      if (!p0) return;
      clearTimeout(holdT);
      const dx = e.clientX - p0.x, dy = e.clientY - p0.y, dt = performance.now() - p0.t, wasHeld = held && !drag;
      p0 = null; held = false;
      if (cancel) { frame.style.transform = ""; return; }
      if (drag === "y") {
        if (dy > 90) close();
        else if (hasGsap) gsap.to(frame, { y: 0, scale: 1, duration: .4, ease: "power3.out", clearProps: "transform" }); else frame.style.transform = "";
        return;
      }
      if (drag === "x") { if (Math.abs(dx) > 50) (dx < 0 ? next() : prev()); return; }
      if (hintOn) { hideHint(); return; }
      if (wasHeld || dt > 260) return; // foi uma pausa, não um toque
      const r = frame.getBoundingClientRect();
      if (e.clientX - r.left < r.width * .32) prev(); else next();
    };
    frame.addEventListener("pointerup", (e) => end(e));
    frame.addEventListener("pointercancel", (e) => end(e, true));
    frame.addEventListener("contextmenu", (e) => e.preventDefault());
    $(".st-close", ST).addEventListener("click", () => close());
    $(".st-prev", ST).addEventListener("click", prev);
    $(".st-next", ST).addEventListener("click", () => next());
    $(".st-backdrop", ST).addEventListener("click", () => close());
    addEventListener("keydown", (e) => {
      if (!storiesOpen) return;
      if (e.key === "ArrowRight") { e.preventDefault(); hideHint(); next(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); hideHint(); prev(); }
      else if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === " " && !e.target.closest?.("a, button")) { e.preventDefault(); held = !held; ST.classList.toggle("paused", held); }
      else if (e.key === "Tab") { // mantém o foco dentro das histórias
        const f = [...ST.querySelectorAll("a[href], button:not([disabled])")].filter((x) => x.offsetParent);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    document.addEventListener("visibilitychange", () => { last = 0; });
    return { open, close, get index() { return i; } };
  })();
  window.__stories = stories;
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-stories]");
    if (!b) return;
    e.preventDefault();
    stories.open(+b.dataset.stories || 0, b);
  });

  if (!hasGsap) { document.body.classList.remove("is-loading"); $(".loader")?.remove(); return; }
  gsap.registerPlugin(ScrollTrigger);
  // telemóvel: a barra de endereço a aparecer/desaparecer não deve recalcular tudo (era a causa dos "saltos")
  ScrollTrigger.config({ ignoreMobileResize: true });
  const lite = !fine || innerWidth < 860; // modo leve: telemóvel e tablet

  // ---------- rolagem suave (só computador; no telemóvel a rolagem é nativa) ----------
  if (!reduce && window.Lenis && !lite) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true, syncTouch: false });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href"); const el = id.length > 1 && document.querySelector(id);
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

  // ================================================================
  // ABERTURA: o nome desenha-se, o contador corre, a cortina dourada passa
  // ================================================================
  const loader = $(".loader");
  const num = $(".lc-num");
  const bar = $(".ld-bar i");
  const heroWords = document.querySelectorAll(".ht-word");
  const heroReveal = document.querySelectorAll(".hero [data-reveal]");
  const photo = $(".hero-photo");
  let quick = false;
  try { quick = !!sessionStorage.getItem("cv-seen"); sessionStorage.setItem("cv-seen", "1"); } catch { /* ok */ }
  gsap.set(heroWords, { yPercent: 110 });
  gsap.set(heroReveal, { y: 24, opacity: 0 });
  gsap.set(photo, { clipPath: "inset(100% 0% 0% 0%)", scale: 1.08, transformOrigin: "50% 100%" });
  gsap.set([".hero-meta", ".bubbles"], { opacity: 0 });

  const paint = (v) => { num.textContent = String(Math.round(v)).padStart(3, "0"); bar.style.transform = `scaleX(${v / 100})`; };
  const counter = { v: 0 };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const fontsOk = Promise.race([document.fonts ? Promise.all([document.fonts.load('800 100px "Archivo"'), document.fonts.load('italic 400 100px "Instrument Serif"')]) : Promise.resolve(), wait(700)]);
  const imgOk = new Promise((r) => { const img = $(".hero-photo img"); if (!img || img.complete) r(); else { img.onload = img.onerror = r; } });
  let exited = false;
  // o SVG do nome ajusta-se ao texto (ocupa a largura toda no telemóvel)
  function fitName() {
    const svg = $(".ld-name"); if (!svg) return;
    try { const b = svg.getBBox(); if (b.width) svg.setAttribute("viewBox", `${b.x - 10} ${b.y - 10} ${b.width + 20} ${b.height + 20}`); } catch { /* ok */ }
  }
  function revealHero() {
    document.body.classList.remove("is-loading"); lenis?.start();
    gsap.timeline()
      .to(heroWords, { yPercent: 0, duration: 1.2, stagger: .09, ease: "expo.out" })
      .to(photo, { clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 1.4, ease: "expo.out" }, "<.05")
      .to(heroReveal, { y: 0, opacity: 1, duration: .9, stagger: .07, ease: "power3.out" }, "<.2")
      .to([".hero-meta", ".bubbles"], { opacity: 1, duration: .7 }, "<.2")
      .from(".bubble", { y: 18, opacity: 0, duration: .6, stagger: .05, ease: "power3.out" }, "<");
  }
  function exit() {
    if (exited) return; exited = true;
    gsap.killTweensOf(counter);
    const tl = gsap.timeline({ onComplete: () => { loader.remove(); sfx("chime"); } });
    if (!quick) tl.to(counter, { v: 100, duration: .2, ease: "none", onUpdate: () => paint(counter.v) });
    tl.to(".ld-gold", { yPercent: 0, duration: quick ? .45 : .5, ease: "power4.in" })
      .set([".ld-ink", ".ld-top", ".ld-name", ".ld-bottom", ".ld-bar"], { autoAlpha: 0 })
      .add(revealHero, "+=.02")
      .to(".ld-gold", { yPercent: -101, duration: .62, ease: "power4.inOut" }, "<");
  }
  if (reduce) { loader.remove(); revealHero(); }
  else {
    gsap.set(".ld-gold", { y: 0, yPercent: 101, visibility: "visible" });
    fontsOk.then(fitName);
    loader.addEventListener("pointerdown", exit);
    addEventListener("keydown", function k() { if (!exited) exit(); removeEventListener("keydown", k); });
    setTimeout(() => loader.classList.add("can-skip"), 600);
    setTimeout(exit, 4000); // nunca prende ninguém
    if (quick) {
      gsap.set([".ld-a", ".ld-b"], { strokeDashoffset: 0, fillOpacity: 1, strokeOpacity: 0 });
      paint(100);
      fontsOk.then(() => setTimeout(exit, 250));
    } else fontsOk.then(() => {
      gsap.timeline()
        .to(".ld-a", { strokeDashoffset: 0, duration: 1.05, ease: "power2.inOut" })
        .to(".ld-b", { strokeDashoffset: 0, duration: 1, ease: "power2.inOut" }, .2)
        .to(".ld-a", { fillOpacity: 1, strokeOpacity: 0, duration: .45, ease: "power1.out" }, .85)
        .to(".ld-b", { fillOpacity: 1, strokeOpacity: 0, duration: .45, ease: "power1.out" }, 1);
      gsap.to(counter, { v: 92, duration: 1.3, ease: "power2.inOut", onUpdate: () => paint(counter.v) });
      Promise.all([imgOk, wait(1450)]).then(exit);
    });
  }

  // ---------- nome vivo: letras que respiram e reagem ao rato ----------
  const letters = [];
  heroWords.forEach((w, wi) => {
    const txt = w.textContent; w.textContent = "";
    [...txt].forEach((ch) => { const sp = document.createElement("span"); sp.className = "ch"; sp.textContent = ch; sp.style.setProperty("--i", letters.length); w.appendChild(sp); letters.push({ el: sp, wi, prox: 0 }); });
  });
  if (!reduce && !lite) {
    const ptr = { x: -9999, y: -9999 };
    const hero = $(".hero-panel");
    hero.addEventListener("pointermove", (e) => { ptr.x = e.clientX; ptr.y = e.clientY; });
    hero.addEventListener("pointerleave", () => { ptr.x = ptr.y = -9999; });
    let boxes = [], lastMeasure = 0;
    gsap.ticker.add((t) => {
      if (scrollY > innerHeight || storiesOpen) return; // fora do ecrã: não gasta
      const now = performance.now();
      if (now - lastMeasure > 500) { boxes = letters.map((l) => l.el.getBoundingClientRect()); lastMeasure = now; }
      letters.forEach((l, k) => {
        const b = boxes[k]; if (!b) return;
        const d = Math.hypot(ptr.x - (b.left + b.width / 2), ptr.y - (b.top + b.height / 2));
        l.prox += (Math.max(0, 1 - d / 260) - l.prox) * 0.12;
        if (l.wi === 0) {
          const wave = Math.sin(t * 1.6 + k * 0.8);
          l.el.style.fontVariationSettings = `"wdth" ${(112 + wave * 9 + l.prox * 12).toFixed(1)}, "wght" ${(780 + wave * 70 + l.prox * 120).toFixed(0)}`;
          l.el.style.transform = `translateY(${(-l.prox * 10).toFixed(2)}%)`;
        } else {
          const fl = Math.sin(t * 1.1 + k * 0.65) * 3.2;
          l.el.style.transform = `translateY(${(fl - l.prox * 12).toFixed(2)}%) rotate(${(Math.sin(t * 0.9 + k) * 1.2 - l.prox * 4).toFixed(2)}deg)`;
        }
      });
    });
  }

  // ---------- hero: parallax ao sair (só computador) ----------
  if (!lite) {
    gsap.to(".hero-photo", { yPercent: 12, ease: "none", scrollTrigger: { trigger: ".hero-panel", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero-copy", { yPercent: -14, opacity: .25, ease: "none", scrollTrigger: { trigger: ".hero-panel", start: "center center", end: "bottom top", scrub: true } });
  }

  // ---------- faixa em movimento ----------
  const track = $(".mq-track");
  if (track && !reduce) {
    const loop = gsap.to(track, { xPercent: -50, duration: 28, ease: "none", repeat: -1 });
    new IntersectionObserver(([e]) => (e.isIntersecting ? loop.play() : loop.pause())).observe(track);
    let dir = 1;
    if (!lite) {
      ScrollTrigger.create({ onUpdate: (self) => {
        const v = self.getVelocity(); if (v) dir = v > 0 ? 1 : -1;
        gsap.to(loop, { timeScale: dir * (1 + Math.min(Math.abs(v) / 600, 5)), duration: .3, overwrite: true });
      } });
      ScrollTrigger.addEventListener("scrollEnd", () => gsap.to(loop, { timeScale: dir, duration: 1 }));
    }
  }

  // ---------- títulos palavra a palavra ----------
  document.querySelectorAll("[data-split]").forEach((el) => {
    const words = splitWords(el);
    gsap.from(words, { yPercent: 115, duration: 1.1, stagger: .05, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%" } });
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
  gsap.utils.toArray("[data-reveal]").filter((el) => !el.closest(".hero")).forEach((el) => {
    gsap.from(el, { y: 30, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%" } });
  });
  gsap.from(".skills-sub", { y: 24, opacity: 0, duration: .9, ease: "power3.out", scrollTrigger: { trigger: ".skills-sub", start: "top 92%" } });

  // ---------- cartões dos serviços: entram ao aparecer ----------
  gsap.utils.toArray(".svc").forEach((c) => {
    gsap.from(c, { y: 60, opacity: 0, duration: 1, ease: "expo.out", scrollTrigger: { trigger: c, start: "top 92%" } });
    gsap.from(c.querySelector(".svc-media"), { scale: .94, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: c, start: "top 92%" } });
  });

  // ---------- colunas inclinadas do percurso ----------
  [[".tc-a", -22], [".tc-b", 10], [".tc-c", -34]].forEach(([sel, end], i) => {
    gsap.fromTo(sel, { yPercent: i === 1 ? -16 : 4 }, { yPercent: end, ease: "none", scrollTrigger: { trigger: ".tilt-cols", start: "top bottom", end: "bottom top", scrub: lite ? true : .6 } });
  });

  // ---------- contacto ----------
  gsap.from(".ct-line > span", { yPercent: 110, duration: 1.2, stagger: .1, ease: "expo.out", scrollTrigger: { trigger: ".contact-title", start: "top 85%" } });

  // ---------- navegação: some ao descer, volta ao subir ----------
  const nav = $(".nav");
  ScrollTrigger.create({ start: 80, end: "max", onUpdate: (self) => { nav.classList.toggle("scrolled", self.scroll() > 80); nav.classList.toggle("hide", self.direction === 1 && self.scroll() > 600); } });

  // ---------- cursor e botões magnéticos (só computador) ----------
  if (fine && !reduce) {
    document.body.classList.add("has-cursor");
    const cur = $(".cursor");
    const lbl = document.createElement("span"); lbl.className = "c-lbl"; cur.appendChild(lbl);
    const xTo = gsap.quickTo(cur, "x", { duration: .35, ease: "power3" }), yTo = gsap.quickTo(cur, "y", { duration: .35, ease: "power3" });
    gsap.set(cur, { opacity: 0 });
    let shown = false;
    addEventListener("pointermove", (e) => { if (!shown) { shown = true; gsap.set(cur, { x: e.clientX, y: e.clientY }); gsap.to(cur, { opacity: 1, duration: .3 }); } xTo(e.clientX); yTo(e.clientY); });
    document.addEventListener("pointerleave", () => { shown = false; gsap.to(cur, { opacity: 0, duration: .2 }); });
    document.addEventListener("pointerover", (e) => {
      const card = e.target.closest("a.svc");
      cur.classList.toggle("on-card", !!card);
      lbl.textContent = card ? "Abrir" : "";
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
