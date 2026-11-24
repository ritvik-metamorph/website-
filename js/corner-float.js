// The Creative Corner's floating gallery (23 Nov; creative.html #works, js/corner.js, css/main.css "the map", .is-float).
// The user: the wide gallery, where everything is consistent, looks good; the map's islands do not ("these separate ones
// don't look good at all… remove this one, it makes no sense"). Instead a floating canvas: with All, every piece on one
// level, all of it there to be found; choose a domain (say graphic design) and the rest move back a little and dull
// while its pieces rise, so you see at once which are whose. The map is behind ?corner=map (js/corner-map.js).
// - Every piece on one even field: columns of one width and one gap everywhere, each piece at its own shape, never
//   cropped, no captions (title, maker and domain beside the pointer, as on the wall); the day's shuffle, so nobody is
//   first, and no piece set apart from the rest. The field takes the screen's shape (wide on a laptop, tall on a phone)
//   and is larger than it: you arrive close enough to see the art, the field going on past every edge.
// - Drag to move round it: it glides to a stop, past its edge it eases back, and the whole field leans a little the way
//   it is moved, as a sheet on water does, then lies flat again. Pinch (on a trackpad or a phone), the + and − at the
//   foot or a double click to come closer or draw back, from the whole field down to one piece. The wheel scrolls the
//   page, and on a phone what the field cannot move up or down goes to the page.
// - The filter along the foot: All, then the nine A to Z. A domain: its pieces rise towards you and the rest sink back
//   and dull, in a wave from the middle of the screen out. Nothing moves across, so every piece stays where you saw it;
//   if few of the chosen are in view, the field draws back until some are. All, the chosen one again, or Escape lays
//   them all level.
// - A click opens the piece in the room (js/corner.js); one still too small to see well is brought close first.
// Drawn with three.js through a camera with depth (a piece that rises comes nearer, so it is larger and moves faster
// under the hand than the field sunk behind it), drawn only when something changes; the art's own pixels passed
// straight through, a sunk piece only darkened and greyed while it is sunk; far, middle and close pictures as needed.

import * as THREE from '../assets/vendor/three.module.min.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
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

// the field in its own measure: every piece one column wide (S), at its own shape; one gap everywhere
const S = 100;
const GAP = 9;
const FOV = 30; // the camera's view, top to bottom, in degrees: little, so the field reads flat until it moves
const TANH = Math.tan((FOV * Math.PI) / 360);
const RISE = 0.08; // how far a chosen piece comes towards you, as a share of the camera's height over the field
const SINK = 0.16; // how far the rest go back
const LEAN = 0.05; // the most the field leans while it is moved, in radians (about three degrees)
const TINY = 256; // the far picture's longest side, in pixels
const SRC = [256, 720, 1600]; // the far, middle and close pictures (the stand-ins' thumb/, mid/ and own files)
const IW = '/corner/insomniac/';
const NIGHT = '0.050, 0.060, 0.080'; // (a piece's place before its picture comes: a shade off the night)

// the field: columns of one width, each piece put under the shortest column so far, the whole centred on the middle;
// k, the screen's free shape (width over height): the columns that make the field about that shape
function fieldOf(list, k) {
  const hOf = (pc) => S / (pc.ratio || 0.8);
  const avg = list.reduce((s, pc) => s + hOf(pc) + GAP, 0) / list.length;
  const C = clamp(Math.round(Math.sqrt((k * list.length * avg) / (S + GAP))), 3, 24);
  const cols = new Array(C).fill(0);
  const out = list.map((pc) => {
    const h = hOf(pc);
    let c = 0;
    for (let i = 1; i < C; i++) if (cols[i] < cols[c] - 0.5) c = i;
    const y = cols[c];
    cols[c] += h + GAP;
    return { pc, w: S, h, x: (c - (C - 1) / 2) * (S + GAP), y: y + h / 2 };
  });
  const tall = Math.max(...cols) - GAP;
  out.forEach((m) => { m.y -= tall / 2; });
  return { items: out, C };
}

// (23 Nov, for the world of artists, js/corner-world.js: only, one domain's work alone, with no filter; heading and lead,
// its own words; back, a way out { label, go }; destroy() gives back everything it took)
export function createFloat(host, opts) {
  const { ARTS, ofDomain, art, open, reduced, total, refresh, only = null } = opts;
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

  host.classList.add('is-on', 'is-map', 'is-float');
  // the heading, small, along the top: the line at the left, the count and how to use it at the right
  const head = el('header', 'cw-head cm-head');
  const title = el('h2', 'cw-title');
  title.id = 'cw-title';
  title.innerHTML = `<span class="cw-l1"><span>${opts.heading || 'Artists in the middle of <em>becoming.</em>'}</span></span>`;
  const meta = el('p', 'cw-meta');
  meta.innerHTML = `<span>${total}</span><span>${opts.lead || 'Drag to look round. Open any piece to meet its maker.'}</span>`;
  head.append(title, meta);
  const arriveHead = () => head.classList.add('is-in');
  const obs = [];
  if ('IntersectionObserver' in window && !reduced) { const o = new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { arriveHead(); ob.disconnect(); } }, { threshold: 0.2 }); o.observe(host); obs.push(o); }
  else arriveHead();

  // the field itself: the art, a ring for the keyboard
  const stage = el('div', 'cm-stage');
  stage.tabIndex = 0;
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-roledescription', 'gallery');
  stage.setAttribute('aria-label', 'Every piece on one field. Arrow keys move round it; plus comes closer, minus draws back, 0 shows all of it.');
  const ring = el('div', 'cm-ring');
  ring.setAttribute('aria-hidden', 'true');
  stage.append(canvas, ring);

  // along the foot: the filter, and the tools (draw back, come closer)
  const bar = el('div', 'cm-bar');
  const chipsEl = el('div', 'cw-chips');
  chipsEl.setAttribute('role', 'group');
  chipsEl.setAttribute('aria-label', 'Bring forward the work of');
  const tools = el('div', 'cm-tools');
  const tool = (cls, label, html) => { const b = el('button', cls); b.type = 'button'; b.setAttribute('aria-label', label); b.innerHTML = html; tools.append(b); return b; };
  const outBtn = tool('cm-tool', 'Draw back', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10"/></svg>');
  const inBtn = tool('cm-tool', 'Come closer', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10"/></svg>');
  bar.append(chipsEl, tools);
  // (the way back out, at the start of the bar)
  if (opts.back) { const b = el('button', 'cm-back cm-out'); b.type = 'button'; b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 8H3M7.5 3.5 3 8l4.5 4.5"/></svg><span>${opts.back.label}</span>`; b.addEventListener('click', () => opts.back.go()); bar.prepend(b); }
  // (one domain alone: no filter)
  if (only) chipsEl.style.display = 'none';
  const live = el('p', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  // every piece as a button, for the keyboard and for screen readers: reaching one brings the field to it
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

  const every = shuffle(ARTS.filter((a) => !only || a.id === only).flatMap((a) => ofDomain(a)), DAY);
  const doms = ARTS.filter((a) => every.some((pc) => pc.p.art === a.id)).sort((a, b) => a.name.localeCompare(b.name));
  const nameOf = (pc) => ARTS.find((a) => a.id === pc.p.art)?.name || '';
  const sayOf = (pc) => `${pc.w.title} · ${pc.p.name} · ${nameOf(pc)}`;
  // the order Previous and Next walk in the room: the field's own
  const order = every;

  // the three.js side: one flat picture a piece, its pixels passed straight through (a sunk one darkened and greyed)
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1e5);
  const geo = new THREE.PlaneGeometry(1, 1);
  const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const FRAG = `uniform sampler2D map; uniform float uHas, uDim; varying vec2 vUv;
    void main() {
      vec3 c = mix(vec3(${NIGHT}), texture2D(map, vUv).rgb, uHas);
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(c, vec3(l), 0.6 * uDim) * (1.0 - 0.7 * uDim);
      gl_FragColor = vec4(c, 1.0);
    }`;
  const items = order.map((pc, i) => {
    const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: null }, uHas: { value: 0 }, uDim: { value: 0 } }, vertexShader: VERT, fragmentShader: FRAG });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);
    const li = el('li');
    const btn = el('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', `${pc.w.title}, ${pc.w.kind.toLowerCase()} by ${pc.p.name}`);
    li.append(btn);
    list.append(li);
    return {
      pc, i, d: pc.p.art, mesh, mat, btn, w: S, h: S, x: 0, y: 0,
      lv: 0, lvTo: 0, wait: 0, has: 0, cur: -1, asked: -1, t0: null, url: '', urls: [],
    };
  });
  const byKey = new Map(items.map((m) => [m.pc.key, m]));
  list.setAttribute('aria-label', `Every piece, ${items.length} in all`);

  // ---------------------------------------------------------------- the camera

  // cam: the point of the field at the stage's middle, and how many screen pixels a unit of the field is (at its own
  // level); the camera's height over the field follows from that
  const cam = { x: 0, y: 0, z: 0.4 };
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  let W = 1, H = 1, safe = { l: 0, r: 1, t: 0, b: 1 }, B = { x0: -1, x1: 1, y0: -1, y1: 1 }, zFit = 0.4, zMax = 5, zStart = 1, built = false, planK = 0, cols = 1;
  const heightOf = (z) => H / (2 * TANH * z);
  const toWorld = (sx, sy) => ({ x: cam.x + (sx - W / 2) / cam.z, y: cam.y + (sy - H / 2) / cam.z });
  const scx = () => (safe.l + safe.r) / 2, scy = () => (safe.t + safe.b) / 2;
  // a piece's level: how far it has come towards you (or gone back), and how much larger that makes it on the screen
  const zOf = (m, D = heightOf(cam.z)) => (m.lv >= 0 ? m.lv * RISE : m.lv * SINK) * D;
  const grow = (m) => { const D = heightOf(cam.z); return D / (D - zOf(m, D)); };
  // the camera that puts a box of the field in the middle of the free part of the screen, as large as it fits
  const fitOf = (box, pad = 0.96) => {
    const z = Math.min((safe.r - safe.l) / (box.x1 - box.x0), (safe.b - safe.t) / (box.y1 - box.y0)) * pad;
    return { z, x: (box.x0 + box.x1) / 2 - (scx() - W / 2) / z, y: (box.y0 + box.y1) / 2 - (scy() - H / 2) / z };
  };
  // how far the camera may go at a zoom: past the field's edge by a third of a screen once it is larger than the
  // screen; held to the middle while it is not
  function limits(z) {
    const vw = (safe.r - safe.l) / z, vh = (safe.b - safe.t) / z, bw = B.x1 - B.x0, bh = B.y1 - B.y0;
    const ox = (scx() - W / 2) / z, oy = (scy() - H / 2) / z;
    const room = (bs, vs) => vs * 0.3 * clamp((bs / vs - 0.98) / 0.5, 0, 1);
    let x0 = B.x0 + vw / 2 - room(bw, vw), x1 = B.x1 - vw / 2 + room(bw, vw);
    let y0 = B.y0 + vh / 2 - room(bh, vh), y1 = B.y1 - vh / 2 + room(bh, vh);
    if (x0 > x1) x0 = x1 = (B.x0 + B.x1) / 2;
    if (y0 > y1) y0 = y1 = (B.y0 + B.y1) / 2;
    return { x0: x0 - ox, x1: x1 - ox, y0: y0 - oy, y1: y1 - oy };
  }
  const clampCam = (t) => { const L = limits(t.z); return { z: t.z, x: clamp(t.x, L.x0, L.x1), y: clamp(t.y, L.y0, L.y1) }; };
  // (past the nearest and farthest, it gives, and comes back when let go)
  const softZ = (z) => (z > zMax ? zMax * Math.pow(z / zMax, 0.3) : z < zFit ? zFit * Math.pow(z / zFit, 0.3) : z);

  // the box round every piece
  function bounds() {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    items.forEach((m) => { x0 = Math.min(x0, m.x - m.w / 2); x1 = Math.max(x1, m.x + m.w / 2); y0 = Math.min(y0, m.y - m.h / 2); y1 = Math.max(y1, m.y + m.h / 2); });
    const p = S * 0.25;
    B = { x0: x0 - p, x1: x1 + p, y0: y0 - p, y1: y1 + p };
  }

  // the stage's size, the free part of it (clear of the nav and the heading above, the filter below)
  function size() {
    const r = stage.getBoundingClientRect();
    const was = { W, H };
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    narrow = isNarrow(innerWidth, innerHeight);
    renderer.setPixelRatio(DPR());
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const g = parseFloat(getComputedStyle(bar).paddingLeft) || 16;
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 60;
    const hb = head.getBoundingClientRect().bottom - r.top;
    safe = { l: g, r: W - g, t: Math.max(nav + 12, hb + 8), b: H - bar.offsetHeight - 10 };
    return was.W !== W || was.H !== H;
  }
  const shapeK = () => clamp((safe.r - safe.l) / Math.max(1, safe.b - safe.t), 0.5, 2.6);
  function build() {
    planK = shapeK();
    const F = fieldOf(order, planK);
    cols = F.C;
    F.items.forEach((q) => { const m = byKey.get(q.pc.key); Object.assign(m, { w: q.w, h: q.h, x: q.x, y: q.y }); m.mesh.position.set(m.x, -m.y, 0); m.mesh.scale.set(m.w, m.h, 1); });
    built = true;
    fit();
  }
  // the farthest: the whole field on the screen; the nearest: one piece filling most of it; where you arrive: close
  // enough to see the art (about six columns across on a laptop, between two and three on a phone)
  function fit() {
    bounds();
    zFit = fitOf(B).z;
    zMax = Math.max(zFit * 2, (0.9 * Math.min(safe.r - safe.l, safe.b - safe.t)) / (1.6 * S));
    const across = narrow ? 2.6 : clamp((safe.r - safe.l) / 235, 4.5, 7.5);
    zStart = clamp((safe.r - safe.l) / (across * (S + GAP)), zFit, zMax * 0.8);
  }
  const whole = () => { const f = fitOf(B); return { x: f.x, y: f.y, z: zFit }; };
  const startView = () => clampCam({ z: zStart, x: (B.x0 + B.x1) / 2 - (scx() - W / 2) / zStart, y: (B.y0 + B.y1) / 2 - (scy() - H / 2) / zStart });

  // ---------------------------------------------------------------- drawing, only when something changes

  let raf = 0, last = 0, seen = !('IntersectionObserver' in window), dirty = true, flight = null, lastWant = 0, dead = false;
  const fading = new Set(), rising = new Set();
  const glide = { on: false, vx: 0, vy: 0, page: 0 };
  const hand = { vx: 0, vy: 0, t: 0 }; // (how fast the hand is moving the field, for its lean)
  let g = null; // (what the pointer is doing: press, pan, pinch)
  const wake = () => { if (dead) return; dirty = true; if (!raf) raf = requestAnimationFrame(frame); };
  function frame(now) {
    raf = 0;
    if (dead) return;
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    const more = step(dt);
    if (seen && dirty) draw();
    dirty = more;
    if (now - lastWant > 220 || !more) { lastWant = now; wants(); }
    if (more || flight) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  // one step of everything that moves by itself: the glide after a throw, the edges giving back, the lean settling, a
  // picture coming in, pieces rising and sinking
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
    // (a phone's flick that left the field for the page goes on as the page's own would)
    if (glide.page) {
      scrollTo(0, scrollY + glide.page * dt);
      glide.page *= Math.pow(0.998, dt);
      if (Math.abs(glide.page) < 0.03) glide.page = 0;
      more = true;
    }
    // the lean: the way the field is being moved (by the hand, or gliding on), as a sheet on water leans; flat at rest
    if (!reduced) {
      let vx = 0, vy = 0;
      if (g?.kind === 'pan' && performance.now() - hand.t < 90) { vx = hand.vx; vy = hand.vy; }
      else if (glide.on) { vx = -glide.vx * cam.z; vy = -glide.vy * cam.z; }
      lean.tx = clamp(vy * 0.03, -LEAN, LEAN);
      lean.ty = clamp(vx * 0.03, -LEAN, LEAN);
      // (the side it is moved towards comes a little nearer, as if the hand lifted it)
      const e = 1 - Math.exp(-dt / 170);
      lean.x += (lean.tx - lean.x) * e;
      lean.y += (lean.ty - lean.y) * e;
      if (Math.abs(lean.x) + Math.abs(lean.y) > 2e-4 || lean.tx || lean.ty) more = true;
      else { lean.x = 0; lean.y = 0; }
    }
    fading.forEach((m) => {
      if (m.t0 || m.cur >= 0) m.has = Math.min(1, m.has + (reduced ? 1 : dt / 420));
      m.mat.uniforms.uHas.value = m.has * m.has * (3 - 2 * m.has);
      if (m.has >= 1 || !(m.t0 || m.cur >= 0)) fading.delete(m);
    });
    if (fading.size) more = true;
    // rising and sinking: each waits its turn in the wave, then eases to its level
    rising.forEach((m) => {
      if (m.wait > 0) { m.wait -= dt; return; }
      const e = reduced ? 1 : 1 - Math.exp(-dt / 210);
      m.lv += (m.lvTo - m.lv) * e;
      if (Math.abs(m.lvTo - m.lv) < 0.002) { m.lv = m.lvTo; rising.delete(m); }
      m.mat.uniforms.uDim.value = Math.max(0, -m.lv);
    });
    if (rising.size) more = true;
    return more;
  }

  function draw() {
    const D = heightOf(cam.z);
    // (each piece kept over its own place on the field: one that has come nearer is drawn in towards the camera's line
    // by as much as nearness would carry it out, so it stays where it hung, only larger; one gone back, only smaller.
    // So nothing moves across, and the depth shows in the size, the dimming and the parallax while the field leans)
    items.forEach((m) => {
      const z = zOf(m, D), k = (D - z) / D;
      m.mesh.position.set(cam.x + (m.x - cam.x) * k, -(cam.y + (m.y - cam.y) * k), z);
      m.mesh.scale.set(m.w * k, m.h * k, 1);
    });
    // the camera over the point it looks at, tipped a little round it while the field leans
    const tx = cam.x, ty = -cam.y;
    camera.position.set(tx + Math.sin(lean.y) * D, ty - Math.sin(lean.x) * D, Math.cos(lean.x) * Math.cos(lean.y) * D);
    camera.up.set(0, 1, 0);
    camera.lookAt(tx, ty, 0);
    camera.near = D * 0.2;
    camera.far = D * 3;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    if (focused) {
      const r = rectIn(focused);
      Object.assign(ring.style, { display: 'block', transform: `translate(${r.x.toFixed(1)}px, ${r.y.toFixed(1)}px)`, width: `${r.w.toFixed(1)}px`, height: `${r.h.toFixed(1)}px` });
    } else ring.style.display = 'none';
    head.classList.toggle('is-away', cam.z > zStart * 1.5);
    // (a ground under the field may follow it: the globe's region drifts under its gallery)
    opts.onView?.(cam);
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
      if (!dead) renderer.initTexture(tex);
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
    const L = Math.max(m.w, m.h) * cam.z * grow(m) * DPR();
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
    if (dead || busy >= 4 || !jobs.length) return;
    jobs.sort((a, b) => a.lv - b.lv || prio(a.m) - prio(b.m));
    while (busy < 4 && jobs.length) {
      const { m, lv } = jobs.shift();
      busy++;
      load(m, lv).catch(() => { m.asked = m.cur; }).finally(() => { busy--; pump(); });
    }
  }
  async function load(m, lv) {
    const url = await urlOf(m, lv);
    if (dead) return;
    const tex = await texOf(url, lv);
    // (closed while it was coming: nothing to show it on)
    if (dead) { tex.dispose(); return; }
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

  // ---------------------------------------------------------------- a piece, on the screen

  const stageRect = () => stage.getBoundingClientRect();
  // its place on the stage, at its level (nearer, larger; further back, smaller; always over its own place)
  function rectIn(m) {
    const s = grow(m), w = m.w * cam.z * s, h = m.h * cam.z * s;
    return { x: W / 2 + (m.x - cam.x) * cam.z - w / 2, y: H / 2 + (m.y - cam.y) * cam.z - h / 2, w, h };
  }
  function at(sx, sy) {
    let best = null;
    items.forEach((m) => {
      const r = rectIn(m);
      if (sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h && (!best || m.lv > best.lv)) best = m;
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
  const roomOpen = () => document.documentElement.classList.contains('cc-open');

  // the field dragged: it follows the hand; past its edge it gives; on a phone, what it cannot move up or down goes to
  // the page, as a scroll would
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
    const span = Math.max(16, now - gs.samples[0].t);
    hand.vx = gs.samples.reduce((s, q) => s + q.dx, 0) / span;
    hand.vy = gs.samples.reduce((s, q) => s + q.dy, 0) / span;
    hand.t = now;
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
    // (thrown while it was handing the move to the page: the page goes on, not the field)
    if (gs.paged && now - gs.paged < 80) { glide.page = -vy; glide.on = Math.abs(vx) > 0.05; glide.vx = -vx / cam.z; glide.vy = 0; }
    else { glide.on = true; glide.vx = -vx / cam.z; glide.vy = -vy / cam.z; }
    wake();
  }
  function beginPinch() {
    const [a, b] = [...ptrs.values()];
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
    g = { kind: 'press', id: e.pointerId, type: e.pointerType || 'mouse', x0: p.x, y0: p.y, x: p.x, y: p.y, hit: at(p.x, p.y), samples: [] };
  });
  stage.addEventListener('pointermove', (e) => {
    const p = pos(e);
    if (!ptrs.has(e.pointerId)) { if (e.pointerType === 'mouse' && !g) hoverAt(p, e); return; }
    ptrs.set(e.pointerId, p);
    if (g?.kind === 'pinch') { movePinch(); return; }
    if (!g || g.id !== e.pointerId) return;
    if (g.kind === 'press') {
      if (Math.hypot(p.x - g.x0, p.y - g.y0) < (SLOP[g.type] || 6)) return;
      g.kind = 'pan';
      stage.classList.add('is-panning');
    }
    const dx = p.x - g.x, dy = p.y - g.y;
    g.x = p.x;
    g.y = p.y;
    panBy(dx, dy, g);
  });
  function up(e, cancelled) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    try { stage.releasePointerCapture(e.pointerId); } catch (err) { /* (already gone) */ }
    if (g?.kind === 'pinch') {
      const mid = g.mid;
      if (ptrs.size === 1) {
        // (one finger left: it goes on moving the field)
        const [[id, p]] = [...ptrs.entries()];
        g = { kind: 'pan', id, type: 'touch', x0: p.x, y0: p.y, x: p.x, y: p.y, samples: [] };
      } else { g = null; stage.classList.remove('is-panning'); }
      settleZoom(mid.x, mid.y);
      return;
    }
    if (!g || g.id !== e.pointerId) return;
    const was = g;
    g = null;
    stage.classList.remove('is-panning');
    if (was.kind === 'press' && !cancelled) tap(was);
    else if (was.kind === 'pan') letGo(was);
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
  // the field sideways
  let wheelEnd = 0, gz = 1;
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
      const L = limits(cam.z), dx = (e.deltaX * (e.deltaMode ? 16 : 1)) / cam.z;
      cam.x = clamp(cam.x + dx, Math.min(L.x0, cam.x), Math.max(L.x1, cam.x));
      hand.vx = -e.deltaX / 16; hand.vy = 0; hand.t = performance.now();
      wake();
    }
  }, { passive: false });
  // (Safari's own pinch, on a trackpad; on a phone the fingers are read above)
  stage.addEventListener('gesturestart', (e) => { e.preventDefault(); gz = cam.z; });
  stage.addEventListener('gesturechange', (e) => { e.preventDefault(); if (ptrs.size) return; const p = pos(e); zoomAt(p.x, p.y, softZ(gz * e.scale)); });
  stage.addEventListener('gestureend', (e) => { e.preventDefault(); if (!ptrs.size) settleZoom(); });
  // the keyboard: arrows move round, + and − come closer and draw back, 0 all of it
  stage.addEventListener('keydown', (e) => {
    const d = 160 / cam.z;
    const move = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
    if (move) { e.preventDefault(); flyTo({ x: cam.x + move[0], y: cam.y + move[1], z: cam.z }, 0.35, 'power2.out'); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomBy(1.7); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomBy(1 / 1.7); }
    else if (e.key === '0') { e.preventDefault(); flyTo(whole(), 0.8); }
  });
  outBtn.addEventListener('click', () => zoomBy(1 / 1.8));
  inBtn.addEventListener('click', () => zoomBy(1.8));

  // the keyboard's way through the pieces: reaching one brings the field to it, its words under it, a ring round it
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

  // ---------------------------------------------------------------- the filter: a domain's work rises, the rest sinks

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
  // how many of a domain's pieces a view of the field shows (their middles inside the free part of the screen)
  const shownAt = (t, id) => {
    const vw = (safe.r - safe.l) / t.z, vh = (safe.b - safe.t) / t.z, cx = t.x + (scx() - W / 2) / t.z, cy = t.y + (scy() - H / 2) / t.z;
    return items.filter((m) => m.d === id && Math.abs(m.x - cx) < vw / 2 && Math.abs(m.y - cy) < vh / 2).length;
  };
  function select(id, dur = 1.1) {
    view = id;
    chips.forEach((c) => c.b.setAttribute('aria-pressed', String(c.id === id)));
    // (on a phone the filter runs past the screen's edge: the one chosen is brought into it)
    const on = chips.find((c) => c.id === id)?.b;
    if (on && chipsEl.scrollWidth > chipsEl.clientWidth + 1) {
      const l = on.offsetLeft - chipsEl.offsetLeft, r = l + on.offsetWidth;
      if (l < chipsEl.scrollLeft + 12 || r > chipsEl.scrollLeft + chipsEl.clientWidth - 12) chipsEl.scrollTo({ left: Math.max(0, l - 24), behavior: reduced ? 'auto' : 'smooth' });
    }
    hideSay();
    // the wave: the pieces nearest the middle of the screen move first, the farthest last
    const cx = scx(), cy = scy();
    let far = 1;
    items.forEach((m) => { const r = rectIn(m); m.sd = Math.hypot(r.x + r.w / 2 - cx, r.y + r.h / 2 - cy); far = Math.max(far, m.sd); });
    items.forEach((m) => {
      const to = !id ? 0 : m.d === id ? 1 : -1;
      if (to === m.lvTo && m.lv === to) return;
      m.lvTo = to;
      m.wait = reduced ? 0 : (Math.min(m.sd, far) / far) * 380;
      rising.add(m);
    });
    if (!id) live.textContent = `All ${items.length} pieces, level`;
    else {
      const a = ARTS.find((q) => q.id === id), n = items.filter((m) => m.d === id).length;
      live.textContent = `${n} pieces of ${a.name.toLowerCase()} brought forward`;
      // (if few of them are in view, the field draws back, about the same middle, until some are: never more than
      // twice as far, so the art stays the art)
      const want = Math.min(4, n), least = Math.max(zFit, cam.z / 2);
      if (shownAt(cam, id) < want) {
        let t = { ...cam };
        for (let it = 0; it < 24 && t.z > least * 1.001 && shownAt(t, id) < want; it++) {
          const z = Math.max(least, t.z * 0.88), c = toWorld(scx(), scy());
          t = clampCam({ z, x: c.x - (scx() - W / 2) / z, y: c.y - (scy() - H / 2) / z });
        }
        flyTo(t, dur);
      }
    }
    wake();
  }
  const onEsc = (e) => {
    if (e.key !== 'Escape' || view === null || roomOpen()) return;
    const r = host.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    select(null);
  };
  addEventListener('keydown', onEsc);

  // ---------------------------------------------------------------- arriving, and the screen changing

  // you arrive close enough to see the art, in the middle of the field; the first time it is seen it draws back to
  // there from a little closer, so it reads as a thing that moves
  let arrived = false;
  function arrive() {
    if (arrived || !built) return;
    arrived = true;
    if (reduced || !gsap) return;
    const t = startView(), z = Math.min(zMax * 0.8, zStart * 1.55);
    Object.assign(cam, { z, x: t.x + (scx() - W / 2) / zStart - (scx() - W / 2) / z, y: t.y + (scy() - H / 2) / zStart - (scy() - H / 2) / z });
    flyTo(t, 2.1, 'power2.inOut');
  }
  if (!seen) {
    const a = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }, { rootMargin: '200px 0px' });
    const b = new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { arrive(); ob.disconnect(); } }, { threshold: 0.45 });
    a.observe(host); b.observe(host); obs.push(a, b);
  } else arrive();
  function layout(force = false) {
    const changed = size();
    if (!changed && built && !force) return;
    if (!built || force || Math.abs(shapeK() - planK) / planK > 0.06) build();
    else fit();
    Object.assign(cam, startView());
    wake();
    wants();
  }
  layout(true);
  items.slice().sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)).forEach((m) => ask(m, 0));
  Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => { layout(true); refresh?.(); });
  refresh?.();

  const api = {
    // where a piece hangs here, to fly from and back to (with the room open, the field is moved under it to the
    // piece, so closing flies it home)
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
    tiles: items,
    chapters: [],
    deck: [],
    deal() {}, arrive: arriveHead,
    // everything it took given back: its frames, its listeners, its pictures, its drawing surface, its words on the page
    destroy() {
      dead = true;
      halt();
      if (raf) cancelAnimationFrame(raf);
      raf = 0; built = false;
      obs.forEach((o) => o.disconnect());
      removeEventListener('keydown', onEsc);
      cache.forEach((c) => c.tex?.dispose());
      cache.clear();
      geo.dispose();
      items.forEach((m) => m.mat.dispose());
      renderer.dispose();
      renderer.forceContextLoss?.();
      proxy.remove(); say.remove();
      host.replaceChildren();
    },
  };
  if (opts.local) {
    window.__float = {
      cam, items, byKey, cache, lean, safe: () => safe, B: () => B, get zFit() { return zFit; }, get zMax() { return zMax; }, get zStart() { return zStart; }, get cols() { return cols; },
      fly: flyTo, zoomAt, zoomBy, whole, startView, select, flyClose, wants, layout, draw, renderer, scene, camera, at, rectIn,
      // (the pane stalls frames: n steps at once)
      tick: (n = 1) => { for (let i = 0; i < n; i++) { const more = step(16); dirty = dirty || more; } draw(); wants(); },
      open: (key) => openItem(byKey.get(key) || items[0]),
      // (a lean by hand, to see it: x and y in radians)
      leanTo: (x = 0, y = 0) => { lean.x = x; lean.y = y; draw(); },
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
