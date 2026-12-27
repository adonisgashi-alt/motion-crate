// Renderer. Each picture is the average of many renders with a slightly moved lens, light and
// clock, which gives true lens blur, soft shadows, motion blur and clean edges in one step.
import * as THREE from 'three';
import { Backdrop } from './backdrop.js';
import { Stands } from './stands.js';
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

export const MOODS = {
  studio: { name: 'Studio', back: ['#fff', 2.6], sun: '#ffffff', power: 2.1, at: [2.4, 4.2, 3], dome: ['#8f9299', .8], lamps: [[[0, 5, 0], [6, .1, 6], '#fff', 5], [[-5, 1, 1.5], [.1, 6, 2], '#fff', 7], [[5, 1.5, -1], [.1, 5, 1], '#fff', 5], [[-3, 1, 7], [1.2, 7, .1], '#fff', 4], [[1.6, 1, 7], [2.4, 7, .1], '#fff', 1.6]] },
  window: { name: 'Window', back: ['#dbe6ff', 3], sun: '#fff0d8', power: 3, at: [3.6, 3.4, 2.6], dome: ['#9db4d6', .8], lamps: [-1, 1].flatMap(x => [-1, 1].map(y => [[5, 2.4 + y * 1.1, 1.6 + x * 1.1], [.1, 1.9, 1.9], '#fff1da', 16])).concat([[[-5, 1, 0], [.1, 5, 5], '#a9c2ea', 1.2], [[-2.4, 1, 7], [1.6, 6, .1], '#fff1da', 5], [[2, 2, 7], [1.6, 3, .1], '#fff1da', 3]]) },
  dusk: { name: 'Dusk', back: ['#ff9a66', 3], sun: '#ff9a5c', power: 2.8, at: [-4, 2, 2.4], dome: ['#46579b', .8], lamps: [[[-5.5, .8, 2], [.1, 1.6, 6], '#ff7a35', 18], [[4, 4, -2], [4, .1, 4], '#6f8cff', 3], [[-2.5, 1, 7], [2, 5, .1], '#ff9a66', 4], [[3, 1, 7], [2, 6, .1], '#7f98ff', 1.6]] },
  gel: { name: 'Neon', back: ['#8a6cff', 5], sun: '#ffd8f0', power: 1.1, at: [2, 4, 3], dome: ['#1a1a26', .6], lamps: [[[-5, 1, 1], [.1, 5, 1.6], '#ff2f7d', 16], [[5, 1, 1], [.1, 5, 1.6], '#1fb6ff', 16], [[0, 5, 0], [3, .1, 1], '#ffffff', 5], [[-3, 0, 7], [2, 6, .1], '#ff2f7d', 4], [[3, 0, 7], [2, 6, .1], '#1fb6ff', 4]] },
};

export class Studio {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, .05, 80); this.lens = new THREE.PerspectiveCamera(30, 1, .05, 80);
    this.root = new THREE.Group(); this.scene.add(this.root);
    const L = this.sun = new THREE.DirectionalLight('#fff', 2); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -.0004; L.shadow.normalBias = .012; L.shadow.radius = 3;
    Object.assign(L.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: .1, far: 16 }); this.scene.add(L, L.target);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: .34 })); this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; this.floor.renderOrder = 2; this.scene.add(this.floor);
    this.back = new Backdrop(); this.stands = new Stands(this.scene); this.scene.add(this.back.wall, this.back.gloss); this.surface = 'float'; this.soft = 'depth';
    this.pm = new THREE.PMREMGenerator(r); this.envs = {};
    this.type = r.extensions.has('EXT_float_blend') && r.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.qs = new THREE.Scene(); this.qs.add(this.quad); this.quad.frustumCulled = false; this.qc = new THREE.Camera();
    const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
    // Spot and band blur happen here: each render is read through a disc that grows away from the sharp
    // area, turned differently at every pixel, so the average is a smooth, lens-like blur.
    this.add = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, a: { value: 1 }, R: { value: 0 }, band: { value: 0 }, at: { value: new THREE.Vector2() }, k: { value: new THREE.Vector3(1, 1, 1) }, seed: { value: 0 } }, vertexShader: vs, fragmentShader: `
      uniform sampler2D t;uniform float a,R,band,seed;uniform vec2 at;uniform vec3 k;varying vec2 v;
      void main(){vec3 c;if(R<=0.)c=min(texture2D(t,v).rgb,vec3(24.));else{
        vec2 d=(v*2.-1.-at)*k.xy;float r=R*smoothstep(.3,1.25,mix(length(d),abs(d.y),band)),g=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+seed);c=vec3(0.);
        for(int i=0;i<12;i++){float n=(float(i)+fract(seed*7.31+g))/12.;c+=min(texture2D(t,v+r*sqrt(n)*vec2(cos(g+float(i)*2.39996)*k.z,sin(g+float(i)*2.39996))).rgb,vec3(24.));}c/=12.;}
        gl_FragColor=vec4(c,a);}`, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
    this.show = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, grain: { value: 0 }, seed: { value: 0 } }, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: `
      uniform sampler2D t;uniform float grain,seed;varying vec2 v;
      vec3 curve(vec3 c){float p=max(c.r,max(c.g,c.b));const float s=.9;if(p<s)return c;float d=1.-s;float n=1.-d*d/(p+d-s);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){vec3 c=curve(texture2D(t,v).rgb);
      c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy+seed*71.)-.5)*(grain*.1+.004);gl_FragColor=vec4(c,1.);}` });
    this.n = 0; this.size(640, 360);
  }
  size(w, h) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (w === this.w && h === this.h) return;
    // Every picture averages many slightly shifted renders, so 4K edges are smooth without extra samples, which phones lack the memory for.
    this.w = w; this.h = h; this.r.setSize(w, h, false); this.one?.dispose(); this.sum?.dispose();
    this.one = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: w * h > 4e6 ? 0 : 4 });
    this.sum = new THREE.WebGLRenderTarget(w, h, { type: this.type, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.n = 0;
  }
  // After the graphics memory was lost, the light has to be drawn again.
  renew() { this.pm = new THREE.PMREMGenerator(this.r); this.envs = {}; this.tinted = null; this.n = 0; }
  // tint: two colours of a gradient, which the devices then pick up as glow from behind and below.
  mood(key, deg, tint = null) {
    const m = MOODS[key], id = tint ? key + tint.map(c => c.getHexString()).join() : key;
    if (!this.envs[id]) {
      const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(12, 24, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: new THREE.Color(m.dome[0]).multiplyScalar(m.dome[1]) })));
      // Large soft panels behind, so the back of a device is lit as well as the front.
      [...m.lamps, [[-3.2, 1.6, -7], [3.4, 7, .1], m.back[0], m.back[1]], [[3.4, .5, -7], [2, 7, .1], m.back[0], m.back[1] * .7]].forEach(([p, d, c, k]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(...d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); b.position.set(...p); s.add(b); });
      if (tint) [[[0, -5, 0], [9, .1, 9], tint[1], 1], [[-6, 0, -4], [.1, 6, 5], tint[0], 1.6], [[6, 0, -4], [.1, 6, 5], tint[1], 1.6]].forEach(([p, d, c, k]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(...d), new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(k) })); b.position.set(...p); s.add(b); });
      if (tint) { this.envs[this.tinted]?.dispose(); delete this.envs[this.tinted]; this.tinted = id; }
      this.envs[id] = this.pm.fromScene(s, .025).texture; s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    }
    const a = deg * Math.PI / 180; this.scene.environment = this.envs[id]; this.scene.environmentRotation.set(0, a, 0);
    this.sun.color.set(m.sun); this.sun.intensity = m.power; this.sunAt = new THREE.Vector3(...m.at).applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
  }
  // low is the backdrop's colour near the floor, which shadows and plinths take on.
  backdrop(back, own, low) {
    this.back.set(back, own); this.floor.material.color.copy(low).multiplyScalar(.12);
    const dark = Math.max(low.r, low.g, low.b) < .12; this.stands.paint.color.copy(low).multiplyScalar(.62); if (dark) this.stands.paint.color.addScalar(.008);
  }
  // The colour the page should paint around the canvas so the backdrop has no visible edge.
  static edge(colour) {
    const c = new THREE.Color(colour), s = .9, p = Math.max(c.r, c.g, c.b);
    if (p > s) { const d = 1 - s, n = 1 - d * d / (p + d - s), g = 1 - 1 / (.15 * (p - n) + 1); c.multiplyScalar(n / p).lerp(new THREE.Color(n, n, n), g); } return c.getStyle();
  }
  // Shadows reach further once objects are moved apart.
  reach(far) { const c = this.sun.shadow.camera, r = far ? 6 : 3.6; if (c.right === r) return; Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: far ? -4 : .1, far: far ? 22 : 16 }); c.updateProjectionMatrix(); }
  // view: {pos, target, mm, focus, blur}. frame: the exported area inside the canvas, as its share of
  // the height (hf), its centre from -1 to 1 (x, y) and its shape (a). The scene carries on around it.
  aim(v, { hf = 1, x = 0, y = 0, a = this.w / this.h } = {}) {
    const c = this.cam; c.aspect = this.w / this.h; c.fov = 2 * Math.atan(12 / v.mm / hf) * 180 / Math.PI;
    c.position.copy(v.pos); c.lookAt(v.target); c.updateMatrixWorld(); c.updateProjectionMatrix();
    c.projectionMatrix.elements[8] = -x; c.projectionMatrix.elements[9] = -y; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); this.x = x; this.y = y;
    this.F = Math.max(.2, -v.focus.clone().applyMatrix4(c.matrixWorldInverse).z); this.A = this.soft === 'depth' ? v.blur * v.blur * .2 * this.F : 0;
    const above = c.position.y > this.floor.position.y + .02, gloss = this.surface === 'gloss' && above; this.floor.visible = above;
    // The shadow thins out as the camera nears the surface, so going below it doesn't make the shadow blink off.
    const near = Math.min(1, Math.max(0, (c.position.y - this.floor.position.y) / v.pos.distanceTo(v.target) / .07)); this.floor.material.opacity = .34 * near * near * (3 - 2 * near); this.back.gloss.visible = this.stands.mirror.visible = gloss; this.back.gloss.position.y = this.floor.position.y - .001;
    this.back.frame(c.aspect, { hf, x, y, a });
    // Spot and band: sizes are measured against the frame's shorter side, so every format blurs alike.
    const u = this.add.uniforms, f = v.focus.clone().project(c), least = Math.min(1, a); u.R.value = this.soft === 'spot' || this.soft === 'band' ? v.blur * .055 * hf * least : 0; u.band.value = this.soft === 'band' ? 1 : 0;
    u.at.value.set(f.x, f.y); u.k.value.set(c.aspect / hf / least, 1 / hf / least, 1 / c.aspect);
  }
  sample(i, still = false) {
    const c = this.cam, l = this.lens, k = i + 1; l.copy(c); let dx = 0, dy = 0;
    if (i > 0 || still) { const r = Math.sqrt(halton(k, 2)) * this.A, a = halton(k, 3) * 6.2832; dx = r * Math.cos(a); dy = r * Math.sin(a); }
    l.translateX(dx); l.translateY(dy); l.updateMatrixWorld(); const P = l.projectionMatrix, e = P.elements;
    const jx = i ? (halton(k, 5) - .5) * 2 / this.w : 0, jy = i ? (halton(k, 7) - .5) * 2 / this.h : 0;
    e[8] = -e[0] * dx / this.F - jx - this.x; e[9] = -e[5] * dy / this.F - jy - this.y; l.projectionMatrixInverse.copy(P).invert();
    const s = this.sun, w = i ? .55 : 0; s.position.copy(this.sunAt).add(new THREE.Vector3((halton(k, 11) - .5) * w * 2, (halton(k, 13) - .5) * w, (halton(k, 17) - .5) * w * 2));
    const g = .1; if (this.stands.mirror.visible) this.stands.shear(this.floor.position.y, i ? (halton(k, 3) - .5) * g : 0, i ? (halton(k, 5) - .5) * g : 0);
    this.add.uniforms.seed.value = halton(k, 2);
    const r = this.r; r.setRenderTarget(this.one); r.autoClear = true; r.render(this.scene, l);
    this.quad.material = this.add; this.add.uniforms.t.value = this.one.texture; this.add.uniforms.a.value = 1 / (i + 1);
    r.setRenderTarget(this.sum); r.autoClear = false; r.render(this.qs, this.qc); r.autoClear = true; this.n = i + 1;
  }
  present(target = null) {
    this.quad.material = this.show; this.show.uniforms.t.value = this.sum.texture; this.r.setRenderTarget(target); this.r.render(this.qs, this.qc); this.r.setRenderTarget(null);
  }
}
