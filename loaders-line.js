// Line loaders: fine, continuous strokes in motion. Built on the canvas engine in loaders.js.
(function () {
  const { loader, R, SEG, opt } = window.CanvasLoader;
  const wide = (cls, w, h) => `.${cls} {
  display: grid;
  place-items: center;
  width: var(--size, ${w}px);
  height: var(--height, ${h}px);
}
.${cls} canvas {
  display: block;
}`;

  const LINES = [
    // ── Ribbon ─────────────────────────────────────────────────────────
    loader({
      slug: "ribbon",
      name: "Ribbon",
      description: "A band of fine lines looping through 3D. A Möbius strip, a triple twist, a wave or a fold, each melting into the next.",
      tags: ["3d", "ribbon", "mobius", "lines", "canvas", "elegant"],
      cls: "am-ribbon",
      size: 150,
      modes: [["mobius", "Möbius"], ["twist", "Twist"], ["wave", "Wave"], ["fold", "Fold"]],
      modeDesc: "The shape of the band. Switching melts one shape into the next.",
      params: [
        R("lines", "Lines", 30, 180, 2, 96, "", "Cross lines that draw the band."),
        R("band", "Band width", 0.1, 0.5, 0.01, 0.28, "", "Width of the band compared to the loop."),
        R("stroke", "Line width", 0.4, 2.5, 0.05, 0.9, "px", "Thickness of each line."),
        R("tilt", "Tilt", 0, 80, 1, 58, "deg", "How far the loop leans toward you."),
        R("back", "Back opacity", 0, 1, 0.01, 0.15, "", "How visible the far side is."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 150), mode: word("--mode", "mobius"), lines: Math.round(num("--lines", 96)), band: num("--band", 0.28),
    stroke: num("--stroke", 0.9), tilt: num("--tilt", 58), back: num("--back", 0.15),
  };
}
let spin = 0, flow = 0;
// Per mode: [half twists, wave height, width change, spin speed]
const LOOK = { mobius: [1, 0, 0, 0.08], twist: [3, 0, 0, 0.06], wave: [0, 0.22, 0, 0.07], fold: [2, 0, 0.75, 0.05] };
function draw(t, dt) {
  const v = [0, 1, 2, 3].map((k) => mix((m) => (LOOK[m] || LOOK.mobius)[k]));
  spin += dt * TAU * v[3];
  flow += dt * TAU * 0.25;
  const c = W / 2, rad = (W / 2 - 4) / (1 + S.band + v[1]), tilt = (S.tilt * Math.PI) / 180;
  const ct = Math.cos(tilt), st = Math.sin(tilt), cs = Math.cos(spin), ss = Math.sin(spin);
  const project = (x, y, z) => {
    const x1 = x * cs + z * ss, z1 = -x * ss + z * cs;
    const y2 = y * ct - z1 * st, z2 = z1 * ct + y * st;
    return [c + x1 * rad, c + y2 * rad, z2];
  };
  ctx.lineWidth = S.stroke;
  ctx.lineCap = "round";
  for (let i = 0; i < S.lines; i++) {
    const u = (i / S.lines) * TAU, phi = (v[0] * u) / 2 + flow;
    const lift = v[1] * Math.sin(3 * u - flow * 2);
    const w = S.band * (1 - v[2] * (0.5 + 0.5 * Math.cos(2 * u - flow)));
    const rx = Math.cos(u), rz = Math.sin(u), dc = Math.cos(phi) * w, ds = Math.sin(phi) * w;
    const a = project(rx * (1 + dc), lift + ds, rz * (1 + dc)), b = project(rx * (1 - dc), lift - ds, rz * (1 - dc));
    ctx.globalAlpha = lerp(S.back, 1, clamp(((a[2] + b[2]) / 2 + 1) / 2));
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
}`,
    }),

    // ── Harmonograph ───────────────────────────────────────────────────
    loader({
      slug: "harmonograph",
      name: "Harmonograph",
      description: "A pen of light tracing an endless curve. The figure eight, knot, weave and rose morph into one another as you switch.",
      tags: ["lissajous", "curve", "line", "trail", "canvas", "elegant"],
      cls: "am-harmono",
      size: 144,
      modes: [["infinity", "Infinity"], ["knot", "Knot"], ["weave", "Weave"], ["rose", "Rose"], ["orbit", "Orbit"]],
      modeDesc: "The figure the pen draws. Switching morphs the curve into its new shape.",
      params: [
        R("trail", "Trail", 0.3, 5, 0.05, 2.2, "", "How long the glowing tail is."),
        R("stroke", "Line width", 0.5, 5, 0.1, 2.2, "px", "Thickness of the pen at its head."),
        R("path", "Path opacity", 0, 0.5, 0.01, 0.1, "", "How visible the full figure is."),
        R("speed", "Speed", 0.2, 2, 0.05, 0.8, "", "How fast the pen moves."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 144), mode: word("--mode", "infinity"), trail: num("--trail", 2.2), stroke: num("--stroke", 2.2),
    path: num("--path", 0.1), speed: num("--speed", 0.8),
  };
}
let head = 0, drift = 0;
// A point on each figure, x and y from -1 to 1.
function at(m, s) {
  switch (m) {
    case "knot":
      return [Math.sin(3 * s + drift), Math.sin(2 * s)];
    case "weave":
      return [Math.sin(3 * s + drift), Math.sin(4 * s)];
    case "rose": {
      const r = Math.cos(3 * s);
      return [r * Math.cos(s + drift * 0.3), r * Math.sin(s + drift * 0.3)];
    }
    case "orbit":
      return [Math.cos(s) * (0.65 + 0.3 * Math.cos(5 * s + drift)), Math.sin(s) * (0.65 + 0.3 * Math.cos(5 * s + drift))];
    default:
      return [Math.sin(s + drift * 0.2), Math.sin(2 * s) * 0.6];
  }
}
function point(s) {
  if (blend >= 1) return at(mode, s);
  const a = at(prev, s), b = at(mode, s), e = smooth(blend);
  return [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
}
function draw(t, dt) {
  head += dt * TAU * 0.25 * S.speed;
  drift += dt * 0.35;
  const c = W / 2, rad = W / 2 - S.stroke * 2 - 2;
  ctx.lineCap = ctx.lineJoin = "round";
  if (S.path > 0) {
    ctx.globalAlpha = S.path;
    ctx.lineWidth = Math.max(0.5, S.stroke * 0.4);
    ctx.beginPath();
    for (let k = 0; k <= 240; k++) {
      const [x, y] = point((k / 240) * TAU);
      k ? ctx.lineTo(c + x * rad, c + y * rad) : ctx.moveTo(c + x * rad, c + y * rad);
    }
    ctx.stroke();
  }
  const steps = 70;
  let last = point(head - S.trail);
  for (let k = 1; k <= steps; k++) {
    const f = k / steps, p = point(head - S.trail * (1 - f));
    ctx.globalAlpha = f ** 1.8;
    ctx.lineWidth = S.stroke * (0.15 + 0.85 * f);
    ctx.beginPath();
    ctx.moveTo(c + last[0] * rad, c + last[1] * rad);
    ctx.lineTo(c + p[0] * rad, c + p[1] * rad);
    ctx.stroke();
    last = p;
  }
  ctx.globalAlpha = 1;
  dot(c + last[0] * rad, c + last[1] * rad, S.stroke * 0.9);
}`,
    }),

    // ── Contour ────────────────────────────────────────────────────────
    loader({
      slug: "contour",
      name: "Contour",
      description: "A stack of thin rings that sculpt a shape in 3D, like a topographic model. Sphere, hourglass, wave, sway and vase.",
      tags: ["3d", "rings", "contour", "lines", "canvas", "sculpture"],
      cls: "am-contour",
      size: 144,
      modes: [["sphere", "Sphere"], ["hourglass", "Hourglass"], ["wave", "Wave"], ["sway", "Sway"], ["vase", "Vase"]],
      modeDesc: "The shape the rings make. Switching sculpts one shape into the next.",
      params: [
        R("rings", "Rings", 6, 40, 1, 18, "", "Number of stacked rings."),
        R("stroke", "Line width", 0.4, 3, 0.05, 1, "px", "Thickness of each ring."),
        R("tilt", "Tilt", 5, 80, 1, 28, "deg", "How far the stack leans toward you."),
        R("back", "Back opacity", 0, 1, 0.01, 0.22, "", "How visible the far half of each ring is."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 144), mode: word("--mode", "sphere"), rings: Math.round(num("--rings", 18)), stroke: num("--stroke", 1),
    tilt: num("--tilt", 28), back: num("--back", 0.22),
  };
}
// Per ring and mode: [radius, sideways shift], y from -1 (top) to 1 (bottom).
function ring(m, y, t) {
  const round = Math.sqrt(Math.max(0, 1 - y * y));
  switch (m) {
    case "hourglass":
      return [0.22 + 0.72 * y * y + 0.04 * Math.sin(TAU * t * 0.4), 0];
    case "wave":
      return [round * (0.78 + 0.22 * Math.sin(6 * y - TAU * t * 0.55)), 0];
    case "sway":
      return [round * 0.8, 0.22 * Math.sin(TAU * t * 0.35 + y * 2.6)];
    case "vase":
      return [0.5 + 0.32 * Math.sin(y * 2.6 + TAU * t * 0.25), 0];
    default:
      return [round * (0.97 + 0.03 * Math.sin(TAU * t * 0.4)), 0];
  }
}
function draw(t) {
  const c = W / 2, tilt = ((S.tilt + 4 * Math.sin(TAU * t * 0.12)) * Math.PI) / 180, e = smooth(blend);
  const ct = Math.cos(tilt), st = Math.sin(tilt), rad = (W / 2 - 4) / (1 + st * 0.2), n = S.rings;
  ctx.lineWidth = S.stroke;
  for (let j = 0; j < n; j++) {
    const y = -1 + (2 * (j + 0.5)) / n;
    let v = ring(mode, y, t);
    if (blend < 1) {
      const a = ring(prev, y, t);
      v = [lerp(a[0], v[0], e), lerp(a[1], v[1], e)];
    }
    if (v[0] <= 0.01) continue;
    const cx = c + v[1] * rad, cy = c + y * rad * ct * 0.92, rx = v[0] * rad * 0.92, ry = rx * st;
    ctx.globalAlpha = S.back;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, Math.max(0.1, ry), 0, Math.PI, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, Math.max(0.1, ry), 0, 0, Math.PI);
    ctx.stroke();
  }
}`,
    }),

    // ── Portal ─────────────────────────────────────────────────────────
    loader({
      slug: "portal",
      name: "Portal",
      description: "An endless tunnel of rings flowing out from the middle. Round, square, twisting into a spiral, or breathing slowly.",
      tags: ["tunnel", "rings", "depth", "hypnotic", "canvas"],
      cls: "am-portal",
      size: 144,
      modes: [["tunnel", "Tunnel"], ["square", "Square"], ["twist", "Twist"], ["breathe", "Breathe"], ["inward", "Inward"]],
      modeDesc: "The shape and flow of the tunnel. Switching glides from one into the next.",
      params: [
        R("rings", "Rings", 4, 24, 1, 11, "", "Rings visible at once."),
        R("stroke", "Line width", 0.4, 3, 0.05, 1.1, "px", "Thickness of the nearest ring."),
        R("depth", "Depth", 1, 4, 0.05, 2.2, "", "How strongly rings speed up as they come closer."),
        R("corner", "Square corners", 0, 0.5, 0.01, 0.18, "", "Corner rounding in square and twist modes."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 144), mode: word("--mode", "tunnel"), rings: Math.round(num("--rings", 11)), stroke: num("--stroke", 1.1),
    depth: num("--depth", 2.2), corner: num("--corner", 0.18),
  };
}
let flow = 0;
// Per mode: [squareness, twist per ring, speed, size wobble]
const LOOK = { tunnel: [0, 0, 0.2, 0], square: [1, 0, 0.2, 0], twist: [1, 0.9, 0.16, 0], breathe: [0, 0, 0.06, 1], inward: [0, 0, -0.2, 0] };
function draw(t, dt) {
  const v = [0, 1, 2, 3].map((k) => mix((m) => (LOOK[m] || LOOK.tunnel)[k]));
  flow += dt * v[2];
  const c = W / 2, big = W / 2 - S.stroke - 1, n = S.rings;
  for (let i = 0; i < n; i++) {
    const z = fract(i / n + flow), s = z ** S.depth * (1 + v[3] * 0.08 * Math.sin(TAU * t * 0.4 - i));
    const r = big * s;
    if (r < 0.5) continue;
    ctx.globalAlpha = Math.sin(Math.PI * z) ** 0.8;
    ctx.lineWidth = S.stroke * (0.35 + 0.65 * z);
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(v[1] * z * TAU * 0.25);
    ctx.beginPath();
    if (v[0] < 0.01) ctx.arc(0, 0, r, 0, TAU);
    else {
      const half = r * lerp(1, 0.86, v[0]);
      ctx.roundRect(-half, -half, half * 2, half * 2, lerp(half, half * S.corner, v[0]));
    }
    ctx.stroke();
    ctx.restore();
  }
}`,
    }),

    // ── Pendulum Wave ──────────────────────────────────────────────────
    loader({
      slug: "pendulum-wave",
      name: "Pendulum Wave",
      description: "A row of pendulums, each a little faster than the last, drifting in and out of patterns. Also a snake, a sway and a cradle.",
      tags: ["pendulum", "physics", "wave", "swing", "canvas", "elegant"],
      cls: "am-pendulum",
      size: 176,
      css: wide("am-pendulum", 176, 120),
      sizeParam: R("size", "Width", 100, 360, 2, 176, "px", "Width of the row."),
      modes: [["wave", "Wave"], ["snake", "Snake"], ["sway", "Sway"], ["cradle", "Cradle"]],
      modeDesc: "How the pendulums swing. Switching eases them into the new rhythm.",
      params: [
        R("height", "Height", 60, 240, 2, 120, "px", "Height of the frame."),
        R("count", "Pendulums", 5, 24, 1, 13, "", "Number of pendulums."),
        R("bob", "Bob size", 2, 12, 0.5, 5, "px", "Diameter of each weight."),
        R("swing", "Swing", 5, 40, 1, 16, "deg", "How far each pendulum swings."),
        R("string", "String opacity", 0, 1, 0.01, 0.25, "", "How visible the strings are."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 176), height: num("--height", 120), mode: word("--mode", "wave"), count: Math.round(num("--count", 13)),
    bob: num("--bob", 5), swing: num("--swing", 16), string: num("--string", 0.25),
  };
}
// Angle of one pendulum in a mode, from -1 to 1 of the full swing.
function angle(m, i, n, t) {
  switch (m) {
    case "snake":
      return Math.sin(TAU * t * 0.5 - i * 0.45);
    case "sway":
      return Math.sin(TAU * t * 0.35) * (0.6 + 0.4 * Math.cos(i * 0.3));
    case "cradle": {
      const s = Math.sin(TAU * t * 0.55);
      return i === 0 ? Math.min(0, s) : i === n - 1 ? Math.max(0, s) : 0;
    }
    default:
      return Math.sin(TAU * t * 0.25 * ((16 + i) / 16));
  }
}
function draw(t) {
  const top = 3, len = H - top - S.bob - 3, amp = (S.swing * Math.PI) / 180;
  const n = S.count, pad = Math.min(W / 3, S.bob / 2 + 2 + len * Math.sin(amp)), gap = n > 1 ? (W - pad * 2) / (n - 1) : 0;
  ctx.lineWidth = 1;
  ctx.globalAlpha = S.string * 1.4;
  ctx.beginPath();
  ctx.moveTo(pad - 4, top);
  ctx.lineTo(W - pad + 4, top);
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const a = amp * mix((m) => angle(m, i, n, t)), x0 = pad + i * gap;
    const x = x0 + Math.sin(a) * len, y = top + Math.cos(a) * len;
    ctx.globalAlpha = S.string;
    ctx.beginPath();
    ctx.moveTo(x0, top);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    dot(x, y, S.bob / 2);
  }
}`,
    }),

    // ── Silk ───────────────────────────────────────────────────────────
    loader({
      slug: "silk",
      name: "Silk",
      description: "Fine threads lying side by side, lifted by a slow current. They drift, ripple, fold over and breathe like fabric.",
      tags: ["lines", "silk", "fabric", "flow", "canvas", "elegant"],
      cls: "am-silk",
      size: 200,
      css: wide("am-silk", 200, 112),
      sizeParam: R("size", "Width", 100, 400, 2, 200, "px", "Width of the cloth."),
      modes: [["drift", "Drift"], ["ripple", "Ripple"], ["fold", "Fold"], ["breathe", "Breathe"]],
      modeDesc: "How the cloth moves. Switching glides from one into the next.",
      params: [
        R("height", "Height", 40, 240, 2, 112, "px", "Height of the cloth."),
        R("threads", "Threads", 6, 48, 1, 22, "", "Number of lines."),
        R("lift", "Lift", 0, 1, 0.01, 0.45, "", "How high the current lifts the threads."),
        R("stroke", "Line width", 0.3, 2, 0.05, 0.8, "px", "Thickness of each thread."),
        R("fade", "Edge fade", 0, 1, 0.01, 0.7, "", "How much the threads fade toward the edges."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 200), height: num("--height", 112), mode: word("--mode", "drift"), threads: Math.round(num("--threads", 22)),
    lift: num("--lift", 0.45), stroke: num("--stroke", 0.8), fade: num("--fade", 0.7),
  };
}
let flow = 0;
const RATE = { drift: 0.18, ripple: 0.3, fold: 0.14, breathe: 0.1 };
// How far a thread is lifted at x (0–1), in a mode. j is the thread's place from 0 (top) to 1.
function lift(m, x, j, t) {
  switch (m) {
    case "ripple":
      return 0.7 * Math.exp(-(((x - (fract(t * 0.28) * 1.6 - 0.3)) / 0.16) ** 2)) * Math.sin(TAU * x * 2 - flow * 3) + 0.15 * Math.sin(TAU * x + flow);
    case "fold":
      return (0.55 * Math.sin(TAU * x * 0.8 + flow) + 0.25 * Math.sin(TAU * x * 1.7 - flow * 1.3)) * (j - 0.5) * 2.2;
    case "breathe":
      return 0.35 * Math.sin(TAU * x * 0.7 + flow) * (0.6 + 0.4 * Math.sin(TAU * t * 0.3));
    default:
      return 0.5 * Math.sin(TAU * x * 0.9 + flow + j * 0.9) + 0.3 * Math.sin(TAU * x * 1.6 - flow * 1.4 + j * 1.6);
  }
}
function draw(t, dt) {
  flow += dt * TAU * mix((m) => RATE[m] ?? 0.18);
  const n = S.threads, pad = 4, e = smooth(blend), reach = (H / 2) * S.lift;
  ctx.lineWidth = S.stroke;
  for (let i = 0; i < n; i++) {
    const j = n > 1 ? i / (n - 1) : 0.5, base = pad + j * (H - pad * 2);
    ctx.globalAlpha = 0.35 + 0.65 * Math.sin(Math.PI * (0.08 + 0.84 * j));
    ctx.beginPath();
    for (let s = 0; s <= 64; s++) {
      const x = s / 64, env = Math.sin(Math.PI * x) ** (0.5 + S.fade);
      const d = blend < 1 ? lerp(lift(prev, x, j, t), lift(mode, x, j, t), e) : lift(mode, x, j, t);
      const y = clamp(base + d * reach * env * (0.3 + 0.7 * Math.sin(Math.PI * j)), 1, H - 1);
      s ? ctx.lineTo(x * W, y) : ctx.moveTo(x * W, y);
    }
    ctx.stroke();
  }
}`,
    }),
  ];

  window.ANIMATIONS.splice(0, 0, ...LINES);
})();
