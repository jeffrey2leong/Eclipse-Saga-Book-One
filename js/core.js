/* Eclipse Saga - small shared helpers: page elements, timing, pictures */

const $ = id => document.getElementById(id);
const cv = $('c'), ctx = cv.getContext('2d');
/* The test tools (the two practice modes behind ?test on the title screen, and the hooks the automated checks in tools/
   use) work only when the page is served from this computer. On any other host they are off, whatever the address says.
   They are off too when the page is served by the game's own Windows launcher, which listens on localhost on ports 47801
   to 47810: a player of the Windows download never gets them. A test server on any other port keeps them. */
const testHost = h => h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
const TEST_LOCAL = typeof location !== 'undefined' && testHost(location.hostname) && !(Number(location.port) >= 47801 && Number(location.port) <= 47810);
const now = () => performance.now();
const rnd = (a, b) => a + Math.random() * (b - a);
const pickOne = list => list[Math.floor(Math.random() * list.length)];
const ease = p => (p < 0 ? 0 : p > 1 ? 1 : p * p * (3 - 2 * p));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* pictures load the first time they are asked for; pic() gives null until the picture is ready */
const pics = {};
let onPicLoaded = null;
function pic(file) {
  let p = pics[file];
  if (!p) {
    p = pics[file] = { img: new Image(), ok: false };
    p.img.onload = () => { p.ok = true; if (onPicLoaded) onPicLoaded(file); };
    p.img.src = 'art/' + file + '.png';
  }
  return p.ok ? p.img : null;
}
const artPic = key => pic(ART[key].file);

/* CSS that shows only the face of a character picture inside a box of cw x ch pixels */
function faceStyle(key, cw, ch) {
  const a = ART[key], img = artPic(key);
  if (!img) return '';
  const f = a.face, bw = cw / (f[2] * 1.3), bh = bw * img.height / img.width;
  return 'background-image:url(' + img.src + ');background-size:' + bw + 'px ' + bh + 'px;background-position:' +
    (cw / 2 - f[0] * bw) + 'px ' + (ch / 2 - f[1] * bh) + 'px;background-repeat:no-repeat';
}

/* draw a background picture so it covers the whole 960 x 540 screen, lined up to the bottom */
function drawCover(img, dim) {
  const s = Math.max(960 / img.width, 540 / img.height), w = img.width * s, h = img.height * s;
  ctx.drawImage(img, (960 - w) / 2, 540 - h, w, h);
  if (dim) { ctx.fillStyle = 'rgba(6,8,40,' + dim + ')'; ctx.fillRect(0, 0, 960, 540); }
}

function bar(v, max, color) {
  return '<span class="bar"><i style="width:' + Math.max(0, Math.min(100, 100 * v / max)) + '%;background:' + color + '"></i></span>';
}
function dots(els) {
  return els.map(e => '<span class="dot" title="' + e + '" style="background:' + EL[e] + '"></span>').join('');
}
function elementChart() {
  const ord = ['Water', 'Fire', 'Metal', 'Wood', 'Earth'];
  let s = '<svg width="134" height="124" viewBox="0 0 134 124"><defs><marker id="ar" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#fff"/></marker></defs>';
  const p = ord.map((e, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return { e, x: 67 + 44 * Math.cos(a), y: 62 + 44 * Math.sin(a) }; });
  p.forEach((a, i) => {
    const b = p[(i + 1) % 5], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
    s += '<line x1="' + (a.x + ux * 15) + '" y1="' + (a.y + uy * 15) + '" x2="' + (b.x - ux * 17) + '" y2="' + (b.y - uy * 17) + '" stroke="#fff" stroke-width="1.5" marker-end="url(#ar)"/>';
  });
  p.forEach(a => { s += '<circle cx="' + a.x + '" cy="' + a.y + '" r="13" fill="' + EL[a.e] + '" stroke="#fff"/><text x="' + a.x + '" y="' + (a.y + 3) + '" font-size="8" text-anchor="middle" fill="#000" font-weight="bold">' + a.e + '</text>'; });
  return s + '</svg><br>The arrow points to the element it beats';
}
