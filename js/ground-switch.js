// The ground, three ways (26 Dec 2026; js/dawn.js SETS): a small switch for the studio and the client, never a visitor's:
// it is loaded only with ?ground on the address. The user: "gradients or solid colours?" The same place on the same page,
// turned from one to the other without moving: the gradients as they are, flat colours only, or flat colours with one calm
// gradient kept for the change from night to paper. ?ground=solid and ?ground=both open on theirs.

const WAYS = [['gradients', 'Gradients'], ['solid', 'Solid'], ['both', 'Both']];

export function groundSwitch(set) {
  document.head.insertAdjacentHTML('beforeend', `<style>
    .gr-sw { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); z-index: 60; display: flex; padding: 3px; background: #0a101c; border-radius: 2px; }
    .gr-sw button { appearance: none; border: 0; margin: 0; padding: 0 16px; height: 38px; background: none; color: rgb(242 243 241 / .62); font: 500 14px/1 var(--sans); letter-spacing: -.02em; cursor: pointer; border-radius: 1px; }
    .gr-sw button:hover { color: #f2f3f1; }
    .gr-sw button[aria-pressed="true"] { background: #f2f3f1; color: #0a101c; }
    .gr-sw button:focus-visible { outline: 2px solid #abc9ff; outline-offset: 1px; }
    @media (max-aspect-ratio: 1/1) { .gr-sw { left: auto; right: 14px; bottom: 18px; transform: none; } .gr-sw button { padding: 0 11px; height: 42px; font-size: 13px; } }
  </style>`);
  const box = document.createElement('div');
  box.className = 'gr-sw';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'The ground, three ways');
  box.innerHTML = WAYS.map(([k, name]) => `<button type="button" data-k="${k}">${name}</button>`).join('');
  document.body.append(box);
  const show = (k) => { set(k); box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k))); };
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(b.dataset.k); });
  const asked = new URLSearchParams(location.search).get('ground');
  show(WAYS.some(([k]) => k === asked) ? asked : 'gradients');
}
