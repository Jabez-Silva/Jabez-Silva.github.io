// O núcleo do NEXUS no fundo: uma esfera de pontos conectados girando em 3D, órbitas, o hexágono do logo no centro
// e sinais que correm da superfície até o núcleo (o "nexus": tudo converge para um ponto).
// Canvas 2D, sem bibliotecas. Gira com o tempo, acelera com a rolagem e inclina com o mouse.
// Com movimento reduzido desenha um quadro parado. Pausa quando a aba não está visível.

const CYAN = [56, 225, 255];
const VIOLET = [122, 107, 255];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function mountCore(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  let w = 0, h = 0, dpr = 1, R = 0, nodes = [], edges = [];
  const P = 1100; // distância da câmera

  // Pontos espalhados por igual na esfera (espiral de Fibonacci) e ligações com os vizinhos mais próximos.
  function build(n) {
    nodes = [];
    const g = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), t = g * i;
      // Um pouco de irregularidade deixa a esfera mais "viva".
      const k = 1 + (Math.sin(i * 12.9898) * 0.5) * 0.06;
      nodes.push({ x: Math.cos(t) * r * k, y: y * k, z: Math.sin(t) * r * k });
    }
    const seen = new Set();
    edges = [];
    nodes.forEach((a, i) => {
      const near = nodes
        .map((b, j) => ({ j, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2 }))
        .sort((p, q) => p.d - q.d).slice(1, 4);
      for (const { j } of near) {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!seen.has(key)) { seen.add(key); edges.push([i, j]); }
      }
    });
  }

  function resize() {
    // No celular a barra de endereço muda só a altura: refazer o canvas nessa hora dava um tranco na rolagem.
    if (!fine && w === innerWidth && Math.abs(h - innerHeight) < 160) return;
    w = innerWidth; h = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, w < 768 ? 1.25 : 1.5);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.min(w, h) * (w < 768 ? 0.4 : 0.34);
    const n = w < 768 ? 90 : 220;
    if (nodes.length !== n) build(n);
  }

  // Estado de movimento
  let ay = 0, spin = 0, lastY = scrollY, mx = 0, my = 0, tmx = 0, tmy = 0;
  const pulses = [];
  let nextPulse = 0;

  if (fine) addEventListener("pointermove", (e) => {
    tmx = (e.clientX / w) * 2 - 1; tmy = (e.clientY / h) * 2 - 1;
  }, { passive: true });

  function project(p, cx, cy, sy, cY, sX, cX) {
    // Gira em Y e depois em X.
    const x1 = p.x * cY + p.z * sy;
    const z1 = -p.x * sy + p.z * cY;
    const y2 = p.y * cX - z1 * sX;
    const z2 = p.y * sX + z1 * cX;
    const s = P / (P + z2 * R);
    return { x: cx + x1 * R * s, y: cy + y2 * R * s, z: z2, s, f: clamp((1 - z2) / 2, 0, 1) };
  }

  function frame(t) {
    const y = scrollY;
    const vel = y - lastY; lastY = y;
    spin += (clamp(vel, -80, 80) * 0.0009 - spin) * 0.08;   // rolar acelera o giro; parar desacelera suave
    ay += (0.0016 + spin) * (w < 768 ? 2 : 1);               // metade dos quadros, mesmo giro
    mx += (tmx - mx) * 0.04; my += (tmy - my) * 0.04;

    const heroK = clamp(y / h, 0, 1);                        // 0 no topo, 1 depois da primeira tela
    const cx = w / 2 + mx * 18;
    const cy = h * (0.44 - heroK * 0.04) + my * 12;
    const rotY = ay + mx * 0.35, rotX = 0.38 + my * 0.22 + heroK * 0.25;
    const sy = Math.sin(rotY), cY = Math.cos(rotY), sX = Math.sin(rotX), cX = Math.cos(rotX);
    const alpha = 1 - heroK * 0.8;                            // forte no topo, quase apagado atrás dos textos

    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";

    // Brilho do núcleo, pulsando devagar.
    const beat = 0.5 + 0.5 * Math.sin(t * 0.0018);
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.95);
    glow.addColorStop(0, rgba(CYAN, (0.16 + beat * 0.08) * alpha));
    glow.addColorStop(0.35, rgba(VIOLET, 0.07 * alpha));
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    const pts = nodes.map((p) => project(p, cx, cy, sy, cY, sX, cX));

    // Ligações, agrupadas por profundidade (4 faixas) para desenhar poucas vezes.
    const bands = [[], [], [], []];
    for (const [a, b] of edges) {
      const f = (pts[a].f + pts[b].f) / 2;
      bands[clamp(Math.floor(f * 4), 0, 3)].push(a, b);
    }
    ctx.lineWidth = 1;
    bands.forEach((list, i) => {
      if (!list.length) return;
      const f = (i + 0.5) / 4;
      ctx.strokeStyle = rgba(mix(VIOLET, CYAN, f), (0.05 + f * 0.26) * alpha);
      ctx.beginPath();
      for (let k = 0; k < list.length; k += 2) {
        const p = pts[list[k]], q = pts[list[k + 1]];
        ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
    });

    // Pontos: maiores e mais claros na frente.
    for (const p of pts) {
      const r = 0.6 + p.f * 1.5;
      ctx.fillStyle = rgba(mix(VIOLET, CYAN, p.f), (0.15 + p.f * 0.75) * alpha);
      ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    }

    // Órbitas inclinadas, cada uma com um ponto correndo.
    [[1.22, 1.1, 0.00045], [1.38, -0.7, -0.0003]].forEach(([k, tilt, speed], oi) => {
      const st = Math.sin(tilt), ct = Math.cos(tilt);
      const ring = (a) => project({ x: Math.cos(a) * k, y: Math.sin(a) * k * st, z: Math.sin(a) * k * ct }, cx, cy, sy, cY, sX, cX);
      ctx.strokeStyle = rgba(oi ? VIOLET : CYAN, 0.13 * alpha);
      ctx.beginPath();
      for (let s = 0; s <= 72; s++) { const q = ring((s / 72) * Math.PI * 2); s ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
      ctx.stroke();
      const d = ring(t * speed * 2 + oi * 2);
      ctx.fillStyle = rgba(oi ? VIOLET : CYAN, (0.4 + d.f * 0.6) * alpha);
      ctx.beginPath(); ctx.arc(d.x, d.y, 1.6 + d.f * 2, 0, Math.PI * 2); ctx.fill();
    });

    // Sinais: saem de um ponto da frente da esfera e correm até o núcleo.
    if (!still && t > nextPulse) {
      const front = pts.map((p, i) => [p.f, i]).filter(([f]) => f > 0.55);
      if (front.length) pulses.push({ i: front[(Math.random() * front.length) | 0][1], t0: t });
      nextPulse = t + 260 + Math.random() * 420;
    }
    for (let k = pulses.length - 1; k >= 0; k--) {
      const pu = pulses[k], u = (t - pu.t0) / 1300;
      if (u >= 1) { pulses.splice(k, 1); continue; }
      const p = pts[pu.i];
      const e = u * u * (3 - 2 * u);
      const hx = p.x + (cx - p.x) * e, hy = p.y + (cy - p.y) * e;
      const tx = p.x + (cx - p.x) * Math.max(0, e - 0.22), ty = p.y + (cy - p.y) * Math.max(0, e - 0.22);
      const line = ctx.createLinearGradient(tx, ty, hx, hy);
      line.addColorStop(0, "rgba(56,225,255,0)");
      line.addColorStop(1, rgba(CYAN, 0.75 * alpha * (1 - u * 0.4)));
      ctx.strokeStyle = line; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.fillStyle = rgba(CYAN, 0.9 * alpha);
      ctx.fillRect(hx - 1.5, hy - 1.5, 3, 3);
      ctx.lineWidth = 1;
    }

    // O hexágono do logo no centro, girando como uma moeda.
    const hr = R * 0.2 * (1 + beat * 0.04);
    const sq = Math.cos(t * 0.0006);
    const hex = [];
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 3;
      hex.push([cx + Math.cos(a) * hr * sq, cy + Math.sin(a) * hr]);
    }
    const hg = ctx.createLinearGradient(cx - hr, cy - hr, cx + hr, cy + hr);
    hg.addColorStop(0, rgba(CYAN, 0.85 * alpha));
    hg.addColorStop(1, rgba(VIOLET, 0.85 * alpha));
    ctx.strokeStyle = hg; ctx.lineWidth = 1.6; ctx.lineJoin = "round";
    ctx.beginPath();
    hex.forEach(([x, y2], k) => (k ? ctx.lineTo(x, y2) : ctx.moveTo(x, y2)));
    ctx.closePath();
    // As três linhas internas do logo.
    const inner = hr * 0.5;
    ctx.moveTo(cx, cy - inner); ctx.lineTo(cx, cy + inner);
    const dx = Math.cos(Math.PI / 6) * inner * sq, dy = Math.sin(Math.PI / 6) * inner;
    ctx.moveTo(cx - dx, cy - dy); ctx.lineTo(cx + dx, cy + dy);
    ctx.moveTo(cx + dx, cy - dy); ctx.lineTo(cx - dx, cy + dy);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  resize();
  let raf = 0;
  // No celular, 30 quadros por segundo bastam para um fundo e deixam folga para a rolagem.
  const gap = w < 768 ? 30 : 0;
  let last = 0;
  const loop = (t) => { raf = requestAnimationFrame(loop); if (t - last >= gap) { last = t; frame(t); } };
  const start = () => { if (!raf && !still) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  addEventListener("resize", () => { resize(); if (still) frame(0); });
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  if (still) frame(0); else start();
  canvas.classList.add("is-on");
}
