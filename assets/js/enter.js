/* Transição de entrada/saída das demonstrações (igual à abertura do portfólio):
   chegar → o painel claro com o nome do projeto e a barra cheia sobe, seguido por uma cortina ciano, e revela a página;
   voltar (links com data-back) → a cortina ciano e o painel descem, a barra enche e só então troca de página.
   Sem bibliotecas (Web Animations API), para servir em qualquer página de demonstração.
   Cores: variáveis --cv-veil-* (opcionais, em qualquer página); sem elas usa o ciano do portfólio.
   Não depende de --ember, para ficar igual em todas as páginas (cada demo tem a sua paleta). */
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let data = null;
  try { data = JSON.parse(sessionStorage.getItem("cv-enter") || "null"); sessionStorage.removeItem("cv-enter"); } catch { /* ok */ }
  const EASE = "cubic-bezier(.77,0,.18,1)";
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function build(k, t, p, pct) {
    const root = document.createElement("div");
    root.className = "cv-veil"; root.setAttribute("aria-hidden", "true");
    Object.assign(root.style, { position: "fixed", inset: "0", zIndex: "9999", pointerEvents: "none" });
    const gold = document.createElement("div");
    const ink = document.createElement("div");
    Object.assign(gold.style, { position: "absolute", inset: "0", background: "linear-gradient(180deg, var(--cv-veil-a2, #67e8f9), var(--cv-veil-a, #22d3ee) 55%, var(--cv-veil-a3, #0891b2))" });
    Object.assign(ink.style, { position: "absolute", inset: "0", display: "grid", placeContent: "center", justifyItems: "center", gap: "16px", padding: "24px", textAlign: "center",
      background: "radial-gradient(80% 60% at 50% 45%, var(--cv-veil-bg2, #ffffff), var(--cv-veil-bg, #eaf7fb) 70%)", color: "var(--cv-veil-fg, #0b1b2b)", fontFamily: "Archivo, 'Helvetica Neue', Arial, sans-serif" });
    ink.innerHTML = `<div class="cvv-c" style="display:grid;justify-items:center;gap:16px">
      <div style="font:12px/1 'JetBrains Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--cv-veil-at,#0e7490)">${esc(k)}</div>
      <div style="font-size:clamp(42px,8vw,120px);font-weight:800;font-stretch:114%;letter-spacing:-.05em;line-height:.9">${esc(t)}<span style="display:block;font-family:'Instrument Serif',serif;font-style:italic;font-weight:400;font-stretch:100%;letter-spacing:-.02em;color:var(--cv-veil-at,#0e7490)">${esc(p)}</span></div>
      <div style="position:relative;width:min(280px,60vw);height:2px;margin-top:14px;background:rgba(11,27,43,.1);overflow:hidden;border-radius:2px"><i class="cvv-bar" style="position:absolute;inset:0;background:var(--cv-veil-a,#22d3ee);transform-origin:0 50%;transform:scaleX(${pct})"></i></div>
      <div class="cvv-n" style="font:12px/1 'JetBrains Mono',monospace;letter-spacing:.08em;color:var(--cv-veil-mut,rgba(11,27,43,.5))">${pct ? "100%" : "000%"}</div></div>`;
    root.append(gold, ink);
    document.body.appendChild(root);
    return { root, gold, ink, c: ink.firstElementChild };
  }

  // chegada: o painel sobe e a cortina ciano passa
  if (data && !reduce) {
    const n = data.n ? `A entrar · ${pad(data.n)} / ${pad(data.of || 6)}` : "A entrar";
    const v = build(n, data.t || "", data.p || data.t2 || "", 1);
    const main = document.querySelector("main") || document.body.firstElementChild;
    main?.animate([{ transform: "translateY(50px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 1000, delay: 420, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
    v.c.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-30px)" }], { duration: 380, delay: 120, easing: "ease-in", fill: "forwards" });
    v.ink.animate([{ transform: "translateY(0)" }, { transform: "translateY(-101%)" }], { duration: 800, delay: 260, easing: EASE, fill: "forwards" });
    v.gold.animate([{ transform: "translateY(0)" }, { transform: "translateY(-101%)" }], { duration: 800, delay: 360, easing: EASE, fill: "forwards" }).onfinish = () => v.root.remove();
    setTimeout(() => v.root.remove(), 2500); // nunca fica por cima
  }

  // voltar ao portfólio: a cortina desce, a barra enche e só depois troca de página
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-back]");
    if (!a || reduce || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    window.SFX?.play("whoosh");
    const v = build("A voltar · Portfólio", "César", "Varanda", 0);
    const bar = v.ink.querySelector(".cvv-bar"), num = v.ink.querySelector(".cvv-n");
    v.gold.style.transform = v.ink.style.transform = "translateY(101%)";
    v.c.style.opacity = "0";
    v.gold.animate([{ transform: "translateY(101%)" }, { transform: "translateY(0)" }], { duration: 550, easing: EASE, fill: "forwards" });
    v.ink.animate([{ transform: "translateY(101%)" }, { transform: "translateY(0)" }], { duration: 600, delay: 100, easing: EASE, fill: "forwards" });
    v.c.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 400, delay: 420, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" });
    const t0 = performance.now() + 450;
    const step = (now) => {
      const k = Math.max(0, Math.min(1, (now - t0) / 450));
      bar.style.transform = `scaleX(${k})`; num.textContent = String(Math.round(k * 100)).padStart(3, "0") + "%";
      if (k < 1) requestAnimationFrame(step); else location.href = a.href;
    };
    requestAnimationFrame(step);
  });
  addEventListener("pageshow", (e) => { if (e.persisted) document.querySelectorAll(".cv-veil").forEach((x) => x.remove()); });
})();
