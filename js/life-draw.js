// The life's drawings (23 Nov; js/life.js tells the story): the egg, the caterpillar, the chrysalis, the butterfly and
// a wing being made, engraved: fine lines and hatching in one ink, as a natural-history plate prints them, on the page's
// own ground (ink on the paper, silver on the night). The butterfly is Metamorph's own: a monarch's veins and dark margins
// with white dots, and on each hindwing an eyespot of seven fine rings, the orbits.
//
// Every drawing takes a 2D context in CSS pixels and the inks I: { ink, ground, gold } as [r, g, b] (ground fills a
// drawing so it covers what is behind it; gold is only the chrysalis's dots, as a monarch's are).

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
export const rgba = (c, a = 1) => `rgba(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}, ${a})`;
// (the brand's dawn, js/brand.js: the deep, the blue hour, first light: the colour that comes into the made wing)
const DAWN = [[22, 36, 92], [47, 81, 200], [79, 124, 240], [183, 200, 246]];

// a smooth line through points (the midpoints joined by curves through each point)
function through(g, pts, closed = false) {
  const n = pts.length;
  if (n < 2) return;
  if (closed) {
    const m = (i) => [(pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2];
    let s = m(n - 1);
    g.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) { const e = m(i); g.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); }
    g.closePath();
    return;
  }
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  g.lineTo(pts[n - 1][0], pts[n - 1][1]);
}
// a little steady noise (the same every frame for the same seed)
// the shadow a thing above the page casts on it (the life on the glass): its shape, filled, blurred, offset; drawn far off
// the canvas so only the shadow lands (it works wherever canvas shadows do)
export function castShadow(g, path, { dx = 6, dy = 10, blur = 8, alpha = 0.2 } = {}) {
  if (alpha <= 0.001) return;
  const k = g.getTransform().a || 1;
  g.save();
  g.shadowColor = `rgba(0, 0, 0, ${alpha})`;
  g.shadowBlur = blur * k;
  g.shadowOffsetX = (6000 + dx) * k;
  g.shadowOffsetY = dy * k;
  g.translate(-6000, 0);
  g.fillStyle = '#000';
  g.beginPath();
  path(g);
  g.fill();
  g.restore();
}
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------- the egg

// a monarch's egg: a small ribbed dome, upright on the letter; once hatched, its top bitten open
export function drawEgg(g, x, y, s, I, hatched = 0) {
  const w = s * 0.62, h = s;
  g.save();
  g.translate(x, y);
  g.beginPath();
  const top = hatched ? -h * (1 - 0.32 * hatched) : -h;
  g.moveTo(-w / 2, 0);
  g.bezierCurveTo(-w * 0.62, -h * 0.5, -w * 0.34, top, 0, top);
  g.bezierCurveTo(w * 0.34, top, w * 0.62, -h * 0.5, w / 2, 0);
  g.closePath();
  // (24 Nov: glass, as the butterfly's; its ribs and rim are wire, in the ink lines below)
  const kp = paperOf(I);
  g.fillStyle = rgbaA(mixA([40, 60, 140, 0.8], [214, 222, 244, 0.95], kp));
  g.fill();
  g.lineWidth = Math.max(0.6, s * 0.08);
  g.strokeStyle = rgba(I.ink, 0.95);
  g.stroke();
  // its ribs, running up to the crown
  g.lineWidth = Math.max(0.4, s * 0.045);
  g.strokeStyle = rgba(I.ink, 0.55);
  for (let k = -2; k <= 2; k++) {
    g.beginPath();
    g.moveTo(k * w * 0.17, -h * 0.04);
    g.quadraticCurveTo(k * w * 0.2, -h * 0.55, k * w * 0.07, top * 0.92);
    g.stroke();
  }
  if (hatched) {
    // the bitten rim
    g.beginPath();
    for (let k = 0; k <= 6; k++) g.lineTo(mix(-w * 0.3, w * 0.3, k / 6), top + (k % 2 ? 1 : -1) * s * 0.06);
    g.strokeStyle = rgba(I.ink, 0.8);
    g.stroke();
  }
  g.restore();
}

// ---------------------------------------------------------------- the caterpillar

// spine: points from tail to head; R its body's radius; o: { side (which way is its back), t (time, for the
// filaments), lift (the head raised, alert) }. Bands as a monarch's: a dark band, a pale one, a fine line, each segment.
export function drawCaterpillar(g, spine, R, I, o = {}) {
  const n = spine.length;
  if (n < 3) return;
  const side = o.side ?? 1, t = o.t || 0;
  const tan = [], dor = [], rad = [];
  for (let i = 0; i < n; i++) {
    const a = spine[Math.max(0, i - 1)], b = spine[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l; ty /= l;
    tan.push([tx, ty]);
    dor.push([ty * side, -tx * side]);
    const u = i / (n - 1);
    rad.push(R * (u < 0.12 ? mix(0.6, 1, u / 0.12) : u > 0.86 ? mix(1, 0.82, (u - 0.86) / 0.14) : 1));
  }
  const D = spine.map((p, i) => [p[0] + dor[i][0] * rad[i], p[1] + dor[i][1] * rad[i]]);
  const V = spine.map((p, i) => [p[0] - dor[i][0] * rad[i], p[1] - dor[i][1] * rad[i]]);
  // (the outline from a finer spine: each segment a little fuller in its middle than at its joints)
  const fine = (sgn) => {
    const out = [];
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 3; k++) {
      const f = k / 3, r = mix(rad[i], rad[i + 1], f) * (0.93 + 0.07 * Math.sin(Math.PI * f)) * sgn;
      const d = [mix(dor[i][0], dor[i + 1][0], f), mix(dor[i][1], dor[i + 1][1], f)];
      out.push([mix(spine[i][0], spine[i + 1][0], f) + d[0] * r, mix(spine[i][1], spine[i + 1][1], f) + d[1] * r]);
    }
    out.push(sgn > 0 ? D[n - 1] : V[n - 1]);
    return out;
  };
  const cap = (i, dir) => {
    const out = [], p = spine[i], d = dor[i], tg = tan[i], r = rad[i];
    for (let k = 1; k < 6; k++) {
      const a = (k / 6) * Math.PI;
      const c = Math.cos(a), s = Math.sin(a) * dir;
      out.push([p[0] + (d[0] * c + tg[0] * s) * r, p[1] + (d[1] * c + tg[1] * s) * r]);
    }
    return out;
  };
  const outline = [...fine(1), ...cap(n - 1, 1), ...fine(-1).reverse(), ...cap(0, -1).reverse()];
  const lw = Math.max(0.5, R * 0.16), top = clamp(o.top || 0, 0, 1);
  if (o.shadow) castShadow(g, (gg) => through(gg, outline, true), o.shadow);
  // (24 Nov, the user: "make the caterpillar match the style" of the butterfly, the way in's) a body of glass in a cage
  // of silver wire: the glass holding the blue hour along its back and a maroon dusk along its belly, a wire ring at each
  // segment, a wire down its back, its outline the heavier wire; legs and filaments of wire, the filaments tipped with
  // lacquer; the head a lacquer bead. st.style 'engraved' keeps the monarch's bands.
  if (o.style !== 'engraved') {
    const k = paperOf(I), t = o.t || 0;
    const WD = mixA([110, 118, 134, 0.95], [40, 45, 54, 0.95], k), WL = mixA([242, 244, 248, 1], [196, 202, 212, 1], k);
    const wl = Math.max(0.45, R * 0.13);
    const wire = (draw, w) => {
      g.strokeStyle = rgbaA(WD); g.lineWidth = w * 1.7; g.beginPath(); draw(); g.stroke();
      g.strokeStyle = rgbaA(WL); g.lineWidth = w * 0.8; g.beginPath(); draw(); g.stroke();
    };
    const tip = (x, y, r) => {
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = '#07080a'; g.fill();
      g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, r * 0.35, 0, TAU); g.fillStyle = 'rgba(255, 255, 255, .6)'; g.fill();
    };
    g.save();
    g.lineJoin = g.lineCap = 'round';
    // the filaments, behind: wire, tipped with lacquer
    const FL = o.fil ?? 1;
    const fil = (i, len, fwd, wob, sd = 1) => {
      const p = sd > 0 ? D[i] : V[i], d = [dor[i][0] * sd, dor[i][1] * sd], tg = tan[i];
      [-0.22, 0.22].forEach((sp, kk) => {
        const w = Math.sin(t * 2.3 + kk * 1.7 + i) * 0.18 + wob;
        const ex = p[0] + d[0] * Math.cos(sp + w) * len + tg[0] * fwd * len * 0.7 + tg[0] * sp * len * 0.4;
        const ey = p[1] + d[1] * Math.cos(sp + w) * len + tg[1] * fwd * len * 0.7 + tg[1] * sp * len * 0.4;
        wire(() => { g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[0] + d[0] * len * 0.7 + tg[0] * fwd * len * 0.1, p[1] + d[1] * len * 0.7 + tg[1] * fwd * len * 0.1, ex, ey); }, wl * 0.55);
        tip(ex, ey, Math.max(0.7, R * 0.16));
      });
    };
    if (FL > 0.05) {
      fil(n - 3, R * 2.6 * FL, 1, (o.lift || 0) * 0.3);
      fil(2, R * 1.5 * FL, -1, 0);
      if (top > 0) { g.globalAlpha = top; fil(n - 3, R * 2.6 * FL, 1, (o.lift || 0) * 0.3, -1); fil(2, R * 1.5 * FL, -1, 0, -1); g.globalAlpha = 1; }
    }
    // the legs: short wires on its underside (both sides seen from above)
    const legs = (P, sgn) => wire(() => {
      [n - 3, n - 4, n - 5].forEach((i) => { const p = P[i], d = dor[i], tg = tan[i]; g.moveTo(p[0], p[1]); g.lineTo(p[0] + sgn * d[0] * R * 0.42 + tg[0] * R * 0.18, p[1] + sgn * d[1] * R * 0.42 + tg[1] * R * 0.18); });
      [1, 3, 4, 5, 6].forEach((i) => { const p = P[i], d = dor[i]; g.moveTo(p[0], p[1]); g.lineTo(p[0] + sgn * d[0] * R * 0.36, p[1] + sgn * d[1] * R * 0.36); });
    }, wl * 0.6);
    legs(V, -1);
    if (top > 0) { g.globalAlpha = top; legs(D, 1); g.globalAlpha = 1; }
    // the glass body, its colour across it as a tube's would lie: a glint and the blue hour along its back, maroon dusk
    // along its belly
    g.beginPath();
    through(g, outline, true);
    g.fillStyle = rgbaA(mixA([16, 26, 64, 0.7], [236, 239, 248, 0.82], k));
    g.fill();
    g.save();
    g.beginPath();
    through(g, outline, true);
    g.clip();
    const mid = n >> 1, c0 = spine[mid], dm = dor[mid];
    const grd = g.createLinearGradient(c0[0] + dm[0] * R * 1.1, c0[1] + dm[1] * R * 1.1, c0[0] - dm[0] * R * 1.1, c0[1] - dm[1] * R * 1.1);
    grd.addColorStop(0, rgbaA(mixA([200, 210, 245, 0.35], [255, 255, 255, 0.55], k)));
    grd.addColorStop(0.3, rgbaA(mixA([60, 100, 220, 0.55], [79, 124, 240, 0.34], k)));
    grd.addColorStop(0.7, rgbaA(mixA([152, 92, 140, 0.5], [140, 48, 80, 0.32], k)));
    grd.addColorStop(1, rgbaA(mixA([152, 92, 140, 0.15], [140, 48, 80, 0.08], k)));
    g.fillStyle = grd;
    g.fillRect(Math.min(...outline.map((q) => q[0])) - 2, Math.min(...outline.map((q) => q[1])) - 2, 4 + Math.max(...outline.map((q) => q[0])) - Math.min(...outline.map((q) => q[0])), 4 + Math.max(...outline.map((q) => q[1])) - Math.min(...outline.map((q) => q[1])));
    // a wire ring at each segment, curved as round a tube, and one down its back
    wire(() => {
      for (let i = 1; i < n - 1; i++) {
        const c = spine[i], d = dor[i], tg = tan[i], r = rad[i] * 1.04;
        g.moveTo(c[0] + d[0] * r, c[1] + d[1] * r);
        g.quadraticCurveTo(c[0] + tg[0] * r * 0.45, c[1] + tg[1] * r * 0.45, c[0] - d[0] * r, c[1] - d[1] * r);
      }
    }, wl * 0.55);
    wire(() => { spine.forEach((c, i) => { const x = c[0] + dor[i][0] * rad[i] * 0.45, y = c[1] + dor[i][1] * rad[i] * 0.45; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); }, wl * 0.45);
    g.restore();
    wire(() => through(g, outline, true), wl);
    // the head: a bead of black lacquer
    const h = spine[n - 1], hr = rad[n - 1] * 0.86, hc = [h[0] + tan[n - 1][0] * hr * 0.4, h[1] + tan[n - 1][1] * hr * 0.4];
    tip(hc[0], hc[1], hr);
    g.restore();
    return;
  }
  g.save();
  g.lineJoin = g.lineCap = 'round';
  // the filaments, behind the body: a long pair behind the head, a short pair near the tail (seen from above, a pair
  // each side)
  const fil = (i, len, fwd, wob, sd = 1) => {
    const p = sd > 0 ? D[i] : V[i], d = [dor[i][0] * sd, dor[i][1] * sd], tg = tan[i];
    [-0.22, 0.22].forEach((sp, k) => {
      const w = Math.sin(t * 2.3 + k * 1.7 + i) * 0.18 + wob;
      const ex = p[0] + (d[0] * Math.cos(sp + w) * len) + tg[0] * fwd * len * 0.7;
      const ey = p[1] + (d[1] * Math.cos(sp + w) * len) + tg[1] * fwd * len * 0.7;
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.quadraticCurveTo(p[0] + d[0] * len * 0.7 + tg[0] * fwd * len * 0.1, p[1] + d[1] * len * 0.7 + tg[1] * fwd * len * 0.1, ex + tg[0] * sp * len * 0.4, ey + tg[1] * sp * len * 0.4);
      g.stroke();
    });
  };
  g.strokeStyle = rgba(I.ink, 0.9);
  g.lineWidth = lw * 0.7;
  // (o.fil: their length; drawn in as it pupates)
  const FL = o.fil ?? 1;
  if (FL > 0.05) {
    fil(n - 3, R * 2.6 * FL, 1, (o.lift || 0) * 0.3);
    fil(2, R * 1.5 * FL, -1, 0);
    if (top > 0) { g.globalAlpha = top; fil(n - 3, R * 2.6 * FL, 1, (o.lift || 0) * 0.3, -1); fil(2, R * 1.5 * FL, -1, 0, -1); g.globalAlpha = 1; }
  }
  // the legs on its underside: three true legs by the head, the prolegs along the middle
  g.lineWidth = lw * 1.2;
  [n - 3, n - 4, n - 5].forEach((i) => { const p = V[i], d = dor[i], tg = tan[i]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] - d[0] * R * 0.42 + tg[0] * R * 0.18, p[1] - d[1] * R * 0.42 + tg[1] * R * 0.18); g.stroke(); });
  [1, 3, 4, 5, 6].forEach((i) => { const p = V[i], d = dor[i]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] - d[0] * R * 0.36, p[1] - d[1] * R * 0.36); g.stroke(); });
  if (top > 0) {
    g.globalAlpha = top;
    [n - 3, n - 4, n - 5].forEach((i) => { const p = D[i], d = dor[i], tg = tan[i]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + d[0] * R * 0.42 + tg[0] * R * 0.18, p[1] + d[1] * R * 0.42 + tg[1] * R * 0.18); g.stroke(); });
    [1, 3, 4, 5, 6].forEach((i) => { const p = D[i], d = dor[i]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + d[0] * R * 0.36, p[1] + d[1] * R * 0.36); g.stroke(); });
    g.globalAlpha = 1;
  }
  // the body
  g.beginPath();
  through(g, outline, true);
  g.fillStyle = rgba(I.ground);
  g.fill();
  g.lineWidth = lw;
  g.strokeStyle = rgba(I.ink);
  g.stroke();
  // the bands, curved across it as a cylinder's would be
  g.save();
  g.beginPath();
  through(g, outline, true);
  g.clip();
  const band = (i, f, w, a) => {
    const j = Math.min(n - 2, i);
    const c = [mix(spine[j][0], spine[j + 1][0], f), mix(spine[j][1], spine[j + 1][1], f)];
    const d = [mix(dor[j][0], dor[j + 1][0], f), mix(dor[j][1], dor[j + 1][1], f)];
    const tg = tan[j], r = mix(rad[j], rad[j + 1], f) * 1.04;
    g.lineWidth = w;
    g.strokeStyle = rgba(I.ink, a);
    g.beginPath();
    g.moveTo(c[0] + d[0] * r, c[1] + d[1] * r);
    g.quadraticCurveTo(c[0] + tg[0] * r * 0.45, c[1] + tg[1] * r * 0.45, c[0] - d[0] * r, c[1] - d[1] * r);
    g.stroke();
  };
  // (each segment: a broad dark band of close fine lines, a pale band stippled, a single fine line, and the white)
  for (let i = 0; i < n - 2; i++) {
    [0.05, 0.11, 0.17, 0.23, 0.29, 0.35].forEach((f) => band(i, f, lw * 0.55, 0.95));
    band(i, 0.68, lw * 0.4, 0.7);
    g.fillStyle = rgba(I.ink, 0.55);
    for (let k = 0; k < 4; k++) {
      const f = 0.44 + 0.16 * hash(i * 31 + k), q = (hash(i * 17 + k * 3) - 0.5) * 1.5;
      const c = [mix(spine[i][0], spine[i + 1][0], f), mix(spine[i][1], spine[i + 1][1], f)];
      g.fillRect(c[0] + dor[i][0] * rad[i] * q - 0.35, c[1] + dor[i][1] * rad[i] * q - 0.35, 0.7, 0.7);
    }
  }
  // the shade along its underside
  g.fillStyle = rgba(I.ink, 0.5);
  for (let i = 1; i < n - 1; i++) {
    for (let k = 0; k < 3; k++) {
      const f = hash(i * 7 + k), q = 0.55 + 0.3 * hash(i * 13 + k);
      const p = [mix(spine[i][0], spine[i + 1 < n ? i + 1 : i][0], f), mix(spine[i][1], spine[i + 1 < n ? i + 1 : i][1], f)];
      g.fillRect(p[0] - dor[i][0] * rad[i] * q - 0.4, p[1] - dor[i][1] * rad[i] * q - 0.4, 0.8, 0.8);
    }
  }
  g.restore();
  // the head: outlined, its two dark stripes engraved across it
  const h = spine[n - 1], hr = rad[n - 1] * 0.86, hc = [h[0] + tan[n - 1][0] * hr * 0.4, h[1] + tan[n - 1][1] * hr * 0.4];
  g.beginPath();
  g.arc(hc[0], hc[1], hr, 0, TAU);
  g.fillStyle = rgba(I.ground);
  g.fill();
  g.save();
  g.clip();
  g.strokeStyle = rgba(I.ink, 0.95);
  g.lineWidth = lw * 0.5;
  for (let k = -3; k <= 3; k++) {
    if (k === 0) continue;
    const o = k * hr * 0.26;
    g.beginPath();
    g.moveTo(hc[0] + tan[n - 1][0] * o - dor[n - 1][0] * hr, hc[1] + tan[n - 1][1] * o - dor[n - 1][1] * hr);
    g.lineTo(hc[0] + tan[n - 1][0] * o + dor[n - 1][0] * hr, hc[1] + tan[n - 1][1] * o + dor[n - 1][1] * hr);
    g.stroke();
  }
  g.restore();
  g.beginPath();
  g.arc(hc[0], hc[1], hr, 0, TAU);
  g.strokeStyle = rgba(I.ink);
  g.lineWidth = lw;
  g.stroke();
  g.restore();
}

// ---------------------------------------------------------------- the chrysalis

// (x, y): where it hangs from (the top of its stalk); s: its height. st: { mature 0..1 (its shade deepening), dark 0..1
// (the days before it opens), clear 0..1 (the wing seen through it), split 0..1 (opened at the foot), rot (radians,
// swinging from its stalk) }. A monarch's: jade, a crown of gold dots a third of the way down, a few more near its foot.
export function drawChrysalis(g, x, y, s, I, st = {}) {
  const mature = st.mature || 0, dark = st.dark || 0, clear = st.clear || 0, split = st.split || 0;
  // (plump and rounded at both ends, broadest a little above its middle, its shoulders at the crown)
  const hw = (t) => { const u = Math.pow(clamp(t, 0, 1), 0.88); return s * 0.215 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)) * (1 + 0.06 * Math.exp(-(((t - 0.3) / 0.1) ** 2))); };
  const Y = (t) => s * 0.1 + t * s * 0.9;
  const N = 28, R = [], L = [];
  for (let k = 0; k <= N; k++) { const t = k / N; R.push([hw(t), Y(t)]); L.push([-hw(t), Y(t)]); }
  g.save();
  g.translate(x, y);
  g.rotate(st.rot || 0);
  g.lineJoin = g.lineCap = 'round';
  const lw = Math.max(0.6, s * 0.026);
  // the stalk (the cremaster) and its silk pad
  g.strokeStyle = rgba(I.ink);
  g.lineWidth = lw * 1.6;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, s * 0.11); g.stroke();
  g.lineWidth = lw;
  g.beginPath(); g.moveTo(-s * 0.05, 0); g.lineTo(s * 0.05, 0); g.stroke();
  // the case (opened at the foot once the butterfly is out)
  const body = () => {
    g.beginPath();
    if (split > 0) {
      const cut = Math.floor(N * (1 - 0.32 * split));
      through(g, [...L.slice(0, cut + 1).reverse(), ...R.slice(1, cut + 1)], false);
    } else through(g, [...L.slice().reverse(), ...R.slice(1)], true);
  };
  body();
  if (!split) { g.fillStyle = rgba(I.ground); g.fill(); }
  g.strokeStyle = rgba(I.ink, split ? 0.55 : 1);
  g.lineWidth = lw;
  g.stroke();
  if (split) {
    // the empty case, its split edges ragged
    g.lineWidth = lw * 0.8;
    const cut = Math.floor(N * (1 - 0.32 * split));
    [L[cut], R[cut]].forEach((p, k) => {
      g.beginPath();
      g.moveTo(p[0], p[1]);
      for (let j = 1; j <= 3; j++) g.lineTo(p[0] * (1 - j * 0.18), p[1] + s * 0.035 * (j % 2 ? 1 : -0.3) * (k ? 1 : -1) * (j % 2 ? 1 : 1));
      g.strokeStyle = rgba(I.ink, 0.5);
      g.stroke();
    });
    g.restore();
    return;
  }
  g.save();
  body();
  g.clip();
  // its shade: hatching down the left, closer and wider as it hardens; crossed, the days before it opens
  g.strokeStyle = rgba(I.ink, (0.55 + 0.35 * dark) * (1 - 0.6 * clear));
  g.lineWidth = lw * 0.55;
  const rows = 22;
  for (let k = 0; k <= rows; k++) {
    const t = k / rows, w = hw(t), yy = Y(t);
    const reach = mix(0.28, 0.6, mature) + 0.5 * dark;
    g.beginPath(); g.moveTo(-w, yy); g.lineTo(-w + w * 2 * reach, yy + s * 0.012); g.stroke();
  }
  if (dark > 0) {
    g.strokeStyle = rgba(I.ink, 0.6 * dark * (1 - 0.75 * clear));
    for (let k = -10; k <= 10; k++) { g.beginPath(); g.moveTo(k * s * 0.04 - s * 0.2, Y(0)); g.lineTo(k * s * 0.04 + s * 0.2, Y(1)); g.stroke(); }
  }
  // the wing inside, as the case clears: the folded wing on its front, its veins, its dark edge and white dots
  if (clear > 0) {
    g.globalAlpha = ease(clear);
    const pad = [[hw(0.32) * 0.9, Y(0.32)], [hw(0.5) * 0.2, Y(0.46)], [-hw(0.66) * 0.55, Y(0.66)], [-hw(0.86) * 0.62, Y(0.86)], [-hw(0.93) * 0.1, Y(0.93)], [hw(0.84) * 0.62, Y(0.84)], [hw(0.6) * 0.9, Y(0.6)]];
    g.beginPath(); through(g, pad, true);
    g.fillStyle = rgba(I.ground, 0.9);
    g.fill();
    g.save(); g.clip();
    g.strokeStyle = rgba(I.ink, 0.95);
    g.lineWidth = s * 0.05;
    g.beginPath(); through(g, pad.slice(2, 6), false); g.stroke();
    g.lineWidth = lw * 0.7;
    for (let v = 0; v < 5; v++) {
      g.beginPath();
      g.moveTo(hw(0.34) * 0.8, Y(0.34));
      g.quadraticCurveTo(hw(0.5) * (0.4 - v * 0.25), Y(0.5 + v * 0.03), -hw(0.7) * (0.6 - v * 0.28), Y(0.72 + v * 0.045));
      g.stroke();
    }
    g.fillStyle = rgba(I.ground, 0.95);
    pad.slice(2, 6).forEach((p, k, arr) => { if (k < arr.length - 1) for (let j = 0; j < 2; j++) { const q = (j + 0.5) / 2; g.beginPath(); g.arc(mix(p[0], arr[k + 1][0], q), mix(p[1], arr[k + 1][1], q), s * 0.011, 0, TAU); g.fill(); } });
    g.restore();
    g.beginPath(); through(g, pad, true);
    g.strokeStyle = rgba(I.ink, 0.8);
    g.lineWidth = lw * 0.7;
    g.stroke();
    g.globalAlpha = 1;
  }
  g.restore();
  // the crown: a fine dark line and its gold dots; three more near the foot
  g.strokeStyle = rgba(I.ink, 0.9);
  g.lineWidth = lw * 0.7;
  g.beginPath();
  g.moveTo(-hw(0.3), Y(0.3));
  g.quadraticCurveTo(0, Y(0.3) + s * 0.03, hw(0.3), Y(0.3));
  g.stroke();
  g.fillStyle = rgba(I.gold, 1 - 0.6 * dark);
  for (let d = -2; d <= 2; d++) { g.beginPath(); g.arc(d * hw(0.3) * 0.36, Y(0.3) + s * 0.006 + s * 0.011 * (1 - Math.abs(d) / 2), s * 0.016, 0, TAU); g.fill(); }
  [-0.35, 0, 0.35].forEach((f) => { g.beginPath(); g.arc(f * hw(0.84), Y(0.84), s * 0.013, 0, TAU); g.fill(); });
  g.restore();
}

// ---------------------------------------------------------------- the butterfly

// the wings' shapes, for the right side, in wingspans from the body's middle (x out, y down); the left side mirrors them
const FORE = [[0.03, -0.05], [0.12, -0.2], [0.27, -0.33], [0.43, -0.38], [0.5, -0.33], [0.47, -0.21], [0.4, -0.07], [0.33, 0.02], [0.18, 0.03], [0.05, 0.02]];
const HIND = [[0.04, 0.0], [0.16, -0.03], [0.3, 0.0], [0.36, 0.08], [0.35, 0.18], [0.28, 0.27], [0.17, 0.3], [0.08, 0.24], [0.04, 0.12]];
// the veins, from the wing's root out to its edge (and the fore's discal cell, closed by a cross vein)
const FORE_V = [[[0.05, -0.02], [0.2, -0.22], [0.42, -0.36]], [[0.05, -0.01], [0.24, -0.16], [0.49, -0.29]], [[0.06, 0.0], [0.27, -0.1], [0.47, -0.19]], [[0.06, 0.01], [0.27, -0.05], [0.41, -0.07]], [[0.06, 0.01], [0.24, 0.0], [0.34, 0.015]]];
const HIND_V = [[[0.05, 0.02], [0.2, 0.0], [0.31, 0.02]], [[0.05, 0.03], [0.22, 0.06], [0.35, 0.12]], [[0.05, 0.04], [0.2, 0.12], [0.31, 0.22]], [[0.05, 0.05], [0.16, 0.16], [0.21, 0.28]], [[0.05, 0.06], [0.1, 0.16], [0.11, 0.26]]];
const EYE = [0.2, 0.14]; // (the eyespot of seven rings on the hindwing: the orbits)

// a wing's outline in pixels: shape points scaled by the span, folded in by fold (1 open, 0 edge-on), crumpled
function wingPts(shape, span, sx, fold, crumple, seed) {
  return shape.map(([px, py], i) => {
    const c = crumple ? (hash(seed + i * 3.1) - 0.5) * crumple * 0.09 : 0, d = crumple ? (hash(seed + i * 5.7) - 0.5) * crumple * 0.07 : 0;
    return [sx * (px + c) * span * fold, (py + d) * span];
  });
}
function wing(g, shape, veins, span, sx, fold, crumple, seed, I, o) {
  const pts = wingPts(shape, span, sx, fold, crumple, seed);
  const lw = Math.max(0.55, span * 0.012);
  g.beginPath();
  through(g, pts, true);
  g.fillStyle = rgba(I.ground);
  g.fill();
  g.save();
  g.beginPath();
  through(g, pts, true);
  g.clip();
  // (the colour, once it has come into the wing on Services: the brand's dawn from its root out)
  if ((o.colour || 0) > 0) {
    const gr = g.createRadialGradient(0, 0, span * 0.03, 0, 0, span * 0.56);
    gr.addColorStop(0, rgba(DAWN[0], 0.95)); gr.addColorStop(0.45, rgba(DAWN[1], 0.95)); gr.addColorStop(0.75, rgba(DAWN[2], 0.9)); gr.addColorStop(1, rgba(DAWN[3], 0.85));
    g.globalAlpha = o.colour;
    g.fillStyle = gr;
    g.fillRect(-span, -span, span * 2, span * 2);
    g.globalAlpha = 1;
  }
  // the light shading of its cells: fine lines laid along each vein, a little off it, from its middle out
  g.strokeStyle = rgba(I.ink, 0.3);
  g.lineWidth = lw * 0.45;
  veins.forEach((v) => {
    [-1, 1].forEach((side) => [0.016, 0.03].forEach((off) => {
      g.beginPath();
      for (let k = 0; k <= 10; k++) {
        const u = 0.3 + 0.55 * (k / 10), a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
        const px = a * v[0][0] + b * v[1][0] + c * v[2][0], py = a * v[0][1] + b * v[1][1] + c * v[2][1];
        const tx = 2 * (1 - u) * (v[1][0] - v[0][0]) + 2 * u * (v[2][0] - v[1][0]), ty = 2 * (1 - u) * (v[1][1] - v[0][1]) + 2 * u * (v[2][1] - v[1][1]);
        const l = Math.hypot(tx, ty) || 1, nx = -ty / l * side * off, ny = tx / l * side * off;
        const X = sx * (px + nx) * span * fold, Y = (py + ny) * span;
        if (k === 0) g.moveTo(X, Y); else g.lineTo(X, Y);
      }
      g.stroke();
    }));
  });
  // the dark margin, and its white dots
  g.strokeStyle = rgba(I.ink, 0.92);
  g.lineWidth = span * 0.042;
  g.beginPath();
  through(g, pts.slice(shape === FORE ? 2 : 1, shape === FORE ? 9 : 8), false);
  g.stroke();
  if (shape === FORE) {
    // the apex dark, with its pale spots
    g.fillStyle = rgba(I.ink, 0.9);
    g.beginPath(); g.ellipse(sx * 0.43 * span * fold, -0.31 * span, 0.075 * span * fold, 0.06 * span, sx * -0.6, 0, TAU); g.fill();
  }
  g.fillStyle = rgba(I.ground, 0.95);
  const edge = pts.slice(shape === FORE ? 2 : 1, shape === FORE ? 9 : 8);
  for (let k = 0; k < edge.length - 1; k++) {
    for (let j = 0; j < 2; j++) {
      const f = (j + 0.5) / 2, p = [mix(edge[k][0], edge[k + 1][0], f), mix(edge[k][1], edge[k + 1][1], f)];
      g.beginPath(); g.arc(p[0], p[1], Math.max(0.5, span * 0.007), 0, TAU); g.fill();
    }
  }
  if (shape === FORE) {
    for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(sx * (0.36 + k * 0.025) * span * fold, (-0.3 + k * 0.03) * span, Math.max(0.6, span * 0.009), 0, TAU); g.fill(); }
  }
  // the veins: thick and dark, as a monarch's
  g.strokeStyle = rgba(I.ink, 0.95);
  g.lineWidth = lw * 1.25;
  veins.forEach((v) => {
    g.beginPath();
    g.moveTo(sx * v[0][0] * span * fold, v[0][1] * span);
    g.quadraticCurveTo(sx * v[1][0] * span * fold, v[1][1] * span, sx * v[2][0] * span * fold, v[2][1] * span);
    g.stroke();
  });
  // the orbits, on the hindwing
  if (shape === HIND && (o.eye ?? 1) > 0) {
    g.lineWidth = Math.max(0.4, lw * 0.5);
    g.strokeStyle = rgba(I.ink, 0.8);
    for (let r = 1; r <= 7; r++) { g.beginPath(); g.ellipse(sx * EYE[0] * span * fold, EYE[1] * span, r * 0.0085 * span * fold, r * 0.0085 * span, 0, 0, TAU); g.stroke(); }
  }
  g.restore();
  g.beginPath();
  through(g, pts, true);
  g.strokeStyle = rgba(I.ink);
  g.lineWidth = lw;
  g.stroke();
}

// ---------------------------------------------------------------- the butterfly, as the way in's (24 Nov)
// (the user: "butterfly can be like the one with shades of blue and maroonish like it was in the initial screen") the
// way in's butterfly, drawn flat: each wing a net of silver wire, spokes from its root out to its edge and rings across
// them, over glass that holds the blue hour and a dusk of maroon in its reflections, drifting as it moves; a body of black
// lacquer beads, the abdomen's nine lettered M E T A M O R P H as the way in's is. Its inks follow the ground under it:
// on the night, bright silver over dark blue glass; on the paper, dark silver over pale glass tinted rose and blue.
const lum = (c) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
const paperOf = (I) => clamp((lum(I.ground) - 0.3) / 0.4, 0, 1);
const mixA = (night, paper, k) => night.map((v, i) => mix(v, paper[i], k));
const rgbaA = (c) => `rgba(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}, ${c[3] ?? 1})`;
function glassWing(g, shape, span, sx, fold, crumple, seed, I, o) {
  const pts = wingPts(shape, span, sx, fold, crumple, seed);
  const k = paperOf(I), t = o.t || 0;
  const lw = Math.max(0.45, span * 0.006);
  // the glass
  g.beginPath();
  through(g, pts, true);
  g.fillStyle = rgbaA(mixA([16, 26, 64, 0.62], [238, 240, 248, 0.74], k));
  g.fill();
  g.save();
  g.beginPath();
  through(g, pts, true);
  g.clip();
  // its reflections: a band of the blue hour and one of maroon dusk, slanting across the wing, drifting as it moves
  const band = (at, wd, c) => {
    const ang = -0.62 * sx, dx = Math.cos(ang), dy = Math.sin(ang), o0 = (at - 0.5) * span;
    const gr = g.createLinearGradient(dx * (o0 - wd * span), dy * (o0 - wd * span), dx * (o0 + wd * span), dy * (o0 + wd * span));
    gr.addColorStop(0, rgbaA([...c.slice(0, 3), 0])); gr.addColorStop(0.5, rgbaA(c)); gr.addColorStop(1, rgbaA([...c.slice(0, 3), 0]));
    g.fillStyle = gr;
    g.fillRect(-span, -span, span * 2, span * 2);
  };
  const dr = 0.08 * Math.sin(t * 0.7 + seed);
  band(0.38 + dr, 0.16, mixA([60, 100, 220, 0.55], [79, 124, 240, 0.36], k));
  band(0.62 - dr, 0.18, mixA([152, 92, 140, 0.5], [140, 48, 80, 0.36], k));
  band(0.82 + dr * 0.5, 0.08, mixA([200, 210, 245, 0.35], [255, 255, 255, 0.5], k));
  // the net: spokes from the root to points round the edge, rings across them, straight wire between
  const root = [sx * 0.035 * span * fold, (shape === FORE ? -0.015 : 0.025) * span];
  const edge = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; for (let j = 0; j < 3; j++) edge.push([mix(a[0], b[0], j / 3), mix(a[1], b[1], j / 3)]); }
  const step = span < 90 ? 3 : 2, rings = span < 90 ? [0.3, 0.55, 0.8] : [0.18, 0.31, 0.44, 0.57, 0.7, 0.83];
  const spokes = edge.filter((_, i) => i % step === 0);
  const wire = (draw, w) => {
    g.lineJoin = 'miter';
    g.strokeStyle = rgbaA(mixA([110, 118, 134, 0.95], [40, 45, 54, 0.95], k)); g.lineWidth = w * 1.7; g.beginPath(); draw(); g.stroke();
    g.strokeStyle = rgbaA(mixA([242, 244, 248, 1], [196, 202, 212, 1], k)); g.lineWidth = w * 0.8; g.beginPath(); draw(); g.stroke();
  };
  wire(() => spokes.forEach((e) => { g.moveTo(root[0], root[1]); g.lineTo(e[0], e[1]); }), lw);
  wire(() => rings.forEach((f) => spokes.forEach((e, i) => { const x = mix(root[0], e[0], f), y = mix(root[1], e[1], f); if (i) g.lineTo(x, y); else g.moveTo(x, y); })), lw * 0.85);
  g.restore();
  // its edge: the heavier wire
  wire(() => through(g, pts, true), lw * 1.6);
}
// the body, of black lacquer: the head, the thorax, the abdomen in nine beads (lettered when it is large enough to read)
const WORD = 'METAMORPH';
function lacquerBody(g, span, sw) {
  const bead = (x, y, rx, ry) => {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = '#07080a'; g.fill();
    g.beginPath(); g.ellipse(x - rx * 0.35, y - ry * 0.4, rx * 0.32, ry * 0.22, -0.5, 0, TAU); g.fillStyle = 'rgba(255, 255, 255, .55)'; g.fill();
  };
  const grow = 1 + 1.3 * sw;
  for (let i = WORD.length - 1; i >= 0; i--) {
    const f = i / (WORD.length - 1), y = (0.07 + f * (0.21 + 0.06 * sw)) * span, r = (0.024 - 0.007 * f) * grow * span;
    bead(0, y, r, r * 0.82);
    if (span >= 150 && !sw) {
      g.fillStyle = 'rgba(255, 255, 255, .85)';
      g.font = `600 ${Math.max(5, r * 1.1).toFixed(1)}px "Ibarra Real Nova", Georgia, serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(WORD[i], 0, y + r * 0.08);
    }
  }
  bead(0, -0.012 * span, 0.036 * span, 0.06 * span);
  bead(0, -0.085 * span, 0.03 * span, 0.03 * span);
}

// (x, y): its middle; span: its wingspan in pixels; st: { open 0..1 (1 flat open, 0 closed up edge-on), angle (radians,
// 0 head up), crumple 0..1 (just out of the case), t, yaw (radians: 0 seen from its back, as everywhere else; pi/2 from
// its side, the closed wings seen whole), droop (radians: the wings hanging down from the body, as fresh ones do), swell,
// legs }
// (the wings are hinged along the body: a wing opened by a, seen from a turn of yaw, spans sin(a - yaw) of its width on
// the right and -sin(a + yaw) on the left; so turning to face you and opening are one movement, never a swap of drawings)
export function drawButterfly(g, x, y, span, I, st = {}) {
  const open = clamp(st.open ?? 1, 0, 1), crumple = st.crumple || 0, t = st.t || 0;
  const scale = 1 - 0.55 * crumple, yaw = st.yaw || 0, droop = st.droop || 0;
  const fold = 0.08 + 0.92 * open, hindFold = 0.08 + 0.92 * clamp(open * 1.06 - 0.03, 0, 1);
  const aF = Math.asin(fold), aH = Math.asin(hindFold);
  const side = (a, r) => { const f = r > 0 ? Math.sin(a - yaw) : -Math.sin(a + yaw); return { sx: f < 0 ? -1 : 1, fold: Math.max(0.03, Math.abs(f)), far: Math.cos(r > 0 ? a - yaw : a + yaw) }; };
  // (the far side's wings first)
  const order = [1, -1].sort((p, q) => side(aF, q).far - side(aF, p).far);
  g.save();
  g.translate(x, y);
  g.rotate(st.angle || 0);
  g.lineJoin = g.lineCap = 'round';
  const s = span * scale;
  if (st.shadow) {
    castShadow(g, (gg) => {
      [-1, 1].forEach((r) => { const h = side(aH, r), f = side(aF, r); through(gg, wingPts(HIND, s, h.sx, h.fold, crumple, r * 11), true); through(gg, wingPts(FORE, s, f.sx, f.fold, crumple, r * 23), true); });
      gg.moveTo(0.04 * span, 0.08 * span);
      gg.ellipse(0, 0.08 * span, 0.04 * span, 0.18 * span, 0, 0, TAU);
    }, st.shadow);
  }
  // (st.style 'engraved': the monarch as it was drawn till 24 Nov, with its eyespot of orbits)
  const engraved = st.style === 'engraved';
  const pair = (r, shape, veins, a, seed) => {
    const w = side(a, r);
    if (droop) { g.save(); g.rotate(w.sx * droop); }
    if (engraved) wing(g, shape, veins, s, w.sx, w.fold, crumple, seed, I, st);
    else glassWing(g, shape, s, w.sx, w.fold, crumple, seed, I, st);
    if (droop) g.restore();
  };
  order.forEach((r) => { pair(r, HIND, HIND_V, aH, r * 11); pair(r, FORE, FORE_V, aF, r * 23); });
  // the body: the head, the thorax, the abdomen, and the antennae with their clubs
  const lw = Math.max(0.6, span * 0.013);
  // (just out of the case its abdomen is swollen with what it will pump into the wings, and slims as they fill)
  const sw = clamp(st.swell || 0, 0, 1);
  // (hanging from the empty case: its legs reach up and hold the case's rim)
  const silver = engraved ? I.ink : mixA([228, 232, 238], [70, 76, 86], paperOf(I));
  if (st.legs) {
    g.strokeStyle = rgba(silver, 0.9);
    g.lineWidth = Math.max(0.5, span * 0.007);
    [-1, 1].forEach((sx) => [0, 1, 2].forEach((k) => {
      g.beginPath();
      g.moveTo(sx * 0.02 * span, (-0.03 + k * 0.03) * span);
      g.quadraticCurveTo(sx * (0.07 + k * 0.012) * span, (-0.06 + k * 0.02) * span, sx * (0.035 + k * 0.016) * span, -0.13 * span);
      g.stroke();
    }));
  }
  if (!engraved) lacquerBody(g, span, sw);
  else {
  g.fillStyle = rgba(I.ink);
  g.beginPath(); g.ellipse(0, (0.14 + 0.04 * sw) * span, 0.026 * (1 + 1.3 * sw) * span, 0.12 * (1 + 0.35 * sw) * span, 0, 0, TAU); g.fill();
  if (sw > 0.02) {
    // (its rings, engraved across the swollen abdomen)
    g.strokeStyle = rgba(I.ground, 0.55 * sw);
    g.lineWidth = Math.max(0.4, span * 0.004);
    for (let k = 1; k < 7; k++) {
      const yy = (0.04 + k * 0.035 * (1 + 0.35 * sw)) * span, ww = 0.024 * (1 + 1.3 * sw) * span * Math.sqrt(Math.max(0, 1 - ((yy / span - 0.14 - 0.04 * sw) / (0.12 * (1 + 0.35 * sw))) ** 2));
      g.beginPath(); g.moveTo(-ww, yy); g.quadraticCurveTo(0, yy + span * 0.008, ww, yy); g.stroke();
    }
  }
  g.beginPath(); g.ellipse(0, -0.01 * span, 0.034 * span, 0.065 * span, 0, 0, TAU); g.fill();
  g.beginPath(); g.arc(0, -0.085 * span, 0.028 * span, 0, TAU); g.fill();
  // (the fur of the thorax, a few fine strokes out from it)
  g.strokeStyle = rgba(I.ink, 0.7);
  g.lineWidth = Math.max(0.4, span * 0.004);
  for (let k = 0; k < 6; k++) {
    const a = -0.9 + k * 0.36, sx = k % 2 ? 1 : -1;
    g.beginPath();
    g.moveTo(sx * 0.03 * span, (a * 0.05) * span);
    g.lineTo(sx * 0.052 * span, (a * 0.06 - 0.004) * span);
    g.stroke();
  }
  }
  g.strokeStyle = rgba(silver);
  g.lineWidth = lw * (engraved ? 0.8 : 0.6);
  // (seen from its side, both antennae reach forward, away from the wings, and lower, clear of the case it hangs from)
  const fwd = Math.sin(clamp(yaw, 0, Math.PI / 2));
  [-1, 1].forEach((sx) => {
    const w = Math.sin(t * 1.7 + sx) * 0.02 * span, ax = mix(sx, 1, fwd) * (1 - 0.25 * fwd * (sx < 0 ? 1 : 0));
    const ex = (ax * 0.12 + fwd * 0.1) * span + w, ey = mix(-0.32, -0.17, fwd) * span;
    g.beginPath();
    g.moveTo(ax * 0.01 * span, -0.1 * span);
    g.quadraticCurveTo((ax * 0.05 + fwd * 0.06) * span, mix(-0.24, -0.19, fwd) * span, ex, ey);
    g.stroke();
    g.beginPath(); g.arc(ex, ey - 0.005 * span, Math.max(0.8, span * 0.012), 0, TAU); g.fillStyle = engraved ? rgba(I.ink) : '#07080a'; g.fill();
    if (!engraved) { g.beginPath(); g.arc(ex - span * 0.004, ey - span * 0.009, Math.max(0.4, span * 0.004), 0, TAU); g.fillStyle = 'rgba(255, 255, 255, .7)'; g.fill(); }
  });
  g.restore();
}

// ---------------------------------------------------------------- a wing being made (Services)

// one side's two wings, large, being made as they are inside the chrysalis, in four layers: st { veins, scales, pattern,
// colour } each 0..1. (x, y) is the root; the wings reach out to the left (dir -1) or the right (dir 1).
// Its scales are laid out once (memo) for a size.
const scaleMemo = new Map();
function scalesOf(span) {
  const k = Math.round(span);
  if (scaleMemo.has(k)) return scaleMemo.get(k);
  const out = [];
  const step = Math.max(3.2, span * 0.018);
  // rows of scales across both wings, each with its distance from the root (so they are laid from the root out)
  for (let yy = -0.4 * span; yy < 0.32 * span; yy += step * 0.8) {
    for (let xx = 0.04 * span; xx < 0.52 * span; xx += step) {
      const ox = (Math.round(yy / (step * 0.8)) % 2) * step * 0.5;
      const px = xx + ox, py = yy;
      out.push([px, py, Math.hypot(px, py) / (0.55 * span), hash(px * 0.37 + py * 1.3)]);
    }
  }
  out.sort((a, b) => a[2] - b[2]);
  scaleMemo.set(k, out);
  return out;
}
export function drawWingPlate(g, x, y, span, I, st = {}) {
  const veins = clamp(st.veins || 0, 0, 1), scales = clamp(st.scales || 0, 0, 1), pattern = clamp(st.pattern || 0, 0, 1), colour = clamp(st.colour || 0, 0, 1);
  const dir = st.dir ?? -1;
  if (veins <= 0) return;
  g.save();
  g.translate(x, y);
  g.lineJoin = g.lineCap = 'round';
  const lw = Math.max(0.7, span * 0.006);
  const F = wingPts(FORE, span, dir, 1, 0, 0), Hn = wingPts(HIND, span, dir, 1, 0, 0);
  const outline = (pts) => { g.beginPath(); through(g, pts, true); };
  // the ground under them, so the page behind does not show through
  [Hn, F].forEach((p) => { outline(p); g.fillStyle = rgba(I.ground, 0.92 * ease(clamp(veins * 3, 0, 1))); g.fill(); });
  // the colour, last of the four: the brand's dawn coming into the wing from its root to its edge
  if (colour > 0) {
    const gr = g.createRadialGradient(0, 0, span * 0.04, 0, 0, span * 0.62);
    gr.addColorStop(0, rgba(DAWN[0], 0.95));
    gr.addColorStop(0.45, rgba(DAWN[1], 0.95));
    gr.addColorStop(0.75, rgba(DAWN[2], 0.9));
    gr.addColorStop(1, rgba(DAWN[3], 0.85));
    [Hn, F].forEach((p) => {
      g.save(); outline(p); g.clip();
      g.globalAlpha = ease(colour);
      g.fillStyle = gr;
      g.beginPath(); g.arc(0, 0, span * 0.62 * Math.min(1, 0.15 + colour * 1.1), 0, TAU); g.fill();
      g.restore();
    });
  }
  // the scales, laid from the root out, row on row
  if (scales > 0) {
    const list = scalesOf(span), sc = Math.max(1.4, span * 0.008);
    g.save();
    outline(F); g.clip();
    g.strokeStyle = rgba(colour > 0.3 ? [242, 243, 239] : I.ink, 0.5);
    g.lineWidth = Math.max(0.45, lw * 0.6);
    g.beginPath();
    for (const [px, py, d, r] of list) {
      if (d > scales * 1.05) break;
      if (py > 0.05 * span) continue;
      g.moveTo(dir * px - sc, py); g.quadraticCurveTo(dir * px, py + sc * (0.8 + r * 0.4), dir * px + sc, py);
    }
    g.stroke();
    g.restore();
    g.save();
    outline(Hn); g.clip();
    g.strokeStyle = rgba(colour > 0.3 ? [242, 243, 239] : I.ink, 0.5);
    g.lineWidth = Math.max(0.45, lw * 0.6);
    g.beginPath();
    for (const [px, py, d, r] of list) {
      if (d > scales * 1.05) break;
      if (py < -0.05 * span) continue;
      g.moveTo(dir * px - sc, py); g.quadraticCurveTo(dir * px, py + sc * (0.8 + r * 0.4), dir * px + sc, py);
    }
    g.stroke();
    g.restore();
  }
  // the pattern: the dark margins with their white dots, the apex, and the orbits ring by ring
  if (pattern > 0) {
    [[F, FORE], [Hn, HIND]].forEach(([pts, shape]) => {
      const edge = pts.slice(shape === FORE ? 2 : 1, shape === FORE ? 9 : 8);
      g.save(); outline(pts); g.clip();
      g.globalAlpha = ease(clamp(pattern * 2, 0, 1));
      g.strokeStyle = rgba(I.ink, 0.95);
      g.lineWidth = span * 0.042;
      g.beginPath(); through(g, edge, false); g.stroke();
      if (shape === FORE) { g.fillStyle = rgba(I.ink, 0.92); g.beginPath(); g.ellipse(dir * 0.43 * span, -0.31 * span, 0.075 * span, 0.06 * span, dir * -0.6, 0, TAU); g.fill(); }
      g.fillStyle = rgba([242, 243, 239], 0.95);
      for (let k = 0; k < edge.length - 1; k++) for (let j = 0; j < 2; j++) {
        const f = (j + 0.5) / 2;
        g.beginPath(); g.arc(mix(edge[k][0], edge[k + 1][0], f), mix(edge[k][1], edge[k + 1][1], f), span * 0.007, 0, TAU); g.fill();
      }
      g.restore();
    });
    g.strokeStyle = rgba(colour > 0.3 ? [242, 243, 239] : I.ink, 0.9);
    g.lineWidth = Math.max(0.5, lw * 0.6);
    const rings = Math.floor(clamp(pattern * 1.6 - 0.3, 0, 1) * 7 + 1e-6);
    for (let r = 1; r <= rings; r++) { g.beginPath(); g.arc(dir * EYE[0] * span, EYE[1] * span, r * 0.0085 * span, 0, TAU); g.stroke(); }
  }
  // the veins, drawn out from the root as the first service is read, then the outline round them
  g.strokeStyle = rgba(I.ink, 0.95);
  g.lineWidth = lw * 1.3;
  [...FORE_V, ...HIND_V].forEach((v, i) => {
    const p = clamp(veins * 1.6 - i * 0.05, 0, 1);
    if (p <= 0) return;
    g.beginPath();
    const steps = 16;
    for (let k = 0; k <= steps * p; k++) {
      const u = k / steps, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
      const px = a * v[0][0] + b * v[1][0] + c * v[2][0], py = a * v[0][1] + b * v[1][1] + c * v[2][1];
      if (k === 0) g.moveTo(dir * px * span, py * span); else g.lineTo(dir * px * span, py * span);
    }
    g.stroke();
  });
  const out = clamp(veins * 1.4 - 0.4, 0, 1);
  if (out > 0) {
    g.lineWidth = lw;
    g.setLineDash([span * 3, span * 3]);
    g.lineDashOffset = span * 3 * (1 - out);
    [F, Hn].forEach((p) => { outline(p); g.stroke(); });
    g.setLineDash([]);
  }
  g.restore();
}

// ---------------------------------------------------------------- the cocoon, spun

// (x, y): the silk pad it hangs from (the top edge of the screen); len: its length. st: { turns 0..30 (how much silk is
// wound round it; the practice's thirty years, one a turn), inner 0..1 (the caterpillar inside still seen through the silk),
// split 0..1 (opened at its foot), rot }. Spun like the way in's cocoon of silver net: each turn a strand round its body.
export function drawCocoon(g, x, y, len, I, st = {}) {
  const turns = clamp(st.turns || 0, 0, 30), split = st.split || 0;
  const hw = (u) => len * 0.2 * Math.sqrt(Math.max(0, 1 - (2 * clamp(u, 0, 1) - 1) ** 2)) * (1 + 0.05 * Math.sin(u * 7));
  const top = len * 0.08;
  const Y = (u) => top + u * (len - top);
  const T0 = g.getTransform();
  g.save();
  g.translate(x, y);
  g.rotate(st.rot || 0);
  g.lineJoin = g.lineCap = 'round';
  const lw = Math.max(0.5, len * 0.0065);
  // the pad: a few strands of silk from the screen's edge to the cocoon's top
  g.strokeStyle = rgba(I.ink, 0.8);
  g.lineWidth = lw;
  for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * len * 0.035, 0); g.quadraticCurveTo(k * len * 0.01, top * 0.5, 0, top + len * 0.02); g.stroke(); }
  const W = turns / 30;
  // (opened: its foot torn open where the butterfly pushed out, a ragged rim; all of the case below it gone)
  const cutU = 1 - 0.22 * split;
  if (split > 0) {
    g.save();
    g.beginPath();
    g.moveTo(-len, -len); g.lineTo(len, -len);
    for (let j = 0; j <= 14; j++) { const s = 1 - j / 14; g.lineTo(mix(-len * 0.3, len * 0.3, s), Y(cutU) + (hash(j * 5.3) - 0.5) * len * 0.05 * split); }
    g.closePath();
    g.clip();
  }
  const strand = (k, front, part = 1) => {
    // a turn: across the body at a slant, bulging to the front (or the back), as silk wound round a body would lie; the
    // turns spread evenly down it and lean one way then the other, so thirty make a fine criss-cross, as the way in's net
    // (each laid as two close threads, as a caterpillar's silk is drawn)
    const c = 0.07 + 0.86 * ((k * 0.618034 + 0.27) % 1), tilt = (k % 2 ? 1 : -1) * (0.11 + 0.07 * hash(k * 3.1 + 1));
    [0, 0.014].forEach((du) => {
      const ua = clamp(c - tilt + du, 0.02, 0.98), ub = clamp(c + tilt + du, 0.02, 0.98);
      const steps = 16, sag = (front ? 1 : -1) * len * 0.03;
      g.beginPath();
      for (let j = 0; j <= steps * part; j++) {
        const s = j / steps, u = mix(ua, ub, s), w = hw(u) * (front ? 1 : 0.92);
        const px = mix(-w, w, s), py = Y(u) + Math.sin(Math.PI * s) * sag * (hw(u) / (len * 0.2));
        if (j === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.stroke();
    });
  };
  // the back half of every turn, faint behind
  g.strokeStyle = rgba(I.ink, 0.22);
  g.lineWidth = lw * 0.8;
  for (let k = 0; k < Math.floor(turns); k++) strand(k, false);
  // what is still seen of the caterpillar inside, drawn by whoever calls (st.inner draws it between the halves)
  if (st.drawInner) { g.save(); g.setTransform(T0); st.drawInner(); g.restore(); }
  // the body of silk over it, a veil that thickens with every turn, so the caterpillar inside fades as it is spun in
  if (turns > 0.2) {
    g.beginPath();
    const R = [], L = [];
    for (let k = 0; k <= 24; k++) { const u = k / 24; R.push([hw(u), Y(u)]); L.push([-hw(u), Y(u)]); }
    through(g, [...L.reverse(), ...R.slice(1)], true);
    // (24 Nov: the silk's veil holds a little of the glass's blue and maroon, as the butterfly's wings will)
    g.fillStyle = rgba(I.ground, 0.2 + 0.62 * ease(W));
    g.fill();
    const kp = paperOf(I), vg = g.createLinearGradient(-len * 0.2, Y(0.1), len * 0.2, Y(0.9));
    vg.addColorStop(0, rgbaA(mixA([60, 100, 220, 0.22], [79, 124, 240, 0.12], kp)));
    vg.addColorStop(1, rgbaA(mixA([152, 92, 140, 0.22], [140, 48, 80, 0.12], kp)));
    g.fillStyle = vg;
    g.globalAlpha = ease(W);
    g.fill();
    g.globalAlpha = 1;
  }
  // (the days before it opens: the silk thins and the wing folded inside shows through, its veins and dark margin)
  if ((st.show || 0) > 0.01) {
    g.save();
    g.beginPath();
    const R = [], L = [];
    for (let k = 0; k <= 24; k++) { const u = k / 24; R.push([hw(u) * 0.94, Y(u)]); L.push([-hw(u) * 0.94, Y(u)]); }
    through(g, [...L.reverse(), ...R.slice(1)], true);
    g.clip();
    g.globalAlpha = 0.75 * ease(st.show);
    g.translate(-len * 0.1, Y(0.16));
    g.rotate(2.2);
    glassWing(g, HIND, len * 1.05, 1, 1, 0, 11, I, {});
    g.rotate(-0.22);
    glassWing(g, FORE, len * 1.15, 1, 1, 0, 23, I, {});
    g.restore();
  }
  // the front half of every turn, the last one still being laid
  g.strokeStyle = rgba(I.ink, 0.78);
  g.lineWidth = lw * 0.7;
  for (let k = 0; k < Math.floor(turns); k++) strand(k, true);
  if (turns % 1 > 0.01 && turns < 30) strand(Math.floor(turns), true, turns % 1);
  // its roundness, engraved: fine lines along its shaded side, closer and darker as the silk thickens (the light from
  // the upper left, as on the page's pictures)
  if (turns > 3) {
    const cut = 1;
    g.strokeStyle = rgba(I.ink, 0.5 * ease(clamp((turns - 3) / 20, 0, 1)));
    g.lineWidth = lw * 0.45;
    for (let k = 0; k < 9; k++) {
      const f = 0.45 + k * 0.06;
      g.beginPath();
      for (let j = 0; j <= 20; j++) {
        const u = mix(0.08 + k * 0.012, 0.94 - k * 0.01, j / 20) * cut;
        const px = hw(u) * f, py = Y(u);
        if (j === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.stroke();
    }
  }
  // once it is spun: its outline, as dense silk shows one
  if (turns >= 6) {
    g.globalAlpha = ease(clamp((turns - 6) / 24, 0, 1));
    g.strokeStyle = rgba(I.ink, 0.85);
    g.lineWidth = lw * 1.2;
    g.beginPath();
    const R = [], L = [];
    for (let k = 0; k <= 24; k++) { const u = k / 24; R.push([hw(u), Y(u)]); L.push([-hw(u), Y(u)]); }
    through(g, [...L.reverse(), ...R.slice(1)], true);
    g.stroke();
    g.globalAlpha = 1;
  }
  if (split > 0) {
    g.restore();
    // the rim's loose silk, frayed out and down
    g.strokeStyle = rgba(I.ink, 0.6 * split);
    g.lineWidth = lw * 0.6;
    const ry = Y(cutU), rw = hw(cutU);
    for (let j = 0; j < 11; j++) {
      const s = j / 10, xx = mix(-rw, rw, s), yy = ry + (hash(j * 2.7) - 0.5) * len * 0.03, out = (s - 0.5) * 2;
      g.beginPath();
      g.moveTo(xx, yy);
      g.quadraticCurveTo(xx + out * len * 0.03, yy + len * 0.02, xx + out * len * (0.04 + 0.04 * hash(j)), yy + len * (0.03 + 0.05 * hash(j + 9)) * split);
      g.stroke();
    }
  }
  g.restore();
}

// ---------------------------------------------------------------- the change, as the scroll plays it (the home, 23 Nov)

// the caterpillar hanging by its tail from (x, y): N+1 points, tail to head. drop 0..1: let go from where it held on (its
// body out to the side) and swung down; curl 0..1: its head drawn up into the J; scale: drawn in as it pupates
export function hangSpine(x, y, seg, { drop = 1, curl = 1, sway = 0, scale = 1, N = 12, from = 1.9 } = {}) {
  // (from: the angle its body held before letting go, from straight down; it swings past and settles, damped)
  const d = clamp(drop, 0, 1), a0 = from * (1 - d) ** 2 * Math.cos(d * 7.5);
  const out = [[x, y]];
  let px = x, py = y;
  for (let k = 1; k <= N; k++) {
    const a = a0 + sway + 2.2 * curl * ease(clamp((k / N - 0.5) / 0.5, 0, 1));
    px += Math.sin(a) * seg * scale; py += Math.cos(a) * seg * scale;
    out.push([px, py]);
  }
  return out;
}

// the whole change at one place on the scroll, k 0..1, hanging from (x, y) (the silk pad; on the home the nav's tab):
//   0 to .12   it lets go and swings down, then draws its head up into a J
//   .12 to .55 the silk wound round it, thirty turns (the practice's thirty years), the caterpillar drawn in under it
//   .55 to .62 the days before it opens: the wing folded inside shows through the silk
//   .62 to .67 the case splits at its foot
//   .65 to .76 the butterfly comes out, seen from its side: wings small, crumpled and hanging, abdomen swollen; it takes
//              hold of the case's rim
//   .76 to .9  it pumps its wings full, three pumps, the abdomen slimming as they fill
//   .9 to 1    it turns to face you and opens them (one movement: js/life-draw.js drawButterfly, yaw)
// L: the cocoon's length (the caterpillar, the case and the butterfly are all sized from it). o: { t, sway, rot, open
// (added to the wings' opening once it is done: the caller's slow breathing of them) }.
// Returns where the butterfly hangs once it is out ({ x, y, span, out, pump, turn }), for the caller to fly it from.
export const CHANGE = { curl: [0.05, 0.12], wind: [0.12, 0.55], show: [0.55, 0.62], split: [0.62, 0.67], out: [0.65, 0.76], pump: [0.76, 0.9], turn: [0.9, 1] };
export function changeAt(g, x, y, L, I, k, o = {}) {
  const t = o.t || 0, sway = o.sway || 0, rot = o.rot || 0;
  const f = (r) => clamp((k - r[0]) / (r[1] - r[0]), 0, 1);
  const N = 12, R = L * 0.072, seg = R * 1.35;
  const drop = clamp(k / CHANGE.curl[0], 0, 1), curl = ease(f(CHANGE.curl));
  const turns = 30 * f(CHANGE.wind), pup = ease(clamp(f(CHANGE.wind) / 0.55, 0, 1));
  const show = f(CHANGE.show), split = ease(f(CHANGE.split)), out = f(CHANGE.out), pump = f(CHANGE.pump), turn = ease(f(CHANGE.turn));
  const span = L * 1.15;
  // ---- the caterpillar, then inside its silk: drawn in, its head tucked, as it becomes the pupa
  if (split <= 0) {
    const body = hangSpine(x, y + L * mix(0.06, 0.16, pup), seg, { drop, curl: curl * (1 - 0.9 * pup), sway: sway * (1 - pup), scale: mix(1, 0.46, pup), N, from: o.from ?? 1.9 });
    const inner = () => {
      if (turns >= 29.5) return;
      g.globalAlpha = 1 - ease(clamp(turns / 26, 0, 1)) * 0.85;
      drawCaterpillar(g, body, R * mix(1, 0.92, pup), I, { t, side: -1, top: 0.4, fil: 1 - pup });
      g.globalAlpha = 1;
    };
    drawCocoon(g, x, y, L, I, { turns, rot: rot + sway * 0.5, drawInner: inner, show });
    return null;
  }
  // ---- the case, split at its foot, and the butterfly out of it
  drawCocoon(g, x, y, L, I, { turns: 30, split, rot: rot * 0.5, show: 1 - split });
  // (o.gone: the butterfly has flown; only the empty case)
  if (o.gone) return null;
  const foot = y + L * (0.08 + 0.92 * (1 - 0.22 * split));
  const hangY = foot + span * 0.12 + span * 0.06 * turn;
  // (out: it slides down out of the opening, only what is out of the case seen)
  const cy = mix(foot - span * 0.36, hangY, ease(out));
  const pumps = pump + 0.07 * Math.sin(pump * Math.PI * 6) * (1 - pump);
  const crumple = 1 - clamp(pumps, 0, 1);
  const open = mix(0.04, 0.56, turn) + (k >= 1 ? (o.open ?? 0) : 0);
  g.save();
  if (out < 1) { g.beginPath(); g.rect(x - span * 2, foot - 1, span * 4, span * 4); g.clip(); }
  drawButterfly(g, x, cy, span, I, { open: clamp(open, 0, 1), crumple, swell: 1 - ease(pump), legs: out > 0.6, t, yaw: mix(Math.PI / 2, 0, turn), droop: mix(mix(1.05, 0.7, ease(pump)), 0, turn) });
  g.restore();
  return { x, y: cy, span, out, pump, turn };
}

// where the butterfly hangs under its case once the change is done (changeAt at k 1), for flying it from and back to
export function hangPoint(x, y, L) {
  const span = L * 1.15, foot = y + L * (0.08 + 0.92 * 0.78);
  return { x, y: foot + span * 0.18, span };
}
