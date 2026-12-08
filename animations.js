// The animation catalog. Each entry is self-contained HTML + CSS (+ optional JS).
//
// Conventions every animation follows, so the site's controls work on all of them:
//   - One root element whose class is `cls`. Every selector starts with that class.
//   - Color comes from `var(--c)`; durations are multiplied by `var(--d)` (1 = normal, 2 = half speed).
//   - Optional JS receives `root` (the root element) and must not touch anything outside it.
//
// To add one, append an object below. See CONTRIBUTING.md.

window.CATEGORIES = [
  { id: "loaders", label: "Loaders" },
  { id: "text", label: "Text effects" },
  { id: "buttons", label: "Buttons & hover" },
  { id: "micro", label: "Micro-interactions" },
  { id: "backgrounds", label: "Backgrounds" },
  { id: "reveals", label: "Reveals & transitions" },
];

window.ANIMATIONS = [
  // ───────────────────────────── Loaders ─────────────────────────────
  {
    slug: "orbit-dots",
    name: "Orbit Dots",
    category: "loaders",
    tags: ["spinner", "loading", "circle", "orbit"],
    cls: "am-orbit",
    html: `<div class="am-orbit" role="status" aria-label="Loading"><span></span><span></span><span></span></div>`,
    css: `.am-orbit {
  position: relative;
  width: 48px;
  height: 48px;
  animation: am-orbit-spin calc(1.4s * var(--d, 1)) linear infinite;
}
.am-orbit span {
  position: absolute;
  top: 0;
  left: 50%;
  width: 10px;
  height: 10px;
  margin-left: -5px;
  border-radius: 50%;
  background: var(--c, #e4e4e7);
  transform-origin: 5px 24px;
}
.am-orbit span:nth-child(2) { transform: rotate(120deg); opacity: .6; }
.am-orbit span:nth-child(3) { transform: rotate(240deg); opacity: .3; }
@keyframes am-orbit-spin { to { transform: rotate(360deg); } }`,
  },
  {
    slug: "pulse-rings",
    name: "Pulse Rings",
    category: "loaders",
    tags: ["ping", "radar", "listening", "live"],
    cls: "am-rings",
    html: `<div class="am-rings" role="status" aria-label="Loading"><span></span><span></span><span></span></div>`,
    css: `.am-rings {
  position: relative;
  width: 64px;
  height: 64px;
}
.am-rings span {
  position: absolute;
  inset: 0;
  border: 2px solid var(--c, #e4e4e7);
  border-radius: 50%;
  opacity: 0;
  animation: am-rings-pulse calc(2.4s * var(--d, 1)) cubic-bezier(.2, .6, .3, 1) infinite;
}
.am-rings span:nth-child(2) { animation-delay: calc(.8s * var(--d, 1)); }
.am-rings span:nth-child(3) { animation-delay: calc(1.6s * var(--d, 1)); }
@keyframes am-rings-pulse {
  0% { transform: scale(.2); opacity: 1; }
  100% { transform: scale(1); opacity: 0; }
}`,
  },
  {
    slug: "equalizer",
    name: "Equalizer",
    category: "loaders",
    tags: ["audio", "bars", "music", "voice", "streaming"],
    cls: "am-eq",
    html: `<div class="am-eq" role="status" aria-label="Loading"><i></i><i></i><i></i><i></i><i></i></div>`,
    css: `.am-eq {
  display: flex;
  align-items: center;
  gap: 5px;
  height: 40px;
}
.am-eq i {
  width: 6px;
  height: 100%;
  border-radius: 3px;
  background: var(--c, #e4e4e7);
  animation: am-eq-bounce calc(1s * var(--d, 1)) ease-in-out infinite;
}
.am-eq i:nth-child(1) { animation-delay: -.45s; }
.am-eq i:nth-child(2) { animation-delay: -.15s; }
.am-eq i:nth-child(3) { animation-delay: -.6s; }
.am-eq i:nth-child(4) { animation-delay: -.3s; }
.am-eq i:nth-child(5) { animation-delay: -.75s; }
@keyframes am-eq-bounce {
  0%, 100% { transform: scaleY(.25); }
  50% { transform: scaleY(1); }
}`,
  },
  {
    slug: "bouncing-dots",
    name: "Bouncing Dots",
    category: "loaders",
    tags: ["typing", "chat", "dots", "waiting"],
    cls: "am-bounce",
    html: `<div class="am-bounce" role="status" aria-label="Loading"><span></span><span></span><span></span></div>`,
    css: `.am-bounce {
  display: flex;
  gap: 8px;
}
.am-bounce span {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--c, #e4e4e7);
  animation: am-bounce-hop calc(1.2s * var(--d, 1)) cubic-bezier(.45, 0, .55, 1) infinite;
}
.am-bounce span:nth-child(2) { animation-delay: calc(.15s * var(--d, 1)); }
.am-bounce span:nth-child(3) { animation-delay: calc(.3s * var(--d, 1)); }
@keyframes am-bounce-hop {
  0%, 60%, 100% { transform: translateY(0); opacity: .5; }
  30% { transform: translateY(-14px); opacity: 1; }
}`,
  },
  {
    slug: "arc-spinner",
    name: "Arc Spinner",
    category: "loaders",
    tags: ["spinner", "ring", "circle", "classic"],
    cls: "am-arc",
    html: `<div class="am-arc" role="status" aria-label="Loading"></div>`,
    css: `.am-arc {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: conic-gradient(from 0deg, transparent 0 25%, var(--c, #e4e4e7));
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px));
  mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px));
  animation: am-arc-spin calc(.9s * var(--d, 1)) linear infinite;
}
@keyframes am-arc-spin { to { transform: rotate(1turn); } }`,
  },
  {
    slug: "grid-ripple",
    name: "Grid Ripple",
    category: "loaders",
    tags: ["grid", "tiles", "processing", "dots"],
    cls: "am-grid",
    html: `<div class="am-grid" role="status" aria-label="Loading"><i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i><i style="--i:1"></i><i style="--i:2"></i><i style="--i:3"></i><i style="--i:2"></i><i style="--i:3"></i><i style="--i:4"></i></div>`,
    css: `.am-grid {
  display: grid;
  grid-template-columns: repeat(3, 12px);
  gap: 5px;
}
.am-grid i {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  background: var(--c, #e4e4e7);
  animation: am-grid-wave calc(1.3s * var(--d, 1)) ease-in-out infinite;
  animation-delay: calc(var(--i) * .1s * var(--d, 1));
}
@keyframes am-grid-wave {
  0%, 70%, 100% { transform: scale(1); opacity: 1; }
  35% { transform: scale(.3); opacity: .3; }
}`,
  },
  {
    slug: "indeterminate-bar",
    name: "Indeterminate Bar",
    category: "loaders",
    tags: ["progress", "bar", "linear", "page load"],
    cls: "am-bar",
    html: `<div class="am-bar" role="progressbar" aria-label="Loading"><span></span></div>`,
    css: `.am-bar {
  position: relative;
  width: 180px;
  height: 4px;
  overflow: hidden;
  border-radius: 2px;
  background: color-mix(in srgb, var(--c, #e4e4e7) 18%, transparent);
}
.am-bar span {
  position: absolute;
  inset: 0 auto 0 0;
  width: 40%;
  border-radius: inherit;
  background: var(--c, #e4e4e7);
  animation: am-bar-slide calc(1.5s * var(--d, 1)) cubic-bezier(.65, 0, .35, 1) infinite;
}
@keyframes am-bar-slide {
  0% { transform: translateX(-100%) scaleX(.5); }
  50% { transform: translateX(80%) scaleX(1); }
  100% { transform: translateX(260%) scaleX(.5); }
}`,
  },
  {
    slug: "helix",
    name: "Helix",
    category: "loaders",
    tags: ["dna", "wave", "dots", "thinking"],
    cls: "am-helix",
    html: `<div class="am-helix" role="status" aria-label="Loading"><i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i><i style="--i:3"></i><i style="--i:4"></i><i style="--i:5"></i><i style="--i:6"></i><i style="--i:7"></i></div>`,
    css: `.am-helix {
  display: flex;
  gap: 6px;
  height: 44px;
  align-items: center;
}
.am-helix i {
  position: relative;
  width: 6px;
  height: 100%;
}
.am-helix i::before,
.am-helix i::after {
  content: "";
  position: absolute;
  left: 0;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--c, #e4e4e7);
  animation: am-helix-a calc(1.6s * var(--d, 1)) ease-in-out infinite;
  animation-delay: calc(var(--i) * -.12s * var(--d, 1));
}
.am-helix i::after {
  animation-name: am-helix-b;
}
@keyframes am-helix-a {
  0%, 100% { top: 0; transform: scale(1); opacity: 1; }
  50% { top: calc(100% - 6px); transform: scale(.5); opacity: .4; }
}
@keyframes am-helix-b {
  0%, 100% { top: calc(100% - 6px); transform: scale(.5); opacity: .4; }
  50% { top: 0; transform: scale(1); opacity: 1; }
}`,
  },
  {
    slug: "flip-square",
    name: "Flip Square",
    category: "loaders",
    tags: ["3d", "square", "flip", "processing"],
    cls: "am-flip",
    html: `<div class="am-flip" role="status" aria-label="Loading"></div>`,
    css: `.am-flip {
  width: 34px;
  height: 34px;
  border-radius: 6px;
  background: var(--c, #e4e4e7);
  animation: am-flip-turn calc(1.6s * var(--d, 1)) cubic-bezier(.7, 0, .3, 1) infinite;
}
@keyframes am-flip-turn {
  0% { transform: perspective(120px) rotateX(0) rotateY(0); }
  50% { transform: perspective(120px) rotateX(-180deg) rotateY(0); }
  100% { transform: perspective(120px) rotateX(-180deg) rotateY(-180deg); }
}`,
  },
  {
    slug: "morph-blob",
    name: "Morph Blob",
    category: "loaders",
    tags: ["organic", "blob", "ai", "idle", "thinking"],
    cls: "am-blob",
    html: `<div class="am-blob" role="status" aria-label="Loading"></div>`,
    css: `.am-blob {
  width: 56px;
  height: 56px;
  background: var(--c, #e4e4e7);
  animation:
    am-blob-morph calc(4s * var(--d, 1)) ease-in-out infinite,
    am-blob-spin calc(8s * var(--d, 1)) linear infinite;
}
@keyframes am-blob-morph {
  0%, 100% { border-radius: 42% 58% 70% 30% / 45% 45% 55% 55%; }
  33% { border-radius: 70% 30% 46% 54% / 30% 29% 71% 70%; }
  66% { border-radius: 28% 72% 32% 68% / 58% 38% 62% 42%; }
}
@keyframes am-blob-spin { to { transform: rotate(1turn); } }`,
  },
  {
    slug: "skeleton-card",
    name: "Skeleton Card",
    category: "loaders",
    tags: ["skeleton", "placeholder", "shimmer", "content loading"],
    cls: "am-skel",
    html: `<div class="am-skel" aria-busy="true" aria-label="Loading content">
  <div class="am-skel-avatar"></div>
  <div class="am-skel-lines"><span></span><span></span><span></span></div>
</div>`,
    css: `.am-skel {
  display: flex;
  gap: 12px;
  width: 200px;
}
.am-skel-avatar,
.am-skel-lines span {
  background: linear-gradient(90deg,
    color-mix(in srgb, var(--c, #e4e4e7) 12%, transparent) 25%,
    color-mix(in srgb, var(--c, #e4e4e7) 28%, transparent) 50%,
    color-mix(in srgb, var(--c, #e4e4e7) 12%, transparent) 75%);
  background-size: 300% 100%;
  animation: am-skel-sheen calc(1.6s * var(--d, 1)) linear infinite;
}
.am-skel-avatar {
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: 50%;
}
.am-skel-lines {
  flex: 1;
  display: grid;
  gap: 8px;
  align-content: center;
}
.am-skel-lines span { height: 9px; border-radius: 4px; }
.am-skel-lines span:nth-child(2) { width: 80%; }
.am-skel-lines span:nth-child(3) { width: 55%; }
@keyframes am-skel-sheen {
  from { background-position: 100% 0; }
  to { background-position: -50% 0; }
}`,
  },
  {
    slug: "clock",
    name: "Clock",
    category: "loaders",
    tags: ["time", "waiting", "pending", "await"],
    cls: "am-clock",
    html: `<div class="am-clock" role="status" aria-label="Waiting"><i></i><i></i></div>`,
    css: `.am-clock {
  position: relative;
  width: 44px;
  height: 44px;
  border: 3px solid var(--c, #e4e4e7);
  border-radius: 50%;
}
.am-clock i {
  position: absolute;
  left: 50%;
  bottom: 50%;
  width: 3px;
  margin-left: -1.5px;
  border-radius: 2px;
  background: var(--c, #e4e4e7);
  transform-origin: 50% 100%;
  animation: am-clock-turn calc(2s * var(--d, 1)) linear infinite;
}
.am-clock i:first-child { height: 15px; }
.am-clock i:last-child { height: 10px; animation-duration: calc(24s * var(--d, 1)); }
@keyframes am-clock-turn { to { transform: rotate(1turn); } }`,
  },

  // ───────────────────────────── Text effects ─────────────────────────────
  {
    slug: "shimmer-text",
    name: "Shimmer Text",
    category: "text",
    tags: ["ai", "thinking", "status", "gradient", "loading text"],
    cls: "am-shimmer",
    html: `<span class="am-shimmer">Thinking…</span>`,
    css: `.am-shimmer {
  font: 600 22px/1.2 system-ui, sans-serif;
  color: transparent;
  background: linear-gradient(90deg,
    color-mix(in srgb, var(--c, #e4e4e7) 35%, transparent) 0 40%,
    var(--c, #e4e4e7) 50%,
    color-mix(in srgb, var(--c, #e4e4e7) 35%, transparent) 60% 100%);
  background-size: 250% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  animation: am-shimmer-sweep calc(2s * var(--d, 1)) linear infinite;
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
    tags: ["letters", "bounce", "playful", "headline"],
    cls: "am-wavetext",
    html: `<span class="am-wavetext" aria-label="Loading"><span style="--i:0">L</span><span style="--i:1">o</span><span style="--i:2">a</span><span style="--i:3">d</span><span style="--i:4">i</span><span style="--i:5">n</span><span style="--i:6">g</span></span>`,
    css: `.am-wavetext {
  display: inline-flex;
  font: 700 28px/1 system-ui, sans-serif;
  color: var(--c, #e4e4e7);
}
.am-wavetext span {
  display: inline-block;
  animation: am-wavetext-up calc(1.4s * var(--d, 1)) ease-in-out infinite;
  animation-delay: calc(var(--i) * .08s * var(--d, 1));
}
@keyframes am-wavetext-up {
  0%, 40%, 100% { transform: translateY(0); }
  20% { transform: translateY(-10px); }
}`,
  },
  {
    slug: "typewriter",
    name: "Typewriter",
    category: "text",
    tags: ["typing", "caret", "terminal", "hero"],
    cls: "am-type",
    html: `<span class="am-type">Hello, world.</span>`,
    css: `.am-type {
  display: inline-block;
  width: 13ch;
  overflow: hidden;
  white-space: nowrap;
  border-right: 2px solid var(--c, #e4e4e7);
  font: 500 22px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace;
  color: var(--c, #e4e4e7);
  animation:
    am-type-write calc(3.5s * var(--d, 1)) steps(13) infinite,
    am-type-caret calc(.8s * var(--d, 1)) step-end infinite;
}
@keyframes am-type-write {
  0% { width: 0; }
  60%, 90% { width: 13ch; }
  100% { width: 0; }
}
@keyframes am-type-caret {
  50% { border-color: transparent; }
}`,
  },
  {
    slug: "glitch-text",
    name: "Glitch Text",
    category: "text",
    tags: ["glitch", "cyber", "error", "hero"],
    cls: "am-glitch",
    html: `<span class="am-glitch" data-text="GLITCH">GLITCH</span>`,
    css: `.am-glitch {
  position: relative;
  display: inline-block;
  font: 800 34px/1 system-ui, sans-serif;
  letter-spacing: .04em;
  color: var(--c, #e4e4e7);
}
.am-glitch::before,
.am-glitch::after {
  content: attr(data-text);
  position: absolute;
  inset: 0;
}
.am-glitch::before {
  color: #ff3d5a;
  animation: am-glitch-a calc(2.4s * var(--d, 1)) steps(1) infinite;
}
.am-glitch::after {
  color: #22d3ee;
  animation: am-glitch-b calc(2.4s * var(--d, 1)) steps(1) infinite;
}
@keyframes am-glitch-a {
  0%, 18%, 24%, 64%, 70%, 100% { clip-path: inset(100% 0 0 0); transform: none; }
  19% { clip-path: inset(10% 0 60% 0); transform: translate(-3px, -1px); }
  21% { clip-path: inset(55% 0 20% 0); transform: translate(3px, 1px); }
  65% { clip-path: inset(30% 0 45% 0); transform: translate(-2px, 0); }
}
@keyframes am-glitch-b {
  0%, 18%, 24%, 64%, 70%, 100% { clip-path: inset(100% 0 0 0); transform: none; }
  20% { clip-path: inset(65% 0 5% 0); transform: translate(3px, 1px); }
  22% { clip-path: inset(5% 0 75% 0); transform: translate(-3px, -1px); }
  67% { clip-path: inset(40% 0 30% 0); transform: translate(2px, 0); }
}`,
  },
  {
    slug: "gradient-flow",
    name: "Gradient Flow",
    category: "text",
    tags: ["gradient", "rainbow", "headline", "colorful"],
    cls: "am-flow",
    html: `<span class="am-flow">Gradient flow</span>`,
    css: `.am-flow {
  font: 800 30px/1.1 system-ui, sans-serif;
  color: transparent;
  background: linear-gradient(90deg, #f472b6, #a78bfa, #38bdf8, #34d399, #f472b6);
  background-size: 300% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  animation: am-flow-move calc(6s * var(--d, 1)) linear infinite;
}
@keyframes am-flow-move {
  to { background-position: 300% 0; }
}`,
  },
  {
    slug: "blur-in",
    name: "Blur In",
    category: "text",
    tags: ["reveal", "focus", "headline", "entrance"],
    cls: "am-blurin",
    html: `<span class="am-blurin"><span style="--i:0">Design</span> <span style="--i:1">in</span> <span style="--i:2">motion.</span></span>`,
    css: `.am-blurin {
  font: 700 28px/1.2 system-ui, sans-serif;
  color: var(--c, #e4e4e7);
}
.am-blurin span {
  display: inline-block;
  animation: am-blurin-in calc(3s * var(--d, 1)) cubic-bezier(.2, .7, .2, 1) infinite both;
  animation-delay: calc(var(--i) * .15s * var(--d, 1));
}
@keyframes am-blurin-in {
  0% { opacity: 0; filter: blur(10px); transform: translateY(8px); }
  25%, 85% { opacity: 1; filter: blur(0); transform: none; }
  100% { opacity: 0; filter: blur(10px); }
}`,
  },
  {
    slug: "scramble-text",
    name: "Scramble Text",
    category: "text",
    tags: ["decode", "hacker", "random", "javascript"],
    cls: "am-scramble",
    html: `<span class="am-scramble" data-text="DECRYPTED">DECRYPTED</span>`,
    css: `.am-scramble {
  font: 600 24px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: .08em;
  color: var(--c, #e4e4e7);
}`,
    js: `const target = root.dataset.text;
const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*";
let frame = 0;
const tick = () => {
  const done = Math.floor(frame / 3);
  root.textContent = [...target]
    .map((ch, i) => (i < done ? ch : glyphs[Math.floor(Math.random() * glyphs.length)]))
    .join("");
  frame = done > target.length + 15 ? 0 : frame + 1;
};
const timer = setInterval(tick, 50);
return () => clearInterval(timer);`,
  },

  // ───────────────────────────── Buttons & hover ─────────────────────────────
  {
    slug: "shine-button",
    name: "Shine Button",
    category: "buttons",
    tags: ["button", "shine", "cta", "sweep", "glossy"],
    cls: "am-shine",
    html: `<button class="am-shine">Get started</button>`,
    css: `.am-shine {
  position: relative;
  overflow: hidden;
  padding: 12px 24px;
  border: 0;
  border-radius: 10px;
  font: 600 15px/1 system-ui, sans-serif;
  color: var(--on-c, #111);
  background: var(--c, #e4e4e7);
  cursor: pointer;
}
.am-shine::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 30%, rgb(255 255 255 / .7) 50%, transparent 70%);
  transform: translateX(-100%);
  animation: am-shine-sweep calc(2.5s * var(--d, 1)) ease-in-out infinite;
}
@keyframes am-shine-sweep {
  0%, 50% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}`,
  },
  {
    slug: "spinning-border",
    name: "Spinning Border",
    category: "buttons",
    tags: ["border", "glow", "conic", "cta", "ai"],
    cls: "am-spinborder",
    html: `<button class="am-spinborder"><span>Ask anything</span></button>`,
    css: `.am-spinborder {
  position: relative;
  overflow: hidden;
  padding: 2px;
  border: 0;
  border-radius: 12px;
  background: color-mix(in srgb, var(--c, #e4e4e7) 15%, transparent);
  cursor: pointer;
}
.am-spinborder::before {
  content: "";
  position: absolute;
  inset: -150%;
  background: conic-gradient(transparent 0 70%, var(--c, #e4e4e7) 85%, transparent 100%);
  animation: am-spinborder-rot calc(2.5s * var(--d, 1)) linear infinite;
}
.am-spinborder span {
  position: relative;
  display: block;
  padding: 12px 22px;
  border-radius: 10px;
  font: 600 15px/1 system-ui, sans-serif;
  color: var(--c, #e4e4e7);
  background: color-mix(in srgb, var(--c, #e4e4e7) 8%, var(--on-c, #111));
}
@keyframes am-spinborder-rot { to { transform: rotate(1turn); } }`,
  },
  {
    slug: "squish-button",
    name: "Squish Button",
    category: "buttons",
    tags: ["press", "click", "tactile", "button"],
    cls: "am-squish",
    html: `<button class="am-squish">Press me</button>`,
    css: `.am-squish {
  padding: 14px 26px;
  border: 0;
  border-radius: 999px;
  font: 700 15px/1 system-ui, sans-serif;
  color: var(--on-c, #111);
  background: var(--c, #e4e4e7);
  box-shadow: 0 6px 0 color-mix(in srgb, var(--c, #e4e4e7) 45%, #000);
  cursor: pointer;
  transition: transform calc(.12s * var(--d, 1)), box-shadow calc(.12s * var(--d, 1));
}
.am-squish:hover { transform: translateY(-2px); box-shadow: 0 8px 0 color-mix(in srgb, var(--c, #e4e4e7) 45%, #000); }
.am-squish:active { transform: translateY(5px) scale(.98, .94); box-shadow: 0 1px 0 color-mix(in srgb, var(--c, #e4e4e7) 45%, #000); }`,
  },
  {
    slug: "underline-grow",
    name: "Underline Grow",
    category: "buttons",
    tags: ["link", "hover", "underline", "nav"],
    cls: "am-underline",
    html: `<a class="am-underline" href="#">Hover this link</a>`,
    css: `.am-underline {
  position: relative;
  font: 600 18px/1.4 system-ui, sans-serif;
  color: var(--c, #e4e4e7);
  text-decoration: none;
}
.am-underline::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -2px;
  height: 2px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: right;
  transition: transform calc(.35s * var(--d, 1)) cubic-bezier(.6, 0, .2, 1);
}
.am-underline:hover::after,
.am-underline:focus-visible::after {
  transform: scaleX(1);
  transform-origin: left;
}`,
  },
  {
    slug: "ripple-button",
    name: "Ripple Button",
    category: "buttons",
    tags: ["ripple", "click", "material", "javascript"],
    cls: "am-ripple",
    html: `<button class="am-ripple">Click me</button>`,
    css: `.am-ripple {
  position: relative;
  overflow: hidden;
  padding: 14px 28px;
  border: 1px solid color-mix(in srgb, var(--c, #e4e4e7) 40%, transparent);
  border-radius: 10px;
  font: 600 15px/1 system-ui, sans-serif;
  color: var(--c, #e4e4e7);
  background: transparent;
  cursor: pointer;
}
.am-ripple .am-ripple-wave {
  position: absolute;
  width: 10px;
  height: 10px;
  margin: -5px 0 0 -5px;
  border-radius: 50%;
  background: var(--c, #e4e4e7);
  pointer-events: none;
  animation: am-ripple-out calc(.6s * var(--d, 1)) ease-out forwards;
}
@keyframes am-ripple-out {
  from { transform: scale(0); opacity: .35; }
  to { transform: scale(30); opacity: 0; }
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
    tags: ["arrow", "cta", "hover", "next"],
    cls: "am-nudge",
    html: `<button class="am-nudge">Continue <span aria-hidden="true">→</span></button>`,
    css: `.am-nudge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border: 1px solid color-mix(in srgb, var(--c, #e4e4e7) 30%, transparent);
  border-radius: 999px;
  font: 600 15px/1 system-ui, sans-serif;
  color: var(--c, #e4e4e7);
  background: transparent;
  cursor: pointer;
  transition: border-color calc(.2s * var(--d, 1));
}
.am-nudge span {
  display: inline-block;
  transition: transform calc(.3s * var(--d, 1)) cubic-bezier(.3, 1.6, .5, 1);
}
.am-nudge:hover { border-color: var(--c, #e4e4e7); }
.am-nudge:hover span { transform: translateX(5px); }`,
  },

  // ───────────────────────────── Micro-interactions ─────────────────────────────
  {
    slug: "checkmark-draw",
    name: "Checkmark Draw",
    category: "micro",
    tags: ["success", "done", "complete", "svg", "check"],
    cls: "am-check",
    html: `<svg class="am-check" viewBox="0 0 52 52" role="img" aria-label="Done">
  <circle cx="26" cy="26" r="24" fill="none" stroke-width="3"/>
  <path d="M15 27l7 7 15-16" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`,
    css: `.am-check {
  width: 60px;
  height: 60px;
  stroke: var(--c, #e4e4e7);
}
.am-check circle {
  stroke-dasharray: 151;
  animation: am-check-circle calc(2.4s * var(--d, 1)) cubic-bezier(.65, 0, .35, 1) infinite;
}
.am-check path {
  stroke-dasharray: 36;
  animation: am-check-tick calc(2.4s * var(--d, 1)) cubic-bezier(.65, 0, .35, 1) infinite;
}
@keyframes am-check-circle {
  0% { stroke-dashoffset: 151; }
  30%, 85% { stroke-dashoffset: 0; opacity: 1; }
  100% { stroke-dashoffset: 0; opacity: 0; }
}
@keyframes am-check-tick {
  0%, 25% { stroke-dashoffset: 36; }
  45%, 85% { stroke-dashoffset: 0; opacity: 1; }
  100% { stroke-dashoffset: 0; opacity: 0; }
}`,
  },
  {
    slug: "heart-pop",
    name: "Heart Pop",
    category: "micro",
    tags: ["like", "favorite", "heart", "toggle", "social"],
    cls: "am-heart",
    html: `<label class="am-heart">
  <input type="checkbox" aria-label="Like">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.1 5.3 3 1.7-1.9 3.2-3 5.3-3 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>
</label>`,
    css: `.am-heart {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: 56px;
  height: 56px;
  cursor: pointer;
}
.am-heart input {
  position: absolute;
  opacity: 0;
}
.am-heart svg {
  width: 36px;
  height: 36px;
  fill: transparent;
  stroke: var(--c, #e4e4e7);
  stroke-width: 1.8;
  transition: fill calc(.2s * var(--d, 1));
}
.am-heart::after {
  content: "";
  position: absolute;
  inset: 4px;
  border-radius: 50%;
  border: 2px solid #f43f5e;
  opacity: 0;
}
.am-heart input:checked + svg {
  fill: #f43f5e;
  stroke: #f43f5e;
  animation: am-heart-pop calc(.45s * var(--d, 1)) cubic-bezier(.3, 1.8, .5, 1);
}
.am-heart:has(input:checked)::after {
  animation: am-heart-burst calc(.5s * var(--d, 1)) ease-out;
}
.am-heart input:focus-visible + svg { outline: 2px solid var(--c, #e4e4e7); outline-offset: 6px; border-radius: 4px; }
@keyframes am-heart-pop {
  0% { transform: scale(.6); }
  100% { transform: scale(1); }
}
@keyframes am-heart-burst {
  from { transform: scale(.4); opacity: 1; }
  to { transform: scale(1.4); opacity: 0; }
}`,
  },
  {
    slug: "toggle-switch",
    name: "Toggle Switch",
    category: "micro",
    tags: ["switch", "toggle", "settings", "form", "checkbox"],
    cls: "am-toggle",
    html: `<label class="am-toggle">
  <input type="checkbox" checked>
  <span></span>
  Notifications
</label>`,
    css: `.am-toggle {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font: 500 15px/1 system-ui, sans-serif;
  color: var(--c, #e4e4e7);
  cursor: pointer;
}
.am-toggle input {
  position: absolute;
  opacity: 0;
}
.am-toggle span {
  position: relative;
  width: 46px;
  height: 26px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--c, #e4e4e7) 22%, transparent);
  transition: background calc(.25s * var(--d, 1));
}
.am-toggle span::after {
  content: "";
  position: absolute;
  top: 3px;
  left: 3px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgb(0 0 0 / .3);
  transition: transform calc(.3s * var(--d, 1)) cubic-bezier(.3, 1.4, .5, 1), width calc(.15s * var(--d, 1));
}
.am-toggle:active span::after { width: 26px; }
.am-toggle input:checked + span { background: #22c55e; }
.am-toggle input:checked + span::after { transform: translateX(20px); }
.am-toggle:active input:checked + span::after { transform: translateX(14px); }
.am-toggle input:focus-visible + span { outline: 2px solid var(--c, #e4e4e7); outline-offset: 3px; }`,
  },
  {
    slug: "bell-shake",
    name: "Bell Shake",
    category: "micro",
    tags: ["notification", "bell", "alert", "attention"],
    cls: "am-bell",
    html: `<span class="am-bell" role="img" aria-label="New notification">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>
  <i></i>
</span>`,
    css: `.am-bell {
  position: relative;
  display: inline-block;
  width: 40px;
  height: 40px;
}
.am-bell svg {
  width: 100%;
  height: 100%;
  fill: none;
  stroke: var(--c, #e4e4e7);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  transform-origin: 50% 8%;
  animation: am-bell-ring calc(2.5s * var(--d, 1)) ease-in-out infinite;
}
.am-bell i {
  position: absolute;
  top: 2px;
  right: 3px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #ef4444;
  box-shadow: 0 0 0 0 #ef4444;
  animation: am-bell-ping calc(2.5s * var(--d, 1)) ease-out infinite;
}
@keyframes am-bell-ring {
  0%, 50%, 100% { transform: rotate(0); }
  5% { transform: rotate(16deg); }
  10% { transform: rotate(-14deg); }
  15% { transform: rotate(10deg); }
  20% { transform: rotate(-8deg); }
  25% { transform: rotate(4deg); }
  30% { transform: rotate(0); }
}
@keyframes am-bell-ping {
  0% { box-shadow: 0 0 0 0 rgb(239 68 68 / .7); }
  40%, 100% { box-shadow: 0 0 0 10px rgb(239 68 68 / 0); }
}`,
  },
  {
    slug: "live-badge",
    name: "Live Badge",
    category: "micro",
    tags: ["live", "online", "status", "recording", "presence"],
    cls: "am-live",
    html: `<span class="am-live"><i></i>LIVE</span>`,
    css: `.am-live {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border: 1px solid color-mix(in srgb, var(--c, #e4e4e7) 25%, transparent);
  border-radius: 999px;
  font: 700 12px/1 system-ui, sans-serif;
  letter-spacing: .12em;
  color: var(--c, #e4e4e7);
}
.am-live i {
  position: relative;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #22c55e;
}
.am-live i::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: inherit;
  animation: am-live-ping calc(1.5s * var(--d, 1)) cubic-bezier(0, 0, .2, 1) infinite;
}
@keyframes am-live-ping {
  75%, 100% { transform: scale(2.6); opacity: 0; }
}`,
  },
  {
    slug: "copy-confirm",
    name: "Copy Confirm",
    category: "micro",
    tags: ["copy", "clipboard", "feedback", "icon swap", "javascript"],
    cls: "am-copy",
    html: `<button class="am-copy" aria-label="Copy">
  <svg class="am-copy-a" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>
  <svg class="am-copy-b" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>
</button>`,
    css: `.am-copy {
  position: relative;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 1px solid color-mix(in srgb, var(--c, #e4e4e7) 25%, transparent);
  border-radius: 10px;
  background: transparent;
  cursor: pointer;
}
.am-copy svg {
  grid-area: 1 / 1;
  width: 20px;
  height: 20px;
  fill: none;
  stroke: var(--c, #e4e4e7);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform calc(.3s * var(--d, 1)) cubic-bezier(.3, 1.5, .5, 1), opacity calc(.2s * var(--d, 1));
}
.am-copy-b { stroke: #22c55e !important; transform: scale(.3); opacity: 0; }
.am-copy.is-done .am-copy-a { transform: scale(.3); opacity: 0; }
.am-copy.is-done .am-copy-b { transform: scale(1); opacity: 1; }`,
    js: `let timer;
const onClick = () => {
  root.classList.add("is-done");
  clearTimeout(timer);
  timer = setTimeout(() => root.classList.remove("is-done"), 1400);
};
root.addEventListener("click", onClick);
return () => { clearTimeout(timer); root.removeEventListener("click", onClick); };`,
  },

  // ───────────────────────────── Backgrounds ─────────────────────────────
  {
    slug: "aurora",
    name: "Aurora",
    category: "backgrounds",
    tags: ["gradient", "blobs", "hero", "ambient", "glow"],
    cls: "am-aurora",
    html: `<div class="am-aurora" aria-hidden="true"><i></i><i></i><i></i></div>`,
    css: `.am-aurora {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 180px;
  overflow: hidden;
  background: #0b0b12;
}
.am-aurora i {
  position: absolute;
  width: 60%;
  aspect-ratio: 1;
  border-radius: 50%;
  filter: blur(40px);
  opacity: .75;
  animation: am-aurora-drift calc(12s * var(--d, 1)) ease-in-out infinite alternate;
}
.am-aurora i:nth-child(1) { background: #7c3aed; top: -20%; left: -10%; }
.am-aurora i:nth-child(2) { background: #06b6d4; bottom: -30%; right: -10%; animation-delay: calc(-4s * var(--d, 1)); }
.am-aurora i:nth-child(3) { background: #ec4899; top: 20%; left: 35%; width: 40%; animation-delay: calc(-8s * var(--d, 1)); }
@keyframes am-aurora-drift {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(20%, 10%) scale(1.2); }
  100% { transform: translate(-10%, 20%) scale(.9); }
}`,
  },
  {
    slug: "dot-grid-drift",
    name: "Dot Grid Drift",
    category: "backgrounds",
    tags: ["pattern", "dots", "grid", "subtle", "hero"],
    cls: "am-dotgrid",
    html: `<div class="am-dotgrid" aria-hidden="true"></div>`,
    css: `.am-dotgrid {
  width: 100%;
  height: 100%;
  min-height: 180px;
  background-image: radial-gradient(color-mix(in srgb, var(--c, #e4e4e7) 45%, transparent) 1.2px, transparent 1.4px);
  background-size: 18px 18px;
  -webkit-mask: radial-gradient(ellipse at center, #000 30%, transparent 75%);
  mask: radial-gradient(ellipse at center, #000 30%, transparent 75%);
  animation: am-dotgrid-pan calc(6s * var(--d, 1)) linear infinite;
}
@keyframes am-dotgrid-pan {
  to { background-position: 36px 18px; }
}`,
  },
  {
    slug: "starfield",
    name: "Starfield",
    category: "backgrounds",
    tags: ["stars", "space", "twinkle", "night"],
    cls: "am-stars",
    html: `<div class="am-stars" aria-hidden="true"><i></i><i></i></div>`,
    css: `.am-stars {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 180px;
  overflow: hidden;
  background: radial-gradient(ellipse at bottom, #1b2735, #090a0f);
}
.am-stars i {
  position: absolute;
  inset: 0;
  background-image:
    radial-gradient(1px 1px at 12% 22%, #fff, transparent),
    radial-gradient(1px 1px at 72% 12%, #fff, transparent),
    radial-gradient(1.5px 1.5px at 42% 62%, #fff, transparent),
    radial-gradient(1px 1px at 88% 72%, #fff, transparent),
    radial-gradient(1.5px 1.5px at 28% 86%, #fff, transparent),
    radial-gradient(1px 1px at 58% 38%, #fff, transparent),
    radial-gradient(1px 1px at 6% 58%, #fff, transparent),
    radial-gradient(1.5px 1.5px at 94% 34%, #fff, transparent);
  background-size: 200px 200px;
  animation: am-stars-twinkle calc(3s * var(--d, 1)) ease-in-out infinite alternate;
}
.am-stars i:nth-child(2) {
  background-size: 130px 130px;
  background-position: 40px 60px;
  animation-delay: calc(-1.5s * var(--d, 1));
}
@keyframes am-stars-twinkle {
  from { opacity: .3; }
  to { opacity: 1; }
}`,
  },
  {
    slug: "conic-glow",
    name: "Conic Glow",
    category: "backgrounds",
    tags: ["glow", "spotlight", "card", "rotate"],
    cls: "am-conic",
    html: `<div class="am-conic" aria-hidden="true"></div>`,
    css: `.am-conic {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 180px;
  overflow: hidden;
  background: #09090b;
}
.am-conic::before {
  content: "";
  position: absolute;
  left: 50%;
  top: 50%;
  width: 150%;
  aspect-ratio: 1;
  translate: -50% -50%;
  background: conic-gradient(from 0deg, transparent, color-mix(in srgb, var(--c, #e4e4e7) 50%, transparent), transparent 30%);
  animation: am-conic-spin calc(6s * var(--d, 1)) linear infinite;
}
.am-conic::after {
  content: "";
  position: absolute;
  inset: 1px;
  background: radial-gradient(circle at center, transparent, #09090b 70%);
}
@keyframes am-conic-spin { to { rotate: 1turn; } }`,
  },

  // ───────────────────────────── Reveals & transitions ─────────────────────────────
  {
    slug: "stagger-list",
    name: "Stagger List",
    category: "reveals",
    tags: ["list", "stagger", "entrance", "cascade"],
    cls: "am-stagger",
    html: `<ul class="am-stagger">
  <li style="--i:0">Design tokens</li>
  <li style="--i:1">Components</li>
  <li style="--i:2">Motion</li>
  <li style="--i:3">Ship it</li>
</ul>`,
    css: `.am-stagger {
  display: grid;
  gap: 6px;
  width: 180px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.am-stagger li {
  padding: 8px 12px;
  border-radius: 8px;
  font: 500 14px/1 system-ui, sans-serif;
  color: var(--c, #e4e4e7);
  background: color-mix(in srgb, var(--c, #e4e4e7) 10%, transparent);
  animation: am-stagger-in calc(3.2s * var(--d, 1)) cubic-bezier(.2, .8, .2, 1) infinite both;
  animation-delay: calc(var(--i) * .1s * var(--d, 1));
}
@keyframes am-stagger-in {
  0% { opacity: 0; transform: translateX(-14px); }
  15%, 80% { opacity: 1; transform: none; }
  95%, 100% { opacity: 0; transform: translateX(14px); }
}`,
  },
  {
    slug: "card-flip",
    name: "Card Flip",
    category: "reveals",
    tags: ["3d", "flip", "card", "hover"],
    cls: "am-cardflip",
    html: `<div class="am-cardflip" tabindex="0">
  <div class="am-cardflip-inner">
    <div class="am-cardflip-face">Hover me</div>
    <div class="am-cardflip-face am-cardflip-back">Hello 👋</div>
  </div>
</div>`,
    css: `.am-cardflip {
  width: 150px;
  height: 100px;
  perspective: 600px;
  outline: none;
}
.am-cardflip-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform calc(.6s * var(--d, 1)) cubic-bezier(.4, .2, .2, 1);
}
.am-cardflip:hover .am-cardflip-inner,
.am-cardflip:focus-visible .am-cardflip-inner { transform: rotateY(180deg); }
.am-cardflip-face {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--c, #e4e4e7) 25%, transparent);
  border-radius: 12px;
  font: 600 15px/1 system-ui, sans-serif;
  color: var(--c, #e4e4e7);
  background: color-mix(in srgb, var(--c, #e4e4e7) 8%, var(--on-c, #111));
  backface-visibility: hidden;
}
.am-cardflip-back {
  color: var(--on-c, #111);
  background: var(--c, #e4e4e7);
  transform: rotateY(180deg);
}`,
  },
  {
    slug: "curtain-reveal",
    name: "Curtain Reveal",
    category: "reveals",
    tags: ["wipe", "mask", "headline", "entrance"],
    cls: "am-curtain",
    html: `<span class="am-curtain">Unveiled</span>`,
    css: `.am-curtain {
  position: relative;
  display: inline-block;
  font: 800 32px/1.1 system-ui, sans-serif;
  color: var(--c, #e4e4e7);
  animation: am-curtain-text calc(3s * var(--d, 1)) steps(1) infinite;
}
.am-curtain::after {
  content: "";
  position: absolute;
  inset: -2px -4px;
  background: var(--c, #e4e4e7);
  transform-origin: left;
  animation: am-curtain-wipe calc(3s * var(--d, 1)) cubic-bezier(.8, 0, .2, 1) infinite;
}
@keyframes am-curtain-wipe {
  0% { transform: scaleX(0); transform-origin: left; }
  20% { transform: scaleX(1); transform-origin: left; }
  20.01% { transform-origin: right; }
  40%, 100% { transform: scaleX(0); transform-origin: right; }
}
@keyframes am-curtain-text {
  0% { color: transparent; }
  20%, 100% { color: var(--c, #e4e4e7); }
}`,
  },
  {
    slug: "zoom-fade",
    name: "Zoom Fade",
    category: "reveals",
    tags: ["modal", "pop", "dialog", "entrance", "scale"],
    cls: "am-zoomfade",
    html: `<div class="am-zoomfade">
  <strong>Saved</strong>
  <span>Your changes are live.</span>
</div>`,
    css: `.am-zoomfade {
  display: grid;
  gap: 4px;
  padding: 16px 20px;
  border: 1px solid color-mix(in srgb, var(--c, #e4e4e7) 20%, transparent);
  border-radius: 14px;
  font: 400 14px/1.3 system-ui, sans-serif;
  color: color-mix(in srgb, var(--c, #e4e4e7) 70%, transparent);
  background: color-mix(in srgb, var(--c, #e4e4e7) 6%, var(--on-c, #111));
  box-shadow: 0 20px 40px -12px rgb(0 0 0 / .5);
  animation: am-zoomfade-pop calc(3s * var(--d, 1)) cubic-bezier(.2, 1.2, .4, 1) infinite both;
}
.am-zoomfade strong { font-weight: 600; color: var(--c, #e4e4e7); }
@keyframes am-zoomfade-pop {
  0% { opacity: 0; transform: scale(.85) translateY(8px); }
  15%, 80% { opacity: 1; transform: none; }
  92%, 100% { opacity: 0; transform: scale(.96); }
}`,
  },
];
