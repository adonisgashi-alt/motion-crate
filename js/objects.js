import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { slab, mesh } from './shapes.js';
import { garment, isGarment, GARMENT_FINISHES } from './garments.js';
import { DEVICES, DEVICE_FINISHES, screen } from './devices.js';

const GEN = {
  graphite: { name: 'Black', dot: '#3a3b3f', p: { color: '#2b2c30', metalness: 1, roughness: .34 } },
  silver: { name: 'Silver', dot: '#d9dadd', p: { color: '#e3e4e8', metalness: 1, roughness: .28 } },
  chrome: { name: 'Chrome', dot: 'linear-gradient(135deg,#fff,#555 50%,#eee)', p: { color: '#ffffff', metalness: 1, roughness: .04 } },
  match: { name: 'Match backdrop', dot: 'var(--stage)', p: { color: '#ffffff', metalness: 0, roughness: .42, clearcoat: .5, clearcoatRoughness: .25 } },
  coral: { name: 'Coral', dot: '#ff5b3a', p: { color: '#ff4a28', metalness: 0, roughness: .36, clearcoat: .8, clearcoatRoughness: .15 } },
  glass: { name: 'Glass', dot: 'linear-gradient(135deg,#fff,#cfe6ff)', p: { color: '#ffffff', metalness: 0, roughness: .06, transmission: 1, thickness: .5, ior: 1.45 } },
};
const { graphite, silver, chrome, match, coral, glass } = GEN;
export const FINISHES = { ...DEVICE_FINISHES, ...GARMENT_FINISHES, panel: { silver, graphite, match }, logo: { chrome, silver, graphite, glass, coral, match }, model: { original: { name: 'Original', dot: 'conic-gradient(#ff6b5e,#ffd24a,#5ec98a,#5aa9ff,#ff6b5e)' }, silver, chrome, graphite, glass, coral, match } };
function finishMaterial(key, backdrop) {
  const m = new THREE.MeshPhysicalMaterial((GEN[key] || GEN.silver).p);
  if (key === 'match') m.color.set(backdrop);
  return m;
}
function panel(tex, fin) {
  const im = tex.image, a = (im.videoWidth || im.width) / (im.videoHeight || im.height), h = Math.min(190, 280 / a), w = h * a, G = new THREE.Group();
  G.add(mesh(slab(w, h, 6, 7, .8), fin)); G.add(screen(w - 1.6, h - 1.6, 6.2, tex, 3.06)); G.scale.setScalar(.01); const O = new THREE.Group(); O.add(G); return { group: O, w: w / 100, h: h / 100 };
}
export function parseLogo(svg) {
  const paths = new SVGLoader().parse(svg).paths, shapes = [];
  for (const p of paths) { if (p.userData?.style?.fill === 'none') continue; shapes.push(...p.toShapes()); }
  if (!shapes.length) throw new Error('no shapes'); return shapes;
}
function logo(shapes, fin) {
  const box = new THREE.Box2(); shapes.forEach(s => s.getPoints(12).forEach(p => box.expandByPoint(p)));
  const sz = box.getSize(new THREE.Vector2()), k = 1.8 / Math.max(sz.x / 1.35, sz.y);
  const g = new THREE.ExtrudeGeometry(shapes, { depth: .36 / k, bevelSize: .035 / k, bevelThickness: .05 / k, bevelSegments: 8, curveSegments: 24 });
  g.center();
  // Bend the flat faces' normals a little, as if gently domed, so metal and glass catch the lights.
  const P = g.attributes.position, N = g.attributes.normal, n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) if (Math.abs(N.getZ(i)) > .99) { n.set(P.getX(i) * k * .3, P.getY(i) * k * .3, Math.sign(N.getZ(i))).normalize(); N.setXYZ(i, n.x, n.y, n.z); }
  const G = new THREE.Group(), o = mesh(g, fin); o.scale.set(k, -k, k);
  G.add(o); return { group: G, w: sz.x * k, h: sz.y * k };
}
function model(src, fin, original) {
  const G = new THREE.Group(), o = src.clone(true), b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), k = 2 / Math.max(s.x / 1.3, s.y, s.z / 1.3);
  const c = b.getCenter(new THREE.Vector3()); o.position.sub(c); G.scale.setScalar(k); G.add(o);
  o.traverse(m => { if (m.isMesh) { m.castShadow = true; if (!original && !m.userData.art) m.material = fin; } });
  const O = new THREE.Group(); O.add(G); return { group: O, w: s.x * k, h: s.y * k };
}
export function build(kind, { tex, finish, backdrop, shapes, source, turned, front, back, print, flip }) {
  if (isGarment(kind)) return garment(kind, { finish, front, back, print, flip });
  if (DEVICES[kind]) return DEVICES[kind](tex, FINISHES[kind][finish], turned);
  const fin = finishMaterial(finish, backdrop);
  return kind === 'panel' ? panel(tex, fin) : kind === 'logo' ? logo(shapes, fin) : model(source, fin, finish === 'original');
}
