// Hero 15, the passage (26 Dec; after the user's reference of a small coil and a large set of orbits, refs/hero-sky/refs-2026-12-26/3):
// what comes in wound tight goes out wide. At the left, seven small turns close together; a stream of grain leaves them,
// crosses the page, and opens into the seven orbits, all springing from the one point it arrives at. Press and hold, and the
// coil is wound tighter, more goes through, and the orbits open to face you. Scroll, and you go in where it arrives.
import { THREE, TAU, ORB, DISC, HAS, kit, grain, draw, sheet, make, weave, rnd, gauss, pick, seed, lerp, smooth, damp, clamp, tell, PAPER } from './hero-kit.js';

const R = ORB.map((o, k) => 0.93 * ((7 - k) / 7) ** 0.92), RHO = R.map((r) => 0.012 + 0.03 * r), OX = -0.58;
export async function mount(dom) {
  seed(77);
  const scene = new THREE.Scene(), T = new THREE.Matrix3(), m4 = new THREE.Matrix4(), eu = new THREE.Euler(), p = new THREE.Vector3(), turn = ORB.map(() => 0), dl = DISC.map(() => 0);
  const SA = DISC.map((d, i) => { const has = HAS[d.k], j = has.indexOf(i); return TAU * ((j + 0.5) / has.length) * 0.84 + TAU * 0.08 + (d.k % 2 ? 0.25 : -0.1); });
  const U = { uTip: { value: T }, uR: { value: [...R] }, uRho: { value: [...RHO] }, uT: { value: turn }, uSA: { value: SA }, uDL: { value: dl }, uRun: { value: 0 }, uCoil: { value: -2 }, uWind: { value: 0 }, uLit: { value: ORB.map(() => 1) } }; let G, back, names, on = -1, ok = -1;
  const lit = U.uLit.value;
  const K = kit(dom, {
    size(K) { const tall = K.asp < 1; K.cx = tall ? 0.02 : Math.min(0.74, K.asp - 0.92); K.cy = tall ? 0.24 : 0.24; K.s = tall ? K.asp * 0.8 : 0.8; },
    step(K) {
      const e = K.enter; K.c.x = lerp(K.cx, 0, e); K.c.y = lerp(K.cy, 0, e); U.uWind.value = K.held;
      U.uCoil.value = (-(K.asp - 0.42) - K.cx) / K.s - e * 2.4; if (!K.reduced) U.uRun.value += K.dt * (0.11 + 0.3 * K.held);
      T.setFromMatrix4(m4.makeRotationFromEuler(eu.set(-K.lean.y * 0.22, lerp(0.98, 0.12, K.g) + K.lean.x * 0.34, lerp(-0.16, 0, K.g))));
      const gr = lerp(1, 1.02, K.g) * (1 + (e ** 1.7) * 9); for (let k = 0; k < 7; k++) { U.uR.value[k] = R[k] * gr; U.uRho.value[k] = RHO[k] * lerp(1, gr, 0.8); if (!K.reduced) turn[k] += [0.02, 0.026, 0.032, 0.04, 0.05, 0.065, 0.09][k] * K.dt * (1 + 3 * K.held); }
      const spot = (k, a) => { const r = U.uR.value[k]; p.set(r * (1 - Math.cos(a)), r * Math.sin(a), 0).applyMatrix3(T); return K.see(p.x + OX * (1 - e), p.y, p.z); };
      const at = DISC.map((d, i) => spot(d.k, SA[i] + turn[d.k])), can = K.inside && K.fresh && K.inT > 0.9 && e < 0.02;
      let best = -1, bd = 0.07, kb = -1, kd = 0.05; if (can) { at.forEach((q, i) => { const d = Math.hypot(q.x - K.ms.x, q.y - K.ms.y); if (d < bd) { bd = d; best = i; } }); if (best < 0) for (let k = 0; k < 7; k++) for (let i = 4; i < 60; i++) { const q = spot(k, (i / 64) * TAU), d = Math.hypot(q.x - K.ms.x, q.y - K.ms.y); if (d < kd) { kd = d; kb = k; } } }
      on = best; ok = on >= 0 ? DISC[on].k : kb; K.say(on >= 0 ? tell.disc(on) : ok >= 0 ? tell.orbit(ok) : null);
      for (let k = 0; k < 7; k++) lit[k] = damp(lit[k], ok < 0 ? 1 : ok === k ? 1.45 : 0.55, 6, K.dt);
      const open = smooth(0.7, 0.98, K.g) * (1 - smooth(0, 0.1, e)), ox = K.see(OX * (1 - e), 0, 0).x;
      DISC.forEach((d, i) => { dl[i] = damp(dl[i], on === i ? 1 : 0, 9, K.dt); const o = Math.max(dl[i], open * (on >= 0 && on !== i ? 0.35 : 0.92) * (1 - K.words * smooth(-0.1, -0.2, at[i].y)) * smooth(0.2, 0.34, Math.hypot(at[i].x - ox, at[i].y - K.c.y))), t = names[i]; t.style.opacity = o; if (o > 0.01) t.setAttribute('transform', `translate(${at[i].x * K.hh + 14} ${-at[i].y * K.hh + 4})`); });
      const o = K.see(OX * (1 - e), 0, 0); back.set(); back.u.uC.value.set(o.x, o.y); back.u.uE.value = e; K.sun.set(o.x, o.y, e > 0.02 ? 3.8 * e ** 3.6 : 0); back.u.uI.value = smooth(0.1, 1, K.inT); back.u.uW.value = K.held; back.u.uAs.value = K.asp; G.flow(); draw(K, scene);
    },
  });
  // the ground: night, with the blue before dawn lying low along the way the stream comes
  back = sheet(K, { uC: { value: new THREE.Vector2() }, uE: { value: 0 }, uI: { value: 0 }, uW: { value: 0 }, uAs: { value: 1.8 } }, `
    float y = p.y - uC.y, x = (p.x + uAs) / (uC.x + uAs), way = smoothstep(1.25, 0.1, x), band = exp(-pow(y / (0.16 + 0.12 * way), 2.0)), low = exp(-pow((y + 0.3) / 0.24, 2.0));
    col += (vec3(0.05, 0.092, 0.2) * band + vec3(0.022, 0.04, 0.095) * low) * way * uI * (1.0 + 0.5 * uW); col += vec3(0.05, 0.08, 0.16) * exp(-length(p - uC) * 3.2) * uI;
    float R = 0.012 + 0.012 * uW + 3.8 * pow(uE, 3.6); col = mix(col, ${PAPER}, smoothstep(R + 1.5 / uHH, R, length(p - uC)) * uI);`, 'uniform vec2 uC; uniform float uE, uI, uW, uAs;');
  G = await grain(K, {
    solid: true, uniforms: U,
    fill() {
      const part = pick([0.7, 0.11, 0.12, 0.07]), w = rnd();
      if (part === 0) { const k = pick(R.map((r, i) => r * (0.4 + RHO[i] * 14))); let q, b, c, n = 0; do { q = rnd(); b = rnd() * TAU; c = weave(k, q, b); n++; } while (rnd() > 0.35 + 0.65 * c * c && n < 9); return [[k, q * TAU, b, w], [0.94 + 0.1 * c + gauss() * 0.015 + (rnd() < 0.05 ? Math.abs(gauss()) * 0.35 : 0), c, rnd(), 0]]; }
      if (part === 1) return [[Math.floor(rnd() * 7), rnd() * TAU, rnd() * TAU, w], [Math.abs(gauss()) * 0.4 + 0.5, 0, rnd(), 1]];
      if (part === 2) return [[Math.floor(rnd() * 7), rnd(), rnd() * TAU, w], [gauss(), gauss(), rnd(), 2]];
      return [[Math.floor(rnd() * 28), rnd() * TAU, Math.acos(rnd()), w], [0, 0, rnd(), 3]];
    },
    glsl: /* glsl */ `uniform mat3 uTip; uniform float uR[7], uRho[7], uT[7], uSA[28], uDL[28], uLit[7], uRun, uCoil, uWind; const int KD[28] = int[28](${DISC.map((d) => d.k).join(',')});
      vec3 away() { return vec3(${OX.toFixed(2)} * (1.0 - uEnter), 0.0, 0.0); }
      vec3 orbit(int k, float a, float b, float r, out vec3 n) { vec2 d = vec2(-cos(a), sin(a)); n = uTip * vec3(d * cos(b), sin(b)); return away() + uTip * vec3(d * uR[k] + vec2(uR[k], 0.0), 0.0) + n * uRho[k] * r; }
      vec3 spot(vec4 a, vec4 b, out vec3 n, out float tone, out float size) {
        int part = int(b.w + 0.5), k = int(a.x + 0.5); float fade = 1.0 - smoothstep(0.55, 0.9, uEnter); size = 0.66 + 0.6 * b.z * b.z; n = vec3(0.0, 0.0, 1.0);
        if (part == 0) {
          vec3 p = orbit(k, a.y, a.z, b.x, n), l = away() - p; float r = length(l), s = fract(a.y / TAU - uRun * 1.3 - float(k) * 0.07), surge = exp(-(1.0 - s) * 7.0);
          float d1 = max(dot(n, normalize(l + vec3(0.0, 0.0, 0.25))), 0.0), d2 = max(dot(n, normalize(vec3(-0.7 + uLean.x, 0.8 + uLean.y * 0.6, 0.85))), 0.0);
          tone = (0.03 + 0.85 * d1 / (0.5 + 0.9 * r) + 0.55 * pow(d2, 1.5) + 0.7 * surge * max(n.z, 0.0)) * (0.2 + 0.8 * b.y * b.y) * uLit[k] * fade * smoothstep(-0.12, 0.1, n.z); return p;
        }
        if (part == 1) {
          // the coil: seven turns, wound closer as you hold
          float t = float(k) + a.y / TAU - 3.5, gap = mix(0.052, 0.034, uWind), rr = mix(0.135, 0.1, uWind); vec3 c = vec3(uCoil + t * gap + 0.05 * cos(a.y), rr * sin(a.y), 0.05 * cos(a.y));
          n = vec3(cos(a.z) * 0.4, cos(a.z) * sin(a.y), sin(a.z)); vec3 p = c + n * 0.0075 * b.x; float run = 0.5 + 0.5 * cos(a.y + float(k) * TAU - uRun * 30.0); tone = (0.25 + 0.6 * run * run) * (cos(a.y) > -0.2 ? 1.0 : 0.45) * fade; size = 0.6; return p;
        }
        if (part == 2) {
          // the way across: seven strands, laid together as they come to the point
          float s = fract(a.y + uRun * (0.8 + 0.4 * b.z)), x = mix(uCoil + 0.22, away().x, s), f = float(k) * 0.898, close = 1.0 - s, wob = sin(s * 9.0 - uRun * 16.0 + f) * 0.028 * close + b.x * (0.0022 + 0.006 * step(0.86, b.z));
          float z = cos(s * 9.0 - uRun * 16.0 + f) * 0.03 * close; tone = (0.3 + 0.55 * pow(0.5 + 0.5 * cos((s - uRun * 2.0) * 26.0 + f), 4.0)) * smoothstep(0.0, 0.05, s) * (0.5 + 0.5 * s) * (1.0 + 0.6 * uWind) * (1.0 - smoothstep(0.35, 0.7, uEnter)) * (b.z > 0.86 ? 0.5 : 1.0); size = 0.62; return vec3(x, wob, z);
        }
        // the disciplines, a pearl each, carried round
        int d = k; k = KD[d]; vec3 m, c = orbit(k, uSA[d] + uT[k], 0.0, 0.0, m); n = vec3(sin(a.z) * cos(a.y), sin(a.z) * sin(a.y), cos(a.z)); float big = (0.013 + 0.011 * uR[k] / (1.0 + 9.0 * uEnter)) * (1.0 + 0.5 * uDL[d]);
        tone = (0.12 + 0.95 * max(dot(n, normalize(vec3(-0.6, 0.7, 0.6))), 0.0)) * fade; size = 0.75; return c + n * big + vec3(0.0, 0.0, uRho[k] + 0.02); }`,
  });
  if (!G) return K;
  scene.add(back.mesh); G.add(scene); names = DISC.map((d) => make(dom.svg, 'text', { class: 'd-name' }, d.name)); names.forEach((t) => { t.style.opacity = 0; });
  return K.start();
}
