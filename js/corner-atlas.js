// The Creative Corner's world, two more ways (23 Nov; variants for the client, stacked on creative.html, each alone with
// ?corner=dots or ?corner=districts; js/corner.js, css/main.css "the atlas").
// The user, of the world of artists (the engraved islands, now only behind ?corner=world): take it off and make two more
// of the map. One "a bit digitalised": a dotted world map was the reference, and the footer's printed butterfly of long
// ago (the transmission: everything printed in a fine line screen). One where only the borders show, the rest blackish:
// not islands but one whole land, divided into districts "like in GTA", the corners of the screen fading out.
// - In dots: the nine domains as nine lands printed in a dot screen on the night, the dots the blue before dawn, each
//   artist a white dot where they are; the sea in the footer's fine line screen. Point at a land and its dots light up.
// - In districts: one land, the city of artists, divided into nine districts by their borders alone: the land black, a
//   silver line between two districts, the coast a little brighter; each district about as large as the others (as their
//   bodies of work are), its borders wandering as a city's do, the geography the same every day; the edges of the screen
//   fading into the night. Point at a district and it lightens.
// - Both: three of its pieces rise over the one pointed at; drag to look round; a click flies you down into that domain's
//   own floating gallery (js/corner-float.js); "The world" (or Escape) flies you back out; "Every piece" lands in the whole
//   floating gallery. Names in the page's own type at one size, readable on a phone.
// Drawn on one canvas, redrawn only when something changes.

import { createFloat } from './corner-float.js';
import { islandOf, chartOf } from './corner-world.js';

const TAU = Math.PI * 2;
const GOLD = Math.PI * (3 - Math.sqrt(5));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const isNarrow = (W, H) => W <= H || (W < 900 && H > 520);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; };
const DAY = Math.floor(Date.now() / 864e5);
const IW = '/corner/insomniac/';
const inside = (pts, x, y) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
// a smooth noise, the same everywhere for a seed (the districts' borders wander by it)
const noise2 = (seed) => {
  const r = (x, y) => { let h = Math.imul((x * 374761393 + y * 668265263) ^ seed, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = r(xi, yi), b = r(xi + 1, yi), c = r(xi, yi + 1), d = r(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
};

// ---------------------------------------------------------------- the city: one land, nine districts

// the land: a radius for every angle (long swells, the fine wear of a shore), stretched to the screen's shape
function landOf(seed, R, k) {
  let s = seed;
  const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const wave = [2, 3, 4, 5, 7].map((q) => ({ q, a: (r() - 0.5) * (0.28 / Math.pow(q, 0.6)), p: r() * TAU }));
  const fine = [11, 17, 26, 39, 57].map((q) => ({ q, a: (0.016 / Math.pow(q / 11, 0.8)) * (0.6 + r()), p: r() * TAU }));
  const sx = Math.sqrt(clamp(k, 0.5, 2.4)) * 1.08, sy = 1 / Math.sqrt(clamp(k, 0.5, 2.4));
  return Array.from({ length: 360 }, (_, i) => {
    const th = (i / 360) * TAU;
    const rho = R * (1 + wave.reduce((t, w) => t + w.a * Math.sin(w.q * th + w.p), 0) + fine.reduce((t, w) => t + w.a * Math.sin(w.q * th + w.p), 0));
    return [rho * Math.cos(th) * sx, rho * Math.sin(th) * sy];
  });
}
// loops round the cells where on(i, j) holds (marching squares on a grid of cells g wide, the first at x0, y0), smoothed
function contours(on, cols, rows, x0, y0, g) {
  const segs = [];
  const P = (X, Y) => [X, Y];
  for (let j = -1; j < rows; j++) {
    for (let i = -1; i < cols; i++) {
      const a = on(i, j), b = on(i + 1, j), c = on(i + 1, j + 1), d = on(i, j + 1);
      const k = (a ? 8 : 0) + (b ? 4 : 0) + (c ? 2 : 0) + (d ? 1 : 0);
      if (k === 0 || k === 15) continue;
      const T = P(2 * i + 1, 2 * j), R = P(2 * i + 2, 2 * j + 1), Bm = P(2 * i + 1, 2 * j + 2), L = P(2 * i, 2 * j + 1);
      const add = (p, q) => segs.push([p, q]);
      switch (k) {
        case 1: case 14: add(L, Bm); break;
        case 2: case 13: add(Bm, R); break;
        case 3: case 12: add(L, R); break;
        case 4: case 11: add(T, R); break;
        case 5: add(T, R); add(L, Bm); break;
        case 6: case 9: add(T, Bm); break;
        case 7: case 8: add(T, L); break;
        case 10: add(T, L); add(Bm, R); break;
        default: break;
      }
    }
  }
  // the pieces joined into loops
  const at = new Map(), key = (p) => `${p[0]},${p[1]}`;
  segs.forEach((s, n) => { [0, 1].forEach((e) => { const kk = key(s[e]); if (!at.has(kk)) at.set(kk, []); at.get(kk).push(n); }); });
  const used = new Uint8Array(segs.length), loops = [];
  for (let n = 0; n < segs.length; n++) {
    if (used[n]) continue;
    used[n] = 1;
    const loop = [segs[n][0], segs[n][1]];
    let end = segs[n][1];
    for (let guard = 0; guard < 200000; guard++) {
      const next = (at.get(key(end)) || []).find((m) => !used[m]);
      if (next == null) break;
      used[next] = 1;
      const s = segs[next];
      end = key(s[0]) === key(end) ? s[1] : s[0];
      if (key(end) === key(loop[0])) break;
      loop.push(end);
    }
    if (loop.length < 8) continue;
    // to the land's measure, every other point, then softened twice (a corner cut a quarter of the way each side)
    let pts = loop.filter((_, i) => i % 2 === 0).map(([X, Y]) => [x0 + (X / 2) * g, y0 + (Y / 2) * g]);
    for (let it = 0; it < 2; it++) {
      const out = [];
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; out.push([p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]); }
      pts = out;
    }
    let area = 0;
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; }
    if (Math.abs(area / 2) > g * g * 10) loops.push(pts);
  }
  return loops;
}
// the city: the land on a grid, nine seats placed and evened out (each district about as large as the next), every cell
// to its nearest seat by a distance that wanders (so the borders wander), then each district's outline and the coast
function cityOf(regions, k) {
  const R = 470, land = landOf(hash('metamorph·city'), R, k);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  land.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  const g = 5;
  x0 -= g * 3; y0 -= g * 3; x1 += g * 3; y1 += g * 3;
  const cols = Math.ceil((x1 - x0) / g), rows = Math.ceil((y1 - y0) / g);
  const lab = new Int8Array(cols * rows).fill(-1);
  // (which cells are land: the coast's crossings on each row)
  const isLand = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    const y = y0 + j * g, xs = [];
    for (let i = 0, m = land.length - 1; i < land.length; m = i++) {
      const [xi, yi] = land[i], [xm, ym] = land[m];
      if ((yi > y) !== (ym > y)) xs.push(xi + ((y - yi) * (xm - xi)) / (ym - yi));
    }
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2) {
      const a = Math.max(0, Math.ceil((xs[q] - x0) / g)), b = Math.min(cols - 1, Math.floor((xs[q + 1] - x0) / g));
      for (let i = a; i <= b; i++) isLand[j * cols + i] = 1;
    }
  }
  // the seats: a flower head's seeding inside the land, then moved to the middles of their districts, a dozen times
  const N = regions.length, sk = Math.sqrt(clamp(k, 0.5, 2.4));
  const seats = regions.map((_, i) => { const r = R * 0.62 * Math.sqrt((i + 0.5) / N), th = i * GOLD + 0.4; return { x: r * Math.cos(th) * sk, y: (r * Math.sin(th)) / sk }; });
  for (let it = 0; it < 14; it++) {
    const sx = new Float64Array(N), sy = new Float64Array(N), sn = new Float64Array(N);
    for (let j = 0; j < rows; j += 2) for (let i = 0; i < cols; i += 2) {
      if (!isLand[j * cols + i]) continue;
      const x = x0 + i * g, y = y0 + j * g;
      let best = 0, bd = Infinity;
      for (let n = 0; n < N; n++) { const d = (x - seats[n].x) ** 2 + (y - seats[n].y) ** 2; if (d < bd) { bd = d; best = n; } }
      sx[best] += x; sy[best] += y; sn[best]++;
    }
    seats.forEach((s, n) => { if (sn[n]) { s.x = sx[n] / sn[n]; s.y = sy[n] / sn[n]; } });
  }
  // every cell to its nearest seat, by a distance that wanders
  const n1 = noise2(11), n2 = noise2(23), n3 = noise2(37), n4 = noise2(41);
  const sum = new Float64Array(N * 3);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (!isLand[j * cols + i]) continue;
    const x = x0 + i * g, y = y0 + j * g;
    const wx = x + (n1(x / 150, y / 150) - 0.5) * 80 + (n3(x / 48, y / 48) - 0.5) * 22;
    const wy = y + (n2(x / 150, y / 150) - 0.5) * 80 + (n4(x / 48, y / 48) - 0.5) * 22;
    let best = 0, bd = Infinity;
    for (let n = 0; n < N; n++) { const d = (wx - seats[n].x) ** 2 + (wy - seats[n].y) ** 2; if (d < bd) { bd = d; best = n; } }
    lab[j * cols + i] = best;
    sum[best * 3] += x; sum[best * 3 + 1] += y; sum[best * 3 + 2]++;
  }
  const cell = (i, j) => (i < 0 || j < 0 || i >= cols || j >= rows ? -1 : lab[j * cols + i]);
  const districts = regions.map((q, n) => {
    const loops = contours((i, j) => cell(i, j) === n, cols, rows, x0, y0, g);
    // its name where its cells gather (or, in a bent district, at its cell nearest that)
    let cx = sum[n * 3] / Math.max(1, sum[n * 3 + 2]), cy = sum[n * 3 + 1] / Math.max(1, sum[n * 3 + 2]);
    const ci = Math.round((cx - x0) / g), cj = Math.round((cy - y0) / g);
    if (cell(ci, cj) !== n) {
      let bd = Infinity;
      for (let j = 0; j < rows; j += 2) for (let i = 0; i < cols; i += 2) if (lab[j * cols + i] === n) { const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; cx = x0 + i * g; cy = y0 + j * g; } }
    }
    return { loops, x: cx, y: cy, path: null };
  });
  const coast = contours((i, j) => cell(i, j) >= 0, cols, rows, x0, y0, g);
  return { districts, coast, x0, y0, g, cols, rows, lab, box: { x0, x1, y0, y1 } };
}

// ---------------------------------------------------------------- the atlas

export function createAtlas(host, opts) {
  const { ARTS, ofDomain, art, reduced, total, refresh, style = 'dots' } = opts;
  const DOTS = style === 'dots';
  const { gsap } = window;
  host.classList.add('is-on', 'is-map', 'is-atlas', DOTS ? 'is-dots' : 'is-city');

  // ---------------------------------------------------------------- the page's part of it

  const head = el('header', 'cw-head cm-head cwd-head');
  const title = el('h2', 'cw-title');
  title.id = 'cw-title';
  title.innerHTML = `<span class="cw-l1"><span>${DOTS ? 'The world of <em>artists.</em>' : 'The city of <em>artists.</em>'}</span></span>`;
  const meta = el('p', 'cw-meta');
  meta.innerHTML = `<span>${total}</span><span>Drag to look round. Choose ${DOTS ? 'a land' : 'a district'} to go in.</span>`;
  head.append(title, meta);
  const arriveHead = () => head.classList.add('is-in');
  if ('IntersectionObserver' in window && !reduced) new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { arriveHead(); ob.disconnect(); } }, { threshold: 0.2 }).observe(host);
  else arriveHead();

  const stage = el('div', 'cwd-stage ca-stage');
  const canvas = el('canvas', 'ca-canvas');
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  const ctx = canvas.getContext('2d');
  // the places, for the keyboard and screen readers: a button each
  const list = el('ul', 'sr-only');
  const bar = el('div', 'cm-bar cwd-bar');
  const chipsEl = el('div', 'cw-chips');
  chipsEl.setAttribute('role', 'group');
  chipsEl.setAttribute('aria-label', DOTS ? 'Go to the land of' : 'Go to the district of');
  const allBtn = el('button', 'cw-chip cwd-all');
  allBtn.type = 'button';
  allBtn.append(el('span', 'cw-chip-t', 'Every piece'));
  chipsEl.append(allBtn);
  bar.append(chipsEl);
  const live = el('p', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  const inner = el('div', 'cwd-inner');
  inner.hidden = true;
  host.append(head, stage, bar, inner, list, live);

  // ---------------------------------------------------------------- the domains, and where they lie

  const every = ARTS.flatMap((a) => ofDomain(a));
  const doms = ARTS.filter((a) => every.some((pc) => pc.p.art === a.id)).sort((a, b) => a.name.localeCompare(b.name));
  const avgN = every.length / doms.length;
  // (the geography fixed, not A to Z: a place, not a list)
  const order = doms.slice().sort((a, b) => hash(`${a.id}·${style}`) - hash(`${b.id}·${style}`));
  const regions = order.map((a) => {
    const lst = every.filter((pc) => pc.p.art === a.id);
    return { a, list: lst, n: lst.length, artists: [...new Set(lst.map((pc) => pc.p.name))], x: 0, y: 0, peek: null, peekImgs: [] };
  });
  doms.forEach((a) => {
    const q = regions.find((r) => r.a.id === a.id);
    const b = el('button', 'cw-chip');
    b.type = 'button';
    b.append(el('span', 'cw-chip-t', a.name), el('span', 'cw-chip-n', String(q.n)));
    b.addEventListener('click', () => enter(q));
    chipsEl.append(b);
    const li = el('li'), lb = el('button');
    lb.type = 'button';
    lb.textContent = `${a.name}, ${q.n} pieces. Go in.`;
    lb.addEventListener('click', () => enter(q));
    li.append(lb);
    list.append(li);
  });

  let W = 1, H = 1, DPR = 1, safe = { l: 0, r: 1, t: 0, b: 1 }, B = { x0: -1, x1: 1, y0: -1, y1: 1 }, planK = 0, sFit = 1, sStart = 1;
  const view = { s: 1, x: 0, y: 0 };
  const scx = () => (safe.l + safe.r) / 2, scy = () => (safe.t + safe.b) / 2;
  let city = null; // (in districts)
  const DOT = 11; // (in dots: the screen's pitch, in the land's measure)

  function build() {
    planK = clamp((safe.r - safe.l) / Math.max(1, safe.b - safe.t), 0.5, 2.4);
    if (DOTS) {
      // nine lands (the islands' shapes, larger and closer: continents), and the dot screen over each
      regions.forEach((q) => {
        const R = 165 * Math.pow(q.n / avgN, 0.5), isl = islandOf(`${q.a.id}·dots`, R);
        q.coast = isl.coast;
        // (set close, as continents lie: the round each is spaced by a little inside its longest reach)
        q.col = Math.max(...isl.coast.map(([x, y]) => Math.hypot(x, y))) * 0.8 + 6;
      });
      chartOf(regions, planK);
      regions.forEach((q) => {
        let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
        q.coast.forEach(([x, y]) => { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); });
        q.dots = [];
        // (one screen for the whole world: the dots of every land on the same pitch)
        for (let gy = Math.ceil((q.y + c) / DOT) * DOT; gy <= q.y + d; gy += DOT) {
          for (let gx = Math.ceil((q.x + a) / DOT) * DOT; gx <= q.x + b; gx += DOT) if (inside(q.coast, gx - q.x, gy - q.y)) q.dots.push(gx, gy);
        }
        // each artist a white dot, where they are (the same dot every day)
        const n = q.dots.length / 2;
        q.lit = q.artists.map((nm) => { const i = Math.abs(hash(nm)) % Math.max(1, n); return [q.dots[i * 2], q.dots[i * 2 + 1]]; });
      });
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      regions.forEach((q) => q.coast.forEach(([x, y]) => { x0 = Math.min(x0, q.x + x); x1 = Math.max(x1, q.x + x); y0 = Math.min(y0, q.y + y); y1 = Math.max(y1, q.y + y); }));
      B = { x0: x0 - 30, x1: x1 + 30, y0: y0 - 30, y1: y1 + 30 };
    } else {
      city = cityOf(regions, planK);
      city.districts.forEach((dd, n) => {
        const p = new Path2D();
        dd.loops.forEach((pts) => { pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); });
        dd.path = p;
        Object.assign(regions[n], { x: dd.x, y: dd.y });
      });
      city.coastPath = new Path2D();
      city.coast.forEach((pts) => { pts.forEach(([x, y], i) => (i ? city.coastPath.lineTo(x, y) : city.coastPath.moveTo(x, y))); city.coastPath.closePath(); });
      B = { ...city.box };
    }
    sFit = Math.min((safe.r - safe.l) / (B.x1 - B.x0), (safe.b - safe.t) / (B.y1 - B.y0));
    sStart = sFit * (isNarrow(innerWidth, innerHeight) ? 1.06 : DOTS ? 1.1 : 1.04);
  }

  // ---------------------------------------------------------------- drawing, only when something changes

  let raf = 0, hotQ = null;
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
  // the sea's fine line screen (in dots), the footer's print
  const screen = (() => { const c = document.createElement('canvas'); c.width = 3; c.height = 1; const x = c.getContext('2d'); x.fillStyle = 'rgba(150, 172, 214, 0.075)'; x.fillRect(0, 0, 1, 1); return c; })();
  let screenPat = null;
  const thumbs = new Map();
  const thumbOf = (pc) => {
    if (thumbs.has(pc.key)) return thumbs.get(pc.key);
    const t = { img: new Image(), ok: false };
    t.img.decoding = 'async';
    t.img.onload = () => { t.ok = true; wake(); };
    Promise.resolve(art(pc, 360)).then((u) => { t.img.src = u.includes(IW) ? u.replace(IW, `${IW}thumb/`) : u; });
    thumbs.set(pc.key, t);
    return t;
  };
  function draw() {
    raf = 0;
    const w = W * DPR, h = H * DPR;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (DOTS) {
      screenPat ||= ctx.createPattern(screen, 'repeat');
      ctx.fillStyle = screenPat;
      ctx.fillRect(0, 0, W, H);
    }
    // the world, in its own measure
    const s = view.s, ox = scx() - view.x * s, oy = scy() - view.y * s;
    ctx.setTransform(DPR * s, 0, 0, DPR * s, DPR * ox, DPR * oy);
    if (DOTS) {
      const r = DOT * 0.29;
      regions.forEach((q) => {
        const hot = q === hotQ;
        ctx.fillStyle = hot ? 'rgba(206, 218, 240, 0.92)' : 'rgba(104, 132, 196, 0.62)';
        ctx.beginPath();
        for (let i = 0; i < q.dots.length; i += 2) { ctx.moveTo(q.dots[i] + r, q.dots[i + 1]); ctx.arc(q.dots[i], q.dots[i + 1], r, 0, TAU); }
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        q.lit.forEach(([x, y]) => { ctx.moveTo(x + r * 1.25, y); ctx.arc(x, y, r * 1.25, 0, TAU); });
        ctx.fill();
      });
    } else if (city) {
      const px = 1 / s;
      city.districts.forEach((dd, n) => {
        ctx.fillStyle = regions[n] === hotQ ? '#141c2c' : '#090c13';
        ctx.fill(dd.path, 'evenodd');
      });
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(242, 243, 239, 0.3)';
      ctx.lineWidth = 1 * px;
      city.districts.forEach((dd) => ctx.stroke(dd.path));
      if (hotQ) { ctx.strokeStyle = 'rgba(242, 243, 239, 0.85)'; ctx.lineWidth = 1.4 * px; ctx.stroke(city.districts[regions.indexOf(hotQ)].path); }
      ctx.strokeStyle = 'rgba(242, 243, 239, 0.62)';
      ctx.lineWidth = 1.5 * px;
      ctx.stroke(city.coastPath);
    }
    // the names, at one size on the screen, with a halo of the night so they read over anything
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const ph = isNarrow(innerWidth, innerHeight), fs = ph ? 13.5 : 15.5, fn = ph ? 9.5 : 10.5;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    regions.forEach((q) => {
      const x = ox + q.x * s, y = oy + q.y * s;
      if (x < -200 || x > W + 200 || y < -100 || y > H + 100) return;
      const hot = q === hotQ;
      ctx.font = `400 ${fs}px "Open Sauce One", system-ui, sans-serif`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = DOTS ? 'rgba(10, 16, 28, 0.9)' : 'rgba(9, 12, 19, 0.95)';
      ctx.strokeText(q.a.name, x, y + fs * 0.35);
      ctx.fillStyle = hot ? '#ffffff' : 'rgba(242, 243, 239, 0.88)';
      ctx.fillText(q.a.name, x, y + fs * 0.35);
      ctx.font = `400 ${fn}px "Fragment Mono", ui-monospace, monospace`;
      ctx.lineWidth = 4;
      ctx.strokeText(`${q.n} pieces`, x, y + fs * 0.35 + fn * 1.6);
      ctx.fillStyle = 'rgba(242, 243, 239, 0.55)';
      ctx.fillText(`${q.n} pieces`, x, y + fs * 0.35 + fn * 1.6);
      // the glimpse: three of its pieces over it (three of the day's, so nobody is always shown)
      if (hot && q.peek) {
        const th = ph ? 46 : 66, gap = 6, imgs = q.peek.map(thumbOf), ws = q.peek.map((pc) => th * (pc.ratio || 0.8));
        let left = x - (ws.reduce((t, v) => t + v, 0) + gap * (ws.length - 1)) / 2;
        imgs.forEach((t, i) => {
          const top = y - fs * 0.9 - th;
          if (t.ok) ctx.drawImage(t.img, left, top, ws[i], th);
          left += ws[i] + gap;
        });
      }
    });
  }
  function hot(q) {
    if (q === hotQ) return;
    hotQ = q;
    if (q && !q.peek) q.peek = q.list.slice().sort((a, b) => hash(`${a.key}·${DAY}`) - hash(`${b.key}·${DAY}`)).slice(0, 3);
    stage.classList.toggle('is-over', !!q);
    wake();
  }

  // ---------------------------------------------------------------- the screen, and moving round

  function size() {
    const r = host.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    DPR = Math.min(2, devicePixelRatio || 1);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    const g = parseFloat(getComputedStyle(bar).paddingLeft) || 16;
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 60;
    const hb = head.getBoundingClientRect().bottom - r.top;
    safe = { l: g, r: W - g, t: Math.max(nav + 12, hb + 4), b: H - bar.offsetHeight - 8 };
  }
  const limits = (s) => {
    const vw = (safe.r - safe.l) / s, vh = (safe.b - safe.t) / s, mx = vw * 0.3, my = vh * 0.3;
    const cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2;
    const hx = Math.max(0, (B.x1 - B.x0) / 2 - vw / 2 + mx), hy = Math.max(0, (B.y1 - B.y0) / 2 - vh / 2 + my);
    return { x0: cx - hx, x1: cx + hx, y0: cy - hy, y1: cy + hy };
  };
  const home = () => ({ s: sStart, x: (B.x0 + B.x1) / 2, y: (B.y0 + B.y1) / 2 });
  const pos = (e) => { const r = host.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  // what is under a point of the screen
  const at = (p) => {
    const x = view.x + (p.x - scx()) / view.s, y = view.y + (p.y - scy()) / view.s;
    if (DOTS) return regions.find((q) => inside(q.coast, x - q.x, y - q.y)) || null;
    if (!city) return null;
    const i = Math.round((x - city.x0) / city.g), j = Math.round((y - city.y0) / city.g);
    const n = i < 0 || j < 0 || i >= city.cols || j >= city.rows ? -1 : city.lab[j * city.cols + i];
    return n >= 0 ? regions[n] : null;
  };

  let drag = null, glide = null, settle = null;
  const SLOP = { mouse: 4, pen: 6, touch: 9 };
  stage.addEventListener('pointerdown', (e) => {
    if (inside_ || (e.pointerType === 'mouse' && e.button !== 0)) return;
    glide?.kill(); settle?.kill();
    const p = pos(e);
    drag = { id: e.pointerId, type: e.pointerType || 'mouse', x0: p.x, y0: p.y, x: p.x, y: p.y, moved: false, hit: at(p), t: performance.now(), vx: 0, vy: 0 };
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* (some pens) */ }
  });
  stage.addEventListener('pointermove', (e) => {
    const p = pos(e);
    if (!drag) { if (e.pointerType === 'mouse' && !inside_) hot(at(p)); return; }
    if (drag.id !== e.pointerId) return;
    const now = performance.now();
    if (!drag.moved && Math.hypot(p.x - drag.x0, p.y - drag.y0) < (SLOP[drag.type] || 6)) return;
    if (!drag.moved) { drag.moved = true; stage.classList.add('is-panning'); hot(null); }
    const dx = p.x - drag.x, dy = p.y - drag.y, L = limits(view.s);
    const give = (v, d, lo, hi) => v + ((v <= lo && d < 0) || (v >= hi && d > 0) ? d * 0.3 : d);
    view.x = give(view.x, -dx / view.s, L.x0, L.x1);
    // (on a phone what the map cannot move up or down goes to the page)
    if (drag.type === 'mouse') view.y = give(view.y, -dy / view.s, L.y0, L.y1);
    else { const ny = view.y - dy / view.s, cy = clamp(ny, Math.min(L.y0, view.y), Math.max(L.y1, view.y)); view.y = cy; const rest = (ny - cy) * view.s; if (Math.abs(rest) > 0.01) scrollTo(0, scrollY + rest); }
    const dt = Math.max(8, now - drag.t);
    drag.vx = drag.vx * 0.6 + (dx / dt) * 0.4; drag.vy = drag.vy * 0.6 + (dy / dt) * 0.4;
    drag.x = p.x; drag.y = p.y; drag.t = now;
    wake();
  });
  const endDrag = (e, cancelled) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    stage.classList.remove('is-panning');
    try { stage.releasePointerCapture(e.pointerId); } catch (err) { /* (gone) */ }
    if (!d.moved) { if (!cancelled && d.hit) enter(d.hit); return; }
    const back = () => { const L = limits(view.s), t = { x: clamp(view.x, L.x0, L.x1), y: clamp(view.y, L.y0, L.y1) }; if (t.x !== view.x || t.y !== view.y) settle = gsap?.to(view, { ...t, duration: 0.5, ease: 'power2.out', onUpdate: wake }); };
    if (reduced || !gsap || Math.hypot(d.vx, d.vy) < 0.05) { back(); return; }
    glide = gsap.to(view, { x: view.x - (d.vx * 260) / view.s, y: view.y - (d.vy * 260) / view.s, duration: 0.7, ease: 'power3.out', onUpdate: wake, onComplete: back });
  };
  stage.addEventListener('pointerup', (e) => endDrag(e, false));
  stage.addEventListener('pointercancel', (e) => endDrag(e, true));
  stage.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !drag) hot(null); });
  stage.addEventListener('wheel', (e) => {
    if (inside_ || Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.2) return;
    e.preventDefault();
    const L = limits(view.s);
    view.x = clamp(view.x + e.deltaX / view.s, Math.min(L.x0, view.x), Math.max(L.x1, view.x));
    wake();
  }, { passive: false });

  // ---------------------------------------------------------------- going in, and coming back out

  let inside_ = null, float = null, flight = null, was = null;
  const fly = (t, dur, ease, each, done) => {
    const from = { ...view }, s = { p: 0 }, lz = Math.log(t.s / from.s);
    flight = gsap.to(s, {
      p: 1, duration: dur, ease,
      onUpdate: () => {
        const z = from.s * Math.exp(lz * s.p), k = Math.abs(lz) > 0.05 ? (1 / z - 1 / from.s) / (1 / t.s - 1 / from.s) : s.p;
        view.s = z; view.x = from.x + (t.x - from.x) * k; view.y = from.y + (t.y - from.y) * k;
        each?.(s.p);
        draw();
      },
      onComplete: done,
    });
  };
  function enter(q) {
    if (inside_ || flight) return;
    glide?.kill(); settle?.kill();
    inside_ = q || 'all';
    was = { ...view };
    hot(null);
    host.classList.add('is-going');
    live.textContent = q ? `${q.a.name}: ${q.n} pieces` : `Every piece, ${every.length} in all`;
    const land = () => {
      inner.hidden = false;
      inner.style.opacity = '0';
      float = createFloat(inner, {
        ...opts, only: q ? q.a.id : null,
        heading: q ? `The ${DOTS ? 'land' : 'district'} of <em>${q.a.name.toLowerCase()}.</em>` : 'Every <em>piece.</em>',
        total: q ? `${q.n} pieces by ${q.artists.length} artists` : total,
        lead: 'Drag to look round. Open any piece to meet its maker.',
        back: { label: 'The world', go: leave },
      });
      if (!float) { inner.hidden = true; inside_ = null; flight = null; host.classList.remove('is-going'); stage.style.opacity = '1'; return; }
      host.classList.add('is-inside');
      if (reduced || !gsap) { inner.style.opacity = '1'; flight = null; }
      else gsap.to(inner, { opacity: 1, duration: 0.55, ease: 'power2.out', onComplete: () => { flight = null; } });
      refresh?.();
    };
    if (reduced || !gsap) { land(); return; }
    // the flight down: into the land or district, the rest falling away as it fills the screen
    const t = q ? { s: Math.min(safe.r - safe.l, safe.b - safe.t) / (DOTS ? 180 : 150), x: q.x, y: q.y } : { s: view.s * 2.4, x: view.x, y: view.y };
    fly(t, 0.95, 'power3.in', (p) => { stage.style.opacity = String(1 - Math.max(0, (p - 0.55) / 0.45)); }, land);
  }
  function leave() {
    if (!inside_ || (flight && flight.isActive?.())) return;
    const q = inside_;
    const done = () => {
      float?.destroy();
      float = null;
      inner.hidden = true;
      inside_ = null;
      host.classList.remove('is-inside', 'is-going');
      live.textContent = DOTS ? 'The world of artists' : 'The city of artists';
      refresh?.();
    };
    stage.style.opacity = '0';
    host.classList.remove('is-inside');
    if (reduced || !gsap) { Object.assign(view, was || home()); stage.style.opacity = '1'; done(); draw(); return; }
    flight = gsap.to(inner, {
      opacity: 0, duration: 0.3, ease: 'power2.in',
      onComplete: () => {
        done();
        fly(was || home(), 0.9, 'power3.out', (p) => { stage.style.opacity = String(Math.min(1, p / 0.4)); }, () => { flight = null; stage.style.opacity = '1'; });
      },
    });
    void q;
  }
  allBtn.addEventListener('click', () => enter(null));
  const onEsc = (e) => {
    if (e.key !== 'Escape' || !inside_ || document.documentElement.classList.contains('cc-open')) return;
    if (float?.view) return;
    const r = host.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    leave();
  };
  addEventListener('keydown', onEsc);

  // ---------------------------------------------------------------- arriving, and the screen changing

  function layout(force = false) {
    const wasK = planK, wasW = W, wasH = H;
    size();
    const k = clamp((safe.r - safe.l) / Math.max(1, safe.b - safe.t), 0.5, 2.4);
    if (force || !planK || Math.abs(k - wasK) / wasK > 0.08) build();
    else if (W !== wasW || H !== wasH) sFit = Math.min((safe.r - safe.l) / (B.x1 - B.x0), (safe.b - safe.t) / (B.y1 - B.y0));
    if (!inside_) Object.assign(view, home());
    draw();
    float?.layout();
  }
  layout(true);
  Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => { layout(true); refresh?.(); });
  // the first time it is seen it settles from a little further out
  if ('IntersectionObserver' in window && !reduced && gsap) {
    new IntersectionObserver(([e], ob) => {
      if (!e.isIntersecting) return;
      ob.disconnect();
      if (inside_) return;
      const t = home();
      Object.assign(view, { ...t, s: t.s * 0.84 });
      stage.style.opacity = '0';
      gsap.to(stage, { opacity: 1, duration: 1.1, ease: 'power2.out' });
      gsap.to(view, { s: t.s, duration: 1.8, ease: 'power2.out', onUpdate: wake });
    }, { threshold: 0.4 }).observe(host);
  }
  refresh?.();

  const api = {
    home: (pc) => float?.home(pc) || null,
    layout: () => layout(false),
    select: (id) => { const q = regions.find((r) => r.a.id === id); if (q) enter(q); },
    get view() { return inside_ && inside_ !== 'all' ? inside_.a.id : null; },
    order: every, head, sayOf: (pc) => `${pc.w.title} · ${pc.p.name}`,
    tiles: [], chapters: [], deck: [], deal() {}, arrive: arriveHead,
  };
  if (opts.local) {
    (window.__atlas ||= {})[style] = {
      regions, view, city: () => city, enter: (id) => enter(id ? regions.find((r) => r.a.id === id) : null), leave,
      hot: (id) => hot(id ? regions.find((r) => r.a.id === id) : null), layout, draw, B: () => B, safe: () => safe,
      get inside() { return inside_; }, get float() { return float; },
    };
  }
  return api;
}
