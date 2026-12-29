import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Studio, MOODS } from './studio.js';
import { SOLIDS, GRADIENTS, isGradient, known, colourAt, swatch } from './backdrop.js';
import { Stands, STANDS, POSES } from './stands.js';
import { build, parseLogo, FINISHES } from './objects.js';
import { isGarment, readyGarment, printTexture, movePrints, SPOTS, widest } from './garments.js';
import { drafts } from './drafts.js';
import { phoneArt, padArt, watchArt, wideArt, printArt, logoSVG } from './art.js';

const $ = id => document.getElementById(id), D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wait = (ms = 0) => new Promise(r => setTimeout(r, ms));
const KINDS = { iphone: 'iPhone', ipad: 'iPad', macbook: 'MacBook', imac: 'iMac', watch: 'Watch', tee: 'T-shirt', crew: 'Sweatshirt', hoodie: 'Hoodie', panel: 'Image', logo: 'Logo', model: '3D model' };
const GROUNDED = { macbook: 1, imac: 1 };
const FOCUS = { off: 'Off', depth: 'Depth', spot: 'Circle', band: 'Strip' };
const FORMATS = { '16:9': ['Wide', 16 / 9], '1:1': ['Square', 1], '4:5': ['Portrait', 4 / 5], '9:16': ['Story', 9 / 16] };
// A view is an angle around, an angle from above, a distance, and a look-at point, all relative to the object's size.
// Something lying flat is seen best from higher up, so it has its own angles from above.
const FLAT = { front: 34, left: 48, right: 48, above: 4, close: 44, back: 48 };
const ANGLES = { front: ['Front', 0, 87, 1], left: ['Left', -34, 79, 1], right: ['Right', 34, 79, 1], above: ['Above', -24, 50, 1.02], close: ['Close', 36, 74, .5, [.06, .2, 0]], back: ['Back', 152, 80, 1] };
// Each move is a list of offsets from the chosen view. It always ends on that view.
const MOVES = {
  reveal: ['Reveal', 'Starts close and pulls back to your angle.', [[58, -12, .46, [.1, .4, 0]], [24, -5, .76, [.03, .13, 0]], [0, 0, 1]]],
  push: ['Push in', 'Moves slowly towards your angle.', [[12, -4, 1.5], [0, 0, 1]]],
  orbit: ['Orbit', 'Circles round to your angle.', [[-86, -3, 1.08], [-43, -5, 1.05], [0, 0, 1]]],
  glide: ['Glide', 'Slides up close, then settles on your angle.', [[-26, -4, .55, [-.16, -.34, 0]], [-8, -2, .6, [.08, .26, 0]], [0, 0, 1]]],
  rise: ['Rise', 'Lifts from low down to your angle.', [[-22, 15, .95, [0, -.1, 0]], [0, 0, 1]]],
  spin: ['Full turn', 'Turns once all the way round.', [[0, 0, 1]]],
  float: ['Still', 'The camera holds still on your angle.', [[0, 0, 1]]],
  own: ['Your own', '', null],
};
const S = { kind: 'iphone', fin: {}, count: 1, back: '#f0f0f2', mix: ['#5b7ff0', '#ff9fb0', '#ffd9a0'], stand: 'auto', pose: 'up', at: [], soft: 'depth', pin: null, mood: 'studio', angle: 0, mm: 60, blur: 14, move: 'reveal', format: innerWidth < innerHeight ? '4:5' : '16:9', secs: 6, view: null, preset: 'left', shots: [], side: 'front', print: { front: { ...SPOTS.centre[1] }, back: { ...SPOTS.large[1] } } };
const FRESH = JSON.stringify(S);
// Laptops and desktops stand on the floor until told otherwise. Everything else floats.
const standOf = () => S.stand === 'auto' ? GROUNDED[S.kind] ? 'floor' : 'float' : S.stand;
// Laptops, desktops and clothing only make sense upright.
const oneWay = () => GROUNDED[S.kind] || isGarment(S.kind);
const poseOf = () => oneWay() ? 'up' : S.pose, tilt = () => POSES[poseOf()][1] * D, tone = (y = 0, x = 0) => colourAt(S.back, S.mix, x, y);
const finishOf = k => FINISHES[k][S.fin[k]] || (isGarment(k) && S.fin[k]?.[0] === '#') ? S.fin[k] : Object.keys(FINISHES[k])[0];

const canvas = $('view'), st = new Studio(canvas), ctl = new OrbitControls(new THREE.PerspectiveCamera(), canvas);
ctl.enableDamping = false; ctl.maxPolarAngle = 178 * D; ctl.zoomSpeed = .7;
let art = [], prints = {}, samples = {}, ownPrints = false, logoArt = parseLogo(logoSVG), ownLogo = false, model = null, surface = null, skin = [], size = 2, rise = 1, hinted = false, frame = { hf: 1, x: 0, y: 0 }, tab = 'device', part3 = 'back', chosen = 0;
let focus = new THREE.Vector3(), lock = false, playing = false, t = 0, busy = false, cancelled = false, past = [], cost = 16, hold = false, loops = 0, draft = null;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let toastT; function say(s) { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 4800); }

/* ---------- content ---------- */
function texture(src) {
  const x = src instanceof HTMLVideoElement ? new THREE.VideoTexture(src) : new THREE.CanvasTexture(src);
  x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = st.r.capabilities.getMaxAnisotropy(); x.needsUpdate = true; return x;
}
const sampleFor = (kind, i) => kind === 'iphone' ? phoneArt(i) : kind === 'ipad' ? padArt() : kind === 'watch' ? watchArt() : wideArt();
const ratio = s => (s.videoWidth || s.width) / (s.videoHeight || s.height);
// Clothing shows the sample prints until you add your own to either side. Removing yours then leaves it blank.
const printOf = side => ownPrints ? prints[side] : samples[side] ||= printArt(side);
const printTex = side => { const p = printOf(side); return p && printTexture(p, st.r.capabilities.getMaxAnisotropy()); };
function rebuild() {
  st.root.traverse(o => { if (o.isMesh) { if (S.kind !== 'model' && !o.userData.shared) o.geometry.dispose(); o.material.emissiveMap?.dispose(); o.material.userData.prints?.forEach(t => t?.dispose()); } });
  st.stands.clear(); st.root.clear(); const made = [], on = standOf(), lean = tilt();
  for (let i = 0; i < S.count; i++) {
    // A pair of garments shows the front of one and the back of the other.
    if (isGarment(S.kind)) { made.push(build(S.kind, { finish: finishOf(S.kind), front: printTex('front'), back: printTex('back'), print: S.print, flip: i % 2 === 1 })); continue; }
    const src = art.length ? art[i % art.length] : sampleFor(S.kind, i);
    // A wide design turns a phone or tablet on its side.
    const turned = art.length > 0 && ratio(src) > 1.15 && (S.kind === 'iphone' || S.kind === 'ipad');
    made.push(build(S.kind, { tex: texture(src), finish: finishOf(S.kind), backdrop: tone(), shapes: logoArt, source: model, turned }));
  }
  // Pose each one, then measure it, so it rests exactly on whatever it stands on.
  const sizes = made.map(m => { m.group.rotation.set(lean, 0, 0, 'YXZ'); return Stands.measure(m.group, on); });
  const w = Math.max(...made.map(m => m.w)), h = Math.max(...made.map(m => m.h)), plinth = on === 'block' || on === 'round';
  const gap = Math.max(w * (S.kind === 'iphone' ? 1.22 : 1.09), plinth ? Math.max(...sizes.map(m => m.span + (on === 'block' ? m.deep * .14 : 0))) + .14 : 0), tall = made.map((m, i) => Stands.height(on, i, S.count));
  const lift = Math.max(...tall) * .5, low = Math.min(...sizes.map(m => m.b.min.y)), ground = low + lift - Math.max(...tall);
  made.forEach((m, i) => {
    const x = i - (S.count - 1) / 2, side = Math.abs(x), g = m.group; st.stands.put(g, on, sizes[i], tall[i], lean > -1 ? lean : 0);
    g.position.set(x * gap, on === 'float' ? 0 : ground + tall[i] - sizes[i].b.min.y, -side * side * .45); g.rotation.y = -x * 16 * D;
    Object.assign(g.userData, { home: g.position.clone(), face: g.rotation.y, i }); st.root.add(g);
  });
  // Make room for the whole group: its height, its width, and its depth when it lies flat.
  const span = Math.max(w, ...(plinth ? sizes.map(m => m.span) : [])), total = gap * (S.count - 1) + span, deep = poseOf() === 'flat' ? (Math.max(span, ...sizes.map(m => m.d)) + gap * (S.count - 1) * .41) / 1.25 : 0;
  size = Math.max(h + lift, total / (FORMATS[S.format][1] * 1.05), deep, .9); rise = Math.min(1, (h + lift) / size); chosen = Math.min(chosen, S.count - 1);
  ctl.minDistance = size * .5; ctl.maxDistance = size * 14; st.surface = on; st.floor.position.y = on === 'float' ? low - .16 : ground; st.stands.reflect(on === 'gloss', st.root); place();
}
// Put every object where it was dragged and turned to.
function place() {
  let far = 0; st.root.children.forEach(g => { const { home, face, i } = g.userData, [x = 0, y = 0, z = 0, turn = 0] = S.at[i] || []; g.userData.rest = home.clone().add(new THREE.Vector3(x, standOf() === 'float' ? y : 0, z)); g.userData.turn = face + turn * D; far = Math.max(far, Math.abs(x), Math.abs(z)); });
  st.reach(far > .4 || size > 3.4); pose(); dirty();
}
// The uploaded videos on show now: on a model's parts, or on the screens.
function videos() { const on = []; if (S.kind === 'logo') return on; if (S.kind === 'model') model?.traverse(o => o.userData.art && on.push(o.material.map.image)); else if (isGarment(S.kind)) on.push(...Object.values(prints).filter(Boolean)); else on.push(...art.slice(0, S.count)); return on.filter(v => v.videoWidth); }
const loadImage = f => new Promise((ok, no) => { const im = new Image(), u = URL.createObjectURL(f); im.onload = () => { const W = im.width || 1600, H = im.height || 1200, k = Math.min(f.type.includes('svg') ? 2400 / Math.max(W, H) : 1, 4096 / Math.max(W, H)), c = document.createElement('canvas'); c.width = Math.max(1, W * k); c.height = Math.max(1, H * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c); }; im.onerror = no; im.src = u; });
// Moves a video to a moment and waits until that picture is there. Recordings made in a browser only learn their length this way.
const seek = (v, t) => new Promise(r => { const done = () => { clearTimeout(late); v.removeEventListener('seeked', done); r(); }, late = setTimeout(done, 5000); v.addEventListener('seeked', done); v.currentTime = t; });
// Send the videos' current pictures to the screens. A paused video doesn't announce a new picture by itself.
function fresh() { const all = t => { if (t?.isVideoTexture) t.needsUpdate = true; }; st.root.traverse(o => { if (!o.isMesh) return; for (const m of [o.material].flat()) { all(m.map); all(m.emissiveMap); m.userData.prints?.forEach(all); } }); dirty(); }
// The player under the scene. parked is the moment you paused at. A film always plays the videos from their start, as the export does, then goes back to it.
let parked = null, scrubbing = false;
const longest = () => videos().reduce((a, v) => !a || v.duration > a.duration ? v : a, null);
const cue = t => videos().forEach(v => v.currentTime = t % (v.duration || 1));
function roll() { if (busy || playing || scrubbing) return; videos().forEach(v => { if (parked !== null) v.pause(); else if (v.paused) v.play().catch(() => {}); }); }
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function player() {
  const v = longest(); if ($('clip').hidden !== !v) $('clip').hidden = !v; if (!v) return; const e = $('clipAt'), on = parked === null || !!playing;
  if (!scrubbing) e.value = v.currentTime / v.duration; e.style.setProperty('--p', e.value * 100 + '%'); const now = clock(e.value * v.duration); if ($('clipTime').textContent !== now) { $('clipTime').textContent = now; e.setAttribute('aria-valuetext', `${now} of ${clock(v.duration)}`); }
  if ($('clipPlay').dataset.on !== String(on)) { $('clipPlay').dataset.on = on; $('clipPlay').setAttribute('aria-label', on ? 'Pause your video' : 'Play your video'); $('clipIcon').setAttribute('d', on ? 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z' : 'M8 5v14l11-7z'); }
}
// iPhones only load a video's pictures once it is told to play, so that comes first.
const loadVideo = f => new Promise((ok, no) => { const v = document.createElement('video'), late = setTimeout(no, 20000); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto' }); v.addEventListener('seeked', fresh); v.onloadeddata = async () => { clearTimeout(late); v.onloadeddata = null; if (!isFinite(v.duration)) { await seek(v, 1e7); await seek(v, 0); } ok(v); }; v.onerror = () => { clearTimeout(late); no(); }; v.src = URL.createObjectURL(f); v.play().catch(() => {}); });
// Screens and panels have no see-through parts, so a cut-out logo gets white behind it instead of black.
const onWhite = s => { if (s instanceof HTMLCanvasElement) { const g = s.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, s.width, s.height); } return s; };
// Every added file keeps a copy of its original, which is what a draft saves. Copying matters: once a file on
// disk is exported again, the browser can no longer read the one that was added. Very large ones aren't copied.
const origin = new WeakMap(), copy = async f => f.size < 3e8 ? new Blob([await f.arrayBuffer()], { type: f.type }) : f;
const keep = async (f, made) => { origin.set(made, await copy(f).catch(() => f)); return made; };
// Puts an image or video on one part of a 3D model.
function dress(mesh, media) {
  const x = texture(media); x.flipY = false; const now = new THREE.MeshPhysicalMaterial({ map: x, roughness: .45, side: THREE.DoubleSide }); skin = [...skin, { mesh, was: mesh.material, had: !!mesh.userData.art, now }]; mesh.material = now; mesh.userData.art = true;
}
async function addFiles(files) {
  const media = []; let kind = S.kind, newModel, newLogo;
  for (const f of files) {
    const n = f.name.toLowerCase(), svg = n.endsWith('.svg') || f.type === 'image/svg+xml';
    try {
      if (n.endsWith('.glb')) { const buf = await f.arrayBuffer(), next = (await new GLTFLoader().parseAsync(buf, '')).scene; newModel = await keep(f, next); kind = 'model'; }
      else if (svg && S.kind === 'logo') newLogo = await keep(f, parseLogo(await f.text()));
      else media.push(await keep(f, f.type.startsWith('video/') || n.endsWith('.mov') ? await loadVideo(f) : await loadImage(f)));
    } catch { say(n.endsWith('.glb') ? "Couldn't open that model. Export it as a GLB without Draco compression." : svg ? "Couldn't find filled shapes in that SVG. Convert text and strokes to outlines first." : `Couldn't open ${f.name}. Try a JPG, PNG or MP4.`); }
  }
  if (!media.length && !newModel && !newLogo) return;
  stop(); if (media.length) { $('toast').hidden = true; parked = null; } remember();
  if (newModel) { model?.traverse(o => o.userData.art && o.material.map.image.pause?.()); model = newModel; surface = null; skin = []; }
  if (newLogo) { logoArt = newLogo; ownLogo = true; }
  if (media.length && S.kind === 'model' && kind === 'model' && surface) {
    if (surface.userData.art) surface.material.map.image.pause?.(); dress(surface, onWhite(media[0]));
  } else if (media.length && isGarment(kind)) {
    // Two files at once fill the front and the back.
    const sides = media.length > 1 ? ['front', 'back'] : [S.side]; sides.forEach((s, i) => { prints[s]?.pause?.(); prints[s] = media[i]; }); ownPrints = true;
  } else if (media.length) {
    art.forEach(a => a.pause?.()); art = media.slice(0, 3).map(onWhite); if (kind === 'logo' || kind === 'model') kind = 'panel'; if (art.length > 1) S.count = art.length;
  }
  if (kind !== S.kind) { S.kind = kind; if (kind === 'model') { S.count = 1; say('Tap any part of your model, then add an image to it.'); } }
  sync(); rebuild(); goTo(S.view); refocus();
  const v = longest(); if (v && media.includes(v) && v.duration > S.secs + .5) say(`Your video is ${Math.round(v.duration)} seconds and the film is ${S.secs}. To show more of it, open Motion and tap Match video.`);
}

/* ---------- camera ---------- */
const baseR = () => size * .5 * 1.4 * S.mm / 12;
// Scale an offset to the object's own height, then turn it from an upright object's face into one on the same object leaning or lying down.
const laid = q => { const [x, y, z] = q.map(n => n * rise), a = tilt(); return [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; };
const presetView = k => { const [, th, up, z, q = [0, 0, 0]] = ANGLES[k], p = laid(q), ph = poseOf() === 'flat' ? FLAT[k] : up; return { th: th * D, ph: ph * D, z, t: p, f: [p[0], p[1], p[2] + .03] }; };
function viewOf(v) {
  const g = new THREE.Vector3(...v.t).multiplyScalar(size), pos = new THREE.Vector3().setFromSphericalCoords(baseR() * v.z, clamp(v.ph, .02, 178 * D), v.th).add(g);
  return { pos, target: g, focus: new THREE.Vector3(...v.f).multiplyScalar(size), mm: S.mm, blur: S.blur / 100 };
}
function liveView() {
  const s = new THREE.Spherical().setFromVector3(ctl.object.position.clone().sub(ctl.target)), near = S.view.th; let th = s.theta;
  while (th - near > Math.PI) th -= 2 * Math.PI; while (near - th > Math.PI) th += 2 * Math.PI;
  return { th, ph: s.phi, z: s.radius / baseR(), t: ctl.target.toArray().map(v => v / size), f: focus.toArray().map(v => v / size) };
}
function goTo(v) { const p = viewOf(v); ctl.object.position.copy(p.pos); ctl.target.copy(p.target); focus.copy(p.focus); lock = true; ctl.update(); lock = false; S.view = v; dirty(); }
function frames() {
  if (S.move === 'own') return S.shots.length ? S.shots : [S.view]; const v = S.view;
  // The lowest the camera can go and still be above the surface. The whole move eases from there.
  // If you chose to look from below, the move stays free.
  const under = viewOf(v).pos.y < st.floor.position.y + .08, low = (ph, z, y) => standOf() === 'float' || under ? ph : Math.min(ph, Math.max(v.ph, Math.acos(clamp((st.floor.position.y + .08 - y * size) / (baseR() * z), -1, 1))));
  // Focus that was tapped stays on that spot. Otherwise it travels with the camera.
  return MOVES[S.move][2].map(([a, b, k, q = [0, 0, 0]]) => [a, b, k, laid(q)]).map(([a, b, k, o]) => ({ th: v.th + a * D, ph: low(clamp(v.ph + b * D, Math.min(.3, v.ph), Math.max(1.7, v.ph)), v.z * k, v.t[1] + o[1]), z: v.z * k, t: v.t.map((x, i) => x + o[i]), f: v.f.map((x, i) => x + (S.pin === null ? o[i] : 0)) }));
}
const cr = (a, b, c, d, u) => .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
function filmView(F, u) {
  const n = F.length; if (n === 1) return F[0];
  u = clamp(u, 0, 1); const e = u * u * u * (u * (6 * u - 15) + 10), x = e * (n - 1), i = Math.min(n - 2, Math.floor(x)), k = x - i;
  // Extend past both ends so a two-view move stays a straight, even glide.
  const get = (p, j) => { const v = m => j === undefined ? F[m][p] : F[m][p][j], b = v(i), c = v(i + 1); return cr(i ? v(i - 1) : 2 * b - c, b, c, i + 2 < n ? v(i + 2) : 2 * c - b, k); };
  return { th: get('th'), ph: get('ph'), z: Math.max(.2, get('z')), t: [0, 1, 2].map(j => get('t', j)), f: [0, 1, 2].map(j => get('f', j)) };
}
// film: whether this is a moment in a film, or the still picture. A film ends exactly on the still picture.
// The gentle floating comes to rest with the camera, except in moves that are made to loop.
const REST = .2, flow = u => S.move === 'spin' || S.move === 'float' ? u : 1 - (1 - u) ** 1.6;
const UP = new THREE.Vector3(0, 1, 0);
function pose(u = 0, film = false) {
  const lean = tilt(), free = standOf() === 'float';
  st.root.children.forEach(g => {
    const { rest, turn, i } = g.userData, a = (REST + (film ? flow(u) : 0) + i * .18) * 2 * Math.PI; g.position.copy(rest); g.rotation.set(lean, turn, 0, 'YXZ');
    if (free) { g.position.y += Math.sin(a) * .035; g.rotation.x += Math.sin(a + 1) * .02; g.rotation.z = Math.cos(a) * .014; }
    // Several objects turn together, like on a turntable, so they never cross.
    if (S.move === 'spin' && film) { const q = u * 2 * Math.PI; g.rotation.y += q; if (S.count > 1) g.position.applyAxisAngle(UP, q); }
  });
  st.stands.follow(); st.back.drift(film ? flow(u) : 0, Math.min(1, S.secs / 6));
}
const live = () => ({ pos: ctl.object.position, target: ctl.target, focus, mm: S.mm, blur: S.blur / 100 });
function cast(x, y) { st.root.updateMatrixWorld(true); const r = new THREE.Raycaster(); st.aim(live(), frame); r.setFromCamera(new THREE.Vector2(x, y), st.cam); return r.intersectObjects(st.root.children, true)[0]; }
const which = o => { while (o.parent !== st.root) o = o.parent; return o.userData.i; };
// Focus follows whatever sits in the middle of the frame, or the object closest to the camera, until a spot is tapped.
function refocus() {
  if (S.pin !== null) return; const h = cast(frame.x, frame.y);
  // With two side by side, the middle of the frame can graze the far one, so its centre has to be there too.
  const mid = h && (S.count === 1 || Math.abs(st.root.children[which(h.object)].position.clone().project(st.cam).x - frame.x) * st.cam.aspect < .12 * frame.hf);
  if (mid) focus.copy(h.point); else { const near = [...st.root.children].sort((a, b) => a.position.distanceTo(ctl.object.position) - b.position.distanceTo(ctl.object.position))[0]; if (near) focus.copy(near.position); }
  S.view = { ...S.view, f: focus.toArray().map(v => v / size) }; dirty();
}
function look(k) { S.preset = k; S.pin = null; goTo(presetView(k)); refocus(); }

/* ---------- drawing ---------- */
function dirty() { st.n = 0; }
// The canvas fills the window. The exported frame sits in the clear space between the header and the dock.
// On a phone held sideways the dock stands on the right, so the clear space is to its left.
const sideways = matchMedia('(max-height:500px) and (min-width:560px)');
function fit() {
  const box = $('dock').getBoundingClientRect(), side = sideways.matches, W = innerWidth, H = canvas.clientHeight || innerHeight, clear = side ? box.left : W, dock = side ? 0 : H - box.top, css = document.documentElement.style; css.setProperty('--dock', dock + 'px'); css.setProperty('--middle', clear / 2 + 'px');
  const top = side ? 58 : 64, room = Math.max(90, H - dock - 70 - top), a = FORMATS[S.format][1], w = Math.min(clear - 32, room * a), h = w / a, cy = top + room / 2; frame = { hf: h / H, x: clear / W - 1, y: 1 - 2 * cy / H };
  Object.assign($('guide').style, { left: (clear - w) / 2 + 'px', top: cy - h / 2 + 'px', width: w + 'px', height: h + 'px' }); frame.a = a;
  if (busy) return; let k = Math.min(devicePixelRatio || 1, 2); k = Math.min(k, Math.sqrt((matchMedia('(pointer:coarse)').matches ? 1.3e6 : 1.9e6) / (W * H))); st.size(W * k, H * k);
}
let last = performance.now();
function tick(now) {
  if (!hold) requestAnimationFrame(tick); if (!busy) player();
  const dt = clamp((now - last) / 1000, 0, .1); last = now; if (busy) return;
  if (playing) {
    t += dt; age += dt; if (t >= S.secs) { if (loops-- > 0) { t = 0; cue(0); } else { finish(); return; } }
    // How many renders fit in a frame is settled early on. Changing it later shows as a flicker once the camera slows down.
    const fit = clamp(Math.floor(13 / cost), 1, 10); if (!pace || age < .6) pace = fit; else if (fit < pace / 2) pace = fit;
    const n = pace, t0 = performance.now(), u = t / S.secs; pose(u, true); st.aim(viewOf(filmView(playing, u)), frame);
    for (let i = 0; i < n; i++) st.sample(i); st.present(); peek(); marks(); meter(t0, n, dt); $('play').style.setProperty('--t', u * 100 + '%');
  } else {
    marks(); if (videos().some(v => !v.paused)) { dirty(); settle = 0; }
    if (st.n < 96) { pose(); st.aim(live(), frame); const t0 = performance.now(), n = st.n ? 2 : clamp(Math.floor(10 / cost), 1, 6); for (let i = 0; i < n; i++) st.sample(st.n);
      // After a film the last frame stays up until the still picture is as smooth.
      if (st.n >= settle) { settle = 0; st.present(); peek(); } if (st.n < 90) meter(t0, n, dt); }
  }
}
// Rough cost of one render in ms, from how long whole frames take. Keeps slow machines responsive.
function meter(t0, n, dt) { const cpu = (performance.now() - t0) / n, wall = dt * 1000 > 24 ? dt * 1000 / n : 0; cost += (clamp(Math.max(cpu, wall), 1, 60) - cost) * .12; }
function icon(on) { $('playIcon').setAttribute('d', on ? 'M7 7h10v10H7z' : 'M8 5v14l11-7z'); $('play').setAttribute('aria-label', on ? 'Stop film' : 'Play film'); }
let pace = 0, age = 0, settle = 0;
function play(n = 0) { cue(0); videos().forEach(v => v.play().catch(() => {})); playing = frames(); t = age = pace = settle = 0; loops = n; icon(true); }
function finish() { stop(); settle = 24; }
function stop() { settle = 0; if (!playing) return; playing = false; if (parked !== null) { roll(); cue(parked); } dirty(); $('play').style.setProperty('--t', '0%'); icon(false); }

/* ---------- state ---------- */
const pack = () => JSON.stringify({ ...S, shots: S.shots.map(({ img, ...v }) => v) });
// Undo keeps the settings together with the files that were on show.
const snap = () => ({ p: pack(), art, front: prints.front, back: prints.back, ownPrints, logoArt, ownLogo, model, skin, draft });
const same = (a, b) => !!a && Object.keys(b).every(k => a[k] === b[k]);
function remember(s = snap()) { if (!same(past.at(-1), s)) past.push(s); if (past.length > 60) past.shift(); $('undo').disabled = false; }
function restore(s) {
  const were = videos(); [...skin].reverse().forEach(({ mesh, was, had }) => { mesh.material = was; mesh.userData.art = had; }); s.skin.forEach(({ mesh, now }) => { mesh.material = now; mesh.userData.art = true; });
  Object.assign(S, JSON.parse(s.p)); if (model !== s.model) surface = null; ({ art, ownPrints, logoArt, ownLogo, model, skin, draft } = s); Object.assign(prints, { front: s.front, back: s.back }); const now = videos();
  were.forEach(v => now.includes(v) || v.pause()); if (S.kind === 'model' && !model) S.kind = 'iphone'; if (!isGarment(S.kind) && tab === 'print') show('device'); sync(); rebuild(); fit(); goTo(S.view); shots();
}
const press = (box, v) => { for (const b of box.children) if (b.dataset.v !== undefined) b.setAttribute('aria-pressed', b.dataset.v === String(v)); };
function sync() {
  const root = document.documentElement, c = tone(1), lum = .2126 * c.r + .7152 * c.g + .0722 * c.b, glow = isGradient(S.back);
  root.style.setProperty('--stage', Studio.edge(tone())); root.style.setProperty('--on', lum > .2 ? '#1d1d1f' : '#fff');
  st.soft = S.soft; st.backdrop(S.back, S.mix, tone(-.7)); st.mood(S.mood, S.angle, glow ? [tone(.5, -.8), tone(-.8, .5)] : null); st.show.uniforms.grain.value = 0;
  press($('things'), S.kind); press($('count'), S.count); press($('backdrop'), S.back); press($('grads'), S.back); $('mix').hidden = S.back !== 'g:own'; $('grads').querySelector('[data-v="g:own"] i').style.background = swatch('g:own', S.mix); [...$('mix').querySelectorAll('input')].forEach((i, k) => { i.value = S.mix[k]; i.previousElementSibling.style.background = S.mix[k]; });
  press($('stands'), standOf()); press($('poses'), S.pose); $('poses').hidden = !!oneWay(); press($('soft'), S.soft); $('blurRow').hidden = S.soft === 'off'; $('blurNote').hidden = S.soft !== 'off'; press($('mood'), S.mood); press($('angles'), S.preset); press($('move'), S.move); document.querySelectorAll('[data-set=format]').forEach(b => press(b, S.format));
  const fs = FINISHES[S.kind], cur = finishOf(S.kind); $('finish').replaceChildren(...Object.entries(fs).map(([k, f]) => dot(k, f.name, f.dot, () => { if (k !== finishOf(S.kind)) change(() => S.fin = { ...S.fin, [S.kind]: k }, rebuild); }))); if (isGarment(S.kind)) $('finish').append(anyColour(cur[0] === '#' ? cur : '#7a5cff', cur[0] === '#', c => { S.fin = { ...S.fin, [S.kind]: c }; $('finishName').textContent = 'Your colour'; rebuild(); }, sync)); press($('finish'), cur); $('finishName').textContent = fs[cur]?.name || 'Your colour'; syncPrint();
  roll(); const clip = longest(), fits = clip && matchLength(clip); $('match').hidden = !clip || S.secs === fits; $('secs').max = Math.max(15, S.secs, fits || 0);
  $('count').hidden = S.kind === 'model';
  for (const id of ['angle', 'mm', 'blur', 'secs', 'turn']) { const e = $(id), v = id === 'turn' ? S.at[chosen]?.[3] || 0 : S[id]; e.value = v; e.style.setProperty('--p', (v - e.min) / (e.max - e.min) * 100 + '%'); } $('home').disabled = !S.at.some(a => a?.some(v => v)); $('secs').nextElementSibling.textContent = S.secs + ' s'; $('mm').setAttribute('aria-valuetext', S.mm + ' millimetres');
  const own = S.move === 'own'; $('own').hidden = !own; $('moveNote').hidden = own; $('moveNote').textContent = MOVES[S.move][1];
  const has = S.kind === 'logo' ? ownLogo : S.kind === 'model' ? !!model : isGarment(S.kind) ? !!prints[S.side] : art.length > 0; $('pick').dataset.has = has;
  $('pick').textContent = S.kind === 'logo' ? (has ? 'Change logo' : 'Add your logo') : S.kind === 'model' ? (surface ? 'Add an image to this part' : 'Change model') : isGarment(S.kind) ? `${has ? 'Change' : 'Add'} ${S.side} design` : !has ? 'Add image or video' : art.some(a => a.videoWidth) ? 'Change video' : 'Change image or video';
  dirty();
}
// How long the film is when it shows the whole video, within reason.
const matchLength = v => clamp(Math.floor(v.duration * 10) / 10, 2, 60);
function change(edit, after) { stop(); $('toast').hidden = true; const f = document.activeElement?.dataset?.v; remember(); edit(); sync(); after?.(); if (f && !document.activeElement?.dataset?.v) $('finish').querySelector(`[data-v="${f}"]`)?.focus({ preventScroll: true }); }

/* ---------- controls ---------- */
function button(v, name, on) { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = v; b.textContent = name; b.onclick = on; return b; }
function dot(v, name, fill, on) { const b = button(v, '', on), i = document.createElement('i'); i.style.background = fill; b.append(i); b.setAttribute('aria-label', name); b.title = name; return b; }
function anyColour(value, on, input, done) { const l = document.createElement('label'), i = document.createElement('input'), d = document.createElement('i'); d.style.background = on ? value : 'conic-gradient(#ff5a4a,#ffd31f,#3dbb6c,#28a7ff,#7a5cff,#ff5a4a)'; if (on) l.dataset.on = ''; i.type = 'color'; i.value = value; i.setAttribute('aria-label', 'Any colour'); i.onclick = () => remember(); i.oninput = () => input(i.value); i.onchange = done; l.append(d, i); return l; }
const options = (box, map, on) => box.append(...Object.entries(map).map(([v, name]) => button(v, name, () => on(v))));
const names = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.name || v[0]]));
for (const [k, name] of Object.entries(KINDS)) {
  const b = button(k, name, async () => { if (isGarment(k)) { try { b.setAttribute('aria-busy', 'true'); await readyGarment(k); } catch { say("Couldn't load that one. Check your connection and try again."); return; } finally { b.removeAttribute('aria-busy'); } } if (k === 'model' && (!model || S.kind === 'model')) { openPicker(GLB); return; } if (k !== S.kind) { change(() => S.kind = k, () => { if (k === 'model') S.count = 1; S.pin = null; rebuild(); S.preset ? look(S.preset) : (goTo(S.view), refocus()); }); b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: calm ? 'auto' : 'smooth' }); } });
  if (k === 'model') b.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.500 8.500 4.800v9.400L12 21.500l-8.500-4.800V7.300zM3.500 7.300 12 12l8.500-4.700M12 12v9.500"/></svg>');
  else { const im = new Image(); im.src = `img/${k}.png`; im.alt = ''; b.prepend(im); } $('things').append(b);
}
options($('count'), { 1: '1', 2: '2', 3: '3' }, v => change(() => { S.count = +v; S.pin = null; }, () => { rebuild(); goTo(S.view); refocus(); }));
options($('mood'), names(MOODS), v => change(() => S.mood = v));
options($('angles'), names(ANGLES), v => change(() => look(v)));
document.querySelectorAll('[data-set=format]').forEach(b => options(b, names(FORMATS), v => change(() => S.format = v, () => { rebuild(); fit(); goTo(S.view); shots(); rehearse(); })));
options($('move'), names(MOVES), v => { change(() => S.move = v, shots); if (v !== 'own' || S.shots.length > 1) play(); });
const matched = () => finishOf(S.kind) === 'match' && rebuild();
const setBack = v => change(() => S.back = v, matched);
// A colour well: a swatch with the system colour picker behind it.
function well(name, fill, value, set) {
  const l = document.createElement('label'), i = document.createElement('input'), d = document.createElement('i'); d.style.background = fill; i.type = 'color'; i.value = value; i.setAttribute('aria-label', name); l.title = name;
  i.onclick = () => remember(); i.oninput = () => { stop(); set(i.value); sync(); }; i.onchange = matched; l.append(d, i); return l;
}
for (const [c, name] of Object.entries(SOLIDS)) $('backdrop').append(dot(c, name, c, () => setBack(c)));
$('backdrop').append(well('Any colour', 'conic-gradient(#ff5a4a,#ffd31f,#3dbb6c,#28a7ff,#7a5cff,#ff5a4a)', '#a9d3f2', v => S.back = v));
for (const [k, [name]] of Object.entries(GRADIENTS)) $('grads').append(dot('g:' + k, name, swatch('g:' + k), () => setBack('g:' + k)));
$('grads').append(dot('g:own', 'Mix your own', swatch('g:own', S.mix), () => { setBack('g:own'); $('mix').scrollIntoView({ block: 'nearest', inline: 'end', behavior: calm ? 'auto' : 'smooth' }); }), $('mix'));
['First', 'Second', 'Third'].forEach((n, k) => $('mix').append(well(n + ' colour', S.mix[k], S.mix[k], v => S.mix = S.mix.map((c, i) => i === k ? v : c))));
// The Scene tab holds three small panes.
options($('sceneParts'), { back: 'Background', light: 'Light', focus: 'Focus blur' }, v => { part3 = v; showPart(); });
function showPart() { press($('sceneParts'), part3); for (const k of ['back', 'light', 'focus']) $('scene-' + k).hidden = k !== part3; }
options($('soft'), FOCUS, v => { if (v === S.soft) return; change(() => { S.soft = v; if (v !== 'off' && S.blur < 30) S.blur = 50; }); if (v !== 'off' && !hinted) { hinted = true; say('Tap a device to choose what stays sharp.'); } });

/* ---------- placing ---------- */
const ART = { float: '<path d="M8.500 3.500h7v11h-7z"/><path d="M8 20.500h8" stroke-dasharray="1.500 2"/>', floor: '<path d="M8.500 6.500h7v11h-7zM3 17.500h18"/>', gloss: '<path d="M8.500 3h7v9.500h-7zM3 12.500h18"/><path d="M8.500 15.500v5.500m7-5.500v5.500" stroke-dasharray="1.800 1.800"/>', block: '<path d="M9.500 3h5v9h-5zM5 12h14v8.500H5z"/>', round: '<path d="M9.500 2.500h5v9h-5z"/><ellipse cx="12" cy="13" rx="8" ry="2.500"/><path d="M4 13v5.500c0 1.400 3.600 2.500 8 2.500s8-1.100 8-2.500V13"/>' };
for (const [k, name] of Object.entries(STANDS)) { const b = button(k, name, () => change(() => { S.stand = k; S.pin = null; }, () => { rebuild(); goTo(S.view); refocus(); })); b.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${ART[k]}</svg>`); $('stands').append(b); }
// Lying down or getting up changes which angles make sense, so the camera moves to the matching one.
options($('poses'), names(POSES), v => { const was = poseOf() === 'flat'; change(() => { S.pose = v; S.pin = null; }, () => { rebuild(); if (was !== (v === 'flat')) look(S.preset || 'left'); else { goTo(S.view); refocus(); } }); });
function shift(i, d) {
  const old = S.at[i] || [0, 0, 0, 0], lim = size * 1.6, next = old.map((v, k) => k < 3 ? clamp(v + d[k], -lim, lim) : v), at = [0, 1, 2].map(k => S.at[k] || [0, 0, 0, 0]); at[i] = next; S.at = at;
  if (S.pin === i) { focus.add(new THREE.Vector3(...[0, 1, 2].map(k => next[k] - old[k]))); S.view = { ...S.view, f: focus.toArray().map(v => v / size) }; } place(); $('home').disabled = false;
}
function choose(i) { chosen = i; sync(); }
// A pointer's travel in pixels as a move in the scene: along the surface, or freely when floating.
function travel(g, dx, dy) {
  const c = ctl.object.position, dist = c.distanceTo(g.position), k = dist * 24 / S.mm / (innerHeight * frame.hf), away = new THREE.Vector3().subVectors(g.position, c), steep = Math.abs(away.y) / away.length(); away.setY(0).normalize();
  const m = new THREE.Vector3(-away.z, 0, away.x).multiplyScalar(dx * k); if (standOf() === 'float') m.y -= dy * k; else m.addScaledVector(away, -dy * k / Math.max(steep, .4)); return m.toArray();
}
const pins = [0, 1, 2].map(i => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.hidden = true; b.setAttribute('aria-label', `Move object ${i + 1}. Drag, or use the arrow keys.`); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg>';
  b.onfocus = () => { if (chosen !== i) choose(i); };
  b.onkeydown = e => { const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key]; if (!d) return; e.preventDefault(); if (!e.repeat) remember(); shift(i, travel(st.root.children[i], ...d)); };
  $('pins').append(b); return b; });
let grab = null;
addEventListener('pointerdown', e => {
  if (busy || tab !== 'place') return; if (grab) { if (e.target === canvas) e.stopPropagation(); return; } let i = pins.findIndex(b => b.contains(e.target));
  if (i < 0) { if (e.target !== canvas || playing) return; const h = cast(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / canvas.clientHeight * 2); if (!h) return; i = which(h.object); }
  e.stopPropagation(); e.preventDefault(); grab = { i, id: e.pointerId, x: e.clientX, y: e.clientY, before: snap() }; choose(i);
}, true);
addEventListener('pointermove', e => { if (!grab || e.pointerId !== grab.id) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; if (!grab.moved && Math.hypot(dx, dy) < 4) return; if (!grab.moved) { grab.moved = true; remember(grab.before); } grab.x = e.clientX; grab.y = e.clientY; shift(grab.i, travel(st.root.children[grab.i], dx, dy)); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (!grab || e.pointerId !== grab.id) return; if (grab.moved) refocus(); grab = null; sync(); });
$('turn').oninput = e => { stop(); shift(chosen, [0, 0, 0]); S.at[chosen][3] = +e.target.value; place(); sync(); }; $('turn').onchange = refocus;
$('match').onclick = () => { const v = longest(); if (v) change(() => S.secs = matchLength(v)); };
$('clipPlay').onclick = () => { const v = longest(); if (!v) return; if (playing) { parked = v.currentTime; stop(); } else parked = parked === null ? v.currentTime : null; roll(); };
$('clipAt').oninput = e => { const v = longest(); if (!v) return; stop(); scrubbing = true; videos().forEach(q => q.pause()); cue(Math.min(e.target.value * v.duration, v.duration - .05)); };
$('clipAt').onchange = () => { scrubbing = false; if (parked !== null) parked = longest()?.currentTime ?? 0; roll(); };
$('home').onclick = () => change(() => { S.at = []; S.pin = null; }, () => { place(); refocus(); });
// Keep the move handles, and the ring that shows where focus is, on their objects.
const spot = new THREE.Vector3(); let ringUntil = 0;
function marks() {
  const place = tab === 'place' && !playing; if (!place && !ringUntil && pins[0].hidden) return; const H = canvas.clientHeight; st.aim(live(), frame);
  pins.forEach((b, i) => { const g = st.root.children[i]; b.hidden = !place || !g; if (b.hidden) return; const { low, deep } = st.stands.items[i].userData; spot.subVectors(ctl.object.position, g.position).setY(0).setLength(deep / 2).add(g.position); spot.y += low; spot.project(st.cam); spot.y -= 56 / H; b.style.transform = `translate(${clamp((spot.x + 1) / 2 * innerWidth, 26, innerWidth - 26)}px,${clamp((1 - spot.y) / 2 * H, 90, H - (sideways.matches ? 86 : 60))}px)`; b.setAttribute('aria-pressed', i === chosen); });
  if (ringUntil) { spot.copy(focus).project(st.cam); $('ring').style.transform = `translate(${(spot.x + 1) / 2 * innerWidth}px,${(1 - spot.y) / 2 * H}px)`; if (performance.now() > ringUntil || playing) { ringUntil = 0; $('ring').hidden = true; } }
}
function focusOn(h) { stop(); remember(); focus.copy(h.point); S.pin = which(h.object); S.view = liveView(); $('ring').hidden = true; $('ring').hidden = false; ringUntil = performance.now() + 1600; if (S.soft === 'off') S.soft = 'depth'; sync(); }
for (const id of ['angle', 'mm', 'blur', 'secs', 'turn']) { $(id).addEventListener('pointerdown', () => remember()); $(id).addEventListener('keydown', () => remember()); if (id !== 'turn') $(id).oninput = e => { stop(); S[id] = +e.target.value; sync(); if (id === 'mm') goTo(S.view); }; }
const TABS = { device: 'Object', print: 'Print', place: 'Place', scene: 'Scene', camera: 'Camera', motion: 'Motion' };
// The Print tab is only there for clothing. Sizes are real: metres on the garment's own pattern.
function syncPrint() {
  const on = isGarment(S.kind), p = S.print[S.side]; $('tabs').querySelector('[data-v=print]').hidden = !on; if (!on) { if (tab === 'print') show('device'); return; }
  press($('side'), S.side); press($('spot'), Object.keys(SPOTS).find(k => ['x', 'y', 'w'].every(q => SPOTS[k][1][q] === p[q])) || ''); $('unprint').hidden = !prints[S.side];
  // A tall design runs out of cloth before it reaches the chosen width, so show the width it really prints at.
  const own = printOf(S.side), most = own ? widest(S.kind, S.side, ratio(own)) : Infinity, w = Math.min(p.w, most); $('printW').max = Math.max(5, Math.min(44, Math.ceil(most * 100)));
  for (const [id, v, text] of [['printW', w * 100, `${Math.round(w * 100)} cm`], ['printY', p.y * 100, `${Math.round(p.y * 100)} cm`]]) { const e = $(id); e.value = v; e.style.setProperty('--p', (v - e.min) / (e.max - e.min) * 100 + '%'); e.nextElementSibling.textContent = text; }
}
const setPrint = p => { S.print = { ...S.print, [S.side]: { ...S.print[S.side], ...p } }; };
options($('side'), { front: 'Front', back: 'Back' }, v => { if (v !== S.side) change(() => { S.side = v; look(v); }); });
options($('spot'), names(SPOTS), v => change(() => setPrint(SPOTS[v][1]), rebuild));
for (const [id, q] of [['printW', 'w'], ['printY', 'y']]) { $(id).addEventListener('pointerdown', () => remember()); $(id).addEventListener('keydown', () => remember()); $(id).oninput = e => { stop(); setPrint({ [q]: +e.target.value / 100 }); sync(); movePrints(st.root, S.kind, S.print); }; }
$('unprint').onclick = () => { remember(); prints[S.side]?.pause?.(); prints[S.side] = null; stop(); sync(); rebuild(); };
function show(k) { tab = k; for (const b of $('tabs').children) { const on = b.dataset.v === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; } for (const p of Object.keys(TABS)) $('pane-' + p).hidden = p !== k; if (k === 'motion') shots(); if (k === 'scene') showPart(); dirty(); }
options($('tabs'), TABS, show); for (const b of $('tabs').children) { b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'pane-' + b.dataset.v); }
$('tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const l = [...$('tabs').children].filter(b => !b.hidden), n = l[(l.findIndex(b => b.dataset.v === tab) + d + l.length) % l.length]; show(n.dataset.v); n.focus(); };
// Views saved for a hand-made camera move.
function shots() {
  if (S.move !== 'own') return; const a = FORMATS[S.format][1], w = Math.round(104 * a), W = st.w, H = st.h; if (!busy && S.shots.length) { st.size(w * 2, 208); pose(); for (const v of S.shots) { st.aim(viewOf(v)); for (let i = 0; i < 6; i++) st.sample(i); st.present(); const c = v.img = document.createElement('canvas'); c.width = w; c.height = 104; c.getContext('2d').drawImage(canvas, 0, 0, w, 104); } st.size(W, H); st.aim(live(), frame); for (let i = 0; i < 12; i++) st.sample(i); st.present(); }
  $('shots').replaceChildren(...S.shots.map((v, i) => { const d = document.createElement('div'), b = document.createElement('button'), x = document.createElement('button'), m = document.createElement('b'); d.className = 'shot'; b.type = x.type = 'button'; b.setAttribute('aria-label', `Go to view ${i + 1}`); if (v.img) b.append(v.img); b.onclick = () => { stop(); goTo(v); }; m.textContent = '×'; x.className = 'del'; x.append(m); x.setAttribute('aria-label', `Remove view ${i + 1}`); x.onclick = () => { change(() => S.shots = S.shots.filter(q => q !== v), shots); }; d.append(b, x); return d; }));
  $('shots').hidden = !S.shots.length; $('addShot').disabled = S.shots.length > 7; $('addShot').textContent = S.shots.length ? 'Add this view' : 'Start with this view';
}
$('addShot').onclick = () => { change(() => S.shots = [...S.shots, { ...S.view }], shots); if (S.shots.length === 1) say('Now drag to another angle and add it too.'); };

/* ---------- input ---------- */
const file = $('file'), all = file.accept; 
// iPhones and iPads don't know what a GLB is and grey it out, so there the 3D model picker shows every file.
const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), GLB = apple ? '' : '.glb,model/gltf-binary';
function openPicker(only) { file.accept = only ?? (S.kind === 'logo' ? '.svg,image/svg+xml' : S.kind === 'model' && !surface ? GLB : all); file.click(); }
$('pick').onclick = () => openPicker(); file.onchange = () => { const f = [...file.files]; file.value = ''; if (f.length) addFiles(f); };
let depth = 0; addEventListener('dragenter', e => { e.preventDefault(); depth++; $('drop').hidden = false; }); addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; $('drop').hidden = true; } }); addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); depth = 0; $('drop').hidden = true; if (!busy) addFiles([...e.dataTransfer.files]); });
addEventListener('paste', e => { if (!busy && e.clipboardData?.files.length) addFiles([...e.clipboardData.files]); });
let before = null, down = [0, 0], halted = null;
// Dragging during a film carries on from that moment. A tap just stops it and goes back to the chosen view.
ctl.addEventListener('start', () => { halted = null; if (playing) { const v = filmView(playing, t / S.secs), keep = S.view; stop(); goTo(v); S.view = halted = keep; } before = snap(); });
ctl.addEventListener('change', () => { if (lock) return; if (before) remember(before); before = null; S.preset = ''; press($('angles'), ''); S.view = liveView(); dirty(); });
ctl.addEventListener('end', () => { if (halted && before) goTo(halted); refocus(); });
canvas.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
canvas.addEventListener('click', e => {
  if (halted) { halted = null; return; }
  if (playing || tab === 'place' || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const h = cast(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / canvas.clientHeight * 2); if (!h) return;
  if (tab === 'scene' && part3 === 'focus') { focusOn(h); return; }
  if (S.kind === 'model') { const list = [], src = []; st.root.traverse(o => o.isMesh && list.push(o)); model.traverse(o => o.isMesh && src.push(o)); surface = src[list.indexOf(h.object) % src.length]; sync(); say('Part selected. Now add your image.'); }
  else if (h.object.userData.screen) openPicker();
});
$('play').onclick = () => playing ? stop() : play();
// Steps that changed nothing, such as tapping the option already chosen, are skipped.
$('undo').onclick = () => { const now = snap(); let s = past.pop(); while (same(s, now)) s = past.pop(); if (s) { stop(); restore(s); } $('undo').disabled = !past.length; };
addEventListener('keydown', e => { if (document.querySelector('dialog[open]')) return; if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); $('undo').click(); } else if (e.code === 'Space' && !/BUTTON|INPUT/.test(e.target.tagName)) { e.preventDefault(); $('play').click(); } });

/* ---------- export ---------- */
const O = { what: 'video', res: '1080' }; let url;
const mark = () => { press($('what'), O.what); press($('res'), O.res); $('outNote').textContent = O.what === 'video' ? 'Every frame is drawn in full quality, so this can take a few minutes. Keep this page open.' : 'Saves the view you see now.'; };
options($('what'), { video: 'Video', image: 'Image' }, v => { O.what = v; mark(); rehearse(); }); options($('res'), { 1080: 'HD', 2160: '4K' }, v => { O.res = v; mark(); }); mark();
function outSize(short) { const a = FORMATS[S.format][1], w = a >= 1 ? short * a : short, h = a >= 1 ? short : short / a; return [Math.round(w / 2) * 2, Math.round(h / 2) * 2]; }
function part(id) { for (const k of ['outSet', 'outBusy', 'outDone']) $(k).hidden = k !== id; $('outGo').hidden = id === 'outBusy'; $('outClose').textContent = id === 'outBusy' ? 'Cancel' : 'Close'; }
$('export').onclick = () => { stop(); $('outTitle').textContent = 'Export'; $('outGo').textContent = 'Export'; $('outGo').onclick = () => O.what === 'video' ? makeFilm() : makeImage(); part('outSet'); $('out').showModal(); fit(); rehearse(); };
// The preview in the export window: a live copy of the framed area, playing the film or holding the still picture.
const showing = () => $('out').open && !$('outSet').hidden;
function rehearse() { if (!showing()) return; stop(); if (O.what === 'video' && !calm) play(Infinity); else dirty(); }
// Where the exported frame sits on the canvas, in its own pixels: left, top, width, height.
function framed() { const W = innerWidth, H = canvas.clientHeight, h = frame.hf * H, w = h * frame.a, k = canvas.width / W; return [((1 + frame.x) * W - w) / 2 * k, ((1 - frame.y) * H - h) / 2 * k, w * k, h * k]; }
function peek() {
  if (busy || !showing()) return; const c = $('peek'), at = framed(), cw = Math.round(at[2]), ch = Math.round(at[3]);
  if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } c.getContext('2d').drawImage(canvas, ...at, 0, 0, cw, ch);
}
$('outClose').onclick = () => { if (busy) cancelled = true; else $('out').close(); };
$('out').addEventListener('cancel', e => { if (busy) { e.preventDefault(); cancelled = true; } });
$('out').addEventListener('close', () => { $('outDone').replaceChildren(); if (!busy) stop(); });
// An export draws on the main canvas in its own size and shape. A picture of the scene covers the canvas meanwhile, so the page looks unchanged.
function still() { pose(); st.aim(live(), frame); for (let i = 0; i < 12; i++) st.sample(i); st.present(); }
function cover() { fit(); still(); const c = $('cover'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); c.hidden = false; }
function uncover() { fit(); goTo(S.view); still(); const c = $('cover'); c.hidden = true; c.width = c.height = 1; }
// Videos stand still while an export draws, then carry on.
let held = [], awake = null;
const intact = () => { if (st.r.getContext().isContextLost()) throw new Error('graphics reset'); };
async function begin(title) { stop(); cover(); held = videos().filter(v => !v.paused); held.forEach(v => v.pause()); $('outTitle').textContent = title; $('bar').value = 0; $('busyText').textContent = ''; part('outBusy'); busy = true; cancelled = false; await Promise.all(videos().filter(v => v.seeking).map(v => seek(v, v.currentTime))); fresh();
  // Keep the screen on, because a phone that goes to sleep stops drawing.
  navigator.wakeLock?.request('screen').then(l => busy ? awake = l : l.release()).catch(() => {}); await wait(30); }
function end() { busy = false; awake?.release().catch(() => {}); awake = null; held.forEach(v => v.play().catch(() => {})); held = []; if (parked !== null) cue(parked); uncover(); }
// Phones save through their share sheet, which only opens from a tap.
const shares = f => matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files: [f] });
async function save(blob, name) {
  const d = await Promise.race([window.claude?.use?.('downloads'), wait(4000)]).catch(() => null);
  if (busy && cancelled) return false; // Cancel was pressed during the wait.
  if (d) { await d.save({ filename: name, data: blob }); return true; }
  const f = new File([blob], name, { type: blob.type }); if (shares(f)) { await navigator.share({ files: [f] }); return true; }
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); return true;
}
// A finished export saves itself and the window closes. Where saving needs a tap, or fails, the window stays with a Save button and closes after that.
async function ready(blob, name) {
  if (cancelled) { $('out').close(); return; } // Cancel was pressed while the file was being put together.
  URL.revokeObjectURL(url); url = URL.createObjectURL(blob); const done = saved => { $('out').close(); if (saved) say(`Your ${blob.type.startsWith('video') ? 'video' : 'image'} is saved.`); };
  if (!shares(new File([blob], name, { type: blob.type }))) try { done(await save(blob, name)); return; } catch (e) { console.warn(e); }
  const film = blob.type.startsWith('video'), el = document.createElement(film ? 'video' : 'img'), p = document.createElement('p');
  if (film) Object.assign(el, { controls: true, loop: true, muted: true, autoplay: true, playsInline: true }); else el.alt = 'Your finished image'; el.src = url;
  p.className = 'size'; p.textContent = `${(blob.size / 1048576).toFixed(1)} MB`; $('outDone').replaceChildren(el, p); part('outDone'); $('outTitle').textContent = 'Ready'; $('outGo').textContent = 'Save';
  $('outGo').onclick = async () => { try { done(await save(blob, name)); } catch { p.textContent = "It wasn't saved. Press Save to try again."; } };
}
async function makeImage() {
  await begin('Making your image');
  try {
    const [w, h] = outSize(+O.res); st.size(w, h); pose(); st.aim(live()); const N = window.mcSamples || 160;
    for (let i = 0; i < N && !cancelled; i++) { st.sample(i); if (i % 6 === 5) { st.r.getContext().finish(); $('bar').value = i / N; intact(); await wait(); } }
    if (cancelled) $('out').close(); else { st.present(); const b = await new Promise(r => canvas.toBlob(r, 'image/png')); if (!b) throw new Error('empty'); await ready(b, 'motioncrate.png'); }
  } catch (e) { console.error(e); $('out').close(); say("Couldn't make that size on this device. Try HD."); }
  end();
}
async function makeFilm() {
  if (!self.VideoEncoder) { $('out').close(); say("This browser can't make videos. Update it, or try Chrome or Safari."); return; }
  await begin('Making your video'); let enc;
  try {
    const { Muxer, ArrayBufferTarget } = await import('mp4-muxer'), [w, h] = outSize(+O.res), fps = 30, total = Math.round(S.secs * fps), rate = w * h * fps * .16; let cfg, kind;
    for (const [codec, k] of [['avc1.640034', 'avc'], ['avc1.640028', 'avc'], ['avc1.42003e', 'avc'], ['vp09.00.51.08', 'vp9']]) { const c = { codec, width: w, height: h, bitrate: Math.min(rate, 6e7), framerate: fps }; if ((await VideoEncoder.isConfigSupported(c).catch(() => ({}))).supported) { cfg = c; kind = k; break; } }
    if (!cfg) throw new Error('codec');
    const mux = new Muxer({ target: new ArrayBufferTarget(), video: { codec: kind, width: w, height: h, frameRate: fps }, fastStart: 'in-memory' }); let fail;
    enc = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: e => fail = e }); enc.configure(cfg);
    st.size(w, h); // Strong blur needs more renders to look smooth.
    const N = window.mcSamples || (S.soft === 'depth' ? 28 + Math.round(S.blur * .9) : 28), F = frames(), began = performance.now(), vids = videos();
    for (let i = 0; i < total && !cancelled; i++) {
      // The middle of the picture's time, because its exact start can round down to the picture before.
      await Promise.all(vids.map(v => seek(v, ((i + .5) / fps) % (v.duration || 1)))); fresh();
      // Spread the renders over half the frame's time: natural motion blur.
      for (let k = 0; k < N; k++) { const u = clamp((i + .5 * (k / N)) / total, 0, 1); pose(u, true); st.aim(viewOf(filmView(F, u))); st.sample(k, true); }
      intact(); st.present(); const fr = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(fr, { keyFrame: i % (fps * 2) === 0 }); fr.close(); if (fail) throw fail;
      while (enc.encodeQueueSize > 4) await wait(4);
      const left = (performance.now() - began) / (i + 1) * (total - i - 1) / 1000; $('bar').value = (i + 1) / total; if (i > 5) $('busyText').textContent = left > 90 ? `About ${Math.round(left / 60)} minutes left` : `About ${Math.ceil(left)} seconds left`; await wait();
    }
    if (cancelled) $('out').close(); else { await enc.flush(); mux.finalize(); await ready(new Blob([mux.target.buffer], { type: 'video/mp4' }), 'motioncrate.mp4'); }
  } catch (e) { console.error(e); $('out').close(); say("Couldn't make the video at this size. Try HD."); }
  if (enc && enc.state !== 'closed') enc.close(); end();
}

/* ---------- drafts ---------- */
// Settings that came from storage: filled up with defaults and checked, or null when they can't be used.
function accept(p) {
  if (!(p && KINDS[p.kind] && MOODS[p.mood] && FORMATS[p.format] && MOVES[p.move] && p.view?.t)) return null;
  p = { ...JSON.parse(FRESH), ...p }; if (!known(p.back)) p.back = '#f0f0f2'; if (p.stand !== 'auto' && !STANDS[p.stand]) p.stand = 'auto'; if (!POSES[p.pose]) p.pose = 'up'; if (!FOCUS[p.soft]) p.soft = 'depth'; return p;
}
const meshes = m => { const l = []; m?.traverse(o => o.isMesh && l.push(o)); return l; };
// Everything needed to carry on later: the settings and every added file, also the ones not on show right now.
function capture() {
  stop(); still(); const at = framed(), k = Math.min(1, 480 / Math.max(at[2], at[3])), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(at[2] * k)); c.height = Math.max(1, Math.round(at[3] * k)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(canvas, ...at, 0, 0, c.width, c.height);
  const pack1 = m => m ? { file: origin.get(m), video: m instanceof HTMLVideoElement } : null;
  return { thumb: c.toDataURL('image/jpeg', .85), work: { p: pack(), art: art.map(pack1), front: pack1(prints.front), back: pack1(prints.back), ownPrints, logo: ownLogo ? origin.get(logoArt) : null, model: model && origin.get(model), skin: meshes(model).map((m, i) => m.userData.art ? { i, ...pack1(m.material.map.image) } : null).filter(Boolean) } };
}
// All files are read before anything changes, so a draft that can't be opened leaves the current work alone.
async function openDraft(w, { id }) {
  const p = accept(JSON.parse(w.p)), loaded = []; if (!p) throw new Error('settings');
  const load = async q => { if (!q) return null; const m = await (q.video ? loadVideo : loadImage)(q.file); origin.set(m, q.file); loaded.push(m); return m; };
  try {
    await readyGarment(p.kind); const next = { p: JSON.stringify(p), art: [], ownPrints: w.ownPrints, ownLogo: !!w.logo, logoArt: parseLogo(w.logo ? await w.logo.text() : logoSVG), model: null, skin: [], draft: id };
    if (w.logo) origin.set(next.logoArt, w.logo); for (const q of w.art) next.art.push(onWhite(await load(q))); next.front = await load(w.front); next.back = await load(w.back);
    const parts = []; if (w.model) { next.model = (await new GLTFLoader().parseAsync(await w.model.arrayBuffer(), '')).scene; origin.set(next.model, w.model); const l = meshes(next.model); for (const q of w.skin) parts.push([l[q.i], onWhite(await load(q))]); }
    // Videos for objects that aren't on show keep playing, as they do when you switch objects yourself.
    stop(); parked = null; remember(); const was = skin; skin = []; parts.forEach(([m, x]) => dress(m, x)); next.skin = skin; skin = was; restore(next); shots();
  } catch (e) { loaded.forEach(m => m.pause?.()); throw e; }
}
// Undo steps remember which draft they belong to, so going back past an opened draft never saves over it.
const shelf = drafts({ capture, open: openDraft, say,
  current(id) { if (id !== undefined) { const was = draft; for (let i = past.length - 1; i >= 0 && past[i].draft === was; i--) past[i].draft = id; draft = id; } return draft; },
  forget(id) { if (draft === id) draft = null; past.forEach(s => { if (s.draft === id) s.draft = null; }); } });
$('draftsOpen').onclick = () => { stop(); shelf.show(); };
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 's') { e.preventDefault(); if (!busy && !e.repeat && $('loading').hidden && !document.querySelector('dialog[open]')) shelf.quick(); } });

/* ---------- start ---------- */
// Phones sometimes take the graphics memory back while the page is in the background. Light and objects are made again.
canvas.addEventListener('webglcontextrestored', () => { st.renew(); sync(); rebuild(); shots(); dirty(); });
// The first render prepares the graphics and is slow. The ones after it show how fast this device draws, so the film starts at full quality.
function first(film) {
  if (film) { pose(0, true); st.aim(viewOf(filmView(playing, 0)), frame); } else { pose(); st.aim(live(), frame); }
  const g = st.r.getContext(), done = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); st.sample(0); st.present(); done();
  const t0 = performance.now(); for (let i = 1; i < 9; i++) st.sample(i); st.present(); done(); cost = clamp((performance.now() - t0) / 8, 1, 60); marks();
}
// Every load starts from the defaults. saved is only given when the page is swapped for a newer version while open.
async function start(saved) {
  try { localStorage.removeItem('motioncrate-look-2'); } catch {}
  await Promise.race([Promise.all(['700 40px Inter', '500 40px Inter'].map(f => document.fonts.load(f))).catch(() => {}), wait(2000)]);
  try { const p = typeof saved === 'string' && accept(JSON.parse(saved)); if (p) { Object.assign(S, p); if (S.kind === 'model') S.kind = 'iphone'; await readyGarment(S.kind); } else saved = null; } catch { saved = null; if (isGarment(S.kind)) S.kind = 'iphone'; }
  show('device'); sync(); rebuild(); fit(); if (S.view) goTo(S.view); else look('left');
  // The opening film starts on its first picture, drawn before the loading screen goes, so the final view never shows first.
  const film = !calm && !saved; if (film) play(); first(film); $('loading').hidden = true;
  new ResizeObserver(() => { if (!busy) { fit(); dirty(); } }).observe(document.body); last = performance.now(); requestAnimationFrame(tick);
  window.claude?.hot?.snapshot?.(pack);
}
window.mc = { S, st, ctl, pose, look, marks, refocus, frames, filmView, viewOf, live, presetView, hold: v => hold = v, frame: () => frame, stop, goTo, rebuild, sync, fit, show, shots, addFiles, build, FINISHES, sampleFor, texture, readyGarment, prints, THREE };
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start();
