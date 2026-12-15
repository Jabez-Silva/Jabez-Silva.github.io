// No celular não dá para instalar um .exe: os botões de baixar viram "Enviar link para o meu PC".
// Abre o menu de compartilhar do aparelho; sem ele, copia o link.

const LABEL = "Enviar link para o meu PC";

export function isPhoneOrTablet(nav = navigator) {
  const ua = nav.userAgent;
  // O iPad se apresenta como Mac, mas tem tela de toque.
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1);
}

export function mountSendLink(doc = document) {
  if (!isPhoneOrTablet()) return;
  const url = doc.querySelector('link[rel="canonical"]')?.href ?? location.origin + "/";

  doc.querySelectorAll("[data-send-link]").forEach((link) => {
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = link.className;
    btn.textContent = LABEL;
    const note = doc.createElement("p");
    note.className = "send-note";
    note.setAttribute("role", "status");
    note.textContent = "O NEXUS é para Windows: abra o link no computador para baixar.";
    link.replaceWith(btn);
    const row = btn.closest(".hero-cta");
    (row ?? btn).after(note);

    btn.addEventListener("click", async () => {
      if (navigator.share) {
        try {
          await navigator.share({ title: "NEXUS", text: "Baixar o NEXUS no PC:", url });
          return;
        } catch (e) {
          if (e.name === "AbortError") return; // a pessoa fechou o menu
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        note.textContent = "Link copiado. Mande para você mesmo e abra no computador.";
      } catch {
        note.textContent = `Abra no computador: ${url}`;
      }
    });
  });
}
