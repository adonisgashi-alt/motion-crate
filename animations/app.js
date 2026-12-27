// Gallery: category rows of live previews, filter chips and search. Each card opens component.html.
(function () {
  const ANIMS = window.ANIMATIONS;
  const CATS = window.CATEGORIES;
  const catLabel = Object.fromEntries(CATS.map((c) => [c.id, c.label]));
  const $ = (sel, el = document) => el.querySelector(sel);

  // Old deep links (index.html#/slug) now live on their own page.
  const legacy = location.hash.match(/^#\/(.+)/)?.[1];
  if (legacy) location.replace(`component.html?a=${encodeURIComponent(legacy)}`);

  const state = { query: "", category: "all" };
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const look = () => {
    const t = Lib.themeLook();
    return { ...t, color: t.defaultColor, duration: 1 };
  };

  // Pause previews that are off screen, so the page stays light.
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.classList.toggle("paused", !e.isIntersecting || reducedMotion)),
    { rootMargin: "120px" }
  );

  const sections = $("#sections");
  const num = (a) => String(ANIMS.indexOf(a) + 1).padStart(3, "0");

  function matches(a) {
    if (state.category !== "all" && a.category !== state.category) return false;
    if (!state.query) return true;
    const hay = [a.name, a.slug, a.description, catLabel[a.category], ...a.tags].join(" ").toLowerCase();
    return state.query.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
  }

  function card(a) {
    const el = document.createElement("a");
    el.className = "card";
    el.href = `component.html?a=${a.slug}`;
    el.dataset.slug = a.slug;
    el.innerHTML = `
      <div class="card-top"><span>No. ${num(a)}</span><span>${a.js ? "HTML · CSS · JS" : "HTML · CSS"}</span></div>
      <div class="stage-host"></div>
      <div class="card-meta"><h3>${a.name}</h3><span class="card-arrow" aria-hidden="true">→</span></div>`;
    const host = $(".stage-host", el);
    Lib.mount(host, a, Lib.defaults(a), look());
    io.observe(host);
    return el;
  }

  function render() {
    io.disconnect();
    sections.querySelectorAll(".stage-host").forEach((h) => h._cleanup?.());
    sections.innerHTML = "";
    const list = ANIMS.filter(matches);
    $("#count").textContent = `${String(list.length).padStart(3, "0")} / ${String(ANIMS.length).padStart(3, "0")}`;
    if (!list.length) {
      sections.innerHTML = `<p class="empty">Nothing matches “${Lib.esc(state.query)}”.</p>`;
      return;
    }
    CATS.forEach((c, ci) => {
      const items = list.filter((a) => a.category === c.id);
      if (!items.length) return;
      const sec = document.createElement("section");
      sec.className = "cat-section";
      sec.innerHTML = `
        <header class="cat-head">
          <span class="num">${String(ci + 1).padStart(2, "0")}</span>
          <h2>${c.label}</h2>
          <span class="cat-count">${items.length} ${items.length === 1 ? "entry" : "entries"}</span>
        </header>
        <div class="grid"></div>`;
      items.forEach((a) => $(".grid", sec).append(card(a)));
      sections.append(sec);
    });
  }

  function renderChips() {
    const chips = $("#chips");
    chips.innerHTML = [{ id: "all", label: "All" }, ...CATS]
      .map((c) => {
        const n = c.id === "all" ? ANIMS.length : ANIMS.filter((a) => a.category === c.id).length;
        return `<button class="chip" type="button" data-cat="${c.id}" aria-pressed="${state.category === c.id}">${c.label}<sup>${n}</sup></button>`;
      })
      .join("");
    chips.querySelectorAll(".chip").forEach((b) =>
      b.addEventListener("click", () => {
        state.category = b.dataset.cat;
        renderChips();
        render();
        syncUrl();
      })
    );
  }

  const search = $("#search");
  search.addEventListener("input", () => {
    state.query = search.value.trim();
    render();
    syncUrl();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== search) {
      e.preventDefault();
      search.focus();
    }
  });

  window.addEventListener("themechange", () => {
    const l = look();
    sections.querySelectorAll(".card").forEach((el) => {
      const a = ANIMS.find((x) => x.slug === el.dataset.slug);
      Lib.setVars($(".stage-host", el), a, Lib.defaults(a), l);
    });
  });

  function syncUrl() {
    const p = new URLSearchParams();
    if (state.query) p.set("q", state.query);
    if (state.category !== "all") p.set("cat", state.category);
    const qs = p.toString();
    // On the live site, show "/" instead of "/index.html".
    const path = location.protocol.startsWith("http") ? location.pathname.replace(/index\.html$/, "") : location.pathname;
    history.replaceState(null, "", path + (qs ? "?" + qs : ""));
  }

  const p = new URLSearchParams(location.search);
  state.query = p.get("q") || "";
  state.category = CATS.some((c) => c.id === p.get("cat")) ? p.get("cat") : "all";
  search.value = state.query;
  renderChips();
  render();
  syncUrl();
})();
