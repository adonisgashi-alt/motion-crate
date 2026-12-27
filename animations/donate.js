// Donate page. Everything comes from window.SITE in config.js; a platform with no link shows "Coming soon".
(function () {
  const S = window.SITE;
  const D = S.donate;
  const $ = (s) => document.querySelector(s);

  const platforms = [
    { key: "githubSponsors", name: "GitHub Sponsors", note: "No fees · one-time or monthly", color: "#db61a2", icon: "♥" },
    { key: "kofi", name: "Ko-fi", note: "Card or PayPal · no account needed", color: "#13c3ff", icon: "☕" },
    { key: "buyMeACoffee", name: "Buy Me a Coffee", note: "Card, Apple Pay, Google Pay", color: "#e2a400", icon: "☕" },
    { key: "paypal", name: "PayPal", note: "Send any amount", color: "#0070e0", icon: "P" },
    { key: "openCollective", name: "Open Collective", note: "Transparent budget · invoices", color: "#1f87ff", icon: "◎" },
  ];

  // Amount picker. Platforms take the amount themselves, so we show it as a reminder rather than pre-filling.
  const amounts = [3, 5, 10, 25, 50];
  let amount = 10;
  const amountsEl = $("#amounts");
  const custom = $("#custom-amount");
  const renderAmounts = () => {
    amountsEl.innerHTML = amounts
      .map((a) => `<button class="amount" type="button" data-a="${a}" aria-pressed="${a === amount && !custom.value}">$${a}</button>`)
      .join("");
    amountsEl.querySelectorAll(".amount").forEach((b) =>
      b.addEventListener("click", () => {
        amount = +b.dataset.a;
        custom.value = "";
        renderAmounts();
      })
    );
    const shown = custom.value ? +custom.value : amount;
    $("#amount-note").textContent = shown > 0 ? `You'll enter $${shown} on the platform you choose. Thank you!` : "";
  };
  custom.addEventListener("input", renderAmounts);
  renderAmounts();

  $("#platforms").innerHTML = platforms
    .map((p) => {
      const href = D[p.key];
      return `<a class="platform" ${href ? `href="${href}" target="_blank" rel="noopener"` : 'aria-disabled="true"'}>
        <span class="p-icon" aria-hidden="true">${String(platforms.indexOf(p) + 1).padStart(2, "0")}</span>
        <span><b>${p.name}</b><small>${href ? p.note : "Coming soon"}</small></span>
        <span class="arrow" aria-hidden="true">→</span>
      </a>`;
    })
    .join("");

  $("#tiers").innerHTML = S.tiers
    .map((t) => {
      const href = t.link || D.githubSponsors || D.openCollective;
      return `<div class="panel tier ${t.highlight ? "highlight" : ""}">
        <h3>${t.name}</h3>
        <div class="price">$${t.price}<small> / month</small></div>
        <ul>${t.perks.map((p) => `<li>${p}</li>`).join("")}</ul>
        <a class="btn ${t.highlight ? "btn-primary" : ""}" ${href ? `href="${href}" target="_blank" rel="noopener"` : 'aria-disabled="true"'}>
          ${href ? `Become a ${t.name}` : "Coming soon"}
        </a>
      </div>`;
    })
    .join("");

  const wall = $("#wall");
  wall.innerHTML = S.sponsors.length
    ? S.sponsors.map((s) => (s.url ? `<a href="${s.url}" target="_blank" rel="noopener">${s.name}</a>` : `<span>${s.name}</span>`)).join("")
    : `<p class="wall-empty">No sponsors yet. Your name could be the first one here.</p>`;

  $("#way-star").href = S.repoUrl;
  $("#way-contribute").href = S.repoUrl + "/blob/main/animations/CONTRIBUTING.md";
  $("#way-issue").href = S.repoUrl + "/issues/new";
  if (D.contactEmail) {
    $("#faq-invoice").innerHTML += ` For a custom package, email <a href="mailto:${D.contactEmail}">${D.contactEmail}</a>.`;
  }
})();
