// The estate's paintbox (29 Dec; the Investor Corner, js/estate.js says what the estate is). The client's Notion asks
// for the answer at the quality of a painted scene; the user: a painting could not change as the money changes. So the
// estate is solid, in three dimensions, and is coloured in as a painting is: flat gouache in two or three tones with
// the brush seen in it, and an ink line where one thing ends and another begins.
//   Maker     puts a thing together out of plain solids, each with its colour, into one mesh
//   paint     what every thing is coloured with: the evening's light, the shade, the lamps near it; a thing that has just
//             come is ink on paper first, and the colour runs into it (uK)
//   finish    the ink lines, found where the things' own numbers, their faces and their depths change; the lamps' glow
// Every texture is drawn here on a canvas; nothing is loaded from outside.

import * as THREE from '../assets/vendor/three.module.min.js';

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const cols = new Map();
export const C = (hex) => { if (!cols.has(hex)) cols.set(hex, new THREE.Color(hex)); return cols.get(hex); };

// ---------------------------------------------------------------- the solids
const G = {}; // (each plain solid once, one metre in size)
const geo = (k, make) => (G[k] ||= make());
const UNIT = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
const M4 = THREE.Matrix4, eul = new THREE.Euler(), qua = new THREE.Quaternion(), v1 = V(), v2 = V(), n3 = new THREE.Matrix3();

export class Maker {
  constructor(seed = 0) { this.P = []; this.N = []; this.Q = []; this.A = []; this.U = []; this.m = new M4(); this.st = []; this.id = seed * 7.13 + 1; this.tone = 1; }
  // work inside a place of its own: moved, turned, sized
  in(x, y, z, ry, fn, s = 1, rx = 0, rz = 0) {
    this.st.push(this.m.clone());
    this.m.multiply(new M4().compose(v1.set(x, y, z), qua.setFromEuler(eul.set(rx, ry || 0, rz, 'YXZ')), typeof s === 'number' ? v2.set(s, s, s) : v2.set(...s)));
    fn(this); this.m = this.st.pop(); return this;
  }
  // one body made of several masses of one colour: no ink where they meet
  one(fn) { this.id++; const c = {}; this.whole = c; fn(this); this.whole = null; return this; }
  add(g, color, { glow = 0, same = false, uv = false } = {}) {
    if (this.whole) { const w = this.whole; if (w[color] === undefined) w[color] = ++this.top || (this.top = this.id + 1000); this.id = w[color]; } else if (!same) this.id++;
    const c = C(color), src = g.index ? (g.__flat ||= g.toNonIndexed()) : g, p = src.attributes.position, n = src.attributes.normal, u = src.attributes.uv, part = (this.id * 0.6180339) % 1;
    n3.getNormalMatrix(this.m);
    for (let i = 0; i < p.count; i++) {
      v1.fromBufferAttribute(p, i).applyMatrix4(this.m); v2.fromBufferAttribute(n, i).applyMatrix3(n3).normalize();
      this.P.push(v1.x, v1.y, v1.z); this.N.push(v2.x, v2.y, v2.z); this.Q.push(c.r * this.tone, c.g * this.tone, c.b * this.tone); this.A.push(glow, part);
      if (uv || this.uv) { this.uv = true; this.U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
    }
    return this;
  }
  // a box stands on y; w along x, h up, d along z
  box(x, y, z, w, h, d, color, o = {}) { return this.in(x, y, z, o.ry, () => this.add(UNIT(), color, o), [w, h, d], o.rx, o.rz); }
  // a round post stands on y: r0 at its foot, r1 at its head
  cyl(x, y, z, r0, r1, h, color, o = {}) {
    const seg = o.seg || 12, k = `c${seg}:${(r1 / r0).toFixed(3)}:${o.open ? 1 : 0}`;
    const g = geo(k, () => new THREE.CylinderGeometry(r1 / r0, 1, 1, seg, 1, !!o.open).translate(0, 0.5, 0));
    return this.in(x, y, z, o.ry, () => this.add(g, color, o), [r0, h, r0 * (o.sz || 1)], o.rx, o.rz);
  }
  ball(x, y, z, r, color, o = {}) { return this.in(x, y, z, o.ry, () => this.add(geo(`s${o.seg || 12}`, () => new THREE.SphereGeometry(1, o.seg || 12, Math.round((o.seg || 12) * 0.7))), color, o), [r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1)], o.rx, o.rz); }
  ring(x, y, z, R, r, color, o = {}) { const g = geo(`t${(r / R).toFixed(3)}:${o.arc || 0}:${o.seg || 22}`, () => new THREE.TorusGeometry(1, r / R, 6, o.seg || 22, o.arc || TAU)); return this.in(x, y, z, o.ry, () => this.add(g, color, o), R, o.rx, o.rz); }
  // a rod from a to b
  rod(a, b, r, color, o = {}) {
    const d = V(...b).sub(V(...a)), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
    this.st.push(this.m.clone()); this.m.multiply(new M4().compose(V(...a), q, V(1, 1, 1)));
    this.cyl(0, 0, 0, r, o.r1 ?? r, L, color, { seg: 7, ...o }); this.m = this.st.pop(); return this;
  }
  tube(pts, r, color, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), o.n || 24, r, o.seg || 6, false), color, o); }
  // a flat shape with a thickness: its outline in x and y, its thickness along z, its middle at z
  slab(pts, z, d, color, o = {}) {
    const s = new THREE.Shape(); pts.forEach((p, i) => (p.length === 2 ? (i ? s.lineTo(...p) : s.moveTo(...p)) : p.length === 4 ? s.quadraticCurveTo(...p) : s.bezierCurveTo(...p)));
    const b = o.bevel || 0, g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: !!b, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: o.seg || 7 }).translate(0, 0, z - d / 2 + b);
    if (o.shape) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { v1.fromBufferAttribute(p, i); o.shape(v1); p.setXYZ(i, v1.x, v1.y, v1.z); } g.computeVertexNormals(); }
    return this.add(g, color, o);
  }
  // turned on a lathe: pairs of radius and height
  turn(x, y, z, pts, color, o = {}) { return this.in(x, y, z, 0, () => this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), o.seg || 14), color, o), o.s || 1); }
  // a picture or a page: a flat face looking along z, its corners' uv kept for a drawn texture
  face(x, y, z, w, h, color, o = {}) { return this.in(x, y, z, o.ry, () => this.add(geo('face', () => new THREE.PlaneGeometry(1, 1)), color, { ...o, uv: o.uv }), [w, h, 1], o.rx, o.rz); }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.P, 3)); g.setAttribute('normal', f(this.N, 3)); g.setAttribute('aCol', f(this.Q, 3)); g.setAttribute('aInk', f(this.A, 2));
    if (this.uv) g.setAttribute('uv', f(this.U, 2));
    this.P = this.N = this.Q = this.A = this.U = null;
    return g;
  }
}

// ---------------------------------------------------------------- drawn textures
export function canvasTex(w, h, draw, { srgb = false, repeat = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = 4;
  return t;
}
// the brush: wide strokes in red, finer ones in green, blots in blue, each round a middle grey; it repeats without a seam
export function brushTex(rand) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, w, h);
    const stroke = (n, len, wid, a, ch) => {
      for (let i = 0; i < n; i++) {
        const x = rand() * w, y = rand() * h, t = (rand() - 0.5) * 0.7, v = rand() < 0.5 ? 255 : 0, L = len * (0.4 + rand());
        const p = [128, 128, 128]; p[ch] = v; g.strokeStyle = `rgba(${p},${a * (0.4 + rand() * 0.6)})`; g.lineWidth = wid * (0.4 + rand()); g.lineCap = 'round';
        for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { if (Math.abs(x + ox - w / 2) > w * 0.9 || Math.abs(y + oy - h / 2) > h * 0.9) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + L * 0.5, y + oy + t * L * 0.2, x + ox + L * Math.cos(t), y + oy + L * Math.sin(t)); g.stroke(); }
      }
    };
    stroke(420, 150, 26, 0.2, 0); stroke(1500, 60, 5, 0.22, 1); stroke(300, 40, 46, 0.18, 2);
  });
}
// a tuft of leaves, for the crowns; the red says how lit each leaf is
export function leafTex(rand) {
  return canvasTex(256, 256, (g, w) => {
    g.clearRect(0, 0, w, w);
    for (let i = 0; i < 74; i++) {
      const a = rand() * TAU, r = Math.sqrt(rand()) * 92, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, s = 13 + rand() * 13, v = Math.round(110 + (1 - y / w) * 90 + rand() * 55);
      g.fillStyle = `rgb(${v},${v},${v})`; g.save(); g.translate(x, y); g.rotate(rand() * TAU); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.62, s, 0); g.quadraticCurveTo(0, s * 0.62, -s, 0); g.fill(); g.restore();
    }
  }, { repeat: false });
}

// ---------------------------------------------------------------- the paint
export const LAMPS = 12;
const PAINT_V = /* glsl */`
attribute vec3 aCol; attribute vec2 aInk;
varying vec3 vCol, vN, vNv, vW; varying vec2 vI; varying float vD;
#if defined(LEAF) || defined(PAGE)
varying vec2 vUv;
#endif
uniform float uTime, uWind;
#include <common>
#include <shadowmap_pars_vertex>
void main(){
  mat4 M = modelMatrix; vec3 col = aCol; float part = aInk.y;
  #ifdef USE_INSTANCING
  M = modelMatrix * instanceMatrix; part = fract(part + float(gl_InstanceID) * 0.381);
  #endif
  #ifdef USE_INSTANCING_COLOR
  col *= instanceColor;
  #endif
  vec4 worldPosition = M * vec4(position, 1.0);
  vN = normalize(mat3(M) * normal);
  #ifdef LEAF
  vUv = uv; float hh = worldPosition.y - M[3].y;
  worldPosition.x += (sin(uTime * 1.1 + worldPosition.x * 0.5 + worldPosition.z * 0.3) * 0.045 + sin(uTime * 2.7 + worldPosition.x * 2.1 + position.y * 3.0) * 0.018) * uWind * min(hh, 5.0);
  worldPosition.y += sin(uTime * 2.1 + worldPosition.z * 2.3 + position.x * 3.0) * 0.012 * uWind * min(hh, 3.0);
  #endif
  #ifdef PAGE
  vUv = uv;
  #endif
  vCol = col; vI = vec2(aInk.x, part); vW = worldPosition.xyz;
  vec4 mv = viewMatrix * worldPosition; vD = -mv.z; vNv = mat3(viewMatrix) * vN;
  vec3 transformedNormal = vNv;
  #include <shadowmap_vertex>
  gl_Position = projectionMatrix * mv;
}`;
const PAINT_F = /* glsl */`
layout(location = 1) out highp vec4 gInk;
varying vec3 vCol, vN, vNv, vW; varying vec2 vI; varying float vD;
uniform vec3 uSunDir, uSun, uSky, uEarth, uFogC, uPaper; uniform float uFog0, uFog1, uK, uGlow, uDry, uTime;
uniform sampler2D tBrush; uniform vec4 uLamp[${LAMPS}]; uniform vec3 uLampC[${LAMPS}];
#if defined(LEAF) || defined(PAGE)
varying vec2 vUv; uniform sampler2D tMap;
#endif
#ifdef GROUND
uniform vec4 uPlot; uniform float uGreen;
#endif
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 alb = vCol; float glow = vI.x;
  #ifdef LEAF
  vec4 lf = texture2D(tMap, vUv); if (lf.a < 0.5) discard;
  N = normalize(vN); alb *= 0.62 + lf.r * 0.62; alb = mix(alb, alb * vec3(1.35, 1.0, 0.62), uDry * 0.7);
  #endif
  #ifdef PAGE
  vec4 pg = texture2D(tMap, vUv); if (pg.a < 0.4) discard; alb = pg.rgb;
  #endif
  vec3 an = abs(N); vec2 q = an.y > 0.62 ? vW.xz : an.x > 0.62 ? vW.zy : vW.xy;
  vec3 br = texture2D(tBrush, q * 0.115).rgb, b2 = texture2D(tBrush, q.yx * 0.37 + 0.3).rgb;
  #ifdef GROUND
  // the land: the lawn within the plot, the fields round it, each its own crop, combed one way
  vec2 g = vW.xz; float wob = (br.r - 0.5) * 2.2;
  vec2 pd = abs(g - uPlot.xy) - uPlot.zw; float inn = smoothstep(0.35, -0.35, max(pd.x, pd.y) + wob * 0.8);
  float a = 0.22; vec2 f = mat2(cos(a), -sin(a), sin(a), cos(a)) * g; vec2 cell = floor((f + vec2(floor(f.y / 23.0) * 9.0, 0.0)) / vec2(31.0, 23.0)); float hc = hash(cell);
  vec3 crop = hc < 0.3 ? vec3(0.30, 0.33, 0.10) : hc < 0.55 ? vec3(0.13, 0.25, 0.12) : hc < 0.8 ? vec3(0.42, 0.32, 0.12) : vec3(0.18, 0.29, 0.13);
  vec2 dir = hash(cell + 3.0) < 0.5 ? vec2(1.0, 0.0) : vec2(0.0, 1.0); float fur = sin(dot(f, dir) * 4.2 + wob); crop *= 0.9 + 0.16 * smoothstep(-0.2, 0.3, fur) * smoothstep(120.0, 30.0, vD);
  vec2 ce = abs(fract((f + vec2(floor(f.y / 23.0) * 9.0, 0.0)) / vec2(31.0, 23.0)) - 0.5) * vec2(31.0, 23.0); float bund = smoothstep(14.6, 15.2, ce.x) + smoothstep(10.6, 11.2, ce.y); crop = mix(crop, vec3(0.16, 0.24, 0.11), clamp(bund, 0.0, 1.0) * 0.8);
  vec3 lawn = mix(vec3(0.24, 0.27, 0.10), vec3(0.105, 0.27, 0.12), uGreen); lawn *= 0.94 + 0.12 * smoothstep(-0.12, 0.12, sin(g.x * 1.55)) * uGreen;
  alb = mix(crop, lawn, inn); alb *= 0.86 + 0.28 * b2.r; alb = mix(alb, alb * vec3(1.5, 1.12, 0.62), uDry * (0.35 + 0.65 * inn));
  #endif
  float nl = dot(N, uSunDir), sh = 1.0;
  #if NUM_DIR_LIGHT_SHADOWS > 0
  DirectionalLightShadow dl = directionalLightShadows[0];
  sh = getShadow(directionalShadowMap[0], dl.shadowMapSize, dl.shadowIntensity, dl.shadowBias, dl.shadowRadius, vDirectionalShadowCoord[0]);
  #endif
  float e = br.r - 0.5, e2 = b2.g - 0.5;
  // (the light laid on in two flats, its edge as a brush leaves it)
  float k1 = smoothstep(0.02, 0.1, nl + e * 0.25) * smoothstep(0.38, 0.62, sh + e2 * 0.5), k2 = k1 * smoothstep(0.52, 0.6, nl + e * 0.3);
  vec3 amb = mix(uEarth, uSky, smoothstep(-0.5, 0.75, N.y + e * 0.35));
  vec3 L = amb + uSun * (k1 * 0.7 + k2 * 0.3);
  for (int i = 0; i < ${LAMPS}; i++) {
    vec3 d = uLamp[i].xyz - vW; float r = uLamp[i].w, f0 = 1.0 - dot(d, d) / (r * r + 0.001);
    if (f0 > 0.0) { float w = dot(N, normalize(d)), p = f0 * f0 * (0.42 * smoothstep(-0.92, -0.2, w) + 0.58 * max(0.0, w)) + e2 * 0.05; p = mix(p, floor(p * 4.0 + 0.5) / 4.0, 0.5); L += uLampC[i] * max(p, 0.0); }
  }
  vec3 c = alb * L * (1.0 + e * 0.2 + e2 * 0.12);
  c = mix(c, vCol * (0.25 + glow * uGlow), step(0.01, glow));
  #ifdef PAGE
  c = mix(alb * L, alb * (0.35 + uGlow * 0.9), vI.x);
  #endif
  #ifdef WATER
  float wv = sin(vW.x * 3.1 + uTime * 0.7 + e * 9.0) * sin(vW.z * 3.7 - uTime * 0.6 + e2 * 9.0); c = vCol * (L * 0.75 + 0.2) * (1.0 + 0.5 * smoothstep(0.35, 0.45, wv)) + vCol * glow * uGlow;
  #endif
  // just come: ink on paper, and the colour runs into it
  float run = smoothstep(uK * 1.5 - 0.35, uK * 1.5 - 0.5, 0.5 + e * 1.6 + e2 * 0.5); c = mix(uPaper * (0.5 + 0.5 * dot(L, vec3(0.33))), c, uK > 0.995 ? 1.0 : run);
  float fo = smoothstep(uFog0, uFog1, vD); c = mix(c, uFogC, fo);
  gl_FragColor = vec4(c, 1.0);
  #ifdef LEAF
  gInk = vec4(0.5, 0.5, vI.y, log2(1.0 + vD));
  #else
  gInk = vec4(normalize(vNv).xy * 0.5 + 0.5, vI.y, log2(1.0 + vD));
  #endif
}`;

// what all the paint shares: the evening, the lamps, the wind
export function paintBox(rand) {
  const U = {
    uTime: { value: 0 }, uWind: { value: 1 }, uSunDir: { value: V(-0.6, 0.5, 0.55).normalize() }, uSun: { value: new THREE.Color(1, 1, 1) }, uSky: { value: new THREE.Color() }, uEarth: { value: new THREE.Color() },
    uFogC: { value: new THREE.Color() }, uPaper: { value: new THREE.Color(0.86, 0.87, 0.84) }, uFog0: { value: 70 }, uFog1: { value: 330 }, uGlow: { value: 1 }, uDry: { value: 0 },
    tBrush: { value: brushTex(rand) }, uLamp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -99, 0, 0.1)) }, uLampC: { value: Array.from({ length: LAMPS }, () => V()) },
    uPlot: { value: new THREE.Vector4(0, 3, 14, 11) }, uGreen: { value: 0.4 },
  };
  const leaf = leafTex(rand);
  const lights = THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
  const make = (defines = {}, extra = {}, opt = {}) => new THREE.ShaderMaterial({ vertexShader: PAINT_V, fragmentShader: PAINT_F, defines, uniforms: { ...lights, ...U, uK: { value: 1 }, tMap: { value: null }, ...extra }, lights: true, ...opt });
  const solid = make(), leaves = make({ LEAF: '' }, { tMap: { value: leaf } }, { side: THREE.DoubleSide });
  const water = make({ WATER: '' }), ground = make({ GROUND: '' });
  const page = (map) => make({ PAGE: '' }, { tMap: { value: map } }, { side: THREE.DoubleSide });
  const leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leaf, alphaTest: 0.5, side: THREE.DoubleSide });
  // a thing on its way in or out has a paint of its own, to say how far the colour has run
  const spare = new Map();
  const coming = (base) => { const l = spare.get(base) || []; spare.set(base, l); return l.pop() || Object.assign(new THREE.ShaderMaterial({ vertexShader: PAINT_V, fragmentShader: PAINT_F, defines: base.defines, uniforms: { ...base.uniforms, uK: { value: 0 } }, lights: true, side: base.side }), { base }); };
  const back = (m) => spare.get(m.base).push(m);
  return { U, solid, leaves, water, ground, page, leafDepth, coming, back };
}

// ---------------------------------------------------------------- the sky, and the finish
export const SKY_V = /* glsl */`varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }`;
export const SKY_F = /* glsl */`
layout(location = 1) out highp vec4 gInk; varying vec3 vP; uniform sampler2D tBrush; uniform vec3 uTop, uMid, uLow, uGlowC, uCloudA, uCloudB; uniform float uTime, uNight;
float n(vec2 p){ vec3 a = texture2D(tBrush, p).rgb, b = texture2D(tBrush, p * 2.3 + 0.37).rgb, c = texture2D(tBrush, p * 5.1 + 0.11).rgb; return a.b * 0.55 + b.b * 0.28 + c.r * 0.17; }
void main(){
  vec3 d = normalize(vP); float h = d.y, az = atan(d.x, -d.z); vec2 q = vec2(az * 0.42, h * 1.5);
  float e = texture2D(tBrush, q * vec2(1.4, 1.1)).r - 0.5; float hh = h + e * 0.05;
  vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.2, hh)); c = mix(c, uTop, smoothstep(0.14, 0.62, hh));
  c = mix(c, uGlowC, smoothstep(0.17, -0.02, hh) * (0.35 + 0.65 * smoothstep(1.5, 0.1, abs(az + 0.55))));
  // clouds in flats: a body, and its under side still catching the sun
  vec2 k = vec2(az * 0.5 + uTime * 0.0012, h * 2.6); float m = n(k), low = smoothstep(0.02, 0.07, h) * smoothstep(0.42, 0.14, h);
  float a = smoothstep(0.545, 0.565, m) * low, b = smoothstep(0.545, 0.56, n(k + vec2(0.006, 0.03))) * low;
  c = mix(c, uCloudA, a * 0.75); c = mix(c, uCloudB, a * (1.0 - b) * 0.85);
  vec2 sg = floor(vec2(az, h) * 90.0); float st = fract(sin(dot(sg, vec2(12.9, 78.2))) * 43758.5); vec2 sf = fract(vec2(az, h) * 90.0) - 0.5;
  c += vec3(0.9, 0.95, 1.0) * step(0.985, st) * smoothstep(0.16, 0.05, length(sf)) * smoothstep(0.1, 0.35, h) * (0.35 + uNight) * (1.0 - a);
  gl_FragColor = vec4(c, 1.0); gInk = vec4(0.5, 0.5, 0.013, 10.0);
}`;
const FS_V = /* glsl */`varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BRIGHT_F = /* glsl */`uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, (i == 0 || i == 2) ? -1.0 : 1.0); vec3 s = min(texture2D(t, vUv + o * px).rgb, vec3(5.0)); c += s * smoothstep(1.25, 2.1, max(s.r, max(s.g, s.b))); } gl_FragColor = vec4(c * 0.25, 1.0); }`;
const BLUR_F = /* glsl */`uniform sampler2D t; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + dir * 1.38).rgb + texture2D(t, vUv - dir * 1.38).rgb) * 0.316; c += (texture2D(t, vUv + dir * 3.23).rgb + texture2D(t, vUv - dir * 3.23).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }`;
const FINISH_F = /* glsl */`
uniform sampler2D tScene, tInk, tBloom, tBrush; uniform vec2 px; uniform float uLine, uBloom, uFar; uniform vec3 uInk; varying vec2 vUv;
vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec3 b = texture2D(tBrush, vUv * vec2(3.1, 2.3)).rgb;
  // (the hand is not quite steady: the line is looked for a little to one side, and is heavier here than there)
  vec2 uv = vUv + (b.rb - 0.5) * px * 3.0; vec2 o = px * uLine * (0.75 + b.g * 0.5);
  vec4 m = texture2D(tInk, uv), a1 = texture2D(tInk, uv + vec2(-o.x, -o.y)), a2 = texture2D(tInk, uv + vec2(o.x, o.y)), a3 = texture2D(tInk, uv + vec2(o.x, -o.y)), a4 = texture2D(tInk, uv + vec2(-o.x, o.y));
  float near = min(m.a, min(min(a1.a, a2.a), min(a3.a, a4.a)));
  float id = max(abs(a1.b - a2.b), abs(a3.b - a4.b)), nn = max(length(a1.rg - a2.rg), length(a3.rg - a4.rg)), dd = max(abs(a1.a + a2.a - 2.0 * m.a), abs(a3.a + a4.a - 2.0 * m.a));
  float far = smoothstep(uFar, uFar + 1.6, near);
  float l = max(smoothstep(0.012, 0.04, id) * 0.8, max(smoothstep(0.16, 0.4, nn) * 0.55, smoothstep(0.03, 0.09, dd)));
  l *= mix(1.0, 0.22, far) * step(near, 9.5);
  vec3 c = texture2D(tScene, vUv).rgb;
  c = mix(c, uInk + c * 0.1, l * 0.86);
  c += texture2D(tBloom, vUv).rgb * uBloom;
  c = c * (1.0 + c * 0.1) / (1.0 + c * 0.5) * 1.14; // (a soft shoulder, so the lamps keep their colour)
  float g = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(g), c, 1.14);
  c *= 0.985 + (b.g - 0.5) * 0.07; // (the paper's tooth)
  gl_FragColor = vec4(srgb(clamp(c, 0.0, 1.0)), 1.0);
}`;

// everything after the things are drawn: two layers (the colour, and what the ink needs to know), then the page
export function finisher(renderer, U, { samples = 4 } = {}) {
  const T = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, ...o });
  const main = T({ count: 2, samples }), A = T({ depthBuffer: false }), B = T({ depthBuffer: false });
  main.textures[1].minFilter = main.textures[1].magFilter = THREE.LinearFilter;
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), quad = new THREE.Mesh(tri); quad.frustumCulled = false; sc.add(quad);
  const fs = (f, u) => new THREE.ShaderMaterial({ vertexShader: FS_V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
  const bright = fs(BRIGHT_F, { t: { value: main.textures[0] }, px: { value: new THREE.Vector2() } }), blur = fs(BLUR_F, { t: { value: null }, dir: { value: new THREE.Vector2() } });
  const fin = fs(FINISH_F, { tScene: { value: main.textures[0] }, tInk: { value: main.textures[1] }, tBloom: { value: A.texture }, tBrush: U.tBrush, px: { value: new THREE.Vector2() }, uLine: { value: 1 }, uBloom: { value: 0.55 }, uFar: { value: 6.1 }, uInk: { value: new THREE.Color('#141a33') } });
  const pass = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(sc, cam); };
  let pw = 4, ph = 4;
  return {
    main, fin,
    size(w, h, dpr, aa = samples) { pw = w; ph = h; if (main.samples !== aa) { main.samples = aa; main.dispose(); } main.setSize(w, h); A.setSize(w >> 2, h >> 2); B.setSize(w >> 2, h >> 2); fin.uniforms.px.value.set(1 / w, 1 / h); fin.uniforms.uLine.value = Math.max(0.7, dpr * 0.62); bright.uniforms.px.value.set(1 / w, 1 / h); },
    draw(scene, camera) {
      renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, camera);
      pass(bright, A);
      for (const s of [1, 2]) { blur.uniforms.t.value = A.texture; blur.uniforms.dir.value.set((s * 4) / pw, 0); pass(blur, B); blur.uniforms.t.value = B.texture; blur.uniforms.dir.value.set(0, (s * 4) / ph); pass(blur, A); }
      pass(fin, null);
    },
    dispose() { main.dispose(); A.dispose(); B.dispose(); },
  };
}
