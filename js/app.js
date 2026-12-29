import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Studio, MOODS } from './studio.js';
import { SOLIDS, GRADIENTS, isGradient, known, colourAt, swatch } from './backdrop.js';
import { Stands, STANDS, POSES } from './stands.js';
import { build, parseLogo, FINISHES } from './objects.js';
import { isGarment, readyGarment, printTexture, movePrints, SPOTS, widest } from './garments.js';
import { MOST, ZERO, newItem, scales, pair, tidy, against, rest } from './layout.js';
import { drafts } from './drafts.js';
import { Pace } from './pace.js';
import { glide, path, times, reach } from './path.js';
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
const S = { items: [newItem('iphone')], level: false, back: '#f0f0f2', mix: ['#5b7ff0', '#ff9fb0', '#ffd9a0'], stand: 'auto', soft: 'depth', pin: null, mood: 'studio', angle: 0, mm: 60, blur: 14, move: 'reveal', format: innerWidth < innerHeight ? '4:5' : '16:9', secs: 6, view: null, preset: 'left', shots: [], side: 'front', print: { front: { ...SPOTS.centre[1] }, back: { ...SPOTS.large[1] } } };
const FRESH = JSON.stringify(S);
// Laptops and desktops stand on the floor until told otherwise. Everything else floats.
const standOf = () => S.stand === 'auto' ? S.items.some(t => GROUNDED[t.kind]) ? 'floor' : 'float' : S.stand;
// Laptops, desktops and clothing only make sense upright.
const oneWay = k => GROUNDED[k] || isGarment(k);
// Without a number: the pose of the scene as a whole, which is flat only when everything lies flat.
const poseOf = i => { if (i !== undefined) return oneWay(S.items[i].kind) ? 'up' : S.items[i].pose; const l = S.items.map((t, j) => t.on === null ? poseOf(j) : null).filter(Boolean); return l.every(p => p === l[0]) ? l[0] : 'up'; };
// Controls work on the chosen object.
let chosen = 0; const item = () => S.items[chosen], kind = () => item().kind, many = () => S.items.length > 1;
const edit = (more, i = chosen) => { S.items = S.items.map((t, j) => j === i ? { ...t, ...more } : t); }, moveTo = (more, i = chosen) => edit({ at: { ...S.items[i].at, ...more } }, i);
const tilt = () => POSES[poseOf()][1] * D, tone = (y = 0, x = 0) => colourAt(S.back, S.mix, x, y);
const finishOf = (i = chosen) => { const { kind: k, fin } = S.items[i]; return FINISHES[k][fin[k]] || (isGarment(k) && fin[k]?.[0] === '#') ? fin[k] : Object.keys(FINISHES[k])[0]; }, setFinish = f => edit({ fin: { ...item().fin, [kind()]: f } });

const canvas = $('view'), st = new Studio(canvas), ctl = new OrbitControls(new THREE.PerspectiveCamera(), canvas);
ctl.enableDamping = false; ctl.maxPolarAngle = 178 * D; ctl.zoomSpeed = .7;
let art = [], prints = {}, samples = {}, ownPrints = false, logoArt = parseLogo(logoSVG), ownLogo = false, model = null, surface = null, skin = [], size = 2, rise = 1, hinted = false, frame = { hf: 1, x: 0, y: 0 }, tab = 'device', part3 = 'back', part4 = 'stand';
let focus = new THREE.Vector3(), lock = false, playing = false, t = 0, busy = false, cancelled = false, past = [], hold = false, loops = 0, draft = null;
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
  st.root.children.forEach(g => g.traverse(o => { if (o.isMesh) { if (g.userData.kind !== 'model' && !o.userData.shared) o.geometry.dispose(); o.material.emissiveMap?.dispose(); o.material.userData.prints?.forEach(t => t?.dispose()); } }));
  st.root.clear(); S.items = tidy(S.items); chosen = Math.min(chosen, S.items.length - 1); let worn = 0;
  S.items.forEach(({ kind }, i) => {
    const finish = finishOf(i); let m;
    // A pair of garments shows the front of one and the back of the other.
    if (isGarment(kind)) m = build(kind, { finish, front: printTex('front'), back: printTex('back'), print: S.print, flip: worn++ % 2 === 1 });
    else {
      const src = art[i] || sampleFor(kind, i);
      // A wide design turns a phone or tablet on its side.
      const turned = !!art[i] && ratio(src) > 1.15 && (kind === 'iphone' || kind === 'ipad');
      m = build(kind, { tex: texture(src), finish, backdrop: tone(), shapes: logoArt, source: model, turned });
    }
    m.group.userData = { i, kind, w: m.w, h: m.h, deck: m.deck, cloud: Stands.cloud(m.group) }; st.root.add(m.group);
  });
  layout();
}
// Gives every object its own spot, resting exactly on whatever it stands on, and puts together what goes under it.
function layout() {
  const on = standOf(), plinth = on === 'block' || on === 'round', gs = st.root.children, ks = scales(S.items), quat = (x, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, 0, z, 'YXZ'));
  S.items.forEach((it, i) => {
    const u = gs[i].userData, tilt = (it.on === null ? POSES[poseOf(i)][1] : against(S.items[it.on])) * D + it.at.tilt * D, roll = it.at.roll * D;
    // base is the box before any fine turning, which decides the spots, so an object turns in place instead of pushing the others aside.
    Object.assign(u, { k: ks[i], tilt, roll, base: Stands.box(u.cloud, quat(POSES[poseOf(i)][1] * D), ks[i]), now: Stands.box(u.cloud, quat(tilt, roll), ks[i]) });
    gs[i].scale.setScalar(ks[i]); gs[i].position.set(0, 0, 0); gs[i].rotation.set(tilt, 0, roll, 'YXZ'); gs[i].updateMatrixWorld(true);
  });
  const slots = gs.filter((g, i) => S.items[i].on === null), n = slots.length, level = S.level && n > 1;
  // Work out the ones that lean, and make plinths big enough for them too.
  gs.forEach((g, i) => { const it = S.items[i]; if (it.on === null) return; const h = gs[it.on]; g.userData.hold = rest({ g, ...g.userData }, { g: h, ...h.userData }, { ...it.at, tilt: g.userData.tilt, roll: g.userData.roll }); });
  const plans = slots.map(({ userData: u }) => { const box = u.now.clone(); gs.forEach((g, i) => S.items[i].on === u.i && box.union(g.userData.hold.box)); return { box, own: Stands.plan(u.now, on), base: Stands.plan(u.base, on), under: Stands.plan(box, on) }; });
  const wide = slots.map(({ userData: u }) => u.w * u.k / S.items[u.i].at.size), span = slots.map((g, j) => plinth ? Math.max(plans[j].base.span, plans[j].box.equals(plans[j].own.b) ? 0 : plans[j].under.span) : wide[j]), extra = j => on === 'block' ? plans[j].base.deep * .07 : 0;
  // How far each one reaches to its left (-1) and right (1). A plinth shared with something leaning isn't centred.
  const side = (j, s) => Math.max(wide[j] / 2, span[j] / 2 + (plinth && S.items.some(t => t.on === slots[j].userData.i) ? s * (plans[j].box.min.x + plans[j].box.max.x) / 2 : 0));
  const xs = [0]; for (let j = 1; j < n; j++) { const phones = [j - 1, j].every(q => slots[q].userData.kind === 'iphone'); xs.push(xs[j - 1] + Math.max((wide[j - 1] + wide[j]) / 2 * (phones ? 1.22 : 1.09), plinth ? side(j - 1, 1) + extra(j - 1) + side(j, -1) + extra(j) + .14 : 0)); }
  const left = Math.min(...xs.map((x, j) => x - side(j, -1))), right = Math.max(...xs.map((x, j) => x + side(j, 1))), run = xs[n - 1];
  const tall = slots.map((g, j) => level ? Stands.height(on, 0, 1) : Stands.height(on, j, n)), h = Math.max(...slots.map(({ userData: u }) => u.h * u.k / S.items[u.i].at.size)), lift = Math.max(...tall) * .5, low = Math.min(...slots.map(g => g.userData.base.min.y)), ground = low + lift - Math.max(...tall);
  st.stands.clear();
  slots.forEach((g, j) => {
    const x = j - (n - 1) / 2, u = g.userData;
    u.home = new THREE.Vector3(xs[j] - (left + right) / 2, on === 'float' ? low - u.base.min.y : ground + tall[j] - u.now.min.y, -x * x * .45); u.face = -x * 16 * D; u.tall = tall[j]; u.plan = plans[j];
  });
  // What goes under each one is measured with it standing at the middle.
  gs.forEach((g, i) => {
    const u = g.userData, it = S.items[i], still = Math.abs(it.at.roll) < 1 && u.tilt < -4 * D && u.tilt > -60 * D && lifted(it) < .01;
    if (it.on === null) st.stands.put(g, on, u.plan.own, u.tall, still ? u.tilt : 0, { under: u.plan.under, lift: on === 'float' ? 0 : lifted(it) });
    else st.stands.put(g, gs[it.on].userData.deck !== undefined ? 'deck' : on, Stands.plan(u.now, 'floor'), 0, 0, { reach: .1 });
  });
  // Make room for the whole group: its height, its width, and its depth when it lies flat.
  const total = right - left, deep = poseOf() === 'flat' ? (Math.max(...span, ...plans.map(p => p.base.d)) + run * .41) / 1.25 : 0;
  size = Math.max(h + lift, total / (FORMATS[S.format][1] * 1.05), deep, .9); rise = Math.min(1, (h + lift) / size);
  ctl.minDistance = size * .5; ctl.maxDistance = size * 14; st.surface = on; st.floor.position.y = on === 'float' ? low - .16 : ground; st.stands.reflect(on === 'gloss', st.root); place();
}
const lifted = it => standOf() === 'float' ? it.at.y : Math.max(0, it.at.y), ONE = new THREE.Vector3(1, 1, 1);
// Put every object where it was dragged and turned to. One that leans goes along with what it leans on.
function place() {
  let far = 0; const gs = st.root.children, set = (u, rest, turn) => { u.rest = rest; u.turn = turn; };
  gs.forEach((g, i) => { const u = g.userData, { at, on } = S.items[i]; if (on !== null) return; set(u, u.home.clone().add(new THREE.Vector3(at.x, lifted(S.items[i]), at.z)), u.face + at.turn * D); far = Math.max(far, Math.abs(at.x), Math.abs(at.z)); u.still = new THREE.Matrix4().compose(u.rest, new THREE.Quaternion().setFromEuler(new THREE.Euler(u.tilt, u.turn, u.roll, 'YXZ')), ONE); });
  gs.forEach((g, i) => { const u = g.userData, it = S.items[i]; if (it.on === null) return; const h = gs[it.on].userData; u.still = new THREE.Matrix4().makeRotationY(h.turn).setPosition(h.rest).multiply(u.hold.local); set(u, new THREE.Vector3().setFromMatrixPosition(u.still), h.turn + it.at.turn * D); });
  st.reach(far > .4 || size > 3.4); pose(); dirty();
}
// The uploaded videos on show now: on a model's parts, or on the screens.
function videos() { const on = new Set(); S.items.forEach(({ kind }, i) => { if (kind === 'logo') return; if (kind === 'model') model?.traverse(o => o.userData.art && on.add(o.material.map.image)); else if (isGarment(kind)) Object.values(prints).forEach(p => p && on.add(p)); else if (art[i]) on.add(art[i]); }); return [...on].filter(v => v.videoWidth); }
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
// Files take a moment to load. Each load remembers which object it is for, even when another is chosen or removed meanwhile.
const aims = new Set();
async function addFiles(files) {
  const aim = { i: chosen, side: S.side, part: surface }, media = [], first = kind(); let newModel, newLogo; aims.add(aim);
  for (const f of files) {
    const n = f.name.toLowerCase(), svg = n.endsWith('.svg') || f.type === 'image/svg+xml';
    try {
      if (n.endsWith('.glb')) { const buf = await f.arrayBuffer(), next = (await new GLTFLoader().parseAsync(buf, '')).scene; newModel = await keep(f, next); }
      else if (svg && first === 'logo') newLogo = await keep(f, parseLogo(await f.text()));
      else media.push(await keep(f, f.type.startsWith('video/') || n.endsWith('.mov') ? await loadVideo(f) : await loadImage(f)));
    } catch { say(n.endsWith('.glb') ? "Couldn't open that model. Export it as a GLB without Draco compression." : svg ? "Couldn't find filled shapes in that SVG. Convert text and strokes to outlines first." : `Couldn't open ${f.name}. Try a JPG, PNG or MP4.`); }
  }
  aims.delete(aim); if (!media.length && !newModel && !newLogo) return;
  if (aim.i < 0 || aim.i >= S.items.length) { media.forEach(m => m.pause?.()); return; }
  chosen = aim.i; const was = kind(), shown = videos(); let to = newModel ? 'model' : was;
  stop(); if (media.length) { $('toast').hidden = true; parked = null; } remember();
  if (newModel) { model?.traverse(o => o.userData.art && o.material.map.image.pause?.()); model = newModel; surface = null; skin = []; }
  if (newLogo) { logoArt = newLogo; ownLogo = true; }
  if (!newModel && aim.part) surface = aim.part;
  if (media.length && was === 'model' && to === 'model' && surface) {
    if (surface.userData.art) surface.material.map.image.pause?.(); dress(surface, onWhite(media[0]));
  } else if (media.length && isGarment(to)) {
    // Two files at once fill the front and the back.
    const sides = media.length > 1 ? ['front', 'back'] : [aim.side]; sides.forEach((s, i) => { prints[s]?.pause?.(); prints[s] = media[i]; }); ownPrints = true;
  } else if (media.length) {
    if (to === 'logo' || to === 'model') to = 'panel'; const put = (i, m) => { art = Object.assign([...art], { [i]: onWhite(m) }); };
    if (media.length === 1) put(chosen, media[0]);
    else {
      // Several at once fill the screens from left to right, adding more of the same object when there are too few.
      while (S.items.length < Math.min(media.length, MOST)) S.items = [...S.items, copyOf(item(), to)];
      let k = 0; S.items.forEach((t, i) => { const screen = i === chosen || !(isGarment(t.kind) || t.kind === 'logo' || t.kind === 'model'); if (screen && media[k]) put(i, media[k++]); });
      if (k < media.length) { media.slice(k).forEach(m => m.pause?.()); say(`Used ${k} of your ${media.length} files, one for each screen.`); }
    }
  }
  if (to !== was) { edit({ kind: to }); if (to === 'model') say('Tap any part of your model, then add an image to it.'); }
  quiet(shown);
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
const ways = new WeakMap();
// Your own film either paces itself, or every view holds the seconds it takes to get there from the one before.
const timed = (F = S.shots) => F.length > 1 && F.slice(1).every(v => v.secs > 0), tenth = x => Math.round(x * 10) / 10;
// The seconds of every stretch in whole tenths that add up to the length of the film.
function legs(F = S.shots) { let d = 0; const T = (timed(F) ? F.map((v, i) => d += i ? v.secs : 0) : times(F, S.secs)).map(x => Math.round(x * 10)); return T.slice(1).map((x, i) => (x - T[i]) / 10); }
function setLegs(list) { S.shots = S.shots.map((v, i) => i ? { ...v, secs: list[i - 1] } : v); S.secs = tenth(list.reduce((a, b) => a + b, 0)); }
// Changing the length stretches or squeezes all of them alike. They are counted from where the drag began, so nothing drifts.
let base = null;
function setLength(secs) { if (timed()) { base ??= S.shots.slice(1).map(v => v.secs); const k = secs / base.reduce((a, b) => a + b, 0); S.shots = S.shots.map((v, i) => i ? { ...v, secs: base[i - 1] * k } : v); } S.secs = secs; }
const bare = ({ th, ph, z, t, f }) => ({ th, ph, z, t, f });
function filmView(F, u) {
  const n = F.length; if (n === 1) return F[0];
  if (S.move === 'own') { const own = timed(F); if (!ways.has(F)) ways.set(F, path(F, own && F.slice(1).map(v => v.secs))); return ways.get(F)(own ? u : glide(u, S.secs)); }
  u = clamp(u, 0, 1); const e = u * u * u * (u * (6 * u - 15) + 10), x = e * (n - 1), i = Math.min(n - 2, Math.floor(x)), k = x - i;
  // Extend past both ends so a two-view move stays a straight, even glide.
  const get = (p, j) => { const v = m => j === undefined ? F[m][p] : F[m][p][j], b = v(i), c = v(i + 1); return cr(i ? v(i - 1) : 2 * b - c, b, c, i + 2 < n ? v(i + 2) : 2 * c - b, k); };
  return { th: get('th'), ph: get('ph'), z: Math.max(.2, get('z')), t: [0, 1, 2].map(j => get('t', j)), f: [0, 1, 2].map(j => get('f', j)) };
}
// film: whether this is a moment in a film, or the still picture. A film ends exactly on the still picture.
// The gentle floating comes to rest with the camera, except in moves that are made to loop.
const REST = .2, flow = u => S.move === 'spin' || S.move === 'float' ? u : S.move === 'own' ? glide(u, S.secs) : 1 - (1 - u) ** 1.6;
const UP = new THREE.Vector3(0, 1, 0);
function pose(u = 0, film = false) {
  const free = standOf() === 'float', gs = st.root.children, level = S.level && many();
  gs.forEach((g, i) => {
    if (S.items[i].on !== null) return; const { rest, turn, tilt, roll } = g.userData, a = (REST + (film ? flow(u) : 0) + (level ? 0 : i * .18)) * 2 * Math.PI; g.position.copy(rest); g.rotation.set(tilt, turn, roll, 'YXZ');
    if (free) { g.position.y += Math.sin(a) * .035; g.rotation.x += Math.sin(a + 1) * .02; g.rotation.z += Math.cos(a) * .014; }
    // Several objects turn together, like on a turntable, so they never cross.
    if (S.move === 'spin' && film) { const q = u * 2 * Math.PI; g.rotation.y += q; if (many()) g.position.applyAxisAngle(UP, q); }
  });
  // What leans on another object moves as one with it.
  gs.forEach((g, i) => { const on = S.items[i].on; if (on === null) return; const h = gs[on]; new THREE.Matrix4().compose(h.position, h.quaternion, ONE).multiply(h.userData.still.clone().invert()).multiply(g.userData.still).decompose(g.position, g.quaternion, new THREE.Vector3()); });
  st.stands.follow(); st.back.drift(film ? flow(u) : 0, Math.min(1, S.secs / 6));
}
const live = () => ({ pos: ctl.object.position, target: ctl.target, focus, mm: S.mm, blur: S.blur / 100 });
function cast(x, y) { st.root.updateMatrixWorld(true); const r = new THREE.Raycaster(); st.aim(live(), frame); r.setFromCamera(new THREE.Vector2(x, y), st.cam); return r.intersectObjects(st.root.children, true)[0]; }
const which = o => { while (o.parent !== st.root) o = o.parent; return o.userData.i; };
// Focus follows whatever sits in the middle of the frame, or the object closest to the camera, until a spot is tapped.
function refocus() {
  if (S.pin !== null) return; const h = cast(frame.x, frame.y);
  // With two side by side, the middle of the frame can graze the far one, so its centre has to be there too.
  const mid = h && (!many() || Math.abs(st.root.children[which(h.object)].position.clone().project(st.cam).x - frame.x) * st.cam.aspect < .12 * frame.hf);
  if (mid) focus.copy(h.point); else { const near = [...st.root.children].sort((a, b) => a.position.distanceTo(ctl.object.position) - b.position.distanceTo(ctl.object.position))[0]; if (near) focus.copy(near.position); }
  S.view = { ...S.view, f: focus.toArray().map(v => v / size) }; dirty();
}
function look(k) { S.preset = k; S.pin = null; goTo(presetView(k)); refocus(); }

/* ---------- drawing ---------- */
const pace = new Pace();
function dirty() { st.n = 0; pace.touch(); }
// Waits for the graphics chip by reading back one pixel of the picture being built up, which depends on every render in it.
function drained() { const g = st.r.getContext(); st.r.setRenderTarget(st.sum); g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, new Float32Array(4)); }
// A strong lens blur needs more renders to look smooth.
const wanted = () => S.soft === 'depth' && S.blur > 30 ? 4 : 2;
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
  const rolling = !playing && videos().some(v => !v.paused); pace.tick(now, !busy && !playing && !rolling && st.n >= 96); if (busy) { last = now; return; }
  const plan = pace.plan(wanted()); if (!pace.due(now, plan)) return;
  // A stall doesn't make the film jump, but the time a slow device needs for each picture does count.
  const dt = clamp((now - last) / 1000, 0, Math.max(.1, plan.every * pace.beat * .0015)); last = now;
  if (playing) {
    t += dt; if (t >= S.secs) { if (loops-- > 0) { t = 0; cue(0); } else { finish(); return; } }
    const u = t / S.secs; pose(u, true); st.aim(viewOf(filmView(playing, u)), frame);
    for (let i = 0; i < plan.n; i++) st.sample(i); st.present(); peek(); marks(); pace.drew(now, plan, true); $('play').style.setProperty('--t', u * 100 + '%');
  } else {
    marks(); if (rolling) { st.n = 0; settle = 0; }
    if (st.n < 96) {
      const moving = rolling || now - pace.changed < 120; pose(); st.aim(live(), frame); const draw = n => { for (let i = 0; i < n; i++) st.sample(st.n); };
      if (pace.ready && (rolling || st.n > 5)) pace.measure(pace.cost > 8 ? 1 : 3, draw, drained); else draw(plan.n);
      // After a film or a drag the last frame stays up until the still picture is as smooth.
      if (st.n >= settle || now > settleBy) { settle = 0; st.present(); peek(); } pace.drew(now, plan, moving);
    }
  }
}
function icon(on) { $('playIcon').setAttribute('d', on ? 'M7 7h10v10H7z' : 'M8 5v14l11-7z'); $('play').setAttribute('aria-label', on ? 'Stop film' : 'Play film'); }
let settle = 0, settleBy = 0;
// Keeps the picture on screen until its replacement has this many renders, but never for long.
function keepUp(n) { settle = n; settleBy = performance.now() + 500; }
function play(n = 0) { cue(0); videos().forEach(v => v.play().catch(() => {})); playing = frames(); t = settle = 0; loops = n; icon(true); }
function finish() {
  const end = S.move === 'own' && playing.at(-1), at = v => JSON.stringify([v.th, v.ph, v.z, v.t, v.f]); stop();
  // Your own film stays on its last view instead of jumping to where you were. Undo goes back there.
  if (end && at(end) !== at(S.view)) { remember(); S.preset = ''; press($('angles'), ''); goTo(bare(end)); } keepUp(24);
}
function stop() { settle = 0; if (!playing) return; playing = false; if (parked !== null) { roll(); cue(parked); } dirty(); $('play').style.setProperty('--t', '0%'); icon(false); }

/* ---------- state ---------- */
const pack = () => JSON.stringify({ ...S, shots: S.shots.map(({ img, ...v }) => v) });
// Undo keeps the settings together with the files that were on show.
const snap = () => ({ p: pack(), art, front: prints.front, back: prints.back, ownPrints, logoArt, ownLogo, model, skin, draft, chosen });
const same = (a, b) => !!a && Object.keys(b).every(k => k === 'chosen' || a[k] === b[k]);
function remember(s = snap()) { if (!same(past.at(-1), s)) past.push(s); if (past.length > 60) past.shift(); $('undo').disabled = false; }
function restore(s) {
  const were = videos(); [...skin].reverse().forEach(({ mesh, was, had }) => { mesh.material = was; mesh.userData.art = had; }); s.skin.forEach(({ mesh, now }) => { mesh.material = now; mesh.userData.art = true; });
  Object.assign(S, JSON.parse(s.p)); if (model !== s.model) surface = null; ({ art, ownPrints, logoArt, ownLogo, model, skin, draft } = s); chosen = Math.min(s.chosen || 0, S.items.length - 1); Object.assign(prints, { front: s.front, back: s.back }); const now = videos();
  were.forEach(v => now.includes(v) || v.pause()); if (!model) S.items = S.items.map(t => t.kind === 'model' ? { ...t, kind: 'iphone' } : t); if (!isGarment(kind()) && tab === 'print') show('device'); sync(); rebuild(); fit(); goTo(S.view); shots();
}
const press = (box, v) => { for (const b of box.children) if (b.dataset.v !== undefined) b.setAttribute('aria-pressed', b.dataset.v === String(v)); };
function sync() {
  syncPlace(); const root = document.documentElement, c = tone(1), lum = .2126 * c.r + .7152 * c.g + .0722 * c.b, glow = isGradient(S.back);
  root.style.setProperty('--stage', Studio.edge(tone())); root.style.setProperty('--on', lum > .2 ? '#1d1d1f' : '#fff');
  st.soft = S.soft; st.backdrop(S.back, S.mix, tone(-.7)); st.mood(S.mood, S.angle, glow ? [tone(.5, -.8), tone(-.8, .5)] : null); st.show.uniforms.grain.value = 0;
  press($('things'), kind()); syncItems(); press($('backdrop'), S.back); press($('grads'), S.back); $('mix').hidden = S.back !== 'g:own'; $('grads').querySelector('[data-v="g:own"] i').style.background = swatch('g:own', S.mix); [...$('mix').querySelectorAll('input')].forEach((i, k) => { i.value = S.mix[k]; i.previousElementSibling.style.background = S.mix[k]; });
  press($('stands'), standOf());  press($('soft'), S.soft); $('blurRow').hidden = S.soft === 'off'; $('blurNote').hidden = S.soft !== 'off'; press($('mood'), S.mood); press($('angles'), S.preset); press($('move'), S.move); document.querySelectorAll('[data-set=format]').forEach(b => press(b, S.format));
  const fs = FINISHES[kind()], cur = finishOf(); $('finish').replaceChildren(...Object.entries(fs).map(([k, f]) => dot(k, f.name, f.dot, () => { if (k !== finishOf()) change(() => setFinish(k), rebuild); }))); if (isGarment(kind())) $('finish').append(anyColour(cur[0] === '#' ? cur : '#7a5cff', cur[0] === '#', c => { setFinish(c); $('finishName').textContent = 'Your colour'; rebuild(); }, sync)); press($('finish'), cur); $('finishName').textContent = fs[cur]?.name || 'Your colour'; syncPrint();
  roll(); const clip = longest(), fits = clip && matchLength(clip); $('match').hidden = !clip || S.secs === fits; $('secs').max = Math.max(15, S.secs, fits || 0); $('secs').min = Math.min(2, S.secs); timing();
  for (const id of ['angle', 'mm', 'blur', 'secs']) { const e = $(id), v = S[id]; e.value = v; e.style.setProperty('--p', (v - e.min) / (e.max - e.min) * 100 + '%'); } $('secs').nextElementSibling.textContent = S.secs + ' s'; $('mm').setAttribute('aria-valuetext', S.mm + ' millimetres');
  const own = S.move === 'own'; $('own').hidden = !own; $('moveNote').hidden = own; $('moveNote').textContent = MOVES[S.move][1];
  const has = kind() === 'logo' ? ownLogo : kind() === 'model' ? !!model : isGarment(kind()) ? !!prints[S.side] : !!art[chosen]; $('pick').dataset.has = has;
  $('pick').textContent = kind() === 'logo' ? (has ? 'Change logo' : 'Add your logo') : kind() === 'model' ? (surface ? 'Add an image to this part' : 'Change model') : isGarment(kind()) ? `${has ? 'Change' : 'Add'} ${S.side} design` : !has ? 'Add image or video' : art[chosen].videoWidth ? 'Change video' : 'Change image or video';
  dirty();
}
// How long the film is when it shows the whole video, within reason.
const matchLength = v => clamp(Math.floor(v.duration * 10) / 10, 2, 60);
function change(edit, after) { stop(); $('toast').hidden = true; const f = document.activeElement?.dataset?.v; remember(); edit(); S.items = tidy(S.items); sync(); after?.(); if (f && !document.activeElement?.dataset?.v) $('finish').querySelector(`[data-v="${f}"]`)?.focus({ preventScroll: true }); }

/* ---------- controls ---------- */
function button(v, name, on) { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = v; b.textContent = name; b.onclick = on; return b; }
function dot(v, name, fill, on) { const b = button(v, '', on), i = document.createElement('i'); i.style.background = fill; b.append(i); b.setAttribute('aria-label', name); b.title = name; return b; }
function anyColour(value, on, input, done) { const l = document.createElement('label'), i = document.createElement('input'), d = document.createElement('i'); d.style.background = on ? value : 'conic-gradient(#ff5a4a,#ffd31f,#3dbb6c,#28a7ff,#7a5cff,#ff5a4a)'; if (on) l.dataset.on = ''; i.type = 'color'; i.value = value; i.setAttribute('aria-label', 'Any colour'); i.onclick = () => remember(); i.oninput = () => input(i.value); i.onchange = done; l.append(d, i); return l; }
const options = (box, map, on) => box.append(...Object.entries(map).map(([v, name]) => button(v, name, () => on(v))));
const names = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.name || v[0]]));
for (const [k, name] of Object.entries(KINDS)) {
  const b = button(k, name, async () => { if (isGarment(k)) { try { b.setAttribute('aria-busy', 'true'); await readyGarment(k); } catch { say("Couldn't load that one. Check your connection and try again."); return; } finally { b.removeAttribute('aria-busy'); } } if (k === 'model' && (!model || kind() === 'model')) { openPicker(GLB); return; } if (k !== kind()) { change(() => { const were = videos(); edit({ kind: k }); quiet(were); }, () => { S.pin = null; rebuild(); sync(); S.preset ? look(S.preset) : (goTo(S.view), refocus()); }); b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: calm ? 'auto' : 'smooth' }); } });
  if (k === 'model') b.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.500 8.500 4.800v9.400L12 21.500l-8.500-4.800V7.300zM3.500 7.300 12 12l8.500-4.700M12 12v9.500"/></svg>');
  else { const im = new Image(); im.src = `img/${k}.png`; im.alt = ''; b.prepend(im); } $('things').append(b);
}
options($('mood'), names(MOODS), v => change(() => S.mood = v));
options($('angles'), names(ANGLES), v => change(() => look(v)));
document.querySelectorAll('[data-set=format]').forEach(b => options(b, names(FORMATS), v => change(() => S.format = v, () => { rebuild(); fit(); goTo(S.view); shots(); rehearse(); })));
options($('move'), names(MOVES), v => { change(() => S.move = v, shots); if (v !== 'own' || S.shots.length > 1) play(); });
const matched = () => S.items.some((t, i) => finishOf(i) === 'match') && rebuild();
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
for (const [k, name] of Object.entries(STANDS)) { const b = button(k, name, () => change(() => { if (standOf() === 'float' && k !== 'float') S.items = S.items.map(t => ({ ...t, at: { ...t.at, y: 0 } })); S.stand = k; S.pin = null; }, () => { rebuild(); goTo(S.view); refocus(); })); b.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${ART[k]}</svg>`); $('stands').append(b); }
// Lying down or getting up changes which angles make sense, so the camera moves to the matching one.
options($('poses'), names(POSES), v => { const was = poseOf() === 'flat'; change(() => { edit({ pose: v, on: null, at: { ...item().at, ...(item().on === null ? {} : { x: 0, y: 0, z: 0 }), tilt: 0, roll: 0 } }); S.pin = null; }, () => { rebuild(); sync(); if (was !== (poseOf() === 'flat')) look(S.preset || 'left'); else { goTo(S.view); refocus(); } }); });
// Changes where or how object i stands. Focus that was tapped goes along with its object.
function adjust(run) {
  const g = () => S.pin === null ? null : st.root.children[S.pin]?.userData.rest, was = g()?.clone(); run();
  if (was && g()) { focus.add(g().clone().sub(was)); S.view = { ...S.view, f: focus.toArray().map(v => v / size) }; }
}
function shift(i, d) {
  const { at, on } = S.items[i], lim = size * 1.6;
  adjust(() => {
    // One that leans slides along what it leans on.
    if (on !== null) { const u = st.root.children[i].userData, t = st.root.children[on].userData.turn; moveTo({ x: clamp(at.x + (d[0] * Math.cos(t) - d[2] * Math.sin(t)) / (u.hold.reach || 1), -1, 1) }, i); layout(); }
    else { moveTo({ x: clamp(at.x + d[0], -lim, lim), y: clamp(at.y + d[1], -lim, lim), z: clamp(at.z + d[2], -lim, lim) }, i); place(); }
  }); syncPlace();
}
function choose(i) { if (i === chosen) return; chosen = i; sync(); }
// A pointer's travel in pixels as a move in the scene: along the surface, or freely when floating.
function travel(g, dx, dy) {
  const c = ctl.object.position, dist = c.distanceTo(g.position), k = dist * 24 / S.mm / (innerHeight * frame.hf), away = new THREE.Vector3().subVectors(g.position, c), steep = Math.abs(away.y) / away.length(); away.setY(0).normalize();
  const m = new THREE.Vector3(-away.z, 0, away.x).multiplyScalar(dx * k); if (standOf() === 'float' && !(S.level && many())) m.y -= dy * k; else m.addScaledVector(away, -dy * k / Math.max(steep, .4)); return m.toArray();
}
const pins = [0, 1, 2].map(i => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.hidden = true; b.setAttribute('aria-label', `Move object ${i + 1}. Drag, or use the arrow keys.`); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg>' + `<b>${i + 1}</b>`; b.onclick = () => choose(i);
  b.onfocus = () => { if (chosen !== i) choose(i); };
  b.onkeydown = e => { const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key]; if (!d || tab !== 'place') return; e.preventDefault(); if (!e.repeat) remember(); shift(i, travel(st.root.children[i], ...d)); };
  $('pins').append(b); return b; });
let grab = null;
addEventListener('pointerdown', e => {
  if (busy || tab !== 'place') return; if (grab) { if (e.target === canvas) e.stopPropagation(); return; } let i = pins.findIndex(b => b.contains(e.target));
  if (i < 0) { if (e.target !== canvas || playing) return; const h = cast(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / canvas.clientHeight * 2); if (!h) return; i = which(h.object); }
  e.stopPropagation(); e.preventDefault(); grab = { i, id: e.pointerId, x: e.clientX, y: e.clientY, before: snap() }; choose(i);
}, true);
addEventListener('pointermove', e => { if (!grab || e.pointerId !== grab.id) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; if (!grab.moved && Math.hypot(dx, dy) < 4) return; if (!grab.moved) { grab.moved = true; remember(grab.before); } grab.x = e.clientX; grab.y = e.clientY; shift(grab.i, travel(st.root.children[grab.i], dx, dy)); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (!grab || e.pointerId !== grab.id) return; if (grab.moved) refocus(); grab = null; sync(); });
// The sliders for the chosen object. Height moves everything together while heights are locked.
const FINE = { turn: v => ({ turn: v }), tilt: v => ({ tilt: v }), roll: v => ({ roll: v }), size: v => ({ size: v / 100 }), high: v => ({ y: v / 100 * highest() }) };
const highest = () => size * .6, shown = id => { const a = item().at; return id === 'size' ? a.size * 100 : id === 'high' ? a.y / highest() * 100 : a[id]; };
for (const [id, to] of Object.entries(FINE)) {
  const e = $(id); e.addEventListener('pointerdown', () => remember()); e.addEventListener('keydown', () => remember()); e.onchange = refocus;
  e.oninput = () => { stop(); const v = to(+e.value); adjust(() => { if (id === 'high' && S.level) S.items = S.items.map(t => t.on === null ? { ...t, at: { ...t.at, ...v } } : t); else moveTo(v); id === 'turn' && item().on === null ? place() : layout(); }); syncPlace(); };
}
options($('placeParts'), { stand: 'Surface', angle: 'Angle', spot: 'Position' }, v => { part4 = v; showPlace(); });
function showPlace() { press($('placeParts'), part4); for (const k of ['stand', 'angle', 'spot']) $('place-' + k).hidden = k !== part4; }
function syncPlace() {
  const it = item(), leaning = it.on !== null, two = pair(S.items, chosen);
  press($('poses'), leaning ? '' : it.pose); $('poses').hidden = !!oneWay(it.kind); $('high').min = standOf() === 'float' ? -100 : 0; $('high').disabled = leaning;
  for (const id of Object.keys(FINE)) { const e = $(id), v = Math.round(shown(id)); e.value = v; e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%'); const o = e.nextElementSibling; if (o) o.textContent = id === 'size' ? v + '%' : v + '°'; }
  $('home').disabled = !S.items.some(t => t.on !== null || Object.keys(ZERO).some(k => t.at[k] !== ZERO[k]));
  $('level').hidden = S.items.filter(t => t.on === null).length < 2; $('level').setAttribute('aria-pressed', S.level); $('leanOn').hidden = !two; $('more').hidden = many();
  if (two) { const [a, h] = two.map(i => KINDS[S.items[i].kind]); $('leanOn').textContent = a === h ? 'Lean together' : `Lean ${a} on ${h}`; $('leanOn').setAttribute('aria-pressed', S.items[two[0]].on !== null); }
}
$('level').onclick = () => change(() => { S.level = !S.level; if (S.level) { const y = (item().on === null ? item() : S.items[item().on]).at.y; S.items = S.items.map(t => t.on === null ? { ...t, at: { ...t.at, y } } : t); } }, () => { layout(); syncPlace(); goTo(S.view); refocus(); });
$('leanOn').onclick = () => {
  const [a, h] = pair(S.items, chosen); change(() => {
    const it = S.items[a]; S.pin = null; edit({ on: it.on === null ? h : null, at: { ...ZERO, size: it.at.size, x: it.on === null ? .8 : 0 } }, a); if (it.on !== null) return;
    // Something has to carry the weight, so a floating pair comes down to the floor.
    chosen = a; if (standOf() === 'float') { S.stand = 'floor'; S.items = S.items.map(t => ({ ...t, at: { ...t.at, y: 0 } })); }
  }, () => { layout(); sync(); goTo(S.view); refocus(); });
};

/* ---------- several objects ---------- */
const copyOf = (t, k = t.kind) => newItem(k, { fin: { ...t.fin }, pose: t.pose });
// Pause the videos that are no longer on any object.
function quiet(were) { const on = videos(); were.forEach(v => on.includes(v) || v.pause()); }
function addItem() {
  if (S.items.length >= MOST) return;
  change(() => { S.items = [...S.items, copyOf(item())]; art = art.slice(0, S.items.length - 1); chosen = S.items.length - 1; S.pin = null; if (!['block', 'round'].includes(standOf())) { S.level = true; const y = S.items[0].at.y; S.items = S.items.map(t => t.on === null ? { ...t, at: { ...t.at, y } } : t); } }, () => { rebuild(); sync(); goTo(S.view); refocus(); });
  show('device'); say(`Object ${chosen + 1} added. Pick what it is, then give it its own image.`);
}
function dropItem(i) {
  aims.forEach(a => { a.i = a.i === i ? -1 : a.i > i ? a.i - 1 : a.i; });
  change(() => { const were = videos(); S.items = S.items.filter((t, j) => j !== i).map(t => t.on === null ? t : { ...t, on: t.on === i ? S.items.length : t.on > i ? t.on - 1 : t.on }); art = [0, 1, 2].filter(j => j !== i).map(j => art[j]); chosen = Math.max(0, Math.min(i, S.items.length - 1)); S.pin = null; quiet(were); }, () => { rebuild(); sync(); goTo(S.view); refocus(); });
}
function syncItems() {
  const box = $('count'), focused = box.contains(document.activeElement);
  box.replaceChildren(...(many() ? S.items.map((t, i) => { const b = button(i, i + 1, () => choose(i)); b.setAttribute('aria-label', `Object ${i + 1}, ${KINDS[t.kind]}`); b.setAttribute('aria-pressed', i === chosen); return b; }) : []));
  box.hidden = $('fewer').hidden = !many(); $('fewer').setAttribute('aria-label', `Remove object ${chosen + 1}`); $('add').hidden = S.items.length >= MOST; $('add').lastElementChild.hidden = many(); if (focused) box.children[chosen]?.focus({ preventScroll: true });
}
$('add').onclick = $('more').onclick = addItem; $('fewer').onclick = () => dropItem(chosen);
$('match').onclick = () => { const v = longest(); base = null; if (v) change(() => setLength(matchLength(v))); };
$('clipPlay').onclick = () => { const v = longest(); if (!v) return; if (playing) { parked = v.currentTime; stop(); } else parked = parked === null ? v.currentTime : null; roll(); };
$('clipAt').oninput = e => { const v = longest(); if (!v) return; stop(); scrubbing = true; videos().forEach(q => q.pause()); cue(Math.min(e.target.value * v.duration, v.duration - .05)); };
$('clipAt').onchange = () => { scrubbing = false; if (parked !== null) parked = longest()?.currentTime ?? 0; roll(); };
$('home').onclick = () => change(() => { S.items = S.items.map(t => ({ ...t, on: null, at: { ...ZERO } })); S.pin = null; }, () => { layout(); sync(); goTo(S.view); refocus(); });
// Keep the move handles, and the ring that shows where focus is, on their objects.
const spot = new THREE.Vector3(); let ringUntil = 0;
function marks() {
  const place = (tab === 'place' || (tab === 'device' && many())) && !playing; if (!place && !ringUntil && pins[0].hidden) return; $('pins').className = tab === 'place' ? '' : 'nums'; const H = canvas.clientHeight; st.aim(live(), frame);
  const taken = []; pins.forEach((b, i) => { const g = st.root.children[i]; b.hidden = !place || !g; if (b.hidden) return; const { low, deep } = st.stands.items[i].userData; spot.subVectors(ctl.object.position, g.position).setY(0).setLength(deep / 2).add(g.position); spot.y += low; spot.project(st.cam); spot.y -= 56 / H;
    // Markers that would cover each other move apart sideways.
    let x = clamp((spot.x + 1) / 2 * innerWidth, 26, innerWidth - 26); const y = clamp((1 - spot.y) / 2 * H, 90, H - (sideways.matches ? 86 : 60)), wide = tab === 'place' ? 46 : 32; for (const [tx, ty] of taken) if (Math.hypot(x - tx, y - ty) < wide) x = tx + Math.sqrt(wide * wide - (y - ty) ** 2) * (tx > innerWidth - 80 ? -1 : 1); taken.push([x, y]);
    b.style.transform = `translate(${x}px,${y}px)${tab === 'place' ? '' : ' scale(.68)'}`; b.setAttribute('aria-pressed', i === chosen); });
  if (ringUntil) { spot.copy(focus).project(st.cam); $('ring').style.transform = `translate(${(spot.x + 1) / 2 * innerWidth}px,${(1 - spot.y) / 2 * H}px)`; if (performance.now() > ringUntil || playing) { ringUntil = 0; $('ring').hidden = true; } }
}
function focusOn(h) { stop(); remember(); focus.copy(h.point); S.pin = which(h.object); S.view = liveView(); $('ring').hidden = true; $('ring').hidden = false; ringUntil = performance.now() + 1600; if (S.soft === 'off') S.soft = 'depth'; sync(); }
for (const id of ['angle', 'mm', 'blur', 'secs']) { for (const e of ['pointerdown', 'keydown']) $(id).addEventListener(e, () => { base = null; remember(); }); $(id).oninput = e => { stop(); if (id === 'secs') setLength(+e.target.value); else S[id] = +e.target.value; sync(); if (id === 'mm') goTo(S.view); }; }
const TABS = { device: 'Object', print: 'Print', place: 'Place', scene: 'Scene', camera: 'Camera', motion: 'Motion' };
// The Print tab is only there for clothing. Sizes are real: metres on the garment's own pattern.
function syncPrint() {
  const on = isGarment(kind()), p = S.print[S.side]; $('tabs').querySelector('[data-v=print]').hidden = !on; if (!on) { if (tab === 'print') show('device'); return; }
  press($('side'), S.side); press($('spot'), Object.keys(SPOTS).find(k => ['x', 'y', 'w'].every(q => SPOTS[k][1][q] === p[q])) || ''); $('unprint').hidden = !prints[S.side];
  // A tall design runs out of cloth before it reaches the chosen width, so show the width it really prints at.
  const own = printOf(S.side), most = own ? widest(kind(), S.side, ratio(own)) : Infinity, w = Math.min(p.w, most); $('printW').max = Math.max(5, Math.min(44, Math.ceil(most * 100)));
  for (const [id, v, text] of [['printW', w * 100, `${Math.round(w * 100)} cm`], ['printY', p.y * 100, `${Math.round(p.y * 100)} cm`]]) { const e = $(id); e.value = v; e.style.setProperty('--p', (v - e.min) / (e.max - e.min) * 100 + '%'); e.nextElementSibling.textContent = text; }
}
const setPrint = p => { S.print = { ...S.print, [S.side]: { ...S.print[S.side], ...p } }; };
options($('side'), { front: 'Front', back: 'Back' }, v => { if (v !== S.side) change(() => { S.side = v; look(v); }); });
options($('spot'), names(SPOTS), v => change(() => setPrint(SPOTS[v][1]), rebuild));
for (const [id, q] of [['printW', 'w'], ['printY', 'y']]) { $(id).addEventListener('pointerdown', () => remember()); $(id).addEventListener('keydown', () => remember()); $(id).oninput = e => { stop(); setPrint({ [q]: +e.target.value / 100 }); sync(); st.root.children.forEach(g => isGarment(g.userData.kind) && movePrints(g, g.userData.kind, S.print)); }; }
$('unprint').onclick = () => { remember(); prints[S.side]?.pause?.(); prints[S.side] = null; stop(); sync(); rebuild(); };
function show(k) { tab = k; for (const b of $('tabs').children) { const on = b.dataset.v === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; } for (const p of Object.keys(TABS)) $('pane-' + p).hidden = p !== k; if (k === 'motion') shots(); if (k === 'scene') showPart(); if (k === 'place') showPlace(); dirty(); }
options($('tabs'), TABS, show); for (const b of $('tabs').children) { b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'pane-' + b.dataset.v); }
$('tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const l = [...$('tabs').children].filter(b => !b.hidden), n = l[(l.findIndex(b => b.dataset.v === tab) + d + l.length) % l.length]; show(n.dataset.v); n.focus(); };
// Views saved for a hand-made camera move.
// leg: the stretch being timed, counted from 1, or 0 for the length of the whole film.
let leg = 0;
function timing() {
  const own = S.move === 'own', list = own ? legs() : []; if (leg > list.length) leg = 0;
  $('lengthRow').hidden = !!leg; $('legRow').hidden = !leg; $('auto').hidden = !(own && timed());
  document.querySelectorAll('#shots .leg').forEach((b, i) => { if (i >= list.length) return; const on = leg === i + 1; b.firstChild.textContent = list[i] + ' s'; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `View ${i + 1} to ${i + 2}, ${list[i]} seconds`); });
  if (!leg) return; const e = $('leg'), x = list[leg - 1]; e.max = Math.max(8, x); e.value = x; e.style.setProperty('--p', (x - e.min) / (e.max - e.min) * 100 + '%'); e.nextElementSibling.textContent = x + ' s'; $('legName').textContent = `View ${leg} to ${leg + 1}`; $('total').textContent = `Total ${S.secs} s`;
}
function pickLeg(i) { leg = leg === i ? 0 : i; sync(); }
for (const e of ['pointerdown', 'keydown']) $('leg').addEventListener(e, () => remember());
// The others keep the seconds they show, so the film gets longer or shorter by what you change here.
$('leg').oninput = e => { stop(); const own = timed(), list = legs().map((x, i) => x || (own ? S.shots[i + 1].secs : .2)); list[leg - 1] = +e.target.value; setLegs(list); sync(); };
$('total').onclick = () => { leg = 0; sync(); $('secs').focus({ preventScroll: true }); };
$('auto').onclick = () => change(() => S.shots = S.shots.map(({ secs, ...v }) => v), shots);
function shots() {
  if (S.move !== 'own') return; const a = FORMATS[S.format][1], w = Math.round(104 * a), W = st.w, H = st.h; if (!busy && S.shots.length) { st.size(w * 2, 208); pose(); for (const v of S.shots) { st.aim(viewOf(v)); for (let i = 0; i < 6; i++) st.sample(i); st.present(); const c = v.img = document.createElement('canvas'); c.width = w; c.height = 104; c.getContext('2d').drawImage(canvas, 0, 0, w, 104); } st.size(W, H); st.aim(live(), frame); for (let i = 0; i < 12; i++) st.sample(i); st.present(); }
  $('shots').replaceChildren(...S.shots.map((v, i) => { const d = document.createElement('div'), b = document.createElement('button'), x = document.createElement('button'), m = document.createElement('b'); d.className = 'shot'; b.type = x.type = 'button'; b.setAttribute('aria-label', `Go to view ${i + 1}`); if (v.img) b.append(v.img); b.onclick = () => { stop(); goTo(v); }; m.textContent = '×'; x.className = 'del'; x.append(m); x.setAttribute('aria-label', `Remove view ${i + 1}`); x.onclick = () => change(() => { const own = timed(), list = S.shots.filter((_, j) => j !== i); S.shots = list; leg = 0; if (own && list.length > 1) S.secs = tenth(list.slice(1).reduce((a, q) => a + q.secs, 0)); }, shots); d.append(b, x);
    if (i) { const s = document.createElement('button'); s.type = 'button'; s.className = 'leg'; s.append(document.createElement('span')); s.onclick = () => pickLeg(i); d.append(s); } return d; }));
  // Tall films have narrow pictures, so they stand further apart to leave room for the seconds.
  const space = Math.max(8, 50 - 52 * a) + 'px'; $('shots').style.gap = space; $('shots').style.setProperty('--gap', space); timing();
  $('shots').hidden = !S.shots.length; $('addShot').disabled = S.shots.length > 7; $('addShot').textContent = S.shots.length ? 'Add this view' : 'Start with this view';
}
$('addShot').onclick = () => { change(() => { const v = bare(S.view); if (timed()) { v.secs = tenth(clamp(reach(S.shots, S.secs, v), .5, 4)); S.secs = tenth(S.secs + v.secs); } S.shots = [...S.shots, v]; }, shots); if (S.shots.length === 1) say('Now drag to another angle and add it too.'); };

/* ---------- input ---------- */
const file = $('file'), all = file.accept; 
// iPhones and iPads don't know what a GLB is and grey it out, so there the 3D model picker shows every file.
const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), GLB = apple ? '' : '.glb,model/gltf-binary';
function openPicker(only) { file.accept = only ?? (kind() === 'logo' ? '.svg,image/svg+xml' : kind() === 'model' && !surface ? GLB : all); file.click(); }
$('pick').onclick = () => openPicker(); file.onchange = () => { const f = [...file.files]; file.value = ''; if (f.length) addFiles(f); };
let depth = 0; addEventListener('dragenter', e => { e.preventDefault(); depth++; $('drop').hidden = false; }); addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; $('drop').hidden = true; } }); addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); depth = 0; $('drop').hidden = true; if (!busy && !playing) { const h = cast(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / canvas.clientHeight * 2); if (h) choose(which(h.object)); } if (!busy) addFiles([...e.dataTransfer.files]); });
addEventListener('paste', e => { if (!busy && e.clipboardData?.files.length) addFiles([...e.clipboardData.files]); });
let before = null, down = [0, 0], halted = null;
// Dragging during a film carries on from that moment. A tap just stops it and goes back to the chosen view.
ctl.addEventListener('start', () => { halted = null; if (playing) { const v = filmView(playing, t / S.secs), keep = S.view; stop(); goTo(v); S.view = halted = keep; } before = snap(); });
ctl.addEventListener('change', () => { if (lock) return; if (before) remember(before); before = null; S.preset = ''; press($('angles'), ''); S.view = liveView(); settle = 0; dirty(); });
ctl.addEventListener('end', () => { if (halted && before) goTo(halted); refocus(); keepUp(24); });
canvas.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
canvas.addEventListener('click', e => {
  if (halted) { halted = null; return; }
  if (playing || tab === 'place' || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const h = cast(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / canvas.clientHeight * 2); if (!h) return;
  if (tab === 'scene' && part3 === 'focus') { focusOn(h); return; }
  const i = which(h.object); choose(i);
  if (kind() === 'model') { const list = [], src = []; st.root.children[i].traverse(o => o.isMesh && list.push(o)); model.traverse(o => o.isMesh && src.push(o)); surface = src[list.indexOf(h.object)]; sync(); say('Part selected. Now add your image.'); }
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
  if (!(p && MOODS[p.mood] && FORMATS[p.format] && MOVES[p.move] && p.view?.t)) return null;
  // Drafts from before each object had its own settings: up to three of one kind, alike.
  if (!p.items) { const { kind, count, fin, pose, at, ...others } = p, floats = p.stand === 'float' || (p.stand === 'auto' && !GROUNDED[kind]); p = { ...others, level: false, items: Array.from({ length: clamp(count || 1, 1, MOST) }, (_, i) => { const [x = 0, y = 0, z = 0, turn = 0] = at?.[i] || []; return newItem(kind, { fin: fin || {}, pose: pose || 'up', at: { ...ZERO, x, y: floats ? y : 0, z, turn } }); }) }; }
  if (!Array.isArray(p.items) || !p.items.length || !p.items.every(t => KINDS[t?.kind])) return null;
  p.items = tidy(p.items.slice(0, MOST).map(t => newItem(t.kind, { fin: t.fin || {}, pose: POSES[t.pose] ? t.pose : 'up', on: Number.isInteger(t.on) ? t.on : null, at: Object.fromEntries(Object.entries(ZERO).map(([k, v]) => [k, Number.isFinite(t.at?.[k]) ? t.at[k] : v])) })));
  p = { ...JSON.parse(FRESH), ...p }; if (!known(p.back)) p.back = '#f0f0f2'; if (p.stand !== 'auto' && !STANDS[p.stand]) p.stand = 'auto'; if (!FOCUS[p.soft]) p.soft = 'depth'; return p;
}
const meshes = m => { const l = []; m?.traverse(o => o.isMesh && l.push(o)); return l; };
// Everything needed to carry on later: the settings and every added file, also the ones not on show right now.
function capture() {
  stop(); still(); const at = framed(), k = Math.min(1, 480 / Math.max(at[2], at[3])), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(at[2] * k)); c.height = Math.max(1, Math.round(at[3] * k)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(canvas, ...at, 0, 0, c.width, c.height);
  const pack1 = m => m ? { file: origin.get(m), video: m instanceof HTMLVideoElement } : null;
  return { thumb: c.toDataURL('image/jpeg', .85), work: { p: pack(), art: Array.from(art, pack1), front: pack1(prints.front), back: pack1(prints.back), ownPrints, logo: ownLogo ? origin.get(logoArt) : null, model: model && origin.get(model), skin: meshes(model).map((m, i) => m.userData.art ? { i, ...pack1(m.material.map.image) } : null).filter(Boolean) } };
}
// All files are read before anything changes, so a draft that can't be opened leaves the current work alone.
async function openDraft(w, { id }) {
  const old = JSON.parse(w.p), p = accept(old), loaded = []; if (!p) throw new Error('settings');
  const load = async q => { if (!q) return null; const m = await (q.video ? loadVideo : loadImage)(q.file); origin.set(m, q.file); loaded.push(m); return m; };
  try {
    await Promise.all(p.items.map(t => readyGarment(t.kind))); const next = { p: JSON.stringify(p), art: [], ownPrints: w.ownPrints, ownLogo: !!w.logo, logoArt: parseLogo(w.logo ? await w.logo.text() : logoSVG), model: null, skin: [], draft: id, chosen: 0 };
    if (w.logo) origin.set(next.logoArt, w.logo); for (const q of w.art) next.art.push(q ? onWhite(await load(q)) : undefined); if (!old.items && next.art.length) next.art = p.items.map((_, i) => next.art[i % next.art.length]); next.front = await load(w.front); next.back = await load(w.back);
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
  st.sample(0); st.present(); pace.measure(8, n => { for (let i = 1; i <= n; i++) st.sample(i); }, drained); st.present(); marks();
}
// The screen's beat, from a few empty ticks while the loading screen is still up.
const listen = () => Promise.race([wait(400), new Promise(done => { let i = 0; const step = now => { pace.tick(now, true); if (++i < 16) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); })]);
// Every load starts from the defaults. saved is only given when the page is swapped for a newer version while open.
async function start(saved) {
  try { localStorage.removeItem('motioncrate-look-2'); } catch {}
  await Promise.race([Promise.all(['700 40px Inter', '500 40px Inter'].map(f => document.fonts.load(f))).catch(() => {}), wait(2000)]);
  try { const p = typeof saved === 'string' && accept(JSON.parse(saved)); if (p) { Object.assign(S, p); S.items = S.items.map(t => t.kind === 'model' ? { ...t, kind: 'iphone' } : t); await Promise.all(S.items.map(t => readyGarment(t.kind))); } else saved = null; } catch { saved = null; S.items = [newItem('iphone')]; }
  show('device'); sync(); rebuild(); fit(); if (S.view) goTo(S.view); else look('left');
  // The opening film starts on its first picture, drawn before the loading screen goes, so the final view never shows first.
  const film = !calm && !saved; if (film) play(); first(film); await listen(); $('loading').hidden = true;
  new ResizeObserver(() => { if (!busy) { fit(); dirty(); } }).observe(document.body); last = performance.now(); requestAnimationFrame(tick);
  window.claude?.hot?.snapshot?.(pack);
}
window.mc = { S, st, pace, layout, choose, capture, openDraft, accept, videos, art: () => art, ctl, pose, look, marks, refocus, frames, filmView, viewOf, live, presetView, hold: v => hold = v, frame: () => frame, stop, goTo, rebuild, sync, fit, show, shots, addFiles, build, FINISHES, sampleFor, texture, readyGarment, prints, THREE };
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start();
