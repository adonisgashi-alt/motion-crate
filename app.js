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
  const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  const chev = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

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
    el.innerHTML = `<div class="stage-host"></div><div class="card-meta"><h3>${a.name}</h3><span class="card-arrow" aria-hidden="true">${arrow}</span></div>`;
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
    $("#count").textContent = `${list.length} of ${ANIMS.length}`;
    if (!list.length) {
      sections.innerHTML = `<p class="empty">Nothing matches “${Lib.esc(state.query)}”.</p>`;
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
      const [prev, next] = sec.querySelectorAll(".nav-btn");
      const sync = () => {
        prev.disabled = row.scrollLeft < 4;
        next.disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
      };
      [prev, next].forEach((b) => b.addEventListener("click", () => row.scrollBy({ left: +b.dataset.dir * row.clientWidth * 0.9, behavior: "smooth" })));
      row.addEventListener("scroll", sync, { passive: true });
      sections.append(sec);
      requestAnimationFrame(sync);
    }
  }

  function renderChips() {
    const chips = $("#chips");
    chips.innerHTML = [{ id: "all", label: "All" }, ...CATS]
      .map((c) => `<button class="chip" type="button" data-cat="${c.id}" aria-pressed="${state.category === c.id}">${c.label}</button>`)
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
      const a = ANIMS.find((x) => el.href.endsWith("=" + x.slug));
      Lib.setVars($(".stage-host", el), a, Lib.defaults(a), l);
    });
  });

  function syncUrl() {
    const p = new URLSearchParams();
    if (state.query) p.set("q", state.query);
    if (state.category !== "all") p.set("cat", state.category);
    const qs = p.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
  }

  const p = new URLSearchParams(location.search);
  state.query = p.get("q") || "";
  state.category = CATS.some((c) => c.id === p.get("cat")) ? p.get("cat") : "all";
  search.value = state.query;
  renderChips();
  render();
})();
