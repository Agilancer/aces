// ACES OF THE HOLLOW — the screens. Rules live in battle.js / run.js; this file only shows them and asks.
import { SUITS, HANDS, rankName, rng, reserveIds } from './cards.js';
import * as BT from './battle.js';
import { setBestiary, ITEM as ITEMS_BY, TRAITS, CLASSES, CHAPTERS, ROWS } from './data.js';
import * as RUN from './run.js';
import { sfx, music, setMute, unlock } from './audio.js';

const A = 'assets/', KEY = 'aces_of_the_hollow_v1';
const app = document.getElementById('app');
const $ = (s, e = app) => e.querySelector(s), $$ = (s, e = app) => [...e.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms * (G.fast ? 0.35 : G.meta.brisk ? 0.55 : 1)));
const ic = (id, cls = '') => `<svg class="i ${cls}"><use href="#${id}"/></svg>`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const G = { run: null, meta: { wins: 0, best: 0, mute: false }, B: null, node: null, sel: null, busy: false, aim: false, fast: false };
window.ACES = { G, BT, RUN };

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
  if (r && G.B && r.pending && r.pending.at) r.pending.fight = { ...G.B, R: G.B.R.state() };
  try { localStorage.setItem(KEY, JSON.stringify({ run: r && !r.dead && !r.done ? r : null, meta: G.meta })); } catch (e) { /* private mode */ }
}
function load() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) { G.meta = { ...G.meta, ...d.meta }; G.run = d.run && d.run.v === 1 ? d.run : null; } } catch (e) { /* a bad save is no save */ } }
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
// is a thumbnail, the same card with a jumbo rank (board/). A Hollow card is a joker, the big or the little one by its id.
const CARDS = A + 'cards/', RKEY = { 11: 'j', 12: 'q', 13: 'k', 14: 'a' };
const cardKey = c => c.w ? (c.id % 2 ? 'joker_big' : 'joker_little') : `${SUITS[c.s].id}_${RKEY[c.r] || c.r}`;
const cardName = c => c.w ? 'Joker: a Hollow card, wild' : `${rankName(c.r)} of ${SUITS[c.s].name}`;
const cardHTML = (c, cls = '', board = false, style = '') =>
  `<div class="card ${c.w ? 'w' : 's' + c.s} ${board ? 'bd' : ''} ${cls}" data-id="${c.id}" role="img" aria-label="${cardName(c)}" style="background-image:url(${CARDS}${board ? 'board/' : ''}${cardKey(c)}.webp);${style}"></div>`;
const BACK = '<div class="card back" role="img" aria-label="a card, face down"></div>';
function preloadCards() {
  for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) for (const b of [0, 1]) new Image().src = `${CARDS}${b ? 'board/' : ''}${cardKey({ s, r })}.webp`;
  for (const k of ['joker_big', 'joker_little', 'board/joker_big', 'board/joker_little', 'back']) new Image().src = `${CARDS}${k}.webp`;
}
const bar = (hp, max, cls = '') => `<div class="bar ${cls}"><i class="lag" style="transform:scaleX(${hp / max})"></i><i class="fill" style="transform:scaleX(${hp / max})"></i><b>${hp} / ${max}</b></div>`;
function setBar(el, hp, max) { if (!el) return; const f = `scaleX(${Math.max(0, hp / max)})`; $('.lag', el).style.transform = f; $('.fill', el).style.transform = f; $('b', el).textContent = `${hp} / ${max}`; }

function show(html, cls) { app.innerHTML = `<div class="scr ${cls}">${html}</div>`; }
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
  const fan = [0, 1, -1, 2, 3].map((x, i) => cardHTML(x < 0 ? { id: 1, w: true } : { id: 0, r: 14, s: x }, '', false, `transform:rotate(${(i - 2) * 17}deg);animation-delay:${i * 70}ms`)).join('');
  show(`<div class="town"></div>
    <h1><img class="logo" src="${A}ui/title.webp" alt="Velscour: Aces of the Hollow"></h1>
    <div class="fan">${fan}</div>
    <div class="menu">
      ${G.run ? `<button class="btn big primary" data-a="cont">Continue</button>` : ''}
      <button class="btn big ${G.run ? '' : 'primary'}" data-a="new">New Journey</button>
      <button class="btn" data-a="how">How to Play</button>
    </div>
    <div class="foot">${G.meta.wins ? `Thrones taken: ${G.meta.wins} · ` : ''}${G.meta.best ? `Furthest: ${esc(G.meta.bestName || '')}` : 'A game of the Velscour deck'}</div>`, 'title');
  app.firstChild.onclick = async e => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    unlock(); sfx('ui_click');
    if (a.dataset.a === 'cont') resume();
    else if (a.dataset.a === 'how') help();
    else if (!G.run || await modal('A new journey?', '<p>The journey you were on will be forgotten.</p>', [{ t: 'Keep it', v: 0 }, { t: 'Begin anew', v: 1, cls: 'danger' }])) pickClass();
  };
}

function help() {
  const suits = [['Rend', 'the blow lands a quarter harder for each step.'], ['Burn', 'the struck one burns at the start of its next three turns.'], ['Chill', 'the struck one lays one card fewer next turn. A Tides flush freezes a whole turn.'], ['Leech', 'you mend a quarter of the blow for each step.']];
  return modal('How to Play', `
    <p>You and your foe share one deck and one <b>Slab</b> of twenty-five stones. On your turn lay up to <b>two cards</b> from your hand on any empty stones.</p>
    <p>The moment a <b>row, column or long diagonal</b> holds five cards it is read as a poker hand and <b>whoever laid the fifth card strikes</b> with it: your Attack times the hand. Then the five cards burn away.</p>
    <table class="tbl">${HANDS.slice(1).map(h => `<tr><td>${h.name}</td><td>× ${h.mult}</td></tr>`).join('')}</table>
    <p>A line that reads as nothing strikes nothing, but it still burns: spoil a line your foe was building. One card finishing <b>two lines at once</b> strikes with both, each half again as hard.</p>
    <p><b>Runes.</b> Three or more cards of one suit in a struck line wake its rune (three, four, five: one, two, three steps):</p>
    ${suits.map((s, i) => `<div class="suitrow"><i class="sd"><svg style="fill:var(--c${i})"><use href="#s${i}"/></svg></i><span><b>${SUITS[i].name} · ${s[0]}</b>: ${s[1]}</span></div>`).join('')}
    <p><b>Open lines.</b> With two cards a turn, any line already holding <b>three</b> can be finished by whoever moves next. The studs on the Slab's rim wake for such lines, <b class="gold">amber</b> at three and <b class="bad">red</b> at four: strike them yourself, or leave them for your foe. The foe's last two cards wear a red edge.</p>
    <p>Choose a card and the stones tell you what it does: a bright stone strikes now, a dashed one strikes once a second card from your hand finishes the line.</p>
    <p>Laying cards and striking fills your <b>Resolve</b>; spend it on your calling's skill. <b>Redraw</b> throws your whole hand away for a new one and ends your turn (a Rogue plays on).</p>
    <p>A card you have just laid can be taken back with a tap, until it strikes. A <b>Hollow</b> card, a joker, stands for whatever card serves the line best.</p>`, [{ t: 'Understood', v: 1, cls: 'primary' }]);
}

function pickClass() {
  let cur = 'paladin';
  const draw = () => {
    const c = CLASSES[cur], k = BT.SKILLS[c.skill];
    show(`<h2>Who walks the road?</h2><div class="rule"></div>
      <div class="grid">${Object.entries(CLASSES).map(([id, x]) => `<button class="cls ${id === cur ? 'on' : ''}" data-c="${id}"><img src="${heroImg(id)}" alt=""><b>${x.name}</b></button>`).join('')}</div>
      <div class="sheet panel"><h3>${c.name}</h3>
        <div class="st"><span class="bad">${ic('i-heart')} ${c.hp} Life</span><span>${ic('s0')} ${c.atk} Attack</span></div>
        <p class="play">${c.play}</p>
        <p><b class="gold">${c.passive}.</b> ${c.ptext}</p>
        <div class="skrow">${skillIcon(cur)}<p><b class="gold">${k.name}</b> <span class="dim">(${k.cost} Resolve)</span>. ${k.text}</p></div></div>
      <div class="foot"><button class="btn" data-a="back">Back</button><button class="btn primary big" data-a="go">Begin</button></div>`, 'pick');
    app.firstChild.onclick = e => {
      const c = e.target.closest('[data-c]'), a = e.target.closest('[data-a]');
      if (c) { cur = c.dataset.c; sfx('ui_click'); draw(); }
      else if (a && a.dataset.a === 'back') title();
      else if (a) { sfx('equip'); G.run = RUN.newRun(cur); save(); road(true); }
    };
  };
  draw();
}

function resume() {
  const r = G.run, p = r.pending;
  if (p && p.spoils) return spoils(p.spoils);
  const node = p && p.at && (r.map[p.at[0]] || [])[p.at[1]];
  if (!node) return road();
  if (node.foe && p.fight) return battle(node, p.fight);
  enter(node);
}

// ---------------------------------------------------------------------------------------------- the road
const STOP = { fight: ['i-fight', 'A fight'], elite: ['i-elite', 'A champion'], boss: ['i-boss', 'The lord'], camp: ['i-camp', 'Campfire', 'Rest or whet your blade'], shop: ['i-shop', 'Pedlar', 'Arms, charms, draughts'], shrine: ['i-shrine', 'Wayside shrine', 'A charm for the taking'] };
function topbar(where) { return `<div class="top"><span class="where">${where}</span><span class="coin"><img src="${A}ui/kit/icons/gold.webp" alt="">${G.run.gold}</span><button data-a="menu" aria-label="Menu">${ic('i-menu')}</button></div>`; }
function heroStrip() {
  const r = G.run, t = RUN.totals(r);
  return `<button class="strip panel" data-a="kit"><div class="pic sock"><img src="${heroImg(r.cls)}" alt=""></div>
    <div class="info"><div class="nm">${esc(r.name)} <span class="dim" style="font-size:1.2rem">Level ${r.lvl}</span></div>${bar(r.hp, t.max)}
    <div class="row"><span class="stat">${ic('s0')} ${t.atk}</span>${t.armor ? `<span class="stat">${ic('i-shield')} ${t.armor}</span>` : ''}<span class="stat">${ic('i-flask')} ${r.potions}</span><span class="dim" style="margin-left:auto;font-size:1.2rem">Kit ›</span></div></div></button>`;
}
function road(intro) {
  const r = G.run, ch = RUN.chapterOf(r);
  music(r.chapter >= 3 ? 'deep' : 'road');
  const rows = r.map.map((row, i) => {
    const st = i <= r.row ? 'past' : i === r.row + 1 ? 'now' : 'far';
    return `<div class="stoprow ${st}">${row.map((n, j) => {
      const S = STOP[n.type], f = n.foe;
      return `<button class="stop ${n.type} ${n.took ? 'took' : ''}" data-row="${i}" data-j="${j}" ${st === 'now' ? '' : 'disabled'}>
        ${f ? `<canvas data-cr="${f.idx}"></canvas>` : `<span class="ic">${ic(S[0])}</span>`}
        <span class="tx"><b>${f ? esc(f.name) : S[1]}</b><span>${f ? `${ic('i-heart')} ${f.hp} ${ic('s0')} ${f.atk}${f.traits.length ? ' · ' + f.traits.map(t => TRAITS[t].name).join(', ') : ''}` : S[2]}</span></span></button>`;
    }).join('')}</div>`;
  }).join('');
  show(`<div class="bg" style="background-image:url(${A}tex/${ch.tex}.png)"></div>
    ${topbar(`Chapter ${r.chapter + 1} of ${CHAPTERS.length}`)}
    <div class="head"><h2>${ch.name}</h2><p>${ch.sub}</p></div><div class="rule"></div>
    <div class="stops">${rows}</div>${heroStrip()}`, 'road');
  $$('canvas[data-cr]').forEach(c => creature(c, +c.dataset.cr));
  app.firstChild.onclick = e => {
    const s = e.target.closest('.stop'), a = e.target.closest('[data-a]');
    if (a && a.dataset.a === 'menu') return menu();
    if (a && a.dataset.a === 'kit') return kit();
    if (!s || s.disabled) return;
    const node = r.map[+s.dataset.row][+s.dataset.j];
    unlock(); sfx('ui_click'); enter(node);
  };
  if (intro && r.chapter === 0 && !G.meta.seenHelp) { G.meta.seenHelp = 1; save(); help(); }
}
function enter(node) {
  const r = G.run, i = r.map.findIndex(row => row.includes(node));
  G.node = node; G.B = null; r.pending = { at: [i, r.map[i].indexOf(node)] };
  if (node.foe) return battle(node);
  if (node.type === 'camp') return camp(node);
  if (node.type === 'shop') return shop(node);
  if (node.type === 'shrine') return shrine(node);
}
function leave() {
  const r = G.run; if (G.node) G.node.took = 1;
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
async function menu() {
  const v = await modal('Aces of the Hollow', `<p class="dim" style="text-align:center">${esc(G.run.name)}, level ${G.run.lvl} · ${RUN.chapterOf(G.run).name}</p>`, [{ t: G.meta.mute ? 'Sound: off' : 'Sound: on', v: 'mute' }, { t: G.meta.brisk ? 'Pace: brisk' : 'Pace: steady', v: 'pace' }, { t: 'Rules', v: 'how' }, { t: 'Title', v: 'title' }, { t: 'Back', v: 0, cls: 'primary' }].map(b => ({ ...b, cls: (b.cls || '') + ' sm' })));
  if (v === 'mute') { G.meta.mute = !G.meta.mute; setMute(G.meta.mute); save(); }
  else if (v === 'pace') { G.meta.brisk = !G.meta.brisk; save(); toast(G.meta.brisk ? 'Brisk: the foe plays quicker' : 'Steady: every card in its time'); }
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
    <div class="row" style="justify-content:center;gap:1.4rem;margin:.4rem 0"><span class="stat bad">${ic('i-heart')} ${r.hp} / ${t.max}</span><span class="stat">${ic('s0')} ${t.atk} Attack</span>${t.armor ? `<span class="stat">${ic('i-shield')} ${t.armor}</span>` : ''}<span class="stat">Level ${r.lvl}</span></div>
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
  const r = G.run, t = RUN.totals(r), n = Math.min(t.max - r.hp, Math.round(t.max * 0.4));
  music('camp'); save();
  show(`<div class="bg" style="background-image:url(${A}tex/${RUN.chapterOf(r).tex}.png)"></div>${topbar('Campfire')}
    <div style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 1.6rem;gap:1.2rem">
      <div class="big-ic" style="color:#f0a53a;filter:drop-shadow(0 0 2rem #f06a1a)">${ic('i-camp')}</div>
      <div class="panel" style="padding:1rem 1.4rem;text-align:center"><p>The fire is small and the dark is wide. There is time for one thing before it burns down.</p></div>
      <button class="btn big ${n ? 'primary' : ''}" data-a="rest" ${n ? '' : 'disabled'}>${n ? `Rest · mend ${n} life` : 'Rest · you are whole'}</button>
      <button class="btn big ${n ? '' : 'primary'}" data-a="hone">Whet the blade · +1 Attack</button>
    </div>${heroStrip()}`, 'road');
  app.firstChild.onclick = e => {
    const a = e.target.closest('[data-a]'); if (!a || a.disabled) return;
    if (a.dataset.a === 'kit') return kit(); if (a.dataset.a === 'menu') return menu();
    if (a.dataset.a === 'rest') { RUN.rest(r); sfx('heal'); toast(`Mended ${n}`); } else { RUN.hone(r); sfx('equip'); toast('+1 Attack'); }
    leave();
  };
}

function shop(node) {
  const r = G.run;
  node.stock ||= { ...RUN.shopStock(r), sold: [] };
  const s = node.stock;
  const draw = () => {
    const t = RUN.totals(r);
    show(`<div class="bg" style="background-image:url(${A}tex/${RUN.chapterOf(r).tex}.png)"></div>${topbar('The Pedlar')}
      <div class="pedlar"><i class="${s.sold.length ? 'happy' : 'idle'}"></i><div class="panel say2">${s.sold.length ? 'A fine choice. It will outlive you, with luck.' : 'Steel, charms, a draught for the road. Coin first, traveller.'}</div></div>
      <div class="panel" style="flex:1;min-height:0;margin:0 1rem 0;padding:.4rem 1rem;overflow:auto">
        ${s.items.map(id => { const it = ITEMS_BY[id], p = RUN.price(it), gone = s.sold.includes(id); return itemRow(it, `<button class="btn sm ${gone ? '' : 'primary'}" data-buy="${id}" ${gone || r.gold < p ? 'disabled' : ''}>${gone ? 'Sold' : p + ' g'}</button>`); }).join('')}
        <div class="it"><div class="ic sock"><img src="${A}ui/potion_red.png" alt="" class="good"></div><div class="tx"><b>Red Draught</b><span>Mends 35% of your life in a fight. You carry ${r.potions} of ${RUN.MAX_POTIONS}.</span></div><button class="btn sm primary" data-a="pot" ${r.gold < s.potion || r.potions >= RUN.MAX_POTIONS ? 'disabled' : ''}>${r.potions >= RUN.MAX_POTIONS ? 'Belt full' : s.potion + ' g'}</button></div>
        <div class="it"><div class="ic sock" style="font-size:2.6rem;color:#d0463a">${ic('i-heart')}</div><div class="tx"><b>The Chirurgeon</b><span>Mends half your life, here and now.</span></div><button class="btn sm primary" data-a="mend" ${r.gold < s.mend || r.hp >= t.max ? 'disabled' : ''}>${s.mend} g</button></div>
      </div>
      <div style="padding:1rem 1rem 0;display:flex;gap:1rem"><button class="btn" style="flex:1" data-a="reroll" ${r.gold < RUN.rerollCost(s.rolls || 0) ? 'disabled' : ''}>Fresh wares · ${RUN.rerollCost(s.rolls || 0)} g</button><button class="btn primary" style="flex:1" data-a="leave">To the road</button></div>${heroStrip()}`, 'road');
    app.firstChild.onclick = async e => {
      const b = e.target.closest('[data-buy]'), a = e.target.closest('[data-a]');
      if (b && !b.disabled) { const id = b.dataset.buy, p = RUN.price(ITEMS_BY[id]); if (await acquire(id)) { r.gold -= p; s.sold.push(id); sfx('coin'); save(); } draw(); return; }
      if (!a || a.disabled) return;
      const k = a.dataset.a;
      if (k === 'kit') return kit(); if (k === 'menu') return menu();
      if (k === 'pot') { r.gold -= s.potion; r.potions++; sfx('coin'); save(); draw(); }
      else if (k === 'reroll') { r.gold -= RUN.rerollCost(s.rolls || 0); s.rolls = (s.rolls || 0) + 1; s.items = RUN.shopStock(r).items; s.sold = []; sfx('ui_open'); save(); draw(); }
      else if (k === 'mend') { r.gold -= s.mend; r.hp = Math.min(t.max, r.hp + Math.round(t.max * 0.5)); sfx('heal'); save(); draw(); }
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
  G.B = B; save(); G.sel = null; G.aim = false; G.busy = true;
  music(f.kind === 'boss' ? 'boss' : 'fight');
  const ch = RUN.chapterOf(r);
  show(`<div class="bg" style="background-image:url(${A}tex/${ch.tex}.png)"></div>
    ${topbar(`${ch.name} · ${r.row + 2} / ${ROWS.length}`)}
    <div class="foe"><div class="art" id="fart"><canvas></canvas></div>
      <div class="info"><div class="nm ${f.kind === 'boss' ? 'boss' : ''}">${esc(f.name)}</div>
        <div class="row">${f.traits.map(t => `<button class="chip ${f.kind !== 'fight' ? 'hot' : ''}" data-trait="${t}">${TRAITS[t].name}</button>`).join('')}</div>
        <div id="fbar">${bar(f.hp, f.max, 'fb')}</div>
        <div class="row"><span class="stat">${ic('s0')} ${f.atk}</span>${f.armor ? `<span class="stat">${ic('i-shield')} ${f.armor}</span>` : ''}<span id="fst" class="row"></span><span class="fhand" id="fhand"></span></div></div></div>
    <div class="mid"><div class="slab" id="slab">${Array.from({ length: 25 }, (_, i) => `<div class="cell" data-c="${i}"></div>`).join('')}${BT.LINES.map((l, k) => `<i class="gauge" data-k="${k}" style="${gaugeAt(k)}"></i>`).join('')}</div></div>
    <div class="me"><div class="pic sock" id="hart"><img src="${heroImg(r.cls)}" alt=""></div>
      <div class="info"><div id="hbar">${bar(B.sides[0].hp, B.sides[0].max)}</div><div class="row"><div class="pips" id="pips"></div><span id="hst" class="row"></span></div></div>
      <div class="acts"><button class="rb" id="bskill"></button><button class="rb" id="bpot"></button></div></div>
    <div class="hand" id="hand"></div>
    <div class="bot"><button class="btn" id="bredraw">Redraw</button><span class="say" id="say"></span><button class="btn primary" id="bend">End Turn</button></div>`, 'battle');
  creature($('#fart canvas'), f.idx);
  for (let i = 0; i < 25; i++) if (B.board[i]) setCell(i, B.board[i]);
  sync(true);
  app.firstChild.onclick = e => { if (Date.now() - dragged < 350) return; onTap(e); };
  dragging($('#hand'));
  (async () => {
    if (f.kind !== 'fight' && !saved) { sfx('boss_roar'); await banner(f.kind === 'boss' ? 'The Lord of the Land' : 'A Champion', f.name, 'turn foe', 1100); }
    await play(ev); if (G.B !== B) return; G.busy = false;
    if (B.over >= 0) return finish();
    sync(); if (B.turn === 1) foeTurn();
  })();
}

function setCell(i, c, cls = '') {
  const el = $(`.cell[data-c="${i}"]`); if (!el) return;
  el.classList.toggle('sealed', !!(c && c.seal));
  el.innerHTML = c && !c.seal ? cardHTML(c, cls, true) : '';
  gauges();
}
/** A stud on the Slab's rim for each line (rows at the right, columns below, diagonals at the lower corners): it wakes at three cards,
 *  when whoever moves next can finish the line with two, and burns hot at four. A sealed line cannot be finished and stays dark. */
function gaugeAt(k) {
  const mid = n => 2 + n * 18.78 + 8.84, rim = 96.3, lo = 0.5, pc = v => (v / 96.8 * 100).toFixed(2) + '%';   // em of the Slab inside its 1.6em border (.slab: padding 2em, cells 17.68em, gap 1.1em)
  const [x, y] = k < 5 ? [rim, mid(k)] : k < 10 ? [mid(k - 5), rim] : k === 10 ? [rim, rim] : [lo, rim];
  return `left:${pc(x)};top:${pc(y)}`;
}
function gauges() {                       // read from the stones as shown, not the battle (which runs ahead of the events still playing)
  const cells = $$('#slab .cell'); if (cells.length < 25) return;
  const has = cells.map(el => el.classList.contains('sealed') ? 's' : el.firstElementChild && el.firstElementChild.classList.contains('card') ? 'c' : '');
  $$('.gauge').forEach(g => {
    const l = BT.LINES[+g.dataset.k], sealed = l.some(i => has[i] === 's'), n = l.filter(i => has[i] === 'c').length;
    g.className = 'gauge' + (sealed ? ' shut' : n >= 4 ? ' hot' : n === 3 ? ' open' : '');
    g.textContent = !sealed && n >= 3 ? n : '';
  });
}
function statuses(S) {
  const o = [];
  if (S.st.burn) o.push(`<span class="stt burn">${ic('s1')} ${S.st.burn.d} × ${S.st.burn.t}</span>`);
  if (S.st.frozen) o.push(`<span class="stt chill">${ic('i-snow')} Frozen</span>`);
  else if (S.st.chill) o.push(`<span class="stt chill">${ic('i-snow')} Chilled${S.st.chill > 1 ? ' ' + S.st.chill : ''}</span>`);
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
  const see = H.perks.seer, fh = $('#fhand'); fh.classList.toggle('see', !!see);
  fh.innerHTML = F.hand.map(c => see ? cardHTML(c, '', true) : BACK).join('');
  const hand = $('#hand'), had = new Set($$('.card', hand).map(e => e.dataset.id));
  hand.className = `hand n${H.hand.length} ${mine ? '' : 'off'}`;
  hand.innerHTML = H.hand.map(c => cardHTML(c, (c.id === G.sel ? 'sel ' : '') + (deal || !had.has(String(c.id)) ? 'new' : ''))).join('');
  const bs = $('#bskill'); bs.innerHTML = `<s style="transform:scaleY(${Math.min(1, H.res / k.cost)})"></s>${skillIcon(G.run.cls)}<span>${k.name}</span><u class="res">${k.cost}</u>`; bs.disabled = !mine || !BT.canSkill(B); bs.classList.toggle('arm', G.aim); bs.classList.toggle('on', !bs.disabled);
  const bp = $('#bpot'); bp.innerHTML = `<img src="${A}ui/potion_red.png" alt=""><span>Draught</span><u>${H.potions}</u>`; bp.disabled = !mine || H.potions <= 0 || H.hp >= H.max;
  $('#bredraw').disabled = !mine || !BT.canRedraw(B);
  $('#bend').disabled = !mine;
  $('#say').textContent = B.over >= 0 ? '' : G.aim ? 'Choose a card on the Slab' : mine ? (B.left > 0 ? `Lay ${B.left} card${B.left > 1 ? 's' : ''}` : 'No more cards this turn') : B.turn === 1 ? `${F.name.split(' ').slice(-1)[0]} is thinking…` : '';
  hints();
  coach(mine);
}
/** A traveller's first fights come with a word at the right moment, each said once (G.meta.tips): [id, when, done, text]. */
const TIPS = [
  ['lay', B => true, B => B.laid > 0, 'Tap a card in your hand, then an empty stone. You may lay two a turn.'],
  ['hint', B => $('.cell.hit, .cell.set'), B => G.sel == null, 'A bright stone finishes a line: the number is the blow you strike. A dashed one strikes once a second card from your hand finishes that line.'],
  ['open', B => $('.gauge.open, .gauge.hot'), B => !$('.gauge.open, .gauge.hot'), 'A lit stud on the rim marks a line holding three cards or more. Whoever moves next can finish it: strike it yourself, or think twice before you leave it.'],
  ['undo', B => B.undo, B => !B.undo, 'Laid it in the wrong place? Tap that card again to take it back.'],
  ['skill', B => BT.canSkill(B), B => !BT.canSkill(B), B => `${BT.SKILLS[B.sides[0].skill].name} is ready: tap it to spend your Resolve.`],
];
let tipOn = null;
function coach(mine) {
  const B = G.B, seen = G.meta.tips ||= {};
  if (tipOn && (!tipOn.el.isConnected || (tipOn.done && tipOn.done(B)))) { tipOn.el.remove(); tipOn = null; }
  if (tipOn || !mine) return;
  const t = TIPS.find(([id, when]) => !seen[id] && when(B)); if (!t) return;
  seen[t[0]] = 1; save();
  const el = document.createElement('div'); el.className = 'tip'; el.innerHTML = `<b>A word</b>${typeof t[3] === 'function' ? t[3](B) : t[3]}`;
  const off = () => { el.remove(); if (tipOn && tipOn.el === el) tipOn = null; };
  el.onclick = off;
  app.firstChild.appendChild(el); tipOn = { el, done: t[2] };
  setTimeout(() => { if (tipOn && tipOn.el === el) { el.classList.add('out'); setTimeout(off, 400); } }, 9000);
}
function hints() {
  const B = G.B, mine = B.turn === 0 && !G.busy && B.over < 0;
  const c = mine && G.sel != null ? B.sides[0].hand.find(x => x.id === G.sel) : null;
  $$('.cell').forEach(el => {
    const i = +el.dataset.c, h = $('.hint', el); if (h) h.remove();
    el.classList.remove('can', 'hit', 'dud', 'set');
    const cd = $('.card', el); if (cd) { cd.classList.toggle('pickable', G.aim && mine); cd.classList.toggle('mine', mine && !!B.undo && B.undo.cell === i); }
    if (!c || G.aim || !BT.canPlace(B, i)) return;
    const reads = BT.peek(B, c, i);
    if (!reads.length) {
      el.classList.add('can');
      const two = B.left >= 2 && pair(B, c, i);
      if (two) { el.classList.add('set'); el.insertAdjacentHTML('beforeend', `<div class="hint two"><b>${two.dmg}</b><i>${short(two.e)}</i></div>`); }
      return;
    }
    const dmg = reads.reduce((s, x) => s + (x.hit ? x.hit.dmg : 0), 0), best = reads.reduce((a, x) => x.e.rank > a.e.rank ? x : a);
    el.classList.add(dmg ? 'hit' : 'dud');
    el.insertAdjacentHTML('beforeend', `<div class="hint"><b>${dmg || '–'}</b><i>${short(best.e)}${reads.length > 1 ? ' +' : ''}</i></div>`);
  });
}
/** The best blow `c` on stone `i` sets up for a second card from the hand, finishing a line of three there: { dmg, e } or null. */
function pair(B, c, i) {
  const H = B.sides[0]; let best = null;
  for (const k of BT.LINES.keys()) {
    const l = BT.LINES[k]; if (!l.includes(i) || l.some(x => B.board[x] && B.board[x].seal) || l.filter(x => B.board[x]).length !== 3) continue;
    const j = l.find(x => x !== i && B.board[x] == null);
    B.board[i] = c;
    for (const d of H.hand) {
      if (d === c) continue;
      const reads = BT.peek(B, d, j), dmg = reads.reduce((s, x) => s + (x.hit ? x.hit.dmg : 0), 0);
      if (dmg && (!best || dmg > best.dmg)) best = { dmg, e: reads.reduce((a, x) => !a || x.e.rank > a.rank ? x.e : a, null) };
    }
    B.board[i] = null;
  }
  return best;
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
const SHORT = { none: 'Nothing', pair: 'Pair', twopair: 'Two Pair', three: 'Three', straight: 'Straight', flush: 'Flush', full: 'Full House', four: 'Four', sflush: 'Str. Flush', five: 'Five', royal: 'Royal' };
const short = e => SHORT[e.id];

async function onTap(e) {
  const B = G.B, t = e.target;
  const tr = t.closest('[data-trait]'); if (tr) return toast(TRAITS[tr.dataset.trait].text);
  if (t.closest('[data-a="menu"]')) return menu();
  if (G.busy || B.over >= 0 || B.turn !== 0) return;
  unlock();
  const hc = t.closest('#hand .card'), cell = t.closest('.cell');
  if (hc) { G.aim = false; const id = +hc.dataset.id; G.sel = G.sel === id ? null : id; sfx('ui_click'); return sync(); }
  if (cell) {
    const i = +cell.dataset.c;
    if (G.aim) { if (!BT.isCard(B.board[i])) { G.aim = false; return sync(); } G.aim = false; return act(BT.useSkill(B, i), true); }
    if (B.undo && B.undo.cell === i) { BT.takeBack(B); setCell(i, null); sfx('ui_close'); return sync(); }
    if (G.sel == null) { if (B.board[i] == null && B.sides[0].hand.length) toast('Choose a card from your hand first'); return; }
    if (!BT.canPlace(B, i)) { if (B.left <= 0) toast('No more cards this turn'); return; }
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
  if (B.over < 0 && B.turn === 0 && !stay && (B.left <= 0 || !B.sides[0].hand.length)) { await wait(250); await play(BT.endTurn(B)); }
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

/** Show a list of battle events one after another. `foe`: the foe is laying (slower, so it can be followed). */
async function play(ev, foe) {
  const B = G.B, V = { hp: [null, null] };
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
        if (e.w === 1) { const b = $('#fhand .card'); if (b) b.remove(); await wait(120); }
        else $$('#slab .card.fresh').forEach(c => c.classList.remove('fresh'));
        setCell(e.cell, e.card, e.w === 1 ? 'in fresh' : 'in'); sfx('place'); await wait(e.w === 1 ? 520 : 170);
        break;
      case 'line': {
        const sc = !!e.hit;
        for (let i = 0; i < 5; i++) { const c = $(`.cell[data-c="${e.cells[i]}"] .card`); if (c) c.classList.add('lit', ...(sc ? [] : ['dull'])); sfx('tick', { rate: 1 + i * 0.12 + (sc ? 0 : -0.3) }); await wait(75); }
        if (e.w === 0 && sc) { G.run.stats.lines++; if (e.hand.rank > (G.run.stats.hand || 0)) G.run.stats.hand = e.hand.rank; }
        const runes = sc ? e.hit.lv.map((l, s) => l ? `${SUITS[s].rune}${l > 1 ? ' ' + 'I'.repeat(l) : ''}` : '').filter(Boolean) : [];
        const sub = sc ? [`× ${e.hit.mult}`, e.combo ? 'Double line' : '', e.hit.mark ? 'Marked' : '', ...runes].filter(Boolean).join(' · ') : 'The line burns for nothing';
        if (sc) sfx(e.hand.rank >= 6 ? 'chord' : e.hand.rank >= 3 ? 'note2' : 'note');
        await banner(e.hand.name, sub, `t${e.hand.rank} ${e.w === 1 ? 'foe' : ''}`, sc ? 620 + e.hand.rank * 40 : 420, e.k < 5 ? (e.k <= 2 ? 79 : 21) : 50);
        if (sc) { bump(art[e.w], e.w === 0 ? 'lunge-u' : 'lunge-d'); sfx('swing'); await wait(150); }
        break; }
      case 'hurt':
        hp[e.w] -= e.n; setBar(bars[e.w], Math.max(0, hp[e.w]), B.sides[e.w].max);
        float(e.w, '-' + e.n, e.why === 'burn' ? 'burn' : 'dmg'); bump(art[e.w], 'shake'); bump(art[e.w], 'flash');
        if (e.why === 'burn') sfx('fire'); else if (e.why === 'thorns') sfx('hit'); else sfx(e.n >= B.sides[e.w].max * 0.25 ? 'hit_heavy' : 'hit');
        if (e.w === 0) { const v = document.createElement('div'); v.className = 'hurtv'; app.firstChild.appendChild(v); setTimeout(() => v.remove(), 500); if (navigator.vibrate) navigator.vibrate(30); }
        if (e.w === 1 && e.why === 'line') { G.run.stats.dmg += e.n; if (e.n > G.run.stats.best) G.run.stats.best = e.n; }
        await wait(e.why === 'line' ? 380 : 300);
        break;
      case 'heal': hp[e.w] += e.n; setBar(bars[e.w], hp[e.w], B.sides[e.w].max); float(e.w, '+' + e.n, 'heal'); sfx('heal'); await wait(260); break;
      case 'status': float(e.w, { burn: 'Burning', chill: 'Chilled', frozen: 'Frozen' }[e.s], e.s === 'burn' ? 'note burn' : 'ice'); sfx(e.s === 'burn' ? 'fire' : 'cold'); await wait(200); break;
      case 'frozen': float(e.w, 'Frozen: turn lost', 'ice'); sfx('cold'); await wait(700); break;
      case 'chilled': float(e.w, 'Chilled: one card fewer', 'ice'); await wait(foe ? 500 : 100); break;
      case 'burn':
        for (const i of e.cells) { const c = $(`.cell[data-c="${i}"] .card`); if (c) c.classList.add('gone'); }
        sfx('burn'); await wait(430); for (const i of e.cells) setCell(i, null);
        break;
      case 'seal': sfx('shadow'); for (const i of e.cells) { setCell(i, { seal: 1 }); await wait(140); } float(1, 'Stones sealed', 'note'); await wait(450); break;
      case 'redraw': sfx('ui_open'); if (e.w === 0) $('#hand').innerHTML = ''; await wait(250); break;
      case 'skill': float(0, BT.SKILLS[e.id].name, 'note'); sfx(e.id === 'heal' ? 'holy' : e.id === 'immolate' ? 'fire' : e.id === 'exhume' ? 'shadow' : 'buff'); if (e.id === 'palm') setCell(e.cell, null); await wait(350); break;
      case 'potion': sfx('potion'); await wait(150); break;
      case 'over': await wait(200); break;
    }
  }
  // the events told the whole story; make sure of it
  for (let i = 0; i < 25; i++) { const c = B.board[i], el = $(`.cell[data-c="${i}"]`); if (!el) break; const has = !!$('.card', el); if (!!(c && !c.seal) !== has || el.classList.contains('sealed') !== !!(c && c.seal)) setCell(i, c); }
}

async function finish() {
  const B = G.B, r = G.run, node = G.node;
  sync();
  if (B.over === 0) {
    $('#fart').classList.add('dead'); sfx('mob_die'); music(null);
    await wait(900);
    const sp = RUN.winFight(r, node, B.sides[0].hp, B.sides[0].potions);
    node.took = 1; G.B = null; r.pending = { spoils: sp }; save();
    spoils(sp);
  } else {
    sfx('die'); music(null); await wait(900);
    G.B = null; r.dead = true; ending(false);
  }
}

async function spoils(sp) {
  const r = G.run;
  sfx(sp.ups.length ? 'levelup' : 'loot');
  const lines = [chest(sp.picks ? 'rareOpen' : 'open', 'pop'), `<p style="text-align:center;font-size:1.7rem"><span class="gold">+ ${sp.gold} gold</span>${sp.potion ? ' · a Red Draught' : ''}</p>${sp.fullBelt ? `<p class="dim" style="text-align:center">Your belt holds ${RUN.MAX_POTIONS} draughts; the spare one is sold.</p>` : ''}`];
  for (const l of sp.ups) lines.push(`<p style="text-align:center"><b class="good">Level ${l}.</b> +6 Life${l % 2 ? ', +1 Attack' : ''}, and your wounds close a little.</p>`);
  if (sp.picks && sp.picks.length && !sp.taken) {
    lines.push('<div class="rule"></div><p>Among the spoils. Take one:</p>');
    lines.push(sp.picks.map(id => itemRow(ITEMS_BY[id], `<button class="btn sm primary" data-pick="${id}">Take</button>`)).join(''));
    const v = await modal('Victory', lines.join(''), [{ t: 'Take nothing', v: '' }]);
    if (v && !(await acquire(v))) return spoils(sp);
    sp.taken = 1;
  } else await modal('Victory', lines.join(''), [{ t: 'Onward', v: 1, cls: 'primary' }]);
  leave();
}

function ending(won) {
  const r = G.run, ch = RUN.chapterOf(r), depth = r.chapter * ROWS.length + r.row + 1;
  if (won) G.meta.wins++;
  if (depth > G.meta.best) { G.meta.best = depth; G.meta.bestName = won ? 'the Throne' : ch.name; }
  save(); music(won ? 'title' : null); if (won) sfx('levelup');
  show(`<h1>${won ? 'The Table Is Yours' : 'You Fell'}</h1>
    <p class="dim" style="font-style:italic">${won ? 'The last hand lies burning on the Slab, and Castle Velscour has no lord to deal another.' : `${esc(r.name)} lies on ${ch.name}. The cards are gathered up for the next traveller.`}</p>
    <div class="panel"><table class="tbl">
      <tr><td>Calling</td><td>${CLASSES[r.cls].name}, level ${r.lvl}</td></tr>
      <tr><td>Reached</td><td>${won ? 'The end of the road' : `${ch.name}, stop ${r.row + 2}`}</td></tr>
      <tr><td>Foes felled</td><td>${r.stats.kills}</td></tr>
      <tr><td>Lines struck</td><td>${r.stats.lines}</td></tr>
      <tr><td>Hardest blow</td><td>${r.stats.best}</td></tr>
      ${r.stats.hand ? `<tr><td>Finest hand</td><td>${HANDS[r.stats.hand].name}</td></tr>` : ''}</table></div>
    <button class="btn big primary" data-a="again">New Journey</button><div style="height:1rem"></div><button class="btn" data-a="title">Title</button>`, 'end ' + (won ? 'won' : ''));
  G.run = null; save();
  app.firstChild.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; sfx('ui_click'); if (a.dataset.a === 'again') pickClass(); else title(); };
}

// ---------------------------------------------------------------------------------------------- start
(async () => {
  load(); setMute(G.meta.mute); setTimeout(preloadCards, 400);
  const q = new URLSearchParams(location.search);
  G.fast = q.has('fast');
  try { setBestiary(await (await fetch(A + 'bestiary.json')).json()); }
  catch (e) { app.innerHTML = '<p style="padding:3rem;text-align:center">The bestiary would not open. Serve the repository root.</p>'; return; }
  if (q.get('cls') && CLASSES[q.get('cls')]) {                      // dev: ?cls=wizard&ch=2&row=6 starts straight on the road
    G.run = RUN.newRun(q.get('cls'), '', +q.get('seed') || 7);
    for (let i = 0; i < (+q.get('ch') || 0); i++) { G.run.row = ROWS.length - 1; G.run.row--; RUN.advance(G.run); G.run.lvl += 2; }
    G.run.row = (+q.get('row') || 0) - 1; G.run.gold += +q.get('gold') || 0; G.run.hp = RUN.totals(G.run).max;
    return road();
  }
  title();
})();
