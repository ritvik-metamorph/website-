// The rocket of the Rocket and propulsion page (26 Dec 2026; js/sector-rockets.js says what the page is): a two-stage
// reusable launcher, drawn in code as an engraver would, in rings of line that swell in the light and thin out in the
// shade (the site's own hand: banknotes, coins). It is one object for the whole page: whole on the night, taken apart
// where the page explains it, then its first stage alone, falling, darkened by its own fire, and standing on its pad at
// the page's end. Metamorph is written down its side as a launcher carries its name.
//
// The page sets a pose (where it stands, how near, how it leans, what is open or burning) and this file draws it. Nothing
// is drawn when nothing changes, except the fire, which moves while it burns.
import * as THREE from '../assets/vendor/three.module.min.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const FOV = 24, DIST = 60;
export const SPAN = 2 * DIST * Math.tan((FOV / 2) * RAD); // (units of height the screen shows at a pose's k of 1)

// the parts, in units of the body's radius, from the engines' plate up
export const Y = { base: 0, tank1: [0.9, 6.1], tank2: [6.5, 13.7], inter: 14.2, top1: 16, top2: 19.4, nose: 25.2, legs: 0.9, fins: 13.3 };

const VERT = /* glsl */ `
varying vec3 vP; varying vec3 vN; varying vec3 vV;
void main() {
  vP = position;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vV = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

// what every part shares: the lamp, and the engraver's line
const HEAD = /* glsl */ `
precision highp float;
varying vec3 vP; varying vec3 vN; varying vec3 vV;
uniform float uPx, uDpr, uFore, uMist, uDim, uHot, uBurn, uShow;
uniform vec3 uLight, uRim, uDark, uMid, uLite;
#define PI 3.14159265
#define TAU 6.2831853
float sat(float x) { return clamp(x, 0.0, 1.0); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
// how light a place is, 0 to 1: a lamp high on the left, a thin edge of light down the far side
float tone(vec3 n) {
  vec3 v = normalize(-vV);
  float d = dot(n, uLight);
  float key = pow(sat(d * 1.04 + 0.05), 1.3) * 0.93;
  float rim = pow(1.0 - sat(dot(n, v)), 4.0) * smoothstep(0.1, 0.8, dot(n, uRim));
  return key + rim * 0.55 + mix(0.035, 0.2, uMist);
}
// a tone w cut as lines along c: the light is a line that is wide where it is bright. Seen from nearer, new lines grow in
// between the old ones, so the cutting is always fine and never swaps; where it would be too fine to see, it is a plain tone
float engrave(float c, float w, float pxu) {
  w = sat(w);
  float lv = log2(max(pxu, 1.0) / (4.3 * uDpr));
  float f = exp2(floor(lv)), fr = smoothstep(0.1, 0.9, fract(lv));
  float u = c * f, d = 1.0 - abs(fract(u) - 0.5) * 2.0;
  float px = length(vec2(dFdx(u), dFdy(u))), aa = max(px * 2.0, 1e-4);
  float a = w * (1.0 - 0.5 * fr), b = w * 0.5 * fr;
  float ca = sat((a - d) / aa + 0.5) * smoothstep(0.0, aa * 0.6, a);
  float cb = sat((b - (1.0 - d)) / aa + 0.5) * smoothstep(0.0, aa * 0.6, b);
  return mix(sat(ca + cb), w, max(smoothstep(0.2, 0.42, px), 1.0 - step(0.004, px)));
}
// lines run the long way, as a bell's cooling channels do
float rays(float a, float w, float n) {
  float u = a / TAU * n, d = 1.0 - abs(fract(u) - 0.5) * 2.0, px = min(length(vec2(dFdx(u), dFdy(u))), 1.0), aa = max(px * 2.0, 1e-4);
  return mix(sat((sat(w) - d) / aa + 0.5) * smoothstep(0.0, aa * 0.6, w), sat(w), smoothstep(0.16, 0.36, px));
}
vec4 ink(float line, float w) {
  vec3 l = mix(uMid, uLite, smoothstep(0.12, 0.7, w));
  return vec4(mix(uDark, l, line), 1.0);
}
float picked(float w) { return mix(w * mix(1.0, 0.34, uDim), sat(w * 1.35 + 0.22), uHot); }
`;

const FRAG = {
  // the painted shell of either stage: its name, its seams, the soot of the way back, and the cut that opens it
  shell: /* glsl */ `
uniform sampler2D uName; uniform float uSoot, uCut, uFace, uLow, uHigh, uNamed;
float band(float y, float at, float h) { return smoothstep(h + 0.012, h, abs(y - at)); }
void main() {
  float a = atan(vP.z, vP.x);
  float da = mod(a - uFace + PI, TAU) - PI, open = uCut * 1.28, edge = 1.0;
  if (uCut > 0.002 && vP.y > uLow && vP.y < uHigh) {
    if (abs(da) < open) discard;
    edge = smoothstep(open, open + 0.045, abs(da));
  }
  bool inside = !gl_FrontFacing;
  vec3 n = normalize(vN); if (inside) n = -n;
  float w = tone(n);
  if (inside) { w *= 0.3; }
  else {
    // the seams between barrels, and the cable duct down one side
    float seam = max(max(band(vP.y, 2.9, 0.012), band(vP.y, 6.3, 0.018)), max(band(vP.y, 10.0, 0.012), band(vP.y, 13.86, 0.018)));
    float duct = smoothstep(0.075, 0.06, abs(mod(a - PI * 0.5 - 1.9 + PI, TAU) - PI)) * step(0.5, vP.y) * step(vP.y, 13.6) * uNamed;
    w = mix(w, w * 0.42, max(seam, duct * 0.6));
    // Metamorph, up the side, on both faces
    float face = mod(a - PI * 0.5 + PI * 0.5, PI) - PI * 0.5;
    vec2 q = vec2(0.5 - face / 1.06, (vP.y - 3.4) / 9.7);
    if (uNamed > 0.5 && q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) w *= 1.0 - 0.86 * texture2D(uName, q).r;
    // the soot: laid on from the engines up, in streaks, clean where the legs were folded
    float s = uSoot * smoothstep(13.4, 2.0, vP.y + noise(vec2(a * 2.0, vP.y * 0.5)) * 3.4);
    float streak = noise(vec2(a * 15.0, vP.y * 0.32)) * 0.6 + noise(vec2(a * 41.0, vP.y * 0.9)) * 0.4;
    float leg = smoothstep(0.24, 0.2, abs(mod(a, PI * 0.5) - PI * 0.25)) * step(vP.y, 5.3) * uNamed;
    w *= 1.0 - s * (0.3 + 0.62 * streak) * (1.0 - leg * 0.75);
  }
  w = picked(w);
  float l = engrave(vP.y, w, uPx * uFore);
  // the wall itself, where it is cut: one bright line
  if (edge < 1.0) { l = max(l, 1.0 - edge); w = max(w, 1.0 - edge); }
  gl_FragColor = ink(l, w);
}`,
  // the dark parts: between the stages, the plate the engines hang from, the legs
  carbon: /* glsl */ `
uniform float uAlong;
void main() {
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  float w = tone(n) * 0.46;
  w += uBurn * 0.55 * smoothstep(1.4, -0.4, vP.y) * step(vP.y, 2.0) * uAlong;
  w = picked(w);
  gl_FragColor = ink(engrave(vP.y, w, uPx * uFore), w);
}`,
  // the bells: metal, ringed by their cooling channels; lit from within while they burn
  bell: /* glsl */ `
uniform float uTall;
void main() {
  bool inside = !gl_FrontFacing;
  vec3 n = normalize(vN); if (inside) n = -n;
  float w = tone(n);
  w = 0.1 + pow(w, 0.85) * 0.95;
  // (inside, the throat is dark and the wall comes up into the light toward its lip)
  float down = sat(-vP.y / uTall);
  if (inside) w = 0.03 + w * 0.62 * pow(down, 1.6) + uBurn * 0.9;
  w = max(w, smoothstep(0.955, 0.985, down) * 0.95);
  w = picked(w);
  gl_FragColor = ink(rays(atan(vP.z, vP.x), w, 48.0), w);
}`,
  // the plate behind the bells, seen from below: rings about its middle
  plate: /* glsl */ `
void main() {
  float r = length(vP.xz);
  float w = 0.2 + 0.24 * smoothstep(0.9, 1.0, r) + 0.12 * tone(normalize(vN)) + uBurn * 0.5;
  w = picked(w);
  gl_FragColor = ink(engrave(r, w, uPx), w);
}`,
  // the tanks: oxygen in level lines, fuel in lines aslant (two hatchings, as an engineer's section tells two things
  // apart); full to their mark, and bare above it
  tank: /* glsl */ `
uniform float uFill, uFrom, uTo, uKind;
void main() {
  vec3 n = normalize(vN);
  float a = atan(vP.z, vP.x), w = tone(n);
  float at = mix(uFrom, uTo, uFill), full = smoothstep(at + 0.015, at - 0.015, vP.y);
  float c = uKind > 0.5 ? vP.y * 0.72 + a * 0.95 : vP.y;
  float lit = 0.16 + w * 0.86;
  float bare = 0.05 + w * 0.2;
  w = picked(mix(bare, lit, full));
  float l = mix(engrave(vP.y, w, uPx * 0.6), engrave(c, w, uPx * (uKind > 0.5 ? 0.6 : 1.0)), full);
  float mark = smoothstep(0.05, 0.025, abs(vP.y - at)) * step(0.01, uFill) * step(uFill, 0.995);
  vec4 col = ink(l, w);
  if (uKind < 0.5) col.rgb = mix(uDark, mix(uMid * 0.82, uMid * 1.06, w), l);
  gl_FragColor = mix(col, vec4(uLite, 1.0), mark);
}`,
  // the lattice of a fin: small, so a plain tone
  fin: /* glsl */ `
void main() { float w = picked(0.1 + tone(normalize(vN)) * 0.8); gl_FragColor = ink(w, w); }`,
  // the fire: grain streaming from the bells, thick in the middle, gone at its edge; the bright knots of a plume near them
  fire: /* glsl */ `
uniform float uTime, uLong, uForce, uSeed; uniform vec3 uFire;
void main() {
  float t = sat(-vP.y / uLong), a = atan(vP.z, vP.x);
  vec3 n = normalize(vN), v = normalize(-vV);
  float body = pow(abs(dot(n, v)), 2.2);
  float knots = 0.5 + 0.5 * cos(t * 46.0 - 0.6);
  float I = body * pow(1.0 - t, 1.7) * (1.05 + (0.75 - 0.5 * uMist) * knots * exp(-t * 6.0));
  float I2 = I * uForce;
  float g1 = hash(vec2(floor(a * 21.0), floor((vP.y + uTime * 26.0) * 5.5) + uSeed));
  float g2 = hash(vec2(floor(a * 47.0) + 9.0, floor((vP.y + uTime * 34.0) * 12.0) + uSeed));
  float on = step(g1, I2 * 0.72) * 0.6 + step(g2, I2) * 0.75;
  float hot = smoothstep(0.35, 0.95, I2) * (1.0 - 0.62 * uMist);
  vec3 col = mix(uFire, mix(uLite, vec3(1.0), 0.5), hot);
  gl_FragColor = vec4(col, sat(on * 1.25 + hot * 0.8) * smoothstep(0.0, 0.12, I2));
}`,
  // the pad: seven rings, the orbits, cut in the ground; the booster's shadow lies across them
  pad: /* glsl */ `
uniform float uFade, uLand;
void main() {
  float r = length(vP.xz), px = length(vec2(dFdx(r), dFdy(r)));
  float k = (r - 1.7) / 1.45, i = floor(k), f = fract(k);
  float ring = step(0.0, i) * step(i, 6.5) * smoothstep(0.0, px / 1.45 + 0.01, f) * smoothstep(0.34 + px / 1.45, 0.34, f);
  vec2 q = vP.xz * mat2(0.93, -0.36, 0.36, 0.93);
  float sh = smoothstep(1.15 + q.x * 0.03, 0.8, abs(q.y)) * step(0.0, q.x) * smoothstep(12.5, 1.0, q.x) * uLand;
  float under = smoothstep(2.3, 0.5, r) * uLand;
  float w = 0.12 + ring * 0.42 + (sh + under) * 0.5 * uMist;
  float l = engrave(r, w, uPx);
  // (dark on the mist; on the night the same rings in light, quieter)
  gl_FragColor = vec4(mix(uMid, uDark, uMist), l * smoothstep(12.6, 9.0, r) * uFade * mix(0.5, 1.0, uMist));
}`,
};

export function createRocket({ canvas, onDraw }) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 10, 140);
  cam.position.z = DIST;

  // ---------------------------------------------------------------- what all the parts share
  const U = {
    uPx: { value: 30 }, uFore: { value: 1 }, uDpr: { value: 1 }, uMist: { value: 0 }, uBurn: { value: 0 }, uTime: { value: 0 },
    uLight: { value: new THREE.Vector3(-0.62, 0.34, 0.71).normalize() }, uRim: { value: new THREE.Vector3(0.9, 0.12, -0.42).normalize() },
    uDark: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLite: { value: new THREE.Color() }, uFire: { value: new THREE.Color() },
    uSoot: { value: 0 }, uCut: { value: 0 }, uFace: { value: 0 },
  };
  const NIGHT = { dark: [0.016, 0.04, 0.105], mid: [0.52, 0.66, 0.9], lite: [0.955, 0.97, 0.995], fire: [0.67, 0.79, 1.0] };
  const MIST = { dark: [0.03, 0.115, 0.27], mid: [0.7, 0.8, 0.94], lite: [0.985, 0.99, 1.0], fire: [0.165, 0.333, 0.573] };
  // each part has its own dimming, so one can be shown and the rest stand back
  const parts = {};
  const mat = (frag, part, own = {}, o = {}) => {
    const p = (parts[part] ||= { uDim: { value: 0 }, uHot: { value: 0 } });
    return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: HEAD + FRAG[frag], uniforms: { ...U, ...p, ...own }, side: THREE.DoubleSide, ...o });
  };

  // the name, drawn once, up the side
  const nameC = document.createElement('canvas');
  nameC.width = 256; nameC.height = 2048;
  const nameT = new THREE.CanvasTexture(nameC);
  nameT.anisotropy = 8;
  const drawName = () => {
    const x = nameC.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = '#000'; x.fillRect(0, 0, 256, 2048);
    x.translate(128, 1024); x.rotate(-Math.PI / 2);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = "600 300px 'Open Sauce One', 'Helvetica Neue', sans-serif";
    try { x.letterSpacing = '-10px'; } catch (e) {}
    const wide = x.measureText('Metamorph').width;
    x.scale(1980 / wide, 1); x.fillText('Metamorph', 0, 14);
    nameT.needsUpdate = true;
  };
  drawName();

  const rocket = new THREE.Group(), tilt = new THREE.Group(), lean = new THREE.Group(), spin = new THREE.Group();
  const one = new THREE.Group(), two = new THREE.Group();
  scene.add(rocket); rocket.add(tilt); tilt.add(lean); lean.add(spin); spin.add(one, two);
  const add = (g, geo, m, y = 0, x = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  // (a surface turned about the axis, its positions left in the rocket's own units so the lines run through every part)
  const lathe = (pts, seg = 96) => new THREE.LatheGeometry((pts[0][1] > pts[pts.length - 1][1] ? [...pts].reverse() : pts).map(([r, y]) => new THREE.Vector2(r, y)), seg);

  // ---------------------------------------------------------------- the first stage
  const shellU = (low, high, named) => ({ uName: { value: nameT }, uLow: { value: low }, uHigh: { value: high }, uNamed: { value: named } });
  add(one, lathe([[1, 0.25], [1, 3], [1, 6.3], [1, 10], [1, Y.inter]]), mat('shell', 'shell', shellU(0.7, 13.75, 1)));
  add(one, lathe([[0.97, 0], [1.012, 0.02], [1.012, 0.62], [1, 0.64]]), mat('carbon', 'heat', { uAlong: { value: 1 } }));
  add(one, lathe([[1.004, Y.inter], [1.012, Y.inter + 0.03], [1.012, Y.top1 - 0.03], [1, Y.top1]]), mat('carbon', 'brain', { uAlong: { value: 0 } }));
  // (the cold-gas jets, two small boxes high on the interstage)
  [0.5, 0.5 + Math.PI].forEach((a) => { const o = add(one, new THREE.BoxGeometry(0.2, 0.42, 0.34), mat('fin', 'jets'), 15.2, Math.cos(a) * 1.05, Math.sin(a) * 1.05); o.rotation.y = -a; });
  const plate = add(one, new THREE.RingGeometry(0.001, 0.99, 64, 1), mat('plate', 'heat'), 0.02);
  plate.geometry.rotateX(Math.PI / 2);
  // nine engines: one in the middle, eight round it
  const bell = (r0, r1, h, seg) => lathe(Array.from({ length: 12 }, (_, i) => { const t = i / 11; return [r0 + (r1 - r0) * Math.pow(t, 0.62), -t * h]; }), seg);
  const bellG = bell(0.075, 0.232, 0.66, 40), neckG = lathe([[0.11, 0.05], [0.11, -0.03], [0.075, -0.05]], 24);
  const bellM = mat('bell', 'engines', { uTall: { value: 0.66 } });
  [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos((i / 8) * TAU + TAU / 16) * 0.68, Math.sin((i / 8) * TAU + TAU / 16) * 0.68])].forEach(([x, z]) => { add(one, bellG, bellM, 0.0, x, z); add(one, neckG, bellM, 0.0, x, z); });
  // its tanks: fuel below, oxygen above
  const tankG = (a, b, r = 0.9) => { const d = 0.42, p = []; for (let i = 0; i <= 8; i++) p.push([Math.max(0.001, Math.sin((i / 8) * Math.PI / 2) * r), a + d - Math.cos((i / 8) * Math.PI / 2) * d]); for (let i = 0; i <= 8; i++) p.push([Math.max(0.001, Math.cos((i / 8) * Math.PI / 2) * r), b - d + Math.sin((i / 8) * Math.PI / 2) * d]); return lathe(p, 72); };
  const fill = { value: 1 }, fill2 = { value: 1 };
  const inner = [];
  const tank = (g, a, b, kind, f) => inner.push(add(g, tankG(a, b), mat('tank', kind ? 'fuel' : 'oxygen', { uFill: f, uFrom: { value: a }, uTo: { value: b }, uKind: { value: kind } })));
  tank(one, Y.tank1[0], Y.tank1[1], 1, fill); tank(one, Y.tank2[0], Y.tank2[1], 0, fill);
  // four fins, a true lattice, folded up against the body and turned out to steer
  const bars = [];
  for (let i = 0; i <= 5; i++) { bars.push(new THREE.BoxGeometry(0.036, 1.02, 0.15).translate(-0.48 + i * 0.192, 0.56, 0)); bars.push(new THREE.BoxGeometry(0.996, 0.036, 0.15).translate(0, 0.07 + i * 0.196, 0)); }
  const finG = join(bars), finM = mat('fin', 'fins');
  const fins = Array.from({ length: 4 }, (_, i) => { const p = new THREE.Group(), h = new THREE.Group(); p.rotation.y = -(i * TAU) / 4; h.position.set(1.09, Y.fins, 0); h.rotation.order = 'ZYX'; const o = new THREE.Mesh(finG, finM); o.rotation.y = Math.PI / 2; h.add(o); p.add(h); one.add(p); return h; });
  // four legs, folded up the body, let down for the ground, each with its strut
  const legG = (() => { const s = new THREE.Shape(); s.moveTo(-0.44, 0); s.lineTo(0.44, 0); s.lineTo(0.2, 3.7); s.quadraticCurveTo(0, 4.5, -0.2, 3.7); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.065); })();
  const legM = mat('carbon', 'legs', { uAlong: { value: 0 } }), strutM = mat('fin', 'legs');
  const legs = Array.from({ length: 4 }, (_, i) => {
    const p = new THREE.Group(), h = new THREE.Group(); p.rotation.y = -((i + 0.5) * TAU) / 4; h.position.set(1.05, Y.legs, 0);
    const o = new THREE.Mesh(legG, legM); o.rotation.y = Math.PI / 2; h.add(o); p.add(h);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 1, 14), strutM); p.add(s); one.add(p);
    return { h, s };
  });
  // the fire
  const LONG1 = 15, LONG2 = 8;
  const plume = (g, r, long, y, part) => { const u = { uLong: { value: long }, uForce: { value: 0 }, uSeed: { value: part } }; const o = add(g, lathe([[r * 0.86, 0], [r * 1.12, -long * 0.06], [r * 1.32, -long * 0.2], [r * 1.3, -long * 0.5], [r * 0.95, -long * 0.8], [r * 0.4, -long]], 64), mat('fire', 'fire', u, { transparent: true, depthWrite: false, side: THREE.FrontSide })); o.position.y = y; o.renderOrder = 5; return { o, u }; };
  const fire1 = plume(one, 0.92, LONG1, -0.6, 0), fire2 = plume(two, 0.55, LONG2, 14.2, 7);

  // ---------------------------------------------------------------- the second stage, and the nose over its cargo
  add(two, lathe([[1, Y.top1], [1, 17.7], [1, Y.top2]]), mat('shell', 'shell', shellU(16.25, 19.2, 0)));
  add(two, lathe([[1, Y.top2], [1.3, Y.top2 + 0.55], ...Array.from({ length: 6 }, (_, i) => [1.34, 20.2 + i * 0.42]), ...Array.from({ length: 16 }, (_, i) => { const t = (i + 1) / 16; return [Math.max(0.001, 1.34 * Math.pow(1 - Math.pow(t, 1.9), 0.62)), 22.3 + t * (Y.nose - 22.3)]; })]), mat('shell', 'nose', shellU(99, 100, 0)));
  const vac = add(two, bell(0.13, 0.62, 1.75, 56), mat('bell', 'engines', { uTall: { value: 1.75 } }), 16.0);
  tank(two, 16.3, 17.5, 1, fill2); tank(two, 17.6, 19.25, 0, fill2);

  // ---------------------------------------------------------------- the pad
  const pad = add(rocket, new THREE.CircleGeometry(12.8, 160).rotateX(-Math.PI / 2), mat('pad', 'pad', { uFade: { value: 0 }, uLand: { value: 0 } }, { transparent: true, depthWrite: false }));
  pad.renderOrder = -1;

  // ---------------------------------------------------------------- drawing a pose
  let W = 1, H = 1, dpr = 1;
  const size = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, d = Math.min(2, devicePixelRatio || 1);
    if (w === W && h === H && d === dpr) return false;
    W = w; H = h; dpr = d;
    renderer.setPixelRatio(d); renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    return true;
  };
  const lerp3 = (c, a, b, t) => c.setRGB(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, THREE.LinearSRGBColorSpace);
  THREE.ColorManagement.enabled = false;
  const legAt = (t) => t * t * (3 - 2 * t);
  const draw = (s, time) => {
    size();
    const aspect = W / H;
    U.uDpr.value = dpr; U.uTime.value = time % 1000; U.uMist.value = s.mist; U.uSoot.value = s.soot; U.uCut.value = s.cut; U.uBurn.value = Math.max(0, s.burn);
    U.uPx.value = ((H * dpr) / SPAN) * s.k; U.uFore.value = Math.max(0.2, Math.cos(s.lean * RAD));
    lerp3(U.uDark.value, NIGHT.dark, MIST.dark, s.mist); lerp3(U.uMid.value, NIGHT.mid, MIST.mid, s.mist); lerp3(U.uLite.value, NIGHT.lite, MIST.lite, s.mist); lerp3(U.uFire.value, NIGHT.fire, MIST.fire, s.mist);
    rocket.position.set((s.x - 0.5) * SPAN * aspect, (0.5 - s.y) * SPAN, 0);
    rocket.scale.setScalar(s.k);
    tilt.rotation.z = -s.tilt * RAD; lean.rotation.x = s.lean * RAD; spin.rotation.y = s.spin; spin.position.y = -s.fy;
    // (the cut always faces you, however it is turned: the face is set against the turn)
    U.uFace.value = Math.PI / 2 + s.spin - s.turn;
    // the second stage goes on its own way
    const u = Math.max(0, s.sep);
    two.visible = u < 0.995;
    two.position.set(u * u * 5, u * 0.7 + u * u * 34, 0); two.rotation.z = -u * u * 0.12;
    vac.visible = two.visible;
    const cutting = s.cut > 0.002; inner.forEach((o) => { o.visible = cutting; });
    fill.value = s.fill; fill2.value = s.fill2 ?? 1;
    fins.forEach((h) => { h.rotation.z = -s.fins * Math.PI / 2; });
    const lt = legAt(Math.max(0, Math.min(1, s.legs))), la = lt * 117 * RAD;
    legs.forEach(({ h, s: st }) => {
      h.rotation.z = -la;
      // the strut from the body to two thirds along the leg
      const px = 1.05 + Math.sin(la) * 2.7, py = Y.legs + Math.cos(la) * 2.7, bx = 1.0, by = 3.4, dx = px - bx, dy = py - by, L = Math.hypot(dx, dy);
      st.visible = lt > 0.03; st.position.set((px + bx) / 2, (py + by) / 2, 0); st.scale.set(1, L, 1); st.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    });
    fire1.o.visible = s.burn > 0.01; fire1.u.uForce.value = s.burn; fire1.o.scale.set(0.8 + 0.2 * s.burn, 0.35 + 0.65 * s.burn, 0.8 + 0.2 * s.burn);
    const b2 = s.burn2 ?? 0; fire2.o.visible = b2 > 0.01 && two.visible; fire2.u.uForce.value = b2;
    // the pad comes up to meet it: alt is how far the feet still are from the ground
    pad.visible = s.pad > 0.01; pad.material.uniforms.uFade.value = s.pad; pad.material.uniforms.uLand.value = Math.max(0, 1 - s.alt / 7);
    pad.position.y = -s.fy + Y.legs + Math.cos(117 * RAD) * 4.05 - 0.1 - s.alt;
    renderer.render(scene, cam);
    onDraw?.(s);
  };
  // one part shown and the rest let back (null: all of it)
  const show = (names, t) => { let moving = false; Object.entries(parts).forEach(([k, p]) => { if (k === 'pad' || k === 'fire') return; const hot = names?.includes(k) ? 1 : 0, dim = names && !hot ? 1 : 0; [[p.uHot, hot], [p.uDim, dim]].forEach(([u, v]) => { if (Math.abs(u.value - v) > 0.004) { u.value += (v - u.value) * t; moving = true; } else u.value = v; }); }); return moving; };
  // where a point of the rocket is on the screen, in px (for the names set beside its parts)
  const v = new THREE.Vector3();
  const place = (stage, x, y, z = 0) => { v.set(x, y, z); (stage === 2 ? two : one).localToWorld(v); v.project(cam); return { x: (v.x * 0.5 + 0.5) * W, y: (0.5 - v.y * 0.5) * H }; };
  document.fonts?.load("600 300px 'Open Sauce One'").then(() => { drawName(); onDraw && dispatchEvent(new Event('mm:rocket')); }).catch(() => {});
  return { draw, size, show, place, renderer, parts, get px() { return (H / SPAN); } };
}

// several small boxes made one, so a fin is one thing to draw
function join(list) {
  const pos = [], nor = [], idx = []; let n = 0;
  list.forEach((g) => { const p = g.attributes.position.array, q = g.attributes.normal.array, ix = g.index.array; pos.push(...p); nor.push(...q); ix.forEach((i) => idx.push(i + n)); n += p.length / 3; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
