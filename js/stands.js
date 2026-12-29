// What the devices stand on: nothing, the floor, a polished floor, or a plinth. Every object's true
// lowest point is measured after it is posed, so anything rests exactly on its surface.
import * as THREE from 'three';
import { outline, rounded, solid, slab, mesh } from './shapes.js';

export const STANDS = { float: 'Floating', floor: 'Floor', gloss: 'Glossy', block: 'Block', round: 'Disc' };
export const POSES = { up: ['Upright', 0], lean: ['Leaning', -17], flat: ['Lying flat', -90] };
const upright = o => { o.rotation.x = -Math.PI / 2; return o; };

// Soft darkness where an object meets its surface, which the sun's shadow alone can't give.
// c is the corner radius of the shape doing the touching.
function contact(w, d, reach, strength, c = .04) {
  const o = upright(new THREE.Mesh(new THREE.PlaneGeometry(w + reach * 2, d + reach * 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { h: { value: new THREE.Vector2(w / 2, d / 2) }, r: { value: reach }, k: { value: strength }, c: { value: c } },
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec2 h;uniform float r,k,c;varying vec2 p;void main(){float d=max(0.,length(max(abs(p)-h+c,0.))-c+.04);float a=1.-clamp(d/r,0.,1.);gl_FragColor=vec4(0.,0.,0.,k*a*a*a);}' })));
  o.renderOrder = 3; o.position.y = .003; return o;
}
export class Stands {
  constructor(scene) {
    this.group = new THREE.Group(); this.mirror = new THREE.Group(); this.mirror.matrixAutoUpdate = false; scene.add(this.group, this.mirror);
    this.paint = new THREE.MeshPhysicalMaterial({ roughness: .7, specularIntensity: .35 }); this.items = []; this.y = 0;
  }
  clear() { this.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== this.paint) o.material.dispose(); } }); this.group.clear(); this.mirror.clear(); this.items = []; }
  // Every point of an object that isn't placed yet, so it can be measured quickly at any angle.
  static cloud(g) {
    g.updateMatrixWorld(true); const l = [], v = new THREE.Vector3(); g.traverse(o => o.isMesh && l.push(o)); const out = new Float32Array(l.reduce((n, o) => n + o.geometry.attributes.position.count * 3, 0)); let k = 0;
    for (const o of l) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); out[k++] = v.x; out[k++] = v.y; out[k++] = v.z; } } return out;
  }
  // The box around those points once turned and scaled.
  static box(c, q, k = 1) {
    const e = new THREE.Matrix4().makeRotationFromQuaternion(q).elements, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < c.length; i += 3) for (let j = 0; j < 3; j++) { const n = (e[j] * c[i] + e[j + 4] * c[i + 1] + e[j + 8] * c[i + 2]) * k; if (n < lo[j]) lo[j] = n; if (n > hi[j]) hi[j] = n; }
    return new THREE.Box3(new THREE.Vector3(...lo), new THREE.Vector3(...hi));
  }
  // The plinth a posed object with this box would need.
  static plan(b, kind) {
    const w = b.max.x - b.min.x, d = b.max.z - b.min.z;
    const span = kind === 'round' ? 2 * Math.max(.62, Math.hypot(w, d) / 2 + .1) : kind === 'block' ? Math.max(.9, w + .34) : w;
    return { b, w, d, span, deep: kind === 'round' ? span : Math.max(.9, d + .34) };
  }
  // A plinth's height. Several stand at different heights, with the tallest in the middle or first.
  static height(kind, i, n) { return kind !== 'block' && kind !== 'round' ? 0 : n === 1 ? .42 : n === 2 ? [.62, .34][i] : [.4, .72, .26][i]; }
  // Adds what goes under one object, g, posed at the origin: its plinth, contact shadow and, when it leans, the
  // wedge behind it. m is its plan and under the plan of the plinth, which may hold more than one object. lift is
  // how far above the surface it hovers, and reach how far its contact shadow spreads.
  put(g, kind, m, tall, lean, { under = m, lift = 0, reach = .2 } = {}) {
    const s = new THREE.Group(), cz = (under.b.min.z + under.b.max.z) / 2, cx = (under.b.min.x + under.b.max.x) / 2;
    const lay = (o, y) => { o.receiveShadow = true; o.position.set(cx, y, cz); s.add(o); return o; };
    if (tall) {
      const r = under.span / 2;
      lay(upright(mesh(kind === 'round' ? solid(outline(r * 2, r * 2, r, 40), rounded(tall, .035, .01)) : slab(under.span, under.deep, tall, .07, .035, .01), this.paint)), -tall / 2 - .001);
      lay(contact(under.span, under.deep, .34, .5, kind === 'round' ? r : .07), -tall + .003);
    }
    if (kind !== 'float') {
      // Only the part that touches the surface darkens it, such as a phone's edge or a monitor's foot.
      const f = this.footprint(g, m.b.min.y), soft = Math.max(0, 1 - lift / .4), dark = contact(f.max.x - f.min.x, f.max.z - f.min.z, reach + lift * .5, .55 * soft * soft); dark.position.set((f.min.x + f.max.x) / 2, .003, (f.min.z + f.max.z) / 2); s.add(dark);
      if (lean) {
        const high = (m.b.max.y - m.b.min.y) * .13, back = this.backAt(g, m.b.min.y + high), w = Math.min(m.w * .34, .7), deep = .16 + high * .35;
        const wedge = upright(mesh(slab(w, deep, high, .04, .015, .01), this.paint)); wedge.receiveShadow = true; wedge.position.set(0, high / 2, back - deep / 2 - .012);
        const shade = contact(w, deep, .2, .32); wedge.position.x = (m.b.min.x + m.b.max.x) / 2; shade.position.set(wedge.position.x, .003, wedge.position.z); s.add(wedge, shade);
      }
    }
    s.userData = { of: g, low: m.b.min.y, deep: m.d, lift }; this.group.add(s); this.items.push(s); return s;
  }
  points(g, use) { const v = new THREE.Vector3(); g.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 6000)); for (let i = 0; i < p.count; i += step) use(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); }); }
  footprint(g, low) { const b = new THREE.Box3(); this.points(g, v => { if (v.y < low + .05) b.expandByPoint(v); }); return b; }
  // How far back an object reaches at a given height, so the wedge meets it.
  backAt(g, y) {
    const near = []; this.points(g, v => near.push([v.y, v.z]));
    const far = side => near.reduce((m, p) => side(p[0]) && p[1] < m[1] ? p : m, [0, 1e9]), a = far(h => h < y), b = far(h => h >= y);
    const z = a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0] || 1); return Math.abs(z) < 1e6 ? z : 0;
  }
  reflect(on, root) { if (!on) return; for (const g of [...root.children, ...this.group.children]) { const c = g.clone(true); c.userData = { twin: g }; c.traverse(o => { o.castShadow = false; if (o.material?.isShaderMaterial) o.visible = false; }); this.mirror.add(c); } }
  // Follow the objects as they move.
  follow() {
    for (const s of this.items) { const g = s.userData.of; s.position.set(g.position.x, g.position.y + s.userData.low - s.userData.lift, g.position.z); s.rotation.y = g.rotation.y; }
    for (const c of this.mirror.children) { const g = c.userData.twin; c.position.copy(g.position); c.rotation.copy(g.rotation); }
  }
  // Mirror everything below the floor. A small shear, different in every render, blurs the
  // reflection more the further it is from the floor.
  shear(floor, x, z) { this.mirror.matrix.set(1, -x, 0, x * floor, 0, -1, 0, 2 * floor, 0, -z, 1, z * floor, 0, 0, 0, 1); this.mirror.matrixWorldNeedsUpdate = true; }
}
