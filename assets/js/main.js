/* César Varanda: site principal (tema claro "ciano").
   Abertura animada · montra "O que eu faço" (um serviço de cada vez, num ecrã de dispositivo) ·
   histórias em ecrã inteiro ("Ver o meu trabalho em 1 minuto") · transição para as demonstrações ·
   animações de rolagem (GSAP + ScrollTrigger + Lenis só no computador). */
(function () {
  const WA = "https://wa.me/5591988799224?text=" + encodeURIComponent("Olá César, vi o seu portfólio.");
  const WA_SELL = "https://wa.me/5591988799224?text=" + encodeURIComponent("Olá César, vi o seu portfólio e gostava de falar sobre vendas.");

  // ---------------------------------------------------------------
  // SERVIÇOS (montra e histórias usam a mesma lista, pela mesma ordem)
  //   name  = nome curto · line = uma linha (máx. ~8 palavras)
  //   dev   = moldura: "browser" (sites), "phone" (apps / reels), "wide" (tour / vídeo), "sell" (vendas, sem página)
  //   v     = clipe em assets/previews/<v>-p.mp4 (vertical) e <v>-l.mp4 (horizontal), com <v>-p/-l.webp
  //   href  = página da demonstração · proj = nome que aparece na cortina de transição
  //
  // TOUR REALISTA: ainda em produção. Para o ligar quando estiver pronto, no item "realista" abaixo:
  //   1) mudar  ready: false  →  ready: true   (o href "tour-realista/" já está posto)
  //   2) opcional: quando houver pré-visualizações em assets/previews/realista-p.mp4 / realista-l.mp4 (+ .webp),
  //      mudar  v: null  →  v: "realista"   (sem isso mostra a imagem do tour 3D, esbatida)
  // ---------------------------------------------------------------
  const S = [
    { id: "sites", name: "Sites", line: "Sites rápidos, bonitos e fáceis de usar.", dev: "browser", v: "cafe", href: "cafe-varanda/", proj: "Café Varanda" },
    { id: "apps", name: "Aplicativos", line: "Aplicativos que qualquer pessoa sabe usar.", dev: "phone", v: "igreja", href: "app-igreja/", proj: "Nova Esperança" },
    { id: "tour", name: "Tour virtual", line: "Visite o imóvel antes de existir.", dev: "wide", variants: [
      { key: "maquete", label: "Tour 3D", v: "tour", href: "tour-3d/", proj: "Miradouro Residences", ready: true },
      { key: "realista", label: "Tour realista", v: null, href: "tour-realista/", proj: "Tour realista", ready: false },
    ] },
    { id: "ia", name: "Agentes de IA", line: "Uma equipa de IA que trabalha por si.", dev: "browser", v: "hub", href: "hub-agentes/", proj: "Hub de Agentes" },
    { id: "video", name: "Edição de vídeo", line: "Vídeos que prendem nos primeiros segundos.", dev: "wide", v: "video", href: "video/", proj: "Showreel" },
    { id: "imob", name: "Vídeo imobiliário", line: "Do vídeo bruto ao Reel pronto.", dev: "phone", v: "imobiliaria", href: "imobiliaria-video/", proj: "Do bruto ao Reel" },
    { id: "sell", name: "Vendas", line: "Ouvir, entender e fechar com empatia.", dev: "sell", skill: true },
  ];
  // o que o serviço mostra agora (no tour: a variante escolhida)
  const pick = (s, vi = 0) => (s.variants ? { ...s, ...s.variants[vi] } : { ...s, ready: !s.skill });
  // todas as demonstrações com página (para a cortina: "A abrir · 03 / 07")
  const DEMOS = [];
  S.forEach((s) => (s.variants || [s]).forEach((m) => { if (m.href && (m.ready !== false)) DEMOS.push({ href: m.href, tag: s.variants ? m.label : s.name, proj: m.proj }); }));

  const ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  const SELL = `<div class="sell" aria-hidden="true"><div class="s"><em>01</em>Ouvir</div><div class="s"><em>02</em>Entender</div><div class="s"><em>03</em>Propor valor</div><div class="s"><em>04</em>Fechar</div></div>`;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGsap = !!window.gsap;
  const sfx = (n) => window.SFX?.play(n);
  const $ = (s, r = document) => r.querySelector(s);
  if (!hasGsap) document.documentElement.classList.add("no-js");
  const poster = (v, o = "p") => `assets/previews/${v}-${o}.webp`;
  const clip = (v, o = "p") => `assets/previews/${v}-${o}.mp4`;
  let storiesOpen = false;
  let lenis = null;

  // ================================================================
  // MONTRA: lista de serviços + um dispositivo com a pré-visualização
  // ================================================================
  const show = (() => {
    const root = $(".show");
    if (!root) return { pause() {}, resume() {} };
    const tabs = $(".sh-tabs", root), stage = $(".sh-stage", root), copy = $(".sh-copy", root);
    const DEV = { browser: $(".dv-browser", stage), phone: $(".dv-phone", stage), wide: $(".dv-wide", stage), sell: $(".dv-sell", stage) };
    const DUR = 7000;
    const vi = S.map(() => 0);           // variante escolhida por serviço
    let cur = -1, curDev = null, visible = false, auto = !reduce, t = 0, last = 0, raf = 0, paused = false;

    tabs.innerHTML = S.map((s, k) => `<button class="sh-tab" type="button" role="tab" id="sh-t-${s.id}" aria-selected="false" tabindex="-1" data-k="${k}"><span class="n mono">${String(k + 1).padStart(2, "0")}</span><span class="nm">${s.name}</span><i class="pr" aria-hidden="true"></i></button>`).join("");
    const T = [...tabs.children];
    const orient = (dev) => (dev === "phone" ? "p" : "l");

    // coloca o vídeo (ou a imagem de "em produção") no ecrã do dispositivo, com dissolvência
    function setMedia(dev, m, animate) {
      const scr = DEV[dev]?.querySelector(".dv-scr");
      if (!scr) return;
      const old = [...scr.children];
      let el;
      if (m.v) {
        el = document.createElement("video");
        Object.assign(el, { muted: true, loop: true, playsInline: true, preload: "none", poster: poster(m.v, orient(dev)) });
        el.setAttribute("muted", ""); el.setAttribute("playsinline", "");
        el.dataset.src = clip(m.v, orient(dev));
        if (visible && !storiesOpen) { el.src = el.dataset.src; el.play().catch(() => {}); }
      } else {
        el = document.createElement("div");
        el.className = "dv-soon";
        el.innerHTML = `<img src="${poster(S.find((x) => x.id === "tour").variants[0].v, orient(dev))}" alt="" decoding="async">`;
      }
      scr.appendChild(el);
      const drop = () => old.forEach((o) => { if (o.tagName === "VIDEO") { o.pause(); o.removeAttribute("src"); o.load(); } o.remove(); });
      if (animate && hasGsap && !reduce && old.length) gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: .5, ease: "power2.out", onComplete: drop });
      else drop();
    }

    // esvazia o ecrã de uma moldura que saiu (o vídeo deixa de tocar e de gastar dados)
    function clearScr(dev) {
      const scr = DEV[dev]?.querySelector(".dv-scr"); if (!scr) return;
      scr.querySelectorAll("video").forEach((v) => { v.pause(); v.removeAttribute("src"); v.load(); });
      scr.innerHTML = "";
    }

    function renderCopy(s, m, dir, animate) {
      const vars = s.variants ? `<div class="sh-vars" role="group" aria-label="Tipo de tour">${s.variants.map((x, k) =>
        `<button type="button" class="sh-var${k === vi[S.indexOf(s)] ? " on" : ""}" data-v="${k}" aria-pressed="${k === vi[S.indexOf(s)]}">${x.label}${x.ready ? "" : '<small>Em produção</small>'}</button>`).join("")}</div>` : "";
      const cta = s.skill
        ? `<a class="sh-go" href="${WA_SELL}" target="_blank" rel="noopener" data-sfx="select">Falar no WhatsApp <span class="arr">${ARROW}</span></a>`
        : m.ready
          ? `<a class="sh-go" href="${m.href}" data-go data-sfx="enter">Ver exemplo ao vivo <span class="arr">${ARROW}</span></a>`
          : `<span class="sh-soon">Em produção — brevemente</span>`;
      copy.innerHTML = `<h3 class="sh-name">${s.name}</h3><p class="sh-line">${s.line}</p>${vars}<div class="sh-cta">${cta}</div>`;
      copy.setAttribute("aria-labelledby", T[S.indexOf(s)].id);
      if (animate && hasGsap && !reduce) gsap.from(copy.children, { x: 26 * dir, opacity: 0, duration: .6, stagger: .05, ease: "power3.out" });
    }

    function go(k, dir = 1, animate = true) {
      k = (k + S.length) % S.length;
      const s = S[k], m = pick(s, vi[k]);
      const sameSvc = k === cur;
      cur = k; t = 0;
      T.forEach((b, j) => { b.classList.toggle("on", j === k); b.setAttribute("aria-selected", String(j === k)); b.tabIndex = j === k ? 0 : -1; b.querySelector(".pr").style.transform = `scaleX(${j === k && !auto ? 1 : 0})`; });
      // a pílula ativa fica à vista na barra (telemóvel)
      const b = T[k];
      if (tabs.scrollWidth > tabs.clientWidth + 2) tabs.scrollTo({ left: b.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2, behavior: animate && !reduce ? "smooth" : "auto" });
      // moldura: se muda de tipo, uma sai e a outra entra (transform/opacity)
      const nd = s.dev;
      if (nd !== curDev) {
        const od = curDev, out = od && DEV[od], inn = DEV[nd];
        if (out) out.querySelectorAll("video").forEach((v) => v.pause());
        if (hasGsap) gsap.killTweensOf(inn); // voltar depressa a uma moldura que ainda estava a sair
        if (animate && hasGsap && !reduce && out) {
          gsap.to(out, { opacity: 0, scale: .92, x: -30 * dir, duration: .45, ease: "power3.in", onComplete: () => { if (curDev !== od) { out.classList.remove("on"); clearScr(od); } gsap.set(out, { clearProps: "transform" }); } });
          inn.classList.add("on");
          gsap.fromTo(inn, { opacity: 0, scale: .9, x: 40 * dir }, { opacity: 1, scale: 1, x: 0, duration: .8, delay: .2, ease: "expo.out" });
        } else {
          Object.entries(DEV).forEach(([k, d]) => { d.classList.toggle("on", d === inn); d.style.opacity = d === inn ? 1 : 0; if (d !== inn) clearScr(k); });
        }
        curDev = nd;
        if (nd !== "sell") setMedia(nd, m, false);
      } else if (nd !== "sell") setMedia(nd, m, animate);
      stage.classList.toggle("is-link", !!m.ready && !s.skill);
      stage.dataset.href = m.ready && !s.skill ? m.href : "";
      if (!sameSvc || !animate) renderCopy(s, m, dir, animate);
      else renderCopy(s, m, 0, false);
    }
    function stopAuto() { if (!auto) return; auto = false; T.forEach((b, j) => { b.querySelector(".pr").style.transform = `scaleX(${j === cur ? 1 : 0})`; }); }

    // avanço automático lento, só com a secção à vista e até a pessoa mexer
    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(64, now - (last || now)); last = now;
      if (!auto || !visible || storiesOpen || document.hidden || paused) return;
      t += dt;
      T[cur].querySelector(".pr").style.transform = `scaleX(${Math.min(1, t / DUR)})`;
      if (t >= DUR) go(cur + 1, 1);
    }

    tabs.addEventListener("click", (e) => {
      const b = e.target.closest(".sh-tab"); if (!b) return;
      stopAuto(); const k = +b.dataset.k; if (k !== cur) { go(k, k > cur ? 1 : -1); sfx("tick"); }
    });
    tabs.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return; e.preventDefault(); stopAuto(); go(cur + d, d); T[cur].focus();
    });
    copy.addEventListener("click", (e) => {
      const b = e.target.closest(".sh-var"); if (!b) return;
      stopAuto(); const k = +b.dataset.v; if (k === vi[cur]) return;
      vi[cur] = k; go(cur, k ? 1 : -1); sfx("tick");
    });
    // deslizar no ecrã muda de serviço; tocar abre o exemplo
    let p0 = null;
    stage.addEventListener("pointerdown", (e) => { if (e.button > 0) return; p0 = { x: e.clientX, y: e.clientY }; });
    stage.addEventListener("pointerup", (e) => {
      if (!p0) return;
      const dx = e.clientX - p0.x, dy = e.clientY - p0.y; p0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) { stopAuto(); go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); sfx("whoosh"); return; }
      if (Math.hypot(dx, dy) < 8 && stage.dataset.href) { stopAuto(); window.__go?.(stage.dataset.href); }
    });
    stage.addEventListener("pointercancel", () => { p0 = null; });
    if (fine) { root.addEventListener("pointerenter", () => { paused = true; }); root.addEventListener("pointerleave", () => { paused = false; }); }

    // vídeos só carregam e tocam com a montra à vista
    const play = () => root.querySelectorAll(".dv.on video").forEach((v) => { if (!v.src && v.dataset.src) v.src = v.dataset.src; v.play().catch(() => {}); });
    const stop = () => root.querySelectorAll("video").forEach((v) => v.pause());
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      root.classList.toggle("paused-anim", !visible);
      if (visible && !storiesOpen) play(); else stop();
    }, { rootMargin: "120px 0px" }).observe(root);

    go(0, 1, false);
    raf = requestAnimationFrame(tick);
    return { pause() { stop(); }, resume() { if (visible) play(); }, go, get index() { return cur; } };
  })();

  // ---------- aviso rápido e copiar e-mail ----------
  const toastEl = $(".toast");
  let toastT;
  const toast = (msg) => { if (!toastEl) return; toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), 2200); };
  document.querySelectorAll(".copy-mail").forEach((b) => b.addEventListener("click", async () => {
    const mail = b.dataset.mail;
    try { await navigator.clipboard.writeText(mail); toast("E-mail copiado ✓"); } catch { location.href = "mailto:" + mail; }
  }));

  // ---------- transição para as demonstrações: cortina ciano + nome do projeto + barra ----------
  const veil = $(".veil");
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
  window.__go = go;
  addEventListener("pageshow", (e) => { if (!e.persisted) return; if (veil) veil.hidden = true; if (!storiesOpen) lenis?.start(); });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-go]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(a.getAttribute("href"));
  });

  // ================================================================
  // HISTÓRIAS: ecrã inteiro, como no Instagram/WhatsApp (título + uma linha + botão)
  // ================================================================
  const ST = $(".stories");
  const stories = (() => {
    if (!ST) return { open() {} };
    const frame = $(".st-frame", ST), media = $(".st-media", ST), body = $(".st-body", ST), barsBox = $(".st-bars", ST), hint = $(".st-hint", ST);
    const DUR = 6000;
    barsBox.innerHTML = S.map(() => "<span><i></i></span>").join("");
    const bars = [...barsBox.querySelectorAll("i")];
    let i = 0, t = 0, last = 0, raf = 0, held = false, hintOn = false, pushed = false, opener = null;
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
      const s = S[k], m = pick(s);
      // fundo: vídeo em movimento (ou a animação das vendas)
      const old = [...media.children];
      let el;
      if (s.skill) { media.insertAdjacentHTML("beforeend", SELL); el = media.lastElementChild; }
      else {
        el = document.createElement("video");
        Object.assign(el, { muted: true, loop: true, playsInline: true, autoplay: true, preload: "auto", poster: poster(m.v) });
        el.setAttribute("muted", ""); el.setAttribute("playsinline", "");
        el.src = clip(m.v); media.appendChild(el); el.play().catch(() => {});
      }
      if (hasGsap && !reduce && old.length) {
        gsap.fromTo(el, { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: .55, ease: "power3.out", onComplete: () => old.forEach((o) => { o.pause?.(); o.removeAttribute?.("src"); o.remove(); }) });
      } else old.forEach((o) => { o.pause?.(); o.remove(); });
      // título + uma linha + botão
      let cta;
      if (s.skill) cta = `<a class="sb-go" href="${WA_SELL}" target="_blank" rel="noopener">Falar no WhatsApp <span class="arr">${ARROW}</span></a>`;
      else if (s.variants) cta = s.variants.map((x, j) => x.ready
        ? `<a class="sb-go${j ? " ghost" : ""}" href="${x.href}" data-go data-sfx="enter">Ver ${x.label.toLowerCase().replace("tour 3d", "tour 3D")} <span class="arr">${ARROW}</span></a>`
        : `<span class="sb-soon">${x.label} · em produção</span>`).join("");
      else cta = `<a class="sb-go" href="${m.href}" data-go data-sfx="enter">Ver exemplo ao vivo <span class="arr">${ARROW}</span></a>`;
      body.innerHTML = `<h2 class="sb-t">${s.name}</h2><p class="sb-d">${s.line}</p>${cta}`;
      if (hasGsap && !reduce) gsap.from(body.children, { y: dir < 0 ? -16 : 22, opacity: 0, duration: .55, stagger: .06, ease: "power3.out" });
      $(".st-prev", ST).disabled = k === 0;
      // pré-carrega o seguinte
      const nx = S[k + 1]; if (nx && !nx.skill) { const im = new Image(); im.src = poster(pick(nx).v); }
    }
    function showK(k, dir = 1) {
      i = Math.max(0, Math.min(S.length - 1, k)); t = 0; paintBars(); render(i, dir);
    }
    function next(auto) { if (i < S.length - 1) { showK(i + 1, 1); sfx(auto ? "tick" : "whoosh"); } else close(); }
    function prev() { if (i > 0) { showK(i - 1, -1); sfx("whoosh"); } else { t = 0; paintBars(); } }

    function open(k = 0, from) {
      opener = from || document.activeElement;
      if (storiesOpen) { showK(k); return; }
      storiesOpen = true;
      ST.hidden = false;
      document.documentElement.classList.add("st-vlock");
      lenis?.stop(); show.pause();
      try { history.pushState({ stories: 1 }, "", "#historias"); pushed = true; } catch { pushed = false; }
      showK(k);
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
        setTimeout(hideHint, 2400);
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
        lenis?.start(); show.resume();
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
  window.__show = show;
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
  // ABERTURA: o nome desenha-se, a barra enche, a cortina ciano passa
  // ================================================================
  const loader = $(".loader");
  const bar = $(".ld-bar i");
  const heroWords = document.querySelectorAll(".ht-word");
  const heroReveal = document.querySelectorAll(".hero [data-reveal]");
  const photo = $(".hero-photo");
  let quick = false;
  try { quick = !!sessionStorage.getItem("cv-seen"); sessionStorage.setItem("cv-seen", "1"); } catch { /* ok */ }
  gsap.set(heroWords, { yPercent: 110 });
  gsap.set(heroReveal, { y: 24, opacity: 0 });
  gsap.set(photo, { clipPath: "inset(100% 0% 0% 0%)", scale: 1.08, transformOrigin: "50% 100%" });

  const paint = (v) => { bar.style.transform = `scaleX(${v / 100})`; };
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
      .to(heroReveal, { y: 0, opacity: 1, duration: .9, stagger: .07, ease: "power3.out" }, "<.2");
  }
  function exit() {
    if (exited) return; exited = true;
    gsap.killTweensOf(counter);
    const tl = gsap.timeline({ onComplete: () => { loader.remove(); sfx("chime"); } });
    if (!quick) tl.to(counter, { v: 100, duration: .2, ease: "none", onUpdate: () => paint(counter.v) });
    tl.to(".ld-gold", { yPercent: 0, duration: quick ? .45 : .5, ease: "power4.in" })
      .set([".ld-ink", ".ld-name", ".ld-bar"], { autoAlpha: 0 })
      .add(revealHero, "+=.02")
      .to(".ld-gold", { yPercent: -101, duration: .62, ease: "power4.inOut" }, "<");
  }
  if (reduce) { loader.remove(); revealHero(); }
  else {
    gsap.set(".ld-gold", { y: 0, yPercent: 101, visibility: "visible" });
    fontsOk.then(fitName);
    loader.addEventListener("pointerdown", exit);
    addEventListener("keydown", function k() { if (!exited) exit(); removeEventListener("keydown", k); });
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
  gsap.from(".pg-list li", { y: 18, opacity: 0, duration: .8, stagger: .05, ease: "power3.out", scrollTrigger: { trigger: ".path-grid", start: "top 85%" } });

  // ---------- montra: entra ao aparecer ----------
  gsap.from(".sk-play", { y: 20, opacity: 0, duration: .8, ease: "power3.out", scrollTrigger: { trigger: ".sk-head", start: "top 88%" } });
  gsap.from(".sh-tabs", { y: 24, autoAlpha: 0, duration: .8, ease: "power3.out", clearProps: "all", scrollTrigger: { trigger: ".show", start: "top 85%" } });
  gsap.from(".sh-stage", { y: 50, scale: .96, opacity: 0, duration: 1.2, ease: "expo.out", clearProps: "transform,opacity", scrollTrigger: { trigger: ".show", start: "top 85%" } });

  // ---------- contacto ----------
  gsap.from(".ct-line > span", { yPercent: 110, duration: 1.2, stagger: .1, ease: "expo.out", scrollTrigger: { trigger: ".contact-title", start: "top 85%" } });

  // ---------- navegação: some ao descer, volta ao subir; no telemóvel sai de cena na montra (a barra de pílulas fica no topo) ----------
  const nav = $(".nav");
  let inShow = false;
  if (lite) ScrollTrigger.create({ trigger: ".show", start: "top 70px", end: "bottom 120px", onToggle: (self) => { inShow = self.isActive; nav.classList.toggle("hide", inShow || nav.classList.contains("hide")); } });
  ScrollTrigger.create({ start: 80, end: "max", onUpdate: (self) => { nav.classList.toggle("scrolled", self.scroll() > 80); nav.classList.toggle("hide", inShow || (self.direction === 1 && self.scroll() > 600)); } });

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
      const card = e.target.closest(".sh-stage.is-link");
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
