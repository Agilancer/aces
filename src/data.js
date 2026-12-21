// ACES OF THE HOLLOW — who you are, what you carry, where the road goes and what waits on it.
export const CLASSES = {
  paladin: { icon: [1, 3], name: 'Paladin', hp: 88, atk: 5, skill: 'heal', perks: { armor: 1, aegis: 1 }, passive: 'Aegis', ptext: 'Every blow against you lands 1 lighter, and 2 lighter from level 10.', play: "Hard to wound and slow to fall; mends when it counts." },
  barbarian: { icon: [8, 0], name: 'Barbarian', hp: 90, atk: 5, skill: 'bloodlust', perks: { rage: 1 }, passive: 'Rage', ptext: 'Each tenth of your life lost adds a tenth to your blows (to +60%).', play: "Grows deadlier as it bleeds. Bloodlust strikes two lines in one turn." },
  rogue: { icon: [0, 1], name: 'Rogue', hp: 80, atk: 5, skill: 'palm', perks: { handSize: 1, sleight: 1 }, passive: 'Deep Sleeves', ptext: 'You hold five cards, and a Redraw deals you a new hand without ending your turn.', play: "Many cards, many choices. Palm lifts the card your foe was counting on." },
  wizard: { icon: [1, 0], name: 'Wizard', hp: 70, atk: 5, skill: 'immolate', perks: { runeAt: 2, runeAll: 1 }, passive: 'Runecraft', ptext: 'Suit runes wake with two cards of a suit and bite one step harder.', play: "Every suit wakes a rune. Frail, but the Slab burns for you." },
  necromancer: { icon: [3, 1], name: 'Necromancer', hp: 68, atk: 5, skill: 'exhume', perks: { tithe: 2 }, passive: 'Soul Tithe', ptext: 'Whenever a line scores, by either of you, you mend 2.', play: "Every scoring line feeds you, and a Hollow card makes any hand." },
  ranger: { icon: [6, 0], name: 'Ranger', hp: 80, atk: 5, skill: 'mark', perks: { diag: 0.6, rim: 0.6 }, passive: 'Keen Eye', ptext: 'Your diagonals and the four lines along the rim hit 60% harder.', play: "Strikes hardest along the long diagonals and the rim. Mark Prey doubles the blow." },
};

// a weapon's picture is a held-gear icon of Hollowbound's (assets/sprites/held/<set>: sheet size, the 48px icon's corner); a charm's one of the goods
const HELD = { falchion: ['swords', 1024, 422, 782, 122], dirk: ['daggers', 1024, 320, 392, 49], barrow: ['swords', 1024, 422, 98, 227], cinder: ['swords', 1024, 422, 882, 227],
  hook: ['scythes', 1024, 515, 0, 369], great: ['greatswords', 1024, 1235, 490, 1089], spade: ['handaxes', 1024, 299, 588, 98], rapier: ['stilettos', 1024, 509, 588, 304],
  axe: ['greataxes', 1024, 606, 882, 460], rune: ['katanas', 1024, 784, 852, 594], edge: ['greatswords', 1024, 1235, 686, 1187], kings: ['swords', 1024, 422, 0, 374] };
const GOODS = { die: 'glimmerstone', skulls: 'bone', knot: 'silk', road: 'roll', opal: 'gem_ruby_4', fullb: 'loaf', whet: 'iron', heart: 'ember', bell: 'wingbell', dust: 'gem_amethyst_4',
  sleeve: 'dressing', coin: 'gem_diamond_4', tooth: 'goatfoot', seal: 'wax', troll: 'oil', lens: 'gem_sapphire_4', first: 'gem_topaz_4', purse: 'ale', beads: 'candle', knife: 'gem_emerald_4', censer: 'grave_candle' };
const W = (id, name, tier, atk, perks, text) => ({ id, name, slot: 'weapon', tier, perks: { atk, ...perks }, text, held: HELD[id] });
const A = (id, name, tier, hp, perks, text) => ({ id, name, slot: 'armour', tier, perks: { hp, ...perks }, text });
const C = (id, name, tier, perks, text) => ({ id, name, slot: 'charm', tier, perks, text, good: GOODS[id] });
export const ITEMS = [
  W('falchion', 'Notched Falchion', 1, 1, {}, ''),
  W('dirk', "Gambler's Dirk", 2, 1, { hand: { pair: 1 } }, 'A Pair strikes as Two Pair.'),
  W('barrow', 'Barrow Blade', 2, 2, {}, ''),
  W('cinder', 'Cinder Brand', 2, 2, { rune: { 1: 1 } }, 'Embers burn a step hotter.'),
  W('hook', "Tidecaller's Hook", 2, 2, { rune: { 2: 1 } }, 'Tides chill a step deeper.'),
  W('great', 'Thornwall Greatsword', 3, 3, {}, ''),
  W('spade', "Graverobber's Spade", 3, 3, { rune: { 3: 1 } }, 'Graves leech a step more.'),
  W('rapier', "Duellist's Rapier", 3, 2, { diag: 0.5 }, 'Diagonals hit half again as hard.'),
  W('axe', "Headsman's Axe", 4, 5, {}, ''),
  W('rune', 'Runeblade', 4, 4, { runeAll: 1 }, 'Every rune bites a step harder.'),
  W('edge', "Velscour's Edge", 5, 6, {}, ''),
  W('kings', 'Kingsbane', 5, 5, { hand: { straight: 2, flush: 2 } }, 'Straights and Flushes strike +2.'),
  A('jack', 'Padded Jack', 1, 10, {}, ''),
  A('ring', 'Ring Mail', 2, 12, { armor: 1 }, 'Blows land 1 lighter.'),
  A('thornmail', 'Thornmail', 3, 12, { thorns: 3 }, 'Whoever strikes you takes 3.'),
  A('plate', 'Thornwall Plate', 3, 20, { armor: 1 }, 'Blows land 1 lighter.'),
  A('ossuary', 'Ossuary Plate', 4, 26, { armor: 2 }, 'Blows land 2 lighter.'),
  A('harness', "Castellan's Harness", 5, 40, { armor: 2 }, 'Blows land 2 lighter.'),
  C('die', 'Loaded Die', 2, { hand: { pair: 1 } }, 'Pairs strike +1.'),
  C('skulls', 'Twin Skulls', 1, { hand: { twopair: 1 } }, 'Two Pair strikes +1.'),
  C('knot', "Hangman's Knot", 2, { hand: { three: 2 } }, 'Three of a Kind strikes +2.'),
  C('road', "Pilgrim's Road", 1, { hand: { straight: 4 } }, 'Straights strike +4.'),
  C('opal', 'Blood Opal', 1, { hand: { flush: 5 } }, 'Flushes strike +5.'),
  C('fullb', 'Full Barrow', 2, { hand: { full: 5, four: 4 } }, 'Full Houses strike +5, Four of a Kind +4.'),
  C('whet', 'Whetstone', 1, { rune: { 0: 1 } }, 'Blades rend a step harder.'),
  C('heart', 'Ember Heart', 1, { rune: { 1: 1 } }, 'Embers burn a step hotter.'),
  C('bell', 'Drowned Bell', 2, { rune: { 2: 1 } }, 'Tides chill a step deeper.'),
  C('dust', 'Grave Dust', 1, { rune: { 3: 1 } }, 'Graves leech a step more.'),
  C('sleeve', "Gambler's Sleeve", 3, { handSize: 1 }, 'Hold one more card.'),
  C('coin', 'Hollow Coin', 2, { startWild: 1 }, 'Begin each fight holding a Hollow card.'),
  C('tooth', 'Vampire Tooth', 3, { steal: 0.1 }, 'Mend a tenth of every blow you land.'),
  C('seal', 'Hedge Seal', 1, { thorns: 2 }, 'Whoever strikes you takes 2.'),
  C('troll', 'Trollblood Phial', 2, { regen: 2 }, 'Mend 2 at the start of your turn.'),
  C('lens', "Seer's Lens", 1, { rim: 0.5 }, 'Lines along the rim hit half again as hard.'),
  C('first', 'First Blood', 2, { firstBlood: 1 }, 'Your first struck line of a fight hits double.'),
  C('purse', "Miser's Purse", 1, { goldPct: 0.3 }, 'Find 30% more gold.'),
  C('beads', 'Prayer Beads', 1, { res: 4 }, 'Begin each fight with 4 Resolve.'),
  C('knife', 'Crooked Knife', 2, { diag: 0.5 }, 'Diagonals hit half again as hard.'),
  C('censer', 'Vigil Censer', 2, { resLine: 1 }, 'A struck line gives 1 more Resolve.'),
];
export const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
export const price = it => [0, 40, 70, 105, 145, 190][it.tier] + (it.slot === 'charm' ? 0 : 10);

export const TRAITS = {
  armoured: { name: 'Armoured', text: 'Blows against it land lighter.' },
  cunning: { name: 'Cardsharp', text: 'Holds five cards and plays them well.' },
  regen: { name: 'Mending', text: 'Mends at the start of its turn.' },
  furious: { name: 'Furious', text: 'Below half life it hits a third harder.' },
  thorned: { name: 'Barbed', text: 'Striking it hurts.' },
  quick: { name: 'Quick', text: 'Takes the first turn.' },
  att0: { name: 'Bladed', text: 'Its Blades rend a step harder.' },
  att1: { name: 'Fireborn', text: 'Its Embers burn a step hotter.' },
  att2: { name: 'Rimebound', text: 'Its Tides chill a step deeper.' },
  att3: { name: 'Gravebound', text: 'Its Graves leech a step more.' },
};

// A foe's style: its plan (how its wits weigh a move: `ai` in battle.js `think`) and the skills that come round every `every` turns;
// a lord of the later lands wears its own `traits` (TRAITS) rather than one by chance.
export const STYLES = {
  brawler: { name: 'Brawler', plan: 'Takes the hardest blow on the Slab and never minds what it leaves you.', ai: { deny: 0 }, skills: ['howl'], every: 4 },
  mender: { name: 'Mender', plan: 'Plays a patient game and knits its wounds.', ai: { deny: 0.5 }, skills: ['mend'], every: 3 },
  cutpurse: { name: 'Cutpurse', plan: 'Spoils the lines it reckons you want, and lifts your best card.', ai: { deny: 0.9 }, skills: ['filch'], every: 4 },
  leech: { name: 'Bloodletter', plan: 'Trades blows gladly: it drinks back what it loses.', ai: { deny: 0.2 }, skills: ['drain'], every: 3 },
  hexer: { name: 'Hexer', plan: 'Chases its suits to wake their runes, and spits venom.', ai: { deny: 0.3, rune: 1.5 }, skills: ['venom'], every: 4 },
  gambler: { name: 'Gambler', plan: 'Scorns a small hand and waits for a great one, with a Hollow card up its sleeve.', ai: { deny: 0.4, hold: 1 }, skills: ['stack'], every: 5 },
  warden: { name: 'Warden', plan: 'Fouls every line you want and stands behind a guard.', ai: { deny: 1.3 }, skills: ['bulwark'], every: 3 },
  sealer: { name: 'Sealer', plan: 'Seals the stones it reckons you were about to use.', ai: { deny: 0.8 }, skills: ['seal'], every: 3 },
  rimer: { name: 'Rimebinder', plan: 'Chills your hand so that your blows land lighter.', ai: { deny: 0.6, rune: 0.6 }, skills: ['frost'], every: 3 },
  trickster: { name: 'Trickster', plan: 'Tears up the middle of the Slab just as you have read it.', ai: { deny: 1 }, skills: ['jumble'], every: 3 },
  // the lords of the five lands
  warlord: { name: 'Warlord', plan: 'Howls, then strikes two lines in a turn. Keep your life high when the Onslaught comes.', ai: { deny: 0.3 }, skills: ['howl', 'onslaught'], every: 3 },
  gravecaller: { name: 'Gravecaller', plan: 'Deals itself Hollow cards and drinks your life between hands.', ai: { deny: 0.6, hold: 0.5 }, skills: ['stack', 'drain'], every: 3 },
  castellan: { name: 'Castellan', plan: 'A wall: guard upon guard, and seals on the stones you need.', ai: { deny: 1.3 }, skills: ['bulwark', 'seal'], every: 2, perks: { seals: 2 }, traits: ['armoured', 'thorned'] },
  deepone: { name: 'Deep One', plan: 'Churns the Slab, chills your blows, poisons the water and drinks deep.', ai: { deny: 0.9, rune: 0.8 }, skills: ['jumble', 'frost', 'venom', 'drain'], every: 2, perks: { deepFrost: 1 }, traits: ['att2', 'regen'] },
  dealer: { name: 'The Dealer', plan: 'Every trick of the road at once: it steals, stacks, seals and strikes twice.', ai: { deny: 1 }, skills: ['filch', 'stack', 'seal', 'onslaught'], every: 2, perks: { seals: 2 }, traits: ['cunning', 'quick'] },
};

// The road: five lands of Velscour, one winding path through each, twelve stops ending in its lord. `styles`: who fights how there.
export const CHAPTERS = [
  { id: 'road', name: 'The Herrington Road', sub: 'Goblins in the hedgerows', tex: 'castle_mossy', hue: '#3c4a2a', styles: { mobs: ['brawler', 'mender'], elite: ['cutpurse'], boss: 'warlord' }, land: ['#4c7a2c', '#2f5a22', '#c9a56a', '#59c8c0'],
    mobs: [['set2', 'goblins'], ['set2', 'kobolds'], ['set2', 'slimes']], elite: [['set2', 'warriors']], boss: [['set2', 'warriors']] },
  { id: 'barrow', name: 'Gallowmere Barrow', sub: 'The dead keep the old tables', tex: 'castle_basalt', hue: '#3a3550', styles: { mobs: ['leech', 'hexer', 'gambler', 'mender'], elite: ['gambler'], boss: 'gravecaller' }, land: ['#4a5a5e', '#2c3a44', '#a39a86', '#7a8fd0'],
    mobs: [['set1', 'skeletons'], ['set1', 'bone_horrors'], ['set2', 'undead']], elite: [['set1', 'liches']], boss: [['set2', 'titans']] },
  { id: 'keep', name: 'Thornwall Keep', sub: 'A garrison that never stood down', tex: 'castle_ashlar', hue: '#4a3b30', styles: { mobs: ['warden', 'cutpurse', 'sealer', 'leech'], elite: ['sealer', 'warden'], boss: 'castellan' }, land: ['#7a6a48', '#54432c', '#c9b48a', '#6fb0c8'],
    mobs: [['castle', 'creatures_1'], ['castle', 'creatures_2']], elite: [['set1', 'flesh_brutes'], ['set1', 'demons']], boss: [['castle', 'bosses']] },
  { id: 'depths', name: "The Depths' Edge", sub: 'Where the wells go down', tex: 'castle_iron', hue: '#23404a', styles: { mobs: ['rimer', 'trickster', 'hexer', 'gambler'], elite: ['trickster', 'rimer'], boss: 'deepone' }, land: ['#2c6a6e', '#1c4450', '#8fa8a0', '#3ad0e0'],
    mobs: [['depths_edge', 'monsters_1'], ['depths_edge', 'monsters_2']], elite: [['set1', 'tentacles'], ['set1', 'eyes']], boss: [['depths_edge', 'bosses']] },
  { id: 'castle', name: 'Castle Velscour', sub: 'The last table', tex: 'castle_brick', hue: '#4a2326', styles: { mobs: ['warden', 'trickster', 'gambler', 'cutpurse', 'sealer', 'rimer', 'hexer'], elite: ['gambler', 'trickster', 'warden'], boss: 'dealer' }, land: ['#6a2c34', '#3c1820', '#b08a7a', '#e0603a'],
    mobs: [['dungeon_horrors', 'gaols_and_oubliettes'], ['dungeon_horrors', 'sacristies'], ['dungeon_horrors', 'sealed_sanctuaries'], ['dungeon_horrors', 'glass_and_mirror_halls']],
    elite: [['set2', 'fiends'], ['set2', 'dragons']], boss: [['dungeon_horrors', 'bosses_gaol_and_barracks'], ['dungeon_horrors', 'bosses_fungal_and_occult']] },
];
export const ROAD = ['fight', 'fight', 'shrine', 'fight', 'fight', 'elite', 'shop', 'fight', 'fight', 'fight', 'camp', 'boss'];

let BEST = null;
export function setBestiary(json) {
  const by = {};
  json.rows.forEach((r, i) => { (by[r[12] + '/' + r[13]] ||= []).push(i); });
  BEST = { rows: json.rows, files: json.files, by };
}
/** A creature's picture: { file, x, y, w, h } in the sheet under assets/. */
export function artOf(i) { const r = BEST.rows[i]; return { file: BEST.files[r[2]], x: r[3], y: r[4], w: r[5], h: r[6], name: r[1], el: r[11], arch: r[9], grp: r[13] }; }
export function pickCreature(pools, R, avoid = []) {
  let list = [];
  for (const p of pools) list = list.concat(typeof p === 'string' ? [] : (BEST.by[p[0] + '/' + p[1]] || []));
  if (!list.length) list = BEST.by['set2/warriors'];
  const ok = list.filter(i => !avoid.includes(i));
  return R.pick(ok.length ? ok : list);
}
