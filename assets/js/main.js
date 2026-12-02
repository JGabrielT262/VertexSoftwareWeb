/* ==========================================================================
   VERTEX SOFTWARE — Script principal
   Cabecera y pie se generan aquí para editarlos en un solo lugar.
   ========================================================================== */
(() => {
  "use strict";

  /* ---------- Datos de la empresa (editar aquí) ---------- */
  const SITE = {
    company: "Vertex Global Perú",
    ruc: "15607600586",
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
    { href: "vex-restaurant-pos.html", name: "Vex Restaurant POS", desc: "Mesas, comandas a cocina, recetas y caja", icon: "vex-restaurant-pos", color: "#e8730c" },
  ];

  // Cada página abre siempre arriba (evita que el navegador la abra a media página)
  try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch {}
  if (!location.hash) window.scrollTo(0, 0);
  window.addEventListener("pageshow", (e) => { if (e.persisted && !location.hash) window.scrollTo(0, 0); });

  const current = document.body.dataset.page || "inicio";
  const pad = (n) => String(n).padStart(2, "0");
  const ARROW = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M1 11L11 1M11 1H3M11 1V9" stroke="currentColor" stroke-width="1.5"/></svg>';

  /* ---------- Analítica propia: visitante, sesión, tiempo en página y scroll ---------- */
  if (current !== "admin" && /^https?:$/.test(location.protocol) && !navigator.webdriver && !/claude\.ai|claudeusercontent/.test(location.hostname)) {
    try {
      const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } return v; };
      const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
      let vid = store("vx-vid"); if (!vid) vid = store("vx-vid", uid());
      const t0 = Date.now();
      let sid = store("vx-sid");
      if (!sid || t0 - (+store("vx-sid-t") || 0) > 30 * 60 * 1000) sid = store("vx-sid", uid());
      store("vx-sid-t", String(t0));
      const qs = new URLSearchParams(location.search);
      let id = 0, active = 0, since = document.visibilityState === "visible" ? t0 : 0, maxScroll = 0;
      const seconds = () => Math.round((active + (since ? Date.now() - since : 0)) / 1000);
      const onScroll = () => {
        const h = document.documentElement.scrollHeight || 1;
        maxScroll = Math.max(maxScroll, Math.min(100, Math.round(((scrollY + innerHeight) / h) * 100)));
      };
      addEventListener("scroll", onScroll, { passive: true });
      const ping = (beacon) => {
        if (!id) return;
        store("vx-sid-t", String(Date.now()));
        const body = JSON.stringify({ id, vid, dur: seconds(), scroll: maxScroll });
        if (beacon && navigator.sendBeacon) navigator.sendBeacon("/api/visit/ping", new Blob([body], { type: "application/json" }));
        else fetch("/api/visit/ping", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
      };
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") { if (since) { active += Date.now() - since; since = 0; } ping(true); }
        else since = Date.now();
      });
      addEventListener("pagehide", () => ping(true));
      setInterval(() => { if (document.visibilityState === "visible") ping(false); }, 20000);
      addEventListener("load", onScroll);
      fetch("/api/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vid, sid,
          path: location.pathname + location.search,
          page: current,
          title: document.title || "",
          referrer: document.referrer || "",
          utm_source: qs.get("utm_source") || "", utm_medium: qs.get("utm_medium") || "", utm_campaign: qs.get("utm_campaign") || "",
          lang: navigator.language || "",
          tz: (Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || "",
          screen: `${screen.width}x${screen.height}`,
        }),
        keepalive: true,
      }).then((r) => r.json()).then((d) => { if (d && d.id) id = d.id; }).catch(() => {});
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
        <a href="index.html" class="brand" aria-label="Vertex Global Perú — inicio">
          <img src="assets/img/logo-vertex-global-blanco.png" alt="Vertex Global Perú" width="180" height="40">
        </a>
        <nav class="nav" aria-label="Principal">${links}</nav>
        <div class="header-cta">
          <div class="lang" data-lang data-no-i18n>
            <button type="button" class="lang-btn" aria-expanded="false" aria-haspopup="listbox" aria-label="Idioma">
              <svg class="lang-globe" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>
              <span data-lang-cur>ES</span>
              <svg class="lang-chev" viewBox="0 0 10 10" fill="none" aria-hidden="true"><path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" stroke-width="1.5"/></svg>
            </button>
            <div class="lang-menu" role="listbox" aria-label="Idioma">
              <button type="button" role="option" data-set-lang="es" aria-selected="true">Español</button>
              <button type="button" role="option" data-set-lang="en" aria-selected="false">English</button>
              <button type="button" role="option" data-set-lang="pt" aria-selected="false">Português</button>
            </div>
          </div>
          <a href="contacto.html" class="btn cta-sm">Solicitar demo <span class="arr">${ARROW}</span></a>
        </div>
        <button class="burger" aria-label="Abrir menú" aria-expanded="false"><span></span><span></span></button>
      </div>
    </header>
    ${mega}
    <div class="mobile-menu" aria-hidden="true">
      <nav aria-label="Móvil">${mlinks}<a href="contacto.html">Solicitar demo<span>→</span></a></nav>
      <div class="mono muted">${SITE.email}<br>${SITE.phone}</div>
    </div>`;
  };

  /* ---------- Pie ---------- */
  const footerHTML = () => `
    <footer class="footer">
      <div class="wrap">
        <div class="cols">
          <div>
            <a href="index.html" class="brand brand--lg"><img src="assets/img/logo-vertex-global-blanco.png" alt="Vertex Global Perú" width="180" height="40" loading="lazy"></a>
            <p class="muted" style="max-width:34ch;margin:22px 0 0"><strong>Vertex Global Perú</strong> — donde la tecnología alcanza su máximo potencial. Rentamos sistemas listos para operar tu negocio: sin inversión inicial, siempre actualizados.</p>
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
          <span>© <span data-year></span> Vertex Global Perú · RUC ${SITE.ruc}. Todos los derechos reservados.</span>
          <span class="ft-legal"><a href="privacidad.html">Privacidad</a> · <a href="terminos.html">Términos</a> · <a href="admin.html" class="ft-admin" rel="nofollow noopener" target="_blank"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>Iniciar sesión</a></span>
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
  document.querySelectorAll("[data-office]").forEach((el) => {
    const now = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Lima" }));
    const d = now.getDay(), h = now.getHours() + now.getMinutes() / 60;
    const open = d >= 1 && d <= 5 && h >= 9 && h < 18;
    el.classList.toggle("off", !open);
    el.querySelector("[data-office-title]").textContent = open ? "Atendiendo ahora" : "Fuera de horario";
    el.querySelector("[data-office-sub]").textContent = open ? SITE.hours : "Te respondemos a primera hora";
  });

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
    if (curIdx < 0) nav.classList.add("no-active");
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
      const w = Math.min(860, window.innerWidth - 24);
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
  if (burger && mm) {
    const setMenu = (open) => {
      document.documentElement.classList.toggle("menu-open", open);
      document.body.classList.toggle("menu-open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      mm.setAttribute("aria-hidden", open ? "false" : "true");
    };
    burger.addEventListener("click", () => {
      setMenu(!document.documentElement.classList.contains("menu-open"));
    });
    mm.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => setMenu(false));
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.documentElement.classList.contains("menu-open")) {
        setMenu(false);
        burger.focus();
      }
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
    const ctx = canvas.getContext("2d", { alpha: true, desynchronized: true });
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobileMesh = matchMedia("(max-width: 720px)").matches;
    const hero = canvas.parentElement;
    let W, H, DPR, G = 26, traces = [], base, lit, raf = null;
    const mouse = { x: -9999, y: -9999, on: false };
    const pulses = [];
    const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    const mkCanvas = () => { const c = document.createElement("canvas"); c.width = W * DPR; c.height = H * DPR; const x = c.getContext("2d"); x.setTransform(DPR, 0, 0, DPR, 0, 0); return [c, x]; };

    const build = () => {
      const r = canvas.getBoundingClientRect();
      DPR = Math.min(mobileMesh ? 1 : 1.5, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      canvas.width = W * DPR; canvas.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      G = mobileMesh ? 30 : (W < 700 ? 22 : 26);
      const cols = Math.ceil(W / G) + 1, rows = Math.ceil(H / G) + 1;
      const used = new Uint8Array(cols * rows);
      const free = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && !used[r * cols + c];
      traces = [];
      const chips = [];
      // chips (circuitos integrados)
      const nChips = Math.round((cols * rows) / (mobileMesh ? 640 : 420));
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
      const tries = Math.round((cols * rows) / (mobileMesh ? 9 : 5));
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
      if (!traces.length || pulses.length > (mobileMesh ? 22 : 60)) return;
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
      if (document.documentElement.classList.contains("menu-open")) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(base, 0, 0, W, H);
      // zona iluminada alrededor del cursor
      if (mouse.on && !mobileMesh) {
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
      if (Math.random() < (mobileMesh ? 0.08 : 0.18)) spawn(false);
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
    const compactEco = () => matchMedia("(max-width: 720px)").matches;

    const drawLines = () => {
      if (compactEco()) { svg.innerHTML = ""; return; }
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
    if (!reduce && !compactEco()) {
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

  /* ---------- Bento: estados animados ---------- */
  (() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const list = document.querySelector(".sys-list");
    if (list) {
      const rows = [...list.children];
      let k = 0, hold = false;
      const set = (i) => { k = i; rows.forEach((r, j) => r.classList.toggle("on", j === i)); };
      set(0);
      if (!still) setInterval(() => { if (!hold) set((k + 1) % rows.length); }, 2600);
      rows.forEach((r, i) => r.addEventListener("pointerenter", () => { hold = true; set(i); }));
      list.addEventListener("pointerleave", () => { hold = false; });
    }
    const rent = document.querySelector(".rentc");
    if (rent) {
      const ms = [...rent.querySelectorAll(".rc-months span")];
      const dot = rent.querySelector(".rc-dot");
      let m = 0;
      const paint = () => {
        dot.style.left = `${((m + 0.5) / ms.length) * 100}%`;
        ms.forEach((s, j) => { s.classList.toggle("paid", j <= m); s.classList.toggle("now", j === m); });
      };
      paint();
      if (!still) setInterval(() => {
        if (!rent.closest(".in")) return;
        if (m === ms.length - 1) { dot.classList.add("jump"); m = 0; paint(); void dot.offsetWidth; dot.classList.remove("jump"); }
        else { m++; paint(); }
      }, 750);
    }
    const dep = document.querySelector(".deploy");
    if (dep) {
      const steps = [...dep.querySelectorAll(".dp-steps li")];
      const bar = dep.querySelector(".dp-track i");
      const txt = dep.querySelector(".dp-txt");
      const labels = ["Preparando demo", "Configurando sistema", "Activando", "En operación"];
      const seq = [0, 1, 2, 3, 3, 3, 3];
      let t = still ? seq.length - 1 : 0;
      const paint = () => {
        const s = seq[t];
        steps.forEach((li, j) => { li.classList.toggle("done", j < s); li.classList.toggle("act", j === s); });
        bar.style.setProperty("--f", Math.min(s, 2) / 2);
        txt.textContent = labels[s];
        dep.classList.toggle("live", s === 3);
      };
      paint();
      if (!still) setInterval(() => { if (!dep.closest(".in")) return; t = (t + 1) % seq.length; paint(); }, 1400);
    }
  })();

  /* ---------- Páginas legales: índice activo + progreso de lectura ---------- */
  document.querySelectorAll("[data-legal]").forEach((box) => {
    const links = [...box.querySelectorAll("[data-toc]")];
    const secs = links.map((a) => document.getElementById(a.dataset.toc)).filter(Boolean);
    const bar = box.querySelector(".lg-prog i"), doc = box.querySelector(".lg-doc");
    let last = null, ticking = false;
    const upd = () => {
      ticking = false;
      let cur = secs[0];
      for (const s of secs) if (s.getBoundingClientRect().top < innerHeight * 0.32) cur = s;
      if (cur !== last) {
        last = cur;
        links.forEach((a) => a.classList.toggle("on", a.dataset.toc === cur.id));
        const on = links.find((a) => a.dataset.toc === cur.id);
        const nav = on && on.closest(".lg-toc");
        if (nav && nav.scrollHeight > nav.clientHeight) nav.scrollTo({ top: on.offsetTop - nav.clientHeight / 2, behavior: "smooth" });
      }
      const r = doc.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.4 - r.top) / Math.max(1, r.height - innerHeight * 0.5)));
      bar.style.width = (p * 100).toFixed(1) + "%";
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  });

  /* ---------- Soluciones: mapa 3D del Perú por regiones (canvas) ---------- */
  document.querySelectorAll("[data-peru]").forEach((sec) => {
    const DEP = JSON.parse(sec.querySelector("#peru-data").textContent);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const SYS = {
      agro: ["Agro Vertex", "agro-vertex", "#1593c9"], almacen: ["Vertex Almacén", "vertex-almacen", "#23408e"],
      documentos: ["Vertex Documentos", "vertex-documentos", "#1565e6"], pos: ["Vex Market POS", "vex-market-pos", "#7a2ee8"],
      rest: ["Vex Restaurant POS", "vex-restaurant-pos", "#e8730c"],
    };
    const OUT = [[-80.34,-3.39],[-80.3,-3.95],[-79.95,-4.4],[-79.45,-4.5],[-79.05,-4.95],[-78.68,-4.55],[-78.35,-3.45],[-77.85,-3.0],[-76.65,-2.6],[-75.55,-1.55],[-75.2,-0.95],[-75.25,-0.05],[-74.75,-0.45],[-74.3,-0.95],[-73.6,-1.3],[-73.1,-2.0],[-72.6,-2.45],[-71.75,-2.15],[-70.9,-2.3],[-70.3,-2.6],[-70.05,-3.8],[-69.95,-4.22],[-70.7,-4.6],[-71.8,-5.0],[-72.8,-5.9],[-73.15,-6.6],[-73.8,-7.6],[-73.6,-8.6],[-72.9,-9.3],[-72.2,-9.95],[-71.3,-9.98],[-70.55,-9.45],[-70.6,-10.9],[-69.57,-10.95],[-68.68,-12.5],[-68.85,-12.95],[-68.95,-14.0],[-69.35,-14.8],[-69.15,-15.3],[-69.0,-16.0],[-68.85,-16.3],[-69.6,-17.25],[-69.5,-17.5],[-69.95,-18.1],[-70.37,-18.35],[-71.35,-17.65],[-72.02,-17.03],[-72.7,-16.62],[-73.5,-16.2],[-74.25,-15.85],[-75.1,-15.4],[-75.9,-14.6],[-76.3,-13.85],[-76.4,-13.1],[-77.2,-12.05],[-77.65,-11.1],[-78.2,-10.1],[-78.6,-9.1],[-79.05,-8.1],[-79.55,-7.3],[-79.9,-6.8],[-80.4,-6.3],[-80.85,-5.85],[-81.2,-5.8],[-81.15,-5.1],[-81.33,-4.67],[-81.27,-4.4],[-81.05,-4.1],[-80.65,-3.75],[-80.45,-3.57]];
    const K = 50, COS = Math.cos((9.5 * Math.PI) / 180), LON0 = -81.6, LAT0 = 0.3;
    const P = ([lon, lat]) => [(lon - LON0) * K * COS, (LAT0 - lat) * K];
    const MW = P([-68.4, 0])[0], MH = P([0, -18.7])[1], MCX = MW / 2, MCY = MH / 2;
    const poly = OUT.map(P);
    const inside = (x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };

    // Puntos del mapa asignados a la región más cercana (Voronoi por semillas)
    const seeds = []; DEP.forEach((d, i) => d.seeds.forEach((s) => seeds.push([...P(s), i])));
    const GAP = 11.5, pts = [];
    for (let y = GAP / 2; y < MH; y += GAP) for (let x = GAP / 2; x < MW; x += GAP) {
      if (!inside(x, y)) continue;
      let best = 0, bd = Infinity;
      for (const [sx, sy, di] of seeds) { const q = (sx - x) ** 2 + (sy - y) ** 2; if (q < bd) { bd = q; best = di; } }
      pts.push([x, y, best]);
    }
    DEP.forEach((d, i) => {
      if (pts.some((p) => p[2] === i)) return;
      const [cx, cy] = P(d.cap); let bi = 0, bd = Infinity;
      pts.forEach((p, k) => { const q = (p[0] - cx) ** 2 + (p[1] - cy) ** 2; if (q < bd) { bd = q; bi = k; } });
      pts[bi][2] = i;
    });
    const N = pts.length, PX = new Float32Array(N), PY = new Float32Array(N), PD = new Uint8Array(N), SX = new Float32Array(N), SY = new Float32Array(N);
    pts.forEach((p, i) => { PX[i] = p[0] - MCX; PY[i] = p[1] - MCY; PD[i] = p[2]; });
    const byDep = DEP.map((_, i) => { const a = []; for (let k = 0; k < N; k++) if (PD[k] === i) a.push(k); return a; });

    // Colores
    const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    const W3 = [255, 255, 255], B3 = [10, 20, 50];
    const COL = DEP.map((d, i) => {
      const c = rgb(d.c);
      return { base: css(mix(c, W3, i % 2 ? 0.5 : 0.64)), hot: css(c), top: css(mix(c, W3, 0.28)), side: css(mix(c, B3, 0.18)), raw: c };
    });

    // Lienzo
    const canvas = sec.querySelector(".pz-canvas"), ctx = canvas.getContext("2d"), map = sec.querySelector(".pz-map");
    const tip = sec.querySelector(".pz-tip");
    let cw = 0, ch = 0, dpr = 1, S = 1, OX = 0, OY = 0;
    const BASE_RZ = -0.1, BASE_T = 0.98;
    let rz = BASE_RZ, tl = BASE_T, trz = BASE_RZ, ttl = BASE_T;
    const fit = () => {
      // Límites considerando toda la inclinación posible con el cursor
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const rot of [BASE_RZ - 0.12, BASE_RZ, BASE_RZ + 0.12]) for (const tt of [BASE_T - 0.08, BASE_T + 0.08]) {
        const c = Math.cos(rot), s = Math.sin(rot), ct = Math.cos(tt);
        for (const [x, y] of poly) { const a = x - MCX, b = y - MCY, xr = a * c - b * s, yr = (a * s + b * c) * ct; x0 = Math.min(x0, xr); x1 = Math.max(x1, xr); y0 = Math.min(y0, yr); y1 = Math.max(y1, yr); }
      }
      const padT = 78, padB = 46, padX = 34;
      S = Math.min((cw - padX * 2) / (x1 - x0), (ch - padT - padB) / (y1 - y0));
      OX = cw / 2 - ((x0 + x1) / 2) * S; OY = padT + (ch - padT - padB) / 2 - ((y0 + y1) / 2) * S;
    };
    const resize = () => {
      const r = canvas.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); cw = r.width; ch = r.height;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); fit();
    };
    let cR, sR, cT, sT;
    const proj = (x, y, z) => { const xr = x * cR - y * sR, yr = x * sR + y * cR; return [OX + xr * S, OY + (yr * cT - z * sT) * S, yr]; };

    // Estado
    let sel = 0, hov = -1, auto = !still, lastAct = 0;
    const H = new Float32Array(DEP.length);
    const HMAX = 30, R = 3.7;
    const capOf = (i) => { const [x, y] = P(DEP[i].cap); return [x - MCX, y - MCY]; };
    const HQ = (() => { const [x, y] = P([-79.43, -7.22]); return [x - MCX, y - MCY]; })();
    const roundRect = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
    const label = (i, txt, dark) => {
      const [x, y] = i === -2 ? HQ : capOf(i);
      const h = i >= 0 ? H[i] * HMAX : 0;
      const [bx, by] = proj(x, y, h), lift = i === -2 ? 26 : 30 + H[Math.max(0, i)] * 16;
      ctx.strokeStyle = dark ? "rgba(15,29,58,.6)" : css(COL[i].raw, .85); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - lift); ctx.stroke();
      ctx.fillStyle = dark ? "#0f1d3a" : COL[i].hot; ctx.beginPath(); ctx.arc(bx, by, 3.5, 0, 7); ctx.fill();
      ctx.font = `600 ${dark ? 11.5 : 13}px "Inter Tight", system-ui, sans-serif`;
      const w = ctx.measureText(txt).width + 22, hh = dark ? 22 : 26, lx = Math.min(Math.max(6, bx - w / 2), cw - w - 6), ly = Math.max(6, by - lift - hh);
      ctx.shadowColor = "rgba(15,29,58,.25)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
      ctx.fillStyle = dark ? "#0f1d3a" : COL[i].hot; roundRect(lx, ly, w, hh, hh / 2); ctx.fill();
      ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(txt, lx + w / 2, ly + hh / 2 + 0.5);
    };

    const draw = (t) => {
      cR = Math.cos(rz); sR = Math.sin(rz); cT = Math.cos(tl); sT = Math.sin(tl);
      ctx.clearRect(0, 0, cw, ch);
      // Sombra
      const [gx, gy] = proj(0, 0, -30);
      const rad = Math.min(cw, ch) * 0.42;
      const sh = ctx.createRadialGradient(gx, gy, 10, gx, gy, rad);
      sh.addColorStop(0, "rgba(30,60,140,.16)"); sh.addColorStop(1, "rgba(30,60,140,0)");
      ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(gx, gy, rad, 0, 6.283); ctx.fill();
      // Losa con grosor
      const path = (z) => { ctx.beginPath(); poly.forEach(([x, y], k) => { const [X, Y] = proj(x - MCX, y - MCY, z); k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); };
      const g = ctx.createLinearGradient(0, OY - 200, 0, OY + 300); g.addColorStop(0, "#9cc0ff"); g.addColorStop(1, "#2f5fd6");
      for (let z = -16; z < 0; z += 4) { path(z); ctx.fillStyle = g; ctx.fill(); }
      path(0); const tg = ctx.createLinearGradient(0, OY - 250, cw, OY + 250); tg.addColorStop(0, "#ffffff"); tg.addColorStop(1, "#e3ecff");
      ctx.fillStyle = tg; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "rgba(47,107,255,.55)"; ctx.stroke();
      // Altura animada por región
      for (let i = 0; i < DEP.length; i++) { const tgt = i === sel ? 1 : i === hov ? 0.7 : 0; H[i] += (tgt - H[i]) * 0.14; if (Math.abs(tgt - H[i]) < 0.002) H[i] = tgt; }
      // Puntos planos (agrupados por región = pocas llamadas de dibujo)
      const rx = R * S, ry = R * S * cT;
      for (let i = 0; i < DEP.length; i++) {
        const list = byDep[i], raised = H[i] > 0.04;
        ctx.fillStyle = raised ? COL[i].side : COL[i].base; ctx.beginPath();
        for (const k of list) { const [X, Y] = proj(PX[k], PY[k], 0); SX[k] = X; SY[k] = Y; ctx.moveTo(X + rx, Y); ctx.ellipse(X, Y, rx, ry, 0, 0, 6.283); }
        ctx.fill();
      }
      // Columnas 3D de la región activa (de atrás hacia adelante)
      const up = [];
      for (let i = 0; i < DEP.length; i++) if (H[i] > 0.04) for (const k of byDep[i]) up.push(k);
      if (up.length) {
        const yr = (k) => PX[k] * sR + PY[k] * cR;
        up.sort((a, b) => yr(a) - yr(b));
        for (const k of up) {
          const d = PD[k], wave = still ? 1 : 0.82 + 0.18 * Math.sin(t / 520 + PX[k] * 0.06 + PY[k] * 0.04);
          const h = H[d] * HMAX * wave * S * sT, X = SX[k], Y = SY[k];
          ctx.fillStyle = COL[d].side; ctx.fillRect(X - rx, Y - h, rx * 2, h);
          ctx.beginPath(); ctx.ellipse(X, Y, rx, ry, 0, 0, 6.283); ctx.fill();
          ctx.fillStyle = COL[d].top; ctx.beginPath(); ctx.ellipse(X, Y - h, rx, ry, 0, 0, 6.283); ctx.fill();
        }
      }
      // Etiquetas
      label(-2, "Vertex Global Perú · Chepén", true);
      if (hov >= 0 && hov !== sel) label(hov, DEP[hov].name);
      label(sel, DEP[sel].name);
    };

    let visible = true, raf = 0;
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      const r = canvas.getBoundingClientRect(); visible = r.bottom > 0 && r.top < innerHeight;
      if (!visible) return;
      rz += (trz - rz) * 0.08; tl += (ttl - tl) * 0.08;
      if (auto && t - lastAct > 4500) { lastAct = t; select((sel + 1) % DEP.length, false); }
      draw(t);
    };

    // Panel y tarjeta flotante
    const panel = sec.querySelector(".pz-panel"), selEl = sec.querySelector(".pz-select select");
    const FEAT = {
      agro: ["Costos por lote", "Planillas de campo", "Cosecha"],
      almacen: ["Kardex", "Lotes y vencimientos", "Guías de salida"],
      pos: ["Boletas y facturas SUNAT", "Varias cajas", "Stock al vender"],
      documentos: ["Nube segura", "Permisos", "Búsqueda rápida"],
      rest: ["Mapa de mesas", "Comandas a cocina", "Recetas e insumos"],
    };
    const sysBadge = (s) => { const [n, slug, c] = SYS[s]; return `<span class="ps-sys" style="--p:${c}"><img src="assets/img/eco/${slug}.png" alt="" width="26" height="26"><em>${n}</em></span>`; };
    let shown = -1, pending = -1, fadeT = 0;
    const secsBox = panel.querySelector(".pz-secs");
    // Ajusta la densidad de la lista para que siempre quepa sin scroll
    const fitList = () => {
      const over = () => secsBox.scrollHeight > secsBox.clientHeight + 1;
      secsBox.classList.remove("dense", "denser", "cols");
      for (const c of ["dense", "cols", "denser"]) { if (!over()) break; secsBox.classList.add(c); }
      if (secsBox.classList.contains("cols") && !secsBox.classList.contains("denser")) { secsBox.classList.remove("dense"); if (over()) secsBox.classList.add("dense"); }
    };
    const paint = (i) => {
      const d = DEP[i];
      sec.style.setProperty("--zc", d.c);
      panel.querySelector(".pz-name").textContent = d.name;
      panel.querySelector(".pz-meta").innerHTML = `<span>Capital: ${d.capital}</span><b>${d.macro}</b>`;
      panel.querySelector(".pz-acts").innerHTML = d.act.map((a, k) => `<span style="--k:${k}">${a}</span>`).join("");
      secsBox.innerHTML = d.sec.map(([n, det, s], k) => `<a class="pz-row" href="${SYS[s][1]}.html" style="--k:${k};--p:${SYS[s][2]}"><img src="assets/img/eco/${SYS[s][1]}.png" alt="" width="40" height="40"><span class="pr-txt"><b>${n}</b><small>${det}</small><em>${FEAT[s].join(" · ")}</em></span><span class="pr-sys">${SYS[s][0]}<i>→</i></span></a>`).join("");
      const count = {}; d.sec.forEach(([, , s]) => (count[s] = (count[s] || 0) + 1));
      panel.querySelector(".pz-sum").innerHTML = `<div class="pz-sys">${Object.entries(count).sort((x, y) => y[1] - x[1]).map(([s, c]) => `<a href="${SYS[s][1]}.html" style="--p:${SYS[s][2]}" title="${SYS[s][0]}"><img src="assets/img/eco/${SYS[s][1]}.png" alt="${SYS[s][0]}" width="30" height="30"><b>${c}</b></a>`).join("")}</div><a class="pz-cta" href="contacto.html">Solicitar demo en ${d.name} <span>→</span></a>`;
      selEl.value = d.id;
      fitList();
    };
    const renderPanel = (i) => {
      if (i === shown || i === pending) return;
      if (shown < 0 || still) { shown = i; paint(i); return; }
      pending = i;
      panel.classList.remove("pz-in"); panel.classList.add("pz-out");
      clearTimeout(fadeT);
      fadeT = setTimeout(() => {
        shown = pending; pending = -1;
        paint(shown);
        panel.classList.remove("pz-out"); void panel.offsetWidth; panel.classList.add("pz-in");
      }, 170);
    };
    addEventListener("resize", () => { clearTimeout(fitList.t); fitList.t = setTimeout(fitList, 120); });
    const select = (i, user = true) => { if (user) { auto = false; } sel = i; renderPanel(i); };
    const showTip = (i, mx, my) => {
      if (i < 0) { tip.hidden = true; return; }
      const d = DEP[i];
      if (tip.dataset.i !== String(i)) {
        tip.dataset.i = i; tip.style.setProperty("--zc", d.c);
        tip.innerHTML = `<div class="pt-h"><i></i><b>${d.name}</b><small>${d.capital}</small></div><ul>${d.sec.slice(0, 5).map(([n, , s]) => `<li><img src="assets/img/eco/${SYS[s][1]}.png" alt="" width="20" height="20"><span>${n}</span></li>`).join("")}</ul>`;
      }
      tip.hidden = false;
      const r = map.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
      let x = mx + 18, y = my + 18;
      if (x + tw > r.width - 8) x = mx - tw - 18;
      if (y + th > r.height - 8) y = my - th - 18;
      tip.style.transform = `translate(${Math.max(8, x)}px, ${Math.max(8, y)}px)`;
    };
    const pick = (mx, my) => {
      let best = -1, bd = 15 * 15;
      for (let k = 0; k < N; k++) { const q = (SX[k] - mx) ** 2 + (SY[k] - my) ** 2; if (q < bd) { bd = q; best = k; } }
      return best < 0 ? -1 : PD[best];
    };
    canvas.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      if (!still) { trz = BASE_RZ + (mx / r.width - 0.5) * 0.22; ttl = BASE_T + (my / r.height - 0.5) * 0.14; }
      const i = pick(mx, my);
      canvas.style.cursor = i >= 0 ? "pointer" : "default";
      if (i >= 0 && i !== sel) { auto = false; sel = i; hov = -1; renderPanel(i); }
      if (i >= 0) showTip(i, mx, my); else tip.hidden = true;
    });
    canvas.addEventListener("pointerleave", () => { trz = BASE_RZ; ttl = BASE_T; tip.hidden = true; });
    canvas.addEventListener("click", (e) => { const r = canvas.getBoundingClientRect(); const i = pick(e.clientX - r.left, e.clientY - r.top); if (i >= 0) select(i); });
    sec.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => select((sel + +b.dataset.step + DEP.length) % DEP.length)));
    selEl.addEventListener("change", () => select(DEP.findIndex((d) => d.id === selEl.value)));

    addEventListener("resize", resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
    resize();
    select(DEP.findIndex((d) => d.id === "la-libertad"), false);
    auto = !still;
    if (document.fonts) document.fonts.ready.then(() => draw(performance.now()));
    raf = requestAnimationFrame(loop);
  });

  /* ---------- Inicio: explorador de sectores ---------- */
  document.querySelectorAll("[data-sx]").forEach((box) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tabs = [...box.querySelectorAll(".sx-tab")];
    const scenes = [...box.querySelectorAll(".sx-scene")];
    const cards = [...box.querySelectorAll(".sx-card")];
    let cur = 0, hold = false;
    const show = (i) => {
      cur = i;
      box.style.setProperty("--sxc", tabs[i].style.getPropertyValue("--p"));
      tabs.forEach((t, k) => { t.classList.toggle("on", k === i); t.setAttribute("aria-selected", k === i ? "true" : "false"); const bar = t.querySelector(".sx-bar i"); bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; });
      scenes.forEach((sc, k) => sc.classList.toggle("on", k === i));
      cards.forEach((c, k) => c.classList.toggle("on", k === i));
    };
    tabs.forEach((t, k) => {
      t.addEventListener("click", () => { hold = true; box.classList.add("hold"); show(k); });
      t.addEventListener("pointerenter", () => { if (k !== cur) show(k); hold = true; box.classList.add("hold"); });
      t.querySelector(".sx-bar i").addEventListener("animationend", () => { if (!hold && !still) show((cur + 1) % tabs.length); });
    });
    box.querySelector(".sx-tabs").addEventListener("pointerleave", () => { hold = false; box.classList.remove("hold"); show(cur); });
    if (still) box.classList.add("hold");
    show(0);
  });

  /* ---------- Sistemas: presentación con línea de tiempo (10 s por sistema) ---------- */
  document.querySelectorAll("[data-show]").forEach((sec) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const slides = [...sec.querySelectorAll(".ss-slide")];
    const steps = [...sec.querySelectorAll(".ss-step")];
    const line = sec.querySelector(".ss-line i");
    let cur = 0;
    const go = (i) => {
      cur = (i + slides.length) % slides.length;
      sec.style.setProperty("--ssc", steps[cur].style.getPropertyValue("--p"));
      slides.forEach((s, k) => { const on = k === cur; s.classList.toggle("on", on); s.classList.toggle("past", k < cur); s.setAttribute("aria-hidden", on ? "false" : "true"); });
      steps.forEach((s, k) => {
        s.classList.toggle("on", k === cur); s.classList.toggle("done", k < cur);
        const bar = s.querySelector(".ss-prog i"); bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = "";
      });
      if (line) line.style.transform = `scaleX(${steps.length > 1 ? cur / (steps.length - 1) : 1})`;
    };
    steps.forEach((s, k) => {
      s.addEventListener("click", () => go(k));
      s.querySelector(".ss-prog i").addEventListener("animationend", () => { if (k === cur) go(cur + 1); });
    });
    sec.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") go(cur + 1); if (e.key === "ArrowLeft") go(cur - 1); });
    document.addEventListener("visibilitychange", () => sec.classList.toggle("hidden-tab", document.hidden));
    if (still) sec.classList.add("paused");
    go(0);
  });

  /* ---------- Soluciones: catálogo de servicios ---------- */
  document.querySelectorAll("[data-svx]").forEach((box) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tabs = [...box.querySelectorAll(".svx-tab")];
    const panes = [...box.querySelectorAll(".svx-pane")];
    let cur = 0;
    const show = (i) => {
      cur = i;
      box.style.setProperty("--svxc", tabs[i].style.getPropertyValue("--c"));
      tabs.forEach((t, k) => { t.classList.toggle("on", k === i); t.setAttribute("aria-selected", k === i ? "true" : "false"); const b = t.querySelector(".svx-bar i"); b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; });
      panes.forEach((p, k) => p.classList.toggle("on", k === i));
    };
    tabs.forEach((t, k) => {
      t.addEventListener("click", () => show(k));
      t.querySelector(".svx-bar i").addEventListener("animationend", () => { if (!still && !box.classList.contains("hold")) show((cur + 1) % tabs.length); });
    });
    const list = box.querySelector(".svx-tabs");
    list.addEventListener("pointerenter", () => box.classList.add("hold"));
    list.addEventListener("pointerleave", () => box.classList.remove("hold"));
    if (still) box.classList.add("hold");
    show(0);
  });

  /* ---------- Nosotros: pilares como ascenso a la cima ---------- */
  document.querySelectorAll("[data-pk]").forEach((box) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cards = [...box.querySelectorAll(".pk-card")];
    const nodes = [...box.querySelectorAll(".pk-node")];
    const prog = box.querySelector(".pk-prog");
    if (prog) { prog.removeAttribute("pathLength"); const L0 = prog.getTotalLength(); prog.style.strokeDasharray = `${L0} ${L0}`; prog.style.strokeDashoffset = String(L0); }
    const STOPS = [0.1, 0.38, 0.64, 0.87];
    let cur = 0, hold = false;
    const show = (i) => {
      cur = i;
      box.style.setProperty("--pkc", cards[i].style.getPropertyValue("--c"));
      cards.forEach((c, k) => { c.classList.toggle("on", k === i); c.classList.toggle("done", k < i); const b = c.querySelector(".pk-bar i"); b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; });
      nodes.forEach((n, k) => { n.classList.toggle("on", k === i); n.classList.toggle("done", k < i); });
      if (prog) { const L = prog.getTotalLength(); prog.style.strokeDasharray = `${L} ${L}`; prog.style.strokeDashoffset = String(L * (1 - STOPS[i])); }
      box.classList.toggle("top", i === cards.length - 1);
    };
    const pick = (k) => { hold = true; box.classList.add("hold"); show(k); };
    cards.forEach((c, k) => {
      c.addEventListener("pointerenter", () => pick(k));
      c.querySelector(".pk-bar i").addEventListener("animationend", () => { if (!hold && !still) show((cur + 1) % cards.length); });
    });
    nodes.forEach((n, k) => n.addEventListener("click", () => pick(k)));
    box.addEventListener("pointerleave", () => { hold = false; box.classList.remove("hold"); show(cur); });
    if (still) box.classList.add("hold");
    show(0);
  });

  /* ---------- Páginas de sistema: beneficios con foco que recorre las tarjetas ---------- */
  document.querySelectorAll("[data-bn]").forEach((grid) => {
    const cards = [...grid.querySelectorAll(".bn-card:not(.bn-cta)")];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !cards.length) return;
    let i = 0, hold = false;
    const lit = (k) => cards.forEach((c, j) => c.classList.toggle("lit", j === k));
    cards.forEach((c, k) => { c.addEventListener("pointerenter", () => { hold = true; i = k; lit(k); }); });
    grid.addEventListener("pointerleave", () => { hold = false; });
    lit(0);
    setInterval(() => { if (hold || document.hidden) return; i = (i + 1) % cards.length; lit(i); }, 2200);
  });

  /* ---------- Páginas de sistema: portada con app en vivo ---------- */
  document.querySelectorAll("[data-ph2]").forEach((sec) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const views = [...sec.querySelectorAll(".ph2-view")];
    const menus = [...sec.querySelectorAll(".ph2-mi")];
    const mods = [...sec.querySelectorAll(".ph2-mod")];
    const toast = sec.querySelector(".ph2-toast");
    const msgs = toast ? JSON.parse(toast.dataset.toasts || "[]") : [];
    const fmt = (v, dec) => v.toLocaleString("es-PE", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const count = (view) => view.querySelectorAll("[data-to]").forEach((b) => {
      const to = parseFloat(b.dataset.to), dec = (String(b.dataset.to).split(".")[1] || "").length, pre = b.dataset.pre || "", suf = b.dataset.suf || "";
      if (still) { b.textContent = pre + fmt(to, dec) + suf; return; }
      const t0 = performance.now(), D = 1000;
      const step = (t) => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); b.textContent = pre + fmt(to * e, dec) + suf; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    let cur = -1, timer = 0;
    const show = (i) => {
      if (i === cur) return; cur = i;
      views.forEach((v, k) => v.classList.toggle("on", k === i));
      menus.forEach((m, k) => m.classList.toggle("on", k === i));
      const d = +views[i].dataset.dock;
      mods.forEach((m, k) => m.classList.toggle("on", k === d));
      count(views[i]);
    };
    const next = () => show((cur + 1) % views.length);
    const restart = () => { clearInterval(timer); if (!still) timer = setInterval(() => { if (!document.hidden) next(); }, 5000); };
    menus.forEach((m, k) => m.addEventListener("click", () => { show(k); restart(); }));
    mods.forEach((m, k) => m.addEventListener("click", () => {
      const vi = views.findIndex((v) => +v.dataset.dock === k);
      if (vi >= 0) { show(vi); restart(); } else { mods.forEach((x) => x.classList.toggle("on", x === m)); }
    }));
    // Notificaciones que cambian
    let ti = 0;
    const paintToast = () => {
      if (!toast || !msgs.length) return;
      toast.classList.remove("in");
      setTimeout(() => {
        const [b, s] = msgs[ti % msgs.length]; ti++;
        toast.querySelector("b").textContent = b; toast.querySelector("small").textContent = s;
        toast.classList.add("in");
      }, still ? 0 : 380);
    };
    paintToast();
    if (!still) setInterval(() => { if (!document.hidden) paintToast(); }, 4200);
    // Inclinación suave con el cursor
    const vis = sec.querySelector(".ph2-visual");
    if (vis && !still && matchMedia("(hover: hover)").matches) {
      vis.addEventListener("pointermove", (e) => { const r = vis.getBoundingClientRect(); vis.style.setProperty("--rx", `${((e.clientY - r.top) / r.height - .5) * -6}deg`); vis.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - .5) * 8}deg`); });
      vis.addEventListener("pointerleave", () => { vis.style.setProperty("--rx", "0deg"); vis.style.setProperty("--ry", "0deg"); });
    }
    // Pantallas reales: clic para ver en grande
    const scr = sec.querySelector(".ph2-screens");
    if (scr) {
      scr.style.cursor = "zoom-in";
      scr.addEventListener("click", () => {
        const img = sec.querySelector(".ph2-shot.on img"); if (!img) return;
        const lb = document.createElement("div"); lb.className = "shot-lb";
        lb.innerHTML = `<img src="${img.getAttribute("src")}" alt="${img.alt}"><button type="button" aria-label="Cerrar">×</button>`;
        const close = () => { lb.classList.remove("in"); setTimeout(() => lb.remove(), 300); document.removeEventListener("keydown", esc); restart(); };
        const esc = (e) => { if (e.key === "Escape") close(); };
        lb.addEventListener("click", close); document.addEventListener("keydown", esc);
        clearInterval(timer); document.body.appendChild(lb); requestAnimationFrame(() => lb.classList.add("in"));
      });
    }
    show(0); restart();
  });

  /* ---------- Páginas de sistema: Ideal para (lista + detalle) ---------- */
  document.querySelectorAll("[data-id2]").forEach((box) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tabs = [...box.querySelectorAll(".id2-tab")];
    const panes = [...box.querySelectorAll(".id2-pane")];
    let cur = 0;
    const show = (i) => {
      cur = i;
      tabs.forEach((t, k) => { t.classList.toggle("on", k === i); const b = t.querySelector(".id2-bar i"); b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; });
      panes.forEach((p, k) => p.classList.toggle("on", k === i));
    };
    tabs.forEach((t, k) => {
      t.addEventListener("click", () => show(k));
      t.addEventListener("pointerenter", () => { if (k !== cur) show(k); });
      t.querySelector(".id2-bar i").addEventListener("animationend", () => { if (!still && !box.classList.contains("hold")) show((cur + 1) % tabs.length); });
    });
    const list = box.querySelector(".id2-tabs");
    list.addEventListener("pointerenter", () => box.classList.add("hold"));
    list.addEventListener("pointerleave", () => box.classList.remove("hold"));
    if (still) box.classList.add("hold");
    show(0);
  });

  /* ---------- Bandas CTA: red de datos animada ---------- */
  document.querySelectorAll(".cta-band").forEach((band) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cv = document.createElement("canvas");
    cv.className = "cta-net"; cv.setAttribute("aria-hidden", "true");
    band.prepend(cv);
    const scan = document.createElement("span");
    scan.className = "cta-scan"; scan.setAttribute("aria-hidden", "true");
    band.prepend(scan);
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1, nodes = [], packets = [], mouse = null, last = 0;
    const size = () => {
      const r = band.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(110, Math.max(28, (W * H) / 9000)));
      nodes = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35,
        r: Math.random() < .18 ? 2.6 : 1.5,
      }));
      packets = [];
    };
    const LINK = 150;
    const frame = (t) => {
      requestAnimationFrame(frame);
      const rect = band.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) return;
      const dt = Math.min(48, t - (last || t)); last = t;
      ctx.clearRect(0, 0, W, H);
      for (const p of nodes) {
        if (!still) { p.x += p.vx * dt * .06; p.y += p.vy * dt * .06; }
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
        if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
        if (mouse) {
          const dx = mouse.x - p.x, dy = mouse.y - p.y, d = Math.hypot(dx, dy);
          if (d < 180 && d > 1) { p.x += (dx / d) * .25; p.y += (dy / d) * .25; }
        }
      }
      ctx.lineWidth = 1;
      const links = [];
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            const k = 1 - d / LINK;
            ctx.strokeStyle = `rgba(255,255,255,${(k * .32).toFixed(3)})`;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            if (k > .35) links.push([a, b]);
          }
        }
        if (mouse) {
          const d = Math.hypot(a.x - mouse.x, a.y - mouse.y);
          if (d < 200) {
            ctx.strokeStyle = `rgba(186,230,253,${((1 - d / 200) * .7).toFixed(3)})`;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
          }
        }
      }
      if (!still && links.length && packets.length < 26 && Math.random() < .2) {
        const [a, b] = links[(Math.random() * links.length) | 0];
        packets.push({ a, b, t: 0, s: .008 + Math.random() * .012 });
      }
      for (let i = packets.length - 1; i >= 0; i--) {
        const k = packets[i]; k.t += k.s * dt * .06;
        if (k.t >= 1) { packets.splice(i, 1); continue; }
        const x = k.a.x + (k.b.x - k.a.x) * k.t, y = k.a.y + (k.b.y - k.a.y) * k.t;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
        g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(.35, "rgba(125,211,252,.6)"); g.addColorStop(1, "rgba(125,211,252,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
      }
      for (const p of nodes) {
        ctx.fillStyle = p.r > 2 ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.6)";
        ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
        if (p.r > 2) { ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.strokeRect(p.x - 5, p.y - 5, 10, 10); }
      }
      if (mouse) {
        const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 160);
        g.addColorStop(0, "rgba(186,230,253,.22)"); g.addColorStop(1, "rgba(186,230,253,0)");
        ctx.fillStyle = g; ctx.fillRect(mouse.x - 160, mouse.y - 160, 320, 320);
      }
    };
    band.addEventListener("pointermove", (e) => { const r = band.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; }, { passive: true });
    band.addEventListener("pointerleave", () => { mouse = null; });
    addEventListener("resize", size);
    size();
    requestAnimationFrame(frame);
  });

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

  /* ---------- Cómo funciona: flujo animado por sistema ---------- */
  document.querySelectorAll("[data-flow]").forEach((sec) => {
    const data = JSON.parse(sec.querySelector("#flow-data").textContent);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tabs = [...sec.querySelectorAll(".ft-tab")];
    const ind = sec.querySelector(".ft-ind");
    const list = sec.querySelector(".fl-steps");
    const rail = list.querySelector(".fl-rail i");
    const stage = sec.querySelector(".fl-stage");
    const q = (c) => stage.querySelector(c);
    const dotsBox = q(".fl-dots");
    const rowsBox = stage.querySelector(".fm-rows");
    const barsBox = stage.querySelector(".fc-bars");
    let sys = null, cur = 0, steps = [], dots = [], hold = false;

    const moveInd = () => {
      const t = tabs.find((x) => x.classList.contains("on"));
      if (!t || !ind) return;
      ind.style.width = `${t.offsetWidth}px`;
      ind.style.transform = `translateX(${t.offsetLeft}px)`;
      const bar = ind.parentElement;
      if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: t.offsetLeft - 6, behavior: "smooth" });
    };
    const paintStep = (i) => {
      cur = i;
      const st = data[sys].steps[i];
      steps.forEach((el, j) => { el.classList.toggle("on", j === i); el.classList.toggle("done", j < i); });
      dots.forEach((d, j) => {
        d.classList.toggle("done", j < i); d.classList.remove("on");
        if (j === i) { void d.offsetWidth; d.classList.add("on"); }
      });
      const el = steps[i];
      if (el && rail) rail.style.height = `${Math.max(0, el.offsetTop + el.offsetHeight / 2 - rail.parentElement.offsetTop)}px`;
      if (el && list.scrollWidth > list.clientWidth) list.scrollTo({ left: el.offsetLeft - 10, behavior: "smooth" });
      q(".fl-big").innerHTML = st.ic;
      q(".fl-title").textContent = st.t;
      q(".fl-desc").textContent = st.d;
      const warn = /bajo|alerta|falta|restric|cerrad|mínimo|pendiente|subiendo/i;
      const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
      rowsBox.innerHTML = (st.rows || []).map((r, k) => `<div class="fm-row" style="--k:${k}"><i>${st.ic}</i><span><b>${esc(r[0])}</b><em>${esc(r[1])}</em></span><strong>${esc(r[2])}</strong><u class="${warn.test(r[3]) ? "warn" : ""}">${esc(r[3])}</u></div>`).join("");
      const ch = st.chart || { t: "", l: [], v: [] };
      const max = Math.max(...ch.v, 1);
      const fmt = (v) => (v >= 1000 ? v.toLocaleString("es-PE") : String(v));
      q(".fc-t").textContent = ch.t;
      barsBox.style.setProperty("--n", ch.v.length);
      barsBox.innerHTML = ch.v.map((v, k) => `<div class="fc-col" style="--h:${Math.max(6, (v / max) * 100)}%;--k:${k}"><em>${fmt(v)}</em><span></span><small>${esc(ch.l[k] || "")}</small></div>`).join("");
      stage.classList.remove("swap"); void stage.offsetWidth; stage.classList.add("swap");
    };
    const paintSys = (k) => {
      sys = k;
      const d = data[k];
      sec.style.setProperty("--p", d.color);
      tabs.forEach((t) => { const on = t.dataset.sys === k; t.classList.toggle("on", on); t.setAttribute("aria-selected", on ? "true" : "false"); });
      moveInd();
      list.querySelectorAll(".fl-step").forEach((n) => n.remove());
      steps = d.steps.map((st, i) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "fl-step"; b.setAttribute("role", "listitem");
        b.style.setProperty("--i", i);
        b.innerHTML = `<span class="fs-ic">${st.ic}</span><b>${st.t}</b><span class="fs-check" aria-hidden="true"></span>`;
        b.addEventListener("click", () => paintStep(i));
        b.addEventListener("mouseenter", () => { hold = true; sec.classList.add("hold"); paintStep(i); });
        list.appendChild(b);
        return b;
      });
      dotsBox.innerHTML = "";
      dots = d.steps.map((st, i) => {
        const x = document.createElement("button");
        x.type = "button"; x.setAttribute("aria-label", st.t); x.innerHTML = "<i></i>";
        x.addEventListener("click", () => paintStep(i));
        x.addEventListener("animationend", () => { if (!still && !hold) paintStep((cur + 1) % steps.length); });
        dotsBox.appendChild(x);
        return x;
      });
      q(".fl-sys-ic").src = d.icon;
      q(".fl-sys-name").textContent = d.name;
      q(".fl-go").href = d.href;
      list.classList.remove("enter"); void list.offsetWidth; list.classList.add("enter");
      paintStep(0);
    };
    list.addEventListener("mouseleave", () => {
      hold = false; sec.classList.remove("hold");
      const d = dots[cur]; if (d) { d.classList.remove("on"); void d.offsetWidth; d.classList.add("on"); }
    });
    tabs.forEach((t) => t.addEventListener("click", () => paintSys(t.dataset.sys)));
    window.addEventListener("resize", () => { moveInd(); paintStep(cur); });
    if (still) { hold = true; sec.classList.add("hold"); }
    paintSys(tabs[0].dataset.sys);
    if (document.fonts) document.fonts.ready.then(() => { moveInd(); paintStep(cur); });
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

    // Renta de sistemas / Desarrollo y servicios
    const modeBtns = [...form.querySelectorAll("[data-mode]")];
    const modeInd = form.querySelector(".ct-mode-ind");
    const modeInput = form.querySelector('input[name="tipo"]');
    const submitLbl = form.querySelector("[data-submit-label]");
    const moveMode = () => { const b = modeBtns.find((x) => x.classList.contains("on")); if (b && modeInd) { modeInd.style.width = b.offsetWidth + "px"; modeInd.style.transform = `translateX(${b.offsetLeft}px)`; } };
    const setMode = (m) => {
      modeBtns.forEach((b) => { const on = b.dataset.mode === m; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
      form.querySelectorAll("[data-mode-panel]").forEach((p) => { p.hidden = p.dataset.modePanel !== m; });
      if (modeInput) modeInput.value = m;
      if (submitLbl) submitLbl.textContent = m === "desarrollo" ? "Solicitar cotización" : "Solicitar demo";
      if (range) range.disabled = m === "desarrollo" || form.querySelector('input[name="necesidad"]:checked')?.value === "soporte";
      moveMode();
    };
    modeBtns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
    addEventListener("resize", moveMode);
    if (document.fonts) document.fonts.ready.then(moveMode);
    if (/desarrollo|servicio|proyecto/.test(location.hash)) setMode("desarrollo"); else setMode("renta");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const fd = new FormData(form);
      const sistemas = fd.getAll("sistema");
      const dev = fd.get("tipo") === "desarrollo";
      if (dev && !fd.getAll("servicio").length) {
        const g = form.querySelector(".ct-group--svc");
        if (g) { g.classList.remove("need"); void g.offsetWidth; g.classList.add("need"); }
        return;
      }
      const payload = {
        tipo: dev ? "desarrollo" : "renta",
        sistemas: dev ? [] : sistemas,
        servicios: dev ? fd.getAll("servicio") : [],
        presupuesto: dev ? fd.get("presupuesto") || "" : "",
        plazo: dev ? fd.get("plazo") || "" : "",
        necesidad: dev ? "proyecto" : fd.get("necesidad") || "",
        usuarios: dev ? "" : fd.get("usuarios") || "",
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
      setMode("renta");
    });
  }

  /* ---------- Reloj local ---------- */
  const clock = document.querySelector("[data-clock]");
  if (clock) {
    const tz = clock.dataset.clock;
    const u = () => (clock.textContent = new Date().toLocaleTimeString("es-PE", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    u(); setInterval(u, 1000);
  }

  /* ---------- Universo de módulos (Funciones de cada sistema) ---------- */
  document.querySelectorAll("[data-agro-uni]").forEach((box) => {
    const nodes = [...box.querySelectorAll(".au-node")];
    const links = [...box.querySelectorAll(".au-links g")];
    const title = box.querySelector(".au-title");
    const big = box.querySelector(".au-big");
    const points = box.querySelector(".au-points");
    const dotsBox = box.querySelector(".au-dots");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const split = (v) => (v || "").split("|").map((t) => t.trim()).filter(Boolean);
    const dots = nodes.map((n, i) => {
      const d = document.createElement("button");
      d.type = "button";
      d.setAttribute("aria-label", n.dataset.title || "");
      d.innerHTML = "<i></i>";
      d.addEventListener("click", () => paint(i));
      dotsBox && dotsBox.appendChild(d);
      return d;
    });
    let cur = -1;
    const paint = (i) => {
      cur = i;
      const n = nodes[i];
      nodes.forEach((x, j) => x.classList.toggle("on", j === i));
      links.forEach((g, j) => g.classList.toggle("on", j === i));
      dots.forEach((d, j) => {
        d.classList.toggle("done", j < i);
        d.classList.remove("on");
        if (j === i) { void d.offsetWidth; d.classList.add("on"); }
      });
      box.classList.add("has-on");
      if (title) title.textContent = n.dataset.title || "";
      if (big) big.innerHTML = (n.querySelector(".au-ic") || {}).innerHTML || "";
      if (points) points.innerHTML = split(n.dataset.points).map((t, k) => `<li style="--i:${k}">${t}</li>`).join("");
    };
    nodes.forEach((n, i) => {
      n.addEventListener("mouseenter", () => { box.classList.add("hold"); if (cur !== i) paint(i); });
      n.addEventListener("focus", () => paint(i));
      n.addEventListener("click", () => paint(i));
    });
    box.querySelector(".au-field").addEventListener("mouseleave", () => {
      box.classList.remove("hold");
      const d = dots[cur]; if (d) { d.classList.remove("on"); void d.offsetWidth; d.classList.add("on"); }
    });
    dots.forEach((d) => d.addEventListener("animationend", () => {
      if (!still && !box.classList.contains("hold")) paint((cur + 1) % nodes.length);
    }));
    if (still) box.classList.add("hold");
    const first = nodes.findIndex((n) => n.classList.contains("on"));
    paint(first < 0 ? 0 : first);
  });
})();
