// Botões de download sempre apontam para a versão mais nova descrita em latest.json.

/** @returns {Promise<{version:string,date:string,sizeBytes:number,url:string,notes?:string}|null>} */
export async function loadLatest(src = "latest.json") {
  try {
    const res = await fetch(src, { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    if (typeof data?.version !== "string" || typeof data?.url !== "string") return null;
    return data;
  } catch {
    return null;
  }
}

const fmtDate = (iso) => {
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("pt-BR");
};

export async function mountDownload(doc = document) {
  const latest = await loadLatest();
  const status = doc.querySelector("[data-download-status]");

  if (!latest) {
    // Sem o arquivo de versão: o botão do topo continua levando à seção Baixar; o da seção avisa.
    if (status) status.textContent = "Versão indisponível no momento. Tente de novo em alguns minutos.";
    doc.querySelectorAll("#baixar [data-download-link]").forEach((a) => {
      a.removeAttribute("href");
      a.setAttribute("aria-disabled", "true");
      a.style.opacity = "0.5";
      a.style.pointerEvents = "none";
    });
    return;
  }

  doc.querySelectorAll("[data-version]").forEach((el) => {
    el.textContent = el.closest(".btn") ? `v${latest.version}` : latest.version;
  });
  doc.querySelectorAll("[data-date]").forEach((el) => (el.textContent = fmtDate(latest.date)));
  if (latest.sizeBytes) {
    const mb = Math.round(latest.sizeBytes / (1024 * 1024));
    doc.querySelectorAll("[data-size]").forEach((el) => (el.textContent = `${mb} MB`));
  }
  doc.querySelectorAll("#baixar [data-download-link]").forEach((a) => (a.href = latest.url));
  if (status && latest.notes) status.textContent = `Novidades: ${latest.notes}`;
}
