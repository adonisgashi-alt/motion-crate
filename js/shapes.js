// Geometry helpers. Outlines have continuous-curvature corners, and solids carry exact normals,
// so reflections run smoothly around every edge.
import * as THREE from 'three';

// A counter-clockwise rounded rectangle. r is one radius or [top right, top left, bottom left, bottom right].
export function outline(w, h, r, seg = 16) {
  const R = Array.isArray(r) ? r : [r, r, r, r], pts = [], mid = [], m = Math.min(w, h) / 2;
  R.forEach((q, i) => {
    const round = q >= m - 1e-4, k = round ? 1 : .735, e = Math.max(1e-3, Math.min(m, round ? q : q * 1.3));
    const sx = i === 0 || i === 3 ? 1 : -1, sy = i < 2 ? 1 : -1, cx = sx * (w / 2 - e), cy = sy * (h / 2 - e); mid.push([cx, cy]);
    for (let j = 0; j <= seg; j++) {
      const a = (i + j / seg) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), C = Math.abs(c) < 1e-9 ? 0 : Math.abs(c), Z = Math.abs(s) < 1e-9 ? 0 : Math.abs(s);
      const nx = Math.pow(C, 2 - k), ny = Math.pow(Z, 2 - k), l = Math.hypot(nx, ny);
      pts.push([cx + sx * e * Math.pow(C, k), cy + sy * e * Math.pow(Z, k), sx * nx / l, sy * ny / l]);
    }
  });
  pts.w = w; pts.h = h; pts.mid = mid; pts.seg = seg + 1; return pts;
}
// Edge profile of a slab: rounded by rf at the front and rb at the back.
export function rounded(d, rf, rb = rf, s = 8) {
  const p = [];
  for (let i = 0; i <= s; i++) { const a = i / s * Math.PI / 2; p.push([rb * (1 - Math.sin(a)), -d / 2 + rb * (1 - Math.cos(a)), Math.sin(a), -Math.cos(a)]); }
  for (let i = s; i >= 0; i--) { const a = i / s * Math.PI / 2; p.push([rf * (1 - Math.sin(a)), d / 2 - rf * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]); }
  return p;
}
export function solid(o, prof, back = true, front = true) {
  const pos = [], nor = [], uv = [], ix = [], n = o.length;
  if (prof.length > 1) {
    prof.forEach(([i, z, a, b]) => o.forEach(([x, y, nx, ny]) => { pos.push(x - nx * i, y - ny * i, z); nor.push(nx * a, ny * a, b); uv.push(0, 0); }));
    for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j; ix.push(a, b, b + n, a, b + n, a + n); }
  }
  // Caps are cut into corner fans and straight blocks, which avoids slivers that show up as hairlines.
  const cap = ([inset, z], s) => {
    const c = pos.length / 3, put = (X, Y) => { pos.push(X, Y, z); nor.push(0, 0, s); uv.push(X / o.w + .5, Y / o.h + .5); }, tri = (a, b, d) => s > 0 ? ix.push(c + a, c + b, c + d) : ix.push(c + a, c + d, c + b);
    o.forEach(([x, y, nx, ny]) => put(x - nx * inset, y - ny * inset)); o.mid.forEach(([x, y]) => put(x, y));
    for (let k = 0; k < 4; k++) { const q = (k + 1) % 4, m = n + k, l = k * o.seg + o.seg - 1; for (let i = k * o.seg; i < l; i++) tri(m, i, i + 1); tri(m, l, q * o.seg); tri(m, q * o.seg, n + q); }
    tri(n, n + 1, n + 2); tri(n, n + 2, n + 3);
  };
  if (back && prof.length > 1) cap(prof[0], -1); if (front) cap(prof.at(-1), 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
export const slab = (w, h, d, r, rf = 1, rb = rf) => solid(outline(w, h, r), rounded(d, rf, rb));
export const face = (w, h, r) => solid(outline(w, h, r), [[0, 0, 0, 1]]);
export function disc(r, d, edge = .3) { return solid(outline(r * 2, r * 2, r, 14), rounded(d, edge, .01, 4)); }
export function mesh(g, m, x = 0, y = 0, z = 0, shadow = true) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; return o; }
// A flat strap swept along points in the y/z plane.
export function strap(path, width, thick) {
  const sec = outline(1, thick, thick * .42, 5), n = sec.length, pos = [], ix = [];
  path.forEach((p, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ny = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, w = width(i / (path.length - 1));
    sec.forEach(([x, t]) => { const X = Math.sign(x) * (w / 2 - (.5 - Math.abs(x))); pos.push(X, p[0] + ny * t, p[1] + nz * t); });
  });
  for (let k = 0; k < path.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j; ix.push(a, b + n, b, a, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
