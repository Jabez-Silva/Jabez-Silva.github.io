// Divide um título em palavras mascaradas (.w > span), preservando elementos internos como <span class="accent">.
// O CSS cuida da animação; aqui só montamos a estrutura e o atraso de cada palavra.

export function splitWords(el, stepMs = 40) {
  let i = 0;
  const wrapText = (text) => {
    const frag = document.createDocumentFragment();
    for (const part of text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        frag.appendChild(document.createTextNode(" "));
        continue;
      }
      const w = document.createElement("span");
      w.className = "w";
      const inner = document.createElement("span");
      inner.textContent = part;
      inner.style.setProperty("--wd", `${i++ * stepMs}ms`);
      w.appendChild(inner);
      frag.appendChild(w);
    }
    return frag;
  };
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) child.replaceWith(wrapText(child.textContent));
      else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== "BR") walk(child);
    }
  };
  walk(el);
  return i;
}
