// The three things to try: judge a file, check a link, attack the page.
{
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const still = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- you be the antivirus ---------- */
const FILES = [
  { name: 'Invoice_March.pdf.exe', facts: [['Came from', 'An email you weren’t expecting'], ['Shows as', 'A PDF icon'], ['Signed by', 'Nobody']], bad: true, level: 'Suspicious', why: 'The real ending is .exe, so it’s a program wearing a PDF icon. Windows hides known endings by default, so most people would only see “Invoice_March.pdf”.' },
  { name: 'holiday.jpg', facts: [['Came from', 'Your own camera'], ['Starts like', 'A normal JPEG image'], ['Randomness', '7.9 out of 8']], bad: false, level: 'No concerns', why: 'The high randomness looks scary, but photos are compressed, so it’s normal. A scanner that panics about randomness alone would flag every photo you own.' },
  { name: 'svchost.exe', facts: [['Found in', 'Your Downloads folder'], ['Signed by', 'Nobody'], ['Running', 'Yes, since this morning']], bad: true, level: 'Suspicious', why: 'Windows really has a file with this name, but it lives in System32 and Microsoft signs it. A copy in Downloads is borrowing a trusted name.' },
  { name: 'my_first_game.exe', facts: [['Came from', 'Built on this PC a minute ago'], ['Signed by', 'Nobody'], ['Seen before', 'Never']], bad: false, level: 'Unknown', why: 'You made it. Unsigned and never seen before describes every new program, including every student project. “Unknown” is the honest answer, not “malware”.' },
  { name: 'Timetable.docm', facts: [['Came from', 'A link in a group chat'], ['Contains', 'Code that runs when it opens'], ['Asks you to', 'Press “Enable content”']], bad: true, level: 'Suspicious', why: 'The m in .docm means it can carry code. A timetable doesn’t need to run anything, and pressing “Enable content” is how this trick gets going.' },
  { name: 'driver_setup.exe', facts: [['Came from', 'The maker’s own website'], ['Signed by', 'The maker, and the signature is valid'], ['Inside', 'Packed, so hard to read']], bad: false, level: 'No concerns', why: 'Installers are often packed to save space. The valid signature shows who made it and that nobody changed it since. It isn’t a promise, but it’s good evidence.' },
];
let turn = 0, right = 0;
function deal() {
  const box = $('case'); box.replaceChildren();
  if (turn === FILES.length) {
    box.append(el('h3', right === 6 ? 'Six out of six. You’d do well at this' : `You got ${right} of 6`),
      el('p', right >= 5 ? 'You looked past the scary bits and weighed the evidence together. That’s the whole job.' : 'The traps work on everybody. One odd detail rarely proves anything, and several that fit together usually do.'));
    const b = el('button', 'Play again', 'quiet'); b.type = 'button'; b.onclick = () => { turn = right = 0; deal(); $('case').querySelector('button').focus(); }; box.append(b); return;
  }
  const f = FILES[turn];
  box.append(el('p', `File ${turn + 1} of ${FILES.length}`, 'count'), el('h3', f.name));
  const dl = el('dl'); f.facts.forEach(([a, b]) => { const d = el('div'); d.append(el('dt', a), el('dd', b)); dl.append(d); }); box.append(dl);
  const row = el('div', null, 'buttons');
  [['Let it run', false], ['Quarantine it', true]].forEach(([t, v]) => { const b = el('button', t, 'quiet'); b.type = 'button'; b.onclick = () => judge(v); row.append(b); });
  box.append(row);
}
function judge(stop) {
  const f = FILES[turn], box = $('case'), ok = stop === f.bad; if (ok) right++;
  const out = el('div', null, 'verdict');
  out.append(el('h4', ok ? (f.bad ? 'Good catch' : 'Right, it’s fine') : f.bad ? 'That one got through' : 'False alarm'), el('p', f.why), el('p', `V0ID DEFENDER’s plan for a file like this: ${f.level}.`, 'level'));
  const n = el('button', turn + 1 === FILES.length ? 'See how you did' : 'Next file', 'button'); n.type = 'button'; n.onclick = () => { turn++; deal(); (box.querySelector('.buttons button') || box.querySelector('button')).focus({ preventScroll: true }); };
  out.append(n); box.querySelector('.buttons').replaceWith(out); box.className = ok ? 'case' : 'case wrong'; n.focus({ preventScroll: true });
  setTimeout(() => { box.className = 'case'; }, 500);
}
deal();

/* ---------- link checker: nothing is opened or sent ---------- */
const OFFICIAL = { google: 'google.com youtube.com gmail.com', microsoft: 'microsoft.com live.com office.com microsoftonline.com', apple: 'apple.com icloud.com', amazon: 'amazon.com amazon.in amazon.co.uk amazon.de', paypal: 'paypal.com paypal.me', facebook: 'facebook.com fb.com', instagram: 'instagram.com', whatsapp: 'whatsapp.com wa.me', netflix: 'netflix.com', steam: 'steampowered.com steamcommunity.com', roblox: 'roblox.com', discord: 'discord.com discord.gg', github: 'github.com github.io githubusercontent.com', telegram: 'telegram.org t.me', epicgames: 'epicgames.com', flipkart: 'flipkart.com', paytm: 'paytm.com', phonepe: 'phonepe.com', hdfcbank: 'hdfcbank.com', icicibank: 'icicibank.com', spotify: 'spotify.com', linkedin: 'linkedin.com' };
const TRUSTED = new Set(Object.values(OFFICIAL).join(' ').split(' '));
const DOUBLE = new Set('co.uk org.uk ac.uk gov.uk co.in gov.in ac.in net.in org.in com.au net.au co.nz co.jp com.br com.mx co.za com.sg com.tr is-a.dev github.io gitlab.io pages.dev workers.dev vercel.app netlify.app web.app firebaseapp.com blogspot.com herokuapp.com onrender.com'.split(' '));
const HOSTED = new Set('github.io gitlab.io pages.dev workers.dev vercel.app netlify.app web.app firebaseapp.com blogspot.com herokuapp.com onrender.com'.split(' '));
const SHORT = new Set('bit.ly tinyurl.com is.gd cutt.ly rb.gy t.ly ow.ly shorturl.at goo.su'.split(' '));
const SWAP = { 0: 'o', 1: 'l', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', х: 'x', у: 'y', і: 'i', ѕ: 's', ԁ: 'd', ӏ: 'l', ο: 'o', α: 'a', ı: 'i' };
const flat = s => [...s.toLowerCase()].map(c => SWAP[c] || c).join('').replace(/rn/g, 'm').replace(/vv/g, 'w');
const LURE = /log-?in|sign-?in|verify|secure|account|password|wallet|gift|free-?nitro|kyc/i;
function distance(a, b) { // letters added, removed, changed or swapped
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[a.length][b.length];
}
function checkLink(raw) {
  raw = raw.trim(); if (!raw) return null;
  let text = /^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^[^/]+:\d+(\/|$)/.test(raw) ? raw : 'https://' + raw, u;
  try { u = new URL(text); } catch { return { error: 'That isn’t a complete web address. Paste the whole link.' }; }
  if (!/^https?:$/.test(u.protocol)) return { error: `This starts with “${u.protocol}”, so it isn’t a web link. Don’t open it unless you know what it does.` };
  const shown = (text.split('://')[1] || '').split(/[/?#]/)[0], typed = shown.slice(shown.lastIndexOf('@') + 1).replace(/:\d+$/, '');
  const host = /^[\x00-\x7f]*$/.test(typed) ? u.hostname : typed.toLowerCase(), ip = /^\d+\.\d+\.\d+\.\d+$/.test(u.hostname) || u.hostname.startsWith('[');
  if (!ip && !u.hostname.includes('.')) return { error: 'That address has no ending such as .com. Paste the whole link.' };
  const parts = host.split('.'), take = DOUBLE.has(parts.slice(-2).join('.')) ? 3 : 2, real = ip ? host : parts.slice(-take).join('.');
  const bad = [], odd = [], label = ip ? '' : parts.at(-take) || '', front = ip ? '' : parts.slice(0, -take).join('.');
  if (shown.includes('@')) bad.push(`Everything before the @ is decoration. This link goes to ${real}.`);
  if (ip) bad.push('It uses a bare number instead of a name. Real companies don’t send links like this.');
  if (/[^\x00-\x7f]/.test(host)) { if (/[a-z]/i.test(label) && /[\u0370-\u04ff\u0500-\u052f]/.test(label)) bad.push('The name mixes alphabets, so some letters only look like the ones you know.'); else odd.push('The name uses letters from outside the English alphabet. That’s normal in many languages, but check it’s the site you meant.'); }
  else if (/(^|\.)xn--/.test(host)) odd.push('The name hides special letters in code (xn--). Your browser may show it as something that looks familiar.');
  if (!ip && !TRUSTED.has(real)) {
    const words = label.split('-').filter(Boolean); let hit = null;
    for (const brand of Object.keys(OFFICIAL)) {
      const site = OFFICIAL[brand].split(' ')[0];
      if (words.some(w => w !== brand && flat(w) === flat(brand)) || (label !== brand && flat(label) === flat(brand))) hit = `“${label}” imitates ${site} by swapping characters that look alike.`;
      else if (words.includes(brand) || front.split(/[.-]/).some(w => flat(w) === flat(brand))) {
        // A name alone can be innocent (steam-cleaning.com). Together with login words it's the classic scam.
        const note = words.includes(brand) ? `It uses the name ${brand}, but ${brand}’s official site is ${site}.` : `“${brand}” is only at the front. Anyone can put that there. The owner of this link is ${real}.`;
        if (LURE.test(host) || /\.(com|net|org|in)\./.test(host)) hit = note; else { odd.push(note); break; }
      }
      else if (brand.length > 5 && words.some(w => w.length > 4 && distance(flat(w), flat(brand)) === 1)) hit = `“${label}” is one letter away from ${site}.`;
      if (hit) break;
    }
    if (hit) bad.push(hit);
    if (HOSTED.has(parts.slice(-2).join('.'))) odd.push('Anyone can make a free site at this kind of address, so the ending proves nothing about who made it.');
    if (/\.(zip|mov|xyz|top|click|icu|cfd|sbs|rest|quest)$/.test(real)) odd.push(`Plenty of honest sites end in .${parts.at(-1)}, but it’s cheap and scammers like it too.`);
    if ((host.match(/-/g) || []).length >= 3) odd.push('The name has a lot of dashes, which is common in throwaway scam sites.');
    if (LURE.test(host)) odd.push('The name itself talks about logins, accounts or prizes. Real companies rarely need to.');
  }
  if (SHORT.has(real)) odd.push('This is a shortened link, so you can’t see where it ends up.');
  if (u.protocol === 'http:') odd.push('It isn’t encrypted (http, not https), so don’t type anything private there.');
  if (/\.(exe|scr|msi|bat|cmd|ps1|vbs|js|jar|apk|iso|img|lnk|hta)$/i.test(u.pathname)) odd.push(`It points straight at a file that can run: ${u.pathname.split('/').pop()}`);
  if (u.port) odd.push(`It uses an unusual door into the server (port ${u.port}).`);
  const i = text.indexOf(typed), cut = i + typed.length - real.length;
  return { bad, odd, real, before: text.slice(0, cut), core: text.slice(cut, cut + real.length), after: text.slice(cut + real.length), known: TRUSTED.has(real) };
}
function showLink() {
  const box = $('linkout'), r = checkLink($('link').value); box.replaceChildren(); box.className = '';
  if (!r) { box.append(el('p', 'Paste a link to check it. Nothing is opened or sent anywhere.')); return; }
  if (r.error) { box.append(el('p', r.error)); return; }
  const a = el('p', null, 'anatomy'); a.append(el('span', r.before), el('mark', r.core), el('span', r.after)); box.append(a);
  box.append(el('p', 'The highlighted part decides who you’re really dealing with.', 'hint'));
  box.append(el('h3', r.bad.length ? 'Don’t open this one' : r.odd.length ? 'Be careful' : r.known ? 'This is a well-known site’s real address' : 'No tricks found in the address'));
  const ul = el('ul'); [...r.bad, ...r.odd].forEach(t => ul.append(el('li', t))); if (ul.children.length) box.append(ul);
  if (!r.bad.length) box.append(el('p', r.known ? 'People can still post harmful things on real sites, so stay alert to what the page asks for.' : 'This only reads the address. A scam can have a perfectly tidy one, so it isn’t a promise of safety.'));
  box.className = r.bad.length ? 'danger' : '';
}
$('link').addEventListener('input', showLink);
$('linkform').addEventListener('submit', e => { e.preventDefault(); showLink(); });
document.querySelectorAll('[data-link]').forEach(b => b.addEventListener('click', () => { $('link').value = b.dataset.link; showLink(); }));
showLink();

/* ---------- attack this page ---------- */
const GLYPHS = '#%&$@?!/<>{}[]=+*0123456789ABCDEFXYZ';
const garble = s => s.replace(/\S/g, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]);
let kept = null, run = 0;
function attack() {
  if (kept) return;
  kept = []; const id = ++run, y0 = $('hit').getBoundingClientRect().top, bar = $('ransom');
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, n => n.nodeValue.trim() && !n.parentElement.closest('script,style,noscript,datalist,#ransom,.skip') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT);
  while (walk.nextNode()) { const n = walk.currentNode, r = n.parentElement.getBoundingClientRect(); kept.push({ n, text: n.nodeValue, far: Math.abs(r.top - y0) }); }
  kept.sort((a, b) => a.far - b.far);
  const total = kept.length, t0 = performance.now(), LENGTH = still.matches ? 1 : 2600; let done = 0;
  document.body.classList.add('hit'); Void.hurt(true); bar.hidden = false; $('restore').focus({ preventScroll: true });
  $('ransomtext').textContent = 'Locking every piece of text on this page.';
  const tick = now => {
    if (id !== run || !kept) return;
    const want = Math.min(total, Math.ceil(total * Math.pow(Math.max(0, now - t0) / LENGTH, 1.6)));
    for (; done < want; done++) { const k = kept[done]; if (k.n.isConnected) { k.now = garble(k.text); k.n.nodeValue = k.now; } }
    $('ransomcount').textContent = `${done} of ${total} locked`;
    if (done < total) requestAnimationFrame(tick);
    else $('ransomtext').textContent = `Everything was locked in ${Math.max(.1, (performance.now() - t0) / 1000).toFixed(1)} seconds. This page can come back only because it kept a copy first.`;
  };
  requestAnimationFrame(tick);
}
function restore() {
  if (!kept) return; run++;
  for (const k of kept) if (k.now && k.n.isConnected && k.n.nodeValue === k.now) k.n.nodeValue = k.text;
  kept = null; document.body.classList.remove('hit'); Void.hurt(false); $('ransom').hidden = true;
  $('after').textContent = 'The copy saved it. Real files need the same: keep a backup somewhere ransomware can’t reach, such as a drive you unplug.';
  $('hit').focus({ preventScroll: true });
}
$('hit').addEventListener('click', attack); $('restore').addEventListener('click', restore);
addEventListener('keydown', e => { if (e.key === 'Escape') restore(); });
}
