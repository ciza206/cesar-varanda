/* 07 · Vendedor com empatia: motion e simulação de conversa */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const sfx = (n) => window.SFX?.play(n);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- onda "a ouvir" ---------- */
  const wave = $(".wave");
  if (wave) {
    const n = innerWidth < 700 ? 34 : 48;
    let html = "";
    for (let i = 0; i < n; i++) {
      const env = Math.sin((i / (n - 1)) * Math.PI); // mais alto ao centro
      const h = (0.25 + env * 0.75 * (0.55 + Math.random() * 0.45)).toFixed(2);
      html += `<i style="--h:${h};--d:${(Math.random() * 1.4).toFixed(2)}"></i>`;
    }
    wave.innerHTML = html;
  }

  /* ---------- títulos por palavras (data-split) ---------- */
  function splitWords(el) {
    const walk = (node) => {
      [...node.childNodes].forEach((c) => {
        if (c.nodeType === 3) {
          const frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const o = document.createElement("span"); o.className = "sw";
            const i = document.createElement("span"); i.textContent = part;
            o.appendChild(i); frag.appendChild(o);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1 && !c.classList.contains("sw")) {
          // elemento (ex.: .serif): envolve inteiro como uma palavra
          const o = document.createElement("span"); o.className = "sw";
          c.replaceWith(o); const i = document.createElement("span"); i.appendChild(c); o.appendChild(i);
        }
      });
    };
    walk(el);
  }
  $$("[data-split]").forEach(splitWords);

  if (!hasGsap || reduce) {
    document.documentElement.classList.remove("js");
    $$(".step").forEach((s) => s.classList.add("on"));
  } else {
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    /* hero: entrada palavra a palavra */
    const fromPortfolio = (() => { try { return !!sessionStorage.getItem("cv-enter"); } catch { return false; } })();
    gsap.set(".hero-title .w", { y: 0, yPercent: 105 });
    const tl = gsap.timeline({ delay: fromPortfolio ? 0.75 : 0.15 });
    tl.to(".hero-title .w", { yPercent: 0, duration: 1.2, ease: "expo.out", stagger: 0.09 })
      .from(".hero-chip", { y: 16, opacity: 0, duration: 0.8, ease: "expo.out" }, 0.1)
      .from(".hero-lead, .listen, .creds li, .hero-ctas .btn", { y: 24, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 0.55);

    /* títulos de secção */
    $$("[data-split]").forEach((el) => {
      gsap.fromTo(el.querySelectorAll(".sw > span"), { y: 0, yPercent: 105 }, {
        yPercent: 0, duration: 1.05, ease: "expo.out", stagger: 0.06,
        scrollTrigger: { trigger: el, start: "top 86%", once: true },
      });
    });
    /* blocos */
    ScrollTrigger.batch("[data-reveal]", {
      start: "top 90%", once: true,
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: "expo.out", stagger: 0.08, overwrite: true }),
    });

    /* linha do tempo SVG a desenhar-se */
    const tlEl = $(".tl");
    gsap.to(".tl-draw", {
      strokeDashoffset: 0, ease: "none",
      scrollTrigger: { trigger: tlEl, start: "top 65%", end: "bottom 65%", scrub: 0.6 },
    });
    $$(".step").forEach((s) => {
      ScrollTrigger.create({
        trigger: s, start: "top 66%",
        onEnter: () => { s.classList.add("on"); sfx("tick"); },
        onLeaveBack: () => s.classList.remove("on"),
      });
      gsap.from(s.querySelectorAll("h3, p, .ie"), {
        y: 26, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.07,
        scrollTrigger: { trigger: s, start: "top 82%", once: true },
      });
    });

    /* fluxo IA: a linha liga os passos */
    const flow = $("[data-flow]");
    if (flow) {
      const ftl = gsap.timeline({ scrollTrigger: { trigger: flow, start: "top 82%", once: true } });
      ftl.from(flow.querySelectorAll("li"), { y: 20, opacity: 0, duration: 0.8, ease: "expo.out", stagger: 0.12 })
        .to(".flow-line", { scaleX: 1, scaleY: 1, duration: 1.1, ease: "power2.inOut" }, 0.1);
    }

    /* marquee: acelera ligeiramente com a velocidade do scroll (só no computador) */
    if (fine) {
      const track = $(".mq-track");
      const anim = track?.getAnimations?.()[0];
      if (anim) {
        let boost = 1;
        ScrollTrigger.create({
          onUpdate: (self) => { boost = 1 + Math.min(Math.abs(self.getVelocity()) / 900, 3); },
        });
        gsap.ticker.add(() => { boost += (1 - boost) * 0.06; anim.playbackRate = boost; });
      }
    }
  }

  /* ---------- cabeçalho: esconde ao descer, volta ao subir ---------- */
  const top = $(".top");
  if (top) {
    let lastY = scrollY, ticking = false;
    addEventListener("scroll", () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        const y = scrollY;
        if (Math.abs(y - lastY) > 6) { top.classList.toggle("hide", y > lastY && y > 160); lastY = y; }
        ticking = false;
      });
    }, { passive: true });
  }

  /* ---------- botões magnéticos (só rato) ---------- */
  if (fine && !reduce && window.gsap) {
    $$("[data-magnetic]").forEach((el) => {
      const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3.out" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3.out" });
      let r = null;
      el.addEventListener("pointerenter", () => { r = el.getBoundingClientRect(); });
      el.addEventListener("pointermove", (e) => {
        if (!r) r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.4);
      });
      el.addEventListener("pointerleave", () => { r = null; xTo(0); yTo(0); });
    });
  }

  /* ---------- simulação de conversa ---------- */
  const SCRIPT = [
    {
      q: "Olá! Estou só a ver… Disseram-me que devia ter um site para a pastelaria, mas não sei bem.",
      opts: [
        { t: "Temos três pacotes: básico, profissional e premium. Qual prefere?", ok: false,
          fb: "Saltou para o catálogo antes de saber quem é a Marta. Ela ainda não sabe o que precisa, por isso escolher um pacote agora é pedir demasiado cedo.",
          alt: "Uma pergunta aberta deixa-a explicar o negócio dela primeiro.",
          r: "Hum… não sei. Qual é a diferença entre eles?" },
        { t: "Claro, sem pressa. Conte-me da pastelaria: como é que os clientes vos encontram hoje?", ok: true,
          fb: "Pergunta aberta, ao ritmo dela. A Marta sente-se ouvida e dá-lhe exatamente a informação de que precisa.", tag: "Ouvir · Empatia",
          r: "Ah, boa pergunta. Pelo Instagram e por quem passa à porta." },
        { t: "Hoje em dia toda a gente tem site. Não pode ficar para trás!", ok: false,
          fb: "Pressão pelo medo. Pode até resultar uma vez, mas a conversa começa com desconfiança.",
          alt: "Primeiro perceber a situação dela, sem a assustar.",
          r: "Pois… mas eu nem sei se preciso." },
      ],
    },
    {
      q: "Ao fim de semana o telefone não pára com encomendas e acabo por perder algumas.",
      opts: [
        { t: "Então o que precisa é de uma forma simples de receber encomendas online, para não perder pedidos ao fim de semana. Faz sentido?", ok: true,
          fb: "Ligou a proposta ao problema real, com as palavras dela, e confirmou se percebeu bem. Menos catálogo, mais solução.", tag: "Entender · Leitura do outro",
          r: "Faz! Era mesmo isso que me faltava." },
        { t: "O nosso site tem imensas funcionalidades: blogue, galeria, chat, newsletter, loja…", ok: false,
          fb: "Muitas funcionalidades, nenhuma ligada ao problema dela. Mais opções quase sempre significam mais confusão.",
          alt: "Mostrar só o que resolve as encomendas perdidas.",
          r: "Isso é tudo muito bonito, mas eu só queria não perder encomendas." },
        { t: "Só Instagram não chega. Tem de mudar isso já.", ok: false,
          fb: "Criticou o que ela faz hoje. Em vez de ouvir, a Marta passa a defender-se.",
          alt: "Reconhecer o que já funciona e acrescentar a partir daí.",
          r: "Olhe que o Instagram até me corre bem…" },
      ],
    },
    {
      q: "Gosto da ideia… mas está caro para mim.",
      opts: [
        { t: "Caro? É o preço justo. A qualidade paga-se.", ok: false,
          fb: "Resposta defensiva. A preocupação dela fica sem resposta e a conversa arrefece.",
          alt: "Validar a preocupação e perguntar mais.",
          r: "Pois, mas para mim continua a ser muito." },
        { t: "Está bem, baixo já o preço se fechar hoje.", ok: false,
          fb: "Baixar o preço à primeira desvaloriza o serviço e dá a entender que o preço inicial não era sério.",
          alt: "Perceber com o que ela está a comparar antes de mexer no preço.",
          r: "Então afinal o preço não era aquele?" },
        { t: "Percebo, é um investimento. Posso perguntar: está a comparar com quê? E quantas encomendas acha que se perdem num fim de semana?", ok: true,
          fb: "Validou a preocupação sem se defender e transformou o preço numa conversa sobre valor. Calma sob pressão.", tag: "Objeções · Calma",
          r: "Bem… se calhar perco mais do que pensava. Visto assim, compensa." },
      ],
    },
    {
      q: "Faz sentido. Mas preciso de pensar um bocadinho.",
      opts: [
        { t: "Se não decidir agora, amanhã já não garanto estas condições.", ok: false,
          fb: "Urgência falsa. Mesmo que ela feche, a relação começa com desconfiança e dificilmente volta.",
          alt: "Respeitar o tempo dela e propor um próximo passo concreto.",
          r: "Então prefiro não arriscar. Obrigada." },
        { t: "Claro. Posso enviar-lhe amanhã um resumo do que falámos, com um exemplo da página de encomendas?", ok: true,
          fb: "Respeitou o tempo dela e propôs um próximo passo concreto. É assim que se fecha sem pressão e se acompanha depois.", tag: "Fechar · Acompanhar",
          r: "Perfeito, envie sim. Assim mostro ao meu marido." },
        { t: "Ok, depois diga qualquer coisa.", ok: false,
          fb: "Simpático, mas sem próximo passo a conversa morre aqui. Fechar também é saber guiar.",
          alt: "Combinar um próximo passo com data.",
          r: "Está bem… logo se vê." },
      ],
    },
  ];

  const phone = $(".phone"), log = $(".log"), opts = $(".opts"), pips = $$(".pips i");
  if (!phone) return;
  const T = reduce ? 0.35 : 1; // tempos mais curtos com movimento reduzido
  const wait = (ms) => new Promise((r) => setTimeout(r, ms * T));
  let step = 0, goodCount = 0, started = false, runId = 0;

  const toBottom = () => log.scrollTo({ top: log.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  function add(el) { log.appendChild(el); toBottom(); return el; }
  function bubble(text, who, extra = "") {
    const b = document.createElement("div"); b.className = `bub ${who} ${extra}`.trim(); b.textContent = text; return add(b);
  }
  async function typing(ms, id) {
    const t = document.createElement("div"); t.className = "typing"; t.setAttribute("aria-label", "A Marta está a escrever");
    t.innerHTML = "<i></i><i></i><i></i>"; add(t);
    await wait(ms); t.remove();
    return id === runId;
  }
  function setPips() { pips.forEach((p, i) => p.classList.toggle("cur", i === step && step < SCRIPT.length)); }
  function waitLabel(txt) { opts.innerHTML = `<span class="wait">${txt}</span>`; }

  async function ask(id) {
    setPips();
    waitLabel("A Marta está a escrever…");
    if (!(await typing(900, id))) return;
    bubble(SCRIPT[step].q, "them"); sfx("tick");
    await wait(250); if (id !== runId) return;
    opts.innerHTML = "";
    SCRIPT[step].opts.forEach((o, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "opt"; b.dataset.sfx = "select";
      b.innerHTML = `<span class="k">${"ABC"[i]}</span><span></span>`;
      b.lastChild.textContent = o.t;
      b.addEventListener("click", () => choose(o, id));
      opts.appendChild(b);
    });
  }

  async function choose(o, id) {
    if (id !== runId) return;
    $$(".opt", opts).forEach((b) => (b.disabled = true));
    bubble(o.t, "me", o.ok ? "" : "bad");
    waitLabel("…");
    pips[step]?.classList.remove("cur");
    pips[step]?.classList.add(o.ok ? "good" : "bad");
    if (o.ok) goodCount++;
    await wait(420); if (id !== runId) return;
    const n = document.createElement("div"); n.className = `note ${o.ok ? "good" : ""}`;
    n.innerHTML = `<span class="mono">${o.ok ? "✦ Empática" : "△ Arriscada"}${o.tag ? ` · ${o.tag}` : ""}</span><span class="fb"></span>${o.ok ? "" : `<span class="alt">O que funcionaria melhor: <em></em></span>`}`;
    n.querySelector(".fb").textContent = o.fb;
    if (!o.ok) n.querySelector(".alt em").textContent = o.alt;
    add(n); if (o.ok) sfx("chime");
    if (!(await typing(800, id))) return;
    bubble(o.r, "them");
    step++;
    await wait(700); if (id !== runId) return;
    if (step < SCRIPT.length) ask(id); else finish(id);
  }

  function finish(id) {
    if (id !== runId) return;
    setPips();
    const e = document.createElement("div"); e.className = "end";
    const all = goodCount === SCRIPT.length;
    e.innerHTML = `<span class="mono">Conversa concluída</span>
      <h4>${all ? `Vendeu <span class="serif">a ouvir.</span>` : `A empatia <span class="serif">faz a diferença.</span>`}</h4>
      <p>Escolheu a resposta empática em ${goodCount} de ${SCRIPT.length} momentos. Repare que a resposta empática nunca é a mais "vendedora": é a que faz o cliente sentir-se compreendido. É daí que vem a confiança, e da confiança vem o fecho.</p>`;
    add(e);
    sfx(all ? "chime" : "select");
    opts.innerHTML = `<div class="end-row">
      <button type="button" class="btn btn-ghost restart">Recomeçar</button>
      <a class="btn btn-primary" href="#contacto-final">Falar com o César <span class="arr"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 8h10M9 4l4 4-4 4"/></svg></span></a></div>`;
    $(".restart", opts).addEventListener("click", start);
  }

  function start() {
    runId++; step = 0; goodCount = 0; started = true;
    log.innerHTML = ""; pips.forEach((p) => (p.className = ""));
    ask(runId);
  }

  // começa quando a conversa entra no ecrã
  waitLabel("A conversa começa quando chegar aqui");
  const io = new IntersectionObserver((ents) => {
    if (ents.some((e) => e.isIntersecting) && !started) { io.disconnect(); start(); }
  }, { threshold: 0.35 });
  io.observe(phone);
})();
