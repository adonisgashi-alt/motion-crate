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

    // ── Pendulum Wave ──────────────────────────────────────────────────
    loader({
      slug: "pendulum-wave",
      name: "Pendulum Wave",
      description: "A row of swinging weights, each a little faster than the last, drifting in and out of patterns. Also a snake, a sway and a cradle.",
      tags: ["pendulum", "physics", "wave", "swing", "canvas", "elegant"],
      cls: "am-pendulum",
      size: 176,
      css: wide("am-pendulum", 176, 80),
      sizeParam: R("size", "Width", 100, 360, 2, 176, "px", "Width of the row."),
      modes: [["wave", "Wave"], ["snake", "Snake"], ["sway", "Sway"], ["cradle", "Cradle"]],
      modeDesc: "How the pendulums swing. Switching eases them into the new rhythm.",
      params: [
        R("height", "Height", 40, 240, 2, 80, "px", "Height of the frame. Taller makes a flatter swing."),
        R("count", "Pendulums", 5, 24, 1, 13, "", "Number of pendulums."),
        R("bob", "Bob size", 2, 12, 0.5, 5, "px", "Diameter of each weight."),
        R("swing", "Swing", 5, 40, 1, 16, "deg", "How far each pendulum swings."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 176), height: num("--height", 80), mode: word("--mode", "wave"), count: Math.round(num("--count", 13)),
    bob: num("--bob", 5), swing: num("--swing", 16),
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
  // Only the weights are drawn; each still swings on the arc of its unseen string, centered in the frame.
  const lift = ((1 - Math.cos(amp)) * len) / 2;
  for (let i = 0; i < n; i++) {
    const a = amp * mix((m) => angle(m, i, n, t)), x0 = pad + i * gap;
    dot(x0 + Math.sin(a) * len, H / 2 + lift - (1 - Math.cos(a)) * len, S.bob / 2);
  }
}`,
    }),

  ];

  window.ANIMATIONS.splice(0, 0, ...LINES);
})();
