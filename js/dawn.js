// The dawn ground (22 Nov; css/one.css says why). One part of a page (.one) whose parts each name their ground
// (data-ground: paper, blue or night) is painted as one: the paper where a part is on paper, the night where it is on
// the night, and where two meet, the hours between them laid over the gap (first light, the blue hour, the blue before
// dawn), so no part ever ends at an edge. Painted once and again only when the page's height changes: the ground is a
// gradient on the part itself, moving with the page, never drawn while scrolling.

import { brandOff, dawnField } from './brand.js';

// the hours from the paper to the night: [how far, colour]. Since 23 Nov the brand's (js/brand.js): first light, the
// blue hour and the deep before the night, richer than the grey blues before them, so the brand's colours are the
// dawn the page passes through. ?brand=off: the hours as they were, the blue before dawn (#26375a) the site's own.
const BRANDED = !brandOff();
const HOURS = BRANDED ? [
  [0, '#f2f3ef'], [0.12, '#e4e8f3'], [0.27, '#c7d1ef'], [0.42, '#98abe2'], [0.56, '#6582d0'],
  [0.68, '#3f5db5'], [0.8, '#283f88'], [0.88, '#1b2b66'], [0.95, '#111a3c'], [1, '#0a101c'],
] : [
  [0, '#f2f3ef'], [0.12, '#e3e7ec'], [0.27, '#c5ced9'], [0.42, '#93a3ba'], [0.56, '#5f7395'],
  [0.68, '#3a4d74'], [0.8, '#26375a'], [0.9, '#152139'], [1, '#0a101c'],
];
const LEVEL = { paper: 0, blue: BRANDED ? 0.84 : 0.8, night: 1 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(' ')})`;
};
// the colour at a level of the hours
const at = (l) => {
  for (let i = 1; i < HOURS.length; i++) {
    const [l1, c1] = HOURS[i], [l0, c0] = HOURS[i - 1];
    if (l <= l1) return mix(c0, c1, (l - l0) / (l1 - l0 || 1));
  }
  return HOURS[HOURS.length - 1][1];
};

export function dawn(wrap) {
  if (!wrap) return null;
  const parts = [...wrap.children].filter((e) => e.dataset.ground);
  if (!parts.length) return null;
  // the side light: alternating down the page, on each ground in turn
  const side = { paper: 0, night: 0, blue: 0 };
  parts.forEach((p) => {
    const g = p.dataset.ground, k = side[g]++;
    if (!p.style.getPropertyValue('--lx')) p.style.setProperty('--lx', (g === 'night' ? k % 2 === 0 : k % 2 === 1) ? '0%' : '100%');
  });
  // the gaps where two grounds meet are made room for (css/one.css)
  parts.forEach((p, i) => {
    const prev = parts[i - 1], next = parts[i + 1];
    p.classList.toggle('dw-jt', !!prev && prev.dataset.ground !== p.dataset.ground);
    p.classList.toggle('dw-jb', !!next && next.dataset.ground !== p.dataset.ground);
  });

  // the brand's light where night and paper meet (the whole way from one to the other, not the night's own blues): the
  // orbits rising out of the night into first light, drawn at that change's own shape, as light only (the gradient under
  // it is its night), over the gradient and under the words, faded in and out at its ends (css/main.css .dw-glow). Every other one mirrored; the first holds the way in's
  // butterfly, let into the light, for the few who look.
  const glows = [];
  function glow(changes, span, W) {
    // (drawn small, about 0.6 of a pixel a pixel at most: it is only soft light, stretched without a seam)
    const h = Math.round(span * 1.3), pw = Math.max(240, Math.min(720, Math.round(W * 0.6))), ph = Math.max(60, Math.round((pw * h) / Math.max(1, W)));
    changes.forEach(({ y, flip }, i) => {
      let g = glows[i];
      if (!g) { g = glows[i] = document.createElement('div'); g.className = 'dw-glow'; g.setAttribute('aria-hidden', 'true'); g.append(document.createElement('canvas')); wrap.append(g); }
      g.style.top = `${Math.round(y - h / 2)}px`;
      g.style.height = `${h}px`;
      const key = `${pw}x${ph}${flip}${i}`;
      if (g.dataset.key !== key) {
        g.dataset.key = key;
        dawnField(pw, ph, { flip, side: i % 2 === 1, moth: i === 0, clear: true, into: g.firstChild });
      }
    });
    glows.splice(changes.length).forEach((g) => g.remove());
  }

  let lastH = -1, lastW = -1;
  function paint() {
    const H = wrap.offsetHeight, W = innerWidth;
    if (!H || (H === lastH && W === lastW)) return;
    lastH = H; lastW = W;
    const top = wrap.getBoundingClientRect().top;
    // (the change's whole height, half each side of where they meet; shorter on a phone, where a screen is narrow and tall)
    const tall = innerWidth <= innerHeight;
    const span = tall ? clamp(innerHeight * 0.3, 220, 340) : clamp(innerHeight * 0.46, 280, 480);
    const stops = [], changes = [];
    let prev = null;
    parts.forEach((p, i) => {
      const l = LEVEL[p.dataset.ground] ?? 0;
      const y = p.getBoundingClientRect().top - top;
      // (data-from: the colour the page above it ends on, eased into over the first part's opening, so there is no step:
      // the creative home's heroes hand over to their own paper, a shade lighter)
      if (i === 0) { if (wrap.dataset.from) stops.push([wrap.dataset.from, 0]); stops.push([at(l), wrap.dataset.from ? Math.min(360, H) : 0]); }
      else if (l !== prev) {
        // (with the brand's hours, a change the whole way from night to paper takes longer: its blues are richer, and
        // need the room to come and go without a step)
        const full = Math.abs(l - prev) > 0.9, sp = BRANDED && full ? span * 1.35 : span;
        const a = y - sp / 2, b = y + sp / 2;
        const lo = Math.min(prev, l), hi = Math.max(prev, l);
        const levels = [prev, ...HOURS.map(([h]) => h).filter((h) => h > lo && h < hi), l];
        if (l < prev) levels.splice(1, levels.length - 2, ...levels.slice(1, -1).reverse());
        levels.forEach((h) => stops.push([at(h), a + ((h - prev) / (l - prev)) * (b - a)]));
        if (full) changes.push({ y, flip: l > prev });
      }
      prev = l;
    });
    stops.push([at(prev), H]);
    // (the ground it ends on, for the foot under it to carry on without an edge, js/mothermap.js; not its background
    // colour, which would show as a hairline along its top edge where that falls between two pixels)
    wrap.dataset.end = at(prev);
    wrap.style.backgroundImage = `linear-gradient(180deg, ${stops.map(([c, y]) => `${c} ${Math.round(y)}px`).join(', ')})`;
    if (BRANDED) glow(changes, span * 1.35, wrap.offsetWidth);
    dispatchEvent(new Event('mm:ground'));
  }
  paint();
  new ResizeObserver(() => paint()).observe(wrap);
  document.fonts?.ready.then(() => { lastH = -1; paint(); });
  return { paint: () => { lastH = -1; paint(); }, parts };
}
