# Analysis: oxyn.space, and how this project differs

*Source: the public repo [lokidotdev/oxyn-frontend](https://github.com/lokidotdev/oxyn-frontend) (MIT). The live site couldn't be loaded from the build environment, so this analysis comes from the code, its docs and its registry output.*

## What oxyn is

**Tagline:** "Animated React loaders that say what your AI agent is doing."

It's a niche catalog of about **75 canvas-rendered React loaders** for AI interfaces. Each loader is named after an agent state (think, read, search, plan, write, transfer, parallel, listen, voice…) crossed with a visual family (arc, bar, circle, dot, noise, square, wave). Examples: `bar-read`, `noise-listen`, `arc-parallel`.

## Stack

- **TanStack Start** (React 19, SSR) and TanStack Router + Query
- **Tailwind v4**, `motion` (Framer Motion), Radix Select, Hugeicons, `sugar-high` for code highlighting
- Deployed to **Cloudflare Workers** with Wrangler
- Loaders draw on **`<canvas>`** through a shared `LoaderCanvas` and math libraries (`sheet`, `globe`, `waves`, `arcs`, `noise-rings`)
- Custom variable fonts: *Tessera* and *Diode*

## Site structure

| Route | Purpose |
| --- | --- |
| `/` | Hero with a glitch word, then the catalog grouped by shape rows, plus a sponsor strip |
| `/components/$slug` | Playground: live preview, parameter panel (sliders, color picker, selects), props table, usage and install |
| `/sponsors` | Monthly tiers, one-time giving, one-month slot, backers wall, platform stats, contact |
| `/about` | About page |
| `/r/<slug>.json` | **shadcn registry** items, so users install with `npx shadcn@latest add https://oxyn.space/r/<slug>.json` |
| `/llms.txt`, `/llms-full.txt` | Machine-readable docs for LLMs |
| `/mcp` | A stateless **MCP server** with `search_loaders` and `get_loader`, so AI assistants can find and install loaders |
| `/catalog.json`, `/sitemap.xml`, `/robots.txt`, `/og-image` | SEO and data endpoints |

## What it does well

1. **A sharp niche.** "Loaders for AI agent states" is memorable and solves a real naming and UX problem.
2. **Install via the shadcn registry.** It's one command, and the build script inlines shared library code into a single file per loader.
3. **AI-native distribution.** `llms.txt` and an MCP server mean coding assistants can discover the loaders. This is the most forward-looking feature.
4. **A strong playground.** Every prop is a live control, and the props table is generated from definitions.
5. **Design discipline.** `docs/DESIGN.md` defines OKLCH tokens, a spacing scale, radii rules and Apple HIG principles ("the loader is the hero").
6. **Sustainable monetization.** A backend-driven sponsors page with tiers, spot limits, one-time gifts and payments through Dodo. It has an admin switch that shows "Coming soon" until prices are set.

## Weaknesses and gaps

1. **React only.** Canvas components need React; there's no plain HTML/CSS, Vue, Svelte or vanilla export.
2. **Loaders only.** Nothing for text, buttons, hover states, toggles, backgrounds or page transitions.
3. **Visually narrow.** Almost everything is monochrome dots on canvas, so many loaders look alike at thumbnail size.
4. **Heavy for what it ships.** Canvas, rAF loops and a React runtime for what is often a 20-line CSS animation.
5. **Hard to contribute.** Adding a loader means touching a definition file, registry code, shared library math and the build script.
6. **The sponsors page needs a backend** (API, payment keys) before it does anything.
7. **Canvas weakens accessibility.** It relies on `role="status"` and a label; the animation itself is invisible to the accessibility tree.

## How this project is positioned differently

| | oxyn | This project |
| --- | --- | --- |
| Scope | Loaders for AI states | **Loaders, text effects, buttons, micro-interactions, backgrounds, reveals** |
| Output | React + canvas | **Plain HTML + CSS** (JS only where needed), plus React and single-file exports |
| Install | shadcn CLI | Copy, download, or deep link |
| Runtime | React and canvas loop | **None.** CSS animations are GPU-composited |
| Customize | Per-prop sliders | Global and per-animation **color + speed**, baked into the exported code |
| Contribute | Several files plus build tooling | **One object in `animations.js`** |
| Hosting | Cloudflare Worker with SSR | **Any static host** (GitHub Pages, free) |
| Donate | Backend + payment provider | **Link-based** (GitHub Sponsors, Ko-fi, BMC, PayPal, Open Collective), set up in `config.js` |

## Roadmap ideas (in priority order)

1. **More animations:** aim for 100+, then add categories such as page transitions, scroll-driven effects (`animation-timeline: view()`), cursor effects, charts, and empty or error states.
2. **A shadcn registry** (`/r/<slug>.json`), so React users get one-command installs like oxyn's.
3. **`llms.txt` and an MCP server**, so AI coding assistants can find animations. This copies oxyn's best idea.
4. **More frameworks:** Vue SFC, Svelte and Tailwind-class exports, all generated from the same source.
5. **Per-animation parameters** (size, count, easing) beyond color and speed.
6. **Favorites and collections** in localStorage, plus a "copy all as one CSS file" for a collection.
7. **Community submissions** through a GitHub issue form that becomes a PR.
8. **Optional Pro/Studio tier later** (e.g. Lottie/After Effects export, a Figma plugin) while the core library stays free.
