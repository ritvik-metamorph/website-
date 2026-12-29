// The Family Wealth Picture as a farmhouse and its land (29 Dec; the Investor Corner). The client's Notion: "a visual
// representation of all these factors through fulfillment of home", "a video of all the variables", at the quality of a
// painted scene. The user: a farmhouse, open to the view, with the bank to one side and the balance written on it, the
// garage, the family, the passions, the instruments: "a lot more things change". So every number the visitor sets moves
// something here, and each thing here answers to one of them:
//   the house    its rooms are added as what is earned, held and spent on the home grows; it is cut open at the front as
//                an architect's model is, so what is in the rooms (living, and royal spending) and the electronics show
//   the bank     stands on columns that are stacks of coins: silver is what is saved, gold what is invested. As they grow
//                they lift its roof, and the balance is written across it; money with no plan waits outside in sacks
//   the orchard  what is invested: each tree a part of it. Higher risk grows it taller, and less evenly
//   the garage   royal spending; the vehicles back in from the lane
//   the studio   experiences: the instruments on one side, the art on the other
//   the garden   the table outside, the lights, the pool, the vegetables, the animals
//   the family   as many as were set, and the children older as the years pass; their own workshop; the school's van
//   the lane     what the wealth makes possible: a stall, a shop, a second property
//   beyond       the city, the town or the fields, as chosen; debt puts the lights out and dries the land
// It is drawn as a painting is (js/estate-kit.js); the things themselves are js/estate-things.js; the numbers are
// js/wealth-model.js. Handle on localhost: __investors.tool.house.

import * as THREE from '../assets/vendor/three.module.min.js';
import { Maker, paintBox, finisher, SKY_V, SKY_F, TAU, clamp, lerp, smooth, ease, V, C, seeded, canvasTex, LAMPS } from './estate-kit.js';
import { K, RW, RD, RH, room, sideWindow, roofOver, chimney, F, E, S, B, car, bicycle, scooter, schoolVan, person, child, childLeg, pram, dog, cat, hen, cow, horse, crown, trunk, palm, shrub, flowers, vegetables, fountain, lampC } from './estate-things.js';
import { rupees } from './wealth-model.js';

const FOV = 30;
// where each place stands when the land is small, and when it is large; and how it is looked at (the middle looked at, how
// much of it to take in, from how high, turned how far from its own front)
export const PLACES = {
  all: { name: 'The estate' },
  house: { name: 'House', near: [0, -3.6, 0], far: [0, -5, 0], look: [0, 3, 0.4], fit: [11, 7.4], el: 0.17, az: 0.1 },
  bank: { name: 'Bank', near: [-9.8, -0.6, 0.4], far: [-18.4, -1.6, 0.5], look: [0, 3.0, 0], fit: [10.5, 8], el: 0.15, az: 0.2 },
  garage: { name: 'Garage', near: [8.5, -1.8, -0.22], far: [14.8, -3.2, -0.16], look: [0, 1.4, 1], fit: [9.6, 5.4], el: 0.16, az: -0.2 },
  family: { name: 'Family', near: [-0.6, 2.3, 0], far: [-0.6, 2.4, 0], look: [0, 1.0, 0], fit: [8, 4.6], el: 0.15, az: 0.06 },
  studio: { name: 'Music and art', near: [12.0, 6.2, -0.5], far: [21.3, 7.6, -0.55], look: [0, 1.5, 0], fit: [8.6, 4.8], el: 0.17, az: 0.34 },
  garden: { name: 'Garden', near: [0.4, 5.6, 0], far: [0.4, 8.4, 0], look: [0, 0.8, 0], fit: [15, 8], el: 0.36, az: 0.12 },
  orchard: { name: 'Orchard', near: [-12.4, 8.2, 0.2], far: [-21.4, 11.2, 0.25], look: [0, 1.4, 0], fit: [11, 6.4], el: 0.24, az: -0.05 },
  lab: { name: 'Children’s lab', near: [-5.4, 6.4, 0.3], far: [-10.6, 7.6, 0.35], look: [0, 1.1, 0.4], fit: [7, 4], el: 0.17, az: 0 },
  lane: { name: 'Lane', near: [9.4, 9.8, -0.2], far: [15.2, 15.2, -0.16], look: [0, 1.5, 0], fit: [9, 5], el: 0.2, az: 0.12 },
};
const LANE = [14.6, 21.5];

export function createEstate(canvas, { skin = 'ink', reduced = false, onNote = null, onPlace = null } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); } catch (e) { return null; }
  if (!renderer.capabilities.isWebGL2) { renderer.dispose(); return null; }
  const phone = Math.min(innerWidth, innerHeight) < 600 || innerWidth <= innerHeight;
  renderer.autoClear = false; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const rand = seeded(4242), paint = paintBox(rand), U = paint.U;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1.4, 0.5, 700);
  const fin = finisher(renderer, U, { samples: phone ? 2 : 4 });

  // ---- the evening: the sun gone low on the left, warm; the rest of the sky deep blue over everything
  const EVE = {
    fair: { sun: C('#ffb491').clone().multiplyScalar(0.86), sky: C('#7a95ea').clone().multiplyScalar(0.72), earth: C('#5a5390').clone().multiplyScalar(0.46), fog: C('#6f80c6').clone().multiplyScalar(0.8), top: C('#122a6c'), mid: C('#2f55ad'), low: C('#7f8fd6'), glow: C('#f2a48e'), ca: C('#5a6fb8'), cb: C('#eeb0a6') },
    night: { sun: C('#7f97d8').clone().multiplyScalar(0.42), sky: C('#5570b8').clone().multiplyScalar(0.44), earth: C('#2c2f57').clone().multiplyScalar(0.5), fog: C('#39477f').clone().multiplyScalar(0.8), top: C('#0b1638'), mid: C('#1f3470'), low: C('#4a5a9c'), glow: C('#7d6f9c'), ca: C('#39457e'), cb: C('#56609a') },
  };
  const skyU = { tBrush: U.tBrush, uTime: U.uTime, uNight: { value: 0 }, uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uGlowC: { value: new THREE.Color() }, uCloudA: { value: new THREE.Color() }, uCloudB: { value: new THREE.Color() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24), new THREE.ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, uniforms: skyU, side: THREE.BackSide, depthWrite: false }));
  sky.frustumCulled = false; sky.renderOrder = 5; scene.add(sky);
  const sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true;
  sun.shadow.mapSize.set(phone ? 1536 : 2560, phone ? 1536 : 2560); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2; scene.add(sun, sun.target);
  const setHour = (n) => {
    const a = EVE.fair, b = EVE.night, m = (o, k) => o.lerpColors(a[k], b[k], n);
    m(U.uSun.value, 'sun'); m(U.uSky.value, 'sky'); m(U.uEarth.value, 'earth'); m(U.uFogC.value, 'fog'); m(skyU.uTop.value, 'top'); m(skyU.uMid.value, 'mid'); m(skyU.uLow.value, 'low'); m(skyU.uGlowC.value, 'glow'); m(skyU.uCloudA.value, 'ca'); m(skyU.uCloudB.value, 'cb'); skyU.uNight.value = n;
  };
  setHour(0);

  // ---- the places, and the things in them. A thing knows when it is there (its test), and comes and goes by itself
  const at = {}, things = [], live = [];
  for (const k in PLACES) if (k !== 'all') { at[k] = new THREE.Group(); at[k].userData.k = k; scene.add(at[k]); }
  let seed = 1, ST = null, first = true;
  const meshOf = (M, mat, cast = true) => { const m = new THREE.Mesh(M.geometry(), mat); m.castShadow = cast; m.receiveShadow = true; if (mat === paint.leaves) m.customDepthMaterial = paint.leafDepth; return m; };
  const build = (fn) => { const M = new Maker(++seed), L = new Maker(seed + 0.5), W = new Maker(seed + 0.7), out = []; fn(M, L, W); if (M.P.length) out.push(meshOf(M, paint.solid)); if (L.P.length) out.push(meshOf(L, paint.leaves)); if (W.P.length) out.push(meshOf(W, paint.water, false)); return out; };
  // [x, y, z, turned, size]; o: d a place in the order of arriving, drive it comes along the lane, say what the note says
  function put(parent, [x = 0, y = 0, z = 0, ry = 0, s = 1], test, fn, o = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.visible = false; parent.add(g);
    let p = parent; while (p && !p.userData.k) p = p.parent;
    const t = { g, s, test, fn, k: 0, goal: 0, wait: 0, meshes: null, pose: [x, y, z, ry], place: o.place || p?.userData.k || 'far', o };
    things.push(t); if (o.live) live.push(t);
    return t;
  }
  const always = () => true;
  const raise = (t) => { if (!t.meshes) { t.meshes = build(t.fn); t.meshes.forEach((m) => { m.base = m.material; if (t.o.still) m.castShadow = false; t.g.add(m); }); } };
  function pose(t) {
    const k = t.k, e = ease(k), g = t.g; g.visible = k > 0.001;
    const run = k > 0.999 ? 1 : smooth(0.15, 1, k);
    if (t.o.drive) { const [x, y, z] = t.pose, q = 1 - e; g.position.set(x - q * q * 6 * Math.sign(t.o.drive), y, z + q * 19); g.rotation.y = t.pose[3] + Math.sin(q * Math.PI) * 0.3 * Math.sign(t.o.drive); g.scale.setScalar(t.s); return; }
    if (t.o.drop) g.scale.setScalar(t.s * (0.4 + 0.6 * e)); else g.scale.set(t.s * (0.86 + 0.14 * e), t.s * Math.max(0.02, e), t.s * (0.86 + 0.14 * e));
    t.meshes?.forEach((m) => {
      if (run < 1) { if (m.material === m.base) m.material = paint.coming(m.base); m.material.uniforms.uK.value = run; } else if (m.material !== m.base) { paint.back(m.material); m.material = m.base; }
    });
  }

  // ---- the land, the lane, the ways between the places
  const land = new THREE.Mesh((() => { const M = new Maker(0.2); M.box(0, -1, 0, 1, 1, 1, '#ffffff'); return M.geometry(); })(), paint.ground);
  land.scale.set(640, 1, 640); land.receiveShadow = true; scene.add(land);
  const laneG = new THREE.Group(); scene.add(laneG);
  build((M) => { M.box(0, 0, 0, 420, 0.05, 4.4, K.road).box(0, 0.012, 2.6, 420, 0.06, 0.8, '#a3977f').box(0, 0.012, -2.6, 420, 0.06, 0.8, '#a3977f'); for (let i = 0; i < 40; i++) M.box(-78 + i * 4, 0.052, 0, 1.8, 0.01, 0.12, K.cloth); }).forEach((m) => { m.castShadow = false; laneG.add(m); });
  const ways = [];
  const way = (w, pts, test) => { const g = new THREE.BufferGeometry(), n = 26, P = new Float32Array(n * 18); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const N = new Float32Array(n * 18), Q = new Float32Array(n * 18), A = new Float32Array(n * 12), c = C(K.path); for (let i = 0; i < n * 6; i++) { N[i * 3 + 1] = 1; Q.set([c.r, c.g, c.b], i * 3); A[i * 2 + 1] = 0.77; } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(Q, 3)); g.setAttribute('aInk', new THREE.BufferAttribute(A, 2)); const m = new THREE.Mesh(g, paint.solid); m.frustumCulled = false; m.receiveShadow = true; scene.add(m); ways.push({ m, w, pts, test, n, k: 0 }); };
  const wv = V(), lay = (o) => {
    const c = new THREE.CatmullRomCurve3(o.pts().map(([x, z]) => V(x, 0, z))), P = o.m.geometry.attributes.position, w = o.w * 0.5 * ease(o.k); let a, b;
    for (let i = 0; i <= o.n; i++) { c.getPoint(i / o.n, wv); const x = wv.x, z = wv.z, t = c.getTangent(i / o.n, V()), ww = w * (1 + Math.sin(i * 2.1) * 0.05), p = [x + t.z * ww, z - t.x * ww], q = [x - t.z * ww, z + t.x * ww]; if (i) { const j = (i - 1) * 6; [[...a], [...q], [...p], [...a], [...b], [...q]].forEach(([X, Z], u) => P.setXYZ(j + u, X, 0.035 + o.w * 0.002, Z)); } a = p; b = q; }
    P.needsUpdate = true; o.m.visible = o.k > 0.01;
  };
  const front = (k, x = 0, z = 0) => { const v = V(x, 0, z); at[k].localToWorld(v); return [v.x, v.z]; };
  const gateX = () => lerp(4.6, 7.4, plot);
  way(2.0, () => [front('house', 0, 3.2), [0.6, front('house', 0, 5)[1] + 1.2], [lerp(2.6, 4.2, plot), lerp(6.6, 10, plot)], [gateX(), lerp(10.4, 15, plot)], [gateX(), laneZ()]], always);
  way(3.2, () => [front('garage', 0, 2.2), front('garage', -0.3, 5), [lerp(6.0, 9.6, plot), lerp(5.6, 8.6, plot)], [gateX(), lerp(10.2, 14.6, plot)], [gateX(), laneZ()]], (s) => s.cars >= 1);
  way(1.4, () => [front('bank', 0, 4.4), front('bank', 1.6, 6.2), [lerp(-3.6, -6, plot), lerp(3.0, 3.2, plot)], [lerp(-1, -1, plot), front('house', 0, 5.4)[1]], front('house', 0, 4.2)], always);
  way(1.2, () => [front('studio', 0, 2.8), front('studio', -1.4, 3.8), [gateX(), lerp(9.4, 13, plot)]], (s) => s.music + s.art > 0);
  way(1.2, () => [front('lab', 0, 2.2), front('lab', 1.6, 3), [lerp(-1.4, -3.4, plot), lerp(6.8, 6.8, plot)], [0, lerp(4.6, 4.2, plot)]], (s) => s.lab > 0);
  let plot = 0, laneAt = LANE[0];
  const laneZ = () => laneAt;

  // ---- far away: the hills, and what stands before them, by where the family lives
  const far = new THREE.Group(); scene.add(far);
  {
    const ridge = (z, h, c, f, s) => { const M = new Maker(++seed), pts = [[-330, -6]]; for (let i = 0; i <= 70; i++) { const x = -330 + i * 9.43; pts.push([x, h * (0.5 + 0.28 * Math.sin(i * f + s) + 0.17 * Math.sin(i * f * 2.7 + s * 2) + 0.06 * Math.sin(i * f * 7.1))]); } pts.push([330, -6]); M.slab(pts, z, 1, c); const m = new THREE.Mesh(M.geometry(), paint.solid); m.frustumCulled = false; far.add(m); };
    ridge(-262, 34, '#5f73b4', 0.21, 1); ridge(-215, 22, '#4c6a8f', 0.29, 3.2); ridge(-172, 11, '#3f6a62', 0.4, 5);
    // trees along the fields' edges
    const L = new Maker(++seed); for (let i = 0; i < (phone ? 34 : 60); i++) { const a = rand(), x = (rand() - 0.5) * 230, z = -30 - Math.pow(a, 0.8) * 110, s = 1.6 + rand() * 1.8; if (Math.abs(x) < 30 && z > -34) continue; crown(L, [[x, s * 1.0, z, s], [x + s * 0.7, s * 0.8, z, s * 0.7]], rand, { n: 9, size: 2.1, tones: ['#3a6e48', '#2f5f46', '#487a4a'] }); }
    const m = meshOf(L, paint.leaves, false); m.frustumCulled = false; far.add(m);
    const H = new Maker(++seed); for (let i = 0; i < 9; i++) { const x = -95 + i * 24 + (rand() - 0.5) * 12, z = -62 - rand() * 50; H.in(x, 0, z, (rand() - 0.5) * 0.8, () => H.box(0, 0, 0, 5, 2.8, 3.6, '#c9c4bb').box(1, 0.8, 1.82, 0.9, 1.1, 0.05, '#ffd79a', { glow: 1.4 }).slab([[-2.9, 0], [2.9, 0], [0, 1.6]], 0, 4, K.roof2, { shape: (p) => { p.y += 2.8; } })); } const hm = meshOf(H, paint.solid, false); hm.frustumCulled = false; far.add(hm);
  }
  const lit = (M, x, z, w, h, d, c, dens, o = {}) => { M.box(x, 0, z, w, h, d, c); const nx = Math.max(2, Math.round(w / 1.5)), ny = Math.round(h / 2.1); for (let i = 0; i < nx; i++) for (let j = 1; j < ny; j++) if (rand() < dens) M.box(x - w / 2 + (i + 0.5) * (w / nx), j * (h / ny), z + d / 2, w / nx * 0.5, h / ny * 0.42, 0.1, rand() < 0.75 ? '#ffd08a' : '#cfe0ff', { glow: 1.3, same: true }); if (o.top) M.box(x, h, z, w * 0.5, h * 0.14, d * 0.5, c).box(x, h * 1.14, z, 0.3, h * 0.12, 0.3, c); };
  put(far, [0, 0, -150], (s) => s.city === 'metro', (M) => { for (let i = 0; i < 58; i++) { const x = -165 + i * 5.7 + (rand() - 0.5) * 4, w = 3.6 + rand() * 3.6, h = 6 + Math.pow(rand(), 2.2) * 33 * (1 - Math.abs(x + 20) / 260); lit(M, x, rand() * 30, w, h, 5, ['#4f63a5', '#5a6bb0', '#44569a', '#6a74b6'][i % 4], 0.24, { top: h > 20 }); } }, { still: 1 });
  put(far, [0, 0, -128, 0, 0.86], (s) => s.city === 'tier2', (M) => { for (let i = 0; i < 66; i++) { const x = -150 + i * 4.6 + (rand() - 0.5) * 3, w = 3.4 + rand() * 3, h = 3 + rand() * 7.5; lit(M, x, rand() * 22, w, h, 6, ['#8a87b4', '#9a8fae', '#77809f', '#a59a9f'][i % 4], 0.26); if (i % 4 === 0) M.cyl(x, h, 2, 0.9, 0.9, 1.5, K.black); } M.cyl(34, 0, 4, 1.4, 0.9, 13, '#9aa0b4').cyl(34, 13, 4, 3.4, 3.4, 4, '#aeb3c6'); }, { still: 1 });
  put(far, [0, 0, -84], (s) => s.city === 'town', (M, L) => { for (let i = 0; i < 15; i++) { const x = -78 + i * 11 + (rand() - 0.5) * 6, z = rand() * 14; M.in(x, 0, z, (rand() - 0.5) * 0.9, () => { M.box(0, 0, 0, 6, 3, 4, ['#c9beb0', '#b9c2c4', '#cfae95'][i % 3]).box(1.2, 0.9, 2.02, 1, 1.2, 0.05, '#ffd08a', { glow: 1.4 }).slab([[-3.4, 0], [3.4, 0], [0, 1.8]], 0, 4.5, i % 2 ? K.roof : K.roof2, { shape: (p) => { p.y += 3; } }); }); if (i % 3 === 1) M.in(x + 5, 0, z + 2, i, () => palm(M, 7)); crown(L, [[x + 7, 2.2, z, 2.4]], rand, { n: 8, size: 2.2 }); } M.cyl(-22, 0, 0, 0.6, 0.6, 9, '#a8acb8').cyl(-22, 9, 0, 2.2, 2.2, 2.4, '#bcc0cc').slab([[-1, 0], [1, 0], [0, 1]], 0, 0.1, K.red, { shape: (p) => { p.x -= 22; p.y += 11.4; } }); }, { still: 1 });
  // a plane going somewhere, now and then, when there are foreign trips in it
  const plane = put(scene, [0, 0, 0], (s) => s.big === 'grand', (M) => { M.in(0, 0, 0, Math.PI / 2, () => M.cyl(0, 0, -2, 0.32, 0.32, 4, K.white, { rx: Math.PI / 2 }).ball(0, 0, 2, 0.32, K.white, { sz: 1.8 }).box(0, -0.05, 0.1, 5.4, 0.08, 0.8, K.silver).box(0, 0, -1.8, 1.8, 0.07, 0.4, K.silver).box(0, 0, -1.9, 0.08, 1.1, 0.6, K.ox)).box(-9, -0.02, 0, 14, 0.06, 0.06, K.white, { glow: 0.8 }); }, { still: 1, drop: 1, place: 'far', live: (t, T) => { const q = ((T * 0.018) % 1.25); t.g.position.set(-90 + q * 190, 30 + q * 9, -120); } });

  // ---- the house: columns of rooms, side by side; each room comes with the floor it is on
  const house = at.house, body = new THREE.Group(), base = new THREE.Group(); house.add(body, base); body.position.y = 0.42;
  const X = { A: -RW / 2, B: RW / 2, E: RW * 1.5, G: -RW * 1.5 };
  const cell = (c, up, test, wall, floor) => { const g = new THREE.Group(); g.position.set(X[c], up ? RH : 0, 0); body.add(g); const t = put(g, [], test, (M) => { room(M, wall, floor); for (const s of [-1, 1]) sideWindow(M, s * RW / 2, 0.95, s); }, { d: up ? 3 : 0 }); return { g, t }; };
  const h = (n) => (s) => s.home >= n;
  const A = cell('A', 0, h(0), '#d8a873', '#a8714a'), Bk = cell('B', 0, h(1), '#8fb0a3', '#b9b3a6'), Cb = cell('A', 1, h(2), '#b88798', '#9a6b4a'), D = cell('B', 1, h(2), '#7f97c4', '#9a6b4a'), Ew = cell('E', 0, h(3), '#4d6e5c', '#7e5338'), Fw = cell('E', 1, h(4), '#39466f', '#4e3a3a'), Gw = cell('G', 0, h(4), '#dcdcd6', '#c2bfb8'), Hw = cell('G', 1, h(4), '#93aab4', '#6f6a6a');
  const roofs = {}; for (const [c, up, test] of [['A', Cb, h(0)], ['B', D, h(1)], ['E', Fw, h(4)], ['G', Hw, h(4)]]) { const g = new THREE.Group(); g.position.set(X[c], RH, 0); body.add(g); roofs[c] = { g, up }; put(g, [], test, (M) => roofOver(M), { d: 5 }); }
  put(roofs.A.g, [-1.2, 0.72, -0.85], h(1), chimney, { d: 6 });
  // the floor it all stands on, and the veranda's edge
  for (const c of ['A', 'B', 'E', 'G']) put(base, [X[c], 0, 0.55], { A: h(0), B: h(1), E: h(3), G: h(4) }[c], (M) => { M.box(0, 0, 0, RW + 0.1, 0.42, RD + 1.5, K.stone); for (const x of [-RW / 2 + 0.2, RW / 2 - 0.2]) M.box(x, 0.42, RD / 2 + 0.5, 0.14, RH - 0.1, 0.14, K.trim); M.box(0, 0.42 + RH - 0.18, RD / 2 + 0.5, RW + 0.1, 0.16, 0.18, K.trim).box(0, 0.42 + RH - 0.04, RD / 2 - 0.12, RW + 0.1, 0.06, 1.5, K.roof2, { rx: 0.1 }); });
  put(house, [0, 0, RD / 2 + 1.35], always, (M) => { for (let i = 0; i < 3; i++) M.box(0, 0, 0.55 - i * 0.28, 2.4, 0.14 * (i + 1), 0.3, K.step); });
  // the living room
  const I = (a, b = 9) => (s) => s.interior >= a && s.interior <= b, X_ = (a, b = 9) => (s) => s.elec >= a && s.elec <= b, both = (...f) => (s) => f.every((x) => x(s));
  const R = (c, list) => list.forEach(([p, test, fn], i) => put(c.g, [p[0], p[1] + 0.14, p[2], p[3] || 0, p[4] || 1], (s) => c.t.test(s) && test(s), fn, { d: 2 + i * 0.35 }));
  const Zb = -RD / 2 + 0.2; // (against the back wall)
  R(A, [
    [[0, 2.86, 0.2], I(0, 1), F.bulb], [[-0.7, 0, -0.5], I(0, 0), F.charpai], [[0.9, 0, 0.7], I(0, 0), F.mat], [[1.35, 1.35, Zb + 0.12], I(0, 0), F.shelf], [[1.3, 0.3, Zb + 0.4], both(I(0, 0)), F.matka],
    [[1.45, 1.4, Zb + 0.12], (s) => s.interior === 0 && s.elec === 0, F.radio],
    [[-0.5, 0, 0.35], I(1, 2), (M) => F.rug(M, K.red, K.mustard)], [[-0.85, 0, -0.75], I(1, 1), (M) => F.sofa(M, K.teal)], [[-0.75, 0, 0.45], I(1, 1), (M) => F.table(M)], [[-2.0, 0, -0.95], I(1, 2), F.lamp], [[-0.85, 1.35, Zb], I(1, 1), (M) => F.picture(M, 1)], [[1.2, 0.4, Zb + 0.05], I(1, 9), (M) => F.curtains(M, K.rust)],
    [[0, 2.86, 0.3], I(2, 2), (M) => F.chandelier(M, K.gold, 6, 0.42)], [[-0.85, 0, -0.75], I(2, 2), (M) => F.sofa(M, K.indigo, 2.3)], [[1.5, 0, 0.35, -1.2], I(2, 9), (M) => F.armchair(M, K.mustard)], [[-0.6, 0, 0.5], I(2, 2), (M) => F.table(M, K.dark, 1.2)], [[-1.35, 1.35, Zb], I(2, 2), (M) => F.picture(M, 0, 0.8, 0.9)], [[-0.35, 1.45, Zb], I(2, 2), (M) => F.picture(M, 2, 0.8, 0.6)], [[-2.05, 0, 0.8], I(2, 9), (M) => F.plant(M, 1.05)],
    [[0, 0.01, 0], I(3), F.marble], [[0, 0.03, 0.4], I(3), (M) => F.rug(M, K.ox, K.gold, 3)], [[0, -0.14, 0], I(3), F.goldTrim], [[0, 2.86, 0.3], I(3), (M) => F.chandelier(M, K.gold, 12, 0.62)], [[-0.75, 0.02, -0.75], I(3), (M) => F.sofa(M, K.ox, 2.5, K.gold)], [[-0.6, 0.02, 0.5], I(3), (M) => F.table(M, K.gold, 1.3)], [[-0.75, 1.25, Zb + 0.02], I(3), (M) => F.picture(M, 3, 1.5, 1.05, K.gold)], [[-2.02, 0, -1.0], I(3), F.vase],
    [[2.0, 0, 0.9, -1.35], both(X_(1, 3), I(1)), (M) => F.console(M, K.dark, 1.3)], [[2.0, 0.46, 0.9, -1.35], both(X_(1, 1)), (M) => F.tv(M, 0.8)], [[2.0, 0.46, 0.9, -1.35], X_(2, 9), (M) => F.tv(M, 1.25)], [[0.4, 0, 1.1], X_(4), F.robotVac],
  ]);
  // the kitchen, and the table
  R(Bk, [
    [[-1.2, 0, Zb + 0.3], I(0, 0), F.stove], [[-1.1, 1.35, Zb + 0.14], I(0, 0), F.shelf], [[1.0, 0, 0.2], I(0, 0), F.mat], [[0, 2.86, 0.2], I(0, 0), F.bulb], [[1.75, 0, Zb + 0.3], X_(0, 1), (M) => F.fridge(M)], [[1.65, 0, Zb + 0.3], X_(2), (M) => F.fridge(M, 1)],
    [[-0.75, 0, Zb + 0.3], I(1, 2), (M) => F.counter(M, K.leaf2)], [[-0.75, 1.6, Zb + 0.18], I(1, 2), (M) => F.hanging(M, K.leaf2)], [[0.4, 0, 0.62], I(1, 1), (M) => F.dining(M, K.wood, 2)], [[0.4, 2.86, 0.6], I(1, 1), (M) => F.pendants(M, 1)],
    [[0.2, 0, 0.62], I(2, 2), (M) => F.dining(M, K.dark, 3)], [[0.2, 2.86, 0.6], I(2, 2), (M) => F.pendants(M, 3)],
    [[0, 0.01, 0], I(3), F.marble], [[0, -0.14, 0], I(3), F.goldTrim], [[-0.75, 0, Zb + 0.3], I(3), (M) => F.counter(M, K.indigo, K.white)], [[-0.75, 1.6, Zb + 0.18], I(3), (M) => F.hanging(M, K.indigo)], [[0.2, 0, 0.62], I(3), (M) => F.dining(M, K.white, 3, 1)], [[0.2, 2.86, 0.6], I(3), (M) => F.pendants(M, 3, K.gold)],
  ]);
  // upstairs: where they sleep; and a study, or the children's room
  R(Cb, [[[-0.7, 0, -0.35], I(0, 2), (M) => F.bed(M, K.indigo)], [[-0.7, 0, -0.35], I(3), (M) => F.bed(M, K.ox, 1)], [[0.55, 0, Zb + 0.3], always, F.bedside], [[1.65, 0, Zb + 0.35], always, (M) => F.wardrobe(M)], [[-0.7, 1.6, Zb], I(1, 2), (M) => F.picture(M, 2, 0.9, 0.55)], [[1.3, 0, 0.9, -0.7], I(2), (M) => F.armchair(M, K.pink)], [[0, 2.86, 0.2], I(2), (M) => F.chandelier(M, K.gold, 5, 0.32)], [[0, 2.86, 0.2], I(0, 1), F.bulb], [[0, -0.14, 0], I(3), F.goldTrim]]);
  const kids = (s) => s.ages.some((a) => a < 16);
  R(D, [[[-1.1, 0, Zb + 0.5], (s) => kids(s), F.bunk], [[0.3, 0, 0.8], kids, F.toys], [[1.35, 0, Zb + 0.35], X_(0, 0), (M) => F.desk(M, 0)], [[1.35, 0, Zb + 0.35], X_(1, 3), (M) => F.desk(M, 1)], [[1.35, 0, Zb + 0.35], X_(4), (M) => F.desk(M, 4)], [[-1.1, 0, Zb + 0.12], (s) => !kids(s), (M) => F.bookcase(M, K.wood, 1.5, 2.2)], [[-1.0, 0, 0.5, 0.5], (s) => !kids(s), (M) => F.armchair(M, K.teal)], [[1.35, 1.55, Zb], I(1), (M) => F.picture(M, 0, 0.8, 0.5)], [[0, 2.86, 0.2], always, F.bulb], [[0.2, 0, 0.5], I(1), (M) => F.rug(M, K.indigo, K.cloth, 2)]]);
  // the wing: books and a fire; above it a room for films; at the other end, pictures, and a place to keep fit
  R(Ew, [[[-1.45, 0, Zb + 0.12], always, (M) => F.bookcase(M, K.dark, 1.4, 2.5, 1)], [[1.45, 0, Zb + 0.12], always, (M) => F.bookcase(M, K.dark, 1.4, 2.5, 1)], [[0, 0, Zb + 0.12], always, F.fireplace], [[0, 1.5, Zb], always, (M) => F.picture(M, 3, 1.0, 0.75, K.gold)], [[0, 0, 0.5], always, (M) => F.rug(M, K.ox, K.mustard)], [[-0.95, 0, 0.5, 0.7], always, (M) => F.armchair(M, K.ox)], [[0.95, 0, 0.5, -0.7], always, (M) => F.armchair(M, K.ox)], [[1.9, 0, 0.9], always, F.globe], [[0, 2.86, 0.2], always, (M) => F.chandelier(M, K.gold, 8, 0.45)]]);
  put(Ew.g, [0, RH, 0], (s) => s.home === 3, (M, L) => { M.box(0, 0, 0, RW + 0.1, 0.1, RD + 0.2, K.step); for (const [x, z, w, d] of [[0, RD / 2, RW, 0.05], [RW / 2, 0, 0.05, RD]]) M.box(x, 0.85, z, w, 0.05, d, K.black); for (let i = 0; i < 12; i++) M.box(-RW / 2 + 0.2 + i * 0.39, 0.1, RD / 2, 0.03, 0.76, 0.03, K.black); M.box(-0.4, 0.1, -1.4, 3.2, 0.42, 0.42, K.trim); for (let i = 0; i < 4; i++) L.in(-1.6 + i * 0.8, 0.5, -1.4, 0, () => shrub(L, rand, 0.36)); M.in(-1.1, 0.1, 0.4, 0.4, () => B.lounger(M)).in(0.0, 0.1, 0.3, 0, () => B.umbrella(M)); }, { d: 6 });
  put(Ew.g, [1.6, RH + 0.1, 0.7], (s) => s.home === 3, S.telescope, { d: 7 });
  R(Fw, [[[0, 0, Zb + 0.1], always, F.screen], [[-1.3, 0, 0.55], always, (M) => F.recliner(M)], [[0, 0, 0.55], always, (M) => F.recliner(M)], [[1.3, 0, 0.55], always, (M) => F.recliner(M)]]);
  R(Gw, [[[-1.2, 1.0, Zb], always, (M) => F.picture(M, 0, 1.2, 1.25, K.gold)], [[0.35, 1.1, Zb], always, (M) => F.picture(M, 1, 1.0, 1.0, K.gold)], [[1.55, 1.0, Zb], always, (M) => F.picture(M, 2, 0.9, 1.3, K.gold)], [[-1.3, 0, 0.2], always, (M) => F.plinthArt(M, 0)], [[0, 0, 0.2], always, (M) => F.plinthArt(M, 1)], [[1.3, 0, 0.2], always, (M) => F.plinthArt(M, 2)], [[0, 0, 1.15], always, F.rope], [[0, 2.86, 0.2], always, (M) => F.pendants(M, 3, K.gold)]]);
  R(Hw, [[[0, 0, 0.1], always, F.gym], [[1.8, 0, Zb + 0.4], (s) => s.big !== 'rare', F.safe], [[0, 2.86, 0.2], always, F.bulb]]);
  // what the electronics put on the outside of it
  put(roofs.A.g, [1.4, 0.92, 0.78, 0, 1.2], X_(1), E.dish, { d: 7 });
  put(roofs.B.g, [0, 0.98, 0.95], both(X_(3), h(1)), (M) => M.in(0, 0, 0, 0, () => E.solar(M), 1, 0.69), { d: 7 });
  put(roofs.E.g, [0, 0.98, 0.95], both(X_(4), h(4)), (M) => M.in(0, 0, 0, 0, () => E.solar(M), 1, 0.69), { d: 7 });
  put(Bk.g, [RW / 2 + 0.2, 1.9, 1.05, Math.PI / 2], both(X_(2), (s) => s.home < 3), E.ac, { d: 6 });
  put(A.g, [-RW / 2 - 0.2, 1.9, 1.05, -Math.PI / 2], both(X_(3), (s) => s.home < 4), E.ac, { d: 6 });
  put(D.g, [RW / 2 + 0.2, 1.7, 1.05, Math.PI / 2], both(X_(3), h(2), (s) => s.home < 4), E.ac, { d: 6 });
  put(Ew.g, [RW / 2 + 0.2, 1.7, 1.05, Math.PI / 2], both(X_(2), h(3)), E.ac, { d: 6 });
  // by the door: bags packed for somewhere, a plant, the cat
  put(house, [1.9, 0.42, RD / 2 + 0.75, -0.3], (s) => s.trips, S.bags, { d: 6, place: 'garden' });
  put(house, [-1.75, 0.42, RD / 2 + 0.8], always, (M) => F.plant(M, 0.95), { d: 5, place: 'garden' });

  // ---- the bank: columns of coins, and the roof they hold up
  const bank = at.bank, lift = new THREE.Group(); bank.add(lift);
  put(bank, [], always, (M) => { for (let i = 0; i < 4; i++) M.box(0, i * 0.17, 0.35 - i * 0.02, 8.6 - i * 0.42, 0.17, 5.4 - i * 0.42, i % 2 ? K.step : K.stone); });
  const hall = put(bank, [0, 0.68, -0.9], always, (M) => { M.box(0, 0, -0.9, 6.6, 1, 0.2, '#35456f').box(-3.2, 0, 0, 0.2, 1, 1.9, '#35456f').box(3.2, 0, 0, 0.2, 1, 1.9, '#35456f'); });
  const vault = put(bank, [0, 0.68, -1.62], always, (M) => { M.cyl(0, 0.86, 0, 0.86, 0.86, 0.12, K.metal, { rx: Math.PI / 2, seg: 28 }).ring(0, 0.86, 0.13, 0.76, 0.07, K.gold, { seg: 30 }).cyl(0, 0.86, 0.12, 0.6, 0.6, 0.08, K.steel, { rx: Math.PI / 2, seg: 26 }).ring(0, 0.86, 0.26, 0.26, 0.035, K.gold); for (let i = 0; i < 5; i++) M.in(0, 0.86, 0.25, 0, () => M.rod([0, 0, 0], [Math.cos(i * 1.257) * 0.36, Math.sin(i * 1.257) * 0.36, 0], 0.026, K.gold)); for (let i = 0; i < 8; i++) M.cyl(Math.cos(i * 0.785) * 0.68, 0.86 + Math.sin(i * 0.785) * 0.68, 0.1, 0.045, 0.045, 0.06, K.silver, { rx: Math.PI / 2, seg: 8 }); }, { d: 2 });
  const COL = [-2.85, -1.71, -0.57, 0.57, 1.71, 2.85], CH = 0.155, NC = 34;
  const coins = (() => { const M = new Maker(7); M.cyl(0, 0, 0, 0.44, 0.44, CH * 0.9, '#ffffff', { seg: 18 }).cyl(0, CH * 0.9, 0, 0.36, 0.36, 0.008, '#ffffff', { seg: 18, same: true }); const m = new THREE.InstancedMesh(M.geometry(), paint.solid, COL.length * NC); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const q = new THREE.Matrix4(); for (let i = 0; i < COL.length * NC; i++) { const c = Math.floor(i / NC), j = i % NC; q.makeRotationY(j * 1.3).setPosition(COL[c] + Math.sin(j * 2.3 + c) * 0.022, 0.68 + j * CH, 0.95 + Math.cos(j * 1.9 + c * 2) * 0.022); m.setMatrixAt(i, q); m.setColorAt(i, C(K.silver)); } bank.add(m); return m; })();
  // the roof: the balance across the beam, a coin of seven rings in the gable
  put(lift, [], always, (M) => { M.box(0, 0, 0.0, 7.5, 0.2, 3.5, K.trim).box(0, 0.2, 0, 7.3, 1.24, 3.3, K.stone).box(0, 1.44, 0, 7.8, 0.18, 3.8, K.trim); M.slab([[-3.8, 1.62], [3.8, 1.62], [0, 3.05]], 0, 3.4, K.stone).slab([[-3.3, 1.72], [3.3, 1.72], [0, 2.86]], 1.62, 0.2, '#dfe0da'); for (const s of [-1, 1]) M.in(s * 1.96, 2.42, 0, 0, () => M.box(0, 0, 0, 4.25, 0.16, 3.9, K.trim), 1, 0, -s * 0.3605); M.cyl(0, 2.14, 1.7, 0.42, 0.42, 0.1, K.gold, { rx: Math.PI / 2, seg: 24 }); for (let i = 0; i < 3; i++) M.ring(0, 2.14, 1.81, 0.34 - i * 0.1, 0.018, K.ochre); });
  put(lift, [0, 0, 0], (s) => s.pot >= 5, (M) => { M.cyl(0, 2.7, -0.3, 1.25, 1.2, 0.7, K.stone, { seg: 18 }).turn(0, 3.4, -0.3, [[1.32, 0], [1.2, 0.5], [0.8, 0.98], [0.2, 1.22], [0, 1.24]], K.gold, { seg: 20 }).cyl(0, 4.62, -0.3, 0.05, 0.02, 0.7, K.gold); }, { d: 4 });
  for (const s of [-1, 1]) put(bank, [s * 5.3, 0, -0.9], (S_) => S_.pot >= 3, (M) => { M.box(0, 0, 0, 2.6, 0.5, 3, K.stone).box(0, 0.5, 0, 2.4, 2.9, 2.8, K.plaster).box(0, 3.4, 0, 2.7, 0.18, 3.1, K.trim); for (const x of [-0.5, 0.5]) M.box(x, 1.2, 1.4, 0.55, 1.5, 0.06, K.dark).box(x, 1.26, 1.43, 0.43, 1.38, 0.05, '#ffd79a', { glow: 0.9 }); }, { d: 3 });
  const board = document.createElement('canvas'); board.width = 1280; board.height = 224; const bt = new THREE.CanvasTexture(board); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 8;
  { const M = new Maker(9); M.uv = true; M.face(0, 0.82, 1.665, 7.0, 1.225, '#ffffff', { uv: 1, glow: 1 }); const m = new THREE.Mesh(M.geometry(), paint.page(bt)); lift.add(m); }
  for (let i = 0; i < 6; i++) put(bank, [[-2.0, 1.9, -3.1, 3.0, -0.9, 4.1][i], 0, 3.5 + (i % 3) * 0.42, i, 0.95], (s) => s.sacks > i, B.sack, { d: i });
  put(bank, [0, 0.68, 1.5], (s) => s.debt, (M) => { for (let i = 0; i < 9; i++) M.box(0, i * 0.17, 0, 5.4, 0.15, 0.06, i % 2 ? K.metal : K.steel); }, { d: 1 });

  // ---- the orchard: one tree, many times, each its own size
  const NT = 20, orch = at.orchard, treeSet = (() => { const M = new Maker(11), L = new Maker(12), G = new Maker(13); trunk(M, 1.25, 0.1, [[0.4, 1.6, 0.1], [-0.4, 1.65, -0.1]]); crown(L, [[0, 2.05, 0, 0.92], [0.42, 1.75, 0.2, 0.6], [-0.44, 1.78, -0.1, 0.6]], rand, { n: phone ? 34 : 56, size: 0.78, tones: ['#5b9a4c', '#4a8b48', '#76ab54'] }); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.82 + (i % 3) * 0.08; G.ball(Math.cos(a) * r, 1.55 + (i % 5) * 0.2, Math.sin(a) * r * 0.95, 0.088, '#f2a93b', { seg: 8 }); } const mk = (m, mat, cast) => { const o = new THREE.InstancedMesh(m.geometry(), mat, NT); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; if (mat === paint.leaves) o.customDepthMaterial = paint.leafDepth; orch.add(o); return o; }; return [mk(M, paint.solid, true), mk(L, paint.leaves, true), mk(G, paint.solid, false)]; })();
  const spots = Array.from({ length: NT }, (_, i) => { const order = [10, 11, 6, 7, 14, 15, 2, 3, 9, 13, 5, 1, 12, 8, 4, 0, 18, 17, 19, 16][i], c = order % 4, r = Math.floor(order / 4); return { x: (c - 1.5) * 2.5 + (r % 2) * 0.7, z: (r - 2) * 2.35, u: rand(), v: rand(), ry: rand() * TAU }; });
  put(orch, [0, 0, 0], (s) => s.trees < 1, (M) => { M.box(0, 0, 0, 0.9, 0.12, 0.9, '#5d4131'); M.rod([0, 0.1, 0], [0.04, 0.5, 0], 0.02, K.leaf).ball(0.12, 0.5, 0, 0.1, K.leaf, { sy: 0.4, seg: 6 }).ball(-0.08, 0.42, 0, 0.09, K.leaf, { sy: 0.4, seg: 6 }); });

  // ---- the garage and what is in it; the vehicles back in off the lane
  const gar = at.garage, bay = 3.0, BX = [0, -bay, bay];
  put(gar, [0, 0, 0], (s) => s.cars <= 1, (M) => { M.box(0, 0, 0, 2.7, 0.08, 2.6, K.step); for (const [x, z, t] of [[-1.2, -1.1, 2.3], [1.2, -1.1, 2.3], [-1.2, 1.1, 2.0], [1.2, 1.1, 2.0]]) M.rod([x, 0, z], [x, t, z], 0.05, K.wood); for (let i = 0; i < 7; i++) M.box(-1.26 + i * 0.42, 2.16, 0, 0.42, 0.05, 2.9, i % 2 ? K.steel : K.metal, { rx: 0.13 }); });
  BX.forEach((x, i) => put(gar, [x, 0, 0], (s) => s.cars >= [2, 4, 5][i], (M) => { M.box(0, 0, 0, bay, 0.1, 5.8, '#9a9c9f').box(0, 0.1, -2.8, bay, 2.7, 0.16, '#6b7ea0').box(-bay / 2 + 0.08, 0.1, 0, 0.16, 2.7, 5.7, K.plaster).box(bay / 2 - 0.08, 0.1, 0, 0.16, 2.7, 5.7, K.plaster).box(0, 2.8, 0, bay + 0.1, 0.18, 6.0, K.trim).box(0, 2.42, 2.86, bay, 0.4, 0.14, K.metal).box(0, 2.66, 0.4, 0.14, 0.05, 3.4, '#fff0cf', { glow: 1.9 }); M.box(0, 1.2, -2.7, 2.2, 1.0, 0.04, '#b98a5a'); for (let k = 0; k < 8; k++) M.rod([-0.9 + k * 0.25, 1.35, -2.65], [-0.9 + k * 0.25, 1.75 + (k % 3) * 0.12, -2.65], 0.022, [K.steel, K.red, K.black][k % 3]); M.box(0, 0.1, -2.45, 2.2, 0.8, 0.5, i === 1 ? K.red : K.metal).box(-0.5, 0.3, -2.18, 0.9, 0.22, 0.03, K.steel).box(0.5, 0.3, -2.18, 0.9, 0.22, 0.03, K.steel); for (let k = 0; k < 3; k++) M.cyl(1.1, 0.1 + k * 0.2, -1.95, 0.3, 0.3, 0.18, K.black, { seg: 14 }); }, { d: i }));
  put(gar, [0, 2.98, 0], (s) => s.cars >= 5, (M, L) => { M.box(0, 0, 2.4, 8.6, 0.36, 0.6, K.trim); for (let i = 0; i < 8; i++) L.in(-3.9 + i * 1.1, 0.3, 2.4, 0, () => shrub(L, rand, 0.42)); }, { d: 5 });
  put(gar, [0, 0.11, 0.2], (s) => s.cars === 0, bicycle, { d: 2 });
  put(gar, [0, 0.09, 0.2], (s) => s.cars === 1, scooter, { drive: 1, d: 2 });
  put(gar, [0, 0.1, 0.4], (s) => s.cars === 2, (M) => car(M, 'hatch'), { drive: 1, d: 6 });
  put(gar, [0, 0.1, 0.3], (s) => s.cars >= 3, (M) => car(M, 'suv'), { drive: 1, d: 8 });
  put(gar, [-bay, 0.1, 0.4], (s) => s.cars === 4, (M) => car(M, 'hatch'), { drive: 1, d: 12 });
  put(gar, [-bay, 0.1, 0.3], (s) => s.cars >= 5, (M) => car(M, 'lux'), { drive: 1, d: 14 });
  put(gar, [bay, 0.1, 0.9, 0.2], (s) => s.cars >= 5, bicycle, { d: 9 });
  put(gar, [bay / 2 + 0.35, 0, 2.6, 0.2], both(X_(4), (s) => s.cars >= 2 && s.cars < 5), E.charger, { d: 8 });
  put(gar, [-2.9, 0, 5.2, 0.5], (s) => s.play >= 2, S.hoop, { d: 8, place: 'garden', aside: ['garage'] });

  // ---- the studio: music on the left, art on the right; under a sail first, then under a roof of its own
  const stu = at.studio, mu = (a, b = 9) => (s) => s.music >= a && s.music <= b, ar = (a, b = 9) => (s) => s.art >= a && s.art <= b, some = (s) => s.music + s.art > 0, roofed = (s) => Math.max(s.music, s.art) >= 2;
  put(stu, [], some, (M) => S.deck(M)); put(stu, [], (s) => some(s) && !roofed(s), (M) => S.sail(M), { d: 2 }); put(stu, [], roofed, (M) => S.shell(M), { d: 1 });
  const P = (x, z, ry, test, fn, y = 0.31) => put(stu, [x, y, z, ry], test, fn, { d: 3 + things.length % 5 });
  P(-2.9, 0.9, 0.35, mu(1), (M) => S.guitar(M)); P(-2.1, 1.2, 0, mu(1), (M) => S.stool(M)); P(-0.95, 1.25, 0, mu(2), S.tabla); P(-2.9, -0.7, 0.4, mu(2, 3), S.keys); P(-3.45, -1.6, 0.5, mu(2), S.amp);
  P(-1.35, -0.75, 0.15, mu(3), (M) => S.drums(M)); P(-3.5, 1.7, 0.5, mu(3), S.cello); P(-3.0, -0.35, 0.55, mu(4), S.piano, 0.31); P(-1.9, 1.55, -0.2, mu(4), (M) => S.guitar(M, K.red));
  P(-2.0, -2.1, 0, both(roofed, mu(2)), (M) => S.wall(M, 2), 0.9);
  P(1.2, 0.7, -0.15, ar(1), (M) => S.easel(M, 0)); P(2.3, 1.2, -0.3, ar(1), S.paints); P(3.1, -0.4, -0.5, ar(2), (M) => S.easel(M, 1, 1.1)); P(2.0, -2.02, 0, ar(2), (M) => S.wall(M, 3), 0.8);
  P(0.75, -1.0, 0.2, ar(3), S.potter); P(3.35, 1.5, -0.3, ar(3), S.bust); P(1.95, -0.9, 0.3, ar(4), S.camera);
  put(stu, [0, 2.4, 1.9], (s) => some(s) && !roofed(s), (M) => { M.tube([[-3.6, 0, 0], [-1.2, -0.45, 0], [1.2, -0.42, 0], [3.6, 0.5, 0]], 0.012, K.black, { n: 20 }); for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9; M.ball(-3.6 + u * 7.2, -0.06 - Math.sin(u * 3.1) * 0.48 + u * 0.45, 0, 0.055, lampC, { glow: 3, seg: 6 }); } }, { d: 4 });

  // ---- the garden, by the client's five steps; the table outside, by how they like to live
  const gd = at.garden, gn = (a, b = 9) => (s) => s.garden >= a && s.garden <= b, fam = at.family;
  put(house, [-4.4, 0, 2.6], gn(1), (M, L) => { shrub(L, rand, 0.6); }, { place: 'garden' }); put(house, [3.6, 0, 3.0], gn(1), (M, L) => shrub(L, rand, 0.5), { place: 'garden' });
  put(house, [-3.2, 0, 3.4], gn(2), (M) => { M.box(0, 0, 0, 3.0, 0.16, 0.9, '#5d4131'); M.in(0, 0.16, 0, 0, () => flowers(M, rand, 2.8, 0.7, 34)); }, { place: 'garden' });
  put(house, [6.8, 0, 3.6], gn(3), (M) => { M.box(0, 0, 0, 3.6, 0.16, 1.0, '#5d4131'); M.in(0, 0.16, 0, 0, () => flowers(M, rand, 3.4, 0.8, 44)); }, { place: 'garden' });
  // the old tree by the house (a sapling, then grown), a swing on it once there are children
  put(house, [-7.2, 0, 3.2], gn(1, 1), (M, L) => { trunk(M, 1.6, 0.08); crown(L, [[0, 2.2, 0, 0.8]], rand, { n: 40, size: 0.8 }); }, { place: 'garden' });
  const oldTree = (M, L) => { trunk(M, 3.1, 0.3, [[2.0, 3.9, 0.6], [-1.9, 4.1, -0.3], [0.5, 4.6, -1.2], [-0.6, 4.2, 1.5]]); crown(L, [[0, 5.5, 0, 1.75], [1.9, 4.6, 0.6, 1.3], [-1.9, 4.8, -0.2, 1.35], [0.2, 4.6, 1.5, 1.15], [0.6, 5.0, -1.4, 1.2]], rand, { n: phone ? 30 : 46, size: 1.05 }); };
  put(house, [-7.5, 0, 2.9, 0, 0.92], both(gn(2), (s) => s.home < 4), oldTree, { place: 'garden', aside: ['bank'] }); put(house, [-10.0, 0, 3.2, 0, 0.92], both(gn(2), h(4)), oldTree, { place: 'garden', aside: ['bank'] });
  const swing = (M) => { for (const x of [-0.24, 0.24]) M.rod([x, 0.5, 0], [x, 3.7, 0], 0.014, K.cloth); M.box(0, 0.46, 0, 0.6, 0.05, 0.24, K.wood); };
  put(house, [-5.8, 0, 3.5, 0.2], both(gn(2), kids, (s) => s.home < 4), swing, { place: 'garden', aside: ['bank'] }); put(house, [-8.2, 0, 3.8, 0.2], both(gn(2), kids, h(4)), swing, { place: 'garden', aside: ['bank'] });
  put(house, [8.4, 0, 5.2, 0, 0.8], gn(3), (M, L) => { trunk(M, 2.4, 0.2, [[1.2, 3.0, 0.2], [-1.2, 3.1, 0]]); crown(L, [[0, 3.8, 0, 1.4], [1.2, 3.2, 0.3, 0.9], [-1.2, 3.3, 0, 0.95]], rand, { n: 40, size: 0.95, tones: ['#c67a92', '#d795a4', '#b5647f'] }); }, { place: 'garden', aside: ['house', 'family'] });
    put(gd, [-0.4, 0, -0.6], gn(3, 3), (M, L, W) => { fountain(M); W.cyl(0, 0.3, 0, 1.4, 1.4, 0.04, '#5fa9cf', { seg: 24 }).cyl(0, 1.1, 0, 0.66, 0.66, 0.03, '#7fc0de').cyl(0, 1.5, 0, 0.05, 0.015, 0.6, '#cfeaf5'); }, { aside: ['family'] });
  put(gd, [-0.6, 0, -0.4], gn(4), (M, L, W) => { M.box(0, 0, 0, 8.6, 0.12, 4.4, K.step).box(0, 0.12, 0, 7.5, 0.05, 3.3, K.white); W.box(0, 0.1, 0, 7.1, 0.09, 2.9, '#2f8fc0', { glow: 0.3 }); for (let i = 0; i < 3; i++) M.in(-2.6 + i * 1.5, 0.12, -2.0, 0, () => B.lounger(M), 0.9); M.in(2.6, 0.12, -1.9, 0, () => B.umbrella(M)); M.rod([3.2, 0.1, 1.1], [3.2, 0.9, 1.35], 0.03, K.steel).rod([3.2, 0.1, 0.6], [3.2, 0.9, 0.85], 0.03, K.steel); });
  put(gd, [-4.6, 0, 3.2, 0.12, 0.9], gn(1), vegetables, { d: 3 });
  put(fam, [3.6, 0, 0.1, 0, 0.95], (s) => s.out === 0, (M) => F.charpai(M), { place: 'garden' });
  put(fam, [3.9, 0, -0.2], (s) => s.out === 1, B.patio, { place: 'garden' });
  put(fam, [5.0, 0, 0.6, -0.3], (s) => s.out >= 2, B.gazebo, { place: 'garden', aside: ['house', 'family'] });
  put(house, [0.5, 0, 5.0], (s) => s.out >= 1, (M) => { B.posts(M); M.tube([[-3.4, 2.85, 0], [-1.7, 2.35, 0], [0, 2.7, 0], [1.7, 2.35, 0], [3.4, 2.85, 0]], 0.012, K.black, { n: 30 }); for (let i = 0; i < 13; i++) { const u = i / 12, x = -3.3 + u * 6.6; M.ball(x, 2.42 + Math.abs(Math.cos(u * Math.PI * 2)) * 0.32 - 0.02, 0, 0.065, lampC, { glow: 3.2, seg: 7 }); } }, { place: 'garden', d: 5 });
  put(gd, [3.6, 0, 3.4, 0.3], (s) => s.play >= 1 && (s.ages.length > 0 || s.play > 1), S.cricket, { d: 5 });
  put(gd, [4.9, 0, -2.6, -0.3, 0.95], (s) => s.art >= 4, S.sculpture, { d: 6, place: 'studio', aside: ['house', 'family'] });
  // the animals
  put(house, [-3.15, 0.42, 2.0, 0.5], (s) => s.pets === 1 || s.pets === 3, cat, { d: 6, place: 'family' });
  put(fam, [0, 0, 0], (s) => s.pets >= 2, dog, { d: 6, place: 'family', live: (t, T, still) => { const a = still ? 2.2 : T * 0.34, r = 2.7 + Math.sin(T * 0.21) * 0.3; t.g.position.set(Math.cos(a) * r - 0.6, Math.abs(Math.sin(T * 7)) * 0.035, Math.sin(a) * r * 0.62 + 0.9); t.g.rotation.y = -a; } });
  [[-1.4, 1.9], [-0.7, 2.6], [-2.1, 2.7]].forEach(([x, z], i) => put(gd, [x - 0.4, 0, z + 0.6, i * 2], gn(1), (M) => hen(M, [K.rust, K.cloth, K.dark][i]), { d: 7, live: (t, T, still) => { if (still) return; const q = T * 0.5 + i * 2.1; t.g.position.x = x - 0.4 + Math.sin(q * 0.37) * 0.5; t.g.rotation.y = Math.sin(q * 0.6) * 1.6 + i * 2; t.g.rotation.x = Math.max(0, Math.sin(q * 3.1)) * 0.35; } }));
  put(gd, [-9.6, 0, 6.6, 0.9], gn(3), cow, { d: 7, aside: ['lab'], live: (t, T, still) => { if (!still) t.g.rotation.y = 0.9 + Math.sin(T * 0.13) * 0.12; } });
  put(gd, [3.4, 0, 5.6], (s) => s.cars >= 5, (M) => { M.in(-3.4, 0, 1.6, 0, () => B.fence(M, 4)).in(-3.4, 0, -1.8, 0, () => B.fence(M, 4)).in(-3.4, 0, 1.6, Math.PI / 2, () => B.fence(M, 2), [1.13, 1, 1]); }, { d: 7 });
  put(gd, [3.0, 0, 5.5, -0.9], (s) => s.cars >= 5, horse, { d: 9, live: (t, T, still) => { if (!still) t.g.rotation.y = -0.9 + Math.sin(T * 0.17) * 0.22; } });

  // ---- the family. Four adults at most; the children as old as they are that year
  const LOOK = [{ h: 1.74, top: K.indigo, low: K.cloth, wear: 'kurta' }, { h: 1.62, top: K.red, low: K.mustard, wear: 'sari', skin: K.skin2, long: true }, { h: 1.7, top: K.cloth, low: K.white, wear: 'kurta', hair: '#b9b9bd' }, { h: 1.58, top: K.teal, low: K.cloth, wear: 'sari', hair: '#b9b9bd', skin: K.skin2, long: true }];
  [[-0.35, 0, 0.12], [0.45, 0.1, -0.25], [-1.6, -0.5, 0.5], [-2.35, -0.25, 0.7]].forEach(([x, z, ry], i) => put(fam, [x, 0, z, ry], (s) => s.adults > i, (M) => person(M, LOOK[i]), { d: 3 + i, live: (t, T, still) => { if (still) return; t.g.rotation.y = ry + Math.sin(T * 0.31 + i * 1.7) * 0.16; t.g.rotation.z = Math.sin(T * 0.9 + i) * 0.008; } }));
  const band = (a) => (a < 1.2 ? 0 : a < 3 ? 1 : a < 5 ? 2 : a < 8 ? 3 : a < 11 ? 4 : a < 15 ? 5 : 6), HT = [0, 0.8, 1.0, 1.18, 1.34, 1.5, 1.68];
  for (let i = 0; i < 8; i++) for (let b = 0; b < 7; b++) {
    const test = (s) => i < s.ages.length && band(s.ages[i]) === b, sx = [1.5, -1.2, 2.3, -2.6, 0.6, 3.0, -0.3, -3.2][i], sz = [1.1, 1.5, 0.5, 1.0, 1.9, 1.6, 2.3, 2.0][i];
    if (b === 0) put(fam, [1.25 + i * 0.3, 0, 0.35 + i * 0.5, -0.5], test, pram, { d: 5 });
    else if (b === 6) put(fam, [sx, 0, sz * 0.7, -0.2], test, (M) => person(M, { h: 1.62 + (i % 3) * 0.06, top: [K.mustard, K.pink, K.leaf, K.teal][i % 4], low: [K.indigo, K.metal, K.dark][i % 3], skin: i % 2 ? K.skin2 : K.skin, long: i % 2 === 1 }), { d: 5, live: (t, T, still) => { if (!still) t.g.rotation.y = -0.2 + Math.sin(T * 0.4 + i) * 0.25; } });
    else {
      // (the younger ones run about: round the grown-ups, each at a pace of their own)
      const t = put(fam, [sx, 0, sz, 0], test, (M) => child(M, HT[b], i), { d: 5, live: (t, T, still) => {
        const run = b > 1, a = (still ? i * 1.3 + 0.4 : T * (0.42 + (i % 3) * 0.07) + i * 1.3), rr = 1.9 + (i % 4) * 0.42;
        if (run) { t.g.position.set(Math.cos(a) * rr + 0.1, still ? 0 : Math.abs(Math.sin(T * 5.2 + i)) * 0.05, Math.sin(a) * rr * 0.5 + 1.1); t.g.rotation.y = -a; } else t.g.rotation.y = Math.sin(T * 0.5 + i) * 0.5;
        if (t.legs) t.legs.forEach((l, k) => { l.rotation.x = run && !still ? Math.sin(T * 5.2 + i + k * Math.PI) * 0.6 : 0; });
      } });
      if (b > 1) { const s = HT[b] / 1.3; t.o.after = () => { t.legs = [-1, 1].map((q) => { const g = new THREE.Group(); g.position.set(q * 0.07 * s, 0.57 * s, 0); build((M) => childLeg(M, HT[b], i)).forEach((m) => { m.base = m.material; g.add(m); t.meshes.push(m); }); t.g.add(g); return g; }); }; }
    }
  }

  // ---- the children's own place, by the client's steps: a bench and a cardboard rocket; a shed and a robot; a drone
  const lab = at.lab, lb = (a, b = 9) => (s) => s.lab >= a && s.lab <= b;
  put(lab, [0, 0, 0], lb(2, 2), (M) => B.shed(M)); put(lab, [0, 0, 0], lb(3), (M) => B.shed(M, 1));
  put(lab, [-0.6, 0.12, -0.7], lb(1), B.bench, { d: 2 }); put(lab, [2.5, 0, 0.9, 0.2, 0.92], lb(1, 2), (M) => B.rocket(M), { d: 3 }); put(lab, [3.3, 0, 0.6, 0.2, 1.35], lb(3), (M) => B.rocket(M, 1), { d: 3 });
  put(lab, [0.95, 0.12, 0.3, -0.2], lb(2), B.robot, { d: 4, live: (t, T, still) => { if (!still) { t.g.position.x = 0.95 + Math.sin(T * 0.5) * 0.4; t.g.rotation.y = Math.cos(T * 0.5) * 0.7; } } });
  put(lab, [-1.4, 3.6, 1.6], lb(3), B.drone, { d: 6, drop: 1, live: (t, T, still) => { if (!still) t.g.position.set(-1.0 + Math.sin(T * 0.5) * 1.5, 3.5 + Math.sin(T * 1.3) * 0.16, 1.6 + Math.cos(T * 0.37) * 0.8); } });

  // (the way to the bank passes over it)
  for (const t of things) if (t.place === 'lab') t.o.aside = [...(t.o.aside || []), 'bank'];

  // ---- the lane: the gate and whose the house is; what the wealth makes possible; the way to school
  const gate = new THREE.Group(); gate.userData.k = 'lane'; scene.add(gate);
  put(gate, [], h(1), B.gate, { place: 'house' });
  for (const s of [-1, 1]) put(gate, [s * 3.6, 0, -0.9, s], gn(4), (M) => palm(M, 4.6), { place: 'garden', d: 4, aside: ['garden', 'lane'] });
  const signs = { own: 'Our own home', rent: 'On rent', loan: 'On a home loan' };
  for (const k in signs) { const tx = canvasTex(512, 160, (g, w, hh) => { g.fillStyle = k === 'own' ? '#33477f' : k === 'rent' ? '#7a5236' : '#6b1a29'; g.fillRect(0, 0, w, hh); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.strokeRect(12, 12, w - 24, hh - 24); g.fillStyle = '#f2f3f1'; g.font = '600 58px "Open Sauce One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(signs[k], w / 2, hh / 2 + 3); }, { srgb: true, repeat: false }); const t = put(gate, [-3.5, 0, 0.1, 0.12], (s) => s.tenure === k, (M) => M.rod([-0.7, 0, 0], [-0.7, 1.5, 0], 0.05, K.dark).rod([0.7, 0, 0], [0.7, 1.5, 0], 0.05, K.dark).box(0, 0.88, 0, 1.75, 0.62, 0.06, K.dark), { place: 'house' }); t.o.after = () => { const M = new Maker(++seed); M.uv = true; M.face(0, 1.19, 0.04, 1.68, 0.54, '#ffffff', { uv: 1, glow: 0.25 }); const m = new THREE.Mesh(M.geometry(), paint.page(tx)); t.g.add(m); }; }
  const ln = at.lane, op = (a, b = 9) => (s) => s.opp >= a && s.opp <= b;
  put(ln, [0.4, 0, 1.4], op(1, 1), B.stall, { aside: ['studio', 'garage'] }); put(ln, [0, 0, 0], (s) => s.opp >= 2 || s.business, B.shop, { d: 1, aside: ['studio', 'garage'] }); put(ln, [1.1, 0.16, 0, 0.15], (s) => s.opp >= 2 || s.business, (M) => person(M, { h: 1.66, top: K.cloth, low: K.metal, wear: 'shirt', skin: K.skin2 }), { d: 4, aside: ['studio', 'garage'] }); put(ln, [-0.9, 0, 2.5, 2.6], (s) => s.opp >= 2 || s.business, (M) => person(M, { h: 1.6, top: K.pink, low: K.indigo, wear: 'kurta', long: true }), { d: 5, aside: ['studio', 'garage'] }); put(ln, [0.5, 0, 0.55, 0.1], op(1, 1), (M) => person(M, { h: 1.66, top: K.cloth, low: K.metal, wear: 'shirt', skin: K.skin2 }), { d: 3, aside: ['studio', 'garage'] }); const other = new THREE.Group(); other.userData.k = 'lane'; scene.add(other); put(other, [0, 0, 0, -0.35, 1.05], (s) => s.opp >= 3 || s.rental, (M, L) => { B.cottage(M); crown(L, [[3.9, 1.7, -0.6, 1.5], [4.6, 1.3, 0.4, 1.0]], rand, { n: 26, size: 1.1 }); }, { d: 2 });
  const school = new THREE.Group(); school.userData.k = 'lane'; scene.add(school); const pupil = (s) => s.ages.some((a) => a >= 3 && a < 18);
  put(school, [-3, 0.06, -0.6, Math.PI / 2], (s) => pupil(s) && s.school === 'private', (M) => schoolVan(M), { place: 'family' });
  put(school, [-4, 0.06, -0.6, Math.PI / 2], (s) => pupil(s) && s.school === 'intl', (M) => schoolVan(M, 1), { place: 'family' });
  put(school, [0.6, 0.06, -1.9, Math.PI / 2 - 0.3, 0.86], (s) => pupil(s) && s.school === 'budget', bicycle, { place: 'family' });
  // a low wall each side of the gate, once the land is worth one
  const walls = [-1, 1].map((s) => { const g = new THREE.Group(); scene.add(g); const t = put(g, [], h(2), (M) => M.box(s * 0.5, 0, 0, 1, 0.72, 0.36, K.stone).box(s * 0.5, 0.72, 0, 1, 0.1, 0.48, K.trim), { place: 'house' }); return { g, s, t }; });

  // ---------------------------------------------------------------- the lamps: each lights what is near it
  const lamps = [
    { on: () => A.t.k, g: A.g, p: [0, 2.0, 0.5], r: 5.2, i: 1.25 }, { on: () => Bk.t.k, g: Bk.g, p: [0.1, 2.0, 0.6], r: 5.2, i: 1.2 }, { on: () => Cb.t.k, g: Cb.g, p: [0, 2.0, 0.5], r: 5, i: 1.05 }, { on: () => D.t.k, g: D.g, p: [0, 2.0, 0.5], r: 5, i: 1.05 }, { on: () => Ew.t.k, g: Ew.g, p: [0, 1.7, 0.2], r: 5.4, i: 1.25 },
    { on: () => Math.max(Fw.t.k, Gw.t.k) * 0.9, g: Gw.g, p: [0, 2.6, 0.6], r: 6.4, i: 1.1 }, { on: () => 1, g: bank, p: [0, 2.0, 1.2], r: 6.5, i: 1.0, bank: 1 }, { on: () => (ST && some(ST) ? 1 : 0), g: stu, p: [0, 2.4, 0.3], r: 7, i: 1.0 }, { on: () => (ST ? clamp(ST.cars / 2, 0.4, 1) : 0), g: gar, p: [0, 2.2, 1.0], r: 6.6, i: 0.95 }, { on: () => (ST ? 0.35 + ST.out * 0.35 : 0), g: at.family, p: [1.4, 2.2, 0.4], r: 7.4, i: 0.85, joy: 1 },
    { on: () => (ST?.lab ? 1 : 0), g: at.lab, p: [-0.2, 2.0, 0.4], r: 5, i: 1.1 }, { on: () => (ST && (ST.opp || ST.business) ? 1 : 0), g: at.lane, p: [0, 1.9, 0.5], r: 5, i: 1.0 },
  ].slice(0, LAMPS);
  const warm = C('#ffb566');

  // ---------------------------------------------------------------- the camera
  const cam = { place: 'all', az: 0, el: 0, from: null, t: 1, now: null, dx: 0, dy: 0, tx: 0, ty: 0, px: 0, py: 0 };
  let W = 1, H = 1, asp = 1.4;
  const wp = V();
  function view(k) {
    const vf = Math.tan((FOV * Math.PI) / 360), hf = vf * asp;
    if (k === 'all') { const hw = lerp(16.2, 28, plot) * (asp < 1.15 ? 0.86 : 1), hh = lerp(8.2, 12.5, plot); return { x: lerp(1.5, 1.0, plot), y: lerp(1.7, 2.6, plot), z: lerp(3.0, 3.4, plot), d: Math.max(hw / hf, hh / vf), az: 0.07, el: lerp(0.25, 0.29, plot) }; }
    const p = PLACES[k], g = at[k]; let [lx, ly, lz] = p.look, [fw, fh] = p.fit, el = p.el;
    if (k === 'house' && ST) { const n = ST.home; fw = [6.6, 11.2, 11.2, 15.6, 20.4][n]; fh = [6.2, 6.6, 9.8, 9.8, 9.8][n]; ly = [2.15, 2.35, 3.75, 3.75, 3.75][n]; lx = [0, 0, 0, RW / 2, 0][n]; el = 0.12; }
    if (k === 'bank' && ST) { const top = ST.pot >= 5 ? 1.7 : 0; fh = 5.4 + colH + top; ly = 0.9 + colH * 0.72 + top * 0.4; fw = ST.pot >= 3 ? 14 : 10; }
    if (k === 'garage' && ST) fw = [5.4, 5.4, 6.4, 6.4, 9, 11][ST.cars];
    if (k === 'garden' && ST) { fw = [11, 14, 15, 16.5, 17.5][ST.garden]; }
    wp.set(lx, ly, lz); g.localToWorld(wp);
    return { x: wp.x, y: wp.y, z: wp.z, d: Math.max(fw / 2 / hf, fh / 2 / vf), az: g.rotation.y + p.az, el };
  }
  const mix = (a, b, t) => { const o = {}; for (const k in b) o[k] = lerp(a[k], b[k], t); return o; };
  function aim(dt) {
    const goal = view(cam.place);
    if (cam.t < 1) { cam.t = Math.min(1, cam.t + dt / (reduced ? 0.01 : 1.5)); const e = cam.t < 0.5 ? 4 * cam.t ** 3 : 1 - Math.pow(-2 * cam.t + 2, 3) / 2; cam.now = mix(cam.from, goal, e); cam.now.d += Math.sin(cam.t * Math.PI) * (cam.place !== 'all' && cam.was !== 'all' ? 7 : 0); } else cam.now = cam.now ? mix(cam.now, goal, 1 - Math.exp(-dt * 2.4)) : goal;
    cam.dx += (cam.tx - cam.dx) * (1 - Math.exp(-dt * 7)); cam.dy += (cam.ty - cam.dy) * (1 - Math.exp(-dt * 7));
    const n = cam.now, idle = reduced || down ? 0 : Math.sin(U.uTime.value * 0.16) * 0.022, az = n.az + cam.dx + idle + cam.px * 0.02, el = clamp(n.el + cam.dy + cam.py * 0.012, 0.05, 1.1);
    camera.position.set(n.x + Math.sin(az) * Math.cos(el) * n.d, n.y + Math.sin(el) * n.d, n.z + Math.cos(az) * Math.cos(el) * n.d); camera.lookAt(n.x, n.y, n.z);
    const up = cam.place === 'all' ? 0.2 : 0.02; cam.up = cam.up === undefined ? up : lerp(cam.up, up, 1 - Math.exp(-dt * 2.6)); camera.setViewOffset(W, H, 0, -cam.up * H, W, H);
    U.uFog0.value = n.d + 30; U.uFog1.value = n.d + 330;
  }
  function go(k) { if (!PLACES[k] || k === cam.place) return; cam.was = cam.place; cam.from = { ...cam.now }; cam.place = k; cam.t = 0; cam.tx = cam.ty = 0; if (over) { over = null; api.onOver?.(null); } canvas.style.cursor = ""; onPlace?.(k); wake(); }

  // ---------------------------------------------------------------- answering the money
  let colH = 1.1, bal = 0, balTo = 0, boardSaid = '', treeN = 0, treeG = 0.7, dry = 0, lights = 1, hour = 0, hourRun = null, moving = 0, passing = false, pass = 0, passT = 0;
  const target = { colH: 1.1, share: 0.5, trees: 0, grow: 0.7, risk: 0.3, joy: 0.5 };
  let share = 0.5, risk = 0.3;
  function writeBoard() {
    const s = ST, v = Math.abs(bal) < 0.05 ? 0 : bal, txt = v < 0 ? `${rupees(-v)} owed` : v === 0 ? 'Nothing yet' : rupees(v < 10 ? Math.round(v * 10) / 10 : Math.round(v)), sub = s?.year ? `in ${s.year === 1 ? 'one year' : `${s.yearSay} years`}` : 'today', key = txt + sub; if (key === boardSaid) return; boardSaid = key;
    const g = board.getContext('2d'), w = board.width, hh = board.height; g.fillStyle = v < 0 ? '#5a1522' : '#16203f'; g.fillRect(0, 0, w, hh); g.strokeStyle = v < 0 ? '#d99' : '#d8a23a'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, hh - 20);
    g.fillStyle = '#fff6e2'; g.textBaseline = 'alphabetic'; g.textAlign = 'center'; const F_ = '"Open Sauce One", "Inter Tight", sans-serif'; let px = 150; do { g.font = `600 ${px}px ${F_}`; px -= 6; } while (g.measureText(txt).width > w * 0.7 && px > 60);
    const a = g.measureText(txt).width; g.font = `400 58px ${F_}`; const b = g.measureText(sub).width, x0 = (w - a - b - 34) / 2; g.textAlign = 'left'; g.font = `600 ${px + 6}px ${F_}`; g.fillText(txt, x0, hh * 0.5 + px * 0.38); g.fillStyle = '#c9cfe4'; g.font = `400 58px ${F_}`; g.fillText(sub, x0 + a + 34, hh * 0.5 + px * 0.38); bt.needsUpdate = true;
  }
  document.fonts?.ready?.then(() => { boardSaid = ''; writeBoard(); });
  const cS = C(K.silver), cG = C(K.gold), cD = C('#8a4a3a');
  function coinsNow() { bank.scale.setScalar(clamp(0.6 + colH * 0.12, 0.72, 1)); const n = clamp(Math.round(colH / CH), 1, NC), q = new THREE.Matrix4(); for (let c = 0; c < COL.length; c++) for (let j = 0; j < NC; j++) { const i = c * NC + j; coins.getMatrixAt(i, q); const e = j < n ? 1 : 0.0001; q.elements[0] = Math.cos(j * 1.3) * e; q.elements[2] = -Math.sin(j * 1.3) * e; q.elements[5] = e; q.elements[8] = Math.sin(j * 1.3) * e; q.elements[10] = Math.cos(j * 1.3) * e; coins.setMatrixAt(i, q); coins.setColorAt(i, ST?.debt ? cD : j < Math.round(n * share) ? cS : cG); } coins.instanceMatrix.needsUpdate = true; coins.instanceColor.needsUpdate = true; lift.position.y = 0.68 + n * CH; hall.g.scale.y = Math.max(0.02, ease(hall.k)) * n * CH; vault.g.position.y = 0.68 + Math.max(0, n * CH - 1.75) * 0.4; vault.g.scale.setScalar(clamp((n * CH) / 1.8, 0.5, 1.25) * Math.max(0.02, ease(vault.k))); }
  function treesNow() { const q = new THREE.Matrix4(), o = V(), s = V(), r = new THREE.Quaternion(); spots.forEach((p, i) => { const k = ease(clamp(treeN - i, 0, 1)), un = lerp(1, 0.55 + p.u * 1.05, risk), e = Math.max(0.0001, k * treeG * un * (0.95 + p.v * 0.1)); o.set(p.x, 0, p.z); r.setFromAxisAngle(V(0, 1, 0), p.ry); s.set(e * (0.9 + 0.1 * p.v), e, e); q.compose(o, r, s); treeSet.forEach((m) => m.setMatrixAt(i, q)); const f = k > 0.9 ? 1 : 0.0001; s.multiplyScalar(f); q.compose(o, r, s); treeSet[2].setMatrixAt(i, q); }); treeSet.forEach((m) => { m.instanceMatrix.needsUpdate = true; }); }
  function spread() {
    for (const k in at) { const p = PLACES[k], a = p.near, b = p.far; at[k].position.set(lerp(a[0], b[0], plot), 0, lerp(a[1], b[1], plot)); at[k].rotation.y = lerp(a[2], b[2], plot); at[k].updateMatrixWorld(true); }
    laneAt = lerp(LANE[0], LANE[1], plot); laneG.position.z = laneAt; gate.position.set(gateX(), 0, laneAt - 3.1); school.position.set(lerp(-1, -4, plot), 0, laneAt); other.position.set(lerp(16.5, 26, plot), 0, lerp(-6.5, -8.5, plot));
    walls.forEach((w) => { w.g.position.set(gateX() + w.s * 2.2, 0, laneAt - 3.1); w.g.scale.x = lerp(12, 24, plot) + (w.s < 0 ? gateX() : -gateX()) - 2.2; }); walls[0].g.position.x -= 3.0; walls[0].g.scale.x -= 3.0;
    U.uPlot.value.set(0, (laneAt - 13) / 2 - 1, lerp(15, 28, plot), (laneAt + 13) / 2);
    ways.forEach(lay);
    const s = lerp(17, 30, plot); Object.assign(sun.shadow.camera, { left: -s, right: s, top: s * 0.7, bottom: -s * 0.62, near: 1, far: 140 }); sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(0, 0, lerp(3, 4.5, plot)); sun.position.copy(sun.target.position).addScaledVector(U.uSunDir.value, 70);
  }

  const seen = {}; // (what each place was, to say what has changed there)
  function show(pv, m, earn, sc) {
    const e = sc.estate; if (!e) return;
    const was = ST; ST = e;
    if (was && e.year !== was.year && !reduced && !(Math.abs(e.year - was.year) === 1)) hourRun = 0; // (years pass: the light goes, and comes back)
    // debt puts the columns down; what is held raises them, a lakh counting for more when there is little
    target.colH = e.debt ? 0.9 : 1.15 + 1.3 * Math.log10(1 + Math.max(0, e.wealth)); target.share = e.safe + e.invested > 0 ? e.safe / (e.safe + e.invested) : 0.5;
    balTo = e.wealth; target.trees = e.trees; target.grow = 0.62 + 0.42 * smooth(0, 3, Math.log10(1 + e.invested)); target.risk = { low: 0.05, medium: 0.45, high: 1 }[e.risk] ?? 0.45; target.joy = e.lamps;
    let n = 0;
    for (const t of things) { const g = t.test(e) ? 1 : 0; if (g === t.goal) continue; t.goal = g; t.wait = reduced ? 0 : g ? (first ? 0.1 : 0.12) + (t.o.d || 0) * 0.075 + (first ? 0 : 0) : 0; n++; }
    for (const w of ways) w.goal = w.test(e) ? 1 : 0;
    // what to say of it: the places where something is now different
    // (only the part of it that is new)
    for (const k in e.say) { if (was && seen[k] !== undefined && seen[k] !== e.say[k] && k !== 'bank') { const old = seen[k].split(/\.\s*/), now = e.say[k].split(/\.\s*/).filter((s) => s && !old.includes(s)); if (now.length) onNote?.(k, k === 'orchard' ? now[0].split(',')[0] : `${now.join('. ')}`); } seen[k] = e.say[k]; }
    first = false; wake();
  }

  // ---------------------------------------------------------------- a moment of it
  const near = (a, b, dt, r) => (Math.abs(b - a) < 0.0008 ? b : a + (b - a) * (1 - Math.exp(-dt * r)));
  let T = 0, built = 0, frameN = 0;
  function step(dt) {
    T += dt; U.uTime.value = T; if (!ST) return;
    let busy = false, sh = false, made = 0;
    const pg = ST.home / 4; if (Math.abs(plot - pg) > 0.0005 || !built) { plot = built && !reduced ? near(plot, pg, dt, 2.2) : pg; if (Math.abs(plot - pg) < 0.002) plot = pg; spread(); busy = sh = true; }
    for (const w of ways) if (Math.abs((w.goal || 0) - w.k) > 0.001) { w.k = reduced ? w.goal : clamp(w.k + Math.sign(w.goal - w.k) * dt * 1.4, 0, 1); lay(w); busy = true; }
    for (const t of things) {
      // (looking into the house, what stands before it steps aside)
      if (t.o.aside) { const g = t.test(ST) && !t.o.aside.includes(cam.place) ? 1 : 0; if (g !== t.goal) { t.goal = g; t.wait = 0; } }
      if (t.k === t.goal) continue;
      busy = true; if ((t.wait -= dt) > 0) continue;
      // (built the first time it is wanted, a few in a moment, so nothing is ever held up)
      if (t.goal && !t.meshes) { if (made > 7) continue; raise(t); t.o.after?.(); made++; }
      t.k = reduced ? t.goal : clamp(t.k + (t.goal ? dt / (t.o.drive ? 2.4 : 1.0) : -dt / (t.o.drive ? 1.6 : 0.4)), 0, 1); pose(t); sh = true;
    }
    for (const c in roofs) { const r = roofs[c], y = RH + RH * ease(r.up.t.k); if (r.g.position.y !== y) { r.g.position.y = y; sh = true; } }
    const shift = (RW / 2) * (1 - ease(Bk.t.k)); if (body.position.x !== shift) { body.position.x = base.position.x = shift; sh = true; }
    // the bank, the orchard
    const a = colH, b = share; colH = reduced ? target.colH : near(colH, target.colH, dt, 2.6); share = reduced ? target.share : near(share, target.share, dt, 3); bal = Math.abs(balTo - bal) < 0.04 || reduced ? balTo : near(bal, balTo, dt, 4.5);
    if (Math.round(a / CH) !== Math.round(colH / CH) || Math.abs(b - share) > 0.0001 || hall.k < 1 || !built || ST.debt !== step.debt) { coinsNow(); sh = true; busy = true; } step.debt = ST.debt; writeBoard();
    const c0 = treeN, c1 = treeG, c2 = risk; treeN = reduced ? target.trees : near(treeN, target.trees, dt, 2.2); treeG = reduced ? target.grow : near(treeG, target.grow, dt, 2.2); risk = near(risk, target.risk, dt, 3); if (c0 !== treeN || c1 !== treeG || c2 !== risk || !built) { treesNow(); sh = true; busy = true; }
    // the light: debt puts it out and dries the land; years passing take it down and bring it back
    // (watching the years go by, the evenings go by with them: night and back, every third year)
    if (passing || pass > 0.002) { passT += dt; pass = near(pass, passing ? 1 : 0, dt, 2.2); hour = (0.5 - 0.5 * Math.cos((passT / 4.5) * TAU)) * 0.72 * pass; hourRun = null; setHour(hour + (ST.debt ? 0.3 : 0) * (1 - hour)); }
    else if (hourRun !== null) { hourRun += dt / 2.6; hour = Math.sin(Math.min(1, hourRun) * Math.PI); if (hourRun >= 1) { hourRun = null; hour = 0; } setHour(hour * 0.94 + (ST.debt ? 0.3 : 0) * (1 - hour)); }
    else { const d = ST.debt ? 0.34 : 0; if (Math.abs((step.d0 ?? 0) - d) > 0.001) { step.d0 = near(step.d0 ?? 0, d, dt, 2); setHour(step.d0); } }
    dry = near(dry, ST.debt ? 1 : 0, dt, 1.6); U.uDry.value = dry; U.uGreen.value = near(U.uGreen.value, [0.25, 0.5, 0.75, 0.95, 1][ST.garden], dt, 2); lights = near(lights, ST.debt ? 0.18 : lerp(0.72, 1, ST.lights), dt, 3); U.uGlow.value = lights * (1 + hour * 0.25);
    lamps.forEach((l, i) => { l.g.updateWorldMatrix(true, false); wp.set(...l.p); l.g.localToWorld(wp); U.uLamp.value[i].set(wp.x, wp.y, wp.z, l.r); U.uLampC.value[i].set(warm.r, warm.g, warm.b).multiplyScalar(l.i * l.on() * (l.bank ? lerp(lights, 1, 0.4) : lights) * (l.joy ? 0.4 + target.joy * 0.8 : 1) * 1.85 * (1 + hour * 0.3)); });
    let walk = false; for (const t of live) if (t.k > 0 && t.k + t.goal > 0.01) { t.o.live(t, T, reduced); if (t.place === 'family' || t.place === 'lab') walk = true; }
    aim(dt);
    if (sh || !built || (walk && !reduced && frameN % level.sh === 0)) renderer.shadowMap.needsUpdate = true;
    built++; frameN++; moving = busy ? 1 : 0;
  }
  function render() { renderer.info.autoReset = false; renderer.info.reset(); fin.draw(scene, camera); }

  // ---- its size; and less work, a step at a time, where a frame takes too long
  const LEVELS = [{ dpr: phone ? 2 : 1.75, sh: 2, aa: phone ? 2 : 4 }, { dpr: 1.5, sh: 3, aa: 2 }, { dpr: 1.25, sh: 4, aa: 0 }, { dpr: 1, sh: 6, aa: 0 }];
  let li = 0, level = LEVELS[0];
  const size = () => { const r = canvas.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return; W = r.width; H = r.height; const dpr = Math.min(level.dpr, devicePixelRatio || 1), pw = Math.round(W * dpr), ph = Math.round(H * dpr); renderer.setPixelRatio(1); renderer.setSize(pw, ph, false); fin.size(pw, ph, dpr, level.aa); asp = W / H; camera.aspect = asp; camera.updateProjectionMatrix(); if (cam.now && cam.t >= 1) cam.now = null; wake(); };
  let raf = 0, last = 0, acc = 0, odd = false, on = false, slow = 0, count = 0;
  function frame(now) {
    raf = 0; const ms = last ? now - last : 16; last = now; const dt = Math.min(0.05, ms / 1000);
    if (built > 40 && !moving && ms < 200) { count++; if (ms > 27) slow++; if (count >= 70) { if (slow > 42 && li < LEVELS.length - 1) { level = LEVELS[++li]; size(); } count = slow = 0; } }
    // (nothing under way but the wind: every other frame is enough)
    acc += dt; if (built > 4 && !moving && !down && cam.t >= 1 && hourRun === null && (odd = !odd)) { raf = on && !reduced ? requestAnimationFrame(frame) : 0; return; }
    step(Math.min(0.05, acc)); acc = 0; render(); api.onFrame?.();
    if (on && !(reduced && !moving && cam.t >= 1 && built > 3)) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); } };
  const io = new IntersectionObserver((es) => { on = es[es.length - 1].isIntersecting && !document.hidden; if (on) wake(); }, { rootMargin: '120px' }); io.observe(canvas);
  document.addEventListener('visibilitychange', () => { const r = canvas.getBoundingClientRect(); on = !document.hidden && r.bottom > -120 && r.top < innerHeight + 120; if (on) wake(); });
  const ro = new ResizeObserver(size); ro.observe(canvas); size();

  // ---- hands: drag to walk round it, a click goes to a place
  let down = null, over = null;
  const box = new THREE.Box3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), boxes = {};
  const measure = () => { for (const k in at) { box.makeEmpty(); at[k].children.forEach((c) => { if (c.visible !== false) box.expandByObject(c); }); boxes[k] = box.clone(); } };
  function pick(x, y) {
    ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2); ray.setFromCamera(ndc, camera);
    if (!boxes.t || T - boxes.t > 1.2 || moving) { measure(); boxes.t = T; }
    let best = null, bd = 1e9; const hit = V();
    for (const k in at) { const b = boxes[k]; if (!b || b.isEmpty() || (k === 'lab' && !ST?.lab) || (k === 'studio' && ST && !some(ST)) || (k === 'lane' && ST && !ST.opp && !ST.business && !ST.rental)) continue; if (ray.ray.intersectBox(b, hit)) { const c = b.getCenter(V()), d = ray.ray.distanceToPoint(c) / Math.max(1, b.getSize(V()).length() * 0.5) + hit.distanceTo(camera.position) * 0.006; if (d < bd) { bd = d; best = k; } } }
    return best;
  }
  const pt = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; const [x, y] = pt(e); down = { x, y, ax: cam.tx, ay: cam.ty, far: 0, id: e.pointerId }; });
  addEventListener('pointermove', (e) => {
    if (down && e.pointerId === down.id) { const [x, y] = pt(e), dx = x - down.x, dy = y - down.y; down.far = Math.max(down.far, Math.hypot(dx, dy)); if (down.far > 5) { canvas.classList.add('is-drag'); cam.tx = clamp(down.ax - dx * 0.0042, -0.95, 0.95); if (e.pointerType !== 'touch') cam.ty = clamp(down.ay + dy * 0.0026, -0.2, 0.55); if (over) { over = null; api.onOver?.(null); } wake(); } return; }
    if (e.target !== canvas || e.pointerType === 'touch') return;
    const [x, y] = pt(e); cam.px = (x / W) * 2 - 1; cam.py = (y / H) * 2 - 1; const k = cam.place === 'all' ? pick(x, y) : null; if (k !== over) { over = k; canvas.style.cursor = k ? 'pointer' : ''; api.onOver?.(k); }
  }, { passive: true });
  const up = (e) => { if (!down || e.pointerId !== down.id) return; const tap = down.far < 6 && e.type === 'pointerup'; canvas.classList.remove('is-drag'); down = null; if (tap && cam.place === 'all') { const [x, y] = pt(e), k = pick(x, y); if (k) go(k); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { cam.px = cam.py = 0; if (over) { over = null; canvas.style.cursor = ''; api.onOver?.(null); } });
  // where on the canvas a place stands (for the words beside it)
  const where = (k) => { const p = PLACES[k]; if (!at[k]) return null; const tall = { house: 3 + (ST?.home >= 2 ? 6.6 : 3.4) - 1, bank: colH + 4.2, garage: 3.4, studio: 3.6, orchard: 3, lab: 2.8, lane: 3.4, family: 2, garden: 1.4 }[k] || 2; wp.set(p.look[0] * (k === 'house' ? 0 : 1), tall, 0); at[k].localToWorld(wp); wp.project(camera); return [(wp.x * 0.5 + 0.5) * W, (0.5 - wp.y * 0.5) * H, wp.z < 1]; };
  const api = {
    years(on) { passing = on && !reduced; if (on) passT = 0; wake(); }, show, go, where, onOver: null, onFrame: null, places: PLACES, get place() { return cam.place; }, get state() { return ST; }, get busy() { return !!moving; }, turn(x, y) { cam.tx = clamp(cam.tx + x, -0.95, 0.95); cam.ty = clamp(cam.ty + y, -0.2, 0.55); wake(); },
    tick(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); render(); }, cost(n = 30) { const g = renderer.getContext(), px = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < n; i++) { renderer.shadowMap.needsUpdate = true; render(); } g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return { ms: +((performance.now() - t0) / n).toFixed(2), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, level: li }; },
    dispose() { on = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); renderer.dispose(); fin.dispose(); }, THREE, renderer, scene, camera, U, EVE, setHour, cam, fin, things,
  };
  return api;
}
