/* Entrada animada nas demonstrações: continua a transição que começou no portfólio.
   A cortina na cor do serviço cobre o ecrã e sobe, revelando a página. Voltar faz o caminho inverso.
   Sem bibliotecas (Web Animations API), para servir em qualquer página de demonstração. */
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let data = null;
  try { data = JSON.parse(sessionStorage.getItem("cv-enter") || "null"); sessionStorage.removeItem("cv-enter"); } catch { /* ok */ }

  function layer(d, txt) {
    const el = document.createElement("div");
    el.setAttribute("aria-hidden", "true");
    Object.assign(el.style, {
      position: "fixed", inset: "0", zIndex: "200", display: "grid", placeItems: "center", textAlign: "center",
      background: `radial-gradient(120% 90% at 80% 10%, ${d.b}, transparent 60%), linear-gradient(140deg, ${d.a}, ${d.b})`,
      color: d.dark ? "#0a0a0b" : "#fff", fontFamily: "Archivo, sans-serif",
    });
    el.innerHTML = txt;
    document.body.appendChild(el);
    return el;
  }
  const title = (d) => `<div><div style="font:12px/1 'JetBrains Mono',monospace;letter-spacing:.14em;text-transform:uppercase;opacity:.85">${d.k}</div>
    <div style="margin-top:10px;font-size:clamp(40px,7vw,110px);font-weight:800;font-stretch:114%;letter-spacing:-.05em;line-height:.9">${d.t || ""} <span style="display:block;font-family:'Instrument Serif',serif;font-style:italic;font-weight:400;font-stretch:100%">${d.t2 || ""}</span></div></div>`;

  // chegada: a cortina sobe
  if (data && !reduce) {
    const el = layer(data, title({ ...data, k: `A entrar · ${data.n} / 07` }));
    const main = document.querySelector("main") || document.body.firstElementChild;
    main?.animate([{ transform: "translateY(60px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 1100, delay: 380, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
    el.firstElementChild.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(-40px)" }], { duration: 450, delay: 150, easing: "ease-in", fill: "forwards" });
    el.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 100% 0)" }], { duration: 1000, delay: 300, easing: "cubic-bezier(.77,0,.18,1)", fill: "forwards" }).onfinish = () => el.remove();
  }

  // voltar ao portfólio: a cortina desce e só depois troca de página
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-back]");
    if (!a || reduce || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const d = data || { a: "#ff6a3d", b: "#ff2e63" };
    const el = layer({ a: "#0a0a0b", b: "#18120f" }, title({ k: "A voltar", t: "César", t2: "Varanda" }));
    el.style.color = "#f4ecd8";
    el.animate([{ clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 750, easing: "cubic-bezier(.77,0,.18,1)", fill: "forwards" }).onfinish = () => { location.href = a.href; };
    void d;
  });
  addEventListener("pageshow", (e) => { if (e.persisted) document.querySelectorAll("body > div[aria-hidden][style*='z-index: 200']").forEach((x) => x.remove()); });
})();
