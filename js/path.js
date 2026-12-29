// The camera's way through the views you saved yourself.
// Each stretch gets time in proportion to how far the picture travels in it, so the pace stays even, and the way
// through the views is one smooth curve.
const read = v => [v.th, v.ph, Math.log(v.z), ...v.t, ...v.f], angle = Math.PI / 2;
// How far apart two views look: turning, zooming, sliding and moving the focus, on about the same scale. Up close, everything moves more in the picture.
const gap = (a, b) => Math.hypot(...a.map((x, i) => b[i] - x)), depth = v => v.f.map((x, i) => x - v.t[i]);
const apart = (a, b) => Math.hypot(b.th - a.th, b.ph - a.ph, 1.5 * Math.log(b.z / a.z), 4 * gap(a.t, b.t), 2 * gap(depth(a), depth(b))) / Math.sqrt(a.z * b.z);

// Share of the way covered at moment u. It picks up speed, keeps it, then brakes to a clear stop instead of creeping up to it.
export function glide(u, secs) {
  const a = Math.min(.2, 1 / secs), b = Math.min(.3, 1.5 / secs), v = 1 / (1 - a / 2 - b + b / angle); u = Math.min(1, Math.max(0, u));
  if (u < a) { const k = u / a; return v * a * k * k * k * (1 - k / 2); }
  return u <= 1 - b ? v * (u - a / 2) : 1 - v * b / angle * (1 - Math.cos(angle * (1 - u) / b));
}

// When the camera passes each view, in seconds, if the pace is left to the app.
export function times(views, secs) {
  let d = 0; const D = views.map((v, i) => d += i ? apart(views[i - 1], v) : 0);
  return D.map((x, i) => { if (!i || !d) return 0; if (x >= d) return secs; let a = 0, b = 1; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (glide(m, secs) * d < x) a = m; else b = m; } return a * secs; });
}
// The seconds a new view needs to be reached at the pace the others have.
export const reach = (views, secs, v) => { const d = views.slice(1).reduce((n, q, i) => n + apart(views[i], q), 0); return d ? secs * apart(views.at(-1), v) / d : 2; };

// Returns the view at any share of the way, from 0 to 1. With legs, the seconds each stretch takes, it is a share of the time instead.
export function path(views, legs) {
  // The same view twice in a row would only make the camera hesitate. With its own seconds it is a pause.
  const F = legs ? views : views.filter((v, i) => !i || apart(views[i - 1], v) > .004), n = F.length; if (n < 2) return () => views.at(-1);
  const h = legs || F.slice(1).map((v, i) => apart(F[i], v)), T = [0]; h.forEach(d => T.push(T.at(-1) + d)); const V = F.map(read);
  // How fast each value changes as the camera passes a view: a blend of the stretches before and after it. Where a value
  // turns round, it comes to rest first. So the camera never swings past a view you saved, or under the floor.
  const M = V[0].map((_, j) => {
    const s = h.map((d, i) => (V[i + 1][j] - V[i][j]) / d), m = s.slice(1).map((b, i) => { const a = s[i], p = 2 * h[i + 1] + h[i], q = h[i + 1] + 2 * h[i]; return a * b > 0 ? (p + q) / (p / a + q / b) : 0; });
    if (legs) return [0, ...m, 0]; // Starts and stops gently by itself.
    const end = (a, near) => { const e = near === undefined ? a : (3 * a - near) / 2; return e * a <= 0 ? 0 : Math.abs(e) > 3 * Math.abs(a) ? 3 * a : e; }; return [end(s[0], m[0]), ...m, end(s[n - 2], m[n - 3])];
  });
  return e => {
    if (e <= 0) return F[0]; if (e >= 1) return F[n - 1];
    const x = e * T[n - 1]; let i = 0; while (i < n - 2 && x > T[i + 1]) i++; const d = h[i], k = (x - T[i]) / d, k2 = k * k, k3 = k2 * k;
    const r = V[i].map((p, j) => p * (2 * k3 - 3 * k2 + 1) + M[j][i] * d * (k3 - 2 * k2 + k) + V[i + 1][j] * (3 * k2 - 2 * k3) + M[j][i + 1] * d * (k3 - k2));
    return { th: r[0], ph: r[1], z: Math.exp(r[2]), t: r.slice(3, 6), f: r.slice(6, 9) };
  };
}
