// Devices, modelled in millimetres from Apple's published sizes. No logos or marks.
// Details Apple doesn't publish (corner radii, lens positions, ports, exact tints) are judged by eye from
// product photos. Nothing here comes from Apple's own 3D files.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { outline, rounded, solid, slab, face, disc, mesh, strap } from './shapes.js';

const F = (name, dot, more = {}) => ({ name, dot, ...more });
export const DEVICE_FINISHES = {
  iphone: { silver: F('Silver', '#d3d3d2', { back: '#dededc' }), black: F('Black', '#35363a', { back: '#2b2c2f' }), glacier: F('Glacier', '#bccfdd', { back: '#c9d9e4' }), burgundy: F('Burgundy', '#65303c', { back: '#54252f' }) },
  ipad: { silver: F('Silver', '#bfc0c4'), black: F('Space black', '#3a3a3d') },
  macbook: { silver: F('Silver', '#b9babe'), black: F('Space black', '#38383b') },
  imac: { blue: F('Blue', '#3f77a8', { chin: '#a9c6de' }), green: F('Green', '#3c7d6c', { chin: '#b3d3c6' }), pink: F('Pink', '#d4555c', { chin: '#eebcbd' }), silver: F('Silver', '#b9babe', { chin: '#cfd0d3' }), yellow: F('Yellow', '#e0a32c', { chin: '#f2dba4' }), orange: F('Orange', '#dd6a3c', { chin: '#f1c3aa' }), purple: F('Purple', '#6c69ab', { chin: '#c4c2e0' }) },
  watch: { black: F('Black', '#2a2b2e', { band: '#232427' }), gray: F('Space gray', '#6f7074', { band: '#3b3c40' }), gold: F('Light gold', '#ead6bd', { band: '#efe6da' }), bronze: F('Dark bronze', '#5e4a3d', { band: '#4a3d35' }), natural: F('Natural titanium', '#c2b9ab', { band: '#d9d4ca' }) },
};
const alu = (c, rough = .36) => new THREE.MeshPhysicalMaterial({ color: c, metalness: .8, roughness: rough });
const glass = () => new THREE.MeshPhysicalMaterial({ color: '#040405', roughness: .16, clearcoat: 1, clearcoatRoughness: .04 });
const matte = (c, r = .7) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r });
const flat = c => new THREE.MeshBasicMaterial({ color: c });
// Fill a surface with a texture, cropping like CSS object-fit: cover.
export function cover(tex, aspect) {
  const im = tex.image, a = (im.videoWidth || im.width) / (im.videoHeight || im.height);
  tex.center.set(.5, .5); tex.repeat.set(a > aspect ? aspect / a : 1, a > aspect ? 1 : a / aspect); return a;
}
export function screen(w, h, r, tex, z, turned = false) {
  if (turned) { cover(tex, h / w); tex.rotation = -Math.PI / 2; tex.repeat.set(tex.repeat.x, tex.repeat.y); } else cover(tex, w / h);
  const m = mesh(face(w, h, r), new THREE.MeshPhysicalMaterial({ color: '#000', emissive: '#fff', emissiveMap: tex, roughness: .2, specularIntensity: .18 }), 0, 0, z, false);
  m.userData.screen = true; return m;
}
// A round part turned from a profile of [radius, height] points, listed from the outside in.
const lathe = (pts, m, shadow = false) => { const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 1e-4), y)), 72); g.rotateX(Math.PI / 2); return mesh(g, m, 0, 0, 0, shadow); };
const arc = (cx, cy, r, a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
const ink = (c, r = .5, k = .3) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, specularIntensity: k });
// A camera: metal collar with a rounded lip, black glass, a stepped well, and a coated front element at the bottom of it.
function lens(r, ring, tall = 1.9) {
  const G = new THREE.Group(), lip = Math.min(.75, tall * .5), g = r - 1.25, t = tall - .28, deep = Math.min(1.35, t - .12);
  G.add(lathe([[r + .55, -.1], [r + .55, .22], ...arc(r + .3, .22, .25, 0, 90, 4), [r + .05, .5], ...arc(r - lip, tall - lip, lip, 0, 90, 8), ...arc(g + .2, tall - .2, .2, 90, 180, 4), [g, t - .1]], ring, true));
  G.add(lathe([[g + .02, t], [r * .63, t]], new THREE.MeshPhysicalMaterial({ color: '#040405', roughness: .1, specularIntensity: .5, clearcoat: .35, clearcoatRoughness: .05 })));
  G.add(lathe([[r * .63, t], [r * .61, t - deep * .3]], ink('#26272c', .35, .6)));
  G.add(lathe([[r * .61, t - deep * .3], [r * .5, t - deep * .42]], ink('#0d0d10')));
  G.add(lathe([[r * .5, t - deep * .42], [r * .48, t - deep * .62]], ink('#1f2026', .35, .6)));
  G.add(lathe([[r * .48, t - deep * .62], [r * .33, t - deep * .95]], ink('#09090b')));
  const R = r * .34, dome = []; for (let i = 0; i <= 10; i++) { const a = i / 10; dome.push([R * (1 - a), t - deep * .95 + deep * .4 * (1 - (1 - a) * (1 - a))]); }
  G.add(lathe(dome, new THREE.MeshPhysicalMaterial({ color: '#08070f', roughness: .05, ior: 2, specularColor: '#8478dc', clearcoat: .22, clearcoatRoughness: .02 })));
  return G;
}
// A flash: a bright diffuser with moulded rings under a clear cover.
function flash(r) {
  const G = new THREE.Group(), pts = [[r, .06]]; for (let i = 0; i < 5; i++) { const a = r * (.92 - i * .15); pts.push([a, .06], [a - r * .02, .14], [a - r * .13, .08]); } pts.push([r * .17, .14], [0, .2]);
  G.add(lathe([[r + .28, 0], [r + .22, .12], [r, .12], [r, .02]], ink('#77797e', .3, 1)));
  G.add(lathe(pts, new THREE.MeshPhysicalMaterial({ color: '#dedcd6', roughness: .22, clearcoat: 1, clearcoatRoughness: .05, emissive: '#fff4e2', emissiveIntensity: .12 }))); return G;
}
const sensor = r => { const G = new THREE.Group(); G.add(lathe([[r + .2, 0], [r + .16, .08], [r, .08]], ink('#3a3b3f', .3, .8))); G.add(lathe([[r, .07], [0, .07]], new THREE.MeshPhysicalMaterial({ color: '#030304', roughness: .1, specularIntensity: .5 }))); return G; };
const pin = (r, x, y, z) => mesh(new THREE.CircleGeometry(r, 24), flat('#060607'), x, y, z, false);
const at = (o, x, y, z = 0) => { o.position.set(x, y, z); return o; };
const flip = o => { const G = new THREE.Group(); G.rotation.y = Math.PI; G.add(o); return G; };
const side = (g, m, x, y, z = 0) => { const o = mesh(g, m, x, y, z); o.rotation.y = Math.PI / 2; return o; };
// Scale from millimetres and report the size used for framing.
function finish(G, mm, w, h, turned) { G.scale.setScalar(1 / mm); const O = new THREE.Group(); if (turned) { G.rotation.z = Math.PI / 2; [w, h] = [h, w]; } O.add(G); return { group: O, w: w / mm, h: h / mm }; }

function iphone(tex, f, turned) {
  const G = new THREE.Group(), w = 71.9, h = 150, d = 8.75, r = 12.4, body = alu(f.dot, .42), back = new THREE.MeshPhysicalMaterial({ color: f.back, metalness: .1, roughness: .55, specularIntensity: .55 });
  G.add(mesh(slab(w, h, d, r, 1.5, 2.6), body));
  G.add(mesh(solid(outline(w - 1.9, h - 1.9, r - .95), rounded(.6, .35, .05, 5)), glass(), 0, 0, d / 2 + .02));
  G.add(screen(w - 5.3, h - 5.3, r - 2.65, tex, d / 2 + .34, turned));
  G.add(mesh(face(14.6, 5.3, 2.65), flat('#000'), 0, h / 2 - 2.65 - 5.1, d / 2 + .37, false));
  // Buttons, port, speaker holes and antenna breaks.
  [[1, 21, 17.5], [-1, 38, 6.2], [-1, 24.5, 10.6], [-1, 10.5, 10.6]].forEach(([s, y, l]) => G.add(side(slab(3.1, l, 1, 1.5, .3), body, s * (w / 2 - .12), y)));
  G.add(side(slab(3.1, 15, .5, 1.5, .1), alu(f.dot, .16), w / 2 - .2, -22));
  const line = matte(new THREE.Color(f.dot).lerp(new THREE.Color('#808080'), .35), .6);
  [[1, 57], [-1, 57], [1, -57], [-1, -57]].forEach(([s, y]) => G.add(mesh(new THREE.BoxGeometry(.12, 1.1, d - 3.6), line, s * (w / 2), y, -.3, false)));
  const port = mesh(face(9, 3, 1.5), flat('#08080a'), 0, -h / 2 - .02, 0, false); port.rotation.x = Math.PI / 2; G.add(port);
  [-19, -16.2, -13.4, 13.4, 16.2, 19].forEach(x => { const o = mesh(new THREE.CircleGeometry(.75, 18), flat('#08080a'), x, -h / 2 - .02, 0, false); o.rotation.x = Math.PI / 2; G.add(o); });
  // Back, drawn as seen from behind.
  const B = new THREE.Group(), z = d / 2;
  B.add(mesh(solid(outline(w - 6.4, 96, 9.2), rounded(.3, .15, .02, 3)), back, 0, -h / 2 + 3.2 + 48, z));
  // The raised camera area sweeps up out of the body, then rounds over at the top.
  const plateau = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; plateau.push([-.9 + .9 * Math.sin(a), z - .15 + .9 * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]); }
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; plateau.push([.05 + 1.5 * (1 - Math.cos(a)), z + .8 + 1.3 * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const cy = h / 2 - 2.6 - 20.6, top = z + 2.1; B.add(mesh(solid(outline(w - 5.2, 41.2, 10.6), plateau, false), body, 0, cy));
  [[-22, 9.9], [-22, -9.9], [-3.9, 0]].forEach(([x, y]) => B.add(at(lens(7.9, body, 2.1), x, cy + y, top)));
  B.add(at(flash(2.9), 24.2, cy + 11.4, top)); B.add(at(sensor(2.9), 24.2, cy - 11.4, top)); B.add(pin(.55, 24.2, cy, top + .03));
  G.add(flip(B)); return finish(G, 75, w, h, turned);
}
function ipad(tex, f, turned) {
  const G = new THREE.Group(), w = 215.5, h = 281.6, d = 5.1, r = 17.5, body = alu(f.dot);
  G.add(mesh(slab(w, h, d, r, .7, 1.1), body)); G.add(mesh(solid(outline(w - 1.6, h - 1.6, r - .8), rounded(.3, .2, .02, 4)), glass(), 0, 0, d / 2));
  G.add(screen(w - 16.9, h - 16.9, 9.5, tex, d / 2 + .2, turned));
  G.add(mesh(new THREE.CircleGeometry(1.3, 24), flat('#0b1020'), w / 2 - 4.2, 0, d / 2 + .2, false));
  [[96, 13], [80, 13]].forEach(([y, l]) => G.add(side(slab(2, l, .8, 1, .25), body, w / 2 + .1, y)));
  const B = new THREE.Group(), z = d / 2, x = -w / 2 + 22.5, y = h / 2 - 22.5, top = z + 1.5; B.add(mesh(slab(29, 29, 1.7, 8.4, .6, .05), body, x, y, z + .65));
  B.add(at(lens(5.7, ink('#0b0b0d', .25, .6), 1.25), x - 6.9, y + 6.2, top - .3)); B.add(at(sensor(4.5), x - 6.9, y - 6.4, top)); B.add(at(sensor(1.7), x + 6.6, y + 8.2, top)); B.add(at(flash(3.2), x + 6.6, y, top)); B.add(pin(.7, x + 6.6, y - 8.4, top + .03));
  [-7.4, 0, 7.4].forEach(X => { B.add(mesh(new THREE.RingGeometry(1.75, 2.1, 40), matte(new THREE.Color(f.dot).multiplyScalar(.6), .5), X, -h / 2 + 11, z + .03, false)); B.add(mesh(new THREE.CircleGeometry(1.75, 32), alu(f.dot, .22), X, -h / 2 + 11, z + .02, false)); });
  G.add(flip(B)); return finish(G, 140, w, h, turned);
}
const ROWS = [
  [['esc', 1.5], ...'F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12'.split(' '), ''],
  [...'~` !1 @2 #3 $4 %5 ^6 &7 *8 (9 )0 _- +='.split(' '), ['delete', 1.5]],
  [['tab', 1.5], ...'Q W E R T Y U I O P {[ }] |\\'.split(' ')],
  [['caps lock', 1.75], ...'A S D F G H J K L :; "\''.split(' '), ['return', 1.75]],
  [['shift', 2.25], ...'Z X C V B N M <, >. ?/'.split(' '), ['shift', 2.25]],
  ['fn', 'control', 'option', ['command', 1.25], ['', 5], ['command', 1.25], 'option', '◂', ['▴▾', 1, 1], '▸'],
];
let keyCache;
function keyboard() {
  if (keyCache) return keyCache;
  const p = 18.9, W = 14.5 * p, H = 6 * p, k = 8, c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const g = c.getContext('2d'), parts = [];
  g.fillStyle = '#e9e9ea'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const key = (x, y, w, h) => { const q = solid(outline(w, h, 1.7, 5), rounded(1.2, .35, .02, 3), false); q.translate(x, y, .6); parts.push(q); };
  ROWS.forEach((row, j) => { let x = -W / 2; const y = H / 2 - (j + .5) * p; row.forEach(e => {
    const [t, u = 1, split] = Array.isArray(e) ? e : [e], cx = x + u * p / 2;
    if (split) { key(cx, y + 4.2, p - 2.4, 7.6); key(cx, y - 4.2, p - 2.4, 7.6); } else key(cx, y, u * p - 2.4, p - 2.4);
    const px = (cx + W / 2) * k, py = (H / 2 - y) * k; g.font = `500 ${(t.length > 1 ? 3.1 : 5.6) * k}px -apple-system,Inter,sans-serif`;
    if (split) { g.font = `${3 * k}px Inter,sans-serif`; g.fillText('▴', px, py - 4.2 * k); g.fillText('▾', px, py + 4.2 * k); } else if (t.length === 2 && !/[a-zF]/.test(t)) { g.font = `500 ${4 * k}px -apple-system,Inter,sans-serif`; g.fillText(t[0], px, py - 3.3 * k); g.fillText(t[1], px, py + 3.5 * k); }
    else if (/^(control|option|command)$/.test(t)) { g.font = `500 ${2.7 * k}px -apple-system,Inter,sans-serif`; g.fillText(t, px, py + 4.4 * k); } else g.fillText(t, px, py); x += u * p; }); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.keep = true;
  return keyCache = { W, H, geo: mergeGeometries(parts), tex: t };
}
let dotCache;
function grille(w, h) {
  if (!dotCache) { const c = document.createElement('canvas'); c.width = 128; c.height = 1360; const g = c.getContext('2d'); g.fillStyle = '#000'; for (let y = 6; y < 1360; y += 12) for (let x = 6; x < 128; x += 12) { g.beginPath(); g.arc(x, y, 3.3, 0, 7); g.fill(); } dotCache = new THREE.CanvasTexture(c); dotCache.anisotropy = 8; }
  return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: dotCache, transparent: true, opacity: .75, depthWrite: false }), 0, 0, 0, false);
}
function macbook(tex, f) {
  const G = new THREE.Group(), w = 310.8, dp = 216.3, t = 10.4, body = alu(f.dot), B = new THREE.Group(), K = keyboard();
  B.add(mesh(slab(w, dp, t, 12, .9, 3.6), body)); const top = t / 2, ky = 37;
  B.add(mesh(face(K.W + 2.6, K.H + 2.6, 3), matte('#0a0a0b', .85), 0, ky, top + .05, false));
  B.add(mesh(K.geo, ink('#08080a', .6, .22), 0, ky, top + .05, false)); B.add(mesh(new THREE.RingGeometry(5.2, 5.6, 48), ink('#3a3b3f', .3, 1), K.W / 2 - 9.45, ky + K.H / 2 - 9.45, top + 1.33, false));
  B.add(mesh(new THREE.PlaneGeometry(K.W, K.H), new THREE.MeshBasicMaterial({ map: K.tex, transparent: true, depthWrite: false }), 0, ky, top + 1.32, false));
  [-1, 1].forEach(s => { const o = grille(10, 106); o.position.set(s * (K.W / 2 + 9.6), ky, top + .06); B.add(o); });
  const edge = matte(new THREE.Color(f.dot).multiplyScalar(.45), .5); B.add(mesh(face(134.6, 84.6, 4), edge, 0, -62.2, top + .04, false)); B.add(mesh(face(134, 84, 3.8), alu(f.dot, .3), 0, -62.2, top + .07, false));
  const cut = mesh(face(44, 2.6, 1.3), matte(new THREE.Color(f.dot).multiplyScalar(.3), .6), 0, -dp / 2 - .02, t / 2 - 1.6, false); cut.rotation.x = Math.PI / 2; B.add(cut);
  // Ports, from the hinge forward. Left: charging, two USB-C, headphones. Right: HDMI, USB-C, card slot.
  const port = (s, y, l, t, r, tongue) => [[l, t, r, '#060607', .02], ...(tongue ? [[l - tongue, .8, .39, '#3b3c40', .05]] : [])].forEach(([l, t, r, c, e]) => { const o = mesh(face(t, l, r), flat(c), s * (w / 2 + e), y, .4, false); o.rotation.y = s * Math.PI / 2; B.add(o); });
  const rear = dp / 2; port(-1, rear - 30, 17.5, 3.4, 1.7, 5); port(-1, rear - 50, 9, 3.1, 1.55, 2.4); port(-1, rear - 65, 9, 3.1, 1.55, 2.4); port(-1, rear - 79, 3.7, 3.7, 1.85); port(1, rear - 30, 15, 4.6, .9, 4); port(1, rear - 49, 9, 3.1, 1.55, 2.4); port(1, rear - 75, 27, 2.2, .5);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, y]) => { const o = mesh(disc(8, 1.4, .5), matte('#111', .8), x * 128, y * 84, -t / 2 - .5); B.add(o); });
  B.rotation.x = -Math.PI / 2; G.add(B);
  const hinge = mesh(new THREE.CylinderGeometry(3.4, 3.4, w - 60, 24), matte('#0c0c0d', .5), 0, t / 2 + .6, -dp / 2 + 4.6); hinge.rotation.z = Math.PI / 2; G.add(hinge);
  const L = new THREE.Group(), lh = 212, ld = 4.4; L.position.set(0, t / 2 + 1.4, -dp / 2 + 4.6); L.rotation.x = -.3;
  L.add(mesh(slab(w, lh, ld, 12, .6, 1.6), body, 0, lh / 2)); L.add(mesh(face(w - 1.8, lh - 1.8, 11.1), glass(), 0, lh / 2, ld / 2 + .05, false));
  const sw = 302.4, sh = 198.6, s = screen(sw, sh, [8, 8, 1.2, 1.2], tex, ld / 2 + .14); s.position.y = lh - 4.2 - sh / 2; L.add(s);
  L.add(mesh(face(15.5, 4.6, 2.3), flat('#000'), 0, lh - 4.2 - 4.4, ld / 2 + .2, false));
  G.add(L); const R = finish(G, 128, w, 290); G.position.y = -.74; G.position.z = .1; R.floor = -.74 - (t / 2 + 1.2) / 128; return R;
}
function imac(tex, f) {
  const G = new THREE.Group(), w = 547, h = 383, d = 11.5, back = alu(f.dot, .4), chin = alu(f.chin, .42), up = 461 / 2 - h / 2;
  const P = new THREE.Group(); P.position.y = up; G.add(P);
  P.add(mesh(slab(w, h, d, 13, .8, 1.6), back)); P.add(mesh(face(w - 1.4, h - 1.4, 12.3), new THREE.MeshPhysicalMaterial({ color: f.chin, roughness: .28, clearcoat: .8, clearcoatRoughness: .1 }), 0, 0, d / 2 + .06, false));
  const gh = 318.6, gy = h / 2 - gh / 2; P.add(mesh(face(w - 1.6, gh, [12.2, 12.2, .2, .2]), new THREE.MeshPhysicalMaterial({ color: '#f1f1f0', roughness: .2, clearcoat: 1, clearcoatRoughness: .05 }), 0, gy - .8, d / 2 + .16, false));
  const s = screen(522, 293.6, 1, tex, d / 2 + .32); s.position.y = gy; P.add(s); P.add(mesh(new THREE.CircleGeometry(1.6, 24), flat('#15161a'), 0, h / 2 - 6.4, d / 2 + .3, false));
  // Back: four USB-C ports on one side, the power button on the other.
  const K = new THREE.Group(), low = -h / 2 + 28; [82, 97, 112, 127].forEach(x => { K.add(mesh(face(3.2, 9, 1.6), flat('#08080a'), -w / 2 + x, low, d / 2 + .04, false)); K.add(mesh(face(.8, 6.4, .39), flat('#5a5c61'), -w / 2 + x, low, d / 2 + .07, false)); });
  K.add(at(lathe([[8.2, 0], [8, .35], [7.4, .35], [7.2, .05]], alu(f.dot, .2)), w / 2 - 42, low, d / 2)); P.add(flip(K));
  // Stand: a leaning sheet hung from a hinge low on the back, curving into a flat foot.
  const hy = -51, hz = -d / 2 - 14, fy = -461 / 2 + 3, bz = hz - 45, path = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; path.push([hy + (fy + 9 - hy) * t, hz + (bz - hz) * t]); }
  for (let i = 1; i <= 8; i++) { const a = i / 8; path.push([fy + 9 * (1 - a) * (1 - a), bz - 2.2 * 2 * a * (1 - a) + 11 * a * a]); }
  G.add(mesh(strap(path, () => 130, 5), chin)); const foot = mesh(slab(130, 146, 6, 3, 1.2), chin, 0, fy, bz + 48); foot.rotation.x = -Math.PI / 2; G.add(foot);
  const arm = mesh(new THREE.CylinderGeometry(8, 8, 130, 40), chin, 0, hy, hz); arm.rotation.z = Math.PI / 2; G.add(arm); [-1, 1].forEach(s => { const o = mesh(new THREE.CylinderGeometry(6.4, 6.4, .6, 40), alu('#d5d6d9', .2), s * 65.1, hy, hz); o.rotation.z = Math.PI / 2; G.add(o); }); G.add(mesh(slab(112, 12, 14, 2, .6), chin, 0, hy, -d / 2 - 6));
  // Cable opening through the stand, with the power plug behind it.
  const q = 76 / (hy - fy - 9), lean = Math.atan2(hz - bz, hy - fy - 9), C = new THREE.Group(); C.add(mesh(face(27, 49, 13.5), chin, 0, 0, 0, false)); C.add(mesh(face(25.6, 47.6, 12.8), ink(new THREE.Color(f.dot).multiplyScalar(.5), .6), 0, 0, .06, false));
  C.add(at(lathe([[8, 0], [8, 1.2], [7.4, 1.5], [6, 1.5], [5.8, .4], [0, .4]], ink('#4b4d52', .35, 1)), 0, 3, .1)); C.add(at(lathe([[3, 0], [3, 1.6], [0, 1.8]], ink('#17181a', .4, .6)), 0, 3, .4));
  C.position.set(0, hy + (fy + 9 - hy) * q, hz + (bz - hz) * q - 2.72); C.rotation.set(lean, Math.PI, 0); G.add(C);
  G.position.z = .06; const R = finish(G, 240, w, 461); R.floor = -461 / 2 / 240; return R;
}
function watch(tex, f) {
  const G = new THREE.Group(), w = 40, h = 46, d = 8.4, r = 12.6, body = alu(f.dot, .3), rubber = matte(f.band, .62);
  G.add(mesh(slab(w, h, d, r, 2.9, 3.4), body));
  const dome = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; dome.push([2.6 * (1 - Math.cos(a)), d / 2 - .4 + 1.5 * Math.sin(a), Math.cos(a) * .55, .45 + .55 * Math.sin(a)]); }
  dome.forEach(p => { const l = Math.hypot(p[2], p[3]); p[2] /= l; p[3] /= l; }); G.add(mesh(solid(outline(w - 2.6, h - 2.6, r - 1.3), dome, false), glass()));
  G.add(screen(32.6, 38.9, 9.2, tex, d / 2 + 1.13));
  const crown = new THREE.Group(); const knob = mesh(new THREE.CylinderGeometry(3.5, 3.5, 2.6, 64), body); knob.rotation.z = Math.PI / 2; crown.add(knob);
  for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * Math.PI, o = mesh(new THREE.BoxGeometry(1.9, .22, .22), alu(new THREE.Color(f.dot).multiplyScalar(.75), .3), 0, Math.cos(a) * 3.52, Math.sin(a) * 3.52, false); o.rotation.x = -a; crown.add(o); }
  crown.add(side(disc(2.7, .3, .1), alu(f.dot, .15), 1.32, 0)); crown.position.set(w / 2 + .9, 8.2, 0); G.add(crown);
  G.add(side(slab(2.8, 12.5, 1, 1.4, .35), body, w / 2 + .05, -8)); G.add(side(new THREE.CircleGeometry(.42, 20), flat('#060607'), w / 2 + .03, .7));
  // Back: a domed crystal in a polished ring, with the sensors under it and the band releases above and below.
  const B = new THREE.Group(), z = d / 2, up = x => 1.5 * (1 - (x / 13.2) ** 2) + .5; B.add(lathe([[14.3, -.1], [14.3, .25], [14, .5], [13.2, .5]], alu(f.dot, .16), true));
  B.add(lathe(Array.from({ length: 17 }, (_, i) => [13.2 * (1 - i / 16), up(13.2 * (1 - i / 16))]), new THREE.MeshPhysicalMaterial({ color: '#0b0c0f', roughness: .08, specularIntensity: .6, clearcoat: .6, clearcoatRoughness: .04 }), true));
  const band = (a, b, m) => lathe([[a, up(a) + .03], [(a + b) / 2, up((a + b) / 2) + .03], [b, up(b) + .03]], m); B.add(band(9.7, 9.35, ink('#5b5d63', .25, 1))); B.add(band(9.35, 0, ink('#050506', .12, .5)));
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, big = i % 2, R = 6, r = big ? 1.75 : 1.35, o = new THREE.Group(); o.add(lathe([[r + .3, .05], [r, .05]], ink('#34363b', .3, .9))); o.add(lathe([[r, .05], [r * .5, .16], [0, .2]], new THREE.MeshPhysicalMaterial({ color: big ? '#1c2030' : '#3b2f2a', roughness: .12, clearcoat: 1 }))); at(o, R * Math.cos(a), R * Math.sin(a), up(R)); o.rotation.set(-Math.sin(a) * .2, Math.cos(a) * .2, 0); B.add(o); }
  [1, -1].forEach(s => { B.add(mesh(face(9.4, 2.9, 1.45), matte(new THREE.Color(f.dot).multiplyScalar(.35), .6), 0, s * (h / 2 - 5.4), .03, false)); B.add(mesh(face(8.9, 2.4, 1.2), body, 0, s * (h / 2 - 5.4), .06, false)); });
  B.position.z = -z; B.rotation.y = Math.PI; G.add(B);
  // Band: a closed loop behind the case.
  const path = [], a0 = 38 * Math.PI / 180, cz = -23.5; for (let i = 0; i <= 90; i++) { const a = a0 + i / 90 * (2 * Math.PI - 2 * a0); path.push([28.5 * Math.sin(a), cz + 28 * Math.cos(a)]); }
  G.add(mesh(strap(path, u => { const e = Math.min(u, 1 - u) * 2; return 23 + 9 * Math.pow(1 - Math.min(1, e / .42), 2); }, 2.7), rubber));
  return finish(G, 27, w * 1.1, 57);
}
export const DEVICES = { iphone, ipad, macbook, imac, watch };
