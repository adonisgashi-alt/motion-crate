# Motioncrate

A 3D mockup and motion studio that runs in the browser. Put your own image or video on a device, or bring your own SVG logo or GLB model, choose a backdrop, what it stands on and a camera move, then export an image or an MP4.

Files you add stay in your browser. Nothing is uploaded, and they are gone after a reload.

## Run it

There is no build step, but the page uses JavaScript modules, so it has to be served rather than opened as a file:

```bash
npx serve .
```

three.js, mp4-muxer and the Inter font load from public CDNs, at the versions set in `index.html`.

## Deploy

Vercel publishes `main` to [motioncrate.dev](https://motioncrate.dev). It serves the folder as it is, with no build settings. `vercel.json` sends old links to the animation library to its new address.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page layout and library versions |
| `style.css` | Interface design |
| `js/app.js` | Controls, adding files, camera moves, export |
| `js/studio.js` | Rendering, light, shadows, focus blur |
| `js/backdrop.js` | Solid and gradient backdrops, and the glossy floor |
| `js/stands.js` | Floors, blocks and discs, poses, contact shadows |
| `js/devices.js` | The device models and their finishes |
| `js/objects.js` | Logo and panel objects, and what each object can be made of |
| `js/shapes.js` | Shape helpers used by the models |
| `js/art.js` | The sample screens shown before you add your own |
| `img/` | Thumbnails in the device picker |
| `animations/` | The copy-paste animation library, a separate site |

## Animation library

The original Motion Crate site, a free library of copy-paste web animations, lives in [`animations/`](animations/README.md) and at [old.motioncrate.dev](https://old.motioncrate.dev/).

A second Vercel project, `motion-crate-old`, publishes that folder.

## License

The animation library is MIT licensed, see [`animations/LICENSE`](animations/LICENSE). That license covers the `animations/` folder only.
