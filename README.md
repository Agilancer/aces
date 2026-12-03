# Aces of the Hollow

A card duel for a phone held upright, set in the world of **Velscour**.

You and your foe share one deck and a Slab of twenty-five stones. Lay up to two cards a turn on any empty
stones; the moment a row, a column or a long diagonal holds five cards it is read as a poker hand, and
whoever laid the fifth card strikes with it. Then the line burns away. Three or more cards of a suit in a
struck line wake its rune: Blades rend, Embers burn, Tides chill, Graves leech.

Six callings, five chapters of eight stops each (fights, a champion, a campfire, a pedlar, a shrine and the
land's lord), a weapon, an armour and three charms to find on the way to Castle Velscour.

## Run
```bash
python3 -m http.server 8200      # from the repo root, then http://localhost:8200/
node tools/check.mjs [runs] [-v] # the hand reader, then whole runs on auto-play for every calling
```
Plain JavaScript modules, DOM and CSS; no build step, no dependencies. Any modern browser.

Art, creatures, sound and music are Velscour's and Hollowbound's (`tools/gather.py`).
