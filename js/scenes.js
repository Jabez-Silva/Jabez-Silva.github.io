// Menu do topo: a barra ciano vai até o link da seção que está sendo lida (mesma ideia do menu lateral do app).

export function mountScenes(nav) {
  const links = [...nav.querySelectorAll('a[href^="#"]:not(.btn)')];
  const sections = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if (!links.length || !sections.length) return;
  const ind = document.createElement("i");
  ind.className = "nav-ind";
  ind.setAttribute("aria-hidden", "true");
  nav.appendChild(ind);

  let current = null;
  const place = (a) => {
    if (!a) { ind.style.opacity = "0"; current = null; links.forEach((l) => l.classList.remove("is-current")); return; }
    const r = a.getBoundingClientRect();
    const n = nav.getBoundingClientRect();
    ind.style.transform = `translateX(${r.left - n.left}px) scaleX(${r.width})`;
    ind.style.opacity = "1";
    links.forEach((l) => l.classList.toggle("is-current", l === a));
    current = a;
  };

  const visible = new Map();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) visible.set(e.target, e.isIntersecting);
      const on = sections.find((s) => visible.get(s));
      place(on ? links[sections.indexOf(on)] : null);
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );
  sections.forEach((s) => io.observe(s));
  addEventListener("resize", () => current && place(current), { passive: true });
}
