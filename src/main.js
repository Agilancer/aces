// ACES OF THE HOLLOW — the screens. Rules live in battle.js / run.js; this file only shows them and asks.
import { SUITS, HANDS, rankName, rng, reserveIds } from './cards.js';
import * as BT from './battle.js';
import { setBestiary, ITEM as ITEMS_BY, TRAITS, STYLES, CLASSES, CHAPTERS, ROAD } from './data.js';
import * as RUN from './run.js';
import { sfx, music, setVolume, unlock } from './audio.js';
import * as FX from './fx.js';
import { heroStrike, foeStrike } from './strikes.js';

const A = 'assets/', KEY = 'aces_of_the_hollow_v1';
const app = document.getElementById('app');
const $ = (s, e = app) => e.querySelector(s), $$ = (s, e = app) => [...e.querySelectorAll(s)];
const pace = () => G.turbo ? 0.02 : G.fast ? 0.35 : G.meta.brisk ? 0.55 : 1;   // ?turbo: a play-test's pace
const wait = ms => new Promise(r => setTimeout(r, ms * pace()));
const fxPace = () => { FX.FX.off = !!G.turbo; FX.FX.speed = 1 / pace(); };   // the blows' effects keep the game's pace
const ic = (id, cls = '') => `<svg class="i ${cls}"><use href="#${id}"/></svg>`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const G = { run: null, meta: { wins: 0, best: 0, music: 2, sound: 2, maxAsc: -1, asc: 0 }, B: null, node: null, sel: null, busy: false, aim: false, fast: false };
window.ACES = { G, BT, RUN, auto: () => { const B = G.B; if (B && B.turn === 0 && !G.busy && B.over < 0) act(BT.autoTurn(B), true); } };   // auto: the hero's turn on auto-play (play-tests)

// ---------------------------------------------------------------------------------------------- fit, save
function fit() {
  const w = Math.min(window.innerWidth, window.innerHeight * 0.58);
  document.documentElement.style.fontSize = (w / 39) + 'px';
}
addEventListener('resize', fit); fit();
// The run is saved whole and often: where the traveller stands (`pending.at`, the stop entered), and in a fight the fight itself
// (`pending.fight`, the battle with its dealer's state), so Continue opens exactly the screen that was left.
function save() {
  const r = G.run;
  if (r && G.B && r.pending && r.pending.at != null) r.pending.fight = { ...G.B, R: G.B.R.state() };
  try { localStorage.setItem(KEY, JSON.stringify({ run: r && !r.dead && !r.done ? r : null, meta: G.meta })); } catch (e) { /* private mode */ }
}
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) { G.meta = { ...G.meta, ...d.meta }; G.run = d.run && d.run.v === 2 ? d.run : null; } } catch (e) { /* a bad save is no save */ }
  if (G.meta.mute != null) { if (G.meta.mute) G.meta.music = G.meta.sound = 0; delete G.meta.mute; }   // an older save's one switch for all sound
}
const volumes = () => setVolume(G.meta.music / 2, G.meta.sound / 2);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });

// ---------------------------------------------------------------------------------------------- pictures
const IMG = new Map();
function image(src) {
  if (!IMG.has(src)) IMG.set(src, new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }));
  return IMG.get(src);
}
/** Draw a creature of the bestiary into a canvas, feet on the bottom edge, as large as fits. */
async function creature(cv, idx) {
  if (!cv) return;
  const a = RUN.artOf(idx), im = await image(A + a.file); if (!im) return;
  const W = cv.width = Math.round(cv.clientWidth * 2) || 200, H = cv.height = Math.round(cv.clientHeight * 2) || 200;
  const k = Math.min(W / a.w, H / a.h), g = cv.getContext('2d');
  g.imageSmoothingEnabled = k < 1;
  g.drawImage(im, a.x, a.y, a.w, a.h, Math.round((W - a.w * k) / 2), Math.round(H - a.h * k), Math.round(a.w * k), Math.round(a.h * k));
}
const heroImg = cls => `${A}sprites/select/hd/${cls}.webp`;
// The cards are pictures laid out by tools/cardkit (to_game.py): whole standard cards for the hand, and on the Slab, where a card
// is a thumbnail, the same card with a jumbo rank (board/). A Hollow card is a joker: the deck's two are the big and the little
// one (`j`); a conjured one takes either.
const CARDS = A + 'cards/', RKEY = { 11: 'j', 12: 'q', 13: 'k', 14: 'a' };
const cardKey = c => c.w ? 'joker_' + (c.j || (c.id % 2 ? 'big' : 'little')) : `${SUITS[c.s].id}_${RKEY[c.r] || c.r}`;
const cardName = c => c.w ? (c.fleeting ? 'A conjured Hollow card: wild' : `The ${c.j === 'little' ? 'little' : 'big'} joker: a Hollow card, wild`) : `${rankName(c.r)} of ${SUITS[c.s].name}`;
const cardHTML = (c, cls = '', board = false, style = '') =>
  `<div class="card ${c.w ? 'w' : 's' + c.s} ${board ? 'bd' : ''} ${cls}" data-id="${c.id}" role="img" aria-label="${cardName(c)}" style="background-image:url(${CARDS}${board ? 'board/' : ''}${cardKey(c)}.webp);${style}"></div>`;
const BACK = '<div class="card back" role="img" aria-label="a card, face down"></div>';
function preloadCards() {
  for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) for (const b of [0, 1]) new Image().src = `${CARDS}${b ? 'board/' : ''}${cardKey({ s, r })}.webp`;
  for (const k of ['joker_big', 'joker_little', 'board/joker_big', 'board/joker_little', 'back']) new Image().src = `${CARDS}${k}.webp`;
}
const bar = (hp, max, cls = '') => `<div class="bar ${cls}"><i class="lag" style="transform:scaleX(${hp / max})"></i><i class="fill" style="transform:scaleX(${hp / max})"></i><b>${hp} / ${max}</b></div>`;
function setBar(el, hp, max) { if (!el) return; const f = `scaleX(${Math.max(0, hp / max)})`; $('.lag', el).style.transform = f; $('.fill', el).style.transform = f; $('b', el).textContent = `${hp} / ${max}`; }

function show(html, cls) { FX.unmount(); app.innerHTML = `<div class="scr ${cls}">${html}</div>`; }
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; app.appendChild(d); setTimeout(() => d.remove(), 1900); }
function modal(title, body, buttons, grand = true) {
  return new Promise(res => {
    const v = document.createElement('div'); v.className = 'veil';
    v.innerHTML = `<div class="modal panel ${grand ? 'grand' : ''}">${title ? `<h2>${title}</h2><div class="rule"></div>` : ''}<div class="body">${body}</div><div class="foot">${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}">${b.t}</button>`).join('')}</div></div>`;
    app.appendChild(v); sfx('ui_open');
    v.addEventListener('click', e => {
      const b = e.target.closest('[data-i]'), p = e.target.closest('[data-pick]');
      if (p) { v.remove(); sfx('ui_click'); res(p.dataset.pick); }
      else if (b) { v.remove(); sfx('ui_click'); res(buttons[+b.dataset.i].v); }
    });
  });
}

// ---------------------------------------------------------------------------------------------- title
function title() {
  G.B = null; music('title');                 // a fight left for the title stays in the save, and stops playing here
  const fan = [0, 1, -1, 2, 3].map((x, i) => cardHTML(x < 0 ? { id: 1, w: true, j: 'big' } : { id: 0, r: 14, s: x }, '', false, `transform:rotate(${(i - 2) * 17}deg);animation-delay:${i * 70}ms`)).join('');
  show(`<div class="town"></div>
    <h1><img class="logo" src="${A}ui/title.webp" alt="Velscour: Aces of the Hollow"></h1>
    <div class="fan">${fan}</div>
    <div class="menu">
      ${G.run ? `<button class="btn big primary" data-a="cont">Continue</button>` : ''}
      <button class="btn big ${G.run ? '' : 'primary'}" data-a="new">New Journey</button>
      <button class="btn" data-a="how">How to Play</button>
    </div>
    <div class="foot">${G.meta.wins ? `Thrones taken: ${G.meta.wins}${G.meta.maxAsc > 0 ? ` (${RUN.ASCENSIONS[G.meta.maxAsc].name})` : ''} · ` : ''}${G.meta.best ? `Furthest: ${esc(G.meta.bestName || '')}` : 'A game of the Velscour deck'}</div>`, 'title');
  app.firstChild.onclick = async e => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    unlock(); sfx('ui_click');
    if (a.dataset.a === 'cont') resume();
    else if (a.dataset.a === 'how') help();
    else if (!G.run || await modal('A new journey?', '<p>The journey you were on will be forgotten.</p>', [{ t: 'Keep it', v: 0 }, { t: 'Begin anew', v: 1, cls: 'danger' }])) pickClass();
  };
}

function help() {
  const suits = [['Rend', 'the blow lands a quarter harder for each step.'], ['Burn', 'the struck one burns at the start of its next three turns.'], ['Chill', 'the struck one\'s next blow lands a quarter lighter (half, at two steps). A Tides flush freezes a whole turn.'], ['Leech', 'you mend a quarter of the blow for each step.']];
  return modal('How to Play', `
    <p>You and your foe share one deck and one <b>Slab</b> of twenty-five stones. Each round, <b>nine cards</b> are dealt face up on the middle of it. Hands are <b>hidden</b>: you see only how many cards your foe holds, and it sees no more of yours.</p>
    <p>Cards are laid only on the <b>rim</b>. Your turn is one strike, and always <b>two cards</b>, never one: they go <b>across the Slab from each other</b>, on the two ends of a <b>row, column or long diagonal</b> through the middle, and bring it to five. The line is read as a poker hand and you strike with it: your Attack times the hand.</p>
    <table class="tbl">${HANDS.slice(1).map(h => `<tr><td>${h.name}</td><td>× ${h.mult}</td></tr>`).join('')}</table>
    <p>Cards stay where they lie, so each one also stands in the lines that cross it: the four lines along the rim fill up as you both play, and when one of your two cards finishes one, it strikes too, with the line across, once both are down. Cards that finish <b>two lines at once</b> strike with both, each half again as hard. A line that reads as nothing strikes nothing, but it is spent all the same: spoil the line your foe wanted.</p>
    <p>When the rim is full, or you both pass in a row, the Slab is swept and <b>dealt anew</b>.</p>
    <p><b>Runes.</b> Three or more cards of one suit in a struck line wake its rune (three, four, five: one, two, three steps):</p>
    ${suits.map((s, i) => `<div class="suitrow"><i class="sd"><svg style="fill:var(--c${i})"><use href="#s${i}"/></svg></i><span><b>${SUITS[i].name} (${'♠♥♦♣'[i]}) · ${s[0]}</b>: ${s[1]}</span></div>`).join('')}
    <p class="dim">A Wizard's runes wake with two cards of a suit. A rune a charm or a blade sharpens still wakes at three.</p>
    <p>The lit stones of the rim are where a card may go; what it would strike there is yours to read. A card laid first can be taken back with a tap.</p>
    <p><b>Your foe</b> has a plan of its own and a <b>skill</b> that comes round every few turns: the chips by its name say which, and when. Mind the lines along the rim: whoever lays a line's last card strikes with it.</p>
    <p>Laying cards and striking fills your <b>Resolve</b>; spend it on your calling's skill, before your strike or after it (the turn waits for you while a skill or a needed draught is ready: tap <b>End Turn</b>).
    The pill by the gold counts the cards left in the deck and the jokers you have not yet seen. <b>Redraw</b> throws your hand away for a new one and ends your turn (a Rogue plays on). <b>Jokers.</b> The deck holds two, and either of you may draw them: a joker is a <b>Hollow</b> card, <b>wild</b>, standing for whatever rank and suit serve its line best (it even counts toward a suit's rune). It is never thrown away by a Redraw. Spend it on a line worth it: on the Slab it serves whoever finishes the lines it lies in.</p>
    <p>Every fight is begun whole. Fall, and you rise at the roadside to fight that stop again; the foe keeps its bruises, but that stop earns two stars at most. Three stars on a champion or a lord bring finer spoils.</p>`, [{ t: 'Understood', v: 1, cls: 'primary' }]);
}

function pickClass() {
  let cur = 'paladin', asc = Math.min(G.meta.asc || 0, RUN.ASCENSIONS.length - 1);
  const draw = () => {
    const c = CLASSES[cur], k = BT.SKILLS[c.skill], A = RUN.ASCENSIONS[asc];
    show(`<h2>Who walks the road?</h2><div class="rule"></div>
      <div class="grid">${Object.entries(CLASSES).map(([id, x]) => `<button class="cls ${id === cur ? 'on' : ''}" data-c="${id}"><img src="${heroImg(id)}" alt=""><b>${x.name}</b></button>`).join('')}</div>
      <div class="sheet panel"><h3>${c.name}</h3>
        <div class="st"><span class="bad">${ic('i-heart')} ${c.hp} Life</span><span>${ic('s0')} ${c.atk} Attack</span></div>
        <p class="play">${c.play}</p>
        <p><b class="gold">${c.passive}.</b> ${c.ptext}</p>
        <div class="skrow">${skillIcon(cur)}<p><b class="gold">${k.name}</b> <span class="dim">(${k.cost} Resolve)</span>. ${k.text}</p></div></div>
      <div class="asc"><span class="dim">Ascension</span>${RUN.ASCENSIONS.map((x, i) => `<button class="chip ${i === asc ? 'hot on' : ''}" data-asc="${i}" aria-pressed="${i === asc}">${x.name}${i && G.meta.maxAsc >= i ? ' ★' : ''}</button>`).join('')}<p class="dim">${A.text}</p></div>
      <div class="foot"><button class="btn" data-a="back">Back</button><button class="btn primary big" data-a="go">Begin</button></div>`, 'pick');
    app.firstChild.onclick = e => {
      const c = e.target.closest('[data-c]'), a = e.target.closest('[data-a]'), x = e.target.closest('[data-asc]');
      if (c) { cur = c.dataset.c; sfx('ui_click'); draw(); }
      else if (x) { asc = +x.dataset.asc; G.meta.asc = asc; sfx('ui_click'); draw(); }
      else if (a && a.dataset.a === 'back') title();
      else if (a) { sfx('equip'); G.run = RUN.newRun(cur, '', undefined, asc); save(); road(true); }
    };
  };
  draw();
}

function resume() {
  const r = G.run, p = r.pending;
  if (p && p.spoils) return spoils(p.spoils);
  const node = p && p.at != null && r.map[p.at];
  if (!node) return road();
  if (node.foe && p.fight) return battle(node, p.fight);
  enter(node);
}

// ---------------------------------------------------------------------------------------------- the road
const STOP = { fight: ['i-fight', 'A fight'], elite: ['i-elite', 'A champion'], boss: ['i-boss', 'The lord'], camp: ['i-camp', 'Campfire', 'Whet your blade, harden yourself, or temper your armour'], shop: ['i-shop', 'Pedlar', 'Arms, charms, draughts and a forge'], shrine: ['i-shrine', 'Wayside shrine', 'A charm for the taking'] };
function topbar(where) { return `<div class="top"><span class="where">${where}</span><span class="coin"><img src="${A}ui/kit/icons/gold.webp" alt="">${G.run.gold}</span><button data-a="menu" aria-label="Menu">${ic('i-menu')}</button></div>`; }
function heroStrip() {
  const r = G.run, t = RUN.totals(r), nd = RUN.need(r);
  return `<button class="strip panel" data-a="kit"><div class="pic sock"><img src="${heroImg(r.cls)}" alt=""></div>
    <div class="info"><div class="nm">${esc(r.name)} <span class="dim" style="font-size:1.2rem">Level ${r.lvl}</span></div>
    <div class="bar xp"><i class="fill" style="transform:scaleX(${r.xp / nd})"></i><b>${r.xp} / ${nd} to level ${r.lvl + 1}</b></div>
    <div class="row"><span class="stat bad">${ic('i-heart')} ${t.max}</span><span class="stat">${ic('s0')} ${t.atk}</span>${t.armor ? `<span class="stat">${ic('i-shield')} ${t.armor}</span>` : ''}<span class="stat">${ic('i-flask')} ${r.potions}</span><span class="dim" style="margin-left:auto;font-size:1.2rem">Kit ›</span></div></div></button>`;
}
const stopNo = (r, i) => r.chapter * ROAD.length + i + 1;
const starsHTML = n => `<span class="stars">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;
/** Where the stops of a land lie on its map (fractions of the map's width and height): a road winding up from the foot of the screen. */
// a zigzag: left, middle, right, middle ... so no two stops in a row stand over one another (mirrored and shifted land by land)
const stopAt = (ch, i) => { const x = [0.2, 0.5, 0.8, 0.5][(i + ch) % 4] + 0.035 * Math.sin(i * 2.3 + ch); return [ch % 2 ? 1 - x : x, 0.93 - i / (ROAD.length - 1) * 0.83]; };
/** The land drawn under the stops: ground, woods and pools scattered clear of the road, and the road itself through every stop. */
function mapSVG(W, H, ch, chapter, seed) {
  const R = rng(seed), [c0, c1, c2, c3] = ch.land;
  const P = ROAD.map((_, i) => { const [x, y] = stopAt(chapter, i); return [x * W, y * H]; });
  const pts = [[P[0][0] + (P[0][0] < W / 2 ? -W * 0.3 : W * 0.3), H + 30], ...P, [P[P.length - 1][0], -40]];
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`; const samples = [];
  for (let i = 0; i < pts.length - 1; i++) {                     // a smooth curve through the stops (Catmull-Rom as Béziers)
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const b1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], b2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${b1[0].toFixed(1)} ${b1[1].toFixed(1)} ${b2[0].toFixed(1)} ${b2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    for (let t = 0; t <= 1; t += 0.125) { const u = 1 - t; samples.push([u * u * u * p1[0] + 3 * u * u * t * b1[0] + 3 * u * t * t * b2[0] + t * t * t * p2[0], u * u * u * p1[1] + 3 * u * u * t * b1[1] + 3 * u * t * t * b2[1] + t * t * t * p2[1]]); }
  }
  const clear = (x, y, r) => samples.every(q => Math.hypot(q[0] - x, q[1] - y) > r);
  const u = W / 39; let pools = '', woods = '';
  for (let n = 0, tries = 0; n < 3 && tries < 200; tries++) {
    const x = R() * W, y = R() * H, rx = (2.2 + R() * 2) * u, ry = rx * (0.55 + R() * 0.3);
    if (!clear(x, y, rx + 3 * u)) continue; n++;
    pools += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(rx + 0.5 * u).toFixed(1)}" ry="${(ry + 0.5 * u).toFixed(1)}" fill="${c1}" opacity=".7"/><ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="url(#pool)"/>`;
  }
  const trees = [];
  for (let tries = 0; trees.length < 150 && tries < 1500; tries++) {
    const x = R() * W, y = R() * H, r = (1 + R() * 1.3) * u;
    if (clear(x, y, r + 2.3 * u)) trees.push([x, y, r]);
  }
  trees.sort((a, b) => a[1] - b[1]);
  for (const [x, y, r] of trees) woods += `<circle cx="${x.toFixed(0)}" cy="${(y + r * 0.35).toFixed(0)}" r="${r.toFixed(1)}" fill="#000" opacity=".35"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="url(#tree)"/>`;
  return `<svg class="land" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>
    <radialGradient id="tree" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${c0}"/><stop offset=".7" stop-color="${c1}"/><stop offset="1" stop-color="#0a0d08"/></radialGradient>
    <radialGradient id="pool" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#eaffff"/><stop offset=".25" stop-color="${c3}"/><stop offset="1" stop-color="${c1}"/></radialGradient>
    <radialGradient id="ground" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="${c0}"/><stop offset="1" stop-color="${c1}"/></radialGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${seed % 97}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .22 0"/></filter></defs>
    <rect width="${W}" height="${H}" fill="url(#ground)"/><rect width="${W}" height="${H}" filter="url(#grain)"/>
    ${pools}
    <path d="${d}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="${(4.3 * u).toFixed(1)}" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="${c2}" stroke-width="${(3.4 * u).toFixed(1)}" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="${(2.3 * u).toFixed(1)}" stroke-linecap="round" stroke-dasharray="${(0.9 * u).toFixed(1)} ${(1.1 * u).toFixed(1)}"/>
    <path d="${d}" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="${(0.25 * u).toFixed(2)}" stroke-dasharray="${(1.4 * u).toFixed(1)} ${(0.9 * u).toFixed(1)}"/>
    ${woods}</svg>`;
}
/** The map of the land: one road, every stop numbered, the traveller's portrait at the stop in hand. A tapped stop is told below. */
function road(intro) {
  const r = G.run, ch = RUN.chapterOf(r), next = r.row + 1;
  music(r.chapter >= 3 ? 'deep' : 'road');
  let cur = Math.min(next, r.map.length - 1);
  const nodes = r.map.map((n, i) => {
    const [x, y] = stopAt(r.chapter, i), st = i < next ? 'past' : i === next ? 'now' : 'far', S = STOP[n.type];
    return `<button class="node ${n.type} ${st}" data-i="${i}" style="left:${(x * 100).toFixed(1)}%;top:${(y * 100).toFixed(1)}%" aria-label="Stop ${stopNo(r, i)}: ${n.foe ? esc(n.foe.name) : S[1]}">
      ${n.foe ? `<b>${stopNo(r, i)}</b>` : ic(S[0])}${n.type === 'boss' ? ic('i-boss', 'crown') : n.type === 'elite' ? ic('i-elite', 'crown') : ''}${n.stars ? starsHTML(n.stars) : ''}</button>`;
  }).join('');
  const [hx, hy] = stopAt(r.chapter, cur);
  show(`${topbar(`${['I', 'II', 'III', 'IV', 'V'][r.chapter]} · ${ch.name}`)}
    <div class="map" id="map">${nodes}<div class="here ${hx > 0.6 ? 'l' : ''}" style="left:${(hx * 100).toFixed(1)}%;top:${(hy * 100).toFixed(1)}%"><img src="${heroImg(r.cls)}" alt=""></div></div>
    <div class="about panel" id="about"></div>${heroStrip()}`, 'road');
  const map = $('#map'); map.insertAdjacentHTML('afterbegin', mapSVG(map.clientWidth, map.clientHeight, ch, r.chapter, r.seed + r.chapter * 131));
  const about = () => {
    const n = r.map[cur], f = n.foe, S = STOP[n.type], st = cur < next ? 'past' : cur === next ? 'now' : 'far';
    $$('.node').forEach(e => e.classList.toggle('on', +e.dataset.i === cur));
    const go = st === 'now' ? `<button class="btn primary" data-a="go">${f ? 'Fight' : 'Enter'}</button>` : `<span class="dim tag">${st === 'past' ? (n.stars ? starsHTML(n.stars) : 'Behind you') : 'Ahead'}</span>`;
    if (f) {
      const sy = STYLES[f.style];
      $('#about').innerHTML = `<canvas data-cr="${f.idx}"></canvas><div class="tx"><b class="${f.kind}">${stopNo(r, cur)} · ${esc(f.name)}</b>
        <span class="row"><span class="stat bad">${ic('i-heart')} ${f.hp}</span><span class="stat">${ic('s0')} ${f.atk}</span>${f.armor ? `<span class="stat">${ic('i-shield')} ${f.armor}</span>` : ''}<span class="chip hot">${sy.name}</span>${f.traits.map(t => `<span class="chip">${TRAITS[t].name}</span>`).join('')}</span>
        <span class="plan">${sy.plan}</span>
        <span class="plan dim">${f.skills.map(k => `<b>${BT.FOE_SKILLS[k].name}</b>`).join(', ')} every ${f.every} turns${n.falls ? ` · bruised ${Math.round((1 - f.max / f.max0) * 100)}%` : ''}</span></div>${go}`;
      creature($('#about canvas'), f.idx);
    } else $('#about').innerHTML = `<span class="ic">${ic(S[0])}</span><div class="tx"><b>${stopNo(r, cur)} · ${S[1]}</b><span class="plan">${S[2]}</span></div>${go}`;
  };
  about();
  app.firstChild.onclick = e => {
    const s = e.target.closest('.node'), a = e.target.closest('[data-a]');
    if (a && a.dataset.a === 'menu') return menu();
    if (a && a.dataset.a === 'kit') return kit();
    if (a && a.dataset.a === 'go') { unlock(); sfx('ui_click'); return enter(r.map[next]); }
    if (!s) return;
    const i = +s.dataset.i; unlock(); sfx('ui_click');
    if (i === cur && i === next) return enter(r.map[next]);
    cur = i; about();
  };
  if (intro && r.chapter === 0 && !G.meta.seenHelp) { G.meta.seenHelp = 1; save(); help(); }
}
function enter(node) {
  const r = G.run;
  G.node = node; G.B = null; r.pending = { at: r.map.indexOf(node) };
  if (node.foe) return battle(node);
  if (node.type === 'camp') return camp(node);
  if (node.type === 'shop') return shop(node);
  if (node.type === 'shrine') return shrine(node);
}
function leave() {
  const r = G.run; if (G.node) G.node.took = 1;
  const depth = stopNo(r, r.row + 1);
  if (depth > G.meta.best) { G.meta.best = depth; G.meta.bestName = `${RUN.chapterOf(r).name}, stop ${depth}`; }
  const how = RUN.advance(r);
  if (how === 'won') return ending(true);
  save(); road();
  if (how === 'chapter') { sfx('bell'); chapterCard(r); }
}

/** A new land: its name across the road for a moment (a tap sends it on). */
function chapterCard(r) {
  const ch = RUN.chapterOf(r), d = document.createElement('div'); d.className = 'chcard';
  d.innerHTML = `<small>Chapter ${r.chapter + 1} of ${CHAPTERS.length}</small><h2>${ch.name}</h2><div class="rule"></div><p>${ch.sub}</p>`;
  const go = () => { d.classList.add('out'); setTimeout(() => d.remove(), 450); };
  d.onclick = go; app.firstChild.appendChild(d); setTimeout(go, G.fast ? 900 : 2400);
}
const LEVEL = ['off', 'half', 'full'];   // G.meta.music / .sound: 0 off, 1 half, 2 full
async function menu() {
  const v = await modal('Aces of the Hollow', `<p class="dim" style="text-align:center">${esc(G.run.name)}, level ${G.run.lvl} · ${RUN.chapterOf(G.run).name}${G.run.asc ? ` · ${RUN.ASCENSIONS[G.run.asc].name}` : ''}</p>`, [{ t: `Music: ${LEVEL[G.meta.music]}`, v: 'music' }, { t: `Sounds: ${LEVEL[G.meta.sound]}`, v: 'sound' }, { t: G.meta.brisk ? 'Pace: brisk' : 'Pace: steady', v: 'pace' }, { t: 'Rules', v: 'how' }, { t: 'Title', v: 'title' }, { t: 'Back', v: 0, cls: 'primary' }].map(b => ({ ...b, cls: (b.cls || '') + ' sm' })));
  if (v === 'music' || v === 'sound') { G.meta[v] = (G.meta[v] + 2) % 3; volumes(); save(); sfx('ui_click'); return menu(); }
  else if (v === 'pace') { G.meta.brisk = !G.meta.brisk; save(); fxPace(); toast(G.meta.brisk ? 'Brisk: the foe plays quicker' : 'Steady: every card in its time'); }
  else if (v === 'how') help();
  else if (v === 'title') { save(); title(); }
}

const SLOT_IC = { weapon: 'slot_main', armour: 'slot_chest', charm: 'slot_neck' };
function itemIcon(it) {
  if (it.held) { const [set, w, h, x, y] = it.held; return `<i class="wic" style="background-image:url(${A}sprites/held/${set}.webp);background-size:${w / 10}em ${h / 10}em;background-position:${-x / 10}em ${-y / 10}em"></i>`; }
  return `<img src="${A}ui/kit/${it.good ? 'goods/' + it.good : 'icons/' + SLOT_IC[it.slot]}.webp" alt="" ${it.good ? 'class="good"' : ''}>`;
}
const skillIcon = cls => { const [c, r] = CLASSES[cls].icon; return `<i class="sic" style="background-image:url(${A}ui/skills/${cls}_skills.png);background-position:${c / 8 * 100}% ${r / 3 * 100}%"></i>`; };
const chest = (kind, cls = '') => `<i class="chest ${kind} ${cls}"></i>`;
function itemRow(it, right = '', extra = '') {
  return `<div class="it" ${extra}><div class="ic sock">${itemIcon(it)}</div><div class="tx"><b class="t${it.tier}">${it.name}</b>
    <span>${[it.perks.atk ? `+${it.perks.atk} Attack` : '', it.perks.hp ? `+${it.perks.hp} Life` : '', it.text].filter(Boolean).join('. ')}</span></div>${right}</div>`;
}
function kit() {
  const r = G.run, t = RUN.totals(r), c = CLASSES[r.cls], k = BT.SKILLS[c.skill];
  const row = (id, slot) => id ? itemRow(ITEMS_BY[id]) : `<div class="it empty"><div class="ic sock"><img src="${A}ui/kit/icons/${SLOT_IC[slot]}.webp" alt="" style="opacity:.3"></div><div class="tx">No ${slot}</div></div>`;
  const runeTxt = SUITS.map((s, i) => { const b = (t.perks.rune[i] || 0) + (t.perks.runeAll || 0); return b ? `${s.name} +${b}` : ''; }).filter(Boolean).join(', ');
  return modal(`${esc(r.name)}`, `
    <div class="row" style="justify-content:center;gap:1.4rem;margin:.4rem 0"><span class="stat bad">${ic('i-heart')} ${t.max} Life</span><span class="stat">${ic('s0')} ${t.atk} Attack</span>${t.armor ? `<span class="stat">${ic('i-shield')} ${t.armor}</span>` : ''}<span class="stat">Level ${r.lvl}</span></div>
    <p><b class="gold">${c.passive}.</b> ${c.ptext}</p><div class="skrow">${skillIcon(r.cls)}<p><b class="gold">${k.name}</b> <span class="dim">(${k.cost} Resolve)</span>. ${k.text}</p></div>
    ${row(r.weapon, 'weapon')}${row(r.armour, 'armour')}${[0, 1, 2].map(i => row(r.charms[i], 'charm')).join('')}
    <div class="rule"></div>
    <table class="tbl">${HANDS.slice(1).map(h => { const b = t.perks.hand[h.id] || 0; return `<tr><td>${h.name}</td><td>× ${h.mult + b}${b ? ` <span class="good">(+${b})</span>` : ''}</td></tr>`; }).join('')}</table>
    ${runeTxt ? `<p class="dim">Runes a step stronger: ${runeTxt}.</p>` : ''}`, [{ t: 'Close', v: 0, cls: 'primary' }]);
}

/** Give or sell an item; asks which charm to give up when three are worn. */
async function acquire(id) {
  const r = G.run, it = ITEMS_BY[id];
  let rep = -1;
  if (it.slot === 'charm' && r.charms.length >= 3) {
    const v = await modal('Three charms worn', `<p>Which one makes way for <b>${it.name}</b>?</p>${r.charms.map((c, i) => itemRow(ITEMS_BY[c], `<button class="btn sm" data-pick="${i}">Replace</button>`)).join('')}`, [{ t: 'Never mind', v: -1 }]);
    if (v == null || +v < 0) return false; rep = +v;
  }
  RUN.take(r, id, rep); sfx('equip'); return true;
}

function camp(node) {
  const r = G.run;
  music('camp'); save();
  show(`<div class="bg" style="background-image:url(${A}tex/${RUN.chapterOf(r).tex}.png)"></div>${topbar('Campfire')}
    <div style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 1.6rem;gap:1.2rem">
      <div class="big-ic" style="color:#f0a53a;filter:drop-shadow(0 0 2rem #f06a1a)">${ic('i-camp')}</div>
      <div class="panel" style="padding:1rem 1.4rem;text-align:center"><p>The fire is small and the dark is wide. There is time for one thing before it burns down.${r.temper ? '' : ' <span class="dim">(Armour is tempered once a journey.)</span>'}</p></div>
      <button class="btn big primary" data-a="hone">Whet the blade · +1 Attack</button>
      <button class="btn big" data-a="tough">Harden yourself · +${RUN.GRIT} Life</button>
      ${!r.temper ? `<button class="btn big" data-a="temper">Temper armour · +1 Armour</button>`
        : `<button class="btn big" data-a="brew" ${r.potions >= RUN.MAX_POTIONS ? 'disabled' : ''}>Brew a Red Draught${r.potions >= RUN.MAX_POTIONS ? ' · belt full' : ''}</button>`}
    </div>${heroStrip()}`, 'road');
  app.firstChild.onclick = e => {
    const a = e.target.closest('[data-a]'); if (!a || a.disabled) return;
    const k = a.dataset.a;
    if (k === 'kit') return kit(); if (k === 'menu') return menu();
    if (k === 'tough') { RUN.toughen(r); sfx('heal'); toast(`+${RUN.GRIT} Life`); }
    else if (k === 'temper') { RUN.temper(r); sfx('equip'); toast('+1 Armour'); }
    else if (k === 'brew') { r.potions++; sfx('potion'); toast('A Red Draught'); }
    else { RUN.hone(r); sfx('equip'); toast('+1 Attack'); }
    leave();
  };
}

function shop(node) {
  const r = G.run;
  node.stock ||= { ...RUN.shopStock(r), sold: [] };
  const s = node.stock; s.forge ??= RUN.forgeCost(r);   // (a pedlar met in an older save)
  const draw = () => {
    show(`<div class="bg" style="background-image:url(${A}tex/${RUN.chapterOf(r).tex}.png)"></div>${topbar('The Pedlar')}
      <div class="pedlar"><i class="${s.sold.length ? 'happy' : 'idle'}"></i><div class="panel say2">${s.sold.length ? 'A fine choice. It will outlive you, with luck.' : 'Steel, charms, a draught for the road. Coin first, traveller.'}</div></div>
      <div class="panel" style="flex:1;min-height:0;margin:0 1rem 0;padding:.4rem 1rem;overflow:auto">
        ${s.items.map(id => { const it = ITEMS_BY[id], p = RUN.price(it), gone = s.sold.includes(id); return itemRow(it, `<button class="btn sm ${gone ? '' : 'primary'}" data-buy="${id}" ${gone || r.gold < p ? 'disabled' : ''}>${gone ? 'Sold' : p + ' g'}</button>`, id === s.featured ? 'data-feat="1"' : ''); }).join('')}
        <div class="it"><div class="ic sock"><img src="${A}ui/kit/icons/slot_main.webp" alt=""></div><div class="tx"><b>The Forge</b><span>${s.forged ? 'The coals are spent for this visit.' : 'Once a visit: hone your blade (+1 Attack) or harden yourself (+' + RUN.GRIT + ' Life).'}</span></div>
          <span class="col">${['atk', 'hp'].map(w => `<button class="btn sm ${s.forged ? '' : 'primary'}" data-forge="${w}" ${s.forged || r.gold < s.forge ? 'disabled' : ''}>${w === 'atk' ? '+1 Atk' : '+' + RUN.GRIT + ' Life'} · ${s.forge} g</button>`).join('')}</span></div>
        <div class="it"><div class="ic sock"><img src="${A}ui/potion_red.png" alt="" class="good"></div><div class="tx"><b>Red Draught</b><span>Mends 35% of your life in a fight. You carry ${r.potions} of ${RUN.MAX_POTIONS}.</span></div><button class="btn sm primary" data-a="pot" ${r.gold < s.potion || r.potions >= RUN.MAX_POTIONS ? 'disabled' : ''}>${r.potions >= RUN.MAX_POTIONS ? 'Belt full' : s.potion + ' g'}</button></div>
      </div>
      <div style="padding:1rem 1rem 0;display:flex;gap:1rem"><button class="btn" style="flex:1" data-a="reroll" ${r.gold < RUN.rerollCost(s.rolls || 0) ? 'disabled' : ''}>Fresh wares · ${RUN.rerollCost(s.rolls || 0)} g</button><button class="btn primary" style="flex:1" data-a="leave">To the road</button></div>${heroStrip()}`, 'road');
    app.firstChild.onclick = async e => {
      const b = e.target.closest('[data-buy]'), a = e.target.closest('[data-a]'), fg = e.target.closest('[data-forge]');
      if (fg && !fg.disabled) { r.gold -= s.forge; s.forged = 1; RUN.forge(r, fg.dataset.forge); sfx('equip'); toast(fg.dataset.forge === 'atk' ? '+1 Attack' : `+${RUN.GRIT} Life`); save(); draw(); return; }
      if (b && !b.disabled) { const id = b.dataset.buy, p = RUN.price(ITEMS_BY[id]); if (await acquire(id)) { r.gold -= p; s.sold.push(id); sfx('coin'); save(); } draw(); return; }
      if (!a || a.disabled) return;
      const k = a.dataset.a;
      if (k === 'kit') return kit(); if (k === 'menu') return menu();
      if (k === 'pot') { r.gold -= s.potion; r.potions++; sfx('coin'); save(); draw(); }
      else if (k === 'reroll') { r.gold -= RUN.rerollCost(s.rolls || 0); s.rolls = (s.rolls || 0) + 1; const n = RUN.shopStock(r); s.items = n.items; s.featured = n.featured; s.sold = []; sfx('ui_open'); save(); draw(); }
      else if (k === 'leave') leave();
    };
  };
  music('camp'); save(); draw();
}

async function shrine(node) {
  const r = G.run;
  node.picks ||= RUN.offers(r, rng(r.seed + r.n++ * 31), 3, 0, ['charm']);
  save();
  const v = await modal('A wayside shrine', `${chest('open')}<p>Three offerings lie in a chest by the stone, left by travellers who did not come back for them. Take one.</p>${node.picks.map(id => itemRow(ITEMS_BY[id], `<button class="btn sm primary" data-pick="${id}">Take</button>`)).join('')}`, [{ t: 'Leave them · 20 gold instead', v: '' }]);
  if (v) { if (!(await acquire(v))) return shrine(node); } else { r.gold += 20; sfx('coin'); }
  leave();
}

// ---------------------------------------------------------------------------------------------- the fight
function battle(node, saved) {
  const r = G.run, f = node.foe;
  let B, ev = [];
  if (saved) {                                // a fight read back from the save: as it stood, the dealer where it was
    B = { ...saved, R: rng(saved.R) };
    reserveIds(Math.max(0, ...[...B.board, ...B.deck, ...B.burned, ...B.sides.flatMap(S => S.hand)].filter(c => c && c.id).map(c => c.id)));
  } else ({ B, ev } = BT.newBattle(RUN.heroSide(r), f, rng((r.seed ^ (r.n++ * 2654435761)) | 0)));
  G.node = node; G.B = B; save(); G.sel = null; G.aim = false; G.busy = true;   // (a fight resumed from a save comes here without passing `enter`)
  music(f.kind === 'boss' ? 'boss' : 'fight');
  const ch = RUN.chapterOf(r);
  show(`<div class="bg" style="background-image:url(${A}tex/${ch.tex}.png)"></div>
    ${topbar(`Stop ${stopNo(r, r.row + 1)} · Round 1`).replace('<span class="coin">', '<span class="deckc" id="deckc" role="status"></span><span class="coin">')}
    <div class="foe"><div class="art" id="fart"><canvas></canvas></div>
      <div class="info"><div class="nm ${f.kind === 'boss' ? 'boss' : ''}">${esc(f.name)}</div>
        <div class="row"><button class="chip hot" data-style="${f.style}">${STYLES[f.style].name}</button><button class="chip sk" id="fsk"></button>${f.traits.map(t => `<button class="chip" data-trait="${t}">${TRAITS[t].name}</button>`).join('')}</div>
        <div id="fbar">${bar(B.sides[1].hp, B.sides[1].max, 'fb')}</div>
        <div class="row frow"><span class="col"><span class="row"><span class="stat">${ic('s0')} ${f.atk}</span>${f.armor ? `<span class="stat">${ic('i-shield')} ${f.armor}</span>` : ''}</span><span id="fst" class="row"></span></span><span class="fhand" id="fhand"></span></div></div></div>
    <div class="mid"><div class="slab" id="slab">${Array.from({ length: 25 }, (_, i) => `<div class="cell ${BT.isRim(i) ? 'rim' : ''}" data-c="${i}"></div>`).join('')}</div></div>
    <div class="me"><div class="pic sock" id="hart"><img src="${heroImg(r.cls)}" alt=""></div>
      <div class="info"><div id="hbar">${bar(B.sides[0].hp, B.sides[0].max)}</div><div class="row"><div class="pips" id="pips"></div><span id="hst" class="row"></span></div></div>
      <div class="acts"><button class="rb" id="bskill"></button><button class="rb" id="bpot"></button></div></div>
    <div class="hand" id="hand"></div>
    <div class="bot"><button class="btn" id="bredraw">Redraw</button><span class="say" id="say"></span><button class="btn primary" id="bend">Pass</button></div>`, 'battle');
  creature($('#fart canvas'), f.idx);
  FX.mount(app.firstChild); fxPace();   // the blows' effects (fx.js), at the game's pace
  sync(true);
  app.firstChild.onclick = e => { if (Date.now() - dragged < 350) return; onTap(e); };
  dragging($('#hand'));
  (async () => {
    if (f.kind !== 'fight' && !saved) { sfx('boss_roar'); await banner(f.kind === 'boss' ? 'The Lord of the Land' : 'A Champion', f.name, 'turn foe', 1100); }
    if (saved) for (let i = 0; i < 25; i++) setCell(i, B.board[i]);
    await play(ev); if (G.B !== B) return; G.busy = false;
    if (B.over >= 0) return finish();
    sync(); if (B.turn === 1) foeTurn();
  })();
}

function setCell(i, c, cls = '') {
  const el = $(`.cell[data-c="${i}"]`); if (!el) return;
  el.classList.toggle('sealed', !!(c && c.seal));
  el.innerHTML = c && !c.seal ? cardHTML(c, cls, true) : '';
}
function statuses(S) {
  const o = [];
  if (S.st.burn) o.push(`<span class="stt burn">${ic('s1')} ${S.st.burn.d} × ${S.st.burn.t}</span>`);
  if (S.st.frozen) o.push(`<span class="stt chill">${ic('i-snow')} Frozen</span>`);
  else if (S.st.chill) o.push(`<span class="stt chill">${ic('i-snow')} −${Math.min(2, S.st.chill) * 25}%</span>`);
  if (S.st.guard) o.push(`<span class="stt guard">${ic('i-shield')} ${S.st.guard}</span>`);
  if (S.st.mark) o.push(`<span class="stt mark">${ic('i-mark')} × 2</span>`);
  return o.join('');
}
/** Bring everything but the Slab in line with the battle (the Slab is moved by the events as they play). */
function sync(deal) {
  const B = G.B; if (!B || !$('#hand')) return;
  const H = B.sides[0], F = B.sides[1], mine = B.turn === 0 && !G.busy && B.over < 0, k = BT.SKILLS[H.skill];
  setBar($('#hbar .bar'), H.hp, H.max); setBar($('#fbar .bar'), F.hp, F.max);
  $('#hst').innerHTML = statuses(H); $('#fst').innerHTML = statuses(F);
  $('#pips').innerHTML = Array.from({ length: BT.RES_MAX }, (_, i) => `<i class="${i < H.res ? 'on' : ''} ${i < k.cost ? 'need' : ''} ${i === k.cost - 1 ? 'cost' : ''}"></i>`).join('');
  $('#fhand').innerHTML = F.hand.map(() => BACK).join('');            // the foe's hand is face down: only how many
  const nx = BT.nextFoeSkill(B), fsk = $('#fsk');
  if (nx) { fsk.dataset.fsk = nx.id; fsk.classList.toggle('soon', nx.in === 1); fsk.innerHTML = `${BT.FOE_SKILLS[nx.id].name} <i>${nx.in === 1 ? 'next turn' : 'in ' + nx.in}</i>`; } else fsk.hidden = true;
  $('.top .where').textContent = `Stop ${stopNo(G.run, G.run.row + 1)} · Round ${B.deal}`;
  deckCount();
  const hand = $('#hand'), had = new Set($$('.card', hand).map(e => e.dataset.id));
  hand.className = `hand n${H.hand.length} ${mine ? '' : 'off'}`;
  hand.innerHTML = H.hand.map(c => cardHTML(c, (c.id === G.sel ? 'sel ' : '') + (deal || !had.has(String(c.id)) ? 'new' : ''))).join('');
  const bs = $('#bskill'); bs.innerHTML = `<s style="transform:scaleY(${Math.min(1, H.res / k.cost)})"></s>${skillIcon(G.run.cls)}<span>${k.name}</span><u class="res">${k.cost}</u>`; bs.disabled = !mine || !BT.canSkill(B); bs.classList.toggle('arm', G.aim); bs.classList.toggle('on', !bs.disabled);
  const bp = $('#bpot'); bp.innerHTML = `<img src="${A}ui/potion_red.png" alt=""><span>Draught</span><u>${H.potions}</u>`; bp.disabled = !mine || H.potions <= 0 || H.hp >= H.max;
  $('#bredraw').disabled = !mine || !BT.canRedraw(B);
  $('#bend').disabled = !mine; $('#bend').textContent = B.struck ? 'End Turn' : 'Pass'; $('#bend').classList.toggle('ready', mine && waits(B));
  $('#say').textContent = B.over >= 0 ? '' : G.aim ? 'Choose a card on the Slab' : mine ? (B.pend != null ? 'Now the card across the Slab' : B.strikes <= 0 ? (waits(B) ? 'Strike made: End Turn when ready' : 'Your strike is made') : !BT.hasMove(B) ? (H.hand.length < 2 ? 'A turn lays two cards: pass or redraw' : 'No pair of stones lies open: pass') : B.struck ? 'Strike again' : 'Lay two cards across the Slab') : B.turn === 1 ? `${F.name.split(' ').slice(-1)[0]} is thinking…` : '';
  hints();
  coach(mine);
}
/** The shared deck as the hero can know it: the cards left in it, and the two jokers less those seen (on the Slab, swept, in
 *  the hero's hand, or seen going into the foe's): a joker the foe drew unseen still counts as unseen. */
function deckCount() {
  const B = G.B, el = $('#deckc'); if (!B || !el) return;
  const F = B.sides[1], seen = new Set(F.shown || []);
  const jk = B.deck.filter(c => c.w && !c.fleeting).length + F.hand.filter(c => c.w && !c.fleeting && !seen.has(c.id)).length;
  el.innerHTML = `<i class="cb"></i>${B.deck.length}<span class="jk ${jk ? 'on' : ''}">★ ${jk}</span>`;
  el.setAttribute('aria-label', `${B.deck.length} cards in the deck; ${jk} joker${jk === 1 ? '' : 's'} not yet seen`);
  el.title = el.getAttribute('aria-label');
}
/** After the strike, does the turn wait for the hero? Only while a skill is ready, or a draught with life low enough to want it. */
const waits = B => B.over < 0 && B.turn === 0 && (BT.canSkill(B) || (B.sides[0].potions > 0 && B.sides[0].hp < B.sides[0].max * 0.5));
/** A traveller's first fights come with a word at the right moment, each said once (G.meta.tips): [id, when, done, text]. */
const TIPS = [
  ['lay', B => true, B => B.laid > 0, 'Nine cards lie in the middle of the Slab. Every turn you lay two cards on the rim, across from each other: on the two ends of a row, column or diagonal through the middle, to bring it to five, and you strike with the hand it makes. Tap a card in your hand, then a lit stone.'],
  ['undo', B => B.pend != null, B => B.pend == null, 'Now lay the second card on the far end of that line. Changed your mind? Tap the first card to take it back.'],
  ['foe', B => B.round >= 2, B => B.turn !== 0, 'Your foe\'s hand lies face down beside its name. Every card you lay also stands in a line along the rim, and whoever lays a line\'s last card strikes with it: see what yours would leave it.'],
  ['fsk', B => { const n = BT.nextFoeSkill(B); return n && n.in === 1; }, B => B.turn !== 0, B => `Its skill comes on its next turn: ${BT.FOE_SKILLS[BT.nextFoeSkill(B).id].name}. Tap the chip by its name to read what it does.`],
  ['skill', B => BT.canSkill(B), B => !BT.canSkill(B), B => `${BT.SKILLS[B.sides[0].skill].name} is ready: tap it to spend your Resolve.`],
  ['joker', B => B.sides[0].hand.some(c => c.w), B => !B.sides[0].hand.some(c => c.w), 'A joker is wild. Hold it for a line it lifts two steps, like three of a kind to four. Laid, it serves either of you.'],
];
let tipOn = null;
function coach(mine) {
  const B = G.B, seen = G.meta.tips ||= {};
  if (tipOn && (!tipOn.el.isConnected || (tipOn.done && tipOn.done(B)))) { tipOn.el.remove(); tipOn = null; }
  if (tipOn || !mine) return;
  const t = TIPS.find(([id, when]) => !seen[id] && when(B)); if (!t) return;
  seen[t[0]] = 1; save();
  const el = document.createElement('div'); el.className = 'tip' + (t[0] === 'skill' ? ' top' : ''); el.innerHTML = `<b>A word</b>${typeof t[3] === 'function' ? t[3](B) : t[3]}`;
  const off = () => { el.remove(); if (tipOn && tipOn.el === el) tipOn = null; };
  el.onclick = off;
  app.firstChild.appendChild(el); tipOn = { el, done: t[2] };
  setTimeout(() => { if (tipOn && tipOn.el === el) { el.classList.add('out'); setTimeout(off, 400); } }, 9000);
}
/** Mark the stones a card may be laid on now. What a card would strike there is for the player to read off the Slab: nothing is foretold. */
function hints() {
  const B = G.B, mine = B.turn === 0 && !G.busy && B.over < 0;
  $$('.cell').forEach(el => {
    const i = +el.dataset.c;
    const cd = $('.card', el); if (cd) { cd.classList.toggle('pickable', G.aim && mine); cd.classList.toggle('mine', mine && B.pend === i); }
    el.classList.toggle('can', mine && !G.aim && BT.canPlace(B, i));
  });
}
/** A hand card can also be dragged onto a stone (a tap on the card, then on the stone, does the same). */
let dragged = 0;
function dragging(hand) {
  let d = null;
  hand.addEventListener('pointerdown', e => {
    const c = e.target.closest('.card'), B = G.B; if (!c || G.busy || B.turn !== 0 || B.over >= 0 || B.left <= 0) return;
    d = { id: +c.dataset.id, x: e.clientX, y: e.clientY, ghost: null, pid: e.pointerId };
  });
  const move = e => {
    if (!d || e.pointerId !== d.pid) return;
    if (!d.ghost) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) return;
      const src = $(`#hand .card[data-id="${d.id}"]`); if (!src) { d = null; return; }
      const fs = getComputedStyle(src).fontSize;
      d.ghost = src.cloneNode(true); d.ghost.className = d.ghost.className.replace('sel', '').replace('new', '') + ' ghost';
      d.ghost.style.fontSize = fs; app.appendChild(d.ghost);
      G.sel = d.id; G.aim = false; sync();
    }
    const r = app.getBoundingClientRect();
    d.ghost.style.left = (e.clientX - r.left) + 'px'; d.ghost.style.top = (e.clientY - r.top) + 'px';
    e.preventDefault();
  };
  const up = e => {
    if (!d || e.pointerId !== d.pid) return;
    const g = d.ghost, id = d.id; d = null; if (!g) return;
    g.remove(); dragged = Date.now();
    const el = document.elementFromPoint(e.clientX, e.clientY), cell = el && el.closest('.cell'), B = G.B;
    if (cell && !G.busy && BT.canPlace(B, +cell.dataset.c)) { G.sel = null; act(BT.place(B, id, +cell.dataset.c)); } else { G.sel = null; sync(); }
  };
  const scr = app.firstChild;
  scr.addEventListener('pointermove', move); scr.addEventListener('pointerup', up); scr.addEventListener('pointercancel', up);
}

async function onTap(e) {
  const B = G.B, t = e.target;
  const tr = t.closest('[data-trait]'); if (tr) return toast(TRAITS[tr.dataset.trait].text);
  const sy = t.closest('[data-style]'); if (sy) return note(STYLES[sy.dataset.style].name, STYLES[sy.dataset.style].plan);
  const fk = t.closest('[data-fsk]'); if (fk) { const S = B.sides[1]; return note('Its skills', S.skills.map(k => `<b>${BT.FOE_SKILLS[k].name}.</b> ${BT.FOE_SKILLS[k].text}`).join('<br>') + `<br><span class="dim">One every ${S.every} turns${S.skills.length > 1 ? ', in that order' : ''}.</span>`); }
  if (t.closest('[data-a="menu"]')) return menu();
  if (G.busy || B.over >= 0 || B.turn !== 0) return;
  unlock();
  const hc = t.closest('#hand .card'), cell = t.closest('.cell');
  if (hc) { G.aim = false; const id = +hc.dataset.id; G.sel = G.sel === id ? null : id; sfx('ui_click'); return sync(); }
  if (cell) {
    const i = +cell.dataset.c;
    if (G.aim) { if (!BT.isCard(B.board[i])) { G.aim = false; return sync(); } G.aim = false; return act(BT.useSkill(B, i), true); }
    if (B.pend === i) { BT.takeBack(B); setCell(i, null); sfx('ui_close'); return sync(); }
    if (!BT.canPlace(B, i)) {
      if (B.board[i] == null) toast(B.strikes <= 0 || B.left <= 0 ? 'Your strike is made' : !BT.isRim(i) ? 'Cards are laid on the rim' : B.pend != null ? 'The second card goes across from the first' : B.sides[0].hand.length < 2 ? 'A turn lays two cards' : 'The stone across from it is taken');
      return;
    }
    if (G.sel == null) { if (B.sides[0].hand.length) toast('Choose a card from your hand first'); return; }
    const id = G.sel; G.sel = null;
    return act(BT.place(B, id, i));
  }
  if (t.closest('#bskill') && !$('#bskill').disabled) {
    const k = BT.SKILLS[B.sides[0].skill];
    if (k.target) { G.aim = !G.aim; G.sel = null; sfx('ui_click'); return sync(); }
    return act(BT.useSkill(B), true);
  }
  if (t.closest('#bpot') && !$('#bpot').disabled) return act(BT.usePotion(B), true);
  if (t.closest('#bredraw') && !$('#bredraw').disabled) { G.sel = null; return act(BT.redraw(B), true); }   // a quick hand plays on; else the turn has passed
  if (t.closest('#bend') && !$('#bend').disabled) { G.sel = null; return act(BT.endTurn(B), true); }
}
/** Play what a move did; then the turn passes if nothing is left to lay, and the foe answers. */
async function act(ev, stay) {
  const B = G.B; G.busy = true; sync();
  await play(ev); if (G.B !== B) return;
  // the strike is made: the turn passes by itself, unless a skill or a draught could still be wanted (then End Turn passes it)
  if (B.over < 0 && B.turn === 0 && !stay && (B.left <= 0 || B.strikes <= 0 || !B.sides[0].hand.length) && !waits(B)) { await wait(250); await play(BT.endTurn(B)); }
  if (G.B !== B) return;
  G.busy = false; save();
  if (B.over >= 0) return finish();
  sync();
  if (B.turn === 1) foeTurn();
}
async function foeTurn() {
  const B = G.B; G.busy = true; sync();
  await wait(650); if (G.B !== B) return;
  await play(BT.autoTurn(B), true); if (G.B !== B) return;
  G.busy = false; save();
  if (B.over >= 0) return finish();
  sync(); if (B.turn === 1) foeTurn();
}

/** A short word on parchment, gone at a tap (what a foe's chip means). */
function note(h, html) {
  $$('.tip.note').forEach(e => e.remove());
  const el = document.createElement('div'); el.className = 'tip note'; el.innerHTML = `<b>${h}</b>${html}`;
  el.onclick = () => el.remove(); app.firstChild.appendChild(el); setTimeout(() => el.remove(), 7000);
}
function banner(h, p, cls, ms, top = 50) {
  const d = document.createElement('div'); d.className = 'banner ' + cls; d.innerHTML = `<h2>${h}</h2>${p ? `<p>${p}</p>` : ''}`; d.style.top = top + '%';
  $('.mid').appendChild(d);
  return wait(ms).then(() => d.remove());
}
function float(where, text, cls) {
  const host = where === 1 ? $('#fart') : $('.me'); if (!host) return;
  const d = document.createElement('div'); d.className = 'float ' + cls; d.textContent = text;
  d.style.left = where === 1 ? (35 + Math.random() * 30) + '%' : (22 + Math.random() * 22) + '%'; if (where === 0) d.style.top = '-25%';
  host.appendChild(d); setTimeout(() => d.remove(), 1000);
}
function bump(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 500); }

// ---------------------------------------------------------------------------------------------- the blows' effects (fx.js, strikes.js)
const sideAt = w => w === 0 ? FX.at($('#hart'), 0.5, 0.45) : FX.at($('#fart'), 0.5, 0.58);
const cellAt = i => FX.at($(`.cell[data-c="${i}"]`));
/** The blow of a struck line, the striker's own. Resolves as it lands (never later than 1.6 s, whatever becomes of the screen). */
function blowFx(e, ev) {
  const f = G.node.foe, a = RUN.artOf(f.idx), B = G.B, them = 1 - e.w;
  // the share of the target's life this blow takes (the hurt it brings follows it in the events): it sets the blow's weight
  const hu = ev.slice(ev.indexOf(e) + 1).find(x => x.t === 'hurt' && x.w === them && x.why === 'line');
  const o = { cards: e.cells.map(cellAt), rank: e.hand.rank, suits: e.hand.suits, hit: e.hit, dmg: hu ? hu.n / B.sides[them].max : 0.1 };
  const p = e.w === 0 ? heroStrike({ ...o, cls: G.run.cls, from: sideAt(0), to: sideAt(1) })
    : foeStrike({ ...o, arch: a.arch, el: a.el, grp: a.grp, boss: f.kind === 'boss', from: sideAt(1), to: sideAt(0), panel: FX.at($('.me'), 0.3, 0.5) });
  // resolve at the moment of impact, once any hit-stop has passed, so the bar and the number land after the freeze
  return Promise.race([p.then(() => FX.sleep(0.006)), new Promise(r => setTimeout(r, 1700 * pace()))]);
}
/** A foe's skill as it comes round. */
function fskillFx(e) {
  if (!FX.live()) return;
  const [fx, fy, fw] = sideAt(1), [hx, hy] = sideAt(0), R = FX.RAMP;
  switch (e.id) {
    case 'howl': FX.aura(fx, fy, 50, '#ff4020', 0.9); FX.shockRing(fx, fy, 70, '#ff8050'); FX.shockRing(fx, fy, 100, '#ff5418', { delay: 0.15 }); FX.shake(4, 0.3); break;
    case 'onslaught': FX.aura(fx, fy, 56, '#ff3010', 1); FX.smear({ x: fx, y: fy, r: fw * 0.5, a0: -2.6, a1: 0.4, sq: 0.5, rot: 0.3, pal: FX.palOf('hostile') }); FX.smear({ x: fx, y: fy, r: fw * 0.5, a0: 0.5, a1: 3.4, sq: 0.5, rot: -0.3, pal: FX.palOf('hostile'), delay: 0.12 }); FX.shake(3, 0.25); break;
    case 'bulwark': FX.hexShield(fx, fy, 64, '#8ad0ff', 1); FX.motes(fx, fy, 10, ['#ffffff', '#c8ecff', '#8ad0ff'], 40, -20, 0.8, 1.4); break;
    case 'venom': FX.missile(fx, fy, hx, hy, { kind: 'glob', el: 'poison', dur: 0.4, arc: 50, s: 1.2, hit: () => { FX.motes(hx, hy, 12, R.toxic, 20, -30, 0.9, 1.6); FX.smoke(hx, hy, 4, ['#a8e060', '#406020'], 8, 14, 0.4); } }); break;
    case 'frost': for (let i = 0; i < 4; i++) FX.missile(fx, fy, hx + FX.rand(-14, 14), hy, { kind: 'shard', dur: 0.28, arc: FX.rand(-30, 30), delay: i * 0.05, hit: i ? null : () => FX.frostBurst(hx, hy, 1) }); break;
    case 'stack': FX.tendrils(fx, fy + 20, 1, '#9030d0', 0.9); FX.glyphs(fx, fy, 44, '#c060ff', 1); break;
    case 'filch': { const [ax, ay] = FX.at($('#hand')); FX.missile(fx, fy, ax, ay, { kind: 'dagger', color: '#b48cff', dur: 0.2, arc: 30, hit: () => { FX.sparks(ax, ay, 6, R.void); FX.missile(ax, ay, fx, fy, { kind: 'orb', el: 'arcane', dur: 0.3, arc: -30 }); } }); break; }
    case 'seal': for (const i of e.cells || []) { const [x, y, w] = cellAt(i); FX.glyphs(x, y, w / (FX.FX.u / 10) * 0.55, '#c060ff', 1.1); } break;
    case 'mend': FX.aura(fx, fy, 46, '#70e070', 0.9); FX.motes(fx, fy + 20, 16, ['#ffffff', '#d0ffd0', '#70e070', '#208020'], 40, -50, 1, 1.6); break;
    case 'drain': FX.siphon(hx, hy, fx, fy, { n: 12, dur: 0.7 }); FX.tendrils(hx, hy + 16, 0.7, '#c8101e', 0.7, 4); break;
    case 'jumble': { const [x, y] = cellAt(12); FX.vortex(x, y, 90, R.void, 0.9); FX.shake(3, 0.3); break; }
  }
}
/** The hero's skill. Resolves when it has said its piece. */
async function skillFx(e) {
  if (!FX.live()) return;
  const [hx, hy] = sideAt(0), [fx, fy] = sideAt(1);
  switch (e.id) {
    case 'heal': FX.shafts(hx, hy + 20, 140, 0.8, '#ffe7a0', 1); FX.crossFlare(hx, hy, 0.8); break;
    case 'bloodlust': FX.aura(hx, hy, 34, '#ff2a10', 0.9); FX.shake(3, 0.2); break;
    case 'exhume': FX.tendrils(hx, hy + 18, 0.8, '#9030d0', 0.9); FX.glyphs(hx, hy, 30, '#c060ff', 0.9); break;
    case 'mark': FX.glyphs(fx, fy, 50, '#ff5040', 1); FX.crossFlare(fx, fy, 0.7, '#ff7050'); break;
    case 'palm': if (e.cell != null) { const [x, y] = cellAt(e.cell), [ax, ay] = FX.at($('#hand')); FX.glyphs(x, y, 22, '#b48cff', 0.6); FX.missile(x, y, ax, ay, { kind: 'orb', el: 'arcane', dur: 0.3, arc: 20 }); } break;
    case 'immolate': if (e.cell != null) { const [x, y] = cellAt(e.cell); FX.blast(x, y, 34); await FX.sleep(0.15); await FX.missile(x, y, fx, fy, { kind: 'fireball', dur: 0.3, arc: 20, s: 1.2 }); FX.blast(fx, fy, 50); FX.shake(4, 0.2); } break;
  }
}

/** Show a list of battle events one after another. `foe`: the foe is laying (slower, so it can be followed). */
async function play(ev, foe) {
  const B = G.B, V = { hp: [null, null] };
  let bn = null;                                    // a hand's banner still up while its blow lands
  const bars = [$('#hbar .bar'), $('#fbar .bar')], art = [$('#hart'), $('#fart')];
  // the bars follow the events, not the finished battle: walk life back to where it stood before them
  const hp = [B.sides[0].hp, B.sides[1].hp];
  for (let i = ev.length - 1; i >= 0; i--) { const e = ev[i]; if (e.t === 'hurt') hp[e.w] += e.n; else if (e.t === 'heal') hp[e.w] -= e.n; }
  for (const e of ev) {
    if (!$('#slab') || G.B !== B) return;
    switch (e.t) {
      case 'turn':
        if (e.w === 1) $$('#slab .card.fresh').forEach(c => c.classList.remove('fresh'));
        if (e.w === 0 && B.over < 0) { sync(true); await banner('Your Turn', '', 'turn', 520); }
        break;
      case 'place':
        // the foe's card leaves its hand as a back, and is seen only as it lands
        if (e.w === 1) { const b = $$('#fhand .card')[e.hi]; if (b) { b.classList.add('sel'); await wait(260); b.remove(); } await wait(120); }
        else $$('#slab .card.fresh').forEach(c => c.classList.remove('fresh'));
        setCell(e.cell, e.card, e.w === 1 ? 'in fresh' : 'in'); sfx('place'); await wait(e.w === 1 ? 520 : 170);
        break;
      case 'line': {
        if (bn) { await bn; bn = null; }
        const sc = !!e.hit;
        for (let i = 0; i < 5; i++) { const c = $(`.cell[data-c="${e.cells[i]}"] .card`); if (c) c.classList.add('lit', ...(sc ? [] : ['dull'])); sfx('tick', { rate: sc ? [1, 1.125, 1.26, 1.5, 1.68][i] : 0.75 - i * 0.03 }); await wait(75); }
        if (e.w === 0 && sc) { G.run.stats.lines++; if (e.hand.rank > (G.run.stats.hand || 0)) G.run.stats.hand = e.hand.rank; }
        const runes = sc ? e.hit.lv.map((l, s) => l ? `${SUITS[s].rune}${l > 1 ? ' ' + 'I'.repeat(l) : ''}` : '').filter(Boolean) : [];
        const sub = sc ? [`× ${e.hit.mult}`, e.combo ? 'Double line' : '', e.hit.mark ? 'Doubled' : '', e.hit.chilled ? 'Chilled' : '', e.hit.capped ? 'Held back' : '', ...runes].filter(Boolean).join(' · ') : 'The line is spent for nothing';
        if (sc) sfx(e.hand.rank >= 6 ? 'chord' : e.hand.rank >= 3 ? 'note2' : 'note');
        bn = banner(e.hand.name, sub, `t${e.hand.rank} ${e.w === 1 ? 'foe' : ''}`, sc ? 620 + e.hand.rank * 40 : 420, e.k < 5 ? (e.k <= 2 ? 79 : 21) : 50);
        if (sc) {                                   // the striker's own blow crosses the Slab (strikes.js); the damage shows as it lands
          await wait(140); bump(art[e.w], e.w === 0 ? 'lunge-u' : 'lunge-d');
          if (FX.live() && !FX.FX.calm) await blowFx(e, ev); else if (FX.live()) { blowFx(e, ev); await wait(120); } else { sfx('swing'); await bn; bn = null; await wait(150); }
        } else { await bn; bn = null; }
        for (const i of e.cells) { const c = $(`.cell[data-c="${i}"] .card`); if (c) c.classList.remove('lit', 'dull'); }
        break; }
      case 'deal':
        if (e.n > 1) {
          $$('#slab .card').forEach(c => c.classList.add('gone')); sfx('burn'); await wait(430);
          for (let i = 0; i < 25; i++) setCell(i, null);
          await banner(`Round ${e.n}`, 'The Slab is dealt anew', 'turn', 800);
        }
        $('.top .where').textContent = `Stop ${stopNo(G.run, G.run.row + 1)} · Round ${e.n}`;
        for (const [i, c] of e.cells) { setCell(i, c, 'in'); sfx('place', { rate: 1.15 }); await wait(70); }
        await wait(200);
        break;
      case 'swap':
        for (const [i] of e.cells) { const c = $(`.cell[data-c="${i}"] .card`); if (c) c.classList.add('gone'); }
        await wait(380); for (const [i, c] of e.cells) setCell(i, c, 'in'); if (e.cells.some(x => x[1])) sfx('place');
        await wait(160);
        break;
      case 'back': setCell(e.cell, null); break;
      case 'unseal': setCell(e.cell, null); break;
      case 'pass': float(e.w, 'Pass', 'note'); await wait(e.w === 1 ? 650 : 250); break;
      case 'guard': float(e.w, `Guard −${e.n}`, 'note'); sfx('hit', { rate: 1.5 }); if (FX.live()) { const [x, y] = sideAt(e.w); FX.hexShield(x, y, e.w ? 60 : 40, '#8ad0ff', 0.6); } await wait(260); break;
      case 'fskill': {
        const k = BT.FOE_SKILLS[e.id];
        sfx(e.id === 'mend' ? 'holy' : e.id === 'frost' ? 'cold' : e.id === 'venom' ? 'fire' : e.id === 'howl' || e.id === 'onslaught' ? 'boss_roar' : 'shadow');
        bump(art[1], 'lunge-d'); const kb = banner(k.name, k.text, 'foe fsk', 1250, 24); await wait(250); fskillFx(e); await kb;
        if (e.id === 'seal') for (const i of e.cells) { setCell(i, { seal: 1 }); await wait(160); }
        if (e.id === 'jumble') { for (const [i] of e.cells) { const c = $(`.cell[data-c="${i}"] .card`); if (c) c.classList.add('gone'); } await wait(400); for (const [i, c] of e.cells) setCell(i, c, 'in'); sfx('place'); }
        if (e.id === 'filch' && e.card) { const c = $(`#hand .card[data-id="${e.card.id}"]`); if (c) c.classList.add('gone'); float(0, e.drew ? 'Stolen: you draw anew' : 'Stolen', 'note'); await wait(420); }
        sync(); G.busy = true; await wait(250);
        break; }
      case 'hurt':
        hp[e.w] -= e.n; setBar(bars[e.w], Math.max(0, hp[e.w]), B.sides[e.w].max);
        float(e.w, '-' + e.n, e.why === 'burn' ? 'burn' : 'dmg'); bump(art[e.w], 'shake'); bump(art[e.w], 'flash');
        if (FX.live()) { const [x, y] = sideAt(e.w); if (e.why === 'burn') { FX.burning(x, y + (e.w ? 30 : 14), e.w ? 26 : 16, 0.55); FX.embers(x, y, 6); } else if (e.why === 'thorns') FX.sparks(x, y, 8, FX.RAMP.steel); }
        if (e.why === 'burn') sfx('fire'); else if (e.why === 'thorns') sfx('hit'); else sfx(e.n >= B.sides[e.w].max * 0.25 ? 'hit_heavy' : 'hit');
        if (e.w === 0) { const v = document.createElement('div'); v.className = 'hurtv'; app.firstChild.appendChild(v); setTimeout(() => v.remove(), 500); if (navigator.vibrate) navigator.vibrate(30); }
        if (e.w === 1 && e.why === 'line') { G.run.stats.dmg += e.n; if (e.n > G.run.stats.best) G.run.stats.best = e.n; }
        await wait(e.why === 'line' ? 380 : 300);
        break;
      case 'heal': hp[e.w] += e.n; setBar(bars[e.w], hp[e.w], B.sides[e.w].max); float(e.w, '+' + e.n, 'heal'); sfx('heal'); if (FX.live()) { const [x, y] = sideAt(e.w); FX.motes(x, y + 14, 8 + Math.min(10, e.n), ['#ffffff', '#d0ffd0', '#70e070', '#208020'], e.w ? 34 : 22, -60, 0.9, 1.5); } await wait(260); break;
      case 'status': if (e.s === 'cleansed') { float(e.w, 'Cleansed', 'heal'); await wait(200); break; }
        float(e.w, { burn: 'Burning', chill: 'Chilled', frozen: 'Frozen' }[e.s], e.s === 'burn' ? 'note burn' : 'ice'); sfx(e.s === 'burn' ? 'fire' : 'cold');
        if (FX.live()) { const [x, y] = sideAt(e.w); if (e.s === 'burn') FX.burning(x, y + (e.w ? 30 : 14), e.w ? 26 : 16, 0.7); else if (e.s === 'frozen') FX.frostBurst(x, y, 1.3); else FX.flakes(x, y, 10); }
        await wait(200); break;
      case 'frozen': float(e.w, 'Frozen: turn lost', 'ice'); sfx('cold'); if (FX.live()) { const [x, y] = sideAt(e.w); FX.frostBurst(x, y, 1); } await wait(700); break;
      case 'redraw': sfx('ui_open'); if (e.w === 0) $('#hand').innerHTML = ''; await wait(250); break;
      case 'skill': float(0, BT.SKILLS[e.id].name, 'note'); sfx(e.id === 'heal' ? 'holy' : e.id === 'immolate' ? 'fire' : e.id === 'exhume' ? 'shadow' : 'buff'); await skillFx(e); await wait(350); break;
      case 'potion': sfx('potion'); await wait(150); break;
      case 'over': await wait(200); break;
    }
  }
  if (bn) await bn;
  // the events told the whole story; make sure of it
  for (let i = 0; i < 25; i++) { const c = B.board[i], el = $(`.cell[data-c="${i}"]`); if (!el) break; const has = !!$('.card', el); if (!!(c && !c.seal) !== has || el.classList.contains('sealed') !== !!(c && c.seal)) setCell(i, c); }
}

async function finish() {
  const B = G.B, r = G.run, node = G.node;
  sync();
  if (B.over === 0) {
    $('#fart').classList.add('dead'); sfx('mob_die'); music(null);
    if (FX.live()) {                              // it comes apart: a burst, its last light rising, smoke left where it stood
      const [x, y, w, h] = sideAt(1), big = G.node.foe.kind !== 'fight';
      FX.blast(x, y, big ? 80 : 50, { ramp: FX.RAMP.void, spark: FX.RAMP.void, ember: FX.RAMP.void, smokeRamp: ['#3a2a40', '#1a1420'] });
      FX.motes(x, y, big ? 40 : 22, ['#ffffff', '#ffe7a0', '#ffb050', '#a04010'], w * 0.3, -80, 1.2, 1.8); FX.smoke(x, y + h * 0.3, 8, FX.RAMP.smoke, 14, 30, 0.5);
      FX.shake(big ? 8 : 4, 0.35); if (big) FX.flash('#ffe0b0', 0.2);
    }
    await wait(900);
    const sp = RUN.winFight(r, node, B.sides[0].hp, B.sides[0].potions);
    node.took = 1; G.B = null; r.pending = { spoils: sp }; save();
    spoils(sp);
  } else {
    sfx('die'); music(null);
    if (FX.live()) { const [x, y] = sideAt(0); FX.flash('#8a0a0a', 0.3, 0.4); FX.smoke(x, y, 6, ['#3a1a1a', '#1a0a0a'], 10, 20, 0.6); FX.shake(6, 0.3); }
    await wait(900);
    RUN.fallFight(r, node, B.sides[0].potions);
    G.B = null; r.pending = null; save();
    const f = node.foe, v = await modal('You Fell', `<p style="text-align:center">${esc(f.name)} stands over you. But the road does not end here: you rise at the roadside, whole again.</p>
      <p class="dim" style="text-align:center">It keeps its bruises: ${Math.round((1 - f.max / f.max0) * 100)}% of its life is gone when you meet again. This stop now earns two stars at most.</p>`, [{ t: 'To the road', v: 0 }, { t: 'Fight again', v: 1, cls: 'primary' }]);
    if (v) enter(node); else road();
  }
}

async function spoils(sp) {
  const r = G.run;
  sfx(sp.ups.length ? 'levelup' : 'loot');
  const lines = [chest(sp.picks ? 'rareOpen' : 'open', 'pop'), `<p class="won">${starsHTML(sp.stars || 1)}</p><p style="text-align:center;font-size:1.7rem"><span class="gold">+ ${sp.gold} gold</span>${sp.potion ? ' · a Red Draught' : ''}</p>${sp.fullBelt ? `<p class="dim" style="text-align:center">Your belt holds ${RUN.MAX_POTIONS} draughts; the spare one is sold.</p>` : ''}`];
  if (sp.capped) lines.push('<p class="dim" style="text-align:center">You fell here once: two stars at most.</p>');
  for (const l of sp.ups) lines.push(`<p style="text-align:center"><b class="good">Level ${l}.</b> +6 Life${l % 2 ? ', +1 Attack' : ''}.</p>`);
  if (sp.picks && sp.picks.length && !sp.taken) {
    lines.push(`<div class="rule"></div><p>${sp.fine ? 'Three stars: the finer spoils. ' : 'Among the spoils. '}Take one:</p>`);
    lines.push(sp.picks.map(id => itemRow(ITEMS_BY[id], `<button class="btn sm primary" data-pick="${id}">Take</button>`)).join(''));
    const v = await modal('Victory', lines.join(''), [{ t: 'Take nothing', v: '' }]);
    if (v && !(await acquire(v))) return spoils(sp);
    sp.taken = 1;
  } else await modal('Victory', lines.join(''), [{ t: 'Onward', v: 1, cls: 'primary' }]);
  leave();
}

function ending(won) {
  const r = G.run, ch = RUN.chapterOf(r);
  if (won) { G.meta.wins++; G.meta.best = CHAPTERS.length * ROAD.length; G.meta.bestName = 'the Throne'; G.meta.maxAsc = Math.max(G.meta.maxAsc ?? -1, r.asc || 0); }
  save(); music(won ? 'title' : null); if (won) sfx('levelup');
  show(`<h1>${won ? 'The Table Is Yours' : 'You Fell'}</h1>
    <p class="dim" style="font-style:italic">${won ? 'The last hand lies burning on the Slab, and Castle Velscour has no lord to deal another.' : `${esc(r.name)} lies on ${ch.name}. The cards are gathered up for the next traveller.`}</p>
    <div class="panel"><table class="tbl">
      <tr><td>Calling</td><td>${CLASSES[r.cls].name}, level ${r.lvl}</td></tr>
      ${r.asc ? `<tr><td>Ascension</td><td>${RUN.ASCENSIONS[r.asc].name}</td></tr>` : ''}
      <tr><td>Reached</td><td>${won ? 'The end of the road' : `${ch.name}, stop ${r.row + 2}`}</td></tr>
      <tr><td>Foes felled</td><td>${r.stats.kills}</td></tr>
      <tr><td>Stars</td><td>${r.stats.stars} of ${r.stats.kills * 3}</td></tr>
      <tr><td>Falls</td><td>${r.stats.falls}</td></tr>
      <tr><td>Lines struck</td><td>${r.stats.lines}</td></tr>
      <tr><td>Hardest blow</td><td>${r.stats.best}</td></tr>
      ${r.stats.hand ? `<tr><td>Finest hand</td><td>${HANDS[r.stats.hand].name}</td></tr>` : ''}</table></div>
    <button class="btn big primary" data-a="again">New Journey</button><div style="height:1rem"></div><button class="btn" data-a="title">Title</button>`, 'end ' + (won ? 'won' : ''));
  G.run = null; save();
  app.firstChild.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; sfx('ui_click'); if (a.dataset.a === 'again') pickClass(); else title(); };
}

// ---------------------------------------------------------------------------------------------- start
(async () => {
  load(); volumes(); setTimeout(preloadCards, 400);
  const q = new URLSearchParams(location.search);
  G.fast = q.has('fast') || q.has('turbo'); G.turbo = q.has('turbo');
  try { setBestiary(await (await fetch(A + 'bestiary.json')).json()); }
  catch (e) { app.innerHTML = '<p style="padding:3rem;text-align:center">The bestiary would not open. Serve the repository root.</p>'; return; }
  if (q.get('cls') && CLASSES[q.get('cls')]) {                      // dev: ?cls=wizard&ch=2&row=6 starts straight on the road
    G.run = RUN.newRun(q.get('cls'), '', +q.get('seed') || 7);
    for (let i = 0; i < (+q.get('ch') || 0); i++) { G.run.row = ROAD.length - 2; RUN.advance(G.run); G.run.lvl += 2; }
    G.run.row = (+q.get('row') || 0) - 1; G.run.gold += +q.get('gold') || 0; G.run.hp = RUN.totals(G.run).max;
    return road();
  }
  title();
})();
