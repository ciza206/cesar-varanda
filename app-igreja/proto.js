/* App "Nova Esperança" (marca fictícia): dados de exemplo, ecrãs dos mockups e protótipo clicável.
   Tudo corre no navegador. O que a pessoa faz fica guardado em localStorage (com try/catch). */
(function () {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- ícones ---------- */
  const P = {
    home: '<path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6h-6v6H5.5A1.5 1.5 0 0 1 4 19z"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    pray: '<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/>',
    users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M16.5 14.6c2.4.2 4 1.7 4.5 4.4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    star: '<path d="M12 3.8l2.4 5 5.4.6-4 3.7 1.1 5.4L12 15.8l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
    hand: '<path d="M3.5 14h3l3.2 2.2c.6.4 1.4.4 2 0l5.8-3.9a1.4 1.4 0 0 0-1.5-2.3L13 12M3.5 14v5h3"/><path d="M11 12.5h-1.5a1.5 1.5 0 0 1 0-3H13l2.5-1.5"/>',
    rings: '<circle cx="9" cy="14" r="5.5"/><circle cx="15" cy="14" r="5.5"/><path d="M10 4.5h4l-2 3z"/>',
    flame: '<path d="M12 21c3.6 0 6-2.5 6-6 0-4-3-6.5-4.5-10-1 2.5-2.5 3.5-3.5 5-1-1-1.5-2-1.5-2C7 9.5 6 11.5 6 15c0 3.5 2.4 6 6 6z"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21h4"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    send: '<path d="M4 12 20 4l-6 16-2.5-6.5z"/><path d="m11.5 13.5 3-3"/>',
    chev: '<path d="M9.5 6l6 6-6 6"/>',
  };
  const I = (n, c = "") => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ""}</svg>`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const crossMark = (s = 22) => `<svg class="a-logo" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5v19M6.5 8h11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>`;

  /* ---------- datas ---------- */
  const DOW = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const DOW3 = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const MESL = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const pad = (n) => String(n).padStart(2, "0");
  const hhmm = (d) => `${pad(d.getHours())}h${pad(d.getMinutes())}`;
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const fmtDay = (d) => `${DOW[d.getDay()]}, ${d.getDate()} de ${MESL[d.getMonth()]}`;

  /* ---------- dados de exemplo ---------- */
  const TYPES = {
    culto: { lbl: "Culto", tint: "#e9c27f", place: "Auditório principal" },
    estudo: { lbl: "Estudo", tint: "#8fb2ff", place: "Sala 2 · 1.º andar" },
    jovens: { lbl: "Jovens", tint: "#ff8a5b", place: "Espaço jovem" },
    oracao: { lbl: "Oração", tint: "#c9a7ff", place: "Capela" },
    especial: { lbl: "Especial", tint: "#7fe0c0", place: "Salão polivalente" },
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
  const EVENTS = buildEvents();
  const nextService = () => EVENTS.find((e) => e.type === "culto" && e.end > new Date()) || EVENTS[0];

  const SEED = [
    { id: "p1", name: "", cat: "Saúde", text: "Peço oração pela saúde da minha mãe, que vai ser operada esta semana. Que tenha paz.", ago: "há 2 h", base: 5 },
    { id: "p2", name: "Marta", cat: "Trabalho", text: "Estou à procura de trabalho em Lisboa. Peço sabedoria nas entrevistas.", ago: "há 5 h", base: 4 },
    { id: "p3", name: "João", cat: "Gratidão", text: "Gratidão: o nosso filho nasceu bem e com saúde! Orem pela nossa família nesta fase nova.", ago: "ontem", base: 6 },
    { id: "p4", name: "", cat: "Família", text: "Pela paz e pelo diálogo na minha família. Têm sido semanas difíceis.", ago: "ontem", base: 3 },
    { id: "p5", name: "Ana", cat: "Estudos", text: "Pelos estudantes em época de exames, incluindo eu. Que haja calma e concentração.", ago: "há 2 dias", base: 2 },
  ];
  const CATS = ["Saúde", "Família", "Trabalho", "Estudos", "Gratidão", "Outro"];
  const GROUPS = [
    { id: "louvor", name: "Louvor", icon: "music", tint: "#e9c27f", when: "Quintas · 20h00", who: "Ricardo M.", txt: "Músicos e vozes que preparam a música dos cultos. Todos os níveis são bem-vindos." },
    { id: "jovens", name: "Jovens", icon: "flame", tint: "#ff8a5b", when: "Sextas · 20h30", who: "Inês e Tiago", txt: "Amizade, perguntas difíceis e fé no dia a dia, dos 15 aos 30 anos." },
    { id: "criancas", name: "Crianças", icon: "star", tint: "#ffd36e", when: "Domingos · 10h30", who: "Sara P.", txt: "Histórias, jogos e cuidado para os mais pequenos durante o culto." },
    { id: "social", name: "Ação social", icon: "hand", tint: "#7fe0c0", when: "Sábados · 10h00", who: "Paulo R.", txt: "Cabazes, apoio a famílias do bairro e visitas a quem está sozinho." },
    { id: "casais", name: "Casais", icon: "rings", tint: "#c9a7ff", when: "1.º sábado · 19h30", who: "Miguel e Joana", txt: "Jantar e conversa para casais, com temas práticos sobre a vida a dois." },
  ];
  const VERSE = { t: "O Senhor é o meu pastor; nada me faltará.", r: "Salmo 23:1" };

  /* ---------- peças comuns ---------- */
  const statusBar = () => `<div class="a-sb" aria-hidden="true"><span>9:41</span><span class="a-sb-r"><svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg><svg viewBox="0 0 26 12" class="bat"><rect x=".5" y=".5" width="22" height="11" rx="3.5" fill="none" stroke="currentColor" opacity=".45"/><rect x="2" y="2" width="16" height="8" rx="2"/><rect x="23.5" y="4" width="1.8" height="4" rx=".9" opacity=".45"/></svg></span></div>`;
  const cdBoxes = (t) => `<div class="a-cd" data-cd="${t}"><div><b>00</b><span>dias</span></div><div><b>00</b><span>horas</span></div><div><b>00</b><span>min</span></div><div><b>00</b><span>seg</span></div></div>`;
  const TABS = [["inicio", "Início", "home"], ["agenda", "Agenda", "cal"], ["oracao", "Oração", "pray"], ["grupos", "Grupos", "users"]];
  const tabBar = (active, live) => `<nav class="a-tabs" ${live ? 'aria-label="Separadores da app"' : 'aria-hidden="true"'}>${TABS.map(([id, l, ic]) => live
    ? `<button type="button" class="a-tab${id === active ? " on" : ""}" data-tab="${id}" data-sfx="tick" aria-pressed="${id === active}">${I(ic)}<span>${l}</span></button>`
    : `<span class="a-tab${id === active ? " on" : ""}">${I(ic)}<span>${l}</span></span>`).join("")}</nav>`;

  /* ---------- ecrãs dos mockups (só para ver) ---------- */
  function mock(i) {
    const n = nextService();
    if (i === 0) {
      const rest = EVENTS.filter((e) => e !== n).slice(0, 3);
      return `${statusBar()}<div class="a-scroll">
        <div class="a-head it"><div><small>Esta semana</small><b>Agenda</b></div><span class="a-av">${I("bell")}<i></i></span></div>
        <article class="a-hero it"><div class="a-hero-glow"></div>
          <span class="a-k"><i></i>Próximo culto</span><h4>${n.title}</h4><p>${fmtDay(n.at)} · ${hhmm(n.at)}</p>
          ${cdBoxes(n.at.getTime())}
          <span class="a-btn a-btn-gold pulse">Confirmar presença</span>
        </article>
        <div class="a-list it">${rest.map((e) => `<div class="a-row"><span class="a-date" style="--t:${TYPES[e.type].tint}"><small>${DOW3[e.at.getDay()]}</small><b>${e.at.getDate()}</b></span><div><b>${e.title}</b><small>${hhmm(e.at)} · ${TYPES[e.type].place}</small></div></div>`).join("")}</div>
      </div>${tabBar("agenda")}`;
    }
    if (i === 1) {
      return `${statusBar()}<div class="a-scroll">
        <div class="a-head it"><div><small>Mural</small><b>Oração</b></div><span class="a-av a-plus">${I("plus")}</span></div>
        ${SEED.slice(0, 3).map((p, k) => `<article class="a-prayer it${k === 0 ? " praying" : ""}"><header><span class="a-ini">${p.name ? p.name[0] : "·"}</span><b>${p.name || "Anónimo"}</b><span class="a-cat">${p.cat}</span></header><p>${p.text}</p><span class="a-pray-btn">${I("pray")}<span>Estou a orar</span><em>${p.base + (k === 0 ? 1 : 0)}</em></span></article>`).join("")}
      </div>${tabBar("oracao")}`;
    }
    if (i === 2) {
      return `${statusBar()}<div class="a-scroll">
        <div class="a-head it"><div><small>Onde servir</small><b>Grupos</b></div></div>
        <div class="a-ggrid it">${GROUPS.slice(0, 4).map((g, k) => `<div class="a-gtile${k === 1 ? " joined" : ""}" style="--t:${g.tint}"><span class="a-gico">${I(g.icon)}</span><b>${g.name}</b><small>${g.when}</small><span class="a-gj">${k === 1 ? I("check") + "A participar" : "Participar"}</span></div>`).join("")}</div>
        <div class="a-gwide it" style="--t:${GROUPS[4].tint}"><span class="a-gico">${I(GROUPS[4].icon)}</span><div><b>${GROUPS[4].name}</b><small>${GROUPS[4].when} · ${GROUPS[4].who}</small></div>${I("chev")}</div>
      </div>${tabBar("grupos")}`;
    }
    const d = new Date();
    return `<div class="a-lock">${statusBar()}<div class="a-lock-glow"></div>
      <div class="a-lock-time it"><small>${fmtDay(d)}</small><b>8:00</b></div>
      <div class="a-notes">
        <div class="a-note it"><span class="a-nic">${crossMark(16)}</span><div><header><b>Versículo do dia</b><small>agora</small></header><p>“${VERSE.t}” <em>${VERSE.r}</em></p></div></div>
        <div class="a-note it"><span class="a-nic">${crossMark(16)}</span><div><header><b>${n.title}</b><small>há 5 min</small></header><p>${DOW[n.at.getDay()]} às ${hhmm(n.at)}. Confirme a presença na app.</p></div></div>
        <div class="a-note it"><span class="a-nic">${crossMark(16)}</span><div><header><b>Mural de oração</b><small>há 1 h</small></header><p>Há um novo pedido de oração da comunidade.</p></div></div>
      </div><span class="a-home" aria-hidden="true"></span></div>`;
  }

  /* ---------- protótipo clicável ---------- */
  const KEY = "nesp-app-v2";
  const DEF = () => ({ rsvp: {}, praying: {}, posts: [], groups: {}, done: {} });
  let S = DEF();
  try { const raw = JSON.parse(localStorage.getItem(KEY) || "null"); if (raw && typeof raw === "object") S = Object.assign(DEF(), raw); } catch { /* sem armazenamento */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ok */ } };
  const done = (k) => { if (!S.done[k]) { S.done[k] = 1; save(); } document.dispatchEvent(new CustomEvent("nesp:done", { detail: k })); };
  const sfx = (n) => { try { window.SFX && SFX.play(n); } catch { /* ok */ } };
  const buzz = () => { try { navigator.vibrate && navigator.vibrate(8); } catch { /* ok */ } };

  function mountApp(root) {
    let tab = "inicio", cat = "Saúde", anon = false;
    root.innerHTML = `${statusBar()}
      <div class="a-views">${TABS.map(([id]) => `<section class="a-view${id === tab ? " on" : ""}" data-view="${id}" aria-label="${id}"></section>`).join("")}</div>
      <div class="a-navwrap"></div>
      <div class="a-island" role="status" aria-live="polite"><span class="a-isl-in"></span></div>
      <div class="a-sheet-wrap" aria-hidden="true"><div class="a-sheet-bg" data-close></div><div class="a-sheet" role="dialog" aria-modal="true" aria-label="Novo pedido de oração"></div></div>`;
    const $ = (s) => root.querySelector(s);
    const going = (e) => e.base + (S.rsvp[e.id] ? 1 : 0);

    function vInicio() {
      const n = nextService(), on = !!S.rsvp[n.id];
      const soon = EVENTS.filter((e) => e !== n).slice(0, 2);
      const h = new Date().getHours();
      return `<div class="a-scroll">
        <div class="a-head"><div><small>${h < 13 ? "Bom dia" : h < 20 ? "Boa tarde" : "Boa noite"}</small><b>Nova Esperança</b></div><span class="a-av">${crossMark(18)}</span></div>
        <article class="a-hero"><div class="a-hero-glow"></div>
          <span class="a-k"><i></i>${n.at <= new Date() ? "A decorrer agora" : "Próximo culto"}</span><h4>${n.title}</h4><p>${fmtDay(n.at)} · ${hhmm(n.at)}<br>${TYPES[n.type].place}</p>
          ${cdBoxes(n.at.getTime())}
          <button type="button" class="a-btn ${on ? "a-btn-ok" : "a-btn-gold"}" data-rsvp="${n.id}">${on ? I("check") + "Presença confirmada" : "Confirmar presença"}</button>
          <small class="a-ex">${going(n)} confirmações · número de exemplo</small>
        </article>
        <div class="a-verse"><small>${I("sun")} Versículo do dia</small><p>“${VERSE.t}”</p><span>${VERSE.r}</span></div>
        <div class="a-sec"><b>A seguir</b><button type="button" data-tab="agenda">Ver tudo</button></div>
        <div class="a-list">${soon.map(row).join("")}</div>
      </div>`;
    }
    function row(e) {
      const on = !!S.rsvp[e.id];
      return `<div class="a-row"><span class="a-date" style="--t:${TYPES[e.type].tint}"><small>${DOW3[e.at.getDay()]}</small><b>${e.at.getDate()}</b></span><div><b>${e.title}</b><small>${hhmm(e.at)} · ${TYPES[e.type].place}</small></div><button type="button" class="a-go${on ? " on" : ""}" data-rsvp="${e.id}" aria-label="${on ? "Cancelar presença" : "Confirmar presença"} em ${e.title}">${on ? I("check") : I("plus")}</button></div>`;
    }
    function vAgenda() {
      return `<div class="a-scroll"><div class="a-head"><div><small>Próximas duas semanas</small><b>Agenda</b></div></div>
        <div class="a-list">${EVENTS.map(row).join("")}</div>
        <p class="a-foot">Toque em + para confirmar presença.</p></div>`;
    }
    function vOracao() {
      const all = [...S.posts, ...SEED];
      return `<div class="a-scroll"><div class="a-head"><div><small>Mural</small><b>Oração</b></div><button type="button" class="a-av a-plus" data-compose aria-label="Novo pedido de oração">${I("plus")}</button></div>
        <button type="button" class="a-compose" data-compose><span>${I("pray")}</span>Partilhar um pedido de oração…</button>
        ${all.map((p) => { const on = !!S.praying[p.id]; return `<article class="a-prayer${on ? " praying" : ""}${p.fresh ? " fresh" : ""}"><header><span class="a-ini">${p.name ? esc(p.name[0]) : "·"}</span><b>${p.name ? esc(p.name) : "Anónimo"}</b><span class="a-cat">${esc(p.cat)}</span><small>${p.ago}</small></header><p>${esc(p.text)}</p><button type="button" class="a-pray-btn" data-pray="${p.id}" aria-pressed="${on}">${I("pray")}<span>${on ? "A orar" : "Estou a orar"}</span><em>${(p.base || 0) + (on ? 1 : 0)}</em></button></article>`; }).join("")}
        <p class="a-foot">Contagens de exemplo.</p></div>`;
    }
    function vGrupos() {
      return `<div class="a-scroll"><div class="a-head"><div><small>Onde servir</small><b>Grupos</b></div></div>
        ${GROUPS.map((g) => { const on = !!S.groups[g.id]; return `<article class="a-group${on ? " joined" : ""}" style="--t:${g.tint}"><span class="a-gico">${I(g.icon)}</span><div class="a-gtx"><b>${g.name}</b><small>${g.when} · ${g.who}</small><p>${g.txt}</p></div><button type="button" class="a-join" data-join="${g.id}" aria-pressed="${on}">${on ? I("check") + "A participar" : "Participar"}</button></article>`; }).join("")}</div>`;
    }
    const VIEWS = { inicio: vInicio, agenda: vAgenda, oracao: vOracao, grupos: vGrupos };
    function render(id, keepScroll) {
      const v = root.querySelector(`[data-view="${id}"]`);
      const sc = v.querySelector(".a-scroll"), top = sc ? sc.scrollTop : 0;
      v.innerHTML = VIEWS[id]();
      if (keepScroll) { const n = v.querySelector(".a-scroll"); if (n) n.scrollTop = top; }
    }
    function go(id) {
      if (id === tab) { const sc = root.querySelector(`[data-view="${id}"] .a-scroll`); if (sc) sc.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); return; }
      const order = TABS.map((t) => t[0]), dir = order.indexOf(id) > order.indexOf(tab) ? 1 : -1;
      const from = root.querySelector(`[data-view="${tab}"]`), to = root.querySelector(`[data-view="${id}"]`);
      tab = id; render(id);
      to.style.setProperty("--dir", dir); from.style.setProperty("--dir", -dir);
      from.classList.remove("on"); to.classList.add("on");
      $(".a-navwrap").innerHTML = tabBar(tab, true);
    }
    let islT;
    function island(msg, icon = "check") {
      const el = $(".a-island");
      $(".a-isl-in").innerHTML = I(icon) + `<span>${msg}</span>`;
      el.classList.remove("on"); void el.offsetWidth; el.classList.add("on");
      clearTimeout(islT); islT = setTimeout(() => el.classList.remove("on"), 2400);
    }
    function burst(host) {
      if (reduce || !host) return;
      const b = document.createElement("span"); b.className = "a-burst";
      for (let i = 0; i < 12; i++) { const d = document.createElement("i"); d.style.setProperty("--a", i * 30 + "deg"); d.style.setProperty("--d", 34 + (i % 3) * 12 + "px"); b.appendChild(d); }
      host.appendChild(b); setTimeout(() => b.remove(), 900);
    }
    function sheet(open) {
      const w = $(".a-sheet-wrap");
      if (open) {
        $(".a-sheet").innerHTML = `<div class="a-grab"></div><div class="a-sh-h"><b>Novo pedido</b><button type="button" class="a-x" data-close aria-label="Fechar">${I("x")}</button></div>
          <label class="a-lbl" for="nesp-txt">O seu pedido</label>
          <textarea id="nesp-txt" maxlength="220" rows="4" placeholder="Escreva aqui o seu pedido de oração…"></textarea>
          <div class="a-cats" role="group" aria-label="Categoria">${CATS.map((c) => `<button type="button" class="a-chip${c === cat ? " on" : ""}" data-cat="${c}">${c}</button>`).join("")}</div>
          <button type="button" class="a-toggle${anon ? " on" : ""}" data-anon aria-pressed="${anon}"><span class="a-sw"><i></i></span>Publicar em anónimo</button>
          <button type="button" class="a-btn a-btn-gold a-pub" data-publish>${I("send")}Publicar no mural</button>`;
        w.classList.add("on"); w.setAttribute("aria-hidden", "false");
        setTimeout(() => { const t = $("#nesp-txt"); if (t && matchMedia("(hover: hover)").matches) t.focus({ preventScroll: true }); }, 380);
      } else { w.classList.remove("on"); w.setAttribute("aria-hidden", "true"); }
    }

    root.addEventListener("click", (e) => {
      const t = e.target.closest("button, [data-close]"); if (!t || !root.contains(t)) return;
      if (t.dataset.tab) { go(t.dataset.tab); return; }
      if (t.dataset.rsvp) {
        const id = t.dataset.rsvp, ev = EVENTS.find((x) => x.id === id);
        S.rsvp[id] = !S.rsvp[id]; if (!S.rsvp[id]) delete S.rsvp[id]; save();
        if (S.rsvp[id]) { island(`Até ${DOW[ev.at.getDay()].toLowerCase()}, às ${hhmm(ev.at)}!`); burst(t); sfx("chime"); buzz(); done("rsvp"); }
        else island("Presença cancelada", "x");
        render(tab, true); return;
      }
      if (t.dataset.pray) {
        const id = t.dataset.pray; S.praying[id] = !S.praying[id]; if (!S.praying[id]) delete S.praying[id]; save();
        if (S.praying[id]) { island("Obrigado por orar", "pray"); sfx("select"); buzz(); done("pray"); }
        render("oracao", true);
        const nb = root.querySelector(`[data-pray="${id}"]`); if (nb && S.praying[id]) { nb.classList.add("pop"); burst(nb); }
        return;
      }
      if (t.dataset.join) {
        const g = GROUPS.find((x) => x.id === t.dataset.join); S.groups[g.id] = !S.groups[g.id]; if (!S.groups[g.id]) delete S.groups[g.id]; save();
        if (S.groups[g.id]) { island(`Bem-vindo(a) ao grupo ${g.name}`, "users"); sfx("chime"); buzz(); done("join"); }
        render("grupos", true);
        const nb = root.querySelector(`[data-join="${g.id}"]`); if (nb && S.groups[g.id]) burst(nb);
        return;
      }
      if (t.hasAttribute("data-compose")) { sheet(true); sfx("whoosh"); return; }
      if (t.hasAttribute("data-close")) { sheet(false); return; }
      if (t.dataset.cat) { cat = t.dataset.cat; root.querySelectorAll(".a-chip").forEach((c) => c.classList.toggle("on", c.dataset.cat === cat)); return; }
      if (t.hasAttribute("data-anon")) { anon = !anon; t.classList.toggle("on", anon); t.setAttribute("aria-pressed", anon); return; }
      if (t.hasAttribute("data-publish")) {
        const ta = $("#nesp-txt"), txt = (ta.value || "").trim();
        if (txt.length < 4) { ta.classList.remove("shake"); void ta.offsetWidth; ta.classList.add("shake"); ta.placeholder = "Escreva pelo menos uma frase curta."; return; }
        S.posts.unshift({ id: "u" + Date.now(), name: anon ? "" : "Eu", cat, text: txt, ago: "agora", base: 0 });
        S.posts = S.posts.slice(0, 6); save();
        sheet(false); render("oracao");
        const first = root.querySelector('[data-view="oracao"] .a-prayer'); if (first) first.classList.add("fresh");
        island("Pedido publicado no mural", "send"); sfx("chime"); done("post");
      }
    });

    function boot() { tab = "inicio"; TABS.forEach(([id]) => render(id)); root.querySelectorAll(".a-view").forEach((v) => v.classList.toggle("on", v.dataset.view === tab)); $(".a-navwrap").innerHTML = tabBar(tab, true); }
    boot();
    return {
      reset() { S = DEF(); save(); boot(); island("Protótipo reposto", "check"); document.dispatchEvent(new CustomEvent("nesp:reset")); },
      done: () => S.done,
    };
  }

  window.NESP = { mock, mountApp, nextService, VERSE };
})();
