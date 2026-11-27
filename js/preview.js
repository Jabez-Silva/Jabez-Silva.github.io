// Prévia do app no topo: o diagnóstico roda, um item é corrigido e a nota sobe.
// O HTML já traz o estado final (sem JS ou com movimento reduzido, é isso que aparece).

const CIRC = 2 * Math.PI * 46; // r=46 no SVG do anel
const easeOut = (t) => 1 - Math.pow(1 - t, 4); // próximo de cubic-bezier(0.23,1,0.32,1)

export function mountPreview(root, { autoplay = true } = {}) {
  const ring = root.querySelector("[data-p-ring]");
  const arc = ring.querySelector(".val");
  const num = root.querySelector("[data-p-score]");
  const state = root.querySelector("[data-p-state]");
  const checks = [...root.querySelectorAll("[data-p-checks] .check")];
  const fixable = root.querySelector("[data-fixable]");
  const fixBtn = fixable.querySelector(".fix");
  const replay = root.querySelector("[data-p-replay]");

  let timers = [];
  let raf = 0;
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));

  const setScore = (v) => {
    arc.style.strokeDashoffset = String(CIRC - (CIRC * v) / 100);
    num.textContent = String(Math.round(v));
  };

  const tweenScore = (from, to, ms) => {
    cancelAnimationFrame(raf);
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      setScore(from + (to - from) * easeOut(t));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  const reset = () => {
    timers.forEach(clearTimeout);
    timers = [];
    cancelAnimationFrame(raf);
  };

  function showFinal() {
    reset();
    root.classList.remove("is-start");
    checks.forEach((c) => (c.style.transitionDelay = ""));
    fixable.dataset.s = "ok";
    fixBtn.classList.remove("is-pressed");
    setScore(78);
    state.textContent = "Diagnóstico concluído";
    replay.classList.add("is-visible");
  }

  function play() {
    reset();
    replay.classList.remove("is-visible");
    // Estado inicial, sem transição.
    root.classList.add("is-start");
    fixable.dataset.s = "warn";
    setScore(0);
    state.textContent = "Analisando o seu PC…";

    // Itens entram em onda (60ms entre si), a nota sobe junto.
    at(250, () => {
      checks.forEach((c, i) => (c.style.transitionDelay = `${i * 60}ms`));
      root.classList.remove("is-start");
      tweenScore(0, 62, 1100);
    });
    at(1500, () => {
      checks.forEach((c) => (c.style.transitionDelay = ""));
      state.textContent = "3 itens para corrigir";
    });
    // Clique no "Corrigir" do primeiro item.
    at(2300, () => fixBtn.classList.add("is-pressed"));
    at(2460, () => {
      fixBtn.classList.remove("is-pressed");
      fixable.dataset.s = "ok";
      state.textContent = "Corrigido: timer do Windows";
    });
    at(2650, () => tweenScore(62, 78, 750));
    at(3600, () => {
      state.textContent = "Diagnóstico concluído";
      replay.classList.add("is-visible");
    });
  }

  replay.addEventListener("click", play);

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !autoplay) {
    showFinal();
  } else {
    // Começa depois da entrada do topo e só com a aba visível.
    const start = () => setTimeout(play, 450);
    if (document.visibilityState === "visible") start();
    else document.addEventListener("visibilitychange", start, { once: true });
  }

  return { play, showFinal };
}
