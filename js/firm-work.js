// The portfolio and the sectors on one strip, and the writeups (22 Nov; the client's notes at the end of the Notion:
// "Carousel for portfolio and sectors to be added on intro page" and "Need to adjust a section somewhere, where we post
// our writeups"). Both homes, in the firm under the hero (js/firm.js runs them; the markup is in ink.html and index.html).
//
// - The strip (#work): the sectors are the founder's forty-eight (js/atlas-data.js, fetched as the strip comes near), each
//   a card with its family, its name and its thread from the grid: one crossing for each discipline, a knot in the ink of
//   its force where that discipline decides the sector (the loom, small: the true picture of the sector). A card opens the
//   sector's own page on the loom. The strip drifts slowly while nobody is touching it and comes round without a seam
//   (the cards are there twice, the second set hidden from screen readers); it goes by hand too: drag, swipe, the arrows,
//   the arrow keys. The portfolio is the client's to give (PORTFOLIO): until it comes, its tab says so and its place says
//   it in the client's own words for what is still coming.
// - The writeups (#writeups): WRITEUPS, newest first, as a ledger; until the first, the page's own line says it is coming.

// the client's to give, nothing here is to be invented: { name, sector, line, year, href }
export const PORTFOLIO = [];
// the client's to give: { date: 'yyyy-mm-dd', title, kind, minutes, href }
export const WRITEUPS = [];

// (23 Nov, the user: "put random logos for now in portfolio for preview") PLACEHOLDERS for the preview only, shown while
// PORTFOLIO is empty: invented names and marks drawn here, no real company, no figures. Replace with the client's
// (README, "Placeholders"); once PORTFOLIO has anything, these are never shown.
const PREVIEW = [
  { name: 'Sorvia', sector: 'Fintech', mark: 'arcs', face: 'sans' },
  { name: 'pranta', sector: 'Consumer', mark: 'split', face: 'light' },
  { name: 'Kelvo', sector: 'Mobility', mark: 'rings', face: 'bold' },
  { name: 'Mirava', sector: 'Healthcare', mark: 'diamond', face: 'serif' },
  { name: 'ondra', sector: 'Climate', mark: 'waves', face: 'mono' },
  { name: 'Nuvra', sector: 'Agritech', mark: 'drop', face: 'medium' },
  { name: 'Tessaro', sector: 'Deep tech', mark: 'tri', face: 'sans' },
  { name: 'halcyn', sector: 'Software', mark: 'dome', face: 'light' },
  { name: 'Quillo', sector: 'Education', mark: 'quad', face: 'bold' },
  { name: 'Ambrix', sector: 'AI', mark: 'star', face: 'medium' },
  { name: 'zephyl', sector: 'Logistics', mark: 'slants', face: 'mono' },
  { name: 'Orrin & Co', sector: 'Consumer brands', mark: 'stack', face: 'serif' },
];
// the placeholder marks: plain geometry in one ink, drawn in code (48 by 48)
const MARKS = {
  arcs: '<path d="M8 41a33 33 0 0 1 33-33M16 41a25 25 0 0 1 25-25M24 41a17 17 0 0 1 17-17" fill="none" stroke="currentColor" stroke-width="3.4"/>',
  split: '<circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="3"/><path d="M24 7a17 17 0 0 0 0 34z" fill="currentColor"/>',
  rings: '<circle cx="18" cy="24" r="12" fill="none" stroke="currentColor" stroke-width="3.2"/><circle cx="30" cy="24" r="12" fill="none" stroke="currentColor" stroke-width="3.2"/>',
  diamond: '<path d="M24 5 43 24 24 43 5 24z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M24 5v38L5 24z" fill="currentColor"/>',
  waves: '<path d="M4 15q5-6 10 0t10 0 10 0 10 0M4 25q5-6 10 0t10 0 10 0 10 0M4 35q5-6 10 0t10 0 10 0 10 0" fill="none" stroke="currentColor" stroke-width="3"/>',
  drop: '<path d="M24 4C17 15 11 22 11 30a13 13 0 0 0 26 0c0-8-6-15-13-26z" fill="currentColor"/><path d="M19 31a6 6 0 0 0 6 6" fill="none" stroke="var(--paper)" stroke-width="2.4"/>',
  tri: '<path d="M24 6 43 41H5z" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="31" r="4.2" fill="currentColor"/>',
  dome: '<path d="M7 31a17 17 0 0 1 34 0z" fill="currentColor"/><rect x="7" y="35" width="34" height="4.5" fill="currentColor"/>',
  quad: '<rect x="6" y="6" width="16" height="16" fill="currentColor"/><rect x="26" y="26" width="16" height="16" fill="currentColor"/><path d="M26 22a16 16 0 0 1 16-16v16z" fill="currentColor"/><path d="M7.5 27.5h13v13A13 13 0 0 1 7.5 27.5z" fill="none" stroke="currentColor" stroke-width="3"/>',
  star: '<path d="M24 4c2 12 8 18 20 20-12 2-18 8-20 20-2-12-8-18-20-20 12-2 18-8 20-20z" fill="currentColor"/>',
  slants: '<path d="M6 41 17 7h6L12 41zM17 41 28 7h6L23 41zM28 41 39 7h6L34 41z" fill="currentColor"/>',
  stack: '<rect x="5" y="9" width="28" height="7" fill="currentColor"/><rect x="10" y="20.5" width="28" height="7" fill="currentColor"/><rect x="15" y="32" width="28" height="7" fill="currentColor"/>',
};
const PF = PORTFOLIO.length ? PORTFOLIO : PREVIEW;
const previewing = !PORTFOLIO.length;

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export function setupWork({ reduced, local } = {}) {
  const sec = $('#work.ow');
  if (!sec) return null;
  const track = $('.ow-track', sec), none = $('.ow-none', sec), bar = $('.ow-bar i', sec), tabs = $$('.ow-tab', sec);
  let A = null, show = PF.length ? 'portfolio' : 'sectors';
  let set = 0, pos = 0, lastSet = -1, inView = false, hovering = false, focused = false, heldUntil = 0;

  // ---- the cards
  const sectorCard = (s, i, knots) => {
    const a = el('a', 'ow-card');
    a.href = `sectors.html#${s.id}`;
    const fam = A.families[s.fam] || '';
    const n = knots.size;
    const says = `${n} ${n === 1 ? 'discipline decides' : 'disciplines decide'} it`;
    a.setAttribute('aria-label', `${s.name}, ${fam}: ${says}`);
    const k = el('span', 'ow-k');
    k.append(el('span', 'ow-n', String(i + 1).padStart(2, '0')), el('span', 'ow-fam', fam));
    // its thread: one crossing for each discipline, in the atlas's order; a knot where one decides it
    const th = el('span', 'ow-thread');
    A.disciplines.forEach((d) => {
      const c = el('i');
      const f = knots.get(d.id);
      if (f) { c.className = 'is-k'; c.style.setProperty('--c', `var(--f-${f})`); }
      th.append(c);
    });
    a.append(k, el('span', 'ow-name', s.name), th, el('span', 'ow-says', says));
    return a;
  };
  const portfolioCard = (p) => {
    const a = el(p.href ? 'a' : 'div', 'ow-card ow-pf');
    if (p.href) a.href = p.href;
    const k = el('span', 'ow-k');
    k.append(el('span', 'ow-n', p.year ? String(p.year) : ''), el('span', 'ow-fam', p.sector || ''));
    a.append(k, el('span', 'ow-name', p.name), el('span', 'ow-says', p.line || ''));
    return a;
  };

  // a placeholder logo for the preview: its sector, then the mark and the name set as a logo would be
  const logoCard = (p) => {
    const a = el('div', 'ow-card ow-pf ow-logo');
    a.setAttribute('role', 'img');
    a.setAttribute('aria-label', `${p.name}, ${p.sector}: a placeholder logo`);
    const k = el('span', 'ow-k');
    k.append(el('span', 'ow-fam', p.sector), el('span', 'ow-n', ''));
    const m = el('span', 'ow-mark');
    m.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${MARKS[p.mark] || ''}</svg>`;
    const w = el('span', 'ow-word', p.name);
    w.dataset.face = p.face;
    m.append(w);
    a.append(k, m);
    return a;
  };
  // (while previewing, the portfolio's tab counts the placeholders rather than saying "To come")
  if (previewing) { const n = $('#ow-t-portfolio .ow-tab-n', sec); if (n) n.textContent = String(PF.length).padStart(2, '0'); }

  const build = () => {
    track.textContent = '';
    set = 0; pos = 0; lastSet = -1;
    let cards = [];
    if (show === 'sectors') {
      if (!A) return;
      const knots = new Map(A.sectors.map((s) => [s.id, new Map()]));
      A.disciplines.forEach((d) => d.links.forEach((l) => knots.get(l.s)?.set(d.id, l.f)));
      cards = A.sectors.map((s, i) => sectorCard(s, i, knots.get(s.id)));
    } else cards = previewing ? PF.map(logoCard) : PORTFOLIO.map(portfolioCard);
    const empty = !cards.length;
    sec.classList.toggle('is-empty', empty);
    none.hidden = !empty;
    track.hidden = empty;
    if (empty) return;
    track.append(...cards);
    // the second set, for coming round without a seam
    cards.forEach((c) => {
      const d = c.cloneNode(true);
      d.setAttribute('aria-hidden', 'true');
      d.tabIndex = -1;
      d.classList.add('is-again');
      track.append(d);
    });
    requestAnimationFrame(measure);
  };
  const measure = () => {
    const first = track.querySelector('.ow-card'), again = track.querySelector('.ow-card.is-again');
    set = first && again ? again.offsetLeft - first.offsetLeft : 0;
    progress();
  };
  const wrap = () => {
    if (!set) return;
    if (track.scrollLeft >= set) track.scrollLeft -= set;
    else if (track.scrollLeft <= 0 && pos < 0) track.scrollLeft += set;
  };
  const progress = () => {
    if (!set || !bar) return;
    const f = (track.scrollLeft % set) / set, w = Math.min(1, track.clientWidth / set);
    bar.style.width = `${(w * 100).toFixed(2)}%`;
    bar.style.transform = `translateX(${((f / w) * 100).toFixed(2)}%)`;
  };
  track.addEventListener('scroll', () => { wrap(); progress(); }, { passive: true });

  // ---- the tabs
  const choose = (what) => {
    show = what;
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.show === what)));
    track.setAttribute('aria-labelledby', `ow-t-${what}`);
    sec.classList.toggle('is-portfolio', what === 'portfolio');
    build();
  };
  tabs.forEach((t) => t.addEventListener('click', () => choose(t.dataset.show)));
  sec.classList.toggle('is-portfolio', show === 'portfolio');
  tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.show === show)));

  // ---- by hand: the arrows, the keys, a drag with the mouse (a finger swipes it natively)
  const cardW = () => (track.querySelector('.ow-card')?.offsetWidth || 300);
  const step = (dir) => {
    if (!set) return;
    heldUntil = performance.now() + 4000;
    if (dir < 0 && track.scrollLeft < cardW()) track.scrollLeft += set;
    track.scrollBy({ left: dir * cardW(), behavior: reduced ? 'auto' : 'smooth' });
  };
  $$('.ow-arrow', sec).forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.step))));
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); }
  });
  let drag = null;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, left: track.scrollLeft, moved: false, id: e.pointerId };
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; track.classList.add('is-dragging'); track.setPointerCapture?.(drag.id); }
    if (drag.moved) { track.scrollLeft = drag.left - dx; heldUntil = performance.now() + 2500; }
  });
  addEventListener('pointerup', () => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    track.classList.remove('is-dragging');
    // (a drag is not a click on the card it ended over)
    if (moved) track.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); }, { capture: true, once: true });
  });
  track.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
  track.addEventListener('pointerleave', () => { hovering = false; });
  track.addEventListener('touchstart', () => { heldUntil = performance.now() + 3500; }, { passive: true });
  // (only a keyboard's focus holds it: a click on a tab or an arrow leaves it moving)
  sec.addEventListener('focusin', (e) => { focused = e.target.matches?.(':focus-visible') ?? false; });
  sec.addEventListener('focusout', () => { focused = false; });

  // ---- the drift (23 Nov, the user: "keep it automatically moving horizontally"): always going while it is seen; under
  // the pointer it slows to a crawl rather than stopping, so a card can still be read and clicked; a drag, a swipe or an
  // arrow holds it a moment and it goes on from where it was left (never with reduced motion)
  const SPEED = 38; // px a second
  let then = 0, speed = 0;
  const tick = (now) => {
    const dt = Math.min(0.05, (now - (then || now)) / 1000);
    then = now;
    const want = !reduced && inView && set && !focused && !drag && now > heldUntil && !document.hidden ? (hovering ? 0.18 : 1) : 0;
    speed += (want - speed) * Math.min(1, dt * 2.5);
    if (set && speed > 0.003) {
      // (if the visitor moved it, or it was held, carry on from where it is)
      if (lastSet < 0 || Math.abs(track.scrollLeft - lastSet) > 2) pos = track.scrollLeft;
      pos += SPEED * speed * dt;
      if (pos >= set) pos -= set;
      track.scrollLeft = pos;
      lastSet = track.scrollLeft;
    } else lastSet = -1;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  // ---- the founder's grid, fetched as the strip comes near
  const load = () => {
    if (A) return Promise.resolve();
    return import('./atlas-data.js').then((m) => { A = m.ATLAS; if (show === 'sectors') build(); });
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    inView = e.isIntersecting;
    if (e.isIntersecting) load();
  }), { rootMargin: '600px 0px' });
  io.observe(sec);
  addEventListener('resize', () => requestAnimationFrame(measure));
  if (show === 'portfolio') build();

  const handle = { load, build, choose, step, get set() { return set; }, seen(v = true) { inView = v; } };
  if (local) window.__work = handle;
  return handle;
}

// ---- the writeups, newest first
export function setupWriteups() {
  const list = $('[data-writeups]');
  if (!list || !WRITEUPS.length) return;
  const when = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  list.textContent = '';
  [...WRITEUPS].sort((a, b) => String(b.date).localeCompare(String(a.date))).forEach((w) => {
    const li = el('li', 'on-row');
    const a = el(w.href ? 'a' : 'div', 'on-go');
    if (w.href) a.href = w.href;
    a.append(el('span', 'on-when', when(w.date)), el('span', 'on-t', w.title), el('span', 'on-kind', [w.kind, w.minutes ? `${w.minutes} min` : ''].filter(Boolean).join(' · ')));
    li.append(a);
    list.append(li);
  });
}
