# ACES OF THE HOLLOW — notes for Claude sessions

A portrait card duel in Velscour's world. Plain JavaScript ES modules, DOM + CSS, no build step, no dependencies.
Its own design, not a port of any other game: keep it so.

## Run / test
```bash
python3 -m http.server 8200               # from the repo root; dev: /?cls=wizard&ch=2&row=6&gold=300&fast (&turbo: no waits, for play-tests)
node tools/check.mjs [runs=40] [-v]       # the hand reader, then whole runs on auto-play per calling (fights won by land and by foe style;
                                          #   -v also what the rules were seen doing; --cls=a,b --asc=n --json to split and merge runs)
node tools/wits.mjs [fights=180] [-v]     # the wits: every choice in real fights held up against the rules (legal pairs, forecasts, hidden hands)
python3 tools/gather.py /path/to/hollowbound   # assets/ from a Hollowbound checkout: only what data.js and audio.js name; also src/foley.js
python3 tools/import.py /path/to/velscour      # the pedlar and the chests (assets/props) from a Velscour checkout
python3 tools/cardkit/make_kit.py              # dist/aces-card-art-kit.zip: the card-art kit handed to an outside painter
python3 tools/cardkit/to_game.py [return.zip]  # assets/cards/ rebuilt from the painted parts (tools/cardkit/painted, or a new return)
python3 tools/icon.py                          # favicon, app icons and the link-preview card, cut from assets/ui/title.webp
```
`window.ACES = { G, BT, RUN, auto }` is the debug hook (`auto()` plays the hero's turn on auto-play). Save: one localStorage entry, `aces_of_the_hollow_v1`.

## The game
You and a foe share one deck and a 5 x 5 Slab laid with green baize. Each round nine cards are dealt face up on its middle 3 x 3;
cards are laid only on the sixteen stones of the rim. A turn is one strike, and always two cards, never one: they lie across the
Slab from each other, on the two ends of a row, column or long diagonal through the middle (the rim's stones pair off in eight,
`ACROSS` in battle.js), bring it to five and strike with that poker hand (Attack x the hand). Cards stay, so each also stands in
the lines crossing it: a rim line either card finishes strikes too, with the rest, once both are down. When no two stones across
are left free, or both pass in a row, the Slab is swept and dealt anew. Hands are hidden both ways: the foe's is shown face
down, and each side's wits guess the other's from the cards they have not seen (`known` in battle.js; what a side was seen to
take, `shown`, is known). Three or more of a suit in a struck line wake its rune (Blades rend, Embers burn, Tides chill, Graves
leech; a Wizard's wake at two, and a charm or a blade only makes a woken rune bite harder); only a Tides flush freezes a turn,
and a thawed fighter plays its next two. No foe's turn takes more than `BURST` of the hero's life, and an Onslaught's second blow lands
a quarter lighter. A Hollow card is wild: the deck's two jokers are Hollow cards (54 cards), and skills or a charm conjure fleeting ones that
never go back into the deck; the wits weigh a joker's worth before spending it (`spendWild` in battle.js). The road is linear: five
lands of twelve numbered stops on a winding map (fights, a champion, shrine, pedlar, camp, the land's lord), each foe stronger than
the last and each with a style (`STYLES` in data.js: a plan for its wits and skills on a timer). Every fight is begun whole; a fall
means fighting that stop again (the foe keeps a bruise), and a win earns one to three stars. Six callings, a weapon, an armour and
three charms. The pedlar has a forge (once a visit) and, from the third land, a featured piece a tier ahead; the campfire whets,
hardens or tempers (once a journey, then brews a draught). A journey is begun at an ascension (`ASCENSIONS` in run.js:
Standard, Grim, Hollow), which `asc` carries into `mkFoe` and `fallFight`.

## Layout
- `src/cards.js` deck and `evalLine`; `battle.js` the rules as pure functions returning events (`place`, `endTurn`, `redraw`,
  `useSkill`, `peek`, `moves`; `FOE_SKILLS`; `think` / `autoTurn` are the foe's wits, bent by its style's `ai`, and the headless player); `data.js` callings, items, traits,
  chapters (creatures by `[group, sheet]` of `assets/bestiary.json`); `run.js` the road, foes' numbers (`mkFoe`, the `FOE` curve), stars, falls, spoils, shops;
  `main.js` every screen (the map is drawn by `mapSVG` from the land's colours; the Slab is moved by the battle's events as they
  play; `hints` marks the stones a card may go on: what it would strike is never foretold); `audio.js` + `foley.js` (Hollowbound's
  sound models, copied by gather.py: do not edit here) and the music sets.
- `src/fx.js` the effects layer, a port in spirit of Velscour's fxkit: one canvas over the battle screen (glow sprites, particles,
  forked lightning, crescent smears, ribbons, hit-stop, shake, flash), sized in tenths of the column like the CSS. `strikes.js` says
  who strikes how: each calling's blow by the line's rank and suits, each foe's by its creature (`arch`, element and sheet from
  bestiary.json, read by `artOf`), and riders for the runes it wakes. Effects decide nothing and resolve at the moment of impact;
  turbo turns them off, `fast` / brisk speed them up, and reduced motion drops the shake and dims the flashes.
- `css/aces.css`: 1rem is a 39th of the play column (`fit` in main.js), so sizes are tenths of a 390-wide phone; cards are
  sized in em. The metal is Hollowbound's kit (`assets/ui/hb`): a frame is a thin lip, a button a chamfered plate, whatever
  holds a picture a riveted socket; parchment is for the cards.
- Pictures: weapons are held-gear icons (`HELD` in data.js), charms goods and gems (`GOODS`), skills a cell of
  `assets/ui/skills/<class>_skills.png` (`icon: [col, row]`). A new creature pool, class, held set, good, texture or track named
  in data.js / audio.js needs `gather.py` run again.
- Cards are pictures, `assets/cards/<id>.webp` (`blades_a`, `tides_10`, `graves_k`, `joker_big`, `back`: whole standard cards
  for the hand and title) and `assets/cards/board/<id>.webp` (the Slab's thumbnails: the same card with a jumbo rank); `cardHTML`
  in main.js picks them, a Hollow card being a joker. They come from `tools/cardkit/`: `content.py` is the art style and every
  part's prompt; `kit/` is the kit handed to the painter, whose `cardkit.py` lays painted parts (a pip per suit, ace emblems,
  twelve double-ended court figures, the blank face, two jokers, the back) out as a standard deck, corner indices and pip
  patterns by script, geometry in `layout.json`. Suits map Blades ♠, Embers ♥, Tides ♦, Graves ♣. The painted parts are kept
  in `tools/cardkit/painted/parts`; a painted court is faded into the card's stock with no frame, and on the Slab's
  thumbnail its head sits in a frame of the suit's shape (in cardkit.py, `HEAD` is each painting's measured head and `MEDAL` where and how big it goes in each shape). A new return
  (`aces-card-art-return.zip` or its folder) goes through `to_game.py <zip>`, which empties assets/cards first: never
  leave a return inside it, and copy its parts into `painted/`.
- After changing the rules or the wits: `node tools/wits.mjs`. After changing numbers: `node tools/check.mjs -v` (the
  auto-player reads the Slab perfectly and guesses the foe's hand as the foe guesses yours, so it outplays most people).
  Aim (`FOE` in run.js: a step up past the first land, champions and lords by land, foes' wits sharp from the start): ordinary
  fights won ~94% in the first land with about two thirds of life left, and ~77% in the last; champions from ~85% to ~55%,
  lords from ~88% to ~50%, each kind harder land by land; every calling finishing, with about ten falls a run
  (the stop is fought again, the foe 10% bruised a fall, and that stop earns two stars at most), the callings within two falls
  of each other, and under 200 gold left at the end. `-v` must show no tithe on a line read as nothing, no Bloodlust that
  struck once, no Filch that left the hero short of a pair, and freezes no more than the Tides flushes struck.
