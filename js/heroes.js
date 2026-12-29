// The heroes of orbits and particles, 11 to 16 (26 Dec; the user: keep only orbits and particles, no butterfly; "kafi saare
// variants banade"; then "add all the variants to the homepage to show the client"). Each is a section of index.html
// (.stage-q, data-q its script) and each its own small world of grain on the graphics card, so only the one on the screen, and
// the next as it comes near, is ever made; once it is well behind you it is put away and its memory given back.
// Beside them, a row of numbers down the right edge jumps between all the heroes on the page (only while they are being
// chosen between: with ?hero=n one is alone, and there is no row).
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const FILES = {
  align: () => import('./hero-align.js'),
  ground: () => import('./hero-ground.js'), close: () => import('./hero-close.js'), signal: () => import('./hero-signal.js'),
  atlas: () => import('./hero-atlas.js'), flow: () => import('./hero-flow.js'), behind: () => import('./hero-behind.js'), woven: () => import('./hero-woven.js'),
};

export function setupHeroes({ lenis, reduced, local }) {
  const solo = !!document.documentElement.dataset.hero;
  // (alone, a hero ends in its own light, and the page under it begins in the same paper)
  if (solo && document.querySelector(`.stage-q.stage-${document.documentElement.dataset.hero}`)) document.querySelector('.one.firm').dataset.from = '#f2f3ef';
  const live = {}; if (local) window.__heroes = live;
  const sets = $$('.stage-q').filter((s) => s.offsetHeight).map((stage) => {
    const hold = stage.querySelector('.hv'), q = (s) => hold.querySelector(s), H = { stage, run: null, busy: false, wanted: false };
    H.dom = { stage, hold, gl: q('.hv-gl'), svg: q('.hq-names'), foot: q('.hq-foot'), tip: q('.hq-tip'), card: q('.hq-card'), nums: q('.hq-nums'), veil: q('.hq-veil'), reduced, solo, gone: () => !H.wanted };
    return H;
  });
  async function bring(H) {
    H.busy = true;
    try { const run = await (await FILES[H.stage.dataset.q]()).mount(H.dom); if (run && !H.wanted) run.stop(); else if (run) { H.run = run; live[H.stage.dataset.q] = run.handle; } } catch (e) { console.error(e); const h = H.dom.hold; h.classList.add('is-words', 'is-lost'); h.style.setProperty('--said', 1); $$('.hz-dial, .hz-discs, .hv-gl', h).forEach((b) => b.replaceChildren()); H.failed = true; }
    H.busy = false;
  }
  // (the heroes after these come up out of the dark too, so no edge shows between one and the next)
  const older = solo ? [] : $$('.stage-v:not(.stage-q)').map((s) => ({ s, els: $$(':scope > .hv > .hv-gl, :scope > .hv > .hv-labels', s), was: '' }));
  const look = () => {
    older.forEach((o) => { const t = o.s.getBoundingClientRect().top / innerHeight, v = t > 0.01 && t < 1.2 ? Math.max(0, 1 - t / 0.36).toFixed(2) : ''; if (v !== o.was) { o.was = v; o.els.forEach((e) => { e.style.opacity = v; }); } });
    sets.forEach((H) => {
      const r = H.stage.getBoundingClientRect(), vh = innerHeight, near = r.top < vh * 1.5 && r.bottom > -vh * 0.25, far = r.top > vh * 2 || r.bottom < -vh * 0.9;
      if (near) H.wanted = true; else if (far) H.wanted = false;
      if (H.wanted && !H.run && !H.busy && !H.failed) bring(H);
      else if (!H.wanted && H.run) { H.run.stop(); H.run = null; delete live[H.stage.dataset.q]; }
    });
  };
  window.gsap.ticker.add(look); look();

  // the row of numbers
  const all = $$('.stage-v').filter((s) => s.offsetHeight);
  if (solo || all.length < 2) return;
  const nav = document.createElement('nav'); nav.className = 'hq-jump'; nav.setAttribute('aria-label', 'The heroes to choose from');
  const links = all.map((stage) => {
    const tag = stage.querySelector('.hv-tag'), no = tag.querySelector('span').textContent.replace(/\D/g, ''), name = tag.textContent.replace(/^\s*Hero \d+\s*/, '').trim(), a = document.createElement('a');
    a.href = `#hero-${no}`; stage.id = a.hash.slice(1); a.textContent = no; a.dataset.name = name; a.setAttribute('aria-label', `Hero ${no}, ${name}`);
    a.addEventListener('click', (e) => { e.preventDefault(); lenis.scrollTo(stage, { immediate: true, force: true }); });
    nav.append(a); return a;
  });
  document.body.append(nav);
  let was = -2;
  window.gsap.ticker.add(() => {
    const i = all.findIndex((s) => { const r = s.getBoundingClientRect(); return r.top <= innerHeight * 0.5 && r.bottom > innerHeight * 0.5; });
    if (i === was) return; was = i; nav.classList.toggle('is-on', i >= 0); links.forEach((a, j) => (j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  });
  const to = all.find((s) => location.hash === `#${s.id}`); if (to) requestAnimationFrame(() => lenis.scrollTo(to, { immediate: true, force: true }));
}
