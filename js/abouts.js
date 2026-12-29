// Two Abouts, for the client to choose between (29 Dec 2026). The user: "both are to be added to the main website, one by the
// name About 1, one About 2… later whichever is chosen, we'll keep that and remove the other": About 1, the X-ray changing
// behind the words (js/xray.js), and About 2, the ground itself changing in pixels (js/pixels.js). The words, the layout and
// the team are the same in both, written once in the page; this file, before anything else on the page runs, makes the
// second from the first (its ids end in -2), so whatever is changed in one is changed in both.
//   ?about=1, ?about=2   that one alone, with the writeups and the end inside it, as it will be once chosen
// To keep one for good: give its number to ONLY below.
// It also does two things while they are read: seats the one team in the About on the screen (js/team.js draws real coins,
// there is one table of them), and shows a small switch that goes to the same place in the other.

// (first, the words that open are marked, so the second About has them too)
import './unfold.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

const ONLY = 0; // (0: both on the page)
const NAMES = { 1: 'The X-ray', 2: 'The pixels' };
const asked = Number((location.search.match(/[?&]about=([12])\b/) || [])[1]) || 0;
export const SOLO = asked || ONLY;

const first = $('.ab[data-ab="1"]'), rest = $('.ab-rest');
const name = (ab, n) => { ab.dataset.ab = n; const t = $('.ab-tag', ab); if (t) t.innerHTML = `<span>About ${n}</span> ${NAMES[n]}`; };
if (first && SOLO) {
  name(first, SOLO);
  $('.ab-tag', first)?.remove();
  // (alone, what is behind the words goes on behind the writeups to the end of the page)
  if (rest) { first.append(...rest.children); rest.remove(); }
} else if (first) {
  const two = first.cloneNode(true);
  name(two, 2);
  $('.team', two)?.remove();
  $$('[id]', two).forEach((e) => { e.id += '-2'; });
  ['aria-labelledby', 'aria-describedby', 'aria-controls'].forEach((a) => $$(`[${a}]`, two).forEach((e) => e.setAttribute(a, e.getAttribute(a).split(' ').map((i) => `${i}-2`).join(' '))));
  first.after(two);
}
export const ABOUTS = $$('.ab');

// ---------------------------------------------------------------- the team, seated where the reader is
export function seatTeam() {
  const seats = $$('.ab-seat'), team = $('#team');
  if (!team || seats.length < 2) return;
  let at = seats.findIndex((s) => s.contains(team));
  // (the empty seat keeps the height of the taken one, so nothing below it ever moves)
  const keep = () => { const h = seats[at].offsetHeight; seats.forEach((s, i) => { s.style.height = i === at ? '' : `${h}px`; }); };
  const off = (s) => { const r = s.getBoundingClientRect(); return Math.max(r.top - innerHeight, -r.bottom, 0); };
  const look = () => {
    const d = seats.map(off), to = d.indexOf(Math.min(...d));
    if (to === at || d[at] < innerHeight * 0.4) return;
    seats[at].style.height = `${seats[at].offsetHeight}px`;
    seats[to].append(team);
    at = to;
    keep();
    dispatchEvent(new Event('mm:ground')); // (what is behind the words looks again for where they are)
  };
  keep();
  new ResizeObserver(keep).observe(team);
  addEventListener('scroll', look, { passive: true });
  look();
}

// ---------------------------------------------------------------- the switch: the same place, in the other
export function aboutSwitch({ lenis }) {
  if (ABOUTS.length < 2) return;
  const nav = document.createElement('nav');
  let on = -2;
  nav.className = 'ab-sw';
  nav.setAttribute('aria-label', 'About us, two ways to choose between');
  const links = ABOUTS.map((ab, i) => {
    const a = document.createElement('a');
    a.href = `#${$('[data-part="about"]', ab).id}`;
    a.textContent = `About ${i + 1}`;
    a.title = NAMES[i + 1];
    a.addEventListener('click', (e) => {
      e.preventDefault();
      if (i === on || on < 0) return;
      // (the part on the middle of the screen, and how far down it: the same in the other)
      const mid = innerHeight / 2, parts = [...ABOUTS[on].children].filter((p) => p.dataset.part), k = Math.max(0, parts.findIndex((p) => p.getBoundingClientRect().bottom > mid));
      const p = parts[k].getBoundingClientRect(), f = (mid - p.top) / p.height, q = $(`[data-part="${parts[k].dataset.part}"]`, ABOUTS[i]).getBoundingClientRect();
      lenis.scrollTo(scrollY + q.top + f * q.height - mid, { immediate: true, force: true });
    });
    nav.append(a);
    return a;
  });
  document.body.append(nav);
  const look = () => {
    const mid = innerHeight / 2, i = ABOUTS.findIndex((ab) => { const r = ab.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    if (i === on) return;
    on = i;
    nav.classList.toggle('is-on', i >= 0);
    links.forEach((a, j) => { if (j === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); a.tabIndex = i < 0 ? -1 : 0; });
  };
  addEventListener('scroll', look, { passive: true });
  look();
}
