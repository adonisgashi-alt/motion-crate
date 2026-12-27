// Clothing. Each model was sewn from our own flat patterns and draped in a cloth simulation, so every
// point still knows where it sits on the flat pattern, in metres. That is how prints land at real sizes.
//   uv      place on the pattern panel, stored as metres / 2 + .5
//   _info   panel number / 16, then distances / 10 cm: to the open hem, to the nearest seam, to the neckline
//   _shade  how much ambient light reaches the outside and the inside, then how hollow (0) or raised (1) the cloth is
import * as THREE from 'three';
import { loadModel } from './load.js';

const F = (name, dot, more = {}) => ({ name, dot, ...more });
const COLOURS = {
  white: F('White', '#f4f3ef'), black: F('Black', '#1b1b1d'), grey: F('Heather grey', '#b4b5b8', { heather: .5 }), sand: F('Sand', '#d8c9b0'),
  brown: F('Brown', '#5a4234'), green: F('Forest', '#24443a'), navy: F('Navy', '#1f2a44'), wine: F('Wine', '#5b1f2c'), blue: F('Sky', '#a8c4dc'),
};
export const GARMENT_FINISHES = { tee: COLOURS, crew: COLOURS, hoodie: COLOURS };
// neck: where the front and back necklines sit on the pattern (for the hoodie's back, where the hood ends).
// room: the tallest print that fits, front and back. vee: the stitched V under a sweatshirt's collar.
const SPEC = {
  tee: { size: 2.75, neck: [-.098, -.026], room: [.5, .56], rib: .0024, knit: .0011, fuzz: .25 },
  crew: { size: 2.7, neck: [-.09, -.026], room: [.44, .5], vee: .052, rib: .0036, knit: .0015, fuzz: .5 },
  hoodie: { size: 2.3, neck: [-.1, -.225], room: [.28, .32], rib: .0036, knit: .0015, fuzz: .5 },
};
export const isGarment = k => k in SPEC;
// Ready-made print positions. x and w are metres on the pattern, y is the gap below the neckline.
export const SPOTS = { chest: ['Left chest', { x: .085, y: .07, w: .09 }], centre: ['Centre', { x: 0, y: .06, w: .26 }], large: ['Large', { x: 0, y: .045, w: .33 }] };
const parts = {};
export async function readyGarment(k) {
  if (!isGarment(k) || parts[k]) return; const p = {}; (await loadModel(`models/garments/${k}.glb`)).traverse(o => { if (o.isMesh) p[o.name] = o.geometry; }); parts[k] = p;
}
// The canvas is kept as it is and decoded in the shader, so soft edges of a cut-out don't turn dark.
export function printTexture(src, max) {
  const t = src instanceof HTMLVideoElement ? new THREE.VideoTexture(src) : new THREE.CanvasTexture(src);
  t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = !t.isVideoTexture; t.minFilter = t.isVideoTexture ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.anisotropy = max; t.needsUpdate = true; return t;
}
let none; const empty = () => { if (!none) { none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true; } return none; };
// The widest a design of this shape (width / height) can be before it is too tall for the garment, in metres.
export const widest = (k, side, shape) => SPEC[k].room[side === 'back' ? 1 : 0] * shape;
// Centre and size of a print on its panel.
function place(tex, spot, neck, room) {
  if (!tex) return new THREE.Vector4(0, 0, 1, 1); const im = tex.image, a = (im.videoWidth || im.width) / (im.videoHeight || im.height), w = Math.min(spot.w, room * a), h = w / a;
  return new THREE.Vector4(spot.x, neck - spot.y - h / 2, w, h);
}
const HEAD = `
varying vec2 vCloth; varying vec4 vInfo; varying vec3 vShade;`;
const FRAG = `${HEAD}
uniform sampler2D uFront, uBack; uniform vec4 uFrontAt, uBackAt; uniform float uRib, uKnit, uHeather, uFuzz; uniform vec2 uVee; float gInk;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec4 ink(sampler2D t,vec4 at,vec2 p,float flip){vec2 u=(p-at.xy)/at.zw;u.x*=flip;vec2 q=u+.5;vec4 c=texture2D(t,q);if(abs(u.x)>.5||abs(u.y)>.5)return vec4(0.);
  vec3 s=c.rgb/max(c.a,.004);s=mix(s/12.92,pow((s+.055)/1.055,vec3(2.4)),step(.04045,s));return vec4(s,c.a);}
// 1 while a detail of this size is wide enough on screen to draw, fading to 0 before it would shimmer.
float seen(float size,float px){return 1.-smoothstep(size*.22,size*.55,px);}
float line(float d,float at,float w){return smoothstep(w,0.,abs(d-at));}`;
// Height of the cloth surface in metres, plus how much light its small hollows lose.
const RELIEF = `
  vec2 cp=vCloth*2.-1.; float px=max(length(dFdx(cp)),length(dFdy(cp)));
  int panel=int(vInfo.x*16.+.5); vec3 gap=vInfo.yzw*.1; float hgt=0.,pit=1.; bool rib=panel==4,sleeve=panel==2||panel==3,hood=panel==5||panel==6||panel==10,pocket=panel==7,inside=panel==9||(panel==1&&!gl_FrontFacing); float tape=0.,label=0.;
  vec2 k=cp/uKnit; float loop=(.5+.5*cos(6.2832*(k.x+.0)))*(.62+.38*cos(6.2832*(k.y*1.25+abs(fract(k.x)-.5)*1.1))), kv=seen(uKnit*.5,px);
  hgt+=loop*uKnit*.16*kv; pit*=1.-(1.-loop)*.2*kv;
  hgt+=(noise(cp*900.)-.5)*.00016*uFuzz*seen(.0016,px);
  // Inside the back of the neck: a woven tape over the seam and a blank label.
  if(inside){float e=.0008+px;tape=smoothstep(.0125+e,.0125,gap.z);vec2 l=vec2(abs(cp.x)-.021,abs(gap.z-.0315)-.017);label=smoothstep(e,0.,max(l.x,l.y))*(1.-tape);
    float tw=.5+.5*sin(6.2832*(gap.z+abs(fract(cp.x/.008)-.5)*.008)/.0016),v=seen(.0016,px);hgt+=(tape*.0006+label*.0005)+tw*tape*.0002*v;pit*=1.-tape*(1.-tw)*.25*v;pit*=1.-.3*line(max(l.x,l.y),-.0016,.0006)*label;}
  // The V under a sweatshirt's collar, ribbed and edged with a flat stitch.
  if(uVee.y>0.&&panel==0){float t=(cp.y-uVee.x+uVee.y)/uVee.y,d=(abs(cp.x)-.036*t)*.82,in_=smoothstep(.0004,-.0004,d)*step(0.,t),w=.5+.5*cos(6.2832*cp.x/uRib),v=seen(uRib,px);
    if(t>-.06){hgt+=in_*w*uRib*.2*v;pit*=1.-in_*(1.-w)*.3*v;float s=max(line(d,-.0026,.0008),line(d,.0026,.0008)),z=smoothstep(.12,.3,abs(fract(cp.y/.0026)-.5)*2.);hgt+=s*z*.0005-line(d,0.,.0022)*.0004;pit*=1.-s*(1.-z*.5)*.3-line(d,0.,.0016)*.16;}}
  if(rib){float w=.5+.5*cos(6.2832*cp.x/uRib),v=seen(uRib,px);hgt+=w*uRib*.24*v;pit*=1.-(1.-w)*.34*v;pit*=1.-.35*smoothstep(.0035,0.,gap.y);}
  else if(panel<8||hood){
    float s=smoothstep(.0032,0.,gap.y)*seen(.006,px*.5);hgt-=s*.0011;pit*=1.-.42*s;
    float along=hood?cp.y:cp.x,dash=smoothstep(.12,.3,abs(fract(along/.0034)-.5)*2.),v=seen(.004,px);
    float t=pocket?max(line(gap.y,.0045,.0009),line(gap.y,.0105,.0009)):max(max(line(gap.x,.0205,.0008),line(gap.x,.0265,.0008)),line(gap.z,.0055,.0008));
    if(pocket)dash=1.;
    hgt+=(t*dash*.0005-t*.0003)*v;pit*=1.-t*(1.-dash*.55)*.3*mix(.45,1.,v);
    hgt+=smoothstep(.0245,.0225,gap.x)*.0006*v;
  }`;
function cloth(k, colour, heather, front, back, at) {
  const s = SPEC[k], c = new THREE.Color(colour), m = new THREE.MeshPhysicalMaterial({ color: c, roughness: .93, specularIntensity: .35, sheen: .55 * s.fuzz + .12, sheenRoughness: .55, sheenColor: c.clone().lerp(new THREE.Color('#fff'), .35), side: THREE.DoubleSide });
  const u = { uFront: { value: front || empty() }, uBack: { value: back || empty() }, uFrontAt: { value: at[0] }, uBackAt: { value: at[1] }, uRib: { value: s.rib }, uKnit: { value: s.knit }, uHeather: { value: heather }, uFuzz: { value: s.fuzz }, uVee: { value: new THREE.Vector2(s.neck[0], s.vee || 0) } };
  m.userData = { prints: [front, back], u };
  // The last step rolls off bright light, so folds still show on white cloth.
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>${HEAD} attribute vec4 _info; attribute vec4 _shade;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth=uv; vInfo=_info; vShade=_shade.xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${FRAG}`)
      .replace('#include <color_fragment>', `${RELIEF}
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.77,.74),label*.9);
  float mel=noise(cp*vec2(2600.,240.))*.6+noise(cp*vec2(900.,120.)+7.)*.4;diffuseColor.rgb*=1.+(mel-.5)*uHeather*mix(.55,1.,seen(.001,px));
  vec4 pr=vec4(0.);vec4 pf=ink(uFront,uFrontAt,cp,1.),pb=ink(uBack,uBackAt,cp,-1.);if(gl_FrontFacing){if(panel==0)pr=pf;else if(panel==1)pr=pb;}
  gInk=pr.a;diffuseColor.rgb=mix(diffuseColor.rgb,pr.rgb,pr.a*mix(1.,.93+.07*loop,kv));diffuseColor.rgb*=mix(pit,1.,gInk*.45);
  float fo=clamp(gl_FrontFacing?vShade.z:1.-vShade.z,0.,1.);diffuseColor.rgb*=mix(.74,1.04,smoothstep(.12,.72,fo));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.62,gInk);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);sx=-sx;sy=-sy;float H=hgt*SCALE*(1.-gInk*.4);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1)*faceDirection;vec3 g=sign(det)*(dFdx(H)*r1+dFdy(H)*r2);vec3 nn=normalize(abs(det)*normal-g);if(dot(nn,nn)>.5)normal=nn;}`.replace('SCALE', s.size.toFixed(3)))
      .replace('#include <opaque_fragment>', 'if(any(isnan(outgoingLight))||any(isinf(outgoingLight)))outgoingLight=diffuseColor.rgb*.5;outgoingLight=max(outgoingLight,vec3(0.));\n{float hi=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));if(hi>.5)outgoingLight*=(.5+.47*(1.-exp((.5-hi)/.47)))/hi;}\n#include <opaque_fragment>')
      .replace('#include <aomap_fragment>', `float amb=clamp(gl_FrontFacing?vShade.x:vShade.y,0.,1.);amb=mix(.05,1.,amb*amb*(1.6-.6*amb))*.66;
  reflectedLight.directDiffuse*=.72;
  reflectedLight.indirectDiffuse*=amb;reflectedLight.indirectSpecular*=amb;reflectedLight.directDiffuse*=mix(.5,1.,smoothstep(0.,.5,amb));
  #ifdef USE_SHEEN
  sheenSpecularIndirect*=amb;
  #endif`);
  };
  m.defines = { ...m.defines, USE_UV: '' }; return m;
}
const spots = (k, [front, back], print) => [place(front, print.front, SPEC[k].neck[0], SPEC[k].room[0]), place(back, print.back, SPEC[k].neck[1], SPEC[k].room[1])];
// Slide or resize the prints on garments that are already there, without sending the pictures to the graphics card again.
export function movePrints(root, k, print) { root.traverse(o => { const d = o.material?.userData; if (d?.prints) { const [f, b] = spots(k, d.prints, print); d.u.uFrontAt.value.copy(f); d.u.uBackAt.value.copy(b); } }); }
export function garment(k, { finish, front, back, print, flip }) {
  const s = SPEC[k], f = COLOURS[finish] || { dot: finish }, G = new THREE.Group(), O = new THREE.Group(), g = parts[k];
  const at = spots(k, [front, back], print), c = new THREE.Color(f.dot);
  const mats = { fabric: () => cloth(k, f.dot, f.heather || 0, front, back, at), cord: () => new THREE.MeshPhysicalMaterial({ color: c.clone().lerp(new THREE.Color('#fff'), .06), roughness: .85, sheen: .3 }), metal: () => new THREE.MeshPhysicalMaterial({ color: '#c9cace', metalness: 1, roughness: .26 }) };
  for (const [n, geo] of Object.entries(g)) { const o = new THREE.Mesh(geo, mats[n]()); o.castShadow = o.receiveShadow = true; o.userData.shared = true; G.add(o); }
  if (!g.fabric.boundingBox) g.fabric.computeBoundingBox(); const b = g.fabric.boundingBox.getSize(new THREE.Vector3());
  G.scale.setScalar(s.size); if (flip) G.rotation.y = Math.PI; O.add(G); return { group: O, w: b.x * s.size, h: b.y * s.size };
}
