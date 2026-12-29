// The vision, told (26 Dec; set anew 29 Dec). The user, 29 Dec: "the layout now is very bad, the type is far too big", and OFF/BEAT's
// site for "how the main text comes, how the elements are brought in": one thought at a time on the middle of the page, a
// middling line, a little text under it, lines rising out of a mask one after another, a long line whose letters fall into
// place, a list where only the line being read is at full ink. So the client's brief is still a story in six parts, and every
// line still does what it says, now at a size to be read:
//   1 They stay.      "Capital, debt and taxes" stop on the screen. Time comes to them letter by letter, from the right.
//   2 What they did.  Wars are won, families broken, rebellions raised, societies structured: each verb happens to its own
//                     letters, a line each, and all of it is still there to read at the end.
//   3 Go deeper.      Read down; the line on the middle of the screen is the one in full ink.
//   4 The purpose, and 6 Wherever there is growth: a line, and its few words under it.
//   5 The empire.     Grows while you scroll; stop, and "starts declining" declines.
//   7 We are here.    And who for, a line each.
// The words are the client's, whole and in order. They stand in the page as plain text (#story in ink.html and index.html),
// which is what a screen reader, reduced motion and ?vision=still get; this file sets the same words again for the eye. Change them
// in both (on localhost it warns if they differ). One for each About on the page (js/abouts.js).

import { WORDS } from './unfold.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const span = (v, a, b) => clamp((v - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
const out = (t) => 1 - (1 - t) ** 3;
const rnd = (k) => (((Math.sin(k * 12.9898 + 78.233) * 43758.5453) % 1) + 1) % 1;

// the screens of scroll each held part lasts
const STAY = 1.35, EMPIRE = 0.5;
const C = '<i class="ika-c">,</i>';

const HTML = `
<div class="vs-a"><div class="vs-pin vs-stay"><div class="vs-mid">
  <p class="ax-k vs-k"><b>01</b> Our vision</p>
  <p class="vs-1 vs-three"><span class="vs-w">Capital${C}</span> <span class="vs-w">debt</span> <span class="vs-nw"><span class="vs-and">and</span> <span class="vs-w">taxes</span></span></p>
  <p class="vs-2 vs-time"><span data-split>have stayed with humankind since time</span> <em data-split>immemorial.</em></p>
  <div class="vs-did">
    <p class="vs-2 vs-r"><span class="vs-n"><b>Wars</b> have been</span> <b class="vs-v" data-v="won">won${C}</b></p>
    <p class="vs-2 vs-r"><b class="vs-n">families</b> <span class="vs-v" data-v="broken"><span class="vs-brk"><span>bro</span><span>ken${C}</span></span></span></p>
    <p class="vs-2 vs-r"><b class="vs-n">rebellions</b> <span class="vs-v" data-v="raised" data-split>raised</span></p>
    <p class="vs-2 vs-r"><span class="vs-n">and <b>societies</b></span> <span class="vs-v" data-v="structured" data-split>structured</span></p>
    <p class="ax-p vs-by">by how <b>these three</b> were handled.</p>
  </div>
</div></div></div>
<div class="vs-over">
  <div class="vs-deep ax-in">
    <p class="ax-p vs-dull" data-rise>Money can look like the dullest thing there is, changing hands for no purpose but more money.</p>
    <p class="vs-1 vs-go" data-rise>Go deeper${C}</p>
    <p class="vs-2 vs-li">into the international <b>network of money,</b></p>
    <p class="vs-2 vs-li">how it is <b>structured,</b></p>
    <p class="vs-2 vs-li">how it moves <b>human psychology and behaviour,</b></p>
    <p class="vs-2 vs-li">and how its rightful deployment <b>compounds into wealth</b> that can last for generations,</p>
    <p class="vs-1 vs-li vs-call">and it becomes <em>a calling.</em></p>
  </div>
  <div class="vs-say ax-in">
    <p class="ax-h" data-rise>An org’s purpose can be derived from the goals of <b>the people who run it.</b></p>
    <p class="ax-p" data-rise>When earning, spending, investing and saving are decided with clarity and a right conscience, working with driven, <span class="ika-nw">venture-loving,</span> enterprising founders and creators follows.</p>
  </div>
  <div class="vs-q"><div class="vs-pin vs-emp">
    <p class="vs-1 vs-grow"><span>‘Every empire that <b>stops growing</b></span></p>
    <p class="vs-1 vs-fall"><span><span data-split>starts</span> <em data-split>declining.’</em></span></p>
  </div></div>
  <div class="vs-say vs-there ax-in">
    <p class="ax-h" data-rise>Wherever there is growth, ambition, professionalism and a right conscience, <b>we are there to make it happen,</b></p>
    <p class="ax-p" data-rise>as a premium service: aiming for volume would defeat the purpose of serving ambitious, metamorphic, <span class="ika-nw">non-greedy</span> owners.</p>
  </div>
  <div class="vs-d ax-in">
    <p class="vs-1 vs-here" data-rise>‘We are here</p>
    <p class="vs-f" data-rise><span>for</span> <b>founders and promoters;</b></p>
    <p class="vs-f" data-rise><span>for</span> <b>investors${C}</b> <span class="vs-t">from angels to family offices and venture capital;</span></p>
    <p class="vs-f" data-rise><span>for</span> <b>creatives and curious souls${C}</b> <span class="vs-t">data and knowledge geeks,</span></p>
    <p class="vs-f" data-rise><span>and</span> <b>anyone curious</b> <span>about the</span> <em>world.’</em></p>
  </div>
</div>`;

export function setupVision({ sec = document.getElementById('story'), reduced, local } = {}) {
  if (!sec || reduced || /[?&]vision=still\b/.test(location.search)) return null;
  const vs = document.createElement('div');
  vs.className = 'vs';
  vs.setAttribute('aria-hidden', 'true');
  vs.innerHTML = HTML;
  if (local) {
    const plain = (e) => { const c = e.cloneNode(true); c.querySelectorAll('.turn-was').forEach((n) => n.remove()); return c.textContent.replace(/[\s\d]+/g, ''); };
    if (plain(sec.querySelector('.ika-vs')) !== plain(vs)) console.warn('the vision: its words here and in the page differ', plain(sec.querySelector('.ika-vs')), plain(vs));
  }
  sec.classList.add('vs-live');
  sec.append(vs);
  const $ = (s) => vs.querySelector(s), $$ = (s) => [...vs.querySelectorAll(s)];
  const el = { a: $('.vs-a'), stay: $('.vs-stay'), mid: $('.vs-mid'), w: $$('.vs-w'), did: $('.vs-did'), rows: $$('.vs-r'), by: $('.vs-by'), li: $$('.vs-li'), q: $('.vs-q'), grow: $('.vs-grow > span') };

  // ---- letters of their own, for the words whose letters act (a word's letters stay together, so a phone breaks the line
  // between words)
  $$('[data-split]').forEach((e) => {
    const words = e.textContent.split(' ');
    e.textContent = '';
    words.forEach((w, i) => {
      const box = document.createElement('span'); box.className = 'vs-nw';
      [...w].forEach((c) => { const s = document.createElement('span'); s.className = 'vs-c'; s.textContent = c; box.append(s); });
      e.append(box); if (i < words.length - 1) e.append(' ');
    });
  });
  const chars = (s) => [...vs.querySelectorAll(`${s} .vs-c`)];
  const time = chars('.vs-time'), raised = chars('[data-v="raised"]'), built = chars('[data-v="structured"]'), falls = chars('.vs-fall'), brk = $$('.vs-brk > span'), won = $('[data-v="won"]');

  // ---- the lines that are simply said open as every heading and text of the two Abouts does (js/unfold.js)
  $$('[data-rise], .vs-three, .vs-k').forEach((p) => WORDS.add(p, p.matches('.vs-three, .vs-go, .vs-here, .ax-h') ? 'head' : 'text'));
  WORDS.add($('.vs-call'), 'head', 0.6);
  // the list read down, word by word (its last line is a heading of its own)
  const lines = el.li.filter((p) => !p.matches('.vs-call')).map((p) => {
    const ws = [], walk = (n) => [...n.childNodes].forEach((c) => {
      if (c.nodeType !== 3) { walk(c); return; }
      const f = document.createDocumentFragment();
      c.nodeValue.split(/(\s+)/).forEach((t) => { if (!t) return; if (/^\s+$/.test(t)) { f.append(' '); return; } const s = document.createElement('span'); s.textContent = t; f.append(s); ws.push(s); });
      c.replaceWith(f);
    });
    walk(p);
    return { p, ws };
  });

  el.a.style.setProperty('--len', 2 + STAY); el.q.style.setProperty('--len', 1 + EMPIRE);

  // ---- its sizes
  const M = { W: 0, H: 0, phone: false, low: 0, key: '' };
  function measure() {
    M.W = innerWidth; M.H = el.stay.offsetHeight || innerHeight;
    M.phone = M.W <= M.H || (M.W < 900 && M.H > 520);
    M.low = el.did.offsetHeight / 2;
    M.key = '';
    // (how far along the line each letter of time's is, in the letters' own size, whatever line it falls on)
    const fs = parseFloat(getComputedStyle(time[0]).fontSize);
    let run = 0;
    M.along = time.map((c) => { const at = run; run += c.offsetWidth / fs; return at; });
    M.long = run;
  }

  // ---- the three, by hand: taken hold of, they come with it and spring home
  const hand = el.w.map((e) => ({ e, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, held: false }));
  hand.forEach((h) => {
    h.e.addEventListener('pointerdown', (e) => {
      S.live = true; // (the page may be standing still)
      if (e.pointerType === 'touch') { h.vy += 500; h.vx += (rnd(e.clientX) - 0.5) * 500; return; }
      e.preventDefault();
      h.held = true; h.sx = e.clientX - h.x; h.sy = e.clientY - h.y; h.e.setPointerCapture(e.pointerId); h.e.classList.add('is-held');
    });
    h.e.addEventListener('pointermove', (e) => { if (h.held) { h.tx = e.clientX - h.sx; h.ty = e.clientY - h.sy; } });
    const drop = () => { h.held = false; h.tx = h.ty = 0; h.e.classList.remove('is-held'); };
    h.e.addEventListener('pointerup', drop); h.e.addEventListener('pointercancel', drop);
  });

  // ---- the frame
  const T = (e, s) => { if (e._t !== s) { e._t = s; e.style.transform = s; } };
  const O = (e, v) => { const s = v >= 0.999 ? '' : v <= 0.001 ? '0' : v.toFixed(3); if (e._o !== s) { e._o = s; e.style.opacity = s; e.style.visibility = s === '0' ? 'hidden' : ''; } };
  // out of focus and faint at 0, sharp and full at 1
  const soft = (e, k, most) => { const b = Math.round((1 - k) * most * 2) / 2, s = b ? `blur(${b}px)` : ''; if (e._b !== s) { e._b = s; e.style.filter = s; } O(e, k); };
  const S = { decline: 0, still: 0, live: false };
  let test = null; // (localhost: a clock of its own)

  function stayFrame(u, dt) {
    // time, coming to them as a thread is drawn in: what has arrived lies straight, the rest still waves behind it
    const front = mix(-3, M.long + 0.5, span(u, -0.44, 0.34));
    time.forEach((c, i) => {
      const d = Math.max(0, M.along[i] - front);
      if (!d) { T(c, ''); O(c, 1); return; }
      const amp = 0.95 * (1 - Math.exp(-d / 5)), s = d * 0.62 + u * 5, sag = 1 - Math.exp(-d / 5);
      T(c, `translate3d(${(d * 0.34).toFixed(3)}em,${(-amp * Math.sin(s) * sag).toFixed(3)}em,0) rotate(${(-Math.atan(amp * sag * 0.62 * Math.cos(s) / 1.34) * 57.3).toFixed(1)}deg)`);
      O(c, 1 - ease(span(d, 4, 17)));
    });
    // what they did: a line each, and each stays
    const at = [0.42, 0.56, 0.7, 0.84], len = 0.24;
    el.rows.forEach((r, i) => {
      const p = span(u, at[i], at[i] + len), n = r.children[0], v = r.children[1];
      O(r, span(p, 0, 0.35));
      // (won: the word comes in from the other side, and what it meets gives way before it stands)
      if (i === 0) { const m = 1 - out(span(p, 0, 0.72)), c = (1 - span(p, 0, 0.72)) ** 2, hit = Math.sin(span(p, 0.66, 1) * Math.PI) * 0.16; T(n, `translate3d(${(-m * M.W * 0.1 - hit * 26).toFixed(1)}px,0,0)`); T(won, `translate3d(${(c * M.W * 0.34).toFixed(1)}px,0,0) skewX(${(-c * 24 + hit * 30).toFixed(1)}deg)`); return; }
      const m = 1 - out(span(p, 0, 0.6)), s = m ? `translate3d(0,${(m * 70).toFixed(1)}%,0)` : '';
      T(n, s); if (i === 1) T(v, s);
    });
    // (snapped, as a stick is: both halves hang from their outer ends)
    const b = ease(span(u, at[1] + 0.12, at[1] + 0.28)), k = b + 0.12 * Math.sin(b * Math.PI);
    T(brk[0], `rotate(${(7 * k).toFixed(2)}deg) translate(${(-0.03 * k).toFixed(4)}em,0)`);
    T(brk[1], `rotate(${(-8 * k).toFixed(2)}deg) translate(${(0.05 * k).toFixed(4)}em,0)`);
    // (raised: hauled up one after another, a step higher each; structured: lying anyhow, then stood up in order)
    raised.forEach((c, i) => { const q = span(u, at[2] + 0.04 + i * 0.022, at[2] + 0.16 + i * 0.026), e = 1 - (1 - q) ** 3 * Math.cos(q * 5); T(c, `translate3d(0,${mix(0.95, -0.05 * i, e).toFixed(3)}em,0)`); O(c, span(q, 0, 0.4)); });
    built.forEach((c, i) => { const q = ease(span(u, at[3] + 0.03 + i * 0.011, at[3] + 0.13 + i * 0.011)), m = 1 - q, side = i % 2 ? 1 : -1; T(c, m ? `translate3d(${((rnd(i + 3) - 0.5) * 0.7 * m).toFixed(3)}em,${((0.18 + rnd(i + 17) * 0.22) * m).toFixed(3)}em,0) rotate(${(side * (58 + rnd(i + 31) * 60) * m).toFixed(1)}deg)` : ''); });
    const by = span(u, at[3] + 0.16, at[3] + 0.28);
    O(el.by, by); T(el.by, `translate3d(0,${((1 - out(by)) * 60).toFixed(1)}%,0)`);
    // the three handled, one after another, as the line says it; or by your hand
    let lean = 0, live = false;
    hand.forEach((h, i) => {
      const s = span(u, at[3] + 0.2 + i * 0.06, at[3] + 0.38 + i * 0.06), dip = Math.sin(s * Math.PI) ** 2 * (M.phone ? 5 : 9);
      const f = h.held ? 420 : 130, c = h.held ? 34 : 9;
      h.vx += ((h.tx - h.x) * f - h.vx * c) * dt; h.vy += ((h.ty - h.y) * f - h.vy * c) * dt;
      h.x += h.vx * dt; h.y += h.vy * dt;
      if (Math.abs(h.x) + Math.abs(h.y) + Math.abs(h.vx) + Math.abs(h.vy) > 0.4 || h.held) live = true; else h.x = h.y = h.vx = h.vy = 0;
      T(h.e, `translate3d(${h.x.toFixed(1)}px,${(h.y + dip).toFixed(1)}px,0) rotate(${(h.vx * 0.004 + dip * 0.12 * (i - 1)).toFixed(2)}deg)`);
      lean += h.x + h.y * 0.6 * (i - 1 || 0.4);
    });
    T(el.did, `skewX(${(-clamp(lean / M.W, -1, 1) * 26).toFixed(2)}deg)`);
    // (what is on the screen so far stands on its middle; the next part coming up over it, this one goes on slower and out of
    // focus)
    const cover = span(u, STAY, STAY + 1);
    T(el.mid, `translate3d(0,${(M.low * (1 - ease(span(u, 0.3, 0.72))) - cover * M.H * 0.3).toFixed(1)}px,0)`);
    soft(el.mid, 1 - span(cover, 0.02, 0.4), M.phone ? 7 : 11);
    return live;
  }

  // the line nearest the middle of the screen in full ink, the rest waiting
  function listFrame() {
    lines.forEach(({ p, ws }) => {
      const r = p.getBoundingClientRect(), v = (r.top + r.bottom) / 2 / M.H;
      if (v < -0.1 || v > 1.1) return;
      // (the ink comes along the line from its first word to its last as the line comes to the middle, and leaves it all at once)
      const gone = ease(span(v, 0.44, 0.32));
      ws.forEach((w, i) => { const come = ease(span((0.63 - v) / 0.13 - (i / ws.length) * 0.62, 0, 0.38)), o = mix(0.17, 1, come * (1 - gone)).toFixed(2); if (w._o !== o) { w._o = o; w.style.opacity = o; } });
    });
  }

  function empireFrame(w, dt, moving) {
    // it grows with the scroll…
    T(el.grow, `scale(${mix(0.5, 1, ease(span(w, -0.55, EMPIRE * 0.7))).toFixed(4)})`);
    O(falls[0].closest('.vs-fall'), span(w, -0.3, -0.05));
    // …and when you stop, it starts declining (it gives a moment first; the scroll picks it up again)
    if (test) { S.decline = test.decline ?? S.decline; } else {
      S.still = moving ? 0 : S.still + dt;
      const to = w > -0.35 && S.still > 0.55 ? 1 : 0;
      S.decline += (to - S.decline) * (1 - Math.exp(-dt * (to ? 0.55 : 5)));
      if (S.decline < 0.002) S.decline = 0;
    }
    const n = falls.length, D = M.H * 0.09;
    falls.forEach((c, i) => { const f = Math.max(0, (i - 2) / (n - 3)), k = S.decline; T(c, k ? `translate3d(0,${(f ** 1.9 * D * k).toFixed(1)}px,0) rotate(${(f * 13 * k).toFixed(2)}deg)` : ''); });
  }

  function frame(dt = 0.016) {
    const r = sec.getBoundingClientRect(), vh = innerHeight;
    if (r.top > vh * 1.2 || r.bottom < -vh * 0.2) return;
    const key = `${r.top.toFixed(1)} ${M.W}`, moving = key !== M.key;
    M.key = key;
    const a = el.a.getBoundingClientRect(), q = el.q.getBoundingClientRect();
    if (a.bottom > 0 && a.top < vh && (moving || S.live)) S.live = stayFrame(-a.top / M.H, dt);
    if (moving) {
      listFrame();
    }
    if (q.bottom > 0 && q.top < vh) empireFrame(-q.top / M.H, dt, moving);
  }

  measure();
  document.fonts?.ready.then(() => { measure(); frame(); window.ScrollTrigger?.refresh(); });
  let rz = 0, lastW = innerWidth;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth !== lastW || Math.abs(M.H - el.stay.offsetHeight) > 2) { lastW = innerWidth; measure(); frame(); } }, 120); });
  let was = performance.now();
  window.gsap.ticker.add(() => { const now = performance.now(), dt = Math.min(0.04, (now - was) / 1000); was = now; if (!test) frame(dt); });
  frame();
  const api = { el, M, S, hand, measure, frame, hold: (o) => { test = o; frame(0.016); } };
  if (local) (window.__visions ||= []).push(window.__vision = api);
  return api;
}
