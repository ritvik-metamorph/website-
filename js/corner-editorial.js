// The Creative Corner's gallery, set as a magazine sets its pages (23 Nov; a variant for the client,
// creative.html?corner=editorial; js/corner.js, css/main.css "the gallery, set as pages").
// The user: a still layout, as the wall was, "but I just don't want it… everything in symmetrical way": a 16:9 film over
// about 40% of the screen with pieces to its right, then a big horizontal banner, then pieces again; "not monotonous".
// - The pieces are set in spreads, each composed differently, one after another down the page: the film large on one
//   side with rows of pieces beside it, the two sides ending level; a banner, one wide piece across the page; a tall
//   piece large on the other side with three rows beside it; a plain row; a landscape piece the other way round; and so
//   on, the large piece changing sides. The gap is the same everywhere, so it stays one wall, only no longer even.
// - Every piece at its own shape, never cropped: a spread is solved, not cut (how wide the large piece must be for both
//   sides to end level, from the shapes of the pieces in its rows; of the ways of filling the rows, the one nearest the
//   width wanted). The wide pieces are kept for the banners and the large places, where a wide shape belongs.
// - The film is the month's piece moving (js/walk-film.js, the placeholder drawn in code): silent, looping, inline,
//   playing only while it is on the screen; not on its own for a visitor who asks for less motion or to save data; its
//   sound in the room's own controls. No captions: title, maker and domain beside the pointer, as on the wall.
// - The filter, held at the top as on the wall: a domain sets its own pages from its own pieces.
// - On a phone each spread stacks: the large piece across the screen, then its rows, two to a row.

import { makeFilm } from './walk-film.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const isNarrow = (W, H) => W <= H || (W < 900 && H > 520);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const shuffle = (list, seed) => {
  const r = rng(seed), a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const DAY = Math.floor(Date.now() / 864e5);
const IW = '/corner/insomniac/';
const ratioOf = (pc) => pc.ratio || 0.8;
// (while the studio's designs stand in, one design hangs on several pieces: a picture is kept a dozen places from its
// twin, as on the wall)
const spaced = (list, k = 12) => {
  const left = list.slice(), out = [], img = (pc) => pc.w.image || pc.key;
  while (left.length) {
    const near = new Set(out.slice(-k).map(img));
    let i = left.findIndex((pc) => !near.has(img(pc)));
    if (i < 0) { const last = (pc) => out.map(img).lastIndexOf(img(pc)); i = left.reduce((b, pc, j) => (last(pc) < last(left[b]) ? j : b), 0); }
    out.push(left.splice(i, 1)[0]);
  }
  return out;
};

// the kinds of shape a large place asks for
const WANT = {
  wide: (r) => r >= 1.5,
  land: (r) => r >= 1.12,
  square: (r) => r >= 0.9 && r < 1.12,
  tall: (r) => r < 0.66,
  port: (r) => r >= 0.66 && r < 0.9,
};
// the run of spreads after the first two (the film and its rows, then a banner): the large piece changing sides and shape
const RUN = [
  { t: 'feature', side: 'right', want: 'tall', target: 0.27 },
  { t: 'row', n: 4 },
  { t: 'feature', side: 'left', want: 'land', target: 0.42 },
  { t: 'banner' },
  { t: 'row', n: 5 },
  { t: 'feature', side: 'right', want: 'square', target: 0.34 },
  { t: 'row', n: 3 },
  { t: 'feature', side: 'left', want: 'port', target: 0.3 },
  { t: 'banner' },
];

// the pages: from the pieces in order (the film's piece first, if it is among them), the width of the page and the
// screen's height, every spread laid out to the pixel; each block: { kind, h, items: [{ pc, film, x, y, w, h }] }
function compose(list, W, VH, narrow, filmPc) {
  const G = narrow ? 8 : 14;
  const pool = list.filter((pc) => pc !== filmPc);
  const blocks = [];
  const take = (want) => {
    if (!pool.length) return null;
    let i = want ? pool.findIndex((pc) => WANT[want](ratioOf(pc))) : 0;
    if (i < 0) i = 0;
    return pool.splice(i, 1)[0];
  };
  // a row of pieces at one height across a width (never taller than cap: a short last row keeps its size)
  const justify = (row, x0, y0, width, cap = Infinity) => {
    const R = row.reduce((s, pc) => s + ratioOf(pc), 0);
    const h = Math.min(cap, (width - G * (row.length - 1)) / R);
    let x = x0;
    const items = row.map((pc) => { const w = h * ratioOf(pc), it = { pc, x, y: y0, w, h }; x += w + G; return it; });
    return { items, h };
  };
  const rowCap = () => (narrow ? W * 0.9 : Math.min(W * 0.36, VH * 0.62));
  function row(n) {
    const r = pool.splice(0, Math.min(n, pool.length));
    if (!r.length) return;
    const { items, h } = justify(r, 0, 0, W, rowCap());
    blocks.push({ kind: 'row', h, items });
  }
  // one wide piece across the page, as large as the screen allows; without one left, a band of pieces at one height
  function banner() {
    const i = pool.findIndex((pc) => ratioOf(pc) >= 1.5) >= 0 ? pool.findIndex((pc) => ratioOf(pc) >= 1.5) : pool.findIndex((pc) => ratioOf(pc) >= 1.12);
    if (i < 0) { row(narrow ? 3 : 6); return; }
    const pc = pool.splice(i, 1)[0], r = ratioOf(pc);
    let w = W, h = W / r;
    const cap = VH * (narrow ? 0.6 : 0.84);
    if (h > cap) { h = cap; w = h * r; }
    blocks.push({ kind: 'banner', h, items: [{ pc, x: (W - w) / 2, y: 0, w, h }] });
  }
  // a large piece on one side, rows beside it, both sides ending level: of the ways of filling two or three rows with
  // two to four pieces each (to six beside a wide one), the one that makes the large piece nearest the width wanted
  function feature(pc, film, side, target) {
    const fr = film ? 16 / 9 : ratioOf(pc);
    // (on a phone a wide piece goes across the screen with its rows under it; a taller one keeps a small spread: the
    // piece at about three fifths of the width, a column of one or two beside it)
    if (narrow && fr >= 1.3) {
      const h = W / fr;
      blocks.push({ kind: 'feature', h, items: [{ pc, film, x: 0, y: 0, w: W, h }] });
      for (let k = 0; k < 2 && pool.length; k++) row(2);
      return;
    }
    let best = null;
    const tryRows = (ns) => {
      const need = ns.reduce((s, n) => s + n, 0);
      if (need > pool.length) return;
      let at = 0, A = 0, C = G * (ns.length - 1);
      const rows = ns.map((n) => { const r = pool.slice(at, at + n); at += n; return r; });
      rows.forEach((r, j) => { const R = r.reduce((s, q) => s + ratioOf(q), 0); A += 1 / R; C += (W - G - G * (ns[j] - 1)) / R; });
      const wf = C / (1 / fr + A);
      if (wf < W * (narrow ? 0.4 : 0.18) || wf > W * (narrow ? 0.78 : 0.62)) return;
      // (rows neither thin strips nor taller than the screen)
      const hf = wf / fr, ws = W - wf - G;
      const hs = rows.map((r, j) => (ws - G * (ns[j] - 1)) / r.reduce((s, q) => s + ratioOf(q), 0));
      const odd = hs.reduce((s, h) => s + (h < VH * (narrow ? 0.09 : 0.16) ? 1 : 0) + (h > VH * 0.7 ? 1 : 0), 0);
      const score = Math.abs(wf / W - target) + odd * 0.2 + (hf > VH * 0.95 ? 0.3 : 0);
      if (!best || score < best.score) best = { score, ns, wf, rows };
    };
    // (beside a wide piece the rows may run longer: a wide piece is short for its width)
    const ns = narrow ? [1, 2] : fr >= 1.3 ? [2, 3, 4, 5, 6] : [2, 3, 4];
    if (narrow) target = 0.6;
    for (const a of ns) for (const b of ns) { tryRows([a, b]); for (const c of ns) tryRows([a, b, c]); }
    if (!best) {
      // (too few pieces left to set beside it: the large piece alone, at the width wanted)
      const w = Math.min(W, W * Math.max(target, 0.36)), h = w / fr;
      blocks.push({ kind: 'feature', h, items: [{ pc, film, x: side === 'left' ? 0 : W - w, y: 0, w, h }] });
      return;
    }
    pool.splice(0, best.ns.reduce((s, n) => s + n, 0));
    const { wf, rows } = best, hf = wf / fr, ws = W - wf - G, xs = side === 'left' ? wf + G : 0;
    const items = [{ pc, film, x: side === 'left' ? 0 : W - wf, y: 0, w: wf, h: hf }];
    let y = 0;
    rows.forEach((r) => { const j = justify(r, xs, y, ws); items.push(...j.items); y += j.h + G; });
    blocks.push({ kind: 'feature', h: hf, items });
  }

  // the first spread: the film large on the left with its rows; then a banner; then the run, round and round
  if (filmPc) feature(filmPc, true, 'left', 0.4);
  else { const pc = take('wide') || take('land'); if (pc) feature(pc, false, 'left', 0.4); }
  if (pool.length) banner();
  for (let s = 0; pool.length && s < 400; s++) {
    const step = RUN[s % RUN.length];
    if (step.t === 'row') row(narrow ? (step.n > 3 ? 3 : 2) : step.n);
    else if (step.t === 'banner') banner();
    else if (pool.length >= (narrow ? 1 : 5)) { const pc = take(step.want); feature(pc, false, step.side, step.target); }
    else row(pool.length);
  }
  return { blocks, G };
}

export function createEditorial(host, opts) {
  const { ARTS, COLOR, ofDomain, art, open, reduced, total, refresh, lenis, picks = [] } = opts;
  host.classList.add('is-on', 'is-edit');
  const io = 'IntersectionObserver' in window;

  // ---------------------------------------------------------------- the heading and the filter (as on the wall)

  const head = el('header', 'cw-head');
  const title = el('h2', 'cw-title');
  title.id = 'cw-title';
  title.innerHTML = '<span class="cw-l1"><span>Artists in the middle of <em>becoming.</em></span></span>';
  const meta = el('p', 'cw-meta');
  meta.innerHTML = `<span>${total}</span><span>Open any piece to meet the person who made it.</span>`;
  head.append(title, meta);
  const arriveHead = () => head.classList.add('is-in');
  if (io && !reduced) new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { arriveHead(); ob.disconnect(); } }, { threshold: 0.2 }).observe(head);
  else arriveHead();

  const order = spaced(shuffle(ARTS.flatMap((a) => ofDomain(a)), DAY));
  const doms = ARTS.filter((a) => order.some((pc) => pc.p.art === a.id)).sort((a, b) => a.name.localeCompare(b.name));
  const nameOf = (pc) => ARTS.find((a) => a.id === pc.p.art)?.name || '';
  const sayOf = (pc) => `${pc.w.title} · ${pc.p.name} · ${nameOf(pc)}`;
  const bar = el('div', 'cw-filter');
  const chipsEl = el('div', 'cw-chips');
  chipsEl.setAttribute('role', 'group');
  chipsEl.setAttribute('aria-label', 'Show work from');
  let view = null;
  const chip = (label, n, id) => {
    const b = el('button', 'cw-chip');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(id === null));
    if (id) { const i = el('i'); i.style.background = lift(COLOR?.[id] || '#888', 0.35); i.setAttribute('aria-hidden', 'true'); b.append(i); }
    b.append(el('span', 'cw-chip-t', label), el('span', 'cw-chip-n', String(n)));
    b.addEventListener('click', () => select(id !== null && view === id ? null : id));
    chipsEl.append(b);
    return { b, id };
  };
  const chips = [chip('All', order.length, null), ...doms.map((a) => chip(a.name, order.filter((pc) => pc.p.art === a.id).length, a.id))];
  bar.append(chipsEl);
  const grid = el('div', 'ce-grid');
  const live = el('p', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  host.append(head, bar, grid, live);
  const say = el('p', 'cw-say');
  say.setAttribute('aria-hidden', 'true');
  document.body.append(say);

  // ---------------------------------------------------------------- the film: the month's piece, moving

  const monthPick = picks.find((q) => q.kind === 'month') || picks.find((q) => /month/i.test(q.honour || '')) || picks[picks.length - 1];
  const filmPc = monthPick?.pc || null;
  const autoplay = !reduced && !(navigator.connection && navigator.connection.saveData);
  const film = filmPc ? makeFilm({ ratio: 16 / 9 }) : null;

  // ---------------------------------------------------------------- setting the pages

  const boxes = new Map(); // pc.key → { b, img, video }
  let reveal = null, filmIO = null, W = 0, narrowNow = false;
  const urlFor = (pc, w) => Promise.resolve(art(pc, w)).then((u) => (u.includes(IW) && w <= 700 ? u.replace(IW, `${IW}mid/`) : u));
  function set() {
    const r = grid.getBoundingClientRect(), pad = parseFloat(getComputedStyle(grid).paddingLeft) || 0;
    W = Math.max(200, Math.round(r.width - pad * 2));
    narrowNow = isNarrow(innerWidth, innerHeight);
    const list = view ? order.filter((pc) => pc.p.art === view) : order;
    const fp = filmPc && list.includes(filmPc) ? filmPc : null;
    const { blocks, G } = compose(list, W, innerHeight, narrowNow, fp);
    reveal?.disconnect();
    filmIO?.disconnect();
    boxes.forEach((x) => { if (x.video) film.detach(x.video); });
    boxes.clear();
    grid.replaceChildren();
    grid.style.setProperty('--ce-gap', `${G}px`);
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (io && !reduced) reveal = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove('is-off'); reveal.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
    blocks.forEach((bk) => {
      const d = el('div', `ce-block ce-${bk.kind}`);
      d.style.height = `${bk.h.toFixed(1)}px`;
      bk.items.forEach((it) => {
        const b = el('button', 'ce-pc');
        b.type = 'button';
        b.style.cssText = `left:${it.x.toFixed(1)}px;top:${it.y.toFixed(1)}px;width:${it.w.toFixed(1)}px;height:${it.h.toFixed(1)}px`;
        b.setAttribute('aria-label', `${it.pc.w.title}, ${it.film ? 'a film' : it.pc.w.kind.toLowerCase()} by ${it.pc.p.name}`);
        const img = el('img');
        img.alt = '';
        img.decoding = 'async';
        img.loading = 'lazy';
        const box = { b, img, video: null, pc: it.pc, film: !!it.film };
        if (it.film) {
          // the film: its first frame as the still (what a refused start leaves), the moving picture over it
          b.classList.add('is-film');
          img.src = film.poster() || '';
          b.append(img);
          if (autoplay) {
            const v = el('video');
            v.setAttribute('aria-hidden', 'true');
            b.append(v);
            box.video = v;
          }
        } else {
          b.append(img);
          urlFor(it.pc, it.w * dpr).then((u) => { img.src = u; });
        }
        b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') showSay(it.pc, e.clientX, e.clientY); });
        b.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') showSay(it.pc, e.clientX, e.clientY); });
        b.addEventListener('pointerleave', hideSay);
        b.addEventListener('click', () => {
          hideSay();
          const seq = view ? order.filter((pc) => pc.p.art === view) : order;
          open(it.pc, { art: b, img, b }, seq, it.film ? film : undefined);
        });
        if (reveal) { b.classList.add('is-off'); reveal.observe(b); }
        boxes.set(it.pc.key, box);
        d.append(b);
      });
      grid.append(d);
    });
    // (the film plays only while it is on the screen)
    const fb = filmPc && boxes.get(filmPc.key);
    if (fb?.video && io) {
      filmIO = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { if (!fb.on) { film.attach(fb.video); fb.on = true; } }
        else if (fb.on) { film.detach(fb.video); fb.on = false; }
      }, { threshold: 0.15 });
      filmIO.observe(fb.b);
    }
    refresh?.();
  }

  function showSay(pc, x, y) {
    say.textContent = sayOf(pc);
    say.classList.add('is-on');
    say.style.transform = `translate(${Math.round(Math.min(x + 16, innerWidth - say.offsetWidth - 12))}px, ${Math.round(Math.min(y + 18, innerHeight - 40))}px)`;
  }
  const hideSay = () => say.classList.remove('is-on');

  // the filter: a domain sets its own pages from its own pieces (the page fades, is set again, and comes back)
  function select(id) {
    view = id;
    chips.forEach((c) => c.b.setAttribute('aria-pressed', String(c.id === id)));
    const n = id ? order.filter((pc) => pc.p.art === id).length : order.length;
    live.textContent = id ? `Showing ${n} pieces of ${nameOf(order.find((pc) => pc.p.art === id)).toLowerCase()}` : `Showing all ${n} pieces`;
    const go = () => {
      set();
      // (the filter stays where it is; the pages start under it)
      const top = grid.getBoundingClientRect().top + scrollY - bar.offsetHeight - 8;
      if (scrollY > top) (lenis?.scrollTo ? lenis.scrollTo(top, { immediate: true }) : scrollTo(0, top));
      requestAnimationFrame(() => grid.classList.remove('is-swap'));
    };
    if (reduced) { go(); return; }
    grid.classList.add('is-swap');
    setTimeout(go, 260);
  }
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || view === null || document.documentElement.classList.contains('cc-open')) return;
    const r = host.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    select(null);
  });

  // set again when the page's width changes (or a phone turns), not on a phone's bar coming and going
  let lastW = 0, lastN = null, t = 0;
  const layout = () => {
    const w = Math.round(grid.getBoundingClientRect().width), n = isNarrow(innerWidth, innerHeight);
    if (w === lastW && n === lastN) return;
    lastW = w; lastN = n;
    set();
  };
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(layout, 160); });
  layout();

  return {
    // where a piece hangs here, to fly from and back to
    home(pc) {
      const x = boxes.get(pc.key);
      if (!x) return null;
      const r = x.b.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight || r.width < 2) return null;
      return { art: x.b, img: x.img, b: x.b };
    },
    layout,
    select,
    get view() { return view; },
    order, head, sayOf,
    tiles: [], chapters: [], deck: [], deal() {}, arrive: arriveHead,
  };
}

// a domain's colour, lifted towards the paper so it reads on the night (as the wall's)
function lift(hex, k = 0.5) {
  const n = parseInt(hex.slice(1), 16), p = [242, 243, 239];
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v + (p[i] - v) * k));
  return `rgb(${c.join(',')})`;
}
