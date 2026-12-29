// What heroes 12 to 16 share (26 Dec; js/heroes.js puts them on the home): the screen, the hand, the hold, the scroll, the
// words, and a field of grain that answers the hand. Each hero says only where its grain belongs and how it is lit.
// Places are in half heights of the screen from the hero's own middle (uC), x right, y up; z comes toward you.
import * as THREE from '../assets/vendor/three.module.min.js';
import { ATLAS } from './atlas-data.js';
export { THREE, ATLAS };

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
let sd = 11;
export const seed = (n) => { sd = n; };
export const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
export const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd() * 0.999999)) * Math.cos(TAU * rnd());
// one of a list of shares, at random (so any run of the grain is a fair sample of the whole)
export const pick = (shares) => { let r = rnd() * shares.reduce((x, y) => x + y, 0); for (let i = 0; i < shares.length; i++) { r -= shares[i]; if (r <= 0) return i; } return shares.length - 1; };

// the founder's atlas: orbits, disciplines, sectors, streams; and what the reader at the foot says of each
export const ORB = ATLAS.rings, SECT = ATLAS.sectors, SI = Object.fromEntries(SECT.map((s, i) => [s.id, i]));
export const DISC = [];
ORB.forEach((o, k) => ATLAS.disciplines.filter((d) => d.ring === k).forEach((d) => DISC.push({ ...d, k, to: d.links.map((l) => SI[l.s]) })));
export const HAS = ORB.map((o, k) => DISC.map((d, i) => (d.k === k ? i : -1)).filter((i) => i >= 0));
// the 151 links, each with what the discipline does there; which of them reach a sector (BY), and which leave a discipline (OF)
export const LINK = []; DISC.forEach((d, i) => d.links.forEach((l) => LINK.push({ i, j: SI[l.s], f: l.f })));
export const BY = SECT.map((s, j) => LINK.map((l, n) => n).filter((n) => LINK[n].j === j)), OF = DISC.map((d, i) => LINK.map((l, n) => n).filter((n) => LINK[n].i === i));
export const VERB = Object.fromEntries(Object.entries(ATLAS.forces).map(([f, v]) => [f, v.label])), DONE = { unlocks: 'unlocked', reprices: 'repriced', derisks: 'de-risked', constrains: 'constrained', legitimises: 'legitimised', restructures: 'restructured' };
const list = (a) => (a.length > 12 ? `${a.slice(0, 11).join(', ')} and ${a.length - 11} more` : a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
export const tell = {
  orbit: (k) => [`${ORB[k].name}.`, ORB[k].note],
  disc: (i) => { const d = DISC[i], n = d.to.length; return [d.name, n ? `moves ${n === 1 ? 'one sector' : `${n} sectors`}: ${list(d.to.map((j) => SECT[j].name))}.` : 'has no streams drawn yet.']; },
  sector: (j) => { const by = DISC.filter((d) => d.to.includes(j)).map((d) => d.name); return [SECT[j].name, by.length ? `is moved by ${list(by)}.` : 'has no discipline drawn to it yet.']; },
};

// each orbit's own weave, its strands running the way it goes: a round it (0 to 1), b round its thickness (radians)
const tri = (x) => Math.abs(((x % 1) + 1) % 1 - 0.5) * 2;
export const weave = (k, a, b) => {
  const n = (m) => a * m, y = b / TAU;
  if (k === 0) return tri(y * 13 + 0.35 * Math.sin(n(5) * TAU) + 0.2 * Math.sin(n(11) * TAU + b));
  if (k === 1) return tri(y * 11 + 0.55 * Math.sin(n(16) * TAU) + 0.18 * Math.sin(n(7) * TAU));
  if (k === 2) return Math.max(tri(y * 7 + n(26)), tri(y * 7 - n(26))) ** 1.7;
  if (k === 3) { const r = Math.floor(y * 13 + 13), x = n(34) + r * 0.37; return (x % 1 + 1) % 1 > 0.84 ? 0 : tri(y * 13); }
  if (k === 4) return tri(y * 10 + 0.5 * smooth(0.3, 0.7, tri(n(20))));
  if (k === 5) return tri(y * 18);
  return tri(y * 7 + n(22));
};

// ---------------------------------------------------------------- the screen and the hand
export const PAPER = 'vec3(0.949, 0.953, 0.937)', NIGHT = 'vec3(0.0196, 0.0275, 0.0353)';
// dom: what js/heroes.js found in the section. change, enter: over what part of the scroll the orbits take the shape they
// have when held, and over what part you go into their light. hold: how long a hold takes, seconds
export function kit(dom, { change = [0.04, 0.45], enter = [0.45, 0.98], hold = 1.3, open = 2.6, step, size, tapped }) {
  const { stage, hold: box, gl, svg, foot, tip, card, nums, veil, reduced, solo } = dom;
  const cv = document.createElement('canvas'); gl.append(cv);
  const off = new AbortController(), on_ = { signal: off.signal };
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(0x050709, 1); renderer.autoClear = false;
  // (a machine short of memory can take the graphics card away for a while: then the dark and the words, never a white sheet)
  cv.addEventListener('webglcontextlost', () => box.classList.add('is-lost'), on_); cv.addEventListener('webglcontextrestored', () => box.classList.remove('is-lost'), on_);
  const K = { renderer, dom, reduced, W: 0, H: 0, hh: 1, asp: 1, dpr: 1, low: 0, t: 0, dt: 0.016, inT: reduced ? 1 : 0, p: 0, enter: 0, c: { x: 0, y: 0 }, s: 1, ms: { x: 0, y: 0 }, mv: { x: 0, y: 0 }, lean: { x: 0, y: 0 }, here: 0, held: 0, g: 0, words: 1, inside: false, fresh: false, touched: false, sun: new THREE.Vector3(), waves: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 9, 0)), bin: [] };
  let mx = 0, my = 0, press = null, lx = 0, ly = 0, ghost = -2.4, n = 0, last = 0, frozen = false, want = 0, raw = 0, said = '', slow = 0, above = 0, alive = true;
  K.wave = (x, y, s) => K.waves[n++ % 3].set(x, y, 0, s);
  // the reader at the foot: a name and a line about it (tell, above)
  K.say = (a) => { const [h, t] = a || ['', '']; if (h + t !== said) { said = h + t; card.classList.toggle('on', !!h); if (h) { card.querySelector('b').textContent = h; card.querySelector('span').textContent = ` ${t}`; } } nums.classList.toggle('on', !h && K.p < 0.06 && K.inT > 0.7); };
  // (K.sun, set by a hero: the light as you go into it, on the screen; the orbits do not stand before it)
  // where a place in the hero falls on the screen, in half heights from the screen's middle, and how much nearer it is
  K.see = (x, y, z) => { const d = 4 / Math.max(4 - z, 0.05); return { x: K.c.x + x * K.s * d, y: K.c.y + y * K.s * d, d }; };
  K.px = (q) => [K.W / 2 + q.x * K.hh, K.H / 2 - q.y * K.hh];
  const fit = () => {
    K.W = box.clientWidth; K.H = box.clientHeight; K.hh = K.H / 2; K.asp = K.W / K.H; const px = devicePixelRatio || 1; K.dpr = Math.min([2, 1.5, 1.2][K.low], px * [1, 0.85, 0.7][K.low]);
    renderer.setPixelRatio(K.dpr); renderer.setSize(K.W, K.H, false); svg.setAttribute('viewBox', `${-K.W / 2} ${-K.H / 2} ${K.W} ${K.H}`); size?.(K);
  };
  function go(dt) {
    K.dt = dt; if (!reduced) K.t += dt; if (above < 0.3 || K.inT > 0.05) K.inT = Math.min(1, K.inT + dt / open);
    // (coming up the screen it is still dark, so no edge is ever seen between one hero and the next; `above`)
    K.p = damp(K.p, want, 9, dt); if (Math.abs(want - K.p) < 1e-5) K.p = want; else if (Math.abs(want - K.p) > 0.004) K.fresh = false; // (while you travel, a resting pointer points at nothing)
    if (press) press.t += dt;
    // (left alone, a hand that is not there passes over, so it is seen that it answers)
    let gx = null;
    if (!K.touched && !reduced && K.inT >= 1 && K.p < 0.02 && !K.inside) { ghost += dt; if (ghost > 5.5) ghost = -1.5; if (ghost > 0 && ghost < 2.6) { const t = ghost / 2.6, e = t * t * (3 - 2 * t); gx = { x: K.c.x + lerp(-1.1, 1.1, e), y: K.c.y + 0.5 - 0.7 * Math.sin(e * 3) }; } }
    const on = K.inside || press ? 1 : gx ? Math.sin((ghost / 2.6) * Math.PI) : 0, tx = gx ? gx.x : mx * K.asp, ty = gx ? gx.y : -my;
    if (K.here < 0.02) { K.ms.x = lx = tx; K.ms.y = ly = ty; }
    K.ms.x = damp(K.ms.x, tx, 22, dt); K.ms.y = damp(K.ms.y, ty, 22, dt);
    K.mv.x = lerp(K.mv.x, (K.ms.x - lx) / dt, 0.4); K.mv.y = lerp(K.mv.y, (K.ms.y - ly) / dt, 0.4); lx = K.ms.x; ly = K.ms.y;
    K.here = damp(K.here, on, 8, dt); K.lean.x = damp(K.lean.x, on ? tx / K.asp : 0, 3, dt); K.lean.y = damp(K.lean.y, on ? ty : 0, 3, dt);
    const down = press && press.t > 0.18; if (down) K.touched = true;
    K.held = down ? Math.min(1, K.held + dt / hold) : Math.max(0, K.held - dt / (hold * 0.8));
    K.g = 1 - (1 - smooth(0, 1, K.held)) * (1 - smooth(change[0], change[1], K.p)); K.enter = smooth(enter[0], enter[1], K.p);
    K.waves.forEach((w) => { w.z += dt; });
    const gone = clamp(K.p / 0.17, 0, 1); K.words = (1 - gone) * smooth(0.4, 0.8, K.inT);
    foot.style.transform = `translateY(${(gone ** 1.6) * 62}vh)`; foot.style.visibility = gone >= 1 ? 'hidden' : ''; box.classList.toggle('is-words', K.inT > 0.5);
    tip.classList.toggle('on', K.inside && !K.touched && K.inT >= 1 && K.p < 0.03); tip.style.transform = `translate(${((mx + 1) * K.W) / 2 + 20}px, ${((my + 1) * K.H) / 2 + 18}px)`;
    veil.style.opacity = Math.max(smooth(0.01, 0.34, above), solo ? 0 : smooth(0.8, 0.98, raw)); box.dataset.paper = solo && K.enter > 0.9;
    step(K);
  }
  const at = (e) => { const r = box.getBoundingClientRect(); mx = ((e.clientX - r.left) / K.W) * 2 - 1; my = ((e.clientY - r.top) / K.H) * 2 - 1; };
  box.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' && !press) return; K.inside = K.fresh = true; at(e); }, on_);
  box.addEventListener('pointerleave', () => { K.inside = false; }, on_);
  box.addEventListener('pointerdown', (e) => { if (e.button || K.inT < 0.8 || e.target.closest('a, button')) return; press = { t: 0 }; at(e); try { box.setPointerCapture(e.pointerId); } catch { /* (a made-up pointer, in a test) */ } }, on_);
  const up = () => { if (!press) return; K.touched = true; const quick = press.t <= 0.18; K.wave(K.ms.x, K.ms.y, quick ? 0.62 : 0.4 + 0.8 * K.held); if (quick) tapped?.(K); press = null; };
  box.addEventListener('pointerup', up, on_); box.addEventListener('pointercancel', up, on_);
  addEventListener('resize', fit, on_);
  const progress = () => { const r = stage.getBoundingClientRect(); raw = clamp(-r.top / Math.max(1, stage.offsetHeight - K.H), 0, 1); want = raw * (solo ? 1 : 0.84); above = Math.max(0, r.top / innerHeight); return r; };
  function frame(t) {
    if (!alive) return; requestAnimationFrame(frame);
    const real = (t - last) / 1000 || 0.016, dt = Math.min(0.05, real); last = t; if (frozen) return;
    const r = progress(); if (r.bottom <= 0 || r.top >= innerHeight) { slow = 0; return; }
    go(dt);
    // (a machine that cannot keep up draws the same picture with fewer pixels, then less grain)
    if (real < 0.2 && K.inT > 0.5 && !document.hidden) { slow = real > 0.026 ? slow + real : Math.max(0, slow - real * 2); if (slow > 1.6 && K.low < 2) { slow = -1; K.low++; fit(); } }
  }
  K.handle = {
    K, go,
    at(p, x = null, y = 0, down = false, m = 90) { frozen = true; raw = want = K.p = p; above = 0; K.inT = 1; K.inside = K.fresh = x !== null; if (K.inside) { mx = x * 2 - 1; my = y * 2 - 1; } press = down ? press || { t: 1 } : null; for (let i = 0; i < m; i++) go(1 / 60); },
    open(t) { frozen = true; K.inT = t; K.inside = false; raw = want = K.p = above = 0; go(0.0001); },
    free() { frozen = false; },
    cost(m = 40) { const g = renderer.getContext(), px = new Uint8Array(4), a = []; for (let i = 0; i < m; i++) { const t = performance.now(); go(0.016); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); a.push(performance.now() - t); } return a.sort((u, v) => u - v)[m >> 1]; },
  };
  K.start = () => { fit(); progress(); K.p = want; requestAnimationFrame(frame); return K; };
  K.stop = () => { alive = false; off.abort(); K.bin.forEach((x) => x.dispose()); renderer.dispose(); renderer.forceContextLoss(); cv.remove(); svg.replaceChildren(); box.classList.remove('is-words', 'is-lost'); tip.classList.remove('on'); card.classList.remove('on'); foot.style.transform = foot.style.visibility = ''; };
  return K;
}
const NSVG = 'http://www.w3.org/2000/svg';
export const make = (svg, tag, attrs = {}, text = '') => { const t = document.createElementNS(NSVG, tag); Object.entries(attrs).forEach(([k, v]) => t.setAttribute(k, v)); if (text) t.textContent = text; svg.append(t); return t; };
// names set along the orbits, each on its own circle: put(k, x, y, r, opacity, from), in the screen's half heights
let uid = 0;
export function ringNames(K) {
  const { svg } = K.dom, id = `rn${uid++}`, defs = make(svg, 'defs');
  const p = ORB.map((o, k) => make(defs, 'path', { id: `${id}-${k}`, fill: 'none' })), t = ORB.map((o, k) => { const e = make(svg, 'text', { class: 'o-name' }), q = make(e, 'textPath', { href: `#${id}-${k}` }, o.name); e.style.opacity = 0; return { e, q }; });
  return (k, x, y, r, op, from = 200, up = false) => {
    t[k].e.style.opacity = op; if (op < 0.01) return; const X = x * K.hh, Y = -y * K.hh, R = r * K.hh, a = (from * TAU) / 360, b = a + (up ? -2.6 : 2.6);
    p[k].setAttribute('d', `M${X + Math.cos(a) * R} ${Y - Math.sin(a) * R}A${R} ${R} 0 0 ${up ? 1 : 0} ${X + Math.cos(b) * R} ${Y - Math.sin(b) * R}`);
  };
}

// ---------------------------------------------------------------- a sheet behind everything, worked out at every pixel
export const full = new THREE.PlaneGeometry(2, 2), flat = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
// a band that bends once and comes in straight: from a to b, arriving along u. For x (0 to 1) along it: the place p, the way it
// runs there d, its whole length L, and, given back, how far along it is
export const BEND = /* glsl */ `float bend(vec2 a, vec2 b, vec2 u, float x, out vec2 p, out vec2 d, out float L) {
    vec2 c = b - u * length(b - a) * 0.5, g = c - a, h = b - c; float s = 0.0; L = 0.0;
    for (int i = 0; i <= 8; i++) { float f = float(i) / 8.0, k = i == 0 || i == 8 ? 1.0 : mod(float(i), 2.0) > 0.5 ? 4.0 : 2.0; s += k * length(mix(g, h, f * x)); L += k * length(mix(g, h, f)); }
    L /= 12.0; p = mix(mix(a, c, x), mix(c, b, x), x); d = normalize(mix(g, h, x)); return s * x / 12.0; }`;
// (a strip two across and n along, for it to be drawn on)
export const strip = (g, n = 1) => { const at = [], ix = []; for (let i = 0; i <= n; i++) { at.push(i / n, -1, 0, i / n, 1, 0); if (i) ix.push(2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i - 1); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3)); g.setIndex(ix); };
export const HASH = 'float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }';
export function sheet(K, uniforms, body, more = '') {
  const u = Object.assign(uniforms, { uRes: { value: new THREE.Vector2() }, uHH: { value: 1 } });
  const m = new THREE.Mesh(full, new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: flat, fragmentShader: /* glsl */ `precision highp float; uniform vec2 uRes; uniform float uHH; ${HASH} ${more} void main() { vec2 p = (gl_FragCoord.xy - uRes * 0.5) / uHH; vec3 col = ${NIGHT}; ${body} gl_FragColor = vec4(col + (hash(gl_FragCoord.xy) - 0.5) * 0.008, 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = 0; K.bin.push(m.material);
  return { mesh: m, u, set() { u.uRes.value.set(K.W * K.dpr, K.H * K.dpr); u.uHH.value = K.hh * K.dpr; } };
}

// ---------------------------------------------------------------- the grain: each has a home (`spot`, the hero's own), and the hand moves it from there
// spot(a, b, n, tone, size): its place, the way its surface faces, how light it is (0 to 1), its size in pixels of the page
// dim: where the words stand, so the grain is quieter under them (s: the place on the screen). solid: the orbits' own bodies, unlit, so what is behind one is hidden by it: orbit(k, a, b, n), a and b in radians; round: in how many steps, more for a hero that comes close to them
const breathe = () => new Promise((r) => setTimeout(r, 0));
export async function grain(K, { w = 1024, h = 768, fill, glsl, uniforms = {}, push = 1, solid = false, round = 180, add = false, dim = 'smoothstep(-0.2, -0.44, s.y)', ink = `mix(vec3(0.5, 0.55, 0.64), ${PAPER}, smoothstep(0.12, 0.7, vT))`, solidInk = '' }) {
  const N = w * h, A = new Float32Array(N * 4), B = new Float32Array(N * 4);
  // (worked out a few thousandths of a second at a time, so the page never stops under your scroll)
  for (let i = 0, t = performance.now(); i < N; i++) { const [a, b] = fill(i, N); A[i * 4] = a[0]; A[i * 4 + 1] = a[1]; A[i * 4 + 2] = a[2]; A[i * 4 + 3] = a[3]; B[i * 4] = b[0]; B[i * 4 + 1] = b[1]; B[i * 4 + 2] = b[2]; B[i * 4 + 3] = b[3]; if (!(i & 1023) && performance.now() - t > 9) { await breathe(); if (K.dom.gone()) return null; t = performance.now(); } }
  const data = (d) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; K.bin.push(t); return t; };
  const U = Object.assign(uniforms, {
    tA: { value: data(A) }, tB: { value: data(B) }, tP: { value: null }, tV: { value: null }, uDt: { value: 0.016 }, uTime: { value: 0 }, uG: { value: 0 }, uIn: { value: 0 }, uEnter: { value: 0 }, uWords: { value: 1 }, uC: { value: new THREE.Vector2() }, uS: { value: 1 },
    uAsp: { value: 1.8 }, uDpr: { value: 2 }, uSunny: { value: K.sun }, uMs: { value: new THREE.Vector2() }, uMv: { value: new THREE.Vector2() }, uMp: { value: 0 }, uLean: { value: new THREE.Vector2() }, uSh: { value: K.waves },
  });
  const HEAD = /* glsl */ `precision highp float; precision highp sampler2D;
    #define TAU 6.28318531
    uniform sampler2D tA, tB; uniform float uTime, uG, uIn, uEnter, uS, uWords; uniform vec2 uLean, uC;
    float ease(float t) { t = clamp(t, 0.0, 1.0); return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
    vec3 h3(float n) { return fract(sin(vec3(n, n + 1.7, n + 4.1) * vec3(43.13, 71.7, 117.3)) * 4375.85) - 0.5; }
    ${glsl}
    // (it comes together out of loose grain as the page opens)
    vec3 home(vec4 a, vec4 b, out vec3 n, out float tone, out float size) { vec3 p = spot(a, b, n, tone, size); float bn = ease(uIn * 1.7 - 0.7 * fract(a.w * 13.7)); return p + h3(a.w * 57.0 + a.y) * vec3(3.6, 2.8, 1.6) * (1.0 - bn); }
    vec3 seen(vec3 p) { float d = 4.0 / max(4.0 - p.z, 0.05); return vec3(uC + p.xy * uS * d, d); }
    float deep(float z) { return clamp(-z * 0.24, -0.99, 0.99); }`;
  const rt = () => { const t = new THREE.WebGLRenderTarget(w, h, { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }); K.bin.push(t); return t; };
  let one = rt(), two = rt(); const cam = new THREE.Camera(), world = new THREE.Scene();
  const sim = new THREE.Mesh(full, new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false, glslVersion: THREE.GLSL3, vertexShader: flat,
    fragmentShader: /* glsl */ `${HEAD} layout(location = 0) out vec4 oP; layout(location = 1) out vec4 oV; uniform sampler2D tP, tV; uniform float uDt, uMp; uniform vec2 uMs, uMv; uniform vec4 uSh[3];
      void main() {
        ivec2 id = ivec2(gl_FragCoord.xy); vec4 a = texelFetch(tA, id, 0), b = texelFetch(tB, id, 0); vec3 o = texelFetch(tP, id, 0).xyz, v = texelFetch(tV, id, 0).xyz, n; float tn, sz;
        vec3 p = home(a, b, n, tn, sz), s = seen(p + o); float r = fract(a.w * 17.3), sp = min(length(uMv), 4.0);
        vec3 acc = -o * mix(14.0, 34.0, r) - v * mix(3.2, 5.5, r); vec2 q = s.xy - uMs; float l = length(q); vec2 dir = q / max(l, 1e-4);
        float f = smoothstep(0.08 + 0.1 * r, 0.0, l) * (0.25 + 0.75 * fract(a.w * 5.7)) * uMp * ${push.toFixed(2)};
        acc.xy += (dir * (5.0 + 14.0 * sp) + uMv * 9.0 * (0.4 + r) + vec2(-dir.y, dir.x) * 12.0 * sp * (r - 0.5)) * f; acc.z += (r - 0.5) * f * (6.0 + 22.0 * sp);
        for (int i = 0; i < 3; i++) { vec2 e = s.xy - uSh[i].xy; float le = length(e), h = (le - uSh[i].z * 2.6) / 0.13, m = exp(-h * h) * uSh[i].w * exp(-uSh[i].z * 1.1); acc.xy += e / max(le, 1e-3) * m * 40.0 * (0.4 + r); acc.z += m * 24.0 * (r - 0.3); }
        v += acc * uDt; v *= min(1.0, 14.0 / max(length(v), 1e-3)); o += v * uDt; oP = vec4(o, 0.0); oV = vec4(v, 0.0);
      }`,
  }));
  sim.frustumCulled = false; world.add(sim); K.bin.push(sim.material);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(N), 1)); geo.boundingSphere = new THREE.Sphere();
  const mesh = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: solid, depthWrite: false, glslVersion: THREE.GLSL3, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */ `${HEAD} uniform sampler2D tP; uniform float uAsp, uDpr; uniform vec3 uSunny; out float vA, vT, vR; void main() {
      ivec2 id = ivec2(gl_VertexID % ${w}, gl_VertexID / ${w}); vec4 a = texelFetch(tA, id, 0), b = texelFetch(tB, id, 0); vec3 o = texelFetch(tP, id, 0).xyz, n; float tone, size;
      vec3 p = home(a, b, n, tone, size) + o, s = seen(p); tone = max(tone, min(0.45, length(o) * 1.4) * step(0.004, tone)) * smoothstep(0.0, 0.25, uIn) * (1.0 - 0.82 * uWords * clamp(${dim}, 0.0, 1.0));
      vT = tone; vA = clamp(tone * 1.25, 0.0, 1.0); vR = a.w; float z = deep(p.z + 0.012); gl_Position = vA < 0.012 || p.z > 3.8 || length(s.xy - uSunny.xy) < uSunny.z ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(s.x / uAsp, s.y, z, 1.0); gl_PointSize = max(1.0, size * uDpr * (0.55 + 0.45 * s.z)); }`,
    fragmentShader: `precision highp float; in float vA, vT, vR; out vec4 c; void main() { float k = vA; c = vec4(${ink}, k); }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 2; K.bin.push(geo, mesh.material);
  let body = null;
  if (solid) {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1, round, 14); g.index = p.index; g.setAttribute('position', p.attributes.position); g.instanceCount = 7; g.boundingSphere = new THREE.Sphere();
    body = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, glslVersion: THREE.GLSL3,
      vertexShader: /* glsl */ `${HEAD} uniform float uAsp; out vec3 vP; out vec2 vS; void main() { vec3 n, p = orbit(gl_InstanceID, (position.x + 0.5) * TAU, (position.y + 0.5) * TAU, 0.93, n), s = seen(p); vP = p; vS = s.xy; gl_Position = vec4(s.x / uAsp, s.y, deep(p.z), 1.0); }`,
      fragmentShader: `precision highp float; in vec3 vP; in vec2 vS; out vec4 c; uniform float uIn; uniform vec2 uC; uniform vec3 uSunny; uniform float uS; ${solidInk ? `${solidInk}` : `void main() { if (uIn < 0.55 || vP.z > 3.6 || length(vS - uSunny.xy) < uSunny.z) discard; c = vec4(${NIGHT}, 1.0); }`}` }));
    body.frustumCulled = false; body.renderOrder = 1; K.bin.push(g, body.material);
  }
  return {
    mesh, body, U, add(scene) { if (body) scene.add(body); scene.add(mesh); },
    flow() {
      U.uDt.value = Math.min(K.dt, 0.034); U.uTime.value = K.t; U.uG.value = K.g; U.uIn.value = K.reduced ? 1 : smooth(0, 0.95, K.inT); U.uEnter.value = K.enter; U.uWords.value = K.words; U.uAsp.value = K.asp; U.uDpr.value = K.dpr * (K.low > 1 ? 1.3 : 1); U.uC.value.set(K.c.x, K.c.y); U.uS.value = K.s; geo.setDrawRange(0, K.low > 1 ? N * 0.6 : N);
      U.uMs.value.set(K.ms.x, K.ms.y); U.uMv.value.set(clamp(K.mv.x, -4, 4), clamp(K.mv.y, -4, 4)); U.uMp.value = K.here * (1 - K.enter); U.uLean.value.set(K.lean.x, K.lean.y);
      U.tP.value = one.textures[0]; U.tV.value = one.textures[1]; K.renderer.setRenderTarget(two); K.renderer.render(world, cam); K.renderer.setRenderTarget(null); [one, two] = [two, one]; U.tP.value = one.textures[0];
    },
  };
}
export const camera = new THREE.Camera();
export const draw = (K, scene) => { K.renderer.clear(); K.renderer.render(scene, camera); };
// seven layers round one middle, each leaning its own way and turning slowly; g brings them all to face you (qs: the same, as turns, for a hero that moves them on from there)
const ax = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), q0 = new THREE.Quaternion(), qe = new THREE.Quaternion(), eu = new THREE.Euler(), m4 = new THREE.Matrix4(), Z1 = new THREE.Vector3(0, 0, 1);
export function lean7(K, out, { tilt = 0.8, sway = 0.3, speed = 0.35, start = 0.5, g = K.g, qs = null } = {}) {
  qe.setFromEuler(eu.set(-K.lean.y * 0.32, K.lean.x * 0.42, 0));
  for (let k = 0; k < 7; k++) {
    const h = k * 2.4 + start + K.t * speed * (k % 2 ? 1 : -1) * 0.5; ax.set(Math.sin(h), Math.cos(h), 0);
    qa.setFromAxisAngle(ax, tilt + sway * Math.sin(K.t * speed * 1.6 + k * 1.9)); qb.setFromAxisAngle(Z1, K.t * 0.1 * (k % 2 ? -1 : 1)); qa.multiply(qb).slerp(q0, g).premultiply(qe);
    out[k].setFromMatrix4(m4.makeRotationFromQuaternion(qa)); qs?.[k].copy(qa);
  }
}
