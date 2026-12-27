# Motion Crate

A free, open-source library of **copy-paste web animations**: loaders, text effects, buttons, micro-interactions, backgrounds and reveals.

Every animation is plain HTML + CSS (a few use a few lines of JS), with no runtime and no framework. The site exports each one as:

- **HTML** + **CSS** (+ **JS** where needed)
- a **React** component
- a **single HTML file** you can open directly

Pick a color and speed in the playground, and the exported code includes your choices.

## Run it

There is no build step. Open `index.html`, or serve the folder:

```bash
npx serve .
```

## Deploy (free)

**GitHub Pages:** in your repo, open Settings → Pages, then set Source to `main` / `(root)`. Netlify, Vercel and Cloudflare Pages also work with no configuration.

## Customize

| File | What it holds |
| --- | --- |
| `config.js` | Site name, repo URL, donation links, monthly tiers, sponsor list |
| `animations.js` | The catalog: categories and every animation |
| `site.css` | Site design tokens (dark and light themes) |
| `app.js` | Gallery, search, previews, code export |
| `donate.js` | Donate page rendering |

The live site is [motioncrate.dev/animations/](https://motioncrate.dev/animations/). To rename the project, change `name` in `config.js`.

## License

MIT. Use the animations anywhere, including commercial work.
