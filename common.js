// Header, footer, theme toggle and toast, shared by every page.
(function () {
  const S = window.SITE;
  const page = document.body.dataset.page;

  const icons = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    github: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z"/></svg>',
  };

  // Theme: stored choice, else system preference. Set before paint by the inline snippet in each page's <head>.
  const root = document.documentElement;
  const setTheme = (t) => {
    root.dataset.theme = t;
    localStorage.setItem("theme", t);
    document.querySelectorAll("[data-theme-icon]").forEach((el) => (el.innerHTML = t === "dark" ? icons.sun : icons.moon));
    window.dispatchEvent(new CustomEvent("themechange", { detail: t }));
  };

  const header = document.createElement("header");
  header.className = "site-header";
  header.innerHTML = `
    <div class="wrap">
      <a class="brand" href="./" aria-label="${S.name}, home" title="${S.name}"><span class="brand-mark" aria-hidden="true"><i style="--n:0"></i><i style="--n:1"></i><i style="--n:2"></i><i style="--n:1"></i><i style="--n:2"></i><i style="--n:3"></i><i style="--n:2"></i><i style="--n:3"></i><i style="--n:4"></i></span></a>
      <nav class="nav" aria-label="Main">
        <a href="${S.repoUrl}" target="_blank" rel="noopener" aria-label="GitHub">${icons.github}<span class="hide-sm">GitHub</span></a>
        <button class="icon-btn" type="button" data-theme-icon aria-label="Toggle theme"></button>
        <a class="donate-link" href="donate.html" ${page === "donate" ? 'aria-current="page"' : ""}>Donate</a>
      </nav>
    </div>`;
  document.body.prepend(header);
  header.querySelector("[data-theme-icon]").addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));
  header.querySelector("[data-theme-icon]").innerHTML = root.dataset.theme === "dark" ? icons.sun : icons.moon;
  header.querySelector("a[aria-label=GitHub] svg").setAttribute("width", "16");

  const footer = document.createElement("footer");
  footer.className = "site-footer";
  footer.innerHTML = `
    <div class="wrap">
      <span>© ${new Date().getFullYear()} ${S.name} · MIT licensed</span>
      <nav aria-label="Footer">
        <a href="./">Index</a>
        <a href="donate.html">Donate</a>
        <a href="${S.repoUrl}" target="_blank" rel="noopener">Contribute</a>
      </nav>
    </div>`;
  document.body.append(footer);

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  document.body.append(toast);
  let toastTimer;
  window.showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
  };

  window.copyText = async (text, msg = "Copied to clipboard") => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      document.body.append(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    window.showToast(msg);
  };

  document.title = document.title.replace("{name}", S.name);
  document.querySelectorAll("[data-site-name]").forEach((el) => (el.textContent = S.name));
})();
