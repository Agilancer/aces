# Aces of the Hollow: card art kit

Everything needed to paint the playing cards for *Aces of the Hollow*, a card duel set in the dark-fantasy world of
Velscour. It is a full standard deck: **52 cards in four suits, two jokers, and a card back**.

---

## For you (the person handing this over)

1. Open a new ChatGPT chat, with a model that can both make images and run Python code. Attach
   `aces-card-art-kit.zip` and paste this:

   > I've attached aces-card-art-kit.zip, the art kit for my card game. Unzip it, read START_HERE.md (the part
   > "For ChatGPT"), ART_BIBLE.md and PROMPTS.md, and follow them. Start with the style test.

2. ChatGPT paints a **style test** first: the Blades pip and the King of Blades. Say what you like and what you
   don't. Once you approve the style it works down the list. Say "next" to move on, or ask for another try at any
   image.
3. **Keep every image you approve.** ChatGPT gives each one a file name (for example `pip_blades.png`). If it says
   it saved the image into the kit itself, there is nothing to do. Otherwise download the image, rename it to that
   name, and put it in the `parts/` folder of this kit (unzip the kit on your computer for that).
4. When it is done, or whenever you want to hand over what you have, **zip it back up**: see `ZIP_IT_BACK_UP.md`.
   Then give that zip to Claude to import into the game.

There are **24 images** to make, plus 9 optional extras (a card back for each of the five chapters, and a card face
for each suit). It need not be done in one sitting: `python3 cardkit.py status` says what is done and what is next.

## What is in here

| | |
|---|---|
| `START_HERE.md` | this |
| `ART_BIBLE.md` | the look: world, palette, line, the four suits, the twelve court figures, the jokers, a checklist |
| `PROMPTS.md` | every image to paint, in order, each with its whole prompt, size and file name |
| `ZIP_IT_BACK_UP.md` | how to send the art back |
| `parts/` | where the painted images go |
| `overrides/` | optional: a whole hand-painted card that replaces the one the script lays out |
| `templates/` | layout guides (`guide_*.png`) and exact shape references (`*_shape.png`, `suits.png`) |
| `previews/` | the whole deck as it stands (`contact_sheet.jpg`, placeholders until painted) and at phone size (`phone_size.png`) |
| `reference/` | screenshots of the game as it is now |
| `cardkit.py` `layout.json` `parts.json` `fonts/` | the script that lays the cards out, and what it needs |

## How the cards are made

You paint **parts**, not 54 whole cards. `cardkit.py` lays the parts out the way a standard deck is laid out:

- **Corner index**, top-left and (upside down) bottom-right: the rank (A, 2 to 10, J, Q, K), the standard suit
  symbol ♠ ♥ ♦ ♣ under it, and the game's own suit sigil under that. The script letters these in the game's
  typeface, so they are always exact and always legible.
- **2 to 10**: that many pips, in the standard patterns, the ones in the lower half upside down. You paint one pip
  per suit.
- **Aces**: one big emblem in the middle: the standard symbol made grand, with the game's sigil inside it.
- **J, Q, K**: a framed, double-ended court figure (the top half repeated upside down below the waist, as in a
  standard deck), with a small suit symbol in two corners of the frame.
- **Jokers**: two, as in a standard deck: a full-colour **Big Joker** and a one-colour **Little Joker**, with
  JOKER lettered down two corners. In the game a joker is a *Hollow* card: wild, it stands for any card.
- **Back**: one design on the back of every card (plus, optionally, one per chapter of the game for the foe's cards).

So the paintings never need letters or numbers, and every pip count is right.

### The suits

| Game suit | Standard suit | Colour | The game's sigil | Rune in the game |
|---|---|---|---|---|
| **Blades** | ♠ Spades | slate steel `#39424f` | an upright sword | Rend |
| **Embers** | ♥ Hearts | ember red `#c4410c` | a flame | Burn |
| **Tides** | ♦ Diamonds | tide blue `#176aa6` | a water drop | Chill |
| **Graves** | ♣ Clubs | grave violet `#6d2c9c` | a tombstone with a cross | Leech |
| *the Hollow* | the jokers | violet-black, pale violet glow | a ring with a dot in it | wild |

`templates/suits.png` shows each standard symbol with its sigil.

---

## For ChatGPT (the artist)

You are painting the card art for this deck. Please:

1. **Set up.** Unzip the kit (for example to `/mnt/data/aces-card-art`), go into the folder and run
   `python3 cardkit.py status`. Show the user `previews/contact_sheet.jpg`: the whole deck laid out, with
   placeholders where the paintings will go, so they see what the parts become. Read `ART_BIBLE.md` and
   `PROMPTS.md` all the way through.
2. **Style test first.** Paint `pip_blades` and `court_blades_k` from their prompts in `PROMPTS.md`. Show them and
   adjust until the user approves. These two set the look for all the rest: from then on, match them in line weight,
   paper, palette and lighting.
3. **Then the rest, in `PROMPTS.md` order, one image at a time.** Use each part's whole prompt as written; it
   already carries the style. Add only what keeps the set consistent (for example "same paper and ink as the
   approved King of Blades"). Ask for the size the part gives. Keep each suit's three court figures alike in scale
   and framing.
4. **Save each approved image as `parts/<id>.png`.** If your Python tool can reach the image you just made, save it
   there yourself, run `python3 cardkit.py build`, and now and then show the user `previews/contact_sheet.jpg`.
   If it cannot (images you generate are often out of Python's reach), say so once, and after every approved image
   tell the user plainly, for example: "Save this as **pip_blades.png** in the kit's `parts` folder." If the user
   uploads images to you, file them with `python3 cardkit.py add <file or folder> [id]` (it guesses the id from the
   file name).
5. **Check the result** whenever parts are in your copy of the kit: `python3 cardkit.py build`, then look at
   `previews/contact_sheet.jpg` and `previews/phone_size.png` against the checklist at the end of `ART_BIBLE.md`, and
   repaint whatever fails it.
6. **Hand it back.** `python3 cardkit.py pack` writes `aces-card-art-return.zip`; give the user the download link.
   If the parts are not in your copy of the kit, point the user to `ZIP_IT_BACK_UP.md` instead.

**Rules**

- Never paint letters, numbers or words into any part, and never paint a whole card with its pips laid out: the
  script lays out the cards; you paint the parts.
- Pips and ace emblems: the exact classic silhouette (`templates/pip_*_shape.png`, `templates/ace_*_shape.png` are
  safe to hand the image tool as shape references), on a transparent background, or flat pure white if
  transparency fails.
- The `guide_*.png` templates show layout, trims and the corners to keep plain. If you hand one to the image tool,
  say it is a layout guide only and its lines and words must not be painted.
- Do not edit `cardkit.py`, `layout.json` or `parts.json` unless the user asks you to.
- Original designs only: do not copy a published deck's court figures or back, another game's art, or a living
  artist's style; no real logos or brands.

**Commands** (Python 3.8+ and Pillow 8.2+; nothing else, the fonts are in `fonts/`)

```
python3 cardkit.py status                 what is painted, what is next
python3 cardkit.py prompt next            the next part's whole prompt (or: prompt pip_tides, prompt all)
python3 cardkit.py add <image> [id]       file an image into parts/ under its proper name (or a whole folder)
python3 cardkit.py build                  lay out the deck into deck/ and redraw previews/
python3 cardkit.py check                  look for misnamed, mis-sized or unreadable images
python3 cardkit.py pack                   build, and zip what Claude needs: aces-card-art-return.zip
```
