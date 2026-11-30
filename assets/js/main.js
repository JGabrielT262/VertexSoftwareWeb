/* ==========================================================================
   VERTEX SOFTWARE — Script principal
   Cabecera y pie se generan aquí para editarlos en un solo lugar.
   ========================================================================== */
(() => {
  "use strict";

  /* ---------- Datos de la empresa (editar aquí) ---------- */
  const SITE = {
    email: "jgabrieltovarc@gmail.com",
    phone: "+51 948 873 148",
    phoneRaw: "+51948873148",
    city: "Chepén, La Libertad, Perú",
    hours: "Lun — Vie · 9:00 — 18:00",
  };

  const PAGES = [
    { id: "inicio", href: "index.html", label: "Inicio" },
    { id: "servicios", href: "servicios.html", label: "Sistemas" },
    { id: "proyectos", href: "proyectos.html", label: "Soluciones" },
    { id: "proceso", href: "proceso.html", label: "Cómo funciona" },
    { id: "nosotros", href: "nosotros.html", label: "Nosotros" },
    { id: "contacto", href: "contacto.html", label: "Contacto" },
  ];

  const SYSTEMS = [
    { href: "agro-vertex.html", name: "Agro Vertex", desc: "Gestión agrícola: parcelas, insumos y cosechas", icon: "agro-vertex", color: "#1593c9" },
    { href: "vertex-almacen.html", name: "Vertex Almacén", desc: "Inventarios y existencias en tiempo real", icon: "vertex-almacen", color: "#23408e" },
    { href: "vertex-documentos.html", name: "Vertex Documentos", desc: "Tus archivos seguros y organizados en la nube", icon: "vertex-documentos", color: "#1565e6" },
    { href: "vex-market-pos.html", name: "Vex Market POS", desc: "Punto de venta, caja y reportes de ventas", icon: "vex-market-pos", color: "#7a2ee8" },
  ];

  // Cada página abre siempre arriba (evita que el navegador la abra a media página)
  try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch {}
  if (!location.hash) window.scrollTo(0, 0);
  window.addEventListener("pageshow", (e) => { if (e.persisted && !location.hash) window.scrollTo(0, 0); });

  const current = document.body.dataset.page || "inicio";
  const pad = (n) => String(n).padStart(2, "0");
  const ARROW = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M1 11L11 1M11 1H3M11 1V9" stroke="currentColor" stroke-width="1.5"/></svg>';

  /* ---------- Analítica de visitas (no en admin) ---------- */
  if (current !== "admin") {
    try {
      const key = "vx-vis:" + location.pathname;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        fetch("/api/visit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            path: location.pathname + location.search,
            page: current,
            title: document.title || "",
            referrer: document.referrer || "",
          }),
          keepalive: true,
        }).catch(() => {});
      }
    } catch {}
  }

  /* ---------- Cabecera ---------- */
  const headerHTML = () => {
    const CHEV = '<svg class="chev" viewBox="0 0 10 10" fill="none"><path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" stroke-width="1.5"/></svg>';
    const links = '<span class="nav-pill" aria-hidden="true"></span>' + PAGES.map((p) =>
      `<a href="${p.href}" ${p.id === current ? 'aria-current="page"' : ""}${p.id === "servicios" ? ' data-mega aria-haspopup="true"' : ""}>${p.label}${p.id === "servicios" ? CHEV : ""}</a>`
    ).join("");
    const sub = `<div class="m-sub">${SYSTEMS.map((x) => `<a href="${x.href}"><img src="assets/img/eco/${x.icon}.png" alt="" width="30" height="30">${x.name}</a>`).join("")}</div>`;
    const mlinks = PAGES.map((p) =>
      `<a href="${p.href}" ${p.id === current ? 'aria-current="page"' : ""}>${p.label}<span>→</span></a>` + (p.id === "servicios" ? sub : "")
    ).join("");
    const mega = `<div class="mega" role="menu" aria-label="Sistemas">${SYSTEMS.map((x) =>
      `<a class="item" role="menuitem" href="${x.href}" style="--p:${x.color}"><img src="assets/img/eco/${x.icon}.png" alt="" width="54" height="54"><span><b>${x.name}</b><small>${x.desc}</small></span><span class="go">→</span></a>`
    ).join("")}<a class="all" href="servicios.html"><span>Ver todos los sistemas</span><span>→</span></a></div>`;
    return `
    <a class="skip" href="#main">Saltar al contenido</a>
    <header class="header">
      <div class="wrap">
        <a href="index.html" class="brand" aria-label="Vertex Software — inicio">
          <img src="assets/img/logo-vertex-claro.png" alt="Vertex Software" width="900" height="207">
        </a>
        <nav class="nav" aria-label="Principal">${links}</nav>
        <div class="header-cta">
          <a href="admin.html" class="btn-login" target="_blank" rel="noopener noreferrer">Iniciar sesión</a>
          <a href="contacto.html" class="btn cta-sm">Solicitar demo <span class="arr">${ARROW}</span></a>
        </div>
        <button class="burger" aria-label="Abrir menú" aria-expanded="false"><span></span><span></span></button>
      </div>
    </header>
    ${mega}
    <div class="mobile-menu" aria-hidden="true">
      <nav aria-label="Móvil">${mlinks}<a href="admin.html" target="_blank" rel="noopener noreferrer">Iniciar sesión<span>→</span></a><a href="contacto.html">Solicitar demo<span>→</span></a></nav>
      <div class="mono muted">${SITE.email}<br>${SITE.phone}</div>
    </div>`;
  };

  /* ---------- Pie ---------- */
  const footerHTML = () => `
    <footer class="footer">
      <div class="wrap">
        <div class="cols">
          <div>
            <a href="index.html" class="brand brand--lg"><img src="assets/img/logo-vertex-claro.png" alt="Vertex Software" width="900" height="207" loading="lazy"></a>
            <p class="muted" style="max-width:34ch;margin:22px 0 0">Donde la tecnología alcanza su máximo potencial. Rentamos sistemas listos para operar tu negocio: sin inversión inicial, siempre actualizados.</p>
            <form class="news" onsubmit="event.preventDefault();this.querySelector('button').textContent='¡Listo! ✓';this.reset();">
              <input type="email" required placeholder="Tu correo para el boletín" aria-label="Correo electrónico">
              <button type="submit">Suscribir →</button>
            </form>
          </div>
          <div>
            <h4>Mapa</h4>
            <ul>${PAGES.map((p) => `<li><a href="${p.href}">${p.label}</a></li>`).join("")}</ul>
          </div>
          <div>
            <h4>Sistemas</h4>
            <ul>${SYSTEMS.map((x) => `<li><a href="${x.href}">${x.name}</a></li>`).join("")}</ul>
          </div>
          <div>
            <h4>Contacto</h4>
            <ul class="ft-contact">
              <li><span class="ft-k">Correo</span><a href="mailto:${SITE.email}">${SITE.email}</a></li>
              <li><span class="ft-k">Teléfono / WhatsApp</span><a href="tel:${SITE.phoneRaw}">${SITE.phone}</a></li>
              <li><span class="ft-k">Oficina</span><span>${SITE.city}</span></li>
              <li class="muted">${SITE.hours}</li>
            </ul>
          </div>
        </div>
        <div class="wordmark reveal" data-wordmark aria-hidden="true"></div>
        <div class="bottom mono">
          <span>© <span data-year></span> Vertex Software. Todos los derechos reservados.</span>
          <span><a href="#">Privacidad</a> · <a href="#">Términos</a></span>
          <a href="#top" data-top>Volver arriba ↑</a>
        </div>
      </div>
    </footer>`;

  const h = document.querySelector("[data-header]");
  const f = document.querySelector("[data-footer]");
  if (h) h.outerHTML = headerHTML();
  if (f) f.outerHTML = footerHTML();


  /* ---------- Intro al recargar: partículas, trazo, glitch y el punto que salta ---------- */
  const runIntro = () => {
    const html = document.documentElement;
    if (!html.classList.contains("vx-intro")) return;
    const NS = "http://www.w3.org/2000/svg";
    const ov = document.createElement("div");
    ov.className = "intro";
    ov.innerHTML = `
      <div class="intro-grid"></div>
      <canvas class="intro-fx"></canvas>
      <div class="intro-scan"></div>
      <svg class="intro-svg" xmlns="${NS}">
        <defs>
          <linearGradient id="inGrad" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#0a3fd8"/><stop offset=".55" stop-color="#1257f0"/><stop offset="1" stop-color="#2b86ff"/></linearGradient>
          <linearGradient id="inStroke" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#1257f0"/><stop offset="1" stop-color="#22b8ff"/></linearGradient>
        </defs>
        <text class="intro-measure" x="0" y="200">Vertex</text>
        <g class="intro-brackets"></g>
        <g class="intro-glitch gc"></g><g class="intro-glitch gm"></g>
        <g class="intro-letters"></g>
        <g class="intro-circuits"></g>
        <circle class="intro-ripple r1" r="10"/><circle class="intro-ripple r2" r="10"/>
        <g class="intro-pen"><circle class="intro-dot"/></g>
      </svg>
      <div class="intro-hud">
        <div class="intro-hud-row"><span class="intro-status">Inicializando sistemas</span><span class="intro-pct">0%</span></div>
        <i class="intro-bar"><b></b></i>
      </div>`;
    document.body.appendChild(ov);
    let done = false, raf = 0;
    const finish = () => {
      if (done) return; done = true;
      cancelAnimationFrame(raf);
      ov.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 100% 0)" }], { duration: 620, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" });
      ov.querySelector(".intro-svg").animate([{ transform: "translateY(0) scale(1)", opacity: 1 }, { transform: "translateY(-40px) scale(.96)", opacity: 0 }], { duration: 520, easing: "ease-in", fill: "forwards" });
      setTimeout(() => { ov.remove(); html.classList.remove("vx-intro"); }, 640);
    };
    ov.addEventListener("click", finish);

    const start = () => {
      const svg = ov.querySelector("svg");
      const m = ov.querySelector(".intro-measure");
      let bb;
      try { bb = m.getBBox(); } catch { finish(); return; }
      if (!bb.width) { finish(); return; }
      const n = m.getNumberOfChars(), word = "Vertex", base = 200, ds = 34;
      const pos = [];
      for (let i = 0; i < n; i++) {
        const ext = m.getExtentOfChar(i);
        pos.push({ x: m.getStartPositionOfChar(i).x, cx: ext.x + ext.width / 2, top: ext.y });
      }
      const last = m.getExtentOfChar(n - 1);
      const endX = last.x + last.width;
      const dotX = endX + 12 + ds / 2, dotY = base - ds / 2;
      const pad = 60;
      svg.setAttribute("viewBox", `${bb.x - pad} ${bb.y - 150} ${dotX + ds - bb.x + pad * 2} ${base - bb.y + 300}`);
      m.remove();

      const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
      const OFF = 280, STAG = 105, DUR = 420;
      const drawEnd = (n - 1) * STAG + DUR;
      const JUMP = 560;
      const LAND = OFF + drawEnd + JUMP * 0.8;

      // Letras + copias para el glitch
      const g = ov.querySelector(".intro-letters"), gc = ov.querySelector(".gc"), gm = ov.querySelector(".gm");
      pos.forEach((p, i) => {
        const t = mk("text", { class: "intro-l", x: p.x, y: base }, g); t.textContent = word[i];
        t.animate([{ strokeDashoffset: 1400 }, { strokeDashoffset: 0 }], { duration: DUR, delay: OFF + i * STAG, easing: "cubic-bezier(.6,.1,.3,1)", fill: "both" });
        t.animate([{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 260, delay: OFF + drawEnd - 60, easing: "ease", fill: "both" });
        mk("text", { class: "intro-g", x: p.x, y: base }, gc).textContent = word[i];
        mk("text", { class: "intro-g", x: p.x, y: base }, gm).textContent = word[i];
      });
      const glitch = (el, dx) => el.animate([
        { transform: "translate(0,0)", opacity: 0 },
        { transform: `translate(${dx}px,-2px)`, opacity: .85, offset: .2 },
        { transform: `translate(${-dx / 2}px,2px)`, opacity: .6, offset: .45 },
        { transform: `translate(${dx * 1.4}px,0)`, opacity: .8, offset: .7 },
        { transform: "translate(0,0)", opacity: 0 }
      ], { duration: 260, delay: OFF + drawEnd - 40, easing: "steps(6)", fill: "both" });
      glitch(gc, 7); glitch(gm, -7);

      // Esquinas tipo HUD alrededor del nombre
      const br = ov.querySelector(".intro-brackets");
      const L = 34, bx0 = bb.x - 28, by0 = bb.y - 26, bx1 = dotX + ds + 14, by1 = base + 30;
      [[bx0, by0, 1, 1], [bx1, by0, -1, 1], [bx0, by1, 1, -1], [bx1, by1, -1, -1]].forEach(([x, y, sx, sy], i) => {
        const pth = mk("path", { d: `M${x} ${y + sy * L} L${x} ${y} L${x + sx * L} ${y}`, class: "intro-br" }, br);
        pth.animate([{ opacity: 0, transform: `translate(${-sx * 30}px, ${-sy * 30}px)` }, { opacity: 1, transform: "translate(0,0)" }], { duration: 520, delay: 60 + i * 50, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
      });

      // El punto escribe saltando de letra en letra
      const pen = ov.querySelector(".intro-pen"), dot = ov.querySelector(".intro-dot");
      dot.setAttribute("cx", 0); dot.setAttribute("cy", 0); dot.setAttribute("r", ds / 2);
      const T = drawEnd + JUMP;
      const kf = [];
      pos.forEach((p, i) => {
        kf.push({ transform: `translate(${p.cx}px, ${p.top - 34}px) scale(.7)`, offset: (i * STAG) / T });
        if (i < n - 1) {
          const nx = (p.cx + pos[i + 1].cx) / 2;
          kf.push({ transform: `translate(${nx}px, ${Math.min(p.top, pos[i + 1].top) - 72}px) scale(.75)`, offset: (i * STAG + STAG / 2) / T });
        }
      });
      const lx = pos[n - 1].cx, lt = pos[n - 1].top - 34;
      kf.push({ transform: `translate(${lx}px, ${lt}px) scale(.7)`, offset: drawEnd / T });
      kf.push({ transform: `translate(${(lx + dotX) / 2}px, ${lt - 130}px) scale(1.15)`, offset: (drawEnd + JUMP * 0.45) / T, easing: "cubic-bezier(.5,0,.9,.6)" });
      kf.push({ transform: `translate(${dotX}px, ${dotY + 4}px) scale(1.3, .65)`, offset: (drawEnd + JUMP * 0.8) / T });
      kf.push({ transform: `translate(${dotX}px, ${dotY}px) scale(1)`, offset: 1 });
      pen.animate(kf, { duration: T, delay: OFF, easing: "linear", fill: "both" });

      // Aterrizaje: ondas + circuitos que salen del punto
      ov.querySelectorAll(".intro-ripple").forEach((r, i) => {
        r.setAttribute("cx", dotX); r.setAttribute("cy", dotY);
        r.animate([{ r: 6, opacity: .9 }, { r: 70 + i * 50, opacity: 0 }], { duration: 700 + i * 200, delay: LAND + i * 90, easing: "ease-out", fill: "both" });
      });
      const cg = ov.querySelector(".intro-circuits");
      const traces = [
        [[22, 0], [40, -24], [90, -24]], [[22, 0], [70, 0]], [[22, 0], [40, 24], [86, 24]],
        [[0, 22], [0, 46], [-30, 66]], [[0, -22], [0, -52], [26, -76]], [[-22, 0], [-30, 30], [-30, 60]]
      ];
      traces.forEach((tr, i) => {
        const d = "M" + [[0, 0], ...tr].map(([x, y]) => `${dotX + x} ${dotY + y}`).join(" L");
        const path = mk("path", { d, class: "intro-trace", pathLength: 1 }, cg);
        const [ex, ey] = tr[tr.length - 1];
        const node = mk("circle", { cx: dotX + ex, cy: dotY + ey, r: 3.4, class: "intro-node" }, cg);
        path.animate([{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1, offset: .55 }, { strokeDashoffset: 0, opacity: 0 }], { duration: 900, delay: LAND + 40 + i * 30, easing: "ease-out", fill: "both" });
        node.animate([{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "scale(1)", offset: .5 }, { opacity: 0, transform: "scale(1)" }], { duration: 900, delay: LAND + 260 + i * 30, easing: "ease-out", fill: "both" });
      });

      // Partículas que construyen el contorno del nombre
      const cv = ov.querySelector(".intro-fx");
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = innerWidth, H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      const ctx = cv.getContext("2d");
      const ctm = svg.getScreenCTM();
      const sc = ctm ? ctm.a : 1;
      const off = document.createElement("canvas");
      off.width = W; off.height = H;
      const o = off.getContext("2d");
      o.font = `600 ${200 * sc}px "Inter Tight", Arial, sans-serif`;
      o.fillStyle = "#000";
      pos.forEach((p, i) => {
        const pt = new DOMPoint(p.x, base).matrixTransform(ctm);
        o.fillText(word[i], pt.x, pt.y);
      });
      const img = o.getImageData(0, 0, W, H).data;
      const pts = [];
      const step = Math.max(2, Math.round(3 * sc));
      for (let y = step; y < H - step; y += step) {
        for (let x = step; x < W - step; x += step) {
          const a = img[(y * W + x) * 4 + 3];
          if (a > 128) {
            const edge = img[(y * W + x - step) * 4 + 3] < 128 || img[(y * W + x + step) * 4 + 3] < 128 || img[((y - step) * W + x) * 4 + 3] < 128 || img[((y + step) * W + x) * 4 + 3] < 128;
            if (edge || Math.random() < 0.06) pts.push([x, y]);
          }
        }
      }
      const MAX = 900;
      while (pts.length > MAX) pts.splice((Math.random() * pts.length) | 0, 1);
      let minX = W, maxX = 0;
      pts.forEach(([x]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); });
      const parts = pts.map(([tx, ty]) => {
        const ang = Math.random() * Math.PI * 2, rad = Math.max(W, H) * (0.55 + Math.random() * 0.35);
        return {
          sx: W / 2 + Math.cos(ang) * rad, sy: H / 2 + Math.sin(ang) * rad * 0.7, tx, ty,
          d: ((tx - minX) / Math.max(1, maxX - minX)) * 520 + Math.random() * 160,
          dur: 560 + Math.random() * 260,
          c: Math.random() < 0.35 ? "34,184,255" : "18,87,240",
          s: (Math.random() < 0.15 ? 3 : 2) * dpr
        };
      });
      const t0 = performance.now();
      const pctEl = ov.querySelector(".intro-pct"), barEl = ov.querySelector(".intro-bar b"), stEl = ov.querySelector(".intro-status");
      const ease = (t) => 1 - Math.pow(1 - t, 3);
      const frame = (now) => {
        const t = now - t0;
        ctx.clearRect(0, 0, cv.width, cv.height);
        const fade = t > OFF + drawEnd ? Math.max(0, 1 - (t - OFF - drawEnd) / 380) : 1;
        if (fade > 0) {
          for (const p of parts) {
            const k = Math.min(1, Math.max(0, (t - p.d) / p.dur));
            if (k <= 0) continue;
            const e = ease(k);
            const x = p.sx + (p.tx - p.sx) * e, y = p.sy + (p.ty - p.sy) * e;
            const a = (k < 1 ? 0.35 + 0.65 * k : 1) * fade;
            ctx.fillStyle = `rgba(${p.c},${a.toFixed(3)})`;
            if (k < 1) {   // estela
              const px = p.sx + (p.tx - p.sx) * ease(Math.max(0, k - 0.08)), py = p.sy + (p.ty - p.sy) * ease(Math.max(0, k - 0.08));
              ctx.strokeStyle = `rgba(${p.c},${(a * 0.35).toFixed(3)})`;
              ctx.lineWidth = dpr;
              ctx.beginPath(); ctx.moveTo(px * dpr, py * dpr); ctx.lineTo(x * dpr, y * dpr); ctx.stroke();
            }
            ctx.fillRect(x * dpr - p.s / 2, y * dpr - p.s / 2, p.s, p.s);
          }
        }
        // progreso del HUD
        const pct = Math.min(100, Math.round((t / (LAND + 60)) * 100));
        pctEl.textContent = pct + "%";
        barEl.style.width = pct + "%";
        if (pct >= 100 && !ov.classList.contains("online")) { ov.classList.add("online"); stEl.textContent = "Sistemas en línea ✓"; }
        if (t < LAND + 700) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      setTimeout(finish, LAND + 680);
    };
    const ready = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]) : Promise.resolve();
    ready.then(() => requestAnimationFrame(start));
  };
  runIntro();

  /* ---------- Wordmark "vertex" tecnológico (pie de página) ---------- */
  const wm = document.querySelector("[data-wordmark]");
  if (wm) {
    const NSW = "http://www.w3.org/2000/svg";
    wm.innerHTML = `
      <svg class="wm-svg" xmlns="${NSW}" preserveAspectRatio="xMinYMid meet">
        <defs>
          <linearGradient id="wmGrad" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stop-color="#0a3fd8"/><stop offset=".55" stop-color="#1257f0"/><stop offset="1" stop-color="#2b86ff"/>
          </linearGradient>
          <linearGradient id="wmStroke" gradientUnits="userSpaceOnUse" x1="0" x2="420" y1="0" y2="0" spreadMethod="reflect">
            <stop offset="0" stop-color="#0a3fd8"/><stop offset=".5" stop-color="#22b8ff"/><stop offset="1" stop-color="#6a4cff"/>
            <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="840 0" dur="7s" repeatCount="indefinite"/>
          </linearGradient>
          <linearGradient id="wmSweep" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stop-color="#22b8ff" stop-opacity="0"/><stop offset=".5" stop-color="#22b8ff" stop-opacity=".35"/><stop offset="1" stop-color="#22b8ff" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="wmLine" gradientUnits="userSpaceOnUse" x1="0" x2="1000" y1="0" y2="0">
            <stop offset="0" stop-color="#1257f0" stop-opacity="0"/><stop offset=".12" stop-color="#1257f0" stop-opacity=".7"/><stop offset=".85" stop-color="#22b8ff" stop-opacity=".5"/><stop offset="1" stop-color="#22b8ff" stop-opacity="0"/>
          </linearGradient>
          <filter id="wmBlur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
          <clipPath id="wmClip"><text class="wm-text" x="0" y="200">Vertex</text></clipPath>
        </defs>
        <g class="wm-data"></g>
        <text class="wm-text wm-glow" x="0" y="200">Vertex</text>
        <text class="wm-text wm-out" x="0" y="200">Vertex</text>
        <text class="wm-text wm-fill" x="0" y="200">Vertex</text>
        <g clip-path="url(#wmClip)"><rect class="wm-sweep" y="0" height="260" width="180" fill="url(#wmSweep)"><animate attributeName="x" from="-260" to="900" dur="4.5s" repeatCount="indefinite"/></rect></g>
        <circle class="wm-halo"/><circle class="wm-dot"/>
      </svg>`;
    const svgW = wm.querySelector("svg");
    const out = wm.querySelector(".wm-out");
    const data = wm.querySelector(".wm-data");
    const el = (tag, attrs, parent, text) => {
      const n = document.createElementNS(NSW, tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      if (text) n.textContent = text;
      parent.appendChild(n);
      return n;
    };
    const layoutWM = () => {
      let bb;
      try { bb = out.getBBox(); } catch { return; }
      if (!bb.width) return;
      const FS = 200, base = 200;
      const top = bb.y - 10;
      const n = out.getNumberOfChars();
      const endX = out.getExtentOfChar(n - 1).x + out.getExtentOfChar(n - 1).width;
      const ds = FS * 0.17;
      const dx = endX + 12, dy = base - ds;
      const left = bb.x - 14;
      const lineY = base + 30;
      const bottom = lineY + 62;
      const vbH = bottom - top;
      const targetH = Math.min(380, window.innerWidth * (window.innerWidth < 600 ? 0.6 : 0.36));
      const scale = targetH / vbH;
      const right = Math.max(dx + ds + 60, left + wm.clientWidth / scale);
      svgW.setAttribute("viewBox", `${left} ${top} ${right - left} ${vbH}`);

      data.innerHTML = "";
      const lg = wm.querySelector("#wmLine"); lg.setAttribute("x1", left); lg.setAttribute("x2", right);
      // bus de datos: tres carriles con paquetes viajando a distinta velocidad
      const lanes = [lineY - 10, lineY, lineY + 10];
      lanes.forEach((y, li) => {
        const d = `M${left} ${y} L${right} ${y}`;
        el("path", { d, class: "wm-line" + (li === 1 ? "" : " thin") }, data);
        const count = 6 + li * 2;
        for (let k = 0; k < count; k++) {
          const w = [10, 18, 28, 6][(k + li) % 4];
          const r = el("rect", { y: y - 1.6, height: 3.2, width: w, rx: 1.6, class: "wm-pkt" + ((k + li) % 3 === 0 ? " hot" : "") }, data);
          const dur = [3.4, 2.4, 4.2][li] + (k % 3) * 0.35;
          el("animate", { attributeName: "x", from: left - 60, to: right + 20, dur: `${dur}s`, begin: `${-(k * dur) / count}s`, repeatCount: "indefinite" }, r);
        }
      });
      // datos que bajan desde cada letra al bus
      for (let i = 0; i < n; i++) {
        const x = out.getStartPositionOfChar(i).x + out.getExtentOfChar(i).width * 0.42;
        el("line", { x1: x, x2: x, y1: base + 8, y2: lineY - 16, class: "wm-stem" }, data);
        const bit = el("circle", { cx: x, r: 2.4, class: "wm-bit" }, data);
        el("animate", { attributeName: "cy", values: `${base + 8};${lineY - 12}`, dur: "1.1s", begin: `${-i * 0.19}s`, repeatCount: "indefinite" }, bit);
        el("animate", { attributeName: "opacity", values: "0;1;1;0", dur: "1.1s", begin: `${-i * 0.19}s`, repeatCount: "indefinite" }, bit);
        el("rect", { x: x - 5, y: lineY - 15, width: 10, height: 30, rx: 5, class: "wm-port" }, data);
      }
      // barra de sincronización con porcentaje
      const by = lineY + 34;
      const bw = window.innerWidth < 900 ? right - left - 10 : Math.min(right - left - 20, 760);
      el("text", { x: left + 2, y: by - 8, class: "wm-label wm-sync" }, data, "Sincronizando datos");
      el("text", { x: left + bw, y: by - 8, "text-anchor": "end", class: "wm-label wm-pct" }, data, "0%");
      el("rect", { x: left, y: by, width: bw, height: 6, rx: 3, class: "wm-track" }, data);
      el("rect", { x: left, y: by, width: 0, height: 6, rx: 3, class: "wm-bar" }, data);
      el("text", { x: right, y: by + 4, "text-anchor": "end", class: "wm-label wm-tagline" }, data, "Innovación · Tecnología · Excelencia");
      wm.dataset.barW = bw;
      for (const cls of [".wm-halo", ".wm-dot"]) {
        const r = wm.querySelector(cls);
        r.setAttribute("cx", dx + ds / 2); r.setAttribute("cy", dy + ds / 2); r.setAttribute("r", ds / 2);
      }
    };
    layoutWM();
    // ciclo de carga: 0 → 100 %, confirmación y reinicio
    let pct = 0, hold = 0;
    setInterval(() => {
      const bar = wm.querySelector(".wm-bar"), lab = wm.querySelector(".wm-pct"), sync = wm.querySelector(".wm-sync");
      if (!bar) return;
      if (hold > 0) { hold--; if (hold === 0) { pct = 0; sync.textContent = "Sincronizando datos"; wm.classList.remove("synced"); } return; }
      pct = Math.min(100, pct + Math.random() * 4.5 + 0.8);
      bar.setAttribute("width", (+wm.dataset.barW || 0) * pct / 100);
      lab.textContent = Math.floor(pct) + "%";
      if (pct >= 100) { sync.textContent = "Datos sincronizados ✓"; wm.classList.add("synced"); hold = 28; }
    }, 60);
    if (document.fonts) document.fonts.ready.then(layoutWM);
    window.addEventListener("load", layoutWM);
    let wmT; window.addEventListener("resize", () => { clearTimeout(wmT); wmT = setTimeout(layoutWM, 150); });
  }
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  document.querySelectorAll("[data-top]").forEach((a) =>
    a.addEventListener("click", (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); })
  );
  document.querySelectorAll("[data-email]").forEach((el) => { el.textContent = SITE.email; if (el.tagName === "A") el.href = "mailto:" + SITE.email; });
  document.querySelectorAll("[data-mail-link]").forEach((el) => { el.href = "mailto:" + SITE.email; });
  document.querySelectorAll("[data-phone]").forEach((el) => { el.textContent = SITE.phone; if (el.tagName === "A") el.href = "tel:" + SITE.phoneRaw; });
  document.querySelectorAll("[data-wa]").forEach((el) => { if (el.tagName === "A") el.href = "https://wa.me/" + SITE.phoneRaw.replace(/\D/g, ""); });
  document.querySelectorAll("[data-city]").forEach((el) => (el.textContent = SITE.city));
  document.querySelectorAll("[data-hours]").forEach((el) => (el.textContent = SITE.hours));

  /* ---------- Selector de pestañas + menú Sistemas ---------- */
  const nav = document.querySelector(".nav");
  const pill = document.querySelector(".nav-pill");
  const megaEl = document.querySelector(".mega");
  const megaLink = document.querySelector("[data-mega]");
  const curIdx = PAGES.findIndex((p) => p.id === current);
  const store = {
    get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
    del: (k) => { try { sessionStorage.removeItem(k); } catch {} },
  };
  let megaOpen = false;
  let megaTimer = 0;
  let moveTo = () => {};

  if (nav && pill) {
    const navLinks = [...nav.querySelectorAll("a")].filter((a) => a.parentElement === nav);
    const active = navLinks[Math.max(0, curIdx)] || navLinks[0];
    moveTo = (a, instant) => {
      if (!a) return;
      pill.classList.toggle("instant", !!instant);
      pill.style.width = a.offsetWidth + "px";
      pill.style.transform = `translateX(${a.offsetLeft}px)`;
      if (instant) void pill.offsetWidth;
      pill.classList.remove("instant");
    };
    const placeMega = () => {
      if (!megaEl || !megaLink) return;
      const r = megaLink.getBoundingClientRect();
      const w = Math.min(820, window.innerWidth - 24);
      let left = r.left + r.width / 2 - w / 2;
      left = Math.max(12, Math.min(left, window.innerWidth - w - 12));
      megaEl.style.width = w + "px";
      megaEl.style.left = left + "px";
      megaEl.style.transform = megaOpen ? "translate(0, 0)" : "translate(0, 8px)";
    };
    const setMega = (open) => {
      megaOpen = open;
      if (!megaEl || !megaLink) return;
      megaEl.classList.toggle("open", open);
      megaLink.classList.toggle("mega-open", open);
      megaLink.setAttribute("aria-expanded", open ? "true" : "false");
      placeMega();
    };
    const openMega = () => {
      clearTimeout(megaTimer);
      setMega(true);
      moveTo(megaLink);
    };
    const forceCloseMega = () => {
      clearTimeout(megaTimer);
      setMega(false);
    };
    const closeMegaSoon = () => {
      clearTimeout(megaTimer);
      megaTimer = setTimeout(() => {
        setMega(false);
        moveTo(active);
      }, 160);
    };
    const from = parseInt(store.get("vx-nav-from"), 10);
    store.del("vx-nav-from");
    if (!isNaN(from) && navLinks[from] && from !== curIdx) {
      moveTo(navLinks[from], true);
      pill.classList.add("ready");
      requestAnimationFrame(() => requestAnimationFrame(() => moveTo(active)));
    } else {
      moveTo(active, true);
      pill.classList.add("ready");
    }

    navLinks.forEach((a) => {
      a.addEventListener("pointerenter", () => {
        clearTimeout(megaTimer);
        if (a === megaLink) {
          openMega();
          return;
        }
        forceCloseMega();
        moveTo(a);
      });
      // Si el mega estaba abierto, al hacer clic en otra pestaña ciérralo ya
      if (a !== megaLink) {
        a.addEventListener("click", () => forceCloseMega());
      }
    });

    nav.addEventListener("pointerleave", (e) => {
      if (megaEl && e.relatedTarget && (e.relatedTarget === megaEl || megaEl.contains(e.relatedTarget))) return;
      if (megaOpen) closeMegaSoon();
      else moveTo(active);
    });

    window.addEventListener("resize", () => {
      placeMega();
      moveTo(megaOpen && megaLink ? megaLink : active, true);
    });
    if (document.fonts) document.fonts.ready.then(() => moveTo(megaOpen && megaLink ? megaLink : active, true));

    if (megaEl && megaLink) {
      // Solo mantiene abierto el panel; no vuelve a “secuestrar” el selector
      megaEl.addEventListener("pointerenter", () => clearTimeout(megaTimer));
      megaEl.addEventListener("pointerleave", (e) => {
        if (e.relatedTarget && (nav.contains(e.relatedTarget) || e.relatedTarget === megaLink)) return;
        closeMegaSoon();
      });
      megaLink.addEventListener("focus", openMega);
      megaEl.addEventListener("focusout", (e) => {
        if (!megaEl.contains(e.relatedTarget) && e.relatedTarget !== megaLink) {
          forceCloseMega();
          moveTo(active);
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape" || !megaOpen) return;
        forceCloseMega();
        moveTo(active);
      });
      // Clic fuera: cierra
      document.addEventListener("pointerdown", (e) => {
        if (!megaOpen) return;
        if (megaEl.contains(e.target) || megaLink.contains(e.target)) return;
        forceCloseMega();
        moveTo(active);
      });
    }
  }

  /* ---------- Menú móvil ---------- */
  const burger = document.querySelector(".burger");
  const mm = document.querySelector(".mobile-menu");
  if (burger) {
    burger.addEventListener("click", () => {
      const open = document.documentElement.classList.toggle("menu-open");
      document.body.classList.toggle("menu-open", open);
      burger.setAttribute("aria-expanded", open);
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      mm.setAttribute("aria-hidden", !open);
    });
  }

  // Al cambiar de página: recordar origen del indicador + barra de progreso
  const progress = document.createElement("div");
  progress.className = "nav-progress";
  document.body.appendChild(progress);
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.target === "_blank") return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname) return;
    store.set("vx-nav-from", curIdx);
    store.set("vx-int", "1");
    progress.classList.add("go");
  });
  window.addEventListener("pageshow", () => progress.classList.remove("go"));

  /* ---------- Aparición al hacer scroll (IntersectionObserver = más liviano) ---------- */
  const startCount = (el) => {
      const end = parseFloat(el.dataset.count);
      const dec = (el.dataset.count.split(".")[1] || "").length;
      const t0 = performance.now();
      const dur = 1600;
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        const e = 1 - Math.pow(1 - p, 4);
        el.textContent = (end * e).toFixed(dec);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
  };
  const revealEls = document.querySelectorAll(".reveal, .split, [data-count]");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        if (el.hasAttribute("data-count")) startCount(el);
        else el.classList.add("in");
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.01 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => {
      if (el.hasAttribute("data-count")) startCount(el);
      else el.classList.add("in");
    });
  }

  /* ---------- Placa de circuitos interactiva (fondo del inicio) ---------- */
  const canvas = document.getElementById("mesh");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hero = canvas.parentElement;
    let W, H, DPR, G = 26, traces = [], base, lit, raf = null;
    const mouse = { x: -9999, y: -9999, on: false };
    const pulses = [];
    const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    const mkCanvas = () => { const c = document.createElement("canvas"); c.width = W * DPR; c.height = H * DPR; const x = c.getContext("2d"); x.setTransform(DPR, 0, 0, DPR, 0, 0); return [c, x]; };

    const build = () => {
      const r = canvas.getBoundingClientRect();
      DPR = Math.min(1.5, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      canvas.width = W * DPR; canvas.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      G = W < 700 ? 22 : 26;
      const cols = Math.ceil(W / G) + 1, rows = Math.ceil(H / G) + 1;
      const used = new Uint8Array(cols * rows);
      const free = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && !used[r * cols + c];
      traces = [];
      const chips = [];
      // chips (circuitos integrados)
      const nChips = Math.round((cols * rows) / 420);
      for (let k = 0; k < nChips; k++) {
        const cw = 3 + ((Math.random() * 3) | 0), ch = 2 + ((Math.random() * 2) | 0);
        const c0 = 2 + ((Math.random() * (cols - cw - 4)) | 0), r0 = 2 + ((Math.random() * (rows - ch - 4)) | 0);
        let ok = true;
        for (let c = c0 - 1; c <= c0 + cw + 1; c++) for (let r = r0 - 1; r <= r0 + ch + 1; r++) if (!free(c, r)) ok = false;
        if (!ok) continue;
        for (let c = c0 - 1; c <= c0 + cw + 1; c++) for (let r = r0 - 1; r <= r0 + ch + 1; r++) used[r * cols + c] = 1;
        chips.push({ x: c0 * G, y: r0 * G, w: cw * G, h: ch * G });
        // pistas que salen de los pines del chip
        for (let c = c0; c <= c0 + cw; c++) { starts.push([c, r0 - 2, 0, -1]); starts.push([c, r0 + ch + 2, 0, 1]); }
      }
      // pistas tipo PCB (rectas con giros de 45°)
      const tries = Math.round((cols * rows) / 5);
      for (let k = 0; k < tries + starts.length; k++) {
        let c, r, d;
        if (k < starts.length) { [c, r] = starts[k]; d = starts[k][3] === -1 ? 3 : 1; }
        else { c = (Math.random() * cols) | 0; r = (Math.random() * rows) | 0; d = (Math.random() * 4) | 0; }
        if (!free(c, r)) continue;
        const pts = [[c, r]]; used[r * cols + c] = 1;
        const len = 4 + ((Math.random() * 16) | 0);
        for (let i = 0; i < len; i++) {
          if (Math.random() < 0.22) {
            const turn = DIRS[d][0] !== 0 && DIRS[d][1] !== 0 ? [0, 1, 2, 3][(Math.random() * 4) | 0] : [4, 5, 6, 7][(Math.random() * 4) | 0];
            const td = DIRS[turn], cd = DIRS[d];
            if (td[0] * cd[0] + td[1] * cd[1] > 0) d = turn;
          }
          const nc = c + DIRS[d][0], nr = r + DIRS[d][1];
          if (!free(nc, nr)) break;
          c = nc; r = nr; used[r * cols + c] = 1; pts.push([c, r]);
        }
        if (pts.length < 3) continue;
        const P = pts.map(([cc, rr]) => [cc * G, rr * G]);
        let L = 0; const seg = [0];
        for (let i = 1; i < P.length; i++) { L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(L); }
        let mx = 0, my = 0; P.forEach(([x, y]) => { mx += x; my += y; });
        traces.push({ P, L, seg, cx: mx / P.length, cy: my / P.length });
      }
      starts.length = 0;
      const draw = (x, stroke, pad, chipFill, chipStroke, w) => {
        x.lineCap = "round"; x.lineJoin = "round";
        x.strokeStyle = stroke; x.lineWidth = w;
        for (const t of traces) {
          x.beginPath(); x.moveTo(t.P[0][0], t.P[0][1]);
          for (let i = 1; i < t.P.length; i++) x.lineTo(t.P[i][0], t.P[i][1]);
          x.stroke();
          for (const q of [t.P[0], t.P[t.P.length - 1]]) {
            x.beginPath(); x.arc(q[0], q[1], 3.2, 0, Math.PI * 2); x.fillStyle = "#ffffff"; x.fill();
            x.strokeStyle = pad; x.lineWidth = 1.6; x.stroke(); x.strokeStyle = stroke; x.lineWidth = w;
          }
        }
        for (const c of chips) {
          x.fillStyle = chipFill; x.strokeStyle = chipStroke; x.lineWidth = 1.2;
          x.beginPath(); x.roundRect ? x.roundRect(c.x, c.y, c.w, c.h, 4) : x.rect(c.x, c.y, c.w, c.h); x.fill(); x.stroke();
          x.fillStyle = chipStroke;
          for (let px = c.x + G / 2; px < c.x + c.w; px += G / 2) { x.fillRect(px - 1.5, c.y - 5, 3, 5); x.fillRect(px - 1.5, c.y + c.h, 3, 5); }
          x.beginPath(); x.arc(c.x + 8, c.y + 8, 2.5, 0, Math.PI * 2); x.fill();
        }
      };
      let bx, lx;
      [base, bx] = mkCanvas(); draw(bx, "rgba(47,107,255,0.16)", "rgba(47,107,255,0.38)", "rgba(255,255,255,0.75)", "rgba(47,107,255,0.30)", 1.4);
      [lit, lx] = mkCanvas(); draw(lx, "rgba(18,110,255,0.9)", "rgba(14,165,233,1)", "rgba(219,234,254,0.95)", "rgba(37,99,235,0.9)", 1.8);
    };
    const starts = [];

    const pointAt = (t, d) => {
      let i = 1; while (i < t.seg.length - 1 && t.seg[i] < d) i++;
      const a = t.P[i - 1], b = t.P[i], s0 = t.seg[i - 1], s1 = t.seg[i];
      const k = s1 === s0 ? 0 : (d - s0) / (s1 - s0);
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    };
    const spawn = (near) => {
      if (!traces.length || pulses.length > 60) return;
      let t;
      if (near) {
        let best = null, bd = 1e9;
        for (let k = 0; k < 24; k++) { const c = traces[(Math.random() * traces.length) | 0]; const d = Math.hypot(c.cx - mouse.x, c.cy - mouse.y); if (d < bd) { bd = d; best = c; } }
        t = best;
      } else t = traces[(Math.random() * traces.length) | 0];
      pulses.push({ t, d: 0, v: 90 + Math.random() * 160, rev: Math.random() < 0.5, hue: Math.random() < 0.3 ? "34,211,238" : "91,141,255" });
    };

    let last = performance.now(), acc = 0;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(base, 0, 0, W, H);
      // zona iluminada alrededor del cursor
      if (mouse.on) {
        const R = Math.min(300, W * 0.28);
        const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, R);
        g.addColorStop(0, "rgba(56,189,248,0.20)"); g.addColorStop(1, "rgba(56,189,248,0)");
        ctx.fillStyle = g; ctx.fillRect(mouse.x - R, mouse.y - R, R * 2, R * 2);
        [[R, 0.25], [R * 0.7, 0.45], [R * 0.42, 0.85]].forEach(([rr, al]) => {
          ctx.save(); ctx.beginPath(); ctx.arc(mouse.x, mouse.y, rr, 0, Math.PI * 2); ctx.clip();
          ctx.globalAlpha = al; ctx.drawImage(lit, 0, 0, W, H); ctx.restore();
        });
        acc += dt; if (acc > 0.06) { acc = 0; spawn(true); }
      }
      if (Math.random() < 0.18) spawn(false);
      // pulsos eléctricos recorriendo las pistas
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.d += p.v * dt;
        if (p.d >= p.t.L) { pulses.splice(i, 1); continue; }
        const dd = p.rev ? p.t.L - p.d : p.d;
        const [x, y] = pointAt(p.t, dd);
        const [tx, ty] = pointAt(p.t, p.rev ? Math.min(p.t.L, dd + 26) : Math.max(0, dd - 26));
        const gr = ctx.createLinearGradient(tx, ty, x, y);
        gr.addColorStop(0, `rgba(${p.hue},0)`); gr.addColorStop(1, `rgba(${p.hue},0.95)`);
        ctx.strokeStyle = gr; ctx.lineWidth = 2.2; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = `rgba(${p.hue},1)`; ctx.shadowColor = `rgba(${p.hue},1)`; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      }
      raf = requestAnimationFrame(frame);
    };

    build();
    if (reduce) { ctx.drawImage(base, 0, 0, W, H); }
    else raf = requestAnimationFrame(frame);
    let rt;
    window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { build(); if (reduce) ctx.drawImage(base, 0, 0, W, H); }, 150); });
    hero.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true; });
    hero.addEventListener("pointerleave", () => { mouse.on = false; });
    new IntersectionObserver(([en]) => {
      if (reduce) return;
      if (en.isIntersecting) { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
      else { cancelAnimationFrame(raf); raf = null; }
    }).observe(canvas);
  }

  /* ---------- Ecosistema 3D + título con profundidad (inicio) ---------- */
  const eco = document.querySelector("[data-eco]");
  if (eco) {
    const svg = eco.querySelector(".eco-lines");
    const core = eco.querySelector(".eco-core");
    const nodes = [...eco.querySelectorAll(".eco-node")];
    const NS = "http://www.w3.org/2000/svg";
    const center = (el) => ({ x: el.offsetLeft, y: el.offsetTop }); // left/top = centro (translate -50%)

    const drawLines = () => {
      const w = eco.clientWidth, h = eco.clientHeight;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svg.innerHTML = "";
      const c = center(core);
      const pts = nodes.map(center);
      // anillo que une los sistemas entre sí
      const order = [0, 1, 3, 2];
      const ring = document.createElementNS(NS, "path");
      ring.setAttribute("class", "ring");
      ring.setAttribute("d", order.map((i, k) => `${k ? "L" : "M"}${pts[i].x} ${pts[i].y}`).join("") + "Z");
      svg.appendChild(ring);
      // conexiones núcleo → sistema, con pulsos de datos
      pts.forEach((p, i) => {
        const mx = (c.x + p.x) / 2 + (p.y - c.y) * 0.18;
        const my = (c.y + p.y) / 2 - (p.x - c.x) * 0.18;
        const d = `M${c.x} ${c.y} Q${mx} ${my} ${p.x} ${p.y}`;
        const path = document.createElementNS(NS, "path");
        path.setAttribute("class", "link");
        path.setAttribute("d", d);
        svg.appendChild(path);
        [["pulse-halo", 9], ["pulse", 3.5]].forEach(([cls, r]) => {
          const dot = document.createElementNS(NS, "circle");
          dot.setAttribute("class", cls);
          dot.setAttribute("r", r);
          const am = document.createElementNS(NS, "animateMotion");
          am.setAttribute("dur", "2.8s");
          am.setAttribute("repeatCount", "indefinite");
          am.setAttribute("begin", `${-i * 0.7}s`);
          am.setAttribute("path", d);
          if (i % 2) { am.setAttribute("keyPoints", "1;0"); am.setAttribute("keyTimes", "0;1"); am.setAttribute("calcMode", "linear"); }
          dot.appendChild(am);
          svg.appendChild(dot);
        });
      });
    };
    drawLines();
    window.addEventListener("resize", drawLines);
    window.addEventListener("load", drawLines);

    // Inclinación 3D siguiendo el cursor (con balanceo suave en reposo)
    const heroEl = eco.closest(".hero");
    const stage = eco.querySelector(".eco-stage");
    const title = document.querySelector("[data-tilt]");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const st = { nx: 0, ny: 0, tx: 0, ty: 0, active: false };
    heroEl.addEventListener("pointermove", (e) => {
      const r = heroEl.getBoundingClientRect();
      st.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      st.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
      st.active = true;
    }, { passive: true });
    heroEl.addEventListener("pointerleave", () => { st.active = false; });
    if (!reduce) {
      const tick = (t) => {
        const tx = st.active ? st.tx : Math.sin(t / 2600) * 0.35;
        const ty = st.active ? st.ty : Math.cos(t / 3100) * 0.25;
        st.nx += (tx - st.nx) * 0.06;
        st.ny += (ty - st.ny) * 0.06;
        stage.style.setProperty("--rx", `${10 - st.ny * 12}deg`);
        stage.style.setProperty("--ry", `${-14 + st.nx * 22}deg`);
        if (title) {
          title.style.setProperty("--trx", `${-st.ny * 7}deg`);
          title.style.setProperty("--try", `${st.nx * 9}deg`);
          title.style.setProperty("--sx", (-st.nx * 2.4).toFixed(2));
          title.style.setProperty("--sy", (1.6 - st.ny * 1.6).toFixed(2));
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  /* ---------- Ventana de app 3D en páginas de sistema ---------- */
  document.querySelectorAll("[data-app-tilt]").forEach((box) => {
    const app = box.querySelector(".app");
    if (!app || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hero = box.closest("section") || box;
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      app.style.setProperty("--ay", `${-12 + nx * 14}deg`);
      app.style.setProperty("--ax", `${6 - ny * 10}deg`);
    });
    hero.addEventListener("pointerleave", () => { app.style.removeProperty("--ay"); app.style.removeProperty("--ax"); });
  });

  /* ---------- "Ideal para": lista ↔ pines del mapa ---------- */
  document.querySelectorAll(".ideal-map").forEach((box) => {
    const items = [...box.querySelectorAll(".im-item")];
    const pins = [...box.querySelectorAll(".pin")];
    let locked = null;
    const set = (i) => {
      items.forEach((el) => el.classList.toggle("on", el.dataset.pin === String(i)));
      pins.forEach((el) => el.classList.toggle("on", el.dataset.pin === String(i)));
      box.classList.toggle("has-on", i !== null);
    };
    const bind = (el) => {
      el.addEventListener("mouseenter", () => set(el.dataset.pin));
      el.addEventListener("mouseleave", () => set(locked));
      el.addEventListener("click", () => { locked = locked === el.dataset.pin ? null : el.dataset.pin; set(locked); });
    };
    items.forEach(bind); pins.forEach(bind);
  });

  /* ---------- Tarjetas bento: inclinación 3D (throttle por rAF) ---------- */
  if (matchMedia("(hover: hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.querySelectorAll("[data-tilt3d]").forEach((card) => {
      let mx = 0, my = 0, pending = false;
      const paint = () => {
        pending = false;
        const r = card.getBoundingClientRect();
        const x = (mx - r.left) / r.width, y = (my - r.top) / r.height;
        card.style.setProperty("--ry", `${(x - 0.5) * 8}deg`);
        card.style.setProperty("--rx", `${(0.5 - y) * 8}deg`);
        card.style.setProperty("--mx", `${x * 100}%`);
        card.style.setProperty("--my", `${y * 100}%`);
      };
      card.addEventListener("pointermove", (e) => {
        mx = e.clientX; my = e.clientY;
        if (!pending) { pending = true; requestAnimationFrame(paint); }
      }, { passive: true });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ---------- Malla decorativa para bandas CTA ---------- */
  document.querySelectorAll("svg.bg-mesh").forEach((svg) => {
    const w = 1400, h = 600, g = 100;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    let s = "";
    const pt = [];
    for (let j = 0; j <= h / g + 1; j++) {
      pt[j] = [];
      for (let i = 0; i <= w / g + 1; i++) {
        const k = i * 31 + j * 17;
        pt[j][i] = [i * g + Math.sin(k) * 26, j * g + Math.cos(k * 1.3) * 26];
      }
    }
    for (let j = 0; j < pt.length; j++) for (let i = 0; i < pt[j].length; i++) {
      const [x, y] = pt[j][i];
      if (pt[j][i + 1]) s += `M${x} ${y}L${pt[j][i + 1][0]} ${pt[j][i + 1][1]}`;
      if (pt[j + 1]) s += `M${x} ${y}L${pt[j + 1][i][0]} ${pt[j + 1][i][1]}`;
      if (pt[j + 1] && pt[j + 1][i + 1]) s += `M${x} ${y}L${pt[j + 1][i + 1][0]} ${pt[j + 1][i + 1][1]}`;
    }
    svg.innerHTML = `<path d="${s}" stroke="#ffffff" stroke-width="1" fill="none"/>` +
      pt.flat().map(([x, y]) => `<rect x="${x - 3}" y="${y - 3}" width="6" height="6" fill="#1257f0" stroke="#ffffff"/>`).join("");
  });

  /* ---------- Pestañas de servicios ---------- */
  const tabs = document.querySelectorAll(".svc-tabs .tab");
  if (tabs.length) {
    const select = (id, push) => {
      tabs.forEach((t) => t.setAttribute("aria-selected", t.dataset.tab === id));
      document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === id));
      if (push) history.replaceState(null, "", "#" + id);
    };
    tabs.forEach((t) => t.addEventListener("click", () => {
      select(t.dataset.tab, true);
      if (window.innerWidth < 900) document.getElementById(t.dataset.tab).scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    const hash = location.hash.slice(1);
    if (hash && document.getElementById(hash)?.classList.contains("panel")) {
      select(hash);
      setTimeout(() => document.querySelector(".svc-tabs").scrollIntoView({ block: "start" }), 50);
    }
  }

  /* ---------- Filtro de proyectos ---------- */
  const filters = document.querySelectorAll("[data-filter]");
  if (filters.length) {
    const cards = document.querySelectorAll(".project-list .work-card");
    const count = document.querySelector("[data-count-out]");
    filters.forEach((b) => b.addEventListener("click", () => {
      filters.forEach((x) => x.classList.toggle("on", x === b));
      const f = b.dataset.filter;
      let n = 0;
      cards.forEach((c) => {
        const show = f === "all" || c.dataset.cat.split(" ").includes(f);
        c.classList.toggle("hide", !show);
        if (show) n++;
      });
      if (count) count.textContent = `${pad(n)} proyectos`;
    }));
  }

  /* ---------- Línea de tiempo (proceso) ---------- */
  const tl = document.querySelector(".timeline");
  if (tl) {
    const bar = tl.querySelector(".track i");
    const phases = tl.querySelectorAll(".phase");
    const upd = () => {
      const r = tl.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.55 - r.top) / r.height));
      bar.style.setProperty("--p", (p * 100).toFixed(1) + "%");
      phases.forEach((ph) => ph.classList.toggle("on", ph.getBoundingClientRect().top < vh * 0.55));
    };
    window.addEventListener("scroll", upd, { passive: true });
    upd();
  }

  /* ---------- Cómo funciona: tabs por sistema ---------- */
  document.querySelectorAll("[data-how-board]").forEach((board) => {
    const tabs = [...board.querySelectorAll("[data-how-tab]")];
    const panels = [...board.querySelectorAll("[data-how-panel]")];
    const show = (id) => {
      tabs.forEach((t) => {
        const on = t.dataset.howTab === id;
        t.classList.toggle("on", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      panels.forEach((p) => {
        const on = p.dataset.howPanel === id;
        p.classList.toggle("on", on);
        p.hidden = !on;
      });
    };
    tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.howTab)));
  });

  /* ---------- Formulario de contacto ---------- */
  const form = document.querySelector(".form");
  if (form) {
    const range = form.querySelector("input[type=range]");
    const out = form.querySelector("output");
    const usersStep = form.querySelector("[data-users-step]");
    const datosQn = form.querySelector("[data-datos-step] .qn");
    const fmt = (v) => {
      v = +v;
      if (v >= 100) return "100+ usuarios";
      return v + (v === 1 ? " usuario" : " usuarios");
    };
    if (range) { const u = () => (out.textContent = fmt(range.value)); range.addEventListener("input", u); u(); }

    const syncNeed = () => {
      const soporte = form.querySelector('input[name="necesidad"]:checked')?.value === "soporte";
      if (usersStep) {
        usersStep.hidden = soporte;
        if (range) range.disabled = soporte;
      }
      if (datosQn) datosQn.textContent = soporte ? "03" : "04";
    };
    form.querySelectorAll('input[name="necesidad"]').forEach((r) => r.addEventListener("change", syncNeed));
    syncNeed();

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const fd = new FormData(form);
      const sistemas = fd.getAll("sistema");
      const payload = {
        sistemas,
        necesidad: fd.get("necesidad") || "",
        usuarios: fd.get("usuarios") || "",
        nombre: (fd.get("nombre") || "").toString().trim(),
        empresa: (fd.get("empresa") || "").toString().trim(),
        ruc: (fd.get("ruc") || "").toString().trim(),
        correo: (fd.get("correo") || "").toString().trim(),
        telefono: (fd.get("telefono") || "").toString().trim(),
        mensaje: (fd.get("mensaje") || "").toString().trim(),
      };
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        const res = await fetch("/api/demo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || "Error al enviar");
        form.classList.add("sent");
        form.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (err) {
        alert(err.message || "No se pudo enviar. Intenta de nuevo.");
      } finally {
        if (btn) btn.disabled = false;
      }
    });
    form.querySelector("[data-reset]")?.addEventListener("click", () => {
      form.reset();
      form.classList.remove("sent");
      range && range.dispatchEvent(new Event("input"));
      syncNeed();
    });
  }

  /* ---------- Reloj local ---------- */
  const clock = document.querySelector("[data-clock]");
  if (clock) {
    const tz = clock.dataset.clock;
    const u = () => (clock.textContent = new Date().toLocaleTimeString("es-PE", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    u(); setInterval(u, 1000);
  }

  /* ---------- Universo de módulos (Agro / Almacén / etc.) ---------- */
  document.querySelectorAll("[data-agro-uni]").forEach((box) => {
    const nodes = [...box.querySelectorAll(".au-node")];
    const title = box.querySelector(".au-title");
    const desc = box.querySelector(".au-desc");
    const points = box.querySelector(".au-points");
    const use = box.querySelector(".au-use");
    const tags = box.querySelector(".au-tags");
    const split = (v) => (v || "").split("|").map((t) => t.trim()).filter(Boolean);
    const paint = (n) => {
      nodes.forEach((x) => x.classList.toggle("on", x === n));
      box.classList.add("has-on");
      if (title) title.textContent = n.dataset.title || "";
      if (desc) desc.textContent = n.dataset.desc || "";
      if (points) points.innerHTML = split(n.dataset.points).map((t) => `<li>${t}</li>`).join("");
      if (use) {
        const t = n.dataset.use || "";
        use.hidden = !t;
        use.innerHTML = t ? `<strong>Para quién</strong>${t}` : "";
      }
      if (tags) tags.innerHTML = split(n.dataset.tags).map((t) => `<li>${t}</li>`).join("");
    };
    nodes.forEach((n) => {
      const go = () => paint(n);
      n.addEventListener("mouseenter", go);
      n.addEventListener("focus", go);
      n.addEventListener("click", go);
    });
    const first = nodes.find((n) => n.classList.contains("on")) || nodes[0];
    if (first) paint(first);
  });
})();
