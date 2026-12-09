// Shapes & forms: familiar objects with weight, depth and a little physics. Built on the canvas engine in loaders.js.
(function () {
  const { loader, R, SEG, opt } = window.CanvasLoader;
  const forms = (o) => loader({ category: "forms", ...o });

  const FORMS = [
    // ── Cube ───────────────────────────────────────────────────────────
    forms({
      slug: "cube",
      name: "Cube",
      description: "A solid, shaded cube that rolls across the floor, spins on its corner, flips, or bursts into eight pieces and snaps back together.",
      tags: ["3d", "cube", "box", "roll", "shapes", "canvas"],
      cls: "am-cube",
      size: 150,
      modes: [["roll", "Roll"], ["spin", "Spin"], ["flip", "Flip"], ["burst", "Burst"]],
      modeDesc: "What the cube does. Switching cross-fades from one into the next.",
      params: [
        R("scale", "Cube size", 0.5, 1.2, 0.01, 0.85, "", "Size of the cube in its frame."),
        R("shade", "Shading", 0, 1, 0.01, 0.75, "", "How strongly the faces are lit and shaded."),
        R("edge", "Edge width", 0, 2.5, 0.05, 1, "px", "Thickness of the outline. 0 hides it."),
        R("yaw", "Angle", 0, 90, 1, 32, "deg", "How far the cube is turned toward you."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 150), mode: word("--mode", "roll"), scale: num("--scale", 0.85), shade: num("--shade", 0.75),
    edge: num("--edge", 1), yaw: num("--yaw", 32),
  };
}
const CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => [b & 1 ? 1 : -1, b & 2 ? 1 : -1, b & 4 ? 1 : -1]);
const FACES = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
const LIGHT = [-0.35, 0.8, 0.5];
const rotX = (p, a) => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)];
const rotY = (p, a) => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
const rotZ = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]];
let base = [228, 228, 231];
// The cubes a mode shows right now, each as its eight corners in the world (y up), plus floor marks.
function scene(m, t) {
  if (m === "spin") {
    const a = t * TAU * 0.18, bob = 0.06 * Math.sin(TAU * t * 0.5);
    return { cubes: [CORNERS.map((c) => { let p = rotZ(c, Math.PI / 4); p = rotX(p, 0.6155); p = rotY(p, a); return [p[0] * 0.78, p[1] * 0.78 + bob, p[2] * 0.78]; })] };
  }
  if (m === "flip") {
    const k = Math.floor(t * 0.7), e = smooth(clamp(fract(t * 0.7) * 1.4)), a = (e * Math.PI) / 2;
    const r = [rotX, rotY, rotZ][k % 3];
    return { cubes: [CORNERS.map((c) => r(c, a).map((x) => x * 0.8))] };
  }
  if (m === "burst") {
    const g = 0.85 * Math.sin(Math.PI * smooth(fract(t * 0.38))) ** 2, a = t * TAU * 0.06;
    const cubes = [];
    for (const o of CORNERS) cubes.push(CORNERS.map((c) => rotY([(o[0] * (1 + g) + c[0]) * 0.42, (o[1] * (1 + g) + c[1]) * 0.42, (o[2] * (1 + g) + c[2]) * 0.42], a)));
    return { cubes };
  }
  // Roll: tip over the bottom-right edge, a quarter turn at a time, while the floor slides past.
  const p = fract(t * 0.55), e = smooth(clamp(p * 1.35)), th = (e * Math.PI) / 2, cs = Math.cos(th), sn = Math.sin(th);
  const cube = CORNERS.map((c) => {
    const x = c[0] - 1, y = c[1] + 1;
    return [(1 + x * cs + y * sn - 2 * e) * 0.62, (-1 - x * sn + y * cs + 0.35) * 0.62, c[2] * 0.62];
  });
  return { cubes: [cube], floor: (Math.floor(t * 0.55) + e) * 1.24 };
}
function render(m, t, w) {
  if (w <= 0.001) return;
  const sc = scene(m, t), c = W / 2, s = (W / 2) * 0.62 * S.scale, yaw = (S.yaw * Math.PI) / 180, pitch = 0.42;
  const cam = (p) => rotX(rotY(p, yaw), pitch);
  const scr = (p) => [c + p[0] * s, c - p[1] * s];
  if (sc.floor !== undefined) {
    ctx.lineWidth = 1;
    for (let k = -3; k <= 3; k++) {
      const x0 = k * 0.9 - fract(sc.floor / 0.9) * 0.9;
      const a = scr(cam([x0 - 0.18, -0.4, 0.75])), b = scr(cam([x0 + 0.18, -0.4, 0.75]));
      ctx.strokeStyle = rgba(base, w * 0.35 * (1 - Math.abs(k) / 3.5));
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
  }
  const cubes = sc.cubes.map((v) => {
    const pts = v.map(cam), mid = pts.reduce((q, p) => [q[0] + p[0] / 8, q[1] + p[1] / 8, q[2] + p[2] / 8], [0, 0, 0]);
    return { pts, mid };
  }).sort((a, b) => a.mid[2] - b.mid[2]);
  const L = Math.hypot(...LIGHT);
  for (const { pts, mid } of cubes) {
    for (const f of FACES) {
      const q = f.map((i) => pts[i]);
      const fc = q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4, a[2] + p[2] / 4], [0, 0, 0]);
      const n = [fc[0] - mid[0], fc[1] - mid[1], fc[2] - mid[2]], nl = Math.hypot(...n) || 1;
      if (n[2] / nl < 0.01) continue;
      const lit = Math.max(0, (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / (nl * L));
      ctx.beginPath();
      q.map(scr).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      ctx.fillStyle = rgba(base, w * lerp(0.55, 0.2 + 0.75 * lit, S.shade));
      ctx.fill();
      if (S.edge > 0) {
        ctx.lineWidth = S.edge;
        ctx.lineJoin = "round";
        ctx.strokeStyle = rgba(base, w);
        ctx.stroke();
      }
    }
  }
}
function draw(t) {
  base = rgb(word("--c", "#e4e4e7"));
  const e = smooth(blend);
  if (blend < 1) render(prev, t, 1 - e);
  render(mode, t, e);
}`,
    }),

    // ── Flip Tiles ─────────────────────────────────────────────────────
    forms({
      slug: "flip-tiles",
      name: "Flip Tiles",
      description: "A grid of tiles turning over like cards: in a wave, a spiral, at random or on a checkerboard, or toppling forward like dominoes.",
      tags: ["tiles", "flip", "cards", "grid", "shapes", "canvas"],
      cls: "am-tiles",
      size: 120,
      modes: [["wave", "Wave"], ["spiral", "Spiral"], ["random", "Random"], ["checker", "Checker"], ["domino", "Domino"]],
      modeDesc: "The order tiles turn in. Switching hands each tile over smoothly.",
      params: [
        R("grid", "Grid", 2, 6, 1, 3, "", "Tiles per row."),
        R("gap", "Gap", 0, 16, 0.5, 6, "px", "Space between tiles."),
        R("radius", "Corner radius", 0, 12, 0.5, 2, "px", "Roundness of each tile."),
        R("back", "Back style", 0, 1, 0.01, 0.5, "", "Opacity of a tile's outlined back."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 120), mode: word("--mode", "wave"), grid: Math.round(num("--grid", 3)), gap: num("--gap", 6),
    radius: num("--radius", 2), back: num("--back", 0.5),
  };
}
let order = [], builtG = 0;
function build() {
  if (builtG === S.grid) return;
  builtG = S.grid;
  const g = S.grid;
  order = new Array(g * g);
  let top = 0, left = 0, bottom = g - 1, right = g - 1, k = 0;
  while (top <= bottom && left <= right) {
    for (let i = left; i <= right; i++) order[top * g + i] = k++;
    for (let j = top + 1; j <= bottom; j++) order[j * g + right] = k++;
    if (top < bottom) for (let i = right - 1; i >= left; i--) order[bottom * g + i] = k++;
    if (left < right) for (let j = bottom - 1; j > top; j--) order[j * g + left] = k++;
    top++, left++, bottom--, right--;
  }
}
// How far a tile has turned (0 = face up, 1 = face down, 2 = face up again).
function turn(m, i, j, t) {
  const g = S.grid, total = g * g, c = fract(t * 0.3) * 2;
  let d;
  if (m === "spiral") d = (order[j * g + i] / total) * 0.6;
  else if (m === "random") d = hash(j * g + i + Math.floor(t * 0.3) * 13) * 0.6;
  else if (m === "checker") d = ((i + j) % 2) * 0.3;
  else d = ((i + j) / (2 * (g - 1) || 1)) * 0.6;
  return smooth(clamp((c - d) / 0.4)) + smooth(clamp((c - 1 - d) / 0.4));
}
function draw(t) {
  build();
  const g = S.grid, cell = (W - S.gap * (g - 1)) / g, e = smooth(blend), base = rgb(word("--c", "#e4e4e7"));
  const tip = mix((m) => (m === "domino" ? 1 : 0));
  for (let j = 0; j < g; j++)
    for (let i = 0; i < g; i++) {
      const f = blend < 1 ? lerp(turn(prev, i, j, t), turn(mode, i, j, t), e) : turn(mode, i, j, t);
      const cos = Math.cos(Math.PI * f), front = cos >= 0, k = Math.abs(cos);
      const x = i * (cell + S.gap) + cell / 2, y = j * (cell + S.gap) + cell / 2;
      const w = cell * lerp(k, 1, tip), h = cell * lerp(1, k, tip), lean = tip * (1 - k) * cell * 0.5 * (front ? 1 : -1);
      if (w < 0.5 || h < 0.5) continue;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - h / 2 + lean * 0.4, w, h, Math.min(S.radius, w / 2, h / 2));
      if (front) {
        ctx.fillStyle = rgba(base, 0.45 + 0.55 * k);
        ctx.fill();
      } else {
        ctx.fillStyle = rgba(base, S.back * 0.4 * (0.5 + 0.5 * k));
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = rgba(base, S.back * (0.5 + 0.5 * k));
        ctx.stroke();
      }
    }
}`,
    }),

    // ── Bounce ─────────────────────────────────────────────────────────
    forms({
      slug: "bounce",
      name: "Bounce",
      description: "A ball with real squash and stretch and a soft shadow. Bounce, a trio, hop back and forth, or a drip that lands with a ripple.",
      tags: ["ball", "bounce", "physics", "squash", "shapes", "canvas"],
      cls: "am-bounce",
      size: 132,
      modes: [["bounce", "Bounce"], ["trio", "Trio"], ["hop", "Hop"], ["drip", "Drip"]],
      modeDesc: "How the ball moves. Switching cross-fades from one into the next.",
      params: [
        R("ball", "Ball size", 6, 40, 0.5, 18, "px", "Diameter of the ball."),
        R("jump", "Jump height", 0.2, 1, 0.01, 0.62, "", "How high it bounces, as a share of the frame."),
        R("squash", "Squash", 0, 0.6, 0.01, 0.32, "", "How much the ball squashes on landing."),
        R("shadow", "Shadow", 0, 1, 0.01, 0.35, "", "Opacity of the shadow."),
      ],
      body: `
function read() {
  return {
    size: num("--size", 132), mode: word("--mode", "bounce"), ball: num("--ball", 18), jump: num("--jump", 0.62),
    squash: num("--squash", 0.32), shadow: num("--shadow", 0.35),
  };
}
let base = [228, 228, 231];
// One ball at x (-1 to 1) on its arc. p runs 0 to 1 from one landing to the next.
function ball(x, p, w, r, rise) {
  const floor = W - 6 - S.ball * 0.25, air = 4 * p * (1 - p), y = floor - r - air * rise;
  const land = Math.exp(-((Math.min(p, 1 - p) / 0.07) ** 2)), speed = Math.abs(1 - 2 * p);
  const sy = (1 - S.squash * land) * (1 + 0.14 * speed * (1 - land)), sx = 1 / Math.sqrt(sy);
  const cx = W / 2 + x * (W / 2 - r * 1.6);
  ctx.fillStyle = rgba(base, S.shadow * w * (1 - 0.7 * air));
  ctx.beginPath();
  ctx.ellipse(cx, floor + 1, r * (1.15 - 0.55 * air), r * 0.22 * (1 - 0.5 * air), 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = rgba(base, w);
  ctx.beginPath();
  ctx.ellipse(cx, y + r * (1 - sy), r * sx, r * sy, 0, 0, TAU);
  ctx.fill();
}
function render(m, t, w) {
  if (w <= 0.001) return;
  const r = S.ball / 2, rise = (W - S.ball - 12) * S.jump;
  if (m === "trio") {
    for (let k = 0; k < 3; k++) ball((k - 1) * 0.55, fract(t * 0.85 + k / 3), w, r * 0.8, rise * 0.8);
    return;
  }
  if (m === "hop") {
    const q = fract(t * 0.22) * 6, n = Math.floor(q), at = (i) => -0.8 + 0.53 * (i <= 3 ? i : 6 - i);
    ball(lerp(at(n), at(n + 1), smooth(fract(q))), fract(q), w, r, rise * 0.55);
    return;
  }
  if (m === "drip") {
    const p = fract(t * 0.55), floor = W - 6 - S.ball * 0.25;
    if (p < 0.55) {
      const f = (p / 0.55) ** 2, y = lerp(r + 4, floor - r, f), stretch = 1 + 0.5 * f;
      ctx.fillStyle = rgba(base, w);
      ctx.beginPath();
      ctx.ellipse(W / 2, y, (r * 0.75) / Math.sqrt(stretch), r * 0.75 * stretch, 0, 0, TAU);
      ctx.fill();
    } else {
      const q = (p - 0.55) / 0.45;
      ctx.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) {
        const u = clamp(q * 1.3 - k * 0.18);
        if (u <= 0 || u >= 1) continue;
        ctx.strokeStyle = rgba(base, w * (1 - u));
        ctx.beginPath();
        ctx.ellipse(W / 2, floor, r * 0.5 + u * W * 0.42, (r * 0.5 + u * W * 0.42) * 0.22, 0, 0, TAU);
        ctx.stroke();
      }
      const s = Math.sin(Math.PI * clamp(q * 2.5));
      ctx.fillStyle = rgba(base, w);
      ctx.beginPath();
      ctx.ellipse(W / 2, floor - r * 0.2 * s, r * 0.9 * s, r * 0.35 * s, 0, 0, TAU);
      ctx.fill();
    }
    return;
  }
  ball(0, fract(t * 0.75), w, r, rise);
}
function draw(t) {
  base = rgb(word("--c", "#e4e4e7"));
  const e = smooth(blend);
  if (blend < 1) render(prev, t, 1 - e);
  render(mode, t, e);
}`,
    }),

    // ── Hourglass ──────────────────────────────────────────────────────
    forms({
      slug: "hourglass",
      name: "Hourglass",
      description: "Sand pours through the neck in a fine stream, piles up below, and the glass flips over with a little overshoot to start again.",
      tags: ["hourglass", "sand", "timer", "wait", "shapes", "canvas"],
      cls: "am-hourglass",
      size: 120,
      label: "Waiting",
      modes: [["classic", "Classic"], ["minimal", "Minimal"], ["quick", "Quick"]],
      modeDesc: "Classic shows the glass. Minimal shows only the sand. Quick pours faster.",
      params: [
        R("pour", "Pour time", 1, 8, 0.1, 3, "s", "Seconds for the sand to run through."),
        R("stroke", "Glass width", 0.5, 3, 0.05, 1.4, "px", "Thickness of the glass outline."),
        R("fill", "Sand opacity", 0.2, 1, 0.01, 0.9, "", "Opacity of the sand."),
      ],
      body: `
function read() {
  return { size: num("--size", 120), mode: word("--mode", "classic"), pour: num("--pour", 3), stroke: num("--stroke", 1.4), fill: num("--fill", 0.9) };
}
let base = [228, 228, 231], clock2 = 0;
const backOut = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
function draw(t, dt) {
  base = rgb(word("--c", "#e4e4e7"));
  const quick = mix((m) => (m === "quick" ? 1 : 0)), glass = mix((m) => (m === "minimal" ? 0 : 1));
  clock2 += dt / lerp(S.pour, S.pour * 0.45, quick);
  const cycle = 1 + 0.35, k = clock2 % cycle, p = clamp(k), flip = k > 1 ? backOut(clamp((k - 1) / 0.35)) : 0;
  const c = W / 2, h = W * 0.4, w = W * 0.3, neck = 2;
  ctx.save();
  ctx.translate(c, c);
  ctx.rotate(flip * Math.PI);
  // Glass: two bulbs meeting at a narrow neck, with caps top and bottom.
  if (glass > 0.01) {
    ctx.strokeStyle = rgba(base, glass);
    ctx.lineWidth = S.stroke;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-w, -h);
    ctx.bezierCurveTo(-w, -h * 0.35, -neck, -h * 0.15, -neck, 0);
    ctx.bezierCurveTo(-neck, h * 0.15, -w, h * 0.35, -w, h);
    ctx.lineTo(w, h);
    ctx.bezierCurveTo(w, h * 0.35, neck, h * 0.15, neck, 0);
    ctx.bezierCurveTo(neck, -h * 0.15, w, -h * 0.35, w, -h);
    ctx.closePath();
    ctx.stroke();
    ctx.lineWidth = S.stroke * 1.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-w - 4, -h - 2), ctx.lineTo(w + 4, -h - 2);
    ctx.moveTo(-w - 4, h + 2), ctx.lineTo(w + 4, h + 2);
    ctx.stroke();
  }
  const sand = rgba(base, S.fill), inset = 0.82, sw = w * inset;
  ctx.fillStyle = sand;
  // Top: what is left sits in the funnel above the neck.
  const top = Math.sqrt(1 - p);
  if (top > 0.01) {
    const yTop = -h * 0.9 * top, x = sw * top;
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.lineTo(-x, yTop);
    ctx.quadraticCurveTo(0, yTop + h * 0.08 * top, x, yTop);
    ctx.closePath();
    ctx.fill();
  }
  // Bottom: a mound that grows from the floor.
  if (p > 0.01) {
    const y1 = h * 0.94 * Math.sqrt(1 - p), xw = (sw * y1) / (h * 0.94), peak = h * 0.14 * Math.sin(Math.PI * Math.min(1, p * 1.2));
    ctx.beginPath();
    ctx.moveTo(-sw, h * 0.94);
    ctx.lineTo(sw, h * 0.94);
    ctx.lineTo(xw, y1);
    ctx.quadraticCurveTo(0, y1 - peak * 2, -xw, y1);
    ctx.closePath();
    ctx.fill();
  }
  // The falling stream.
  if (p > 0.005 && p < 0.985) {
    const floor = h * 0.94 * Math.sqrt(1 - p) - h * 0.1 * Math.sin(Math.PI * Math.min(1, p * 1.2));
    for (let y = 2; y < floor; y += 3.2) {
      const jitter = fract(y * 0.37 - clock2 * 9);
      ctx.globalAlpha = 0.5 + 0.5 * jitter;
      ctx.fillRect(-0.6, y + jitter * 2, 1.2, 1.6);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}`,
    }),

    // ── Iris ───────────────────────────────────────────────────────────
    forms({
      slug: "iris",
      name: "Iris",
      description: "A camera aperture whose blades open and close, a flower of overlapping petals, a spinning spirograph and nested twisting squares.",
      tags: ["aperture", "iris", "camera", "petals", "geometry", "canvas"],
      cls: "am-iris",
      size: 132,
      modes: [["aperture", "Aperture"], ["bloom", "Bloom"], ["spiro", "Spiro"], ["twist", "Twist"]],
      modeDesc: "Which form it takes. Switching cross-fades from one into the next.",
      params: [
        R("blades", "Blades", 3, 12, 1, 7, "", "Aperture blades, petals, loops or sides."),
        R("open", "Opening", 0.2, 1, 0.01, 0.8, "", "How wide the aperture and petals open."),
        R("stroke", "Line width", 0.5, 3, 0.05, 1, "px", "Thickness of the outlines."),
        R("tone", "Blade contrast", 0, 1, 0.01, 0.4, "", "Difference in shade between neighboring blades."),
      ],
      body: `
function read() {
  return { size: num("--size", 132), mode: word("--mode", "aperture"), blades: Math.round(num("--blades", 7)), open: num("--open", 0.8), stroke: num("--stroke", 1), tone: num("--tone", 0.4) };
}
let base = [228, 228, 231], flow = 0;
function render(m, t, w) {
  if (w <= 0.001) return;
  const c = W / 2, R = W / 2 - 3, k = S.blades, o = 0.5 - 0.5 * Math.cos(TAU * t * 0.3);
  ctx.lineWidth = S.stroke;
  ctx.lineJoin = "round";
  if (m === "bloom") {
    for (let i = 0; i < k; i++) {
      const a = (i / k) * TAU + flow * 0.4, len = R * (0.3 + 0.7 * o * S.open);
      ctx.save();
      ctx.translate(c + Math.cos(a) * len * 0.5, c + Math.sin(a) * len * 0.5);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, 0, len * 0.5, Math.max(1, R * 0.2 * (0.6 + 0.4 * o)), 0, 0, TAU);
      ctx.fillStyle = rgba(base, w * 0.22);
      ctx.fill();
      ctx.strokeStyle = rgba(base, w * 0.9);
      ctx.stroke();
      ctx.restore();
    }
    return;
  }
  if (m === "spiro") {
    ctx.strokeStyle = rgba(base, w * 0.85);
    for (let i = 0; i < k; i++) {
      ctx.beginPath();
      ctx.ellipse(c, c, R * 0.95, R * (0.25 + 0.2 * Math.sin(TAU * t * 0.25)), (i / k) * Math.PI + flow, 0, TAU);
      ctx.stroke();
    }
    return;
  }
  if (m === "twist") {
    const sides = Math.max(3, Math.min(k, 6)), n = 12, spin = 0.12 * Math.sin(TAU * t * 0.25);
    for (let i = 0; i < n; i++) {
      const r = R * (1 - i / n), a = flow * 0.5 + i * spin;
      ctx.strokeStyle = rgba(base, w * (0.35 + 0.65 * (1 - i / n)));
      ctx.beginPath();
      for (let s = 0; s <= sides; s++) {
        const q = (s / sides) * TAU + a - Math.PI / 2;
        s ? ctx.lineTo(c + Math.cos(q) * r, c + Math.sin(q) * r) : ctx.moveTo(c + Math.cos(q) * r, c + Math.sin(q) * r);
      }
      ctx.stroke();
    }
    return;
  }
  // Aperture: blades tile the ring between the outer circle and a k-sided opening that turns as it widens.
  const hole = R * (0.12 + 0.68 * o * S.open), turnA = o * 0.9 + flow * 0.15, twist = 0.55;
  const vert = (i) => [c + Math.cos((i / k) * TAU + turnA) * hole, c + Math.sin((i / k) * TAU + turnA) * hole];
  for (let i = 0; i < k; i++) {
    const a0 = (i / k) * TAU + turnA + twist, a1 = ((i + 1) / k) * TAU + turnA + twist, v0 = vert(i), v1 = vert(i + 1);
    ctx.beginPath();
    ctx.moveTo(v0[0], v0[1]);
    ctx.lineTo(c + Math.cos(a0) * R, c + Math.sin(a0) * R);
    ctx.arc(c, c, R, a0, a1);
    ctx.lineTo(v1[0], v1[1]);
    ctx.closePath();
    ctx.fillStyle = rgba(base, w * (0.85 - S.tone * (i % 2 ? 0.5 : 0) - S.tone * 0.25 * (i % 3 === 0 ? 1 : 0)));
    ctx.fill();
  }
  ctx.strokeStyle = rgba(base, w);
  ctx.beginPath();
  ctx.arc(c, c, R, 0, TAU);
  ctx.stroke();
}
function draw(t, dt) {
  flow += dt * TAU * 0.06;
  base = rgb(word("--c", "#e4e4e7"));
  const e = smooth(blend);
  if (blend < 1) render(prev, t, 1 - e);
  render(mode, t, e);
}`,
    }),
  ];

  window.ANIMATIONS.splice(0, 0, ...FORMS);
})();
