// Dot ensembles: many dots moving as one. Built on the canvas engine in loaders.js.
(function () {
  const { loader, R, SEG, opt } = window.CanvasLoader;

  const DOTS = [
    // ── Harmonic Rings ─────────────────────────────────────────────────
    loader({
      slug: "harmonic-rings",
      name: "Harmonic Rings",
      description: "Rings of dots turning at related speeds, so spirals appear, dissolve and line up again. Also counter-turning, gears, bloom and wave.",
      tags: ["rings", "dots", "spiral", "harmony", "canvas", "elegant"],
      cls: "am-harmonic",
      size: 144,
      modes: [["spiral", "Spiral"], ["counter", "Counter"], ["gears", "Gears"], ["bloom", "Bloom"], ["wave", "Wave"]],
      modeDesc: "How the rings turn together. Switching eases every ring into its new speed.",
      params: [
        R("rings", "Rings", 2, 10, 1, 6, "", "Number of rings."),
        R("per", "Dots per ring", 4, 32, 1, 12, "", "Dots on each ring."),
        R("dot", "Dot size", 1, 6, 0.1, 2.6, "px", "Size of the outer dots. Inner dots are smaller."),
        R("inner", "Inner opacity", 0, 1, 0.01, 0.35, "", "Opacity of the innermost ring."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 144), mode: word("--mode", "spiral"), rings: Math.round(num("--rings", 6)), per: Math.round(num("--per", 12)),
    dot: num("--dot", 2.6), inner: num("--inner", 0.35),
  };
}
const turn = [];
// Turns per second for ring k in a mode.
function rate(m, k) {
  switch (m) {
    case "counter":
      return 0.05 * (k + 1) * (k % 2 ? -1 : 1);
    case "gears":
      return (0.22 / (k + 1)) * (k % 2 ? -1 : 1);
    case "bloom":
      return 0.03;
    case "wave":
      return 0.04;
    default:
      return 0.035 * (k + 1);
  }
}
// Per ring, dot and mode: [radius change, dot size change]
function shape(m, k, a, t) {
  if (m === "bloom") {
    const p = Math.sin(TAU * t * 0.45 - k * 0.7);
    return [0.12 * p, 0.25 * p];
  }
  if (m === "wave") return [0.07 * Math.sin(3 * a - TAU * t * 0.4 + k * 0.8), 0];
  return [0, 0];
}
function draw(t, dt) {
  const n = S.rings, c = W / 2, out = W / 2 - S.dot * 2 - 2, e = smooth(blend);
  for (let k = 0; k < n; k++) {
    turn[k] = (turn[k] || 0) + dt * TAU * mix((m) => rate(m, k));
    const f = n > 1 ? k / (n - 1) : 1, r = out * (0.22 + 0.78 * f);
    for (let j = 0; j < S.per; j++) {
      const a = (j / S.per) * TAU + turn[k];
      let v = shape(mode, k, a, t);
      if (blend < 1) {
        const p = shape(prev, k, a, t);
        v = [lerp(p[0], v[0], e), lerp(p[1], v[1], e)];
      }
      const rr = r * (1 + v[0]);
      ctx.globalAlpha = lerp(S.inner, 1, f);
      dot(c + Math.cos(a) * rr, c + Math.sin(a) * rr, (S.dot / 2) * (0.55 + 0.45 * f) * (1 + v[1]));
    }
  }
}`,
    }),

    // ── Dot Morph ──────────────────────────────────────────────────────
    loader({
      slug: "dot-morph",
      name: "Dot Morph",
      description: "One cloud of dots that flows from shape to shape in 3D: sphere, cube, torus, double helix and wave. Cycle plays through them all.",
      tags: ["3d", "morph", "dots", "shapes", "canvas", "particles"],
      cls: "am-morph",
      size: 150,
      modes: [["cycle", "Cycle"], ["sphere", "Sphere"], ["cube", "Cube"], ["torus", "Torus"], ["helix", "Helix"], ["wave", "Wave"]],
      modeDesc: "The shape the dots make. Cycle flows through every shape on its own.",
      params: [
        R("count", "Dots", 80, 600, 10, 300, "", "Number of dots."),
        R("dot", "Dot size", 0.8, 4, 0.1, 1.9, "px", "Size of the nearest dots."),
        R("hold", "Hold", 0.5, 4, 0.1, 1.6, "s", "Cycle only: seconds each shape holds before flowing on."),
        R("tilt", "Tilt", 0, 60, 1, 22, "deg", "Leans the shape toward you."),
        R("back", "Back opacity", 0, 1, 0.01, 0.15, "", "How visible the far side is."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 150), mode: word("--mode", "cycle"), count: Math.round(num("--count", 300)), dot: num("--dot", 1.9),
    hold: num("--hold", 1.6), tilt: num("--tilt", 22), back: num("--back", 0.15),
  };
}
const SHAPES = ["sphere", "cube", "torus", "helix", "wave"];
let spin = 0;
// Where dot i sits in a shape, in a box from -1 to 1.
function at(m, i, n, t) {
  const u = (i + 0.5) / n;
  switch (m) {
    case "cube": {
      const face = i % 6, side = Math.ceil(Math.sqrt(n / 6)), g = Math.floor(i / 6);
      const a = ((g % side) / Math.max(1, side - 1)) * 2 - 1, b = (Math.floor(g / side) / Math.max(1, side - 1)) * 2 - 1, s = 0.62;
      const f = [[1, a, b], [-1, a, b], [a, 1, b], [a, -1, b], [a, b, 1], [a, b, -1]][face];
      return [f[0] * s, f[1] * s, f[2] * s];
    }
    case "torus": {
      const M = Math.round(Math.sqrt(n * 2.4)), m = Math.ceil(n / M), p = (TAU * (i % M)) / M, q = (TAU * (Math.floor(i / M) + (i % 2) * 0.5)) / m;
      const rr = 0.66 + 0.3 * Math.cos(q);
      return [rr * Math.cos(p), 0.3 * Math.sin(q), rr * Math.sin(p)];
    }
    case "helix": {
      const s = i % 2, y = u * 2 - 1, a = y * TAU * 1.1 + s * Math.PI;
      const rung = (i % 10) / 10;
      return i % 10 < 8 ? [0.5 * Math.cos(a), y * 0.95, 0.5 * Math.sin(a)] : [lerp(-0.5, 0.5, rung) * Math.cos(a), y * 0.95, lerp(-0.5, 0.5, rung) * Math.sin(a)];
    }
    case "wave": {
      const side = Math.ceil(Math.sqrt(n)), x = ((i % side) / (side - 1)) * 2 - 1, z = (Math.floor(i / side) / (side - 1)) * 2 - 1;
      return [x * 0.85, 0.2 * Math.sin(x * 3 + TAU * t * 0.4) * Math.cos(z * 2.5), z * 0.85];
    }
    default: {
      const y = 1 - 2 * u, r = Math.sqrt(1 - y * y), a = i * 2.399963;
      return [r * Math.cos(a) * 0.92, y * 0.92, r * Math.sin(a) * 0.92];
    }
  }
}
// Cycle walks through the shapes, holding each one, then flowing to the next.
function place(m, i, n, t) {
  if (m !== "cycle") return at(m, i, n, t);
  const step = S.hold + 1.2, k = t / step, a = Math.floor(k) % SHAPES.length, b = (a + 1) % SHAPES.length;
  const f = smooth(clamp((fract(k) * step - S.hold) / 1.2) * 1.15 - (i / n) * 0.15);
  const p = at(SHAPES[a], i, n, t), q = at(SHAPES[b], i, n, t);
  return [lerp(p[0], q[0], f), lerp(p[1], q[1], f), lerp(p[2], q[2], f)];
}
function draw(t, dt) {
  spin += dt * TAU * 0.08;
  const c = W / 2, rad = W / 2 - S.dot * 2, n = S.count, e = smooth(blend);
  const tl = (S.tilt * Math.PI) / 180, ct = Math.cos(tl), st = Math.sin(tl), cs = Math.cos(spin), ss = Math.sin(spin);
  for (let i = 0; i < n; i++) {
    let v = place(mode, i, n, t);
    if (blend < 1) {
      const p = place(prev, i, n, t);
      v = [lerp(p[0], v[0], e), lerp(p[1], v[1], e), lerp(p[2], v[2], e)];
    }
    const x = v[0] * cs + v[2] * ss, z = -v[0] * ss + v[2] * cs;
    const y = v[1] * ct - z * st, z2 = z * ct + v[1] * st, depth = clamp((z2 + 1) / 2);
    ctx.globalAlpha = lerp(S.back, 1, depth);
    dot(c + x * rad, c + y * rad, (S.dot / 2) * (0.45 + 0.55 * depth));
  }
}`,
    }),

    // ── Dot Field ──────────────────────────────────────────────────────
    loader({
      slug: "dot-field",
      name: "Dot Field",
      description: "A sheet of dots seen in perspective, moving like water: ripples from the middle, a rolling swell, raindrops, a slow breath or a swirl.",
      tags: ["3d", "grid", "water", "ripple", "dots", "canvas"],
      cls: "am-field",
      size: 160,
      modes: [["ripple", "Ripple"], ["swell", "Swell"], ["rain", "Rain"], ["breathe", "Breathe"], ["swirl", "Swirl"]],
      modeDesc: "How the surface moves. Switching glides from one into the next.",
      params: [
        R("count", "Dots per row", 8, 26, 1, 15, "", "The sheet is this many dots square."),
        R("dot", "Dot size", 0.8, 4, 0.1, 2, "px", "Size of the nearest dots."),
        R("rise", "Wave height", 0, 0.6, 0.01, 0.32, "", "How high the surface rises."),
        R("tilt", "Tilt", 20, 80, 1, 58, "deg", "Viewing angle. Lower looks along the surface."),
        R("back", "Far opacity", 0, 1, 0.01, 0.2, "", "How visible the far edge is."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 160), mode: word("--mode", "ripple"), count: Math.round(num("--count", 15)), dot: num("--dot", 2),
    rise: num("--rise", 0.32), tilt: num("--tilt", 58), back: num("--back", 0.2),
  };
}
let spin = 0;
// Height of the surface at x, z (-1 to 1) in a mode, and a sideways turn for swirl.
function surface(m, x, z, t) {
  const d = Math.hypot(x, z);
  switch (m) {
    case "swell":
      return [Math.sin(x * 2.6 + TAU * t * 0.3) * Math.cos(z * 2.2 + TAU * t * 0.22), 0];
    case "rain": {
      let h = 0;
      for (let k = 0; k < 3; k++) {
        const ph = t * 0.5 + k / 3, cyc = Math.floor(ph), age = fract(ph);
        const cx = hash(cyc * 3.1 + k) * 1.6 - 0.8, cz = hash(cyc * 5.7 + k + 9) * 1.6 - 0.8;
        const r = Math.hypot(x - cx, z - cz);
        h += Math.sin((r - age * 1.6) * 9) * Math.exp(-(((r - age * 1.6) / 0.22) ** 2)) * (1 - age);
      }
      return [h * 0.9, 0];
    }
    case "breathe":
      return [0.6 * Math.sin(TAU * t * 0.3) * Math.cos(d * 2.4), 0];
    case "swirl":
      return [0.25 * Math.sin(d * 5 - TAU * t * 0.5), Math.sin(TAU * t * 0.2) * (1.2 - d) * 0.9];
    default:
      return [Math.sin(d * 7 - TAU * t * 0.6) * (1 - d * 0.45), 0];
  }
}
function draw(t, dt) {
  spin += dt * TAU * 0.025;
  const n = S.count, c = W / 2, e = smooth(blend), tl = (S.tilt * Math.PI) / 180, ct = Math.cos(tl), st = Math.sin(tl);
  const rad = W * 0.36;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const gx = (i / (n - 1)) * 2 - 1, gz = (j / (n - 1)) * 2 - 1;
      let v = surface(mode, gx, gz, t);
      if (blend < 1) {
        const p = surface(prev, gx, gz, t);
        v = [lerp(p[0], v[0], e), lerp(p[1], v[1], e)];
      }
      const a = spin + v[1], ca = Math.cos(a), sa = Math.sin(a);
      const x = gx * ca - gz * sa, z = gx * sa + gz * ca, y = -v[0] * S.rise;
      const y2 = y * ct - z * st, z2 = z * ct + y * st, persp = 1 / (1 + z2 * 0.28);
      const near = clamp((z2 + 1.2) / 2.4);
      ctx.globalAlpha = lerp(S.back, 1, near) * (0.7 + 0.3 * clamp(v[0] * 0.5 + 0.5));
      dot(c + x * rad * persp, c + y2 * rad * persp, (S.dot / 2) * persp * (0.6 + 0.4 * near));
    }
}`,
    }),

    // ── Shape Shift ────────────────────────────────────────────────────
    loader({
      slug: "shape-shift",
      name: "Shape Shift",
      description: "A chain of dots running along a path that bends from circle to square to triangle to infinity to flower, with a swell rolling through it.",
      tags: ["dots", "shapes", "morph", "path", "canvas", "chain"],
      cls: "am-shift",
      size: 132,
      modes: [["cycle", "Cycle"], ["circle", "Circle"], ["square", "Square"], ["triangle", "Triangle"], ["infinity", "Infinity"], ["flower", "Flower"]],
      modeDesc: "The path the dots follow. Cycle bends through every shape on its own.",
      params: [
        R("count", "Dots", 6, 48, 1, 18, "", "Dots in the chain."),
        R("dot", "Dot size", 1, 8, 0.1, 3.4, "px", "Size of each dot at rest."),
        R("swell", "Swell", 0, 1, 0.01, 0.55, "", "How much the rolling swell grows the dots."),
        R("speed", "Speed", 0, 2, 0.05, 0.6, "", "How fast the chain travels along the path."),
        R("hold", "Hold", 0.5, 4, 0.1, 1.4, "s", "Cycle only: seconds each shape holds."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 132), mode: word("--mode", "cycle"), count: Math.round(num("--count", 18)), dot: num("--dot", 3.4),
    swell: num("--swell", 0.55), speed: num("--speed", 0.6), hold: num("--hold", 1.4),
  };
}
const SHAPES = ["circle", "square", "triangle", "infinity", "flower"];
let travel = 0;
const polygon = (k, u, turn) => {
  const s = Math.floor(u * k), f = fract(u * k), a0 = (s / k) * TAU + turn, a1 = ((s + 1) / k) * TAU + turn;
  return [lerp(Math.cos(a0), Math.cos(a1), f), lerp(Math.sin(a0), Math.sin(a1), f)];
};
// A point at u (0–1) around each path, x and y from -1 to 1.
function at(m, u) {
  const a = u * TAU - Math.PI / 2;
  switch (m) {
    case "square":
      return polygon(4, u, -Math.PI / 4).map((x) => x * 1.12);
    case "triangle": {
      const p = polygon(3, u, -Math.PI / 2);
      return [p[0] * 1.05, p[1] * 1.05 + 0.2];
    }
    case "infinity":
      return [Math.cos(a), Math.sin(2 * a) * 0.55];
    case "flower": {
      const r = 0.72 + 0.28 * Math.cos(5 * (a + Math.PI / 2));
      return [Math.cos(a) * r, Math.sin(a) * r];
    }
    default:
      return [Math.cos(a), Math.sin(a)];
  }
}
function place(m, u, t, f0) {
  if (m !== "cycle") return at(m, u);
  const step = S.hold + 1, k = t / step, a = Math.floor(k) % SHAPES.length, b = (a + 1) % SHAPES.length;
  const f = smooth(clamp((fract(k) * step - S.hold) / 1) * 1.15 - f0 * 0.15);
  const p = at(SHAPES[a], u), q = at(SHAPES[b], u);
  return [lerp(p[0], q[0], f), lerp(p[1], q[1], f)];
}
function draw(t, dt) {
  travel += dt * 0.12 * S.speed;
  const n = S.count, c = W / 2, rad = W / 2 - S.dot * (1 + S.swell) - 2, e = smooth(blend);
  for (let i = 0; i < n; i++) {
    const u = fract(i / n + travel);
    let v = place(mode, u, t, i / n);
    if (blend < 1) {
      const p = place(prev, u, t, i / n);
      v = [lerp(p[0], v[0], e), lerp(p[1], v[1], e)];
    }
    const k = (0.5 + 0.5 * Math.sin(TAU * (i / n) * 2 - TAU * t * 0.6)) ** 2;
    ctx.globalAlpha = 0.4 + 0.6 * k;
    dot(c + v[0] * rad, c + v[1] * rad, (S.dot / 2) * (1 + S.swell * k));
  }
}`,
    }),
  ];

  window.ANIMATIONS.splice(0, 0, ...DOTS);
})();
