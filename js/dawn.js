// The dawn ground (22 Nov; css/one.css says why). One part of a page (.one) whose parts each name their ground
// (data-ground: paper, blue or night) is painted as one: the paper where a part is on paper, the night where it is on
// the night, and where two meet, the hours between them laid over the gap (first light, the blue hour, the blue before
// dawn), so no part ever ends at an edge. Painted once and again only when the page's height changes: the ground is a
// gradient on the part itself, moving with the page, never drawn while scrolling.

import { BRAND, brandOff, dawnField } from './brand.js';
import { imprint } from './imprint.js';

// what is let into each change of ground, down the page (26 Dec; js/imprint.js): the way in's butterfly in the first, as
// it has been since 23 Nov (js/brand.js draws it, untouched); then, on the homes, the cocoon wound thirty turns under the
// practice's thirty years; a wing over the team, everyone in it having changed form at least once; and the seven orbits
// where the page asks who is in the middle of becoming. x: across the page; y: from the change's middle, down, as a share of
// its height; w: its width in px on a wide screen (and as a share of a narrow one); a: how much light
const PRINTS = {
  practice: { kind: 'cocoon', x: 0.76, y: -0.03, w: 300, n: 0.5, a: 0.13, soft: 1 },
  values: { kind: 'wing', x: 0.68, y: 0, w: 540, n: 1.02, a: 0.16, soft: 2, hex: '#f4f7ff' },
  writeups: { kind: 'orbits', x: 0.52, y: 0.06, w: 640, n: 1.3, a: 0.145, soft: 3 },
};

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
// The same page three ways, to choose between (26 Dec; the user, with references of long calm sea blues on flat grounds:
// "gradients or solid colours?"). Only with ?ground on the address: js/ground-switch.js, a small switch at the foot of
// the screen. gradients: as it is. solid: every part one flat colour, meeting at an edge. both: still under the words, and
// between them one long slow change, most of a screen tall, in the references' blues (#2a5592, #abc9ff, a deep navy), with
// no side lights and no line where it starts (the user, 26 Nov: "continuous, not cutted with text boxes")
const SEA = [
  [0, '#f2f3ef'], [0.14, '#e4ebf4'], [0.28, '#c8d8ee'], [0.41, '#a4bfe4'], [0.55, '#6f94c6'],
  [0.68, '#4470a9'], [0.78, '#2a5592'], [0.87, '#173868'], [0.95, '#0c1d3b'], [1, '#0a101c'],
];
const SETS = { gradients: { hours: HOURS }, solid: { hours: SEA, hard: true }, both: { hours: SEA, calm: true } };
let SET = SETS.gradients;
const grounds = [];
export function setGround(name) {
  // (the changes' room differs from one way to another: the nearest part keeps its place on the screen)
  const near = grounds.flatMap((g) => g.parts).map((p) => [p, p.getBoundingClientRect().top]).sort((a, b) => Math.abs(a[1] - innerHeight / 2) - Math.abs(b[1] - innerHeight / 2))[0];
  SET = SETS[name] || SETS.gradients;
  document.documentElement.dataset.gr = name;
  grounds.forEach((g) => g.paint());
  if (near) scrollTo({ top: scrollY + near[0].getBoundingClientRect().top - near[1], behavior: 'instant' });
  window.ScrollTrigger?.refresh();
}
if (/[?&]ground\b/.test(location.search)) import('./ground-switch.js').then((m) => m.groundSwitch(setGround));

const LEVEL = { paper: 0, blue: BRANDED ? 0.84 : 0.8, night: 1 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(' ')})`;
};
// the colour at a level of the hours
const at = (l, set) => {
  const H = set.hours;
  for (let i = 1; i < H.length; i++) {
    const [l1, c1] = H[i], [l0, c0] = H[i - 1];
    if (l <= l1) return mix(c0, c1, (l - l0) / (l1 - l0 || 1));
  }
  return H[H.length - 1][1];
};

// (the colours of the calm change, for what paints a ground of its own: js/pixels.js)
export const hourAt = (l) => at(l, SETS.both);

// way: this part of the page always in that way (a name of SETS), whatever the rest is in (29 Dec: the two Abouts)
export function dawn(wrap, { way = '' } = {}) {
  if (!wrap) return null;
  const set = () => SETS[way] || SET;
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
  // (26 Dec) A change that is not the whole way (the night into the blue, the blue into the paper) has no orbits' light, only
  // the grain, and what is let into it: PRINTS, between the light and the grain, as the butterfly is.
  const glows = [];
  function glow(changes, span, W) {
    // (drawn small, about 0.6 of a pixel a pixel at most: it is only soft light, stretched without a seam)
    const tallest = Math.round(span * 1.3), pw = Math.max(240, Math.min(720, Math.round(W * 0.6)));
    let nth = 0;
    changes.forEach(({ y, flip, full, id, room }, i) => {
      // (the calm change is as tall as its own room)
      const h = room ? Math.round(room * 1.1) : tallest, ph = Math.max(60, Math.round((pw * h) / Math.max(1, W)));
      let g = glows[i];
      if (!g) { g = glows[i] = document.createElement('div'); g.className = 'dw-glow'; g.setAttribute('aria-hidden', 'true'); g.append(document.createElement('canvas')); wrap.append(g); }
      g.style.top = `${Math.round(y - h / 2)}px`;
      g.style.height = `${h}px`;
      const n = full ? nth++ : -1, key = `${pw}x${ph}${flip}${n}${set().calm || ''}`;
      if (g.dataset.key !== key) {
        g.dataset.key = key;
        if (full) dawnField(pw, ph, { flip, side: n % 2 === 1, moth: n === 0, clear: true, calm: set().calm, into: g.firstChild });
        else g.firstChild.width = g.firstChild.height = 1;
      }
      const P = PRINTS[id];
      if (!P) return;
      const w = Math.round(Math.min(P.w, W * P.n)), hex = set().calm ? '#f6f9ff' : P.hex || BRAND.light, made = `${w}${hex}`;
      let p = g.querySelector('.dw-print');
      if (!p || p.dataset.made !== made) {
        const c = imprint(P.kind, Math.round(w * 0.8), { hex, soft: P.soft });
        c.className = 'dw-print'; c.dataset.made = made;
        if (p) p.replaceWith(c); else g.append(c);
        p = c;
      }
      p.style.cssText = `left:${Math.round(P.x * W - w / 2)}px;top:${Math.round(h / 2 + P.y * (room || span) - (w * p.height) / p.width / 2)}px;width:${w}px;opacity:${P.a}`;
    });
    glows.splice(changes.length).forEach((g) => g.remove());
  }

  let lastH = -1, lastW = -1;
  function paint() {
    const H = wrap.offsetHeight, W = innerWidth;
    if (!H || (H === lastH && W === lastW)) return;
    lastH = H; lastW = W;
    const S = set(), ink = (l) => at(l, S);
    const top = wrap.getBoundingClientRect().top;
    // (the change's whole height, half each side of where they meet; shorter on a phone, where a screen is narrow and tall)
    const tall = innerWidth <= innerHeight;
    const span = tall ? clamp(innerHeight * 0.3, 220, 340) : clamp(innerHeight * 0.46, 280, 480);
    const stops = [], changes = [], hours = []; // (hours: how far into the night each height is, for what is drawn on the ground, js/xray.js)
    let prev = null;
    parts.forEach((p, i) => {
      const l = LEVEL[p.dataset.ground] ?? 0;
      const y = p.getBoundingClientRect().top - top;
      // (data-from: the colour the page above it ends on, eased into over the first part's opening, so there is no step:
      // the creative home's heroes hand over to their own paper, a shade lighter)
      if (i === 0) { hours.push([0, l]); if (wrap.dataset.from) stops.push([wrap.dataset.from, 0]); stops.push([ink(l), wrap.dataset.from ? Math.min(360, H) : 0]); }
      else if (l !== prev && S.hard) { stops.push([ink(prev), y], [ink(l), y]); hours.push([y, prev], [y, l]); }
      else if (l !== prev) {
        // (with the brand's hours, a change the whole way from night to paper takes longer: its blues are richer, and
        // need the room to come and go without a step)
        const full = Math.abs(l - prev) > 0.9, sp = BRANDED && full ? span * 1.35 : span;
        const pad = (e, side) => (S.calm ? parseFloat(getComputedStyle(e)[side]) * 1.12 : sp / 2);
        const a = y - pad(parts[i - 1], 'paddingBottom'), b = y + pad(p, 'paddingTop');
        const lo = Math.min(prev, l), hi = Math.max(prev, l);
        const levels = [prev, ...S.hours.map(([h]) => h).filter((h) => h > lo && h < hi), l];
        if (l < prev) levels.splice(1, levels.length - 2, ...levels.slice(1, -1).reverse());
        // (calm: the colour sets off and arrives slowly, so no line shows where the flat ground gives way)
        if (S.calm) for (let k = 0; k <= 24; k++) { const t = k / 24, h = prev + (l - prev) * t * t * (3 - 2 * t); stops.push([ink(h), a + t * (b - a)]); hours.push([a + t * (b - a), h]); }
        else levels.forEach((h) => { const y1 = a + ((h - prev) / (l - prev)) * (b - a); stops.push([ink(h), y1]); hours.push([y1, h]); });
        changes.push({ y: S.calm ? (a + b) / 2 : y, flip: l > prev, full, id: parts[i - 1].dataset.part || parts[i - 1].id, room: S.calm && b - a });
      }
      prev = l;
    });
    stops.push([ink(prev), H]);
    ground.hours = hours;
    // (the ground it ends on, for the foot under it to carry on without an edge, js/mothermap.js; not its background
    // colour, which would show as a hairline along its top edge where that falls between two pixels)
    wrap.dataset.end = ink(prev);
    wrap.style.backgroundImage = `linear-gradient(180deg, ${stops.map(([c, y]) => `${c} ${Math.round(y)}px`).join(', ')})`;
    if (BRANDED) glow(changes, span * 1.35, wrap.offsetWidth);
    dispatchEvent(new Event('mm:ground'));
  }
  // (ground.level(y): 0 the paper, 1 the night, at a height down the part)
  const ground = {
    hours: [],
    paint: () => { lastH = -1; paint(); }, parts,
    level(y) { const h = ground.hours; let i = 0; while (i < h.length && h[i][0] < y) i++; if (!i) return h.length ? h[0][1] : 0; if (i === h.length) return h[i - 1][1]; const [y0, l0] = h[i - 1], [y1, l1] = h[i]; return l0 + ((l1 - l0) * (y - y0)) / (y1 - y0 || 1); },
  };
  paint();
  new ResizeObserver(() => paint()).observe(wrap);
  document.fonts?.ready.then(() => { lastH = -1; paint(); });
  grounds.push(ground);
  return ground;
}
