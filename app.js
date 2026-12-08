// Gallery: search, category filter, live previews in Shadow DOM, and the detail dialog with code export.
(function () {
  const ANIMS = window.ANIMATIONS;
  const CATS = window.CATEGORIES;
  const catLabel = Object.fromEntries(CATS.map((c) => [c.id, c.label]));
  const $ = (sel, el = document) => el.querySelector(sel);

  const state = {
    query: "",
    category: "all",
    color: null, // null = follow the theme
    duration: 1,
  };

  const themeDot = () => getComputedStyle(document.documentElement).getPropertyValue("--dot").trim();
  const themeOnDot = () => getComputedStyle(document.documentElement).getPropertyValue("--on-dot").trim();
  const currentColor = () => state.color || themeDot();
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── Live preview ────────────────────────────────────────────────────────
  // Each preview lives in its own shadow root, so every animation's CSS is isolated exactly as it would be
  // on the user's page, and the color / duration variables inherit through the host.
  const BASE = `
    :host { display: block; }
    .stage { display: grid; place-items: center; width: 100%; height: 100%; }
    .stage.fill { place-items: stretch; }
    :host(.paused) *, :host(.paused) *::before, :host(.paused) *::after { animation-play-state: paused !important; }
  `;

  function mountPreview(host, anim) {
    const shadow = host.shadowRoot || host.attachShadow({ mode: "open" });
    host._cleanup?.();
    shadow.innerHTML = `<style>${BASE}\n${anim.css}</style><div class="stage ${anim.category === "backgrounds" ? "fill" : ""}">${anim.html}</div>`;
    applyVars(host);
    if (anim.js) {
      const root = shadow.querySelector("." + anim.cls);
      try {
        host._cleanup = new Function("root", anim.js)(root) || null;
      } catch (e) {
        console.error(anim.slug, e);
      }
    }
    // Links inside previews are for show only.
    shadow.querySelectorAll("a[href='#']").forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));
  }

  function applyVars(host, color = currentColor(), duration = state.duration) {
    host.style.setProperty("--c", color);
    host.style.setProperty("--on-c", themeOnDot());
    host.style.setProperty("--d", duration);
  }

  // Pause previews that are off screen, so a long grid stays cheap.
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.classList.toggle("paused", !e.isIntersecting || motionPaused)),
    { rootMargin: "100px" }
  );
  const motionPaused = reducedMotion;

  // ── Category rows ──────────────────────────────────────────────────────
  const sections = $("#sections");
  const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  const chev = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

  function matches(a) {
    if (state.category !== "all" && a.category !== state.category) return false;
    if (!state.query) return true;
    const hay = [a.name, a.slug, catLabel[a.category], ...a.tags].join(" ").toLowerCase();
    return state.query.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
  }

  function card(a) {
    const el = document.createElement("button");
    el.className = "card";
    el.type = "button";
    el.setAttribute("aria-label", `${a.name}, open code`);
    el.innerHTML = `<div class="stage-host"></div><div class="card-meta"><h3>${a.name}</h3><span class="card-arrow" aria-hidden="true">${arrow}</span></div>`;
    const host = $(".stage-host", el);
    mountPreview(host, a);
    io.observe(host);
    el.addEventListener("click", () => openDetail(a.slug));
    return el;
  }

  function renderGrid() {
    io.disconnect();
    sections.querySelectorAll(".stage-host").forEach((h) => h._cleanup?.());
    sections.innerHTML = "";
    const list = ANIMS.filter(matches);
    $("#count").textContent = `${list.length} of ${ANIMS.length}`;
    if (!list.length) {
      sections.innerHTML = `<p class="empty">Nothing matches “${escapeHtml(state.query)}”.</p>`;
      return;
    }
    for (const c of CATS) {
      const items = list.filter((a) => a.category === c.id);
      if (!items.length) continue;
      const sec = document.createElement("section");
      sec.className = "cat-section";
      sec.innerHTML = `
        <div class="cat-head">
          <h2>${c.label}</h2>
          <div class="cat-nav">
            <button class="nav-btn" type="button" data-dir="-1" aria-label="Scroll ${c.label} left">${chev("m15 18-6-6 6-6")}</button>
            <button class="nav-btn" type="button" data-dir="1" aria-label="Scroll ${c.label} right">${chev("m9 18 6-6-6-6")}</button>
          </div>
        </div>
        <div class="row"></div>`;
      const row = $(".row", sec);
      items.forEach((a) => row.append(card(a)));
      const sync = () => {
        const [prev, next] = sec.querySelectorAll(".nav-btn");
        prev.disabled = row.scrollLeft < 4;
        next.disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
      };
      sec.querySelectorAll(".nav-btn").forEach((b) =>
        b.addEventListener("click", () => row.scrollBy({ left: +b.dataset.dir * row.clientWidth * 0.9, behavior: "smooth" }))
      );
      row.addEventListener("scroll", sync, { passive: true });
      sections.append(sec);
      requestAnimationFrame(sync);
    }
  }

  function renderChips() {
    const chips = $("#chips");
    const all = [{ id: "all", label: "All" }, ...CATS];
    chips.innerHTML = all
      .map((c) => `<button class="chip" type="button" data-cat="${c.id}" aria-pressed="${state.category === c.id}">${c.label}</button>`)
      .join("");
    chips.querySelectorAll(".chip").forEach((b) =>
      b.addEventListener("click", () => {
        state.category = b.dataset.cat;
        renderChips();
        renderGrid();
        syncUrl();
      })
    );
  }

  // ── Code export ─────────────────────────────────────────────────────────
  const pascal = (slug) => slug.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());

  function varsBlock(a, color, duration) {
    return `/* Tweak these: --c is the color, --d multiplies every duration (2 = half speed). */\n.${a.cls} {\n  --c: ${color};\n  --on-c: ${themeOnDot()};\n  --d: ${duration};\n}\n\n`;
  }

  function htmlToJsx(html) {
    const svgAttrs = ["stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "stroke-dashoffset", "fill-rule", "clip-rule"];
    let out = html
      .replace(/\bclass=/g, "className=")
      .replace(/\bfor=/g, "htmlFor=")
      .replace(/\btabindex=/g, "tabIndex=")
      .replace(/<input([^>]*?)\s+checked([\s>])/g, "<input$1 defaultChecked$2")
      .replace(/<input([^>]*?)\/?>/g, "<input$1 />")
      .replace(/style="([^"]*)"/g, (_, s) => {
        const pairs = s
          .split(";")
          .filter(Boolean)
          .map((d) => {
            const [k, ...v] = d.split(":");
            const key = k.trim().startsWith("--") ? `"${k.trim()}"` : k.trim().replace(/-(\w)/g, (_, c) => c.toUpperCase());
            return `${key}: "${v.join(":").trim()}"`;
          });
        return `style={{ ${pairs.join(", ")} }}`;
      });
    for (const attr of svgAttrs) out = out.replaceAll(attr + "=", attr.replace(/-(\w)/g, (_, c) => c.toUpperCase()) + "=");
    return out;
  }

  function reactCode(a) {
    const name = pascal(a.slug);
    const jsx = htmlToJsx(a.html)
      .replace(new RegExp(`(className="${a.cls}")`), a.js ? "$1 ref={ref}" : "$1")
      .split("\n")
      .map((l) => "    " + l)
      .join("\n");
    const imports = a.js ? `import { useEffect, useRef } from "react";\n` : "";
    const effect = a.js
      ? `  const ref = useRef(null);\n\n  useEffect(() => {\n    const root = ref.current;\n${a.js
          .split("\n")
          .map((l) => "    " + l)
          .join("\n")
          .replace(/^(\s*)return (.*)$/m, "$1return $2")}\n  }, []);\n\n`
      : "";
    return `${imports}import "./${a.slug}.css";\n\nexport function ${name}() {\n${effect}  return (\n${jsx}\n  );\n}\n`;
  }

  function vanillaJs(a) {
    return `// Runs once per element. Call the returned function to clean up.\ndocument.querySelectorAll(".${a.cls}").forEach((root) => {\n${a.js
      .split("\n")
      .map((l) => "  " + l)
      .join("\n")}\n});\n`;
  }

  function standalone(a, color, duration) {
    const bg = document.documentElement.dataset.theme === "light" ? "#f5f5f7" : "#0c0c0f";
    const fill = a.category === "backgrounds";
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${a.name}</title>
<style>
body { margin: 0; min-height: 100vh; display: grid; ${fill ? "" : "place-items: center; "}background: ${bg}; }
${varsBlock(a, color, duration)}${a.css}
</style>
</head>
<body>
${a.html}
${a.js ? `<script>\n${vanillaJs(a)}</script>\n` : ""}</body>
</html>
`;
  }

  // Tiny highlighter: enough to make CSS, HTML and JS readable without a dependency.
  function highlight(code, lang) {
    let s = escapeHtml(code);
    if (lang === "css") {
      s = s
        .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="tok-c">$1</span>')
        .replace(/(@keyframes|@media)/g, '<span class="tok-k">$1</span>')
        .replace(/^(\s*)([\w-]+)(:)(?!.*\{)/gm, '$1<span class="tok-t">$2</span>$3')
        .replace(/(-?\b\d*\.?\d+)(px|s|ms|deg|turn|%|ch|em|fr)?\b/g, '<span class="tok-n">$1$2</span>');
    } else if (lang === "html") {
      s = s
        .replace(/(&lt;\/?)([\w-]+)/g, '$1<span class="tok-k">$2</span>')
        .replace(/([\w-]+)=(&quot;.*?&quot;|\{.*?\})/g, '<span class="tok-t">$1</span>=<span class="tok-s">$2</span>');
    } else {
      s = s
        .replace(/(\/\/.*$)/gm, '<span class="tok-c">$1</span>')
        .replace(/(&quot;.*?&quot;|`.*?`)/g, '<span class="tok-s">$1</span>')
        .replace(/\b(const|let|import|from|export|function|return|if|else|new|forEach|=&gt;)\b/g, '<span class="tok-k">$1</span>');
    }
    return s;
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // ── Detail dialog ───────────────────────────────────────────────────────
  const dlg = $("#detail");
  let current = null;
  let activeTab = "html";
  let local = { color: null, duration: 1 };

  function tabsFor(a) {
    return [
      { id: "html", label: "HTML" },
      { id: "css", label: "CSS" },
      ...(a.js ? [{ id: "js", label: "JavaScript" }] : []),
      { id: "react", label: "React" },
      { id: "file", label: "Single file" },
    ];
  }

  function codeFor(tab) {
    const a = current;
    const color = local.color || currentColor();
    switch (tab) {
      case "html": return { code: a.html + "\n", lang: "html", file: `${a.slug}.html` };
      case "css": return { code: varsBlock(a, color, local.duration) + a.css + "\n", lang: "css", file: `${a.slug}.css` };
      case "js": return { code: vanillaJs(a), lang: "js", file: `${a.slug}.js` };
      case "react": return { code: reactCode(a), lang: "js", file: `${pascal(a.slug)}.jsx` };
      case "file": return { code: standalone(a, color, local.duration), lang: "html", file: `${a.slug}.html` };
    }
  }

  function renderCode() {
    const { code, lang, file } = codeFor(activeTab);
    $("#code").innerHTML = highlight(code, lang);
    $("#code-file").textContent = file;
    dlg.querySelectorAll(".tab").forEach((t) => t.setAttribute("aria-selected", t.dataset.tab === activeTab));
  }

  function openDetail(slug, { push = true } = {}) {
    const a = ANIMS.find((x) => x.slug === slug);
    if (!a) return;
    current = a;
    local = { color: state.color, duration: state.duration };
    if (!tabsFor(a).some((t) => t.id === activeTab)) activeTab = "html";

    $("#d-name").textContent = a.name;
    $("#d-cat").textContent = `${catLabel[a.category]} · ${a.js ? "HTML + CSS + a little JS" : "Pure HTML + CSS"}`;
    $("#d-tags").innerHTML = a.tags.map((t) => `<span class="tag">${t}</span>`).join("");
    $("#d-color").value = toHex(local.color || currentColor());
    $("#d-duration").value = local.duration;
    $("#d-duration-out").textContent = `${local.duration}×`;
    $("#tabs").innerHTML = tabsFor(a)
      .map((t) => `<button class="tab" role="tab" type="button" data-tab="${t.id}">${t.label}</button>`)
      .join("");
    $("#tabs").querySelectorAll(".tab").forEach((t) =>
      t.addEventListener("click", () => {
        activeTab = t.dataset.tab;
        renderCode();
      })
    );
    mountPreview($("#d-stage"), a);
    applyVars($("#d-stage"), local.color || currentColor(), local.duration);
    renderCode();
    if (!dlg.open) dlg.showModal();
    if (push) history.pushState(null, "", `#/${a.slug}`);
    document.title = `${a.name} · ${window.SITE.name}`;
  }

  function closeDetail() {
    $("#d-stage")._cleanup?.();
    if (location.hash.startsWith("#/")) history.pushState(null, "", location.pathname + location.search);
    document.title = `${window.SITE.name} · Copy-paste web animations`;
  }

  dlg.addEventListener("close", closeDetail);
  dlg.addEventListener("click", (e) => e.target === dlg && dlg.close());
  $("#d-close").addEventListener("click", () => dlg.close());
  $("#d-color").addEventListener("input", (e) => {
    local.color = e.target.value;
    applyVars($("#d-stage"), local.color, local.duration);
    renderCode();
  });
  $("#d-duration").addEventListener("input", (e) => {
    local.duration = +e.target.value;
    $("#d-duration-out").textContent = `${local.duration}×`;
    applyVars($("#d-stage"), local.color || currentColor(), local.duration);
    renderCode();
  });
  $("#d-replay").addEventListener("click", () => {
    mountPreview($("#d-stage"), current);
    applyVars($("#d-stage"), local.color || currentColor(), local.duration);
  });
  $("#d-copy").addEventListener("click", () => window.copyText(codeFor(activeTab).code, `${codeFor(activeTab).file} copied`));
  $("#d-download").addEventListener("click", () => {
    const { code, file } = codeFor(activeTab);
    const url = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
    Object.assign(document.createElement("a"), { href: url, download: file }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $("#d-link").addEventListener("click", () => window.copyText(location.href, "Link copied"));

  function toHex(c) {
    if (/^#[0-9a-f]{6}$/i.test(c)) return c;
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.fillStyle = c;
    return ctx.fillStyle;
  }

  // ── Toolbar ─────────────────────────────────────────────────────────────
  const search = $("#search");
  search.addEventListener("input", () => {
    state.query = search.value.trim();
    renderGrid();
    syncUrl();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== search && !dlg.open) {
      e.preventDefault();
      search.focus();
    }
  });

  window.addEventListener("themechange", () => {
    sections.querySelectorAll(".stage-host").forEach((h) => applyVars(h));
    if (dlg.open) {
      applyVars($("#d-stage"), local.color || currentColor(), local.duration);
      renderCode();
    }
  });

  // ── URL state: ?q=…&cat=… for the grid, #/slug for a deep link to one animation ──
  function syncUrl() {
    const p = new URLSearchParams();
    if (state.query) p.set("q", state.query);
    if (state.category !== "all") p.set("cat", state.category);
    const qs = p.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }

  function fromUrl() {
    const p = new URLSearchParams(location.search);
    state.query = p.get("q") || "";
    state.category = CATS.some((c) => c.id === p.get("cat")) ? p.get("cat") : "all";
    search.value = state.query;
  }

  window.addEventListener("popstate", () => {
    const slug = location.hash.match(/^#\/(.+)/)?.[1];
    if (slug) openDetail(slug, { push: false });
    else if (dlg.open) dlg.close();
  });

  fromUrl();
  renderChips();
  renderGrid();
  const initial = location.hash.match(/^#\/(.+)/)?.[1];
  if (initial) openDetail(initial, { push: false });
})();
