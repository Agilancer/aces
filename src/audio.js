// ACES OF THE HOLLOW — sound. The effects are Hollowbound's own foley (foley.js: struck oak, iron, a bell,
// breath), rendered on first use; the music is the shared pack, a track at a time, faded in and out.
import { render, FOLEY, SR } from './foley.js';

let ctx = null, out = null, mVol = 1, sVol = 1, song = null, songKey = null, want = null, fadeT = null;
const BUF = new Map();
// a struck line's five cards ring up a plucked arpeggio (main.js sets each note's pitch), not a coin's chink
const ALIAS = { place: ['ui_close', 1.5, 1.15], tick: ['note', 0.38, 1], note2: ['note', 1, 1.26], burn: ['fire', 0.7, 1.2] };
const MUSIC = {
  title: ['title_frozen_hearts'], road: ['ambient_1', 'ambient_3', 'ambient_5', 'light_2'], deep: ['dark_1', 'dark_3', 'ambient_8'], camp: ['light_1', 'light_4'],
  fight: ['action_1', 'action_2', 'action_3'], boss: ['action_4', 'action_5'],
};
const level = key => (key === 'fight' || key === 'boss' ? 0.3 : 0.38) * mVol;

export function unlock() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0.9 * sVol; out.connect(ctx.destination); } catch (e) { return; } }
  if (ctx.state === 'suspended') ctx.resume();
  if (want && !song) music(want);
}
/** Music and sounds, each 0 (off) to 1 (full). */
export function setVolume(m, s) {
  mVol = Math.max(0, Math.min(1, m)); sVol = Math.max(0, Math.min(1, s));
  if (out) out.gain.value = 0.9 * sVol;
  if (song) { if (fadeT) clearInterval(fadeT.t); song.volume = level(songKey); song.muted = !mVol; }
}

export function sfx(name, o = {}) {
  if (!ctx || !sVol) return;
  let vol = o.vol || 1, rate = o.rate || 1;
  if (ALIAS[name]) { const a = ALIAS[name]; name = a[0]; vol *= a[1]; rate *= a[2]; }
  const F = FOLEY[name]; if (!F) return;
  const v = Math.floor(Math.random() * F.n), key = name + v;
  let b = BUF.get(key);
  if (!b) { const x = render(name, v); if (!x) return; b = ctx.createBuffer(1, x.length, SR); b.getChannelData(0).set(x); BUF.set(key, b); }
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b; s.playbackRate.value = rate * (0.97 + Math.random() * 0.06); g.gain.value = vol; s.connect(g); g.connect(out); s.start();
}

/** Bring a track's volume to `to` in small steps (`done` once there). */
function fade(a, to, done) {
  let v = a.volume; const step = (to - v) / 16;
  const t = setInterval(() => {
    v += step;
    if (step >= 0 ? v >= to : v <= to) { clearInterval(t); a.volume = Math.max(0, Math.min(1, to)); if (done) done(); }
    else a.volume = Math.max(0, Math.min(1, v));
  }, 60);
  return t;
}
/** Play a set of tracks (null: quiet). Keeps playing if the set is already on; the old track fades out as the new one fades in. */
export function music(key) {
  want = key;
  if (key === songKey && song) return;
  if (song) { const old = song; if (fadeT && fadeT.a === old) clearInterval(fadeT.t); fade(old, 0, () => old.pause()); song = null; }
  songKey = key;
  if (!key || !ctx) { songKey = null; return; }
  const list = MUSIC[key], a = new Audio(`assets/music/${list[Math.floor(Math.random() * list.length)]}.mp3`);
  a.loop = true; a.volume = 0; a.muted = !mVol;
  a.play().then(() => { if (song === a) fadeT = { a, t: fade(a, level(key)) }; }).catch(() => { if (song === a) { song = null; songKey = null; } });
  song = a;
}
