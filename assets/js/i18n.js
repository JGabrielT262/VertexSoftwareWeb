/* ==========================================================================
   VERTEX — i18n (ES source → EN / PT)
   Auto: idioma del dispositivo. Manual: selector. Persistencia: localStorage.
   ========================================================================== */
(() => {
  "use strict";

  const KEY = "vx-lang";
  const LANGS = {
    es: { code: "es", label: "ES", name: "Español", html: "es-PE" },
    en: { code: "en", label: "EN", name: "English", html: "en", src: "assets/js/i18n-en.js?v=20261202u" },
    pt: { code: "pt", label: "PT", name: "Português", html: "pt-BR", src: "assets/js/i18n-pt.js?v=20261202u" },
  };
  const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "TEXTAREA", "SVG", "PATH", "TITLE"]);
  const ATTRS = ["title", "alt", "placeholder", "aria-label", "aria-placeholder"];

  const detect = () => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved && LANGS[saved]) return saved;
    } catch {}
    const nav = ((navigator.languages && navigator.languages[0]) || navigator.language || "es").toLowerCase();
    if (nav.startsWith("en")) return "en";
    if (nav.startsWith("pt")) return "pt";
    return "es";
  };

  const loadDict = (lang) =>
    new Promise((resolve) => {
      if (lang === "es" || !LANGS[lang].src) {
        window.VX_DICT = null;
        resolve(null);
        return;
      }
      const prev = document.querySelector(`script[data-vx-i18n]`);
      if (prev) prev.remove();
      window.VX_DICT = null;
      const s = document.createElement("script");
      s.src = LANGS[lang].src;
      s.async = false;
      s.dataset.vxI18n = lang;
      s.onload = () => resolve(window.VX_DICT || {});
      s.onerror = () => resolve({});
      document.head.appendChild(s);
    });

  const remember = (node, prop, value) => {
    if (!node.__vx) node.__vx = {};
    if (!(prop in node.__vx)) node.__vx[prop] = value;
    return node.__vx[prop];
  };

  const translateString = (raw, dict, longKeys) => {
    if (!raw || !dict) return raw;
    if (!/[A-Za-zÁÉÍÓÚÜáéíóúüÑñ]/.test(raw)) return raw;
    if (dict[raw]) return dict[raw];
    const lead = (raw.match(/^\s*/) || [""])[0];
    const trail = (raw.match(/\s*$/) || [""])[0];
    const mid = raw.slice(lead.length, raw.length - trail.length);
    if (!mid) return raw;
    if (dict[mid]) return lead + dict[mid] + trail;
    let out = mid;
    for (let i = 0; i < longKeys.length; i++) {
      const k = longKeys[i];
      if (out.length < k.length) continue;
      if (out.includes(k)) out = out.split(k).join(dict[k]);
    }
    return lead + out + trail;
  };

  const applyDict = (dict) => {
    const longKeys = dict
      ? Object.keys(dict).filter((k) => k.length >= 8).sort((a, b) => b.length - a.length)
      : [];

    const walk = (root) => {
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (node.nodeType === 3) {
            const p = node.parentElement;
            if (!p || SKIP.has(p.tagName) || p.closest("svg,[data-no-i18n]")) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          }
          if (SKIP.has(node.tagName) || node.hasAttribute("data-no-i18n")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });

      const nodes = [];
      while (tw.nextNode()) nodes.push(tw.currentNode);

      nodes.forEach((node) => {
        if (node.nodeType === 3) {
          const original = remember(node, "text", node.nodeValue);
          node.nodeValue = dict ? translateString(original, dict, longKeys) : original;
          return;
        }
        ATTRS.forEach((attr) => {
          if (!node.hasAttribute(attr)) return;
          const original = remember(node, attr, node.getAttribute(attr));
          node.setAttribute(attr, dict ? translateString(original, dict, longKeys) : original);
        });
      });
    };

    walk(document.body);

    const titleEl = document.querySelector("title");
    if (titleEl) {
      const original = remember(titleEl, "text", titleEl.textContent);
      titleEl.textContent = dict ? translateString(original, dict, longKeys) : original;
      document.title = titleEl.textContent;
    }

    document.querySelectorAll('meta[name="description"], meta[property="og:title"], meta[property="og:description"], meta[name="twitter:title"], meta[name="twitter:description"]').forEach((meta) => {
      const original = remember(meta, "content", meta.getAttribute("content") || "");
      meta.setAttribute("content", dict ? translateString(original, dict, longKeys) : original);
    });
  };

  const syncUI = (lang) => {
    document.documentElement.lang = LANGS[lang].html;
    document.querySelectorAll("[data-lang-cur]").forEach((el) => {
      el.textContent = LANGS[lang].label;
    });
    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      const on = btn.getAttribute("data-set-lang") === lang;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.classList.toggle("on", on);
    });
  };

  const closeMenus = () => {
    document.querySelectorAll(".lang").forEach((box) => {
      box.classList.remove("open");
      const btn = box.querySelector(".lang-btn");
      if (btn) btn.setAttribute("aria-expanded", "false");
    });
  };

  const bindSelector = () => {
    document.querySelectorAll(".lang").forEach((box) => {
      if (box.dataset.bound) return;
      box.dataset.bound = "1";
      const btn = box.querySelector(".lang-btn");
      if (!btn) return;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = !box.classList.contains("open");
        closeMenus();
        box.classList.toggle("open", open);
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      box.querySelectorAll("[data-set-lang]").forEach((opt) => {
        opt.addEventListener("click", async (e) => {
          e.stopPropagation();
          const next = opt.getAttribute("data-set-lang");
          if (!LANGS[next]) return;
          closeMenus();
          try { localStorage.setItem(KEY, next); } catch {}
          await setLang(next);
        });
      });
    });
  };

  let current = "es";
  let busy = false;

  const setLang = async (lang) => {
    if (busy || !LANGS[lang]) return;
    busy = true;
    current = lang;
    syncUI(lang);
    document.documentElement.dataset.lang = lang;
    try {
      const dict = await loadDict(lang);
      applyDict(lang === "es" ? null : dict);
    } finally {
      busy = false;
    }
  };

  document.addEventListener("click", closeMenus);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenus();
  });

  const boot = async () => {
    bindSelector();
    const lang = detect();
    await setLang(lang);
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.VX_I18N = { setLang, detect, LANGS };
})();
