// Sample artwork, drawn in code so the studio opens with something real on screen.
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const F = '-apple-system,BlinkMacSystemFont,Inter,system-ui,sans-serif';
function txt(g, s, x, y, size, color, weight = 600, align = 'left') {
  g.font = `${weight} ${size}px ${F}`; g.fillStyle = color; g.textAlign = align; g.letterSpacing = `${-size * .025}px`; g.fillText(s, x, y);
}
function rr(g, x, y, w, h, r, c) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); }
function hills(g, w, y0, h, sun) {
  const s = g.createLinearGradient(0, y0, 0, y0 + h); s.addColorStop(0, '#1540ff'); s.addColorStop(.55, '#6f9bff'); s.addColorStop(1, '#ffd9c2');
  g.fillStyle = s; g.fillRect(0, y0, w, h);
  g.beginPath(); g.arc(w * .66, y0 + h * .52, sun, 0, 7); g.fillStyle = '#ff5b3a'; g.fill();
  [['#3f63e8', .60, .10, 1.3], ['#2342bd', .72, .09, 2.1], ['#0f1f6b', .84, .07, 1.7]].forEach(([c, base, amp, k], i) => {
    g.beginPath(); g.moveTo(0, y0 + h);
    for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + h * (base + amp * Math.sin(x / w * Math.PI * k + i * 1.9) * Math.cos(x / w * 2.2 + i)));
    g.lineTo(w, y0 + h); g.fillStyle = c; g.fill();
  });
}
export function phoneArt(n = 0) {
  const [c, g] = cnv(1080, 2280);
  if (n % 3 === 0) {
    hills(g, 1080, 0, 2280, 210);
    txt(g, '6:42', 90, 118, 46, '#fff'); 
    txt(g, 'Ridge walk', 84, 390, 148, '#fff', 700); txt(g, 'Sunrise in 18 minutes', 90, 480, 56, '#dfe7ff', 500);
    rr(g, 60, 1690, 960, 450, 64, '#fff');
    txt(g, '7.4 km', 120, 1830, 104, '#0b154a', 700); txt(g, '312 m climb', 124, 1905, 48, '#5a628c', 500);
    rr(g, 120, 1965, 840, 120, 60, '#ff5b3a'); txt(g, 'Start walking', 540, 2043, 54, '#fff', 700, 'center');
  } else if (n % 3 === 1) {
    g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, 1080, 2280);
    txt(g, '6:42', 90, 118, 46, '#0b154a'); txt(g, 'This week', 84, 370, 140, '#0b154a', 700); txt(g, '38 km on foot', 90, 460, 56, '#5a628c', 500);
    [5, 8, 3, 9, 6, 11, 7].forEach((v, i) => { rr(g, 84 + i * 132, 1290 - v * 58, 104, v * 58, 30, i === 5 ? '#ff5b3a' : '#1540ff'); txt(g, 'MTWTFSS'[i], 136 + i * 132, 1370, 46, '#5a628c', 600, 'center'); });
    [['Ridge walk', '7.4 km'], ['Harbour loop', '5.1 km'], ['Pine valley', '11.0 km']].forEach(([a, b], i) => { rr(g, 60, 1470 + i * 230, 960, 200, 48, '#fff'); txt(g, a, 120, 1590 + i * 230, 60, '#0b154a'); txt(g, b, 960, 1590 + i * 230, 56, '#5a628c', 500, 'right'); });
  } else {
    g.fillStyle = '#ff5b3a'; g.fillRect(0, 0, 1080, 2280);
    txt(g, '6:42', 90, 118, 46, '#fff'); txt(g, 'Halfway', 84, 380, 150, '#fff', 700); txt(g, 'Keep the pace', 90, 470, 56, '#ffe3da', 500);
    g.lineWidth = 74; g.lineCap = 'round'; g.strokeStyle = '#ffffff55'; g.beginPath(); g.arc(540, 1150, 380, 0, 7); g.stroke();
    g.strokeStyle = '#fff'; g.beginPath(); g.arc(540, 1150, 380, -Math.PI / 2, Math.PI * .56); g.stroke();
    txt(g, '3.7', 540, 1200, 260, '#fff', 700, 'center'); txt(g, 'kilometres', 540, 1300, 60, '#ffe3da', 500, 'center');
    rr(g, 60, 1880, 960, 240, 64, '#fff'); txt(g, '41 min', 120, 2030, 92, '#0b154a', 700); txt(g, '148 bpm', 960, 2030, 92, '#ff5b3a', 700, 'right');
  }
  return c;
}
export function wideArt() {
  const [c, g] = cnv(1920, 1200); hills(g, 1920, 0, 1200, 190);
  txt(g, 'Ridge', 90, 104, 48, '#fff', 700); ['Routes', 'Journal', 'Shop'].forEach((s, i) => txt(g, s, 1360 + i * 170, 102, 34, '#fff', 500));
  txt(g, 'Walk before', 84, 440, 172, '#fff', 700); txt(g, 'the world wakes', 84, 606, 172, '#fff', 700);
  rr(g, 90, 690, 340, 96, 48, '#ff5b3a'); txt(g, 'Find a route', 260, 751, 38, '#fff', 700, 'center');
  return c;
}
export function padArt() {
  const [c, g] = cnv(1548, 2064); hills(g, 1548, 0, 2064, 230);
  txt(g, '6:42', 74, 74, 34, '#fff'); txt(g, 'Good morning', 100, 330, 150, '#fff', 700); txt(g, 'Three walks near you today', 108, 420, 54, '#dfe7ff', 500);
  [['Ridge walk', '7.4 km', '#ff5b3a'], ['Harbour loop', '5.1 km', '#1540ff'], ['Pine valley', '11 km', '#1f7a4d']].forEach(([a, b, k], i) => { const x = 90 + i * 466; rr(g, x, 1530, 436, 420, 52, '#fff'); rr(g, x + 40, 1572, 96, 96, 48, k); txt(g, a, x + 40, 1795, 54, '#0b154a', 700); txt(g, b, x + 40, 1870, 46, '#5a628c', 500); });
  return c;
}
export function watchArt() {
  const [c, g] = cnv(832, 992); g.fillStyle = '#000'; g.fillRect(0, 0, 832, 992);
  txt(g, 'Ridge walk', 92, 118, 52, '#ff7a5e'); txt(g, '6:42', 740, 118, 52, '#fff', 600, 'right');
  g.lineWidth = 58; g.lineCap = 'round'; [[290, '#ff5b3a', 1.5], [218, '#7fa2ff', 1.05]].forEach(([r, k, e]) => { g.globalAlpha = .25; g.strokeStyle = k; g.beginPath(); g.arc(416, 520, r, 0, 7); g.stroke(); g.globalAlpha = 1; g.beginPath(); g.arc(416, 520, r, -Math.PI / 2, -Math.PI / 2 + e * Math.PI); g.stroke(); });
  txt(g, '7.4', 416, 548, 148, '#fff', 700, 'center'); txt(g, 'km', 416, 616, 52, '#b9bcc8', 500, 'center'); txt(g, '148 bpm', 416, 918, 58, '#fff', 600, 'center');
  return c;
}
// Sample prints for clothing, on a clear background.
export function printArt(side) {
  const [c, g] = cnv(1600, side === 'back' ? 1900 : 1500);
  if (side === 'back') {
    ['Slow', 'miles,', 'good', 'light'].forEach((s, i) => txt(g, s, 40, 400 + i * 430, 450, i === 3 ? '#ff5b3a' : '#6f9bff', 700)); return c;
  }
  g.save(); g.beginPath(); g.arc(800, 560, 540, 0, 7); g.clip(); hills(g, 1600, 20, 1080, 170); g.restore();
  txt(g, 'Ridge walk', 800, 1410, 250, '#ff5b3a', 700, 'center'); return c;
}
export const logoSVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#111" fill-rule="evenodd" d="M50 4 92 26V74L50 96 8 74V26ZM38 30V70L73 50Z"/></svg>';
