// The imprints (26 Dec 2026): the site's own things let into its gradients, one to a change of ground, so faint that only
// those who look will see them. The first was the way in's butterfly, in the change from paper to night (js/brand.js
// dawnField, 23 Nov). The user, of that one: "there should be subtle imprints like this, light, inside the gradient, not so
// obvious; this butterfly one was very right". So the others are made as it is: only light, no line and no edge, the
// shape gone soft into the colour behind it. (Large sharp ones on the paper were tried the same day and taken off: "not so
// obvious"; backup imprints-bold-2026-12-26.) What each is and why it is where it is: js/dawn.js PRINTS.
//   cocoon  a spindle wound thirty turns, on the thread it hangs by: the practice's thirty years
//   wing    a butterfly's left wings, the light held in the panes between the veins
//   orbits  the seven orbits, each closer to the one light they rise to
// Drawn once, small, as a picture of light; it costs nothing after that. No motion, nothing to point at.

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const at = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const quad = (a, c, b, t) => at(at(a, c, t), at(c, b, t), t);
const lit = (a) => `rgb(255 255 255 / ${clamp(a, 0, 1).toFixed(3)})`;
const wash = (g, a, b, s, e) => { const w = g.createLinearGradient(a[0], a[1], b[0], b[1]); w.addColorStop(0, lit(s)); w.addColorStop(1, lit(e)); return w; };
const cut = (g, draw) => { g.save(); g.globalCompositeOperation = 'destination-out'; g.strokeStyle = g.fillStyle = '#000'; g.lineCap = g.lineJoin = 'round'; draw(); g.restore(); };

// a wing: the cell near the body, then a pane between every two veins, each lit from one end
function wingOf(g, { root, cell, veins, edge, light, vein }) {
  for (let i = 0; i < veins.length - 1; i++) {
    const A = veins[i], B = veins[i + 1];
    g.beginPath();
    g.moveTo(...A[0]); g.quadraticCurveTo(...A[1], ...A[2]); g.quadraticCurveTo(...edge[i], ...B[2]); g.quadraticCurveTo(...B[1], ...B[0]);
    g.closePath();
    g.fillStyle = wash(g, at(A[0], B[0], 0.5), at(A[2], B[2], 0.5), light[i][0], light[i][1]);
    g.fill();
  }
  const last = veins[veins.length - 1][0];
  g.beginPath();
  g.moveTo(...root); g.quadraticCurveTo(...cell.up, ...veins[0][0]);
  veins.slice(1).forEach((v) => g.lineTo(...v[0]));
  g.quadraticCurveTo(...cell.down, ...root);
  g.closePath();
  g.fillStyle = wash(g, root, at(veins[0][0], last, 0.5), 0.25, 0.95);
  g.fill();
  cut(g, () => {
    g.lineWidth = vein;
    veins.slice(1, -1).forEach(([a, c, b]) => { g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...c, ...b); g.stroke(); });
    g.beginPath(); veins.forEach((v, i) => (i ? g.lineTo(...v[0]) : g.moveTo(...v[0]))); g.stroke();
  });
}

const DRAW = {
  cocoon: { w: 400, h: 760, draw(g) {
    const H = 560, half = (y) => 128 * Math.pow(Math.sin(Math.PI * clamp(y, 0.001, 0.999)), 0.5) * (1.06 - 0.16 * y);
    g.translate(208, 440); g.rotate(0.1);
    // its body, rounder on the lit side
    const body = () => { g.beginPath(); for (let i = 0; i <= 60; i++) { const y = i / 60; g.lineTo(-half(y), (y - 0.5) * H); } for (let i = 60; i >= 0; i--) { const y = i / 60; g.lineTo(half(y), (y - 0.5) * H); } g.closePath(); };
    const b = g.createLinearGradient(-130, 0, 130, 0);
    [[0, 0.12], [0.34, 1], [0.66, 0.6], [1, 0.08]].forEach(([s, v]) => b.addColorStop(s, lit(v)));
    body(); g.fillStyle = b; g.fill();
    // the thirty turns, let out of the light: wound slantwise, each round the front of it
    cut(g, () => {
      body(); g.clip();
      g.lineWidth = 8.4;
      for (let i = 0; i < 31; i++) {
        const Y = (i / 30 - 0.5) * H;
        g.beginPath(); g.moveTo(-150, Y - 22); g.quadraticCurveTo(0, Y + 34, 150, Y + 6); g.stroke();
      }
    });
    // the thread it hangs by
    g.strokeStyle = lit(0.8); g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, -H / 2 + 6); g.quadraticCurveTo(2, -H / 2 - 70, 14, -H / 2 - 160); g.stroke();
  } },
  wing: { w: 1000, h: 800, draw(g) {
    wingOf(g, {
      root: [960, 470], cell: { up: [860, 410], down: [880, 610] }, vein: 17,
      veins: [
        [[745, 462], [600, 462], [480, 508]], [[728, 484], [590, 520], [432, 574]], [[722, 508], [590, 580], [428, 660]],
        [[728, 536], [630, 640], [500, 735]], [[748, 562], [700, 670], [612, 772]], [[782, 580], [775, 690], [738, 772]],
        [[826, 584], [856, 670], [852, 724]],
      ],
      edge: [[440, 530], [414, 614], [452, 706], [550, 768], [676, 790], [812, 766]],
      light: [[0.7, 0.35], [0.45, 0.9], [0.8, 0.45], [0.4, 0.85], [0.75, 0.4], [0.35, 0.7]],
    });
    const fore = {
      root: [970, 440], cell: { up: [850, 222], down: [830, 424] }, vein: 17,
      veins: [
        [[640, 176], [470, 92], [250, 58]], [[604, 190], [380, 96], [150, 62]], [[584, 214], [330, 140], [92, 116]],
        [[572, 242], [330, 200], [100, 198]], [[570, 274], [350, 268], [148, 286]], [[580, 306], [390, 336], [214, 370]],
        [[602, 336], [450, 396], [300, 440]], [[640, 362], [540, 424], [428, 470]], [[700, 384], [640, 436], [566, 458]],
      ],
      edge: [[196, 50], [98, 66], [84, 156], [114, 244], [174, 330], [250, 410], [360, 470], [500, 476]],
      light: [[0.4, 0.8], [0.85, 0.4], [0.45, 0.95], [0.9, 0.5], [0.4, 0.85], [0.8, 0.4], [0.5, 0.9], [0.8, 0.45]],
    };
    const v = fore.veins, L = v.length - 1;
    // (the forewing lies over the hindwing, a gap of the ground's own colour between them)
    cut(g, () => {
      g.lineWidth = 34;
      g.beginPath();
      g.moveTo(...fore.root); g.quadraticCurveTo(...fore.cell.up, ...v[0][0]); g.quadraticCurveTo(...v[0][1], ...v[0][2]);
      fore.edge.forEach((c, i) => g.quadraticCurveTo(...c, ...v[i + 1][2]));
      g.quadraticCurveTo(...v[L][1], ...v[L][0]); g.quadraticCurveTo(...fore.cell.down, ...fore.root);
      g.closePath(); g.fill(); g.stroke();
    });
    wingOf(g, fore);
  } },
  orbits: { w: 1000, h: 1000, draw(g) {
    // seven circles, one inside the other, each let out of the one round it a little off its middle, so the light gathers on
    // one side and all of them close on the same place
    let x = 500, y = 500, r = 480;
    for (let k = 0; k < 7; k++) {
      const n = r * 0.76, s = (r - n) * 0.5, a = 2.7 + k * 0.34, nx = x + Math.cos(a) * s, ny = y + Math.sin(a) * s;
      const c = [Math.cos(a) * r, Math.sin(a) * r];
      g.fillStyle = wash(g, [x - c[0], y - c[1]], [x + c[0], y + c[1]], 0.85, 0.3);
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      cut(g, () => { g.beginPath(); g.arc(nx, ny, n + mix(34, 13, k / 6), 0, TAU); g.fill(); });
      x = nx; y = ny; r = n;
    }
    g.fillStyle = lit(1);
    g.beginPath(); g.arc(x, y, r * 0.92, 0, TAU); g.fill();
  } },
};

// halve a picture n times and bring it back up the same way: every edge let go, evenly
function soften(c, n) {
  const step = (from, w, h) => { const t = document.createElement('canvas'); t.width = Math.max(1, w); t.height = Math.max(1, h); const x = t.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, t.width, t.height); return t; };
  const sizes = [];
  let k = c;
  for (let i = 0; i < n; i++) { sizes.push([k.width, k.height]); k = step(k, Math.round(k.width / 2), Math.round(k.height / 2)); }
  for (let i = 0; i < 2; i++) { const s = step(k, k.width, k.height), x = s.getContext('2d'); x.globalAlpha = 0.25; [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => x.drawImage(k, dx, dy)); k = s; }
  while (sizes.length) k = step(k, ...sizes.pop());
  return k;
}

// the picture of one: light only (hex), w px wide, its edges let go over soft halvings (2 to 4)
export function imprint(kind, w, { hex = '#b7c8f6', soft = 3 } = {}) {
  const D = DRAW[kind], pad = 0.12, k = w / (D.w * (1 + 2 * pad)), c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(D.h * (1 + 2 * pad) * k);
  const g = c.getContext('2d');
  g.scale(k, k); g.translate(D.w * pad, D.h * pad);
  g.save(); D.draw(g); g.restore();
  const s = soften(c, soft), x = s.getContext('2d');
  x.globalCompositeOperation = 'source-in'; x.fillStyle = hex; x.fillRect(0, 0, s.width, s.height);
  return s;
}
