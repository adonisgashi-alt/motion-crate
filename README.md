# Motioncrate

A 3D mockup and motion studio that runs in the browser. Put your own image or video on a device, print it on a T-shirt, sweatshirt or hoodie, or bring your own SVG logo or GLB model, put up to three objects in one scene, each with its own image, colour and place, choose a backdrop, what they stand on and a camera move, then export an image or an MP4.

Files you add stay in your browser and nothing is uploaded. A reload puts everything back to its default. To keep your work, save it as a draft: drafts hold every setting and added file, stay in that browser on that device, and open from the Drafts button. Ctrl or Cmd + S saves too.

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
| `js/drafts.js` | Saving, listing, renaming and deleting drafts |
| `js/pace.js` | Keeps motion in time with the screen, whatever the scene and the device |
| `js/studio.js` | Rendering, light, shadows, focus blur |
| `js/backdrop.js` | Solid and gradient backdrops, and the glossy floor |
| `js/layout.js` | Several objects together: true sizes, and leaning one on another |
| `js/stands.js` | Floors, blocks and discs, poses, contact shadows |
| `js/devices.js` | The device models and their finishes |
| `js/garments.js` | Clothing: fabric, stitching, colours and where prints sit |
| `js/load.js` | Loads a GLB model once and keeps it |
| `js/objects.js` | Logo and panel objects, and what each object can be made of |
| `js/shapes.js` | Shape helpers used by the models |
| `js/art.js` | The sample screens shown before you add your own |
| `models/garments/` | The clothing models, made for Motioncrate from our own sewing patterns |
| `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` | The browser tab and home screen icons |
| `img/` | Thumbnails in the object picker |
| `animations/` | The copy-paste animation library, a separate site |

## Animation library

The original Motion Crate site, a free library of copy-paste web animations, lives in [`animations/`](animations/README.md) and at [old.motioncrate.dev](https://old.motioncrate.dev/).

A second Vercel project, `motion-crate-old`, publishes that folder.

## License

The animation library is MIT licensed, see [`animations/LICENSE`](animations/LICENSE). That license covers the `animations/` folder only.
