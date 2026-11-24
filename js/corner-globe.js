// The Creative Corner's world as a globe (23 Nov; a variant for the client, stacked on creative.html, alone with
// ?corner=globe; js/corner.js, css/main.css "the globe").
// The user, with a dotted globe from a research site: "an explorable and draggable earth type structure… earth would be
// right", with the different regions on it; the dots map looked odd because its lands' shapes were off: take the world
// map as the guide, where one land is very large, some are joined, one is small and apart; draggable, explorable,
// premium, as financial sites use.
// - The Earth printed in dots a degree apart (the continents and larger islands written in code, js/globe-land.js), in
//   the blue before dawn on the night; only the side facing you, the dots growing a little towards you. It turns slowly
//   by itself; drag it to turn it (tipped no further than its poles allow), and it glides on when let go.
// - The nine domains are nine regions of it, each a part of the world (a continent, or a part of one, or islands), with a
//   fine gap of no dots between two regions; a glass tag for each, its name and count, on the side facing you. Point at a
//   region (or its tag) and its dots light and three of its pieces rise over the tag. Which domain has which region is
//   fixed, not ranked, and says nothing about where its artists live: the world here is a picture of the corner.
// - A click turns the globe to bring the region to you and flies down into it, landing in that domain's own floating
//   gallery (js/corner-float.js); "The world" (or Escape) flies back up. "Every piece" lands in the whole gallery.
// three.js: one cloud of points and a dark body behind it, drawn only while the globe is on the screen.

import * as THREE from '../assets/vendor/three.module.min.js';
import { createFloat } from './corner-float.js';
import { LAND, WATER } from './globe-land.js';
import { BRAND, brandOff, orb } from './brand.js';

const D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const isNarrow = (W, H) => W <= H || (W < 900 && H > 520);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; };
const DAY = Math.floor(Date.now() / 864e5);
const IW = '/corner/insomniac/';
const STEP = 1.1; // the dots, this many degrees apart
const FOV = 30;
const NEAR = 1.05; // (where the flight down stops: this far over the region, its whole shape in view behind its gallery)
const noise2 = (seed) => {
  const r = (x, y) => { let h = Math.imul((x * 374761393 + y * 668265263) ^ seed, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = r(xi, yi), b = r(xi + 1, yi), c = r(xi, yi + 1), d = r(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
};
// a direction on the globe (longitude 0 faces you at the start)
const dirOf = (la, lo) => { const a = la * D2R, b = lo * D2R; return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)]; };

// the land, drawn on a picture of the world (longitude across, latitude down) and read back
function landMask() {
  const W = 2048, H = 1024, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  const P = ([lo, la]) => [((lo + 180) / 360) * W, ((90 - la) / 180) * H];
  const fill = (polys) => polys.forEach((poly) => { x.beginPath(); poly.forEach((p, i) => { const [a, b] = P(p); if (i) x.lineTo(a, b); else x.moveTo(a, b); }); x.closePath(); x.fill(); });
  x.fillStyle = '#fff';
  fill(LAND);
  x.globalCompositeOperation = 'destination-out';
  fill(WATER);
  const d = x.getImageData(0, 0, W, H).data;
  const at = (lo, la) => { lo = ((lo + 540) % 360) - 180; const i = clamp(Math.floor(((lo + 180) / 360) * W), 0, W - 1), j = clamp(Math.floor(((90 - la) / 180) * H), 0, H - 1); return d[(j * W + i) * 4 + 3] > 127; };
  at.canvas = c;
  return at;
}
// the nine regions' seats on the world: the Americas north and south, Europe, Africa, west and south Asia, north Asia,
// east Asia, the islands of the Indies, Australia and the ocean's islands (large, joined, small and apart, as the world is)
const SEATS = [[50, -102], [-14, -60], [52, 14], [10, 18], [28, 64], [62, 102], [35, 114], [0, 115], [-26, 140]];
function regionsOf(land) {
  const seatV = SEATS.map(([la, lo]) => dirOf(la, lo));
  const n1 = noise2(5), n2 = noise2(9);
  // (a region's border wanders a little, as borders do: the place is nudged by a smooth noise before its nearest seat)
  const at = (la, lo) => {
    const v = dirOf(la, lo), nx = v[0] * 2.6 + v[1] * 1.3, nz = v[2] * 2.6 - v[1] * 1.1;
    const wl = la + (n1(nx + 7, nz + 3) - 0.5) * 9, wo = lo + (n2(nx + 2, nz + 9) - 0.5) * 13;
    const w = dirOf(wl, wo);
    let best = 0, bd = -2;
    seatV.forEach((s, i) => { const d = w[0] * s[0] + w[1] * s[1] + w[2] * s[2]; if (d > bd) { bd = d; best = i; } });
    return best;
  };
  // the dots, row by row of latitude, as many in a row as its length allows; none on a border, so regions stand apart
  const pos = [], reg = [], sums = SEATS.map(() => [0, 0, 0, 0]);
  for (let la = -56; la <= 83; la += STEP) {
    const n = Math.max(1, Math.round((360 * Math.cos(la * D2R)) / STEP));
    for (let k = 0; k < n; k++) {
      const lo = -180 + ((k + 0.5) * 360) / n;
      if (!land(lo, la)) continue;
      const t = at(la, lo), dl = STEP * 0.8, dlo = dl / Math.max(0.2, Math.cos(la * D2R));
      if ([[dl, 0], [-dl, 0], [0, dlo], [0, -dlo]].some(([a, b]) => land(lo + b, la + a) && at(la + a, lo + b) !== t)) continue;
      const v = dirOf(la, lo);
      pos.push(v[0], v[1], v[2]);
      reg.push(t);
      sums[t][0] += v[0]; sums[t][1] += v[1]; sums[t][2] += v[2]; sums[t][3]++;
    }
  }
  // the regions on a grid, half a degree a cell: what is under the pointer, and (as a picture) which hatching each land takes
  const grid = new Int8Array(720 * 360).fill(-1), ids = new Uint8Array(720 * 360);
  for (let j = 0; j < 360; j++) for (let i = 0; i < 720; i++) { const la = 89.75 - j / 2, lo = -179.75 + i / 2; if (land(lo, la)) { const t = at(la, lo); grid[j * 720 + i] = t; ids[j * 720 + i] = (t + 1) * 28; } }
  const centres = sums.map(([x, y, z, n]) => { const l = Math.hypot(x, y, z) || 1; return { v: new THREE.Vector3(x / l, y / l, z / l), n }; });
  return { pos, reg, grid, ids, centres };
}

export function createGlobe(host, opts) {
  const { ARTS, ofDomain, art, reduced, total, refresh } = opts;
  const { gsap } = window;
  const canvas = document.createElement('canvas');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  renderer.setClearColor(0x000000, 0);
  host.classList.add('is-on', 'is-map', 'is-globe');

  // ---------------------------------------------------------------- the page's part of it

  const head = el('header', 'cw-head cm-head cwd-head');
  const title = el('h2', 'cw-title');
  title.id = 'cw-title';
  title.innerHTML = '<span class="cw-l1"><span>The world of <em>artists.</em></span></span>';
  const meta = el('p', 'cw-meta');
  meta.innerHTML = `<span>${total}</span><span>Drag to turn the world. Choose a region to go in.</span>`;
  head.append(title, meta);
  const arriveHead = () => head.classList.add('is-in');
  if ('IntersectionObserver' in window && !reduced) new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { arriveHead(); ob.disconnect(); } }, { threshold: 0.2 }).observe(host);
  else arriveHead();
  const stage = el('div', 'cwd-stage cg-stage');
  canvas.className = 'cg-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const tags = el('div', 'cg-tags');
  const peek = el('div', 'cg-peek');
  peek.setAttribute('aria-hidden', 'true');
  stage.append(canvas, tags, peek);
  // (23 Nov, later; the user: the brand's gradient on the earth too, "a fade out fade in effect") the air: the dawn
  // round the world's edge, behind it (drawn in size(), drawAir)
  const air = brandOff() ? null : el('canvas', 'cg-air');
  if (air) { air.setAttribute('aria-hidden', 'true'); stage.prepend(air); }
  const bar = el('div', 'cm-bar cwd-bar');
  const chipsEl = el('div', 'cw-chips');
  chipsEl.setAttribute('role', 'group');
  chipsEl.setAttribute('aria-label', 'Go to the region of');
  const allBtn = el('button', 'cw-chip cwd-all');
  allBtn.type = 'button';
  allBtn.append(el('span', 'cw-chip-t', 'Every piece'));
  chipsEl.append(allBtn);
  bar.append(chipsEl);
  const live = el('p', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  const inner = el('div', 'cwd-inner');
  inner.hidden = true;
  host.append(head, stage, bar, inner, live);

  // ---------------------------------------------------------------- the world and its regions

  const every = ARTS.flatMap((a) => ofDomain(a));
  const doms = ARTS.filter((a) => every.some((pc) => pc.p.art === a.id)).sort((a, b) => a.name.localeCompare(b.name));
  const LM = landMask(), R = regionsOf(LM);
  const order = doms.slice().sort((a, b) => hash(`${a.id}·globe`) - hash(`${b.id}·globe`));
  const regions = SEATS.map((_, i) => {
    const a = order[i % order.length], list = every.filter((pc) => pc.p.art === a.id);
    const tag = el('button', 'cg-tag');
    tag.type = 'button';
    tag.innerHTML = `<i aria-hidden="true"></i><span>${a.name}</span><b>${list.length}</b>`;
    tag.setAttribute('aria-label', `${a.name}, ${list.length} pieces. Go in.`);
    tags.append(tag);
    return { i, a, list, n: list.length, artists: new Set(list.map((pc) => pc.p.name)).size, c: R.centres[i].v, tag, face: 0, sx: 0, sy: 0, pk: null };
  });
  doms.forEach((a) => {
    const q = regions.find((r) => r.a.id === a.id);
    if (!q) return;
    const b = el('button', 'cw-chip');
    b.type = 'button';
    b.append(el('span', 'cw-chip-t', a.name), el('span', 'cw-chip-n', String(q.n)));
    b.addEventListener('click', () => enter(q));
    chipsEl.append(b);
  });

  // ---------------------------------------------------------------- three.js

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 100);
  const globe = new THREE.Group();
  globe.rotation.order = 'XYZ';
  scene.add(globe);
  // (23 Nov, later: the user, "a better thing than dots": the globe is engraved, the bank's own craft; the dots stay
  // behind ?globe=dots, backup globe-dots-before-engraved-2026-11-23)
  const DOTS = /[?&]globe=dots\b/.test(location.search);
  let surf;
  if (DOTS) {
    // the dots: the side facing you only, a little larger towards you, the region pointed at lit
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(R.pos, 3));
    geo.setAttribute('aT', new THREE.Float32BufferAttribute(R.reg, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uHot: { value: -1 }, uSize: { value: 1 } },
      vertexShader: `attribute float aT; uniform float uHot, uSize; varying float vA, vHot;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float f = dot(normalize(wp.xyz - c), normalize(cameraPosition - wp.xyz));
          vA = smoothstep(0.0, 0.3, f);
          vHot = step(abs(aT - uHot), 0.5);
          vec4 mv = viewMatrix * wp;
          gl_PointSize = uSize * (0.62 + 0.38 * f) / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vA, vHot;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = (1.0 - smoothstep(0.3, 0.5, d)) * vA;
          if (a < 0.01) discard;
          gl_FragColor = vec4(mix(vec3(0.42, 0.53, 0.8), vec3(0.97, 0.98, 1.0), vHot), a * mix(0.82, 1.0, vHot));
        }`,
      transparent: true, depthWrite: false,
    });
    globe.add(new THREE.Points(geo, mat));
    // the body: the night a shade lighter, its edge catching a little of the blue (so the globe is a thing, not a cloud)
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.992, 72, 48), new THREE.ShaderMaterial({
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vV; void main() { float f = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0); vec3 c = vec3(0.045, 0.065, 0.11) * (0.55 + 0.45 * f) + vec3(0.23, 0.31, 0.5) * pow(1.0 - f, 4.0) * 0.55; gl_FragColor = vec4(c, 1.0); }',
    }));
    body.renderOrder = -1;
    globe.add(body);
    surf = mat;
  } else {
    // the engraving: each region's land hatched in fine lines at its own angle, as old maps told one territory from the
    // next, the lines thicker where the light falls and thinner in the shade (an engraver's tone is the weight of his
    // line), the coast one fine line, the sea the night with a faint graticule, an engraved edge round the whole
    const landTex = new THREE.CanvasTexture(LM.canvas);
    landTex.flipY = false;
    landTex.generateMipmaps = false;
    landTex.minFilter = THREE.LinearFilter;
    landTex.magFilter = THREE.LinearFilter;
    landTex.wrapS = THREE.RepeatWrapping;
    const idTex = new THREE.DataTexture(R.ids, 720, 360, THREE.RedFormat, THREE.UnsignedByteType);
    idTex.minFilter = THREE.NearestFilter;
    idTex.magFilter = THREE.NearestFilter;
    idTex.wrapS = THREE.RepeatWrapping;
    idTex.needsUpdate = true;
    // each region's hatching: lines turned by its own angle from the parallels, about its own middle
    const ANG = [0, 62, 124, 22, 84, 146, 42, 104, 166];
    const axes = R.centres.map(({ v }, i) => {
      const east = new THREE.Vector3(0, 1, 0).cross(v).normalize(), t = ANG[i] * D2R;
      return new THREE.Vector3(0, 1, 0).multiplyScalar(Math.cos(t)).addScaledVector(east, Math.sin(t)).normalize();
    });
    surf = new THREE.ShaderMaterial({
      uniforms: { uLand: { value: landTex }, uId: { value: idTex }, uHot: { value: -1 }, uFreq: { value: 50 }, uAxis: { value: axes }, uLight: { value: new THREE.Vector3(-0.45, 0.62, 0.64).normalize() } },
      vertexShader: 'varying vec3 vP; varying vec3 vWN; varying vec3 vV; void main() { vP = position; vec4 wp = modelMatrix * vec4(position, 1.0); vWN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: `uniform sampler2D uLand; uniform sampler2D uId; uniform float uHot, uFreq; uniform vec3 uAxis[9]; uniform vec3 uLight;
        varying vec3 vP; varying vec3 vWN; varying vec3 vV;
        // a line every whole number of s, half w wide (in periods), smooth at its edge; where lines are finer than the
        // pixels they fade to their average, so the edge of the globe never shimmers
        float lines(float s, float w) {
          float f = abs(fract(s + 0.5) - 0.5), d = fwidth(s);
          float a = 1.0 - smoothstep(w - d * 0.75, w + d * 0.75, f);
          return mix(a, 2.0 * w, smoothstep(0.3, 0.7, d));
        }
        void main() {
          vec3 n = normalize(vP), N = normalize(vWN), V = normalize(vV);
          float lat = asin(clamp(n.y, -1.0, 1.0)), lon = atan(n.x, n.z);
          vec2 uv = vec2(lon / 6.2831853 + 0.5, 0.5 - lat / 3.1415926);
          float facing = clamp(dot(N, V), 0.0, 1.0);
          float light = clamp(dot(N, uLight) * 0.7 + 0.38, 0.0, 1.0);
          // the sea: the night, a shade lighter towards you, its parallels and meridians every fifteen degrees, faint
          vec3 col = vec3(0.032, 0.046, 0.08) * (0.55 + 0.45 * facing);
          float g = max(lines(lat * 57.29578 / 15.0, 0.018), lines(lon * 57.29578 / 15.0, 0.018) * step(abs(lat), 1.35));
          col += vec3(0.24, 0.31, 0.5) * 0.09 * g;
          // the land, engraved
          float m = texture2D(uLand, uv).a, landA = smoothstep(0.4, 0.6, m);
          int id = int(floor(texture2D(uId, uv).r * 255.0 / 28.0 + 0.5)) - 1;
          if (id >= 0 && landA > 0.0) {
            float hot = abs(float(id) - uHot) < 0.5 ? 1.0 : 0.0;
            float ln = lines(dot(n, uAxis[id]) * uFreq, mix(0.07, 0.2, light) + 0.04 * hot);
            vec3 ink = mix(vec3(0.5, 0.6, 0.84) * (0.66 + 0.45 * light), vec3(0.93, 0.95, 1.0), hot);
            col = mix(col, mix(col, ink, ln), landA);
          }
          // the coast: one fine line where the land meets the sea
          float coast = 1.0 - smoothstep(0.0, 1.3, abs(m - 0.5) / max(fwidth(m), 1e-4));
          col = mix(col, vec3(0.74, 0.8, 0.92), coast * 0.78 * (0.4 + 0.6 * facing));
          // the edge: the night deepening into an engraved circle
          col *= 0.72 + 0.28 * smoothstep(0.0, 0.35, facing);
          col += vec3(0.34, 0.42, 0.62) * (1.0 - smoothstep(0.0, 0.05, facing)) * 0.55;
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(1, 192, 128), surf));
  }

  // ---------------------------------------------------------------- the screen

  let W = 1, H = 1, DPR = 1, safe = { l: 0, r: 1, t: 0, b: 1 }, D = 4, gy = 0, Rpx = 300, front = new THREE.Vector3(0, 0.6, 0.8), baseFreq = 60;
  const aimP = new THREE.Vector3();
  const view = { yaw: 0.08, pitch: 0.24 }; // (it opens on Europe and Africa, the Atlantic and the Americas' edge at the left)
  const cam0 = new THREE.Vector3();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), sphere = new THREE.Sphere(new THREE.Vector3(), 1);
  function size() {
    const r = host.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    DPR = Math.min(2, devicePixelRatio || 1);
    renderer.setPixelRatio(DPR);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const g = parseFloat(getComputedStyle(bar).paddingLeft) || 16;
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 60;
    const hb = head.getBoundingClientRect().bottom - r.top;
    safe = { l: g, r: W - g, t: Math.max(nav + 12, hb + 4), b: H - bar.offsetHeight - 8 };
    // the globe as a dome rising from the foot, close: on a phone too, closer still, wider than the screen (23 Nov, the
    // user: the whole Earth on a phone spoils the look; as the laptop's half Earth, more zoomed in)
    const ph = isNarrow(innerWidth, innerHeight);
    Rpx = ph ? Math.min(1.02 * W, 0.6 * H) : Math.min(0.355 * W, 0.74 * H);
    const cy = H * 0.99;
    const tan = Math.tan((FOV * D2R) / 2);
    D = (H / 2) / (Rpx * tan);
    const k = (H / 2) / (D * tan);
    gy = -(cy - H / 2) / k;
    globe.position.set(0, gy, 0);
    sphere.center.set(0, gy, 0);
    cam0.set(0, 0, D);
    camera.position.copy(cam0);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // the dots' size: about three fifths of the space between two, at the front
    if (DOTS) surf.uniforms.uSize.value = 0.62 * (STEP * D2R) * DPR * (H / 2) / tan;
    // (the engraving: a line about every four and a half pixels at the front, at any size of screen)
    else { baseFreq = Rpx / 4.5; surf.uniforms.uFreq.value = baseFreq; }
    drawAir(cy);
    // the place on the globe you look at most squarely: where a region is turned to, to be gone into
    ndc.set(0, 1 - (2 * clamp(cy - 0.62 * Rpx, safe.t + 20, safe.b - 20)) / H);
    ray.setFromCamera(ndc, camera);
    const hit = new THREE.Vector3();
    if (ray.ray.intersectSphere(sphere, hit)) front = hit.sub(sphere.center).normalize();
  }

  // the air round the world: the brand's dawn (js/brand.js) seen at its edge, as the sky is round the earth at the blue
  // hour: the blue hour close round the edge, the deep further out, gone by half a radius beyond; and the orbits let go
  // along the horizon, first light where the engraving's light comes from (above, to the left), the blue hour beside it,
  // the deep across the rest. Drawn at half size (it is only soft light), once a resize. It comes up as the world comes
  // into view and goes as it leaves, and is put away while you fly into a region (css: .cg-air)
  function drawAir(cy) {
    if (!air) return;
    const k = 0.5, w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
    if (air.width !== w || air.height !== h) { air.width = w; air.height = h; }
    const x = air.getContext('2d'), cx = W / 2, R0 = Rpx;
    x.setTransform(k, 0, 0, k, 0, 0);
    x.clearRect(0, 0, W, H);
    // (gone well before the heading's band, so it never meets an edge there)
    const g = x.createRadialGradient(cx, cy, R0 * 0.92, cx, cy, R0 * 1.36);
    [[0, 'rgba(47, 81, 200, 0.2)'], [0.18, 'rgba(79, 124, 240, 0.44)'], [0.32, 'rgba(47, 81, 200, 0.27)'], [0.55, 'rgba(22, 36, 92, 0.13)'], [0.78, 'rgba(22, 36, 92, 0.04)'], [1, 'rgba(22, 36, 92, 0)']].forEach(([t, c]) => g.addColorStop(t, c));
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    const at = (deg, r, hex, a, out = 1.02) => { const t = (deg * Math.PI) / 180; orb(x, cx + Math.cos(t) * R0 * out, cy - Math.sin(t) * R0 * out, r * R0, hex, a); };
    at(160, 0.4, BRAND.deep, 0.42);
    at(124, 0.34, BRAND.blue, 0.42);
    at(128, 0.16, BRAND.light, 0.3, 1.0);
    at(100, 0.3, BRAND.glow, 0.3);
    at(62, 0.32, BRAND.blue, 0.3);
    at(28, 0.42, BRAND.deep, 0.45);
  }

  // ---------------------------------------------------------------- each frame, while it is on the screen

  let raf = 0, last = 0, seen = false, idle = 0, hot = null, flight = null, inside_ = null, float = null;
  // (inside a region the world stays under its gallery, close and dim, and drifts as the field is moved: drift)
  const drift = { x: 0, y: 0, cx: null, cy: null };
  const spin = { vx: 0, vy: 0 };
  const tmp = new THREE.Vector3(), wpos = new THREE.Vector3(), camDir = new THREE.Vector3();
  const loop = (now) => {
    raf = 0;
    if (!seen || inside_) { last = 0; return; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    if (!drag && !flight) {
      // (let go: it glides on; left alone: it turns slowly by itself)
      if (Math.abs(spin.vx) + Math.abs(spin.vy) > 1e-4) { view.yaw += spin.vx * dt; view.pitch = clamp(view.pitch + spin.vy * dt, -0.85, 0.85); spin.vx *= Math.pow(0.04, dt); spin.vy *= Math.pow(0.04, dt); }
      idle += dt;
      if (!reduced && idle > 2.5 && !hot) view.yaw += 0.045 * dt * Math.min(1, (idle - 2.5) / 1.5);
    }
    draw();
    raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (!raf && seen && !inside_) raf = requestAnimationFrame(loop); };
  function draw() {
    // (closer, finer: the engraving's lines as many pixels apart at any distance)
    if (!DOTS) { aimP.copy(front).add(sphere.center); surf.uniforms.uFreq.value = baseFreq * clamp(cam0.distanceTo(aimP) / Math.max(0.05, camera.position.distanceTo(aimP)), 1, 8); }
    globe.rotation.set(view.pitch + drift.y, view.yaw + drift.x, 0);
    globe.updateMatrixWorld();
    renderer.render(scene, camera);
    // the tags: on the side facing you, faded towards the edge
    regions.forEach((q) => {
      wpos.copy(q.c).applyMatrix4(globe.matrixWorld);
      tmp.copy(wpos).sub(sphere.center).normalize();
      camDir.copy(camera.position).sub(wpos).normalize();
      const face = tmp.dot(camDir);
      wpos.project(camera);
      // (kept inside the screen's sides, so a tag at the globe's edge is never cut)
      q.tw ||= q.tag.offsetWidth || 120;
      const sx = clamp((wpos.x * 0.5 + 0.5) * W, safe.l + q.tw / 2, safe.r - q.tw / 2), sy = (-wpos.y * 0.5 + 0.5) * H;
      const show = face > 0.12 && sy > safe.t - 10 && sy < safe.b + 10;
      const op = show ? clamp((face - 0.12) / 0.25, 0, 1) : 0;
      if (Math.abs(op - q.face) > 0.01 || Math.abs(sx - q.sx) > 0.3 || Math.abs(sy - q.sy) > 0.3) {
        q.tag.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
        q.tag.style.opacity = op.toFixed(3);
        q.tag.style.pointerEvents = op > 0.5 ? 'auto' : 'none';
        q.tag.tabIndex = op > 0.5 ? 0 : -1;
        q.face = op; q.sx = sx; q.sy = sy;
      }
    });
    if (hot) peek.style.transform = `translate(${hot.sx.toFixed(1)}px, ${(hot.sy - 22).toFixed(1)}px) translate(-50%, -100%)`;
  }
  // what is under a point of the screen: the region whose land it is
  function regionAt(px, py) {
    ndc.set((px / W) * 2 - 1, 1 - (py / H) * 2);
    ray.setFromCamera(ndc, camera);
    const hit = new THREE.Vector3();
    if (!ray.ray.intersectSphere(sphere, hit)) return null;
    globe.worldToLocal(hit);
    hit.normalize();
    const la = Math.asin(clamp(hit.y, -1, 1)) / D2R, lo = Math.atan2(hit.x, hit.z) / D2R;
    const j = clamp(Math.floor((90 - la) * 2), 0, 359), i = clamp(Math.floor((lo + 180) * 2), 0, 719), t = R.grid[j * 720 + i];
    return t >= 0 ? regions[t] : null;
  }
  const thumb = (pc) => { const im = el('img'); im.alt = ''; im.decoding = 'async'; Promise.resolve(art(pc, 360)).then((u) => { im.src = u.includes(IW) ? u.replace(IW, `${IW}thumb/`) : u; }); return im; };
  function setHot(q) {
    if (q === hot) return;
    hot?.tag.classList.remove('is-hot');
    hot = q;
    surf.uniforms.uHot.value = q ? q.i : -1;
    stage.classList.toggle('is-over', !!q);
    if (q) {
      q.tag.classList.add('is-hot');
      // the glimpse: three of its pieces, three of the day's, so nobody is always shown
      q.pk ||= q.list.slice().sort((a, b) => hash(`${a.key}·${DAY}`) - hash(`${b.key}·${DAY}`)).slice(0, 3).map(thumb);
      peek.replaceChildren(...q.pk);
      peek.classList.add('is-on');
    } else peek.classList.remove('is-on');
    draw();
    wake();
  }

  // ---------------------------------------------------------------- hands on it

  let drag = null;
  const pos = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  stage.addEventListener('pointerdown', (e) => {
    if (inside_ || flight || (e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('.cg-tag')) return;
    const p = pos(e);
    drag = { id: e.pointerId, type: e.pointerType || 'mouse', x0: p.x, y0: p.y, x: p.x, y: p.y, moved: false, hit: regionAt(p.x, p.y), t: performance.now(), vx: 0, vy: 0 };
    spin.vx = 0; spin.vy = 0;
    idle = 0;
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* (some pens) */ }
  });
  stage.addEventListener('pointermove', (e) => {
    const p = pos(e);
    if (!drag) { if (e.pointerType === 'mouse' && !inside_ && !flight && !e.target.closest('.cg-tag')) { idle = 0; setHot(regionAt(p.x, p.y)); } return; }
    if (drag.id !== e.pointerId) return;
    const now = performance.now();
    if (!drag.moved && Math.hypot(p.x - drag.x0, p.y - drag.y0) < (drag.type === 'mouse' ? 4 : 9)) return;
    if (!drag.moved) { drag.moved = true; stage.classList.add('is-panning'); setHot(null); }
    // (the world follows the hand: a hand's width across the globe is about its radius)
    const dx = (p.x - drag.x) / Rpx, dy = (p.y - drag.y) / Rpx, dt = Math.max(0.008, (now - drag.t) / 1000);
    view.yaw += dx;
    view.pitch = clamp(view.pitch + dy, -0.85, 0.85);
    drag.vx = drag.vx * 0.6 + (dx / dt) * 0.4; drag.vy = drag.vy * 0.6 + (dy / dt) * 0.4;
    drag.x = p.x; drag.y = p.y; drag.t = now;
    idle = 0;
    wake();
  });
  const endDrag = (e, cancelled) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    stage.classList.remove('is-panning');
    try { stage.releasePointerCapture(e.pointerId); } catch (err) { /* (gone) */ }
    if (!d.moved) { if (!cancelled && d.hit) enter(d.hit); return; }
    if (!reduced) { spin.vx = clamp(d.vx, -4, 4); spin.vy = clamp(d.vy, -3, 3); }
    wake();
  };
  stage.addEventListener('pointerup', (e) => endDrag(e, false));
  stage.addEventListener('pointercancel', (e) => endDrag(e, true));
  stage.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !drag) setHot(null); });
  regions.forEach((q) => {
    q.tag.addEventListener('click', () => enter(q));
    q.tag.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { idle = 0; setHot(q); } });
    q.tag.addEventListener('focus', () => setHot(q));
    q.tag.addEventListener('blur', () => { if (hot === q) setHot(null); });
  });

  // ---------------------------------------------------------------- going in, and coming back out

  let was = null;
  const shortest = (a, b) => a + ((((b - a) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  // the turn that brings a region's middle to the place you look at most squarely
  function turnTo(q) {
    const c = q.c, yaw = Math.atan2(-c.x, c.z), b = Math.hypot(c.x, c.z);
    const pitch = Math.atan2(c.y, b) - Math.atan2(front.y, front.z);
    return { yaw: shortest(view.yaw, yaw), pitch: clamp(pitch, -0.85, 0.85) };
  }
  function enter(q) {
    if (inside_ || flight) return;
    inside_ = q || 'all';
    was = { ...view };
    setHot(null);
    spin.vx = 0; spin.vy = 0;
    host.classList.add('is-going');
    live.textContent = q ? `${q.a.name}: ${q.n} pieces` : `Every piece, ${every.length} in all`;
    const land = () => {
      inner.hidden = false;
      inner.style.opacity = '0';
      float = createFloat(inner, {
        ...opts, only: q ? q.a.id : null,
        heading: q ? `The region of <em>${q.a.name.toLowerCase()}.</em>` : 'Every <em>piece.</em>',
        total: q ? `${q.n} pieces by ${q.artists} artists` : total,
        lead: 'Drag to look round. Open any piece to meet its maker.',
        back: { label: 'The world', go: leave },
        // (the field moved: the land under it drifts the other way, a little, as ground far below does)
        onView: (cam) => {
          if (drift.cx == null) { drift.cx = cam.x; drift.cy = cam.y; }
          const x = -(cam.x - drift.cx) * 0.0003, y = -(cam.y - drift.cy) * 0.0003;
          if (Math.abs(x - drift.x) + Math.abs(y - drift.y) > 1e-5) { drift.x = x; drift.y = y; draw(); }
        },
      });
      if (!float) { inner.hidden = true; inside_ = null; flight = null; host.classList.remove('is-going'); stage.style.opacity = '1'; camera.position.copy(cam0); camera.lookAt(0, 0, 0); wake(); return; }
      host.classList.add('is-inside');
      if (reduced || !gsap) { inner.style.opacity = '1'; flight = null; }
      else gsap.to(inner, { opacity: 1, duration: 0.55, ease: 'power2.out', onComplete: () => { flight = null; } });
      refresh?.();
    };
    if (reduced || !gsap) { land(); return; }
    // the turn, then the flight down: into the region as it fills the screen, the rest falling away
    const t = q ? turnTo(q) : { ...view };
    const s = { p: 0 };
    const look = new THREE.Vector3();
    flight = gsap.timeline();
    flight.to(view, { ...t, duration: q ? 0.85 : 0.01, ease: 'power2.inOut', onUpdate: draw });
    flight.to(s, {
      p: 1, duration: 0.85, ease: 'power3.in',
      onUpdate: () => {
        const aim = tmp.copy(front).add(sphere.center);
        camera.position.lerpVectors(cam0, aim.clone().add(cam0.clone().sub(aim).setLength(NEAR)), s.p);
        look.set(0, 0, 0).lerp(aim, s.p);
        camera.lookAt(look);
        stage.style.opacity = String(1 - 0.66 * Math.max(0, (s.p - 0.5) / 0.5));
        draw();
      },
      onComplete: land,
    });
    wake();
  }
  function leave() {
    if (!inside_ || (flight && flight.isActive?.())) return;
    const done = () => {
      float?.destroy();
      float = null;
      inner.hidden = true;
      inside_ = null;
      host.classList.remove('is-inside', 'is-going');
      drift.cx = null;
      live.textContent = 'The world of artists';
      refresh?.();
    };
    host.classList.remove('is-inside');
    if (reduced || !gsap) { camera.position.copy(cam0); camera.lookAt(0, 0, 0); Object.assign(view, was || view); drift.x = 0; drift.y = 0; stage.style.opacity = '1'; done(); wake(); return; }
    flight = gsap.to(inner, {
      opacity: 0, duration: 0.3, ease: 'power2.in',
      onComplete: () => {
        done();
        // the flight back up: out of the region, the world coming back round it
        const s = { p: 1 }, look = new THREE.Vector3(), aim = front.clone().add(sphere.center), near = aim.clone().add(cam0.clone().sub(aim).setLength(NEAR));
        flight = gsap.to(s, {
          p: 0, duration: 0.95, ease: 'power3.out',
          onUpdate: () => {
            camera.position.lerpVectors(cam0, near, s.p);
            look.set(0, 0, 0).lerp(aim, s.p);
            camera.lookAt(look);
            stage.style.opacity = String(0.34 + 0.66 * Math.min(1, (1 - s.p) / 0.6));
            drift.x *= 0.9; drift.y *= 0.9;
            draw();
          },
          onComplete: () => { flight = null; stage.style.opacity = '1'; drift.x = 0; drift.y = 0; camera.position.copy(cam0); camera.lookAt(0, 0, 0); idle = 0; wake(); },
        });
      },
    });
  }
  allBtn.addEventListener('click', () => enter(null));
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !inside_ || document.documentElement.classList.contains('cc-open')) return;
    if (float?.view) return;
    const r = host.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    leave();
  });

  // ---------------------------------------------------------------- arriving, and the screen changing

  function layout() {
    size();
    regions.forEach((q) => { q.tw = 0; });
    if (!inside_) draw();
    float?.layout();
  }
  layout();
  Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => { layout(); refresh?.(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; wake(); } }, { rootMargin: '100px 0px' }).observe(host);
    if (air) new IntersectionObserver(([e]) => stage.classList.toggle('is-air', e.isIntersecting), { threshold: 0.35 }).observe(host);
    // the first time it is seen it turns in from a little way round, as a globe set spinning
    if (!reduced && gsap) {
      new IntersectionObserver(([e], ob) => {
        if (!e.isIntersecting) return;
        ob.disconnect();
        const to = view.yaw;
        view.yaw = to + 1.1;
        stage.style.opacity = '0';
        gsap.to(stage, { opacity: 1, duration: 1.2, ease: 'power2.out' });
        gsap.to(view, { yaw: to, duration: 2.2, ease: 'power3.out', onUpdate: wake });
      }, { threshold: 0.4 }).observe(host);
    }
  } else { seen = true; wake(); stage.classList.add('is-air'); }
  refresh?.();

  const api = {
    home: (pc) => float?.home(pc) || null,
    layout,
    select: (id) => { const q = regions.find((r) => r.a.id === id); if (q) enter(q); },
    get view() { return inside_ && inside_ !== 'all' ? inside_.a.id : null; },
    order: every, head, sayOf: (pc) => `${pc.w.title} · ${pc.p.name}`,
    tiles: [], chapters: [], deck: [], deal() {}, arrive: arriveHead,
  };
  if (opts.local) {
    window.__globe = {
      regions, view, R, front: () => front, enter: (id) => enter(id ? regions.find((r) => r.a.id === id) : null), leave,
      hot: (id) => setHot(id ? regions.find((r) => r.a.id === id) : null), draw, layout, camera, renderer,
      get inside() { return inside_; }, get float() { return float; }, regionAt,
    };
  }
  return api;
}
