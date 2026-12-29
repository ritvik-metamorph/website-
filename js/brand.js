// The brand's gradient (23 Nov; every page, from boot() in js/site.js; css/main.css "the brand's gradient").
// The user, with three references (shapes blurred into a gradient; grainy blue-to-light cards; a glowing blue button):
// the site is mostly black and white; a gradient, made properly and used for a reason, should carry the brand through
// it, two or three of its colours seen across the site, coming in gradually, never suddenly; a gradient Talk to us
// button where Enter Light was, and a subtle gradient in the nav.
// What it is: the orbits (the site's own circles, the aura layers of a life) drawn as soft discs in the dawn's colours
// and let run together, so the shapes are gone and only their light is left, with a fine grain over it (sharp grain, as
// the heroes' rings have). The colours are the dawn the site tells everywhere, made richer: the night, the deep before
// it, the blue hour, first light, the paper.
// It is drawn once a page, small, as pictures the page's styles use (--brand-dawn, --brand-btn, --brand-tab,
// --brand-grain); html.has-brand turns their uses on. ?brand=off shows the site without it.

export const BRAND = { night: '#0a101c', deep: '#16245c', blue: '#2f51c8', glow: '#4f7cf0', light: '#b7c8f6', paper: '#f2f3ef' };
export const brandOff = () => /[?&]brand=off\b/.test(location.search);

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// a soft disc: an orbit with its edge let go, its colour full to about half its radius and gone at its edge (orb: the
// same for others who draw the brand's light, js/corner-globe.js)
export const orb = (...a) => disc(...a);
function disc(x, cx, cy, r, hex, a = 1, hold = 0.42) {
  const [R, G, B] = rgb(hex), g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  [[0, 1], [hold, 1], [hold + (1 - hold) * 0.45, 0.55], [1, 0]].forEach(([t, k]) => g.addColorStop(t, `rgba(${R}, ${G}, ${B}, ${a * k})`));
  x.fillStyle = g;
  x.fillRect(cx - r, cy - r, r * 2, r * 2);
}
function field(w, h, ground, discs) {
  const c = canvas(w, h), x = c.getContext('2d');
  // (no ground: only the light, to lay over glass or a ground of its own)
  if (ground) { x.fillStyle = ground; x.fillRect(0, 0, w, h); }
  discs.forEach(([cx, cy, r, hex, a, hold]) => disc(x, cx * w, cy * h, r * w, hex, a, hold));
  return c;
}
// a wing: a soft disc drawn long and turned
function wing(x, cx, cy, rx, ry, turn, hex, a) {
  x.save();
  x.translate(cx, cy);
  x.rotate(turn);
  x.scale(rx / ry, 1);
  disc(x, 0, 0, ry, hex, a, 0.34);
  x.restore();
}
// the dawn as a picture w × h, at the shape it will be shown: the night above, the orbits rising out of its foot in the
// deep, the blue hour and first light, the paper just breaking at the bottom. Their sizes go by the picture's height,
// so on a wide screen the orbits stand apart as shapes and on a narrow one they run together.
// flip: the paper above and the night below; side: mirrored left to right; moth: the way in's butterfly let into the
// light, its edges gone like the orbits', for the few who look (one a page, js/dawn.js); clear: only the light, no
// night under it, to lay over a ground that already has its own (js/dawn.js); calm: no orbits' light, only the butterfly
// (js/dawn.js SETS); into: a canvas to draw it on
export function dawnField(w, h, { flip = false, side = false, moth = false, clear = false, calm = false, into = null } = {}) {
  const P = BRAND, c = into || canvas(w, h);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const x = c.getContext('2d');
  const X = (v) => (side ? 1 - v : v) * w, Y = (v) => (flip ? 1 - v : v) * h, R = (v) => v * 1.8 * h;
  x.clearRect(0, 0, w, h);
  if (!clear) { x.fillStyle = P.night; x.fillRect(0, 0, w, h); }
  if (!calm) [
    [0.16, 1.08, 0.66, P.deep, 0.95],
    [0.58, 1.02, 0.5, P.blue, 0.9],
    [0.86, 1.14, 0.4, P.light, 0.85],
    [0.42, 1.28, 0.36, P.paper, 0.9],
    [0.08, 0.06, 0.26, P.deep, 0.35],
  ].forEach(([cx, cy, r, hex, a, hold]) => disc(x, X(cx), Y(cy), R(r), hex, a, hold));
  if (moth) {
    // (upright whichever way the light runs; over the blue hour, a little lighter than it)
    // (calm: on the plain gradient it sits at its middle, in a lighter light, to be as faint there as it is here)
    const bx = X(0.5), by = calm ? 0.56 * h : Y(0.64), s = 0.3 * h, k = side ? -1 : 1, L = calm ? '#f6f9ff' : P.light;
    [-1, 1].forEach((d) => {
      wing(x, bx + d * 0.52 * s, by - 0.26 * s, 0.6 * s, 0.4 * s, d * -0.55, L, 0.2);
      wing(x, bx + d * 0.36 * s, by + 0.34 * s, 0.4 * s, 0.28 * s, d * 0.7, L, 0.17);
    });
    wing(x, bx, by, 0.09 * s, 0.4 * s, k * 0.02, '#e6ecfb', 0.12);
  }
  return c;
}
export const pictureOf = (c, q = 0.9) => `url("${c.toDataURL('image/jpeg', q)}")`;
// the grain: a tile of fine noise laid over every gradient (it also keeps the long gradients from banding)
function grain(n = 140) {
  const c = canvas(n, n), x = c.getContext('2d'), img = x.createImageData(n, n);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() < 0.5 ? 0 : 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = Math.round(Math.random() * 26);
  }
  x.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

// (23 Nov, later; the user: the CTAs "styled like talk to us pill so cta is consistently styled everywhere") every way to
// act on a page (talk to us about…, share your pitch deck, book a consult, start a conversation, raise capital, have a
// word with us) is the pill the Talk to us button is: they get .pill (css/main.css), an arrow where they have none, and
// the dawn's light drawn after the pointer. It runs on every page with or without the brand (without it, plain dark pills)
export const PILLS = 'a[data-soon]:is(.ik-raise, .ho-raise, .iv-talk, .btn), .ikv-ch-act a[data-soon]';
const ARROW = '<svg viewBox="0 0 22 12" aria-hidden="true"><path d="M0 6h20M15 1l5 5-5 5"/></svg>';
export function setupPills(scope = document) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  scope.querySelectorAll(PILLS).forEach((a) => {
    if (a.classList.contains('pill')) return;
    a.classList.add('pill');
    if (!a.querySelector('svg')) a.insertAdjacentHTML('beforeend', ARROW);
    if (!brandOff()) pull(a, { size: 0.7, rest: () => 0.84, reduced });
  });
}

export function setupBrand() {
  setupPills();
  if (brandOff()) return null;
  const root = document.documentElement, P = BRAND;
  // the dawn (wherever night gives way to paper js/dawn.js draws its own, at that change's shape)
  const dawn = dawnField(720, 400);
  // under the foot of a page on the night: only the deep and the blue hour rising out of the bottom edge, no first
  // light, so the wordmark's light letters keep their night
  const foot = field(720, 300, P.night, [
    [0.18, 1.18, 0.5, P.deep, 0.95],
    [0.62, 1.26, 0.42, P.blue, 0.5],
    [0.92, 1.12, 0.28, P.deep, 0.8],
  ]);
  // the button: the blue hour lit from within, first light glowing down into it from above and the deep gathering
  // under it (the reference's lit glass, made of the same orbits)
  const btn = field(360, 120, '#3354d2', [
    [0.5, -0.32, 0.52, '#a9c0ff', 0.95, 0.12],
    [0.12, 1.15, 0.34, P.deep, 0.75],
    [0.86, 1.1, 0.3, P.glow, 0.85],
    [0.5, 1.3, 0.22, '#d6e1ff', 0.55],
  ]);
  // the glass: Talk to us is dark glass with the light gathered low at its arrow end, the blue hour and a little first
  // light, as a pane catches the dawn behind it; only light, no ground (css lays it in the glass and raises it on hover)
  const glass = field(360, 120, null, [
    [0.86, 1.18, 0.4, P.blue, 0.95],
    [0.97, 1.3, 0.2, P.light, 0.7],
    [0.5, 1.35, 0.36, P.deep, 0.8],
    [0.1, 1.25, 0.26, P.deep, 0.55],
  ]);
  // the light in the nav's tab: a bloom of the orbits that rests under Talk to us and follows the pointer to Menu or the
  // name (css moves it); only light, laid over the glass with screen
  const bloom = field(400, 110, null, [
    [0.5, 0.82, 0.3, P.deep, 1, 0.3],
    [0.54, 1.0, 0.22, P.blue, 0.95],
    [0.6, 1.12, 0.1, P.light, 0.55],
  ]);
  // the tab: the night, the blue hour gathering at its right end, under Talk to us
  const tab = field(620, 56, P.night, [
    [0.94, 0.5, 0.22, P.deep, 1],
    [0.99, 0.9, 0.12, P.blue, 0.9],
    [0.86, -0.1, 0.09, P.light, 0.35],
  ]);
  const set = (k, c, q = 0.9) => root.style.setProperty(k, pictureOf(c, q));
  set('--brand-dawn', dawn);
  set('--brand-btn', btn, 0.92);
  set('--brand-tab', tab);
  set('--brand-foot', foot);
  root.style.setProperty('--brand-glass', `url("${glass.toDataURL('image/png')}")`);
  root.style.setProperty('--brand-bloom', `url("${bloom.toDataURL('image/png')}")`);
  root.style.setProperty('--brand-grain', `url("${grain()}")`);
  root.classList.add('has-brand');
  return { dawn, btn, tab, foot, glass, bloom };
}

// the magnetic pull (23 Nov, later; the user: in the nav and the way to talk, "the gradient gets pulled towards the
// cursor"): a light inside a control drawn after the pointer as it moves over it, easing in behind it, and going back to
// where it rests when the pointer leaves. The control gets --bx (the light's background-position across it) and .is-lit
// while the pointer or focus is on it, or while lit() says so at rest. size: the light's width as a share of the control's;
// rest(): where it rests, 0 to 1 across it. Mouse and pen only: a finger has no hover, so on a phone it stays at rest.
export function pull(el, { size, rest, lit = () => false, reduced = false }) {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let cur = rest(), aim = cur, raf = 0, last = 0, inside = false, focused = false;
  const set = () => el.style.setProperty('--bx', `${(((cur - size / 2) / (1 - size)) * 100).toFixed(2)}%`);
  const tick = (now) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    cur += (aim - cur) * (reduced ? 1 : 1 - Math.exp(-dt * 7.5));
    if (Math.abs(aim - cur) < 0.0006) { cur = aim; last = 0; set(); return; }
    set();
    raf = requestAnimationFrame(tick);
  };
  const to = (f) => { aim = clamp(f, 0, 1); if (!raf) raf = requestAnimationFrame(tick); };
  const across = (x) => { const r = el.getBoundingClientRect(); return r.width ? (x - r.left) / r.width : 0.5; };
  const settle = () => { el.classList.toggle('is-lit', inside || focused || lit()); if (!inside && !focused) to(rest()); };
  el.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; inside = true; el.classList.add('is-lit'); to(across(e.clientX)); });
  el.addEventListener('pointerleave', () => { inside = false; settle(); });
  // (from the keyboard: the light goes to what has the focus)
  el.addEventListener('focusin', (e) => { if (!e.target.matches?.(':focus-visible')) return; focused = true; const r = e.target.getBoundingClientRect(); to(across(r.left + r.width / 2)); settle(); });
  el.addEventListener('focusout', () => { focused = false; settle(); });
  set();
  settle();
  return { settle };
}
