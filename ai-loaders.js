// AI & voice: glowing, listening and thinking states. Built on the canvas engine in loaders.js.
(function () {
  const { loader, R, SEG, opt } = window.CanvasLoader;
  const PALETTE = SEG("palette", "Palette", [opt("mono", "Mono"), opt("spectrum", "Spectrum")], "mono", "Mono uses your color. Spectrum glows pink, violet, cyan and amber.");

  // Shared by the glowing loaders: soft blobs, glowing strokes and the spectrum colors.
  const GLOW = `
const SPECTRUM = [[255, 64, 129], [124, 92, 255], [34, 211, 238], [255, 176, 32]];
const spectrumAt = (u) => {
  const x = fract(u) * 4, i = Math.floor(x), f = smooth(x - i), a = SPECTRUM[i % 4], b = SPECTRUM[(i + 1) % 4];
  return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
};
// Light colors add up like light; dark colors (on a light page) layer like ink.
const isBright = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 > 128;
function blob(x, y, r, col, a) {
  if (r <= 0 || a <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a));
  g.addColorStop(0.4, rgba(col, a * 0.5));
  g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}
// Strokes the current path three times: a wide faint halo, a softer middle and a crisp core.
function glowStroke(width, col, a, spread) {
  for (const [w, k] of [[width * (1 + 5 * spread), 0.07], [width * (1 + 2 * spread), 0.18], [width, 1]]) {
    ctx.lineWidth = w;
    ctx.strokeStyle = rgba(col, a * k);
    ctx.stroke();
  }
}`;


  // Shared by the voice loaders: smooth noise and a voice-like level that comes in syllables and phrases.
  const VOICE = `
const vnoise = (x) => {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u);
};
const speech = (t, k) => {
  const syl = vnoise(t * 6.5 + k * 13.1), phrase = smooth(clamp((vnoise(t * 0.55 + k * 0.3 + 4.2) - 0.22) * 3));
  return clamp(syl * syl * 1.6) * phrase;
};`;

  const AI = [
    // ── Dot Radial ─────────────────────────────────────────────────────
    loader({
      slug: "dot-radial",
      category: "ai",
      name: "Dot Radial",
      description: "Spokes of dots around a circle, each rising and falling on its own with a voice, like a round level meter. A slow sweep while thinking.",
      tags: ["ai", "voice", "radial", "dots", "meter", "minimal", "canvas"],
      cls: "am-dot-radial",
      size: 150,
      label: "Speaking",
      modes: [["speak", "Speak"], ["listen", "Listen"], ["think", "Think"], ["idle", "Idle"]],
      modeDesc: "What the voice is doing. Switching glides from one state into the next.",
      params: [
        R("spokes", "Spokes", 12, 64, 1, 36, "", "Number of spokes around the circle."),
        R("steps", "Dots per spoke", 1, 8, 1, 5, "", "Dots along each spoke. 1 gives a single dot riding in and out."),
        R("inner", "Inner radius", 0.2, 0.7, 0.01, 0.4, "", "Where the spokes start, as a share of the frame."),
        R("dot", "Dot size", 0.8, 4, 0.1, 1.8, "px", "Size of each dot."),
        R("level", "Energy", 0, 1, 0.01, 0.85, "", "How far the light reaches."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 150), mode: word("--mode", "speak"), spokes: Math.round(num("--spokes", 36)), steps: Math.round(num("--steps", 5)),
    inner: num("--inner", 0.4), dot: num("--dot", 1.8), level: num("--level", 0.85),
  };
}
${VOICE}
const len = [];
let sweep = 0;
// Target reach (0–1) of spoke i in a state. Every spoke follows its own voice, so the outline is never symmetric.
function look(m, i, n, t) {
  const u = i / n, seed = i * 7.31 + hash(i) * 40;
  switch (m) {
    case "speak": {
      const lv = speech(t, 0), own = vnoise(seed + t * 5.5);
      return 0.05 + 0.95 * Math.sqrt(lv) * (0.15 + 0.85 * own);
    }
    case "listen":
      return 0.05 + 0.4 * vnoise(seed + t * 3.5) ** 2;
    case "think": {
      const d = Math.abs(fract(u - sweep) - 0.5) * 2;
      return 0.08 + 0.75 * Math.pow(d, 8);
    }
    default:
      return 0.04 + 0.12 * vnoise(seed + t * 0.8);
  }
}
function draw(t, dt) {
  sweep += dt * 0.45;
  const n = S.spokes, k = S.steps, c = W / 2, out = W / 2 - S.dot - 1, r0 = out * S.inner, e = smooth(blend);
  const base = rgb(word("--c", "#e4e4e7"));
  for (let i = 0; i < n; i++) {
    let v = look(mode, i, n, t);
    if (blend < 1) v = lerp(look(prev, i, n, t), v, e);
    len[i] = len[i] === undefined ? v : len[i] + (v - len[i]) * Math.min(1, dt * 12);
    const a = (i / n) * TAU - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), reach = clamp(len[i] * S.level);
    if (k === 1) {
      const r = r0 + (out - r0) * reach;
      ctx.fillStyle = rgba(base, 1);
      dot(c + ca * r, c + sa * r, S.dot);
      continue;
    }
    // Dots stack outward as the reach passes them; the topmost fades in so the column grows smoothly.
    for (let j = 0; j < k; j++) {
      const lit = j === 0 ? 1 : clamp(reach * (k - 1) + 0.5 - j);
      if (lit <= 0.01) break;
      const r = r0 + (out - r0) * (j / (k - 1));
      ctx.fillStyle = rgba(base, lit);
      dot(c + ca * r, c + sa * r, S.dot * (0.6 + 0.4 * lit));
    }
  }
}`,
    }),

    // ── Voice Pills ────────────────────────────────────────────────────
    loader({
      slug: "voice-pills",
      category: "ai",
      name: "Voice Pills",
      description: "A few soft capsules that rest as dots, stretch with a voice and bounce in turn while thinking. Clean enough for any voice button.",
      tags: ["ai", "voice", "pills", "bars", "audio", "minimal", "canvas"],
      cls: "am-pills",
      size: 120,
      label: "Listening",
      modes: [["speak", "Speak"], ["listen", "Listen"], ["think", "Think"], ["idle", "Idle"]],
      modeDesc: "What the voice is doing. Switching glides from one state into the next.",
      params: [
        R("count", "Pills", 2, 7, 1, 4, "", "Number of capsules."),
        R("pill", "Pill width", 4, 24, 0.5, 14, "px", "Width of each capsule."),
        R("gap", "Gap", 0, 16, 0.5, 6, "px", "Space between capsules."),
        R("level", "Energy", 0, 1, 0.01, 0.8, "", "How tall the capsules stretch."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 120), mode: word("--mode", "speak"), count: Math.round(num("--count", 4)), pill: num("--pill", 14),
    gap: num("--gap", 6), level: num("--level", 0.8),
  };
}
${VOICE}
const lv = [];
// Per state: [stretch (0 = a dot, 1 = full height), lift] for pill i.
function look(m, i, n, t) {
  switch (m) {
    case "listen":
      return [0.12 + 0.5 * S.level * vnoise(t * 3.2 + i * 7.3), 0];
    case "speak":
      return [0.08 + 0.92 * S.level * speech(t, i * 0.7), 0];
    case "think": {
      const p = fract(t * 0.8 - i / (n + 1.5)), b = Math.sin(Math.PI * clamp(p * 2.4)) ;
      return [0.04 * b, -0.22 * b * b];
    }
    default:
      return [0.02 * (0.5 + 0.5 * Math.sin(TAU * t * 0.35 + i * 0.6)), 0];
  }
}
function draw(t, dt) {
  const n = S.count, base = rgb(word("--c", "#e4e4e7")), e = smooth(blend);
  const w = Math.min(S.pill, (W - S.gap * (n - 1)) / n), total = n * w + (n - 1) * S.gap, x0 = (W - total) / 2;
  const tall = H * 0.78;
  ctx.fillStyle = rgba(base, 1);
  for (let i = 0; i < n; i++) {
    let v = look(mode, i, n, t);
    if (blend < 1) {
      const a = look(prev, i, n, t);
      v = [lerp(a[0], v[0], e), lerp(a[1], v[1], e)];
    }
    // Ease toward the target so the capsules never twitch.
    lv[i] = lv[i] === undefined ? v[0] : lv[i] + (v[0] - lv[i]) * Math.min(1, dt * 14);
    const h = w + (tall - w) * clamp(lv[i]), x = x0 + i * (w + S.gap), y = H / 2 - h / 2 + v[1] * H * 0.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, w / 2);
    ctx.fill();
  }
}`,
    }),

    // ── Voice Line ─────────────────────────────────────────────────────
    loader({
      slug: "voice-line",
      category: "ai",
      name: "Voice Line",
      description: "One fine line. Flat when idle, a quiet tremor while listening, a tapering waveform while speaking, and a single travelling crest while thinking.",
      tags: ["ai", "voice", "line", "waveform", "audio", "minimal", "canvas"],
      cls: "am-vline",
      size: 220,
      label: "Speaking",
      css: `.am-vline {
  display: grid;
  place-items: center;
  width: var(--size, 220px);
  height: var(--height, 72px);
}
.am-vline canvas {
  display: block;
}`,
      sizeParam: R("size", "Width", 100, 360, 2, 220, "px", "Width of the line."),
      modes: [["speak", "Speak"], ["listen", "Listen"], ["think", "Think"], ["idle", "Idle"]],
      modeDesc: "What the voice is doing. Switching glides from one state into the next.",
      params: [
        R("height", "Height", 24, 160, 2, 72, "px", "Height of the frame."),
        R("stroke", "Line width", 0.5, 4, 0.1, 1.5, "px", "Thickness of the line."),
        R("detail", "Detail", 1, 4, 1, 3, "", "How many waves are layered into the line."),
        R("level", "Energy", 0, 1, 0.01, 0.85, "", "How tall the waveform gets."),
        R("echo", "Echo", 0, 1, 0.01, 0.25, "", "Opacity of a second, fainter line behind it. 0 hides it."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 220), height: num("--height", 72), mode: word("--mode", "speak"), stroke: num("--stroke", 1.5),
    detail: Math.round(num("--detail", 3)), level: num("--level", 0.85), echo: num("--echo", 0.25),
  };
}
${VOICE}
let flow = 0, amp = 0;
const RATE = { idle: 0.2, listen: 0.9, speak: 1.6, think: 0.5 };
// Height of the line at x (0–1) in a state, before the taper at both ends.
function shape(m, x, t, ph) {
  if (m === "think") {
    const c = 0.5 + 0.42 * Math.sin(t * 1.6), d = (x - c) / 0.11;
    return Math.exp(-d * d) * 0.7 * Math.sin(TAU * x * 3 - ph * 2);
  }
  let y = 0, k = 1;
  for (let j = 0; j < S.detail; j++, k *= 0.55) y += k * Math.sin(TAU * x * (1.6 + j * 1.9) + ph * (1 + j * 0.6) * (j % 2 ? -1 : 1) + j);
  return y / 1.15;
}
function level(m, t) {
  if (m === "speak") return 0.12 + 0.88 * speech(t, 0);
  if (m === "listen") return 0.12 + 0.18 * vnoise(t * 5);
  if (m === "think") return 1;
  return 0.03;
}
function draw(t, dt) {
  flow += dt * TAU * mix((m) => RATE[m] ?? 0.6);
  const target = mix((m) => level(m, t)) * S.level;
  amp += (target - amp) * Math.min(1, dt * 12);
  const base = rgb(word("--c", "#e4e4e7")), e = smooth(blend), pad = S.stroke + 2, mid = H / 2, reach = H / 2 - pad;
  ctx.lineCap = ctx.lineJoin = "round";
  const line = (ph, a, alpha, wdt) => {
    ctx.beginPath();
    for (let s = 0; s <= 120; s++) {
      const x = s / 120, env = Math.sin(Math.PI * x) ** 2;
      let y = shape(mode, x, t, ph);
      if (blend < 1) y = lerp(shape(prev, x, t, ph), y, e);
      const px = pad + x * (W - pad * 2), py = mid - reach * a * env * y;
      s ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.lineWidth = wdt;
    ctx.strokeStyle = rgba(base, alpha);
    ctx.stroke();
  };
  if (S.echo > 0) line(flow * 0.8 + 2.1, amp * 0.7, S.echo, S.stroke * 0.8);
  line(flow, amp, 1, S.stroke);
}`,
    }),

    // ── Voice Orb ──────────────────────────────────────────────────────
    loader({
      slug: "voice-orb",
      category: "ai",
      name: "Voice Orb",
      description: "A solid disc that swells and softly reshapes with a voice, sending thin rings outward as it speaks, drawing them in as it listens and tracing an arc as it thinks.",
      tags: ["ai", "voice", "orb", "circle", "rings", "minimal", "canvas"],
      cls: "am-vorb",
      size: 140,
      label: "Speaking",
      modes: [["speak", "Speak"], ["listen", "Listen"], ["think", "Think"], ["idle", "Idle"]],
      modeDesc: "What the voice is doing. Switching glides from one state into the next.",
      params: [
        R("core", "Disc size", 0.2, 0.6, 0.01, 0.38, "", "Size of the disc, as a share of the frame."),
        R("rings", "Rings", 0, 5, 1, 3, "", "Thin rings around the disc. 0 hides them."),
        R("soft", "Reshape", 0, 1, 0.01, 0.5, "", "How much the disc's edge ripples with the voice."),
        R("level", "Energy", 0, 1, 0.01, 0.8, "", "How strongly the disc reacts."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 140), mode: word("--mode", "speak"), core: num("--core", 0.38), rings: Math.round(num("--rings", 3)),
    soft: num("--soft", 0.5), level: num("--level", 0.8),
  };
}
${VOICE}
let amp = 0, wob = 0, spin = 0, wave = 0;
const RATE = { idle: 0.08, listen: -0.35, speak: 0.45, think: 0 };
function level(m, t) {
  if (m === "speak") return speech(t, 0);
  if (m === "listen") return 0.25 + 0.3 * vnoise(t * 4);
  if (m === "think") return 0.12 + 0.06 * Math.sin(TAU * t * 0.6);
  return 0.06 + 0.05 * Math.sin(TAU * t * 0.3);
}
// Traces the disc's rippling edge at radius r, for harmonic phase w, with the ripple scaled by k.
function outline(r, w, k) {
  const c = W / 2;
  ctx.beginPath();
  for (let s = 0; s <= 96; s++) {
    const a = (s / 96) * TAU;
    const d = 1 + k * S.soft * amp * 0.08 * (Math.sin(a * 2 + w) + 0.7 * Math.sin(a * 3 - w * 1.3) + 0.5 * Math.sin(a * 5 + w * 0.7));
    const x = c + Math.cos(a) * r * d, y = c + Math.sin(a) * r * d;
    s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
function draw(t, dt) {
  const base = rgb(word("--c", "#e4e4e7")), c = W / 2, out = (W / 2 - 2) / (1 + S.soft * 0.18);
  amp += (mix((m) => level(m, t)) * S.level - amp) * Math.min(1, dt * 10);
  wob += dt * (1.2 + amp * 5);
  spin += dt * TAU * 0.55;
  wave += dt * mix((m) => RATE[m]);
  const think = mix((m) => (m === "think" ? 1 : 0)), ringA = mix((m) => (m === "think" ? 0 : m === "idle" ? 0.35 : 1));
  const r0 = out * S.core * (1 + 0.22 * amp);
  // Rings drift outward (speak) or inward (listen), fading toward the edge.
  for (let k = 0; k < S.rings; k++) {
    const u = fract(wave + k / S.rings), r = r0 + (out - r0) * u, a = (1 - u) * u * 4 * 0.35 * ringA;
    if (a < 0.01) continue;
    // Each ring carries the disc's shape, a little behind it in time and softening as it travels.
    outline(r, wob - u * 1.6, 1 - 0.5 * u);
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(base, a);
    ctx.stroke();
  }
  // Thinking: a thin arc circling the disc.
  if (think > 0.01) {
    const r = r0 + (out - r0) * 0.45, a0 = spin, len = Math.PI * (0.35 + 0.25 * Math.sin(t * 1.7));
    ctx.beginPath();
    ctx.arc(c, c, r, a0, a0 + len);
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = rgba(base, think);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c, c, r, 0, TAU);
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(base, think * 0.12);
    ctx.stroke();
  }
  // The disc, its edge rippling with three slow harmonics.
  outline(r0, wob, 1);
  ctx.fillStyle = rgba(base, 1);
  ctx.fill();
}`,
    }),

    // ── Radial Voice ───────────────────────────────────────────────────
    loader({
      slug: "radial-voice",
      category: "ai",
      name: "Radial Voice",
      description: "Fine bars standing around a circle like a sunburst, rising with a voice in a smooth, symmetric shape. A slow sweep while thinking.",
      tags: ["ai", "voice", "radial", "bars", "equalizer", "minimal", "canvas"],
      cls: "am-radial",
      size: 150,
      label: "Speaking",
      modes: [["speak", "Speak"], ["listen", "Listen"], ["think", "Think"], ["idle", "Idle"]],
      modeDesc: "What the voice is doing. Switching glides from one state into the next.",
      params: [
        R("bars", "Bars", 16, 96, 1, 56, "", "Number of bars around the circle."),
        R("inner", "Inner radius", 0.2, 0.7, 0.01, 0.42, "", "Where the bars start, as a share of the frame."),
        R("stroke", "Bar width", 0.5, 4, 0.1, 1.4, "px", "Thickness of each bar."),
        R("level", "Energy", 0, 1, 0.01, 0.85, "", "How far the bars reach."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 150), mode: word("--mode", "speak"), bars: Math.round(num("--bars", 56)), inner: num("--inner", 0.42),
    stroke: num("--stroke", 1.4), level: num("--level", 0.85),
  };
}
${VOICE}
const len = [];
let sweep = 0;
// Target length (0–1) of bar i in a state; mirrored left to right so the shape stays balanced.
function look(m, i, n, t) {
  const u = i / n, side = Math.abs(fract(u + 0.25) - 0.5) * 2;
  switch (m) {
    case "speak": {
      const lv = speech(t, 0), shape = 0.5 + 0.5 * Math.sin(TAU * side * 1.5 + t * 2) * Math.cos(TAU * side * 0.5);
      return 0.08 + 0.92 * Math.sqrt(lv) * (0.4 + 0.6 * vnoise(side * 6 + t * 6)) * (0.6 + 0.4 * shape);
    }
    case "listen":
      return 0.08 + 0.28 * vnoise(side * 5 + t * 4);
    case "think": {
      const d = Math.abs(fract(u - sweep) - 0.5) * 2;
      return 0.06 + 0.5 * Math.pow(d, 10);
    }
    default:
      return 0.05 + 0.03 * Math.sin(TAU * (t * 0.3 + side));
  }
}
function draw(t, dt) {
  sweep += dt * 0.45;
  const n = S.bars, c = W / 2, out = W / 2 - S.stroke - 1, r0 = out * S.inner, e = smooth(blend), base = rgb(word("--c", "#e4e4e7"));
  ctx.lineCap = "round";
  ctx.lineWidth = S.stroke;
  ctx.strokeStyle = rgba(base, 1);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    let v = look(mode, i, n, t);
    if (blend < 1) v = lerp(look(prev, i, n, t), v, e);
    len[i] = len[i] === undefined ? v : len[i] + (v - len[i]) * Math.min(1, dt * 12);
    const a = (i / n) * TAU - Math.PI / 2, r1 = r0 + (out - r0) * clamp(len[i] * S.level), ca = Math.cos(a), sa = Math.sin(a);
    ctx.moveTo(c + ca * r0, c + sa * r0);
    ctx.lineTo(c + ca * r1, c + sa * r1);
  }
  ctx.stroke();
}`,
    }),

    // ── Glow Ring ──────────────────────────────────────────────────────
    loader({
      slug: "glow-ring",
      category: "ai",
      name: "Glow Ring",
      description: "A ring of light that thinks, listens, speaks, searches and loads. Use it around an avatar or a mic button.",
      tags: ["ai", "voice", "ring", "glow", "halo", "siri", "canvas"],
      cls: "am-halo",
      size: 156,
      label: "Thinking",
      modes: [["think", "Think"], ["listen", "Listen"], ["speak", "Speak"], ["search", "Search"], ["load", "Load"]],
      modeDesc: "What the ring shows. Switching glides from one state into the next.",
      params: [
        PALETTE,
        R("width", "Line width", 0.5, 6, 0.1, 2.2, "px", "Thickness of the ring's core."),
        R("glow", "Glow", 0, 2, 0.01, 1, "", "How far the light bleeds out."),
        R("level", "Energy", 0, 1, 0.01, 0.7, "", "How strongly listen and speak react."),
        R("base", "Resting light", 0, 0.6, 0.01, 0.12, "", "How visible the unlit part of the ring is."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 156), mode: word("--mode", "think"), palette: word("--palette", "mono"),
    width: num("--width", 2.2), glow: num("--glow", 1), level: num("--level", 0.7), base: num("--base", 0.12),
  };
}
${GLOW}
let flow = 0;
const RATE = { think: 0.35, listen: 0.25, speak: 0.6, search: 0.55, load: 0.1 };
const near = (a, b) => Math.abs(((a - b + Math.PI * 3) % TAU) - Math.PI);
// Per angle and state: [brightness, push out in px]
function ring(m, a, t) {
  switch (m) {
    case "listen": {
      const env = (0.5 + 0.5 * Math.sin(TAU * t * 0.85)) * (0.6 + 0.4 * Math.sin(TAU * t * 0.33 + 1)) * S.level;
      return [0.35 + 0.6 * env, 4 * env * Math.sin(3 * a + flow * 2)];
    }
    case "speak": {
      const env = (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(TAU * t * 2.2)) * (0.5 + 0.5 * Math.sin(TAU * t * 0.7))) * S.level;
      return [0.45 + 0.5 * env, 7 * env * (0.6 * Math.sin(4 * a + flow * 2) + 0.4 * Math.sin(7 * a - flow * 3))];
    }
    case "search":
      return [Math.exp(-fract((flow - a) / TAU) * 5), 0];
    case "load": {
      const p = fract(t * 0.22), u = fract((a + Math.PI / 2) / TAU);
      return [(u < p ? 0.75 : 0) + Math.exp(-(((u - p) * 22) ** 2)) * 0.6, 0];
    }
    default: {
      let k = 0;
      for (let i = 0; i < 3; i++) k += Math.exp(-(near(a, flow * (0.8 + 0.35 * i) * (i % 2 ? -1 : 1) + i * 2.1) ** 2) / 0.55);
      return [0.15 + 0.75 * k, 1.5 * Math.sin(2 * a + flow)];
    }
  }
}
function draw(t, dt) {
  flow += dt * TAU * mix((m) => RATE[m] ?? 0.3);
  const base = rgb(word("--c", "#e4e4e7")), spectrum = S.palette === "spectrum", e = smooth(blend);
  ctx.globalCompositeOperation = isBright(base) || spectrum ? "lighter" : "source-over";
  ctx.lineJoin = "round";
  const c = W / 2, R = W / 2 - (S.width * (1 + 5 * S.glow)) / 2 - 9, n = 144, light = [], cols = [];
  ctx.beginPath();
  for (let s = 0; s <= n; s++) {
    const a = (s / n) * TAU;
    let v = ring(mode, a, t);
    if (blend < 1) {
      const p = ring(prev, a, t);
      v = [lerp(p[0], v[0], e), lerp(p[1], v[1], e)];
    }
    light.push(clamp(S.base + (1 - S.base) * v[0]));
    cols.push(spectrum ? spectrumAt(s / n + flow * 0.04) : base);
    const x = c + Math.cos(a) * (R + v[1]), y = c + Math.sin(a) * (R + v[1]);
    s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
  // Brightness and color run around the ring through a conic gradient, so one smooth stroke draws it.
  for (const [w, k] of [[S.width * (1 + 5 * S.glow), 0.07], [S.width * (1 + 2 * S.glow), 0.18], [S.width, 1]]) {
    const g = ctx.createConicGradient(0, c, c);
    for (let s = 0; s <= n; s += 2) g.addColorStop(s / n, rgba(cols[s], light[s] * k));
    ctx.strokeStyle = g;
    ctx.lineWidth = w;
    ctx.stroke();
  }
}`,
    }),

    // ── Voice Wave ─────────────────────────────────────────────────────
    loader({
      slug: "voice-wave",
      category: "ai",
      name: "Voice Wave",
      description: "Glowing waves that rise and settle with a voice, like a classic assistant waveform. Idle, listen, speak or think.",
      tags: ["ai", "voice", "wave", "audio", "siri", "glow", "canvas"],
      cls: "am-wave",
      size: 220,
      label: "Listening",
      css: `.am-wave {
  display: grid;
  place-items: center;
  width: var(--size, 220px);
  height: var(--height, 96px);
}
.am-wave canvas {
  display: block;
}`,
      sizeParam: R("size", "Width", 120, 360, 2, 220, "px", "Width of the wave."),
      modes: [["listen", "Listen"], ["speak", "Speak"], ["think", "Think"], ["idle", "Idle"]],
      modeDesc: "What the voice is doing. Switching glides from one state into the next.",
      params: [
        R("height", "Height", 40, 200, 2, 96, "px", "Height of the wave."),
        PALETTE,
        R("curves", "Curves", 1, 5, 1, 3, "", "Number of overlapping waves."),
        R("stroke", "Line width", 0.5, 4, 0.1, 1.6, "px", "Thickness of each wave."),
        R("glow", "Glow", 0, 2, 0.01, 1, "", "How far the light bleeds out."),
        R("level", "Energy", 0, 1, 0.01, 0.75, "", "How tall the waves get."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 220), height: num("--height", 96), mode: word("--mode", "listen"), palette: word("--palette", "mono"),
    curves: Math.round(num("--curves", 3)), stroke: num("--stroke", 1.6), glow: num("--glow", 1), level: num("--level", 0.75),
  };
}
${GLOW}
let flow = 0;
const RATE = { idle: 0.25, listen: 0.7, speak: 1.2, think: 0.45 };
// Per state: [height, waves across]
function look(m, t) {
  switch (m) {
    case "speak": {
      const env = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(TAU * t * 1.9)) * (0.5 + 0.5 * Math.sin(TAU * t * 0.55 + 1));
      return [(0.2 + 0.8 * env) * S.level * 1.25, 2.2];
    }
    case "think":
      return [(0.55 + 0.12 * Math.sin(TAU * t * 0.4)) * S.level, 1.25];
    case "idle":
      return [0.06 + 0.03 * Math.sin(TAU * t * 0.4), 1.5];
    default: {
      const lvl = (0.5 + 0.5 * Math.sin(TAU * t * 0.8)) * (0.55 + 0.45 * Math.sin(TAU * t * 0.29 + 2));
      return [(0.3 + 0.65 * lvl) * S.level, 1.8];
    }
  }
}
function draw(t, dt) {
  flow += dt * TAU * mix((m) => RATE[m] ?? 0.6);
  let v = look(mode, t);
  if (blend < 1) {
    const a = look(prev, t), e = smooth(blend);
    v = [lerp(a[0], v[0], e), lerp(a[1], v[1], e)];
  }
  const base = rgb(word("--c", "#e4e4e7")), spectrum = S.palette === "spectrum";
  ctx.globalCompositeOperation = isBright(base) || spectrum ? "lighter" : "source-over";
  ctx.lineCap = ctx.lineJoin = "round";
  const pad = S.stroke * (1 + 5 * S.glow) / 2 + 2, mid = H / 2, reach = H / 2 - pad;
  for (let j = S.curves - 1; j >= 0; j--) {
    const f = v[1] * (1 + 0.3 * j), ph = flow * (1 + 0.35 * j) * (j % 2 ? -1 : 1) + j * 1.7, amp = v[0] * (1 - j * 0.18);
    ctx.beginPath();
    for (let s = 0; s <= 96; s++) {
      const x = s / 96, env = (1 - (2 * x - 1) ** 2) ** 2;
      const y = mid + reach * amp * env * Math.sin(TAU * f * x + ph);
      s ? ctx.lineTo(pad + x * (W - pad * 2), y) : ctx.moveTo(pad + x * (W - pad * 2), y);
    }
    glowStroke(S.stroke, spectrum ? SPECTRUM[j % 4] : base, j === 0 ? 1 : 0.75 - j * 0.12, S.glow);
  }
}`,
    }),

    // ── Constellation ──────────────────────────────────────────────────
    loader({
      slug: "constellation",
      category: "ai",
      name: "Constellation",
      description: "Points of light linked by fine threads. They drift, gather into a ring, orbit, pulse, or pass a spark from star to star like a thought.",
      tags: ["ai", "thinking", "particles", "plexus", "network", "canvas"],
      cls: "am-stars",
      size: 168,
      label: "Thinking",
      modes: [["drift", "Drift"], ["gather", "Gather"], ["orbit", "Orbit"], ["pulse", "Pulse"], ["spark", "Spark"]],
      modeDesc: "How the stars move. Switching glides them into their new places.",
      params: [
        R("count", "Stars", 12, 90, 1, 40, "", "Number of points."),
        R("link", "Reach", 0.1, 0.6, 0.01, 0.3, "", "How close two stars must be to link."),
        R("dot", "Star size", 1, 5, 0.1, 2.2, "px", "Size of each star."),
        R("glow", "Glow", 0, 2, 0.01, 1, "", "How brightly a lit star shines."),
        R("lines", "Thread opacity", 0, 1, 0.01, 0.4, "", "How visible the links are."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 168), mode: word("--mode", "drift"), count: Math.round(num("--count", 40)), link: num("--link", 0.3),
    dot: num("--dot", 2.2), glow: num("--glow", 1), lines: num("--lines", 0.4),
  };
}
${GLOW}
// Per star and mode: [x, y, how lit], with x and y from -1 to 1.
function place(m, i, t) {
  const n = S.count, r = Math.sqrt(hash(i + 1)) * 0.92, a = TAU * hash(i + 101), s = 0.5 + hash(i + 201);
  const dx = 0.08 * Math.sin(t * 0.5 * s + i), dy = 0.08 * Math.cos(t * 0.43 * s + i * 1.3);
  switch (m) {
    case "gather": {
      const g = (TAU * i) / n + t * 0.12;
      return [0.8 * Math.cos(g) + 0.03 * Math.sin(t + i), 0.8 * Math.sin(g) + 0.03 * Math.cos(t * 1.2 + i), 0.25];
    }
    case "orbit": {
      const g = a + t * 0.4 * (1.3 - r);
      return [r * Math.cos(g), r * Math.sin(g), 0.1];
    }
    case "pulse": {
      const k = Math.sin(TAU * t * 0.45 - r * 4);
      return [r * Math.cos(a) * (1 + 0.1 * k) + dx * 0.4, r * Math.sin(a) * (1 + 0.1 * k) + dy * 0.4, Math.max(0, k) * 0.45];
    }
    case "spark": {
      const h = t * 2.2, hop = Math.floor(h), lit = (k) => Math.floor(hash(k * 7.3) * n) === i;
      const g = (lit(hop) ? 1 - 0.6 * fract(h) : 0) + (lit(hop - 1) ? 0.4 * (1 - fract(h)) : 0);
      return [r * Math.cos(a) + dx, r * Math.sin(a) + dy, g];
    }
    default:
      return [r * Math.cos(a) + dx, r * Math.sin(a) + dy, 0];
  }
}
const pts = [];
function draw(t) {
  const base = rgb(word("--c", "#e4e4e7")), e = smooth(blend), n = S.count, c = W / 2, rad = W / 2 - S.dot * 3 - 2;
  for (let i = 0; i < n; i++) {
    let v = place(mode, i, t);
    if (blend < 1) {
      const p = place(prev, i, t);
      v = [lerp(p[0], v[0], e), lerp(p[1], v[1], e), lerp(p[2], v[2], e)];
    }
    pts[i] = [c + v[0] * rad, c + v[1] * rad, clamp(v[2])];
  }
  const reach = S.link * W;
  ctx.lineWidth = 0.75;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
      if (d >= reach) continue;
      ctx.strokeStyle = rgba(base, S.lines * (1 - d / reach) * (0.45 + 0.55 * Math.max(pts[i][2], pts[j][2])));
      ctx.beginPath();
      ctx.moveTo(pts[i][0], pts[i][1]);
      ctx.lineTo(pts[j][0], pts[j][1]);
      ctx.stroke();
    }
  for (const [x, y, g] of pts.slice(0, n)) {
    if (g > 0.01) blob(x, y, S.dot * (3 + 4 * S.glow), base, 0.5 * g * S.glow);
    ctx.fillStyle = rgba(base, 0.55 + 0.45 * g);
    dot(x, y, (S.dot / 2) * (1 + 0.5 * g));
  }
}`,
    }),

    // ── Edge Glow ──────────────────────────────────────────────────────
    loader({
      slug: "edge-glow",
      category: "ai",
      name: "Edge Glow",
      description: "A glowing border that wraps a card or a whole screen while an assistant works. Flow, think, listen or pulse.",
      tags: ["ai", "border", "edge", "glow", "assistant", "siri", "canvas"],
      cls: "am-edge",
      size: 220,
      label: "Working",
      css: `.am-edge {
  display: grid;
  place-items: center;
  width: var(--size, 220px);
  height: var(--height, 140px);
}
.am-edge canvas {
  display: block;
}`,
      sizeParam: R("size", "Width", 120, 400, 2, 220, "px", "Width of the frame."),
      modes: [["flow", "Flow"], ["think", "Think"], ["listen", "Listen"], ["pulse", "Pulse"]],
      modeDesc: "What the edge does. Switching glides from one state into the next.",
      params: [
        R("height", "Height", 60, 300, 2, 140, "px", "Height of the frame."),
        PALETTE,
        R("radius", "Corner radius", 0, 60, 1, 22, "px", "Roundness of the corners."),
        R("width", "Line width", 0.5, 6, 0.1, 2, "px", "Thickness of the edge's core."),
        R("glow", "Glow", 0, 2, 0.01, 1.2, "", "How far the light bleeds inward and outward."),
        R("base", "Resting light", 0, 0.6, 0.01, 0.15, "", "How visible the unlit edge is."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 220), height: num("--height", 140), mode: word("--mode", "flow"), palette: word("--palette", "mono"),
    radius: num("--radius", 22), width: num("--width", 2), glow: num("--glow", 1.2), base: num("--base", 0.15),
  };
}
${GLOW}
let flow = 0;
const RATE = { flow: 0.25, think: 0.4, listen: 0.2, pulse: 0.15 };
const near = (a, b) => Math.abs(((a - b + Math.PI * 3) % TAU) - Math.PI);
// Brightness at an angle around the middle of the frame.
function light(m, a, t) {
  switch (m) {
    case "think": {
      let k = 0;
      for (let i = 0; i < 2; i++) k += Math.exp(-(near(a, flow * (1 + 0.4 * i) * (i ? -1 : 1) + i * 3) ** 2) / 0.35);
      return 0.1 + 0.9 * k;
    }
    case "listen":
      return 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(TAU * t * 0.9)) * (0.6 + 0.4 * Math.sin(TAU * t * 0.31 + 1));
    case "pulse":
      return 0.25 + 0.75 * (0.5 - 0.5 * Math.cos(TAU * t * 0.4)) ** 2;
    default:
      return 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(2 * a - flow * 2)) ** 2;
  }
}
function draw(t, dt) {
  flow += dt * TAU * mix((m) => RATE[m] ?? 0.25);
  const base = rgb(word("--c", "#e4e4e7")), spectrum = S.palette === "spectrum", e = smooth(blend), n = 96;
  ctx.globalCompositeOperation = isBright(base) || spectrum ? "lighter" : "source-over";
  const pad = (S.width * (1 + 5 * S.glow)) / 2 + 2;
  ctx.beginPath();
  ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, Math.min(S.radius, (H - pad * 2) / 2));
  for (const [w, k] of [[S.width * (1 + 5 * S.glow), 0.07], [S.width * (1 + 2 * S.glow), 0.2], [S.width, 1]]) {
    const g = ctx.createConicGradient(0, W / 2, H / 2);
    for (let s = 0; s <= n; s++) {
      const a = (s / n) * TAU;
      const v = blend < 1 ? lerp(light(prev, a, t), light(mode, a, t), e) : light(mode, a, t);
      g.addColorStop(s / n, rgba(spectrum ? spectrumAt(s / n - flow * 0.05) : base, clamp(S.base + (1 - S.base) * v) * k));
    }
    ctx.strokeStyle = g;
    ctx.lineWidth = w;
    ctx.stroke();
  }
}`,
    }),

    // ── Thinking Dots ──────────────────────────────────────────────────
    loader({
      slug: "thinking-dots",
      category: "ai",
      name: "Thinking Dots",
      description: "The classic AI typing dots, done properly: typing, wave, orbit, merge and pulse, with a soft glow and smooth hand-offs.",
      tags: ["ai", "typing", "dots", "chat", "thinking", "canvas"],
      cls: "am-tdots",
      size: 110,
      label: "Thinking",
      modes: [["typing", "Typing"], ["wave", "Wave"], ["orbit", "Orbit"], ["merge", "Merge"], ["pulse", "Pulse"]],
      modeDesc: "How the dots move. Switching glides them into their new places.",
      params: [
        R("count", "Dots", 2, 5, 1, 3, "", "Number of dots."),
        R("dot", "Dot size", 3, 16, 0.5, 8, "px", "Diameter of each dot."),
        R("gap", "Gap", 2, 20, 0.5, 7, "px", "Space between dots."),
        R("glow", "Glow", 0, 2, 0.01, 0.8, "", "Soft light around each dot."),
        R("dim", "Resting opacity", 0, 1, 0.01, 0.35, "", "Opacity of a dot at rest."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 110), mode: word("--mode", "typing"), count: Math.round(num("--count", 3)), dot: num("--dot", 8),
    gap: num("--gap", 7), glow: num("--glow", 0.8), dim: num("--dim", 0.35),
  };
}
${GLOW}
// Per dot and mode: [x, y, scale, how lit], positions in px from the middle.
function place(m, i, t) {
  const n = S.count, step = S.dot + S.gap, x0 = (i - (n - 1) / 2) * step;
  switch (m) {
    case "wave": {
      const k = 0.5 + 0.5 * Math.sin(TAU * t * 0.8 - i * 1.1);
      return [x0, 0, 0.6 + 0.55 * k, k];
    }
    case "orbit": {
      const a = TAU * t * 0.45 + (i * TAU) / n, r = step * 0.75;
      return [Math.cos(a) * r, Math.sin(a) * r, 0.85 + 0.15 * Math.sin(a), 0.5 + 0.5 * Math.sin(a)];
    }
    case "merge": {
      const m2 = smooth((0.5 - 0.5 * Math.cos(TAU * t * 0.38)) * 1.15);
      return [x0 * (1 - m2), 0, 1 + 0.35 * m2, 0.4 + 0.6 * m2];
    }
    case "pulse": {
      const k = Math.exp(-(((fract(t * 0.55) * (n + 1.5) - i - 0.75) / 0.55) ** 2));
      return [x0, 0, 1 + 0.3 * k, k];
    }
    default: {
      const k = Math.max(0, Math.sin(TAU * t * 0.85 - i * 0.85)) ** 2;
      return [x0, -k * S.dot * 0.9, 1, k];
    }
  }
}
function draw(t) {
  const base = rgb(word("--c", "#e4e4e7")), e = smooth(blend), c = W / 2;
  ctx.globalCompositeOperation = isBright(base) ? "lighter" : "source-over";
  for (let i = 0; i < S.count; i++) {
    let v = place(mode, i, t);
    if (blend < 1) {
      const p = place(prev, i, t);
      v = v.map((x, k) => lerp(p[k], x, e));
    }
    const k = clamp(v[3]), r = (S.dot / 2) * v[2];
    blob(c + v[0], c + v[1], r * (2 + 2 * S.glow), base, 0.35 * S.glow * (0.3 + 0.7 * k));
    ctx.fillStyle = rgba(base, lerp(S.dim, 1, k));
    dot(c + v[0], c + v[1], r);
  }
}`,
    }),

    // ── Swarm ──────────────────────────────────────────────────────────
    loader({
      slug: "swarm",
      category: "ai",
      name: "Swarm",
      description: "A cloud of particles circling a glowing core in 3D, each on its own tilted orbit. Calm, think, excite or converge.",
      tags: ["ai", "particles", "3d", "orbit", "thinking", "canvas"],
      cls: "am-swarm",
      size: 150,
      label: "Thinking",
      modes: [["calm", "Calm"], ["think", "Think"], ["excite", "Excite"], ["converge", "Converge"]],
      modeDesc: "How the swarm moves. Switching glides from one state into the next.",
      params: [
        R("count", "Particles", 20, 240, 5, 110, "", "Number of particles."),
        R("dot", "Particle size", 0.8, 4, 0.1, 1.8, "px", "Size of the nearest particles."),
        R("core", "Core glow", 0, 1, 0.01, 0.55, "", "Brightness of the light in the middle."),
        R("back", "Back opacity", 0, 1, 0.01, 0.15, "", "How visible the far particles are."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 150), mode: word("--mode", "calm"), count: Math.round(num("--count", 110)),
    dot: num("--dot", 1.8), core: num("--core", 0.55), back: num("--back", 0.15),
  };
}
${GLOW}
let flow = 0;
const RATE = { calm: 0.12, think: 0.32, excite: 0.65, converge: 0.2 };
// Per mode: [cloud size, how much each particle trembles, core brightness]
function look(m, t) {
  switch (m) {
    case "think":
      return [0.85 + 0.05 * Math.sin(TAU * t * 0.5), 0.02, 1.1];
    case "excite":
      return [1, 0.06, 1.3];
    case "converge": {
      const k = 0.5 + 0.5 * Math.cos(TAU * t * 0.28);
      return [0.22 + 0.78 * k, 0.01, 1 + 0.8 * (1 - k)];
    }
    default:
      return [0.95, 0, 0.8];
  }
}
function draw(t, dt) {
  flow += dt * TAU * mix((m) => RATE[m] ?? 0.2);
  let v = look(mode, t);
  if (blend < 1) {
    const p = look(prev, t), e = smooth(blend);
    v = v.map((x, k) => lerp(p[k], x, e));
  }
  const base = rgb(word("--c", "#e4e4e7")), c = W / 2, R = (W / 2 - S.dot * 2) * 0.92;
  ctx.globalCompositeOperation = isBright(base) ? "lighter" : "source-over";
  blob(c, c, R * 0.55 * (0.6 + 0.4 * v[0]), base, 0.35 * S.core * v[2]);
  blob(c, c, R * 0.18, base, 0.6 * S.core * v[2]);
  ctx.fillStyle = rgba(base, 1);
  for (let i = 0; i < S.count; i++) {
    const inc = Math.acos(1 - 2 * hash(i + 3)), node = TAU * hash(i + 17), th = TAU * hash(i + 29) + flow * (0.6 + 0.9 * hash(i + 41));
    const r = (0.45 + 0.55 * Math.sqrt(hash(i + 53))) * v[0] * (1 + v[1] * Math.sin(t * 9 + i));
    const ci = Math.cos(inc), si = Math.sin(inc), cn = Math.cos(node), sn = Math.sin(node), ct = Math.cos(th), st = Math.sin(th);
    const x = r * (ct * cn - st * ci * sn), y = r * st * si, z = r * (ct * sn + st * ci * cn);
    const depth = clamp((z / Math.max(0.2, v[0]) + 1) / 2);
    ctx.globalAlpha = lerp(S.back, 1, depth);
    dot(c + x * R, c + y * R, (S.dot / 2) * (0.5 + 0.5 * depth));
  }
  ctx.globalAlpha = 1;
}`,
    }),
  ];

  window.ANIMATIONS.splice(0, 0, ...AI);
})();
