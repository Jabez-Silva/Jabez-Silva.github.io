import { mountDownload } from "./download.js";
import { mountSendLink } from "./sendlink.js";
import { mountPreview } from "./preview.js";
import { mountJourney } from "./journey.js";
import { mountGameMode } from "./gamemode.js";
import { mountScenes } from "./scenes.js";
import { mountFx } from "./fx.js";
import { mountCore } from "./core.js";

mountSendLink(); // antes das animações, que guardam referência aos botões

// A prévia do app no topo só começa a tocar quando a abertura termina (ou logo, se não houver abertura).
const preview = document.querySelector("[data-preview]");
const intro = document.documentElement.classList.contains("intro");
const p = preview ? mountPreview(preview, { autoplay: !intro }) : null;

const core = document.querySelector("[data-core]");

// O núcleo e a prévia esperam o texto do topo terminar de entrar, para não disputar os mesmos quadros.
mountFx({ onIntroDone: () => {
  if (core) mountCore(core);
  if (intro && p && !matchMedia("(prefers-reduced-motion: reduce)").matches) setTimeout(p.play, 300);
} });

const journey = document.querySelector("[data-journey]");
if (journey) mountJourney(journey);

const gm = document.querySelector("[data-gm]");
if (gm) mountGameMode(gm);

const nav = document.querySelector(".nav");
if (nav) mountScenes(nav);

// O risco do "+300 FPS" sem GSAP: risca na faixa central da tela e se desfaz quando a frase sai dela.
if (!window.gsap) {
  const band = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle("is-in", e.isIntersecting);
  }, { rootMargin: "-22% 0px -22% 0px" });
  document.querySelectorAll("[data-strike]").forEach((el) => band.observe(el));
}

mountDownload();
