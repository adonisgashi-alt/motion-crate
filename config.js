// Site-wide settings. Rename the project or wire up donation links here — nothing else needs to change.
window.SITE = {
  name: "Motion Crate",
  tagline: "Copy-paste animations for the web. Loaders, text effects, buttons, backgrounds and more.",
  repoUrl: "https://github.com/adonisgashi-alt/motion-crate",

  // Donation links. Leave a value as "" and its button shows "Coming soon" instead of a broken link.
  donate: {
    githubSponsors: "", // e.g. "https://github.com/sponsors/your-name"
    kofi: "",           // e.g. "https://ko-fi.com/your-name"
    buyMeACoffee: "",   // e.g. "https://buymeacoffee.com/your-name"
    paypal: "",         // e.g. "https://paypal.me/your-name"
    openCollective: "", // e.g. "https://opencollective.com/your-project"
    contactEmail: "",   // shown for custom sponsorship packages
  },

  // Monthly tiers. Each links to `link` (falls back to githubSponsors). Edit freely.
  tiers: [
    { name: "Supporter", price: 3, perks: ["Your name on the supporters list", "Our thanks, forever"] },
    { name: "Backer", price: 10, perks: ["Everything in Supporter", "Vote on the next animations we build", "Early previews"], highlight: true },
    { name: "Sponsor", price: 50, perks: ["Everything in Backer", "Logo + link on the home page", "Request one custom animation per quarter"] },
  ],

  // People and companies to thank. { name, url?, logo? }
  sponsors: [],
};
