import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Studio, MOODS } from './studio.js';
import { build, parseLogo, FINISHES } from './objects.js';
import { isGarment, readyGarment, printTexture, SPOTS } from './garments.js';
import { phoneArt, padArt, watchArt, wideArt, printArt, logoSVG } from './art.js';

const $ = id => document.getElementById(id), D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wait = (ms = 0) => new Promise(r => setTimeout(r, ms));
const KINDS = { iphone: 'iPhone', ipad: 'iPad', macbook: 'MacBook', imac: 'iMac', watch: 'Watch', tee: 'T-shirt', crew: 'Sweatshirt', hoodie: 'Hoodie', panel: 'Image', logo: 'Logo', model: '3D model' };
const GROUNDED = { macbook: 1, imac: 1 };
const BACKS = { '#f0f0f2': 'Light grey', '#ffffff': 'White', '#e9dfd2': 'Sand', '#f6c9d4': 'Pink', '#ffcf33': 'Yellow', '#ff6a3d': 'Orange', '#a9d3f2': 'Sky', '#1f5eff': 'Blue', '#1f7a4d': 'Green', '#5a2338': 'Wine', '#1b2a5c': 'Navy', '#17181b': 'Black' };
const FORMATS = { '16:9': ['Wide', 16 / 9], '1:1': ['Square', 1], '4:5': ['Portrait', 4 / 5], '9:16': ['Story', 9 / 16] };
// A view is an angle around, an angle from above, a distance, and a look-at point, all relative to the object's size.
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
const S = { kind: 'iphone', fin: {}, count: 1, back: '#f0f0f2', mood: 'studio', angle: 0, mm: 60, blur: 14, move: 'reveal', format: innerWidth < innerHeight ? '4:5' : '16:9', secs: 6, view: null, preset: 'left', shots: [], side: 'front', print: { front: { ...SPOTS.centre[1] }, back: { ...SPOTS.large[1] } } };
const finishOf = k => FINISHES[k][S.fin[k]] || (isGarment(k) && S.fin[k]?.[0] === '#') ? S.fin[k] : Object.keys(FINISHES[k])[0];

const canvas = $('view'), st = new Studio(canvas), ctl = new OrbitControls(new THREE.PerspectiveCamera(), canvas);
ctl.enableDamping = false; ctl.maxPolarAngle = 100 * D; ctl.zoomSpeed = .7;
let art = [], prints = {}, samples = {}, logoArt = parseLogo(logoSVG), ownLogo = false, model = null, surface = null, size = 2, frame = { hf: 1, y: 0 }, tab = 'device';
let focus = new THREE.Vector3(), lock = false, playing = false, t = 0, busy = false, cancelled = false, past = [], cost = 16, hold = false, loops = 0;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let toastT; function say(s) { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 4800); }

/* ---------- content ---------- */
function texture(src) {
  const x = src instanceof HTMLVideoElement ? new THREE.VideoTexture(src) : new THREE.CanvasTexture(src);
  x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = st.r.capabilities.getMaxAnisotropy(); x.needsUpdate = true; return x;
}
const sampleFor = (kind, i) => kind === 'iphone' ? phoneArt(i) : kind === 'ipad' ? padArt() : kind === 'watch' ? watchArt() : wideArt();
const ratio = s => (s.videoWidth || s.width) / (s.videoHeight || s.height);
// Clothing shows the sample prints until you add your own to either side.
const printOf = side => prints.front || prints.back ? prints[side] : samples[side] ||= printArt(side);
const printTex = side => { const p = printOf(side); return p && printTexture(p, st.r.capabilities.getMaxAnisotropy()); };
function rebuild() {
  st.root.traverse(o => { if (o.isMesh) { if (S.kind !== 'model' && !o.userData.shared) o.geometry.dispose(); o.material.emissiveMap?.dispose(); o.material.userData.prints?.forEach(t => t?.dispose()); } });
  st.root.clear(); const made = [];
  for (let i = 0; i < S.count; i++) {
    // A pair of garments shows the front of one and the back of the other.
    if (isGarment(S.kind)) { made.push(build(S.kind, { finish: finishOf(S.kind), front: printTex('front'), back: printTex('back'), print: S.print, flip: i % 2 === 1 })); continue; }
    const src = art.length ? art[i % art.length] : sampleFor(S.kind, i);
    // A wide design turns a phone or tablet on its side.
    const turned = art.length > 0 && ratio(src) > 1.15 && (S.kind === 'iphone' || S.kind === 'ipad');
    made.push(build(S.kind, { tex: texture(src), finish: finishOf(S.kind), backdrop: S.back, shapes: logoArt, source: model, turned }));
  }
  const w = Math.max(...made.map(m => m.w)), h = Math.max(...made.map(m => m.h)), gap = w * (S.kind === 'iphone' ? 1.22 : 1.09);
  made.forEach((m, i) => { const x = i - (S.count - 1) / 2, side = Math.abs(x); m.group.position.set(x * gap, 0, -side * side * .45); m.group.rotation.y = -x * 16 * D; Object.assign(m.group.userData, { rest: m.group.position.clone(), turn: m.group.rotation.y, i }); st.root.add(m.group); });
  const total = gap * (S.count - 1) + w; size = Math.max(h, total / (FORMATS[S.format][1] * 1.05), .9);
  ctl.minDistance = size * .5; ctl.maxDistance = size * 14; st.floor.position.y = made[0].floor ?? -h / 2 - .16; dirty();
}
// The uploaded videos on show now: on a model's parts, or on the screens.
function videos() { const on = []; if (S.kind === 'model') model?.traverse(o => o.userData.art && on.push(o.material.map.image)); else if (isGarment(S.kind)) on.push(...Object.values(prints).filter(Boolean)); else on.push(...art); return on.filter(v => v.videoWidth); }
const loadImage = f => new Promise((ok, no) => { const im = new Image(), u = URL.createObjectURL(f); im.onload = () => { const W = im.width || 1600, H = im.height || 1200, k = Math.min(f.type.includes('svg') ? 2400 / Math.max(W, H) : 1, 4096 / Math.max(W, H)), c = document.createElement('canvas'); c.width = Math.max(1, W * k); c.height = Math.max(1, H * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c); }; im.onerror = no; im.src = u; });
const loadVideo = f => new Promise((ok, no) => { const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto' }); v.onloadeddata = () => { v.play().catch(() => {}); ok(v); }; v.onerror = no; v.src = URL.createObjectURL(f); });
async function addFiles(files) {
  const media = []; let kind = S.kind;
  for (const f of files) {
    const n = f.name.toLowerCase(), svg = n.endsWith('.svg') || f.type === 'image/svg+xml';
    try {
      if (n.endsWith('.glb')) { const buf = await f.arrayBuffer(), next = (await new GLTFLoader().parseAsync(buf, '')).scene; model?.traverse(o => o.userData.art && o.material.map.image.pause?.()); model = next; surface = null; kind = 'model'; }
      else if (svg && S.kind === 'logo') { logoArt = parseLogo(await f.text()); ownLogo = true; }
      else media.push(f.type.startsWith('video/') || n.endsWith('.mov') ? await loadVideo(f) : await loadImage(f));
    } catch { say(n.endsWith('.glb') ? "Couldn't open that model. Export it as a GLB without Draco compression." : svg ? "Couldn't find filled shapes in that SVG. Convert text and strokes to outlines first." : `Couldn't open ${f.name}. Try a JPG, PNG or MP4.`); }
  }
  stop(); if (media.length) $('toast').hidden = true;
  if (media.length && S.kind === 'model' && kind === 'model' && surface) {
    if (surface.userData.art) surface.material.map.image.pause?.(); const x = texture(media[0]); x.flipY = false; surface.material = new THREE.MeshPhysicalMaterial({ map: x, roughness: .45, side: THREE.DoubleSide }); surface.userData.art = true;
  } else if (media.length && isGarment(kind)) {
    // Two files at once fill the front and the back.
    const sides = media.length > 1 ? ['front', 'back'] : [S.side]; sides.forEach((s, i) => { prints[s]?.pause?.(); prints[s] = media[i]; });
  } else if (media.length) {
    art.forEach(a => a.pause?.()); art = media.slice(0, 3); if (kind === 'logo' || kind === 'model') kind = 'panel'; if (art.length > 1) { remember(); S.count = art.length; }
  }
  if (kind !== S.kind) { remember(); S.kind = kind; if (kind === 'model') { S.count = 1; say('Tap any part of your model, then add an image to it.'); } }
  sync(); rebuild(); goTo(S.view);
}

/* ---------- camera ---------- */
const baseR = () => size * .5 * 1.4 * S.mm / 12;
const presetView = k => { const [, th, ph, z, p = [0, 0, 0]] = ANGLES[k]; return { th: th * D, ph: ph * D, z, t: p, f: [p[0], p[1], .03] }; };
function viewOf(v) { const g = new THREE.Vector3(...v.t).multiplyScalar(size); return { pos: new THREE.Vector3().setFromSphericalCoords(baseR() * v.z, clamp(v.ph, .02, 1.75), v.th).add(g), target: g, focus: new THREE.Vector3(...v.f).multiplyScalar(size), mm: S.mm, blur: S.blur / 100 }; }
function liveView() {
  const s = new THREE.Spherical().setFromVector3(ctl.object.position.clone().sub(ctl.target)), near = S.view.th; let th = s.theta;
  while (th - near > Math.PI) th -= 2 * Math.PI; while (near - th > Math.PI) th += 2 * Math.PI;
  return { th, ph: s.phi, z: s.radius / baseR(), t: ctl.target.toArray().map(v => v / size), f: focus.toArray().map(v => v / size) };
}
function goTo(v) { const p = viewOf(v); ctl.object.position.copy(p.pos); ctl.target.copy(p.target); focus.copy(p.focus); lock = true; ctl.update(); lock = false; S.view = v; dirty(); }
function frames() {
  if (S.move === 'own') return S.shots.length ? S.shots : [S.view]; const v = S.view;
  return MOVES[S.move][2].map(([a, b, k, o = [0, 0, 0]]) => ({ th: v.th + a * D, ph: clamp(v.ph + b * D, .3, 1.7), z: v.z * k, t: v.t.map((x, i) => x + o[i]), f: v.f.map((x, i) => x + o[i]) }));
}
const cr = (a, b, c, d, u) => .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
function filmView(F, u) {
  const n = F.length; if (n === 1) return F[0];
  u = clamp(u, 0, 1); const e = u * u * u * (u * (6 * u - 15) + 10), x = e * (n - 1), i = Math.min(n - 2, Math.floor(x)), k = x - i;
  // Extend past both ends so a two-view move stays a straight, even glide.
  const get = (p, j) => { const v = m => j === undefined ? F[m][p] : F[m][p][j], b = v(i), c = v(i + 1); return cr(i ? v(i - 1) : 2 * b - c, b, c, i + 2 < n ? v(i + 2) : 2 * c - b, k); };
  return { th: get('th'), ph: get('ph'), z: Math.max(.2, get('z')), t: [0, 1, 2].map(j => get('t', j)), f: [0, 1, 2].map(j => get('f', j)) };
}
function pose(u) {
  st.root.children.forEach(g => {
    const { rest, turn, i } = g.userData, a = (u + i * .18) * 2 * Math.PI; g.position.copy(rest); g.rotation.set(0, turn, 0);
    if (!GROUNDED[S.kind]) { g.position.y += Math.sin(a) * .035; g.rotation.x = Math.sin(a + 1) * .02; g.rotation.z = Math.cos(a) * .014; }
    if (S.move === 'spin' && playing | busy) g.rotation.y += u * 2 * Math.PI;
  });
}
const live = () => ({ pos: ctl.object.position, target: ctl.target, focus, mm: S.mm, blur: S.blur / 100 });
function cast(x, y) { const r = new THREE.Raycaster(); st.aim(live(), frame); r.setFromCamera(new THREE.Vector2(x, y), st.cam); return r.intersectObjects(st.root.children, true)[0]; }

/* ---------- drawing ---------- */
function dirty() { st.n = 0; }
// The canvas fills the window. The exported frame sits in the clear space between the header and the dock.
function fit() {
  const W = innerWidth, H = canvas.clientHeight || innerHeight, dock = H - $('dock').getBoundingClientRect().top; document.documentElement.style.setProperty('--dock', dock + 'px');
  const top = 64, room = Math.max(90, H - dock - 70 - top), a = FORMATS[S.format][1], w = Math.min(W - 32, room * a), h = w / a, cy = top + room / 2; frame = { hf: h / H, y: 1 - 2 * cy / H };
  Object.assign($('guide').style, { left: (W - w) / 2 + 'px', top: cy - h / 2 + 'px', width: w + 'px', height: h + 'px' });
  if (busy) return; let k = Math.min(devicePixelRatio || 1, 2); k = Math.min(k, Math.sqrt((matchMedia('(pointer:coarse)').matches ? 1.3e6 : 1.9e6) / (W * H))); st.size(W * k, H * k);
}
let last = performance.now();
function tick(now) {
  if (!hold) requestAnimationFrame(tick);
  const dt = Math.min(.1, (now - last) / 1000); last = now; if (busy) return;
  if (playing) {
    t += dt; if (t >= S.secs) { if (loops-- > 0) t = 0; else { stop(); return; } }
    const n = clamp(Math.floor(13 / cost), 1, 10), t0 = performance.now(), u = t / S.secs; pose(u); st.aim(viewOf(filmView(playing, u)), frame);
    for (let i = 0; i < n; i++) st.sample(i); st.present(); meter(t0, n, dt); $('play').style.setProperty('--t', u * 100 + '%');
  } else {
    if (videos().some(v => !v.paused)) dirty();
    if (st.n < 96) { pose(.2); st.aim(live(), frame); const t0 = performance.now(), n = st.n ? 2 : clamp(Math.floor(10 / cost), 1, 6); for (let i = 0; i < n; i++) st.sample(st.n); st.present(); if (st.n < 90) meter(t0, n, dt); }
  }
}
// Rough cost of one render in ms, from how long whole frames take. Keeps slow machines responsive.
function meter(t0, n, dt) { const cpu = (performance.now() - t0) / n, wall = dt * 1000 > 24 ? dt * 1000 / n : 0; cost += (clamp(Math.max(cpu, wall), 1, 60) - cost) * .12; }
function icon(on) { $('playIcon').setAttribute('d', on ? 'M7 7h10v10H7z' : 'M8 5v14l11-7z'); $('play').setAttribute('aria-label', on ? 'Stop film' : 'Play film'); }
function play(n = 0) { playing = frames(); t = 0; loops = n; icon(true); }
function stop() { if (!playing) return; playing = false; dirty(); $('play').style.setProperty('--t', '0%'); icon(false); }

/* ---------- state ---------- */
const pack = () => JSON.stringify({ ...S, shots: S.shots.map(({ img, ...v }) => v) });
function remember() { const p = pack(); if (past.at(-1) !== p) past.push(p); if (past.length > 60) past.shift(); $('undo').disabled = false; }
function restore(p) { Object.assign(S, JSON.parse(p)); if (S.kind === 'model' && !model) S.kind = 'iphone'; if (!isGarment(S.kind) && tab === 'print') show('device'); sync(); rebuild(); fit(); goTo(S.view); shots(); }
const press = (box, v) => { for (const b of box.children) if (b.dataset.v !== undefined) b.setAttribute('aria-pressed', b.dataset.v === String(v)); };
function sync() {
  const root = document.documentElement, c = new THREE.Color(S.back), lum = .2126 * c.r + .7152 * c.g + .0722 * c.b;
  root.style.setProperty('--stage', Studio.edge(S.back)); root.style.setProperty('--on', lum > .2 ? '#1d1d1f' : '#fff');
  st.backdrop(S.back); st.mood(S.mood, S.angle); st.show.uniforms.grain.value = 0;
  press($('things'), S.kind); press($('count'), S.count); press($('backdrop'), S.back); press($('mood'), S.mood); press($('angles'), S.preset); press($('move'), S.move); document.querySelectorAll('[data-set=format]').forEach(b => press(b, S.format));
  const fs = FINISHES[S.kind], cur = finishOf(S.kind); $('finish').replaceChildren(...Object.entries(fs).map(([k, f]) => dot(k, f.name, f.dot, () => { if (k !== finishOf(S.kind)) change(() => S.fin = { ...S.fin, [S.kind]: k }, rebuild); }))); if (isGarment(S.kind)) $('finish').append(anyColour(cur[0] === '#' ? cur : '#7a5cff', cur[0] === '#', c => { S.fin = { ...S.fin, [S.kind]: c }; $('finishName').textContent = 'Your colour'; rebuild(); }, sync)); press($('finish'), cur); $('finishName').textContent = fs[cur]?.name || 'Your colour'; syncPrint();
  $('count').hidden = S.kind === 'model';
  for (const id of ['angle', 'mm', 'blur', 'secs']) { const e = $(id); e.value = S[id]; e.style.setProperty('--p', (S[id] - e.min) / (e.max - e.min) * 100 + '%'); } $('secs').nextElementSibling.textContent = S.secs + ' s'; $('mm').setAttribute('aria-valuetext', S.mm + ' millimetres');
  const own = S.move === 'own'; $('own').hidden = !own; $('moveNote').hidden = own; $('moveNote').textContent = MOVES[S.move][1];
  const has = S.kind === 'logo' ? ownLogo : S.kind === 'model' ? !!model : isGarment(S.kind) ? !!prints[S.side] : art.length > 0; $('pick').dataset.has = has;
  $('pick').textContent = S.kind === 'logo' ? (has ? 'Change logo' : 'Add your logo') : S.kind === 'model' ? (surface ? 'Add an image to this part' : 'Change model') : isGarment(S.kind) ? `${has ? 'Change' : 'Add'} ${S.side} design` : has ? 'Change design' : 'Add your design';
  $('guide').hidden = tab !== 'camera'; dirty(); try { localStorage.setItem('motioncrate-look-2', pack()); } catch {}
}
function change(edit, after) { stop(); $('toast').hidden = true; const f = document.activeElement?.dataset?.v; remember(); edit(); sync(); after?.(); if (f && !document.activeElement?.dataset?.v) $('finish').querySelector(`[data-v="${f}"]`)?.focus({ preventScroll: true }); }

/* ---------- controls ---------- */
function button(v, name, on) { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = v; b.textContent = name; b.onclick = on; return b; }
function dot(v, name, fill, on) { const b = button(v, '', on), i = document.createElement('i'); i.style.background = fill; b.append(i); b.setAttribute('aria-label', name); b.title = name; return b; }
function anyColour(value, on, input, done) { const l = document.createElement('label'), i = document.createElement('input'), d = document.createElement('i'); d.style.background = on ? value : 'conic-gradient(#ff5a4a,#ffd31f,#3dbb6c,#28a7ff,#7a5cff,#ff5a4a)'; if (on) l.dataset.on = ''; i.type = 'color'; i.value = value; i.setAttribute('aria-label', 'Any colour'); i.onclick = remember; i.oninput = () => input(i.value); i.onchange = done; l.append(d, i); return l; }
const options = (box, map, on) => box.append(...Object.entries(map).map(([v, name]) => button(v, name, () => on(v))));
const names = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.name || v[0]]));
for (const [k, name] of Object.entries(KINDS)) {
  const b = button(k, name, async () => { if (isGarment(k)) { try { b.setAttribute('aria-busy', 'true'); await readyGarment(k); } catch { say("Couldn't load that one. Check your connection and try again."); return; } finally { b.removeAttribute('aria-busy'); } } if (k === 'model' && (!model || S.kind === 'model')) { openPicker('.glb'); return; } if (k !== S.kind) { change(() => S.kind = k, () => { if (k === 'model') S.count = 1; rebuild(); goTo(S.view); }); b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: calm ? 'auto' : 'smooth' }); } });
  if (k === 'model') b.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.500 8.500 4.800v9.400L12 21.500l-8.500-4.800V7.300zM3.500 7.300 12 12l8.500-4.700M12 12v9.500"/></svg>');
  else { const im = new Image(); im.src = `img/${k}.png`; im.alt = ''; b.prepend(im); } $('things').append(b);
}
options($('count'), { 1: '1', 2: '2', 3: '3' }, v => change(() => S.count = +v, () => { rebuild(); goTo(S.view); }));
options($('mood'), names(MOODS), v => change(() => S.mood = v));
options($('angles'), names(ANGLES), v => change(() => { S.preset = v; goTo(presetView(v)); }));
document.querySelectorAll('[data-set=format]').forEach(b => options(b, names(FORMATS), v => change(() => S.format = v, () => { rebuild(); fit(); goTo(S.view); shots(); })));
options($('move'), names(MOVES), v => { change(() => S.move = v, shots); if (v !== 'own' || S.shots.length > 1) play(); });
const setBack = v => change(() => S.back = v, () => finishOf(S.kind) === 'match' && rebuild());
for (const [c, name] of Object.entries(BACKS)) $('backdrop').append(dot(c, name, c, () => setBack(c)));
$('backdrop').append(anyColour('#a9d3f2', false, c => { S.back = c; sync(); }, () => finishOf(S.kind) === 'match' && rebuild()));
for (const id of ['angle', 'mm', 'blur', 'secs']) { $(id).addEventListener('pointerdown', remember); $(id).addEventListener('keydown', remember); $(id).oninput = e => { stop(); S[id] = +e.target.value; sync(); if (id === 'mm') goTo(S.view); }; }
const TABS = { device: 'Object', print: 'Print', scene: 'Scene', camera: 'Camera', motion: 'Motion' };
// The Print tab is only there for clothing. Sizes are real: metres on the garment's own pattern.
function syncPrint() {
  const on = isGarment(S.kind), p = S.print[S.side]; $('tabs').querySelector('[data-v=print]').hidden = !on; if (!on) { if (tab === 'print') show('device'); return; }
  press($('side'), S.side); press($('spot'), Object.keys(SPOTS).find(k => ['x', 'y', 'w'].every(q => SPOTS[k][1][q] === p[q])) || ''); $('unprint').hidden = !prints[S.side];
  for (const [id, v, text] of [['printW', p.w * 100, `${Math.round(p.w * 100)} cm`], ['printY', p.y * 100, `${Math.round(p.y * 100)} cm`]]) { const e = $(id); e.value = v; e.style.setProperty('--p', (v - e.min) / (e.max - e.min) * 100 + '%'); e.nextElementSibling.textContent = text; }
}
const setPrint = p => { S.print = { ...S.print, [S.side]: { ...S.print[S.side], ...p } }; };
options($('side'), { front: 'Front', back: 'Back' }, v => { if (v !== S.side) change(() => { S.side = v; S.preset = v; goTo(presetView(v)); }); });
options($('spot'), names(SPOTS), v => change(() => setPrint(SPOTS[v][1]), rebuild));
for (const [id, q] of [['printW', 'w'], ['printY', 'y']]) { $(id).addEventListener('pointerdown', remember); $(id).addEventListener('keydown', remember); $(id).oninput = e => { stop(); setPrint({ [q]: +e.target.value / 100 }); sync(); rebuild(); }; }
$('unprint').onclick = () => { prints[S.side]?.pause?.(); prints[S.side] = null; stop(); sync(); rebuild(); };
function show(k) { tab = k; for (const b of $('tabs').children) { const on = b.dataset.v === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; } for (const p of Object.keys(TABS)) $('pane-' + p).hidden = p !== k; $('guide').hidden = k !== 'camera'; if (k === 'motion') shots(); }
options($('tabs'), TABS, show); for (const b of $('tabs').children) { b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'pane-' + b.dataset.v); }
$('tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const l = [...$('tabs').children].filter(b => !b.hidden), n = l[(l.findIndex(b => b.dataset.v === tab) + d + l.length) % l.length]; show(n.dataset.v); n.focus(); };
// Views saved for a hand-made camera move.
function shots() {
  if (S.move !== 'own') return; const a = FORMATS[S.format][1], w = Math.round(104 * a), W = st.w, H = st.h; if (!busy && S.shots.length) { st.size(w * 2, 208); pose(.2); for (const v of S.shots) { st.aim(viewOf(v)); for (let i = 0; i < 6; i++) st.sample(i); st.present(); const c = v.img = document.createElement('canvas'); c.width = w; c.height = 104; c.getContext('2d').drawImage(canvas, 0, 0, w, 104); } st.size(W, H); st.aim(live(), frame); for (let i = 0; i < 12; i++) st.sample(i); st.present(); }
  $('shots').replaceChildren(...S.shots.map((v, i) => { const d = document.createElement('div'), b = document.createElement('button'), x = document.createElement('button'), m = document.createElement('b'); d.className = 'shot'; b.type = x.type = 'button'; b.setAttribute('aria-label', `Go to view ${i + 1}`); if (v.img) b.append(v.img); b.onclick = () => { stop(); goTo(v); }; m.textContent = '×'; x.className = 'del'; x.append(m); x.setAttribute('aria-label', `Remove view ${i + 1}`); x.onclick = () => { change(() => S.shots = S.shots.filter(q => q !== v), shots); }; d.append(b, x); return d; }));
  $('shots').hidden = !S.shots.length; $('addShot').disabled = S.shots.length > 7; $('addShot').textContent = S.shots.length ? 'Add this view' : 'Start with this view';
}
$('addShot').onclick = () => { change(() => S.shots = [...S.shots, { ...S.view }], shots); if (S.shots.length === 1) say('Now drag to another angle and add it too.'); };

/* ---------- input ---------- */
const file = $('file'), all = file.accept; function openPicker(only) { file.accept = only || (S.kind === 'logo' ? '.svg,image/svg+xml' : S.kind === 'model' && !surface ? '.glb' : all); file.click(); }
$('pick').onclick = () => openPicker(); file.onchange = () => { const f = [...file.files]; file.value = ''; if (f.length) addFiles(f); };
let depth = 0; addEventListener('dragenter', e => { e.preventDefault(); depth++; $('drop').hidden = false; }); addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; $('drop').hidden = true; } }); addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); depth = 0; $('drop').hidden = true; if (!busy) addFiles([...e.dataTransfer.files]); });
addEventListener('paste', e => { if (!busy && e.clipboardData?.files.length) addFiles([...e.clipboardData.files]); });
let before = null, down = [0, 0];
ctl.addEventListener('start', () => { if (playing) { const v = filmView(playing, t / S.secs), keep = S.view; stop(); goTo(v); S.view = keep; } before = pack(); });
ctl.addEventListener('change', () => { if (lock) return; if (before && past.at(-1) !== before) { past.push(before); $('undo').disabled = false; } before = null; S.preset = ''; press($('angles'), ''); S.view = liveView(); dirty(); });
// Focus follows whatever sits in the middle of the frame.
ctl.addEventListener('end', () => { const h = cast(0, frame.y); if (h) { focus.copy(h.point); S.view = liveView(); dirty(); } try { localStorage.setItem('motioncrate-look-2', pack()); } catch {} });
canvas.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
canvas.addEventListener('click', e => {
  if (playing || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const h = cast(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / canvas.clientHeight * 2); if (!h) return;
  if (S.kind === 'model') { const list = [], src = []; st.root.traverse(o => o.isMesh && list.push(o)); model.traverse(o => o.isMesh && src.push(o)); surface = src[list.indexOf(h.object) % src.length]; sync(); say('Part selected. Now add your image.'); }
  else if (h.object.userData.screen) openPicker();
});
$('play').onclick = () => playing ? stop() : play();
$('undo').onclick = () => { const p = past.pop(); if (p) { stop(); restore(p); } $('undo').disabled = !past.length; };
addEventListener('keydown', e => { if ($('out').open) return; if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); $('undo').click(); } else if (e.code === 'Space' && !/BUTTON|INPUT/.test(e.target.tagName)) { e.preventDefault(); $('play').click(); } });

/* ---------- export ---------- */
const O = { what: 'video', res: '1080' }; let url;
const mark = () => { press($('what'), O.what); press($('res'), O.res); $('outNote').textContent = O.what === 'video' ? 'Every frame is drawn in full quality, so this can take a few minutes. Keep this page open.' : 'Saves the view you see now.'; };
options($('what'), { video: 'Video', image: 'Image' }, v => { O.what = v; mark(); }); options($('res'), { 1080: 'HD', 2160: '4K' }, v => { O.res = v; mark(); }); mark();
function outSize(short) { const a = FORMATS[S.format][1], w = a >= 1 ? short * a : short, h = a >= 1 ? short : short / a; return [Math.round(w / 2) * 2, Math.round(h / 2) * 2]; }
function part(id) { for (const k of ['outSet', 'outBusy', 'outDone']) $(k).hidden = k !== id; $('outGo').hidden = id === 'outBusy'; $('outClose').textContent = id === 'outBusy' ? 'Cancel' : 'Close'; }
$('export').onclick = () => { stop(); $('outTitle').textContent = 'Export'; $('outGo').textContent = 'Export'; $('outGo').onclick = () => O.what === 'video' ? makeFilm() : makeImage(); part('outSet'); $('out').showModal(); };
$('outClose').onclick = () => { if (busy) cancelled = true; else $('out').close(); };
$('out').addEventListener('cancel', e => { if (busy) { e.preventDefault(); cancelled = true; } });
$('out').addEventListener('close', () => $('outDone').replaceChildren());
// Videos stand still while an export draws, then carry on.
let held = [];
async function begin(title) { held = videos().filter(v => !v.paused); held.forEach(v => v.pause()); $('outTitle').textContent = title; $('bar').value = 0; $('busyText').textContent = ''; part('outBusy'); busy = true; cancelled = false; await wait(30); }
function end() { busy = false; held.forEach(v => v.play().catch(() => {})); held = []; fit(); dirty(); goTo(S.view); }
async function save(blob, name) {
  const d = await Promise.race([window.claude?.use?.('downloads'), wait(4000)]).catch(() => null); if (d) { await d.save({ filename: name, data: blob }); return; }
  const f = new File([blob], name, { type: blob.type }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return; }
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
}
function ready(blob, name) {
  URL.revokeObjectURL(url); url = URL.createObjectURL(blob); const film = blob.type.startsWith('video'), el = document.createElement(film ? 'video' : 'img'), p = document.createElement('p');
  if (film) Object.assign(el, { controls: true, loop: true, muted: true, autoplay: true, playsInline: true }); else el.alt = 'Your finished image'; el.src = url;
  p.className = 'size'; p.textContent = `${(blob.size / 1048576).toFixed(1)} MB`; $('outDone').replaceChildren(el, p); part('outDone'); $('outTitle').textContent = 'Ready'; $('outGo').textContent = 'Save';
  $('outGo').onclick = async () => { try { await save(blob, name); p.textContent = 'Done. If nothing saved, press and hold the preview to save it.'; } catch { p.textContent = "It wasn't saved. Press Save to try again."; } };
}
async function makeImage() {
  await begin('Making your image');
  try {
    const [w, h] = outSize(+O.res); st.size(w, h); pose(.2); st.aim(live()); const N = window.mcSamples || 160;
    for (let i = 0; i < N && !cancelled; i++) { st.sample(i); if (i % 6 === 5) { st.r.getContext().finish(); $('bar').value = i / N; await wait(); } }
    if (cancelled) $('out').close(); else { st.present(); const b = await new Promise(r => canvas.toBlob(r, 'image/png')); if (!b) throw new Error('empty'); ready(b, 'motioncrate.png'); }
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
    st.size(w, h); const N = window.mcSamples || 28, F = frames(), began = performance.now(), vids = videos();
    for (let i = 0; i < total && !cancelled; i++) {
      await Promise.all(vids.map(v => new Promise(r => { const to = setTimeout(r, 1500); v.onseeked = () => { clearTimeout(to); r(); }; v.currentTime = (i / fps) % (v.duration || 1); })));
      // Spread the renders over half the frame's time: natural motion blur.
      for (let k = 0; k < N; k++) { const u = clamp((i + .5 * (k / N)) / total, 0, 1); pose(u); st.aim(viewOf(filmView(F, u))); st.sample(k, true); }
      st.present(); const fr = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(fr, { keyFrame: i % (fps * 2) === 0 }); fr.close(); if (fail) throw fail;
      while (enc.encodeQueueSize > 4) await wait(4);
      const left = (performance.now() - began) / (i + 1) * (total - i - 1) / 1000; $('bar').value = (i + 1) / total; if (i > 5) $('busyText').textContent = left > 90 ? `About ${Math.round(left / 60)} minutes left` : `About ${Math.ceil(left)} seconds left`; await wait();
    }
    if (cancelled) $('out').close(); else { await enc.flush(); mux.finalize(); ready(new Blob([mux.target.buffer], { type: 'video/mp4' }), 'motioncrate.mp4'); }
  } catch (e) { console.error(e); $('out').close(); say("Couldn't make the video at this size. Try HD."); }
  if (enc && enc.state !== 'closed') enc.close(); end();
}

/* ---------- start ---------- */
async function start(saved) {
  await Promise.race([Promise.all(['700 40px Inter', '500 40px Inter'].map(f => document.fonts.load(f))).catch(() => {}), wait(2000)]);
  try { saved = typeof saved === 'string' ? saved : localStorage.getItem('motioncrate-look-2'); const p = saved && JSON.parse(saved); if (p && KINDS[p.kind] && MOODS[p.mood] && FORMATS[p.format] && MOVES[p.move] && p.view?.t) { Object.assign(S, p); if (S.kind === 'model') S.kind = 'iphone'; await readyGarment(S.kind); } else saved = null; } catch { saved = null; if (isGarment(S.kind)) S.kind = 'iphone'; }
  show('device'); sync(); rebuild(); fit(); goTo(S.view || presetView('left')); $('loading').hidden = true;
  new ResizeObserver(() => { if (!busy) { fit(); dirty(); } }).observe(document.body); requestAnimationFrame(tick); if (!calm && !saved) setTimeout(() => play(), 700);
  window.claude?.hot?.snapshot?.(pack);
}
window.mc = { S, st, ctl, pose, frames, filmView, viewOf, live, presetView, hold: v => hold = v, frame: () => frame, stop, goTo, rebuild, sync, fit, show, shots, addFiles, build, FINISHES, sampleFor, texture, readyGarment, prints, THREE };
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start();
