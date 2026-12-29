// Hero 12, close (26 Dec): the seven orbits gathered as layers round one life, lit from the middle, so those before the
// light are dark and those behind it bright. Move, and the grain parts and the whole of it leans to you. Press and hold, and
// every layer turns to face you and opens, each with its name; let go and they close round their middle again. Scroll, and
// they open past you and you go in.
import { THREE, TAU, ORB, kit, grain, sheet, draw, lean7, ringNames, weave, rnd, gauss, pick, seed, lerp, smooth, damp, clamp, tell, PAPER } from './hero-kit.js';

const R = [1, 0.835, 0.68, 0.54, 0.41, 0.29, 0.175], RHO = [0.085, 0.072, 0.063, 0.055, 0.047, 0.04, 0.034];
const OPEN = [1.56, 1.29, 1.04, 0.81, 0.6, 0.41, 0.235];
export async function mount(dom) {
  seed(23);
  const scene = new THREE.Scene(), v = () => new THREE.Vector3(), M = ORB.map(() => new THREE.Matrix3());
  const U = { uM: { value: M }, uR: { value: [...R] }, uRho: { value: [...RHO] }, uT: { value: ORB.map(() => 0) }, uLit: { value: ORB.map(() => 1) } };
  const lit = ORB.map(() => 1), p = v(); let G, back, names, on = -1;
  const K = kit(dom, {
    size(K) { const tall = K.asp < 1; K.c.x = tall ? 0 : Math.min(0.62, K.asp - 1.1); K.c.y = tall ? 0.22 : 0.06; K.s = tall ? K.asp * 0.92 : 0.98; K.cx = K.c.x; K.cy = K.c.y; },
    step(K) {
      const e = K.enter; K.c.x = lerp(K.cx, 0, Math.max(K.g * 0.55, e)); K.c.y = lerp(K.cy, 0, e);
      lean7(K, M, { tilt: 0.95, sway: 0.35 });
      for (let k = 0; k < 7; k++) { const grow = 1 + (e ** 1.6) * (7 + k * 5); U.uR.value[k] = lerp(R[k], OPEN[k], K.g) * grow; U.uRho.value[k] = RHO[k] * lerp(1, 0.86, K.g) * lerp(1, grow, 0.75); U.uT.value[k] = K.t * [0.05, -0.07, 0.085, -0.1, 0.12, -0.15, 0.2][k]; }
      // what the pointer is on: the orbit nearest it, as it is seen
      let best = -1, bd = 0.075;
      if (K.inside && K.fresh && K.inT > 0.9 && e < 0.02) for (let k = 0; k < 7; k++) for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU; p.set(Math.cos(a) * U.uR.value[k], Math.sin(a) * U.uR.value[k], 0).applyMatrix3(M[k]); const q = K.see(p.x, p.y, p.z), d = Math.hypot(q.x - K.ms.x, q.y - K.ms.y); if (d < bd) { bd = d; best = k; } }
      on = best; K.say(on >= 0 ? tell.orbit(on) : null);
      for (let k = 0; k < 7; k++) { lit[k] = damp(lit[k], on < 0 ? 1 : on === k ? 1.5 : 0.6, 6, K.dt); U.uLit.value[k] = lit[k]; names(k, K.c.x, K.c.y, U.uR.value[k] * K.s + U.uRho.value[k] * K.s + 0.022, smooth(0.72, 0.98, K.g) * (1 - smooth(0, 0.12, e)) * clamp(lit[k], 0.4, 1), 158 - k * 1.5, true); }
      back.set(); back.u.uC.value.set(K.c.x, K.c.y); back.u.uE.value = e; K.sun.set(K.c.x, K.c.y, e > 0.02 ? 0.05 + 3.2 * e ** 3.6 : 0); back.u.uI.value = smooth(0.2, 1, K.inT); back.u.uK.value = K.g;
      G.flow(); draw(K, scene);
    },
  });
  // the light in the middle: small and still until you go in
  back = sheet(K, { uC: { value: new THREE.Vector2() }, uE: { value: 0 }, uI: { value: 0 }, uK: { value: 0 } }, `float r = length(p - uC), R = 0.05 + 0.03 * uK + 3.2 * pow(uE, 3.6); col += vec3(0.05, 0.075, 0.14) * exp(-r * 2.4) * uI; col = mix(col, ${PAPER}, smoothstep(R + 1.5 / uHH, R, r) * uI);`, 'uniform vec2 uC; uniform float uE, uI, uK;');
  G = await grain(K, {
    solid: true, uniforms: U, dim: 'smoothstep(0.1, -0.35, s.x) * smoothstep(0.05, -0.12, s.y) + smoothstep(0.85, 1.0, s.x) * smoothstep(-0.74, -0.82, s.y)',
    fill() { const k = pick([0.27, 0.21, 0.17, 0.13, 0.1, 0.07, 0.05]); let a, b, c, q = 0; do { a = rnd(); b = rnd() * TAU; c = weave(k, a, b); q++; } while (rnd() > 0.3 + 0.7 * c * c && q < 9); return [[k, a * TAU, b, rnd()], [0.95 + 0.09 * c + gauss() * 0.012 + (rnd() < 0.05 ? Math.abs(gauss()) * 0.3 : 0), c, rnd(), rnd()]]; },
    glsl: /* glsl */ `uniform mat3 uM[7]; uniform float uR[7], uRho[7], uT[7], uLit[7];
      vec3 orbit(int k, float a, float b, float r, out vec3 n) { vec2 d = vec2(cos(a), sin(a)); n = uM[k] * vec3(d * cos(b), sin(b)); return uM[k] * vec3(d * uR[k], 0.0) + n * uRho[k] * r; }
      vec3 spot(vec4 a, vec4 b, out vec3 n, out float tone, out float size) {
        int k = int(a.x + 0.5); vec3 p = orbit(k, a.y + uT[k], a.z, b.x, n); float r = length(p), c = b.y;
        float d1 = max(dot(n, -p / max(r, 1e-3)), 0.0), d2 = max(dot(n, normalize(vec3(uLean.x * 1.6 - 0.5, 0.9 + uLean.y, 0.9) - p * 0.4)), 0.0);
        tone = (0.02 + 1.05 * pow(d1, 1.25) / (0.75 + 0.5 * r) + 0.5 * pow(d2, 1.6)) * (0.18 + 0.82 * c * c) * uLit[k]; tone *= smoothstep(-0.12, 0.1, n.z) * (1.0 - smoothstep(0.55, 0.9, uEnter));
        size = 0.72 + 0.62 * b.z * b.z; return p; }`,
  });
  if (!G) return K;
  scene.add(back.mesh); G.add(scene); names = ringNames(K);
  return K.start();
}
