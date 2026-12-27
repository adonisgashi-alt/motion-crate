// Canvas loaders: each one has several modes and glides from one mode into the next.
// They share a small engine (ENGINE_HEAD / ENGINE_TAIL) that is copied into every export,
// so each loader still works on its own. Every setting is a CSS variable on the root element.
(function () {
  const R = (key, label, min, max, step, def, unit, desc, extra) => ({ type: "range", key, label, min, max, step, default: def, unit: unit || "", desc, ...extra });
  const SEG = (key, label, options, def, desc, extra) => ({ type: options.length > 3 ? "select" : "segment", key, label, options, default: def, desc, ...extra });
  const opt = (id, label, value) => ({ id, label, value: value === undefined ? id : value });
  const MODE = (modes, desc) => SEG("mode", "Mode", modes.map(([id, label]) => opt(id, label)), modes[0][0], desc);
  const SIZE = (def) => R("size", "Size", 64, 240, 2, def, "px", "Width and height of the loader.");

  const css = (cls, def) => `.${cls} {
  display: grid;
  place-items: center;
  width: var(--size, ${def}px);
  height: var(--size, ${def}px);
}
.${cls} canvas {
  display: block;
}`;

  // ── Shared engine ────────────────────────────────────────────────────
  // Draws on a canvas sized to --size, reads settings from CSS variables a few
  // times a second, eases between modes, and coasts to a stop when paused.
  const ENGINE_HEAD = `// Canvas engine: settings come from CSS variables on the root element.
const canvas = document.createElement("canvas");
canvas.setAttribute("aria-hidden", "true");
root.append(canvas);
const ctx = canvas.getContext("2d");
const style = getComputedStyle(root);
const num = (name, fallback) => {
  const v = parseFloat(style.getPropertyValue(name));
  return Number.isFinite(v) ? v : fallback;
};
const word = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
const host = root.getRootNode().host || root;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => (x = clamp(x), x * x * (3 - 2 * x));
const lerp = (a, b, t) => a + (b - a) * t;
const fract = (x) => x - Math.floor(x);
const hash = (n) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
const dot = (x, y, r) => {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, TAU);
  ctx.fill();
};
let S, W = 0, H = 0, dpr = 1, key = "", clock = 0, pace = 1, last = 0, readAt = -1e9;
let mode, prev, blend = 1, raf, painted = false;
// A color as [r, g, b], and back to a CSS color with some opacity.
const rgb = (c) => {
  ctx.fillStyle = c;
  const v = String(ctx.fillStyle);
  return v[0] === "#" ? [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) : v.match(/[\d.]+/g).slice(0, 3).map(Number);
};
const rgba = (c, a) => "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + clamp(a) + ")";
// Blend a per-mode value from the previous mode into the current one.
const mix = (f) => (blend >= 1 ? f(mode) : lerp(f(prev), f(mode), smooth(blend)));
`;

  const ENGINE_TAIL = `
function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  if (now - readAt > 150) {
    readAt = now;
    S = read();
    const next = JSON.stringify(S);
    if (next !== key) (key = next), (painted = false);
    if (S.mode !== mode) {
      prev = mode === undefined ? S.mode : mode;
      mode = S.mode;
      blend = prev === mode ? 1 : 0;
    }
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const h = S.height || S.size;
    if (S.size !== W || h !== H || canvas.width !== Math.round(S.size * dpr)) {
      (W = S.size), (H = h);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      painted = false;
    }
  }
  const stopped = host.classList.contains("paused") || (reduced.matches && !host.hasAttribute("data-play"));
  pace += ((stopped ? 0 : 1) - pace) * Math.min(1, dt * 5);
  if (stopped && pace < 0.01 && painted && blend >= 1) return;
  const step = (dt * pace) / Math.max(0.1, num("--d", 1));
  clock += step;
  blend = Math.min(1, blend + dt / 0.7);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = ctx.strokeStyle = word("--c", "#e4e4e7");
  ctx.globalAlpha = 1;
  draw(clock, step);
  painted = true;
}
raf = requestAnimationFrame(frame);
return () => {
  cancelAnimationFrame(raf);
  canvas.remove();
};`;

  const loader = (o) => ({
    category: "loaders",
    canvas: true,
    html: () => `<div class="${o.cls}" role="status" aria-label="${o.label || "Loading"}"></div>`,
    css: o.css || css(o.cls, o.size),
    ...o,
    params: [MODE(o.modes, o.modeDesc), o.sizeParam || SIZE(o.size), ...o.params],
    js: ENGINE_HEAD + "\n" + o.body.trim() + "\n" + ENGINE_TAIL,
  });

  const LOADERS = [
    // ── Dot Sphere ─────────────────────────────────────────────────────
    loader({
      slug: "dot-sphere",
      name: "Dot Sphere",
      description: "A globe of dots in real 3D. Six modes: spin, scan, ripple, pinch, radar and twist, each gliding into the next.",
      tags: ["3d", "globe", "sphere", "dots", "canvas", "thinking"],
      cls: "am-sphere",
      size: 132,
      modes: [["spin", "Spin"], ["scan", "Scan"], ["ripple", "Ripple"], ["pinch", "Pinch"], ["radar", "Radar"], ["twist", "Twist"]],
      modeDesc: "What the globe does. Switching glides from one mode into the next.",
      params: [
        SEG("pattern", "Pattern", [opt("rings", "Rings"), opt("fibonacci", "Scatter")], "rings", "Dots in neat rows, or spread evenly like seeds."),
        R("rows", "Density", 6, 20, 1, 12, "", "Rows of dots from pole to pole."),
        R("dot", "Dot size", 1, 5, 0.1, 2.4, "px", "Diameter of the front dots. Back dots shrink."),
        R("tilt", "Tilt", 0, 45, 1, 18, "deg", "Leans the top toward you."),
        R("back", "Back opacity", 0, 1, 0.01, 0.16, "", "How visible the far side is."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 132), mode: word("--mode", "spin"), pattern: word("--pattern", "rings"),
    rows: Math.round(num("--rows", 12)), dot: num("--dot", 2.4), tilt: num("--tilt", 18), back: num("--back", 0.16),
  };
}
let pts = [], built = "", spin = 0;
function build() {
  if (built === S.pattern + S.rows) return;
  built = S.pattern + S.rows;
  pts = [];
  if (S.pattern === "fibonacci") {
    const n = Math.round(S.rows * S.rows * 1.4);
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n;
      pts.push({ y, lon: i * 2.399963, row: (1 - y) / 2 });
    }
  } else {
    for (let r = 0; r < S.rows; r++) {
      const lat = Math.PI * ((r + 0.5) / S.rows - 0.5);
      const ring = Math.max(1, Math.round(S.rows * 2 * Math.cos(lat)));
      for (let j = 0; j < ring; j++) pts.push({ y: -Math.sin(lat), lon: (TAU * (j + (r % 2) / 2)) / ring, row: r / (S.rows - 1) });
    }
  }
}
const RATE = { spin: 0.2, scan: 0.05, ripple: 0.07, pinch: 0.08, radar: 0.02, twist: 0.1 };
// Per dot and mode: [push outward, brightness, squeeze toward the axis, extra turn]
function shape(m, p, t) {
  switch (m) {
    case "scan": {
      const k = Math.exp(-(((p.y - (1.3 - fract(t * 0.42) * 2.6)) / 0.16) ** 2));
      return [1 + 0.08 * k, 0.38 + 0.62 * k, 1, 0];
    }
    case "ripple": {
      const k = Math.max(0, Math.sin(TAU * (t * 0.75 - p.row * 0.9))) ** 6;
      return [1 + 0.2 * k, 0.5 + 0.5 * k, 1, 0];
    }
    case "pinch": {
      const c = fract(t * 0.42);
      const k = Math.exp(-(((Math.abs(p.y) - (1 - c)) / 0.22) ** 2)) * Math.sin(Math.PI * c);
      return [1, 0.6 + 0.4 * k, 1 - 0.5 * k, 0];
    }
    case "radar": {
      const d = fract((t * 0.45 * TAU - p.lon - spin) / TAU);
      const k = Math.exp(-d * 9);
      return [1 + 0.06 * k, 0.32 + 0.68 * k, 1, 0];
    }
    case "twist":
      return [1, 1, 1, Math.sin(TAU * t * 0.3) * p.y * 0.3];
    default:
      return [1, 1, 1, 0];
  }
}
function draw(t, dt) {
  build();
  spin += dt * TAU * mix((m) => RATE[m] ?? 0.2);
  const c = W / 2, rad = (W / 2 - S.dot) / 1.22;
  const tilt = (S.tilt * Math.PI) / 180, ct = Math.cos(tilt), st = Math.sin(tilt);
  for (const p of pts) {
    let v = shape(mode, p, t);
    if (blend < 1) {
      const a = shape(prev, p, t), e = smooth(blend);
      v = v.map((x, i) => lerp(a[i], x, e));
    }
    const ring = Math.sqrt(Math.max(0, 1 - p.y * p.y)) * v[2] * v[0];
    const lon = p.lon + spin + v[3] * TAU;
    const x = ring * Math.cos(lon), z = ring * Math.sin(lon), y = p.y * v[0];
    const y2 = y * ct - z * st, z2 = z * ct + y * st;
    const depth = (z2 / v[0] + 1) / 2;
    ctx.globalAlpha = clamp(lerp(S.back, 1, depth) * v[1]);
    dot(c + x * rad, c - y2 * rad, (S.dot / 2) * (0.45 + 0.55 * depth));
  }
}`,
    }),

    // ── Dot Matrix ─────────────────────────────────────────────────────
    loader({
      slug: "dot-matrix",
      name: "Dot Matrix",
      description: "A square sheet of dots that ripples, sweeps, rains, reads, spirals, shimmers and fills, with smooth hand-offs between modes.",
      tags: ["grid", "matrix", "dots", "canvas", "ripple", "rain"],
      cls: "am-matrix",
      size: 120,
      modes: [["ripple", "Ripple"], ["sweep", "Sweep"], ["rain", "Rain"], ["read", "Read"], ["spiral", "Spiral"], ["shimmer", "Shimmer"], ["fill", "Fill"]],
      modeDesc: "What runs across the sheet. Switching glides from one mode into the next.",
      params: [
        R("count", "Dots per row", 4, 16, 1, 9, "", "The sheet is this many dots square."),
        R("dot", "Dot size", 1, 8, 0.1, 3, "px", "Resting dot size."),
        R("grow", "Grow", 1, 3, 0.05, 1.8, "", "How much a lit dot grows."),
        R("dim", "Resting opacity", 0, 1, 0.01, 0.22, "", "Opacity of an unlit dot."),
        SEG("shape", "Shape", [opt("round", "Round"), opt("square", "Square")], "round", "Shape of each dot."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 120), mode: word("--mode", "ripple"), n: Math.round(num("--count", 9)),
    dot: num("--dot", 3), grow: num("--grow", 1.8), dim: num("--dim", 0.22), shape: word("--shape", "round"),
  };
}
let order = [], shuffled = [], builtN = 0;
function build() {
  if (builtN === S.n) return;
  builtN = S.n;
  const n = S.n;
  // Spiral order, from the outer edge to the middle.
  order = new Array(n * n);
  let top = 0, left = 0, bottom = n - 1, right = n - 1, k = 0;
  while (top <= bottom && left <= right) {
    for (let i = left; i <= right; i++) order[top * n + i] = k++;
    for (let j = top + 1; j <= bottom; j++) order[j * n + right] = k++;
    if (top < bottom) for (let i = right - 1; i >= left; i--) order[bottom * n + i] = k++;
    if (left < right) for (let j = bottom - 1; j > top; j--) order[j * n + left] = k++;
    top++, left++, bottom--, right--;
  }
  shuffled = Array.from({ length: n * n }, (_, i) => i).sort((a, b) => hash(a) - hash(b));
  shuffled = shuffled.reduce((rank, cell, i) => ((rank[cell] = i), rank), []);
}
const tail = (head, idx, len) => (head - idx >= 0 ? Math.exp(-(head - idx) / len) : 0);
// How lit one dot is (0–1) in a mode.
function lit(m, i, j, t) {
  const n = S.n, total = n * n, u = i / (n - 1), v = j / (n - 1);
  switch (m) {
    case "sweep":
      return Math.max(0, Math.sin(TAU * (t * 0.6 - (u + v) * 0.4))) ** 4;
    case "rain": {
      const head = fract(t * (0.35 + 0.35 * hash(i + 1)) + hash(i + 40)) * 1.8 - 0.4;
      const d = head - v;
      return d >= 0 ? Math.exp(-d * 5) : Math.exp(-((d * 18) ** 2));
    }
    case "read": {
      const head = fract(t * 0.18) * (total + n * 2);
      return Math.max(tail(head, j * n + i, 2.2), head > j * n + i ? 0.18 * Math.exp(-(head - j * n - i) / (n * 1.5)) : 0);
    }
    case "spiral":
      return tail(fract(t * 0.22) * (total + 10), order[j * n + i], 4);
    case "shimmer":
      return (0.5 + 0.5 * Math.sin(TAU * (t * 0.45 + hash(j * n + i)))) ** 3;
    case "fill": {
      const c = fract(t * 0.16), r = shuffled[j * n + i];
      return c < 0.5 ? smooth(c * 2 * (total + 4) - r) : 1 - smooth((c - 0.5) * 2 * (total + 4) - r);
    }
    default: {
      const d = Math.hypot(u - 0.5, v - 0.5) / 0.7071;
      return Math.exp(-(((d - (fract(t * 0.5) * 1.5 - 0.25)) / 0.13) ** 2));
    }
  }
}
function draw(t) {
  build();
  const n = S.n, pad = (S.dot * S.grow) / 2 + 1, gap = (W - pad * 2) / (n - 1);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = clamp(mix((m) => lit(m, i, j, t)));
      const s = S.dot * lerp(1, S.grow, k);
      const x = pad + i * gap, y = pad + j * gap;
      ctx.globalAlpha = lerp(S.dim, 1, k);
      if (S.shape === "square") ctx.fillRect(x - s / 2, y - s / 2, s, s);
      else dot(x, y, s / 2);
    }
}`,
    }),

    // ── Dot Disc ───────────────────────────────────────────────────────
    loader({
      slug: "dot-disc",
      name: "Dot Disc",
      description: "A round field of dots: pulse, radar, heartbeat, vortex, swirl and ping. The swirl mode bends the whole field like a whirlpool.",
      tags: ["circle", "radar", "dots", "canvas", "heartbeat", "vortex"],
      cls: "am-disc",
      size: 128,
      modes: [["pulse", "Pulse"], ["radar", "Radar"], ["heartbeat", "Heartbeat"], ["vortex", "Vortex"], ["swirl", "Swirl"], ["ping", "Ping"]],
      modeDesc: "What moves through the disc. Switching glides from one mode into the next.",
      params: [
        R("count", "Density", 5, 17, 1, 11, "", "Dots across the middle of the disc."),
        R("dot", "Dot size", 1, 6, 0.1, 2.6, "px", "Resting dot size."),
        R("grow", "Grow", 1, 3, 0.05, 1.7, "", "How much a lit dot grows."),
        R("dim", "Resting opacity", 0, 1, 0.01, 0.2, "", "Opacity of an unlit dot."),
        R("arms", "Vortex arms", 1, 6, 1, 3, "", "Spiral arms in vortex mode."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 128), mode: word("--mode", "pulse"), n: Math.round(num("--count", 11)),
    dot: num("--dot", 2.6), grow: num("--grow", 1.7), dim: num("--dim", 0.2), arms: Math.round(num("--arms", 3)),
  };
}
let pts = [], builtN = 0;
function build() {
  if (builtN === S.n) return;
  builtN = S.n;
  pts = [];
  const h = (S.n - 1) / 2;
  for (let j = -h; j <= h + 0.01; j++) {
    const row = Math.round(j + h) % 2 ? 0.5 : 0;
    for (let i = -h - 1; i <= h + 1.01; i++) {
      const x = (i + row) / h, y = (j * 0.866 * 1.155) / h;
      const r = Math.hypot(x, y);
      if (r <= 0.97) pts.push({ x, y, r, a: Math.atan2(y, x) });
    }
  }
}
// Per dot and mode: [how lit, how far it is turned around the middle]
function look(m, p, t) {
  switch (m) {
    case "radar":
      return [Math.exp(-fract((t * 0.5 * TAU - p.a) / TAU) * 6) * (0.4 + 0.6 * p.r), 0];
    case "heartbeat": {
      const c = fract(t * 0.7) - p.r * 0.14;
      return [(Math.exp(-(((c - 0.04) / 0.05) ** 2)) + 0.65 * Math.exp(-(((c - 0.24) / 0.05) ** 2))) * (1 - 0.6 * p.r), 0];
    }
    case "vortex":
      return [(0.5 + 0.5 * Math.sin(S.arms * p.a + p.r * 7 - t * TAU * 0.5)) ** 3 * (0.3 + 0.7 * p.r), 0];
    case "swirl":
      return [0.25 + 0.55 * (1 - p.r) ** 2, Math.sin(TAU * t * 0.28) * (1 - p.r) ** 1.5 * 1.6];
    case "ping": {
      const c = fract(t * 0.38);
      if (c < 0.45) return [Math.exp(-(((p.r - c / 0.45) / 0.12) ** 2)), 0];
      if (c > 0.55) return [0.55 * Math.exp(-(((p.r - (1 - (c - 0.55) / 0.45)) / 0.12) ** 2)), 0];
      return [0, 0];
    }
    default:
      return [Math.exp(-(((p.r - (fract(t * 0.5) * 1.4 - 0.2)) / 0.14) ** 2)), 0];
  }
}
function draw(t) {
  build();
  const c = W / 2, rad = W / 2 - (S.dot * S.grow) / 2 - 1, e = smooth(blend);
  for (const p of pts) {
    let [k, turn] = look(mode, p, t);
    if (blend < 1) {
      const a = look(prev, p, t);
      k = lerp(a[0], k, e), turn = lerp(a[1], turn, e);
    }
    k = clamp(k);
    const ang = p.a + turn, x = c + Math.cos(ang) * p.r * rad, y = c + Math.sin(ang) * p.r * rad;
    ctx.globalAlpha = lerp(S.dim, 1, k);
    dot(x, y, (S.dot * lerp(1, S.grow, k)) / 2);
  }
}`,
    }),

    // ── Wobble Rings ───────────────────────────────────────────────────
    loader({
      slug: "wobble-rings",
      name: "Wobble Rings",
      description: "Concentric rings bent by soft, looping noise. Drift, speak, transmit, receive, breathe or tremble, like a voice assistant listening.",
      tags: ["rings", "noise", "voice", "canvas", "organic", "ai"],
      cls: "am-wobble",
      size: 132,
      label: "Thinking",
      modes: [["drift", "Drift"], ["speak", "Speak"], ["transmit", "Transmit"], ["receive", "Receive"], ["breathe", "Breathe"], ["tremble", "Tremble"]],
      modeDesc: "How the rings move. Switching glides from one mode into the next.",
      params: [
        R("lines", "Rings", 1, 7, 1, 4, "", "Number of rings."),
        R("stroke", "Line width", 0.5, 4, 0.1, 1.2, "px", "Thickness of each ring."),
        R("amp", "Wobble", 0, 20, 0.5, 7, "px", "How far the noise bends the outer ring."),
        R("bumps", "Bumps", 2, 8, 1, 3, "", "Swells around each ring. Low is soft, high is rippled."),
        R("spread", "Spread", 0, 2, 0.05, 0.5, "", "How differently each ring moves."),
        R("gap", "Ring gap", 1, 16, 0.5, 5, "px", "Space between rings."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 132), mode: word("--mode", "drift"), lines: Math.round(num("--lines", 4)), stroke: num("--stroke", 1.2),
    amp: num("--amp", 7), bumps: Math.round(num("--bumps", 3)), spread: num("--spread", 0.5), gap: num("--gap", 5),
  };
}
let flow = 0;
const RATE = { drift: 0.6, speak: 1.4, transmit: 0.5, receive: 0.5, breathe: 0.35, tremble: 3 };
// Per ring and mode: [wobble strength, radius as a share of the largest, opacity]
function ring(m, i, n, t) {
  const rest = 1 - (i * S.gap) / (W / 2.4), fade = n > 1 ? lerp(1, 0.35, i / (n - 1)) : 1;
  switch (m) {
    case "speak": {
      const env = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(TAU * t * 1.6)) * (0.5 + 0.5 * Math.sin(TAU * t * 0.45 + 1));
      return [0.4 + 1.6 * env, rest, fade];
    }
    case "transmit":
    case "receive": {
      let u = fract(t * 0.32 + i / n);
      if (m === "receive") u = 1 - u;
      return [0.6, 0.2 + 0.8 * u, Math.sin(Math.PI * u) ** 1.2];
    }
    case "breathe":
      return [0.35, rest * (1 + 0.06 * Math.sin(TAU * t * 0.35 - i * 0.6)), fade];
    case "tremble":
      return [0.55, rest, fade];
    default:
      return [1, rest, fade];
  }
}
function draw(t, dt) {
  flow += dt * mix((m) => RATE[m] ?? 0.6);
  const n = S.lines, c = W / 2, big = W / 2 - S.amp * 2 - S.stroke, f = S.bumps, e = smooth(blend);
  ctx.lineWidth = S.stroke;
  ctx.lineJoin = "round";
  for (let i = 0; i < n; i++) {
    let v = ring(mode, i, n, t);
    if (blend < 1) {
      const a = ring(prev, i, n, t);
      v = v.map((x, k) => lerp(a[k], x, e));
    }
    const ph = i * S.spread * 2.1, amp = S.amp * v[0] * (0.45 + 0.55 * v[1]);
    ctx.globalAlpha = clamp(v[2]);
    ctx.beginPath();
    for (let s = 0; s <= 128; s++) {
      const a = (s / 128) * TAU;
      const noise = 0.55 * Math.sin(f * a + flow * 2.3 + ph) + 0.3 * Math.sin((f + 1) * a - flow * 3.1 + ph * 1.7) + 0.15 * Math.sin((f + 3) * a + flow * 1.7 - ph * 0.6);
      const r = big * v[1] + amp * noise;
      s ? ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r) : ctx.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.stroke();
  }
}`,
    }),

    // ── Split Rings ────────────────────────────────────────────────────
    loader({
      slug: "split-rings",
      name: "Split Rings",
      description: "Concentric rings cut into arcs. Spin together, counter-rotate, step like a combination lock, gather, breathe or fill.",
      tags: ["rings", "arcs", "spinner", "canvas", "lock"],
      cls: "am-split",
      size: 120,
      modes: [["spin", "Spin"], ["counter", "Counter"], ["lock", "Lock"], ["gather", "Gather"], ["breathe", "Breathe"], ["fill", "Fill"]],
      modeDesc: "How the rings turn. Switching glides from one mode into the next.",
      params: [
        R("lines", "Rings", 1, 6, 1, 3, "", "Number of rings."),
        R("cuts", "Cuts", 1, 6, 1, 3, "", "Arcs per ring."),
        R("cut", "Cut size", 4, 90, 1, 28, "deg", "Width of each gap."),
        R("stroke", "Line width", 0.5, 6, 0.1, 2, "px", "Thickness of each ring."),
        R("gap", "Ring gap", 2, 20, 0.5, 8, "px", "Space between rings."),
        SEG("cap", "Ends", [opt("round", "Round"), opt("butt", "Flat")], "round", "Shape of each arc's ends."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 120), mode: word("--mode", "spin"), lines: Math.round(num("--lines", 3)), cuts: Math.round(num("--cuts", 3)),
    cut: num("--cut", 28), stroke: num("--stroke", 2), gap: num("--gap", 8), cap: word("--cap", "round"),
  };
}
const turned = [];
function rate(m, i) {
  if (m === "spin") return 0.28 * (1 - i * 0.1);
  if (m === "counter") return 0.32 * (i % 2 ? -1 : 1) * (1 - i * 0.08);
  if (m === "gather" || m === "breathe") return 0.08 * (i % 2 ? -1 : 1);
  return 0;
}
// Per ring and mode: [extra turn, arc length share, radius share, filled share, opacity]
function ring(m, i, t) {
  const seg = 1 / S.cuts;
  switch (m) {
    case "lock": {
      const s = t * 0.55 - i * 0.18;
      return [(((Math.floor(s) + smooth(fract(s) * 1.7)) * seg * (i % 2 ? -1 : 1)) % seg), 1, 1, 1, 1];
    }
    case "gather":
      return [0, 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(TAU * (t * 0.45 - i * 0.15))), 1, 1, 1];
    case "breathe":
      return [0, 1, 1 + 0.1 * Math.sin(TAU * t * 0.45 - i * 0.7), 1, 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(TAU * t * 0.45 - i * 0.7))];
    case "fill": {
      const c = fract(t * 0.3 - i * 0.07);
      return [0, 1, 1, smooth(c / 0.65), c < 0.8 ? 1 : 1 - smooth((c - 0.8) / 0.2)];
    }
    default:
      return [0, 1, 1, 1, 1];
  }
}
function draw(t, dt) {
  const c = W / 2, e = smooth(blend), seg = TAU / S.cuts, cut = (S.cut * Math.PI) / 180;
  ctx.lineWidth = S.stroke;
  ctx.lineCap = S.cap;
  for (let i = 0; i < S.lines; i++) {
    turned[i] = (turned[i] || 0) + dt * TAU * mix((m) => rate(m, i));
    let v = ring(mode, i, t);
    if (blend < 1) {
      const a = ring(prev, i, t);
      v = v.map((x, k) => lerp(a[k], x, e));
    }
    const r = (W / 2 - S.stroke - 6 - i * (S.gap + S.stroke)) * v[2];
    if (r <= 1) continue;
    const capPad = S.cap === "round" ? S.stroke / r : 0;
    const arc = Math.max(0, (seg - cut - capPad) * v[1]);
    const base = turned[i] + v[0] * TAU - Math.PI / 2;
    ctx.globalAlpha = clamp(v[4]);
    for (let k = 0; k < S.cuts; k++) {
      const from = k * seg + (seg - arc) / 2;
      const visible = clamp(v[3] * TAU - from, 0, arc);
      if (visible <= 0.001) continue;
      ctx.beginPath();
      ctx.arc(c, c, r, base + from, base + from + visible);
      ctx.stroke();
    }
  }
}`,
    }),

    // ── Tick Ring ──────────────────────────────────────────────────────
    loader({
      slug: "tick-ring",
      name: "Tick Ring",
      description: "A watch-face ring of ticks. A sweeping comet, twin heads, a ping out and back, a blooming flower, a fill and a token stream.",
      tags: ["ring", "bars", "ticks", "canvas", "clock", "progress"],
      cls: "am-ticks",
      size: 128,
      modes: [["sweep", "Sweep"], ["twin", "Twin"], ["ping", "Ping"], ["bloom", "Bloom"], ["fill", "Fill"], ["stream", "Stream"]],
      modeDesc: "What runs around the ring. Switching glides from one mode into the next.",
      params: [
        R("bars", "Ticks", 12, 72, 1, 40, "", "Number of ticks."),
        R("length", "Length", 2, 24, 0.5, 9, "px", "Resting length of each tick."),
        R("width", "Thickness", 0.5, 5, 0.1, 1.8, "px", "Thickness of each tick."),
        R("extend", "Reach", 0, 24, 0.5, 9, "px", "How much a lit tick grows."),
        R("dim", "Resting opacity", 0, 1, 0.01, 0.25, "", "Opacity of an unlit tick."),
        SEG("dir", "Grow", [opt("out", "Outward", "1"), opt("in", "Inward", "-1")], "out", "Which way a lit tick grows."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 128), mode: word("--mode", "sweep"), bars: Math.round(num("--bars", 40)), length: num("--length", 9),
    width: num("--width", 1.8), extend: num("--extend", 9), dim: num("--dim", 0.25), dir: num("--dir", 1),
  };
}
// How lit one tick is (0–1). u runs clockwise from 12 o'clock.
function lit(m, u, t, i) {
  switch (m) {
    case "twin":
      return Math.exp(-fract((t * 0.4 - u) * 2) * 6);
    case "ping": {
      const c = fract(t * 0.4), a = Math.min(u, 1 - u) * 2;
      if (c < 0.42) return Math.exp(-(((a - c / 0.42) / 0.07) ** 2));
      if (c > 0.52) return 0.6 * Math.exp(-(((a - (1 - (c - 0.52) / 0.42)) / 0.07) ** 2));
      return 0;
    }
    case "bloom":
      return (0.5 + 0.5 * Math.sin(TAU * (u * 4 - t * 0.45))) ** 2;
    case "fill": {
      const c = fract(t * 0.25), edge = Math.min(1, c / 0.7);
      const head = Math.exp(-(((u - edge) * 30) ** 2)) * (c < 0.7 ? 1 : 0);
      return Math.max(head, smooth((edge - u) * 40) * 0.75) * (c < 0.88 ? 1 : 1 - smooth((c - 0.88) / 0.12));
    }
    case "stream": {
      let k = 0;
      for (let h = 0; h < 4; h++) k = Math.max(k, Math.exp(-fract(t * (0.3 + 0.25 * hash(h)) + hash(h + 9) - u) * 14));
      return k;
    }
    default:
      return Math.exp(-fract(t * 0.55 - u) * 7);
  }
}
function draw(t) {
  const c = W / 2, n = S.bars, inner = W / 2 - S.length - S.extend - S.width;
  ctx.lineWidth = S.width;
  ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const u = i / n, k = clamp(mix((m) => lit(m, u, t, i)));
    const a = u * TAU - Math.PI / 2, cos = Math.cos(a), sin = Math.sin(a);
    const grow = S.extend * k;
    const r0 = S.dir > 0 ? inner : inner + S.extend - grow;
    const r1 = S.dir > 0 ? inner + S.length + grow : inner + S.extend + S.length;
    ctx.globalAlpha = lerp(S.dim, 1, k);
    ctx.beginPath();
    ctx.moveTo(c + cos * r0, c + sin * r0);
    ctx.lineTo(c + cos * r1, c + sin * r1);
    ctx.stroke();
  }
}`,
    }),

    // ── Voice Bars ─────────────────────────────────────────────────────
    loader({
      slug: "voice-bars",
      name: "Voice Bars",
      description: "A row of rounded bars: a speaking voice, a marching wave, a bounce, a scanner, two crossing waves, an equalizer and a calm breath.",
      tags: ["bars", "audio", "voice", "equalizer", "canvas", "wave"],
      cls: "am-voice",
      size: 128,
      modes: [["voice", "Voice"], ["march", "March"], ["bounce", "Bounce"], ["scan", "Scan"], ["cross", "Cross"], ["equalizer", "Equalizer"], ["breathe", "Breathe"]],
      modeDesc: "How the bars move. Switching glides from one mode into the next.",
      params: [
        R("bars", "Bars", 3, 24, 1, 9, "", "Number of bars."),
        R("width", "Bar width", 1, 14, 0.5, 5, "px", "Width of each bar. Shrinks to fit if needed."),
        R("gap", "Gap", 0, 14, 0.5, 5, "px", "Space between bars."),
        R("low", "Min height", 1, 60, 1, 8, "px", "Height of a resting bar."),
        R("high", "Max height", 10, 200, 1, 64, "px", "Height at the peak."),
        SEG("align", "Align", [opt("center", "Center", "0.5"), opt("bottom", "Bottom", "1")], "center", "Grow from the middle or from the floor."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 128), mode: word("--mode", "voice"), bars: Math.round(num("--bars", 9)), width: num("--width", 5),
    gap: num("--gap", 5), low: num("--low", 8), high: num("--high", 64), align: num("--align", 0.5),
  };
}
const eq = (i, t) => {
  const s = t * 2.6 + i * 17.3, a = hash(Math.floor(s) + i * 0.37), b = hash(Math.floor(s) + 1 + i * 0.37);
  return lerp(a, b, smooth(fract(s)));
};
// Per bar and mode: [height (0–1), opacity]
function bar(m, i, u, t) {
  const middle = Math.sin(Math.PI * (0.12 + 0.76 * u));
  switch (m) {
    case "march":
      return [0.5 + 0.5 * Math.sin(TAU * (t * 0.7 - u * 0.85)), 1];
    case "bounce": {
      const d = fract(t * 0.42) * 1.6 - u;
      const k = d > 0 && d < 0.4 ? Math.sin((Math.PI * d) / 0.4) ** 2 : 0;
      return [k, 0.35 + 0.65 * k];
    }
    case "scan": {
      const h = 0.5 - 0.5 * Math.cos(TAU * t * 0.32), k = Math.exp(-(((u - h) / 0.14) ** 2));
      return [0.12 + 0.35 * k, 0.25 + 0.75 * k];
    }
    case "cross": {
      const d = fract(t * 0.45) * 1.5 - 0.25;
      const k = Math.max(Math.exp(-(((u - d) / 0.11) ** 2)), Math.exp(-(((1 - u - d) / 0.11) ** 2)));
      return [k, 0.35 + 0.65 * k];
    }
    case "equalizer":
      return [eq(i, t) ** 1.4 * (0.45 + 0.55 * middle), 1];
    case "breathe":
      return [0.18 + 0.22 * (0.5 + 0.5 * Math.sin(TAU * t * 0.35 - Math.abs(u - 0.5) * 2)), 0.7];
    default: {
      const k = 0.5 * Math.sin(TAU * (t * 1.05 + hash(i))) + 0.3 * Math.sin(TAU * (t * 1.9 + hash(i + 3) * 2)) + 0.2 * Math.sin(TAU * (t * 3.1 + i * 0.7));
      return [middle * (0.5 + 0.5 * k), 1];
    }
  }
}
function draw(t) {
  const n = S.bars, total = n * S.width + (n - 1) * S.gap, fit = Math.min(1, (W - 4) / total);
  const w = S.width * fit, g = S.gap * fit, x0 = (W - (n * w + (n - 1) * g)) / 2;
  const high = Math.min(S.high, W - 4), e = smooth(blend);
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 0.5;
    let v = bar(mode, i, u, t);
    if (blend < 1) {
      const a = bar(prev, i, u, t);
      v = [lerp(a[0], v[0], e), lerp(a[1], v[1], e)];
    }
    const h = lerp(S.low, high, clamp(v[0]));
    const y = S.align >= 1 ? W - 2 - h : W / 2 - h / 2;
    ctx.globalAlpha = clamp(v[1]);
    ctx.beginPath();
    ctx.roundRect(x0 + i * (w + g), y, w, h, Math.min(w / 2, h / 2));
    ctx.fill();
  }
}`,
    }),

    // ── Dot Torus ──────────────────────────────────────────────────────
    loader({
      slug: "dot-torus",
      name: "Dot Torus",
      description: "A donut of dots in 3D. Tumble it, let dots flow along the tube, coil them around it, or send a pulse through the ring.",
      tags: ["3d", "torus", "donut", "dots", "canvas"],
      cls: "am-torus",
      size: 136,
      modes: [["tumble", "Tumble"], ["flow", "Flow"], ["coil", "Coil"], ["pulse", "Pulse"]],
      modeDesc: "How the torus moves. Switching glides from one mode into the next.",
      params: [
        R("ring", "Ring dots", 12, 48, 1, 28, "", "Dots around the big ring."),
        R("tube", "Tube dots", 4, 16, 1, 9, "", "Dots around the tube."),
        R("thick", "Thickness", 0.15, 0.6, 0.01, 0.34, "", "Tube size compared to the ring."),
        R("dot", "Dot size", 1, 5, 0.1, 2.2, "px", "Diameter of the front dots."),
        R("back", "Back opacity", 0, 1, 0.01, 0.14, "", "How visible the far side is."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 136), mode: word("--mode", "tumble"), ring: Math.round(num("--ring", 28)), tube: Math.round(num("--tube", 9)),
    thick: num("--thick", 0.34), dot: num("--dot", 2.2), back: num("--back", 0.14),
  };
}
let ax = 0, ay = 0, flowU = 0, flowV = 0;
// Turn rates per mode: [around x, around y, along the ring, around the tube]
const RATES = { tumble: [0.1, 0.16, 0, 0], flow: [0, 0.04, 0.1, 0], coil: [0, 0.05, 0.03, 0.22], pulse: [0.02, 0.07, 0, 0] };
function draw(t, dt) {
  const r4 = (k) => mix((m) => (RATES[m] || RATES.tumble)[k]);
  ax += dt * TAU * r4(0), ay += dt * TAU * r4(1), flowU += dt * TAU * r4(2), flowV += dt * TAU * r4(3);
  const pulse = mix((m) => (m === "pulse" ? 1 : 0));
  const big = 1, small = S.thick, scale = (W / 2 - S.dot * 1.5) / (big + small * 1.4);
  const tx = 1.05 + ax, cx = Math.cos(tx), sx = Math.sin(tx), cy = Math.cos(ay), sy = Math.sin(ay), c = W / 2;
  for (let i = 0; i < S.ring; i++) {
    const u = (i / S.ring) * TAU + flowU;
    const swell = 1 + 0.45 * pulse * Math.max(0, Math.sin(u * 1 - t * TAU * 0.6)) ** 6;
    for (let j = 0; j < S.tube; j++) {
      const v = (j / S.tube) * TAU + flowV + (i % 2) * (Math.PI / S.tube);
      const rr = big + small * swell * Math.cos(v);
      let x = rr * Math.cos(u), y = small * swell * Math.sin(v), z = rr * Math.sin(u);
      const y1 = y * cx - z * sx, z1 = y * sx + z * cx;
      const x2 = x * cy + z1 * sy, z2 = -x * sy + z1 * cy;
      const depth = clamp((z2 / (big + small) + 1) / 2);
      ctx.globalAlpha = lerp(S.back, 1, depth);
      dot(c + x2 * scale, c + y1 * scale, (S.dot / 2) * (0.45 + 0.55 * depth));
    }
  }
}`,
    }),

    // ── Orbitals ───────────────────────────────────────────────────────
    loader({
      slug: "orbitals",
      name: "Orbitals",
      description: "Comets on tilted orbits around a core, each leaving a fading trail. The orbits can precess, breathe, flatten or collapse inward.",
      tags: ["orbit", "atom", "comet", "canvas", "trail"],
      cls: "am-orbitals",
      size: 136,
      modes: [["orbit", "Orbit"], ["precess", "Precess"], ["breathe", "Breathe"], ["flatten", "Flatten"], ["collapse", "Collapse"]],
      modeDesc: "How the orbits behave. Switching glides from one mode into the next.",
      params: [
        R("orbits", "Orbits", 1, 6, 1, 3, "", "Number of orbits."),
        R("trail", "Trail", 0, 24, 1, 12, "", "Dots in each comet's tail."),
        R("dot", "Dot size", 1, 6, 0.1, 3, "px", "Size of each comet's head."),
        R("ecc", "Flatness", 0.1, 1, 0.01, 0.38, "", "1 is a circle; lower is a flatter ellipse."),
        R("path", "Path opacity", 0, 0.6, 0.01, 0.12, "", "How visible the orbit lines are."),
        R("core", "Core", 0, 8, 0.1, 3, "px", "Size of the dot in the middle. 0 hides it."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 136), mode: word("--mode", "orbit"), orbits: Math.round(num("--orbits", 3)), trail: Math.round(num("--trail", 12)),
    dot: num("--dot", 3), ecc: num("--ecc", 0.38), path: num("--path", 0.12), core: num("--core", 3),
  };
}
const pos = [];
let turn = 0;
// Per mode: [comet speed, how fast the orbits turn, orbit size, flatness change]
function look(m, t) {
  switch (m) {
    case "precess":
      return [0.45, 0.07, 1, 0];
    case "breathe":
      return [0.5, 0.01, 0.78 + 0.22 * (0.5 + 0.5 * Math.sin(TAU * t * 0.35)), 0];
    case "flatten":
      return [0.5, 0.02, 1, 0.55 * Math.sin(TAU * t * 0.25)];
    case "collapse": {
      const c = fract(t * 0.3);
      return [0.5, 0.02, 1 - 0.8 * Math.sin(Math.PI * smooth(c)) ** 2, 0];
    }
    default:
      return [0.5, 0, 1, 0];
  }
}
function draw(t, dt) {
  const e = smooth(blend);
  let v = look(mode, t);
  if (blend < 1) {
    const a = look(prev, t);
    v = v.map((x, k) => lerp(a[k], x, e));
  }
  turn += dt * TAU * v[1];
  const c = W / 2, big = (W / 2 - S.dot - 2) * v[2], flat = clamp(S.ecc + v[3], 0.08, 1);
  ctx.lineWidth = 1;
  for (let i = 0; i < S.orbits; i++) {
    const tilt = (i * Math.PI) / S.orbits + turn, ct = Math.cos(tilt), st = Math.sin(tilt);
    pos[i] = (pos[i] ?? i * 2.1) + dt * TAU * v[0] * (1 + i * 0.18);
    const at = (a) => {
      const x = Math.cos(a) * big, y = Math.sin(a) * big * flat;
      return [c + x * ct - y * st, c + x * st + y * ct];
    };
    if (S.path > 0) {
      ctx.globalAlpha = S.path;
      ctx.beginPath();
      ctx.ellipse(c, c, Math.max(0.1, big), Math.max(0.1, big * flat), tilt, 0, TAU);
      ctx.stroke();
    }
    for (let k = S.trail; k >= 0; k--) {
      const f = 1 - k / (S.trail + 1), [x, y] = at(pos[i] - k * 0.09);
      ctx.globalAlpha = f ** 1.6;
      dot(x, y, (S.dot / 2) * (0.25 + 0.75 * f));
    }
  }
  if (S.core > 0) {
    ctx.globalAlpha = 1;
    dot(c, c, (S.core / 2) * (0.85 + 0.15 * Math.sin(TAU * t * 0.8)));
  }
}`,
    }),

    // ── Sunflower ──────────────────────────────────────────────────────
    loader({
      slug: "sunflower",
      name: "Sunflower",
      description: "Dots laid out like the seeds of a sunflower. Bloom from the middle, swirl, light up its spiral arms, twinkle, sweep or breathe.",
      tags: ["phyllotaxis", "spiral", "golden", "dots", "canvas"],
      cls: "am-sunflower",
      size: 132,
      modes: [["bloom", "Bloom"], ["swirl", "Swirl"], ["arms", "Arms"], ["twinkle", "Twinkle"], ["sweep", "Sweep"], ["breathe", "Breathe"]],
      modeDesc: "What runs through the seeds. Switching glides from one mode into the next.",
      params: [
        R("count", "Seeds", 40, 500, 10, 220, "", "Number of dots."),
        R("dot", "Dot size", 0.8, 5, 0.1, 2.2, "px", "Size of the outer dots."),
        R("grow", "Grow", 1, 3, 0.05, 1.8, "", "How much a lit dot grows."),
        R("dim", "Resting opacity", 0, 1, 0.01, 0.2, "", "Opacity of an unlit dot."),
        R("arms", "Arms", 5, 34, 1, 13, "", "Spiral arms lit in arms mode. Try 8, 13, 21 or 34."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 132), mode: word("--mode", "bloom"), count: Math.round(num("--count", 220)), dot: num("--dot", 2.2),
    grow: num("--grow", 1.8), dim: num("--dim", 0.2), arms: Math.round(num("--arms", 13)),
  };
}
let spin = 0;
const RATE = { bloom: 0.03, swirl: 0, arms: 0.02, twinkle: 0.015, sweep: 0, breathe: 0.03 };
// Per seed and mode: [how lit, how far it is turned, radius change]
function look(m, i, r, a, t) {
  switch (m) {
    case "swirl":
      return [0.3 + 0.5 * (1 - r), Math.sin(TAU * t * 0.25) * (1 - r) * 1.5, 1];
    case "arms":
      return [(0.5 + 0.5 * Math.sin(TAU * ((i % S.arms) / S.arms - t * 0.35))) ** 3, 0, 1];
    case "twinkle":
      return [(0.5 + 0.5 * Math.sin(TAU * (t * (0.3 + 0.4 * hash(i)) + hash(i + 7)))) ** 4, 0, 1];
    case "sweep":
      return [Math.exp(-fract((t * 0.45 * TAU - a) / TAU) * 7) * (0.3 + 0.7 * r), 0, 1];
    case "breathe":
      return [0.35 + 0.3 * (0.5 + 0.5 * Math.sin(TAU * (t * 0.4 - r * 0.6))), 0, 1 + 0.07 * Math.sin(TAU * (t * 0.4 - r * 0.6))];
    default:
      return [Math.exp(-(((r - (fract(t * 0.45) * 1.4 - 0.2)) / 0.12) ** 2)), 0, 1 + 0.05 * Math.exp(-(((r - (fract(t * 0.45) * 1.4 - 0.2)) / 0.12) ** 2))];
  }
}
function draw(t, dt) {
  spin += dt * TAU * mix((m) => RATE[m] ?? 0.02);
  const c = W / 2, rad = W / 2 - S.dot * S.grow - 1, e = smooth(blend);
  for (let i = 0; i < S.count; i++) {
    const r = Math.sqrt((i + 0.5) / S.count), a = i * 2.399963 + spin;
    let v = look(mode, i, r, a - spin, t);
    if (blend < 1) {
      const p = look(prev, i, r, a - spin, t);
      v = v.map((x, k) => lerp(p[k], x, e));
    }
    const k = clamp(v[0]), ang = a + v[1], rr = r * rad * v[2];
    ctx.globalAlpha = lerp(S.dim, 1, k);
    dot(c + Math.cos(ang) * rr, c + Math.sin(ang) * rr, ((S.dot * (0.45 + 0.55 * r)) / 2) * lerp(1, S.grow, k));
  }
}`,
    }),
  ];

  // New canvas loaders lead the Loaders category.
  window.ANIMATIONS.splice(0, 0, ...LOADERS);
  window.CanvasLoader = { loader, R, SEG, opt, SIZE };
})();
