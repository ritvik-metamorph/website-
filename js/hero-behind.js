// Hero 16, the light behind (26 Dec; after the user's reference of a white sun seen through dark limbs,
// refs/hero-sky/refs-2026-12-26/4), and hero 18, the same system with hero 12's woven orbits (29 Dec, js/hero-woven.js): one
// light, and the seven orbits round it. What passes before the light is dark against it; what goes round behind it is lit.
// (28 Dec; the user: "ye wala bhi badia hai, isme bas woh integrate krna h disciplines and sectors") The disciplines are windows
// cut in the orbits, each as large as the number of sectors it moves, its name lettered on the band beside it.
// (29 Dec; the user: the sectors' names looked put down at random, and the grain should show "bahut hi tagda system") The sectors
// stand outside one circle drawn round the light, twenty-four a side, level, one step apart, the two sides each other's mirror.
// The light goes out to them in 151 strands of running grain, one for every link of the founder's grid, a sector's strands
// arriving together at its mark on the circle; every few seconds a beat goes out along all of them.
// Point at a sector, and the orbits that matter to it swing before the light until their windows stand in its way, one behind
// another, and every strand is twisted into one rope that goes through them to the name; each window says what it does there.
// Point at a discipline, and the strands leave from its window and part to every sector it moves. Left alone, it shows this by
// itself. Press and hold, and the orbits close over the light and draw the strands back in; let go, and it bursts out to all
// forty-eight. Scroll into the light.
import { THREE, strip, TAU, ORB, DISC, HAS, SECT, SI, ATLAS, LINK, BY, OF, VERB, DONE, HASH, kit, grain, draw, sheet, weave, rnd, gauss, pick as some, seed, clamp, lerp, smooth, damp, lean7, PAPER, NIGHT } from './hero-kit.js';

const SHUT = [0.234, 0.198, 0.162, 0.126, 0.09, 0.054, 0.02], SIDE = { r: ['signal', 'want', 'make', 'mean', 'body'], l: ['land', 'energy', 'move', 'money'] }, ROWS = 24, WAYS = LINK.length;
// the two looks. cut (16): the orbits black against the light, as an engraving is cut, a little grain where it catches them. woven (18): each
// orbit a cord with its own weave, lit from the side, as in hero 12. flow: how much of the grain runs in the strands
const LOOK = {
  cut: { seed: 97, R: [1.16, 0.99, 0.84, 0.7, 0.575, 0.465, 0.37], RHO: [0.088, 0.075, 0.062, 0.052, 0.043, 0.035, 0.028], light: 0.265, flow: 0.46, w: 1024, h: 768 },
  woven: { seed: 23, R: [1.16, 0.985, 0.825, 0.68, 0.555, 0.45, 0.36], RHO: [0.1, 0.086, 0.074, 0.062, 0.052, 0.043, 0.034], light: 0.25, flow: 0.27, w: 1152, h: 864 },
};
// (left alone: which are shown, one after another; s a sector, d a discipline, r a rest)
const ROUND = [['s', 'ai'], ['s', 'agriculture'], ['d', 'law'], ['r'], ['s', 'healthcare'], ['s', 'realestate'], ['d', 'economics'], ['r'], ['s', 'media'], ['s', 'power'], ['d', 'chemistry'], ['r'], ['s', 'aviation'], ['s', 'retail'], ['d', 'psychology'], ['r']];
const TAP = matchMedia('(hover: none)').matches, HOW = `One light, through ${DISC.length} disciplines, to ${SECT.length} sectors. ${TAP ? 'Tap' : 'Point at'} any name`;
const COUNT = [['orbit', 'orbits'], ['discipline', 'disciplines'], ['sector', 'sectors'], ['stream', 'streams']], WHOLE = [ORB.length, DISC.length, SECT.length, LINK.length];
const wrap = (a) => a - TAU * Math.round(a / TAU), ORDER = DISC.map((d, i) => i).sort((a, b) => DISC[b].to.length - DISC[a].to.length);
// (cut by hand: an orbit is nowhere quite the same thickness; the same in the shader below. The woven ones are turned true)
const CUT = [0.34, 0.16, 0.05];

export const mount = (dom) => system(dom, 'cut');
export async function system(dom, kind_) {
  const look_ = LOOK[kind_], { R, RHO, light: LIGHT } = look_, woven = kind_ === 'woven', rough = woven ? 0 : 1; seed(look_.seed);
  const cut = (k, a) => 1 + rough * (CUT[0] * Math.sin(a * 2 + k * 1.7) + CUT[1] * Math.sin(a * 5 - k) + CUT[2] * Math.sin(a * 13 + k * 3));
  const box = dom.hold, $ = (s) => box.querySelector(s), dial = $('.hz-dial'), marks = $('.hz-discs'), how = $('.hz-how'), said = $('.hz-said');
  const scene = new THREE.Scene(), M = ORB.map(() => new THREE.Matrix3()), Q = ORB.map(() => new THREE.Quaternion()), goal = ORB.map(() => new THREE.Quaternion()), spin = ORB.map(() => new THREE.Vector3()), kept = ORB.map(() => new THREE.Quaternion()), lit = ORB.map(() => 1);
  const wayData = new Float32Array(WAYS * 16), wayTex = new THREE.DataTexture(wayData, WAYS, 4, THREE.RGBAFormat, THREE.FloatType), v4 = (n) => Array.from({ length: n }, () => new THREE.Vector4());
  const U = { uM: { value: M }, uR: { value: [...R] }, uRho: { value: [...RHO] }, uT: { value: ORB.map(() => 0) }, uLit: { value: lit }, uDisc: { value: LIGHT }, uShut: { value: 0 }, uFl: { value: 0 }, uSun: { value: new THREE.Vector2() }, uArc: { value: new THREE.Vector3(1.2, 0.6, 0.6) }, uWay: { value: wayTex }, uRun: { value: 0 }, uBeat: { value: 9 }, uFlow: { value: 0 }, uRail: { value: 1 }, uBig: { value: 1 }, uEnd: { value: v4(SECT.length) }, uPl: { value: v4(DISC.length) }, uOff: { value: [...ORB.map((o, k) => HAS[k][0]), DISC.length] } };
  const V = { uHalf: { value: new THREE.Vector2() }, uPx: { value: 2 } };
  const bead = DISC.map((d, i) => ({ a: 0, v: 0, x: 0, y: 0, z: 0, d: 1, r: 0, rho: 9, on: 0, own: 0, off: 0, nm: 0, let: 0, way: 0, sg: 1, order: 0, vis: 0, cov: 0, slot: HAS[d.k].indexOf(i), n: HAS[d.k].length }));
  const key = SECT.map(() => ({ a: 0, r: 1, h: 1, y: 0, base: 1, z: 1, s: 0, f: 0, i: 0, hit: 0, was: '' })), link = LINK.map(() => ({ i: 0, f: 0 }));
  let G, back, ready = false, keptFor = null, flash = 0, was = 0, going = false, sel = null, by = 'none', idle = 0, turn = 0, out = 0, at = [1e5, 0], first = true, beat = 9, still = 3, rate = 0.2, set_ = false;

  // ---- the names round the light, the disciplines' own on the bands, and the larger ones beside a window that is being looked through
  const make = (into, tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; into.append(e); return e; };
  const nameOf = SECT.map((s, j) => { const b = make(dial, 'button', 'hz-n', '<span></span><i></i>'); b.type = 'button'; b.tabIndex = j ? -1 : 0; b.firstChild.textContent = s.name; return b; });
  const bandOf = DISC.map((d) => { const b = make(marks, 'span', 'hb-n'); b.textContent = d.name; return b; });
  const tagOf = DISC.map((d) => { const b = make(marks, 'span', 'hz-d is-on', '<b></b><i></i>'); b.firstChild.textContent = d.name; return b; });
  const FAN = { l: [], r: [] };
  Object.keys(FAN).forEach((side) => SIDE[side].forEach((f) => SECT.forEach((s, j) => { if (s.fam !== f) return; Object.assign(key[j], { side, n: FAN[side].length, u: FAN[side].length }); FAN[side].push({ j }); })));
  const LENS = { l: { on: 0, u: 0, sum: ROWS }, r: { on: 0, u: 0, sum: ROWS } };
  // (their order round the circle, from the foot of the left side over the top to the foot of the right; and the strands in the same order, so that when they swing from one name to another none crosses its neighbour)
  const along = (j) => (key[j].side === 'l' ? ROWS - 1 - key[j].n : ROWS + key[j].n), byRound = (a, b) => along(LINK[a].j) - along(LINK[b].j) || a - b, STRAND = LINK.map((l, n) => n).sort(byRound);

  // where the names stand: level, one step apart, their near ends on a circle round the light, from the top of the screen down to the firm's name. The light is brought to the middle of them
  let arc = null, FS = 12, wide = [], tall = [];
  function lay(K) {
    if (!K.W) return; box.classList.toggle('is-bare', K.W < 700 || K.W < K.H); const u = clamp(K.H / 796, 0.8, 1.3), line = $('.hq-line-m'), em = parseFloat(getComputedStyle(line).fontSize), word = dom.foot.offsetTop + 0.13 * em, tab = document.querySelector('.nav-tab')?.getBoundingClientRect(), nw = tab ? tab.width / 2 + 10 : 0, nh = tab ? tab.height + 8 : 0, edge = dom.solo ? 16 : 44;
    key.forEach((q) => { q.base = 1; q.put = ''; q.tall = 0; }); nameOf.forEach((b, j) => { b.classList.remove('is-two', 'is-pair'); b.classList.toggle('is-left', key[j].side === 'l'); b.style.width = ''; });
    // (as high as they can begin without running in under the nav)
    let top = 20 * u; const foot = word - 13 * u;
    for (let go = 0; go < 2; go++) {
      const all = foot - top, p = all / ROWS, yc = (top + foot) / 2, X = K.W / 2 - edge - 13; FS = clamp(p * 0.68, 10.5, 16.5); box.style.setProperty('--fs', `${FS}px`); key.forEach((q, j) => { q.len0 = nameOf[j].firstChild.offsetWidth; });
      // (the circle as wide as leaves every name its room; one very long name is set in two lines rather than draw the whole of it in)
      const room = (f) => Math.min(...key.map((q, j) => Math.hypot(X - f(q, j), all / 2 - p * (q.n + 0.5)))), most_ = 1.24 * K.hh, long = key.map((q, j) => j).sort((a, b) => key[b].len0 - key[a].len0)[0], one = room((q) => q.len0), two = room((q, j) => q.len0 * (j === long ? 0.5 : 1)), split = Math.min(two, most_) > Math.min(one, most_) * 1.05;
      arc = { Rc: Math.min(split ? two : one, most_), all, top: all / 2, yc, word, p, edge, nw, nh, long: split ? long : -1 };
      const x0 = Math.sqrt(Math.max(arc.Rc ** 2 - (all / 2 - p / 2) ** 2, 0)); if (x0 > nw || top > nh) break; top = nh + 2;
    }
    if (arc.top > arc.Rc * 0.985) { arc.top = arc.Rc * 0.985; arc.all = 2 * arc.top; arc.p = arc.all / ROWS; } // (upright: the whole circle is on the screen, and the marks go all round it)
    K.c.y = K.cy = 1 - arc.yc / K.hh; U.uArc.value.set(arc.Rc / K.hh, arc.top / K.hh, arc.top / K.hh);
    if (arc.long >= 0) { const j = arc.long, q = key[j], b = nameOf[j]; b.classList.add('is-two'); let l = q.len0 * 0.84 * 0.5; do { l *= 1.04; b.style.width = `${Math.ceil(l)}px`; } while (b.offsetHeight > 1.9 * FS && l < q.len0); q.len0 = Math.ceil(l); q.tall = 1.68 * FS; [q, key[FAN[q.side === 'r' ? 'l' : 'r'][q.n].j]].forEach((o) => { o.base = 1.34; }); }
    key.forEach((q) => { q.len = q.len0; }); Object.entries(FAN).forEach(([side, F]) => { let e = 0; F.forEach((f) => { const q = key[f.j]; q.u0 = e + q.base / 2; e += q.base; }); LENS[side].sum = e; }); fan();
    wide = bandOf.map((e) => e.offsetWidth); measure(); if (sel) verbs(K);
    [...dom.nums.children].forEach((e) => { e.style.minWidth = ''; }); const old = shown; tally(WHOLE); [...dom.nums.children].forEach((e) => { e.style.minWidth = `${Math.ceil(e.getBoundingClientRect().width)}px`; }); if (old) tally(old);
  }
  const rimTo = () => arc.Rc;
  const measure = () => { tall = tagOf.map((e) => [e.offsetWidth, e.offsetHeight]); };
  // (down each side, as they are now: one step apart, or, where one is looked at, a lens over it, which leaves it where it stood and draws the others in above and below)
  function fan() {
    Object.entries(FAN).forEach(([side, F]) => {
      const all = arc.all, z = LENS[side], p0 = all / z.sum; let e = 0, before = null, E = 0;
      F.forEach((f) => { const q = key[f.j]; q.big = q.base * (1 + 1.35 * z.on * Math.exp(-(((q.u0 - z.u) / 0.8) ** 2))); e += q.big / 2; q.e = e; e += q.big / 2; if (q.u0 <= z.u) E = q.e; if (before && before.u0 <= z.u && q.u0 > z.u) E = lerp(before.e, q.e, (z.u - before.u0) / (q.u0 - before.u0)); before = q; });
      E = clamp(E || key[F[0].j].e, 0.1, e - 0.1); const at = clamp(z.u * p0, E * p0 * 0.8, all - (e - E) * p0 * 0.8), up = at / E, down = (all - at) / (e - E), even = all / e;
      F.forEach((f) => { const q = key[f.j], held = lerp(up, down, clamp(0.5 + (q.e - E) / q.big, 0, 1)); q.at = lerp(q.e * even, q.e < E ? q.e * up : all - (e - q.e) * down, z.on); q.h = (q.big * lerp(even, held, z.on)) / 2; q.y = arc.top - q.at; const t = Math.asin(clamp(q.y / arc.Rc, -1, 1)); q.r = arc.Rc; q.x = Math.cos(t) * arc.Rc * (side === 'r' ? 1 : -1); q.a = side === 'r' ? t : Math.PI - t; });
    });
  }
  const roomAt = (K, q) => K.W / 2 - arc.edge - Math.abs(q.x) - 13;
  // (what a discipline did to each of its sectors, said beside the name where there is room to say it)
  function verbs(K) {
    nameOf.forEach((b, j) => { b.lastChild.textContent = ''; key[j].len = key[j].len0; if (b.classList.contains('is-pair')) { b.classList.remove('is-pair'); b.style.width = ''; key[j].tall = 0; } });
    if (sel?.kind === 's') { const q = key[sel.i], b = nameOf[sel.i]; if (!q.tall && b.firstChild.textContent.includes(' ') && roomAt(K, q) / q.len0 < 1.7) { b.classList.add('is-pair'); q.len = Math.ceil(q.len0 * 0.62); b.style.width = `${q.len}px`; q.tall = 2 * FS; } }
    if (sel?.kind !== 'd') return;
    const mine = OF[sel.i].filter((n) => !nameOf[LINK[n].j].classList.contains('is-two')); mine.forEach((n) => { nameOf[LINK[n].j].lastChild.textContent = DONE[LINK[n].f]; });
    mine.map((n) => nameOf[LINK[n].j].offsetWidth).forEach((w, x) => { const j = LINK[mine[x]].j; if (w * 1.02 > roomAt(K, key[j])) nameOf[j].lastChild.textContent = ''; else key[j].len = w; });
  }
  // the names where they stand now, as large as there is room for
  function place(K) {
    const few = sel?.kind === 'd' ? DISC[sel.i].to : null, one = sel?.kind === 's' ? key[sel.i] : null, k = K.reduced ? 1 : 1 - Math.exp(-13 * K.dt), away = clamp(K.p / 0.17, 0, 1), dark = 1 - 0.75 * smooth(0.1, 0.8, K.g), out_ = 1 + 0.7 * away * away;
    Object.entries(LENS).forEach(([side, z]) => { const mine = one?.side === side; if (mine) z.u = z.on < 0.02 ? one.u0 : lerp(z.u, one.u0, K.reduced ? 1 : 1 - Math.exp(-20 * K.dt)); z.on += ((mine ? 1 : 0) - z.on) * k; }); fan();
    key.forEach((q, j) => {
      q.z += ((few ? (few.includes(j) ? 1.2 : 0.94) : 1) - q.z) * k;
      const fit = roomAt(K, q) / q.len, slot = 2 * q.h, o = (0.001 + q.seen) * (1 - away) * lerp(dark, 1, clamp(q.hit, 0, 1)), sc = clamp(Math.min((slot / arc.p / q.base) ** 0.94 * q.z, fit, q.tall ? (slot * 0.98) / q.tall : 9), 0.5, 2.5); q.sc = sc;
      const x = K.W / 2 + K.c.x * K.hh + (q.x + 13 * Math.sign(q.x)) * out_, y = K.H / 2 - K.c.y * K.hh - q.y * out_, put = `${x.toFixed(1)} ${y.toFixed(1)} ${q.side === 'r' ? 0 : 3.14159265} ${sc.toFixed(3)} ${o.toFixed(2)}`; if (put === q.put) return; q.put = put;
      const e = nameOf[j].style; e.opacity = o.toFixed(2); e.visibility = o < 0.02 ? 'hidden' : ''; e.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${sc.toFixed(3)}) translate(${q.side === 'r' ? 0 : -100}%, -50%)`;
    });
  }

  // ---- what is looked at
  let shown = null; const tally = (n) => { if (shown && n.every((v, x) => v === shown[x])) return; shown = n; [...dom.nums.children].forEach((e, x) => { e.firstChild.textContent = n[x]; e.lastChild.textContent = COUNT[x][n[x] === 1 ? 0 : 1]; }); };
  const choose = (kind, i, who) => { if ((sel && sel.kind === kind && sel.i === i) || (!sel && !kind)) { if (by !== who) { by = kind ? who : 'none'; hint(); } return; } sel = kind ? { kind, i } : null; by = kind ? who : 'none'; tell_(); };
  const hint = () => { how.textContent = !sel || by === 'self' ? HOW : `${TAP ? 'Tap' : 'Click'} to read what ${sel.kind === 's' ? `each one does in ${SECT[sel.i].name}` : `${DISC[sel.i].name} does in ${DISC[sel.i].to.length === 1 ? 'it' : 'each'}`}`; };
  // (what is written of it opens on the other half of the screen, so that it stays in sight, lit; while it is read nothing else is looked at, and a click beside it puts it away)
  const panel = document.querySelector('.disc-panel'); let reading = false;
  const open = (kind, i) => { if (reading) { panel.querySelector('.close').click(); return; } choose(kind, i, 'hand'); const side = (kind === 's' ? Math.cos(key[i].a) : bead[i].x) > 0 ? 'left' : 'right'; dispatchEvent(new CustomEvent('mm:open', { detail: kind === 's' ? { kind: 'sector', j: i, side } : { kind: 'disc', i: ATLAS.disciplines.findIndex((d) => d.id === DISC[i].id), side } })); };
  let ks = [], outs = []; const rad = [...R];
  function tell_() {
    ks = []; if (K.W) verbs(K); tagOf.forEach((b, i) => { b.lastChild.textContent = ''; }); dial.classList.toggle('is-some', !!sel); hint();
    if (!sel) { tally(WHOLE); return; }
    if (sel.kind === 's') {
      const mine = BY[sel.i].map((n) => LINK[n].i), u = [Math.cos(key[sel.i].a), Math.sin(key[sel.i].a)]; ks = [...new Set(mine.map((i) => DISC[i].k))].sort((a, b) => b - a); BY[sel.i].forEach((n) => { tagOf[LINK[n].i].lastChild.textContent = VERB[LINK[n].f]; });
      // (of those on one orbit, whichever is already nearer a side of the light's way takes that side)
      ks.forEach((k) => { const c = cross(M[k], u); mine.filter((i) => DISC[i].k === k).sort((a, b) => wrap(bead[a].a - c) - wrap(bead[b].a - c)).forEach((i, x) => { bead[i].order = x; }); });
      tally([ks.length, mine.length, 1, mine.length]); if (by !== 'self') said.textContent = `${SECT[sel.i].name}: ${BY[sel.i].map((n) => `${DISC[LINK[n].i].name} ${VERB[LINK[n].f]} it`).join(', ')}.`;
    } else {
      const d = DISC[sel.i], n = d.to.length; tagOf[sel.i].lastChild.textContent = `moves ${n === 1 ? 'one sector' : `${n} sectors`}`; tally([1, 1, n, n]); if (by !== 'self') said.textContent = `${d.name} moves ${d.to.map((j) => SECT[j].name).join(', ')}.`;
    }
    measure();
  }
  // (how far out along the light's way each window stands: evenly, from just clear of the light to well short of the name; an orbit too small for its place opens out to it)
  function aim(K) {
    const n = ks.length, s = sel?.kind === 's'; if (s) { const far = Math.min([0.7, 0.88, 1, 1.05][n - 1], key[sel.i].r / (K.hh * K.s) - 0.27), from = Math.min(LIGHT + 0.16 + (n < 3 ? 0.06 : 0), far); outs = ks.map((k, m) => (n < 2 ? far : lerp(from, far, m / (n - 1)))); }
    for (let k = 0; k < 7; k++) { const m = s ? ks.indexOf(k) : -1, to = m < 0 ? R[k] : Math.max(R[k], outs[m] / 0.92); rad[k] = K.reduced ? to : damp(rad[k], to, 8, K.dt); }
  }
  // what lies under a place on the screen (from the middle, in px): a window, if one is near; beyond the orbits, the sector on that level
  // (measured against the names as they stand at rest, so whatever is pointed at grows just where it was)
  function under(K, x, y) {
    const dx = x - K.c.x * K.hh, dy = y - K.c.y * K.hh, r = Math.hypot(dx, dy), side = dx < 0 ? 'l' : 'r', s = arc.top - dy, p0 = arc.all / LENS[side].sum; let j = -1, t = 10;
    FAN[side].forEach((f) => { const q = key[f.j], d = Math.abs(q.u0 * p0 - s) - (q.base * p0) / 2 - (sel?.i === f.j && sel.kind === 's' ? 2 : 0); if (d < t) { t = d; j = f.j; } });
    const edge = j < 0 ? 1e4 : r / arc.Rc; let i = -1, near = edge > 0.9 ? 4 : 46;
    if (y > K.hh - arc.word) bead.forEach((b, n) => { if (!OF[n].length || b.vis * (1 - b.hid) < 0.5) return; const d = Math.hypot(b.x - x, b.y - y) - b.r - (sel?.kind === 'd' && sel.i === n ? 16 : 0); if (d < near) { near = d; i = n; } });
    return i >= 0 ? { kind: 'd', i } : j >= 0 && edge > 0.72 ? { kind: 's', i: j } : null;
  }
  function look(K) {
    const rd = !!panel?.classList.contains('is-on'); if (rd !== reading) { reading = rd; box.classList.toggle('is-reading', rd); at = [1e5, 0]; } if (reading) { idle = out = 0; box.style.cursor = ''; return; }
    if (K.inT < 0.96 || K.p > 0.04 || K.g > 0.1) { if (sel) choose(null); if (box.style.cursor) box.style.cursor = ''; at = [1e5, 0]; idle = 0; return; }
    const x = K.ms.x * K.hh, y = K.ms.y * K.hh; box.classList.toggle('is-sun', K.inside && Math.hypot(x - K.c.x * K.hh, y - K.c.y * K.hh) < U.uDisc.value * K.hh * K.s && !sel);
    if (K.inside && K.fresh) {
      const far = Math.hypot(x - at[0], y - at[1]); if (far > 2) { at = [x, y]; const u = under(K, x, y); if (u) choose(u.kind, u.i, 'hand'); box.style.cursor = u ? 'pointer' : ''; }
    } else { out += K.dt; at = [1e5, 0]; }
    if (by === 'keys') return; if (K.reduced) { if (!K.inside && by !== 'hand') choose(null); return; }
    if (!K.inside && out > (by === 'hand' ? 4 : 0)) { idle += K.dt; if (idle > (sel ? 3.8 : first ? 1.2 : 2.6)) { idle = 0; first = false; const [kd, id] = ROUND[turn++ % ROUND.length]; if (kd === 'r') choose(null); else choose(kd, kd === 's' ? SI[id] : DISC.findIndex((d) => d.id === id), 'self'); } } else idle = 0;
  }

  // ---- how each orbit should stand
  const P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), q0 = new THREE.Quaternion(), dq = new THREE.Quaternion(), m4 = new THREE.Matrix4();
  // (where an orbit crosses the way from the light toward u, as an angle on it)
  const cross = (m, u) => { const e = m.elements, a = Math.atan2(u[1] * e[0] - u[0] * e[1], u[0] * e[4] - u[1] * e[3]); return (Math.cos(a) * e[0] + Math.sin(a) * e[3]) * u[0] + (Math.cos(a) * e[1] + Math.sin(a) * e[4]) * u[1] < 0 ? a + Math.PI : a; };
  // one that matters: turned no more than it must be to pass before the light, crossing the way to u just r out on the screen
  function pass(q, k, u, r) {
    const R0 = U.uR.value[k]; let want = r; q0.copy(q);
    for (let n = 0; n < 4; n++) {
      const t = Math.atan2(want, 4) + Math.acos(clamp((4 * want) / (R0 * Math.hypot(4, want)), 0.05, 0.97)), c = Math.cos(t), s = Math.sin(t); A.set(-u[0] * s, -u[1] * s, c); B.set(-u[1], u[0], 0); N.set(0, 0, 1).applyQuaternion(q0);
      const f = N.dot(A) < 0 ? -1 : 1, l = clamp(Math.atan2(N.dot(B) * f, N.dot(A) * f), -0.42, 0.42); A.multiplyScalar(Math.cos(l)).addScaledVector(B, Math.sin(l)).multiplyScalar(f); q.copy(q0).premultiply(dq.setFromUnitVectors(N, A));
      // (leaning to one side, it crosses a little nearer or farther than it was asked to: asked again, by as much)
      X.set(1, 0, 0).applyQuaternion(q); Y.set(0, 1, 0).applyQuaternion(q); const a = Math.atan2(u[1] * X.x - u[0] * X.y, u[0] * Y.y - u[1] * Y.x), ca = Math.cos(a), sa = Math.sin(a), g = (ca * X.x + sa * Y.x) * u[0] + (ca * X.y + sa * Y.y) * u[1], z = (ca * X.z + sa * Y.z) * Math.sign(g); want += r - (Math.abs(g) * R0 * 4) / (4 - z * R0);
    }
  }
  // one that does not: turned, if it stands in the way, until it goes round behind
  function clear(q, u) { N.set(0, 0, 1).applyQuaternion(q); const f = N.z < 0 ? -1 : 1, x = (N.x * u[0] + N.y * u[1]) * f; if (x > 0.3) return; const y = Math.max(0.3, -x) - x; A.copy(N).multiplyScalar(f); A.x += y * u[0]; A.y += y * u[1]; q.premultiply(dq.setFromUnitVectors(N, A.normalize().multiplyScalar(f))); }
  function orbits(K, g) {
    lean7(K, M, { tilt: 1.0, sway: 0.3, speed: 0.26, start: 0.2, g: smooth(0, 0.85, g), qs: goal }); const dt = Math.min(K.dt, 0.034);
    // (while something is looked at they stand, only just stirring: from where they were going when it was chosen, or, with the hand on a window, just as they are, so that it stays under the hand)
    if (sel !== keptFor) { keptFor = sel; const here = sel?.kind === 'd' && by === 'hand'; kept.forEach((o, k) => o.copy(here ? Q[k] : goal[k])); }
    if (sel) {
      const q = sel.kind === 's' ? key[sel.i] : null, u = q ? [Math.cos(q.a), Math.sin(q.a)] : [1, 0];
      goal.forEach((o, k) => { o.copy(kept[k]); if (q) { const m = ks.indexOf(k); if (m < 0) clear(o, u); else pass(o, k, u, outs[m]); } else if (k === DISC[sel.i].k) return; o.premultiply(dq.setFromAxisAngle(P.set(u[0], u[1], 0), (q && ks.includes(k) ? 0.02 : 0.05) * Math.sin(K.t * 0.8 + k * 2.1))); });
    }
    for (let k = 0; k < 7; k++) {
      const w = spin[k], want = goal[k], W0 = 8.5, c2 = 2 * 0.82 * W0; if (K.reduced || !ready) { Q[k].copy(want); w.set(0, 0, 0); } else for (let i = 0; i < 2; i++) { const h = dt / 2; dq.copy(Q[k]).invert().premultiply(want); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const s = Math.sqrt(1 - dq.w * dq.w), a = s > 1e-5 ? (2 * Math.acos(clamp(dq.w, -1, 1))) / s : 0; w.x += (dq.x * W0 * W0 * a - w.x * c2) * h; w.y += (dq.y * W0 * W0 * a - w.y * c2) * h; w.z += (dq.z * W0 * W0 * a - w.z * c2) * h; const sp = w.length(); if (sp > 1e-5) Q[k].premultiply(dq.setFromAxisAngle(P.copy(w).normalize(), Math.min(sp, 12) * h)).normalize(); }
      M[k].setFromMatrix4(m4.makeRotationFromQuaternion(Q[k]));
    }
    ready = true;
  }
  // a place on an orbit: where it falls on the screen (px from the middle), how near, how thick the band is there and which way it runs
  const spot = (K, k, a, o) => { const e = M[k].elements, c = Math.cos(a), s = Math.sin(a), r = U.uR.value[k], z = Math.min((c * e[2] + s * e[5]) * r, 3.9), q = K.see((c * e[0] + s * e[3]) * r, (c * e[1] + s * e[4]) * r, z); o.x = q.x * K.hh; o.y = q.y * K.hh; o.z = z; o.d = q.d; o.rho = U.uRho.value[k] * (1 + (cut(k, a - U.uT.value[k]) - 1) * (1 - U.uShut.value)) * K.hh * K.s * q.d; o.tx = c * e[3] - s * e[0]; o.ty = c * e[4] - s * e[1]; return o; };
  const NS = 72, edge = ORB.map(() => new Float32Array(NS * 4)), tmp = {}, mid = {}, one = {}, two = {};
  const hidden = (x, y, z, k) => { for (let j = 0; j < 7; j++) { const e = edge[j], over = z + (j === k ? 0.16 : 0.02); for (let i = 0; i < NS * 4; i += 4) if (e[i + 2] > over && Math.abs(e[i] - x) < e[i + 3] && Math.hypot(e[i] - x, e[i + 1] - y) < e[i + 3]) return true; } return false; };
  // the windows: riding with their bands; those the light is wanted through slide along to where it passes
  function windows(K, px) {
    const dt = Math.min(K.dt, 0.034), u = sel?.kind === 's' ? [Math.cos(key[sel.i].a), Math.sin(key[sel.i].a)] : null, cx = K.c.x * K.hh, cy = K.c.y * K.hh, D = U.uDisc.value * px, unit = px / 342;
    for (let k = 0; k < 7; k++) for (let i = 0; i < NS; i++) { spot(K, k, (i / NS) * TAU, tmp); edge[k].set([tmp.x, tmp.y, tmp.z, tmp.rho], i * 4); }
    DISC.forEach((d, i) => {
      const b = bead[i], k = d.k; let a = (b.slot / b.n) * TAU + k * 0.8 + U.uT.value[k], hold = false; b.size = 0;
      if (u && ks.includes(k)) { const c = cross(M[k], u), n = BY[sel.i].filter((x) => DISC[LINK[x].i].k === k).length; if (d.to.includes(sel.i)) { b.size = (n > 2 ? 7 : n > 1 ? 8.8 : 13) * unit; a = c + (b.order - (n - 1) / 2) * ((2.84 * b.size + 3) / (U.uR.value[k] * px * Math.max(b.d, 1) * Math.max(Math.hypot(b.tx || 1, b.ty || 0), 0.5))); hold = true; } else { const o = wrap(a - c); if (Math.abs(o) < 0.5) a = c + (o < 0 ? -0.5 : 0.5); } } else if (sel?.kind === 'd' && sel.i === i) { b.size = 12 * unit; a = b.a; b.v *= Math.exp(-8 * dt); if (by !== 'hand') a = inView(K, k, b.a); }
      if (K.reduced) { b.a = a; b.v = 0; } else { b.v += (wrap(a - b.a) * (hold ? 80 : 30) - b.v * (hold ? 14 : 9.5)) * dt; b.a += b.v * dt; } b.off = hold ? Math.abs(wrap(a - b.a)) : 0; spot(K, k, b.a, b);
      const want = b.size ? smooth(0.5, 0.1, b.off) : 0; b.on = damp(b.on, want, want > b.on ? 13 : 9, dt); b.big = b.size || b.big || 0; b.r = lerp(Math.min((2.4 + 1.6 * Math.sqrt(d.to.length)) * unit * (0.7 + 0.3 * b.d), 0.6 * b.rho), b.big, b.on);
      const sunk = b.z < 0 ? smooth(D + 3, D - 3, Math.hypot(b.x - cx, b.y - cy)) : 0; b.hid = hidden(b.x, b.y, b.z, k) ? 1 : sunk; b.vis = (1 - b.cov) * smooth(0.35, 0.7, K.inT) * (1 - smooth(0.02, 0.2, K.enter)) * (1 - smooth(0.05, 0.4, K.g)) * (b.z > 3 ? 0 : 1) * lerp(1, smooth(K.hh - arc.word - 2, K.hh - arc.word + 20, b.y) * (Math.abs(b.x) > 80 ? smooth(1, 0.93, Math.hypot(b.x - cx, b.y - cy) / rimTo(b.x - cx, b.y - cy)) : 1), K.words);
    });
  }
  // (a discipline shown by itself, or by the keys, may be out of sight: then its window comes round to the nearest place where it can be seen)
  function inView(K, k, a) { for (let n = 0; n < 80; n++) { const t = a + ((n % 2 ? 1 : -1) * Math.ceil((n % 40) / 2) * TAU) / 40, strict = n < 40; spot(K, k, t, tmp); const x = tmp.x - K.c.x * K.hh, y = tmp.y - K.c.y * K.hh, r = Math.hypot(x, y); if (tmp.z > (n ? 0.1 : 0.02) && tmp.y > K.hh - arc.word + (n ? 40 : 30) && tmp.y < K.hh - (!strict ? 56 : n ? 70 : 62) && r > U.uDisc.value * K.hh * K.s * (n ? 1.15 : 1.08) && r < rimTo(x, y) * (!strict ? 0.95 : n ? 0.84 : 0.88) && !hidden(tmp.x, tmp.y, tmp.z, k)) return t; } return a; }

  // ---- the windows: a light behind each, a dark rim round it
  const bin = [], inst = (n, sizes, vs, fs, order, cuts = 1) => {
    const g = new THREE.InstancedBufferGeometry(), a = {}; strip(g, cuts); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    Object.entries(sizes).forEach(([k, s]) => { a[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a[k]); });
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: V, transparent: true, depthTest: true, depthWrite: false, vertexShader: `uniform vec2 uHalf; ${vs}`, fragmentShader: `precision highp float; uniform float uPx; ${fs}` })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); bin.push(g, m.material); return a;
  };
  const hole = inst(DISC.length, { aD: 4, aZ: 2 }, /* glsl */ `attribute vec4 aD; attribute vec2 aZ; varying vec4 vD; varying vec3 vQ; void main() { vD = aD; vQ = vec3(vec2(position.x * 2.0 - 1.0, position.y) * (aD.z + 12.0), aZ.y); gl_Position = aD.z < 0.2 || aZ.y < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4((aD.xy + vQ.xy) / uHalf, aZ.x, 1.0); }`, /* glsl */ `
    varying vec4 vD; varying vec3 vQ; void main() { float r = length(vQ.xy), on = vD.w, rim = vD.z + mix(2.0, vD.z * 0.42, on), full = clamp((vD.z - r) * uPx + 0.5, 0.0, 1.0), dark = clamp((rim - r) * uPx + 0.5, 0.0, 1.0), ring = clamp((0.7 - abs(r - rim)) * uPx + 0.5, 0.0, 1.0) * on;
      float a = max(dark, ring) * vQ.z; if (a < 0.01) discard; gl_FragColor = vec4(mix(${NIGHT}, ${PAPER}, max(full, ring)), a); }`, 3);
  const deep = (z) => clamp(-z * 0.24, -0.99, 0.99);
  // ---- the strands: 151, one for every link. Each sets out from a place and a way, ends at a place and a way, and is so wide, so bright and so far twisted
  // into a rope. What is looked at changes where each belongs, and they swing over to it, all of them, still running
  const FIELD = ['sr', 'sa', 'sd', 'er', 'ea', 'ed', 'w0', 'w1', 'w2', 'w', 'lum', 'tw', 'lane'], ANG = { sa: 1, sd: 1, ea: 1, ed: 1 }, strand = STRAND.map((n, x) => { const l = LINK[n], m = BY[l.j]; return { n, j: l.j, lane: (m.indexOf(n) + 0.5) / m.length - 0.5, own: (x * 0.618034) % 1, now: null, to: {}, ph: 0.55 * ((key[l.j].n - 11.5) / 11.5) ** 2 + 0.16 * m.indexOf(n) }; });
  function ways(K, px) {
    const hh = K.hh, cx = K.c.x * hh, cy = K.c.y * hh, D = U.uDisc.value * px * 0.97, unit = px / 342, s = sel?.kind === 's' ? key[sel.i] : null, d = sel?.kind === 'd' && OF[sel.i].length ? bead[sel.i] : null, mine = d ? [...OF[sel.i]].sort(byRound) : null, many = Math.ceil(WAYS * 0.58);
    const bx = d ? d.x - cx : 0, by_ = d ? d.y - cy : 0, br = Math.hypot(bx, by_), ba = Math.atan2(by_, bx); let own = 0, gone = 0;
    strand.forEach((q, x) => {
      const t = q.to, h = key[q.j], sg = h.side === 'r' ? 0 : Math.PI;
      const f0 = ((11.5 - h.n) / 11.5) * 1.46, a0 = sg ? Math.PI - f0 : f0; Object.assign(t, { sr: D, sa: a0, sd: a0, er: h.r, ea: h.a, ed: sg + wrap(h.a - sg) * 0.8, w0: (D * 2.7) / ROWS, w1: arc.p * 0.66, w2: 2.2, w: 1.1 * unit, lum: s || d ? 0.15 : 0.66, tw: 0, lane: q.lane });
      if ((s || d) && x % 3 === 1) { /* (a third of them stay where they belong, faint) */ }
      else if (s) Object.assign(t, { sr: D, sa: s.a, sd: s.a, er: s.r, ea: s.a, ed: s.a, w0: 17 * unit, w1: 18 * unit, w2: s.h * 0.95, w: 1.7 * unit, lum: 0.4, tw: 1, lane: (x % 4) / 4 + (((x >> 2) % 38) / 38) * 0.17 });
      else if (d && x % 8 === 3) Object.assign(t, { sr: Math.min(D, br), sa: ba, sd: ba, er: br, ea: ba, ed: ba, w0: 6 * unit, w1: 7 * unit, w2: 7 * unit, w: 1.2 * unit, lum: 0.3, tw: 1, lane: (gone++ % 3) / 3 });
      else if (d) {
        const f = (Math.min(own++, many - 1) / many) * mine.length, e = key[LINK[mine[Math.floor(f)]].j], dir = Math.atan2(e.y - by_, e.x - bx);
        Object.assign(t, { sr: br, sa: ba, sd: ba + wrap(dir - ba) * 0.6, er: e.r, ea: e.a, ed: e.side === 'r' ? 0 : Math.PI, w0: 3 * unit, w1: Math.min(20, 9 + 40 / mine.length) * unit, w2: e.h * 1.1, w: 1 * unit, lum: clamp(0.075 * mine.length, 0.12, 0.8), tw: 0, lane: (f % 1) - 0.5 });
      }
      const o = q.now || (q.now = { ...t }), k = K.reduced || !set_ ? 1 : 1 - Math.exp(-(6.5 + 5 * q.own) * K.dt);
      for (const f of FIELD) o[f] += (ANG[f] ? wrap(t[f] - o[f]) : t[f] - o[f]) * k;
      const c = wayData, i = x * 4, w = WAYS * 4; c[i] = (Math.cos(o.sa) * o.sr) / hh; c[i + 1] = (Math.sin(o.sa) * o.sr) / hh; c[i + 2] = Math.cos(o.sd); c[i + 3] = Math.sin(o.sd);
      c[w + i] = (Math.cos(o.ea) * o.er) / hh; c[w + i + 1] = (Math.sin(o.ea) * o.er) / hh; c[w + i + 2] = Math.cos(o.ed); c[w + i + 3] = Math.sin(o.ed);
      c[2 * w + i] = o.w0 / hh; c[2 * w + i + 1] = o.w1 / hh; c[2 * w + i + 2] = o.w2 / hh; c[2 * w + i + 3] = o.w / hh; c[3 * w + i] = o.lum; c[3 * w + i + 1] = o.tw; c[3 * w + i + 2] = o.lane; c[3 * w + i + 3] = q.ph;
    }); set_ = true; wayTex.needsUpdate = true;
  }
  function light(K) {
    const dt = K.dt, quiet = !sel && !K.reduced && K.inT > 0.97 && K.p < 0.04 && K.g < 0.05;
    // (at rest a beat goes out every few seconds along all of them, and the names light as it lands; held, they run back into the light; let go, they burst out)
    if (quiet) { still += dt; if (still > 5) { still = 0; beat = 0; } } else if (beat > 1.4) still = Math.min(still, 3.4);
    if (beat < 3) { const b = beat; beat += dt * (0.95 + 1.8 * flash); if (b < 1 && beat >= 1 && quiet) key.forEach((q) => { q.hit = Math.max(q.hit, 0.85); }); } U.uBeat.value = beat < 3 ? beat : 9;
    rate = damp(rate, K.reduced ? 0 : (sel ? 0.44 : 0.2) + 1.5 * flash - (going ? 0 : 1.5 * smooth(0, 0.5, K.held)), 7, dt); U.uRun.value += rate * dt;
    U.uFlow.value = smooth(0.35, 0.95, K.inT) * Math.max((1 - smooth(0.35, 0.95, K.g)) * (1 + 0.8 * flash), 1.7 * flash); U.uRail.value = damp(U.uRail.value, sel ? 0.45 : 1, 8, dt);
    // (as it opens the names come from the middle of either side out to its ends)
    const dawn = K.reduced ? 2 : (K.inT - 0.46) / 0.42;
    key.forEach((q, j) => {
      const rise = Math.abs(q.n - 11.5) / 11.5, on = sel?.kind === 's' && sel.i === j; q.seen = smooth(rise * 0.75, rise * 0.75 + 0.2, dawn); if (!q.up && q.seen > 0.3) { q.up = true; if (!K.reduced) q.hit = 1; } q.hit = Math.max(0, q.hit - dt * 1.7, flash > 0.12 ? Math.min(1, flash * 1.5) : 0);
      q.s = damp(q.s, on ? 1 : 0, on ? 17 : 11, dt); q.f = q.s > 0.03 ? Math.min(1.12, q.f + dt * 4) : 0;
    });
    LINK.forEach((l, n) => { const s = link[n], on = sel?.kind === 'd' && l.i === sel.i ? 1 : 0; s.i = damp(s.i, on, on ? 15 : 9, dt); s.f = s.i > 0.03 ? Math.min(1.2, s.f + dt * 3.2) : 0; });
    key.forEach((q, j) => {
      const got = sel?.kind === 's' ? (sel.i === j && q.f > 0.8 ? 1 : 0) : BY[j].reduce((x, n) => x + (link[n].f > 0.8 ? link[n].i : 0), 0); q.i = damp(q.i, Math.min(1, got), got > q.i ? 20 : 12, dt);
      const cls = q.i > 0.5 ? 'is-bright' : q.hit > 0.35 ? 'is-hit' : ''; if (cls !== q.was) { nameOf[j].classList.remove('is-bright', 'is-hit'); if (cls) nameOf[j].classList.add(cls); q.was = cls; }
      U.uEnd.value[j].set(q.x / K.hh, q.y / K.hh, 1 / K.hh, Math.max(q.i, 0.8 * q.hit) + (sel ? 0 : 0.0001));
    });
    bead.forEach((b, i) => { hole.aD.array.set([b.x, b.y, b.r, b.on], i * 4); hole.aZ.array.set([b.on > 0.05 ? -0.985 : deep(b.z + b.rho / (K.hh * K.s) + 0.03), (b.on > 0.05 ? 1 : 1 - (b.z < 0 ? b.hid : 0)) * b.vis], i * 2); });
    Object.values(hole).forEach((a) => { a.needsUpdate = true; });
  }

  // ---- the disciplines' names, lettered on the bands as they pass in front. The grain leaves a plain collar round a window and its name, so that both read
  function letters(K, px) {
    const low = K.hh - arc.word + 12, some = sel ? 0.3 : 1, cx = K.c.x * K.hh, cy = K.c.y * K.hh;
    // (inside the circle of the sectors' names, and clear of the firm's own)
    const clearOf = (x, y) => y > low && y < K.hh - 52 && Math.hypot(x - cx, y - cy) < 0.95 * arc.Rc;
    ORDER.forEach((i) => {
      const b = bead[i], k = DISC[i].k, w = wide[i], f = Math.hypot(b.tx, b.ty), seen = b.on < 0.05 && b.vis > 0.5 && !b.hid, per = U.uR.value[k] * px * b.d; let ok = false;
      if (seen && b.z > 0.1 && f > 0.5) {
        if (b.let < 0.05 && (Math.abs(b.tx) > 0.1 ? b.tx : b.ty) * b.sg < 0) b.sg = -b.sg;
        const off = (b.r + 7 + w / 2) / (per * Math.max(f, 0.6)); spot(K, k, b.a + b.sg * off, mid); const h = Math.hypot(mid.tx, mid.ty), half = w / 2 / (per * Math.max(h, 0.6)); spot(K, k, b.a + b.sg * (off - half), one); spot(K, k, b.a + b.sg * (off + half), two);
        const nx = -mid.ty / h, ny = mid.tx / h, bow = Math.max(...[one, two].map((o) => Math.abs((o.x - mid.x) * nx + (o.y - mid.y) * ny)));
        if (b.tx * b.sg > -0.1 && h > 0.7 && Math.min(one.z, two.z) > 0.05 && Math.min(mid.rho, one.rho, two.rho) > 8.5 + bow && [mid, one, two].every((o) => clearOf(o.x, o.y) && !hidden(o.x, o.y, o.z, k))) { ok = true; b.put = [mid.x, mid.y, Math.atan2(mid.ty * b.sg, mid.tx * b.sg)]; b.span = off + half + 7 / per; }
      }
      b.let = damp(b.let, ok ? 1 : 0, ok ? 5 : 13, K.dt); const o = b.let * some * b.vis, e = bandOf[i].style, side = (b.r + 3.5) / (per * Math.max(f, 0.5)), far = lerp(side, Math.max(b.span || 0, side), smooth(0, 0.5, b.let));
      U.uPl.value[i].set(b.a + (b.sg * (far - side)) / 2, (far + side) / 2, b.z > -0.05 ? clamp(b.vis, 0, 1) : 0, 0);
      if (o < 0.02 || !b.put) { if (e.opacity !== '0') e.opacity = '0'; return; } e.opacity = o.toFixed(2); e.transform = `translate(${(K.W / 2 + b.put[0]).toFixed(1)}px, ${(K.H / 2 - b.put[1]).toFixed(1)}px) rotate(${(-b.put[2]).toFixed(4)}rad) translate(-50%, -50%)`;
    });
  }
  const CORNER = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  function labels(K, px) {
    const cx = K.c.x * K.hh, cy = K.c.y * K.hh, set = [], unit = px / 342, q0 = sel?.kind === 's' ? key[sel.i] : null, mine = q0 ? BY[sel.i].map((n) => LINK[n].i).sort((a, b) => DISC[b].k - DISC[a].k || bead[a].order - bead[b].order) : sel ? [sel.i] : [], low = K.hh - arc.word + 8;
    DISC.forEach((d, i) => {
      const b = bead[i], m = mine.indexOf(i), on = m >= 0 ? smooth(0.5, 0.95, b.on) : 0; b.nm = damp(b.nm, on, on > b.nm ? 16 : 14, K.dt); if (m < 0) return; const [w, h] = tall[i]; let nx = 0, ny = 1, sg = 1;
      if (q0) { nx = -Math.sin(q0.a); ny = Math.cos(q0.a); const same = mine.filter((x) => DISC[x].k === d.k), c = same.indexOf(i); sg = same.length > 1 && c !== (same.length - 1) / 2 ? Math.sign((b.order - (same.length - 1) / 2) * (b.tx * nx + b.ty * ny)) || 1 : m % 2 ? -1 : 1; } else if (b.y > K.hh * 0.62) sg = -1;
      const far = Math.max(b.r + 9, q0 ? lerp(10 * unit, q0.h, clamp((Math.hypot(b.x - cx, b.y - cy) - 90) / (q0.r - 90), 0, 1)) * 1.1 : 0) + 7 + Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2; if (b.y + ny * sg * far + h / 2 > K.hh - 54) sg = -sg; set.push({ i, b, w, h, x: b.x + nx * sg * far, y: b.y + ny * sg * far });
    });
    // (those in one another's way, or over a window, move off up or down; none goes out over the sectors' names, down over the firm's, or up under the nav)
    for (let go = 0; go < 20; go++) set.forEach((q, n) => {
      set.forEach((t, x) => { if (x <= n) return; const dx = (q.w + t.w) / 2 + 6 - Math.abs(q.x - t.x), dy = (q.h + t.h) / 2 + 5 - Math.abs(q.y - t.y); if (dx <= 0 || dy <= 0) return; if (dx < dy) { const s = q.x >= t.x ? 1 : -1; q.x += (s * dx) / 2; t.x -= (s * dx) / 2; } else { const s = q.y >= t.y ? 1 : -1; q.y += (s * dy) / 2; t.y -= (s * dy) / 2; } });
      set.forEach((t) => { const r = t.b.r + 9, dx = q.w / 2 + r - Math.abs(q.x - t.b.x), dy = q.h / 2 + r - Math.abs(q.y - t.b.y); if (dx <= 0 || dy <= 0) return; if (dx < dy) q.x += q.x >= t.b.x ? dx : -dx; else q.y += q.y >= t.b.y ? dy : -dy; });
      for (const [e, f] of CORNER) { const x = q.x + (e * q.w) / 2 - cx, y = q.y + (f * q.h) / 2 - cy, r = Math.hypot(x, y), more = r - rimTo(x, y) + 9; if (more > 0) { q.x -= (x / r) * more; q.y -= (y / r) * more; } }
      q.y = clamp(q.y, low + q.h / 2, K.hh - 54 - q.h / 2);
    });
    // (a window that would peep out from under one of them goes out)
    bead.forEach((b, i) => { const u = mine.length && !mine.includes(i) && set.some((q) => q.b.nm > 0.1 && Math.abs(q.x - b.x) < q.w / 2 + b.r + 3 && Math.abs(q.y - b.y) < q.h / 2 + b.r + 3); b.cov = damp(b.cov, u ? 1 : 0, 14, K.dt); });
    set.forEach((q) => { const b = q.b, dx = q.x - b.x, dy = q.y - b.y, k = b.nm < 0.05 ? 1 : 1 - Math.exp(-14 * K.dt); b.ox = b.ox === undefined ? dx : lerp(b.ox, dx, k); b.oy = b.oy === undefined ? dy : lerp(b.oy, dy, k); });
    DISC.forEach((d, i) => { const b = bead[i], e = tagOf[i].style; if (b.nm < 0.02) { if (e.opacity !== '0') e.opacity = '0'; return; } e.opacity = b.nm.toFixed(2); e.transform = `translate(${(K.W / 2 + b.x + b.ox - tall[i][0] / 2).toFixed(1)}px, ${(K.H / 2 - b.y - b.oy - tall[i][1] / 2).toFixed(1)}px)`; });
  }

  const K = kit(dom, {
    change: [2, 3], enter: [0.03, 0.97], hold: 1.6,
    size(K) { K.c.x = K.cx = 0; lay(K); U.uBig.value = clamp(K.H / 796, 1, 1.4); /* (a larger screen, larger grain, so that it stays as dense) */ K.s = arc ? 0.8 * clamp(arc.Rc / (1.16 * K.hh), 0.42, 1.02) : 0.8; },
    tapped(K) { if (K.p > 0.04 || !arc) return; const u = reading ? { kind: 's', i: 0 } : under(K, K.ms.x * K.hh, K.ms.y * K.hh); if (u) open(u.kind, u.i); },
    step(K) {
      const e = K.enter, g = K.g, px = K.hh * K.s; if (K.held < was) { if (!going) { going = true; flash = was; if (was > 0.25) beat = 0; } } else if (K.held > was || !K.held) going = false; was = K.held; flash = damp(flash, 0, 1.4, K.dt);
      K.c.x = 0; K.c.y = lerp(K.cy, 0, e); place(K); look(K); aim(K);
      for (let k = 0; k < 7; k++) { const t = smooth(k * 0.05, 0.7 + k * 0.05, g), grow = 1 + (e ** 1.9) * (9 + k * 5); U.uR.value[k] = lerp(rad[k], SHUT[k], t) * grow; U.uRho.value[k] = lerp(RHO[k], 0.026, t) * lerp(1, grow, 0.7); U.uT.value[k] = K.t * (k % 2 ? -0.05 : 0.05) * (1 + k * 0.3); }
      U.uDisc.value = (LIGHT * (1 + 0.045 * g) + 0.05 * flash) * (1 + 15 * e ** 6); U.uShut.value = smooth(0.55, 1, g); U.uFl.value = flash;
      orbits(K, g); windows(K, px); ways(K, px);
      // (the light leans to the hand, or to the sector that is looked at; the orbits it goes through come forward, and the others stand back)
      const sun = U.uSun.value, to = sel?.kind === 's' ? [Math.cos(key[sel.i].a) * 0.3, Math.sin(key[sel.i].a) * 0.3] : [K.lean.x * 0.34, K.lean.y * 0.3]; sun.x = damp(sun.x, to[0] * (1 - g), 7, K.dt); sun.y = damp(sun.y, to[1] * (1 - g), 7, K.dt);
      for (let k = 0; k < 7; k++) lit[k] = damp(lit[k], !sel ? 1 : (sel.kind === 's' ? ks.includes(k) : DISC[sel.i].k === k) ? 1.5 : 0.6, 6, K.dt);
      back.set(); back.u.uC.value.set(K.c.x, K.c.y); back.u.uI.value = smooth(0.1, 0.9, K.inT); back.u.uD.value = U.uDisc.value * K.s; back.u.uSh.value = U.uShut.value; back.u.uFl.value = flash; back.u.uCell.value = Math.max(1, Math.round(K.dpr)); back.u.uSome.value = damp(back.u.uSome.value, sel ? 1 : 0, 7, K.dt);
      V.uHalf.value.set(K.W / 2, K.H / 2); V.uPx.value = K.dpr;
      light(K); letters(K, px); labels(K, px); K.say(null); box.classList.toggle('is-away', K.p > 0.05); G.flow(); draw(K, scene);
    },
  });
  back = sheet(K, { uC: { value: new THREE.Vector2() }, uI: { value: 0 }, uD: { value: 0.2 }, uSh: { value: 0 }, uFl: { value: 0 }, uSome: { value: 0 }, uCell: { value: 2 } }, `
    vec2 q = p - uC; float r = length(q), D = uD * uI, noise = hash(floor(gl_FragCoord.xy / uCell)); ${woven ? 'col += vec3(0.04, 0.06, 0.115) * exp(-r * 2.0) * uI;' : ''}
    float glow = exp(-(r - D) / (D * (0.2 + 1.1 * uFl))) * (1.0 - 0.72 * uSh) * uI; if (r > D) col = mix(col, ${PAPER}, step(noise, glow * 0.8) * step(0.02, glow)); else col = ${PAPER} * smoothstep(0.0, 0.1, uI);`, 'uniform vec2 uC; uniform float uI, uD, uSh, uFl, uSome, uCell;');
  const flow = look_.flow;
  G = await grain(K, {
    w: look_.w, h: look_.h, solid: true, round: 480, uniforms: U, push: 1.15, ...(woven ? {} : { ink: PAPER }), dim: 'max(smoothstep(-0.2, -0.44, s.y), 0.7 * names(s.xy - uC))',
    solidInk: `uniform float uDisc, uG; void main() { if (uIn < 0.5 || vP.z > 3.6 || (vP.z < -uG * 1.5 && length(vS - uC) < uDisc * uS)) discard; c = vec4(${NIGHT}, 1.0); }`,
    // (7 the strands; 8 the circle; 9 the names' marks on it; the rest the orbits' own)
    fill() {
      const z = rnd(), g = () => { const v = gauss() * 0.42; return Math.abs(v) > 1 ? rnd() * 2 - 1 : v; };
      if (z < flow) return [[7, rnd(), g(), rnd()], [Math.floor(rnd() * WAYS), rnd(), rnd(), rnd()]];
      if (z < flow + 0.022) return [[8, rnd(), g(), rnd()], [0, 0, rnd(), rnd()]];
      if (z < flow + 0.036) return [[9, rnd(), rnd() * 2 - 1, rnd()], [Math.floor(rnd() * SECT.length), 0, rnd(), rnd()]];
      const k = some([0.27, 0.21, 0.17, 0.13, 0.1, 0.07, 0.05]);
      if (woven) { let a, b, c, q = 0; do { a = rnd(); b = rnd() * TAU; c = weave(k, a, b); q++; } while (rnd() > 0.16 + 0.84 * c * c && q < 12); return [[k, a * TAU, b, rnd()], [0.95 + 0.09 * c + gauss() * 0.012 + (rnd() < 0.03 ? Math.abs(gauss()) * 0.22 : 0), c, rnd(), rnd()]]; }
      const a = rnd(), b = rnd() * TAU; return [[k, a * TAU, b, rnd()], [1 + gauss() * 0.008, weave(k, a, b), rnd(), rnd()]];
    },
    glsl: /* glsl */ `uniform mat3 uM[7]; uniform float uR[7], uRho[7], uT[7], uLit[7], uDisc, uShut, uFl, uRun, uBeat, uFlow, uRail, uBig; uniform vec2 uSun; uniform vec3 uArc; uniform vec4 uEnd[${SECT.length}], uPl[${DISC.length}]; uniform int uOff[8]; uniform sampler2D uWay;
      // (where the sectors' names stand the grain is quieter: outside the circle, as far up and down as they go)
      float names(vec2 d) { return smoothstep(uArc.x, uArc.x + 0.04, length(d)) * smoothstep(uArc.y + 0.05, uArc.y, d.y) * smoothstep(-uArc.z - 0.05, -uArc.z, d.y); }
      // (cut by hand: an orbit is nowhere quite the same thickness)
      float thick(int k, float a) { return uRho[k] * (1.0 + ${rough.toFixed(1)} * (1.0 - uShut) * (0.34 * sin(a * 2.0 + float(k) * 1.7) + 0.16 * sin(a * 5.0 - float(k)) + 0.05 * sin(a * 13.0 + float(k) * 3.0))); }
      vec3 orbit(int k, float a, float b, float r, out vec3 n) { vec2 d = vec2(cos(a + uT[k]), sin(a + uT[k])); n = uM[k] * vec3(d * cos(b), sin(b)); return uM[k] * vec3(d * uR[k], 0.0) + n * thick(k, a) * r; }
      // (the plain collar round a window and its name)
      float collar(int k, float a) { float m = 1.0; for (int i = uOff[k]; i < uOff[k + 1]; i++) { float x = abs(mod(a - uPl[i].x + 3.14159265, 6.28318531) - 3.14159265); m *= 1.0 - uPl[i].z * smoothstep(uPl[i].y + 0.008, uPl[i].y, x); } return m; }
      vec3 flat_(vec2 q, float z) { return vec3(q * (4.0 - z) / (4.0 * uS), z); }
      // the strands: a place t along one; the grain runs, and faster than it the light goes out in crests, sharp before and thinning behind
      vec3 strand(vec4 a, vec4 b, out float tone, out float size) {
        int r = int(b.x + 0.5); vec4 A = texelFetch(uWay, ivec2(r, 0), 0), B = texelFetch(uWay, ivec2(r, 1), 0), C = texelFetch(uWay, ivec2(r, 2), 0), D = texelFetch(uWay, ivec2(r, 3), 0);
        float t = fract(a.y + uRun * (0.7 + 0.6 * b.y)), s = 1.0 - t, L = length(B.xy - A.xy); vec2 p1 = A.xy + A.zw * L * 0.36, p2 = B.xy - B.zw * L * 0.42;
        vec2 p = s * s * s * A.xy + 3.0 * s * s * t * p1 + 3.0 * s * t * t * p2 + t * t * t * B.xy, d = normalize(s * s * (p1 - A.xy) + 2.0 * s * t * (p2 - p1) + t * t * (B.xy - p2) + vec2(1e-6, 0.0));
        float x = fract(D.w - 3.0 * t + 3.0 * uRun), crest = exp(-4.2 * x), k = uBeat - t, hit = step(0.0, k) * exp(-k * 8.0), th = 6.28318531 * (D.z + 1.6 * t - uRun * 0.8), face = mix(1.0, 0.12 + 0.88 * smoothstep(-0.5, 0.9, cos(th)), D.y);
        float W = s * s * C.x + 2.0 * s * t * C.y + t * t * C.z, y = 0.5 * W * mix(2.0 * D.z, sin(th), D.y) + a.z * C.w * (0.75 + 0.7 * crest + 0.9 * hit) * mix(1.0, 0.7, t);
        vec2 at = (p + vec2(-d.y, d.x) * y); float lum = step(uDisc * uS * 0.985, length(at)) * D.x * face * (mix(0.1, 0.5, D.y) + 1.35 * crest + 1.7 * hit) * (1.0 + 1.1 * exp(-t * 9.0)) * uFlow * smoothstep(1.0, 0.985, t);
        tone = step(b.z, lum) * (0.72 + 0.28 * max(crest, hit)) * (1.0 - smoothstep(0.55, 0.9, uEnter)); size = (0.72 + 0.4 * max(crest, hit) * b.w) * uBig; return flat_(at * (1.0 + 2.5 * pow(uEnter, 1.5)), -0.04);
      }
      vec3 spot(vec4 a, vec4 b, out vec3 n, out float tone, out float size) {
        int k = int(a.x + 0.5); float fade = 1.0 - smoothstep(0.7, 0.95, uEnter); n = vec3(0.0, 0.0, 1.0);
        if (k == 7) return strand(a, b, tone, size);
        if (k == 8) { float y = mix(-uArc.z, uArc.y, fract(a.y * 2.0)), px = 0.0022, e = min(y + uArc.z, uArc.y - y); tone = step(b.z, 0.5 * uRail * uFlow * smoothstep(0.0, 0.03, e)) * 0.8 * (1.0 - smoothstep(0.02, 0.15, uEnter)); size = 0.7; return flat_(vec2(sqrt(max(uArc.x * uArc.x - y * y, 0.0)) * (a.y < 0.5 ? -1.0 : 1.0), y) * (1.0 + a.z * px / uArc.x), -0.03); }
        if (k == 9) { vec4 e = uEnd[int(b.x + 0.5)]; float on = clamp(e.w, 0.0, 1.0); tone = step(b.z, mix(0.55 * uRail, 1.0, on) * uFlow) * mix(0.9, 1.8, on) * (1.0 - smoothstep(0.02, 0.15, uEnter)); size = 0.75; return flat_(e.xy + vec2(sign(e.x) * (a.y * 7.0 - 1.0), a.z * mix(0.45, 1.3, on)) * e.z, -0.02); }
        vec3 p = orbit(k, a.y, a.z, b.x, n), l = vec3(uSun, 0.0) - p; float r = length(l), d1 = max(dot(n, l / max(r, 1e-3)), 0.0), bare = collar(k, a.y + uT[k]), lum, run = exp(-4.0 * fract(uRun * 0.42 * (mod(float(k), 2.0) < 0.5 ? 1.0 : -1.0) * 1.0 + float(k) * 0.37 - a.y / 6.28318531)); // (and a crest of light runs round each orbit)
        ${woven ? `float c = b.y, d2 = max(dot(n, normalize(vec3(uLean.x * 1.6 - 0.5, 0.9 + uLean.y, 0.9) - p * 0.4)), 0.0);
        tone = (0.02 + 1.15 * pow(d1, 1.25) / (0.6 + 0.6 * r) * (1.0 + uFl) + 0.78 * pow(d2, 1.5)) * (0.12 + 0.88 * c * c) * uLit[k] * (0.9 + 0.9 * run) * mix(1.0, 0.25, uShut); tone *= smoothstep(-0.12, 0.1, n.z) * mix(0.02, 1.0, bare) * fade; if (p.z < -uG * 1.5 && length(p.xy * 4.0 / (4.0 - p.z)) < uDisc) tone = 0.0; size = (0.72 + 0.62 * b.z * b.z) * uBig; return p;`
        : `float edge = pow(1.0 - abs(n.z), 3.0) * step(0.0, p.z) * 0.12;
        lum = (d1 * 1.7 / (0.55 + 0.9 * r) * (0.35 + 0.65 * b.y) + edge) * uLit[k] * (0.9 + 0.8 * run) * (1.0 + uFl) + (1.0 - step(uLit[k], 1.05)) * 0.2 * b.y * (uLit[k] - 1.0); lum = mix(lum, 0.02, uShut);
        tone = step(b.w, lum * bare) * step(-0.05, n.z) * fade; size = 0.85 * uBig; return p;`} }`,
  });
  if (!G) return K;
  scene.add(back.mesh); G.add(scene); K.bin.push(...bin, wayTex);
  nameOf.forEach((b, j) => {
    b.addEventListener('click', () => open('s', j));
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) choose('s', j, 'keys'); }); b.addEventListener('blur', () => { if (by === 'keys') { by = 'hand'; out = 0; } });
  });
  const order = [...FAN.l, ...FAN.r].map((f) => f.j);
  dial.addEventListener('keydown', (e) => { const w = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], j = nameOf.indexOf(document.activeElement); if (!w || j < 0) return; e.preventDefault(); const to = order[(order.indexOf(j) + w + 48) % 48]; nameOf[j].tabIndex = -1; nameOf[to].tabIndex = 0; nameOf[to].focus({ focusVisible: true }); });
  hint(); const stop = K.stop; K.stop = () => { stop(); box.classList.remove('is-reading', 'is-sun', 'is-away'); dial.replaceChildren(); marks.replaceChildren(); tally(WHOLE); };
  K.handle.pick = (kind, i, n = 90) => { K.inside = false; choose(kind, typeof i === 'string' ? (kind === 's' ? SI[i] : DISC.findIndex((d) => d.id === i)) : i, 'keys'); for (let x = 0; x < n; x++) K.handle.go(1 / 60); };
  K.handle.rest = (n = 90) => { K.inside = false; choose(null); by = 'keys'; for (let x = 0; x < n; x++) K.handle.go(1 / 60); };
  K.handle.reach = (i) => OF[i].length; K.handle.state = () => ({ sel, by, bead, key, arc, link, spin, strand, light: LIGHT, beat: (t) => { beat = t; still = 0; } });
  K.start(); document.fonts?.ready.then(() => lay(K)); return K;
}
