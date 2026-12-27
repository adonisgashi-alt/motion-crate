// Backdrops. A solid colour or a gradient, both described by five colours: the four corners and the
// middle. They are blended in OKLab, which keeps the in-between colours clean instead of muddy.
import * as THREE from 'three';

export const SOLIDS = { '#f0f0f2': 'Light grey', '#ffffff': 'White', '#e9dfd2': 'Sand', '#f6c9d4': 'Pink', '#ffcf33': 'Yellow', '#ff6a3d': 'Orange', '#a9d3f2': 'Sky', '#1f5eff': 'Blue', '#1f7a4d': 'Green', '#5a2338': 'Wine', '#1b2a5c': 'Navy', '#17181b': 'Black' };
// Top left, top right, bottom left, bottom right, middle.
export const GRADIENTS = {
  pearl: ['Pearl', '#f6f4ff', '#dfe9fb', '#fbe9e4', '#eceaf6', '#ffffff'],
  peach: ['Peach', '#ffe3c2', '#ffc2a6', '#ffb0a8', '#ffd9c9', '#fff0df'],
  blossom: ['Blossom', '#ffc4d8', '#d9c2ff', '#ffe0d2', '#ff9fc0', '#ffdce8'],
  mint: ['Mint', '#d8f7e4', '#a6e6dc', '#f2f8d2', '#8fd6d8', '#d2f5ea'],
  sky: ['Sky', '#5fa8f5', '#9fd0ff', '#e6f3ff', '#ffe9dc', '#b9dcff'],
  lilac: ['Lilac', '#8d7bf0', '#c7a8ff', '#ffc9e6', '#a9c4ff', '#d3bbff'],
  sunrise: ['Sunrise', '#5b7ff0', '#c98bea', '#ffb56b', '#ff7a6e', '#ff9fb0'],
  ember: ['Ember', '#ffb23e', '#ff5a36', '#e02a5a', '#7a1f6b', '#ff7040'],
  lagoon: ['Lagoon', '#0b3f8f', '#1282c4', '#3fd0bd', '#0a5fa8', '#1fa9c9'],
  aurora: ['Aurora', '#07142f', '#0d5a63', '#2a1a63', '#1fbf8f', '#123a63'],
  midnight: ['Midnight', '#0a0d1f', '#262a6b', '#4a2272', '#0c1026', '#1c1c4a'],
  graphite: ['Graphite', '#3a3c43', '#1a1b1f', '#121316', '#2b2c33', '#4a4d56'],
};
const SPOTS = [[-.95, .9], [.95, .9], [-.95, -.9], [.95, -.9], [0, .05]], TIGHT = 1.05;

const lab = c => {
  const l = Math.cbrt(.4122214708 * c.r + .5363325363 * c.g + .0514459929 * c.b), m = Math.cbrt(.2119034982 * c.r + .6806995451 * c.g + .1073969566 * c.b), s = Math.cbrt(.0883024619 * c.r + .2817188376 * c.g + .6299787005 * c.b);
  return new THREE.Vector3(.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s);
};
const rgb = v => {
  const l = (v.x + .3963377774 * v.y + .2158037573 * v.z) ** 3, m = (v.x - .1055613458 * v.y - .0638541728 * v.z) ** 3, s = (v.x - .0894841775 * v.y - 1.291485548 * v.z) ** 3, k = x => Math.min(1, Math.max(0, x));
  return new THREE.Color(k(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), k(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), k(-.0041960863 * l - .7034186147 * m + 1.707614701 * s));
};
// A backdrop is a hex colour, or 'g:' and a gradient's name. 'g:own' blends the three colours in own.
export const isGradient = back => back.startsWith('g:');
export const known = back => /^#[0-9a-f]{6}$/i.test(back) || back === 'g:own' || !!GRADIENTS[back.slice(2)];
function stops(back, own) {
  if (back === 'g:own') { const [a, b, c] = own.map(h => lab(new THREE.Color(h))); return [a, b, b.clone().lerp(c, .55), c, a.clone().lerp(b, .5)]; }
  if (isGradient(back)) return GRADIENTS[back.slice(2)].slice(1).map(h => lab(new THREE.Color(h)));
  // A solid colour gets a faint glow in the middle, like a studio wall.
  const c = new THREE.Color(back), dim = Math.max(c.r, c.g, c.b) < .35, hi = dim ? c.clone().multiplyScalar(1.7).addScalar(.006) : c.clone().lerp(new THREE.Color('#fff'), .16);
  return [c, c, c, c, hi].map(lab);
}
// The colour at a point of the frame, where x and y run from -1 to 1. Matches the shader below.
export function colourAt(back, own, x, y) { return blend(stops(back, own), x, y); }
function blend(C, x, y) {
  const sum = new THREE.Vector3(); let t = 0;
  SPOTS.forEach(([a, b], i) => { const w = Math.exp(-TIGHT * ((x - a) ** 2 + (y - b) ** 2)); sum.addScaledVector(C[i], w); t += w; }); return rgb(sum.divideScalar(t));
}
export function swatch(back, own) {
  const c = document.createElement('canvas'), w = c.width = 32, h = c.height = 22, g = c.getContext('2d'), im = g.createImageData(w, h), C = stops(back, own);
  for (let i = 0; i < w * h; i++) { const q = blend(C, (i % w + .5) / w * 2 - 1, 1 - (Math.floor(i / w) + .5) / h * 2).convertLinearToSRGB(); im.data.set([q.r * 255, q.g * 255, q.b * 255, 255], i * 4); }
  g.putImageData(im, 0, 0); return `url(${c.toDataURL()}) center/cover`;
}

const GLSL = `
  uniform vec3 C[5];uniform vec2 P[5];uniform vec4 fr;varying vec4 q;
  vec3 back(){
    // The gradient is laid out inside the exported frame, and carries on gently around it.
    vec2 p=q.xy/q.w;p=vec2((p.x-fr.w)*fr.x,(p.y-fr.z)*fr.y);vec2 o=max(abs(p)-1.,0.);p=clamp(p,-1.,1.)+sign(p)*.6*(1.-exp(-o/.6));
    vec3 s=vec3(0.);float t=0.;for(int i=0;i<5;i++){vec2 d=p-P[i];float w=exp(-${TIGHT.toFixed(2)}*dot(d,d));s+=C[i]*w;t+=w;}s/=t;
    vec3 l=vec3(s.x+.3963377774*s.y+.2158037573*s.z,s.x-.1055613458*s.y-.0638541728*s.z,s.x-.0894841775*s.y-1.291485548*s.z);l=l*l*l;
    return clamp(vec3(4.0767416621*l.x-3.3077115913*l.y+.2309699292*l.z,-1.2684380046*l.x+2.6097574011*l.y-.3413193965*l.z,-.0041960863*l.x-.7034186147*l.y+1.707614701*l.z),0.,1.);
  }`;
export class Backdrop {
  constructor() {
    const u = this.u = { C: { value: SPOTS.map(() => new THREE.Vector3()) }, P: { value: SPOTS.map(p => new THREE.Vector2(...p)) }, fr: { value: new THREE.Vector4(1, 1, 0, 0) } };
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec4 q;void main(){q=vec4(position.xy,1.,1.);gl_Position=q;}', fragmentShader: GLSL + 'void main(){gl_FragColor=vec4(back(),1.);}' }));
    this.wall.frustumCulled = false; this.wall.renderOrder = -10;
    // A polished floor: the backdrop again, thin enough to let the mirrored devices below show through,
    // and clearer at a shallow angle, as real gloss is.
    this.gloss = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec4 q;varying vec3 e;void main(){vec4 w=modelMatrix*vec4(position,1.);e=cameraPosition-w.xyz;q=projectionMatrix*viewMatrix*w;gl_Position=q;}', fragmentShader: GLSL.replace('varying vec4 q;', 'varying vec4 q;varying vec3 e;') + 'void main(){float c=clamp(normalize(e).y,0.,1.);gl_FragColor=vec4(back(),1.-mix(.16,.5,pow(1.-c,3.)));}' }));
    this.gloss.rotation.x = -Math.PI / 2; this.gloss.renderOrder = 1; this.moves = false;
  }
  set(back, own) { stops(back, own).forEach((c, i) => this.u.C.value[i].copy(c)); this.moves = isGradient(back); }
  frame(aspect, { hf, x, y, a }) { this.u.fr.value.set(aspect / (hf * a), 1 / hf, y, x); }
  // During a film a gradient drifts slowly and comes back to where it began, so a loop has no seam.
  // Short films drift less, so the colours never rush.
  drift(u, k = 1) {
    const a = this.moves ? u * 2 * Math.PI : 0;
    SPOTS.forEach(([x, y], i) => { const r = (i === 4 ? .36 : .22) * k, b = i * 2.4; this.u.P.value[i].set(x + r * (Math.sin(a + b) - Math.sin(b)), y + r * (Math.cos(a + b) - Math.cos(b)) * .8); });
  }
}
