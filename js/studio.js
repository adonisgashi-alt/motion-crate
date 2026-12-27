// Renderer. Each picture is the average of many renders with a slightly moved lens, light and
// clock, which gives true lens blur, soft shadows, motion blur and clean edges in one step.
import * as THREE from 'three';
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
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: .34 })); this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; this.scene.add(this.floor);
    this.pm = new THREE.PMREMGenerator(r); this.envs = {};
    this.type = r.extensions.has('EXT_float_blend') && r.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.qs = new THREE.Scene(); this.qs.add(this.quad); this.quad.frustumCulled = false; this.qc = new THREE.Camera();
    const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
    this.add = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, a: { value: 1 } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t;uniform float a;varying vec2 v;void main(){gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(24.)),a);}', transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
    this.show = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, grain: { value: 0 }, seed: { value: 0 } }, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: `
      uniform sampler2D t;uniform float grain,seed;varying vec2 v;
      vec3 curve(vec3 c){float p=max(c.r,max(c.g,c.b));const float s=.8;if(p<s)return c;float d=1.-s;float n=1.-d*d/(p+d-s);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){vec3 c=curve(texture2D(t,v).rgb);
      c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy+seed*71.)-.5)*(grain*.1+.004);gl_FragColor=vec4(c,1.);}` });
    this.n = 0; this.size(640, 360);
  }
  size(w, h) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (w === this.w && h === this.h) return;
    this.w = w; this.h = h; this.r.setSize(w, h, false); this.one?.dispose(); this.sum?.dispose();
    this.one = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
    this.sum = new THREE.WebGLRenderTarget(w, h, { type: this.type, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.n = 0;
  }
  mood(key, deg) {
    const m = MOODS[key];
    if (!this.envs[key]) {
      const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(12, 24, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: new THREE.Color(m.dome[0]).multiplyScalar(m.dome[1]) })));
      // Large soft panels behind, so the back of a device is lit as well as the front.
      [...m.lamps, [[-3.2, 1.6, -7], [3.4, 7, .1], m.back[0], m.back[1]], [[3.4, .5, -7], [2, 7, .1], m.back[0], m.back[1] * .7]].forEach(([p, d, c, k]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(...d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); b.position.set(...p); s.add(b); });
      this.envs[key] = this.pm.fromScene(s, .025).texture;
    }
    const a = deg * Math.PI / 180; this.scene.environment = this.envs[key]; this.scene.environmentRotation.set(0, a, 0);
    this.sun.color.set(m.sun); this.sun.intensity = m.power; this.sunAt = new THREE.Vector3(...m.at).applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
  }
  backdrop(hex) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), base = new THREE.Color(hex);
    const dim = Math.max(base.r, base.g, base.b) < .35;
    const hi = (dim ? base.clone().multiplyScalar(1.7).addScalar(.006) : base.clone().lerp(new THREE.Color('#fff'), .16)).getStyle(), lo = base.getStyle();
    const q = g.createRadialGradient(128, 112, 0, 128, 118, 112); q.addColorStop(0, hi); q.addColorStop(1, lo); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
    this.scene.background?.dispose?.(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.scene.background = t;
    this.floor.material.color.copy(base).multiplyScalar(.12);
  }
  // The colour the page should paint around the canvas so the backdrop has no visible edge.
  static edge(hex) {
    const c = new THREE.Color(hex), s = .8, p = Math.max(c.r, c.g, c.b);
    if (p > s) { const d = 1 - s, n = 1 - d * d / (p + d - s), g = 1 - 1 / (.15 * (p - n) + 1); c.multiplyScalar(n / p).lerp(new THREE.Color(n, n, n), g); } return c.getStyle();
  }
  // view: {pos, target, mm, focus, blur}. frame: the exported area inside the canvas, as its share of
  // the height (hf) and the height of its centre from -1 to 1 (y). The scene carries on around it.
  aim(v, { hf = 1, y = 0 } = {}) {
    const c = this.cam; c.aspect = this.w / this.h; c.fov = 2 * Math.atan(12 / v.mm / hf) * 180 / Math.PI;
    c.position.copy(v.pos); c.lookAt(v.target); c.updateMatrixWorld(); c.updateProjectionMatrix();
    c.projectionMatrix.elements[9] = -y; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); this.y = y;
    this.F = Math.max(.2, -v.focus.clone().applyMatrix4(c.matrixWorldInverse).z); this.A = v.blur * v.blur * .16; this.floor.visible = c.position.y > this.floor.position.y + .02;
  }
  sample(i, still = false) {
    const c = this.cam, l = this.lens, k = i + 1; l.copy(c); let dx = 0, dy = 0;
    if (i > 0 || still) { const r = Math.sqrt(halton(k, 2)) * this.A, a = halton(k, 3) * 6.2832; dx = r * Math.cos(a); dy = r * Math.sin(a); }
    l.translateX(dx); l.translateY(dy); l.updateMatrixWorld(); const P = l.projectionMatrix, e = P.elements;
    const jx = i ? (halton(k, 5) - .5) * 2 / this.w : 0, jy = i ? (halton(k, 7) - .5) * 2 / this.h : 0;
    e[8] = -e[0] * dx / this.F - jx; e[9] = -e[5] * dy / this.F - jy - this.y; l.projectionMatrixInverse.copy(P).invert();
    const s = this.sun, w = i ? .55 : 0; s.position.copy(this.sunAt).add(new THREE.Vector3((halton(k, 11) - .5) * w * 2, (halton(k, 13) - .5) * w, (halton(k, 17) - .5) * w * 2));
    const r = this.r; r.setRenderTarget(this.one); r.autoClear = true; r.render(this.scene, l);
    this.quad.material = this.add; this.add.uniforms.t.value = this.one.texture; this.add.uniforms.a.value = 1 / (i + 1);
    r.setRenderTarget(this.sum); r.autoClear = false; r.render(this.qs, this.qc); r.autoClear = true; this.n = i + 1;
  }
  present(target = null) {
    this.quad.material = this.show; this.show.uniforms.t.value = this.sum.texture; this.r.setRenderTarget(target); this.r.render(this.qs, this.qc); this.r.setRenderTarget(null);
  }
}
