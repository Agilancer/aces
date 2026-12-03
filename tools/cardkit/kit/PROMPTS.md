# Prompts

Every part to paint, in the order to paint it. Each block below is the **whole** prompt: style, suit, subject and the
technical rules together, ready to paste into an image tool. (`python3 cardkit.py prompt <id>` prints the same.)

Paint in this order: the style test (pip_blades and court_blades_k) first, then face_frame, the other three pips, the four aces, joker_big, joker_little, back, and the remaining eleven court figures. Optional parts last, if wanted.

After each image: save it as the file name given (into `parts/`), or run `python3 cardkit.py add <image> <id>`.

| # | Save as | What | Size | Background |
|---|---|---|---|---|
| 1 | `parts/pip_blades.png` | Blades pip (♠) | 1024x1024 | transparent |
| 2 | `parts/court_blades_k.png` | King of Blades (K) | 1024x1024 | plain |
| 3 | `parts/face_frame.png` | Card face (blank front) | 1024x1536 | full card |
| 4 | `parts/pip_embers.png` | Embers pip (♥) | 1024x1024 | transparent |
| 5 | `parts/pip_tides.png` | Tides pip (♦) | 1024x1024 | transparent |
| 6 | `parts/pip_graves.png` | Graves pip (♣) | 1024x1024 | transparent |
| 7 | `parts/ace_blades.png` | Ace of Blades emblem | 1024x1024 | transparent |
| 8 | `parts/ace_embers.png` | Ace of Embers emblem | 1024x1024 | transparent |
| 9 | `parts/ace_tides.png` | Ace of Tides emblem | 1024x1024 | transparent |
| 10 | `parts/ace_graves.png` | Ace of Graves emblem | 1024x1024 | transparent |
| 11 | `parts/joker_big.png` | Big Joker (full colour) | 1024x1536 | full card |
| 12 | `parts/joker_little.png` | Little Joker (one colour) | 1024x1536 | full card |
| 13 | `parts/back.png` | Card back | 1024x1536 | full card |
| 14 | `parts/court_blades_j.png` | Knave of Blades (J) | 1024x1024 | plain |
| 15 | `parts/court_blades_q.png` | Queen of Blades (Q) | 1024x1024 | plain |
| 16 | `parts/court_embers_j.png` | Knave of Embers (J) | 1024x1024 | plain |
| 17 | `parts/court_embers_q.png` | Queen of Embers (Q) | 1024x1024 | plain |
| 18 | `parts/court_embers_k.png` | King of Embers (K) | 1024x1024 | plain |
| 19 | `parts/court_tides_j.png` | Knave of Tides (J) | 1024x1024 | plain |
| 20 | `parts/court_tides_q.png` | Queen of Tides (Q) | 1024x1024 | plain |
| 21 | `parts/court_tides_k.png` | King of Tides (K) | 1024x1024 | plain |
| 22 | `parts/court_graves_j.png` | Knave of Graves (J) | 1024x1024 | plain |
| 23 | `parts/court_graves_q.png` | Queen of Graves (Q) | 1024x1024 | plain |
| 24 | `parts/court_graves_k.png` | King of Graves (K) | 1024x1024 | plain |
| 25 | `parts/back_road.png` | Card back, chapter 1: The Herrington Road *(optional)* | 1024x1536 | full card |
| 26 | `parts/back_barrow.png` | Card back, chapter 2: Gallowmere Barrow *(optional)* | 1024x1536 | full card |
| 27 | `parts/back_keep.png` | Card back, chapter 3: Thornwall Keep *(optional)* | 1024x1536 | full card |
| 28 | `parts/back_depths.png` | Card back, chapter 4: The Depths' Edge *(optional)* | 1024x1536 | full card |
| 29 | `parts/back_castle.png` | Card back, chapter 5: Castle Velscour *(optional)* | 1024x1536 | full card |
| 30 | `parts/face_frame_blades.png` | Card face for Blades only *(optional)* | 1024x1536 | full card |
| 31 | `parts/face_frame_embers.png` | Card face for Embers only *(optional)* | 1024x1536 | full card |
| 32 | `parts/face_frame_tides.png` | Card face for Tides only *(optional)* | 1024x1536 | full card |
| 33 | `parts/face_frame_graves.png` | Card face for Graves only *(optional)* | 1024x1536 | full card |

## 1. `pip_blades`: Blades pip (♠)

- **Save as:** `parts/pip_blades.png`
- **Size:** 1024x1024, transparent background (or flat pure white)
- **Used for:** Every pip on the Blades 2 to 10, and the small symbol beside each Blades court figure.
- **Layout reference:** `templates/pip_blades_shape.png` (the exact silhouette)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: BLADES, the spade suit (♠). Colour: slate steel #39424f with cold blue-grey steel highlights. World: the iron garrison of Thornwall Keep: swords, mail, whetstones, banners. Its rune is Rend.

Subject: A single spade suit symbol (♠) forged from dark blued steel: the spade's leaf is a broad blade with a thin bright edge and a fuller groove running down its centre; the short flared stem is like a wrapped grip. Exactly the classic spade silhouette.

Square 1024x1024. Transparent background (if transparency is not possible: a flat pure white background and nothing else). One symbol only, centred, about 85% of the image height, exactly symmetrical left to right, with a clean dark ink outline. No shadow, glow, sparks or drips outside the outline; no frame. It is printed as small as a fingernail, so keep the inside bold and simple: two or three tones, one highlight.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 2. `court_blades_k`: King of Blades (K)

- **Save as:** `parts/court_blades_k.png`
- **Size:** 1024x1024
- **Used for:** The King of Blades.
- **Layout reference:** `templates/guide_court.png` (the trims, the waist line, the corner kept plain)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: BLADES, the spade suit (♠). Colour: slate steel #39424f with cold blue-grey steel highlights. World: the iron garrison of Thornwall Keep: swords, mail, whetstones, banners. Its rune is Rend.

Subject: The King of Blades: the old Castellan of Thornwall, a grey forked beard, an iron crown of sword points, heavy plate pauldrons over a slate surcoat. Both hands rest on the pommel of a greatsword held point-down in front of him. Facing three-quarters to the viewer's left.

Square 1024x1024. A half-length portrait for a double-ended court card: head and shoulders down to the waist, and the bottom edge of the image cuts across the figure's waist (the picture is repeated upside down below that edge, like the court cards of a standard deck). Head near the top-centre with a little space above the crown; both hands and the held object in the middle of the picture. About 65 px at the left and right edges is trimmed off, so keep the figure clear of them. Keep the top-left corner (about 260 px wide and 220 px tall) plain background: a small suit symbol is printed there. Background: plain parchment with a faint wash of the suit colour; no scenery, no frame, no border.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 3. `face_frame`: Card face (blank front)

- **Save as:** `parts/face_frame.png`
- **Size:** 1024x1536
- **Used for:** Under all 52 suited cards.
- **Layout reference:** `templates/guide_face_frame.png`

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Subject: The blank front of every playing card. Warm aged parchment with a very subtle paper grain, evenly lit, a little darker toward the edges. A thin double border of sepia ink lines inset about 3% from the edge, with small engraved flourishes in the four corners of the border only. Everything inside the border is empty plain parchment: no pictures, no symbols, no letters, no numbers.

Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow (the corners are rounded later). About 50 px at the top and at the bottom will be trimmed off. The whole inside stays plain, light, evenly toned parchment, because ink pips, letters and pictures are printed on top of it later.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 4. `pip_embers`: Embers pip (♥)

- **Save as:** `parts/pip_embers.png`
- **Size:** 1024x1024, transparent background (or flat pure white)
- **Used for:** Every pip on the Embers 2 to 10, and the small symbol beside each Embers court figure.
- **Layout reference:** `templates/pip_embers_shape.png` (the exact silhouette)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: EMBERS, the heart suit (♥). Colour: ember orange-red #c4410c with hot orange-gold cores. World: hearths, forges, candles, braziers, cinders. Its rune is Burn.

Subject: A single heart suit symbol (♥) of glowing embers: deep ember red at the rim warming to a hot orange-gold core, with one small flame-shaped highlight inside it. Exactly the classic heart silhouette.

Square 1024x1024. Transparent background (if transparency is not possible: a flat pure white background and nothing else). One symbol only, centred, about 85% of the image height, exactly symmetrical left to right, with a clean dark ink outline. No shadow, glow, sparks or drips outside the outline; no frame. It is printed as small as a fingernail, so keep the inside bold and simple: two or three tones, one highlight.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 5. `pip_tides`: Tides pip (♦)

- **Save as:** `parts/pip_tides.png`
- **Size:** 1024x1024, transparent background (or flat pure white)
- **Used for:** Every pip on the Tides 2 to 10, and the small symbol beside each Tides court figure.
- **Layout reference:** `templates/pip_tides_shape.png` (the exact silhouette)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: TIDES, the diamond suit (♦). Colour: deep tide blue #176aa6 with pale frost highlights. World: wells, rain, rivers, drowned bells, ice. Its rune is Chill.

Subject: A single diamond suit symbol (♦) like a cut gem of blue ice: deep tide-blue facets, pale frost highlights, a tiny droplet-shaped glint at its centre. Exactly the classic diamond silhouette, its four sides curving slightly inward.

Square 1024x1024. Transparent background (if transparency is not possible: a flat pure white background and nothing else). One symbol only, centred, about 85% of the image height, exactly symmetrical left to right, with a clean dark ink outline. No shadow, glow, sparks or drips outside the outline; no frame. It is printed as small as a fingernail, so keep the inside bold and simple: two or three tones, one highlight.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 6. `pip_graves`: Graves pip (♣)

- **Save as:** `parts/pip_graves.png`
- **Size:** 1024x1024, transparent background (or flat pure white)
- **Used for:** Every pip on the Graves 2 to 10, and the small symbol beside each Graves court figure.
- **Layout reference:** `templates/pip_graves_shape.png` (the exact silhouette)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: GRAVES, the club suit (♣). Colour: grave violet #6d2c9c with bone white and candlelight. World: barrows, tombstones, bone, ravens, grave candles. Its rune is Leech.

Subject: A single club suit symbol (♣) of carved violet grave-stone: three round lobes like the trefoil cross on an old tombstone, a short flared stem, a faint engraved cross on the top lobe. Exactly the classic club silhouette.

Square 1024x1024. Transparent background (if transparency is not possible: a flat pure white background and nothing else). One symbol only, centred, about 85% of the image height, exactly symmetrical left to right, with a clean dark ink outline. No shadow, glow, sparks or drips outside the outline; no frame. It is printed as small as a fingernail, so keep the inside bold and simple: two or three tones, one highlight.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 7. `ace_blades`: Ace of Blades emblem

- **Save as:** `parts/ace_blades.png`
- **Size:** 1024x1024, transparent background (or flat pure white)
- **Used for:** The centre of the Ace of Blades.
- **Layout reference:** `templates/ace_blades_shape.png` (the shape, with the game sigil inside)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: BLADES, the spade suit (♠). Colour: slate steel #39424f with cold blue-grey steel highlights. World: the iron garrison of Thornwall Keep: swords, mail, whetstones, banners. Its rune is Rend.

Subject: One great ornate spade (♠), the centrepiece of the Ace of Blades. The spade's leaf is a broad engraved steel blade with a fuller running up its middle; inlaid at its heart in tarnished gold is the Blades sigil: a single upright sword with a straight blade, a short crossguard and a round pommel. A small crown of iron thorns and a sprig of laurel curl around the base of the stem.

Square 1024x1024. Transparent background (if transparency is not possible: a flat pure white background and nothing else). One emblem only, centred, about 90% of the image height, symmetrical left to right, with a clean dark ink outline around the whole emblem. Small ornaments may sit inside or hug the outline, but the overall shape must still read at a glance as the classic suit symbol. No shadow, no frame.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 8. `ace_embers`: Ace of Embers emblem

- **Save as:** `parts/ace_embers.png`
- **Size:** 1024x1024, transparent background (or flat pure white)
- **Used for:** The centre of the Ace of Embers.
- **Layout reference:** `templates/ace_embers_shape.png` (the shape, with the game sigil inside)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: EMBERS, the heart suit (♥). Colour: ember orange-red #c4410c with hot orange-gold cores. World: hearths, forges, candles, braziers, cinders. Its rune is Burn.

Subject: One great ornate heart (♥), the centrepiece of the Ace of Embers: a heart of black wrought iron filled with glowing embers. At its centre burns the Embers sigil: a single tall flame shaped like a teardrop with a curling tongue, bright gold-orange. A few cinders drift upward but stay inside the heart's outline.

Square 1024x1024. Transparent background (if transparency is not possible: a flat pure white background and nothing else). One emblem only, centred, about 90% of the image height, symmetrical left to right, with a clean dark ink outline around the whole emblem. Small ornaments may sit inside or hug the outline, but the overall shape must still read at a glance as the classic suit symbol. No shadow, no frame.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 9. `ace_tides`: Ace of Tides emblem

- **Save as:** `parts/ace_tides.png`
- **Size:** 1024x1024, transparent background (or flat pure white)
- **Used for:** The centre of the Ace of Tides.
- **Layout reference:** `templates/ace_tides_shape.png` (the shape, with the game sigil inside)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: TIDES, the diamond suit (♦). Colour: deep tide blue #176aa6 with pale frost highlights. World: wells, rain, rivers, drowned bells, ice. Its rune is Chill.

Subject: One great ornate diamond (♦), the centrepiece of the Ace of Tides: a faceted gem of deep blue ice set in a bezel of frosted silver. Inside it hangs the Tides sigil: a single large water drop, with fine rings of ripples around its base. The classic diamond silhouette, four sides curving slightly inward.

Square 1024x1024. Transparent background (if transparency is not possible: a flat pure white background and nothing else). One emblem only, centred, about 90% of the image height, symmetrical left to right, with a clean dark ink outline around the whole emblem. Small ornaments may sit inside or hug the outline, but the overall shape must still read at a glance as the classic suit symbol. No shadow, no frame.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 10. `ace_graves`: Ace of Graves emblem

- **Save as:** `parts/ace_graves.png`
- **Size:** 1024x1024, transparent background (or flat pure white)
- **Used for:** The centre of the Ace of Graves.
- **Layout reference:** `templates/ace_graves_shape.png` (the shape, with the game sigil inside)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: GRAVES, the club suit (♣). Colour: grave violet #6d2c9c with bone white and candlelight. World: barrows, tombstones, bone, ravens, grave candles. Its rune is Leech.

Subject: One great ornate club (♣), the centrepiece of the Ace of Graves, carved from violet-veined grave marble: its three round lobes are a trefoil cross from an old tombstone, with ivy and a ribbon of grave-cloth twined round the stem. Inlaid at its centre in bone white is the Graves sigil: a round-topped tombstone bearing a cross.

Square 1024x1024. Transparent background (if transparency is not possible: a flat pure white background and nothing else). One emblem only, centred, about 90% of the image height, symmetrical left to right, with a clean dark ink outline around the whole emblem. Small ornaments may sit inside or hug the outline, but the overall shape must still read at a glance as the classic suit symbol. No shadow, no frame.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 11. `joker_big`: Big Joker (full colour)

- **Save as:** `parts/joker_big.png`
- **Size:** 1024x1536
- **Used for:** The big joker. In the game a joker is a Hollow card: wild, it stands for whatever card serves the line best.
- **Layout reference:** `templates/guide_joker.png`

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Subject: The Big Joker of the deck: the Hollow Jester, in full colour. A tall, gaunt jester seen from the knees up, standing in the middle of the card, in a motley of four colours: slate steel #39424f, ember red #c4410c, tide blue #176aa6 and grave violet #6d2c9c, one for each suit. A three-pointed cap tipped with small brass bells; a ruffled collar; in one hand a marotte (a jester's sceptre topped with a tiny carved jester's head). His face is a smooth pale porcelain mask with a sly painted smile; on its brow glows the Hollow sigil, a ring with a small dot in its middle, pale violet-white (#d9c7ff). The card's ground is dark violet-black (#15111b deepening to #2b2433) with a thin tarnished-gold border inset about 3% from the edge, faint smoke curling and a few tiny dim stars. The dark ground sets the jokers apart from every other card in the deck.

Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow. About 50 px at the top and at the bottom will be trimmed off. Keep the top-left corner and the bottom-right corner (each about 210 px wide and 500 px tall) dark and empty: the word JOKER is lettered there later, by script. Keep the figure inside the middle of the card, clear of those corners.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 12. `joker_little`: Little Joker (one colour)

- **Save as:** `parts/joker_little.png`
- **Size:** 1024x1536
- **Used for:** The little joker. In the game a joker is a Hollow card: wild, it stands for whatever card serves the line best.
- **Layout reference:** `templates/guide_joker.png`

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Subject: The Little Joker of the deck: the same Hollow Jester as the Big Joker, same pose, costume, mask and marotte, but drawn in one colour only: pale silver-violet ink and white highlights (#d9d2e6) on the dark violet-black ground (#15111b to #2b2433), like a ghost of the Big Joker. Only the Hollow sigil on the mask's brow (a ring with a small dot in its middle) glows, pale violet-white. A thin tarnished-silver border inset about 3% from the edge, faint smoke, a few tiny dim stars.

Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow. About 50 px at the top and at the bottom will be trimmed off. Keep the top-left corner and the bottom-right corner (each about 210 px wide and 500 px tall) dark and empty: the word JOKER is lettered there later, by script. Keep the figure inside the middle of the card, clear of those corners.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 13. `back`: Card back

- **Save as:** `parts/back.png`
- **Size:** 1024x1536
- **Used for:** The back of every card (the foe's hand is shown face down).
- **Layout reference:** `templates/guide_back.png`

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Subject: The back of every card. Deep charcoal-black lacquered leather (#17131a) tooled with a fine diamond lattice, a tarnished-gold filigree border inset about 5% from the edge with matching ornaments in all four corners, and in the centre a round medallion holding the Hollow sigil (a ring with a small dot in its middle) in pale gold. Rich but quiet: it is seen many times, often small.

Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow. About 50 px at the top and at the bottom will be trimmed off. The design must look the same when the card is turned upside down (180-degree rotational symmetry): mirror every ornament top to bottom and left to right.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 14. `court_blades_j`: Knave of Blades (J)

- **Save as:** `parts/court_blades_j.png`
- **Size:** 1024x1024
- **Used for:** The Jack of Blades.
- **Layout reference:** `templates/guide_court.png` (the trims, the waist line, the corner kept plain)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: BLADES, the spade suit (♠). Colour: slate steel #39424f with cold blue-grey steel highlights. World: the iron garrison of Thornwall Keep: swords, mail, whetstones, banners. Its rune is Rend.

Subject: The Knave of Blades: a young sellsword of Thornwall Keep, lean, short dark hair, a thin scar across one cheek, a quilted gambeson under a slate-blue tabard. A notched falchion rests on one shoulder; the other hand hooks a thumb in his sword belt. Facing three-quarters to the viewer's left.

Square 1024x1024. A half-length portrait for a double-ended court card: head and shoulders down to the waist, and the bottom edge of the image cuts across the figure's waist (the picture is repeated upside down below that edge, like the court cards of a standard deck). Head near the top-centre with a little space above the crown; both hands and the held object in the middle of the picture. About 65 px at the left and right edges is trimmed off, so keep the figure clear of them. Keep the top-left corner (about 260 px wide and 220 px tall) plain background: a small suit symbol is printed there. Background: plain parchment with a faint wash of the suit colour; no scenery, no frame, no border.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 15. `court_blades_q`: Queen of Blades (Q)

- **Save as:** `parts/court_blades_q.png`
- **Size:** 1024x1024
- **Used for:** The Queen of Blades.
- **Layout reference:** `templates/guide_court.png` (the trims, the waist line, the corner kept plain)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: BLADES, the spade suit (♠). Colour: slate steel #39424f with cold blue-grey steel highlights. World: the iron garrison of Thornwall Keep: swords, mail, whetstones, banners. Its rune is Rend.

Subject: The Queen of Blades: a duellist-captain with silver-grey hair in a crown braid beneath a narrow iron circlet of small blade points, a high-collared slate coat over fine mail. She holds a slender rapier upright before her in salute. Facing three-quarters to the viewer's right.

Square 1024x1024. A half-length portrait for a double-ended court card: head and shoulders down to the waist, and the bottom edge of the image cuts across the figure's waist (the picture is repeated upside down below that edge, like the court cards of a standard deck). Head near the top-centre with a little space above the crown; both hands and the held object in the middle of the picture. About 65 px at the left and right edges is trimmed off, so keep the figure clear of them. Keep the top-left corner (about 260 px wide and 220 px tall) plain background: a small suit symbol is printed there. Background: plain parchment with a faint wash of the suit colour; no scenery, no frame, no border.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 16. `court_embers_j`: Knave of Embers (J)

- **Save as:** `parts/court_embers_j.png`
- **Size:** 1024x1024
- **Used for:** The Jack of Embers.
- **Layout reference:** `templates/guide_court.png` (the trims, the waist line, the corner kept plain)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: EMBERS, the heart suit (♥). Colour: ember orange-red #c4410c with hot orange-gold cores. World: hearths, forges, candles, braziers, cinders. Its rune is Burn.

Subject: The Knave of Embers: a soot-smudged lamplighter youth with tousled auburn hair, a leather apron and an ember-orange scarf, holding a long brass lamplighter's pole with a small flame at its hooked tip. Facing three-quarters to the viewer's right.

Square 1024x1024. A half-length portrait for a double-ended court card: head and shoulders down to the waist, and the bottom edge of the image cuts across the figure's waist (the picture is repeated upside down below that edge, like the court cards of a standard deck). Head near the top-centre with a little space above the crown; both hands and the held object in the middle of the picture. About 65 px at the left and right edges is trimmed off, so keep the figure clear of them. Keep the top-left corner (about 260 px wide and 220 px tall) plain background: a small suit symbol is printed there. Background: plain parchment with a faint wash of the suit colour; no scenery, no frame, no border.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 17. `court_embers_q`: Queen of Embers (Q)

- **Save as:** `parts/court_embers_q.png`
- **Size:** 1024x1024
- **Used for:** The Queen of Embers.
- **Layout reference:** `templates/guide_court.png` (the trims, the waist line, the corner kept plain)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: EMBERS, the heart suit (♥). Colour: ember orange-red #c4410c with hot orange-gold cores. World: hearths, forges, candles, braziers, cinders. Its rune is Burn.

Subject: The Queen of Embers: a hearth-priestess, copper-red hair bound under a crown of wrought-iron flames, ember-red robes with gold embroidery. She cradles a glowing brass censer trailing a ribbon of smoke. Facing three-quarters to the viewer's left.

Square 1024x1024. A half-length portrait for a double-ended court card: head and shoulders down to the waist, and the bottom edge of the image cuts across the figure's waist (the picture is repeated upside down below that edge, like the court cards of a standard deck). Head near the top-centre with a little space above the crown; both hands and the held object in the middle of the picture. About 65 px at the left and right edges is trimmed off, so keep the figure clear of them. Keep the top-left corner (about 260 px wide and 220 px tall) plain background: a small suit symbol is printed there. Background: plain parchment with a faint wash of the suit colour; no scenery, no frame, no border.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 18. `court_embers_k`: King of Embers (K)

- **Save as:** `parts/court_embers_k.png`
- **Size:** 1024x1024
- **Used for:** The King of Embers.
- **Layout reference:** `templates/guide_court.png` (the trims, the waist line, the corner kept plain)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: EMBERS, the heart suit (♥). Colour: ember orange-red #c4410c with hot orange-gold cores. World: hearths, forges, candles, braziers, cinders. Its rune is Burn.

Subject: The King of Embers: the Ash King, a broad smith-lord with a short dark beard flecked with sparks, a blackened iron crown set with coal-red stones, a leather-and-mail apron over red robes. He holds a smith's hammer across his chest. Facing three-quarters to the viewer's right.

Square 1024x1024. A half-length portrait for a double-ended court card: head and shoulders down to the waist, and the bottom edge of the image cuts across the figure's waist (the picture is repeated upside down below that edge, like the court cards of a standard deck). Head near the top-centre with a little space above the crown; both hands and the held object in the middle of the picture. About 65 px at the left and right edges is trimmed off, so keep the figure clear of them. Keep the top-left corner (about 260 px wide and 220 px tall) plain background: a small suit symbol is printed there. Background: plain parchment with a faint wash of the suit colour; no scenery, no frame, no border.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 19. `court_tides_j`: Knave of Tides (J)

- **Save as:** `parts/court_tides_j.png`
- **Size:** 1024x1024
- **Used for:** The Jack of Tides.
- **Layout reference:** `templates/guide_court.png` (the trims, the waist line, the corner kept plain)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: TIDES, the diamond suit (♦). Colour: deep tide blue #176aa6 with pale frost highlights. World: wells, rain, rivers, drowned bells, ice. Its rune is Chill.

Subject: The Knave of Tides: a ferryman's lad in an oilskin hood and a sea-blue cloak, rain-wet hair, a coil of rope over one shoulder and a small storm lantern in his hand. Facing three-quarters to the viewer's left.

Square 1024x1024. A half-length portrait for a double-ended court card: head and shoulders down to the waist, and the bottom edge of the image cuts across the figure's waist (the picture is repeated upside down below that edge, like the court cards of a standard deck). Head near the top-centre with a little space above the crown; both hands and the held object in the middle of the picture. About 65 px at the left and right edges is trimmed off, so keep the figure clear of them. Keep the top-left corner (about 260 px wide and 220 px tall) plain background: a small suit symbol is printed there. Background: plain parchment with a faint wash of the suit colour; no scenery, no frame, no border.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 20. `court_tides_q`: Queen of Tides (Q)

- **Save as:** `parts/court_tides_q.png`
- **Size:** 1024x1024
- **Used for:** The Queen of Tides.
- **Layout reference:** `templates/guide_court.png` (the trims, the waist line, the corner kept plain)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: TIDES, the diamond suit (♦). Colour: deep tide blue #176aa6 with pale frost highlights. World: wells, rain, rivers, drowned bells, ice. Its rune is Chill.

Subject: The Queen of Tides: the Drowned Queen, pale and calm, long dark hair drifting as if under water, a crown of frosted silver and seashells, a deep blue gown. She holds a small bronze bell by its cord. Facing three-quarters to the viewer's right.

Square 1024x1024. A half-length portrait for a double-ended court card: head and shoulders down to the waist, and the bottom edge of the image cuts across the figure's waist (the picture is repeated upside down below that edge, like the court cards of a standard deck). Head near the top-centre with a little space above the crown; both hands and the held object in the middle of the picture. About 65 px at the left and right edges is trimmed off, so keep the figure clear of them. Keep the top-left corner (about 260 px wide and 220 px tall) plain background: a small suit symbol is printed there. Background: plain parchment with a faint wash of the suit colour; no scenery, no frame, no border.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 21. `court_tides_k`: King of Tides (K)

- **Save as:** `parts/court_tides_k.png`
- **Size:** 1024x1024
- **Used for:** The King of Tides.
- **Layout reference:** `templates/guide_court.png` (the trims, the waist line, the corner kept plain)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: TIDES, the diamond suit (♦). Colour: deep tide blue #176aa6 with pale frost highlights. World: wells, rain, rivers, drowned bells, ice. Its rune is Chill.

Subject: The King of Tides: the Well-Lord, stern, a long white beard falling like water, a crown of frosted silver with icicle points, deep blue robes patterned with waves. He holds a tall hooked staff like a boat-hook. Facing three-quarters to the viewer's left.

Square 1024x1024. A half-length portrait for a double-ended court card: head and shoulders down to the waist, and the bottom edge of the image cuts across the figure's waist (the picture is repeated upside down below that edge, like the court cards of a standard deck). Head near the top-centre with a little space above the crown; both hands and the held object in the middle of the picture. About 65 px at the left and right edges is trimmed off, so keep the figure clear of them. Keep the top-left corner (about 260 px wide and 220 px tall) plain background: a small suit symbol is printed there. Background: plain parchment with a faint wash of the suit colour; no scenery, no frame, no border.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 22. `court_graves_j`: Knave of Graves (J)

- **Save as:** `parts/court_graves_j.png`
- **Size:** 1024x1024
- **Used for:** The Jack of Graves.
- **Layout reference:** `templates/guide_court.png` (the trims, the waist line, the corner kept plain)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: GRAVES, the club suit (♣). Colour: grave violet #6d2c9c with bone white and candlelight. World: barrows, tombstones, bone, ravens, grave candles. Its rune is Leech.

Subject: The Knave of Graves: a young gravedigger, hollow-cheeked, in a patched violet hood, a spade over one shoulder and a candle-lantern in the other hand. Facing three-quarters to the viewer's right.

Square 1024x1024. A half-length portrait for a double-ended court card: head and shoulders down to the waist, and the bottom edge of the image cuts across the figure's waist (the picture is repeated upside down below that edge, like the court cards of a standard deck). Head near the top-centre with a little space above the crown; both hands and the held object in the middle of the picture. About 65 px at the left and right edges is trimmed off, so keep the figure clear of them. Keep the top-left corner (about 260 px wide and 220 px tall) plain background: a small suit symbol is printed there. Background: plain parchment with a faint wash of the suit colour; no scenery, no frame, no border.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 23. `court_graves_q`: Queen of Graves (Q)

- **Save as:** `parts/court_graves_q.png`
- **Size:** 1024x1024
- **Used for:** The Queen of Graves.
- **Layout reference:** `templates/guide_court.png` (the trims, the waist line, the corner kept plain)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: GRAVES, the club suit (♣). Colour: grave violet #6d2c9c with bone white and candlelight. World: barrows, tombstones, bone, ravens, grave candles. Its rune is Leech.

Subject: The Queen of Graves: a mourning abbess, a serene pale face beneath a black lace veil, violet robes. She holds a tall grave candle and a string of bone prayer beads. Facing three-quarters to the viewer's left.

Square 1024x1024. A half-length portrait for a double-ended court card: head and shoulders down to the waist, and the bottom edge of the image cuts across the figure's waist (the picture is repeated upside down below that edge, like the court cards of a standard deck). Head near the top-centre with a little space above the crown; both hands and the held object in the middle of the picture. About 65 px at the left and right edges is trimmed off, so keep the figure clear of them. Keep the top-left corner (about 260 px wide and 220 px tall) plain background: a small suit symbol is printed there. Background: plain parchment with a faint wash of the suit colour; no scenery, no frame, no border.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 24. `court_graves_k`: King of Graves (K)

- **Save as:** `parts/court_graves_k.png`
- **Size:** 1024x1024
- **Used for:** The King of Graves.
- **Layout reference:** `templates/guide_court.png` (the trims, the waist line, the corner kept plain)

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: GRAVES, the club suit (♣). Colour: grave violet #6d2c9c with bone white and candlelight. World: barrows, tombstones, bone, ravens, grave candles. Its rune is Leech.

Subject: The King of Graves: the Barrow King, a crowned dead king with a gaunt grey face and deep-set eyes glowing faint violet, a tarnished gold crown, violet burial robes under a fur mantle. He holds a bone sceptre. Dignified, not gruesome. Facing three-quarters to the viewer's right.

Square 1024x1024. A half-length portrait for a double-ended court card: head and shoulders down to the waist, and the bottom edge of the image cuts across the figure's waist (the picture is repeated upside down below that edge, like the court cards of a standard deck). Head near the top-centre with a little space above the crown; both hands and the held object in the middle of the picture. About 65 px at the left and right edges is trimmed off, so keep the figure clear of them. Keep the top-left corner (about 260 px wide and 220 px tall) plain background: a small suit symbol is printed there. Background: plain parchment with a faint wash of the suit colour; no scenery, no frame, no border.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 25. `back_road`: Card back, chapter 1: The Herrington Road (optional)

- **Save as:** `parts/back_road.png`
- **Size:** 1024x1536
- **Used for:** Optional. The foe's cards in chapter 1 (goblins in the hedgerows).
- **Layout reference:** `templates/guide_back.png`

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Subject: A variant of the card back: the same layout and gold filigree, but the lacquer is a dark hedge green (#3c4a2a) and the central medallion shows a crossroads signpost between thorn hedges.

Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow. About 50 px at the top and at the bottom will be trimmed off. The design must look the same when the card is turned upside down (180-degree rotational symmetry): mirror every ornament top to bottom and left to right.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 26. `back_barrow`: Card back, chapter 2: Gallowmere Barrow (optional)

- **Save as:** `parts/back_barrow.png`
- **Size:** 1024x1536
- **Used for:** Optional. The foe's cards in chapter 2 (the dead keep the old tables).
- **Layout reference:** `templates/guide_back.png`

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Subject: A variant of the card back: the same layout and gold filigree, but the lacquer is a dusky slate violet (#3a3550) and the central medallion shows a barrow mound with a single standing stone under a thin moon.

Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow. About 50 px at the top and at the bottom will be trimmed off. The design must look the same when the card is turned upside down (180-degree rotational symmetry): mirror every ornament top to bottom and left to right.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 27. `back_keep`: Card back, chapter 3: Thornwall Keep (optional)

- **Save as:** `parts/back_keep.png`
- **Size:** 1024x1536
- **Used for:** Optional. The foe's cards in chapter 3 (a garrison that never stood down).
- **Layout reference:** `templates/guide_back.png`

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Subject: A variant of the card back: the same layout and gold filigree, but the lacquer is a dark leather brown (#4a3b30) and the central medallion shows a crenellated keep tower wound with thorns.

Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow. About 50 px at the top and at the bottom will be trimmed off. The design must look the same when the card is turned upside down (180-degree rotational symmetry): mirror every ornament top to bottom and left to right.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 28. `back_depths`: Card back, chapter 4: The Depths' Edge (optional)

- **Save as:** `parts/back_depths.png`
- **Size:** 1024x1536
- **Used for:** Optional. The foe's cards in chapter 4 (where the wells go down).
- **Layout reference:** `templates/guide_back.png`

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Subject: A variant of the card back: the same layout and gold filigree, but the lacquer is a deep sea teal (#23404a) and the central medallion shows a stone well-mouth seen from above, rings of dark water inside.

Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow. About 50 px at the top and at the bottom will be trimmed off. The design must look the same when the card is turned upside down (180-degree rotational symmetry): mirror every ornament top to bottom and left to right.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 29. `back_castle`: Card back, chapter 5: Castle Velscour (optional)

- **Save as:** `parts/back_castle.png`
- **Size:** 1024x1536
- **Used for:** Optional. The foe's cards in chapter 5 (the last table).
- **Layout reference:** `templates/guide_back.png`

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Subject: A variant of the card back: the same layout and gold filigree, but the lacquer is a dark blood red (#4a2326) and the central medallion shows a spired castle silhouette under a thin crescent moon.

Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow. About 50 px at the top and at the bottom will be trimmed off. The design must look the same when the card is turned upside down (180-degree rotational symmetry): mirror every ornament top to bottom and left to right.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 30. `face_frame_blades`: Card face for Blades only (optional)

- **Save as:** `parts/face_frame_blades.png`
- **Size:** 1024x1536
- **Used for:** Optional. Used instead of face_frame under the Blades cards.
- **Layout reference:** `templates/guide_face_frame.png`

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: BLADES, the spade suit (♠). Colour: slate steel #39424f with cold blue-grey steel highlights. World: the iron garrison of Thornwall Keep: swords, mail, whetstones, banners. Its rune is Rend.

Subject: The blank front of a playing card, matching face_frame exactly in paper and layout, but the thin double border and its corner flourishes are inked in the suit colour with a tiny motif of the suit (crossed sword hilts). Everything inside the border is empty plain parchment: no pictures, symbols, letters or numbers.

Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow (the corners are rounded later). About 50 px at the top and at the bottom will be trimmed off. The whole inside stays plain, light, evenly toned parchment, because ink pips, letters and pictures are printed on top of it later.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 31. `face_frame_embers`: Card face for Embers only (optional)

- **Save as:** `parts/face_frame_embers.png`
- **Size:** 1024x1536
- **Used for:** Optional. Used instead of face_frame under the Embers cards.
- **Layout reference:** `templates/guide_face_frame.png`

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: EMBERS, the heart suit (♥). Colour: ember orange-red #c4410c with hot orange-gold cores. World: hearths, forges, candles, braziers, cinders. Its rune is Burn.

Subject: The blank front of a playing card, matching face_frame exactly in paper and layout, but the thin double border and its corner flourishes are inked in the suit colour with a tiny motif of the suit (curling flames). Everything inside the border is empty plain parchment: no pictures, symbols, letters or numbers.

Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow (the corners are rounded later). About 50 px at the top and at the bottom will be trimmed off. The whole inside stays plain, light, evenly toned parchment, because ink pips, letters and pictures are printed on top of it later.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 32. `face_frame_tides`: Card face for Tides only (optional)

- **Save as:** `parts/face_frame_tides.png`
- **Size:** 1024x1536
- **Used for:** Optional. Used instead of face_frame under the Tides cards.
- **Layout reference:** `templates/guide_face_frame.png`

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: TIDES, the diamond suit (♦). Colour: deep tide blue #176aa6 with pale frost highlights. World: wells, rain, rivers, drowned bells, ice. Its rune is Chill.

Subject: The blank front of a playing card, matching face_frame exactly in paper and layout, but the thin double border and its corner flourishes are inked in the suit colour with a tiny motif of the suit (wave scrolls). Everything inside the border is empty plain parchment: no pictures, symbols, letters or numbers.

Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow (the corners are rounded later). About 50 px at the top and at the bottom will be trimmed off. The whole inside stays plain, light, evenly toned parchment, because ink pips, letters and pictures are printed on top of it later.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```

## 33. `face_frame_graves`: Card face for Graves only (optional)

- **Save as:** `parts/face_frame_graves.png`
- **Size:** 1024x1536
- **Used for:** Optional. Used instead of face_frame under the Graves cards.
- **Layout reference:** `templates/guide_face_frame.png`

```text
Art for "Aces of the Hollow", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers and the back are dark. Limited palette: umber ink, the suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the upper left. Solemn, handsome, a little eerie; never gory, never cute.

Suit: GRAVES, the club suit (♣). Colour: grave violet #6d2c9c with bone white and candlelight. World: barrows, tombstones, bone, ravens, grave candles. Its rune is Leech.

Subject: The blank front of a playing card, matching face_frame exactly in paper and layout, but the thin double border and its corner flourishes are inked in the suit colour with a tiny motif of the suit (ivy leaves). Everything inside the border is empty plain parchment: no pictures, symbols, letters or numbers.

Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow (the corners are rounded later). About 50 px at the top and at the bottom will be trimmed off. The whole inside stays plain, light, evenly toned parchment, because ink pips, letters and pictures are printed on top of it later.

Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects.
```
