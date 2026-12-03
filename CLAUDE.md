# ACES OF THE HOLLOW — notes for Claude sessions

A portrait card duel in Velscour's world. Plain JavaScript ES modules, DOM + CSS, no build step, no dependencies.
Its own design, not a port of any other game: keep it so.

## Run / test
```bash
python3 -m http.server 8200               # from the repo root; dev: /?cls=wizard&ch=2&row=6&gold=300&fast
node tools/check.mjs [runs=40] [-v]       # the hand reader, then whole runs on auto-play per calling (how far, life lost a fight)
python3 tools/gather.py /path/to/hollowbound   # assets/ from a Hollowbound checkout: only what data.js and audio.js name; also src/foley.js
python3 tools/import.py /path/to/velscour      # the pedlar and the chests (assets/props) from a Velscour checkout
python3 tools/cardkit/make_kit.py              # dist/aces-card-art-kit.zip: the card-art kit handed to an outside painter
python3 tools/cardkit/to_game.py [return.zip]  # assets/cards/ from the kit's painted parts (placeholders for any not painted)
python3 tools/icon.py                          # favicon, app icons and the link-preview card, cut from assets/ui/title.webp
```
`window.ACES = { G, BT, RUN }` is the debug hook. Save: one localStorage entry, `aces_of_the_hollow_v1`.

## The game
You and a foe share one deck and a 5 x 5 Slab, lay up to two cards a turn on any empty stone, and whoever lays the fifth card
of a row, column or long diagonal strikes with that poker hand (Attack x the hand); the line then burns away. Three or more of a
suit in a struck line wake its rune (Blades rend, Embers burn, Tides chill, Graves leech). A Hollow card is wild. A run is five
chapters of eight stops (fights, a champion, camp, pedlar, shrine, the land's lord) with six callings, a weapon, an armour and
three charms.

## Layout
- `src/cards.js` deck and `evalLine`; `battle.js` the rules as pure functions returning events (`place`, `endTurn`, `redraw`,
  `useSkill`, `peek`; `think` / `autoTurn` are the foe's wits and the headless player); `data.js` callings, items, traits,
  chapters (creatures by `[group, sheet]` of `assets/bestiary.json`); `run.js` the road, foes' numbers (`mkFoe`), spoils, shops;
  `main.js` every screen (the Slab is moved by the battle's events as they play; `gauges` lights the rim stud of a line at three
  and four cards, `hints` / `pair` show what a chosen card strikes now or with a second card); `audio.js` + `foley.js` (Hollowbound's
  sound models, copied by gather.py: do not edit here) and the music sets.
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
  patterns by script, geometry in `layout.json`. Suits map Blades ♠, Embers ♥, Tides ♦, Graves ♣. The painted parts come back
  as `aces-card-art-return.zip`: `to_game.py <zip>` lays them out into assets/cards (until then, placeholders).
- After changing numbers: `node tools/check.mjs` (the auto-player reads the Slab perfectly and never uses the targeted
  skills, so it undersells the Rogue, whose Palm is half its kit; it should win most runs, not all).
