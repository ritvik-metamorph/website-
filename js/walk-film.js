// A featured piece that moves (22 Nov): a film in the Creative Corner, on a walk's wall and in the room when opened.
//
// The user: the featured art will not always be a still; put a placeholder video on one of the pieces in the second
// opening and see how it works, keeping to the browsers' rules ("you can't really make people watch the video
// directly"). Those rules, kept here: a film starts on its own only silent (muted, inline, never full screen by itself);
// its sound only when the visitor asks for it (a press on "Sound", or the room's own controls); it plays only while it
// is on the screen, and never on its own for a visitor who asks for less motion or to save data; where a phone refuses
// even a silent start (low-power mode), the first frame stays and a press starts it.
//
// A real film: makeFilm({ src: 'assets/corner/film/<file>.mp4', poster }), an H.264 MP4 (it plays everywhere), the
// piece's shape the film's own. Until one comes, the placeholder is drawn here in code, a loop of twelve seconds at the
// piece's shape (the tide at first light: fine engraved lines over the water, the sun rising and setting behind them),
// with a soft chord made in code for its sound; it passes through a real video element, as a file would.
import * as THREE from '../assets/vendor/three.module.min.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const LOOP = 12;

// a video element set to the rules: silent, inline, looping
export function filmElement(v = document.createElement('video')) {
  v.muted = true;
  v.defaultMuted = true;
  v.loop = true;
  v.playsInline = true;
  ['muted', 'playsinline', 'webkit-playsinline', 'loop'].forEach((a) => v.setAttribute(a, ''));
  v.preload = 'auto';
  v.crossOrigin = 'anonymous';
  return v;
}

export function makeFilm({ ratio = 16 / 9, src = null, poster = null, long = 960 } = {}) {
  const W = ratio >= 1 ? long : Math.round(long * ratio), H = ratio >= 1 ? Math.round(long / ratio) : long;
  const video = filmElement();
  const users = new Set();
  let canvas = null, cx = null, stream = null, sound = null, raf = 0, want = false, blocked = false, pending = false;
  // (it begins a little into the dawn, so its first frame, the one a refused start leaves, has light in it)
  const t0 = performance.now() - LOOP * 420;

  // ---- the placeholder: the tide at first light, drawn frame by frame
  function draw(t) {
    const ph = ((t % LOOP) / LOOP) * Math.PI * 2, k = 0.5 + 0.5 * Math.sin(ph - Math.PI / 2);
    const g = cx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mix('#070b14', '#1b2846', k * 0.6));
    g.addColorStop(0.5, mix('#1a2640', '#6c7d9f', k));
    g.addColorStop(1, mix('#0a101c', '#b9c4d6', k * 0.75));
    cx.fillStyle = g;
    cx.fillRect(0, 0, W, H);
    // the sun, behind the water's lines, rising and setting over the loop
    const r = Math.min(W, H) * 0.11, sx = W * 0.62, sy = H * (0.66 - 0.2 * k);
    const glow = cx.createRadialGradient(sx, sy, r * 0.2, sx, sy, r * 4);
    glow.addColorStop(0, `rgba(246,240,226,${0.35 + 0.35 * k})`);
    glow.addColorStop(1, 'rgba(246,240,226,0)');
    cx.fillStyle = glow;
    cx.fillRect(0, 0, W, H);
    cx.fillStyle = `rgba(250,246,236,${0.75 + 0.25 * k})`;
    cx.beginPath(); cx.arc(sx, sy, r, 0, Math.PI * 2); cx.fill();
    // the water: fine engraved lines across, closer together towards the foot, each moved by slow waves
    const N = Math.round(H / 7.5), top = H * 0.5;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), y0 = top + u ** 1.55 * (H - top) * 1.02, amp = 1.5 + u * 13;
      cx.beginPath();
      for (let x = -10; x <= W + 10; x += 8) {
        const y = y0 + amp * Math.sin(x * 0.011 * (1 + u * 0.8) + ph * 2 + i * 0.37) + amp * 0.45 * Math.sin(x * 0.029 - ph * 3 + i * 1.1);
        if (x < 0) cx.moveTo(x, y); else cx.lineTo(x, y);
      }
      cx.strokeStyle = `rgba(${Math.round(18 + 30 * (1 - k))},${Math.round(26 + 34 * (1 - k))},${Math.round(44 + 40 * (1 - k))},${0.35 + 0.5 * u})`;
      cx.lineWidth = 0.9 + u * 1.6;
      cx.stroke();
      // the light on the water's crests
      cx.strokeStyle = `rgba(246,242,232,${(0.06 + 0.3 * k) * (1 - u * 0.6)})`;
      cx.lineWidth = 0.6 + u * 0.6;
      cx.stroke();
    }
  }
  const drawing = () => want || users.size > 0;
  const loop = () => {
    raf = 0;
    if (!drawing() || !canvas) return;
    draw((performance.now() - t0) / 1000);
    raf = requestAnimationFrame(loop);
  };
  const run = () => { if (canvas && !raf && drawing()) raf = requestAnimationFrame(loop); };

  if (src) {
    video.src = src;
    if (poster) video.poster = poster;
  } else {
    canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    cx = canvas.getContext('2d');
    draw((performance.now() - t0) / 1000);
    stream = canvas.captureStream(30);
    video.srcObject = stream;
  }

  // ---- the placeholder's sound: a soft chord that swells and fades, made only once a visitor asks for sound
  function ensureSound() {
    if (src || sound) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC(), dest = ctx.createMediaStreamDestination(), master = ctx.createGain(), lp = ctx.createBiquadFilter();
    master.gain.value = 0.05;
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    master.connect(lp).connect(dest);
    [196, 246.94, 293.66, 392].forEach((f, i) => {
      const o = ctx.createOscillator(), gg = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      gg.gain.value = 0.18;
      l.frequency.value = 1 / LOOP * (i + 1);
      lg.gain.value = 0.12;
      l.connect(lg).connect(gg.gain);
      o.connect(gg).connect(master);
      o.start();
      l.start();
    });
    sound = { ctx, track: dest.stream.getAudioTracks()[0] };
    stream.addTrack(sound.track);
    // (the elements take the stream again, now with its sound)
    [video, ...users].forEach((el) => { const was = !el.paused; el.srcObject = stream; if (was) el.play().catch(() => {}); });
  }
  const onVolume = (e) => { if (!e.target.muted) { ensureSound(); sound?.ctx.resume(); } };

  // (its colour now, read from a picture four pixels square: what it throws on the room)
  const tiny = document.createElement('canvas');
  tiny.width = tiny.height = 4;
  const tx = tiny.getContext('2d', { willReadFrequently: true });
  const texture = new THREE.VideoTexture(video);
  texture.colorSpace = THREE.SRGBColorSpace;

  return {
    texture, video, ratio, file: !!src,
    get playing() { return !video.paused; },
    get blocked() { return blocked; },
    get soundOn() { return !video.muted; },
    // silent, on the screen (a refusal leaves the first frame; a press later starts it)
    play() {
      want = true;
      run();
      if (!video.paused || pending) return;
      pending = true;
      video.play().then(() => { blocked = false; }).catch(() => { blocked = true; }).finally(() => { pending = false; });
    },
    pause() {
      want = false;
      if (!video.paused) video.pause();
      if (!drawing() && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    // the sound, only from a visitor's press (this is called from it)
    sound(on) {
      if (on) ensureSound();
      video.muted = !on;
      if (sound) { if (on) sound.ctx.resume(); else sound.ctx.suspend(); }
      if (on) this.play();
    },
    // another element showing the same film (the room): silent until its own controls are used
    attach(el) {
      filmElement(el);
      if (src) el.src = src; else el.srcObject = stream;
      users.add(el);
      el.addEventListener('volumechange', onVolume);
      run();
      el.play().catch(() => {});
    },
    detach(el) {
      users.delete(el);
      el.removeEventListener('volumechange', onVolume);
      el.pause();
      el.srcObject = null;
      el.removeAttribute('src');
      if (!drawing() && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    poster() { return canvas ? canvas.toDataURL('image/jpeg', 0.82) : poster; },
    // the wall's picture of it brought up to date (each frame drawn while it plays: the browser's own frame callback
    // does not come for a film nobody sees on the page itself)
    tick() { if (!video.paused && video.readyState >= 2) texture.needsUpdate = true; },
    // its average colour now (null where it cannot be read: a film from elsewhere that does not allow it)
    sample() {
      if (!canvas && video.readyState < 2) return null;
      try {
        tx.drawImage(canvas || video, 0, 0, 4, 4);
        const d = tx.getImageData(0, 0, 4, 4).data;
        let r = 0, g = 0, b = 0;
        for (let i = 0; i < 64; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
        return [r / 4080, g / 4080, b / 4080];
      } catch (e) { return null; }
    },
    // (an average colour for the light it throws, the placeholder's dawn blue)
    avg: [0.36, 0.42, 0.55],
  };
}
