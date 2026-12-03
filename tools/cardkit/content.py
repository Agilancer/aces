"""What the painter is asked for: the style, the four suits, and every part with its prompt.
make_kit.py writes this out as the kit's parts.json and PROMPTS.md; cardkit.py reads parts.json."""

KIT_VERSION = 1

STYLE = (
    "Art for \"Aces of the Hollow\", a dark-fantasy deck of playing cards from Velscour, a grim gothic land of barrows, "
    "garrison keeps and drowned wells. Style: an antique hand-engraved, hand-tinted deck: crisp sepia-black ink linework "
    "with fine cross-hatching, like a copperplate engraving or a woodcut, coloured with translucent watercolour washes and "
    "touches of tarnished gold leaf. Warm aged parchment (cream #efe3c6 to tan #d9c79c) for the suited cards; the jokers "
    "and the back are dark. Limited palette: umber ink, the "
    "suit's own colour, tarnished gold #b8892f. Bold, simple silhouettes that still read at thumbnail size. Light from the "
    "upper left. Solemn, handsome, a little eerie; never gory, never cute."
)
NEVER = (
    "Do not include any text, letters, numbers, runes that look like letters, signatures, logos or watermarks. "
    "No photorealism, no 3D render look, no glossy plastic, no neon, no lens flare, no modern objects."
)

SUITS = {
    'blades': "Suit: BLADES, the spade suit (♠). Colour: slate steel #39424f with cold blue-grey steel highlights. "
              "World: the iron garrison of Thornwall Keep: swords, mail, whetstones, banners. Its rune is Rend.",
    'embers': "Suit: EMBERS, the heart suit (♥). Colour: ember orange-red #c4410c with hot orange-gold cores. "
              "World: hearths, forges, candles, braziers, cinders. Its rune is Burn.",
    'tides':  "Suit: TIDES, the diamond suit (♦). Colour: deep tide blue #176aa6 with pale frost highlights. "
              "World: wells, rain, rivers, drowned bells, ice. Its rune is Chill.",
    'graves': "Suit: GRAVES, the club suit (♣). Colour: grave violet #6d2c9c with bone white and candlelight. "
              "World: barrows, tombstones, bone, ravens, grave candles. Its rune is Leech.",
}

# What each kind of part is, technically. `size` is what to ask the image tool for; `alpha` means a transparent background.
KINDS = {
    'face': {'size': '1024x1536', 'alpha': False, 'tech': (
        "Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow "
        "(the corners are rounded later). About 50 px at the top and at the bottom will be trimmed off. The whole inside "
        "stays plain, light, evenly toned parchment, because ink pips, letters and pictures are printed on top of it later.")},
    'pip': {'size': '1024x1024', 'alpha': True, 'tech': (
        "Square 1024x1024. Transparent background (if transparency is not possible: a flat pure white background and "
        "nothing else). One symbol only, centred, about 85% of the image height, exactly symmetrical left to right, with a "
        "clean dark ink outline. No shadow, glow, sparks or drips outside the outline; no frame. It is printed as small as a "
        "fingernail, so keep the inside bold and simple: two or three tones, one highlight.")},
    'ace': {'size': '1024x1024', 'alpha': True, 'tech': (
        "Square 1024x1024. Transparent background (if transparency is not possible: a flat pure white background and "
        "nothing else). One emblem only, centred, about 90% of the image height, symmetrical left to right, with a clean "
        "dark ink outline around the whole emblem. Small ornaments may sit inside or hug the outline, but the overall shape "
        "must still read at a glance as the classic suit symbol. No shadow, no frame.")},
    'court': {'size': '1024x1024', 'alpha': False, 'tech': (
        "Square 1024x1024. A half-length portrait for a double-ended court card: head and shoulders down to the waist, and "
        "the bottom edge of the image cuts across the figure's waist (the picture is repeated upside down below that edge, "
        "like the court cards of a standard deck). Head near the top-centre with a little space above the crown; both hands "
        "and the held object in the middle of the picture. About 65 px at the left and right edges is trimmed off, so keep "
        "the figure clear of them. Keep the top-left corner (about 260 px wide and 220 px tall) plain background: a small "
        "suit symbol is printed there. Background: plain parchment with a faint wash of the suit colour; no scenery, no frame, no border.")},
    'joker': {'size': '1024x1536', 'alpha': False, 'tech': (
        "Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow. "
        "About 50 px at the top and at the bottom will be trimmed off. Keep the top-left corner and the bottom-right corner "
        "(each about 210 px wide and 500 px tall) dark and empty: the word JOKER is lettered there later, by script. "
        "Keep the figure inside the middle of the card, clear of those corners.")},
    'back': {'size': '1024x1536', 'alpha': False, 'tech': (
        "Portrait 1024x1536. Paint the card edge to edge: no table or background around it, no rounded corners, no shadow. "
        "About 50 px at the top and at the bottom will be trimmed off. The design must look the same when the card is "
        "turned upside down (180-degree rotational symmetry): mirror every ornament top to bottom and left to right.")},
}

# Every part. id is the file name in parts/ (any of .png .webp .jpg). `used` says where the script puts it.
PARTS = [
    # the card face everything is printed on
    {'id': 'face_frame', 'kind': 'face', 'required': True, 'title': 'Card face (blank front)',
     'used': 'Under all 52 suited cards.',
     'subject': "The blank front of every playing card. Warm aged parchment with a very subtle paper grain, evenly lit, a "
                "little darker toward the edges. A thin double border of sepia ink lines inset about 3% from the edge, with "
                "small engraved flourishes in the four corners of the border only. Everything inside the border is empty "
                "plain parchment: no pictures, no symbols, no letters, no numbers."},
    # one pip per suit: the script prints it in the standard pip patterns (and small, by the court figures)
    {'id': 'pip_blades', 'kind': 'pip', 'suit': 'blades', 'required': True, 'title': 'Blades pip (♠)',
     'used': 'Every pip on the Blades 2 to 10, and the small symbol beside each Blades court figure.',
     'subject': "A single spade suit symbol (♠) forged from dark blued steel: the spade's leaf is a broad blade with a "
                "thin bright edge and a fuller groove running down its centre; the short flared stem is like a wrapped grip. "
                "Exactly the classic spade silhouette."},
    {'id': 'pip_embers', 'kind': 'pip', 'suit': 'embers', 'required': True, 'title': 'Embers pip (♥)',
     'used': 'Every pip on the Embers 2 to 10, and the small symbol beside each Embers court figure.',
     'subject': "A single heart suit symbol (♥) of glowing embers: deep ember red at the rim warming to a hot orange-gold "
                "core, with one small flame-shaped highlight inside it. Exactly the classic heart silhouette."},
    {'id': 'pip_tides', 'kind': 'pip', 'suit': 'tides', 'required': True, 'title': 'Tides pip (♦)',
     'used': 'Every pip on the Tides 2 to 10, and the small symbol beside each Tides court figure.',
     'subject': "A single diamond suit symbol (♦) like a cut gem of blue ice: deep tide-blue facets, pale frost "
                "highlights, a tiny droplet-shaped glint at its centre. Exactly the classic diamond silhouette, its four "
                "sides curving slightly inward."},
    {'id': 'pip_graves', 'kind': 'pip', 'suit': 'graves', 'required': True, 'title': 'Graves pip (♣)',
     'used': 'Every pip on the Graves 2 to 10, and the small symbol beside each Graves court figure.',
     'subject': "A single club suit symbol (♣) of carved violet grave-stone: three round lobes like the trefoil cross "
                "on an old tombstone, a short flared stem, a faint engraved cross on the top lobe. Exactly the classic club "
                "silhouette."},
    # the four aces: the standard symbol, grand, with the game's own suit sigil inside it
    {'id': 'ace_blades', 'kind': 'ace', 'suit': 'blades', 'required': True, 'title': 'Ace of Blades emblem',
     'used': 'The centre of the Ace of Blades.',
     'subject': "One great ornate spade (♠), the centrepiece of the Ace of Blades. The spade's leaf is a broad engraved "
                "steel blade with a fuller running up its middle; inlaid at its heart in tarnished gold is the Blades sigil: "
                "a single upright sword with a straight blade, a short crossguard and a round pommel. A small crown of iron "
                "thorns and a sprig of laurel curl around the base of the stem."},
    {'id': 'ace_embers', 'kind': 'ace', 'suit': 'embers', 'required': True, 'title': 'Ace of Embers emblem',
     'used': 'The centre of the Ace of Embers.',
     'subject': "One great ornate heart (♥), the centrepiece of the Ace of Embers: a heart of black wrought iron filled "
                "with glowing embers. At its centre burns the Embers sigil: a single tall flame shaped like a teardrop with "
                "a curling tongue, bright gold-orange. A few cinders drift upward but stay inside the heart's outline."},
    {'id': 'ace_tides', 'kind': 'ace', 'suit': 'tides', 'required': True, 'title': 'Ace of Tides emblem',
     'used': 'The centre of the Ace of Tides.',
     'subject': "One great ornate diamond (♦), the centrepiece of the Ace of Tides: a faceted gem of deep blue ice set in "
                "a bezel of frosted silver. Inside it hangs the Tides sigil: a single large water drop, with fine rings of "
                "ripples around its base. The classic diamond silhouette, four sides curving slightly inward."},
    {'id': 'ace_graves', 'kind': 'ace', 'suit': 'graves', 'required': True, 'title': 'Ace of Graves emblem',
     'used': 'The centre of the Ace of Graves.',
     'subject': "One great ornate club (♣), the centrepiece of the Ace of Graves, carved from violet-veined grave "
                "marble: its three round lobes are a trefoil cross from an old tombstone, with ivy and a ribbon of grave-cloth "
                "twined round the stem. Inlaid at its centre in bone white is the Graves sigil: a round-topped tombstone "
                "bearing a cross."},
    # the twelve court figures (double-ended: the script mirrors each one below its waist)
    {'id': 'court_blades_j', 'kind': 'court', 'suit': 'blades', 'required': True, 'title': 'Knave of Blades (J)', 'used': 'The Jack of Blades.',
     'subject': "The Knave of Blades: a young sellsword of Thornwall Keep, lean, short dark hair, a thin scar across one "
                "cheek, a quilted gambeson under a slate-blue tabard. A notched falchion rests on one shoulder; the other "
                "hand hooks a thumb in his sword belt. Facing three-quarters to the viewer's left."},
    {'id': 'court_blades_q', 'kind': 'court', 'suit': 'blades', 'required': True, 'title': 'Queen of Blades (Q)', 'used': 'The Queen of Blades.',
     'subject': "The Queen of Blades: a duellist-captain with silver-grey hair in a crown braid beneath a narrow iron circlet "
                "of small blade points, a high-collared slate coat over fine mail. She holds a slender rapier upright before "
                "her in salute. Facing three-quarters to the viewer's right."},
    {'id': 'court_blades_k', 'kind': 'court', 'suit': 'blades', 'required': True, 'title': 'King of Blades (K)', 'used': 'The King of Blades.',
     'subject': "The King of Blades: the old Castellan of Thornwall, a grey forked beard, an iron crown of sword points, "
                "heavy plate pauldrons over a slate surcoat. Both hands rest on the pommel of a greatsword held point-down "
                "in front of him. Facing three-quarters to the viewer's left."},
    {'id': 'court_embers_j', 'kind': 'court', 'suit': 'embers', 'required': True, 'title': 'Knave of Embers (J)', 'used': 'The Jack of Embers.',
     'subject': "The Knave of Embers: a soot-smudged lamplighter youth with tousled auburn hair, a leather apron and an "
                "ember-orange scarf, holding a long brass lamplighter's pole with a small flame at its hooked tip. Facing "
                "three-quarters to the viewer's right."},
    {'id': 'court_embers_q', 'kind': 'court', 'suit': 'embers', 'required': True, 'title': 'Queen of Embers (Q)', 'used': 'The Queen of Embers.',
     'subject': "The Queen of Embers: a hearth-priestess, copper-red hair bound under a crown of wrought-iron flames, "
                "ember-red robes with gold embroidery. She cradles a glowing brass censer trailing a ribbon of smoke. Facing "
                "three-quarters to the viewer's left."},
    {'id': 'court_embers_k', 'kind': 'court', 'suit': 'embers', 'required': True, 'title': 'King of Embers (K)', 'used': 'The King of Embers.',
     'subject': "The King of Embers: the Ash King, a broad smith-lord with a short dark beard flecked with sparks, a "
                "blackened iron crown set with coal-red stones, a leather-and-mail apron over red robes. He holds a smith's "
                "hammer across his chest. Facing three-quarters to the viewer's right."},
    {'id': 'court_tides_j', 'kind': 'court', 'suit': 'tides', 'required': True, 'title': 'Knave of Tides (J)', 'used': 'The Jack of Tides.',
     'subject': "The Knave of Tides: a ferryman's lad in an oilskin hood and a sea-blue cloak, rain-wet hair, a coil of rope "
                "over one shoulder and a small storm lantern in his hand. Facing three-quarters to the viewer's left."},
    {'id': 'court_tides_q', 'kind': 'court', 'suit': 'tides', 'required': True, 'title': 'Queen of Tides (Q)', 'used': 'The Queen of Tides.',
     'subject': "The Queen of Tides: the Drowned Queen, pale and calm, long dark hair drifting as if under water, a crown of "
                "frosted silver and seashells, a deep blue gown. She holds a small bronze bell by its cord. Facing "
                "three-quarters to the viewer's right."},
    {'id': 'court_tides_k', 'kind': 'court', 'suit': 'tides', 'required': True, 'title': 'King of Tides (K)', 'used': 'The King of Tides.',
     'subject': "The King of Tides: the Well-Lord, stern, a long white beard falling like water, a crown of frosted silver "
                "with icicle points, deep blue robes patterned with waves. He holds a tall hooked staff like a boat-hook. "
                "Facing three-quarters to the viewer's left."},
    {'id': 'court_graves_j', 'kind': 'court', 'suit': 'graves', 'required': True, 'title': 'Knave of Graves (J)', 'used': 'The Jack of Graves.',
     'subject': "The Knave of Graves: a young gravedigger, hollow-cheeked, in a patched violet hood, a spade over one "
                "shoulder and a candle-lantern in the other hand. Facing three-quarters to the viewer's right."},
    {'id': 'court_graves_q', 'kind': 'court', 'suit': 'graves', 'required': True, 'title': 'Queen of Graves (Q)', 'used': 'The Queen of Graves.',
     'subject': "The Queen of Graves: a mourning abbess, a serene pale face beneath a black lace veil, violet robes. She "
                "holds a tall grave candle and a string of bone prayer beads. Facing three-quarters to the viewer's left."},
    {'id': 'court_graves_k', 'kind': 'court', 'suit': 'graves', 'required': True, 'title': 'King of Graves (K)', 'used': 'The King of Graves.',
     'subject': "The King of Graves: the Barrow King, a crowned dead king with a gaunt grey face and deep-set eyes glowing "
                "faint violet, a tarnished gold crown, violet burial robes under a fur mantle. He holds a bone sceptre. "
                "Dignified, not gruesome. Facing three-quarters to the viewer's right."},
    # the two jokers: the deck's wild cards (the game calls a wild card a Hollow card)
    {'id': 'joker_big', 'kind': 'joker', 'required': True, 'title': 'Big Joker (full colour)',
     'used': 'The big joker. In the game a joker is a Hollow card: wild, it stands for whatever card serves the line best.',
     'subject': "The Big Joker of the deck: the Hollow Jester, in full colour. A tall, gaunt jester seen from the knees up, "
                "standing in the middle of the card, in a motley of four colours: slate steel #39424f, ember red #c4410c, "
                "tide blue #176aa6 and grave violet #6d2c9c, one for each suit. A three-pointed cap tipped with small brass "
                "bells; a ruffled collar; in one hand a marotte (a jester's sceptre topped with a tiny carved jester's head). "
                "His face is a smooth pale porcelain mask with a sly painted smile; on its brow glows the Hollow sigil, a ring "
                "with a small dot in its middle, pale violet-white (#d9c7ff). The card's ground is dark violet-black (#15111b "
                "deepening to #2b2433) with a thin tarnished-gold border inset about 3% from the edge, faint smoke curling "
                "and a few tiny dim stars. The dark ground sets the jokers apart from every other card in the deck."},
    {'id': 'joker_little', 'kind': 'joker', 'required': True, 'title': 'Little Joker (one colour)',
     'used': 'The little joker. In the game a joker is a Hollow card: wild, it stands for whatever card serves the line best.',
     'subject': "The Little Joker of the deck: the same Hollow Jester as the Big Joker, same pose, costume, mask and marotte, "
                "but drawn in one colour only: pale silver-violet ink and white highlights (#d9d2e6) on the dark violet-black "
                "ground (#15111b to #2b2433), like a ghost of the Big Joker. Only the Hollow sigil on the mask's brow (a ring "
                "with a small dot in its middle) glows, pale violet-white. A thin tarnished-silver border inset about 3% from "
                "the edge, faint smoke, a few tiny dim stars."},
    {'id': 'back', 'kind': 'back', 'required': True, 'title': 'Card back',
     'used': 'The back of every card (the foe\'s hand is shown face down).',
     'subject': "The back of every card. Deep charcoal-black lacquered leather (#17131a) tooled with a fine diamond lattice, "
                "a tarnished-gold filigree border inset about 5% from the edge with matching ornaments in all four corners, "
                "and in the centre a round medallion holding the Hollow sigil (a ring with a small dot in its middle) in "
                "pale gold. Rich but quiet: it is seen many times, often small."},
    # optional extras
    {'id': 'back_road', 'kind': 'back', 'required': False, 'title': 'Card back, chapter 1: The Herrington Road',
     'used': 'Optional. The foe\'s cards in chapter 1 (goblins in the hedgerows).',
     'subject': "A variant of the card back: the same layout and gold filigree, but the lacquer is a dark hedge green "
                "(#3c4a2a) and the central medallion shows a crossroads signpost between thorn hedges."},
    {'id': 'back_barrow', 'kind': 'back', 'required': False, 'title': 'Card back, chapter 2: Gallowmere Barrow',
     'used': 'Optional. The foe\'s cards in chapter 2 (the dead keep the old tables).',
     'subject': "A variant of the card back: the same layout and gold filigree, but the lacquer is a dusky slate violet "
                "(#3a3550) and the central medallion shows a barrow mound with a single standing stone under a thin moon."},
    {'id': 'back_keep', 'kind': 'back', 'required': False, 'title': 'Card back, chapter 3: Thornwall Keep',
     'used': 'Optional. The foe\'s cards in chapter 3 (a garrison that never stood down).',
     'subject': "A variant of the card back: the same layout and gold filigree, but the lacquer is a dark leather brown "
                "(#4a3b30) and the central medallion shows a crenellated keep tower wound with thorns."},
    {'id': 'back_depths', 'kind': 'back', 'required': False, 'title': "Card back, chapter 4: The Depths' Edge",
     'used': 'Optional. The foe\'s cards in chapter 4 (where the wells go down).',
     'subject': "A variant of the card back: the same layout and gold filigree, but the lacquer is a deep sea teal (#23404a) "
                "and the central medallion shows a stone well-mouth seen from above, rings of dark water inside."},
    {'id': 'back_castle', 'kind': 'back', 'required': False, 'title': 'Card back, chapter 5: Castle Velscour',
     'used': 'Optional. The foe\'s cards in chapter 5 (the last table).',
     'subject': "A variant of the card back: the same layout and gold filigree, but the lacquer is a dark blood red "
                "(#4a2326) and the central medallion shows a spired castle silhouette under a thin crescent moon."},
] + [
    {'id': f'face_frame_{s}', 'kind': 'face', 'suit': s, 'required': False, 'title': f'Card face for {s.title()} only',
     'used': f'Optional. Used instead of face_frame under the {s.title()} cards.',
     'subject': "The blank front of a playing card, matching face_frame exactly in paper and layout, but the thin double "
                "border and its corner flourishes are inked in the suit colour with a tiny motif of the suit ("
                + {'blades': 'crossed sword hilts', 'embers': 'curling flames', 'tides': 'wave scrolls', 'graves': 'ivy leaves'}[s]
                + "). Everything inside the border is empty plain parchment: no pictures, symbols, letters or numbers."}
    for s in SUITS
]

ORDER = ['pip_blades', 'court_blades_k', 'face_frame', 'pip_embers', 'pip_tides', 'pip_graves',
         'ace_blades', 'ace_embers', 'ace_tides', 'ace_graves', 'joker_big', 'joker_little', 'back',
         'court_blades_j', 'court_blades_q', 'court_embers_j', 'court_embers_q', 'court_embers_k',
         'court_tides_j', 'court_tides_q', 'court_tides_k', 'court_graves_j', 'court_graves_q', 'court_graves_k']

ORDER_NOTE = ("Paint in this order: the style test (pip_blades and court_blades_k) first, then face_frame, the other three "
              "pips, the four aces, joker_big, joker_little, back, and the remaining eleven court figures. Optional parts last, if wanted.")
