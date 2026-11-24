// The Creative Corner's world of artists (23 Nov; a variant for the client, creative.html?corner=world; js/corner.js,
// css/main.css "the world"). The user: from the map, a map "like a world map, obviously not the exact world map", where
// the continents or islands are not countries but niches (graphic design, video editing…); drag round it; click an
// island, say photography, and you go into a detailed gallery of it to drag and explore; and since someone may want to
// see everything at once, another way for that. In the museum the door says "Enter the world of artists".
// - The world: the nine domains as nine islands on the night, drawn as an engraver draws a chart: a silver coast, the
//   land hatched, two contours inland, and the water lined along every coast, line after line further out and fainter,
//   as old charts line their seas (waterlining); a faint graticule over the sea. Each island as large as its body of
//   work, its name set on it with its count; the geography is fixed, not shuffled (it is a place, not a ranking), and
//   takes the screen's shape: wide on a laptop, tall on a phone. Drag to look round.
// - Point at an island and it lifts: the land lightens, its water lines open out a little, and three of its pieces rise
//   over it, a glimpse of what is there (three of the day's, so nobody is always shown).
// - Click (or tap) an island: you fly down into it and land in its own gallery, every piece of that domain on one
//   floating field to drag round (js/corner-float.js, only that domain); "The world" at the foot, or Escape, flies you
//   back out. "Every piece", at the foot of the world, lands in the whole floating gallery with its filter.
// Drawn as one SVG: fine lines that stay fine at any size, nothing redrawn but a transform as it moves.

import { createFloat } from './corner-float.js';

const NS = 'http://www.w3.org/2000/svg';
const TAU = Math.PI * 2;
const GOLD = Math.PI * (3 - Math.sqrt(5));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const isNarrow = (W, H) => W <= H || (W < 900 && H > 520);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const sv = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; };
const DAY = Math.floor(Date.now() / 864e5);
const IW = '/corner/insomniac/';

// the chart in its own measure
const R0 = 118; // an island of average size, its middle radius
const N = 240; // points round a coast
const WATER = [7, 15, 25, 38, 54]; // the water lines, how far out from the coast

// an island: a radius for every angle (the long swells that make its bays and capes, and the fine wear of a real shore,
// finer and finer), then drawn out longer one way, as no island is round, and turned; the same island every day. Its
// water lines are its coast carried outward, each smoother than the last, as the sea's lines are on a chart
export function islandOf(id, R, small = false) {
  const r = rng(hash(id));
  const wave = [3, 4, 5, 6].map((k) => ({ k, a: (r() - 0.5) * (0.34 / Math.pow(k, 0.55)), p: r() * TAU }));
  const sum = wave.reduce((s, w) => s + Math.abs(w.a), 0);
  if (sum > 0.3) wave.forEach((w) => { w.a *= 0.3 / sum; });
  const fine = [9, 13, 18, 25, 34, 47, 63].map((k) => ({ k, a: (0.034 / Math.pow(k / 9, 0.85)) * (0.55 + r() * 0.9), p: r() * TAU }));
  const e = small ? 1.1 : 1.12 + r() * 0.5, spin = r() * TAU, cs = Math.cos(spin), sn = Math.sin(spin);
  // its shape at a smoothness (sw, how much of the swells is kept; sm, of the fine wear) and a size (k)
  const shape = (sw, sm, k = 1) => Array.from({ length: N }, (_, i) => {
    const th = (i / N) * TAU;
    const rho = R * k * (1 + sw * wave.reduce((s, w) => s + w.a * Math.sin(w.k * th + w.p), 0) + sm * fine.reduce((s, w) => s + w.a * Math.sin(w.k * th + w.p), 0));
    const x = rho * Math.cos(th) * e, y = (rho * Math.sin(th)) / e;
    return [x * cs - y * sn, x * sn + y * cs];
  });
  // (carried outward along the coast's own normal: the points go round one way, so the outside is always the same side)
  const offset = (pts, d) => pts.map((p, i) => {
    const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
    let nx = b[1] - a[1], ny = a[0] - b[0];
    const l = Math.hypot(nx, ny) || 1;
    nx /= l; ny /= l;
    return [p[0] + nx * d, p[1] + ny * d];
  });
  const coast = shape(1, 1);
  const rings = WATER.map((d, j) => offset(shape(1 - 0.13 * j, Math.pow(0.42, j + 1)), d));
  const contours = [0.68, 0.4].map((k) => shape(0.8, 0.3, k));
  const out = rings[rings.length - 1].map((p) => Math.hypot(p[0], p[1]));
  const reach = Math.max(...out), mean = out.reduce((s, v) => s + v, 0) / N;
  // (a small islet off one coast, for some)
  let islet = null;
  if (!small && r() < 0.55) {
    const i = Math.floor(r() * N), p = coast[i], l = Math.hypot(p[0], p[1]) || 1, rs = R * (0.08 + r() * 0.06), far = l + WATER[2] + rs * 1.2;
    islet = { x: (p[0] / l) * far, y: (p[1] / l) * far, ...islandOf(`${id}·islet`, rs, true) };
  }
  return { coast, rings, contours, reach, col: (reach + mean) / 2, islet };
}
const pathOf = (pts, cx, cy) => `${pts.map((p, i) => `${i ? 'L' : 'M'}${(cx + p[0]).toFixed(1)} ${(cy + p[1]).toFixed(1)}`).join('')}Z`;

// where the islands lie: seeded as a flower head seeds, stretched to the screen's shape, drawn together and pushed apart
// until their outer water lines just keep clear; k, the free part of the screen's width over its height
export function chartOf(isles, k) {
  const c = R0 * 1.7, sk = Math.sqrt(clamp(k, 0.45, 2.6));
  isles.forEach((q, i) => {
    const r = c * Math.sqrt(i + 0.6), th = i * GOLD + 0.9;
    q.x = r * Math.cos(th) * sk;
    q.y = r * Math.sin(th) / sk;
  });
  for (let it = 0; it < 520; it++) {
    let moved = 0;
    for (let i = 0; i < isles.length; i++) {
      for (let j = i + 1; j < isles.length; j++) {
        const a = isles[i], b = isles[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, need = a.col + b.col + 6;
        if (d >= need) continue;
        const push = (need - d) / 2;
        a.x -= (dx / d) * push; a.y -= (dy / d) * push;
        b.x += (dx / d) * push; b.y += (dy / d) * push;
        moved++;
      }
    }
    // (drawn together, more across the short side, so the chart keeps the screen's shape)
    if (it < 460) isles.forEach((q) => { q.x *= 1 - 0.014 / sk; q.y *= 1 - 0.014 * sk; });
    else if (!moved) break;
  }
  const mx = isles.reduce((s, q) => s + q.x, 0) / isles.length, my = isles.reduce((s, q) => s + q.y, 0) / isles.length;
  isles.forEach((q) => { q.x -= mx; q.y -= my; });
}

export function createWorld(host, opts) {
  const { ARTS, ofDomain, art, reduced, total, refresh } = opts;
  const { gsap } = window;
  host.classList.add('is-on', 'is-map', 'is-world');

  // ---------------------------------------------------------------- the page's part of it

  const head = el('header', 'cw-head cm-head cwd-head');
  const title = el('h2', 'cw-title');
  title.id = 'cw-title';
  title.innerHTML = '<span class="cw-l1"><span>The world of <em>artists.</em></span></span>';
  const meta = el('p', 'cw-meta');
  meta.innerHTML = `<span>${total}</span><span>Drag to look round. Choose an island to go in.</span>`;
  head.append(title, meta);
  const arriveHead = () => head.classList.add('is-in');
  if ('IntersectionObserver' in window && !reduced) new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { arriveHead(); ob.disconnect(); } }, { threshold: 0.2 }).observe(host);
  else arriveHead();

  const stage = el('div', 'cwd-stage');
  const svg = sv('svg', { class: 'cwd-svg', 'aria-hidden': 'true' });
  const defs = sv('defs');
  // (the land's hatching, an engraver's diagonal)
  const pat = sv('pattern', { id: 'cwd-hatch', patternUnits: 'userSpaceOnUse', width: 5, height: 5, patternTransform: 'rotate(-38)' });
  pat.append(sv('line', { x1: 0, y1: 0, x2: 0, y2: 5, class: 'cwd-hl' }));
  defs.append(pat);
  const world = sv('g', { class: 'cwd-world' });
  const grid = sv('g', { class: 'cwd-grid' });
  world.append(grid);
  svg.append(defs, world);
  stage.append(svg);

  // along the foot: every piece at once, and the islands by name (each takes you in)
  const bar = el('div', 'cm-bar cwd-bar');
  const chipsEl = el('div', 'cw-chips');
  chipsEl.setAttribute('role', 'group');
  chipsEl.setAttribute('aria-label', 'Go to the island of');
  const allBtn = el('button', 'cw-chip cwd-all');
  allBtn.type = 'button';
  allBtn.append(el('span', 'cw-chip-t', 'Every piece'));
  chipsEl.append(allBtn);
  bar.append(chipsEl);
  const live = el('p', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  // the gallery you land in, over the world
  const inner = el('div', 'cwd-inner');
  inner.hidden = true;
  host.append(head, stage, bar, inner, live);

  // ---------------------------------------------------------------- the islands

  const every = ARTS.flatMap((a) => ofDomain(a));
  const doms = ARTS.filter((a) => every.some((pc) => pc.p.art === a.id)).sort((a, b) => a.name.localeCompare(b.name));
  const avgN = every.length / doms.length;
  // the geography: a fixed order, not A to Z (a place, not a list)
  const order = doms.slice().sort((a, b) => hash(`${a.id}·world`) - hash(`${b.id}·world`));
  const isles = order.map((a) => {
    const list = every.filter((pc) => pc.p.art === a.id);
    const R = R0 * Math.pow(list.length / avgN, 0.5);
    return { a, list, n: list.length, R, x: 0, y: 0, ...islandOf(a.id, R), g: null, peek: null, peekOn: false };
  });
  doms.forEach((a) => {
    const q = isles.find((i) => i.a.id === a.id);
    const b = el('button', 'cw-chip');
    b.type = 'button';
    b.append(el('span', 'cw-chip-t', a.name), el('span', 'cw-chip-n', String(q.n)));
    b.addEventListener('click', () => enter(q));
    chipsEl.append(b);
  });

  let W = 1, H = 1, safe = { l: 0, r: 1, t: 0, b: 1 }, B = { x0: -1, x1: 1, y0: -1, y1: 1 }, planK = 0;
  const view = { s: 1, x: 0, y: 0 }; // the world point at the free part's middle, and pixels per unit
  let sFit = 1, sStart = 1;
  const scx = () => (safe.l + safe.r) / 2, scy = () => (safe.t + safe.b) / 2;
  const apply = () => world.setAttribute('transform', `translate(${(scx() - view.x * view.s).toFixed(2)} ${(scy() - view.y * view.s).toFixed(2)}) scale(${view.s.toFixed(5)})`);

  function draw() {
    world.querySelectorAll('.cwd-isle').forEach((n) => n.remove());
    grid.replaceChildren();
    isles.forEach((q) => {
      const g = sv('g', { class: 'cwd-isle', tabindex: '0', role: 'button', 'aria-label': `${q.a.name}, ${q.n} pieces. Go in.` });
      g.style.setProperty('--ox', `${q.x}px`);
      g.style.setProperty('--oy', `${q.y}px`);
      // the water lines, line after line further out and fainter
      const wl = sv('g', { class: 'cwd-wls' });
      q.rings.forEach((pts, i) => wl.append(sv('path', { d: pathOf(pts, q.x, q.y), class: 'cwd-wl', style: `--a:${(0.32 * Math.pow(0.7, i)).toFixed(3)}` })));
      // the land: its ground, its hatching, two contours inland, its coast
      const land = pathOf(q.coast, q.x, q.y);
      g.append(wl, sv('path', { d: land, class: 'cwd-land' }), sv('path', { d: land, class: 'cwd-hatch' }));
      q.contours.forEach((pts) => g.append(sv('path', { d: pathOf(pts, q.x, q.y), class: 'cwd-contour' })));
      g.append(sv('path', { d: land, class: 'cwd-coast' }));
      // (an islet off one coast, its own coast and two lines of water)
      if (q.islet) {
        const it = q.islet, ix = q.x + it.x, iy = q.y + it.y;
        it.rings.slice(0, 2).forEach((pts, i) => wl.append(sv('path', { d: pathOf(pts, ix, iy), class: 'cwd-wl', style: `--a:${(0.24 * Math.pow(0.6, i)).toFixed(3)}` })));
        const sl = pathOf(it.coast, ix, iy);
        g.append(sv('path', { d: sl, class: 'cwd-land' }), sv('path', { d: sl, class: 'cwd-hatch' }), sv('path', { d: sl, class: 'cwd-coast' }));
      }
      // its name and count, a little below its middle (the glimpse of its work rises above)
      // (never smaller on the screen than can be read: a step smaller on a phone, where the islands are)
      const ph = isNarrow(innerWidth, innerHeight), fs = Math.min(q.R * 0.3, Math.max(clamp(q.R * 0.19, 17, 30), (ph ? 13.5 : 16) / sStart)), fn = Math.max(fs * 0.48, (ph ? 9.5 : 10.5) / sStart);
      const name = sv('text', { x: q.x, y: q.y + q.R * 0.16, class: 'cwd-name', 'font-size': fs.toFixed(1), 'text-anchor': 'middle' });
      name.textContent = q.a.name;
      q.fs = fs;
      const cnt = sv('text', { x: q.x, y: q.y + q.R * 0.16 + fs * 0.6 + fn * 0.95, class: 'cwd-n', 'font-size': fn.toFixed(1), 'text-anchor': 'middle' });
      cnt.textContent = `${q.n} pieces`;
      g.append(name, cnt);
      // the glimpse: three of its pieces, filled in the first time it is pointed at
      q.peek = sv('g', { class: 'cwd-peek' });
      q.peekOn = false;
      g.append(q.peek);
      g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hot(q, true); });
      g.addEventListener('pointerleave', () => hot(q, false));
      g.addEventListener('focus', () => hot(q, true));
      g.addEventListener('blur', () => hot(q, false));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enter(q); } });
      q.g = g;
      world.append(g);
    });
    // the graticule, faint over the sea, past the chart's edges
    const step = 180, x0 = Math.floor((B.x0 - 400) / step) * step, x1 = B.x1 + 400, y0 = Math.floor((B.y0 - 400) / step) * step, y1 = B.y1 + 400;
    for (let x = x0; x <= x1; x += step) grid.append(sv('line', { x1: x, y1: y0, x2: x, y2: y1 }));
    for (let y = y0; y <= y1; y += step) grid.append(sv('line', { x1: x0, y1: y, x2: x1, y2: y }));
  }
  // an island lifted: the land lighter, its water lines a little further out, three of its pieces rising over it
  function hot(q, on) {
    q.g.classList.toggle('is-hot', on);
    if (on && !q.peekOn) {
      q.peekOn = true;
      const pick = q.list.slice().sort((a, b) => hash(`${a.key}·${DAY}`) - hash(`${b.key}·${DAY}`)).slice(0, 3);
      const h = Math.max(q.R * 0.82, 66 / sStart), gap = h * 0.08;
      const ws = pick.map((pc) => h * (pc.ratio || 0.8));
      let x = q.x - (ws.reduce((s, w) => s + w, 0) + gap * (pick.length - 1)) / 2;
      pick.forEach((pc, i) => {
        const im = sv('image', { x: x.toFixed(1), y: (q.y + q.R * 0.16 - q.fs * 1.05 - h).toFixed(1), width: ws[i].toFixed(1), height: h.toFixed(1), preserveAspectRatio: 'xMidYMid meet', class: 'cwd-pk', style: `--i:${i}` });
        x += ws[i] + gap;
        q.peek.append(im);
        Promise.resolve(art(pc, 360)).then((u) => { im.setAttribute('href', u.includes(IW) ? u.replace(IW, `${IW}thumb/`) : u); });
      });
    }
  }

  // ---------------------------------------------------------------- the screen, and moving round the world

  function size() {
    const r = host.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const g = parseFloat(getComputedStyle(bar).paddingLeft) || 16;
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 60;
    const hb = head.getBoundingClientRect().bottom - r.top;
    safe = { l: g, r: W - g, t: Math.max(nav + 12, hb + 4), b: H - bar.offsetHeight - 8 };
  }
  const shapeK = () => clamp((safe.r - safe.l) / Math.max(1, safe.b - safe.t), 0.45, 2.6);
  function build() {
    planK = shapeK();
    chartOf(isles, planK);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    isles.forEach((q) => q.rings[2].forEach((p) => { x0 = Math.min(x0, q.x + p[0]); x1 = Math.max(x1, q.x + p[0]); y0 = Math.min(y0, q.y + p[1]); y1 = Math.max(y1, q.y + p[1]); }));
    B = { x0, x1, y0, y1 };
    sFit = Math.min((safe.r - safe.l) / (x1 - x0), (safe.b - safe.t) / (y1 - y0));
    // (you arrive a little closer than the whole, so it runs past the edges and asks to be moved)
    sStart = sFit * (isNarrow(innerWidth, innerHeight) ? 1.12 : 1.18);
    draw();
  }
  // how far it may be moved: the chart's edge may come in to a fifth of the screen
  const limits = (s) => {
    const vw = (safe.r - safe.l) / s, vh = (safe.b - safe.t) / s, mx = vw * 0.3, my = vh * 0.3;
    const cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2;
    const hx = Math.max(0, (B.x1 - B.x0) / 2 - vw / 2 + mx), hy = Math.max(0, (B.y1 - B.y0) / 2 - vh / 2 + my);
    return { x0: cx - hx, x1: cx + hx, y0: cy - hy, y1: cy + hy };
  };
  const home = () => ({ s: sStart, x: (B.x0 + B.x1) / 2, y: (B.y0 + B.y1) / 2 });

  // drag: the world follows the hand, gives past its edge, glides a little when let go, and eases back inside
  let drag = null, glide = null, settle = null;
  const SLOP = { mouse: 4, pen: 6, touch: 9 };
  const pos = (e) => { const r = host.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const islandAt = (e) => { const t = e.target.closest?.('.cwd-isle'); return t ? isles.find((q) => q.g === t) : null; };
  stage.addEventListener('pointerdown', (e) => {
    if (inside || (e.pointerType === 'mouse' && e.button !== 0)) return;
    glide?.kill(); settle?.kill();
    const p = pos(e);
    drag = { id: e.pointerId, type: e.pointerType || 'mouse', x0: p.x, y0: p.y, x: p.x, y: p.y, moved: false, hit: islandAt(e), t: performance.now(), vx: 0, vy: 0 };
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* (some pens) */ }
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const p = pos(e), now = performance.now();
    if (!drag.moved && Math.hypot(p.x - drag.x0, p.y - drag.y0) < (SLOP[drag.type] || 6)) return;
    if (!drag.moved) { drag.moved = true; stage.classList.add('is-panning'); if (drag.hit) hot(drag.hit, false); }
    const dx = p.x - drag.x, dy = p.y - drag.y, L = limits(view.s);
    const give = (v, d, lo, hi) => v + ((v <= lo && d < 0) || (v >= hi && d > 0) ? d * 0.3 : d);
    view.x = give(view.x, -dx / view.s, L.x0, L.x1);
    // (on a phone what the world cannot move up or down goes to the page)
    if (drag.type === 'mouse') view.y = give(view.y, -dy / view.s, L.y0, L.y1);
    else { const ny = view.y - dy / view.s, cy = clamp(ny, Math.min(L.y0, view.y), Math.max(L.y1, view.y)); view.y = cy; const rest = (ny - cy) * view.s; if (Math.abs(rest) > 0.01) scrollTo(0, scrollY + rest); }
    const dt = Math.max(8, now - drag.t);
    drag.vx = drag.vx * 0.6 + (dx / dt) * 0.4; drag.vy = drag.vy * 0.6 + (dy / dt) * 0.4;
    drag.x = p.x; drag.y = p.y; drag.t = now;
    apply();
  });
  const endDrag = (e, cancelled) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    stage.classList.remove('is-panning');
    try { stage.releasePointerCapture(e.pointerId); } catch (err) { /* (gone) */ }
    if (!d.moved) { if (!cancelled && d.hit) enter(d.hit); return; }
    // (thrown: it glides on a little, then eases back inside its edges)
    const to = { x: view.x - (d.vx * 260) / view.s, y: view.y - (d.vy * 260) / view.s };
    const back = () => { const L = limits(view.s), t = { x: clamp(view.x, L.x0, L.x1), y: clamp(view.y, L.y0, L.y1) }; if (t.x !== view.x || t.y !== view.y) settle = gsap?.to(view, { ...t, duration: 0.5, ease: 'power2.out', onUpdate: apply }); };
    if (reduced || !gsap || Math.hypot(d.vx, d.vy) < 0.05) { back(); return; }
    glide = gsap.to(view, { ...to, duration: 0.7, ease: 'power3.out', onUpdate: apply, onComplete: back });
  };
  stage.addEventListener('pointerup', (e) => endDrag(e, false));
  stage.addEventListener('pointercancel', (e) => endDrag(e, true));
  // (a sideways swipe on a trackpad moves the world sideways; the wheel itself scrolls the page)
  stage.addEventListener('wheel', (e) => {
    if (inside || Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.2) return;
    e.preventDefault();
    const L = limits(view.s);
    view.x = clamp(view.x + e.deltaX / view.s, Math.min(L.x0, view.x), Math.max(L.x1, view.x));
    apply();
  }, { passive: false });

  // ---------------------------------------------------------------- going in, and coming back out

  let inside = null, float = null, flight = null, was = null;
  function enter(q) {
    if (inside || flight) return;
    glide?.kill(); settle?.kill();
    inside = q || 'all';
    was = { ...view };
    isles.forEach((i) => hot(i, false));
    host.classList.add('is-going');
    const label = q ? q.a.name : 'Every piece';
    live.textContent = q ? `${q.a.name}: ${q.n} pieces` : `Every piece, ${every.length} in all`;
    // the gallery you land in: that island's work alone (or all of it, with its filter), a way back out
    const land = () => {
      inner.hidden = false;
      inner.style.opacity = '0';
      float = createFloat(inner, {
        ...opts, only: q ? q.a.id : null,
        heading: q ? `The island of <em>${q.a.name.toLowerCase()}.</em>` : 'Every <em>piece.</em>',
        total: q ? `${q.n} pieces by ${new Set(q.list.map((pc) => pc.p.slug || pc.p.name)).size} artists` : total,
        lead: 'Drag to look round. Open any piece to meet its maker.',
        back: { label: 'The world', go: leave },
      });
      if (!float) { inner.hidden = true; inside = null; host.classList.remove('is-going'); return; }
      host.classList.add('is-inside');
      if (reduced || !gsap) { inner.style.opacity = '1'; flight = null; }
      else gsap.to(inner, { opacity: 1, duration: 0.55, ease: 'power2.out', onComplete: () => { flight = null; } });
      refresh?.();
    };
    if (reduced || !gsap) { land(); return; }
    // the flight down: into the island, the world falling away as the island fills the screen
    const t = q ? { s: Math.min(safe.r - safe.l, safe.b - safe.t) / (q.R * 1.15), x: q.x, y: q.y } : { s: view.s * 2.4, x: view.x, y: view.y };
    const from = { ...view }, s = { p: 0 }, lz = Math.log(t.s / from.s);
    flight = gsap.to(s, {
      p: 1, duration: 0.95, ease: 'power3.in',
      onUpdate: () => {
        const z = from.s * Math.exp(lz * s.p), k = Math.abs(lz) > 0.05 ? (1 / z - 1 / from.s) / (1 / t.s - 1 / from.s) : s.p;
        view.s = z; view.x = from.x + (t.x - from.x) * k; view.y = from.y + (t.y - from.y) * k;
        apply();
        stage.style.opacity = String(1 - Math.max(0, (s.p - 0.55) / 0.45));
      },
      onComplete: land,
    });
  }
  function leave() {
    if (!inside || (flight && flight.isActive?.())) return;
    const q = inside;
    const done = () => {
      float?.destroy();
      float = null;
      inner.hidden = true;
      inside = null;
      host.classList.remove('is-inside', 'is-going');
      live.textContent = 'The world of artists';
      refresh?.();
      // (the island you were in, ready to be gone back into)
      if (q !== 'all') q.g.focus?.({ preventScroll: true });
    };
    stage.style.opacity = '0';
    host.classList.remove('is-inside');
    if (reduced || !gsap) { Object.assign(view, was || home()); apply(); stage.style.opacity = '1'; done(); return; }
    flight = gsap.to(inner, {
      opacity: 0, duration: 0.3, ease: 'power2.in',
      onComplete: () => {
        done();
        // the flight back up: out of the island, the world coming back round it
        const t = was || home(), from = { ...view }, s = { p: 0 }, lz = Math.log(t.s / from.s);
        flight = gsap.to(s, {
          p: 1, duration: 0.9, ease: 'power3.out',
          onUpdate: () => {
            const z = from.s * Math.exp(lz * s.p), k = Math.abs(lz) > 0.05 ? (1 / z - 1 / from.s) / (1 / t.s - 1 / from.s) : s.p;
            view.s = z; view.x = from.x + (t.x - from.x) * k; view.y = from.y + (t.y - from.y) * k;
            apply();
            stage.style.opacity = String(Math.min(1, s.p / 0.4));
          },
          onComplete: () => { flight = null; stage.style.opacity = '1'; },
        });
      },
    });
  }
  allBtn.addEventListener('click', () => enter(null));
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !inside || document.documentElement.classList.contains('cc-open')) return;
    if (float?.view) return; // (a filter chosen inside: Escape lays it level first)
    const r = host.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    leave();
  });

  // ---------------------------------------------------------------- arriving, and the screen changing

  function layout(force = false) {
    const wasK = planK;
    size();
    if (force || !planK || Math.abs(shapeK() - wasK) / wasK > 0.08) build();
    else sFit = Math.min((safe.r - safe.l) / (B.x1 - B.x0), (safe.b - safe.t) / (B.y1 - B.y0));
    if (!inside) { Object.assign(view, home()); apply(); }
    float?.layout();
  }
  layout(true);
  Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => { layout(true); refresh?.(); });
  // the first time it is seen it settles from a little further out, as a chart is unrolled
  if ('IntersectionObserver' in window && !reduced && gsap) {
    new IntersectionObserver(([e], ob) => {
      if (!e.isIntersecting) return;
      ob.disconnect();
      if (inside) return;
      const t = home();
      Object.assign(view, { ...t, s: t.s * 0.82 });
      apply();
      stage.style.opacity = '0';
      gsap.to(stage, { opacity: 1, duration: 1.1, ease: 'power2.out' });
      gsap.to(view, { s: t.s, duration: 1.8, ease: 'power2.out', onUpdate: apply });
    }, { threshold: 0.4 }).observe(host);
  }
  refresh?.();

  const api = {
    home: (pc) => float?.home(pc) || null,
    layout: () => layout(false),
    select: (id) => { const q = isles.find((i) => i.a.id === id); if (q) enter(q); },
    get view() { return inside && inside !== 'all' ? inside.a.id : null; },
    order: every, head, sayOf: (pc) => `${pc.w.title} · ${pc.p.name}`,
    tiles: [], chapters: [], deck: [], deal() {}, arrive: arriveHead,
  };
  if (opts.local) {
    window.__world = {
      isles, view, enter: (id) => enter(id ? isles.find((i) => i.a.id === id) : null), leave, hot: (id, on = true) => hot(isles.find((i) => i.a.id === id), on),
      layout, apply, get inside() { return inside; }, get float() { return float; }, B: () => B, safe: () => safe, get sFit() { return sFit; },
    };
  }
  return api;
}
