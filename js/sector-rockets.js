// Rocket and propulsion, under Space tech (sector-rockets.html, 26 Dec 2026): the first sector to have its full page. The
// information and its order are the client's (their Rocket.html: nine sections, kept word for word in
// js/sector-rockets-data.js); the design is ours. The page is the way back. The client's one finding is that reuse changed
// everything: the part of a rocket everyone threw away now comes home. So the page starts at the top of the night with the
// whole rocket climbing, and reading down it is the first stage's fall: it parts from the rest, turns over, comes down through
// the blue darkened by its own fire, puts out its fins and then its legs, and stands on its pad in the mist at the end. Scroll
// back up and it flies again.
//
// One mark is used all through: a stroke, cut like a tally. One stroke is one launch, one flight, one person in a hundred.
// The frame (chapters, papers, the ground, the object's path) is js/sector-atlas.js; the rocket is js/sector-rockets-gl.js.

import { boot } from './site.js';
import { sectorPage, board, tile, win, el, esc, clamp, link } from './sector-atlas.js';
import { createRocket, Y } from './sector-rockets-gl.js';
import { LAND } from './globe-land.js';
import * as D from './sector-rockets-data.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const usd = (v) => `$${Math.round(v).toLocaleString('en-US')}`;
const note = (starts) => D.NOTES.find((n) => n.startsWith(starts)) || '';
const NS = 'http://www.w3.org/2000/svg';
const svg = (w, h, inner, cls = '') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${inner}</svg>`;

// what the reader does to the rocket: the way it is shown in the physics chapter, the tank's level, the part pointed at
const state = { mode: 'ext', since: 0, ratio: 10, isp: 311, part: null, held: null, flights: 20, page: null };
const pick = (names) => { state.part = names; state.page?.touch(); };

// ---------------------------------------------------------------- the figures

// strokes, so many in a row, some of them lit
const strokes = (n, lit = n, cls = '') => Array.from({ length: n }, (_, i) => `<i class="${i < lit ? 'is-lit' : ''}${cls ? ` ${cls}` : ''}"></i>`).join('');
// point at a name and its strokes stay while the rest go back
function lights(f) {
  const lit = (i) => { f.classList.toggle('has-lit', i != null); $$('[data-g]', f).forEach((e) => e.classList.toggle('is-lit', e.dataset.g === i)); };
  let kept = null;
  f.addEventListener('pointerover', (e) => { const g = e.target.closest('[data-g]'); if (g && e.pointerType === 'mouse') lit(g.dataset.g); });
  f.addEventListener('pointerleave', () => lit(kept));
  f.addEventListener('click', (e) => { const g = e.target.closest('[data-g]'); if (!g) return; kept = kept === g.dataset.g ? null : g.dataset.g; lit(kept); });
  f.addEventListener('focusin', (e) => { const g = e.target.closest('button[data-g]'); if (g?.matches(':focus-visible')) lit(g.dataset.g); });
}
const group = (g, i) => `<span data-g="${i}" class="is-${g.kind || 'plain'}">${'<i></i>'.repeat(g.n)}</span>`;
const named = (g, i) => `<button type="button" data-g="${i}" class="is-${g.kind || 'plain'}"><b>${g.n}</b><span>${esc(g.name)}</span></button>`;

// a number on its tile: the number, what it says, and it drawn
const figure = (b, span, [v, t], draw = '', { cls = '', m = 12 } = {}) => tile(b, span, `sr-fig ${cls}`, `<b class="sr-n">${v}</b>${draw}<p>${t}</p>`, m);

// every orbital launch of 2025, one stroke each, in two lanes: SpaceX's by itself, and everyone else's together
function launches(t) {
  const by = Object.fromEntries(D.B_COUNTRY), sx = D.B_SPACEX.at(-1)[1];
  const rest = [{ n: by['United States'] - sx, name: 'Others in the United States', kind: 'mid' }, { n: by.China, name: 'China', kind: 'blue' }, { n: by.Russia, name: 'Russia', kind: 'mid' }, { n: by.Europe, name: 'Europe', kind: 'blue' }, { n: D.B_COUNTRY[4][1], name: 'Rest of world, with India and Japan', kind: 'mid' }];
  const f = el('figure', 'sr-lanes', `<div class="sr-lane is-one"><p><b>${D.KPIS[1][0]}</b>${D.KPIS[1][1]}</p><div class="sr-st" role="img" aria-label="${sx} strokes, one for each SpaceX launch">${'<i></i>'.repeat(sx)}</div></div><div class="sr-lane"><div class="sr-st" role="img" aria-label="Every other launch of 2025: ${esc(rest.map((r) => `${r.name} ${r.n}`).join(', '))}">${rest.map(group).join('')}</div><div class="sr-key">${rest.map(named).join('')}</div></div>`);
  lights(f);
  t.append(f);
}

// every satellite placed in orbit in a year, one point each, in shells round the Earth
function satellites(n) {
  let d = '', left = n, r = 142;
  for (let q = 0; left > 0; q++, r += 7.6) { const k = Math.min(left, Math.round((2 * Math.PI * r) / 6.05)), o = q * 0.37; for (let i = 0; i < k; i++) { const a = o + (i / k) * Math.PI * 2; d += `M${(400 + Math.cos(a) * r).toFixed(1)} ${(400 + Math.sin(a) * r).toFixed(1)}h0`; } left -= k; }
  return `<div class="sr-sats">${svg(800, 800, `<path d="${d}"/>`)}</div>`;
}

// a kilogram to orbit, then and now: a stroke is a hundred dollars
const fall = () => `<div class="sr-fall"><div><span style="--n:185">${strokes(185, 0)}</span><small>~$18,500</small></div><div><span style="--n:27">${strokes(27)}</span><small>$2,700</small></div></div>`;
// a stroke is a billion dollars, on every tile alike
const billions = (n, lit = n) => `<div class="sr-bn">${strokes(n, lit)}</div>`;

// the years, for the world and for India face to face: one large, its landmark under it, all of them on a rule to slide along
function era(b, name, rows, at) {
  const f = tile(b, 5, 'sr-era', `<header><h3>${name}</h3><div><button type="button" aria-label="Earlier"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 8H2M7 3L2 8l5 5"/></svg></button><button type="button" aria-label="Later"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12M9 3l5 5-5 5"/></svg></button></div></header><div class="sr-y" aria-live="polite"><b></b><p></p></div><div class="sr-rule"><div class="sr-ticks" aria-hidden="true">${rows.map((x) => `<i class="${x[2] === 'big' ? 'is-big' : ''}"></i>`).join('')}</div><input type="range" min="0" max="${rows.length - 1}" step="1" value="${at}" aria-label="${name}: landmarks"></div>`);
  const input = $('input', f), ticks = $('.sr-ticks', f), [before, after] = $$('header button', f);
  const show = () => {
    const i = +input.value, [y, t] = rows[i], m = y.match(/^([A-Z][a-z]{2}|c\.) (.+)$/);
    $('b', f).innerHTML = m ? `<small>${m[1]}</small>${m[2]}` : y; $('.sr-y p', f).textContent = t;
    $$('i', ticks).forEach((k, q) => { k.classList.toggle('is-on', q === i); k.classList.toggle('is-past', q < i); });
    before.disabled = i === 0; after.disabled = i === rows.length - 1;
    input.setAttribute('aria-valuetext', `${y}: ${t}`);
  };
  const to = (i) => { input.value = i; show(); };
  before.addEventListener('click', () => to(+input.value - 1)); after.addEventListener('click', () => to(+input.value + 1));
  input.addEventListener('input', show);
  $('.sr-rule', f).addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons) return; const r = ticks.getBoundingClientRect(), i = Math.round(clamp((e.clientX - r.left) / r.width) * (rows.length - 1)); if (+input.value !== i) to(i); });
  show();
}

// a row of words to choose from
function choose(host, label, opts, on, at = 0) {
  const d = el('div', 'sr-choose', opts.map(([v, t], i) => `<button type="button" data-v="${v}" aria-pressed="${i === at}">${t}</button>`).join(''));
  d.setAttribute('role', 'group'); d.setAttribute('aria-label', label);
  d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', d).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); on(b.dataset.v); });
  host.append(d);
  return d;
}

// the five ways to see it, large, at one side of the rocket; what each shows at the other
function modes(col, page) {
  const b = board(col, 'sr-b-modes'); b.id = 'sr-modes';
  const a = tile(b, 4, 'sr-ways5');
  choose(a, 'How the rocket is shown', [['ext', 'Exterior'], ['cut', 'Cutaway'], ['fire', 'Firing'], ['stage', 'Staging'], ['land', 'Landing']], (v) => { state.mode = v; state.since = page.time; say(); page.touch(); });
  win(b, 4, 'show');
  const t = tile(b, 4, 'sr-told is-mist'); t.setAttribute('aria-live', 'polite');
  const say = () => { const [h, p] = D.MODES[state.mode]; t.innerHTML = `<h3>${esc(h)}</h3><p>${esc(p)}</p>`; };
  say();
}

// the rocket equation, worked on the rocket beside it: the level in its tanks is the share of it that is propellant
function equation(col, page) {
  const b = board(col, 'sr-b-eq'); b.id = 'sr-equation';
  const a = tile(b, 5, 'sr-answer', '<h3>The rocket equation is cruel</h3><div aria-live="polite"><b class="sr-n"></b><span></span><i class="sr-meter"><b></b></i><p></p></div>');
  win(b, 2, 'tank');
  const c = tile(b, 5, 'sr-ask', '<p class="sr-formula">Δv = Isp · g₀ · ln(m₀ / m<sub>f</sub>)</p>');
  const FUELS = [[270, 'Solid'], [311, 'Kerosene/LOX'], [350, 'Methane/LOX'], [450, 'Hydrogen/LOX']];
  choose(c, 'Propellant', FUELS.map(([v, t]) => [v, `${t}<small>Isp ${v} s</small>`]), (v) => { state.isp = +v; work(); }, FUELS.findIndex(([v]) => v === state.isp));
  const s = el('div', 'sr-slide', '<label><span>Mass ratio m₀/m<sub>f</sub></span><b></b><input type="range" min="1.5" max="30" step="0.5"></label>');
  c.append(s);
  const input = $('input', s); input.value = state.ratio;
  const work = () => {
    const mr = state.ratio = +input.value, dv = (state.isp * 9.80665 * Math.log(mr)) / 1000, part = (1 - 1 / mr) * 100;
    $('label b', s).textContent = mr; $('.sr-n', a).innerHTML = `${dv.toFixed(2)}<small>km/s</small>`; $('span', a).textContent = `${Math.round((dv / 9.4) * 100)}% of the way to low orbit`;
    $('.sr-meter b', a).style.width = `${clamp(dv / 9.4) * 100}%`;
    $('p', a).textContent = `${part.toFixed(0)}% of lift-off mass is propellant. ${dv >= 9.4 ? 'Enough for orbit in one stage on paper, but real tanks, engines and payload make this mass ratio nearly impossible.' : 'Not enough for orbit alone; add a second stage.'}`;
    page.touch?.();
  };
  input.addEventListener('input', work); work();
}

// the technologies, each shown on the rocket itself
const WHERE = [['fins'], ['engines'], ['legs'], ['brain'], ['jets'], ['legs', 'heat'], ['shell'], ['engines', 'fuel', 'oxygen'], ['engines'], ['shell'], ['heat'], ['brain']];
function technologies(col) {
  const f = board(col, 'sr-b-tech'); f.id = 'sr-tech';
  tile(f, 5, 'sr-tech', `<ul>${D.TECH.map((t, i) => `<li><button type="button" data-i="${i}">${esc(t[0])}</button><p>${esc(t[1])}</p></li>`).join('')}</ul>`);
  win(f, 2, 'parts');
  const say = tile(f, 5, 'sr-told is-mist', '<div><h3>Breakthrough technologies behind reusable rockets</h3><p>No single invention made reuse work; about a dozen did, together.</p></div><div aria-live="polite"><h4></h4><p></p></div>');
  let kept = 0;
  const show = (i, light = true) => { $('h4', say).textContent = D.TECH[i][0]; $('h4 + p', say).textContent = D.TECH[i][1]; $$('button', f).forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); if (light) pick(WHERE[i]); };
  f.addEventListener('pointerover', (e) => { const b = e.target.closest('button'); if (b && e.pointerType === 'mouse') show(+b.dataset.i); });
  f.addEventListener('focusin', (e) => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
  f.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { kept = +b.dataset.i; show(kept); } });
  f.addEventListener('pointerleave', () => { show(kept, false); pick(null); });
  f.addEventListener('focusout', (e) => { if (!f.contains(e.relatedTarget)) pick(null); });
  show(0, false);
}

// every launch company, in the client's order, each name as large as its score: read down it like the chart on an
// optician's wall; point at one for what it flies
const reuseOf = (c) => (c[5] === 'n/a' ? 'Expendable' : c[5]);
function companies(col) {
  const kind = { Operational: 'op', 'In development': 'dev', Exited: 'out' };
  const f = board(col, 'sr-b-cos');
  const names = el('div', 'sr-chart sa-loose', `<p class="sr-names">${D.COMPANIES.map((c, i) => `<button type="button" data-i="${i}" class="is-${kind[c[6]]}" style="--z:${(0.082 + 0.918 * (c[8] / 10) ** 4.6).toFixed(3)}">${esc(c[0])}</button>`).join(' ')}</p><div class="sr-kinds"><p><span class="is-op">Operational</span><span class="is-dev">In development</span><span class="is-out">Exited</span></p><p>${D.CO_NOTE}</p></div>`);
  names.style.cssText = '--s:8;--m:12';
  const side = el('div', 'sr-side'); side.dataset.win = 'tumble'; side.style.cssText = '--s:4;--m:12';
  const box = el('div', 'sa-t sr-co is-mist'); box.setAttribute('aria-live', 'polite');
  side.append(box); f.append(names, side); win(f, 4, 'tumble2'); // (the second is a phone's: there the words ride along at the foot of the screen)
  const show = (i) => { const c = D.COMPANIES[i]; box.innerHTML = `<div><b>${c[8]}<small>/10</small></b><span>${esc(c[1])}</span></div><div><h3>${esc(c[2])}</h3><p>${esc(c[0])}. ${esc(c[3])}. ${esc(reuseOf(c))}.</p><p>${c[7] === 'n/a' || c[7] === 'n/d' ? 'Price not published' : esc(c[7])}</p></div>`; $$('button', names).forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); };
  names.addEventListener('pointerover', (e) => { const b = e.target.closest('button'); if (b && e.pointerType === 'mouse') show(+b.dataset.i); });
  names.addEventListener('focusin', (e) => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
  names.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
  show(0);
  // the field, tier by tier
  const g = board(col, 'sr-b-tiers');
  tiers.forEach((t, i) => { const m = t.match(/^(?:<b>)?(Tier \d|Most others)(?:<\/b>)? (.*)$/s); tile(g, 3, `sr-tier${i === 0 ? ' is-mist' : ''}`, m ? `<b>${m[1]}</b><p>${m[2]}</p>` : `<b></b><p>${t}</p>`); });
}

// what a launch costs as the same booster flies again: the client's calculator, its defaults theirs
const COST = { s1: 30, s2: 10, fa: 6, rf: 1, rc: 1.5, op: 3, pl: 22.8, pp: 23 };
const costOf = (k, c = COST) => c.s1 / k + c.s2 + c.fa / Math.min(k, 10) + (k > 1 ? c.rf : 0) + c.rc + c.op;
const saysOf = (n, save) => (save > 0 ? `At ${n} flight${n > 1 ? 's' : ''} per booster, reuse cuts cost per kg by ${save.toFixed(0)}%, after paying for recovery and the lost payload.` : 'At these settings reuse costs more per kg than throwing the rocket away: refurbishment, recovery or the payload penalty outweigh the saved hardware.');
const worked = (n, c) => { const ex = c.s1 + c.s2 + c.fa + c.op, re = costOf(n, c), kEx = (ex * 1e6) / (c.pl * 1000), kRe = (re * 1e6) / (c.pl * (1 - c.pp / 100) * 1000); return { ex, re, kEx, kRe, save: (1 - kRe / kEx) * 100 }; };
// (on the page: two prices, and sixty flights to run along, each as tall as what it costs, against the one thrown away)
function costs(col, page) {
  const b = board(col, 'sr-b-costs');
  const x = tile(b, 5, 'sr-fig sr-price', '<span>Thrown away</span><b class="sr-n"></b><p></p>', 6);
  win(b, 7, 'engines');
  const y = tile(b, 5, 'sr-fig sr-price is-mist', '<span>Flown again</span><b class="sr-n"></b><p></p>', 6);
  const f = tile(b, 12, 'sr-flights', '<header><label for="sr-fl">Flights per booster<b></b></label><p aria-live="polite"></p></header><div class="sr-sixty"><div aria-hidden="true"></div><input id="sr-fl" type="range" min="1" max="60" step="1"></div>');
  const input = $('input', f), bars = $('.sr-sixty > div', f); input.value = state.flights;
  const top = Math.max(worked(1, COST).ex, costOf(1));
  bars.innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="--h:${(costOf(i + 1) / top).toFixed(4)}"></i>`).join('');
  bars.style.setProperty('--ex', (worked(1, COST).ex / top).toFixed(4));
  const work = () => {
    const n = state.flights = +input.value, w = worked(n, COST);
    $('label b', f).textContent = n; $('header p', f).textContent = saysOf(n, w.save);
    $('b', x).innerHTML = `$${w.ex.toFixed(1)}<small>m</small>`; $('p', x).textContent = `${usd(w.kEx)} a kilogram`;
    $('b', y).innerHTML = `$${w.re.toFixed(1)}<small>m</small>`; $('p', y).textContent = `${usd(w.kRe)} a kilogram`;
    $$('i', bars).forEach((i, k) => { i.className = k + 1 === n ? 'is-now' : k < n ? 'is-in' : ''; });
    page.touch?.();
  };
  input.addEventListener('input', work); work();
}
// (in its paper: every setting)
function reuse(host) {
  const c = { ...COST };
  const f = el('figure', 'sr-reuse is-whole');
  f.innerHTML = '<div class="sr-inputs"></div><div class="sr-slide"><label>Flights per booster <b></b><input type="range" min="1" max="60" step="1"></label></div><div class="sr-costs"><div><span>Thrown away</span><b></b><em></em></div><div class="is-re"><span>Flown again</span><b></b><em></em></div></div><div class="sr-curve"></div><p class="sr-say" aria-live="polite"></p>';
  const input = $('.sr-slide input', f); input.value = state.flights;
  const F = [['s1', 'New first stage ($ m)', 1], ['s2', 'Upper stage ($ m)', 1], ['fa', 'Fairing ($ m)', 0.5], ['rf', 'Refurbish per flight ($ m)', 0.25], ['rc', 'Recovery ships and ops ($ m)', 0.25], ['op', 'Range, propellant, ops ($ m)', 0.5], ['pl', 'Payload expendable (t)', 0.1], ['pp', 'Payload lost to reuse (%)', 1]];
  $('.sr-inputs', f).innerHTML = F.map(([k, t, s]) => `<label>${t}<input type="number" data-k="${k}" value="${c[k]}" min="0" step="${s}" inputmode="decimal"></label>`).join('');
  $('.sr-inputs', f).addEventListener('input', (e) => { const k = e.target.dataset.k; let v = Math.max(0, parseFloat(e.target.value) || 0); if (k === 'pl') v = Math.max(0.1, v); if (k === 'pp') v = Math.min(80, v); c[k] = v; work(); });
  const work = () => {
    const n = +input.value, w = worked(n, c), [a, b] = $$('.sr-costs > div', f);
    $('.sr-slide b', f).textContent = n;
    $('b', a).textContent = `$${w.ex.toFixed(1)} m`; $('em', a).textContent = `${usd(w.kEx)} a kilogram`;
    $('b', b).textContent = `$${w.re.toFixed(1)} m`; $('em', b).textContent = `${usd(w.kRe)} a kilogram`;
    $('.sr-say', f).textContent = saysOf(n, w.save);
    // each flight a stroke as tall as what it costs, against the line of the one thrown away
    const top = Math.max(w.ex, costOf(1, c)) * 1.04, W = 600, H = 190, x = (k) => ((k - 0.5) / 60) * W, y = (v) => H - (v / top) * H;
    $('.sr-curve', f).innerHTML = svg(W, H, `${Array.from({ length: 60 }, (_, i) => `<line class="${i + 1 === n ? 'is-now' : i < n ? 'is-in' : ''}" x1="${x(i + 1)}" x2="${x(i + 1)}" y1="${H}" y2="${y(costOf(i + 1, c)).toFixed(1)}"/>`).join('')}<line class="is-ex" x1="0" x2="${W}" y1="${y(w.ex)}" y2="${y(w.ex)}"/>`);
  };
  input.addEventListener('input', work); work();
  host.append(f);
}

// India's launches, a stroke each, stacked by year: flown, failed, and what the client projects
function india(col) {
  const b = board(col, 'sr-b-in');
  const f = tile(b, 8, 'sr-in');
  const rows = D.B_INLAUNCH.map(([t, n]) => ({ y: t.slice(0, 4), n, bad: +(t.match(/\((\d) failed\)/) || [0, 0])[1], pr: /proj/.test(t), t }));
  const cols = [];
  rows.forEach((r) => { const last = cols.at(-1); if (last && last.y === r.y && r.pr) { last.more = r.n - last.n; last.t += `; ${r.t}: ${r.n}`; } else cols.push({ ...r, t: `${r.t}: ${r.n}` }); });
  f.innerHTML = `<div class="sr-in-key"><span><i></i>Flown</span><span><i class="is-bad"></i>Failed</span><span><i class="is-pr"></i>Projected</span></div><div class="sr-in-cols" role="img" aria-label="Indian orbital launch attempts per year. ${esc(cols.map((c) => c.t).join('. '))}">${cols.map((c) => `<div${c.y === '2031' ? ' class="is-far"' : ''}><b>${c.n}${c.more ? `<small>of ${c.n + c.more}</small>` : ''}</b><span>${Array.from({ length: c.n + (c.more || 0) }, (_, i) => i - (c.more || 0)).map((i) => `<i class="${c.pr || i < 0 ? 'is-pr' : i < c.bad ? 'is-bad' : ''}"></i>`).join('')}</span><em>${c.y}</em></div>`).join('')}</div>`;
  win(b, 4, 'fins');
  const K = D.IN_KPIS, lands = Math.max(...D.B_INKG.map((r) => r[1]));
  // (each start-up a square, the one of 2014 dark; each launch a stroke, the four failures cut)
  figure(b, 3, K[3], `<div class="sr-many">${strokes(440, 1)}</div>`, { m: 6 });
  figure(b, 3, K[4], `<div class="sr-fifty">${strokes(47)}${strokes(4, 0, 'is-bad')}</div>`, { m: 6 });
  figure(b, 2, K[6]);
  win(b, 4, 'fins2');
  figure(b, 5, K[5], `<div class="sr-lands">${D.B_INKG.map(([n, v]) => `<div class="${n === 'India' ? 'is-in' : ''}"><span>${n}</span><i style="width:${((v / lands) * 100).toFixed(1)}%"></i></div>`).join('')}</div>`, { cls: 'is-side' });
  figure(b, 4, K[2], '', { cls: 'is-night' });
  figure(b, 3, K[1]);
}

// the client's worked example, as strokes: what each flight carries of a booster's cost, before and after its life is found longer
const example = (b, span) => tile(b, span, 'sr-ex', `<div class="sr-ex-say"><p><b class="sr-n">₹12<small>cr</small></b>a flight, for a ₹120 cr booster expected to fly 10 times</p><p><b class="sr-n">₹3.4<small>cr</small></b>a flight, if after 6 flights engineers extend its life to 20</p></div><div class="sr-ex-row" role="img" aria-label="Twenty flights: the first six carry ₹12 cr each, the remaining fourteen ₹3.4 cr each">${Array.from({ length: 20 }, (_, i) => `<i style="--h:${i < 6 ? 1 : 3.43 / 12}"></i>`).join('')}</div>`);
// a hundred people, a stroke each, by what they do
function people(b, span) {
  const g = D.B_HR.map(([name, n, k]) => ({ name, n, kind: k ? 'hi' : 'plain' }));
  const t = tile(b, span, 'sr-hr', `<h3>HR strategy: who you need and how they should work</h3><figure class="sr-lanes"><div class="sr-st" role="img" aria-label="Typical headcount mix in the development phase, one stroke a person in a hundred: ${esc(D.B_HR.map(([a, n]) => `${a} ${n}`).join(', '))}">${g.map(group).join('')}</div><div class="sr-key">${g.map(named).join('')}</div></figure>`);
  lights($('.sr-lanes', t));
}

// the story for a twelve-year-old, as a picture book of five leaves: a drawing for each, in the engraver's line
const hatch = (id, gap = 6, turn = 0) => `<pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(${turn})"><path d="M0 ${gap / 2}H${gap}" class="sr-hatch"/></pattern>`;
const LEAVES = [
  // the balloon, let go: the air one way, the balloon the other
  () => `<defs>${hatch('lf1', 6, 0)}</defs><path class="is-fill" fill="url(#lf1)" d="M196 100C196 48 262 24 322 28c62 4 100 38 100 72s-38 68-100 72C262 176 196 152 196 100Z"/><path d="M196 100C196 48 262 24 322 28c62 4 100 38 100 72s-38 68-100 72C262 176 196 152 196 100ZM196 92l-20-12v40l20-12"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${164 - (i % 3) * 6} ${76 + i * 8}h${-(54 + ((i * 37) % 60))}"/>`).join('')}`,
  // the same throw, harder and harder, until the ground curves away under it
  () => `<defs>${hatch('lf2', 6, 0)}</defs><circle class="is-fill" fill="url(#lf2)" cx="240" cy="300" r="190"/><circle cx="240" cy="300" r="190"/><path d="M240 110V74M228 110l12-36 12 36"/><path class="is-soft" d="M240 74C296 74 316 96 330 132M240 74C340 74 384 112 402 201"/><path d="M14 300C14 170 116 74 240 74S466 170 466 300"/><path d="M409 139.5L413 155L398.5 148.2"/>`,
  // an arrow with a tube of powder on it
  () => `<defs>${hatch('lf3', 5, 90)}</defs><g transform="rotate(-14 240 100)"><path d="M70 100H436M436 100l-22-10v20zM70 100l-22-16h30l18 16-18 16H48z"/><path class="is-fill" fill="url(#lf3)" d="M262 76h104v24H262z"/><path d="M262 76h104v24H262zM366 76l16 12-16 12"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${250 - i * 5} ${78 + i * 5}h${-(40 + ((i * 29) % 46))}"/>`).join('')}</g>`,
  // home, standing on a ship
  () => `<defs>${hatch('lf4', 5, 0)}</defs><path class="is-fill" fill="url(#lf4)" d="M224 14h32v112h-32z"/><path d="M224 14h32v112h-32zM224 104l-30 38M256 104l30 38M186 142h20M274 142h20M212 34h12M256 34h12M228 126l-3 9h30l-3-9"/><path d="M96 142H384L362 168H118z"/>${[0, 1, 2].map((i) => `<path class="${i ? 'is-soft' : ''}" d="M${30 + i * 26} ${176 + i * 10}${'q15 -8 30 0t30 0'.repeat(6 - i)}"/>`).join('')}`,
  // the Moon, Mars, and a young company's rocket on its way up
  () => `<defs>${hatch('lf5', 5, -30)}${hatch('lf6', 7, 24)}</defs><circle class="is-fill" fill="url(#lf6)" cx="396" cy="58" r="42"/><circle cx="396" cy="58" r="42"/><circle class="is-fill" fill="url(#lf5)" cx="268" cy="44" r="18"/><circle cx="268" cy="44" r="18"/><path class="is-soft" d="M20 196C90 190 150 150 180 96"/><g transform="translate(188 82) rotate(26)"><path d="M-8 34V-6C-8 -20 0 -30 0 -30S8 -20 8 -6V34zM-8 20l-9 16h9M8 20l9 16H8M-8 2H8"/></g><path d="M10 196H470"/>`,
];
function leaves(col) {
  const b = board(col, 'sr-b-book');
  const l = el('div', 'sr-leaves'), r = el('div', 'sr-leaves is-late');
  l.style.cssText = '--s:5;--m:12'; r.style.cssText = '--s:5;--m:12';
  D.TWELVE.forEach((p, i) => { const m = p.match(/^(.+? since 1963,)\s+(.*)$/s) || p.match(/^(.+?[.!?])\s+(.*)$/s); const t = el('div', 'sa-t sr-leaf', `${svg(480, 200, LEAVES[i]())}<div><h3>${m[1]}</h3><p>${m[2]}</p></div>`); t.style.order = i; (i % 2 ? r : l).append(t); });
  b.append(l); win(b, 2, 'fall'); b.append(r);
}

// how the technology spread, on the site's own Earth (its coast written in code for the Creative Corner's globe)
const BESIDE = { 'Britain 1804': [-1, 0], 'France 1965': [-1, 12], 'Italy 1300s': [-1, 12], 'Syria 1280s': [-1, 0], 'Israel 1988': [-1, 12], 'Mongol empire 1200s': [1, -6], 'China 1100s': [-1, 8], 'China 1970': [-1, -4], 'N. Korea 2012': [1, -10], 'S. Korea 2013': [1, 18], 'Mysore 1780s': [-1, 6], 'New Zealand* 2018': [-1, 14] };
function map(host) {
  const W = 1000, H = 430, X = (o) => ((o + 132) / 314) * W, Yy = (a) => ((72 - a) / 124) * H;
  const land = LAND.map((p) => `M${p.map(([o, a]) => `${X(o < -170 ? o + 360 : o).toFixed(1)} ${Yy(a).toFixed(1)}`).join('L')}Z`).join('');
  const old = D.PLACES.filter((p) => p[4] === 'o');
  const arcs = old.slice(0, -1).map((a, i) => { const b = old[i + 1], ax = X(a[2]), ay = Yy(a[1]), bx = X(b[2]), by = Yy(b[1]); return `<path class="sr-m-way" d="M${ax.toFixed(1)} ${ay.toFixed(1)}Q${((ax + bx) / 2).toFixed(1)} ${(Math.min(ay, by) - 46).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}"/>`; }).join('');
  const dots = D.PLACES.map((p) => { const x = X(p[2]), y = Yy(p[1]), t = `${p[0]} ${p[3]}`, [side, dy] = BESIDE[t] || [1, 0]; return `<g class="${p[4] === 'o' ? 'is-old' : 'is-new'}"><rect x="${(x - 4).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="8" height="8" transform="rotate(${p[4] === 'o' ? 45 : 0} ${x.toFixed(1)} ${y.toFixed(1)})"/><text x="${(x + side * 9).toFixed(1)}" y="${(y + 4.5 + dy).toFixed(1)}"${side < 0 ? ' text-anchor="end"' : ''}>${esc(t)}</text></g>`; }).join('');
  host.innerHTML = `<div class="sr-map">${svg(W, H, `<path class="sr-m-land" d="${land}"/>${arcs}${dots}`)}</div><p class="sa-p-note"><span class="sr-m-k is-old"></span>The spread of gunpowder rockets, before 1900. <span class="sr-m-k is-new"></span>The year each country first reached orbit with its own rocket.</p><p class="sa-p-note">*UK’s Black Arrow launched from Woomera, Australia. Rocket Lab’s Electron (US/NZ company) is counted at its New Zealand launch site.</p>`;
  // (a phone shows a part of the world at a time: it opens where the story begins, in China and west of it)
  requestAnimationFrame(() => { const m = host.querySelector('.sr-map'); m.scrollLeft = m.scrollWidth * 0.74 - m.clientWidth / 2; });
}

// inside a bell, drawn as the gas goes: lines crowded and slow in the chamber, squeezed at the throat, thin and fast at the exit
function nozzle(host) {
  const W = 900, H = 292, c = 126, r = (t) => (t < 0.22 ? 96 : t < 0.42 ? 96 - 70 * Math.sin((((t - 0.22) / 0.2) * Math.PI) / 2) : 26 + 96 * Math.pow((t - 0.42) / 0.58, 0.7));
  const N = 17, P = 60, lines = [];
  for (let i = 0; i < N; i++) { const k = (i / (N - 1)) * 2 - 1; for (let j = 0; j < P; j++) { const a = j / P, b = (j + 1) / P; lines.push(`<line x1="${(a * W).toFixed(1)}" y1="${(c + k * r(a) * 0.93).toFixed(1)}" x2="${(b * W + 0.6).toFixed(1)}" y2="${(c + k * r(b) * 0.93).toFixed(1)}" stroke-width="${(7.2 * Math.pow(1 - a, 1.5) + 0.7).toFixed(2)}"/>`); } }
  const wall = (s) => `<path d="M${Array.from({ length: 91 }, (_, i) => `${(i / 90) * W} ${(c + s * r(i / 90)).toFixed(1)}`).join('L')}"/>`;
  const t = (x, y, a, b) => `<text x="${x}" y="${y}">${a}<tspan x="${x}" dy="18">${b}</tspan></text>`;
  host.innerHTML = `<figure class="sr-noz"><h3 class="sa-p-h">Inside a de Laval nozzle</h3>${svg(W, H, `<g class="sr-n-gas">${lines.join('')}</g><g class="sr-n-wall">${wall(-1)}${wall(1)}</g>${t(4, 252, 'Chamber', 'slow, hot, ~3,300 °C')}${t(W * 0.42 - 26, 252, 'Throat', 'Mach 1')}${t(W * 0.8, 270, 'Exit', 'Mach 3–5, cooler')}`)}<p class="sa-p-note">${note('Subsonic gas')}</p></figure>`;
}

// if one thing is raised, what happens to the others: the client's grid, a word for every answer
function trade(host) {
  const SIGN = { '▲': 'up', '▼': 'down', '◆': 'mixed' }, V = D.TRADE_V;
  host.innerHTML = `<p class="sa-p-lead">Rocket design is a web of compromises. Raising one variable improves something and worsens something else. Read the grid as “if I increase the <b>row</b>, what happens to the <b>column</b>?”</p><div class="sr-tr-why" aria-live="polite"></div><div class="sa-p-scroll"><table class="sr-trade"><thead><tr><th>If I increase</th>${V.map((v) => `<th scope="col"><span>${esc(v)}</span></th>`).join('')}</tr></thead><tbody>${V.map((r) => `<tr><th scope="row">${esc(r)}</th>${V.map((c) => { const e = D.TRADE[r]?.[c]; return r === c ? '<td class="is-self"></td>' : !e ? '<td></td>' : `<td><button type="button" class="is-${SIGN[e[0]]}" data-r="${esc(r)}" data-c="${esc(c)}" aria-label="More ${esc(r)}, ${esc(c)} ${e[0] === '▲' ? 'increases' : e[0] === '▼' ? 'decreases' : 'mixed'}">${e[0]}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table></div><p class="sa-p-note">${note('▲ increases')}</p>`;
  const why = $('.sr-tr-why', host);
  const show = (b) => { const e = D.TRADE[b.dataset.r][b.dataset.c]; $$('.sr-trade button', host).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); why.innerHTML = `<b>More ${esc(b.dataset.r.toLowerCase().replace('isp', 'Isp'))}, ${esc(b.dataset.c.toLowerCase().replace('isp', 'Isp'))} ${e[0] === '▲' ? 'rises' : e[0] === '▼' ? 'falls' : 'could go either way'}</b><span>${esc(e[1])}</span>`; };
  host.addEventListener('pointerover', (e) => { const b = e.target.closest('.sr-trade button'); if (b && e.pointerType === 'mouse') show(b); });
  host.addEventListener('click', (e) => { const b = e.target.closest('.sr-trade button'); if (b) show(b); });
  host.addEventListener('focusin', (e) => { const b = e.target.closest('.sr-trade button'); if (b) show(b); });
  show($('.sr-trade button', host));
}

// the whole field, to search and sort through
function field(host) {
  const lands = [...new Set(D.COMPANIES.map((c) => c[1]))].sort();
  host.innerHTML = `<div class="sr-filter"><label>Search<input type="search" placeholder="Name, vehicle" data-f="q"></label><label>Country<select data-f="c"><option value="">All</option>${lands.map((l) => `<option>${esc(l)}</option>`).join('')}</select></label><label>Status<select data-f="s"><option value="">All</option><option>Operational</option><option>In development</option><option>Exited</option></select></label><label>Reusability<select data-f="r"><option value="">Any</option><option value="y">Reuse flown or planned</option><option value="n">Expendable</option></select></label></div><p class="sa-p-note sr-count" aria-live="polite"></p><div class="sr-field"></div>`;
  const v = { q: '', c: '', s: '', r: '' };
  const HEAD = ['Company', 'Country', 'Vehicle(s)', 'Class and LEO payload', 'Reuse', 'Status', 'Price', 'Score'];
  const list = () => {
    const rows = D.COMPANIES.filter((x) => (!v.q || (x[0] + x[2]).toLowerCase().includes(v.q.toLowerCase())) && (!v.c || x[1] === v.c) && (!v.s || x[6] === v.s) && (!v.r || x[4] === v.r));
    $('.sr-count', host).textContent = `${rows.length} of ${D.COMPANIES.length} companies`;
    $('.sr-field', host).innerHTML = rows.length ? `<div class="sa-p-scroll"><table class="sa-p-table"><thead><tr>${HEAD.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((x) => `<tr>${[x[0], x[1], x[2], x[3], reuseOf(x), x[6], x[7], x[8]].map((c, i) => (i ? `<td data-l="${HEAD[i]}">${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="sa-p-lead">No companies match these filters.</p>';
  };
  host.addEventListener('input', (e) => { v[e.target.dataset.f] = e.target.value; list(); });
  list();
}

// price bands, on a rule that counts in tens
function outlook(host) {
  const lg = Math.log10, lo = lg(80), hi = lg(70000), at = (x) => ((lg(x) - lo) / (hi - lo)) * 100, k = (x) => (x >= 1000 ? `${+(x / 1000).toFixed(1)}k` : x);
  host.innerHTML = `<figure class="sr-bands">${D.FUTURE.map((f) => `<div><span>${esc(f[0])}</span><i><b style="left:${at(f[1]).toFixed(1)}%;width:${Math.max(1.5, at(f[2]) - at(f[1])).toFixed(1)}%"></b></i><em>$${k(f[1])}–${k(f[2])}/kg</em></div>`).join('')}<div class="sr-b-rule"><span></span><i>${[100, 1000, 10000].map((x) => `<small style="left:${at(x).toFixed(1)}%">$${x.toLocaleString('en-US')}</small>`).join('')}</i><em></em></div></figure><p class="sa-p-note">${note('Bands are')}</p>`;
}

// the people, India's or everyone's
const LS = (q) => `https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(q)}`;
function voices(host) {
  const box = el('div');
  const list = (f) => { box.innerHTML = `<dl class="sa-p-list">${D.PEOPLE.filter((p) => !f || p[1] === f).map((p) => { const ls = [...(D.PEOPLE_LINKS[p[0]] || []), ['LinkedIn', LS(p[0].split(' (')[0].split(' / ')[0])]]; return `<div><dt>${esc(p[0])}<span>${esc(p[1])} · ${esc(p[2])}</span></dt><dd>${esc(p[3])}<span class="sa-p-links">${ls.map(([n, u]) => link(u, n)).join('')}</span></dd></div>`; }).join('')}</dl>`; };
  host.append(el('p', 'sa-p-lead', 'A curated list of people and outlets with distinct views on design, cost, finance and policy. LinkedIn and X posts sit behind sign-in, so this list is built from people’s public work rather than scraped posts; it is a strong starting set, not a census.'));
  choose(host, 'Filter voices', [['', 'All'], ['India', 'India'], ['Global', 'Global']], list);
  host.append(box); list('');
}

// ---------------------------------------------------------------- the nine chapters
const plain = (rows) => rows.map(([a, b]) => [esc(a), esc(b)]);
const byWhen = (rows) => { const r = [...rows], i = r.findIndex((x) => x[0] === 'May 2026' && /unicorn/.test(x[1])), j = r.findIndex((x) => x[0] === 'Jan 2026'); if (i >= 0 && j > i) r.splice(i, 0, r.splice(j, 1)[0]); return r; };
D.TL_INDIA.splice(0, D.TL_INDIA.length, ...byWhen(D.TL_INDIA)); // (their list set January 2026 after May; put in order)
D.MODES.cut[1] = D.MODES.cut[1].replace('kerosene (orange)', 'kerosene (white)'); // (their picture's colour, and ours)
const story = D.STORY.match(/[^.]+\.(?:\s|$)/g) || [D.STORY];
const books = D.BOOKS.map((r) => [link(D.BOOK_LINKS[r[0]] || `https://www.goodreads.com/search?q=${encodeURIComponent(`${r[0]} ${r[1].split(',')[0]}`)}`, r[0]), esc(r[2]), esc(r[1])]);
const tiers = D.FIELD.split(/(?=<b>Tier)|(?=Most others)/).map((t) => t.trim());

const ours = (rows) => rows.map(([a, b, k]) => [a, b, k === 'in' ? k : '']); // (only India's stand out there)
const CHAPTERS = [
  {
    id: 'numbers', tab: 'The numbers', h: 'The sector in <em>numbers</em>', tone: 'night', ground: ['#040a1b', '#061230'],
    body: (col) => {
      const K = D.KPIS, b = board(col, 'sr-b-324');
      launches(tile(b, 8, 'sr-324', `<div><b class="sr-huge">${K[0][0]}</b><p>${K[0][1]}</p></div>`));
      win(b, 4, 'climb');
      const c = board(col, 'sr-b-nums');
      figure(c, 5, K[2], satellites(4517), { cls: 'sr-sky' });
      figure(c, 7, K[4], fall());
      figure(c, 3, K[3], billions(32, 14), { cls: 'is-mist', m: 6 });
      figure(c, 3, K[5], billions(44, 8), { m: 6 });
      figure(c, 3, K[6], billions(19), { m: 6 });
      figure(c, 3, K[7], billions(15), { m: 6 });
    },
    papers: [
      { id: 'launches', title: 'Launches, by country and by year', n: '2020 to 2025', blocks: [{ k: 'bars', title: 'Orbital launches by country, 2025', rows: D.B_COUNTRY, note: note('US and China') }, { k: 'bars', title: 'SpaceX launches per year', rows: D.B_SPACEX.map(([a, b]) => [a, b, 'hi']), note: note('Reuse turned') }] },
      { id: 'market', title: 'What the market is worth', n: '$14–32 bn', blocks: [{ k: 'bars', title: 'Launch-services market size, 2026 estimates ($ bn)', rows: D.B_MARKET, fmt: (v) => `$${v}`, note: note('Definitions differ') }, { k: 'bars', title: 'Launch market by use case (~$18 bn, 2025)', rows: D.B_USECASE, fmt: (v) => `${v}% · $${(v * 0.182).toFixed(1)} bn`, note: note('This page\'s estimate: IMARC') }] },
      { id: 'vehicles', title: 'Price, payload and thrust, rocket by rocket', n: '40 figures', blocks: [{ k: 'note', html: '<span class="sr-m-k is-in"></span>Indian vehicles and engines.' }, { k: 'bars', title: 'Approx. price to LEO, $ per kg', rows: ours(D.B_KG), fmt: usd, scale: Math.sqrt, note: note('List or estimated') }, { k: 'bars', title: 'Payload to low Earth orbit (tonnes)', rows: ours(D.B_PAYLOAD), fmt: (v) => `${v} t`, scale: Math.sqrt, note: 'Square-root scale so small launchers stay visible.' }, { k: 'bars', title: 'Engine thrust, kN (log scale)', rows: ours(D.B_THRUST), fmt: (v) => `${v.toLocaleString('en-US')} kN`, scale: (v) => Math.log10(v) + 0.5, note: note('From a 3.4') }] },
      { id: 'prices', title: 'Cost per flight, today and projected', n: '11 vehicles', blocks: [{ k: 'table', head: ['Vehicle', 'Operator', 'Price per launch', 'LEO payload', 'Reuse', 'Outlook'], rows: D.PRICES }, { k: 'note', html: note('Prices are list') }] },
    ],
  },
  {
    id: 'history', tab: 'History', h: 'From fire arrows to <em>falling-back</em> boosters', tone: 'night', ground: ['#061230', '#071738'],
    lead: `${story[0].trim()} ${story.find((t) => /decisive modern step/.test(t))?.trim() || ''}`,
    body: (col) => { const b = board(col, 'sr-b-years'); era(b, 'The world', D.TL_WORLD, 8); win(b, 2, 'orbit'); era(b, 'India', D.TL_INDIA, 6); },
    papers: [
      { id: 'story', title: 'How it began, and what drove it', blocks: [{ k: 'lead', html: D.STORY }, { k: 'h', html: 'Precursors: what came before propulsion' }, { k: 'text', html: D.PRECURSORS }, { k: 'h', html: 'Motivation and inspiration' }, { k: 'text', html: D.MOTIVES }] },
      { id: 'spread', title: 'How the technology spread', n: 'A map', blocks: [{ k: 'mount', fn: map }] },
      { id: 'landmarks', title: 'Every landmark, the world’s and India’s', n: `${D.TL_WORLD.length + D.TL_INDIA.length}`, blocks: [{ k: 'two', sides: [[{ k: 'h', html: 'Global landmarks' }, { k: 'time', rows: D.TL_WORLD }], [{ k: 'h', html: 'Indian landmarks' }, { k: 'time', rows: D.TL_INDIA }]] }] },
      { id: 'funding', title: 'How rockets were funded, era by era', n: '6 eras, 9 companies', blocks: [{ k: 'table', ...D.ERAS, html: true }, { k: 'h', html: 'How the big private companies financed themselves' }, { k: 'list', items: plain(D.FUND) }] },
      { id: 'deeper', title: 'Go deeper into the history', n: '6', blocks: [{ k: 'list', items: D.DEEPER.map(([a, b, u]) => [link(u, a), b]) }] },
    ],
  },
  {
    id: 'physics', tab: 'How it works', h: 'How a rocket works, and why it is <em>hard</em>', tone: 'night', ground: ['#071738', '#0a2048'],
    body: (col, page) => { modes(col, page); equation(col, page); technologies(col); },
    papers: [
      { id: 'ideas', title: 'The four ideas that explain all rockets', n: '4', blocks: [{ k: 'list', wide: true, items: D.IDEAS.map(([a, ps]) => [a, ps.join('<br><br>').replace('m_f', 'm<sub>f</sub>')]) }, { k: 'mount', fn: nozzle }, { k: 'note', html: note('The model is') }] },
      { id: 'cycles', title: 'Propellants and engine cycles', n: '7', blocks: [{ k: 'table', ...D.CYCLES, html: true }] },
      { id: 'trade-offs', title: 'The trade-offs: everything pulls against everything else', n: '10 by 10', blocks: [{ k: 'mount', fn: trade }, { k: 'h', html: 'The six classic tensions' }, { k: 'list', items: D.TENSIONS }] },
      { id: 'technologies', title: 'All twelve technologies', n: '12', blocks: [{ k: 'text', html: 'No single invention made reuse work; about a dozen did, together.' }, { k: 'list', items: plain(D.TECH) }] },
      { id: 'difficult', title: 'What is genuinely difficult', n: '8', blocks: [{ k: 'list', items: D.HARD }] },
      { id: 'failures', title: 'What can go wrong: real failures and their causes', n: '13', blocks: [{ k: 'table', head: ['Event', 'Year', 'Root cause', 'Lesson'], rows: D.FAILS }] },
    ],
  },
  {
    id: 'companies', tab: 'Companies', h: 'Every notable launch company, <em>ranked</em>', tone: 'night', ground: ['#0a2048', '#123263'],
    body: companies,
    papers: [{ id: 'field', title: 'The whole field, to search and filter', n: '39 companies', blocks: [{ k: 'lead', html: D.CO_NOTE }, { k: 'mount', fn: field }, { k: 'h', html: 'Reading the field' }, { k: 'text', html: tiers }] }],
  },
  {
    id: 'costs', tab: 'Costs and reuse', h: 'What a rocket costs, and when reuse <em>pays</em>', tone: 'night', ground: ['#1a4078', '#2A5592'],
    body: costs,
    papers: [
      { id: 'split', title: 'Where the money goes in one launch', n: 'And rules of thumb', blocks: [{ k: 'bars', rows: D.B_SPLIT, fmt: (v) => `${v}%`, note: note('Indicative shares') }, { k: 'h', html: 'Rules of thumb' }, { k: 'points', items: D.RULES }] },
      { id: 'calculator', title: 'The reuse calculator, every setting', n: '9 settings', blocks: [{ k: 'mount', fn: reuse }, { k: 'note', html: note('Defaults approximate') }] },
      { id: 'record', title: 'Reuse in practice: the historic record', n: '4', blocks: [{ k: 'list', wide: true, items: D.RECORD }] },
      { id: 'outlook', title: 'Price outlook', n: 'To 2035+', blocks: [{ k: 'mount', fn: outlook }] },
      { id: 'demand', title: 'Demand: who actually buys launches', blocks: [{ k: 'h', html: 'The market is mostly captive' }, { k: 'lead', html: D.CAPTIVE }, { k: 'h', html: 'Demand drivers to 2030' }, { k: 'points', items: D.DRIVERS }] },
      { id: 'viable', title: 'Is it viable for a new company?', blocks: [{ k: 'lead', html: D.VIABLE.text[0] }, { k: 'points', items: D.VIABLE.list }, { k: 'text', html: D.VIABLE.text.slice(1) }] },
    ],
  },
  {
    id: 'india', tab: 'India', h: 'India: from Thumba to private <em>orbit</em>', tone: 'mist', ground: ['#c5d6f1', '#d5e1f3'],
    lead: `<b>${D.IN_KPIS[0][0]}</b> ${D.IN_KPIS[0][1]}`,
    body: india,
    papers: [
      { id: 'record', title: 'Launch record and outlook', n: 'Plans versus reality', blocks: [{ k: 'bars', title: 'Indian orbital launch attempts per year', rows: D.B_INLAUNCH, note: 'Actual flights, failures in brackets; <span class="sr-m-k is-in"></span>2026 so far; <span class="sr-m-k is-hi"></span>this page’s projections. Counts orbital attempts only, ISRO plus private; suborbital flights (Vikram-S, Agnibaan SOrTeD, RLV tests) excluded.' }, { k: 'h', html: 'Plans versus reality' }, { k: 'points', items: D.IN_PLANS }] },
      { id: 'cost', title: 'What an Indian rocket costs', n: 'And why', blocks: [{ k: 'table', ...D.IN_COST, html: true }, { k: 'note', html: D.IN_COST_NOTE }, { k: 'bars', title: 'Average cost to LEO by country, end-2025 ($/kg)', rows: D.B_INKG, fmt: usd, note: note('Cambridge study') }, { k: 'bars', title: 'Where a PSLV-class rocket’s money goes (indicative)', rows: D.B_PSLVSPLIT, fmt: (v) => `${v}%`, note: note('This page\'s estimate for a four') }] },
      { id: 'demand', title: 'Launches India will need, 2026–2035', n: '11 programmes', blocks: [{ k: 'table', ...D.IN_DEMAND, html: true }, { k: 'note', html: D.IN_DEMAND_NOTE }] },
      { id: 'who', title: 'Who does what', n: '8 bodies', blocks: [{ k: 'table', ...D.IN_WHO, html: true }] },
      { id: 'fleet', title: 'India’s launch vehicles and engines', n: '11', blocks: [{ k: 'table', ...D.IN_FLEET, html: true }] },
      { id: 'transfer', title: 'Technology transfer: why it matters so much', blocks: [{ k: 'list', wide: true, items: D.IN_TRANSFER }, { k: 'h', html: 'How much have private companies actually received?' }, { k: 'table', ...D.IN_CHANNELS, html: true }, { k: 'lead', html: D.IN_ASSESS }] },
      { id: 'policy', title: 'Policy, the bodies behind it, and what is new', n: '26', blocks: [{ k: 'h', html: 'Policy levers in place' }, { k: 'list', items: D.IN_LEVERS }, { k: 'h', html: 'Space policy associations and bodies in India' }, { k: 'table', html: true, head: ['Body', 'Type', 'Who leads, who is in it', 'What it pushes for', 'Website'], rows: D.BODIES.map((b) => [...b.slice(0, 4).map(esc), link(b[4], 'Visit')]) }, { k: 'h', html: 'New from their websites (scanned 23 Nov 2026)' }, { k: 'list', items: D.IN_NEWS }] },
      { id: 'imports', title: 'What India must import, and from where', n: '11', blocks: [{ k: 'table', head: ['Category', 'Items', 'Typical sources', 'India’s position'], rows: D.IMPORTS }, { k: 'note', html: note('Compiled from') }] },
      { id: 'capital', title: 'Capital needed, by category', n: '7, and benchmarks', blocks: [{ k: 'table', ...D.IN_CAPITAL, html: true }, { k: 'note', html: note('Ranges are') }] },
    ],
  },
  {
    id: 'business', tab: 'Accounting and people', h: 'Accounting for a rocket <em>company</em>', tone: 'mist', ground: ['#dae4f3', '#e4ebf4'],
    lead: D.ACC_LEAD,
    body: (col) => { const b = board(col, 'sr-b-firm'); example(b, 7); win(b, 5, 'books'); win(b, 4, 'crew'); people(b, 8); },
    papers: [
      { id: 'treatment', title: 'How each item is treated, Ind AS and US GAAP', n: '10 items', blocks: [{ k: 'table', ...D.ACC, html: true }] },
      { id: 'tax', title: 'Tax and incentives in India', n: 'Check with an advisor', blocks: [{ k: 'points', items: D.TAX }] },
      { id: 'example', title: 'The worked example, in full', n: 'Illustrative', blocks: [{ k: 'lead', html: D.EXAMPLE.text }, { k: 'points', items: D.EXAMPLE.list }] },
      { id: 'people', title: 'Headcount, hierarchy and expertise', blocks: [{ k: 'bars', title: 'Typical headcount mix (development phase)', rows: D.B_HR, fmt: (v) => `${v}%`, note: note('Illustrative; production') }, { k: 'h', html: 'Hierarchy that works' }, { k: 'points', items: D.HIER }, { k: 'h', html: 'Expertise required' }, { k: 'list', items: D.EXPERT }] },
      { id: 'culture', title: 'Culture: bureaucratic or free-flowing?', n: '6 organisations', blocks: [{ k: 'lead', html: D.CULTURE }, { k: 'table', ...D.ORGS, html: true }] },
      { id: 'playbook', title: 'The HR playbook for an Indian launch company', n: '6 steps', blocks: [{ k: 'steps', items: D.PLAYBOOK }] },
    ],
  },
  {
    id: 'learn', tab: 'For a 12-year-old', h: 'The whole thing, for a <em>12-year-old</em>', tone: 'mist', ground: ['#e7edf4', '#ecf0f3'],
    body: leaves,
    papers: [
      { id: 'voices', title: 'Voices worth following', n: `${D.PEOPLE.length}`, blocks: [{ k: 'mount', fn: voices }] },
      { id: 'books', title: 'Best things to read', n: `${D.BOOKS.length}`, blocks: [{ k: 'lead', html: 'Ordered roughly from easiest to most technical. None needs PhD-level maths; Sutton is the one true textbook.' }, { k: 'list', items: books }] },
      { id: 'letters', title: 'Newsletters and Substacks', n: `${D.LETTERS.length}`, blocks: [{ k: 'list', items: D.LETTERS.map((s) => [link(s[2], s[0]), esc(s[3]), esc(s[1])]) }] },
      { id: 'linkedin', title: 'On LinkedIn: who and what to follow', n: `${D.LINKEDIN.length}`, blocks: [{ k: 'lead', html: 'LinkedIn requires sign-in, so these open LinkedIn’s own search for each name or company; pick the verified profile. Indian founders and agencies post milestones there first.' }, { k: 'list', items: D.LINKEDIN.map((l) => [link(LS(l[0]), l[0]), esc(l[1])]) }] },
    ],
  },
  {
    id: 'sources', tab: 'Sources', h: 'Building a rocket company? <em>Talk to us.</em>', tone: 'mist', ground: ['#eef1f3', '#f2f3ef'],
    body: (col) => col.append(el('p', 'sr-ways', '<a class="btn btn-solid" href="#contact" data-soon>Start a conversation</a><a class="btn btn-line" href="#deck" data-soon>Share your pitch deck</a>')),
    papers: [{ id: 'all', title: 'Sources for the figures', n: `${D.SOURCES.length}`, blocks: [{ k: 'note', html: D.SRC_NOTE }, { k: 'mount', cls: 'sr-src', fn: (h) => { h.innerHTML = `<ol>${D.SOURCES.map((s) => `<li>${link(s[1], s[0])}</li>`).join('')}</ol>`; } }] }],
    after: (col) => col.append(el('p', 'sa-p-note sr-srcnote', D.SRC_NOTE), el('a', 'sr-back', 'All sectors')),
  },
];

// ---------------------------------------------------------------- where the rocket is, from the top of the night to its pad
const REST = { x: 0.76, y: 0.5, k: 1, fy: 12, tilt: 0, lean: 0, spin: 0, sep: 0, cut: 0, fill: 1, fill2: 1, fins: 0, legs: 0, burn: 0, burn2: 0, soot: 0, alt: 26, pad: 0, mist: 0, tags: 0 };
const ease = (t) => { const c = clamp(t); return c * c * (3 - 2 * c); };
// the five ways the client's model could be looked at, and what each does
const shown = (time, big) => {
  const t = state.page?.reduced ? 9 : time - state.since, p = { ...REST, ...big, tags: 1 };
  if (state.mode === 'cut') return { ...p, cut: 1, spin: 0.785 };
  if (state.mode === 'fire') return { ...p, burn: 1, fy: p.fy - 2.4 };
  if (state.mode === 'stage') { const u = ease((t - 0.7) / 4.6); return { ...p, sep: u * 0.62, burn: t < 0.5 ? 0.8 : 0, burn2: t > 1.5 ? 1 : 0, tilt: 9, fy: p.fy + 1.5 }; }
  if (state.mode === 'land') { const u = clamp(t / 4.2), d = 1 - u; return { ...p, sep: 1, fins: ease(t / 0.9), alt: 13 * d * d, legs: ease((t - 2.1) / 1.4), burn: u < 0.99 ? 0.8 : 0, pad: 1, fy: big.k < 0.6 ? 8 : 5.2, y: big.k < 0.6 ? big.y : 0.62, soot: 0.35 }; }
  return p;
};
const anchors = (phone) => {
  if (phone) {
    // (the openings are whole bands of the screen here and it is shown in them alone (js/sector-atlas.js, the bands). It goes up the
    // screen with each opening, a little slower than the page, as something further off would; by: 1 is the page's own pace)
    const M = { ...REST, x: 0, y: 0.5 }, B = { ...M, sep: 1, soot: 1, fins: 1, mist: 1 };
    const past = (name, pose, by = 0.62) => [1.25, 0.5, -0.25].map((q) => { const at = (p) => ({ ...p, y: p.y + (q - 0.5) * by }); return { win: name, seat: q, pose: typeof pose === 'function' ? (t) => at(pose(t)) : at(pose) }; });
    return [
      { ch: 'open', at: 0, pose: { ...REST, x: 0.62, y: 0.36, k: 1.22, fy: 19.6, tilt: 15 } },
      { ch: 'numbers', at: 0, seat: 0.4, pose: { ...REST, x: 0.8, y: -0.7, k: 1.22, fy: 16, tilt: 15, burn: 1, spin: 0.3 } },
      ...past('climb', { ...M, y: 0.44, k: 1.25, fy: 5.4, tilt: 13, burn: 1, spin: 0.45 }),
      ...past('orbit', { ...M, y: 0.46, k: 0.54, fy: 10.6, tilt: 9, burn: 1, spin: 1.05 }),
      ...past('show', (t) => ({ ...shown(t, { x: 0, y: 0.5, k: 0.52, fy: 12.4 }), y: 0.5, tags: 0 }), 1),
      ...past('tank', () => ({ ...M, k: 0.86, fy: 7.4, cut: 1, spin: 0.785, fill: 1 - 1 / state.ratio, fill2: 1 }), 1),
      ...past('parts', { ...M, k: 0.92, fy: 8.2, spin: 0.95, fins: 0.45 }, 0.8),
      ...past('tumble2', { ...M, k: 0.98, sep: 1, tilt: 34, lean: -26, fy: 7, spin: 1.7, soot: 0.2, mist: 0.15 }),
      ...past('engines', () => ({ ...M, y: 0.56, k: 2.7, fy: 0, lean: -64, tilt: 13, sep: 1, soot: 0.15 + 0.85 * clamp(state.flights / 34), spin: 2.2, mist: 0.25 }), 0.9),
      ...past('fins', { ...B, k: 1.35, fy: 11, lean: 14, tilt: 12, spin: 3.35 }),
      ...past('books', { ...B, k: 1.2, fy: 6.4, tilt: -10, spin: 4.2 }),
      ...past('fall', { ...B, y: 0.42, k: 0.6, fy: 6, spin: 4.7, burn: 0.8, legs: 0.3, alt: 14 }),
      { el: '.sr-back', ch: 'sources', at: 1, seat: 0.96, pose: { ...REST, x: 0.5, y: 0.8, k: 0.72, fy: 0, sep: 1, soot: 1, fins: 1, legs: 0.2, burn: 0.8, alt: 12, pad: 1, spin: 4.9, mist: 1 } },
      { ch: 'sources', at: 'end', pose: { ...REST, x: 0.5, y: 0.8, k: 0.72, fy: 0, sep: 1, soot: 1, fins: 1, legs: 1, alt: 0, pad: 1, spin: 5.2, mist: 1 } },
    ];
  }
  // (seen through the openings left in each board: x is from the middle of that opening)
  const W = { ...REST, x: 0 };
  const full = { x: 0, y: 0.52, k: 0.84, fy: 12.4 };
  return [
    { ch: 'open', at: 0, pose: { ...REST, x: 0.775, y: 0.5, k: 1.95, fy: 18.6, tilt: 17 } },
    { win: 'climb', pose: { ...W, y: 0.4, k: 1.7, fy: 5.6, tilt: 10, burn: 1, spin: 0.35 } },
    { win: 'climb', at: 1.7, pose: { ...W, y: 0.44, k: 1.1, fy: 9, tilt: 14, burn: 1, spin: 0.6 } },
    { win: 'orbit', pose: { ...W, y: 0.44, k: 0.66, fy: 11.4, burn: 1, spin: 1.05 } },
    { win: 'show', at: 0.05, pose: (t) => shown(t, full) },
    { win: 'show', at: 1, pose: (t) => shown(t, full) },
    { win: 'tank', pose: () => ({ ...W, ...full, k: 1.25, fy: 8.4, y: 0.52, cut: 1, spin: 0.785, fill: 1 - 1 / state.ratio, fill2: 1 }) },
    { win: 'parts', pose: { ...W, ...full, k: 1.16, fy: 8.2, spin: 0.95, fins: 0.45 } },
    { win: 'tumble', at: 0.4, pose: { ...W, y: 0.62, k: 0.98, sep: 0.62, burn2: 1, tilt: 12, fy: 10.4, spin: 1.2, soot: 0.12, mist: 0.1 } },
    { win: 'tumble', at: 1.05, pose: { ...W, y: 0.6, k: 1.4, sep: 1, tilt: 24, lean: -30, fy: 6, spin: 1.7, soot: 0.2, mist: 0.15 } },
    { win: 'engines', pose: () => ({ ...W, y: 0.53, k: 3.5, fy: 0, lean: -64, tilt: 13, sep: 1, soot: 0.15 + 0.85 * clamp(state.flights / 34), spin: 2.2, mist: 0.25 }) },
    { ch: 'india', at: 0.0, pose: { ...REST, x: 0.78, y: 0.34, k: 1.5, fy: 4, lean: -12, tilt: 12, sep: 1, burn: 1, soot: 0.7, fins: 0.5, spin: 2.8, mist: 0.55 } },
    { win: 'fins', pose: { ...W, y: 0.46, k: 1.9, fy: 12, lean: 14, tilt: 7, sep: 1, soot: 0.9, fins: 1, spin: 3.35, mist: 0.9 } },
    { win: 'fins2', pose: { ...W, y: 0.5, k: 1.7, fy: 5, lean: 8, tilt: 5, sep: 1, soot: 0.95, fins: 1, spin: 3.6, mist: 1 } },
    { win: 'books', pose: { ...W, y: 0.5, k: 1.3, fy: 9.6, lean: 5, tilt: 8, sep: 1, soot: 1, fins: 1, spin: 4.1, mist: 1 } },
    { win: 'crew', pose: { ...W, y: 0.5, k: 1.5, fy: 4.4, tilt: -7, sep: 1, soot: 1, fins: 1, spin: 4.4, mist: 1 } },
    { win: 'fall', at: 0.12, pose: { ...W, y: 0.36, k: 0.98, fy: 6, tilt: 0, sep: 1, soot: 1, fins: 1, spin: 4.7, burn: 0.75, alt: 15, pad: 0.6, mist: 1 } },
    { win: 'fall', at: 0.95, pose: { ...W, y: 0.6, k: 0.98, fy: 4, sep: 1, soot: 1, fins: 1, spin: 5.1, burn: 0.8, legs: 0.5, alt: 3.4, pad: 1, mist: 1 } },
    { ch: 'sources', at: 'end', pose: { ...REST, x: 0.72, y: 0.8, k: 1.02, fy: 0, sep: 1, soot: 1, fins: 1, legs: 1, alt: 0, pad: 1, spin: 5.5, mist: 1 } },
  ];
};

// ---- the names beside the parts, on their leader lines, while the rocket is being explained
const TAGS = [
  ['Payload fairing', 2, 23.6, 1, ['ext', 'cut', 'fire', 'stage']], ['Second stage', 2, 18, 1, ['ext', 'stage']], ['Vacuum engine', 2, 15.2, 1, ['stage']], ['Liquid oxygen', 2, 18.5, 1, ['cut']], ['Kerosene', 2, 16.9, 1, ['cut']],
  ['Interstage', 1, 15.1, 1, ['ext']], ['Grid fins', 1, 13.7, -1, ['ext', 'land']], ['First stage', 1, 8, 1, ['ext', 'stage', 'fire']], ['Liquid oxygen tank', 1, 10, 1, ['cut']], ['Kerosene tank', 1, 3.6, 1, ['cut']],
  ['Nine engines', 1, -0.35, 1, ['ext', 'cut']], ['Exhaust, ~3 km/s', 1, -3.2, 1, ['fire']], ['Landing legs', 1, 1.6, 1, ['land']],
];

const main = $('main');
const canvas = $('.sa-stage canvas');
const rocket = createRocket({ canvas });
const tags = $('.sa-tags');
tags.innerHTML = TAGS.map((t) => `<span class="${t[3] < 0 ? 'is-left' : ''}">${t[0]}</span>`).join('');
const tagEls = [...tags.children];
const name = (s, page) => {
  const on = s.tags > 0.6 && !page.isPhone?.();
  TAGS.forEach((t, i) => {
    const e = tagEls[i], ok = on && t[4].includes(state.mode) && !(t[1] === 2 && s.sep > 0.98);
    e.classList.toggle('is-on', ok);
    if (!ok) return;
    const p = rocket.place(t[1], 0, t[2]), r = (t[2] > 19.6 ? 1.34 : t[0] === 'Landing legs' ? 1.4 : t[0] === 'Exhaust, ~3 km/s' ? 0.9 : 1.02) * s.k * rocket.px;
    e.style.transform = `translate(${(p.x + t[3] * (r + 6)).toFixed(1)}px, ${p.y.toFixed(1)}px)`;
  });
};

state.page = sectorPage({
  main, chapters: CHAPTERS, anchors, boot, turnable: !!rocket,
  draw: (s, time, page) => { if (!rocket) return; rocket.draw(s, time); name(s, page); },
  busy: (s, page, dt) => {
    if (!rocket) return false;
    const part = rocket.show(state.part, page.reduced ? 1 : 1 - Math.exp(-dt * 9));
    const playing = s.tags > 0.3 && page.time - state.since < 6;
    return part || playing || ((s.burn > 0.02 || s.burn2 > 0.02) && !page.reduced);
  },
});
$('.sr-back').href = 'ink-sectors.html';
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__rocket = { state, rocket, D };
