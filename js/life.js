// (Now, 23 Nov later: the home only, played by the scroll: see lifeHome's own note below. What follows is the first cut;
// lifeServices and lifeSectors are kept here unloaded. Services has the note instead, js/services.js.)
//
// The life (23 Nov). The user: About, the team, Services and Sectors are one version now, simple; make them creative
// through the site's own theme, metamorphosis, "something which is there at the page continuously", with a reason, and
// not the same thing on every page: "every section should have its own story". The butterfly that flew in and settled on
// the headings' italic words "doesn't make any sense". Of three ideas the user chose "one life, told across the site":
// one creature, each place a different chapter of its life, so whoever goes round the site sees the whole change, and
// each page makes sense alone. It ends at every page's foot, landing on the wordmark.
//
// - The home (About, then the team; js/firm.js): an egg on the M of "Metamorph". The caterpillar comes out and walks along
//   the tops of the letters as About opens, growing as it goes; at the end of the word it lets itself down on its silk, and
//   hangs beside the page while you read, the thread running back up to the word. At the team it turns, hangs in a J and
//   becomes a chrysalis; it changes as you pass each person (it hardens, darkens, the wing shows through), and at the end
//   of the team it splits: the butterfly comes out, dries its wings, and flies down to the foot's wordmark.
// - Services (js/services-life.js): inside the chrysalis. One side's wings in the margin, made as the four are read: the
//   veins (fundraising and readiness: the structure that holds), the scales laid row on row (wealth, built up over
//   time), the pattern with its eyespot of orbits (strategy), the colour, the brand's dawn (financial services). At the
//   foot the made butterfly flies down to the wordmark.
// - Sectors (js/ink-sectors.js): the grown butterfly at work, going from sector to sector as a butterfly works flowers,
//   carrying pollen between them, as capital and know-how move between industries: to the sector being read, or the one
//   pointed at; then the wordmark.
// It answers you: the caterpillar stops when the pointer comes near; the chrysalis twitches when touched (a real one
// does); the butterfly on its perch opens and shuts its wings when you come close.
//
// How: one canvas over the screen (pointer-events none), drawn only while something moves (a scroll, the crawl, the wings);
// the drawings are js/life-draw.js, engraved in one ink, chosen from the ground under each thing (ink on the paper, silver
// on the night). With less motion asked for, everything is where the scroll puts it, still. Handle __life (localhost).

import { drawEgg, drawCaterpillar, drawChrysalis, drawButterfly, drawWingPlate, drawCocoon, changeAt, hangPoint, rgba } from './life-draw.js';

const { gsap } = window;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const smooth = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1));
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const narrow = () => matchMedia('(max-aspect-ratio: 1/1), (max-width: 899px) and (min-height: 521px)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

// ---------------------------------------------------------------- the inks: from the ground under a thing

const INK_P = [22, 28, 36], INK_N = [223, 227, 232], PAPER = [242, 243, 239], NIGHT = [10, 16, 28];
const GOLD_P = [176, 138, 62], GOLD_N = [214, 180, 106];
// every block with a ground of its own, in page order (a later one lies over an earlier one, as Services' pile does)
let blocks = [], rects = null;
function lightOf(e) {
  const gr = e.dataset.ground;
  if (gr === 'night' || e.classList.contains('ik-night')) return 0;
  if (gr === 'blue' || e.classList.contains('dw-blue')) return 0.1;
  if (e.classList.contains('fm')) {
    const c = (getComputedStyle(e).color.match(/[\d.]+/g) || [0, 0, 0]).map(Number);
    return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 > 0.5 ? 0 : 1;
  }
  return 1;
}
function readGrounds() {
  blocks = $$('[data-ground], .ik-night, .dw-day, .dw-first, .dw-blue, .fm').map((e) => ({ e, L: lightOf(e) }));
  rects = null;
}
// how light the ground is at a height of the screen (0 the night, 1 the paper), softened over a little height
function lightAt(y) {
  if (!rects) rects = blocks.map((b) => b.e.getBoundingClientRect());
  const at = (yy) => { let L = 1; for (let i = 0; i < blocks.length; i++) { const r = rects[i]; if (r.top <= yy && r.bottom > yy && r.height) L = blocks[i].L; } return L; };
  return (at(y - 50) + at(y) * 2 + at(y + 50)) / 4;
}
export function inksAt(y) {
  const k = smooth(0.3, 0.7, lightAt(y));
  return { ink: mixc(INK_N, INK_P, k), ground: mixc(NIGHT, PAPER, k), gold: mixc(GOLD_N, GOLD_P, k) };
}

// ---------------------------------------------------------------- the stage

const ptr = { x: -1e4, y: -1e4 };
function stage() {
  const cv = document.createElement('canvas');
  cv.className = 'life';
  cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);
  const g = cv.getContext('2d');
  const S = { cv, g, W: 0, H: 0, dpr: 1 };
  S.size = () => {
    S.W = innerWidth; S.H = innerHeight; S.dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(S.W * S.dpr); cv.height = Math.round(S.H * S.dpr);
    cv.style.width = `${S.W}px`; cv.style.height = `${S.H}px`;
  };
  S.clear = () => { g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); g.clearRect(0, 0, S.W, S.H); };
  S.size();
  return S;
}
// the loop: a frame is drawn when the page has moved or something in the story is still moving
function run(S, story) {
  let want = true, last = 0, lastY = scrollY, vel = 0;
  const kick = () => { want = true; };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { S.size(); readGrounds(); story.layout?.(); kick(); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; ptr.x = e.clientX; ptr.y = e.clientY; kick(); }, { passive: true });
  document.addEventListener('pointerleave', () => { ptr.x = ptr.y = -1e4; kick(); });
  // (fonts and late layout move things a little after the page arrives)
  [600, 1600, 3200].forEach((ms) => setTimeout(() => { readGrounds(); story.layout?.(); kick(); }, ms));
  document.fonts?.ready.then(() => { story.layout?.(); kick(); });
  const tick = () => {
    const now = performance.now() / 1000, dt = last ? Math.min(0.05, now - last) : 1 / 60;
    last = now;
    const dy = scrollY - lastY;
    lastY = scrollY;
    vel = mix(vel, dy / Math.max(dt, 1 / 120), 0.25);
    if (!want && Math.abs(dy) < 0.01) return;
    want = false;
    rects = null;
    S.clear();
    if (story.frame(now, dt, vel)) want = true;
  };
  gsap.ticker.add(tick);
  return { kick, tick };
}

// ---------------------------------------------------------------- the foot: where every story ends

const mctx = document.createElement('canvas').getContext('2d');
// the top of the h's stem in the foot's wordmark (its letters are spans so this can be found), on the screen
function footPerch(at = 8) {
  const word = $('.fm-word');
  if (!word) return null;
  const letters = $$('span', word), h = letters[at] || letters[letters.length - 1];
  if (!h) return null;
  const cs = getComputedStyle(word), fs = parseFloat(cs.fontSize) || 100;
  mctx.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
  const m = mctx.measureText(h.textContent || 'h');
  const A = m.fontBoundingBoxAscent ?? fs * 0.97, D = m.fontBoundingBoxDescent ?? fs * 0.24;
  const r = h.getBoundingClientRect();
  const base = r.top + (r.height - (A + D)) / 2 + A;
  return { x: r.left - (m.actualBoundingBoxLeft || 0) + fs * 0.06, y: base - (m.actualBoundingBoxAscent || fs * 0.74), fs };
}
// its size, perched there: about half the letters' height, as the foot's butterfly was
const perchSpan = (p) => clamp((p?.fs || 120) * (narrow() ? 0.52 : 0.42), narrow() ? 46 : 64, 120);

// the butterfly on its perch: it opens and shuts its wings slowly a while after it lands, and again when you come close
function perched(g, p, span, I, t, awake, colour = 0) {
  const open = reduced ? 0.7 : awake > 0 ? 0.62 + 0.36 * Math.sin(t * 1.3) * Math.min(1, awake) : 0.86;
  drawButterfly(g, p.x, p.y - span * 0.2, span, I, { open, t, colour });
}
// a flight from a to b (both on the screen), k 0..1, over a bow; its wings beating
function flightAt(a, b, k, bow, t) {
  const e = ease(k);
  const x = mix(a.x, b.x, e) + Math.sin(k * Math.PI) * bow.x + (reduced ? 0 : Math.sin(t * 3.1) * 6 * Math.sin(k * Math.PI));
  const y = mix(a.y, b.y, e) + Math.sin(k * Math.PI) * bow.y + (reduced ? 0 : Math.cos(t * 2.3) * 5 * Math.sin(k * Math.PI));
  return { x, y };
}
const flap = (t, f = 7) => (reduced ? 0.75 : 0.5 + 0.5 * Math.sin(t * TAU * f));

// ---------------------------------------------------------------- the home: the egg, the caterpillar, the chrysalis

// the tops of a word's letters, column by column, as a walk along them (the letters drawn where the page set them)
function contourOf(el) {
  const r0 = el.getBoundingClientRect();
  if (!r0.width) return null;
  const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize) || 100;
  const cv = document.createElement('canvas');
  // (room above and below the word's box: its letters' own boxes may reach past it)
  const PAD = Math.ceil(fs * 0.5);
  cv.width = Math.ceil(r0.width) + 8;
  cv.height = Math.ceil(r0.height) + PAD * 2;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.font = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
  g.fillStyle = '#000';
  // (the line's own baseline, from a probe of no size sitting on it: the letters may still be rising into place, but
  // where they will stand is where the caterpillar walks)
  const probe = document.createElement('span');
  probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline;';
  el.append(probe);
  const base = probe.getBoundingClientRect().top - r0.top;
  probe.remove();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
  let node, seen = 0, firstEnd = 0;
  while ((node = walker.nextNode())) {
    for (let i = 0; i < node.length; i++) {
      const ch = node.data[i];
      if (!ch.trim()) continue;
      range.setStart(node, i); range.setEnd(node, i + 1);
      const rr = range.getBoundingClientRect();
      // (only a letter on the line itself: a copy of it waiting above or below is not the word)
      if (!rr.width || rr.top + rr.height / 2 < r0.top || rr.top + rr.height / 2 > r0.bottom) continue;
      g.fillText(ch, rr.left - r0.left, PAD + base);
      if (!seen) firstEnd = rr.right - r0.left;
      seen++;
    }
  }
  if (!seen) return null;
  const W = cv.width, H = cv.height, d = g.getImageData(0, 0, W, H).data;
  const tops = [];
  for (let x = 0; x < W; x += 2) {
    let top = null;
    for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 110) { top = y - PAD; break; }
    tops.push([x, top]);
  }
  // (after the first letter it keeps to the small letters' height: it passes in front of a tall stem, a t's or an h's,
  // as if along the t's bar, rather than folding itself over a narrow top)
  const small = tops.filter((p) => p[1] != null && p[0] > firstEnd).map((p) => p[1]).sort((a, b) => a - b);
  const xh = small.length ? small[Math.floor(small.length * 0.6)] : null;
  if (xh != null) tops.forEach((p) => { if (p[1] != null && p[0] > firstEnd) p[1] = Math.max(p[1], xh); });
  const first = tops.findIndex((p) => p[1] != null);
  let lastI = tops.length - 1;
  while (lastI > 0 && tops[lastI][1] == null) lastI--;
  if (first < 0) return null;
  const pts = [];
  for (let i = first; i <= lastI; i++) {
    let y = tops[i][1];
    if (y == null) {
      // (a gap between letters: straight across it, from the last top to the next)
      let j = i;
      while (j <= lastI && tops[j][1] == null) j++;
      const a = pts.length ? pts[pts.length - 1][1] : tops[j][1];
      y = mix(a, tops[j][1], 0.5);
    }
    pts.push([tops[i][0], y]);
  }
  // (a little smoothed, so it walks over the letters, not their pixels)
  const sm = pts.map((p, i) => [p[0], (pts[Math.max(0, i - 1)][1] + p[1] * 2 + pts[Math.min(pts.length - 1, i + 1)][1]) / 4]);
  const L = [0];
  for (let i = 1; i < sm.length; i++) L.push(L[i - 1] + Math.hypot(sm[i][0] - sm[i - 1][0], sm[i][1] - sm[i - 1][1]));
  return { pts: sm, L, len: L[L.length - 1], fs };
}
// a point on the walk and the way out of the letters there (up, or out over an edge)
function along(c, s) {
  s = clamp(s, 0, c.len);
  let lo = 0, hi = c.L.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c.L[m] <= s) lo = m; else hi = m; }
  const f = (s - c.L[lo]) / Math.max(1e-6, c.L[hi] - c.L[lo]);
  const a = c.pts[lo], b = c.pts[hi];
  const j = Math.max(0, lo - 3), k = Math.min(c.pts.length - 1, hi + 3);
  let tx = c.pts[k][0] - c.pts[j][0], ty = c.pts[k][1] - c.pts[j][1];
  const l = Math.hypot(tx, ty) || 1;
  return { x: mix(a[0], b[0], f), y: mix(a[1], b[1], f), nx: ty / l, ny: -tx / l };
}

//
// The user, of the life on the glass: "it should be scroll triggered, because otherwise it looks very odd", and the change
// itself "very off". Their pick of three ("A, the life, read with you"): everything here is where the scroll puts it, so it
// stops when you stop and runs back when you scroll back; the change is one big moment, in the real steps a butterfly goes
// through, beside the words it belongs to.
// - On the word (kept as it was, the part the user loved): the egg on the M, the caterpillar out and along the letters'
//   tops by itself while the word is on the screen (never behind the scroll).
// - Down the page: the scroll is its legs. It walks down with you on long diagonals over the words and pictures, and, as
//   caterpillars leave silk wherever they walk, it walks under the lines that matter (the client's three bold lines in the
//   vision: the statement, the empire, who we are here for along its ledger rule; then the practice's "thirty years") and
//   its silk underlines them. It grows as it goes.
// - At the practice: it climbs off the page under the nav's tab and lets go, swinging down to hang by its tail from the
//   tab, under the name; it draws its head up into a J. Then the scroll reels in every line of silk it laid (the last
//   first, the earlier ones from the page above) and winds them round it, thirty turns, the practice's thirty years: what
//   you read becomes its cocoon. Through the values it hangs there (Who we are, after it, was taken off 23 Nov), the wing
//   inside slowly showing through.
// - At the team's line ("Everyone here has changed form at least once."): the case tears open at its foot, the butterfly
//   comes out, seen from its side, wings small, crumpled and hanging, abdomen swollen; the scroll pumps the wings full; it
//   turns to face you and opens them (js/life-draw.js changeAt).
// - Then it goes to each person in turn as you reach them, resting on their name, and at the foot lands on the M of the
//   wordmark, where its egg was laid on the other one. Flights are set off by the scroll and flown in time; a scroll back
//   brings it back, to its case at last.

export function lifeHome({ firm }) {
  const word = $('.ika-word', firm), team = $('#team', firm);
  const title = $('#team-title', firm) || team;
  if (!word || !team) return null;
  document.documentElement.dataset.life = 'home';
  readGrounds();
  const S = stage(), g = S.g;
  const N = 12;
  let C = null;
  const layout = () => { const c = contourOf(word); if (c) C = c; };
  layout();
  // the lines it walks under and lays its silk along
  const LINES = [['#ika-story-h', 'base'], ['.ika-vs-q p', 'base'], ['.ika-vs-for .ika-vs-l', 'rule'], ['#ika-pr-h', 'base']]
    .map(([s, how]) => ({ el: $(s, firm), how })).filter((l) => l.el);
  const st = { u: 0, sway: 0, swayV: 0, rot: 0, rotV: 0, touched: false, nextTwitch: 0, at: 0, fly: null, caseFall: null, landedAt: 0, heading: 0, lastP: null };
  // its sizes: on the word; grown, by the time it climbs; the cocoon (the caterpillar's girth sets it); the butterfly perched
  const Rw = () => (narrow() ? 3.4 : clamp((C?.fs || 200) * 0.028, 4.2, 7.6));
  // (the caterpillar grows a little as it walks, and the cocoon is made round that girth. 23 Nov, the user: "reduce the
  // size of caterpillar": it grew to twice the word's size and the cocoon to a quarter of the screen; now it grows by a
  // quarter on a laptop (the cocoon about 130px), by two thirds on a phone, whose word size is smaller (about 80px))
  const Rend = () => Rw() * (narrow() ? 1.7 : 1.25);
  const cocLen = () => Rend() / 0.072;
  const nameSpan = () => (narrow() ? 52 : 76);
  // where it hangs: from the middle of the nav's tab, under the name
  const anchor = () => { const r = $('.nav-tab')?.getBoundingClientRect(); return r && r.width ? { x: (r.left + r.right) / 2, y: r.bottom - 1 } : { x: S.W / 2, y: 0 }; };
  const bump = (x) => Math.max(0, Math.sin(x)) ** 2;

  // ---- a line's place: the last line of a heading (its baseline, a little under), or a ledger line's rule; screen px
  const metrics = new Map();
  function fontBox(el) {
    const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize) || 40, key = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    if (!metrics.has(key)) {
      mctx.font = key;
      const m = mctx.measureText('x');
      metrics.set(key, { A: m.fontBoundingBoxAscent ?? fs * 0.95, D: m.fontBoundingBoxDescent ?? fs * 0.25, fs });
    }
    return metrics.get(key);
  }
  const range = document.createRange();
  function lineOf(l) {
    const out = [];
    const walker = document.createTreeWalker(l.el, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.data.trim()) continue;
      const fb = fontBox(node.parentElement);
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) out.push({ l: r.left, r: r.right, b: r.bottom, base: r.top + (r.height - (fb.A + fb.D)) / 2 + fb.A, fs: fb.fs });
    }
    if (!out.length) return null;
    const maxB = Math.max(...out.map((r) => r.b)), fs = Math.max(...out.map((r) => r.fs));
    const last = out.filter((r) => r.b > maxB - fs * 0.55);
    const x0 = Math.min(...last.map((r) => r.l)), x1 = Math.max(...last.map((r) => r.r));
    if (l.how === 'rule') return { x0, x1, y: l.el.getBoundingClientRect().bottom - 0.5, fs };
    const base = last.reduce((a, r) => a + r.base, 0) / last.length;
    return { x0: x0 + fs * 0.02, x1, y: base + fs * 0.17, fs };
  }

  // ---- its way down the page, in page px: the tops of the word's letters, then diagonals and lines
  // (a long diagonal between two places, then another back, each about two thirds of a screen down; corners rounded)
  // (23 Nov, later; the user: "let the caterpillar move a bit randomly patterned") and wandering on them: side to side in
  // a few slow waves of its own, as a caterpillar never walks a straight line (k: the leg's own number, so its waves are
  // the same every frame)
  function legs(a, b, H, W, k = 0) {
    const n = Math.max(1, Math.round((b[1] - a[1]) / (H * 0.7)));
    const xs = narrow() ? [0.12, 0.88] : [0.16, 0.8];
    const pts = [a];
    let right = a[0] < W / 2;
    // (24 Nov, the user: "the caterpillar can go out of the viewport as well": on every other long way down, its first
    // turn is out past the edge of the screen, and it comes back in further down)
    for (let j = 1; j < n; j++) { const out = j === 1 && k % 2 === 1; pts.push([out ? W * (right ? 1.16 : -0.16) : W * xs[right ? 1 : 0] + (hashn(j + k * 7) - 0.5) * W * 0.1, mix(a[1], b[1], j / n)]); right = !right; }
    pts.push(b);
    return wander(chaikin(chaikin(pts)), k * 3.7 + 1, narrow() ? 18 : 34);
  }
  function wander(pts, seed, amp) {
    const R = [pts[0]];
    for (let i = 1; i < pts.length; i++) fine(R[R.length - 1], pts[i], 10).forEach((p) => R.push(p));
    const L = [0];
    for (let i = 1; i < R.length; i++) L.push(L[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]));
    const T = L[L.length - 1] || 1, p1 = hashn(seed) * TAU, p2 = hashn(seed + 1) * TAU, p3 = hashn(seed + 2) * TAU;
    return R.map((p, i) => {
      const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)];
      const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
      const s = L[i], taper = Math.min(1, s / 140, (T - s) / 140);
      const w = amp * taper * (0.55 * Math.sin(s / 120 + p1) + 0.3 * Math.sin(s / 52 + p2) + 0.15 * Math.sin(s / 23 + p3));
      return [p[0] - (ty / l) * w, p[1] + (tx / l) * w];
    });
  }
  // (and the user: the underline "can be random too instead of straight - straight looks very off") its way under a line:
  // laid by hand, a little off level and never quite straight, a few pixels up and down along it
  function under(ln, k) {
    const n = Math.max(2, Math.ceil((ln.x1 - ln.x0) / 8)), amp = clamp(ln.fs * 0.04, 1.8, 5), slope = (hashn(k * 5 + 3) - 0.5) * 0.014;
    const q1 = hashn(k * 3) * TAU, q2 = hashn(k * 3 + 1) * TAU, out = [];
    for (let i = 1; i <= n; i++) { const x = mix(ln.x0, ln.x1, i / n), d = x - ln.x0; out.push([x, ln.y + slope * d + amp * (0.65 * Math.sin(d / 74 + q1) + 0.35 * Math.sin(d / 25 + q2))]); }
    return out;
  }
  const hashn = (n) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
  const chaikin = (p) => { if (p.length < 3) return p; const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; o.push([mix(a[0], b[0], 0.25), mix(a[1], b[1], 0.25)], [mix(a[0], b[0], 0.75), mix(a[1], b[1], 0.75)]); } o.push(p[p.length - 1]); return o; };
  const fine = (a, b, step = 8) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), o = []; for (let i = 1; i <= n; i++) o.push([mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)]); return o; };

  let plan = null;
  // the full stop at the end of the team's line, on the screen: where the cocoon hangs from
  function titleEnd() {
    const w = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    let last = null, node;
    while ((node = w.nextNode())) if (node.data.trim()) last = node;
    if (!last) return null;
    const i = last.data.trimEnd().length - 1;
    range.setStart(last, i); range.setEnd(last, i + 1);
    const r = range.getBoundingClientRect();
    if (!r.width) return null;
    const fb = fontBox(last.parentElement);
    return { x: r.left + r.width / 2, y: r.top + (r.height - (fb.A + fb.D)) / 2 + fb.A + 1 };
  }
  // the plan: the path (page px), where each line's silk starts and ends on it, and the scroll at each of its places
  function makePlan() {
    if (!C) return null;
    const W = S.W, H = S.H, Y = scrollY, LINE = H * (narrow() ? 0.46 : 0.42);
    const wr = word.getBoundingClientRect();
    const P = C.pts.map(([x, y]) => [wr.left + x, wr.top + Y + y]);
    const word0 = P.length;
    const lines = LINES.map(lineOf).map((r, i) => (r ? { ...r, y: r.y + Y, i } : null)).filter(Boolean);
    const add = (pts) => pts.forEach((p) => { const q = P[P.length - 1]; fine(q, p).forEach((f) => P.push(f)); });
    const marks = [], legsAt = [];
    lines.forEach((ln, k) => {
      const s0 = [ln.x0, ln.y];
      const iL = P.length - 1;
      add(legs(P[P.length - 1], s0, H, W, k).slice(1));
      legsAt.push([iL, P.length - 1]);
      marks.push({ ln, i0: P.length - 1 });
      add(under(ln, k));
      marks[marks.length - 1].i1 = P.length - 1;
    });
    // arc lengths
    const A = [0];
    for (let i = 1; i < P.length; i++) A.push(A[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const aWord = A[word0 - 1];
    // the scroll at each place: the word's end at the reading line; each line walked from low on the screen to above the
    // middle (never sooner than the last, so it never has to run)
    const keys = [{ s: P[word0 - 1][1] - LINE, a: aWord }];
    marks.forEach((m) => {
      const prev = keys[keys.length - 1].s;
      let sS = m.ln.y - H * 0.7, sE = m.ln.y - H * 0.36;
      sS = Math.max(sS, prev + H * 0.12);
      sE = Math.max(sE, sS + H * 0.14);
      keys.push({ s: sS, a: A[m.i0] }, { s: sE, a: A[m.i1] });
      m.aS = A[m.i0]; m.aE = A[m.i1]; m.len = m.aE - m.aS;
    });
    // (24 Nov, the user: the change into the cocoon "is like very bad right now… skip to the cocoon directly") after its
    // last line it walks on out past the screen's right edge, and is not seen again as a caterpillar
    const iX = P.length - 1;
    const last = P[iX];
    add(wander(chaikin([last, [mix(last[0], W * 1.2, 0.5), last[1] - H * 0.12], [W * 1.22, last[1] - H * 0.3]]), 77, narrow() ? 14 : 26).slice(1));
    for (let i = iX + 1; i < P.length; i++) A.push(A[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const sEnd = keys[keys.length - 1].s;
    keys.push({ s: sEnd + H * 0.45, a: A[A.length - 1] });
    const sGone = sEnd + H * 0.45;
    // where it is found again: a cocoon already made, hanging by its silk from the full stop of the team's line
    // ("Everyone here has changed form at least once."), opening as that line comes up the screen
    const TE = titleEnd();
    const aY = TE ? TE.y + Y : title.getBoundingClientRect().bottom + Y;
    const sT0 = aY - H * 0.85, sT1 = aY - H * 0.3;
    const kS = [[aY - H * 1.15, 0.55], [sT0, 0.62], [sT1, 1]];
    const silk = marks.reduce((a, m) => a + m.len, 0);
    // (and the user: "it should leave threads at unwanted places too for naturalism") on its way between the lines it lets
    // out silk now and then where it means nothing: a few short threads on its track, each pulling a little off it at its
    // end, as a loose thread does; these are never reeled in
    const strays = [];
    legsAt.forEach(([i0, i1], j) => {
      const a0 = A[i0], a1 = A[i1], len = a1 - a0, n = 1 + Math.floor(len / 420);
      for (let i = 0; i < n; i++) {
        const f = (i + 0.15 + 0.7 * hashn(j * 11 + i * 3)) / n, s0 = a0 + len * f;
        strays.push({ a0: s0, a1: Math.min(a1 - 30, s0 + 45 + 150 * hashn(j * 7 + i * 5 + 1)), drift: (hashn(j * 13 + i) - 0.5) * 30 });
      }
    });
    return { P, A, word0, aWord, marks, keys, sEnd, sGone, kS, sT0, sT1, silk, strays, Y, H, W };
  }

  // a point on a path of screen points (with its arc lengths) at arc length s, and the way out of it (its normal, up)
  function at(Pp, A, s) {
    s = clamp(s, 0, A[A.length - 1]);
    let lo = 0, hi = A.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (A[m] <= s) lo = m; else hi = m; }
    const f = (s - A[lo]) / Math.max(1e-6, A[hi] - A[lo]);
    const a = Pp[lo], b = Pp[hi];
    const j = Math.max(0, lo - 3), k = Math.min(Pp.length - 1, hi + 3);
    const tx = Pp[k][0] - Pp[j][0], ty = Pp[k][1] - Pp[j][1], l = Math.hypot(tx, ty) || 1;
    return { x: mix(a[0], b[0], f), y: mix(a[1], b[1], f), nx: ty / l, ny: -tx / l };
  }
  const interp = (pairs, s) => {
    if (s <= pairs[0][0]) return pairs[0][1];
    for (let i = 1; i < pairs.length; i++) if (s <= pairs[i][0]) return mix(pairs[i - 1][1], pairs[i][1], (s - pairs[i - 1][0]) / Math.max(1e-6, pairs[i][0] - pairs[i - 1][0]));
    return pairs[pairs.length - 1][1];
  };

  // ---- the silk it laid: along its own track (screen points Pp, arc lengths A) from a0 to a1, two close threads, the
  // second fainter; drift pulls the end of a loose thread off the track
  const idxAt = (A, s) => { let lo = 0, hi = A.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (A[m] <= s) lo = m; else hi = m; } return lo; };
  function silkPath(Pp, A, a0, a1, I, fs, { alpha = 1, w = null, drift = 0 } = {}) {
    if (a1 - a0 < 1) return;
    const lw = w ?? (narrow() ? 1.1 : clamp(fs * 0.018, 1.1, 1.7));
    const pts = [at(Pp, A, a0)];
    for (let i = idxAt(A, a0) + 1, e = idxAt(A, a1); i <= e; i++) pts.push({ x: Pp[i][0], y: Pp[i][1] });
    pts.push(at(Pp, A, a1));
    const n = pts.length - 1;
    [[0, 0.88, lw], [lw * 1.3, 0.38, lw * 0.55]].forEach(([off, al, l]) => {
      g.beginPath();
      pts.forEach((p, j) => {
        const q = pts[Math.max(0, j - 1)], r = pts[Math.min(n, j + 1)], tx = r.x - q.x, ty = r.y - q.y, ll = Math.hypot(tx, ty) || 1;
        const t = j / Math.max(1, n), d = off + drift * t * t;
        const x = p.x - (ty / ll) * d, y = p.y + (tx / ll) * d;
        if (j) g.lineTo(x, y); else g.moveTo(x, y);
      });
      g.strokeStyle = rgba(I.ink, al * alpha); g.lineWidth = l; g.lineCap = 'round';
      g.stroke();
    });
  }

  // (the butterfly's places once it is out: under its case, away off the screen, the foot's M; in frame(). Till 24 Nov it
  // also rested on each person's name in the team; the user: it need not be on the screen all the time)

  function frame(t, dt, vel) {
    const W = S.W, H = S.H, Y = scrollY;
    if (!C) { layout(); if (!C) return false; }
    const fr = firm.getBoundingClientRect();
    if (fr.top > H + 40) return false;
    plan = makePlan();
    if (!plan) return false;
    const pl = plan, rw = Rw();
    let more = false;
    // the page path on the screen
    const Pp = pl.P.map(([x, y]) => [x, y - Y]);
    const A = pl.A.slice();
    const L = cocLen();

    // ---- the egg's empty shell stays on the M
    const wr = word.getBoundingClientRect();
    const eggP = at(Pp, A, Math.min(pl.aWord, rw * 3));
    if (eggP.y > -40 && eggP.y < H + 40 && (st.u > 0.002 || word.classList.contains('is-shown') || reduced)) drawEgg(g, eggP.x, eggP.y + 1, rw * 2.3, inksAt(eggP.y), st.u > 0.002 ? 1 : 0);

    // ---- where its head is: on the word by its own pace (never behind the scroll), then where the scroll puts it
    const s = Y;
    let a;
    const LINE = H * (narrow() ? 0.46 : 0.42);
    const end = Pp[pl.word0 - 1];
    if (s < pl.keys[0].s) {
      if (!reduced && !word.classList.contains('is-shown') && st.u < 0.01) return true;
      const onScreen = wr.bottom > 0 && wr.top < H;
      const uScroll = clamp(1 - (end[1] - LINE) / (H * 0.5), 0, 1);
      const near = st.head && Math.hypot(ptr.x - st.head.x, ptr.y - st.head.y) < 90;
      if (onScreen && !reduced && st.u < 1 && !near) { st.u = Math.min(1, st.u + (dt * 24) / pl.aWord); more = true; }
      st.u = Math.max(st.u, uScroll);
      if (near && st.u < 1) more = true;
      a = 4 * rw + st.u * (pl.aWord - 4 * rw);
    } else {
      st.u = 1;
      a = interp(pl.keys.map((k) => [k.s, k.a]), s);
    }
    const aLast = pl.keys[pl.keys.length - 2].a;
    const Rnow = a <= pl.aWord ? rw * (0.45 + 0.55 * ease(st.u)) : mix(rw, Rend(), clamp((a - pl.aWord) / Math.max(1, aLast - pl.aWord), 0, 1));

    // ---- the loose threads it left on its way (fainter, finer)
    pl.strays.forEach((t) => {
      if (a <= t.a0) return;
      const p = at(Pp, A, t.a0);
      if (p.y < -260 || p.y > H + 260) return;
      silkPath(Pp, A, t.a0, Math.min(a, t.a1), inksAt(p.y), 40, { alpha: 0.5, w: narrow() ? 0.6 : 0.75, drift: t.drift });
    });
    // ---- the silk it laid under each line (it stays there)
    pl.marks.forEach((m) => {
      const laid = clamp(a - m.aS, 0, m.len), yy = m.ln.y - Y;
      if (laid > 0 && yy > -40 && yy < H + 40) silkPath(Pp, A, m.aS, m.aS + laid, inksAt(yy), m.ln.fs);
    });

    // ---- walking: the body laid along the path behind its head (off the screen, it is simply not drawn)
    if (s < pl.sGone) {
      const phase = a * 1.6 / Math.max(3, Rnow);
      const top = smooth(0, 90, a - pl.aWord);
      const onWord = top < 1 && st.u < 1;
      const out = [];
      let ss = a;
      for (let j = 0; j <= N; j++) {
        const b = reduced ? 0 : bump(phase - j * 0.55);
        const p = at(Pp, A, Math.max(0, ss));
        const lift = Rnow * (1 - top) * (1 + 0.9 * b * (onWord ? 1 : 0));
        out.push([p.x + p.nx * lift, p.y + p.ny * lift]);
        ss -= Rnow * 1.35 * (1 - 0.28 * b);
      }
      out.reverse();
      st.head = { x: out[N][0], y: out[N][1] };
      const seen = out.some(([x, y]) => x > -40 && x < W + 40 && y > -40 && y < H + 40);
      const near = seen && Math.hypot(ptr.x - st.head.x, ptr.y - st.head.y) < 110;
      if (seen) drawCaterpillar(g, out, Rnow, inksAt(out[N >> 1][1]), { t: reduced ? 0 : t, lift: near ? 1 : 0, top });
      return more || near;
    }

    // ---- the cocoon, found hanging from the team's line, and the change played by the scroll
    const TE = titleEnd();
    if (!TE) return more;
    const A0 = { x: TE.x, y: TE.y };
    const k = interp(pl.kS, s);
    if (!reduced) {
      const target = clamp(-vel * 0.00016, -0.28, 0.28);
      st.swayV += ((target - st.sway) * 22 - st.swayV * 3.2) * dt;
      st.sway += st.swayV * dt;
      st.rotV += (-st.rot * 60 - st.rotV * 4) * dt;
      st.rot += st.rotV * dt;
      if (Math.abs(st.swayV) + Math.abs(st.rotV) > 0.004 || Math.abs(st.sway - target) > 0.003) more = true;
    }
    const I = inksAt(A0.y + L * 0.5);
    // (it twitches when touched, as a pupa does, and now and then by itself before it opens)
    const touch = Math.hypot(ptr.x - A0.x, ptr.y - (A0.y + L * 0.55)) < L * 0.45;
    if (touch && !st.touched && !reduced) { st.rotV += 3; st.touched = true; more = true; }
    if (!touch) st.touched = false;
    if (k < 0.62 && !reduced && t > st.nextTwitch) { st.rotV += (Math.random() - 0.5) * 2.4; st.nextTwitch = t + 4 + Math.random() * 4; }
    const caseSeen = A0.y > -L * 2.2 && A0.y < H + 40;
    if (k < 0.62 && caseSeen) more = true;

    // ---- the butterfly once it is out: under its case a moment, then away off the screen; it comes back to land on the
    // foot's M (24 Nov, the user: "the butterfly can go out of the viewport as well")
    const F = footPerch(0);
    const footIn = F && F.y > H * 0.05 && F.y < H * 0.92;
    let want = s < pl.sT1 + H * 0.12 ? 0 : footIn ? 2 : 1;
    if (s < pl.sT0) { st.at = 0; st.fly = null; }
    const posOf = (i) => {
      if (i === 0) return hangPoint(A0.x, A0.y, L);
      if (i === 1) return { x: W + 200, y: -180, span: L * 1.15 };
      return { x: F ? F.x : W / 2, y: (F ? F.y : H) - perchSpan(F) * 0.2, span: perchSpan(F) };
    };
    if (!st.fly && st.at !== want) st.fly = { from: { ...posOf(st.at) }, to: want, t0: t };
    if (st.fly && st.fly.to !== want) st.fly = { from: { ...st.lastP }, to: want, t0: t };
    const out = st.at !== 0 || st.fly;
    // the change, played by the scroll (the case and, while it is in it, the butterfly)
    if (!out) {
      if (caseSeen) changeAt(g, A0.x, A0.y, L, I, k, { t, sway: st.sway, rot: st.rot, open: k >= 1 && !reduced ? 0.18 * Math.sin(t * 1.1) - 0.05 : 0 });
      return more || (k >= 1 && caseSeen);
    }
    // the empty case stays where it hung
    if (caseSeen) changeAt(g, A0.x, A0.y, L, I, 1, { t, sway: st.sway, rot: st.rot, gone: true });
    if (st.fly) {
      const Fl = st.fly, to = posOf(Fl.to);
      const d = Math.hypot(to.x - Fl.from.x, to.y - Fl.from.y), dur = reduced ? 0 : 0.9 + 1.1 * clamp(d / W, 0, 1);
      const q = dur ? clamp((t - Fl.t0) / dur, 0, 1) : 1, e = ease(q);
      const bow = { x: (to.y > Fl.from.y ? -1 : 1) * W * 0.06, y: -H * 0.08 };
      const p = { x: mix(Fl.from.x, to.x, e) + Math.sin(q * Math.PI) * bow.x, y: mix(Fl.from.y, to.y, e) + Math.sin(q * Math.PI) * bow.y, span: mix(Fl.from.span, to.span, e) };
      const vx = p.x - (st.lastP?.x ?? p.x), vy = p.y - (st.lastP?.y ?? p.y);
      if (Math.hypot(vx, vy) > 0.3) st.heading = mix(st.heading, Math.atan2(vx, -vy), 0.2);
      st.lastP = p;
      if (q >= 1) { st.at = Fl.to; st.fly = null; st.landedAt = t; }
      const glide = Math.sin(t * 2.1) > 0.82;
      if (p.x > -p.span && p.x < W + p.span && p.y > -p.span && p.y < H + p.span) drawButterfly(g, p.x, p.y + Math.sin(t * TAU * 6.5) * 1.2, p.span, inksAt(p.y), { open: glide ? 0.92 : flap(t, 6.5), t, angle: clamp(st.heading, -1.2, 1.2) * 0.85 * Math.sin(q * Math.PI), shadow: { dx: 10, dy: 20, blur: 12, alpha: 0.12 } });
      return true;
    }
    const p = posOf(st.at);
    st.lastP = { ...p };
    if (st.at === 1) return more;
    // (on the foot's M: it opens and shuts its wings a while after it lands, and again when you come close)
    if (Math.hypot(ptr.x - p.x, ptr.y - p.y) < 120) st.landedAt = t;
    const awake = clamp(1 - (t - st.landedAt - 3) / 1.5, 0, 1);
    perched(g, { x: F.x, y: F.y }, perchSpan(F), inksAt(F.y), t, awake);
    return more || awake > 0;
  }
  const loop = run(S, { frame, layout });
  const api = { st, get C() { return C; }, get plan() { return plan; }, layout, kick: loop.kick, S };
  if (local) window.__life = api;
  return api;
}

// ---------------------------------------------------------------- Services: the wing made inside the chrysalis

export function lifeServices() {
  const chapters = $$('.ikv-ch');
  if (chapters.length < 4) return null;
  document.documentElement.dataset.life = 'services';
  readGrounds();
  const S = stage(), g = S.g;
  // where each chapter starts in the page's own flow (they are a pile, held in place as the next comes over them)
  let tops = [], hts = [];
  // (a mark of no size before the first chapter, which never sticks, says where the pile begins)
  const mark = document.createElement('i');
  mark.setAttribute('aria-hidden', 'true');
  mark.style.cssText = 'display:block;height:0;margin:0;padding:0;';
  chapters[0].before(mark);
  const layout = () => {
    let y = mark.getBoundingClientRect().top + scrollY;
    tops = []; hts = [];
    chapters.forEach((c) => { tops.push(y); hts.push(c.offsetHeight); y += c.offsetHeight; });
  };
  layout();
  const st = { landedAt: 0 };
  function frame(t, dt) {
    const W = S.W, H = S.H;
    const pr = tops.map((top, i) => clamp((scrollY + H * 0.62 - top) / (hts[i] * 0.85), 0, 1));
    if (pr[0] <= 0) return false;
    // its place: in the margin under the dial on a laptop; at the right edge over the dial's row on a phone
    const dial = $('.ikv-dial')?.getBoundingClientRect();
    let span, x, y;
    if (narrow()) {
      span = clamp(W * 0.3, 96, 140);
      const bottom = dial && dial.top > H * 0.5 ? dial.top - 14 : H - 70;
      x = W - 4; y = bottom - span * 0.32;
    } else {
      const top = dial && dial.height ? dial.bottom + 26 : H * 0.4;
      span = clamp(Math.min((W - 1290) * 1.7, (H - top - 24) / 0.72), 150, 250);
      x = W - 10; y = top + span * 0.4;
    }
    const I = inksAt(y);
    const made = { veins: pr[0], scales: pr[1], pattern: pr[2], colour: pr[3] };
    // ---- at the foot: the made wing becomes the whole butterfly and flies down to the wordmark
    const P = footPerch();
    const endY = tops[3] + hts[3];
    const passed = scrollY + H * 0.62 - endY;
    if (P && passed > 0) {
      const ps = perchSpan(P);
      const room = Math.max(1, passed + Math.min(P.y - H * 0.62, document.documentElement.scrollHeight - H - scrollY));
      const fq = clamp(passed / room, 0, 1);
      const a = { x: x - span * 0.12, y: y - span * 0.02 };
      const b = { x: P.x, y: P.y - ps * 0.2 };
      const I2 = inksAt(fq < 1 ? mix(a.y, b.y, ease(fq)) : b.y);
      if (fq < 1) {
        if (fq < 0.12) { g.globalAlpha = 1 - fq / 0.12; drawWingPlate(g, x, y, span, I, made); g.globalAlpha = 1; }
        const p = flightAt(a, b, fq, { x: -W * 0.18, y: -H * 0.14 }, t);
        g.globalAlpha = smooth(0, 0.12, fq);
        drawButterfly(g, p.x, p.y, mix(span * 0.62, ps, ease(fq)), I2, { open: flap(t), t, colour: 1, angle: Math.sin(t * 1.7) * 0.15 });
        g.globalAlpha = 1;
        st.landedAt = 0;
        return true;
      }
      if (!st.landedAt) st.landedAt = t;
      if (Math.hypot(ptr.x - b.x, ptr.y - b.y) < 120) st.landedAt = t;
      const awake = clamp(1 - (t - st.landedAt - 3) / 1.5, 0, 1);
      perched(g, P, ps, I2, t, awake, 1);
      return awake > 0;
    }
    drawWingPlate(g, x, y, span, I, made);
    return false;
  }
  const loop = run(S, { frame, layout });
  if (local) window.__life = { layout, kick: loop.kick, S, get tops() { return tops; } };
  return true;
}

// ---------------------------------------------------------------- Sectors: the grown butterfly at work

export function lifeSectors() {
  const rows = $$('.iks-row');
  if (!rows.length) return null;
  document.documentElement.dataset.life = 'sectors';
  readGrounds();
  const S = stage(), g = S.g;
  const title = $('.iks-title');
  let hovered = null;
  rows.forEach((r) => {
    r.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { hovered = r; loop.kick(); } });
    r.addEventListener('pointerleave', () => { if (hovered === r) { hovered = null; loop.kick(); } });
    r.addEventListener('focus', () => { hovered = r; loop.kick(); });
    r.addEventListener('blur', () => { if (hovered === r) { hovered = null; loop.kick(); } });
  });
  const range = document.createRange();
  // where it sits on a row: just after the sector's name, on the top of its letters
  const onRow = (row, span) => {
    const nm = $('.iks-row-name', row) || row;
    const tn = [...nm.childNodes].find((n) => n.nodeType === 3 && n.data.trim()) || nm.firstChild;
    let rr = nm.getBoundingClientRect();
    if (tn) { range.selectNodeContents(tn); const q = range.getBoundingClientRect(); if (q.width) rr = q; }
    return { x: rr.right + span * 0.42, y: rr.top + rr.height * 0.15 };
  };
  const onTitle = (span) => {
    const rs = [...(title?.getClientRects() || [])];
    const r = rs[rs.length - 1];
    if (!r) return null;
    return { x: Math.min(r.right + span * 0.3, S.W - span * 0.6), y: r.top + r.height * 0.18 };
  };
  const st = { at: null, pos: null, from: null, k: 1, dur: 0.8, landedAt: 0, target: null };
  function frame(t, dt) {
    const W = S.W, H = S.H, span = narrow() ? 40 : 52;
    const LINE = H * 0.42;
    // the flower it goes to: the one pointed at; or the sector being read; at the top, the title; at the end, the wordmark
    let target = hovered, where = null;
    if (!target) target = rows.find((r) => { const q = r.getBoundingClientRect(); return q.top <= LINE && q.bottom > LINE; }) || null;
    const P = footPerch(), ps = perchSpan(P);
    if (!target && P && P.y < H * 0.86) target = 'foot';
    if (!target && title) { const q = title.getBoundingClientRect(); if (q.bottom > 0 && q.top < H) target = 'title'; }
    if (!target) target = st.target || 'title';
    if (target === 'foot') where = { x: P.x, y: P.y - ps * 0.2 };
    else if (target === 'title') where = onTitle(span);
    else where = onRow(target, span);
    if (!where) return false;
    const size = target === 'foot' ? ps : span;
    if (target !== st.target) {
      // a new flower: it flies there from where it is (the first time, in from the top right)
      st.from = st.pos || { x: W + 60, y: -40 };
      st.k = 0;
      st.dur = reduced ? 0.01 : clamp(Math.hypot(where.x - st.from.x, where.y - st.from.y) / 900, 0.45, 1.2);
      st.target = target;
      st.landedAt = 0;
    }
    const I = inksAt(where.y);
    if (st.k < 1) {
      st.k = Math.min(1, st.k + dt / st.dur);
      const p = flightAt(st.from, where, st.k, { x: 0, y: -Math.min(120, Math.abs(where.y - st.from.y) * 0.3 + 40) }, t);
      st.pos = p;
      drawButterfly(g, p.x, p.y, mix(st.sizeWas || size, size, ease(st.k)), inksAt(p.y), { open: flap(t), t, angle: Math.sin(t * 1.9) * 0.18 });
      if (st.k >= 1) st.sizeWas = size;
      return true;
    }
    st.pos = where;
    if (!st.landedAt) st.landedAt = t;
    if (Math.hypot(ptr.x - where.x, ptr.y - where.y) < 110) st.landedAt = t;
    const awake = clamp(1 - (t - st.landedAt - 3) / 1.5, 0, 1);
    if (target === 'foot') perched(g, P, ps, I, t, awake);
    else drawButterfly(g, where.x, where.y, size, I, { open: reduced ? 0.7 : awake > 0 ? 0.62 + 0.36 * Math.sin(t * 1.6) * awake : 0.86, t });
    return awake > 0;
  }
  const loop = run(S, { frame });
  if (local) window.__life = { kick: loop.kick, S, st };
  return true;
}
