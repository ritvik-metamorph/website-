// The film behind the page (26 Dec 2026). The user, of the caterpillar walking the page: "it's all right, but not that
// good… something light should keep happening in the background, so that whoever notices it sees that something very good is
// going on", scroll-triggered, changing all the way down, after the X-ray pictures they sent (refs/story/); "not basic, not
// out of context", and not a thing put on top of the page.
//
// So the page itself is the film. Behind the words, in the ground's own light, is one thing seen through, as an X-ray sees:
// on the paper it is a watermark, darker than the sheet; on the night it is light. It is made of twenty-eight lines and
// nothing else, the hero's seven orbits of four strands, and as the page is read the same lines take another order: they
// rise out of their flat orbits and close up into a case, one thread wound round and round; inside it they turn from the
// case's rounds into the veins of folded wings; the wings open and fill the screen; and at the end of the page, where it asks
// who is in the middle of becoming, it is seen whole: a butterfly of seven veins to a wing. Nothing is added, it is only
// rearranged, as METAMORPH is into MOTHER MAP, and as the firm says of a company.
//
// How: createFilm() draws it. Every curve is one function of (which wing, which vein, how far along), worked out by the
// graphics card from a dozen numbers (where the scroll is), so there is no picture swapped for another at any point. All of
// it adds up in one buffer as matter does in front of an X-ray (thickness along the ray, thin sheets denser edge-on), then
// that is printed through the page's grain in the ink the ground under it asks for. xray() puts it behind the firm on the
// homes and gives it the scroll. It is drawn only when something has changed. Handle __xray (localhost).

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the wings: seven veins each, from the root to the edge
// (the right side, in wingspans from the body's middle: x out, y up; four points a vein, the last on the wing's edge, so the
// edge is the line through the veins' ends)
const FORE = [
  [[0.030, 0.004], [0.120, 0.112], [0.225, 0.202], [0.372, 0.292]],
  [[0.030, 0.003], [0.130, 0.098], [0.262, 0.194], [0.480, 0.306]],
  [[0.030, 0.002], [0.132, 0.086], [0.272, 0.164], [0.497, 0.236]],
  [[0.030, 0.001], [0.134, 0.068], [0.280, 0.118], [0.474, 0.158]],
  [[0.030, 0.000], [0.132, 0.044], [0.270, 0.066], [0.448, 0.080]],
  [[0.030, -0.002], [0.124, 0.022], [0.246, 0.024], [0.420, 0.004]],
  [[0.030, -0.005], [0.104, -0.004], [0.220, -0.020], [0.350, -0.052]],
];
const HIND = [
  [[0.035, -0.004], [0.120, 0.008], [0.236, -0.004], [0.340, -0.040]],
  [[0.035, -0.007], [0.122, -0.018], [0.250, -0.052], [0.388, -0.124]],
  [[0.035, -0.010], [0.118, -0.036], [0.240, -0.094], [0.370, -0.206]],
  [[0.035, -0.012], [0.110, -0.050], [0.210, -0.134], [0.316, -0.270]],
  [[0.035, -0.014], [0.098, -0.060], [0.175, -0.156], [0.248, -0.308]],
  [[0.035, -0.016], [0.084, -0.062], [0.132, -0.168], [0.178, -0.318]],
  [[0.035, -0.018], [0.062, -0.060], [0.084, -0.150], [0.108, -0.284]],
];
const A0 = -0.3, A1 = 6.3, ROWS = 45, COLS = 64, LONG = 1.08; // (the table: a little past the first and last veins, and past the edge)

const spline = (p, t) => { // through four points
  const n = p.length - 1, x = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
  const g = (k) => (k < 0 ? p[0].map((v, d) => 2 * v - p[1][d]) : k > n ? p[n].map((v, d) => 2 * v - p[n - 1][d]) : p[k]);
  const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
};
function veinTable() {
  const out = new Float32Array(COLS * ROWS * 2 * 4);
  [FORE, HIND].forEach((W, h) => {
    for (let r = 0; r < ROWS; r++) {
      const a = mix(A0, A1, r / (ROWS - 1));
      // (between two veins, a vein between: each of its four points on the line through theirs)
      const pts = [0, 1, 2, 3].map((k) => {
        const line = W.map((v) => v[k]);
        if (a < 0) return line[0].map((v, d) => v + (line[0][d] - line[1][d]) * -a * 0.55);
        if (a > 6) return line[6].map((v, d) => v + (line[6][d] - line[5][d]) * (a - 6) * 0.55);
        return spline(line, a / 6);
      });
      for (let c = 0; c < COLS; c++) {
        const t = (c / (COLS - 1)) * LONG;
        let p = spline(pts, t);
        if (t > 1) { const q = spline(pts, 0.98); p = p.map((v, d) => v + ((v - q[d]) / 0.02) * (t - 1)); }
        out.set([p[0], p[1], 0, 1], (h * ROWS + r) * COLS * 4 + c * 4);
      }
    }
  });
  return out;
}

// ---------------------------------------------------------------- the body: how wide it is, down its length (three of them)
// the grain at the middle of the orbits; the body folded in the case; the butterfly's
const BODY = 96, FORMS = 4;
const girth = (u) => 0.29 * (u < 0.56 ? Math.pow(Math.max(0, 1 - Math.pow(1 - u / 0.56, 1.9)), 0.66) : Math.pow(Math.max(0, 1 - Math.pow((u - 0.56) / 0.44, 2.5)), 0.52));
function bodyTable() {
  const out = new Float32Array(BODY * FORMS * 4);
  const put = (row, f) => { for (let i = 0; i < BODY; i++) { const s = i / (BODY - 1), [y, r] = f(s); out.set([y, r, 0, 1], (row * BODY + i) * 4); } };
  const cap = (s, n = 0.5) => Math.pow(clamp(4 * s * (1 - s), 0, 1), n);
  const bump = (y, c, w) => Math.exp(-(((y - c) / w) ** 2));
  const groove = (s, a, b, n, d) => (s < a || s > b ? 1 : 1 - d * Math.pow(Math.abs(Math.cos(((s - a) / (b - a)) * Math.PI * n)), 14));
  put(0, (s) => [mix(-0.05, 0.05, s), 0.03 * cap(s)]);
  // (s from the tail to the head)
  put(1, (s) => {
    const y = mix(-0.6, 0.47, s), t = clamp((y + 0.6) / 0.86, 0, 1), up = clamp((y - 0.26) / 0.21, 0, 1);
    const r = 0.128 * Math.pow(Math.sin((Math.PI / 2) * Math.pow(t, 0.8)), 0.9) * Math.sqrt(1 - up * up) * groove(s, 0.02, 0.62, 8, 0.14);
    return [y, s < 0.004 || s > 0.996 ? 0 : r];
  });
  put(2, (s) => {
    const y = mix(-0.5, 0.312, s);
    const ab = 0.088 * Math.pow(clamp((y + 0.5) / 0.16, 0, 1), 0.55) * (1 - 0.18 * clamp((y + 0.36) / 0.3, 0, 1)) * (y < -0.02 ? 1 : 0);
    let r = Math.max(ab * groove(s, 0.03, 0.55, 8, 0.2), 0.122 * Math.sqrt(clamp(1 - ((y - 0.08) / 0.155) ** 2, 0, 1)), 0.056 * Math.sqrt(clamp(1 - ((y - 0.25) / 0.06) ** 2, 0, 1)));
    r = Math.max(r, 0.045 * bump(y, 0.2, 0.06), 0.052 * bump(y, -0.07, 0.05));
    return [y, s < 0.004 || s > 0.996 ? 0 : r];
  });
  // (the case: the strands' own girth, a hair outside them)
  put(3, (s0) => { const s = 0.5 - 0.5 * Math.cos(Math.PI * s0); return [(s - 0.5) * 1.5, girth(s) * 1.02]; });
  return out;
}

// ---------------------------------------------------------------- the card's half
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
const float TAU = 6.28318530718;
`;
const FORM = `
uniform sampler2D uVein;
uniform float uStack, uRoll, uTip, uSlant, uSpin, uScale, uCurl, uHinge, uPleat, uTall;
uniform vec4 uWay;  // how far along each of the three ways: orbit to ring, ring to ball, ball to case; and the turns a thread takes
uniform vec2 uRing; // how thick a ring's tube is, the inmost and the outmost
uniform float uFlow; // how far the threads have run round, along themselves
uniform vec3 uGyre; // the seven swung each on its own axis: how far, how far they have turned; and the threads to a strand
uniform float uFold; // 1, lying along the wall of the case
uniform vec2 uSweep;
uniform vec3 uRootF, uRootH;
uniform mat3 uR;
uniform vec4 uAt;   // the middle on the screen (px from its middle, y up), px a unit, how much nearer things grow
uniform vec2 uHalf; // half the screen, px
const float SPAN = 2.6, A0 = ${A0.toFixed(2)}, A1 = ${A1.toFixed(2)}, ROWS = ${ROWS}.0, COLS = ${COLS}.0, LONG = ${LONG};
float ease(float t) { t = clamp(t, 0., 1.); return t * t * (3. - 2. * t); }
float step2(float a, float b, float x) { return ease((x - a) / (b - a)); }
// a vein on the flat wing: a, which one (and any between two); t, how far out
vec2 vein(float hind, float a, float t) {
  float r = (a - A0) / (A1 - A0) * (ROWS - 1.), c = t / LONG * (COLS - 1.);
  return texture(uVein, vec2((c + .5) / COLS, (hind * ROWS + r + .5) / (2. * ROWS))).xy;
}
// the case's half width, from its foot (0) to its head (1): blunt above, narrower below
float girth(float u) { u = clamp(u, 0., 1.); return .29 * (u < .56 ? pow(max(1. - pow(1. - u / .56, 1.9), 0.), .66) : pow(max(1. - pow((u - .56) / .44, 2.5), 0.), .52)); }
// a place on a wing, where the wing is now: as large as it has grown, swung on its joint, curled round the body, hinged out
// from it, the sheet folded between its veins until it is pumped full
vec3 wing(vec2 p, float hind, float sd, float a, float t) {
  vec2 q = (p - (hind > .5 ? vec2(.035, -.011) : vec2(.03, 0.))) * SPAN * uScale;
  float sw = hind > .5 ? uSweep.y : uSweep.x, c = cos(sw), s = sin(sw);
  q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  float hg = uHinge * (hind > .5 ? .86 : 1.), b = hg + uCurl * q.x;
  vec2 xz = abs(uCurl) < .001 ? q.x * vec2(cos(hg), sin(hg)) : vec2(sin(b) - sin(hg), cos(hg) - cos(b)) / uCurl;
  vec3 P = vec3(xz.x, q.y, xz.y), n = vec3(-sin(b), 0., cos(b));
  P += n * uPleat * (abs(fract(a) - .5) * 2. - .5) * smoothstep(.05, .6, t) * (.6 + .4 * sin(t * 9. + a));
  P += hind > .5 ? uRootH : uRootF;
  P.xz *= mix(1., girth(P.y / uTall + .5) / .29, uFold);
  P.x *= sd;
  return P;
}
// one place on the thread: wing w (0 and 1 the forewings, right and left; 2 and 3 the hind), vein a, t along it.
// As an orbit: a circle round the body, flat, the seven one outside another, four strands to each, one for each wing. As the
// case: the same circles, risen and drawn in. As a vein: the round opens at the back and draws round to its own side, never
// leaving the wall, until it lies where the vein is.
float settled(float w, float a) { return ease(uRoll * 1.8 - .8 * ((a * 4. + w) / 27.)); }
float wound(float a) { return ease(uStack * 1.22 - .22 * (1. - a / 6.)); }
vec3 place(float w, float a, float t) {
  float hind = step(1.5, w), sd = mod(w, 2.) < .5 ? 1. : -1., k = a * 4. + w;
  float st = wound(a), e = settled(w, a), u = 1. - (k + .5) / 28.;
  if (e > .9999) return wing(vein(hind, a, t), hind, sd, a, t);
  float ro = .26 + .74 * pow(clamp(a, -.3, 6.3) / 6. + .001, .92) + (w - 1.5) * .016;
  float r = mix(ro, girth(u), step2(.34, .8, uStack)), y = (u - .5) * uTall * step2(.46, .96, uStack);
  float ph = (hind > .5 ? -.35 : .5) + TAU * (t - .5) + (uSpin * (1. - .7 * a / 6.) + a * .9) * (1. - st);
  // (on the case the strands lie aslant, one way and the other by turns, as thread is wound)
  float ys = uSlant * step2(.66, 1., st) * r * cos(ph) * (hind > .5 ? -1. : 1.);
  if (e > .0001) {
    vec3 T = wing(vein(hind, a, t), hind, sd, a, t);
    ph = mix(ph, atan(T.z, T.x * sd), e); r = mix(r, length(T.xz), e); y = mix(y + ys, T.y, e);
    return vec3(sd * r * cos(ph), y, r * sin(ph));
  }
  vec3 P = vec3(sd * r * cos(ph), 0., r * sin(ph));
  // on the way from flat to wound the orbits open like a fan, each on an axis nearly its neighbour's, round one middle, as the
  // rings of an armillary sphere do; they draw in to a ball of thread, and the ball lengthens into the case
  float tip = uTip * step2(0., .4, st) * (1. - step2(.44, .84, uStack));
  if (tip > .001) {
    float ax = .62 + .5 * sin(a * 2.2 + .4), an = tip * ((a - 3.) / 3. * 1.04 + .12), ca = cos(an), sa = sin(an);
    vec3 X = vec3(cos(ax), 0., sin(ax));
    P = P * ca + cross(X, P) * sa + X * dot(X, P) * (1. - ca);
  }
  P.y += y + ys;
  return P;
}
// where a thread is before it is a vein (29 Dec, the second round; f, which of its strand's threads, 0 to 1). All of it is one line,
// told two angles: ph, round the middle, and v, round the ring's own tube. As an orbit: a band of waves crossing, as an engraver's
// lathe cuts them on a banknote; the seven swing up, each on an axis of its own, one inside another. As a ring: every thread is a
// true circle that passes once through every other (Hopf's). As a ball: the hole has closed and each goes over both poles, wound. As the case: the ball drawn out.
float way(float s, float a) { return ease(s * 1.36 - .36 * a / 6.); }
vec3 thread(float w, float a, float t, float f) {
  float hind = step(1.5, w), sd = mod(w, 2.) < .5 ? 1. : -1., g = a / 6.;
  float s1 = way(uWay.x, a), s2 = way(uWay.y, a), s3 = way(uWay.z, 6. - a);
  float turns = mix(1., uWay.w, max(s2, s3)), waves = mix(floor(mix(6., 16., g) + .5), 1., s1);
  float ph = TAU * (fract(f * 7.236 + hind * .37 + a * .21) + turns * t);
  float v = TAU * (hind + f + a / (7. * uGyre.z) * s1) * .5 + ph * waves / turns + uFlow * mix(1. - .5 * g, 1., s1);
  float sv = sin(v), cv = cos(v);
  // the orbit, and the ring
  float ro = .25 + .75 * pow(g, .94), wide = mix(.022, .058, g);
  float q = mix(uRing.x, uRing.y, g), den = 1. / (1. - q * sv);
  float gy = uGyre.x * (1. - s1);
  vec2 A = vec2(ro + wide * mix(1., .45, gy) * sv, wide * mix(.5, 1.15, gy) * cv), B = .43 * vec2(sqrt(1. - q * q) * den, q * cv * den);
  // the ball, and the case
  float shell = mix(.84, 1., g), u = .5 + .5 * cv;
  vec2 C = .6 * shell * vec2(sv, cv), D = vec2(girth(u) * sign(sv) * mix(.93, 1.02, g), (u - .5) * uTall);
  vec2 p = mix(mix(A, B, s1), mix(C, D, s3), s2);
  vec3 P = vec3(sd * p.x * cos(ph), p.y, p.x * sin(ph));
  if (gy < .0005) return P;
  float ax = .5 + a * .83, an = gy * ((a - 3.) * .34 + (mod(a, 2.) < .5 ? 1. : -1.) * (.55 + uGyre.y * (1. - .09 * a))), ca = cos(an), sa = sin(an);
  vec3 X = vec3(cos(ax), 0., sin(ax));
  return P * ca + cross(X, P) * sa + X * dot(X, P) * (1. - ca);
}
vec4 shown(vec3 v) {
 float p = 1. / (1. - v.z * uAt.w); return vec4((uAt.xy + v.xy * uAt.z * p) / uHalf, 0., 1.); }
`;

// the lines: twenty-eight strands of many fine threads, each a soft-edged tube turned to face you; density as through a solid
// thread. When a strand becomes a vein its threads come together in it
const LINE_V = `${HEAD}${FORM}
layout(location = 0) in vec2 aL; // t, side
layout(location = 1) in vec3 aI; // wing, vein, which thread of the strand
uniform vec4 uLine; // half width of a thread; of a vein at its root and its end; how dense a vein is
uniform vec4 uMu;   // how much one thread stops; the threads to a strand; the least width, px; how much nearer ones show more
out float vD; out float vM;
vec3 at(float t, float e) { vec3 V = wing(vein(step(1.5, aI.x), aI.y, t), step(1.5, aI.x), mod(aI.x, 2.) < .5 ? 1. : -1., aI.y, t); return e > .9999 ? V : mix(thread(aI.x, aI.y, t, aI.z), V, e); }
void main() {
  float t = aL.x, d = .0016, e = settled(aI.x, aI.y);
  vec3 P0 = at(t, e), Pa = at(min(t + d, 1.), e), Pb = at(max(t - d, 0.), e), P = uR * P0, Q = uR * (Pa - Pb);
  float l3 = length(Q), l2 = length(Q.xy);
  vec2 n = vec2(-Q.y, Q.x) / max(l2, 1e-7);
  float hw = mix(uLine.x, mix(uLine.y, uLine.z, pow(t, .7)) * (1. - .5 * smoothstep(.9, 1., t)), e), px = hw * uAt.z, wide = max(px, uMu.z);
  float one = mix(uMu.x * mix(1., mix(.25, 1.6, smoothstep(-.62, .62, P.z)), uMu.w), 2. * hw * uLine.w / uMu.y, smoothstep(0., .62, e));
  vM = one * min(l3 / max(l2, l3 * .3), mix(1.6, 3., e)) * min(1., px / wide + .25);
  vD = aL.y * 1.12;
  gl_Position = shown(P);
  gl_Position.xy += n * aL.y * 1.12 * wide / uHalf;
}`;
const LINE_F = `${HEAD}
in float vD; in float vM; out vec4 o;
void main() { float d = 1. - vD * vD; if (d <= 0.) discard; o = vec4(vM * sqrt(d), 0., 0., 1.); }`;
// the disciplines, twenty-eight, each riding a thread of its strand; they stay behind when the threads go in to be wings
const BEAD_V = `${HEAD}${FORM}
layout(location = 0) in vec2 aQ; layout(location = 1) in vec2 aI;
uniform vec3 uBead; // half width (units), how much it stops, how far round
out vec2 vQ; out float vM;
void main() {
  float e = settled(aI.x, aI.y), t = fract(aI.y * .382 + aI.x * .25 + uBead.z * (1. - .06 * aI.y));
  vec3 P = uR * thread(aI.x, aI.y, t, 0.);
  vQ = aQ; vM = uBead.y * (1. - smoothstep(0., .35, e)) * mix(.45, 1.2, smoothstep(-.6, .6, P.z));
  gl_Position = shown(P); gl_Position.xy += aQ * max(uBead.x * uAt.z, 2.4) / uHalf;
}`;
const BEAD_F = `${HEAD}
in vec2 vQ; in float vM; out vec4 o; void main() { float d = 1. - dot(vQ, vQ); if (d <= 0.) discard; o = vec4(vM * sqrt(d), 0., 0., 1.); }`;

// the sheet between them: a film over the orbits, the case's wall, the wing. Thin, so what it stops grows as it turns edge-on
const SHEET_V = `${HEAD}${FORM}
layout(location = 0) in vec3 aS; // wing, vein, t
out vec3 vN; out vec2 vU; out float vE, vS;
void main() {
  float w = aS.x, a = aS.y, t = aS.z;
  vec3 P = place(w, a, min(t, 1.));
  if (t > 1.) P += (P - place(w, a, .97)) / .03 * (t - 1.) * settled(w, a);
  float da = a > 6. ? -.02 : .02, dt = t > .98 ? -.008 : .008;
  vec3 X = place(w, a + da, min(t, 1.)) - place(w, a, min(t, 1.)), Y = place(w, a, min(t, 1.) + dt) - place(w, a, min(t, 1.));
  vN = uR * cross(X, Y) / max(length(X) * length(Y), 1e-7);
  vU = vec2(t / LONG, (a - A0) / (A1 - A0)); vE = settled(w, a); vS = wound(a);
  gl_Position = shown(uR * P);
}`;
const SHEET_F = `${HEAD}
in vec3 vN; in vec2 vU; in float vE, vS; out vec4 o;
uniform sampler2D uWing; uniform vec3 uFilm; // how dense: (nothing), the case's wall, the wing
void main() {
  float nz = abs(normalize(vN + vec3(0., 0., 1e-5)).z), edge = 1. / max(nz, .17);
  float ends = smoothstep(0., .05, vU.y) * smoothstep(1., .95, vU.y);
  float d = mix(uFilm.y * ends * step(vU.x * ${LONG}, 1.), uFilm.z * texture(uWing, vU).r, vE);
  o = vec4(d * edge, 0., 0., 1.);
}`;

// the body: a solid, so what it stops is the distance through it (its far face less its near one), with a shell round it
const BODY_V = `${HEAD}
uniform sampler2D uBody; uniform vec4 uForm; uniform mat3 uR; uniform vec4 uAt; uniform vec2 uHalf; uniform float uLift;
layout(location = 0) in vec2 aB; // along, round
out vec3 vN; out float vZ;
vec2 prof(float i) { vec2 p = vec2(0.); for (int k = 0; k < 4; k++) p += uForm[k] * texelFetch(uBody, ivec2(int(i), k), 0).xy; return p; }
void main() {
  float n = ${BODY}.0 - 1., i = aB.x;
  vec2 p = prof(i), q = prof(min(i + 1., n)) - prof(max(i - 1., 0.));
  float c = cos(aB.y * 6.28318530718), s = sin(aB.y * 6.28318530718);
  vec3 P = uR * vec3(p.y * c, p.x + uLift, p.y * s);
  vN = uR * normalize(vec3(c * q.x, -q.y, s * q.x) + vec3(0., 1e-6, 0.));
  vZ = P.z;
  float w = 1. / (1. - P.z * uAt.w);
  gl_Position = vec4((uAt.xy + P.xy * uAt.z * w) / uHalf, 0., 1.);
}`;
const BODY_F = `${HEAD}
in vec3 vN; in float vZ; out vec4 o; uniform vec2 uSolid; // through it, round it
void main() { float f = gl_FrontFacing ? -1. : 1.; o = vec4(f * (vZ + 2.) * uSolid.x + uSolid.y / max(abs(vN.z), .24), 0., 0., 1.); }`;

// a hair, a feeler, a leg: threads of their own, their places given a frame at a time (js: threads())
const HAIR_V = `${HEAD}
uniform sampler2D uThread; uniform mat3 uR; uniform vec4 uAt; uniform vec2 uHalf; uniform float uLeast, uCount;
layout(location = 0) in vec3 aH; // which, along, side
out float vD; out float vM;
vec4 at(float i) { return texelFetch(uThread, ivec2(int(i), int(aH.x)), 0); }
void main() {
  float n = uCount - 1.;
  vec4 p = at(aH.y); vec3 P = uR * p.xyz, Q = uR * (at(min(aH.y + 1., n)).xyz - at(max(aH.y - 1., 0.)).xyz);
  float l2 = length(Q.xy), l3 = length(Q); vec2 m = l2 > 1e-6 ? vec2(-Q.y, Q.x) / l2 : vec2(1., 0.);
  float px = p.w * uAt.z, wide = max(px, uLeast), w = 1. / (1. - P.z * uAt.w);
  vM = 2. * p.w * min(l3 / max(l2, l3 * .25), 4.) * min(1., px / wide + .2); vD = aH.z * 1.12;
  gl_Position = vec4((uAt.xy + P.xy * uAt.z * w + m * aH.z * 1.12 * wide) / uHalf, 0., 1.);
}`;
const HAIR_F = `${HEAD}
in float vD; in float vM; out vec4 o; uniform float uDense;
void main() { float d = 1. - vD * vD; if (d <= 0.) discard; o = vec4(vM * uDense * sqrt(d), 0., 0., 1.); }`;

const FULL_V = `${HEAD}out vec2 vU; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vU = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

// a wing's own picture, made once by the card: the light its scales, veins and edge stop. Twelve marks in the edge of each,
// two between every two veins (forty-eight in all, one a sector); on each hindwing an eyespot of seven rings, the orbits
const WING_F = `${HEAD}
uniform sampler2D uVein; uniform vec2 uWho; // hind, which side
in vec2 vU; out vec4 o;
const float A0 = ${A0.toFixed(2)}, A1 = ${A1.toFixed(2)}, ROWS = ${ROWS}.0, COLS = ${COLS}.0, LONG = ${LONG};
vec2 vein(float a, float t) { float r = (a - A0) / (A1 - A0) * (ROWS - 1.), c = t / LONG * (COLS - 1.); return texture(uVein, vec2((c + .5) / COLS, (uWho.x * ROWS + r + .5) / (2. * ROWS))).xy; }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
float fbm(vec2 p) { return .5 * noise(p) + .28 * noise(p * 2.1 + 7.) + .15 * noise(p * 4.3 + 3.) + .07 * noise(p * 9.1); }
float s(float a, float b, float x) { return smoothstep(a, b, x); }
void main() {
  float hind = uWho.x, sd = uWho.y, a = mix(A0, A1, vU.y), t = vU.x * LONG, seed = hind * 17. + sd * 5.3;
  vec2 p = vein(a, t);
  float gap = length(vein(min(a + .1, A1), t) - vein(max(a - .1, A0), t)) / .2 + 1e-4;
  float dv = abs(a - clamp(floor(a + .5), 0., 6.)) * gap; // how far from the nearest vein, in wingspans
  float wob = fbm(vec2(a * 1.7 + seed, t * 3.)) - .5, fine = fbm(p * 46. + seed);
  // the scales, in rows along the veins
  float hairs = .72 + .56 * noise(vec2(a * 34. + seed, t * 7.)) * .6 + .34 * noise(vec2(a * 90., t * 22. + seed)) * .6;
  float d = .30;
  // thick at the root, along the leading edge, and in a band inside the outer edge; thin in the middle, in two windows
  d += 1.5 * exp(-t * 6.) + .5 * exp(-t * 2.6);
  float lead = hind > .5 ? .5 : 1.;
  d += lead * .5 * exp(-max(a - A0 * .5, 0.) * gap / .012) * s(.02, .2, t);
  float band = s(.78 + wob * .12, .95 + wob * .06, t);
  d += .62 * band;
  float mid = s(.26, .46, t + wob * .16) * (1. - s(.70, .86, t + wob * .14)) * s(.1, 1.1, a + wob * 1.4) * (1. - s(4.9, 6.1, a + wob * 1.4));
  d *= 1. - .78 * mid;
  float bar = exp(-pow((t - .56 - wob * .1 - .02 * sin(a * 3.14159)) / .022, 2.));
  d += .16 * bar * s(.3, 1.2, a) * (1. - s(5.4, 6.2, a));
  float line = exp(-pow((t - .75 - wob * .09 - .014 * cos(a * 6.283)) / .010, 2.));
  d *= 1. - .34 * line;
  d *= hairs * (.82 + .36 * fine);
  // the veins, fine, each a little raised at its sides
  d += .26 * exp(-pow(dv / .0021, 2.)) * (1. - .5 * t) * s(.04, .16, t);
  // the marks in the edge: the light let through, two between every two veins
  float cell = fract(a), mk = 0.;
  if (a > 0. && a < 6.) for (int i = 0; i < 2; i++) { float c = i == 0 ? .29 : .71; vec2 m = vein(floor(a) + c, .925 + .012 * float(i)); mk = max(mk, 1. - s(.0026, .0098, length((p - m) * vec2(1., .86)))); }
  d *= 1. - .74 * mk;
  // the seven orbits, on the hindwing
  if (hind > .5) {
    // (each a little off the middle of the one round it, all closing on one light)
    vec2 e = (p - vec2(.232, -.154)) / .058, to = vec2(-.62, .50);
    float in1 = 1. - s(.90, 1.16, length(e)), v = .12;
    for (int i = 1; i <= 7; i++) { float R = float(i) / 7., x = (length(e - to * (1. - R) * .42) - R * .97) / (.018 + .030 * R); v += (.42 + .5 * R * R) * exp(-x * x); }
    v += 1.1 * exp(-pow(length(e - to * .42) / .075, 2.));
    d = mix(d, v * (.82 + .36 * fine), in1);
  }
  // the edge: a fine fringe, and whole, being just out of the case
  float rim = 1. + .010 * (noise(vec2(a * 6. + seed, 2.)) - .4) + .004 * (noise(vec2(a * 46. + seed, 5.)) - .5);
  d *= 1. - s(rim - .009, rim + .010, t);
  d *= s(A0, A0 + .22, a) * (1. - s(A1 - .22, A1, a));
  o = vec4(vec3(d * .5), 1.);
}`;

// the print: what got through, in the page's grain, in the ink the ground asks for
const PRINT_F = `${HEAD}
uniform sampler2D uD, uGrain, uVeil;
uniform float uLevel[17]; // the ground's level down the screen, 0 the paper, 1 the night
uniform vec2 uPx;         // the screen, px
uniform vec4 uLamp;       // the pointer: where (px, from the top), how wide, how much
uniform vec4 uEx;         // how long it was exposed: on paper, on the night; the ink's most on paper, the light's most
uniform vec3 uGrit;       // the grain's size (px), its strength, how far the page has scrolled
uniform float uVeiled;    // how much the words hold it back
uniform float uClear;     // and how far its threads, which are sharp, are cleared from round them
uniform vec2 uPage;       // how far down the firm this sheet's top is, and how tall the firm is
in vec2 vU; out vec4 o;
float level(float y) { float x = clamp(y, 0., 1.) * 16.; int i = int(min(floor(x), 15.)); return mix(uLevel[i], uLevel[i + 1], x - float(i)); }
void main() {
  vec2 at = vec2(vU.x, 1. - vU.y) * uPx;
  float d = max(texture(uD, vU).r, 0.);
  if (d < .0015) { o = vec4(0.); return; }
  float L = level(1. - vU.y), veil = texture(uVeil, vec2(vU.x, 1. - vU.y)).r;
  float lamp = uLamp.w * exp(-dot(at - uLamp.xy, at - uLamp.xy) / (uLamp.z * uLamp.z));
  float hold = (1. - uVeiled * veil) * (1. + lamp);
  float g = texture(uGrain, (at + vec2(0., uGrit.z)) / uGrit.x / 256.).r - .5;
  // on the paper: ink, thin; on the night: light. Where one becomes the other, for a hand's breadth, both at once: the thick
  // parts still ink, the thin ones already light, so it is never lost at the line
  float night = smoothstep(.44, .54, L), paper = 1. - smoothstep(.42, .53, L), mid = 1. + .9 * exp(-pow((L - .5) / .17, 2.));
  float py = at.y + uPage.x, ends = smoothstep(30., 320., py) * smoothstep(10., 150., uPage.y - py);
  float vn = 1. - exp(-d * uEx.y * hold), vp = 1. - exp(-d * uEx.x * hold);
  vn = clamp(vn + g * uGrit.y * 2.1 * sqrt(vn) * (1. - .72 * vn), 0., 1.);
  vp = clamp(vp + g * uGrit.y * 2.4 * sqrt(vp) * (1. - .5 * vp), 0., 1.);
  vec3 lit = mix(mix(vec3(.150, .270, .450), vec3(.500, .655, .830), smoothstep(.0, .52, vn)), vec3(.955, .975, .995), smoothstep(.42, .98, vn));
  vec3 ink = mix(vec3(.340, .500, .740), vec3(.110, .215, .400), smoothstep(.05, .85, vp));
  // (where threads cross, or a bead rides, more is held back than one print can show: it is given a little more ink)
  float an = vn * min(uEx.w * mid, 1.) * night * ends, ap = vp * min(uEx.z * mid * (1. + .9 * smoothstep(1.4, 5., d)), .8) * paper * ends;
  float room = 1. - uClear * smoothstep(0., .85, veil); an *= room; ap *= room;
  o = vec4(lit * an + ink * ap * (1. - an), an + ap * (1. - an));
}`;

// the grain: fine and even, no clumps (what is left of a field of chance once its slow part is taken away)
function grainPicture(n = 256) {
  const a = new Float32Array(n * n), b = new Float32Array(n * n);
  let s = 1234567;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < a.length; i++) a[i] = (rnd() + rnd() + rnd()) / 3;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) v += a[((y + j + n) % n) * n + ((x + i + n) % n)];
    b[y * n + x] = a[y * n + x] - v / 9;
  }
  const out = new Uint8Array(n * n);
  for (let i = 0; i < b.length; i++) out[i] = clamp(Math.round(128 + b[i] * 520), 0, 255);
  return out;
}

// what it is at any moment: every number that can change (a frame is these, nothing else)
export const REST = {
  stack: 0, roll: 0, tip: 1.35, slant: 0.3, spin: 0, scale: 0.684, curl: 3.82, hinge: 1.134, pleat: 0.012, tall: 1.5, sweepF: -1.616, sweepH: -0.9,
  rootFx: 0.2375, rootFy: 0.42, rootFz: -0.111, rootHx: 0.217, rootHy: 0.34, rootHz: -0.147, fold: 1, seed: 1, pupa: 0, adult: 0, lift: 0,
  gyre: 0, swing: 0, ring: 0, tubeA: 0.4, tubeB: 0.6, ball: 0, kase: 0, turns: 3, flow: 0, ride: 0, thread: 0.0015, dense: 0.9, depth: 1, bead: 0.0085, beadD: 3, lineV: 0.0085, lineE: 0.003, muV: 20,
  filmC: 0.018, filmV: 0.1, solid: 3, shell: 0.05, wall: 0, feel: 0,
  clear: 0, yaw: 0, pitch: 0, turn: 0, x: 0.5, y: 0.5, unit: 420, near: 0.1,
  exP: 1.2, exN: 1.2, inkP: 0.2, litN: 0.5,
};

// look: another print of the same matter (js/pixels.js, About 2): { frag, set(gl, uniforms, bind), dpr }; it is given the matter with
// its smaller copies too, so it can read it as coarsely as it likes
export function createFilm(canvas, { fine = 1, small = false, look = null } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  const one = gl && gl.getExtension('EXT_color_buffer_float'); // (one channel where the card can add up in one, four where it can't)
  if (!gl || !(one || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  const program = (vs, fs) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => {
      const s = gl.createShader(t);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`xray shader: ${gl.getShaderInfoLog(s)}`);
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`xray link: ${gl.getProgramInfoLog(p)}`);
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  const P = { line: program(LINE_V, LINE_F), bead: program(BEAD_V, BEAD_F), sheet: program(SHEET_V, SHEET_F), body: program(BODY_V, BODY_F), hair: program(HAIR_V, HAIR_F), wing: program(FULL_V, WING_F), print: program(FULL_V, look ? look.frag : PRINT_F) };

  const texture = (w, h, inner, format, type, data, { linear = true, wrap = gl.CLAMP_TO_EDGE, wrapT } = {}) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, data);
    [[gl.TEXTURE_MIN_FILTER, linear ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_MAG_FILTER, linear ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrapT || wrap]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    return t;
  };
  const tVein = texture(COLS, ROWS * 2, gl.RGBA16F, gl.RGBA, gl.FLOAT, veinTable());
  const tBody = texture(BODY, FORMS, gl.RGBA16F, gl.RGBA, gl.FLOAT, bodyTable(), { linear: false });
  const tGrain = texture(256, 256, gl.R8, gl.RED, gl.UNSIGNED_BYTE, grainPicture(), { wrap: gl.REPEAT });
  const VW = 64, VH = 36, tVeil = texture(VW, VH, gl.R8, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(VW * VH));

  const mesh = (data, size, index) => {
    const vao = gl.createVertexArray(), b = gl.createBuffer(), i = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: index.length };
  };
  // the twenty-eight strands, each of STR threads: one thread's strip, drawn again for every one of them
  // (as many points to a thread as its curves need; fewer on a phone, as cells, and on a machine that is falling behind)
  const LK = small || look ? 150 : 210, STR = small ? 5 : 9;
  const many = (data, size, index, each, eachSize) => {
    const m = mesh(data, size, index), b = gl.createBuffer();
    gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(each), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, eachSize, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    gl.bindVertexArray(null);
    return { ...m, times: each.length / eachSize };
  };
  const strands = (LK) => {
    const d = [], ix = [], each = [];
    for (let i = 0; i < LK; i++) { d.push(i / (LK - 1), -1, i / (LK - 1), 1); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
    for (let f = 0; f < STR; f++) for (let w = 0; w < 4; w++) for (let a = 0; a < 7; a++) each.push(w, a, f / STR);
    return many(d, 2, ix, each, 3);
  };
  const lines = strands(LK), lean = LK > 150 ? strands(150) : lines;
  const beads = many([-1, -1, 1, -1, -1, 1, 1, 1], 2, [0, 1, 2, 2, 1, 3], [0, 1, 2, 3].flatMap((w) => [0, 1, 2, 3, 4, 5, 6].flatMap((a) => [w, a])), 2);
  // the four sheets
  const SA = small ? 27 : 45, ST = small ? 40 : 60;
  const sheets = [0, 1, 2, 3].map((w) => {
    const d = [], ix = [];
    for (let j = 0; j < SA; j++) for (let i = 0; i < ST; i++) { d.push(w, mix(A0, A1, j / (SA - 1)), (i / (ST - 1)) * LONG * 0.999); if (i && j) { const k = j * ST + i; ix.push(k - ST - 1, k - ST, k, k, k - 1, k - ST - 1); } }
    return mesh(d, 3, ix);
  });
  const body = (() => {
    const N = 40, d = [], ix = [];
    for (let i = 0; i < BODY; i++) for (let j = 0; j <= N; j++) { d.push(i, j / N); if (i && j) { const k = i * (N + 1) + j; ix.push(k - N - 2, k - N - 1, k, k, k - 1, k - N - 2); } }
    return mesh(d, 2, ix);
  })();
  // the threads of its own: feelers, legs, the curled tongue, and the hair on its shoulders
  const TK = 24, THREADS = 9 + (small ? 90 : 190), threadData = new Float32Array(TK * THREADS * 4);
  const tThread = texture(TK, THREADS, gl.RGBA16F, gl.RGBA, gl.FLOAT, null, { linear: false });
  const threads = (() => {
    const d = [], ix = [];
    for (let h = 0; h < THREADS; h++) { const o = d.length / 3; for (let i = 0; i < TK; i++) { d.push(h, i, -1, h, i, 1); if (i) { const k = o + i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } } }
    return mesh(d, 3, ix);
  })();
  const empty = gl.createVertexArray();

  // the wings' four pictures
  const WS = small ? 512 : 1024;
  const tWing = [0, 1, 2, 3].map((w) => {
    const t = texture(WS, WS, gl.R8, gl.RED, gl.UNSIGNED_BYTE, null), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, WS, WS);
    gl.disable(gl.BLEND);
    gl.useProgram(P.wing.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tVein); gl.uniform1i(P.wing.u.uVein, 0);
    gl.uniform2f(P.wing.u.uWho, w > 1 ? 1 : 0, w % 2 ? -1 : 1);
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.deleteFramebuffer(f);
    return t;
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  let most = 1.5, dprNow = 1; // (the threads are fine, so their matter is added up at up to a point and a half; the wings, soft, at a point)
  let W = 0, H = 0, cw = 0, ch = 0, dw = 0, dh = 0, tD = null, fD = null;
  function size(w, h, dpr = 1) {
    // (the matter is added up at a point to a point at most, it is soft; the grain is printed finer)
    const k = Math.min(dpr, look ? look.dpr : small ? 1.5 : 1.75) * fine, m = Math.min(most, k) * (small ? 0.8 : 1);
    dprNow = dpr;
    if (w === W && h === H && dw === Math.round(w * m) && cw === Math.round(w * k) && ch === Math.round((look?.high() || h) * k)) return;
    W = w; H = h; cw = canvas.width = Math.round(w * k); ch = canvas.height = Math.round((look?.high() || h) * k);
    dw = Math.round(w * m); dh = Math.round(h * m);
    if (tD) { gl.deleteTexture(tD); gl.deleteFramebuffer(fD); }
    tD = one ? texture(dw, dh, gl.R16F, gl.RED, gl.HALF_FLOAT, null) : texture(dw, dh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null);
    fD = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fD);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tD, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // feelers, legs, tongue and hair where the body is now: folded down its front in the case, out in the open butterfly
  const seeds = Array.from({ length: THREADS }, (_, i) => { const r = (n) => { const v = Math.sin((i + 1) * n) * 43758.5453; return v - Math.floor(v); }; return [r(12.9), r(78.2), r(37.7), r(93.1), r(51.3)]; });
  function setThreads(s) {
    const open = clamp(s.adult, 0, 1), away = 1 - clamp(open * 2.2, 0, 1), y0 = s.lift, q = threadData;
    const put = (h, i, x, y, z, w) => { const k = (h * TK + i) * 4; q[k] = x; q[k + 1] = y; q[k + 2] = z; q[k + 3] = w; };
    let h = 0;
    for (const sd of [1, -1]) { // the feelers, clubbed
      for (let i = 0; i < TK; i++) {
        const t = i / (TK - 1);
        const ay = 0.5 - 0.86 * t, ax = sd * (0.028 + 0.03 * Math.sin(t * 2.6)), az = 0.9 * girth(ay / 1.5 + 0.5);
        const bx = sd * (0.022 + 0.30 * Math.pow(t, 1.15)), by = 0.28 + 0.41 * t - 0.05 * t * t, bz = 0.05 + 0.03 * t;
        put(h, i, mix(ax, bx, open), mix(ay, by, open) + y0, mix(az, bz, open), (0.0052 + 0.0125 * Math.exp(-(((t - 0.93) / 0.07) ** 2)) - 0.0012 * t) * (t > 0.995 ? 0.2 : 1));
      }
      h++;
    }
    for (const sd of [1, -1]) for (let l = 0; l < 3; l++) { // the legs
      for (let i = 0; i < TK; i++) {
        const t = i / (TK - 1), kn = t < 0.5 ? t * 2 : 1, f2 = t < 0.5 ? 0 : t * 2 - 1;
        const ay = 0.34 - 0.08 * l - 0.44 * t, ax = sd * (0.012 + 0.014 * l), az = 0.86 * girth(ay / 1.5 + 0.5);
        const dir = [0.95, 0.15, -0.75][l];
        const bx = sd * (0.06 + 0.12 * kn + 0.03 * f2), by = 0.10 - 0.05 * l + 0.10 * kn * dir + 0.12 * f2 * (dir - 0.35), bz = 0.1 - 0.05 * t;
        put(h, i, mix(ax, bx, open), mix(ay, by, open) + y0, mix(az, bz, open), mix(0.0065, 0.0022, t) * away);
      }
      h++;
    }
    for (let i = 0; i < TK; i++) { // the tongue, a coil of its own
      const t = i / (TK - 1), a = t * 11, r = 0.036 * (1 - 0.8 * t);
      put(h, i, 0, mix(0.44 - 0.5 * t, 0.235 + r * Math.sin(a), open) + y0, mix(0.2, 0.09 + r * Math.cos(a), open), 0.0036 * away);
    }
    h++;
    for (; h < THREADS; h++) { // the hair on the shoulders and down the body, combed back
      const [r1, r2, r3, r4, r5] = seeds[h], tail = r5 < 0.3;
      const y = tail ? mix(-0.46, -0.06, r1) : mix(-0.03, 0.2, r1), th = r2 * TAU;
      const rad = (tail ? 0.078 : 0.116 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.08) / 0.16) ** 2))) * 0.94, L = (tail ? 0.045 : 0.085) * (0.5 + r3);
      for (let i = 0; i < TK; i++) {
        const t = i / (TK - 1), o = rad + L * (0.62 * t - 0.18 * t * t);
        put(h, i, Math.cos(th) * o, y - L * 0.9 * t * t - L * 0.2 * t + y0, Math.sin(th) * o, 0.0019 * (1 - 0.75 * t) * (0.6 + 0.6 * r4));
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, tThread);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TK, THREADS, gl.RGBA, gl.FLOAT, threadData);
  }

  const rot = new Float32Array(9);
  function view(s) {
    // (turned about its own length first, then tipped, then swung on the screen)
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), cp = Math.cos(s.pitch), sp = Math.sin(s.pitch), cr = Math.cos(s.turn), sr = Math.sin(s.turn);
    const m = [[cy, 0, sy], [sp * sy, cp, -sp * cy], [-cp * sy, sp, cp * cy]];
    const r = [m[0].map((v, i) => cr * v - sr * m[1][i]), m[0].map((v, i) => sr * v + cr * m[1][i]), m[2]];
    for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) rot[c * 3 + k] = r[k][c];
  }
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };

  // one frame: s, the numbers of REST; levels, the ground's level at 17 places down the screen; lamp, the pointer
  // (same: nothing behind has moved since the last, only its print is made again)
  function draw(s, { levels, lamp = null, veil = 0, grain = 1.25, grit = 1, scroll = 0, page = [1e4, 1e6], same = false } = {}) {
    if (!W) return;
    if (!same) { const fit = s.roll < 1 ? 1.5 : 1; if (fit !== most) { most = fit; size(W, H, dprNow); } matter(s); }
    print(s, { levels, lamp, veil, grain, grit, scroll, page });
  }
  function matter(s) {
    view(s);
    const at = [(s.x - 0.5) * W, (0.5 - s.y) * H, s.unit, s.near];
    const common = (u) => { gl.uniformMatrix3fv(u.uR, false, rot); gl.uniform4f(u.uAt, ...at); gl.uniform2f(u.uHalf, W / 2, H / 2); };
    const form = (u) => {
      common(u);
      bind(0, tVein); gl.uniform1i(u.uVein, 0);
      gl.uniform1f(u.uStack, s.stack); gl.uniform1f(u.uTip, s.tip); gl.uniform1f(u.uSlant, s.slant); gl.uniform1f(u.uRoll, s.roll); gl.uniform1f(u.uSpin, s.spin); gl.uniform1f(u.uScale, s.scale);
      gl.uniform1f(u.uCurl, s.curl); gl.uniform1f(u.uHinge, s.hinge); gl.uniform1f(u.uPleat, s.pleat); gl.uniform1f(u.uTall, s.tall);
      gl.uniform2f(u.uSweep, s.sweepF, s.sweepH); gl.uniform3f(u.uRootF, s.rootFx, s.rootFy, s.rootFz); gl.uniform3f(u.uRootH, s.rootHx, s.rootHy, s.rootHz); gl.uniform1f(u.uFold, s.fold);
      gl.uniform4f(u.uWay, s.ring, s.ball, s.kase, s.turns); gl.uniform1f(u.uFlow, s.flow); gl.uniform3f(u.uGyre, s.gyre, s.swing, STR); gl.uniform2f(u.uRing, s.tubeA, s.tubeB);
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, fD);
    gl.viewport(0, 0, dw, dh);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    // the sheets
    gl.useProgram(P.sheet.p); form(P.sheet.u);
    gl.uniform3f(P.sheet.u.uFilm, 0, s.filmC, s.filmV * 2 * Math.pow(0.6 / Math.max(0.2, s.scale), 0.9) * 1.6);
    gl.uniform1i(P.sheet.u.uWing, 1);
    if (s.filmC > 0.0005 || s.roll > 0) sheets.forEach((m, w) => { bind(1, tWing[w]); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); });
    // the lines
    gl.useProgram(P.line.p); form(P.line.u);
    gl.uniform4f(P.line.u.uLine, s.thread, s.lineV, s.lineE, s.muV);
    // (once it is all wings a strand's threads lie on one another: one is drawn for them all)
    const str = s.roll < 1 ? STR : 1;
    gl.uniform4f(P.line.u.uMu, s.dense, str, 0.75 * W / dw, s.depth);
    const l = fine < 1 ? lean : lines;
    gl.bindVertexArray(l.vao); gl.drawElementsInstanced(gl.TRIANGLES, l.n, gl.UNSIGNED_SHORT, 0, 28 * str);
    if (s.beadD > 0 && s.roll < 1) {
      gl.useProgram(P.bead.p); form(P.bead.u);
      gl.uniform3f(P.bead.u.uBead, s.bead, s.beadD, s.ride);
      gl.bindVertexArray(beads.vao); gl.drawElementsInstanced(gl.TRIANGLES, beads.n, gl.UNSIGNED_SHORT, 0, beads.times);
    }
    // the body
    if (s.solid + s.shell > 0) {
      gl.useProgram(P.body.p); common(P.body.u);
      bind(0, tBody); gl.uniform1i(P.body.u.uBody, 0);
      gl.uniform4f(P.body.u.uForm, s.seed, s.pupa, s.adult, 0); gl.uniform1f(P.body.u.uLift, s.lift);
      gl.uniform2f(P.body.u.uSolid, s.solid, s.shell);
      gl.bindVertexArray(body.vao); gl.drawElements(gl.TRIANGLES, body.n, gl.UNSIGNED_SHORT, 0);
      if (s.wall > 0.001) {
        gl.uniform4f(P.body.u.uForm, 0, 0, 0, 1); gl.uniform1f(P.body.u.uLift, 0); gl.uniform2f(P.body.u.uSolid, 0, s.wall);
        gl.drawElements(gl.TRIANGLES, body.n, gl.UNSIGNED_SHORT, 0);
      }
    }
    if (s.feel > 0.002) {
      gl.activeTexture(gl.TEXTURE0); setThreads(s);
      gl.useProgram(P.hair.p); common(P.hair.u);
      bind(0, tThread); gl.uniform1i(P.hair.u.uThread, 0);
      gl.uniform1f(P.hair.u.uLeast, 0.7); gl.uniform1f(P.hair.u.uCount, TK); gl.uniform1f(P.hair.u.uDense, 34 * s.feel);
      const own = 9 * (TK - 1) * 6, hair = Math.round((THREADS - 9) * clamp(s.adult, 0, 1)) * (TK - 1) * 6;
      gl.bindVertexArray(threads.vao); gl.drawElements(gl.TRIANGLES, own + hair, gl.UNSIGNED_SHORT, 0);
    }
    if (look) { gl.bindTexture(gl.TEXTURE_2D, tD); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D); }
  }
  function print(s, { levels, lamp, veil, grain, grit, scroll, page }) {
    // the print
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cw, ch);
    gl.disable(gl.BLEND);
    gl.useProgram(P.print.p);
    const u = P.print.u;
    bind(0, tD); gl.uniform1i(u.uD, 0); bind(1, tGrain); gl.uniform1i(u.uGrain, 1); bind(2, tVeil); gl.uniform1i(u.uVeil, 2);
    gl.uniform1fv(u.uLevel, levels); gl.uniform2f(u.uPx, W, H);
    gl.uniform4f(u.uLamp, lamp ? lamp.x : 0, lamp ? lamp.y : 0, lamp ? lamp.r : 1, lamp ? lamp.k : 0);
    gl.uniform4f(u.uEx, s.exP, s.exN, s.inkP, s.litN);
    gl.uniform3f(u.uGrit, grain, grit, scroll % (256 * grain)); gl.uniform1f(u.uVeiled, veil); gl.uniform1f(u.uClear, s.clear); gl.uniform2f(u.uPage, page[0], page[1]);
    look?.set(gl, u, bind, { W, H, dw, y0: page[0] });
    gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }
  // where the words are, small and soft (0 none, 255 words)
  function setVeil(data) { bind(2, tVeil); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, VW, VH, gl.RED, gl.UNSIGNED_BYTE, data); }
  return { gl, size, draw, setVeil, veilSize: [VW, VH], fineness(v) { fine = v; } };
}

// ---------------------------------------------------------------- behind the page (the homes, from under the hero to the foot)
//
// The page is read top to bottom; at each place down it, the thing behind is one of these. [the part, how far down it is the
// middle of the screen, what it is there]; what a line does not say stays as it was. x, y: where its middle is on the screen;
// u: how large (a unit, in screens; the case is a unit and a half tall, the butterfly two and a half across); ink: how much
// it darkens the paper; lit: how much it lights the night.
// (29 Dec, the second round; the user: "when it turns into the butterfly it is great, but what is before it, made of the circular
// things, is not that crazy") go: how far the threads have come before they are wings: 0 the seven orbits, engraved flat in the
// paper; 1 swung up, each on an axis of its own, one inside another; 2 one ring of threads; 3 a ball; 4 the case. spin: how far
// it has all turned
const FLAT = { go: 0, roll: 0, open: 0, yaw: 0, pitch: 1.36, turn: -0.1, spin: 0 };
// (29 Dec: the words stand on the middle of the page now, so the thing behind them does too, larger than they are, and as even
// on both sides as they are; before, it stood in the room words on the left edge left it)
const SCORE = {
  wide: [
    // the hero's orbits, still there under the paper once the hero has gone: a rosette with the name on its middle
    ['about', -0.12, { ...FLAT, x: 0.5, y: 0.5, u: 1.3, ink: 0, lit: 0.5, mass: 0.2 }],
    ['about', 0.2, { u: 1.16, spin: 0.15, ink: 0.19 }],
    ['about', 0.42, { go: 0.06, pitch: 1.24, u: 1.06, spin: 0.25 }],
    // it lifts off the paper
    ['about', 0.86, { go: 0.74, pitch: 0.92, yaw: 0.08, u: 0.86, spin: 0.5 }],
    // what stays with humankind: the seven turning, each on its own axis, one passing through another
    ['story', 0.063, { go: 1, pitch: 0.7, yaw: 0.14, turn: -0.06, u: 0.74, spin: 0.8, ink: 0.18 }],
    ['story', 0.16, { go: 1, pitch: 0.6, yaw: 0.2, u: 0.72, spin: 1.7 }],
    ['story', 0.25, { go: 1.12, pitch: 0.74, yaw: 0.24, u: 0.76, spin: 2.3 }],
    // "go deeper": they open into one ring of threads, it tips until you look down it, and you go in
    ['story', 0.345, { go: 1.9, pitch: 1.1, turn: 0, u: 0.9, spin: 2.7, ink: 0.19 }],
    ['story', 0.4, { go: 2, pitch: 1.42, u: 1.2, spin: 2.9 }],
    ['story', 0.47, { go: 2, pitch: 1.5, u: 2.05, spin: 3.2 }],
    ['story', 0.555, { go: 2.04, pitch: 1.46, u: 1.98, spin: 3.5 }],
    // it closes behind you: a ball, each thread over both its poles
    ['story', 0.642, { go: 2.96, pitch: 0.5, yaw: 0.27, u: 0.94, spin: 4, ink: 0.18 }],
    ['story', 0.71, { go: 3.05, pitch: 0.4, u: 0.92, spin: 4.3 }],
    // and is drawn out, thread by thread, into a case
    ['story', 0.86, { go: 3.55, pitch: 0.32, yaw: 0.3, u: 0.9, spin: 4.7 }],
    ['stages', 0.3, { go: 4, pitch: 0.26, yaw: 0.32, u: 0.88, spin: 5 }],
    ['deal', 0.0, { pitch: 0.24, yaw: 0.36, u: 0.9, spin: 5.2 }],
    ['deal', 0.6, { yaw: 0.8, pitch: 0.2, u: 0.92, ink: 0.2 }],
    // over the line, from the paper into the night: a watermark above, an X-ray below
    ['practice', 0.0, { yaw: 1.15, pitch: 0.14, u: 1, roll: 0.04, ink: 0.3, lit: 0.55 }],
    // thirty years of the practice: what goes on inside
    ['practice', 0.5, { roll: 0.86, yaw: 1.5, pitch: 0.06, y: 0.53, u: 1.24, lit: 0.52 }],
    ['practice', 0.98, { roll: 1, yaw: 1.62, y: 0.5, u: 1, lit: 0.55 }],
    ['values', 0.5, { yaw: 1.3, pitch: 0.04, u: 0.8, lit: 0.55 }],
    // everyone here has changed form at least once: out of the case, the wings hanging shut; full, from the side; then it turns,
    // and is open behind the people, a wing to either side of them
    ['team', -0.08, { open: 0.24, yaw: 1.34, y: 0.47, u: 0.7, lit: 0.6, ink: 0.42 }],
    ['team', 0.08, { open: 0.54, yaw: 1.26, pitch: 0, y: 0.5, u: 0.7, ink: 0.3 }],
    ['team', 0.26, { open: 0.78, yaw: 0.7, u: 0.84, ink: 0.2 }],
    ['team', 0.52, { open: 1, yaw: 0, u: 1.02, ink: 0.16, mass: 0.25 }],
    ['team', 0.95, { u: 1.1, ink: 0.13 }],
    // (with one About alone on the page, it goes on:) and whole, where the page asks who is in the middle of becoming
    ['writeups', 0.4, { x: 0.5, y: 0.44, u: 1.1, ink: 0.12 }],
    ['end', 0.0, { x: 0.58, y: 0.42, u: 0.62, ink: 0.3, lit: 0.7, mass: 0.6 }],
    ['end', 0.5, { x: 0.762, y: 0.47, u: 0.312, lit: 0.95, mass: 1, beat: 0 }],
    ['end', 1.0, { x: 0.762, y: 0.47, u: 0.312, beat: 1 }],
  ],
};
// a phone, held upright: the same life, fainter, there being words over nearly all of it (u here is in widths of the
// screen, not heights)
SCORE.tall = [
  ['about', -0.12, { ...FLAT, x: 0.5, y: 0.5, u: 1.24, ink: 0, lit: 0.42, mass: 0.2 }],
  ['about', 0.2, { u: 1.12, spin: 0.15, ink: 0.17 }],
  ['about', 0.42, { go: 0.06, pitch: 1.24, u: 1.06, spin: 0.25 }],
  ['about', 0.86, { go: 0.74, pitch: 0.92, yaw: 0.08, u: 0.96, spin: 0.5 }],
  ['story', 0.066, { go: 1, pitch: 0.7, yaw: 0.14, turn: -0.06, u: 0.92, spin: 0.8, ink: 0.16 }],
  ['story', 0.17, { go: 1, pitch: 0.6, yaw: 0.2, u: 0.92, spin: 1.7 }],
  ['story', 0.26, { go: 1.12, pitch: 0.74, yaw: 0.24, u: 0.94, spin: 2.3 }],
  ['story', 0.345, { go: 1.9, pitch: 1.1, turn: 0, u: 1.06, spin: 2.7, ink: 0.17 }],
  ['story', 0.4, { go: 2, pitch: 1.42, u: 1.3, spin: 2.9 }],
  ['story', 0.47, { go: 2, pitch: 1.5, u: 2.3, spin: 3.2 }],
  ['story', 0.56, { go: 2.04, pitch: 1.46, u: 2.2, spin: 3.5 }],
  ['story', 0.65, { go: 2.96, pitch: 0.5, yaw: 0.27, u: 1.12, spin: 4, ink: 0.16 }],
  ['story', 0.72, { go: 3.05, pitch: 0.4, u: 1.1, spin: 4.3 }],
  ['story', 0.86, { go: 3.55, pitch: 0.32, yaw: 0.3, u: 1.1, spin: 4.7 }],
  ['stages', 0.3, { go: 4, pitch: 0.26, yaw: 0.32, u: 1.1, spin: 5 }],
  ['deal', 0.0, { pitch: 0.24, yaw: 0.36, u: 1.1, spin: 5.2 }],
  ['deal', 0.7, { yaw: 0.8, pitch: 0.2, u: 1.12, ink: 0.17 }],
  ['practice', 0.0, { yaw: 1.15, pitch: 0.14, u: 1.14, roll: 0.04, ink: 0.26, lit: 0.45 }],
  ['practice', 0.5, { roll: 0.86, yaw: 1.5, pitch: 0.06, y: 0.52, u: 1.36, lit: 0.42 }],
  ['practice', 0.98, { roll: 1, yaw: 1.62, y: 0.5, u: 1.14, lit: 0.46 }],
  ['values', 0.5, { yaw: 1.3, pitch: 0.04, u: 1, lit: 0.44 }],
  ['team', -0.08, { open: 0.24, yaw: 1.34, y: 0.46, u: 0.86, lit: 0.5, ink: 0.36 }],
  ['team', 0.08, { open: 0.54, yaw: 1.26, pitch: 0, y: 0.48, u: 0.8, ink: 0.22 }],
  ['team', 0.26, { open: 0.78, yaw: 0.7, y: 0.5, u: 0.86, ink: 0.15 }],
  ['team', 0.52, { open: 1, yaw: 0, u: 0.92, ink: 0.13, mass: 0.25 }],
  ['team', 0.95, { u: 0.98, ink: 0.11 }],
  ['writeups', 0.4, { x: 0.5, y: 0.44, u: 0.98, ink: 0.11 }],
  ['end', 0.0, { x: 0.5, y: 0.42, u: 0.56, ink: 0.28, lit: 0.7, mass: 0.6 }],
  ['end', 0.5, { x: 0.5, y: 0.34, u: 0.35, lit: 0.9, mass: 1, beat: 0 }],
  ['end', 1.0, { x: 0.5, y: 0.34, u: 0.35, beat: 1 }],
];

// what the drawing needs, from what the score says: the case, the wings folded in it, and the wings open are three
// readings of the same numbers; open goes from the second to the third
const CASED = { filmV: 0.085, muV: 15, lineV: 0.0075, solid: 0.45, shell: 0, feel: 0.6, wall: 0.05 };
const OPENED = { fold: 0, hinge: 0.06, curl: 0, scale: 1, sweepF: 0, sweepH: 0, pleat: 0, rootFx: 0.06, rootFy: 0.06, rootFz: 0, rootHx: 0.055, rootHy: 0, rootHz: 0, filmV: 0.62, muV: 20, lineV: 0.0085, solid: 9, shell: 0.12, feel: 1 };
const SHUT = 1.44; // (the wings held together over its back, a hair apart)
export function stateOf(k, base) {
  const go = k.go, own = k.clock || 0, kase = clamp(go - 3, 0, 1), made = smooth(0.4, 1, kase);
  const s = { ...REST, stack: 1, roll: k.roll, spin: 0, gyre: smooth(0, 1, go), swing: k.spin + own * 0.11, ring: clamp(go - 1, 0, 1), ball: clamp(go - 2, 0, 1), kase, flow: k.spin * 0.5 + own * 0.22, ride: k.spin * 0.05 + own * 0.012, yaw: k.yaw, pitch: k.pitch, turn: k.turn, x: k.x, y: k.y, unit: k.u * base, inkP: k.ink, litN: k.lit };
  const r = clamp(k.roll, 0, 1), o = clamp(k.open, 0, 1);
  // (a grain inside the case grows into the body as the threads leave the wall for it)
  s.seed = 1 - r; s.pupa = r * (1 - o); s.adult = r * o;
  s.solid = mix(mix(3 * made, CASED.solid, r), OPENED.solid * k.mass, o); s.shell = mix(mix(0.05 * made, 0, r), OPENED.shell * k.mass, o); s.filmC = REST.filmC * made;
  s.feel = mix(0, CASED.feel, r) * (1 - o) + o; s.wall = CASED.wall * r * (1 - smooth(0, 0.3, o));
  s.clear = 0.86 * (1 - smooth(0.3, 0.9, r));
  s.filmV = mix(CASED.filmV, OPENED.filmV, o); s.muV = mix(CASED.muV, OPENED.muV, o); s.lineV = mix(CASED.lineV, OPENED.lineV, o);
  // (it comes out one thing after another, as a butterfly does: the wings leave the wall and hang from its shoulders, shut; they
  // are pumped full, still shut, seen from the side; then it turns, and opens them. All at once, they made a cup)
  const off = smooth(0, 0.42, o), full = smooth(0.16, 0.6, o), wide = smooth(0.54, 1, o);
  ['fold', 'curl', 'rootFx', 'rootFy', 'rootFz', 'rootHx', 'rootHy', 'rootHz'].forEach((n) => { s[n] = mix(REST[n], OPENED[n], off); });
  ['scale', 'sweepF', 'sweepH', 'pleat'].forEach((n) => { s[n] = mix(REST[n], OPENED[n], full); });
  s.hinge = mix(mix(REST.hinge, SHUT, off), OPENED.hinge, wide);
  // (open, the wings lift a little with the speed of the page, and settle when it stops; at the very end they close)
  s.hinge += o * (0.85 * (k.beat || 0) + 0.5 * (k.flap || 0));
  return s;
}

// a curve through the score's places for each number: never past the values it goes between, never a corner, never a stop
function curve(xs, ys) {
  const n = xs.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i] || 1));
  for (let i = 0; i < n; i++) {
    if (i === 0) m.push(d[0]); else if (i === n - 1) m.push(d[n - 2]);
    else m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// (for a visitor who asked for less motion: these moments, still)
const STILL = ['about 0.2', 'about 0.86', 'story 0.16', 'story 0.17', 'story 0.4', 'story 0.71', 'story 0.72', 'stages 0.3', 'deal 0.6', 'deal 0.7', 'practice 0.5', 'values 0.5', 'team 0.08', 'team 0.52', 'writeups 0.4', 'end 0.5'];

// (29 Dec) About 1's (js/abouts.js), and with a look of its own About 2's: firm, the part of the page it is behind (its
// sections named by data-part); look, how it is printed (js/pixels.js) and what it does each frame; scores, the places it goes through
export function xray({ firm, ground, reduced = false, look = null, scores = SCORE } = {}) {
  if (!firm || !ground?.level) return null;
  const small = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
  const canvas = document.createElement('canvas');
  canvas.className = look ? 'xr xr-own' : 'xr'; canvas.setAttribute('aria-hidden', 'true');
  let film = null;
  try { film = createFilm(canvas, { small, look }); } catch (e) { if (local) console.error(e); }
  if (!film) return null;
  firm.prepend(canvas);
  firm.classList.add('has-xray');

  // ---- where everything is
  let W = 0, H = 0, top = 0, tall = 0, unit = 0, at = {}, from = 0, to = 0, stills = [];
  function measure() {
    W = firm.clientWidth; H = (look ? 0 : canvas.offsetHeight) || innerHeight; tall = firm.offsetHeight;
    top = firm.getBoundingClientRect().top + scrollY;
    const part = (id) => firm.querySelector(`:scope > [data-part="${id}"]`);
    const upright = W <= H || (W < 900 && H > 520), score = upright ? scores.tall : scores.wide, xs = [], rows = [];
    unit = upright ? Math.min(W, H * 0.62) : Math.min(H, W * 0.62);
    let k = { beat: 0 };
    stills = [];
    const last = upright ? {} : beside(part('end')?.querySelector('h1, h2, h3'));
    score.forEach(([id, f, s]) => {
      const e = part(id);
      k = { ...k, ...s, ...(id === 'end' && f > 0 ? last : {}) };
      if (!e) return;
      const y = e.getBoundingClientRect().top + scrollY - top + f * e.offsetHeight;
      if (xs.length && y <= xs[xs.length - 1]) return;
      xs.push(y); rows.push(k);
      if (STILL.includes(`${id} ${f}`)) stills.push({ y, k });
    });
    at = {};
    if (rows.length > 1) Object.keys(rows[rows.length - 1]).forEach((n) => { at[n] = curve(xs, rows.map((r) => r[n])); });
    from = xs[0]; to = xs[xs.length - 1];
    listen();
    look?.measure({ W, H, tall, small, parts: [...firm.children].filter((e) => e.dataset.ground), top, words });
    film.size(W, H, devicePixelRatio || 1);
    dirty = true; wake();
  }
  // (the last butterfly stands in the room its words leave on their right, as large as fits there, whatever the screen: from
  // its middle it reaches 1.29 units to a wing's tip, and 1.1 at the height of the words)
  function beside(e) {
    if (!e) return {};
    const g = document.createRange(); g.selectNodeContents(e);
    const right = Math.max(...[...g.getClientRects()].map((b) => b.right)) - firm.getBoundingClientRect().left, gap = 0.018 * W;
    if (!(right > 0 && right < W * 0.8)) return {};
    const u = clamp((W - right - 1.6 * gap) / (2.39 * unit), 0.2, 0.33);
    return { u, x: (right + gap + 1.1 * unit * u) / W };
  }
  // ---- where the words are: behind them the light is held back, softly, a little under the big ones, more under the small
  let words = [];
  const SAID = 'h1,h2,h3,h4,p,li,dt,dd,small,figcaption,.btn,.ik-raise,.coin-text';
  function listen() {
    const R = firm.getBoundingClientRect(), g = document.createRange();
    // (a row of the four is its words, not the whole of its width; to About 2's cells it is the whole row)
    const said = look ? SAID : `${SAID},.ax-list .ax-t,.ax-list .ax-tag,.ax-list .ax-go,.ax-list .ax-n`;
    words = [...firm.querySelectorAll(said)].filter((e) => !e.querySelector(said) && e.textContent.trim()).map((e) => {
      g.selectNodeContents(e);
      const b = g.getBoundingClientRect(), z = parseFloat(getComputedStyle(e).fontSize);
      const pin = e.closest('.vs-pin'), P = pin?.getBoundingClientRect(), t = pin?.parentElement.getBoundingClientRect(); // (held on the screen for a while: js/vision.js)
      return { x: b.left - R.left, y: b.top - R.top, w: b.width, h: b.height, k: clamp(1.25 - z / 60, 0.45, 1) * (e.matches('.vs-li:not(.vs-call)') ? 0.4 : 1), pin: pin && { a: t.top - R.top, b: t.bottom - R.top - P.height, y: b.top - P.top } };
    }).filter((b) => b.w > 3 && b.h > 3);
  }
  const [VW, VH] = film.veilSize, veil = new Uint8Array(VW * VH);
  function hush(yTop) {
    veil.fill(0);
    const cx = W / VW, cy = H / VH, soft = 74;
    words.forEach((b) => {
      const y = (b.pin ? clamp(yTop, b.pin.a, b.pin.b) + b.pin.y : b.y) - yTop;
      if (y > H + soft || y + b.h < -soft) return;
      const i0 = Math.max(0, Math.floor((b.x - soft) / cx)), i1 = Math.min(VW - 1, Math.ceil((b.x + b.w + soft) / cx)), j0 = Math.max(0, Math.floor((y - soft) / cy)), j1 = Math.min(VH - 1, Math.ceil((y + b.h + soft) / cy));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = (i + 0.5) * cx, py = (j + 0.5) * cy, dx = Math.max(b.x - px, 0, px - b.x - b.w), dy = Math.max(y - py, 0, py - y - b.h), t = clamp(1 - Math.hypot(dx, dy) / soft, 0, 1);
        const v = 255 * b.k * t * t * (3 - 2 * t), n = j * VW + i;
        if (v > veil[n]) veil[n] = v;
      }
    });
    film.setVeil(veil);
  }
  const read = (c) => {
    const k = {};
    if (!reduced) { Object.keys(at).forEach((n) => { k[n] = at[n](c); }); return k; }
    // (less motion asked for: one still picture a section, each fading out before the next fades in; nothing turns)
    let i = 0;
    while (i < stills.length - 2 && c > stills[i + 1].y) i++;
    const a = stills[i], b = stills[Math.min(i + 1, stills.length - 1)], t = b.y > a.y ? clamp((c - a.y) / (b.y - a.y), 0, 1) : 0, on = t < 0.5 ? a : b, f = clamp((Math.abs(t - 0.5) - 0.06) / 0.16, 0, 1);
    Object.assign(k, on.k); k.ink *= f; k.lit *= f; k.beat = 0;
    return k;
  };

  // ---- one frame: where the scroll has it, a breath behind; the pointer, a lamp behind the page
  const levels = new Float32Array(17), strong = clamp(parseFloat((location.search.match(/[?&]xray=([\d.]+)/) || [])[1]) || 1, 0.2, 2);
  const timed = /[?&]frames=timer/.test(location.search);
  let pos = null, dirty = true, raf = 0, last = 0, shown = '', clock = 0, odd = false;
  const lamp = { x: 0, y: 0, r: 300, k: 0 }, aim = { x: 0, y: 0, k: 0 };
  // (a slower machine is given less to draw, a step at a time, before its scroll can feel it: only the print gets coarser)
  const FINE = [1, 0.8, 0.62], pace = { n: 0, slow: 0, step: 0 };
  function keepUp(gap) {
    if (gap > 120 || document.hidden) return;
    pace.n++; if (gap > 25) pace.slow++;
    if (pace.n < 45) return;
    if (pace.slow > 27 && pace.step < FINE.length - 1) { film.fineness(FINE[++pace.step]); film.size(W, H, devicePixelRatio || 1); dirty = true; }
    pace.n = pace.slow = 0;
  }
  function frame(now) {
    raf = 0;
    if (last && !timed) keepUp(now - last);
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016; last = now;
    const y0 = scrollY - top, seen = y0 + innerHeight > 0 && y0 < tall;
    if (!seen || !W) { pos = null; return; }
    const c = y0 + innerHeight / 2, e = 1 - Math.exp(-dt / 0.13);
    pos = pos === null || reduced || Math.abs(c - pos) > innerHeight * 3 ? c : pos + (c - pos) * e;
    ['x', 'y', 'k'].forEach((n) => { lamp[n] += (aim[n] - lamp[n]) * (reduced ? 1 : 1 - Math.exp(-dt / 0.16)); });
    const still = Math.abs(c - pos) < 0.2 && Math.abs(aim.x - lamp.x) + Math.abs(aim.y - lamp.y) < 0.4 && Math.abs(aim.k - lamp.k) < 0.004;
    if (still) pos = c;
    // (until its threads have gone in to be wings they never stand quite still: they run round, slowly, half the frames drawn)
    const alive = !reduced && at.roll && at.roll(pos) < 0.999;
    if (alive) { clock += dt; odd = !odd; }
    const key = `${pos.toFixed(1)} ${scrollY} ${lamp.x.toFixed(0)} ${lamp.y.toFixed(0)} ${lamp.k.toFixed(3)}`;
    // (a look of its own may have something still going on when nothing here has: it says so, and only it is printed again)
    const more = look?.tick({ y: y0, dt, x: aim.x, my: aim.y, on: aim.k > 0, reduced });
    const run = alive && (look ? more?.draw : odd);
    if (dirty || key !== shown || run || more?.draw) { const same = !dirty && key === shown && !run; shown = key; dirty = false; paint(pos, y0, c - pos, same); }
    if (!still || more?.on || alive) wake(); else last = 0;
  }
  function paint(c, y0, lag = 0, same = false) {
    // (the sheet is held on the screen: over the firm's top it is still coming up, and the form keeps its place; at its foot
    // the form leaves with the last words, at the page's own speed)
    // (a look of its own is given the screen as it is, and places its sheet itself)
    const off = look ? 0 : Math.max(0, -y0), over = Math.max(0, y0 + H - tall), k = read(c);
    k.clock = clock;
    k.flap = reduced ? 0 : Math.min(1, Math.abs(lag) / 420);
    const s = stateOf(k, unit);
    s.y = k.y - (off + over) / H;
    if (look) { s.dense *= look.thin; s.beadD *= 2; } // (seen as cells, many fine threads add up to one flat shade: thinner)
    s.inkP *= strong; s.litN = Math.min(1, s.litN * strong);
    // (it turns a little with the scroll, and toward the pointer, as a thing standing behind the page would)
    if (!reduced) { const m = lamp.k / 0.55; s.yaw += clamp(lag / 2600, -0.2, 0.2) + (lamp.x / W - 0.5) * 0.22 * m; s.pitch += (lamp.y / H - 0.5) * 0.12 * m; }
    for (let i = 0; i < 17; i++) levels[i] = ground.level(y0 + off + (H * i) / 16);
    hush(y0 + off);
    film.draw(s, { levels, lamp: { ...lamp, y: lamp.y - off }, scroll: y0 + off, veil: 0.66, page: [y0 + off, tall], same });
  }
  function wake() { if (!raf) { raf = requestAnimationFrame(frame); } }

  addEventListener('scroll', wake, { passive: true });
  if (matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; aim.x = e.clientX; aim.y = e.clientY; if (!aim.k) { lamp.x = aim.x; lamp.y = aim.y; } aim.k = 0.55; wake(); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { aim.k = 0; wake(); });
  }
  let later = 0;
  const again = () => { clearTimeout(later); later = setTimeout(measure, 60); };
  addEventListener('resize', again);
  addEventListener('mm:ground', again);
  if ('ResizeObserver' in window) { const eye = new ResizeObserver(() => { if (Math.abs(firm.offsetHeight - tall) > 1 || Math.abs(firm.getBoundingClientRect().top + scrollY - top) > 1) again(); }); eye.observe(firm); eye.observe(document.body); }
  document.fonts?.ready.then(measure);
  measure();

  const handle = {
    film, canvas, read, measure, pace, wake, get pos() { return pos; }, get span() { return [from, to]; },
    // (what a frame costs: n drawn one after another, the card waited for)
    cost(n = 30) { const y0 = scrollY - top; paint(y0 + innerHeight / 2, y0); film.gl.finish(); const t = performance.now(); for (let i = 0; i < n; i++) paint(y0 + innerHeight / 2 + i, y0); const px = new Uint8Array(4); film.gl.readPixels(0, 0, 1, 1, film.gl.RGBA, film.gl.UNSIGNED_BYTE, px); return +((performance.now() - t) / n).toFixed(2); },
  };
  look?.start?.(wake);
  if (local) window[look ? '__pixels' : '__xray'] = handle;
  return handle;
}
