// V0ID DEFENDER site. No dependencies, no network requests: files are read in the browser only.
{
const $ = id => document.getElementById(id);
const COLORS = ['#4a4d5c', '#6f9bff', '#7a7f95', '#a98bff']; // empty, text, control, other
const byteClass = b => b === 0 ? 0 : b >= 32 && b < 127 || b === 9 || b === 10 || b === 13 ? 1 : b < 32 || b === 127 ? 2 : 3;
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };

/* ---------- the zero ---------- */
const canvas = $('ring'), ctx = canvas.getContext('2d');
const RINGS = 4, SEGMENTS = 168;
let cells = null, progress = 1, hover = false, frame = 0;

function sampleBytes(bytes) {
  const n = RINGS * SEGMENTS, out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = bytes.length ? bytes[Math.floor(i * bytes.length / n)] : 0;
  return out;
}

function draw() {
  const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  if (!r.width) return;
  canvas.width = r.width * dpr; canvas.height = r.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cx = r.width / 2, cy = r.height / 2, band = r.width * .2;
  const ox = r.width / 2 - 2, oy = r.height / 2 - 2;
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(cx, cy, ox, oy, 0, 0, 7); ctx.fill();
  const shown = Math.floor(RINGS * SEGMENTS * progress), step = band / RINGS;
  for (let i = 0; i < shown; i++) {
    const ring = Math.floor(i / SEGMENTS), a = (i % SEGMENTS) / SEGMENTS * Math.PI * 2 - Math.PI / 2;
    const b = cells[i], k = ring * step, len = step * (.35 + .6 * (b / 255));
    const c = Math.cos(a), s = Math.sin(a);
    ctx.strokeStyle = COLORS[byteClass(b)];
    ctx.lineWidth = Math.max(1, r.width / 210);
    ctx.beginPath();
    ctx.moveTo(cx + c * (ox - k), cy + s * (oy - k));
    ctx.lineTo(cx + c * (ox - k - len), cy + s * (oy - k - len));
    ctx.stroke();
  }
  if (hover) {
    ctx.strokeStyle = '#eceef6'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx, cy, ox - 1, oy - 1, 0, 0, 7); ctx.stroke();
  }
}

function feed(bytes) {
  cells = sampleBytes(bytes);
  cancelAnimationFrame(frame);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { progress = 1; draw(); return; }
  const t0 = performance.now();
  const tick = t => { progress = Math.min(1, Math.max(0, (t - t0) / 900)); draw(); if (progress < 1) frame = requestAnimationFrame(tick); };
  frame = requestAnimationFrame(tick);
}

/* ---------- reading a file ---------- */
const starts = (b, ...sig) => sig.every((v, i) => v === null || b[i] === v);
const ascii = (b, from, len) => String.fromCharCode(...b.subarray(from, from + len));

function realType(b) {
  if (starts(b, 0x4D, 0x5A)) {
    const at = b.length > 64 ? b[60] | b[61] << 8 | b[62] << 16 | b[63] << 24 : 0;
    return at > 0 && ascii(b, at, 2) === 'PE' ? ['Windows program', 'exe dll sys scr ocx cpl com efi pyd node mui'] : ['DOS program', 'exe com'];
  }
  if (ascii(b, 0, 4) === '%PDF') return ['PDF document', 'pdf ai'];
  if (starts(b, 0x89, 0x50, 0x4E, 0x47)) return ['PNG image', 'png'];
  if (starts(b, 0xFF, 0xD8, 0xFF)) return ['JPEG image', 'jpg jpeg jfif'];
  if (ascii(b, 0, 4) === 'GIF8') return ['GIF image', 'gif'];
  if (ascii(b, 0, 4) === 'RIFF') { const k = ascii(b, 8, 4); return k === 'WEBP' ? ['WebP image', 'webp'] : k === 'WAVE' ? ['WAV audio', 'wav'] : ['RIFF media file', '']; }
  if (starts(b, 0x50, 0x4B)) {
    const head = ascii(b, 0, Math.min(b.length, 4000));
    if (head.includes('[Content_Types].xml')) return ['Office document', 'docx xlsx pptx docm xlsm pptm dotx xltx potx dotm vsdx appx msix nupkg vsix'];
    return ['ZIP archive', 'zip jar apk docx xlsx pptx odt ods odp epub xpi whl ipa cbz aab nupkg vsix pak'];
  }
  if (starts(b, 0xD0, 0xCF, 0x11, 0xE0)) return ['Older Office file or Windows installer', 'doc xls ppt msi msp msg dot xlt db'];
  if (starts(b, 0x37, 0x7A, 0xBC, 0xAF)) return ['7-Zip archive', '7z'];
  if (ascii(b, 0, 4) === 'Rar!') return ['RAR archive', 'rar cbr'];
  if (starts(b, 0x1F, 0x8B)) return ['Gzip archive', 'gz tgz svgz'];
  if (starts(b, 0x4C, 0, 0, 0, 1, 0x14, 2, 0)) return ['Windows shortcut', 'lnk'];
  if (starts(b, 0x7F, 0x45, 0x4C, 0x46)) return ['Linux program', 'so elf o bin'];
  if (ascii(b, 4, 4) === 'ftyp') return ['Video or image container', 'mp4 m4a m4v mov heic heif avif 3gp'];
  if (ascii(b, 0, 3) === 'ID3' || starts(b, 0xFF, 0xFB)) return ['MP3 audio', 'mp3'];
  const part = b.subarray(0, 4096);
  if (part.length && part.every(v => v !== 0)) {
    try { new TextDecoder('utf-8', { fatal: true }).decode(part, { stream: true }); return ['Text', null]; } catch { /* not text */ }
  }
  return [b.length ? 'A format this page doesn’t recognise' : 'Empty file', null];
}

const RUNS = new Set('exe scr com pif bat cmd ps1 vbs vbe js jse wsf hta msi lnk cpl jar'.split(' '));
const DOCS = new Set('pdf doc docx xls xlsx ppt pptx jpg jpeg png gif txt mp3 mp4 zip rar'.split(' '));
const size = n => n < 1024 ? `${n} bytes` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`;
const LIMIT = 256 * 1048576;
// Assembled from pieces so that antivirus software doesn't react to this page itself.
const TEST = ['X5O!P%@AP[4\\PZX54(P^)7CC)7}$', 'EICAR', '-STANDARD-ANTIVIRUS-', 'TEST-FILE!$H+H*'].join('');

function measure(bytes) {
  const count = new Uint32Array(256);
  for (let i = 0; i < bytes.length; i++) count[bytes[i]]++;
  let entropy = 0; const mix = [0, 0, 0, 0];
  for (let v = 0; v < 256; v++) if (count[v]) {
    const p = count[v] / bytes.length; entropy -= p * Math.log2(p); mix[byteClass(v)] += p;
  }
  return { entropy: Math.abs(entropy), mix };
}

function examine(name, bytes) {
  const [type, allowed] = realType(bytes), bits = name.toLowerCase().split('.'), ext = bits.length > 1 ? bits.at(-1) : '';
  const notes = [];
  const isTest = bytes.length <= 128 && ascii(bytes, 0, bytes.length).startsWith(TEST);
  if (isTest) notes.push('This is the EICAR test file. It’s harmless, and security software agrees to detect it so that people can check their protection works.');
  const program = /program|shortcut/.test(type);
  if (allowed && ext && !allowed.split(' ').includes(ext)) notes.push(program && !RUNS.has(ext)
    ? `The name ends in .${ext}, but the contents are a ${type}. Don’t open it unless you know why.`
    : `The name ends in .${ext}, but the contents look like this: ${type}. That can be innocent, for example after a renaming.`);
  if (bits.length > 2 && RUNS.has(ext) && DOCS.has(bits.at(-2))) notes.push(`It has two endings. “.${bits.at(-2)}” makes it look like a document, but Windows would run it as .${ext}.`);
  if (/[\u202A-\u202E\u2066-\u2069]/.test(name)) notes.push('The name contains a hidden character that reverses text, a trick used to disguise a file’s real ending.');
  return { type, notes, isTest, ...measure(bytes) };
}

const meaning = (e, n) => n < 256 ? 'Too short for this to mean much' : e > 7.5 ? 'Compressed or encrypted, which is normal for archives, photos and video' : e > 6 ? 'Dense, as most programs are' : 'Ordinary, readable structure';

function fact(list, name, value, cls) { const d = el('div', null, cls); d.append(el('dt', name), el('dd', value)); list.append(d); return d; }

async function inspect(name, buffer) {
  const bytes = new Uint8Array(buffer), box = $('report');
  feed(bytes);
  $('prompt').textContent = '';
  const r = examine(name, bytes);
  let hash = null;
  try { hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buffer))].map(b => b.toString(16).padStart(2, '0')).join(''); } catch { /* needs https */ }
  box.replaceChildren();
  box.append(el('h2', r.isTest ? 'Test file detected' : r.notes.length ? `Look twice at ${name}` : `Nothing odd about how ${name} presents itself`, r.notes.length ? 'alert' : ''));
  if (r.notes.length) { const ul = el('ul'); r.notes.forEach(n => ul.append(el('li', n))); box.append(ul); }
  const dl = el('dl', null, 'facts');
  fact(dl, 'What it really is', r.type);
  fact(dl, 'Size', size(bytes.length));
  fact(dl, `Randomness, ${r.entropy.toFixed(1)} out of 8`, meaning(r.entropy, bytes.length));
  const mix = fact(dl, 'What the bytes are', '', 'full'), bar = el('div', null, 'mix');
  r.mix.forEach((p, i) => { const s = el('i'); s.style.cssText = `width:${p * 100}%;background:${COLORS[i]}`; bar.append(s); });
  const names = ['empty', 'readable text', 'control codes', 'other data'];
  mix.lastChild.append(bar, el('span', r.mix.map((p, i) => [p, names[i]]).filter(x => x[0] >= .005).map(x => `${Math.round(x[0] * 100)}% ${x[1]}`).join(', ') || 'No bytes'));
  fact(dl, 'Fingerprint (SHA-256)', hash || 'Your browser only calculates this on a secure (https) page', 'full');
  box.append(dl);
  const p = el('p', 'This page describes a file. It can’t tell you whether the file is safe. ');
  if (hash) {
    const a = el('a', 'Look up this fingerprint on VirusTotal'); a.href = `https://www.virustotal.com/gui/file/${hash}`; a.rel = 'noopener noreferrer'; a.target = '_blank';
    p.append(a, ' to see what about 70 security engines say. Only the fingerprint is sent.');
  }
  box.append(p); box.hidden = false;
  box.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

function problem(text) { const box = $('report'); box.replaceChildren(el('h2', text)); box.hidden = false; }

async function take(file) {
  if (!file) return;
  if (file.size > LIMIT) return problem(`${file.name} is ${size(file.size)}. This page reads files up to 256 MB.`);
  try { await inspect(file.name, await file.arrayBuffer()); }
  catch { problem(`${file.name} couldn’t be read. If it’s a folder, choose one file inside it. Your antivirus may also have blocked it.`); }
}

$('file').addEventListener('change', e => { take(e.target.files[0]); e.target.value = ''; });
$('zero').addEventListener('click', () => $('file').click());
$('sample').addEventListener('click', () => inspect('test-file.txt', new TextEncoder().encode(TEST).buffer));
addEventListener('dragover', e => { e.preventDefault(); if (!hover) { hover = true; $('prompt').textContent = 'Let go'; draw(); } });
addEventListener('dragleave', e => { if (!e.relatedTarget) { hover = false; $('prompt').textContent = 'Drop a file in'; draw(); } });
addEventListener('drop', e => { e.preventDefault(); hover = false; $('prompt').textContent = ''; draw(); take(e.dataTransfer.files[0]); });

// Until a file arrives, the ring shows the bytes of this page's own text.
cells = sampleBytes(new TextEncoder().encode(document.documentElement.outerHTML));
new ResizeObserver(draw).observe(canvas);

/* ---------- progress: edit the last value as parts move on ---------- */
const PARTS = [
  ['Foundation', 'Local database, security timeline, settings and encrypted storage for keys.', 'Written'],
  ['Windows layer', 'Signature checks, the Windows antimalware interface and a locked-down process for reading risky files.', 'Written'],
  ['Threat actor library', 'Malware families, groups and campaigns from MITRE ATT&CK, condensed to work offline.', 'Written'],
  ['Scanner', 'Quick, full and custom scans using fingerprints, YARA rules and file analysis.', 'Next'],
  ['Quarantine and Undo Center', 'Encrypted storage for threats, and a way back from every reversible action.', 'Next'],
  ['Live protection', 'Checks new downloads and watches for programs behaving strangely.', 'Planned'],
  ['File Guardian', 'Backs up chosen folders and warns when many files change at once.', 'Planned'],
  ['Connection Watchdog', 'Shows which apps are talking to which addresses.', 'Planned'],
  ['Privacy monitor', 'Shows which apps used your microphone or camera, and when.', 'Planned'],
  ['Weakness Finder', 'Finds risky settings, missing updates and needless startup apps.', 'Planned'],
  ['Scam Guardian', 'Checks links for lookalike names and known phishing sites.', 'Planned'],
  ['V0ID JUSTICE', 'Evidence locker, threat lookups and reports for the police.', 'Planned'],
];
PARTS.forEach(([name, text, state]) => {
  const d = el('div', null, 'part');
  d.append(el('h3', name), el('p', text), el('b', state, { Written: 'on', Tested: 'on', Next: 'next', Planned: 'later' }[state]));
  $('partlist').append(d);
});

/* ---------- V0ID JUSTICE lookup ---------- */
const plain = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const S = ATTACK.software.map(([name, aliases, kind, desc, url, groups]) => ({ name, aliases, kind, desc, url, groups, keys: [name, ...aliases].map(plain) }));
$('ver').textContent = ATTACK.version;
$('names').append(...S.map(s => { const o = el('option'); o.value = s.name; return o; }));

function search(text) {
  const q = plain(text); if (!q) return null;
  return S.find(s => s.keys.includes(q)) || (q.length > 1 && (S.find(s => s.keys.some(k => k.startsWith(q))) || S.find(s => s.keys.some(k => k.includes(q))))) || null;
}
function show() {
  const text = $('q').value.trim(), box = $('found'), s = search(text);
  box.replaceChildren();
  if (!text) { box.append(el('p', `Type a name to search ${S.length} documented malware families and tools. Try LockBit, Cobalt Strike or WannaCry.`)); return; }
  if (!s) { box.append(el('h3', 'No match in ATT&CK'), el('p', `“${text}” may go by another name, or may not be documented there. That doesn’t make it safe.`)); return; }
  box.append(el('h3', s.name));
  if (s.aliases.length) box.append(el('p', `Also called ${s.aliases.join(', ')}`));
  const d = el('p', s.desc + ' '), a = el('a', 'Read the full entry'); a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; d.append(a); box.append(d);
  const n = s.groups.length;
  box.append(el('p', n === 0 ? 'ATT&CK doesn’t link it to a named group, so V0ID JUSTICE wouldn’t either.'
    : n > 5 ? `${n} groups are documented using it. With that many, finding it on a PC says almost nothing about who was behind it.`
    : `${n === 1 ? 'One group is' : n + ' groups are'} documented using it. Finding it on a PC still doesn’t prove who was behind it.`));
  if (n) { const g = el('div', null, 'groups'); s.groups.forEach(id => { const [name, url] = ATTACK.groups[id], l = el('a', name); l.href = url; l.target = '_blank'; l.rel = 'noopener noreferrer'; g.append(l); }); box.append(g); }
}
$('q').addEventListener('input', show);
$('lookup').addEventListener('submit', e => { e.preventDefault(); show(); });
show();
}
