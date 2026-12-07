// Seção Modo Jogo: a chave liga/desliga a ilustração dos núcleos.
// Ao aparecer na tela pela primeira vez, liga sozinha uma vez para mostrar a diferença.

export function mountGameMode(root) {
  const sw = root.querySelector("[data-gm-switch]");
  const state = root.querySelector("[data-gm-state]");
  if (!sw) return;
  let touched = false;

  const set = (on) => {
    root.classList.toggle("is-on", on);
    sw.setAttribute("aria-checked", String(on));
    if (state) state.textContent = on ? "Ligado · CS2 aberto" : "Desligado";
  };
  sw.addEventListener("click", () => {
    touched = true;
    set(sw.getAttribute("aria-checked") !== "true");
  });

  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      setTimeout(() => { if (!touched) set(true); }, 900);
    },
    { rootMargin: "0px 0px -35% 0px" }
  );
  io.observe(root.querySelector("[data-cores]") ?? root);
}
