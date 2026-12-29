// Hero 13, the signal (26 Dec; after the user's reference of beads of light, refs/hero-sky/refs-2026-12-26/1): the twenty-eight
// disciplines are twenty-eight signals running on seven orbits. An orbit is a row of small marks; where a signal passes they
// swell into beads and run together into light. In the middle, forty-eight lines, one a sector: a signal crossing before
// them lights the lines of the sectors it moves. Move and the light parts; press and hold and the orbits open flat and
// everything is lit and named; let go and they close. Scroll, and you go in through the middle.
import { THREE, TAU, ORB, DISC, HAS, SECT, kit, grain, draw, lean7, sheet, make, rnd, gauss, seed, lerp, smooth, damp, clamp, tell, PAPER } from './hero-kit.js';

const R = [1.04, 0.93, 0.82, 0.71, 0.61, 0.52, 0.43], OPEN = [1.5, 1.28, 1.08, 0.9, 0.73, 0.58, 0.45], RC = 0.3;
const ST = R.map((r) => Math.round((r * TAU) / 0.054));
export async function mount(dom) {
  seed(41);
  const scene = new THREE.Scene(), M = ORB.map(() => new THREE.Matrix3()), p = new THREE.Vector3(), turn = ORB.map((o, k) => k * 0.37);
  const U = { uM: { value: M }, uR: { value: [...R] }, uT: { value: turn }, uCount: { value: HAS.map((h) => h.length) }, uSL: { value: SECT.map(() => 0) }, uPk: { value: new THREE.Vector2(-1, -1) }, uPa: { value: 0 } };
  const speed = [0.05, -0.062, 0.07, -0.078, 0.09, -0.1, 0.12], sl = U.uSL.value, at = DISC.map(() => ({ x: 0, y: 0, z: 0 })), nm = DISC.map(() => 0); let G, back, names, on = -1, rush = 0;
  const K = kit(dom, {
    size(K) { const tall = K.asp < 1; K.cx = 0; K.cy = tall ? 0.22 : 0.1; K.s = tall ? K.asp * 0.88 : 0.82; },
    tapped() { rush = 1; },
    step(K) {
      const e = K.enter; K.c.x = 0; K.c.y = lerp(K.cy, 0, e); rush = damp(rush, 0, 1.6, K.dt);
      lean7(K, M, { tilt: 1.12, sway: 0.16, speed: 0.22, start: 1.9 });
      for (let k = 0; k < 7; k++) { if (!K.reduced) turn[k] += speed[k] * K.dt * (1 + K.held * 1.4 + rush * 5); U.uR.value[k] = lerp(R[k], OPEN[k], K.g) * (1 + (e ** 1.7) * (8 + k * 4)); }
      // where each discipline's signal is, and which is crossing before the middle
      let front = -1, fz = 0.25, best = -1, bd = 0.085;
      HAS.forEach((has, k) => has.forEach((i, j) => {
        const a = TAU * (turn[k] - j / has.length) * 1; p.set(Math.cos(a) * U.uR.value[k], Math.sin(a) * U.uR.value[k], 0).applyMatrix3(M[k]); const q = K.see(p.x, p.y, p.z); at[i] = { x: q.x, y: q.y, z: p.z };
        if (p.z > fz && Math.abs(q.x - K.c.x) < RC * 0.9 && Math.abs(q.y - K.c.y) < RC) { fz = p.z; front = i; }
        const d = Math.hypot(q.x - K.ms.x, q.y - K.ms.y); if (d < bd) { bd = d; best = i; }
      }));
      const can = K.inside && K.fresh && K.inT > 0.9 && e < 0.02; on = can ? best : -1;
      // (or a line of the middle: the sector under the pointer)
      const ly = (K.ms.y - K.c.y) / (RC * K.s), lx = (K.ms.x - K.c.x) / (RC * K.s), sec = can && on < 0 && lx * lx + ly * ly < 1 ? clamp(Math.floor((1 - ly) * 24), 0, 47) : -1;
      K.say(on >= 0 ? tell.disc(on) : sec >= 0 ? tell.sector(sec) : null);
      const show = on >= 0 ? on : front;
      SECT.forEach((s, j) => { const t = sec >= 0 ? (sec === j ? 1.3 : 0) : show >= 0 && DISC[show].to.includes(j) ? 1 : K.held * 0.32; sl[j] = damp(sl[j], t, t > sl[j] ? 14 : 2.6, K.dt); });
      const pk = on >= 0 ? DISC[on] : null; if (pk) U.uPk.value.set(pk.k, HAS[pk.k].indexOf(on)); U.uPa.value = damp(U.uPa.value, pk ? 1 : 0, 8, K.dt);
      const open = smooth(0.7, 0.98, K.g) * (1 - smooth(0, 0.1, e));
      DISC.forEach((d, i) => { nm[i] = damp(nm[i], on === i ? 1 : 0, 10, K.dt); const o = Math.max(nm[i], open * (on >= 0 && on !== i ? 0.35 : 0.95) * (Math.abs(at[i].x) > 0.9 && Math.abs(at[i].y - 0.1) < 0.17 || (at[i].x < -0.85 && at[i].y < -0.46) ? 1 - K.words : 1)), t = names[i]; t.style.opacity = o; if (o > 0.01) t.setAttribute('transform', `translate(${at[i].x * K.hh + 13} ${-at[i].y * K.hh + 4})`); });
      back.set(); back.u.uC.value.set(K.c.x, K.c.y); back.u.uE.value = e; G.flow(); draw(K, scene);
    },
  });
  back = sheet(K, { uC: { value: new THREE.Vector2() }, uE: { value: 0 } }, `float r = length(p - uC), R = 3.6 * pow(uE, 3.6); col += vec3(0.03, 0.045, 0.085) * exp(-r * 1.9); col = mix(col, ${PAPER}, smoothstep(R + 1.5 / uHH, R, r) * step(0.02, uE));`, 'uniform vec2 uC; uniform float uE;');
  const total = ST.reduce((x, y) => x + y, 0);
  G = await grain(K, {
    uniforms: U, add: true, h: 640, push: 1.2,
    dim: 'smoothstep(0.92, 1.12, abs(s.x)) * smoothstep(0.24, 0.14, abs(s.y - 0.1)) + smoothstep(-0.8, -1.0, s.x) * smoothstep(-0.46, -0.56, s.y) + smoothstep(0.85, 1.0, s.x) * smoothstep(-0.74, -0.82, s.y)',
    // (each grain is one of two inks, a warm one and a cool one, that make white together: they part a little where the light is strong)
    ink: 'vR < 0.5 ? vec3(1.0, 0.6, 0.34) : vec3(0.34, 0.6, 1.0)',
    fill() {
      if (rnd() < 0.34) return [[7, Math.floor(rnd() * 48), rnd() * 2 - 1, rnd()], [gauss(), rnd(), rnd(), rnd()]];
      let s = Math.floor(rnd() * total), k = 0; while (s >= ST[k]) { s -= ST[k]; k++; } const q = rnd() * TAU, r = Math.sqrt(rnd());
      return [[k, s / ST[k], 0, rnd()], [Math.cos(q) * r, Math.sin(q) * r, rnd(), rnd()]];
    },
    glsl: /* glsl */ `uniform mat3 uM[7]; uniform float uR[7], uT[7], uSL[48], uPa; uniform int uCount[7]; uniform vec2 uPk;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 spot(vec4 a, vec4 b, out vec3 n, out float tone, out float size) {
        int k = int(a.x + 0.5); n = vec3(0.0, 0.0, 1.0); size = 0.62; float side = a.w < 0.5 ? -1.0 : 1.0;
        if (k == 7) {
          // the middle: a line a sector, broken into runs that slide past
          float y = 1.0 - (a.y + 0.5) / 24.0, L = sqrt(max(1.0 - y * y, 0.0)), x = a.z * L, l = uSL[int(a.y + 0.5)], run = floor((x + 1.0) * 15.0 + uTime * (0.4 + 0.5 * h1(vec2(a.y, 3.0))) * (mod(a.y, 2.0) < 1.0 ? 1.0 : -1.0));
          float on = step(0.42 - 0.4 * l, h1(vec2(run, a.y))), near = 0.35 + 0.65 * smoothstep(-0.9, 0.7, y - x * 0.7);
          tone = on * (0.16 * near + 0.75 * l) * (b.y < 0.3 + 0.7 * l ? 1.0 : 0.0) * (1.0 - smoothstep(0.2, 0.5, uEnter)); float sc = ${RC.toFixed(2)} * (1.0 + 7.0 * pow(uEnter, 1.6));
          return vec3(x * sc + side * 0.0016 * (1.0 + 2.0 * l), y * sc + b.x * 0.0011, 0.0);
        }
        float cn = float(uCount[k]), way = k % 2 == 0 ? 1.0 : -1.0, u = (uT[k] - a.y) * cn, j = mod(floor(way > 0.0 ? u : u + 1.0), cn), behind = (way > 0.0 ? fract(u) : 1.0 - fract(u)) / cn;
        float str = 0.35 + 0.65 * h1(vec2(j, float(k) + 2.0)), mine = uPa * (abs(uPk.x - float(k)) < 0.5 && abs(uPk.y - j) < 0.5 ? 1.0 : 0.0);
        float e = exp(-behind * mix(15.0, 5.0, str * str) * mix(1.0, 0.6, mine)) * max(str, mine); e = max(e, uG * 0.42);
        float q = a.y * TAU; vec2 d = vec2(cos(q), sin(q)); vec3 c = uM[k] * vec3(d * uR[k], 0.0), tg = uM[k] * vec3(-d.y, d.x, 0.0);
        bool up = b.z < 0.5; vec2 plus = up ? vec2(b.x * b.y * 0.16, b.y) : vec2(b.x, b.x * b.y * 0.16); float bar = smoothstep(0.62, 0.95, e);
        float halo = b.w > 0.93 ? 1.0 + 3.0 * e * abs(b.x) : 1.0, rad = (0.0045 + 0.0095 * e) * halo; vec3 ac = vec3(normalize(vec2(-tg.y, tg.x) + 1e-4), 0.0), bead = normalize(tg) * b.x * (rad + bar * 0.02) + ac * b.y * rad;
        vec3 p = c + mix(vec3(plus * 0.0095, 0.0), bead, smoothstep(0.16, 0.4, e));
        p.x += side * (0.0011 + 0.0056 * e); float near = 0.3 + 0.7 * smoothstep(-0.9, 0.6, c.z / uR[k]);
        tone = (b.w < 0.05 + 0.95 * smoothstep(0.1, 0.55, e) ? 1.0 : 0.0) * (0.3 + 0.55 * e) * near * (1.0 - smoothstep(0.55, 0.9, uEnter)) * (1.0 - 0.45 * uPa * (1.0 - mine)); return p; }`,
  });
  if (!G) return K;
  scene.add(back.mesh); G.add(scene); names = DISC.map((d) => make(dom.svg, 'text', { class: 'd-name' }, d.name)); names.forEach((t) => { t.style.opacity = 0; });
  return K.start();
}
