// The Creative Corner's map (22 Nov; creative.html #works, js/corner.js, css/main.css "the map").
// The user: "I was thinking of making a like explorable canvas… you can just explore the canvas, drag around
// things, drag around different art pieces". Of three ideas (the table, the endless field, the map) the user chose
// the map. It takes the wall's place under the walk; the wall stays behind ?corner=wall (js/corner-works.js).
// - Every piece at once, on the night, laid out as a map: the art of the day, the week and the month in the plaza at
//   its middle, larger, the honour over each; the nine domains as nine islands round them with dark water between,
//   each island's name set large and faint beyond it, under any piece moved onto it. The islands go round A to Z,
//   clockwise; which one is at the top turns with the day, so none is always first. Inside each island its pieces
//   are seeded as a flower head seeds (even, no rows), the day's shuffle from its middle out, so who is in the
//   middle changes daily; then drawn close and spread so none touches. The map takes the screen's shape (a run of
//   shapes is tried and the one that shows the pieces largest is kept): wide on a laptop, tall on a phone.
// - Every piece at its own shape and the same area (the three picks larger), never cropped, no captions: title,
//   maker and domain beside the pointer, as on the wall.
// - You arrive drawn back, the whole map on one screen; it draws back once as you come, so it reads as a thing that
//   moves. Drag the ground to move round it: it glides to a stop, and past its edge it eases back. Pinch (on a
//   trackpad or a phone), the + and − at the foot, or a double click on the ground, to come closer, down to one
//   piece filling the screen. The wheel still scrolls the page, and on a phone what the map cannot move up or down
//   goes to the page, so the page never gets stuck on it.
// - A piece can be picked up and put down anywhere (on a phone, press and hold it first); it stays where it was put
//   for the visit, and "Put them back" lays them back.
// - A click opens the piece in the room (js/corner.js); one still too small to see well (on a phone, far out) is
//   flown close first.
// - The filter along the foot: All, then the nine A to Z; a domain flies you to its district and dims the rest to
//   a trace; All draws back to the whole map.
// Drawn with three.js: one flat picture a piece, the art's own pixels passed straight through (never tinted,
// filtered or cropped), drawn only when something changes; each piece loads a far, a middle and a close picture as
// it needs them. The words over it are the page's own type.

import * as THREE from '../assets/vendor/three.module.min.js';

const TAU = Math.PI * 2;
const GOLD = Math.PI * (3 - Math.sqrt(5)); // (the golden angle: seeds in a flower head, even, with no rows)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const mod = (v, m) => ((v % m) + m) % m;
const isNarrow = (W, H) => W <= H || (W < 900 && H > 520);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
// the day's order: a shuffle seeded by the day, fair over time and steady within a day (as the wall's)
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

// the map in its own measure: every piece has the same area (S × S) at its own shape, so a wide film still and a tall
// poster weigh the same and nobody is larger than anybody else; the three picks are larger, in the plaza
const S = 100;
const PICK = 2.4; // the picks, this many times larger across
const GAP = 10; // the least dark between two pieces
const SEA = 60; // the dark water between two districts, and round the plaza
const ROOM = 1.04; // the room each piece is given before they are spread so none touch, in S
const NAME = 64; // a district's name, its size on the map
const LAB = 44; // room over each pick for its honour
const DIM = 0.16; // the other districts, while one is chosen
const TINY = 256; // the far picture's longest side, in pixels
const SRC = [256, 720, 1600]; // the far, middle and close pictures (the stand-ins' thumb/, mid/ and own files)
const IW = '/corner/insomniac/';
const NIGHT = '0.050, 0.060, 0.080'; // (a piece's place before its picture comes: a shade off the night)

// ---------------------------------------------------------------- the plan of the city

// every piece the same area at its own shape (f: how many times larger across)
const dimsOf = (pc, f = 1) => { const r = pc.ratio || 0.8; return { w: S * f * Math.sqrt(r), h: (S * f) / Math.sqrt(r) }; };
// spread a set of boxes until none touches (the fixed ones stay where they are); pull draws the rest a little
// towards the middle each time, so a district stays close round its own middle
function spread(all, rounds, pull = 0) {
  for (let it = 0; it < rounds; it++) {
    let moved = 0;
    for (let i = 0; i < all.length; i++) {
      const A = all[i];
      for (let j = i + 1; j < all.length; j++) {
        const B = all[j];
        if (A.fixed && B.fixed) continue;
        const dx = B.x - A.x, ox = (A.w + B.w) / 2 + GAP - Math.abs(dx);
        if (ox <= 0) continue;
        const dy = B.y - A.y, oy = (A.h + B.h) / 2 + GAP - Math.abs(dy);
        if (oy <= 0) continue;
        moved++;
        const fa = A.fixed ? 0 : B.fixed ? 1 : 0.5, fb = 1 - fa;
        if (ox < oy) { const s = dx >= 0 ? 1 : -1; A.x -= s * ox * fa; B.x += s * ox * fb; }
        else { const s = dy >= 0 ? 1 : -1; A.y -= s * oy * fa; B.y += s * oy * fb; }
      }
    }
    if (pull && it < rounds - 12) all.forEach((m) => { if (!m.fixed) { m.x *= 1 - pull; m.y *= 1 - pull; } });
    else if (!moved) break;
  }
}

// each district an island: its pieces seeded as a flower head seeds, the day's first at its middle and the rest
// round it in turn, then drawn close and spread so none touches
function islandsOf(groups) {
  const c = (ROOM * S) / Math.sqrt(Math.PI);
  return groups.map((g) => {
    const items = g.list.map((pc, j) => {
      const r = c * Math.sqrt(j + 0.5), th = j * GOLD;
      return { pc, d: g.a.id, pick: -1, ...dimsOf(pc), x: r * Math.cos(th), y: r * Math.sin(th) };
    });
    spread(items, 160, 0.03);
    // (its middle, and how far it reaches from it)
    const mx = items.reduce((s, m) => s + m.x, 0) / items.length, my = items.reduce((s, m) => s + m.y, 0) / items.length;
    items.forEach((m) => { m.x -= mx; m.y -= my; });
    const R = Math.max(...items.map((m) => Math.hypot(Math.abs(m.x) + m.w / 2, Math.abs(m.y) + m.h / 2)));
    return { g, items, R, x: 0, y: 0 };
  });
}

// picks: [{ pc, honour }]; groups: [{ a, list, count }] round the ring from the top, clockwise; k: the shape of the
// city (width over height); the map tries a run of them and keeps the one that fills the screen best. (22 Nov, the first plan
// was one disc cut into nine slices by streets; the slices did not read as districts, so each district is its own island now, with dark water between.)
function plan({ picks, groups, k, cache = {} }) {
  const dims = dimsOf;
  // the plaza: the three picks in a row (a column on a tall screen), the honour over each
  const P = picks.map((q, i) => ({ pc: q.pc, honour: q.honour, pick: i, d: q.pc.p.art, ...dims(q.pc, PICK), x: 0, y: 0 }));
  const HG = S * 0.5;
  if (k >= 1) {
    const tw = P.reduce((s, p) => s + p.w, 0) + HG * (P.length - 1);
    let x = -tw / 2;
    P.forEach((p) => { p.x = x + p.w / 2; p.y = LAB / 2; x += p.w + HG; });
  } else {
    const th = P.reduce((s, p) => s + p.h + LAB, 0) + HG * (P.length - 1);
    let y = -th / 2;
    P.forEach((p) => { p.y = y + LAB + p.h / 2; y += LAB + p.h + HG; });
  }
  // (the plaza's boxes, with the honour's room over each, for the districts to keep clear of)
  const fixed = P.map((p) => ({ x: p.x, y: p.y - LAB / 2, w: p.w, h: p.h + LAB, fixed: true }));
  const plaza = fixed.reduce((e, q) => ({ x0: Math.min(e.x0, q.x - q.w / 2), x1: Math.max(e.x1, q.x + q.w / 2), y0: Math.min(e.y0, q.y - q.h / 2), y1: Math.max(e.y1, q.y + q.h / 2) }), { x0: 0, x1: 0, y0: 0, y1: 0 });
  // (the islands are made once; each plan copies them)
  const isles = (cache.isles ||= islandsOf(groups)).map((q) => ({ ...q, items: q.items.map((m) => ({ ...m })) }));
  // the islands round the plaza on an ellipse of the screen's shape, each given its own width of the way round, the
  // first at the top; the ellipse as small as it can be with dark water between every two and round the plaza
  const N = isles.length;
  const place = (s) => {
    const a = k * s, b = s, M = 1440, pts = [];
    let L = 0, px = 0, py = -b;
    for (let i = 0; i <= M; i++) {
      const f = -Math.PI / 2 + (TAU * i) / M, x = a * Math.cos(f), y = b * Math.sin(f);
      if (i) L += Math.hypot(x - px, y - py);
      pts.push({ x, y, L });
      px = x; py = y;
    }
    const need = isles.reduce((t, q) => t + 2 * q.R + SEA, 0);
    if (need > L) return false;
    const extra = (L - need) / N;
    const atL = (l) => { l = mod(l, L); let i = 1; while (i < M && pts[i].L < l) i++; const p = pts[i - 1], q = pts[i], t = (l - p.L) / Math.max(1e-6, q.L - p.L); return { x: mix(p.x, q.x, t), y: mix(p.y, q.y, t) }; };
    let l = 0;
    isles.forEach((q, i) => {
      if (i) l += isles[i - 1].R + SEA + extra + q.R;
      Object.assign(q, atL(l));
    });
    // (dark water between every two, and round the plaza)
    for (let i = 0; i < N; i++) {
      const q = isles[i];
      for (let j = i + 1; j < N; j++) { const o = isles[j]; if (Math.hypot(q.x - o.x, q.y - o.y) < q.R + o.R + SEA) return false; }
      const dx = Math.max(plaza.x0 - q.x, 0, q.x - plaza.x1), dy = Math.max(plaza.y0 - q.y, 0, q.y - plaza.y1);
      if (Math.hypot(dx, dy) < q.R + SEA * 1.2) return false;
    }
    return true;
  };
  let s = Math.max(S, (plaza.y1 - plaza.y0) / 2);
  for (let it = 0; it < 400 && !place(s); it++) s *= 1.02;
  const items = [];
  isles.forEach((q) => q.items.forEach((m) => { m.x += q.x; m.y += q.y; items.push(m); }));
  // (anything still touching, set apart)
  spread([...fixed, ...items], 40);
  // each district's name beyond its island, on the line out from the plaza through it
  const names = isles.map((q) => {
    let dx = q.x * (1 / k), dy = q.y;
    const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    const R = Math.max(...q.items.map((m) => (m.x - q.x) * dx + (m.y - q.y) * dy + (m.w / 2) * Math.abs(dx) + (m.h / 2) * Math.abs(dy)));
    const ax = dx > 0.42 ? 0 : dx < -0.42 ? 1 : 0.5, ay = dy > 0.42 ? 0 : dy < -0.42 ? 1 : 0.5;
    return { a: q.g.a, n: q.g.count, x: q.x + dx * (R + S * 0.3), y: q.y + dy * (R + S * 0.3), ax, ay };
  });
  const hon = P.map((p) => ({ x: p.x - p.w / 2, y: p.y - p.h / 2 - 12, w: p.w }));
  return { items: [...P, ...items], names, hon };
}

// ---------------------------------------------------------------- the map

export function createMap(host, opts) {
  const { ARTS, ofDomain, picks: hand, art, open, reduced, total, refresh } = opts;
  const { gsap } = window;
  // (no WebGL here: js/corner.js hangs the wall instead)
  const canvas = document.createElement('canvas');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  const coarse = !!opts.isTouch || matchMedia('(pointer: coarse)').matches;
  let narrow = isNarrow(innerWidth, innerHeight);
  const DPR = () => Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR());
  renderer.setClearColor(0x000000, 0);

  // ---------------------------------------------------------------- the page's part of it

  host.classList.add('is-on', 'is-map');
  // the heading, small, along the top: the line at the left, the count and how to use it at the right
  const head = el('header', 'cw-head cm-head');
  const title = el('h2', 'cw-title');
  title.id = 'cw-title';
  title.innerHTML = '<span class="cw-l1"><span>Artists in the middle of <em>becoming.</em></span></span>';
  const meta = el('p', 'cw-meta');
  meta.innerHTML = `<span>${total}</span><span>Drag to move round the map. Open any piece to meet its maker.</span>`;
  head.append(title, meta);
  const arriveHead = () => head.classList.add('is-in');
  if ('IntersectionObserver' in window && !reduced) new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { arriveHead(); ob.disconnect(); } }, { threshold: 0.2 }).observe(host);
  else arriveHead();

  // the map itself: the words under the art (the districts' names, the honours), the art, a ring for the keyboard
  const stage = el('div', 'cm-stage');
  stage.tabIndex = 0;
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-roledescription', 'map');
  stage.setAttribute('aria-label', 'Every piece on one map. Arrow keys move round it; plus comes closer, minus draws back, 0 shows the whole map.');
  const words = el('div', 'cm-words');
  words.setAttribute('aria-hidden', 'true');
  const ring = el('div', 'cm-ring');
  ring.setAttribute('aria-hidden', 'true');
  stage.append(words, canvas, ring);

  // along the foot: the filter, and the tools (put them back, draw back, come closer)
  const bar = el('div', 'cm-bar');
  const chipsEl = el('div', 'cw-chips');
  chipsEl.setAttribute('role', 'group');
  chipsEl.setAttribute('aria-label', 'Go to the work of');
  const tools = el('div', 'cm-tools');
  const tool = (cls, label, html) => { const b = el('button', cls); b.type = 'button'; b.setAttribute('aria-label', label); b.innerHTML = html; tools.append(b); return b; };
  const backBtn = tool('cm-back', 'Put every piece back where it was', 'Put them back');
  backBtn.hidden = true;
  const outBtn = tool('cm-tool', 'Draw back', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10"/></svg>');
  const inBtn = tool('cm-tool', 'Come closer', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10"/></svg>');
  bar.append(chipsEl, tools);
  const live = el('p', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  // every piece as a button, for the keyboard and for screen readers: reaching one brings the map to it
  const list = el('ul', 'sr-only cm-list');
  host.append(head, stage, bar, live, list);
  // where a piece is on the screen, for the room to fly from and back to
  const proxy = el('div', 'cm-proxy');
  proxy.setAttribute('aria-hidden', 'true');
  const pimg = el('img');
  pimg.alt = '';
  proxy.append(pimg);
  document.body.append(proxy);
  // its title, maker and domain beside the pointer (as on the wall)
  const say = el('p', 'cw-say');
  say.setAttribute('aria-hidden', 'true');
  document.body.append(say);

  // ---------------------------------------------------------------- the work

  const pickList = [];
  hand.forEach((q) => { if (!pickList.some((k) => k.pc === q.pc)) pickList.push(q); });
  const pickKeys = new Set(pickList.map((q) => q.pc.key));
  const every = shuffle(ARTS.flatMap((a) => ofDomain(a)), DAY);
  const doms = ARTS.filter((a) => every.some((pc) => pc.p.art === a.id)).sort((a, b) => a.name.localeCompare(b.name));
  const nameOf = (pc) => ARTS.find((a) => a.id === pc.p.art)?.name || '';
  const sayOf = (pc) => `${pc.w.title} · ${pc.p.name} · ${nameOf(pc)}`;
  // round the ring A to Z, clockwise; the district at the top turns with the day
  const start = DAY % doms.length;
  const groups = [...doms.slice(start), ...doms.slice(0, start)].map((a) => ({
    a, count: every.filter((pc) => pc.p.art === a.id).length,
    list: every.filter((pc) => pc.p.art === a.id && !pickKeys.has(pc.key)),
  }));
  // the order Previous and Next walk in the room: the plaza, then each district from the middle out
  const order = [...pickList.map((q) => q.pc), ...groups.flatMap((g) => g.list)];

  // the three.js side: one flat picture a piece, its pixels passed straight through
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const geo = new THREE.PlaneGeometry(1, 1);
  const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const FRAG = `uniform sampler2D map; uniform float uHas, uAlpha; varying vec2 vUv;
    void main() { vec3 c = mix(vec3(${NIGHT}), texture2D(map, vUv).rgb, uHas); gl_FragColor = vec4(c, uAlpha); }`;
  let top = 0;
  const items = order.map((pc, i) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: null }, uHas: { value: 0 }, uAlpha: { value: 1 } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = ++top;
    scene.add(mesh);
    const q = pickList.find((k) => k.pc === pc);
    const li = el('li');
    const btn = el('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', `${q ? `${q.honour}: ` : ''}${pc.w.title}, ${pc.w.kind.toLowerCase()} by ${pc.p.name}`);
    li.append(btn);
    list.append(li);
    return {
      pc, i, d: pc.p.art, pick: q ? pickList.indexOf(q) : -1, mesh, mat, btn,
      w: S, h: S, x: 0, y: 0, hx: 0, hy: 0, up: 0, has: 0, alpha: 1, alphaTo: 1,
      cur: -1, asked: -1, t0: null, url: '', urls: [],
    };
  });
  const byKey = new Map(items.map((m) => [m.pc.key, m]));
  list.setAttribute('aria-label', `Every piece, ${items.length} in all`);
  const place = (m) => {
    const s = 1 + m.up * 0.035;
    m.mesh.position.set(m.x, -m.y, 0);
    m.mesh.scale.set(m.w * s, m.h * s, 1);
  };

  // where the visitor has put pieces this visit, as offsets from where the map hangs them
  const KEEP = 'cm-moved';
  let moved = {};
  try { moved = JSON.parse(sessionStorage.getItem(KEEP) || '{}') || {}; } catch (e) { moved = {}; }
  const keep = () => {
    moved = {};
    items.forEach((m) => { const dx = m.x - m.hx, dy = m.y - m.hy; if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) moved[m.pc.key] = [Math.round(dx), Math.round(dy)]; });
    try { sessionStorage.setItem(KEEP, JSON.stringify(moved)); } catch (e) { /* (a browser that keeps nothing forgets them) */ }
    backBtn.hidden = !Object.keys(moved).length;
  };

  // the words: each district's name, its count beside it; the honour over each pick
  const nameEls = groups.map((g) => {
    const p = el('p', 'cm-name');
    p.append(el('span', '', g.a.name), el('b', '', String(g.count)));
    words.append(p);
    return { p, a: g.a, x: 0, y: 0, ax: 0.5, ay: 0.5, em: (g.a.name.length + 2) * 0.5, eh: 1, fs: 0 };
  });
  const honEls = pickList.map((q) => {
    const p = el('p', 'cm-hon');
    const h = q.honour || '';
    const at = h.lastIndexOf(' ');
    p.innerHTML = at > 0 ? `<span>${h.slice(0, at)} </span><em>${h.slice(at + 1)}</em>` : h;
    words.append(p);
    return { p, x: 0, y: 0, w: S, fs: 0, em: h.length * 0.5, short: false };
  });
  // (the names' own widths, once the type is in, so the whole map fits)
  const measure = () => {
    nameEls.forEach((n) => { n.p.style.fontSize = '100px'; n.em = n.p.offsetWidth / 100; n.eh = n.p.offsetHeight / 100; n.fs = 0; });
    honEls.forEach((h) => { h.p.classList.remove('is-short'); h.short = false; h.p.style.fontSize = '100px'; h.em = h.p.offsetWidth / 100; h.fs = 0; });
  };

  // ---------------------------------------------------------------- the camera

  // cam: the world point at the stage's middle, and how many screen pixels a unit of the map is
  const cam = { x: 0, y: 0, z: 0.4 };
  let W = 1, H = 1, safe = { l: 0, r: 1, t: 0, b: 1 }, B = { x0: -1, x1: 1, y0: -1, y1: 1 }, zFit = 0.4, zMax = 5, built = false, planK = 0;
  const toWorld = (sx, sy) => ({ x: cam.x + (sx - W / 2) / cam.z, y: cam.y + (sy - H / 2) / cam.z });
  const scx = () => (safe.l + safe.r) / 2, scy = () => (safe.t + safe.b) / 2;
  // the camera that puts a world box in the middle of the free part of the screen, as large as it fits
  const fitOf = (box, pad = 0.96) => {
    const z = Math.min((safe.r - safe.l) / (box.x1 - box.x0), (safe.b - safe.t) / (box.y1 - box.y0)) * pad;
    return { z, x: (box.x0 + box.x1) / 2 - (scx() - W / 2) / z, y: (box.y0 + box.y1) / 2 - (scy() - H / 2) / z };
  };
  // how far the camera may go at a zoom: past the map's edge by a third of a screen once it is larger than the
  // screen; held to the middle while it is not
  function limits(z) {
    const vw = (safe.r - safe.l) / z, vh = (safe.b - safe.t) / z, bw = B.x1 - B.x0, bh = B.y1 - B.y0;
    const ox = (scx() - W / 2) / z, oy = (scy() - H / 2) / z;
    const room = (bs, vs) => vs * 0.34 * clamp((bs / vs - 0.98) / 0.5, 0, 1);
    let x0 = B.x0 + vw / 2 - room(bw, vw), x1 = B.x1 - vw / 2 + room(bw, vw);
    let y0 = B.y0 + vh / 2 - room(bh, vh), y1 = B.y1 - vh / 2 + room(bh, vh);
    if (x0 > x1) x0 = x1 = (B.x0 + B.x1) / 2;
    if (y0 > y1) y0 = y1 = (B.y0 + B.y1) / 2;
    return { x0: x0 - ox, x1: x1 - ox, y0: y0 - oy, y1: y1 - oy };
  }
  const clampCam = (t) => { const L = limits(t.z); return { z: t.z, x: clamp(t.x, L.x0, L.x1), y: clamp(t.y, L.y0, L.y1) }; };
  // (past the nearest and farthest, it gives, and comes back when let go)
  const softZ = (z) => (z > zMax ? zMax * Math.pow(z / zMax, 0.3) : z < zFit ? zFit * Math.pow(z / zFit, 0.3) : z);

  // the box round everything (each piece where it hangs and where it was put, the names, the honours)
  function bounds() {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const add = (l, t, r, b) => { x0 = Math.min(x0, l); x1 = Math.max(x1, r); y0 = Math.min(y0, t); y1 = Math.max(y1, b); };
    items.forEach((m) => { add(m.hx - m.w / 2, m.hy - m.h / 2, m.hx + m.w / 2, m.hy + m.h / 2); add(m.x - m.w / 2, m.y - m.h / 2, m.x + m.w / 2, m.y + m.h / 2); });
    nameEls.forEach((n) => { const w = n.em * NAME, h = n.eh * NAME; add(n.x - w * n.ax, n.y - h * n.ay, n.x + w * (1 - n.ax), n.y + h * (1 - n.ay)); });
    const m = S * 0.2;
    B = { x0: x0 - m, x1: x1 + m, y0: y0 - m, y1: y1 + m };
  }

  // the stage's size, the free part of it (clear of the nav and the heading above, the filter below) and the plan
  function size() {
    const r = stage.getBoundingClientRect();
    const was = { W, H };
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    narrow = isNarrow(innerWidth, innerHeight);
    renderer.setPixelRatio(DPR());
    renderer.setSize(W, H, false);
    camera.left = -W / 2; camera.right = W / 2; camera.top = H / 2; camera.bottom = -H / 2;
    const g = parseFloat(getComputedStyle(bar).paddingLeft) || 16;
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 60;
    const hb = head.getBoundingClientRect().bottom - r.top;
    safe = { l: g, r: W - g, t: Math.max(nav + 12, hb + 8), b: H - bar.offsetHeight - 10 };
    return was.W !== W || was.H !== H;
  }
  const shapeK = () => clamp((safe.r - safe.l) / Math.max(1, safe.b - safe.t), 0.6, 2.3);
  // the city's shape: of a run of ellipses from tall to wide, the one that shows its pieces largest on this screen
  const made = {}; // (the islands, made once)
  function bestPlan() {
    const sw = safe.r - safe.l, sh = safe.b - safe.t;
    let best = null;
    for (let k = 0.55; k <= 2.45; k += 0.1) {
      const P = plan({ picks: pickList, groups, k, cache: made });
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      const add = (l, t, r, b) => { x0 = Math.min(x0, l); x1 = Math.max(x1, r); y0 = Math.min(y0, t); y1 = Math.max(y1, b); };
      P.items.forEach((m) => add(m.x - m.w / 2, m.y - m.h / 2, m.x + m.w / 2, m.y + m.h / 2));
      P.names.forEach((q, i) => { const n = nameEls[i], w = n.em * NAME, h = n.eh * NAME; add(q.x - w * q.ax, q.y - h * q.ay, q.x + w * (1 - q.ax), q.y + h * (1 - q.ay)); });
      const z = Math.min(sw / (x1 - x0), sh / (y1 - y0));
      if (!best || z > best.z) best = { z, P, k };
    }
    return best;
  }
  function build() {
    planK = shapeK();
    const { P } = bestPlan();
    P.items.forEach((q) => {
      const m = byKey.get(q.pc.key);
      const o = moved[m.pc.key];
      Object.assign(m, { w: q.w, h: q.h, hx: q.x, hy: q.y, x: q.x + (o?.[0] || 0), y: q.y + (o?.[1] || 0) });
      place(m);
    });
    P.names.forEach((q, i) => Object.assign(nameEls[i], { x: q.x, y: q.y, ax: q.ax, ay: q.ay }));
    P.hon.forEach((q, i) => Object.assign(honEls[i], { x: q.x, y: q.y, w: q.w }));
    backBtn.hidden = !Object.keys(moved).length;
    built = true;
    fit();
  }
  // the nearest and farthest: the whole map on the screen; one piece filling most of it
  function fit() {
    bounds();
    zFit = fitOf(B).z;
    zMax = Math.max(zFit * 2, (0.92 * Math.min(safe.r - safe.l, H - 40)) / (1.08 * S));
  }
  const whole = () => { const f = fitOf(B); return { x: f.x, y: f.y, z: zFit }; };

  // ---------------------------------------------------------------- drawing, only when something changes

  let raf = 0, last = 0, seen = !('IntersectionObserver' in window), dirty = true, flight = null, lastWant = 0;
  const fading = new Set();
  const glide = { on: false, vx: 0, vy: 0, page: 0 };
  let g = null; // (what the pointer is doing: press, pan, carry, pinch)
  const wake = () => { dirty = true; if (!raf) raf = requestAnimationFrame(frame); };
  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    const more = step(dt);
    if (seen && dirty) draw();
    dirty = more;
    if (now - lastWant > 220 || !more) { lastWant = now; wants(); }
    if (more || flight) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  // one step of everything that moves by itself: the glide after a throw, the edges giving back, a picture coming
  // in, a district dimming, a piece carried to the edge of the screen
  function step(dt) {
    let more = false;
    const holding = g && (g.kind === 'pan' || g.kind === 'pinch');
    if (glide.on) {
      cam.x += glide.vx * dt;
      cam.y += glide.vy * dt;
      const L = limits(cam.z), out = cam.x < L.x0 || cam.x > L.x1 || cam.y < L.y0 || cam.y > L.y1;
      const k = Math.pow(out ? 0.975 : 0.9955, dt);
      glide.vx *= k;
      glide.vy *= k;
      if (Math.hypot(glide.vx, glide.vy) * cam.z < 0.012) glide.on = false;
      more = true;
    }
    if (!holding && !flight) {
      const L = limits(cam.z), tx = clamp(cam.x, L.x0, L.x1), ty = clamp(cam.y, L.y0, L.y1);
      if (Math.abs(tx - cam.x) + Math.abs(ty - cam.y) > 0.2 / cam.z) {
        const e = 1 - Math.exp(-dt / 120);
        cam.x += (tx - cam.x) * e;
        cam.y += (ty - cam.y) * e;
        more = true;
      } else if (tx !== cam.x || ty !== cam.y) { cam.x = tx; cam.y = ty; }
    }
    // (a phone's flick that left the map for the page goes on as the page's own would)
    if (glide.page) {
      scrollTo(0, scrollY + glide.page * dt);
      glide.page *= Math.pow(0.998, dt);
      if (Math.abs(glide.page) < 0.03) glide.page = 0;
      more = true;
    }
    fading.forEach((m) => {
      const k = reduced ? 1 : 1 - Math.exp(-dt / 150);
      if (m.t0 || m.cur >= 0) m.has = Math.min(1, m.has + (reduced ? 1 : dt / 420));
      m.alpha += (m.alphaTo - m.alpha) * k;
      if (Math.abs(m.alphaTo - m.alpha) < 0.004) m.alpha = m.alphaTo;
      m.mat.uniforms.uHas.value = m.has * m.has * (3 - 2 * m.has);
      m.mat.uniforms.uAlpha.value = m.alpha;
      if ((m.has >= 1 || !(m.t0 || m.cur >= 0)) && m.alpha === m.alphaTo) fading.delete(m);
    });
    if (fading.size) more = true;
    if (g?.kind === 'carry' && g.edge) {
      const [ex, ey] = g.edge;
      if (ex || ey) {
        const vx = (ex * dt * 0.7) / cam.z, vy = (ey * dt * 0.7) / cam.z;
        cam.x += vx; cam.y += vy;
        g.item.x += vx; g.item.y += vy;
        place(g.item);
        more = true;
      }
    }
    return more;
  }

  // the words go where the map has them: a name at its place, never smaller than can be read, never huge
  const nameMax = () => (narrow ? 60 : 104);
  function placeWords() {
    nameEls.forEach((n) => {
      const fs = clamp(NAME * cam.z, 12, nameMax());
      if (Math.abs(fs - n.fs) > 0.2) { n.p.style.fontSize = `${fs.toFixed(1)}px`; n.fs = fs; }
      const sx = (n.x - cam.x) * cam.z + W / 2, sy = (n.y - cam.y) * cam.z + H / 2;
      n.p.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(${-n.ax * 100}%, ${-n.ay * 100}%)`;
    });
    honEls.forEach((h, i) => {
      const fs = clamp(17 * cam.z * 1.15, 11, narrow ? 17 : 21);
      if (Math.abs(fs - h.fs) > 0.2) { h.p.style.fontSize = `${fs.toFixed(1)}px`; h.fs = fs; }
      // (while the pick is narrower than its whole line, only the italic word: day, week, month)
      const short = h.em * fs > h.w * cam.z;
      if (short !== h.short) { h.p.classList.toggle('is-short', short); h.short = short; }
      const m = byKey.get(pickList[i].pc.key);
      // (it goes with its piece if the piece is moved)
      const sx = (h.x + (m.x - m.hx) - cam.x) * cam.z + W / 2, sy = (h.y + (m.y - m.hy) - cam.y) * cam.z + H / 2;
      h.p.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translateY(-100%)`;
    });
  }
  function draw() {
    camera.position.set(cam.x, -cam.y, 10);
    camera.zoom = cam.z;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    placeWords();
    if (focused) {
      const r = rectIn(focused);
      Object.assign(ring.style, { display: 'block', transform: `translate(${r.x.toFixed(1)}px, ${r.y.toFixed(1)}px)`, width: `${r.w.toFixed(1)}px`, height: `${r.h.toFixed(1)}px` });
    } else ring.style.display = 'none';
    head.classList.toggle('is-away', cam.z > zFit * 1.35);
    const o = cam.z <= zFit * 1.01, i = cam.z >= zMax * 0.99;
    if (outBtn.disabled !== o) outBtn.disabled = o;
    if (inBtn.disabled !== i) inBtn.disabled = i;
  }

  // ---------------------------------------------------------------- the pictures: far, middle, close, as needed

  const cache = new Map(); // url → { p (promise of a texture), tex, n (pieces using it), lv, t }
  const CAP = coarse ? [Infinity, 28, 3] : [Infinity, 64, 10];
  const thumbOf = (u, lv) => (u.includes(IW) ? (lv === 0 ? u.replace(IW, `${IW}thumb/`) : lv === 1 ? u.replace(IW, `${IW}mid/`) : u) : u);
  const urlOf = (m, lv) => (m.urls[lv] ? Promise.resolve(m.urls[lv]) : art(m.pc, SRC[lv]).then((u) => (m.urls[lv] = thumbOf(u, lv))));
  function texOf(url, lv) {
    let c = cache.get(url);
    if (c) { c.n++; c.t = performance.now(); return c.p; }
    c = { n: 1, lv, t: performance.now(), tex: null };
    c.p = new Promise((done, fail) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => done(img);
      img.onerror = fail;
      img.src = url;
    }).then((img) => {
      let src = img;
      // (far out, a small copy: the same picture, drawn smaller)
      if (lv === 0) {
        const k = Math.min(1, TINY / Math.max(img.naturalWidth, img.naturalHeight));
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.naturalWidth * k));
        cv.height = Math.max(1, Math.round(img.naturalHeight * k));
        const x = cv.getContext('2d');
        x.imageSmoothingQuality = 'high';
        x.drawImage(img, 0, 0, cv.width, cv.height);
        src = cv;
      }
      const tex = lv === 0 ? new THREE.CanvasTexture(src) : new THREE.Texture(src);
      tex.colorSpace = THREE.NoColorSpace; // (the art's own values, straight through)
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      renderer.initTexture(tex);
      c.tex = tex;
      return tex;
    });
    c.p.catch(() => cache.delete(url));
    cache.set(url, c);
    return c.p;
  }
  const release = (url) => { const c = cache.get(url); if (c) { c.n = Math.max(0, c.n - 1); c.t = performance.now(); } };
  // (the larger pictures nobody is looking at go, the oldest first, once there are too many)
  function evict() {
    [1, 2].forEach((lv) => {
      const mine = [...cache.entries()].filter(([, c]) => c.lv === lv && c.tex);
      if (mine.length <= CAP[lv]) return;
      mine.filter(([, c]) => !c.n).sort((a, b) => a[1].t - b[1].t).slice(0, mine.length - CAP[lv]).forEach(([u, c]) => { c.tex.dispose(); cache.delete(u); });
    });
  }
  // the picture a piece wants at this zoom: its longest side in the screen's pixels
  function levelOf(m) {
    const L = Math.max(m.w, m.h) * cam.z * DPR();
    if (L <= 300) return 0;
    if (L <= (coarse ? 980 : 820)) return 1;
    return 2;
  }
  const jobs = [];
  let busy = 0;
  const prio = (m) => Math.hypot(m.x - cam.x, m.y - cam.y);
  function ask(m, lv) {
    if (m.asked >= lv) return;
    m.asked = lv;
    jobs.push({ m, lv });
    pump();
  }
  function pump() {
    if (busy >= 4 || !jobs.length) return;
    jobs.sort((a, b) => a.lv - b.lv || prio(a.m) - prio(b.m));
    while (busy < 4 && jobs.length) {
      const { m, lv } = jobs.shift();
      busy++;
      load(m, lv).catch(() => { m.asked = m.cur; }).finally(() => { busy--; pump(); });
    }
  }
  async function load(m, lv) {
    const url = await urlOf(m, lv);
    const tex = await texOf(url, lv);
    if (lv === 0) {
      if (m.t0) { release(url); return; }
      m.t0 = tex;
      m.t0url = url;
      if (m.cur > 0) return;
    } else if (lv <= m.cur || levelOf(m) < lv || !nearView(m)) { release(url); if (m.asked === lv) m.asked = Math.max(0, m.cur); return; }
    if (m.cur > 0) release(m.url);
    m.mat.uniforms.map.value = tex;
    m.cur = lv;
    m.url = url;
    fading.add(m);
    wake();
  }
  // (back to the far picture, once a piece is far off or small)
  function down(m) {
    if (m.cur <= 0 || !m.t0) return;
    release(m.url);
    m.mat.uniforms.map.value = m.t0;
    m.cur = 0;
    m.asked = 0;
    m.url = m.t0url;
    dirty = true;
  }
  function nearView(m, k = 0.35) {
    const vw = W / cam.z, vh = H / cam.z, mx = vw * k, my = vh * k;
    return Math.abs(m.x - cam.x) < vw / 2 + mx + m.w / 2 && Math.abs(m.y - cam.y) < vh / 2 + my + m.h / 2;
  }
  function wants() {
    if (!built) return;
    items.forEach((m) => {
      const near = nearView(m), lv = near ? levelOf(m) : 0;
      if (lv > Math.max(m.cur, m.asked)) ask(m, lv);
      else if (m.cur > 0 && (!near || lv === 0)) down(m);
    });
    evict();
  }

  // ---------------------------------------------------------------- moving the camera

  const halt = () => { flight?.kill(); flight = null; glide.on = false; glide.page = 0; };
  // a flight: the zoom eased in its own measure (each step the same share closer), and the point being flown to kept
  // moving straight across the screen, so going in and moving across read as one move
  function flyTo(t, dur = 1.1, ease = 'power3.inOut') {
    halt();
    t = clampCam({ ...t, z: clamp(t.z, zFit, zMax) });
    if (reduced || !gsap || dur <= 0) { Object.assign(cam, t); wake(); wants(); return; }
    const from = { ...cam }, lz = Math.log(t.z / from.z), s = { p: 0 };
    flight = gsap.to(s, {
      p: 1, duration: dur, ease,
      onUpdate: () => {
        const z = from.z * Math.exp(lz * s.p);
        const q = Math.abs(lz) > 0.05 ? (1 / z - 1 / from.z) / (1 / t.z - 1 / from.z) : s.p;
        cam.z = z; cam.x = mix(from.x, t.x, q); cam.y = mix(from.y, t.y, q);
        wake();
      },
      onComplete: () => { flight = null; wake(); wants(); },
    });
  }
  // closer (or back) about a point of the screen, which stays where it is
  function zoomAt(sx, sy, z, dur = 0) {
    const w = toWorld(sx, sy);
    const t = { z, x: w.x - (sx - W / 2) / z, y: w.y - (sy - H / 2) / z };
    if (dur) flyTo(t, dur, 'power2.inOut');
    else { Object.assign(cam, t); wake(); }
  }
  const zoomBy = (f) => zoomAt(scx(), scy(), clamp(cam.z * f, zFit, zMax), 0.55);
  // (let go past the nearest or farthest: it comes back)
  function settleZoom(sx = scx(), sy = scy()) {
    if (cam.z > zMax * 1.001) zoomAt(sx, sy, zMax, 0.35);
    else if (cam.z < zFit * 0.999) flyTo(whole(), 0.45, 'power2.out');
  }
  // a piece brought near: its longest side about a third of the screen, in the middle of the free part
  function flyClose(m, dur = 0.9) {
    const side = clamp(0.36 * Math.min(safe.r - safe.l, safe.b - safe.t), 140, 320);
    const z = clamp(side / Math.max(m.w, m.h), zFit, zMax);
    flyTo({ z, x: m.x - (scx() - W / 2) / z, y: m.y - (scy() - H / 2) / z }, dur);
  }
  const overview = (dur = 1.1) => flyTo(whole(), dur);

  // ---------------------------------------------------------------- a piece, on the screen

  const stageRect = () => stage.getBoundingClientRect();
  // its place on the stage (with the lift of being carried)
  function rectIn(m) {
    const s = 1 + m.up * 0.035, w = m.w * s * cam.z, h = m.h * s * cam.z;
    return { x: (m.x - cam.x) * cam.z + W / 2 - w / 2, y: (m.y - cam.y) * cam.z + H / 2 - h / 2, w, h };
  }
  function at(sx, sy) {
    const p = toWorld(sx, sy);
    let best = null;
    items.forEach((m) => {
      const s = 1 + m.up * 0.035;
      if (Math.abs(p.x - m.x) <= (m.w * s) / 2 && Math.abs(p.y - m.y) <= (m.h * s) / 2 && (!best || m.mesh.renderOrder > best.mesh.renderOrder)) best = m;
    });
    return best;
  }
  function setProxy(m) {
    const sr = stageRect(), r = rectIn(m);
    Object.assign(proxy.style, { transform: `translate(${(sr.left + r.x).toFixed(1)}px, ${(sr.top + r.y).toFixed(1)}px)`, width: `${r.w.toFixed(1)}px`, height: `${r.h.toFixed(1)}px` });
    if (!m.url) pimg.removeAttribute('src');
    else if (pimg.getAttribute('src') !== m.url) pimg.src = m.url;
    return { art: proxy, img: pimg, b: m.btn };
  }
  const seqNow = () => (view ? order.filter((pc) => pc.p.art === view) : order);
  function openItem(m) {
    hideSay();
    open(m.pc, setProxy(m), seqNow());
  }
  // a click: it opens, or, while it is still too small to see well, it is brought near first
  function clickItem(m, type) {
    const r = rectIn(m);
    if (Math.min(r.w, r.h) >= (type === 'mouse' ? 28 : 56)) openItem(m);
    else flyClose(m);
  }

  // its words beside the pointer
  function showSay(pc, x, y) {
    say.textContent = sayOf(pc);
    say.classList.add('is-on');
    say.style.transform = `translate(${Math.round(Math.min(x + 16, innerWidth - say.offsetWidth - 12))}px, ${Math.round(Math.min(y + 18, innerHeight - 40))}px)`;
  }
  const hideSay = () => say.classList.remove('is-on');
  function hoverAt(p, e) {
    const m = at(p.x, p.y);
    stage.classList.toggle('is-over', !!m);
    if (m && e) showSay(m.pc, e.clientX, e.clientY); else hideSay();
  }

  // ---------------------------------------------------------------- hands on it

  const ptrs = new Map();
  let lastTap = { t: 0, x: 0, y: 0 };
  const SLOP = { mouse: 4, pen: 6, touch: 9 };
  const pos = (e) => { const r = stageRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const tooBig = (m) => { const r = rectIn(m); return r.h > (safe.b - safe.t) * 0.62 || r.w > (safe.r - safe.l) * 0.62; };
  const roomOpen = () => document.documentElement.classList.contains('cc-open');

  // a piece, picked up: it comes to the front a little larger (no shadow; it is the art, lifted)
  function pickUp(m, gs) {
    clearTimeout(gs.timer);
    gs.kind = 'carry';
    gs.item = m;
    gs.edge = [0, 0];
    m.mesh.renderOrder = ++top;
    hideSay();
    stage.classList.add('is-carrying');
    if (gsap && !reduced) gsap.to(m, { up: 1, duration: 0.22, ease: 'power2.out', onUpdate: () => { place(m); wake(); } });
    else { m.up = 1; place(m); wake(); }
  }
  function drop(gs) {
    const m = gs.item;
    stage.classList.remove('is-carrying');
    if (gsap && !reduced) gsap.to(m, { up: 0, duration: 0.3, ease: 'power2.out', onUpdate: () => { place(m); wake(); } });
    else { m.up = 0; place(m); wake(); }
    keep();
    bounds();
  }
  // the ground dragged: the map follows the hand; past its edge it gives; on a phone, what it cannot move up or down
  // goes to the page, as a scroll would
  function panBy(dx, dy, gs) {
    const L = limits(cam.z), now = performance.now();
    const give = (v, d, lo, hi) => v + ((v <= lo && d < 0) || (v >= hi && d > 0) ? d * 0.3 : d);
    cam.x = give(cam.x, -dx / cam.z, L.x0, L.x1);
    if (gs.type === 'mouse') cam.y = give(cam.y, -dy / cam.z, L.y0, L.y1);
    else {
      const ny = cam.y - dy / cam.z, cy = clamp(ny, Math.min(L.y0, cam.y), Math.max(L.y1, cam.y));
      cam.y = cy;
      const rest = (ny - cy) * cam.z;
      if (Math.abs(rest) > 0.01) { scrollTo(0, scrollY + rest); gs.paged = now; }
    }
    gs.samples.push({ t: now, dx, dy });
    while (gs.samples.length && now - gs.samples[0].t > 90) gs.samples.shift();
    wake();
  }
  function letGo(gs) {
    const ss = gs.samples, now = performance.now();
    if (!ss.length || now - ss[ss.length - 1].t > 60 || reduced) { wake(); return; }
    const span = Math.max(16, now - ss[0].t);
    let vx = ss.reduce((s, q) => s + q.dx, 0) / span, vy = ss.reduce((s, q) => s + q.dy, 0) / span;
    // (however hard it is thrown, it glides no faster than a hand moves it)
    const v = Math.hypot(vx, vy), cap = 3.2;
    if (v > cap) { vx *= cap / v; vy *= cap / v; }
    // (thrown while it was handing the move to the page: the page goes on, not the map)
    if (gs.paged && now - gs.paged < 80) { glide.page = -vy; glide.on = Math.abs(vx) > 0.05; glide.vx = -vx / cam.z; glide.vy = 0; }
    else { glide.on = true; glide.vx = -vx / cam.z; glide.vy = -vy / cam.z; }
    wake();
  }
  function beginPinch() {
    const [a, b] = [...ptrs.values()];
    if (g?.timer) clearTimeout(g.timer);
    if (g?.kind === 'carry') drop(g);
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    g = { kind: 'pinch', d0: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), z0: cam.z, w: toWorld(mid.x, mid.y), mid };
    stage.classList.add('is-panning');
  }
  function movePinch() {
    const [a, b] = [...ptrs.values()];
    const d = Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const z = softZ(g.z0 * (d / g.d0));
    cam.z = z;
    cam.x = g.w.x - (mid.x - W / 2) / z;
    cam.y = g.w.y - (mid.y - H / 2) / z;
    g.mid = mid;
    wake();
  }

  stage.addEventListener('pointerdown', (e) => {
    if (!built || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = pos(e);
    ptrs.set(e.pointerId, p);
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* (some pens) */ }
    halt();
    hideSay();
    if (ptrs.size === 2) { beginPinch(); return; }
    if (ptrs.size > 2) return;
    const hit = at(p.x, p.y);
    g = { kind: 'press', id: e.pointerId, type: e.pointerType || 'mouse', x0: p.x, y0: p.y, x: p.x, y: p.y, hit, samples: [] };
    // (on a phone a finger on a piece moves the map; held still a moment, it picks the piece up)
    if (hit && g.type !== 'mouse') {
      const gs = g;
      gs.timer = setTimeout(() => { if (g === gs && gs.kind === 'press') pickUp(hit, gs); }, 420);
    }
  });
  stage.addEventListener('pointermove', (e) => {
    const p = pos(e);
    if (!ptrs.has(e.pointerId)) { if (e.pointerType === 'mouse' && !g) hoverAt(p, e); return; }
    ptrs.set(e.pointerId, p);
    if (g?.kind === 'pinch') { movePinch(); return; }
    if (!g || g.id !== e.pointerId) return;
    if (g.kind === 'press') {
      if (Math.hypot(p.x - g.x0, p.y - g.y0) < (SLOP[g.type] || 6)) return;
      clearTimeout(g.timer);
      if (g.type === 'mouse' && g.hit && !tooBig(g.hit)) pickUp(g.hit, g);
      else { g.kind = 'pan'; stage.classList.add('is-panning'); }
    }
    const dx = p.x - g.x, dy = p.y - g.y;
    g.x = p.x;
    g.y = p.y;
    if (g.kind === 'pan') panBy(dx, dy, g);
    else if (g.kind === 'carry') {
      const m = g.item;
      m.x += dx / cam.z;
      m.y += dy / cam.z;
      place(m);
      // (carried to the edge of the screen, the map comes along under it)
      const E = 46, ex = p.x < E ? -(1 - p.x / E) : p.x > W - E ? 1 - (W - p.x) / E : 0, ey = p.y < E ? -(1 - p.y / E) : p.y > H - E ? 1 - (H - p.y) / E : 0;
      g.edge = [ex, ey];
      wake();
    }
  });
  function up(e, cancelled) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    try { stage.releasePointerCapture(e.pointerId); } catch (err) { /* (already gone) */ }
    if (g?.kind === 'pinch') {
      const mid = g.mid;
      if (ptrs.size === 1) {
        // (one finger left: it goes on moving the map)
        const [[id, p]] = [...ptrs.entries()];
        g = { kind: 'pan', id, type: 'touch', x0: p.x, y0: p.y, x: p.x, y: p.y, samples: [] };
      } else { g = null; stage.classList.remove('is-panning'); }
      settleZoom(mid.x, mid.y);
      return;
    }
    if (!g || g.id !== e.pointerId) return;
    clearTimeout(g.timer);
    const was = g;
    g = null;
    stage.classList.remove('is-panning');
    if (was.kind === 'press' && !cancelled) tap(was);
    else if (was.kind === 'pan') letGo(was);
    else if (was.kind === 'carry') drop(was);
    wake();
  }
  stage.addEventListener('pointerup', (e) => up(e, false));
  stage.addEventListener('pointercancel', (e) => up(e, true));
  stage.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !g) { hideSay(); stage.classList.remove('is-over'); } });
  function tap(was) {
    if (was.hit) { clickItem(was.hit, was.type); return; }
    // the ground, twice: closer, there
    const now = performance.now();
    if (now - lastTap.t < 340 && Math.hypot(was.x0 - lastTap.x, was.y0 - lastTap.y) < 30) {
      zoomAt(was.x0, was.y0, clamp(cam.z * 2.2, zFit, zMax), 0.6);
      lastTap.t = 0;
    } else lastTap = { t: now, x: was.x0, y: was.y0 };
  }
  // the wheel scrolls the page; a pinch on a trackpad (the wheel with ctrl) comes closer, and a sideways swipe moves
  // the map sideways
  stage.addEventListener('wheel', (e) => {
    if (!built) return;
    const p = pos(e);
    if (e.ctrlKey) {
      e.preventDefault();
      e.stopPropagation();
      halt();
      zoomAt(p.x, p.y, softZ(cam.z * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0105))));
      clearTimeout(wheelEnd);
      wheelEnd = setTimeout(() => settleZoom(p.x, p.y), 160);
    } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2) {
      e.preventDefault();
      e.stopPropagation();
      halt();
      const L = limits(cam.z);
      cam.x = clamp(cam.x + (e.deltaX * (e.deltaMode ? 16 : 1)) / cam.z, Math.min(L.x0, cam.x), Math.max(L.x1, cam.x));
      wake();
    }
  }, { passive: false });
  let wheelEnd = 0, gz = 1;
  // (Safari's own pinch, on a trackpad; on a phone the fingers are read above)
  stage.addEventListener('gesturestart', (e) => { e.preventDefault(); gz = cam.z; });
  stage.addEventListener('gesturechange', (e) => { e.preventDefault(); if (ptrs.size) return; const p = pos(e); zoomAt(p.x, p.y, softZ(gz * e.scale)); });
  stage.addEventListener('gestureend', (e) => { e.preventDefault(); if (!ptrs.size) settleZoom(); });
  // the keyboard: arrows move round, + and − come closer and draw back, 0 the whole map
  stage.addEventListener('keydown', (e) => {
    const d = 160 / cam.z;
    const move = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
    if (move) { e.preventDefault(); flyTo({ x: cam.x + move[0], y: cam.y + move[1], z: cam.z }, 0.35, 'power2.out'); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomBy(1.7); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomBy(1 / 1.7); }
    else if (e.key === '0') { e.preventDefault(); overview(0.8); }
  });
  outBtn.addEventListener('click', () => zoomBy(1 / 1.8));
  inBtn.addEventListener('click', () => zoomBy(1.8));
  // every piece put back where the map hangs it
  function putBack() {
    const off = items.filter((m) => Math.abs(m.x - m.hx) > 0.5 || Math.abs(m.y - m.hy) > 0.5);
    off.forEach((m) => {
      if (gsap && !reduced) gsap.to(m, { x: m.hx, y: m.hy, duration: 0.9, ease: 'power3.inOut', onUpdate: () => { place(m); wake(); }, onComplete: () => { keep(); bounds(); } });
      else { m.x = m.hx; m.y = m.hy; place(m); }
    });
    if (reduced || !gsap) { keep(); bounds(); wake(); }
    live.textContent = 'Every piece is back where it was';
  }
  backBtn.addEventListener('click', putBack);

  // the keyboard's way through the pieces: reaching one brings the map to it, its words under it, a ring round it
  let focused = null;
  items.forEach((m) => {
    m.btn.addEventListener('click', () => openItem(m));
    m.btn.addEventListener('focus', () => {
      if (!m.btn.matches(':focus-visible') || roomOpen()) return;
      focused = m;
      const r = rectIn(m);
      if (Math.min(r.w, r.h) < 60 || r.x < safe.l || r.y < safe.t || r.x + r.w > safe.r || r.y + r.h > safe.b) flyClose(m, 0.6);
      const sr = stageRect(), after = () => { const q = rectIn(m); showSay(m.pc, sr.left + q.x - 16, sr.top + q.y + q.h - 10); };
      if (flight) flight.eventCallback('onComplete', () => { flight = null; wake(); wants(); after(); }); else after();
      wake();
    });
    m.btn.addEventListener('blur', () => { if (focused === m) { focused = null; hideSay(); wake(); } });
  });

  // ---------------------------------------------------------------- the filter: a domain flies you to its district

  let view = null;
  const chips = [{ id: null, label: 'All', n: items.length }, ...doms.map((a) => ({ id: a.id, label: a.name, n: every.filter((pc) => pc.p.art === a.id).length }))].map((c) => {
    const b = el('button', 'cw-chip');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(c.id === null));
    if (c.id) { const i = el('i'); i.style.background = lift(opts.COLOR?.[c.id] || '#888', 0.35); i.setAttribute('aria-hidden', 'true'); b.append(i); }
    b.append(el('span', 'cw-chip-t', c.label), el('span', 'cw-chip-n', String(c.n)));
    b.addEventListener('click', () => select(c.id !== null && view === c.id ? null : c.id));
    chipsEl.append(b);
    return { b, id: c.id };
  });
  function districtBox(id) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const add = (l, t, r, b) => { x0 = Math.min(x0, l); x1 = Math.max(x1, r); y0 = Math.min(y0, t); y1 = Math.max(y1, b); };
    items.filter((m) => m.d === id && m.pick < 0).forEach((m) => add(m.x - m.w / 2, m.y - m.h / 2, m.x + m.w / 2, m.y + m.h / 2));
    const n = nameEls.find((q) => q.a.id === id);
    if (n) { const w = n.em * NAME, h = n.eh * NAME; add(n.x - w * n.ax, n.y - h * n.ay, n.x + w * (1 - n.ax), n.y + h * (1 - n.ay)); }
    const m = S * 0.3;
    return { x0: x0 - m, x1: x1 + m, y0: y0 - m, y1: y1 + m };
  }
  function select(id, dur = 1.25) {
    view = id;
    chips.forEach((c) => c.b.setAttribute('aria-pressed', String(c.id === id)));
    items.forEach((m) => { m.alphaTo = !id || m.d === id ? 1 : DIM; if (m.alphaTo !== m.alpha) fading.add(m); });
    nameEls.forEach((n) => n.p.classList.toggle('is-dim', !!id && n.a.id !== id));
    honEls.forEach((h, i) => h.p.classList.toggle('is-dim', !!id && pickList[i].pc.p.art !== id));
    hideSay();
    if (!id) { live.textContent = `Showing all ${items.length} pieces`; overview(dur); return; }
    const a = ARTS.find((q) => q.id === id), n = every.filter((pc) => pc.p.art === id).length;
    live.textContent = `Showing ${n} pieces of ${a.name.toLowerCase()}`;
    const f = fitOf(districtBox(id), 0.92);
    flyTo({ ...f, z: Math.min(f.z, zMax * 0.6) }, dur);
  }
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || view === null || roomOpen()) return;
    const r = host.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    select(null);
  });

  // ---------------------------------------------------------------- arriving, and the screen changing

  // you arrive drawn back over the whole map; the first time it is seen it draws back from close over the plaza
  let arrived = false;
  function arrive() {
    if (arrived || !built) return;
    arrived = true;
    if (reduced || !gsap) return;
    const w = whole(), z = Math.min(zMax * 0.7, zFit * 2.5);
    Object.assign(cam, { z, x: -(scx() - W / 2) / z, y: -(scy() - H / 2) / z });
    flyTo(w, 2.3, 'power2.inOut');
  }
  if (!seen) {
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }, { rootMargin: '200px 0px' }).observe(host);
    new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { arrive(); ob.disconnect(); } }, { threshold: 0.45 }).observe(host);
  }
  function layout(force = false) {
    const changed = size();
    if (!changed && built && !force) return;
    if (!built || force || Math.abs(shapeK() - planK) / planK > 0.06) build();
    else fit();
    Object.assign(cam, view ? (() => { const f = fitOf(districtBox(view), 0.92); return { ...f, z: Math.min(f.z, zMax * 0.6) }; })() : whole());
    wake();
    wants();
  }
  // the first plan waits for the type, so the heading's height and the names' widths are right
  layout(true);
  items.slice().sort((a, b) => Math.hypot(a.hx, a.hy) - Math.hypot(b.hx, b.hy)).forEach((m) => ask(m, 0));
  Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => { measure(); layout(true); refresh?.(); });
  refresh?.();

  const api = {
    // where a piece hangs here, to fly from and back to (with the room open, the map is moved under it to the piece,
    // so closing flies it home)
    home(pc) {
      const m = byKey.get(pc.key), hr = host.getBoundingClientRect();
      if (!m || hr.bottom <= 0 || hr.top >= innerHeight) return null;
      let r = rectIn(m);
      const inView = r.x + r.w > 0 && r.x < W && r.y + r.h > 0 && r.y < H && r.w >= 2;
      if (!inView) {
        if (!roomOpen()) return null;
        halt();
        const z = clamp(cam.z, zFit, zMax);
        Object.assign(cam, clampCam({ z, x: m.x - (scx() - W / 2) / z, y: m.y - (scy() - H / 2) / z }));
        draw();
        r = rectIn(m);
        if (!(r.x + r.w > 0 && r.x < W && r.y + r.h > 0 && r.y < H)) return null;
      }
      return setProxy(m);
    },
    layout: () => layout(false),
    select,
    get view() { return view; },
    order, head, sayOf,
    // (for testing: the middle pictures for everything now)
    paintAll: () => items.forEach((m) => ask(m, 1)),
    tiles: items,
    chapters: [],
    deck: [],
    deal() {}, arrive: arriveHead,
  };
  if (opts.local) {
    window.__map = {
      cam, items, byKey, cache, safe: () => safe, B: () => B, get zFit() { return zFit; }, get zMax() { return zMax; },
      fly: flyTo, zoomAt, zoomBy, overview, whole, select, flyClose, putBack, wants, layout, draw, renderer, scene, at, rectIn,
      // (the pane stalls frames: n steps at once)
      tick: (n = 1) => { for (let i = 0; i < n; i++) { const more = step(16); dirty = dirty || more; } draw(); wants(); },
      open: (key) => openItem(byKey.get(key) || items[0]),
      pick: (key, dx, dy) => { const m = byKey.get(key) || items[0]; m.x += dx; m.y += dy; place(m); keep(); bounds(); wake(); },
      get g() { return g; }, get view() { return view; },
    };
  }
  return api;
}

// a domain's colour, lifted towards the paper so it reads on the night (as the wall's)
function lift(hex, k = 0.5) {
  const n = parseInt(hex.slice(1), 16), p = [242, 243, 239];
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v + (p[i] - v) * k));
  return `rgb(${c.join(',')})`;
}
