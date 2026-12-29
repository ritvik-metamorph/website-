// About 2, the pixels (29 Dec 2026). The user: "something that changes as if pixelated, which looks like part of the background and
// part of the whole thing, but alongside it is seen changing, lightly, like a subtle integration", with three pictures: a page
// whose corners are cut in steps, two grounds meeting along a stepped edge with small numbers beside it, a picture made of
// marks of different sizes.
//
// So the ground itself is made of cells, and it is the ground that changes. The cells are the founder's own grid laid over the page:
// forty-eight across, his sectors, and twenty-eight down, his disciplines, over and over (on a phone, turned on its side: the
// twenty-eight across). Where the paper gives way to the night it does so cell by cell, along a stepped edge with islands
// before and behind it, and the edge never quite settles. (29 Dec, the second round; the user: "where it changes from white to black
// far too many squares are coming": now one clean staircase, no islands, a square or two of blue on it and a few numbers.) The small numbers beside it are true, and work as they do in the
// old game of mines: how many of the 151 places where a discipline decides a sector touch that cell; the places themselves are
// the cells in full blue. Rest the pointer anywhere and the cells under it light, and say their number.
// Behind the words the same twenty-eight lines go through their change as in About 1 (js/xray.js: orbits, a case, wings), but are only
// ever seen as this ground's own cells turning a shade: a cell split in four, and four again, where there is more to see.
//
// How: js/xray.js draws the lines' matter as it does for About 1; this file prints it (FRAG), and works out the cells on the screen
// a few times a second (step()), a small picture of one pixel a cell. The cells belong to the page, so the canvas moves with the
// page (it is a little taller than the screen and is set down again as the page is read) and no scroll, however fast, can pull
// the two apart. Handle __pixels (localhost).

import { xray } from './xray.js';
import { hourAt } from './dawn.js';
import { ATLAS } from './atlas-data.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, y, z = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// (a field of chance that comes in lumps a few cells wide and changes slowly with z)
function field(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = (t) => t * t * (3 - 2 * t), a = s(x - X), b = s(y - Y), c = s(z - Z);
  let v = 0;
  for (let k = 0; k < 8; k++) { const i = k & 1, j = (k >> 1) & 1, l = k >> 2; v += hash(X + i, Y + j, Z + l) * (i ? a : 1 - a) * (j ? b : 1 - b) * (l ? c : 1 - c); }
  return v;
}

// ---------------------------------------------------------------- the grid: where a discipline decides a sector, and beside how many
const NS = ATLAS.sectors.length, ND = ATLAS.disciplines.length;
const MINE = new Uint8Array(NS * ND), NEAR = new Uint8Array(NS * ND);
{
  const col = new Map(ATLAS.sectors.map((s, i) => [s.id, i]));
  ATLAS.disciplines.forEach((d, r) => (d.links || []).forEach((l) => { const c = col.get(l.s); if (c !== undefined) MINE[r * NS + c] = 1; }));
  for (let r = 0; r < ND; r++) for (let c = 0; c < NS; c++) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n += MINE[((r + j + ND) % ND) * NS + ((c + i + NS) % NS)]; NEAR[r * NS + c] = Math.min(8, n); }
}

const SLOTS = 128; // (rows of cells kept at a time; the page's rows take them in turn)
const DIGIT = 64;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uD, uVeil, uHours, uDigits;
uniform sampler2D uCells;  // a pixel a cell: its hour (0 paper, 1 night), its number, the pointer's light on it, how much its number shows
uniform vec4 uSheet;       // the canvas: its width and height (px), how far down this part of the page its top is, how tall this part is
uniform vec4 uGrid;        // a cell (px); the screen's top, down this part; the screen's height; the matter's pixels to a px
uniform vec4 uEx;          // how long it was exposed: on paper, on the night; the ink's most on paper, the light's most
uniform float uVeiled, uTime;
in vec2 vU; out vec4 o;
float matter(vec2 p, float size) { return max(textureLod(uD, vec2(p.x / uSheet.x, 1. - (p.y - uGrid.y) / uGrid.z), log2(max(size * uGrid.w, 1.))).r, 0.); }
float chance(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec3 hour(float l) { return texture(uHours, vec2((l * 255. + .5) / 256., .5)).rgb; }
void main() {
  vec2 p = vec2(vU.x * uSheet.x, (1. - vU.y) * uSheet.y + uSheet.z);
  float S = uGrid.x;
  vec2 cell = floor(p / S), f = fract(p / S);
  vec4 c = texelFetch(uCells, ivec2(int(cell.x), int(cell.y) & ${SLOTS - 1}), 0);
  float night = smoothstep(.4, .6, c.r);
  vec3 col = hour(c.r);
  // what is behind, in cells: one split in four where its quarters differ, and those again
  float s = S; vec2 q = cell * S;
  float ex = mix(uEx.x, uEx.y, night);
  for (int i = 0; i < 2; i++) {
    float h = s * .5;
    float a = matter(q + h * vec2(.5, .5), h), b = matter(q + h * vec2(1.5, .5), h), d = matter(q + h * vec2(.5, 1.5), h), e = matter(q + h * vec2(1.5, 1.5), h);
    vec4 v = 1. - exp(-vec4(a, b, d, e) * ex);
    if (max(max(v.x, v.y), max(v.z, v.w)) - min(min(v.x, v.y), min(v.z, v.w)) < (i == 0 ? mix(.08, .17, night) : mix(.32, .42, night))) break; // (on the night, where a shade tells more, fewer splits)
    q += h * step(vec2(h), p - q); s = h;
  }
  vec2 mid = q + s * .5;
  float veil = texture(uVeil, vec2(mid.x / uSheet.x, (mid.y - uGrid.y) / uGrid.z)).r;
  float ends = smoothstep(20., 320., mid.y) * smoothstep(10., 260., uSheet.w - mid.y);
  float v = 1. - exp(-matter(mid, s) * ex * (1. - uVeiled * veil));
  // (five flat shades and no more; which of two a cell takes is partly chance, and now and then it takes the other)
  float r = chance(mid * .37 + 7.), again = chance(mid * .73 + floor(uTime * .22 + r * 9.));
  v = floor(v * ends * mix(5.2, 5.6, night) + mix(.2, .32, night) + again * mix(.56, .34, night)) / 5.;
  v *= 1. - .6 * uVeiled * veil;
  vec3 ink = mix(hour(.13), hour(.5), v * v), lit = mix(hour(.82), hour(.40), v);
  col = mix(col, mix(ink, lit, night), min(1., v * mix(min(uEx.z * 3.4, .95), min(uEx.w * 1.35, 1.), night)));
  // the pointer's light, and the numbers
  col = mix(col, mix(hour(.36), hour(.72), night), c.b);
  if (c.a > .01) {
    vec2 g = (f - .5) / .62 + .5;
    float n = floor(c.g * 255. + .5);
    if (n > .5 && g.x > 0. && g.x < 1. && g.y > 0. && g.y < 1.) {
      float k = textureGrad(uDigits, vec2((n - 1. + g.x) / 8., g.y), dFdx(p) / S / vec2(4.96, .62), dFdy(p) / S / vec2(4.96, .62)).r;
      col = mix(col, mix(vec3(.04, .063, .11), vec3(.95), smoothstep(.45, .6, max(c.r, c.b * night))), k * c.a);
    }
  }
  o = vec4(col, 1.);
}`;

// where it goes through, as the words now stand on the middle of the page: large, and on the middle too
export function pixels({ firm, ground, reduced = false }) {
  let G = null, wake = () => {}, canvas = null, clock = hash(7, 3) * 40, since = 9, idle = 0, busy = false, last = null;
  const T = {}; // (the textures)

  // ---- laid out: the cells, how near the words are to each, and where one ground gives way to another
  function measure({ W, H, tall, small, parts, top, words }) {
    canvas ||= firm.querySelector('.xr');
    const upright = W <= H || (W < 900 && H > 520), cols = upright ? ND : NS, S = W / cols, rows = Math.ceil(tall / S) + 1;
    const pad = Math.round(H * (small ? 0.5 : 0.2)), high = Math.min(tall, H + pad * 2);
    canvas.style.height = `${high}px`;
    // how far each cell is from the nearest words (px, up to FAR)
    const FAR = 190, away = new Float32Array(cols * rows).fill(FAR);
    words.forEach((b) => {
      const c0 = Math.max(0, Math.floor((b.x - FAR) / S)), c1 = Math.min(cols - 1, Math.floor((b.x + b.w + FAR) / S)), r0 = Math.max(0, Math.floor((b.y - FAR) / S)), r1 = Math.min(rows - 1, Math.floor((b.y + b.h + FAR) / S));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const dx = Math.max(b.x - (c + 1) * S, 0, c * S - b.x - b.w), dy = Math.max(b.y - (r + 1) * S, 0, r * S - b.y - b.h), d = Math.hypot(dx, dy), i = r * cols + c;
        if (d < away[i]) away[i] = d;
      }
    });
    // the changes: between the last words of one part and the first of the next
    const at = parts.map((p) => p.getBoundingClientRect().top + scrollY - top);
    const turns = [];
    parts.forEach((p, i) => {
      if (!i) return;
      const y = at[i], from = ground.level(y - 3), to = ground.level(y + 3);
      if (Math.abs(from - to) < 0.02) return;
      let a = y - 260, b = y + 260;
      words.forEach((w) => { const m = w.y + w.h / 2; if (m < y) a = Math.max(a, w.y + w.h + 18); else b = Math.min(b, w.y - 18); });
      if (b - a < S * 4) { a = y - S * 2; b = y + S * 2; }
      turns.push({ y, a, b, from, to });
    });
    // (the story's margins stay nearly as clear as its words)
    const plain = parts.map((p, i) => [at[i], at[i] + p.offsetHeight, p.dataset.part]).filter(([, , n]) => n === 'story');
    G = { W, H, tall, small, upright, cols, rows, S, pad, high, away, turns, plain, level: (y) => ground.level(y) };
    G.cur = new Float32Array(cols * SLOTS); G.heat = new Float32Array(cols * SLOTS); G.want = new Float32Array(cols * SLOTS); G.num = new Float32Array(cols * SLOTS); G.said = new Float32Array(cols * SLOTS);
    G.slot = new Int32Array(SLOTS).fill(-1); G.px = new Uint8Array(cols * SLOTS * 4); G.made = false;
    since = 9;
  }

  // ---- what a cell should be now: its hour, and how much of its number shows
  const out = [0, 0];
  function want(c, r, z) {
    const { cols, S, away, turns, upright } = G, y = (r + 0.5) * S, i = r * cols + c, d = away[i], x = Math.abs((c + 0.5) / cols - 0.5) * 2;
    const g = upright ? r % NS : c, h = upright ? c : r % ND, mine = MINE[h * NS + g];
    let l = G.level(y), said = 0;
    // (the edge's own lie: long steps along it, nearly the same however far up or down, so it is one line and never islands)
    const n = field(c * 0.23, r * 0.23, z) * 0.68 + field(c * 0.61 + 40, r * 0.61, z * 1.7 + 9) * 0.32 - 0.5; // (about -.35 to .35)
    let turn = null, best = 1e9;
    for (const t of turns) { const k = Math.abs(y - t.y); if (k < best) { best = k; turn = t; } }
    if (turn && best < 900) {
      // the edge: level across the middle, where the words are, and climbing the margins either side, where there are none
      const half = (turn.b - turn.a) / 2, mid = (turn.a + turn.b) / 2, side = smooth(0.62, 1, x), reach = half * 0.62 + side * (upright ? 120 : 330);
      const dark = turn.to > turn.from ? 1 : -1; // (the night climbs into the paper, whichever is above)
      const lie = field(Math.floor(c / (upright ? 2 : 3)) * 0.42 + 90, r * 0.012, z * 0.6 + 4) - 0.5;
      let k = (y - mid + side * dark * (upright ? 40 : 190)) / reach + lie * (1.1 + side * 0.5);
      // (never behind a word: there it is its own part's ground)
      const own = y < turn.y ? -1 : 1, near = 1 - smooth(8, 44, d);
      if (near > 0) k = k * (1 - near) + own * near * 2;
      if (k > -1.4 && k < 1.4 || Math.abs(y - mid) < reach * 2.4) {
        const lo = turn.from, hi = turn.to, p = k > 0 ? hi : lo, e = Math.abs(k);
        l = p;
        // beside the edge: a few cells an hour between the two, the places in full blue, and the numbers on the lighter side
        const q = hash(c, r, 5);
        if (near < 0.4) {
          // (only the cells the edge itself passes through: one here and there in blue, a few of the paper's saying their number)
          const by = e * reach < S * 1.05;
          if (by && q < (mine ? 0.7 : 0.09)) l = p > 0.5 ? 0.66 : 0.5;
          else if (by && p < 0.5 && q > 0.5) said = 0.62;
        }
        out[0] = l; out[1] = said;
        return out;
      }
    }
    // elsewhere: a few islands in the margins, a shade off their ground, that come and go
    const room = smooth(70, 170, d) * smooth(0.5, 0.86, x + n * 0.4);
    const calm = G.plain.some(([a, b]) => y > a && y < b) ? 0.06 : 0;
    // (the first screen's four corners are cut in steps: what this ground is, said once at the start)
    const first = y < G.H ? smooth(0.5, 1, x) * smooth(0.25, 0.9, Math.abs(y / G.H - 0.5) * 2) * smooth(20, 90, d) : 0;
    const k = n + room * 0.2 - 0.36 - calm + first * 0.34;
    if ((room > 0.2 || first > 0.1) && k > 0) {
      const p = l > 0.5;
      l = mine ? (p ? 0.7 : 0.41) : p ? l - 0.05 - 0.05 * Math.round(k * 10) : 0.1 + 0.07 * Math.min(2, Math.floor(k * 16));
      if (!p && !mine) said = k < 0.05 ? 0.5 : 0;
    }
    out[0] = clamp(l, 0, 1); out[1] = said;
    return out;
  }

  // ---- a few times a second what each cell on the sheet should be; between, each on its way there
  function step(y0, dt, ptr, still) {
    const { cols, S, rows, slot, cur, want: to, heat, num, said, px, upright } = G;
    const r0 = Math.max(0, Math.floor(G.y / S)), r1 = Math.min(rows - 1, Math.floor((G.y + G.high) / S));
    since += dt;
    const again = since > 0.16;
    if (again) { since = 0; if (!still) clock += 0.16; }
    const z = clock * 0.085, e = still ? 1 : 1 - Math.exp(-dt / 0.16), cool = Math.exp(-dt / 0.5);
    // the pointer, and the way it has come since the last
    if (ptr) {
      const x1 = ptr.x / S, y1 = (ptr.y + y0) / S, a = last || [x1, y1], n = Math.min(40, Math.ceil(Math.hypot(x1 - a[0], y1 - a[1]) * 1.5) + 1);
      for (let i = 1; i <= n; i++) { const c = Math.floor(a[0] + ((x1 - a[0]) * i) / n), r = Math.floor(a[1] + ((y1 - a[1]) * i) / n); if (c >= 0 && c < cols && r >= r0 && r <= r1 && slot[r % SLOTS] === r) { heat[(r % SLOTS) * cols + c] = 1; busy = true; } }
      last = [x1, y1];
    } else last = null;
    let moving = false, warm = false;
    for (let r = r0; r <= r1; r++) {
      const s = r % SLOTS, fresh = slot[s] !== r;
      if (fresh) slot[s] = r;
      for (let c = 0; c < cols; c++) {
        const i = s * cols + c;
        if (fresh || again) { const w = want(c, r, z); to[i] = w[0]; said[i] = w[1]; }
        if (fresh) { cur[i] = to[i]; num[i] = said[i]; heat[i] = 0; } else {
          const d = to[i] - cur[i];
          if (d) { if (Math.abs(d) < 0.004) cur[i] = to[i]; else { cur[i] += d * e; moving = true; } }
          num[i] += (said[i] - num[i]) * e;
          if (heat[i]) { heat[i] *= cool; if (heat[i] < 0.02) heat[i] = 0; else warm = true; }
        }
        const g = upright ? r % NS : c, h = upright ? c : r % ND, k = i * 4;
        px[k] = Math.round(cur[i] * 255); px[k + 1] = NEAR[h * NS + g]; px[k + 2] = Math.round(heat[i] * 235); px[k + 3] = Math.round(Math.max(num[i], heat[i] * 0.9) * 255);
      }
    }
    G.new = true;
    busy = warm;
    return moving || warm;
  }

  // ---- what js/xray.js asks of a look
  const look = {
    frag: FRAG,
    dpr: 2,
    thin: 0.22,
    high: () => G?.high || 0,
    measure(m) { measure(m); look.place(scrollY - m.top); step(scrollY - m.top, 0, null, reduced); },
    // the sheet, set down round the screen
    place(y0) { G.y = Math.round(clamp(y0 - G.pad, 0, G.tall - G.high)); const t = `translate3d(0,${G.y}px,0)`; if (G.t !== t) { G.t = t; canvas.style.transform = t; } },
    tick({ y, dt, x, my, on, reduced: still }) {
      if (!G) return null;
      const was = G.y; look.place(y);
      idle += dt;
      const ptr = on && !still ? { x, y: my } : null, moved = ptr && (!last || Math.floor(x / G.S) !== Math.floor(last[0]) || Math.floor((my + y) / G.S) !== Math.floor(last[1]));
      // (nothing but the ground's own slow change: twenty-four times a second is enough for it)
      if (was === G.y && !moved && !busy && idle < 1 / 24) return { on: !still };
      const d = Math.min(0.1, idle); idle = 0;
      step(y, d, ptr, still);
      return { draw: true, on: !still };
    },
    set(gl, u, bind, { W, H, dw, y0 }) {
      const make = (n, unit, w, h, inner, fmt, data, filter) => {
        if (!T[n]) { T[n] = gl.createTexture(); }
        bind(unit, T[n]);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, fmt, gl.UNSIGNED_BYTE, data);
        [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
      };
      if (!T.hours) {
        const a = new Uint8Array(256 * 4);
        for (let i = 0; i < 256; i++) { const [r, g, b] = hourAt(i / 255).match(/[\d.]+/g).map(Number); a.set([r, g, b, 255], i * 4); }
        make('hours', 4, 256, 1, gl.RGBA8, gl.RGBA, a, gl.LINEAR);
      } else bind(4, T.hours);
      gl.uniform1i(u.uHours, 4);
      if (!T.digits || T.stale) {
        T.stale = false;
        const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }); cv.width = DIGIT * 8; cv.height = DIGIT;
        x.fillStyle = '#fff'; x.font = `400 ${DIGIT * 0.72}px "Fragment Mono", ui-monospace, monospace`; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
        for (let i = 0; i < 8; i++) x.fillText(String(i + 1), (i + 0.5) * DIGIT, DIGIT * 0.76);
        const d = x.getImageData(0, 0, cv.width, cv.height).data, a = new Uint8Array(cv.width * cv.height);
        for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
        make('digits', 5, cv.width, cv.height, gl.R8, gl.RED, a, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D);
      } else bind(5, T.digits);
      gl.uniform1i(u.uDigits, 5);
      if (!T.cells || !G.made || T.cols !== G.cols) { make('cells', 3, G.cols, SLOTS, gl.RGBA8, gl.RGBA, G.px, gl.NEAREST); T.cols = G.cols; G.made = true; G.new = false; } else {
        bind(3, T.cells);
        if (G.new) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, G.cols, SLOTS, gl.RGBA, gl.UNSIGNED_BYTE, G.px); G.new = false; }
      }
      gl.uniform1i(u.uCells, 3);
      gl.uniform1f(u.uTime, clock);
      gl.uniform4f(u.uSheet, W, G.high, G.y, G.tall);
      gl.uniform4f(u.uGrid, G.S, y0, H, dw / W);
    },
    start(w) { wake = w; document.fonts?.load(`400 ${DIGIT}px "Fragment Mono"`).then(() => { T.stale = true; wake(); }).catch(() => {}); },
  };
  const handle = xray({ firm, ground, reduced, look });
  if (handle) { handle.grid = () => G; handle.wait = (s) => { clock += s; since = 9; }; }
  return handle;
}
