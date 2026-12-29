// How the words of the two Abouts come (29 Dec 2026, the second round). The user, of the first (each word sliding up out of a
// mask, everywhere, and the italic word fading in over its upright self): "the text animations are really poor right now, make
// them excellent". So the words do what the thing behind them does:
//   a heading          opens as wings do: from its middle outward, both sides alike, every letter hinged on the side nearer the
//                      middle and swinging down flat (a text set on a left edge opens from that edge: one wing)
//   the word that turns  is there from the start, upright, so the sentence can be read at once; then its letters are turned over
//                      one after another, as the coins are, and what is on their other side is the italic. Each letter is changed
//                      while it stands edge on, so one form is never seen fading over the other
//   the name           the same as a heading, slower and larger; afterwards it is alive: rest the pointer on it and the letters
//                      either side of it fold up, as wings do
//   a text             line by line out of a mask, the middle of a line first
//   a number           counts itself up from nothing, as a counter does, the tens moving as the units go round
//   a hairline         is drawn from the middle, or from its edge
//   a service's name   under the pointer turns over, letter by letter, into its italic
// Things that come up the screen together come one after another, in the order they are read, never all at once; scrolled back
// down past, they are ready to open again. The letters keep the spacing the typeface gives each pair (measured before the words
// are taken apart). A screen reader is given the sentence whole.
// Which: claim() below takes them from the page before anything else runs (so js/ink-motion.js and js/turn.js, which do this for the
// other pages, leave them alone); js/vision.js adds its own with WORDS.add(). css/firm.css, "the words, opening". With reduced
// motion the words simply stand there; ?words=before shows how they came until 29 Dec. Handle __words (localhost).

const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]words=before\b/.test(location.search);
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const hover = matchMedia('(hover: hover)').matches;

// ---------------------------------------------------------------- taken from the page, before anything else runs
const KINDS = [
  ['.ax-name', 'name'], ['.ax-h, .ik-end-line', 'head'], ['.ax-30, [data-count]', 'count'], ['.ax-list .ax-t', 'title turns'], ['.ax-t', 'title'],
  ['.ax-list, .ax-list a, .ax-three li', 'rule'], ['.ax-go', 'fade'], ['.ax-k, .ax-p, .ax-note, .ax-n, .ax-tag, .ax-say, .ax-facts dd', 'text'],
];
if (!still) {
  document.documentElement.classList.add('uf');
  $$('.ab, .ab-rest').forEach((root) => KINDS.forEach(([sel, kind]) => $$(sel, root).forEach((e) => {
    if (e.dataset.open || e.closest('.ika-vs')) return; // (the vision's plain words: js/vision.js tells them)
    e.dataset.open = kind;
    ['data-lines', 'data-turn', 'data-letters', 'data-chars', 'data-count'].forEach((a) => e.removeAttribute(a));
    $$('[data-scramble]', e).forEach((b) => b.removeAttribute('data-scramble'));
    e.closest('.ax-facts > div')?.removeAttribute('data-settle');
  })));
}

const items = [];
const GAP = { name: 420, head: 230, count: 60, title: 110, rule: 40, fade: 50, text: 95 }; // (ms before the next thing may start)
const FROM = { name: 0.9, head: 0.84, count: 0.9, title: 0.9, rule: 0.95, fade: 0.92, text: 0.9 }; // (how far up the screen it starts)
const span = (cls, text) => { const s = document.createElement('span'); s.className = cls; if (text !== undefined) s.textContent = text; return s; };

// ---------------------------------------------------------------- a sentence, taken apart into letters
// what each pair of letters is set apart by, read off the page while it is still whole
function spacing(node) {
  const g = document.createRange(), t = node.nodeValue, out = [];
  for (let i = 0; i < t.length; i++) { if (/\s/.test(t[i])) { out.push(null); continue; } g.setStart(node, i); g.setEnd(node, i + 1); out.push(g.getBoundingClientRect().left); }
  return out;
}
const textNodes = (e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), out = []; while (w.nextNode()) if (w.currentNode.nodeValue.trim()) out.push(w.currentNode); return out; };

function letters(it) {
  const { el } = it, base = getComputedStyle(el), said = el.textContent.replace(/\s+/g, ' ').trim(), nodes = textNodes(el);
  const facts = nodes.map((n) => { const cs = getComputedStyle(n.parentElement); return { x: spacing(n), fs: parseFloat(cs.fontSize), slant: !!n.parentElement.closest('em'), comma: n.parentElement.closest('.ika-c') }; });
  el.style.setProperty('--uf-w', base.fontWeight); el.style.setProperty('--uf-ls', `${((parseFloat(base.letterSpacing) || 0) / parseFloat(base.fontSize)).toFixed(4)}em`);
  it.words = []; it.letters = [];
  const seams = [];
  nodes.forEach((n, k) => {
    const { x, fs, slant, comma } = facts[k];
    if (comma) { // (the italic comma stays with its word, one letter)
      const c = span('uc'), last = it.words[it.words.length - 1];
      last.append(c); c.append(comma); it.letters.push(c);
      return;
    }
    const f = document.createDocumentFragment(), t = n.nodeValue;
    let word = null, before = null;
    [...t].forEach((ch, i) => {
      if (/\s/.test(ch)) { if (word || !i) f.append(' '); word = before = null; return; }
      if (!word) { word = span('uw'); f.append(word); it.words.push(word); if (slant) it.turning.push({ word, fs, list: [] }); }
      const c = span('uc');
      if (slant) { const a = span('ua', ch); c.append(a); it.turning[it.turning.length - 1].list.push({ c, a, ch }); } else c.textContent = ch;
      word.append(c); it.letters.push(c);
      if (before) seams.push({ c: before.c, by: x[i] - x[before.i], fs });
      before = { c, i };
    });
    n.replaceWith(f);
  });
  if (it.kind === 'title turns') { it.turning = it.words.map((word) => ({ word, fs: parseFloat(base.fontSize), list: [...word.children].map((c) => { const a = span('ua', c.textContent), ch = c.textContent; c.textContent = ''; c.append(a); return { c, a, ch }; }) })); }
  // the pairs put back as the typeface sets them
  const w = seams.map((s) => s.c.getBoundingClientRect().width);
  seams.forEach((s, i) => { const m = (s.by - w[i]) / s.fs; if (Math.abs(m) > 0.0015 && Math.abs(m) < 0.4) s.c.style.marginRight = `${m.toFixed(4)}em`; });
  // the other side of each letter that turns: where it stands in the word when the word is set in its other form
  it.turning.forEach((T) => {
    const W = T.word.getBoundingClientRect(), to = it.kind === 'title turns' ? 'ue' : 'us', probe = span(`ub ${to}`, T.list.map((l) => l.ch).join(''));
    probe.style.cssText = `position:absolute;visibility:hidden;width:auto;transform:none;--fz:${(parseFloat(base.fontSize) / T.fs).toFixed(4)}`;
    T.word.append(probe);
    const fs = parseFloat(getComputedStyle(probe).fontSize), P = probe.getBoundingClientRect(), g = document.createRange(), n = probe.firstChild;
    const k = to === 'ue' ? 1 : clamp(W.width / P.width, 0.88, 1.12), off = to === 'ue' ? 0 : (W.width - P.width * k) / 2;
    const own = T.list.map(({ c }) => c.getBoundingClientRect()), other = T.list.map((l, i) => { g.setStart(n, i); g.setEnd(n, i + 1); return g.getBoundingClientRect(); });
    T.list.forEach((l, i) => {
      const b = span(`ub ${to}`, l.ch), wide = other[i].width;
      const mid = off + (other[i].left - P.left + wide / 2) * k, d = mid - (own[i].left - W.left + own[i].width / 2);
      // (its middle over the middle of the letter it is the other side of, then as far off as it stands when it is the one seen)
      b.style.setProperty('--fz', (parseFloat(base.fontSize) / T.fs).toFixed(4));
      b.style.setProperty('--h', `${(wide / 2 / fs).toFixed(4)}em`);
      b.style.setProperty('--m', `${((own[i].width / 2 - wide / 2) / fs).toFixed(4)}em`);
      b.style.setProperty('--d', `${(d / fs).toFixed(4)}em`); b.style.setProperty('--k', k.toFixed(4));
      l.a.style.setProperty('--d', `${(d / 2 / T.fs).toFixed(4)}em`);
      b.setAttribute('aria-hidden', 'true');
      l.c.append(b); l.b = b;
    });
    probe.remove();
  });
  if (!el.closest('[aria-hidden="true"]')) { // (whole, for a screen reader)
    const all = span('uf-all'); all.setAttribute('aria-hidden', 'true');
    all.append(...el.childNodes); el.append(span('sr-only', said), all);
  }
}

// a text, taken apart into words, each in a window of its own
function words(it) {
  const { el } = it;
  if (/flex/.test(getComputedStyle(el).display)) [...el.childNodes].forEach((n) => { if (n.nodeType === 3 && n.nodeValue.trim()) { const s = span(''); n.replaceWith(s); s.append(n); } });
  it.words = [];
  textNodes(el).forEach((n) => {
    const comma = n.parentElement.closest('.ika-c');
    if (comma) { it.words[it.words.length - 1].firstChild.append(comma); return; }
    const f = document.createDocumentFragment();
    n.nodeValue.split(/(\s+)/).forEach((t) => { if (!t) return; if (/^\s+$/.test(t)) { f.append(' '); return; } const m = span('um'); m.append(span('ut', t)); f.append(m); it.words.push(m); });
    n.replaceWith(f);
  });
}

// a number: a strip of figures to a place, as many as it has to pass
function counter(it) {
  const { el } = it, v = el.textContent.trim(), n = parseInt(v, 10), figs = v.match(/^\d+/)[0].length;
  const all = span('uf-all un'); all.setAttribute('aria-hidden', 'true');
  [...v].forEach((ch, i) => {
    if (i >= figs) { all.append(span('up', ch)); return; }
    const steps = Math.floor(n / 10 ** (figs - 1 - i)), o = span('uo'), s = span('uz');
    s.textContent = Array.from({ length: steps + 1 }, (_, k) => k % 10).join('\n');
    s.style.setProperty('--to', steps);
    o.append(s); all.append(o);
  });
  el.textContent = ''; el.append(span('sr-only', el.getAttribute('aria-label') || v), all);
}

// ---------------------------------------------------------------- where each letter is: how far from the middle, on which line
function place(it) {
  const { el, kind } = it, R = el.getBoundingClientRect(), left = !/center/.test(getComputedStyle(el).textAlign);
  if (!it.words?.length) return;
  const at = it.words.map((w) => { const r = w.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, h: r.height }; });
  let top = -1e9, line = -1;
  at.forEach((a) => { if (a.t > top + a.h * 0.5) { line++; top = a.t; } a.line = line; });
  const x0 = Math.min(...at.map((a) => a.l)), x1 = Math.max(...at.map((a) => a.r)), mid = left ? x0 : (x0 + x1) / 2, half = Math.max(1, left ? x1 - x0 : (x1 - x0) / 2);
  it.left = left;
  let end = 0;
  if (it.letters) {
    const big = kind === 'name', across = (big ? 760 : 430) * clamp(half / (left ? 520 : 430), 0.35, 1), by = big ? 150 : 95;
    it.words.forEach((w, i) => {
      const a = at[i];
      [...w.children].forEach((c) => {
        const x = a.l + c.offsetLeft + c.offsetWidth / 2, s = clamp((x - mid) / half, -1, 1), d = a.line * by + Math.abs(s) * across;
        c.style.setProperty('--w', Math.round(d));
        c.style.setProperty('--x', `${(-s * (big ? 0.34 : 0.7)).toFixed(3)}em`);
        c.style.setProperty('--r', s < 0 ? '92deg' : '-92deg');
        c.style.setProperty('--o', s < 0 ? '100%' : '0%');
        end = Math.max(end, d);
      });
    });
    let i = 0;
    it.turning.forEach((T) => T.list.forEach((l) => { l.c.style.setProperty('--i', i++); }));
    if (it.turning.length) el.style.setProperty('--turn', `${kind === 'title turns' ? 0 : Math.round(end * 0.75 + 520)}ms`);
    end += (big ? 1500 : 1150) + (kind === 'head' && i ? 520 + i * 42 + 700 : 0);
  } else {
    it.words.forEach((w, i) => { const a = at[i], s = clamp(((a.l + a.r) / 2 - mid) / half, -1, 1), d = a.line * 75 + Math.abs(s) * 150; w.style.setProperty('--w', Math.round(d)); w.style.setProperty('--x', `${(-s * 0.5).toFixed(3)}em`); end = Math.max(end, d); });
    end += 1000;
  }
  it.end = end;
}

// ---------------------------------------------------------------- opening, one after another as they are read
let free = 0, looking = 0;
function open(it, wait) {
  it.on = true;
  it.el.style.setProperty('--wait', `${Math.round(wait)}ms`);
  it.el.classList.add('is-open', 'is-shown');
  clearTimeout(it.t);
  it.t = setTimeout(() => it.el.classList.add('is-rest'), wait + (it.end || 2200) + 120);
}
function close(it) { it.on = false; clearTimeout(it.t); it.el.classList.remove('is-open', 'is-shown', 'is-rest'); }
function look() {
  looking = 0;
  const H = innerHeight, now = performance.now(), due = [];
  items.forEach((it) => {
    if (!it.ready) return;
    const r = it.el.getBoundingClientRect();
    if (!it.on) { if (r.top < H * (it.from || FROM[it.k0]) && r.height) due.push(it); } else if (r.top > H + 60) close(it);
  });
  if (!due.length) return;
  // (never a queue: where a lot comes at once, or it was passed at speed, what is above the screen is simply there)
  free = Math.max(free, now);
  due.forEach((it) => {
    if (it.el.getBoundingClientRect().bottom < 0) { open(it, 0); return; }
    const w = Math.min(free - now, 1100);
    open(it, w);
    free = now + w + GAP[it.k0];
  });
}
const wake = () => { if (!looking) looking = requestAnimationFrame(look); };

// ---------------------------------------------------------------- the name, alive: the letters either side of the pointer fold up
function alive(it) {
  if (!hover) { it.el.addEventListener('click', () => { it.el.classList.remove('is-beat'); void it.el.offsetWidth; it.el.classList.add('is-beat'); }); it.el.addEventListener('animationend', (e) => { if (e.target === it.letters[it.letters.length - 1]) it.el.classList.remove('is-beat'); }); return; }
  const L = it.letters.map((c) => ({ c, a: 0, v: 0, x: 0 }));
  let px = null, raf = 0, last = 0;
  const measure = () => { const R = it.el.getBoundingClientRect(); L.forEach((l) => { const w = l.c.parentElement; l.x = w.getBoundingClientRect().left - R.left + l.c.offsetLeft + l.c.offsetWidth / 2; }); return R; };
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016), fs = it.fs; last = now;
    let busy = px !== null;
    L.forEach((l) => {
      const d = px === null ? 9 : (l.x - px) / fs, to = px === null ? 0 : -Math.sign(d || 1) * 66 * Math.exp(-((d / 0.95) ** 2)) * clamp(Math.abs(d) / 0.16);
      l.v += ((to - l.a) * 130 - l.v * 15) * dt; l.a += l.v * dt;
      if (Math.abs(l.a) + Math.abs(l.v) > 0.15) busy = true; else if (px === null) l.a = l.v = 0;
      const s = l.a ? `perspective(3em) rotateY(${l.a.toFixed(2)}deg)` : '';
      if (l.s !== s) { l.s = s; l.c.style.transform = s; }
    });
    if (busy) raf = requestAnimationFrame(frame); else last = 0;
  }
  it.el.addEventListener('pointermove', (e) => {
    if (!it.el.classList.contains('is-rest')) return;
    const R = px === null ? measure() : it.el.getBoundingClientRect();
    it.fs = parseFloat(getComputedStyle(it.el).fontSize); px = e.clientX - R.left;
    if (!raf) raf = requestAnimationFrame(frame);
  });
  it.el.addEventListener('pointerleave', () => { px = null; });
}

// ---------------------------------------------------------------- put together
let started = false;
function ready(list) {
  list.forEach((it) => {
    const { kind } = it;
    if (/name|head|title/.test(kind)) letters(it); else if (kind === 'text') words(it); else if (kind === 'count') counter(it);
  });
  list.forEach((it) => { place(it); });
  list.forEach((it) => { it.ready = true; it.el.classList.add('uf-ready'); if (it.kind === 'name') alive(it); });
}
export const WORDS = {
  on: !still, items,
  // one more, made after the page was (js/vision.js)
  add(el, kind, from) { if (still || !el) return; el.dataset.open = kind; const it = make(el); it.from = from; if (started) { ready([it]); wake(); } },
  measure() { items.forEach((it) => { if (it.ready) place(it); }); wake(); },
};
function make(el) { const it = { el, kind: el.dataset.open, k0: el.dataset.open.split(' ')[0], turning: [] }; items.push(it); return it; }

// (once the page has made its second About: js/firm.js)
export function setupUnfold() {
  if (still) return null;
  $$('[data-open]').forEach((e) => { if (!items.some((i) => i.el === e)) make(e); });
  // (in the order they are read; the letters are measured, so the faces first, but never waited for long)
  items.sort((a, b) => (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1));
  Promise.race([document.fonts?.ready || 0, new Promise((r) => setTimeout(r, 2600))]).then(() => {
    started = true;
    ready(items);
    addEventListener('scroll', wake, { passive: true });
    let t = 0, w = innerWidth;
    addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (innerWidth !== w) { w = innerWidth; WORDS.measure(); } wake(); }, 160); });
    addEventListener('mm:ground', wake);
    // a service's name, turned over into its italic by the pointer or the keyboard
    items.filter((it) => it.kind === 'title turns').forEach((it) => {
      const a = it.el.closest('a') || it.el, set = (v) => () => it.el.classList.toggle('is-over', v);
      if (hover) { a.addEventListener('pointerenter', set(true)); a.addEventListener('pointerleave', set(false)); }
      a.addEventListener('focus', () => { if (a.matches(':focus-visible')) it.el.classList.add('is-over'); }); a.addEventListener('blur', set(false));
    });
    wake();
  });
  if (local) window.__words = { items, look, open, close, place, show: () => items.forEach((i) => { open(i, 0); i.el.classList.add('is-rest'); }) };
  return WORDS;
}
