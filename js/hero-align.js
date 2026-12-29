// Hero 17, the alignment (28 Dec; js/heroes.js). The user, with five references (a year of launches as a radial chart, a
// gyroscope, elements joined by lines, a wormhole, a stippled poster): only orbits; show how a sector is joined to its
// disciplines; crazy to look at, and very easy to explore.
// The 48 sectors stand round the edge as rays of type, twenty-four a side. In the middle, the seven orbits as a gyroscope,
// printed in grain, their 28 disciplines riding on them. Point anywhere at the edge and that sector swells under the hand,
// and the orbits swing round until the disciplines that move it stand in one line with it: then the light gets through, from
// each discipline to the sector, and the line in the middle says it: "Capital that transforms Agriculture." Point at a
// discipline and its light goes out to every sector it moves. Take hold of the orbits and throw them: they whirl, and find
// their line again. A click opens what is written of it. Left alone, it shows all this by itself. All of it is the founder's
// own grid: 151 links.
// (28 Dec, later; the user: the white ribbons do not look right. The light now bends once, made of the orbits' own grain, and stops at the name, which is lit)
// Scroll, and you draw back: the two fans of names open into one whole circle, the light goes once round it and stays, the
// orbits turn to face you; and then in, through the middle of them, into the light. Nothing stops on the way.
import { THREE, BEND, strip, TAU, ORB, DISC, HAS, SECT, SI, ATLAS, LINK, BY, OF, VERB, DONE, kit, clamp, lerp, smooth, damp, PAPER, NIGHT, full, flat, camera, seed, rnd } from './hero-kit.js';

const DEG = TAU / 360, RIM = 1.22, GAP = 0.55, TILT = 2.6 * DEG, SIDE = { r: ['signal', 'want', 'make', 'mean', 'body'], l: ['land', 'energy', 'move', 'money'] };
const LIT = [0.84, 0.46, 0.74, 0.4, 0.8, 0.46, 0.66], REST = [1.1, 1.02, 0.94, 0.86, 0.78, 0.7, 0.62], WIDE = { 1: [0.92], 2: [1.06, 0.8], 3: [1.1, 0.91, 0.72], 4: [1.12, 0.97, 0.82, 0.67] };
// (left alone: which are shown, one after another; s a sector, d a discipline, r a rest, with the firm's own sentence)
const ROUND = [['s', 'agriculture'], ['s', 'ai'], ['d', 'economics'], ['r'], ['s', 'realestate'], ['s', 'media'], ['d', 'chemistry'], ['r'], ['s', 'healthcare'], ['s', 'aviation'], ['d', 'law'], ['r'], ['s', 'gems'], ['s', 'battery'], ['d', 'psychology'], ['r']];
const TAP = matchMedia('(hover: none)').matches, HOW = TAP ? 'Tap a sector to read what moves it, or a discipline to read what it moves' : 'Point at a sector to see what moves it, or at a discipline to see what it moves';
const COUNT = 'No One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen Twenty'.split(' ');
const wrap = (a) => a - TAU * Math.round(a / TAU);

// a tile of noise with no clumps in it, so the grain is even and fine, as a printer's (white noise, its slow parts taken out, then levelled)
function noise(n = 256) {
  let a = Float32Array.from({ length: n * n }, rnd); const at = (b, x, y) => b[((y + n) % n) * n + ((x + n) % n)];
  for (let go = 0; go < 3; go++) {
    const b = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) b[y * n + x] = at(a, x, y) - 0.2 * (at(a, x + 1, y) + at(a, x - 1, y) + at(a, x, y + 1) + at(a, x, y - 1)) - 0.05 * (at(a, x + 1, y + 1) + at(a, x - 1, y - 1) + at(a, x - 1, y + 1) + at(a, x + 1, y - 1));
    const o = Uint32Array.from({ length: n * n }, (v, i) => i).sort((i, j) => b[i] - b[j]); o.forEach((i, r) => { a[i] = (r + 0.5) / (n * n); });
  }
  const t = new THREE.DataTexture(Uint8Array.from(a, (v) => Math.min(255, v * 256)), n, n, THREE.RedFormat); t.needsUpdate = true; return t;
}

const RINGS = /* glsl */ `precision highp float; precision highp sampler2D;
  uniform vec2 uRes, uC, uMs; uniform float uHH, uS, uCell, uHere, uEnter, uPx, uWave, uPush; uniform vec2 uWaveAt;
  uniform mat3 uM[7]; uniform float uR[7], uL[7], uQ[7], uZ[7], uF[7], uA[7]; uniform vec3 uSun, uWord, uUnder; uniform sampler2D uN;
  float line(float d, float h) { return clamp(h + 0.5 - d, 0.0, 1.0); }
  void main() {
    vec2 p = (gl_FragCoord.xy - uRes * 0.5) / uHH, e = p - uMs; float l = length(e);
    p -= e * 0.3 * exp(-l * l / 0.022) * uHere;
    vec2 w = p - uWaveAt; float wl = length(w), wd = (wl - uWave * 2.2) / 0.1; p -= w / max(wl, 1e-4) * 0.06 * uPush * exp(-wd * wd) * exp(-uWave * 1.6) * step(uWave, 4.0);
    vec2 q = (p - uC) / uS; float ql = length(q), z[7], d[7], ln[7], b[7], n = texelFetch(uN, ivec2(gl_FragCoord.xy / uCell) & 255, 0).r, n2 = fract(n + 0.618);
    // (each orbit is worked out only where it can be seen: this is most of the cost, and an office laptop has to run it too)
    for (int k = 0; k < 7; k++) {
      vec3 N = uM[k][2]; float A = dot(N.xy, q), den = N.z - A * 0.25; den = abs(den) < 1e-3 ? 1e-3 : den; float Z = (N.z * uZ[k] - A) / den, S = uQ[k], r = uR[k];
      vec3 P = vec3(q * (1.0 - Z * 0.25), Z - uZ[k]), Px = dFdx(P), Py = dFdy(P); float rho = max(length(P), 1e-4), x = r - rho; ln[k] = 0.0; b[k] = 0.0; z[k] = Z + float(k) * 1e-4;
      if (S > 0.002) { float limb = ql / max(r, 1e-3); d[k] = S * uL[k] * (limb < 1.0 ? 0.42 * pow(limb, 18.0) + 0.05 : 0.42 * exp(-(limb - 1.0) * 60.0)); } else d[k] = 0.0;
      if (Z > 3.5 || r < 0.02 || x < -0.09 - 0.8 * S) continue;
      vec3 O = P / rho; float fw = max(length(vec2(dot(Px, O), dot(Py, O))), 1e-5), c = 0.5 + 0.5 * dot(O, uSun), lit = uL[k] * (pow(c, uF[k]) + 0.12 * pow(1.0 - c, 6.0)), in_ = clamp(x / fw + 0.5, 0.0, 1.0);
      // its edge, heavy where the light falls on it, a hair where it does not, and an engraver's scale just inside it
      if (x < 0.028 && x > -8.0 * fw) {
        vec3 T = cross(N, O); float ft = max(length(vec2(dot(Px, T), dot(Py, T))), 1e-5), near = 4.0 / max(4.0 - Z, 0.6), bright = 1.5 * lit, thin = line(abs(x) / fw, 0.34 * uPx) * (0.16 + 0.34 * uL[k]) * (1.0 - S), edge = max(line(abs(x) / fw, (0.2 + 2.2 * lit) * near * uPx) * step(n2, bright * (1.0 - 0.75 * S)), thin);
        float a = atan(dot(P, uM[k][1]), dot(P, uM[k][0])) / 6.2831853 * 96.0, big = step(abs(mod(floor(a + 0.5), 8.0)), 0.5), tick = line(abs(fract(a + 0.5) - 0.5) / 96.0 * 6.2831853 * rho / ft, 0.35 * uPx) * step(0.0, x) * step(x, mix(0.012, 0.026, big));
        ln[k] = max(edge, tick * smoothstep(0.05, 0.5, bright) * 0.9);
      } else if (x < 14.0 * fw) ln[k] = max(line(abs(x) / fw, (0.2 + 2.2 * lit) * 4.0 / max(4.0 - Z, 0.6) * uPx) * step(n2, 1.5 * lit * (1.0 - 0.75 * S)), line(abs(x) / fw, 0.34 * uPx) * (0.16 + 0.34 * uL[k]) * (1.0 - S));
      // its aura: grain, thick at the edge and thinning inward; a little loose outside it, much more when it is turning fast
      float wide = 0.006 + uA[k] * lit * lit + 0.05 * lit + 0.12 * S;
      if (in_ > 0.0) { if (x < wide * 7.0) d[k] += smoothstep(0.0, 0.5, lit) * exp(-max(x, 0.0) / wide) * in_ * (1.0 - 0.45 * S); b[k] = in_ * smoothstep(r - 0.32, r - 0.05, rho) * 0.94 * min(1.0, uL[k] * 1.6) * (1.0 - S); }
      if (in_ < 1.0) d[k] += (0.2 * lit * lit + 0.3 * S * uL[k]) * exp(min(x, 0.0) / (0.012 + 0.09 * S)) * (1.0 - in_);
    }
    float D = 1.0, L = 0.0, tone = 0.0, sum = 1e-4;
    for (int k = 0; k < 7; k++) { if (d[k] + ln[k] < 0.0015) continue; float t = 1.0; for (int j = 0; j < 7; j++) t *= 1.0 - b[j] * step(z[k] + 1e-5, z[j]); float v = clamp(d[k] * t, 0.0, 1.0); D *= 1.0 - v; L = max(L, ln[k] * t); v += ln[k] * t; tone += v * smoothstep(-0.9, 0.25, z[k]); sum += v; }
    D = 1.0 - D; float quiet = (1.0 - uWord.z * smoothstep(1.35, 0.85, length((p - uC) / max(uWord.xy, vec2(1e-3))))) * (1.0 - uUnder.z * smoothstep(1.3, 0.9, length((p - uC + vec2(0.0, uUnder.y)) / vec2(uUnder.x, 0.075)))); D *= quiet; L *= quiet;
    vec3 col = ${NIGHT} + vec3(0.02, 0.032, 0.062) * exp(-ql * 1.7), ink = mix(vec3(0.44, 0.5, 0.62), ${PAPER}, clamp(tone / sum, 0.0, 1.0));
    col = mix(col, ink, max(step(n, D - 0.004), L));
    float RR = 3.6 * pow(uEnter, 3.4), far = length(p - uC); col = mix(col, ${PAPER}, max(smoothstep(RR + 1.5 / uHH, RR, far), step(n, exp(-max(far - RR, 0.0) / (0.05 + 0.5 * uEnter)) * 0.9)) * step(0.02, uEnter));
    gl_FragColor = vec4(col, 1.0);
  }`;

export async function mount(dom) {
  seed(17);
  const box = dom.hold, $ = (s) => box.querySelector(s), ghost = document.createElement('div'), dial = $('.hz-dial'), names = $('.hz-discs'), A = $('.hz-a'), B = $('.hz-b'), C = $('.hz-c'), said = $('.hz-said'), how = $('.hz-how');
  const scene = new THREE.Scene(), M = ORB.map(() => new THREE.Matrix3()), Q = ORB.map(() => new THREE.Quaternion()), spin = ORB.map(() => new THREE.Vector3()), miss = ORB.map(() => 0), rad = ORB.map(() => 0), radV = ORB.map(() => 0), lum = ORB.map(() => 0), foc = ORB.map(() => 2), deep = ORB.map(() => 0.1);
  const bead = DISC.map((d, i) => ({ a: 0, v: 0, x: 0, y: 0, z: 0, d: 1, on: 0, nm: 0, slot: HAS[d.k].indexOf(i), n: HAS[d.k].length })), link = LINK.map(() => ({ i: 0, f: 0, p: -1 })), key = SECT.map(() => ({ a: 0, i: 0, pl: 0, hit: 0, was: '' }));
  const U = {
    uRes: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2() }, uMs: { value: new THREE.Vector2(9, 9) }, uHH: { value: 1 }, uS: { value: 1 }, uCell: { value: 2 }, uHere: { value: 0 }, uEnter: { value: 0 }, uPx: { value: 2 }, uWave: { value: 9 }, uWaveAt: { value: new THREE.Vector2() },
    uM: { value: M }, uR: { value: rad }, uL: { value: lum }, uQ: { value: ORB.map(() => 0) }, uZ: { value: ORB.map(() => 0) }, uF: { value: foc }, uA: { value: deep }, uSun: { value: new THREE.Vector3(0.3, 0.9, 0.3).normalize() }, uWord: { value: new THREE.Vector3(0.5, 0.2, 0) }, uUnder: { value: new THREE.Vector3(0.5, 0.3, 0) }, uN: { value: noise() },
    uTime: { value: 0 }, uHalf: { value: new THREE.Vector2() }, uPush: { value: 1 },
  };
  let sel = null, by = 'none', idle = 0, turn = 0, wordHalf = [0.5, 0.18], pulse = 0, since = 0, out = 0;

  // ---- the names round the edge, and the disciplines' own
  const nameOf = SECT.map((s, j) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'hz-n'; b.tabIndex = j ? -1 : 0; b.innerHTML = `<span></span><i></i>`; b.firstChild.textContent = s.name; dial.append(b); return b; });
  const discOf = DISC.map((d) => { const b = document.createElement('span'); b.className = 'hz-d'; b.innerHTML = '<b></b><i></i>'; b.firstChild.textContent = d.name; names.append(b); return b; });
  const wide = discOf.map(() => [60, 22]), FAN = { l: [], r: [] }; let FS = 13, T0 = 37.5 * DEG;
  Object.keys(FAN).forEach((side) => { let u = 0; SIDE[side].forEach((f, n) => { let gap = n ? GAP : 0; SECT.forEach((s, j) => { if (s.fam !== f) return; u += gap; key[j].side = side; key[j].u = u + 0.5; key[j].w = 1; FAN[side].push({ j, gap }); u += 1; gap = 0; }); }); });
  // (their order round the clock, from the top)
  [...FAN.r.map((f) => f.j), ...FAN.l.map((f) => f.j).reverse()].forEach((j, n) => { key[j].o = n / 48; });
  function fan(T, tilt) {
    Object.entries(FAN).forEach(([side, F]) => {
      let sum = 0, u = 0; F.forEach((f) => { sum += key[f.j].w + f.gap; }); const st = (2 * T) / sum;
      F.forEach((f) => { const q = key[f.j]; u += f.gap + q.w / 2; q.h = (q.w * st) / 2; const t = T - u * st; q.a = side === 'r' ? t : Math.PI - t - tilt; u += q.w / 2; });
    });
  }
  // (the corner Talk to us stands in, from the middle, and the nav's tab at the top: names keep clear of both)
  let corner = null, lid = [0, 0]; const nook = (K) => { const bar = document.querySelector('.nav-tab')?.getBoundingClientRect(); lid = bar?.width ? [bar.width / 2 + 8, bar.bottom + 8] : [0, 0]; const pill = document.querySelector('.cta-talk')?.getBoundingClientRect(); corner = pill?.width ? [K.W / 2 - pill.right - 20, innerHeight / 2 - (innerHeight - pill.top) - 22] : null; };
  const roomAt = (K, q, rim) => Math.min(corner && q.side === 'l' && q.a > Math.PI ? Math.max(corner[0] / Math.max(Math.abs(Math.cos(q.a)), 1e-3), corner[1] / Math.max(Math.abs(Math.sin(q.a)), 1e-3)) : 1e4, (K.W / 2 - (q.side === 'r' && !dom.solo ? 44 : 12) - 16 * Math.abs(Math.sin(q.a))) / Math.max(Math.abs(Math.cos(q.a)), 1e-3), (K.H / 2 - 6 - 18 * Math.abs(Math.cos(q.a)) + (Math.sin(q.a) > 0 ? -K.c.y * K.hh - (Math.abs(Math.cos(q.a)) < 0.7 ? 44 : 0) : K.c.y * K.hh)) / Math.max(Math.abs(Math.sin(q.a)), 1e-3)) - rim - 13;
  function lay(K) {
    if (!K.W) return; nook(K); const was = key.map((q) => q.w), rim = RIM * K.hh * K.s0; T0 = clamp(Math.asin(Math.min(0.97, 0.765 / (RIM * K.s0))), 36 * DEG, 62 * DEG);
    FS = clamp(((2 * T0) / (24 + GAP * 4)) * rim * 0.565, 10.5, 17); dial.style.setProperty('--fs', `${FS}px`); key.forEach((q) => { q.w = 1; q.put = ''; }); fan(T0, TILT);
    nameOf.forEach((b, j) => { b.classList.remove('is-two', 'is-pair'); b.classList.toggle('is-left', key[j].side === 'l'); b.style.width = ''; key[j].tall = 0; }); key.forEach((q, j) => { q.len0 = nameOf[j].firstChild.offsetWidth; });
    key.forEach((q, j) => { if (q.len0 * 0.84 > roomAt(K, q, rim)) { const b = nameOf[j]; b.classList.add('is-two'); q.len0 = Math.ceil(q.len0 * 0.84 * 0.6); b.style.width = `${q.len0}px`; q.tall = 1.68 * FS; } q.len = q.len0; });
    discOf.forEach((e, i) => { const on = e.classList.contains('is-on'); if (on) e.classList.remove('is-on'); wide[i] = [e.offsetWidth, e.offsetHeight]; if (on) e.classList.add('is-on'); });
    if (sel) verbs(K); key.forEach((q, j) => { q.w = was[j]; }); // (measured evenly; whatever has swelled stays as it was)
  }
  // (what a discipline does to each of its sectors, said beside the name where there is room to say it)
  function verbs(K) {
    nameOf.forEach((b, j) => { b.lastChild.textContent = ''; key[j].len = key[j].len0; if (b.classList.contains('is-pair')) { b.classList.remove('is-pair'); b.style.width = ''; key[j].tall = 0; } });
    if (sel?.kind === 's') { const q = key[sel.i], b = nameOf[sel.i]; if (!q.tall && b.firstChild.textContent.includes(' ') && roomAt(K, q, RIM * K.hh * K.s0) / q.len0 < 1.5) { b.classList.add('is-pair'); q.len = Math.ceil(q.len0 * 0.62); b.style.width = `${q.len}px`; q.tall = 2 * FS; } }
    if (sel?.kind !== 'd') return;
    const mine = OF[sel.i].filter((n) => !nameOf[LINK[n].j].classList.contains('is-two')); mine.forEach((n) => { nameOf[LINK[n].j].lastChild.textContent = DONE[LINK[n].f]; });
    mine.map((n) => nameOf[LINK[n].j].offsetWidth).forEach((w, x) => { const j = LINK[mine[x]].j; if (w * 0.94 > roomAt(K, key[j], RIM * K.hh * K.s0)) nameOf[j].lastChild.textContent = ''; else key[j].len = w; });
  }
  // the names, where their rays are now, as large as there is room for
  function place(K, G) {
    const some = sel?.kind === 'd' ? DISC[sel.i].to : null, one = sel?.kind === 's' ? key[sel.i] : null, k = K.reduced ? 1 : 1 - Math.exp(-12 * K.dt);
    key.forEach((q, j) => { const to = some ? (some.includes(j) ? 1.5 : 0.72) : one && one.side === q.side ? 1 + 1.5 * Math.exp(-(((q.u - one.u) / 1.02) ** 2)) : 1; q.w += (lerp(to, 1, G * 0.6) - q.w) * k; });
    fan(lerp(T0, 88.8 * DEG, G), TILT * (1 - G)); const rim = RIM * K.hh * K.s * D, R = rim + 13, off = 1 - smooth(0.45, 0.75, K.enter);
    key.forEach((q, j) => {
      const fit = roomAt(K, q, rim) / q.len, slot = 2 * q.h * rim, sc = clamp(Math.min(((slot * 0.565) / FS) ** 0.85, fit, q.tall ? (slot * 0.94) / q.tall : 9), 0.5, lerp(1.9, 1.16, G)), o = smooth(0.3 + q.o * 0.3, 0.42 + q.o * 0.3, K.inT) * (G > 0.02 ? smooth(0.4, 0.56, fit) : 1) * off; q.sc = sc;
      const x = K.W / 2 + K.c.x * K.hh + Math.cos(q.a) * R, y = K.H / 2 - K.c.y * K.hh - Math.sin(q.a) * R, put = `${x.toFixed(1)} ${y.toFixed(1)} ${q.a.toFixed(4)} ${sc.toFixed(3)} ${o.toFixed(2)}`; if (put === q.put) return; q.put = put;
      const e = nameOf[j].style; e.opacity = o.toFixed(2); e.visibility = o < 0.02 ? 'hidden' : ''; e.transform = q.side === 'r' ? `translate(${x}px, ${y}px) rotate(${-q.a}rad) scale(${sc}) translateY(-50%)` : `translate(${x}px, ${y}px) rotate(${Math.PI - q.a}rad) scale(${sc}) translate(-100%, -50%)`;
    });
  }

  // ---- the line in the middle: it finishes itself with whatever is looked at
  let now = '';
  function word(a, b, small) {
    if (b === now) return; now = b; const quick = since < 0.16; since = 0;
    A.textContent = a; C.classList.toggle('on', small); const old = B.lastElementChild; [...B.children].forEach((e) => e !== old && e.remove());
    const w = document.createElement('span'); w.className = 'hz-w'; w.textContent = b; if (old) { if (quick) old.remove(); else { old.classList.add('is-out'); setTimeout(() => old.remove(), 260); } } if (quick) w.classList.add('is-quick'); B.append(w);
    fitWord();
  }
  function fitWord() {
    const w = B.lastElementChild; if (!w || !K.W) return; const max = 1.02 * K.hh * K.s0, big = Math.min(0.3 * K.hh * K.s0, 150);
    w.style.maxWidth = ''; w.style.whiteSpace = 'nowrap'; w.style.fontSize = `${big}px`; let k = max / w.offsetWidth;
    if (k < 0.62) { w.style.whiteSpace = 'normal'; w.style.maxWidth = `${max}px`; let f = big * 0.6; do { w.style.fontSize = `${f}px`; f *= 0.92; } while (f > 24 && (w.scrollWidth > max + 2 || w.offsetHeight > 3.2 * f)); } else w.style.fontSize = `${big * Math.min(1, k)}px`;
    wordHalf = [Math.max(w.offsetWidth, A.offsetWidth) / 2 / K.hh / K.s0, (w.offsetHeight + A.offsetHeight) / 2 / K.hh / K.s0];
  }

  // ---- what is looked at
  const pick = (kind, i, how) => { if ((sel && sel.kind === kind && sel.i === i) || (!sel && !kind)) { if (by !== how) { by = kind ? how : 'none'; hint(); } return; } sel = kind ? { kind, i } : null; by = kind ? how : 'none'; if (sel) kick(); tell_(); };
  // (one quiet line at the foot: what to do now)
  const hint = () => { how.textContent = !sel || by === 'self' ? HOW : sel.kind === 's' ? `${TAP ? 'Tap' : 'Click'} to read what each one does in ${SECT[sel.i].name}` : `${TAP ? 'Tap' : 'Click'} to read what ${DISC[sel.i].name} does in ${DISC[sel.i].to.length === 1 ? 'it' : 'each'}`; };
  const push = (x, y, much) => { U.uWaveAt.value.set(x, y); U.uWave.value = 0; U.uPush.value = K.reduced ? 0 : much; };
  // (what is written of it opens on the other half of the screen, so that it stays in sight, lit; while it is read nothing else is looked at, and a click beside it puts it away)
  const panel = document.querySelector('.disc-panel'); let reading = false;
  const open = (kind, i) => { if (reading) { panel.querySelector('.close').click(); return; } pick(kind, i, 'hand'); const side = (kind === 's' ? Math.cos(key[i].a) : bead[i].x) > 0 ? 'left' : 'right'; dispatchEvent(new CustomEvent('mm:open', { detail: kind === 's' ? { kind: 'sector', j: i, side } : { kind: 'disc', i: ATLAS.disciplines.findIndex((d) => d.id === DISC[i].id), side } })); };
  function kick() { for (let k = 0; k < 7; k++) { const mine = sel.kind === 's' && BY[sel.i].some((n) => DISC[LINK[n].i].k === k), s = (k % 2 ? 1 : -1) * (mine ? 5.5 : 2.5); spin[k].x += Math.cos(key[sel.i]?.a || k) * s; spin[k].y += Math.sin(key[sel.i]?.a || k) * s; } }
  function tell_() {
    if (K.W) verbs(K); discOf.forEach((b, i) => { b.lastChild.textContent = ''; b.classList.toggle('is-on', !!sel && (sel.kind === 'd' ? sel.i === i : DISC[i].to.includes(sel.i))); }); dial.classList.toggle('is-some', sel?.kind === 'd'); hint();
    if (!sel) { word('Capital that', 'transforms.', true); return; }
    if (sel.kind === 's') { const s = SECT[sel.i]; BY[sel.i].forEach((n) => { discOf[LINK[n].i].lastChild.textContent = VERB[LINK[n].f]; }); BY[sel.i].forEach((n) => { const e = discOf[LINK[n].i]; bead[LINK[n].i].box = [e.offsetWidth, e.offsetHeight]; }); word('Capital that transforms', `${s.name}.`, false); if (by !== 'self') said.textContent = `${s.name}: ${BY[sel.i].map((n) => `${DISC[LINK[n].i].name} ${VERB[LINK[n].f]} it`).join(', ')}.`; } else { const d = DISC[sel.i]; word(`${COUNT[d.to.length]} ${d.to.length === 1 ? 'sector moves' : 'sectors move'} with`, `${d.name}.`, false); if (by !== 'self') said.textContent = `${d.name} moves ${d.to.length} sectors.`; }
  }
  // what lies under a place on the screen (from the middle, in px): outside the orbits a sector, by its angle; inside, the nearest discipline
  function under(K, x, y) {
    const rim = RIM * K.hh * K.s * D; x -= K.c.x * K.hh; y -= K.c.y * K.hh;
    if (Math.hypot(x, y) > rim * 0.985) { const a = Math.atan2(y, x); let j = -1, t = 0.06; key.forEach((q, n) => { const d = Math.abs(wrap(a - q.a)) - q.h * (sel?.kind === 's' && sel.i === n ? 1.3 : 1); if (d < t) { t = d; j = n; } }); return j < 0 ? null : { kind: 's', i: j }; }
    let i = -1, t = 44; bead.forEach((b, n) => { const d = Math.hypot(b.x - K.c.x * K.hh - x, b.y - K.c.y * K.hh - y) - (sel?.kind === 'd' && sel.i === n ? 16 : 0); if (d < t && OF[n].length) { t = d; i = n; } }); return i < 0 ? null : { kind: 'd', i };
  }
  function look(K) {
    const rd = !!panel?.classList.contains('is-on'); if (rd !== reading) { reading = rd; box.classList.toggle('is-reading', rd); at = [1e5, 0]; } if (reading) { idle = out = 0; box.style.cursor = ''; return; }
    const near = K.inT > 0.96 && K.p < 0.04, whole = K.p > 0.34 && K.p < 0.54;
    if (!near && !whole) { if (sel) pick(null); if (box.style.cursor) box.style.cursor = ''; at = [1e5, 0]; return; }
    if (grip) { out = 0; return; }
    if (K.inside && K.fresh) {
      out = 0; const x = K.ms.x * K.hh, y = K.ms.y * K.hh; if (by === 'self' && sel) { by = 'hand'; hint(); }
      if (Math.hypot(x - at[0], y - at[1]) > 3) { at = [x, y]; const u = under(K, x, y); if (u) pick(u.kind, u.i, 'hand'); box.style.cursor = u ? 'pointer' : ''; }
    } else { out += K.dt; at = [1e5, 0]; }
    if (by === 'keys') return; if (whole) { if (sel && out > 1.2) pick(null); idle = 0; return; }
    if (K.reduced) { if (!K.inside && by !== 'hand') pick(null); return; }
    if (!K.inside && out > (by === 'hand' ? 4 : 0)) { idle += K.dt; if (idle > (sel ? 3.6 : 3)) { idle = 0; const [kd, id] = ROUND[turn++ % ROUND.length]; if (kd === 'r') pick(null); else pick(kd, kd === 's' ? SI[id] : DISC.findIndex((d) => d.id === id), 'self'); } } else idle = 0;
  }
  // the hand on the orbits: taken hold of, they come loose and follow it, thrown they whirl; let go, they find their line again
  const off = new AbortController(), on_ = { signal: off.signal }; let grip = null, loose = 0, all = 1, D = 1, at = [1e5, 0];
  const spot = (e) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left - K.W / 2, K.H / 2 - (e.clientY - r.top)]; };
  box.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') K.inside = K.fresh = true; if (e.button || K.inT < 0.9 || K.p > 0.04 || e.target.closest('a, button')) return; const [x, y] = spot(e); grip = { x, y, far: 0 }; }, on_);
  box.addEventListener('pointermove', (e) => {
    if (!grip) return; const [x, y] = spot(e), dx = x - grip.x, dy = y - grip.y; grip.x = x; grip.y = y; grip.far += Math.hypot(dx, dy); if (grip.far < 6) return;
    for (let k = 0; k < 7; k++) { const f = (13 + k * 0.9) / (K.hh * K.s); spin[k].x -= dy * f; spin[k].y += dx * f; }
  }, on_);
  ['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, () => { grip = null; }, on_));

  // ---- how each orbit should stand
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), N = new THREE.Vector3(), m4 = new THREE.Matrix4(), want = new THREE.Quaternion(), dq = new THREE.Quaternion(), sun = new THREE.Vector3(0.3, 0.9, 0.3);
  // (the most it may tip and still leave the words clear)
  const most = (h, r) => { let b = 0; [[1, 0.1], [0.8, 0.95], [1, -0.1], [0.8, -0.95]].forEach(([u, v]) => { const x = u * wordHalf[0] * 1.08, y = v * wordHalf[1] * 1.1, s = x * Math.cos(h) + y * Math.sin(h), t = -x * Math.sin(h) + y * Math.cos(h); b = Math.max(b, Math.abs(t) / Math.sqrt(Math.max(1 - (s * s) / (r * r), 0.02))); }); return Math.acos(clamp((b * 1.16) / r, 0.2, 1)); };
  const stand = (h, tip) => { X.set(Math.cos(h), Math.sin(h), 0); N.set(Math.sin(h) * Math.sin(tip), -Math.cos(h) * Math.sin(tip), Math.cos(tip)); Y.crossVectors(N, X); return want.setFromRotationMatrix(m4.makeBasis(X, Y, N)); };
  function orbits(K, G) {
    loose = damp(loose, grip?.far > 6 ? 1 : 0, grip ? 18 : 1.7, K.dt); const e = K.enter, t = K.t, dt = Math.min(K.dt, 0.034), ks = sel?.kind === 's' ? [...new Set(BY[sel.i].map((n) => DISC[LINK[n].i].k))].sort((a, b) => a - b) : [], to = sel?.kind === 's' ? key[sel.i].a : 0;
    // the light: toward the sector looked at; from the discipline looked at; else it goes slowly round
    if (sel?.kind === 's') sun.set(Math.cos(to), Math.sin(to), 0.12); else if (sel?.kind === 'd') { const b = bead[sel.i]; sun.set(b.x, b.y, 0).normalize(); sun.z = 0.1; } else sun.set(Math.cos(t * 0.16 + 1.9) * 0.9, Math.sin(t * 0.16 + 1.9), 0.35 + 0.3 * G);
    sun.normalize(); const S = U.uSun.value; S.lerp(sun, 1 - Math.exp(-(sel ? 9 : 2.4) * dt)); if (S.lengthSq() < 0.01) S.copy(sun); S.normalize();
    for (let k = 0; k < 7; k++) {
      const m = ks.indexOf(k), mine = m >= 0, own = sel?.kind === 'd' && DISC[sel.i].k === k, born = smooth(0.02 + k * 0.035, 0.42 + k * 0.05, K.inT);
      let r = REST[k], l = LIT[k], f = 4.4, w1 = 0.1;
      if (mine) { r = WIDE[ks.length][m]; l = 1; f = 4.2; w1 = 0.19; const sg = m % 2 ? -1 : 1; stand(to, sg * Math.min([58, 50, 42, 34][m] * DEG, most(to, r)) * (1 - G)); } else {
        const h = k * 1.13 + 0.4 + t * 0.05 * (k % 2 ? -1 : 1) + K.lean.x * 0.25, tip = Math.min((46 + 13 * Math.sin(t * 0.21 + k * 1.7)) * DEG + K.lean.y * 0.12, most(h, r)); stand(h, (k % 2 ? -1 : 1) * tip * (1 - G)); if (sel) { l = own ? 1 : 0.24; f = own ? 1.6 : 2.6; if (own) w1 = 0.19; }
      }
      if (G > 0) { l = lerp(l, sel ? l : 0.8, G); f = lerp(f, 1.1, G); r = lerp(r, 1.12 - k * 0.105, G); }
      const W0 = (mine ? 9.5 - m * 1.1 : 5) * (1 - 0.93 * loose), ze = mine ? 0.74 : 0.9, w = spin[k]; if (K.reduced) { Q[k].copy(want); w.set(0, 0, 0); rad[k] = r; radV[k] = 0; }
      for (let i = 0; i < 2; i++) { const h = dt / 2; dq.copy(Q[k]).invert().premultiply(want); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const s = Math.sqrt(1 - dq.w * dq.w), an = 2 * Math.acos(clamp(dq.w, -1, 1)), g = s > 1e-5 ? an / s : 0, a2 = W0 * W0 * g, c2 = 2 * ze * W0 + 1.5 * loose; w.x += (dq.x * a2 - w.x * c2) * h; w.y += (dq.y * a2 - w.y * c2) * h; w.z += (dq.z * a2 - w.z * c2) * h; const sp = w.length(); if (sp > 14) w.multiplyScalar(14 / sp); if (sp > 1e-5) { const o = Math.min(sp, 14) * h; dq.setFromAxisAngle(X.copy(w).normalize(), o); Q[k].premultiply(dq).normalize(); } }
      miss[k] = 2 * Math.acos(Math.min(1, Math.abs(Q[k].dot(want)))); M[k].setFromMatrix4(m4.makeRotationFromQuaternion(Q[k])); N.set(0, 0, 1).applyQuaternion(Q[k]); const across = X.copy(w).addScaledVector(N, -w.dot(N)).length();
      U.uQ.value[k] = K.reduced ? 0 : Math.max(smooth(2.4, 10, across) * (1 - 0.35 * loose), 1 - smooth(0.3, 0.62, K.inT)) * 0.9;
      radV[k] += ((r * born - rad[k]) * 90 - radV[k] * 15) * dt; rad[k] += radV[k] * dt; lum[k] = damp(lum[k], l * born, 8, dt); foc[k] = damp(foc[k], f, 6, dt); deep[k] = damp(deep[k], lerp(w1, 0.15, G), 6, dt);
      U.uZ.value[k] = (e ** 1.5) * (7.4 - k * 0.62);
    }
    // the disciplines, riding
    DISC.forEach((d, i) => {
      const b = bead[i], k = d.k; let a = (b.slot / b.n) * TAU + k * 0.8 + t * 0.045 * (k % 2 ? 1 : -1), hold = false;
      if (sel?.kind === 's' && ks.includes(k)) { const mem = BY[sel.i].map((n) => LINK[n].i).filter((x) => DISC[x].k === k), c = mem.indexOf(i), dl = (0.25 + 0.16 * G) / Math.max(rad[k], 0.2); if (c >= 0) { a = ((mem.length - 1) / 2 - c) * dl; hold = true; } else { const rest = HAS[k].filter((x) => !mem.includes(x)), g0 = ((mem.length - 1) / 2) * dl + 0.7; a = rest.length < 2 ? Math.PI : g0 + (rest.indexOf(i) / (rest.length - 1)) * (TAU - 2 * g0); } } else if (sel?.kind === 'd' && DISC[sel.i].k === k) { a = b.a; b.v *= Math.exp(-6 * dt); }
      if (K.reduced) { b.a = a; b.v = 0; } else { b.v += (wrap(a - b.a) * (hold ? 70 : 26) - b.v * (hold ? 13 : 9)) * dt; b.a += b.v * dt; }
      X.set(Math.cos(b.a) * rad[k], Math.sin(b.a) * rad[k], 0).applyMatrix3(M[k]); X.z += U.uZ.value[k]; const s = K.see(X.x, X.y, Math.min(X.z, 3.9)); b.x = s.x * K.hh; b.y = s.y * K.hh; b.z = X.z; b.d = s.d;
      b.off = hold ? Math.abs(wrap(a - b.a)) + miss[k] : 0;
    });
  }

  // ---- the light: from a discipline to a sector, along each of the 151 links
  const inst = (n, sizes, vs, fs, order, cuts = 1) => {
    const g = new THREE.InstancedBufferGeometry(), at = {}; strip(g, cuts); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    Object.entries(sizes).forEach(([k, s]) => { at[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); at[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at[k]); });
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, vertexShader: vs, fragmentShader: `precision highp float; precision highp sampler2D; uniform sampler2D uN; uniform float uCell, uPx, uTime; uniform vec2 uHalf, uC, uRes; uniform float uHH; uniform vec3 uWord; ${fs}` })); mesh.frustumCulled = false; mesh.renderOrder = order; scene.add(mesh); K_.push(g, mesh.material); return at;
  };
  const K_ = [], ring = new THREE.Mesh(full, new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: flat, fragmentShader: RINGS })); ring.frustumCulled = false; ring.renderOrder = 0; scene.add(ring); K_.push(ring.material, U.uN.value);
  // (what the orbits are made of: it leaves the dot as a hair, bends once and comes in along the name's own line, one edge sharp in the light and the grain thinning away from it; at the name it stops, and the name is lit)
  const ray = inst(LINK.length, { aA: 2, aB: 4, aI: 4, aW: 2 }, /* glsl */ `attribute vec2 aA, aW; attribute vec4 aB, aI; uniform vec2 uHalf; varying vec4 vI, vP; varying vec2 vT; ${BEND} void main() {
      vI = aI; if (aI.x + aI.z < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec2 d, p; float L, run = step(0.5, aI.z), s = bend(aA, aB.xy, aB.zw, position.x, p, d, L), w = mix(mix(0.6, aW.x, s / L), 1.6, run); vT = vec2(abs(aW.y), aW.y < 0.0 ? 0.0 : aB.z < 0.0 ? -1.0 : 1.0);
      vP = vec4(s, position.y * (w + 1.5), w, L); gl_Position = vec4((p + vec2(-d.y, d.x) * vP.y) / uHalf, 0.0, 1.0); }`, /* glsl */ `
    varying vec4 vI, vP; varying vec2 vT; float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() { float t = vP.x / vP.w, w = vP.z, edge = clamp((w - abs(vP.y)) * uPx + 0.5, 0.0, 1.0); vec2 wq = (gl_FragCoord.xy - uRes * 0.5 - uC * uHH) / (uHH * max(uWord.xy, vec2(1e-3))); float quiet = 1.0 - 0.95 * uWord.z * smoothstep(1.3, 0.92, length(wq)), a, under = 0.0;
      if (vI.z > 0.5) { float back = vI.y * vP.w - vP.x, h = h2(floor(vec2(vP.x, vP.y) / 1.1) + vI.w); a = back < 0.0 ? 0.0 : max(step(h, 1.1 * exp(-back / 26.0)), step(back, 5.0)) * edge * quiet * vI.x; }
      else { float h = texelFetch(uN, ivec2(floor(vec2(vP.x - uTime * 210.0, vP.y) / 1.05) + vI.w * vec2(61.0, 97.0)) & 255, 0).r, f = smoothstep(vI.y + 0.02, vI.y - 0.12, t) * smoothstep(0.0, vT.x, vP.w - vP.x), in_ = w - vP.y * vT.y, v = in_ / max(2.0 * w, 1.0), x = vP.y / w;
        float D = vI.x * f * quiet * mix(0.2, 1.0, pow(t, 1.3)) * (vT.y == 0.0 ? 1.04 - 0.3 * x * x : 0.08 + 1.05 * exp(-v * 2.5)); a = max(step(h, D) * edge, vI.x * f * quiet * clamp((vT.y == 0.0 ? 0.5 - abs(vP.y) : 0.55 + 0.45 * t - in_ * 0.5) * uPx, 0.0, 1.0) * edge); under = 0.8 * abs(vT.y) * vI.x * f * quiet * edge * smoothstep(0.1, 0.4, t); }
      under *= 1.0 - a; if (a + under < 0.01) discard; gl_FragColor = vec4((${PAPER} * a + ${NIGHT} * under) / (a + under), a + under); }`, 1, 32);
  // (going down the page, all forty-eight at once: solid under the name, and past it the light thins out into grain, one edge sharp, as everywhere)
  const plate = inst(SECT.length, { aK: 4, aH: 1 }, /* glsl */ `attribute vec4 aK; attribute float aH; uniform vec2 uHalf, uC; varying vec4 vK; varying float vH; void main() { vK = aK; vH = aH; float r = mix(aK.z, length(uHalf) * 1.1, position.x), a = aK.x; vec2 u = vec2(cos(a), sin(a)), p = uC * uHalf.y + u * r + vec2(-u.y, u.x) * position.y * (r * tan(aH) + 2.0); gl_Position = aK.y < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(p / uHalf, 0.0, 1.0); }`, /* glsl */ `
    varying vec4 vK; varying float vH; void main() { vec2 p = (gl_FragCoord.xy - uRes * 0.5) / uPx - uC * uHH / uPx; float r = length(p), a = atan(p.y, p.x) - vK.x; a -= 6.2831853 * floor(a / 6.2831853 + 0.5); float e = clamp((vH * 0.94 - abs(a)) * r * uPx + 0.5, 0.0, 1.0) * clamp((r - vK.z) * uPx + 0.5, 0.0, 1.0);
      float n = texelFetch(uN, ivec2(gl_FragCoord.xy / uCell) & 255, 0).r, past = max(r - vK.w, 0.0), v = (vH * 0.94 - a * (cos(vK.x) < 0.0 ? -1.0 : 1.0)) * r, thin = exp(-past / 260.0) * mix(1.0, 0.1 + 1.0 * exp(-v / (0.5 * vH * r)), smoothstep(0.0, 90.0, past)); if (n > vK.y * 1.02 * max(thin, clamp((1.3 * exp(-past / 420.0) - v) * uPx, 0.0, 1.0))) discard; gl_FragColor = vec4(${PAPER}, e); }`, 2);
  const disc = inst(DISC.length, { aD: 4 }, /* glsl */ `attribute vec4 aD; uniform vec2 uHalf; varying vec4 vD; varying vec2 vQ; void main() { vD = aD; vQ = vec2(position.x * 2.0 - 1.0, position.y) * (aD.z + 12.0); gl_Position = aD.z < 0.2 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4((aD.xy + vQ) / uHalf, 0.0, 1.0); }`, /* glsl */ `
    varying vec4 vD; varying vec2 vQ; float ln(float d, float h) { return clamp((h - abs(d)) * uPx + 0.5, 0.0, 1.0); }
    void main() { float r = length(vQ), full = clamp((vD.z - r) * uPx + 0.5, 0.0, 1.0), dark = clamp((vD.z + 2.5 - r) * uPx + 0.5, 0.0, 1.0); float on = max(vD.w - 1.0, 0.0), k = min(vD.w, 1.0);
      float br = ln(r - vD.z - 5.0, 0.75) * on, gap = clamp((vD.z + 8.0 * on + 2.5 * (1.0 - on) - r) * uPx + 0.5, 0.0, 1.0); vec3 col = mix(${NIGHT}, ${PAPER}, max(full, br)); float a = max(dark, gap) * k; if (a < 0.01) discard; gl_FragColor = vec4(col, a); }`, 3);

  function light(K) {
    // (going down the page, the light goes once round all of them, and stays)
    const px = K.hh * K.s, dt = K.dt, cx = K.c.x * K.hh, cy = K.c.y * K.hh, rim = RIM * px * D, H = clamp((K.p - 0.05) / 0.4, 0, 1) * 1.24;
    all = damp(all, sel ? 0 : 1, sel ? 12 : 5, dt); key.forEach((q) => { q.lit = H > 0 ? smooth(q.o, q.o + 0.05, H) : 0; q.beam = H > 0 ? q.lit * (1 - smooth(q.o + 0.07, q.o + 0.2, H)) : 0; });
    // (now and then, anywhere: a little light sets out from a discipline to a sector it moves)
    if (!K.reduced && K.inT > 0.7 && K.p < 0.06) { pulse -= dt; if (pulse < 0) { pulse = sel ? 0.7 : 0.24; const l = link[Math.floor(Math.random() * LINK.length)]; if (l.i < 0.02 && l.p < 0) { l.p = 0; } } }
    LINK.forEach((l, n) => {
      const s = link[n], b = bead[l.i], q = key[l.j], on = sel ? (sel.kind === 's' ? l.j === sel.i : l.i === sel.i) : false, ready = !on ? 0 : sel.kind === 's' ? smooth(0.42, 0.07, b.off) : 1, go = Math.max(ready, q.beam), w = q.h * 0.94;
      s.i = damp(s.i, go, go > s.i ? 16 : 7, dt); if (s.p >= 0) { s.p += dt * 1.1; if (s.p > 1) { s.p = -1; q.hit = 1; } }
      s.f = s.i > 0.03 ? Math.min(1.2, s.f + dt * 3.2) : 0;
      const o = n * 2, o4 = n * 4, r = rim + 1.5, c = Math.cos(q.a), y = Math.sin(q.a); ray.aA.array[o] = b.x; ray.aA.array[o + 1] = b.y; ray.aB.array.set([cx + c * r, cy + y * r, c, y], o4); ray.aW.array[o] = w * rim * 0.9; ray.aW.array[o + 1] = q.lit > 0.5 ? 1 : sel?.kind === 's' ? -46 : 70;
      const run = s.p >= 0 && s.i < 0.03; ray.aI.array[o4] = run ? 0.9 : s.i; ray.aI.array[o4 + 1] = run ? s.p : s.f; ray.aI.array[o4 + 2] = run ? 1 : 0; ray.aI.array[o4 + 3] = n;
    });
    key.forEach((q, j) => {
      const mine = BY[j], got = mine.reduce((x, n) => x + (link[n].f > 0.85 ? Math.min(1, link[n].i * 1.04) : 0), 0) / mine.length, on = sel?.kind === 's' && sel.i === j, t = Math.max(q.lit * all, sel?.kind === 'd' ? Math.min(1, got * mine.length) : on ? Math.max(0.3, got) : got); if (on && got > 0.97 && !q.lock) { q.lock = true; push(Math.cos(q.a) * RIM * K.s + K.c.x, Math.sin(q.a) * RIM * K.s + K.c.y, 0.5); } else if (got < 0.5) q.lock = false; q.hit = Math.max(0, q.hit - dt * 2.2);
      q.i = damp(q.i, t, t > q.i ? 18 : 10, dt); q.pl = damp(q.pl, q.lit * all, 18, dt); const o = j * 4; plate.aK.array[o] = q.a; plate.aK.array[o + 1] = q.pl * smooth(0.5, 0.8, K.inT); plate.aK.array[o + 2] = rim; plate.aK.array[o + 3] = rim + 13 + q.len * (q.sc || 1) + 16; plate.aH.array[j] = q.h;
      const cls = q.pl > 0.5 ? 'is-lit' : q.i > 0.55 ? 'is-bright' : q.hit > 0.4 ? 'is-hit' : ''; if (cls !== q.was) { nameOf[j].classList.remove('is-lit', 'is-hit', 'is-bright'); if (cls) nameOf[j].classList.add(cls); q.was = cls; }
    });
    DISC.forEach((d, i) => { const b = bead[i], me = sel && (sel.kind === 'd' ? sel.i === i : BY[sel.i].some((n) => LINK[n].i === i)), o = i * 4, size = (3 + 1.75 * Math.sqrt(d.to.length)) * (0.72 + 0.28 * b.d) * (px / 398); b.on = damp(b.on, me ? 1 : 0, 10, dt); disc.aD.array[o] = b.x; disc.aD.array[o + 1] = b.y; disc.aD.array[o + 2] = size * smooth(0.35, 0.6, K.inT) * (b.z > 3 ? 0 : 1); disc.aD.array[o + 3] = ((sel && !me ? 0.45 : 1) + b.on) * (1 - smooth(0.28, 0.58, K.enter)); });
    [ray, plate, disc].forEach((g) => Object.values(g).forEach((a) => { a.needsUpdate = true; }));
  }

  // ---- the disciplines' names beside them
  let look2 = 0;
  function apart(K) {
    const put = [], rim = RIM * K.hh * K.s - 6;
    [...bead.keys()].sort((x, y) => DISC[y].to.length - DISC[x].to.length).forEach((i) => { const b = bead[i], [w, h] = wide[i], far = 11 + 3 + 1.75 * Math.sqrt(DISC[i].to.length), x = b.x + (b.lx || 0) * (far + w / 2), y = b.y + (b.ly || 0) * (far + h / 2); b.hide = Math.hypot(Math.abs(x) + w / 2, y) > rim || Math.abs(y) > K.hh - 60 || put.some((q) => Math.abs(q[0] - x) < (q[2] + w) / 2 + 2 && Math.abs(q[1] - y) < (q[3] + h) / 2 - 3) || bead.some((q, n) => n !== i && Math.abs(q.x - x) < w / 2 + 4 && Math.abs(q.y - y) < h / 2); if (!b.hide) put.push([x, y, w, h]); });
  }
  function label(K, G) {
    look2 -= K.dt; if (look2 < 0 && !sel) { look2 = 0.12; apart(K); }
    const cx = K.c.x * K.hh, cy = K.c.y * K.hh, ks = sel?.kind === 's' ? [...BY[sel.i]].sort((x, y) => DISC[LINK[x].i].k - DISC[LINK[y].i].k) : [], quiet = smooth(0.55, 0.8, K.inT) * Math.max(1 - smooth(0.02, 0.1, K.p), sel ? smooth(0.7, 0.95, G) : 0), set = [];
    DISC.forEach((d, i) => {
      const b = bead[i], m = ks.findIndex((n) => LINK[n].i === i), mine = m >= 0 || (sel?.kind === 'd' && sel.i === i); let ux = b.x - cx, uy = b.y - cy; const r = Math.hypot(ux, uy) || 1; ux /= r; uy /= r; let sx = ux, sy = uy; const far = (m >= 0 ? 17 : 11) + (3 + 1.75 * Math.sqrt(d.to.length)), [w, h] = m >= 0 && b.box ? b.box : wide[i];
      if (m >= 0) { const same = ks.filter((n) => DISC[LINK[n].i].k === d.k), c = same.findIndex((n) => LINK[n].i === i), mid = (same.length - 1) / 2, sg = same.length > 1 ? Math.sign(mid - c) : m % 2 ? -1 : 1; if (!sg) { sx = -ux; sy = -uy; } else { sx = -uy * sg; sy = ux * sg; } }
      b.lx = b.lx === undefined ? sx : damp(b.lx, sx, 12, K.dt); b.ly = b.ly === undefined ? sy : damp(b.ly, sy, 12, K.dt);
      const ready = m >= 0 ? smooth(0.55, 0.15, b.off) : 1, free = !sel && !b.hide && G < 0.5 ? 0.72 * (1 - smooth(0.1, 0.55, ux * U.uSun.value.x + uy * U.uSun.value.y)) : 0; b.nm = damp(b.nm, mine ? ready : free, mine ? 14 : 6, K.dt);
      const o = b.nm * quiet, q = { e: discOf[i], b, o, w, h, x: b.x + b.lx * (far + w / 2), y: b.y + b.ly * (far + h / 2), m, sy: Math.sign(sy) || 1 }; if (mine) set.push(q); b.tag = q;
    });
    // (those in one another's way, or over a disc, move off up or down; and none reaches out over the sectors' names)
    const rim = RIM * K.hh * K.s * D + 7, over = (q, x, y) => Math.max(0, Math.hypot(Math.abs(x - cx) + q.w / 2, Math.abs(y - cy) + q.h / 2) - rim);
    for (let go = 0; go < 12; go++) set.forEach((q, n) => {
      const ex = q.x - cx, ey = q.y - cy, past = over(q, q.x, q.y); if (past > 0) { const r = Math.hypot(ex, ey) || 1; q.x -= (ex / r) * past; q.y -= (ey / r) * past; }
      set.forEach((t, k) => { if (k <= n) return; const dx = (q.w + t.w) / 2 + 5 - Math.abs(q.x - t.x), dy = (q.h + t.h) / 2 + 4 - Math.abs(q.y - t.y); if (dx <= 0 || dy <= 0) return; const s = q.y >= t.y ? 1 : -1; q.y += (s * dy) / 2; t.y -= (s * dy) / 2; });
      set.forEach((t) => { const R = 12 + 1.75 * Math.sqrt(DISC[bead.indexOf(t.b)].to.length), dx = q.w / 2 + R, dy = q.h / 2 + R; if (Math.abs(q.x - t.b.x) >= dx || Math.abs(q.y - t.b.y) >= dy) return; let best = 1e9, X = q.x, Y = q.y; [[t.b.x + dx, q.y], [t.b.x - dx, q.y], [q.x, t.b.y + dy], [q.x, t.b.y - dy]].forEach(([x, y]) => { const c = Math.abs(x - q.x) + Math.abs(y - q.y) + 6 * over(q, x, y); if (c < best) { best = c; X = x; Y = y; } }); q.x = X; q.y = Y; });
    });
    bead.forEach((b) => {
      const q = b.tag, dx = q.x - b.x, dy = q.y - b.y, k = b.nm < 0.05 ? 1 : 1 - Math.exp(-16 * K.dt); b.ox = b.ox === undefined ? dx : lerp(b.ox, dx, k); b.oy = b.oy === undefined ? dy : lerp(b.oy, dy, k);
      const X = clamp(b.x + b.ox, q.w / 2 + 10 - K.W / 2, K.W / 2 - q.w / 2 - 10), Y = clamp(b.y + b.oy, q.h / 2 + 10 - K.hh, K.hh - q.h / 2 - (Math.abs(X) < lid[0] + q.w / 2 ? lid[1] : 10)); q.X = X; q.Y = Y; q.e.style.opacity = q.o < 0.02 ? 0 : q.o.toFixed(2); if (q.o >= 0.02) q.e.style.transform = `translate(${(K.W / 2 + X - q.w / 2).toFixed(1)}px, ${(K.H / 2 - Y - q.h / 2).toFixed(1)}px)`;
    });
  }

  const K = kit({ ...dom, foot: ghost, tip: document.createElement('p'), card: Object.assign(document.createElement('div'), { innerHTML: '<b></b><span></span>' }), nums: document.createElement('div') }, {
    change: [0.02, 0.44], enter: [0.44, 0.98], open: 3.4,
    size(K) { K.c.x = 0; K.c.y = -0.012; K.s = K.s0 = clamp((K.W / 2 - 205) / (RIM * K.hh), 0.42, 1.03); box.style.setProperty('--orb', `${(K.hh * K.s0).toFixed(1)}px`); lay(K); fitWord(); },
    tapped(K) { if (!grip || grip.far > 6) return; push(grip.x / K.hh, grip.y / K.hh, 1); const u = reading ? { kind: 's', i: 0 } : under(K, grip.x, grip.y); if (u) open(u.kind, u.i); },
    step(K) {
      const G = smooth(0.02, 0.44, K.p); D = 4 / Math.max(4 - 6.4 * K.enter ** 1.5, 0.1); K.s = K.s0 * lerp(1, 0.5, G); K.c.y = -0.012 - 0.024 * G;
      since += K.dt; box.classList.toggle('is-whole', K.p > 0.3); look(K); place(K, G); orbits(K, G); light(K); label(K, G);
      U.uRes.value.set(K.W * K.dpr, K.H * K.dpr); U.uHalf.value.set(K.W / 2, K.H / 2); U.uHH.value = K.hh * K.dpr; U.uS.value = K.s; U.uC.value.set(K.c.x, K.c.y); U.uCell.value = Math.max(1, Math.round(K.dpr * 1.05)); U.uPx.value = K.dpr; U.uTime.value = K.t; U.uWave.value += K.dt;
      U.uMs.value.set(K.ms.x, K.ms.y); U.uHere.value = K.here * (1 - K.enter) * (K.inside ? 1 : 0); U.uEnter.value = K.enter;
      const wv = U.uWord.value; wv.x = damp(wv.x, wordHalf[0] * K.s0 + 0.05, 10, K.dt); wv.y = damp(wv.y, wordHalf[1] * K.s0 + 0.06, 10, K.dt); wv.z = smooth(0.45, 0.7, K.inT) * (1 - smooth(0, 0.14, K.p)); const uv = U.uUnder.value; uv.x = C.offsetWidth / 2 / K.hh + 0.06; uv.y = wordHalf[1] * K.s0 + C.offsetHeight / 2 / K.hh + 0.005; uv.z = Math.min(wv.z, damp(uv.z, sel ? 0 : wv.z, 8, K.dt));
      const gone = smooth(0.0, 0.13, K.p); box.style.setProperty('--gone', gone.toFixed(3)); box.style.setProperty('--said', smooth(0.5, 0.7, K.inT).toFixed(3)); box.classList.toggle('is-away', gone > 0.98); K.say(null);
      K.renderer.render(scene, camera);
    },
  });
  K.bin.push(...K_);
  nameOf.forEach((b, j) => {
    b.addEventListener('click', () => open('s', j));
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) pick('s', j, 'keys'); }); b.addEventListener('blur', () => { if (by === 'keys') { by = 'hand'; out = 0; } });
  });
  const order = [...FAN.l, ...FAN.r].map((f) => f.j);
  dial.addEventListener('keydown', (e) => { const w = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], j = nameOf.indexOf(document.activeElement); if (!w || j < 0) return; e.preventDefault(); const to = order[(order.indexOf(j) + w + 48) % 48]; nameOf[j].tabIndex = -1; nameOf[to].tabIndex = 0; nameOf[to].focus({ focusVisible: true }); });
  tell_(); const stop = K.stop; K.stop = () => { off.abort(); stop(); box.classList.remove('is-reading'); dial.replaceChildren(); names.replaceChildren(); B.replaceChildren(); };
  K.handle.pick = (kind, i, n = 90) => { K.inside = false; pick(kind, typeof i === 'string' ? (kind === 's' ? SI[i] : DISC.findIndex((d) => d.id === i)) : i, 'keys'); for (let x = 0; x < n; x++) K.handle.go(1 / 60); };
  K.handle.rest = (n = 90) => { K.inside = false; pick(null); by = 'keys'; for (let x = 0; x < n; x++) K.handle.go(1 / 60); };
  K.handle.state = () => ({ sel, by, bead, key, rad, spin });
  K.start(); document.fonts?.ready.then(() => { lay(K); fitWord(); }); return K;
}
