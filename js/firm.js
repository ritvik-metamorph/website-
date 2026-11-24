// The firm under the hero (22 Nov): About and the team, one version, under both homes' heroes (ink.html, index.html).
// The user: About, the team, Services and Sectors are not to be two versions, one each, in the simple pages' words; and
// the home is to scroll on from the hero: "after the main hero frame… about… after about us team, and then… the
// recommended sections" (the way on at the foot: Services, then Sectors, the Investor Corner, the Creative Corner).
// About no longer has a page of its own (about.html and ink-about.html send a visitor here).
//
// What is here: the ground (the paper with the site's hours through it, js/dawn.js), the team on its coins (js/team.js),
// the real founders at its head (since 22 Nov, the user: the founders in the team, not at the end of About, so the menu's
// Team shows them; the two placeholder co-founders never shown), and the way in's
// butterfly settling on each part's italic word as it comes (js/fly.js). The words and their motion are the simple
// site's (js/ink.js, js/ink-motion.js); the markup is the same in both homes: change both.

import { setupTeam } from './team.js';
import { dawn } from './dawn.js';
// (23 Nov) the life: the egg, the caterpillar, the chrysalis and the butterfly through About and the team (js/life.js), in
// place of the way in's butterfly settling on the headings (js/fly.js, kept; backup simple-pages-before-the-life-2026-11-23)
import { lifeHome } from './life.js';
// (22 Nov, the client's notes) the portfolio and the sectors on one strip, and the writeups
import { setupWork, setupWriteups } from './firm-work.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

// the founders, at the head of the team (js/team.js), struck on the same silver coins: the engraved portrait (a stand-in
// until their photographs come), the name, "Co-founder"; on the back "In his own words" (or hers) and "To come", since
// their words are theirs to give. Nothing invented about them: no disciplines, no answers, no year. (23 Nov) Their coins are
// a little worn (wear, js/coin.js): the grit behind a founder's road, the user's ask.
const FOUNDERS = [
  { slug: 'ritvik', name: 'Ritvik', role: 'Co-founder', legend: 'Co-founder', backTop: 'In his own words', before: 'To come', now: 'Co-founder of Metamorph Capital', disciplines: [], answers: [], photo: null, wear: 0.8, look: { hair: 0, tilt: -0.04, shoulders: 1.0, tone: 0.6, suit: 0.24 } },
  { slug: 'gurleen', name: 'Gurleen', role: 'Co-founder', legend: 'Co-founder', backTop: 'In her own words', before: 'To come', now: 'Co-founder of Metamorph Capital', disciplines: [], answers: [], photo: null, wear: 0.8, look: { hair: 2, tilt: 0.05, shoulders: 0.92, tone: 0.56, suit: 0.32 } },
];

export function setupFirm(ctx, { hero = null } = {}) {
  const firm = $('.one.firm');
  if (!firm) return null;
  const { reduced, isTouch, local } = ctx;

  // ---- the ground
  const ground = dawn(firm);

  // ---- the portfolio and the sectors on one strip; the writeups
  const work = setupWork({ reduced, local });
  setupWriteups();

  // ---- the team: everyone struck on a coin, in its one version
  setupTeam({ lenis: ctx.lenis, register: ctx.register, reduced, isTouch, local, one: true, founders: FOUNDERS });

  // ---- the life: an egg on the M of "Metamorph", the caterpillar walking the word and hanging on its silk through About,
  // the chrysalis through the team, the butterfly out at its end and down to the foot's wordmark (js/life.js)
  const life = lifeHome({ firm });

  const handle = { ground, life, work };
  if (local) window.__firm = handle;
  return handle;
}
