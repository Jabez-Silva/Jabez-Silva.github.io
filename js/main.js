import { mountDownload } from "./download.js";
import { mountPreview } from "./preview.js";
import { mountJourney } from "./journey.js";
import { mountGameMode } from "./gamemode.js";
import { mountScenes } from "./scenes.js";
import { mountFx } from "./fx.js";

// A prévia do app no topo só começa a tocar quando a abertura termina (ou logo, se não houver abertura).
const preview = document.querySelector("[data-preview]");
const intro = document.documentElement.classList.contains("intro");
const p = preview ? mountPreview(preview, { autoplay: !intro }) : null;

mountFx({ onIntroDone: () => { if (intro && p && !matchMedia("(prefers-reduced-motion: reduce)").matches) setTimeout(p.play, 700); } });

const journey = document.querySelector("[data-journey]");
if (journey) mountJourney(journey);

const gm = document.querySelector("[data-gm]");
if (gm) mountGameMode(gm);

const nav = document.querySelector(".nav");
if (nav) mountScenes(nav);

// O risco do "+300 FPS" sem GSAP: aparece quando a frase entra na tela.
if (!window.gsap) {
  const once = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); once.unobserve(e.target); }
  }, { rootMargin: "0px 0px -15% 0px" });
  document.querySelectorAll("[data-strike]").forEach((el) => once.observe(el));
}

mountDownload();
