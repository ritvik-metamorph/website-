// A sector's full page (26 Dec 2026): the frame every one of them shares, first used for Rocket and propulsion
// (sector-rockets.html, js/sector-rockets.js). The client's file for a sector is an atlas: nine sections, dozens of tables.
// Here each section is a chapter of about a screen, with its finding, its figure and something to do; all the rest is kept in
// papers, sheets that open over the page, so nothing the client sent is lost and the scroll stays short and never stops.
// One object, made for the sector, stands behind the page from the first chapter to the last and changes with the scroll.
// (26 Dec, later; the user: "text arrangement, format badia krde… less boring", with six boards of tiles as the taste) Each chapter
// is a board of tiles set by hand, twelve columns wide, with openings left in it, and the object is seen through the openings: it
// passes behind the board from one to the next, cut by the tiles' edges, and no word ever lies on it.
//
// What a sector brings:
//   chapters: [{ id, tab, h, tone: 'night' | 'mist', ground: [top, bottom], lead, body(el, page), papers: [{ id, title, n, blocks }] }]
//   anchors(phone): where the object stands as each chapter passes: [{ ch, at, pose }] (pose a set of numbers, or a function of time;
//     at: how far down the chapter, or down el inside it, that comes to the middle of the screen, or to seat; plus: screens further;
//     win: the opening it is seen through, by name; its x is then counted from the middle of that opening)
//   draw(pose, time), busy(pose): the object itself; true while it moves by itself
// The words of a block are the client's; a block says what it is: text, lead, note, h, list, points, steps, table, bars, time, mount.

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14L14 2M4 2h10v10"/></svg>';
const out = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>`;
// a chapter's board, a tile on it (so many of its twelve columns; m: so many on a phone), and an opening the object is seen through
export const board = (col, cls = '') => { const b = el('div', `sa-board ${cls}`); col.append(b); return b; };
export const tile = (b, span, cls = '', html = '', m = 12) => { const t = el('div', `sa-t ${cls}`, html); t.style.cssText = `--s:${span};--m:${m}`; b.append(t); return t; };
export const win = (b, span, name) => { const w = el('div', 'sa-win'); w.dataset.win = name; w.style.cssText = `--s:${span};--m:12`; b.append(w); return w; };
export const link = (href, text) => (/^https:\/\//.test(href) ? out(href, text) : esc(text));

// ---------------------------------------------------------------- what a paper is made of
const BLOCK = {
  text: (b) => el('div', 'sa-p', [].concat(b.html).map((t) => `<p>${t}</p>`).join('')),
  lead: (b) => el('p', 'sa-p-lead', b.html),
  note: (b) => el('p', 'sa-p-note', b.html),
  h: (b) => el('h3', 'sa-p-h', b.html),
  // [name, what about it, a quiet line under the name, links]
  list: (b) => el('dl', `sa-p-list${b.wide ? ' is-wide' : ''}`, b.items.map(([t, d, m, ls]) => `<div><dt>${t}${m ? `<span>${m}</span>` : ''}</dt><dd>${d}${ls?.length ? `<span class="sa-p-links">${ls.join('')}</span>` : ''}</dd></div>`).join('')),
  points: (b) => el('ul', 'sa-p-points', b.items.map((t) => `<li>${t}</li>`).join('')),
  steps: (b) => el('ol', 'sa-p-points is-steps', b.items.map((t) => `<li>${t}</li>`).join('')),
  table: (b) => {
    const c = b.html ? (x) => x : esc;
    const w = el('div', 'sa-p-scroll');
    w.innerHTML = `<table class="sa-p-table"${b.cols ? ` style="--w0:${b.cols}"` : ''}><thead><tr>${b.head.map((h) => `<th scope="col">${c(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((x, i) => `<${i ? 'td' : 'th scope="row"'} data-l="${esc(b.head[i])}"${b.head.length > r.length && i === r.length - 1 ? ` colspan="${b.head.length - i}"` : ''}>${c(x)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</tbody></table>`;
    return w;
  },
  // rows: [name, value, kind]
  bars: (b) => {
    const s = b.scale || ((v) => v), max = Math.max(...b.rows.map((r) => s(r[1])));
    const f = el('figure', 'sa-p-bars');
    f.innerHTML = `${b.title ? `<figcaption>${b.title}</figcaption>` : ''}${b.rows.map((r) => `<div class="sa-bar${r[2] ? ` is-${r[2]}` : ''}"><span>${esc(r[0])}</span><i><b style="width:${Math.max(0.6, (s(r[1]) / max) * 100).toFixed(2)}%"></b></i><em>${esc(b.fmt ? b.fmt(r[1]) : r[1])}</em></div>`).join('')}${b.note ? `<p class="sa-p-note">${b.note}</p>` : ''}`;
    return f;
  },
  // rows: [when, what, big]
  time: (b) => el('ol', 'sa-p-time', b.rows.map((r) => `<li${r[2] === 'big' ? ' class="is-big"' : ''}><time>${esc(r[0])}</time><span>${esc(r[1])}</span></li>`).join('')),
  two: (b) => { const w = el('div', 'sa-p-two'); b.sides.forEach((s) => { const d = el('div'); s.forEach((x) => d.append(block(x))); w.append(d); }); return w; },
  mount: (b, page) => { const d = el('div', `sa-p-mount ${b.cls || ''}`); b.fn(d, page); return d; },
};
const block = (b, page) => BLOCK[b.k](b, page);

// ---------------------------------------------------------------- the page
export function sectorPage({ main, chapters, anchors, draw, busy, turnable, boot }) {
  const { gsap } = window;
  const root = document.documentElement;
  const stage = $('.sa-stage', main), open = $('.sa-open', main), canvas = $('canvas', stage);
  const page = { chapters: {}, time: 0, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches };

  // ---- the chapters, each a section with its own ground's tone
  const all = [], doors = [];
  chapters.forEach((c, i) => {
    const s = el('section', `sa-ch is-${c.tone}`);
    s.id = c.id;
    s.setAttribute('aria-labelledby', `h-${c.id}`);
    s.style.setProperty('--g', c.ground[0]); s.style.setProperty('--g1', c.ground[1]);
    const col = el('div', 'sa-col'), head = el('div', 'sa-head');
    head.append(Object.assign(el('h2', 'sa-h', c.h), { id: `h-${c.id}` }));
    $('.sa-h', head).dataset.turn = '';
    if (c.lead) head.append(el('div', 'sa-t sa-say', `<p>${c.lead}</p>`));
    col.append(head);
    s.append(col);
    c.body?.(col, page);
    if (c.papers?.length) {
      // (each paper is a door with the sheet itself showing behind it, small: what is drawn there is what opens)
      const n = c.papers.length, ul = el('ul', `sa-doors${n === 1 ? ' is-one' : ''}`);
      ul.style.setProperty('--per', n > 6 ? Math.ceil(n / 2) : n);
      c.papers.forEach((p) => {
        const li = el('li'), b = el('button', '', `<span>${p.title}</span>${p.n ? `<em>${p.n}</em>` : ''}${ARROW}`);
        doors.push([li, p]);
        b.type = 'button';
        b.dataset.paper = `${c.id}/${p.id}`;
        b.setAttribute('aria-haspopup', 'dialog');
        li.append(b); ul.append(li);
      });
      col.append(ul);
    }
    c.after?.(col, page);
    main.append(s);
    page.chapters[c.id] = s;
    all.push({ ...c, el: s, i });
  });

  // (what every page shares, js/site.js: started only now, so the headings that turn and the foot find the chapters there)
  const { lenis, register, reduced, local } = boot();
  page.reduced = reduced; page.lenis = lenis;

  all.forEach((c, i) => { if (c.tone === 'night' && all[i + 1]?.tone === 'mist') { c.turns = true; c.el.classList.add('is-last-dark'); } });

  // ---------------------------------------------------------------- the ground: one long light from the first screen to the last
  let stops = [], mainTop = 0;
  const hex = (h) => (h[0] === '#' ? [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)) : h.match(/\d+/g).map(Number)); // (the foot, js/mothermap.js, reads data-end as rgb())
  const layGround = () => {
    const box = main.getBoundingClientRect(); mainTop = box.top + scrollY;
    const at = (e, f) => { const r = e.getBoundingClientRect(); return r.top - box.top + r.height * f; };
    stops = [[0, open.dataset.ground.split(' ')[0]], [at(open, 0.94), open.dataset.ground.split(' ')[1]]];
    all.forEach((c, i) => {
      const col = $('.sa-col', c.el), next = c.turns && $('.sa-col', all[i + 1].el), day = i && all[i - 1].turns;
      stops.push([day ? at(col, 0) - 36 : at(c.el, 0.08), c.ground[0]], [next ? at(col, 1) + 28 : at(c.el, 0.92), c.ground[1]]);
      // (first light: from the last dark word to the first one on the mist, slowly at both ends)
      if (next) { const y0 = at(col, 1) + 28, y1 = at(next, 0) - 36, A = hex(c.ground[1]), B = hex(all[i + 1].ground[0]); for (let k = 1; k < 10; k++) { const u = k / 10, e = u * u * (3 - 2 * u); stops.push([y0 + (y1 - y0) * u, `#${A.map((v, q) => Math.round(v + (B[q] - v) * e).toString(16).padStart(2, '0')).join('')}`]); } }
    });
    stops.push([box.height, main.dataset.end]);
    main.style.backgroundImage = `var(--sa-grain, none), linear-gradient(to bottom, ${stops.map(([y, c]) => `${c} ${y.toFixed(0)}px`).join(', ')})`;
  };
  const colourAt = (y) => {
    let i = 1; while (i < stops.length - 1 && stops[i][0] < y) i++;
    const [y0, a] = stops[i - 1], [y1, b] = stops[i], t = clamp((y - y0) / (y1 - y0 || 1)), A = hex(a), B = hex(b);
    return A.map((v, k) => Math.round(v + (B[k] - v) * t));
  };
  // (a little grain in it, as a printed sky has, and so the long gradient never shows a step)
  {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'), d = x.createImageData(256, 256);
    let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd() > 0.5 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = rnd() * 6; }
    x.putImageData(d, 0, 0);
    main.style.setProperty('--sa-grain', `url(${c.toDataURL()})`);
  }
  register({
    name: 'sector', commit() {}, revert() {},
    under: (y) => {
      const r = main.getBoundingClientRect();
      if (r.top > y || r.bottom < y || !stops.length) return null;
      const c = colourAt(y - r.top), l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      return { lit: false, tone: l < 140 ? 'light' : 'ink', theme: `rgb(${c.join(', ')})` };
    },
  });

  // ---------------------------------------------------------------- the object: where it stands, from the scroll
  let marks = [], keys = [], phone = false, bands = [];
  const narrow = () => innerWidth <= innerHeight || (innerWidth < 900 && innerHeight > 520);
  const layMarks = () => {
    phone = narrow();
    const vh = innerHeight, top = main.getBoundingClientRect().top + scrollY, last = top + main.offsetHeight - vh;
    marks = anchors(phone).map((a) => {
      const e = a.ch === 'open' ? open : a.win ? $(`[data-win="${a.win}"]`, main) : a.el ? $(a.el, main) : page.chapters[a.ch];
      const r = e.getBoundingClientRect(), mid = (r.left + r.width / 2) / innerWidth, set = (p) => (a.win ? { ...p, x: mid + p.x } : p);
      const y = a.ch === 'open' && !a.at ? 0 : a.at === 'end' ? last : r.top + scrollY + r.height * (a.at ?? 0.5) + vh * (a.plus || 0) - vh * (a.seat ?? 0.5);
      return { ...a, y, pose: typeof a.pose === 'function' ? (t) => set(a.pose(t)) : set(a.pose) };
    }).sort((a, b) => a.y - b.y);
    keys = Object.keys(typeof marks[0].pose === 'function' ? marks[0].pose(0) : marks[0].pose);
    // (on a phone, the bands it is shown in: the first screen, each opening, and under the last words; there is no room there for it to pass beside anything)
    const at = (e, k) => e.getBoundingClientRect()[k] + scrollY;
    bands = phone ? [[-1e4, at(open, 'bottom') - 3], ...$$('.sa-win', main).filter((w) => w.offsetHeight).map((w) => [at(w, 'top'), at(w, 'bottom')]), [at($('.sa-col', all.at(-1).el), 'bottom'), at(main, 'bottom')]] : [];
    if (!phone) canvas.style.clipPath = '';
  };
  // from one place to the next along one smooth curve that never overshoots, so the object is always moving and never stops
  const poseAt = (y, time) => {
    const n = marks.length;
    let i = 0; while (i < n - 2 && marks[i + 1].y <= y) i++;
    const P = [], from = Math.max(0, i - 1), to = Math.min(n - 1, i + 2);
    let last = {};
    for (let k = 0; k < n; k++) { const p = typeof marks[k].pose === 'function' ? (k >= from && k <= to ? marks[k].pose(time) : null) : marks[k].pose; P[k] = p; last = p || last; }
    const a = marks[i], b = marks[i + 1], h = b.y - a.y || 1, t = clamp((y - a.y) / h), res = {};
    keys.forEach((k) => {
      const v0 = P[i][k], v1 = P[i + 1][k], s = (v1 - v0) / h;
      const sl = i > 0 ? (v0 - P[i - 1][k]) / (a.y - marks[i - 1].y || 1) : s, sr = i < n - 2 ? (P[i + 2][k] - v1) / (marks[i + 2].y - b.y || 1) : s;
      const m = (p, q) => (p * q <= 0 ? 0 : (2 * p * q) / (p + q));
      const m0 = i > 0 ? m(sl, s) : s, m1 = i < n - 2 ? m(s, sr) : s, t2 = t * t, t3 = t2 * t;
      res[k] = (2 * t3 - 3 * t2 + 1) * v0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * v1 + (t3 - t2) * h * m1;
    });
    return res;
  };

  // ---- a hand on it: drag across the empty side to turn it, and it keeps a little of the push
  let turn = 0, push = 0, held = null;
  if (turnable) {
    stage.addEventListener('pointerdown', (e) => { if (e.button) return; held = { x: e.clientX, t: performance.now(), id: e.pointerId }; push = 0; stage.setPointerCapture(e.pointerId); stage.classList.add('is-held'); });
    stage.addEventListener('pointermove', (e) => { if (!held) return; const d = (e.clientX - held.x) * 0.009; turn += d; push = clamp(d, -0.045, 0.045); held.x = e.clientX; });
    const let_ = () => { held = null; stage.classList.remove('is-held'); };
    stage.addEventListener('pointerup', let_); stage.addEventListener('pointercancel', let_);
  }

  let now = null, first = true, dirty = true, before = performance.now(), seenStage = true;
  page.touch = () => { dirty = true; };
  page.turn = { get value() { return turn; }, set value(v) { turn = v; dirty = true; } };
  addEventListener('mm:rocket', () => { dirty = true; });
  const tick = () => {
    const t = performance.now(), dt = Math.min(0.05, (t - before) / 1000); before = t;
    if (!marks.length) return;
    seenStage = main.getBoundingClientRect().bottom > 0;
    if (!seenStage || document.hidden) return;
    page.time += dt;
    if (phone) {
      const vh = stage.clientHeight, b = bands.find(([a, z]) => z > scrollY + 1 && a < scrollY + vh);
      canvas.style.clipPath = b ? `inset(${Math.max(0, b[0] - scrollY).toFixed(1)}px 0 ${Math.max(0, vh - (b[1] - scrollY)).toFixed(1)}px)` : 'inset(100% 0 0)';
      if (!b) { first = dirty = true; return; } // (nothing of it to be seen, so nothing drawn; and it starts from its place when it is next seen)
    }
    if (!held && Math.abs(push) > 0.0002) { turn += push; push *= Math.pow(0.04, dt); dirty = true; }
    const to = poseAt(scrollY, page.time);
    let moving = first || dirty || !!held;
    if (!now) now = { ...to };
    const k = first || reduced ? 1 : 1 - Math.exp(-dt * 7.5);
    Object.keys(to).forEach((q) => { const d = to[q] - now[q]; if (Math.abs(d) > 1e-4) { now[q] += d * k; moving = true; } else now[q] = to[q]; });
    first = false; dirty = false;
    if (busy(now, page, dt)) moving = true;
    // (a hand's turn is followed at once, on top of the page's own)
    if (moving) draw({ ...now, spin: now.spin + turn, turn }, page.time, page);
  };
  gsap.ticker.add(tick);

  // ---------------------------------------------------------------- the way through: nine marks at the edge, or a list on a phone
  const rail = el('nav', 'sa-rail');
  rail.setAttribute('aria-label', 'Chapters');
  rail.innerHTML = `<ol>${all.map((c) => `<li><a href="#${c.id}"><span>${c.tab}</span><i></i></a></li>`).join('')}</ol>`;
  document.body.append(rail);
  const spot = el('button', 'sa-spot', '<span></span><i aria-hidden="true"></i>');
  spot.type = 'button'; spot.setAttribute('aria-expanded', 'false'); spot.setAttribute('aria-label', 'Chapters');
  document.body.append(spot);
  spot.addEventListener('click', () => { const o = !rail.classList.contains('is-open'); rail.classList.toggle('is-open', o); spot.setAttribute('aria-expanded', String(o)); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.sa-rail, .sa-spot')) { rail.classList.remove('is-open'); spot.setAttribute('aria-expanded', 'false'); } });
  const go = (id, now_) => { const e = page.chapters[id]; if (!e) return; lenis.scrollTo(e, { offset: 0, duration: reduced || now_ ? 0 : 1.5, immediate: !!now_ || reduced, force: true }); };
  rail.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a) return;
    e.preventDefault();
    const id = a.getAttribute('href').slice(1);
    history.replaceState(history.state, '', `#${id}`);
    rail.classList.remove('is-open'); spot.setAttribute('aria-expanded', 'false');
    go(id);
  });
  // the sheet behind a door: the paper's own first lines, drawn small
  const small = (li, p) => {
    const m = el('div', 'sa-mini'), i = el('div', 'sa-mini-in sa-sheet-b');
    m.setAttribute('aria-hidden', 'true'); m.inert = true;
    i.append(...p.blocks.slice(0, 3).map((x) => block(x, page)));
    ['tbody', '.sa-p-list', '.sa-p-points', '.sa-p-time', '.sr-src ol', '.sa-p-bars'].forEach((q) => $$(q, i).forEach((l) => l.replaceChildren(...[...l.children].slice(0, 11))));
    m.append(i); li.append(m);
  };
  let cur = -2;
  const shows = [];
  const follow = () => {
    const vh = innerHeight, y = vh * 0.5;
    let at = -1; all.forEach((c, i) => { if (c.el.getBoundingClientRect().top < y) at = i; });
    const foot = $('.fm'), away = !!foot && foot.getBoundingClientRect().top < vh * 0.7;
    if (at !== cur) {
      cur = at;
      $$('a', rail).forEach((a, i) => (i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
      $('span', spot).textContent = at < 0 ? 'Chapters' : all[at].tab;
      // (the last chapter has its own ways to talk: the button at the corner steps aside)
      root.classList.toggle('sa-at-end', at === all.length - 1);
    }
    const r = main.getBoundingClientRect(), c = stops.length ? colourAt(clamp(vh * 0.5 - r.top, 0, r.height)) : [0, 0, 0];
    const dark = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] < 140;
    rail.classList.toggle('is-dark', dark); spot.classList.toggle('is-dark', dark);
    // (on the first screen the marks at the edge are written out: what is in the page, to go to at once)
    rail.classList.toggle('is-away', away); rail.classList.toggle('is-list', at < 0); spot.classList.toggle('is-away', away || at < 0);
    // (a door's sheet is made as it comes near, not before: there are dozens)
    for (let i = doors.length - 1; i >= 0; i--) if (doors[i][0].getBoundingClientRect().top < vh * 2.4) { small(...doors[i]); doors.splice(i, 1); }
    // (what comes up the screen settles into place, once)
    for (let i = shows.length - 1; i >= 0; i--) if (shows[i].getBoundingClientRect().top < vh * 0.9) { shows[i].classList.add('is-in'); shows.splice(i, 1); }
  };
  let q = 0;
  addEventListener('scroll', () => { if (!q) q = requestAnimationFrame(() => { q = 0; follow(); }); }, { passive: true });

  // ---------------------------------------------------------------- the papers: everything else the client sent
  const sheet = el('div', 'sa-sheet'), scrim = el('div', 'sa-scrim');
  sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'sa-sheet-t'); sheet.tabIndex = -1; sheet.hidden = true;
  sheet.innerHTML = '<div class="sa-bar-top"><p></p><button type="button" class="sa-x">Close</button></div><header><h2 id="sa-sheet-t"></h2></header><div class="sa-sheet-b"></div><footer><button type="button" class="sa-prev"></button><button type="button" class="sa-next"></button></footer>';
  sheet.dataset.lenisPrevent = '';
  document.body.append(scrim, sheet);
  const flat = all.flatMap((c) => (c.papers || []).map((p) => ({ ...p, c, key: `${c.id}/${p.id}` })));
  let from = null, openKey = null;
  const fillSheet = (key) => {
    const i = flat.findIndex((p) => p.key === key), p = flat[i];
    if (!p) return false;
    openKey = key;
    $('.sa-bar-top p', sheet).textContent = p.c.tab;
    $('#sa-sheet-t').textContent = p.title.replace(/&amp;/g, '&');
    const b = $('.sa-sheet-b', sheet);
    b.replaceChildren(...p.blocks.map((x) => block(x, page)));
    const set = (btn, q2, w) => { btn.hidden = !q2; if (q2) { btn.dataset.to = q2.key; btn.innerHTML = `<small>${w}</small>${q2.title}`; } };
    set($('.sa-prev', sheet), flat[i - 1], 'Before'); set($('.sa-next', sheet), flat[i + 1], 'Next');
    sheet.scrollTop = 0;
    return true;
  };
  const behind = () => [main, $('.fm'), rail, spot].filter(Boolean);
  const showSheet = (key) => {
    if (!fillSheet(key)) return;
    if (sheet.hidden) { from = document.activeElement; sheet.hidden = false; void sheet.offsetWidth; }
    root.classList.add('sa-reading');
    lenis.stop(); behind().forEach((e) => { e.inert = true; });
    sheet.focus({ preventScroll: true });
  };
  const hideSheet = () => {
    if (sheet.hidden || !root.classList.contains('sa-reading')) return;
    root.classList.remove('sa-reading'); openKey = null;
    lenis.start(); behind().forEach((e) => { e.inert = false; });
    page.part?.(null);
    setTimeout(() => { if (!root.classList.contains('sa-reading')) { sheet.hidden = true; $('.sa-sheet-b', sheet).replaceChildren(); } }, reduced ? 0 : 620);
    from?.focus?.({ preventScroll: true });
  };
  // (a paper is a place: the browser's Back closes it, and its address opens it)
  page.open = (key) => { if (openKey) history.replaceState({ paper: key }, '', `#${key}`); else history.pushState({ paper: key }, '', `#${key}`); showSheet(key); };
  const close = () => { if (history.state?.paper) history.back(); else { history.replaceState(null, '', location.pathname + location.search); hideSheet(); } };
  addEventListener('popstate', () => { const h = location.hash.slice(1); if (flat.some((p) => p.key === h)) showSheet(h); else hideSheet(); });
  document.addEventListener('click', (e) => {
    const p = e.target.closest('[data-paper]'); if (p) { page.open(p.dataset.paper); return; }
    const to = e.target.closest('.sa-sheet footer button'); if (to) { page.open(to.dataset.to); return; }
    if (e.target.closest('.sa-x, .sa-scrim')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (!openKey) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    // (the keyboard stays in the paper while it is open)
    if (e.key === 'Tab') { const f = $$('a, button, input, select, [tabindex="0"]', sheet).filter((n) => n.offsetParent && !n.disabled); if (!f.length) return; const a = document.activeElement; if (e.shiftKey && (a === f[0] || a === sheet)) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
  });

  // ---------------------------------------------------------------- laying it all out, and again when its size changes
  if (!reduced) { $$('.sa-t, .sa-doors li, .sa-loose', main).forEach((e) => { e.classList.add('sa-rise'); shows.push(e); }); }
  const lay = () => { layGround(); layMarks(); follow(); dirty = true; };
  lay();
  let lastH = 0, lastW = 0;
  new ResizeObserver(() => { const h = main.offsetHeight, w = innerWidth; if (h === lastH && w === lastW) return; lastH = h; lastW = w; lay(); }).observe(main);
  addEventListener('resize', lay);
  document.fonts?.ready.then(lay);
  dispatchEvent(new Event('mm:ground'));
  const h0 = location.hash.slice(1);
  if (h0) {
    const arrive = () => { lay(); const paper = flat.find((p) => p.key === h0); if (page.chapters[h0]) go(h0, true); else if (paper) { go(paper.c.id, true); showSheet(h0); } };
    if (document.readyState === 'complete') setTimeout(arrive, 200); else addEventListener('load', () => setTimeout(arrive, 200), { once: true });
  }
  root.classList.add('sa-ready');
  Object.assign(page, { lay, tick, poseAt, go, close, colourAt, flat, isPhone: () => phone });
  Object.defineProperties(page, { marks: { get: () => marks }, now: { get: () => now } });
  // (testing: stand at a chapter, or a place in it, with everything arrived)
  page.see = async (id, dy = 0) => { lenis.scrollTo((page.chapters[id]?.offsetTop ?? 0) + dy, { immediate: true, force: true }); await new Promise((r) => setTimeout(r, 200)); for (let i = 0; i < 90; i++) { tick(); await new Promise((r) => setTimeout(r, 16)); } follow(); window.__turn?.all(); await new Promise((r) => setTimeout(r, 900)); return Object.entries(now).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '); };
  if (local) window.__atlas2 = page;
  return page;
}
