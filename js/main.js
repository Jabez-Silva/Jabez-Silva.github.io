import { mountDownload } from "./download.js";
import { mountPreview } from "./preview.js";
import { mountJourney } from "./journey.js";
import { mountGameMode } from "./gamemode.js";
import { mountScenes } from "./scenes.js";
import { splitWords } from "./split.js";
import { mountMotion, mountSpotlights } from "./motion.js";

// Cabeçalho ganha fundo depois que a página rola.
const head = document.querySelector("[data-head]");
const onScroll = () => head.classList.toggle("is-scrolled", scrollY > 24);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Títulos palavra por palavra: o do topo entra logo; os das seções quando aparecem.
const heroTitle = document.querySelector(".hero [data-split]");
document.querySelectorAll("[data-split]").forEach((h) => splitWords(h, h === heroTitle ? 45 : 30));
if (heroTitle) requestAnimationFrame(() => requestAnimationFrame(() => heroTitle.classList.add("is-in")));

const preview = document.querySelector("[data-preview]");
if (preview) mountPreview(preview);

const journey = document.querySelector("[data-journey]");
if (journey) mountJourney(journey);

const gm = document.querySelector("[data-gm]");
if (gm) mountGameMode(gm);

const nav = document.querySelector(".nav");
if (nav) mountScenes(nav);

mountMotion({ progressBar: document.querySelector("[data-progress]"), tilt: document.querySelector("[data-tilt]") });
mountSpotlights(document.querySelectorAll("[data-spot]"));

// Revelações únicas: títulos das seções, a promessa (grupo) e o risco do "+300 FPS".
const once = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("is-in");
      once.unobserve(e.target);
    }
  },
  { rootMargin: "0px 0px -15% 0px" }
);
document.querySelectorAll("[data-reveal], [data-strike], [data-split]").forEach((el) => {
  if (el !== heroTitle) once.observe(el);
});

mountDownload();
