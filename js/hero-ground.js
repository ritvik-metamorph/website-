// Hero 11, the ground (26 Dec; first the sketch refs/hero-sky/sketch-particles.html): seven thick orbits of dense, sharp grain,
// seen from the ground, each in its own weave, and every grain answers your hand. Move, and it parts, and the orbit under you is
// pushed round. Press and hold, and the seven gather round your hand as layers round a life; let go and they open out again.
// Scroll, and you rise through them into the light the grain is rising to. js/heroes.js puts it on the home.
// Each grain has a home on its orbit; what your hand does to it is worked out on the graphics card, a step a frame.
import * as THREE from '../assets/vendor/three.module.min.js';
import { ATLAS } from './atlas-data.js';

export async function mount(dom) {
const { stage, hold, svg, foot, tip, card, nums, veil, reduced, solo } = dom, off = new AbortController(), on_ = { signal: off.signal };
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
let sd = 11;
const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd() * 0.999999)) * Math.cos(TAU * rnd());

// ---------------------------------------------------------------- the founder's atlas: orbits, disciplines, sectors, streams
const ORB = ATLAS.rings, SECT = ATLAS.sectors;
const SI = Object.fromEntries(SECT.map((s, i) => [s.id, i]));
const DISC = [];
ORB.forEach((o, k) => ATLAS.disciplines.filter((d) => d.ring === k).forEach((d) => DISC.push({ ...d, k })));
const HAS = ORB.map((o, k) => DISC.map((d, i) => (d.k === k ? i : -1)).filter((i) => i >= 0));
const STREAM = DISC.flatMap((d, i) => d.links.map((l) => ({ d: i, s: SI[l.s], f: l.f })));
const REACH = SECT.map((s, j) => STREAM.filter((t) => t.s === j).length), RMAX = Math.max(...REACH);

// ---------------------------------------------------------------- the place: you stand inside the orbits, low, and look
// along their middle line, in half heights of the screen at a depth of F: an orbit is always a true circle
const F = 2.4;
const W0 = [1.3, 0.6, 0.487, 0.392, 0.31, 0.238, 0.172];
const Z = W0.map((w) => F / w), ZD = 16.5, LO = [0.232, -1.205]; // (the light: how far, how far off the middle line)
const RC = [3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3], RHO = [0.32, 0.25, 0.245, 0.25, 0.27, 0.31, 0.38]; // (each orbit's radius, and how thick it is)
const RD = 1.26;
const START = { vx: 0.86, vy: 0.3, ox: -0.5, oy: 2.6, cz: 0 };
// (the near orbits are only ever seen in part, so their grain is spent there: where each begins, how far round it goes)
const A0 = [205, 88, 74, 0, 0, 0, 0].map((d) => d * D2R), ARC = [135, 255, 288, 360, 360, 360, 360].map((d) => d * D2R);
// gathered round your hand: seven layers, one inside another
const RN = [0.66, 0.555, 0.455, 0.365, 0.285, 0.21, 0.14], RT = [0.066, 0.058, 0.05, 0.044, 0.038, 0.032, 0.028];

const cv = document.createElement('canvas'); dom.gl.append(cv);
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setClearColor(0x050709, 1); renderer.autoClear = false;
const camera = new THREE.Camera(), v2 = () => new THREE.Vector2(), v3 = () => new THREE.Vector3();

// ---------------------------------------------------------------- the grain: where each one lives
const TW = 1024, TH = 1024, N = TW * TH, FLY = Math.round(N * 0.1);
const SHARE = [0.18, 0.23, 0.18, 0.14, 0.11, 0.09, 0.07];
// each orbit's own weave, its strands running the way it goes (across it they read as ribs): a round it (0 to 1), b round
// its thickness (radians); 1 on a strand, 0 between two
const tri = (x) => Math.abs(((x % 1) + 1) % 1 - 0.5) * 2;
const cut = (k, a, b) => {
  const n = (m) => a * Math.max(1, Math.round((m * ARC[k]) / TAU)), y = b / TAU;                          // (n: how many times round the whole of it)
  if (k === 0) return tri(y * 13 + 0.35 * Math.sin(n(5) * TAU) + 0.2 * Math.sin(n(11) * TAU + b));       // strata
  if (k === 1) return tri(y * 11 + 0.55 * Math.sin(n(16) * TAU) + 0.18 * Math.sin(n(7) * TAU));          // waves
  if (k === 2) return Math.max(tri(y * 7 + n(26)), tri(y * 7 - n(26))) ** 1.7;                           // two strands crossing, as a pine cone's
  if (k === 3) { const r = Math.floor(y * 13 + 13), x = n(34) + r * 0.37; return (x % 1 + 1) % 1 > 0.84 ? 0 : tri(y * 13); } // a tally: lines, each broken off and begun again
  if (k === 4) return tri(y * 10 + 0.5 * smooth(0.3, 0.7, tri(n(20))));                                   // a weave: every strand passes over to the next
  if (k === 5) return tri(y * 18);                                                                       // flutes
  return tri(y * 7 + n(22));                                                                             // a twist, a rope's
};
const DA = new Float32Array(N * 4), DB = new Float32Array(N * 4);
{
  let i = 0;
  const put = (a, b) => { DA.set(a, i * 4); DB.set(b, i * 4); i++; };
  // (worked out a few thousandths of a second at a time, so the page never stops under your scroll)
  let t0 = performance.now(); const rest = async () => { if ((i & 1023) || performance.now() - t0 < 9) return true; await new Promise((r) => setTimeout(r, 0)); t0 = performance.now(); return !dom.gone(); };
  const quit = () => { renderer.dispose(); renderer.forceContextLoss(); cv.remove(); return null; };
  for (let k = 0; k < 7; k++) {
    const s = SHARE[k];
    const n = k === 6 ? N - FLY - i : Math.round((N - FLY) * s);
    for (let j = 0; j < n; j++) {
      let a, b, c, q = 0; do { a = rnd(); b = rnd() * TAU; c = cut(k, a, b); q++; } while (rnd() > 0.4 + 0.6 * c * c && q < 12);
      const loose = rnd() < 0.05 ? Math.abs(gauss()) * 0.4 : 0;
      put([k, a, b, rnd()], [0.95 + 0.075 * c + gauss() * 0.012 + loose, 0.62 + rnd() * 0.95, rnd(), c * (loose > 0.12 ? 0.5 : 1)]); if (!(i & 1023) && !(await rest())) return quit();
    }
  }
  // (and the grain on its way: what each discipline holds, rising to its sectors)
  while (i < N) { const t = STREAM[Math.floor(rnd() * STREAM.length)]; put([t.d, t.s, gauss(), 1 + rnd() * 0.999], [gauss(), 0.6 + rnd() * 0.8, rnd(), DISC[t.d].k]); }
}
const data = (d) => { const t = new THREE.DataTexture(d, TW, TH, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
const U = {
  tA: { value: data(DA) }, tB: { value: data(DB) }, tP: { value: null }, tV: { value: null }, uDt: { value: 0.016 },
  uTime: { value: 0 }, uHH: { value: 400 }, uDpr: { value: 2 }, uAsp: { value: 1.8 }, uRes: { value: v2() }, uIn: { value: 0 }, uBorn: { value: 0 },
  uV: { value: v2() }, uO: { value: v2() }, uCz: { value: 0 }, uKey: { value: v2() }, uL: { value: new THREE.Vector3(1, 0.5, 0.2) },
  uLit: { value: new Array(7).fill(1) }, uT: { value: new Array(7).fill(0) }, uAl: { value: new Array(7).fill(0) }, uHold: { value: 0 }, uWords: { value: 1 },
  uN: { value: ORB.map(v3) }, uM: { value: ORB.map(() => new THREE.Matrix3()) }, uMs: { value: v2() }, uMv: { value: v2() }, uMp: { value: 0 }, uSh: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 9, 0)) },
  uDisc: { value: DISC.map(() => new THREE.Vector4()) }, uDL: { value: DISC.map(() => 0) }, uDA: { value: DISC.map(() => 0) }, uSL: { value: SECT.map(() => 0) }, uPhi: { value: SECT.map(() => 0) },
  uReach: { value: REACH.map((n) => n / RMAX) }, uPick: { value: -1 }, uCalm: { value: 0 },
};
const arr = (a) => `float[7](${a.map((v) => v.toFixed(5)).join(', ')})`;
const PLACE = /* glsl */ `
  precision highp float; precision highp sampler2D;
  #define TAU 6.28318531
  #define F ${F.toFixed(3)}
  uniform sampler2D tA, tB; uniform float uTime, uBorn, uHold, uCz, uT[7], uDA[${DISC.length}], uPhi[48]; uniform vec2 uV, uO; uniform vec3 uN[7]; uniform mat3 uM[7];
  const float Z[7] = ${arr(Z)}, RHO[7] = ${arr(RHO)}, A0[7] = ${arr(A0)}, ARC[7] = ${arr(ARC)}, RN[7] = ${arr(RN)}, RT[7] = ${arr(RT)};
  const float R = 3.3, ZD = 16.5; const vec2 LO = vec2(${LO[0].toFixed(4)}, ${LO[1].toFixed(4)});
  float ease(float t) { t = clamp(t, 0.0, 1.0); return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
  vec3 h3(float n) { return fract(sin(vec3(n, n + 1.7, n + 4.1) * vec3(43.13, 71.7, 117.3)) * 4375.85) - 0.5; }
  vec3 gm = vec3(0.0, 0.0, 1.0);
  // where a grain belongs at this moment: on its orbit, or in its layer round your hand, or on its way up
  vec3 home(vec4 a, vec4 b, out vec3 n, out float g, out float t) {
    vec3 p; t = 0.0; g = 0.0;
    if (a.w < 1.0) {
      int k = int(a.x + 0.5);
      float th = A0[k] + mod(a.y * ARC[k] + uT[k], ARC[k]), c = cos(a.z), s = sin(a.z);
      p = vec3(vec2(cos(th), sin(th)) * (R + RHO[k] * b.x * c), Z[k] + RHO[k] * b.x * s);
      n = vec3(vec2(cos(th), sin(th)) * c, s);
      g = ease(uHold * 1.55 - 0.55 * fract(a.w * 7.31 + float(k) * 0.143));
      if (g > 0.0) {
        float q = a.y * TAU + uT[k] * 2.0; float rr = b.x * (1.0 + 0.7 * h3(a.w * 33.0).x) * RT[k] / 0.4; vec3 m = vec3(vec2(cos(q), sin(q)) * (RN[k] / 0.4 + rr * c), rr * s);
        // (seen straight on wherever your hand is, though the lens is shifted)
        gm = uM[k] * m; float dd = uN[k].z + gm.z; vec3 p2 = vec3((uN[k].xy + gm.xy * F / dd - uV) * dd / F - uO, uCz + dd), n2 = uM[k] * vec3(vec2(cos(q), sin(q)) * c, s);
        p = mix(p, p2, g) + h3(a.w * 91.0) * 1.5 * sin(3.14159 * g) * (0.3 + a.w); n = normalize(mix(n, n2, g));
      }
    } else {
      int d = int(a.x + 0.5), j = int(a.y + 0.5), k = int(b.w + 0.5);
      t = fract(b.z + uTime * (0.03 + 0.03 * (a.w - 1.0))); float e = t * t * (3.0 - 2.0 * t);
      float an = uDA[d], da = mod(uPhi[j] - an + 3.14159265, TAU) - 3.14159265, th = an + (da + a.z * 0.075) * e, r = mix(R - RHO[k] * 0.8, ${(RD * 1.05).toFixed(3)}, pow(e, 0.8)), wd = 0.03 + 0.2 * sin(3.14159 * t) * (1.0 - 0.6 * t);
      p = vec3(vec2(cos(th), sin(th)) * (r + a.z * wd) + LO * e, mix(Z[k], ZD, pow(t, 1.15)) + b.x * wd); n = vec3(0.0, 0.0, -1.0);
    }
    float bn = ease(uBorn * 1.7 - 0.7 * fract(a.w * 13.7)); p += h3(a.w * 57.0 + a.y) * vec3(5.0, 5.0, 7.0) * (1.0 - bn);
    return p;
  }
  vec3 seen(vec3 p) { float d = p.z - uCz; return vec3(uV + (uO + p.xy) * F / max(d, 0.02), d); }
`;

// ---------------------------------------------------------------- the hand on the grain: how far each is from home, and how fast it goes
const rt = () => new THREE.WebGLRenderTarget(TW, TH, { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
let was_ = rt(), now_ = rt();
const simScene = new THREE.Scene();
const sim = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: U, depthTest: false, depthWrite: false, glslVersion: THREE.GLSL3,
  vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */ `${PLACE}
    layout(location = 0) out vec4 oP; layout(location = 1) out vec4 oV;
    uniform sampler2D tP, tV; uniform float uDt, uMp, uAl[7]; uniform vec2 uMs, uMv; uniform vec4 uSh[3];
    void main() {
      ivec2 id = ivec2(gl_FragCoord.xy); vec4 a = texelFetch(tA, id, 0), b = texelFetch(tB, id, 0);
      vec3 o = texelFetch(tP, id, 0).xyz, v = texelFetch(tV, id, 0).xyz, n; float g, t; vec3 p = home(a, b, n, g, t), s = seen(p + o);
      float r = fract(a.w * 17.3), w = F / max(s.z, 0.4), sp = min(length(uMv), 4.0);
      vec3 acc = -o * mix(14.0, 34.0, r) - v * mix(3.2, 5.5, r);
      vec2 q = s.xy - uMs; float l = length(q); vec2 dir = q / max(l, 1e-4);
      float f = smoothstep(0.1 + 0.09 * r, 0.0, l) * (0.25 + 0.75 * fract(a.w * 5.7)) * uMp * (1.0 - g) * step(0.0, s.z);
      acc.xy += (dir * (7.0 + 15.0 * sp) + uMv * 9.0 * (0.4 + r) + vec2(-dir.y, dir.x) * 12.0 * sp * (r - 0.5)) * f / w;
      acc.z += (r - 0.62) * f * (6.0 + 26.0 * sp) / w;
      // an orbit pushed round: its grain drags behind, and some flies out
      if (a.w < 1.0) { int k = int(a.x + 0.5); vec2 out_ = normalize(p.xy); acc.xy += (vec2(out_.y, -out_.x) * uAl[k] * (0.2 + 1.3 * r) + out_ * abs(uAl[k]) * 0.55 * r) * (1.0 - g); }
      // a wave, from a click or from letting go
      for (int i = 0; i < 3; i++) { vec2 e = s.xy - uSh[i].xy; float le = length(e), h = (le - uSh[i].z * 2.6) / 0.13, m = exp(-h * h) * uSh[i].w * exp(-uSh[i].z * 1.1); acc.xy += e / max(le, 1e-3) * m * 46.0 * (0.5 + r) / w; acc.z -= m * 24.0 * r / w; }
      v += acc * uDt; v *= min(1.0, 26.0 / max(length(v), 1e-3)); o += v * uDt;
      oP = vec4(o, 0.0); oV = vec4(v, 0.0);
    }`,
}));
sim.frustumCulled = false; simScene.add(sim);
function flow(dt) {
  U.uDt.value = dt; U.tP.value = was_.textures[0]; U.tV.value = was_.textures[1];
  renderer.setRenderTarget(now_); renderer.render(simScene, camera); renderer.setRenderTarget(null);
  [was_, now_] = [now_, was_]; U.tP.value = was_.textures[0];
}

// ---------------------------------------------------------------- what is drawn: the light, the dark inside each orbit, the grain
const scene = new THREE.Scene(), PAPER = 'vec3(0.949, 0.953, 0.937)';
const light = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: U, depthTest: false, depthWrite: false,
  vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */ `precision highp float; uniform float uHH, uIn, uReach[48], uSL[48]; uniform vec2 uRes; uniform vec3 uL;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec2 p = (gl_FragCoord.xy - uRes * 0.5) / uHH, v = (p - uL.xy) / uL.z; float r = length(v), aa = 0.75 / (uL.z * uHH), up = smoothstep(0.35, 0.75, uIn);
      vec3 col = vec3(0.0196, 0.0275, 0.0353) + vec3(0.03, 0.036, 0.05) * exp(-max(0.0, r - 1.0) * 0.9) * up;
      float a = mod(3.14159265 - atan(v.y, v.x) + 6.28318531, 6.28318531) / 6.28318531 * 48.0; int i = int(mod(floor(a + 0.5), 48.0));
      float f = abs(fract(a + 0.5) - 0.5) * r * 6.28318531 / 48.0, on = uSL[i], low = 0.895 - 0.13 * uReach[i] - 0.04 * on, th = 0.0068 + 0.011 * on;
      float bar = (1.0 - smoothstep(th - aa, th + aa, f)) * smoothstep(low - aa, low + aa, r) * (1.0 - smoothstep(0.93 - aa, 0.93 + aa, r));
      col = mix(col, mix(${PAPER}, vec3(0.04, 0.063, 0.11), bar * (0.62 + 0.38 * on)), (1.0 - smoothstep(1.0 - aa, 1.0 + aa, r)) * up);
      gl_FragColor = vec4(col + (hash(gl_FragCoord.xy) - 0.5) * 0.01, 1.0);
    }`,
}));
light.frustumCulled = false; light.renderOrder = 0; scene.add(light);
// (what is behind an orbit is hidden by it; part its grain with your hand and this dark is what shows)
const VIEW = /* glsl */ `uniform float uAsp; vec4 clip(vec3 p) { float d = p.z - uCz; return vec4((uV.x * d + (uO.x + p.x) * F) / uAsp, uV.y * d + (uO.y + p.y) * F, d * 1.0050125 - 0.1002506, d); }`;
{
  const geo = new THREE.InstancedBufferGeometry(), src = new THREE.PlaneGeometry(1, 1, 220, 18); geo.index = src.index; geo.setAttribute('position', src.attributes.position); geo.instanceCount = 7; geo.boundingSphere = new THREE.Sphere();
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide, glslVersion: THREE.GLSL3,
    vertexShader: /* glsl */ `${PLACE}${VIEW} void main() { int k = gl_InstanceID; float th = A0[k] + (position.x + 0.5) * ARC[k], b = position.y * TAU, r = RHO[k] * 0.9 * (1.0 - smoothstep(0.02, 0.3, uHold)) * smoothstep(0.75, 1.0, uBorn);
      gl_Position = r < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : clip(vec3(vec2(cos(th), sin(th)) * (R + r * cos(b)), Z[k] + r * sin(b))); }`,
    fragmentShader: 'precision highp float; out vec4 c; void main() { c = vec4(0.0165, 0.0235, 0.031, 1.0); }',
  }));
  m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
}
{
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(N), 1)); geo.boundingSphere = new THREE.Sphere(); // (only to say how many)
  const m = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, glslVersion: THREE.GLSL3,
    vertexShader: /* glsl */ `${PLACE}${VIEW}
      uniform sampler2D tP; uniform float uDpr, uIn, uLit[7], uDL[${DISC.length}], uPick, uCalm, uWords; uniform vec2 uKey; uniform vec3 uL;
      out float vA; out float vT;
      void main() {
        ivec2 id = ivec2(gl_VertexID % ${TW}, gl_VertexID / ${TW}); vec4 a = texelFetch(tA, id, 0), b = texelFetch(tB, id, 0); vec3 o = texelFetch(tP, id, 0).xyz, n; float g, t;
        vec3 h = home(a, b, n, g, t), p = h + o, s = seen(p); float w = F / max(s.z, 0.05), away = smoothstep(0.03, 0.3, length(o));
        gl_Position = clip(p); gl_Position.z -= 0.0012 * gl_Position.w;
        vec3 eye = normalize(mix(normalize(vec3(-uO, uCz) - p), vec3(0.0, 0.0, -1.0), g)); float tone;
        if (a.w < 1.0) {
          int k = int(a.x + 0.5); float fk = float(k), crest = b.w;
          // the light at the end of them, from behind: a bright edge on the side toward it; and a lamp of your own, that leans with you
          vec3 l = normalize(mix(normalize(vec3(LO, ZD) - p), -normalize(gm), g)), K = normalize(vec3(-0.45 + uKey.x * 0.9, 0.62 + uKey.y * 0.7, -0.6));
          float d1 = max(dot(n, l), 0.0), d2 = pow(max(dot(n, K), 0.0), 1.7), face = smoothstep(-0.12, 0.2, dot(n, eye));
          float th = A0[k] + mod(a.y * ARC[k] + uT[k], ARC[k]), run = pow(max(1e-3, 0.5 + 0.5 * cos(th - uTime * (k % 2 == 0 ? 0.5 : -0.4) - fk * 1.7)), 40.0);
          tone = (1.9 * pow(d1, 0.8) * (0.55 + 0.6 * crest) + 1.35 * d2 * (0.22 + 0.95 * crest * crest)) * (0.72 + 0.07 * fk) * (1.0 + 1.1 * run * crest) + 0.03 * crest;
          // (round your hand they are small and close: lit from the middle, dark on their far sides, and far less to a grain)
          tone = mix(tone, (0.05 + 0.85 * pow(d1, 1.6) + 0.22 * d2) * (0.25 + 0.75 * crest) * (0.8 + 0.05 * fk), g);
          tone = mix(tone, 0.24 + 0.6 * crest * (0.4 + d1), max(away * 0.75 * (1.0 - g), sin(3.14159 * g) * 0.8));
          tone *= mix(face, 1.0, max(away * 0.7 * (1.0 - g), sin(3.14159 * g) * 0.7)) * mix(uLit[k], 1.0, g);
          tone *= 1.0 - 0.72 * uWords * smoothstep(-0.2, -0.42, s.y) * (1.0 - g);
        } else {
          int d = int(a.x + 0.5); float on = uPick >= 0.0 ? step(abs(a.y - uPick), 0.5) : smoothstep(0.7, 0.95, uDL[d]);
          tone = smoothstep(0.0, 0.12, t) * smoothstep(1.0, 0.94, t) * mix(mix(0.34, 0.1, uCalm), 0.95, on * uCalm) * (0.35 + 0.65 * b.z) * (1.0 - uHold) * smoothstep(0.7, 1.0, uIn);
          tone *= 1.0 - 0.8 * uWords * smoothstep(-0.2, -0.42, s.y); g = 0.0;
        }
        tone *= smoothstep(0.12, 0.7, s.z) * smoothstep(0.0, 0.25, uIn);
        vT = tone; vA = clamp(tone * 1.25, 0.0, 1.0);
        gl_PointSize = max(1.0, b.y * uDpr * (0.8 + 0.75 * pow(clamp(w, 0.1, 5.0), 0.85)) * mix(1.0, 0.82, g)); if (vA < 0.012 || s.z < 0.1) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `precision highp float; in float vA, vT; out vec4 c; void main() { c = vec4(mix(vec3(0.5, 0.55, 0.64), ${PAPER}, smoothstep(0.12, 0.7, vT)), vA); }`,
  }));
  m.frustumCulled = false; m.renderOrder = 2; scene.add(m);
}

// ---------------------------------------------------------------- the disciplines: a pearl riding its ridge, as large as what it moves
{
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(DISC.map((d, i) => i)), 1));
  geo.instanceCount = DISC.length;
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: /* glsl */ `attribute float aI; uniform vec4 uDisc[${DISC.length}]; uniform float uDL[${DISC.length}], uHH, uAsp; uniform vec3 uL; varying vec2 vP; varying float vO, vA, vPx; varying vec2 vL;
      void main() { int i = int(aI + 0.5); vec4 d = uDisc[i]; vP = position.xy * 2.4; vO = uDL[i]; vA = d.z; vPx = d.w; vL = normalize(uL.xy - d.xy); gl_Position = vec4((d.xy + vP * d.w / uHH) / vec2(uAsp, 1.0), 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `varying vec2 vP, vL; varying float vO, vA, vPx;
      void main() {
        float r = length(vP), aa = 0.8 / vPx, in_ = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
        vec3 n = vec3(vP, sqrt(max(0.0, 1.0 - r * r)));
        float l = 0.16 + 0.95 * pow(max(dot(n, normalize(vec3(vL, 0.55))), 0.0), 1.2); l = mix(l, 1.0, vO * 0.85);
        vec3 c = mix(vec3(0.05, 0.06, 0.08), vec3(0.965, 0.97, 0.955), clamp(l, 0.0, 1.0));
        float sh = 0.75 * (1.0 - smoothstep(0.5, 1.7, length(vP + vL * 0.55)));
        float ring = smoothstep(1.55 - aa, 1.55 + aa, r) * (1.0 - smoothstep(1.55 + 1.6 / vPx - aa, 1.55 + 1.6 / vPx + aa, r)) * smoothstep(0.7, 1.0, vO);
        float al = max(in_, max(sh * (1.0 - in_), ring));
        gl_FragColor = vec4(mix(mix(vec3(0.0), vec3(0.95), ring), c, in_), al * vA);
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
}

// ---------------------------------------------------------------- the words standing on the ridges
const NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}, p = svg) => { const e = document.createElementNS(NS, n); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); p.append(e); return e; };
const defs = el('defs');
const paths = ORB.map((o, k) => el('path', { id: `o${k}`, fill: 'none' }, defs));
const word = (k, cls, text, anchor) => { const t = el('text', { class: cls, 'text-anchor': anchor }), p = el('textPath', { href: `#o${k}` }, t); p.textContent = text; return { t, p }; };
const oName = ORB.map((o, k) => word(k, 'o-name', o.name, 'start'));
const dName = DISC.map((d) => word(d.k, 'd-name', d.name, 'middle'));
const sName = SECT.map((s) => { const t = el('text', { class: 's-name' }); t.textContent = s.name; return t; });

// ---------------------------------------------------------------- standing, looking, pointing
let W = 0, H = 0, hh = 0, asp = 1, Pp = 0, Ps = 0, last = 0, inT = reduced ? 1 : 0, mx = 0, my = 0, sx = 0, sy = 0, inside = false, fresh = false, idle = 0, frozen = false;
const S = { ...START }, C = ORB.map(() => ({ x: 0, y: 0, r: 0, w: 0, a0: 0, a1: 0 }));
const lit = new Array(7).fill(1), dl = DISC.map(() => 0), sl = SECT.map(() => 0);
let on = { k: -1, d: -1, s: -1 }, L = { x: 0, y: 0, r: 1 };
let low = 0;
function size() {
  W = hold.clientWidth; H = hold.clientHeight; hh = H / 2; asp = W / H;
  const dpr = Math.min([2, 1.5, 1.2][low], devicePixelRatio || 1);
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
  U.uHH.value = hh * dpr; U.uDpr.value = dpr; U.uAsp.value = asp; U.uRes.value.set(W * dpr, H * dpr); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
}
const X = (x) => W / 2 + x * hh, Y = (y) => H / 2 - y * hh;
// where you are at a point of the scroll: one climb that never stops and only gathers speed
const far = (p) => 10.6 * p + 4.75 * p ** 3;
function where(p) {
  S.cz = Math.min(ZD - 0.4, far(p));
  const e = smooth(-0.06, 0.6, p) - smooth(-0.06, 0.6, 0) * (1 - clamp(p / 0.6, 0, 1));
  S.vx = lerp(START.vx, 0, e); S.vy = lerp(START.vy, 0, e); S.ox = lerp(START.ox, -LO[0], e); S.oy = lerp(START.oy, -LO[1], e);
  if (asp < 1.2) S.vx *= asp / 1.83;
}
function look() {
  const px = sx * 0.13, py = sy * 0.08, ox = S.ox - px, oy = S.oy + py, vx = S.vx + (px * F) / (ZD - S.cz), vy = S.vy;
  U.uV.value.set(vx, vy); U.uO.value.set(ox, oy); U.uCz.value = S.cz; U.uKey.value.set(sx, sy);
  for (let k = 0; k < 7; k++) {
    const c = C[k], dz = Z[k] - S.cz, w = dz > 0.25 ? F / dz : 0;
    Object.assign(c, { vx, vy, ox, oy, w, x: vx + ox * w, y: vy + oy * w, r: RC[k] * w });
    const wa = w ? Math.min(w, k ? 1 : 1.3) : 1, ax = vx + ox * wa, ay = vy + oy * wa, ar = RC[k] * wa;
    let a0 = -1, a1 = -1;
    for (let a = 96; a <= 330; a += 1.5) {
      const x = ax + Math.cos(a * D2R) * ar, y = ay + Math.sin(a * D2R) * ar;
      if (a0 < 0) { if (x > -asp + 0.14 && y < 0.8) a0 = a1 = a; } else if (x > asp - 0.14) break; else a1 = a;
    }
    // (the frame's edge, found to a fraction, so nothing on it steps)
    const fine = (a, ok) => { let lo = a - 1.5, hi = a; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (ok(ax + Math.cos(m * D2R) * ar, ay + Math.sin(m * D2R) * ar)) hi = m; else lo = m; } return hi; };
    if (a0 > 96) a0 = fine(a0, (x, y) => x > -asp + 0.14 && y < 0.8);
    if (a1 < 330) a1 = fine(a1 + 1.5, (x) => x > asp - 0.14);
    c.a0 = a0; c.a1 = Math.min(a1, lerp([300, 262, 282, 300, 312, 316, 318][k], 330, k ? smooth(0.6, 1, wa) : 0)); c.ok = !!w;
  }
  const w = F / (ZD - S.cz); L = { ux: vx + (ox + LO[0]) * w, uy: vy + (oy + LO[1]) * w, ur: RD * w }; L.x = X(L.ux); L.y = Y(L.uy); L.r = L.ur * hh; U.uL.value.set(L.ux, L.uy, L.ur);
}
let some_ = false; // (is anything being pointed at, or shown)
function lay() {
  for (let k = 0; k < 7; k++) {
    const c = C[k], n = HAS[k].length, big = clamp(12.4 + 9.5 * c.w, 13, 40), rp = (RC[k] - RHO[k] * 1.12) * c.w * hh - Math.max(5, big * 0.34), show = c.ok && c.w < 2.6;
    const a0 = c.a0 * D2R, a1 = c.a1 * D2R, ds = clamp(big * 0.8, 12, 26), nameW = ORB[k].name.length * big * 0.52 + big * 0.8, re = c.ok ? rp : RC[k] * hh, arc = (a1 - a0) * re;
    // (each name beside its own pearl, on the side its rays do not take; the pearls stand as far apart as the names need, then evenly)
    const pr = HAS[k].map((i) => clamp((2.6 + 0.24 * DISC[i].links.length) * (0.72 + 1.15 * Math.min(c.w || 2, 2.4)), 3, 26)), wd = HAS[k].map((i, j) => DISC[i].name.length * ds * 0.53 + pr[j] + 6);
    const gap = HAS[k].map((i, j) => (DISC[i].left ? wd[j] : pr[j]) + (j && !DISC[HAS[k][j - 1]].left ? wd[j - 1] : pr[j]) * (j ? 1 : 0) + 8), end = DISC[HAS[k][n - 1]].left ? 12 : wd[n - 1];
    const need = gap.reduce((x, y) => x + y, 0) + end, free = arc - nameW, extra = Math.max(0, free - need) / (n + 0.4), tight = Math.min(1, free / need), room = smooth(0.9, 1, free / need);
    let at = nameW;
    if (show) paths[k].setAttribute('d', `M${X(c.x) + Math.cos(a0) * rp} ${Y(c.y) - Math.sin(a0) * rp}A${rp} ${rp} 0 0 0 ${X(c.x) + Math.cos(a1 + 0.35) * rp} ${Y(c.y) - Math.sin(a1 + 0.35) * rp}`);
    const vis = show ? smooth(0.8, 1, inT) * (1 - smooth(1.7, 2.5, c.w)) * (1 - smooth(0, 0.25, held)) : 0, bead = Math.max(some_ ? 1 : 0, smooth(0.03, 0.1, Ps)), dim = lit[k];
    oName[k].t.style.opacity = vis * clamp(0.3 + dim * 0.6, 0, 1); oName[k].t.style.fontSize = `${big}px`; oName[k].p.setAttribute('startOffset', 0);
    HAS[k].forEach((i, j) => {
      at += gap[j] * tight + extra; const s = at, a = a0 + s / re, wp = c.w ? Math.min(c.w, 2.4) : 2.4, px = pr[j] * (1 + 0.18 * dl[i]);
      let x = c.vx + c.ox * wp + Math.cos(a) * (RC[k] - RHO[k]) * wp, y = c.vy + c.oy * wp + Math.sin(a) * (RC[k] - RHO[k]) * wp; U.uDA.value[i] = a; const vx = x - L.ux, vy = y - L.uy, vd = Math.hypot(vx, vy);
      if (vd > 2.9) { x = L.ux + (vx / vd) * 2.9; y = L.uy + (vy / vd) * 2.9; } // (an orbit gone by: its rays still come, from behind you)
      U.uDisc.value[i].set(x, y, vis * bead * clamp(0.25 + dim * 0.75, 0, 1), px * U.uDpr.value);
      const left = DISC[i].left; dName[i].t.setAttribute('text-anchor', left ? 'end' : 'start'); dName[i].p.setAttribute('startOffset', s + (left ? -1 : 1) * (px + 6));  dName[i].t.style.fontSize = `${ds}px`;
      dName[i].t.style.opacity = vis * clamp(Math.max((dim - 1.02) * 3, dl[i] * (some_ ? 1 : 0), k ? smooth(0.6, 0.74, c.w) * 0.9 * room : 0), 0, 1); dName[i].t.style.fontWeight = dl[i] > 0.6 ? 600 : 400;
      DISC[i].sx = X(x); DISC[i].sy = Y(y);
    });
  }
  // the sectors, named round the light as you come to it
  const v = smooth(0.46, 0.62, L.ur) * (1 - smooth(1.7, 2.3, L.ur)), fs = clamp(10.6 * (L.ur / 0.72), 7, 30);
  SECT.forEach((s, j) => {
    const t = sName[j]; t.style.opacity = v * (on.s < 0 && on.d < 0 ? 0.92 : 0.28 + 0.72 * sl[j]); if (!v) return;
    const a = PHI[j], right = Math.cos(a) >= -1e-6, rr = L.r * (0.93 - 0.06 - 0.13 * (REACH[j] / RMAX)) - 4;
    t.style.fontSize = `${fs}px`; t.setAttribute('text-anchor', right ? 'end' : 'start');
    t.setAttribute('transform', `translate(${L.x + Math.cos(a) * rr} ${L.y - Math.sin(a) * rr}) rotate(${(-a / D2R) + (right ? 0 : 180)}) translate(0 ${fs * 0.35})`);
  });
}
// each sector's place round the light: in the order its disciplines stand below it, so the rays rise without crossing more than they must
const PHI = SECT.map(() => 0), SLOT = SECT.map(() => 0);
function order() {
  where(0); look(); DISC.forEach((d) => { d.left = true; }); lay(); DISC.forEach((d, i) => { d.left = U.uDisc.value[i].x < L.ux; }); lay();
  const mean = SECT.map((s, j) => { const a = STREAM.filter((t) => t.s === j).map((t) => { const d = U.uDisc.value[t.d]; return (Math.atan2(d.y - L.uy, d.x - L.ux) + TAU) % TAU; }); return a.length ? a.reduce((x, y) => x + y) / a.length : 9; });
  SECT.map((s, j) => j).sort((a, b) => mean[a] - mean[b]).forEach((j, n) => { const slot = (((-n + 36) % 48) + 48) % 48; SLOT[slot] = j; PHI[j] = Math.PI - (slot / 48) * TAU; });
  U.uPhi.value = PHI; U.uReach.value = SLOT.map((j) => REACH[j] / RMAX);
}
// what the pointer is on: every point belongs to the ridge it lies before, and on it to the nearest discipline
function point() {
  const x = ((mx + 1) * W) / 2, y = ((my + 1) * H) / 2, d = Math.hypot(x - L.x, y - L.y), none = { k: -1, d: -1, s: -1 };
  if (L.ur > 0.33) return d < L.r * 0.3 || d > L.r * 1.6 || L.ur > 1.9 ? none : { ...none, s: SLOT[Math.round((((Math.PI - Math.atan2(L.y - y, x - L.x)) / TAU) * 48) + 96) % 48] };
  let best = -1, bd = 1e9;
  for (let k = 0; k < 7; k++) {
    const c = C[k]; if (!c.ok || c.w > 2.2) continue;
    const v = Math.abs(Math.hypot(x - X(c.x), y - Y(c.y)) - c.r * hh) / (0.4 + c.w);
    if (v < bd) { bd = v; best = k; }
  }
  if (y > H * 0.7 && Ps < 0.05) best = 0;
  return { k: best, d: best >= 0 ? near(best, x, y, 130) : -1, s: -1 };
}
function near(k, x, y, max) { let b = -1, bd = max; HAS[k].forEach((i) => { const d = Math.hypot(x - DISC[i].sx, y - DISC[i].sy); if (d < bd) { bd = d; b = i; } }); return b; }

// ---------------------------------------------------------------- the hand
// Move and the grain parts round it, and the orbit under it is pushed round. Press and hold: the seven gather round your hand,
// one inside another, and go with it; let go and they open out again. A quick press sends a wave through them.
const REST = [0.012, -0.018, 0.022, -0.026, 0.03, -0.036, 0.045]; // (how each goes round when nobody touches it, radians a second)
const om = [...REST], turn = REST.map(() => 0), mv = { x: 0, y: 0 }, ms = { x: 0, y: 0 }, last_ = { x: 0, y: 0 };
let press = null, held = 0, grab = false, ghost = -3.2, touched = false, here = 0, shN = 0;
const wave = (x, y, s) => { U.uSh.value[shN++ % 3].set(x, y, 0, s); };
const ax = v3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), m4 = new THREE.Matrix4(), Y1 = new THREE.Vector3(0, 0, 1);
const cen = ORB.map(() => ({ x: 0, y: 0 }));
function hands(dt) {
  if (press) press.t += dt;
  // (left alone, a hand that is not there passes over the orbits, so it is seen that they answer)
  let gx = null;
  if (!touched && !reduced && inT >= 1 && Ps < 0.02 && !inside) { ghost += dt; if (ghost > 5.5) ghost = -1.5; if (ghost > 0 && ghost < 2.6) { const t = ghost / 2.6, e = t * t * (3 - 2 * t); gx = { x: lerp(-asp * 0.95, asp * 0.55, e), y: 0.62 - 0.95 * Math.sin(e * 2.5) }; } }
  const on_ = inside || press ? 1 : gx ? Math.sin((ghost / 2.6) * Math.PI) : 0, tx = gx ? gx.x : mx * asp, ty = gx ? gx.y : -my;
  if (here < 0.02) { ms.x = last_.x = tx; ms.y = last_.y = ty; }
  ms.x = damp(ms.x, tx, 22, dt); ms.y = damp(ms.y, ty, 22, dt);
  mv.x = lerp(mv.x, (ms.x - last_.x) / dt, 0.4); mv.y = lerp(mv.y, (ms.y - last_.y) / dt, 0.4); last_.x = ms.x; last_.y = ms.y;
  here = damp(here, on_, 8, dt); U.uMs.value.set(ms.x, ms.y); U.uMv.value.set(clamp(mv.x, -4, 4), clamp(mv.y, -4, 4)); U.uMp.value = here;
  const want = press && press.t > 0.18 && Ps < 0.6 ? 1 : 0; if (want) touched = true; if (want && !grab) grab = true;
  if (!want && grab && held < 0.985 && !press) grab = false;
  held = want ? Math.min(1, held + dt / 1.5) : Math.max(0, held - dt / 1.15); if (!held) grab = false;
  U.uHold.value = held;
  for (let k = 0; k < 7; k++) {
    // (a hand moving along an orbit pushes it round)
    const c = C[k]; let to = reduced ? 0 : REST[k];
    if (c.ok && here > 0.2 && held < 0.05) {
      const dx = ms.x - c.x, dy = ms.y - c.y, r = Math.hypot(dx, dy) || 1, off = Math.abs(r - c.r), near_ = smooth(RHO[k] * c.w + 0.1, RHO[k] * c.w * 0.6, off);
      to += near_ * here * clamp((-dy * mv.x + dx * mv.y) / (r * r), -2.2, 2.2) * 0.9;
    }
    const o = om[k]; om[k] = damp(om[k], to, Math.abs(to) > Math.abs(o) ? 7 : 1.1, dt); turn[k] += om[k] * dt; U.uT.value[k] = turn[k];
    U.uAl.value[k] = clamp(((om[k] - o) / dt) * 3.3, -26, 26);
    // (round your hand: each layer leans its own way and turns; the outer ones follow you later)
    const T = U.uTime.value; { const h = k * 2.4 + 0.5 + T * 0.35 * (k % 2 ? 1 : -1); ax.set(Math.sin(h), Math.cos(h), 0); } qa.setFromAxisAngle(ax, 0.8 + 0.3 * Math.sin(T * 0.8 + k * 1.9)); qb.setFromAxisAngle(Y1, T * 0.12 * (k % 2 ? -1 : 1)); U.uM.value[k].setFromMatrix4(m4.makeRotationFromQuaternion(qa.multiply(qb)));
    const p = cen[k], hx = clamp(ms.x, -asp + 0.5, asp - 0.5), hy = clamp(ms.y, -0.42, 0.3); if (held < 0.02) { p.x = hx; p.y = hy; } else { p.x = damp(p.x, hx, 3 + k * 1.5, dt); p.y = damp(p.y, hy, 3 + k * 1.5, dt); }
    U.uN.value[k].set(p.x, p.y, F / 0.4);
  }
  U.uSh.value.forEach((s) => { s.z += dt; });
}
hold.addEventListener('pointerdown', (e) => { if (e.button || inT < 0.8 || e.target.closest('a, button')) return; press = { t: 0 }; move(e); try { hold.setPointerCapture(e.pointerId); } catch { /* (a made-up pointer, in a test) */ } }, on_);
const free_ = () => { if (!press) return; touched = true; wave(ms.x, ms.y, press.t <= 0.18 ? 1 : 0.5 + 0.7 * held); press = null; };
hold.addEventListener('pointerup', free_, on_); hold.addEventListener('pointercancel', free_, on_);

// ---------------------------------------------------------------- the reader
// (two lines at most: past twelve, how many more)
const list = (a) => (a.length > 12 ? `${a.slice(0, 11).join(', ')} and ${a.length - 11} more` : a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
let said = '';
function say() {
  const key = `${on.k}|${on.d}|${on.s}|${inside && fresh}`;
  if (key !== said) {
    said = key; let h = '', t = '';
    if (inside && fresh) {
      if (on.d >= 0) { const d = DISC[on.d], to = d.links.map((l) => SECT[SI[l.s]].name); h = d.name; t = to.length ? `moves ${to.length === 1 ? 'one sector' : `${to.length} sectors`}: ${list(to)}.` : 'has no streams drawn yet.'; }
      else if (on.s >= 0) { h = SECT[on.s].name; const by = STREAM.filter((s) => s.s === on.s).map((s) => DISC[s.d].name); t = by.length ? `is moved by ${list(by)}.` : 'has no discipline drawn to it yet.'; }
      else if (on.k >= 0) { h = `${ORB[on.k].name}.`; t = ORB[on.k].note; }
    }
    card.classList.toggle('on', !!h); if (h) { card.querySelector('b').textContent = h; card.querySelector('span').textContent = ` ${t}`; }
  }
  nums.classList.toggle('on', !card.classList.contains('on') && Ps < 0.06 && inT > 0.7);
}
function step(dt) {
  Ps = damp(Ps, Pp, 9, dt); if (Math.abs(Pp - Ps) < 1e-5) Ps = Pp;
  sx = damp(sx, inside ? mx : 0, 3, dt); sy = damp(sy, inside ? my : 0, 3, dt);
  inT = Math.min(1, inT + dt / 3); U.uIn.value = inT; U.uBorn.value = reduced ? 1 : smooth(0, 0.92, inT); if (!reduced) U.uTime.value += dt;
  where(Ps); look(); hands(dt);
  if (Math.abs(Pp - Ps) > 0.004) fresh = false; // (while you travel, a resting pointer points at nothing; it counts again once moved)
  on = inside && fresh && inT > 0.9 && held < 0.05 ? point() : { k: -1, d: -1, s: -1 };
  const some = some_ = on.k >= 0 || on.s >= 0;
  for (let k = 0; k < 7; k++) { lit[k] = damp(lit[k], !some ? 1 : k === on.k ? 1.35 : 0.66, 6, dt); U.uLit.value[k] = lit[k]; }
  const fly = some ? 0 : smooth(0.05, 0.12, Ps), by = C.map((c, k) => (c.ok && k ? fly * smooth(0.4, 0.62, c.w) * (1 - smooth(1.15, 1.7, c.w)) : 0));
  DISC.forEach((d, i) => { const t = on.d >= 0 ? (on.d === i ? 1 : 0) : on.s >= 0 ? (STREAM.some((s) => s.d === i && s.s === on.s) ? 1 : 0) : d.k === on.k ? 0.62 : by[d.k] * 0.55; dl[i] = damp(dl[i], t, 8, dt); U.uDL.value[i] = dl[i]; });
  SECT.forEach((s, j) => { const t = on.s === j ? 1 : on.d >= 0 && STREAM.some((r) => r.d === on.d && r.s === j) ? 1 : 0; sl[j] = damp(sl[j], t, 8, dt); });
  U.uSL.value = SLOT.map((j) => sl[j]); U.uPick.value = on.s; U.uCalm.value = damp(U.uCalm.value, on.d >= 0 || on.s >= 0 ? 1 : 0, 6, dt);
  lay(); say();
  // (the words stand on the ground: as you leave it, it falls away under you, and they with it)
  const go = clamp(Ps / 0.17, 0, 1); foot.style.transform = `translateY(${(go ** 1.6) * 62}vh)`; foot.style.visibility = go >= 1 ? 'hidden' : ''; U.uWords.value = (1 - go) * smooth(0.5, 0.8, inT);
  hold.classList.toggle('is-words', inT > 0.6);
  tip.classList.toggle('on', inside && !touched && inT >= 1 && Ps < 0.03 && on.d < 0); tip.style.transform = `translate(${((mx + 1) * W) / 2 + 20}px, ${((my + 1) * H) / 2 + 18}px)`;
  flow(Math.min(dt, 0.034)); renderer.clear(); renderer.render(scene, camera);
}
let raw = 0, alive = true, slow = 0;
const progress = () => { const r = stage.getBoundingClientRect(); raw = clamp(-r.top / Math.max(1, stage.offsetHeight - H), 0, 1); Pp = raw * (solo ? 1 : 0.9); return r; };
function frame(t) {
  if (!alive) return; requestAnimationFrame(frame);
  const real = (t - last) / 1000 || 0.016, dt = Math.min(0.05, real); last = t; if (frozen) return;
  const r = progress(); if (r.bottom <= 0 || r.top >= innerHeight) { slow = 0; return; }
  step(dt); veil.style.opacity = solo ? 0 : smooth(0.84, 0.99, raw); hold.dataset.paper = solo && Ps > 0.93;
  // (a machine that cannot keep up draws the same picture with fewer pixels)
  if (real < 0.2 && inT > 0.5 && !document.hidden) { slow = real > 0.026 ? slow + real : Math.max(0, slow - real * 2); if (slow > 1.6 && low < 2) { slow = -1; low++; size(); order(); } }
}
const move = (e) => { const r = hold.getBoundingClientRect(); mx = ((e.clientX - r.left) / W) * 2 - 1; my = ((e.clientY - r.top) / H) * 2 - 1; };
addEventListener('resize', () => { size(); order(); }, on_); size(); order();
hold.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; inside = fresh = true; move(e); }, on_);
hold.addEventListener('pointerleave', () => { inside = false; }, on_);
progress(); Ps = Pp; requestAnimationFrame(frame);
return {
  handle: {
    U, S, C, DISC, om, turn, N, get on() { return on; }, get held() { return held; }, renderer, go: step,
    // stand at p of the scroll with the pointer at x, y (0 to 1), pressed or not, n steps on
    at(p, x = null, y = 0, down = false, n = 90) { frozen = true; Pp = Ps = p; inT = 1; inside = fresh = x !== null; if (inside) { mx = x * 2 - 1; my = y * 2 - 1; } press = down ? press || { t: 1 } : null; for (let i = 0; i < n; i++) step(1 / 60); },
    open(t) { frozen = true; inT = t; inside = false; Pp = Ps = 0; step(0.0001); },
    free() { frozen = false; },
    cost(n = 40) { const g = renderer.getContext(), px = new Uint8Array(4), a = []; for (let i = 0; i < n; i++) { const t = performance.now(); step(0.016); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); a.push(performance.now() - t); } return a.sort((x, y) => x - y)[n >> 1]; },
  },
  stop() {
    alive = false; off.abort(); [scene, simScene].forEach((w) => w.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); })); [was_, now_].forEach((r) => r.dispose()); U.tA.value.dispose(); U.tB.value.dispose();
    renderer.dispose(); renderer.forceContextLoss(); cv.remove(); svg.replaceChildren(); hold.classList.remove('is-words'); tip.classList.remove('on'); card.classList.remove('on'); foot.style.transform = foot.style.visibility = '';
  },
};
}
