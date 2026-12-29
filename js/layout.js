// Several objects in one scene: what each one is and how it is placed, true sizes next to each other,
// and working out how one leans on another.
import * as THREE from 'three';
import { Stands, POSES } from './stands.js';

export const MOST = 3, ZERO = { x: 0, y: 0, z: 0, turn: 0, tilt: 0, roll: 0, size: 1 };
// at: x, y, z move it from its own spot, angles are in degrees. on: the object it leans on; x is then its place along that one.
export const newItem = (kind, more = {}) => ({ kind, fin: {}, pose: 'up', at: { ...ZERO }, on: null, ...more });
// How many millimetres one unit is in each model. Logos, images and 3D models have no real size.
const MM = { iphone: 75, ipad: 140, macbook: 128, imac: 240, watch: 27, tee: 1000 / 2.75, crew: 1000 / 2.7, hoodie: 1000 / 2.3 };
// The biggest object keeps its size and the others follow at their true size beside it.
export function scales(items) { const most = Math.max(...items.map(t => MM[t.kind] || 0)); return items.map(t => (MM[t.kind] ? MM[t.kind] / most : 1) * t.at.size); }

const LEANS = { iphone: 1, ipad: 1, watch: 1, panel: 1, logo: 1, model: 1 }, HOLDS = { iphone: 1, ipad: 1, macbook: 1, imac: 1, panel: 1, logo: 1, model: 1 };
const holds = t => t && t.on === null && HOLDS[t.kind] && t.pose !== 'flat';
// Which object would lean on which: the chosen one if it can, otherwise the first that can lean on the chosen one.
export function pair(items, i) {
  const host = a => { const l = items.map((t, j) => j).filter(j => j !== a && holds(items[j])); return l.find(j => items[j].kind === 'macbook' || items[j].kind === 'imac') ?? l[0]; };
  // One that already holds another up has to stay standing.
  const free = a => LEANS[items[a].kind] && !items.some(t => t.on === a);
  if (items[i].on !== null) return [i, items[i].on]; const resting = items.findIndex(t => t.on === i); if (resting >= 0) return [resting, i];
  if (free(i) && host(i) !== undefined) return [i, host(i)];
  const a = items.findIndex((t, j) => j !== i && t.on === null && free(j)); return a >= 0 && holds(items[i]) ? [a, i] : null;
}
// Stands objects back up when what they leaned on has gone, moved flat, or can't hold them.
export function tidy(items) { return items.map((t, i) => t.on === null || (t.on !== i && LEANS[t.kind] && holds(items[t.on])) ? t : { ...t, on: null, at: { ...ZERO, size: t.at.size } }); }

const turned = (tilt, turn, roll) => new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, turn, roll, 'YXZ')), D = Math.PI / 180, ray = new THREE.Raycaster(), back = new THREE.Vector3(0, 0, -1);
// The angle that rests naturally on this object: a little further back than the object itself.
export const against = host => -((host.kind === 'macbook' ? 17.2 : Math.max(0, -POSES[host.pose][1] - host.at.tilt)) + (host.kind === 'macbook' ? 7 : 11));
// Slides an object back until it touches. a leans on h, both as { g, cloud, k, base, now }. Returns its place relative to h.
// x runs from -1 to 1 along what it leans on.
export function rest(a, h, { x, turn, tilt, roll }) {
  const q = turned(tilt, turn * D, roll), b = Stands.box(a.cloud, q, a.k), w = b.max.x - b.min.x, hw = h.base.max.x - h.base.min.x, deck = h.deck === undefined ? null : h.deck * h.k;
  const reach = Math.max(0, deck === null ? hw / 2 + w * .25 : (hw - w) / 2), y0 = deck ?? h.now.min.y, H = b.max.y - b.min.y, near = new Map(), v = new THREE.Vector3(), c = a.cloud;
  // The parts furthest back, one for each small patch of its outline.
  for (let i = 0; i < c.length; i += 3) { v.set(c[i], c[i + 1], c[i + 2]).multiplyScalar(a.k).applyQuaternion(q); const key = Math.floor((v.x - b.min.x) / w * 7.99) * 32 + Math.floor((v.y - b.min.y) / H * 15.99), p = near.get(key); if (!p || v.z < p.z) near.set(key, v.clone()); }
  const g = h.g; // A laptop carries what stands on it, so it is measured level. local is then turned along with it.
  const own = g.quaternion.clone(); if (deck !== null) g.quaternion.identity(); g.updateMatrixWorld(true); g.traverse(o => { if (o.isMesh && !o.geometry.boundingBox) o.geometry.computeBoundingBox(); });
  let z = -Infinity; const at = new THREE.Vector3(x * reach - (b.min.x + b.max.x) / 2, y0 - b.min.y, 0);
  for (const p of near.values()) { ray.set(new THREE.Vector3(p.x + at.x, p.y + at.y + .004, 40), back); const hit = ray.intersectObject(g, true)[0]; if (hit) z = Math.max(z, hit.point.z - p.z); }
  g.quaternion.copy(own); g.updateMatrixWorld(true); const local = new THREE.Matrix4().compose(at.setZ((z > -Infinity ? z : h.now.max.z - b.min.z) + .003), q, new THREE.Vector3(1, 1, 1));
  if (deck !== null) local.premultiply(new THREE.Matrix4().makeRotationFromQuaternion(own)); return { local, box: b.translate(at), reach };
}
