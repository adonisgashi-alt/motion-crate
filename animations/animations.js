// The animation catalog.
//
// Every animation has one root element (class `cls`) and is styled by CSS custom properties on that root:
//   --c  color            --d  duration multiplier (1 = normal, 2 = half speed)
//   plus one variable per parameter in `params` (e.g. --size, --dot).
//
// `html` is a string, or a function of the current parameter values when a parameter changes the markup
// (a dot count, a label). Parameters marked `struct` change the markup; all others are CSS variables.
// See CONTRIBUTING.md for the full format.

(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const N = (n) => Array.from({ length: n }, (_, i) => i);
  // Deterministic pseudo-random numbers, so the markup is the same every time.
  const rnd = (i, seed = 1) => {
    const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    return +(x - Math.floor(x)).toFixed(3);
  };
  const lines = (arr, pad = "  ") => arr.map((s) => pad + s).join("\n");

  const R = (key, label, min, max, step, def, unit, desc, extra) => ({ type: "range", key, label, min, max, step, default: def, unit: unit || "", desc, ...extra });
  const SEG = (key, label, options, def, desc, extra) => ({ type: options.length > 3 ? "select" : "segment", key, label, options, default: def, desc, ...extra });
  const TOG = (key, label, def, desc, extra) => ({ type: "toggle", key, label, default: def, desc, on: "1", off: "0", ...extra });
  const COL = (key, label, def, desc, extra) => ({ type: "color", key, label, default: def, desc, ...extra });
  const TXT = (key, label, def, desc) => ({ type: "text", key, label, default: def, desc, struct: true });
  const opt = (id, label, value) => ({ id, label, value });

  const EASE = [
    opt("smooth", "Smooth", "cubic-bezier(.55, .1, .25, 1)"),
    opt("linear", "Linear", "linear"),
    opt("snappy", "Snappy", "cubic-bezier(.8, 0, .2, 1)"),
  ];
  const WEIGHT = [opt("regular", "Regular", "400"), opt("medium", "Medium", "500"), opt("bold", "Bold", "700")];

  window.CATEGORIES = [
    { id: "ai", label: "AI & voice" },
    { id: "forms", label: "Shapes & forms" },
    { id: "loaders", label: "Loaders" },
    { id: "text", label: "Text effects" },
    { id: "buttons", label: "Buttons & hover" },
    { id: "micro", label: "Micro-interactions" },
    { id: "backgrounds", label: "Backgrounds" },
    { id: "reveals", label: "Reveals & transitions" },
  ];

  window.ANIMATIONS = [
    // ═══════════════════════════════ Loaders ═══════════════════════════════
    {
      slug: "orbit",
      name: "Orbit",
      category: "loaders",
      description: "A comet of dots chasing its own tail around a circle, each dot a beat behind the one before.",
      tags: ["spinner", "loading", "circle", "comet", "trail"],
      cls: "am-orbit",
      params: [
        R("count", "Dots", 3, 14, 1, 8, "", "How many dots make up the comet.", { struct: true }),
        R("size", "Size", 24, 160, 2, 56, "px", "Diameter of the orbit."),
        R("dot", "Dot size", 2, 14, 0.5, 6, "px", "Diameter of the lead dot. Trailing dots shrink from here."),
        R("lag", "Trail", 0.02, 0.12, 0.01, 0.05, "s", "Delay between one dot and the next. Longer stretches the tail."),
        SEG("ease", "Easing", EASE, "smooth", "How the comet speeds up and slows down around the loop."),
      ],
      html: (p) => `<div class="am-orbit" role="status" aria-label="Loading" style="--n:${p.count}">
${lines(N(p.count).map((i) => `<span style="--i:${i}"></span>`))}
</div>`,
      css: `.am-orbit {
  position: relative;
  width: var(--size, 56px);
  height: var(--size, 56px);
}
.am-orbit span {
  position: absolute;
  inset: 0;
  animation: am-orbit-spin calc(1.3s * var(--d, 1)) var(--ease, cubic-bezier(.55, .1, .25, 1)) infinite;
  animation-delay: calc(var(--i) * var(--lag, .05s) * var(--d, 1));
  will-change: rotate;
}
.am-orbit span::before {
  content: "";
  position: absolute;
  top: 0;
  left: 50%;
  width: var(--dot, 6px);
  height: var(--dot, 6px);
  margin-left: calc(var(--dot, 6px) / -2);
  border-radius: 50%;
  background: var(--c, #e4e4e7);
  opacity: calc(1 - var(--i) / var(--n) * .85);
  scale: calc(1 - var(--i) / var(--n) * .6);
}
@keyframes am-orbit-spin { to { rotate: 1turn; } }`,
    },
    {
      slug: "pulse-rings",
      name: "Pulse Rings",
      category: "loaders",
      description: "Rings that bloom out from a center point and dissolve, like a sonar ping or a listening state.",
      tags: ["ping", "radar", "listening", "live", "sonar"],
      cls: "am-rings",
      params: [
        R("count", "Rings", 1, 5, 1, 3, "", "How many rings are in flight at once.", { struct: true }),
        R("size", "Size", 24, 200, 2, 80, "px", "Diameter a ring reaches before it fades out."),
        R("stroke", "Stroke", 0.5, 6, 0.5, 1.5, "px", "Ring line width."),
        TOG("fill", "Filled", false, "Tint the inside of each ring."),
        TOG("core", "Center dot", true, "Show a solid dot at the center."),
      ],
      html: (p) => `<div class="am-rings" role="status" aria-label="Loading" style="--n:${p.count}">
${lines(N(p.count).map((i) => `<span style="--i:${i}"></span>`))}
</div>`,
      css: `.am-rings {
  position: relative;
  width: var(--size, 80px);
  height: var(--size, 80px);
}
.am-rings span {
  position: absolute;
  inset: 0;
  border: var(--stroke, 1.5px) solid var(--c, #e4e4e7);
  border-radius: 50%;
  background: color-mix(in srgb, var(--c, #e4e4e7) calc(var(--fill, 0) * 22%), transparent);
  opacity: 0;
  animation: am-rings-pulse calc(2.6s * var(--d, 1)) cubic-bezier(.16, 1, .3, 1) infinite;
  animation-delay: calc(var(--i) / var(--n) * 2.6s * var(--d, 1));
  will-change: scale, opacity;
}
.am-rings::after {
  content: "";
  position: absolute;
  inset: 44%;
  border-radius: 50%;
  background: var(--c, #e4e4e7);
  opacity: var(--core, 1);
  animation: am-rings-core calc(2.6s / var(--n) * var(--d, 1)) ease-in-out infinite;
}
@keyframes am-rings-pulse {
  0% { scale: .12; opacity: 0; }
  8% { opacity: 1; }
  100% { scale: 1; opacity: 0; }
}
@keyframes am-rings-core {
  0%, 100% { scale: 1; }
  12% { scale: .7; }
}`,
    },
    {
      slug: "equalizer",
      name: "Equalizer",
      category: "loaders",
      description: "Bars that rise and fall at their own pace, like an audio meter. Good for voice, music and streaming states.",
      tags: ["audio", "bars", "music", "voice", "streaming"],
      cls: "am-eq",
      params: [
        R("bars", "Bars", 3, 16, 1, 7, "", "How many bars.", { struct: true }),
        R("width", "Bar width", 2, 12, 0.5, 4, "px", "Width of each bar."),
        R("height", "Height", 16, 120, 2, 44, "px", "Height of a bar at its peak."),
        R("gap", "Gap", 1, 12, 0.5, 4, "px", "Space between bars."),
        SEG("anchor", "Anchor", [opt("center", "Center", "50%"), opt("bottom", "Bottom", "100%")], "center", "Where bars grow from."),
        TOG("round", "Rounded", true, "Round the ends of each bar.", { on: "999px", off: "1px" }),
      ],
      html: (p) => `<div class="am-eq" role="status" aria-label="Loading">
${lines(N(p.bars).map((i) => `<i style="--r:${rnd(i)}"></i>`))}
</div>`,
      css: `.am-eq {
  display: flex;
  gap: var(--gap, 4px);
  height: var(--height, 44px);
}
.am-eq i {
  width: var(--width, 4px);
  height: 100%;
  border-radius: var(--round, 999px);
  background: var(--c, #e4e4e7);
  transform-origin: 50% var(--anchor, 50%);
  animation: am-eq-bounce calc((.6s + var(--r) * .7s) * var(--d, 1)) cubic-bezier(.45, 0, .55, 1) infinite alternate;
  animation-delay: calc(var(--r) * -1.3s * var(--d, 1));
  will-change: scale;
}
@keyframes am-eq-bounce {
  from { scale: 1 .16; opacity: .55; }
  to { scale: 1 1; opacity: 1; }
}`,
    },
    {
      slug: "typing-dots",
      name: "Typing Dots",
      category: "loaders",
      description: "The familiar someone-is-typing indicator, in four motion styles.",
      tags: ["typing", "chat", "dots", "waiting", "message"],
      cls: "am-typing",
      params: [
        R("count", "Dots", 2, 6, 1, 3, "", "How many dots.", { struct: true }),
        R("dot", "Dot size", 4, 20, 0.5, 10, "px", "Diameter of each dot."),
        R("gap", "Gap", 2, 20, 1, 6, "px", "Space between dots."),
        R("lift", "Lift", 2, 24, 1, 9, "px", "How high a dot jumps in the Bounce and Wave styles."),
        SEG("style", "Style", [
          opt("bounce", "Bounce", "am-typing-bounce"),
          opt("pulse", "Pulse", "am-typing-pulse"),
          opt("fade", "Fade", "am-typing-fade"),
          opt("wave", "Wave", "am-typing-wave"),
        ], "bounce", "The motion each dot makes.", { var: "--anim" }),
      ],
      html: (p) => `<div class="am-typing" role="status" aria-label="Typing">
${lines(N(p.count).map((i) => `<span style="--i:${i}"></span>`))}
</div>`,
      css: `.am-typing {
  display: flex;
  align-items: center;
  gap: var(--gap, 6px);
  height: calc(var(--dot, 10px) + var(--lift, 9px) * 2);
}
.am-typing span {
  width: var(--dot, 10px);
  height: var(--dot, 10px);
  border-radius: 50%;
  background: var(--c, #e4e4e7);
  animation: var(--anim, am-typing-bounce) calc(1.3s * var(--d, 1)) cubic-bezier(.45, 0, .55, 1) infinite;
  animation-delay: calc(var(--i) * .14s * var(--d, 1));
  will-change: translate, scale, opacity;
}
@keyframes am-typing-bounce {
  0%, 55%, 100% { translate: 0 0; opacity: .4; }
  25% { translate: 0 calc(var(--lift, 9px) * -1); opacity: 1; }
}
@keyframes am-typing-pulse {
  0%, 55%, 100% { scale: .55; opacity: .35; }
  25% { scale: 1.1; opacity: 1; }
}
@keyframes am-typing-fade {
  0%, 55%, 100% { opacity: .18; }
  25% { opacity: 1; }
}
@keyframes am-typing-wave {
  0%, 55%, 100% { translate: 0 0; scale: 1; opacity: .5; }
  20% { translate: 0 calc(var(--lift, 9px) * -1); scale: .86 1.14; opacity: 1; }
  35% { translate: 0 calc(var(--lift, 9px) * .2); scale: 1.08 .92; }
}`,
    },
    {
      slug: "arc",
      name: "Arc",
      category: "loaders",
      description: "A tapered arc sweeping around a faint track. The classic spinner, refined.",
      tags: ["spinner", "ring", "circle", "classic"],
      cls: "am-arc",
      params: [
        R("size", "Size", 16, 160, 2, 48, "px", "Diameter of the spinner."),
        R("thick", "Thickness", 1, 16, 0.5, 3, "px", "Width of the arc and the track."),
        R("arc", "Arc length", 10, 95, 1, 70, "%", "How much of the circle the arc covers."),
        TOG("track", "Track", true, "Show a faint full circle behind the arc.", { on: ".12", off: "0" }),
        SEG("ease", "Easing", EASE.slice(0, 2).concat(opt("swing", "Swing", "cubic-bezier(.6, .2, .4, .8)")), "linear", "How the arc moves through each turn."),
      ],
      html: `<div class="am-arc" role="status" aria-label="Loading"></div>`,
      css: `.am-arc {
  position: relative;
  width: var(--size, 48px);
  aspect-ratio: 1;
}
.am-arc::before,
.am-arc::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - var(--thick, 3px) - .6px), #000 calc(100% - var(--thick, 3px)));
  mask: radial-gradient(farthest-side, transparent calc(100% - var(--thick, 3px) - .6px), #000 calc(100% - var(--thick, 3px)));
}
.am-arc::before {
  background: var(--c, #e4e4e7);
  opacity: var(--track, .12);
}
.am-arc::after {
  background: conic-gradient(from 0deg, transparent calc(100% - var(--arc, 70%)), var(--c, #e4e4e7));
  animation: am-arc-spin calc(.9s * var(--d, 1)) var(--ease, linear) infinite;
  will-change: rotate;
}
@keyframes am-arc-spin { to { rotate: 1turn; } }`,
    },
    {
      slug: "grid-ripple",
      name: "Grid Ripple",
      category: "loaders",
      description: "A grid of tiles that dips and recovers in a wave, from a corner or out from the center.",
      tags: ["grid", "tiles", "processing", "dots", "matrix"],
      cls: "am-grid",
      params: [
        R("n", "Grid", 2, 7, 1, 3, "", "Tiles per side.", { struct: true }),
        R("cell", "Tile size", 3, 24, 0.5, 11, "px", "Width and height of each tile."),
        R("gap", "Gap", 1, 12, 0.5, 4, "px", "Space between tiles."),
        R("radius", "Roundness", 0, 50, 1, 28, "%", "Corner radius, as a share of the tile."),
        SEG("origin", "Origin", [opt("corner", "Corner"), opt("center", "Center")], "corner", "Where the wave starts.", { struct: true }),
      ],
      html: (p) => {
        const m = (p.n - 1) / 2;
        const cells = [];
        for (let r = 0; r < p.n; r++)
          for (let c = 0; c < p.n; c++) {
            const d = p.origin === "center" ? Math.hypot(r - m, c - m) : r + c;
            cells.push(`<i style="--i:${+d.toFixed(2)}"></i>`);
          }
        return `<div class="am-grid" role="status" aria-label="Loading" style="--n:${p.n}">\n${lines(cells)}\n</div>`;
      },
      css: `.am-grid {
  display: grid;
  grid-template-columns: repeat(var(--n), var(--cell, 11px));
  gap: var(--gap, 4px);
}
.am-grid i {
  width: var(--cell, 11px);
  aspect-ratio: 1;
  border-radius: var(--radius, 28%);
  background: var(--c, #e4e4e7);
  animation: am-grid-wave calc(1.5s * var(--d, 1)) cubic-bezier(.45, 0, .55, 1) infinite;
  animation-delay: calc(var(--i) * .11s * var(--d, 1));
  will-change: scale, opacity;
}
@keyframes am-grid-wave {
  0%, 60%, 100% { scale: 1; opacity: 1; }
  30% { scale: .35; opacity: .2; }
}`,
    },
    {
      slug: "progress-bar",
      name: "Progress Bar",
      category: "loaders",
      description: "An indeterminate bar that stretches out and shoots across its track. Good for page loads.",
      tags: ["progress", "bar", "linear", "page load", "indeterminate"],
      cls: "am-bar",
      params: [
        R("width", "Width", 60, 400, 10, 220, "px", "Length of the track."),
        R("height", "Height", 1, 12, 0.5, 3, "px", "Thickness of the bar."),
        TOG("track", "Track", true, "Show the track behind the bar.", { on: "16%", off: "0%" }),
        TOG("dual", "Second bar", true, "Follow the first bar with a shorter, quicker second one."),
      ],
      html: `<div class="am-bar" role="progressbar" aria-label="Loading"><span></span><span></span></div>`,
      css: `.am-bar {
  position: relative;
  width: var(--width, 220px);
  height: var(--height, 3px);
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, var(--c, #e4e4e7) var(--track, 16%), transparent);
}
.am-bar span {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--c, #e4e4e7);
  transform-origin: left;
  animation: am-bar-a calc(2s * var(--d, 1)) cubic-bezier(.65, .05, .36, 1) infinite;
  will-change: transform;
}
.am-bar span + span {
  opacity: var(--dual, 1);
  animation-name: am-bar-b;
  animation-timing-function: cubic-bezier(.16, 1, .3, 1);
  animation-delay: calc(1s * var(--d, 1));
}
@keyframes am-bar-a {
  0% { transform: translateX(0) scaleX(0); }
  40% { transform: translateX(0) scaleX(.5); }
  100% { transform: translateX(100%) scaleX(0); }
}
@keyframes am-bar-b {
  0% { transform: translateX(0) scaleX(0); }
  30% { transform: translateX(20%) scaleX(.3); }
  60%, 100% { transform: translateX(100%) scaleX(0); }
}`,
    },
    {
      slug: "helix",
      name: "Helix",
      category: "loaders",
      description: "Two strands of dots twisting past each other, front dots large and bright, back dots small and dim.",
      tags: ["dna", "wave", "dots", "thinking", "3d"],
      cls: "am-helix",
      params: [
        R("count", "Columns", 4, 20, 1, 10, "", "How many dot pairs.", { struct: true }),
        R("dot", "Dot size", 2, 10, 0.5, 5, "px", "Diameter of a dot at the front."),
        R("height", "Height", 16, 90, 2, 40, "px", "Distance between the two strands at their widest."),
        R("gap", "Gap", 2, 14, 0.5, 6, "px", "Space between columns."),
        R("twist", "Twist", 0.04, 0.24, 0.01, 0.1, "s", "Phase offset between neighboring columns. Higher twists tighter."),
      ],
      html: (p) => `<div class="am-helix" role="status" aria-label="Loading">
${lines(N(p.count).map((i) => `<i style="--i:${i}"></i>`))}
</div>`,
      css: `.am-helix {
  display: flex;
  gap: var(--gap, 6px);
  height: var(--height, 40px);
}
.am-helix i {
  position: relative;
  width: var(--dot, 5px);
}
.am-helix i::before,
.am-helix i::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: var(--dot, 5px);
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--c, #e4e4e7);
  animation: am-helix-a calc(1.8s * var(--d, 1)) cubic-bezier(.45, 0, .55, 1) infinite;
  animation-delay: calc(var(--i) * var(--twist, .1s) * -1 * var(--d, 1));
  will-change: translate, scale, opacity;
}
.am-helix i::after { animation-name: am-helix-b; }
@keyframes am-helix-a {
  0%, 100% { translate: 0 0; scale: .45; opacity: .3; }
  25% { scale: 1; opacity: 1; }
  50% { translate: 0 calc(var(--height, 40px) - var(--dot, 5px)); scale: .45; opacity: .3; }
  75% { scale: .25; opacity: .15; }
}
@keyframes am-helix-b {
  0%, 100% { translate: 0 calc(var(--height, 40px) - var(--dot, 5px)); scale: .45; opacity: .3; }
  25% { scale: .25; opacity: .15; }
  50% { translate: 0 0; scale: .45; opacity: .3; }
  75% { scale: 1; opacity: 1; }
}`,
    },
    {
      slug: "flip",
      name: "Flip",
      category: "loaders",
      description: "A tile that tumbles over on one axis, then the other, in 3D perspective.",
      tags: ["3d", "square", "flip", "processing", "tile"],
      cls: "am-flip",
      params: [
        R("size", "Size", 12, 100, 1, 34, "px", "Width and height of the tile."),
        R("radius", "Roundness", 0, 50, 1, 20, "%", "Corner radius, as a share of the tile."),
        R("depth", "Perspective", 60, 400, 10, 140, "px", "Lower values exaggerate the 3D effect."),
        TOG("outline", "Outline", false, "Draw the tile as an outline instead of a solid fill.", { on: "0%", off: "100%" }),
      ],
      html: `<div class="am-flip" role="status" aria-label="Loading"></div>`,
      css: `.am-flip {
  width: var(--size, 34px);
  aspect-ratio: 1;
  border: 2px solid var(--c, #e4e4e7);
  border-radius: var(--radius, 20%);
  background: color-mix(in srgb, var(--c, #e4e4e7) var(--outline, 100%), transparent);
  animation: am-flip-turn calc(1.8s * var(--d, 1)) cubic-bezier(.7, 0, .3, 1) infinite;
  will-change: transform;
}
@keyframes am-flip-turn {
  0% { transform: perspective(var(--depth, 140px)) rotateX(0) rotateY(0); }
  50% { transform: perspective(var(--depth, 140px)) rotateX(-180deg) rotateY(0); }
  100% { transform: perspective(var(--depth, 140px)) rotateX(-180deg) rotateY(-180deg); }
}`,
    },
    {
      slug: "blob",
      name: "Blob",
      category: "loaders",
      description: "A soft, glossy shape that slowly morphs and turns. Good for an idle AI, voice or thinking state.",
      tags: ["organic", "blob", "ai", "idle", "thinking", "orb"],
      cls: "am-blob",
      params: [
        R("size", "Size", 24, 180, 2, 68, "px", "Width and height of the blob."),
        R("wobble", "Wobble", 0.3, 1, 0.05, 1, "", "How far the shape strays from a circle."),
        TOG("sheen", "Sheen", true, "Add a soft highlight for depth."),
        TOG("glow", "Glow", false, "Add a soft glow around the shape."),
      ],
      html: `<div class="am-blob" role="status" aria-label="Thinking"></div>`,
      css: `.am-blob {
  width: var(--size, 68px);
  aspect-ratio: 1;
  background: radial-gradient(circle at 32% 28%,
    color-mix(in srgb, var(--c, #e4e4e7) calc(100% - var(--sheen, 1) * 45%), #fff),
    var(--c, #e4e4e7) 65%);
  filter: drop-shadow(0 0 calc(var(--glow, 0) * var(--size, 68px) / 5) color-mix(in srgb, var(--c, #e4e4e7) 55%, transparent));
  border-radius: 50%;
  animation:
    am-blob-morph calc(5s * var(--d, 1)) ease-in-out infinite,
    am-blob-spin calc(11s * var(--d, 1)) linear infinite;
  will-change: border-radius, rotate;
}
@keyframes am-blob-morph {
  0%, 100% {
    border-radius:
      calc(50% - 8% * var(--wobble, 1)) calc(50% + 8% * var(--wobble, 1)) calc(50% + 20% * var(--wobble, 1)) calc(50% - 20% * var(--wobble, 1)) /
      calc(50% - 5% * var(--wobble, 1)) calc(50% - 5% * var(--wobble, 1)) calc(50% + 5% * var(--wobble, 1)) calc(50% + 5% * var(--wobble, 1));
  }
  33% {
    border-radius:
      calc(50% + 20% * var(--wobble, 1)) calc(50% - 20% * var(--wobble, 1)) calc(50% - 4% * var(--wobble, 1)) calc(50% + 4% * var(--wobble, 1)) /
      calc(50% - 20% * var(--wobble, 1)) calc(50% - 21% * var(--wobble, 1)) calc(50% + 21% * var(--wobble, 1)) calc(50% + 20% * var(--wobble, 1));
  }
  66% {
    border-radius:
      calc(50% - 22% * var(--wobble, 1)) calc(50% + 22% * var(--wobble, 1)) calc(50% - 18% * var(--wobble, 1)) calc(50% + 18% * var(--wobble, 1)) /
      calc(50% + 8% * var(--wobble, 1)) calc(50% - 12% * var(--wobble, 1)) calc(50% + 12% * var(--wobble, 1)) calc(50% - 8% * var(--wobble, 1));
  }
}
@keyframes am-blob-spin { to { rotate: 1turn; } }`,
    },
    {
      slug: "skeleton",
      name: "Skeleton",
      category: "loaders",
      description: "A content placeholder with a soft light sweeping across it while the real content loads.",
      tags: ["skeleton", "placeholder", "shimmer", "content loading", "card"],
      cls: "am-skel",
      params: [
        R("width", "Width", 120, 380, 10, 240, "px", "Width of the placeholder."),
        R("lines", "Lines", 1, 5, 1, 3, "", "How many lines of text to suggest.", { struct: true }),
        TOG("avatar", "Avatar", true, "Show a round avatar placeholder.", { struct: true }),
        R("radius", "Roundness", 0, 12, 1, 5, "px", "Corner radius of each line."),
      ],
      html: (p) => `<div class="am-skel" aria-busy="true" aria-label="Loading content">
${p.avatar ? `  <span class="am-skel-avatar"></span>\n` : ""}  <span class="am-skel-lines">
${lines(N(p.lines).map((i) => `<span style="--w:${[100, 82, 58, 90, 70][i]}%"></span>`), "    ")}
  </span>
</div>`,
      css: `.am-skel {
  display: flex;
  align-items: center;
  gap: 14px;
  width: var(--width, 240px);
}
.am-skel-avatar,
.am-skel-lines span {
  position: relative;
  overflow: hidden;
  background: color-mix(in srgb, var(--c, #e4e4e7) 13%, transparent);
}
.am-skel-avatar::after,
.am-skel-lines span::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--c, #e4e4e7) 22%, transparent), transparent);
  translate: -100% 0;
  animation: am-skel-sheen calc(1.7s * var(--d, 1)) cubic-bezier(.4, 0, .2, 1) infinite;
}
.am-skel-avatar {
  flex: none;
  width: 42px;
  height: 42px;
  border-radius: 50%;
}
.am-skel-lines {
  flex: 1;
  display: grid;
  gap: 9px;
}
.am-skel-lines span {
  width: var(--w);
  height: 9px;
  border-radius: var(--radius, 5px);
}
@keyframes am-skel-sheen { to { translate: 100% 0; } }`,
    },
    {
      slug: "clock",
      name: "Clock",
      category: "loaders",
      description: "A small clock face whose hands sweep or tick. Use it for scheduled or pending states.",
      tags: ["time", "waiting", "pending", "await", "schedule"],
      cls: "am-clock",
      params: [
        R("size", "Size", 20, 120, 2, 48, "px", "Diameter of the clock."),
        R("stroke", "Stroke", 1, 6, 0.5, 2.5, "px", "Line width of the face and hands."),
        SEG("motion", "Motion", [opt("sweep", "Sweep", "linear"), opt("tick", "Tick", "steps(12)")], "sweep", "Smooth sweep or a step every hour."),
        TOG("ticks", "Hour marks", false, "Draw twelve marks around the face.", { struct: true }),
      ],
      html: (p) => `<div class="am-clock" role="status" aria-label="Waiting">
${p.ticks ? lines(N(12).map((i) => `<b style="--i:${i}"></b>`)) + "\n" : ""}  <i></i>
  <i></i>
</div>`,
      css: `.am-clock {
  position: relative;
  width: var(--size, 48px);
  aspect-ratio: 1;
  border: var(--stroke, 2.5px) solid var(--c, #e4e4e7);
  border-radius: 50%;
}
.am-clock i {
  position: absolute;
  left: 50%;
  bottom: 50%;
  width: var(--stroke, 2.5px);
  margin-left: calc(var(--stroke, 2.5px) / -2);
  border-radius: 99px;
  background: var(--c, #e4e4e7);
  transform-origin: 50% 100%;
  animation: am-clock-turn calc(2s * var(--d, 1)) var(--motion, linear) infinite;
}
.am-clock i:first-of-type { height: 34%; }
.am-clock i:last-of-type { height: 24%; animation-duration: calc(24s * var(--d, 1)); }
.am-clock b {
  position: absolute;
  inset: 8%;
  rotate: calc(var(--i) * 30deg);
}
.am-clock b::before {
  content: "";
  position: absolute;
  top: 0;
  left: 50%;
  width: 1px;
  height: 8%;
  background: var(--c, #e4e4e7);
  opacity: .5;
}
@keyframes am-clock-turn { to { rotate: 1turn; } }`,
    },

    // ═══════════════════════════════ Text effects ═══════════════════════════════
    {
      slug: "shimmer-text",
      name: "Shimmer Text",
      category: "text",
      description: "A band of light gliding across dimmed text. The go-to look for an AI that is thinking.",
      tags: ["ai", "thinking", "status", "gradient", "loading text"],
      cls: "am-shimmer",
      params: [
        TXT("text", "Text", "Thinking…", "The words that shimmer."),
        R("size", "Font size", 12, 72, 1, 24, "px", "Font size."),
        SEG("weight", "Weight", WEIGHT, "medium", "Font weight."),
        R("spread", "Band width", 4, 40, 1, 14, "%", "Width of the light band."),
        R("dim", "Dim text", 10, 70, 1, 35, "%", "Brightness of the text outside the band."),
      ],
      html: (p) => `<span class="am-shimmer">${esc(p.text)}</span>`,
      css: `.am-shimmer {
  font: var(--weight, 500) var(--size, 24px)/1.2 var(--font, system-ui, sans-serif);
  letter-spacing: -.01em;
  color: transparent;
  background: linear-gradient(90deg,
    color-mix(in srgb, var(--c, #e4e4e7) var(--dim, 35%), transparent) calc(50% - var(--spread, 14%)),
    var(--c, #e4e4e7) 50%,
    color-mix(in srgb, var(--c, #e4e4e7) var(--dim, 35%), transparent) calc(50% + var(--spread, 14%)));
  background-size: 300% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  animation: am-shimmer-sweep calc(2.2s * var(--d, 1)) cubic-bezier(.4, 0, .6, 1) infinite;
}
@keyframes am-shimmer-sweep {
  from { background-position: 100% 0; }
  to { background-position: 0 0; }
}`,
    },
    {
      slug: "wave-letters",
      name: "Wave Letters",
      category: "text",
      description: "Letters that rise one after another in a smooth ripple.",
      tags: ["letters", "bounce", "playful", "headline", "loading text"],
      cls: "am-wavetext",
      params: [
        TXT("text", "Text", "Loading", "The word that waves."),
        R("size", "Font size", 12, 72, 1, 30, "px", "Font size."),
        SEG("weight", "Weight", WEIGHT, "bold", "Font weight."),
        R("lift", "Lift", 2, 24, 1, 8, "px", "How high each letter rises."),
        R("stagger", "Stagger", 0.02, 0.16, 0.01, 0.06, "s", "Delay between one letter and the next."),
      ],
      html: (p) => `<span class="am-wavetext" aria-label="${esc(p.text)}">
${lines([...p.text].map((ch, i) => `<span style="--i:${i}" aria-hidden="true">${ch === " " ? "&nbsp;" : esc(ch)}</span>`))}
</span>`,
      css: `.am-wavetext {
  display: inline-flex;
  font: var(--weight, 700) var(--size, 30px)/1 var(--font, system-ui, sans-serif);
  letter-spacing: -.01em;
  color: var(--c, #e4e4e7);
}
.am-wavetext span {
  display: inline-block;
  animation: am-wavetext-up calc(1.6s * var(--d, 1)) cubic-bezier(.45, 0, .55, 1) infinite;
  animation-delay: calc(var(--i) * var(--stagger, .06s) * var(--d, 1));
  will-change: translate, opacity;
}
@keyframes am-wavetext-up {
  0%, 45%, 100% { translate: 0 0; opacity: .45; }
  20% { translate: 0 calc(var(--lift, 8px) * -1); opacity: 1; }
}`,
    },
    {
      slug: "typewriter",
      name: "Typewriter",
      category: "text",
      description: "Text typed out one character at a time behind a blinking caret, then erased.",
      tags: ["typing", "caret", "terminal", "hero", "cursor"],
      cls: "am-type",
      params: [
        TXT("text", "Text", "Hello, world.", "The text to type."),
        R("size", "Font size", 12, 56, 1, 22, "px", "Font size."),
        SEG("caret", "Caret", [opt("bar", "Bar", "2px"), opt("block", "Block", ".6em"), opt("none", "None", "0px")], "bar", "Shape of the cursor."),
      ],
      html: (p) => `<span class="am-type" style="--n:${[...p.text].length}"><span>${esc(p.text)}</span></span>`,
      css: `.am-type {
  display: inline-flex;
  align-items: center;
  font: 500 var(--size, 22px)/1.3 var(--font, ui-monospace, monospace); font-variant-numeric: tabular-nums;
  color: var(--c, #e4e4e7);
}
.am-type span {
  width: 0;
  overflow: hidden;
  white-space: nowrap;
  animation: am-type-write calc(4s * var(--d, 1)) steps(var(--n)) infinite;
}
.am-type::after {
  content: "";
  width: var(--caret, 2px);
  height: 1.1em;
  margin-left: 2px;
  background: var(--c, #e4e4e7);
  animation: am-type-caret calc(.9s * var(--d, 1)) step-end infinite;
}
@keyframes am-type-write {
  0% { width: 0; }
  45%, 80% { width: calc(var(--n) * 1ch); }
  100% { width: 0; }
}
@keyframes am-type-caret { 50% { opacity: 0; } }`,
    },
    {
      slug: "glitch-text",
      name: "Glitch Text",
      category: "text",
      description: "Text that briefly splits into offset slices of color, like a corrupted signal.",
      tags: ["glitch", "cyber", "error", "hero", "rgb split"],
      cls: "am-glitch",
      params: [
        TXT("text", "Text", "GLITCH", "The glitching text."),
        R("size", "Font size", 14, 96, 1, 40, "px", "Font size."),
        R("amount", "Intensity", 1, 12, 0.5, 3, "px", "How far the slices jump."),
        COL("a", "Split A", "#ff3d5a", "Color of the first offset layer."),
        COL("b", "Split B", "#22d3ee", "Color of the second offset layer."),
      ],
      html: (p) => `<span class="am-glitch" data-text="${esc(p.text)}">${esc(p.text)}</span>`,
      css: `.am-glitch {
  position: relative;
  display: inline-block;
  font: 800 var(--size, 40px)/1 var(--font, system-ui, sans-serif);
  letter-spacing: .02em;
  color: var(--c, #e4e4e7);
}
.am-glitch::before,
.am-glitch::after {
  content: attr(data-text);
  position: absolute;
  inset: 0;
  clip-path: inset(100% 0 0 0);
}
.am-glitch::before {
  color: var(--a, #ff3d5a);
  animation: am-glitch-a calc(2.6s * var(--d, 1)) steps(1) infinite;
}
.am-glitch::after {
  color: var(--b, #22d3ee);
  animation: am-glitch-b calc(2.6s * var(--d, 1)) steps(1) infinite;
}
@keyframes am-glitch-a {
  0%, 17%, 25%, 62%, 70%, 100% { clip-path: inset(100% 0 0 0); translate: 0 0; }
  18% { clip-path: inset(12% 0 58% 0); translate: calc(var(--amount, 3px) * -1) -1px; }
  21% { clip-path: inset(56% 0 18% 0); translate: var(--amount, 3px) 1px; }
  63% { clip-path: inset(32% 0 44% 0); translate: calc(var(--amount, 3px) * -.7) 0; }
}
@keyframes am-glitch-b {
  0%, 17%, 25%, 62%, 70%, 100% { clip-path: inset(100% 0 0 0); translate: 0 0; }
  19% { clip-path: inset(66% 0 6% 0); translate: var(--amount, 3px) 1px; }
  23% { clip-path: inset(6% 0 76% 0); translate: calc(var(--amount, 3px) * -1) -1px; }
  66% { clip-path: inset(40% 0 30% 0); translate: calc(var(--amount, 3px) * .7) 0; }
}`,
    },
    {
      slug: "gradient-flow",
      name: "Gradient Flow",
      category: "text",
      description: "A gradient that flows continuously through the letters.",
      tags: ["gradient", "rainbow", "headline", "colorful", "hero"],
      cls: "am-flow",
      params: [
        TXT("text", "Text", "Gradient flow", "The text."),
        R("size", "Font size", 14, 96, 1, 36, "px", "Font size."),
        SEG("palette", "Palette", [
          opt("mono", "Mono", "var(--c, #e4e4e7), #71717a, var(--c, #e4e4e7)"),
          opt("aurora", "Aurora", "#f472b6, #a78bfa, #38bdf8, #34d399, #f472b6"),
          opt("sunset", "Sunset", "#f97316, #ec4899, #8b5cf6, #f97316"),
          opt("ocean", "Ocean", "#0ea5e9, #22d3ee, #6366f1, #0ea5e9"),
        ], "aurora", "Colors of the gradient.", { var: "--g" }),
        SEG("weight", "Weight", WEIGHT, "bold", "Font weight."),
      ],
      html: (p) => `<span class="am-flow">${esc(p.text)}</span>`,
      css: `.am-flow {
  font: var(--weight, 700) var(--size, 36px)/1.1 var(--font, system-ui, sans-serif);
  letter-spacing: -.02em;
  color: transparent;
  background: linear-gradient(90deg, var(--g, #f472b6, #a78bfa, #38bdf8, #34d399, #f472b6));
  background-size: 300% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  animation: am-flow-move calc(6s * var(--d, 1)) linear infinite;
}
@keyframes am-flow-move { to { background-position: 300% 0; } }`,
    },
    {
      slug: "blur-in",
      name: "Blur In",
      category: "text",
      description: "Words sharpen into focus one after another as they rise into place.",
      tags: ["reveal", "focus", "headline", "entrance", "words"],
      cls: "am-blurin",
      params: [
        TXT("text", "Text", "Design in motion.", "The sentence. Each word animates in on its own."),
        R("size", "Font size", 14, 72, 1, 30, "px", "Font size."),
        R("blur", "Blur", 2, 24, 1, 10, "px", "How blurred a word starts."),
        R("rise", "Rise", 0, 30, 1, 10, "px", "How far a word travels up."),
        R("stagger", "Stagger", 0.04, 0.4, 0.01, 0.12, "s", "Delay between words."),
      ],
      html: (p) => `<span class="am-blurin">
${lines(p.text.split(/\s+/).filter(Boolean).map((w, i) => `<span style="--i:${i}">${esc(w)}</span>`))}
</span>`,
      css: `.am-blurin {
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0 .28em;
  font: 600 var(--size, 30px)/1.2 var(--font, system-ui, sans-serif);
  letter-spacing: -.02em;
  color: var(--c, #e4e4e7);
}
.am-blurin span {
  animation: am-blurin-in calc(3.4s * var(--d, 1)) cubic-bezier(.2, .7, .2, 1) infinite both;
  animation-delay: calc(var(--i) * var(--stagger, .12s) * var(--d, 1));
  will-change: filter, translate, opacity;
}
@keyframes am-blurin-in {
  0% { opacity: 0; filter: blur(var(--blur, 10px)); translate: 0 var(--rise, 10px); }
  22%, 82% { opacity: 1; filter: blur(0); translate: 0 0; }
  100% { opacity: 0; filter: blur(var(--blur, 10px)); translate: 0 0; }
}`,
    },
    {
      slug: "scramble-text",
      name: "Scramble Text",
      category: "text",
      description: "Random characters that settle, left to right, into the real word. Uses a few lines of JavaScript.",
      tags: ["decode", "hacker", "random", "javascript", "decrypt"],
      cls: "am-scramble",
      params: [
        TXT("text", "Text", "DECRYPTED", "The word that resolves."),
        R("size", "Font size", 12, 64, 1, 26, "px", "Font size."),
        SEG("chars", "Characters", [opt("letters", "Letters", "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"), opt("binary", "Binary", "01"), opt("symbols", "Symbols", "#%&*+=/\\<>?!$@")], "letters", "Characters used while scrambling.", { struct: true }),
      ],
      html: (p) => {
        const set = { letters: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", binary: "01", symbols: "#%&*+=/<>?!$@" }[p.chars];
        return `<span class="am-scramble" data-text="${esc(p.text)}" data-chars="${esc(set)}">${esc(p.text)}</span>`;
      },
      css: `.am-scramble {
  font: 600 var(--size, 26px)/1 var(--font, ui-monospace, monospace); font-variant-numeric: tabular-nums;
  letter-spacing: .08em;
  color: var(--c, #e4e4e7);
}`,
      js: `const target = root.dataset.text;
const glyphs = root.dataset.chars;
let frame = 0;
let timer;
const tick = () => {
  const done = Math.floor(frame / 3);
  root.textContent = [...target]
    .map((ch, i) => (i < done || ch === " " ? ch : glyphs[Math.floor(Math.random() * glyphs.length)]))
    .join("");
  frame = done > target.length + 18 ? 0 : frame + 1;
  const speed = parseFloat(getComputedStyle(root).getPropertyValue("--d")) || 1;
  timer = setTimeout(tick, 45 * speed);
};
tick();
return () => clearTimeout(timer);`,
    },

    // ═══════════════════════════════ Buttons & hover ═══════════════════════════════
    {
      slug: "shine-button",
      name: "Shine Button",
      category: "buttons",
      description: "A button with a glossy streak of light passing across it every few seconds.",
      tags: ["button", "shine", "cta", "sweep", "glossy"],
      cls: "am-shine",
      params: [
        TXT("label", "Label", "Get started", "Button text."),
        SEG("scale", "Size", [opt("sm", "Small", ".85"), opt("md", "Medium", "1"), opt("lg", "Large", "1.2")], "md", "Overall button size."),
        R("radius", "Roundness", 0, 30, 1, 10, "px", "Corner radius."),
        R("band", "Shine width", 10, 50, 1, 24, "%", "Width of the light streak."),
      ],
      html: (p) => `<button class="am-shine">${esc(p.label)}</button>`,
      css: `.am-shine {
  position: relative;
  overflow: hidden;
  padding: calc(12px * var(--scale, 1)) calc(24px * var(--scale, 1));
  border: 0;
  border-radius: var(--radius, 10px);
  font: 600 calc(15px * var(--scale, 1))/1 var(--font, system-ui, sans-serif);
  color: var(--on-c, #111);
  background: var(--c, #e4e4e7);
  cursor: pointer;
  transition: scale .2s cubic-bezier(.3, 1.4, .5, 1);
}
.am-shine:hover { scale: 1.03; }
.am-shine:active { scale: .97; }
.am-shine::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg,
    transparent calc(50% - var(--band, 24%) / 2),
    rgb(255 255 255 / .65) 50%,
    transparent calc(50% + var(--band, 24%) / 2));
  translate: -100% 0;
  animation: am-shine-sweep calc(3s * var(--d, 1)) cubic-bezier(.4, 0, .2, 1) infinite;
}
@keyframes am-shine-sweep {
  0%, 55% { translate: -100% 0; }
  100% { translate: 100% 0; }
}`,
    },
    {
      slug: "spinning-border",
      name: "Spinning Border",
      category: "buttons",
      description: "A beam of light chasing around a button's edge, with an optional glow. Good for AI or premium actions.",
      tags: ["border", "glow", "conic", "cta", "ai"],
      cls: "am-spinborder",
      params: [
        TXT("label", "Label", "Ask anything", "Button text."),
        R("radius", "Roundness", 0, 30, 1, 12, "px", "Corner radius."),
        R("border", "Border", 1, 4, 0.5, 1.5, "px", "Thickness of the moving border."),
        R("beam", "Beam length", 10, 50, 1, 22, "%", "How much of the edge the light covers."),
        TOG("glow", "Glow", true, "Bleed a soft glow outside the edge.", { on: ".7", off: "0" }),
      ],
      html: (p) => `<button class="am-spinborder">
  <span class="am-spinborder-glow" aria-hidden="true"></span>
  <span class="am-spinborder-ring" aria-hidden="true"></span>
  <span class="am-spinborder-label">${esc(p.label)}</span>
</button>`,
      css: `.am-spinborder {
  position: relative;
  isolation: isolate;
  padding: var(--border, 1.5px);
  border: 0;
  border-radius: var(--radius, 12px);
  background: none;
  cursor: pointer;
}
.am-spinborder-ring,
.am-spinborder-glow {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  border-radius: inherit;
  background: color-mix(in srgb, var(--c, #e4e4e7) 16%, transparent);
}
.am-spinborder-glow {
  filter: blur(10px);
  opacity: var(--glow, .7);
  background: none;
}
.am-spinborder-ring::before,
.am-spinborder-glow::before {
  content: "";
  position: absolute;
  left: 50%;
  top: 50%;
  width: 300%;
  aspect-ratio: 1;
  translate: -50% -50%;
  background: conic-gradient(transparent 0 calc(100% - var(--beam, 22%)), var(--c, #e4e4e7));
  animation: am-spinborder-rot calc(3s * var(--d, 1)) linear infinite;
}
.am-spinborder-label {
  display: block;
  padding: 12px 22px;
  border-radius: calc(var(--radius, 12px) - var(--border, 1.5px));
  font: 600 15px/1 var(--font, system-ui, sans-serif);
  color: var(--c, #e4e4e7);
  background: color-mix(in srgb, var(--c, #e4e4e7) 6%, var(--on-c, #111));
}
@keyframes am-spinborder-rot { to { rotate: 1turn; } }`,
    },
    {
      slug: "squish-button",
      name: "Squish Button",
      category: "buttons",
      description: "A chunky, tactile button that lifts on hover and squashes down into its shadow when pressed.",
      tags: ["press", "click", "tactile", "button", "3d"],
      cls: "am-squish",
      params: [
        TXT("label", "Label", "Press me", "Button text."),
        R("depth", "Depth", 2, 12, 1, 6, "px", "Height of the button's base."),
        SEG("radius", "Shape", [opt("pill", "Pill", "999px"), opt("rounded", "Rounded", "12px"), opt("square", "Square", "4px")], "pill", "Corner style."),
      ],
      html: (p) => `<button class="am-squish">${esc(p.label)}</button>`,
      css: `.am-squish {
  --edge: color-mix(in srgb, var(--c, #e4e4e7) 45%, #000);
  padding: 14px 26px;
  border: 0;
  border-radius: var(--radius, 999px);
  font: 700 15px/1 var(--font, system-ui, sans-serif);
  color: var(--on-c, #111);
  background: var(--c, #e4e4e7);
  box-shadow: 0 var(--depth, 6px) 0 var(--edge);
  cursor: pointer;
  transition:
    translate calc(.18s * var(--d, 1)) cubic-bezier(.3, 1.5, .5, 1),
    scale calc(.18s * var(--d, 1)) cubic-bezier(.3, 1.5, .5, 1),
    box-shadow calc(.18s * var(--d, 1)) cubic-bezier(.3, 1.5, .5, 1);
}
.am-squish:hover {
  translate: 0 -2px;
  box-shadow: 0 calc(var(--depth, 6px) + 2px) 0 var(--edge);
}
.am-squish:active {
  translate: 0 calc(var(--depth, 6px) - 1px);
  scale: 1.02 .95;
  box-shadow: 0 1px 0 var(--edge);
  transition-duration: calc(.06s * var(--d, 1));
}`,
    },
    {
      slug: "underline-grow",
      name: "Underline Grow",
      category: "buttons",
      description: "A link underline that draws itself in on hover and slips out the other side when you leave.",
      tags: ["link", "hover", "underline", "nav", "menu"],
      cls: "am-underline",
      params: [
        TXT("text", "Text", "Hover this link", "Link text."),
        R("size", "Font size", 12, 40, 1, 18, "px", "Font size."),
        R("thickness", "Thickness", 1, 6, 0.5, 2, "px", "Underline thickness."),
        R("offset", "Offset", -2, 12, 1, 2, "px", "Gap between the text and the line."),
        SEG("dir", "Direction", [
          opt("slide", "Slide", { "--from": "left", "--to": "right" }),
          opt("left", "Left", { "--from": "left", "--to": "left" }),
          opt("center", "Center", { "--from": "center", "--to": "center" }),
        ], "slide", "Where the line grows from, and where it leaves to."),
      ],
      html: (p) => `<a class="am-underline" href="#">${esc(p.text)}</a>`,
      css: `.am-underline {
  position: relative;
  font: 600 var(--size, 18px)/1.4 var(--font, system-ui, sans-serif);
  color: var(--c, #e4e4e7);
  text-decoration: none;
}
.am-underline::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(var(--offset, 2px) * -1);
  height: var(--thickness, 2px);
  border-radius: 99px;
  background: currentColor;
  scale: 0 1;
  transform-origin: var(--to, right);
  transition: scale calc(.45s * var(--d, 1)) cubic-bezier(.65, 0, .25, 1);
}
.am-underline:hover::after,
.am-underline:focus-visible::after {
  scale: 1 1;
  transform-origin: var(--from, left);
}`,
    },
    {
      slug: "ripple-button",
      name: "Ripple Button",
      category: "buttons",
      description: "A ripple that spreads from exactly where you click. Uses a few lines of JavaScript.",
      tags: ["ripple", "click", "material", "javascript", "feedback"],
      cls: "am-ripple",
      params: [
        TXT("label", "Label", "Click me", "Button text."),
        R("radius", "Roundness", 0, 30, 1, 10, "px", "Corner radius."),
        R("strength", "Ripple strength", 0.1, 0.7, 0.05, 0.3, "", "Opacity of the ripple when it starts."),
        SEG("look", "Style", [
          opt("outline", "Outline", { "--bg": "transparent", "--fg": "var(--c, #e4e4e7)", "--wave": "var(--c, #e4e4e7)" }),
          opt("solid", "Solid", { "--bg": "var(--c, #e4e4e7)", "--fg": "var(--on-c, #111)", "--wave": "var(--on-c, #111)" }),
        ], "outline", "Outlined or filled button."),
      ],
      html: (p) => `<button class="am-ripple">${esc(p.label)}</button>`,
      css: `.am-ripple {
  position: relative;
  overflow: hidden;
  padding: 14px 28px;
  border: 1px solid color-mix(in srgb, var(--c, #e4e4e7) 40%, transparent);
  border-radius: var(--radius, 10px);
  font: 600 15px/1 var(--font, system-ui, sans-serif);
  color: var(--fg, var(--c, #e4e4e7));
  background: var(--bg, transparent);
  cursor: pointer;
}
.am-ripple-wave {
  position: absolute;
  width: 12px;
  height: 12px;
  margin: -6px 0 0 -6px;
  border-radius: 50%;
  background: var(--wave, var(--c, #e4e4e7));
  pointer-events: none;
  animation: am-ripple-out calc(.7s * var(--d, 1)) cubic-bezier(.16, 1, .3, 1) forwards;
}
@keyframes am-ripple-out {
  from { scale: 0; opacity: var(--strength, .3); }
  to { scale: 32; opacity: 0; }
}`,
      js: `const onDown = (e) => {
  const rect = root.getBoundingClientRect();
  const wave = document.createElement("span");
  wave.className = "am-ripple-wave";
  wave.style.left = e.clientX - rect.left + "px";
  wave.style.top = e.clientY - rect.top + "px";
  root.appendChild(wave);
  wave.addEventListener("animationend", () => wave.remove());
};
root.addEventListener("pointerdown", onDown);
return () => root.removeEventListener("pointerdown", onDown);`,
    },
    {
      slug: "arrow-nudge",
      name: "Arrow Nudge",
      category: "buttons",
      description: "A pill button whose arrow springs forward on hover, inviting the next step.",
      tags: ["arrow", "cta", "hover", "next", "continue"],
      cls: "am-nudge",
      params: [
        TXT("label", "Label", "Continue", "Button text."),
        R("distance", "Distance", 2, 14, 1, 5, "px", "How far the arrow moves."),
        SEG("icon", "Arrow", [opt("arrow", "→"), opt("diag", "↗"), opt("chev", "›")], "arrow", "Arrow glyph.", { struct: true }),
        TOG("idle", "Idle hint", false, "Nudge the arrow on its own every few seconds, without hover.", { on: "am-nudge-hint", off: "none", var: "--hint" }),
      ],
      html: (p) => `<button class="am-nudge">${esc(p.label)} <span aria-hidden="true">${{ arrow: "→", diag: "↗", chev: "›" }[p.icon]}</span></button>`,
      css: `.am-nudge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border: 1px solid color-mix(in srgb, var(--c, #e4e4e7) 28%, transparent);
  border-radius: 999px;
  font: 600 15px/1 var(--font, system-ui, sans-serif);
  color: var(--c, #e4e4e7);
  background: transparent;
  cursor: pointer;
  transition: border-color calc(.2s * var(--d, 1));
}
.am-nudge span {
  display: inline-block;
  transition: translate calc(.35s * var(--d, 1)) cubic-bezier(.3, 1.8, .5, 1);
  animation: var(--hint, none) calc(2.4s * var(--d, 1)) cubic-bezier(.3, 1.8, .5, 1) infinite;
}
.am-nudge:hover { border-color: var(--c, #e4e4e7); }
.am-nudge:hover span { translate: var(--distance, 5px) 0; animation: none; }
@keyframes am-nudge-hint {
  0%, 60%, 100% { translate: 0 0; }
  70% { translate: var(--distance, 5px) 0; }
  80% { translate: 0 0; }
}`,
    },

    // ═══════════════════════════════ Micro-interactions ═══════════════════════════════
    {
      slug: "checkmark",
      name: "Checkmark",
      category: "micro",
      description: "A circle that draws itself closed, then a tick that strokes in. A satisfying 'done'.",
      tags: ["success", "done", "complete", "svg", "check"],
      cls: "am-check",
      params: [
        R("size", "Size", 20, 140, 2, 60, "px", "Width and height."),
        R("stroke", "Stroke", 1, 6, 0.5, 2.5, "", "Line width, in SVG units."),
        TOG("circle", "Circle", true, "Draw the surrounding circle."),
        TOG("fill", "Fill", false, "Fill the circle once it closes.", { on: ".14", off: "0" }),
      ],
      html: `<svg class="am-check" viewBox="0 0 52 52" role="img" aria-label="Done">
  <circle cx="26" cy="26" r="24" pathLength="1"/>
  <path d="M15 27.5l7 7 15-16" pathLength="1"/>
</svg>`,
      css: `.am-check {
  width: var(--size, 60px);
  height: var(--size, 60px);
  fill: none;
  stroke: var(--c, #e4e4e7);
  stroke-width: var(--stroke, 2.5);
  stroke-linecap: round;
  stroke-linejoin: round;
}
.am-check circle {
  stroke-dasharray: 1;
  opacity: var(--circle, 1);
  fill: color-mix(in srgb, var(--c, #e4e4e7) calc(var(--fill, 0) * 100%), transparent);
  rotate: -90deg;
  transform-origin: center;
  animation: am-check-circle calc(2.6s * var(--d, 1)) cubic-bezier(.65, 0, .35, 1) infinite;
}
.am-check path {
  stroke-dasharray: 1;
  stroke-width: calc(var(--stroke, 2.5) * 1.3);
  animation: am-check-tick calc(2.6s * var(--d, 1)) cubic-bezier(.65, 0, .35, 1) infinite;
}
@keyframes am-check-circle {
  0% { stroke-dashoffset: 1; }
  30%, 84% { stroke-dashoffset: 0; opacity: var(--circle, 1); }
  100% { stroke-dashoffset: 0; opacity: 0; }
}
@keyframes am-check-tick {
  0%, 26% { stroke-dashoffset: 1; }
  46%, 84% { stroke-dashoffset: 0; opacity: 1; scale: 1; }
  100% { stroke-dashoffset: 0; opacity: 0; }
}`,
    },
    {
      slug: "heart-pop",
      name: "Heart Pop",
      category: "micro",
      description: "A like button. Tap it and the heart fills, overshoots and bursts a ring outward.",
      tags: ["like", "favorite", "heart", "toggle", "social"],
      cls: "am-heart",
      params: [
        R("size", "Size", 18, 80, 1, 38, "px", "Width and height of the heart."),
        COL("fill", "Fill color", "#f43f5e", "Color once liked."),
        TOG("burst", "Burst", true, "Send out a ring and sparks on like."),
        TOG("liked", "Start liked", false, "Render the heart already liked.", { struct: true }),
      ],
      html: (p) => `<label class="am-heart">
  <input type="checkbox" aria-label="Like"${p.liked ? " checked" : ""}>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.1 5.3 3 1.7-1.9 3.2-3 5.3-3 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>
  <i></i><i></i><i></i><i></i><i></i><i></i>
</label>`,
      css: `.am-heart {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: calc(var(--size, 38px) * 1.6);
  aspect-ratio: 1;
  cursor: pointer;
}
.am-heart input { position: absolute; opacity: 0; }
.am-heart svg {
  width: var(--size, 38px);
  height: var(--size, 38px);
  fill: transparent;
  stroke: var(--c, #e4e4e7);
  stroke-width: 1.7;
  transition: fill .2s, stroke .2s, scale .15s;
}
.am-heart:active svg { scale: .85; }
.am-heart input:checked + svg {
  fill: var(--fill, #f43f5e);
  stroke: var(--fill, #f43f5e);
  animation: am-heart-pop calc(.5s * var(--d, 1)) cubic-bezier(.3, 1.8, .5, 1);
}
.am-heart::after {
  content: "";
  position: absolute;
  inset: 10%;
  border-radius: 50%;
  border: 2px solid var(--fill, #f43f5e);
  opacity: 0;
}
.am-heart:has(input:checked)::after { animation: am-heart-ring calc(.55s * var(--d, 1)) cubic-bezier(.16, 1, .3, 1); }
.am-heart i {
  position: absolute;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--fill, #f43f5e);
  opacity: 0;
}
.am-heart i:nth-of-type(1) { --a: 0deg; }
.am-heart i:nth-of-type(2) { --a: 60deg; }
.am-heart i:nth-of-type(3) { --a: 120deg; }
.am-heart i:nth-of-type(4) { --a: 180deg; }
.am-heart i:nth-of-type(5) { --a: 240deg; }
.am-heart i:nth-of-type(6) { --a: 300deg; }
.am-heart:has(input:checked) i { animation: am-heart-spark calc(.6s * var(--d, 1)) cubic-bezier(.16, 1, .3, 1); }
.am-heart input:focus-visible + svg { outline: 2px solid var(--c, #e4e4e7); outline-offset: 6px; border-radius: 4px; }
@keyframes am-heart-pop {
  0% { scale: .5; }
  100% { scale: 1; }
}
@keyframes am-heart-ring {
  from { scale: .3; opacity: var(--burst, 1); }
  to { scale: 1.2; opacity: 0; }
}
@keyframes am-heart-spark {
  0% { opacity: var(--burst, 1); transform: rotate(var(--a)) translateY(0) scale(1); }
  100% { opacity: 0; transform: rotate(var(--a)) translateY(calc(var(--size, 38px) * -.85)) scale(.2); }
}`,
    },
    {
      slug: "toggle-switch",
      name: "Toggle Switch",
      category: "micro",
      description: "A switch with a springy knob that stretches as you press, then snaps across.",
      tags: ["switch", "toggle", "settings", "form", "checkbox"],
      cls: "am-toggle",
      params: [
        TXT("label", "Label", "Notifications", "Text beside the switch."),
        R("scale", "Size", 0.6, 1.8, 0.05, 1, "", "Overall size."),
        COL("on", "On color", "#22c55e", "Track color when on."),
        TOG("checked", "Start on", true, "Render the switch already on.", { struct: true }),
      ],
      html: (p) => `<label class="am-toggle">
  <input type="checkbox"${p.checked ? " checked" : ""}>
  <span aria-hidden="true"></span>
  ${esc(p.label)}
</label>`,
      css: `.am-toggle {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font: 500 calc(15px * var(--scale, 1))/1 var(--font, system-ui, sans-serif);
  color: var(--c, #e4e4e7);
  cursor: pointer;
}
.am-toggle input { position: absolute; opacity: 0; }
.am-toggle span {
  position: relative;
  width: calc(46px * var(--scale, 1));
  height: calc(26px * var(--scale, 1));
  border-radius: 999px;
  background: color-mix(in srgb, var(--c, #e4e4e7) 22%, transparent);
  transition: background calc(.25s * var(--d, 1));
}
.am-toggle span::after {
  content: "";
  position: absolute;
  top: calc(3px * var(--scale, 1));
  left: calc(3px * var(--scale, 1));
  width: calc(20px * var(--scale, 1));
  height: calc(20px * var(--scale, 1));
  border-radius: 999px;
  background: #fff;
  box-shadow: 0 1px 3px rgb(0 0 0 / .25), 0 2px 8px rgb(0 0 0 / .1);
  transition:
    translate calc(.35s * var(--d, 1)) cubic-bezier(.3, 1.4, .5, 1),
    width calc(.18s * var(--d, 1)) cubic-bezier(.3, 1.4, .5, 1);
}
.am-toggle:active span::after { width: calc(26px * var(--scale, 1)); }
.am-toggle input:checked + span { background: var(--on, #22c55e); }
.am-toggle input:checked + span::after { translate: calc(20px * var(--scale, 1)) 0; }
.am-toggle:active input:checked + span::after { translate: calc(14px * var(--scale, 1)) 0; }
.am-toggle input:focus-visible + span { outline: 2px solid var(--c, #e4e4e7); outline-offset: 3px; }`,
    },
    {
      slug: "bell-shake",
      name: "Bell Shake",
      category: "micro",
      description: "A notification bell that rings with a damped swing while its badge pings.",
      tags: ["notification", "bell", "alert", "attention", "badge"],
      cls: "am-bell",
      params: [
        R("size", "Size", 18, 80, 1, 40, "px", "Width and height of the bell."),
        R("swing", "Swing", 4, 30, 1, 16, "deg", "How far the bell swings."),
        TOG("badge", "Badge", true, "Show the notification dot."),
        COL("dot", "Badge color", "#ef4444", "Color of the notification dot."),
      ],
      html: `<span class="am-bell" role="img" aria-label="New notification">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>
  <i></i>
</span>`,
      css: `.am-bell {
  position: relative;
  display: inline-block;
  width: var(--size, 40px);
  height: var(--size, 40px);
}
.am-bell svg {
  width: 100%;
  height: 100%;
  fill: none;
  stroke: var(--c, #e4e4e7);
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
  transform-origin: 50% 6%;
  animation: am-bell-ring calc(2.8s * var(--d, 1)) cubic-bezier(.36, .07, .19, .97) infinite;
}
.am-bell i {
  position: absolute;
  top: 4%;
  right: 8%;
  width: 24%;
  height: 24%;
  border-radius: 50%;
  background: var(--dot, #ef4444);
  opacity: var(--badge, 1);
  box-shadow: 0 0 0 0 var(--dot, #ef4444);
  animation: am-bell-ping calc(2.8s * var(--d, 1)) cubic-bezier(0, 0, .2, 1) infinite;
}
@keyframes am-bell-ring {
  0%, 36%, 100% { rotate: 0deg; }
  4% { rotate: var(--swing, 16deg); }
  9% { rotate: calc(var(--swing, 16deg) * -.85); }
  14% { rotate: calc(var(--swing, 16deg) * .6); }
  19% { rotate: calc(var(--swing, 16deg) * -.4); }
  24% { rotate: calc(var(--swing, 16deg) * .2); }
  30% { rotate: calc(var(--swing, 16deg) * -.08); }
}
@keyframes am-bell-ping {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--dot, #ef4444) 70%, transparent); }
  40%, 100% { box-shadow: 0 0 0 calc(var(--size, 40px) / 4) transparent; }
}`,
    },
    {
      slug: "live-badge",
      name: "Live Badge",
      category: "micro",
      description: "A status pill with a pinging dot, for live, online or recording states.",
      tags: ["live", "online", "status", "recording", "presence"],
      cls: "am-live",
      params: [
        TXT("label", "Label", "LIVE", "Badge text."),
        COL("dot", "Dot color", "#22c55e", "Color of the status dot."),
        TOG("pill", "Outline", true, "Draw the pill outline.", { on: "25%", off: "0%" }),
        R("rings", "Ping size", 1.5, 4, 0.1, 2.6, "", "How far the ping spreads, relative to the dot."),
      ],
      html: (p) => `<span class="am-live"><i></i>${esc(p.label)}</span>`,
      css: `.am-live {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border: 1px solid color-mix(in srgb, var(--c, #e4e4e7) var(--pill, 25%), transparent);
  border-radius: 999px;
  font: 700 12px/1 var(--font, system-ui, sans-serif);
  letter-spacing: .12em;
  color: var(--c, #e4e4e7);
}
.am-live i {
  position: relative;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--dot, #22c55e);
}
.am-live i::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: inherit;
  animation: am-live-ping calc(1.6s * var(--d, 1)) cubic-bezier(0, 0, .2, 1) infinite;
}
@keyframes am-live-ping {
  75%, 100% { scale: var(--rings, 2.6); opacity: 0; }
}`,
    },
    {
      slug: "copy-confirm",
      name: "Copy Confirm",
      category: "micro",
      description: "A copy icon that springs into a check when clicked, then quietly resets.",
      tags: ["copy", "clipboard", "feedback", "icon swap", "javascript"],
      cls: "am-copy",
      params: [
        R("size", "Size", 28, 72, 1, 44, "px", "Width and height of the button."),
        COL("ok", "Success color", "#22c55e", "Color of the check."),
        R("hold", "Hold", 0.6, 3, 0.1, 1.4, "s", "How long the check stays before it resets.", { struct: true }),
      ],
      html: (p) => `<button class="am-copy" aria-label="Copy" data-hold="${p.hold * 1000}">
  <svg class="am-copy-a" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>
  <svg class="am-copy-b" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>
</button>`,
      css: `.am-copy {
  display: grid;
  place-items: center;
  width: var(--size, 44px);
  height: var(--size, 44px);
  border: 1px solid color-mix(in srgb, var(--c, #e4e4e7) 25%, transparent);
  border-radius: 25%;
  background: transparent;
  cursor: pointer;
  transition: scale .15s;
}
.am-copy:active { scale: .92; }
.am-copy svg {
  grid-area: 1 / 1;
  width: 45%;
  height: 45%;
  fill: none;
  stroke: var(--c, #e4e4e7);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition:
    scale calc(.4s * var(--d, 1)) cubic-bezier(.3, 1.6, .5, 1),
    opacity calc(.2s * var(--d, 1)),
    filter calc(.2s * var(--d, 1));
}
.am-copy .am-copy-b { stroke: var(--ok, #22c55e); scale: .3; opacity: 0; filter: blur(2px); }
.am-copy.is-done .am-copy-a { scale: .3; opacity: 0; filter: blur(2px); }
.am-copy.is-done .am-copy-b { scale: 1; opacity: 1; filter: none; }`,
      js: `let timer;
const onClick = () => {
  root.classList.add("is-done");
  clearTimeout(timer);
  timer = setTimeout(() => root.classList.remove("is-done"), +root.dataset.hold || 1400);
};
root.addEventListener("click", onClick);
return () => { clearTimeout(timer); root.removeEventListener("click", onClick); };`,
    },

    // ═══════════════════════════════ Backgrounds ═══════════════════════════════
    {
      slug: "aurora",
      name: "Aurora",
      category: "backgrounds",
      description: "Soft, blurred light drifting slowly behind your content. Good for a hero background.",
      tags: ["gradient", "blobs", "hero", "ambient", "glow", "mesh"],
      cls: "am-aurora",
      params: [
        SEG("palette", "Palette", [
          opt("violet", "Violet", { "--a": "#7c3aed", "--b": "#06b6d4", "--e": "#ec4899", "--base": "#0b0b12" }),
          opt("sunset", "Sunset", { "--a": "#f97316", "--b": "#db2777", "--e": "#facc15", "--base": "#140a0a" }),
          opt("forest", "Forest", { "--a": "#059669", "--b": "#0ea5e9", "--e": "#a3e635", "--base": "#06110d" }),
          opt("mono", "Mono", { "--a": "#71717a", "--b": "#3f3f46", "--e": "#d4d4d8", "--base": "#09090b" }),
        ], "violet", "Colors of the light and the base."),
        R("blur", "Softness", 10, 90, 1, 50, "px", "How blurred the light is."),
        R("intensity", "Intensity", 0.2, 1, 0.05, 0.75, "", "Brightness of the light."),
        R("scale", "Scale", 0.5, 1.6, 0.05, 1, "", "Size of the light pools."),
      ],
      html: `<div class="am-aurora" aria-hidden="true"><i></i><i></i><i></i></div>`,
      css: `.am-aurora {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 200px;
  overflow: hidden;
  background: var(--base, #0b0b12);
}
.am-aurora i {
  position: absolute;
  width: calc(60% * var(--scale, 1));
  aspect-ratio: 1;
  border-radius: 50%;
  filter: blur(var(--blur, 50px));
  opacity: var(--intensity, .75);
  animation: am-aurora-drift calc(14s * var(--d, 1)) ease-in-out infinite alternate;
  will-change: transform;
}
.am-aurora i:nth-child(1) { background: var(--a, #7c3aed); top: -20%; left: -10%; }
.am-aurora i:nth-child(2) { background: var(--b, #06b6d4); bottom: -30%; right: -10%; animation-delay: calc(-5s * var(--d, 1)); }
.am-aurora i:nth-child(3) { background: var(--e, #ec4899); top: 20%; left: 35%; width: calc(40% * var(--scale, 1)); animation-delay: calc(-9s * var(--d, 1)); }
@keyframes am-aurora-drift {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(18%, 12%) scale(1.2); }
  100% { transform: translate(-12%, 22%) scale(.9); }
}`,
    },
    {
      slug: "dot-grid",
      name: "Dot Grid",
      category: "backgrounds",
      description: "A quiet field of dots drifting under a soft vignette. Subtle texture for any section.",
      tags: ["pattern", "dots", "grid", "subtle", "hero", "texture"],
      cls: "am-dotgrid",
      params: [
        R("spacing", "Spacing", 8, 48, 1, 18, "px", "Distance between dots."),
        R("dot", "Dot size", 0.5, 4, 0.1, 1.2, "px", "Radius of each dot."),
        R("strength", "Contrast", 10, 100, 1, 45, "%", "How visible the dots are."),
        SEG("dir", "Drift", [
          opt("diagonal", "Diagonal", { "--dx": "1", "--dy": "1" }),
          opt("right", "Right", { "--dx": "1", "--dy": "0" }),
          opt("up", "Up", { "--dx": "0", "--dy": "-1" }),
          opt("still", "Still", { "--dx": "0", "--dy": "0" }),
        ], "diagonal", "Direction the dots move."),
        TOG("vignette", "Vignette", true, "Fade the edges out.", {
          on: "radial-gradient(ellipse at center, #000 30%, transparent 75%)",
          off: "none",
          var: "--mask",
        }),
      ],
      html: `<div class="am-dotgrid" aria-hidden="true"></div>`,
      css: `.am-dotgrid {
  width: 100%;
  height: 100%;
  min-height: 200px;
  background-image: radial-gradient(
    color-mix(in srgb, var(--c, #e4e4e7) var(--strength, 45%), transparent) var(--dot, 1.2px),
    transparent calc(var(--dot, 1.2px) + .4px));
  background-size: var(--spacing, 18px) var(--spacing, 18px);
  -webkit-mask: var(--mask, radial-gradient(ellipse at center, #000 30%, transparent 75%));
  mask: var(--mask, radial-gradient(ellipse at center, #000 30%, transparent 75%));
  animation: am-dotgrid-pan calc(4s * var(--d, 1)) linear infinite;
}
@keyframes am-dotgrid-pan {
  to { background-position: calc(var(--spacing, 18px) * var(--dx, 1)) calc(var(--spacing, 18px) * var(--dy, 1)); }
}`,
    },
    {
      slug: "starfield",
      name: "Starfield",
      category: "backgrounds",
      description: "Stars that twinkle at their own pace across a night sky, with an optional slow drift.",
      tags: ["stars", "space", "twinkle", "night", "sky"],
      cls: "am-stars",
      params: [
        R("count", "Stars", 20, 160, 5, 70, "", "How many stars.", { struct: true }),
        COL("star", "Star color", "#ffffff", "Color of the stars."),
        SEG("sky", "Sky", [
          opt("night", "Night", "radial-gradient(ellipse at bottom, #1b2735, #090a0f)"),
          opt("black", "Black", "#000"),
          opt("dusk", "Dusk", "linear-gradient(#0f0c29, #302b63, #24243e)"),
        ], "night", "Background behind the stars."),
        TOG("drift", "Drift", true, "Let the sky slowly drift sideways.", { on: "am-stars-drift", off: "none", var: "--drift" }),
      ],
      html: (p) => `<div class="am-stars" aria-hidden="true"><div>
${lines(N(p.count).map((i) => `<i style="--x:${(rnd(i, 1) * 100).toFixed(1)}%;--y:${(rnd(i, 2) * 100).toFixed(1)}%;--s:${(0.6 + rnd(i, 3) * 1.6).toFixed(2)}px;--t:${(1.5 + rnd(i, 4) * 3).toFixed(2)}s;--w:${(rnd(i, 5) * -4).toFixed(2)}s"></i>`))}
</div></div>`,
      css: `.am-stars {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 200px;
  overflow: hidden;
  background: var(--sky, radial-gradient(ellipse at bottom, #1b2735, #090a0f));
}
.am-stars > div {
  position: absolute;
  inset: 0 -50% 0 0;
  animation: var(--drift, am-stars-drift) calc(60s * var(--d, 1)) linear infinite;
}
.am-stars i {
  position: absolute;
  left: calc(var(--x) / 1.5);
  top: var(--y);
  width: var(--s);
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--star, #fff);
  box-shadow: 0 0 calc(var(--s) * 3) var(--star, #fff);
  animation: am-stars-twinkle calc(var(--t) * var(--d, 1)) ease-in-out infinite alternate;
  animation-delay: var(--w);
}
@keyframes am-stars-twinkle {
  from { opacity: .15; scale: .6; }
  to { opacity: 1; scale: 1; }
}
@keyframes am-stars-drift { to { translate: -33.33% 0; } }`,
    },
    {
      slug: "conic-glow",
      name: "Conic Glow",
      category: "backgrounds",
      description: "A slow beam of light sweeping around behind a dark vignette, like a lighthouse in fog.",
      tags: ["glow", "spotlight", "card", "rotate", "beam"],
      cls: "am-conic",
      params: [
        R("spread", "Beam width", 5, 60, 1, 25, "%", "How wide the beam is."),
        R("strength", "Intensity", 10, 100, 1, 50, "%", "Brightness of the beam."),
        COL("bg", "Background", "#09090b", "Base color behind the beam."),
        TOG("double", "Two beams", false, "Add a second beam opposite the first.", { struct: true }),
      ],
      html: (p) => `<div class="am-conic${p.double ? " am-conic-double" : ""}" aria-hidden="true"></div>`,
      css: `.am-conic {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 200px;
  overflow: hidden;
  background: var(--bg, #09090b);
}
.am-conic::before {
  content: "";
  position: absolute;
  left: 50%;
  top: 50%;
  width: 160%;
  aspect-ratio: 1;
  translate: -50% -50%;
  background: conic-gradient(from 0deg,
    transparent,
    color-mix(in srgb, var(--c, #e4e4e7) var(--strength, 50%), transparent) calc(var(--spread, 25%) / 2),
    transparent var(--spread, 25%));
  animation: am-conic-spin calc(7s * var(--d, 1)) linear infinite;
}
.am-conic-double::before {
  background: repeating-conic-gradient(from 0deg,
    transparent,
    color-mix(in srgb, var(--c, #e4e4e7) var(--strength, 50%), transparent) calc(var(--spread, 25%) / 4),
    transparent calc(var(--spread, 25%) / 2) 50%);
}
.am-conic::after {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, transparent, var(--bg, #09090b) 72%);
}
@keyframes am-conic-spin { to { rotate: 1turn; } }`,
    },

    // ═══════════════════════════════ Reveals & transitions ═══════════════════════════════
    {
      slug: "stagger-list",
      name: "Stagger List",
      category: "reveals",
      description: "List items that cascade in one after another, hold, then slide away.",
      tags: ["list", "stagger", "entrance", "cascade", "menu"],
      cls: "am-stagger",
      params: [
        R("items", "Items", 2, 6, 1, 4, "", "How many rows.", { struct: true }),
        R("stagger", "Stagger", 0.03, 0.3, 0.01, 0.08, "s", "Delay between rows."),
        R("distance", "Distance", 4, 40, 1, 16, "px", "How far each row travels."),
        SEG("dir", "Direction", [
          opt("left", "From left", { "--x": "-1", "--y": "0" }),
          opt("up", "From below", { "--x": "0", "--y": "1" }),
          opt("right", "From right", { "--x": "1", "--y": "0" }),
        ], "left", "Where rows come in from."),
      ],
      html: (p) => `<ul class="am-stagger">
${lines(N(p.items).map((i) => `<li style="--i:${i}">${["Design tokens", "Components", "Motion", "Accessibility", "Docs", "Ship it"][i]}</li>`))}
</ul>`,
      css: `.am-stagger {
  display: grid;
  gap: 6px;
  width: 190px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.am-stagger li {
  padding: 9px 12px;
  border-radius: 9px;
  font: 500 14px/1 var(--font, system-ui, sans-serif);
  color: var(--c, #e4e4e7);
  background: color-mix(in srgb, var(--c, #e4e4e7) 9%, transparent);
  animation: am-stagger-in calc(3.4s * var(--d, 1)) cubic-bezier(.2, .8, .2, 1) infinite both;
  animation-delay: calc(var(--i) * var(--stagger, .08s) * var(--d, 1));
  will-change: translate, opacity;
}
@keyframes am-stagger-in {
  0% { opacity: 0; translate: calc(var(--x, -1) * var(--distance, 16px)) calc(var(--y, 0) * var(--distance, 16px)); }
  15%, 80% { opacity: 1; translate: 0 0; }
  95%, 100% { opacity: 0; translate: calc(var(--x, -1) * var(--distance, 16px) * -1) calc(var(--y, 0) * var(--distance, 16px) * -1); }
}`,
    },
    {
      slug: "card-flip",
      name: "Card Flip",
      category: "reveals",
      description: "A card that turns over in 3D to show its back, on hover or on a loop.",
      tags: ["3d", "flip", "card", "hover", "reveal"],
      cls: "am-cardflip",
      params: [
        R("width", "Width", 100, 260, 2, 160, "px", "Card width."),
        R("height", "Height", 60, 200, 2, 104, "px", "Card height."),
        SEG("axis", "Axis", [opt("y", "Horizontal", "0, 1, 0"), opt("x", "Vertical", "1, 0, 0")], "y", "Which way the card turns."),
        TOG("auto", "Auto-flip", true, "Flip on a loop instead of waiting for hover.", { on: "am-cardflip-auto", off: "none" }),
      ],
      html: `<div class="am-cardflip" tabindex="0">
  <div class="am-cardflip-inner">
    <div class="am-cardflip-face">Hover me</div>
    <div class="am-cardflip-face am-cardflip-back">Hello 👋</div>
  </div>
</div>`,
      css: `.am-cardflip {
  width: var(--width, 160px);
  height: var(--height, 104px);
  perspective: 700px;
  outline: none;
}
.am-cardflip-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform calc(.7s * var(--d, 1)) cubic-bezier(.4, .2, .2, 1);
  animation: var(--auto, am-cardflip-auto) calc(3.2s * var(--d, 1)) cubic-bezier(.65, 0, .35, 1) infinite;
}
.am-cardflip:hover .am-cardflip-inner,
.am-cardflip:focus-visible .am-cardflip-inner {
  transform: rotate3d(var(--axis, 0, 1, 0), 180deg);
}
.am-cardflip-face {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--c, #e4e4e7) 22%, transparent);
  border-radius: 14px;
  font: 600 15px/1 var(--font, system-ui, sans-serif);
  color: var(--c, #e4e4e7);
  background: color-mix(in srgb, var(--c, #e4e4e7) 7%, var(--on-c, #111));
  box-shadow: 0 12px 30px -12px rgb(0 0 0 / .45);
  backface-visibility: hidden;
}
.am-cardflip-back {
  color: var(--on-c, #111);
  background: var(--c, #e4e4e7);
  transform: rotate3d(var(--axis, 0, 1, 0), 180deg);
}
@keyframes am-cardflip-auto {
  0%, 35% { transform: rotate3d(var(--axis, 0, 1, 0), 0deg); }
  50%, 85% { transform: rotate3d(var(--axis, 0, 1, 0), 180deg); }
  100% { transform: rotate3d(var(--axis, 0, 1, 0), 360deg); }
}`,
    },
    {
      slug: "curtain-reveal",
      name: "Curtain Reveal",
      category: "reveals",
      description: "A solid block sweeps across, and the text is revealed as it pulls away.",
      tags: ["wipe", "mask", "headline", "entrance", "editorial"],
      cls: "am-curtain",
      params: [
        TXT("text", "Text", "Unveiled", "The revealed text."),
        R("size", "Font size", 14, 96, 1, 36, "px", "Font size."),
        SEG("dir", "Direction", [
          opt("ltr", "Left → right", { "--o1": "left", "--o2": "right" }),
          opt("rtl", "Right → left", { "--o1": "right", "--o2": "left" }),
        ], "ltr", "Which way the curtain sweeps."),
      ],
      html: (p) => `<span class="am-curtain">${esc(p.text)}</span>`,
      css: `.am-curtain {
  position: relative;
  display: inline-block;
  font: 800 var(--size, 36px)/1.1 var(--font, system-ui, sans-serif);
  letter-spacing: -.02em;
  color: var(--c, #e4e4e7);
  animation: am-curtain-text calc(3s * var(--d, 1)) steps(1) infinite;
}
.am-curtain::after {
  content: "";
  position: absolute;
  inset: -2px -4px;
  background: var(--c, #e4e4e7);
  animation: am-curtain-wipe calc(3s * var(--d, 1)) cubic-bezier(.8, 0, .2, 1) infinite;
}
@keyframes am-curtain-wipe {
  0% { scale: 0 1; transform-origin: var(--o1, left); }
  18% { scale: 1 1; transform-origin: var(--o1, left); }
  18.01% { scale: 1 1; transform-origin: var(--o2, right); }
  36%, 100% { scale: 0 1; transform-origin: var(--o2, right); }
}
@keyframes am-curtain-text {
  0% { color: transparent; }
  18%, 100% { color: var(--c, #e4e4e7); }
}`,
    },
    {
      slug: "toast-pop",
      name: "Toast Pop",
      category: "reveals",
      description: "A notification that springs in from slightly below, holds, then settles away.",
      tags: ["modal", "pop", "dialog", "entrance", "toast", "notification"],
      cls: "am-toast",
      params: [
        TXT("title", "Title", "Saved", "Bold first line."),
        TXT("body", "Message", "Your changes are live.", "Second line."),
        R("from", "Start scale", 0.5, 1, 0.01, 0.88, "", "How small it starts."),
        R("rise", "Rise", 0, 30, 1, 10, "px", "How far it travels up."),
        TOG("icon", "Icon", true, "Show a check icon.", { struct: true }),
      ],
      html: (p) => `<div class="am-toast" role="status">
${p.icon ? `  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>\n` : ""}  <div>
    <strong>${esc(p.title)}</strong>
    <span>${esc(p.body)}</span>
  </div>
</div>`,
      css: `.am-toast {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px;
  border: 1px solid color-mix(in srgb, var(--c, #e4e4e7) 16%, transparent);
  border-radius: 14px;
  font: 400 14px/1.35 var(--font, system-ui, sans-serif);
  color: color-mix(in srgb, var(--c, #e4e4e7) 65%, transparent);
  background: color-mix(in srgb, var(--c, #e4e4e7) 6%, var(--on-c, #111));
  box-shadow: 0 24px 48px -16px rgb(0 0 0 / .45);
  animation: am-toast-pop calc(3.2s * var(--d, 1)) cubic-bezier(.2, 1.3, .4, 1) infinite both;
}
.am-toast div { display: grid; }
.am-toast strong { font-weight: 600; color: var(--c, #e4e4e7); }
.am-toast svg {
  width: 20px;
  height: 20px;
  padding: 4px;
  border-radius: 50%;
  fill: none;
  stroke: var(--on-c, #111);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
  background: var(--c, #e4e4e7);
}
@keyframes am-toast-pop {
  0% { opacity: 0; scale: var(--from, .88); translate: 0 var(--rise, 10px); }
  14%, 80% { opacity: 1; scale: 1; translate: 0 0; }
  92%, 100% { opacity: 0; scale: .97; translate: 0 calc(var(--rise, 10px) * -.4); }
}`,
    },
  ];
})();
