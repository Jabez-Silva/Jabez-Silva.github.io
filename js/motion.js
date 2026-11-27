// Movimento ligado à rolagem e ao mouse, num único laço de quadros.
// Só escreve transform/variáveis no próprio elemento; para quando nada muda.

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function mountMotion({ progressBar, tilt }) {
  // Valores atuais (suavizados) e alvos.
  const cur = { rx: 12, ry: 0, s: 0.94, y: 0 };
  const tgt = { ...cur };
  let mouseX = 0, mouseY = 0;
  let running = false;

  const readScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (progressBar) progressBar.style.transform = `scaleX(${max > 0 ? clamp(scrollY / max, 0, 1) : 0})`;
    if (!tilt || reduced()) return;
    // A janela do topo endireita nos primeiros ~60% da altura da tela.
    const p = clamp(scrollY / (innerHeight * 0.6), 0, 1);
    tgt.rx = lerp(12, 0, p) - mouseY * 3;
    tgt.ry = mouseX * 4;
    tgt.s = lerp(0.94, 1, p);
    tgt.y = lerp(0, -20, p);
  };

  const frame = () => {
    let moving = false;
    for (const k of Object.keys(cur)) {
      const next = lerp(cur[k], tgt[k], 0.12);
      if (Math.abs(next - tgt[k]) > 0.001) moving = true;
      cur[k] = Math.abs(next - tgt[k]) > 0.001 ? next : tgt[k];
    }
    if (tilt) {
      tilt.style.transform =
        `translate3d(0, ${cur.y.toFixed(2)}px, 0) rotateX(${cur.rx.toFixed(3)}deg) rotateY(${cur.ry.toFixed(3)}deg) scale(${cur.s.toFixed(4)})`;
    }
    running = moving;
    if (moving) requestAnimationFrame(frame);
  };
  const kick = () => {
    readScroll();
    if (!running && tilt && !reduced()) {
      running = true;
      requestAnimationFrame(frame);
    }
  };

  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", kick, { passive: true });

  if (tilt && finePointer()) {
    const hero = tilt.closest("section") ?? document.body;
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      mouseX = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5);
      mouseY = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5);
      kick();
    });
    hero.addEventListener("pointerleave", () => { mouseX = 0; mouseY = 0; kick(); });
  }

  if (tilt && reduced()) tilt.style.transform = "none";
  kick();
}

/** Luz que segue o mouse: escreve --mx/--my no próprio card. */
export function mountSpotlights(cards) {
  if (!finePointer()) return;
  for (const card of cards) {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  }
}
