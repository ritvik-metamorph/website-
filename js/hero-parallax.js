// The heroes' parallax (24 Nov; the user: "in our hero section, can we put a parallax scroll effect, so it looks a bit
// nicer"). As a hero comes up the screen and as it leaves, its layers move at their own depths: the orbits are furthest,
// coming in and leaving at half the page's speed, so the night seems to stay behind the page a moment longer; the name and
// its sentence are nearer, leaving a little ahead of the page; the numbers and the link in the top corners nearest of all.
// Only while a hero comes or goes: through its own ascent nothing moves but the camera. ?parallax=off for the flat page.
// (The simple home's film has its own, in js/ink-motion.js.)
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// how fast each layer moves against the page: + falls behind, - goes ahead
const BACK = 0.5, WORDS = 0.16, NEAR = 0.3;

export function setupHeroParallax({ reduced, local }) {
  if (reduced || new URLSearchParams(location.search).get('parallax') === 'off') return;
  const heroes = $$('.stage-v').map((stage) => {
    const hv = stage.querySelector(':scope > .hv');
    return hv && {
      stage,
      back: $$(':scope > .hv-gl, :scope > .hv-labels, :scope > .hz-dial, :scope > .hz-discs', hv),
      words: $$(':scope > .hv-copy', hv),
      near: $$('.hn-corner, .hn-what-m, .ho-corner, .ho-raise-m', hv),
      last: '',
    };
  }).filter(Boolean);
  if (!heroes.length) return;

  const set = (els, y) => { const v = Math.abs(y) < 0.05 ? '' : `0 ${y.toFixed(1)}px`; els.forEach((el) => { if (el.style.translate !== v) el.style.translate = v; }); };
  const frame = () => {
    const vh = innerHeight;
    heroes.forEach((H) => {
      const r = H.stage.getBoundingClientRect();
      // still coming up the screen (its top below the screen's), or going off the top (its foot above the screen's)
      const enter = r.top > vh ? vh : clamp(r.top, 0, vh);
      const leave = r.bottom < 0 ? vh : clamp(vh - r.bottom, 0, vh);
      const key = `${enter.toFixed(1)} ${leave.toFixed(1)}`;
      if (key === H.last) return;
      H.last = key;
      set(H.back, (leave - enter) * BACK);
      set(H.words, -leave * WORDS);
      set(H.near, -leave * (NEAR - WORDS)); // (inside the words' block, so it adds to theirs)
    });
  };
  window.gsap.ticker.add(frame);
  frame();
  if (local) window.__parallax = { heroes, frame, BACK, WORDS, NEAR };
}
