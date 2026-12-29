// The simple Sectors (ink-sectors.html; js/ink.js says what the simple site is): the founder's grid as
// an index. Every sector by family, with its note and the disciplines that decide it, each with the
// ink of what it does (unlocks, reprices, de-risks, constrains, legitimises, restructures). A box finds
// a sector by its name, its family or a discipline. Each opens its own page, which both sites share.

import { inkPage } from './ink.js';
import { ATLAS } from './atlas-data.js';
import { NOTES } from './sectors-data.js';
import { drawLoom } from './ink-loom.js';
import { dawn } from './dawn.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FORCES = ['unlocks', 'reprices', 'derisks', 'constrains', 'legitimises', 'restructures'];
const label = (f) => (ATLAS.forces[f]?.label || f).replace('-', '‑');
const knot = (f) => `<i class="iks-knot" style="--fc:var(--f-${f})"></i>`;

const { reduced, onEnter } = inkPage();

// the grid itself, drawn, above the index
drawLoom(document.querySelector('[data-loom]'), { reduced, onEnter, ratio: matchMedia('(max-aspect-ratio: 1/1)').matches ? 0.9 : 0.38 });

// what a discipline can do to a sector
$('.iks-forces').innerHTML = FORCES.map((f) => `<span title="${esc(ATLAS.forces[f]?.note || '')}">${knot(f)}${esc(label(f))}</span>`).join('');

// every link of the grid, by sector
const by = {};
ATLAS.disciplines.forEach((d) => d.links.forEach((l) => { if (!by[l.s]) by[l.s] = []; by[l.s].push({ d, f: l.f }); }));

// (26 Dec) a sector with its whole page, from the client's own atlas of it (js/sector-atlas.js): first in the list, with its
// object drawn. It stands beside the forty-eight and is not counted with them (Space tech is not in the founder's grid yet;
// whether it joins is the client's to say).
const FULL = [{ href: 'sector-rockets.html', name: 'Rocket and propulsion', under: 'Space tech, read end to end: the numbers, the history, the physics, every notable launch company, what it costs, India, accounting and people.', pic: 'assets/sectors/rocket.jpg', w: 1176, h: 200, find: 'rocket and propulsion rockets space tech launch satellites orbit spacex isro skyroot' }];
const fullRow = (f) => `<a class="iks-full" href="${f.href}" data-find="${esc(f.find)}"><span class="iks-full-name">${esc(f.name)}</span><span class="iks-full-under">${esc(f.under)}</span><img src="${f.pic}" width="${f.w}" height="${f.h}" alt=""></a>`;

const host = $('.iks-fams');
host.innerHTML = FULL.map(fullRow).join('') + Object.entries(ATLAS.families).map(([k, fam]) => {
  const ss = ATLAS.sectors.filter((s) => s.fam === k);
  const rows = ss.map((s) => {
    const ms = by[s.id] || [];
    const who = ms.map((m) => `<span>${knot(m.f)}${esc(m.d.name)} ${esc(label(m.f))} it</span>`).join('');
    const words = [s.name, fam, ...ms.map((m) => m.d.name)].join(' ').toLowerCase();
    return `<a class="iks-row" href="sectors.html#${s.id}" data-find="${esc(words)}"><span class="iks-row-name">${esc(s.name)}</span><span class="iks-row-note">${esc(NOTES[s.id]?.note || '')}</span><span class="iks-row-by">${who}</span></a>`;
  }).join('');
  // (25 Nov; the user: fold it so it is not cluttered, "whoever wants to read will open it") each family folds: its name,
  // a quiet line of the sectors in it and their count; opened, its sectors as before
  const peek = ss.map((s) => esc(s.name)).join(' · ');
  return `<section class="iks-fam" aria-label="${esc(fam)}"><header class="iks-fam-h"><h2><button class="iks-fam-t" type="button" aria-expanded="false" aria-controls="iks-${k}"><span class="iks-fam-name">${esc(fam)}</span><span class="iks-fam-peek">${peek}</span><span class="iks-fam-n">${String(ss.length).padStart(2, '0')}</span><i class="iks-fam-x" aria-hidden="true"></i></button></h2></header><div class="iks-fam-b" id="iks-${k}" inert><div class="iks-fam-in">${rows}</div></div></section>`;
}).join('') + '<p class="iks-none" hidden>No sector by that name. Try a family, or a discipline such as law.</p>';

// opening and folding: a family is open when chosen, or while a search finds something in it; Open all and Close all
const fams = $$('.iks-fam'), all = $('.iks-all');
const sync = (f) => {
  const open = f.classList.contains('is-open') || f.classList.contains('is-found');
  $('.iks-fam-t', f).setAttribute('aria-expanded', String(open));
  $('.iks-fam-b', f).inert = !open;
};
const syncAll = () => { const every = fams.every((f) => f.classList.contains('is-open')); if (all) { all.textContent = every ? 'Close all' : 'Open all'; all.setAttribute('aria-pressed', String(every)); } };
fams.forEach((f) => $('.iks-fam-t', f).addEventListener('click', () => { f.classList.toggle('is-open'); sync(f); syncAll(); }));
all?.addEventListener('click', () => { const open = !fams.every((f) => f.classList.contains('is-open')); fams.forEach((f) => { f.classList.toggle('is-open', open); sync(f); }); syncAll(); });

// finding one (the families with a match open while it is found, and fold back as they were when the box is cleared)
const find = $('.iks-find'), none = $('.iks-none');
find.addEventListener('input', () => {
  const q = find.value.trim().toLowerCase();
  let any = false;
  fams.forEach((f) => {
    let shown = 0;
    $$('.iks-row', f).forEach((r) => { const ok = !q || r.dataset.find.includes(q); r.hidden = !ok; if (ok) shown++; });
    f.hidden = !shown;
    f.classList.toggle('is-found', !!q && shown > 0);
    sync(f);
    if (shown) any = true;
  });
  $$('.iks-full').forEach((r) => { const ok = !q || r.dataset.find.includes(q); r.hidden = !ok; if (ok) any = true; });
  none.hidden = any;
});

// (22 Nov) the ground: the paper with the site's gradients, one version for everyone (js/dawn.js, css/one.css)
dawn(document.querySelector('main.one'));

// (23 Nov) the life's butterfly working the sectors was here for a day (js/life.js lifeSectors, kept; backup
// life-first-cut-2026-11-23); taken off with the rework: the user liked only the home's walk
