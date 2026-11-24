// The menu's two worlds (22 Nov; the user, of five ways to set the corners apart, refs/menu/menu-designs.html: "This one is
// nice, just make it better", the third, two worlds in orbit). The four places stay one list; the Investor corner and the
// Creative corner are not names in it but worlds beside it, alive, as the site's orbits are:
// - the Investor corner's four rings of grain (the Investor Corner's own: earn outermost and thickest, then spend, invest,
//   save), in gold, turning in the round at their own speeds;
// - the Creative corner's pieces going round on one orbit, each piece whole (never cropped, never tinted), the nearer larger.
// Drawn in the round with depth: the far side smaller and dimmer, a camera a little above. When the menu opens the worlds
// gather (the grain draws in onto its rings, the pieces spread out onto their orbit); pointing at one brings it forward and
// turns it faster while the other steps back; pointing at one of the four lets both rest dimmer; a world can be turned by
// hand (drag it) and a click goes in. Only drawn while the menu is open; with reduced motion they stand still.
// js/menu.js makes the menu and calls this with its stage; the corners' own links sit over their worlds (css/main.css).

const PIECES = [3, 9, 14, 20, 26, 31, 38, 44, 49, 52, 7, 24].map((k) => `assets/corner/insomniac/thumb/iw-${String(k).padStart(2, '0')}.jpg`);
// the four rings: size, spread across the ring, grains, speed (earn outermost and thickest)
const RINGS = [[1, 0.085, 900, 0.07], [0.8, 0.06, 640, 0.1], [0.62, 0.05, 520, 0.13], [0.45, 0.042, 400, 0.17]];
const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

export function createWorlds({ mn, stage, canvas, worlds, reduced = false, local = false }) {
  const x = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, live = false, raf = 0, last = 0, t = 0, openedAt = 0;
  let hover = null; // 0, 1, 'list' or null
  let rnd = 11;
  const r1 = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);

  // the grain, made once: each grain its ring, its angle, how far off the ring, how far it gathers from, its size, its ink
  const grain = RINGS.map(([size, spread, n]) => Array.from({ length: n }, () => {
    const g = r1() + r1() + r1() - 1.5; // (more of them near the middle of the ring's width)
    return { a: r1() * Math.PI * 2, off: g * spread * 1.2, y: (r1() - 0.5) * spread * 0.5, from: 0.15 + r1() * 0.55, s: 0.9 + r1() * 1.3, white: r1() < 0.16 };
  }));
  const imgs = PIECES.map((src) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; });

  // each world's own turn (the drag adds to it, and lets go slowly) and how forward it is
  const W2 = [0, 1].map(() => ({ spin: 0, v: 0, speed: 1, scale: 1, alpha: 1 }));

  const size = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (!live) draw();
  };
  new ResizeObserver(size).observe(stage);

  // where each world stands: over its own link (the link's box, less its label at the foot)
  const place = (k) => {
    const s = canvas.getBoundingClientRect(), b = worlds[k].getBoundingClientRect(), lab = worlds[k].querySelector('.mn-world-lab');
    const lh = lab ? lab.getBoundingClientRect().height + 18 : 0;
    const cx = b.left - s.left + b.width / 2, room = b.height - lh;
    // (22 Nov, later; the user: the two overlapped) each world kept inside its own box, even brought forward (x 1.1): how far
    // it reaches across its centre, and above and below it (the pieces stand up off their orbit, so that world reaches higher)
    const across = k === 1 ? 1.34 : 1.12, up = k === 1 ? 1.12 : 0.64, down = k === 1 ? 0.7 : 0.64;
    const R = Math.max(18, Math.min((b.width / 2) / across, room / (up + down)) / 1.12);
    // (the world in the middle of the room above its name)
    const cy = b.top - s.top + (room - (up + down) * R) / 2 + up * R;
    return { cx, cy, R };
  };

  // the camera: a little above the worlds' plane; the pointer tips it a touch
  let tilt = 0.52, tiltTo = 0.52;
  const project = (cx, cy, R, X, Y, Z) => {
    const ce = Math.cos(tilt), se = Math.sin(tilt);
    const yy = Y * ce + Z * se, zz = Z * ce - Y * se; // (zz: positive is nearer, and lower on the screen)
    const F = 3.4 * R, s = F / (F - zz);
    return { x: cx + X * s, y: cy + yy * s, s, z: zz / R };
  };

  // ---- the Investor corner: four rings of grain, in gold
  const BUCKETS = 7;
  const paths = Array.from({ length: BUCKETS * 2 }, () => []);
  const rings = (k, g) => {
    const { cx, cy, R } = place(k), w = W2[k];
    const Rr = R * w.scale;
    paths.forEach((p) => (p.length = 0));
    grain.forEach((ring, i) => {
      const [size, , , sp] = RINGS[i];
      const turn = t * sp * w.speed + w.spin;
      ring.forEach((p) => {
        const gather = 1 + (1 - g) * p.from;
        const rr = Rr * (size + p.off) * gather;
        const a = p.a + turn * (1 + i * 0.04);
        const q = project(cx, cy, Rr, Math.cos(a) * rr, p.y * Rr, Math.sin(a) * rr);
        const lit = 0.32 + 0.68 * Math.min(1, Math.max(0, q.z * 0.5 + 0.5));
        const b = Math.min(BUCKETS - 1, Math.max(0, Math.floor(lit * BUCKETS)));
        paths[b * 2 + (p.white ? 1 : 0)].push(q.x, q.y, p.s * q.s);
      });
    });
    const al = w.alpha * Math.min(1, g * 1.4);
    for (let b = 0; b < BUCKETS; b++) for (let c = 0; c < 2; c++) {
      const pts = paths[b * 2 + c];
      if (!pts.length) continue;
      const lit = (b + 0.5) / BUCKETS;
      x.fillStyle = c ? `rgba(255, 252, 244, ${(lit * 0.95 * al).toFixed(3)})` : `rgba(226, 196, 128, ${(lit * 0.92 * al).toFixed(3)})`;
      x.beginPath();
      for (let j = 0; j < pts.length; j += 3) { const s = pts[j + 2]; x.rect(pts[j] - s / 2, pts[j + 1] - s / 2, s, s); }
      x.fill();
    }
  };

  // ---- the Creative corner: the pieces on one orbit, each whole, the nearer larger and brighter
  const pieces = (k, g) => {
    const { cx, cy, R } = place(k), w = W2[k];
    const Rr = R * w.scale * (0.35 + 0.65 * g);
    const turn = t * 0.16 * w.speed + w.spin;
    const at = imgs.map((im, i) => {
      const a = (i / imgs.length) * Math.PI * 2 + turn;
      const q = project(cx, cy, Rr, Math.cos(a) * Rr, 0, Math.sin(a) * Rr);
      return { im, q };
    }).sort((p, q) => p.q.z - q.q.z);
    at.forEach(({ im, q }) => {
      if (!im.complete || !im.naturalWidth) return;
      const box = Rr * 0.5 * q.s * (0.55 + 0.45 * Math.min(1, Math.max(0, q.z * 0.5 + 0.5)));
      const ar = im.naturalWidth / im.naturalHeight;
      const w0 = ar >= 1 ? box : box * ar, h0 = ar >= 1 ? box / ar : box;
      x.globalAlpha = w.alpha * Math.min(1, g * 1.6) * (0.3 + 0.7 * Math.min(1, Math.max(0, q.z * 0.5 + 0.5)));
      // (stood on the orbit, the piece's foot on it)
      x.drawImage(im, q.x - w0 / 2, q.y - h0 * 0.92, w0, h0);
    });
    x.globalAlpha = 1;
  };

  const draw = () => {
    if (!W) return;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, W, H);
    const g = reduced ? 1 : ease((performance.now() - openedAt) / 1300);
    rings(0, g);
    pieces(1, g);
  };

  const frame = (now) => {
    if (!live) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (!reduced) t += dt;
    tilt += (tiltTo - tilt) * Math.min(1, dt * 3);
    W2.forEach((w, k) => {
      const on = hover === k, other = typeof hover === 'number' && hover !== k, list = hover === 'list';
      const f = Math.min(1, dt * 4);
      w.speed += ((on ? 2.6 : 1) - w.speed) * f;
      w.scale += ((on ? 1.1 : other ? 0.93 : 1) - w.scale) * f;
      w.alpha += ((other ? 0.32 : list ? 0.55 : 1) - w.alpha) * f;
      if (!drag || drag.k !== k) { w.spin += w.v * dt; w.v *= Math.pow(0.04, dt); }
    });
    draw();
  };

  // ---- what the pointer (or the keyboard) is on
  const which = (el) => {
    const li = el?.closest?.('.mn-item');
    if (!li) return null;
    const k = worlds.findIndex((w) => w === li || w.contains(li) || li.contains(w));
    return k >= 0 ? k : 'list';
  };
  mn.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') hover = which(e.target); });
  mn.addEventListener('pointerleave', () => { hover = null; });
  mn.addEventListener('focusin', (e) => { hover = which(e.target); });
  mn.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    tiltTo = 0.52 + ((e.clientY / innerHeight) - 0.5) * 0.12;
  });

  // ---- turning a world by hand; a drag is not a click on it
  let drag = null;
  worlds.forEach((w, k) => {
    w.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      drag = { k, x: e.clientX, last: e.clientX, tm: performance.now(), moved: false, id: e.pointerId };
    });
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; worlds[drag.k].setPointerCapture?.(drag.id); mn.classList.add('is-turning'); }
    if (!drag.moved) return;
    const now = performance.now(), step = (e.clientX - drag.last) * 0.012;
    W2[drag.k].spin += step;
    W2[drag.k].v = step / Math.max(0.008, (now - drag.tm) / 1000);
    drag.last = e.clientX; drag.tm = now;
  });
  addEventListener('pointerup', () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    mn.classList.remove('is-turning');
    if (d.moved) worlds[d.k].addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true, once: true });
  });

  const handle = {
    open() {
      if (live) return;
      live = true; openedAt = performance.now(); last = 0;
      size();
      raf = requestAnimationFrame(frame);
    },
    close() { live = false; cancelAnimationFrame(raf); hover = null; },
    get hover() { return hover; }, set hover(v) { hover = v; },
    tick(n = 1, step = 16) { for (let i = 0; i < n; i++) frame((last || performance.now()) + step); },
    gathered() { openedAt = performance.now() - 5000; },
  };
  if (local) window.__worlds = handle;
  return handle;
}
