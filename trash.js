// The trash can at the end of the page, and the folders that fall towards it.
{
// Put the installer's address here when there is a real one. The button changes by itself.
const DOWNLOAD_URL = '';

const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const NAMES = ['Photos', 'School', 'Work', 'Games', 'Music', 'Videos', 'Notes', 'Projects', 'Family', 'Saves'];
const BLUE = ['#6f9bff', '#4c74d4'], RED = ['#ff6a75', '#c23b47'];
const pick = a => a[Math.floor(Math.random() * a.length)];

if (DOWNLOAD_URL) { $('download').href = DOWNLOAD_URL; $('download').textContent = 'Download V0ID DEFENDER NOW!!!'; }

function fit(canvas) {
  const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const c = canvas.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, r.width, r.height);
  return [c, r.width, r.height];
}

function folder(c, x, y, size, turn, locked, name, alpha = 1) {
  const w = size, h = size * .74, [front, rear] = locked ? RED : BLUE;
  c.save(); c.translate(x, y); c.rotate(turn); c.globalAlpha = alpha;
  c.fillStyle = rear;
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w * .44, h * .4, size * .06); c.fill();
  c.beginPath(); c.roundRect(-w / 2, -h * .38, w, h * .8, size * .06); c.fill();
  c.fillStyle = front;
  c.beginPath(); c.roundRect(-w / 2, -h * .22, w, h * .72, size * .07); c.fill();
  if (name && size > 60) {
    c.fillStyle = '#0c1020'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `650 ${size * .155}px Hanken, sans-serif`;
    c.fillText(locked ? name + '.locked' : name, 0, h * .14, w * .9);
  }
  c.restore();
}

/* ---------- folders beside the text, moved only by scrolling ---------- */
const side = $('fall');
const lanes = Array.from({ length: 8 }, (_, i) => ({ right: i % 2 === 0, at: i / 8, spin: (i % 3 - 1) * 1.4 + .5, lag: i % 2 ? .7 : .95 }));
function drawSide() {
  const [c, w, h] = fit(side), gutter = (w - Math.min(1280, w)) / 2 + Math.min(48, Math.max(18, w * .04));
  const end = $('trash').offsetTop, max = Math.max(1, end - h * .25);
  if (gutter < 46 || scrollY > end - h * .1) return;
  const p = Math.min(1, scrollY / max), size = Math.min(64, gutter * .72), span = h + size * 3;
  for (const f of lanes) {
    const travel = f.at * span + scrollY * .55 * f.lag, y = travel % span - size * 1.5;
    const x = f.right ? w - gutter / 2 : gutter / 2;
    // Nothing in the first moments: folders only start to fall once the visitor scrolls.
    folder(c, x, y, size, f.spin * travel / 260, y / h + p * 1.3 > 1.25, '', Math.min(1, scrollY / 260));
  }
}

/* ---------- the trash can ---------- */
const bin = $('bin'), stage = $('trash');
let items = [], lost = 0, saved = 0, held = null, shake = 0, quiet = 0, wait = 0, last = 0, running = false, pointer = { x: 0, y: 0, vx: 0, vy: 0, t: 0 };
const LIMIT = 16;

const size = w => Math.max(74, Math.min(112, w * .085));
function can(w, h) { const r = Math.max(78, Math.min(140, w * .13, h * .165)); return { x: w / 2, y: h - r * 1.74, r, ry: r * .27, h: r * 1.42 }; }

function drawCan(c, k, behind) {
  const dx = shake ? Math.sin(shake * 38) * shake * 9 : 0;
  c.save(); c.translate(k.x + dx, k.y);
  if (behind) {
    // The mouth: the same black zero as the one at the top of the page.
    c.fillStyle = '#000'; c.beginPath(); c.ellipse(0, 0, k.r, k.ry, 0, 0, 7); c.fill();
    c.lineWidth = 2;
    for (let i = 0; i < 90; i++) {
      const a = i / 90 * Math.PI * 2, n = .8 + .1 * Math.sin(i * 2.7);
      c.strokeStyle = i % 5 ? '#6f9bff' : '#a98bff';
      c.beginPath(); c.moveTo(Math.cos(a) * k.r * .95, Math.sin(a) * k.ry * .95); c.lineTo(Math.cos(a) * k.r * n, Math.sin(a) * k.ry * n); c.stroke();
    }
  } else {
    const b = k.r * .76;
    c.fillStyle = '#4b4f61';
    c.beginPath(); c.moveTo(-k.r, 0); c.ellipse(0, 0, k.r, k.ry, 0, Math.PI, 0, true); c.lineTo(b, k.h); c.ellipse(0, k.h, b, k.ry * .7, 0, 0, Math.PI); c.closePath(); c.fill();
    c.strokeStyle = '#30333f'; c.lineWidth = Math.max(5, k.r * .06); c.lineCap = 'round';
    for (const i of [-.62, -.22, .22, .62]) { c.beginPath(); c.moveTo(i * k.r, k.ry * 1.55); c.lineTo(i * b, k.h - k.ry * .1); c.stroke(); }
    c.strokeStyle = '#eceef6'; c.lineWidth = Math.max(5, k.r * .055);
    c.beginPath(); c.ellipse(0, 0, k.r, k.ry, 0, 0, Math.PI); c.stroke();
    c.strokeStyle = '#8b90a5'; c.beginPath(); c.ellipse(0, 0, k.r, k.ry, 0, Math.PI, 0); c.stroke();
  }
  c.restore();
}

function textBox() {
  const a = $('say').getBoundingClientRect(), b = bin.getBoundingClientRect();
  return { l: a.left - b.left, r: a.right - b.left, t: a.top - b.top, b: a.bottom - b.top };
}

function add(w, h) {
  const s = size(w), x = s + Math.random() * (w - 2 * s);
  items.push({ x, y: -s, vx: 0, vy: 120, turn: Math.random() - .5, spin: (Math.random() - .5) * 2.4, name: pick(NAMES), left: x < w / 2, lane: Math.random(), locked: false, free: false, sink: 0 });
}

function tell(extra) {
  $('score').textContent = extra || (lost + saved ? `${lost} lost, ${saved} saved. Throw a folder off the screen to save it.` : 'Grab a folder and throw it off the screen to save it.');
}

function step(dt, w, h) {
  const k = can(w, h), s = size(w), t = textBox(), room = t.l > s * 1.3;
  shake = Math.max(0, shake - dt * 2);
  if (quiet > 0) quiet -= dt;
  else if ((wait -= dt) <= 0 && items.length < LIMIT) { add(w, h); wait = .55; }
  for (const f of items) {
    if (f === held) { f.turn *= .9; continue; }
    if (f.sink) { f.sink += dt; f.y += 260 * dt; f.x += (k.x - f.x) * 4 * dt; continue; }
    f.turn += f.spin * dt;
    if (f.rescue) { f.vy += 260 * dt; if (f.vy > -60) f.vy = -60; }
    else {
      f.vy = Math.min(f.vy + 420 * dt, 290);
      if (!f.free) {
        // Go round the words, then into the can.
        const lane = (room ? t.l - s * .7 : s * .6) * (.35 + .65 * f.lane), past = f.y > t.b - s * .2;
        const goal = past ? k.x : f.left ? lane : w - lane;
        f.vx += ((goal - f.x) * (past ? 5 : 2.2) - f.vx) * Math.min(1, dt * 5);
      } else if (f.y > t.b) f.vx += ((k.x - f.x) * 4 - f.vx) * Math.min(1, dt * 4);
      if (!f.locked && f.y > h * .46) f.locked = true;
    }
    f.x += f.vx * dt; f.y += f.vy * dt;
    const close = Math.abs(f.x - k.x) < k.r * .72;
    if (!f.rescue && f.vy > 0 && f.y > k.y - s * .25) {
      if (close) { f.sink = .01; lost++; shake = .35; if (quiet <= 0) tell(); }
      else { f.y = k.y - s * .25; f.vy = -90; f.vx = (k.x - f.x) * 2.5; }
    }
    if (f.free && (f.x < -s * .5 || f.x > w + s * .5 || f.y < -s)) { f.gone = true; saved++; tell(); }
    if (f.rescue && f.y < -s) f.gone = true;
  }
  items = items.filter(f => !f.gone && f.sink < .7);
}

function paint() {
  const [c, w, h] = fit(bin), k = can(w, h), s = size(w), t = textBox();
  const one = f => {
    const over = f.x > t.l - s * .4 && f.x < t.r + s * .4 && f.y > t.t - s * .4 && f.y < t.b + s * .4;
    folder(c, f.x, f.y, s * (f.sink ? Math.max(.5, 1 - f.sink) : 1), f.turn, f.locked, f.name, over && f !== held ? .16 : 1);
  };
  drawCan(c, k, true);
  items.filter(f => f.sink).forEach(one);
  drawCan(c, k, false);
  items.filter(f => !f.sink).forEach(one);
}

function loop(now) {
  if (!running) return;
  const dt = Math.min(.033, (now - last) / 1000 || 0); last = now;
  const r = bin.getBoundingClientRect();
  step(dt, r.width, r.height); paint();
  requestAnimationFrame(loop);
}
function start() { if (running || still.matches) return; running = true; last = performance.now(); requestAnimationFrame(loop); }

function poster() {
  const r = bin.getBoundingClientRect(), w = r.width, h = r.height, k = can(w, h), s = size(w);
  items = [[.09, .2, 0], [.91, .3, 0], [.15, .6, 1], [.84, .68, 1], [.5, k.y / h - .02, 1]].map(([x, y, l], i) => ({ x: x * w, y: y * h, turn: (x - .5) * .9, name: NAMES[i], locked: !!l, sink: 0 }));
  paint(); tell('Ransomware locks your files. Some malware deletes them for good.');
}

$('back').addEventListener('click', () => {
  const r = bin.getBoundingClientRect(), k = can(r.width, r.height), n = Math.min(14, Math.max(5, lost));
  quiet = 6; lost = 0; shake = .35;
  tell('Backups make this possible. File Guardian, the part of the app that will keep them, is still being built.');
  if (still.matches) { items.forEach(f => { f.locked = false; }); paint(); return; }
  items = items.filter(f => !f.sink);
  items.forEach(f => { f.rescue = true; f.locked = false; f.vy = -500; });
  for (let i = 0; i < n; i++) items.push({ x: k.x, y: k.y, vx: (i % 2 ? 1 : -1) * r.width * (.34 + Math.random() * .3), vy: -720 - Math.random() * 260, turn: 0, spin: (Math.random() - .5) * 5, name: NAMES[i % NAMES.length], locked: false, rescue: true, sink: 0 });
});

/* ---------- grabbing ---------- */
const at = e => { const r = bin.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const hit = (x, y) => { const s = size(bin.clientWidth) * .62; return items.findLast(f => !f.sink && !f.rescue && Math.hypot(f.x - x, f.y - y) < s); };
// On touch screens, hold the page still only when a finger lands on a folder.
bin.addEventListener('touchstart', e => { if (!still.matches && hit(...at(e.touches[0]))) e.preventDefault(); }, { passive: false });
bin.addEventListener('pointerdown', e => {
  if (still.matches) return;
  const [x, y] = at(e); held = hit(x, y) || null;
  if (held) { try { bin.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } pointer = { x, y, vx: 0, vy: 0, t: e.timeStamp }; bin.style.cursor = 'grabbing'; }
});
bin.addEventListener('pointermove', e => {
  const [x, y] = at(e);
  if (!held) { bin.style.cursor = hit(x, y) ? 'grab' : ''; return; }
  const dt = Math.max(.004, (e.timeStamp - pointer.t) / 1000);
  pointer = { x, y, vx: pointer.vx * .5 + (x - pointer.x) / dt * .5, vy: pointer.vy * .5 + (y - pointer.y) / dt * .5, t: e.timeStamp };
  held.x = x; held.y = y;
});
const drop = e => {
  if (!held) return;
  const cap = v => Math.max(-1800, Math.min(1800, v)), fresh = e.timeStamp - pointer.t < 90;
  held.free = true; held.locked = held.locked && held.y > bin.clientHeight * .46;
  held.vx = fresh ? cap(pointer.vx) : 0; held.vy = fresh ? cap(pointer.vy) : 0;
  held = null; bin.style.cursor = '';
};
bin.addEventListener('pointerup', drop); bin.addEventListener('pointercancel', drop);

const watch = new IntersectionObserver(([e]) => { if (still.matches) { if (e.isIntersecting) poster(); } else if (e.isIntersecting) start(); else running = false; }, { threshold: .05 });
watch.observe(stage);
const resized = new ResizeObserver(() => { still.matches ? poster() : paint(); drawSide(); });
resized.observe(stage);
still.addEventListener('change', () => { running = false; items = []; still.matches ? poster() : start(); drawSide(); });

let queued = false;
addEventListener('scroll', () => { if (queued || still.matches) return; queued = true; requestAnimationFrame(() => { queued = false; drawSide(); }); }, { passive: true });
document.fonts.ready.then(paint);
}
