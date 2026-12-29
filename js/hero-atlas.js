// Hero 14, the atlas (26 Dec; after the user's chart of many named orbits, refs/hero-sky/refs-2026-12-26/2): the founder's grid
// drawn as one map of orbits. Every one of the twenty-eight disciplines stands in it by name, and each of its streams leaves
// it and comes back as an orbit of its own, leaning toward the sector it moves: a hundred and fifty-one of them. Point at a
// name and only its orbits stay lit. Press and hold, and the map tips over and rises into its seven levels. Scroll, and you
// go in through the middle.
import { THREE, TAU, ORB, DISC, HAS, kit, grain, draw, sheet, make, rnd, gauss, seed, lerp, smooth, damp, clamp, tell, PAPER } from './hero-kit.js';

const R = [0.95, 0.82, 0.7, 0.575, 0.45, 0.33, 0.2];
export async function mount(dom) {
  seed(59);
  // each discipline's own place, and its orbits: circles through that place, each leaning its own way
  const P = DISC.map((d, i) => { const has = HAS[d.k], j = has.indexOf(i), a = (j / has.length) * TAU + d.k * 1.13 + 0.4, r = R[d.k] + ((j % 3) - 1) * 0.026; return { a, r, x: Math.cos(a) * r, y: Math.sin(a) * r }; });
  const ARC = []; DISC.forEach((d, i) => (d.to.length ? d.to : [i]).forEach((s) => { const a = (s / 48) * TAU, e = P[i].r * (0.05 + 0.13 * rnd()), x = Math.cos(a) * e, y = Math.sin(a) * e; ARC.push({ d: i, x, y, r: Math.hypot(P[i].x - x, P[i].y - y) }); }));
  const scene = new THREE.Scene(), T = new THREE.Matrix3(), m4 = new THREE.Matrix4(), eu = new THREE.Euler(), p = new THREE.Vector3(), turn = ORB.map(() => 0), dl = DISC.map(() => 1);
  const U = { uTip: { value: T }, uT: { value: turn }, uPd: { value: P.map((q) => new THREE.Vector2(q.x, q.y)) }, uDL: { value: dl }, uGrow: { value: 1 } }; let G, back, names, on = -1;
  const K = kit(dom, {
    hold: 1.5,
    size(K) { const tall = K.asp < 1; K.cx = tall ? 0 : Math.min(0.72, K.asp - 1.06); K.cy = tall ? 0.24 : 0.04; K.s = tall ? K.asp * 0.95 : 0.96; },
    step(K) {
      const e = K.enter, g = K.g * (1 - smooth(0.25, 0.7, e)); K.c.x = lerp(K.cx, 0, Math.max(e, K.g * 0.35)); K.c.y = lerp(K.cy, 0, e);
      T.setFromMatrix4(m4.makeRotationFromEuler(eu.set(-1.08 * g - K.lean.y * 0.3, K.lean.x * 0.36, 0.28 * g))); U.uGrow.value = 1 + (e ** 1.8) * 12;
      const at = DISC.map((d, i) => { const k = d.k; const c = Math.cos(turn[k]), s = Math.sin(turn[k]), q = P[i]; p.set((q.x * c - q.y * s) * U.uGrow.value, (q.x * s + q.y * c) * U.uGrow.value, (k - 3) * 0.27 * g).applyMatrix3(T); return K.see(p.x, p.y, p.z); });
      let best = -1, bd = 0.11; if (K.inside && K.fresh && K.inT > 0.9 && e < 0.02) at.forEach((q, i) => { const w = DISC[i].name.length * 0.0085, dx = K.ms.x - q.x, d = Math.hypot(dx > 0 ? Math.max(0, dx - w) : dx, K.ms.y - q.y); if (d < bd) { bd = d; best = i; } });
      on = best; K.say(on >= 0 ? tell.disc(on) : null);
      for (let k = 0; k < 7; k++) if (!K.reduced) turn[k] += [0.012, -0.016, 0.02, -0.025, 0.032, -0.042, 0.06][k] * K.dt * (on >= 0 ? 0.15 : 1);
      const vis = smooth(0.7, 1, K.inT) * (1 - smooth(0.02, 0.2, e));
      DISC.forEach((d, i) => { dl[i] = damp(dl[i], on < 0 ? 1 : on === i ? 2 : 0.2, 7, K.dt); const t = names[i], q = at[i]; t.style.opacity = vis * clamp(0.18 + dl[i] * 0.74, 0, 1); t.style.fontWeight = on === i ? 600 : 500; t.setAttribute('transform', `translate(${q.x * K.hh + 9} ${-q.y * K.hh + 4})`); });
      back.set(); back.u.uC.value.set(K.c.x, K.c.y); back.u.uE.value = e; back.u.uI.value = smooth(0.4, 1, K.inT); G.flow(); draw(K, scene);
    },
  });
  back = sheet(K, { uC: { value: new THREE.Vector2() }, uE: { value: 0 }, uI: { value: 0 } }, `float r = length(p - uC), R = 0.02 + 3.4 * pow(uE, 3.6); col = mix(col, ${PAPER}, smoothstep(R + 1.5 / uHH, R, r) * uI);`, 'uniform vec2 uC; uniform float uE, uI;');
  G = await grain(K, {
    uniforms: U, dim: 'smoothstep(0.1, -0.35, s.x) * smoothstep(0.05, -0.12, s.y) + smoothstep(0.85, 1.0, s.x) * smoothstep(-0.74, -0.82, s.y)', h: 640, push: 1.1, ink: `mix(vec3(0.42, 0.49, 0.6), ${PAPER}, smoothstep(0.1, 0.62, vT))`,
    fill() {
      if (rnd() < 0.035) { const i = Math.floor(rnd() * 28), q = rnd() * TAU, r = Math.sqrt(rnd()); return [[Math.cos(q) * r, Math.sin(q) * r, -1, rnd()], [0, 0, i, DISC[i].k]]; }
      const c = ARC[Math.floor(rnd() * ARC.length)]; let x = (rnd() * 2 - 1) * Math.PI; if (rnd() < 0.25) x *= rnd() * 0.4;
      return [[c.x, c.y, c.r, rnd()], [x, gauss(), c.d, DISC[c.d].k]];
    },
    glsl: /* glsl */ `uniform mat3 uTip; uniform float uT[7], uDL[28], uGrow; uniform vec2 uPd[28];
      vec3 spot(vec4 a, vec4 b, out vec3 n, out float tone, out float size) {
        int d = int(b.z + 0.5), k = int(b.w + 0.5); vec2 P = uPd[d], q; float l = uDL[d], fade = 1.0 - smoothstep(0.6, 0.95, uEnter); n = vec3(0.0, 0.0, 1.0);
        if (a.z < 0.0) { q = P + a.xy * 0.0105 / uGrow; tone = min(1.0, l) * fade; size = 0.8; }
        else {
          // an orbit swells as it comes to its discipline, as an engraver's line does, and a small light goes round it
          float w = exp(-b.x * b.x * 5.0), ang = atan(P.y - a.y, P.x - a.x) + b.x, id = fract(a.x * 91.7 + a.y * 57.3), run = fract(b.x / TAU - uTime * (0.02 + 0.03 * id) + id * 7.0), c = exp(-(1.0 - run) * 16.0);
          q = a.xy + (a.z + b.y * (0.0007 + 0.0042 * w + 0.0018 * c) / uGrow) * vec2(cos(ang), sin(ang)); tone = (0.17 + 0.42 * w + 0.6 * c) * l * fade; size = 0.52 + 0.3 * w;
        }
        float s = sin(uT[k]), co = cos(uT[k]); q = vec2(q.x * co - q.y * s, q.x * s + q.y * co) * uGrow;
        return uTip * vec3(q, (float(k) - 3.0) * 0.27 * uG * (1.0 - smoothstep(0.25, 0.7, uEnter))); }`,
  });
  if (!G) return K;
  scene.add(back.mesh); G.add(scene); names = DISC.map((d) => make(dom.svg, 'text', { class: 'm-name' }, d.name));
  return K.start();
}
