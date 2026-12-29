// The home page: the heroes, then (since 22 Nov) the firm under them: About and the team in their one version, the same
// as under the simple home's hero (js/firm.js; the services as the note and the team's dark room were here before, backup
// one-version-before-merge-2026-11-22). What every page shares (smooth scroll, the nav, Ink and Light) is in js/site.js;
// the Creative Corner has its own page (creative.html, js/creative-page.js).

// (29 Dec) first of all: the second About, made from the first (js/abouts.js)
import './abouts.js';
import { boot } from './site.js';
import { setupEmerge } from './emerge.js';
// (20 Nov: heroes 1 to 6 left the page, the user kept 7 and 8; their scripts are kept, unloaded, and backed up at
// heroes-before-keeping-7-and-8-2026-11-20. The metrics panel hero 1 held is js/orbit-panel.js now.)
import { setupPanel } from './orbit-panel.js';
import { setupRise } from './hero-rise.js';
import { setupAscent } from './hero-ascent.js';
import { setupOrbits } from './hero-orbits.js';
import { setupHeroes } from './heroes.js';
import { setupHeroParallax } from './hero-parallax.js';
import { inkParts } from './ink.js';
import { setupFirm } from './firm.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const ctx = boot();
const { lenis, register, setMode, savedMode, reduced, isTouch, local } = ctx;
// ?hero=n: that hero alone, straight after the way in (19 Nov; to show one as it will be once the client has chosen)
{ const only = new URLSearchParams(location.search).get('hero'); if (/^(7|8|9|1[0-8])$/.test(only || '')) document.documentElement.dataset.hero = only; }
// the way in first, so the cocoon is being spun while the rest is set up
const gated = document.documentElement.classList.contains('gate');
setupEmerge({ lenis, setMode, reduced, isTouch, local });

// the top: the wordmark
$('[data-top]')?.addEventListener('click', (e) => { e.preventDefault(); lenis.scrollTo(0, { duration: 1.4 }); });

// the metrics panel every hero opens (an orbit, a discipline or a sector)
const panel = setupPanel({ lenis, reduced });
// (26 Dec) heroes 11 to 16, orbits and particles, first on the page (js/heroes.js)
setupHeroes({ lenis, reduced, local });
// the heroes, for the client to choose from: 9, the ascent in grain (the user's combination of the other two), 10, the
// same with the camera inside the orbits, 7, the ascent, then 8, the orbits in grain, which hands over to the paper
setupRise({ lenis, reduced, isTouch, local });
setupRise({ lenis, reduced, isTouch, local, stage: $('.stage-10'), mode: 'inside' });
setupAscent({ lenis, reduced, isTouch, local });
setupOrbits({ lenis, reduced, isTouch, local });
// (24 Nov) each hero's layers at their own depths as it comes and goes (js/hero-parallax.js)
setupHeroParallax({ reduced, local });
if (local) window.__panel = panel;
register({
  name: 'heroes', commit() {}, revert() {},
  under: (y) => ($$('.hv').some((h) => { const r = h.getBoundingClientRect(); return r.top <= y && r.bottom >= y && h.dataset.paper !== 'true'; }) ? { tone: 'light' } : null),
});
// the firm under the heroes: About and the team, one version (js/firm.js); its words move as the simple pages' do (js/ink.js,
// only in that part and the coin opened from it), and a visitor arriving with one of its addresses (#about, #team) is taken there
inkParts(ctx, { scope: '.one, .coin-view' });
setupFirm(ctx);
// (22 Nov) "What's Metamorph?" in the heroes goes down to About, under them now
$$('.hn-what').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); lenis.scrollTo('#about', { duration: 1.8 }); }));
// later in the visit, the version chosen on the way in
// (the simple version has its own pages since 16 Nov, so this page is always the creative one)
if (!gated) setMode(true, { save: false });
