/* Sons FX do portfólio: sintetizados no navegador (Web Audio), sem ficheiros.
   Suaves e variados: o mesmo elemento não toca duas vezes seguidas, volume baixo.
   O som só começa depois do primeiro toque (regra dos navegadores). Botão "Som" liga/desliga e fica lembrado. */
(function () {
  const KEY = "cv-sound";
  let on = true;
  try { on = localStorage.getItem(KEY) !== "off"; } catch { /* ok */ }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ctx = null, master = null, unlocked = false, lastEl = null, lastAt = 0;

  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.55;
    // um pouco de "sala" (eco curtinho) para soar mais rico
    const delay = ctx.createDelay(); delay.delayTime.value = 0.09;
    const fb = ctx.createGain(); fb.gain.value = 0.18;
    const wet = ctx.createGain(); wet.gain.value = 0.22;
    master.connect(ctx.destination);
    master.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(ctx.destination);
    return ctx;
  }
  const rnd = (a, b) => a + Math.random() * (b - a);

  function tone({ f = 600, type = "sine", dur = 0.12, vol = 0.12, attack = 0.004, glide = 0, at = 0 }) {
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f * glide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  let noiseBuf = null;
  function noise({ dur = 0.5, vol = 0.08, f0 = 400, f1 = 3000, q = 0.8, at = 0 }) {
    const t = ctx.currentTime + at;
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = q;
    bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.7);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp); bp.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
  }

  // escala pentatónica: qualquer combinação soa bem
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const pick = () => SCALE[Math.floor(Math.random() * SCALE.length)];

  const SOUNDS = {
    hover: () => tone({ f: pick() * 2, type: "sine", dur: 0.07, vol: 0.025, attack: 0.002 }),
    click: () => { const f = pick(); tone({ f, type: "triangle", dur: 0.16, vol: 0.07 }); tone({ f: f * 1.5, type: "sine", dur: 0.22, vol: 0.035, at: 0.03 }); },
    whoosh: () => noise({ dur: rnd(0.55, 0.75), vol: 0.06, f0: rnd(250, 400), f1: rnd(2200, 3200) }),
    enter: () => { noise({ dur: 0.9, vol: 0.09, f0: 300, f1: 4200, q: 0.6 }); [0, 0.12, 0.24].forEach((at, i) => tone({ f: SCALE[i * 2], type: "sine", dur: 0.6, vol: 0.05, at: 0.25 + at })); },
    chime: () => { tone({ f: 659.25, dur: 0.9, vol: 0.06 }); tone({ f: 987.77, dur: 1.1, vol: 0.045, at: 0.09 }); tone({ f: 1318.5, dur: 1.3, vol: 0.03, at: 0.18 }); },
    tick: () => tone({ f: rnd(1800, 2400), type: "square", dur: 0.018, vol: 0.012, attack: 0.001 }),
    select: () => { tone({ f: 880, type: "sine", dur: 0.18, vol: 0.06 }); tone({ f: 1318.5, type: "sine", dur: 0.25, vol: 0.04, at: 0.06 }); },
  };

  function play(name, el) {
    if (!on || !unlocked || reduce && name !== "click") return;
    if (!init()) return;
    if (ctx.state === "suspended") ctx.resume();
    const now = performance.now();
    // não repete no mesmo elemento logo a seguir, nem em rajada
    if (el && el === lastEl && now - lastAt < 900 && (name === "hover" || name === "click")) return;
    if (now - lastAt < 40) return;
    lastEl = el || null; lastAt = now;
    SOUNDS[name]?.();
  }

  // desbloqueio no primeiro toque
  const unlock = () => { unlocked = true; if (init() && ctx.state === "suspended") ctx.resume(); };
  addEventListener("pointerdown", unlock, { once: true, capture: true });
  addEventListener("keydown", unlock, { once: true, capture: true });

  // botão Som (liga/desliga)
  function mountToggle() {
    const host = document.querySelector("[data-sound-host]");
    if (!host) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "sound-toggle";
    const paint = () => { b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? "Desligar o som" : "Ligar o som"); b.innerHTML = `<span class="st-bars${on ? " on" : ""}"><i></i><i></i><i></i><i></i></span><span class="st-lbl">Som ${on ? "on" : "off"}</span>`; };
    paint();
    b.addEventListener("click", () => { on = !on; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* ok */ } paint(); if (on) { unlocked = true; play("select"); } });
    host.prepend(b);
  }

  // ligações automáticas: passar o rato em botões e links, tocar
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  document.addEventListener("pointerover", (e) => {
    if (!fine) return;
    const el = e.target.closest("a, button, [data-sfx-hover]");
    if (el && !el.contains(e.relatedTarget)) play("hover", el);
  });
  document.addEventListener("click", (e) => {
    const el = e.target.closest("a, button, [data-sfx]");
    if (!el || el.classList.contains("sound-toggle")) return;
    play(el.dataset.sfx || "click", el);
  }, true);

  window.SFX = { play, get on() { return on; } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountToggle); else mountToggle();
})();
