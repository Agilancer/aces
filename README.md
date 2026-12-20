# Aces of the Hollow

A card duel for a phone held upright, set in the world of **Velscour**.

You and your foe share one deck and a Slab of twenty-five stones, nine cards dealt face up on its middle.
Each turn you lay two cards on the rim, across the Slab from each other: on the two ends of a row, a column
or a long diagonal through the middle, which brings it to five. It is read as a poker hand and you strike
with it, and with any line along the rim your two cards finished. Hands are hidden both ways. Three or
more cards of a suit in a struck line wake its rune: Blades rend, Embers burn, Tides chill, Graves leech.
The deck's two jokers are wild. Every blow crosses the Slab as the striker's own: a calling's blade, arrows
or spell, a creature's claws, breath or bolt.

Six callings, five lands of twelve stops each (fights, a champion, a campfire, a pedlar, a shrine and the
land's lord), a weapon, an armour and three charms to find on the way to Castle Velscour.

## Run
```bash
python3 -m http.server 8200      # from the repo root, then http://localhost:8200/
node tools/check.mjs [runs] [-v] # the hand reader, then whole runs on auto-play for every calling
node tools/wits.mjs [fights]     # the wits held up against the rules, jokers included
```
Plain JavaScript modules, DOM and CSS; no build step, no dependencies. Any modern browser.

Art, creatures, sound and music are Velscour's and Hollowbound's (`tools/gather.py`).
