// Movimento do site: GSAP + ScrollTrigger + SplitText (jsDelivr) e rolagem suave com Lenis.
// Regras: só transform/opacity; tudo legível sem JS, sem CDN ou com movimento reduzido (o <head> só põe .motion
// quando vai animar, e aqui tiramos se as bibliotecas não chegaram).

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

export function mountFx({ onIntroDone } = {}) {
  const { gsap, ScrollTrigger, SplitText, Lenis } = window;
  const head = $("[data-head]");
  const progress = $("[data-progress]");

  if (!gsap || !ScrollTrigger || !root.classList.contains("motion")) {
    root.classList.remove("motion", "intro");
    root.classList.add("no-fx");
    mountBasicHeader(head, progress);
    onIntroDone?.();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  if (SplitText) gsap.registerPlugin(SplitText);
  const ease = "expo.out";
  const small = matchMedia("(max-width: 768px)").matches; // celular: entrada mais leve

  // ---------- Rolagem suave ----------
  let lenis = null;
  if (Lenis) {
    lenis = new Lenis({ lerp: 0.1, anchors: { offset: -72 } });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
  }

  // ---------- Cabeçalho: some ao descer, volta ao subir; barra de progresso ----------
  ScrollTrigger.create({
    start: 0, end: "max",
    onUpdate(self) {
      const y = self.scroll();
      head.classList.toggle("is-scrolled", y > 24);
      head.classList.toggle("is-hidden", self.direction === 1 && y > 500);
      if (progress) progress.style.transform = `scaleX(${self.progress})`;
    },
  });

  // ---------- Fundo: as luzes andam devagar com a página ----------
  const [g1, g2] = $$("[data-glow]");
  const bgScroll = { trigger: document.body, start: 0, end: "max", scrub: 1.5 };
  if (g1) gsap.to(g1, { xPercent: 40, yPercent: 90, ease: "none", scrollTrigger: bgScroll });
  if (g2) gsap.to(g2, { xPercent: -50, yPercent: 120, ease: "none", scrollTrigger: { ...bgScroll } });

  // ---------- Títulos por linha (máscara) ----------
  const splitLines = (el) => {
    if (!SplitText) { gsap.set(el, { visibility: "visible" }); return null; }
    const s = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "split-line" });
    gsap.set(el, { visibility: "visible" });
    return s;
  };

  // ---------- Topo ----------
  const hero = $("[data-hero]");
  const heroTitle = $('[data-split="hero"]');
  const heroTl = gsap.timeline({ paused: true });
  if (heroTitle) {
    if (SplitText) {
      const s = SplitText.create(heroTitle, { type: small ? "lines" : "lines,chars", mask: "lines", linesClass: "split-line" });
      gsap.set(heroTitle, { visibility: "visible" });
      // Letra em movimento sai do recorte do degradê do pai e fica invisível até a animação acabar.
      // Por isso cada letra leva a própria fatia do degradê; ao terminar, o texto volta ao original.
      if (!small) {
        const slices = s.chars.filter((c) => c.closest(".grad")).map((c) => {
          const g = c.closest(".grad").getBoundingClientRect(), r = c.getBoundingClientRect();
          return [c, g.width, g.left - r.left];
        });
        slices.forEach(([c, w, x]) => Object.assign(c.style, {
          backgroundImage: "var(--grad)", backgroundSize: `${w}px 100%`, backgroundPosition: `${x}px 0`, backgroundRepeat: "no-repeat",
          webkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
          paddingBottom: ".2em", marginBottom: "-.2em", // o degradê cobre a perna do "g" e do "p"
        }));
      }
      // No celular sobem 2 ou 3 linhas inteiras, em vez de uma camada por letra.
      if (small) heroTl.from(s.lines, { yPercent: 110, duration: 1, ease, stagger: 0.09, onComplete: () => s.revert() }, 0);
      else heroTl.from(s.chars, { yPercent: 115, rotate: 6, duration: 1.2, ease, stagger: 0.022, onComplete: () => s.revert() }, 0);
    } else {
      gsap.set(heroTitle, { visibility: "visible" });
    }
  }
  // Começa em .01 (não se vê, mas já fica pintado), para não pintar tudo na hora de entrar.
  heroTl.fromTo($$("[data-fade]", hero), { opacity: 0.01, y: 26 }, { opacity: 1, y: 0, duration: 1, ease, stagger: 0.09 }, 0.35);
  const stage = $(".hero-stage", hero);
  // No celular a janela já fica pintada atrás da cortina: aparecer do zero ali era parte da travada.
  if (stage && !small) heroTl.from(stage, { y: 140, autoAlpha: 0, duration: 1.5, ease }, 0.55);

  // A janela do app chega inclinada e endireita com a rolagem.
  const win = $("[data-hero-window]");
  if (win) {
    const mm = gsap.matchMedia();
    mm.add({ big: "(min-width: 769px)", small: "(max-width: 768px)" }, (ctx) => {
      const tilt = ctx.conditions.big ? 26 : 14;
      gsap.fromTo(win, { rotateX: tilt, scale: ctx.conditions.big ? 0.9 : 0.96 }, {
        rotateX: 0, scale: 1, ease: "none",
        scrollTrigger: { trigger: stage, start: "top 92%", end: "top 18%", scrub: 1 },
      });
    });
  }

  // ---------- Abertura (uma vez por sessão) ----------
  // A prévia e o núcleo só começam quando o texto do topo terminou de entrar.
  heroTl.eventCallback("onComplete", () => onIntroDone?.());
  const startHero = () => heroTl.play();
  const runIntro = () => {
    if (!root.classList.contains("intro")) { lenis?.start(); startHero(); return; }
    const counter = { v: 0 };
    const count = $("[data-loader-count]");
    gsap.timeline({
      onComplete() {
        root.classList.remove("intro");
        try { sessionStorage.setItem("nx-intro", "1"); } catch {}
        lenis?.start();
      },
    })
      .to(counter, { v: 100, duration: 1.1, ease: "power2.inOut", onUpdate: () => (count.textContent = String(Math.round(counter.v)).padStart(3, "0")) })
      .to("[data-loader-bar]", { scaleX: 1, duration: 1.1, ease: "power2.inOut" }, 0)
      .to(".loader-in", { opacity: 0.01, duration: 0.4, ease: "power2.in" }, ">-0.05")
      .to("[data-loader]", { yPercent: -100, duration: 0.9, ease: "expo.inOut" }, ">-0.1")
      .add(startHero, small ? "<0.6" : "<0.35");
  };

  // ---------- Faixa: rola sozinha e acelera/inclina com a velocidade da rolagem ----------
  const track = $("[data-ticker-track]");
  if (track) {
    const loop = gsap.to(track, { xPercent: -50, duration: 50, ease: "none", repeat: -1 });
    const skewTo = gsap.quickTo(track, "skewX", { duration: 0.5, ease: "power3" });
    let settle;
    ScrollTrigger.create({
      onUpdate(self) {
        const v = self.getVelocity();
        const boost = gsap.utils.clamp(1, 7, 1 + Math.abs(v) / 350) * (self.direction === -1 ? -1 : 1);
        gsap.to(loop, { timeScale: boost, duration: 0.2, overwrite: true });
        skewTo(gsap.utils.clamp(-7, 7, v / -400));
        clearTimeout(settle);
        settle = setTimeout(() => { gsap.to(loop, { timeScale: 1, duration: 1.2, ease: "power2.out", overwrite: true }); skewTo(0); }, 120);
      },
    });
  }

  // ---------- Declaração: acende palavra por palavra ----------
  const statement = $("[data-statement]");
  if (statement && SplitText) {
    const p = $("p", statement);
    const s = SplitText.create(p, { type: "words", wordsClass: "word" });
    statement.classList.add("is-fx");
    gsap.to(s.words, { opacity: 1, ease: "none", stagger: 0.1,
      scrollTrigger: { trigger: p, start: "top 82%", end: "bottom 42%", scrub: 0.6 } });
  }

  // Entradas reversíveis: tocam ao descer até o elemento e se desfazem ao voltar para cima dele,
  // para tocar de novo na próxima passagem.
  const replay = { toggleActions: "play none none reverse" };

  // ---------- Títulos das seções ----------
  $$("[data-split]:not([data-split='hero'])").forEach((h) => {
    const s = splitLines(h);
    if (!s) return;
    gsap.from(s.lines, { yPercent: 110, duration: 1.1, ease, stagger: 0.1,
      scrollTrigger: { trigger: h, start: "top 86%", ...replay } });
  });

  // ---------- Blocos que aparecem ----------
  $$("[data-fade]").filter((el) => !hero.contains(el)).forEach((el) => {
    gsap.fromTo(el, { autoAlpha: 0, y: 48 }, { autoAlpha: 1, y: 0, duration: 1.1, ease,
      scrollTrigger: { trigger: el, start: "top 88%", ...replay } });
  });
  $$("[data-stagger]").forEach((group) => {
    gsap.from(group.children, { autoAlpha: 0, y: 64, duration: 1.1, ease, stagger: 0.12,
      scrollTrigger: { trigger: group, start: "top 85%", ...replay } });
  });

  // Passos do CS2: a linha se desenha com a rolagem e os passos entram em sequência.
  const flow = $("[data-flow]");
  if (flow) {
    gsap.to("[data-flow-line]", { scaleX: 1, ease: "none", scrollTrigger: { trigger: flow, start: "top 85%", end: "top 45%", scrub: 0.8 } });
    gsap.from($$("li", flow), { autoAlpha: 0, y: 40, duration: 0.9, ease, stagger: 0.12, scrollTrigger: { trigger: flow, start: "top 85%", ...replay } });
  }

  // Honestidade: as linhas sobem e o "+300 FPS" é riscado enquanto a frase está na faixa central da tela.
  // Saiu por cima ou por baixo, o risco se desfaz; voltou, ele risca de novo.
  const honest = $("[data-honest]");
  if (honest) {
    const s = splitLines(honest);
    if (s) gsap.from(s.lines, { yPercent: 110, duration: 1.2, ease, stagger: 0.12,
      scrollTrigger: { trigger: honest, start: "top 85%", ...replay } });
    const strike = $("[data-strike]", honest);
    if (strike) ScrollTrigger.create({ trigger: strike, start: "top 78%", end: "bottom 22%",
      onToggle: (self) => strike.classList.toggle("is-in", self.isActive) });
  }

  // Rodapé: o NEXUS gigante sobe com a rolagem.
  const big = $("[data-foot-big]");
  if (big) gsap.from(big, { yPercent: 45, ease: "none", scrollTrigger: { trigger: big, start: "top bottom", end: "bottom bottom", scrub: 1 } });

  // ---------- Perguntas: abrir e fechar com altura animada ----------
  $$("[data-faq] details").forEach((d) => {
    const summary = $("summary", d);
    const body = $("p", d);
    summary.addEventListener("click", (e) => {
      e.preventDefault();
      if (d.open) {
        gsap.to(body, { height: 0, autoAlpha: 0, duration: 0.45, ease: "expo.out", onComplete: () => { d.open = false; gsap.set(body, { clearProps: "all" }); } });
      } else {
        d.open = true;
        gsap.fromTo(body, { height: 0, autoAlpha: 0, overflow: "hidden" }, { height: "auto", autoAlpha: 1, duration: 0.6, ease, clearProps: "height,overflow" });
      }
    });
  });

  // ---------- Só com mouse: cursor, botões magnéticos e luz nos cards ----------
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    mountCursor(gsap);
    $$("[data-magnetic]").forEach((el) => {
      const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.28);
        yTo((e.clientY - r.top - r.height / 2) * 0.4);
      });
      el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
    });
    $$("[data-spot]").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    });
  }

  // Fontes mudam alturas: recalcula os gatilhos depois que carregam.
  const fonts = document.fonts?.ready ?? Promise.resolve();
  if (root.classList.contains("intro")) {
    // O contador só anda depois de todo o trabalho pesado (fontes, medidas, primeira pintura),
    // para o 100% significar "pronto". Se as fontes demorarem, segue depois de 1,5 s.
    lenis?.stop();
    Promise.race([fonts, new Promise((r) => setTimeout(r, 1500))]).then(() => {
      ScrollTrigger.refresh();
      requestAnimationFrame(() => requestAnimationFrame(runIntro));
    });
  } else {
    runIntro();
  }
  fonts.then(() => ScrollTrigger.refresh());
}

function mountCursor(gsap) {
  const cursor = $("[data-cursor]");
  if (!cursor) return;
  root.classList.add("has-cursor");
  const dot = $(".cursor-dot", cursor);
  const ring = $(".cursor-ring", cursor);
  const dx = gsap.quickTo(dot, "x", { duration: 0.08 }), dy = gsap.quickTo(dot, "y", { duration: 0.08 });
  const rx = gsap.quickTo(ring, "x", { duration: 0.45, ease: "power3" }), ry = gsap.quickTo(ring, "y", { duration: 0.45, ease: "power3" });
  gsap.set(cursor, { autoAlpha: 0 });
  addEventListener("pointermove", (e) => {
    gsap.to(cursor, { autoAlpha: 1, duration: 0.3, overwrite: "auto" });
    dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
  }, { passive: true });
  document.addEventListener("pointerleave", () => gsap.to(cursor, { autoAlpha: 0, duration: 0.3 }));
  document.addEventListener("pointerover", (e) => {
    cursor.classList.toggle("is-hover", !!e.target.closest("a, button, summary, [role='switch']"));
  });
}

// Sem GSAP: cabeçalho e barra de progresso com um ouvinte simples.
function mountBasicHeader(head, progress) {
  const onScroll = () => {
    head.classList.toggle("is-scrolled", scrollY > 24);
    const max = document.documentElement.scrollHeight - innerHeight;
    if (progress) progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}
