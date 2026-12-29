// The Family Wealth Picture, put together (17 Nov; the Investor Corner, both sites): the controls on the
// left, the home on the right, the answer under it; the four rings at the top of the page (js/wealth-rings.js)
// take the household's shares. The arithmetic is js/wealth-model.js.
// Since 19 Nov (the user's brief): no rupee figures in the answer, only the picture and words; the picture is the
// painted home (js/wealth-painted.js) once its paintings are in assets/investors/home/, the 3D home until then
// (?home=3d keeps it, ?home=painted shows the painted one with stand-ins, ?house=line the line drawing).
// Since 29 Dec the picture is the estate (js/estate.js): a farmhouse and its land in which everything the money touches
// changes as the controls move; its places can be gone to, and ten years watched going by. The older pictures stay behind
// ?home=3d, ?home=painted and ?house=line.
// Since 19 Nov (later, the audit against the Notion): the client's newer calculator's levers, whole. Every earner
// and where their money comes from; the family, with children today and those likely in the next five years;
// spending as the client's three, each estimated from its choices (home, city and schooling; lifestyle; vehicle
// and big buys) and each settable by hand; saving and investing a year; the risk; what is already held. Under
// the picture, the client's eight things it shows, in words.

import { FAMILY, RISK_SAY, MOVED_BY, YEAR_SAY, income, spends, familyAt, familyScene, rupees } from './wealth-model.js';
import { createHouse } from './wealth-house.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clone = (o) => JSON.parse(JSON.stringify(o));
// (the amounts' sliders run on a curve, so a few lakh and a few crore both fit)
const AMT = { to: (v) => 300 * Math.pow(v / 1000, 2), from: (l) => Math.sqrt(Math.max(0, l) / 300) * 1000 };
const HELD = { to: (v) => 1000 * Math.pow(v / 1000, 2), from: (l) => Math.sqrt(Math.max(0, l) / 1000) * 1000 };
const tidy = (l) => (l < 10 ? Math.round(l * 10) / 10 : l < 100 ? Math.round(l * 2) / 2 : Math.round(l));
const FROM = [['salary', 'Salary'], ['business', 'Business'], ['rent', 'Rental']];
// (which spend each choice estimates)
const GROUP = { home: 'utility', city: 'utility', school: 'utility', life: 'experience', vehicle: 'royal', big: 'royal' };

// a few households to start from (examples made up for trying it: for the client to confirm)
const TRY = {
  first: { earners: [{ from: 'salary', amt: 6 }], adults: 1, kidsNow: 0, kidsNext: 0, home: 'rent', city: 'metro', school: 'private', life: 'simple', vehicle: 'none', big: 'rare', save: 0.8, invest: 0.8, risk: 'high', held: 0.5 },
  growing: { earners: [{ from: 'salary', amt: 24 }, { from: 'salary', amt: 14 }], adults: 2, kidsNow: 1, kidsNext: 1, home: 'loan', city: 'tier2', school: 'private', life: 'balanced', vehicle: 'suv', big: 'some', save: 4, invest: 7, risk: 'medium', held: 28 },
  business: { earners: [{ from: 'business', amt: 180 }, { from: 'rent', amt: 24 }], adults: 4, kidsNow: 2, kidsNext: 1, home: 'own', city: 'metro', school: 'intl', life: 'lavish', vehicle: 'lux', big: 'grand', save: 16, invest: 52, risk: 'medium', held: 620 },
};

export function wealthTool(root, { skin, reduced, rings, lenis } = {}) {
  if (!root) return null;
  const st = clone(FAMILY);
  const canvas = $('.iv-house', root), stage = $('.iv-stage', root) || canvas.parentElement;
  let house = null, lastShow = null;
  const line = () => { house = createHouse(canvas, { skin, reduced }); canvas.classList.add('is-line'); if (lastShow) house.show(...lastShow); };
  const q = new URLSearchParams(location.search), want = q.get('home');
  const home3d = () => import('./wealth-home.js').then((m) => { house = m.createHome(canvas, { skin, reduced }); if (!house) line(); else if (lastShow) house.show(...lastShow); }).catch(() => line());
  // the estate (29 Dec; js/estate.js), fetched and built when the reader is a screen or so away from it
  const estate = () => import('./estate.js').then((m) => {
    house = m.createEstate(canvas, { skin, reduced, onNote: tell, onPlace: placed });
    if (!house) return line();
    root.classList.add('has-estate');
    house.onFrame = follow; house.onOver = over; setPlaces(house.places);
    if (lastShow) house.show(...lastShow);
  }).catch((e) => { console.warn(e); line(); });
  if (q.get('house') === 'line') line();
  else if (want === '3d') home3d();
  else if (want === 'painted') import('./wealth-painted.js').then((m) => { house = m.createPainted(canvas, { skin, reduced }); if (!house) return home3d(); canvas.classList.add('is-painted'); if (lastShow) house.show(...lastShow); }).catch(() => home3d());
  else { const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near.disconnect(); estate(); } }, { rootMargin: '110% 0px' }); near.observe(stage); }

  // ---- the places: a row of names under the picture; one chosen, the picture goes there, and the words say what it is
  // now and what moves it. Escape, or The estate, draws back
  const places = $('[data-places]', root), LEVER = { house: '[name="utility"]', bank: '[name="save"]', garage: '[name="royal"]', family: '[data-step="adults"]', studio: '[name="experience"]', garden: '[name="experience"]', orchard: '[name="invest"]', lab: '[data-step="kidsNow"]', lane: '[name="held"]' };
  let at = 'all', said = null, hush = 0;
  function setPlaces(P) {
    if (!places) return;
    places.innerHTML = Object.entries(P).map(([k, p]) => `<button type="button" data-place="${k}" aria-pressed="${k === at}">${p.name}</button>`).join('');
    $$('[data-place]', places).forEach((b) => b.addEventListener('click', () => house.go(b.dataset.place)));
  }
  function placed(k) {
    at = k; tells.forEach((t) => { clearTimeout(t.timer); t.el.remove(); }); tells.clear();
    $$('[data-place]', places).forEach((b) => { const on = b.dataset.place === k; b.setAttribute('aria-pressed', String(on)); if (on && places.scrollWidth > places.clientWidth) places.scrollTo({ left: b.offsetLeft - places.clientWidth / 2 + b.offsetWidth / 2, behavior: reduced ? 'auto' : 'smooth' }); });
    words();
  }
  function words() {
    if (!said) return;
    const e = said.estate, k = house?.places && at !== 'all' && e ? at : null;
    out('say', k ? e.say[k] : said.say);
    const why = $('[data-out="why"]', root); if (!why) return;
    why.innerHTML = k ? `${MOVED_BY[k]} <button type="button" data-change>Change it</button>` : '';
  }
  root.addEventListener('click', (e) => {
    if (!e.target.closest('[data-change]')) return;
    const el = $(LEVER[at], root), f = el?.closest('.iv-kind, .iv-f'); if (!f) return;
    // (on a phone the picture is held over the top of the screen: the lever comes to just under it)
    const o = $('.iv-out', root).getBoundingClientRect(), r = f.getBoundingClientRect(), over = o.left <= 1 && o.width >= innerWidth - 2, y = over ? scrollY + r.top - o.height - 14 : scrollY + r.top - Math.max(90, (innerHeight - r.height) / 2);
    if (lenis?.scrollTo && !reduced) lenis.scrollTo(y, { duration: 0.9 }); else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' }); f.classList.remove('is-lever'); void f.offsetWidth; f.classList.add('is-lever'); el.focus({ preventScroll: true });
  });
  stage.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.06], ArrowDown: [0, -0.06] }[e.key]; if (d && house?.turn) { e.preventDefault(); house.turn(...d); } });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && at !== 'all' && house?.go) house.go('all'); });

  // ---- what has just changed, said beside the thing itself for a moment; and a place's name under the pointer
  const layer = $('[data-tells]', root), tells = new Map();
  let named = null;
  function tell(k, text) {
    if (!layer || performance.now() < hush || (at !== 'all' && at !== k)) return;
    let t = tells.get(k);
    if (!t) { const el = document.createElement('p'); el.className = 'iv-tell'; layer.append(el); t = { el }; tells.set(k, t); requestAnimationFrame(() => el.classList.add('is-on')); }
    t.el.innerHTML = `<b>${house.places[k].name}</b> ${text}`; clearTimeout(t.timer);
    t.timer = setTimeout(() => { t.el.classList.remove('is-on'); tells.delete(k); setTimeout(() => t.el.remove(), 420); }, 3400);
    if (tells.size > 3) { const [k0, t0] = tells.entries().next().value; clearTimeout(t0.timer); t0.el.remove(); tells.delete(k0); }
    follow();
  }
  function over(k) {
    if (named) { named.el.remove(); named = null; }
    if (!k || !layer || tells.has(k)) return;
    const el = document.createElement('p'); el.className = 'iv-tell is-name is-on'; el.innerHTML = `<b>${house.places[k].name}</b>`; layer.append(el); named = { el, k }; follow();
  }
  function follow() {
    const w = stage.clientWidth, put = [];
    const lay = (k, t) => { const p = house.where(k); if (!p) return; const ew = t.el.offsetWidth, eh = t.el.offsetHeight; const x = Math.min(w - ew - 10, Math.max(10, p[0] - ew / 2)); let y = Math.max(10, p[1] - eh - 8); for (const b of put) if (x < b.x + b.w + 6 && x + ew + 6 > b.x && y < b.y + b.h + 6 && y + eh + 6 > b.y) y = b.y + b.h + 6; put.push({ x, y, w: ew, h: eh }); t.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
    for (const [k, t] of tells) lay(k, t);
    if (named) lay(named.k, named);
  }

  // ---- the years: drag along them, or watch the ten go by
  const yearIn = $('input[name="year"]', root), run = $('[data-run]', root);
  let going = 0;
  const stop = () => { clearTimeout(going); if (going) house?.years?.(false); going = 0; if (run) { run.classList.remove('is-going'); $('span', run).textContent = 'Watch ten years go by'; } };
  const setYear = (n) => { st.year = n; if (yearIn) yearIn.value = n; update(); };
  yearIn?.addEventListener('input', () => { stop(); setYear(+yearIn.value); });
  run?.addEventListener('click', () => {
    if (going) return stop();
    run.classList.add('is-going'); $('span', run).textContent = 'Stop'; let n = st.year >= 10 ? 0 : st.year; setYear(n); house?.years?.(true);
    const next = () => { if (n >= 10) return stop(); setYear(++n); going = setTimeout(next, n >= 10 ? 600 : 1500); }; going = setTimeout(next, st.year ? 500 : 1300);
  });

  // ---- the earners: each with where their money comes from and how much; up to four
  const box = $('[data-earners]', root), add = $('[data-add]', root);
  function earners() {
    box.innerHTML = st.earners.map((m, i) => `
      <div class="iv-earner">
        <p class="iv-earner-h"><b>Earner ${i + 1}</b>${st.earners.length > 1 ? `<button type="button" class="iv-rm" data-rm="${i}">Remove</button>` : ''}</p>
        <div class="iv-seg" role="group" aria-label="Earner ${i + 1}: where it comes from">${FROM.map(([v, t]) => `<button type="button" data-from="${i}" data-v="${v}" aria-pressed="${m.from === v}">${t}</button>`).join('')}</div>
        <label class="iv-row is-wide"><input type="range" data-amt="${i}" min="0" max="1000" step="1" aria-label="Earner ${i + 1}, a year"><output data-earner="${i}"></output></label>
      </div>`).join('');
    $$('[data-amt]', box).forEach((inp) => {
      const i = +inp.dataset.amt;
      inp.value = AMT.from(st.earners[i].amt);
      inp.addEventListener('input', () => { st.earners[i].amt = Math.max(0.5, tidy(AMT.to(+inp.value))); update(); });
    });
    $$('[data-from]', box).forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.from;
      st.earners[i].from = b.dataset.v;
      $$(`[data-from="${i}"]`, box).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      update();
    }));
    $$('[data-rm]', box).forEach((b) => b.addEventListener('click', () => { st.earners.splice(+b.dataset.rm, 1); earners(); update(); }));
    add.hidden = st.earners.length >= 4;
  }
  add.addEventListener('click', () => { if (st.earners.length < 4) { st.earners.push({ from: 'salary', amt: 6 }); earners(); update(); } });
  earners();

  // ---- the three spends: estimated from their choices, or set by hand (then "Use the estimate" brings it back)
  const spendIn = {};
  ['utility', 'experience', 'royal'].forEach((k) => {
    const inp = $(`input[name="${k}"]`, root);
    spendIn[k] = inp;
    inp.addEventListener('input', () => { st.own[k] = tidy(AMT.to(+inp.value)); update(); });
  });
  $$('[data-est]', root).forEach((e) => e.addEventListener('click', (ev) => {
    if (!ev.target.closest('button')) return;
    st.own[e.dataset.est] = null;
    update();
  }));
  // ---- saving, investing, what is held
  const saveIn = $('input[name="save"]', root), investIn = $('input[name="invest"]', root), heldIn = $('input[name="held"]', root);
  saveIn.value = AMT.from(st.save); investIn.value = AMT.from(st.invest); heldIn.value = HELD.from(st.held);
  saveIn.addEventListener('input', () => { st.save = tidy(AMT.to(+saveIn.value)); update(); });
  investIn.addEventListener('input', () => { st.invest = tidy(AMT.to(+investIn.value)); update(); });
  heldIn.addEventListener('input', () => { st.held = tidy(HELD.to(+heldIn.value)); update(); });

  // ---- the family: adults, children today, children likely in the next five years
  const LIM = { adults: [1, 4], kidsNow: [0, 4], kidsNext: [0, 4] };
  const steps = $$('[data-step]', root);
  const stepState = () => steps.forEach((b) => { const k = b.dataset.step, d = Number(b.dataset.d); b.disabled = d < 0 ? st[k] <= LIM[k][0] : st[k] >= LIM[k][1]; });
  steps.forEach((b) => b.addEventListener('click', () => { const k = b.dataset.step; st[k] = Math.min(LIM[k][1], Math.max(LIM[k][0], st[k] + Number(b.dataset.d))); stepState(); update(); }));
  stepState();

  // ---- start from an example: every control takes its place
  function sync() {
    earners(); saveIn.value = AMT.from(st.save); investIn.value = AMT.from(st.invest); heldIn.value = HELD.from(st.held); stepState();
    $$('[data-k]', root).forEach((b) => b.setAttribute('aria-pressed', String(String(st[b.dataset.k]) === b.dataset.v)));
  }
  const tries = $$('[data-try]', root);
  tries.forEach((b) => b.addEventListener('click', () => { stop(); Object.assign(st, clone(TRY[b.dataset.try]), { own: { utility: null, experience: null, royal: null } }); sync(); tries.forEach((o) => o.setAttribute('aria-pressed', String(o === b))); hush = performance.now() + 300; setYear(0); }));
  // (any change by hand and it is their own household again)
  $('.iv-form', root)?.addEventListener('input', () => tries.forEach((o) => o.removeAttribute('aria-pressed')));

  // ---- choices of one among a few (a choice that estimates a spend hands it back to the estimate)
  $$('[data-k]', root).forEach((b) => {
    b.setAttribute('aria-pressed', String(String(st[b.dataset.k]) === b.dataset.v));
    b.addEventListener('click', () => {
      const k = b.dataset.k;
      st[k] = b.dataset.v;
      if (GROUP[k]) st.own[GROUP[k]] = null;
      $$(`[data-k="${k}"]`, root).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      update();
    });
  });

  const out = (k, v) => $$(`[data-out="${k}"]`, root).forEach((e) => { e.textContent = v; });
  const tags = $('[data-tags]', root);
  let queued = false;
  function update() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const E = income(st), sp = spends(st);
      // the controls say their amounts
      out('earn', rupees(E));
      st.earners.forEach((m, i) => { const o = $(`[data-earner="${i}"]`, root); if (o) o.textContent = rupees(m.amt); });
      ['utility', 'experience', 'royal'].forEach((k) => {
        out(k, rupees(sp[k]));
        if (document.activeElement !== spendIn[k]) spendIn[k].value = AMT.from(sp[k]);
        const est = $(`[data-est="${k}"]`, root);
        est.innerHTML = st.own[k] != null ? 'your figure <button type="button">Use the estimate</button>' : `estimated ${rupees(sp.est[k])}`;
      });
      out('essential', `Essential ${rupees(sp.utility)} · non-essential ${rupees(sp.experience + sp.royal)}`);
      out('save', rupees(st.save)); out('invest', rupees(st.invest)); out('held', rupees(st.held));
      out('riskSay', RISK_SAY[st.risk]);
      out('adults', String(st.adults)); out('kidsNow', String(st.kidsNow)); out('kidsNext', String(st.kidsNext));
      // where each rupee goes this year: the parts as wide as their amounts, against what is earned
      const planned = sp.total + st.save + st.invest, gap = E - planned, den = Math.max(E, planned, 0.01);
      const part = { utility: sp.utility, experience: sp.experience, royal: sp.royal, save: st.save, invest: st.invest, idle: Math.max(0, gap) };
      $$('[data-part]', root).forEach((e) => { e.style.flexGrow = String(Math.max(0.0001, part[e.dataset.part] / den)); });
      root.classList.toggle('has-over', gap < -0.05);
      out('balance', gap < -0.05
        ? `You plan to use ${rupees(-gap)} more than you earn. Saving and investing are trimmed first, then it comes out of what is held.`
        : gap > 0.05 ? `${rupees(gap)} of what you earn has no plan yet. It sits idle.` : 'Every rupee has a job.');
      // the picture at the chosen year, and its words
      const N = st.year, p = familyAt(st, N), sc = familyScene(st, p, N);
      said = sc; words();
      out('year', N ? `In ${YEAR_SAY[N]} year${N > 1 ? 's' : ''}` : 'Today'); yearIn?.setAttribute('aria-valuetext', N ? `In ${YEAR_SAY[N]} years` : 'Today'); yearIn?.style.setProperty('--at', N / 10);
      tags.innerHTML = [...sc.tags, ...(root.classList.contains('has-estate') || !want ? sc.estate.more : [])].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
      root.classList.toggle('has-debt', sc.debt);
      // (what the pictures read: the year in today's rupees, and how the spending divides)
      const pv = { earn: p.rE, spend: p.Sp / p.d, safe: Math.max(0, p.rSafe), invested: Math.max(0, p.rInv), idle: Math.max(0, p.rIdle), debt: Math.max(0, -p.rIdle), wealth: p.rW };
      const sum = Math.max(0.01, p.rUtil + p.rEnt + p.rRoyal);
      const mix = { utility: p.rUtil / sum, experience: p.rEnt / sum, royal: p.rRoyal / sum };
      lastShow = [pv, mix, p.rE, sc];
      house?.show(pv, mix, p.rE, sc);
      const e = Math.max(0.01, E);
      rings?.set({ spend: Math.min(1, sp.total / e), invest: Math.min(1, st.invest / e), save: Math.min(1, (st.save + Math.max(0, gap) * 0.5) / e) });
    });
  }
  update();
  return { st, update, setYear, get house() { return house; }, get place() { return at; } };
}
