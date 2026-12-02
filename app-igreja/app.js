/* Protótipo da app "Igreja Nova Esperança" (marca fictícia).
   Tudo corre no navegador: dados de exemplo + o que a pessoa faz, guardado em localStorage (com try/catch). */
(function () {
  "use strict";
  const root = document.getElementById("app");
  if (!root) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fullMQ = matchMedia("(max-width: 600px), (max-height: 520px) and (pointer: coarse)");
  const WA = "https://wa.me/5591988799224?text=" + encodeURIComponent("Olá César, vi o protótipo da app da igreja no seu portfólio e gostaria de falar consigo.");

  /* ---------- ícones em linha ---------- */
  const P = {
    home: '<path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6h-6v6H5.5A1.5 1.5 0 0 1 4 19z"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    pray: '<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/>',
    users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M16.5 14.6c2.4.2 4 1.7 4.5 4.4"/>',
    user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c.9-3.9 3.8-6 7.5-6s6.6 2.1 7.5 6"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    chev: '<path d="M9.5 6l6 6-6 6"/>',
    music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    star: '<path d="M12 3.8l2.4 5 5.4.6-4 3.7 1.1 5.4L12 15.8l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
    hand: '<path d="M3.5 14h3l3.2 2.2c.6.4 1.4.4 2 0l5.8-3.9a1.4 1.4 0 0 0-1.5-2.3L13 12M3.5 14v5h3"/><path d="M11 12.5h-1.5a1.5 1.5 0 0 1 0-3H13l2.5-1.5M15 4.5a2 2 0 0 1 2.8 0l.2.2.2-.2a2 2 0 0 1 2.8 2.8L18 10.3l-3-3a2 2 0 0 1 0-2.8z"/>',
    rings: '<circle cx="9" cy="14" r="5.5"/><circle cx="15" cy="14" r="5.5"/><path d="M10 4.5h4l-2 3z"/>',
    flame: '<path d="M12 21c3.6 0 6-2.5 6-6 0-4-3-6.5-4.5-10-1 2.5-2.5 3.5-3.5 5-1-1-1.5-2-1.5-2C7 9.5 6 11.5 6 15c0 3.5 2.4 6 6 6z"/><path d="M12 21c-1.5 0-2.5-1-2.5-2.5S11 15.5 12 14c1 1.5 2.5 3 2.5 4.5S13.5 21 12 21z"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21h4"/>',
    live: '<rect x="3.5" y="6" width="17" height="12" rx="3"/><path d="m10.5 9.5 4 2.5-4 2.5z"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
    calplus: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.9 7.6-3.8M8.2 13.1l7.6 3.8"/>',
    edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    mask: '<path d="M4 7.5c3-1 5.5-1 8 0 2.5-1 5-1 8 0v3.5c0 4-3 6.5-8 6.5S4 15 4 11z"/><path d="M7.5 11h2M14.5 11h2"/>',
    reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4h4"/>',
    wa: '<path d="M4 20l1.2-3.6A8 8 0 1 1 8 19z"/><path d="M9 9.2c0 3 2.6 5.8 5.8 5.8l1-1.4-1.9-1-1 .8a4.6 4.6 0 0 1-2.3-2.3l.8-1-1-1.9z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  };
  const I = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ""}</svg>`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (s, el = root) => el.querySelector(s);
  const $$ = (s, el = root) => Array.from(el.querySelectorAll(s));

  /* ---------- estado guardado ---------- */
  const KEY = "nesp-app-v1";
  const DEF = () => ({ name: "", rsvp: {}, praying: {}, posts: [], groups: {}, notif: { cultos: true, oracao: true, grupos: false, versiculo: true } });
  let S = DEF();
  try { const raw = JSON.parse(localStorage.getItem(KEY) || "null"); if (raw && typeof raw === "object") S = Object.assign(DEF(), raw); } catch { /* sem armazenamento: segue em memória */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ok */ } };

  /* ---------- datas ---------- */
  const DOW = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const DOW3 = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const MESL = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const pad = (n) => String(n).padStart(2, "0");
  const hhmm = (d) => `${pad(d.getHours())}h${pad(d.getMinutes())}`;
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

  /* ---------- dados de exemplo ---------- */
  const TYPES = {
    culto: { lbl: "Culto", art: ["#24345c", "#121b33"], place: "Auditório principal", desc: "Culto de celebração com louvor, oração e mensagem. Há espaço para as crianças durante a pregação e café no fim para quem quiser ficar a conversar." },
    estudo: { lbl: "Estudo", art: ["#2f8f6a", "#16513b"], place: "Sala 2 · 1.º andar", desc: "Estudo bíblico a meio da semana, em ambiente descontraído. Traga a sua Bíblia (ou use a do telemóvel). Este mês: o livro de Rute." },
    jovens: { lbl: "Jovens", art: ["#e2725b", "#8f3a2b"], place: "Espaço jovem", desc: "Encontro para jovens dos 15 aos 30 anos: música, conversa e uma reflexão curta. Há pizza no fim (contribuição livre)." },
    oracao: { lbl: "Oração", art: ["#c99a45", "#7a5520"], place: "Capela", desc: "Manhã de oração em conjunto. Pode chegar e sair quando precisar; os pedidos do mural da app são lembrados neste momento." },
    especial: { lbl: "Especial", art: ["#172340", "#c99a45"], place: "Salão polivalente", desc: "Almoço partilhado depois do culto: cada família traz um prato. É uma boa ocasião para conhecer quem chegou há pouco tempo." },
  };
  const PLAN = { 0: [["culto", "Culto de celebração", 10, 30]], 3: [["estudo", "Estudo bíblico", 20, 0]], 5: [["jovens", "Encontro de jovens", 20, 30]], 6: [["oracao", "Manhã de oração", 9, 0]] };

  function buildEvents() {
    const now = new Date(), out = [];
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let sundays = 0;
    for (let i = 0; i < 15; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      for (const [type, title, h, m] of PLAN[d.getDay()] || []) {
        const at = new Date(d); at.setHours(h, m, 0, 0);
        const end = new Date(at.getTime() + 90 * 60000);
        if (end < now) continue;
        out.push({ id: `${type}-${iso(d)}`, type, title, at, end });
      }
      if (d.getDay() === 0 && ++sundays === 2) {
        const at = new Date(d); at.setHours(13, 0, 0, 0);
        out.push({ id: `especial-${iso(d)}`, type: "especial", title: "Almoço partilhado", at, end: new Date(at.getTime() + 120 * 60000) });
      }
    }
    out.sort((a, b) => a.at - b.at);
    for (const e of out) e.base = 2 + (hash(e.id) % 6); // contagens de exemplo, pequenas
    return out;
  }
  let EVENTS = buildEvents();
  const evById = (id) => EVENTS.find((e) => e.id === id);
  const going = (e) => e.base + (S.rsvp[e.id] ? 1 : 0);

  const SEED = [
    { id: "p1", name: "", cat: "Saúde", text: "Peço oração pela saúde da minha mãe, que vai ser operada esta semana. Que corra tudo bem e que tenha paz.", ago: "há 2 h", base: 5 },
    { id: "p2", name: "Marta", cat: "Trabalho", text: "Estou à procura de trabalho em Lisboa. Peço sabedoria nas entrevistas e que as portas certas se abram.", ago: "há 5 h", base: 4 },
    { id: "p3", name: "João", cat: "Gratidão", text: "Gratidão: o nosso filho nasceu bem e com saúde! Orem pela nossa família nesta fase nova.", ago: "ontem", base: 6 },
    { id: "p4", name: "", cat: "Família", text: "Pela paz e pelo diálogo na minha família. Têm sido semanas difíceis lá em casa.", ago: "ontem", base: 3 },
    { id: "p5", name: "Ana", cat: "Estudos", text: "Pelos estudantes em época de exames, incluindo eu. Que haja calma e concentração.", ago: "há 2 dias", base: 2 },
  ];
  const CATS = ["Saúde", "Família", "Trabalho", "Estudos", "Gratidão", "Outro"];

  const GROUPS = [
    { id: "louvor", name: "Louvor", icon: "music", tint: ["#e6ecf7", "#24345c"], when: "Quintas · 20h00", who: "Ricardo M.", txt: "Músicos e vozes que preparam a música dos cultos. Ensaios semanais, todos os níveis são bem-vindos." },
    { id: "jovens", name: "Jovens", icon: "flame", tint: ["#fbe6df", "#b6503a"], when: "Sextas · 20h30", who: "Inês e Tiago", txt: "Amizade, perguntas difíceis e fé no dia a dia, para quem tem entre 15 e 30 anos." },
    { id: "criancas", name: "Crianças", icon: "star", tint: ["#f6ecd9", "#8c6420"], when: "Domingos · 10h30", who: "Sara P.", txt: "Histórias, jogos e cuidado para os mais pequenos durante o culto. Procuramos voluntários." },
    { id: "social", name: "Ação social", icon: "hand", tint: ["#e1f2ea", "#2f8f6a"], when: "Sábados · 10h00", who: "Paulo R.", txt: "Recolha e entrega de cabazes, apoio a famílias do bairro e visitas a quem está sozinho." },
    { id: "casais", name: "Casais", icon: "rings", tint: ["#efe7f6", "#6a4c93"], when: "1.º sábado do mês · 19h30", who: "Miguel e Joana", txt: "Jantar e conversa para casais, com temas práticos sobre a vida a dois." },
  ];

  const NOTIFS = [
    ["cultos", "Lembrete dos cultos", "Uma hora antes de cada culto", "bell"],
    ["oracao", "Novos pedidos de oração", "Quando alguém publicar no mural", "pray"],
    ["grupos", "Notícias dos grupos", "Só dos grupos em que participa", "users"],
    ["versiculo", "Versículo do dia", "Todas as manhãs às 8h00", "sun"],
  ];

  /* ---------- feedback ---------- */
  const buzz = () => { try { navigator.vibrate && navigator.vibrate(8); } catch { /* ok */ } };
  root.addEventListener("pointerdown", (e) => {
    const t = e.target.closest(".tap"); if (!t || reduce) return;
    const r = t.getBoundingClientRect(), k = r.width / t.offsetWidth || 1, size = Math.max(t.offsetWidth, t.offsetHeight) * 2.2;
    const s = document.createElement("span"); s.className = "rip";
    Object.assign(s.style, { width: size + "px", height: size + "px", left: (e.clientX - r.left) / k - size / 2 + "px", top: (e.clientY - r.top) / k - size / 2 + "px" });
    t.appendChild(s); setTimeout(() => s.remove(), 600);
  });
  function burst(host, color) {
    if (reduce) return;
    const b = document.createElement("span"); b.className = "burst";
    for (let i = 0; i < 10; i++) { const d = document.createElement("i"); d.style.setProperty("--a", i * 36 + "deg"); d.style.setProperty("--d", 30 + (i % 3) * 10 + "px"); if (color) d.style.setProperty("--c", i % 2 ? color : "#e8c487"); b.appendChild(d); }
    host.appendChild(b); setTimeout(() => b.remove(), 800);
  }
  let toastT;
  function toast(msg, icon = "check") {
    const t = $(".toast"); t.innerHTML = I(icon) + `<span>${msg}</span>`; t.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600);
  }
  const sfx = (n) => { try { window.SFX && SFX.play(n); } catch { /* ok */ } };

  /* ---------- esqueleto ---------- */
  const TABS = [["inicio", "Início", "home"], ["agenda", "Agenda", "cal"], ["oracao", "Oração", "pray"], ["grupos", "Grupos", "users"], ["perfil", "Perfil", "user"]];
  root.innerHTML = `
    <div class="sbar" aria-hidden="true"><span class="sb-time">9:41</span><span class="sbar-r">
      <svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor"/><rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor"/><rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor"/></svg>
      <svg viewBox="0 0 26 12" style="width:26px"><rect x=".5" y=".5" width="22" height="11" rx="3.5" fill="none" stroke="currentColor" opacity=".45"/><rect x="2" y="2" width="16" height="8" rx="2" fill="currentColor"/><rect x="23.5" y="4" width="1.8" height="4" rx=".9" fill="currentColor" opacity=".45"/></svg>
    </span></div>
    <div class="views">${TABS.map(([id]) => `<section class="view" data-view="${id}" aria-label="${id}"></section>`).join("")}</div>
    <nav class="tabs" aria-label="Separadores da app"><span class="tab-ind" aria-hidden="true"></span>
      ${TABS.map(([id, l, ic]) => `<button type="button" class="tab" data-tab="${id}" data-sfx="tick">${I(ic)}<span>${l}</span></button>`).join("")}
    </nav>
    <span class="home-ind" aria-hidden="true"></span>
    <div class="sheet-wrap" aria-hidden="true"><div class="sheet-bg" data-close></div>
      <div class="sheet" role="dialog" aria-modal="true"><div class="grab" aria-hidden="true"></div><button type="button" class="sheet-x" data-close aria-label="Fechar">${I("x")}</button><div class="sheet-in"></div></div>
    </div>
    <div class="toast" role="status" aria-live="polite"></div>
    <div class="splash" aria-hidden="true">${logo(92)}<div><b>Nova Esperança</b><small>a igreja no seu bolso</small></div><div class="ld"><i></i></div></div>`;

  function logo(s) {
    return `<svg class="logo" width="${s}" height="${s}" viewBox="0 0 92 92" aria-hidden="true">
      <circle cx="46" cy="46" r="45" fill="rgba(255,255,255,.06)" stroke="rgba(232,196,135,.35)"/>
      <g class="ray" stroke="#e8c487" stroke-width="1.4" stroke-linecap="round" opacity=".55">${Array.from({ length: 12 }, (_, i) => `<path d="M46 9v7" transform="rotate(${i * 30} 46 46)"/>`).join("")}</g>
      <path d="M30 66V44a16 16 0 0 1 32 0v22" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M46 34v20M38.5 42h15" stroke="#e8c487" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M24 66h44" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`;
  }

  function applyMode() { root.classList.toggle("framed", !fullMQ.matches); root.style.setProperty("--sab", fullMQ.matches ? "env(safe-area-inset-bottom)" : "0px"); }
  applyMode();

  /* ---------- ecrã: Início ---------- */
  const nextService = () => EVENTS.find((e) => e.type === "culto" && e.end > new Date()) || EVENTS[0];
  function greet() { const h = new Date().getHours(); return h < 6 ? "Boa noite" : h < 13 ? "Bom dia" : h < 20 ? "Boa tarde" : "Boa noite"; }
  const initials = () => (S.name.trim() ? S.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() : "") || I("user");
  const fmtDay = (d) => `${DOW[d.getDay()]}, ${d.getDate()} de ${MESL[d.getMonth()]}`;

  function vInicio() {
    const n = nextService();
    const soon = EVENTS.filter((e) => e !== n).slice(0, 3);
    return `
      <div class="hello"><div><small>${greet()},</small><b>${S.name.trim() ? esc(S.name.trim().split(/\s+/)[0]) : "bem-vindo(a)"}</b></div><button type="button" class="avatar tap" data-go="perfil" aria-label="Abrir perfil">${initials()}</button></div>
      <article class="hero">
        <svg class="hero-art" viewBox="0 0 170 170" aria-hidden="true"><g fill="none" stroke="#e8c487" stroke-linecap="round"><path d="M60 150V92a25 25 0 0 1 50 0v58" stroke-width="2" opacity=".55"/><path d="M75 150v-50a10 10 0 0 1 20 0v50" stroke-width="1.5" opacity=".35"/>${Array.from({ length: 7 }, (_, i) => `<path d="M85 40V${22 - (i % 2) * 6}" stroke-width="1.4" opacity=".4" transform="rotate(${-54 + i * 18} 85 72)"/>`).join("")}<path d="M85 52v16M78 59h14" stroke-width="2" opacity=".8"/></g></svg>
        <span class="hero-k"><i></i>${n.at <= new Date() ? "A decorrer agora" : "Próximo culto"}</span>
        <h3>${esc(n.title)}</h3>
        <p>${fmtDay(n.at)} · ${hhmm(n.at)} · ${TYPES[n.type].place}</p>
        <div class="cd" data-cd="${n.at.getTime()}"><div><b>00</b><span>dias</span></div><div><b>00</b><span>horas</span></div><div><b>00</b><span>min</span></div><div><b>00</b><span>seg</span></div></div>
        <div class="hero-act"><button type="button" class="pill ${S.rsvp[n.id] ? "ok" : "pill-gold"} tap" data-rsvp="${n.id}">${S.rsvp[n.id] ? I("check") + "Presença confirmada" : "Confirmar presença"}</button><button type="button" class="pill pill-glass tap" data-ev="${n.id}" aria-label="Ver detalhes">${I("chev")}</button></div>
      </article>
      <div class="shorts">
        <button type="button" class="short tap" data-go="agenda"><span class="s1">${I("cal")}</span>Agenda</button>
        <button type="button" class="short tap" data-compose><span class="s2">${I("pray")}</span>Pedir oração</button>
        <button type="button" class="short tap" data-go="grupos"><span class="s3">${I("users")}</span>Grupos</button>
        <button type="button" class="short tap" data-live><span class="s4">${I("live")}</span>Em direto</button>
      </div>
      <div class="verse"><small>Versículo do dia</small><p>“Deus é o nosso refúgio e fortaleza, socorro bem presente na angústia.”</p><span>Salmo 46:1</span></div>
      <div class="sec"><h3>A seguir</h3><button type="button" data-go="agenda">Ver agenda</button></div>
      ${soon.map(evRow).join("")}
      <p class="note">Igreja fictícia, criada para demonstração. Horários e contagens são exemplos.</p>`;
  }

  /* ---------- ecrã: Agenda ---------- */
  let filter = "todos";
  const FILTERS = [["todos", "Todos"], ["culto", "Cultos"], ["estudo", "Estudo"], ["jovens", "Jovens"], ["oracao", "Oração"], ["especial", "Especiais"]];
  function evRow(e) {
    return `<button type="button" class="ev t-${e.type} tap" data-ev="${e.id}">
      <span class="ev-d"><b>${e.at.getDate()}</b><small>${DOW3[e.at.getDay()]}</small></span>
      <span class="ev-t"><b>${esc(e.title)}</b><span>${I("clock")}${hhmm(e.at)} · ${TYPES[e.type].place}</span></span>
      <span class="ev-r">${S.rsvp[e.id] ? `<span class="badge">${I("check")}Vou</span>` : ""}${I("chev")}</span></button>`;
  }
  function vAgenda() {
    const now = new Date();
    const sow = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay()); // semana começa ao domingo
    const list = EVENTS.filter((e) => filter === "todos" || e.type === filter);
    let html = "", lastWk = -1, lastDay = "";
    for (const e of list) {
      const wk = Math.floor((new Date(e.at.getFullYear(), e.at.getMonth(), e.at.getDate()) - sow) / (7 * 864e5));
      if (wk !== lastWk) { html += `<div class="wk">${wk === 0 ? "Esta semana" : wk === 1 ? "Próxima semana" : "Daqui a 2 semanas"}</div>`; lastWk = wk; lastDay = ""; }
      const dk = iso(e.at);
      if (dk !== lastDay) { const td = iso(now) === dk; html += `<div class="day">${td ? "Hoje · " : ""}${DOW[e.at.getDay()]}, ${e.at.getDate()} ${MES[e.at.getMonth()]}</div>`; lastDay = dk; }
      html += evRow(e);
    }
    return `<div class="vh"><small>Igreja Nova Esperança</small><h2>Agenda</h2><p>Cultos e encontros das próximas duas semanas.</p></div>
      <div class="chips" role="tablist" aria-label="Filtrar">${FILTERS.map(([k, l]) => `<button type="button" role="tab" aria-selected="${k === filter}" class="chipb${k === filter ? " on" : ""}" data-filter="${k}" data-sfx="tick">${l}</button>`).join("")}</div>
      ${html || `<div class="empty">Sem eventos deste tipo nas próximas semanas.</div>`}
      <p class="note">Toque num evento para ver os detalhes e confirmar a presença.</p>`;
  }

  /* ---------- ecrã: Oração ---------- */
  const allPosts = () => [...S.posts.slice().reverse().map((p) => ({ ...p, mine: true })), ...SEED];
  const prCount = (p) => (p.base || 0) + (S.praying[p.id] ? 1 : 0);
  function agoOf(p) { if (!p.ts) return p.ago; const m = Math.floor((Date.now() - p.ts) / 60000); return m < 1 ? "agora mesmo" : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : `há ${Math.floor(m / 1440)} dias`; }
  function prCard(p, isNew) {
    const anon = !p.name;
    return `<article class="pr${isNew ? " new" : ""}" data-pid="${p.id}">
      <div class="pr-h"><span class="pr-a${anon ? " anon" : ""}">${anon ? I("mask") : esc(p.name[0].toUpperCase())}</span><div><b>${anon ? "Anónimo" : esc(p.name)}</b><small>${agoOf(p)}</small></div><span class="pr-tag">${esc(p.cat)}</span></div>
      <p>${esc(p.text)}</p>
      <div class="pr-f"><button type="button" class="pray${S.praying[p.id] ? " on" : ""}" data-pray="${p.id}" aria-pressed="${!!S.praying[p.id]}" data-sfx="select">${I("pray")}<span>${S.praying[p.id] ? "A orar" : "Estou a orar"}</span></button>
        <span class="cnt"><b>${prCount(p)}</b> ${prCount(p) === 1 ? "pessoa a orar" : "pessoas a orar"}</span>
        ${p.mine ? `<button type="button" class="mine" data-del="${p.id}">Remover</button>` : ""}</div>
    </article>`;
  }
  function vOracao(newId) {
    return `<div class="vh"><small>Mural da comunidade</small><h2>Pedidos de oração</h2><p>Partilhe um pedido ou mostre que está a orar por alguém.</p></div>
      <button type="button" class="compose tap" data-compose><span>${I("edit")}</span><span><b>Publicar um pedido</b><small>Pode publicar em anónimo</small></span></button>
      <div class="sec"><h3>Recentes</h3></div>
      <div class="wall">${allPosts().map((p) => prCard(p, p.id === newId)).join("")}</div>
      <p class="note">Pedidos e contagens de exemplo. O que publicar fica guardado apenas neste aparelho.</p>`;
  }

  /* ---------- ecrã: Grupos ---------- */
  function vGrupos() {
    return `<div class="vh"><small>Servir e pertencer</small><h2>Grupos e ministérios</h2><p>Escolha onde quer participar. O responsável entra em contacto.</p></div>
      ${GROUPS.map((g) => `<article class="grp">
        <div class="grp-h"><span class="grp-i" style="background:${g.tint[0]};color:${g.tint[1]}">${I(g.icon)}</span><div><b>${g.name}</b><small>${g.when}</small></div></div>
        <p>${g.txt}</p>
        <div class="grp-m"><div>Responsável<b>${g.who}</b></div><div>Quando<b>${g.when.split(" · ")[1] || g.when}</b></div></div>
        <button type="button" class="pill join tap ${S.groups[g.id] ? "ok" : "pill-soft"}" data-join="${g.id}" aria-pressed="${!!S.groups[g.id]}"><span class="pl" style="display:${S.groups[g.id] ? "none" : "contents"}">${I("plus")}Quero participar</span><span class="ck" style="display:${S.groups[g.id] ? "contents" : "none"}">${I("check")}Inscrito · tocar para sair</span></button>
      </article>`).join("")}
      <p class="note">Nomes dos responsáveis fictícios.</p>`;
  }

  /* ---------- ecrã: Perfil ---------- */
  function vPerfil() {
    const nR = Object.keys(S.rsvp).filter((k) => S.rsvp[k]).length, nG = Object.keys(S.groups).filter((k) => S.groups[k]).length, nP = Object.keys(S.praying).filter((k) => S.praying[k]).length;
    return `<div class="vh"><small>A sua conta</small><h2>Perfil</h2></div>
      <div class="me"><span class="avatar">${initials()}</span><div style="flex:1;min-width:0"><b>${S.name.trim() ? esc(S.name.trim()) : "Sem nome"}</b><small>Membro da comunidade</small></div><button type="button" class="pill pill-soft tap" data-editname style="height:38px;padding:0 14px;font-size:13px">${I("edit")}Editar</button></div>
      <div class="stats"><div><b>${nR}</b><span>presenças</span></div><div><b>${nG}</b><span>grupos</span></div><div><b>${nP}</b><span>a orar</span></div></div>
      <div class="sec"><h3>Notificações</h3></div>
      <div class="list">${NOTIFS.map(([k, t, s, ic]) => `<button type="button" class="row" role="switch" aria-checked="${!!S.notif[k]}" data-notif="${k}" data-sfx="tick"><span>${I(ic)}</span><div><b>${t}</b><small>${s}</small></div><span class="sw" aria-hidden="true"></span></button>`).join("")}</div>
      <div class="sec"><h3>Sobre este protótipo</h3></div>
      <div class="about"><small>Feito por César Varanda</small><p>Esta app é um protótipo clicável para uma igreja fictícia. Pode ser adaptada a uma comunidade real, com notificações e painel de gestão.</p><a class="pill wa tap" href="${WA}" target="_blank" rel="noopener">${I("wa")}Falar com o César no WhatsApp</a></div>
      <button type="button" class="linkb" data-reset>${"Repor dados do protótipo"}</button>
      <p class="fine">Projeto de demonstração criado por César Varanda. Marca fictícia.</p>`;
  }

  const RENDER = { inicio: vInicio, agenda: vAgenda, oracao: vOracao, grupos: vGrupos, perfil: vPerfil };
  function render(id, arg) { const v = $(`[data-view="${id}"]`); v.innerHTML = RENDER[id](arg); if (id === "inicio") tick(); }
  function renderAll() { for (const [id] of TABS) render(id); }

  /* ---------- navegação ---------- */
  let cur = "inicio";
  function go(id) {
    if (id === cur) { const v = $(`[data-view="${id}"]`); v.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); return; }
    const a = TABS.findIndex((t) => t[0] === cur), b = TABS.findIndex((t) => t[0] === id), dir = b > a ? 1 : -1;
    const old = $(`[data-view="${cur}"]`), nw = $(`[data-view="${id}"]`);
    render(id);
    old.style.setProperty("--x", -dir * 28 + "px"); old.classList.remove("on"); old.setAttribute("aria-hidden", "true");
    nw.style.transition = "none"; nw.style.setProperty("--x", dir * 28 + "px"); void nw.offsetWidth; nw.style.transition = "";
    nw.classList.add("on"); nw.removeAttribute("aria-hidden");
    cur = id; paintTabs(); buzz();
  }
  function paintTabs() {
    const i = TABS.findIndex((t) => t[0] === cur);
    $$(".tab").forEach((t, k) => { t.classList.toggle("on", k === i); t.setAttribute("aria-current", k === i ? "page" : "false"); });
    $(".tab-ind").style.transform = `translateX(${i * 100}%)`;
  }

  /* ---------- folha ---------- */
  const wrap = $(".sheet-wrap"), sin = $(".sheet-in");
  let sheetKind = null, sheetId = null;
  function openSheet(html, kind, id) {
    sin.innerHTML = html; sin.scrollTop = 0; sheetKind = kind; sheetId = id;
    wrap.classList.add("open"); wrap.setAttribute("aria-hidden", "false"); buzz();
    setTimeout(() => (sin.querySelector("textarea, .cbtn") || $(".sheet-x")).focus({ preventScroll: true }), reduce ? 0 : 420);
  }
  function closeSheet() { wrap.classList.remove("open"); wrap.setAttribute("aria-hidden", "true"); sheetKind = null; }

  const FACE = ["#c9d4ea", "#f1c9bd", "#e8d6b0", "#bfe0d0", "#d9cdea", "#f0dcae", "#c3d9e8"];
  function rsvpBlock(e) {
    const n = going(e), shown = Math.min(e.base, 4);
    return `<div class="rsvp-c"><span class="faces" aria-hidden="true">${Array.from({ length: shown }, (_, i) => `<i style="--c:${FACE[(hash(e.id) + i) % FACE.length]}"></i>`).join("")}${S.rsvp[e.id] ? `<i class="you">Eu</i>` : ""}</span><span><b class="gn">${n}</b> ${n === 1 ? "pessoa confirmada" : "pessoas confirmadas"}</span></div>`;
  }
  function evDetail(e) {
    const T = TYPES[e.type], on = !!S.rsvp[e.id];
    return `<div class="ed">
      <div class="ed-art" style="background:linear-gradient(140deg, ${T.art[0]}, ${T.art[1]})">
        <svg class="art" viewBox="0 0 340 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="rgba(255,255,255,.22)" stroke-linecap="round">${Array.from({ length: 9 }, (_, i) => `<circle cx="290" cy="20" r="${18 + i * 16}"/>`).join("")}</g><path d="M250 140V95a40 40 0 0 1 80 0v45" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2"/></svg>
        <span>${T.lbl}</span></div>
      <h3>${esc(e.title)}</h3>
      <div class="ed-meta">
        <div><span>${I("cal")}</span>${fmtDay(e.at)}</div>
        <div><span>${I("clock")}</span>${hhmm(e.at)} – ${hhmm(e.end)}</div>
        <div><span>${I("pin")}</span>${T.place} · Lisboa</div>
      </div>
      <p class="desc">${T.desc}</p>
      <div class="rsvp"><div class="rsvp-slot">${rsvpBlock(e)}</div>
        <button type="button" class="cbtn${on ? " ok" : ""}" data-rsvp="${e.id}" aria-pressed="${on}" data-sfx="select">
          <span class="plus">${I("plus")}</span><svg class="ckd" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
          <span class="cl">${on ? "Presença confirmada" : "Confirmar presença"}</span></button>
        <div class="sub"><button type="button" class="pill pill-soft tap" data-cal>${I("calplus")}Calendário</button><button type="button" class="pill pill-soft tap" data-share>${I("share")}Partilhar</button></div>
      </div>
      <p class="note">Contagens de exemplo. Neste protótipo, só a sua confirmação é real e fica guardada neste aparelho.</p></div>`;
  }

  let draft = { text: "", name: "", anon: false, cat: "Saúde" };
  function formHtml() {
    return `<form class="fm" novalidate>
      <h3>Novo pedido de oração</h3><p>Escreva com respeito e sem dados pessoais de terceiros.</p>
      <label class="l" for="pf-t">O seu pedido</label>
      <textarea id="pf-t" maxlength="240" placeholder="Por exemplo: peço oração pela minha família…">${esc(draft.text)}</textarea>
      <div class="cc"><span class="ccn">${draft.text.length}</span>/240</div>
      <label class="l">Tema</label>
      <div class="cats">${CATS.map((c) => `<button type="button" class="chipb${c === draft.cat ? " on" : ""}" data-cat="${c}" data-sfx="tick">${c}</button>`).join("")}</div>
      <label class="l" for="pf-n">Nome</label>
      <input id="pf-n" type="text" maxlength="24" autocomplete="given-name" placeholder="${S.name.trim() ? esc(S.name.trim().split(/\s+/)[0]) : "O seu primeiro nome"}" value="${esc(draft.name)}" ${draft.anon ? "disabled" : ""}>
      <button type="button" class="row" role="switch" aria-checked="${draft.anon}" data-anon data-sfx="tick"><span>${I("mask")}</span><div><b>Publicar em anónimo</b><small>O seu nome não aparece no mural</small></div><span class="sw" aria-hidden="true"></span></button>
      <p class="err" aria-live="polite"></p>
      <button type="submit" class="pill pill-night send tap">${I("pray")}Publicar no mural</button>
    </form>`;
  }

  function nameForm() {
    return `<form class="fm fm-name" novalidate><h3>O seu nome</h3><p>Aparece na saudação do início e nos seus pedidos.</p>
      <label class="l" for="nm">Nome</label><input id="nm" type="text" maxlength="30" autocomplete="name" placeholder="Por exemplo: Maria Santos" value="${esc(S.name)}">
      <button type="submit" class="pill pill-night send tap">${I("check")}Guardar</button></form>`;
  }

  /* ---------- ações ---------- */
  function toggleRsvp(id, btn) {
    const e = evById(id); if (!e) return;
    S.rsvp[id] = !S.rsvp[id]; if (!S.rsvp[id]) delete S.rsvp[id]; save();
    const on = !!S.rsvp[id];
    if (btn && btn.classList.contains("cbtn")) {
      btn.classList.toggle("ok", on); btn.classList.toggle("anim", on); btn.setAttribute("aria-pressed", on);
      btn.querySelector(".cl").textContent = on ? "Presença confirmada" : "Confirmar presença";
      const slot = sin.querySelector(".rsvp-slot"); if (slot) { slot.innerHTML = rsvpBlock(e); slot.querySelector(".gn").classList.add("bump"); }
      if (on) burst(btn, "#2f8f6a");
    } else if (btn) { // botão do destaque no início
      btn.className = `pill ${on ? "ok" : "pill-gold"} tap`; btn.innerHTML = on ? I("check") + "Presença confirmada" : "Confirmar presença";
      if (on) burst(btn, "#2f8f6a");
    }
    buzz();
    toast(on ? `Presença confirmada: ${esc(e.title)}, ${DOW[e.at.getDay()].toLowerCase()} às ${hhmm(e.at)}` : "Confirmação removida", on ? "check" : "x");
    if (!btn || btn.classList.contains("cbtn")) refreshKeepScroll("inicio");
    refreshKeepScroll("agenda");
  }
  function refreshKeepScroll(id) { const v = $(`[data-view="${id}"]`), y = v.scrollTop; render(id); v.scrollTop = y; }

  root.addEventListener("click", (ev) => {
    const t = ev.target.closest("button, a, [data-close]"); if (!t || !root.contains(t)) return;
    const d = t.dataset;
    if (d.tab) return go(d.tab);
    if (d.go) { closeSheet(); return go(d.go); }
    if ("close" in d) return closeSheet();
    if (d.ev) { const e = evById(d.ev); if (e) openSheet(evDetail(e), "ev", e.id); return; }
    if (d.rsvp) return toggleRsvp(d.rsvp, t);
    if (d.filter) { filter = d.filter; return refreshKeepScroll("agenda"); }
    if ("compose" in d) return openSheet(formHtml(), "form");
    if ("live" in d) { const n = nextService(); return toast(`A transmissão em direto abre ${DOW[n.at.getDay()].toLowerCase()} às ${hhmm(n.at)} (simulação).`, "live"); }
    if ("cal" in d) return toast("Evento adicionado ao calendário (simulação).", "calplus");
    if ("share" in d) return toast("Ligação do evento copiada (simulação).", "share");
    if (d.pray) {
      const on = !S.praying[d.pray]; if (on) S.praying[d.pray] = true; else delete S.praying[d.pray]; save();
      const p = allPosts().find((x) => x.id === d.pray); const n = p ? prCount(p) : 0;
      t.classList.toggle("on", on); t.setAttribute("aria-pressed", on); t.querySelector("span").textContent = on ? "A orar" : "Estou a orar";
      const c = t.parentElement.querySelector(".cnt"); c.innerHTML = `<b class="bump">${n}</b> ${n === 1 ? "pessoa a orar" : "pessoas a orar"}`;
      if (on) { burst(t, "#e2725b"); toast("Obrigado por orar. A pessoa vai saber que não está sozinha.", "pray"); }
      buzz(); return;
    }
    if (d.del) {
      S.posts = S.posts.filter((p) => p.id !== d.del); delete S.praying[d.del]; save();
      const card = t.closest(".pr"); card.style.transition = "opacity .3s, transform .3s"; card.style.opacity = "0"; card.style.transform = "scale(.96)";
      setTimeout(() => refreshKeepScroll("oracao"), 300); return toast("Pedido removido.", "x");
    }
    if (d.join) {
      const g = GROUPS.find((x) => x.id === d.join); const on = !S.groups[d.join]; if (on) S.groups[d.join] = true; else delete S.groups[d.join]; save();
      t.className = `pill join tap ${on ? "ok" : "pill-soft"}`; t.setAttribute("aria-pressed", on);
      t.querySelector(".pl").style.display = on ? "none" : "contents"; t.querySelector(".ck").style.display = on ? "contents" : "none";
      if (on) burst(t, g.tint[1]);
      buzz(); return toast(on ? `Inscrito em ${g.name}. ${g.who} vai entrar em contacto (simulação).` : `Saiu de ${g.name}.`, on ? "users" : "x");
    }
    if (d.notif) { S.notif[d.notif] = !S.notif[d.notif]; save(); t.setAttribute("aria-checked", !!S.notif[d.notif]); buzz(); return; }
    if ("editname" in d) return openSheet(nameForm(), "name");
    if (d.cat) { draft.cat = d.cat; $$("[data-cat]", sin).forEach((b) => b.classList.toggle("on", b === t)); return; }
    if ("anon" in d) { draft.anon = !draft.anon; t.setAttribute("aria-checked", draft.anon); const n = $("#pf-n", sin); n.disabled = draft.anon; return; }
    if ("reset" in d) return resetAll();
  });
  document.querySelectorAll(".intro [data-reset]").forEach((b) => b.addEventListener("click", resetAll));

  function resetAll() {
    S = DEF(); save(); draft = { text: "", name: "", anon: false, cat: "Saúde" }; filter = "todos";
    closeSheet(); renderAll(); go("inicio"); toast("Protótipo reposto com os dados de exemplo.", "reset");
  }

  sin.addEventListener("input", (e) => {
    if (e.target.id === "pf-t") { draft.text = e.target.value; sin.querySelector(".ccn").textContent = draft.text.length; sin.querySelector(".err").textContent = ""; }
    if (e.target.id === "pf-n") draft.name = e.target.value;
  });
  sin.addEventListener("submit", (e) => {
    e.preventDefault();
    if (sheetKind === "name") {
      S.name = $("#nm", sin).value.trim().slice(0, 30); save(); closeSheet(); renderAll(); paintTabs();
      $(`[data-view="${cur}"]`).classList.add("on");
      return toast(S.name ? `Olá, ${esc(S.name.split(/\s+/)[0])}! Nome guardado.` : "Nome removido.", "user");
    }
    if (sheetKind === "form") {
      const text = draft.text.trim();
      if (text.length < 8) { sin.querySelector(".err").textContent = "Escreva um pedido um pouco mais longo (mínimo 8 caracteres)."; $("#pf-t", sin).focus(); return; }
      const name = draft.anon ? "" : (draft.name.trim() || S.name.trim().split(/\s+/)[0] || "").slice(0, 24);
      const p = { id: "u" + Date.now().toString(36), name, cat: draft.cat, text: text.slice(0, 240), ts: Date.now(), base: 0 };
      S.posts.push(p); save(); draft = { text: "", name: "", anon: false, cat: "Saúde" };
      closeSheet();
      const show = () => { render("oracao", p.id); const v = $('[data-view="oracao"]'); v.scrollTop = 0; const card = v.querySelector(".pr.new"); if (card) burst(card.querySelector(".pr-a"), "#e2725b"); };
      if (cur !== "oracao") { go("oracao"); show(); } else show();
      sfx("chime"); buzz();
      toast("Pedido publicado no topo do mural.", "pray");
    }
  });

  addEventListener("keydown", (e) => { if (e.key === "Escape" && wrap.classList.contains("open")) closeSheet(); });

  /* ---------- contagem decrescente + relógio ---------- */
  function tick() {
    const cd = $("[data-cd]");
    if (cd) {
      let ms = Math.max(0, +cd.dataset.cd - Date.now());
      const v = [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60, Math.floor(ms / 1e3) % 60];
      const bs = cd.querySelectorAll("b"); v.forEach((x, i) => { const s = pad(x); if (bs[i].textContent !== s) bs[i].textContent = s; });
      if (ms === 0 && nextService().at > new Date()) { EVENTS = buildEvents(); render("inicio"); }
    }
    const tm = $(".sb-time"); if (tm) { const d = new Date(); tm.textContent = `${d.getHours()}:${pad(d.getMinutes())}`; }
  }
  setInterval(() => { if (!document.hidden) tick(); }, 1000);

  /* ---------- moldura no computador: escala para caber ---------- */
  const box = document.querySelector(".device-box");
  function fit() {
    applyMode();
    if (fullMQ.matches) { box.style.removeProperty("--s"); return; }
    const narrow = innerWidth <= 1060;
    const avail = narrow ? Math.min(innerHeight - 40, 900) : innerHeight - 96;
    const s = Math.max(.6, Math.min(1, avail / 824, (innerWidth - 32) / 404));
    box.style.setProperty("--s", s.toFixed(3));
  }
  addEventListener("resize", fit); fit();
  fullMQ.addEventListener?.("change", fit);

  /* ---------- arranque ---------- */
  renderAll();
  $('[data-view="inicio"]').classList.add("on");
  $$(".view:not(.on)").forEach((v) => v.setAttribute("aria-hidden", "true"));
  paintTabs();
  let entering = false; try { entering = !!sessionStorage.getItem("cv-enter"); } catch { /* ok */ }
  setTimeout(() => $(".splash").classList.add("out"), reduce ? 300 : entering ? 2300 : 1700);
})();
