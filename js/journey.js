// Percurso "Como funciona": a janela do app fica fixa (desktop e celular) e troca de tela conforme a etapa em foco.
// A janela tem tamanho de projeto 640×440 e é escalada para caber. Sem JS, cada etapa mostra a própria tela.

const DESIGN_W = 640;

export function mountJourney(section) {
  const steps = [...section.querySelectorAll("[data-step]")];
  const holder = section.querySelector("[data-stage-screens]");
  const fit = section.querySelector("[data-stage-fit]");
  const app = fit?.querySelector(".stage-app");
  const railItems = [...section.querySelectorAll("[data-stage-rail] span")];
  const railInd = section.querySelector("[data-rail-ind]");
  const bars = [...section.querySelectorAll("[data-stage-bars] i")];
  const num = section.querySelector("[data-stage-num]");
  if (!steps.length || !holder || !fit || !app) return;

  // Escala a janela para a largura disponível.
  const scale = () => (app.style.transform = `scale(${fit.clientWidth / DESIGN_W})`);
  new ResizeObserver(scale).observe(fit);
  scale();

  // Copia a tela de cada etapa para o palco.
  const screens = steps.map((step, i) => {
    const src = step.querySelector("[data-screen-src]");
    const screen = document.createElement("div");
    screen.className = "screen" + (i === 0 ? " is-on" : "");
    screen.innerHTML = src ? src.innerHTML : "";
    holder.appendChild(screen);
    return screen;
  });

  let current = -1;
  const activate = (i) => {
    if (i === current || i < 0) return;
    current = i;
    steps.forEach((s, j) => s.classList.toggle("is-active", j === i));
    screens.forEach((s, j) => {
      s.classList.toggle("is-on", j === i);
      s.classList.toggle("is-past", j < i); // as anteriores saem para cima; as próximas esperam embaixo
    });
    railItems.forEach((r, j) => r.classList.toggle("on", j === i));
    if (railInd) railInd.style.transform = `translateY(${i * 40}px)`;
    bars.forEach((b, j) => b.classList.toggle("is-done", j <= i));
    if (num) num.textContent = String(i + 1).padStart(2, "0");
  };
  activate(0);

  // A etapa ativa é a que cruza a faixa de leitura: centro no desktop, parte de baixo no celular (o palco ocupa o topo).
  let io;
  const observe = () => {
    io?.disconnect();
    const mobile = matchMedia("(max-width: 899px)").matches;
    io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) activate(steps.indexOf(e.target));
      },
      { rootMargin: mobile ? "-62% 0px -30% 0px" : "-45% 0px -45% 0px" }
    );
    steps.forEach((s) => io.observe(s));
  };
  matchMedia("(max-width: 899px)").addEventListener("change", observe);
  observe();
}
