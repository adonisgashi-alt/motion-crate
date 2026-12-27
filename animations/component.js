// One animation's page: live preview, parameter panel, code export, usage, props and related animations.
(function () {
  const ANIMS = window.ANIMATIONS;
  const CATS = window.CATEGORIES;
  const $ = (s, el = document) => el.querySelector(s);
  const qs = new URLSearchParams(location.search);
  const anim = ANIMS.find((a) => a.slug === qs.get("a"));

  if (!anim) {
    $("#comp").innerHTML = `<div class="notfound"><h1>Animation not found</h1><p><a class="pill" href="./">← Back to all animations</a></p></div>`;
    return;
  }

  const cat = CATS.find((c) => c.id === anim.category);
  const params = anim.params || [];
  const icons = {
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12m0 0-5-5m5 5 5-5M4 20h16"/></svg>',
  };

  // ── State ──────────────────────────────────────────────────────────────
  const GLOBAL = [
    { key: "color", label: "Color", type: "color" },
    { key: "duration", label: "Duration", type: "range", min: 0.25, max: 3, step: 0.05, unit: "×", default: 1 },
    { key: "paused", label: "Paused", type: "toggle", default: false },
  ];
  let vals = Lib.defaults(anim);
  let look = { color: null, duration: 1, paused: false };

  // Restore from the URL, so a tuned animation can be shared as a link.
  for (const p of params) {
    if (!qs.has(p.key)) continue;
    const raw = qs.get(p.key);
    if (p.type === "range") vals[p.key] = Math.min(p.max, Math.max(p.min, +raw || p.default));
    else if (p.type === "toggle") vals[p.key] = raw === "1";
    else if (p.type === "segment" || p.type === "select") vals[p.key] = p.options.some((o) => o.id === raw) ? raw : p.default;
    else vals[p.key] = raw;
  }
  if (qs.has("color")) look.color = qs.get("color");
  if (qs.has("duration")) look.duration = +qs.get("duration") || 1;

  const fullLook = () => {
    const t = Lib.themeLook();
    return { ...t, color: look.color || t.defaultColor, duration: look.duration };
  };

  // ── Header ─────────────────────────────────────────────────────────────
  document.title = `${anim.name} · ${window.SITE.name}`;
  $("#title").textContent = anim.name;
  $("#desc").textContent = anim.description;
  const num = (a) => String(ANIMS.indexOf(a) + 1).padStart(3, "0");
  $("#meta").innerHTML = [`No. ${num(anim)}`, cat.label, anim.js ? "HTML · CSS · JS" : "HTML · CSS", `${params.length} parameters`]
    .map((t) => `<span>${t}</span>`)
    .join("");
  $("#crumb-cat").textContent = cat.label;
  $("#crumb-cat").href = `./?cat=${cat.id}`;
  $('meta[name="description"]').content = `${anim.description} Tune it live, then copy the HTML, CSS or React.`;

  // ── Preview ────────────────────────────────────────────────────────────
  const stage = $("#stage");
  const mount = () => {
    Lib.mount(stage, anim, vals, fullLook());
    stage.classList.toggle("paused", look.paused);
  };
  mount();

  // ── Code view ──────────────────────────────────────────────────────────
  const FORMATS = [
    { id: "snippet", label: "Snippet", copy: "Copy snippet", lang: "html", file: () => `${anim.slug}.html` },
    { id: "html", label: "HTML", copy: "Copy HTML", lang: "html", file: () => `${anim.slug}.html` },
    { id: "css", label: "CSS", copy: "Copy CSS", lang: "css", file: () => `${anim.slug}.css` },
    ...(anim.js ? [{ id: "js", label: "JavaScript", copy: "Copy JS", lang: "js", file: () => `${anim.slug}.js` }] : []),
    { id: "react", label: "React", copy: "Copy component", lang: "js", file: () => `${Lib.pascal(anim.slug)}.jsx` },
    { id: "file", label: "Single file", copy: "Copy file", lang: "html", file: () => `${anim.slug}.html` },
  ];
  let format = localStorage.getItem("format") || "snippet";
  if (!FORMATS.some((f) => f.id === format)) format = "snippet";

  function codeFor(id) {
    const l = fullLook();
    switch (id) {
      case "snippet":
        return `<style>\n${Lib.css(anim, vals, l)}</style>\n\n${Lib.html(anim, vals)}\n${anim.js ? `\n<script>\n${Lib.vanillaJs(anim)}</script>\n` : ""}`;
      case "html": return Lib.html(anim, vals) + "\n";
      case "css": return Lib.css(anim, vals, l);
      case "js": return Lib.vanillaJs(anim);
      case "react": return Lib.react(anim, vals, l);
      case "file": return Lib.file(anim, vals, l);
    }
  }

  $("#code-tabs").innerHTML = FORMATS.map((f) => `<button type="button" role="tab" data-format="${f.id}">${f.label}</button>`).join("");
  $("#code-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-format]");
    if (!b) return;
    format = b.dataset.format;
    localStorage.setItem("format", format);
    renderCode();
  });

  function renderCode() {
    const f = FORMATS.find((x) => x.id === format);
    $("#code").innerHTML = Lib.highlight(codeFor(format), f.lang);
    $("#code-tabs").querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", b.dataset.format === format));
    $("#copy-main span").textContent = f.copy;
  }

  // Preview / Code toggle
  $(".viewer .seg").addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]");
    if (!b) return;
    const code = b.dataset.view === "code";
    $(".viewer .seg").querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", x === b));
    $("#codeview").hidden = !code;
    stage.hidden = code;
  });

  flashButton($("#copy-main"), () => {
    const f = FORMATS.find((x) => x.id === format);
    window.copyText(codeFor(format), `${f.file()} copied`);
  });
  $("#replay").addEventListener("click", mount);
  $("#fullscreen").addEventListener("click", () => {
    const v = $("#viewer");
    document.fullscreenElement ? document.exitFullscreen() : v.requestFullscreen?.();
  });

  // ── Installation ───────────────────────────────────────────────────────
  function renderInstall() {
    const steps = [
      { n: 1, title: "Add the CSS", note: "to your stylesheet, or inside a <style> tag", id: "css" },
      { n: 2, title: "Place the HTML", note: "where the animation should appear", id: "html" },
      ...(anim.js ? [{ n: 3, title: "Add the script", note: "after the HTML, or in your bundle", id: "js" }] : []),
    ];
    $("#install").innerHTML =
      steps
        .map(
          (s) => `<div class="install-row">
            <span class="install-n">${String(s.n).padStart(2, "0")}</span>
            <div><b>${s.title}</b><small>${Lib.esc(s.note)}</small></div>
            <button class="tool-btn wide" type="button" data-copy="${s.id}">${icons.copy}<span>Copy ${s.id.toUpperCase()}</span></button>
          </div>`
        )
        .join("") +
      `<div class="install-row install-alt">
        <span class="install-n">—</span>
        <div><b>Download a single file</b><small>HTML, CSS${anim.js ? " and JS" : ""} together, ready to open</small></div>
        <button class="tool-btn wide" type="button" id="download">${icons.down}<span>${anim.slug}.html</span></button>
      </div>`;
    $("#install").querySelectorAll("[data-copy]").forEach((b) =>
      flashButton(b, () => window.copyText(codeFor(b.dataset.copy), `${b.dataset.copy.toUpperCase()} copied`))
    );
    $("#download").addEventListener("click", () => {
      const url = URL.createObjectURL(new Blob([codeFor("file")], { type: "text/html" }));
      Object.assign(document.createElement("a"), { href: url, download: `${anim.slug}.html` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  // ── Usage ──────────────────────────────────────────────────────────────
  let usage = localStorage.getItem("usage") || "html";
  function usageCode() {
    return usage === "react" ? Lib.reactUsage(anim, vals, fullLook()) : codeFor("html");
  }
  function renderUsage() {
    $("#usage-seg").querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", b.dataset.usage === usage));
    $("#usage").innerHTML = Lib.highlight(usageCode(), usage === "react" ? "js" : "html");
  }
  $("#usage-seg").addEventListener("click", (e) => {
    const b = e.target.closest("[data-usage]");
    if (!b) return;
    usage = b.dataset.usage;
    localStorage.setItem("usage", usage);
    renderUsage();
  });
  flashButton($("#copy-usage"), () => window.copyText(usageCode(), "Usage copied"));

  // ── Props table ────────────────────────────────────────────────────────
  function renderProps() {
    const l = fullLook();
    const fmt = (v) => (typeof v === "string" ? `"${v}"` : String(v));
    const rows = Lib.reactProps(anim, l).map(
      (p) => `<tr><td><code>${p.name}</code></td><td><code>${Lib.esc(p.cssVar)}</code></td><td>${Lib.esc(p.type)}</td><td><code>${Lib.esc(fmt(p.def))}</code></td><td>${Lib.esc(p.desc)}</td></tr>`
    );
    for (const p of params.filter((p) => p.struct)) {
      const type = p.type === "range" ? "number" : p.type === "toggle" ? "boolean" : p.type === "text" ? "string" : p.options.map((o) => `"${o.id}"`).join(" | ");
      rows.push(`<tr><td><code>${p.key}</code></td><td><em>markup</em></td><td>${Lib.esc(type)}</td><td><code>${Lib.esc(fmt(p.default))}</code></td><td>${Lib.esc(p.desc)}</td></tr>`);
    }
    $("#props").innerHTML = `<thead><tr><th>Prop</th><th>CSS variable</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody>${rows.join("")}</tbody>`;
  }

  // ── Related ────────────────────────────────────────────────────────────
  $("#more-title").textContent = `More ${cat.label.toLowerCase()}`;
  $("#more").innerHTML = ANIMS.filter((a) => a.category === anim.category && a !== anim)
    .map((a) => `<a class="more-chip" href="component.html?a=${a.slug}"><span>${a.name}</span><small>${num(a)}</small></a>`)
    .join("");
  const idx = ANIMS.indexOf(anim);
  const prev = ANIMS[(idx - 1 + ANIMS.length) % ANIMS.length];
  const next = ANIMS[(idx + 1) % ANIMS.length];
  $("#pager").innerHTML = `
    <a href="component.html?a=${prev.slug}"><small>Previous</small><span>← ${prev.name}</span></a>
    <a href="component.html?a=${next.slug}" class="next"><small>Next</small><span>${next.name} →</span></a>`;

  // ── Parameter panel ────────────────────────────────────────────────────
  const body = $("#params-body");
  const fmtVal = (p, v) => {
    if (p.type !== "range") return v;
    const decimals = String(p.step).split(".")[1]?.length || 0;
    return `${(+v).toFixed(decimals)}${p.unit === "×" ? "×" : p.unit}`;
  };

  function control(p, value, onChange, scope) {
    const id = `${scope}-${p.key}`;
    const el = document.createElement("div");
    el.className = `ctl ctl-${p.type}`;
    if (p.type === "range") {
      el.innerHTML = `<div class="ctl-top"><label for="${id}">${p.label}</label><output for="${id}">${fmtVal(p, value)}</output></div>
        <input class="slider" id="${id}" type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${value}">`;
      const input = $("input", el);
      const paint = () => input.style.setProperty("--p", `${((input.value - p.min) / (p.max - p.min)) * 100}%`);
      paint();
      input.addEventListener("input", () => {
        paint();
        $("output", el).textContent = fmtVal(p, input.value);
        onChange(+input.value);
      });
      el._set = (v) => {
        input.value = v;
        paint();
        $("output", el).textContent = fmtVal(p, v);
      };
    } else if (p.type === "segment") {
      el.innerHTML = `<div class="ctl-top"><span id="${id}">${p.label}</span></div>
        <div class="seg seg-full" role="radiogroup" aria-labelledby="${id}">${p.options
          .map((o) => `<button type="button" role="radio" data-v="${o.id}" aria-checked="${o.id === value}">${Lib.esc(o.label)}</button>`)
          .join("")}</div>`;
      const set = (v) => el.querySelectorAll("[data-v]").forEach((b) => b.setAttribute("aria-checked", b.dataset.v === v));
      el.querySelectorAll("[data-v]").forEach((b) =>
        b.addEventListener("click", () => {
          set(b.dataset.v);
          onChange(b.dataset.v);
        })
      );
      el._set = set;
    } else if (p.type === "select") {
      el.innerHTML = `<div class="ctl-top"><label for="${id}">${p.label}</label></div>
        <div class="select"><select id="${id}">${p.options.map((o) => `<option value="${o.id}"${o.id === value ? " selected" : ""}>${Lib.esc(o.label)}</option>`).join("")}</select></div>`;
      $("select", el).addEventListener("change", (e) => onChange(e.target.value));
      el._set = (v) => ($("select", el).value = v);
    } else if (p.type === "toggle") {
      el.innerHTML = `<label class="ctl-row" for="${id}"><span>${p.label}</span><span class="switch"><input id="${id}" type="checkbox"${value ? " checked" : ""}><i></i></span></label>`;
      $("input", el).addEventListener("change", (e) => onChange(e.target.checked));
      el._set = (v) => ($("input", el).checked = v);
    } else if (p.type === "color") {
      el.innerHTML = `<div class="ctl-row"><label for="${id}">${p.label}</label>
        <span class="color-field"><input id="${id}" type="color" value="${Lib.toHex(value)}"><input type="text" value="${Lib.toHex(value)}" aria-label="${p.label} hex" spellcheck="false"></span></div>`;
      const [picker, text] = el.querySelectorAll("input");
      picker.addEventListener("input", () => {
        text.value = picker.value;
        onChange(picker.value);
      });
      text.addEventListener("change", () => {
        const hex = Lib.toHex(text.value.trim());
        picker.value = text.value = hex;
        onChange(hex);
      });
      el._set = (v) => (picker.value = text.value = Lib.toHex(v));
    } else if (p.type === "text") {
      el.innerHTML = `<div class="ctl-top"><label for="${id}">${p.label}</label></div><input class="text-field" id="${id}" type="text" value="${Lib.esc(value)}" spellcheck="false">`;
      $("input", el).addEventListener("input", (e) => onChange(e.target.value || p.default));
      el._set = (v) => ($("input", el).value = v);
    }
    if (p.desc) el.title = p.desc;
    return el;
  }

  const controls = {};
  function buildPanel() {
    body.innerHTML = "";
    const group = (title) => {
      const g = document.createElement("div");
      g.className = "ctl-group";
      if (title) g.innerHTML = `<div class="ctl-group-title">${title}</div>`;
      body.append(g);
      return g;
    };
    const own = group(params.length ? anim.name : "");
    for (const p of params) {
      controls[p.key] = control(p, vals[p.key], (v) => update(p, v), "p");
      own.append(controls[p.key]);
    }
    const g = group("Global");
    const colorP = GLOBAL[0];
    controls.$color = control(colorP, look.color || fullLook().color, (v) => {
      look.color = v;
      refresh(false);
    }, "g");
    controls.$duration = control(GLOBAL[1], look.duration, (v) => {
      look.duration = v;
      refresh(false);
    }, "g");
    controls.$paused = control(GLOBAL[2], look.paused, (v) => {
      look.paused = v;
      stage.classList.toggle("paused", v);
    }, "g");
    g.append(controls.$color, controls.$duration, controls.$paused);
  }

  function update(p, v) {
    vals[p.key] = v;
    refresh(p.struct);
  }

  let raf = 0;
  function refresh(remount) {
    if (remount) mount();
    else Lib.setVars(stage, anim, vals, fullLook());
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      renderCode();
      renderUsage();
      syncUrl();
    });
  }

  function syncUrl() {
    const p = new URLSearchParams({ a: anim.slug });
    for (const prm of params) {
      const v = vals[prm.key];
      if (v !== prm.default) p.set(prm.key, prm.type === "toggle" ? (v ? "1" : "0") : v);
    }
    if (look.color) p.set("color", look.color);
    if (look.duration !== 1) p.set("duration", look.duration);
    history.replaceState(null, "", "?" + p.toString());
  }

  $("#reset").addEventListener("click", () => {
    vals = Lib.defaults(anim);
    look = { color: null, duration: 1, paused: false };
    for (const p of params) controls[p.key]._set(vals[p.key]);
    controls.$color._set(fullLook().color);
    controls.$duration._set(1);
    controls.$paused._set(false);
    mount();
    refresh(false);
  });

  window.addEventListener("themechange", () => {
    if (!look.color) controls.$color._set(fullLook().color);
    refresh(false);
    renderProps();
  });

  document.addEventListener("fullscreenchange", () => $("#viewer").classList.toggle("is-full", !!document.fullscreenElement));

  function flashButton(btn, action) {
    btn.addEventListener("click", () => {
      action();
      const old = btn.innerHTML;
      btn.classList.add("done");
      btn.innerHTML = icons.check + (btn.querySelector("span") ? `<span>Copied</span>` : "");
      setTimeout(() => {
        btn.classList.remove("done");
        btn.innerHTML = old;
        if (btn.id === "copy-main") renderCode();
      }, 1200);
    });
  }

  buildPanel();
  renderCode();
  renderInstall();
  renderUsage();
  renderProps();

  // On narrow screens the settings sit right under the preview (which stays pinned while you scroll them);
  // on wide screens they go back to their own column.
  const panel = document.querySelector(".params"), viewer = document.getElementById("viewer");
  const grid = document.querySelector(".comp-grid"), narrow = matchMedia("(max-width: 980px)");
  let pair = null;
  const place = () => {
    if (narrow.matches) {
      if (!pair) {
        pair = document.createElement("div");
        pair.className = "try-pair";
        viewer.before(pair);
        pair.append(viewer, panel);
      }
    } else if (pair) {
      pair.before(viewer);
      grid.append(panel);
      pair.remove();
      pair = null;
    }
  };
  narrow.addEventListener("change", place);
  place();
})();
