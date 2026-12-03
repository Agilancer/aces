# Art bible

## The game, and why the cards look as they do

*Aces of the Hollow* is a card duel played on a phone held upright. You and a foe share one deck and lay cards on a
5 x 5 board of stones, the Slab. Five cards in a row, a column or a long diagonal are read as a poker hand, and
whoever laid the fifth strikes with it. So the cards are read **at a glance and small**: about 55 px wide on the
Slab and 70 px in the hand (see `previews/phone_size.png`). Rank and suit must jump out, and colour should tell the
suit before shape does. `reference/game_battle.jpg` shows the plain placeholder cards this art replaces.

The world is **Velscour**, a grim gothic land. The road runs from the goblin-haunted hedgerows of the Herrington
Road, through Gallowmere Barrow where the dead keep the old tables, past Thornwall Keep and its garrison that never
stood down, to the Depths' Edge where the wells go down, and ends at Castle Velscour, the last table. Its people are
hard, tired, proud and a little haunted. The game's other art is dark painted fantasy in tarnished iron and gold;
the cards are the parchment things in your hand: lighter, older, made by hand.

## The look

An antique deck, **engraved by hand and tinted with watercolour**, as if printed from copper plates in a gothic city
and coloured by an apprentice with a fine brush.

- **Line:** crisp sepia-black ink outlines, confident and even. Shading by fine hatching and cross-hatching, not
  airbrush. Outlines a little heavier around the outside of a form than inside it.
- **Colour:** translucent washes laid within the lines, the paper showing through the highlights. One suit colour per
  card, umber ink, and tarnished gold for crowns, hilts and trims. Few colours in any one image.
- **Paper:** warm aged parchment, cream to tan, a faint grain. No stains, tears or burnt edges.
- **Light:** soft, from the upper left, in every image.
- **Shapes:** bold, simple, strong silhouettes, no clutter. Every part must still read as a thumbnail.
- **Mood:** solemn, handsome, a little eerie. Never gory, never cute, never comic.

| | |
|---|---|
| ink | `#2a2114` umber-black |
| parchment | `#efe3c6` to `#d9c79c` |
| gold | `#b8892f` tarnished gold |
| Blades | `#39424f` slate steel |
| Embers | `#c4410c` ember red |
| Tides | `#176aa6` tide blue |
| Graves | `#6d2c9c` grave violet |
| the Hollow (jokers) | `#15111b` to `#2b2433` violet-black ground, `#d9c7ff` pale violet glow |

## The four suits

Each suit is a **standard suit**, so anyone can read it, and a **suit of Velscour**, with its own sigil and a rune
that wakes in the game. `templates/suits.png` shows both marks of each.

| Suit | Standard | Things of the suit | Materials | The game's sigil |
|---|---|---|---|---|
| **Blades** | ♠ spades | swords, mail, whetstones, banners, the garrison of Thornwall Keep | blued steel, iron, leather grips | an upright sword |
| **Embers** | ♥ hearts | hearths, forges, braziers, candles, cinders | wrought iron, brass, glowing coals | a teardrop flame with a curling tongue |
| **Tides** | ♦ diamonds | wells, rain, rivers, drowned bells, ice | frosted silver, shells, wet oilskin | a water drop |
| **Graves** | ♣ clubs | barrows, tombstones, bone, ravens, grave candles, ivy | violet marble, bone, black lace | a round-topped tombstone with a cross |

## The parts

**Card face** (`face_frame`). The blank parchment front every suited card is printed on: a thin double ink border
with small corner flourishes, the inside empty and evenly light. It is the most-seen image in the game, so it must
be quiet. `templates/guide_face_frame.png` shows where the indices and pips go.

**Pips** (`pip_blades` and the rest). One per suit, printed up to ten times on a card and as small as a fingernail.
The exact classic silhouette (`templates/pip_*_shape.png`) with the suit's material inside it: two or three tones,
one highlight, a clean dark outline, a transparent background.

**Aces** (`ace_*`). The grandest image of each suit: the standard symbol made large and ornate, with the game's
sigil set inside it (`templates/ace_*_shape.png` shows where). Small ornaments may hug the outline, but the whole
must still read at a glance as ♠, ♥, ♦ or ♣.

**Court figures** (`court_*_j`, `_q`, `_k`). Half-length portraits, head down to the waist, which the script
repeats upside down below the waist as on a standard double-ended court card. Same framing for all twelve: head near
the top centre, hands and what they hold in the middle, the waist on the bottom edge. Plain parchment behind them
with a faint wash of the suit colour. They face as listed, so that the cards in a hand turn toward each other.

| Card | Who | Look | Holds | Faces |
|---|---|---|---|---|
| J of Blades | a young sellsword of Thornwall Keep | short dark hair, scarred cheek, gambeson, slate tabard | a notched falchion on the shoulder | left |
| Q of Blades | a duellist-captain | silver crown braid, iron circlet of blade points, slate coat over mail | a rapier upright in salute | right |
| K of Blades | the old Castellan of Thornwall | grey forked beard, crown of sword points, plate pauldrons | a greatsword point-down | left |
| J of Embers | a lamplighter youth | soot smudges, auburn hair, leather apron, ember scarf | a brass lamplighter's pole, flame at the tip | right |
| Q of Embers | a hearth-priestess | copper hair, crown of iron flames, ember robes | a glowing censer trailing smoke | left |
| K of Embers | the Ash King, a smith-lord | short dark beard with sparks, iron crown with coal-red stones | a smith's hammer across the chest | right |
| J of Tides | a ferryman's lad | oilskin hood, sea-blue cloak, rain-wet hair, rope coil | a small storm lantern | left |
| Q of Tides | the Drowned Queen | pale, hair drifting as under water, crown of frosted silver and shells | a small bronze bell on a cord | right |
| K of Tides | the Well-Lord | long white beard falling like water, crown of icicle points | a tall hooked staff | left |
| J of Graves | a young gravedigger | hollow cheeks, patched violet hood | a spade and a candle-lantern | right |
| Q of Graves | a mourning abbess | serene pale face, black lace veil, violet robes | a grave candle and bone beads | left |
| K of Graves | the Barrow King | gaunt grey face, faint violet eyes, tarnished crown, fur mantle | a bone sceptre | right |

**Jokers** (`joker_big`, `joker_little`). The two wild cards: **the Hollow Jester**, a tall gaunt jester seen from
the knees up, in a four-colour motley (one colour per suit), a three-pointed cap with brass bells, a marotte in
hand, and a smooth porcelain mask with the Hollow sigil (a ring with a dot in it) glowing on its brow. The Big Joker
is in full colour; the Little Joker is the same figure in pale silver-violet ink only, like its ghost. Both stand on
a dark violet-black ground, which makes them the odd cards of the deck at a glance. Their top-left and bottom-right
corners stay dark and empty for JOKER (`templates/guide_joker.png`).

**Back** (`back`). Charcoal-black lacquered leather tooled with a fine diamond lattice, a tarnished-gold filigree
border, and a round medallion holding the Hollow sigil. It must look the same upside down. It is seen often and
small, so rich but quiet. The optional chapter backs (`back_road` ... `back_castle`) keep the same layout and change
only the lacquer's colour and the medallion's picture.

## Keeping 24 images one deck

- Approve the style test (`pip_blades`, `court_blades_k`) first, then hold every new image up against it.
- The same ink weight, paper tone, light direction and level of detail in every image.
- Pips: all four the same size in their frame, the same outline weight, the same number of tones.
- Courts: the same head size and the same crop on all twelve. Each suit's three figures share its colour and
  materials; the twelve together use only the palette above.
- When an image drifts, say what to match: "same paper and ink as the approved King of Blades".

## Checklist

Run `python3 cardkit.py build`, then look at `previews/contact_sheet.jpg` and `previews/phone_size.png`:

- [ ] No letters, numbers or words anywhere in the paintings (the script adds the corner indices).
- [ ] Every pip reads as ♠ ♥ ♦ ♣ at phone size, in its suit's colour.
- [ ] Pip and ace edges are clean: no white halo, no leftover background.
- [ ] Court faces are clear at hand size, and the two halves meet cleanly at the waist.
- [ ] The card face is plain enough for pips and corner indices to read on it.
- [ ] The jokers are plainly the odd ones out, and JOKER in their corners is legible.
- [ ] The back looks the same upside down.
- [ ] All the cards look like one deck.
